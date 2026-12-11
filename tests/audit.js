// Layoutgranskning (samma som i layout-granskning.spec.js): klippt text, utanför skärmen, överlapp.
export const AUDIT = () => {
  const out = [];
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const txt = (e) => (e.innerText || e.getAttribute('aria-label') || e.tagName).replace(/\s+/g, ' ').slice(0, 40);
  document.querySelectorAll('#app *').forEach((e) => {
    if (!vis(e) || e.closest('svg') || e.closest('dialog') || e.matches('.trunc, .sr, .songsub')) return; // .sr = bara för skärmläsare, .songsub = medvetet kortad statusrad (hela i menyn) // .trunc = medvetet kortat användarnamn (filnamn), hela finns i title
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    // text som klipps (ellipsis eller dold överrullning)
    if (e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && ['ellipsis', 'clip'].includes(cs.textOverflow) || (cs.overflow === 'hidden' && e.scrollWidth > e.clientWidth + 1 && e.textContent.trim() && !e.matches('.stop,.scrbox,.spwrap,.grt,.lvt,.tr,.vtrack,.vrow'))) out.push(`KLIPPT: ${e.tagName}.${e.className} "${txt(e)}" (${e.scrollWidth}>${e.clientWidth})`);
    // utanför skärmen
    if ((r.right > innerWidth + 1 || r.left < -1) && !e.closest('.ptabs, .feqbands')) out.push(`UTANFÖR: ${e.tagName}.${e.className} "${txt(e)}"`);
  });
  const clipRect = (e) => {
    const r = e.getBoundingClientRect(); let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll|hidden)/.test(cs.overflow + cs.overflowX + cs.overflowY)) { const q = p.getBoundingClientRect(); x0 = Math.max(x0, q.left); y0 = Math.max(y0, q.top); x1 = Math.min(x1, q.right); y1 = Math.min(y1, q.bottom); }
    }
    return { x0, y0, x1, y1 };
  };
  // överlapp mellan knappar/etiketter på samma rad
  const items = [...document.querySelectorAll('#app button, #app .blk b, #app .blk small, #app output, #app .vname, #app .phead > *')].filter(vis);
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (a.contains(b) || b.contains(a)) continue;
    // bara den synliga delen räknas: en rad som scrollats ut under panelens kant (under blockdockan) syns inte
    const ra = clipRect(a), rb = clipRect(b);
    const ox = Math.min(ra.x1, rb.x1) - Math.max(ra.x0, rb.x0), oy = Math.min(ra.y1, rb.y1) - Math.max(ra.y0, rb.y0);
    if (ox > 2 && oy > 2) out.push(`ÖVERLAPP: "${txt(a)}" × "${txt(b)}"`);
  }
  return out;
};
