// NIGHTLINE: how a car drives. Arcade physics at 120 steps a second: grip, slides, weight, air, walls and other cars.
import * as THREE from 'three';

const G = 12.5; // arcade gravity
const RATIOS = [0.2, 0.34, 0.49, 0.64, 0.81, 1.0];
const GEARMULT = [1.0, 0.93, 0.86, 0.8, 0.74, 0.68];

export class Car {
  constructor(spec, model) {
    this.spec = spec; this.stats = spec.stats; this.model = model;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.yawRate = 0; this.steerAngle = 0;
    this.rpm = 900; this.gear = 1; this.shiftT = 0;
    this.nitro = 0.6; this.nitroOn = false;
    this.grounded = true; this.airTime = 0; this.airStart = new THREE.Vector3();
    this.drifting = false; this.driftT = 0; this.slip = 0; this.burnout = false; this.launchT = 0;
    this.pitch = 0; this.pitchV = 0; this.roll = 0; this.rollV = 0; this.susp = 0; this.suspV = 0;
    this.scrape = 0; this.wheelRot = 0; this.prevH = 0; this.mass = spec.stats.mass;
    this.ev = { impact: 0, impactN: null, landed: 0, landedDist: 0, shift: false, sparks: [] };
    this.draft = 0; this.rubber = 1; this.brakeLight = false; this.input = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
    this._contacts = [];
    this.frozen = false;
    this.feel = spec.feel || { drive: 'rear', turn: 1, slide: 1, hold: 1 };
    this.wetGrip = spec.wetGrip ?? 1; this.push = spec.push ?? 1; this.burn = spec.burn ?? 1;
    this.ground = 1; this.drag = 0; this.boost = 1; // what is under the tyres; how hard this driver may pull
    this.flat = 0; this.tp = 0; this.tr = 0; // seconds of flat tyres left, road pitch and roll under the car
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  get fwdSpeed() { return this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw); }
  place(x, z, yaw, world, y = 1.2) { // y: how high the road is, for places where one road runs over another
    this.pos.set(x, world ? world.groundAt(x, z, y) : 0, z); this.yaw = yaw;
    this.vel.set(0, 0, 0); this.yawRate = 0; this.steerAngle = 0; this.gear = 1; this.rpm = 900;
    this.grounded = true; this.airTime = 0; this.drifting = false; this.prevH = this.pos.y;
    this.pitch = this.roll = this.pitchV = this.rollV = 0;
    this.syncModel(0);
  }

  update(dt, inp, world) {
    this.input = inp;
    const s = this.stats, ev = this.ev, feel = this.feel;
    if (this.flat > 0) this.flat -= dt;
    const surf = this.wetGrip * this.ground * (this.flat > 0 ? 0.78 : 1), grip = s.grip * surf;
    if (this.frozen) {
      this.burnout = inp.throttle > 0.5 && inp.brake > 0.5;
      this.slip = this.burnout ? 1 : 0;
      const tgt = inp.throttle > 0.5 ? 7600 + Math.sin(performance.now() * 0.03) * 300 : 900 + inp.throttle * 6400;
      this.rpm += (tgt - this.rpm) * Math.min(1, dt * 6); return;
    }
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx;
    let vF = this.vel.x * fx + this.vel.z * fz, vR = this.vel.x * rx + this.vel.z * rz;
    const spd = Math.hypot(vF, vR);

    // nitro
    const wantN = inp.nitro && this.nitro > 0.005 && vF > 2;
    this.nitroOn = wantN;
    if (wantN) this.nitro = Math.max(0, this.nitro - dt * 0.3 * this.burn / s.nitro);
    const topV = s.top * (this.nitroOn ? 1.2 : 1) * (1 + this.draft * 0.07) * this.rubber * (this.flat > 0 ? 0.8 : 1);

    // steering (speed sensitive, rate limited)
    const maxSteer = 0.62 / (1 + Math.abs(vF) * 0.045);
    const target = inp.steer * maxSteer;
    // turning in is gentle at speed, letting go and catching a slide are quick
    const back = Math.abs(target) < Math.abs(this.steerAngle) || target * this.steerAngle < 0, rate = inp.analog ? 9 : back ? 7.5 : 4.6 / (1 + Math.abs(vF) * 0.006);
    this.steerAngle += Math.max(-rate * dt, Math.min(rate * dt, target - this.steerAngle));

    let aLong = 0;
    this.brakeLight = false;
    this.burnout = false;
    if (this.grounded) {
      // ---- gearbox / rpm ----
      if (vF < -0.5 && inp.brake > 0.1) this.gear = 0;
      else if (this.gear === 0 && vF > -0.2) this.gear = 1;
      if (this.gear > 0) {
        const gmax = s.top * RATIOS[this.gear - 1];
        let r = 900 + (Math.abs(vF) / gmax) * 6900;
        if (this.shiftT <= 0) {
          if (r > 7500 && this.gear < 6) { this.gear++; this.shiftT = 0.16; ev.shift = true; if (this.gear > 2) this.pop = 0.09; }
          else if (this.gear > 1 && 900 + (Math.abs(vF) / (s.top * RATIOS[this.gear - 2])) * 6900 < 6200) { this.gear--; this.shiftT = 0.1; if (inp.brake > 0.4) { this.pop = 0.12; ev.pop = true; } }
        }
        this.rpm += (Math.min(8000, r) - this.rpm) * Math.min(1, dt * 18);
      } else this.rpm += ((900 + Math.abs(vF) * 300) - this.rpm) * Math.min(1, dt * 10);
      this.shiftT -= dt;

      // ---- burnout ----
      if (inp.throttle > 0.5 && inp.brake > 0.5 && Math.abs(vF) < 3) {
        this.burnout = true; this.launchT = 1.3;
        this.rpm += (7400 - this.rpm) * Math.min(1, dt * 8);
        vF *= 0.9;
        this.yawRate += (-inp.steer * 2.2 - this.yawRate) * Math.min(1, dt * 3);
      } else {
        if (inp.throttle > 0.05) {
          if (vF > -0.5) {
            const tq = 0.78 + 0.3 * Math.sin(Math.PI * Math.min(1, (this.rpm - 900) / 7000));
            const fade = 1 - Math.pow(Math.max(0, vF) / topV, 3);
            let a = s.accel * this.boost * tq * GEARMULT[Math.max(0, this.gear - 1)] * inp.throttle * Math.max(-0.12, fade);
            if (this.shiftT > 0) a *= 0.35;
            if (this.nitroOn) a += 9 * s.nitro * this.push * Math.max(0.2, fade);
            if (this.launchT > 0 && inp.throttle > 0.5) a *= 1.35;
            if (vF < 18) a *= feel.drive === 'all' ? 1.12 : feel.drive === 'rear' ? 0.7 + 0.3 * Math.min(1.1, surf) : 0.92; // getting the power down
            aLong += a;
          } else aLong += 18 * inp.throttle;
        }
        if (inp.brake > 0.05) {
          this.brakeLight = true;
          if (vF > 0.8) aLong -= 27 * Math.min(1.05, 0.25 + 0.75 * surf) * inp.brake;
          else if (vF > -16) aLong -= 9 * inp.brake;
        }
      }
      this.launchT -= dt;
      if (inp.handbrake) { aLong -= Math.sign(vF) * 6; this.brakeLight = true; }
      aLong -= Math.sign(vF) * (0.3 + 0.00024 * vF * vF + this.drag * Math.min(1, Math.abs(vF) / 9));
      if (inp.throttle < 0.05 && inp.brake < 0.05) aLong -= Math.sign(vF) * 1.2;
      const before = vF;
      vF += aLong * dt;
      if (inp.brake > 0.05 && before > 0 && vF < 0 && this.gear !== 0 && inp.brake < 2) vF = Math.max(vF, -0.01);
      if (!(inp.throttle > 0.05 || inp.brake > 0.05) && Math.sign(before) !== Math.sign(vF)) vF = 0;

      // ---- yaw / drift ----
      const wb = 2.65;
      let targetYaw = -(vF * Math.tan(this.steerAngle) / wb);
      const maxLat = 27 * grip;
      if (feel.drive === 'front' && !this.drifting && vF > 12) targetYaw *= inp.throttle > 0.6 ? 0.88 : inp.throttle < 0.1 ? 1.12 : 1; // pushes on power, tucks in when you lift
      const lim = maxLat / Math.max(4, Math.abs(vF));
      if (aLong < -8) targetYaw *= 1.15; // weight on the nose -> sharper turn-in
      if (!this.drifting) {
        if (inp.handbrake && spd > 11 && Math.abs(inp.steer) > 0.2) { this.drifting = true; this.driftT = 0; }
        else if (aLong < -10 && Math.abs(inp.steer) > 0.6 && spd > 28) { this.drifting = true; this.driftT = 0; }
        else if (feel.drive !== 'front' && s.accel * feel.slide / surf > 16 && inp.throttle > 0.9 && spd < 26 && spd > 8 && Math.abs(inp.steer) > 0.7) { this.drifting = true; this.driftT = 0; } // power oversteer
      }
      const slipAng = Math.atan2(vR, Math.max(1, Math.abs(vF)));
      if (this.drifting) {
        this.driftT += dt;
        targetYaw = targetYaw * 1.25 - inp.steer * (0.85 + 0.3 * grip) * Math.sqrt(feel.slide) * Math.min(1, spd / 20);
        const over = Math.abs(slipAng) - 0.72; if (over > 0 && targetYaw * slipAng > 0) targetYaw *= Math.max(0, 1 - over * 3.2); // the tail stops before it comes round
        if (Math.abs(inp.steer) < 0.15 || inp.steer * slipAng < 0) targetYaw -= slipAng * 1.1 * Math.min(1, spd / 24); // let go or steer against it and the nose finds the road
        targetYaw = Math.max(-2.6, Math.min(2.6, targetYaw));
        if ((!inp.handbrake && Math.abs(slipAng) < 0.1 && this.driftT > 0.25) || spd < 6) this.drifting = false;
      } else targetYaw = Math.max(-lim, Math.min(lim, targetYaw));
      const resp = this.drifting ? 3.8 : 11 * feel.turn;
      this.yawRate += (targetYaw - this.yawRate) * Math.min(1, dt * resp);

      // lateral grip
      const k = this.drifting ? (inp.handbrake ? 0.9 : 1.9) * grip / feel.hold : 11 * grip;
      const nvR = vR * Math.exp(-k * dt);
      const lost = Math.abs(vR) - Math.abs(nvR);
      if (vF > 0) vF += lost * (this.drifting ? 0.45 : 0.15);
      vR = nvR;
      this.slip = Math.min(1, Math.abs(slipAng) * 2.2 + (this.burnout ? 1 : 0) + (inp.brake > 0.5 && spd > 15 ? 0.4 : 0));
      if (spd < 4 && !this.burnout) this.slip = 0;

      this.vel.x = fx * vF + rx * vR; this.vel.z = fz * vF + rz * vR;
      this.airTime = 0;
    } else {
      // airborne
      this.airTime += dt;
      this.yawRate *= 1 - 0.6 * dt;
      this.yawRate += -inp.steer * 0.9 * dt;
      this.rpm += ((1200 + inp.throttle * 6800) - this.rpm) * Math.min(1, dt * 5);
      this.slip = 0;
      if (this.nitroOn) { this.vel.x += fx * 6 * dt; this.vel.z += fz * 6 * dt; }
    }
    this.yaw += this.yawRate * dt;

    // ---- integrate ----
    const ox = this.pos.x, oz = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    this.pos.y += this.vel.y * dt; this.vel.y -= G * dt;
    const h = world.groundAt(this.pos.x, this.pos.z, this.pos.y);
    if (this.pos.y <= h) {
      const hs = Math.hypot(this.vel.x, this.vel.z);
      const tv = Math.max(-30, Math.min(hs * 0.45 + 1, (h - this.prevH) / dt));
      if (!this.grounded) {
        const impact = tv - this.vel.y;
        ev.landed = this.airTime > 0.25 ? this.airTime : 0;
        ev.landedDist = Math.hypot(this.pos.x - this.airStart.x, this.pos.z - this.airStart.z);
        ev.landImpact = impact;
        this.suspV -= Math.min(6, impact * 0.35);
        this.pitchV += impact * 0.02;
      }
      this.pos.y = h; this.vel.y = tv; this.grounded = true;
    } else if (this.pos.y > h + 0.3) {
      if (this.grounded) { this.airStart.copy(this.pos); this.airTime = 0; }
      this.grounded = false;
    }
    this.prevH = h;

    // ---- static collisions (3 circles along the body) ----
    ev.impact = 0; this.scrape = Math.max(0, this.scrape - dt * 4);
    const fx2 = Math.sin(this.yaw), fz2 = Math.cos(this.yaw);
    for (const off of [-1.45, 0, 1.45]) {
      const cx = this.pos.x + fx2 * off, cz = this.pos.z + fz2 * off;
      const n = world.collideCircle(cx, cz, this.pos.y, 1.0, this._contacts);
      for (let i = 0; i < n; i++) {
        const c = this._contacts[i];
        this.pos.x += c.nx * c.pen; this.pos.z += c.nz * c.pen;
        const vn = this.vel.x * c.nx + this.vel.z * c.nz;
        if (vn < 0) {
          const hs = this.speed || 1, graze = Math.max(0, 1 - -vn / hs / 0.42), e = 0.22 * (1 - graze); // a graze slides along, a hit bounces
          this.vel.x -= (1 + e) * vn * c.nx; this.vel.z -= (1 + e) * vn * c.nz;
          const fr = 1 - Math.min(0.35, -vn * 0.025) * (1 - 0.7 * graze);
          const vt = this.vel.x * -c.nz + this.vel.z * c.nx;
          this.vel.x += -c.nz * vt * (fr - 1); this.vel.z += c.nx * vt * (fr - 1);
          const torque = (fz2 * off * c.nx - fx2 * off * c.nz) * -vn;
          this.yawRate += torque * 0.09 * (1 - 0.6 * graze);
          if (graze > 0.2 && hs > 8) { const t = Math.atan2(this.vel.x, this.vel.z), dy = Math.atan2(Math.sin(t - this.yaw), Math.cos(t - this.yaw)); if (Math.abs(dy) < 0.9) this.yaw += dy * 0.12 * graze; }
          if (-vn > ev.impact) { ev.impact = -vn; ev.impactN = c; ev.impactP = [cx - c.nx, this.pos.y + 0.5, cz - c.nz]; }
          this.drifting = false;
        }
        if (this.speed > 4) { this.scrape = Math.min(1, this.speed / 25); ev.sparks.push([cx - c.nx * 0.9, this.pos.y + 0.4, cz - c.nz * 0.9, c.nx, c.nz]); }
      }
    }

    // ---- body dynamics (weight transfer, suspension) ----
    const lat = this.yawRate * vF;
    const pT = this.grounded ? -aLong * 0.0065 : 0;
    const rT = this.grounded ? Math.max(-0.09, Math.min(0.09, lat * 0.0042)) : this.roll * 0.98;
    this.pitchV += ((pT - this.pitch) * 90 - this.pitchV * 11) * dt; this.pitch += this.pitchV * dt;
    this.rollV += ((rT - this.roll) * 80 - this.rollV * 10) * dt; this.roll += this.rollV * dt;
    this.suspV += (-this.susp * 160 - this.suspV * 12) * dt; this.susp += this.suspV * dt;
    this.pitch = Math.max(-0.35, Math.min(0.35, this.pitch));
    this.wheelRot += vF * dt / this.spec.shape.wheelR;
  }

  syncModel(dt, world) {
    const m = this.model; if (!m) return;
    m.root.position.copy(this.pos);
    // the car lies on the road: sample the ground under both axles and both sides
    if (world && this.grounded) {
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), y = this.pos.y + 0.6, g = (a, b) => world.groundAt(this.pos.x + fx * a + fz * b, this.pos.z + fz * a - fx * b, y);
      const p = -Math.atan2(g(1.3, 0) - g(-1.3, 0), 2.6), r = Math.atan2(g(0, 0.8) - g(0, -0.8), 1.6), k = dt ? 1 - Math.exp(-dt * 16) : 1;
      this.tp += (Math.max(-0.5, Math.min(0.5, p)) - this.tp) * k; this.tr += (Math.max(-0.4, Math.min(0.4, r)) - this.tr) * k;
    } else if (!this.grounded) { this.tr *= 1 - Math.min(1, dt * 2); this.tp += (-Math.atan2(this.vel.y, Math.max(8, this.speed)) * 0.7 - this.tp) * Math.min(1, dt * 3); }
    m.root.rotation.set(this.tp, this.yaw, this.tr);
    m.body.rotation.set(this.pitch, 0, this.roll);
    m.body.position.y = 0.04 + this.susp * 0.5 + m.ride;
    const steerVis = this.steerAngle * 1.4;
    for (const w of m.wheels) {
      w.spin.rotation.x = this.wheelRot * w.q;
      if (w.front) w.pivot.rotation.y = -steerVis;
      w.pivot.position.y = w.baseY + Math.min(0.08, Math.max(-0.12, this.susp * 0.3 + (this.grounded ? 0 : -0.1)));
    }
    const nf = this.nitroOn;
    this.pop = Math.max(0, (this.pop || 0) - dt); const pf = nf || this.pop > 0;
    for (const f of m.flames) { f.visible = pf; if (pf) { const s = (nf ? 0.7 : 0.35) + Math.random() * (nf ? 0.8 : 0.4); f.scale.set(1 + Math.random() * 0.4, 1 + Math.random() * 0.4, s); } }
    m.tailMat.color.setRGB(this.brakeLight ? 4 : 1.1, 0.0, 0.015);
  }
}

/** circle-pair collision between two physics bodies with {pos, vel, yaw, yawRate, mass}. returns impact speed */
export function collideBodies(a, b, ra = 1.1, rb = 1.1) {
  let maxImp = 0;
  const offs = [-1.2, 1.2];
  const afx = Math.sin(a.yaw), afz = Math.cos(a.yaw), bfx = Math.sin(b.yaw), bfz = Math.cos(b.yaw);
  if (Math.abs(a.pos.y - b.pos.y) > 1.8) return 0;
  for (const oa of offs) for (const ob of offs) {
    const ax = a.pos.x + afx * oa, az = a.pos.z + afz * oa, bx = b.pos.x + bfx * ob, bz = b.pos.z + bfz * ob;
    let dx = ax - bx, dz = az - bz; const d2 = dx * dx + dz * dz, R = ra + rb;
    if (d2 > R * R || d2 < 1e-6) continue;
    const d = Math.sqrt(d2); dx /= d; dz /= d;
    const pen = R - d, ma = a.mass, mb = b.mass, tot = ma + mb;
    a.pos.x += dx * pen * mb / tot; a.pos.z += dz * pen * mb / tot;
    b.pos.x -= dx * pen * ma / tot; b.pos.z -= dz * pen * ma / tot;
    const vrel = (a.vel.x - b.vel.x) * dx + (a.vel.z - b.vel.z) * dz;
    if (vrel < 0) {
      const j = -(1.3) * vrel / (1 / ma + 1 / mb);
      a.vel.x += dx * j / ma; a.vel.z += dz * j / ma;
      b.vel.x -= dx * j / mb; b.vel.z -= dz * j / mb;
      a.yawRate += (afz * oa * dx - afx * oa * dz) * j / ma * 0.05;
      b.yawRate -= (bfz * ob * dx - bfx * ob * dz) * j / mb * 0.05;
      maxImp = Math.max(maxImp, -vrel);
    }
  }
  return maxImp;
}
