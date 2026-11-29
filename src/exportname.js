// Filnamn för export: rensa tecken som Android/Windows inte tillåter och föreslå ett namn som säger vilken preset det är.

/** Tar bort förbjudna tecken, kapar längden och lägger till filändelsen. Tomt namn ger null. */
export function cleanFileName(raw, ext = 'wav') {
  const e = ext.replace(/^\./, '');
  let n = String(raw ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
  n = n.replace(new RegExp(`\\.${e}$`, 'i'), '').replace(/^\.+/, '').trim();
  if (!n) return null;
  n = n.slice(0, 120).trim();
  return `${n}.${e}`;
}

/** "Låtnamn - Varm lim 24bit 44k" (utan preset: "Låtnamn - master 24bit 44k"). */
export function suggestName(songName, presetName, bits, rate) {
  const base = String(songName || 'master').replace(/\.[^.]+$/, '').trim() || 'master';
  const tag = presetName ? String(presetName).trim() : 'master';
  return `${base} - ${tag} ${bits}bit ${rate === 44100 ? '44k' : '48k'}`;
}
