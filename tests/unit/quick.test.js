// Snabb-reglagen i Fil (src/quick.js): 0 är orört, varje reglage gör det det säger, kedjan håller målet och taket.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyFileEnables, fileNeutral, liveToFile, sanitizeFile, parseFileSettings, exportFileSettings } from '../../src/master.js';
import { renderMaster } from '../../src/dsp/render.js';
import { BUILTIN_PRESETS } from '../../src/chain.js';
import { QUICK_RANGES, QEQ_BANDS, applyQuick, quickEqDb, quickEqGains, quickIsNeutral, quickNeutral, sanitizeQuick } from '../../src/quick.js';

const preset = (id) => sanitizeFile({ ...liveToFile(BUILTIN_PRESETS.find((p) => p.id === id).params, {}, id), inLufs: -16 });
const withQ = (p, q) => sanitizeFile({ ...p, quick: { ...quickNeutral(), ...q } });
const eff = (p, q = {}, enabled = {}) => applyFileEnables(withQ(p, q), enabled);
const base = preset('suno-fix');

test('0 och Balanserad är helt orört: samma parametrar och samma ljud som utan Snabb-lagret', () => {
  const a = applyFileEnables(base, {});
  const b = (() => { const p = structuredClone(base); delete p.quick; delete p.qeq; return applyFileEnables(p, {}); })();
  assert.deepEqual(a, b);
  assert.ok(a.qeq.every((g) => g === 0));
  assert.deepEqual(a.quick, quickNeutral());
  // dessutom ger tomma/trasiga värden neutralt
  assert.deepEqual(sanitizeQuick(undefined), quickNeutral());
  assert.deepEqual(sanitizeQuick({ bas: 'x', glue: 'knas', ton: 9999 }), { ...quickNeutral(), ton: 100 });
  assert.ok(quickIsNeutral({}));
  assert.ok(!quickIsNeutral({ glue: 'tight' }));
});

test('lagret läggs aldrig på två gånger (kedjan får samma parametrar flera gånger)', () => {
  const once = eff(base, { bas: 4, tajthet: 60, styrka: 40, glue: 'tight', basBredd: -50, mjukhet: 50 });
  const twice = applyFileEnables(once, {});
  assert.deepEqual(twice, once);
  assert.deepEqual(once.quick, quickNeutral());
});

test('gamla inställningar utan Snabb och export/import behåller reglagen', () => {
  const old = JSON.parse(exportFileSettings({ name: 'x', params: base, enabled: {}, presetId: '' }));
  delete old.params.quick; delete old.params.qeq;
  const parsed = parseFileSettings(JSON.stringify(old));
  assert.deepEqual(sanitizeFile(parsed.params).quick, quickNeutral());
  const q = withQ(base, { ton: 35, glue: 'punch', lagmid: -3 });
  const back = parseFileSettings(exportFileSettings({ name: 'y', params: q, enabled: { quick: false }, presetId: '' }));
  assert.equal(sanitizeFile(back.params).quick.ton, 35);
  assert.equal(sanitizeFile(back.params).quick.glue, 'punch');
  assert.equal(back.enabled.quick, false);
});

test('klangreglagen: rätt frekvensområde, rätt håll, rätt storlek (Snabb-EQ-kurvan)', () => {
  const at = (q, f) => quickEqDb(eff(base, q).qeq, f);
  // Bas: hylla under ca 100 Hz
  assert.ok(at({ bas: 6 }, 50) > 5 && at({ bas: 6 }, 50) < 6.5);
  assert.ok(Math.abs(at({ bas: 6 }, 1000)) < 0.3);
  assert.ok(at({ bas: -6 }, 50) < -5);
  // Rensa lågmid: verkar kring 300 Hz, inte i basen eller diskanten
  assert.ok(at({ lagmid: -6 }, 300) < -5.5 && at({ lagmid: -6 }, 300) > -6.5);
  assert.ok(Math.abs(at({ lagmid: -6 }, 60)) < 1 && Math.abs(at({ lagmid: -6 }, 5000)) < 0.1);
  // Ton: lutning – ljusare = mindre bas och mer topp, spegelvänt åt andra hållet
  assert.ok(at({ ton: 100 }, 50) < -2 && at({ ton: 100 }, 12000) > 2.5);
  assert.ok(at({ ton: -100 }, 50) > 2 && at({ ton: -100 }, 12000) < -2.5);
  assert.ok(Math.abs(at({ ton: 100 }, 800)) < 0.5, 'mitten ska vara i stort sett orörd');
  // Värme: mer kropp kring 200 Hz, lite mjukare topp
  assert.ok(at({ varme: 100 }, 200) > 1.5 && at({ varme: 100 }, 8000) < -0.3);
  // Mixklarhet: mindre grumlighet (300), mer närvaro (3 kHz)
  assert.ok(at({ klarhet: 6 }, 300) < -3 && at({ klarhet: 6 }, 3000) > 2);
  // Luft: bara ovanför ca 6 kHz
  assert.ok(at({ luft: 6 }, 14000) > 4.5 && at({ luft: 6 }, 14000) < 6.6);
  assert.ok(Math.abs(at({ luft: 6 }, 1000)) < 0.1 && Math.abs(at({ luft: 6 }, 100)) < 0.1);
  // Mjukhet: sänker skärpan kring 5 kHz, lämnar basen
  assert.ok(at({ mjukhet: 100 }, 5500) < -1.8 && Math.abs(at({ mjukhet: 100 }, 100)) < 0.1);
  // Vokalfokus: närvaro upp, boxighet ner, bas orörd
  assert.ok(at({ vokal: 100 }, 3000) > 2 && at({ vokal: 100 }, 600) < -0.5 && Math.abs(at({ vokal: 100 }, 60)) < 0.1);
  // Alla band stannar inom ±12 dB även med allt på max
  const all = Object.fromEntries(Object.keys(QUICK_RANGES).map((k) => [k, QUICK_RANGES[k][1]]));
  assert.ok(quickEqGains(all).every((g) => Math.abs(g) <= 12));
  assert.equal(QEQ_BANDS.length, 8);
});

test('Mjukhet ökar också S-ljud och Mjuk topp', () => {
  const b = eff(base), m = eff(base, { mjukhet: 100 }), l = eff(base, { mjukhet: -100 });
  assert.ok(m.deEss > b.deEss && m.glitter > b.glitter);
  assert.ok(l.deEss < b.deEss && l.glitter < b.glitter);
});

test('dynamikreglagen går åt rätt håll och håller sig inom gränserna', () => {
  const b = eff(base);
  const hi = eff(base, { styrka: 100 }), lo = eff(base, { styrka: -100 });
  assert.ok(hi.glue.ratio > b.glue.ratio && lo.glue.ratio < b.glue.ratio);
  assert.ok(hi.mbc.every((x, i) => x.ratio >= b.mbc[i].ratio) && lo.mbc.every((x, i) => x.ratio <= b.mbc[i].ratio));
  // Återhämtning: höger = snabbare släpp
  const fast = eff(base, { aterh: 100 }), slow = eff(base, { aterh: -100 });
  assert.ok(fast.glue.release < b.glue.release && slow.glue.release > b.glue.release);
  assert.ok(fast.mbc.every((x, i) => x.release < b.mbc[i].release));
  // Peak-kontroll: mer soft clip, mjukare kick
  const pk = eff(base, { peak: 100 });
  assert.ok(pk.clip > b.clip && pk.kickPunch < b.kickPunch);
  // Basens tajthet: kickbandets kompressor hårdare/snabbare, och bara det bandet
  const t = eff(base, { tajthet: 100 }), tl = eff(base, { tajthet: -100 });
  assert.ok(t.mbc[0].ratio > b.mbc[0].ratio && t.mbc[0].threshold < b.mbc[0].threshold && t.mbc[0].attack <= b.mbc[0].attack);
  assert.ok(tl.mbc[0].ratio < b.mbc[0].ratio);
  assert.deepEqual(t.mbc.slice(1), b.mbc.slice(1));
  // Bredd i basen: vänster = mer mono, höger = bredare
  assert.equal(eff(base, { basBredd: -100 }).monoBass, 250);
  assert.equal(eff(base, { basBredd: 100 }).monoBass, 0);
  assert.ok(eff(base, { basBredd: -40 }).monoBass > b.monoBass && eff(base, { basBredd: 40 }).monoBass < b.monoBass);
  // Punch/Glue
  const open = eff(base, { glue: 'open' }), tight = eff(base, { glue: 'tight' }), punch = eff(base, { glue: 'punch' });
  assert.ok(open.glue.ratio < b.glue.ratio && tight.glue.ratio > b.glue.ratio);
  assert.ok(punch.glue.attack > b.glue.attack && punch.kickPunch > b.kickPunch);
  assert.deepEqual(eff(base, { glue: 'balanced' }), b);
  // Allt på max: ingenting utanför tillåtna gränser (sanitizeFile ändrar inget)
  const all = eff(base, { ...Object.fromEntries(Object.keys(QUICK_RANGES).map((k) => [k, QUICK_RANGES[k][1]])), glue: 'tight' });
  assert.deepEqual(sanitizeFile(all), { ...all, inLufs: all.inLufs });
});

test('avslagna delar förblir av: Snabb slår inte på det som är avstängt', () => {
  const off = eff(base, { tajthet: 100, styrka: 100, mjukhet: 100, peak: 100, glue: 'tight' }, { mbc0: false, mbc1: false, mbc2: false, mbc3: false, deEss: false, glitter: false, glue: false, clip: false });
  assert.ok(off.mbc.every((b) => b.ratio === 1 && b.preGain === 0 && b.postGain === 0));
  assert.equal(off.deEss, 0); assert.equal(off.glitter, 0); assert.equal(off.clip, 0);
  assert.equal(off.glue.ratio, 1);
  // Brytaren Snabb av: alla nya reglage (inkl. klang) är neutrala
  const q = eff(base, { bas: 6, ton: 100, styrka: 100, glue: 'tight', tajthet: 100 }, { quick: false });
  assert.deepEqual(q, eff(base));
});

// ---- Rendering: nivå, tak och vad som hörs ----
const FS = 48000;
function music(sec) {
  const n = sec * FS, L = new Float32Array(n), R = new Float32Array(n);
  let s = 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  for (let i = 0; i < n; i++) {
    const t = i / FS, ph = (t * 2) % 1;
    const kick = Math.sin(2 * Math.PI * (50 + 60 * Math.exp(-ph * 30)) * ph) * Math.exp(-ph * 9) * 0.7;
    const bass = 0.18 * Math.sin(2 * Math.PI * 55 * t);
    let v = 0; for (let h = 1; h <= 12; h++) v += Math.sin(2 * Math.PI * 150 * h * t) / h;
    const hat = (((t * 4) % 1) < 0.08 ? 1 : 0) * rnd() * 0.25;
    L[i] = kick + bass + 0.12 * v + hat + 0.01 * rnd(); R[i] = kick + bass + 0.11 * v + hat * 0.8 + 0.01 * rnd();
  }
  return [L, R];
}
const src = music(6);
const dbAt = (ch, f) => { const c = 2 * Math.cos((2 * Math.PI * f) / FS); let a = 0, b = 0; const M = FS * 4; for (let i = FS; i < FS + M; i++) { const n = ch[i] + c * a - b; b = a; a = n; } return 10 * Math.log10((a * a + b * b - c * a * b) / M / M + 1e-20); };
const render = (q, enabled = {}) => renderMaster({ channels: src, fs: FS }, applyFileEnables(withQ(base, q), enabled));

test('rendering: neutral = som förut; målet (LUFS) och taket (true peak) hålls även med allt på max', () => {
  const n = render({}), max = render({ ...Object.fromEntries(Object.keys(QUICK_RANGES).map((k) => [k, QUICK_RANGES[k][1]])), glue: 'tight' });
  const target = -14;
  assert.ok(Math.abs(n.metrics.integrated - target) < 0.3, `neutral ${n.metrics.integrated}`);
  assert.ok(Math.abs(max.metrics.integrated - target) < 0.4, `max ${max.metrics.integrated}`);
  assert.ok(max.metrics.truePeak <= base.ceiling + 0.1, `true peak ${max.metrics.truePeak}`);
  for (const k of Object.keys(QUICK_RANGES)) for (const v of [QUICK_RANGES[k][0], QUICK_RANGES[k][1]]) {
    const r = render({ [k]: v });
    assert.ok(r.metrics.truePeak <= base.ceiling + 0.1, `${k} ${v}: true peak ${r.metrics.truePeak}`);
    assert.ok(Math.abs(r.metrics.integrated - target) < 0.4, `${k} ${v}: ${r.metrics.integrated} LUFS`);
    assert.ok(r.channels[0].every(Number.isFinite), `${k} ${v}: ogiltigt ljud`);
  }
});

test('rendering: det man hör följer reglagen (bas, luft, tajthet, peak-kontroll)', () => {
  const n = render({});
  const d = (r, f) => dbAt(r.channels[0], f) - dbAt(n.channels[0], f);
  assert.ok(d(render({ bas: 6 }), 60) > 2.5, 'Bas +6 ska höja 60 Hz');
  assert.ok(d(render({ bas: -6 }), 60) < -3, 'Bas −6 ska sänka 60 Hz');
  assert.ok(d(render({ luft: 6 }), 12000) > d(render({ luft: -6 }), 12000) + 3, 'Luft ska höja diskanten');
  assert.ok(d(render({ lagmid: -6 }), 300) < -2.5, 'Rensa lågmid ska sänka 300 Hz');
  assert.ok(render({ tajthet: 100 }).gr.mbc[0] > n.gr.mbc[0] + 3, 'Tajthet ska pressa kickbandet hårdare');
  assert.ok(render({ peak: 100 }).gr.limiter < n.gr.limiter, 'Peak-kontroll ska ta bort jobb från limitern');
  assert.ok(render({ styrka: 100 }).gr.glue > render({ styrka: -100 }).gr.glue + 1, 'Masteringstyrka ska ändra limmet');
});
