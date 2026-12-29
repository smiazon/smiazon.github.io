// ============================================================================
//  The camera's own physics: what it can't pass through. The map's walls (solidAt) only know the
//  footprints; this knows the drawn town — façades, sills, awnings, kiosks, the props of every event.
//  The static meshes round Miko are binned into a grid of 6 m cells (a little at a time, so it never
//  hitches), and the camera casts a handful of short rays through it each frame.
// ============================================================================
import { THREE, scene } from './core.js';

const CELL = 6, HALF = 60, MOVE = 28;
let A = null, B = null;/* the grid in use, and the one being built for where Miko is heading */
let job = null;
function newGrid(cx, cz, cy) { return { cx, cz, cy, tri: new Float32Array(1 << 18), mid: new Int32Array(1 << 15), n: 0, cells: new Map(), ready: false }; }
function push(G, ax, ay, az, bx, by, bz, cx2, cy2, cz2, mi) {
  if (G.n * 9 + 9 > G.tri.length) { const t = new Float32Array(G.tri.length * 2); t.set(G.tri); G.tri = t; }
  if (G.n >= G.mid.length) { const m = new Int32Array(G.mid.length * 2); m.set(G.mid); G.mid = m; } G.mid[G.n] = mi;/* (which mesh: something is only 'thin' if the ray leaves through the same one it entered) */
  const o = G.n * 9, T = G.tri; T[o] = ax; T[o + 1] = ay; T[o + 2] = az; T[o + 3] = bx; T[o + 4] = by; T[o + 5] = bz; T[o + 6] = cx2; T[o + 7] = cy2; T[o + 8] = cz2;
  const i0 = Math.floor(Math.min(ax, bx, cx2) / CELL), i1 = Math.floor(Math.max(ax, bx, cx2) / CELL), j0 = Math.floor(Math.min(az, bz, cz2) / CELL), j1 = Math.floor(Math.max(az, bz, cz2) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 65536 + j; let a = G.cells.get(k); if (!a) { a = []; G.cells.set(k, a); } a.push(G.n); }
  G.n++; }
/* what counts: big static batches hung straight off the scene (buildings, details, event props) — not people, cars, Miko, the sky, glows or glass */
const SKIP = new Set();
export function camIgnore(o) { SKIP.add(o); }
function solidMesh(o) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || SKIP.has(o) || o.userData.freeAll) return false; const m = o.material; if (!m || Array.isArray(m) || m.transparent || m.depthWrite === false || m.side === THREE.BackSide) return false;
  const g = o.geometry, p = g && g.attributes.position; return !!p && !p.isInterleavedBufferAttribute && p.itemSize === 3 && p.array instanceof Float32Array && p.count >= 24; }/* (2026-12-24: a packed model, its corners kept as whole numbers, read as metres is thousands of metres wide: the grid never came to its end and the page died. Such a model brings a plain shape of its own for this, name *_shade) */
function startJob(cx, cz, cy) { const meshes = []; const v = new THREE.Vector3();
  for (const o of scene.children) { if (!solidMesh(o)) continue; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
    if (Math.abs(v.x - cx) > HALF + r || Math.abs(v.z - cz) > HALF + r || v.y - r > cy + 40 || v.y + r < cy - 15) continue; meshes.push(o); }
  B = newGrid(cx, cz, cy); B.dbl = Uint8Array.from(meshes, o => o.material.side === THREE.DoubleSide ? 1 : 0); job = { meshes, mi: 0, t: 0, nch: scene.children.length }; }
const _m = new THREE.Matrix4();
function step(budget) { const BUDGET = budget; const G = B, J = job, t0 = performance.now(), x0 = G.cx - HALF, x1 = G.cx + HALF, z0 = G.cz - HALF, z1 = G.cz + HALF, y0 = G.cy - 15, y1 = G.cy + 40;
  while (J.mi < J.meshes.length) { const o = J.meshes[J.mi], g = o.geometry, P = g.attributes.position.array, ix = g.index ? g.index.array : null, T = ix ? ix.length : g.attributes.position.count, id = o.matrixWorld.equals(_m), e = o.matrixWorld.elements;
    let ax, ay, az, bx, by, bz, cx, cy, cz;
    const at = (i, k) => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (id) return k === 0 ? x : k === 1 ? y : z; return k === 0 ? e[0] * x + e[4] * y + e[8] * z + e[12] : k === 1 ? e[1] * x + e[5] * y + e[9] * z + e[13] : e[2] * x + e[6] * y + e[10] * z + e[14]; };
    for (; J.t + 2 < T; J.t += 3) {
      const a = ix ? ix[J.t] : J.t, b = ix ? ix[J.t + 1] : J.t + 1, c = ix ? ix[J.t + 2] : J.t + 2;
      ax = at(a, 0); az = at(a, 2); bx = at(b, 0); bz = at(b, 2); cx = at(c, 0); cz = at(c, 2);
      if (Math.max(ax, bx, cx) < x0 || Math.min(ax, bx, cx) > x1 || Math.max(az, bz, cz) < z0 || Math.min(az, bz, cz) > z1) continue;
      ay = at(a, 1); by = at(b, 1); cy = at(c, 1); if (Math.max(ay, by, cy) < y0 || Math.min(ay, by, cy) > y1) continue;
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-8 || Math.abs(ny) / nl > 0.85) continue;/* (floors, roofs and the ground are the terrain check's business: only what stands up) */
      push(G, ax, ay, az, bx, by, bz, cx, cy, cz, J.mi);
      if (((J.t / 3) & 2047) === 0 && performance.now() - t0 > BUDGET) { J.t += 3; return; } }
    J.mi++; J.t = 0; if (performance.now() - t0 > BUDGET) return; }
  for (const [k, a] of G.cells) G.cells.set(k, Int32Array.from(a)); G.ready = true; G.nch = J.nch; A = G; B = null; job = null; }
/* each frame: keep a grid round Miko, starting the next one before he walks out of this one (and when the town grows: an event builds) */
export function updateCamCol(x, y, z) {
  if (job) { step(!A || Math.abs(x - A.cx) > HALF - 8 || Math.abs(z - A.cz) > HALF - 8 ? 22 : 3); return; }/* (3 ms a frame; much more when Miko is already past the edge of the grid in use: a metro ride, a teleport) */
  if (!A || Math.hypot(x - A.cx, z - A.cz) > MOVE || Math.abs(y - A.cy) > 12 || scene.children.length > A.nch + 2) startJob(x, z, y);/* (a few transient sparks don't count) */
}
export const camColReady = () => !!A, camColGrid = () => A;/* (the grid itself: data/check_cracks.js) */
/* the grid round a spot, built at once (the discovery film, behind its black veil: the place it films, not where Miko happens to stand) */
export function camColAt(x, y, z) { if (A && Math.hypot(x - A.cx, z - A.cz) < 6 && Math.abs(y - A.cy) < 6) return; startJob(x, z, y); while (job) step(1e9); }
/* how far along unit d from o the camera may go (up to len). Something thin that the ray goes into and straight back out of (a lamp post,
   a railing, a sign's edge) only hides Miko for a moment, it can't put the camera inside anything, so it's let through; anything it goes
   into and doesn't come out of within a metre (a wall, a building, a single panel) stops it there */
const HITS = [];
export function camClear(ox, oy, oz, dx, dy, dz, len) { HITS.length = 0; camRay(ox, oy, oz, dx, dy, dz, len + 1.2, HITS); if (!HITS.length) return len; HITS.sort((a, b) => a.t - b.t);
  /* (each hit: its distance, + going in through a face's front / - coming out through a back, and its mesh. A photo skin laid a few cm in
     front of a real wall is two different meshes: never 'thin', so the camera can't slip between them into the building) */
  for (let i = 0; i < HITS.length; i++) { while (i + 1 < HITS.length && HITS[i + 1].t - HITS[i].t < 0.01 && HITS[i + 1].s === HITS[i].s && HITS[i + 1].m === HITS[i].m) HITS.splice(i + 1, 1); }
  for (let i = 0; i < HITS.length; i++) { const a = HITS[i], b = HITS[i + 1]; if (a.t >= len) return len;
    if (a.s > 0 && b && b.s < 0 && b.m === a.m && b.t - a.t < 0.6 && b.t < len - 0.3) { i++; continue; } return a.t; } return len; }
/* the nearest thing hit going from o along unit d (up to len), or len; with `all`, every hit is collected into it */
const stamp = { k: 1, s: new Uint32Array(1 << 16) };
export function camRay(ox, oy, oz, dx, dy, dz, len, all) {
  const G = A; if (!G) return len; if (stamp.s.length < G.n) stamp.s = new Uint32Array(G.n * 2);
  const sk = ++stamp.k; let best = len; const T = G.tri;
  const ex = ox + dx * len, ez = oz + dz * len, i0 = Math.floor((Math.min(ox, ex) - 0.5) / CELL), i1 = Math.floor((Math.max(ox, ex) + 0.5) / CELL), j0 = Math.floor((Math.min(oz, ez) - 0.5) / CELL), j1 = Math.floor((Math.max(oz, ez) + 0.5) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const L = G.cells.get(i * 65536 + j); if (!L) continue;
    for (let q = 0; q < L.length; q++) { const t = L[q]; if (stamp.s[t] === sk) continue; stamp.s[t] = sk; const o = t * 9;
      /* Möller–Trumbore, both faces */
      const e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-9 && det < 1e-9) continue; const inv = 1 / det;
      const sx = ox - T[o], sy = oy - T[o + 1], sz = oz - T[o + 2], u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
      const tt = (e2x * qx + e2y * qy + e2z * qz) * inv; if (tt > 0 && tt < len) { if (all) { if (all.length < 32) all.push({ t: tt, s: det > 0 ? 1 : -1, m: G.mid[t], q: t }); } else if (tt < best) best = tt; } } }
  return best; }

/* Miko's own body against the drawn town: the façades are dressed a little in front of the mapped outlines the walkable map knows,
   so she could slip into the front of a wall and see inside it. A step that would carry her shoulders or head into the front face of
   any wall the camera can't pass either is refused (a face she is already behind lets her back out). r = her body radius */
const BH=[];
/* (2026-12-28) what stops her: a face's front, and either side of a big sheet drawn on both (a façade's photo panel whose front looks into the
   house let her walk a metre into the wall, and there she stuck). Small two-sided things are leaves and flags: from behind they let her by, as before */
function stops(q){if(q.s>0)return true;if(!A.dbl[q.m])return false;const o=q.q*9,T=A.tri,ux=T[o+3]-T[o],uy=T[o+4]-T[o+1],uz=T[o+5]-T[o+2],vx=T[o+6]-T[o],vy=T[o+7]-T[o+1],vz=T[o+8]-T[o+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)>0.6;}
export function bodyBlocked(ox,oy,oz,dx,dz,r){const L=Math.hypot(dx,dz);if(L<1e-6||!A)return false;const ux=dx/L,uz=dz/L,len=L+r;
  for(const h of [0.3,0.5]){BH.length=0;/* (shoulder and head: kerbs and steps stay climbable) */camRay(ox,oy+h,oz,ux,0,uz,len,BH);for(const q of BH)if(q.t<len&&stops(q))return true;}return false;}
/* her nose (2026-12-22): it is half a metre ahead of the point she walks by, so with her chest stopped at a wall her face was through it. How far, and
   which way, the drawn town asks her to give so a nose len ahead along (fx,fz) stays out of it: square off the face, so she still slides along it */
const NZ=[0,0];
export function noseHit(ox,oy,oz,fx,fz,len){if(!A)return null;let best=0.002;const T=A.tri;
  for(const h of [0.3,0.5]){BH.length=0;camRay(ox,oy+h,oz,fx,0,fz,len,BH);let b=null;for(const q of BH)if((!b||q.t<b.t)&&stops(q))b=q;if(!b)continue;
    const o=b.q*9,ux=T[o+3]-T[o],uy=T[o+4]-T[o+1],uz=T[o+5]-T[o+2],vx=T[o+6]-T[o],vy=T[o+7]-T[o+1],vz=T[o+8]-T[o+2];let nx=uy*vz-uz*vy,nz=ux*vy-uy*vx;const l=Math.hypot(nx,nz);if(l<1e-8)continue;nx/=l;nz/=l;let c=nx*fx+nz*fz;if(c>0){nx=-nx;nz=-nz;}else c=-c;
    const d=(len-b.t)*c;if(d>best){best=d;NZ[0]=nx*d;NZ[1]=nz*d;}}
  return best>0.002?NZ:null;}
