// What a class bolts to a gun, as real parts you can see: loadout.js says what they do, this says what they look like.
import * as THREE from 'three';
import { fig } from './comic.js';
import { fuse } from './bake.js';

const Q = Math.PI / 2;
const M = (c, o = {}) => fig(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.2, ...o }));
const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const pipe = (a, b, l, n = 22) => new THREE.CylinderGeometry(a, b, l, n).rotateX(Q);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// where things are on each gun: [end of the barrel y z, how thick], [glass y, front, back, how thick], magazine [y, z, half width], grip [y, z, lean]
const AT = {
  mural: { end: [0.004, -1.42, 0.026], glass: [0.135, -0.52, 0.185, 0.0485], mag: [-0.127, 0, 0.021, 0.106], grip: [-0.12, 0.066, 0.36], hold: [0.004, -0.5, 0.0385], bolt: [0.12, -0.0445, 0, 0.0125] },
  paperplane: { end: [0.034, -1.03, 0.019], glass: [0.1, -0.3, 0.05, 0.032], mag: [-0.075, -0.12, 0.018, 0.075], grip: [-0.085, 0.05, 0.34], hold: [0.01, -0.3, 0.04], bolt: [0.05, 0, 0, 0.011] },
  echo: { end: [0.004, -1.17, 0.034], glass: [0.092, -0.29, 0.08, 0.032], mag: [-0.088, -0.12, 0.026, 0.066], grip: [-0.085, 0.055, 0.34], hold: [0.004, -0.42, 0.04], bolt: [0.052, -0.012, 0, 0.012] },
  needle: { end: [0.032, -0.53, 0.0165], drum: [0.02, -0.08, 0.034] },
  hummingbird: { end: [0.026, -0.465, 0.018], drum: [0.062, -0.06, 0.02] },
};
/** adds the parts in `fit` to a built gun, and moves the end of the barrel with them */
export function fitOut(g, id, fit, accent) {
  const A = AT[id]; if (!A || !fit || !fit.length) return g; const u = g.userData, rig = u.rig, gun = rig ? rig.gun : g, magO = rig && rig.mag ? rig.mag : null, boltO = rig && rig.bolt ? rig.bolt : u.bolt;
  const blk = M('#191a1f'), mid = M('#3a3d47', { metalness: 0.6 }), acc = M(accent, { roughness: 0.4 }), rub = M('#0e0f12', { roughness: 0.95 }), bone = M('#efe7d3', { roughness: 0.7 }), top = new THREE.Group(), [y, z, r] = A.end; gun.add(top); let far = z;
  const has = (k) => fit.includes(k);
  if (has('long')) { const l = 0.26; put(top, pipe(r * 0.72, r * 0.72, l), mid, 0, y, z - l / 2); for (let i = 0; i < 3; i++) put(top, pipe(r * 1.05, r * 1.05, 0.016), i === 1 ? acc : blk, 0, y, z - 0.05 - i * 0.075); put(top, pipe(r, r * 0.9, 0.05), blk, 0, y, z - l - 0.01); far = z - l - 0.04; }
  if (has('hush')) { const l = id === 'needle' || id === 'hummingbird' ? 0.15 : 0.3, k = id === 'mural' ? 0.036 : 0.03; put(top, pipe(k, k, l), blk, 0, y, z - l / 2 + 0.015); put(top, pipe(k * 1.04, k * 1.04, 0.012), acc, 0, y, z - 0.03); put(top, pipe(k * 1.04, k * 1.04, 0.012), mid, 0, y, z - l + 0.04); put(top, pipe(k * 0.55, k * 0.55, 0.006), rub, 0, y, z - l + 0.011); far = z - l + 0.01; }
  if (A.glass) { const [gy, f, b, k] = A.glass;
    if (has('wide')) { put(top, pipe(k * 1.28, k * 1.05, 0.06, 30), blk, 0, gy, f - 0.03); put(top, new THREE.TorusGeometry(k * 1.27, 0.0035, 8, 34), acc, 0, gy, f - 0.06); } // a wide bell
    if (has('deep')) { put(top, new THREE.CylinderGeometry(k * 1.02, k * 1.02, 0.17, 30, 1, true).rotateX(Q), blk, 0, gy, f - 0.085); put(top, new THREE.TorusGeometry(k * 1.02, 0.003, 8, 34), bone, 0, gy, f - 0.17); put(top, pipe(k * 1.08, k * 1.08, 0.03, 30), acc, 0, gy, b - 0.05); } // a long hood
  }
  if (has('tape') && A.grip) { const [gy, gz, a] = A.grip, h = A.hold; for (let i = 0; i < 6; i++) put(top, box(0.05, 0.0085, 0.06), i % 2 ? bone : acc, 0, gy + 0.042 - i * 0.017, gz - 0.013 + i * 0.0062, a + (i % 2 ? 0.09 : -0.09)); for (let i = 0; i < 4; i++) put(top, new THREE.TorusGeometry(h[2] * 1.03, 0.0045, 7, 30), i % 2 ? bone : acc, 0, h[0], h[1] - 0.1 - i * 0.011, 0.06, 0.05); }
  if (A.mag) { const [my, mz, w, d] = A.mag, o = magO || top, tab = (yy) => { put(o, new THREE.TorusGeometry(0.02, 0.0045, 8, 20), acc, 0, yy - 0.016, mz, 0, Q); put(o, box(w * 1.7, 0.012, d * 0.7), acc, 0, yy, mz); }; let bottom = my;
    if (id !== 'mural' && (has('tall') || has('pull'))) { put(o, box(w * 1.8, 0.05, d * 0.9), mid, 0, my + 0.015, mz); bottom = my - 0.012; }
    if (has('tall')) { put(o, box(w * 1.9, 0.075, d * 0.94), mid, 0, bottom - 0.035, mz, 0.08); put(o, box(w * 2.1, 0.012, d), acc, 0, bottom - 0.076, mz - 0.004, 0.08); bottom -= 0.082; } if (has('pull')) tab(bottom - 0.004); }
  if (A.drum) { const [dy, dz, k] = A.drum, o = rig && rig.drum && id === 'needle' ? rig.drum : top, oy = o === top ? dy : 0, oz = o === top ? dz : 0; if (has('tall')) { if (id === 'needle') { put(o, pipe(k * 1.22, k * 1.22, 0.04, 30), mid, 0, oy, oz + 0.012); put(o, pipe(k * 1.26, k * 1.26, 0.008, 30), acc, 0, oy, oz + 0.034); } else put(o, new THREE.CapsuleGeometry(k * 1.2, 0.13, 6, 16).rotateX(Q), acc, 0, dy + 0.012, dz - 0.02); } if (has('pull')) put(o, new THREE.TorusGeometry(0.015, 0.004, 8, 18), acc, 0, oy + (o === top ? k * 1.9 : k * 1.35), oz + 0.045, 0, Q); }
  if (has('bolt') && boltO && A.bolt) { const [bx, by, bz, k] = A.bolt; put(boltO, new THREE.SphereGeometry(k * 1.7, 18, 14), acc, bx, by, bz); for (let i = 0; i < 3; i++) put(boltO, new THREE.TorusGeometry(k * (0.9 - i * 0.12), 0.002, 6, 16), bone, bx * (0.72 - i * 0.16), by * (0.72 - i * 0.16), bz, 0, Q); }
  top.updateMatrixWorld(true); fuse(top); u.muzzle = [0, u.muzzle ? u.muzzle[1] : y, Math.min(far - 0.01, u.muzzle ? u.muzzle[2] : far)]; top.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); return g;
}
