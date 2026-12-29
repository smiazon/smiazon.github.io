// ============================================================================
//  The next thing to do, said once (2026-12-29, the owner: "a sorta notification sound with a small text saying something about the tutorial or to do like in
//  gta, make it a sorta soft hand crafted sound ... make it sound diy. but sharp and short", "a bold deep orange color", "a circle highlighting what its
//  talking about"). A few bold orange words up in the left corner, a pen's ring beside them, and the same ring round the thing itself (rings.js). Done: a
//  stroke through them, and they go. One at a time.
//  todo(id, text, o): text may hold [F]-like caps by action (capOf); o.at: () => [x, y, z] in the world, o.r its size; o.ms: gone by itself after that.
// ============================================================================
import { S } from './core.js';
import { capOf } from './controls.js';
import { AU, recPlay } from './audio.js';
import { put } from './rings.js';

const css = document.createElement('style'); css.textContent = `
#todo{position:fixed;left:var(--sa-l,22px);top:var(--sa-t,22px);z-index:33;pointer-events:none;display:flex;align-items:center;gap:11px;max-width:min(440px,calc(100vw - 44px));padding:11px 54px 11px 13px;color:#ef6a35;font:700 18px/1.28 var(--ek-sans,var(--mk-sans,sans-serif));letter-spacing:.002em;opacity:0;transform:translateX(-10px);transition:opacity .28s ease,transform .38s cubic-bezier(.2,.9,.3,1)}
#todo::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(17,12,12,.84),rgba(17,12,12,.7) 62%,rgba(17,12,12,0));border-radius:4px 0 0 5px}
#todo.on{opacity:1;transform:none}
#todo svg{flex:none;width:21px;height:21px;overflow:visible}#todo svg path{fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1}
#todo.on svg path{stroke-dashoffset:0;transition:stroke-dashoffset .42s ease .06s}
#todo span{position:relative}#todo span i{position:absolute;left:-4px;right:-4px;top:54%;height:2.6px;background:currentColor;border-radius:2px;transform:rotate(-.7deg) scaleX(0);transform-origin:0 50%;font-size:0}
#todo.done span i{transform:rotate(-.7deg) scaleX(1);transition:transform .26s ease}
#todo kbd{display:inline-block;min-width:1.5em;box-sizing:border-box;padding:0 .4em;margin:0 .12em;border:1.6px solid currentColor;border-radius:4px 5px 4px 6px;font:700 .84em/1.5 var(--ek-sans,sans-serif);text-align:center;vertical-align:.06em}
body:is(.tvfull,.respect,.incredits,.pausemenu,.menuon,.nohud,.storyend,.homecine,.discovering,.dfilm,.bagon,.noteon) #todo,body:has(#map.open,#metro.open,#wallmap.on,#scopeview.on,#viewfinder.on,#coverflow.on) #todo{visibility:hidden}
html.hicon #todo{color:#fff}html.hicon #todo::before{background:#000}
html.touch #todo{font-size:16px;max-width:min(360px,calc(100vw - 200px))}
@media (prefers-reduced-motion:reduce){#todo,#todo *{transition:none!important}}
`; document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'todo'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el);
const TD = { id: '', at: null, r: 0.3, t: 0, tm: 0, say: 0 };
const words = s => s.replace(/\[(\w+)\]/g, (_, k) => `<kbd>${/^[A-Z]$/.test(k) ? k : capOf(k) || k}</kbd>`);
export function todo(id, text, o = {}) { clearTimeout(TD.tm); clearTimeout(TD.say); const go = () => { TD.id = id; TD.at = o.at || null; TD.r = o.r || 0.3; TD.text = text; TD.t = performance.now(); el.classList.remove('done', 'on'); el.innerHTML = `<svg viewBox="0 0 24 24"><path pathLength="1" d="M15.6 3.6C9 1.4 2.9 5.4 2.8 12c0 6.4 5.300 9.700 10.300 9.200 5.200-.5 8.800-4.700 8.100-10C20.600 6.200 16.700 2.900 11.900 3.300"/></svg><span>${words(text)}<i></i></span>`; void el.offsetWidth; el.classList.add('on'); if (!o.quiet) knock(); if (o.ms) TD.tm = setTimeout(() => clear(id), o.ms); };
  if (TD.id && TD.id !== id && el.classList.contains('on') && !el.classList.contains('done')) { el.classList.remove('on'); TD.id = id; TD.at = null; TD.say = setTimeout(go, 300); } else go(); }
/* done: struck through, a soft tick, gone */
export function done(id) { if (!TD.id || id && TD.id !== id) return false; clearTimeout(TD.tm); clearTimeout(TD.say); const k = TD.id; TD.at = null; if (!el.classList.contains('on')) { TD.id = ''; return true; } el.classList.add('done'); tick(); TD.tm = setTimeout(() => clear(k), 620); return true; }
export function clear(id) { if (id && TD.id !== id) return; clearTimeout(TD.tm); clearTimeout(TD.say); TD.id = ''; TD.at = null; el.classList.remove('on'); }
export const todoNow = () => TD.id;
/* once a frame: the ring round what it talks about */
export function todoTick() { S.ringHere = !!(TD.id && TD.at); if (!TD.id || !TD.at || S.cine || S.tvFocus || S.homeUI || S.menuOpen) return; const p = TD.at(); if (p) put('todo', p[0], p[1], p[2], TD.r, 1); }

/* the sound: a knuckle on a wooden box, and two tines of a thumb piano after it. A third of a second */
function out() { const c = AU.ctx; return c && AU.on && AU.sfx && c.state === 'running' ? c : null; }
function tine(c, t, f, v, d) { for (const [k, a, l] of [[1, 1, d], [2.002, 0.16, d * 0.6], [5.41, 0.22, 0.05], [8.9, 0.07, 0.028]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * k * 1.006, t); o.frequency.exponentialRampToValueAtTime(f * k, t + 0.03); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * a, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + l); o.connect(g); g.connect(AU.sfx); o.start(t); o.stop(t + l + 0.02); } }
function wood(c, t, v, f = 330) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.018); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); o.connect(g); g.connect(AU.sfx); o.start(t); o.stop(t + 0.08);
  if (AU.noise) { const s = c.createBufferSource(), b = c.createBiquadFilter(), n = c.createGain(); s.buffer = AU.noise; b.type = 'bandpass'; b.frequency.value = f * 6; b.Q.value = 1.3; n.gain.setValueAtTime(v * 1.1, t); n.gain.exponentialRampToValueAtTime(0.0001, t + 0.022); s.connect(b); b.connect(n); n.connect(AU.sfx); s.start(t, Math.random()); s.stop(t + 0.04); } }
export function knock() { const c = out(); if (!c) return; const t = c.currentTime + 0.01; wood(c, t, 0.17); tine(c, t + 0.05, 783.99, 0.085, 0.24); tine(c, t + 0.135, 1174.66, 0.07, 0.3); }
function tick() { const c = out(); if (!c) return; const t = c.currentTime + 0.005; wood(c, t, 0.07, 520); tine(c, t + 0.03, 1174.66, 0.035, 0.16); }
try { window.__mikoTodo = { todo, done, clear, TD, knock }; } catch (e) {}
