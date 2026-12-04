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

// Telefonens webbvy: 411×890 med status- och navigeringsfält (systemfälten ligger innanför höjden)
const PHONE = ":root { --safe-area-inset-top: 28px !important; --safe-area-inset-bottom: 46px !important; } #app, #app * { font-family: 'DejaVu Sans', sans-serif !important; }"; // värsta fall: CI:ns breda reservtypsnitt

test('tryck på valt block igen expanderar upp till rubriken (bara A/B kvar), ett tryck till återställer', async ({ page }) => {
  const { wav, loadSong } = await import('./filhelp.js');
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'x.wav', wav(2));
  await page.locator('[data-block="eq1"]').click();
  await page.locator('[data-block="eq1"]').click();
  await expect(page.locator('#stop')).toBeHidden();
  await expect(page.locator('#f-ab')).toBeVisible();
  for (const id of ['#f-song', '#f-exportbtn', '#f-preset', '#f-auto', '#f-undo']) await expect(page.locator(id)).toBeHidden();
  await expect(page.locator('#corr')).toBeAttached(); // rubrikens knappar finns kvar
  await page.locator('#f-ab').click(); // A/B fungerar i expanderat läge
  await page.locator('[data-block="eq1"]').click();
  await expect(page.locator('#stop')).toBeVisible();
  await expect(page.locator('#f-preset')).toBeVisible();
  // Live: samma sak, Före/Efter blir kvar
  await page.goto('/?sim=1');
  await page.locator('[data-block="quick"]').click();
  await expect(page.locator('#stop')).toBeHidden();
  await expect(page.locator('#onoff')).toBeVisible();
  await expect(page.locator('#preset')).toBeHidden();
  await page.locator('[data-block="quick"]').click();
  await expect(page.locator('#preset')).toBeVisible();
});

test('på telefonen: alla EQ-flikar ryms i vanlig vy, och alla flikar i alla block ryms expanderade (Live och Låt)', async ({ page }) => {
  test.setTimeout(240000);
  const { wav, loadSong } = await import('./filhelp.js');
  await page.setViewportSize({ width: 411, height: 890 });
  const over = () => page.locator('#spanel').evaluate((e) => e.scrollHeight - e.clientHeight);
  const bad = [];
  const run = async (view, blocks) => {
    for (const b of blocks) {
      if (!(await page.locator(`[data-block="${b}"].on`).count())) await page.locator(`[data-block="${b}"]`).click();
      if (await page.locator('#app.xpand').count()) await page.locator(`[data-block="${b}"]`).click();
      const n = await page.locator('#spanel .bandrow .chip').count();
      for (let t = 0; t < Math.max(1, n); t++) {
        if (n) await page.locator('#spanel .bandrow .chip').nth(t).click();
        const o1 = await over();
        if (/eq/.test(b) && o1 > 4) bad.push(`${view}/${b}/${t} vanlig: ${o1} px`);
        await page.locator(`[data-block="${b}"]`).click();
        const o2 = await over();
        if (o2 > 4) bad.push(`${view}/${b}/${t} expanderad: ${o2} px`);
        await page.locator(`[data-block="${b}"]`).click();
      }
    }
  };
  await page.goto('/?sim=1&mic=1'); await page.addStyleTag({ content: PHONE });
  await run('live', ['quick', 'in', 'eq1', 'comp', 'eq2', 'limiter', 'out']);
  await page.goto('/?sim=1&view=fil'); await page.addStyleTag({ content: PHONE });
  await loadSong(page, 'x.wav', wav(2));
  await run('fil', ['quick', 'in', 'eq1', 'comp', 'eq2', 'farg', 'lim', 'out']);
  expect(bad, 'flikar som klipps').toEqual([]);
});

// ---- Bottenarket (layout B): handtag, tre höjder, blockraden överst i arket ----
test('bottenarket: blockraden ligger överst i arket, ovanför panelen, och alla åtta block syns utan scroll', async ({ page }) => {
  const { wav, loadSong } = await import('./filhelp.js');
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'x.wav', wav(2));
  const r = await page.evaluate(() => {
    const b = document.querySelector('.sheet2 > .blocks').getBoundingClientRect(), p = document.querySelector('#spanel').getBoundingClientRect(), g = document.querySelector('#grab').getBoundingClientRect();
    const items = [...document.querySelectorAll('.sheet2 .blk')].map((e) => e.getBoundingClientRect());
    return { blocksAbovePanel: b.bottom <= p.top + 1, grabAboveBlocks: g.bottom <= b.top + 1, n: items.length, allInside: items.every((i) => i.left >= 0 && i.right <= innerWidth + 1) };
  });
  expect(r).toEqual({ blocksAbovePanel: true, grabAboveBlocks: true, n: 8, allInside: true });
});

test('bottenarket: handtaget växlar halv ⇄ uppdraget, och dragning ned ger nere-läge (bara blockraden) där ett block öppnar arket igen', async ({ page }) => {
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1');
  const grab = page.locator('#grab');
  await expect(page.locator('#stop')).toBeVisible();
  await grab.click(); // halv → uppdraget
  await expect(page.locator('#stop')).toBeHidden();
  await grab.click(); // uppdraget → halv
  await expect(page.locator('#stop')).toBeVisible();
  // dra handtaget långt nedåt → nere: panelen gömd, blockraden kvar, grafen tar utrymmet
  const gb = await grab.boundingBox();
  const h0 = (await page.locator('#stop').boundingBox()).height;
  await page.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2); await page.mouse.down();
  await page.mouse.move(gb.x + gb.width / 2, gb.y + 400, { steps: 8 }); await page.mouse.up();
  await expect(page.locator('#spanel')).toBeHidden();
  await expect(page.locator('.sheet2 > .blocks')).toBeVisible();
  expect((await page.locator('#stop').boundingBox()).height).toBeGreaterThan(h0 + 150);
  // ett block i nere-läget öppnar arket (halv) och väljer blocket
  await page.locator('[data-block="comp"]').click();
  await expect(page.locator('#spanel')).toBeVisible();
  await expect(page.locator('[data-block="comp"]')).toHaveClass(/\bon\b/);
  // dra handtaget uppåt → uppdraget (grafen gömd)
  const g2 = await grab.boundingBox();
  await page.mouse.move(g2.x + g2.width / 2, g2.y + 10); await page.mouse.down();
  await page.mouse.move(g2.x + g2.width / 2, g2.y - 700, { steps: 8 }); await page.mouse.up();
  await expect(page.locator('#stop')).toBeHidden();
  // arket sparas inte mellan vyer: ny vy börjar halv
  await page.locator('#menu').click(); await page.locator('#vmenu [data-view="analys"]').click();
  await expect(page.locator('#stop')).toBeVisible();
});

test('bottenarket finns i alla vyer (Live, Analys, Fil, Mer) med handtag och blockrad', async ({ page }) => {
  await page.goto('/?sim=1&mic=1');
  for (const v of ['live', 'analys', 'mer']) {
    await page.locator('#menu').click(); await page.locator(`#vmenu [data-view="${v}"]`).click();
    await expect(page.locator('.sheet2 #grab')).toBeVisible();
    expect(await page.locator('.sheet2 .blk').count()).toBeGreaterThanOrEqual(3);
  }
});
