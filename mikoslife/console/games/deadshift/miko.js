// DEAD SHIFT — Miko, seen from fifteen centimetres off the floor. The same Italian greyhound as in the main game (js/miko.js: the
// long arched neck, the deep chest, the tucked belly, red fawn with white chest, socks, blaze and tail tip, teal collar), needle-felted,
// sixteen times too big. One skinned mesh; every foot stays where it was put until its next step.
// Miko goes from room to room, nose down. Miko sees where the head points and hears guns and running. Miko is never hurt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ps2 } from './ps2.js';

const K = 16, H = 0.345 * K; // how big, and how high the spine rides
const COAT = new THREE.Color(0xb06c40), DEEP = new THREE.Color(0x7a4426), PALE = new THREE.Color(0xdcb48e), WHITE = new THREE.Color(0xf6f1e8), TEAL = 0x2bd9c9;
const V = THREE.Vector3, M4 = THREE.Matrix4, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smt = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => { while (a > Math.PI) a -= 6.28319; while (a < -Math.PI) a += 6.28319; return a; };

// ------------------------------------------------------------------ the shape
/* zTop, yTop, zBottom, yBottom, half width, centre (0 top .. 1 bottom), weights: rear, chest, neck, upper neck */
const NP = [0.14, 0.05], ND = [Math.sin(0.72), Math.cos(0.72)], NE = [-ND[1], ND[0]], nk = (s, up, dn, w, ...q) => { const z = NP[0] + s * ND[0], y = NP[1] + s * ND[1]; return [z + up * NE[0], y + up * NE[1], z - dn * NE[0], y - dn * NE[1], w, up / (up + dn), ...q]; };
const BODY = [[-0.236, 0.05, -0.236, 0.02, 0.012, 0.5, 1, 0, 0, 0], [-0.229, 0.059, -0.229, -0.012, 0.033, 0.45, 1, 0, 0, 0], [-0.213, 0.069, -0.211, -0.034, 0.049, 0.45, 1, 0, 0, 0], [-0.185, 0.079, -0.181, -0.044, 0.054, 0.45, 1, 0, 0, 0], [-0.15, 0.088, -0.144, -0.043, 0.049, 0.42, 1, 0, 0, 0], [-0.11, 0.093, -0.106, -0.04, 0.04, 0.4, 0.8, 0.2, 0, 0], [-0.07, 0.09, -0.064, -0.057, 0.042, 0.38, 0.45, 0.55, 0, 0], [-0.03, 0.086, -0.026, -0.098, 0.051, 0.36, 0.12, 0.88, 0, 0], [0.02, 0.083, 0.022, -0.128, 0.056, 0.35, 0, 1, 0, 0], [0.068, 0.086, 0.07, -0.135, 0.058, 0.35, 0, 1, 0, 0], [0.1, 0.089, 0.118, -0.121, 0.056, 0.36, 0, 1, 0, 0], [0.12, 0.094, 0.163, -0.085, 0.051, 0.4, 0, 1, 0, 0], [0.134, 0.101, 0.192, -0.03, 0.044, 0.45, 0, 0.85, 0.15, 0], [0.145, 0.109, 0.205, 0.03, 0.037, 0.48, 0, 0.55, 0.45, 0],
  nk(0.06, 0.033, 0.03, 0.031, 0, 0.15, 0.85, 0), nk(0.1, 0.028, 0.026, 0.027, 0, 0, 0.9, 0.1), nk(0.14, 0.026, 0.024, 0.024, 0, 0, 0.4, 0.6), nk(0.17, 0.022, 0.02, 0.021, 0, 0, 0, 1), nk(0.19, 0.011, 0.009, 0.011, 0, 0, 0, 1)];
/* z, top, bottom, half width, centre */
const HEAD = [[-0.06, 0.024, 0.004, 0.01, 0.5], [-0.052, 0.036, -0.009, 0.024, 0.5], [-0.038, 0.0435, -0.018, 0.031, 0.48], [-0.016, 0.0475, -0.023, 0.0355, 0.45], [0.008, 0.048, -0.023, 0.0345, 0.45], [0.03, 0.0448, -0.02, 0.0295, 0.45], [0.046, 0.0318, -0.012, 0.0232, 0.47], [0.062, 0.0288, -0.008, 0.019, 0.5], [0.08, 0.0256, -0.006, 0.016, 0.5], [0.098, 0.0222, -0.005, 0.014, 0.5], [0.11, 0.0192, -0.004, 0.0126, 0.5], [0.117, 0.014, -0.001, 0.0094, 0.5]];
const JAW = [[-0.006, 0.002, -0.01, 0.012, 0.5], [0.004, 0.004, -0.0145, 0.0212, 0.5], [0.03, 0.003, -0.0135, 0.0173, 0.5], [0.058, 0.0025, -0.011, 0.0128, 0.5], [0.08, 0.002, -0.0088, 0.0102, 0.5], [0.095, 0.0015, -0.0066, 0.0082, 0.5], [0.102, 0.0005, -0.0038, 0.0048, 0.5]];
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const spline = (R, n) => { const o = []; for (let i = 0; i < R.length - 1; i++) { const a = R[Math.max(0, i - 1)], b = R[i], c = R[i + 1], d = R[Math.min(R.length - 1, i + 2)]; for (let s = 0; s < n; s++) o.push(b.map((_, j) => cr(a[j], b[j], c[j], d[j], s / n))); } o.push(R[R.length - 1]); return o; };
/** rings of points to one closed skin. col(p, n): colour. wts(ring): [[joint, weight] ..] */
function loft(rings, col, wts, kind = 0) {
  const N = rings[0].length, P = [], I = [], SI = [], SW = [], put = (p, r) => { P.push(p.x * K, p.y * K, p.z * K); const w = wts(r); for (let k = 0; k < 4; k++) { SI.push(w[k]?.[0] || 0); SW.push(w[k]?.[1] || 0); } }, mid = (r) => r.reduce((a, p) => a.add(p), new V()).multiplyScalar(1 / N);
  rings.forEach((r, i) => r.forEach((p) => put(p, i))); put(mid(rings[0]), 0); put(mid(rings[rings.length - 1]), rings.length - 1); const A = rings.length * N, B = A + 1;
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < N; k++) { const q = (k + 1) % N, a = j * N + k, b = j * N + q; I.push(a, a + N, b, b, a + N, b + N); } for (let k = 0; k < N; k++) { const q = (k + 1) % N, L = (rings.length - 1) * N; I.push(A, k, q, B, L + q, L + k); }
  const r = rings[rings.length >> 1], c = mid(r), n = new V().subVectors(rings[(rings.length >> 1) + 1][0], r[0]).cross(new V().subVectors(r[1], r[0])); if (n.dot(new V().subVectors(r[0], c)) < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return dress(g, col, SI, SW, kind);
}
function dress(g, col, SI, SW, kind) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, C = new Float32Array(n * 3), kd = new Float32Array(n).fill(kind), p = new V(), q = new V(), c = new THREE.Color(); for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i).multiplyScalar(1 / K); q.fromBufferAttribute(N, i); col(p, q, c); c.toArray(C, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(kd, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint8Array.from(SI), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(SW), 4)); g.deleteAttribute('uv'); return g;
}
/** a ball stuck on one joint. sizes and place in dog metres */
function ball(j, x, y, z, sx, sy, sz, col, kind = 0, rx = 0, rz = 0) { const g = new THREE.SphereGeometry(1, 18, 12); g.scale(sx * K, sy * K, sz * K); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x * K, y * K, z * K); const n = g.attributes.position.count, SI = new Array(n * 4).fill(0), SW = new Array(n * 4).fill(0); for (let i = 0; i < n; i++) { SI[i * 4] = j; SW[i * 4] = 1; } return dress(g, typeof col === 'function' ? col : flat(col), SI, SW, kind); }
const flat = (h) => { const k = new THREE.Color(h); return (p, n, c) => c.copy(k); };
const fur = (p, n, c) => { const d = 0.5 * smt(0.3, 0.95, n.y), l = 0.55 * smt(-0.25, -0.9, n.y), m = 1 + 0.05 * Math.sin(p.x * 61 + p.y * 37) * Math.sin(p.z * 53 - p.y * 29); return c.copy(COAT).lerp(DEEP, d).lerp(PALE, l).multiplyScalar(m); };
const J = { rear: 0, chest: 1, neck: 2, nape: 3, head: 4, jaw: 5, earL: 6, earR: 7, tail: 8, legs: 12 }, JOINTS = 26; // tail 8..11, legs 12.. : front three joints each, hind four

const A_ = 0.115, B_ = 0.222, T_ = 0.132, S_ = 0.142, M_ = 0.112; // upper arm, forearm, thigh, shin, hock
function shape() {
  const G = [], N = 30, ph = Array.from({ length: N }, (_, i) => i / N * 6.28319), one = (j) => () => [[j, 1]];
  const R = spline(BODY, 3), rings = R.map((r) => { const T = new V(0, r[1], r[0]), B = new V(0, r[3], r[2]), u = new V().subVectors(T, B), h = u.length(); u.divideScalar(h); const c = T.clone().lerp(B, r[5]), D = h * r[5], E = h * (1 - r[5]); return ph.map((f) => { const cs = Math.cos(f), sn = Math.sin(f), a = cs >= 0 ? D * cs ** 0.84 : -E * (-cs) ** 1.06, x = r[4] * Math.sign(sn) * Math.abs(sn) ** 0.92; return new V(x, c.y + u.y * a, c.z + u.z * a); }); });
  G.push(loft(rings, (p, n, c) => { fur(p, n, c); const s = (p.z - NP[0]) * ND[0] + (p.y - NP[1]) * ND[1], w = smt(0.07, 0.13, p.z) * smt(0.028, 0.012, Math.abs(p.x)) * smt(-0.1, 0.25, n.z - n.y * 0.6) * smt(0.17, 0.1, s); return c.lerp(WHITE, w); }, (i) => { const w = R[i].slice(6, 10).map((v) => clamp(v, 0, 1)), t = w[0] + w[1] + w[2] + w[3]; return w.map((v, k) => [k, v / t]); }));
  const heads = (rows, dx = 0) => spline(rows, 3).map((r) => { const c = r[1] + (r[2] - r[1]) * r[4], D = (r[1] - r[2]) * r[4], E = (r[1] - r[2]) * (1 - r[4]); return ph.map((f) => { const cs = Math.cos(f), sn = Math.sin(f); return new V(r[3] * Math.sign(sn) * Math.abs(sn) ** 0.9 + dx, c + (cs >= 0 ? D * cs ** 0.86 : -E * (-cs) ** 0.95), r[0]); }); });
  G.push(loft(heads(HEAD), (p, n, c) => { fur(p, n, c); const blaze = smt(0.0075, 0.0035, Math.abs(p.x)) * smt(-0.02, 0.012, p.z) * smt(0, 0.4, n.y), snout = smt(0.062, 0.1, p.z); return c.lerp(WHITE, Math.max(blaze, snout * smt(0.6, -0.1, n.y) * 0.9, snout * 0.5)); }, one(J.head)));
  G.push(loft(heads(JAW), (p, n, c) => { if (n.y > 0.5) return c.setHex(0x6a2a30); return fur(p, n, c).lerp(WHITE, smt(0.02, 0.07, p.z)); }, one(J.jaw)));
  G.push(ball(J.jaw, 0, 0.004, 0.062, 0.0092, 0.0028, 0.044, 0xe08088, 2)); // the tongue
  G.push(ball(J.head, 0, 0.0085, 0.1175, 0.0086, 0.0072, 0.0066, 0x1a1210, 2));
  for (const s of [-1, 1]) {
    G.push(ball(J.head, s * 0.0262, 0.0275, 0.0315, 0.0068, 0.0098, 0.0104, 0x5a3220), ball(J.head, s * 0.0268, 0.0268, 0.0332, 0.0074, 0.0088, 0.009, 0x1c0d07, 2), ball(J.head, s * 0.0322, 0.0312, 0.0382, 0.0024, 0.0028, 0.0022, 0xffffff, 3));
    G.push(ball(J.head, s * 0.0195, 0.0425, 0.034, 0.0075, 0.0026, 0.005, (p, n, c) => c.copy(PALE), 0, 0.3, s * 0.35)); // a brow, so the face can be read from the floor
    const e = s < 0 ? J.earL : J.earR; G.push(ball(e, 0, 0.021, 0, 0.0145, 0.028, 0.0052, (p, n, c) => (n.z > 0.2 ? c.setHex(0xd89a86) : c.copy(DEEP))));
  }
  // collar and tag
  { const g = new THREE.TorusGeometry(0.0325 * K, 0.0062 * K, 8, 30); g.rotateX(0.72 - Math.PI / 2 + 0.06); const q = 0.088; g.translate(0, (NP[1] + q * ND[1] - 0.001) * K, (NP[0] + q * ND[0]) * K); const n = g.attributes.position.count, SI = [], SW = []; for (let i = 0; i < n; i++) { SI.push(J.neck, 0, 0, 0); SW.push(1, 0, 0, 0); } G.push(dress(g, flat(TEAL), SI, SW, 1)); G.push(ball(J.neck, 0, NP[1] + q * ND[1] - 0.034, NP[0] + q * ND[0] + 0.03, 0.0085, 0.0095, 0.0028, 0xffd870, 2, 0.4)); }
  // tail: laid straight back at rest, four joints
  G.push(loft(spline([[0, 0.0135], [0.08, 0.0105], [0.16, 0.0075], [0.24, 0.0052], [0.3, 0.0022]], 5).map(([l, r]) => ph.map((f) => new V(Math.sin(f) * r, 0.042 + Math.cos(f) * r, -0.226 - l))), (p, n, c) => fur(p, n, c).lerp(WHITE, smt(-0.47, -0.485, p.z)), (i) => { const u = clamp(i / 20 * 4 - 0.35, 0, 3), a = Math.floor(u), f = u - a; return [[J.tail + a, 1 - f], [J.tail + Math.min(3, a + 1), f]]; }));
  // legs, each bone hanging down its own y
  const bone = (j, len, rows, col) => { const f = rows[0], l = rows[rows.length - 1], E = [[-(f[2]) * 0.8 / len, f[1] * 0.45, f[2] * 0.45], [-(f[2]) * 0.5 / len, f[1] * 0.85, f[2] * 0.85], ...rows, [1 + l[2] * 0.5 / len, l[1] * 0.85, l[2] * 0.85], [1 + l[2] * 0.8 / len, l[1] * 0.45, l[2] * 0.45]]; return loft(spline(E, 2).map(([t, w, d]) => ph.filter((_, i) => i % 2 === 0).map((a) => new V(Math.sin(a) * w, -t * len, Math.cos(a) * d))), col, one(j)); }, sock = (at) => (p, n, c) => fur(p, n, c).lerp(WHITE, smt(at + 0.008, at - 0.008, p.y));
  const paw = (j) => { G.push(ball(j, 0, -0.001, 0.004, 0.0098, 0.0088, 0.0165, WHITE.getHex())); for (const x of [-0.0072, -0.0025, 0.0025, 0.0072]) G.push(ball(j, x, -0.0035, 0.0165 - Math.abs(x) * 0.5, 0.0032, 0.0058, 0.0075, WHITE.getHex()), ball(j, x, -0.0062, 0.0245 - Math.abs(x) * 0.5, 0.0013, 0.0016, 0.0028, 0x2a2220, 2)); };
  for (const j of [12, 15]) { G.push(bone(j, A_, [[0, 0.019, 0.032], [0.45, 0.0185, 0.027], [1, 0.0125, 0.0155]], fur), bone(j + 1, B_, [[0, 0.0125, 0.016], [0.3, 0.0108, 0.0125], [0.78, 0.0088, 0.0092], [1, 0.0095, 0.0098]], sock(-0.105))); paw(j + 2); }
  for (const j of [18, 22]) { G.push(bone(j, T_, [[0, 0.023, 0.046], [0.5, 0.0195, 0.033], [1, 0.0125, 0.017]], fur), bone(j + 1, S_, [[0, 0.0128, 0.017], [0.5, 0.0102, 0.0135], [1, 0.0082, 0.01]], fur), bone(j + 2, M_, [[0, 0.0088, 0.0112], [0.5, 0.008, 0.0086], [1, 0.0095, 0.0092]], sock(-0.03))); paw(j + 3); }
  return mergeGeometries(G, false);
}
class Spine extends THREE.Skeleton { // the joints are worked out in the room, not in a tree
  constructor() { super([]); this.boneMatrices = new Float32Array(256 * 2); this.computeBoneTexture(); }
  computeBoneTexture() { const t = new THREE.DataTexture(this.boneMatrices, 16, 8, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.boneTexture = t; return this; }
  calculateInverses() {} pose() {} update() { this.boneTexture.needsUpdate = true; }
}
const felt = () => ps2(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 12, specular: 0x14120e }), false, { kind: 'felt', rim: true, key: 'miko', vert: { head: 'attribute float aKind; varying float vKind;', body: 'vKind = aKind;' }, frag: { head: 'varying float vKind;', color: 'if (vKind > 1.5) diffuseColor.rgb = vColor;', out: '{ float s = pow(max(0.0, dot(normal, normalize(normalize(vViewPosition) + vec3(0.25, 0.7, 0.1)))), 30.0); outgoingLight += step(1.5, vKind) * s * 0.5; if (vKind > 2.5) outgoingLight = vec3(1.3); }' } });

// ------------------------------------------------------------------ where Miko likes to go, room by room
const HAUNTS = { e: [[31, 20], [28, 33], [31, 7]], k: [[56, 33], [64, 27], [48, 36]], v: [[45, 54], [44, 88], [60, 61], [45, 74]], d: [[27, 50], [28, 72], [12, 41]], y: [[22, 93], [12, 95], [29, 91]], o: [[79, 65], [95, 64], [82, 90]], b: [[11, 24], [14, 12]], w: [[92, 38], [99, 33]], l: [[55, 9], [48, 8]] };
const R0 = 1.75, WALK = 4.4, TROT = 8.2, STRIDE = 6.4;
const LEGS = [[-0.036, 0.118, 1, 0.25], [0.036, 0.118, 1, 0.75], [-0.036, -0.158, 0, 0], [0.036, -0.158, 0, 0.5]]; // x, z, front, when in the walk
const LOW = [[34, 0.5], [22, 0.35]], _a = new V(), _b = new V(), _c = new V(), _x = new V(), _y = new V(), _z = new V(), _m = new M4(), _n = new M4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), ONE = new V(1, 1, 1), UP = new V(0, 1, 0);

export class Miko {
  constructor(game) {
    this.game = game; this.L = game.level; this.rig = new Spine(); const g = shape(), m = this.mesh = new THREE.SkinnedMesh(g, felt()); m.bindMode = 'detached'; m.bind(this.rig, new M4()); m.matrixAutoUpdate = false; m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new V(), 9); m.castShadow = m.receiveShadow = true; this.root = new THREE.Group(); this.root.add(m); game.scene.add(this.root);
    // where each joint sits when the shape is made
    const at = (y, z) => new M4().makeTranslation(0, y * K, z * K); this.rest = []; const r = this.rest; r[0] = at(0, -0.1); r[1] = at(0, 0.02); r[2] = at(NP[1], NP[0]); r[3] = at(NP[1] + 0.12 * ND[1], NP[0] + 0.12 * ND[0]); for (let i = 0; i < 4; i++) r[8 + i] = at(0.042, -0.226 - i * 0.075); this.inv = r.map((q) => q.clone().invert());
    this.J = Array.from({ length: JOINTS }, () => new M4()); this.feet = LEGS.map(([x, z, front, when]) => ({ x, z, front, when, p: new V(), from: new V(), to: new V(), t: 1, dur: 0.4, lift: 1, yaw: 0 })); this.mouth = new V(); this.nose = new V(); this.eye = new V(); this.gaze = new V(0, 0, 1);
    // the shadow that falls over you
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(8,8,14,.62)'); gr.addColorStop(0.5, 'rgba(8,8,14,.34)'); gr.addColorStop(1, 'rgba(8,8,14,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const pm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.shade = new THREE.InstancedMesh(pg, pm, 5); this.shade.frustumCulled = false; this.shade.renderOrder = 1; this.root.add(this.shade);
    this.doorsOpen = -1; this.reset();
  }
  reset() {
    this.friend = false; this.mode = 'roam'; this.t = 0; this.mt = 0; this.S = 0; this.stage = 0; this.calm = 0; this.path = []; this.goal = null; this.speed = 0; this.yaw = Math.PI; this.x = 31; this.z = 27; this.y = 0; this.hop = 0; this.phase = 0; this.quake = 0; this.said = {}; this.heard = null; this.dull = 0; this.last = 'e'; this.bow = 0; this.low = 0; this.turnH = 0; this.pitchH = 0; this.ears = 0; this.wag = 0.4; this.gape = 0.25; this.annoyed = 0; this.pause = 0; this.seen = 0; this.breath = 0; this.sn = 0; this.held = false; this.game.player.held = null; this.doorsOpen = -1;
    for (const f of this.feet) { this.home(f, f.p); f.t = 1; f.yaw = this.yaw; } this.root.visible = true; this.grid(); this.pose(0); this.game.hud.nose?.(0, 0);
  }
  off() { this.reset(); }

  // ------------------------------------------------------------ the way round: a one metre map of where a dog that size fits
  grid() {
    const L = this.L, W = this.W = Math.ceil(L.W), D = this.D = Math.ceil(L.D); if (!this.clear) { this.clear = new Float32Array(W * D); this.G = new Float32Array(W * D); this.from = new Int32Array(W * D); this.island = new Uint8Array(W * D); } let n = 0; for (const d of Object.values(L.doors)) if (d.open) n++; if (n === this.doorsOpen) return; this.doorsOpen = n;
    const C = this.clear; C.fill(9); const far = 5; for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if (!L.rooms.some((r) => x + 0.5 > r.x0 && x + 0.5 < r.x1 && z + 0.5 > r.z0 && z + 0.5 < r.z1)) C[z * W + x] = 0;
    for (let s of L.solids) { if (s.off || s.body || s.who || s.y1 < 1.4 || s.y0 > 7.4) continue; if (s.k === 2) { const X = s.axis === 'x', a = X ? s.x0 : s.z0, b = X ? s.x1 : s.z1, u = clamp((1.4 - s.ya) / ((s.yb - s.ya) || 1), 0, 1), c = a + (b - a) * u, up = s.yb > s.ya; s = { x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1, k: 0, [X ? 'x0' : 'z0']: up ? c : a, [X ? 'x1' : 'z1']: up ? b : c }; } /* the low end of a board is stepped over */ for (let z = Math.max(0, Math.floor(s.z0 - far)); z <= Math.min(D - 1, Math.ceil(s.z1 + far)); z++) for (let x = Math.max(0, Math.floor(s.x0 - far)); x <= Math.min(W - 1, Math.ceil(s.x1 + far)); x++) { const px = x + 0.5, pz = z + 0.5, d = s.k === 1 ? Math.hypot(px - s.cx, pz - s.cz) - s.r : Math.hypot(px - clamp(px, s.x0, s.x1), pz - clamp(pz, s.z0, s.z1)), i = z * W + x; if (d < C[i]) C[i] = Math.max(0, d); } }
    this.flood();
  }
  free(x, z, r = R0) { const X = Math.floor(x), Z = Math.floor(z); return X >= 0 && Z >= 0 && X < this.W && Z < this.D && this.clear[Z * this.W + X] >= r; }
  near(x, z, r = R0, max = 9, isl = true) { let b = null, bd = 1e9; for (let dz = -max; dz <= max; dz++) for (let dx = -max; dx <= max; dx++) { const X = Math.floor(x) + dx, Z = Math.floor(z) + dz; if (X < 0 || Z < 0 || X >= this.W || Z >= this.D) continue; const i = Z * this.W + X; if (this.clear[i] < r || (isl && !this.island[i])) continue; const d = dx * dx + dz * dz; if (d < bd) { bd = d; b = [X + 0.5, Z + 0.5]; } } return b; }
  flood() { const I = this.island; I.fill(0); const s = this.near(this.x, this.z, R0, 9, false); if (!s) return; const W = this.W, Q = [Math.floor(s[1]) * W + Math.floor(s[0])]; I[Q[0]] = 1; while (Q.length) { const i = Q.pop(); for (const k of [i - 1, i + 1, i - W, i + W]) if (k >= 0 && k < I.length && !I[k] && this.clear[k] >= R0) { I[k] = 1; Q.push(k); } } }
  /** the shortest way, keeping off the walls, then pulled straight */
  way(x, z) {
    const W = this.W, G = this.G, F = this.from, a = this.near(this.x, this.z), b = this.near(x, z); if (!a || !b) return null; const s = Math.floor(a[1]) * W + Math.floor(a[0]), e = Math.floor(b[1]) * W + Math.floor(b[0]), ex = e % W, ez = Math.floor(e / W); G.fill(1e9); const open = [[0, s]]; G[s] = 0; F[s] = -1;
    while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i; const [, i] = open[k]; open[k] = open[open.length - 1]; open.pop(); if (i === e) break; if (G[i] < 0) continue; const g = G[i]; const cx = i % W, cz = Math.floor(i / W); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= W || Z >= this.D) continue; const j = Z * W + X, c = this.clear[j]; if (c < R0) continue; const q = g + Math.hypot(dx, dz) * (1 + Math.max(0, 4 - c) * 0.6); if (q < G[j] - 1e-4) { G[j] = q; F[j] = i; open.push([q + Math.hypot(X - ex, Z - ez), j]); } } }
    if (G[e] > 1e8) return null; const P = []; for (let i = e; i >= 0; i = F[i]) P.push([i % W + 0.5, Math.floor(i / W) + 0.5]); P.reverse(); const out = [P[0]]; let i = 0; while (i < P.length - 1) { let k = i + 1; for (let j = Math.min(P.length - 1, i + 14); j > k; j--) if (this.line(P[i], P[j], 2.4)) { k = j; break; } out.push(P[k]); i = k; } out.shift(); return out;
  }
  line(a, b, r = R0) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7); for (let i = 1; i <= n; i++) if (!this.free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r)) return false; return true; }
  go(x, z, pace) { const p = this.way(x, z); if (!p) return false; this.path = p; this.pace = pace; return true; }
  wander() { const rooms = Object.keys(HAUNTS).filter((r) => r !== this.last).sort((a, b) => (this.said['w' + a] || 0) - (this.said['w' + b] || 0) + (Math.random() - 0.5) * 30); for (const r of rooms) { const [x, z] = HAUNTS[r][Math.floor(Math.random() * HAUNTS[r].length)], b = this.near(x, z, 2.2, 6); if (!b) continue; this.said['w' + r] = this.t; this.last = r; if (this.go(b[0], b[1], WALK)) return; } this.last = null; }

  // ------------------------------------------------------------ what Miko notices
  hiding(P) { for (const h of this.L.hides || []) if (P.x > h[0] - 0.1 && P.x < h[2] + 0.1 && P.z > h[1] - 0.1 && P.z < h[3] + 0.1 && P.y + 1.2 < h[4]) return h; return null; }
  sees() {
    const g = this.game, P = g.player.pos; if (g.player.downed || this.hiding(P)) return 0; const e = this.eye, dx = P.x - e.x, dy = P.y + 0.9 - e.y, dz = P.z - e.z, d = Math.hypot(dx, dy, dz); if (d > 40) return 0; const c = (dx * this.gaze.x + dy * this.gaze.y + dz * this.gaze.z) / d; if (c < 0.62 && !(d < 6 && c > 0.1)) return 0;
    if (!this.L.sight(e.x, e.y, e.z, P.x, P.y + g.player.eye, P.z) && !this.L.sight(e.x, e.y, e.z, P.x, P.y + 0.5, P.z)) return 0; return (1 - d / 46) * (g.player.crouching ? 0.55 : 1) * (g.player.speed2d < 0.6 ? 0.6 : 1) * (g.player.sprinting ? 1.35 : 1);
  }
  /** a noise somewhere: loud 1 is a gun, 0.4 running feet. it only ever makes Miko curious */
  hear(p, loud = 1) { if (this.friend || this.busy) return; const d = Math.hypot(p.x - this.x, p.z - this.z); if (d > 62 * loud || this.dull > 0) return; this.heard = { x: p.x, z: p.z }; if (this.S < 0.5) this.S = Math.min(0.5, this.S + 0.09 * loud * (1.2 - d / 70)); }
  /** a bullet in the fluff */
  annoy(p) { this.annoyed = 0.5; const g = this.game; g.fx.puff(p, new V((Math.random() - 0.5) * 0.6, 0.3, (Math.random() - 0.5) * 0.6), 2); if (!this.friend && !this.busy) { this.dull = 0; this.S = Math.min(0.9, this.S + 0.05); this.heard = { x: g.player.pos.x, z: g.player.pos.z }; } if ((this.said.huff || 0) < this.t) { this.said.huff = this.t + 2.5; g.audio.sniff?.(this.nose, 1); } }
  /** where a shot meets Miko, or null */
  ray(o, d, max) { let best = max, hit = false; const try_ = (m, x, y, z, r) => { _a.set(x * K, y * K, z * K).applyMatrix4(m).sub(o); const b = _a.dot(d), q = _a.lengthSq() - b * b; if (b < 0 || q > r * r) return; const t = b - Math.sqrt(r * r - q); if (t > 0 && t < best) { best = t; hit = true; } }; const J_ = this.J; try_(this.P0, 0, 0.02, -0.06, 0.055 * K); try_(this.P1, 0, -0.03, 0.02, 0.08 * K); try_(this.P1, 0, 0.0, 0.1, 0.07 * K); try_(this.P2, 0, 0.05, 0.03, 0.035 * K); try_(J_[4], 0, 0.012, 0.005, 0.04 * K); try_(J_[4], 0, 0.008, 0.08, 0.022 * K); for (const f of this.feet) { _b.copy(f.p); for (const h of [0.4, 1.4, 2.4, 3.4]) { _a.set(_b.x, _b.y + h, _b.z).sub(o); const b = _a.dot(d), q = _a.lengthSq() - b * b; if (b > 0 && q < 0.16) { const t = b - 0.3; if (t > 0 && t < best) { best = t; hit = true; } } } } return hit ? best : null; }
  get busy() { return this.mode === 'bow' || this.mode === 'leap' || this.mode === 'carry' || this.mode === 'set'; }
  set(mode) { this.mode = mode; this.mt = 0; }

  // ------------------------------------------------------------ one moment
  update(dt) {
    const g = this.game, P = g.player, A = g.audio; this.t += dt; this.mt += dt; this.grid(); this.dull = Math.max(0, this.dull - dt); this.calm = Math.max(0, this.calm - dt); this.annoyed = Math.max(0, this.annoyed - dt);
    const dp = Math.hypot(P.pos.x - this.x, P.pos.z - this.z), hunt = !this.friend && !this.busy && this.calm <= 0 && !P.downed && !g.over && !g.boss.active, hid = this.hiding(P.pos), open = this.island[Math.floor(P.pos.z) * this.W + Math.floor(P.pos.x)] || dp < 24;
    if (P.sprinting && P.onGround && dp < 20) this.hear(P.pos, 0.35);
    let see = 0; if (hunt) { see = this.sees(); if (see > 0) { this.S = Math.min(1, this.S + dt * see * 0.62); this.heard = { x: P.pos.x, z: P.pos.z }; this.seen = 1.2; } else { this.seen = Math.max(0, this.seen - dt); this.S = Math.max(0, this.S - dt * (hid ? 0.2 : 0.085)); } } else if (!this.busy) this.S = Math.max(0, this.S - dt * 0.5);
    const S = this.S; this.stage = this.friend ? 0 : this.busy ? 4 : S > 0.72 ? 3 : S > 0.42 ? 2 : S > 0.12 ? 1 : 0; let want = 0, low = 0.62, look = null, ears = 0, wag = 0.35, bow = 0, gape = 0.22;
    // what Miko is doing
    if (this.mode === 'roam') {
      if (this.stage >= 2 && this.heard && hunt) { this.set('seek'); this.path = []; this.go(this.heard.x, this.heard.z, 5.6); }
      else if (this.stage === 1 && this.heard) { look = this.heard; ears = 1; low = 0.15; want = this.path.length ? WALK * 0.45 : 0; }
      else if (this.pause > 0) { this.pause -= dt; low = 1; look = null; if (this.pause <= 0) this.wander(); } else { want = this.pace || WALK; if (!this.path.length) { this.pause = 2.5 + Math.random() * 2.5; } low = 0.5 + 0.42 * Math.sin(this.t * 0.45); }
    } else if (this.mode === 'seek') { // head down, straight for the last place there was something
      want = see > 0 ? 6 : 5; ears = 1; low = see > 0 ? 0.2 : 0.8; look = this.heard; wag = 0.7; if (see > 0 && this.mt > 0.6) { this.mt = 0; if (dp > 7) this.go(P.pos.x, P.pos.z, 6); } const here = this.heard ? Math.hypot(this.heard.x - this.x, this.heard.z - this.z) : 0;
      if (dp < 9.5 && see > 0) want = 0; if (S >= 1 && hunt) { this.set('bow'); A.bark?.(this.nose); this.say('hunt'); } else if (!this.path.length || here < 5) { want = 0; low = 1; this.sniffT = (this.sniffT || 0) + dt; if (this.sniffT > 4.5) { this.sniffT = 0; this.S = Math.min(this.S, 0.1); this.dull = 9; this.heard = null; this.set('roam'); this.wander(); } } else if (S < 0.08) { this.set('roam'); this.path = []; }
    } else if (this.mode === 'bow') { bow = 1; low = 0.4; wag = 1.6; ears = 1; look = P.pos; gape = 0.8; if (this.mt > 0.75) { this.set('leap'); const a = Math.atan2(P.pos.x - this.x, P.pos.z - this.z), far = Math.max(0, Math.min(15, dp - 4.1)); let d = 0; while (d < far && this.free(this.x + Math.sin(a) * (d + 0.5), this.z + Math.cos(a) * (d + 0.5), 1.2)) d += 0.5; this.jump = { x: this.x, z: this.z, a, d, yaw: this.yaw }; }
    } else if (this.mode === 'leap') { const j = this.jump, u = Math.min(1, this.mt / 0.5); this.x = j.x + Math.sin(j.a) * j.d * u; this.z = j.z + Math.cos(j.a) * j.d * u; this.yaw = j.yaw + wrap(j.a - j.yaw) * Math.min(1, u * 1.6); this.hop = Math.sin(u * Math.PI) * 1.6; low = 0.7 + u * 0.3; gape = 1; ears = 1; look = P.pos; for (const f of this.feet) { this.home(f, f.p); f.p.y += this.hop * (f.front ? 0.9 : 0.6); f.t = 1; f.yaw = this.yaw; }
      if (u >= 1) { this.hop = 0; for (const f of this.feet) this.land(f, 1.3); const q = Math.hypot(P.pos.x - this.nose.x, P.pos.z - this.nose.z), got = !P.downed && !this.hiding(P.pos) && (q < 3.6 || Math.hypot(P.pos.x - this.x, P.pos.z - this.z) < 5) && P.pos.y < 6; if (got) this.grab(); else { this.S = 0.6; this.heard = { x: P.pos.x, z: P.pos.z }; this.dull = 0; this.set('seek'); this.sniffT = 0; } }
    } else if (this.mode === 'carry') { want = TROT; low = 0.12; wag = 1.4; gape = 0.55; ears = 0.3; if (this.mt > 7 || !this.path.length) { this.set('set'); } }
    else if (this.mode === 'set') { low = Math.min(1, this.mt * 2.2); gape = 0.5; wag = 1.2; if (this.mt > 0.75 && this.held) this.drop(); if (this.mt > 1.7) { this.calm = 38; this.S = 0; this.set('roam'); this.pause = 0; this.wander(); } }
    else if (this.mode === 'come') { want = TROT; low = 0.1; wag = 1; ears = 0.6; gape = 0.6; if (!this.path.length) { this.set('eat'); this.arrived?.(); } else if (this.mt > 40) this.set('eat'); }
    else if (this.mode === 'eat' || this.mode === 'stand') { const B = this.bowl, a = Math.atan2(B.x - this.x, B.z - this.z), q = wrap(a - this.yaw); this.yaw += q * Math.min(1, dt * 2.2); wag = 1.3; if (this.mode === 'eat') { low = 1; gape = 0.3 + 0.3 * Math.max(0, Math.sin(this.t * 9)); if ((this.said.eat || 0) < this.t) { this.said.eat = this.t + 0.9; A.crunch?.(this.nose); } } else { low = 0.35 + 0.1 * Math.sin(this.t * 0.7); look = dp < 16 ? P.pos : null; gape = 0.6; } }

    // walking
    if (this.mode !== 'leap') {
      const go = this.path.length && want > 0 ? this.path[0] : null; let turn = 0;
      if (go) { const dx = go[0] - this.x, dz = go[1] - this.z, d = Math.hypot(dx, dz); turn = wrap(Math.atan2(dx, dz) - this.yaw); if (d < (this.path.length > 1 ? 2.2 : 1.1)) this.path.shift(); want *= clamp(1.15 - Math.abs(turn) * 0.95, 0.12, 1); } else { want = 0; if (look && this.mode === 'seek') turn = wrap(Math.atan2(look.x - this.x, look.z - this.z) - this.yaw); if (this.mode === 'bow') turn = wrap(Math.atan2(P.pos.x - this.x, P.pos.z - this.z) - this.yaw); }
      this.speed += (want - this.speed) * Math.min(1, dt * 2.6); const rate = (this.mode === 'carry' || this.mode === 'come' ? 2.4 : 1.5) * (this.mode === 'bow' ? 2.4 : 1); this.dyaw = clamp(turn * 2.4, -rate, rate); this.yaw = wrap(this.yaw + this.dyaw * dt); const nx = this.x + Math.sin(this.yaw) * this.speed * dt, nz = this.z + Math.cos(this.yaw) * this.speed * dt; if (this.free(nx, nz, 1.2) || !this.free(this.x, this.z, 1.2)) { this.x = nx; this.z = nz; } else if (go) { const d = Math.hypot(go[0] - this.x, go[1] - this.z) || 1; this.x += (go[0] - this.x) / d * this.speed * 0.6 * dt; this.z += (go[1] - this.z) / d * this.speed * 0.6 * dt; } this.steps(dt);
    }
    // head, ears, tail
    const ease = (k, v, r) => { this[k] += (v - this[k]) * Math.min(1, dt * r); }; ease('low', low, this.busy ? 6 : 2.4); ease('bow', bow, 7); ease('ears', ears, 5); ease('wag', wag, 3); ease('gape', gape, 5); let th = 0; if (look) th = clamp(wrap(Math.atan2(look.x - this.x, look.z - this.z) - this.yaw), -1.35, 1.35); else th = clamp((this.dyaw || 0) * 0.35, -0.5, 0.5) + 0.3 * Math.sin(this.t * 0.7) * this.low; ease('turnH', th, 3.2);
    if (this.low > 0.75 && (this.sn -= dt) <= 0) { this.sn = 0.9 + Math.random() * 1.2; A.sniff?.(this.nose, clamp(1.2 - dp / 30, 0, 1)); } if ((this.breath -= dt) <= 0) { this.breath = 2.4; if (dp < 18) A.pant?.(this.nose, 1 - dp / 18); }
    this.quake = Math.max(0, this.quake - dt * 2.2); this.L.quake = this.quake; this.pose(dt);
    if (this.held) { P.held = this.hold || (this.hold = new V()); P.held.copy(this.mouth); P.held.y -= 0.9; }
    // big paws move you aside, they do not hurt
    else if (!P.downed && P.pos.y < 2.5) for (const f of this.feet) { if (f.p.y > P.pos.y + 1.5) continue; const dx = P.pos.x - f.p.x, dz = P.pos.z - f.p.z, d = Math.hypot(dx, dz); if (d < 0.75 && d > 1e-3) { P.pos.x += dx / d * (0.75 - d); P.pos.z += dz / d * (0.75 - d); this.L.push(P.pos, 0.36, P.pos.y, 'player'); } }
    if (dp < 34 && open && !this.friend && !this.said.met && (see > 0 || dp < 20)) { this.said.met = 1; if (g.service.once?.('miko')) g.hud.caption('Miko wants to play. Hide under something', 5); }
    g.hud.nose?.(this.friend || this.calm > 0 ? 0 : this.busy ? 1 : S, this.stage);
  }
  say(k) { this.said[k] = (this.said[k] || 0) + 1; }
  grab() { const g = this.game, P = g.player; this.held = true; P.crouching = false; P.sliding = 0; g.weapons.adsT = 0; P.shake(0.4); g.audio.pant?.(this.nose, 1); g.hud.caption('Miko has you', 2.5); let best = null, bd = -1; for (const r of Object.values(HAUNTS)) for (const [x, z] of r) { const b = this.near(x, z, 2.2, 6); if (!b) continue; const d = Math.hypot(b[0] - this.x, b[1] - this.z), s = d > 60 ? 60 - (d - 60) : d; if (s > bd) { bd = s; best = b; } } this.set('carry'); if (!best || !this.go(best[0], best[1], TROT)) this.path = []; }
  drop() {
    const g = this.game, P = g.player, L = this.L; this.held = false; P.held = null; let n = -1, bd = 1e9; for (let i = 0; i < L.N; i++) { if (L.Y[i] > 0.7) continue; const d = Math.hypot(L.X[i] - this.nose.x, L.Z[i] - this.nose.z); if (d < bd && L.dist[i] < 1e8) { bd = d; n = i; } } if (n < 0) for (let i = 0; i < L.N; i++) { if (L.Y[i] > 0.7) continue; const d = Math.hypot(L.X[i] - this.nose.x, L.Z[i] - this.nose.z); if (d < bd) { bd = d; n = i; } }
    if (n >= 0) P.pos.set(L.X[n], L.Y[n], L.Z[n]); P.vel.set(0, 0, 0); P.hp = Math.max(Math.min(P.hp, 20), P.hp - 45); P.lastHit = g.time; P.shake(0.3); g.audio.thud({ x: P.pos.x, y: 0.3, z: P.pos.z }); const lose = Math.min(2000, Math.floor(g.points * 0.1 / 10) * 10); if (lose > 0) g.spend(lose); L.computeFlow(P.pos.x, P.pos.y, P.pos.z); this.say('caught');
  }
  /** supper: from here on Miko is on your side, until you decide to stay */
  come(bowl) { this.friend = true; this.S = 0; if (this.held) this.drop(); this.bowl = bowl; this.set('come'); let best = null, bd = 1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, x = bowl.x + Math.sin(a) * 4.5, z = bowl.z + Math.cos(a) * 4.5, b = this.near(x, z, R0, 1); if (!b) continue; const d = Math.abs(Math.hypot(b[0] - bowl.x, b[1] - bowl.z) - 4.5) * 6 + Math.hypot(b[0] - this.x, b[1] - this.z) * 0.1; if (d < bd) { bd = d; best = b; } } if (!best) best = this.near(bowl.x, bowl.z); if (!best || !this.go(best[0], best[1], TROT)) this.path = []; this.wasFrom = [this.x, this.z]; }
  again() { this.friend = false; this.calm = 30; this.S = 0; this.set('roam'); this.pause = 0; this.wander(); }

  // ------------------------------------------------------------ feet
  home(f, out) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), x = f.x * K * 1.15, z = f.z * K + (f.front ? -0.35 : -0.1); out.set(this.x + c * x + s * z, 0, this.z - s * x + c * z); out.y = Math.max(0, Math.min(1.4, this.L.groundAt(out.x, out.z, 1.35, 0))) + 0.15; return out; }
  steps(dt) {
    const v = this.speed, on = v > 0.6, trot = v > 6.6, beat = v / STRIDE * (trot ? 0.82 : 1), was = this.phase; if (on) this.phase += dt * beat;
    for (const f of this.feet) {
      const w = trot ? (f.when === 0.25 || f.when === 0.5 ? 0.5 : 0) : f.when, crossed = on && Math.floor(this.phase + w) !== Math.floor(was + w); this.home(f, _c); const off = Math.hypot(_c.x - f.p.x, _c.z - f.p.z);
      if (f.t >= 1 && (crossed || (!on && off > 0.7 && !this.feet.some((q) => q !== f && q.t < 0.7)) || off > 4.6)) { f.from.copy(f.p); f.t = 0; f.dur = on ? clamp((trot ? 0.46 : 0.34) / beat, 0.16, 0.62) : 0.34; f.lift = on ? (trot ? 1.3 : 0.95) : 0.55; }
      if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.dur); const rest = (1 - f.t) * f.dur, lead = on ? v * (rest + (trot ? 0.25 : 0.31) / beat) : 0; f.to.copy(_c); f.to.x += Math.sin(this.yaw) * lead; f.to.z += Math.cos(this.yaw) * lead; f.to.y = clamp(this.L.groundAt(f.to.x, f.to.z, 1.35, 0), 0, 1.4) + 0.15; const u = f.t * f.t * (3 - 2 * f.t); f.p.lerpVectors(f.from, f.to, u); f.p.y += Math.sin(Math.PI * Math.min(1, f.t * 1.04)) * f.lift; f.yaw = this.yaw; if (f.t >= 1) { f.p.copy(f.to); this.land(f, on ? 1 : 0.5); } }
    }
  }
  /** a paw comes down: you feel it, the dust jumps, and whoever stood there is flat */
  land(f, k) {
    const g = this.game, d = Math.hypot(g.player.pos.x - f.p.x, g.player.pos.z - f.p.z), n = clamp(1 - d / 40, 0, 1); if (n > 0.03) { g.audio.stomp({ x: f.p.x, y: 0.4, z: f.p.z }); g.player.shake(0.24 * n * n * k); } this.quake = Math.min(1, this.quake + 0.5 * k * n);
    if (d < 24 && k > 0.4) for (let i = 0; i < 4; i++) { const a = i * 1.571 + this.t; g.fx.puff(_a.set(f.p.x + Math.cos(a) * 0.5, f.p.y, f.p.z + Math.sin(a) * 0.5), new V(Math.cos(a) * 0.9, 0.05, Math.sin(a) * 0.9), 1); }
    for (const z of g.zombies.list) if (!z.dead && z.kind !== 'boss' && z.y < 1.6 && Math.hypot(z.x - f.p.x, z.z - f.p.z) < 1.55) { g.zombies.kill(z, 'body', { flat: true, nuke: true, dir: new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)) }); g.addPoints(20); this.crushed = (this.crushed || 0) + 1; }
  }

  // ------------------------------------------------------------ the pose: spine first, then legs reach for the feet that are already down
  set_(i, m, inv = null) { if (inv) _n.multiplyMatrices(m, inv); else _n.copy(m); _n.toArray(this.rig.boneMatrices, i * 16); this.J[i].copy(m); }
  rot(out, base, x, y, z, rx, ry = 0, rz = 0, s = null) { _m.compose(_a.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), s || ONE); return out.multiplyMatrices(base, _m); }
  seg(i, A, B, len, side) { _y.subVectors(A, B); const l = _y.length() || 1; _y.divideScalar(l); _x.copy(side).addScaledVector(_y, -side.dot(_y)).normalize(); _z.crossVectors(_x, _y); _n.makeBasis(_x, _y, _z); const e = _n.elements, k = l / len; e[4] *= k; e[5] *= k; e[6] *= k; _n.setPosition(A); _n.toArray(this.rig.boneMatrices, i * 16); }
  bend(A, F, a, b, dir, out) { _y.subVectors(F, A); const d = _y.length(), m = Math.min(d, (a + b) * 0.998); _y.divideScalar(d || 1); const x = (a * a - b * b + m * m) / (2 * m), h = Math.sqrt(Math.max(0, a * a - x * x)); _x.copy(dir).addScaledVector(_y, -dir.dot(_y)).normalize(); return out.copy(A).addScaledVector(_y, x * (d / m)).addScaledVector(_x, h); }
  pose() {
    const L = this.low, t = this.t, k = clamp(this.speed / WALK, 0, 1.6), w = this.phase * 6.28319, W = this.root0 || (this.root0 = new M4()), P0 = this.P0 || (this.P0 = new M4()), P1 = this.P1 || (this.P1 = new M4()), P2 = this.P2 || (this.P2 = new M4()), P3 = this.P3 || (this.P3 = new M4()), T = this.T || (this.T = new M4()), T2 = this.T2 || (this.T2 = new M4());
    let fy = 0; for (const f of this.feet) fy += Math.max(0, f.p.y - 0.15 - (f.t < 1 ? 9 : 0)); fy *= 0.25; this.y += (fy - this.y) * 0.08; const down = smt(0.55, 1, L), ride = this.y + this.hop + H - down * 0.9 - this.bow * 1.1 + Math.sin(w * 2) * 0.13 * k + Math.sin(t * 1.7) * 0.04, side = Math.sin(w) * 0.13 * Math.min(1, k), pitch = down * 0.24 + this.bow * 0.42 - (this.hop > 0 ? 0.12 : 0);
    W.compose(_a.set(this.x + Math.cos(this.yaw) * side, ride, this.z - Math.sin(this.yaw) * side), _q.setFromEuler(_e.set(pitch, this.yaw, Math.sin(w) * 0.035 * Math.min(1, k), 'YXZ')), ONE);
    const br = 1 + Math.sin(t * (2.4 + k * 1.4)) * 0.016, bd = clamp((this.dyaw || 0) * 0.16, -0.22, 0.22);
    this.rot(P0, W, 0, 0, -0.1 * K, Math.sin(w * 2 + 1) * 0.02 * k, -bd, Math.sin(w) * 0.05 * k); this.set_(0, P0, this.inv[0]); this.rot(P1, W, 0, 0, 0.02 * K, 0, bd, -Math.sin(w) * 0.03 * k, _b.set(br, br, 1)); this.set_(1, P1, this.inv[1]);
    const th = this.turnH, nod = Math.sin(w * 2 + 0.6) * 0.05 * k, sh = this.annoyed > 0 ? Math.sin(this.annoyed * 60) * this.annoyed * 0.9 : 0; // neck: up and alert at 0, to the floor at 1
    this.rot(P2, P1, 0, NP[1] * K, (NP[0] - 0.02) * K, -0.1 + L * 1.55 + nod, th * 0.45); this.set_(2, P2, this.inv[2]); this.rot(P3, P2, 0, 0.12 * ND[1] * K, 0.12 * ND[0] * K, 0.02 + L * 0.42 - nod, th * 0.35); this.set_(3, P3, this.inv[3]);
    const hp = 0.12 - L * (1.02 - down * 0.18) - pitch * 0.6 + (this.sn > 0.6 && L > 0.7 ? Math.sin(t * 22) * 0.03 : 0); this.rot(T, P3, 0, 0.05 * ND[1] * K, 0.05 * ND[0] * K, hp, th * 0.35, sh + (this.mode === 'stand' || this.stage === 1 ? 0.2 * Math.sin(t * 0.9) : 0)); this.set_(4, T);
    this.rot(T2, T, 0, -0.0095 * K, 0.012 * K, 0.05 + this.gape * (0.34 + 0.06 * Math.sin(t * 7))); this.set_(5, T2);
    for (const s of [-1, 1]) this.rot(T2, T, s * 0.0235 * K, 0.0385 * K, -0.026 * K, -1.35 + this.ears * 1.15 + Math.sin(t * 3.1 + s) * 0.04 + (this.stage === 1 && s > 0 ? Math.sin(t * 5) * 0.12 : 0), s * 0.35 * (1 - this.ears), -s * (0.62 - this.ears * 0.3)), this.set_(s < 0 ? 6 : 7, T2);
    this.nose.set(0, 0.0085 * K, 0.12 * K).applyMatrix4(T); this.mouth.set(0, -0.012 * K, 0.105 * K).applyMatrix4(T); this.eye.set(0, 0.03 * K, 0.04 * K).applyMatrix4(T); this.gaze.set(0, 0.12, 1).transformDirection(T); // the eyes look a little up from the nose
    { let base = P0; const wg = Math.sin(t * (5 + this.wag * 5)) * 0.32 * this.wag; for (let i = 0; i < 4; i++) { const m = this['t' + i] || (this['t' + i] = new M4()); this.rot(m, base, 0, i ? 0 : 0.042 * K, i ? -0.075 * K : (-0.226 + 0.1) * K, i ? 0.16 + this.wag * 0.1 : -1.0 + this.wag * 0.55 + this.bow * 0.5, wg * (i ? 0.55 : 1)); this.set_(8 + i, m, this.inv[8 + i]); base = m; } }
    const sx = Math.cos(this.yaw), sz = -Math.sin(this.yaw), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), sideV = this.sv || (this.sv = new V()), fw = this.fw || (this.fw = new V()), A = this.va || (this.va = new V()), E = this.ve || (this.ve = new V()), Q = this.vq || (this.vq = new V()); sideV.set(sx, 0, sz);
    this.feet.forEach((f, i) => { const j = i < 2 ? 12 + i * 3 : 18 + (i - 2) * 4, air = f.t < 1 ? Math.sin(Math.PI * f.t) : 0;
      if (f.front) { A.set(f.x * K, -0.028 * K, (0.112 - 0.02) * K).applyMatrix4(P1); Q.copy(f.p); this.bend(A, Q, A_ * K, B_ * K, fw.set(-fx, 0.1, -fz), E); this.seg(j, A, E, A_ * K, sideV); this.seg(j + 1, E, Q, B_ * K, sideV); }
      else { A.set(f.x * K, 0.012 * K, (-0.155 + 0.1) * K).applyMatrix4(P0); Q.set(f.p.x - fx * (0.022 + air * 0.045) * K, f.p.y + (M_ - air * 0.012) * K, f.p.z - fz * (0.022 + air * 0.045) * K); this.bend(A, Q, T_ * K, S_ * K, fw.set(fx, 0.15, fz), E); this.seg(j, A, E, T_ * K, sideV); this.seg(j + 1, E, Q, S_ * K, sideV); this.seg(j + 2, Q, f.p, M_ * K, sideV); }
      _m.compose(f.p, _q.setFromEuler(_e.set(air * 0.75, f.yaw, 0, 'YXZ')), ONE); _m.toArray(this.rig.boneMatrices, (f.front ? j + 2 : j + 3) * 16);
      _m.compose(_a.set(f.p.x, 0.17, f.p.z), _q.identity(), _b.set(2.2 - air * 0.8, 1, 2.2 - air * 0.8)); this.shade.setMatrixAt(i, _m); });
    this.mesh.boundingSphere.center.set(this.x, 5, this.z);
    _m.compose(_a.set(this.x + fx * 0.6, 0.165, this.z + fz * 0.6), _q.setFromAxisAngle(UP, this.yaw), _b.set(6.4, 1, 13)); this.shade.setMatrixAt(4, _m); this.shade.instanceMatrix.needsUpdate = true;
  }
}
