// The pages that are not the story: the first page, the chapters with the shelf, sound, and pause. One list of things to choose, whoever moves the cursor.
import { B, K, c, n, h, seed, box, ell, dot, line, at, T, lerp, clamp, mix, glow, smooth, clearCels } from './brush.js';
import { S, panel, to, wipe, W, H } from './stage.js'; import { I } from './input.js'; import { Snd } from './audio.js'; import { text, measure } from './letter.js'; import { Actor } from './people.js';
import { room, dusk } from './sets.js'; import { mug, pearls, bulb, glove, radio } from './props.js'; import { act, look, setFlat, colours } from './feel.js';
import { SAVE, CH, ENDS, ORDER, save, goto, playEnd, stop, at as chapter } from './story.js';
export const G = { paused: false, playing: false, pause() { if (!G.playing || G.paused) return; G.paused = true; Snd.hush(1); Snd.play('page', .2); show('pause'); }, home(k) { openMenu(k); } };
let scr = 'main', L = [], sel = 0, age = 0, M = null, pn = null, fresh = null, fa = 0, back = null, mouse = 0;
const leave = () => { Snd.play('door', .3); if (window.parent !== window) window.parent.postMessage({ type: 'limitless:home' }, '*'); else show('main'); };
const go = (f) => { G.paused = false; Snd.hush(0); scr = ''; L = []; f(); };
const ONE = {}; const full = (f) => { const o = T.o, b = T.base, s = B.sat; T.o = ONE; T.base = 1; B.sat = 1; f(); T.o = o; T.base = b; B.sat = s; };
const THING = { pearls: (x, y) => pearls(x, y, .95, 92, S.t, { mug: 't' }), red: (x, y) => bulb(x, y, .62, 1, S.t), grey: (x, y) => mug(x, y, 1, 'm'), glove: (x, y) => glove(x, y - 52, .86, .08), four: (x, y) => radio(x, y, .85, { dial: .62 }) };

export function show(s) {
  scr = s; age = 0; const A = (s, y, f, o = {}) => ({ s, x: 120, y, z: 42, f, ...o }); if (s === 'main') {
    let y = 430; const add = (s, f) => { L.push(A(s, y, f)); y += 66; }; L = []; if (SAVE.ch >= 0) { add('continue', () => go(() => goto(SAVE.ch, SAVE.st))); add('begin again', () => go(() => goto(0, {}))); } else add('begin', () => go(() => goto(0, {}))); if (SAVE.far >= 0) add('chapters', () => show('chapters')); add('sound', () => { back = 'main'; show('sound'); }); add('leave game', leave); back = null; if (pn) to(pn, { ox: 0 }, .7, 'out');
  } else if (s === 'chapters') {
    L = []; for (let i = 0; i <= Math.min(SAVE.far, CH.length - 1); i++) L.push({ s: CH[i].id, x: 120 + (i > 6 ? 330 : 0), y: 300 + (i % 7) * 66, z: 38, f: () => go(() => goto(i)) }); ORDER.forEach((k, i) => { if (SAVE.ends.includes(k)) L.push({ k, s: '', w: 130, hh: 170, x: 880 + i * 134, y: 596, z: 30, f: () => go(() => playEnd(k, SAVE.snaps[12] || SAVE.st || {})) }); }); L.push({ s: 'back', x: 120, y: 812, z: 38, f: () => show('main') }); back = 'main'; if (pn) to(pn, { ox: 1200 }, .6, 'in');
  } else if (s === 'sound') { const x = G.paused ? 560 : 120; L = [A('music', 430, null, { x, v: 'mus' }), A('sounds', 506, null, { x, v: 'sfx' }), A('back', 612, () => show(back), { x })]; }
  else if (s === 'pause') { const x = 560; back = null; const c0 = chapter; L = [A('go on', 380, () => go(() => {}), { x }), A(c0 > 90 ? 'start this ending again' : 'start this chapter again', 450, () => go(() => { if (c0 > 90) playEnd(endKey(), SAVE.snaps[12] || {}); else goto(c0); }), { x }), A('sound', 520, () => { back = 'pause'; show('sound'); }, { x }), A('main menu', 590, () => go(() => { stop(); G.playing = false; openMenu(); }), { x })]; }
  sel = 0; for (const q of L) { if (!q.w) q.w = measure(q.s, q.z) + (q.v ? 330 : 0); q.hh = q.hh || 58; q.u = 0; }
}
const endKey = () => S.endKey || 'pearls';
// the first page: a window, and she looks where you point
export function openMenu(k) {
  wipe(); G.playing = false; G.paused = false; clearCels(); const e = SAVE.ends.length; setFlat({ theo: SAVE.far > 5, mugT: SAVE.far > 5, plant: 40 + e * 34, sky: '#8f9bb0', night: .28, lamp: .5, rain: .8 }); T.o = {}; colours(e ? .3 + e * .13 : clamp(SAVE.far * .03, 0, .3), ['mabel', 'glove', 'mugM']); S.papTo = [.925, .905, .865]; S.dry = 1; Snd.music('menu', { v: .8, in: 2 }); Snd.bed('rain', .1); fresh = k || null; fa = 0;
  M = new Actor('m', 1590, 602, 1, { turn: -.4, ax: -20, ay: -30, bx: 26, by: -34 }); S.actors.push(M); pn = panel(650, 60, 890, 780, () => { room(); act(M, 0, {}); dusk(); }, { cx: 1640, cy: 430, z: 1.42, from: 'r' }); show(k ? 'chapters' : 'main'); if (k) pn.ox = 1200;
}
export function stepUI(dt) {
  if (G.playing && !G.paused) { if (I.esc) { I.esc = false; G.pause(); } return; } if (!L.length) return; age += dt; fa += dt; if (M && scr !== 'chapters') { const [x, y] = pn.local(); look(M, x, y); }
  if (!I.byPad && Math.abs(I.dx) + Math.abs(I.dy) > .5) mouse = 1; if (I.menu.length && I.byPad) mouse = 0; const over = L.findIndex((q) => I.x > q.x - 34 && I.x < q.x + q.w + 34 && I.y > q.y - q.hh * (q.k ? 1 : .72) && I.y < q.y + q.hh * (q.k ? .1 : .32)); if (mouse && over >= 0 && over !== sel) pick(over); if (over >= 0 && mouse) S.cursor = 1; let ok = -1;
  for (const m of I.menu) { if (m === 'ok') ok = sel; else { mouse = 0; const q = L[sel], X = q.x + q.w * (q.k ? .5 : 0); if (q.v && (m === 'left' || m === 'right')) { level(q.v, SAVE[q.v] + (m === 'left' ? -.2 : .2)); continue; } let b = -1, bd = 1e9; L.forEach((z, i) => { if (i === sel) return; const dx = z.x + z.w * (z.k ? .5 : 0) - X, dy = z.y - q.y, f = m === 'up' ? -dy : m === 'down' ? dy : m === 'left' ? -dx : dx, s = m === 'up' || m === 'down' ? Math.abs(dx) : Math.abs(dy); if (f < 8) return; const d = f + s * 2.2; if (d < bd) { bd = d; b = i; } }); if (b >= 0) pick(b); } }
  if (I.hit && !I.menu.includes('ok') && !I.byPad && over >= 0) { sel = over; ok = over; const q = L[over]; if (q.v) { const u = (I.x - q.x - 170) / 32; if (u > -1) level(q.v, clamp(Math.round(u + .3) / 5)); ok = -1; } }
  if (age > .18 && ok >= 0) { const q = L[ok]; if (q.v) level(q.v, SAVE[q.v] >= .99 ? 0 : SAVE[q.v] + .2); else { Snd.play('page', .3); I.hit = I.tap = I.esc = false; q.f(); return; } }
  if (I.esc) { I.esc = false; Snd.play('page', .2, .85); if (scr === 'pause') go(() => {}); else if (scr === 'main') leave(); else show(back || 'main'); }
}
const pick = (i) => { sel = i; Snd.play('tap', .16, 1.3); };
const level = (k, v) => { SAVE[k] = clamp(Math.round(v * 5) / 5); Snd.vol = SAVE.mus; Snd.sfxVol = SAVE.sfx; Snd.levels(); save(); if (k === 'sfx') Snd.play('clink', .4); };
function cap(x, y, k, verb) { const w = measure(k, 19) + 20; box(x, y - 21, w, 30, '#fbf6ea', K.pencil, 1.7, 6); text(k, x + 10, y - 1, 19); text(verb, x + w + 10, y, 21, { col: K.pencil }); return x + w + 10 + measure(verb, 21) + 28; }
export function drawUI() {
  if (!L.length || (G.playing && !G.paused)) return; const g = B.g; B.sat = 1; seed(60);
  if (G.paused) { g.save(); g.fillStyle = 'rgba(236,230,217,.86)'; g.fillRect(-3000, -3000, 7600, 6900); g.restore(); }
  if (scr === 'main' || (scr === 'sound' && !G.paused)) { text('mabel', 112, 272, 168, { w: 11, show: Math.min(1, S.t * .8) }); seed(3); line([120, 326, 300, 335, 520, 322], K.gold, 7); }
  if (scr === 'chapters') { text('chapters', 116, 190, 78, { w: 6.4 }); full(() => { box(846, 596, 700, 22, K.woodL, K.woodD, 2.4, 5); line([900, 618, 900, 654, 930, 620], K.woodD, 4); line([1490, 618, 1490, 654, 1460, 620], K.woodD, 4); ORDER.forEach((k, i) => { if (!SAVE.ends.includes(k)) return; const x = 945 + i * 134, u = k === fresh ? smooth(clamp((fa - .7) / .7)) : 1, q = L.findIndex((z) => z.k === k), up = L[q]?.u || 0; if (k === fresh && u < 1) { g.save(); g.globalAlpha = u; } if (k === fresh) glow(x, 540, 150, '#ffd98a', .5 * Math.max(0, 1 - fa / 7) * u); THING[k](x, 597 - up * 12 - (1 - u) * 60); if (k === fresh && u < 1) g.restore(); }); }); const q = L[sel]; if (q?.k) text(ENDS[q.k].name, 1196, 730, 36, { align: 'c' }); if (fresh && fa > 1.3 && fa < 1.36) Snd.play('plate', .3); }
  if (scr === 'pause') { const nm = chapter > 90 ? '' : CH[chapter]?.id || ''; text(nm || 'paused', 556, 278, 78, { w: 6.4 }); }
  if (scr === 'sound' && G.paused) text('sound', 556, 278, 78, { w: 6.4 });
  L.forEach((q, i) => { q.u = lerp(q.u, i === sel ? 1 : 0, .25); if (q.k) return; const x = q.x + q.u * 16; seed(20 + i); if (q.u > .05) dot(q.x - 16 + q.u * 4, q.y - q.z * .28, 7 * q.u, K.gold); text(q.s, x, q.y, q.z, { w: 3.2 + q.u * 1.2, col: i === sel ? K.ink : K.pencil }); if (q.v) for (let k = 0; k < 5; k++) { const on = SAVE[q.v] * 5 > k + .5; ell(x + 188 + k * 32, q.y - 12, 10, 10, on ? K.gold : null, on ? K.goldD : K.pencil, 2); } });
  if (!I.touch) { seed(90); let x = 120; const y = 868; if (scr === 'main') { x = cap(x, y, 'arrows', 'move'); x = cap(x, y, 'space', 'hold'); cap(x, y, 'esc', 'leave'); } else if (!G.paused) { x = cap(x, y, 'enter', 'choose'); cap(x, y, 'esc', 'back'); } else { x = cap(560, 700, 'enter', 'choose'); cap(x, 700, 'esc', scr === 'pause' ? 'go on' : 'back'); } }
}
