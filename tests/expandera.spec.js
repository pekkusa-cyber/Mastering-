import { test, expect } from '@playwright/test';
// Panelen kan tillfälligt ta grafens plats när reglagen inte ryms – knappen syns bara då.
test('Live: Kompressorn ryms inte – Visa allt döljer grafen, Visa grafen tar tillbaka den', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 780 });
  await page.goto('/?sim=1');
  await page.locator('[data-block="comp"]').click();
  const btn = page.locator('#sexp');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveText(/Visa allt/);
  const before = await page.locator('#spanel').evaluate((e) => e.clientHeight);
  await btn.click();
  await expect(page.locator('#stop')).toBeHidden();
  await expect(page.locator('#sexp')).toHaveText(/Visa grafen/);
  const after = await page.locator('#spanel').evaluate((e) => e.clientHeight);
  expect(after).toBeGreaterThan(before + 150);
  // reglagen fungerar fortfarande i expanderat läge, och läget följer med till nästa block
  await page.locator('[data-block="limiter"]').click();
  await expect(page.locator('#stop')).toBeHidden();
  await page.locator('#sexp').click();
  await expect(page.locator('#stop')).toBeVisible();
});

test('knappen syns inte när allt redan ryms, och byte av vy återställer', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto('/?sim=1');
  await page.locator('[data-block="in"]').click();
  await expect(page.locator('#sexp')).toBeHidden();
  await page.setViewportSize({ width: 412, height: 700 });
  await page.locator('[data-block="comp"]').click();
  await page.locator('#sexp').click();
  await expect(page.locator('#stop')).toBeHidden();
  await page.locator('#menu').click(); await page.locator('#vmenu [data-view="analys"]').click();
  await page.locator('#menu').click(); await page.locator('#vmenu [data-view="live"]').click();
  await expect(page.locator('#stop')).toBeVisible();
});

test('Fil: EQ med låt – Visa allt ger fadrarna mer höjd', async ({ page }) => {
  const { wav, loadSong } = await import('./filhelp.js');
  await page.setViewportSize({ width: 360, height: 700 });
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'x.wav', wav(2));
  await page.locator('[data-block="eq2"]').click();
  const hidden = (e) => e.scrollHeight - e.clientHeight; // hur mycket av panelen som inte syns
  const h0 = await page.locator('#spanel').evaluate(hidden);
  expect(h0).toBeGreaterThan(4);
  await page.screenshot({ path: 'test-results/exp-fore.png' });
  await page.locator('#sexp').click();
  await expect(page.locator('#stop')).toBeHidden();
  await page.screenshot({ path: 'test-results/exp-efter.png' });
  // hela EQ:n (fadrar, M/S, frekvenser) syns utan att scrolla
  expect(await page.locator('#spanel').evaluate(hidden)).toBeLessThanOrEqual(4);
});

test('EQ 1 och EQ 2 (8 band) ryms helt utan scroll på en vanlig telefon (411×890)', async ({ page }) => {
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1');
  for (const b of ['eq1', 'eq2']) {
    await page.locator(`[data-block="${b}"]`).click();
    if (b === 'eq2') await page.locator('#spanel .bandrow .chip').first().click();
    const over = await page.locator('#spanel').evaluate((e) => e.scrollHeight - e.clientHeight);
    expect(over, `${b} är ${over} px för hög`).toBeLessThanOrEqual(4);
    await expect(page.locator('#sexp')).toBeHidden();
  }
});
