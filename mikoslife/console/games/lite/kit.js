// The kit: round, simple shapes with a colour in every corner, gathered into one mesh for each piece of the port. y is the bottom of a box, a post or a cone,
// the middle of a ball or a ring. aux = pattern (stone, brick, wood…), shine, light at night: look.js draws them.
import * as THREE from 'three';
const cache = new Map(), memo = (k, f) => { let g = cache.get(k); if (!g) cache.set(k, (g = f())); return g; };
const C = new Map(); export const rgb = (h) => { if (typeof h !== 'string') return h; let c = C.get(h); if (!c) { const q = new THREE.Color(h); C.set(h, (c = [q.r, q.g, q.b])); } return c; };
/** A box with soft edges: three points on every corner. */
function softBox(w, h, d, r, n = 2) {
  const g = new THREE.BufferGeometry(), P = [], N = [], I = [], H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H); const st = []; for (const s of [-1, 1]) for (let i = 0; i <= n; i++) st.push([s, s < 0 ? 1 - i / n : i / n]);
  for (const [a, b, c, s] of [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]]) {
    const o = P.length / 3, m = st.length; for (const [sj, tj] of st) for (const [si, ti] of st) { const v = [0, 0, 0], q = [0, 0, 0]; v[a] = si * Math.tan(ti * 0.7854); v[b] = sj * Math.tan(tj * 0.7854); v[c] = s; const l = Math.hypot(...v); for (let k = 0; k < 3; k++) { v[k] /= l; q[k] = v[k] * r; } q[a] += si * (H[a] - r); q[b] += sj * (H[b] - r); q[c] += s * (H[c] - r); P.push(...q); N.push(...v); }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const k = o + j * m + i; if (s > 0) I.push(k, k + 1, k + m, k + 1, k + m + 1, k + m); else I.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
/** Rings of points along a line: [x, y, z, rx, ry] each, the ring standing across the way it goes. Bodies, necks, legs. */
export function loft(S, seg = 12, up = false) {
  const P = [], I = []; for (const [x, y, z, a, b] of S) for (let i = 0; i < seg; i++) { const t = (i / seg) * Math.PI * 2, u = Math.cos(t) * a, v = Math.sin(t) * (b ?? a); if (up) P.push(x + u, y, z + v); else P.push(x + u, y + v, z); }
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg), c = a + seg, d = b + seg; if (up) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
  for (const e of [0, S.length - 1]) { const o = P.length / 3; P.push(S[e][0], S[e][1], S[e][2]); for (let i = 0; i < seg; i++) { const a = e * seg + i, b = e * seg + ((i + 1) % seg); if ((e === 0) !== up) I.push(o, b, a); else I.push(o, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), S = new THREE.Vector3();
export class Kit {
  constructor() { this.P = []; this.N = []; this.K = []; this.A = []; this.I = []; this.m = new THREE.Matrix4(); this.st = []; }
  push(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { this.st.push(this.m.clone()); this.m.multiply(M.compose(V.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), S.set(s, s, s))); return this; }
  pop() { this.m = this.st.pop(); return this; }
  put(g, col, x, y, z, o = {}) {
    const c = rgb(col), A = [o.pat || 0, o.sh || 0, o.glow || 0], p = g.attributes.position.array, n = g.attributes.normal.array, b = this.P.length / 3; M.compose(V.set(x, y, z), Q.setFromEuler(EU.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)); if (o.dy) M.multiply(M2.makeTranslation(0, o.dy, 0)); M.premultiply(this.m); N3.getNormalMatrix(M);
    const c2 = o.top ? rgb(o.top) : null; let lo = 1e9, hi = -1e9; if (c2) for (let i = 1; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
    for (let i = 0; i < p.length; i += 3) { const t = c2 ? (p[i + 1] - lo) / (hi - lo) : 0; V.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M); this.P.push(V.x, V.y, V.z); V.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(N3).normalize(); this.N.push(V.x, V.y, V.z); if (c2) this.K.push(c[0] + (c2[0] - c[0]) * t, c[1] + (c2[1] - c[1]) * t, c[2] + (c2[2] - c[2]) * t); else this.K.push(c[0], c[1], c[2]); this.A.push(A[0], A[1], A[2]); }
    if (g.index) for (const i of g.index.array) this.I.push(b + i); else for (let i = 0; i < p.length / 3; i++) this.I.push(b + i); return this; }
  box(col, x, y, z, w, h, d, o = {}) { const r = o.r ?? 0.08, g = memo(`b${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)},${r},${o.n || 2}`, () => (r > 0 ? softBox(w, h, d, r, o.n || 2) : new THREE.BoxGeometry(w, h, d))); return this.put(g, col, x, y, z, { ...o, dy: h / 2 }); }
  ball(col, x, y, z, a, b = a, c = a, o = {}) { const n = o.seg || 14; return this.put(memo(`s${n}`, () => new THREE.SphereGeometry(1, n, Math.round(n * 0.7))), col, x, y, z, { ...o, sx: a, sy: b, sz: c }); }
  dome(col, x, y, z, r, h = r, o = {}) { const n = o.seg || 24; return this.put(memo(`d${n}`, () => new THREE.SphereGeometry(1, n, 8, 0, 6.2832, 0, 1.5708)), col, x, y, z, { ...o, sx: r, sy: h, sz: o.rz2 || r }); }
  cyl(col, x, y, z, r0, r1, h, o = {}) { const n = o.seg || 16; return this.put(memo(`c${r0.toFixed(3)},${r1.toFixed(3)},${h.toFixed(2)},${n},${o.bev ?? 0.06}`, () => { const v = Math.min(o.bev ?? 0.06, h / 2, r0 || 9, r1 || 9), L = (a, b) => new THREE.Vector2(a, b), q = v * 0.3; return new THREE.LatheGeometry(r0 > 0 && r1 > 0 && v > 0 ? [L(0, 0), L(r0 - v, 0), L(r0 - v, 0), L(r0 - q, q), L(r0, v), L(r0, v), L(r1, h - v), L(r1, h - v), L(r1 - q, h - q), L(r1 - v, h), L(r1 - v, h), L(0, h)] : [L(0, 0), L(r0, 0), L(r0, 0), L(r1, h), L(r1, h), L(0, h)], n); }), col, x, y, z, o); }
  cone(col, x, y, z, r, h, o = {}) { const n = o.seg || 18; return this.put(memo(`k${n}`, () => new THREE.ConeGeometry(1, 1, n, 1).translate(0, 0.5, 0)), col, x, y, z, { ...o, sx: r, sy: h, sz: r }); }
  ring(col, x, y, z, r, t, o = {}) { const n = o.seg || 24, a = o.arc || 6.2832; return this.put(memo(`t${r.toFixed(3)},${t.toFixed(3)},${n},${a}`, () => new THREE.TorusGeometry(r, t, o.ts || 8, n, a)), col, x, y, z, o); }
  lathe(col, x, y, z, pts, o = {}) { return this.put(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), o.seg || 24), col, x, y, z, o); }
  loft(col, x, y, z, S2, o = {}) { return this.put(loft(S2, o.seg || 12, o.up), col, x, y, z, o); }
  /** A bar from one point to another. */
  bar(col, a, b, r, o = {}) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); const ry = Math.atan2(d.x, d.z), rx = Math.acos(Math.max(-1, Math.min(1, d.y / l))); if (o.sq) return this.box(col, a[0], a[1], a[2], r * 2, l, r * 2, { r: 0, ...o, ry, rx }); return this.cyl(col, a[0], a[1], a[2], r, r, l, { seg: 8, bev: 0, ...o, ry, rx }); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.K, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(this.A, 3)); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
  mesh(mat, still = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = true; if (still) m.matrixAutoUpdate = false; this.P = this.N = this.K = this.A = this.I = null; return m; }
}
/** A flat outline made thick, with a soft edge: paws, bones, stars of our own. */
export function cookie(shapes, depth, bevel) { const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -depth / 2); g.deleteAttribute('uv'); return g; }
