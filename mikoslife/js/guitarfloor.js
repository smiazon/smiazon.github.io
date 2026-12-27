/* THE GUITAR ON THE FLOOR (2026-12-26, the owner: "make the animations for actions like this ... better and more advanced too"). Playing one of the four, Miko
   takes it off its hanger and lays it on the floor in front of her, face up, the neck to her left: the right paw strums over the strings, the left one goes
   along the neck to the note. The copy is the wall guitar's own triangles, taken once out of the flat's merged furniture and turned flat; the one on the wall
   folds away while it's down. window.__gfloor for tests */
import { S, THREE, clamp } from './core.js';
import { APT } from './world.js';
import { dog, moveToPose } from './actors.js';
import { playPaws, strike } from './miko.js';
/* u, the wall, the lowest point, half the body, body to neck joint, neck length, the depth to the strings, scale, the bridge under the middle, half the width;
   at: where the body's middle lies on the floor (u, v), and Miko sits at its near side, looking back into the room; cam and aim: u, y, v */
const G = {
  gmartin: { u: 2.62, wv: 4.43, yb: 0.78, half: 0.254, joint: 0.255, neck: 0.43, top: 0.124, scale: 0.645, by: 0.12, hw: 0.22, at: [2.56, 5.32], cam: [2.98, 0.74, 6.22] },
  gbass: { u: 3.18, wv: 4.43, yb: 0.74, half: 0.245, joint: 0.16, neck: 0.62, top: 0.06, scale: 0.864, by: 0.16, hw: 0.21, at: [2.52, 5.32], cam: [2.98, 0.74, 6.22] },
  gtele: { u: 9.86, wv: 5.91, yb: 0.98, half: 0.208, joint: 0.2, neck: 0.43, top: 0.06, scale: 0.648, by: 0.15, hw: 0.18, at: [8.95, 6.8], cam: [9.3, 0.74, 7.7] },
  gstrat: { u: 10.24, wv: 5.91, yb: 0.98, half: 0.22, joint: 0.14, neck: 0.44, top: 0.06, scale: 0.648, by: 0.15, hw: 0.19, at: [8.95, 6.8], cam: [9.3, 0.74, 7.7] } };
for (const k in G) { const q = G[k]; q.yc = q.yb + q.half; q.nut = q.yc + q.joint + q.neck; }
const D = 0.255;/* from Miko to the middle of the body: her front paws on it, her hind ones clear */
export const GF = { on: null, cache: {} };
const W = (u, y, v) => APT.group.localToWorld(new THREE.Vector3(u, APT.fy + y, v));
function take(kd) { if (GF.cache[kd]) return GF.cache[kd]; const q = G[kd], g = APT.group, FY = APT.fy, C = GF.cache[kd] = { parts: [], own: [], grp: new THREE.Group() };
  const x0 = q.u - q.hw - 0.03, x1 = q.u + q.hw + 0.03, y0 = FY + q.yb - 0.02, y1 = FY + q.nut + 0.26, z0 = q.wv + 0.024, z1 = q.wv + 0.2, inv = new THREE.Matrix4(), m = new THREE.Matrix4(), v = new THREE.Vector3(), n3 = new THREE.Matrix3(), bb = new THREE.Box3(), box = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
  g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); const T = [0, 0, 0].map(() => new THREE.Vector3()), nutY = FY + q.nut;
  const yoke = p => Math.abs(p.x - q.u) > 0.025 && Math.abs(p.x - q.u) < 0.04 && p.y > nutY - 0.04 && p.y < nutY - 0.004;/* (the hanger's two pins stay on the wall) */
  g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position || !o.geometry.attributes.position.array || !o.geometry.attributes.position.array.length) return; const geo = o.geometry, pa = geo.attributes.position, ix = geo.index;
    if (!geo.boundingBox) geo.computeBoundingBox(); m.multiplyMatrices(inv, o.matrixWorld); if (!bb.copy(geo.boundingBox).applyMatrix4(m).intersectsBox(box)) return; const nT = ix ? ix.count / 3 : pa.count / 3, hit = [];
    for (let t = 0; t < nT; t++) { let ok = true, yk = true; for (let k = 0; k < 3 && ok; k++) { const i = ix ? ix.getX(t * 3 + k) : t * 3 + k; T[k].fromBufferAttribute(pa, i).applyMatrix4(m); ok = box.containsPoint(T[k]); if (!yoke(T[k])) yk = false; } if (ok && !yk) hit.push(t); }
    if (!hit.length) return; const out = new THREE.BufferGeometry(), at = Object.keys(geo.attributes); n3.getNormalMatrix(m);
    for (const a of at) { const s = geo.attributes[a], arr = new s.array.constructor(hit.length * 3 * s.itemSize), d = new THREE.BufferAttribute(arr, s.itemSize, s.normalized); hit.forEach((t, j) => { for (let k = 0; k < 3; k++) { const i = ix ? ix.getX(t * 3 + k) : t * 3 + k; for (let c = 0; c < s.itemSize; c++) d.setComponent(j * 3 + k, c, s.getComponent(i, c)); } });
      /* up the neck becomes along the floor (+u), out of the wall becomes up, across becomes out into the room */
      if (a === 'position') for (let i = 0; i < d.count; i++) { v.fromBufferAttribute(d, i).applyMatrix4(m); d.setXYZ(i, v.y - FY - q.yc, v.z - q.wv - 0.034, v.x - q.u); } else if (a === 'normal') for (let i = 0; i < d.count; i++) { v.fromBufferAttribute(d, i).applyMatrix3(n3).normalize(); d.setXYZ(i, v.y, v.z, v.x); } out.setAttribute(a, d); }
    const me = new THREE.Mesh(out, o.material); me.frustumCulled = false; me.receiveShadow = o.receiveShadow; me.castShadow = o.castShadow; me.renderOrder = o.renderOrder; me.userData.noFig = o.userData.noFig; me.layers.mask = o.layers.mask; C.grp.add(me);
    C.parts.push({ pa, ix, keep: hit.map(t => { const r = [t]; for (let k = 0; k < 3; k++) if (ix) r.push(ix.getX(t * 3 + k)); else { const i = t * 3 + k; r.push(pa.getX(i), pa.getY(i), pa.getZ(i)); } return r; }) }); });
  C.grp.position.set(q.at[0], FY + 0.006, q.at[1]); C.grp.visible = false; g.add(C.grp); return C; }
/* the one on the wall: folded into a point, and out again just as it was */
function wall(C, on) { for (const P of C.parts) { for (const r of P.keep) { const t = r[0]; if (P.ix) for (let k = 0; k < 3; k++) P.ix.setX(t * 3 + k, on ? r[1 + k] : r[1]); else for (let k = 0; k < 3; k++) { const j = on ? 1 + k * 3 : 1; P.pa.setXYZ(t * 3 + k, r[j], r[j + 1], r[j + 2]); } } if (P.ix) P.ix.needsUpdate = true; else P.pa.needsUpdate = true; } }
const strumU = q => q.at[0] - q.by * 0.35, sitU = q => q.at[0] + (q.joint - q.by * 0.35) / 2 + 0.01;
/* a place on the strings, x along the guitar (0 the body's middle), a the string (0 the lowest .. 1), in the world */
const on = (q, x, a) => W(q.at[0] + x, 0.006 + q.top - 0.034 + 0.012, q.at[1] - 0.026 + a * 0.052);
export function layDown(kd) { const q = G[kd]; if (!q || !APT.group) return false; if (GF.on) putBack(); const C = take(kd); if (!C.parts.length) return false; GF.on = kd; GF.from = [dog.pos.clone(), dog.yaw]; C.grp.visible = true; wall(C, false);
  const a = W(sitU(q), 0, q.at[1] - D), b = W(sitU(q), 0, q.at[1]); moveToPose(a.x, APT.fy, a.z, Math.atan2(b.x - a.x, b.z - a.z)); dog.sitReq = true; playPaws(true, on(q, q.joint + 0.02, 0.3), on(q, -q.by * 0.35, 0.5)); return true; }
export function putBack() { const k = GF.on; if (!k) return; GF.on = null; playPaws(false); const C = GF.cache[k]; C.grp.visible = false; wall(C, true); }
/* a note: s its string of n, f its fret; vel; a chord is a strum (dir 1 down, -1 up) with the fretting paw going to the chord's own place */
export function paw(s, n, f, vel = 1) { const q = G[GF.on]; if (!q) return; const y = n > 1 ? s / (n - 1) : 0.5, x = fret(q, f); strike(on(q, -q.by * 0.35, y), { leg: 1, v: vel }); strike(on(q, x, y), { leg: 0, v: 0.5 }); }
export function sweep(dir, i, vel = 1) { const q = G[GF.on]; if (!q) return; strike(on(q, -q.by * 0.35, 0.5), { leg: 1, v: vel, sweep: dir }); strike(on(q, fret(q, 2 + (i * 5) % 7), 0.25 + (i % 3) * 0.25), { leg: 0, v: 0.4 }); }
/* where fret f is along the guitar, kept to what the left paw can reach: the neck slides under it in the ear more than on the floor */
const fret = (q, f) => { const x = q.joint + q.neck - q.scale * (1 - 2 ** (-clamp(f, 0, 17) / 12)); return clamp(x, q.joint - 0.04, q.joint + 0.13) - 0.02; };
/* the camera: before Miko, a little to the side, low enough to see both paws; the keys' sheet covers the bottom of the picture */
export function floorCam(el, p, t) { const q = G[GF.on]; if (!q) return false; const s = Math.sin(performance.now() * 0.00016) * 0.05, k = innerWidth / innerHeight < 1 ? 1.35 : 1; p.copy(W(sitU(q) + (q.cam[0] - sitU(q)) * k + s, q.cam[1], q.at[1] + (q.cam[2] - q.at[1]) * k)); t.copy(W(sitU(q) + 0.03, el ? 0.0 : 0.08, q.at[1] - 0.1)); return true; }
try { window.__gfloor = { GF, G, take, layDown, putBack, paw, sweep }; } catch (e) {}
