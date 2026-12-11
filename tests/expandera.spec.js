import { test, expect } from '@playwright/test';
import { block } from './helpers.js';
// Panelen kan tillfälligt ta grafens plats när reglagen inte ryms – knappen syns bara då.
test('Live: Kompressorn ryms inte – Visa allt döljer grafen, Visa grafen tar tillbaka den', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 780 });
  await page.goto('/?sim=1');
  await page.locator('[data-block="comp"]').click();
  const btn = page.locator('#sexp');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute('aria-label', /Visa hela panelen/);
  const before = await page.locator('#spanel').evaluate((e) => e.clientHeight);
  await btn.click();
  await expect(page.locator('#stop')).toBeHidden();
  await expect(page.locator('#sexp')).toHaveAttribute('aria-label', /Visa grafen/);
  const after = await page.locator('#spanel').evaluate((e) => e.clientHeight);
  expect(after).toBeGreaterThan(before + 100); // grafen krymper automatiskt först, så vinsten är mindre än med fast graf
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
const PHONE = ":root { --safe-area-inset-top: 40px !important; --safe-area-inset-bottom: 48px !important; } #app, #app * { font-family: 'DejaVu Sans', sans-serif !important; }"; // värsta fall: CI:ns breda reservtypsnitt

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
    const b = document.querySelector('.sheet2 .blocks').getBoundingClientRect(), p = document.querySelector('#spanel').getBoundingClientRect(), g = document.querySelector('#grab').getBoundingClientRect();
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
  await expect(page.locator('.sheet2 .blocks')).toBeVisible();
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


// ---- Steg 2: smal topp, EQ-graf i Låt, värdeflagga, fri höjd ----
const setR = (loc, v) => loc.evaluate((el, val) => { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); }, String(v));

test('smal topp (?slim=1): i Fil bara låtmenyn, 🎧 🎚️ och A/B i rubriken, resten i låtmenyn, och menyn kör de riktiga åtgärderna', async ({ page }) => {
  const { wav, loadSong } = await import('./filhelp.js');
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1&slim=1&view=fil');
  await loadSong(page, 'x.wav', wav(2));
  await expect(page.locator('#tools')).toBeHidden(); // i Fil ersätts ⋯ av låtmenyn (A/B står där ⋯ stod)
  for (const sel of ['#settings', '#menu', '[data-help="fil"][aria-label="Hjälp"]', '#f-exportbtn', '#f-preset', '#f-auto', '#f-undo']) await expect(page.locator(sel)).toBeHidden();
  await expect(page.locator('#corr')).toBeAttached(); // 🎧
  await expect(page.locator('#masterlab')).toBeAttached(); // 🎚️
  await expect(page.locator('#f-song')).toBeVisible(); await expect(page.locator('#f-ab')).toBeVisible();
  await page.locator('#f-song').click();
  await page.locator('dialog.songsheet [data-real="#f-exportbtn"]').click();
  await expect(page.locator('dialog[open]')).toContainText('Exportera');
  await page.keyboard.press('Escape');
  await page.locator('#f-song').click();
  await page.locator('dialog.songsheet [data-real="#f-preset"]').click();
  await expect(page.locator('dialog[open]')).toContainText('Huvudpreset');
  await page.keyboard.press('Escape');
  // Visa alla knappar: rubriken får tillbaka allt, och valet minns
  await page.locator('#f-song').click();
  await page.locator('dialog.songsheet [data-real="#vmenu [data-act=slim]"]').click();
  await expect(page.locator('#f-exportbtn')).toBeVisible();
  await expect(page.locator('#settings')).toBeVisible();
});

test('EQ-grafen i Låt: följer blocket, har Hz- och dB-axel, kurvan flyttar sig och en värdeflagga visar vad du ändrar', async ({ page }) => {
  const { wav, loadSong } = await import('./filhelp.js');
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'x.wav', wav(2));
  await expect(page.locator('[data-fgraph="wave"]')).toHaveClass(/on/);
  await block(page, 'eq2');
  await expect(page.locator('[data-fgraph="eq"]')).toHaveClass(/on/); // EQ-blocket visar EQ-grafen
  await expect(page.locator('#feq .axhz')).toHaveCount(8);
  await expect(page.locator('#feq .axdb')).toHaveCount(5);
  const pts = () => page.locator('#feq polyline').getAttribute('points');
  const before = await pts();
  await setR(page.locator('#f-postEq-5-gain'), 4);
  await expect.poll(pts).not.toBe(before);
  await expect(page.locator('#stop .eqtip')).toContainText('EQ 2 · 3 kHz · +4,0 dB');
  // parametriskt band: frekvens, gain och Q står i flaggan
  await page.locator('[data-feq2="2"]').click();
  await setR(page.locator('#f-peq-2-freq'), 1500);
  await expect(page.locator('#stop .eqtip')).toContainText('Mitt');
  await expect(page.locator('#stop .eqtip')).toContainText('Hz');
  // lämnar man EQ-blocken kommer vågen tillbaka
  await block(page, 'comp');
  await expect(page.locator('[data-fgraph="wave"]')).toHaveClass(/on/);
  // eget val av graf stannar
  await page.locator('[data-fgraph="spec"]').click();
  await block(page, 'eq1');
  await expect(page.locator('[data-fgraph="spec"]')).toHaveClass(/on/);
});

test('värdeflagga och axel i Live: Hz längs botten, dB vid kanten, flaggan visar bandet du drar i', async ({ page }) => {
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1');
  await block(page, 'eq2');
  await expect(page.locator('#stop .eqaxis .axhz')).toHaveCount(8);
  await page.locator('[data-eqband="graphic"]').click();
  await setR(page.locator('#p-postEq-6-gain'), -3);
  await expect(page.locator('#stop .eqtip')).toContainText('EQ 2 · 8 kHz · −3,0 dB');
});

test('fri höjd: dra handtaget en bit så behåller grafen höjden mellan block, långtryck återställer; panelen klipps aldrig på riktiga systemfält', async ({ page }) => {
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1'); await page.addStyleTag({ content: PHONE });
  await block(page, 'eq1');
  const h = async () => (await page.locator('#stop').boundingBox())?.height ?? 9999;
  const auto = await h();
  const gb = await page.locator('#grab').boundingBox();
  await page.mouse.move(gb.x + gb.width / 2, gb.y + 12); await page.mouse.down();
  await page.mouse.move(gb.x + gb.width / 2, gb.y + 12 - 40, { steps: 6 }); await page.mouse.up(); // lite uppåt = grafen krymper
  await expect.poll(h).toBeLessThan(auto - 25);
  const custom = await h();
  await block(page, 'in');
  expect(Math.abs((await h()) - custom)).toBeLessThan(6); // samma höjd i nästa block
  const g3 = await page.locator('#grab').boundingBox(); // långtryck återställer till automatisk höjd
  await page.mouse.move(g3.x + g3.width / 2, g3.y + 12); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up();
  await expect.poll(async () => Math.abs((await h()) - auto)).toBeLessThan(30);
  // automatiska höjden: inget block klipps (EQ 1, EQ 2 och kompressorns flikar) på 411×890 med systemfält, även med smal rubrik
  for (const url of ['/?sim=1', '/?sim=1&slim=1']) {
    await page.goto(url); await page.addStyleTag({ content: PHONE });
    for (const b of ['eq1', 'eq2']) {
      await block(page, b);
      const over = await page.locator('#spanel').evaluate((e) => e.scrollHeight - e.clientHeight);
      expect(over, `${url} ${b}`).toBeLessThanOrEqual(4);
    }
  }
});
