import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewChannels } from '../../src/dsp/render.js';
import { fileNeutral } from '../../src/master.js';
import { profileFromChannels, shapeDiff } from '../../src/analysis.js';

function song(sec = 40, fs = 44100) {
  const n = sec * fs, L = new Float32Array(n), R = new Float32Array(n); let s = 5;
  for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const w = (s / 2 ** 31 - 1) * 0.1; const k = Math.exp(-((i % (fs / 2)) / fs) * 25) * Math.sin(2 * Math.PI * 60 * i / fs) * 0.5; L[i] = R[i] = k + w + 0.05 * Math.sin(2 * Math.PI * 440 * i / fs); }
  return { channels: [L, R], fs };
}

test('förhandsprofilen: bara en del av låten körs, men klangformen är densamma som hela låtens', () => {
  const input = song(), p = fileNeutral();
  const q = previewChannels(input, p, 0);
  assert.ok(q.channels[0].length < input.channels[0].length * 0.9);
  const full = profileFromChannels(input.channels, input.fs), part = profileFromChannels(q.channels, q.fs);
  const d = shapeDiff(part, full);
  assert.ok(Math.max(...d.map(Math.abs)) < 2.5, `max avvikelse ${Math.max(...d.map(Math.abs))}`);
});

test('förhandsprofilen fungerar även för en kort låt', () => {
  const q = previewChannels(song(3), fileNeutral(), 0);
  assert.ok(q.channels[0].length > 0);
});
