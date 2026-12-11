// Androids bakåtknapp: stänger överst först (ark, meny, uppdraget ark, läge i Fil), går sedan till Live – stänger aldrig appen med ett ark öppet.
import { test, expect } from '@playwright/test';
import { block } from './helpers.js';
import { wav, loadSong } from './filhelp.js';

const back = (page) => page.evaluate(() => window.__back());

test('bakåt stänger ark, meny, uppdraget ark och läge – sedan till Live', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await page.locator('#f-song').click();
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  expect(await back(page)).toBe('dialog');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.locator('#menu').click();
  await expect(page.locator('#vmenu')).toBeVisible();
  expect(await back(page)).toBe('menu');
  await expect(page.locator('#vmenu')).toBeHidden();
  await block(page, 'quick');
  await page.locator('[data-block="quick"]').click(); // valt block igen = uppdraget
  await expect(page.locator('#app.xpand')).toHaveCount(1);
  expect(await back(page)).toBe('sheet');
  await expect(page.locator('#app.xpand')).toHaveCount(0);
  await page.locator('#f-song').click();
  await page.locator('[data-fmode="compare"]').click();
  await expect(page.locator('#f-mode-exit')).toBeVisible();
  expect(await back(page)).toBe('mode');
  await expect(page.locator('[data-block="quick"]')).toBeVisible();
  expect(await back(page)).toBe('view');
  await expect(page.locator('header h1')).toHaveText('Masterlab');
  expect(await back(page)).toBe('app');
});

test('bakåt och tryck utanför stänger panelens ⋯-meny (smal rubrik)', async ({ page }) => {
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1&slim=1');
  await page.locator('[data-block="comp"]').click();
  await page.locator('#pmore').click();
  await expect(page.locator('#spanel .pmore')).toBeVisible();
  expect(await page.evaluate(() => window.__back())).toBe('menu');
  await expect(page.locator('#spanel .pmore')).toBeHidden();
  await page.locator('#pmore').click();
  await page.mouse.click(200, 160); // i grafen
  await expect(page.locator('#spanel .pmore')).toBeHidden();
});
