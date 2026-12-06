// ============================================================================
//  The kid's drawing on the dining table (2026-12-06, the owner: "a pencil sketch (very bad and amateur) of miko on a text book on the dining
//  table, make miko able to view it ... make it look like if a real little kid did it"): an open school cahier lying off to one end of the
//  table, away from the candle, the drawing on its right page (kiddrawart.js paints it, in a worker), a worn pencil beside it and a few
//  eraser crumbs. The pages keep their real colours through every pair, like the posters (core.js noFilt). X from near the table, a chair
//  or the table top: the camera goes up over the book and looks down at the drawing (flatact.js startLook, its f[2] the height); C leaves.
// ============================================================================
import { THREE, noFilt } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';
import { addInteraction, startLook } from './flatact.js';
import { KW, KH, paintKid } from './kiddrawart.js';

/* where: the table's middle is u 5.72, v 5.02 (the candle); the book lies toward the end away from the peninsula, its pages' tops toward
   the -u chairs, so it reads the right way up for whoever sits on the +u side (and the camera comes from there) */
export const KD = { u: 5.8, v: 5.42, a: Math.PI / 2 + 0.12, y: 0.76, g: null, cv: null, tx: null, ready: false };
const SW = 0.34, SH = 0.22;/* the open spread: two 17 x 22 cm pages */
/* the pages' lie: flat on the spine, rising off it, a touch lower at the outer edge, the bottom corner by the hand curling up */
const curl = (x, z) => { const s = Math.min(1, Math.abs(x) / (SW / 2)); return 0.0085 + 0.0068 * Math.sin(Math.min(1, s / 0.32) * Math.PI / 2) - 0.0022 * s * s + 0.004 * Math.max(0, s - 0.84) / 0.16 * Math.max(0, z / (SH / 2)); };
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function part(geo, col, x, y, z, rx = 0, ry = 0, rz = 0) { geo.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(1, 1, 1)));
  _c.set(col); const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }

function paintInto(px) { const q = KD.cv.getContext('2d'); q.putImageData(new ImageData(new Uint8ClampedArray(px.buffer || px), KW, KH), 0, 0); KD.tx.needsUpdate = true; KD.ready = true; }
function build() {
  if (KD.g || !APT.group || !FURN.built) return; const FY = APT.fy || 0, g = new THREE.Group(); g.name = 'kiddrawing';
  KD.cv = document.createElement('canvas'); KD.cv.width = KW; KD.cv.height = KH; { const q = KD.cv.getContext('2d'); q.fillStyle = '#f4f1e7'; q.fillRect(0, 0, KW, KH); }
  KD.tx = new THREE.CanvasTexture(KD.cv); KD.tx.colorSpace = THREE.SRGBColorSpace; KD.tx.anisotropy = 8;
  try { const w = new Worker(new URL('./kiddrawart.js', import.meta.url), { type: 'module' }); w.onmessage = e => { paintInto(e.data); w.terminate(); }; w.onerror = () => { w.terminate(); paintInto(paintKid()); }; }
  catch (e) { paintInto(paintKid()); }/* (no module workers: painted here, once) */
  // the pages
  const pg = new THREE.PlaneGeometry(SW, SH, 48, 6).rotateX(-Math.PI / 2), P = pg.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, curl(P.getX(i), P.getZ(i))); pg.computeVertexNormals();
  const pages = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: KD.tx })); g.add(pages);
  // the cover under them, the two page stacks, the pencil (short, chewed down to a worn point), the crumbs off the eraser: one mesh
  const parts = [part(new THREE.BoxGeometry(SW + 0.012, 0.004, SH + 0.012), 0x2f5f9e, 0, 0.002, 0)];
  for (const sx of [-1, 1]) parts.push(part(new THREE.BoxGeometry(0.138, 0.0085, SH - 0.004), 0xefebe0, sx * 0.099, 0.0082, 0));
  { const px = 0.07, pz = 0.152, ra = 0.42, Pc = []; Pc.push(part(new THREE.CylinderGeometry(0.0037, 0.0037, 0.074, 6), 0xe9b521, 0, 0, 0, 0, 0, Math.PI / 2));
    Pc.push(part(new THREE.CylinderGeometry(0.0039, 0.0039, 0.008, 12), 0xb4b2aa, 0.041, 0, 0, 0, 0, Math.PI / 2)); Pc.push(part(new THREE.CylinderGeometry(0.0035, 0.0036, 0.005, 12), 0xd88a8c, 0.0475, 0, 0, 0, 0, Math.PI / 2));
    Pc.push(part(new THREE.ConeGeometry(0.0037, 0.016, 6), 0xdcb88c, -0.045, 0, 0, 0, 0, Math.PI / 2)); Pc.push(part(new THREE.ConeGeometry(0.0012, 0.0048, 8), 0x2c2c30, -0.0525, 0, 0, 0, 0, Math.PI / 2));
    for (const G of Pc) parts.push(G.applyMatrix4(_m.compose(_p.set(px, 0.0037, pz), _q.setFromEuler(_e.set(0, ra, 0)), _s.set(1, 1, 1)))); }
  let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6; i++) { const x = 0.12 + rn() * 0.05, z = 0.125 + rn() * 0.03; parts.push(part(new THREE.BoxGeometry(0.0055, 0.0022, 0.0022), i % 2 ? 0xb8a0a0 : 0x9c9494, x, 0.0011, z, 0, rn() * 3, 0)); }
  const rest = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); g.add(rest); parts.forEach(p => p.dispose());
  g.position.set(KD.u, FY + KD.y, KD.v); g.rotation.y = KD.a; APT.group.add(g); g.updateMatrixWorld(true); KD.g = g;
  noFilt(pages, 0.92, 0, 20);/* (the drawing's own colours through any glasses: core.js noFilt) */
  /* the look: the middle of the right page, from up over the +u side; f's third number lifts the camera (flatact.js lookCam) */
  const ca = Math.cos(KD.a), sa = Math.sin(KD.a), rx = SW / 4; KD.look = { k: 'kiddraw', n: 'Family', s: 'THE DINING TABLE', p: [KD.u + rx * ca, KD.y + 0.016, KD.v - rx * sa], f: [0.41 * sa, 0.41 * ca, 0.91], w: 0.2, h: 0.24, D: 0.31 };
}
addInteraction({ k: 'kiddraw', label: 'X look at the drawing', r: 0.95, size: 0.3, hi: false, p: () => KD.look ? KD.look.p : [KD.u, KD.y, KD.v],
  ok: L => !!KD.look && L.y < 1.0, near: L => Math.hypot(L.u - KD.u, L.v - KD.v),
  box: [KD.u, KD.v, 0.14, 0.2, KD.y - 0.005, KD.y + 0.03], use: () => startLook(KD.look) });
FURN.anim.push(() => { if (!KD.g) build(); });
try { window.__mikoKid = KD; } catch (e) {}/* (for tests) */
