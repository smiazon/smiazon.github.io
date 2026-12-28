// The two guns you carry in Snipers, made for the hand: a long bolt rifle in camouflage paint, and Pin Drop, which throws steel needles that bank off walls.
// Everything points down -Z. Moving parts are groups of their own, listed in userData.rig, and moves.js animates them.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvas, rand } from './art.js';
import { fig } from './comic.js';
import { fuse } from './bake.js';
import { mount } from './moves.js';

const Q = Math.PI / 2, TAU = Math.PI * 2;
let lite = false;
const seg = (n) => (lite ? Math.max(6, Math.round(n * 0.4)) : n);
const M = (color, o = {}) => fig(new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...o }));
const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const box = (w, h, d, r = 0.006) => (lite ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < 0.035 ? 1 : Math.max(w, h, d) < 0.12 ? 2 : 3, Math.min(r, w / 2.02, h / 2.02, d / 2.02)));
const cyl = (a, b, h, n = 28, open = false) => new THREE.CylinderGeometry(a, b, h, seg(n), 1, open);
const alongZ = (g) => g.rotateX(Q); // a lathe or a cylinder laid down the barrel: its top toward the shooter
const lathe = (pts, n = 40) => alongZ(new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg(n)));
function prism(pts, z0, z1, bevel = 0.003) { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), b = lite ? 0 : bevel; const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - b * 2, bevelEnabled: !lite, bevelSize: b, bevelThickness: b, bevelSegments: 2, steps: 1 }); return g.translate(0, 0, z0 + b); }
// paint that runs over every part in one piece: the pattern is thrown on from the side and from above
function paint(g) { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getZ(i) * 1.9; u[i * 2 + 1] = (p.getY(i) - p.getX(i) * 0.75) * 1.9; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }

// ---- camouflage: three soft fields cut hard, so the blots have clean edges and the tile has no seam
const camo = {};
export const CAMO = { woods: ['#7b7444', '#8a5a33', '#4a4f2b', '#211c17'], sand: ['#d9a43c', '#c27a24', '#8f5a1e', '#2a1a10'], blush: ['#e2607a', '#c23a56', '#7f2138', '#25141c'], frost: ['#dfe6ec', '#a8b8c6', '#6d8092', '#2b333d'] };
export function camoMap(id) {
  if (camo[id]) return camo[id]; const N = 256, C = CAMO[id].map((h) => new THREE.Color(h).convertLinearToSRGB()), c = canvas(N, N), x = c.getContext('2d'), im = x.createImageData(N, N), r = rand(21);
  const field = (n) => { const v = Float32Array.from({ length: n * n }, () => r()); return (a, b) => { a *= n; b *= n; const i = Math.floor(a), j = Math.floor(b), s = (t) => t * t * (3 - 2 * t), u = s(a - i), w = s(b - j), q = (p, o) => v[((o % n) + n) % n * n + ((p % n) + n) % n]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; }; };
  const L = [0, 1, 2].map(() => [field(7), field(15), field(31)]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i / N, b = j / N; let k = 0; L.forEach(([f, g, h], l) => { if (f(a, b) * 0.62 + g(a, b) * 0.28 + h(a, b) * 0.1 > [0.54, 0.585, 0.62][l]) k = l + 1; }); const q = C[k], o = (j * N + i) * 4; im.data[o] = q.r * 255; im.data[o + 1] = q.g * 255; im.data[o + 2] = q.b * 255; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return (camo[id] = t);
}
export const camoMaterial = (id) => M('#ffffff', { map: camoMap(id), roughness: 0.62 });

let glassT = null, dialT = null;
function eyeGlass() { // looking into the back of the scope: black, a deep blue bowl, and one window of light
  if (!glassT) { const c = canvas(256, 256), x = c.getContext('2d'); let q = x.createRadialGradient(120, 132, 8, 128, 128, 128); q.addColorStop(0, '#16324a'); q.addColorStop(0.45, '#0c1a2a'); q.addColorStop(0.8, '#05080e'); q.addColorStop(1, '#020305'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(120,170,200,.16)'; x.lineWidth = 3; for (const r of [54, 78]) { x.beginPath(); x.arc(120, 132, r, 0, TAU); x.stroke(); }
    q = x.createRadialGradient(92, 82, 2, 92, 82, 30); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(210,225,255,.75)'); q.addColorStop(1, 'rgba(160,190,255,0)'); x.fillStyle = q; x.beginPath(); x.ellipse(92, 82, 30, 21, -0.6, 0, TAU); x.fill(); glassT = new THREE.CanvasTexture(c); glassT.colorSpace = THREE.SRGBColorSpace; }
  return M('#ffffff', { map: glassT, emissive: '#ffffff', emissiveMap: glassT, emissiveIntensity: 0.5, roughness: 0.2 });
}
function dial() { // the turret's face: a ring, ticks, an arrow
  if (!dialT) { const c = canvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#17181d'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#e9e6da'; x.lineWidth = 4; x.beginPath(); x.arc(64, 64, 34, 0, TAU); x.stroke(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, l = i % 5 ? 6 : 12; x.lineWidth = i % 5 ? 2 : 4; x.beginPath(); x.moveTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); x.lineTo(64 + Math.cos(a) * (58 - l), 64 + Math.sin(a) * (58 - l)); x.stroke(); } x.fillStyle = '#e9e6da'; x.beginPath(); x.moveTo(64, 44); x.lineTo(74, 68); x.lineTo(64, 62); x.lineTo(54, 68); x.fill(); dialT = new THREE.CanvasTexture(c); dialT.colorSpace = THREE.SRGBColorSpace; }
  return M('#ffffff', { map: dialT, roughness: 0.6 });
}
function knurl(g, r, h, m, x, y, z, rx, ry, rz, n = 26) { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); put(o, cyl(r * 0.96, r * 0.96, h, 26), m); if (!lite) for (let i = 0; i < n; i++) { const a = i / n * TAU; put(o, box(r * 0.13, h * 0.86, r * 0.1, 0.001), m, Math.sin(a) * r * 0.97, 0, Math.cos(a) * r * 0.97, 0, a, 0); } g.add(o); return o; }
const screw = (g, m, m2, x, y, z, ry, r = 0.0062) => { if (lite) return; const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; put(o, cyl(r, r * 1.12, 0.004, 14), m, 0, 0, 0, Q); put(o, box(r * 1.2, r * 0.28, 0.001, 0.0002), m2, 0, 0, 0.0022, 0, 0, 0.5); g.add(o); };

// ---- the long rifle ------------------------------------------------------------------------------------------------
export function buildRifle(body, { L, R, thin = false } = {}) {
  lite = thin; const g = new THREE.Group(), gun = new THREE.Group(), mag = new THREE.Group(), bolt = new THREE.Group(); g.add(gun);
  const blk = M('#1b1c21', { roughness: 0.5, metalness: 0.35 }), mid = M('#34363e', { roughness: 0.42, metalness: 0.6 }), st = M('#8d929c', { roughness: 0.26, metalness: 0.9 }), rub = M('#0e0f12', { roughness: 0.95 }), br = M('#d8a546', { roughness: 0.25, metalness: 1 }), wht = M('#e9e6da', { roughness: 0.8 }), red = M('#c8453a', { roughness: 0.6 });
  const P = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const e = new THREE.Euler(rx, ry, rz); geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(e).setPosition(x, y, z)); return put(gun, paint(geo), body); }; // a painted part
  // the receiver: eight flats, a plate on each side, screws
  P(prism([[-0.02, 0.044], [0.02, 0.044], [0.035, 0.028], [0.035, -0.012], [0.027, -0.034], [-0.027, -0.034], [-0.035, -0.012], [-0.035, 0.028]], -0.36, 0.09, 0.004), 0, 0, 0);
  for (const s of [-1, 1]) { P(box(0.006, 0.03, 0.2, 0.002), s * 0.0365, 0.006, -0.23); P(box(0.006, 0.022, 0.1, 0.002), s * 0.0365, -0.002, 0.03); for (const z of [-0.315, -0.15, -0.005, 0.065]) screw(gun, st, blk, s * 0.0402, 0.004, z, s * Q); screw(gun, st, blk, s * 0.0402, 0.012, -0.235, s * Q, 0.0048); }
  put(gun, box(0.004, 0.024, 0.1, 0.002), blk, 0.0365, 0.014, -0.08); put(gun, alongZ(cyl(0.013, 0.013, 0.09, 16)), st, 0.026, 0.014, -0.08); // the port, and the steel in it
  P(box(0.05, 0.05, 0.22, 0.01), 0, -0.052, -0.13); P(box(0.044, 0.03, 0.12, 0.008), 0, -0.045, 0.03);
  // the shroud the hand goes under, its rings, its slots
  P(alongZ(cyl(0.0345, 0.0345, 0.3, 40)), 0, 0.004, -0.5);
  for (const z of [-0.37, -0.505, -0.635]) { put(gun, alongZ(cyl(0.0385, 0.0385, 0.018, 36)), blk, 0, 0.004, z); put(gun, box(0.016, 0.014, 0.016, 0.003), blk, 0, 0.044, z); if (!lite) put(gun, box(0.012, 0.018, 0.014, 0.003), blk, -0.038, -0.012, z); }
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { put(gun, new THREE.CapsuleGeometry(0.0062, 0.034, 4, 10), blk, s * 0.0318, 0.014, -0.408 - i * 0.032, Q); put(gun, new THREE.CapsuleGeometry(0.0062, 0.034, 4, 10), blk, s * 0.0318, 0.014, -0.545 - i * 0.03, Q); }
  knurl(gun, 0.0372, 0.03, blk, 0, 0.004, -0.665, Q, 0, 0, 34); put(gun, lathe([[0.0365, 0], [0.0365, -0.012], [0.024, -0.034], [0.018, -0.04]]), mid, 0, 0.004, -0.68);
  // the barrel: fluted, then the brake
  put(gun, alongZ(cyl(0.0175, 0.0155, 0.62, 26)), mid, 0, 0.004, -1.0); if (!lite) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; put(gun, new THREE.CapsuleGeometry(0.0034, 0.44, 3, 6), blk, Math.cos(a) * 0.0152, 0.004 + Math.sin(a) * 0.0152, -0.97, Q); }
  put(gun, lathe([[0.0155, 0.07], [0.022, 0.066], [0.026, 0.05], [0.026, -0.05], [0.022, -0.062], [0.0125, -0.062], [0.0125, -0.02]]), blk, 0, 0.004, -1.36); for (let i = 0; i < 3; i++) { put(gun, box(0.056, 0.026, 0.013, 0.004), mid, 0, 0.004, -1.328 - i * 0.026); put(gun, box(0.058, 0.012, 0.007, 0.002), rub, 0, 0.004, -1.328 - i * 0.026); }
  // rail on top, its teeth
  put(gun, box(0.03, 0.01, 0.56, 0.002), blk, 0, 0.05, -0.16); if (!lite) for (let i = 0; i < 27; i++) put(gun, box(0.034, 0.007, 0.011, 0.0015), blk, 0, 0.0575, 0.105 - i * 0.0205);
  // folded sights fore and aft
  put(gun, box(0.022, 0.03, 0.02, 0.004), blk, 0, 0.055, -0.61); if (!lite) { put(gun, new THREE.TorusGeometry(0.009, 0.0028, 8, 20), blk, 0, 0.076, -0.61); for (const s of [-1, 1]) { put(gun, box(0.006, 0.03, 0.016, 0.002), blk, s * 0.016, 0.066, 0.088); put(gun, knob(0.008, 0.008), blk, s * 0.024, 0.058, 0.088, 0, 0, Q); } }
  // carrying loop, folded under
  for (const z of [-0.55, -0.47]) put(gun, box(0.02, 0.08, 0.016, 0.005), blk, 0, -0.066, z, (z < -0.5 ? -0.25 : 0.2)); put(gun, box(0.026, 0.02, 0.115, 0.008), rub, 0, -0.106, -0.508);
  // two legs, each with its lever, its rings and its foot
  put(gun, box(0.05, 0.022, 0.04, 0.006), blk, 0, -0.036, -0.66);
  for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.02, -0.04, -0.665); l.rotation.set(-0.2, 0, s * 0.46); put(l, cyl(0.0115, 0.0105, 0.17, 18), blk, 0, -0.085, 0); put(l, box(0.012, 0.05, 0.016, 0.003), blk, s * 0.01, -0.06, 0); put(l, cyl(0.0065, 0.006, 0.17, 14), st, 0, -0.245, 0); if (!lite) { put(l, cyl(0.0135, 0.0135, 0.012, 18), mid, 0, -0.165, 0); put(l, new THREE.TorusGeometry(0.0085, 0.0026, 8, 16), blk, s * 0.013, -0.18, 0); put(l, cyl(0.0105, 0.0105, 0.01, 16), blk, 0, -0.295, 0); } put(l, lathe([[0, 0.006], [0.014, 0.005], [0.024, -0.002], [0.022, -0.007], [0, -0.007]], 24).rotateX(-Q), blk, 0, -0.335, 0, 0.2, 0, -s * 0.2); gun.add(l); }
  if (!lite) put(gun, new THREE.TorusGeometry(0.013, 0.0022, 8, 20), st, -0.03, -0.022, -0.62, 0.3, Q + 0.3, 0); // the sling ring
  // trigger, guard, grip
  put(gun, new THREE.TorusGeometry(0.029, 0.0045, 8, 22, Math.PI), blk, 0, -0.072, 0.0, 0, Q, Math.PI); put(gun, box(0.007, 0.03, 0.008, 0.003), st, 0, -0.077, 0.006, 0.35); put(gun, box(0.042, 0.125, 0.052, 0.018), rub, 0, -0.12, 0.066, 0.36); if (!lite) for (let i = 0; i < 4; i++) put(gun, box(0.0445, 0.007, 0.04, 0.003), blk, 0, -0.095 - i * 0.017, 0.056 + i * 0.0065, 0.36);
  // the round housing behind the bolt, its cap, and the two rods of the stock below it
  put(gun, lathe([[0.03, -0.09], [0.036, -0.085], [0.0385, -0.06], [0.0385, 0.03], [0.0405, 0.036], [0.0405, 0.066], [0.036, 0.078], [0.022, 0.082], [0, 0.082]]), blk, 0, 0.002, 0.18); knurl(gun, 0.0418, 0.018, rub, 0, 0.002, 0.232, Q, 0, 0, 30); put(gun, alongZ(cyl(0.0125, 0.0125, 0.012, 22)), st, 0, 0.002, 0.263); put(gun, box(0.017, 0.0035, 0.003, 0.001), rub, 0, 0.002, 0.2695, 0, 0, 0.7);
  for (const s of [-1, 1]) put(gun, alongZ(cyl(0.008, 0.008, 0.3, 14)), mid, s * 0.017, -0.052, 0.23); put(gun, box(0.05, 0.024, 0.05, 0.008), blk, 0, -0.052, 0.27); put(gun, box(0.044, 0.15, 0.03, 0.012), rub, 0, -0.088, 0.385); P(box(0.046, 0.05, 0.06, 0.012), 0, -0.075, 0.345);
  // ---- the glass
  const Y = 0.135, sc = new THREE.Group(); sc.position.y = Y; gun.add(sc);
  put(sc, lathe([[0.03, -0.52], [0.047, -0.515], [0.0485, -0.5], [0.0485, -0.42], [0.044, -0.4], [0.028, -0.345], [0.027, -0.33], [0.027, 0.0], [0.03, 0.012], [0.043, 0.05], [0.0465, 0.062], [0.0465, 0.15], [0.05, 0.154], [0.05, 0.184], [0.045, 0.188], [0.042, 0.182], [0.041, 0.12], [0.036, 0.1]], 48), blk);
  put(sc, new THREE.CircleGeometry(0.0415, seg(40)), eyeGlass(), 0, 0, 0.118); put(sc, new THREE.CircleGeometry(0.046, seg(36)), eyeGlass(), 0, 0, -0.512, 0, Math.PI);
  if (!lite) { for (let i = 0; i < 3; i++) put(sc, new THREE.TorusGeometry(0.0468, 0.0012, 6, 44), rub, 0, 0, 0.085 + i * 0.02); put(sc, new THREE.TorusGeometry(0.0275, 0.0011, 6, 36), wht, 0, 0, -0.02); }
  put(sc, box(0.062, 0.056, 0.07, 0.012), blk, 0, 0, -0.17); knurl(sc, 0.0245, 0.024, blk, 0, 0.044, -0.17, 0, 0, 0); knurl(sc, 0.0205, 0.012, red, 0, 0.0335, -0.17, 0, 0, 0, 20); put(sc, new THREE.CircleGeometry(0.02, seg(28)), dial(), 0, 0.0565, -0.17, -Q);
  for (const [z, r] of [[-0.193, 0.023], [-0.142, 0.026]]) { knurl(sc, r, 0.022, blk, -0.042, 0, z, 0, 0, Q); put(sc, new THREE.CircleGeometry(r * 0.86, seg(28)), dial(), -0.0535, 0, z, 0, -Q); } knurl(sc, 0.021, 0.022, blk, 0.042, 0, -0.17, 0, 0, Q);
  if (!lite) { put(sc, box(0.02, 0.012, 0.09, 0.002), blk, 0, 0.034, -0.265); for (let i = 0; i < 5; i++) put(sc, box(0.024, 0.007, 0.01, 0.001), blk, 0, 0.0425, -0.23 - i * 0.018); for (const s of [-1, 1]) put(sc, box(0.008, 0.016, 0.014, 0.002), blk, s * 0.012, 0.055, 0.165); put(sc, cyl(0.004, 0.004, 0.036, 10), st, 0, 0.057, 0.165, 0, 0, Q);
    const t = canvas(256, 48), x = t.getContext('2d'); x.fillStyle = '#1b1c21'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#e9e6da'; x.font = '700 28px sans-serif'; x.textBaseline = 'middle'; x.fillText('NOCTURNE  9-40', 10, 26); const tx = new THREE.CanvasTexture(t); tx.colorSpace = THREE.SRGBColorSpace; put(sc, new THREE.CylinderGeometry(0.0468, 0.0468, 0.07, 20, 1, true, -0.12, 0.24).rotateY(-Q).rotateX(Q), M('#ffffff', { map: tx, roughness: 0.6 }), 0, 0.002, 0.105, 0, 0, 0); }
  for (const z of [-0.29, -0.06]) { put(sc, alongZ(cyl(0.0315, 0.0315, 0.026, 32)), mid, 0, 0, z); put(sc, box(0.03, 0.05, 0.03, 0.004), blk, 0, -0.048, z); put(sc, box(0.058, 0.01, 0.022, 0.003), blk, 0, 0, z); if (!lite) for (const s of [-1, 1]) put(sc, cyl(0.0045, 0.0045, 0.014, 8), st, s * 0.027, 0.002, z); } put(sc, box(0.036, 0.018, 0.3, 0.004), blk, 0, -0.07, -0.175);
  if (!lite) put(gun, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.012, 0.088, 0.12], [0.034, 0.03, 0.155], [0.05, -0.03, 0.12], [0.046, -0.05, 0.05], [0.03, -0.045, 0.0]].map((p) => new THREE.Vector3(...p))), 30, 0.0034, 8), rub); // a wire off the glass
  // ---- the magazine and the bolt go their own way
  mag.position.set(0, -0.075, -0.155); put(mag, box(0.036, 0.15, 0.098, 0.006), mid, 0, -0.05, 0); if (!lite) { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(mag, box(0.003, 0.12, 0.009, 0.0015), blk, s * 0.018, -0.05, -0.03 + i * 0.02); } put(mag, box(0.042, 0.014, 0.106, 0.004), rub, 0, -0.127, 0); put(mag, alongZ(cyl(0.0085, 0.0085, 0.066, 12)), br, 0, 0.026, 0.008); put(mag, alongZ(cyl(0.001, 0.0075, 0.024, 12)).rotateY(Math.PI), br, 0, 0.026, -0.036); gun.add(mag);
  bolt.position.set(0.028, 0.012, 0.075); put(bolt, cyl(0.0075, 0.009, 0.07, 14), blk, 0.034, -0.012, 0, 0, 0, Q + 0.35); put(bolt, cyl(0.0125, 0.0085, 0.06, 18), blk, 0.092, -0.034, 0, 0, 0, Q + 0.35); put(bolt, new THREE.SphereGeometry(0.0125, seg(18), seg(12)), blk, 0.12, -0.0445, 0); put(bolt, alongZ(cyl(0.011, 0.011, 0.13, 14)), st, -0.004, 0.002, -0.05); gun.add(bolt);
  fuse(gun, [mag, bolt]);
  g.userData.muzzle = [0, 0.004, -1.43]; g.userData.rig = { id: 'rifle', gun, mag, bolt, L, R, port: [0.05, 0.02, -0.08] }; lite = false; if (!thin) mount(g.userData.rig); return g;
}
const knob = (r, h) => cyl(r, r, h, 16);

// ---- Pin Drop: a slim frame, two rails, a coil, and a drum of six steel needles ---------------------------------------
const NEEDLE = [[0, -0.2], [0.0012, -0.18], [0.0036, -0.12], [0.0044, -0.05], [0.0044, 0.17], [0.0062, 0.175], [0.0062, 0.196], [0, 0.198]];
export const needleGeo = (k = 1) => lathe(NEEDLE.map(([r, z]) => [r * k, z * k]), 14);
export function buildNeedle(body, accent, { L, R, thin = false } = {}) {
  lite = thin; const g = new THREE.Group(), gun = new THREE.Group(), drum = new THREE.Group(), pin = new THREE.Group(); g.add(gun);
  const blk = M('#1b1c21', { roughness: 0.45, metalness: 0.4 }), st = M('#c3c8d2', { roughness: 0.18, metalness: 1 }), mid = M('#4a4d57', { roughness: 0.35, metalness: 0.7 }), rub = M('#101114', { roughness: 0.95 }), br = M('#dca747', { roughness: 0.22, metalness: 1 }), acc = M(accent, { roughness: 0.35 }), glow = M(accent, { emissive: accent, emissiveIntensity: 1.6 });
  const P = (geo, x = 0, y = 0, z = 0, rx = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z)); return put(gun, paint(geo), body); };
  // the frame: a side view cut from plate, then slimmer plates on it
  const side = (pts, w, m, bevel = 0.004) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y))); const e = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, -w / 2 + bevel).rotateY(Q); return m === body ? P(e) : put(gun, e, m); };
  side([[0.075, 0.03], [0.05, 0.05], [-0.02, 0.05], [-0.03, 0.018], [-0.13, 0.018], [-0.14, 0.05], [-0.25, 0.05], [-0.3, 0.036], [-0.31, 0.01], [-0.29, -0.012], [-0.14, -0.024], [-0.06, -0.026], [0.03, -0.022], [0.07, 0.0]], 0.034, body);
  side([[0.055, 0.02], [-0.02, 0.012], [-0.14, 0.006], [-0.26, 0.018], [-0.27, 0.006], [-0.14, -0.012], [0.03, -0.012]], 0.04, blk, 0.002);
  for (const y of [0.052, 0.012]) put(gun, alongZ(cyl(0.0055, 0.0055, 0.24, 14)), mid, 0, y, -0.4); for (const z of [-0.36, -0.515]) { put(gun, box(0.022, 0.062, 0.014, 0.005), blk, 0, 0.032, z); }
  put(gun, new THREE.TorusGeometry(0.0125, 0.004, 10, 26), br, 0, 0.032, -0.526); put(gun, box(0.006, 0.02, 0.012, 0.002), blk, 0, 0.072, -0.512); put(gun, new THREE.SphereGeometry(0.0042, 12, 10), glow, 0, 0.083, -0.51); for (const s of [-1, 1]) { put(gun, box(0.006, 0.02, 0.014, 0.002), blk, s * 0.01, 0.064, 0.04); put(gun, new THREE.SphereGeometry(0.0028, 10, 8), glow, s * 0.01, 0.072, 0.048); }
  if (!thin) for (let i = 0; i < 11; i++) put(gun, new THREE.TorusGeometry(0.0125, 0.0023, 8, 22), br, 0, 0.032, -0.2 - i * 0.0125, 0.12); // the coil that throws it
  put(gun, new THREE.TorusGeometry(0.026, 0.004, 8, 22, Math.PI), blk, 0, -0.02, -0.03, 0, Q, Math.PI); put(gun, box(0.007, 0.028, 0.008, 0.003), acc, 0, -0.026, -0.026, 0.3);
  put(gun, box(0.036, 0.125, 0.05, 0.016), rub, 0, -0.078, 0.036, 0.3); for (const s of [-1, 1]) { const w = put(gun, box(0.004, 0.09, 0.036, 0.002), body, s * 0.0185, -0.078, 0.036, 0.3); void w; screw(gun, st, blk, s * 0.021, -0.05, 0.028, s * Q, 0.004); screw(gun, st, blk, s * 0.021, -0.105, 0.045, s * Q, 0.004); } put(gun, box(0.04, 0.012, 0.056, 0.005), blk, 0, -0.142, 0.056, 0.3);
  put(gun, box(0.02, 0.022, 0.03, 0.006), blk, 0, 0.044, 0.074, -0.4); // the hammer
  drum.position.set(0, 0.02, -0.08); put(drum, alongZ(cyl(0.03, 0.03, 0.09, 30)), mid); put(drum, alongZ(cyl(0.034, 0.034, 0.012, 30)), blk, 0, 0, 0.044); put(drum, alongZ(cyl(0.034, 0.034, 0.012, 30)), blk, 0, 0, -0.044); const pins = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, q = new THREE.Group(); q.position.set(Math.sin(a) * 0.0335, Math.cos(a) * 0.0335, 0); put(q, alongZ(cyl(0.0042, 0.0042, 0.112, 12)), st); put(q, alongZ(cyl(0.0062, 0.0062, 0.014, 14)), br, 0, 0, 0.058); put(q, alongZ(cyl(0.0042, 0.0006, 0.03, 12)), st, 0, 0, -0.07); drum.add(q); pins.push(q); } gun.add(drum);
  pin.position.set(0, 0.032, -0.39); put(pin, needleGeo(1.05), st); gun.add(pin);
  pins.forEach((q) => fuse(q)); fuse(gun, [drum, pin, ...pins]);
  const knife = L ? buildKnife(accent, body) : null; if (L) g.add(L);
  g.userData.muzzle = [0, 0.032, -0.6]; g.userData.rig = { id: 'needle', gun, drum, pin, pins, L, R, knife }; lite = false; if (!thin) mount(g.userData.rig); return g;
}

// ---- the knife the left hand plays with: blade up +Y, flat to ±Z, its middle in the fist
export function buildKnife(accent, body) {
  const g = new THREE.Group(), st = M('#cfd5df', { roughness: 0.14, metalness: 1 }), dk = M('#3b3f49', { roughness: 0.4, metalness: 0.7 }), rub = M('#141519', { roughness: 0.9 }), acc = M(accent, { roughness: 0.4 });
  const b = new THREE.Shape(); b.moveTo(-0.014, 0.075); b.lineTo(0.016, 0.075); b.quadraticCurveTo(0.024, 0.15, 0.019, 0.21); b.quadraticCurveTo(0.013, 0.262, -0.012, 0.302); b.quadraticCurveTo(-0.006, 0.25, -0.016, 0.222); b.lineTo(-0.014, 0.075);
  put(g, new THREE.ExtrudeGeometry(b, { depth: 0.0016, bevelEnabled: true, bevelSize: 0.0045, bevelThickness: 0.0026, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -0.0008), st);
  const f = new THREE.Shape(); f.moveTo(-0.008, 0.09); f.lineTo(0.002, 0.09); f.lineTo(0.004, 0.2); f.lineTo(-0.008, 0.21); f.closePath(); put(g, new THREE.ExtrudeGeometry(f, { depth: 0.0078, bevelEnabled: false }).translate(0, 0, -0.0039), dk);
  put(g, new RoundedBoxGeometry(0.058, 0.013, 0.02, 3, 0.005), dk, 0.002, 0.07, 0); put(g, new RoundedBoxGeometry(0.027, 0.125, 0.018, 4, 0.008), rub, 0, 0.004, 0); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(g, new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 16).rotateX(Q), i === 1 ? acc : dk, 0, 0.036 - i * 0.033, s * 0.0085); put(g, new THREE.TorusGeometry(0.0155, 0.0045, 10, 26), dk, 0, -0.074, 0); void body;
  return fuse(g);
}
