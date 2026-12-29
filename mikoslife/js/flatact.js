// ============================================================================
//  Home, things to do, and choosing which (2026-12-01). The flat is small: from one spot Miko can reach the water bowl and the paintings
//  over it, the sink and the toilet, the washer and the dryer stacked on it, the bed, the book and the TV. So every X target is a
//  candidate with a point in the room (u, y over the floor, v), a reach, and a size; the one X uses is the best by
//    how near it is (its own measure, d / reach)  +  how squarely Miko faces it  +  how near the middle of the view it is
//    +  height: things up high (over 1.2 m) only win once she looks up: standing still facing them (1.2 s), the player tilting
//       the camera low, or Tab picking one; then the camera's gaze rises to it (main.js S.aim / S.aimW) and low things give way.
//  Tab steps to the next nearby one (the prompt says "Tab next" when there are two or more); a thin bracket of paper corners
//  sits round the chosen thing in the view. Touch: the action button wears the chosen one's words, so it follows the same choice.
//  addInteraction() lets other modules (the lights, the computers, the opening) put their own things in the same choice; choose()
//  takes any list of candidates in the flat's frame, so the town could use it later.
//  The things themselves: both toilets flush; the three taps run; a bath bomb in the tub, once a visit; the washer and the dryer;
//  the paintings over the bowls looked at closely; the lava lamp stared into; the book on Mark's bedside table read.
// ============================================================================
import { S, THREE, camera, clamp, damp, angDiff, groundAt, solidAt } from './core.js';
import { APT } from './world.js';
import { dog, spawn, fx, softFx, moveToPose } from './actors.js';
import { AU, recPlay, recBuf, recSeq, MBOX, muffle, occIn } from './audio.js';
import { FURN, onBed } from './homefurn.js';
import { has as hasMedia } from './media.js';
import { GT, startGuitar, stopGuitar, guitarKey } from './guitar.js';/* (2026-12-25, the owner: "play acoustic guitar, bass or electric guitar") */
import { floorCam } from './guitarfloor.js';
import { pickLine } from './pickline.js';/* the hand-drawn line round the chosen thing */

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Vector3(), _t = new THREE.Vector3();
const W = (u, y, v, o = new THREE.Vector3()) => APT.group.localToWorld(o.set(u, APT.fy + y, v));
const PI = Math.PI;
/* into place for a thing (2026-12-01): Miko walks to its spot (st: [u, v] on the floor, or [u, v, y] up on something) and turns to face it
   (fc: [u, v]) in 0.3-0.6 s, actors.js moveToPose; a spot too far, or where she wouldn't fit, and she only turns. The thing works at once */
const _g = new THREE.Vector3();
export function goTo(st, fc, o = {}) { if (!APT.group) return null; const p = dog.pos; let x = p.x, y = p.y, z = p.z;
  if (st) { W(st[0], st.length > 2 ? st[2] : 0, st[1], _g); const gy = st.length > 2 ? _g.y : groundAt(_g.x, _g.z, p.y + 0.1, 0.07), dd = Math.hypot(_g.x - p.x, _g.z - p.z);
    if (dd < (o.far || 1.3) && (o.trust || !solidAt(_g.x, _g.z, gy + 0.12, 0.1))) { x = _g.x; z = _g.z; y = gy; } }
  let yaw = dog.yaw; if (fc) { W(fc[0], 0, fc[1], _g); if (Math.hypot(_g.x - x, _g.z - z) > 0.05) yaw = Math.atan2(_g.x - x, _g.z - z); }
  if (Math.hypot(x - p.x, z - p.z) < 0.04 && Math.abs(y - p.y) < 0.03 && Math.abs(angDiff(dog.yaw, yaw)) < 0.12) { if (o.done) o.done(); return null; }
  return moveToPose(x, y, z, yaw, o); }

// ---------------------------------------------------------------- the choice
// a candidate: { k, label, d (its own nearness measure), r (reach: d < r to be offered), p: [u, y, v] (the thing), size (m, the bracket),
// hi (up high: defaults to p[1] > 1.2), use() (optional: else home.js's own), box (optional: the room its line is cut from, pickline.js) }
export const PICK = { cur: null, list: [], look: 0, man: null, manAt: new THREE.Vector3(), k: null };
S.aim = new THREE.Vector3(); S.aimW = 0;
/* (2026-12-13, the owner: "its too intense in the apartment, lets reduce the snapping to thing movement, sometimes its hard to move or
   talk to emily and mark") softer: a shorter reach, things behind her drop away while she walks, a new pick has to lead a moment before
   it takes over, Mark and Emily come first when they're close, and the gaze only rises once she has stopped, never as far.
   And a first play offers nothing but what the opening has shown so far (firstplay.js fpAllow) */
const moving = () => dog.speed > 0.5 || !!dog.mv;
export function choose(C, dt = 0) {
  const P = PICK; let hiFaced = false; const FP = window.__mikoFP;
  if (FP && C.length) C = FP.allow(C);
  if (C.length) { const mv = moving(), fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw);
    C = C.filter(c => { if (/^talk_/.test(c.k) || c.k === P.man) return true; if (c.d >= c.r * 0.85) return false;/* (a little nearer than before) */
      if (!mv || c.d < 0.35) return true; const w = W(c.p[0], c.p[1], c.p[2], _t), dx = w.x - dog.pos.x, dz = w.z - dog.pos.z, dd = Math.hypot(dx, dz) || 1; return (dx * fx + dz * fz) / dd > -0.1; }); }/* (walking: what's behind her lets go) */
  if (!C.length) { P.cur = null; P.list = C; P.man = null; P.k = null; P.look = damp(P.look, 0, 5, dt); S.aimW = damp(S.aimW, 0, 4, dt); return null; }
  const fx0 = Math.sin(dog.yaw), fz0 = Math.cos(dog.yaw);
  for (const c of C) { const w = c.w = W(c.p[0], c.p[1], c.p[2], c.w), dx = w.x - dog.pos.x, dz = w.z - dog.pos.z, dd = Math.hypot(dx, dz), fa = dd < 0.22 ? 1 : (dx * fx0 + dz * fz0) / dd;
    _v.copy(w).project(camera); const scr = _v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05 ? 1.2 : Math.min(1.2, Math.hypot(_v.x, _v.y * 0.75));
    if (c.hi === undefined) c.hi = c.p[1] > 1.2; c.fa = fa; if (c.hi && fa > 0.6 && c.d < c.r * 0.95) hiFaced = true;
    c.s = c.d / c.r + 0.4 * (1 - fa) + 0.3 * scr + (c.hi ? 0.7 * (1 - P.look) : 0.4 * P.look) - (c.k === P.k ? 0.18 : 0) - (/^talk_/.test(c.k) ? (c.d < 1.15 ? 0.6 : 0.25) : 0); }/* (the one already chosen holds a little: no flicker between two) (2026-12-13: Mark and Emily first) */
  C.sort((a, b) => a.s - b.s); const seen = new Set(); C = C.filter(c => !seen.has(c.k) && seen.add(c.k));/* (one per thing: both TVs are 'tv') */
  if (P.man && (!C.some(c => c.k === P.man) || dog.pos.distanceTo(P.manAt) > 0.7)) P.man = null;/* (Tab's pick holds until she walks off) */
  let cur = (P.man && C.find(c => c.k === P.man)) || C[0]; const pitchUp = (S.camPitch ?? 1) < 0.05, mv = moving();
  /* (2026-12-13) a new best has to lead a moment (longer on the move) before the prompt and the corners go to it */
  { const held = !P.man && P.k && cur.k !== P.k && !/^talk_/.test(cur.k) ? C.find(c => c.k === P.k) : null;
    if (held) { if (P.pk !== cur.k) { P.pk = cur.k; P.pt = 0; } P.pt += dt; if (P.pt < (mv ? 0.5 : 0.22)) cur = held; else P.pk = null; } else P.pk = null; }
  const want = (P.man ? cur.hi : hiFaced && !mv && ((dog.idleT > 1.8 && dog.speed < 0.2) || pitchUp)) ? 1 : 0;
  P.look = damp(P.look, want, want ? 1.4 : 5, dt);
  if (cur.hi) S.aim.copy(cur.w); S.aimW = damp(S.aimW, cur.hi && !mv && !(FP && FP.gate()) ? Math.max(P.look, P.man ? 1 : 0) * 0.6 : 0, want ? 1.6 : 4, dt);/* (softer, and never while she walks) */
  P.cur = cur; P.k = cur.k; P.list = C; return cur; }
export function nextPick() { const C = PICK.list; if (C.length < 2) return false; const P = PICK;/* (Tab steps round a ring fixed at the first press, so it never ping-pongs as the scores move) */
  if (!P.man || !P.ring) P.ring = C.map(c => c.k); for (const c of C) if (!P.ring.includes(c.k)) P.ring.push(c.k);
  let j = P.ring.indexOf(P.k), n = null; for (let s = 1; s <= P.ring.length && !n; s++) n = C.find(c => c.k === P.ring[(j + s) % P.ring.length]);
  PICK.man = n.k; PICK.manAt.copy(dog.pos); PICK.cur = n; PICK.k = n.k; blip(1400, 0.03, 0.025); return true; }
// the registry: other modules' things, offered beside home.js's own. def: { k, label (string or fn), near(L) → d or null, r, p ([u, y, v] or fn(L)), size, hi, use() }
const REG = [];
export const allThings = () => REG;/* (focusmode.js: what there is to touch in the flat) */
export function addInteraction(def) { const i = REG.findIndex(d => d.k === def.k); if (i >= 0) REG[i] = def; else REG.push(def); return def; }
export function removeInteraction(k) { const i = REG.findIndex(d => d.k === k); if (i >= 0) REG.splice(i, 1); }
function regCands(L, C) { for (const d of REG) { if (d.ok && !d.ok(L)) continue; const dd = d.near(L); if (dd === null || dd === undefined || dd >= d.r) continue;
  C.push({ k: d.k, d: dd, r: d.r, label: typeof d.label === 'function' ? d.label(L) : d.label, p: typeof d.p === 'function' ? d.p(L) : d.p, size: d.size || 0.4, hi: d.hi, use: d.use, box: typeof d.box === 'function' ? d.box(L) : d.box }); } }

// the bracket round the chosen thing: four paper corners, eased to it
const css = document.createElement('style'); css.textContent = `
#actmark{position:fixed;left:0;top:0;width:60px;height:60px;pointer-events:none;z-index:5;opacity:0;transition:opacity .25s var(--ek-ease,ease),width .2s,height .2s;will-change:transform}
#actmark.on{opacity:.9}
#actmark i{position:absolute;width:11px;height:11px;border:0 solid #efebe2;filter:drop-shadow(0 0 1.5px rgba(20,18,15,.7))}
#actmark i:nth-child(1){left:0;top:0;border-width:1.5px 0 0 1.5px}#actmark i:nth-child(2){right:0;top:0;border-width:1.5px 1.5px 0 0}
#actmark i:nth-child(3){left:0;bottom:0;border-width:0 0 1.5px 1.5px}#actmark i:nth-child(4){right:0;bottom:0;border-width:0 1.5px 1.5px 0}
#homeprompt[data-alt]::after{content:attr(data-alt);display:inline-block;margin-left:12px;padding-left:12px;border-left:1px solid var(--ek-rule-2,rgba(0,0,0,.3));font:500 11px/22px var(--ek-sans,sans-serif);letter-spacing:.02em;color:var(--ek-ink-2,#5f5a52)}
#flatcap{position:fixed;left:6vw;bottom:9vh;z-index:6;pointer-events:none;opacity:0;transition:opacity 1.2s;background:var(--ek-sheet,#efebe2);color:var(--ek-ink,#1f1d1a);padding:12px 18px 11px;border:1px solid var(--ek-rule);box-shadow:var(--ek-slip);border-radius:2px;text-shadow:var(--ek-press)}
#flatcap .n{font:italic 300 min(4.4vw,32px)/1.1 var(--ek-serif,Georgia)}#flatcap .k{margin-top:7px;font:500 11px var(--ek-sans,sans-serif);letter-spacing:.1em;color:var(--ek-ink-2)}
body.tvfocus #actmark,body.menuon #actmark,body.pausemenu #actmark{visibility:hidden}
`; document.head.appendChild(css);
const mark = document.createElement('div'); mark.id = 'actmark'; mark.innerHTML = '<i></i><i></i><i></i><i></i>'; document.body.appendChild(mark);
const MK = { x: 0, y: 0, s: 60, on: false };
export function showPick(c, on, dt) {
  pickLine(on ? c : null);
  if (!on || !c || !c.w || moving()) { if (MK.on) { mark.classList.remove('on'); MK.on = false; } return; }/* (2026-12-13, the owner: less snapping: no corners chasing things while she walks past them; the prompt stays) */
  _v.copy(c.w).project(camera); if (_v.z > 1 || Math.abs(_v.x) > 1.2 || Math.abs(_v.y) > 1.2) { if (MK.on) { mark.classList.remove('on'); MK.on = false; } return; }
  const x = (_v.x * 0.5 + 0.5) * innerWidth, y = (0.5 - _v.y * 0.5) * innerHeight, dist = Math.max(0.3, camera.position.distanceTo(c.w)),
    s = clamp((c.size || 0.4) / dist * (innerHeight / 2) / Math.tan(camera.fov * PI / 360), 26, Math.min(260, innerHeight * 0.45)), k = MK.on ? 1 - Math.exp(-dt * 14) : 1;
  MK.x += (x - MK.x) * k; MK.y += (y - MK.y) * k; MK.s += (s - MK.s) * k;
  mark.style.transform = `translate(${(MK.x - MK.s / 2).toFixed(1)}px,${(MK.y - MK.s / 2).toFixed(1)}px)`; mark.style.width = mark.style.height = MK.s.toFixed(0) + 'px';
  if (!MK.on) { mark.classList.add('on'); MK.on = true; } }

// ---------------------------------------------------------------- sounds (made here: filtered noise and soft tones into the sfx bus, through the flat's walls: audio.js occIn)
function out() { const c = AU.ctx; return c && AU.on && AU.noise && AU.sfx ? c : null; }
function hush(c, t0, dur, type, f0, f1, q, peak, att, dest = AU.sfx) { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = AU.noise; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(dest); s.start(t0, Math.random() * 2); s.stop(t0 + dur + 0.05); }
function tone(c, t0, f, dur, peak, type = 'sine', f1 = f, dest = AU.sfx) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.03, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05); }
function blip(f, d, g) { const c = out(); if (!c) return; if (recPlay('click', { vol: g * 1.6, rate: f > 1500 ? 1.2 : 1, vary: 0.04 })) return; tone(c, c.currentTime, f, d, g, 'triangle'); }
const near = w => 1 / (1 + Math.max(0, dog.pos.distanceTo(w) - 0.5) ** 2 * 0.5);/* (softer across the flat) */
const room = w => { if (!APT.toLocal) return AU.sfx; const [u, v] = APT.toLocal(w.x, w.z); return occIn(u, v); };/* (its room's way to her ears) */
/* (2026-12-21) the running ones recorded too, each a seamless loop (0.06 s of wrap at each end): the washer and the dryer from a real machine, the lava lamp's
   hum from a fridge's, low-passed (BigSoundBank CC0, audio/free/sfx); k: each one's level against the made one's */
const RLOOP = { tap: 'taprun', washer: 'washer', dryer: 'dryer', calm: 'fridgehum' }, RK = { washer: 0.6, dryer: 0.6, calm: 0.5 };
// a sound that runs (a tap, a machine, the lamp's hum): a looping noise through a filter, maybe a hum under it, its level eased each frame
function loopSnd(kind, at) { const c = out(); if (!c) return null; const g = c.createGain(); g.gain.value = 0; g.connect(at ? occIn(at[0], at[1]) : AU.sfx);/* at: [u, v] where it runs */ const n = c.createBufferSource(); const rb = RLOOP[kind] ? recBuf(RLOOP[kind]) : null; n.buffer = rb || AU.noise; n.loop = true;/* (2026-12-12: a source's buffer can be set once only: the tap's real one is chosen before, or a quick tap threw) */ const fl = c.createBiquadFilter(); n.connect(fl); fl.connect(g); const o = { g, n, fl, os: [] };
  if (kind === 'tap') { const b = rb; if (b) { n.loopStart = 0.06; n.loopEnd = b.duration - 0.06; fl.type = 'lowpass'; fl.frequency.value = 16000; o.real = 1; } else { fl.type = 'bandpass'; fl.frequency.value = 2300; fl.Q.value = 0.5; } }/* (a real tap running into a sink, public domain, audio/free/sfx/taprun: looped; the made one if it isn't loaded yet) */
  else if (rb) { n.loopStart = 0.06; n.loopEnd = rb.duration - 0.06; fl.type = 'lowpass'; fl.frequency.value = kind === 'calm' ? 420 : 9000; fl.Q.value = 0.7; o.real = 1; o.k = RK[kind] || 1; }
  else if (kind === 'washer' || kind === 'dryer') { fl.type = 'lowpass'; fl.frequency.value = kind === 'washer' ? 260 : 520; fl.Q.value = 1.2;
    const h = c.createOscillator(); h.frequency.value = kind === 'washer' ? 50 : 100; const hg = c.createGain(); hg.gain.value = 0.35; h.connect(hg); hg.connect(g); o.os.push(h);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = kind === 'washer' ? 0.85 : 1.3; lg.gain.value = 0.45; lfo.connect(lg); const am = c.createGain(); am.gain.value = 0.55; lg.connect(am.gain); fl.disconnect(); fl.connect(am); am.connect(g); o.os.push(lfo); }/* (the drum's turn: a slow thump in the rumble) */
  else if (kind === 'calm') { fl.type = 'lowpass'; fl.frequency.value = 180; fl.Q.value = 0.7; for (const [f, a] of [[110, 0.5], [110.7, 0.5], [164.8, 0.22], [220.4, 0.12]]) { const h = c.createOscillator(), hg = c.createGain(); h.frequency.value = f; hg.gain.value = a; h.connect(hg); hg.connect(g); o.os.push(h); } }
  const t = c.currentTime; n.start(t, o.real ? 0.06 + Math.random() * 2 : Math.random() * 2); for (const x of o.os) x.start(t); return o; }
function loopStop(o) { if (!o) return; const c = AU.ctx; try { const t = c.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + 0.4); o.n.stop(t + 0.5); for (const x of o.os) x.stop(t + 0.5); } catch (e) {} }
function flushSnd(w) { const c = out(); if (!c) return; const t = c.currentTime, k = near(w), dst = room(w);
  blip(900, 0.04, 0.03); if (recPlay('flush', { vol: 0.75 * k, dest: dst, vary: 0.02 })) return;/* a real flush, public domain (audio/free/sfx/flush); the made one below if it can't play */ hush(c, t + 0.05, 0.5, 'lowpass', 400, 1200, 0.8, 0.09 * k, 0.12, dst); hush(c, t + 0.35, 2.6, 'lowpass', 1100, 260, 0.7, 0.13 * k, 0.3, dst);/* the rush, then down the drain */
  for (let i = 0; i < 9; i++) hush(c, t + 1.4 + Math.random() * 1.6, 0.12, 'bandpass', 300 + Math.random() * 500, 200 + Math.random() * 300, 7, 0.05 * k, 0.02, dst);/* gurgles */
  hush(c, t + 2.6, 3.4, 'highpass', 3200, 2600, 0.6, 0.018 * k, 0.4, dst); }/* the tank filling */
function bombSnd(w) { const c = out(); if (!c) return; const t = c.currentTime, k = near(w), dst = room(w);
  if (!recPlay('splash', { vol: 0.12 * k, dest: dst })) { hush(c, t, 0.3, 'lowpass', 900, 200, 0.9, 0.12 * k, 0.01, dst); tone(c, t, 240, 0.18, 0.03 * k, 'sine', 110, dst); }
  /* (2026-12-21: the fizz and the chime real: a tablet fizzing in water and a music box, BigSoundBank CC0) */
  if (!recPlay('fizz', { vol: 0.35 * k, dest: dst, at: 0.2, vary: 0.02 })) { hush(c, t + 0.2, 9, 'highpass', 5200, 4200, 0.5, 0.028 * k, 0.4, dst);/* the fizz */ for (let i = 0; i < 40; i++) hush(c, t + 0.3 + Math.random() * 8.5, 0.02, 'highpass', 6000, 5800, 1, (0.01 + Math.random() * 0.02) * k, 0.003, dst); }
  if (!recSeq([[MBOX.c5, 0.5, 1], [MBOX.ds5, 0.66, 0.9], [MBOX.g5, 0.82, 0.85], [MBOX.c5, 0.98, 0.75, 2]], { vol: 0.035 * k, dest: dst })) [784, 988, 1175, 1568].forEach((f, i) => tone(c, t + 0.5 + i * 0.16, f, 1.6, 0.022 * k, 'triangle', f, dst)); }/* and a sweet little chime */
function pageSnd() { const c = out(); if (!c) return; if (recPlay('page', { vol: 0.1, vary: 0.06 })) return;/* (2026-12-21: a real page, BigSoundBank CC0 / Kenney CC0) */ hush(c, c.currentTime, 0.22, 'bandpass', 2600, 1100, 0.8, 0.05, 0.03); }

// ---------------------------------------------------------------- the things, where they are (the flat's frame: world.js / homefurn.js)
const TOIL = [{ k: 'flush1', at: [0.52, 3.0], a: PI / 2, st: [0.98, 3.0] }, { k: 'flush2', at: [9.4, 2.95], a: -PI / 2, st: [8.92, 2.95] }];
const TAPS = [{ k: 'tapK', from: [6.5, 1.13, 3.8], to: 0.957, bowl: [6.5, 3.68], st: [6.5, 3.02], r: 0.75 },/* the kitchen's, on the peninsula */
  { k: 'tap1', from: [0.432, 1.01, 2.12], to: 0.876, bowl: [0.44, 2.12], st: [0.86, 2.12], r: 0.6 },/* the shower room's vanity */
  { k: 'tap2', from: [10.278, 1.03, 3.95], to: 0.901, bowl: [10.23, 3.95], st: [9.8, 3.95], r: 0.62 }];/* the tub room's */
const LAUN = [{ k: 'washer', y: 0.45, name: 'washer' }, { k: 'dryer', y: 1.3, name: 'dryer' }], LU = 5.637, LV = 0.78;
const ART = { p: [3.65, 1.48, 4.07], st: [4.25, 4.07] };
/* the walls' pictures and the guitars, each looked at closely like the hall's paintings (2026-12-05, the owner: "look at guitars. look at other
   posters"): p the middle of the thing, f the way its face looks (u, v), w and h its size (the camera backs off till it fits), st where Miko sits */
const LOOKS = [{ k: 'paintings', n: 'Three paintings', s: 'THE HALL WALL', p: ART.p, f: [1, 0], w: 0.9, h: 0.75, st: ART.st, D: 1.38 },
  { k: 'p2001', n: '2001: A Space Odyssey', s: 'THE LIVING ROOM', p: [7.05, 1.7, 7.795], f: [-1, 0], w: 0.58, h: 0.85, couch: 1, st: [4.85, 7.795] },
  { k: 'precords', n: 'Two records', s: 'THE LIVING ROOM', p: [7.05, 1.7, 8.565], f: [-1, 0], w: 0.46, h: 0.74, couch: 1, st: [4.85, 8.565] },
  { k: 'phouse', n: "Emily's first street corner", s: 'IN THE SEVENTIES', p: [6.62, 1.5, 9.94], f: [0, -1], w: 0.38, h: 0.48 },
  { k: 'pband', n: 'The band collage', s: 'OVER THE TV', p: [3.66, 1.92, 7.7], f: [1, 0], w: 1.42, h: 0.44 },
  { k: 'ppaul', n: 'Paul McCartney, Got Back', s: 'THE LIVING ROOM', p: [3.66, 2.06, 5.9], f: [1, 0], w: 0.5, h: 0.66 },
  { k: 'pdrawL', n: "Mark's sketch", s: 'A GOOD NIGHT ON THE MOUNTAIN', p: [3.66, 1.44, 6.16], f: [1, 0], w: 0.2, h: 0.26 },/* (2026-12-12, the owner's real three over the lava lamp: world.js) */
  { k: 'pjoint', n: 'His first one', s: 'FRAMED', p: [3.66, 1.44, 5.9], f: [1, 0], w: 0.2, h: 0.26 },
  { k: 'pdrawR', n: "Mark's sketch", s: 'A GOOD NIGHT ON THE MOUNTAIN', p: [3.66, 1.44, 5.64], f: [1, 0], w: 0.2, h: 0.26 },
  { k: 'gmartin', n: 'The Martin', s: 'THE BEDROOM', p: [2.62, 1.34, 4.6], f: [0, 1], w: 0.45, h: 1.15, g: 1, box: [2.62, 4.515, 0.22, 0.1, 0.76, 1.93] },
  { k: 'gbass', n: 'The P bass', s: 'THE BEDROOM', p: [3.18, 1.36, 4.53], f: [0, 1], w: 0.45, h: 1.25, g: 1, box: [3.18, 4.515, 0.21, 0.1, 0.72, 2.0] },
  { k: 'gtele', n: 'The Telecaster', s: 'THE STUDIO', p: [9.86, 1.49, 6.0], st: [9.72, 7.2], f: [0, 1], w: 0.4, h: 1.05, g: 1, box: [9.86, 5.99, 0.19, 0.09, 0.96, 2.03] },
  { k: 'gstrat', n: 'The Stratocaster', s: 'THE STUDIO', p: [10.24, 1.47, 6.0], st: [10.3, 7.2], f: [0, 1], w: 0.4, h: 1.0, g: 1, box: [10.24, 5.99, 0.19, 0.09, 0.96, 2.0] }];/* (box: the whole guitar, for its line: pickline.js) */
for (const o of LOOKS) { if (!o.D) o.D = Math.max(0.75, Math.max(o.h / (2 * Math.tan(24 * PI / 180)), o.w / (2 * Math.tan(24 * PI / 180) * 1.6)) * 1.15);/* (fov 48, a wide view) */
  if (!o.st) o.st = [o.p[0] + o.f[0] * 0.62, o.p[2] + o.f[1] * 0.62];
  if (!o.box) { const a = o.w / 2 + 0.04, y0 = o.p[1] - o.h / 2 - 0.04, y1 = o.p[1] + o.h / 2 + 0.04; o.box = o.f[0] ? [o.p[0] - o.f[0] * 0.015, o.p[2], 0.03, a, y0, y1] : [o.p[0], o.p[2] - o.f[1] * 0.015, a, 0.03, y0, y1]; } }/* (a picture's line: the picture, flat on its wall, nothing near it) */
export const ACT = { on: null, t: 0, hint: '', bombUsed: false, wasIn: false };
const RUN = { taps: {}, laun: {}, flush: {} };/* what is running: sounds, meshes */

// ---------------------------------------------------------------- candidates (home.js's hot() adds these to its own)
export function actCands(L, C) { if (!L || !APT.group || !FURN.built) return;
  const d = (u, v) => Math.hypot(L.u - u, L.v - v), push = (k, dd, r, label, p, size, use, hi, box) => { if (dd < r) C.push({ k, d: dd, r, label, p, size, use, hi, box }); };
  if (L.y < 0.3) {
    for (const T of TOIL) { const wu = T.at[0] + 0.09 * Math.sin(T.a), wv = T.at[1] + 0.09 * Math.cos(T.a); push(T.k, d(...T.st), 0.62, 'X flush', [wu, 0.4, wv], 0.42, () => { goTo(T.st, [wu, wv]); flush(T); }, undefined, [T.at[0], T.at[1], 0.22, 0.33, 0, 0.84, T.a]); }/* (the line: the whole toilet) */
    for (const T of TAPS) push(T.k, d(...T.st), T.r, RUN.taps[T.k] ? 'X turn off the tap' : 'X turn on the tap', [T.bowl[0], T.to + 0.06, T.bowl[1]], 0.36, () => { goTo(T.st, T.bowl); tap(T); });
    for (const M of LAUN) push(M.k, Math.hypot(L.u - 5.22, (L.v - LV) * 0.8), 0.72, RUN.laun[M.k] ? `X stop the ${M.name}` : `X start the ${M.name}`, [LU, M.y, LV], 0.42, () => { goTo(null, [LU, LV]); laundry(M); });
    for (const o of LOOKS) if (!o.couch && !o.g) push(o.k, o.k === 'paintings' ? Math.hypot(L.u - ART.st[0], (L.v - ART.st[1]) * 0.8) : Math.hypot(L.u - o.st[0], L.v - o.st[1]), o.k === 'paintings' ? 1.0 : 0.85, o.k === 'paintings' ? 'X look at the paintings' : 'X look at the poster', o.p, Math.max(o.w, o.h) * 0.7, () => { goTo(o.st, [o.p[0], o.p[2]]); startLook(o); }, undefined, o.box);
    /* (2026-12-26, the owner: "i cant focus on the electric guitar easily") the guitars: from further off, by name, straight away: no looking up first, and never losing to what stands on the floor beside them */
    for (const o of LOOKS) if (o.g) push(o.k, Math.hypot(L.u - o.st[0], Math.max(0, Math.abs(L.v - o.st[1]) - 0.15) * 0.62), 1.3, 'X play ' + o.n.replace('The', 'the'), o.p, Math.max(o.w, o.h) * 0.7, () => { startLook(o); startGuitar(o.k); muffle(false); }, false, o.box);
    if (FURN.lava) push('lava', Math.hypot(L.u - 4.38, (L.v - FURN.lava.v) * 0.85), 0.78, 'X stare at the lava lamp', [FURN.lava.u, FURN.lava.y - 0.05, FURN.lava.v], 0.34, () => { goTo(null, [FURN.lava.u, FURN.lava.v]); startLava(); }, undefined, [FURN.lava.u, FURN.lava.v, 0.1, 0.84, 1.48]); }/* (the line: the whole lamp, its base too) */
  /* the two posters over the sofa (2026-12-05, the owner: "looking at the posters behind the sofa is hard"): from the sofa itself, or from the floor
     in front of it, whichever of the two is nearer along the sofa; Miko stays where she is and the camera goes up to the poster */
  { const c = APT.couch, onC = c && L.u > c[0] - 0.05 && L.u < c[1] + 0.1 && L.v > c[2] && L.v < c[3] && L.y < 0.9, front = L.y < 0.3 && L.u > 4.0 && L.u <= c[0] + 0.05 && L.v > c[2] - 0.3 && L.v < c[3];
    if (onC || front) { let best = null, bd = 9; for (const o of LOOKS) if (o.couch) { const dd = Math.abs(L.v - o.p[2]); if (dd < bd) { bd = dd; best = o; } }
      if (best) push(best.k, bd * 0.5, 0.9, 'X look at the poster', best.p, Math.max(best.w, best.h) * 0.7, () => { startLook(best); }, undefined, best.box); } }
  { const T = APT.tub; if (T && !ACT.bombUsed) { const inT = L.u > T[0] && L.u < T[1] && L.v > T[2] && L.v < T[3]; push('bomb', inT ? 0.3 : Math.hypot(L.u - 8.74, (L.v - 2.5) * 0.8), 0.75, 'X add a bath bomb', [8.55, T[5], 1.95], 0.4, () => { goTo(null, [8.55, 1.95]); bomb(); }); } }
  if (onBed(L) && L.v > 7.1 && L.u < 1.7) push('book', d(0.75, 7.78), 0.85, 'X read', [0.57, 0.6, 8.0], 0.26, () => { goTo(null, [0.57, 8.0]); openBook(); });/* the book on Mark's bedside table (the one by the window): from on the bed */
  regCands(L, C); }

// ---------------------------------------------------------------- the toilets: the flush, the water swirling round and down, refilling
function swirlMat() { return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 0 } }, transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `uniform float uT;uniform float uK;varying vec2 vU;void main(){vec2 q=vU*2.0-1.0;float r=length(q),a=atan(q.y,q.x);
    float s=sin(a*3.0+log(r+0.05)*7.0-uT*9.0)*0.5+0.5,s2=sin(a*5.0-r*14.0-uT*13.0)*0.5+0.5;
    vec3 c=mix(vec3(0.3,0.42,0.46),vec3(0.66,0.72,0.75),s*0.6+s2*0.3);float hole=smoothstep(0.25*uK,0.0,r);c=mix(c,vec3(0.1,0.16,0.2),hole*uK);
    gl_FragColor=vec4(c,uK*(0.45+0.4*s)*smoothstep(1.0,0.85,r));}` }); }
function flush(T) { const f = RUN.flush[T.k] || (RUN.flush[T.k] = {}); if (f.t > 0) return;
  if (!f.m) { const [wu, wv] = [T.at[0] + 0.09 * Math.sin(T.a), T.at[1] + 0.09 * Math.cos(T.a)]; f.m = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-PI / 2), swirlMat()); f.m.scale.set(0.074, 1, 0.088); f.m.rotation.y = T.a; f.m.position.set(wu, APT.fy + 0.266, wv); f.m.renderOrder = 3; APT.group.add(f.m); }
  f.t = 4.2; f.m.visible = true; flushSnd(f.m.getWorldPosition(_w)); dog.hearT = 2.2; dog.hearX = _w.x; dog.hearZ = _w.z; dog.glance = 0.8; }/* (her head turns to it, a tilt) */
function updFlush(dt) { for (const k in RUN.flush) { const f = RUN.flush[k]; if (!(f.t > 0)) continue; f.t -= dt; const e = 4.2 - f.t, u = f.m.material.uniforms;
  u.uT.value += dt * (e < 2.6 ? 1 : Math.max(0.1, 1 - (e - 2.6))); u.uK.value = e < 0.35 ? e / 0.35 : e < 2.6 ? 1 : Math.max(0, 1 - (e - 2.6) / 1.6);
  if (f.t <= 0) f.m.visible = false; } }

// ---------------------------------------------------------------- the taps: a clear stream into the basin, a splash, the sound of it
function streamMat() { return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: 'uniform float uT;varying vec2 vU;void main(){float s=0.5+0.5*sin(vU.y*90.0+uT*45.0+sin(vU.x*6.2832)*0.6),e=abs(sin(vU.x*6.2832));gl_FragColor=vec4(mix(vec3(0.5,0.6,0.66),vec3(0.86,0.9,0.92),s*0.35+e*0.5),0.42+0.18*s+0.2*e);}' }); }/* (clear water: the room through it, bright at its edges, a flutter running down) */
function tap(T) { let R = RUN.taps[T.k];
  if (R) { loopStop(R.snd); R.m.visible = false; delete RUN.taps[T.k]; blip(700, 0.05, 0.03); { W(T.from[0], T.to, T.from[2], _w); recPlay('tapoff', { vol: 0.5 * near(_w), dest: room(_w) }); } return; }/* (the last of the water and the drain) */
  const h = T.from[1] - T.to; let m = (RUN.mesh || (RUN.mesh = {}))[T.k];
  if (!m) { m = RUN.mesh[T.k] = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.009, h, 12, 1, true), streamMat()); m.position.set(T.from[0], APT.fy + T.to + h / 2, T.from[2]); m.renderOrder = 3; APT.group.add(m); }
  m.visible = true; RUN.taps[T.k] = { T, m, snd: loopSnd('tap', [T.from[0], T.from[2]]), sp: 0 }; blip(900, 0.05, 0.03);
  m.getWorldPosition(_w); dog.hearT = 1.5; dog.hearX = _w.x; dog.hearZ = _w.z; dog.happyT = Math.max(dog.happyT, 1.4); }
function updTaps(dt) { for (const k in RUN.taps) { const R = RUN.taps[k], T = R.T; R.m.material.uniforms.uT.value += dt; W(T.from[0], T.to + 0.004, T.from[2], _w);
  if (R.snd) R.snd.g.gain.value = (R.snd.real ? 0.32 : 0.05) * near(_w);
  fx.push(_w.x, _w.y + 0.005, _w.z, 0.035, 0.85, 0.95, 1, 0.35);/* the splash's sparkle */
  if ((R.sp -= dt) < 0) { R.sp = 0.05; const a = Math.random() * 6.283, s = 0.25 + Math.random() * 0.35; spawn({ type: 'splashp', x: _w.x, y: _w.y, z: _w.z, vx: Math.cos(a) * s, vy: 0.5 + Math.random() * 0.6, vz: Math.sin(a) * s, life: 0.3, t: 0, g: _w.y - 0.002 }); } } }

// ---------------------------------------------------------------- the washer and the dryer: the drum turning in the window, clothes tumbling, a hum, a little shake
function drumMat(dry) { return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uOn: { value: 0 } }, transparent: false,
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `uniform float uT;uniform float uOn;varying vec2 vU;
const vec3 C0=vec3(0.82,0.3,0.32),C1=vec3(0.3,0.46,0.72),C2=vec3(0.92,0.86,0.72),C3=vec3(0.42,0.62,0.4),C4=vec3(0.9,0.72,0.3);
void main(){vec2 q=vU*2.0-1.0;float r=length(q),a=atan(q.y,q.x),rot=uT*${dry ? '3.4' : '2.3'};
  vec3 c=vec3(0.07,0.075,0.08)+vec3(0.05)*smoothstep(0.95,0.6,r);/* the drum's dark inside */
  float holes=smoothstep(0.35,0.2,length(fract(vec2((a+rot)*5.0,r*7.0))-0.5));c+=vec3(0.06)*holes*step(0.62,r);/* its holes, turning */
  ${dry ? 'c+=vec3(0.18,0.1,0.03)*uOn;' : 'c=mix(c,vec3(0.16,0.24,0.3),uOn*0.6*smoothstep(-0.2,-0.6,q.y+0.04*sin(q.x*9.0+uT*5.0)));'}/* (the washer: water sloshing in the bottom; the dryer: warm) */
  for(int i=0;i<9;i++){float fi=float(i),ph=fi*0.71+fi*fi*0.13,ang=mod(rot*(0.9+0.05*fi)+ph*6.2831,6.2831);
    float up=ang<2.4?1.0:0.0,fall=clamp((ang-2.4)/(6.2831-2.4),0.0,1.0);
    float th=up>0.5?-1.5708+ang:mix(-1.5708+2.4,-1.5708+6.2831,fall),rr=up>0.5?0.68:mix(0.68,0.3,sin(fall*3.1416));/* riding up the wall, then falling across */
    th=mix(-1.5708-0.4+0.1*fi,th,uOn);rr=mix(0.62,rr,uOn);/* (stopped: in a heap at the bottom) */
    vec2 cp=vec2(cos(th),sin(th))*rr;float sz=0.2+0.05*mod(fi,3.0);vec2 dd=q-cp;float ca=atan(dd.y,dd.x),w=sz*(0.74+0.2*sin(ca*2.0+fi*1.7+uT*uOn*1.3)+0.07*sin(ca*5.0+fi*2.3));/* (a shirt, a sock, a towel: lumpy, not round) */
    vec3 cc=i%5==0?C0:i%5==1?C1:i%5==2?C2:i%5==3?C3:C4;float m=smoothstep(w,w-0.06,length(dd));c=mix(c,cc*(0.55+0.45*smoothstep(0.0,w,length(dd)+0.05)),m*0.95);}
  float gl=smoothstep(0.55,0.5,length(q-vec2(-0.35,0.4)))*0.12+smoothstep(1.0,0.9,r)*0.06;c+=vec3(gl);/* the glass */
  c*=smoothstep(1.0,0.96,r);gl_FragColor=vec4(c,1.0);}` }); }
let laundryBuilt = false; const LM = {};
function buildLaundry() { if (laundryBuilt || !APT.group) return; laundryBuilt = true;
  for (const M of LAUN) { const g = new THREE.Group(); g.position.set(LU, APT.fy + M.y, LV); g.rotation.y = -PI / 2;/* (facing −u, out of the alcove) */
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.155, 40), drumMat(M.k === 'dryer')); g.add(win);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 40), new THREE.MeshPhongMaterial({ color: 0xc8ccd0, shininess: 80, specular: 0x666666 })); ring.position.z = 0.004; g.add(ring);
    APT.group.add(g); LM[M.k] = { g, win, base: g.position.clone() }; } }
function laundry(M) { buildLaundry(); const R = RUN.laun[M.k];
  if (R) { loopStop(R.snd); delete RUN.laun[M.k]; blip(600, 0.06, 0.03); return; }
  RUN.laun[M.k] = { t: 0, snd: loopSnd(M.k, [LU, LV]) }; blip(1300, 0.04, 0.03); setTimeout(() => blip(1700, 0.04, 0.025), 120);/* (its two beeps) */
  LM[M.k].g.getWorldPosition(_w); dog.hearT = 2; dog.hearX = _w.x; dog.hearZ = _w.z; dog.glance = 0.8; }
function updLaundry(dt) { if (!laundryBuilt) return; for (const M of LAUN) { const L = LM[M.k], R = RUN.laun[M.k], u = L.win.material.uniforms;
  u.uOn.value = damp(u.uOn.value, R ? 1 : 0, R ? 0.8 : 1.6, dt); u.uT.value += dt * u.uOn.value;
  if (R) { R.t += dt; const sh = 0.0016 * u.uOn.value * (0.6 + 0.4 * Math.sin(R.t * (M.k === 'washer' ? 5.3 : 8.1))); L.g.position.set(L.base.x + (Math.random() - 0.5) * sh, L.base.y + (Math.random() - 0.5) * sh, L.base.z + (Math.random() - 0.5) * sh);
    if (R.snd) { L.g.getWorldPosition(_w); R.snd.g.gain.value = (M.k === 'washer' ? 0.09 : 0.06) * near(_w) * u.uOn.value * (R.snd.k || 1); } }
  else L.g.position.copy(L.base); } }

// ---------------------------------------------------------------- the bath bomb: dropped in, it fizzes and spins, the colour swirls out through the water, foam;
// once a visit (a new one each time she comes back in from the town), the water keeps its colour till the next
const BOMBC = [0xe87aa8, 0xa98ae0, 0x5ec8c0, 0xf0b850, 0x9ad07a]; let bombN = 0, BM = null;
function bomb() { const T = APT.tub, TW = FURN.tubW; if (!T || !TW || ACT.bombUsed) return; ACT.bombUsed = true;
  const col = BOMBC[bombN++ % BOMBC.length], bu = 8.55, bv = 1.95;
  if (!BM) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 64, 64); for (let i = 0; i < 160; i++) { q.fillStyle = `hsla(${Math.random() * 360},70%,${60 + Math.random() * 25}%,.9)`; q.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; BM = new THREE.Mesh(new THREE.IcosahedronGeometry(0.034, 2), new THREE.MeshLambertMaterial({ map: tx, emissive: 0x201818 })); APT.group.add(BM); }
  BM.material.color.set(col).lerp(new THREE.Color(0xffffff), 0.35); BM.visible = true; BM.scale.setScalar(1); BM.position.set(bu, APT.fy + T[5] + 0.42, bv); BM.userData = { vy: 0, t: 0, wet: false, bu, bv };
  TW.uBc.value.set(col); TW.uB.value.set(bu - T[0], T[3] - bv, 0, 0); TW.uFz.value = 0; dog.glance = 0.8; dog.happyT = Math.max(dog.happyT, 3); }
function updBomb(dt) { if (!BM || !BM.visible || !APT.tub) return; const T = APT.tub, TW = FURN.tubW, b = BM.userData, WY = APT.fy + T[5]; b.t += dt;
  if (!b.wet) { b.vy -= 9.8 * dt; BM.position.y += b.vy * dt; if (BM.position.y <= WY) { b.wet = true; b.t = 0; BM.position.y = WY; TW.uB.value.w = 1; BM.getWorldPosition(_w); bombSnd(_w); dog.hearT = 2; dog.hearX = _w.x; dog.hearZ = _w.z;
      for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, r = 0.4 + Math.random() * 0.7; spawn({ type: 'splashp', x: _w.x, y: _w.y + 0.01, z: _w.z, vx: Math.cos(a) * r, vy: 0.8 + Math.random() * 0.9, vz: Math.sin(a) * r, life: 0.45, t: 0, g: _w.y }); } } return; }
  const k = clamp(b.t / 11, 0, 1); TW.uB.value.z = b.t; TW.uFz.value = b.t < 0.4 ? b.t / 0.4 : Math.max(0, 1 - (b.t - 0.4) / 12);
  BM.scale.setScalar(Math.max(0.01, 1 - k)); BM.position.y = WY - 0.012 + Math.sin(b.t * 3) * 0.004; BM.rotation.y += dt * (2.5 - 2 * k); BM.position.x = b.bu + Math.sin(b.t * 0.7) * 0.05 * k; BM.position.z = b.bv + Math.cos(b.t * 0.6) * 0.04 * k;
  BM.getWorldPosition(_w); if (k < 1) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, r = 0.03 + Math.random() * 0.05 * (1 + k * 2); fx.push(_w.x + Math.cos(a) * r, _w.y + 0.006 + Math.random() * 0.01, _w.z + Math.sin(a) * r, 0.012, 1, 1, 1, 0.7 * (1 - k)); }/* (the fizz) */
  if (b.t > 0.2 && b.t < 9 && Math.random() < dt * 6) softFx.push(_w.x, _w.y + 0.03, _w.z, 0.08, 1, 0.92, 0.95, 0.12);
  if (k >= 1) BM.visible = false; }

// ---------------------------------------------------------------- close looks: the paintings, the lava lamp (the camera; X or walking off leaves)
/* (f[2], when there is one, lifts the camera: a thing lying flat looked down on, the kid's drawing on the dining table: kiddrawing.js) */
const cap = document.createElement('div'); cap.id = 'flatcap'; document.body.appendChild(cap);
function lookCam(cam, dt) { if (GT.on && floorCam(GT.el_, _p, _t)) { const k = 1 - Math.exp(-dt * 3.2); cam.position.lerp(_p, k); _w.lerp(_t, k); cam.lookAt(_w); cam.fov = damp(cam.fov, 48, 3, dt); cam.updateProjectionMatrix(); return; }
  const o = ACT.look || LOOKS[0], [u, y0, v] = o.p, k = 1 - Math.exp(-dt * 3.2), gd = GT.on ? o.D * 1.34 : o.D, y = GT.on ? y0 - 0.3 : y0;/* (played: a step back, the guitar over its sheet) */ W(u + o.f[0] * gd, y - 0.02 + (o.f[2] || 0) * gd, v + o.f[1] * gd, _p); W(u, y, v, _t); cam.position.lerp(_p, k); _w.lerp(_t, k); cam.lookAt(_w); cam.fov = damp(cam.fov, 48, 3, dt); cam.updateProjectionMatrix(); }
export function startLook(o = LOOKS[0]) { if (ACT.on) return; ACT.on = 'look'; ACT.look = o; ACT.t = 0; S.homeUI = true; document.body.classList.add('tvfocus'); camera.getWorldDirection(_w).multiplyScalar(2).add(camera.position); S.camOverride = lookCam; ACT.hint = o.g ? 'c again · x leave' : 'x leave';
  cap.innerHTML = `<div class="n">${o.n}</div><div class="k">${o.s}</div>`; dog.sitReq = true; muffle(true); blip(900, 0.05, 0.03); }
// the lava lamp: the camera comes in slowly till the wax fills the view; a low calm hum; X or a step away and it eases back
const LV0 = { from: new THREE.Vector3() };
function lavaCam(cam, dt) { const L = FURN.lava; if (!L) return; const e = clamp(ACT.t / 9, 0, 1), s = e * e * (3 - 2 * e), d = 0.55 - 0.38 * s, sw = Math.sin(ACT.t * 0.21) * 0.3 * (1 - s * 0.5);
  ACT.ly = ACT.ly === undefined ? L.y : damp(ACT.ly, L.base + clamp(L.track, 0.07, 0.23), 0.6 * s, dt); const ly = L.y + (ACT.ly - L.y) * s;/* (closer in, it drifts with the big blob, up and down) */
  W(L.u + Math.cos(sw) * d, ly + 0.05 * (1 - s), L.v + Math.sin(sw) * d, _p); W(L.u, ly, L.v, _t);
  const k = ACT.t < 1.5 ? 1 - Math.exp(-dt * 2.5) : 1; cam.position.lerp(_p, k); _w.lerp(_t, ACT.t < 1.5 ? 1 - Math.exp(-dt * 3) : 1); cam.lookAt(_w); cam.near = 0.01; cam.fov = damp(cam.fov, 42 - 8 * s, 2, dt); cam.updateProjectionMatrix(); }
function startLava() { if (ACT.on || !FURN.lava) return; ACT.on = 'lava'; ACT.t = 0; ACT.ly = undefined; S.homeUI = true; document.body.classList.add('tvfocus'); camera.getWorldDirection(_w).multiplyScalar(2).add(camera.position); S.camOverride = lavaCam; ACT.hint = 'x leave';
  dog.sitReq = true; RUN.calm = loopSnd('calm', [FURN.lava.u, FURN.lava.v]); W(FURN.lava.u, FURN.lava.y, FURN.lava.v, _t); dog.hearT = 99; dog.hearX = _t.x; dog.hearZ = _t.z; }
export function stopAct() { const a = ACT.on; if (!a) return; ACT.on = null; stopGuitar(); S.homeUI = false; document.body.classList.remove('tvfocus'); dog.sitReq = false;
  if (S.camOverride === lookCam || S.camOverride === lavaCam) S.camOverride = null; S.camSnap = true; camera.near = 0.05; camera.updateProjectionMatrix(); cap.style.opacity = 0;
  if (a === 'look') muffle(false); if (a === 'lava') { loopStop(RUN.calm); RUN.calm = null; dog.hearT = 0; } if (a === 'book') closeBook();
  if (ACT.onStop) { const f = ACT.onStop; ACT.onStop = null; f(a); }/* (another module's moment: the lights tablet, flatlights.js) */
  if (window.__mikoLock) window.__mikoLock(); }/* (2026-12-13, the owner: learn-by-doing tips) a moment left (the book, a look, the lava lamp, chess, the PC, the lights): the mouse back to looking round, main.js */

// ---------------------------------------------------------------- the book: The Anthropocene Reviewed, on Mark's bedside table. Its text is NOT in the game (it is
// copyrighted): the reader loads data/book/anthropocene.json, a file kept on the owner's Mac only (git-ignored, never published:
// data/media_manifest.py lists it only from git, serve.py from disk). Without it a few placeholder pages show how it reads.
// The file (2026-12-06, made from the owner's epub): { "title", "author", "chapters": [ { "title", "blocks": [[kind, html], ...] } ] }, kind p (a paragraph),
// f (a chapter's first), b (a section break), q (a verse or quoted line), n (a footnote); html keeps only <i> and <sc>. The older shapes still read:
// { "title": "...", "text": "First paragraph.\n\nSecond." } or { "title": "...", "pages": ["...", "..."] }.
// (2026-12-06, the owner: "a real page turn, keep the book always there, the UI DIY, white lines moving with white text moving") the pages are laid
// out once at one size (PW x PH, measured line by line in a hidden column) and the whole book is scaled to the screen; a turn is a real fold: the
// page's corner comes over along a fold line (the bisector of where the corner was and where it is), the folded part shows the next page's back,
// a shadow on the page beneath and a sheen on the curl; keys, a click on a page or a drag of its corner, released past the spine or with a flick.
const BOOKF = 'data/book/anthropocene.json', BOOKC = 'data/book/cover.jpg';/* (2026-12-06, the owner: "the real cover": the epub's own cover image, git-ignored like the text; without it the drawn cover) */
const PW = 460, PH = 620, HC = PH - 46 - 50;/* one page, and its text's height (46 top, 50 bottom; 40 a side: 380 wide) */
const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .3  0 0 0 0 .22  0 0 0 .07 0'/></filter><rect width='160' height='160' filter='url(%23g)'/></svg>")`;
const bcss = document.createElement('style'); bcss.textContent = `
#bookv{position:fixed;inset:0;z-index:7;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(20,18,15,.6);opacity:0;transition:opacity .35s var(--ek-ease,ease);user-select:none;-webkit-user-select:none;touch-action:none}
#bookv.on{display:flex}#bookv.in{opacity:1}
#bookv .sw{position:relative;flex:0 0 auto;cursor:pointer}#bookv .stage{position:absolute;left:0;top:0;width:${PW * 2}px;height:${PH}px;transform-origin:0 0}#bookv .bk{position:absolute;inset:0}
#bookm{position:fixed;left:-4000px;top:0;visibility:hidden;pointer-events:none;contain:layout style}
.bkroot .pg{position:absolute;top:0;width:${PW}px;height:${PH}px;box-sizing:border-box;padding:46px 40px 50px;background:#f3ecdc ${GRAIN};color:#26221c;font:400 15px/1.62 'Literata',Georgia,serif;overflow:hidden}
.bkroot .col{position:absolute;left:0;top:0;width:${PW - 80}px;font:400 15px/1.62 'Literata',Georgia,serif}
#bookv .pg.l{left:0;border-radius:4px 0 0 4px;box-shadow:inset -26px 0 30px -18px rgba(60,40,20,.38)}#bookv .pg.r{left:${PW}px;border-radius:0 4px 4px 0;box-shadow:inset 26px 0 30px -18px rgba(60,40,20,.38)}
#bookv .pg.l.st{box-shadow:inset -26px 0 30px -18px rgba(60,40,20,.38),-1px 1px 0 #e2d8c3,-2px 2px 0 #d6cbb4,-3px 3px 0 #c9bda4,-5px 6px 10px rgba(0,0,0,.3)}
#bookv .pg.r.st{box-shadow:inset 26px 0 30px -18px rgba(60,40,20,.38),1px 1px 0 #e2d8c3,2px 2px 0 #d6cbb4,3px 3px 0 #c9bda4,5px 6px 10px rgba(0,0,0,.3)}
#bookv .pg.k-none{visibility:hidden}#bookv .pg.k-inside{background:#ddd2ba ${GRAIN}}
.bkroot p{margin:0;text-indent:1.4em;text-align:justify;hyphens:auto;-webkit-hyphens:auto}.bkroot p:is(.f,.a,.cont,.q,.n){text-indent:0}.bkroot p.split{text-align-last:justify}
.bkroot p.q{text-align:left;padding-left:1.6em;hyphens:manual;-webkit-hyphens:manual}.bkroot p.n{font-size:.84em;line-height:1.6}.bkroot .sc{font-variant:small-caps;letter-spacing:.04em}
.bkroot .brk{height:1.62em;position:relative}.bkroot .brk::after{content:'';position:absolute;left:46%;right:46%;top:50%;border-top:1px solid rgba(38,34,28,.45)}.bkroot .gap{height:.6em}
.bkroot .nrule{height:1.4em;position:relative}.bkroot .nrule::after{content:'';position:absolute;left:0;width:28%;top:45%;border-top:1px solid rgba(38,34,28,.35)}
.bkroot h2{font:italic 400 1.55em/1.25 'Literata',Georgia,serif;margin:0;padding:44px 0 34px;text-align:center}
.bkroot .no{position:absolute;left:0;right:0;bottom:20px;text-align:center;font:400 12px 'Literata',Georgia,serif;color:#8a8070}
.bkroot .run{position:absolute;left:40px;right:40px;top:19px;text-align:center;font:italic 400 11px 'Literata',Georgia,serif;color:#9a9080;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bkroot .ttl{text-align:center;margin-top:40%}.bkroot .ttl b{display:block;font:400 2.1em/1.15 'Literata',Georgia,serif;letter-spacing:.01em}.bkroot .ttl i{display:block;margin-top:12%;font:italic 400 1.1em 'Literata',Georgia,serif;color:#5f5a52}
.bkroot .toc h3{font:500 11px 'Inter',sans-serif;letter-spacing:.18em;text-align:center;margin:0;padding:20px 0 24px;color:#5f5a52}
.bkroot .toc a{display:flex;align-items:baseline;gap:.5em;height:1.62em;color:inherit;text-decoration:none;cursor:pointer;white-space:nowrap}.bkroot .toc a:hover em{font-style:italic}
.bkroot .toc a em{font-style:normal;overflow:hidden;text-overflow:ellipsis}.bkroot .toc a span{flex:1;min-width:1.2em;border-bottom:1px dotted rgba(38,34,28,.35);transform:translateY(-.3em)}
#bookv .pg.k-cover{padding:0;border-radius:3px 7px 7px 3px;background:#1d2a44 url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='1.4' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0'/></filter><rect width='120' height='120' filter='url(%23g)'/></svg>");color:#e8c879;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
#bookv .pg.r.k-cover{box-shadow:inset 9px 0 12px -6px rgba(0,0,0,.5),1px 1px 0 #e2d8c3,2px 2px 0 #d6cbb4,3px 3px 0 #c9bda4,5px 6px 12px rgba(0,0,0,.35)}
#bookv .k-cover::before{content:'';position:absolute;inset:5%;border:1px solid rgba(232,200,121,.45)}
#bookv .k-cover .t{font:400 40px/1.12 'Literata',Georgia,serif;letter-spacing:.02em;padding:0 12%}#bookv .k-cover .rule{width:18%;height:1px;background:rgba(232,200,121,.6);margin:9% 0}
#bookv .k-cover .a{font:500 13px 'Inter',sans-serif;letter-spacing:.28em;text-transform:uppercase}
#bookv .pg.k-cover.img{background:#1d2a44 url("${BOOKC}") center/cover no-repeat}#bookv .k-cover.img::before{display:none}
#bookv .lf{display:none;pointer-events:none}#bookv .uc{position:absolute;top:0;width:${PW}px;height:${PH}px;overflow:hidden;pointer-events:none;display:none}
#bookv .bw{position:absolute;inset:0;pointer-events:none;display:none;filter:drop-shadow(0 2px 9px rgba(20,12,4,.38))}#bookv .bw .pg{left:0;transform-origin:0 0;display:block}#bookv .bw .pg.k-cover{display:flex}
#bookv .sh{position:absolute;left:0;top:0;height:2400px;transform-origin:0 0;pointer-events:none}
#bookv .us{background:linear-gradient(90deg,rgba(30,20,8,.42),rgba(30,20,8,.12) 45%,rgba(30,20,8,0))}
#bookv .fs{background:linear-gradient(90deg,rgba(40,26,10,.28),rgba(40,26,10,.06) 55%,rgba(40,26,10,0))}
#bookv .bs{background:linear-gradient(90deg,rgba(70,48,22,.30),rgba(255,251,242,.38) 14%,rgba(255,251,242,.06) 40%,rgba(70,48,22,.14) 75%,rgba(70,48,22,0))}
#bookv :is(.hd,.ft){display:flex;align-items:center;gap:22px;color:#f7f4ec;text-shadow:0 0 3px rgba(10,10,14,.7),0 1px 8px rgba(10,10,14,.4);flex:0 0 auto}
#bookv .hd{justify-content:space-between;height:54px;padding-bottom:6px}#bookv .ft{justify-content:center;height:70px;padding-top:6px}
#bookv .dw{filter:url(#bkwob)}#bookv [data-ln]{position:relative}#bookv .ln{position:absolute;left:0;top:0;overflow:visible;pointer-events:none;filter:drop-shadow(0 0 1.5px rgba(10,10,14,.6))}#bookv .ln path{fill:none;stroke:#f7f4ec;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}#bookv .ln path+path{opacity:.4;stroke-width:1}
#bookv .ch{position:relative;font:italic 400 19px/1.3 'Literata',Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:72%;padding:0 4px 7px}
#bookv .x{position:relative;font:500 12px 'Inter',sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:8px 13px;cursor:pointer}
#bookv b{font:600 12px 'Inter',sans-serif;letter-spacing:.08em;margin-right:.5em}
#bookv .k{font:500 12px 'Inter',sans-serif;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap}
#bookv .rg{flex:1;display:flex;align-items:center;padding:6px 2px}
#bookv input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:20px;margin:0;background:transparent;cursor:pointer}
#bookv input[type=range]::-webkit-slider-runnable-track{height:1.4px;background:transparent}
#bookv input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;margin-top:-5.8px;border:1.4px solid #f7f4ec;border-radius:50%;background:rgba(20,18,15,.75)}
#bookv input[type=range]::-moz-range-track{height:1.4px;background:transparent}#bookv input[type=range]::-moz-range-thumb{width:11px;height:11px;border:1.4px solid #f7f4ec;border-radius:50%;background:rgba(20,18,15,.75)}
#bookv .pn{font:400 15px 'Literata',Georgia,serif;white-space:nowrap}
#bookv input[type=number]{-moz-appearance:textfield;appearance:textfield;width:3.2em;font:inherit;text-align:center;padding:0 0 3px;border:0;border-radius:0;background:transparent;color:#f7f4ec;text-shadow:inherit;outline:0}
#bookv input[type=number]::-webkit-inner-spin-button,#bookv input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
`; document.head.appendChild(bcss);
const BV = document.createElement('div'); BV.id = 'bookv'; BV.className = 'bkroot'; BV.lang = 'en';
BV.innerHTML = `<div class="hd"><div class="ch" data-ln="u"><svg class="ln"><path/><path/></svg><span class="dw"></span></div><div class="x" data-ln="b"><svg class="ln"><path/><path/></svg><span class="dw"><b>X</b>leave</span></div></div>
<div class="sw"><div class="stage"><div class="bk"><div class="pg l st s0"></div><div class="pg r st s1"></div><div class="uc"><div class="sh us"></div></div><div class="pg lf fr"></div><div class="bw"><div class="pg lf bb"></div></div></div></div></div>
<div class="ft"><span class="rg" data-ln="r"><svg class="ln"><path/><path/></svg><input type="range" min="0" max="0" value="0"></span><span class="pn"><span class="nu" data-ln="u"><svg class="ln"><path/><path/></svg><input class="dw" type="number" min="1" value="1"></span> <span class="of dw"></span></span><span class="k dw"><b>← →</b>turn</span></div>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="bkwob" x="-4%" y="-30%" width="108%" height="160%"><feTurbulence id="bkwobT" type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="2.8"/></filter></svg>`;
document.body.appendChild(BV);
const BMS = document.createElement('div'); BMS.id = 'bookm'; BMS.className = 'bkroot'; BMS.lang = 'en'; BMS.innerHTML = '<div class="col"></div>'; document.body.appendChild(BMS);/* (the hidden column the pages are measured in) */
const $b = s => BV.querySelector(s), E = { sw: $b('.sw'), st: $b('.stage'), bk: $b('.bk'), L: $b('.s0'), R: $b('.s1'), uc: $b('.uc'), us: $b('.us'), fr: $b('.fr'), bw: $b('.bw'), bb: $b('.bb'), ch: $b('.ch .dw'), rg: $b('input[type=range]'), no: $b('input[type=number]'), of: $b('.of') };
const BK = { pages: null, spread: 0, title: 'The Anthropocene Reviewed', author: 'John Green', chapters: [], loading: false, ready: false, k: 1, shift: 0 };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* a block's words, each its own bit of html (italics and small caps kept round each word) */
function words(h) { const W = []; let it = false, sc = false, w = '';
  for (const m of String(h).matchAll(/<(\/?)(i|sc)>|(\s+)|([^<\s]+|<)/g)) { if (m[2]) { if (m[2] === 'i') it = !m[1]; else sc = !m[1]; } else if (m[3]) { if (w) W.push(w); w = ''; }
    else { const t = m[4] === '<' ? '&lt;' : m[4], x = it ? `<i>${t}</i>` : t; w += sc ? `<span class="sc">${x}</span>` : x; } }
  if (w) W.push(w); return W; }
const blocksOf = c => c.blocks || String(c.pages ? c.pages.join('\n\n') : c.text || '').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).map((s, i) => [i ? 'p' : 'f', esc(s)]);
/* one chapter laid out in the column (one layout), then cut into pages at whole lines: a page takes lines while they fit HC; a break or gap that would open a page is dropped */
function layChapter(c, col, hl) { const B = blocksOf(c).map(([k, h]) => ({ k, w: k === 'b' ? null : words(h) })), it = [{ k: 'h' }]; let html = `<h2>${esc(c.title)}</h2>`, prev = null, note = false;
  B.forEach((b, bi) => { if (b.k === 'b') { it.push({ k: 'brk' }); html += '<div class="brk"></div>'; prev = 'b'; return; }
    if ((b.k === 'q') !== (prev === 'q') && prev && prev !== 'b' && b.k !== 'n') { it.push({ k: 'gap' }); html += '<div class="gap"></div>'; }
    if (b.k === 'n' && !note) { note = true; it.push({ k: 'nrule' }); html += '<div class="nrule"></div>'; }
    b.c = b.k === 'f' ? 'f' : b.k === 'q' ? 'q' : b.k === 'n' ? 'n' : prev === 'b' ? 'a' : 'p';
    html += `<p class="${b.c}">${b.w.map((w, i) => { it.push({ k: 'w', b: bi, i }); return `<span>${w}</span>`; }).join(' ')}</p>`; prev = b.k; });
  col.innerHTML = html; const els = col.querySelectorAll('h2,.brk,.gap,.nrule,p>span'), n = it.length, T = new Float32Array(n), Bo = new Float32Array(n), top0 = col.getBoundingClientRect().top;
  for (let i = 0; i < n; i++) { const r = els[i].getBoundingClientRect(), w = it[i].k === 'w' ? hl : 0; T[i] = r.top - w; Bo[i] = r.bottom + w; }
  const pages = []; let a = 0;
  while (a < n) { if (a > 0 && it[a].k !== 'w' && it[a].k !== 'h') { a++; continue; }/* (no break or gap at a page's head) */
    const y0 = a === 0 ? top0 : T[a]; let b = a; while (b < n && Bo[b] - y0 <= HC - 1) b++;
    if (b < n && b > a + 1) { while (b > a + 1 && it[b].k === 'w' && it[b - 1].k === 'w' && Math.abs(T[b] - T[b - 1]) < 3) b--; }/* (whole lines only) */
    if (b === a) b = a + 1; pages.push(pageOf(c, it, B, a, b)); a = b; }
  return pages; }
function pageOf(c, it, B, a, b) { let h = '', bi = -1, i0 = 0, i1 = 0;
  const flush = () => { if (bi < 0) return; const bl = B[bi]; h += `<p class="${bl.c}${i0 > 0 ? ' cont' : ''}${i1 < bl.w.length - 1 ? ' split' : ''}">${bl.w.slice(i0, i1 + 1).join(' ')}</p>`; bi = -1; };
  for (let x = a; x < b; x++) { const t = it[x];
    if (t.k === 'w') { if (t.b !== bi) { flush(); bi = t.b; i0 = t.i; } i1 = t.i; continue; }
    flush(); h += t.k === 'h' ? `<h2>${esc(c.title)}</h2>` : `<div class="${t.k}"></div>`; }
  flush(); return { h, first: a === 0 }; }
async function buildPages(j) { BK.title = j.title || BK.title; BK.author = j.author || BK.author; BK.chapters = [];
  try { await Promise.all([document.fonts.load("15px 'Literata'"), document.fonts.load("italic 15px 'Literata'"), document.fonts.load("500 11px 'Inter'")]); } catch (e) {}
  const col = BMS.firstChild; col.innerHTML = '<span>Mg</span><div class="toc"><h3>CONTENTS</h3><a><em>Mg</em><span></span>1</a></div>';
  const wr = col.firstChild.getBoundingClientRect(), hl = Math.max(0, (15 * 1.62 - wr.height) / 2), h3 = col.querySelector('h3').offsetHeight, eh = col.querySelector('a').offsetHeight || 24;/* (a word's box sits half a leading inside its line) */
  const chs = j.chapters || [], per1 = Math.max(1, Math.floor((HC - h3) / eh)), perN = Math.max(1, Math.floor(HC / eh)), P = [{ kind: 'inside' }, { kind: 'title' }];
  for (let i = 0; i < chs.length; i += i ? perN : per1) P.push({ kind: 'toc', a: i, n: i ? perN : per1, first: !i });
  for (let ci = 0; ci < chs.length; ci++) { const c = chs[ci]; c.title = c.title || `Chapter ${ci + 1}`; if (P.length % 2) P.push({ kind: 'blank' });
    BK.chapters.push({ title: c.title, at: P.length }); for (const p of layChapter(c, col, hl)) P.push({ kind: 'text', ch: ci, first: p.first, h: p.h });
    await new Promise(r => setTimeout(r, 0)); }/* (a chapter at a time: the game keeps running) */
  col.innerHTML = ''; let n = 0; for (const p of P) p.no = p.kind === 'text' || p.kind === 'blank' ? ++n : 0; BK.pages = P; }
const PLACEHOLDER = { chapters: ['Chapter one', 'Chapter two', 'Chapter three'].map(t => ({ title: t, pages: ['A blank page.', 'Another blank page.', 'Still blank. Miko sniffs it anyway.'] })) };
function loadCover() { if (BK.imgT || !hasMedia(BOOKC)) return; BK.imgT = 1; const im = new Image(); im.onload = () => { BK.img = im; if (ACT.on === 'book' && !TN.c) render(); coverOnBook(); }; im.src = BOOKC; }
/* the real cover on the book in the flat too: one small quad on the top book of the stack on the bedside table (homefurn.js stand(8.08)) */
function coverOnBook() { if (!BK.img || BK.mesh || !APT.group || !FURN.built) return; const tx = new THREE.Texture(BK.img); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.128, 0.166), new THREE.MeshLambertMaterial({ map: tx })); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, 0.2 + Math.PI / 2, 0);/* (lying on the book, turned with it) */
  m.position.set(0.57, (APT.fy || 0) + 0.6105, 8.08 - 0.09); m.userData.noPickLine = true; APT.group.add(m); BK.mesh = m; }
function loadBook() { loadCover(); if (BK.ready || BK.loading) return; BK.loading = true;
  const go = j => buildPages(j).then(() => { BK.ready = true; if (ACT.on === 'book') { BK.spread = clamp(BK.spread, 0, spreads() - 1); render(); pump(); } }).catch(e => console.warn('book', e)).finally(() => { BK.loading = false; });
  if (!hasMedia(BOOKF)) { go(PLACEHOLDER); return; }
  fetch(BOOKF).then(r => r.ok ? r.json() : null).catch(() => null).then(j => go(j && j.chapters ? j : PLACEHOLDER)); }
const spreads = () => BK.pages ? 1 + Math.ceil(BK.pages.length / 2) : 1;/* (spread 0: the closed book, its cover) */
const COVER = { kind: 'cover' }, PAPER = { kind: 'paper' };
const pageAt = (s, side) => side < 0 ? (s === 0 ? null : BK.pages[(s - 1) * 2] || PAPER) : (s === 0 ? COVER : BK.pages[(s - 1) * 2 + 1] || PAPER);
function pageHTML(p) { if (!p) return '';
  if (p.kind === 'cover') return `<div class="t">${esc(BK.title)}</div><div class="rule"></div><div class="a">${esc(BK.author)}</div>`;
  if (p.kind === 'title') return `<div class="ttl"><b>${esc(BK.title)}</b><i>${esc(BK.author)}</i></div>`;
  if (p.kind === 'toc') return `<div class="toc">${p.first ? '<h3>CONTENTS</h3>' : ''}${BK.chapters.slice(p.a, p.a + p.n).map((c, i) => `<a data-ch="${p.a + i}"><em>${esc(c.title)}</em><span></span>${BK.pages[c.at].no}</a>`).join('')}</div>`;
  if (p.kind === 'blank') return `<div class="no">${p.no}</div>`;
  if (p.kind !== 'text') return '';
  return `${p.first ? '' : `<div class="run">${esc(BK.chapters[p.ch].title)}</div>`}${p.h}<div class="no">${p.no}</div>`; }
function paint(el, p, side, cls) { el.className = `pg ${side < 0 ? 'l' : 'r'} ${cls} k-${p ? p.kind : 'none'}${p === COVER && BK.img ? ' img' : ''}`; el.innerHTML = p === COVER && BK.img ? '' : pageHTML(p); }
function render() { const s = BK.spread; paint(E.L, pageAt(s, -1), -1, 'st s0'); paint(E.R, pageAt(s, 1), 1, 'st s1'); setShift(s === 0 ? 0 : 1); bar(); }
function setShift(o) { BK.shift = -PW / 2 * (1 - o); E.bk.style.transform = BK.shift ? `translateX(${BK.shift.toFixed(1)}px)` : ''; }/* (closed, the cover sits in the middle; it slides as it opens) */
function bar() { const s = BK.spread, n = spreads(), ps = s === 0 ? [] : [pageAt(s, -1), pageAt(s, 1)], tp = ps.find(p => p && p.kind === 'text');
  E.ch.textContent = tp ? BK.chapters[tp.ch].title : BK.title; E.rg.max = n - 1; E.rg.value = s;
  const last = BK.pages ? BK.pages.reduce((m, p) => Math.max(m, p.no), 0) : 0, here = (ps.find(p => p && p.no) || { no: 0 }).no;
  E.no.max = last; if (document.activeElement !== E.no) E.no.value = here || ''; E.of.textContent = `/ ${last}`; if (BV.classList.contains('on')) lines(); }
function layout() { const k = Math.max(0.2, Math.min(innerWidth * 0.94 / (PW * 2), (innerHeight - 150) / PH)); BK.k = k;
  E.sw.style.width = PW * 2 * k + 'px'; E.sw.style.height = PH * k + 'px'; E.st.style.transform = `scale(${k})`; $b('.hd').style.width = $b('.ft').style.width = PW * 2 * k + 'px'; }
addEventListener('resize', () => { if (ACT.on === 'book') { layout(); lines(); } });

// the turn: P is where the page's corner is now (in the book's frame: x from the spine, y down); the fold line halves the way from where it was
const TN = { c: null, q: [], raf: 0, last: 0, pd: null };
const ease = t => 1 - Math.pow(1 - t, 3);/* (2026-12-06, the owner: faster: off at once, a soft landing) */
function clipPoly(pts, f) { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; }
const poly = (Q, ox, mir) => Q.length < 3 ? 'polygon(0 0,0 0,0 0)' : `polygon(${Q.map(p => `${(mir ? ox - p[0] : p[0] + ox).toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;
function strip(el, x, y, nx, ny, w, o) { el.style.width = w.toFixed(1) + 'px'; el.style.opacity = o.toFixed(3); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${Math.atan2(ny, nx).toFixed(4)}rad) translateY(-1200px)`; }
function begin(d, to, yc, mode) { const s = BK.spread;
  paint(E.L, pageAt(d > 0 ? s : to, -1), -1, 'st s0'); paint(E.R, pageAt(d > 0 ? to : s, 1), 1, 'st s1');
  paint(E.fr, pageAt(s, d), d, 'lf fr'); E.fr.insertAdjacentHTML('beforeend', '<div class="sh fs"></div>'); E.fr.style.left = d > 0 ? PW + 'px' : '0px'; E.fr.style.display = s === 0 ? 'flex' : 'block';
  paint(E.bb, pageAt(to, -d), -d, 'lf bb'); E.bb.insertAdjacentHTML('beforeend', '<div class="sh bs"></div>'); E.bb.style.left = '0px';
  E.uc.style.left = d > 0 ? PW + 'px' : '0px'; E.uc.style.display = E.bw.style.display = 'block';
  TN.c = { d, s, to, yc, mode, P: { x: d * PW, y: yc }, t: 0, vx: 0 }; fold(); kick(); if (mode !== 'peek') pageSnd(); return TN.c; }
function fold() { const T = TN.c, d = T.d, W = PW, H = PH; let { x, y } = T.P;
  { const sy = T.yc, oy = H - T.yc, D = Math.hypot(W, H); let dx = x, dy = y - sy, l = Math.hypot(dx, dy); if (l > W) { x = dx * W / l; y = sy + dy * W / l; }
    dx = x; dy = y - oy; l = Math.hypot(dx, dy); if (l > D) { x = dx * D / l; y = oy + dy * D / l; } }/* (the page stays on the spine: its corner can't leave it further than the page is wide) */
  const cx = d * W, cy = T.yc; let nx = cx - x, ny = cy - y; const nl = Math.hypot(nx, ny), pr = clamp((cx - x) * d / (2 * W), 0, 1); T.pr = pr;
  if (T.s === 0 || T.to === 0) setShift(T.to === 0 ? 1 - pr : pr);
  const fo = d > 0 ? 0 : W;/* (the front page's own frame, from the spine's) */
  if (nl < 0.5) { E.fr.style.clipPath = ''; E.bw.style.visibility = 'hidden'; E.us.style.opacity = 0; return; } E.bw.style.visibility = '';
  nx /= nl; ny /= nl; const mx = (cx + x) / 2, my = (cy + y) / 2, sd = p => (p[0] - mx) * nx + (p[1] - my) * ny, x0 = d > 0 ? 0 : -W, x1 = d > 0 ? W : 0, rect = [[x0, 0], [x1, 0], [x1, H], [x0, H]];
  const Qf = clipPoly(rect, sd), Qk = clipPoly(rect, p => -sd(p)), c = d > 0 ? W : 0;/* the folded part, the part still lying */
  E.fr.style.clipPath = poly(Qk, fo);
  E.bb.style.clipPath = poly(Qf, c, true);/* (the back's frame: the page read from behind, x = c - x) */
  const a = -(1 - 2 * nx * nx), b = 2 * nx * ny, cc = -2 * nx * ny, dd = 1 - 2 * ny * ny, k2 = 2 * (mx * nx + my * ny);/* (folding is a reflection in the fold line; the back, already a mirror, comes out the right way round) */
  E.bb.style.transform = `matrix(${a.toFixed(5)},${b.toFixed(5)},${cc.toFixed(5)},${dd.toFixed(5)},${(c * (1 - 2 * nx * nx) + k2 * nx + W).toFixed(2)},${(-2 * c * nx * ny + k2 * ny).toFixed(2)})`;
  const lift = Math.sin(Math.PI * Math.min(1, nl / (2 * W)));
  strip(E.us, mx + fo, my, nx, ny, 14 + Math.min(80, nl * 0.35), 0.35 + 0.65 * lift);/* the shadow the lifted page throws on the next one */
  strip(E.fr.lastChild, mx + fo, my, -nx, -ny, 10 + Math.min(46, nl * 0.22), 0.5 + 0.5 * lift);/* the lying page darkens where it bends up */
  strip(E.bb.lastChild, c - mx, my, -nx, ny, 16 + Math.min(110, nl * 0.5), 1);/* the curl's sheen on the back */ }
function tick(now) { TN.raf = 0; const T = TN.c; if (!T || ACT.on !== 'book') return; const dt = Math.min(0.05, Math.max(0, (now - TN.last) / 1000)); TN.last = now;
  if (T.mode === 'auto') { T.t += dt / T.dur * (1 + TN.q.length * 0.9); const e = ease(clamp(T.t, 0, 1)); T.P.x = T.ax + (T.bx - T.ax) * e; T.P.y = T.ay + (T.by - T.ay) * e - T.lift * Math.sin(Math.PI * e); fold(); if (T.t >= 1) { end(T.land); return; } }/* (more presses waiting: faster) */
  else if (T.mode === 'peek') { T.P.x = damp(T.P.x, T.tx, 12, dt); T.P.y = damp(T.P.y, T.ty, 12, dt); fold(); if (T.out && Math.hypot(T.P.x - T.d * PW, T.P.y - T.yc) < 1) { end(false); return; } }
  if (T.mode !== 'drag' && T.mode !== 'hold') kick(); }
function kick() { if (TN.raf) return; TN.last = performance.now(); TN.raf = requestAnimationFrame(tick); }
/* off it goes, from where the corner is now: to land on the other side, or back where it was */
function settle(T, land, dur) { T.mode = 'auto'; T.land = land; T.t = 0; T.ax = T.P.x; T.ay = T.P.y; T.bx = land ? -T.d * PW : T.d * PW; T.by = T.yc;
  const far = Math.hypot(T.bx - T.ax, T.by - T.ay) / (2 * PW); T.dur = dur || clamp(far * 0.45, 0.12, 0.35); T.lift = (T.yc > 0 ? 1 : -1) * PH * (dur ? 0.16 : 0.05 * far); kick(); }
function end(land) { const T = TN.c; if (!T) return; TN.c = null; if (land) BK.spread = T.to; E.fr.style.display = E.bw.style.display = E.uc.style.display = 'none'; render(); pump(); }
function pump() { if (TN.c || !BK.ready) return; while (TN.q.length) { const { d, yc } = TN.q.shift(), to = BK.spread + d; if (to >= 0 && to < spreads()) { settle(begin(d, to, yc, 'auto'), true, 0.4); return; } } }
function turn(d, yc = PH) { const T = TN.c; if (T && T.mode === 'peek') { if (T.d === d) { pageSnd(); settle(T, true, 0.36); return; } end(false); }
  if (T && T.mode === 'drag') return; const q = TN.q; if (q.length && q[q.length - 1].d === -d) q.pop(); else if (q.length < 8) q.push({ d, yc }); pump(); }
function jump(to) { to = clamp(to, 0, spreads() - 1); if (TN.c && TN.c.mode === 'peek') end(false); if (TN.c || !BK.ready || to === BK.spread) return; TN.q.length = 0; settle(begin(to > BK.spread ? 1 : -1, to, PH, 'auto'), true, 0.45); }/* (a jump: one leaf, the target behind it) */
function setSpread(s) { if (TN.c) end(false); TN.q.length = 0; BK.spread = clamp(s, 0, spreads() - 1); render(); }
function goPage(no) { if (!BK.pages) return; const i = BK.pages.findIndex(p => p.no >= no); if (i < 0) return; jump(1 + Math.floor(i / 2)); }
// the mouse: a click turns, a drag takes the corner, the corner lifts a little under the pointer
const loc = e => { const r = E.sw.getBoundingClientRect(); return { x: (e.clientX - r.left) / BK.k - PW - BK.shift, y: (e.clientY - r.top) / BK.k }; };
function peekAt(p) { if (!BK.ready || TN.q.length || (TN.c && TN.c.mode !== 'peek')) return; const d = p.x > 0 ? 1 : -1, yc = p.y < PH / 2 ? 0 : PH, to = BK.spread + d, T = TN.c,
    near = Math.abs(p.x) <= PW + 4 && Math.hypot(p.x - d * PW, p.y - yc) < 90 && to >= 0 && to < spreads();
  E.sw.style.cursor = near ? 'grab' : 'pointer';
  if (T && (!near || T.d !== d || T.yc !== yc)) { T.out = true; T.tx = T.d * PW; T.ty = T.yc; kick(); return; }
  if (!near) return; const U = T || begin(d, to, yc, 'peek'); let ox = p.x - d * PW, oy = p.y - yc; const l = Math.hypot(ox, oy), m = Math.min(1, 46 / Math.max(1, l));
  U.out = false; U.tx = d * PW + ox * m - d * 14; U.ty = yc + oy * m + (yc ? -14 : 14); kick(); }
E.sw.addEventListener('pointerdown', e => { if (ACT.on !== 'book' || e.button) return; const p = loc(e); TN.pd = { x: p.x, y: p.y, cx: e.clientX, cy: e.clientY, a: e.target.closest('a[data-ch]'), moved: false, lx: p.x, lt: performance.now() };
  try { E.sw.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); });
E.sw.addEventListener('pointermove', e => { if (ACT.on !== 'book') return; const p = loc(e), pd = TN.pd; if (!pd) { peekAt(p); return; }
  if (!pd.moved && Math.hypot(e.clientX - pd.cx, e.clientY - pd.cy) > 6) { pd.moved = true; const d = pd.x > 0 ? 1 : -1, to = BK.spread + d; let T = TN.c;
    if (T && T.mode === 'peek' && T.d === d) { T.mode = 'drag'; pageSnd(); } else if (!T && BK.ready && to >= 0 && to < spreads()) T = begin(d, to, pd.y < PH / 2 ? 0 : PH, 'drag'); else T = null;
    if (T && T.mode === 'drag') { T.bx = T.P.x; T.by = T.P.y; T.gx = p.x; T.gy = p.y; T.sc = 1;/* (the corner stays under the hand) */ E.sw.style.cursor = 'grabbing'; } }
  const T = TN.c; if (!pd.moved || !T || T.mode !== 'drag') return;
  T.P.x = T.bx + (p.x - T.gx) * T.sc; T.P.y = T.by + (p.y - T.gy); const now = performance.now(), dt = Math.max(1, now - pd.lt); T.vx = T.vx * 0.6 + (p.x - pd.lx) / dt * 0.4; pd.lx = p.x; pd.lt = now; fold(); });/* (the pointer's way to the far edge takes the corner all the way over) */
function up(e) { const pd = TN.pd; TN.pd = null; if (!pd || ACT.on !== 'book') return; const T = TN.c;
  if (!pd.moved) { if (pd.a) { const c = BK.chapters[+pd.a.dataset.ch]; if (c) jump(1 + Math.floor(c.at / 2)); return; } turn(BK.spread === 0 ? 1 : pd.x > 0 ? 1 : -1, pd.y < PH / 2 ? 0 : PH); return; }
  if (T && T.mode === 'drag') { const fl = T.vx * T.d; settle(T, fl < -0.5 || (T.P.x * T.d < 0 && fl < 0.5)); E.sw.style.cursor = 'pointer'; } }/* (over the spine, or a flick that way: it turns; else it falls back) */
E.sw.addEventListener('pointerup', up); E.sw.addEventListener('pointercancel', up);
E.sw.addEventListener('pointerleave', () => { const T = TN.c; if (!TN.pd && T && T.mode === 'peek') { T.out = true; T.tx = T.d * PW; T.ty = T.yc; kick(); } });
$b('.x').addEventListener('click', () => { if (ACT.on === 'book') stopAct(); });
E.rg.addEventListener('input', e => setSpread(+e.target.value));
E.no.addEventListener('change', e => { const v = parseInt(e.target.value, 10); if (v > 0) goPage(v); e.target.blur(); });
const BOIL = { id: 0, k: 1 }, wobT = BV.querySelector('#bkwobT'), rnd = a => (Math.random() * 2 - 1) * a, f1 = v => v.toFixed(1);
/* a pen stroke from a to b: a few soft bends, never quite straight, never quite where it was */
function seg(ax, ay, bx, by, j) { const L = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(1, Math.round(L / 36)), nx = -(by - ay) / L, ny = (bx - ax) / L; let d = `M${f1(ax)} ${f1(ay)}`;
  for (let i = 1; i <= n; i++) { const t = i / n, tm = (i - 0.5) / n, k = rnd(j), e = i === n ? rnd(j * 0.4) : rnd(j * 0.6); d += ` Q${f1(ax + (bx - ax) * tm + nx * k)} ${f1(ay + (by - ay) * tm + ny * k)} ${f1(ax + (bx - ax) * t + nx * e)} ${f1(ay + (by - ay) * t + ny * e)}`; } return d; }
/* the white lines round the book's words (data-ln: u under, b a box, r a rule through the middle), drawn again on every boil, the pen going round twice */
function lines() { for (const el of BV.querySelectorAll('[data-ln]')) { const w = el.offsetWidth, h = el.offsetHeight, sv = el.firstChild; if (!w || !sv) continue; sv.setAttribute('width', w); sv.setAttribute('height', h); const k = el.dataset.ln;
  const P = k === 'b' ? [[0, 0, w, 0], [w, 0, w, h], [w, h, 0, h], [0, h, 0, 0]] : k === 'r' ? [[0, h / 2, w, h / 2]] : [[0, h - 1, w, h - 1]];
  const path = j => P.map(([a, b, c, e]) => { const L = Math.hypot(c - a, e - b) || 1, ux = (c - a) / L, uy = (e - b) / L, o1 = k === 'b' ? 1.5 + rnd(1.8) : rnd(1.5), o2 = k === 'b' ? 1.5 + rnd(1.8) : rnd(1.5); return seg(a - ux * o1, b - uy * o1, c + ux * o2, e + uy * o2, j); }).join(' ');
  sv.firstChild.setAttribute('d', path(0.9)); sv.lastChild.setAttribute('d', path(1.4)); } }
function boil(on) { clearInterval(BOIL.id); BOIL.id = 0; if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  BOIL.id = setInterval(() => { if (document.hidden) return; BOIL.k = BOIL.k % 6 + 1; wobT.setAttribute('seed', BOIL.k); lines(); }, 120); }/* (the white lines and words redrawn by hand, eight times a second) */
function openBook() { if (ACT.on) return; loadBook(); ACT.on = 'book'; ACT.t = 0; S.homeUI = true; ACT.hint = ''; if (TN.c) end(false); TN.q.length = 0; BK.spread = BK.ready ? clamp(BK.spread, 0, spreads() - 1) : 0;/* (it opens where it was left) */
  BV.classList.add('on'); layout(); render(); lines(); boil(true); requestAnimationFrame(() => BV.classList.add('in')); setTimeout(() => BV.classList.add('in'), 30);
  document.body.classList.add('tvfocus'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} dog.sitReq = true; pageSnd(); }
function closeBook() { TN.pd = null; if (TN.c) end(false); TN.q.length = 0; boil(false); BV.classList.remove('in'); setTimeout(() => { if (ACT.on !== 'book') BV.classList.remove('on'); }, 360); }
/* (for tests) pose(d, pr): a turn held part way, pr 0..1 */
function pose(d, pr, yc = PH, lift = 0.16) { if (TN.c) end(false); const to = BK.spread + d; if (to < 0 || to >= spreads()) return false; const T = begin(d, to, yc, 'hold'), e = clamp(pr, 0, 1);
  T.P.x = d * PW - d * 2 * PW * e; T.P.y = yc - (yc ? 1 : -1) * lift * PH * Math.sin(Math.PI * e); fold(); return true; }
export const book = { BK, TN, open: openBook, turn, jump, goPage, render, pose, end, chapter: i => { const c = BK.chapters[i]; if (c) setSpread(1 + Math.floor(c.at / 2)); } };/* (for tests) */

// ---------------------------------------------------------------- keys while one of these is on (capture: before home.js and the game)
addEventListener('keydown', e => { if (!ACT.on || !S.indoor || S.menuOpen) return; const k = e.code;
  if (ACT.on === 'book' && e.target && /INPUT/.test(e.target.tagName) && e.target.closest('#bookv')) { e.stopImmediatePropagation(); return; }/* (typing a page number: only the field's) */
  if (k === 'Escape' || e.metaKey || e.ctrlKey) return;/* (ESC: the menu's) */
  const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  /* (2026-12-29, the owner: one shape for every thing here) X leaves, and so does walking off: the same key walks her away */
  const WALK = /^Key[WASD]$/.test(k);
  if (ACT.on === 'lava') { if (WALK) { if (!e.repeat) stopAct(); return; } if (k === 'KeyX' && !e.repeat) stopAct(); eat(); return; }
  if (ACT.on === 'look' && GT.on && guitarKey(e)) { eat(); return; }
  if (ACT.on === 'look') { if (WALK) { if (!e.repeat) stopAct(); return; } if (k === 'KeyX' && !e.repeat) stopAct(); eat(); return; }
  if (ACT.on === 'book') { if (WALK) { if (!e.repeat) stopAct(); return; } if (k === 'KeyX') { if (!e.repeat) stopAct(); } else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'Space') turn(1); else if (k === 'ArrowLeft' || k === 'ArrowUp') turn(-1);
    else if (k === 'Home') jump(0); else if (k === 'End') jump(spreads() - 1); eat(); } }, true);

// ---------------------------------------------------------------- every frame (home.js)
export const actBusy = () => !!ACT.on;
export function updateActs(dt, L, indoor) {
  if (indoor && !BK.imgT) loadCover(); else if (indoor && BK.img && !BK.mesh) coverOnBook();
  if (indoor && !ACT.wasIn) ACT.bombUsed = false;/* (in from the town: a new bath bomb) */ ACT.wasIn = indoor;
  if (!indoor) { if (ACT.on) stopAct(); for (const k in RUN.taps) tap(RUN.taps[k].T); for (const k in RUN.laun) { loopStop(RUN.laun[k].snd); delete RUN.laun[k]; } return; }/* (out of the flat: the taps off, the machines stop) */
  if (ACT.on) { ACT.t += dt; if (ACT.on === 'look') { dog.wishT = 0.3; dog.sitReq = true; if (ACT.t > 1.4 && !GT.on) cap.style.opacity = 1; }
    if (ACT.on === 'lava' && RUN.calm) RUN.calm.g.gain.value = 0.05 * clamp(ACT.t / 2.5, 0, 1) * (RUN.calm.k || 1);
    if (ACT.on === 'book' && L && !onBed(L)) stopAct(); }
  updFlush(dt); updTaps(dt); updLaundry(dt); updBomb(dt); }
try { window.__mikoFlat = { LOOKS, PICK, ACT, RUN, book, addInteraction, startLook, startLava, stopAct, flush: i => flush(TOIL[i]), tap: i => tap(TAPS[i]), laundry: i => laundry(LAUN[i]), bomb, nextPick }; } catch (e) {}/* (for tests) */
