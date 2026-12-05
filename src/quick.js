// Snabb-reglagen i Fil: enkla "mastringsreglage" (Bas, Ton, Röst, Dynamik) som styr kedjan bakom kulisserna.
//
// De är ett lager ovanpå presetens egna värden – inte en ersättning:
//  • klang (Bas, Värme, Ton, Mixklarhet, Luft, Mjukhet, Vokalfokus, Rensa lågmid) går till ett eget Snabb-EQ
//    (8 fasta band, `qeq`) som läggs efter EQ 2 – presetens och dina egna EQ-band rörs inte;
//  • dynamik (Masteringstyrka, Peak-kontroll, Återhämtning, Punch/Glue, Basens tajthet) justerar kompressorns,
//    limens och soft clippens värden relativt presetens;
//  • bredd i basen styr "Bas i mono".
// 0 (och Balanserad) är alltid helt orört. Ren JS utan beroenden – körs i Node-testerna, workern och spelaren.

import { coeffs, responseDb } from './dsp/biquad.js';

export const QUICK_RANGES = {
  bas: [-6, 6, 0.5, 'dB'], lagmid: [-6, 6, 0.5, 'dB'], tajthet: [-100, 100, 5, ''], basBredd: [-100, 100, 5, '%'],
  ton: [-100, 100, 5, ''], varme: [-100, 100, 5, ''], klarhet: [-6, 6, 0.5, 'dB'], luft: [-6, 6, 0.5, 'dB'], mjukhet: [-100, 100, 5, ''],
  vokal: [-100, 100, 5, ''],
  styrka: [-100, 100, 5, ''], peak: [-100, 100, 5, ''], aterh: [-100, 100, 5, ''],
};
/** Fyra lägen för Punch / Glue (Balanserad = presetens egna värden). */
export const PUNCH_MODES = [['open', 'Öppen'], ['balanced', 'Balanserad'], ['punch', 'Punchig'], ['tight', 'Tät']];
/** Ordningen i panelen = ordningen man mastrar i: bas → klang → röst → dynamik. */
export const QUICK_GROUPS = [
  { id: 'bas', name: 'Bas', keys: ['bas', 'lagmid', 'tajthet', 'basBredd'] },
  { id: 'ton', name: 'Ton', keys: ['ton', 'varme', 'klarhet', 'luft', 'mjukhet'] },
  { id: 'rost', name: 'Röst', keys: ['vokal'] },
  { id: 'dyn', name: 'Dynamik', keys: ['styrka', 'peak', 'aterh', 'glue'] },
];

export const quickNeutral = () => ({
  bas: 0, lagmid: 0, tajthet: 0, basBredd: 0, ton: 0, varme: 0, klarhet: 0, luft: 0, mjukhet: 0, vokal: 0, styrka: 0, peak: 0, aterh: 0, glue: 'balanced',
});
const num = (v, [lo, hi], d = 0) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
export function sanitizeQuick(q) {
  const s = q && typeof q === 'object' ? q : {};
  const out = quickNeutral();
  for (const k of Object.keys(QUICK_RANGES)) out[k] = num(s[k], QUICK_RANGES[k], 0);
  out.glue = PUNCH_MODES.some(([id]) => id === s.glue) ? s.glue : 'balanced';
  return out;
}
export const quickIsNeutral = (q) => JSON.stringify(sanitizeQuick(q)) === JSON.stringify(quickNeutral());

/** Snabb-EQ:ts band (fasta). Gränserna är valda så att reglagen når det man hör: bas, värme, lågmitt, boxighet, närvaro, skärpa, topp, luft. */
export const QEQ_BANDS = [
  { type: 'lowshelf', f: 100, q: 0.7 }, // 0 Bas, Ton (lutning), Värme
  { type: 'peaking', f: 190, q: 1.0 }, // 1 Värme
  { type: 'peaking', f: 300, q: 1.0 }, // 2 Lågmitt (grumlighet): Rensa lågmid, Mixklarhet
  { type: 'peaking', f: 600, q: 1.0 }, // 3 Boxighet i rösten: Vokalfokus, Mixklarhet
  { type: 'peaking', f: 2800, q: 0.9 }, // 4 Närvaro: Vokalfokus, Mixklarhet, Mjukhet
  { type: 'peaking', f: 5500, q: 1.0 }, // 5 Skärpa: Mjukhet, Vokalfokus, Värme
  { type: 'highshelf', f: 3500, q: 0.7 }, // 6 Ton (lutning), Luft
  { type: 'highshelf', f: 11000, q: 0.7 }, // 7 Luft, Värme
];

/** Gain (dB) per Snabb-EQ-band för de klangreglage som finns i q. */
export function quickEqGains(q) {
  const k = sanitizeQuick(q);
  const t = k.ton / 100, w = k.varme / 100, v = k.vokal / 100, m = k.mjukhet / 100;
  const g = [0, 0, 0, 0, 0, 0, 0, 0];
  g[0] += k.bas - 3.0 * t + 0.5 * w; // Bas, Ton (lutning: mörkare/ljusare), Värme
  g[1] += 2.0 * w; // Värme
  g[2] += 0.95 * k.lagmid - 0.7 * k.klarhet; // Rensa lågmid, Mixklarhet (klarare = mindre grumlighet)
  g[3] += 0.2 * k.lagmid - 0.3 * k.klarhet - 1.2 * v; // boxighet
  g[4] += 0.4 * k.klarhet + 2.2 * v - 0.4 * m; // närvaro
  g[5] += -2.0 * m + 0.4 * v - 0.8 * w; // skärpa
  g[6] += 3.0 * t + 0.2 * k.klarhet + 0.2 * k.luft; // Ton (lutning), Luft
  g[7] += 0.9 * k.luft - 0.8 * w; // Luft, Värme
  return g.map((x) => Math.round(x * 1000) / 1000);
}

const cl = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Lägger Snabb-reglagen på en (redan sanerad) parameteruppsättning. Ordning: Punch/Glue → Masteringstyrka →
 * Basens tajthet → Återhämtning → Peak-kontroll (dynamik i den ordningen), därefter klangen (till Snabb-EQ:t)
 * och Mjukhet/Bredd i basen. p ändras på plats; p.quick sätts till neutralt efteråt så att att lagret aldrig
 * läggs på två gånger (kedjan kan få samma parametrar flera gånger).
 */
export function applyQuick(p) {
  const q = sanitizeQuick(p.quick);
  const g = p.glue;

  // 1. Punch / Glue: limens karaktär
  if (q.glue === 'open') {
    g.ratio = 1 + (g.ratio - 1) * 0.5; g.threshold = g.threshold + 3; g.release = g.release * 1.2;
  } else if (q.glue === 'punch') {
    g.ratio = Math.max(g.ratio, 1.6); g.attack = Math.max(g.attack, 30) * 1.6; g.release = g.release * 0.7; p.kickPunch += 12;
  } else if (q.glue === 'tight') {
    g.ratio = Math.max(g.ratio * 1.3, 2.2); g.threshold = Math.min(g.threshold - 2, -18); g.attack = g.attack * 0.6; g.release = g.release * 0.8; p.clip += 0.5;
  }

  // 2. Masteringstyrka: hur hårt allt bearbetas (kompressorer, lim, soft clip)
  const s = q.styrka / 100;
  if (s !== 0) {
    for (const b of p.mbc) b.ratio = Math.max(1, 1 + (b.ratio - 1) * (1 + 0.6 * s));
    g.ratio = Math.max(1, 1 + (g.ratio - 1) * (1 + 0.6 * s) + (s > 0 ? 0.4 * s : 0));
    if (s > 0) g.threshold -= 3 * s;
    p.clip += s;
  }

  // 3. Basens tajthet: kick-bandets kompressor (hårdare och snabbare = tajtare, mjukare = lösare)
  const t = q.tajthet / 100, b0 = p.mbc[0];
  if (t > 0) {
    const thr = b0.ratio > 1.0001 ? b0.threshold : -22;
    b0.ratio = b0.ratio + 2 * t; b0.threshold = thr - 5 * t; b0.attack = Math.max(1, b0.attack * (1 - 0.5 * t)); b0.release = Math.max(20, b0.release * (1 - 0.4 * t));
  } else if (t < 0) {
    const u = -t;
    b0.ratio = Math.max(1, b0.ratio - 1.5 * u); b0.threshold = Math.min(0, b0.threshold + 4 * u); b0.release = b0.release * (1 + 0.5 * u);
  }

  // 4. Återhämtning: hur snabbt kompressorerna släpper (till höger = snabbare, mer puls)
  const r = q.aterh / 100;
  if (r !== 0) {
    const f = 2 ** -r;
    for (const b of p.mbc) b.release = cl(b.release * f, 10, 2000);
    g.release = g.release * f;
  }

  // 5. Peak-kontroll: toppar mjukas av soft clip, kick-anslag och snabbare lim-attack
  const k = q.peak / 100;
  if (k !== 0) {
    p.clip += 2 * k; p.kickPunch -= 12 * k; g.attack = g.attack * (1 - 0.4 * k);
  }

  // Klang → Snabb-EQ (läggs till; neutralt = orört)
  const add = quickEqGains(q);
  p.qeq = (p.qeq || add.map(() => 0)).map((x, i) => cl((x || 0) + add[i], -12, 12));

  // Mjukhet: mindre skärpa i s-ljud och topp (utöver EQ-dippen i Snabb-EQ:t)
  const m = q.mjukhet / 100;
  if (m !== 0) { p.deEss += 25 * m; p.glitter += 30 * m; }

  // Bredd i basen: Bas i mono (vänster = mer mono, höger = bredare)
  const bw = q.basBredd / 100;
  if (bw < 0) p.monoBass = p.monoBass + (250 - p.monoBass) * -bw;
  else if (bw > 0) p.monoBass = p.monoBass * (1 - bw);

  // Gränser (som sanitizeFile)
  for (const b of p.mbc) { b.ratio = cl(b.ratio, 1, 20); b.threshold = cl(b.threshold, -60, 0); b.attack = cl(b.attack, 0.1, 200); b.release = cl(b.release, 10, 2000); }
  g.ratio = cl(g.ratio, 1, 10); g.threshold = cl(g.threshold, -40, 0); g.attack = cl(g.attack, 1, 100); g.release = cl(g.release, 20, 1000);
  p.clip = cl(p.clip, 0, 6); p.kickPunch = cl(p.kickPunch, -100, 100); p.deEss = cl(p.deEss, 0, 100); p.glitter = cl(p.glitter, 0, 100);
  p.monoBass = cl(p.monoBass, 0, 250);
  p.quick = quickNeutral();
  return p;
}

/** Snabb-EQ:ts samlade kurva (dB) vid frekvensen f – för EQ-grafen. gains = p.qeq (applicerad) */
export function quickEqDb(gains, f) {
  return (gains || []).reduce((a, g, i) => (Math.abs(g) > 1e-6 ? a + responseDb(coeffs(QEQ_BANDS[i].type, 48000, QEQ_BANDS[i].f, QEQ_BANDS[i].q, g), 48000, f) : a), 0);
}
