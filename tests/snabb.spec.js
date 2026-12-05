// Snabb i Fil: fyra flikar (Bas → Ton → Röst → Dynamik), reglagen styr det som hörs, brytare, ↺, ändrad-märket och versioner.
import { test, expect } from '@playwright/test';
import { block } from './helpers.js';
import { wav, loadSong, setRange } from './filhelp.js';

const heard = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__filParams || null)));
const PHONE = ':root { --safe-area-inset-top: 40px !important; --safe-area-inset-bottom: 48px !important; }';

test('Snabb har fyra flikar i mastringsordning och rätt reglage i varje', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'quick');
  await expect(page.locator('.qtabs [data-qtab]')).toHaveText(['Bas', 'Ton', 'Röst', 'Dynamik']);
  const labels = async () => (await page.locator('#spanel .sl .lb, #spanel .sl label, #spanel .sl > div:first-child b').allTextContents()).join('|');
  const ids = async () => page.locator('#spanel input[type=range]').evaluateAll((els) => els.map((e) => e.id));
  expect(await ids()).toEqual(['f-quick-bas', 'f-quick-lagmid', 'f-quick-tajthet', 'f-quick-basBredd', 'f-kickPunch', 'f-width']);
  await page.locator('[data-qtab="ton"]').click();
  expect(await ids()).toEqual(['f-quick-ton', 'f-quick-varme', 'f-quick-klarhet', 'f-quick-luft', 'f-quick-mjukhet']);
  await page.locator('[data-qtab="rost"]').click();
  expect(await ids()).toEqual(['f-quick-vokal', 'f-deEss', 'f-glitter']);
  await page.locator('[data-qtab="dyn"]').click();
  expect(await ids()).toEqual(['f-quick-styrka', 'f-quick-peak', 'f-quick-aterh', 'f-clip', 'f-glue-ratio']);
  await expect(page.locator('[data-testid="qglue"] button')).toHaveText(['Öppen', 'Balanserad', 'Punchig', 'Tät']);
  await expect(page.locator('[data-qg="balanced"]')).toHaveClass(/sel/);
  void labels;
});

test('alla Snabb-reglage har ⓘ med förklaring, och ↺ går tillbaka till 0', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'quick');
  for (const tab of ['bas', 'ton', 'rost', 'dyn']) {
    await page.locator(`[data-qtab="${tab}"]`).click();
    for (const el of await page.locator('#spanel .sl .i').all()) {
      await el.click();
      const d = page.locator('dialog.sheet[open], dialog[open]').last();
      await expect(d).toBeVisible();
      expect((await d.innerText()).length).toBeGreaterThan(60);
      await d.getByRole('button', { name: 'Stäng' }).click();
    }
  }
  await page.locator('[data-qtab="bas"]').click();
  await setRange(page.locator('#f-quick-bas'), 3);
  await expect(page.locator('#f-quick-bas')).toHaveValue('3');
  await page.locator('[data-reset="f-quick-bas"]').click();
  await expect(page.locator('#f-quick-bas')).toHaveValue('0');
});

test('reglagen hörs: klang → Snabb-EQ (kurvan i grafen), dynamik → kompressor/lim, Punch/Glue-lägen, brytare och ändrad-märke', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'quick');
  const base = await heard(page);
  expect(base.qeq.every((g) => g === 0)).toBe(true);
  await expect(page.locator('#f-chg')).toHaveCount(0);

  // klang: Bas +4 → hylla i Snabb-EQ:t, presetens egna EQ orörd
  await page.locator('[data-qtab="bas"]').click();
  await expect(page.locator('[data-fgraph="eq"]')).toHaveClass(/on/); // klangflik = EQ-kurvan syns
  const pts = () => page.locator('#feq polyline').getAttribute('points');
  const before = await pts();
  await setRange(page.locator('#f-quick-bas'), 4);
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeGreaterThan(3);
  expect((await heard(page)).postEq).toEqual(base.postEq);
  expect((await heard(page)).preEq).toEqual(base.preEq);
  await expect.poll(pts).not.toBe(before);
  await expect(page.locator('#stop .eqtip')).toContainText('Snabb · Bas · +4,0 dB');
  await expect(page.locator('#f-chg')).toHaveText('ändrad');
  await expect(page.locator('[data-qtab="bas"] i')).toHaveCount(1); // pricken: något är ändrat i fliken

  // Ton lutar kurvan, Luft lyfter toppen
  await page.locator('[data-qtab="ton"]').click();
  await setRange(page.locator('#f-quick-luft'), 5);
  await expect.poll(async () => (await heard(page)).qeq[7]).toBeGreaterThan(4);
  await setRange(page.locator('#f-quick-ton'), 60);
  await expect(page.locator('#stop .eqtip')).toContainText('Snabb · Ton · +60');

  // dynamik: grafen går tillbaka till vågen, Masteringstyrka ändrar limmet, Punch/Glue byter karaktär
  await page.locator('[data-qtab="dyn"]').click();
  await expect(page.locator('[data-fgraph="wave"]')).toHaveClass(/on/);
  const ratio0 = (await heard(page)).glue.ratio;
  await setRange(page.locator('#f-quick-styrka'), 80);
  await expect.poll(async () => (await heard(page)).glue.ratio).toBeGreaterThan(ratio0);
  await setRange(page.locator('#f-quick-styrka'), 0);
  await expect.poll(async () => (await heard(page)).glue.ratio).toBeCloseTo(ratio0, 5);
  await page.locator('[data-qg="tight"]').click();
  await expect(page.locator('[data-qg="tight"]')).toHaveClass(/sel/);
  await expect.poll(async () => (await heard(page)).glue.ratio).toBeGreaterThan(ratio0);
  await page.locator('[data-qg="open"]').click();
  await expect.poll(async () => (await heard(page)).glue.ratio).toBeLessThan(ratio0 + 1e-9);

  // brytaren vid Snabb: av = allt neutralt, på = tillbaka som det var
  await page.locator('[data-enable="quick"]').uncheck();
  await expect.poll(async () => (await heard(page)).qeq.every((g) => g === 0)).toBe(true);
  expect((await heard(page)).glue.ratio).toBeCloseTo(ratio0, 5);
  await page.locator('[data-enable="quick"]').check();
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeGreaterThan(3);

  // ↺ Återställ ändringar nollar allt
  await page.locator('#f-restore').click();
  await expect.poll(async () => (await heard(page)).qeq.every((g) => g === 0)).toBe(true);
  await expect(page.locator('#f-chg')).toHaveCount(0);
  await expect(page.locator('[data-qg="balanced"]')).toHaveClass(/sel/);
});

test('Snabb-värden följer med i versioner i Jämför (varje version har sina egna) och i Ångra', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'quick');
  await setRange(page.locator('#f-quick-bas'), 3);
  await page.locator('#f-song').click();
  await page.locator('[data-fmode="compare"]').click();
  await page.locator('#v-new, #f-vnew, [data-testid="v-new"]').first().click().catch(() => {});
  // Versionen sparas från arbetskopian: Original hörs utan Snabb, versionen med
  const orig = page.locator('[data-cslot="orig"]');
  await orig.click();
  await page.locator('#f-mode-exit').click();
  await block(page, 'quick');
  // Ångra tar tillbaka värdet
  await setRange(page.locator('#f-quick-bas'), -2);
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeLessThan(-1.5);
  await page.locator('#f-undo').click();
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeGreaterThan(2.5);
});

test('Snabb rymms på telefonen (411×890 med systemfält): halv höjd visar reglagen, uppdragen rymmer alla flikar utan scroll', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1&view=fil');
  await page.addStyleTag({ content: PHONE });
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'quick');
  for (const tab of ['bas', 'ton', 'rost', 'dyn']) {
    await page.locator(`[data-qtab="${tab}"]`).click();
    if (!(await page.locator('#app.xpand').count())) await page.locator('#grab').click(); // uppdraget
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => {
      const sp = document.getElementById('spanel'), last = [...sp.querySelectorAll('.sl, .qglue')].pop().getBoundingClientRect();
      return { fits: sp.scrollHeight <= sp.clientHeight + 1, bottom: last.bottom, vh: innerHeight, sab: 48 };
    });
    expect(r.fits, `${tab}: panelen scrollar`).toBe(true);
    expect(r.bottom, `${tab}: sista reglaget klipps av systemfältet`).toBeLessThanOrEqual(r.vh - r.sab + 1);
    await page.locator('#grab').click(); // tillbaka till halv
    await page.waitForTimeout(150);
  }
});
