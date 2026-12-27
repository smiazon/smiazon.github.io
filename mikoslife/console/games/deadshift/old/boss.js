// DEAD SHIFT — the last show: the Projectionist. His beam burns where it looks, seats and pillars stop it, and he has
// to change reels. That is when you hurt him.
import * as THREE from 'three';
import { roundHealth } from '../zombies.js';
import { airMat, glow } from './decor.js';

const D2R = Math.PI / 180, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Vector3();
const lerpA = (a, b, m) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + Math.max(-m, Math.min(m, d)); };

export class Boss {
  constructor(game) {
    this.game = game; this.z = null; this.active = false;
    const g = new THREE.CylinderGeometry(0.07, 1.9, 1, 32, 1, true).toNonIndexed(); g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2); // from the lens down +z
    const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.55 * (1 - g.attributes.position.getZ(i) * 0.75); col.set([k, k * 0.92, k * 0.74], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals(); this.beam = new THREE.Mesh(g, airMat(0xffffff));
    this.beam.visible = false; this.beam.frustumCulled = false; this.beam.renderOrder = 4; game.scene.add(this.beam);
    this.flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xffe8c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.flare.visible = false; game.scene.add(this.flare);
    this.reels = []; // thrown
  }
  reset() { this.active = false; this.beam.visible = this.flare.visible = false; this.z = null; for (const r of this.reels) this.game.scene.remove(r.m); this.reels = []; this.burn = 0; this.ending = 0; }

  begin() {
    const g = this.game; this.active = true; this.phase = 1; this.mode = 'enter'; this.t = 0; this.beamYaw = 0; this.beamPitch = -0.1; this.addT = 3; this.burn = 0; this.ending = 0;
    this.hp = Math.round(roundHealth(Math.max(8, g.round.n)) * 21 * (g.night ? 1.4 : 1));
    this.z = g.zombies.spawnBoss(42, 10.4, this.hp); this.z.yaw = 0; this.z.y = 0;
    g.level.decor.mode = 'white';
    g.audio.boss(true); g.audio.cry('boss', { x: 42, y: 3, z: 10 }); g.player.shake(0.5);
    g.hud.message('The last show', 3, '#ffe2b0'); g.hud.caption('Break his line of sight. Hit him while he changes reels.', 6);
  }
  get open() { return this.mode === 'change'; }
  /** how much of a hit gets through */
  filter(z, n, part, src) {
    let k = this.open ? 1.6 : part === 'head' ? 1 : 0.4;
    if (this.mode === 'enter') k = 0.15;
    if (src.explosive) k *= 0.7; if (this.game.powerups.insta) k *= 2;
    if (!this.open && part !== 'head') z.deflected = true;
    // no single hit is worth much, and each third of the fight has to be played: he never skips a reel
    const floor = z.maxHp * (this.phase === 1 ? 0.655 : this.phase === 2 ? 0.325 : 0), hit = Math.min(z.maxHp * (src.weapon?.pellets ? 0.0035 : src.weapon?.auto ? 0.006 : 0.02) * (this.open ? 1.5 : 1), n * k);
    return floor ? Math.min(hit, Math.max(0, z.hp - floor)) : hit;
  }
  lensPos(out) { return this.z.parts.lens.getWorldPosition(out); }

  think(z, dt, dx, dz, dist) {
    const g = this.game, P = g.player; this.t += dt; z.vx = z.vz = 0;
    const want = Math.atan2(dx, dz), third = z.hp < z.maxHp * (this.phase === 1 ? 0.66 : this.phase === 2 ? 0.33 : -1);
    this.updateReels(dt);
    // the audience keeps coming
    this.addT -= dt; const cap = 5 + this.phase * 2 + (this.open ? 3 : 0);
    if (this.addT <= 0 && this.mode !== 'enter') { this.addT = (this.open ? 0.8 : 3.2 - this.phase * 0.5) * (0.8 + Math.random() * 0.5); if (g.zombies.alive - 1 < cap) { const w = g.level.windows.filter((q) => q.zone === 'c'), k = w[Math.floor(Math.random() * w.length)]; g.zombies.spawn(k, Math.max(4, g.round.n - 2)); } }
    if (this.mode === 'enter') { this.dark(dt); z.yaw = lerpA(z.yaw, want, dt); if (this.t > 3) this.go('beam'); return; }
    if (third && this.mode !== 'change') { this.phase++; this.go('change'); g.audio.cry('boss', this.at()); g.audio.reelStop(); g.hud.caption('He is changing reels.', 3); return; }
    const walk = (spd) => { if (dist > 5) { const n = g.level.los(z.x, z.z, P.pos.x, P.pos.z) ? null : g.level.flowNext(z.x, z.z), tx = n ? n.x - z.x : dx, tz = n ? n.z - z.z : dz, l = Math.hypot(tx, tz) || 1; z.vx = tx / l * spd; z.vz = tz / l * spd; z.x += z.vx * dt; z.z += z.vz * dt; } };
    if (this.mode === 'beam') {
      const warm = Math.min(1, this.t / 1.1), rate = (24 + this.phase * 9) * D2R * (warm < 1 ? 0.5 : 1) * dt; walk(0.9 + this.phase * 0.25);
      this.lensPos(_a); _b.set(P.pos.x, P.pos.y + P.eye - 0.12, P.pos.z).sub(_a); const l = _b.length();
      this.beamYaw = lerpA(this.beamYaw, Math.atan2(_b.x, _b.z), rate); this.beamPitch = lerpA(this.beamPitch, Math.asin(_b.y / l), rate * 1.4); z.yaw = lerpA(z.yaw, this.beamYaw, dt * 3);
      _d.set(Math.sin(this.beamYaw) * Math.cos(this.beamPitch), Math.sin(this.beamPitch), Math.cos(this.beamYaw) * Math.cos(this.beamPitch));
      const hit = g.level.raycast(_a, _d, 60), len = hit ? hit.t : 60; this.show(_a, _d, len, 0.25 + warm * 0.75);
      const ang = _b.normalize().angleTo(_d), wall = g.level.raycast(_a, _b, l - 0.2), lit = warm >= 1 && ang < 8.5 * D2R && !wall;
      this.burn = Math.max(0, Math.min(1, this.burn + (lit ? dt * 3 : -dt * 2.5)));
      if (lit) { this.hurtT = (this.hurtT || 0) - dt; if (this.hurtT <= 0) { this.hurtT = 0.28; P.hurt(9 + this.phase * 2, null, true); g.audio.sizzle(); } if (Math.random() < dt * 20) g.fx.flame(_a.set(P.pos.x + (Math.random() - 0.5) * 0.5, 0.4, P.pos.z + (Math.random() - 0.5) * 0.5)); }
      for (const o of g.zombies.list) if (!o.dead && o !== z && warm >= 1 && o.kind !== 'boss') { const ox = o.x - z.x, oz = o.z - z.z, od = Math.hypot(ox, oz); if (od < len && Math.abs(lerpA(0, Math.atan2(ox, oz) - this.beamYaw, 9)) < 4 * D2R && Math.random() < dt * 2) g.zombies.ignite(o, 90, null); } // he burns his own audience too
      if (hit && Math.random() < dt * 25) g.fx.flame(_a.addScaledVector(_d, len - 0.1));
      if (this.t > 6.5 + this.phase) this.go('reels');
    } else if (this.mode === 'reels') { // throws his spares: low, fast, off the walls
      this.dark(dt); z.yaw = lerpA(z.yaw, want, dt * 4); const n = 1 + this.phase;
      for (let i = 0; i < n; i++) if (this.t > 0.7 + i * 0.45 && this.thrown <= i) { this.thrown = i + 1; this.throwReel(want + (i - (n - 1) / 2) * 0.2); }
      if (this.t > 1.2 + n * 0.45) this.go(dist < 7 ? 'sweep' : 'beam');
    } else if (this.mode === 'sweep') { // too close: one long arm
      this.dark(dt); z.yaw = lerpA(z.yaw, want, dt * 5);
      if (this.t > 0.7 && !this.hitDone) { this.hitDone = true; g.audio.swipe(this.at()); if (dist < 3.9) { P.hurt(55, z); P.shove(dx / dist * 11, dz / dist * 11); } }
      if (this.t > 1.3) this.go('beam');
    } else if (this.mode === 'change') {
      this.dark(dt); if (Math.floor(this.t * 5) !== Math.floor((this.t - dt) * 5)) g.audio.tick(this.at(), 0.5);
      if (this.t > 7.5) { g.audio.cry('boss', this.at()); g.player.shake(0.3); this.go('beam'); }
    }
  }
  at() { return { x: this.z.x, y: 3, z: this.z.z }; }
  go(m) { this.mode = m; this.t = 0; this.thrown = 0; this.hitDone = false; if (m === 'beam') { this.beamYaw = this.z.yaw; this.game.audio.lampOn(); } }
  show(p, d, len, k) {
    const b = this.beam, f = 0.9 + 0.1 * Math.sin(this.t * 12); b.visible = true; b.position.copy(p); b.scale.set(k, k, len); b.lookAt(_q.copy(p).add(d)); b.material.opacity = k * 0.8 * f * (1 - 0.8 * this.burn); this.flare.visible = true; this.flare.position.copy(p).addScaledVector(d, 0.2); this.flare.scale.setScalar((1.1 + this.burn * 1.6) * k * f);
    const s = this.game.spot; s.color.set(0xfff0cc); s.position.copy(p); s.target.position.copy(p).add(d); s.target.updateMatrixWorld(); s.angle = 0.16; s.intensity = 420 * k * f; s.distance = 60; this.game.spotBusy = true;
    const l = this.z.parts.lens.material.color; l.setScalar(0.4 + k * 1.6);
  }
  dark(dt) { this.beam.visible = this.flare.visible = false; this.burn = Math.max(0, this.burn - dt * 2.5); this.game.spot.intensity = 0; this.game.spotBusy = true; this.z.parts.lens.material.color.setRGB(0.28, 0.1, 0.04); }

  throwReel(yaw) {
    const g = this.game, m = new THREE.Mesh(this.z.parts.reels[0].geometry, this.z.parts.reels[0].material); m.scale.setScalar(1.7); m.rotation.set(0, yaw, Math.PI / 2, 'YXZ'); m.position.set(this.z.x + Math.sin(yaw) * 1.2, 0.95, this.z.z + Math.cos(yaw) * 1.2); m.castShadow = true;
    g.scene.add(m); this.reels.push({ m, vx: Math.sin(yaw) * 13, vz: Math.cos(yaw) * 13, t: 0 }); g.audio.knife(false);
  }
  updateReels(dt) {
    const g = this.game, P = g.player;
    for (let i = this.reels.length - 1; i >= 0; i--) {
      const r = this.reels[i], p = r.m.position; r.t += dt; p.x += r.vx * dt; p.z += r.vz * dt; r.m.rotateX(dt * 18);
      if (Math.random() < dt * 30) g.fx.sparks(p.clone(), 1, new THREE.Vector3(0, 0.3, 0));
      const q = { x: p.x, z: p.z }; if (g.level.collide(q, 0.35, (x, z) => g.level.blocksZombie(x, z, false) && g.level.prop[g.level.idx(x, z)] !== 'seat')) { if (Math.abs(q.x - p.x) > Math.abs(q.z - p.z)) r.vx *= -1; else r.vz *= -1; p.x = q.x; p.z = q.z; r.b = (r.b || 0) + 1; g.audio.clang({ x: p.x, y: 1, z: p.z }, 0.4); }
      if (!r.hit && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 0.85 && P.pos.y < 0.9 && P.eye > 1.2) { r.hit = true; P.hurt(35, { x: p.x - r.vx, z: p.z - r.vz }); } // jump it or slide under it
      if (r.t > 4 || r.b > 3) { g.fx.sparks(p.clone(), 12, new THREE.Vector3(0, 1, 0)); g.scene.remove(r.m); this.reels.splice(i, 1); }
    }
  }

  pose(z, dt, s, c) {
    const p = z.parts, t = this.t, L = p.legL, R = p.legR, A = p.armL, B = p.armR, moving = Math.hypot(z.vx, z.vz) > 0.1;
    z.phase += dt * (moving ? 3.4 : 0.8); p.root.position.set(z.x, z.y, z.z); p.root.rotation.set(0, z.yaw, 0);
    const m = this.mode, k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), ez = (x) => x * x * (3 - 2 * x), w = moving ? 0.42 : 0.03;
    p.hips.position.y = 0.95 - Math.abs(c) * 0.03; p.hips.rotation.set(0, s * 0.06, 0); p.torso.rotation.set(0.22, -s * 0.08, c * 0.05);
    L.hp.rotation.x = s * w; R.hp.rotation.x = -s * w; L.kn.rotation.x = Math.max(0, -c) * w * 1.3; R.kn.rotation.x = Math.max(0, c) * w * 1.3;
    A.sh.rotation.set(-0.15 - s * 0.15, 0, 0.16); B.sh.rotation.set(-0.15 + s * 0.15, 0, -0.16); A.el.rotation.x = B.el.rotation.x = -0.35;
    let pitch = -0.1, yaw = 0;
    if (m === 'enter') { const e = ez(k(0, 2.4)); p.hips.position.y = 0.95 - (1 - e) * 0.5; p.torso.rotation.x = 0.22 + (1 - e) * 1.1; pitch = (1 - e) * 0.6; }
    if (m === 'beam') { pitch = -this.beamPitch - 0.22; yaw = this.beamYaw - z.yaw; while (yaw > Math.PI) yaw -= Math.PI * 2; while (yaw < -Math.PI) yaw += Math.PI * 2; A.sh.rotation.set(-0.5, 0, 0.7); B.sh.rotation.set(-0.5, 0, -0.7); }
    if (m === 'reels') { const q = (t - 0.7) / 0.45, f = q - Math.floor(q); B.sh.rotation.set(-2.6 + (t > 0.5 ? f * 2.2 : 0), 0, -0.5); B.el.rotation.x = -0.6; p.torso.rotation.y = 0.35 - (t > 0.5 ? f * 0.7 : 0); }
    if (m === 'sweep') { const up = ez(k(0, 0.6)), dn = ez(k(0.62, 0.85)); A.sh.rotation.set(-1.5 * up, 0, 1.4 * up - dn * 2.4); A.el.rotation.x = -0.2; p.torso.rotation.y = 0.8 * up - 1.6 * dn; }
    if (m === 'change') { const e = ez(k(0, 0.6)) * (1 - ez(k(6.9, 7.5))); p.hips.position.y = 0.95 - e * 0.42; p.torso.rotation.x = 0.22 + e * 0.55; L.hp.rotation.x = -1.35 * e; L.kn.rotation.x = 1.5 * e; R.hp.rotation.x = 0.2 * e; R.kn.rotation.x = 1.4 * e; pitch = 0.45 * e; const w2 = Math.sin(t * 7) * 0.2 * e; A.sh.rotation.set(-2.2 * e + w2, 0, -0.3 * e); B.sh.rotation.set(-2.2 * e - w2, 0, 0.3 * e); A.el.rotation.x = B.el.rotation.x = -1.2 * e; }
    if (z.state === 'shock') { p.torso.rotation.z = Math.sin(t * 40) * 0.1; }
    p.neck.rotation.set(pitch, yaw, 0);
    for (const r of p.reels) r.rotation.x += dt * (m === 'beam' ? 7 : m === 'change' ? 0 : 2);
  }

  died(z) {
    const g = this.game; this.active = false; this.beam.visible = false; this.ending = 0.01; z.st = 0;
    g.audio.boss(false); g.audio.reelStop(); g.audio.cry('bossdie', this.at()); g.player.shake(0.6);
    for (const o of g.zombies.list) if (!o.dead && o !== z) g.later(() => g.zombies.kill(o, Math.random() < 0.5 ? 'head' : 'body', { nuke: true }), Math.random() * 1.6);
  }
  dying(z, dt) {
    const g = this.game, p = z.parts, f = Math.min(1, z.st / 3.2), e = f * f; if (z.gone) return;
    this.burn = Math.min(0.55, Math.max(0, f * 0.9 - 0.2)) * (g.calm ? 0.3 : 1); g.spotBusy = true; g.spot.intensity = 0;
    p.hips.position.y = 0.95 - e * 0.5; p.torso.rotation.set(-0.5 * Math.min(1, f * 3) + e * 0.4, 0, Math.sin(z.st * 23) * 0.05 * (1 - f)); p.neck.rotation.set(-0.6 * Math.min(1, f * 3), Math.sin(z.st * 9) * 0.3 * (1 - f), 0);
    p.armL.sh.rotation.set(-2.6, 0, 0.6); p.armR.sh.rotation.set(-2.6, 0, -0.6); p.legL.hp.rotation.x = -1.2 * e; p.legL.kn.rotation.x = 1.5 * e; p.legR.kn.rotation.x = 1.5 * e;
    p.lens.material.color.setScalar(1 + f * 2);
    if (Math.random() < 0.8) g.fx.flame(_a.set(z.x + (Math.random() - 0.5) * 0.9, 0.6 + Math.random() * 2.4, z.z + (Math.random() - 0.5) * 0.7));
    if (f >= 1) { z.gone = true; const at = new THREE.Vector3(z.x, 2, z.z); p.root.visible = false; this.beam.visible = false; g.fx.explosion(at, 5); g.audio.explosion(at); g.fx.ember(at, 60); g.flash = g.calm ? 0.15 : 0.6; for (const r of p.reels) { const m = new THREE.Mesh(r.geometry, r.material); m.scale.setScalar(1.6); g.fx.gib(at.clone(), m, 6); } this.after?.(); }
  }
  update(dt) { if (!this.active && this.burn > 0 && (!this.z || this.z.gone)) this.burn = Math.max(0, this.burn - dt); if (!this.active && this.reels.length) this.updateReels(dt); }
}
