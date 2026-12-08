// Precis-EQ i Fil (EQ 2 → Precis): fria band med valfri typ, Leta (hör bara området, följer frekvensen), finjustering,
// tryck i grafen, dynamiskt läge och att allt följer med till det som spelas.
import { test, expect } from '@playwright/test';
import { block } from './helpers.js';
import { wav, loadSong, setRange } from './filhelp.js';

const heard = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__filParams || null)));
const mon = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__filMonitor || null)));

/** Filtertypen väljs i appens egen väljare. */
const pickType = async (page, name) => { await page.locator('#f-feq-type').click(); await page.locator('dialog.pickersheet').getByRole('option', { name: new RegExp(name) }).click(); };

async function open(page) {
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'eq2');
  await page.locator('[data-feq2="feq"]').click();
}

test('Precis: välj band och typ, slå på, och det som spelas följer (notch, klocka, högpass)', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  await expect(page.locator('#spanel [data-feqsel]')).toHaveCount(10);
  await expect.poll(async () => (await heard(page)).feq.some((b) => b.on)).toBe(false);
  await pickType(page, 'Notch');
  await page.locator('#f-feq-on').check();
  await setRange(page.locator('#f-feq-0-freq'), 6200);
  await expect.poll(async () => { const b = (await heard(page)).feq[0]; return [b.on, b.type, b.freq]; }).toEqual([true, 'notch', 6200]);
  // notch har ingen höj/sänk, men Q; klocka har båda
  await expect(page.locator('#f-feq-0-gain')).toHaveCount(0);
  await expect(page.locator('#f-feq-0-q')).toHaveCount(1);
  await page.locator('[data-feqsel="1"]').click();
  await pickType(page, 'Klocka');
  await page.locator('#f-feq-on').check();
  await setRange(page.locator('#f-feq-1-gain'), -6);
  await expect.poll(async () => { const b = (await heard(page)).feq[1]; return [b.on, b.type, b.gain]; }).toEqual([true, 'bell', -6]);
  await page.locator('[data-feqsel="2"]').click();
  await pickType(page, 'Högpass');
  await expect(page.locator('#f-feq-2-gain')).toHaveCount(0);
  await expect(page.locator('#f-feq-2-q')).toHaveCount(0);
  // flikens prick och bandens prickar visar vad som är på
  await expect(page.locator('[data-feq2="feq"] i')).toHaveCount(1);
  await expect(page.locator('#spanel [data-feqsel] i')).toHaveCount(2);
});

test('Precis: Leta (S) hör bara området och följer frekvensen när man svepar, halvtonsknappar och tryck i grafen', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  await page.locator('[data-fasolo="feq:0"]').click();
  const m = await mon(page);
  expect(m.listen.mode).toBe('solo');
  const mid = Math.sqrt(m.listen.lo * m.listen.hi);
  await setRange(page.locator('#f-feq-0-freq'), 7000);
  await expect.poll(async () => { const l = (await mon(page)).listen; return Math.sqrt(l.lo * l.hi); }).toBeGreaterThan(mid * 1.2); // lyssningsområdet flyttas med
  const l2 = (await mon(page)).listen;
  expect(l2.lo).toBeLessThan(7000); expect(l2.hi).toBeGreaterThan(7000);
  expect(l2.hi / l2.lo).toBeGreaterThanOrEqual(2 ** (1 / 6) - 0.01); // minst en sjättedels oktav
  // halvtonsknapp: +1 halvton = ×2^(1/12)
  await page.locator('[data-fnudge="1"]').click();
  await expect.poll(async () => (await heard(page)).feq[0].freq).toBeCloseTo(7000 * 2 ** (1 / 12), 0);
  await expect(page.getByTestId('feq-hz')).toContainText('kHz');
  // tryck i grafen sätter frekvensen (mitt i grafen ≈ 632 Hz på 20 Hz–20 kHz)
  const g = page.locator('#feq [data-feqgraph]');
  await expect(g).toBeVisible();
  const r = await g.boundingBox();
  await page.mouse.click(r.x + r.width * 0.5, r.y + r.height * 0.5);
  await expect.poll(async () => (await heard(page)).feq[0].freq).toBeGreaterThan(500);
  await expect.poll(async () => (await heard(page)).feq[0].freq).toBeLessThan(800);
  // Leta följer med till ett annat band
  await page.locator('[data-feqsel="3"]').click();
  expect((await mon(page)).listen).not.toBeNull();
  await expect.poll(async () => Math.round(Math.sqrt((await mon(page)).listen.lo * (await mon(page)).listen.hi))).toBeCloseTo(800, -2); // bandets egen startfrekvens (800 Hz)
  // M: utan området; och ett tryck till stänger
  await page.locator('[data-famute="feq:3"]').click();
  expect((await mon(page)).listen.mode).toBe('mute');
  await page.locator('[data-famute="feq:3"]').click();
  expect((await mon(page)).listen).toBeNull();
});

test('Precis: dynamiskt band – tröskel visas, max sänkning kan inte vara plus, Nollställ och Ångra', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  await page.locator('[data-feqsel="4"]').click();
  await expect(page.locator('#f-feq-4-thr')).toHaveCount(0);
  await page.locator('#f-feq-dyn').check();
  await expect(page.locator('#f-feq-4-thr')).toHaveCount(1);
  await expect.poll(async () => { const b = (await heard(page)).feq[4]; return [b.on, b.dyn, b.gain <= 0]; }).toEqual([true, true, true]);
  await setRange(page.locator('#f-feq-4-thr'), -40);
  await expect.poll(async () => (await heard(page)).feq[4].thr).toBe(-40);
  await expect(page.locator('#spanel')).toContainText('Max sänk.');
  await page.waitForTimeout(1400); // Ångra slår ihop ändringar som kommer tätt
  await page.locator('#f-feq-reset').click();
  await expect.poll(async () => { const b = (await heard(page)).feq[4]; return [b.on, b.dyn]; }).toEqual([false, false]);
  await page.locator('#undo, [aria-label*="Ångra"]').first().click();
  await expect.poll(async () => (await heard(page)).feq[4].dyn).toBe(true);
});

test('Precis: brytaren för hela Precis-EQ; grafen visar låtens fina spektrum', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  await expect(page.locator('#feq polygon')).toHaveCount(1); // fint spektrum (yta) i stället för 24 staplar
  await page.locator('#f-feq-on').check();
  await setRange(page.locator('#f-feq-0-gain'), -5);
  await expect.poll(async () => (await heard(page)).feq[0].on).toBe(true);
  await page.locator('[data-enable="feq"]').uncheck();
  await expect.poll(async () => (await heard(page)).feq.some((b) => b.on)).toBe(false);
  await page.locator('[data-enable="feq"]').check();
  await expect.poll(async () => (await heard(page)).feq[0].on).toBe(true);
});

test('Precis ryms i halv höjd på 411×890 ', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  await pickType(page, 'Notch');
  const sp = page.locator('#spanel');
  const box = await sp.evaluate((e) => ({ scroll: e.scrollHeight, client: e.clientHeight, kids: [...e.children].map((c) => [c.className.slice(0, 20) || c.tagName, Math.round(c.getBoundingClientRect().height)]) }));
  expect(box.scroll).toBeLessThanOrEqual(box.client + 2);
});
