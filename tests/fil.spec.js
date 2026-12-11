import { test, expect } from '@playwright/test';
import { decodeWav } from '../src/dsp/wav.js';
import { measure } from '../src/dsp/loudness.js';
import { block, go } from './helpers.js';
import { wav, loadSong, setRange, meterValue, qt } from './filhelp.js';

test('Fil i samma flöde som Live: block i ljudets ordning, mål, mätare, A/B och export som håller taket', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await expect(page.locator('.blk b')).toHaveText(['Snabb', 'In', 'EQ 1', 'Kompr.', 'EQ 2', 'Färg', 'Limiter', 'Ut']);
  await loadSong(page, 'min-lat.wav', wav(6));
  await expect(page.locator('#f-song')).toContainText('min-lat');
  await block(page, 'out');
  expect(Math.abs(await meterValue(page, 0) - -14)).toBeLessThan(0.6);
  expect(await meterValue(page, 2)).toBeLessThanOrEqual(-1);
  // Hög: −10 LUFS – hörs direkt, mätarna uppdateras när man trycker Rendera
  await page.getByRole('button', { name: 'Hög -10' }).click();
  await expect(page.locator('.stale').first()).toBeVisible();
  await page.locator('#f-render-top').click();
  await expect.poll(() => meterValue(page, 0), { timeout: 60000 }).toBeGreaterThan(-10.7);
  // A/B och uppspelning
  await page.locator('#f-ab').click();
  await expect(page.locator('#f-ab')).toHaveAttribute('aria-pressed', 'false'); // A · Original
  await page.locator('#f-ab').click();
  await page.getByRole('button', { name: 'Spela' }).click();
  await expect(page.getByRole('button', { name: 'Paus' })).toBeVisible();
  await page.getByRole('button', { name: 'Paus' }).click();
  // Export (24 bit 44,1 kHz) – läs filen och kontrollera taket
  await page.locator('#f-exportbtn').click();
  await expect(page.getByTestId('exportchecks')).toContainText('under taket');
  const download = page.waitForEvent('download');
  await page.locator('#f-export').click();
  const d = await download;
  expect(d.suggestedFilename()).toContain('master 24bit 44k');
  const fs = await import('node:fs');
  const w = decodeWav(fs.readFileSync(await d.path()).buffer);
  expect(w.fs).toBe(44100);
  expect(w.bits).toBe(24);
  expect(measure(w.channels, w.fs).truePeak).toBeLessThanOrEqual(-0.95);
});

test('reglagen: vågräta med ↺ och ⓘ, EQ lodrät med M/S per band, Hela låten i kompressorn', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(3));
  await block(page, 'quick');
  await expect(page.locator('#spanel .sl:not(.vf)')).toHaveCount(6);
  await expect(page.locator('#spanel .sl .rst')).toHaveCount(6);
  await expect(page.locator('#spanel .solo')).toHaveCount(2); // Kick-anslag och Stereobredd har egen solo; Snabb-reglagen styr flera delar
  await page.locator('[data-sl="f-kickPunch"] .i').click();
  await expect(page.locator('dialog.sheet')).toContainText('Transient shaper');
  await page.locator('dialog.sheet').getByRole('button', { name: 'Stäng' }).click();
  await page.locator('[data-qtab="dyn"]').click(); // Soft clip ligger i fliken Dynamik
  await setRange(page.locator('#f-clip'), 5);
  await page.locator('[data-reset="f-clip"]').click();
  await expect(page.locator('#f-clip')).toHaveValue('0'); // ny låt är orörd: ↺ går tillbaka till 0
  // EQ 1: åtta lodräta band med M/S, Match-EQ tio
  await block(page, 'eq1');
  await expect(page.locator('#spanel .sl.vf')).toHaveCount(8);
  await expect(page.locator('#spanel [data-fasolo]')).toHaveCount(8);
  await page.locator('[data-feq1="match"]').click();
  await expect(page.locator('#spanel .sl.vf')).toHaveCount(10);
  // Match-EQ:s tio fadrar står i en rad (inte en kolumn)
  const boxes = await page.locator('#spanel .sl.vf').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  expect(Math.max(...boxes) - Math.min(...boxes)).toBeLessThan(5);
  // EQ 2 har de fem EQ-punkterna
  await block(page, 'eq2');
  await page.locator('[data-feq2="2"]').click();
  await expect(page.locator('#f-peq-2-freq')).toHaveCount(1);
  // Kompressorn: Hela låten sätter alla fyra band
  await block(page, 'comp');
  await setRange(page.locator('#f-mbcall-ratio'), 3);
  await page.locator('[data-fcomp="2"]').click();
  await expect(page.locator('#f-mbc-2-ratio')).toHaveValue('3');
});

test('matcha klang mot en referensfil', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&mic=1&view=analys');
  await block(page, 'referenser');
  await page.locator('#ref-audio').setInputFiles({ name: 'referens.wav', mimeType: 'audio/wav', buffer: wav(4) });
  await expect(page.locator('#refmsg')).toContainText('"referens" sparad som referens');
  await go(page, 'fil');
  await loadSong(page, 'egen.wav', wav(4, { gain: 0.5, seed: 3 }));
  await block(page, 'eq1');
  await page.locator('[data-feq1="ref"]').click();
  await expect(page.getByTestId('fverdict')).toBeVisible();
  await page.getByRole('button', { name: 'Matcha klang mot referensen' }).click();
  await expect(page.locator('[data-feq1="match"]')).toHaveClass(/sel/);
  await page.locator('[data-feq1="ref"]').click();
  await expect(page.getByTestId('factive')).toContainText('Match-EQ');
  await page.locator('[data-feq1="match"]').click();
  await expect(page.locator('#spanel .sl.vf')).toHaveCount(10);
  // Nollställ: alla band på 0 och nollpunkten (--z) ligger på samma ställe som värdet (--p), oavsett vald preset
  await page.locator('[data-feq1="ref"]').click();
  await page.locator('#f-match-reset').click();
  await page.locator('[data-feq1="match"]').click();
  const st = await page.locator('#spanel .sl.vf').evaluateAll((els) => els.map((e) => [e.style.getPropertyValue('--p'), e.style.getPropertyValue('--z')]));
  for (const [p, z] of st) expect(p).toBe(z);
});

test('referens från Fil: spara original/mastrad, grafen visar glappet och domen uppdateras av sig själv', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&mic=1&view=analys');
  await go(page, 'fil');
  await loadSong(page, 'egen.wav', wav(4, { gain: 0.5, seed: 3 }));
  await block(page, 'eq1');
  await page.locator('[data-feq1="ref"]').click();
  await page.locator('#f-ref-save-orig').click();
  await page.locator('dialog.ask button.primary').click();
  await expect(page.locator('#f-refmsg')).toContainText('sparad som referens');
  await expect(page.locator('#f-ref-save-master')).toBeVisible();
  await page.locator('#f-ref-save-master').click();
  await page.locator('dialog.ask button.primary').click();
  await expect(page.locator('#f-refmsg')).toContainText('sparad som referens');
  await page.locator('[data-feq1="ref"]').click();
  await expect(page.getByTestId('fverdict')).toBeVisible();
  await expect(page.locator('.refgap')).toHaveCount(1);
  await expect(page.getByTestId('refchip')).toHaveCount(1); // chipet visar grön/röd mot referensen
  await expect(page.getByTestId('refchip')).toContainText(/Grön|avviker|…/);
});

test('kalibrera mätningen: fil först, sedan visas avvikelsen mot live-analysen', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&mic=1&view=analys');
  await block(page, 'referenser');
  await page.locator('#cal-audio').setInputFiles({ name: 'samma.wav', mimeType: 'audio/wav', buffer: wav(4) });
  await expect(page.locator('#cal-file')).toContainText('samma.wav');
});

test('statusraden visar preset, ändrad/orörd, referens och Match-EQ hela tiden', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&mic=1&view=analys');
  await go(page, 'fil');
  await loadSong(page, 'egen.wav', wav(3));
  const st = page.getByTestId('fstatus');
  await expect(st).toContainText('Preset');
  await expect(st).toContainText('Referens');
});

test('lås per flik: upplåst tills du ändrar, låses när du byter flik, lås-knappen låser upp', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'egen.wav', wav(2));
  await block(page, 'quick');
  await expect(page.locator('#plock')).toHaveAttribute('aria-pressed', 'false'); // orörd flik = upplåst
  await qt(page, 'f-width');
  await setRange(page.locator('#f-width'), 20);
  await block(page, 'eq1'); // byter flik → Snabb låses
  await expect(page.locator('#plock')).toHaveAttribute('aria-pressed', 'false'); // EQ 1 är orörd
  await block(page, 'quick');
  await expect(page.locator('#plock')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#spanel')).toHaveClass(/locked/);
  await page.locator('#plock').click();
  await expect(page.locator('#spanel')).not.toHaveClass(/locked/);
});

test('låst flik: brytare, −/+ och knappar ändrar ingenting; Assistent/Jämför/Album har inget lås', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'egen.wav', wav(2));
  await block(page, 'eq1');
  await page.locator('#plock').click();
  await expect(page.locator('#spanel')).toHaveClass(/locked/);
  const tog = page.locator('#spanel label.tog').first();
  const box = tog.locator('input');
  const before = await box.isChecked();
  await tog.click({ force: true });
  await expect(box).toBeChecked({ checked: before });
  await expect(page.locator('#locknote')).toBeVisible();
  const step = page.locator('#spanel [data-step]').first();
  if (await step.count()) {
    const id = await step.getAttribute('data-step');
    const inp = page.locator(`#${id}`);
    const v = await inp.inputValue();
    await step.click({ force: true });
    await expect(inp).toHaveValue(v);
  }
  await page.locator('#plock').click();
  await expect(page.locator('#spanel')).not.toHaveClass(/locked/);
  await tog.click();
  await expect(box).toBeChecked({ checked: !before });
  // Lägen utan reglage
  await page.locator('#f-song').click(); await page.locator('dialog.songsheet [data-fmode="compare"]').click();
  await expect(page.locator('#spanel.fmode')).toBeVisible();
  await expect(page.locator('#plock')).toHaveCount(0);
});

test('i en vanlig webbläsare öppnas Fil direkt (live kräver Android)', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Fil');
  await go(page, 'live');
  await expect(page.getByText('finns bara i Android-appen')).toBeVisible();
});

test('smal rubrik i Fil: låtmenyn har allt (Nu, Gör, Gå till), A/B i stället för ⋯, preset och referensprick under låtnamnet', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1&slim=1&view=fil');
  await loadSong(page, 'egen.wav', wav(3));
  await expect(page.locator('#tools')).toBeHidden();
  await expect(page.locator('header .hbtns #f-ab')).toBeVisible();
  await expect(page.getByTestId('songsub')).toContainText('🎛');
  await page.locator('#f-song').click();
  const sh = page.locator('dialog.songsheet');
  await expect(sh.getByTestId('shnow')).toContainText('Preset');
  await sh.locator('[data-chip="preset"]').click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('#f-song').click();
  await sh.locator('[data-chip="ref"]').click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  // Gör: de riktiga knapparna trycks
  await page.locator('#f-song').click();
  await sh.locator('[data-real="#f-exportbtn"]').click();
  await expect(page.locator('dialog[open]')).toContainText('Exportera');
  await page.keyboard.press('Escape');
  // Gå till: byter vy
  await page.locator('#f-song').click();
  await sh.locator('[data-real="#vmenu [data-view=mer]"]').click();
  await expect(page.locator('#f-song')).toHaveCount(0);
});

test('smal rubrik: lås och ⤢ i blockraden, brytare + flikar på en rad, Preset/Nollställ under ⋯', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 411, height: 890 });
  await page.goto('/?sim=1&slim=1&view=fil');
  await loadSong(page, 'egen.wav', wav(3));
  await expect(page.locator('.brow #plock')).toBeVisible();
  await expect(page.locator('.brow #sexp')).toBeAttached();
  await block(page, 'quick');
  await expect(page.locator('#spanel .phead.pc .ptabs [data-qtab="ton"]')).toBeVisible(); // flikarna i rubrikraden
  await expect(page.locator('#f-quick-clear')).toBeHidden();
  await page.locator('#pmore').click();
  await expect(page.locator('#f-quick-clear')).toBeVisible();
  await page.locator('#pmore').click();
  await page.locator('[data-qtab="ton"]').click(); // flikbyte fungerar som förut
  await expect(page.locator('[data-qtab="ton"]')).toHaveClass(/sel/);
  await block(page, 'comp');
  await expect(page.locator('#spanel .phead.pc .tog input')).toBeVisible();
  await page.locator('#pmore').click();
  await page.locator('#fmod-comp').click();
  await expect(page.locator('dialog[open], [role=listbox]').first()).toBeVisible();  await page.keyboard.press('Escape');
  // en flik längst till höger syns efter omritningen (flikraden rullas fram)
  await block(page, 'eq2');
  await page.locator('[data-feq2="feq"]').click();
  await expect(page.locator('#spanel .ptabs [data-feq2="feq"]')).toHaveClass(/sel/);
  const inView = await page.evaluate(() => { const t = document.querySelector('#spanel .ptabs'), c = t.querySelector('.sel'); const a = t.getBoundingClientRect(), b = c.getBoundingClientRect(); return b.left >= a.left - 1 && b.right <= a.right + 1; });
  expect(inView).toBe(true);
  // A (originalet): flikarna har full kontrast
  await page.locator('#f-ab').click();
  await expect(page.locator('#f-ab')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.locator('#spanel .ptabs').evaluate((e) => getComputedStyle(e.closest('.phead')).opacity)).toBe('1');
});
