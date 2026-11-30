// ============================================================================
//  Home, the balcony: X at the little table sits Miko on the folding chair by the door, a joint lit at the corner of her mouth, and the
//  camera turns out over the glass rail to Rue King. X again takes a puff (the tip glows, a slow breath in, then the smoke comes out of
//  her mouth and drifts up and out over the rail); between puffs a thin wisp curls off the tip. Esc or walking off (W A S D, the arrows)
//  ends it: the joint goes, she gets down, the camera comes back. Nothing is saved: a Continue finds her on the chair, as anywhere.
//  The smoke is the town's own soft points (actors.js softFx: no new draw), the sounds the game's noise, filtered, into the sfx bus.
// ============================================================================
import { S, THREE, camera, damp, renderer, APTU } from './core.js';
import { APT } from './world.js';
import { dog, D, fx, softFx } from './actors.js';
import { AU, recPlay } from './audio.js';
import { FURN } from './homefurn.js';

export const VB = { on: false, t: 0, ph: 'idle', pt: 0, glow: 0, wisp: 0, puffs: 0, shot: 0, st: 0, fade: 0 };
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
function lighter() { const c = out(); if (!c) return; const t = c.currentTime; if (!recPlay('click', { vol: 0.32, rate: 0.72, vary: 0.04 })) hush(c, t, 0.03, 'bandpass', 3200, 3000, 4, 0.08, 0.002);
  hush(c, t + 0.06, 0.5, 'highpass', 1400, 1100, 0.7, 0.025, 0.04);/* the flame catching */ }
function inhale(d) { const c = out(); if (!c) return; const t = c.currentTime; hush(c, t, d, 'bandpass', 900, 1500, 0.8, 0.03, d * 0.85);
  for (let i = 0; i < 6; i++) hush(c, t + 0.15 + Math.random() * (d - 0.3), 0.02, 'highpass', 3500, 3400, 1, 0.012 + Math.random() * 0.01, 0.003);/* the paper crackling as it draws */ }
function exhale(d) { const c = out(); if (!c) return; const t = c.currentTime; hush(c, t, d, 'bandpass', 700, 320, 0.6, 0.04, 0.1); hush(c, t, d * 0.7, 'lowpass', 500, 260, 0.7, 0.025, 0.08); }

// ---------------------------------------------------------------- in and out
const L2W = (u, y, v, o) => APT.group.localToWorld(o.set(u, APT.fy + y, v));
export function startVibe() { const V = FURN.vibe; if (!V || !APT.group || !joint()) return;
  VB.on = true; VB.t = 0; VB.ph = 'sit'; VB.pt = 0; VB.glow = 0.6; VB.wisp = 0; VB.puffs = 0; from = dog.pos.clone();
  VB.shot = 0; VB.st = 0; VB.fade = 0; _look.copy(camera0()); S.camOverride = vibeCam; lighter(); }
function camera0() { camera.getWorldDirection(_w); return _w.multiplyScalar(4).add(camera.position); }
export function stopVibe() { if (!VB.on) return; VB.on = false; VB.ph = 'idle'; if (J) J.visible = false; dog.sitReq = false; if (S.camOverride === vibeCam) S.camOverride = null; S.camSnap = true; veil(0, true); if (hole0) hole(false); }
function puff() { if (VB.ph !== 'rest') return; VB.ph = 'in'; VB.pt = 0; VB.puffs++; inhale(1.3); }

// the camera: a slow film of the balcony while she sits. The first shot is the old one (behind her by the door, looking down past her shoulder
// and over the rail to King), eased in from wherever the camera was; then it cycles, each shot ~10 s of slow eased dolly, a short dip through
// black between them: out over the rail at the skyline (low by the glass, along the rail, wide from the bedroom window, Miko in the corner of
// the frame or not, the camera always on the balcony), and outside, a drone hanging in the air over King looking straight back at the balcony
// and her on it, drifting. Shots: [seconds, fov, (e, t, pos, look) in the flat's frame (u, y over the floor, v), e eased 0..1 over the shot].
const SH = [
  [4, 58, (e, t, p, q) => { p.set(2.42 - e * 0.12 + Math.sin(t * 0.21) * 0.035, 1.42 + Math.sin(t * 0.17) * 0.02, 8.73); q.set(1.2, -3.6, 15); }],/* over her shoulder, down to the shop fronts (2026-11-30, the owner: the film starts sooner: 4 s, the others as long as before) */
  [10, 46, (e, t, p, q) => { p.set(3.08, 1.0 + e * 0.1, 9.25 + e * 0.35); q.set(-540, 38 - e * 6, 120 + e * 60); }],/* from the door end, low, past her to the towers downtown */
  [10, 42, (e, t, p, q) => { p.set(2.0 + (e - 0.5) * 1.6, 3.0 + e * 0.4 + Math.sin(t * 0.5) * 0.05, 15.5 - e * 0.8); q.set(1.6, 0.8, 9.6); }, 1],/* drone: over King, looking straight back at her */
  [10, 50, (e, t, p, q) => { p.set(0.5 + e * 0.4, 1.38, 9.7); q.set(600, 60 - e * 10, 470 - e * 60); }],/* over the planters, the other way: Farine Five Roses over the roofs */
  [11, 40, (e, t, p, q) => { p.set(-1.2 + e * 5.6, 1.6 + Math.sin(t * 0.4) * 0.08, 19 - e * 1.5); q.set(1.6, 0.9, 9.6); }, 1],/* drone: drifting across the façade, the lit windows */
  [10, 56, (e, t, p, q) => { p.set(0.7 + e * 0.3, 1.35, 8.72); q.set(30, 3 - e * 2, 16 + e * 6); }],/* wide from the bedroom window: the table, Miko, the city */
  [11, 44, (e, t, p, q) => { p.set(4.4 - e * 2.2, -0.6 + e * 2.6, 13.2 + e * 0.8); q.set(1.6, 0.6 + e * 0.4, 9.6); }, 1],/* drone: rising past the slab */
];
const FADE = 0.55;
function veil(a, now) { const c = renderer.domElement; c.style.transition = now ? '' : `opacity ${FADE}s ease`; c.style.opacity = a ? '0' : ''; }/* (the picture dips through black, the HUD over it stays) */
/* outside, the town's own façade comes back round the balcony: the flat cuts a box out of it so it never blocks the view from inside
   (world.js aptCut); a drone shot keeps the cut to the balcony's recess alone, so the building reads whole, its windows lit */
let hole0 = null; const _hc = new THREE.Vector3();
function hole(out) { if (!hole0) hole0 = [APTU.aptC.value.clone(), APTU.aptH.value.clone()]; if (out) { L2W(1.76, 1.3, 9.55, _hc); APTU.aptC.value.copy(_hc); APTU.aptH.value.set(1.66, 1.42, 1.05); } else { APTU.aptC.value.copy(hole0[0]); APTU.aptH.value.copy(hole0[1]); } }
function vibeCam(cam, dt) { const t = performance.now() / 1000, sh = SH[VB.shot % SH.length]; VB.st += dt; hole(!!sh[3]); const k0 = VB.st / sh[0], e = Math.min(1, k0) ** 2 * (3 - 2 * Math.min(1, k0));
  sh[2](e, t, _p, _q); L2W(_p.x, _p.y, _p.z, _p); L2W(_q.x, _q.y, _q.z, _q);
  if (VB.shot === 0) { const k = 1 - Math.exp(-dt * 2.2); cam.position.lerp(_p, k); _look.lerp(_q, k); }/* (the first: eased in from the walk) */
  else { cam.position.copy(_p); _look.copy(_q); }
  cam.lookAt(_look); cam.fov = VB.shot === 0 ? damp(cam.fov, sh[1], 3, dt) : sh[1]; cam.updateProjectionMatrix();
  if (VB.st > sh[0] - FADE && !VB.fade) { VB.fade = 1; veil(1); }
  if (VB.st > sh[0]) { VB.shot = VB.shot + 1 < SH.length ? VB.shot + 1 : 1; VB.st = 0; VB.fade = 0; veil(0); } }
export const vibeShot = i => { VB.shot = i; VB.st = 0; };/* (tests) */

// ---------------------------------------------------------------- keys (home.js calls this first while VB.on; true: the key was ours)
export function vibeKey(e) { const c = e.code; if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (c === 'Escape') { if (!e.repeat) stopVibe(); return true; }
  if (c === 'KeyX' || c === 'Space' || c === 'Enter') { if (!e.repeat) puff(); return true; }
  return false; }/* (W A S D and the arrows walk her off: the game's own) */

// ---------------------------------------------------------------- every frame (home.js)
const smoke = (x, y, z, vx, vy, vz, s0, s1, a, life) => { if (P.length < 140) P.push({ x, y, z, vx, vy, vz, s0, s1, a, life, t: 0 }); };
export function updateVibe(dt, L, indoor) { AU.balcony = VB.on ? 0.4 : 0;/* (the city's beds come up through the rail while she sits out: audio.js) */
  if (VB.on) { const V = FURN.vibe; VB.t += dt;
    if (!indoor || !L || (VB.t > 1.1 && (dog.speed > 0.15 || Math.hypot(L.u - V.seat[0], L.v - V.seat[1]) > 0.3 || L.y < V.y - 0.2))) stopVibe(); }
  if (VB.on) { const V = FURN.vibe; L2W(V.seat[0], V.y, V.seat[1], _p); L2W(V.seat[0], V.y, V.seat[1] + 1, _q); const yaw = Math.atan2(_q.x - _p.x, _q.z - _p.z);/* facing out, to the rail */
    if (VB.ph === 'sit') { const k = Math.min(1, VB.t / 0.85), e = k * k * (3 - 2 * k);/* a hop up onto the seat, turning as she goes */
      dog.pos.set(from.x + (_p.x - from.x) * e, from.y + (_p.y - from.y) * e + Math.sin(k * Math.PI) * 0.28, from.z + (_p.z - from.z) * e); dog.vy = 0; dog.speed = 0;
      dog.yaw += Math.atan2(Math.sin(yaw - dog.yaw), Math.cos(yaw - dog.yaw)) * Math.min(1, dt * 7); if (k >= 1) { VB.ph = 'rest'; VB.pt = 0; dog.sitReq = true; } }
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
