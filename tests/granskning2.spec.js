// Fel som hittades i totalgranskningen (dec 2026): låtens Match-EQ ska följa med överallt, A/B efter Jämför, assistentens förslag.
import { test, expect } from '@playwright/test';
import { block } from './helpers.js';
import { wav, loadSong, setRange } from './filhelp.js';

const heard = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__filParams || null)));
async function setMatch(page, db) {
  await block(page, 'eq1');
  await page.locator('[data-feq1="match"]').click();
  await setRange(page.locator('#f-matchEq-0-gain'), db);
  await expect.poll(async () => (await heard(page)).matchEq[0].gain).toBe(db);
}

test('låtens Match-EQ ligger kvar efter Återställ alla, Behåll i Jämför och Skicka till Fil', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await setMatch(page, 3);
  await block(page, 'out');
  await page.locator('#f-reset-all').click();
  await expect.poll(async () => (await heard(page)).matchEq[0].gain).toBe(3);
  // version utan Match-EQ i filen → Behåll ska ändå ge låtens Match-EQ
  const { exportFileSettings, sanitizeFile, fileNeutral } = await import('../src/master.js');
  const buf = Buffer.from(exportFileSettings({ name: 'Ren', params: sanitizeFile({ ...fileNeutral(), deEss: 30 }), enabled: {}, presetId: '' }));
  await page.locator('#f-song').click();
  await page.locator('#f-import').setInputFiles([{ name: 'Ren.json', mimeType: 'application/json', buffer: buf }]);
  await page.locator('[data-cslot]', { hasText: 'Ren' }).click();
  await page.locator('#f-keep').click();
  await expect(page.locator('[data-block="quick"]')).toBeVisible();
  await expect.poll(async () => (await heard(page)).matchEq[0].gain).toBe(3);
  expect((await heard(page)).deEss).toBe(30);
});

test('efter Original i Jämför går Stäng tillbaka till B (mastrat), inte till A', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await page.locator('#f-song').click();
  await page.locator('[data-fmode="compare"]').click();
  await page.locator('[data-cslot="orig"]').click();
  await expect(page.locator('#f-ab')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#f-mode-exit').click();
  await expect(page.locator('#f-ab')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#f-abnote')).toBeHidden();
});

test('Assistentens förslag spelas med låtens Match-EQ och genom Snabb-lagret', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await setMatch(page, -2);
  await page.locator('#f-song').click();
  await page.locator('[data-fmode="assist"]').click();
  await page.locator('[data-astep="3"]').click();
  await page.locator('[data-apick="C"]').click();
  await expect.poll(async () => (await heard(page)).matchEq[0].gain).toBe(-2);
  expect((await heard(page)).quick.glue).toBe('balanced'); // lagret är applicerat (neutralt efteråt)
});
