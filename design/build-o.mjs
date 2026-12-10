import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync('build-n.mjs', 'utf8');
// återanvänd delar från n-förslagen
const take = (name) => src.match(new RegExp(`const ${name} = [\\s\\S]*?;\\n`))[0];
const ctx = {};
new Function('ctx', [take('fad'), take('blocks'), take('panel'), take('graph'), take('css')].join('') + 'Object.assign(ctx,{fad,blocks,panel,graph,css});')(ctx);
const { blocks, panel, graph, css } = ctx;
const css2 = css + `
body{display:flex;gap:28px;padding:18px;background:#05080a}.cap{font-size:13px;color:#cfe;margin:0 0 8px;max-width:390px}.cap b{color:#5fe3b5}
.phone{width:390px}.ab2{display:flex;padding:2px;border-radius:15px;background:var(--card);border:1px solid var(--line);flex:none}.ab2 i{font-style:normal;padding:6px 11px;border-radius:13px;color:var(--dim);font-size:13px;font-weight:600}.ab2 .on{background:#1d4741;color:#dffdf6}
.ic2{width:36px;height:36px;border:1px solid var(--line);border-radius:50%;display:grid;place-items:center;font-size:15px;flex:none}.ic2.on{border-color:#2c6e64;background:#13302b}
.song2{flex:1;min-width:0;padding:8px 12px;border-radius:18px;background:var(--card);border:1px solid var(--line);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.song2 small{display:block;font-size:10.5px;color:var(--dim);margin-top:1px}.dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#e0524a;margin-right:4px}.dot.g{background:#3fd3a0}
.wide{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 12px;margin-top:6px}.wch{display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:14px;border:1px solid var(--line);background:var(--card);font-size:11px;color:var(--dim);min-width:0}.wch b{display:block;font-size:12.5px;color:var(--ac);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wch div{min-width:0;flex:1}.wch.g{border-color:#3fd3a0}.wch.r{border-color:#e0524a;background:rgba(224,82,74,.12)}.wch.r b{color:#ff7a72}
.pp{padding:4px 9px;border-radius:12px;border:1px solid var(--line);font-size:11px;white-space:nowrap}.pp.r{border-color:#e0524a;color:#ff8a82;background:rgba(224,82,74,.12)}.pp.g{border-color:#3fd3a0;color:#7ff0c8}
.dim{position:absolute;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(2px)}
.msh{position:absolute;left:0;right:0;bottom:0;top:var(--mtop,92px);border-radius:24px 24px 0 0;background:#141c1f;border:1px solid var(--line);padding:10px 14px;overflow:hidden}
.msh h4{margin:10px 2px 5px;font-size:10.5px;letter-spacing:.12em;color:var(--dim);font-weight:600}
.msh .now{display:flex;gap:6px}.msh .now div{flex:1;padding:8px 10px;border-radius:14px;border:1px solid var(--line);background:var(--card);font-size:11px;color:var(--dim)}.msh .now b{display:block;font-size:13px;color:var(--ac)}.msh .now .r{border-color:#e0524a}.msh .now .r b{color:#ff7a72}
.byt{padding:10px 14px;border-radius:16px;border:1px solid #2c6e64;background:#163430;font-weight:600;font-size:14px}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.tiles span{padding:7px 2px;border-radius:13px;border:1px solid var(--line);background:var(--card);text-align:center;font-size:10.5px;color:#dfe8ea;line-height:1.3}.tiles span i{display:block;font-style:normal;font-size:16px}.tiles .ac{color:#5fe3b5;border-color:#2c6e64}
.views{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:3px;border-radius:14px;background:var(--card);border:1px solid var(--line)}.views span{text-align:center;padding:6px 0;border-radius:11px;font-size:12px;color:var(--dim)}.views .on{background:#1d4741;color:#dffdf6}
.foot{display:flex;justify-content:space-between;margin-top:10px;font-size:12px;color:var(--dim)}.foot .red{color:#ff8a82}
.arrow{position:absolute;font-size:11px;color:#ffd166;background:rgba(0,0,0,.7);padding:2px 6px;border-radius:8px}`;
const hdr = (songInner, extra = '') => `<div class="row" style="margin-top:6px"><span class="song2">🎵 ${songInner}</span><span class="ic2 on">🎧</span><span class="ic2">🎚️</span><span class="ab2"><i>A</i><i class="on">B</i></span>${extra}</div>`;
const sheet = (top, nowFirst) => `<div class="dim"></div><div class="msh" style="--mtop:${top}px"><div class="grab"></div>
${nowFirst ? `<h4>NU</h4><div class="now"><div>🎛 Preset<b>Same Old Thread ▸</b></div><div class="r">📎 Referens · Teddy<b>! 2 avviker ▸</b></div></div>` : ''}
<h4 style="margin-top:${nowFirst ? 12 : 4}px">LÅT · Same Old Thread klar</h4><div class="byt">⇄ Byt låt <span style="float:right;font-weight:400;font-size:12px;color:var(--dim)">på telefonen ✓</span></div>
<h4>GÖR</h4><div class="tiles"><span class="ac"><i>⭳</i>Exportera</span><span><i>🎛</i>Huvud&shy;preset</span><span><i>✦</i>Auto</span><span><i>↶</i>Ångra</span></div>
<h4>MASTRA</h4><div class="tiles"><span><i>🪄</i>Assistent</span><span><i>⚖</i>Jämför</span><span><i>💿</i>Album</span><span><i>↺</i>Börja om</span></div>
<h4>INSTÄLLNING</h4><div class="tiles"><span><i>⭱</i>Importera</span><span><i>⭳</i>Spara</span><span><i>↺</i>Återställ ändr.</span><span><i>📎</i>Referenser</span></div>
<h4>GÅ TILL</h4><div class="views"><span>◉ Live</span><span>▤ Analys</span><span class="on">♫ Fil</span><span>⋯ Mer</span></div>
<div class="foot"><span>⚙ Inställningar</span><span>ⓘ Hjälp</span><span class="red">Glöm låten</span></div></div>`;
const phone = (top, body) => `<div class="phone" style="height:890px;--top:${top}px"><div class="sbar"><span>00:09</span><span>●●● 82</span></div>${body}</div>`;
const card = (h, extra = '') => `<div class="card">${graph(h)}<div class="tp"><span class="pl2">▶</span><span>0:00 / 3:32</span>${extra}<span class="rn">Rendera</span></div></div>`;
const sh = `<div class="sheet"><div class="grab"></div><span class="plk">🔓</span>${blocks}${panel()}</div>`;
const page = (t, cap1, cap2, a, b) => `<!doctype html><html><head><meta charset="utf-8"><title>${t}</title><link rel="stylesheet" href="l-base.css"><style>${css2}</style></head><body><div><p class="cap">${cap1}</p>${a}</div><div><p class="cap">${cap2}</p>${b}</div></body></html>`;

// O1: två breda chips (Preset, Referens) på egen rad
const o1main = hdr('Same Old Thread klar ▾') + `<div class="wide"><span class="wch g">🎛<div>Preset<b>Same Old Thread</b></div>▸</span><span class="wch r">📎<div>Referens · Teddy<b>! 2 avviker</b></div>▸</span></div>` + card(78) + sh;
const o1 = page('O1', '<b>1 · Två breda knappar.</b> ⋯ blir A/B. Preset och Referens får en rad med plats för hela namnet.', 'Låtmenyn (▾) = allt som låg i ⋯ och i låtarket, på ett ställe.', phone(252, o1main), phone(252, o1main + sheet(70, false)));
// O2: Preset och Referens i spelarraden – ingen extra rad
const o2main = hdr('Same Old Thread klar ▾') + card(96, `<span class="pp g">🎛 Same Old…</span><span class="pp r">📎 ! 2</span>`) + sh.replace('class="sheet"', 'class="sheet"');
const o2 = page('O2', '<b>2 · I spelarraden.</b> Preset och Referens som små knappar bredvid Rendera. Ingen extra rad → mer plats åt grafen/panelen.', 'Samma låtmeny.', phone(222, o2main), phone(222, o2main + sheet(70, false)));
// O3: allt i låtknappen – andra raden visar preset + referensprick
const o3main = hdr('Same Old Thread klar ▾<small>🎛 Same Old Thread · <span class="dot"></span>Teddy: 2 avviker</small>') + card(84) + sh;
const o3 = page('O3', '<b>3 · Allt i låtknappen.</b> Under låtnamnet står preset och referens (röd/grön prick). Tryck → menyn.', 'Menyn börjar med NU: Preset och Referens (tryck för att byta). Sedan resten.', phone(236, o3main), phone(236, o3main + sheet(70, true)));
for (const [n, h] of [['o1-tva-knappar', o1], ['o2-i-spelaren', o2], ['o3-i-latknappen', o3]]) writeFileSync(`${n}.html`, h);
