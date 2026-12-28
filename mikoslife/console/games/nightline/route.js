// NIGHTLINE: a route is a line down the middle of a road, cut into even steps: position, direction, width, curve, the racing line and how fast each metre can be taken.
// Circuits and city races both use it, so rivals, laps, gates, sectors and positions work the same everywhere. No rendering here.

const STEP = 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** corners [x, z, radius, width?] joined by straights, every corner a true arc, then eased so the steering never jumps */
export function fillet(V, closed = true, w0 = 12) {
  const n = V.length, seg = [];
  const at = (i) => V[(i + n) % n];
  for (let i = 0; i < n; i++) {
    const P = at(i); if (!closed && (i === 0 || i === n - 1)) { seg.push({ a: [P[0], P[1]], b: [P[0], P[1]], w: P[3] || w0 }); continue; }
    const A = at(i - 1), B = at(i + 1); let ux = A[0] - P[0], uz = A[1] - P[1], vx = B[0] - P[0], vz = B[1] - P[1]; const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz); ux /= lu; uz /= lu; vx /= lv; vz /= lv;
    const half = Math.acos(clamp(ux * vx + uz * vz, -1, 1)) / 2, r = P[2]; let t = r / Math.tan(half); const lim = Math.min(lu, lv) * 0.499; let rr = r; if (t > lim) { t = lim; rr = t * Math.tan(half); }
    const a = [P[0] + ux * t, P[1] + uz * t], b = [P[0] + vx * t, P[1] + vz * t]; let bx = ux + vx, bz = uz + vz; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl; const cd = rr / Math.sin(half), c = [P[0] + bx * cd, P[1] + bz * cd];
    seg.push({ a, b, c, r: rr, turn: Math.PI - 2 * half, w: P[3] || w0, tight: rr < r - 0.01 ? r - rr : 0 });
  }
  const pts = [], add = (x, z, w) => { const l = pts[pts.length - 1]; if (!l || Math.hypot(l[0] - x, l[1] - z) > 0.4) pts.push([x, z, w]); };
  for (let i = 0; i < n; i++) {
    const s = seg[i], e = seg[(i + 1) % n];
    if (s.c && s.turn > 0.01) { let a0 = Math.atan2(s.a[1] - s.c[1], s.a[0] - s.c[0]), a1 = Math.atan2(s.b[1] - s.c[1], s.b[0] - s.c[0]), d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); const k = Math.max(2, Math.ceil(Math.abs(d) * s.r / 2)); for (let j = 0; j <= k; j++) { const q = a0 + d * j / k; add(s.c[0] + Math.cos(q) * s.r, s.c[1] + Math.sin(q) * s.r, s.w); } } else add(s.a[0], s.a[1], s.w);
    if (!closed && i === n - 1) break; const L = Math.hypot(e.a[0] - s.b[0], e.a[1] - s.b[1]), m = Math.floor(L / 6); for (let j = 1; j < m; j++) { const t = j / m; add(s.b[0] + (e.a[0] - s.b[0]) * t, s.b[1] + (e.a[1] - s.b[1]) * t, s.w + (e.w - s.w) * t); }
  }
  return { pts, seg };
}

export class Route {
  /** pts: [x, z, width] down the middle. opts: closed, start (metres along to move the line to), ease (smoothing passes), limit(i): how far each side is drivable */
  constructor(pts, opts = {}) {
    this.closed = opts.closed !== false; const P = pts.map((p) => p.slice()); if (this.closed) { const a = P[0], b = P[P.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5) P.push(a.slice()); }
    const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L0 = D[D.length - 1], n = this.n = Math.round(L0 / STEP) + (this.closed ? 0 : 1), st = L0 / (this.closed ? n : n - 1); this.step = st;
    let x = new Float64Array(n), z = new Float64Array(n), w = new Float64Array(n); let k = 0; const off = opts.start || 0;
    for (let i = 0; i < n; i++) { let d = i * st + off; if (this.closed) d = ((d % L0) + L0) % L0; if (i === 0 || d < D[k]) k = 0; while (k < D.length - 2 && D[k + 1] < d) k++; const t = (d - D[k]) / Math.max(1e-6, D[k + 1] - D[k]); x[i] = P[k][0] + (P[k + 1][0] - P[k][0]) * t; z[i] = P[k][1] + (P[k + 1][1] - P[k][1]) * t; w[i] = P[k][2] + (P[k + 1][2] - P[k][2]) * t; }
    const id = this.id = this.closed ? (i) => ((i % n) + n) % n : (i) => clamp(i, 0, n - 1);
    for (let q = 0; q < (opts.ease ?? 6); q++) { const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n); for (let i = 0; i < n; i++) { const m = id(i - 1), p = id(i + 1); a[i] = x[i] * 0.5 + (x[m] + x[p]) * 0.25; b[i] = z[i] * 0.5 + (z[m] + z[p]) * 0.25; c[i] = w[i] * 0.5 + (w[m] + w[p]) * 0.25; } if (!this.closed) { a[0] = x[0]; b[0] = z[0]; a[n - 1] = x[n - 1]; b[n - 1] = z[n - 1]; } x = a; z = b; w = c; }
    this.x = x; this.z = z; this.w = w; this.tx = new Float64Array(n); this.tz = new Float64Array(n); this.s = new Float64Array(n); this.k = new Float64Array(n);
    let S = 0; for (let i = 0; i < n; i++) { const m = id(i - 1), p = id(i + 1), dx = x[p] - x[m], dz = z[p] - z[m], l = Math.hypot(dx, dz) || 1; this.tx[i] = dx / l; this.tz[i] = dz / l; this.s[i] = S; const nx = id(i + 1); S += nx === i ? 0 : Math.hypot(x[nx] - x[i], z[nx] - z[i]); }
    this.L = S; for (let i = 0; i < n; i++) { const m = id(i - 1), p = id(i + 1), cr = this.tx[m] * this.tz[p] - this.tz[m] * this.tx[p]; this.k[i] = Math.asin(clamp(cr, -1, 1)) / ((p === m ? 1 : 2) * st); }
    // positive curve: bends towards +n where n = (-tz, tx)
    this.y = new Float64Array(n); if (opts.height) for (let i = 0; i < n; i++) this.y[i] = opts.height(x[i], z[i]);
    this.margin = opts.margin ?? 1.6; if (opts.line !== false) this._line(); this.gates = [];
  }
  /** the racing line: slide each point across the road until the path bends as little as it can */
  _line() {
    const { n, id, x, z, tx, tz, w } = this, o = this.o = new Float64Array(n), lim = (i) => Math.max(0.2, w[i] / 2 - this.margin);
    const px = new Float64Array(n), pz = new Float64Array(n), set = (i) => { px[i] = x[i] - tz[i] * o[i]; pz[i] = z[i] + tx[i] * o[i]; }; for (let i = 0; i < n; i++) set(i);
    for (const [h, it] of [[16, 60], [8, 90], [4, 120], [2, 120], [1, 60]]) for (let q = 0; q < it; q++) for (let i = 0; i < n; i++) { if (!this.closed && (i < h || i >= n - h)) continue; const a = id(i - h), b = id(i + h), mx = (px[a] + px[b]) / 2 - px[i], mz = (pz[a] + pz[b]) / 2 - pz[i]; o[i] = clamp(o[i] + (-tz[i] * mx + tx[i] * mz) * 0.9, -lim(i), lim(i)); set(i); }
    this.lx = px; this.lz = pz; const lk = this.lk = new Float64Array(n);
    for (let i = 0; i < n; i++) { const h = 3, a = id(i - h), b = id(i + h), ax = px[i] - px[a], az = pz[i] - pz[a], bx = px[b] - px[i], bz = pz[b] - pz[i], cr = ax * bz - az * bx, d = Math.hypot(ax, az) * Math.hypot(bx, bz) * Math.hypot(px[b] - px[a], pz[b] - pz[a]); lk[i] = d > 1e-6 ? 2 * cr / d : 0; }
  }
  /** speed allowed at every step for a car with this grip, pull and brakes. Returned array is in m/s along the racing line */
  speeds(lat, brake, top, acc, gk = null) {
    const n = this.n, v = new Float32Array(n), st = this.step, id = this.id; for (let i = 0; i < n; i++) { let k = 0; for (let j = -1; j <= 1; j++) k = Math.max(k, Math.abs(this.lk[id(i + j)])); v[i] = Math.min(top, Math.sqrt(lat * (gk ? gk[i] : 1) / Math.max(1e-5, k))); const q = (this.y[id(i + 2)] - 2 * this.y[i] + this.y[id(i - 2)]) / (4 * st * st); if (q < -0.002) { let bend = 0; for (let j = 0; j * st < 110; j += 2) bend = Math.max(bend, Math.abs(this.k[id(i + j)])); v[i] = Math.min(v[i], Math.sqrt((bend > 0.02 ? 9 : 16) / -q)); } }
    const N = this.closed ? n * 2 : n; for (let q = N - 2; q >= 0; q--) { const i = id(q), j = id(q + 1); v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * brake * (gk ? gk[i] : 1) * st)); }
    if (acc) for (let q = 1; q < N; q++) { const i = id(q), j = id(q - 1); v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * acc * Math.max(0.05, 1 - (v[j] / top) ** 3) * st)); }
    return v;
  }
  /** where a point is on the route: nearest step near `hint` (or anywhere), metres along, metres to the +n side */
  find(px, pz, hint = -1, out = {}, span = 14) {
    let best = 1e18, bi = 0; const { n, x, z, id } = this;
    if (hint >= 0) for (let q = -span; q <= span; q++) { const i = id(hint + q), d = (x[i] - px) ** 2 + (z[i] - pz) ** 2; if (d < best) { best = d; bi = i; } } else for (let i = 0; i < n; i++) { const d = (x[i] - px) ** 2 + (z[i] - pz) ** 2; if (d < best) { best = d; bi = i; } }
    const dx = px - x[bi], dz = pz - z[bi], al = dx * this.tx[bi] + dz * this.tz[bi]; out.i = bi; out.s = this.s[bi] + al; out.d = -dx * this.tz[bi] + dz * this.tx[bi]; out.far = Math.sqrt(best); if (this.closed) out.s = ((out.s % this.L) + this.L) % this.L; return out;
  }
  at(s, d = 0) { if (this.closed) s = ((s % this.L) + this.L) % this.L; else s = clamp(s, 0, this.L); const f = s / this.L * (this.closed ? this.n : this.n - 1), i = Math.floor(f) % this.n, t = f - Math.floor(f), j = this.id(i + 1), tx = this.tx[i] + (this.tx[j] - this.tx[i]) * t, tz = this.tz[i] + (this.tz[j] - this.tz[i]) * t; return { x: this.x[i] + (this.x[j] - this.x[i]) * t - tz * d, z: this.z[i] + (this.z[j] - this.z[i]) * t + tx * d, tx, tz, yaw: Math.atan2(tx, tz), i, w: this.w[i], y: this.y[i] }; }
  /** a simple outline for menus and the map: points in a box of the given size */
  outline(size = 100, pad = 6) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < this.n; i++) { a = Math.min(a, this.x[i]); b = Math.max(b, this.x[i]); c = Math.min(c, this.z[i]); d = Math.max(d, this.z[i]); } const k = (size - pad * 2) / Math.max(b - a, d - c), ox = pad + (size - pad * 2 - (b - a) * k) / 2, oz = pad + (size - pad * 2 - (d - c) * k) / 2, o = []; for (let i = 0; i < this.n; i += 2) o.push([+(ox + (b - this.x[i]) * k).toFixed(1), +(oz + (d - this.z[i]) * k).toFixed(1)]); return o; }
}
