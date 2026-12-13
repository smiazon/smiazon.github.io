// ============================================================================
//  Creative Stage on the phone (2026-12-13, the owner: "have the creative stage as a mobile app"). Mark's computer's arena concert
//  (js/pc/creativestage.js: the bowl, the rig, the crowd's wristbands) drawn upright for a phone: the arena fills the screen (its own
//  renderer pass, read back off a target so the town's frame is never touched: CS.rb, CS.asp), and its Show panel becomes a sheet:
//  Grid / Unifying / Grouping, the presets as chips, the colours as round swatches, the effects. Drag turns, the wheel or a pinch zooms,
//  Focus films it on its own (a tap shows the way out, a second leaves). Built when it opens, all freed when it closes.
// ============================================================================
import { addCSS, esc } from './phone.js';
import { STAGE_APP, NODE, KINDS, GRID, UNIFY, GROUP, FXI } from '../pc/creativestage.js';
addCSS('sp-stage', `
#smiphone .stg3{background:#05060a;color:#fff;--acc:#d8ff3a}
#smiphone .stg3 canvas.ar{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
#smiphone .stg3 .nav{background:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,0));box-shadow:none}#smiphone .stg3 .nav .l,#smiphone .stg3 .nav .r{color:#fff}
#smiphone .stg3 .sh{position:absolute;left:.5em;right:.5em;bottom:1.4em;border-radius:1.6em;padding:.8em 0 .7em;background:rgba(18,18,24,.55);backdrop-filter:blur(18px) saturate(1.5);-webkit-backdrop-filter:blur(18px) saturate(1.5);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.18);transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .3s}
#smiphone .stg3.fo .sh,#smiphone .stg3.fo .nav{opacity:0;pointer-events:none}#smiphone .stg3.fo .sh{transform:translateY(30%)}
#smiphone .stg3 .seg{margin:0 .8em;--acc:#d8ff3a}#smiphone .stg3 .seg button.on{color:#111}
#smiphone .stg3 .chips{display:flex;gap:.4em;overflow-x:auto;padding:.7em .8em .2em;scrollbar-width:none}#smiphone .stg3 .chips::-webkit-scrollbar{display:none}
#smiphone .stg3 .chips button{flex:none;border:0;border-radius:1em;padding:.4em .85em;font-size:.8em;background:rgba(255,255,255,.1);cursor:pointer;white-space:nowrap}#smiphone .stg3 .chips button.on{background:#d8ff3a;color:#111}
#smiphone .stg3 .cols{display:flex;justify-content:space-between;padding:.6em 1em .2em}
#smiphone .stg3 .cols button{width:1.6em;height:1.6em;border-radius:50%;border:0;padding:0;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),inset 0 .25em .3em rgba(255,255,255,.45)}#smiphone .stg3 .cols button.on{box-shadow:0 0 0 .14em #05060a,0 0 0 .28em #d8ff3a}
#smiphone .stg3 .fx{display:flex;gap:.4em;padding:.6em .8em 0}#smiphone .stg3 .fx button{flex:1;min-width:0;border:0;border-radius:1em;padding:.45em 0;font-size:.66em;white-space:nowrap;background:rgba(255,255,255,.1);cursor:pointer}#smiphone .stg3 .fx button:active{background:#d8ff3a;color:#111}
#smiphone .stg3 .ex{position:absolute;left:50%;bottom:2.4em;transform:translateX(-50%);font-size:.8em;padding:.4em 1em;border-radius:1em;background:rgba(0,0,0,.6);opacity:0;transition:opacity .3s;pointer-events:none}
#smiphone .stg3 .busy{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:300;opacity:.6}
`);
export function app(P, el) {
  el.classList.add('stg3'); const T = window.__mikoStage, CS = T && T.CS;
  if (!CS || CS.on) { const f = P.frame(el, 'Stage'); f.body.innerHTML = '<div class="busy">On the computer</div>'; return { dark: true, close() { } }; }
  el.innerHTML = `<canvas class="ar"></canvas><div class="nav"><button class="l" type="button">${P.glyph('back')}</button><h1>Stage</h1><button class="r" type="button">Focus</button></div>
    <div class="sh"><div class="seg">${KINDS.map((k, i) => `<button type="button" data-k="${i}">${esc(k)}</button>`).join('')}</div><div class="chips"></div>
    <div class="cols">${NODE.map(([h, n], i) => `<button type="button" data-c="${i}" title="${esc(n)}" style="background:${h}"></button>`).join('')}</div>
    <div class="fx">${FXI.map(([n], i) => `<button type="button" data-f="${i}">${esc(n)}</button>`).join('')}</div></div><div class="ex">Tap again</div>`;
  const cv = el.querySelector('canvas'), cx = cv.getContext('2d'), chips = el.querySelector('.chips');
  el.querySelector('.nav .l').addEventListener('click', () => P.back()); el.querySelector('.nav .r').addEventListener('click', () => focus(true));
  try { STAGE_APP.open(); } catch (e) { console.error('smiphone stage:', e); }
  CS.rb = true; CS.panel = null;
  function names() { return CS.tabK === 0 ? GRID : (CS.tabK === 1 ? UNIFY : GROUP).map(p => p[0]); }
  let ck = ''; function paint() { const k = CS.tabK + ':' + CS.kind + ':' + CS.pre.join(',') + ':' + CS.ca; if (k === ck) return; ck = k;
    el.querySelectorAll('.seg button').forEach((b, i) => b.classList.toggle('on', i === CS.tabK));
    const N = names(); if (chips.dataset.k !== String(CS.tabK)) { chips.dataset.k = CS.tabK; chips.innerHTML = ['Blackout', ...N].map((n, i) => `<button type="button" data-p="${i}">${esc(n)}</button>`).join(''); }
    chips.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === 0 ? CS.kind === 3 : CS.kind === CS.tabK && CS.pre[CS.tabK] === i - 1));
    el.querySelectorAll('.cols button').forEach((b, i) => b.classList.toggle('on', NODE[i][0] === CS.ca)); }
  el.querySelector('.sh').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; P.blip();
    if (b.dataset.k !== undefined) T.act('kind' + b.dataset.k); else if (b.dataset.p !== undefined) T.pickPre(+b.dataset.p); else if (b.dataset.c !== undefined) T.pickNode(+b.dataset.c); else if (b.dataset.f !== undefined) T.fireFx(+b.dataset.f); paint(); });
  // drag to turn, wheel or pinch to zoom
  const pts = new Map(); let pd = 0;
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); if (pts.size === 1) CS.drag = { x: e.clientX, y: e.clientY }; else { CS.drag = null; const [a, b] = [...pts.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) CS.dist = Math.max(14, Math.min(150, CS.dist * pd / Math.max(1, d))); pd = d; } else STAGE_APP.move(e.clientX, e.clientY); });
  const up = e => { pts.delete(e.pointerId); if (!pts.size) STAGE_APP.up(); pd = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => STAGE_APP.wheel(e.deltaY), { passive: true });
  function focus(on) { T.setFocus(on); el.classList.toggle('fo', on); }
  paint();
  return { dark: true,
    tick(dt) { if (!CS.on) return; const r = el.getBoundingClientRect(), W = el.offsetWidth, H = el.offsetHeight; if (!W) return; CS.asp = H / W; CS.panel = null;
      const tw = Math.min(480, Math.round(r.width * Math.min(2, devicePixelRatio || 1))); STAGE_APP.update(dt, tw / 790);
      if (!CS.focus && el.classList.contains('fo')) el.classList.remove('fo');
      const px = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * px)) { cv.width = Math.round(W * px); cv.height = Math.round(H * px); }
      if (CS.ok && CS.cv) { cx.imageSmoothingEnabled = true; if (CS.up) cx.drawImage(CS.cv, 0, 0, CS.RW, CS.RH, 0, 0, cv.width, cv.height); else { cx.save(); cx.translate(0, cv.height); cx.scale(1, -1); cx.drawImage(CS.cv, 0, 0, CS.RW, CS.RH, 0, 0, cv.width, cv.height); cx.restore(); } }
      el.querySelector('.ex').style.opacity = CS.focus && CS.exitT > 0 ? 1 : 0; paint(); },
    key(e) { const k = e.code; if (CS.focus) { if (k !== 'Escape' && k !== 'Backspace') { focus(false); return true; } return false; }
      if (k === 'ArrowRight' || k === 'ArrowLeft') { const i = NODE.findIndex(n => n[0] === CS.ca); T.pickNode(((i < 0 ? 0 : i) + (k === 'ArrowRight' ? 1 : NODE.length - 1)) % NODE.length); return true; }
      if (k === 'ArrowUp' || k === 'ArrowDown') { CS.dist = Math.max(14, Math.min(150, CS.dist * (k === 'ArrowUp' ? 0.93 : 1.07))); return true; }
      if ((k === 'KeyF' || k === 'Enter') && !e.repeat) { focus(true); return true; } if (k === 'Tab') { T.act('kind' + ((CS.tabK + 1) % 3)); return true; }
      if (/^Digit[1-5]$/.test(k)) { T.fireFx(+k[5] - 1); return true; } if (k === 'Space' && !e.repeat) { T.pickPre(((CS.kind === CS.tabK ? CS.pre[CS.tabK] + 1 : 0) % names().length) + 1); return true; } return false; },
    back() { if (CS.focus) { focus(false); return true; } return false; },
    close() { try { T.setFocus(false); STAGE_APP.close(); } catch (e) { } CS.rb = false; CS.asp = 0; if (CS.cv) { CS.cv.width = CS.cv.height = 1; CS.cv = null; CS.RW = CS.RH = 0; } cv.width = cv.height = 1; } };
}
