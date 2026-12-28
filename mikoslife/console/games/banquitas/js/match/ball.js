// The ball: gravity, bounce, roll, curl, posts and nets. No walls: past a line it is out, and the match decides what that means.
import { L, W, HL, GOAL, WALLS, EDGE_X, EDGE_Z } from './pitch.js';
export const R = 0.115, G = 9.81, DRAG = 0.0078; // the harder it is hit the more the air holds it back
/** how fast it has to leave to be D metres away after T seconds */
export const fly = (D, T) => (Math.exp(DRAG * D) - 1) / (DRAG * Math.max(0.05, T));
export class Ball {
  constructor(phys) { this.ph = phys; this.x = this.z = 0; this.y = R; this.vx = this.vy = this.vz = 0; this.sp = 0; this.q = { x: 0, y: 0, z: 0, w: 1 }; this.owner = null; this.last = null; this.hits = []; this.path = new Float32Array(45 * 4); this.pathT = -1; this.freeze = false; this.guide = null; this.hot = 0; }
  place(x, z) { this.x = x; this.z = z; this.y = R; this.vx = this.vy = this.vz = this.sp = 0; this.owner = null; this.to = null; this.shot = null; this.inNet = 0; this.pathT = -1; this.guide = null; this.hot = 0; }
  kick(vx, vy, vz, curl = 0) { this.kx = this.x; this.owner = null; this.guide = null; this.hot = 0; this.vx = vx; this.vy = Math.min(WALLS ? 8.5 : 21, vy);/* from right on the line a shot has no time to rise: never let that send it to the moon */ this.vz = vz; this.sp = curl; this.pathT = -1; this.tried = null; }
  get speed() { return Math.hypot(this.vx, this.vy, this.vz); }
  /** one step of flight or roll, on any object with x y z vx vy vz sp */
  step(b, dt) {
    if (b.sp && b.y > R + 0.03) { const k = b.sp * dt; const vx = b.vx; b.vx -= b.vz * k; b.vz += vx * k; } b.sp *= 1 - 0.55 * dt;
    const air = b.y > R + 0.03 ? DRAG * Math.hypot(b.vx, b.vy, b.vz) : 0.11; b.vx *= 1 - air * dt; b.vz *= 1 - air * dt; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; let hit = 0;
    if (b.y < R) { b.y = R; if (b.vy < -0.9) { hit = -b.vy; b.vy = -b.vy * this.ph.bounce; b.vx *= 0.86; b.vz *= 0.86; } else b.vy = 0; }
    if (WALLS) { // the boards, and the net above them: nothing leaves
      const zz = W / 2 - R, xx = HL - R; if (Math.abs(b.z) > zz) { const s = Math.sign(b.z); if (b.vz * s > 0) { if (b === this && b.vz * s > 2) this.hits.push(['wall', b.vz * s]); b.vz *= -0.7; b.vx *= 0.92; b.sp = 0; } b.z = s * zz; }
      if (!b.inNet && Math.abs(b.x) > xx && !(Math.abs(b.z) < GOAL.w / 2 && b.y < GOAL.h)) { const s = Math.sign(b.x); if (b.vx * s > 0) { if (b === this && b.vx * s > 2) this.hits.push(['wall', b.vx * s]); b.vx *= -0.7; b.vz *= 0.92; b.sp = 0; } b.x = s * xx; }
    }
    if (b.y <= R + 0.01 && b.vy === 0) { const s = Math.hypot(b.vx, b.vz); if (s > 0) { const k = Math.max(0, s - (1.7 + s * 0.17) * this.ph.roll * dt) / s; b.vx *= k; b.vz *= k; } }
    return hit;
  }
  /** a guided pass: where it is at time t. It starts for the place she saw and ends at the man, wherever he is by then */
  at(t, o) { const g = this.guide, m = g.man, u = Math.min(1, t / g.T), k = Math.max(0, (u - 0.35) / 0.65), kk = k * k * (3 - 2 * k), dx = g.x + (m.x + m.vx * 0.12 - g.x) * kk - g.ax, dz = g.z + (m.z + m.vz * 0.12 - g.z) * kk - g.az, l = Math.hypot(dx, dz) || 1, a = g.bend * 4 * u * (1 - u), e = u * (1.16 - 0.16 * u); o.x = g.ax + dx * e - dz / l * a; o.z = g.az + dz * e + dx / l * a; o.y = Math.max(R, g.ay + (g.y - g.ay) * u + g.h * 4 * u * (1 - u)); if (WALLS) { const xx = HL - R, zz = W / 2 - R; o.x = o.x > xx ? xx : o.x < -xx ? -xx : o.x; o.z = o.z > zz ? zz : o.z < -zz ? -zz : o.z; } return u; }
  glide(dt) { const g = this.guide, o = (this.go ||= {}); g.t += dt; const u = this.at(g.t, o); this.vx = (o.x - this.x) / dt; this.vy = (o.y - this.y) / dt; this.vz = (o.z - this.z) / dt; this.roll(o.x - this.x, o.z - this.z); this.x = o.x; this.y = o.y; this.z = o.z; this.pathT = -1; if (u >= 1 || g.man.off) { this.guide = null; const s = Math.hypot(this.vx, this.vz), k = s > 7 ? 7 / s : 1; this.vx *= k; this.vz *= k; this.vy = Math.max(-2, this.vy); } }
  update(dt) {
    if (this.owner) { this.guide = null; this.hot = 0; if (WALLS) { const x = HL - R, z = W / 2 - R; this.x = this.x > x ? x : this.x < -x ? -x : this.x; this.z = this.z > z ? z : this.z < -z ? -z : this.z; } return; } if (this.freeze) return; if (this.guide) return this.glide(dt); const px = this.x, pz = this.z, hit = this.step(this, dt); if (hit > 1.6) this.hits.push(['ground', hit]); this.collide(px); this.roll(this.x - px, this.z - pz); this.pathT = -1;
  }
  roll(dx, dz) { const d = Math.hypot(dx, dz); if (d < 1e-5) return; const a = d / R * 0.5, s = Math.sin(a) / d, qx = dz * s, qz = -dx * s, qw = Math.cos(a), q = this.q; /* turn about the axis lying across the way it goes, kept as the inverse the painter wants */ const x = q.x, y = q.y, z = q.z, w = q.w; q.x = w * -qx + x * qw + y * -qz - z * 0; q.y = w * 0 + y * qw + z * -qx - x * -qz; q.z = w * -qz + z * qw + x * 0 - y * -qx; q.w = w * qw - x * -qx - z * -qz; const l = Math.hypot(q.x, q.y, q.z, q.w); q.x /= l; q.y /= l; q.z /= l; q.w /= l; }
  collide(px) {
    const r = R, pr = 0.06, HW = GOAL.w / 2; for (const s of [-1, 1]) { const gx = s * L / 2; if (Math.abs(this.x - gx) > 3) continue;
      if (this.inNet !== s) { for (const t of [-1, 1]) { const dx = this.x - gx, dz = this.z - t * HW, d = Math.hypot(dx, dz); if (d < r + pr && this.y < GOAL.h + pr) { const nx = dx / d, nz = dz / d, vn = this.vx * nx + this.vz * nz; if (vn < 0) { this.vx -= 1.65 * vn * nx; this.vz -= 1.65 * vn * nz; this.hits.push(['post', -vn]); } this.x = gx + nx * (r + pr + 0.002); this.z = t * HW + nz * (r + pr + 0.002); } }
        if (Math.abs(this.z) < HW) { const dx = this.x - gx, dy = this.y - GOAL.h, d = Math.hypot(dx, dy); if (d < r + pr) { const nx = dx / d, ny = dy / d, vn = this.vx * nx + this.vy * ny; if (vn < 0) { this.vx -= 1.65 * vn * nx; this.vy -= 1.65 * vn * ny; this.hits.push(['post', -vn]); } this.x = gx + nx * (r + pr + 0.002); this.y = GOAL.h + ny * (r + pr + 0.002); } } }
      const out = (this.x - gx) * s; if (!this.inNet && out > r && (px - gx) * s <= r + Math.abs(this.vx) * 0.05 && Math.abs(this.z) < HW && this.y < GOAL.h) { this.inNet = s; this.hits.push(['goal', s]); }
      if (this.inNet === s) { const back = GOAL.d - (GOAL.d - 1) * Math.min(1, this.y / GOAL.h) - r; if (out > back) { if (!this.netHit) { this.netHit = true; this.hits.push(['net', s, this.x, this.y, this.z, Math.abs(this.vx)]); } this.x = gx + s * back; this.vx *= -0.12; this.vz *= 0.35; this.vy *= 0.4; } if (Math.abs(this.z) > HW - r) { this.z = Math.sign(this.z) * (HW - r); this.vz *= -0.2; } if (this.y > GOAL.h - r) { this.y = GOAL.h - r; this.vy = -Math.abs(this.vy) * 0.2; } if (out < r) { this.x = gx + s * r; this.vx = Math.abs(this.vx) * s * 0.1; } }
      else if (out > 0 && out < GOAL.d + 0.3 && Math.abs(this.z) < HW + 0.25 && this.y < GOAL.h + 0.2 && Math.abs(this.z) > HW - 0.1) { this.z = Math.sign(this.z) * (HW + 0.26); this.vz = Math.abs(this.vz) * Math.sign(this.z) * 0.2; this.vx *= 0.4; if (!this.side) { this.side = true; this.hits.push(['side', s, this.x, this.y, this.z]); } } }
    if (!this.inNet) this.netHit = false; if (Math.abs(this.x) < L / 2) this.side = false;
    if (WALLS) return; const bx = L / 2 + EDGE_X + 1.4, bz = W / 2 + EDGE_Z + 1; if (Math.abs(this.x) > bx && this.y < 1) { this.x = Math.sign(this.x) * bx; this.vx *= -0.35; } if (Math.abs(this.z) > bz && this.y < 1) { this.z = Math.sign(this.z) * bz; this.vz *= -0.35; }
  }
  /** where it is going: 45 steps of a tenth of a second, worked out once a frame */
  ahead(now) { if (this.pathT === now) return this.path; this.pathT = now; const P = this.path, b = (this.gh ||= {}); if (this.guide) { let px = this.x, pz = this.z; for (let i = 0; i < 45; i++) { this.at(this.guide.t + (i + 1) * 0.1, b); P[i * 4] = b.x; P[i * 4 + 1] = b.y; P[i * 4 + 2] = b.z; P[i * 4 + 3] = Math.hypot(b.x - px, b.z - pz) * 10; px = b.x; pz = b.z; } return P; } b.x = this.x; b.y = this.y; b.z = this.z; b.vx = this.vx; b.vy = this.vy; b.vz = this.vz; b.sp = this.sp; for (let i = 0; i < 45; i++) { this.step(b, 0.05); this.step(b, 0.05); P[i * 4] = b.x; P[i * 4 + 1] = b.y; P[i * 4 + 2] = b.z; P[i * 4 + 3] = Math.hypot(b.vx, b.vz); } return P; }
}
/** the speed a ball on the grass needs to travel d and still have v1 left */
export function rollSpeed(d, v1, roll) { let v = v1, s = 0, t = 0; const h = 0.03; while (s < d && v < 36) { v += (1.7 + v * 0.28) * roll * h; s += v * h; t += h; } rollSpeed.t = t; return v; }
