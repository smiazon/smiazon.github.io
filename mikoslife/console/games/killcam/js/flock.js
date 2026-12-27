// The flock: roadside cameras that learned to perch. A lens for a face, solar panels for wings, a pole for legs.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fuse } from './bake.js';
import { fig } from './comic.js';

const TAU = Math.PI * 2, Q = Math.PI / 2;
const mat = (c, o = {}) => fig(new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o }));
const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.05, h / 2.05, d / 2.05));
const tube = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s);

// solar cells, drawn once
let cells = null;
function panelMat() {
  if (cells) return cells;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e9e4d8'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const g = x.createLinearGradient(i * 60 + 10, j * 60 + 10, i * 60 + 64, j * 60 + 64); g.addColorStop(0, '#12245e'); g.addColorStop(0.5, '#1f3f92'); g.addColorStop(1, '#0d1a48'); x.fillStyle = g; const a = i * 60 + 11, b = j * 60 + 11; x.beginPath(); x.moveTo(a + 9, b); x.lineTo(a + 45, b); x.lineTo(a + 54, b + 9); x.lineTo(a + 54, b + 45); x.lineTo(a + 45, b + 54); x.lineTo(a + 9, b + 54); x.lineTo(a, b + 45); x.lineTo(a, b + 9); x.fill(); x.fillStyle = 'rgba(214,224,250,.6)'; for (const q of [18, 36]) x.fillRect(a + q, b, 1.6, 54); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (cells = fig(new THREE.MeshStandardMaterial({ map: t, roughness: 0.2, side: THREE.DoubleSide })));
}
const coneMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { c: { value: new THREE.Color('#fff') }, a: { value: 0.1 }, t: { value: 0 } },
  vertexShader: 'varying float vL; varying vec3 vN, vV; void main(){ vL = -position.z / 18.; vN = normalMatrix * normal; vec4 v = modelViewMatrix * vec4(position, 1.); vV = -v.xyz; gl_Position = projectionMatrix * v; }',
  fragmentShader: 'uniform vec3 c; uniform float a, t; varying float vL; varying vec3 vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV) + 1e-5)); float e = smoothstep(0., .5, f) * smoothstep(.0, .06, vL) * pow(clamp(1. - vL, 0., 1.), 1.8); float nearCut = smoothstep(1., 6., length(vV)); float scan = .86 + .14 * sin(vL * 90. - t * 7.); gl_FragColor = vec4(c, a * e * nearCut * scan); }',
});
let coneG = null; const coneGeo = () => { if (!coneG) { const l = 18; coneG = new THREE.ConeGeometry(Math.tan(20 * Math.PI / 180) * l, l, 36, 1, true).translate(0, -l / 2, 0).rotateX(Q); coneG.computeVertexNormals(); } return coneG; };

export function buildBird(kind, col, col2) {
  const g = new THREE.Group(), u = { kind, spin: [], doors: null, wings: [], bird: true };
  const far = kind === 'far', steelBody = kind === 'shutter', k = kind === 'twin' ? 0.84 : kind === 'courier' ? 0.8 : 1;
  const M = { shell: mat(steelBody ? '#8b93ac' : '#f4eee2', { roughness: 0.36, metalness: steelBody ? 0.7 : 0 }), acc: mat(col, { roughness: 0.4, emissive: col, emissiveIntensity: 0.12 }), ink: mat('#252736', { roughness: 0.42, metalness: 0.4 }), steel: mat('#aab1c4', { roughness: 0.28, metalness: 0.9 }), glass: mat('#0d1330', { roughness: 0.03, metalness: 0.7, envMapIntensity: 2.2 }), beak: mat('#f0a63a', { roughness: 0.5 }) }, pm = panelMat(), keep = [];
  const b = new THREE.Group(); b.scale.setScalar(k); g.add(b);
  // body: a long weatherproof housing, fatter at the breast, with a sun hood pulled down like a brow
  add(b, new THREE.CapsuleGeometry(0.34, 0.5, 8, 22), M.shell, 0, 0, 0.1, Q).scale.set(1, 1, 0.98);
  add(b, tube(0.36, 0.34, 0.34, 24), M.shell, 0, 0, -0.36, -Q); add(b, new THREE.TorusGeometry(0.352, 0.03, 8, 30), M.acc, 0, 0, -0.16); add(b, new THREE.TorusGeometry(0.33, 0.022, 8, 30), M.acc, 0, 0, 0.34);
  const hood = add(b, new THREE.CylinderGeometry(0.43, 0.41, 0.62, 26, 1, true, -1.05, 2.1), fig(new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, side: THREE.DoubleSide }))); const hh = new THREE.Group(); hh.position.set(0, 0.03, -0.42); b.add(hh); hh.add(hood); hood.rotation.set(-Q, 0, 0); hood.rotation.order = 'YXZ'; u.hood = null; u.brow = hh; keep.push(hh);
  // the eye
  const z = -0.54; add(b, tube(0.33, 0.35, 0.12, 28), M.ink, 0, 0, z, Q); add(b, tube(0.29, 0.3, 0.1, 28), M.steel, 0, 0, z - 0.07, Q); add(b, tube(0.3, 0.27, 0.06, 28), M.ink, 0, 0, z - 0.13, Q);
  add(b, new THREE.SphereGeometry(0.29, 26, 14, 0, TAU, 0, 0.95), M.glass, 0, 0, z + 0.03, -Q);
  const irisM = new THREE.MeshBasicMaterial({ color: far ? new THREE.Color(col).multiplyScalar(2.6) : col }); u.irisM = irisM;
  u.iris = add(b, new THREE.TorusGeometry(0.17, 0.03, 8, 30), irisM, 0, 0, z - 0.165); u.pupil = add(b, new THREE.CircleGeometry(0.055, 18), irisM, 0, 0, z - 0.2, 0, Math.PI); keep.push(u.iris, u.pupil);
  // a beak, a crest of aerials, a tail
  const bk = add(b, new THREE.ConeGeometry(0.1, 0.34, 4), M.beak, 0, -0.33, z - 0.13, -Q - 0.25, 0, 0); bk.scale.set(1, 1, 0.6);
  for (let i = 0; i < 3; i++) { add(b, tube(0.009, 0.014, 0.36 - i * 0.05, 6), M.ink, (i - 1) * 0.09, 0.47 - Math.abs(i - 1) * 0.03, 0.24 + i * 0.03, 0.5, 0, (1 - i) * 0.34); add(b, new THREE.SphereGeometry(0.03, 8, 6), M.acc, (i - 1) * 0.15, 0.62 - Math.abs(i - 1) * 0.05, 0.32 + i * 0.02); }
  for (let i = -1; i < 2; i++) add(b, new THREE.PlaneGeometry(0.2, 0.4), pm, i * 0.15, 0.02 - Math.abs(i) * 0.02, 0.84, -Q + 0.24, 0, -i * 0.3);
  // wings: two panels a side, hinged at the shoulder and again half way
  const W = kind === 'courier' ? 1.25 : 1;
  for (const s of [-1, 1]) {
    const a = new THREE.Group(), o = new THREE.Group(); a.position.set(s * 0.3, 0.2, 0.06); b.add(a);
    const pan = (p, w, d, x) => { add(p, box(w, 0.035, d, 0.012), M.ink, x, 0, 0); const q = add(p, new THREE.PlaneGeometry(w * 0.94, d * 0.94), pm, x, 0.02, 0, -Q); void q; add(p, new THREE.PlaneGeometry(w * 0.94, d * 0.94), pm, x, -0.02, 0, Q); };
    pan(a, 0.5 * W, 0.62, s * 0.29 * W); o.position.x = s * 0.55 * W; a.add(o); pan(o, 0.42 * W, 0.52, s * 0.24 * W); add(a, tube(0.03, 0.03, 0.6, 8), M.steel, s * 0.02, 0, 0, Q);
    keep.push(a, o); u.wings.push({ a, o, s });
  }
  u.tip = add(b, new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5470' }), 0.2, 0.36, 0.1); keep.push(u.tip);
  if (steelBody) { // two steel lids over the lens
    u.doors = [-1, 1].map((d) => { const h = new THREE.Group(); h.position.set(d * 0.22, 0, z - 0.3); b.add(h); add(h, box(0.45, 0.8, 0.1, 0.04), mat('#6d7590', { roughness: 0.3, metalness: 0.85 })); for (let i = 0; i < 3; i++) add(h, box(0.36, 0.05, 0.03, 0.012), M.acc, 0, -0.23 + i * 0.23, -0.055, 0, 0, d * 0.35); keep.push(h); return h; });
    add(b, box(1, 0.1, 0.2, 0.03), M.ink, 0, 0.45, z - 0.22); add(b, box(1, 0.1, 0.2, 0.03), M.ink, 0, -0.45, z - 0.22);
  }
  if (kind === 'courier') { add(b, box(0.36, 0.28, 0.38, 0.03), mat('#c99556', { roughness: 0.85 }), 0, -0.6, 0.12); add(b, box(0.37, 0.05, 0.39, 0.01), mat(col2 || col), 0, -0.6, 0.12); for (const s of [-1, 1]) add(b, tube(0.012, 0.012, 0.24, 6), M.ink, s * 0.12, -0.4, 0.12); }
  if (!far && kind !== 'courier') { // the pole it stands on
    add(b, box(0.16, 0.16, 0.24, 0.03), M.ink, 0, -0.4, 0.1); const p = new THREE.Group(); p.position.set(0, -0.42, 0.1); b.add(p); add(p, tube(0.05, 0.062, 1, 10).translate(0, -0.5, 0), M.steel); const f = new THREE.Group(); b.add(f); add(f, tube(0.2, 0.26, 0.1, 12), M.ink, 0, 0.05, 0); add(f, box(0.2, 0.34, 0.12, 0.02), M.shell, 0, 0.9, 0.02); f.position.set(0, -1, 0.1); keep.push(p, f); u.pole = p; u.foot = f; u.k = k;
  }
  if (far) { b.scale.setScalar(2); add(b, tube(0.1, 0.16, 0.6, 12), M.ink, 0, -0.55, 0.1); const halo = add(g, new THREE.RingGeometry(1.75, 1.95, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.6), transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, fog: false }), 0, 0, -1.1); u.halo = halo; keep.push(halo); }
  else if (kind !== 'courier') { const cm = coneMat(); cm.uniforms.c.value.set(col); const c = new THREE.Mesh(coneGeo(), cm); c.position.z = -0.7 * k; c.renderOrder = 5; g.add(c); u.cone = c; u.coneMat = cm; keep.push(c); }
  fuse(g, keep);
  g.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  g.userData = u; return g;
}

// how a bird holds itself. fly 0 perched, 1 on the wing. len: how long the pole under it is
export function poseBird(u, t, fly, len, sus) {
  const f = Math.sin(t * 13) * fly, sun = 0.24 + Math.sin(t * 0.7) * 0.05;
  for (const w of u.wings) { w.a.rotation.z = w.s * ((1 - fly) * -sun + f * 0.62 + fly * 0.14 + sus * 0.5 * (1 - fly)); w.o.rotation.z = w.s * ((1 - fly) * -(0.5 + sus * -0.4) + Math.sin(t * 13 - 0.9) * fly * 0.5); w.a.rotation.x = (1 - fly) * 0.16; }
  if (u.pole) { const l = Math.max(0.01, len * (1 - fly) / u.k); u.pole.visible = u.foot.visible = fly < 0.96; u.pole.scale.y = l; u.foot.position.y = -0.42 - l; }
  if (u.brow) u.brow.rotation.x = -0.1 + sus * 0.3;
}
