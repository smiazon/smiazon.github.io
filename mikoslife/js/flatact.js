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
import { AU, recPlay, recBuf, muffle, occIn } from './audio.js';
import { FURN, onBed } from './homefurn.js';
import { has as hasMedia } from './media.js';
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
export function choose(C, dt = 0) {
  const P = PICK; let hiFaced = false;
  if (!C.length) { P.cur = null; P.list = C; P.man = null; P.k = null; P.look = damp(P.look, 0, 5, dt); S.aimW = damp(S.aimW, 0, 4, dt); return null; }
  const fx0 = Math.sin(dog.yaw), fz0 = Math.cos(dog.yaw);
  for (const c of C) { const w = c.w = W(c.p[0], c.p[1], c.p[2], c.w), dx = w.x - dog.pos.x, dz = w.z - dog.pos.z, dd = Math.hypot(dx, dz), fa = dd < 0.22 ? 1 : (dx * fx0 + dz * fz0) / dd;
    _v.copy(w).project(camera); const scr = _v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05 ? 1.2 : Math.min(1.2, Math.hypot(_v.x, _v.y * 0.75));
    if (c.hi === undefined) c.hi = c.p[1] > 1.2; c.fa = fa; if (c.hi && fa > 0.6 && c.d < c.r * 0.95) hiFaced = true;
    c.s = c.d / c.r + 0.4 * (1 - fa) + 0.3 * scr + (c.hi ? 0.7 * (1 - P.look) : 0.4 * P.look) - (c.k === P.k ? 0.08 : 0); }/* (the one already chosen holds a little: no flicker between two) */
  C.sort((a, b) => a.s - b.s); const seen = new Set(); C = C.filter(c => !seen.has(c.k) && seen.add(c.k));/* (one per thing: both TVs are 'tv') */
  if (P.man && (!C.some(c => c.k === P.man) || dog.pos.distanceTo(P.manAt) > 0.7)) P.man = null;/* (Tab's pick holds until she walks off) */
  const cur = (P.man && C.find(c => c.k === P.man)) || C[0], pitchUp = (S.camPitch ?? 1) < 0.05;
  const want = (P.man ? cur.hi : hiFaced && ((dog.idleT > 1.2 && dog.speed < 0.2) || pitchUp)) ? 1 : 0;
  P.look = damp(P.look, want, want ? 2.2 : 5, dt);
  if (cur.hi) S.aim.copy(cur.w); S.aimW = damp(S.aimW, cur.hi ? Math.max(P.look, P.man ? 1 : 0) : 0, 3, dt);
  P.cur = cur; P.k = cur.k; P.list = C; return cur; }
export function nextPick() { const C = PICK.list; if (C.length < 2) return false; const P = PICK;/* (Tab steps round a ring fixed at the first press, so it never ping-pongs as the scores move) */
  if (!P.man || !P.ring) P.ring = C.map(c => c.k); for (const c of C) if (!P.ring.includes(c.k)) P.ring.push(c.k);
  let j = P.ring.indexOf(P.k), n = null; for (let s = 1; s <= P.ring.length && !n; s++) n = C.find(c => c.k === P.ring[(j + s) % P.ring.length]);
  PICK.man = n.k; PICK.manAt.copy(dog.pos); PICK.cur = n; PICK.k = n.k; blip(1400, 0.03, 0.025); return true; }
// the registry: other modules' things, offered beside home.js's own. def: { k, label (string or fn), near(L) → d or null, r, p ([u, y, v] or fn(L)), size, hi, use() }
const REG = [];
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
  if (!on || !c || !c.w) { if (MK.on) { mark.classList.remove('on'); MK.on = false; } return; }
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
// a sound that runs (a tap, a machine, the lamp's hum): a looping noise through a filter, maybe a hum under it, its level eased each frame
function loopSnd(kind, at) { const c = out(); if (!c) return null; const g = c.createGain(); g.gain.value = 0; g.connect(at ? occIn(at[0], at[1]) : AU.sfx);/* at: [u, v] where it runs */ const n = c.createBufferSource(); n.buffer = AU.noise; n.loop = true; const fl = c.createBiquadFilter(); n.connect(fl); fl.connect(g); const o = { g, n, fl, os: [] };
  if (kind === 'tap') { const b = recBuf('taprun'); if (b) { n.buffer = b; n.loopStart = 0.06; n.loopEnd = b.duration - 0.06; fl.type = 'lowpass'; fl.frequency.value = 16000; o.real = 1; } else { fl.type = 'bandpass'; fl.frequency.value = 2300; fl.Q.value = 0.5; } }/* (a real tap running into a sink, public domain, audio/free/sfx/taprun: looped; the made one if it isn't loaded yet) */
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
  hush(c, t + 0.2, 9, 'highpass', 5200, 4200, 0.5, 0.028 * k, 0.4, dst);/* the fizz */ for (let i = 0; i < 40; i++) hush(c, t + 0.3 + Math.random() * 8.5, 0.02, 'highpass', 6000, 5800, 1, (0.01 + Math.random() * 0.02) * k, 0.003, dst);
  [784, 988, 1175, 1568].forEach((f, i) => tone(c, t + 0.5 + i * 0.16, f, 1.6, 0.022 * k, 'triangle', f, dst)); }/* and a sweet little chime */
function pageSnd() { const c = out(); if (!c) return; hush(c, c.currentTime, 0.22, 'bandpass', 2600, 1100, 0.8, 0.05, 0.03); }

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
  { k: 'phouse', n: 'The house', s: 'THE LIVING ROOM', p: [6.62, 1.5, 9.94], f: [0, -1], w: 0.38, h: 0.48 },
  { k: 'pband', n: 'The band collage', s: 'OVER THE TV', p: [3.66, 1.92, 7.7], f: [1, 0], w: 1.42, h: 0.44 },
  { k: 'ppaul', n: 'Paul McCartney, Got Back', s: 'THE LIVING ROOM', p: [3.66, 2.06, 5.9], f: [1, 0], w: 0.5, h: 0.66 },
  { k: 'pdraw', n: 'Three drawings', s: 'THE LIVING ROOM', p: [3.66, 1.44, 5.9], f: [1, 0], w: 0.72, h: 0.3 },
  { k: 'gmartin', n: 'The Martin', s: 'THE BEDROOM', p: [2.62, 1.34, 4.6], f: [0, 1], w: 0.45, h: 1.15, g: 1, box: [2.62, 4.515, 0.22, 0.1, 0.76, 1.93] },
  { k: 'gbass', n: 'The P bass', s: 'THE BEDROOM', p: [3.18, 1.36, 4.53], f: [0, 1], w: 0.45, h: 1.25, g: 1, box: [3.18, 4.515, 0.21, 0.1, 0.72, 2.0] },
  { k: 'gtele', n: 'The Telecaster', s: 'THE STUDIO', p: [9.86, 1.49, 6.0], f: [0, 1], w: 0.4, h: 1.05, g: 1, box: [9.86, 5.99, 0.19, 0.09, 0.96, 2.03] },
  { k: 'gstrat', n: 'The Stratocaster', s: 'THE STUDIO', p: [10.24, 1.47, 6.0], f: [0, 1], w: 0.4, h: 1.0, g: 1, box: [10.24, 5.99, 0.19, 0.09, 0.96, 2.0] }];/* (box: the whole guitar, for its line: pickline.js) */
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
    for (const o of LOOKS) if (!o.couch) push(o.k, o.k === 'paintings' ? Math.hypot(L.u - ART.st[0], (L.v - ART.st[1]) * 0.8) : Math.hypot(L.u - o.st[0], L.v - o.st[1]), o.k === 'paintings' ? 1.0 : 0.85, o.k === 'paintings' ? 'X look at the paintings' : o.g ? 'X look at the guitar' : 'X look at the poster', o.p, Math.max(o.w, o.h) * 0.7, () => { goTo(o.st, [o.p[0], o.p[2]]); startLook(o); }, undefined, o.box);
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
    if (R.snd) { L.g.getWorldPosition(_w); R.snd.g.gain.value = (M.k === 'washer' ? 0.09 : 0.06) * near(_w) * u.uOn.value; } }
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

// ---------------------------------------------------------------- close looks: the paintings, the lava lamp (the camera; C leaves, X too; walking off ends the paintings)
/* (f[2], when there is one, lifts the camera: a thing lying flat looked down on, the kid's drawing on the dining table: kiddrawing.js) */
const cap = document.createElement('div'); cap.id = 'flatcap'; document.body.appendChild(cap);
function lookCam(cam, dt) { const o = ACT.look || LOOKS[0], [u, y, v] = o.p, k = 1 - Math.exp(-dt * 3.2); W(u + o.f[0] * o.D, y - 0.02 + (o.f[2] || 0) * o.D, v + o.f[1] * o.D, _p); W(u, y, v, _t); cam.position.lerp(_p, k); _w.lerp(_t, k); cam.lookAt(_w); cam.fov = damp(cam.fov, 48, 3, dt); cam.updateProjectionMatrix(); }
export function startLook(o = LOOKS[0]) { if (ACT.on) return; ACT.on = 'look'; ACT.look = o; ACT.t = 0; S.homeUI = true; document.body.classList.add('tvfocus'); camera.getWorldDirection(_w).multiplyScalar(2).add(camera.position); S.camOverride = lookCam; ACT.hint = 'c leave';
  cap.innerHTML = `<div class="n">${o.n}</div><div class="k">${o.s}</div>`; dog.sitReq = true; muffle(true); blip(900, 0.05, 0.03); }
// the lava lamp: the camera comes in slowly till the wax fills the view; a low calm hum; any key and it eases back
const LV0 = { from: new THREE.Vector3() };
function lavaCam(cam, dt) { const L = FURN.lava; if (!L) return; const e = clamp(ACT.t / 9, 0, 1), s = e * e * (3 - 2 * e), d = 0.55 - 0.38 * s, sw = Math.sin(ACT.t * 0.21) * 0.3 * (1 - s * 0.5);
  ACT.ly = ACT.ly === undefined ? L.y : damp(ACT.ly, L.base + clamp(L.track, 0.07, 0.23), 0.6 * s, dt); const ly = L.y + (ACT.ly - L.y) * s;/* (closer in, it drifts with the big blob, up and down) */
  W(L.u + Math.cos(sw) * d, ly + 0.05 * (1 - s), L.v + Math.sin(sw) * d, _p); W(L.u, ly, L.v, _t);
  const k = ACT.t < 1.5 ? 1 - Math.exp(-dt * 2.5) : 1; cam.position.lerp(_p, k); _w.lerp(_t, ACT.t < 1.5 ? 1 - Math.exp(-dt * 3) : 1); cam.lookAt(_w); cam.near = 0.01; cam.fov = damp(cam.fov, 42 - 8 * s, 2, dt); cam.updateProjectionMatrix(); }
function startLava() { if (ACT.on || !FURN.lava) return; ACT.on = 'lava'; ACT.t = 0; ACT.ly = undefined; S.homeUI = true; document.body.classList.add('tvfocus'); camera.getWorldDirection(_w).multiplyScalar(2).add(camera.position); S.camOverride = lavaCam; ACT.hint = 'c leave';/* (any key leaves; the convention's word) */
  dog.sitReq = true; RUN.calm = loopSnd('calm', [FURN.lava.u, FURN.lava.v]); W(FURN.lava.u, FURN.lava.y, FURN.lava.v, _t); dog.hearT = 99; dog.hearX = _t.x; dog.hearZ = _t.z; }
export function stopAct() { const a = ACT.on; if (!a) return; ACT.on = null; S.homeUI = false; document.body.classList.remove('tvfocus'); dog.sitReq = false;
  if (S.camOverride === lookCam || S.camOverride === lavaCam) S.camOverride = null; S.camSnap = true; camera.near = 0.05; camera.updateProjectionMatrix(); cap.style.opacity = 0;
  if (a === 'look') muffle(false); if (a === 'lava') { loopStop(RUN.calm); RUN.calm = null; dog.hearT = 0; } if (a === 'book') closeBook();
  if (ACT.onStop) { const f = ACT.onStop; ACT.onStop = null; f(a); } }/* (another module's moment: the lights tablet, flatlights.js) */

// ---------------------------------------------------------------- the book: The Anthropocene Reviewed, on Mark's bedside table. Its text is NOT in the game (it is
// copyrighted): the reader loads data/book/anthropocene.json, a file kept on the owner's Mac only (git-ignored, never published:
// data/media_manifest.py lists it only from git, serve.py from disk). Without it a few placeholder pages show how it reads.
// The file's format (paste the text in; either "text", split into pages by itself at paragraph breaks, or "pages", one string a page):
//   { "title": "The Anthropocene Reviewed", "author": "John Green",
//     "chapters": [ { "title": "Introduction", "text": "First paragraph.\n\nSecond paragraph." },
//                   { "title": "You'll Never Walk Alone", "pages": ["the first page's text", "the second page's text"] } ] }
const BOOKF = 'data/book/anthropocene.json';
const bcss = document.createElement('style'); bcss.textContent = `
#bookv{position:fixed;inset:0;z-index:7;display:none;align-items:center;justify-content:center;flex-direction:column;background:rgba(20,18,15,.55);opacity:0;transition:opacity .35s var(--ek-ease,ease);user-select:none}
#bookv.on{display:flex}#bookv.in{opacity:1}
#bookv .bk{position:relative;display:flex;justify-content:center;width:min(92vw,1000px);aspect-ratio:1.5;max-height:78vh;filter:drop-shadow(0 18px 30px rgba(10,8,6,.45))}
#bookv .pg{position:relative;flex:1;padding:6.5% 7% 8%;box-sizing:border-box;background:#f3ecdc url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .3  0 0 0 0 .22  0 0 0 .07 0'/></filter><rect width='160' height='160' filter='url(%23g)'/></svg>");color:#26221c;font:400 clamp(12px,1.45vw,16px)/1.62 'Literata',Georgia,serif;overflow:hidden;cursor:pointer}
#bookv .pg.l{border-radius:4px 0 0 4px;box-shadow:inset -26px 0 30px -18px rgba(60,40,20,.38)}#bookv .pg.r{border-radius:0 4px 4px 0;box-shadow:inset 26px 0 30px -18px rgba(60,40,20,.38)}
#bookv .pg::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent 90%,rgba(0,0,0,.04))}#bookv .pg.l::after{background:linear-gradient(270deg,transparent 90%,rgba(0,0,0,.04))}
#bookv .pg p{margin:0;text-indent:1.4em;text-align:justify;hyphens:auto}#bookv .pg p.first{text-indent:0}
#bookv .pg h2{font:italic 400 1.55em/1.2 'Literata',Georgia,serif;margin:12% 0 9%;text-align:center}
#bookv .pg .no{position:absolute;left:0;right:0;bottom:4.5%;text-align:center;font:400 .8em 'Literata',Georgia,serif;color:#8a8070}
#bookv .pg .run{position:absolute;left:0;right:0;top:3.5%;text-align:center;font:italic 400 .72em 'Literata',Georgia,serif;color:#9a9080;letter-spacing:.04em}
#bookv .pg.blank{cursor:default}
#bookv .ttl{text-align:center;margin-top:30%}#bookv .ttl b{display:block;font:400 2.1em/1.15 'Literata',Georgia,serif;letter-spacing:.01em}#bookv .ttl i{display:block;margin-top:10%;font:italic 400 1.1em 'Literata',Georgia,serif;color:#5f5a52}
#bookv .toc h3{font:500 .72em 'Inter',sans-serif;letter-spacing:.18em;text-align:center;margin:6% 0 7%;color:#5f5a52}
#bookv .toc a{display:flex;align-items:baseline;gap:.5em;padding:.18em 0;color:inherit;text-decoration:none;cursor:pointer}#bookv .toc a:hover{font-style:italic}
#bookv .toc a span{flex:1;border-bottom:1px dotted rgba(38,34,28,.35);transform:translateY(-.3em)}
#bookv .cover{flex:0 0 auto;width:min(46vw,500px);aspect-ratio:.68;max-height:78vh;border-radius:3px 6px 6px 3px;background:#1d2a44 url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='1.4' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0'/></filter><rect width='120' height='120' filter='url(%23g)'/></svg>");box-shadow:inset 9px 0 12px -6px rgba(0,0,0,.5),inset -2px 0 0 rgba(255,255,255,.06);color:#e8c879;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;cursor:pointer;position:relative}
#bookv .cover::before{content:'';position:absolute;inset:5%;border:1px solid rgba(232,200,121,.45)}
#bookv .cover .t{font:400 clamp(24px,3.6vw,44px)/1.12 'Literata',Georgia,serif;letter-spacing:.02em;padding:0 12%}#bookv .cover .rule{width:18%;height:1px;background:rgba(232,200,121,.6);margin:9% 0}
#bookv .cover .a{font:500 clamp(11px,1.1vw,14px) 'Inter',sans-serif;letter-spacing:.28em;text-transform:uppercase}
#bookv .bar{display:flex;align-items:center;gap:14px;margin-top:18px;padding:8px 14px;background:var(--ek-sheet,#efebe2);border:1px solid var(--ek-rule);box-shadow:var(--ek-slip);border-radius:2px;font:400 12px var(--ek-sans,sans-serif);color:var(--ek-ink,#1f1d1a)}
#bookv .bar input[type=range]{width:min(40vw,380px);accent-color:#1f1d1a}#bookv .bar input[type=number]{width:4.2em;font:inherit;padding:2px 4px;border:1px solid var(--ek-rule-2);border-radius:2px;background:var(--ek-paper-2,#e5e0d4);color:inherit}
#bookv .bar .k{color:var(--ek-ink-2,#5f5a52)}
#bookv.flip .bk{animation:bkFlip .3s var(--ek-ease,ease)}@keyframes bkFlip{0%{opacity:.35}100%{opacity:1}}
`; document.head.appendChild(bcss);
const BV = document.createElement('div'); BV.id = 'bookv'; BV.innerHTML = '<div class="bk"></div><div class="bar"><input type="range" min="0" max="1" value="0"><span><input type="number" min="1" value="1"> <span class="of"></span></span><span class="k">← → page · c leave</span></div>'; document.body.appendChild(BV);
const BK = { pages: null, spread: 0, title: 'The Anthropocene Reviewed', author: 'John Green', chapters: [], loading: false };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function paginate(text, n = 1150) { const paras = String(text).split(/\n\s*\n/).map(s => s.trim()).filter(Boolean), out = []; let cur = '';
  for (let p of paras) { while (p.length) { if (cur.length + p.length + 2 <= n) { cur += (cur ? '\n\n' : '') + p; p = ''; } else if (!cur && p.length > n) { let cut = p.lastIndexOf(' ', n); if (cut < n * 0.6) cut = n; out.push(p.slice(0, cut)); p = p.slice(cut).trim(); }/* (a long paragraph runs on over the page) */ else { out.push(cur); cur = ''; } } }
  if (cur) out.push(cur); return out; }
function buildPages(j) { BK.title = j.title || BK.title; BK.author = j.author || BK.author; BK.chapters = []; const P = [{ kind: 'title' }, { kind: 'toc' }];/* the spreads: [title | contents], then the text, two pages a spread */
  (j.chapters || []).forEach((c, ci) => { if (P.length % 2) P.push({ kind: 'blank' }); const pages = c.pages || paginate(c.text || ''); BK.chapters.push({ title: c.title || `Chapter ${ci + 1}`, at: P.length });
    (pages.length ? pages : ['']).forEach((t, i) => P.push({ kind: 'text', ch: ci, first: i === 0, t })); });
  let n = 0; for (const p of P) if (p.kind === 'text' || p.kind === 'blank') p.no = ++n; else p.no = 0; BK.pages = P; }
const PLACEHOLDER = { chapters: ['Chapter one', 'Chapter two', 'Chapter three'].map(t => ({ title: t, pages: ['Page text goes here.', 'Page text goes here.', 'Page text goes here.'] })) };
function loadBook() { if (BK.pages || BK.loading) return; if (!hasMedia(BOOKF)) { buildPages(PLACEHOLDER); return; }
  BK.loading = true; buildPages(PLACEHOLDER); fetch(BOOKF).then(r => r.ok ? r.json() : null).then(j => { if (j && j.chapters) { buildPages(j); if (ACT.on === 'book') render(); } }).catch(() => {}).finally(() => { BK.loading = false; }); }
const spreads = () => 1 + Math.ceil(BK.pages.length / 2);/* (spread 0: the closed book, its cover) */
function pageHTML(p) { if (!p) return '';
  if (p.kind === 'title') return `<div class="ttl"><b>${esc(BK.title)}</b><i>${esc(BK.author)}</i></div>`;
  if (p.kind === 'toc') return `<div class="toc"><h3>CONTENTS</h3>${BK.chapters.map((c, i) => `<a data-ch="${i}"><em>${esc(c.title)}</em><span></span>${BK.pages[c.at].no}</a>`).join('')}</div>`;
  if (p.kind === 'blank') return `<div class="no">${p.no}</div>`;
  const c = BK.chapters[p.ch], body = String(p.t).split(/\n\s*\n/).map((s, i) => `<p${i === 0 && p.first ? ' class="first"' : ''}>${esc(s)}</p>`).join('');
  return `${p.first ? `<h2>${esc(c.title)}</h2>` : `<div class="run">${esc(c.title)}</div>`}${body}<div class="no">${p.no}</div>`; }
function render() { const bk = BV.firstChild, s = BK.spread, n = spreads(), R = BV.querySelector('input[type=range]'), N = BV.querySelector('input[type=number]');
  if (s === 0) bk.innerHTML = `<div class="cover"><div class="t">${esc(BK.title)}</div><div class="rule"></div><div class="a">${esc(BK.author)}</div></div>`;
  else { const L = BK.pages[(s - 1) * 2], Rr = BK.pages[(s - 1) * 2 + 1]; bk.innerHTML = `<div class="pg l${L ? '' : ' blank'}">${pageHTML(L)}</div><div class="pg r${Rr ? '' : ' blank'}">${pageHTML(Rr)}</div>`; }
  R.max = n - 1; R.value = s; const last = BK.pages.reduce((m, p) => Math.max(m, p.no), 0), here = s === 0 ? 0 : ([BK.pages[(s - 1) * 2], BK.pages[(s - 1) * 2 + 1]].find(p => p && p.no) || { no: 0 }).no;/* (the left page's number) */
  N.max = last; if (document.activeElement !== N) N.value = here || ''; BV.querySelector('.of').textContent = `/ ${last}`;
  BV.classList.remove('flip'); void BV.offsetWidth; BV.classList.add('flip'); }
function turn(d) { const s = clamp(BK.spread + d, 0, spreads() - 1); if (s === BK.spread) return; BK.spread = s; pageSnd(); render(); }
function goPage(no) { const i = BK.pages.findIndex(p => p.no >= no); if (i < 0) return; BK.spread = 1 + Math.floor(i / 2); pageSnd(); render(); }
BV.addEventListener('click', e => { if (ACT.on !== 'book') return; const a = e.target.closest('a[data-ch]'); if (a) { const c = BK.chapters[+a.dataset.ch]; BK.spread = 1 + Math.floor(c.at / 2); pageSnd(); render(); return; }
  if (e.target.closest('.cover')) { turn(1); return; } const pg = e.target.closest('.pg'); if (pg) turn(pg.classList.contains('l') ? -1 : 1); });
BV.querySelector('input[type=range]').addEventListener('input', e => { BK.spread = +e.target.value; render(); });
BV.querySelector('input[type=number]').addEventListener('change', e => { const v = parseInt(e.target.value, 10); if (v > 0) goPage(v); e.target.blur(); });
function openBook() { if (ACT.on) return; loadBook(); ACT.on = 'book'; ACT.t = 0; S.homeUI = true; ACT.hint = ''; BK.spread = 0; render(); BV.classList.add('on'); requestAnimationFrame(() => BV.classList.add('in')); setTimeout(() => BV.classList.add('in'), 30);
  document.body.classList.add('tvfocus'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} dog.sitReq = true; pageSnd(); }
function closeBook() { BV.classList.remove('in'); setTimeout(() => { if (ACT.on !== 'book') BV.classList.remove('on'); }, 360); }
export const book = { BK, open: openBook, turn, goPage, render, chapter: i => { const c = BK.chapters[i]; if (c) { BK.spread = 1 + Math.floor(c.at / 2); render(); } } };/* (for tests) */

// ---------------------------------------------------------------- keys while one of these is on (capture: before home.js and the game)
addEventListener('keydown', e => { if (!ACT.on || !S.indoor || S.menuOpen) return; const k = e.code;
  if (ACT.on === 'book' && e.target && /INPUT/.test(e.target.tagName) && e.target.closest('#bookv')) { e.stopImmediatePropagation(); return; }/* (typing a page number: only the field's) */
  if (k === 'Escape' || e.metaKey || e.ctrlKey) return;/* (ESC: the menu's) */
  const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (ACT.on === 'lava') { if (!/^(Shift|Alt|Meta|Control)/.test(k) && !e.repeat && ACT.t > 0.6) stopAct(); eat(); return; }/* any key, and back */
  if (ACT.on === 'look') { if (k === 'KeyC' || k === 'KeyX') { if (!e.repeat) stopAct(); eat(); return; } if (/^(Key[WASD]|Arrow)/.test(k)) { stopAct(); return; } eat(); return; }
  if (ACT.on === 'book') { if (k === 'KeyC' || k === 'KeyX') { if (!e.repeat) stopAct(); } else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'Space' || k === 'KeyD') turn(1); else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'KeyA') turn(-1);
    else if (k === 'Home') { BK.spread = 0; render(); } else if (k === 'End') { BK.spread = spreads() - 1; render(); } eat(); } }, true);

// ---------------------------------------------------------------- every frame (home.js)
export const actBusy = () => !!ACT.on;
export function updateActs(dt, L, indoor) {
  if (indoor && !ACT.wasIn) ACT.bombUsed = false;/* (in from the town: a new bath bomb) */ ACT.wasIn = indoor;
  if (!indoor) { if (ACT.on) stopAct(); for (const k in RUN.taps) tap(RUN.taps[k].T); for (const k in RUN.laun) { loopStop(RUN.laun[k].snd); delete RUN.laun[k]; } return; }/* (out of the flat: the taps off, the machines stop) */
  if (ACT.on) { ACT.t += dt; if (ACT.on === 'look') { dog.wishT = 0.3; dog.sitReq = true; if (ACT.t > 1.4) cap.style.opacity = 1; }
    if (ACT.on === 'lava' && RUN.calm) RUN.calm.g.gain.value = 0.05 * clamp(ACT.t / 2.5, 0, 1);
    if (ACT.on === 'book' && L && !onBed(L)) stopAct(); }
  updFlush(dt); updTaps(dt); updLaundry(dt); updBomb(dt); }
try { window.__mikoFlat = { LOOKS, PICK, ACT, RUN, book, addInteraction, startLook, startLava, stopAct, flush: i => flush(TOIL[i]), tap: i => tap(TAPS[i]), laundry: i => laundry(LAUN[i]), bomb, nextPick }; } catch (e) {}/* (for tests) */
