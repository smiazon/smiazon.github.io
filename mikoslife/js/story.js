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
import { Body, PEOPLE, seeded, HOOK, SHOWN } from './people.js';
import { flatLook, HEADS, FSET } from './chars2d.js';
import { dog, moveToPose } from './actors.js';
import { STATS, saveProgress } from './progress.js';
import { exploreProgress } from './explore.js';
import { UNLOCK, START, pairForFind } from './glasses.js';
import { setObjective, clearObjective, NAV } from './nav.js';
import { couchArt, hasMitten } from './questend.js';/* (2026-12-28: the blue mitten, the ninth drawing, the sketchbook on the Story page) */
import { open as openBook } from './questbook.js';
import { MEMORIES, TOGETHER, ENDING, CHAPTERS } from './memories.js';
import { ghost, ghostAt, ghostOff } from './mikoghost.js'; import { takePolaroid } from './polaroids.js'; import * as THM from './theme.js';/* (2026-12-26: the three of them, the polaroid, the theme at the door) */
import { tip, learn } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */
import { cineStart, cineHold, cineFlash } from './memcine.js';/* (2026-12-13, the owner: the memory as a film, flowing into the tour) */
import { LORE } from './discovery.js'; import { camClear, camColAt } from './camcol.js';
import { walkHome, HW } from './walkhome.js';/* (2026-12-25: the city signals her back, the ribbon, the door) */
import { hallLight } from './flatlights.js';
import { step as homeStep } from './homelife.js';/* (2026-12-13, the owner: home life after the ending) */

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
body.storyend>*:not(#c):not(#storyend):not(#stline):not(svg):not(script):not(style):not(#qart){opacity:0!important;pointer-events:none!important;transition:opacity .4s}
body.storyend #qart{z-index:46}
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
/* (2026-12-13, the owner: as the hand-drawn portrait has them) Mark: a dark curly mop, dotted stubble, blush, calm heavy-lidded eyes, thin brows, a white
   button-up (collar, placket, a pocket: chars2d.js print 9), his skin a touch more tan. Emily: long dark-brown waves, fair, rosy cheeks, big lashed eyes,
   a small nose, coral lips, a black top with a red trim. face: [eyes, brows, nose, mouth] (chars2d.js faceOf's bits), blush always */
const LOOK = {
  Mark: { kit: 'man', s: 1.0, seed: 51217, pal: [0xe6af86, 0xeeece6, 0xeeece6, 0xeeece6, 0xeeece6, 0xf4f2ec, 0x2a2220, 0x34425a, 0x5c3c28, 0x1a1818], hp: [0x17110d, 0, 0x17110d], hair: ['curly', 'mop', 'crop'], beard: 1, face: [1, 1, 0, 0], pr: 9 },
  Emily: { kit: 'woman', s: 0.98, seed: 80731, pal: [0xf4dccb, 0x181618, 0xb3222c, 0x181618, 0x181618, 0xb3222c, 0x181618, 0x1e1e22, 0x1a1616, 0x1a1616], hp: [0x5a3620, 0, 0x8a5a34], hair: ['wavy', 'long', 'curlylong'], beard: 0, face: [5, 3, 3, 0], lips: 1 } };
const P = { Mark: null, Emily: null };
const peopleReady = () => ['man', 'woman'].every(k => PEOPLE.kits[k]);
function person(who) {
  let b = P[who]; if (b && b.dressed) return b; const L = LOOK[who];
  if (!b) { b = P[who] = new Body(seeded(L.seed), { kit: L.kit, ult: 0, s: L.s, scarf: false, prop: null, glove: false }); b.s = L.s; }
  const fl = flatLook(b, { noB: true, clips: CLIPS }); if (!fl) return b;
  fl.top = 'tee'; fl.bot = 'slim'; fl.pat = (L.pr || 0) << 7; fl.pal = L.pal.slice(); fl.hp = L.hp.slice(); fl.lips = L.lips || 0;
  for (const k of L.hair) { const h = HEADS.findIndex(H => !H.hat && !H.ph && H.k === k); if (h >= 0) { fl.head = h; break; } }/* (the first style there is, in order) */
  const F = L.face; fl.face = (fl.face & ((3 << 6) | (15 << 11))) | F[0] | (F[1] << 3) | (F[2] << 6) | (F[3] << 8) | (1 << 16) | (L.beard << 20);/* (no glasses, earrings, freckles or mole; Mark dotted stubble) */
  b._pd = 0; b.dressed = true; return b; }
/* drawn this frame: k 0..1 how present (1 solid; under it, a memory: chars2d.js flag 8, its strength in the bits above) */
let VCAP;/* (2026-12-28: on the couch their faces stay toward us: Emily, lying on the line between two sides of her drawing, was sometimes seen from behind) */
function put(b, clip, dt, rate, x, y, z, yaw, k = 1, pitch = 0, roll = 0) {
  if (!b || !b.ready) return; b.play(clip, dt, rate); b.vcap = VCAP; if (b.fl) b.fl.flags = k >= 1 ? 0 : 8 + 16 * clamp(Math.round(k * 15), 1, 15);
  if (k <= 0.02) { b.hide(); return; } b.show(x, y, z, yaw, camera.position.distanceTo(_cp.set(x, y, z)), pitch, roll); if (b.fl) b.fl.flags = k >= 1 ? 0 : 8 + 16 * clamp(Math.round(k * 15), 1, 15); }
const _cp = new THREE.Vector3();
const hideBoth = () => { for (const k in P) if (P[k]) { P[k].hide(); P[k].noLegs = false; if (P[k].fl) P[k].fl.flags = 0; P[k].pull = 0; P[k].lookAt = null; P[k].mood = undefined; } blanket(false); };/* (the ending's staging off them: a memory sees them plain) */
const STRIDE = { walk: 1.3, run: 2.6 };

// ---------------------------------------------------------------- a memory at a find
const MEM = { on: false, m: null, p: null, t: 0, T: 0, out: -1, off: 0, x: 0, y: 0, z: 0, fx: 0, fz: 1, rx: 1, rz: 0, said: false, done: null, t0: 0 };
function openAt(x, z, y0) { const c = maskAt(x, z); if (c === M.WATER || c === M.BLD) return false; const y = heightAt(x, z); if (!Number.isFinite(y) || Math.abs(y - y0) > 1.2) return false;
  return !solidAt(x, z, y + 0.9, 0.35) && !solidAt(x, z, y + 0.3, 0.35); }
/* where they stand: the memory's own spot, else a few metres ahead of Miko along the camera's look, on open ground (both of them) */
function spot(m, p, own) {
  const d = dog.pos; let fx = d.x - camera.position.x, fz = d.z - camera.position.z, l = Math.hypot(fx, fz); if (l < 0.3) { fx = Math.sin(dog.yaw); fz = Math.cos(dog.yaw); l = 1; } fx /= l; fz /= l;
  if (m.at) { const yw = m.yaw !== undefined ? (180 - m.yaw) * Math.PI / 180 : Math.atan2(m.at[0] - camera.position.x, m.at[1] - camera.position.z); return { x: m.at[0], z: m.at[1], fx: Math.sin(yw), fz: Math.cos(yw) }; }
  /* (2026-12-26) a find's flash: with the place itself behind them, when it stands far enough off and nothing is built between */
  { const lo = !own && p && LORE[p.id]; if (lo && lo.at) { const ax = lo.at[0] - d.x, az = lo.at[1] - d.z, al = Math.hypot(ax, az); if (al > (lo.r || 4) + 6) { fx = ax / al; fz = az / al; } } }
  /* the lens stands 4 m back from them, low: a way round where nothing is in between */
  const room = (x, z, ux, uz) => { if (own) return true; try { camColAt(x, d.y + 1, z); for (const a of [0.42, 0.12]) { const c = Math.cos(a), s = Math.sin(a), qx = -ux * c + uz * s, qz = -uz * c - ux * s; if (camClear(x, d.y + 1, z, qx, -0.03, qz, 4.3) < 3.9) return false; } } catch (e) {} return true; };
  for (const D of [3.4, 4.4, 2.6, 5.4]) for (const a of own ? [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9] : [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.4, -1.4, 2, -2, 2.6, -2.6, 3.14]) { const c = Math.cos(a), s = Math.sin(a), ux = fx * c + fz * s, uz = -fx * s + fz * c, x = d.x + ux * D, z = d.z + uz * D;
    if (openAt(x, z, d.y) && openAt(x + uz * 0.9, z - ux * 0.9, d.y) && openAt(x - uz * 0.9, z + ux * 0.9, d.y) && room(x, z, ux, uz)) return { x, z, fx: ux, fz: uz }; }
  return { x: d.x + fx * 2.2, z: d.z + fz * 2.2, fx, fz }; }
/* chained from explore.js: the celebration done → this → done() (the postcard, the film's prompt). Never twice for a place */
/* (2026-12-25, the owner: "while the first 14 landmarks show old memories, the 15th holds a fresh scent from this morning") the last place found: its own
   memory first, then this one, solid: the two of them there this morning, before they turned back toward home */
const MORNING = { pose: 'side', k: 1, steps: [['idle', 'idle', 1.8], ['point', 'nod', 2.2], ['walk', 'walk', 2.8, 1.0]], say: ['Emily, this morning', "Let's go home. He'll be waiting"], sayAt: 1.9 };
export function playMemory(p, done, own) {
  if (!own && p && MEMORIES[p.id]) { const s = story(); if (!s.fresh && Object.keys({ ...s.mem, [p.id]: 1 }).length >= exploreProgress().total) { const d0 = done; done = () => { story().fresh = Date.now(); playMemory(p, d0, MORNING); }; } }
  const pool = p && !own ? [MEMORIES[p.id], TOGETHER[p.id]].filter(Boolean) : [], m = own || pool[Math.floor(Math.random() * pool.length)]; if (!m || MEM.on || S.indoor || !peopleReady() || !person('Mark') || !person('Emily')) { if (done) done(); return; }
  const sp = spot(m, p, own); Object.assign(MEM, { on: true, m, p, t: 0, out: -1, off: 0, said: false, done, x: sp.x, z: sp.z, y: heightAt(sp.x, sp.z), fx: sp.fx, fz: sp.fz, rx: sp.fz, rz: -sp.fx, t0: performance.now() });
  /* (2026-12-26) a find's: three seconds and out, whatever its steps add up to; this morning's keeps its own time */const sum = m.steps.reduce((a, s) => a + s[2], 0); MEM.sc = own ? 1 : 3.0 / sum; MEM.T = sum * MEM.sc; MEM.shot = own ? 2 : 0; const go = m.steps.reduce((a, s) => a + (s[3] || 0) * s[2] * MEM.sc, 0); MEM.off = -go / 2;/* (walking across: they start half the way to one side) */
  dog.sitReq = true; holdUp(); addEventListener('keydown', memKey, true);
  cineStart(MEM, p, dog);/* (2026-12-13, the owner: shot like the Tab film, memcine.js) */
  const s = story(); s.mem[p.id] = s.mem[p.id] || Date.now(); saveProgress(); }
function memKey(e) { if (!MEM.on || MEM.t < 1 || MEM.out >= 0) return; if (SKIPK.includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); holdDown(e); } }/* (2026-12-13, the owner: learn-by-doing tips) (Esc stays the menu's: the memory waits under it) */
/* the flash (2026-12-26): a shutter, a warm white pop, and for a third of a second the three of them are really there; that instant is the polaroid */
const FLASH = 1.72;
/* Miko in the memory: himself, as he sits there now, faded like them, at their feet (or between them on the grass), looking up; 'late': only at the end */
function pup(dt, a, fl, pose) { const m = MEM.m, late = m.dog === 'late' ? clamp((MEM.t - 1.4) / 0.25, 0, 1) : 1, { fx, fz, rx, rz } = MEM; let o = [0.62, -0.5], y = Math.atan2(-fx - rx * 0.55, -fz - rz * 0.55);
  if (pose === 'face') { o = [0, -0.42]; y = Math.atan2(-fx + rx * 0.5, -fz + rz * 0.5); } else if (pose === 'hug') o = [0.5, -0.35]; else if (pose === 'sit') o = [0.05, -1.05];
  else if (pose === 'away') { o = [0.66, -0.15]; y = Math.atan2(fx - rx * 0.4, fz - rz * 0.4); } else if (pose === 'side') o = [Math.max(0.2, MEM.off + 0.7), -0.55];
  const x = MEM.x + rx * o[0] + fx * o[1], z = MEM.z + rz * o[0] + fz * o[1], h = heightAt(x, z); ghostAt(x, Number.isFinite(h) ? h : MEM.y, z, y, late * (fl ? 1 : a * 0.62)); }
function memStep(dt) {
  const m = MEM.m; MEM.t += dt; let tt = MEM.t, st = m.steps[m.steps.length - 1]; for (const s of m.steps) { const d = s[2] * MEM.sc; if (tt < d) { st = s; break; } tt -= d; }
  if (MEM.out < 0 && MEM.t >= MEM.T) { MEM.out = 0; MEM.fade = m.k ? 1.3 : 0.8; } if (MEM.out < 0 && holdStep(dt)) { MEM.out = 0; MEM.fade = 0.6; } if (MEM.out >= 0) MEM.out += dt;
  if (!MEM.said && m.say && MEM.t >= (m.k ? m.sayAt ?? 1 : Math.min(0.9, (m.sayAt ?? 1) * MEM.sc)) && MEM.out < 0) { MEM.said = true; say(m.say, Math.max(1800, (MEM.T - MEM.t) * 1000 + 600)); }
  const sp = MEM.out < 0 ? st[3] || 0 : 0; MEM.off += sp * dt;
  const a = Math.min(1, MEM.t / 0.9) * (MEM.out >= 0 ? Math.max(0, 1 - MEM.out / MEM.fade) : 1), fl = !m.k && MEM.t > FLASH && MEM.t < FLASH + 0.34 && MEM.out < 0, k = fl ? 1 : m.k ? (a >= 1 ? 1 : a * 0.7)/* (this morning's: as real as anybody, a ghost only coming and going) */ : a * 0.66 * (1 + 0.12 * Math.sin(MEM.t * 2.6));/* (see-through at its fullest, breathing a little: the shimmer) */
  const { fx, fz, rx, rz } = MEM, pose = m.pose || 'front', yw = (x, z) => Math.atan2(x, z);
  let o = [[-0.33, 0], [0.33, 0]], f = [yw(-fx, -fz) - 0.2, yw(-fx, -fz) + 0.2];/* [across, deep] from the spot, then which way each faces */
  if (pose === 'side') { o = [[MEM.off, 0.3], [MEM.off, -0.3]]; f = [yw(rx, rz), yw(rx, rz)]; }
  else if (pose === 'face' || pose === 'hug') { const h = pose === 'hug' ? 0.19 : 0.42; o = [[-h, 0], [h, 0]]; f = [yw(rx, rz), yw(-rx, -rz)]; }
  else if (pose === 'away') f = [yw(fx, fz) + 0.15, yw(fx, fz) - 0.15];
  else if (pose === 'sit') o = [[-0.4, 0], [0.4, 0]];
  ['Mark', 'Emily'].forEach((w, i) => { const x = MEM.x + rx * o[i][0] + fx * o[i][1], z = MEM.z + rz * o[i][0] + fz * o[i][1], c = st[i], y = heightAt(x, z);
    put(P[w], c, dt, STRIDE[c] && sp ? sp / STRIDE[c] : 1, x, Number.isFinite(y) ? y : MEM.y, z, f[i], Math.min(k, 1) * 0.8); });/* (2026-12-27, the owner: "make it more obvious that mark and emily there is a memory more transparent or something": never more than half there) */
  if (!m.k) pup(dt, a, fl, pose);
  if (!MEM.shot && MEM.t > FLASH && MEM.out < 0) { MEM.shot = 1; cineFlash(); }
  else if (MEM.shot === 1 && MEM.t > FLASH + 0.12) { MEM.shot = 2; const id = MEM.p.id; requestAnimationFrame(() => { const r = window.__miko && window.__miko.renderer; if (r && MEM.on) takePolaroid(id, r.domElement); }); }/* (right after this frame is drawn) */
  clearView();
  if (MEM.out >= 0 && MEM.out >= MEM.fade) memEnd(); }
/* (2026-12-25) nobody walks through their moment: whoever is by the two of them, or between them and the lens, is left out of the picture while it lasts */
function clearView() { const c = camera.position, dx = MEM.x - c.x, dz = MEM.z - c.z, L2 = dx * dx + dz * dz || 1;
  for (const q of [...SHOWN]) { if (q === P.Mark || q === P.Emily || !Number.isFinite(q.px + q.pz)) continue; const u = clamp(((q.px - c.x) * dx + (q.pz - c.z) * dz) / L2, 0, 1), a = q.px - c.x - dx * u, b = q.pz - c.z - dz * u; if (a * a + b * b < 1.7 || (q.px - MEM.x) ** 2 + (q.pz - MEM.z) ** 2 < 5) q.hide(); } }
function memEnd() { if (!MEM.on) return; MEM.on = false; hideBoth(); ghostOff(); hush(); holdUp(); removeEventListener('keydown', memKey, true); if (dog.speed < 0.2) dog.sitReq = false;
  cineHold();/* (2026-12-13: the bars and the black stay for the tour, explore.js) */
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
function homeward(dt) { const n = chapterNow(); if (HW.opened && !THM.themeOn() && !END.on && n === 4) THM.full();/* (2026-12-26, the owner's brief: "swings the door open into the full live swell of the theme") */ if (HW.opened && S.indoor && n === 4 && !END.on) inT = Math.max(inT, 4.1);/* (let in at the door: the ending at once) */ walkHome(dt, n === 4 && !END.on && !MEM.on, () => { const d = window.__miko && window.__miko.dbg; if (d) (d.dipIn || d.walkIn)(); }); if (n !== 4 || END.on) { if (homeSet) homeRoute(false); return; }
  if (!S.indoor) { inT = 0; if (!homeSet || !NAV.obj && !routeApi()) homeRoute(true);
    homeT = chEl.classList.contains('on') || B.contains('discovering') || S.cine ? 0 : homeT + dt; if (homeT > 4) tip('b-home-ending', '{home} takes you straight home', { ttl: 20, ok: () => !S.indoor && chapterNow() === 4 }); return; }
  learn('b-home-ending'); if (homeSet) homeRoute(false);
  /* home first: a moment in, nothing else going on, and they're at the door */
  const busy = (window.__mikoBusy && window.__mikoBusy()) || S.cine || S.menuOpen || S.waking || B.contains('pausemenu') || !B.contains('playing') || (document.getElementById('limbo') && +document.getElementById('limbo').style.opacity > 0.05);
  inT = busy ? Math.min(inT, 0.5) : inT + dt; if (inT > 4.2) startEnding(); }/* (2026-12-13, the owner: "he comes home and then he sees mark and emily come in shortly after": a few seconds home alone first) */

// ---------------------------------------------------------------- the ending
const END = { on: false, t: 0, replay: false, after: false, cam: null, lines: [], skip: -1, climbed: false, cr: -1 };
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const FYo = () => APT.fy || 0;
const W = (u, y, v) => APT.group.localToWorld(new THREE.Vector3(u, FYo() + y, v));
const yawL = (u, v, du, dv) => { const a = W(u, 0, v), b = W(u + du, 0, v + dv); return Math.atan2(b.x - a.x, b.z - a.z); };
/* the flat's spots (its u, v metres): the hall facing the front door; the couch's seat (its back at u 6.96, facing the TV, -u) */
/* (2026-12-13, the owner: "they both are sorta choppy and like are overlapping") one after the other through the door, side by side in the hall, never in
   line from the lens. On the couch Mark sits at the doorway end; Emily lies along it under a blanket, feet toward him, head up on the far arm; Miko's
   place between them (emily: her feet [u, v, height of her middle there]; mikoIn: where she creeps up from) */
const SP = { mikoHall: [3.12, 1.55], emIn: [[2.7, -1.5], [2.62, 1.12]], mkIn: [[3.02, -1.9], [3.36, 0.42]], mark: [6.4, 7.5], emily: [6.42, 8.2, 0.6], mikoFloor: [5.92, 8.05], mikoIn: [6.18, 7.74], mikoSeat: [6.27, 0.52, 7.93],
  camA: [2.75, 1.1, 3.7, 2.92, 0.9, 0.0], camB: [4.0, 1.95, 8.25, 6.4, 0.68, 8.17] };/* (2026-12-28: higher and nearer. From 1.5 m the teddy on the table hid Miko on the floor) */
const T_DOOR = 7.4, T_LINE = 8.6, DL = 2.7;
/* (2026-12-28) with the mitten found: what is left of it is seen, once Miko is on her way up between them */
const MIT_LINES = [['Emily', 'Is that my mitten?'], ['Mark', 'It was']];
const couchLines = () => { const L = ENDING.couch; return hasMitten() ? [...L.slice(0, -1), ...MIT_LINES, L[L.length - 1]] : L; };
export function startEnding(o = {}) {
  if (END.on || !APT.group || !APT.toLocal || !S.indoor || !peopleReady() || !person('Mark') || !person('Emily')) return false;
  Object.assign(END, { on: true, t: -0.7, replay: !!o.replay, after: false, skip: -1, climbed: false, crept: false, crawlK: 0, sideK: 0, ph: 'black', said: -1, cr: -1 }); for (const k in P) if (P[k]) { P[k]._yw = undefined; P[k].pull = 0; P[k].mood = undefined; P[k].lookAt = null; }
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  holdUp(); S.cine = true; S.keyGate = e => { if (S.menuOpen || B.contains('pausemenu')) return false; if (END.t > 2 && END.skip < 0) holdDown(e, true); return e.code !== 'Escape'; };/* (2026-12-13, the owner: learn-by-doing tips) a held Enter, Space or Esc skips, no other key */
  endEl.classList.add('on'); endEl.querySelector('.veil').style.opacity = 0; B.add('storyend'); requestAnimationFrame(() => endEl.classList.add('in'));
  console.info('[story] the ending', END.replay ? '(again)' : ''); return true; }
function endCam(cam) { const c = END.cam; if (!c) return; const k = END.ph === 'couch' ? ease(clamp((END.t - T_DOOR) / 26, 0, 1)) : ease(clamp(END.t / T_DOOR, 0, 1));
  const p = W(c[0] + (END.ph === 'couch' ? 0.35 * k : 0.12 * k), c[1] - (END.ph === 'couch' ? 0.08 * k : 0), c[2]), l = W(c[3], c[4], c[5]);
  if (END.ph === 'couch') { const want = END.climbed && !END.crept ? 1 : 0; END.sideK = (END.sideK || 0) + (want - (END.sideK || 0)) * 0.035; const k2 = END.sideK * END.sideK * (3 - 2 * END.sideK);
    if (k2 > 0.001) { p.lerp(W(5.3, 1.1, 8.9), k2); l.lerp(W(6.35, 0.72, 7.86), k2); } }/* (2026-12-13, the owner: her slow creep seen from the side, then back to all three) */
  cam.position.copy(p); cam.lookAt(l); cam.fov = innerWidth < innerHeight ? 64 : 50; if (END.ph === 'couch') { const hw = 1.85 - 0.45 * (END.sideK || 0), dd = Math.hypot(p.x - l.x, p.z - l.z) || 2; cam.fov = Math.min(84, Math.max(cam.fov, 2 * Math.atan(hw / dd / Math.max(0.3, innerWidth / innerHeight)) * 180 / Math.PI)); }/* (all three in: Mark, Miko, Emily's head on the arm) *//* (a tall window: wider, so both of them stay in) */ cam.near = 0.05; cam.updateProjectionMatrix(); }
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
    /* (2026-12-13: eased in and out, the legs at the kit's own stride for the speed they have this frame, so the feet never skate; the turn to Miko eased) */
    const walk = (b, path, t0, sp, endClip) => { const [a, z] = path, L = Math.hypot(z[0] - a[0], z[1] - a[1]), Tw = L / sp * 1.25, f = clamp((t - t0) / Tw, 0, 1), e = f * f * (3 - 2 * f), u = a[0] + (z[0] - a[0]) * e, v = a[1] + (z[1] - a[1]) * e, p = W(u, 0, v);
      const vel = L * 6 * f * (1 - f) / Tw, moving = vel > 0.12, K = PEOPLE.kits[b.kit], st = (K && K.stride || 0.94) * (b.s || 1);
      const want = t < t0 || f < 0.97 ? yawL(u, v, z[0] - a[0], z[1] - a[1]) : yawL(u, v, SP.mikoHall[0] - u, SP.mikoHall[1] - v); b._yw = b._yw === undefined || t < t0 ? want : b._yw + Math.atan2(Math.sin(want - b._yw), Math.cos(want - b._yw)) * Math.min(1, dt * 5);
      b.lookAt = f > 0.5 ? dog.pos : null; put(b, moving ? 'walk' : t < t0 ? 'idle' : endClip, dt, moving ? vel / st : 1, p.x, p.y, p.z, b._yw); };
    walk(P.Emily, SP.emIn, 1.1, 0.95, t > 4.4 && t < 6.2 ? 'wave' : 'idle'); walk(P.Mark, SP.mkIn, 2.3, 0.9, t > 5.6 ? 'stretch' : 'idle');
    if (crossed(2.9)) END.hall = hallLight(true);/* (2026-12-28: Emily finds the switch by the door as she comes in: the hall was near black at night) */
    if (crossed(4.3)) say(ENDING.door, ENDING.door2 ? 1650 : 2600); if (ENDING.door2 && crossed(6.0)) say(ENDING.door2, 1500);/* (2026-12-13, the owner: both greet her) */
    if (t >= T_DOOR) {/* the couch: they're sitting, Miko on the floor in front, looking up at them */END.ph = 'couch'; END.cam = SP.camB; S.doorWant = false; hallBack(); hush(); THM.soft();/* (under their voices) */ placeMiko(SP.mikoFloor[0], SP.mikoFloor[1], 6.5, 8.15); }
    return; }
  if (END.ph === 'couch') {
    const L = couchLines(), i = Math.floor((t - T_LINE) / DL), cl = ENDING.climb ?? 5, tArt = T_LINE + L.length * DL + 0.6, art = hasMitten() ? 9.4 : 0, tEnd = T_LINE + L.length * DL + 1.2 + art;
    if (art && crossed(tArt)) couchArt();/* (the drawing over the three of them, then the cards) */
    if (t < T_DOOR + 0.8) veil(1 - (t - T_DOOR) / 0.8); else if (END.cr < 0) veil(0);
    if (i >= 0 && i < L.length && i !== END.said) { END.said = i; say(L[i], DL * 1000 - 250); }
    /* Miko: (2026-12-13, the owner: "miko should SLOWLY crawl in the middle") from the line before the climb line, belly low: a slow creep to the seat, a
       soft scramble up, a long creep in between them, a turn, then curled up asleep */
    if (!END.climbed && i >= cl - 1) { END.climbed = true; creep(); }
    if (END.climbed) { dog.sitReq = false; if (END.crept) dog.curlWant = true; } else { dog.sitReq = true; dog.yaw = yawL(SP.mikoFloor[0], SP.mikoFloor[1], 1, 0.15); }
    dog.crawl = (dog.crawl || 0) + ((END.climbed && !END.crept ? END.crawlK : 0) - (dog.crawl || 0)) * Math.min(1, dt * 3);
    const spk = i >= 0 && i < L.length ? L[i][0] : '', after = t > tEnd - 0.6, laugh = i === 2;
    const clip = w => after ? 'doze' : spk === w ? 'sitTalk' : laugh && w === 'Mark' ? 'sitLaugh' : t < T_LINE ? 'sit' : 'sitNod';
    /* where they look and how: at whoever is talking, at Miko once she's coming up; softer as it goes on, asleep at the end */
    const mk = P.Mark, em = P.Emily, onMiko = END.climbed, tender = i >= 4;
    mk.lookAt = onMiko && spk !== 'Mark' ? dog.pos : headAt('Emily'); em.lookAt = onMiko && spk !== 'Emily' ? dog.pos : headAt('Mark');
    for (const [b, w] of [[mk, 'Mark'], [em, 'Emily']]) b.mood = after ? 6 : spk === w ? undefined : tender || onMiko ? 2 : undefined;
    seat(dt, clip);
    /* the soft cards over them asleep, then back to the game */
    const C = ENDING.credits || [], cT = tEnd + 1.5, k = Math.floor((t - cT) / 3.4);
    if (t >= cT) { END.cr = 1; veil(Math.min(0.5, (t - cT) / 1.5)); const cr = endEl.querySelector('.cr');
      if (k < C.length) { if (cr.dataset.k !== String(k)) { cr.dataset.k = String(k); cr.classList.remove('on'); setTimeout(() => { if (!END.on) return; cr.querySelector('.n').textContent = C[k][0]; cr.querySelector('.s').textContent = C[k][1] || ''; cr.classList.add('on'); }, k ? 500 : 0); }
        if ((t - cT) % 3.4 > 2.9) cr.classList.remove('on'); }
      else { cr.classList.remove('on'); veil(Math.max(0, 0.5 - (t - cT - C.length * 3.4) / 1.2)); if (t - cT - C.length * 3.4 > 1.2) endFinish(); } } } }
/* the two of them on the couch (also after the ending, dozing, till Miko goes out) */
/* (2026-12-13, the owner: "marks legs should look like they are sitting and not going through the couch", "emily should be laying down with the blanket over
   her") Mark: hips on the seat (its top 0.52, his 0.56), thighs out over the front edge, shins down to the floor; drawn 0.36 m nearer the lens (chars2d.js
   pull) so his shins are in front of the seat's face, not inside it. Emily: her sitting-curled picture laid on its side along the seat, feet toward him,
   head up on the far arm (80 degrees over), under the blanket */
const headAt = w => w === 'Mark' ? W(SP.mark[0], 1.25, SP.mark[1]) : W(SP.emily[0] - 0.05, SP.emily[2] + 0.2, SP.emily[1] + 1.05);
function seat(dt, clip) { VCAP = 1; const a = SP.mark, b = SP.emily, pa = W(a[0], 0, a[1]), pb = W(b[0], b[2], b[1]), y = yawL(a[0], a[1], -1, 0);
  P.Mark.pull = 0.9;/* (0.36 left his far leg inside the sofa) */ put(P.Mark, clip('Mark'), dt, 1, pa.x, pa.y, pa.z, y + 0.08);
  const o = W(b[0], 0, b[1]), hv = W(b[0], 0, b[1] + 1); const lx = Math.cos(y), lz = -Math.sin(y), r = -(lx * (hv.x - o.x) + lz * (hv.z - o.z)) > 0 ? 1.47 : -1.47;
  P.Emily.noLegs = true;/* (2026-12-29) */ P.Emily.pull = 0.2; put(P.Emily, clip('Emily'), dt, 1, pb.x, pb.y, pb.z, y, 1, 0, r); blanket(true); VCAP = undefined; P.Mark.vcap = P.Emily.vcap = undefined; }
/* the blanket over her: a soft knit, flat-shaded, draped from the back cushion over her to the seat's front edge and a little down it; one mesh, kept */
let BLK = null;
function blanket(on) { if (!on) { if (BLK) BLK.visible = false; return; } if (!APT.group) return;
  if (!BLK || BLK.parent !== APT.group) { if (BLK) { BLK.parent && BLK.parent.remove(BLK); BLK.geometry.dispose(); BLK.material.dispose(); }
    /* (2026-12-13, the owner: "make the blanket softer") a puffy knit over her: across the seat a rounded edge, the front spilling over the seat's
       edge in soft folds, puffed over her legs and hips, the ends rounded down onto the cushion, the near corner flopped toward Miko; smooth
       normals, knit ribs in the vertex colour, a light fuzzy rim in the shader */
    const e = SP.emily, v0 = e[1] - 0.08/* (2026-12-28: was 0.24; the room between them is Miko's, the blanket is drawn 32 cm nearer and hid her asleep) */, v1 = e[1] + 0.72, NV = 46, NU = 22, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const pos = [], col = [], idx = [], c0 = new THREE.Color(0x56769f), c1 = new THREE.Color(0x46628a), c2 = new THREE.Color(0xf0e4cc);
    for (let i = 0; i <= NV; i++) { const a = i / NV, v = v0 + (v1 - v0) * a, tp = sm(0, 0.22, a) * sm(0, 0.14, 1 - a), flop = 1 - sm(0, 0.2, a),
        bump = (0.11 + 0.09 * sm(0.3, 0.95, a) + 0.03 * Math.exp(-(((a - 0.3) / 0.08) ** 2))) * tp;
      for (let j = 0; j <= NU; j++) { const b = j / NU; let u, y;
        if (b < 0.3) { const k = b / 0.3, hl = (0.13 + 0.06 * Math.sin(v * 9.0 + 1.3)) * (0.06 + 0.94 * Math.pow(tp, 0.8)); u = 6.1 - 0.012 * Math.sin(v * 31) * (1 - k) - 0.03 * flop * (1 - k); y = 0.49 - hl * (1 - k) ** 1.4; }/* the spill down the seat's front, in folds */
        else if (b < 0.42) { const k = (b - 0.3) / 0.12, an = Math.PI * (1 - 0.5 * k); u = 6.17 + 0.07 * Math.cos(an); y = 0.49 + 0.07 * Math.sin(an) * (0.5 + 0.5 * tp); }/* the rounded edge */
        else { const k = (b - 0.42) / 0.58; u = 6.17 + 0.6 * k; const w = Math.exp(-(((u - 6.4) / 0.2) ** 2)); y = 0.53 + (0.03 + bump * w) * (0.25 + 0.75 * tp) * (1 - 0.6 * sm(0.75, 1, k)); }/* over her, down to the back cushion */
        y += (0.008 * Math.sin(v * 19 + u * 11) + 0.006 * Math.sin(v * 37 - u * 23)) * tp; if (flop > 0 && b >= 0.3) { u -= 0.05 * flop * (1 - b); }
        pos.push(u, FYo() + y, v); const rib = i % 2 ? 0.93 : 1, st = a > 0.93 || a < 0.05 ? c2 : (i % 8 === 3 || i % 8 === 4 ? c1 : c0); col.push(st.r * rib, st.g * rib, st.b * rib); } }
    for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) { const p = i * (NU + 1) + j, q = p + NU + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    BLK = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); BLK.name = 'story-blanket';
    BLK.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz*=max(0.05,1.0-0.32/length(mvPosition.xyz));gl_Position=projectionMatrix*mvPosition;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*0.45*pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),2.0);\n#include <opaque_fragment>'); };/* (drawn 32 cm nearer, the same on screen, over her legs; the fuzzy light rim of a knit) */
    APT.group.add(BLK); }
  BLK.visible = true; }
/* Miko's creep (moveToPose legs, each slow; dog.crawl, miko.js, keeps her belly low): to the seat's edge, up, in between them, round, then she curls up */
function creep() { const f = SP.mikoFloor, n = SP.mikoIn, s = SP.mikoSeat, at = (u, y, v) => W(u, y, v), Y = (u, v, du, dv) => yawL(u, v, du, dv);
  END.crept = false; END.crawlK = 1; dog.sitReq = false; dog.curlWant = false;
  const p1 = at(f[0] + 0.03, 0, n[1]), p2 = at(n[0], s[1], n[1]), p3 = at(s[0], s[1], s[2]);
  moveToPose(p1.x, p1.y, p1.z, Y(f[0], f[1], 1, 0), { d: 1.4, noArc: true, done: () => { if (!END.on) return; END.crawlK = 0.55;
    moveToPose(p2.x, p2.y, p2.z, Y(n[0], n[1], 1, 0.75), { d: 1.2, done: () => { if (!END.on) return; END.crawlK = 1;
      moveToPose(p3.x, p3.y, p3.z, Y(n[0], n[1], s[0] - n[0], s[2] - n[1]), { d: 3.8, noArc: true, done: () => { if (!END.on) return; END.crawlK = 0.4;
        moveToPose(p3.x, p3.y, p3.z, Y(s[0], s[2], -1, 0.35), { d: 1.3, noArc: true, done: () => { END.crept = true; dog.crawl = 0; } }); } }); } }); } }); }
/* the hall as it was */
function hallBack() { if (END.hall === false) hallLight(false); END.hall = null; }
function endFinish() { hallBack();
  if (!END.on) return; END.on = false; if (THM.themeOn()) THM.resolve(); hush(); holdUp(); S.doorWant = undefined; if (S.camOverride === endCam) S.camOverride = null; S.keyGate = null; S.cine = false;
  B.remove('storyend'); endEl.classList.remove('in'); const cr = endEl.querySelector('.cr'); cr.classList.remove('on'); delete cr.dataset.k; veil(0); setTimeout(() => { if (!END.on) endEl.classList.remove('on'); }, 900);
  if (!END.climbed || !END.crept) { const s = SP.mikoSeat; placeMiko(s[0], s[2], s[0] - 1, s[2], s[1]); END.climbed = END.crept = true; }/* (skipped: she's up there anyway) */
  dog.crawl = 0; for (const k in P) if (P[k]) { P[k].noLegs = false; P[k].pull = 0; P[k].lookAt = null; P[k].mood = undefined; } blanket(false);/* (home life, homelife.js, may take them on from here: the couch's staging off them; the dozing below puts it back) */
  END.after = true; END.afterAt = dog.pos.clone(); dog.curlWant = true;
  try { window.__miko.setCam(dog.yaw, 0.5, 2.6); window.__miko.camFree(); } catch (e) {} S.camEase = 1.6;/* (out in the room, a little above them, looking back at the couch: the three of them together. Behind her the wall is a hand away and the lens sat between their heads) */
  if (!END.replay) { const s = story(); s.end = Date.now(); s.ch = 5; saveProgress(); }
  dispatchEvent(new Event('miko-ending'));
  /* (2026-12-14, the owner) then the end credits: the pre-credits on paper with the guitar, the roll over the film with the song; "Keep walking" comes back here, on the couch (menu.js playCredits) */
  setTimeout(() => import('./menu.js').then(m => m.playCredits()).catch(() => {}), 1200); }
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
    else if (homeStep(dt, END, person)) {}/* (2026-12-13, the owner: home life after the ending: Mark and Emily live in the flat, js/homelife.js; false out of the flat, then the line below hides them) */
    else if (END.after) { if (!S.indoor) { END.after = false; hideBoth(); } else { P.Mark.mood = P.Emily.mood = 6; P.Mark.lookAt = P.Emily.lookAt = null; seat(dt, () => 'doze'); if (END.afterAt && dog.pos.distanceTo(END.afterAt) < 0.35 && dog.speed < 0.15) dog.curlWant = true; } }
    dog.noSink = !!((END.on && END.crept) || END.after);/* (2026-12-13, the owner: Miko seen curled up between them, on the cushion) */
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
      + `<h3>Sketchbook</h3><div class="sets"><button class="set" data-nav data-book><span class="nm">Open the sketchbook</span></button></div>`
      + (seen ? `<h3>The end</h3><div class="sets"><button class="set" data-nav data-replay><span class="nm">Watch the ending</span></button></div>` : ''); },
  init: (body, close) => { const b = body.querySelector('[data-replay]'); if (b) b.onclick = () => { if (close) close(); setTimeout(replayEnding, 350); }; const k = body.querySelector('[data-book]'); if (k) k.onclick = () => { if (close) close(); setTimeout(() => openBook(), 350); }; } };

/* for the opening's film (homecoming.js, 2026-12-29): the couch as the ending has it, the blanket, a place for Miko, the ring that fills while a key is held to skip */
export const COUCH = { seat, blanket, headAt, placeMiko, SP, W, yawL, holdDown, holdUp, holdStep, person, ready: peopleReady };
window.__mikoStory = { MEM, END, P, story, playMemory, startEnding, replayEnding, chapterNow, chapterCard, MEMORIES, ENDING, SP };/* (tests) */
