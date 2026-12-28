// NIGHTLINE: driving, whatever the mode. Builds racers, runs the physics, turns what happens into light, sparks and sound.
import * as THREE from 'three';
import { G, clamp } from './g.js';
import { Car, collideBodies } from './car.js';
import { buildCar } from './body.js';
import { Trail } from './fx.js';
import { CARS, RIVALS, RIVAL_LOOKS, RIVAL_COLORS, lookOf } from './data.js';
import { fitted, tuned, tyreGrip } from './career.js';
import { camRig } from './camera.js';
import { within } from './track.js';

export const STEP = 1 / 120;
const STILL = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false, analog: true }, HOLD = { ...STILL, handbrake: true };
const pool = new Map(); // finished models wait here, so a rematch does not build twelve cars again
const tmp = new THREE.Vector3();
let acc = 0, blinkAt = 0;

export function makeRacer(spec, look, opts = {}) {
  const key = (opts.id || 'me') + G.world.where, had = pool.get(key); let model;
  if (had) { model = had; pool.delete(key); model.setLook(look); } else model = buildCar(spec, look, G.world.env, { layer: 1, beams: G.beamMat, simple: !!opts.rival });
  model.root.visible = true; G.scene.add(model.root);
  const car = new Car(spec, model), trails = [0, 1].map(() => new Trail(G.scene, 0xff1420, 30, 0.07));
  return { key, car, model, trails, isPlayer: !opts.rival, rival: opts.rival || null, name: opts.rival ? opts.rival.name : 'You', color: opts.rival ? RIVAL_COLORS[opts.rival.id] : '#ff3d6e', lastRear: [null, null], rear: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }] };
}
export function dropRacer(r) { G.scene.remove(r.model.root); r.trails.forEach((t) => t.dispose(G.scene)); const old = pool.get(r.key); if (old && old !== r.model) old.dispose(); pool.set(r.key, r.model); }
export function clearPool() { for (const m of pool.values()) m.dispose(); pool.clear(); }

export function spawnPlayer(x, z, yaw, y) {
  const spec = CARS.find((c) => c.id === G.save.car) || CARS[0], r = makeRacer(tuned(spec, fitted(G.save, spec.id), G.world.wx.wet), lookOf(G.save, spec.id), { id: 'me.' + spec.id });
  r.car.place(x, z, yaw, G.world.here, y); r.car.nitro = 0.5; return r;
}
export function spawnRival(id, x, z, yaw, y) {
  const rv = RIVALS[id], r = makeRacer(CARS.find((c) => c.id === rv.car), RIVAL_LOOKS[id], { id, rival: rv }); r.car.place(x, z, yaw, G.world.here, y); r.car.nitro = 0.5; return r;
}
export function endSession() {
  const s = G.session; if (!s) return; if (s.end) s.end(); s.racers.forEach(dropRacer); G.police.stop(); G.skids.clear(); G.hud.reset(); G.kc.clear(); G.audio.silence(); G.beacons.forEach((b) => (b.visible = false)); G.world.traffic.few = 1; G.world.traffic.keepClear = null; G.session = null;
}
export function playerInput() { const i = G.input; return G.pilot ? G.pilot() : { throttle: i.throttle, brake: i.brake, steer: i.steer, handbrake: i.handbrake, nitro: i.nitro, analog: i.analogSteer }; }

/** the shared part of one frame of driving. `pin` is what the player does */
export function drive(dt, pin) {
  const s = G.session, me = s.me, P = me.car, W = G.world, here = W.here, wx = W.wx, traffic = W.track ? null : W.traffic, police = G.police, cops = s.cops ? police.units.concat(police.blocks) : null, drivers = s.drivers = cops ? s.racers.concat(cops) : s.racers;
  // rain takes grip, tyres decide how much, a tunnel is always dry
  P.wetGrip = tyreGrip(P.spec.fit.tyre, W.roofed(P.pos) ? 0 : wx.wet);
  for (const r of drivers) { W.under(r.car, wx.wet); if (!r.isPlayer) r.car.wetGrip = 1 - 0.13 * (W.roofed(r.car.pos) ? 0 : wx.wet); }
  // slipstream, for everybody
  for (const r of s.racers) {
    const c = r.car, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let d = 0; if (c.speed > 20) for (const o of s.racers) { if (o === r) continue; const dx = o.car.pos.x - c.pos.x, dz = o.car.pos.z - c.pos.z, l = Math.hypot(dx, dz); if (l > 4 && l < 30 && (dx * fx + dz * fz) / l > 0.97 && Math.cos(o.car.yaw - c.yaw) > 0.9) { d = 1; break; } }
    const zone = s.R && s.R.marks && s.R.marks.tow.some((q) => within(r.s, q, s.R.L)) ? 2 : 1; c.draft += (d * zone - c.draft) * Math.min(1, dt * 3); if (!r.isPlayer) continue; s.towZone = zone;
    // out of the hole in the air at the right moment throws you forward
    if (d) { s.towT = (s.towT || 0) + dt; s.towOff = 0; c.nitro = Math.min(1, c.nitro + dt * 0.1 * zone); if (s.st) s.st.tow += dt; }
    else if (s.towT > 0) { s.towOff += dt; if (s.towT > 1.2 && s.towOff < 0.2 && c.speed > 24 && !c.brakeLight) { s.sling = 1.1; s.towT = 0; G.hud.pop('Slingshot', '#ff3d6e'); G.audio.play('whoosh', 0.9); camRig.kick = 5; if (s.st) s.st.sling++; } else if (s.towOff > 0.3) s.towT = 0; }
  }
  if (s.sling > 0) { s.sling -= dt; if (P.grounded && !P.frozen && P.speed < P.spec.stats.top * 1.25) { P.vel.x += Math.sin(P.yaw) * 6 * dt; P.vel.z += Math.cos(P.yaw) * 6 * dt; } }
  // ---- physics ----
  acc += dt; let hit = 0, at = null, bump = 0, cop = 0, n = 0;
  while (acc >= STEP && n < 7) {
    acc -= STEP; n++;
    for (const r of drivers) { r.car.update(STEP, r.isPlayer ? pin : r.block ? HOLD : r.input || STILL, here); if (r.isPlayer && r.car.ev.impact > hit) { hit = r.car.ev.impact; at = r.car.ev.impactP; } }
    for (let i = 0; i < drivers.length; i++) for (let j = i + 1; j < drivers.length; j++) {
      const a = drivers[i], b = drivers[j]; if (Math.abs(a.car.pos.x - b.car.pos.x) > 6 || Math.abs(a.car.pos.z - b.car.pos.z) > 6 || a.ghost || b.ghost) continue;
      const k = collideBodies(a.car, b.car); if (k <= 0) continue; const mine = a.isPlayer || b.isPlayer; if (mine) { bump = Math.max(bump, k); if (k > 4 && (a.cop || b.cop)) cop = Math.max(cop, k); }
      if (k > 2) G.sparks.emit((a.car.pos.x + b.car.pos.x) / 2, (a.car.pos.y + b.car.pos.y) / 2 + 0.6, (a.car.pos.z + b.car.pos.z) / 2, 0, 0, Math.min(20, k | 0), 6);
    }
    if (s.parked) for (const p of s.parked) { const k = collideBodies(P, p.racer.car); if (k > 0) { bump = Math.max(bump, k); p.racer.car.vel.set(0, 0, 0); } }
    if (traffic) for (const c of traffic.cars) { if (c.off) continue; for (const r of drivers) {
      if (Math.abs(c.pos.x - r.car.pos.x) > 7 || Math.abs(c.pos.z - r.car.pos.z) > 7) continue; const k = collideBodies(r.car, c, 1.1, 1.15); if (k <= 0) continue;
      if (r.isPlayer) { if (c.mode !== 'knocked' && k > 4 && s.offence) s.offence('hit', 0.6); bump = Math.max(bump, k); } traffic.knock(c); c.yawRate += (Math.random() - 0.5) * k * 0.2; if (k > 3) G.sparks.emit(c.pos.x, c.pos.y + 0.6, c.pos.z, 0, 0, Math.min(24, k | 0), 7);
    } }
  }
  if (n === 7) acc = 0;
  if (cop && s.offence) s.offence('cop', cop);
  if (traffic) {
    const k = W.street.smash(P); if (k) { G.audio.play('bump', 0.5, P.pos); P.vel.multiplyScalar(1 - 0.012 * k); if (s.offence) s.offence('smash', 0.15, k); }
    for (const r of drivers) { const near = r.isPlayer || r.car.pos.distanceToSquared(P.pos) < 14400; if (!near) continue; if (!r.isPlayer) W.street.smash(r.car); const h = W.street.hitPost(r.car); if (h) { G.sparks.emit(r.car.pos.x, r.car.pos.y + 0.8, r.car.pos.z, r.car.vel.x * 0.3, r.car.vel.z * 0.3, 14, 7); G.audio.play('bump', Math.min(1, h / 22), r.car.pos); if (r.isPlayer) { camRig.shake = Math.max(camRig.shake, 0.25); if (h > 7 && s.offence) s.offence('post', 0.4); } } }
  }
  // ---- what just happened ----
  for (const r of drivers) {
    const e = r.car.ev; if (e.sparks.length) { if (r.car.pos.distanceToSquared(G.camera.position) < 22500) for (let i = 0; i < Math.min(3, e.sparks.length); i++) { const q = e.sparks[i]; G.sparks.emit(q[0], q[1], q[2], q[3], q[4], r.car.speed > 15 ? 3 : 1, 3 + r.car.speed * 0.15); } if (!r.isPlayer && r.car.ev.impact > 5) G.audio.play('bump', 0.6, r.car.pos); e.sparks.length = 0; }
    if (e.shift || e.pop) { G.audio.shift(r, e.pop); e.shift = e.pop = false; }
  }
  const big = Math.max(hit, bump);
  if (big > 3) {
    G.audio.play(big > 12 ? 'crash' : 'bump', Math.min(1, big / 25)); camRig.shake = Math.max(camRig.shake, Math.min(1.1, big * 0.04)); if (at && big > 8) G.sparks.emit(at[0], at[1], at[2], 0, 0, Math.min(40, big | 0), 9);
    if (big > 9 && G.state === 'drive' && !G.hud.calm && performance.now() - blinkAt > 700) { blinkAt = performance.now(); G.post.uniforms.uFlash.value = Math.min(0.03, big * 0.0012); }
  }
  s.bigHit = big;
  // slides fill the nitro
  if (P.drifting && P.speed > 14 && P.grounded) { s.drift += dt; P.nitro = Math.min(1, P.nitro + dt * 0.16 * (P.spec.driftFill || 1)); if (s.st) { s.st.slides += dt; s.st.slide = Math.max(s.st.slide, s.drift); } } else { if (s.drift > 0.8 && P.grounded && P.speed > 12 && big < 5) { const k = Math.min(3.6, 1 + s.drift * 0.9); P.vel.x += Math.sin(P.yaw) * k; P.vel.z += Math.cos(P.yaw) * k; camRig.kick = Math.max(camRig.kick, k * 1.6); G.audio.play('whoosh', 0.5); } if (s.drift > 1.2 && s.slid) s.slid(s.drift); s.drift = 0; }
  P.nitro = Math.min(1, P.nitro + dt * (s.mode === 'race' ? 0.02 : 0.012));
  if (P.nitroOn && !s.nitroWas) { G.audio.play('nitro'); camRig.kick = 6; } if (s.st) { if (P.nitroOn) s.st.nitro += dt; if (P.speed > s.st.top) s.st.top = P.speed; } s.nitroWas = P.nitroOn;
  // passing close to traffic
  if (traffic && P.speed > 22) { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); for (const c of traffic.cars) { if (c.nmCd > 0 || c.mode === 'knocked' || c.off) continue; const dx = c.pos.x - P.pos.x, dz = c.pos.z - P.pos.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue; const al = dx * fx + dz * fz, sd = Math.abs(dx * -fz + dz * fx); if (Math.abs(al) < 2.5 && sd > 2 && sd < (c.mode === 'parked' ? 2.7 : 4)) { c.nmCd = 4; P.nitro = Math.min(1, P.nitro + 0.1); G.audio.play('whoosh', 0.8, c.pos); if (s.close) s.close(); } } }
  // and close to somebody you are racing
  if (s.mode === 'race' && s.phase === 'racing' && P.speed > 20) { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); for (const r of s.racers) { if (r.isPlayer) continue; r.nearCd = (r.nearCd || 0) - dt; if (r.nearCd > 0) continue; const dx = r.car.pos.x - P.pos.x, dz = r.car.pos.z - P.pos.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue; const al = dx * fx + dz * fz, sd = Math.abs(dx * -fz + dz * fx); if (Math.abs(al) < 1.6 && sd > 1.9 && sd < 3 && P.speed - r.car.speed > 2.5 && big < 3) { r.nearCd = 6; P.nitro = Math.min(1, P.nitro + 0.12); G.audio.play('whoosh', 0.8, r.car.pos); if (s.close) s.close(); } } }
  G.save.dist += P.speed * dt / 1000;
}

/** wheels, lights, trails, smoke, skids */
export function dress(r, dt) {
  const c = r.car, here = G.world.here; const d2 = c.pos.distanceToSquared(G.camera.position); r.far = d2 > 90000; if (d2 > 360000) { r.model.root.visible = false; return; } r.model.root.visible = true; r.model.near(d2 < 4900);
  c.syncModel(dt, r.far ? null : here); if (r.far) return; const near = d2 < 19600; r.model.root.updateMatrixWorld();
  const op = c.speed > 18 ? Math.min(1, (c.speed - 18) / 25) * (c.brakeLight ? 1.6 : 1) : 0; r.trails.forEach((t, i) => t.update(tmp.copy(r.model.taillightLocal[i]).applyMatrix4(r.model.root.matrixWorld), near || r.isPlayer ? op : 0));
  const off = c.speed > 8 && (c.drag > 1 || ((c.kind === 'snow' || c.kind === 'dust') && c.speed > 14 && Math.random() < 0.6));
  if (near && c.grounded && (c.slip > 0.35 || c.burnout || off)) {
    for (let i = 0; i < 2; i++) { const w = tmp.copy(r.model.rearWheelLocal[i]).applyMatrix4(r.model.root.matrixWorld); if (Math.random() < 0.6 + (c.burnout ? 0.4 : 0)) G.smoke.emit(w.x, w.y, w.z, c.vel.x, c.vel.z, off ? DUST[c.kind] || DUST.run : undefined); const q = { x: w.x, y: c.pos.y, z: w.z }; if (r.lastRear[i] && !off) G.skids.add(r.lastRear[i], q, 0.28, Math.min(1, c.slip)); r.lastRear[i] = q; }
  } else r.lastRear[0] = r.lastRear[1] = null;
  if (near && G.world.wx.wet > 0.4 && c.grounded && c.speed > 16 && !G.world.roofed(c.pos) && Math.random() < 0.55) { const w = tmp.copy(r.model.rearWheelLocal[Math.random() < 0.5 ? 0 : 1]).applyMatrix4(r.model.root.matrixWorld); G.smoke.emit(w.x, w.y - 0.05, w.z, c.vel.x * 1.2, c.vel.z * 1.2, SPRAY); } // spray off the tyres
}
const DUST = { grass: [0.09, 0.11, 0.07], gravel: [0.3, 0.27, 0.22], run: [0.2, 0.2, 0.2], snow: [0.34, 0.37, 0.44], dust: [0.26, 0.17, 0.11], dirt: [0.17, 0.14, 0.1] }, SPRAY = [0.13, 0.15, 0.18];
export { clamp };
