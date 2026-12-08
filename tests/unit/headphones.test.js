import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_HEADPHONES, THIRD_OCTAVE, correctionFor, parseParametric } from '../../src/headphones.js';

test('Liberty 4 Pro: 10 filter, preamp −5,8 dB, 31 tersband', () => {
  const p = parseParametric(BUILTIN_HEADPHONES[0].text);
  assert.equal(p.filters.length, 10);
  assert.equal(p.preamp, -5.8);
  const c = correctionFor(BUILTIN_HEADPHONES[0]);
  assert.equal(c.gains.length, THIRD_OCTAVE.length);
  // Största höjningen ligger runt 5 kHz (filter 2: +6 dB vid 5158 Hz), basen sänks
  const i5k = THIRD_OCTAVE.indexOf(5000);
  assert.ok(c.gains[i5k] > 4, `5 kHz ${c.gains[i5k]}`);
  assert.ok(c.gains[THIRD_OCTAVE.indexOf(125)] < -3, 'bas sänkt');
  // Preamp gör att ingenting höjs över 0 dB totalt (ingen klippning)
  assert.ok(Math.max(...c.gains) + c.preamp <= 0.5);
});

test('trasig text ger begripligt fel', () => {
  assert.throws(() => parseParametric('hej'), /Hittade inga filter/);
});

test('Jabra Elite Active 75t finns inbyggd och följs av tersbanden', async () => {
  const { BUILTIN_HEADPHONES, correctionFor, accuracy } = await import('../../src/headphones.js');
  const hp = BUILTIN_HEADPHONES.find((h) => h.id === 'jabra75t');
  assert.ok(hp && hp.name === 'Jabra Elite Active 75t');
  assert.equal(parseParametric(hp.text).filters.length, 10);
  assert.equal(correctionFor(hp).gains.length, 31);
  const acc = accuracy(hp);
  assert.ok(acc.mean < 0.6 && acc.max < 3, JSON.stringify(acc));
});

test('JBL Tour Pro 3 finns inbyggd, följs av tersbanden och har neutral bas', async () => {
  const { BUILTIN_HEADPHONES, correctionFor, accuracy, withBass } = await import('../../src/headphones.js');
  const hp = BUILTIN_HEADPHONES.find((h) => h.id === 'jbltourpro3');
  assert.ok(hp && hp.name === 'JBL Tour Pro 3');
  assert.equal(parseParametric(hp.text).filters.length, 10);
  assert.equal(correctionFor(hp).gains.length, 31);
  const acc = accuracy(hp);
  assert.ok(acc.mean < 0.6 && acc.max < 3, JSON.stringify(acc));
  const a = correctionFor(hp), b = correctionFor(withBass(hp, 'master'));
  assert.ok(a.gains[5] - b.gains[5] > 4 && Math.abs(a.gains[24] - b.gains[24]) < 0.01, 'neutral bas tar bort basen, diskanten orörd');
});

test('JBL Tour Pro 3 (ANC på) finns inbyggd utan neutral-bas-växel', async () => {
  const { BUILTIN_HEADPHONES, correctionFor, accuracy } = await import('../../src/headphones.js');
  const hp = BUILTIN_HEADPHONES.find((h) => h.id === 'jbltourpro3anc');
  assert.ok(hp && /ANC på/.test(hp.name) && !hp.neutralBass);
  assert.equal(parseParametric(hp.text).filters.length, 10);
  assert.equal(correctionFor(hp).gains.length, 31);
  const acc = accuracy(hp);
  assert.ok(acc.mean < 0.8 && acc.max < 3.5, JSON.stringify(acc));
});

test('samma volym: korrigeringen nivåkompenseras till ±0,1 dB', async () => {
  const { BUILTIN_HEADPHONES, correctionFor, loudnessDelta, withLevelComp, accuracy } = await import('../../src/headphones.js');
  const c = correctionFor(BUILTIN_HEADPHONES[0]);
  const before = loudnessDelta(c);
  assert.ok(before < -3, `utan kompensation blir det tystare: ${before.toFixed(1)} dB`);
  const comp = withLevelComp(c);
  assert.ok(Math.abs(loudnessDelta(comp)) < 0.1, `med kompensation: ${loudnessDelta(comp).toFixed(2)}`);
  assert.ok(comp.levelComp > 3);
  const acc = accuracy(BUILTIN_HEADPHONES[0]);
  assert.ok(acc.mean < 0.3 && acc.max < 2, JSON.stringify(acc));
});

test('Mastring (neutral bas) tar bort basupphöjningen men lämnar mitten och diskanten', async () => {
  const { BUILTIN_HEADPHONES, correctionFor, withBass } = await import('../../src/headphones.js');
  const hp = BUILTIN_HEADPHONES.find((h) => h.id === 'liberty4pro');
  const a = correctionFor(hp), b = correctionFor(withBass(hp, 'master'));
  const at = (c, f) => c.gains[[20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000, 20000].indexOf(f)];
  assert.ok(at(a, 40) - at(b, 40) > 6, 'bas −6 dB eller mer vid 40 Hz');
  assert.ok(at(a, 100) - at(b, 100) > 3 && at(a, 100) - at(b, 100) < 6);
  assert.ok(Math.abs(at(a, 1000) - at(b, 1000)) < 0.3 && Math.abs(at(a, 5000) - at(b, 5000)) < 0.01);
  assert.equal(withBass(hp, 'listen'), hp);
  const jabra = BUILTIN_HEADPHONES.find((h) => h.id === 'jabra75t');
  const j2 = correctionFor(withBass(jabra, 'master')), j1 = correctionFor(jabra);
  assert.ok(at(j1, 40) - at(j2, 40) > 6 && Math.abs(at(j1, 5000) - at(j2, 5000)) < 0.01, 'Jabra: neutral bas tar bort basen, diskanten orörd');
  assert.equal(withBass({ ...jabra, neutralBass: undefined }, 'master').text, jabra.text, 'profiler utan neutralBass lämnas orörda');
});
