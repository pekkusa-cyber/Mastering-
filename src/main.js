// Masterlab – start, navigering (Live / Analys / Fil / Mer) och händelser från live-motorn.
import { LiveDsp, isSim, isNative } from './livedsp.js';
import { App } from '@capacitor/app';
import { HELP } from './help.js';
import { ui, app } from './state.js';
import { esc, showInfo, sheet } from './ui.js';
import * as updater from './updater.js';
import { load, save } from './store.js';
import { loadRefs } from './refs.js';
import { liveView, bindLive, initLive, changed, bindStatus, renderViz, renderSettings, openSettings, syncProfileFromStatus, syncHpFromStatus, renderScreen, wantsSpectrum, onSpectrumWanted, headerToggles, refreshStatus, pickHeadphones, headphoneName, livePill, liveAb } from './views/live.js';
import { analysView, bindAnalys, renderSpectrum, setMonitor } from './views/analys.js';
import { filView, bindFil, renderFilePart, stopFilePlayback, songPill, abBtn } from './views/fil.js';
import { merView, bindMer, refreshPerms, debugCard, bindDebug } from './views/mer.js';

const root = document.getElementById('app');
const VIEWS = [
  { id: 'live', label: 'Live', icon: '◉' },
  { id: 'analys', label: 'Analys', icon: '▤' },
  { id: 'fil', label: 'Fil', icon: '♫' },
  { id: 'mer', label: 'Mer', icon: '⋯' },
];

function header() {
  const v = VIEWS.find((x) => x.id === ui.view), filSlim = ui.view === 'fil' && ui.slim; // Fil i smal rubrik: låtmenyn ersätter ⋯, A/B står där ⋯ stod
  const liveSlim = ui.view === 'live' && ui.slim && !!LiveDsp; // Live likadant: presetknappen är menyn, Före/Efter där ⋯ stod
  return `<header class="top">
    ${filSlim ? `<h1 class="sr">Fil</h1><span class="songhd">${songPill()}</span>` : liveSlim ? `<h1 class="sr">Masterlab</h1><span class="songhd">${livePill()}</span>` : `<h1>${ui.view === 'live' ? 'Masterlab' : esc(v.label)}</h1>`}
    <span class="hbtns">${headerToggles()}${filSlim ? abBtn() : liveSlim ? liveAb() : ''}<button class="info${filSlim || liveSlim ? ' fhide' : ''}" id="tools" aria-label="Fler" aria-haspopup="menu" aria-expanded="false">⋯</button>${LiveDsp ? '<button class="info" id="settings" aria-label="Inställningar">⚙</button>' : ''}<button class="info" id="menu" aria-label="Meny" aria-haspopup="menu" aria-expanded="false">☰</button><button class="info" data-help="${ui.view}" aria-label="Hjälp">ⓘ</button></span>${nav()}
  </header>`;
}

/** Åtgärder som i smal rubrik ligger i ⋯-menyn (de riktiga knapparna finns kvar i sidan, dolda, och trycks härifrån). [ikon, text, väljare, framhävd?] */
const SLIM_ACTIONS = {
  fil: [['⤓', 'Exportera…', '#f-exportbtn', true], ['▦', 'Huvudpreset…', '#f-preset'], ['✦', 'Auto', '#f-auto'], ['↺', 'Återställ ändringar', '#f-restore'], ['↶', 'Ångra', '#f-undo']],
  live: [['☰', 'Hantera presets…', '#p-menu'], ['↶', 'Ångra', '#undo']],
};

/** Vymenyn: en rullgardin vid kugghjulet i stället för en rad längst ner (mer plats åt reglagen). */
function nav() {
  const item = (attrs, ic, label, cls = '', tail = '') => `<button type="button" role="menuitem" class="vm-item ${cls}" ${attrs}><span class="ic" aria-hidden="true">${ic}</span><span class="tx">${label}</span>${tail}</button>`;
  const views = VIEWS.map((v) => item(`data-view="${v.id}" aria-current="${ui.view === v.id ? 'page' : 'false'}"`, v.icon, v.label, ui.view === v.id ? 'sel' : '', ui.view === v.id ? '<span class="chk" aria-hidden="true">✓</span>' : '')).join('');
  const acts = (SLIM_ACTIONS[ui.view] || []).map(([ic, l, sel, hot]) => item(`data-click="${sel}"`, ic, l, `slim-only${hot ? ' hot' : ''}`)).join('');
  const verktyg = `${LiveDsp ? item('data-click="#settings"', '⚙', 'Inställningar', 'slim-only') : ''}${item(`data-help="${ui.view}"`, 'ⓘ', 'Hjälp', 'slim-only')}${item('data-help="guide"', '▣', 'Mastringsguide', 'vguide')}`;
  const st = ui.status || {};
  const nu = ui.view === 'fil' || ui.view === 'live' ? `<div class="vm-h">Nu</div>
    ${ui.view === 'live' ? item('data-click="#preset"', '🎛', 'Preset…', '', '<span class="chk">▸</span>') : ''}
    ${LiveDsp ? `${item('data-act="hp"', '🎧', `Hörlurar: ${esc(headphoneName())}`, '', '<span class="chk">▸</span>')}
    <button type="button" role="menuitem" class="vm-sw" data-click="#masterlab"><span class="tx">⚡ Motor / Masterlab</span><i class="sw${st.bypass ? '' : ' on'}" aria-hidden="true"></i></button>` : ''}` : '';
  return `<nav class="vmenu" id="vmenu" aria-label="Meny" role="menu" hidden>
    ${nu}<div class="vm-h">Gå till</div>${views}
    ${acts ? `<div class="vm-h slim-only">${ui.view === 'fil' ? 'Låt' : 'Preset'}</div>${acts}` : ''}
    <div class="vm-h">Mer</div>${verktyg}${ui.graphFrac != null ? item('data-act="autoh"', '↕', 'Automatisk grafhöjd') : ''}
    <div class="vm-sep"></div>
    <button type="button" role="menuitem" class="vm-sw" data-act="slim" aria-checked="${!!ui.slim}"><span class="tx">Smal rubrik</span><i class="sw${ui.slim ? ' on' : ''}" aria-hidden="true"></i></button>
  </nav>`;
}

function apkBanner() {
  if (ui.update?.kind !== 'apk') return '';
  return `<section class="card banner" id="apkBanner"><b>Ny app-version finns</b>
    <p class="hint">Den här uppdateringen ändrar appens inbyggda del och måste installeras (ett tryck).</p>
    <button class="btn small primary" id="installApk">Installera</button>
    ${ui.updateMsg ? `<p class="hint" id="apkMsg">${esc(ui.updateMsg)}</p>` : ''}</section>`;
}

function body() {
  if (!LiveDsp && (ui.view === 'live' || ui.view === 'analys')) {
    return `<section class="card"><h2>Live-läget</h2><p>Live-bearbetningen och live-analysen finns bara i Android-appen. Filmastringen (Fil) fungerar även här.</p></section>`;
  }
  if (!LiveDsp && ui.view === 'mer') return '<section class="card"><p>Behörigheter och felsökning finns i Android-appen.</p></section>';
  return { live: liveView, analys: analysView, fil: filView, mer: merView }[ui.view]();
}

function render() {
  const scroll = window.scrollY;
  const open = [...root.querySelectorAll('details[data-sec], details.band, details#debug')].map((d) => [d.dataset.sec || d.id || d.querySelector('summary')?.textContent, d.open]);
  root.classList.toggle('slim', !!ui.slim);
  root.innerHTML = `${header()}<main>${isSim ? '<p class="sim">Simulator – inget riktigt ljud</p>' : ''}${apkBanner()}${body()}</main>`;
  const map = new Map(open);
  root.querySelectorAll('details[data-sec], details.band, details#debug').forEach((d) => {
    const k = d.dataset.sec || d.id || d.querySelector('summary')?.textContent;
    if (map.has(k)) d.open = map.get(k);
  });
  window.scrollTo(0, scroll);
  bind();
}

function bind() {
  bindStatus(root);
  const menu = root.querySelector('#menu'), vm = root.querySelector('#vmenu'), tools = root.querySelector('#tools');
  for (const b of [menu, tools]) if (b && vm) b.onclick = (e) => { e.stopPropagation(); vm.hidden = !vm.hidden; b.setAttribute('aria-expanded', String(!vm.hidden)); };
  // ⋯-menyn: de dolda riktiga knapparna trycks härifrån; Smal rubrik växlar och minns valet
  root.querySelectorAll('#vmenu [data-click]').forEach((b) => { b.onclick = () => { if (vm) vm.hidden = true; root.querySelector(b.dataset.click)?.click(); }; });
  const hpb = root.querySelector('#vmenu [data-act="hp"]');
  if (hpb) hpb.onclick = () => { if (vm) vm.hidden = true; pickHeadphones(); };
  const ah = root.querySelector('#vmenu [data-act="autoh"]');
  if (ah) ah.onclick = () => { ui.graphFrac = null; save('sheetFrac', null); render(); };
  const sl = root.querySelector('#vmenu [data-act="slim"]');
  if (sl) sl.onclick = () => { ui.slim = !ui.slim; save('slim', ui.slim); render(); };
  // Blocken (samma i alla vyer): välj vilken del som visas i panelen
  root.querySelectorAll('[data-block]').forEach((b) => {
    b.onclick = () => {
      // Tryck på blocket som redan är valt: expandera panelen (upp till rubriken) – ett tryck till återställer
      if (b.classList.contains('on')) { setSheet(ui.sheet === 'full' ? 'half' : 'full'); render(); return; } // valt block igen: uppdraget ⇄ halv
      if (ui.sheet === 'peek') setSheet('half'); // ett nytt block i nere-läget öppnar arket
      ui.blocks = { ...ui.blocks, [ui.view]: b.dataset.block };
      if (ui.view === 'live') ui.liveBlock = b.dataset.block;
      render();
      setMonitor((ui.view === 'analys' || wantsSpectrum()) && !document.hidden);
    };
  });
  root.querySelectorAll('[data-view]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.view === ui.view) { if (vm) vm.hidden = true; menu?.setAttribute('aria-expanded', 'false'); return; } // samma vy: stäng bara menyn
      goView(b.dataset.view);
    };
  });
  const gear = root.querySelector('#settings');
  if (gear) gear.onclick = openSettings;
  const ia = root.querySelector('#installApk');
  if (ia) ia.onclick = async () => {
    try {
      const r = await updater.installApk((pct) => { ia.textContent = `Laddar ner… ${pct} %`; });
      ui.updateMsg = r === 'settings' ? 'Tillåt "Installera okända appar" för Masterlab och tryck Installera igen.' : '';
    } catch (e) { ui.updateMsg = e.message; }
    render();
  };
  panelExpand();
  panelLock();
  if (!LiveDsp && ui.view !== 'fil') return;
  ({ live: bindLive, analys: bindAnalys, fil: bindFil, mer: bindMer })[ui.view](root);
  panelCompact(); // efter vyns koppling: knapparna flyttas med sina händelser
}

function goView(v) {
  ui.view = v; ui.msg = ''; setSheet('half');
  if (ui.view !== 'fil') stopFilePlayback();
  setMonitor((ui.view === 'analys' || wantsSpectrum()) && !document.hidden);
  if (ui.view === 'mer') refreshPerms().then(render);
  window.scrollTo(0, 0);
  render();
}

/**
 * Androids bakåtknapp/-gest: stänger det som ligger överst (ark/dialog, menyn, uppdraget ark, läge i Fil), går sedan
 * tillbaka till Live och lägger till sist appen i bakgrunden (live-mastringen fortsätter). Utan detta stängdes hela
 * appen även när bara ett ark var öppet.
 */
function onBack() {
  const dl = [...document.querySelectorAll('dialog[open]')].pop();
  if (dl) { dl.close(); return 'dialog'; }
  const vm = document.getElementById('vmenu');
  if (vm && !vm.hidden) { vm.hidden = true; return 'menu'; }
  const pm = document.querySelector('#spanel .pmore');
  if (pm && !pm.hidden) { pm.hidden = true; document.getElementById('pmore')?.setAttribute('aria-expanded', 'false'); return 'menu'; }
  if (ui.sheet === 'full') { setSheet('half'); render(); return 'sheet'; }
  if (ui.view === 'fil' && ui.file?.mode && ui.file.mode !== 'blocks') { const x = document.getElementById('f-mode-exit'); if (x) { x.click(); return 'mode'; } }
  if (ui.view !== 'live' && LiveDsp) { goView('live'); return 'view'; }
  if (isNative) App.minimizeApp().catch(() => {});
  return 'app';
}
if (isNative) App.addListener('backButton', onBack).catch(() => {});
if (isSim) window.__back = onBack; // testerna

/**
 * Lås per flik: reglagen i panelen är upplåsta tills du ändrar något. När du byter flik/block låses fliken du lämnade (så att en
 * swipe aldrig ändrar något av misstag); lås-knappen på arket låser upp den igen. Nyckel = vy + block + vald underflik.
 */
const panelKey = () => {
  const sub = [...root.querySelectorAll('#spanel .bandrow .sel, #spanel .qtabs .sel')].map((b) => b.textContent.trim()).join('/');
  const blk = root.querySelector('.sheet2 [data-block][aria-selected="true"]')?.dataset.block || '';
  return `${ui.view}:${blk}:${sub}`;
};
/** Det som ändrar ett värde i panelen (allt annat – flikar, ⓘ, ⋯, rullning – fungerar även låst). */
const CHANGE_SEL = 'input, select, textarea, label, .vs, .vname, .seg button, .mbtn, .picker, [data-step], [data-fnudge], [data-reset], [data-fix], #f-feq-reset, #peq-flat';
/** Räknas som en ändring (låser fliken när du lämnar den): inte solo/lyssning och inte ett enkeltryck på namnet (dubbeltryck nollställer). */
const TOUCH_SEL = '[data-step], [data-fnudge], [data-reset], [data-fix], .seg button, .mbtn, #f-feq-reset, #peq-flat';
ui.locks ||= new Set(); ui.touched ||= new Set();
let lockT = 0;
/** Kort ruta: fliken är låst (låset blinkar). */
function lockNote(sh) {
  let n = sh.querySelector('#locknote');
  if (!n) { sh.insertAdjacentHTML('beforeend', '<div class="locknote" id="locknote" role="status">🔒 Låst – tryck på låset för att ändra</div>'); n = sh.querySelector('#locknote'); }
  sh.querySelector('#plock')?.classList.add('blink');
  clearTimeout(lockT); lockT = setTimeout(() => { n.remove(); sh.querySelector('#plock')?.classList.remove('blink'); }, 1800);
}
function panelLock() {
  const pan = root.querySelector('#spanel'), sh = root.querySelector('.sheet2');
  if (!pan || !sh) return;
  if (pan.classList.contains('fmode')) { ui.lastKey = ''; return; } // Assistent/Jämför/Album: inga reglage att skydda
  const key = panelKey();
  if (ui.lastKey && ui.lastKey !== key && ui.touched.has(ui.lastKey)) { ui.locks.add(ui.lastKey); ui.touched.delete(ui.lastKey); }
  ui.lastKey = key;
  const locked = ui.locks.has(key);
  pan.classList.toggle('locked', locked);
  (sh.querySelector('.bslot.l') || sh).insertAdjacentHTML('beforeend', `<button type="button" class="plock${locked ? ' on' : ''}" id="plock" aria-pressed="${locked}" aria-label="${locked ? 'Reglagen är låsta – tryck för att låsa upp' : 'Reglagen är upplåsta – tryck för att låsa'}">${locked ? '🔒' : '🔓'}</button>`);
  sh.querySelector('#plock').onclick = () => { const k = panelKey(); if (ui.locks.has(k)) ui.locks.delete(k); else ui.locks.add(k); ui.touched.delete(k); render(); };
  // Låst: stoppa alla värdeändringar innan vyns egna lyssnare får dem (CSS räcker inte för knappar och etiketter).
  const guard = (e) => {
    if (!pan.classList.contains('locked') || (e.type === 'keydown' && e.key === 'Tab')) return;
    const t = e.target.closest?.(CHANGE_SEL);
    if (!t || !pan.contains(t) || t.closest('.ptabs, .qtabs, .bandrow .chip, [data-info], #pmore')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.type === 'click') lockNote(sh);
  };
  if (pan.__guard) for (const t of ['click', 'dblclick', 'input', 'change', 'keydown']) pan.removeEventListener(t, pan.__guard, true);
  pan.__guard = guard;
  for (const t of ['click', 'dblclick', 'input', 'change', 'keydown']) pan.addEventListener(t, guard, true);
  pan.oninput = (e) => { if (!e.target.closest?.('.solo, [data-solo]')) ui.touched.add(panelKey()); };
  pan.onclick = (e) => { if (e.target.closest?.(TOUCH_SEL)) ui.touched.add(panelKey()); };
  pan.ondblclick = (e) => { if (e.target.closest?.('[data-dblreset]')) ui.touched.add(panelKey()); };
}

/**
 * Smal rubrik (telefonen): panelens rubrikrad slås ihop med flikraden – brytaren först, flikarna bredvid, S kvar, och
 * rubrikens övriga knappar (Preset ▾, Nollställ, ⓘ, text) i en ⋯-meny till höger. Bara flytt av färdiga, redan kopplade
 * knappar – ingen logik ändras. Rubriktexten finns kvar för skärmläsare (blocket visar ju var du är).
 */
function panelCompact() {
  if (!ui.slim) return;
  const pan = root.querySelector('#spanel');
  if (!pan || pan.classList.contains('fmode')) return;
  const ph = pan.querySelector(':scope > .phead');
  if (!ph || ph.classList.contains('pc')) return;
  const tabs0 = ph.nextElementSibling, hasTabs = tabs0?.classList.contains('bandrow') && !!tabs0.querySelector(':scope > .chip');
  if (!hasTabs && !ph.querySelector('label.tog')) return; // bara en rubrik (t.ex. Snabb i Live): lämnas som den är
  ph.classList.add('pc');
  const kids = [...ph.children], grow = kids.findIndex((k) => k.classList.contains('grow'));
  const keep = (k) => k.matches('label.tog, .solo, [data-solo]');
  const more = document.createElement('div');
  more.className = 'pmore'; more.hidden = true; more.setAttribute('role', 'menu');
  kids.forEach((k, i) => {
    if (k.tagName === 'B') { k.classList.add('sr'); return; }
    if (keep(k) || k.classList.contains('grow')) return;
    if (k.tagName === 'SMALL' && i < grow) { k.remove(); return; } // "före komp." m.m. – blocket säger redan det
    more.append(k);
  });
  if (hasTabs) {
    tabs0.classList.add('ptabs'); ph.querySelector('.grow')?.replaceWith(tabs0);
    // efter en omritning står flikraden i början – rulla fram den valda fliken (t.ex. Precis längst till höger)
    const sel = tabs0.querySelector(':scope > .chip.sel');
    const reveal = () => { if (!sel?.isConnected) return; const a = tabs0.getBoundingClientRect(), b = sel.getBoundingClientRect(); if (b.right > a.right) tabs0.scrollLeft += b.right - a.right + 12; else if (b.left < a.left) tabs0.scrollLeft -= a.left - b.left + 12; };
    reveal(); requestAnimationFrame(reveal);
  }
  if (more.children.length) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pmbtn'; b.id = 'pmore'; b.textContent = '⋯'; b.setAttribute('aria-label', 'Mer: preset, nollställ, info'); b.setAttribute('aria-expanded', 'false');
    b.onclick = (e) => { e.stopPropagation(); more.hidden = !more.hidden; b.setAttribute('aria-expanded', String(!more.hidden)); };
    more.addEventListener('click', (e) => { if (e.target.closest('button') && !e.target.closest('.solo')) { more.hidden = true; b.setAttribute('aria-expanded', 'false'); } });
    ph.append(b, more);
  }
}

/**
 * Panelen kan tillfälligt ta grafens plats när reglagen inte ryms: knappen på panelens överkant syns bara då
 * (eller när panelen redan är expanderad). Läget gäller tills man trycker igen eller byter vy.
 */
let expandObs = null;
/** Bottenarkets höjd: 'peek' (bara blockraden) | 'half' | 'full' (grafen gömd). */
function setSheet(d) { ui.sheet = d; ui.panelBig = d === 'full'; }
function panelExpand() {
  expandObs?.disconnect(); expandObs = null;
  const sp = root.querySelector('.split'), pan = sp?.querySelector('#spanel'), sh = sp?.querySelector('.sheet2');
  root.classList.toggle('xpand', ui.sheet === 'full'); // uppdraget: grafen och raderna under rubriken göms – bara A/B (Före/Efter) blir kvar
  root.classList.toggle('peek', ui.sheet === 'peek');
  if (!sp || !pan || !sh) { root.classList.remove('xpand', 'peek'); return; }
  sp.classList.toggle('xpand', ui.sheet === 'full');
  (sh.querySelector('.bslot.r') || sh).insertAdjacentHTML('beforeend', '<button type="button" class="sexp" id="sexp" hidden></button>');
  const btn = sh.querySelector('#sexp');
  btn.onclick = () => { setSheet(ui.sheet === 'full' ? 'half' : 'full'); render(); };
  let raf = 0;
  const update = () => {
    raf = 0;
    if (!btn.isConnected || !pan.isConnected) return;
    fitSheet(sp, sp.querySelector('#stop'), pan);
    const full = ui.sheet === 'full';
    const over = ui.sheet !== 'peek' && pan.scrollHeight > pan.clientHeight + 4;
    btn.hidden = !(full || over);
    btn.textContent = full ? '⤡' : '⤢';
    btn.setAttribute('aria-label', full ? 'Visa grafen igen' : 'Visa hela panelen');
    btn.setAttribute('aria-pressed', String(full));
  };
  const later = () => { if (!raf) raf = requestAnimationFrame(update); };
  update();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(later) : null;
  ro?.observe(pan); ro?.observe(sp);
  const mo = new MutationObserver(later);
  mo.observe(pan, { childList: true, subtree: true });
  expandObs = { disconnect: () => { ro?.disconnect(); mo.disconnect(); } };
  sheetDrag(sp, sh);
}

/**
 * Handtaget överst i arket: dra uppåt/nedåt (grafen växer eller krymper under fingret) och släpp – arket hakar i
 * närmaste höjd (nere, halv, uppdraget). Ett tryck växlar halv ⇄ uppdraget (och nere → halv).
 */
const MINGRAPH = 120;
/** Håller panelen hel: grafen krymper (aldrig under MINGRAPH eller sin egen minhöjd) tills panelen ryms. Egen höjd (ui.graphFrac) går före. */
function fitSheet(sp, stop, pan) {
  if (ui.sheet !== 'half' || root.classList.contains('sheetdrag') || !stop) return;
  const H = sp.getBoundingClientRect().height;
  if (ui.graphFrac != null) { stop.style.flex = `0 0 ${Math.round(ui.graphFrac * H)}px`; return; }
  const over = pan.scrollHeight - pan.clientHeight;
  if (over > 4) {
    const h = stop.getBoundingClientRect().height, t = Math.max(MINGRAPH, h - over);
    if (t < h - 1) stop.style.flex = `0 0 ${Math.floor(t)}px`;
  }
}

function sheetDrag(sp, sh) {
  const grab = sh.querySelector('#grab'), stop = sp.querySelector('#stop');
  if (!grab || !stop) return;
  let id = null, y0 = 0, g0 = 0, moved = false, g = 0;
  const H = () => sp.getBoundingClientRect().height;
  let held = null, long = false;
  grab.onpointerdown = (e) => {
    id = e.pointerId; try { grab.setPointerCapture(id); } catch { /* */ } y0 = e.clientY; g0 = stop.getBoundingClientRect().height; moved = false; long = false;
    // långtryck (utan att dra) på handtaget: tillbaka till automatisk grafhöjd
    held = setTimeout(() => { if (id !== null && !moved) { long = true; ui.graphFrac = null; save('sheetFrac', null); setSheet('half'); render(); } }, 600);
  };
  grab.onpointermove = (e) => {
    if (id === null) return;
    const dy = e.clientY - y0;
    if (!moved && Math.abs(dy) < 6) return;
    if (!moved) { moved = true; root.classList.add('sheetdrag'); }
    g = Math.max(0, Math.min(H() - 96, g0 + dy));
    stop.style.flex = `0 0 ${g}px`;
  };
  const end = (e, cancel = false) => {
    if (id === null) return;
    try { grab.releasePointerCapture(id); } catch { /* */ }
    id = null;
    clearTimeout(held);
    if (long) return;
    if (!moved) { if (!cancel) { setSheet(ui.sheet === 'peek' ? 'half' : ui.sheet === 'full' ? 'half' : 'full'); render(); } return; }
    const r = g / Math.max(1, H());
    root.classList.remove('sheetdrag'); stop.style.flex = '';
    if (r > 0.62) setSheet('peek'); else if (r < 0.13) setSheet('full');
    else { setSheet('half'); ui.graphFrac = Math.round(r * 1000) / 1000; save('sheetFrac', ui.graphFrac); } // egen höjd: grafen behåller den du släppte på
    render();
  };
  grab.onpointerup = (e) => end(e);
  grab.onpointercancel = (e) => end(e, true);
}

/** Ritar om en del utan att röra resten (reglage som dras, spelaren). */
function renderPart(part) {
  if (part === 'status') {
    refreshStatus(root);
    renderSettings();
    if (ui.view === 'mer') {
      const dbg = root.querySelector('#debug');
      if (dbg) { const o = dbg.open; dbg.outerHTML = debugCard(); root.querySelector('#debug').open = o; bindDebug(root); }
    }
    if (ui.view === 'analys') {
      const an = root.querySelector('#anArea');
      const running = !!ui.status?.analysis?.running;
      if (an && !!an.querySelector('#an-stop') !== running) render();
    }
  }
  if (part === 'confirm' && ui.view === 'live') renderViz(root);
  if (part === 'viz' && ui.view === 'live') renderViz(root);
  if (part === 'spectrum' && ui.view === 'analys') renderSpectrum(root);
  if (part === 'spectrum' && ui.view === 'live') renderScreen(root);
  if (ui.view === 'fil' && part.startsWith('file')) renderFilePart(root, part);
}

app.render = render;
app.goView = goView;
app.renderPart = renderPart;

// Tryck utanför menyn stänger den
document.addEventListener('click', (e) => {
  const vm = document.getElementById('vmenu');
  if (vm && !vm.hidden && !e.target.closest('#vmenu')) { vm.hidden = true; document.getElementById('menu')?.setAttribute('aria-expanded', 'false'); }
  const pm = document.querySelector('#spanel .pmore');
  if (pm && !pm.hidden && !e.target.closest('.pmore, #pmore')) { pm.hidden = true; document.getElementById('pmore')?.setAttribute('aria-expanded', 'false'); }
}, true);

// Klick på ⓘ (förklaring av ett reglage/sektion) och på vyns hjälp
document.addEventListener('click', (e) => {
  const i = e.target.closest('[data-info]');
  if (i) {
    e.preventDefault(); e.stopPropagation();
    const pm = i.closest('.pmore'); if (pm) { pm.hidden = true; document.getElementById('pmore')?.setAttribute('aria-expanded', 'false'); } // ⓘ i panelens ⋯-meny stänger menyn
    showInfo(i.dataset.info); return;
  }
  const h = e.target.closest('[data-help]');
  if (h) { const vm = document.getElementById('vmenu'); if (vm) vm.hidden = true; const t = HELP[h.dataset.help] || HELP.live; sheet(`<div class="help-body"><h2>${esc(t.title)}</h2>${t.html}</div>`, { cls: 'helpsheet' }); }
}, true);

async function checkForUpdate() {
  const r = await updater.check();
  if (r.kind === 'apk' && ui.update?.kind !== 'apk') { ui.update = r; render(); }
}

async function init() {
  await loadRefs();
  ui.graphFrac = await load('sheetFrac', null);
  ui.slim = await load('slim', LiveDsp && !isSim ? true : new URLSearchParams(location.search).has('slim')); // telefonen börjar med smal rubrik; simulatorn (testerna) med alla knappar
  ui.version = await updater.versionText();
  if (!LiveDsp) { ui.view = 'fil'; render(); return; }
  await initLive();
  ui.status = await LiveDsp.getStatus();
  await LiveDsp.addListener('status', (x) => {
    const prev = ui.status?.output?.key, prevNote = ui.status?.correction?.note;
    ui.status = x;
    syncHpFromStatus(prevNote); // automatisk hörlurskorrigering: motorn kan ha slagit på/av eller bytt hörlurar
    // Ny ljudutgång med sparad profil: motorn har redan bytt – visa samma inställning i appen
    if (syncProfileFromStatus(prev)) { render(); return; }
    if (!ui.busy) renderPart('status');
  });
  await LiveDsp.addListener('spectrum', (x) => { ui.spectrum = x; if (x.peak != null && x.peak > -0.5) ui.clipAt = Date.now(); renderPart('spectrum'); });
  changed({ now: true, user: false }); // motorn får alltid samma inställning som skärmen visar
  const q = new URLSearchParams(location.search);
  if (isSim && q.get('update') === 'apk') ui.update = { kind: 'apk' };
  if (isSim && q.get('view')) ui.view = q.get('view');
  await refreshPerms();
  render();
  updater.markBooted();
  checkForUpdate();
  document.addEventListener('visibilitychange', async () => {
    setMonitor((ui.view === 'analys' || wantsSpectrum()) && !document.hidden);
    if (document.hidden) return;
    ui.status = await LiveDsp.getStatus();
    await refreshPerms();
    if (ui.view === 'mer') render(); else renderPart('status');
    checkForUpdate();
  });
  onSpectrumWanted((on) => setMonitor(on && !document.hidden));
  if (ui.view === 'analys' || wantsSpectrum()) setMonitor(true);
}

init();
