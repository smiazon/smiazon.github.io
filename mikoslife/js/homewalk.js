// ============================================================================
//  The walk (2026-12-13, the owner: "should we walk her together?"): now and then Emily wins, and Mark, Emily and Miko go out together.
//  Out of DOMO's street door on Rue Wellington, round the Square des Frères-Charon to Rue Marguerite-D'Youville, north to Rue de la Commune
//  and the park by the water (a pause there, looking out), down the park to the Marché des Éclusiers corner, west along Rue McGill, south on
//  Wellington and home: the owner's own loop (data/raw/walk_ref, personal). The way between the corners is the town's own walking grid
//  (nav.js walkRoute: sidewalks and paths), so it never cuts through a wall.
//  Miko is on the lead: she trots at Emily's side, the keys can only nudge her a little (the lead holds her), C looks round. The camera is the
//  film's: a shot ahead as they come out, behind, a tracking shot from the side, a wide one at the water. Long quiet stretches, then a few
//  words: the everyday (homelines.js TOPICS, WALK_SMALL) and each walk its own deeper talk (WALK_DEEP, never the same one twice running).
//  A held Enter or Space skips home. Back inside, life goes on (homelife.js).
//  __mikoHome.walk() forces it.
// ============================================================================
import { THREE, S, camera, solidAt } from './core.js';
import { APT, heightAt, maskAt, M as MK, TREES } from './world.js';
import { camRay } from './camcol.js';
import { SHOWN } from './people.js';
import { dog } from './actors.js';
import { walkRoute, walkGrid, NAV } from './nav.js';
import { TOPICS, WALK_SMALL, WALK_SPOT, WALK_DEEP } from './homelines.js';
import { ffMark } from './homebark.js';/* (2026-12-13, the owner: G held hurries the walk, a small mark says so) */

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, rnd = (a, b) => a + Math.random() * (b - a), pick = A => A[Math.floor(Math.random() * A.length)];
const sm = t => t * t * (3 - 2 * t), angD = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
/* the loop's corners (the game's own street data, data/mapstreets.json), and the shot for the stretch from each */
const WP = [[112, 622, 'side'], [156, 644, 'behind'], [179, 599, 'side'], [251, 482, 'behind', 'commune'], [306, 456, 'behind', 'water'], [296, 560, 'side'], [297, 636, 'behind'],
  [291, 648, 'side', 'mcgill'], [179, 599, 'behind'], [132, 576, 'front'], [112, 622, 'front', 'home']];
const SPEED = 1.0,/* (2026-12-13, the owner: a slow walking pace) */ KEYS_OK = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyC', 'Escape', 'ShiftLeft', 'ShiftRight']);
const WK = { on: false, ph: '', t: 0, P: null, C: null, L: 0, s: 0, tags: [], stopT: 0, stopped: {}, shot: '', shotT: 0, cam: new THREE.Vector3(), look: new THREE.Vector3(), camInit: false,
  talk: null, gap: 0, deep: null, di: 0, small: 0, hold: 0, n: 0, log: [] };
let HL = null, veil = null, ring = null;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _g = new THREE.Vector3();

export function makeWalk(hl) { HL = hl; return { can, start, step, on: () => WK.on, WK }; }
const night = () => { const h = window.__miko && window.__miko.clock ? window.__miko.clock.CLK.h : 12; return h >= 21.5 || h < 7.5; };
function can() { return !WK.on && S.indoor && !S.cine && !S.menuOpen && !S.tvFocus && !night() && !!APT.door && !document.body.classList.contains('pausemenu') && !(window.__mikoDream && window.__mikoDream.st && window.__mikoDream.st !== 'idle'); }

// ---------------------------------------------------------------- the way: the corners joined along the walking grid
function build() {
  const dy = APT.doorYaw || 0, [dx, dz] = APT.door, s0 = [dx + Math.sin(dy) * 2.4, dz + Math.cos(dy) * 2.4];
  const P = [s0], tags = [{ i: 0, shot: 'front', spot: null }]; let prev = s0; const keepEnd = NAV.end;
  for (const [x, z, shot, spot] of WP) {
    let r = null; NAV.end = null; try { r = walkRoute(prev[0], prev[1], x, z); } catch (e) { r = null; }
    const end = r && NAV.end ? [NAV.end[0], NAV.end[1]] : [x, z]; if (!r) r = [prev, end];
    const pts = r.slice(1, -1).concat([end]).filter(q => { const m = maskAt(q[0], q[1]); return m !== MK.BLD && m !== MK.WATER; });
    tags.push({ i: P.length, shot, spot }); for (const q of pts) P.push(q); prev = P[P.length - 1]; }
  NAV.end = keepEnd;
  /* home: the last stretch ends a step along from where they came out, by the door */
  const e = [s0[0] + Math.cos(dy) * 1.4, s0[1] - Math.sin(dy) * 1.4]; P.push(e);
  /* the same point twice (a corner the grid snapped onto) would make a zero stretch: out */
  const Q = [P[0]], map = [0]; for (let i = 1; i < P.length; i++) { if (Math.hypot(P[i][0] - Q[Q.length - 1][0], P[i][1] - Q[Q.length - 1][1]) > 0.25) Q.push(P[i]); map[i] = Q.length - 1; }
  const C = [0]; for (let i = 1; i < Q.length; i++) C.push(C[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  WK.P = Q; WK.C = C; WK.L = C[C.length - 1]; WK.tags = tags.map(t => ({ ...t, s: C[map[Math.min(t.i, map.length - 1)] || 0] })).sort((a, b) => a.s - b.s);
  return WK.L > 50; }
/* a point along the way at s, and its heading (smoothed over a couple of metres) */
function at(s, out) { const P = WK.P, C = WK.C; s = clamp(s, 0, WK.L); let i = 1; while (i < C.length - 1 && C[i] < s) i++; const k = (s - C[i - 1]) / Math.max(1e-6, C[i] - C[i - 1]);
  out[0] = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k; out[1] = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k; return out; }
const _p0 = [0, 0], _p1 = [0, 0], _p2 = [0, 0];
function head(s) { at(s - 1.5, _p1); at(s + 1.5, _p2); return Math.atan2(_p2[0] - _p1[0], _p2[1] - _p1[1]); }
const tagAt = s => { let t = WK.tags[0]; for (const q of WK.tags) if (q.s <= s + 0.01) t = q; return t; };

// ---------------------------------------------------------------- start and end: a fade to black either way
function veilEl() { if (veil) return veil; veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:46;transition:opacity .9s ease'; document.body.appendChild(veil);
  ring = document.createElement('div'); ring.style.cssText = 'position:fixed;right:max(4vw,22px);bottom:max(4vh,22px);z-index:47;width:34px;height:34px;pointer-events:none;opacity:0;transition:opacity .2s';
  ring.innerHTML = '<svg viewBox="0 0 40 40" style="width:100%;height:100%;transform:rotate(-90deg)"><circle cx="20" cy="20" r="16" pathLength="1" style="fill:none;stroke:rgba(247,244,236,.25);stroke-width:2.5"/><circle class="f" cx="20" cy="20" r="16" pathLength="1" style="fill:none;stroke:#f7f4ec;stroke-width:2.5;stroke-dasharray:1;stroke-dashoffset:1;stroke-linecap:round"/></svg>';
  document.body.appendChild(ring); return veil; }
const fade = (a, s = 0.9) => { const v = veilEl(); v.style.transition = `opacity ${s}s ease`; v.style.opacity = String(a); };
const SKIPK = ['Enter', 'NumpadEnter', 'Space'];
function keyGate(e) { if (!WK.on) return false; if (e.code === 'KeyG') { if (WK.ph === 'walk') WK.ff = true; return true; }/* (held: fast forward) */ if (SKIPK.includes(e.code)) { if (!e.repeat && WK.ph === 'walk') WK.hold = WK.hold || 0.0001; return true; } return !KEYS_OK.has(e.code); }
addEventListener('keyup', e => { if (SKIPK.includes(e.code)) { WK.hold = 0; if (ring) ring.style.opacity = 0; } if (e.code === 'KeyG' && WK.on) { ffOff(); e.stopImmediatePropagation(); } }, true);
addEventListener('blur', () => ffOff());
function ffOff() { if (!WK.ff) return; WK.ff = false; S.slowMo = 1; ffMark(false); }

function start() { if (WK.on || !APT.door) return false; Object.assign(WK, { on: true, ph: 'out', t: 0, hold: 0, stopped: {}, talk: null, gap: rnd(6, 10), small: 0, di: 0, shot: '', camInit: false, n: (WK.n || 0) + 1 });
  /* this walk's deeper talk: the next of the sets, never the last one again (kept as a count: miko.walks) */
  let k = 0; try { k = +(localStorage.getItem('miko.walks') || 0); } catch (e) {} WK.deep = WALK_DEEP[k % WALK_DEEP.length]; WK.k = k;
  HL.abortAll(); fade(1, 0.9); HL.log('both', 'the walk: out'); return true; }
function goOut() {
  S.cine = true; S.keyGate = keyGate; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  if (S.indoor && window.__miko && window.__miko.dbg) window.__miko.dbg.leaveHome();
  WK.ph = 'grid'; WK.t = 0; }
/* at black, out on the street: the town's walking grid read (a few seconds after coming out), then the way */
function wayOut() {
  if (!build()) { HL.log('both', 'the walk: no way found'); WK.ph = 'in'; WK.t = 0; return; }
  WK.s = 0; WK.lay = undefined; WK.cand = -1; at(0.8, _p0); const y = head(0.8); for (const p of HL.both()) { p.wu = 0; p.wa = y; } const d = dogAnchor(0.8, _pb); dog.mv = null; dog.vy = 0; dog.pos.set(d[0], heightAt(d[0], d[1]) + 0.05, d[1]); dog.yaw = y;
  S.camOut = camFn; WK.ph = 'walk'; WK.t = 0; fade(0, 1.6); HL.log('both', 'the walk: ' + WK.L.toFixed(0) + ' m, ' + WK.P.length + ' points'); }
function finish() { ffOff(); WK.ph = 'in'; WK.t = 0; WK.hold = 0; if (ring) ring.style.opacity = 0; fade(1, 0.9); }
function goIn() { if (!S.indoor && window.__miko && window.__miko.dbg) window.__miko.dbg.walkIn(); WK.ph = 'wait'; WK.t = 0; }
function done() { ffOff(); S.camOut = null; S.auto = null; if (S.keyGate === keyGate) S.keyGate = null; S.cine = false; WK.on = false; WK.ph = ''; const E = HL.PPL.Emily.b; if (E) { E.prop = E._propWas; E.leash = null; E._leashed = false; }
  try { localStorage.setItem('miko.walks', String((WK.k || 0) + 1)); } catch (e) {} HL.home(); fade(0, 1.4); HL.log('both', 'the walk: home'); }

// ---------------------------------------------------------------- every frame while it's on (homelife.js step hands over)
const LEASH = { slot: 0, px: 0, pz: 0, hand(k, out) { const f = 0.3; return out.set(dog.pos.x + Math.sin(dog.yaw) * f, dog.pos.y + 0.36, dog.pos.z + Math.cos(dog.yaw) * f); } };
const _pa = [0, 0], _pb = [0, 0];
/* (2026-12-13, the owner: clipped on in the hall before they go) Emily's lead on Miko while home life still has them (homelife.js draw) */
export function leashOn(b, on) { if (!b) return; if (on) { if (!b._leashed) { b._leashed = true; b._propHome = b.prop; } b.prop = 'leash'; b.leash = LEASH; LEASH.px = dog.pos.x; LEASH.pz = dog.pos.z; }
  else if (b._leashed) { b._leashed = false; b.prop = b._propHome; b.leash = null; } }
function dogAnchor(s, out) { if (WK.stopT > 0 && WK.lay !== undefined) { const y = WK.lay; at(s, out); out[0] += Math.sin(y) * 0.8 + Math.cos(y) * 1.0; out[1] += Math.cos(y) * 0.8 - Math.sin(y) * 1.0; return out; }
  const y = head(s + 1.2); at(s + 1.2, out); out[0] += Math.cos(y) * 0.95; out[1] -= Math.sin(y) * 0.95; return out; }/* (a step ahead, on Emily's outer side) */
export function step(dt, Mb, Eb) {
  const paused = S.menuOpen || document.body.classList.contains('pausemenu'); if (paused) dt = 0; WK.t += dt;
  const PP = HL.PPL; PP.Mark.b = Mb; PP.Emily.b = Eb;
  if (WK.ph === 'out') { if (WK.t > 1.0) goOut(); HL.hideAll(); return; }
  if (WK.ph === 'grid') { if (walkGrid() || WK.t > 25) wayOut(); if (WK.ph === 'grid') { HL.hideAll(); return; } }
  if (WK.ph === 'wait') { if (S.indoor && WK.t > 0.4) done(); else if (WK.t > 6) done(); HL.hideAll(); return; }
  if (WK.ph === 'in') { if (WK.t > 1.0) goIn(); drawAll(0); return; }
  if (WK.ph !== 'walk') return;
  /* G held: the walk and the world hurry (S.slowMo, main.js: Miko keeps up), never past ~0.05 s a step */
  if (WK.ff) { const k = clamp(0.05 / Math.max(dt, 0.008), 1, 3); S.slowMo = k; dt *= k; ffMark(true); }
  /* the skip: Enter or Space held 0.6 s */
  if (WK.hold > 0) { WK.hold += dt; if (ring) { ring.style.opacity = 1; ring.querySelector('.f').style.strokeDashoffset = String(1 - Math.min(1, WK.hold / 0.6)); } if (WK.hold > 0.6) { finish(); return; } }
  /* along the way; a pause at the water (and a moment by the door at the end) */
  const tg = tagAt(WK.s); if (tg.spot && !WK.stopped[tg.spot] && WK.s >= tg.s) { WK.stopped[tg.spot] = true; if (tg.spot === 'water') { WK.stopT = rnd(20, 26); WK.spot = 'water'; } spotLine(tg.spot); }
  let v = SPEED; if (WK.stopT > 0) { WK.stopT -= dt; v = 0; } WK.s = Math.min(WK.L, WK.s + v * dt);
  if (WK.s >= WK.L - 0.05) { WK.endT = (WK.endT || 0) + dt; if (WK.endT > 3.2) { WK.endT = 0; finish(); } }
  talkStep(dt); drawAll(dt, v); leashMiko(dt, v);
  /* C: the game's own camera a while, to look round (the mouse); let go and the film's comes back */
  const keys = window.__miko && window.__miko.keys, look = !!(keys && keys.KeyC); if (look && S.camOut === camFn) S.camOut = null; else if (!look && S.camOut !== camFn) { S.camOut = camFn; WK.camInit = false; } }
function drawAll(dt, v = 0) {
  const PP = HL.PPL, s = WK.s; at(s, _p0); const water = WK.stopT > 0, look = water ? waterYaw() : head(s);
  /* (the line they stand along turns with them: at the water they stand side by side facing it, not one behind the other) */
  WK.lay = WK.lay === undefined ? look : WK.lay + angD(WK.lay, look) * Math.min(1, dt * 1.5); const y = WK.lay, cy = Math.cos(y), sy = Math.sin(y);
  [['Mark', -0.42], ['Emily', 0.42]].forEach(([who, off]) => { const p = PP[who], b = p.b; if (!b || !b.ready) return;
    const x = _p0[0] + cy * off, z = _p0[1] - sy * off; p.wa = p.wa === undefined ? look : p.wa + angD(p.wa, look) * Math.min(1, dt * 4);
    const talking = p.talkT > 0; let clip = v > 0 ? (who === 'Emily' ? 'walkLeash' : 'walk') : (talking ? 'talk' : 'idle');
    if (who === 'Emily') { if (b._propWas === undefined) b._propWas = b._leashed ? b._propHome : b.prop; b.prop = 'leash'; b.leash = LEASH; LEASH.px = dog.pos.x; LEASH.pz = dog.pos.z; }
    b.play(clip, dt, v > 0 ? v / 1.15 : 1); b.pull = 0; b.mood = undefined;
    const q = PP[who === 'Mark' ? 'Emily' : 'Mark']; b.lookAt = WK.talk && q.b && q.b.slot >= 0 ? q.b.hand(2, p.eye || (p.eye = new THREE.Vector3())) : null;
    _g.set(x, heightAt(x, z), z); b.show(_g.x, _g.y, _g.z, p.wa, camera.position.distanceTo(_g), 0, 0); if (b.fl) b.fl.flags = 0; p.vis = true; p.wx = x; p.wz = z; }); }
/* which way the water is from where they stand: the side of the path that's river */
function waterYaw() { const y = head(WK.s); for (const sd of [1, -1]) { const a = y + sd * Math.PI / 2; if (maskAt(_p0[0] + Math.sin(a) * 25, _p0[1] + Math.cos(a) * 25) === MK.WATER) return a; } return y + Math.PI / 2; }
/* Miko: walked toward her place at Emily's side; the keys can take her a little way, the lead brings her back */
function leashMiko(dt, v) { const A = dogAnchor(WK.s, _pa), dx = A[0] - dog.pos.x, dz = A[1] - dog.pos.z, d = Math.hypot(dx, dz);
  const vx = dx * 1.4 + (v > 0 ? Math.sin(head(WK.s)) * v : 0), vz = dz * 1.4 + (v > 0 ? Math.cos(head(WK.s)) * v : 0), sp = Math.hypot(vx, vz);
  S.auto = sp > 0.15 ? () => ({ dx: vx / sp, dz: vz / sp, mag: clamp(sp / 3.2, 0.12, 1) }) : () => ({ dx: 0, dz: 0, mag: 0 });
  if (d > 1.3) { const k = (d - 1.3) / d;/* (the lead holds her: she can't pull away) */ dog.pos.x += dx * k; dog.pos.z += dz * k; dog.pos.y = Math.max(dog.pos.y, heightAt(dog.pos.x, dog.pos.z)); } }

// ---------------------------------------------------------------- talk: a few words, then a long quiet
function spotLine(k) { const L = WALK_SPOT[k]; if (L) begin(HL.fillM(pick(L)), true); }
function begin(th, now) { if (WK.talk && !now) return; WK.talk = { th, i: 0, t: now ? 0.8 : 0 }; }
function talkStep(dt) {
  if (!WK.talk) { WK.gap -= dt; if (WK.gap > 0 || WK.ph !== 'walk') return; WK.small++;
    /* every other time something deeper (this walk's own, in order), else the everyday */
    let th; if (WK.small % 2 === 0 && WK.di < WK.deep.length) th = HL.fillM(WK.deep[WK.di++]);
    else if (Math.random() < 0.5) th = HL.fillM(pick(WALK_SMALL)); else { const tp = pick(TOPICS.filter(t => !t.walk)); th = HL.fillM(pick(tp.v)); }
    begin(th); return; }
  const T = WK.talk; T.t -= dt; if (T.t > 0) return;
  if (T.i >= T.th.length) { WK.talk = null; WK.gap = rnd(28, 55); return; }/* (long quiet stretches: just walking) */
  const [who, txt] = T.th[T.i++]; HL.say(HL.PPL[who], txt); T.t = clamp(2.2 + txt.length * 0.06, 2.6, 5) + rnd(0.7, 1.6); }

// ---------------------------------------------------------------- the camera: the film's, a few kinds of shot; C looks round (the game's own camera)
/* each kind of shot has a few places it can stand (along the way: f ahead, r to Emily's side, h up; at the water: back from it, along it).
   The first that sees all three of them (both their heads and Miko) is taken, and kept until something comes between: then the next */
const SHOTS = {
  front: [[5.5, 0.7, 1.5], [5.5, -1.3, 1.5], [4.2, 1.9, 1.4], [7, 0.2, 2.3], [3.8, -0.5, 1.3], [8.5, 1.6, 3.2], [6.5, -2.4, 2.4]],
  behind: [[-5, 0.6, 2.0], [-5, -1.3, 2.0], [-4, 1.8, 1.8], [-6.5, 0, 2.9], [-3.6, -0.5, 1.7], [-8, 1.2, 3.6]],
  side: [[3.4, 3.8, 1.6], [3.4, -3.8, 1.6], [5, 2.6, 1.8], [2.4, 4.6, 1.5], [5, -2.6, 1.8], [6, 0.5, 2.3], [-4, 2.5, 2]],
  wide: [[-6.5, 1.2, 1.9], [-6.5, -1.2, 1.9], [-5, 3.2, 1.7], [-5, -3.2, 1.7], [-8.5, 0, 2.8], [-4, 0.4, 1.6]] };
SHOTS.home = SHOTS.front;
const TG = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _c = new THREE.Vector3(), _d = new THREE.Vector3(); let NEART = [], nearAt = [0, 0];
function nearTrees(gx, gz) { if (Math.hypot(gx - nearAt[0], gz - nearAt[1]) < 8 && NEART.length !== undefined && WK.ntOk) return; WK.ntOk = true; nearAt = [gx, gz];
  NEART = TREES.filter(t => Math.abs(t.x - gx) < 34 && Math.abs(t.z - gz) < 34); }
/* is p inside a tree (trunk or crown)? */
function inTree(x, y, z) { for (const t of NEART) { const dx = x - t.x, dz = z - t.z, d2 = dx * dx + dz * dz; if (d2 < 0.3 && y < t.y + t.h * 0.6) return true;
    const cy = t.y + t.h * 0.62, rr = (t.r || 2) * 0.9, dy = (y - cy) * 1.25; if (d2 + dy * dy < rr * rr && y > t.y + t.h * 0.3) return true; } return false; }
/* nothing between the camera and any of the three: walls, the ground, posts and trunks (the town's colliders), the drawn town (camcol), tree crowns */
/* and the passers-by: one walking across the lens fills half the frame */
let PEDS = [];
function nearPeds(gx, gz) { PEDS.length = 0; const M = HL.PPL.Mark.b, E = HL.PPL.Emily.b; for (const b of SHOWN) if (b !== M && b !== E && b.slot >= 0 && Math.abs(b.px - gx) < 30 && Math.abs(b.pz - gz) < 30) PEDS.push(b); }
const inPed = (x, y, z, r) => { for (const b of PEDS) if ((x - b.px) ** 2 + (z - b.pz) ** 2 < r * r && y < b.py + 1.85) return true; return false; };
function seesAll(c) { if (inTree(c.x, c.y, c.z) || inPed(c.x, c.y, c.z, 1.1) || solidAt(c.x, c.z, c.y, 0.3) || maskAt(c.x, c.z) === MK.BLD || heightAt(c.x, c.z) > c.y - 0.3) return false;
  for (const t of TG) { _d.subVectors(t, c); const L = _d.length(); if (L < 0.5) return false; _d.multiplyScalar(1 / L);
    for (let k = 0.35; k < L - 0.55; k += 0.35) { const x = c.x + _d.x * k, y = c.y + _d.y * k, z = c.z + _d.z * k;
      if (maskAt(x, z) === MK.BLD || heightAt(x, z) > y - 0.05 || solidAt(x, z, y, 0.08) || inTree(x, y, z) || inPed(x, y, z, 0.4)) return false; }
    if (camRay(c.x, c.y, c.z, _d.x, _d.y, _d.z, L - 0.6) < L - 0.6) return false; }
  return true; }
function spot(shot, i, gx, gy, gz, y, out) { const L = SHOTS[shot], [F, Rr, h] = L[i]; let fx = Math.sin(y), fz = Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
  return out.set(gx + fx * F + rx * Rr, gy + h, gz + fz * F + rz * Rr); }
function shotFor() { const tg = tagAt(WK.s); if (WK.stopT > 0) return 'wide'; if (WK.s < 14) return 'front'; if (WK.L - WK.s < 16) return 'home';
  /* within a long stretch, now and then from behind for a while */
  const k = Math.floor((WK.s - tg.s) / 26); return tg.shot !== 'behind' && k % 3 === 2 ? 'behind' : tg.shot; }
function camFn(cam, dt) {
  const M = HL.PPL.Mark, E = HL.PPL.Emily; if (M.wx === undefined) return false;
  const gx = (M.wx + E.wx) / 2, gz = (M.wz + E.wz) / 2, gy = heightAt(gx, gz), shot = shotFor(), y = shot === 'wide' ? (WK.lay ?? head(WK.s)) : head(WK.s);
  TG[0].set(M.wx, heightAt(M.wx, M.wz) + 1.4, M.wz); TG[1].set(E.wx, heightAt(E.wx, E.wz) + 1.4, E.wz); TG[2].set(dog.pos.x, dog.pos.y + 0.3, dog.pos.z); nearTrees(gx, gz);
  if (shot !== WK.shot) { WK.shot = shot; WK.camInit = false; WK.cand = -1; }
  /* every quarter second: is the shot in use still clear? if not, the first one that is (a cut) */
  WK.chk = (WK.chk || 0) - dt; WK.sinceCut = (WK.sinceCut || 0) + dt; if (WK.cand < 0 || (WK.chk <= 0 && WK.sinceCut > 2)) {/* (a shot held at least 2 s: no flicker of cuts) */ WK.chk = 0.25; nearPeds(gx, gz); const n = SHOTS[shot].length;
    const ok = WK.cand >= 0 && seesAll(spot(shot, WK.cand, gx, gy, gz, y, _c)) && seesAll(WK.cam);
    if (!ok) { let pickI = -1; for (let i = 0; i < n; i++) if (i !== WK.cand && seesAll(spot(shot, i, gx, gy, gz, y, _c))) { pickI = i; break; }
      if (pickI < 0) pickI = WK.cand >= 0 ? WK.cand : 0; if (pickI !== WK.cand) { WK.cand = pickI; WK.camInit = false; WK.cuts = (WK.cuts || 0) + 1; WK.sinceCut = 0; } } }
  const c = spot(shot, WK.cand, gx, gy, gz, y, _a), l = _b;
  if (shot === 'wide') l.set(gx + Math.sin(y) * 12, gy + 1.5, gz + Math.cos(y) * 12);/* (out over the river, the far shore behind them) */
  else if (shot === 'behind') l.set(gx + Math.sin(y) * 2.5, gy + 0.85, gz + Math.cos(y) * 2.5);
  else l.set((M.wx + E.wx + dog.pos.x) / 3, gy + 0.95, (M.wz + E.wz + dog.pos.z) / 3);/* (the middle of the three of them, Miko on the lead in frame) */
  if (!WK.camInit) { WK.cam.copy(c); WK.look.copy(l); WK.camInit = true; } else { const k = Math.min(1, dt * 2.2); WK.cam.lerp(c, k); WK.look.lerp(l, Math.min(1, dt * 3)); }
  cam.position.copy(WK.cam); cam.lookAt(WK.look); cam.fov = shot === 'wide' ? 55 : 48; cam.near = 0.1; cam.updateProjectionMatrix(); return true; }
window.__mikoWalk = WK;
