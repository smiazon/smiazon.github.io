// The last fifteen seconds of the match, kept as bones and not as pictures: a replay is played again in 3D, from any camera.
import { NJ } from '../art/pose.js';
const N = 720, M = 23, F = 6 + NJ * 3; // x y z yaw mood kind, then the joints
const MOODS = ['calm', 'shout', 'joy', 'sad'];
export class Tape {
  constructor() { this.d = new Float32Array(N * M * F); this.b = new Float32Array(N * 8); this.t = new Float64Array(N); this.n = 0; this.J = new Float64Array(NJ * 3); this.out = {}; }
  clear() { this.n = 0; }
  put(t, bodies, ball) { const i = this.n++ % N, o = i * M * F; this.t[i] = t; for (let m = 0; m < M; m++) { const b = bodies[m], k = o + m * F; if (!b || b.off) { this.d[k + 5] = 0; continue; } this.d[k] = b.x; this.d[k + 1] = 0; this.d[k + 2] = b.z; this.d[k + 3] = b.yaw; this.d[k + 4] = MOODS.indexOf(b.mood || 'calm'); this.d[k + 5] = 1; const J = b.J; for (let j = 0; j < NJ * 3; j++) this.d[k + 6 + j] = J[j]; } const q = i * 8, u = ball.q; this.b[q + 7] = ball.hot || 0; this.b[q] = ball.x; this.b[q + 1] = ball.y; this.b[q + 2] = ball.z; this.b[q + 3] = u.x; this.b[q + 4] = u.y; this.b[q + 5] = u.z; this.b[q + 6] = u.w; }
  get from() { return this.n ? this.t[Math.max(0, this.n - N) % N] : 0; } get to() { return this.n ? this.t[(this.n - 1) % N] : 0; }
  /** stand at time t */
  seek(t) { let a = Math.max(0, this.n - N), b = this.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.t[m % N] <= t) a = m; else b = m; } this.i0 = a % N; this.i1 = b % N; const d = this.t[this.i1] - this.t[this.i0]; this.k = d > 0 ? Math.min(1, Math.max(0, (t - this.t[this.i0]) / d)) : 0; const p = this.i0 * 8, q = this.i1 * 8, o = this.out; if (d > 0.09) this.k = 0; o.x = this.b[p] + (this.b[q] - this.b[p]) * this.k; o.y = this.b[p + 1] + (this.b[q + 1] - this.b[p + 1]) * this.k; o.z = this.b[p + 2] + (this.b[q + 2] - this.b[p + 2]) * this.k; o.q = { x: this.b[p + 3], y: this.b[p + 4], z: this.b[p + 5], w: this.b[p + 6] }; o.hot = this.b[p + 7]; return o; }
  man(m) { const a = this.i0 * M * F + m * F, b = this.i1 * M * F + m * F, k = this.k, D = this.d; if (!D[a + 5]) return null; const o = this.mo || (this.mo = {}); o.x = D[a] + (D[b] - D[a]) * k; o.z = D[a + 2] + (D[b + 2] - D[a + 2]) * k; let dy = D[b + 3] - D[a + 3]; if (Math.abs(dy) > 3) dy -= Math.sign(dy) * Math.PI * 2; o.yaw = D[a + 3] + dy * k; o.mood = MOODS[D[a + 4]] || 'calm'; for (let j = 0; j < NJ * 3; j++) this.J[j] = D[a + 6 + j] + (D[b + 6 + j] - D[a + 6 + j]) * k; o.J = this.J; return o; }
}
