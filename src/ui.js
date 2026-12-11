// Byggstenar för gränssnittet: reglage med ⓘ och ↺, dialoger, informationsruta och små hjälpare.
import { infoFor } from './info.js';
import { folderSupported, currentFolder, pickExportFolder, clearExportFolder } from './folder.js';
import { cleanFileName } from './exportname.js';

export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (v, step) => (step < 1 ? Number(v).toFixed(1) : String(Math.round(v)));
const pct = (v, min, max) => Math.round(((Number(v) - min) / (max - min || 1)) * 1000) / 10;
/** Position i procent på en logaritmisk skala (frekvens). */
const lpct = (v, min, max) => Math.round((Math.log(Number(v) / min) / Math.log(max / min || 2)) * 1000) / 10;
export const fmtDb = (v, d = 1) => (Number.isFinite(v) ? `${v > 0 ? '+' : ''}${v.toFixed(d)}` : '–');

export const getPath = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
export function setPath(obj, path, v) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], obj)[last] = v;
}

/** ⓘ-knapp som öppnar förklaringen för `key` (se info.js). */
export const infoBtn = (key, label = 'Förklaring') => (key ? `<button type="button" class="i" data-info="${esc(key)}" aria-label="${esc(label)}">ⓘ</button>` : '');

/**
 * Ett reglage: (på/av), namn, ⓘ, värde, ↺ (nollställ till `resetTo`), − / + och själva skjutreglaget.
 * kind/key berättar för vyn vad som ändras (t.ex. kind="path" key="mbc.0.ratio").
 * enable: { key, on } ger en på/av-knapp – av = reglaget påverkar inte ljudet.
 */
export function slider({ id, label, value, range, info, resetTo = null, kind, key, enable = null, extra = '', log = false }) {
  const [min, max, step, unit] = range;
  const atReset = resetTo !== null && Math.abs(Number(value) - Number(resetTo)) < 1e-9;
  const off = enable && !enable.on;
  return `<div class="sl${off ? ' off' : ''}" data-sl="${esc(id)}">
    <div class="slhead">
      ${enable ? toggle(enable.key, enable.on, label) : ''}
      <label for="${esc(id)}" class="name">${esc(label)}</label>${infoBtn(info, `Om ${label}`)}
      <output for="${esc(id)}">${fmt(value, step)}${unit ? ` ${unit}` : ''}</output>
      ${extra}${resetTo !== null ? `<button type="button" class="rst${atReset ? ' at' : ''}" data-reset="${esc(id)}" data-to="${resetTo}" aria-label="Nollställ ${esc(label)}">↺</button>` : ''}
    </div>
    <div class="slrow">
      <button type="button" class="step" data-step="${esc(id)}" data-dir="-1" aria-label="Minska ${esc(label)}">−</button>
      <input type="range" id="${esc(id)}" min="${min}" max="${max}" step="${step}" value="${value}" data-kind="${esc(kind)}" data-key="${esc(key)}" data-unit="${esc(unit)}"${log ? ' data-log="1"' : ''} style="--p:${pct(value, min, max)}%">
      <button type="button" class="step" data-step="${esc(id)}" data-dir="1" aria-label="Öka ${esc(label)}">+</button>
    </div>
  </div>`;
}

/**
 * Lodrät fader för mixern: värde överst, fader (dra uppåt/nedåt – ett tryck flyttar den inte), M (mute = av) och
 * S (solo) under, namn längst ner. Bygger på samma <input type=range> som slider(), så ↺, Ångra och tester fungerar lika.
 */
export function vfader({ id, label, short = label, value, range, kind, key, resetTo = 0, enable = null, soloKey = null, soloOn = false, info = null, buttons = true, btns = null, log = false }) {
  const [min, max, step, unit = ''] = range;
  const off = enable && !enable.on;
  const p = (log ? lpct : pct)(value, min, max);
  const z = (log ? lpct : pct)(Math.min(max, Math.max(min, resetTo)), min, max);
  return `<div class="sl vf${off ? ' off' : ''}" data-sl="${esc(id)}" style="--p:${p}%;--z:${z}%">
    <button type="button" class="vs" data-step="${esc(id)}" data-dir="1" aria-label="Öka ${esc(label)}">+</button>
    <output for="${esc(id)}">${fmt(value, step)}</output>${unit && !buttons ? `<small class="vu">${esc(unit)}</small>` : ''}
    <div class="vrow" aria-hidden="false"><div class="vtrack"><i class="vfill"></i><i class="vthumb"></i></div>
      <input type="range" id="${esc(id)}" min="${min}" max="${max}" step="${step}" value="${value}" data-kind="${esc(kind)}" data-key="${esc(key)}" data-unit=""${log ? ' data-log="1"' : ''} aria-label="${esc(label)}" style="--p:${p}%"></div>
    <button type="button" class="vs" data-step="${esc(id)}" data-dir="-1" aria-label="Minska ${esc(label)}">−</button>
    ${btns !== null ? `<div class="vbtns">${btns}</div>` : ''}${btns === null && buttons ? `<div class="vbtns">${enable ? `<label class="mbtn" title="Mute"><input type="checkbox" data-enable="${esc(enable.key)}" ${enable.on ? 'checked' : ''} aria-label="Mute ${esc(label)}"><span>M</span></label>` : '<span class="mbtn ghost"></span>'}
      ${soloKey ? soloBtn(soloKey, soloOn, label) : '<span class="solo ghost"></span>'}</div>` : ''}
    <button type="button" class="vname" data-dblreset="${esc(id)}" data-to="${resetTo}" title="Dubbeltryck = nollställ">${esc(short)}</button>
    ${info ? infoBtn(info, `Om ${label}`) : ''}
  </div>`;
}

/** S-knappen: hör bara den här delen (allt annat neutralt). Kopplas i vyn via [data-solo]. */
export const soloBtn = (key, on, label) =>
  `<button type="button" class="solo${on ? ' on' : ''}" data-solo="${esc(key)}" aria-pressed="${!!on}" aria-label="Solo ${esc(label)}" title="Solo – hör bara detta">S</button>`;

/** Liten på/av-knapp (för en sektion, ett band eller ett reglage). */
export const toggle = (key, on, label) =>
  `<label class="tog" title="${on ? 'På' : 'Av'}"><input type="checkbox" data-enable="${esc(key)}" ${on ? 'checked' : ''} aria-label="${esc(label)} på/av"><i></i></label>`;

/** Kopplar alla reglage, ↺, −/+ och på/av i root. onChange(kind, key, value), onEnable(key, on). */
export function bindSliders(root, onChange, onEnable) {
  const update = (el, v) => {
    const pp = (el.dataset.log ? lpct : pct)(v, Number(el.min), Number(el.max));
    el.style.setProperty('--p', `${pp}%`);
    el.closest('.vf')?.style.setProperty('--p', `${pp}%`);
    const out = el.closest('.sl').querySelector('output');
    const unit = el.dataset.unit;
    out.textContent = el.closest('.vf') ? fmt(v, Number(el.step)) : `${fmt(v, Number(el.step))}${unit ? ` ${unit}` : ''}`;
    const r = el.closest('.sl').querySelector('.rst');
    if (r) r.classList.toggle('at', Math.abs(v - Number(r.dataset.to)) < 1e-9);
  };
  const set = (el, v) => { el.value = String(v); const n = Number(el.value); update(el, n); onChange(el.dataset.kind, el.dataset.key, n); };
  root.querySelectorAll('input[type=range][data-kind]').forEach((el) => {
    el.oninput = () => { const v = Number(el.value); update(el, v); onChange(el.dataset.kind, el.dataset.key, v); };
  });
  // Skydd mot misstag: reglaget ändras bara av ett tydligt vågrätt drag (inte av tryck eller scroll), och dragen
  // är relativa – värdet hoppar aldrig dit fingret landar.
  // Lodräta fadrar (.vrow) fungerar likadant fast i höjdled: ett vågrätt svep där är ett sidbyte, inte en ändring.
  root.querySelectorAll('.slrow, .vrow').forEach((row) => {
    const el = row.querySelector('input[type=range][data-kind]');
    if (!el || row.dataset.guard) return;
    const vert = row.classList.contains('vrow');
    row.dataset.guard = '1';
    let g = null;
    row.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.step')) return;
      g = { x: e.clientX, y: e.clientY, v: Number(el.value), id: e.pointerId, active: false };
    });
    row.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      let dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (vert) [dx, dy] = [g.y - e.clientY, e.clientX - g.x]; // uppåt = mer
      if (!g.active) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } // scroll – rör inte reglaget
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        g.active = true;
        g.ax = dx; g.ay = dy; // dragets nollpunkt: reglaget hoppar inte när det "tar" – det följer fingret därifrån
        row.classList.add('dragging');
        try { row.setPointerCapture(e.pointerId); } catch { /* */ }
      }
      e.preventDefault();
      const min = Number(el.min), max = Number(el.max), st = Number(el.step);
      // Hela skalan = reglagets bredd (vågrätt) eller en fast sträcka på 220 px (lodrätt, oberoende av fadern höjd)
      const w = vert ? 220 : (el.getBoundingClientRect().width || 220);
      const t = (dx - g.ax) / w;
      const raw = el.dataset.log ? g.v * (max / min) ** t : g.v + t * (max - min); // frekvens: logaritmiskt som på en riktig EQ
      const v = Math.min(max, Math.max(min, Math.round(raw / st) * st));
      if (v !== Number(el.value)) set(el, v);
    });
    const end = () => { if (g?.active) row.classList.remove('dragging'); g = null; };
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
  });
  root.querySelectorAll('[data-reset]').forEach((b) => {
    b.onclick = () => set(root.querySelector(`#${CSS.escape(b.dataset.reset)}`), Number(b.dataset.to));
  });
  root.querySelectorAll('[data-dblreset]').forEach((b) => {
    b.ondblclick = () => set(root.querySelector(`#${CSS.escape(b.dataset.dblreset)}`), Number(b.dataset.to));
  });
  root.querySelectorAll('[data-step]').forEach((b) => {
    b.onclick = () => {
      const el = root.querySelector(`#${CSS.escape(b.dataset.step)}`);
      const st = Number(el.step), range = Number(el.max) - Number(el.min), dir = Number(b.dataset.dir);
      // Ett tryck = en fyrtiondel av skalan (t.ex. 0,5 dB, 5 på −100…100); frekvens: en tredjedels oktav
      const inc = Math.max(st, Math.round(range / 40 / st) * st);
      const raw = el.dataset.log ? Number(el.value) * 2 ** (dir / 3) : Number(el.value) + dir * inc;
      let v = Math.min(Number(el.max), Math.max(Number(el.min), Math.round(raw / st) * st));
      if (v === Number(el.value) && raw !== Number(el.value)) v = Math.min(Number(el.max), Math.max(Number(el.min), v + dir * st));
      set(el, v);
    };
  });
  if (onEnable) root.querySelectorAll('[data-enable]').forEach((c) => {
    c.onclick = (e) => e.stopPropagation(); // en knapp i en <summary> ska inte fälla ut sektionen
    c.onchange = () => {
      c.closest('.sl')?.classList.toggle('off', !c.checked);
      c.closest('details')?.classList.toggle('off', !c.checked && c.closest('summary') !== null);
      onEnable(c.dataset.enable, c.checked);
    };
  });
}

/** Visar förklaringen för `key` i en ruta längst ner. */
export function showInfo(key) {
  const inf = infoFor(key);
  if (!inf) return;
  sheet(`<h2>${esc(inf.title)}</h2><p>${esc(inf.text)}</p>`, { cls: 'infosheet' });
}

/** Bottenark (dialog). html = innehåll; actions = [{ id, label, primary }]. Svarar dialogen. */
export function sheet(html, { cls = '', closeText = 'Stäng' } = {}) {
  const d = document.createElement('dialog');
  d.className = `sheet ${cls}`;
  d.innerHTML = `<div class="sheet-body">${html}</div><form method="dialog"><button class="btn wide">${esc(closeText)}</button></form>`;
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.showModal();
  return d;
}

/** Dialog för namn (value ≠ null) eller bekräftelse. Svarar texten / true, eller null vid Avbryt. */
export function ask({ title, value = null, okText = 'OK', text = '', cancelText = 'Avbryt' }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'ask';
    d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2>${text ? `<p class="hint">${esc(text)}</p>` : ''}
      ${value !== null ? `<input name="v" value="${esc(value)}" maxlength="60" autocomplete="off">` : ''}
      <div class="btns"><button class="btn" value="cancel" formnovalidate>${esc(cancelText)}</button><button class="btn primary" value="ok">${esc(okText)}</button></div></form>`;
    document.body.append(d);
    d.addEventListener('close', () => {
      const ok = d.returnValue === 'ok';
      const v = d.querySelector('input')?.value ?? '';
      d.remove();
      resolve(ok ? (value !== null ? v : true) : null);
    });
    // Enter i fältet = OK (formulärets första knapp är Avbryt)
    d.querySelector('input')?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); d.close('ok'); } });
    d.showModal();
    d.querySelector('input')?.select();
  });
}

/** Sparar text som fil: i appen via Androids dela-meny (och i Dokument/Masterlab), i webbläsaren som nedladdning. */
let lastSaved = null;
/** Namnet och mappen som den senaste saveFile() sparade i (Android kan lägga till (1) om namnet fanns). */
export const lastSavedFile = () => lastSaved;

export async function saveFile(name, data, mime, { isNative, Filesystem, Directory, Encoding, Share, FolderSave, folder: folderArg }) {
  // Utan uttryckligt val (null = dela-menyn) används standardmappen om en är vald
  const folder = folderArg === undefined ? currentFolder() : folderArg;
  lastSaved = { name, folder: null };
  if (!isNative) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: mime }));
    a.download = name;
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return 'download';
  }
  const binary = data instanceof ArrayBuffer;
  const write = async (directory, path) => {
    if (!binary) return Filesystem.writeFile({ path, data, directory, encoding: Encoding.UTF8, recursive: true });
    // Stora filer skrivs i bitar (base64) så att bryggan till Android inte svämmar över
    const bytes = new Uint8Array(data), CH = 3 * 1024 * 1024;
    for (let o = 0; o < bytes.length; o += CH) {
      const part = bytes.subarray(o, Math.min(bytes.length, o + CH));
      let s = '';
      for (let i = 0; i < part.length; i += 0x8000) s += String.fromCharCode.apply(null, part.subarray(i, i + 0x8000));
      const b64 = btoa(s);
      if (o === 0) await Filesystem.writeFile({ path, data: b64, directory, recursive: true });
      else await Filesystem.appendFile({ path, data: b64, directory });
    }
    return Filesystem.getUri({ path, directory });
  };
  // Vald mapp: skriv först en tillfällig fil och låt Android kopiera den till mappen (ingen delningsmeny)
  if (folder?.uri && FolderSave) {
    const tmp = await write(Directory.Cache, name);
    const source = tmp?.uri || (await Filesystem.getUri({ path: name, directory: Directory.Cache })).uri;
    try {
      const r = await FolderSave.copyToFolder({ folder: folder.uri, source, name, mime });
      lastSaved = { name: r?.name || name, folder: folder.name || '' };
    } finally { try { await Filesystem.deleteFile({ path: name, directory: Directory.Cache }); } catch { /* */ } }
    return 'folder';
  }
  let res;
  try { res = await write(Directory.Documents, `Masterlab/${name}`); } catch { res = await write(Directory.Cache, name); }
  const uri = res?.uri || (await Filesystem.getUri({ path: name, directory: Directory.Cache })).uri;
  try { await Share.share({ title: name, files: [uri], dialogTitle: 'Spara eller skicka' }); } catch (e) {
    if (!/cancel|avbr/i.test(String(e?.message || e?.code || ''))) throw e; // användaren stängde = inget fel
  }
  return 'shared';
}

// ---- Värdeflagga i grafen: visar vad du ändrar medan du drar i ett EQ-reglage (Live och Låt) ----
const EQ_HZ = ['60 Hz', '120 Hz', '250 Hz', '500 Hz', '1 kHz', '3 kHz', '8 kHz', '20 kHz'];
const PEQ_NAMN = ['Bas', 'Lågmitt', 'Mitt', 'Närvaro', 'Diskant'];
const sgn = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1).replace('.', ',')}`;
const hzTxt = (f) => (f >= 1000 ? `${(f / 1000).toFixed(f % 1000 ? 2 : 0).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',')} kHz` : `${Math.round(f)} Hz`);
/** Texten för ett EQ-reglage (null om reglaget inte är en EQ). p = parametrarna som visas (preEq, postEq, peq). */
export function eqTipText(key, p) {
  let m = /^(preEq|postEq)\.(\d)\.gain$/.exec(key);
  if (m) return `${m[1] === 'preEq' ? 'EQ 1' : 'EQ 2'} · ${EQ_HZ[+m[2]]} · ${sgn(p[m[1]][+m[2]].gain)} dB`;
  m = /^peq\.(\d)\.(freq|gain|q)$/.exec(key);
  if (m) { const b = p.peq[+m[1]]; return `EQ 2 ${PEQ_NAMN[+m[1]]} · ${hzTxt(b.freq)} · ${sgn(b.gain)} dB · Q ${String(b.q.toFixed(1)).replace('.', ',')}`; }
  m = /^quick\.(bas|lagmid|ton|varme|klarhet|luft|mjukhet|vokal)$/.exec(key);
  if (m) { const v = p.quick?.[m[1]] ?? 0, db = ['bas', 'lagmid', 'klarhet', 'luft'].includes(m[1]); return `Snabb · ${QUICK_NAMN[m[1]]} · ${db ? `${sgn(v)} dB` : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v))}`}`; }
  return null;
}
const QUICK_NAMN = { bas: 'Bas', lagmid: 'Rensa lågmid', ton: 'Ton', varme: 'Värme', klarhet: 'Mixklarhet', luft: 'Luft', mjukhet: 'Mjukhet', vokal: 'Vokalfokus' };
let tip = { text: '', until: 0 }, tipObs = null, tipTimer = 0;
/** Lägger flaggan i grafen (#stop) om den ska synas och saknas – körs efter varje ritning, så att den överlever att grafen ritas om. */
function ensureTip() {
  if (Date.now() > tip.until) return;
  const st = document.getElementById('stop'); if (!st) return;
  let t = st.querySelector('.eqtip');
  if (!t) { t = document.createElement('div'); t.className = 'eqtip'; t.setAttribute('role', 'status'); st.append(t); }
  if (t.textContent !== tip.text) t.textContent = tip.text;
  if (t.hidden) t.hidden = false;
}
/** Visar texten uppe i grafen en stund. */
export function showEqTip(text) {
  if (!text) return;
  tip = { text, until: Date.now() + 1900 };
  if (!tipObs && typeof MutationObserver !== 'undefined') { tipObs = new MutationObserver(() => ensureTip()); tipObs.observe(document.body, { childList: true, subtree: true }); }
  ensureTip();
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { const t = document.querySelector('#stop .eqtip'); if (t) t.hidden = true; }, 1950);
}

/** Raden "Sparas i: mapp [Välj mapp] [✕]" som används i alla sparaark. */
export function folderRowHtml(idp) {
  const f = currentFolder();
  return `<div class="exfolder" id="${idp}-folder"><span>Sparas i</span><b id="${idp}-fname">${esc(f?.name || 'Ingen mapp vald – Androids dela-meny öppnas')}</b>
    <span class="exbtns"><button type="button" class="btn small" id="${idp}-pick">${f ? 'Byt mapp' : 'Välj mapp'}</button>${f ? `<button type="button" class="btn small" id="${idp}-clear" aria-label="Ta bort vald mapp">✕</button>` : ''}</span></div>`;
}
/** Kopplar Välj mapp / ✕. onChange körs efter ett val (arket ritas då om av anroparen). */
export function bindFolderRow(d, idp, onChange, onError = () => {}) {
  const pick = d.querySelector(`#${idp}-pick`);
  if (pick) pick.onclick = async () => { try { if (await pickExportFolder()) onChange(); } catch (e) { onError(`Kunde inte öppna mappväljaren: ${e.message}`); } };
  const clr = d.querySelector(`#${idp}-clear`);
  if (clr) clr.onclick = async () => { try { await clearExportFolder(); onChange(); } catch (e) { onError(`Kunde inte ta bort mappen: ${e.message}`); } };
}

/**
 * Sparaark för filer som inte är låtar (inställningar, presets, referenser): döp om, välj mapp, Spara eller Dela….
 * deps = fileDeps() från vyn. Svarar { name, how, folder } när något sparats, annars null.
 */
export function saveAs({ title, name, ext = 'json', mime = 'application/json', data, deps, note = '' }) {
  return new Promise((resolve) => {
    let result = null, typed = name;
    const draw = () => {
      const f = currentFolder();
      const d = sheet(`<h2>${esc(title)}</h2>${note ? `<p class="hint small">${esc(note)}</p>` : ''}
        <label class="exname"><span>Filnamn</span><span class="exrow"><input type="text" id="sa-name" value="${esc(typed)}" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Filnamn"><i>.${esc(ext)}</i></span></label>
        ${folderSupported ? folderRowHtml('sa') : ''}
        <button class="btn primary wide" id="sa-save">${f ? 'Spara i mappen' : deps.isNative ? 'Spara / dela' : 'Ladda ner'}</button>
        ${folderSupported && f ? '<button class="btn wide" id="sa-share">Dela… (Androids dela-meny)</button>' : ''}
        <p class="hint" id="sa-msg"></p>`, { cls: 'exportsheet savesheet' });
      d.addEventListener('close', () => { if (!d.dataset.redraw) resolve(result); });
      const msg = d.querySelector('#sa-msg'), input = d.querySelector('#sa-name');
      input.oninput = () => { typed = input.value; };
      bindFolderRow(d, 'sa', () => { d.dataset.redraw = '1'; d.close(); draw(); }, (t) => { msg.textContent = t; });
      let busy = false;
      const go = async (share) => {
        if (busy) return; // ett dubbeltryck sparar inte två gånger samtidigt
        busy = true;
        const fname = cleanFileName(input.value, ext) || cleanFileName(name, ext) || `fil.${ext}`;
        msg.textContent = 'Sparar…';
        try {
          const how = await saveFile(fname, data, mime, { ...deps, folder: share ? null : undefined });
          const ls = lastSavedFile();
          result = { name: ls?.name || fname, how, folder: ls?.folder || '' };
          msg.textContent = how === 'folder' ? `Sparad som "${result.name}" i ${result.folder}.` : how === 'shared' ? `Sparad som "${result.name}" – välj var den ska delas.` : `Nedladdad: ${result.name}`;
        } catch (e) { msg.textContent = `Misslyckades: ${e.message}`; }
        busy = false;
      };
      d.querySelector('#sa-save').onclick = () => go(false);
      const sh = d.querySelector('#sa-share');
      if (sh) sh.onclick = () => go(true);
    };
    draw();
  });
}

// ---- Appens egen väljare (i stället för telefonens svarta rullgardin) ----

/**
 * En knapp som visar valt värde; tryck öppnar ett ark med alternativen.
 * groups: [{ label, options: [{ value, label, desc?, icon? }] }]
 */
export function picker({ id, label, value, groups, placeholder = 'Välj' }) {
  const cur = groups.flatMap((g) => g.options).find((o) => o.value === value);
  return `<button type="button" class="picker" id="${esc(id)}" aria-label="${esc(label)}" aria-haspopup="listbox">
    ${cur?.icon ? `<span class="pi">${cur.icon}</span>` : ''}<span class="pv">${esc(cur?.label || placeholder)}</span><span class="chev">▾</span></button>`;
}

/** Öppnar väljarens ark. Svarar valt värde, eller null om arket stängdes. */
export function openPicker({ title, value, groups, onDelete = null }) {
  return new Promise((resolve) => {
    let chosen = null;
    const d = sheet(`<h2>${esc(title)}</h2><div class="plist" role="listbox" aria-label="${esc(title)}">${groups.map((g) => `
      ${g.label ? `<div class="pgroup">${esc(g.label)}</div>` : ''}
      ${g.options.map((o) => `<div class="prow" data-row="${esc(o.value)}"><button type="button" role="option" class="popt ${o.value === value ? 'sel' : ''}" aria-selected="${o.value === value}" data-value="${esc(o.value)}">
        ${o.icon ? `<span class="pi">${o.icon}</span>` : ''}<span class="pt"><b>${esc(o.label)}</b>${o.desc ? `<small>${esc(o.desc)}</small>` : ''}</span>${o.value === value ? '<span class="pcheck">✓</span>' : ''}
      </button>${o.del && onDelete ? `<button type="button" class="pdel" data-del="${esc(o.value)}" aria-label="Ta bort ${esc(o.label)}">🗑</button>` : ''}</div>`).join('')}`).join('')}</div>`, { cls: 'pickersheet', closeText: 'Avbryt' });
    d.querySelectorAll('[data-value]').forEach((b) => { b.onclick = () => { chosen = b.dataset.value; d.close(); }; });
    // 🗑 vid egna val: ta bort (efter bekräftelse) utan att stänga listan
    d.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = async () => {
        if (await onDelete(b.dataset.del)) {
          const row = b.closest('.prow'), grp = row.previousElementSibling?.classList.contains('pgroup') && !row.nextElementSibling?.classList.contains('prow') ? row.previousElementSibling : null;
          row.remove(); grp?.remove();
        }
      };
    });
    d.addEventListener('close', () => resolve(chosen));
    // Visa valt alternativ utan att rubriken scrollas bort (scrolla bara listan)
    const list = d.querySelector('.plist'), sel = d.querySelector('.popt.sel');
    if (list && sel) list.scrollTop = Math.max(0, sel.offsetTop - list.offsetTop - list.clientHeight / 2 + sel.clientHeight / 2);
  });
}

/** Kopplar en väljare. opts = { title, value, groups }, onChange(value). */
export function bindPicker(root, id, opts, onChange) {
  const b = root.querySelector(`#${CSS.escape(id)}`);
  if (!b) return;
  b.onclick = async () => {
    const v = await openPicker(typeof opts === 'function' ? opts() : opts);
    if (v !== null) onChange(v);
  };
}

/**
 * Samma upplägg i alla vyer: en fast del överst (graf/överblick), en rad block i flödesordning och under dem en
 * panel för valt block. Inget scrollar – bara panelen kan, i nödfall, scrolla inuti sig själv.
 * blocks: [{ id, label, sub, dot }] – dot: true = på (grön), false = av (grå), undefined = ingen prick.
 */
/** Ikon per block i dockan längst ned (samma ordning som ljudet går). */
const BLOCK_ICON = { quick: '✦', in: '↘', eq1: '≋', eq2: '≋', comp: '◐', farg: '◈', lim: '▤', limiter: '▤', out: '↗',
  analysera: '●', resultat: '▦', referenser: '◎', perm: '✓', debug: '⚙', app: 'ⓘ' };
/**
 * Layout B (bottenark): grafen överst och under den ett ark (handtag, blockraden i ljudets ordning, panelen). Arket har tre
 * höjder: nere (bara blockraden), halv och uppdraget (grafen gömd) – dras eller trycks mellan dem (main.js).
 * Varje block: ikon, namn, och en lampa (på/av) – undertexten finns kvar för skärmläsare och hjälp men visas inte.
 */
export function split({ view, top, blocks, active, panel, topCls = '' }) {
  return `<div class="split" data-split="${esc(view)}">
    <div class="stop ${topCls}" id="stop">${top}</div>
    <div class="sheet2" id="sheet">
      <button type="button" class="grab" id="grab" aria-label="Panelens höjd: dra uppåt eller nedåt, eller tryck för att växla"><i></i></button>
      <div class="brow"><span class="bslot l"></span><div class="blocks" role="tablist">${blocks.map((b) => `<button type="button" role="tab" data-block="${esc(b.id)}" class="blk${b.id === active ? ' on' : ''}" aria-selected="${b.id === active}">
        <span class="bic" aria-hidden="true">${BLOCK_ICON[b.id] || '•'}${b.dot === undefined ? '' : `<i class="dot${b.dot ? '' : ' no'}"></i>`}</span><b>${esc(b.label)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}</button>`).join('')}</div><span class="bslot r"></span></div>
      <div class="spanel" id="spanel">${panel}</div>
    </div>
  </div>`;
}
