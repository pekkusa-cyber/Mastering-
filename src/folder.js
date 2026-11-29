// Mappen exporterade filer sparas i (Androids mappväljare). Väljs en gång och används tills man väljer en ny.
import { registerPlugin } from '@capacitor/core';
import { load, save } from './store.js';
import { isNative, isSim } from './livedsp.js';

/** Mappväljare finns i appen (och i simulatorn, för tester). I en vanlig webbläsare laddas filen ner. */
export const folderSupported = isNative || isSim;
const native = registerPlugin('FolderSave');
// Simulatorn har ingen riktig mappväljare: ett fast svar räcker för att prova gränssnittet
export const FolderSave = isSim ? { pickFolder: async () => ({ uri: 'content://sim/tree/primary%3AMusic%2FMasters', name: 'Intern lagring/Music/Masters' }) } : native;
const KEY = 'exportFolder';

/** { uri, name } eller null. */
export const loadExportFolder = () => load(KEY, null);
export const clearExportFolder = () => save(KEY, null);

/** Öppnar Androids mappväljare och sparar valet. Returnerar { uri, name } eller null om man avbröt. */
export async function pickExportFolder() {
  const r = await FolderSave.pickFolder();
  if (!r || r.cancelled || !r.uri) return null;
  const f = { uri: r.uri, name: r.name || 'Vald mapp' };
  await save(KEY, f);
  return f;
}
