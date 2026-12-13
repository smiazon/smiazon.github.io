// ============================================================================
//  The story (2026-12-12, the owner: "The Day They Met"). Tonight is Mark and Emily's anniversary; the note on the fridge smells of
//  somewhere else and Miko follows it to the 15 places, each a moment of theirs. The words and the moments are js/memories.js.
//  - A memory: at a find, after the celebration (discovery.js celebrate) and before the film's prompt, Mark and Emily are there a few
//    seconds, faded (chars2d.js: the flat people's memory flag, see-through, pale and warm, a slow shimmer), doing something simple,
//    one line of theirs at most; then gone. Miko sits and watches. Any key ends it sooner.
//  - Chapters: one goal each (memories.js CHAPTERS); a small card as each begins; the pause menu's Story page says what "done" means.
//  - Home: every place found, the route home (the map's, or the objective); in the flat the ending plays: the door opens, they come in
//    tired, sit on the couch and tell each other how they met, Miko climbs up between them and falls asleep, a few soft cards, then the
//    game goes on (they doze on, till she goes out). Seen once, it can be watched again from the Story page.
//  Saved in the progress save (miko.progress.v2, STATS.story: {mem: {id: time}, end: time, ch}); missing fields default, nothing reset.
//  Runs every frame from people.js's HOOK.ends (inside updateBodies, before the people go up to the GPU).
// ============================================================================
import { THREE, S, camera, solidAt } from './core.js';
import { APT, heightAt, maskAt, M } from './world.js';
import { Body, PEOPLE, seeded, HOOK } from './people.js';
import { flatLook, HEADS, FSET } from './chars2d.js';
import { dog, moveToPose } from './actors.js';
import { STATS, saveProgress } from './progress.js';
import { exploreProgress } from './explore.js';
import { UNLOCK, START, pairForFind } from './glasses.js';
import { setObjective, clearObjective, NAV } from './nav.js';
import { MEMORIES, ENDING, CHAPTERS } from './memories.js';
import { tip, learn } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t);
/* the save: filled in with safe defaults, never reset here (a new game clears STATS itself, progress.js resetProgress) */
export function story() { let s = STATS.story; if (!s || typeof s !== 'object') s = STATS.story = {}; if (!s.mem || typeof s.mem !== 'object') s.mem = {}; if (typeof s.end !== 'number') s.end = 0; return s; }
const B = document.body.classList;

// ---------------------------------------------------------------- the look: the line, the chapter card, the ending's letterbox
const css = document.createElement('style'); css.textContent = `
#stline{position:fixed;left:0;right:0;bottom:max(calc(var(--slot-b,96px) + 40px),calc(var(--slot-lift,0px) + 40px));z-index:46;pointer-events:none;text-align:center;opacity:0;transition:opacity .6s;padding:0 8vw}
#stline.on{opacity:1}
#stline .w{display:block;font:600 10px/1 var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.28em;text-transform:uppercase;color:rgba(247,244,236,.78);margin-bottom:9px;text-shadow:0 1px 6px rgba(10,10,14,.7)}
#stline .t{display:inline-block;font:italic 400 min(5.2vw,26px)/1.3 var(--ek-serif,Georgia,serif);color:#f7f4ec;text-shadow:0 0 3px rgba(10,10,14,.75),0 2px 18px rgba(10,10,14,.55);filter:url(#mkink)}
body.storyend #stline{bottom:calc(13vh + 10px)}
#stch{position:fixed;left:50%;top:16vh;transform:translate(-50%,8px);z-index:44;pointer-events:none;text-align:center;opacity:0;transition:opacity .9s ease,transform .9s ease;color:#f7f4ec;text-shadow:0 1px 10px rgba(10,10,14,.75)}
#stch.on{opacity:1;transform:translate(-50%,0)}
#stch .k{font:600 10px/1 var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.32em;text-transform:uppercase;color:var(--mk-gold,#e8b664)}
#stch .n{font:italic 400 min(8vw,44px)/1.1 var(--mk-serif,Georgia,serif);margin:10px 0 8px;filter:url(#mkwob)}
#stch .g{font:600 10px/1.5 var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.2em;text-transform:uppercase;color:rgba(247,244,236,.8)}
body.discovering #stch,body.pausemenu #stch,body.storyend #stch,body.dfilm #stch,body.incredits #stch{opacity:0!important}
body.storyend>*:not(#c):not(#storyend):not(#stline):not(svg):not(script):not(style){opacity:0!important;pointer-events:none!important;transition:opacity .4s}
#storyend{position:fixed;inset:0;z-index:45;pointer-events:none;display:none}#storyend.on{display:block}
#storyend .lb{position:absolute;left:0;right:0;height:13vh;background:#000;transition:transform .8s cubic-bezier(.3,.8,.3,1)}#storyend .lb.t{top:0;transform:translateY(-100%)}#storyend .lb.b{bottom:0;transform:translateY(100%)}
#storyend.in .lb{transform:none}
#storyend .veil{position:absolute;inset:0;background:#000;opacity:0}
#storyend .cr{position:absolute;left:0;right:0;top:40%;transform:translateY(-50%);text-align:center;color:#f7f4ec;opacity:0;transition:opacity 1.1s;text-shadow:0 2px 24px rgba(0,0,0,.7)}
#storyend .cr.on{opacity:1}
#storyend .cr .n{font:italic 300 min(9vw,64px)/1.05 var(--mk-serif,Georgia,serif);filter:url(#mkwob)}
#storyend .cr .s{margin-top:16px;font:600 11px/1 var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.3em;text-transform:uppercase;color:var(--mk-gold,#e8b664)}
`; document.head.appendChild(css);
const lineEl = document.createElement('div'); lineEl.id = 'stline'; lineEl.innerHTML = '<span class="w"></span><span class="t"></span>'; document.body.appendChild(lineEl);
const chEl = document.createElement('div'); chEl.id = 'stch'; chEl.innerHTML = '<div class="k"></div><div class="n"></div><div class="g"></div>'; document.body.appendChild(chEl);
const endEl = document.createElement('div'); endEl.id = 'storyend'; endEl.innerHTML = '<div class="veil"></div><div class="lb t"></div><div class="lb b"></div><div class="cr"><div class="n"></div><div class="s"></div></div>'; document.body.appendChild(endEl);
let lineT = 0;
function say(L, ms = 3200) { if (!L) return; lineEl.querySelector('.w').textContent = L[0] || ''; lineEl.querySelector('.t').textContent = L[1] || ''; lineEl.classList.add('on'); clearTimeout(lineT); lineT = setTimeout(hush, ms); }
function hush() { clearTimeout(lineT); lineEl.classList.remove('on'); }
/* (2026-12-13, the owner: learn-by-doing tips) skipping a memory or the ending: Enter or Space (the ending: Esc too) HELD 0.6 s, a small ring filling as you
   hold. Walking, a look round, a click never cut them short any more */
const HOLD = { k: '', t: 0 }, HOLD_T = 0.6, SKIPK = ['Enter', 'NumpadEnter', 'Space'];
const holdEl = document.createElement('div'); holdEl.id = 'skiphold'; holdEl.setAttribute('aria-hidden', 'true');
holdEl.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" pathLength="1"/><circle class="f" cx="20" cy="20" r="16" pathLength="1"/></svg>';
{ const st = document.createElement('style'); st.textContent = `#skiphold{position:fixed;right:max(4vw,22px);bottom:max(4vh,22px);z-index:47;width:34px;height:34px;pointer-events:none;opacity:0;transition:opacity .2s}
#skiphold.on{opacity:1}#skiphold svg{width:100%;height:100%;transform:rotate(-90deg)}#skiphold circle{fill:none;stroke:rgba(247,244,236,.25);stroke-width:2.5}
#skiphold circle.f{stroke:#f7f4ec;stroke-dasharray:1;stroke-dashoffset:1;stroke-linecap:round}`; document.head.appendChild(st); }
function ring(k) { if (k > 0 && holdEl.parentNode !== (END.on ? endEl : document.body)) (END.on ? endEl : document.body).appendChild(holdEl); holdEl.classList.toggle('on', k > 0); holdEl.querySelector('.f').style.strokeDashoffset = String(1 - Math.min(1, k)); }
function holdDown(e, esc) { if (e.repeat || !(SKIPK.includes(e.code) || esc && e.code === 'Escape')) return false; if (!HOLD.k) { HOLD.k = e.code; HOLD.t = 0; } return true; }
function holdUp() { HOLD.k = ''; HOLD.t = 0; ring(0); }
function holdStep(dt) { if (!HOLD.k) return false; HOLD.t += dt; ring(HOLD.t / HOLD_T); if (HOLD.t < HOLD_T) return false; holdUp(); return true; }
addEventListener('keyup', e => { if (e.code === HOLD.k) holdUp(); }, true); addEventListener('blur', holdUp);

// ---------------------------------------------------------------- Mark and Emily: two flat people (chars2d.js), dressed the same every time
const CLIPS = ['walk', 'run', 'idle', 'talk', 'talk2', 'nod', 'laugh', 'point', 'wave', 'clap', 'pat', 'shrug', 'armsX', 'hips', 'hair', 'stretch', 'lift', 'photo', 'dance', 'dance2',
  'sitG', 'grassTalk', 'grassLaugh', 'grassHug', 'grassLie', 'sit', 'sitTalk', 'sitLaugh', 'sitNod', 'sitLean', 'doze'];
/* pal: skin, top, hem, upper sleeve, lower sleeve, layer, waist, legs, shoes, soles; hp: hair, hat, hat band; hair: the heads it may wear */
const LOOK = {
  Mark: { kit: 'man', s: 1.0, seed: 51217, pal: [0xe0b48e, 0x2e3a52, 0x2e3a52, 0x2e3a52, 0x2e3a52, 0xf0eee8, 0x1e1e22, 0x3a4a64, 0x5c3c28, 0x1a1818], hp: [0x2e1e14, 0, 0x2e1e14], hair: ['crop', 'part', 'curly'], beard: 1 },
  Emily: { kit: 'woman', s: 0.98, seed: 80731, pal: [0xf2d6c0, 0x7a2a3a, 0x7a2a3a, 0x7a2a3a, 0x7a2a3a, 0xe8dcc4, 0x1a1818, 0x1e1e22, 0x1a1616, 0x1a1616], hp: [0x8c3a1e, 0, 0x8c3a1e], hair: ['wavy', 'long', 'bob'], beard: 0 } };
const P = { Mark: null, Emily: null };
const peopleReady = () => ['man', 'woman'].every(k => PEOPLE.kits[k]);
function person(who) {
  let b = P[who]; if (b && b.dressed) return b; const L = LOOK[who];
  if (!b) { b = P[who] = new Body(seeded(L.seed), { kit: L.kit, ult: 0, s: L.s, scarf: false, prop: null, glove: false }); b.s = L.s; }
  const fl = flatLook(b, { noB: true, clips: CLIPS }); if (!fl) return b;
  fl.top = 'tee'; fl.bot = 'slim'; fl.pat = 0; fl.pal = L.pal.slice(); fl.hp = L.hp.slice();
  const h = HEADS.findIndex(H => !H.hat && !H.ph && L.hair.includes(H.k)); if (h >= 0) fl.head = h;
  fl.face = (fl.face & ~((3 << 18) | (7 << 20))) | (L.beard << 20);/* (no glasses; Mark a little stubble) */
  b._pd = 0; b.dressed = true; return b; }
/* drawn this frame: k 0..1 how present (1 solid; under it, a memory: chars2d.js flag 8, its strength in the bits above) */
function put(b, clip, dt, rate, x, y, z, yaw, k = 1) {
  if (!b || !b.ready) return; b.play(clip, dt, rate); if (b.fl) b.fl.flags = k >= 1 ? 0 : 8 + 16 * clamp(Math.round(k * 15), 1, 15);
  if (k <= 0.02) { b.hide(); return; } b.show(x, y, z, yaw, camera.position.distanceTo(new THREE.Vector3(x, y, z))); if (b.fl) b.fl.flags = k >= 1 ? 0 : 8 + 16 * clamp(Math.round(k * 15), 1, 15); }
const hideBoth = () => { for (const k in P) if (P[k]) { P[k].hide(); if (P[k].fl) P[k].fl.flags = 0; } };
const STRIDE = { walk: 1.3, run: 2.6 };

// ---------------------------------------------------------------- a memory at a find
const MEM = { on: false, m: null, p: null, t: 0, T: 0, out: -1, off: 0, x: 0, y: 0, z: 0, fx: 0, fz: 1, rx: 1, rz: 0, said: false, done: null, t0: 0 };
function openAt(x, z, y0) { const c = maskAt(x, z); if (c === M.WATER || c === M.BLD) return false; const y = heightAt(x, z); if (!Number.isFinite(y) || Math.abs(y - y0) > 1.2) return false;
  return !solidAt(x, z, y + 0.9, 0.35) && !solidAt(x, z, y + 0.3, 0.35); }
/* where they stand: the memory's own spot, else a few metres ahead of Miko along the camera's look, on open ground (both of them) */
function spot(m) {
  const d = dog.pos; let fx = d.x - camera.position.x, fz = d.z - camera.position.z, l = Math.hypot(fx, fz); if (l < 0.3) { fx = Math.sin(dog.yaw); fz = Math.cos(dog.yaw); l = 1; } fx /= l; fz /= l;
  if (m.at) { const yw = m.yaw !== undefined ? (180 - m.yaw) * Math.PI / 180 : Math.atan2(m.at[0] - camera.position.x, m.at[1] - camera.position.z); return { x: m.at[0], z: m.at[1], fx: Math.sin(yw), fz: Math.cos(yw) }; }
  for (const D of [3.4, 4.4, 2.6, 5.4]) for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) { const c = Math.cos(a), s = Math.sin(a), ux = fx * c + fz * s, uz = -fx * s + fz * c, x = d.x + ux * D, z = d.z + uz * D;
    if (openAt(x, z, d.y) && openAt(x + uz * 0.9, z - ux * 0.9, d.y) && openAt(x - uz * 0.9, z + ux * 0.9, d.y)) return { x, z, fx: ux, fz: uz }; }
  return { x: d.x + fx * 2.2, z: d.z + fz * 2.2, fx, fz }; }
/* chained from explore.js: the celebration done → this → done() (the postcard, the film's prompt). Never twice for a place */
export function playMemory(p, done) {
  const m = MEMORIES[p && p.id]; if (!m || MEM.on || S.indoor || !peopleReady() || !person('Mark') || !person('Emily')) { if (done) done(); return; }
  const sp = spot(m); Object.assign(MEM, { on: true, m, p, t: 0, out: -1, off: 0, said: false, done, x: sp.x, z: sp.z, y: heightAt(sp.x, sp.z), fx: sp.fx, fz: sp.fz, rx: sp.fz, rz: -sp.fx, t0: performance.now() });
  MEM.T = m.steps.reduce((a, s) => a + s[2], 0); const go = m.steps.reduce((a, s) => a + (s[3] || 0) * s[2], 0); MEM.off = -go / 2;/* (walking across: they start half the way to one side) */
  dog.sitReq = true; holdUp(); addEventListener('keydown', memKey, true);
  const s = story(); s.mem[p.id] = s.mem[p.id] || Date.now(); saveProgress(); }
function memKey(e) { if (!MEM.on || MEM.t < 1 || MEM.out >= 0) return; if (SKIPK.includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); holdDown(e); } }/* (2026-12-13, the owner: learn-by-doing tips) (Esc stays the menu's: the memory waits under it) */
function memStep(dt) {
  const m = MEM.m; MEM.t += dt; let tt = MEM.t, st = m.steps[m.steps.length - 1]; for (const s of m.steps) { if (tt < s[2]) { st = s; break; } tt -= s[2]; }
  if (MEM.out < 0 && MEM.t >= MEM.T) { MEM.out = 0; MEM.fade = 1.3; } if (MEM.out < 0 && holdStep(dt)) { MEM.out = 0; MEM.fade = 0.6; } if (MEM.out >= 0) MEM.out += dt;
  if (!MEM.said && m.say && MEM.t >= (m.sayAt ?? 1) && MEM.out < 0) { MEM.said = true; say(m.say, Math.max(1800, (MEM.T - MEM.t) * 1000 + 600)); }
  const sp = MEM.out < 0 ? st[3] || 0 : 0; MEM.off += sp * dt;
  const a = Math.min(1, MEM.t / 0.9) * (MEM.out >= 0 ? Math.max(0, 1 - MEM.out / MEM.fade) : 1), k = a * 0.66 * (1 + 0.12 * Math.sin(MEM.t * 2.6));/* (see-through at its fullest, breathing a little: the shimmer) */
  const { fx, fz, rx, rz } = MEM, pose = m.pose || 'front', yw = (x, z) => Math.atan2(x, z);
  let o = [[-0.33, 0], [0.33, 0]], f = [yw(-fx, -fz) - 0.2, yw(-fx, -fz) + 0.2];/* [across, deep] from the spot, then which way each faces */
  if (pose === 'side') { o = [[MEM.off, 0.3], [MEM.off, -0.3]]; f = [yw(rx, rz), yw(rx, rz)]; }
  else if (pose === 'face' || pose === 'hug') { const h = pose === 'hug' ? 0.19 : 0.42; o = [[-h, 0], [h, 0]]; f = [yw(rx, rz), yw(-rx, -rz)]; }
  else if (pose === 'away') f = [yw(fx, fz) + 0.15, yw(fx, fz) - 0.15];
  else if (pose === 'sit') o = [[-0.4, 0], [0.4, 0]];
  ['Mark', 'Emily'].forEach((w, i) => { const x = MEM.x + rx * o[i][0] + fx * o[i][1], z = MEM.z + rz * o[i][0] + fz * o[i][1], c = st[i], y = heightAt(x, z);
    put(P[w], c, dt, STRIDE[c] && sp ? sp / STRIDE[c] : 1, x, Number.isFinite(y) ? y : MEM.y, z, f[i], k); });
  if (MEM.out >= 0 && MEM.out >= MEM.fade) memEnd(); }
function memEnd() { if (!MEM.on) return; MEM.on = false; hideBoth(); hush(); holdUp(); removeEventListener('keydown', memKey, true); if (dog.speed < 0.2) dog.sitReq = false;
  const d = MEM.done; MEM.done = null; if (d) try { d(); } catch (e) { console.warn('[story] after the memory', e); } }
export const memoryOn = () => MEM.on;

// ---------------------------------------------------------------- chapters
const introOpen = () => { try { const v = localStorage.getItem('miko.intro'); return v !== null && v !== 'done'; } catch (e) { return false; } };
/* 1 the note (the opening still going), 2 the first places (under 5), 3 the city by night, 4 home before them (all found), 5 the end seen */
export function chapterNow() { const pr = exploreProgress(); if (story().end) return 5; if (pr.found >= pr.total || pr.won) return 4; if (introOpen()) return 1; return pr.found < 5 ? 2 : 3; }
let chT = 0, chOff = 0;
function chapterCard(n) { const c = CHAPTERS.find(q => q.n === n); if (!c) return; chEl.querySelector('.k').textContent = `Chapter ${n}`; chEl.querySelector('.n').textContent = c.name; chEl.querySelector('.g').textContent = c.goal;
  chEl.classList.add('on'); clearTimeout(chOff); chOff = setTimeout(() => chEl.classList.remove('on'), 5200); }
function chapters(dt) { chT -= dt; if (chT > 0) return; chT = 0.5; const s = story(), n = chapterNow();
  if (s.ch === undefined) { s.ch = n; return; }/* (an old save or a new game: no card for where it already is) */
  if (n > s.ch && n <= 4) { if (B.contains('discovering') || S.cine || S.menuOpen || B.contains('pausemenu') || MEM.on || END.on) return; s.ch = n; saveProgress(); chapterCard(n); } else if (n > s.ch) { s.ch = n; saveProgress(); } }

// ---------------------------------------------------------------- the way home (chapter 4)
/* (the map helper's route API, when it's in: window.__mikoRoute.to({x, z, label}) / .clear(); till then nav.js's objective, the cyan route) */
let homeSet = false;
function doorOut() { if (!APT.door) return null; const dy = APT.doorYaw || 0; return { x: APT.door[0] + Math.sin(dy) * 1.4, z: APT.door[1] + Math.cos(dy) * 1.4, label: 'Home' }; }
const routeApi = () => { const r = window.__miko && window.__miko.route; return r && r.set ? { to: d => r.set(d.x, d.z, { label: d.label || 'Home' }), clear: () => r.clear() } : null; };/* (the map's route: window.__miko.route) */
function homeRoute(on) { const R = routeApi(); if (on) { const d = doorOut(); if (!d) return; if (R && R.to) R.to(d); else setObjective(d); homeSet = true; }
  else if (homeSet) { homeSet = false; if (R && R.clear) R.clear(); else if (NAV.obj && NAV.obj.label === 'Home') clearObjective(); } }
let inT = 0, homeT = 0;
/* (2026-12-13, the owner: learn-by-doing tips) every place found (explore.js 'miko-allfound', heard nowhere before): a few seconds after the chapter's card, the one key
   that takes her home, where the ending starts by itself. Learned once she's home in this chapter */
addEventListener('miko-allfound', () => { homeT = 0; });
function homeward(dt) { const n = chapterNow(); if (n !== 4 || END.on) { if (homeSet) homeRoute(false); return; }
  if (!S.indoor) { inT = 0; if (!homeSet || !NAV.obj && !routeApi()) homeRoute(true);
    homeT = chEl.classList.contains('on') || B.contains('discovering') || S.cine ? 0 : homeT + dt; if (homeT > 4) tip('b-home-ending', '{home} takes you straight home', { ttl: 20, ok: () => !S.indoor && chapterNow() === 4 }); return; }
  learn('b-home-ending'); if (homeSet) homeRoute(false);
  /* home first: a moment in, nothing else going on, and they're at the door */
  const busy = (window.__mikoBusy && window.__mikoBusy()) || S.cine || S.menuOpen || S.waking || B.contains('pausemenu') || !B.contains('playing') || (document.getElementById('limbo') && +document.getElementById('limbo').style.opacity > 0.05);
  inT = busy ? Math.min(inT, 0.5) : inT + dt; if (inT > 2.2) startEnding(); }

// ---------------------------------------------------------------- the ending
const END = { on: false, t: 0, replay: false, after: false, cam: null, lines: [], skip: -1, climbed: false, cr: -1 };
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const FYo = () => APT.fy || 0;
const W = (u, y, v) => APT.group.localToWorld(new THREE.Vector3(u, FYo() + y, v));
const yawL = (u, v, du, dv) => { const a = W(u, 0, v), b = W(u + du, 0, v + dv); return Math.atan2(b.x - a.x, b.z - a.z); };
/* the flat's spots (its u, v metres): the hall facing the front door; the couch's seat (its back at u 6.96, facing the TV, -u) */
const SP = { mikoHall: [3.12, 1.55], emIn: [[2.78, -1.5], [2.8, 1.05]], mkIn: [[3.1, -2.1], [3.18, 0.55]], mark: [6.5, 7.55], emily: [6.5, 8.82], mikoFloor: [5.93, 7.95], mikoSeat: [6.47, 0.52, 8.18],
  camA: [2.75, 1.1, 3.7, 2.92, 0.9, 0.0], camB: [4.05, 1.42, 8.15, 6.5, 0.7, 8.15] };
const T_DOOR = 7.4, T_LINE = 8.6, DL = 2.7;
export function startEnding(o = {}) {
  if (END.on || !APT.group || !APT.toLocal || !S.indoor || !peopleReady() || !person('Mark') || !person('Emily')) return false;
  Object.assign(END, { on: true, t: -0.7, replay: !!o.replay, after: false, skip: -1, climbed: false, ph: 'black', said: -1, cr: -1 });
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  holdUp(); S.cine = true; S.keyGate = e => { if (S.menuOpen || B.contains('pausemenu')) return false; if (END.t > 2 && END.skip < 0) holdDown(e, true); return e.code !== 'Escape'; };/* (2026-12-13, the owner: learn-by-doing tips) a held Enter, Space or Esc skips, no other key */
  endEl.classList.add('on'); endEl.querySelector('.veil').style.opacity = 0; B.add('storyend'); requestAnimationFrame(() => endEl.classList.add('in'));
  console.info('[story] the ending', END.replay ? '(again)' : ''); return true; }
function endCam(cam) { const c = END.cam; if (!c) return; const k = END.ph === 'couch' ? ease(clamp((END.t - T_DOOR) / 26, 0, 1)) : ease(clamp(END.t / T_DOOR, 0, 1));
  const p = W(c[0] + (END.ph === 'couch' ? 0.35 * k : 0.12 * k), c[1] - (END.ph === 'couch' ? 0.08 * k : 0), c[2]), l = W(c[3], c[4], c[5]);
  cam.position.copy(p); cam.lookAt(l); cam.fov = innerWidth < innerHeight ? 64 : 50;/* (a tall window: wider, so both of them stay in) */ cam.near = 0.05; cam.updateProjectionMatrix(); }
function placeMiko(u, v, fu, fv, y = 0) { const p = W(u, y, v); dog.mv = null; dog.pos.set(p.x, p.y + 0.02, p.z); dog.vy = 0; dog.speed = 0; dog.yaw = yawL(u, v, fu - u, fv - v); }
function veil(a) { endEl.querySelector('.veil').style.opacity = a.toFixed(3); }
function endStep(dt) {
  const prev = END.t; END.t += dt; const t = END.t, crossed = x => prev < x && t >= x;
  if (END.skip < 0 && holdStep(dt)) END.skip = 0;
  if (END.skip >= 0) { END.skip += dt; veil(Math.min(1, END.skip / 0.4)); if (END.skip >= 0.45) return endFinish(); return; }
  if (t < 0) { veil(1 + t / 0.7); return; }
  if (END.ph === 'black') {/* the hall: Miko waiting by the door, the camera on it */END.ph = 'door'; END.cam = SP.camA; S.camOverride = endCam; placeMiko(SP.mikoHall[0], SP.mikoHall[1], 2.9, 0); dog.sitReq = true; dog.happyT = 4; }
  if (END.ph === 'door') {
    veil(t < 0.8 ? 1 - t / 0.8 : t > T_DOOR - 0.6 ? Math.min(1, (t - (T_DOOR - 0.6)) / 0.6) : 0);
    S.doorWant = t > 0.9 && t < T_DOOR - 0.2; dog.sitReq = true;
    const walk = (b, path, t0, sp, endClip) => { const [a, z] = path, L = Math.hypot(z[0] - a[0], z[1] - a[1]), d = clamp((t - t0) * sp, 0, L), f = d / L, u = a[0] + (z[0] - a[0]) * f, v = a[1] + (z[1] - a[1]) * f, p = W(u, 0, v);
      const moving = t > t0 && d < L; put(b, moving ? 'walk' : t < t0 ? 'idle' : endClip, dt, moving ? sp / STRIDE.walk : 1, p.x, p.y, p.z, moving || t < t0 ? yawL(u, v, z[0] - a[0], z[1] - a[1]) : yawL(u, v, SP.mikoHall[0] - u, SP.mikoHall[1] - v)); };
    walk(P.Emily, SP.emIn, 1.2, 0.85, t > 4.4 && t < 6.2 ? 'wave' : 'idle'); walk(P.Mark, SP.mkIn, 1.7, 0.8, t > 5 ? 'stretch' : 'idle');
    if (crossed(4.3)) say(ENDING.door, 2600);
    if (t >= T_DOOR) {/* the couch: they're sitting, Miko on the floor in front, looking up at them */END.ph = 'couch'; END.cam = SP.camB; S.doorWant = false; hush(); placeMiko(SP.mikoFloor[0], SP.mikoFloor[1], 6.5, 8.15); }
    return; }
  if (END.ph === 'couch') {
    const L = ENDING.couch, i = Math.floor((t - T_LINE) / DL), cl = ENDING.climb ?? 5, tEnd = T_LINE + L.length * DL + 1.2;
    if (t < T_DOOR + 0.8) veil(1 - (t - T_DOOR) / 0.8); else if (END.cr < 0) veil(0);
    if (i >= 0 && i < L.length && i !== END.said) { END.said = i; say(L[i], DL * 1000 - 250); }
    /* Miko: up between them after the climb line, then curled up asleep */
    if (!END.climbed && i >= cl) { END.climbed = true; const s = SP.mikoSeat, p = W(s[0], s[1], s[2]); dog.sitReq = false; moveToPose(p.x, p.y, p.z, yawL(s[0], s[2], -1, 0)); }
    if (END.climbed) { dog.sitReq = false; if (!dog.mv) dog.curlWant = true; } else { dog.sitReq = true; dog.yaw = yawL(SP.mikoFloor[0], SP.mikoFloor[1], 1, 0.15); }
    const spk = i >= 0 && i < L.length ? L[i][0] : '', after = t > tEnd - 0.6, laugh = i === 2;
    const clip = w => after ? 'doze' : spk === w ? 'sitTalk' : laugh && w === 'Mark' ? 'sitLaugh' : t < T_LINE ? 'sit' : 'sitNod';
    seat(dt, clip);
    /* the soft cards over them asleep, then back to the game */
    const C = ENDING.credits || [], cT = tEnd + 1.5, k = Math.floor((t - cT) / 3.4);
    if (t >= cT) { END.cr = 1; veil(Math.min(0.5, (t - cT) / 1.5)); const cr = endEl.querySelector('.cr');
      if (k < C.length) { if (cr.dataset.k !== String(k)) { cr.dataset.k = String(k); cr.classList.remove('on'); setTimeout(() => { if (!END.on) return; cr.querySelector('.n').textContent = C[k][0]; cr.querySelector('.s').textContent = C[k][1] || ''; cr.classList.add('on'); }, k ? 500 : 0); }
        if ((t - cT) % 3.4 > 2.9) cr.classList.remove('on'); }
      else { cr.classList.remove('on'); veil(Math.max(0, 0.5 - (t - cT - C.length * 3.4) / 1.2)); if (t - cT - C.length * 3.4 > 1.2) endFinish(); } } } }
/* the two of them on the couch (also after the ending, dozing, till Miko goes out) */
function seat(dt, clip) { const a = SP.mark, b = SP.emily, pa = W(a[0], 0, a[1]), pb = W(b[0], 0, b[1]), y = yawL(a[0], a[1], -1, 0);
  put(P.Mark, clip('Mark'), dt, 1, pa.x, pa.y, pa.z, y + 0.08); put(P.Emily, clip('Emily'), dt, 1, pb.x, pb.y, pb.z, y - 0.08); }
function endFinish() {
  if (!END.on) return; END.on = false; hush(); holdUp(); S.doorWant = undefined; if (S.camOverride === endCam) S.camOverride = null; S.keyGate = null; S.cine = false;
  B.remove('storyend'); endEl.classList.remove('in'); const cr = endEl.querySelector('.cr'); cr.classList.remove('on'); delete cr.dataset.k; veil(0); setTimeout(() => { if (!END.on) endEl.classList.remove('on'); }, 900);
  if (!END.climbed) { const s = SP.mikoSeat; placeMiko(s[0], s[2], s[0] - 1, s[2], s[1]); END.climbed = true; }/* (skipped: she's up there anyway) */
  END.after = true; END.afterAt = dog.pos.clone(); dog.curlWant = true;
  try { window.__miko.setCam(dog.yaw, 0.5, 2.6); window.__miko.camFree(); } catch (e) {} S.camEase = 1.6;/* (out in the room, a little above them, looking back at the couch: the three of them together. Behind her the wall is a hand away and the lens sat between their heads) */
  if (!END.replay) { const s = story(); s.end = Date.now(); s.ch = 5; saveProgress(); }
  dispatchEvent(new Event('miko-ending')); }
/* again, from the Story page: home first (B, the usual dip) if she's out */
export async function replayEnding() { if (END.on || !story().end) return; if (!S.indoor) { const k = { code: 'KeyB', key: 'b', bubbles: true }; dispatchEvent(new KeyboardEvent('keydown', k)); dispatchEvent(new KeyboardEvent('keyup', k));
    const t0 = performance.now(); while (!S.indoor && performance.now() - t0 < 5000) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 1300)); }
  if (S.indoor) startEnding({ replay: true }); }
export const endingSeen = () => !!story().end;

// ---------------------------------------------------------------- every frame (people.js HOOK.ends)
let last = performance.now();
function tick() { const now = performance.now(), dt = S.menuOpen ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
  if (!B.contains('playing')) return;
  try {
    if (MEM.on) { if (S.indoor) MEM.out = MEM.out < 0 ? (MEM.fade = 0.3, 0) : MEM.out; memStep(dt); }
    if (END.on) endStep(dt);
    else if (END.after) { if (!S.indoor) { END.after = false; hideBoth(); } else { seat(dt, () => 'doze'); if (END.afterAt && dog.pos.distanceTo(END.afterAt) < 0.35 && dog.speed < 0.15) dog.curlWant = true; } }
    if (FSET) FSET.grp.userData.portalKeep = !!(END.on || END.after);/* (the flat's portal culling leaves every set outside the flat out when the glazing isn't in view: the people's one draw stays in while they're home) */
    chapters(dt); homeward(dt);
  } catch (e) { console.warn('[story]', e); MEM.on && memEnd(); } }
HOOK.ends.push(tick);

// ---------------------------------------------------------------- the pause menu's Story page (menu.js VIEWS.story): what "done" means
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pairTotal = () => { const s = new Set(); for (let n = 1; n <= 15; n++) { const i = pairForFind(n); if (i != null && i >= 0) s.add(i); } return s.size; };
export const STORY_VIEW = { title: 'Story', sub: () => '',
  html: () => { const pr = exploreProgress(), n = chapterNow(), seen = !!story().end, gl = [...UNLOCK].filter(i => i !== START).length;
    return `<div class="stats"><div><b>${pr.found}<small>/${pr.total}</small></b><span>places</span></div><div><b>${gl}<small>/${pairTotal()}</small></b><span>glasses</span></div><div><b>${seen ? 'Seen' : 'Not yet'}</b><span>ending</span></div></div>`
      + `<h3>Chapters</h3><div class="plist">${CHAPTERS.map(c => { const done = n > c.n, now = n === c.n; return `<div class="pl ${done || now ? 'f' : ''}"><div class="no">${c.n}</div><div><div class="nm">${esc(c.name)}</div><div class="ds">${esc(c.goal)}</div><div class="gl">${done ? 'Done' : now ? 'Now' : ''}</div></div></div>`; }).join('')}</div>`
      + (seen ? `<h3>The end</h3><div class="sets"><button class="set" data-nav data-replay><span class="nm">Watch the ending</span></button></div>` : ''); },
  init: (body, close) => { const b = body.querySelector('[data-replay]'); if (b) b.onclick = () => { if (close) close(); setTimeout(replayEnding, 350); }; } };

window.__mikoStory = { MEM, END, P, story, playMemory, startEnding, replayEnding, chapterNow, chapterCard, MEMORIES, ENDING, SP };/* (tests) */
