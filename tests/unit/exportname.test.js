import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanFileName, suggestName } from '../../src/exportname.js';

test('filnamn: förbjudna tecken bort, .wav läggs till en gång, tomt ger null', () => {
  assert.equal(cleanFileName('Home of Almost - Varm'), 'Home of Almost - Varm.wav');
  assert.equal(cleanFileName('Låt: "reggae"/dub?.WAV'), 'Låt reggae dub.wav');
  assert.equal(cleanFileName('  mitt   namn  '), 'mitt namn.wav');
  assert.equal(cleanFileName('...dold'), 'dold.wav');
  assert.equal(cleanFileName('///'), null);
  assert.equal(cleanFileName(''), null);
  assert.equal(cleanFileName(undefined), null);
  assert.equal(cleanFileName('x'.repeat(300)).length, 124);
  assert.equal(cleanFileName('inställning', 'json'), 'inställning.json');
});

test('förslag: låt, preset, bitdjup och samplingsfrekvens', () => {
  assert.equal(suggestName('Home of Almost.wav', 'Varm lim', 24, 44100), 'Home of Almost - Varm lim 24bit 44k');
  assert.equal(suggestName('Låt.mp3', '', 16, 48000), 'Låt - master 16bit 48k');
  assert.equal(suggestName('', 'Reggae/dub', 24, 44100), 'master - Reggae/dub 24bit 44k');
});
