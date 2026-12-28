// NIGHTLINE: the camera behind the car. Close, far, or from the bonnet. It never ends up inside a wall.
import * as THREE from 'three';
import { G } from './g.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hd = V(), want = V(), vd = V(), dirB = V(), lk = V(), p = V(), mid = V();
export const camRig = {
  pos: V(), look: V(), dir: V(0, 0, 1), fov: 64, shake: 0, kick: 0, mode: 0, t: 0, lag: 0, y: 0, over: 0, side: 0,
  reset(car) { this.dir.set(Math.sin(car.yaw), 0, Math.cos(car.yaw)); this.y = car.pos.y; this.lag = 0; this.over = 0; },
  /** orbit: a slow turn round the car, for results and arrests */
  update(dt, car, back = false, orbit = 0) {
    this.t += dt; const cam = G.camera, W = G.world.here, spd = car.speed; hd.set(Math.sin(car.yaw), 0, Math.cos(car.yaw)); want.copy(hd);
    if (spd > 4) { vd.set(car.vel.x, 0, car.vel.z).normalize(); if (vd.dot(hd) > -0.2) want.multiplyScalar(0.7).addScaledVector(vd, 0.3).normalize(); }
    if (orbit) { const a = this.t * 0.3; want.set(Math.sin(a), 0, Math.cos(a)); }
    this.dir.lerp(want, 1 - Math.exp(-dt * (orbit ? 2 : 6.5))).normalize(); const dir = back ? dirB.copy(this.dir).negate() : this.dir;
    // drops back when you pull away, comes in when you brake
    const acc = car.input ? (car.input.throttle || 0) - (car.input.brake || 0) * 0.6 : 0; this.lag += ((spd > 3 ? acc * 0.8 : 0) + (car.nitroOn ? 1.7 : 0) - this.lag) * Math.min(1, dt * 1.5);
    this.y += (car.pos.y - this.y) * (1 - Math.exp(-dt * (car.grounded ? 12 : 4)));
    if (this.mode === 2 && !orbit && !back) {
      p.copy(car.pos).addScaledVector(hd, 0.55); p.y += car.spec.shape.cowl + 0.3 + car.susp * 0.3; cam.position.copy(p); lk.copy(p).addScaledVector(hd, 20); lk.y += -car.pitch * 8 - car.tp * 20; cam.lookAt(lk); cam.rotateZ(car.roll * 0.6);
    } else {
      const far = this.mode === 1 || orbit, dist = (orbit || (far ? 8.6 : 6.1)) + Math.min(spd, 85) * 0.016 + this.lag, hgt = (orbit ? orbit * 0.24 : far ? 2.9 : 1.86) - Math.min(1, Math.max(0, spd - 30) / 50) * 0.38; // lower the faster you go, so the road runs under you
      let over = 0; if (G.session && !orbit) for (const o of G.session.drivers) { if (o.car === car) continue; const ox = o.car.pos.x - car.pos.x, oz = o.car.pos.z - car.pos.z, b = -(ox * dir.x + oz * dir.z), sd = Math.abs(ox * dir.z - oz * dir.x); if (b > 1.5 && b < dist + 4 && sd < 2.3) over = 1; }
      this.over += (over - this.over) * Math.min(1, dt * (over ? 5 : 1.6));
      // look a little into the corner
      this.side += (THREE.MathUtils.clamp(-car.yawRate * 0.9, -1.1, 1.1) - this.side) * Math.min(1, dt * 2.5);
      const P = this.pos.set(car.pos.x, this.y, car.pos.z).addScaledVector(dir, -dist + this.over * 0.7); P.y += hgt + this.over * 1.7; mid.set(car.pos.x, car.pos.y + 1.6, car.pos.z);
      for (let i = 0; i < 6 && W.pointBlocked(P.x, P.z, P.y); i++) P.lerp(mid, 0.28);
      const gy = W.groundAt(P.x, P.z, P.y) + 0.7; if (P.y < gy) P.y = gy;
      lk.set(car.pos.x, this.y + 1.05 - car.tp * 4, car.pos.z).addScaledVector(dir, 4.5); lk.x += -dir.z * this.side; lk.z += dir.x * this.side;
      cam.position.copy(P); cam.lookAt(lk); cam.rotateZ(-car.roll * 0.35 + car.yawRate * 0.012);
    }
    const sh = G.save.opts.shake ? this.shake + Math.max(0, spd - 38) * 0.0012 + (car.nitroOn ? 0.022 : 0) + (car.kind === 'kerb' && spd > 10 ? 0.03 : car.drag > 1 && spd > 5 ? 0.05 : car.kind === 'cobble' && spd > 8 ? 0.012 + Math.min(0.02, spd * 0.0004) : 0) : 0;
    if (sh > 0.001) { cam.position.x += (Math.random() - 0.5) * sh; cam.position.y += (Math.random() - 0.5) * sh; cam.position.z += (Math.random() - 0.5) * sh; }
    this.shake *= Math.exp(-dt * 5); this.kick *= Math.exp(-dt * 3.2);
    const f = (orbit ? 46 : 61 + Math.min(1, spd / 72) ** 1.3 * 23 + (car.nitroOn ? 9 : 0) + Math.min(1.4, car.draft) * 3 + (G.save.opts.shake ? this.kick : 0)); this.fov += (f - this.fov) * Math.min(1, dt * (this.kick > 1.5 ? 9 : 3)); cam.fov = this.fov; cam.updateProjectionMatrix();
  },
};
