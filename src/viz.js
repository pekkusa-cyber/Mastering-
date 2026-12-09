// Visualisering av inställningarna: klangkurva (EQ) och kompressionskurvor per band. Ritas om medan du drar.
// Klangkurvan: heldragen = dina EQ-band (pre + post), streckad aqua = hörlurskorrigering.
// Kompression: små diagram, ett per band (in-nivå → ut-nivå), så att färg inte behövs för att skilja banden.
import { EQ_CUTOFFS, MBC_NAMES, peqDb } from './chain.js';
import { quickEqDb } from './quick.js';
import { feqDb } from './feq.js';
import { gainComputer } from './dsp/dynamics.js';
import { THIRD_OCTAVE } from './headphones.js';
import { esc } from './ui.js';

const C = { main: '#4fc9ad', corr: '#7ff0d4', grid: '#2c3038', zero: '#454b56' };
const FMIN = 20, FMAX = 20000;

/** Graf-EQ som mjuk kurva: bandens värde i bandets mitt, interpolerat i log-frekvens. */
function smoothCurve(cutoffs, gains) {
  const centers = cutoffs.map((hi, i) => Math.sqrt((i === 0 ? 20 : cutoffs[i - 1]) * Math.min(hi, 20000)));
  return (f) => {
    if (f <= centers[0]) return gains[0];
    if (f >= centers[centers.length - 1]) return gains[gains.length - 1];
    const i = centers.findIndex((c) => c > f);
    const t = (Math.log(f) - Math.log(centers[i - 1])) / (Math.log(centers[i]) - Math.log(centers[i - 1]));
    return gains[i - 1] + (gains[i] - gains[i - 1]) * t;
  };
}

/**
 * EQ-kurva. curves: [{ label, gains (per band), cutoffs, kind: 'main'|'corr' }]. Värden summeras per typ.
 */
export function eqCurveSvg({ pre, post, peq = null, corr = null, title = 'Klangkurva', range = 12 }) {
  const W = 340, H = 130, L = 26, R = 6, T = 6, B = 18;
  const n = 120;
  const fs = Array.from({ length: n }, (_, i) => FMIN * (FMAX / FMIN) ** (i / (n - 1)));
  const x = (f) => L + (Math.log(f / FMIN) / Math.log(FMAX / FMIN)) * (W - L - R);
  const y = (v) => T + ((range - Math.max(-range, Math.min(range, v))) / (2 * range)) * (H - T - B);
  const preF = smoothCurve(EQ_CUTOFFS, pre), postF = smoothCurve(EQ_CUTOFFS, post);
  const main = fs.map((f) => preF(f) + postF(f) + (peq ? peqDb(peq, f) : 0));
  const pts = (vals) => vals.map((v, i) => `${x(fs[i]).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  let corrLine = '';
  if (corr) {
    const cf = smoothCurve(THIRD_OCTAVE.map((c) => c * 2 ** (1 / 6)), corr.gains.map((g) => g + corr.preamp));
    corrLine = `<polyline fill="none" stroke="${C.corr}" stroke-width="2" stroke-dasharray="4 3" points="${pts(fs.map(cf))}"/>`;
  }
  const grid = [range, range / 2, 0, -range / 2, -range].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 0 ? C.zero : C.grid}"/>${v % 6 === 0 ? `<text x="${L - 3}" y="${y(v) + 3}" class="ax" text-anchor="end">${v > 0 ? '+' : ''}${v}</text>` : ''}`).join('');
  const ticks = [100, 1000, 10000].map((f) => `<text x="${x(f)}" y="${H - 5}" class="ax" text-anchor="middle">${f >= 1000 ? `${f / 1000} k` : f}</text>`).join('');
  const area = `<polygon fill="${C.main}" fill-opacity=".18" points="${x(FMIN)},${y(0)} ${pts(main)} ${x(FMAX)},${y(0)}"/>`;
  return `<div class="viz" data-viz="eq">
    <div class="legend"><span class="lg"><i class="sw sw-main" style="--c:${C.main}"></i>Din EQ</span>${corr ? `<span class="lg"><i class="sw sw-orig" style="--c:${C.corr}"></i>Hörlurskorrigering</span>` : ''}</div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${grid}${ticks}${area}<polyline fill="none" stroke="${C.main}" stroke-width="2" points="${pts(main)}"/>${corrLine}</svg>
  </div>`;
}

/** Ett litet diagram: in-nivå −60…0 dB mot ut-nivå, med tröskel och uppskattad kompression vid `levelDb`. */
function compMini({ name, threshold, ratio, knee, preGain = 0, postGain = 0, gr = null, off = false }) {
  const S = 96, P = 6;
  const x = (v) => P + ((v + 60) / 60) * (S - 2 * P);
  const y = (v) => S - P - ((Math.max(-60, Math.min(6, v)) + 60) / 66) * (S - 2 * P);
  const ins = Array.from({ length: 61 }, (_, i) => -60 + i);
  const out = ins.map((v) => (off ? v : v + preGain + gainComputer(v + preGain, threshold, ratio, knee) + postGain));
  const pts = ins.map((v, i) => `${x(v).toFixed(1)},${y(out[i]).toFixed(1)}`).join(' ');
  const thr = !off && ratio > 1.0001 ? `<line x1="${x(threshold - preGain)}" x2="${x(threshold - preGain)}" y1="${P}" y2="${S - P}" stroke="#7a6a45" stroke-dasharray="2 2"/>` : '';
  return `<figure class="mini${off ? ' off' : ''}">
    <svg viewBox="0 0 ${S} ${S}" role="img" aria-label="${esc(name)}"><rect x="${P}" y="${P}" width="${S - 2 * P}" height="${S - 2 * P}" fill="none" stroke="${C.grid}"/>
      <line x1="${x(-60)}" y1="${y(-60)}" x2="${x(0)}" y2="${y(0)}" stroke="${C.zero}" stroke-dasharray="3 3"/>${thr}
      <polyline fill="none" stroke="${C.main}" stroke-width="2" points="${pts}"/></svg>
    <figcaption>${esc(name)}<br><b>${off ? 'av' : ratio <= 1.0001 ? 'ingen' : gr != null ? `−${gr.toFixed(1)} dB` : `${ratio.toFixed(1)}:1`}</b></figcaption>
  </figure>`;
}

/** Kompressionskurvor för multibandet (+ limitern/limmet). gr = uppskattad minskning per band (level.js). */
export function compCurvesSvg({ mbc, limiter = null, glue = null, gr = [], limGr = null, enabled = {} }) {
  const names = MBC_NAMES.map((n) => n.replace(/ \d.*$/, ''));
  const minis = mbc.map((b, i) => compMini({ name: names[i], ...b, gr: gr[i], off: enabled[`mbc${i}`] === false }));
  if (glue) minis.push(compMini({ name: 'Lim', threshold: glue.threshold, ratio: glue.ratio, knee: 6, postGain: glue.makeup }));
  if (limiter) minis.push(compMini({ name: 'Limiter', threshold: limiter.threshold, ratio: limiter.ratio, knee: 0, gr: limGr, off: enabled.limiter === false }));
  return `<div class="viz minis" data-viz="comp">${minis.join('')}</div>`;
}

/**
 * Graf för hörlurskorrigeringen: AutoEq-kurvan (det som kompenseras), appens tersband (det som läggs på) och
 * lurarnas egen avvikelse från neutralt (spegelbilden). Preamp/nivåkompensation visas i texten, inte i grafen.
 */
export function correctionGraphSvg({ freqs, exact, applied, title = 'Hörlurskorrigering', range = 12 }) {
  const W = 340, H = 150, L = 26, R = 6, T = 6, B = 18;
  const x = (f) => L + (Math.log(f / FMIN) / Math.log(FMAX / FMIN)) * (W - L - R);
  const y = (v) => T + ((range - Math.max(-range, Math.min(range, v))) / (2 * range)) * (H - T - B);
  const pts = (vals) => vals.map((v, i) => `${x(freqs[i]).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const grid = [range, range / 2, 0, -range / 2, -range].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 0 ? C.zero : C.grid}"/>${v % 6 === 0 ? `<text x="${L - 3}" y="${y(v) + 3}" class="ax" text-anchor="end">${v > 0 ? '+' : ''}${v}</text>` : ''}`).join('');
  const ticks = [100, 1000, 10000].map((f) => `<text x="${x(f)}" y="${H - 5}" class="ax" text-anchor="middle">${f >= 1000 ? `${f / 1000} k` : f}</text>`).join('');
  return `<div class="viz" data-viz="corr">
    <div class="legend"><span class="lg"><i class="sw sw-main" style="--c:${C.corr}"></i>Korrigering (AutoEq)</span><span class="lg"><i class="sw sw-ref" style="--c:#d95926"></i>Appens 31 band</span><span class="lg"><i class="sw sw-orig" style="--c:#9aa1ad"></i>Lurarnas avvikelse</span></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${grid}${ticks}
      <polyline fill="none" stroke="#9aa1ad" stroke-width="1.5" stroke-dasharray="3 3" points="${pts(exact.map((v) => -v))}"/>
      <polyline fill="none" stroke="#d95926" stroke-width="1.5" points="${pts(applied)}"/>
      <polyline fill="none" stroke="${C.corr}" stroke-width="2.5" points="${pts(exact)}"/></svg>
    <p class="hint small">Över linjen = appen höjer där (lurarna är svaga), under = sänker (lurarna är starka). Den streckade grå kurvan är hur lurarna låter utan korrigering jämfört med neutralt.</p>
  </div>`;
}

/** Frekvens ↔ x i "skärmen" (spektrum + EQ), 0…1. Används också av kurvredigeraren när punkter dras. */
export const freqToX = (f) => Math.log(f / FMIN) / Math.log(FMAX / FMIN);
export const xToFreq = (x) => FMIN * (FMAX / FMIN) ** Math.max(0, Math.min(1, x));

/**
 * "Skärmen" i Mixer och Kurva: live-spektrum (staplar, om analysen går) med EQ-kurvan ovanpå och, i Kurva,
 * de parametriska EQ-punkterna. Höjden H; EQ-skalan ±range dB.
 * handles: [{ f, gain, sel, off, label }]
 */
/** Frekvenserna som står som etiketter på EQ-grafens axel. */
export const EQ_TICKS = [50, 100, 200, 500, 1000, 2000, 5000, 10000];
const hzLabel = (f) => (f >= 1000 ? `${f / 1000}k` : String(f));
/**
 * Axel för EQ-grafen som HTML ovanpå svg-grafen (skarp text oavsett grafens höjd): Hz längs botten, dB längs vänsterkanten.
 * Samma H och range som spectrumEqSvg.
 */
export function eqAxisHtml({ H = 240, range = 12 } = {}) {
  const yPct = (v) => ((6 + ((range - v) / (2 * range)) * (H - 18)) / H) * 100;
  const hz = EQ_TICKS.map((f) => `<span class="axhz" style="left:${(freqToX(f) * 100).toFixed(2)}%">${hzLabel(f)}</span>`).join('');
  const db = [range, range / 2, 0, -range / 2, -range].map((v) => `<span class="axdb" style="top:${yPct(v).toFixed(2)}%">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}</span>`).join('');
  return `<div class="eqaxis" aria-hidden="true">${hz}${db}</div>`;
}

export function spectrumEqSvg({ bands = null, edges = [], p, handles = [], H = 120, range = 12, W = 340, fine = null, marker = null, gap = null }) {
  const n = 120;
  const fs = Array.from({ length: n }, (_, i) => FMIN * (FMAX / FMIN) ** (i / (n - 1)));
  const x = (f) => freqToX(f) * W;
  const y = (v) => 6 + ((range - Math.max(-range, Math.min(range, v))) / (2 * range)) * (H - 18);
  let bars = '';
  if (fine?.db?.length) { // fint spektrum (tolftedels oktav) som yta – för att hitta en enskild ton
    const base = H - 12, top = 14, span = base - top;
    const yy = (d) => base - Math.max(0, Math.min(1, (d + 54) / 54)) * span;
    const line = fine.freqs.map((f, i) => `${x(f).toFixed(1)},${yy(fine.db[i]).toFixed(1)}`);
    bars = `<polygon points="${x(fine.freqs[0]).toFixed(1)},${base} ${line.join(' ')} ${x(fine.freqs[fine.freqs.length - 1]).toFixed(1)},${base}" fill="#a9c4c6" fill-opacity=".2" stroke="#a9c4c6" stroke-opacity=".55" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
  } else if (bands?.length) {
    const top = Math.max(...bands);
    bars = bands.map((d, i) => {
      const h = Math.max(1, Math.min(1, (d - top + 42) / 42) * (H - 14) * 0.8);
      const x0 = x(edges[i]) + 1, x1 = x(edges[i + 1]) - 1;
      return `<rect x="${x0.toFixed(1)}" y="${(H - 12 - h).toFixed(1)}" width="${Math.max(1, x1 - x0).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="#a9c4c6" fill-opacity=".22"/>`;
    }).join('');
  }
  const preF = smoothCurve(EQ_CUTOFFS, p.preEq.map((b) => b.gain)), postF = smoothCurve(EQ_CUTOFFS, p.postEq.map((b) => b.gain));
  const main = fs.map((f) => preF(f) + postF(f) + peqDb(p.peq, f) + quickEqDb(p.qeq, f) + feqDb(p.feq, f));
  const pts = main.map((v, i) => `${x(fs[i]).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const grid = [range, 0, -range].map((v) => `<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 0 ? C.zero : C.grid}" ${v === 0 ? '' : 'stroke-dasharray="2 4"'}/>`).join('');
  // lodräta hjälplinjer vid de frekvenser som står som etiketter under grafen (eqAxisHtml)
  const ticks = EQ_TICKS.map((f) => `<line x1="${x(f).toFixed(1)}" x2="${x(f).toFixed(1)}" y1="6" y2="${H - 12}" stroke="${C.grid}" stroke-opacity=".6" stroke-dasharray="1 5"/>`).join('');
  const hs = handles.map((h, i) => `<g class="hnd${h.sel ? ' sel' : ''}${h.off ? ' off' : ''}" data-h="${i}">
      <circle cx="${x(h.f).toFixed(1)}" cy="${y(h.gain).toFixed(1)}" r="${h.sel ? 11 : 8}"/>
      <text x="${x(h.f).toFixed(1)}" y="${(y(h.gain) + 3.5).toFixed(1)}" text-anchor="middle">${h.label ?? i + 1}</text></g>`).join('');
  // markör: bandets frekvens (och område) i Precis-EQ – ses även när bandet är av
  const mk = marker ? `<rect class="feqmk" x="${x(marker.lo).toFixed(1)}" y="6" width="${Math.max(2, x(marker.hi) - x(marker.lo)).toFixed(1)}" height="${H - 18}" fill="#7ff0d4" fill-opacity=".14"/>
    <line class="feqmk" x1="${x(marker.f).toFixed(1)}" x2="${x(marker.f).toFixed(1)}" y1="6" y2="${H - 12}" stroke="#7ff0d4" stroke-width="1.5" vector-effect="non-scaling-stroke"/>` : '';
  // kvarvarande skillnad mot referensen (orange streckad): ligger linjen på 0 dB är låten matchad
  let gp = '';
  if (gap?.f?.length) {
    const pts2 = gap.f.map((f, i) => (gap.v[i] == null ? null : `${x(f).toFixed(1)},${y(gap.v[i]).toFixed(1)}`)).filter(Boolean);
    if (pts2.length > 1) gp = `<polyline class="refgap${gap.stale ? ' stale' : ''}" fill="none" stroke="#f0a63a" stroke-width="2" stroke-dasharray="6 4" stroke-opacity="${gap.stale ? '.4' : '.95'}" points="${pts2.join(' ')}" vector-effect="non-scaling-stroke"/>`;
  }
  return `<svg class="screen-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Spektrum och EQ">${bars}${grid}${ticks}${mk}
    ${gp}<polyline fill="none" stroke="#7ff0d4" stroke-width="2.5" points="${pts}" vector-effect="non-scaling-stroke"/>${hs}</svg>`;
}
