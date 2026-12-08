// Precis-EQ (bara i Fil): 10 fria band – klocka, notch, hyllor, högpass, lågpass – med valfri frekvens, höj/sänk och Q.
// Ett band kan vara dynamiskt: det sänker bara när just det området blir för starkt (som en de-esser med valfri frekvens).
// Ren JS – samma modell i gränssnittet, i renderingen (Web Worker) och i testerna. Själva filtren: src/dsp/feq.js.
import { coeffs, responseDb } from './dsp/biquad.js';

export const FEQ_COUNT = 10;

/** gain/q: om reglaget används av typen. */
export const FEQ_TYPES = [
  { id: 'bell', name: 'Klocka', filter: 'peaking', gain: true, q: true, help: 'Höjer eller sänker området runt frekvensen. Smal (högt Q) för en enskild ton, bred för klang.' },
  { id: 'notch', name: 'Notch', filter: 'notch', gain: false, q: true, help: 'Tar bort en enda frekvens helt – kirurgiskt. Högt Q = bara just den tonen.' },
  { id: 'lowshelf', name: 'Låg hylla', filter: 'lowshelf', gain: true, q: false, help: 'Höjer eller sänker allt under frekvensen.' },
  { id: 'highshelf', name: 'Hög hylla', filter: 'highshelf', gain: true, q: false, help: 'Höjer eller sänker allt över frekvensen.' },
  { id: 'highpass', name: 'Högpass', filter: 'highpass', gain: false, q: false, help: 'Tar bort allt under frekvensen (rensar rumble och sub).' },
  { id: 'lowpass', name: 'Lågpass', filter: 'lowpass', gain: false, q: false, help: 'Tar bort allt över frekvensen (mjukar upp diskanten).' },
];
export const FEQ_TYPE_IDS = FEQ_TYPES.map((t) => t.id);
export const feqType = (id) => FEQ_TYPES.find((t) => t.id === id) || FEQ_TYPES[0];

export const FEQ_RANGES = {
  freq: [20, 20000, 1, 'Hz'],
  gain: [-18, 18, 0.5, 'dB'],
  q: [0.3, 30, 0.1, ''],
  thr: [-60, 0, 1, 'dB'],
};

/** Utgångsfrekvenser så att bandens startplatser sprids över hela spektrat. */
const START_FREQ = [80, 200, 400, 800, 1500, 3000, 5000, 7500, 10000, 14000];

export const feqBand = (i = 0) => ({ on: false, type: 'bell', freq: START_FREQ[i] ?? 1000, gain: 0, q: 2, dyn: false, thr: -30 });
export const feqNeutral = () => Array.from({ length: FEQ_COUNT }, (_, i) => feqBand(i));

const num = (v, [lo, hi], d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

export function sanitizeFeq(list) {
  const src = Array.isArray(list) ? list : [];
  return Array.from({ length: FEQ_COUNT }, (_, i) => {
    const d = feqBand(i), b = src[i] && typeof src[i] === 'object' ? src[i] : {};
    return {
      on: b.on === true,
      type: FEQ_TYPE_IDS.includes(b.type) ? b.type : d.type,
      freq: num(b.freq, FEQ_RANGES.freq, d.freq),
      gain: num(b.gain, FEQ_RANGES.gain, d.gain),
      q: num(b.q, FEQ_RANGES.q, d.q),
      dyn: b.dyn === true,
      thr: num(b.thr, FEQ_RANGES.thr, d.thr),
    };
  });
}

/** Bandet gör något (på, och – för typer med höj/sänk – inte noll). */
export function feqActive(b) {
  if (!b || !b.on) return false;
  const t = feqType(b.type);
  return t.gain ? Math.abs(b.gain) > 1e-6 : true;
}
export const feqAny = (list) => (list || []).some(feqActive);

/** Biquad-koefficienter för ett band med förstärkningen gainDb (bara för typer med höj/sänk). */
export function feqCoeffs(b, fs, gainDb = b.gain) {
  switch (b.type) {
    case 'notch': return notchCoeffs(fs, b.freq, b.q);
    case 'highpass': return coeffs('highpass', fs, b.freq, Math.SQRT1_2);
    case 'lowpass': return coeffs('lowpass', fs, b.freq, Math.SQRT1_2);
    case 'lowshelf': return coeffs('lowshelf', fs, b.freq, Math.SQRT1_2, gainDb);
    case 'highshelf': return coeffs('highshelf', fs, b.freq, Math.SQRT1_2, gainDb);
    default: return coeffs('peaking', fs, b.freq, b.q, gainDb);
  }
}

/** RBJ notch (djup hack precis på frekvensen). */
export function notchCoeffs(fs, f, q) {
  const w = (2 * Math.PI * Math.min(f, fs * 0.499)) / fs, cw = Math.cos(w), alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  return { b0: 1 / a0, b1: (-2 * cw) / a0, b2: 1 / a0, a1: (-2 * cw) / a0, a2: (1 - alpha) / a0 };
}

/** Kurvans svar (dB) vid f för alla aktiva band, statiskt (dynamiska band visas med sin maximala sänkning) – för EQ-grafen. */
export function feqDb(list, f, fs = 48000) {
  let s = 0;
  for (const b of list || []) if (feqActive(b)) s += responseDb(feqCoeffs(b, fs), fs, f);
  return s;
}

/**
 * Frekvensområdet [lo, hi] (Hz) som hörs när man lyssnar på bandet (S): bandets bredd ur Q, men minst 1/6 oktav så att
 * man hör en ren ton och inte ett hack. Hyllor och pass hörs över sitt hela område.
 */
export function feqArea(b) {
  if (b.type === 'lowshelf' || b.type === 'lowpass') return [20, b.freq];
  if (b.type === 'highshelf' || b.type === 'highpass') return [b.freq, 20000];
  const n = Math.max(1 / 6, (2 * Math.asinh(1 / (2 * b.q))) / Math.LN2);
  return [b.freq * 2 ** (-n / 2), b.freq * 2 ** (n / 2)];
}

export const feqLabel = (b) => `${feqType(b.type).name} ${b.freq >= 1000 ? `${+(b.freq / 1000).toFixed(2)} kHz` : `${Math.round(b.freq)} Hz`}`;
