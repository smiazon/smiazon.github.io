// ============================================================================
//  A drone show over the river, high above the water between Habitat 67, the cruise ship at the Grand Quai and Bota Bota.
//  1200 lit drones, one draw call. They lift off a barge, then fly a slow loop of pictures: a rolling light carpet, a running
//  Italian greyhound, a beating 3D heart, Saturn with its ring turning, a spiral galaxy, Canis Major (the Great Dog), a rocket,
//  a greyhound leaping the moon, a sitting greyhound wagging with hearts rising, a maple leaf, a glitter sphere. Night only.
//  Each picture holds ~13 s; the moves take ~6.5 s, every drone matched to its nearest new spot (no criss-crossing), staggered
//  and eased, with a gentle hover drift and a soft glow.
// ============================================================================
import { THREE, scene, camera, VIBE, Q } from './core.js';
import * as W from './world.js';

const N = 1200, HOLD = 13, MOVE = 6.5, SEG = HOLD + MOVE, LAUNCH = 12;
const TAU = Math.PI * 2;
const fract = x => x - Math.floor(x), clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
let seed = 1234567; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------------------------------------------------------------- shape sampling
function cum(P, closed) { const Q = closed ? P.concat([P[0]]) : P; const L = [0]; for (let i = 1; i < Q.length; i++)L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], (Q[i][2] || 0) - (Q[i - 1][2] || 0))); return { Q, L, len: L[L.length - 1] }; }
function at(c, u) { const d = u * c.len, { Q, L } = c; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const s = (d - L[i - 1]) / ((L[i] - L[i - 1]) || 1), a = Q[i - 1], b = Q[i]; return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * s]; }
function pip(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const colOf = (c, x, y, z, u) => typeof c === 'function' ? c(x, y, z, u) : c;

class Shape {
  constructor(s = 1, ox = 0, oy = 0) { this.s = s; this.ox = ox; this.oy = oy; this.parts = []; }
  tf(p) { return [p[0] * this.s + this.ox, p[1] * this.s + this.oy, (p[2] || 0) * this.s]; }
  line(P, col, o = {}) { this.parts.push({ k: 'line', c: cum(P.map(p => this.tf(p)), !!o.closed), b: o.alt ? cum(o.alt.map(p => this.tf(p)), !!o.closed) : null, closed: !!o.closed, col, tag: o.tag || 0, w: o.w || 1 }); return this; }
  fill(P, col, n, o = {}) { this.parts.push({ k: 'fill', P: P.map(p => this.tf(p)), col, n, tag: o.tag || 0 }); return this; }
  dot(p, col, n = 1, r = 0.5, o = {}) { this.parts.push({ k: 'dot', p: this.tf(p), col, n, r, tag: o.tag || 0 }); return this; }
  gen(n, fn, tag = 0) { this.parts.push({ k: 'gen', n, fn, tag }); return this; }   // fn(i,n) -> {p:[..] (metres), c, p2?}
  build() {
    const f = { p: new Float32Array(N * 3), p2: new Float32Array(N * 3), c: new Float32Array(N * 3), tag: new Uint8Array(N), u: new Float32Array(N), r: new Float32Array(N) };
    let fixed = 0; for (const q of this.parts) if (q.k !== 'line') fixed += q.n;
    const lines = this.parts.filter(q => q.k === 'line'), rem = N - fixed;
    const tot = lines.reduce((s, q) => s + q.c.len * q.w, 0);
    let given = 0; const share = lines.map(q => { const v = rem * q.c.len * q.w / (tot || 1); return { q, n: Math.floor(v), fr: v - Math.floor(v) }; });
    for (const s of share) given += s.n; share.slice().sort((a, b) => b.fr - a.fr).slice(0, Math.max(0, rem - given)).forEach(s => s.n++);
    let k = 0;
    const put = (p, c, tag, u, p2) => { if (k >= N) return; const o = k * 3; f.p[o] = p[0]; f.p[o + 1] = p[1]; f.p[o + 2] = p[2] || 0; const q = p2 || p; f.p2[o] = q[0]; f.p2[o + 1] = q[1]; f.p2[o + 2] = q[2] || 0; f.c[o] = c[0]; f.c[o + 1] = c[1]; f.c[o + 2] = c[2]; f.tag[k] = tag; f.u[k] = u; f.r[k] = rnd(); k++; };
    for (const q of this.parts) {
      if (q.k === 'line') { const n = share.find(s => s.q === q).n; for (let i = 0; i < n; i++) { const u = q.closed ? i / n : (n > 1 ? i / (n - 1) : 0.5); const p = at(q.c, u); put(p, colOf(q.col, p[0], p[1], p[2], u), q.tag, u, q.b ? at(q.b, u) : null); } }
      else if (q.k === 'fill') { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of q.P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } let got = 0; for (let i = 1; got < q.n && i < 200000; i++) { const x = x0 + (x1 - x0) * fract(0.5 + i * 0.7548776662), y = y0 + (y1 - y0) * fract(0.5 + i * 0.5698402910); if (!pip(q.P, x, y)) continue; put([x, y, 0], colOf(q.col, x, y, 0, got / q.n), q.tag, got / q.n); got++; } }
      else if (q.k === 'dot') { for (let i = 0; i < q.n; i++) { const a = i * 2.39996, rr = q.r * Math.sqrt(i / Math.max(1, q.n)); const p = [q.p[0] + Math.cos(a) * rr, q.p[1] + Math.sin(a) * rr, q.p[2]]; put(p, colOf(q.col, p[0], p[1], p[2], i / q.n), q.tag, i / q.n); } }
      else for (let i = 0; i < q.n; i++) { const g = q.fn(i, q.n); put(g.p, g.c, q.tag, i / q.n, g.p2); }
    }
    while (k < N) { const j = Math.floor(rnd() * Math.max(1, k)); put([f.p[j * 3], f.p[j * 3 + 1], f.p[j * 3 + 2]], [0, 0, 0], 0, 0); }/* (spares: dark, tucked in among the others) */
    f.anim = (t, lt, P, C) => { P.set(f.p); C.set(f.c); };
    return f;
  }
}

// ---------------------------------------------------------------- palette
const WARM = [1, 0.88, 0.7], WHITE = [1, 0.97, 0.92], ICE = [0.62, 0.82, 1], RED = [1, 0.12, 0.16], PINK = [1, 0.42, 0.68], GOLD = [1, 0.72, 0.28], CYAN = [0.35, 0.9, 1];
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sc3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// ---------------------------------------------------------------- the Italian greyhound, in profile, facing right
// running (a double-suspension gallop: legs reach out, then gather under); units ≈ 1 = withers height
const RUN_BODY = [[2.02, 1.06], [1.86, 1.12], [1.72, 1.20], [1.62, 1.24], [1.53, 1.21], [1.42, 1.13], [1.30, 1.04], [1.14, 0.98], [0.90, 0.96], [0.62, 1.00], [0.40, 0.95], [0.26, 0.88], [0.20, 0.78], [0.22, 0.66], [0.32, 0.60], [0.44, 0.66], [0.56, 0.76], [0.68, 0.76], [0.82, 0.66], [0.96, 0.52], [1.10, 0.46], [1.22, 0.50], [1.30, 0.62], [1.36, 0.76], [1.44, 0.90], [1.56, 1.00], [1.68, 1.02], [1.86, 1.03]];
const RUN_LEGS = [/* [reaching out, gathered under] */
  [[[1.20, 0.56], [1.40, 0.36], [1.66, 0.22], [1.80, 0.20]], [[1.20, 0.56], [1.10, 0.34], [0.92, 0.16], [0.80, 0.12]]],
  [[[1.12, 0.54], [1.28, 0.30], [1.48, 0.12], [1.58, 0.10]], [[1.12, 0.54], [1.04, 0.30], [0.88, 0.10], [0.76, 0.06]]],
  [[[0.30, 0.64], [0.14, 0.42], [-0.08, 0.28], [-0.24, 0.26]], [[0.30, 0.64], [0.48, 0.42], [0.70, 0.24], [0.86, 0.20]]],
  [[[0.38, 0.60], [0.22, 0.36], [0.02, 0.18], [-0.12, 0.14]], [[0.38, 0.60], [0.58, 0.38], [0.82, 0.14], [0.96, 0.12]]],
];
const RUN_TAIL = [[[0.26, 0.88], [0.08, 0.80], [-0.12, 0.74], [-0.30, 0.76], [-0.44, 0.84]], [[0.26, 0.88], [0.10, 0.84], [-0.08, 0.84], [-0.26, 0.90], [-0.38, 1.00]]];
const RUN_EAR = [[1.54, 1.21], [1.46, 1.30], [1.36, 1.28], [1.42, 1.21]];
function runningDog(sh, col, fillN, fillK = 0.3) {
  sh.line(RUN_BODY, col, { closed: true });
  for (const [a, b] of RUN_LEGS) sh.line(a, col, { alt: b, tag: 1 });
  sh.line(RUN_TAIL[0], col, { alt: RUN_TAIL[1], tag: 1 });
  sh.line(RUN_EAR, col, { w: 1.2 });
  sh.line([[1.37, 1.09], [1.42, 1.00], [1.47, 0.93]], RED, { w: 1.6 });/* her collar */
  sh.dot([1.73, 1.15], CYAN, 4, 0.35);
  if (fillN) sh.fill(RUN_BODY, (x, y) => sc3(col, fillK * (0.7 + 0.3 * rnd())), fillN);
}
// sitting, facing right (front legs straight, haunch on the ground, the long tail out behind)
const SIT_BODY = [[1.02, 1.86], [0.88, 1.92], [0.76, 1.99], [0.66, 2.02], [0.57, 1.98], [0.50, 1.86], [0.44, 1.66], [0.40, 1.46], [0.36, 1.30], [0.28, 1.06], [0.18, 0.80], [0.10, 0.56], [0.04, 0.36], [0.04, 0.18], [0.10, 0.06], [0.20, 0.01], [0.34, 0.00], [0.50, 0.00], [0.60, 0.01], [0.60, 0.05], [0.50, 0.08], [0.44, 0.20], [0.46, 0.34], [0.50, 0.46], [0.56, 0.56], [0.61, 0.52], [0.63, 0.05], [0.64, 0.00], [0.78, 0.00], [0.78, 0.04], [0.70, 0.06], [0.69, 0.30], [0.70, 0.58], [0.76, 0.80], [0.78, 1.00], [0.76, 1.18], [0.72, 1.36], [0.74, 1.56], [0.82, 1.72], [0.92, 1.80]];
const SIT_TAIL = [[0.06, 0.22], [-0.08, 0.10], [-0.24, 0.06], [-0.38, 0.12], [-0.46, 0.24]];
const SIT_EAR = [[0.58, 1.98], [0.50, 2.08], [0.42, 2.05], [0.47, 1.96]];

// ---------------------------------------------------------------- the pictures
function hsl(h, s, l) { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; }

function fWave() {/* a rolling carpet of light, tilted toward the quays, colour sweeping through it */
  const sh = new Shape(); const CX = 40, CY = 30;
  sh.gen(CX * CY, i => { const a = i % CX, b = Math.floor(i / CX); return { p: [(a - (CX - 1) / 2) * 4.6, (b - (CY - 1) / 2) * 3.8, 0], c: WHITE }; });
  const f = sh.build();
  f.anim = (t, lt, P, C) => { for (let j = 0; j < N; j++) { const o = j * 3, u = f.p[o], d = f.p[o + 1]; const h = 9 * Math.sin(u * 0.045 - t * 0.8) + 6 * Math.sin(d * 0.07 + t * 0.55); P[o] = u; P[o + 1] = d * 0.42 + h; P[o + 2] = d * 0.85; const c = hsl(fract(0.55 + u * 0.0022 + d * 0.0015 - t * 0.035), 0.85, 0.6), k = 0.6 + 0.5 * clamp01((h + 15) / 30); C[o] = c[0] * k; C[o + 1] = c[1] * k; C[o + 2] = c[2] * k; } };
  return f;
}
function fRunner() {
  const sh = new Shape(72, -0.78 * 72, -0.73 * 72); runningDog(sh, WARM, 260); const f = sh.build();
  f.anim = (t, lt, P, C) => { const s = 0.5 + 0.5 * Math.sin(t * TAU / 2.8), bob = 2.4 * Math.sin(t * TAU / 1.4 + 1); for (let j = 0; j < N; j++) { const o = j * 3, m = f.tag[j] ? s : 0; P[o] = f.p[o] + (f.p2[o] - f.p[o]) * m; P[o + 1] = f.p[o + 1] + (f.p2[o + 1] - f.p[o + 1]) * m + bob; P[o + 2] = 0; } C.set(f.c); };
  return f;
}
const heartXY = a => [16 * Math.pow(Math.sin(a), 3), 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)];
function fHeart() {
  const sh = new Shape(); const S = 3.1, cy = -2.5 * S;
  sh.gen(760, i => { const a = TAU * fract(i * 0.6180339887), z = 2 * fract(i * 0.7548776662 + 0.1) - 1, k = Math.sqrt(1 - z * z); const [x, y] = heartXY(a); const Y = (y * S - cy) * (0.35 + 0.65 * k) + cy; return { p: [x * S * k, Y, z * 26], c: mix3(RED, PINK, clamp01((Y + 40) / 85)) }; });
  sh.line(Array.from({ length: 120 }, (_, i) => { const [x, y] = heartXY(i / 120 * TAU); return [x * S, y * S, 0]; }), [1, 0.62, 0.78], { closed: true, w: 1 });
  sh.gen(170, i => { const a = i / 170 * TAU; return { p: [a, 82 + 6 * Math.sin(i * 1.7), 0], c: WHITE }; }, 2);
  const f = sh.build();
  f.anim = (t, lt, P, C) => {
    const ph = fract(t / 1.15), beat = 1 + 0.075 * Math.exp(-Math.pow((ph - 0.08) / 0.05, 2)) + 0.05 * Math.exp(-Math.pow((ph - 0.3) / 0.06, 2)); const a = t * 0.3, ca = Math.cos(a), sa = Math.sin(a);
    for (let j = 0; j < N; j++) {
      const o = j * 3;
      if (f.tag[j] === 2) { const th = f.p[o] + t * 0.22, R = f.p[o + 1]; const x = R * Math.cos(th), z = R * Math.sin(th); P[o] = x; P[o + 1] = z * 0.28 + 6 * Math.sin(th * 3 + t); P[o + 2] = z * 0.95; const tw = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 3 + j * 1.3), 3); C[o] = f.c[o] * tw; C[o + 1] = f.c[o + 1] * tw; C[o + 2] = f.c[o + 2] * tw; continue; }
      const x = f.p[o] * beat, y = (f.p[o + 1] - cy) * beat + cy, z = f.p[o + 2] * beat; P[o] = x * ca + z * sa; P[o + 1] = y; P[o + 2] = -x * sa + z * ca;
      const lit = 0.55 + 0.45 * clamp01(0.5 + P[o + 2] / 40); C[o] = f.c[o] * lit; C[o + 1] = f.c[o + 1] * lit; C[o + 2] = f.c[o + 2] * lit;
    }
  };
  return f;
}
function tilt(P, o, rx, ry, rz) {/* rotate about X, then Y, then Z */
  let x = P[o], y = P[o + 1], z = P[o + 2], c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c]; c = Math.cos(ry); s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c]; c = Math.cos(rz); s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; P[o] = x; P[o + 1] = y; P[o + 2] = z;
}
function fSaturn() {
  const sh = new Shape(); const R = 34;
  sh.gen(470, (i, n) => { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; const band = 0.5 + 0.5 * Math.sin(y * 9.5 + Math.sin(y * 23) * 0.6); return { p: [Math.cos(a) * r * R, y * R, Math.sin(a) * r * R], c: mix3([1, 0.62, 0.3], [1, 0.9, 0.68], band) }; });
  const rings = [[48, 55, 230, [0.85, 0.72, 0.52]], [58, 71, 330, [1, 0.88, 0.66]], [74, 79, 120, [0.7, 0.62, 0.55]]];
  for (const [r0, r1, n, c] of rings) sh.gen(n, i => ({ p: [TAU * fract(i * 0.6180339887), r0 + (r1 - r0) * fract(i * 0.7548776662), (rnd() - 0.5) * 1.2], c }), 1);
  for (let m = 0; m < 3; m++) sh.gen(16, i => ({ p: [m * 2.1 + 0.6, 96 + m * 9, 0], p2: [Math.cos(i * 2.4) * 2.6 * Math.sqrt(i / 16), Math.sin(i * 2.4) * 2.6 * Math.sqrt(i / 16), 0], c: m === 1 ? ICE : [0.95, 0.9, 0.85] }), 2);
  const f = sh.build(); const RX = 0.38, RY = -0.4, RZ = 0.32;
  f.anim = (t, lt, P, C) => {
    for (let j = 0; j < N; j++) {
      const o = j * 3, tg = f.tag[j]; let k = 1;
      if (tg === 0) { const a = t * 0.08, x = f.p[o], z = f.p[o + 2]; P[o] = x * Math.cos(a) + z * Math.sin(a); P[o + 1] = f.p[o + 1]; P[o + 2] = -x * Math.sin(a) + z * Math.cos(a); }
      else if (tg === 1) { const r = f.p[o + 1], th = f.p[o] + t * 0.9 * Math.pow(48 / r, 1.5) * 0.12; P[o] = Math.cos(th) * r; P[o + 1] = f.p[o + 2]; P[o + 2] = Math.sin(th) * r; }
      else { const r = f.p[o + 1], th = f.p[o] + t * 0.05; P[o] = Math.cos(th) * r + f.p2[o]; P[o + 1] = f.p2[o + 1]; P[o + 2] = Math.sin(th) * r; }
      if (tg === 0) { tilt(P, o, RX, RY, RZ); const nz = P[o + 2] / R, nx = P[o] / R, ny = P[o + 1] / R; k = nz < -0.1 ? 0.08 : 0.25 + 0.95 * clamp01(-0.45 * nx + 0.5 * ny + 0.75 * nz); }
      else { tilt(P, o, RX, RY, RZ); if (P[o + 2] < 0 && Math.hypot(P[o], P[o + 1]) < R * 0.98) k = 0.04; }/* (the far side of the ring, behind the planet, goes dark) */
      C[o] = f.c[o] * k; C[o + 1] = f.c[o + 1] * k; C[o + 2] = f.c[o + 2] * k;
    }
  };
  return f;
}
function fGalaxy() {
  const sh = new Shape();
  sh.gen(250, i => { const r = 16 * Math.pow(rnd(), 1.6); return { p: [r + 0.5, TAU * rnd(), (rnd() - 0.5) * 9 * (1 - r / 18)], c: mix3([1, 0.95, 0.8], [1, 0.8, 0.5], r / 16) }; });
  sh.gen(860, (i, n) => { const arm = i % 2, s = fract(i * 0.6180339887), r = 12 + 76 * Math.pow(s, 0.85); const th = arm * Math.PI + Math.log(r / 12) / 0.32 + (rnd() - 0.5) * (0.5 + 10 / r) ; const k = r / 88; return { p: [r + (rnd() - 0.5) * 5, th, (rnd() - 0.5) * 3], c: mix3([0.85, 0.9, 1], [0.55, 0.45, 1], k) }; });
  sh.gen(90, i => { const arm = i % 2, r = 25 + 55 * rnd(); return { p: [r, arm * Math.PI + Math.log(r / 12) / 0.32 + (rnd() - 0.5) * 0.25, 0], c: PINK }; });
  const f = sh.build();
  f.anim = (t, lt, P, C) => {
    for (let j = 0; j < N; j++) { const o = j * 3, r = f.p[o], th = f.p[o + 1] + t * 0.3 * 18 / (r + 18); P[o] = Math.cos(th) * r; P[o + 1] = Math.sin(th) * r; P[o + 2] = f.p[o + 2]; tilt(P, o, -1.0, 0, 0.38); const tw = 0.8 + 0.2 * Math.sin(t * (1 + f.r[j] * 2) + j); C[o] = f.c[o] * tw; C[o + 1] = f.c[o + 1] * tw; C[o + 2] = f.c[o + 2] * tw; }
  };
  return f;
}
function fCanisMajor() {/* the Great Dog: Sirius, Mirzam, Adhara, Wezen, Aludra, Furud… joined up, on a field of twinkling stars */
  const S = { a: [101.29, -16.72, -1.46], b: [95.68, -17.96, 1.98], e: [104.66, -28.97, 1.5], d: [107.10, -26.39, 1.83], h: [111.02, -29.30, 2.45], z: [95.08, -30.06, 3.0], o2: [105.76, -23.83, 3.0], o1: [103.53, -24.18, 3.9], g: [105.94, -15.63, 4.1], th: [103.55, -12.04, 4.1], i: [104.03, -17.05, 4.4] };
  const K = 8.2, pos = k => { const [ra, de] = S[k]; return [-(ra - 103.2) * Math.cos(21 * Math.PI / 180) * K, (de + 21) * K + 8, 0]; };
  const sh = new Shape();
  const LINES = [['b', 'a'], ['a', 'i'], ['i', 'g'], ['g', 'th'], ['th', 'i'], ['a', 'o1'], ['o1', 'o2'], ['o2', 'd'], ['d', 'h'], ['d', 'e'], ['e', 'z']];
  LINES.forEach(([p, q], li) => sh.line([pos(p), pos(q)], [0.5, 0.65, 1], { tag: 10 + li }));
  for (const k in S) { const m = S[k][2], n = k === 'a' ? 26 : Math.round(16 - m * 3), c = k === 'a' ? [0.9, 0.95, 1] : m < 2.2 ? [0.85, 0.9, 1] : [1, 0.9, 0.8]; sh.dot(pos(k), c, n, k === 'a' ? 3.2 : 1.3 + (4.5 - m) * 0.4, { tag: 1 }); if (k === 'a') for (let s = 0; s < 4; s++) sh.gen(10, i => { const a = s * Math.PI / 2, rr = 4 + i * 2.1; const p0 = pos('a'); return { p: [p0[0] + Math.cos(a) * rr, p0[1] + Math.sin(a) * rr, 0], c: sc3([0.85, 0.92, 1], 1 - i / 11) }; }, 3); }
  sh.gen(300, i => ({ p: [(rnd() - 0.5) * 230, (rnd() - 0.5) * 165, (rnd() - 0.5) * 60], c: sc3(rnd() < 0.3 ? [1, 0.85, 0.7] : [0.8, 0.88, 1], 0.25 + 0.4 * rnd()) }), 2);
  const f = sh.build();
  f.anim = (t, lt, P, C) => {
    P.set(f.p);
    for (let j = 0; j < N; j++) {
      const o = j * 3, tg = f.tag[j]; let k = 1;
      if (tg >= 10) k = 0.55 * clamp01((lt - 3 - (tg - 10) * 0.55) / 0.9);/* the lines draw in, one after the other */
      else if (tg === 2) k = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.8 + f.r[j] * 2.5) + j * 7.1), 2);
      else if (tg === 3) k = 0.75 + 0.25 * Math.sin(t * 2 + f.u[j] * 6);
      else k = 0.85 + 0.15 * Math.sin(t * 5 + j);
      C[o] = f.c[o] * k; C[o + 1] = f.c[o + 1] * k; C[o + 2] = f.c[o + 2] * k;
    }
  };
  return f;
}
function fRocket() {
  const sh = new Shape();
  const BODY = [[0, 58], [6, 50], [10, 40], [12, 28], [12, -18], [7, -24], [9, -30], [-9, -30], [-7, -24], [-12, -18], [-12, 28], [-10, 40], [-6, 50]];
  sh.line(BODY, WHITE, { closed: true });
  sh.line([[12, -2], [25, -22], [25, -33], [12, -20]], RED, { w: 1.1 }); sh.line([[-12, -2], [-25, -22], [-25, -33], [-12, -20]], RED, { w: 1.1 });
  sh.line([[0, 0], [0, -26]], RED, { w: 0.8 });
  sh.line(Array.from({ length: 24 }, (_, i) => [Math.cos(i / 24 * TAU) * 6.5, 22 + Math.sin(i / 24 * TAU) * 6.5]), CYAN, { closed: true, w: 1.3 });
  sh.line([[-11.6, 34], [11.6, 34]], RED, { w: 1.2 });
  sh.fill(BODY, sc3([0.75, 0.8, 0.9], 0.3), 110);
  sh.gen(330, i => ({ p: [fract(i * 0.6180339887), (rnd() - 0.5), rnd()], c: WHITE }), 1);
  sh.gen(120, i => ({ p: [(rnd() - 0.5) * 230, (rnd() - 0.5) * 160, (rnd() - 0.5) * 50], c: sc3([0.85, 0.9, 1], 0.3 + 0.3 * rnd()) }), 2);
  const f = sh.build(); const TL = 0.3;
  f.anim = (t, lt, P, C) => {
    const bob = Math.sin(t * 0.7) * 2.5, sx = Math.sin(t * 9) * 0.25;
    for (let j = 0; j < N; j++) {
      const o = j * 3, tg = f.tag[j];
      if (tg === 2) { P[o] = f.p[o]; P[o + 1] = f.p[o + 1] - fract(t * 0.02 + f.r[j]) * 0; P[o + 2] = f.p[o + 2]; const k = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * (1 + f.r[j] * 3) + j), 3); C[o] = f.c[o] * k; C[o + 1] = f.c[o + 1] * k; C[o + 2] = f.c[o + 2] * k; continue; }
      let x, y, z, c;
      if (tg === 1) { const ff = fract(t * 0.42 + f.p[o]), sp = f.p[o + 1]; x = sp * (5 + 22 * ff) + Math.sin(t * 2.3 + f.p[o] * 40) * 2 * ff; y = -31 - ff * 62 * (0.8 + 0.4 * f.p[o + 2]); z = (f.p[o + 2] - 0.5) * (6 + 16 * ff); const k = Math.pow(1 - ff, 1.2) * (ff < 0.04 ? ff / 0.04 : 1) * 1.5; c = mix3(mix3([1, 0.95, 0.75], [1, 0.55, 0.12], clamp01(ff * 3)), [0.9, 0.15, 0.05], clamp01(ff * 2 - 0.6)); C[o] = c[0] * k; C[o + 1] = c[1] * k; C[o + 2] = c[2] * k; }
      else { x = f.p[o] + sx; y = f.p[o + 1]; z = f.p[o + 2]; C[o] = f.c[o]; C[o + 1] = f.c[o + 1]; C[o + 2] = f.c[o + 2]; }
      y += 8; const c0 = Math.cos(TL), s0 = Math.sin(TL); P[o] = x * c0 - y * s0 - 6; P[o + 1] = x * s0 + y * c0 + bob - 8; P[o + 2] = z;
    }
  };
  return f;
}
function crescent(R, ix, iy, IR) {
  const d0 = Math.atan2(iy, ix), out = [], inn = [];
  for (let i = 0; i < 300; i++) { const a = d0 + i / 300 * TAU, x = Math.cos(a) * R, y = Math.sin(a) * R; if (Math.hypot(x - ix, y - iy) > IR) out.push([x, y]); }
  for (let i = 0; i < 300; i++) { const a = d0 + Math.PI + (i / 300 - 0.5) * TAU, x = ix + Math.cos(a) * IR, y = iy + Math.sin(a) * IR; if (Math.hypot(x, y) < R) inn.push([x, y]); }
  const e = out[out.length - 1]; if (Math.hypot(inn[0][0] - e[0], inn[0][1] - e[1]) > Math.hypot(inn[inn.length - 1][0] - e[0], inn[inn.length - 1][1] - e[1])) inn.reverse();
  return out.concat(inn).filter((_, i) => i % 6 === 0);
}
function fMoonLeap() {
  const M = crescent(1, 0.48, 0.22, 0.86), sh = new Shape(58, -38, -8);
  sh.line(M, [1, 0.93, 0.7], { closed: true, w: 0.9 }); sh.fill(M, (x, y) => sc3([1, 0.88, 0.6], 0.35 + 0.2 * rnd()), 300);
  const dg = new Shape(40, 2, 18); runningDog(dg, WHITE, 110, 0.35); for (const q of dg.parts) { if (q.k === 'line') q.w *= 1.15; if (!q.tag) q.tag = 4; sh.parts.push(q); }/* (tag 4: the dog's body, which hops with her legs) */
  sh.gen(130, i => ({ p: [(rnd() - 0.5) * 240, (rnd() - 0.5) * 165, (rnd() - 0.5) * 40], c: sc3([0.85, 0.9, 1], 0.3 + 0.4 * rnd()) }), 2);
  const f = sh.build();
  f.anim = (t, lt, P, C) => {
    const s = 0.5 + 0.5 * Math.sin(t * TAU / 3.4), hop = 5 * Math.sin(t * 0.7);
    for (let j = 0; j < N; j++) { const o = j * 3, tg = f.tag[j]; const m = tg === 1 ? s * 0.6 : 0; P[o] = f.p[o] + (f.p2[o] - f.p[o]) * m; P[o + 1] = f.p[o + 1] + (f.p2[o + 1] - f.p[o + 1]) * m + (tg === 1 || tg === 4 ? hop : 0); P[o + 2] = f.p[o + 2]; const k = tg === 2 ? 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * (1 + f.r[j] * 3) + j), 3) : 1; C[o] = f.c[o] * k; C[o + 1] = f.c[o + 1] * k; C[o + 2] = f.c[o + 2] * k; }
  };
  return f;
}
function fSitter() {
  const sh = new Shape(54, -0.36 * 54, -1.04 * 54);
  sh.line(SIT_BODY, WARM, { closed: true }); sh.line(SIT_TAIL, WARM, { tag: 1 }); sh.line(SIT_EAR, WARM, { w: 1.2 });
  sh.line([[0.46, 1.75], [0.60, 1.63], [0.73, 1.52]], RED, { w: 1.6 }); sh.dot([0.80, 1.95], CYAN, 4, 0.3, { tag: 3 });
  sh.fill(SIT_BODY, () => sc3(WARM, 0.22 + 0.1 * rnd()), 200);
  const hp = Array.from({ length: 22 }, (_, i) => heartXY(i / 22 * TAU));
  for (let h = 0; h < 4; h++) sh.gen(22, i => ({ p: [h / 4, 0, 0], p2: [hp[i][0] * 0.42, hp[i][1] * 0.42, 0], c: h % 2 ? PINK : RED }), 2);
  const f = sh.build(); const bx = 0.06 * 54 - 0.36 * 54, by = 0.22 * 54 - 1.04 * 54;
  f.anim = (t, lt, P, C) => {
    const wag = 0.32 * Math.sin(t * 2.2), cw = Math.cos(wag), sw = Math.sin(wag), blink = fract(t / 4.3) < 0.04 ? 0.1 : 1;
    for (let j = 0; j < N; j++) {
      const o = j * 3, tg = f.tag[j]; let k = 1;
      if (tg === 1) { const x = f.p[o] - bx, y = f.p[o + 1] - by; P[o] = bx + x * cw - y * sw; P[o + 1] = by + x * sw + y * cw; P[o + 2] = 0; }
      else if (tg === 2) { const ff = fract(t * 0.09 + f.p[o]), sz = 0.55 + 0.6 * ff; P[o] = 46 + 9 * Math.sin(ff * 7 + f.p[o] * 9) + f.p2[o] * sz; P[o + 1] = 34 + ff * 52 + f.p2[o + 1] * sz; P[o + 2] = 0; k = Math.pow(Math.sin(Math.PI * ff), 0.8); }
      else { P[o] = f.p[o]; P[o + 1] = f.p[o + 1]; P[o + 2] = 0; if (tg === 3) k = blink; }
      C[o] = f.c[o] * k; C[o + 1] = f.c[o + 1] * k; C[o + 2] = f.c[o + 2] * k;
    }
  };
  return f;
}
function fMaple() {/* the flag's leaf */
  const D = [[-90, 2030], [45, -863], [-111, -98], [-859, 151], [116, -320], [-20, -73], [-941, -762], [212, -99], [34, -79], [-186, -572], [542, 115], [73, -38], [105, -247], [423, 454], [111, -57], [-204, -1052], [327, 189], [91, -27], [332, -652], [332, 652], [91, 27], [327, -189], [-204, 1052], [111, 57], [423, -454], [105, 247], [73, 38], [542, -115], [-186, 572], [34, 79], [212, 99], [-941, 762], [-20, 73], [116, 320], [-859, -151], [-111, 98], [45, 863]];
  let x = 0, y = 0; const L = []; D.forEach((d, i) => { if (i === 0) { x = d[0]; y = d[1]; } else { x += d[0]; y += d[1]; } L.push([x, -y]); });
  const sh = new Shape(0.036, 0, 2); sh.line(L, [1, 0.3, 0.26], { closed: true, w: 1.2 }); sh.fill(L, (x, y) => sc3([1, 0.06, 0.07], 0.62 + 0.2 * rnd()), 640);
  const f = sh.build();
  f.anim = (t, lt, P, C) => { const a = 0.24 * Math.sin(t * 0.33), ca = Math.cos(a), sa = Math.sin(a); for (let j = 0; j < N; j++) { const o = j * 3, x = f.p[o]; P[o] = x * ca; P[o + 1] = f.p[o + 1]; P[o + 2] = -x * sa; const k = 0.75 + 0.35 * Math.pow(0.5 + 0.5 * Math.sin(f.p[o + 1] * 0.06 + x * 0.02 - t * 1.4), 4); C[o] = f.c[o] * k; C[o + 1] = f.c[o + 1] * k; C[o + 2] = f.c[o + 2] * k; } };
  return f;
}
function fGlitter() {/* the finale: a glitter ball that breathes */
  const sh = new Shape();
  sh.gen(N, (i, n) => { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return { p: [Math.cos(a) * r, y, Math.sin(a) * r], c: rnd() < 0.5 ? [1, 0.8, 0.45] : WHITE }; });
  const f = sh.build();
  f.anim = (t, lt, P, C) => { const R = 64 + 7 * Math.sin(t * 0.8), a = t * 0.18, ca = Math.cos(a), sa = Math.sin(a); for (let j = 0; j < N; j++) { const o = j * 3, x = f.p[o] * R, z = f.p[o + 2] * R; P[o] = x * ca + z * sa; P[o + 1] = f.p[o + 1] * R; P[o + 2] = -x * sa + z * ca; const fl = Math.pow(Math.max(0, Math.sin(t * (1.6 + f.r[j] * 2.4) + f.r[j] * 60)), 24); const k = (P[o + 2] < 0 ? 0.25 : 0.55) + 1.4 * fl; C[o] = f.c[o] * k; C[o + 1] = f.c[o + 1] * k; C[o + 2] = f.c[o + 2] * k; } };
  return f;
}

// ---------------------------------------------------------------- matching: each drone flies to a near spot in the next picture
function hil(x, y) { const n = 1024; let d = 0; for (let s = n >> 1; s > 0; s >>= 1) { const rx = (x & s) > 0 ? 1 : 0, ry = (y & s) > 0 ? 1 : 0; d += s * s * ((3 * rx) ^ ry); if (ry === 0) { if (rx === 1) { x = n - 1 - x; y = n - 1 - y; } const t = x; x = y; y = t; } } return d; }
function match(A, B, perm) {/* A: where each drone is now; B: the new picture's spots → perm[drone] = spot */
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const Q of [A, B]) for (let i = 0; i < N; i++) { x0 = Math.min(x0, Q[i * 3]); x1 = Math.max(x1, Q[i * 3]); y0 = Math.min(y0, Q[i * 3 + 1]); y1 = Math.max(y1, Q[i * 3 + 1]); }
  const sx = 1023 / Math.max(1e-3, x1 - x0), sy = 1023 / Math.max(1e-3, y1 - y0), s = Math.min(sx, sy);
  const key = (Q, i) => hil(Math.round((Q[i * 3] - x0) * s), Math.round((Q[i * 3 + 1] - y0) * s));
  const ia = Array.from({ length: N }, (_, i) => i), ib = ia.slice(); const ka = ia.map(i => key(A, i)), kb = ib.map(i => key(B, i));
  ia.sort((a, b) => ka[a] - ka[b]); ib.sort((a, b) => kb[a] - kb[b]);
  const tgt = new Int32Array(N); for (let k = 0; k < N; k++) tgt[k] = ib[k];
  const d2 = (a, b) => { const dx = A[a * 3] - B[b * 3], dy = A[a * 3 + 1] - B[b * 3 + 1], dz = A[a * 3 + 2] - B[b * 3 + 2]; return dx * dx + dy * dy + dz * dz; };
  for (let it = 0; it < 60000; it++) { const k = Math.floor(rnd() * N), j = (k + 1 + Math.floor(rnd() * (it < 30000 ? 40 : 8))) % N; const a = ia[k], b = ia[j]; if (d2(a, tgt[j]) + d2(b, tgt[k]) < d2(a, tgt[k]) + d2(b, tgt[j])) { const t = tgt[k]; tgt[k] = tgt[j]; tgt[j] = t; } }
  for (let k = 0; k < N; k++) perm[ia[k]] = tgt[k];
}

// ---------------------------------------------------------------- the drones themselves: one Points, a glow drawn in the shader
const geo = new THREE.BufferGeometry();
const wpos = new Float32Array(N * 3), wcol = new Float32Array(N * 3);
geo.setAttribute('position', new THREE.BufferAttribute(wpos, 3).setUsage(THREE.DynamicDrawUsage));
geo.setAttribute('color', new THREE.BufferAttribute(wcol, 3).setUsage(THREE.DynamicDrawUsage));
const mat = new THREE.ShaderMaterial({
  uniforms: { uSize: { value: 4.0 }, uScale: { value: 500 }, uMin: { value: 3.2 } },
  vertexShader: `attribute vec3 color;uniform float uSize,uScale,uMin;varying vec3 vC;
    void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;float s=uSize*uScale/max(1.0,-mv.z);float px=clamp(s,uMin,64.0);
      vC=color*mix(1.0,clamp(s*s/(px*px),0.0,1.0),0.45);gl_PointSize=px;}`,
  fragmentShader: `varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.0-1.0;float d2=dot(q,q);if(d2>1.0)discard;
    float core=exp(-d2*22.0),halo=exp(-d2*4.0)*0.42;vec3 c=vC*(core*1.9+halo)+vec3(core*0.35)*dot(vC,vec3(0.33));gl_FragColor=vec4(c,1.0);}`,
  transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
});
const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; pts.visible = false; scene.add(pts);
const _v2 = new THREE.Vector2();
pts.onBeforeRender = (r, sc, cam) => { const rt = r.getRenderTarget(); const h = rt ? rt.height : r.getDrawingBufferSize(_v2).y; mat.uniforms.uScale.value = h * 0.5 * cam.projectionMatrix.elements[5]; };

// ---------------------------------------------------------------- where: over the water between Habitat 67, the cruise ship and Bota Bota
const BOTA = [434, 520], SHIP = [427, 297], OLDPORT = [350, -50];/* (the Grand Quai's ship berth; the middle of the Old Port promenade the pictures face) */
export const DRONES = { N, pts, c: null, yaw: 0, showT: 0, seek: null, on: true };
let C0 = null, baseYaw = 0;
function site() {
  const hb = (W.AUDIT && W.AUDIT.BLD || []).find(q => /Habitat '?67/.test(q.n || '') && q.p);
  const H = hb ? [hb.p.reduce((s, q) => s + q[0], 0) / hb.p.length, hb.p.reduce((s, q) => s + q[1], 0) / hb.p.length] : [1010, 525];
  const x = (H[0] * 0.38 + SHIP[0] * 0.34 + BOTA[0] * 0.28), z = (H[1] * 0.38 + SHIP[1] * 0.34 + BOTA[1] * 0.28);
  C0 = [x, (W.WATER_Y || -2) + 140, z]; DRONES.c = C0;
  baseYaw = Math.atan2(OLDPORT[0] - x, OLDPORT[1] - z); DRONES.yaw = baseYaw;
}

let F = null, PAD = null;
const perm = new Int32Array(N), from = new Float32Array(N * 3), fromC = new Float32Array(N * 3), T = new Float32Array(N * 3), TC = new Float32Array(N * 3);
const dl = new Float32Array(N), arc = new Float32Array(N), arcR = new Float32Array(N), ph = new Float32Array(N * 4);
let seg = -1;
function build() {
  seed = 987654;
  F = [fWave(), fRunner(), fHeart(), fSaturn(), fGalaxy(), fCanisMajor(), fRocket(), fMoonLeap(), fSitter(), fMaple(), fGlitter()];
  PAD = new Float32Array(N * 3);/* the launch barge on the water below: a 40 × 30 grid, 2.4 m apart */
  for (let i = 0; i < N; i++) { const a = i % 40, b = Math.floor(i / 40); PAD[i * 3] = (a - 19.5) * 2.4; PAD[i * 3 + 1] = -(C0[1] - (W.WATER_Y || -2)) + 2.2; PAD[i * 3 + 2] = (b - 14.5) * 2.4 - 20; }
  for (let i = 0; i < N; i++) { dl[i] = 0.25 * rnd(); arcR[i] = (rnd() - 0.5) * 2; for (let k = 0; k < 4; k++) ph[i * 4 + k] = rnd() * TAU; perm[i] = i; }
}
function enterSeg(k) {/* the move into picture k: start from where picture k-1 left every drone */
  const tb = k * SEG;
  if (k === 0) { from.set(PAD); fromC.fill(0.02); }
  else { const pf = F[(k - 1) % F.length]; pf.anim(tb, SEG, T, TC); for (let i = 0; i < N; i++) { const j = perm[i] * 3; from[i * 3] = T[j]; from[i * 3 + 1] = T[j + 1]; from[i * 3 + 2] = T[j + 2]; fromC[i * 3] = TC[j]; fromC[i * 3 + 1] = TC[j + 1]; fromC[i * 3 + 2] = TC[j + 2]; } }
  F[k % F.length].anim(tb, 0, T, TC); match(from, T, perm);
  for (let i = 0; i < N; i++) { const j = perm[i] * 3, d = Math.hypot(T[j] - from[i * 3], T[j + 1] - from[i * 3 + 1]); arc[i] = Math.sign(arcR[i] || 1) * Math.min(14, d * 0.18) * (0.4 + 0.6 * Math.abs(arcR[i])); }
}

let clock = 0;
export function updateDrones(dt) {
  if (!DRONES.on || VIBE.day || !Q.drones) {/* (low quality: no show, quality.js) */ pts.visible = false; seg = -1; DRONES.showT = 0; return; }/* (night only; the next night starts again from take-off) */
  if (!C0) { if (!W.AUDIT || !W.AUDIT.BLD) return; site(); }
  if (!F) build();
  clock += dt; DRONES.showT += dt;
  if (DRONES.seek !== null) { DRONES.showT = DRONES.seek; DRONES.seek = null; seg = -1; }
  const t = DRONES.showT, k = Math.floor(t / SEG);
  if (k !== seg) { for (let s = seg < 0 || k < seg ? 0 : seg + 1; s <= k; s++) enterSeg(s); seg = k; }
  const f = F[k % F.length], lt = t - k * SEG, mv = k === 0 ? LAUNCH : MOVE;
  f.anim(t, lt, T, TC);
  // face the quays, turning very slowly toward wherever Miko is watching from (never more than ~55° off)
  const want = Math.atan2(camera.position.x - C0[0], camera.position.z - C0[2]); let dy = Math.atan2(Math.sin(want - baseYaw), Math.cos(want - baseYaw)); dy = Math.max(-0.95, Math.min(0.95, dy));
  let cur = Math.atan2(Math.sin(DRONES.yaw - baseYaw), Math.cos(DRONES.yaw - baseYaw)); cur += (dy - cur) * Math.min(1, dt * 0.05); DRONES.yaw = baseYaw + cur;
  const fx = Math.sin(DRONES.yaw), fz = Math.cos(DRONES.yaw), rx = fz, rz = -fx;
  const p = lt / mv, moving = p < 1;
  for (let i = 0; i < N; i++) {
    const o = i * 3, j = perm[i] * 3; let x = T[j], y = T[j + 1], z = T[j + 2], r = TC[j], g = TC[j + 1], b = TC[j + 2];
    if (moving) { const kk = clamp01((p - dl[i]) / 0.75), e = kk * kk * kk * (kk * (kk * 6 - 15) + 10), sn = Math.sin(Math.PI * e);
      x = from[o] + (x - from[o]) * e; y = from[o + 1] + (y - from[o + 1]) * e + sn * 3 * Math.abs(arc[i]) * 0.3; z = from[o + 2] + (z - from[o + 2]) * e + arc[i] * sn;
      const dim = 1 - 0.3 * sn; r = (fromC[o] + (r - fromC[o]) * e) * dim; g = (fromC[o + 1] + (g - fromC[o + 1]) * e) * dim; b = (fromC[o + 2] + (b - fromC[o + 2]) * e) * dim; }
    const q = i * 4; x += 0.45 * Math.sin(clock * 0.53 + ph[q]) + 0.2 * Math.sin(clock * 1.7 + ph[q + 1]); y += 0.4 * Math.sin(clock * 0.61 + ph[q + 2]); z += 0.45 * Math.sin(clock * 0.47 + ph[q + 3]);/* (hovering: a drone never quite holds still) */
    const tw = 0.92 + 0.08 * Math.sin(clock * (1.1 + (ph[q] % 1.7)) + ph[q + 1]);
    wpos[o] = C0[0] + x * rx + z * fx; wpos[o + 1] = C0[1] + y; wpos[o + 2] = C0[2] + x * rz + z * fz;
    wcol[o] = r * tw; wcol[o + 1] = g * tw; wcol[o + 2] = b * tw;
  }
  geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; pts.visible = true;
}
