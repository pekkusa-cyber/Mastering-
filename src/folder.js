// Mappen exporterade filer sparas i (Androids mappväljare). Väljs en gång och används tills man väljer en ny.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { load, save } from './store.js';
// (samma kontroller som i livedsp.js, men utan att dra in den – så att modulen går att köra i Node-testerna)
const isNative = Capacitor.isNativePlatform();
const isSim = !isNative && typeof location !== 'undefined' && new URLSearchParams(location.search).has('sim');

/** Mappväljare finns i appen (och i simulatorn, för tester). I en vanlig webbläsare laddas filen ner. */
export const folderSupported = isNative || isSim;
const native = registerPlugin('FolderSave');
// Simulatorn har ingen riktig mappväljare: ett fast svar räcker för att prova gränssnittet
export const FolderSave = isSim ? { pickFolder: async () => ({ uri: 'content://sim/tree/primary%3AMusic%2FMasters', name: 'Intern lagring/Music/Masters' }) } : native;
const KEY = 'exportFolder';

// Standardmappen för alla filer appen sparar (låtar, inställningar, presets, referenser). Ett enda val, delat överallt.
let current = null;
export const currentFolder = () => current;
/** { uri, name } eller null. */
export const loadExportFolder = async () => { current = await load(KEY, null); return current; };
export const clearExportFolder = async () => { current = null; await save(KEY, null); };

/** Öppnar Androids mappväljare och sparar valet. Returnerar { uri, name } eller null om man avbröt. */
export async function pickExportFolder() {
  const r = await FolderSave.pickFolder();
  if (!r || r.cancelled || !r.uri) return null;
  current = { uri: r.uri, name: r.name || 'Vald mapp' };
  await save(KEY, current);
  return current;
}
