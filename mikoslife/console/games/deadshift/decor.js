// DEAD SHIFT — set dressing: everything in ORPHEUM-6 you can't use but would miss. Merged into a handful of
// meshes (one per material), so a full room costs about as much to draw as one zombie.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ps2, edges , thin } from './ps2.js';
import { rnd, paint } from './textures.js';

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

