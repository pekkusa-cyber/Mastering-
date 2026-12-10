import { test, expect } from '@playwright/test';
import { block, go } from './helpers.js';
import { wav, loadSong, setRange, qt } from './filhelp.js';

test('på/av, solo på en del och M/S på ett band (bara i lyssningen)', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'brett.wav', wav(3, { wide: true }));
  await block(page, 'quick');
  await qt(page, 'f-deEss');
  await page.getByLabel('S-ljud (de-esser) på/av').uncheck();
  await expect(page.locator('[data-sl="f-deEss"]')).toHaveClass(/off/);
  await block(page, 'out');
  await page.getByRole('button', { name: 'Slå på allt' }).click();
  await block(page, 'quick');
  await expect(page.getByLabel('S-ljud (de-esser) på/av')).toBeChecked();
  // Solo på en hel del
  await qt(page, 'f-clip');
  await page.locator('[data-sl="f-clip"] .solo').click();
  await expect(page.getByTestId('listenbar')).toContainText('Solo: Soft clip');
  // M/S på ett band i EQ 1
  await block(page, 'eq1');
  await page.locator('[data-fasolo="preEq:3"]').click();
  await expect(page.getByTestId('listenbar')).toContainText('Bara EQ 1 250–500 Hz');
  await page.locator('[data-famute="preEq:3"]').click();
  await expect(page.getByTestId('listenbar')).toContainText('Utan EQ 1 250–500 Hz');
  await page.getByRole('button', { name: 'Avsluta lyssningsläge' }).click();
  await expect(page.getByTestId('listenbar')).toHaveCount(0);
  // Δ på de-essern
  await block(page, 'farg');
  await page.locator('#f-delta').click();
  await expect(page.getByTestId('listenbar')).toContainText('Δ S-ljud');
});

test('Lyssna: mobil, mono och loop; mono-kontrollen finns i Export', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'brett.wav', wav(3, { wide: true }));
  await page.locator('#f-listen').click();
  await page.locator('[data-lseg="sim"] [data-lv="mobil"]').click();
  await page.locator('[data-lseg="mono"] [data-lv="on"]').click();
  await page.locator('dialog.listensheet').getByRole('button', { name: 'Stäng' }).click();
  await expect(page.getByTestId('listenbar')).toContainText('Mono');
  await expect(page.getByTestId('listenbar')).toContainText('Som mobil');
  await page.locator('#f-loop').click();
  await expect(page.locator('#f-wave .loop')).toHaveCount(1);
  await page.locator('#f-exportbtn').click();
  await expect(page.getByTestId('mono').locator('tr', { hasText: 'Mellan' })).toContainText(/-\d+\.\d dB/); // brett ljud tappar i mono
});

test('Jämför: versioner, blindtest och Behåll', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page);
  await page.locator('#f-song').click();
  await page.locator('dialog.songsheet [data-fmode="compare"]').click();
  await page.getByRole('button', { name: '+ Ny version' }).click();
  await page.locator('dialog.ask').getByRole('button', { name: 'Spara' }).click();
  await page.getByRole('button', { name: 'Stäng' }).first().click(); // tillbaka till blocken
  await block(page, 'quick');
  await qt(page, 'f-clip');
  await setRange(page.locator('#f-clip'), 5);
  await page.locator('#f-song').click();
  await page.locator('dialog.songsheet [data-fmode="compare"]').click();
  await page.getByRole('button', { name: '+ Ny version' }).click();
  await page.locator('dialog.ask input').fill('Hårdare');
  await page.locator('dialog.ask').getByRole('button', { name: 'Spara' }).click();
  await expect(page.locator('[data-cslot]')).toHaveCount(3); // Original + 2
  await page.getByRole('button', { name: 'Blindtest 🎲' }).click();
  await expect(page.locator('[data-cslot]').first()).toContainText('? 1');
  await page.getByRole('button', { name: 'Visa vilken det var' }).click();
  await page.locator('[data-cslot]', { hasText: 'Version A' }).click();
  await page.getByRole('button', { name: /Behåll/ }).click();
  await block(page, 'quick');
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('0'); // Version A sparades orörd
});

test('Assistent: låt → mål → förslag → finjustera', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await page.getByRole('button', { name: /Assistent/ }).click();
  await expect(page.locator('.steps5 .cur')).toContainText('Låt');
  await page.locator('#f-file').setInputFiles({ name: 'a.wav', mimeType: 'audio/wav', buffer: wav(3) });
  await expect(page.locator('[data-astep="2"]')).toBeEnabled({ timeout: 60000 });
  await page.locator('[data-astep="2"]').click();
  await page.getByRole('button', { name: 'Hög -10' }).click();
  await page.locator('[data-astep="3"]').click();
  await expect(page.locator('[data-apick]')).toHaveCount(4);
  await page.locator('[data-apick="C"]').click();
  await page.locator('[data-astep="4"]').click();
  await block(page, 'quick');
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('3'); // C · Kraftig
});

test('autosparning: låten och inställningarna finns kvar efter omstart', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'sparad.wav', wav(3));
  await expect(page.locator('#f-saved')).toHaveText('✓'); // sparad på telefonen
  await block(page, 'quick');
  await qt(page, 'f-clip');
  await setRange(page.locator('#f-clip'), 4);
  await page.waitForTimeout(800); // sparas lite fördröjt
  await page.goto('/?sim=1&view=fil');
  await expect(page.locator('#f-song')).toContainText('sparad', { timeout: 60000 });
  await expect(page.locator('#f-render-top')).toBeVisible({ timeout: 60000 });
  await page.locator('#f-continue').click(); // frågan: fortsätta eller börja om
  await block(page, 'quick');
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('4');
});

test('Ångra i Fil och Skicka till Fil från Live', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page);
  await block(page, 'quick');
  await qt(page, 'f-clip');
  await setRange(page.locator('#f-clip'), 5);
  await page.getByRole('button', { name: '↶ Ångra i Fil' }).click();
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('0');
  await go(page, 'live');
  await page.getByRole('button', { name: 'Hantera presets' }).click();
  await page.getByRole('button', { name: /Skicka till Fil/ }).click();
  await expect(page.locator('h1')).toHaveText('Fil');
  await expect(page.locator('#f-fromlive')).toContainText('från Live');
});

test('Mätare i grafen och Rendera: ändringar hörs direkt, export kräver färsk rendering', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(3));
  await page.locator('[data-fgraph="meter"]').click();
  await expect(page.getByTestId('livemeters')).toBeVisible();
  await block(page, 'quick');
  await qt(page, 'f-clip');
  await setRange(page.locator('#f-clip'), 5);
  await page.waitForTimeout(1500); // inget renderas av sig självt
  await expect(page.locator('#f-render-top')).toHaveClass(/primary/);
  await page.locator('#f-exportbtn').click();
  await expect(page.locator('dialog[open] #f-export')).toHaveCount(0);
  await page.locator('#f-render-exp').click();
  await expect(page.locator('dialog[open] #f-export')).toBeVisible({ timeout: 60000 });
});

test('spelaren: vågform, spela/paus, stopp och spola genom att trycka på vågen', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(4));
  await expect(page.locator('#f-wave svg rect')).toHaveCount(200);
  const box = await page.locator('#f-wave').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('#f-time')).toHaveText('0:02 / 0:04');
  await page.getByRole('button', { name: 'Spela' }).click();
  await expect(page.getByRole('button', { name: 'Paus' })).toBeVisible();
  await page.getByRole('button', { name: 'Stopp' }).click();
  await expect(page.getByRole('button', { name: 'Spela' })).toBeVisible();
  await expect(page.locator('#f-time')).toHaveText('0:00 / 0:04');
});

test('live-mastringen pausas medan Fil spelar (ingen dubbelmastring)', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1');
  await page.locator('#onoff').click();
  await go(page, 'fil');
  await loadSong(page, 'a.wav', wav(3));
  await page.getByRole('button', { name: 'Spela' }).click();
  await expect.poll(() => page.evaluate(async () => (await window.__sim.getStatus()).bypass)).toBe(true);
  await page.getByRole('button', { name: 'Paus' }).click();
  await expect.poll(() => page.evaluate(async () => (await window.__sim.getStatus()).bypass)).toBe(false);
});

test('album: två låtar mastras till samma nivå och exporteras', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto('/?sim=1&view=fil');
  await page.locator('#f-song').click();
  await page.getByRole('button', { name: /Album/ }).click();
  await page.locator('#a-files').setInputFiles([
    { name: 'spår1.wav', mimeType: 'audio/wav', buffer: wav(3, { gain: 1, seed: 3 }) },
    { name: 'spår2.wav', mimeType: 'audio/wav', buffer: wav(3, { gain: 0.3, seed: 9 }) },
  ]);
  await expect(page.getByTestId('album')).toContainText('spår2.wav');
  const downloads = [];
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  await page.getByRole('button', { name: 'Mastra och exportera alla' }).click();
  await expect(page.locator('#a-msg')).toContainText('2 av 2 låtar klara', { timeout: 120000 });
  const spread = Number((await page.locator('#a-msg').textContent()).match(/([\d.]+) LU/)[1]);
  expect(spread).toBeLessThan(1);
  await expect.poll(() => downloads.length).toBe(2);
});

test('Fil spelar: Masterlab-knappen i rubriken är spärrad så att låten inte mastras två gånger', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1');
  await page.locator('#onoff').click(); // Live-mastringen på
  await go(page, 'fil');
  await loadSong(page, 'a.wav', wav(3));
  await page.getByRole('button', { name: 'Spela' }).click();
  await expect.poll(() => page.evaluate(async () => (await window.__sim.getStatus()).bypass)).toBe(true);
  const masterlab = page.locator('label.rb:has(#masterlab)');
  await expect(masterlab).toHaveClass(/locked/);
  await expect(page.locator('#masterlab')).toBeDisabled();
  await masterlab.click({ force: true }); // försöker slå på ändå
  await expect.poll(() => page.evaluate(async () => (await window.__sim.getStatus()).bypass)).toBe(true);
  // paus släpper spärren och Live-mastringen kommer tillbaka
  await page.getByRole('button', { name: 'Paus' }).click();
  await expect(page.locator('#masterlab')).toBeEnabled();
  await expect.poll(() => page.evaluate(async () => (await window.__sim.getStatus()).bypass)).toBe(false);
});

test('en ny låt öppnas helt orörd: ingen preset, ingen bearbetning, inget att ångra', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav');
  await expect(page.locator('#f-preset')).toHaveText(/Ingen preset/);
  await qt(page, 'f-kickPunch');
  await expect(page.locator('#f-kickPunch')).toHaveValue('0');
  await page.locator('#f-preset').click();
  await page.locator('dialog.sheet').getByRole('option', { name: /Suno-fix/ }).click();
  await expect(page.locator('#f-preset')).toHaveText(/Suno-fix/);
  await expect(page.locator('#f-undo')).toBeEnabled();
  await loadSong(page, 'b.wav', wav(3, { seed: 3 }));
  await expect(page.locator('#f-preset')).toHaveText(/Ingen preset/);
  await qt(page, 'f-kickPunch');
  await expect(page.locator('#f-kickPunch')).toHaveValue('0');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).toHaveValue('0');
  await expect(page.locator('#f-undo')).toBeDisabled();
});

test('versionerna hör till låten: en annan låt visar inte den förras versioner', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav');
  await page.locator('#f-song').click();
  await page.locator('dialog.songsheet [data-fmode="compare"]').click();
  await page.getByRole('button', { name: '+ Ny version' }).click();
  await page.locator('dialog.ask').getByRole('button', { name: 'Spara' }).click();
  await expect(page.locator('[data-cslot]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Stäng' }).first().click();
  await loadSong(page, 'b.wav', wav(3, { seed: 3 }));
  await page.locator('#f-song').click();
  await page.locator('dialog.songsheet [data-fmode="compare"]').click();
  await expect(page.locator('[data-cslot]')).toHaveCount(1); // bara Original
});

test('huvudpreset i raden överst: syns i alla block och sätter hela kedjan på en gång', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page);
  await block(page, 'lim');
  await expect(page.locator('#f-preset')).toBeVisible();
  await page.locator('#f-preset').click();
  await page.locator('dialog.sheet').getByRole('option', { name: /Suno-fix/ }).click();
  await expect(page.locator('#f-preset')).toContainText('Suno-fix');
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('1.5'); // limiterblocket
  await block(page, 'quick');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).not.toHaveValue('0'); // och Snabb
  await expect(page.locator('#spanel')).toContainText('Preset: Suno-fix');
});

test('popup med snurra och förlopp när en låt läses in och när den renderas', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await page.evaluate(() => {
    window.__busy = [];
    new MutationObserver(() => { const p = document.querySelector('#fbusy p'); if (p && window.__busy.at(-1) !== p.textContent) window.__busy.push(p.textContent); })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await loadSong(page, 'popup.wav');
  await expect(page.locator('#fbusy')).toHaveCount(0); // stängs när allt är klart
  let seen = await page.evaluate(() => window.__busy);
  expect(seen.some((t) => t.startsWith('Läser in popup.wav'))).toBe(true);
  expect(seen.some((t) => t.startsWith('Renderar'))).toBe(true);
  await page.evaluate(() => { window.__busy = []; });
  await page.locator('#f-render-top').click();
  await expect.poll(() => page.evaluate(() => window.__busy.some((t) => t.startsWith('Renderar'))), { timeout: 60000 }).toBe(true);
  await expect(page.locator('#fbusy')).toHaveCount(0, { timeout: 60000 });
});

test('presetsen skiljer sig i Färg och Limiter, och Färg/Limiter har egna delpresets', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page);
  const choose = async (sel, name) => { await page.locator(sel).click(); await page.locator('dialog.sheet').getByRole('option', { name: new RegExp(name) }).first().click(); };
  await choose('#f-preset', 'Silkeslen röst');
  await block(page, 'farg');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).toHaveValue('50');
  await block(page, 'lim');
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('0.5');
  await choose('#f-preset', 'Gym');
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('4');
  await block(page, 'farg');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).toHaveValue('25');
  // Delpreset: bara Färg byts, limitern ligger kvar
  await choose('#fmod-farg', 'Jazz');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).toHaveValue('10');
  await block(page, 'lim');
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('4');
  await choose('#fmod-lim', 'Akustisk');
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('0');
});

test('varje reglage i Fil gör sitt jobb: ändrar det som spelas (alla block och flikar)', async ({ page }) => {
  test.setTimeout(240000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page);
  const fp = () => page.evaluate(() => JSON.stringify(window.__filParams));
  const views = [['quick', '[data-qtab="bas"]'], ['quick', '[data-qtab="ton"]'], ['quick', '[data-qtab="rost"]'], ['quick', '[data-qtab="dyn"]'], ['in'], ['eq1', '[data-feq1="graphic"]'], ['eq1', '[data-feq1="match"]'], ['comp', '[data-fcomp="all"]'],
    ...[0, 1, 2, 3].map((i) => ['comp', `[data-fcomp="${i}"]`]), ['eq2', '[data-feq2="graphic"]'], ...[0, 1, 2, 3, 4].map((i) => ['eq2', `[data-feq2="${i}"]`]),
    ...['deEss', 'glitter', 'width', 'glue'].map((k) => ['farg', `[data-ffarg="${k}"]`]), ['lim'], ['out']];
  const dead = [];
  let n = 0;
  for (const [b, sel] of views) {
    await block(page, b);
    if (sel) await page.locator(sel).click();
    const ids = await page.locator('#spanel input[type=range][data-kind]:not([data-kind="amount"])').evaluateAll((els) => els.map((e) => e.id));
    for (const id of ids) {
      const el = page.locator(`#${id}`);
      const before = await fp();
      const [min, max, val] = await el.evaluate((e) => [Number(e.min), Number(e.max), Number(e.value)]);
      await setRange(el, id === 'f-quick-basBredd' || val - min > max - val ? min + (max - min) * 0.1 : max - (max - min) * 0.1); // Bredd i basen: bara mer mono ändrar något när basen redan är bred
      try { await expect.poll(fp, { timeout: 2000 }).not.toBe(before); } catch { dead.push(`${b}${sel || ''} ${id}`); }
      n++;
    }
  }
  expect(n).toBeGreaterThan(60);
  expect(dead, 'reglage som inte ändrar något').toEqual([]);
});

test('✨ Auto: från startsidan (välj låt → klart) och med knappen bredvid huvudpresetten', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto('/?sim=1&view=fil');
  await page.locator('#f-file-auto').setInputFiles({ name: 'auto.wav', mimeType: 'audio/wav', buffer: wav(4, { wide: true }) });
  const res = page.locator('dialog[open]').filter({ hasText: 'Automastring klar' });
  await expect(res).toBeVisible({ timeout: 90000 });
  await expect(res.getByTestId('autoactions')).toContainText('Grund: Suno-fix');
  await expect(res).toContainText('LUFS');
  await res.getByRole('button', { name: 'Lyssna' }).click();
  await expect(page.locator('#f-preset')).toContainText('Suno-fix');
  // Igen med stil Reggae och Kraftig
  await page.locator('#f-auto').click();
  const s = page.locator('dialog[open]').filter({ hasText: '✨ Automastra' });
  await s.locator('[data-astyle="reggae"]').click();
  await s.locator('[data-av="kraftig"]').click();
  await s.locator('#f-auto-go').click();
  await expect(page.locator('dialog[open]').filter({ hasText: 'Automastring klar' })).toBeVisible({ timeout: 90000 });
  await expect(page.locator('#f-preset')).toContainText('Reggae');
  // Ångra tar tillbaka Suno-fix
  await page.locator('#f-auto-undo').click();
  await expect(page.locator('#f-preset')).toContainText('Suno-fix');
});

test('Auto → ⚖ Spara och jämför: versionen sparas och Jämför öppnas med Original + versionen', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto('/?sim=1&view=fil');
  await page.locator('#f-file-auto').setInputFiles({ name: 'jamfor.wav', mimeType: 'audio/wav', buffer: wav(4, { wide: true }) });
  const res = page.locator('dialog[open]').filter({ hasText: 'Automastring klar' });
  await expect(res).toBeVisible({ timeout: 90000 });
  await res.locator('#f-auto-cmp').click();
  await expect(page.locator('[data-cslot]')).toHaveCount(2); // Original + Auto
  await expect(page.locator('[data-cslot]').nth(1)).toContainText('Auto');
  // Kör Auto igen med Kraftig och spara – nu tre
  await page.locator('#f-mode-exit').click();
  await page.locator('#f-auto').click();
  const s = page.locator('dialog[open]').filter({ hasText: '✨ Automastra' });
  await s.locator('[data-av="kraftig"]').click(); await s.locator('#f-auto-go').click();
  const r2 = page.locator('dialog[open]').filter({ hasText: 'Automastring klar' });
  await expect(r2).toBeVisible({ timeout: 90000 });
  await r2.locator('#f-auto-cmp').click();
  await expect(page.locator('[data-cslot]')).toHaveCount(3);
});

test('Spara inställning → Importera inställning: kommer in som en version i Jämför, felaktig fil ger tydligt fel', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav');
  await block(page, 'quick');
  await qt(page, 'f-deEss');
  await setRange(page.locator('#f-deEss'), 42);
  await page.locator('#f-song').click();
  await page.locator('#f-export-set').click();
  await page.locator('#ss-name').fill('Min inställning');
  await page.locator('#ss-file').click();
  await expect(page.locator('#sa-name')).toHaveValue('Min inställning - masterlab');
  const dl = page.waitForEvent('download');
  await page.locator('#sa-save').click();
  const file = await (await dl).path();
  await expect(page.locator('#sa-msg')).toContainText('masterlab.json');
  await page.keyboard.press('Escape');
  // En ny låt (orörd) och importera
  await loadSong(page, 'b.wav', wav(3, { seed: 3 }));
  await page.locator('#f-song').click();
  await page.locator('#f-import').setInputFiles(file);
  await expect(page.locator('[data-cslot]')).toHaveCount(2); // Original + importerad
  await expect(page.locator('[data-cslot]').nth(1)).toContainText('Min inställning');
  await page.locator('#f-mode-exit').click();
  await block(page, 'quick');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).toHaveValue('42');
  // Fel fil
  await page.locator('#f-song').click();
  await page.locator('#f-import').setInputFiles({ name: 'fel.json', mimeType: 'application/json', buffer: Buffer.from('{"foo":1}') });
  await expect(page.getByTestId('impmsg')).toContainText('inte ut som en inställning');
});

test('efter omstart: Fortsätt behåller ändringarna, Börja om ger en orörd låt utan att läsa in den igen (och går att ångra)', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'omstart.wav', wav(3));
  await block(page, 'quick');
  await qt(page, 'f-clip');
  await setRange(page.locator('#f-clip'), 3);
  await page.locator('#f-preset').click();
  await page.locator('dialog.sheet').getByRole('option', { name: /Suno-fix/ }).click();
  await page.waitForTimeout(800);
  await page.goto('/?sim=1&view=fil');
  const ask = page.locator('dialog[open]').filter({ hasText: 'Fortsätta eller börja om?' });
  await expect(ask).toBeVisible({ timeout: 60000 });
  await ask.locator('#f-fresh').click();
  await expect(page.locator('#f-preset')).toContainText('Ingen preset', { timeout: 60000 });
  await block(page, 'quick');
  await qt(page, 'f-clip');
  await expect(page.locator('#f-clip')).toHaveValue('0');
  await expect(page.locator('#f-song')).toContainText('omstart'); // samma låt, inte inläst på nytt
  // Ångra tar tillbaka Suno-fix
  await page.locator('#f-undo').click();
  await expect(page.locator('#f-preset')).toContainText('Suno-fix');
  // Orörd låt vid nästa omstart frågar inte
  await page.locator('#f-preset').click();
  await page.locator('dialog.sheet').getByRole('option', { name: /Orörd/ }).click();
  await page.locator('#f-song').click();
  await page.locator('#f-fresh2').click();
  await page.waitForTimeout(800);
  await page.goto('/?sim=1&view=fil');
  await expect(page.locator('#f-song')).toContainText('omstart', { timeout: 60000 });
  await page.waitForTimeout(1500);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('🎧 på, Fil spelar, 🎧 av: motorn stängs inte (pausen är tillfällig) och Live-mastringen kommer tillbaka efter paus', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1');
  await page.locator('#onoff').click(); // Live-mastring på
  await page.locator('#corr').check({ force: true }); // 🎧 på
  await go(page, 'fil');
  await loadSong(page, 'a.wav', wav(3));
  await page.getByRole('button', { name: 'Spela' }).click();
  await expect.poll(() => page.evaluate(async () => (await window.__sim.getStatus()).bypass)).toBe(true);
  await page.locator('label.rb:has(#corr)').click({ force: true }); // 🎧 av medan Fil spelar
  await expect.poll(() => page.evaluate(async () => (await window.__sim.getStatus()).correction.on)).toBe(false);
  expect(await page.evaluate(async () => (await window.__sim.getStatus()).running)).toBe(true); // motorn står kvar
  await page.locator('#f-play').click();
  await expect.poll(() => page.evaluate(async () => (await window.__sim.getStatus()).bypass)).toBe(false);
  expect(await page.evaluate(async () => (await window.__sim.getStatus()).running)).toBe(true);
});

test('A (originalet): alla reglage är avstängda och visas så, med synlig lista över lyssningshjälp; B ändrar som vanligt', async ({ page }) => {
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'x.wav', wav(2));
  await page.locator('[data-block="comp"]').click();
  await expect(page.locator('#f-abnote')).toBeHidden(); // B: ingen avstängning
  await page.locator('#f-ab').click(); // A
  await expect(page.locator('#f-abnote')).toBeVisible();
  await expect(page.locator('#f-abnote')).toContainText('Originalet');
  await expect(page.locator('#f-abnote')).toContainText('Lika nivå');
  // reglagen går inte att röra på A
  const sl = page.locator('#spanel input[type=range]').first();
  const top = (e) => { let n = e; while (n.parentElement && n.parentElement.id !== 'spanel') n = n.parentElement; return n; }; // reglagets behållare i panelen
  expect(await sl.evaluate((e, f) => getComputedStyle(eval(f)(e)).pointerEvents, top.toString())).toBe('none');
  expect(await sl.evaluate((e, f) => Number(getComputedStyle(eval(f)(e)).opacity), top.toString())).toBeLessThan(0.6);
  // flikarna (band) och blocken går att använda för att titta
  await page.locator('#spanel .bandrow .chip').nth(1).click({ trial: true });
  // Mono och Som mobil syns i raden (de påverkar även A)
  await page.locator('#f-listen').click();
  await page.getByRole('button', { name: 'Mono', exact: true }).first().click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#f-abhelp')).toContainText('Mono');
  // Till B: tillbaka till vanlig vy, reglagen fungerar igen
  await page.locator('#f-to-b').click();
  await expect(page.locator('#f-abnote')).toBeHidden();
  expect(await sl.evaluate((e, f) => getComputedStyle(eval(f)(e)).pointerEvents, top.toString())).not.toBe('none');
});

test('export: filnamnet föreslås med presetens namn, kan döpas om, och mapp kan väljas och tas bort', async ({ page }) => {
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'Home of Almost.wav', wav(2));
  // välj en preset → förslaget innehåller presetens namn
  await page.locator('#f-preset').click();
  await page.locator('dialog[open] [role=option][data-value="varm-lim"]').click();
  await page.waitForTimeout(300);
  await page.locator('#f-render-top').click();
  await expect(page.locator('#f-render-top')).toBeEnabled({ timeout: 60000 });
  await page.waitForTimeout(500);
  await page.locator('#f-exportbtn').click();
  const name = page.locator('dialog[open] #f-exname');
  await expect(name).toHaveValue('Home of Almost - Varm lim 24bit 44k');
  // döp om och exportera: nedladdningen får det nya namnet (förbjudna tecken rensas)
  await name.fill('Home of Almost: reggae/dub');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('dialog[open] #f-export').click()]);
  expect(dl.suggestedFilename()).toBe('Home of Almost reggae dub.wav');
  // byte av bitdjup behåller det man skrivit
  await page.locator('[data-bits="16"]').click();
  await expect(page.locator('dialog[open] #f-exname')).toHaveValue('Home of Almost: reggae/dub');
  // mapp: välj, visa, byt knapptext, ta bort
  await expect(page.locator('dialog[open] #f-exfname')).toContainText('Ingen mapp vald');
  await page.locator('dialog[open] #f-pickfolder').click();
  await expect(page.locator('dialog[open] #f-exfname')).toContainText('Music/Masters');
  await expect(page.locator('dialog[open] #f-pickfolder')).toHaveText('Byt mapp');
  await expect(page.locator('dialog[open] #f-export')).toHaveText('Spara i mappen');
  await expect(page.locator('dialog[open] #f-share')).toBeVisible();
  await page.locator('dialog[open] #f-clearfolder').click();
  await expect(page.locator('dialog[open] #f-exfname')).toContainText('Ingen mapp vald');
  await expect(page.locator('dialog[open] #f-export')).toHaveText('Exportera WAV');
});


test('Spara i Mina inställningar: syns i Huvudpreset bland de inbyggda, går att växla till och ta bort; import lägger också till i listan', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav');
  await block(page, 'quick');
  await qt(page, 'f-deEss');
  await setRange(page.locator('#f-deEss'), 37);
  await page.locator('#f-song').click();
  await page.locator('#f-export-set').click();
  await page.locator('#ss-name').fill('Varm kväll');
  await page.locator('#ss-mine').click();
  await expect(page.locator('#ss-msg')).toContainText('Mina inställningar');
  await page.keyboard.press('Escape');
  await expect(page.locator('#f-preset')).toContainText('Varm kväll');
  // ändra något, välj en inbyggd preset, byt tillbaka till den egna: värdet kommer tillbaka
  await page.locator('#f-preset').click();
  await expect(page.locator('dialog[open] .popt').first()).toContainText('Varm kväll'); // överst, före de inbyggda
  await page.locator('dialog[open] [role=option][data-value="jazz"]').click();
  await block(page, 'quick');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).not.toHaveValue('37');
  await page.locator('#f-preset').click();
  await page.locator('dialog[open] .popt', { hasText: 'Varm kväll' }).click();
  await block(page, 'quick');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).toHaveValue('37');
  // ↺ (Återställ alla) går tillbaka till den egna inställningen, inte till neutralt
  await qt(page, 'f-deEss');
  await setRange(page.locator('#f-deEss'), 5);
  await block(page, 'out');
  await page.locator('#f-reset-all').click();
  await block(page, 'quick');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).toHaveValue('37');
  // Ta bort den egna
  await page.locator('#f-preset').click();
  await page.locator('dialog[open] [data-del], dialog[open] .pdel').first().click();
  await page.locator('dialog.ask').getByRole('button', { name: 'Ta bort' }).click();
  await expect(page.locator('dialog[open] .popt', { hasText: 'Varm kväll' })).toHaveCount(0); // borta ur listan
  await page.keyboard.press('Escape');
  await expect(page.locator('#f-preset')).not.toContainText('Varm kväll');
});


test('egen preset med sparad Match-EQ: matchningen kommer tillbaka när presetten väljs', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav');
  await block(page, 'eq1');
  await page.locator('[data-feq1="match"]').click();
  await setRange(page.locator('#f-matchEq-3-gain'), 3);
  await page.locator('#f-song').click();
  await page.locator('#f-export-set').click();
  await page.locator('#ss-name').fill('Matchad');
  await page.locator('#ss-mine').click();
  await page.keyboard.press('Escape');
  await setRange(page.locator('#f-matchEq-3-gain'), -2);
  await page.locator('#f-preset').click();
  await page.locator('dialog[open] [role=option][data-value="jazz"]').click();
  await page.locator('#f-preset').click();
  await page.locator('dialog[open] .popt', { hasText: 'Matchad' }).click();
  await block(page, 'eq1');
  await page.locator('[data-feq1="match"]').click();
  await expect(page.locator('#f-matchEq-3-gain')).toHaveValue('3');
});

test('Importera flera inställningar samtidigt: alla hamnar i Mina inställningar och som versioner, felaktiga fil rapporteras', async ({ page }) => {
  test.setTimeout(180000);
  const { exportFileSettings, sanitizeFile, fileNeutral } = await import('../src/master.js');
  const mk = (name, deEss) => ({ name: `${name}.json`, mimeType: 'application/json', buffer: Buffer.from(exportFileSettings({ name, params: sanitizeFile({ ...fileNeutral(), deEss }), enabled: {}, presetId: '' })) });
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav');
  await page.locator('#f-song').click();
  await page.locator('#f-import').setInputFiles([mk('Version C', 30), mk('Version D', 40), mk('Version E', 50), { name: 'fel.json', mimeType: 'application/json', buffer: Buffer.from('{"foo":1}') }]);
  await expect(page.locator('#f-importmsg')).toContainText('3 inställningar importerade');
  await expect(page.locator('#f-importmsg')).toContainText('fel.json');
  await expect(page.locator('[data-cslot]')).toHaveCount(4); // Original + 3 versioner
  // varje version har sin EGEN inställning och det hörs direkt vid växling (utan stopp/play)
  const heardDeEss = () => page.evaluate(() => window.__filParams?.deEss);
  for (const [name, v] of [['Version C', 30], ['Version D', 40], ['Version E', 50], ['Version C', 30]]) {
    await page.locator('[data-cslot]', { hasText: name }).click();
    await expect.poll(heardDeEss, name).toBe(v);
  }
  // importera samma filer igen: samma versioner uppdateras, inga dubbletter
  await page.locator('#f-mode-exit').click();
  await page.locator('#f-song').click();
  await page.locator('#f-import').setInputFiles([mk('Version C', 33)]);
  await expect(page.locator('[data-cslot]')).toHaveCount(4);
  await page.locator('[data-cslot]', { hasText: 'Version C' }).click();
  await expect.poll(heardDeEss).toBe(33);
  await page.locator('#f-mode-exit').click();
  await expect(page.locator('#f-preset')).toContainText('Version C'); // sidan är färdigritad (senast importerade är vald)
  await page.locator('#f-preset').click();
  await expect(page.locator('dialog[open] .popt').first()).toBeVisible();
  const list = page.locator('dialog[open] .popt');
  for (const n of ['Version C', 'Version D', 'Version E']) await expect(list.filter({ hasText: n })).toHaveCount(1);
  await page.locator('dialog[open] .popt', { hasText: 'Version D' }).click();
  await block(page, 'quick');
  await qt(page, 'f-deEss');
  await expect(page.locator('#f-deEss')).toHaveValue('40');
});

test('solo på ett EQ 2-band följer frekvensen och bredden när du ändrar dem (Låt)', async ({ page }) => {
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav');
  await block(page, 'eq2');
  await page.locator('[data-feq2="2"]').click(); // Mitt
  await page.locator('[data-fasolo="peq:2"]').click();
  const range = () => page.evaluate(() => window.__filMonitor?.listen);
  const first = await range();
  expect(first?.mode).toBe('solo');
  await setRange(page.locator('#f-peq-2-freq'), 1600);
  await expect.poll(async () => (await range()).lo).toBeGreaterThan(first.lo * 1.3);
  const moved = await range();
  await setRange(page.locator('#f-peq-2-q'), 4);
  await expect.poll(async () => { const r = await range(); return r.hi / r.lo; }).toBeLessThan(moved.hi / moved.lo * 0.7);
});

test('versioner är orörda: Stäng i Jämför ger den du lyssnade på, ändringar märks "ändrad" och rör aldrig versionen, och ↺ / att välja igen ger exakt den sparade', async ({ page }) => {
  test.setTimeout(120000);
  const { exportFileSettings, sanitizeFile, fileNeutral } = await import('../src/master.js');
  const mk = (name, deEss) => ({ name: `${name}.json`, mimeType: 'application/json', buffer: Buffer.from(exportFileSettings({ name, params: sanitizeFile({ ...fileNeutral(), deEss }), enabled: {}, presetId: '' })) });
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav');
  await page.locator('#f-song').click();
  await page.locator('#f-import').setInputFiles([mk('Bil', 30), mk('Ren röst', 40), mk('Mix', 50)]);
  const heard = () => page.evaluate(() => window.__filParams?.deEss);
  const slider = () => page.locator('#f-deEss');
  // 1. lyssna på Ren röst i Jämför och stäng: arbetskopian är Ren röst (inte den senast importerade)
  await page.locator('[data-cslot]', { hasText: 'Ren röst' }).click();
  await expect.poll(heard).toBe(40);
  await page.locator('#f-mode-exit').click();
  await block(page, 'quick'); await qt(page, 'f-deEss');
  await expect(slider()).toHaveValue('40');
  await expect(page.locator('#f-preset')).toContainText('Ren röst');
  await expect(page.locator('#f-chg')).toHaveCount(0);
  // 2. ändra något: märks som ändrad, och återställ-knappen blir aktiv
  await setRange(slider(), 77);
  await expect(page.locator('#f-chg')).toHaveText('ändrad');
  await expect(page.locator('#f-restore')).toBeEnabled();
  // 3. Jämför: versionerna är orörda trots ändringen, och Stäng kastar inte dina ändringar
  await page.locator('#f-song').click(); await page.locator('[data-fmode="compare"]').click();
  await page.locator('[data-cslot]', { hasText: 'Bil' }).click(); await expect.poll(heard).toBe(30);
  await page.locator('[data-cslot]', { hasText: 'Ren röst' }).click(); await expect.poll(heard).toBe(40);
  await page.locator('#f-mode-exit').click(); await block(page, 'quick'); await qt(page, 'f-deEss');
  await expect(slider()).toHaveValue('77');
  // 4. ↺ Återställ ändringar: tillbaka till Ren röst
  await page.locator('#f-restore').click();
  await expect(slider()).toHaveValue('40');
  await expect(page.locator('#f-chg')).toHaveCount(0);
  // 5. ändra igen, byt till Bil och välj Ren röst i Huvudpreset: exakt den sparade
  await setRange(slider(), 12);
  await page.locator('#f-preset').click(); await page.locator('dialog[open] .popt', { hasText: 'Din sparade' }).filter({ hasText: /Bil/ }).click();
  await expect(slider()).toHaveValue('30');
  await page.locator('#f-preset').click(); await page.locator('dialog[open] .popt', { hasText: 'Ren röst' }).click();
  await expect(slider()).toHaveValue('40');
  // 6. ändra och välj samma igen: återställs
  await setRange(slider(), 99);
  await page.locator('#f-preset').click(); await page.locator('dialog[open] .popt', { hasText: 'Ren röst' }).click();
  await expect(slider()).toHaveValue('40');
});

test('Jämför: Match-EQ (referensen) hör till låten och hörs i alla versioner, och Spela/Stopp ger samma som versionsknappen (inte arbetskopian)', async ({ page }) => {
  test.setTimeout(120000);
  const { exportFileSettings, sanitizeFile, fileNeutral } = await import('../src/master.js');
  const mk = (name, deEss) => ({ name: `${name}.json`, mimeType: 'application/json', buffer: Buffer.from(exportFileSettings({ name, params: sanitizeFile({ ...fileNeutral(), deEss }), enabled: {}, presetId: '' })) });
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav');
  await block(page, 'eq1');
  await page.locator('[data-feq1="match"]').click();
  await setRange(page.locator('#f-matchEq-1-gain'), 5); // basen från referensen
  await expect.poll(() => page.evaluate(() => window.__filParams?.matchEq?.[1]?.gain)).toBe(5);
  await page.locator('#f-song').click();
  await page.locator('#f-import').setInputFiles([mk('Ren röst', 40), mk('Bil', 30)]);
  const fp = () => page.evaluate(() => ({ de: window.__filParams?.deEss, m: window.__filParams?.matchEq?.[1]?.gain }));
  await page.locator('[data-cslot]', { hasText: 'Ren röst' }).click();
  await expect.poll(fp).toEqual({ de: 40, m: 5 });
  await page.locator('[data-cslot]', { hasText: 'Original' }).click();
  await page.locator('[data-cslot]', { hasText: 'Bil' }).click();
  await expect.poll(fp).toEqual({ de: 30, m: 5 });
  await page.locator('#f-play').click(); // Spela i Jämför: fortfarande Bil
  await page.waitForTimeout(300);
  expect(await fp()).toEqual({ de: 30, m: 5 });
});
