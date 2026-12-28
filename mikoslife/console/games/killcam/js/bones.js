// Skeletons: what everyone is in the Catacombs. Real bones built by hand round the same joints as people.js, one mesh, one draw call,
// with a hat, a scarf and boots left on, and a small light in the ribs in the colour of the side.
import * as THREE from 'three';
import { BODIES, JOINTS } from './people.js';

const V3 = THREE.Vector3, Qn = THREE.Quaternion, TAU = Math.PI * 2, UP = new V3(0, 1, 0);
export const BONE = '#efe3c6'; // drawn.js knows this colour and draws a hand of bones for it
const PALE = '#f7eed8', AGED = '#d9c69c', DARK = '#120d12';
export const isBone = (world) => !!(world && world.layout && world.layout.bones);
// what they still wear. Everything else was lost
export const LOOKS = [
  { body: 'm', p: 'boots helmet scarf' }, { body: 'm', p: 'boots cap scarf kneepads' }, { body: 'f', p: 'boots beanie scarf' }, { body: 'm', p: 'boots capback headset scarf' }, { body: 'm', p: 'boots hoodup' }, { body: 'f', p: 'boots cap scarf headset' }, { body: 'm', p: 'boots beanie scarf kneepads' },
];
export const dressBones = (look, col) => { const c = new THREE.Color(col), d = `#${c.clone().multiplyScalar(0.55).getHexString()}`; return { body: look.body, p: look.p, c: { top: col, head: col, trim: col, gear: d, strap: '#2a2226', legs: '#2c2730', boot: '#2a2226', white: '#cbb98f', skin: BONE, glove: BONE } }; };

const cache = new Map();
function bones(body) { // in the pose the body was modelled in: [geometry, joint, colour]
  if (cache.has(body)) return cache.get(body);
  let own = 0; const B = BODIES[body].joints, at = (n) => new V3(...B[n]), L = [], put = (g, j, c, part = j === 'head' ? 'skull' : ++own) => L.push([g, JOINTS.indexOf(j), c, part]), H = at('hips'), Cc = at('chest'), hd = at('head'), k = body === 'f' ? 0.9 : 1;
  const long = (a, b, r, j, c = BONE, e0 = 1.75, e1 = 1.75) => { const d = b.clone().sub(a), l = d.length(), p = [[0, -r * 0.8], [r * e0 * 0.9, -r * 0.3], [r * e0, r * 0.6], [r * 1.1, r * 2.8], [r * 0.86, l * 0.5], [r * 1.1, l - r * 2.8], [r * e1, l - r * 0.6], [r * e1 * 0.9, l + r * 0.3], [0, l + r * 0.8]].map(([x, y]) => new THREE.Vector2(x, y)); put(new THREE.LatheGeometry(p, 8).applyQuaternion(new Qn().setFromUnitVectors(UP, d.normalize())).translate(a.x, a.y, a.z), j, c); };
  const ball = (x, y, z, a, b, c, j, col = BONE, turn = null, n = 10) => { const g = new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(a, b, c); if (turn) g.applyQuaternion(new Qn().setFromEuler(new THREE.Euler(...turn))); put(g.translate(x, y, z), j, col); };
  const tube = (pts, r, j, c = BONE, n = 9, m = 5) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, m), j, c);
  // arms and legs
  for (const [s, q] of [['R', 1], ['L', -1]]) {
    const u = at(`ua${s}`), f = at(`fa${s}`), h = at(`ha${s}`), th = at(`th${s}`), sh = at(`sh${s}`), ft = at(`ft${s}`), side = new V3(0, 0, 0.014);
    long(u, f, 0.0175 * k, `ua${s}`); long(f.clone().add(side), h.clone().addScaledVector(side, 0.8), 0.0125 * k, `fa${s}`); long(f.clone().sub(side), h.clone().addScaledVector(side, -0.8), 0.011 * k, `fa${s}`, AGED);
    long(th, sh, 0.0225 * k, `th${s}`); long(sh, ft, 0.019 * k, `sh${s}`); long(sh.clone().add(new V3(q * 0.026, -0.03, 0.012)), ft.clone().add(new V3(q * 0.022, 0.02, 0.008)), 0.009 * k, `sh${s}`, AGED); ball(sh.x, sh.y + 0.01, sh.z - 0.032, 0.022, 0.026, 0.014, `sh${s}`, PALE);
    // collarbone, shoulder blade, half a pelvis
    tube([new V3(q * 0.018, u.y + 0.008, -0.085), new V3(q * 0.09, u.y + 0.034, -0.072), new V3(u.x, u.y + 0.022, u.z)], 0.0105, 'chest', BONE, 7); ball(q * 0.095 * k, u.y - 0.07, 0.092, 0.05, 0.075, 0.012, 'chest', AGED, [0.12, q * 0.35, q * 0.2]);
    ball(q * 0.078 * k, H.y + 0.028, H.z + 0.02, 0.07 * k, 0.075, 0.022, 'hips', BONE, [0.25, q * -0.75, q * -0.35]); put(new THREE.TorusGeometry(0.032, 0.0125, 6, 12).applyQuaternion(new Qn().setFromEuler(new THREE.Euler(0.2, q * 0.5, 0))).translate(q * 0.042, H.y - 0.052, H.z - 0.035), 'hips', AGED);
  }
  ball(0, H.y + 0.02, H.z + 0.065, 0.036, 0.055, 0.022, 'hips', AGED);
  // the back: one block after another, and what sticks out of each
  const top = hd.y - 0.01, n = 15; for (let i = 0; i < n; i++) { const y = H.y + 0.06 + (top - H.y - 0.06) * i / (n - 1), t = (y - H.y) / (top - H.y), z = 0.052 + Math.sin(t * Math.PI * 1.7 + 0.5) * -0.028 - (t > 0.8 ? (t - 0.8) * 0.3 : 0), r = 0.026 - t * 0.008, j = y < at('spine').y ? 'hips' : y < Cc.y ? 'spine' : 'chest'; put(new THREE.CylinderGeometry(r, r * 1.1, 0.021, 8).translate(0, y, z), j, i % 2 ? BONE : PALE); L[L.length - 1][3] = `v${i}`; ball(0, y - 0.004, z + r + 0.008, 0.007, 0.009, 0.014, j, AGED, null, 6); L[L.length - 1][3] = `v${i}`; }
  // ribs, and the bone they meet at
  const sy = B.uaR[1] - 0.02, W = [0.078, 0.108, 0.127, 0.137, 0.139, 0.133, 0.118]; W.forEach((w0, i) => { const w = w0 * k, y = sy - i * 0.0345, front = i < 6, dz = [0.078, 0.098, 0.112, 0.118, 0.12, 0.114, 0.095][i] * k; for (const q of [1, -1]) tube([new V3(q * 0.014, y + 0.02, 0.062), new V3(q * w * 0.62, y + 0.022, 0.082), new V3(q * w, y - 0.004, 0.012), new V3(q * w * 0.86, y - 0.028, -dz * 0.62), new V3(q * (front ? 0.02 : w * 0.6), y - (front ? 0.034 - i * 0.002 : 0.04), -dz)], 0.0098 - i * 0.0004, 'chest', i % 2 ? PALE : BONE, 9, 5); });
  put(new THREE.CylinderGeometry(0.021, 0.013, 0.17, 7).scale(1, 1, 0.5).rotateX(-0.16).translate(0, sy - 0.105, -0.103 * k), 'chest', PALE);
  // the skull: big and round, with a small jaw that sits still
  const y0 = hd.y + 0.122, z0 = hd.z - 0.012; ball(0, y0, z0, 0.096, 0.099, 0.113, 'head', PALE, null, 18); ball(0, y0 - 0.055, z0 - 0.052, 0.072, 0.045, 0.062, 'head', PALE, null, 14);
  for (const q of [1, -1]) { ball(q * 0.057, y0 - 0.052, z0 - 0.078, 0.026, 0.017, 0.026, 'head', BONE, [0, q * 0.4, q * 0.3]); ball(q * 0.0385, y0 - 0.013, z0 - 0.0905, 0.0285, 0.0315, 0.02, 'head', DARK, [0.05, q * -0.32, q * -0.12], 14); ball(q * 0.0385, y0 - 0.012, z0 - 0.1085, 0.0105, 0.0125, 0.006, 'head', 'EYE', [0.05, q * -0.32, 0], 10); ball(q * 0.0065, y0 - 0.0475, z0 - 0.1125, 0.0058, 0.0105, 0.005, 'head', DARK, [0, 0, q * 0.42], 7); }
  put(new THREE.CylinderGeometry(0.052, 0.04, 0.036, 12).scale(1, 1, 1.02).translate(0, y0 - 0.127, z0 - 0.052), 'head', BONE, 'jaw'); ball(0, y0 - 0.083, z0 - 0.06, 0.05, 0.012, 0.052, 'head', PALE, null, 12);
  // a mouth drawn as one line and a few teeth
  const arc = (r, y, a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = a0 + (a1 - a0) * i / 8; return new V3(Math.sin(a) * r, y + Math.abs(Math.sin(a)) * 0.011, z0 - 0.055 - Math.cos(a) * r * 1.06); }); tube(arc(0.0525, y0 - 0.1035, -1.15, 1.15), 0.0034, 'head', DARK, 16, 4); for (let i = -3; i <= 3; i++) { const a = i * 0.27; put(new THREE.BoxGeometry(0.0028, 0.021, 0.0035).rotateY(-a).translate(Math.sin(a) * 0.0528, y0 - 0.103 + Math.abs(Math.sin(a)) * 0.011, z0 - 0.055 - Math.cos(a) * 0.0565), 'head', DARK); }
  // the light that keeps them going
  ball(0, sy - 0.11, -0.012, 0.042, 0.048, 0.042, 'chest', 'HEART', null, 12); L[L.length - 1][3] = 'heart';
  let nv = 0, ni = 0; for (const [g] of L) { nv += g.attributes.position.count; ni += g.index.count; } const o = { nv, ni, pos: new Float32Array(nv * 3), nor: new Int8Array(nv * 4), si: new Uint8Array(nv * 4), sw: new Uint8Array(nv * 4), idx: new Uint32Array(ni), part: [], col: [] }; let v = 0, q = 0;
  for (const [g, j, c, pt] of L) { const m = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array; o.pos.set(P, v * 3); for (let i = 0; i < m; i++) { for (let a = 0; a < 3; a++) o.nor[(v + i) * 4 + a] = Math.round(N[i * 3 + a] * 127); o.si[(v + i) * 4] = j; o.sw[(v + i) * 4] = 255; } for (let i = 0; i < I.length; i++) o.idx[q + i] = I[i] + v; o.col.push([v, m, c]); o.part.push([v, m, pt, j]); v += m; q += I.length; g.dispose(); }
  cache.set(body, o); return o;
}
/** give a body its bones. It keeps the few clothes it was built with */
export function boned(P, body, col) {
  const g = P.mesh.geometry, A = g.attributes, o = bones(body), n = A.position.count, m = n + o.nv, G = new THREE.BufferGeometry(), join = (T, a, b, s, norm) => { const r = new T(m * s); r.set(a); r.set(b, n * s); return new THREE.BufferAttribute(r, s, norm); };
  const c = new Float32Array(o.nv * 3), k = new THREE.Color(), t = new THREE.Color(col), hsl = {}; t.getHSL(hsl); const glow = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.2), 0.62); for (const [v, l, name] of o.col) { if (name === 'EYE' || name === 'HEART') k.copy(glow).multiplyScalar(name === 'EYE' ? 3.2 : 2.2); else k.set(name); for (let i = v; i < v + l; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } }
  G.setAttribute('position', join(Float32Array, A.position.array, o.pos, 3)); G.setAttribute('normal', join(Int8Array, A.normal.array, o.nor, 4, true)); G.setAttribute('skinIndex', join(Uint8Array, A.skinIndex.array, o.si, 4)); G.setAttribute('skinWeight', join(Uint8Array, A.skinWeight.array, o.sw, 4, true)); G.setAttribute('color', join(Float32Array, A.color.array, c, 3));
  const I = new Uint32Array(g.index.count + o.ni); I.set(g.index.array); for (let i = 0; i < o.ni; i++) I[g.index.count + i] = o.idx[i] + n; G.setIndex(new THREE.BufferAttribute(I, 1)); P.mesh.geometry = G; P.bone = true; return P;
}
/** one loose skull, about 20 cm, its middle at the origin, looking to -z */
let skullG = null;
export function skullGeometry() {
  if (skullG) return skullG.clone(); const P = [], N = [], K = [], c = new THREE.Color(), add = (g, col) => { c.set(col); const q = g.index ? g.toNonIndexed() : g; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) K.push(c.r, c.g, c.b); }, b = (x, y, z, w, h, d, col, n = 8) => add(new THREE.SphereGeometry(1, n, Math.round(n * 0.75)).scale(w, h, d).translate(x, y, z), col);
  b(0, 0.02, 0.01, 0.088, 0.09, 0.1, '#f0dcb0', 10); b(0, -0.045, -0.045, 0.056, 0.042, 0.05, '#e0c494', 8); for (const q of [1, -1]) { b(q * 0.036, 0.004, -0.08, 0.028, 0.031, 0.022, DARK, 8); b(q * 0.052, -0.024, -0.062, 0.022, 0.014, 0.024, '#f0dcb0', 6); } b(0, -0.03, -0.094, 0.009, 0.013, 0.009, DARK, 5); add(new THREE.BoxGeometry(0.06, 0.004, 0.012).translate(0, -0.061, -0.086), DARK);
  skullG = new THREE.BufferGeometry(); skullG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); skullG.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); skullG.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return skullG.clone();
}

// ---------------------------------------------------------------- after the last hit
// "there bones all fall down and break into individual bone pieces and fall down on the ground". The same bones, each on its own: seventy pieces with a
// joint each, so it is still one mesh. Every piece is thrown, bounces twice and comes to lie on its flat side. All of it is worked out the moment the shot
// lands, as a path over time, so a replay can run it slowly and it falls the same way again.
const ONE = new V3(1, 1, 1), sets = new Map();
/** the finger bones: only there once the hand comes apart */
function fingers(B) { const L = []; for (const s of ['R', 'L']) { const h = new V3(...B[`ha${s}`]), d = h.clone().sub(new V3(...B[`fa${s}`])).normalize(), j = JOINTS.indexOf(`ha${s}`); for (let i = 0; i < 5; i++) { const l = 0.052 - Math.abs(i - 2) * 0.006, a = h.clone().addScaledVector(d, 0.035).add(new V3(0, 0, (i - 2) * 0.016)); L.push([new THREE.CylinderGeometry(0.0062, 0.0074, l, 6).applyQuaternion(new Qn().setFromUnitVectors(UP, d)).translate(a.x + d.x * 0.03, a.y + d.y * 0.03, a.z), j, i % 2 ? PALE : BONE]); } } return L; }
/** which piece every point belongs to, and each piece's middle, size and the way it lies flat */
function pieces(G, nCloth, body) {
  const key = body + nCloth; if (sets.has(key)) return sets.get(key); const o = bones(body), B = BODIES[body].joints, F = fingers(B), n = G.attributes.position.count, nf = F.reduce((a, [g]) => a + g.attributes.position.count, 0), of = new Uint8Array(n + nf), list = [], ids = new Map();
  const id = (name, j) => { if (!ids.has(name)) { ids.set(name, list.length); list.push({ name, j }); } return ids.get(name); }, P = G.attributes.position.array, si = G.attributes.skinIndex.array, sw = G.attributes.skinWeight.array;
  // what they wear comes off in whole pieces: the hat, the scarf, a boot each, a kneepad each
  for (let i = 0; i < nCloth; i++) { let b = 0; for (let k = 1; k < 4; k++) if (sw[i * 4 + k] > sw[i * 4 + b]) b = k; const j = si[i * 4 + b], nm = JOINTS[j], s = /R$/.test(nm) ? 'R' : 'L', y = P[i * 3 + 1]; of[i] = nm === 'head' ? id('hat', j) : /^(ft|sh|th)/.test(nm) ? (y < 0.34 ? id('boot' + s, JOINTS.indexOf('ft' + s)) : id('pad' + s, JOINTS.indexOf('sh' + s))) : id('scarf', JOINTS.indexOf('chest')); }
  for (const [v, m, pt, j] of o.part) { const q = id('b' + pt, j); of.fill(q, nCloth + v, nCloth + v + m); }
  let v = n; F.forEach(([g, j], i) => { const m = g.attributes.position.count; of.fill(id('f' + i, j), v, v + m); v += m; });
  // one long array of points, then each piece's own axes (longest, middle, flattest)
  const A = new Float32Array((n + nf) * 3); A.set(P); v = n; for (const [g] of F) { A.set(g.attributes.position.array, v * 3); v += g.attributes.position.count; }
  const N = list.length, c = Array.from({ length: N }, () => [0, 0, 0, 0]), C = Array.from({ length: N }, () => [0, 0, 0, 0, 0, 0]); for (let i = 0; i < of.length; i++) { const q = c[of[i]]; for (let a = 0; a < 3; a++) q[a] += A[i * 3 + a]; q[3]++; } for (const q of c) for (let a = 0; a < 3; a++) q[a] /= q[3];
  for (let i = 0; i < of.length; i++) { const q = c[of[i]], m = C[of[i]], x = A[i * 3] - q[0], y = A[i * 3 + 1] - q[1], z = A[i * 3 + 2] - q[2]; m[0] += x * x; m[1] += x * y; m[2] += x * z; m[3] += y * y; m[4] += y * z; m[5] += z * z; }
  const mul = (m, u) => new V3(m[0] * u.x + m[1] * u.y + m[2] * u.z, m[1] * u.x + m[3] * u.y + m[4] * u.z, m[2] * u.x + m[4] * u.y + m[5] * u.z);
  list.forEach((p, i) => { const m = C[i]; let a = new V3(0.31, 0.83, 0.47); for (let k = 0; k < 24; k++) a = mul(m, a).normalize(); let b = new V3(0.7, -0.2, 0.6); for (let k = 0; k < 24; k++) { b.addScaledVector(a, -b.dot(a)); b = mul(m, b).normalize(); } b.addScaledVector(a, -b.dot(a)).normalize(); const t = new V3().crossVectors(a, b); p.c = new V3(c[i][0], c[i][1], c[i][2]); p.q = new Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, t)); p.h = [0, 0, 0]; p.ax = [a, b, t]; });
  const d = new V3(); for (let i = 0; i < of.length; i++) { const p = list[of[i]]; d.fromArray(A, i * 3).sub(p.c); for (let a = 0; a < 3; a++) p.h[a] = Math.max(p.h[a], Math.abs(d.dot(p.ax[a]))); }
  const inv = list.map((p) => new THREE.Matrix4().compose(p.c, p.q, ONE).invert()), r = { of, list, inv, F, nf, A }; sets.set(key, r); return r;
}
/** the pile a skeleton leaves. P: its body, already boned; mat: the same paint */
export function wreck(P, body, nCloth) {
  const G = P.mesh.geometry, S = pieces(G, nCloth, body), n = G.attributes.position.count, m = n + S.nf, g = new THREE.BufferGeometry(), nor = new Int8Array(m * 4), col = new Float32Array(m * 3), si = new Uint8Array(m * 4), sw = new Uint8Array(m * 4); nor.set(G.attributes.normal.array); col.set(G.attributes.color.array);
  let v = n, extra = 0; const k = new THREE.Color(); for (const [f, , c] of S.F) { const N = f.attributes.normal.array, l = f.attributes.position.count; k.set(c); for (let i = 0; i < l; i++) { for (let a = 0; a < 3; a++) nor[(v + i) * 4 + a] = Math.round(N[i * 3 + a] * 127); col[(v + i) * 3] = k.r; col[(v + i) * 3 + 1] = k.g; col[(v + i) * 3 + 2] = k.b; } v += l; extra += f.index.count; }
  for (let i = 0; i < m; i++) { si[i * 4] = S.of[i]; sw[i * 4] = 255; } const ix = new Uint32Array(G.index.count + extra); ix.set(G.index.array); let q = G.index.count; v = n; for (const [f] of S.F) { const I = f.index.array; for (let i = 0; i < I.length; i++) ix[q + i] = I[i] + v; q += I.length; v += f.attributes.position.count; }
  g.setAttribute('position', new THREE.BufferAttribute(S.A, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const joints = S.list.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }), mesh = new THREE.SkinnedMesh(g, P.mesh.material), root = new THREE.Group(); root.add(...joints, mesh); mesh.bind(new THREE.Skeleton(joints, S.inv), new THREE.Matrix4()); mesh.castShadow = true; mesh.frustumCulled = false; root.visible = false;
  let way = null; const J = JOINTS.map((nm) => P.J[nm]), jm = JOINTS.map(() => new THREE.Matrix4()), w0 = P.mesh.skeleton.boneInverses, _p = new V3(), _q = new Qn(), _a = new V3(), _m = new THREE.Matrix4(), FALL = 9.8;
  /* the moment it is hit: dx dz the way the shot went in its own space */
  const start = (dx, dz, head, seed) => {
    let sd = Math.abs(Math.floor(seed * 977)) % 99991 + 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, r = () => R() * 2 - 1; P.root.updateMatrixWorld(true); _m.copy(P.root.matrixWorld).invert(); J.forEach((b, i) => jm[i].multiplyMatrices(_m, b.matrixWorld).multiply(w0[i]));
    const hy = head ? 1.55 : 1.18; way = S.list.map((p, i) => {
      const at = new THREE.Matrix4().multiplyMatrices(jm[p.j], new THREE.Matrix4().compose(p.c, p.q, ONE)), P0 = new V3(), Q0 = new Qn(); at.decompose(P0, Q0, new V3()); const rolls = p.name === 'bskull', tiny = p.h[0] < 0.03, near = Math.exp(-Math.abs(P0.y - hy) * 2.6), out = _p.set(P0.x - J[0].position.x, 0, P0.z - J[0].position.z), ol = out.length() || 1;
      // the hit runs through it: what was struck flies, the rest has nothing left to hold it up. The skull thinks about it for a moment
      const t0 = rolls ? (head ? 0.02 : 0.3) : p.name === 'hat' ? (head ? 0.02 : 0.36) : 0.03 + (1 - near) * 0.16 + R() * 0.05, push = 0.5 + near * (1.7 + R() * 1.3), V = new V3(dx * push + out.x / ol * (0.5 + R() * 1.3) + r() * 0.6, (rolls || p.name === 'hat' ? (head ? 2.7 : 0.25) : near * (0.7 + R() * 1.9)) + R() * 0.35, dz * push + out.z / ol * (0.5 + R() * 1.3) + r() * 0.45); if (rolls) { V.x *= 0.75; V.z *= 0.75; }
      const segs = [], low = Math.max(0.006, p.h[2]), mid = Math.min(p.h[1], 0.08) * 0.8 + 0.004; let pt = P0.clone(), qt = Q0.clone(), vt = V, t = t0, ax = new V3(r(), r() * 0.5, r()).normalize(), sp = (tiny ? 16 : 7) * (0.4 + R()) + near * 5; const e = rolls ? 0.42 : 0.34;
      for (let b = 0; b < 3; b++) { const floor = b === 2 ? low : Math.max(low, mid), h = Math.max(0, pt.y - floor), d = (vt.y + Math.sqrt(vt.y * vt.y + 2 * FALL * h)) / FALL; segs.push({ t, d, p: pt.clone(), v: vt.clone(), q: qt.clone(), ax: ax.clone(), sp }); const vy = vt.y - FALL * d; pt = new V3(pt.x + vt.x * d, floor, pt.z + vt.z * d); qt = new Qn().setFromAxisAngle(ax, sp * d).multiply(qt); vt = new V3(vt.x * 0.6 + r() * 0.12, Math.min(2.4, -vy * e), vt.z * 0.6 + r() * 0.12); t += d; if (rolls) { ax = new V3(vt.z, 0, -vt.x).normalize(); sp = Math.hypot(vt.x, vt.z) / 0.1; } else { ax = new V3(r(), r() * 0.4, r()).normalize(); sp *= 0.55; } if (vt.y < 0.35 && b < 2) { b = 1; if (vt.y < 0.2) break; } }
      // how it comes to rest: on its flat side, as near as it can to the way it was turning
      const a = new V3(1, 0, 0).applyQuaternion(qt), up = new V3(0, 0, 1).applyQuaternion(qt).y < 0 ? -1 : 1; a.y = 0; if (a.lengthSq() < 0.02) a.set(Math.cos(sd), 0, Math.sin(sd)); a.normalize(); const z = new V3(0, up, 0), y = new V3().crossVectors(z, a), flat = new Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, y, z));
      return { segs, end: t, p: pt, v: vt, q: qt, flat, low: low + (rolls ? 0 : (i % 6) * 0.004), rolls, heart: p.name === 'bheart', ax, i }; });
  };
  const at = (t) => { for (const w of way) { const b = joints[w.i]; let s = 1; if (w.heart) s = Math.max(0.001, 1 - Math.max(0, t - 0.12) * 1.6);
    if (t >= w.end) { const u = t - w.end, k = (1 - Math.exp(-5 * u)) / 5, f = Math.min(1, u / 0.2), g2 = f * f * (3 - 2 * f); _p.set(w.p.x + w.v.x * k, w.p.y + (w.low - w.p.y) * g2, w.p.z + w.v.z * k); if (w.rolls) _q.setFromAxisAngle(_a.set(w.v.z, 0, -w.v.x).normalize(), Math.hypot(w.v.x, w.v.z) * k / 0.1).multiply(w.q); else _q.copy(w.q).slerp(w.flat, g2); }
    else { let g3 = w.segs[0]; for (const q3 of w.segs) if (t >= q3.t) g3 = q3; const u = Math.max(0, t - g3.t); _p.set(g3.p.x + g3.v.x * u, g3.p.y + g3.v.y * u - FALL / 2 * u * u, g3.p.z + g3.v.z * u); _q.setFromAxisAngle(g3.ax, g3.sp * u).multiply(g3.q); if (t < w.segs[0].t) _p.x += Math.sin(t * 190 + w.i) * 0.006; }
    b.matrix.compose(_p, _q, _a.setScalar(s)); b.matrixWorldNeedsUpdate = true; } };
  return { root, start, at, pieces: S.list.length, ready: () => !!way, clear() { way = null; root.visible = false; }, dispose() { root.removeFromParent(); g.dispose(); mesh.skeleton.dispose(); } };
}
