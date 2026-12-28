// Everything built by hand from simple shapes: rifles, hands, the things that watch you, and you.
import * as THREE from 'three';
import { buildBird } from './flock.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvas, rand, painting } from './art.js';
import { fig } from './comic.js';
import { buildPerson, gunHand, poser, fall, rise, YOU } from './people.js';
import { skin } from './bake.js';
import { buildRifle, buildNeedle, CAMO, camoMaterial } from './arms.js';

const mat = (color, o = {}) => fig(new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...o }));
const steel = (o) => mat('#5a6072', { roughness: 0.3, metalness: 0.85, ...o });
const dark = (o) => mat('#2c2e3d', { roughness: 0.45, metalness: 0.35, ...o });
// seven people on a roof do not need the corners a gun in your hand needs: half the segments of everything
let lite = false; export const thinly = (f) => { lite = true; try { return f(); } finally { lite = false; } };
const half = (n, least) => Math.max(least, Math.round((n || 8) * 0.55));
function thin(g) { const p = g.parameters, t = g.type; let n = null; if (!p) return g; if (t === 'SphereGeometry') n = new THREE.SphereGeometry(p.radius, half(p.widthSegments, 7), half(p.heightSegments, 5), p.phiStart, p.phiLength, p.thetaStart, p.thetaLength); else if (t === 'CapsuleGeometry') n = new THREE.CapsuleGeometry(p.radius, p.length, 3, half(p.radialSegments, 7)); else if (t === 'TorusGeometry') n = new THREE.TorusGeometry(p.radius, p.tube, half(p.radialSegments, 5), half(p.tubularSegments, 10), p.arc); else if (t === 'CylinderGeometry') n = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, half(p.radialSegments, 6), 1, p.openEnded, p.thetaStart, p.thetaLength); if (n) g.dispose(); return n || g; }
const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (lite) geo = thin(geo); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const rbox = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, lite ? 1 : 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const tube = (r1, r2, h, seg = 18) => new THREE.CylinderGeometry(r1, r2, h, seg);
const Q = Math.PI / 2, TAU = Math.PI * 2;

// ---- wraps: what your rifle and your deck wear --------------------------------
export const WRAPS = [
  { id: 'plain', name: 'Bare paint', need: null },
  { id: 'check', name: 'Checker', need: { stars: 4 } },
  { id: 'petal', name: 'Petals', need: { stars: 9 } },
  { id: 'tape', name: 'Tape reel', need: { tapes: 3 } },
  { id: 'night', name: 'Night wind', need: { stars: 18 } },
  { id: 'chrome', name: 'Chrome', need: { stars: 27 } },
  { id: 'gold', name: 'Gold leaf', need: { finale: true } },
];
const wrapTex = {};
export function wrapMaterial(id, accent) {
  const a = new THREE.Color(accent);
  if (id === 'chrome') return mat('#eef2ff', { roughness: 0.06, metalness: 1, envMapIntensity: 1.7 });
  if (id === 'gold') return mat('#ffc44d', { roughness: 0.2, metalness: 1, envMapIntensity: 1.6, bumpScale: 1 });
  if (!id || id === 'plain') return mat(accent, { roughness: 0.32 });
  const key = id + (id === 'night' ? '' : a.getHexString());
  if (!wrapTex[key]) {
    const c = canvas(256, 256), x = c.getContext('2d'), r = rand(9), hex = `#${a.getHexString()}`;
    if (id === 'check') { x.fillStyle = '#f6f1e6'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#1b1b26'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32); x.fillStyle = hex; x.fillRect(0, 0, 256, 10); }
    if (id === 'petal') { x.fillStyle = '#2a4a34'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { const cx = r() * 256, cy = r() * 256, s = 12 + r() * 12; for (const [ox, oy] of [[0, 0], [256, 0], [0, 256], [-256, 0], [0, -256]]) { x.fillStyle = i % 2 ? '#ffd23e' : '#ff8f9f'; for (let p = 0; p < 7; p++) { const q = p / 7 * TAU; x.beginPath(); x.ellipse(cx + ox + Math.cos(q) * s * 0.8, cy + oy + Math.sin(q) * s * 0.8, s * 0.6, s * 0.3, q, 0, TAU); x.fill(); } x.fillStyle = '#5a3014'; x.beginPath(); x.arc(cx + ox, cy + oy, s * 0.4, 0, TAU); x.fill(); } } }
    if (id === 'tape') { x.fillStyle = hex; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 64 + 32, cy = j * 64 + 32; x.fillStyle = (i + j) % 2 ? '#1b1b26' : '#f6f1e6'; x.beginPath(); x.arc(cx, cy, 24, 0, TAU); x.fill(); x.fillStyle = hex; for (let k = 0; k < 3; k++) { const q = k / 3 * TAU + i; x.beginPath(); x.arc(cx + Math.cos(q) * 13, cy + Math.sin(q) * 13, 6, 0, TAU); x.fill(); } } }
    if (id === 'night') x.drawImage(painting('starry'), 100, 0, 420, 420, 0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    wrapTex[key] = t;
  }
  return mat('#ffffff', { map: wrapTex[key], roughness: 0.34 });
}

// ---- hands ------------------------------------------------------------------

let glassTex;
// coated glass: dark at the rim, a soft window of sky, and the thin ring of the next lens inside
function lensMat() {
  if (!glassTex) {
    const c = canvas(128, 128), x = c.getContext('2d'); let q = x.createRadialGradient(58, 50, 6, 64, 64, 64);
    q.addColorStop(0, '#7f8fe0'); q.addColorStop(0.42, '#3b3f96'); q.addColorStop(0.74, '#1c1c48'); q.addColorStop(1, '#07070f'); x.fillStyle = q; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = 'rgba(255,190,150,.35)'; x.lineWidth = 2.5; x.beginPath(); x.arc(64, 64, 41, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(150,220,255,.4)'; x.beginPath(); x.arc(64, 64, 30, 0, TAU); x.stroke();
    x.fillStyle = 'rgba(235,242,255,.75)'; x.beginPath(); x.ellipse(44, 36, 15, 7, -0.7, 0, TAU); x.fill(); x.fillStyle = 'rgba(235,242,255,.3)'; x.beginPath(); x.ellipse(86, 90, 9, 4, -0.7, 0, TAU); x.fill();
    glassTex = new THREE.CanvasTexture(c); glassTex.colorSpace = THREE.SRGBColorSpace;
  }
  return mat('#ffffff', { map: glassTex, roughness: 0.08, metalness: 0.2, emissive: '#ffffff', emissiveMap: glassTex, emissiveIntensity: 0.35, envMapIntensity: 0.7 });
}
function scope(g, y, z, len, body, glass) {
  add(g, tube(0.0205, 0.0205, len, 20), body, 0, y, z, Q);
  add(g, tube(0.031, 0.0215, 0.075, 22), body, 0, y, z - len / 2 - 0.02, Q); add(g, tube(0.032, 0.032, 0.03, 22), body, 0, y, z - len / 2 - 0.065, Q);
  add(g, tube(0.0215, 0.027, 0.05, 22), body, 0, y, z + len / 2 + 0.02, Q); add(g, tube(0.028, 0.028, 0.03, 22), dark({ roughness: 0.8 }), 0, y, z + len / 2 + 0.055, Q);
  add(g, tube(0.013, 0.013, 0.022, 14), steel(), 0, y + 0.028, z); add(g, tube(0.012, 0.012, 0.022, 14), steel(), 0.028, y, z, 0, 0, Q);
  for (const s of [-1, 1]) { add(g, rbox(0.014, y * 0.55, 0.03, 0.004), steel(), 0, y * 0.68, z + s * len * 0.3); add(g, tube(0.0235, 0.0235, 0.022, 20), steel(), 0, y, z + s * len * 0.3, Q); }
  add(g, new THREE.CircleGeometry(0.029, 22), glass, 0, y, z - len / 2 - 0.081, 0, Math.PI);
  add(g, new THREE.CircleGeometry(0.025, 22), glass, 0, y, z + len / 2 + 0.071);
}

const mirrored = (h) => { for (const m of h.children) { const g = m.geometry; g.scale(-1, 1, 1); for (const n of ['position', 'normal', 'color']) { const A = g.attributes[n].array; for (let i = 0; i < A.length; i += 9) for (let k = 0; k < 3; k++) { const t = A[i + k]; A[i + k] = A[i + 3 + k]; A[i + 3 + k] = t; } } } h.userData.side = 'L'; h.userData.wrist[0] *= -1; return h; }; // the left fist, closed round the knife
const HOLDUP = new THREE.Matrix4().makeTranslation(0.008, 0.05, 0).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, 0.42, 0.5, 'YXZ'))).multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)));
const under = (h) => { for (const m of h.children) m.geometry.applyMatrix4(HOLDUP); h.userData.wrist = new THREE.Vector3(...h.userData.wrist).applyMatrix4(HOLDUP).toArray(); return h; }; // the left hand under a long gun
// All viewmodels point down -Z (away from the camera).
export function buildWeapon(id, accent, wrap = 'plain', { hands = false, sleeve = '#39406b' } = {}) {
  const tint = typeof sleeve === 'string' ? { top: sleeve } : sleeve, g = new THREE.Group(), W = () => wrapMaterial(wrap, accent), ink = dark(), st = steel(), acc = mat(accent, { roughness: 0.35 });
  const glass = lensMat();
  const L = hands && (id === 'needle' ? mirrored(gunHand('R', tint, 'fist')) : under(mirrored(gunHand('R', tint, 'cradle')))), Rh = hands && gunHand('R', tint, 'index');
  if (id === 'mural' || id === 'needle') { // the two made for the hand, in arms.js
    const cw = CAMO[wrap] ? camoMaterial(wrap) : wrap === 'plain' ? (id === 'mural' ? camoMaterial('woods') : mat('#f1ead9', { roughness: 0.45 })) : W();
    if (id === 'needle') return buildNeedle(cw, accent, { L, R: Rh, thin: !hands }); if (hands) return buildRifle(cw, { L, R: Rh });
  }
  if (id === 'mural') {
    const w = W();
    add(g, rbox(0.062, 0.078, 0.36, 0.016), ink, 0, 0, -0.09);
    const fore = add(g, rbox(0.066, 0.056, 0.4, 0.02), w, 0, -0.012, -0.45); void fore;
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) add(g, rbox(0.004, 0.012, 0.042, 0.002), ink, s * 0.0335, 0.002, -0.31 - i * 0.066);
    add(g, tube(0.0165, 0.021, 0.62, 16), st, 0, 0.022, -0.86, Q); for (let i = 0; i < 3; i++) add(g, tube(0.0215, 0.0215, 0.012, 16), ink, 0, 0.022, -0.78 - i * 0.03, Q);
    add(g, rbox(0.05, 0.042, 0.1, 0.01), ink, 0, 0.022, -1.2); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) add(g, rbox(0.006, 0.02, 0.018, 0.002), acc, s * 0.024, 0.022, -1.18 - i * 0.034);
    scope(g, 0.095, -0.13, 0.26, ink, glass);
    add(g, rbox(0.05, 0.05, 0.2, 0.016), ink, 0, -0.01, 0.17); add(g, rbox(0.05, 0.12, 0.13, 0.02), w, 0, -0.035, 0.3); add(g, rbox(0.056, 0.13, 0.024, 0.008), mat('#15161f', { roughness: 0.95 }), 0, -0.035, 0.372); add(g, rbox(0.046, 0.022, 0.14, 0.01), acc, 0, 0.036, 0.22);
    add(g, rbox(0.042, 0.12, 0.05, 0.016), mat('#1a1b26', { roughness: 0.9 }), 0, -0.09, 0.055, 0.34);
    add(g, rbox(0.046, 0.075, 0.075, 0.01), st, 0, -0.065, -0.1, 0.08);
    add(g, new THREE.TorusGeometry(0.026, 0.0045, 6, 14, Math.PI), st, 0, -0.05, 0, 0, Q, Math.PI); add(g, rbox(0.006, 0.026, 0.008, 0.002), acc, 0, -0.05, 0.005, 0.3);
    const bolt = new THREE.Group(); add(bolt, tube(0.0075, 0.0075, 0.06, 10), st, 0.03, 0, 0, 0, 0, Q + 0.5); add(bolt, new THREE.SphereGeometry(0.013, 12, 10), st, 0.056, -0.015, 0); bolt.position.set(0.028, 0.015, 0.02); g.add(bolt); g.userData.bolt = bolt;
    if (hands) { Rh.position.set(0.012, -0.095, 0.075); L.position.set(-0.012, -0.055, -0.44); g.add(Rh, L); }
    g.userData.muzzle = [0, 0.022, -1.26];
  } else if (id === 'paperplane') {
    // a rifle folded out of stiff paper
    const paper = mat('#f7f3ea', { roughness: 0.85, flatShading: true, side: THREE.DoubleSide }), shade = mat('#d8dbe8', { roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), w = W();
    const fold = (pts, m, z0 = 0) => { const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); p.computeVertexNormals(); const o = new THREE.Mesh(p, m); o.position.z = z0; g.add(o); };
    for (const s of [-1, 1]) {
      fold([[0, 0.04, -0.62], [s * 0.05, 0, 0.1], [0, 0.05, 0.12], [0, 0.04, -0.62], [0, -0.05, 0.06], [s * 0.05, 0, 0.1]], s > 0 ? paper : shade);
      fold([[0, 0.045, -0.5], [s * 0.16, 0.05, 0.06], [s * 0.02, 0.05, 0.1]], paper); fold([[s * 0.05, 0, 0.1], [0, 0.05, 0.12], [0, 0.01, 0.36], [s * 0.05, 0, 0.1], [0, 0.01, 0.36], [0, -0.09, 0.34], [s * 0.05, 0, 0.1], [0, -0.09, 0.34], [0, -0.05, 0.06]], s > 0 ? shade : paper);
    }
    add(g, tube(0.011, 0.013, 0.5, 12), st, 0, 0.034, -0.74, Q); add(g, tube(0.019, 0.019, 0.06, 6), w, 0, 0.034, -1.0, Q);
    scope(g, 0.1, -0.12, 0.2, mat('#eef0f6', { roughness: 0.5 }), glass);
    add(g, rbox(0.034, 0.1, 0.044, 0.012), w, 0, -0.085, 0.05, 0.34); add(g, rbox(0.012, 0.11, 0.05, 0.004), w, 0, -0.04, 0.35);
    const bolt = new THREE.Group(); add(bolt, tube(0.006, 0.006, 0.05, 8), st, 0.024, 0, 0, 0, 0, Q); add(bolt, new THREE.SphereGeometry(0.011, 10, 8), acc, 0.05, 0, 0); bolt.position.set(0.02, 0.02, 0.02); g.add(bolt); g.userData.bolt = bolt;
    if (hands) { Rh.position.set(0.012, -0.095, 0.07); L.position.set(-0.012, -0.04, -0.3); g.add(Rh, L); }
    g.userData.muzzle = [0, 0.034, -1.04];
  } else if (id === 'echo') {
    // brass and a tuning fork: this one comes back off anything
    const w = W(), br = mat('#e2a848', { roughness: 0.22, metalness: 1 });
    add(g, rbox(0.056, 0.07, 0.34, 0.02), ink, 0, 0, -0.07); add(g, tube(0.03, 0.034, 0.36, 20), w, 0, 0.004, -0.42, Q);
    for (let i = 0; i < 6; i++) add(g, new THREE.TorusGeometry(0.036 - i * 0.0012, 0.0038, 8, 24), br, 0, 0.004, -0.28 - i * 0.052);
    add(g, tube(0.014, 0.018, 0.22, 14), br, 0, 0.004, -0.7, Q); add(g, rbox(0.078, 0.02, 0.03, 0.008), br, 0, 0.004, -0.81);
    for (const s of [-1, 1]) add(g, rbox(0.014, 0.02, 0.36, 0.005), br, s * 0.032, 0.004, -0.99);
    scope(g, 0.092, -0.1, 0.22, ink, glass);
    add(g, rbox(0.044, 0.1, 0.26, 0.022), w, 0, -0.03, 0.24, -0.08); add(g, rbox(0.05, 0.115, 0.022, 0.008), mat('#15161f', { roughness: 0.95 }), 0, -0.04, 0.375);
    add(g, rbox(0.04, 0.115, 0.046, 0.016), mat('#1a1b26', { roughness: 0.9 }), 0, -0.085, 0.055, 0.34); add(g, tube(0.032, 0.032, 0.05, 18), br, 0, -0.055, -0.12, 0, 0, Q);
    const bolt = new THREE.Group(); add(bolt, tube(0.007, 0.007, 0.055, 10), br, 0.028, 0, 0, 0, 0, Q + 0.4); add(bolt, new THREE.SphereGeometry(0.012, 12, 10), br, 0.052, -0.012, 0); bolt.position.set(0.024, 0.012, 0.02); g.add(bolt); g.userData.bolt = bolt;
    if (hands) { Rh.position.set(0.012, -0.09, 0.075); L.position.set(-0.012, -0.045, -0.38); g.add(Rh, L); }
    g.userData.muzzle = [0, 0.004, -1.18];
  } else if (id === 'hummingbird') {
    const sheen = mat('#1fae9e', { roughness: 0.18, metalness: 0.7, envMapIntensity: 1.5 }), w = W();
    add(g, rbox(0.044, 0.062, 0.24, 0.018), sheen, 0, 0.012, -0.08); add(g, tube(0.012, 0.012, 0.3, 14), st, 0, 0.026, -0.3, Q); add(g, tube(0.018, 0.014, 0.05, 14), w, 0, 0.026, -0.44, Q);
    const cap = mat('#c8fbff', { roughness: 0.05, transparent: true, opacity: 0.5, emissive: '#5fe6ff', emissiveIntensity: 0.6 }); add(g, new THREE.CapsuleGeometry(0.02, 0.09, 6, 16), cap, 0, 0.062, -0.06, Q);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(g, rbox(0.003, 0.034 - i * 0.006, 0.075, 0.0015), i % 2 ? w : sheen, s * (0.026 + i * 0.006), 0.03 + i * 0.008, 0.02 + i * 0.018, 0.5, s * 0.35, s * -0.4);
    add(g, rbox(0.036, 0.115, 0.046, 0.016), w, 0, -0.065, 0.025, 0.28); add(g, new THREE.TorusGeometry(0.022, 0.004, 6, 14, Math.PI), st, 0, -0.026, -0.035, 0, Q, Math.PI);
    if (hands) { Rh.position.set(0.01, -0.07, 0.045); g.add(Rh); }
    g.userData.muzzle = [0, 0.026, -0.47];
  } else if (id === 'rose') {
    const blade = mat('#f1f4fb', { metalness: 1, roughness: 0.12, envMapIntensity: 1.6 }), stem = mat('#2f7a3f'), red = mat('#e8365d', { roughness: 0.5, side: THREE.DoubleSide });
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.03, 0.06, 0.016, 0.15); sh.quadraticCurveTo(0.008, 0.2, 0, 0.235); sh.quadraticCurveTo(-0.008, 0.2, -0.016, 0.15); sh.quadraticCurveTo(-0.03, 0.06, 0, 0);
    add(g, new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), blade, 0, 0, -0.06, -Q);
    for (const s of [-1, 1]) add(g, new THREE.ConeGeometry(0.006, 0.05, 6), stem, s * 0.026, 0, -0.045, 0, 0, s * -1.25);
    add(g, tube(0.0085, 0.0105, 0.12, 10), stem, 0, 0, 0.005, Q); for (let i = 0; i < 4; i++) add(g, new THREE.ConeGeometry(0.004, 0.014, 5), stem, Math.cos(i * 2) * 0.011, Math.sin(i * 2) * 0.011, -0.03 + i * 0.024, 0, 0, i * 2 - Q);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.006 + i * 0.0022; add(g, new THREE.SphereGeometry(0.017 + i * 0.0008, 10, 8, 0, 2.4, 0.3, 1.5), red, Math.cos(a) * k, Math.sin(a) * k, 0.082 - i * 0.0012, Q, a, 0); }
    if (hands) { Rh.position.set(0.012, -0.018, 0.045); Rh.rotation.set(0.2, 0.35, 0.9); g.add(Rh); }
  } else if (id === 'vinyl') {
    const c = canvas(512, 512), x = c.getContext('2d'); x.fillStyle = '#17171f'; x.fillRect(0, 0, 512, 512);
    for (let r = 88; r < 252; r += 2) { x.strokeStyle = r % 26 < 3 ? '#0a0a0e' : `rgba(150,156,190,${0.1 + 0.22 * ((r * 7) % 5) / 5})`; x.lineWidth = 1; x.beginPath(); x.arc(256, 256, r, 0, TAU); x.stroke(); }
    x.save(); x.beginPath(); x.arc(256, 256, 84, 0, TAU); x.clip(); x.drawImage(painting('crosswalk'), 260, 0, 500, 500, 172, 172, 168, 168); x.restore(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(256, 256, 84, 0, TAU); x.stroke(); x.fillStyle = '#0a0a0e'; x.beginPath(); x.arc(256, 256, 8, 0, TAU); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.center.set(0.5, 0.5);
    const face = mat('#ffffff', { map: t, roughness: 0.24, metalness: 0.35, envMapIntensity: 1.5 }), edge = mat('#101016', { roughness: 0.3 });
    const disc = new THREE.Mesh(tube(0.15, 0.15, 0.005, 56), [edge, face, face]); g.add(disc);
    if (hands) { const h = new THREE.Group(); Rh.position.set(0.06, -0.01, 0.13); Rh.rotation.set(0.12, 0.35, 0.15); h.add(Rh); g.add(h); }
    g.rotation.x = 0.52; g.rotation.z = -0.22;
  }
  g.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  return g;
}

// ---- skateboard ---------------------------------------------------------------
export function buildBoardVM(accent, wrap = 'plain') {
  const b = new THREE.Group(), w = wrapMaterial(wrap, accent), grip = mat('#23242f', { roughness: 1 });
  const sh = new THREE.Shape(); const W = 0.14, L = 0.47; sh.moveTo(-W, -L + W); sh.absarc(0, -L + W, W, Math.PI, TAU); sh.lineTo(W, L - W); sh.absarc(0, L - W, W, 0, Math.PI); sh.lineTo(-W, -L + W);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 14 }).rotateX(-Q);
  const bend = (g2) => { const p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const z = Math.abs(p.getZ(i)); if (z > 0.3) p.setY(i, p.getY(i) + (z - 0.3) * (z - 0.3) * 2.6); } g2.computeVertexNormals(); return g2; };
  if (w.map) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.4, uv.getY(i) * 2.4); }
  add(b, bend(geo), w, 0, -0.014, 0);
  const s2 = new THREE.ShapeGeometry(sh, 14).rotateX(-Q); add(b, bend(s2), grip, 0, 0.0155, 0).scale.set(0.97, 1, 0.985);
  const wm = mat('#f6efe0', { roughness: 0.4 }), tr = steel();
  for (const z of [-0.29, 0.29]) { add(b, rbox(0.06, 0.03, 0.09, 0.008), tr, 0, -0.03, z); add(b, tube(0.009, 0.009, 0.24, 8), tr, 0, -0.05, z, 0, 0, Q); for (const s of [-1, 1]) { const wh = add(b, tube(0.036, 0.036, 0.042, 16), wm, s * 0.115, -0.055, z, 0, 0, Q); add(wh, tube(0.014, 0.014, 0.046, 8), tr); } for (const [x, q] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]]) add(b, tube(0.005, 0.005, 0.003, 6), tr, x, 0.018, z + q); }
  return b;
}

// ---- the watchers ---------------------------------------------------------------
const coneMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { c: { value: new THREE.Color('#fff') }, a: { value: 0.1 }, t: { value: 0 } },
  vertexShader: 'varying float vL; varying vec3 vN, vV; void main(){ vL = -position.z / 18.; vN = normalMatrix * normal; vec4 v = modelViewMatrix * vec4(position, 1.); vV = -v.xyz; gl_Position = projectionMatrix * v; }',
  fragmentShader: 'uniform vec3 c; uniform float a, t; varying float vL; varying vec3 vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV) + 1e-5)); float e = smoothstep(0., .5, f) * smoothstep(.0, .06, vL) * pow(clamp(1. - vL, 0., 1.), 1.8); float nearCut = smoothstep(1., 6., length(vV)); float scan = .86 + .14 * sin(vL * 90. - t * 7.); gl_FragColor = vec4(c, a * e * nearCut * scan); }',
});
const coneGeo = (() => { let g = null; return () => { if (!g) { const len = 18; g = new THREE.ConeGeometry(Math.tan(20 * Math.PI / 180) * len, len, 36, 1, true).translate(0, -len / 2, 0).rotateX(Q); g.computeVertexNormals(); } return g; }; })();

function eye(g, m, z, s, glowCol) {
  add(g, tube(0.34 * s, 0.38 * s, 0.16 * s, 28), m.ink, 0, 0, z, Q); add(g, tube(0.29 * s, 0.31 * s, 0.14 * s, 28), m.steel, 0, 0, z - 0.12 * s, Q); add(g, tube(0.31 * s, 0.27 * s, 0.06 * s, 28), m.ink, 0, 0, z - 0.2 * s, Q);
  const lens = add(g, new THREE.SphereGeometry(0.3 * s, 26, 14, 0, TAU, 0, 0.95), m.glass, 0, 0, z - 0.04 * s, -Q);
  const irisM = new THREE.MeshBasicMaterial({ color: glowCol }); const iris = add(g, new THREE.TorusGeometry(0.175 * s, 0.03 * s, 8, 30), irisM, 0, 0, z - 0.235 * s);
  const pupil = add(g, new THREE.CircleGeometry(0.055 * s, 18), irisM, 0, 0, z - 0.268 * s, 0, Math.PI);
  return { lens, iris, pupil, irisM };
}

export function buildTarget(kind, col, col2) {
  if (kind !== 'director') return buildBird(kind, col, col2);
  const g = new THREE.Group(), u = { kind, spin: [], doors: null };
  const m = { shell: mat('#f3ecdf', { roughness: 0.34 }), acc: mat(col, { roughness: 0.35, emissive: col, emissiveIntensity: 0.12 }), ink: mat('#252736', { roughness: 0.4, metalness: 0.4 }), steel: steel(), glass: mat('#0d1330', { roughness: 0.03, metalness: 0.7, envMapIntensity: 2.2 }) };
  {
    const body = add(g, rbox(3.4, 3, 4.2, 0.4), mat('#2b2636', { roughness: 0.42, metalness: 0.35 })); void body;
    add(g, rbox(3.5, 0.3, 4.3, 0.1), m.acc, 0, 0.85, 0); add(g, rbox(3.5, 0.3, 4.3, 0.1), m.acc, 0, -0.95, 0);
    for (const [z, r] of [[-0.9, 1.25], [1.35, 1.05]]) { const h = new THREE.Group(); h.position.set(0, 1.5 + r * 0.85, z); add(h, tube(r, r, 0.34, 40), m.shell, 0, 0, 0, 0, 0, Q); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; for (const s of [-1, 1]) add(h, new THREE.CircleGeometry(r * 0.24, 20), m.ink, s * 0.175, Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, 0, s * Q, 0); } for (const s of [-1, 1]) add(h, tube(r * 0.16, r * 0.16, 0.1, 16), m.acc, s * 0.2, 0, 0, 0, 0, Q); g.add(h); u.spin.push(h); h.userData.axis = 'x'; }
    Object.assign(u, eye(g, m, -2.3, 2.9, new THREE.Color(col).multiplyScalar(1.6)));
    add(g, tube(0.8, 1.35, 1, 32), m.ink, 0, 0, -2.3, -Q);
    u.lids = [1, -1].map((s) => { const o = new THREE.Group(), lm = mat('#453a52', { roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide }); o.position.set(0, 0, -2.55); const l = add(o, new THREE.SphereGeometry(1.34, 36, 14, 0, TAU, 0, Q), lm, 0, 0, 0, s > 0 ? 0 : Math.PI); l.scale.set(1, 0.98, 0.9);
      add(o, new THREE.TorusGeometry(1.35, 0.075, 10, 44), m.acc, 0, 0, 0, Q).scale.set(1, 0.9, 1); // the edge of the lid
      for (const a of [0.42, 0.84]) { const r = 1.345 * Math.cos(a); add(o, new THREE.TorusGeometry(r, 0.035, 8, 40), m.ink, 0, s * 1.33 * Math.sin(a), 0, Q).scale.set(1, 0.9, 1); }
      g.add(o); return o; });
    // four small eyes on arms: these are what you shoot first
    u.pods = [[-3.1, 1.5], [3.1, 1.5], [-3.1, -1.4], [3.1, -1.4]].map(([x, y]) => { const p = new THREE.Group(); p.position.set(x, y, -0.6); add(g, tube(0.12, 0.18, 1.7, 10), m.steel, x * 0.68, y * 0.86, -0.5, 0, 0, Math.sign(x) * Q + Math.sign(x * y) * 0.3); add(p, new THREE.SphereGeometry(0.62, 26, 18), m.shell); add(p, new THREE.TorusGeometry(0.64, 0.07, 10, 34), m.acc); const e = eye(p, { ...m }, -0.52, 1.15, new THREE.Color(col).multiplyScalar(1.8)); const lid = add(p, new THREE.SphereGeometry(0.7, 24, 10, 0, TAU, 0, Q), mat('#453a52', { roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide })); add(lid, new THREE.TorusGeometry(0.7, 0.04, 8, 30), m.acc, 0, 0, 0, Q); p.userData = { ...e, lid }; g.add(p); return p; });
    const cm = coneMat(); cm.uniforms.c.value.set('#fff2d0'); const cone = new THREE.Mesh(coneGeo(), cm); cone.position.z = -2.9; cone.scale.set(1.5, 1.5, 2.2); cone.renderOrder = 5; g.add(cone); u.cone = cone; u.coneMat = cm;
  }
  g.traverse((o) => { if (o.isMesh && !(o.material.transparent)) o.castShadow = true; });
  g.userData = u;
  return g;
}

// ---- you, seen from outside -------------------------------------------------------
// Everyone is a real body in cut cloth (people.js). The colour given is the colour they are known by.
export function buildAvatar(accent, { ghost = null, wrap = 'plain', gun = 'mural', look = YOU, bake = false } = {}) {
  const g = new THREE.Group(), P = buildPerson(look, { top: accent }, ghost); g.add(P.root); const J = P.J;
  const gunRoot = new THREE.Group(), G = { scale: 0.92, one: false, board: null }; P.root.add(gunRoot); let weapon = null;
  const setGun = (id, wr = wrap) => { if (weapon) gunRoot.remove(weapon); weapon = buildWeapon(id, accent, wr); if (bake) weapon = paintOne(weapon); G.one = id === 'vinyl' || id === 'rose'; G.scale = G.one ? 1.4 : 0.92; weapon.scale.setScalar(G.scale); weapon.traverse((o) => { if (o.isMesh) { if (ghost) o.material = ghost; else o.castShadow = true; } }); gunRoot.add(weapon); g.userData.gunId = id; };
  setGun(gun);
  const board = ghost ? new THREE.Group() : buildBoardVM(accent, wrap); if (ghost) add(board, rbox(0.28, 0.03, 0.94, 0.01), ghost); board.position.y = 0.1; g.add(board); if (!ghost) board.traverse((o) => { if (o.isMesh) o.castShadow = true; }); G.board = board;
  const limb = (a, b) => ({ j: J[a], k: J[b] });
  g.userData = { board, setGun, gunRoot, P, head: J.head, hips: J.hips, spine: J.spine, chest: J.chest, arms: [limb('uaR', 'faR'), limb('uaL', 'faL')], legs: [limb('thR', 'shR'), limb('thL', 'shL')], pose: poser(P, gunRoot, G), fall: (t, dx, dz, head, seed) => fall(P, gunRoot, t, dx, dz, head, seed), rise: () => rise(P) };
  return g;
}
/** many small painted parts become one mesh */
function paintOne(w) { const h = new THREE.Group(); h.add(w); const j = new THREE.Bone(); h.add(j); const m = skin(h, [j], { rough: 0.45 }); const o = new THREE.Mesh(m.geometry, m.material); m.geometry.deleteAttribute('skinIndex'); m.geometry.deleteAttribute('skinWeight'); return o; }

export function ghostMaterial(col) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, a: { value: 0.5 } },
    vertexShader: 'varying vec3 vN, vV; void main(){ vN = normalMatrix * normal; vec4 v = modelViewMatrix * vec4(position, 1.); vV = -v.xyz; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform vec3 c; uniform float a; varying vec3 vN, vV; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float n = smoothstep(1.2, 3.5, length(vV)); gl_FragColor = vec4(c * (.18 + f * f * 1.5), a * n); }' });
  return m;
}
