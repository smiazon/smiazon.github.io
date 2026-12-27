// MARROW SPRING: paper cutting. Collects flat faces with an ink recipe each and bakes them into a few meshes, as they are or wrapped round the tower.
// An ink recipe is [bright lit, bright shade, dark lit, dark shade], 0 = bare paper, 1 = solid.
import * as THREE from 'three';
import { wrap } from './bend.js';

const h1 = (a, b, c) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
export class Cut {
  constructor(size = 12, round = false) { this.size = size; this.round = round; this.bins = new Map(); this.kind = 0; this.sway = 0; this.swayBase = 0; this.swayUp = 1; this.wob = 0.05; this.M = null; this.big = false; }
  bin(h) { const k = this.big ? 'big' + Math.floor(h / 40) : Math.floor(h / this.size); let b = this.bins.get(k); if (!b) this.bins.set(k, (b = { p: [], n: [], i: [], k: [] })); return b; }
  // one triangle, points as [x, h, d] in metres
  tri(a, b, c, ink, lift = null) {
    if (this.M) { a = this.M(a); b = this.M(b); c = this.M(c); }
    const w = this.wob, j = (p) => (w ? [p[0] + (h1(p[0], p[1], p[2]) - 0.5) * w, p[1] + (h1(p[1], p[2], p[0]) - 0.5) * w * (lift ? 0 : 1), p[2]] : p); a = j(a); b = j(b); c = j(c);
    const o = this.bin((a[1] + b[1] + c[1]) / 3), P = [a, b, c].map((p) => { if (!this.round) return p; const q = wrap(p[0], p[1], p[2], {}); return [q.x, q.y, q.z]; });
    const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    for (let i = 0; i < 3; i++) { const p = P[i], sw = this.sway ? this.sway * Math.max(0, ([a, b, c][i][1] - this.swayBase) * this.swayUp) : 0; o.p.push(p[0], p[1], p[2]); o.n.push(nx, ny, nz); o.i.push(ink[0], ink[1], ink[2], ink[3]); o.k.push(this.kind, sw); }
  }
  quad(a, b, c, d, ink, lift) { this.tri(a, b, c, ink, lift); this.tri(a, c, d, ink, lift); }
  // a box: x0..x1, h0..h1, d0..d1, long ones cut into pieces so they can bend. top can have its own ink
  box(x0, x1, y0, y1, d0, d1, ink, top = ink, back = false) {
    const n = Math.max(1, Math.ceil((x1 - x0) / 1.4)), m = Math.max(1, Math.ceil((y1 - y0) / 3));
    for (let i = 0; i < n; i++) {
      const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n;
      for (let j = 0; j < m; j++) { const e = y0 + (y1 - y0) * j / m, f = y0 + (y1 - y0) * (j + 1) / m; this.quad([a, e, d1], [b, e, d1], [b, f, d1], [a, f, d1], ink); if (back) this.quad([b, e, d0], [a, e, d0], [a, f, d0], [b, f, d0], ink); if (!i) this.quad([x0, e, d0], [x0, e, d1], [x0, f, d1], [x0, f, d0], ink); if (i === n - 1) this.quad([x1, e, d1], [x1, e, d0], [x1, f, d0], [x1, f, d1], ink); }
      this.quad([a, y1, d1], [b, y1, d1], [b, y1, d0], [a, y1, d0], top); this.quad([a, y0, d0], [b, y0, d0], [b, y0, d1], [a, y0, d1], ink);
    }
  }
  // a cut-out shape with thickness. pts [[x, h]...] any order
  slab(pts, d0, d1, ink, side = ink, bevel = 0) {
    pts = pts.slice(); let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar < 0) pts.reverse();
    const V = pts.map((p) => new THREE.Vector2(p[0], p[1])), F = THREE.ShapeUtils.triangulateShape(V, []);
    let cx = 0, cy = 0; for (const p of pts) { cx += p[0] / pts.length; cy += p[1] / pts.length; }
    const f = bevel ? pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; return [p[0] + nx / l * bevel, p[1] + ny / l * bevel]; }) : pts;
    const S = typeof side === 'function' ? side : () => side;
    for (const t of F) this.tri([f[t[0]][0], f[t[0]][1], d1], [f[t[1]][0], f[t[1]][1], d1], [f[t[2]][0], f[t[2]][1], d1], ink);
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], fa = f[i], fb = f[(i + 1) % pts.length], n = [b[1] - a[1], -(b[0] - a[0])], k = S(n[0], n[1], i); const e = bevel ? d1 - bevel * 1.2 : d1; if (bevel) this.quad([fa[0], fa[1], d1], [a[0], a[1], e], [b[0], b[1], e], [fb[0], fb[1], d1], S(n[0], n[1], i, true)); this.quad([a[0], a[1], e], [a[0], a[1], d0], [b[0], b[1], d0], [b[0], b[1], e], k); }
  }
  // a tube along points [x, h, d, r]
  tube(pts, sides, ink, cap = true) {
    const R = []; for (let i = 0; i < pts.length; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; t = t.map((v) => v / l);
      let u = Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]; const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], m = Math.hypot(...v) || 1; const V = v.map((q) => q / m); u = [V[1] * t[2] - V[2] * t[1], V[2] * t[0] - V[0] * t[2], V[0] * t[1] - V[1] * t[0]];
      const ring = []; for (let k = 0; k < sides; k++) { const g = k / sides * Math.PI * 2, c = Math.cos(g) * p[3], s = Math.sin(g) * p[3]; ring.push([p[0] + V[0] * c + u[0] * s, p[1] + V[1] * c + u[1] * s, p[2] + V[2] * c + u[2] * s]); } R.push(ring);
    }
    for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < sides; k++) { const q = (k + 1) % sides; this.quad(R[i][q], R[i][k], R[i + 1][k], R[i + 1][q], ink); }
    if (cap) for (const [r, f] of [[R[0], 0], [R[R.length - 1], 1]]) for (let k = 1; k + 1 < sides; k++) f ? this.tri(r[0], r[k + 1], r[k], ink) : this.tri(r[0], r[k], r[k + 1], ink);
  }
  // a lumpy ball, squashed as you like
  ball(x, h, d, rx, ry, rz, ink, seg = 8, rings = 6, from = 0, to = 1) {
    const P = (i, k) => { const t = Math.PI * (from + (to - from) * i / rings), g = k / seg * Math.PI * 2; return [x + Math.sin(t) * Math.cos(g) * rx, h + Math.cos(t) * ry, d + Math.sin(t) * Math.sin(g) * rz]; };
    for (let i = 0; i < rings; i++) for (let k = 0; k < seg; k++) this.quad(P(i, k + 1), P(i, k), P(i + 1, k), P(i + 1, k + 1), typeof ink === 'function' ? ink(i, k) : ink);
  }
  disc(x, h, d, rx, ry, ink, n = 14, rot = 0) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, c = Math.cos(rot), s = Math.sin(rot), p = (t) => [x + Math.cos(t) * rx * c - Math.sin(t) * ry * s, h + Math.cos(t) * rx * s + Math.sin(t) * ry * c, d]; this.tri([x, h, d], p(a), p(b), ink); } }
  // things that move in the air: how much, and from where up (or down)
  swing(amount, base, fn, up = 1) { const o = [this.sway, this.swayBase, this.swayUp]; this.sway = amount; this.swayBase = base; this.swayUp = up; fn(); [this.sway, this.swayBase, this.swayUp] = o; }
  geometry(b) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('ink', new THREE.Float32BufferAttribute(b.i, 4)); g.setAttribute('kind', new THREE.Float32BufferAttribute(b.k, 2)); g.computeBoundingSphere(); return g; }
  meshes(mat) { const out = []; for (const b of this.bins.values()) { const m = new THREE.Mesh(this.geometry(b), mat); m.geometry.boundingSphere.radius += 1; m.matrixAutoUpdate = false; out.push(m); } this.bins.clear(); return out; }
  one(mat) { const b = { p: [], n: [], i: [], k: [] }; for (const q of this.bins.values()) for (const k in b) for (const v of q[k]) b[k].push(v); const m = new THREE.Mesh(this.geometry(b), mat); m.matrixAutoUpdate = false; this.bins.clear(); return m; }
}
