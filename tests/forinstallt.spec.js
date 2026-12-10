// Snabb följer med preset, Nollställ Snabb, Förinställt ⇄ Mina ändringar och Snabb-EQ-fliken i EQ 2.
import { test, expect } from '@playwright/test';
import { block } from './helpers.js';
import { wav, loadSong, setRange } from './filhelp.js';

const heard = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__filParams || null)));

test('Snabb följer med när man byter preset, Nollställ Snabb tar bort den', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'quick');
  await expect(page.locator('#f-quick-clear')).toBeDisabled();
  await setRange(page.locator('#f-quick-bas'), 4);
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeGreaterThan(3);
  await page.locator('#f-preset').click();
  await page.locator('dialog.sheet').getByRole('option', { name: /Suno-fix/ }).click();
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeGreaterThan(3); // Snabb kvar
  await block(page, 'quick');
  await expect(page.locator('#f-quick-bas')).toHaveValue('4');
  await expect(page.locator('#f-quick-clear')).toBeEnabled();
  await page.locator('#f-quick-clear').click();
  await expect.poll(async () => (await heard(page)).qeq.every((g) => g === 0)).toBe(true);
  await expect(page.locator('#f-quick-bas')).toHaveValue('0');
});

test('Förinställt ⇄ Mina ändringar: presetens egna värden hörs, ändringarna finns kvar', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await expect(page.locator('#f-hear')).toBeHidden();
  await block(page, 'quick');
  await setRange(page.locator('#f-quick-bas'), 4);
  await expect(page.locator('#f-hear')).toBeVisible();
  await expect(page.locator('#f-hear')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#f-hear').click();
  await expect(page.locator('#f-hear')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#f-basenote')).toBeVisible();
  await expect.poll(async () => (await heard(page)).qeq.every((g) => g === 0)).toBe(true);
  await page.locator('#f-to-mine').click();
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeGreaterThan(3);
  await expect(page.locator('#f-quick-bas')).toHaveValue('4');
  // en ändring tar dig tillbaka till Mina ändringar
  await page.locator('#f-hear').click();
  await expect(page.locator('#f-basenote')).toBeVisible();
  await page.locator('#f-restore').click();
  await expect(page.locator('#f-hear')).toBeHidden();
});

test('Snabb-EQ-fliken i EQ 2 finjusterar de åtta banden ovanpå Snabb; brytaren vid Snabb slår av dem', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'quick');
  await setRange(page.locator('#f-quick-bas'), 2);
  await block(page, 'eq2');
  await page.locator('[data-feq2="quick"]').click();
  await expect(page.locator('#spanel .vf, #spanel input[type=range]')).not.toHaveCount(0);
  await expect(page.locator('#spanel')).toContainText('Från Snabb nu');
  await setRange(page.locator('#f-qeq-0'), 3);
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeGreaterThan(4.5); // 2 från Snabb + 3 för hand
  await block(page, 'quick');
  if (await page.locator('#plock[aria-pressed="true"]').count()) await page.locator('#plock').click(); // fliken låstes när den lämnades
  await page.locator('[data-enable="quick"]').uncheck();
  await expect.poll(async () => (await heard(page)).qeq.every((g) => g === 0)).toBe(true);
});

test('Kompr./Färg/Limiter visar vad Snabb påverkar', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'comp');
  await expect(page.getByTestId('qhint')).toHaveCount(0);
  await block(page, 'quick');
  await page.locator('[data-qtab="dyn"]').click();
  await setRange(page.locator('#f-quick-styrka'), 50);
  await block(page, 'comp');
  await expect(page.getByTestId('qhint')).toContainText('Masteringstyrka');
  await block(page, 'lim');
  await expect(page.getByTestId('qhint')).toContainText('Masteringstyrka');
});

test('egen preset laddar all sin Snabb och alla detaljer när man byter tillbaka (även Snabb 0)', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'quick');
  await setRange(page.locator('#f-quick-bas'), 4);
  await page.locator('#f-song').click();
  await page.locator('#f-export-set').click();
  await page.locator('#ss-name').fill('Min bas');
  await page.locator('#ss-mine').click();
  await page.keyboard.press('Escape');
  const pick = async (v) => { await page.locator('#f-preset').click(); await page.locator(`dialog[open] [role=option][data-value="${v}"]`).click(); };
  await pick('jazz'); // inbyggd: Snabb följer med
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeGreaterThan(3);
  await block(page, 'quick');
  await page.locator('#f-quick-clear').click(); // Snabb 0 nu
  await expect.poll(async () => (await heard(page)).qeq.every((g) => g === 0)).toBe(true);
  await page.locator('#f-preset').click();
  await page.locator('dialog[open] .popt', { hasText: 'Min bas' }).click();
  await expect.poll(async () => (await heard(page)).qeq[0]).toBeGreaterThan(3); // den egna Snabb laddas
  await expect(page.locator('#f-chg')).toHaveCount(0);
  // en egen preset sparad med Snabb 0 laddar också 0 (ingen Snabb följer med)
  await block(page, 'quick');
  await page.locator('#f-quick-clear').click();
  await page.locator('#f-song').click();
  await page.locator('#f-export-set').click();
  await page.locator('#ss-name').fill('Utan snabb');
  await page.locator('#ss-mine').click();
  await page.keyboard.press('Escape');
  await pick('jazz');
  await block(page, 'quick');
  await setRange(page.locator('#f-quick-bas'), 3);
  await page.locator('#f-preset').click();
  await page.locator('dialog[open] .popt', { hasText: 'Utan snabb' }).click();
  await expect.poll(async () => (await heard(page)).qeq.every((g) => g === 0)).toBe(true);
});

test('nivån räknas om efter en ändring: notis med procent medan det pågår, sedan försvinner den', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?sim=1&view=fil');
  await loadSong(page, 'a.wav', wav(2));
  await block(page, 'quick');
  await page.locator('[data-qtab="dyn"]').click();
  await setRange(page.locator('#f-quick-styrka'), 60);
  await expect(page.locator('#f-lvl')).toBeVisible();
  await expect(page.locator('#f-lvl')).toContainText(/Väntar|Räknar nivå/);
  await expect(page.locator('#f-lvl')).toBeHidden({ timeout: 60000 });
});
