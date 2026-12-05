// ============================================================================
//  The flat's plants, kept (2026-12-05, the owner: "water plants, the plants grow"). Every pothos homefurn.js builds is a plant here:
//  X by it waters it (a little green can tips over its pot, a short pour, drops on the soil). Watered, it grows a stage the next game
//  day (four stages: its leaves a tenth bigger each, and three new ones up out of the soil each), as long as it was watered in the
//  day and a half before; left dry more than two days its leaves droop and yellow, more each day to the fourth. Saved in miko.plants
//  (progress: a new game starts them all small and fresh). Runs from homefurn.js's FURN.anim (home, furnished).
// ============================================================================
import { THREE, S, solidAt } from './core.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';
import { dog, spawn } from './actors.js';
import { AU, occIn } from './audio.js';
import { CLK } from './daytime.js';
import { addInteraction, goTo } from './flatact.js';
import { onWipe } from './save.js';
import { dropPickLines } from './pickline.js';

const KEY = 'miko.plants', MAX = 3;
const PS = { on: false, st: [], base: [], col: [], tick: 0, pour: null, can: null };/* st: per plant [stage, last watered (game day), last grew (game day, -1 never)] */
const now = () => CLK.day + CLK.h / 24;
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.v === 1 && Array.isArray(d.p) ? d.p : []; } catch (e) { return []; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, p: PS.st.map(s => [s[0], +s[1].toFixed(3), +s[2].toFixed(3)]) })); } catch (e) {} };
onWipe.push(() => { const t = now(); PS.st = PS.st.map(() => [0, t, -1]); if (PS.on) for (let i = 0; i < PS.st.length; i++) show(i); });

const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _p = new THREE.Vector3(), _t = new THREE.Vector3(), _k = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _c = new THREE.Color(), DRY = new THREE.Color(0x9a9038);
const wilt = s => Math.min(1, Math.max(0, (now() - s[1] - 2) / 2));
/* a leaf as it stands now: its own size times f, and drooping (its tip turned down about its base) by w */
function pose(M, f, w, out) { out.copy(M).multiply(_m.makeScale(f, f, f)); if (w < 0.01) return out; _p.setFromMatrixPosition(M); _t.setFromMatrixColumn(M, 1).normalize(); _k.crossVectors(_t, UP);
  if (_k.lengthSq() < 1e-6) return out; _k.normalize(); _r.makeRotationAxis(_k, -0.55 * w); _q.copy(_p).applyMatrix4(_r); _r.setPosition(_p.x - _q.x, _p.y - _q.y, _p.z - _q.z); return out.premultiply(_r); }
function show(i) { const P = FURN.plants[i], s = PS.st[i], im = FURN.leaves; if (!P || !s || !im) return; const f = 1 + 0.1 * s[0], w = wilt(s), M = new THREE.Matrix4();
  for (let j = P.i0; j < P.i1; j++) { im.setMatrixAt(j, pose(PS.base[j], f, w, M)); im.setColorAt(j, _c.copy(PS.col[j]).lerp(DRY, 0.5 * w).multiplyScalar(1 - 0.15 * w)); }
  for (const e of P.ex) { if (s[0] >= e.t) im.setMatrixAt(e.i, pose(e.m, 0.75 + 0.25 * f, w, M)); else im.setMatrixAt(e.i, M.makeScale(0, 0, 0)); im.setColorAt(e.i, _c.copy(PS.col[e.i]).lerp(DRY, 0.5 * w).multiplyScalar(1 - 0.15 * w)); }
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; P.w = s[1]; }

function init() { const im = FURN.leaves; if (!im || !FURN.plants.length || !APT.group) return false; PS.on = true;
  for (let j = 0; j < im.count; j++) { const M = new THREE.Matrix4(); im.getMatrixAt(j, M); PS.base[j] = M; const c = new THREE.Color(); if (im.instanceColor) im.getColorAt(j, c); PS.col[j] = c; }
  const sv = load(), t = now(); PS.st = FURN.plants.map((P, i) => { const s = sv[i]; return Array.isArray(s) && s.length === 3 && s.every(isFinite) ? [Math.min(MAX, Math.max(0, s[0] | 0)), Math.min(t, s[1]), Math.min(t, s[2])] : [0, t, -1]; });
  if (sv.length !== PS.st.length) save();/* (a fresh start, or plants added: written once) */
  FURN.plants.forEach((P, i) => { show(i); addInteraction({ k: 'plant' + i, label: 'X water the plant', r: 0.72, size: Math.max(0.3, P.r * 3.2), p: [P.u, P.y + P.h + 0.06, P.v],
    near: L => { const top = P.y + P.h; if (top < L.y - 0.35 || top > L.y + 1.45) return null; const d = Math.max(0, Math.hypot(L.u - P.u, L.v - P.v) - P.r); if (d >= 0.72) return null;
      const hy = Math.min(2.4, Math.max(1.75, top + 0.3)); for (let k = 1; k < 5; k++) { const f = k / 5 * (1 - P.r / (d + P.r)), q = APT.group.localToWorld(_w.set(L.u + (P.u - L.u) * f, APT.fy + hy, L.v + (P.v - L.v) * f)); if (solidAt(q.x, q.z, q.y, 0)) return null; }/* (never through a wall: tested up over the furniture, whose colliders stop by 1.6 m) */
      return d; },/* (in reach: from the floor up to a desk's shelf, or from up on something) */
    use: () => water(i) }); });
  return true; }

// ---------------------------------------------------------------- watering: the can over the pot, tipping, the pour
function can() { if (PS.can) return PS.can; const g = new THREE.Group(), G = new THREE.MeshLambertMaterial({ color: 0x5f9a86 }), D = new THREE.MeshLambertMaterial({ color: 0x3e6e60 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.085, 18), G); g.add(body);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.012, 18), D); lid.position.y = 0.047; g.add(lid);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.009, 0.11, 8), G); sp.position.set(0, 0.02, 0.075); sp.rotation.x = 0.95; g.add(sp);/* the spout, out along +z */
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.007, 0.014, 10), D); rose.position.set(0, 0.055, 0.118); rose.rotation.x = 0.95; g.add(rose);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 6, 16, Math.PI), D); hd.position.set(0, 0.03, -0.045); hd.rotation.y = Math.PI / 2; g.add(hd);
  g.visible = false; g.userData.tip = new THREE.Vector3(0, 0.062, 0.126); APT.group.parent.add(g); PS.can = g; return g; }
function pourSnd(P) { const c = AU.ctx; if (!c || !AU.on || !AU.noise || !AU.sfx) return; const t = c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; fl.type = 'bandpass'; fl.frequency.value = 1700; fl.Q.value = 0.7; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.35); g.gain.setValueAtTime(0.05, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  s.connect(fl); fl.connect(g); g.connect(occIn(P.u, P.v)); s.start(t + 0.05, Math.random() * 2); s.stop(t + 1.7); }
function water(i) { const P = FURN.plants[i], s = PS.st[i]; if (!P || !s || PS.pour) return; goTo(null, [P.u, P.v]);
  const t = now(); s[1] = t; if (s[2] < 0) s[2] = t; save(); show(i); dropPickLines();/* (fresh at once: no droop) */
  PS.pour = { i, t: 0 }; pourSnd(P); dog.happyT = Math.max(dog.happyT || 0, 1.2); }
const TIP = 1.9;
function updPour(dt) { const R = PS.pour; if (!R) return; const P = FURN.plants[R.i], g = can(); R.t += dt; if (R.t > TIP) { g.visible = false; PS.pour = null; return; }
  // the can: beside the pot on Miko's side, a hand's height over its rim, the spout to the soil; it tips in, holds, and rights itself
  const w = APT.group.localToWorld(_w.set(P.u, APT.fy + P.y + P.h, P.v)), dx = dog.pos.x - w.x, dz = dog.pos.z - w.z, d = Math.hypot(dx, dz) || 1, off = P.r + 0.13;
  const k = R.t < 0.35 ? R.t / 0.35 : R.t < 1.5 ? 1 : Math.max(0, 1 - (R.t - 1.5) / 0.35), e = k * k * (3 - 2 * k);
  g.position.set(w.x + dx / d * off, w.y + 0.07 + 0.04 * (1 - e), w.z + dz / d * off); g.rotation.set(0, Math.atan2(-dx, -dz), 0); g.rotateX(0.7 * e); g.visible = true; g.scale.setScalar(Math.min(1, R.t / 0.15, (TIP - R.t) / 0.15));
  if (e > 0.85 && Math.random() < 0.7) { g.updateMatrixWorld(); const q = _q.copy(g.userData.tip).applyMatrix4(g.matrixWorld);
    spawn({ type: 'splashp', x: q.x, y: q.y, z: q.z, vx: -dx / d * 0.35 + (Math.random() - 0.5) * 0.1, vy: -0.1, vz: -dz / d * 0.35 + (Math.random() - 0.5) * 0.1, life: 0.35, t: 0, g: w.y - 0.01 }); } }

// ---------------------------------------------------------------- the days: a plant watered lately grows a stage once a day has passed since it last did
FURN.anim.push(dt => { if (!PS.on && !init()) return; updPour(dt); if ((PS.tick -= dt) > 0) return; PS.tick = 1;
  const t = now(); let ch = false, re = false;
  PS.st.forEach((s, i) => { const P = FURN.plants[i], w = wilt(s); if (s[0] < MAX && s[2] >= 0 && t - s[1] < 1.5 && t - s[2] >= 1) { s[0]++; s[2] = t; ch = re = true; P.wk = w; show(i); }
    else if (Math.abs(w - (P.wk ?? -1)) > 0.02) { re = re || P.wk !== undefined; P.wk = w; show(i); } });/* (the droop is worked out from the day: nothing to save) */
  if (ch) save(); if (re) dropPickLines(); });
try { window.__mikoPlants = PS; } catch (e) {}
