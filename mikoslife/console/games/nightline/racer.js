// NIGHTLINE: how rivals race. Each follows the racing line at the speed its car and its nerve allow, looks for a way past, leaves room,
// tucks into a slipstream, sometimes gets it wrong, and never stays stuck.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class PathDriver {
  constructor(car, route, rival, pace, wet = 0) {
    this.car = car; this.R = route; this.rival = rival; this.pace = pace; this.style = rival.style || ''; this.f = {}; this.hint = -1; this.off = 0; this.side = 0; this.passT = 0; this.stuckT = 0; this.revT = 0; this.lost = 0; this.errT = 12 + Math.random() * 40; this.err = 0; this.wob = Math.random() * 6; this.nit = 0; this.t = 0;
    this.inp = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false, analog: true };
    const s = car.stats, g = s.grip * (car.wetGrip || 1); this.v = route.speeds(27 * g * 0.86 * pace * pace, 17.5 * Math.min(1, 0.5 + 0.5 * g) * pace, s.top * (0.93 + 0.07 * pace), s.accel * 0.62, route.gk || null);
  }
  /** ctx: { cars: [{car, s, d, gone}] with place along the route, me: own entry, band: pull towards the player, playerGap, traffic, live } */
  update(dt, ctx) {
    const car = this.car, R = this.R, inp = this.inp, f = R.find(car.pos.x, car.pos.z, this.hint, this.f, 12), sp = car.speed, rv = this.rival; this.t += dt;
    if (f.far > 26) R.find(car.pos.x, car.pos.z, -1, f); this.hint = f.i; const hw = R.w[f.i] / 2 - 1.5;
    // ---- a way past ----
    let block = null, bg = 1e9, free = 0; this.passT -= dt; let push = 0;
    for (const o of ctx.cars) {
      if (o.car === car) continue; let gap = o.s - ctx.me.s; if (R.closed) { if (gap > R.L / 2) gap -= R.L; else if (gap < -R.L / 2) gap += R.L; } if (gap > 40 || gap < -9) continue; const ld = o.d - f.d, close = sp - o.car.speed;
      if (gap > 2 && gap < 9 + sp * 0.42 && Math.abs(ld) < 2.5 && (close > -1.5 || gap < 9) && gap < bg) { block = o; bg = gap; }
      if (Math.abs(gap) < 5.4 && Math.abs(ld) < 2.7) push += (ld > 0 ? -1 : 1) * (2.7 - Math.abs(ld)) * 1.3; // side by side: leave a car's width
      if (this.style === 'draft' && gap > 8 && gap < 32 && o.car.speed > 25 && !block) free = o.d;
    }
    const L = 9 + sp * 0.4, ai = R.id(f.i + Math.round(L / R.step)), base = R.o[ai];
    if (block) { const k = Math.abs(R.k[R.id(f.i + 12)]) + Math.abs(R.k[f.i]); if (this.passT <= 0) { const right = hw - block.d, left = hw + block.d; this.side = right > left ? 1 : -1; if (Math.min(right, left) > 2.9 && base * this.side < -1) this.side *= -1; this.passT = 1.6; } const want = block.d + this.side * 2.9 - base; this.off += (want - this.off) * Math.min(1, dt * (k > 0.02 ? 1.4 : 3)); }
    else { const tgt = this.style === 'draft' && free && Math.abs(R.k[ai]) < 0.004 ? free - base : 0; this.off += (tgt - this.off) * Math.min(1, dt * 0.9); }
    if (this.style === 'block' && ctx.player && ctx.player.car !== car) { let gap = ctx.me.s - ctx.player.s; if (gap > 3 && gap < 22 && Math.abs(R.k[ai]) < 0.006) this.off += clamp(ctx.player.d - base - this.off, -2, 2) * dt * 1.2; }
    this.off += push * dt * 2.2;
    // things in the road that are not racing
    if (ctx.traffic) { const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); let near = 1e9; for (const c of ctx.traffic.cars) { const ox = c.pos.x - car.pos.x, oz = c.pos.z - car.pos.z; if (ox > 75 || ox < -75 || oz > 75 || oz < -75) continue; const ah = ox * fx + oz * fz; if (ah < 2 || ah > 16 + sp * 1.0 || ah > near) continue; const d = ox * -R.tz[f.i] + oz * R.tx[f.i] + f.d; const rel = d - (base + this.off); if (Math.abs(rel) < 2.8) { near = ah; const go = Math.abs(d + 3.6) < Math.abs(d - 3.6) ? -1 : 1; const want = clamp(d + go * 3.4, -hw - 1, hw + 1) - base; this.off += (want - this.off) * Math.min(1, dt * 5); } } }
    // ---- mistakes: late on the brakes, or a little wide ----
    this.errT -= dt; if (this.errT < 0) { this.err = 1.3; this.errT = (this.style === 'wild' ? 14 : 34) / Math.max(0.5, 1.6 - this.pace) + Math.random() * 40; } if (this.err > 0) this.err -= dt;
    const lat = clamp(base + this.off + Math.sin(this.t * 0.6 + this.wob) * 0.22 + (this.err > 0 && Math.abs(R.k[f.i]) > 0.01 ? -Math.sign(R.k[f.i]) * 1.4 : 0), -hw, hw);
    // ---- steer: the arc that meets the line a little way ahead ----
    const tx = R.x[ai] - R.tz[ai] * lat, tz = R.z[ai] + R.tx[ai] * lat, dx = tx - car.pos.x, dz = tz - car.pos.z, fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), lx = dx * -fz + dz * fx, lz = dx * fx + dz * fz, d2 = lx * lx + lz * lz || 1, ang = Math.atan2(lx, lz);
    const maxS = 0.62 / (1 + Math.abs(car.fwdSpeed) * 0.045); inp.steer = clamp(Math.atan(2 * lx / d2 * 2.65) * 1.12 / maxS, -1, 1); if (Math.abs(ang) > 1.3) inp.steer = Math.sign(ang);
    // ---- speed ----
    const ahead = R.id(f.i + Math.round(sp * 0.1 / R.step) + 1), wide = 1 - Math.min(0.06, Math.abs(lat - base) * 0.012) * (Math.abs(R.k[f.i]) > 0.006 ? 1 : 0); let want = this.v[ahead] * wide * (this.err > 0 ? 1.07 : 1) * (1 + (ctx.push || 0)) * (this.style === 'dark' ? (Math.abs(R.k[ahead]) > 0.006 ? 0.97 : 1.03) : 1);
    if (block && bg < 7.5 && Math.abs(block.d - f.d) < 2.0) want = Math.min(want, block.car.speed + (bg - 5.5) * 1.1);
    if (Math.abs(ang) > 0.9) want = Math.min(want, 11); inp.handbrake = false; const e = want - sp;
    if (e < -0.6) { inp.throttle = 0; inp.brake = clamp(-e * 0.28, 0.12, 1); if (inp.brake > 0.42 && Math.abs(inp.steer) > 0.55 && sp > 26) inp.brake = 0.38; } else { inp.brake = 0; inp.throttle = e > 1.2 ? 1 : 0.55 + e * 0.35; if (Math.abs(inp.steer) > 0.6 && sp < 27) inp.throttle = Math.min(inp.throttle, 0.86); }
    // ---- nitro, on the straights ----
    this.nit -= dt; car.nitro = Math.min(1, car.nitro + dt * 0.035 * (this.style === 'burn' ? 1.5 : 1)); let straight = true; for (let k = 0; k < 7 && straight; k++) if (Math.abs(R.lk[R.id(f.i + k * 7)]) > 0.004) straight = false;
    if (straight && sp > 24 && car.nitro > (this.style === 'burn' ? 0.15 : 0.45) && Math.random() < dt * (0.25 + rv.nitroLove * 0.7)) this.nit = 1 + Math.random(); inp.nitro = this.nit > 0 && straight && inp.brake === 0 && Math.abs(ang) < 0.2;
    // ---- unstick ----
    if (sp < 2.2 && this.revT <= 0) this.stuckT += dt; else if (sp > 5) this.stuckT = Math.max(0, this.stuckT - dt * 2); if (sp < 5 || f.far > 24) this.lost += dt; else if (sp > 10) this.lost = Math.max(0, this.lost - dt);
    if (this.stuckT > 1.1) { this.stuckT = 0; this.revT = 1.0; this.rs = -Math.sign(inp.steer || 1); } if (this.revT > 0) { this.revT -= dt; inp.throttle = 0; inp.brake = 1; inp.steer = this.rs; inp.nitro = false; }
    // going round and round is stuck as well: no headway for a while counts, at any speed
    let gone = this.mk === undefined ? 99 : f.s - this.mk; if (R.closed && gone < -R.L / 2) gone += R.L; if (gone > 10 || gone < -60) { this.mk = f.s; this.still = 0; } else this.still += dt;
    if (this.lost > 5 || this.still > 7) { this.lost = this.still = 0; this.respawn = true; }
    return inp;
  }
}
