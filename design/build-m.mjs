import { writeFileSync } from 'node:fs';
const head = `<div class="sb"><span>00:31</span><span>●●● 39</span></div>`;
const back = (extra = '') => `<div class="hd"><b>Fil</b><span class="ic">🎧</span><span class="ic">🎚️</span><span class="ic">⋯</span></div>
<div class="sub"><span class="song">🎵 <b>Lying Side by Side</b> ✓ ▾</span><span class="abm"><i>A</i><i class="on">B</i></span></div>${extra}
<div class="wave">${'<i></i>'.repeat(46)}</div><div class="tp"><span class="play">▶</span><span class="rn">Rendera</span></div>
<div class="blocks"><span class="on">✦<br>Snabb</span><span>↘<br>In</span><span>≋<br>EQ 1</span><span>◐<br>Kompr.</span><span>≋<br>EQ 2</span><span>◈<br>Färg</span><span>▤<br>Limiter</span><span>↗<br>Ut</span></div>`;
const css = `
.sub{display:flex;gap:8px;padding:0 14px}.song{flex:1;padding:9px 12px;border-radius:16px;background:var(--card);border:1px solid var(--line);font-size:14px}.abm{display:flex;padding:3px;border-radius:16px;background:var(--card);border:1px solid var(--line)}.abm i{font-style:normal;padding:6px 12px;border-radius:12px;color:var(--dim)}.abm .on{background:#1d4741;color:#dffdf6}
.wave{margin:10px 14px 0;height:70px;border-radius:14px;background:rgba(63,211,176,.12);display:flex;align-items:center;gap:3px;padding:0 10px}.wave i{flex:1;height:55%;background:var(--ac);border-radius:2px;opacity:.8}
.tp{display:flex;gap:10px;margin:10px 14px;align-items:center}.play{width:40px;height:40px;border-radius:50%;background:#e9eef0;color:#111;display:grid;place-items:center}.rn{margin-left:auto;padding:9px 18px;border-radius:20px;border:1px solid var(--line)}
.blocks{display:grid;grid-template-columns:repeat(8,1fr);margin:6px 14px;padding:4px;border-radius:18px;background:var(--card);border:1px solid var(--line);font-size:10px;text-align:center;color:var(--dim)}.blocks .on{color:var(--ac)}
.dim{position:absolute;inset:0;background:rgba(0,0,0,.55)}
.sheet{position:absolute;left:0;right:0;bottom:0;border-radius:26px 26px 0 0;background:#141b1e;border:1px solid var(--line);padding:10px 16px 18px}
.grab{width:44px;height:4px;border-radius:2px;background:#3a474b;margin:0 auto 10px}
.tabs{display:flex;gap:6px;margin-bottom:12px}.tabs span{flex:1;text-align:center;padding:8px 0;border-radius:12px;font-size:12px;border:1px solid var(--line);color:var(--dim)}.tabs .on{background:#1d4741;color:#dffdf6;border-color:#2c6e64}
.it{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:14px;background:var(--card);border:1px solid var(--line);margin-bottom:7px;font-size:14px}.it small{color:var(--dim);margin-left:auto}.it.sel{border-color:var(--ac);background:#123a33}
.tg{width:38px;height:22px;border-radius:11px;background:var(--ac);margin-left:auto;position:relative}.tg::after{content:'';position:absolute;right:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#062b24}.tg.off{background:#33423f}.tg.off::after{right:auto;left:3px}
h4{margin:10px 0 6px;font-size:11px;letter-spacing:.08em;color:var(--dim);font-weight:600}
.cap{position:absolute;top:34px;left:0;right:0;text-align:center;font-size:11px;color:#9fe;opacity:.0}
.chips{display:flex;gap:6px;padding:0 14px;margin-top:8px;flex-wrap:nowrap}.chip{flex:1;padding:7px 4px;border-radius:14px;border:1px solid var(--line);background:var(--card);font-size:11px;text-align:center;white-space:nowrap;overflow:hidden}.chip b{display:block;font-size:12px;color:var(--ac)}
.search{padding:10px 14px;border-radius:14px;background:var(--card);border:1px solid var(--line);color:var(--dim);margin-bottom:8px}
.pills{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}.pills span{padding:7px 12px;border-radius:16px;border:1px solid var(--line);font-size:13px}.pills .sel{border-color:var(--ac);background:#123a33}
.note{position:absolute;top:8px;left:0;right:0;text-align:center}
`;
const page = (t, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${t}</title><link rel="stylesheet" href="l-base.css"><style>${css}</style></head><body><div class="phone">${head}${body}</div></body></html>`;

const m1 = page('Förslag 1', `${back()}<div class="dim"></div><div class="sheet" style="top:96px">
<div class="grab"></div>
<div class="tabs"><span class="on">🎛 Preset</span><span>🎵 Låt</span><span>🎧 Hörlurar</span><span>⚡ Motor</span><span>⚙</span></div>
<div class="it sel">⭐ Polering B – Lite tät (−10 LUFS)<small>vald ✓</small></div>
<div class="it">🎛 Polering A – Bara fel (−14 LUFS)</div>
<div class="it">🥁 Kick 2</div><div class="it">🎤 Ballad – rösten fram</div><div class="it">＋ Tät 3 – Mer helhet</div>
<h4>SNABBVAL</h4><div class="pills"><span>Ingen preset</span><span>↺ Återställ</span><span>✨ Auto</span></div>
</div>`);

const m2 = page('Förslag 2', `<div class="hd"><b>Fil</b><span class="ic on" style="background:#13302b">🎧</span><span class="ic" style="background:#13302b">🎚️</span><span class="ic">⚙</span></div>
<div class="sub"><span class="song">🎵 <b>Lying Side by Side</b> ✓ ▾</span><span class="abm"><i>A</i><i class="on">B</i></span></div>
<div class="chips"><span class="chip">🎛 Preset<b>Polering B</b></span><span class="chip">🎧 Hörlurar<b>JBL Tour Pro 3</b></span><span class="chip">📎 Referens<b>Teddy</b></span><span class="chip">⚡ Motor<b>På</b></span></div>
<div class="wave">${'<i></i>'.repeat(46)}</div><div class="tp"><span class="play">▶</span><span class="rn">Rendera</span></div>
<div class="blocks"><span class="on">✦<br>Snabb</span><span>↘<br>In</span><span>≋<br>EQ 1</span><span>◐<br>Kompr.</span><span>≋<br>EQ 2</span><span>◈<br>Färg</span><span>▤<br>Limiter</span><span>↗<br>Ut</span></div>
<div class="dim" style="top:300px"></div><div class="sheet" style="top:330px"><div class="grab"></div><div style="font-size:12px;color:var(--dim);margin-bottom:8px">Tryck på 🎛 Preset ovan →</div>
<div class="it sel">⭐ Polering B – Lite tät (−10 LUFS)<small>✓</small></div><div class="it">🎛 Polering A – Bara fel</div><div class="it">🥁 Kick 2</div><div class="it">🎤 Ballad – rösten fram</div></div>`);

const m3 = page('Förslag 3', `${back()}<div class="dim"></div><div class="sheet" style="top:70px">
<div class="grab"></div><div class="search">🔍 Sök preset, hörlurar, inställning…</div>
<h4>NU</h4><div class="it">🎛 Preset<small>Polering B ▸</small></div><div class="it">🎧 Hörlurar<small>JBL Tour Pro 3 ▸</small></div><div class="it">⚡ Motor<span class="tg"></span></div><div class="it">🎚️ Masterlab<span class="tg"></span></div>
<h4>SENASTE PRESETS</h4><div class="pills"><span class="sel">Polering B</span><span>Polering A</span><span>Kick 2</span><span>Tät 3</span></div>
<h4>MER</h4><div class="it">🎵 Byt låt / Exportera<small>▸</small></div><div class="it">⚙ Inställningar, hjälp, guide<small>▸</small></div></div>`);

for (const [n, h] of [['m1-ett-ark', m1], ['m2-chips', m2], ['m3-sok', m3]]) writeFileSync(`${n}.html`, h);
