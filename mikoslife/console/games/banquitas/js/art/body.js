// What makes a body out of poses. A pose says where the limbs would like to be; here they get there the way limbs do: a change of mind leaves with the speed it had and
// fades into the new movement, the foot that carries him stays where it was put down, and a man who stands takes a small step before his feet cross.
import { ZERO, KEYS, NJ, J as B, joints } from './pose.js';
const TAU = Math.PI * 2, N = KEYS.length, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; }, hyp = Math.hypot;
const WRAP = { pitch: 1, cart: 1 }, MAXJ = KEYS.map((k) => (/^(hip.|knee.|foot.)$/.test(k) ? 0.75 : /^(arm.|elbow.)$/.test(k) ? 0.1 : 0.055)), /* a jump bigger than this in one picture is a change of mind, not a movement */ LEGS = [[B.hiL, B.knL, B.anL, B.toL, 'onL'], [B.hiR, B.knR, B.anR, B.toR, 'onR']];
/** a gap that closes by itself: half of it is gone after h seconds, and it keeps the speed it had at the start */
const fade = (o, v, dt, h) => { const y = 1.3863 / h, j = v + o * y, e = Math.exp(-y * dt); fade.v = e * (v - j * y * dt); return e * (o + j * dt); };

export class Body {
  constructor() { this.S = { ...ZERO }; this.J = new Float64Array(NJ * 3); this.p = new Float64Array(N); this.pv = new Float64Array(N); this.o = new Float64Array(N); this.ov = new Float64Array(N); this.s = new Float64Array(N); this.sv = new Float64Array(N); this.src = null; this.h = 0.08; this.yaw = 0; this.y0 = 0; this.yo = this.yv = 0; this.F = [0, 1].map(() => ({ on: false, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, oy: 0, st: -1, sx: 0, sz: 0, sy: 0 })); this.x = this.z = 0; this.fresh = true; this.sink = 0; }
  /** P the pose he wants, src: what he is doing (a new one is blended in over h seconds), feet: 'gait', 'stand' or 'free', dt 0 when the picture is frozen */
  step(dt, P, x, z, yaw, src, feet, size, h = 0.08) {
    const far = hyp(x - this.x, z - this.z) > 1.1 + dt * 14, S = this.S; if (far || this.fresh) { this.fresh = false; this.o.fill(0); this.ov.fill(0); this.sv.fill(0); this.pv.fill(0); for (let i = 0; i < N; i++) this.p[i] = this.s[i] = P[KEYS[i]]; this.src = src; this.yo = this.yv = 0; this.y0 = yaw; for (const f of this.F) { f.on = false; f.ox = f.oz = f.oy = 0; f.st = -1; } }
    if (dt > 0) {
      const cut = src !== this.src; if (cut) { this.src = src; this.h = h; }
      for (let i = 0; i < N; i++) {
        const k = KEYS[i]; let q = P[k]; if (WRAP[k]) { while (q - this.p[i] > Math.PI) q -= TAU; while (q - this.p[i] < -Math.PI) q += TAU; } const jump = this.p[i] + this.pv[i] * dt - q; // where it was going against where it is
        if (cut || Math.abs(jump) > (this.new ? 0.9 : MAXJ[i])) { this.o[i] = this.s[i] - q; this.ov[i] = clamp(this.sv[i], -9, 9); this.pv[i] = 0; if (!cut) this.ov[i] *= 0.6; } else this.pv[i] = (q - this.p[i]) / dt; this.p[i] = q;
        this.o[i] = fade(this.o[i], this.ov[i], dt, this.h); this.ov[i] = fade.v; const v = q + this.o[i]; this.sv[i] = (v - this.s[i]) / dt; this.s[i] = v; if (WRAP[k] && Math.abs(this.o[i]) < 0.01 && Math.abs(q) > Math.PI) { const t = Math.round(q / TAU) * TAU; this.p[i] -= t; this.s[i] -= t; } S[k] = v; }
      this.new = cut;
      let dy = wrap(yaw - this.y0); if (Math.abs(dy) > 0.42) { this.yo = wrap(this.yo - dy); this.yv = 0; } this.y0 = yaw; this.yo = fade(this.yo, this.yv, dt, 0.09); this.yv = fade.v; }
    this.yaw = yaw + this.yo; this.x = x; this.z = z; if (S.air < 0) S.air = 0; if (S.fold > 1) S.fold = 1; if (S.akimbo > 1) S.akimbo = 1; joints(S, this.yaw, size, this.J); if (feet !== 'free' || this.F[0].on || this.F[1].on || this.F[0].ox || this.F[1].ox) this.feet(dt, P, feet, size); return this.J;
  }
  /** the foot on the grass stays put, and the leg bends to keep hold of it */
  feet(dt, P, how, size) {
    const J = this.J, T = size.tall || 1, l = 0.435 * T, X = this.x, Z = this.z; let sink = 0; const mode = how === 'gait' ? 1 : how === 'stand' ? 2 : 0;
    for (let i = 0; i < 2; i++) {
      const [, , an, , on] = LEGS[i], f = this.F[i], g = this.F[1 - i], nx = X + J[an * 3], nz = Z + J[an * 3 + 2], high = J[an * 3 + 1]; const want = mode === 1 ? P[on] && high < 0.2 * T : mode === 2 ? high < 0.17 * T : false;
      if (dt > 0) {
        if (want && !f.on) { f.on = true; f.st = -1; f.x = nx + f.ox; f.z = nz + f.oz; f.yaw = this.yaw + f.oy; }
        if (f.on) { let ox = f.x - nx, oz = f.z - nz, oy = wrap(f.yaw - this.yaw); const r = hyp(ox, oz);
          if (!want || r > (mode === 1 ? 0.42 : 0.5) * T) { f.on = false; f.st = -1; } else { if (r > 0.36 * T) { const q = 0.36 * T / r; ox *= q; oz *= q; f.x = nx + ox; f.z = nz + oz; } f.ox = ox; f.oz = oz; f.oy = clamp(oy, -0.8, 0.8);
            if (mode === 2 && f.st < 0 && g.st < 0 && (r > 0.15 || Math.abs(oy) > 0.55)) { f.st = 0; f.sx = ox; f.sz = oz; f.sy = f.oy; }
            if (f.st >= 0) { f.st += dt / 0.24; const u = Math.min(1, f.st), e = 1 - u * u * (3 - 2 * u); f.ox = f.sx * e; f.oz = f.sz * e; f.oy = f.sy * e; f.up = 0.075 * Math.sin(u * Math.PI); f.x = nx + f.ox; f.z = nz + f.oz; f.yaw = this.yaw + f.oy; if (u >= 1) { f.st = -1; f.up = 0; } } } }
        if (!f.on) { const e = Math.exp(-dt / 0.05); f.ox *= e; f.oz *= e; f.oy *= e; f.up = 0; if (Math.abs(f.ox) + Math.abs(f.oz) < 0.004) f.ox = f.oz = 0; } }
      if (f.on || f.ox || f.oz) { const hi = LEGS[i][0] * 3, dx = J[an * 3] + f.ox - J[hi], dz = J[an * 3 + 2] + f.oz - J[hi + 2], m = 4 * l * l * 0.99 - dx * dx - dz * dz, need = J[hi + 1] - high - Math.sqrt(Math.max(0.05, m)); if (need > sink) sink = need; }
    }
    sink = Math.min(0.13, sink); this.sink += (sink - this.sink) * (dt > 0 ? 1 - Math.exp(-dt * (sink > this.sink ? 40 : 14)) : 0); const w = this.sink; if (w > 0.002) for (let j = 0; j < NJ; j++) if (j !== B.anL && j !== B.anR && j !== B.toL && j !== B.toR) J[j * 3 + 1] -= w;
    for (let i = 0; i < 2; i++) { const f = this.F[i]; if (!f.on && !f.ox && !f.oz && w < 0.002) continue; this.leg(LEGS[i], f.ox, f.up || 0, f.oz, f.oy, l); }
  }
  /** hip and foot are given, find the knee */
  leg([hj, kj, aj, tj], ox, up, oz, oy, l) {
    const J = this.J, h = hj * 3, k = kj * 3, a = aj * 3, t = tj * 3; const tx = J[t] - J[a], ty = J[t + 1] - J[a + 1], tz = J[t + 2] - J[a + 2]; let ax = J[a] + ox, ay = J[a + 1] + up, az = J[a + 2] + oz, dx = ax - J[h], dy = ay - J[h + 1], dz = az - J[h + 2], d = hyp(dx, dy, dz); const mx = 2 * l * 0.9985; if (d > mx) { const q = mx / d; dx *= q; dy *= q; dz *= q; ax = J[h] + dx; ay = J[h + 1] + dy; az = J[h + 2] + dz; d = mx; }
    const fs = Math.sin(this.yaw) * 0.09, fc = Math.cos(this.yaw) * 0.09; let kx = J[k] - J[h] + fs, ky = J[k + 1] - J[h + 1], kz = J[k + 2] - J[h + 2] + fc; const q = (kx * dx + ky * dy + kz * dz) / (d * d); kx -= dx * q; ky -= dy * q; kz -= dz * q; const e = hyp(kx, ky, kz) || 1; // a straight leg still knows which way its knee points: where he looks
    const b = Math.sqrt(Math.max(0, l * l - d * d / 4)); J[k] = J[h] + dx / 2 + kx / e * b; J[k + 1] = J[h + 1] + dy / 2 + ky / e * b; J[k + 2] = J[h + 2] + dz / 2 + kz / e * b; J[a] = ax; J[a + 1] = ay; J[a + 2] = az; const c = Math.cos(oy), s = Math.sin(oy); J[t] = ax + tx * c + tz * s; J[t + 1] = Math.max(0.05, ay + ty); J[t + 2] = az - tx * s + tz * c;
  }
}
