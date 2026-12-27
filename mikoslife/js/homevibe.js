// ============================================================================
//  Home, the balcony: X at the little table sits Miko on the folding chair by the door, a joint lit at the corner of her mouth, and the
//  camera turns out over the glass rail to Rue King. X again takes a puff (the tip glows, a slow breath in, then the smoke comes out of
//  her mouth and drifts up and out over the rail); between puffs a thin wisp curls off the tip. C or walking off (W A S D, the arrows)
//  ends it: the joint goes, she gets down, the camera comes back. Nothing is saved: a Continue finds her on the chair, as anywhere.
//  The smoke is the town's own soft points (actors.js softFx: no new draw), the sounds the game's noise, filtered, into the sfx bus.
// ============================================================================
import { S, THREE, camera, damp, renderer, APTU, solidAt } from './core.js';
import { APT, heightAt } from './world.js';
import { tune, radioOn, radioStation, stationUnlocked, STATIONS, setRadioRoom } from './radio.js';
import { dog, D, fx, softFx, moveToPose } from './actors.js';
import { AU, recPlay, occAt } from './audio.js';
import { FURN } from './homefurn.js';

export const VB = { on: false, t: 0, ph: 'idle', pt: 0, glow: 0, wisp: 0, puffs: 0, shot: 0, st: 0, fade: 0, hold: 0, out: 0, recent: [], seen: new Set(), last: 0 };
export const VB_PROMPT = { k: 'puff', label: 'X puff' };
const P = [];/* the smoke: { x y z vx vy vz s0 s1 a life t } */
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _o = new THREE.Vector3(), _look = new THREE.Vector3(), _w = new THREE.Vector3();
let J = null, tipM = null, from = null;

// ---------------------------------------------------------------- the joint, at the side of her mouth (on the jaw, so it rides with it)
function joint() { if (J || !D.jaw) return J;
  J = new THREE.Group(); J.position.set(0.017, -0.007, 0.047); J.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.42, -0.2, 0.88).normalize());
  const paper = new THREE.MeshLambertMaterial({ color: 0xf2ede2, emissive: 0x3a342a }), crutch = new THREE.MeshLambertMaterial({ color: 0xd9c49a, emissive: 0x2a2010 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0042, 0.064, 7).translate(0, 0.04, 0), paper), cr = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.012, 7).translate(0, 0.004, 0), crutch);
  tipM = new THREE.MeshBasicMaterial({ color: 0xff6a20 }); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0058, 7, 5), tipM); tip.position.y = 0.073; tip.scale.y = 0.7; J.userData.tip = tip;
  J.add(body, cr, tip); J.traverse(o => { o.userData.noFig = true; o.frustumCulled = false; }); J.visible = false; D.jaw.add(J); return J; }
const tipAt = v => { J.userData.tip.getWorldPosition(v); return v; };

// ---------------------------------------------------------------- sounds: a lighter, a breath in through the paper, the breath out
function out() { const c = AU.ctx; return c && AU.on && AU.noise && AU.sfx ? c : null; }
function hush(c, t0, dur, type, f0, f1, q, peak, att, dest = AU.sfx) { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = AU.noise; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(dest); s.start(t0, Math.random() * 2); s.stop(t0 + dur + 0.05); }
/* (2026-12-21: real ones, the made ones only while they load: a lighter struck, a drag through the paper, a slow breath out; BigSoundBank CC0) */
function lighter() { const c = out(); if (!c) return; const t = c.currentTime; if (recPlay('lighter', { vol: 0.2, vary: 0.04 })) return; if (!recPlay('click', { vol: 0.32, rate: 0.72, vary: 0.04 })) hush(c, t, 0.03, 'bandpass', 3200, 3000, 4, 0.08, 0.002);
  hush(c, t + 0.06, 0.5, 'highpass', 1400, 1100, 0.7, 0.025, 0.04);/* the flame catching */ }
function inhale(d) { const c = out(); if (!c) return; const t = c.currentTime; if (recPlay('drag', { vol: 0.08, rate: d < 1.1 ? 1.15 : 1, vary: 0.04 })) return; hush(c, t, d, 'bandpass', 900, 1500, 0.8, 0.03, d * 0.85);
  for (let i = 0; i < 6; i++) hush(c, t + 0.15 + Math.random() * (d - 0.3), 0.02, 'highpass', 3500, 3400, 1, 0.012 + Math.random() * 0.01, 0.003);/* the paper crackling as it draws */ }
function exhale(d) { const c = out(); if (!c) return; const t = c.currentTime; if (recPlay('exhale', { vol: 0.1, rate: d < 1.6 ? 1.1 : 1, vary: 0.04 })) return; hush(c, t, d, 'bandpass', 700, 320, 0.6, 0.04, 0.1); hush(c, t, d * 0.7, 'lowpass', 500, 260, 0.7, 0.025, 0.08); }

// ---------------------------------------------------------------- in and out
const L2W = (u, y, v, o) => APT.group.localToWorld(o.set(u, APT.fy + y, v));
export function startVibe() { const V = FURN.vibe; if (!V || !APT.group || !joint()) return;
  VB.on = true; VB.t = 0; VB.ph = 'sit'; VB.pt = 0; VB.glow = 0.6; VB.wisp = 0; VB.puffs = 0; from = [dog.pos.clone(), dog.yaw];
  { L2W(V.seat[0], V.y, V.seat[1], _p); L2W(V.seat[0], V.y, V.seat[1] + 1, _q); moveToPose(_p.x, _p.y, _p.z, Math.atan2(_q.x - _p.x, _q.z - _p.z)); }/* up onto the chair, turning out to the rail (actors.js: 0.3-0.6 s) */
  VB.shot = 0; VB.st = 0; VB.fade = 0; VB.hold = 0; VB.recent = []; VB.seen = new Set(); place(0); _look.copy(camera0()); S.camOverride = vibeCam; lighter(); }
function camera0() { camera.getWorldDirection(_w); return _w.multiplyScalar(4).add(camera.position); }
export function stopVibe(back) { if (!VB.on) return; VB.on = false; VB.ph = 'idle'; if (J) J.visible = false; dog.sitReq = false; if (back && from && from[0].distanceTo(dog.pos) < 1.6) moveToPose(from[0].x, from[0].y, from[0].z, Math.atan2(from[0].x - dog.pos.x, from[0].z - dog.pos.z));/* (C: down off the chair the way she came) */ if (S.camOverride === vibeCam) S.camOverride = null; S.camSnap = true; veil(0, true); if (VB.out) place(0); if (hole0) hole(false); shade(1); }
function puff() { if (VB.ph !== 'rest') return; VB.ph = 'in'; VB.pt = 0; VB.puffs++; inhale(1.3); }

// the camera: a slow film of the balcony while she sits. The first shot is the old one (behind her by the door, looking down past her shoulder
// and over the rail to King), eased in from wherever the camera was; then each shot ~10 s of slow eased dolly, a short dip through black
// between them. And the longer she sits, the farther it goes (2026-12-01, the owner): the first half minute the balcony (low by the glass,
// along the rail, wide from the bedroom window, a drone over King looking back at her); then the drone pulls away from the building and
// rises over the roofs; by a minute the skyline (the towers, the port's roofs, the river); by a minute twenty the old port's sights (a slow
// drone down Rue Saint-Paul, the cruise ship at its quay, Habitat 67 across the water, the Grande Roue, Silo No. 5, the festival's stage,
// Place Jacques-Cartier, the Clock Tower, Notre-Dame); from two minutes all of it mixed, with a few at full tilt (high over the whole port,
// turning; a long orbit of the towers; low across the river), never the same twice running.
// A shot: { d seconds, fov, f(e, t, pos, look, k): e eased 0..1 over the shot (k the same, linear), w: in world metres (else the flat's
// frame: u, y over the floor, v), out: 0 on the balcony, 1 outside near the building (the façade's cut kept to the balcony's recess), 2 far
// (the building whole, the flat not drawn), k: its stage, n: its name }.
const V3 = (a, b, e, o) => o.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e);
const dolly = (p0, p1, q0, q1) => (e, t, p, q) => { V3(p0, p1, e, p); V3(q0, q1 || q0, e, q); };
const orbit = (cx, cy, cz, r, h, a0, a1, ly) => (e, t, p, q) => { const a = a0 + (a1 - a0) * e; p.set(cx + Math.sin(a) * r, cy + h, cz + Math.cos(a) * r); q.set(cx, cy + ly, cz); };
const STG = [-226.7, 677.3, 0.581, -0.814];/* the festival's stage: the middle of its front edge, and the way it faces (festival.js O, FZ) */
const SH = [
  // ---- the balcony (the first 30 s, in this order)
  { d: 4, fov: 58, k: 'in', n: 'shoulder', f: (e, t, p, q) => { p.set(2.42 - e * 0.12 + Math.sin(t * 0.21) * 0.035, 1.42 + Math.sin(t * 0.17) * 0.02, 8.73); q.set(1.2, -3.6, 15); } },/* over her shoulder, down to the shop fronts (2026-11-30, the owner: the film starts sooner: 4 s, the others as long as before) */
  { d: 10, fov: 46, k: 'a', n: 'door', f: (e, t, p, q) => { p.set(3.08, 1.0 + e * 0.1, 9.25 + e * 0.35); q.set(-540, 38 - e * 6, 120 + e * 60); } },/* from the door end, low, past her to the towers downtown */
  { d: 10, fov: 42, k: 'a', n: 'drone', out: 1, f: (e, t, p, q) => { p.set(2.0 + (e - 0.5) * 1.6, 3.0 + e * 0.4 + Math.sin(t * 0.5) * 0.05, 15.5 - e * 0.8); q.set(1.6, 0.8, 9.6); } },/* drone: over King, looking straight back at her */
  { d: 10, fov: 50, k: 'a', n: 'planters', f: (e, t, p, q) => { p.set(0.5 + e * 0.4, 1.38, 9.7); q.set(600, 60 - e * 10, 470 - e * 60); } },/* over the planters, the other way: Farine Five Roses over the roofs */
  { d: 11, fov: 40, k: 'a', n: 'facade', out: 1, f: (e, t, p, q) => { p.set(-1.2 + e * 5.6, 1.6 + Math.sin(t * 0.4) * 0.08, 19 - e * 1.5); q.set(1.6, 0.9, 9.6); } },/* drone: drifting across the façade, the lit windows */
  { d: 10, fov: 56, k: 'a', n: 'window', f: (e, t, p, q) => { p.set(0.7 + e * 0.3, 1.35, 8.72); q.set(30, 3 - e * 2, 16 + e * 6); } },/* wide from the bedroom window: the table, Miko, the city */
  { d: 11, fov: 44, k: 'a', n: 'slab', out: 1, f: (e, t, p, q) => { p.set(4.4 - e * 2.2, -0.6 + e * 2.6, 13.2 + e * 0.8); q.set(1.6, 0.6 + e * 0.4, 9.6); } },/* drone: rising past the slab */
  // ---- farther and higher (30 s on): the drone pulls away from the building, rises over the roofs
  { d: 11, fov: 44, k: 'b', n: 'pull', out: 1, f: (e, t, p, q) => { p.set(1.6 + e * 2, 2.4 + 28 * Math.sqrt(e), 15 + e * 30); q.set(1.6, 1 + e * 2, 9.6); } },/* straight back from her, rising (up first: over the roofs across King, never behind them): the building, the street, the block */
  { d: 11, fov: 46, k: 'b', n: 'rise', out: 1, f: dolly([12, 9, 30], [8, 34, 48], [3, 2, 9.6], [-30, 30, -160]) },/* up the façade and over its roof: the town behind */
  { d: 11, fov: 50, k: 'b', n: 'king', out: 1, f: dolly([-36, 18, 42], [38, 22, 42], [1.6, 4, 9.6], [1.6, 6, 9.6]) },/* high, sliding along King, the building turning under it */
  { d: 12, fov: 50, k: 'b', n: 'roofs', w: 1, out: 2, f: dolly([196, 46, 772], [128, 60, 690], [-420, 80, 520], [-420, 100, 500]) },/* over Griffintown's roofs toward the towers */
  // ---- the skyline (a minute on)
  { d: 12, fov: 46, k: 'c', n: 'towers', w: 1, out: 2, f: dolly([170, 120, 990], [60, 135, 960], [-430, 110, 520], [-450, 120, 500]) },/* the towers downtown, wide */
  { d: 12, fov: 52, k: 'c', n: 'portroofs', w: 1, out: 2, f: dolly([470, 150, 380], [420, 170, 280], [-250, 50, 60], [-300, 60, 0]) },/* over the old port's roofs to the towers */
  { d: 12, fov: 48, k: 'c', n: 'river', w: 1, out: 2, f: dolly([780, 55, 780], [720, 70, 650], [-300, 80, 420], [-320, 90, 380]) },/* from over the river, the whole skyline */
  // ---- the old port's sights (1:20 on)
  { d: 11, fov: 50, k: 'd', n: 'saintpaul', w: 1, out: 2, f: dolly([372, 30, -482], [318, 26, -320], [338, 14, -400], [285, 12, -230]) },/* down Rue Saint-Paul, over its roofs */
  { d: 12, fov: 46, k: 'd', n: 'ship', w: 1, out: 2, f: orbit(650, 0, 254, 175, 55, 1.2, 1.9, 20) },/* the cruise ship at its quay */
  { d: 12, fov: 44, k: 'd', n: 'habitat', w: 1, out: 2, f: orbit(1031, 0, 503, 150, 30, -2.0, -1.3, 16) },/* Habitat 67, across the water */
  { d: 11, fov: 48, k: 'd', n: 'roue', w: 1, out: 2, f: orbit(608, 0, -430, 125, 34, 2.0, 2.7, 30) },/* the Grande Roue turning */
  { d: 11, fov: 46, k: 'd', n: 'silo', w: 1, out: 2, f: dolly([720, 30, 830], [700, 62, 640], [478, 24, 730], [478, 34, 680]) },/* Silo No. 5 from over the water, craning up its flank */
  { d: 11, fov: 50, k: 'd', n: 'stage', w: 1, out: 2, f: (e, t, p, q) => { const [x, z, fx, fz] = STG, r = 135 - e * 55; p.set(x + fx * r + fz * (e - 0.5) * 30, 48 - e * 16, z + fz * r - fx * (e - 0.5) * 30); q.set(x, 8, z); } },/* the festival's stage, from over the crowd */
  { d: 11, fov: 50, k: 'd', n: 'pjc', w: 1, out: 2, f: dolly([300, 70, -330], [262, 34, -360], [200, 12, -420], [210, 16, -410]) },/* Place Jacques-Cartier, craning down */
  { d: 11, fov: 46, k: 'd', n: 'clock', w: 1, out: 2, f: orbit(837, 0, -857, 115, 30, -0.6, 0.1, 26) },/* the Clock Tower */
  { d: 11, fov: 50, k: 'd', n: 'notredame', w: 1, out: 2, f: dolly([-86, 34, -32], [-52, 25, -20], [47, 30, 18], [47, 36, 18]) },/* Notre-Dame, from Place d'Armes */
  // ---- full tilt (2 min on, mixed with all the rest)
  { d: 16, fov: 58, k: 'e', n: 'spin', w: 1, out: 2, f: (e, t, p, q, k) => { const a = 2.2 + k * 1.3; p.set(330, 330, -120); q.set(330 + Math.sin(a) * 700, 40, -120 + Math.cos(a) * 700); } },/* very high over the whole port, turning */
  { d: 16, fov: 44, k: 'e', n: 'orbit', w: 1, out: 2, f: (e, t, p, q, k) => orbit(-420, 0, 520, 720, 190, 0.9, 1.7, 80)(k, t, p, q) },/* a long orbit of the towers */
  { d: 14, fov: 50, k: 'e', n: 'across', w: 1, out: 2, f: dolly([950, 22, 420], [700, 30, 300], [200, 50, -150], [150, 50, -200]) },/* low across the water to the port */
  { d: 14, fov: 50, k: 'e', n: 'up', out: 1, f: dolly([1.6, 2.2, 14], [40, 140, 170], [1.6, 1, 9.6], [1.6, -10, 9.6]) },/* from her, straight up and away: the whole town round the balcony */
];
const FADE = 0.55;
function veil(a, now) { const c = renderer.domElement; c.style.transition = now ? '' : `opacity ${FADE}s ease`; c.style.opacity = a ? '0' : ''; }/* (the picture dips through black, the HUD over it stays) */
/* outside, the town's own façade comes back round the balcony: the flat cuts a box out of it so it never blocks the view from inside
   (world.js aptCut); a drone shot keeps the cut to the balcony's recess alone (its opening, flush with the jambs), so the building reads
   whole, its windows lit. Far off the cut goes and the flat isn't drawn at all */
let hole0 = null; const _hc = new THREE.Vector3();
function hole(out) { if (!hole0) hole0 = [APTU.aptC.value.clone(), APTU.aptH.value.clone()]; if (out) { L2W(1.495, 1.32, 9.55, _hc); APTU.aptC.value.copy(_hc); APTU.aptH.value.set(1.355, 1.4, 1.15); } else { APTU.aptC.value.copy(hole0[0]); APTU.aptH.value.copy(hole0[1]); } }
/* where the camera is: 0 the balcony (the flat lit as the flat), 1 outside by the building, 2 far (the town lit as the town: core.js S.vibeOut) */
function place(o) { VB.out = o; S.vibeOut = o; const g = APT.group, inn = !!S.indoor; if (o === 2) { APTU.aptOn.value = 0; g.visible = false; } else { APTU.aptOn.value = inn ? 1 : 0; g.visible = inn; hole(o === 1); } }
/* never inside a model or under the ground (camera-physics.md): a shot outside is tried once along its whole move: the lens (and 4 m
   round it) clear of every roof and the ground under it by 2.5 m, and out of every collider; one that would clip is left out */
const OK = []; const _s = new THREE.Vector3(), _sq = new THREE.Vector3();
function clear(i) { if (OK[i] !== undefined) return OK[i]; const sh = SH[i]; let ok = true;
  if (sh.out) { const si = S.indoor; S.indoor = false;/* (the building round the flat counts too) */
    for (let k = 0; k <= 10 && ok; k++) { sh.f(k / 10, 0, _s, _sq, k / 10); if (!sh.w) L2W(_s.x, _s.y, _s.z, _s);
      const r = sh.out > 1 ? 4 : 1.2;/* (by the building: its own façade a few metres off is no clip) */
      for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (_s.y < heightAt(_s.x + dx, _s.z + dz, 1e4) + (sh.out > 1 ? 2.5 : 0.8)) { ok = false; VB.why = [sh.n, k, dx, dz, _s.x, _s.y, _s.z, heightAt(_s.x + dx, _s.z + dz, 1e4)]; break; }
      if (ok && solidAt(_s.x, _s.z, _s.y, 1)) { ok = false; VB.why = [sh.n, k, 'solid', _s.x, _s.y, _s.z]; } }
    S.indoor = si; if (!ok) console.warn('[vibe] shot left out, it would clip:', sh.n, VB.why); }
  return OK[i] = ok; }
/* the next shot, by how long she's sat: the balcony in order, then each stage's shots (new ones first), then everything */
function pick() { const t = VB.t, R = VB.recent;
  if (t < 30) { let i = VB.shot; do i = i + 1 < SH.length && SH[i + 1].k === 'a' ? i + 1 : 1; while (!clear(i)); return i; }
  let st = t < 58 ? 'b' : t < 78 ? 'c' : t < 118 ? (Math.random() < 0.2 ? 'c' : 'd') : '*';
  const pool = i => SH[i].k !== 'in' && (st === '*' || SH[i].k === st) && clear(i);
  let C = SH.map((s, i) => i).filter(i => pool(i) && !R.includes(i)); if (!C.length) C = SH.map((s, i) => i).filter(i => pool(i) && i !== VB.shot);
  const fresh = C.filter(i => !VB.seen.has(i)); const i = st !== '*' && fresh.length ? fresh[0] : C[Math.floor(Math.random() * C.length)];
  return i === undefined ? 1 : i; }
function cut() { const a = SH[VB.shot], i = pick(), b = SH[i]; VB.shot = i; VB.st = 0; VB.fade = 0; VB.seen.add(i); VB.recent.push(i); if (VB.recent.length > 5) VB.recent.shift();
  place(b.out || 0); pose(b, 0, performance.now() / 1000, _p, _q);
  /* a long jump: the picture stays black a moment with the lens already there, so the town there is built and drawn (its events, signs,
     the light map, the levels of detail) before it shows; a short one comes straight back */
  VB.hold = (b.w || a.w) && _p.distanceTo(camera.position) > 60 ? 0.9 : 0.12; }
function pose(sh, e, t, p, q) { sh.f(e, t, p, q, Math.min(1, VB.st / sh.d)); if (!sh.w) { L2W(p.x, p.y, p.z, p); L2W(q.x, q.y, q.z, q); } }
/* by day, from outside, the flat is lit as the town is (core.js): its white walls came out blown; the balcony's recess is in the façade's
   shade, so its lit surfaces are toned down while the camera is out there (their colour, no new shader) */
let SHM = null; function shade(k) { if (VB.shade === k) return; VB.shade = k; if (!SHM) { SHM = new Map(); APT.group.traverse(o => { const m = o.material; for (const q of Array.isArray(m) ? m : m ? [m] : []) if (!q.isMeshBasicMaterial && q.color && !SHM.has(q)) SHM.set(q, q.color.clone()); }); }
  for (const [q, c] of SHM) q.color.copy(c).multiplyScalar(k); }
function vibeCam(cam, dt) { const t = performance.now() / 1000; let sh = SH[VB.shot]; shade(VB.out === 1 && (S.dayK || 0) > 0.3 ? 0.42 : 1);
  if (VB.hold > 0) { VB.hold -= dt; pose(sh, 0, t, _p, _q); cam.position.copy(_p); _look.copy(_q); cam.lookAt(_look); cam.fov = sh.fov; cam.updateProjectionMatrix(); if (VB.hold <= 0) veil(0); return; }
  VB.st += dt; const k0 = Math.min(1, VB.st / sh.d), e = k0 * k0 * (3 - 2 * k0); pose(sh, e, t, _p, _q);
  if (VB.shot === 0) { const k = 1 - Math.exp(-dt * 2.2); cam.position.lerp(_p, k); _look.lerp(_q, k); }/* (the first: eased in from the walk) */
  else { cam.position.copy(_p); _look.copy(_q); }
  cam.lookAt(_look); cam.fov = VB.shot === 0 ? damp(cam.fov, sh.fov, 3, dt) : sh.fov; cam.updateProjectionMatrix();
  if (VB.st > sh.d - FADE && !VB.fade) { VB.fade = 1; veil(1); }
  if (VB.st > sh.d) cut(); }
/* (tests: a shot by name or number, the clock jumped on) */
export const vibeShot = i => { if (typeof i === 'string') i = SH.findIndex(s => s.n === i); if (!SH[i]) return; VB.shot = i; VB.st = 0; VB.fade = 0; VB.hold = 0.9; place(SH[i].out || 0); veil(0, true); };
export const vibeShots = () => SH.map((s, i) => ({ i, n: s.n, k: s.k, d: s.d, ok: clear(i) }));

// ---------------------------------------------------------------- keys (home.js calls this first while VB.on; true: the key was ours)
export function vibeKey(e) { const c = e.code; if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (c === 'KeyC') { if (!e.repeat) stopVibe(true); return true; }
  if (c === 'KeyX' || c === 'Space' || c === 'Enter') { if (!e.repeat) puff(); return true; }
  if (c === 'KeyR') { if (!e.repeat) radio(0); return true; }/* the radio on the table: on and off */
  if (c === 'ArrowLeft' || c === 'ArrowRight') { if (!e.repeat) radio(c === 'ArrowRight' ? 1 : -1); return true; }/* and its stations (it comes on with one) */
  return false; }/* (W A S D, ↑ ↓ walk her off: the game's own) */
// ---------------------------------------------------------------- the radio on the table: the game's own radio (radio.js: its stations, its chip, the sound off in the
// settings), turned on and off and tuned from the chair; the last station is the one it comes back on with (Mark's show, always there, the first time)
/* tuned from the chair, it plays from the table: heard through the flat's walls as she walks off (until she tunes her own, Q) */
addEventListener('miko-tune', () => { if (!VB.tuning) VB.radioAt = false; });
export function tableRadio() { radio(0); }/* (from beside the table, no need to sit: home.js) */
function radio(d) { VB.tuning = true; VB.radioAt = true; try { radio0(d); } finally { VB.tuning = false; } }
function radio0(d) { const on = radioOn(), n0 = radioStation(); if (!VB.last) VB.last = n0 || 2;
  if (!d) { if (on) { VB.last = n0; tune(0); } else tune(stationUnlocked(VB.last) ? VB.last : 1); return; }
  let n = on ? n0 : VB.last; for (let i = 0; i < 4; i++) { n = ((n - 1 + d + 4) % 4) + 1; if (stationUnlocked(n)) break; } VB.last = n; tune(n); }
export const vibeHint = () => radioOn() && [1, 2, 3, 4].filter(stationUnlocked).length > 1 ? '← → station · r radio · c leave' : 'r radio · c leave';

// ---------------------------------------------------------------- every frame (home.js)
const smoke = (x, y, z, vx, vy, vz, s0, s1, a, life) => { if (P.length < 140) P.push({ x, y, z, vx, vy, vz, s0, s1, a, life, t: 0 }); };
export function updateVibe(dt, L, indoor) { AU.balcony = VB.on ? 0.4 : 0;/* (the city's beds come up through the rail while she sits out: audio.js) */
  { const R = FURN.radio, want = VB.radioAt && indoor && R ? occAt(R.u, R.v).g : 1; VB.rk = (VB.rk ?? 1) + (want - (VB.rk ?? 1)) * Math.min(1, dt * 5); setRadioRoom(VB.rk); }/* (the table radio, from the room she's in) */
  { const R = FURN.radio; if (R && indoor) { const on = radioOn(), n = radioStation(); if (R.on !== n * on) { R.on = n * on; R.dial.color.set(on ? STATIONS[n - 1].hue : 0x2a2218); }/* the dial lit in the station's colour, dark off */
    if (on && VB.out < 2) { APT.group.localToWorld(_o.set(R.u, APT.fy + R.y, R.v)); fx.push(_o.x, _o.y, _o.z, 0.05, 1, 0.66, 0.3, 0.45 + 0.08 * Math.sin(VB.t * 2.1)); } } }/* (and its glow on the table) */
  if (VB.on) { const V = FURN.vibe; VB.t += dt;
    if (!indoor || !L || (VB.t > 1.1 && !dog.mv && (dog.speed > 0.15 || Math.hypot(L.u - V.seat[0], L.v - V.seat[1]) > 0.3 || L.y < V.y - 0.2))) stopVibe(); }
  if (VB.on) { const V = FURN.vibe; L2W(V.seat[0], V.y, V.seat[1], _p); L2W(V.seat[0], V.y, V.seat[1] + 1, _q); const yaw = Math.atan2(_q.x - _p.x, _q.z - _p.z);/* facing out, to the rail */
    if (VB.ph === 'sit') { if (!dog.mv) { VB.ph = 'rest'; VB.pt = 0; dog.sitReq = true; } }/* (up on the seat: actors.js moveToPose, from startVibe) */
    else { dog.sitReq = true; if (dog.speed < 0.05) dog.yaw += Math.atan2(Math.sin(yaw - dog.yaw), Math.cos(yaw - dog.yaw)) * Math.min(1, dt * 4); }
    J.visible = VB.t > 0.35; VB.pt += dt;
    if (VB.ph === 'in') { VB.glow = damp(VB.glow, 3.2, 2.2, dt); if (VB.pt > 1.3) { VB.ph = 'hold'; VB.pt = 0; } }
    else if (VB.ph === 'hold') { VB.glow = damp(VB.glow, 1.4, 3, dt); if (VB.pt > 0.45) { VB.ph = 'out'; VB.pt = 0; exhale(1.9); } }
    else { VB.glow = damp(VB.glow, 0.75 + 0.15 * Math.sin(VB.t * 2.3), 1.5, dt); if (VB.ph === 'out' && VB.pt > 1.9) { VB.ph = 'rest'; VB.pt = 0; } }
    tipM.color.setRGB(1.0 * VB.glow, 0.36 * VB.glow, 0.09 * VB.glow);
    if (J.visible) { tipAt(_o); fx.push(_o.x, _o.y, _o.z, 0.035 + 0.035 * VB.glow, 1, 0.5, 0.18, Math.min(1, 0.35 + 0.22 * VB.glow));/* the ember's glow */
      VB.wisp -= dt; if (VB.wisp <= 0 && VB.ph !== 'in') { VB.wisp = 0.11; smoke(_o.x, _o.y + 0.005, _o.z, (Math.random() - 0.5) * 0.02, 0.09 + Math.random() * 0.05, (Math.random() - 0.5) * 0.02, 0.03, 0.17, 0.22, 3.2); }/* a thin wisp off the tip */
      if (VB.ph === 'out' && VB.pt < 1.5 && D.nose) { D.nose.getWorldPosition(_o); const n = Math.random() < 0.5 ? 1 : 2, fk = 1 - VB.pt / 1.5, fx0 = Math.sin(dog.yaw), fz0 = Math.cos(dog.yaw);
        for (let i = 0; i < n; i++) { const sp = 0.28 * fk + 0.06; smoke(_o.x + fx0 * 0.02, _o.y - 0.01, _o.z + fz0 * 0.02, fx0 * sp + (Math.random() - 0.5) * 0.08, 0.05 + Math.random() * 0.06, fz0 * sp + (Math.random() - 0.5) * 0.08, 0.07, 0.6 + Math.random() * 0.3, 0.5 * (0.5 + fk * 0.5), 4.2 + Math.random() * 1.5); } } } }
  else if (VB.glow > 0) VB.glow = 0;
  // the smoke drifts: it slows, rises, and the air pulls it out over the rail; grows and thins as it goes
  if (!P.length) return; if (APT.group) { L2W(2, 0, 9, _p); L2W(2, 0, 10, _q); _w.subVectors(_q, _p); } else _w.set(0, 0, 0);
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life || !indoor) { P.splice(i, 1); continue; } const k = p.t / p.life, dr = Math.min(1, dt * 0.9);
    p.vx += (_w.x * 0.16 - p.vx) * dr; p.vz += (_w.z * 0.16 - p.vz) * dr; p.vy += (0.11 - p.vy) * dr * 0.6;
    p.x += (p.vx + Math.sin(p.t * 1.7 + i) * 0.015) * dt; p.y += p.vy * dt; p.z += (p.vz + Math.cos(p.t * 1.3 + i) * 0.015) * dt;
    const a = p.a * Math.min(1, k * 8) * (1 - k) * (1 - k); softFx.push(p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * Math.sqrt(k), 0.78, 0.7, 0.62, a);/* (warm: lit by the festoon and the candle) */ } }
