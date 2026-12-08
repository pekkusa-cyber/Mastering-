// Precis-EQ i Fil (src/feq.js, src/dsp/feq.js): fria band, notch som tar bort exakt en ton utan att röra grannarna,
// pass, hyllor och dynamiska band som bara sänker när området är starkt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEQ_COUNT, feqActive, feqArea, feqBand, feqDb, feqNeutral, sanitizeFeq } from '../../src/feq.js';
import { PrecisEq } from '../../src/dsp/feq.js';
import { applyFileEnables, exportFileSettings, fileNeutral, parseFileSettings, sanitizeFile } from '../../src/master.js';
import { renderMaster } from '../../src/dsp/render.js';

const FS = 48000;
const sine = (f, n, a = 0.2) => Float32Array.from({ length: n }, (_, i) => a * Math.sin((2 * Math.PI * f * i) / FS));
const rms = (x, from = 0) => { let s = 0; for (let i = from; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / (x.length - from)); };
const db = (x) => 20 * Math.log10(Math.max(x, 1e-12));
/** Kör en sinus genom ett PrecisEq med givna band och svarar vinsten (dB) i den stabila delen. */
function gainAt(bands, f, a = 0.2) {
  const eq = new PrecisEq(FS), list = feqNeutral();
  bands.forEach((b, i) => { list[i] = { ...feqBand(i), on: true, ...b }; });
  const n = FS, L = sine(f, n, a), R = sine(f, n, a), x = rms(L, FS / 2);
  eq.set(list);
  for (let o = 0; o < n; o += 1024) eq.run(L.subarray(o, o + 1024), R.subarray(o, o + 1024), Math.min(1024, n - o));
  return db(rms(L, FS / 2)) - db(x);
}

test('10 band, neutral modell: allt av, rimliga startfrekvenser, trasiga värden klipps', () => {
  const n = feqNeutral();
  assert.equal(n.length, FEQ_COUNT); assert.equal(FEQ_COUNT, 10);
  assert.ok(n.every((b) => !b.on && !feqActive(b)));
  assert.ok(n.every((b, i) => i === 0 || b.freq > n[i - 1].freq), 'bandens startfrekvenser växer');
  const s = sanitizeFeq([{ on: true, type: 'knas', freq: 5, gain: 99, q: 0, dyn: 'ja', thr: -999 }, null, 'x']);
  assert.equal(s.length, FEQ_COUNT);
  assert.deepEqual([s[0].type, s[0].freq, s[0].gain, s[0].q, s[0].dyn, s[0].thr], ['bell', 20, 18, 0.3, false, -60]);
  assert.equal(s[1].on, false);
  assert.deepEqual(sanitizeFeq(undefined), feqNeutral());
});

test('notch tar bort exakt en ton och rör inte grannarna (smal)', () => {
  const b = [{ type: 'notch', freq: 6000, q: 12 }];
  assert.ok(gainAt(b, 6000) < -30, 'den valda tonen försvinner');
  assert.ok(Math.abs(gainAt(b, 5200)) < 0.6, 'en ton ~2 halvtoner under är orörd');
  assert.ok(Math.abs(gainAt(b, 7000)) < 0.6, 'en ton ~2 halvtoner över är orörd');
  assert.ok(Math.abs(gainAt(b, 1000)) < 0.05 && Math.abs(gainAt(b, 15000)) < 0.1, 'resten av spektrat är orört');
});

test('smal klocka sänker bara runt frekvensen; Q styr bredden', () => {
  const smal = [{ type: 'bell', freq: 8000, gain: -12, q: 12 }], bred = [{ type: 'bell', freq: 8000, gain: -12, q: 0.8 }];
  assert.ok(Math.abs(gainAt(smal, 8000) + 12) < 0.3);
  assert.ok(Math.abs(gainAt(smal, 6500)) < 2, 'smal: en tredjedels oktav bort är nästan orört');
  assert.ok(gainAt(bred, 6500) < -5, 'bred: samma plats sänks tydligt');
});

test('högpass, lågpass och hyllor', () => {
  assert.ok(gainAt([{ type: 'highpass', freq: 100 }], 30) < -15 && Math.abs(gainAt([{ type: 'highpass', freq: 100 }], 2000)) < 0.1);
  assert.ok(gainAt([{ type: 'lowpass', freq: 12000 }], 18000) < -6 && Math.abs(gainAt([{ type: 'lowpass', freq: 12000 }], 500)) < 0.1);
  assert.ok(gainAt([{ type: 'highshelf', freq: 8000, gain: -6 }], 16000) < -5 && Math.abs(gainAt([{ type: 'highshelf', freq: 8000, gain: -6 }], 500)) < 0.2);
  assert.ok(gainAt([{ type: 'lowshelf', freq: 150, gain: 4 }], 40) > 3.5);
});

test('ett avslaget band, eller förstärkning 0, ger bit-identiskt ljud', () => {
  for (const bands of [[{ on: false, type: 'bell', freq: 3000, gain: -9, q: 3 }], [{ type: 'bell', freq: 3000, gain: 0 }], [{ on: false, type: 'notch', freq: 3000, q: 8 }]]) {
    const eq = new PrecisEq(FS), list = feqNeutral(); bands.forEach((b, i) => { list[i] = { ...feqBand(i), ...b }; });
    const L = sine(3000, 4096), R = sine(3000, 4096), L0 = Float32Array.from(L);
    eq.set(list); eq.run(L, R, 4096);
    assert.deepEqual(Array.from(L), Array.from(L0));
  }
});

test('dynamiskt band: sänker bara när området är starkt (över tröskeln), låter svagt material vara', () => {
  const dyn = (a) => gainAt([{ type: 'bell', freq: 7500, gain: -10, q: 3, dyn: true, thr: -30 }], 7500, a);
  assert.ok(Math.abs(dyn(0.005)) < 0.2, 'svag ton (−46 dBFS) lämnas orörd');
  assert.ok(dyn(0.3) < -4, 'stark ton (−10 dBFS) trycks ned');
  assert.ok(dyn(0.3) >= -10.3, 'aldrig mer än det inställda taket');
  // starkt material utanför bandet påverkar inte
  assert.ok(Math.abs(gainAt([{ type: 'bell', freq: 7500, gain: -10, q: 3, dyn: true, thr: -30 }], 500, 0.3)) < 0.2);
});

test('inga klick när bandet slås på eller dras (inga hopp i utsignalen)', () => {
  const eq = new PrecisEq(FS), list = feqNeutral(), n = 8192, L = sine(1000, n, 0.3), R = sine(1000, n, 0.3);
  list[0] = { ...feqBand(0), on: true, type: 'notch', freq: 1000, q: 4 };
  eq.set(feqNeutral());
  eq.run(L.subarray(0, 2048), R.subarray(0, 2048), 2048);
  eq.set(list);
  eq.run(L.subarray(2048, 8192), R.subarray(2048, 8192), 6144);
  let maxStep = 0; for (let i = 2049; i < n; i++) maxStep = Math.max(maxStep, Math.abs(L[i] - L[i - 1]));
  assert.ok(maxStep < 0.1, `största hopp ${maxStep.toFixed(3)}`);
});

test('kurvan (grafen) och lyssningsområdet följer bandet', () => {
  const b = [{ ...feqBand(0), on: true, type: 'bell', freq: 5000, gain: -6, q: 4 }];
  assert.ok(Math.abs(feqDb(b, 5000) + 6) < 0.1 && Math.abs(feqDb(b, 500)) < 0.2);
  const [lo, hi] = feqArea(b[0]);
  assert.ok(lo < 5000 && hi > 5000 && hi / lo >= 2 ** (1 / 6) - 1e-9, 'minst en sjättedels oktav, så att man hör en ren ton');
  assert.deepEqual(feqArea({ type: 'highpass', freq: 100, q: 1 }), [100, 20000]);
  assert.deepEqual(feqArea({ type: 'lowshelf', freq: 200, q: 1 }), [20, 200]);
});

test('Precis-EQ följer med i inställningsfilen och i renderingen; avslagen del ändrar ingenting', () => {
  const p = fileNeutral();
  p.feq[2] = { ...feqBand(2), on: true, type: 'notch', freq: 6000, q: 10 };
  const back = parseFileSettings(exportFileSettings({ name: 't', params: p }));
  assert.deepEqual(back.params.feq, sanitizeFile(p).feq);
  assert.equal(applyFileEnables(p, { feq: false }).feq.some((b) => b.on), false);
  // rendering: tonen som notchen tar bort försvinner, en annan ton gör inte
  const n = FS * 2;
  const mix = (f1, f2) => Float32Array.from({ length: n }, (_, i) => 0.2 * Math.sin(2 * Math.PI * f1 * i / FS) + 0.2 * Math.sin(2 * Math.PI * f2 * i / FS));
  const run = (params) => renderMaster({ channels: [mix(6000, 1000), mix(6000, 1000)], fs: FS }, sanitizeFile({ ...params, target: 'egen', drive: 0, ceiling: -1 })).channels[0];
  const bin = (x, f) => { let re = 0, im = 0; for (let i = FS; i < x.length; i++) { re += x[i] * Math.cos(2 * Math.PI * f * i / FS); im += x[i] * Math.sin(2 * Math.PI * f * i / FS); } return Math.hypot(re, im) / (x.length - FS); };
  const off = run(fileNeutral()), on = run(p);
  assert.ok(bin(on, 6000) < bin(off, 6000) * 0.03, 'notchad ton nästan borta');
  assert.ok(Math.abs(bin(on, 1000) / bin(off, 1000) - 1) < 0.05, 'den andra tonen är orörd');
});
