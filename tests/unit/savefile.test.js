// saveFile med vald mapp: skriver en tillfällig fil, låter Android kopiera den till mappen och städar – ingen dela-meny.
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.document = globalThis.document || {};
const { saveFile, lastSavedFile } = await import('../../src/ui.js');

function deps(over = {}) {
  const calls = [];
  const Filesystem = {
    writeFile: async (o) => { calls.push(['write', o.path, o.directory]); return { uri: `file:///cache/${o.path}` }; },
    appendFile: async (o) => { calls.push(['append', o.path]); },
    getUri: async (o) => ({ uri: `file:///cache/${o.path}` }),
    deleteFile: async (o) => { calls.push(['delete', o.path, o.directory]); },
  };
  const Share = { share: async (o) => { calls.push(['share', o.files[0]]); } };
  const FolderSave = { copyToFolder: async (o) => { calls.push(['copy', o.folder, o.source, o.name, o.mime]); return { name: over.finalName || o.name }; } };
  return { calls, d: { isNative: true, Filesystem, Directory: { Documents: 'DOCS', Cache: 'CACHE' }, Encoding: { UTF8: 'utf8' }, Share, FolderSave } };
}
const wav = new Uint8Array(10).buffer;

test('med vald mapp: kopieras dit, den tillfälliga filen raderas och dela-menyn öppnas inte', async () => {
  const { calls, d } = deps({ finalName: 'Låt - varm (1).wav' });
  const how = await saveFile('Låt - varm.wav', wav, 'audio/wav', { ...d, folder: { uri: 'content://tree/x', name: 'Intern lagring/Music/Masters' } });
  assert.equal(how, 'folder');
  assert.ok(calls.some((c) => c[0] === 'copy' && c[1] === 'content://tree/x' && c[3] === 'Låt - varm.wav' && c[4] === 'audio/wav'));
  assert.ok(calls.some((c) => c[0] === 'delete'));
  assert.ok(!calls.some((c) => c[0] === 'share'));
  assert.deepEqual(lastSavedFile(), { name: 'Låt - varm (1).wav', folder: 'Intern lagring/Music/Masters' });
});

test('utan vald mapp: som förut (Dokument/Masterlab och dela-meny)', async () => {
  const { calls, d } = deps();
  const how = await saveFile('a.wav', wav, 'audio/wav', { ...d, folder: null });
  assert.equal(how, 'shared');
  assert.ok(calls.some((c) => c[0] === 'share'));
  assert.ok(!calls.some((c) => c[0] === 'copy'));
});

test('misslyckad kopiering ger fel (inte tyst) och städar den tillfälliga filen', async () => {
  const { calls, d } = deps();
  d.FolderSave.copyToFolder = async () => { throw new Error('Mappen är inte längre tillgänglig – välj den igen.'); };
  await assert.rejects(() => saveFile('a.wav', wav, 'audio/wav', { ...d, folder: { uri: 'content://t', name: 'x' } }), /inte längre tillgänglig/);
  assert.ok(calls.some((c) => c[0] === 'delete'));
});
