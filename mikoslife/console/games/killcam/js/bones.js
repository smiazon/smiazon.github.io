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
  const B = BODIES[body].joints, at = (n) => new V3(...B[n]), L = [], put = (g, j, c) => L.push([g, JOINTS.indexOf(j), c]), H = at('hips'), Cc = at('chest'), hd = at('head'), k = body === 'f' ? 0.9 : 1;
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
  const top = hd.y - 0.01, n = 15; for (let i = 0; i < n; i++) { const y = H.y + 0.06 + (top - H.y - 0.06) * i / (n - 1), t = (y - H.y) / (top - H.y), z = 0.052 + Math.sin(t * Math.PI * 1.7 + 0.5) * -0.028 - (t > 0.8 ? (t - 0.8) * 0.3 : 0), r = 0.026 - t * 0.008, j = y < at('spine').y ? 'hips' : y < Cc.y ? 'spine' : 'chest'; put(new THREE.CylinderGeometry(r, r * 1.1, 0.021, 8).translate(0, y, z), j, i % 2 ? BONE : PALE); ball(0, y - 0.004, z + r + 0.008, 0.007, 0.009, 0.014, j, AGED, null, 6); }
  // ribs, and the bone they meet at
  const sy = B.uaR[1] - 0.02, W = [0.078, 0.108, 0.127, 0.137, 0.139, 0.133, 0.118]; W.forEach((w0, i) => { const w = w0 * k, y = sy - i * 0.0345, front = i < 6, dz = [0.078, 0.098, 0.112, 0.118, 0.12, 0.114, 0.095][i] * k; for (const q of [1, -1]) tube([new V3(q * 0.014, y + 0.02, 0.062), new V3(q * w * 0.62, y + 0.022, 0.082), new V3(q * w, y - 0.004, 0.012), new V3(q * w * 0.86, y - 0.028, -dz * 0.62), new V3(q * (front ? 0.02 : w * 0.6), y - (front ? 0.034 - i * 0.002 : 0.04), -dz)], 0.0098 - i * 0.0004, 'chest', i % 2 ? PALE : BONE, 9, 5); });
  put(new THREE.CylinderGeometry(0.021, 0.013, 0.17, 7).scale(1, 1, 0.5).rotateX(-0.16).translate(0, sy - 0.105, -0.103 * k), 'chest', PALE);
  // the skull: big and round, with a small jaw that sits still
  const y0 = hd.y + 0.122, z0 = hd.z - 0.012; ball(0, y0, z0, 0.096, 0.099, 0.113, 'head', PALE, null, 18); ball(0, y0 - 0.055, z0 - 0.052, 0.072, 0.045, 0.062, 'head', PALE, null, 14);
  for (const q of [1, -1]) { ball(q * 0.057, y0 - 0.052, z0 - 0.078, 0.026, 0.017, 0.026, 'head', BONE, [0, q * 0.4, q * 0.3]); ball(q * 0.0385, y0 - 0.013, z0 - 0.0905, 0.0285, 0.0315, 0.02, 'head', DARK, [0.05, q * -0.32, q * -0.12], 14); ball(q * 0.0385, y0 - 0.012, z0 - 0.1085, 0.0105, 0.0125, 0.006, 'head', 'EYE', [0.05, q * -0.32, 0], 10); ball(q * 0.0065, y0 - 0.0475, z0 - 0.1125, 0.0058, 0.0105, 0.005, 'head', DARK, [0, 0, q * 0.42], 7); }
  put(new THREE.CylinderGeometry(0.052, 0.04, 0.036, 12).scale(1, 1, 1.02).translate(0, y0 - 0.127, z0 - 0.052), 'head', BONE); ball(0, y0 - 0.083, z0 - 0.06, 0.05, 0.012, 0.052, 'head', PALE, null, 12);
  // a mouth drawn as one line and a few teeth
  const arc = (r, y, a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = a0 + (a1 - a0) * i / 8; return new V3(Math.sin(a) * r, y + Math.abs(Math.sin(a)) * 0.011, z0 - 0.055 - Math.cos(a) * r * 1.06); }); tube(arc(0.0525, y0 - 0.1035, -1.15, 1.15), 0.0034, 'head', DARK, 16, 4); for (let i = -3; i <= 3; i++) { const a = i * 0.27; put(new THREE.BoxGeometry(0.0028, 0.021, 0.0035).rotateY(-a).translate(Math.sin(a) * 0.0528, y0 - 0.103 + Math.abs(Math.sin(a)) * 0.011, z0 - 0.055 - Math.cos(a) * 0.0565), 'head', DARK); }
  // the light that keeps them going
  ball(0, sy - 0.11, -0.012, 0.042, 0.048, 0.042, 'chest', 'HEART', null, 12);
  let nv = 0, ni = 0; for (const [g] of L) { nv += g.attributes.position.count; ni += g.index.count; } const o = { nv, ni, pos: new Float32Array(nv * 3), nor: new Int8Array(nv * 4), si: new Uint8Array(nv * 4), sw: new Uint8Array(nv * 4), idx: new Uint32Array(ni), col: [] }; let v = 0, q = 0;
  for (const [g, j, c] of L) { const m = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array; o.pos.set(P, v * 3); for (let i = 0; i < m; i++) { for (let a = 0; a < 3; a++) o.nor[(v + i) * 4 + a] = Math.round(N[i * 3 + a] * 127); o.si[(v + i) * 4] = j; o.sw[(v + i) * 4] = 255; } for (let i = 0; i < I.length; i++) o.idx[q + i] = I[i] + v; o.col.push([v, m, c]); v += m; q += I.length; g.dispose(); }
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
