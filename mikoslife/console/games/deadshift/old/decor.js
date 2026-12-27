// DEAD SHIFT — set dressing: everything in ORPHEUM-6 you can't use but would miss. Merged into a handful of
// meshes (one per material), so a full room costs about as much to draw as one zombie.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ps2, edges , thin } from '../ps2.js';
import { rnd, paint } from '../textures.js';
import { reel } from '../film.js';

const C2 = 2; // cell size
const cc = (x) => (x + 3) * C2 + 1, cz = (z) => z * C2 + 1; // layout cell -> world centre

/** collects coloured primitives and merges them per material */
const FLAT = new Set(['glow', 'powered', 'add', 'pool', 'glass', 'g', 'lit', 'neon', 'wet']); // stuff that shines or is seen through: no paint on it
export class Batch {
  constructor() { this.g = {}; }
  add(key, geo, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], c = 0xffffff, c2 = null, edge = true } = {}) {
    const type = { BoxGeometry: 'box', CylinderGeometry: 'cyl', ConeGeometry: 'cyl' }[geo.type], g = geo.index ? geo.toNonIndexed() : geo;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));
    const n = g.attributes.position.count, col = new Float32Array(n * 3), a = new THREE.Color(c), b = c2 === null ? a : new THREE.Color(c2);
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, t = new THREE.Color();
    for (let i = 0; i < n; i++) { t.copy(a); if (c2 !== null) t.lerp(b, (g.attributes.position.getY(i) - y0) / Math.max(1e-5, y1 - y0)); col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!FLAT.has(key)) edges(g, type, s, edge); g.applyMatrix4(m);
    (this.g[key] || (this.g[key] = [])).push(g);
    return this;
  }
  box(key, x, y, z, sx, sy, sz, c, r = [0, 0, 0], c2 = null) { return this.add(key, new THREE.BoxGeometry(sx, sy, sz), { p: [x, y, z], r, c, c2, edge: !this.plain }); }
  cyl(key, x, y, z, r0, r1, h, c, r = [0, 0, 0], seg = 8, c2 = null, open = false) { return this.add(key, new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), { p: [x, y, z], r, c, c2 }); }
  quad(key, x, y, z, w, h, c, r = [0, 0, 0], c2 = null) { return this.add(key, new THREE.PlaneGeometry(w, h), { p: [x, y, z], r, c, c2 }); }
  /** a pipe through a list of points */
  pipe(key, pts, rad, c, seg = 6) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a), l = d.length();
      const g = new THREE.CylinderGeometry(rad, rad, l + rad, seg, 1).toNonIndexed(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      this.add(key, g, { p: a.add(b).multiplyScalar(0.5).toArray(), c });
      if (i) this.add(key, new THREE.SphereGeometry(rad * 1.35, seg, 4), { p: pts[i], c });
    }
    return this;
  }
  build(group, mats, opt = {}) {
    const out = {};
    for (const [k, list] of Object.entries(this.g)) {
      const m = new THREE.Mesh(mergeGeometries(list, false), mats[k]); m.matrixAutoUpdate = false; m.castShadow = !!opt.cast?.includes(k); m.receiveShadow = !!opt.cast?.includes(k); m.renderOrder = opt.order ?? 0;
      group.add(m); out[k] = m;
    }
    return out;
  }
}

const POSTERS = [
  { t: 'THE LONG', b: 'NIGHT SHIFT', c: ['#c9a24a', '#5a1410', '#171008'], art: 'moon' },
  { t: 'HE NEVER', b: 'LEFT THE BOOTH', c: ['#d8cfae', '#23303a', '#0c0f12'], art: 'booth' },
  { t: 'UNDER', b: 'THE VELVET', c: ['#e0b060', '#7a1622', '#1a0508'], art: 'curtain' },
  { t: 'SIX REELS', b: 'TO MORNING', c: ['#d6d0b8', '#2f4a3b', '#0f1712'], art: 'reels' },
];
function poster(P) {
  return paint(88, 128, (x, w, h) => {
    x.fillStyle = P.c[1]; x.fillRect(0, 0, w, h); x.fillStyle = P.c[2]; x.fillRect(4, 4, w - 8, h - 8);
    const cx = w / 2;
    if (P.art === 'moon') { x.fillStyle = P.c[0]; x.beginPath(); x.arc(cx, 48, 24, 0, 7); x.fill(); x.fillStyle = P.c[1]; for (let i = 0; i < 6; i++) x.fillRect(8 + i * 13, 58 - (i * 7) % 17, 11, 40); x.fillStyle = P.c[2]; x.beginPath(); x.arc(cx, 60, 6, 0, 7); x.fill(); x.fillRect(cx - 7, 65, 14, 32); }
    if (P.art === 'booth') { x.fillStyle = P.c[0]; x.beginPath(); x.moveTo(cx, 34); x.lineTo(w - 6, 96); x.lineTo(6, 96); x.fill(); x.fillStyle = P.c[2]; x.fillRect(cx - 9, 26, 18, 13); x.beginPath(); x.arc(cx - 8, 21, 7, 0, 7); x.arc(cx + 8, 21, 7, 0, 7); x.fill(); x.fillStyle = P.c[1]; x.fillRect(cx - 4, 74, 8, 22); x.beginPath(); x.arc(cx, 70, 5, 0, 7); x.fill(); }
    if (P.art === 'curtain') { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? P.c[1] : '#4c0c14'; x.beginPath(); x.moveTo(4 + i * 5, 10); x.lineTo(9 + i * 5, 10); x.lineTo(i < 8 ? 9 + i * 3 : 40 + i * 3, 98); x.lineTo(i < 8 ? 4 + i * 3 : 36 + i * 3, 98); x.fill(); } x.fillStyle = P.c[0]; for (const k of [-1, 1]) { x.beginPath(); x.arc(cx + k * 5, 62, 2.4, 0, 7); x.fill(); } }
    if (P.art === 'reels') { for (let i = 0; i < 6; i++) { const a = [cx - 20 + (i % 2) * 40, 26 + Math.floor(i / 2) * 27]; x.fillStyle = i === 5 ? P.c[1] : P.c[0]; x.beginPath(); x.arc(a[0], a[1], 12, 0, 7); x.fill(); x.fillStyle = P.c[2]; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(a[0] + Math.cos(k * 1.257) * 7, a[1] + Math.sin(k * 1.257) * 7, 2.6, 0, 7); x.fill(); } } }
    x.fillStyle = P.c[0]; x.textAlign = 'center'; x.font = '900 13px Impact, sans-serif'; x.fillText(P.t, cx, 110); x.font = '900 9px Impact, sans-serif'; x.fillText(P.b, cx, 121);
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 60, w, 1); x.fillRect(cx, 0, 1, h); // folds
  }, 22);
}

let _glow;
export const glow = () => _glow || (_glow = paint(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#777'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, 0));
/** light in dusty air: brightest where you look through the middle, gone at the edges */
export function airMat(color) {
  const m = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 0 } }, vertexColors: true,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec3 vN; varying vec3 vV; varying vec3 vC; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC * vC * f * f * f * uA, 1.0); }' });
  Object.defineProperty(m, 'opacity', { get() { return this.uniforms.uA.value; }, set(v) { if (this.uniforms) this.uniforms.uA.value = v; } });
  return m;
}

export class Decor {
  constructor(L) {
    this.L = L; const T = L.tex, scene = L.scene, g = this.group = new THREE.Group(); scene.add(g);
    this.mats = {
      lam: ps2(new THREE.MeshLambertMaterial({ map: T.neutral, vertexColors: true })),
      metal: ps2(new THREE.MeshPhongMaterial({ map: T.neutral, vertexColors: true, shininess: 34, specular: 0x55504a })),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      powered: new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x222222 }), // lit only when the power is on
      add: thin(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })),
      air: airMat(0xffffff), glowfloor: new THREE.MeshBasicMaterial({ map: glow(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 }),
      addPow: thin(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })),
    };
    this.mats.air.opacity = 1; const b = new Batch();
    this.lobby(b); this.corridor(b); this.theater(b); this.lab(b); this.boilers(b); this.windows(b); this.clutter(b);
    this.meshes = b.build(g, this.mats, { cast: ['lam', 'metal'] });
    for (const k of ['add', 'addPow', 'air', 'glowfloor']) if (this.meshes[k]) this.meshes[k].renderOrder = 3;
    this.lampCones(); this.fogAndDust(); this.screenSetup();
  }

  /** flat picture on a wall: face normal (nx, nz) */
  hang(tex, x, y, z, w, h, nx, nz, { basic = false, color = 0xffffff, transparent = false } = {}) {
    const M = basic ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ps2(new M({ map: tex, color, transparent, depthWrite: !transparent, polygonOffset: true, polygonOffsetFactor: -1 })));
    m.position.set(x + nx * 0.03, y, z + nz * 0.03); m.rotation.y = Math.atan2(nx, nz); this.group.add(m); return m;
  }

  lobby(b) {
    const T = this.posters = POSTERS.map(poster), brass = 0xb08a3c, x0 = 30, x1 = 54, z0 = 42, z1 = 62;
    const frame = (i, x, z, nx, nz) => { this.hang(T[i % 4], x, 2.15, z, 1.15, 1.68, nx, nz); const a = nz ? 0 : Math.PI / 2; b.box('metal', x + nx * 0.01, 3.02, z + nz * 0.01, 1.3, 0.07, 0.08, brass, [0, a, 0]); b.box('metal', x + nx * 0.01, 1.28, z + nz * 0.01, 1.3, 0.07, 0.08, brass, [0, a, 0]); for (const s of [-1, 1]) b.box('metal', x + (nz ? s * 0.62 : nx * 0.01), 2.15, z + (nz ? nz * 0.01 : s * 0.62), 0.07, 1.8, 0.07, brass); };
    frame(0, 36.6, z0, 0, 1); frame(1, 47.4, z0, 0, 1); frame(2, 50.6, z0, 0, 1); frame(3, x0, 47.2, 1, 0); frame(2, x0, 59, 1, 0); frame(1, x1, 52.8, -1, 0); frame(0, 42, z1, 0, -1);
    // the sign over the doors
    const letters = (on) => paint(256, 40, (x, w, h) => { x.clearRect(0, 0, w, h); x.font = '900 36px Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; 'ORPHEUM'.split('').forEach((c, i) => { const lit = on || ![1, 4].includes(i); x.fillStyle = lit ? '#ffd9a0' : '#3a1c12'; x.fillText(c, 26 + i * 34, h / 2 + 2); }); }, 0);
    this.signOn = letters(true); this.signOff = letters(false);
    this.sign = this.hang(this.signOff, 42, 3.42, z0 + 0.12, 5.4, 0.84, 0, 1, { basic: true, transparent: true }); this.sign.material.fog = false;
    b.box('metal', 42, 3.42, z0 + 0.05, 6.0, 1.06, 0.08, 0x2a1a12); b.box('metal', 42, 3.98, z0 + 0.12, 6.2, 0.08, 0.2, brass); b.box('metal', 42, 2.86, z0 + 0.12, 6.2, 0.08, 0.2, brass);
    for (let i = 0; i < 16; i++) for (const y of [3.98, 2.86]) b.box(i % 3 === 1 ? 'powered' : 'glow', 39.1 + i * 0.387, y, z0 + 0.24, 0.07, 0.07, 0.05, 0xffb860);
    // ticket desk with its booth lamp, bell and ledger
    b.box('lam', 42, 0.52, 51, 4.0, 1.04, 1.3, 0x5a3420, [0, 0, 0], 0x7a4a2c); b.box('lam', 42, 1.08, 51, 4.24, 0.1, 1.5, 0x8a5a34);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box('metal', 40.4 + i * 0.8, 0.55, 51 + s * 0.66, 0.05, 0.8, 0.03, brass);
    for (const x of [40, 44]) b.box('metal', x, 1.75, 50.4, 0.08, 1.3, 0.08, brass); b.box('metal', 42, 2.42, 50.4, 4.1, 0.12, 0.14, brass);
    b.cyl('metal', 43.3, 1.2, 51.2, 0.09, 0.07, 0.14, 0x2c3a28); b.cyl('metal', 43.3, 1.36, 51.2, 0.02, 0.02, 0.26, brass); b.box('glow', 43.3, 1.5, 51.2, 0.36, 0.1, 0.16, 0x7dffa0); b.cyl('add', 43.3, 1.28, 51.2, 0.5, 0.14, 0.42, 0x0a2a12, [0, 0, 0], 8, 0x2a7a3a, true);
    b.box('lam', 41.4, 1.15, 51.1, 0.5, 0.05, 0.36, 0xc8b890, [0, 0.2, 0]); b.cyl('metal', 40.7, 1.17, 50.9, 0.08, 0.05, 0.08, brass);
    // brass posts and rope toward the doors
    for (const s of [-1, 1]) { const px = 42 + s * 2.7; for (const z of [44, 46.4, 48.8]) { b.cyl('metal', px, 0.5, z, 0.04, 0.035, 1, brass); b.cyl('metal', px, 0.03, z, 0.17, 0.12, 0.06, brass); b.add('metal', new THREE.SphereGeometry(0.07, 6, 5), { p: [px, 1.03, z], c: brass }); }
      for (const z of [44, 46.4]) for (let k = 0; k < 6; k++) { const f = (k + 0.5) / 6; b.box('lam', px, 0.92 - Math.sin(f * Math.PI) * 0.26, z + f * 2.4, 0.06, 0.06, 0.44, 0x7a1018, [Math.cos(f * Math.PI) * 0.33, 0, 0]); } }
    // long benches and radiators against the walls
    for (const [x, z, a] of [[x0 + 0.2, 53, 1], [x0 + 0.2, 44.5, 1], [x1 - 0.2, 60, 1], [42, z1 - 0.2, 0]]) { b.box('lam', x, 0.46, z, a ? 0.4 : 2.6, 0.1, a ? 2.6 : 0.4, 0x7a1c1c); for (const s of [-1, 1]) b.box('lam', x + (a ? 0 : s * 1.1), 0.22, z + (a ? s * 1.1 : 0), a ? 0.34 : 0.1, 0.44, a ? 0.1 : 0.34, 0x2c1a10); }
    // beams overhead and a dead chandelier that isn't quite dead
    for (let i = 0; i < 4; i++) b.box('lam', 42, 4.08, z0 + 2.6 + i * 5, x1 - x0, 0.24, 0.34, 0x3a2c1c);
    b.cyl('metal', 42, 3.8, 55.4, 0.02, 0.02, 0.8, brass); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.cyl('metal', 42 + Math.cos(a) * 0.55, 3.3, 55.4 + Math.sin(a) * 0.55, 0.025, 0.05, 0.2, brass); b.box('metal', 42 + Math.cos(a) * 0.28, 3.24, 55.4 + Math.sin(a) * 0.28, 0.55, 0.03, 0.03, brass, [0, -a, 0]); b.box(i % 3 ? 'powered' : 'glow', 42 + Math.cos(a) * 0.55, 3.46, 55.4 + Math.sin(a) * 0.55, 0.06, 0.13, 0.06, 0xffc070); }
  }

  corridor(b) { // x 38..46, z 24..40
    const X0 = 38, X1 = 46;
    for (const [dx, y, r, c] of [[0.24, 3.1, 0.11, 0x5a3a26], [0.5, 3.18, 0.08, 0x3a4a48], [0.22, 2.7, 0.06, 0x6a5a3a]]) { b.pipe('metal', [[X0 + dx, y, 24], [X0 + dx, y, 40]], r, c); b.pipe('metal', [[X1 - dx, y, 24], [X1 - dx, y, 40]], r, c); }
    for (let z = 25; z < 40; z += 3) for (const x of [X0 + 0.3, X1 - 0.3]) b.box('metal', x, 2.94, z, 0.6, 0.05, 0.08, 0x23211d);
    b.pipe('metal', [[X0 + 0.24, 3.1, 33], [X0 + 0.24, 0.2, 33]], 0.09, 0x5a3a26); b.cyl('metal', X0 + 0.42, 1.3, 33, 0.18, 0.18, 0.05, 0x9a1c14, [0, 0, Math.PI / 2], 10);
    // cable tray and strip light housings
    b.box('metal', 42, 3.3, 32, 0.8, 0.06, 16, 0x2a2a28); for (let i = 0; i < 5; i++) b.pipe('lam', [[41.7 + i * 0.14, 3.24, 24], [41.7 + i * 0.14, 3.2 - (i % 2) * 0.12, 30], [41.7 + i * 0.14, 3.24, 40]], 0.028, [0x18181a, 0x6a1a14, 0x1c2a1c, 0x24222a, 0x18181a][i], 4);
    for (const z of [27, 36]) { b.box('metal', 43.4, 3.3, z, 0.3, 0.1, 1.5, 0x55584f); b.box('powered', 43.4, 3.23, z, 0.16, 0.05, 1.3, 0xc8e4ff); }
    // lockers, cart, stencils
    for (let i = 0; i < 4; i++) { b.box('metal', X0 + 0.2, 0.95, 35 + i * 0.62, 0.38, 1.9, 0.58, i === 2 ? 0x4c5a50 : 0x445048); b.box('lam', X0 + 0.4, 1.55, 35 + i * 0.62, 0.02, 0.18, 0.3, 0x14170f); b.box('metal', X0 + 0.4, 1.0, 35.2 + i * 0.62, 0.04, 0.14, 0.03, 0x9a9a8a); }
    b.box('metal', X0 + 0.36, 0.95, 37.6, 0.5, 1.88, 0.03, 0x445048, [0, 0.7, 0]);
    this.hang(paint(128, 48, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(214,206,170,0.75)'; x.font = '900 21px Impact, sans-serif'; x.fillText('STAFF ONLY', 8, 22); x.font = '900 13px Impact, sans-serif'; x.fillText('BELOW THIS POINT', 8, 42); }, 0), X1, 1.95, 27.4, 2.2, 0.82, -1, 0, { transparent: true });
    this.hang(paint(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.strokeStyle = 'rgba(200,40,28,0.8)'; x.lineWidth = 6; x.beginPath(); x.moveTo(6, 32); x.lineTo(50, 32); x.moveTo(34, 14); x.lineTo(52, 32); x.lineTo(34, 50); x.stroke(); }, 0), X0, 1.9, 26, 1, 1, 1, 0, { transparent: true });
  }

  theater(b) { // x 14..70, z 8..22
    const gold = 0xb8903c, Z0 = 8, Z1 = 22;
    // proscenium around the screen
    b.box('metal', 42, 6.86, Z0 + 0.16, 20.4, 0.28, 0.34, gold); b.box('metal', 42, 2.36, Z0 + 0.14, 18.8, 0.16, 0.28, gold);
    for (const s of [-1, 1]) { b.box('metal', 42 + s * 9.6, 4.6, Z0 + 0.16, 0.5, 4.6, 0.34, gold); for (let i = 0; i < 7; i++) { const w = 0.34; b.box('lam', 42 + s * (10.3 + i * 0.32), 3.5, Z0 + 0.2 + (i % 2) * 0.1, w, 7, 0.22, i % 2 ? 0x5a0c12 : 0x7c1219); } b.box('metal', 42 + s * 11.2, 2.7, Z0 + 0.36, 2.4, 0.09, 0.1, gold, [0, 0, s * 0.08]); }
    for (let i = 0; i < 14; i++) { const f = i / 13 * 2 - 1; b.box('lam', 42 + f * 9, 6.5 - (1 - f * f) * -0.25 - Math.abs(Math.sin(i * Math.PI / 3.25)) * 0.24, Z0 + 0.32, 1.42, 0.7, 0.14, i % 2 ? 0x6a0e14 : 0x80141c); }
    // low stage lip with footlights
    for (const [p, q] of [[32.5, 35.0], [37.4, 41.6], [44.4, 51.5]]) b.box('lam', (p + q) / 2, 0.11, Z0 + 0.7, q - p, 0.22, 0.24, 0x4a2a16); for (let i = 0; i < 15; i++) { const X = 33 + i * 1.286; if ((X > 34.9 && X < 37.5) || (X > 41.4 && X < 44.6)) continue; /* open at the stage door, and where the Reforger stands */ b.box('metal', 33 + i * 1.286, 0.27, Z0 + 0.7, 0.24, 0.1, 0.16, gold); b.box('powered', 33 + i * 1.286, 0.3, Z0 + 0.62, 0.16, 0.05, 0.04, 0xffd890); }
    // sconces: brass fans with a warm bulb, throwing light up the drapes
    const sconce = (x, z, nx, nz) => { const a = Math.atan2(nx, nz); for (let i = -2; i <= 2; i++) b.box('metal', x + nx * 0.08 + (nz ? i * 0.1 : 0), 3.0 - Math.abs(i) * 0.05, z + nz * 0.08 + (nx ? i * 0.1 : 0), 0.07, 0.5, 0.05, gold, [0, a, 0]); b.box('powered', x + nx * 0.14, 2.95, z + nz * 0.14, 0.18, 0.22, 0.1, 0xffc070, [0, a, 0]);
      b.quad('addPow', x + nx * 0.06, 4.25, z + nz * 0.06, 1.7, 2.4, 0x5a2a10, [0, a, 0], 0x000000); };
    for (const x of [19, 26, 58, 65]) sconce(x, Z0, 0, 1); for (const x of [18, 26, 34, 50, 64]) sconce(x, Z1, 0, -1); sconce(14, 18, 1, 0); sconce(70, 12, -1, 0);
    // side balconies, too high to reach
    for (const [x, s] of [[16, 1], [68, -1]]) { b.box('lam', x, 4.4, 15, 4, 0.3, 6, 0x3c2214); b.box('lam', x + s * 1.9, 4.95, 15, 0.16, 0.9, 6, 0x6a1418); b.box('metal', x + s * 1.9, 5.42, 15, 0.24, 0.1, 6.1, gold); for (let i = 0; i < 6; i++) b.box('metal', x + s * 2.0, 4.95, 12.4 + i * 1.04, 0.05, 0.6, 0.3, gold); }
    // projection window over the door
    b.box('metal', 42, 5.3, Z1 - 0.06, 2.0, 1.2, 0.14, 0x1c1814); b.box('powered', 42, 5.3, Z1 - 0.15, 0.7, 0.5, 0.05, 0xfff4d8); b.box('metal', 42, 5.96, Z1 - 0.12, 2.3, 0.12, 0.24, gold); b.box('metal', 42, 4.66, Z1 - 0.12, 2.3, 0.12, 0.24, gold);
    // aisle runner, roof trusses
    b.quad('lam', 42, 0.012, 15.6, 2.6, 12.4, 0x5a1016, [-Math.PI / 2, 0, 0]); for (const s of [-1, 1]) b.quad('lam', 42 + s * 1.24, 0.016, 15.6, 0.1, 12.4, 0x9a7830, [-Math.PI / 2, 0, 0]);
    for (let x = 18; x < 70; x += 8) { b.box('metal', x, 6.8, 15, 0.22, 0.3, 14, 0x221e1a); for (let z = 9; z < 22; z += 2) b.box('metal', x, 6.5, z + 0.5, 0.08, 0.08, 1.5, 0x221e1a, [z % 4 < 2 ? 0.4 : -0.4, 0, 0]); }
  }

  lab(b) { // x 10..28, z 24..58
    const steel = 0x7a8680;
    // specimen tanks
    this.tanks = [];
    for (const z of [17, 19, 22]) {
      const x = cc(10), zz = cz(z);
      b.cyl('metal', x, 0.3, zz, 0.92, 0.86, 0.6, 0x39443f, [0, 0, 0], 12); b.cyl('metal', x, 2.62, zz, 0.86, 0.92, 0.36, 0x39443f, [0, 0, 0], 12);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.cyl('metal', x + Math.cos(a) * 0.8, 1.5, zz + Math.sin(a) * 0.8, 0.035, 0.035, 1.9, steel); }
      b.pipe('metal', [[x, 2.8, zz], [x, 3.3, zz], [x + 0.9, 3.3, zz]], 0.08, 0x4a5a52); b.box('glow', x - 0.88, 0.36, zz, 0.05, 0.07, 0.3, z === 19 ? 0xffb040 : 0x60ff90);
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.86, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x2a9a5a, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); liquid.position.set(x, 1.5, zz); this.group.add(liquid);
      // whoever is in there
      const s = new Batch(), skin = 0x4c5c46, tb = (r0, r1, h, p, r = [0, 0, 0], sc = [1, 1, 1]) => s.add('lam', new THREE.CylinderGeometry(r1, r0, h, 9), { p, r, s: sc, c: skin }), bl = (r, p, sc) => s.add('lam', new THREE.SphereGeometry(r, 9, 7), { p, s: sc, c: skin });
      tb(0.12, 0.19, 0.5, [0, 0.14, 0], [0, 0, 0], [1, 1, 0.68]); tb(0.13, 0.12, 0.2, [0, -0.14, 0], [0, 0, 0], [1, 1, 0.75]); tb(0.05, 0.05, 0.14, [0, 0.42, 0.03], [0.5, 0, 0]); bl(0.115, [0, 0.52, 0.08], [0.9, 1.15, 1]);
      for (const k of [-1, 1]) { bl(0.075, [k * 0.19, 0.34, 0], [1, 1, 1]); tb(0.04, 0.055, 0.34, [k * 0.25, 0.17, 0.03], [0.25, 0, k * 0.32]); tb(0.028, 0.04, 0.32, [k * 0.28, -0.1, 0.14], [-0.6, 0, k * -0.12]); tb(0.055, 0.085, 0.42, [k * 0.09, -0.42, 0.06], [-0.35, 0, k * 0.07]); tb(0.035, 0.055, 0.42, [k * 0.11, -0.78, 0.05], [0.4, 0, k * 0.02]); }
      const body = new THREE.Group(); s.build(body, this.mats); body.traverse((o) => (o.matrixAutoUpdate = true)); body.position.set(x, 1.5, zz); body.rotation.y = -Math.PI / 2; this.group.add(body);
      this.tanks.push({ x, z: zz, liquid, body, fill: 0, quest: z === 19, broken: false });
    }
    // machine racks with scopes along the west wall
    for (const z of [26.2, 45.4, 53.2]) { b.box('metal', 10.22, 1.0, z, 0.42, 2.0, 1.7, 0x46514c); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) b.box(rnd() < 0.5 ? 'glow' : 'powered', 10.45, 0.6 + j * 0.16, z - 0.6 + i * 0.16, 0.03, 0.06, 0.06, [0xff5030, 0x60ff80, 0xffc040][(i + j) % 3]); b.box('lam', 10.44, 1.5, z - 0.3, 0.03, 0.44, 0.6, 0x061008); for (let i = 0; i < 10; i++) b.box('powered', 10.47, 1.5 + Math.sin(i * 1.1 + z) * (i % 4 === 2 ? 0.17 : 0.04), z - 0.56 + i * 0.056, 0.02, 0.025, 0.05, 0x6affa0); for (let i = 0; i < 2; i++) { b.cyl('metal', 10.46, 1.52, z + 0.28 + i * 0.32, 0.12, 0.12, 0.05, 0x1c2220, [0, 0, Math.PI / 2], 10); b.box('lam', 10.5, 1.55, z + 0.28 + i * 0.32, 0.02, 0.1, 0.02, 0xd8503a, [0.7 * (i ? 1 : -1), 0, 0]); } }
    // chalkboard
    this.hang(paint(256, 112, (x, w, h, q) => { x.fillStyle = '#1e2c26'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(220,230,215,0.07)'; for (let i = 0; i < 40; i++) x.fillRect(q() * w, q() * h, 30, 6); x.strokeStyle = 'rgba(232,236,220,0.8)'; x.lineWidth = 1.5; x.beginPath(); x.arc(46, 52, 24, 0, 7); x.moveTo(46, 28); x.lineTo(46, 76); x.moveTo(22, 52); x.lineTo(70, 52); x.moveTo(80, 52); x.lineTo(120, 30); x.lineTo(120, 74); x.closePath(); x.stroke(); x.fillStyle = 'rgba(232,236,220,0.8)'; x.font = '700 13px "Courier New", monospace'; x.fillText('24 fps  ok', 140, 26); x.fillText('18 fps  sleep', 140, 46); x.fillText('6 fps   they stand', 126, 66); x.font = '700 17px "Courier New", monospace'; x.fillText('6:06 stop the clocks', 28, 100); x.fillRect(126, 69, 126, 2); }, 10), 18.2, 1.95, 24, 3.6, 1.56, 0, 1);
    b.box('lam', 18.2, 1.14, 24.09, 3.7, 0.06, 0.14, 0x6a5030);
    // hoses across the ceiling, gurney rails, drain
    for (let i = 0; i < 4; i++) b.pipe('metal', [[27.6, 3.2, 35 + i * 3.1], [20 - i, 3.24 - (i % 2) * 0.1, 35 + i * 3.1], [20 - i, 3.24, 57]], 0.06, i % 2 ? 0x4a5a52 : 0x5a4a38);
    for (const z of [30, 42, 52]) { b.box('metal', 19, 3.34, z, 2.6, 0.08, 0.34, 0x5a625c); b.box('powered', 19, 3.28, z, 2.4, 0.05, 0.1, 0xd8ffe8); }
    b.box('metal', 15, 0.012, 50, 0.7, 0.02, 0.7, 0x1a1e1c);
    // shelf of jars
    b.box('metal', 27.75, 1.5, 55.5, 0.4, 0.04, 2.6, steel); b.box('metal', 27.75, 2.0, 55.5, 0.4, 0.04, 2.6, steel); for (let i = 0; i < 12; i++) { const y = i < 6 ? 1.64 : 2.14, z = 54.4 + (i % 6) * 0.42; b.cyl('lam', 27.75, y, z, 0.08, 0.08, 0.22, [0x6a7a3a, 0x7a5a2a, 0x4a6a6a, 0x7a3a2a][i % 4]); b.cyl('metal', 27.75, y + 0.13, z, 0.085, 0.085, 0.04, 0x20201c); }
  }

  boilers(b) { // x 60..78, z 24..58
    const iron = 0x4a4038;
    for (const z of [cz(16), cz(23)]) {
      const x = cc(30.5);
      b.box('lam', x, 0.25, z, 3.9, 0.5, 5.9, 0x3a322a);
      b.cyl('metal', x, 1.95, z, 1.62, 1.62, 5.6, iron, [Math.PI / 2, 0, 0], 14); for (const k of [-2.6, -1.3, 0, 1.3, 2.6]) b.cyl('metal', x, 1.95, z + k, 1.68, 1.68, 0.14, 0x5a4a3a, [Math.PI / 2, 0, 0], 14);
      for (const s of [-1, 1]) { b.cyl('metal', x, 1.95, z + s * 2.86, 1.3, 1.62, 0.16, 0x352c25, [s * Math.PI / 2, 0, 0], 14); b.box('metal', x, 1.2, z + s * 2.98, 1.1, 0.8, 0.12, 0x2a221c); for (let i = 0; i < 5; i++) b.box('glow', x - 0.4 + i * 0.2, 1.2, z + s * 3.05, 0.11, 0.56, 0.03, 0xff7a1e, [0, 0, 0], 0xffc860); b.quad('glowfloor', x, 0.03, z + s * 4.3, 3.4, 3.2, 0xc8480c, [-Math.PI / 2, 0, 0]); }
      // gauges and side doors facing the aisle
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const gx = x + s * 1.6, gz = z - 1.6 + i * 1.6; b.cyl('metal', gx, 2.35, gz, 0.2, 0.2, 0.1, 0xb08a3c, [0, 0, Math.PI / 2], 10); b.cyl('lam', gx + s * 0.055, 2.35, gz, 0.16, 0.16, 0.02, 0xe8e0c8, [0, 0, Math.PI / 2], 10); b.box('lam', gx + s * 0.075, 2.4, gz, 0.02, 0.14, 0.025, 0xa01c10, [0.6 - i * 0.7, 0, 0]); }
      b.pipe('metal', [[x, 3.5, z - 1.4], [x, 4.7, z - 1.4], [x + 5.6, 4.7, z - 1.4]], 0.24, 0x5c3a26, 8); b.pipe('metal', [[x, 3.5, z + 1.4], [x, 5.2, z + 1.4]], 0.4, 0x3a322c, 10);
    }
    for (const [x, c, r] of [[62.3, 0x6a3a24, 0.16], [62.7, 0x3a4a48, 0.11], [77.7, 0x6a3a24, 0.16]]) b.pipe('metal', [[x, 4.6, 24.2], [x, 4.6, 57.8]], r, c, 8);
    for (const z of [30, 40, 50]) b.box('metal', 70, 5.0, z, 16, 0.26, 0.3, 0x2a2420);
    // steam drums at the valves
    for (const [x, z] of [[62.2, 29], [77.8, 39]]) b.pipe('metal', [[x, 4.6, z], [x, 1.7, z]], 0.12, 0x7a2c1c, 8); b.pipe('metal', [[65, 4.6, 57.8], [65, 1.7, 57.8]], 0.12, 0x7a2c1c, 8);
    // coal, chains, shovel, drums
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, d = rnd() * 1.1; b.box('lam', 76.9 - Math.abs(Math.cos(a) * d), 0.1 + rnd() * 0.5 * (1 - d / 1.2), 31.5 + Math.sin(a) * d * 1.5, 0.2 + rnd() * 0.16, 0.2, 0.22, 0x16130f, [rnd() * 3, rnd() * 3, 0]); }
    for (const [x, z] of [[69, 40], [66, 52]]) for (let i = 0; i < 9; i++) b.box('metal', x, 4.9 - i * 0.16, z, i % 2 ? 0.05 : 0.11, 0.17, i % 2 ? 0.11 : 0.05, 0x3c3833);
    for (const [x, z] of [[77.4, 55.6], [76.6, 56.6], [62.5, 36.6]]) { b.cyl('metal', x, 0.46, z, 0.34, 0.34, 0.92, 0x5a2a1a, [0, 0, 0], 10); b.cyl('metal', x, 0.93, z, 0.35, 0.35, 0.04, 0x2c1a12, [0, 0, 0], 10); }
    // the big fan, with whatever light is behind it
    b.cyl('metal', 77.86, 3.7, 47, 1.1, 1.1, 0.3, 0x241f1b, [0, 0, Math.PI / 2], 14, null, true); b.quad('glow', 77.94, 3.7, 47, 2.0, 2.0, 0x4a5a78, [0, -Math.PI / 2, 0]);
    const fan = new Batch(); for (let i = 0; i < 5; i++) fan.box('metal', 0, Math.cos(i * 1.2566) * 0.5, Math.sin(i * 1.2566) * 0.5, 0.05, 0.96, 0.34, 0x191613, [i * 1.2566, 0, 0]); fan.cyl('metal', 0, 0, 0, 0.16, 0.16, 0.2, 0x191613, [0, 0, Math.PI / 2]);
    this.fan = new THREE.Group(); fan.build(this.fan, this.mats); this.fan.position.set(77.74, 3.7, 47); this.group.add(this.fan);
    b.add('air', new THREE.CylinderGeometry(0.8, 1.9, 6.5, 24, 1, true), { p: [74.9, 2.5, 47], r: [0, 0, -Math.PI / 2 + 0.36], c: 0x000000, c2: 0x33445e });
    this.hang(paint(128, 32, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(224,200,150,0.7)'; x.font = '900 22px Impact, sans-serif'; x.fillText('ALL THREE AT ONCE', 2, 24); }, 0), 69, 1.9, 24, 3.2, 0.8, 0, 1, { transparent: true });
  }

  windows(b) { // cold night light behind the boards, and shafts of it across the floor
    for (const w of this.L.windows) {
      const back = 4.86, y = Math.atan2(-w.dx, -w.dz), X = w.x + w.dx * back, Z = w.z + w.dz * back;
      b.quad('glow', X, 2.3, Z, 5.9, 4.6, 0x3c5478, [0, y, 0], 0x070a12);
      for (let i = 0; i < 4; i++) { const o = -2.2 + i * 1.5 + rnd() * 0.5; b.box('lam', X - w.dx * 0.3 + (w.dz ? o : 0), 1.9 + rnd(), Z - w.dz * 0.3 + (w.dx ? o : 0), 0.14, 3.8 + rnd(), 0.14, 0x0a0908, [rnd() * 0.12, 0, rnd() * 0.16 - 0.08]); } // dead trees
      // the shaft: a slab of light from the opening to the floor, 3.4 m in
      const g = new THREE.BufferGeometry(), sx = w.dz ? 1 : 0, sz = w.dx ? 1 : 0, ix = w.x - w.dx * 1.04, iz = w.z - w.dz * 1.04, fx = ix - w.dx * 3.4, fz = iz - w.dz * 3.4;
      const P = (s, top, floor) => floor ? [fx + sx * s * 1.25 - (top ? 0 : -w.dx * 1.6), 0.02, fz + sz * s * 1.25 - (top ? 0 : -w.dz * 1.6)] : [ix + sx * s * 0.9, top ? 2.3 : 0.95, iz + sz * s * 0.9];
      const q = [], col = [], a = [0.055, 0.085, 0.14], z = [0, 0, 0];
      const face = (p1, p2, p3, p4) => { q.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4); col.push(...a, ...a, ...z, ...a, ...z, ...z); };
      face(P(-1, 1, 0), P(1, 1, 0), P(1, 1, 1), P(-1, 1, 1)); face(P(-1, 0, 0), P(1, 0, 0), P(1, 0, 1), P(-1, 0, 1)); for (const s of [-1, 1]) face(P(s, 0, 0), P(s, 1, 0), P(s, 1, 1), P(s, 0, 1));
      g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(q.length), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.length / 3 * 2), 2));
      (b.g.add || (b.g.add = [])).push(g);
      // frame
      for (const s of [-1, 1]) b.box('lam', ix + sx * s * 1.02, 1.62, iz + sz * s * 1.02, sx ? 0.14 : 0.12, 1.6, sz ? 0.14 : 0.12, 0x5a4026); b.box('lam', ix, 2.42, iz, sx ? 2.2 : 0.14, 0.16, sz ? 2.2 : 0.14, 0x5a4026); b.box('lam', ix, 0.88, iz, sx ? 2.3 : 0.26, 0.1, sz ? 2.3 : 0.26, 0x5a4026);
    }
  }

  clutter(b) { // paper, broken plaster, old blood
    const L = this.L, spots = [];
    for (let z = 0; z < 36; z++) for (let x = 0; x < 44; x++) if (L.k(x, z) === 2) spots.push([x, z]);
    for (let i = 0; i < 260; i++) {
      const [x, z] = spots[Math.floor(rnd() * spots.length)], X = x * 2 + rnd() * 2, Z = z * 2 + rnd() * 2, zone = L.zoneAt(x, z);
      if (rnd() < 0.5) b.quad('lam', X, 0.012 + rnd() * 0.004, Z, 0.2, 0.28, zone === 'e' ? 0x3a3026 : rnd() < 0.5 ? 0xb8ae90 : 0x8e8468, [-Math.PI / 2, 0, rnd() * 6]);
      else for (let k = 0; k < 3; k++) b.box('lam', X + (rnd() - 0.5) * 0.6, 0.04, Z + (rnd() - 0.5) * 0.6, 0.06 + rnd() * 0.14, 0.06, 0.06 + rnd() * 0.12, zone === 'c' ? 0x4a2c18 : 0x6a6454, [0, rnd() * 3, 0]);
    }
    const blood = paint(64, 64, (x, w, h, q) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(${46 + q() * 30 | 0},4,3,${0.4 + q() * 0.4})`; x.beginPath(); x.ellipse(32 + (q() - 0.5) * 38 * q(), 32 + (q() - 0.5) * 40 * q(), 1 + q() * 9, 1 + q() * 6, q() * 3, 0, 7); x.fill(); } }, 0);
    const bm = ps2(new THREE.MeshLambertMaterial({ map: blood, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), list = [];
    const lay = (x, y, z, s, rx, ry, rz) => { const g = new THREE.PlaneGeometry(s, s * (0.7 + rnd() * 0.8)); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); list.push(g); };
    for (let i = 0; i < 26; i++) { const [x, z] = spots[Math.floor(rnd() * spots.length)]; lay(x * 2 + 1, 0.018, z * 2 + 1, 0.8 + rnd() * 1.6, -Math.PI / 2, 0, rnd() * 6); }
    for (const w of L.windows) lay(w.innerX - w.dx * 0.9, 0.02, w.innerZ - w.dz * 0.9, 1.6 + rnd(), -Math.PI / 2, 0, rnd() * 6);
    for (const [x, z, ry] of [[33.2, 42.03, 0], [30.03, 56, Math.PI / 2], [10.03, 37.6, Math.PI / 2], [45.97, 38, -Math.PI / 2], [69, 57.97, Math.PI]]) lay(x, 1.3 + rnd() * 0.5, z, 1.4 + rnd() * 0.6, 0, ry, 0);
    const m = new THREE.Mesh(mergeGeometries(list), bm); m.matrixAutoUpdate = false; m.renderOrder = 1; this.group.add(m);
  }

  lampCones() { // soft cones under every lamp
    const g = new THREE.CylinderGeometry(0.22, 1.9, 1, 28, 1, true).toNonIndexed(), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = g.attributes.position.getY(i) > 0 ? 0.6 : 0; col.set([k, k, k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const o of this.L.lights) {
      const y = o.bulb.getWorldPosition(new THREE.Vector3()).y - 0.05, m = new THREE.Mesh(g, airMat(o.l.color));
      m.scale.set(1, y, 1); m.position.set(o.l.position.x, y / 2, o.l.position.z); m.renderOrder = 3; this.group.add(m); o.cone = m;
    }
  }

  fogAndDust() {
    // dust follows the player, wrapping in a 16 m box
    const N = 420, p = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) p[i] = rnd() * 16;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.dustMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color(0x6a5c48) } },
      vertexShader: 'uniform float uT; uniform vec3 uC; varying float vA; void main(){ vec3 q = position + vec3(sin(uT*0.21+position.z)*0.7, -uT*0.09 + sin(uT*0.33+position.x)*0.25, cos(uT*0.17+position.x)*0.7); q = mod(q - uC, 16.0) + uC - 8.0; vec4 mv = viewMatrix * vec4(q, 1.0); vA = smoothstep(8.0, 2.0, -mv.z) * smoothstep(0.25, 1.0, -mv.z) * step(q.y, 6.8) * step(0.0, q.y); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(5.0 / -mv.z, 1.0, 3.0); }',
      fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ gl_FragColor = vec4(uCol * vA, 1.0); }' });
    this.dust = new THREE.Points(g, this.dustMat); this.dust.frustumCulled = false; this.group.add(this.dust);
    // knee-high mist, drifting
    this.mistMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uCol: { value: new THREE.Color(0x20242c) }, uA: { value: 0.2 } },
      vertexShader: 'varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uT; uniform vec3 uCol; uniform float uA; varying vec3 vW; varying float vD;
        float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float k = n(vW.xz*0.33 + vec2(uT*0.07, vW.y*5.0)) * 0.6 + n(vW.xz*0.9 - vec2(uT*0.05, uT*0.03)) * 0.4; float a = smoothstep(0.38, 0.85, k) * uA * smoothstep(0.6, 3.5, vD); gl_FragColor = vec4(uCol, a); }` });
    for (const y of [0.18, 0.42]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(88, 72), this.mistMat); m.rotation.x = -Math.PI / 2; m.position.set(44, y, 36); m.renderOrder = 2; this.group.add(m); }
  }

  screenSetup() {
    const c = this.screenC = document.createElement('canvas'); c.width = 256; c.height = 60;
    this.sctx = c.getContext('2d'); this.screenTex = new THREE.CanvasTexture(c); this.screenTex.magFilter = THREE.NearestFilter; this.screenTex.minFilter = THREE.LinearFilter; this.screenTex.generateMipmaps = false; this.screenTex.colorSpace = THREE.SRGBColorSpace;
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 4.3), new THREE.MeshBasicMaterial({ map: this.screenTex, color: 0x181a1e })); this.screen.position.set(42, 4.6, 8.06); this.group.add(this.screen);
    // the beam, from the booth to the screen
    // seven nested pyramids, so its edges fade instead of cutting
    const g = new THREE.BufferGeometry(), a = [42, 5.3, 21.8], p = [], col = [], c0 = 0.2, c1 = 0.05;
    for (let n = 0; n < 7; n++) { const w = 9.4 * (1 - n * 0.13), h = 2.2 * (1 - n * 0.13), q = [[42 - w, 4.6 - h], [42 + w, 4.6 - h], [42 + w, 4.6 + h], [42 - w, 4.6 + h]].map(([x, y]) => [x, y, 8.2]); for (let i = 0; i < 4; i++) { p.push(...a, ...q[i], ...q[(i + 1) % 4]); col.push(c0, c0, c0, c1, c1, c1, c1, c1, c1); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.beam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x8a94a4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.beam.renderOrder = 3; this.beam.frustumCulled = false; this.group.add(this.beam);
    this.filmT = 0; this.filmAcc = 1; this.mode = 'reel'; // reel | off | white
  }

  update(t, power, dt, game) {
    const P = game?.camera?.position;
    this.dustMat.uniforms.uT.value = t; if (P) this.dustMat.uniforms.uC.value.copy(P);
    this.mistMat.uniforms.uT.value = t;
    const dark = game?.blackout || 0, on = power && dark < 0.5;
    this.mats.powered.color.setScalar(on ? 1 : 0.07); this.mats.addPow.color.setScalar(on ? 1 : 0); this.meshes.addPow.visible = on;
    if (this.signState !== on) { this.signState = on; this.sign.material.map = on ? this.signOn : this.signOff; }
    this.sign.material.color.setScalar(on ? 1.15 : 0.55 + 0.08 * Math.sin(t * 5) * Math.sin(t * 1.3));
    this.fan.rotation.x += dt * (power ? 1.6 : 0.35);
    for (const k of this.tanks) {
      if (k.broken) continue;
      k.body.position.y = 1.5 + Math.sin(t * 0.6 + k.z) * 0.05; k.body.rotation.y = -Math.PI / 2 + Math.sin(t * 0.23 + k.z) * 0.4;
      const a = k.quest ? k.fill : 0; k.liquid.material.color.setRGB(0.16 + a * 0.9, 0.6 + a * 0.1, 0.35 - a * 0.25); k.liquid.material.opacity = 0.28 + 0.05 * Math.sin(t * 1.7 + k.z) + a * 0.4;
    }
    // the film
    const near = !P || (P.z < 44 && P.x < 80);
    this.filmT += dt; this.filmAcc += dt;
    if (this.mode === 'white') { const w = 0.36 + Math.sin(t * 2) * 0.03; this.screen.material.color.setRGB(w, w * 0.9, w * 0.74); if (this.drawn !== 'white') { this.drawn = 'white'; this.sctx.fillStyle = '#fff6de'; this.sctx.fillRect(0, 0, 256, 60); this.screenTex.needsUpdate = true; } this.beam.material.opacity = 0.12; return; }
    const lit = on && this.mode !== 'off';
    if (lit && near && this.filmAcc > 1 / 12) { this.filmAcc = 0; this.drawn = 'reel'; reel(this.sctx, 256, 60, this.filmT); this.screenTex.needsUpdate = true; }
    this.screen.material.color.setScalar(lit ? 0.92 : 0.05); this.beam.material.opacity = lit ? 0.2 + Math.sin(t * 9) * 0.012 : 0;
  }
  reset() { this.mode = 'reel'; for (const k of this.tanks) { k.fill = 0; k.broken = false; k.liquid.visible = k.body.visible = true; } }
}
