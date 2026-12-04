import { test, expect } from '@playwright/test';
// Bottenarket når skärmens nederkant (bakgrunden går bakom navigeringsfältet), men innehållet slutar ovanför systemfältet.
test('bottenarket når nederkanten och innehållet håller sig ovanför systemfältet', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto('/?sim=1&mic=1');
  await page.addStyleTag({ content: ':root { --safe-area-inset-bottom: 48px !important; }' });
  const r = await page.evaluate(() => {
    const sh = document.querySelector('.sheet2').getBoundingClientRect(), pan = document.querySelector('#spanel'), ps = getComputedStyle(document.querySelector('.sheet2'));
    return { shBottom: sh.bottom, vh: innerHeight, pad: parseFloat(ps.paddingBottom), panBottom: pan.getBoundingClientRect().bottom };
  });
  expect(r.shBottom).toBeGreaterThanOrEqual(r.vh - 1);
  expect(r.pad).toBeGreaterThanOrEqual(48);
  expect(r.panBottom).toBeLessThanOrEqual(r.vh - 48 + 1);
});
