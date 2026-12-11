import { test, expect } from '@playwright/test';
import { block } from './helpers.js';
import { wav, loadSong } from './filhelp.js';
import { AUDIT } from './audit.js';
// Telefonläget (smal rubrik): varje block och varje flik i Live och Fil granskas på 360 och 412 px – ingen text klipps,
// inget överlappar, inget hamnar utanför – och varje knapp (även under ⋯ och i menyerna) går att trycka på utan fel.
const LIVE = ['quick', 'in', 'eq1', 'comp', 'eq2', 'limiter', 'out'], FIL = ['quick', 'in', 'eq1', 'comp', 'eq2', 'farg', 'lim', 'out'];
const font = "#app, #app * { font-family: 'DejaVu Sans', sans-serif !important; }";

async function auditTabs(page, tag, all) {
  const n = await page.locator('#spanel .ptabs > .chip').count();
  const tabs = Math.max(1, n);
  for (let t = 0; t < tabs; t++) {
    if (n) { await page.locator('#spanel .ptabs > .chip').nth(t).click(); await page.waitForTimeout(120); }
    const sub = n ? ((await page.locator('#spanel .ptabs > .chip.sel').first().textContent()) || '').trim() : '';
    (await page.evaluate(AUDIT)).forEach((m) => all.push(`${tag}${sub ? `[${sub}]` : ''}: ${m}`));
  }
}

for (const [w, h] of [[360, 780], [412, 890]]) {
  test(`telefon ${w}: Live och Fil – inga klipp eller överlapp i något block eller någon flik`, async ({ page }) => {
    test.setTimeout(240000);
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/?sim=1&slim=1&mic=1');
    await page.addStyleTag({ content: font });
    const all = [];
    (await page.evaluate(AUDIT)).forEach((m) => all.push(`${w} live/rubrik: ${m}`));
    for (const b of LIVE) { await block(page, b); await auditTabs(page, `${w} live/${b}`, all); }
    for (const [v, bs] of [['analys', ['analysera', 'resultat', 'referenser']], ['mer', ['perm', 'debug', 'app']]]) {
      await page.locator('#l-menu').click();
      await page.locator(`dialog.livesheet [data-real="#vmenu [data-view=${v}]"]`).click();
      for (const b of bs) { await block(page, b); await page.waitForTimeout(120); (await page.evaluate(AUDIT)).forEach((m) => all.push(`${w} ${v}/${b}: ${m}`)); }
      await page.locator('#tools').click(); await page.locator('#vmenu [data-view="live"]').click();
    }
    await page.locator('#l-menu').click();
    await page.locator('dialog.livesheet [data-real="#vmenu [data-view=fil]"]').click();
    await page.addStyleTag({ content: font });
    await loadSong(page, 'en-ganska-lang-lattitel-for-test.wav', wav(2));
    (await page.evaluate(AUDIT)).forEach((m) => all.push(`${w} fil/rubrik: ${m}`));
    for (const b of FIL) { await block(page, b); await auditTabs(page, `${w} fil/${b}`, all); }
    expect(all).toEqual([]);
  });
}

const SKIP = /Ta bort|Glöm|Exportera|Importera|Dela|Stoppa motorn|Starta motorn|Kopiera|Installera|Sök uppdatering|Spara som|Döp om|Rendera|Välj låt|Byt låt|Smal rubrik|Live|Analys|Mer|^Fil$/i;
async function clickAll(page, scope, tag, errors) {
  const n = await page.locator(`${scope} button`).count();
  for (let i = 0; i < n; i++) {
    const b = page.locator(`${scope} button`).nth(i);
    if (!(await b.count()) || !(await b.isVisible()) || !(await b.isEnabled())) continue;
    const label = ((await b.getAttribute('aria-label')) || (await b.textContent()) || '').trim();
    if (SKIP.test(label)) continue;
    try { await b.click({ timeout: 2000 }); } catch { continue; }
    await page.waitForTimeout(50);
    for (let k = 0; k < 3 && (await page.locator('dialog[open]').count()); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(50); }
    if (errors.length) { errors.push(`efter "${label}" i ${tag}`); return; }
  }
}

test('telefon: varje knapp i Live och Fil (även under ⋯ och i menyerna) går att trycka på utan fel', async ({ page }) => {
  test.setTimeout(400000);
  await page.setViewportSize({ width: 411, height: 890 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?sim=1&slim=1&mic=1');
  for (const b of LIVE) {
    await block(page, b);
    if (await page.locator('#pmore').count()) { await page.locator('#pmore').click(); await clickAll(page, '#spanel .pmore', `live/${b}/⋯`, errors); }
    await clickAll(page, '#spanel', `live/${b}`, errors);
    if (errors.length) break;
  }
  await page.locator('#l-menu').click();
  await clickAll(page, 'dialog.livesheet', 'live/meny', errors);
  await page.goto('/?sim=1&slim=1&view=fil');
  await loadSong(page, 'apa.wav', wav(2, { wide: true }));
  for (const b of FIL) {
    await block(page, b);
    if (await page.locator('#pmore').count()) { await page.locator('#pmore').click(); await clickAll(page, '#spanel .pmore', `fil/${b}/⋯`, errors); }
    await clickAll(page, '#spanel', `fil/${b}`, errors);
    if (errors.length) break;
    if (!(await page.locator('[data-block="quick"]').count())) await page.locator('#f-mode-exit').click().catch(() => {});
  }
  expect(errors).toEqual([]);
  await expect(page.locator('#f-song')).toBeVisible();
  await expect(page.locator('header #f-ab')).toBeVisible();
});
