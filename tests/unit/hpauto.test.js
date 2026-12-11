// Samma fall som android/.../HpAutoTest.kt – simulatorn och motorn ska bete sig lika.
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.location ||= { search: '' };
const { hpNameMatches, hpDecide } = await import('../../src/livedsp.js');

const corr = (name, id = 'x') => ({ name, id, preamp: -3 });

test('namnmatchning: rätt hörlurar, men inte bilen, högtalaren eller en annan modell', () => {
  assert.ok(hpNameMatches('Liberty 4 Pro', 'Soundcore Liberty 4 Pro'));
  assert.ok(hpNameMatches('Jabra Elite Active 75t', 'Jabra Elite Active 75t'));
  assert.ok(!hpNameMatches('Liberty 4 NC', 'Soundcore Liberty 4 Pro'));
  assert.ok(!hpNameMatches('Jabra Elite 85h', 'Jabra Elite Active 75t'));
  assert.ok(!hpNameMatches('VW Bluetooth', 'Soundcore Liberty 4 Pro'));
  assert.ok(!hpNameMatches('Telefonens högtalare', 'Soundcore Liberty 4 Pro'));
});

test('kopplade hörlurar slår på, bilen och högtalaren stänger av, avstängd förblir av', () => {
  const bound = { '8:Soundcore Liberty 4 Pro': corr('Soundcore Liberty 4 Pro', 'liberty4pro') };
  assert.equal(hpDecide('8:Soundcore Liberty 4 Pro', 'Soundcore Liberty 4 Pro', 'bluetooth', bound, null).on, true);
  assert.equal(hpDecide('8:VW Bluetooth', 'VW Bluetooth', 'bluetooth', bound, corr('Soundcore Liberty 4 Pro')).on, false);
  assert.equal(hpDecide('speaker', 'Telefonens högtalare', 'högtalare', bound, corr('Soundcore Liberty 4 Pro')).on, false);
  assert.equal(hpDecide('8:X', 'X', 'bluetooth', { '8:X': { off: true } }, corr('X')).on, false);
  const d = hpDecide('8:Liberty 4 Pro', 'Liberty 4 Pro', 'bluetooth', {}, corr('Soundcore Liberty 4 Pro'));
  assert.equal(d.on, true); assert.equal(d.reason, 'namn');
});
