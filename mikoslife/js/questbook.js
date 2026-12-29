// ============================================================================
//  The sketchbook (2026-12-28): the drawings from the ends of the stories, a page each, kept. K opens it, A and D (or the edges of the
//  pages) leaf, K, C or Esc close it. Left: the drawing, alive. Right: its name, the line that was said, and "Again" to live it once more.
//  A page not drawn yet says who might know something, and "Show me" puts them on the map. One blue thread runs under all the pages:
//  it is the mitten, coming undone, and on the last page it is whole again.
//  Nothing runs while it is shut. open() is also on the Story page of the menu (js/story.js), for a phone or a pad.
// ============================================================================
import { S } from './core.js';
import { capOf, padOn } from './controls.js';
import { sfx } from './audio.js';
import { questById, npcById } from './questdata.js';
import { PAGES, DRAW, paint, stop as artStop } from './questart.js';
import { ink, WOOL, STRIPE, mitten } from './questpen.js';

const Q = () => window.__mikoQuests, $ = (s, e = el) => e.querySelector(s), esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const css = document.createElement('style'); css.textContent = `
#qbook{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(14,12,16,.5);opacity:0;transition:opacity .3s;--bw:min(960px,92vw,142vh);font-family:var(--ek-serif,Georgia,serif);color:#2a241c;cursor:default}
#qbook.on{opacity:1}
#qbook .bk{position:relative;width:var(--bw);aspect-ratio:1.62;transform:translateY(14px) rotate(-.5deg);transition:transform .45s cubic-bezier(.2,.8,.2,1)}#qbook.on .bk{transform:rotate(-.5deg)}
#qbook .cv{position:absolute;inset:-1.5% -1% -2.5%;background:#6b4a38;border-radius:10px 14px 12px 9px;filter:url(#mkink)}
#qbook .pg{position:absolute;top:0;bottom:0;width:50%;background:#f7f2e6;overflow:hidden}#qbook .pg.l{left:0;border-radius:6px 2px 2px 8px;box-shadow:inset -22px 0 30px -18px rgba(70,50,30,.32)}#qbook .pg.r{right:0;border-radius:2px 7px 6px 2px;box-shadow:inset 22px 0 30px -18px rgba(70,50,30,.32)}
#qbook canvas{position:absolute;left:0;top:0;width:100%;height:100%}
#qbook .tx{position:absolute;left:14%;right:11%;top:17%;bottom:24%;display:flex;flex-direction:column}
#qbook .tx .wh{font:500 calc(var(--bw)*.0135)/1 var(--ek-sans,sans-serif);letter-spacing:.02em;opacity:.62;min-height:1em}
#qbook .tx .ti{font-size:calc(var(--bw)*.041);line-height:1.06;margin-top:.35em}
#qbook .tx .ln{font-style:italic;font-size:calc(var(--bw)*.024);line-height:1.3;margin-top:1em;opacity:.86}
#qbook .tx .st{font-size:calc(var(--bw)*.0185);line-height:1.42;margin-top:.9em;opacity:.74}
#qbook button{all:unset;cursor:pointer;-webkit-tap-highlight-color:transparent}
#qbook .bt{margin-top:auto;align-self:flex-start;font-size:calc(var(--bw)*.022);padding:.3em 0;border-bottom:1.5px solid #2a241c}#qbook .bt:hover,#qbook .bt:focus-visible{color:#4f74a8;border-color:#4f74a8}html.touch #qbook .bt b{display:none}html.touch #qbook .ft{opacity:.85;z-index:3;align-items:flex-end}html.touch #qbook .ft .c{padding:16px 14px 10px 30px;margin:-16px -14px -10px 0;cursor:pointer}html.touch body.qbookon #tc *{visibility:hidden;pointer-events:none!important}
#qbook .bt b,#qbook .ft b{font:500 calc(var(--bw)*.0125)/1 var(--ek-sans,sans-serif);margin-right:.6em;opacity:.7}
#qbook .ar{position:absolute;top:0;bottom:16%;width:15%;z-index:2}#qbook .ar.a{left:0}#qbook .ar.d{right:0;width:9%}
#qbook .ft{position:absolute;left:14%;right:11%;bottom:3.6%;display:flex;justify-content:space-between;font-size:calc(var(--bw)*.0155);opacity:.6}
#qbook .bk.tn .pg.r{animation:qleaf .42s ease-out}#qbook .bk.tp .pg.l{animation:qleaf .42s ease-out}
@keyframes qleaf{0%{filter:brightness(.72);transform:scaleX(.12)}100%{filter:none;transform:none}}#qbook .pg.r{transform-origin:left}#qbook .pg.l{transform-origin:right}
html:root body.qbookon :is(#qtrack,#qthink,#qcall,#hudstack,#minimap,#street,#area,#mapzbtn,#invhot,#touch,#tipline,.mk-prompt,.mk-toast){opacity:0!important;pointer-events:none!important}
@media (max-height:480px){#qbook{--bw:min(92vw,146vh)}#qbook .tx .st{display:none}#qbook .tx .ln{font-size:calc(var(--bw)*.028)}#qbook .bt{font-size:calc(var(--bw)*.029)}#qbook .tx .wh,#qbook .ft{font-size:calc(var(--bw)*.021)}}
`; document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'qbook'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Sketchbook');
el.innerHTML = '<div class="bk"><div class="cv"></div><div class="pg l"><canvas width="960" height="1184"></canvas></div><div class="pg r"><canvas width="960" height="1184"></canvas><div class="tx"></div><div class="ft"><span class="n"></span><span class="c"></span></div></div><button class="ar a" aria-label="Page before"></button><button class="ar d" aria-label="Next page"></button></div>';
document.body.appendChild(el);
const B = { on: false, i: 0, t: 0, f: -1, raf: 0, last: 0, full: null };

/* the line said at the end of a story, by the ending it had */
function lineOf(q, end) { let out = ''; const go = L => { for (const s of L || []) { if ((s.t === 'end' || s.t === 'ending') && s.card && (!s.ending || s.ending === end || !out)) out = s.ending === end || !out ? s.card : out; go(s.then); go(s.else); } }; go(q && q.beats); return out; }
const done = id => !!Q().QS.done[id];
const NOTE = { q_home: 'The thread went back on the needles. She is knitting it again.' };
/* how much mitten is left on a page: what it was on that day */
const rowsAt = i => { const id = PAGES[i]; if (id === 'q_home') return done(id) ? 7 : Q().rowsLeft(); const a = Q().QS.art[id]; return a && a.n ? a.n : id === 'q_mitten' ? 7 : Q().rowsLeft(); };

function fill() { const id = PAGES[B.i], q = questById(id), d = done(id), n = q && npcById(q.npc), who = n ? n.name : q && q.who || '', tx = $('.tx'), end = Q().QS.done[id]; let h = '';
  if (d) h = `<div class="wh">${esc(who)}</div><div class="ti">${esc(DRAW[id].t)}</div><div class="ln">${esc(id === 'q_home' ? 'It was never cold.' : lineOf(q, end))}</div><div class="st">${esc(NOTE[id] || (n ? n.story : q && q.story) || '')}</div>` + (q && !Q().RUN() ? `<button class="bt" data-a="again"><b>${padOn() ? 'A' : capOf('use')}</b>Again</button>` : '');
  else { const first = !done('q_mitten') && id !== 'q_mitten', lead = first ? '' : id === 'q_home' ? (Q().homeNow() ? 'Everybody home. Then the last page.' : 'The rest of the city, then home. Then the last page.') : id === 'q_mitten' ? 'Go outside. Something blue is about.' : id === 'q_pose' && Q().given() < 3 ? 'Somebody on a square, later.' : q.lead || ''; h = `<div class="wh"></div><div class="ln">${esc(lead)}</div>` + (lead && q && q.start && (id !== 'q_pose' || Q().given() >= 3) ? `<button class="bt" data-a="show"><b>${padOn() ? 'A' : capOf('use')}</b>Show me</button>` : ''); }
  tx.innerHTML = h; $('.ft .n').textContent = `${B.i + 1} of ${PAGES.length}`; $('.ft .c').innerHTML = document.documentElement.classList.contains('touch') ? 'Close' : `<b>${padOn() ? 'B' : capOf('book')}</b>Close`; const b = $('.bt'); if (b) b.onclick = e => { e.stopPropagation(); act(b.dataset.a); }; B.t = 0; B.f = -1; draw(); }

/* the thread under both pages, and the mitten hanging off the end of it; the drawing over it */
function thread(p, x0, x1, y, ph) { const L = []; for (let i = 0; i <= 12; i++) { const u = i / 12, x = x0 + (x1 - x0) * u; L.push(x, y + Math.sin(x * 0.011 + ph) * 15 + Math.sin(x * 0.029 + ph * 2) * 5); } p.l(L, 4.2, { c: WOOL, j: 1 }); }
function draw() { const f = Math.floor(B.t * 8); if (f === B.f) return; B.f = f; const [a, b] = el.querySelectorAll('canvas'), id = PAGES[B.i], d = done(id), g = a.getContext('2d'), h = b.getContext('2d'), W = 960, H = 1184;
  g.clearRect(0, 0, W, H); h.clearRect(0, 0, W, H); const last = B.i === PAGES.length - 1, any = done('q_mitten');
  if (any) { ink(g, f, p => { thread(p, B.i ? -20 : 120, W + 20, 1006, B.i * 5.2); if (!B.i) { p.d(120, 1006, 7, WOOL); } }, false); ink(h, f, p => { const x1 = last ? 700 : W + 20; thread(p, -20, x1, 1006, B.i * 5.2 + W * 0.011); }, false); }
  if (d) { g.save(); g.translate(0, 150); const D = DRAW[id].dur, t = B.t < D + 1 ? B.t : D + (B.t % 40); paint(g, id, t, W, 730, { ...Q().drawO(id), halo: false, k: 0.95 }); g.restore(); }
  else { ink(g, f, p => p.at(W / 2, 560, 1, 0, q => { q.l([-210, -150, -210, -150, 210, -158, 210, -158, 206, 146, 206, 146, -212, 152, -212, 152, -210, -150], 2.4, { a: 0.22, j: 2 }); q.l([-34, -52, -8, -92, 38, -78, 40, -30, 6, 0, 3, 32], 5, { a: 0.3 }); q.d(3, 62, 6, 'rgba(42,36,28,.3)'); }), false); }
  if (any) { h.save(); h.translate(last ? 742 : 800, 1030); h.scale(1.5, 1.5); h.rotate(0.12 * Math.sin(B.t * 1.6)); ink(h, f, p => mitten(p, { rows: rowsAt(B.i) }), true); h.restore(); } }

function leaf(k) { const n = Math.max(0, Math.min(PAGES.length - 1, B.i + k)); if (n === B.i) return; B.i = n; sfx('rustle'); const bk = $('.bk'); bk.classList.remove('tn', 'tp'); void bk.offsetWidth; bk.classList.add(k > 0 ? 'tn' : 'tp'); fill(); }
function act(a) { const id = PAGES[B.i], q = questById(id); if (a === 'again') { close(); setTimeout(() => Q().again(id), 260); } else if (a === 'show') { close(); const n = Q().FRIENDS.get(q.npc); Q().showRoute(n ? n.x : q.start[0], n ? n.z : q.start[1], n ? n.n.name : q.goal); } }
const loop = t => { if (!B.on) return; const dt = Math.min(0.1, (t - (B.last || t)) / 1000); B.last = t; B.t += dt; draw(); B.raf = requestAnimationFrame(loop); };
/* free to open: out and about, nothing playing on the page */
export function canOpen() { const b = document.body.classList; return b.contains('playing') && !b.contains('bagon') && !b.contains('pausemenu') && !(document.getElementById('map') || {}).classList?.contains('open') && !b.contains('waking') && !S.menuOpen && !S.cine && !S.phone && !S.console && !S.dream && !S.camPOV && !(S.busy && S.busy()) && !(Q() && Q().busy && Q().busy()); }
export function open(id) { if (B.on) return; B.on = true; artStop(); B.held = S.camHold; S.camHold = true; document.body.classList.add('qbookon'); const nx = id || (B.new || (PAGES.slice().reverse().find(done)) || 'q_mitten'); B.new = ''; B.i = Math.max(0, PAGES.indexOf(nx)); el.style.display = 'flex'; void el.offsetWidth; el.classList.add('on'); sfx('rustle'); fill(); B.last = 0; B.raf = requestAnimationFrame(loop); if (document.pointerLockElement) document.exitPointerLock(); }
export function close() { if (!B.on) return; B.on = false; cancelAnimationFrame(B.raf); S.camHold = !!B.held; document.body.classList.remove('qbookon'); el.classList.remove('on'); sfx('rustle'); setTimeout(() => { if (!B.on) el.style.display = 'none'; }, 320); }
export const isOpen = () => B.on;
/* the page a story just gave: the book opens there next time */
addEventListener('miko-quest', e => { B.new = e.detail; });
$('.ft').addEventListener('click', e => { if (e.target.closest('.c')) { e.stopPropagation(); close(); } });/* (a phone has no key for it) */
$('.ar.a').onclick = e => { e.stopPropagation(); leaf(-1); }; $('.ar.d').onclick = e => { e.stopPropagation(); leaf(1); };
el.addEventListener('pointerdown', e => e.stopPropagation()); el.addEventListener('click', e => { if (e.target === el) close(); });
let sx = null; el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true }); el.addEventListener('touchend', e => { if (sx === null) return; const d = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(d) > 46) leaf(d < 0 ? 1 : -1); }, { passive: true });
el.addEventListener('wheel', e => { e.stopPropagation(); }, { passive: true });
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!B.on) { if (e.code === 'KeyK' && !e.repeat && !S.dev && canOpen() && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) { e.preventDefault(); e.stopImmediatePropagation(); open(); } return; }
  e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
  if (['KeyK', 'KeyC', 'Escape'].includes(e.code)) close(); else if (['KeyD', 'ArrowRight', 'Space'].includes(e.code)) leaf(1); else if (['KeyA', 'ArrowLeft'].includes(e.code)) leaf(-1); else if (e.code === 'KeyX' || e.code === 'Enter') { const b = $('.bt'); if (b) act(b.dataset.a); } }, true);
window.__mikoBook = { open, close, leaf, B, canOpen };
