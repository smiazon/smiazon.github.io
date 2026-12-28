// The chutes: a line through the air made of pieces (length, turn, slope, width), the frame at any point of it, the shape of its cross section
// (floor, round corner, wall, rim, tube), how far a point is from that surface, and the meshes. In a frame x is to the LEFT, y up off the floor, s metres along.
import * as THREE from 'three';
export const DS = 2, RIM = 1.5; const D2R = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
export const frame = () => ({ P: new THREE.Vector3(), T: new THREE.Vector3(), U: new THREE.Vector3(), X: new THREE.Vector3(), w: 14, r: 8, H: 9, gap: 0, tube: 0, k: 0 });
export class Track {
  constructor(segs) {
    const n = segs.reduce((a, g) => a + Math.max(2, Math.round(g.len / DS)), 1); this.n = n; const F = k => new Float32Array(n * k);
    this.p = F(3); this.t = F(3); this.u = F(3); this.xv = F(3); this.w = F(1); this.r = F(1); this.H = F(1); this.k = F(1); this.gap = new Uint8Array(n); this.tube = new Uint8Array(n); this.pit = F(1);
    let P = new THREE.Vector3(), h = 0, pit = 0, w = 14, r = 8, H = 9, i = 0; const T = new THREE.Vector3(), U = new THREE.Vector3(), X = new THREE.Vector3(); this.segs = [];
    const put = (b, k, g, q) => { T.set(Math.sin(h) * Math.cos(pit), Math.sin(pit), Math.cos(h) * Math.cos(pit)); U.set(-Math.sin(h) * Math.sin(pit), Math.cos(pit), -Math.cos(h) * Math.sin(pit)); X.crossVectors(U, T);
      const c = Math.cos(b), d = Math.sin(b), u2 = U.clone().multiplyScalar(c).addScaledVector(X, d), x2 = X.clone().multiplyScalar(c).addScaledVector(U, -d);
      P.toArray(this.p, i * 3); T.toArray(this.t, i * 3); u2.toArray(this.u, i * 3); x2.toArray(this.xv, i * 3); this.w[i] = q[0]; this.r[i] = q[1]; this.H[i] = q[2]; this.k[i] = k; this.gap[i] = g.gap ? 1 : 0; this.tube[i] = g.tube ? 1 : 0; this.pit[i] = pit; i++; };
    put(0, 0, segs[0], [segs[0].w ?? w, segs[0].r ?? r, segs[0].H ?? H]);
    for (const g of segs) { const m = Math.max(2, Math.round(g.len / DS)), L = m * DS, p0 = pit, p1 = g.loop ? pit + Math.PI * 2 : (g.pitch ?? pit / D2R) * D2R, w1 = g.w ?? w, r1 = Math.min(g.r ?? r, w1), H1 = g.H ?? H, yaw = (g.yaw || 0) * D2R, s0 = (i - 1) * DS; this.segs.push({ ...g, s0, s1: s0 + L });
      for (let j = 1; j <= m; j++) { const t = (j - 0.5) / m, k = yaw / L * 2 * Math.sin(Math.PI * t) ** 2; h += k * DS; pit = g.loop ? p0 + Math.PI * 2 * (j / m) : lerp(p0, p1, sm(Math.min(1, j / m / 0.8)));
        P.x += Math.sin(h) * Math.cos(pit) * DS; P.y += Math.sin(pit) * DS; P.z += Math.cos(h) * Math.cos(pit) * DS; const e = sm(Math.min(1, j * DS / 30)), b = Math.max(-0.85, Math.min(0.85, k * (g.bank ?? 62))); put(b, k, g, [lerp(w, w1, e), lerp(r, r1, e), lerp(H, H1, e)]); }
      if (g.loop) pit = p0; w = w1; r = r1; H = H1; }
    this.len = (n - 1) * DS; this.finish = this.len - 70; this.obs = []; this.marbles = []; this.gold = []; this.birds = []; this.rings = []; this.lo = 1e9; for (let q = 0; q < n; q++) this.lo = Math.min(this.lo, this.p[q * 3 + 1]);
  }
  at(s, f) { const q = Math.max(0, Math.min(this.n - 1.001, s / DS)), i = q | 0, t = q - i, a = i * 3, v = (A, V) => V.set(A[a] + (A[a + 3] - A[a]) * t, A[a + 1] + (A[a + 4] - A[a + 1]) * t, A[a + 2] + (A[a + 5] - A[a + 2]) * t);
    v(this.p, f.P); v(this.t, f.T).normalize(); v(this.u, f.U); f.U.addScaledVector(f.T, -f.U.dot(f.T)).normalize(); f.X.crossVectors(f.U, f.T); f.w = lerp(this.w[i], this.w[i + 1], t); f.r = lerp(this.r[i], this.r[i + 1], t); f.H = lerp(this.H[i], this.H[i + 1], t); f.k = this.k[i]; f.gap = this.gap[i] | this.gap[i + 1]; f.tube = this.tube[i] & this.tube[i + 1]; return f; }
  /** where along the line a point is, starting from a guess */
  near(p, s, f) { for (let i = 0; i < 4; i++) { this.at(s, f); const d = (p.x - f.P.x) * f.T.x + (p.y - f.P.y) * f.T.y + (p.z - f.P.z) * f.T.z; s = Math.max(0, Math.min(this.len, s + d * 0.9)); if (Math.abs(d) < 0.02) break; } this.at(s, f); return s; }
  /** a wide look, for somebody who flew off and may come down farther on */
  search(p, s, back = 60, fwd = 420) { let b = s, bd = 1e12; const i0 = Math.max(0, ((s - back) / DS) | 0), i1 = Math.min(this.n - 1, ((s + fwd) / DS) | 0); for (let i = i0; i <= i1; i += 2) { const a = i * 3, d = (p.x - this.p[a]) ** 2 + (p.y - this.p[a + 1]) ** 2 + (p.z - this.p[a + 2]) ** 2; if (d < bd) { bd = d; b = i * DS; } } return b; }
  local(s, x, y, out, f) { this.at(s, f); return out.copy(f.P).addScaledVector(f.X, x).addScaledVector(f.U, y); }
}
/** distance to the solid in a cross section, and which way is out of it: o.d, o.nx, o.ny, o.on (0 nothing here, 1 floor or wall, 2 rim) */
export function skin(f, x, y, o) {
  const a = Math.abs(x), g = x < 0 ? -1 : 1, w = f.w, r = f.r; o.on = 0; o.d = 1e3; o.nx = 0; o.ny = 1; if (f.gap) return o; if (y < -5) return o;
  if (f.tube && y > r) { const cy = r, l = Math.hypot(x, y - cy) || 1e-5; o.d = w - l; o.nx = -x / l; o.ny = -(y - cy) / l; o.on = 1; return o; }
  if (a < w + 0.35 || (a < w + RIM * 0.5 && y < f.H - 1)) { const cx = w - r; if (y < f.H || a < cx) {
    if (a > cx && y < r) { const dx = a - cx, dy = r - y, l = Math.hypot(dx, dy) || 1e-5; o.d = r - l; o.nx = -g * dx / l; o.ny = dy / l; } else if (y < w - a || a <= cx) { o.d = y; o.nx = 0; o.ny = 1; } else { o.d = w - a; o.nx = -g; o.ny = 0; } o.on = 1; if (y < f.H) return o; } }
  if (!f.tube) { const dx = a - (w + RIM / 2), dy = y - f.H, l = Math.hypot(dx, dy) || 1e-5, d = l - RIM / 2; if (d < o.d && (y > f.H - 0.2)) { o.d = d; o.nx = g * dx / l; o.ny = dy / l; o.on = 2; } else if (a > w + RIM / 2 && y > -2 && y <= f.H) { o.d = a - w - RIM; o.nx = g; o.ny = 0; o.on = 3; } }
  return o; }
const NA = 7, NR = 6;
function section(w, r, H, tube) { const L = [], q = (x, y, nx, ny, part) => L.push([x, y, nx, ny, part]); const cx = w - r; q(0, 0, 0, 1, 0); q(cx * 0.5, 0, 0, 1, 0);
  for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI / 2; q(cx + Math.sin(a) * r, r - Math.cos(a) * r, -Math.sin(a), Math.cos(a), 0); } q(w, Math.max(r, tube ? r : H), -1, 0, 0);
  const h = Math.max(r, tube ? r : H); for (let i = 0; i <= NR; i++) { const a = Math.PI - i / NR * Math.PI; q(w + RIM / 2 + Math.cos(a) * RIM / 2, h + Math.sin(a) * RIM / 2, Math.cos(a), Math.sin(a), 1); }
  q(w + RIM, h - 0.4, 1, 0, 2); q(w + RIM, r * 0.7, 1, 0, 2); q(cx + r * 0.72 + RIM * 0.8, r * 0.28 - RIM * 0.7, 0.7, -0.7, 2); q(cx, -RIM, 0, -1, 2); q(0, -RIM, 0, -1, 2); return L; }
/** the meshes: chunks of 160 m, so what is behind you is not drawn */
export function trackMeshes(tr, mat, glass) { const G = new THREE.Group(), V = new THREE.Vector3(), N = new THREE.Vector3(), f = frame(), CH = 80, ST = 2;
  for (let c = 0; c < tr.n - 1; c += CH) { const pos = [], nor = [], uv = [], ix = [], ring = []; let prev = -1, pk = 0;
    for (let i = c; i <= Math.min(tr.n - 1, c + CH); i += ST) { tr.at(i * DS, f); const S = section(f.w, f.r, f.H, f.tube), A = S.length, base = pos.length / 3; const solid = !tr.gap[Math.min(tr.n - 1, i)];
      for (const g of [1, -1]) { let l = 0, px = 0, py = 0; for (const [x, y, nx, ny, part] of S) { l += Math.hypot(x - px, y - py); px = x; py = y; V.copy(f.P).addScaledVector(f.X, x * g).addScaledVector(f.U, y); N.set(0, 0, 0).addScaledVector(f.X, nx * g).addScaledVector(f.U, ny); pos.push(V.x, V.y, V.z); nor.push(N.x, N.y, N.z); uv.push(l * g, i * DS, part, y); } }
      if (solid && prev >= 0) for (let e = 0; e < 2; e++) for (let k = 0; k < A - 1; k++) { if (f.tube && 0) continue; const a = prev + e * A + k, b = base + e * A + k; e ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); }
      // the cut ends at a gap
      const edge = solid ? prev < 0 && (i > c || (i > 0 && tr.gap[i - 1])) || (i + ST < tr.n && tr.gap[i + ST]) : 0;
      if (edge) { const dir = i + ST < tr.n && tr.gap[i + ST] ? 1 : -1; for (const g of [1, -1]) { const b0 = pos.length / 3; for (let k = 0; k < NA + 4; k++) { const [x, y, nx, ny] = S[k]; for (const o of [0, -RIM]) { V.copy(f.P).addScaledVector(f.X, (x + nx * o) * g).addScaledVector(f.U, y + ny * o); pos.push(V.x, V.y, V.z); nor.push(f.T.x * dir, f.T.y * dir, f.T.z * dir); uv.push(k, i * DS, 1, y); } } for (let k = 0; k < NA + 3; k++) { const a = b0 + k * 2; g * dir < 0 ? ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
      prev = solid ? base : -1; }
    if (!ix.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(uv, 4)); g.setIndex(ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; G.add(m); }
  // the glass over a tube, and its ribs
  for (const sg of tr.segs) if (sg.tube) { const pos = [], nor = [], uv = [], ix = [], K = 14; let b = -1; const rib = []; for (let s = sg.s0 + 2; s <= sg.s1; s += 4) { tr.at(s, f); const base = pos.length / 3; for (let k = 0; k <= K; k++) { const a = k / K * Math.PI, x = Math.cos(a), y = Math.sin(a); V.copy(f.P).addScaledVector(f.X, x * (f.w + 0.4)).addScaledVector(f.U, f.r + y * (f.w + 0.4)); pos.push(V.x, V.y, V.z); N.set(0, 0, 0).addScaledVector(f.X, -x).addScaledVector(f.U, -y); nor.push(N.x, N.y, N.z); uv.push(a * f.w, s); } if (b >= 0) for (let k = 0; k < K; k++) ix.push(b + k, b + k + 1, base + k, base + k, b + k + 1, base + k + 1); b = base; if (((s - sg.s0 - 2) / 4) % 5 === 0) rib.push(s); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, glass); m.renderOrder = 5; G.add(m);
    const tg = new THREE.TorusGeometry(1, 0.05, 6, 28, Math.PI), at = new Float32Array(tg.attributes.position.count * 4); for (let i = 2; i < at.length; i += 4) at[i] = 1; tg.setAttribute('aT', new THREE.BufferAttribute(at, 4)); const im = new THREE.InstancedMesh(tg, mat, rib.length), M = new THREE.Matrix4(); rib.forEach((s, i) => { tr.at(s, f); M.makeBasis(f.X.clone().multiplyScalar(f.w + 0.5), f.U.clone().multiplyScalar(f.w + 0.5), f.T.clone().multiplyScalar(14)); M.setPosition(f.P.clone().addScaledVector(f.U, f.r)); im.setMatrixAt(i, M); }); im.computeBoundingSphere(); im.castShadow = true; G.add(im); }
  return G; }
export function disposeGroup(G) { G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); G.removeFromParent(); }
