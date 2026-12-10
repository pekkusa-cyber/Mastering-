// Renderar en hel låt genom filmastringskedjan. Används av Web Workern (src/dsp/worker.js) och av testerna.
import { PreChain, PostChain, BLOCK } from './chain.js';
import { measure } from './loudness.js';
import { truePeak, toDb } from './truepeak.js';
import { sanitizeFile, targetLufs } from '../master.js';

const stereo = (channels) => (channels.length === 1 ? [channels[0], channels[0]] : channels.slice(0, 2));
const copy = (channels) => channels.map((c) => new Float32Array(c));

function runBlocks(L, R, proc, onBlock) {
  const n = L.length;
  for (let s = 0; s < n; s += BLOCK) {
    const e = Math.min(n, s + BLOCK);
    proc.run(L.subarray(s, e), R.subarray(s, e), e - s);
    onBlock?.(e / n);
  }
}

/** Fade in/ut (mjuk cosinuskurva) på den färdiga filen – sänker bara, så taket hålls. */
export function applyFades(channels, fs, inSec, outSec) {
  const n = channels[0].length;
  const fi = Math.min(n, Math.round(inSec * fs)), fo = Math.min(n, Math.round(outSec * fs));
  for (const c of channels) {
    for (let i = 0; i < fi; i++) c[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fi);
    for (let i = 0; i < fo; i++) c[n - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fo);
  }
}

/** Kör PostChain och kompenserar limiterns fördröjning så att utsignalen ligger i fas med insignalen. */
function runPost(pre, fs, p, drive) {
  const post = new PostChain(fs, p, drive);
  const lat = post.latency, n = pre[0].length;
  const L = new Float32Array(n + lat), R = new Float32Array(n + lat);
  L.set(pre[0]); R.set(pre[1]);
  // Limiterns genomsnittliga nedtryckning medan det låter (env = förstärkning just nu, 1 = ingen)
  let sum = 0, k = 0, s = 0;
  runBlocks(L, R, post, () => {
    const e = Math.min(n + lat, s + BLOCK); let en = 0;
    for (let i = s; i < e; i += 8) en += L[i] * L[i];
    if (en / ((e - s) / 8) > 1e-6) { sum += -20 * Math.log10(Math.max(post.limiter.env ?? 1, 1e-9)); k++; }
    s = e;
  });
  return { channels: [L.slice(lat), R.slice(lat)], limiter: post.limiter, clipped: post.clipped, limAvg: k ? sum / k : 0 };
}

/**
 * input: { channels: Float32Array[], fs }. Svarar { channels, fs, drive, metrics, original, gr, bypass }.
 * Med ett mål (LUFS) räknas drive ut automatiskt: först mäts nivån efter första delen av kedjan, sedan
 * justeras drive i högst fyra varv tills slutresultatet ligger inom 0,2 LU från målet.
 */
export function renderMaster(input, params, { onProgress, bypass = false } = {}) {
  const fs = input.fs;
  const src = stereo(input.channels);
  const progress = (x) => onProgress?.(Math.min(1, x));
  const original = measure(src, fs);
  // Låtens egen nivå in (för nivåanpassningen) – mäts här om den inte redan är känd
  const p = sanitizeFile({ ...params, inLufs: params?.inLufs ?? (Number.isFinite(original.integrated) ? original.integrated : null) });
  if (bypass) {
    progress(1);
    return { channels: copy(src), fs, drive: 0, metrics: original, original, gr: { limiter: 0, mbc: [0, 0, 0, 0], glue: 0 }, bypass: true };
  }

  const pre = copy(src);
  const chain = new PreChain(fs, p);
  runBlocks(pre[0], pre[1], chain, (x) => progress(x * 0.45));

  const target = targetLufs(p);
  let drive = p.drive;
  let result;
  if (target != null) {
    const lPre = measure(pre, fs, { withTruePeak: false }).integrated;
    drive = Number.isFinite(lPre) ? Math.max(-24, Math.min(24, target - lPre)) : 0;
    for (let iter = 0; iter < 4; iter++) {
      result = runPost(pre, fs, p, drive);
      progress(0.45 + 0.13 * (iter + 1));
      const l = measure(result.channels, fs, { withTruePeak: false }).integrated;
      const err = target - l;
      if (!Number.isFinite(err) || Math.abs(err) <= 0.2 || drive >= 24) break;
      drive = Math.max(-24, Math.min(24, drive + err * (err > 0 ? 1.15 : 1)));
    }
  } else {
    result = runPost(pre, fs, p, drive);
  }

  // Sista skydd: true peak får aldrig gå över taket (limitern ska redan ha klarat det)
  const tp = truePeak(result.channels);
  const ceil = 10 ** (p.ceiling / 20);
  if (tp > ceil) {
    const k = ceil / tp;
    for (const c of result.channels) for (let i = 0; i < c.length; i++) c[i] *= k;
  }
  applyFades(result.channels, fs, p.fadeIn / 1000, p.fadeOut);
  progress(1);
  const metrics = measure(result.channels, fs);
  return {
    channels: result.channels, fs, drive, metrics, original,
    gr: { limiter: -toDb(result.limiter.minGain), mbc: chain.gr.mbc, glue: chain.gr.glue, deEss: chain.deEss.maxSeen, glitter: chain.glitter.maxSeen,
      avg: { ...chain.avg, limiter: result.limAvg } }, // största och genomsnittlig nedtryckning (dB)
    clippedSamples: result.clipped, bypass: false,
  };
}

/**
 * Snabb förhandsprofil för jämförelsen mot referensen: bara några korta delar av låten (med inkörning) körs genom hela
 * kedjan med en given drive (från senaste fulla renderingen). Formen på klangen blir densamma som i en full rendering
 * (nivån jämförs inte), men det går ca 7 gånger snabbare. Svarar { channels, fs } att mäta spektrum på.
 */
export function previewChannels(input, params, drive = 0, { chunks = 8, sec = 4, warm = 1 } = {}) {
  const fs = input.fs, src = stereo(input.channels), n = src[0].length;
  const p = sanitizeFile({ ...params, target: 'egen', drive });
  const seg = Math.round(sec * fs), w = Math.round(warm * fs);
  const k = Math.max(1, Math.min(chunks, Math.floor(n / (seg + w))));
  const outL = [], outR = [];
  for (let c = 0; c < k; c++) {
    const mid = Math.round(((c + 0.5) / k) * n);
    const a = Math.max(0, Math.min(n - seg, mid - Math.round(seg / 2)));
    const s0 = Math.max(0, a - w), e = Math.min(n, a + seg);
    const pre = [src[0].slice(s0, e), src[1].slice(s0, e)];
    const chain = new PreChain(fs, p);
    runBlocks(pre[0], pre[1], chain);
    const r = runPost(pre, fs, p, drive);
    outL.push(r.channels[0].subarray(a - s0)); outR.push(r.channels[1].subarray(a - s0));
  }
  const cat = (parts) => { const o = new Float32Array(parts.reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of parts) { o.set(x, i); i += x.length; } return o; };
  return { channels: [cat(outL), cat(outR)], fs };
}
