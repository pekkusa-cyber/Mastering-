import { test } from 'node:test';
import assert from 'node:assert/strict';
import { referenceGap, BAND_CENTERS, NBANDS } from '../../src/analysis.js';

const prof = (f) => ({ bands: BAND_CENTERS.map((c, i) => f(c, i)), level: -18, crest: 8, dynamics: 9 });

test('referenceGap: samma klang ger ingen skillnad, och nivån spelar ingen roll', () => {
  const own = prof(() => -40), ref = prof(() => -30);
  const g = referenceGap(own, ref);
  assert.equal(g.length, NBANDS);
  assert.ok(g.every((v) => v === 0 || v === null || Math.abs(v) < 0.01));
});

test('referenceGap: för mycket i ett band ger en negativ lucka (att sänka), för lite en positiv', () => {
  const ref = prof(() => -40);
  const i = BAND_CENTERS.findIndex((c) => c > 900);
  const j = BAND_CENTERS.findIndex((c) => c > 3000);
  const own = prof((c, k) => (k === i ? -34 : k === j ? -46 : -40));
  const g = referenceGap(own, ref);
  assert.ok(g[i] < -4, `mellan sänks: ${g[i]}`);
  assert.ok(g[j] > 4, `närvaro höjs: ${g[j]}`);
});

test('referenceGap: gränsas till ±12 dB och band som referensen saknar blir null', () => {
  const ref = prof((c) => (c > 16000 ? -90 : -40));
  const own = prof((c, k) => (k === 10 ? -10 : -40));
  const g = referenceGap(own, ref);
  assert.equal(g[10], -12);
  assert.ok(g.some((v) => v === null), 'toppen saknas → null');
});

import { calibrationReport } from '../../src/analysis.js';
test('calibrationReport: samma form → ok, avvikande topp flaggas, nivån räknas bort', () => {
  const a = { bands: Array.from({ length: 24 }, (_, i) => -30 - i * 0.5), level: -20 };
  const same = calibrationReport({ ...a, bands: a.bands.map((v) => v - 6), level: -26 }, a);
  assert.equal(same.worst, 0); assert.equal(same.ok, true); assert.equal(same.levelDiff, -6);
  const dull = calibrationReport({ ...a, bands: a.bands.map((v, i) => (i >= 22 ? v - 5 : v)) }, a);
  assert.equal(dull.ok, false); assert.ok(dull.regions.find((r) => r.id === 'luft').diff < -3);
});
