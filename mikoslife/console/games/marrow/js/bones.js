// MARROW SPRING: the skeleton in the round. Every loose part is one instanced shape, so ten skeletons cost as much as one.
// The rider is overprinted in the dark ink by day (like the poster) and left bare paper with a dark outline by night.
import * as THREE from 'three';
import { Cut } from './cut.js';
import { instMat } from './riso.js';
import { place } from './bend.js';

const TAU = Math.PI * 2, K = [0, 0, 0, 0]; export const DARK = [0, 1, 0, 1];
function soft(m) { // one normal for each corner, so the outline does not tear
  const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, map = new Map(), key = (i) => `${Math.round(p.getX(i) * 400)},${Math.round(p.getY(i) * 400)},${Math.round(p.getZ(i) * 400)}`;
  let cx = 0, cy = 0, cz = 0; void cx; void cy; void cz;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = map.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); map.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = map.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  g.deleteAttribute('ink'); g.deleteAttribute('kind'); return g;
}
// tubes and balls from the cutter may be wound either way: make every face look away from the nearest inside point
function outward(g, inside) {
  const p = g.attributes.position, n = g.attributes.normal, a = p.array, q = n.array;
  for (let i = 0; i < p.count; i += 3) { const x = (a[i * 3] + a[i * 3 + 3] + a[i * 3 + 6]) / 3, y = (a[i * 3 + 1] + a[i * 3 + 4] + a[i * 3 + 7]) / 3, z = (a[i * 3 + 2] + a[i * 3 + 5] + a[i * 3 + 8]) / 3, c = inside(x, y, z); if ((x - c[0]) * q[i * 3] + (y - c[1]) * q[i * 3 + 1] + (z - c[2]) * q[i * 3 + 2] < 0) { for (let k = 0; k < 3; k++) { const t = a[i * 3 + 3 + k]; a[i * 3 + 3 + k] = a[i * 3 + 6 + k]; a[i * 3 + 6 + k] = t; } for (let k = 0; k < 9; k++) q[i * 3 + k] *= -1; } }
  return g;
}
const make = (fn, inside) => { const c = new Cut(99, true); c.wob = 0; fn(c); const m = c.one(null); outward(m.geometry, inside); return soft(m); };
const SHAPES = {
  bone: () => make((c) => { const r = 0.062, y = 0.001; for (const s of [-1, 1]) { c.tube([[0, s * y, 0, r], [0, s * 0.02, 0, r]], 7, K, false); for (const q of [-1, 1]) c.ball(q * 0.055, s * 0.02, 0, 0.078, 0.078, 0.078, K, 7, 5); } for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, b = (k + 1) / 7 * TAU; c.quad([Math.cos(a) * r, -y, Math.sin(a) * r], [Math.cos(b) * r, -y, Math.sin(b) * r], [Math.cos(b) * r, y, Math.sin(b) * r], [Math.cos(a) * r, y, Math.sin(a) * r], K); } }, (x, y) => [Math.abs(x) > 0.07 ? Math.sign(x) * 0.055 : 0, Math.abs(y) > 0.02 ? Math.sign(y) * 0.02 : y, 0]),
  skull: () => make((c) => { c.ball(0, 0.03, 0, 0.37, 0.345, 0.33, K, 14, 10); c.ball(0, -0.2, 0.08, 0.235, 0.13, 0.2, K, 10, 6); }, (x, y) => (y < -0.17 && Math.abs(x) < 0.24 ? [0, -0.2, 0.08] : [0, 0.03, 0])),
  holes: () => make((c) => { for (const s of [-1, 1]) c.ball(s * 0.142, 0.0, 0.265, 0.098, 0.118, 0.09, K, 11, 7); c.tri([0, -0.09, 0.34], [-0.045, -0.185, 0.33], [0.045, -0.185, 0.33], K); for (let i = -2; i <= 2; i++) c.box(i * 0.075 - 0.012, i * 0.075 + 0.012, -0.32, -0.235, 0.18, 0.3, K); }, (x, y) => (y > -0.13 && Math.abs(x) > 0.04 ? [Math.sign(x) * 0.142, 0, 0.265] : [x * 0.5, y, 0])),
  jaw: () => make((c) => { c.ball(0, 0, 0.06, 0.2, 0.085, 0.19, K, 10, 5); for (let i = -2; i <= 2; i++) c.box(i * 0.074 - 0.026, i * 0.074 + 0.026, 0.03, 0.105, 0.15, 0.235, K); }, (x, y, z) => (y > 0.06 ? [x * 0.9, 0.06, z * 0.9] : [0, 0, 0.06])),
  ribs: () => make((c) => { for (let i = 0; i < 4; i++) { const w = 0.33 - Math.abs(i - 1) * 0.035 - (i > 2 ? 0.03 : 0), y = 0.2 - i * 0.135, pts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * TAU; pts.push([Math.cos(a) * w, y - Math.sin(a) * 0.055, Math.sin(a) * 0.2, 0.036]); } c.tube(pts, 6, K, false); } c.tube([[0, 0.26, 0.2, 0.04], [0, -0.1, 0.2, 0.034]], 6, K); c.tube([[-0.33, 0.24, 0.02, 0.05], [0, 0.29, 0.1, 0.045], [0.33, 0.24, 0.02, 0.05]], 6, K); }, (x, y, z) => { const a = Math.atan2(z / 0.2, x / 0.31), i = Math.round((0.2 - y) / 0.135), w = 0.33 - Math.abs(i - 1) * 0.035 - (i > 2 ? 0.03 : 0); return y > 0.215 ? [x * 0.9, 0.262, 0.05] : Math.abs(x) < 0.045 && z > 0.14 ? [0, y, 0.2] : [Math.cos(a) * w, 0.2 - i * 0.135 - Math.sin(a) * 0.055, Math.sin(a) * 0.2]; }),
  pelvis: () => make((c) => { for (const s of [-1, 1]) c.ball(s * 0.125, 0.0, 0, 0.13, 0.1, 0.085, K, 9, 6); c.ball(0, -0.05, 0.01, 0.075, 0.07, 0.07, K, 7, 5); }, (x) => [Math.abs(x) > 0.06 ? Math.sign(x) * 0.125 : 0, -0.01, 0]),
  vert: () => make((c) => { c.ball(0, 0, 0, 0.115, 0.062, 0.1, K, 9, 5); for (const s of [-1, 1]) c.ball(s * 0.13, -0.012, 0, 0.055, 0.034, 0.04, K, 6, 4); }, (x) => [Math.abs(x) > 0.11 ? Math.sign(x) * 0.12 : 0, 0, 0]),
  coil: () => make((c) => { const pts = [], n = 62; for (let i = 0; i <= n; i++) { const a = i / n * TAU * 4.5, r = 0.17 + 0.03 * Math.sin(i / n * Math.PI); pts.push([Math.cos(a) * r, i / n - 0.5, Math.sin(a) * r, 0.03]); } c.tube(pts, 5, K, false); }, (x, y) => { const a = (y + 0.5) * TAU * 4.5; return [Math.cos(a) * 0.18, y, Math.sin(a) * 0.18]; }),
};
SHAPES.eye = () => make((c) => c.ball(0, 0, 0, 0.05, 0.058, 0.03, K, 8, 5), () => [0, 0, 0]);
const CAP = { eye: 24, bone: 90, skull: 14, holes: 14, jaw: 14, ribs: 9, pelvis: 9, vert: 70, coil: 18 };
let GEO = null;

export class Batch { // one ink style, all shapes
  constructor(scene, mode, order) {
    GEO = GEO || Object.fromEntries(Object.entries(SHAPES).map(([k, f]) => [k, f()])); this.mode = mode; this.k = 1; this.ox = this.oy = 0; this.on = {}; this.sets = {};
    for (const k in GEO) {
      const g = GEO[k].clone(), cap = CAP[k], ink = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), len = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); ink.setUsage(THREE.DynamicDrawUsage); len.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iInk', ink); g.setAttribute('iLen', len);
      const body = new THREE.InstancedMesh(g, null, cap), hull = k === 'holes' || k === 'eye' ? null : new THREE.InstancedMesh(g, null, cap); if (hull) hull.instanceMatrix = body.instanceMatrix; body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      body.frustumCulled = false; body.renderOrder = order + (k === 'holes' ? 2 : k === 'eye' ? 3 : 1); body.userData.cast = mode === 'me' && k !== 'holes' && k !== 'vert' && k !== 'eye'; if (hull) { hull.frustumCulled = false; hull.renderOrder = order; scene.add(hull); } scene.add(body); this.sets[k] = { body, hull, ink, len, n: 0, cap };
    }
    this.mats = { print: instMat('print'), knock: instMat('knock', 0.045), hole: instMat('knock'), flat: instMat('flat'), rim: instMat('flat', 0.04) }; this.mats.print.uniforms.uK.value.set(0, 1); this.mats.knock.uniforms.uK.value.set(1, 0); this.mats.hole.uniforms.uK.value.set(0, 0);
    this.mats.rim.fragmentShader = 'varying vec4 vInk; uniform vec2 uK; void main(){ gl_FragColor = vec4(uK, 0., 1.); }'; this.style(false);
  }
  style(night) { // me: overprint by day, paper by night. others: flat
    this.night = night; const M = this.mats, me = this.mode === 'me' && !night; M.rim.uniforms.uK.value.set(0, night ? 1 : 0);
    for (const k in this.sets) { const s = this.sets[k]; s.body.material = k === 'holes' ? (me ? M.hole : M.flat) : me ? M.print : M.flat; if (s.hull) s.hull.material = me ? M.knock : M.rim; }
  }
  begin() { for (const k in this.sets) this.sets[k].n = 0; }
  put(kind, x, y, d, rot, ink, len = 0, sx = 1, sy = 1, yaw = 0, sz = sx) { // px in, metres out
    const s = this.sets[kind]; if (s.n >= s.cap) return; const q = this.k; if (q !== 1) { x = this.ox + (x - this.ox) * q; y = this.oy + (y - this.oy) * q; sx *= q; sy = kind === 'bone' ? sy : sy * q; sz *= q; len = len * q; } const i = s.n++, a = s.body.instanceMatrix.array, o = i * 16, e = this._e || (this._e = new Float32Array(16)); place(e, x / 50, -y / 50, d / 50, rot, sx, sy, sz);
    if (yaw) { const c = Math.cos(yaw), n = Math.sin(yaw); for (let k = 0; k < 3; k++) { const u = e[k], w = e[8 + k]; e[k] = u * c - w * n; e[8 + k] = u * n + w * c; } } a.set(e, o); s.ink.array.set(ink, i * 4); s.len.array[i] = len / 50;
  }
  seg(a, b, ink, r = 1) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); this.put('bone', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(-dy, dx) - Math.PI / 2, ink, Math.max(0, l - 4), r, 1); }
  end() { for (const k in this.sets) { const s = this.sets[k], v = s.n > 0; s.body.count = s.n; s.body.visible = v; if (s.hull) { s.hull.count = s.n; s.hull.visible = v; } if (v) { s.body.instanceMatrix.needsUpdate = true; s.ink.needsUpdate = true; s.len.needsUpdate = true; } } }

  // a whole skeleton in a pose
  figure(P, ink, hole, o = {}) {
    const th = P.th; this.k = o.k || 1.17; this.ox = P.tip[0]; this.oy = P.tip[1]; // drawn a little larger than it is, so it reads
    this.stick(P.tip[0], P.tip[1], P.peg[0], P.peg[1], P.bar[0], P.bar[1], th, ink); this.put('bone', P.bar[0], P.bar[1], 13, th + Math.PI / 2, ink, 32); this.put('bone', P.peg[0], P.peg[1], 5, th + Math.PI / 2, ink, 22, 0.8);
    this.seg(P.p1, P.k1, ink, 0.86); this.seg(P.k1, P.f1, ink, 0.8); this.seg(P.p2, P.k2, ink, 0.86); this.seg(P.k2, P.f2, ink, 0.8); this.seg(P.s1, P.e1, ink, 0.74); this.seg(P.e1, P.h1, ink, 0.7); this.seg(P.s2, P.e2, ink, 0.74); this.seg(P.e2, P.h2, ink, 0.7);
    const tx = P.che[0] - P.pel[0], ty = P.che[1] - P.pel[1], tl = Math.hypot(tx, ty), ta = Math.atan2(-ty, tx) - Math.PI / 2; this.put('ribs', P.che[0], P.che[1], 0, ta, ink, 0, 1, Math.max(0.55, Math.min(1.25, tl / 30))); this.put('pelvis', P.pel[0], P.pel[1], 0, th, ink);
    this.put('coil', (P.che[0] + P.pel[0]) / 2, (P.che[1] + P.pel[1]) / 2 + 4, -3, ta, ink, 0, 0.36, Math.max(0.1, tl / 50 * 0.6), 0, 0.36); // where the spine was, it has a little spring now
    this.head(P, ink, hole); this.k = 1;
  }
  head(P, ink, hole) {
    const yaw = P.look * 0.55, a = P.skA, x = P.sku[0], y = P.sku[1], pop = P.pop || 0, sy = 1 + pop * 0.22, sx = 1 - pop * 0.12, open = P.jaw * 11, s = Math.sin(a), c = Math.cos(a);
    this.put('skull', x, y, 3, a, ink, 0, sx, sy, yaw); this.put('holes', x, y, 3, a, hole, 0, sx, sy, yaw); this.put('jaw', x + s * (17 + open) + Math.sin(yaw) * 3, y + c * (17 + open), 5, a + P.jaw * 0.12, ink, 0, sx, 1, yaw);
const e = 1 - (P.scare || 0) * 0.45, lx = P.look * 2.2; for (const q of [-1, 1]) this.put('eye', x + c * q * 7.1 * Math.cos(yaw) + Math.sin(yaw) * 14 + lx, y - s * q * 7.1 + (P.scare ? -1 : 1), 21 - q * Math.sin(yaw) * 7, a, hole === DARK ? ink : DARK, 0, e, e); // pupils
  }
  stick(tx, ty, px, py, bx, by, th, ink) { // its own spine: vertebrae above, the spring below
    const L = Math.hypot(bx - px, by - py), n = 7; for (let i = 0; i < n; i++) { const t = (i + 0.3) / n; this.put('vert', px + (bx - px) * t, py + (by - py) * t, 7, th, ink, 0, 0.82, 0.95 * Math.min(1.1, L / 58)); }
    const cl = Math.hypot(px - tx, py - ty) - 3; this.put('coil', (tx + px) / 2, (ty + py) / 2, 4, th, ink, 0, 0.94, cl / 50, 0, 0.94); this.put('vert', tx, ty - 2, 4, th, ink, 0, 0.9, 0.9);
  }
  loose(f, ink, hole) { // one piece that flew off
    if (f.kind === 'bone') this.put('bone', f.x, f.y, f.d, -f.a - Math.PI / 2, ink, f.l - 4); else if (f.kind === 'stick') { const c = Math.cos(f.a), s = Math.sin(f.a), h = f.l / 2; this.stick(f.x + c * h, f.y + s * h, f.x + c * (h - 36), f.y + s * (h - 36), f.x - c * h, f.y - s * h, Math.PI / 2 - f.a, ink); }
    else if (f.kind === 'skull') { this.put('skull', f.x, f.y, f.d, f.a, ink); this.put('holes', f.x, f.y, f.d, f.a, hole); } else this.put(f.kind, f.x, f.y, f.d, f.a, ink);
  }
}
