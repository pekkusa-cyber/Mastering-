// Hörlurskorrigering (som AutoEq i Wavelet): parametriska filter → 31 tersband som skickas till live-motorn
// (PostEq.kt lägger dem ovanpå din post-EQ). Samma tersbandsmitter som PostEq.kt – ändra båda samtidigt.
//
// Inbyggda profiler: Anker Soundcore Liberty 4 Pro och JBL Tour Pro 3 (DHRME, EQ av; Filk, brusreducering på) och Jabra Elite Active 75t (Rtings), korrektion från AutoEq
// (github.com/jaakkopasanen/AutoEq, MIT-licens, © Jaakko Pasanen). Liberty 4 Pro: mål = AutoEq in-ear + basupphöjning
// (mätt mot målfilerna; ligger nära Harman in-ear bara i basen). Förutsätter att Soundcore-appens EQ står som vid
// mätningen (troligen standardläget Signature – ej bekräftat); lägg inget eget EQ ovanpå.
import { coeffs, responseDb } from './dsp/biquad.js';

export const THIRD_OCTAVE = [20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800,
  1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000, 20000];

export const BUILTIN_HEADPHONES = [
  {
    id: 'liberty4pro',
    name: 'Soundcore Liberty 4 Pro',
    source: 'AutoEq · DHRME-mätning · AutoEq in-ear + basupphöjning',
    // Basupphöjningen i målkurvan (≈ +8 dB vid 20–50 Hz, +4 dB vid 100 Hz, +0,7 dB vid 200 Hz) – tas bort i Mastring-läget
    neutralBass: { f: 105, q: 0.7, gain: -8 },
    text: `Preamp: -5.8 dB
Filter 1: ON LSC Fc 105 Hz Gain -2.7 dB Q 0.70
Filter 2: ON PK Fc 5158 Hz Gain 6.0 dB Q 1.68
Filter 3: ON PK Fc 141 Hz Gain -2.5 dB Q 0.75
Filter 4: ON PK Fc 9524 Hz Gain -1.9 dB Q 1.44
Filter 5: ON PK Fc 1001 Hz Gain 0.9 dB Q 2.16
Filter 6: ON HSC Fc 10000 Hz Gain 0.7 dB Q 0.70
Filter 7: ON PK Fc 2466 Hz Gain -1.3 dB Q 2.08
Filter 8: ON PK Fc 40 Hz Gain -0.6 dB Q 2.19
Filter 9: ON PK Fc 3655 Hz Gain 1.4 dB Q 4.05
Filter 10: ON PK Fc 536 Hz Gain -0.3 dB Q 2.55`,
  },
  {
    id: 'jabra75t',
    name: 'Jabra Elite Active 75t',
    source: 'AutoEq · Rtings-mätning · Harman in-ear 2019 (inkl. basupphöjning)',
    // Harman 2019 har samma basupphöjning över AutoEq in-ear som Liberty-målet (≈ +9 dB vid 20 Hz, +4 dB vid 100 Hz, +0,6 dB vid 200 Hz)
    neutralBass: { f: 105, q: 0.7, gain: -8 },
    text: `Preamp: -4.6 dB
Filter 1: ON LSC Fc 105 Hz Gain -6.6 dB Q 0.70
Filter 2: ON PK Fc 158 Hz Gain 6.1 dB Q 0.87
Filter 3: ON PK Fc 54 Hz Gain -3.8 dB Q 0.94
Filter 4: ON PK Fc 1204 Hz Gain -3.3 dB Q 1.68
Filter 5: ON PK Fc 760 Hz Gain 1.9 dB Q 2.36
Filter 6: ON HSC Fc 10000 Hz Gain -13.8 dB Q 0.70
Filter 7: ON PK Fc 9923 Hz Gain -0.3 dB Q 4.28
Filter 8: ON PK Fc 3930 Hz Gain 1.8 dB Q 2.92
Filter 9: ON PK Fc 7668 Hz Gain -3.7 dB Q 2.74
Filter 10: ON PK Fc 3232 Hz Gain 1.1 dB Q 4.21`,
  },
  {
    id: 'jbltourpro3',
    name: 'JBL Tour Pro 3',
    source: 'AutoEq · DHRME-mätning (eq off) · samma mål som Liberty 4 Pro (AutoEq in-ear + basupphöjning)',
    // Samma mätare och målkurva som Liberty 4 Pro → samma basupphöjning att ta bort i Mastring-läget
    neutralBass: { f: 105, q: 0.7, gain: -8 },
    text: `Preamp: -1.6 dB
Filter 1: ON LSC Fc 105 Hz Gain -2.0 dB Q 0.70
Filter 2: ON PK Fc 47 Hz Gain -1.9 dB Q 1.15
Filter 3: ON PK Fc 85 Hz Gain 2.8 dB Q 1.37
Filter 4: ON PK Fc 217 Hz Gain -0.8 dB Q 1.26
Filter 5: ON PK Fc 831 Hz Gain 0.7 dB Q 2.81
Filter 6: ON HSC Fc 10000 Hz Gain -2.2 dB Q 0.70
Filter 7: ON PK Fc 6712 Hz Gain 1.7 dB Q 6.00
Filter 8: ON PK Fc 9195 Hz Gain 1.8 dB Q 3.44
Filter 9: ON PK Fc 1390 Hz Gain -0.6 dB Q 2.66
Filter 10: ON PK Fc 3625 Hz Gain 1.0 dB Q 4.04`,
  },
  {
    id: 'jbltourpro3anc',
    name: 'JBL Tour Pro 3 (ANC på)',
    source: 'AutoEq · Filk-mätning (brusreducering på)',
    // Ingen neutralBass: målkurvan för Filk-mätningen är inte kontrollerad, så basen lämnas som AutoEq ger den
    text: `Preamp: -2.5 dB
Filter 1: ON LSC Fc 105 Hz Gain 4.8 dB Q 0.70
Filter 2: ON PK Fc 5645 Hz Gain -3.2 dB Q 2.21
Filter 3: ON PK Fc 332 Hz Gain -1.6 dB Q 0.81
Filter 4: ON PK Fc 792 Hz Gain 1.9 dB Q 0.71
Filter 5: ON PK Fc 43 Hz Gain -6.5 dB Q 0.83
Filter 6: ON HSC Fc 10000 Hz Gain -4.4 dB Q 0.70
Filter 7: ON PK Fc 7916 Hz Gain 1.8 dB Q 5.91
Filter 8: ON PK Fc 5955 Hz Gain 0.3 dB Q 2.97
Filter 9: ON PK Fc 87 Hz Gain 0.4 dB Q 2.01
Filter 10: ON PK Fc 58 Hz Gain -0.5 dB Q 3.29`,
  },
];

/** Läser AutoEq:s ParametricEQ.txt (eller samma format från Equalizer APO). */
export function parseParametric(text) {
  const lines = String(text || '').split(/\r?\n/);
  let preamp = 0;
  const filters = [];
  for (const l of lines) {
    const p = l.match(/Preamp:\s*(-?[\d.]+)\s*dB/i);
    if (p) { preamp = Number(p[1]); continue; }
    const m = l.match(/Filter\s*\d*:\s*ON\s+(PK|LSC|HSC|LS|HS|PEQ)\s+Fc\s+([\d.]+)\s*Hz\s+Gain\s+(-?[\d.]+)\s*dB(?:\s+Q\s+([\d.]+))?/i);
    if (m) {
      const t = m[1].toUpperCase();
      filters.push({ type: t === 'LSC' || t === 'LS' ? 'lowshelf' : t === 'HSC' || t === 'HS' ? 'highshelf' : 'peaking', f: Number(m[2]), gain: Number(m[3]), q: Number(m[4] || 0.707) });
    }
  }
  if (!filters.length) throw new Error('Hittade inga filter. Använd AutoEq:s "ParametricEQ.txt".');
  return { preamp, filters };
}

/** Korrigeringen som 31 tersband (dB) + preamp. */
export function toThirdOctave({ preamp, filters }) {
  const gains = THIRD_OCTAVE.map((f) => filters.reduce((a, fl) => a + responseDb(coeffs(fl.type, 48000, fl.f, fl.q, fl.gain), 48000, f), 0));
  return { gains: gains.map((g) => Math.round(g * 100) / 100), preamp: Math.max(-20, Math.min(6, preamp)) };
}

/**
 * Profilen med vald bas: 'listen' (som AutoEq ger den, med basupphöjning) eller 'master' (neutral bas: ett extra
 * lågt hyllfilter tar bort basupphöjningen). Bara profiler med `neutralBass` har valet; övriga lämnas orörda.
 */
export function withBass(profile, bass) {
  const nb = profile?.neutralBass;
  if (bass !== 'master' || !nb) return profile;
  return { ...profile, text: `${profile.text}\nFilter 99: ON LSC Fc ${nb.f} Hz Gain ${nb.gain} dB Q ${nb.q}` };
}

export function correctionFor(profile) {
  return { ...toThirdOctave(parseParametric(profile.text)), name: profile.name };
}

// ---- Samma volym med korrigering, och kurvor för grafen ----
import { kWeightCoeffs } from './dsp/loudness.js';

const K = kWeightCoeffs(48000);
// Typisk musik per tersband (rosa, −3 dB/oktav men tersband har lika energi ⇒ platt) K-vägt som LUFS
const W = THIRD_OCTAVE.map((f) => 10 ** ((responseDb(K[0], 48000, f) + responseDb(K[1], 48000, f)) / 10) * (f < 30 ? 0.5 : 1));
const WSUM = W.reduce((a, b) => a + b, 0);

/** Hur mycket korrigeringen (inkl. preamp) ändrar den upplevda nivån (dB). */
export function loudnessDelta({ gains, preamp }) {
  const p = gains.reduce((a, g, i) => a + W[i] * 10 ** ((g + preamp) / 10), 0);
  return 10 * Math.log10(p / WSUM);
}

/**
 * Korrigering som låter lika högt som utan: preamp höjs så att nivån blir oförändrad. Det som då skulle gå över
 * 0 dBFS tar säkerhetslimitern i live-motorn (den är alltid på när korrigeringen är på).
 */
export function withLevelComp(corr) {
  const d = loudnessDelta(corr);
  return { ...corr, preamp: Math.round(Math.min(6, corr.preamp - d) * 100) / 100, levelComp: Math.round(-d * 10) / 10 };
}

/** AutoEq-kurvans exakta svar (dB) vid frekvenserna – utan preamp. */
export function exactCurve(profile, freqs) {
  const { filters } = parseParametric(profile.text);
  return freqs.map((f) => filters.reduce((a, fl) => a + responseDb(coeffs(fl.type, 48000, fl.f, fl.q, fl.gain), 48000, f), 0));
}

/** Det appen lägger på: tersbandens trappsteg (dB) vid frekvenserna – utan preamp. */
export function appliedCurve(corr, freqs) {
  const cut = THIRD_OCTAVE.map((f, i) => (i === THIRD_OCTAVE.length - 1 ? 22000 : f * 2 ** (1 / 6)));
  return freqs.map((f) => { const k = cut.findIndex((x) => f < x); return corr.gains[k < 0 ? corr.gains.length - 1 : k]; });
}

/** Hur väl appen följer AutoEq-kurvan (40 Hz–16 kHz): { mean, max, at } i dB. */
export function accuracy(profile) {
  const freqs = Array.from({ length: 300 }, (_, i) => 40 * 400 ** (i / 299));
  const c = correctionFor(profile);
  const e = exactCurve(profile, freqs), a = appliedCurve(c, freqs);
  let max = 0, at = 0, sum = 0;
  e.forEach((v, i) => { const d = Math.abs(v - a[i]); sum += d; if (d > max) { max = d; at = freqs[i]; } });
  return { mean: +(sum / freqs.length).toFixed(2), max: +max.toFixed(2), at: Math.round(at) };
}
