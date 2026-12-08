// Precis-EQ i filkedjan (se src/feq.js för modellen): 10 fria band, valfri typ, och dynamiska klockband som bara sänker
// när det valda området blir för starkt. Alla ändringar glider mjukt (inga klick när man drar i frekvens eller förstärkning).
import { Biquad, coeffs } from './biquad.js';
import { FEQ_COUNT, feqActive, feqCoeffs, feqType } from '../feq.js';

const SUB = 64;          // parametrar uppdateras var 64:e sampel
const GAIN_STEP = 0.25;  // dB per delblock när förstärkningen glider
const MIX_STEP = 0.08;   // på/av för typer utan förstärkning (notch, pass): ~16 ms
const DYN_RATIO = 4;     // hur hårt ett dynamiskt band trycker ned det som går över tröskeln
const ATTACK_MS = 3, RELEASE_MS = 90;

/** RBJ bandpass med 0 dB i toppen – detektorn för dynamiska band. */
function bandpass(fs, f, q) {
  const w = (2 * Math.PI * Math.min(f, fs * 0.499)) / fs, cw = Math.cos(w), alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
  return { b0: alpha / a0, b1: 0, b2: -alpha / a0, a1: (-2 * cw) / a0, a2: (1 - alpha) / a0 };
}

export class PrecisEq {
  constructor(fs) {
    this.fs = fs;
    this.k = Array.from({ length: FEQ_COUNT }, () => ({
      p: null,                       // senaste parametrar
      filt: new Biquad(coeffs('peaking', fs, 1000, 1, 0)),
      det: new Biquad(bandpass(fs, 1000, 2)),
      gain: 0, mix: 0, env: -120, gr: 0, dirty: true, key: '',
    }));
    this.dry = [new Float32Array(SUB), new Float32Array(SUB)];
    this.det = new Float32Array(SUB);
    const blockMs = (SUB / fs) * 1000;
    this.aA = Math.exp(-blockMs / ATTACK_MS); this.aR = Math.exp(-blockMs / RELEASE_MS);
    this.set([]);
  }

  /** Nedtryckning (dB) just nu per band – 0 för vanliga band. */
  get now() { return this.k.map((s) => s.gr); }

  set(list) {
    for (let i = 0; i < FEQ_COUNT; i++) {
      const b = list?.[i] || null, s = this.k[i];
      s.p = b; s.active = feqActive(b) && !!b;
      const key = b ? `${b.type}|${b.freq}|${b.q}` : '';
      if (key !== s.key) { s.key = key; s.dirty = true; }
    }
  }

  /** Bandet behöver bearbetas (på, eller håller på att tonas ut). */
  needs(s) {
    const t = s.p ? feqType(s.p.type) : null;
    if (s.active) return true;
    return t && t.gain ? s.gain !== 0 : s.mix !== 0;
  }
  get idle() { return !this.k.some((s) => this.needs(s)); }

  run(L, R, n) {
    if (this.idle) return;
    for (let o = 0; o < n; o += SUB) {
      const e = Math.min(n, o + SUB), len = e - o;
      for (const s of this.k) {
        if (!this.needs(s)) continue;
        const b = s.p, t = feqType(b.type), dyn = b.dyn && b.type === 'bell' && s.active;
        // Dynamiskt band: mät området och räkna ut hur mycket som ska sänkas just nu
        let want = s.active ? b.gain : 0;
        if (dyn) {
          if (s.dirty) s.det.set(bandpass(this.fs, b.freq, Math.max(1, b.q)));
          const d = this.det;
          for (let i = 0; i < len; i++) d[i] = (L[o + i] + R[o + i]) * 0.5;
          s.det.run(d, 0, 0, len);
          let ms = 0; for (let i = 0; i < len; i++) ms += d[i] * d[i];
          const lvl = 10 * Math.log10(Math.max(ms / len, 1e-12));
          s.env = lvl > s.env ? this.aA * s.env + (1 - this.aA) * lvl : this.aR * s.env + (1 - this.aR) * lvl;
          const over = s.env - b.thr;
          s.gr = Math.max(0, Math.min(Math.abs(b.gain), over * (1 - 1 / DYN_RATIO)));
          want = -s.gr;
        } else { s.gr = 0; s.env = -120; }

        if (t.gain) {
          // förstärkning glider mot målet (dynamiska band följer sin egen nedtryckning, som redan är mjuk)
          const dlt = want - s.gain;
          const next = dyn ? want : (Math.abs(dlt) <= GAIN_STEP ? want : s.gain + Math.sign(dlt) * GAIN_STEP);
          if (next !== s.gain || s.dirty) { s.gain = next; s.filt.set(feqCoeffs({ ...b, type: b.type }, this.fs, s.gain)); }
          s.dirty = false;
          if (s.gain !== 0) { s.filt.run(L, 0, o, e); s.filt.run(R, 1, o, e); }
        } else {
          // notch / högpass / lågpass: filtrera och blanda in mjukt när bandet slås på/av
          const target = s.active ? 1 : 0;
          if (s.dirty) { s.filt.set(feqCoeffs(b, this.fs)); s.dirty = false; }
          const m0 = s.mix;
          s.mix = Math.abs(target - s.mix) <= MIX_STEP ? target : s.mix + Math.sign(target - s.mix) * MIX_STEP;
          if (s.mix === 0 && m0 === 0) continue;
          const [dl, dr] = this.dry;
          for (let i = 0; i < len; i++) { dl[i] = L[o + i]; dr[i] = R[o + i]; }
          s.filt.run(L, 0, o, e); s.filt.run(R, 1, o, e);
          if (s.mix < 1) { const m = s.mix; for (let i = 0; i < len; i++) { L[o + i] = dl[i] + (L[o + i] - dl[i]) * m; R[o + i] = dr[i] + (R[o + i] - dr[i]) * m; } }
        }
      }
    }
  }
}
