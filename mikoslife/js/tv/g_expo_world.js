// ============================================================================
//  Expo 67's world for the minirail game (g_expo.js): the track (a closed curve over Île Sainte-Hélène and Île Notre-Dame, sampled
//  every 2 m with its frame, curvature and safe speed), and the builders for the islands and the pavilions: Buckminster Fuller's
//  dome for the United States (the train runs through it), the Soviet pavilion's swooping roof, Katimavik (Canada's upturned
//  pyramid), France, Québec's glass cube, La Ronde's wheel and the Gyrotron's white pyramid.
// ============================================================================
import { LP, THREE } from './ps1.js';

// ---------------------------------------------------------------- the track
const PTS = [[0, 7, 0], [100, 7, -2], [170, 10, 34], [222, 15, 60], [285, 12, 62], [350, 8, 30], [392, 7, -40], [378, 7, -118], [312, 8, -170], [212, 8, -188], [140, 7, -150], [70, 8, -178],
  [-14, 9, -206], [-104, 8, -160], [-160, 7, -70], [-188, 8, 30], [-152, 9, 126], [-82, 9, 168], [-30, 8, 120], [-70, 7, 60], [-80, 7, 18]].map(p => [p[0] * .8, p[1], p[2] * .8]);
export const DS = 2, GRIP = 7;
export function makeTrack() { const cu = new THREE.CatmullRomCurve3(PTS.map(p => new THREE.Vector3(...p)), true, 'centripetal'), L0 = cu.getLength(), N = Math.round(L0 / DS), L = N * DS, pts = cu.getSpacedPoints(N);
  const T = { N, L, X: new Float32Array(N), Y: new Float32Array(N), Z: new Float32Array(N), TX: new Float32Array(N), TY: new Float32Array(N), TZ: new Float32Array(N), NX: new Float32Array(N), NZ: new Float32Array(N), K: new Float32Array(N), TURN: new Int8Array(N), VS: new Float32Array(N) };
  for (let i = 0; i < N; i++) { const p = pts[i], a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N]; T.X[i] = p.x; T.Y[i] = p.y; T.Z[i] = p.z; let tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z; const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
    T.TX[i] = tx; T.TY[i] = ty; T.TZ[i] = tz; const h = Math.hypot(tx, tz); T.NX[i] = tz / h; T.NZ[i] = -tx / h; }/* N: the left of the heading */
  for (let i = 0; i < N; i++) { const a = (i - 3 + N) % N, b = (i + 3) % N, t1 = Math.atan2(T.TZ[a], T.TX[a]), t2 = Math.atan2(T.TZ[b], T.TX[b]); let d = t2 - t1; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = Math.abs(d) / (6 * DS);
    T.K[i] = k; T.VS[i] = Math.min(60, Math.sqrt(GRIP / Math.max(k, 1e-4))); T.TURN[i] = Math.abs(d) < .02 ? 0 : (T.TX[a] * T.TZ[b] - T.TZ[a] * T.TX[b]) < 0 ? 1 : -1; }/* +1: turning left */
  // smooth the curvature a little, so the safe speed doesn't flicker
  const K2 = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += T.K[(i + k + N) % N]; K2[i] = s / 5; } for (let i = 0; i < N; i++) { T.K[i] = K2[i]; T.VS[i] = Math.min(60, Math.sqrt(GRIP / Math.max(K2[i], 1e-4))); }
  // where along it: position, tangent, left normal
  T.at = (s, o) => { s = ((s % L) + L) % L; const f = s / DS, i = f | 0, j = (i + 1) % N, k = f - i; o.x = T.X[i] + (T.X[j] - T.X[i]) * k; o.y = T.Y[i] + (T.Y[j] - T.Y[i]) * k; o.z = T.Z[i] + (T.Z[j] - T.Z[i]) * k;
    o.tx = T.TX[i] + (T.TX[j] - T.TX[i]) * k; o.ty = T.TY[i] + (T.TY[j] - T.TY[i]) * k; o.tz = T.TZ[i] + (T.TZ[j] - T.TZ[i]) * k; o.nx = T.NX[i] + (T.NX[j] - T.NX[i]) * k; o.nz = T.NZ[i] + (T.NZ[j] - T.NZ[i]) * k; o.i = i; return o; };
  T.idx = s => ((Math.floor(s / DS) % N) + N) % N;
  return T; }

// ---------------------------------------------------------------- geometry helpers (non-indexed, vertex coloured, sRGB colours: gfx.js linearises them)
export function Geo() { const P = [], Nn = [], C = [], col = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const tri = (p1, p2, p3, cc) => { a.fromArray(p1); b.fromArray(p2); c.fromArray(p3); n.subVectors(c, b).cross(a.clone().sub(b)).normalize(); col.set(cc);
    for (const p of [p1, p2, p3]) { P.push(p[0], p[1], p[2]); Nn.push(n.x, n.y, n.z); C.push(col.r, col.g, col.b); } };
  const quad = (p1, p2, p3, p4, cc) => { tri(p1, p2, p3, cc); tri(p1, p3, p4, cc); };
  // a triangle with its own normals and colours per corner (smooth surfaces, gradients)
  const triN = (p1, p2, p3, n1, n2, n3, c1, c2, c3) => { for (const [p, q, cc] of [[p1, n1, c1], [p2, n2, c2], [p3, n3, c3]]) { P.push(p[0], p[1], p[2]); Nn.push(q[0], q[1], q[2]); col.set(cc); C.push(col.r, col.g, col.b); } };
  // a quad with a colour per corner (the face's own normal)
  const quadc = (p1, p2, p3, p4, c1, c2, c3, c4) => { a.fromArray(p1); b.fromArray(p2); c.fromArray(p3); n.subVectors(c, b).cross(a.clone().sub(b)).normalize(); const q = [n.x, n.y, n.z]; triN(p1, p2, p3, q, q, q, c1, c2, c3); triN(p1, p3, p4, q, q, q, c1, c3, c4); };
  // a square beam from A to B, w wide
  const u = new THREE.Vector3(), v = new THREE.Vector3(), d = new THREE.Vector3();
  function beam(A, B, w, cc) { d.subVectors(B, A).normalize(); u.set(0, 1, 0); if (Math.abs(d.y) > .9) u.set(1, 0, 0); u.cross(d).normalize().multiplyScalar(w / 2); v.copy(d).cross(u).normalize().multiplyScalar(w / 2);
    const C4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; const pa = [], pb = [];
    for (const [i, j] of C4) { pa.push([A.x + u.x * i + v.x * j, A.y + u.y * i + v.y * j, A.z + u.z * i + v.z * j]); pb.push([B.x + u.x * i + v.x * j, B.y + u.y * i + v.y * j, B.z + u.z * i + v.z * j]); }
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; quad(pa[k], pa[k2], pb[k2], pb[k], cc); } }
  return { tri, quad, triN, quadc, beam, get count() { return P.length / 3; },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; } }; }

// one geometry from several (position, normal, colour; uvs dropped)
export function mergeGeo(list) { const out = { position: [], normal: [], color: [] }; for (const g of list) for (const k in out) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) out[k].push(a[i]); g.dispose(); }
  const g = new THREE.BufferGeometry(); for (const k in out) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], 3)); g.computeBoundingSphere(); return g; }
// bake light into vertex colours: darker low, lighter high, a soft noise (grime, patches of grass) on top
export function bake(g, y0, y1, lo = .72, hi = 1.04, noise = 0, f = .35) { const p = g.attributes.position.array, c = g.attributes.color.array;
  for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], h = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
    let k = lo + (hi - lo) * Math.sqrt(h); if (noise) k *= 1 - noise * (.5 + .5 * Math.sin(x * f + Math.sin(z * f * .7) * 2.1) * Math.sin(z * f * 1.3 + Math.sin(x * f * .5) * 1.7)) * (1 - h * .6);
    c[i] *= k; c[i + 1] *= k; c[i + 2] *= k; } g.attributes.color.needsUpdate = true; return g; }
// a round piece from A to B on an LP builder (tapers to `top`)
export function seg(b, ax, ay, az, bx, by, bz, r, col, n = 6, top = 1) { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1e-3, ux = dx / L, uy = dy / L, uz = dz / L;
  const rz = -Math.asin(Math.max(-1, Math.min(1, ux))), cz = Math.cos(rz) || 1e-3, rx = Math.atan2(uz / cz, uy / cz); return b.cyl((ax + bx) / 2, (ay + by) / 2 - L / 2, (az + bz) / 2, r, L, col, n, top, rx, rz); }

// a loft: closed rings of points swept along z (rings in z order), a colour per profile segment (-1: glass, to the second builder),
// smooth normals from the grid; caps (fans) on the first and/or last ring
export function loft(R, segs, G, GL, capA, capB, capCol) { const nR = R.length, M = R[0].length, N = [];
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nz = p => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
  for (let i = 0; i < nR; i++) { N.push([]); for (let k = 0; k < M; k++) N[i].push(nz(cr(sub(R[i][(k + 1) % M], R[i][(k - 1 + M) % M]), sub(R[Math.min(nR - 1, i + 1)][k], R[Math.max(0, i - 1)][k])))); }
  // one orientation for all: outward on the middle ring's widest point
  const mi = nR >> 1; let kw = 0; for (let k = 0; k < M; k++) if (R[mi][k][0] > R[mi][kw][0]) kw = k; const sg = N[mi][kw][0] < 0 ? -1 : 1; if (sg < 0) for (const r of N) for (const q of r) { q[0] = -q[0]; q[1] = -q[1]; q[2] = -q[2]; }
  for (let i = 0; i < nR - 1; i++) for (let k = 0; k < M; k++) { const k2 = (k + 1) % M, cc = segs[k], B = cc < 0 ? GL : G, c2 = cc < 0 ? 0xffffff : cc;
    const a1 = R[i][k], a2 = R[i + 1][k], a3 = R[i + 1][k2], a4 = R[i][k2], n1 = N[i][k], n2 = N[i + 1][k], n3 = N[i + 1][k2], n4 = N[i][k2];
    const f = cr(sub(a2, a1), sub(a4, a1)), out = f[0] * (n1[0] + n3[0]) + f[1] * (n1[1] + n3[1]) + f[2] * (n1[2] + n3[2]);
    if (out >= 0) { B.triN(a1, a2, a3, n1, n2, n3, c2, c2, c2); B.triN(a1, a3, a4, n1, n3, n4, c2, c2, c2); } else { B.triN(a1, a3, a2, n1, n3, n2, c2, c2, c2); B.triN(a1, a4, a3, n1, n4, n3, c2, c2, c2); } }
  const cap = (ring, dz) => { let cx = 0, cy = 0, cz = 0; for (const p of ring) { cx += p[0]; cy += p[1]; cz += p[2]; } const ce = [cx / M, cy / M, cz / M], q = [0, 0, dz];
    for (let k = 0; k < M; k++) { const p1 = ring[k], p2 = ring[(k + 1) % M], f = cr(sub(p1, ce), sub(p2, ce)); if (f[2] * dz >= 0) G.triN(ce, p1, p2, q, q, q, capCol, capCol, capCol); else G.triN(ce, p2, p1, q, q, q, capCol, capCol, capCol); } };
  if (capA) cap(R[0], -1); if (capB) cap(R[nR - 1], 1); }

// ---------------------------------------------------------------- the minirail's cars: a rounded shell (white, the orange band, the long windows, a blue roof),
// a rounded nose on the first, a rounded tail on the last; bogies under, seats and riders inside. Returns { body, glass } (local: rail top + .25 is y 0)
const CW = 0xf4f0e8, CO = 0xe8742a, CS = 0xd8d4cc, CB = 0x2a6ab8;
const PROF = [[0, .28], [.95, .28], [1.1, .36], [1.15, .5], [1.16, .68], [1.15, .8], [1.12, .84], [1.1, 1.75], [1.08, 1.8], [1.05, 2.1], [.92, 2.36], [.62, 2.5], [.3, 2.55], [0, 2.56]];
const PSEG = [0x3a3a44, CW, CW, CO, CW, CS, -1, CS, CW, CW, CW, CW, CB];
const RING = [...PROF, ...PROF.slice(1, -1).reverse().map(([x, y]) => [-x, y])], RSEG = [...PSEG, ...PSEG.slice().reverse()];
export function carGeo(kind, rnd) { const G = Geo(), GL = Geo(), ring = (z, sx = 1, sy = 1) => RING.map(([x, y]) => [x * sx, .28 + (y - .28) * sy, z]);
  const sxOf = u => Math.max(.1, Math.pow(1 - Math.pow(u, 2.6), 1 / 2.6)), syOf = u => 1 - .48 * Math.pow(u, 1.7), R = [];
  const z0 = kind === 'tail' ? -2.0 : -2.8, z1 = kind === 'front' ? 1.9 : 2.8;
  if (kind === 'tail') for (let j = 7; j >= 1; j--) { const u = j / 7; R.push(ring(z0 - 1.15 * Math.sin(u * Math.PI / 2), sxOf(u), syOf(u))); }
  R.push(ring(z0), ring(z1));
  if (kind === 'front') for (let j = 1; j <= 8; j++) { const u = j / 8; R.push(ring(z1 + 1.55 * Math.sin(u * Math.PI / 2), sxOf(u), syOf(u))); }
  loft(R, RSEG, G, GL, kind !== 'tail', kind !== 'front', CW);
  const b = LP({ jitter: 0 });
  // the window posts on the straight part, the doors' seams, a sill line
  for (let z = -2.2; z <= (kind === 'front' ? 1.4 : 2.3); z += 1.1) for (const s of [-1, 1]) b.boxc(s * 1.115, 1.3, z, .06, .94, .12, CW);
  for (const s of [-1, 1]) { b.boxc(s * 1.165, .52, -.6, .02, .46, .03, 0xa8a49c).boxc(s * 1.165, .52, .6, .02, .46, .03, 0xa8a49c); }
  // ends: lights, the gangway between cars
  if (kind === 'front') { for (const s of [-1, 1]) b.sph(s * .5, .58, 3.18, .34, .2, .16, 0xfff4c8); b.sph(0, .44, 3.3, .7, .1, .1, 0xc8c4bc).boxc(0, .62, 3.0, .1, .1, .1, CO); }
  if (kind === 'tail') { for (const s of [-1, 1]) b.sph(s * .52, .6, -3.02, .3, .18, .14, 0xd8343c); b.sph(0, .44, -3.12, .6, .1, .1, 0xc8c4bc); }
  if (kind !== 'tail') b.boxc(0, 1.3, z0 - .25, 1.7, 1.9, .5, 0x2a2a30);/* the bellows to the next car (none on the nose) */
  if (kind === 'mid' || kind === 'front') b.boxc(0, 1.3, z0 - .02, 1.0, 1.7, .04, 0xd8d4cc);/* the end door */
  // bogies: a frame, four wheels with hubs, on the guide rails
  for (const zb of kind === 'front' ? [-1.9, 1.3] : kind === 'tail' ? [-1.4, 1.9] : [-1.9, 1.9]) { b.boxc(0, .2, zb, 1.0, .16, 1.5, 0x2a2a30).boxc(0, .3, zb, .5, .1, .6, 0x4a4a52);
    for (const zw of [-.5, .5]) for (const s of [-1, 1]) { b.cyl(s * .36, .02, zb + zw, .19, .12, 0x1c1c22, 14, 1, 0, Math.PI / 2); b.cyl(s * .43, .045, zb + zw, .08, .07, 0xb8bcc4, 10, 1, 0, Math.PI / 2); } }
  b.boxc(0, .27, 0, .8, .06, (z1 - z0) - 1, 0x3a3a44);
  // inside: the floor, benches facing forward, a few riders (none where Miko sits, in the first car)
  b.boxc(0, .5, (z0 + z1) / 2, 2.1, .1, z1 - z0 - .1, 0x8a7a68);
  for (let z = z0 + .7; z < z1 - .4; z += 1.1) { if (kind === 'front' && z > .5) continue; for (const s of [-1, 1]) { b.boxc(s * .55, .7, z, .8, .3, .5, 0x2a4a8a).boxc(s * .55, 1.0, z - .23, .8, .5, .08, 0x2a4a8a);
      if (rnd() < .55) { const cc = [0xd8343c, 0xe8b030, 0x1a9a8a, 0xf4f0e8, 0x8a4ab8, 0x3a3a48][(rnd() * 6) | 0], sk = [0xf0c8a0, 0xd8a880, 0xa87048, 0x7a4a2a][(rnd() * 4) | 0], x = s * (.55 + (rnd() - .5) * .3);
        b.sph(x, 1.12, z + .02, .34, .44, .24, cc).sph(x, 1.47, z + .05, .2, .23, .2, sk).sph(x, 1.54, z + .01, .22, .13, .21, [0x2a1a10, 0x6a4a2a, 0x1a1a1a, 0xc8a060][(rnd() * 4) | 0]); } } }
  const body = mergeGeo([G.geo(), b.geo()]); bake(body, .1, 2.5, .78, 1.04); return { body, glass: GL.geo() }; }

// ---------------------------------------------------------------- the beam the train runs on: a chamfered box girder (the rail top at 0), a band of colour, joints, the guide rails
export function trackGeo(T) { const g = Geo(), N = T.N, at = i => [T.X[i], T.Y[i], T.Z[i]];
  const pt = (i, l, h) => { const [x, y, z] = at(i); return [x + T.NX[i] * l, y + h, z + T.NZ[i] * l]; };
  // the profile, right half (l, h, colour of the edge to the next point); mirrored for the left
  const PR = [[.36, 0, 0xc4c0b8], [.55, 0, 0xd4d0c8], [.63, -.07, 0xf8f4ec], [.63, -.15, 0xe8742a], [.63, -.42, 0x2a6ab8], [.63, -.47, 0xf0ece4], [.6, -1.28, 0xb4b0a8], [.48, -1.4, 0x8a867e], [0, -1.4, 0]];
  const shade = (c, h) => { const k = .74 + .26 * Math.max(0, Math.min(1, 1 + h / 1.4)); const C = new THREE.Color(c); return C.multiplyScalar(k).getHex(); };
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; g.quad(pt(i, .36, 0), pt(j, .36, 0), pt(j, -.36, 0), pt(i, -.36, 0), 0xb0aca4);/* the worn centre */
    for (const s of [1, -1]) for (let k = 0; k < PR.length - 1; k++) { const [l1, h1, cc] = PR[k], [l2, h2] = PR[k + 1], c1 = shade(cc, h1), c2 = shade(cc, h2);
      if (s > 0) g.quadc(pt(i, l1, h1), pt(j, l1, h1), pt(j, l2, h2), pt(i, l2, h2), c1, c1, c2, c2); else g.quadc(pt(i, -l2, h2), pt(j, -l2, h2), pt(j, -l1, h1), pt(i, -l1, h1), c2, c2, c1, c1); }
    if (i % 9 === 0) { const tx = T.TX[i] * .07, tz = T.TZ[i] * .07; for (const s of [1, -1]) { const p = pt(i, s * .64, -.05), q = pt(i, s * .64, -1.3); g.quad(p, [p[0] + tx, p[1], p[2] + tz], [q[0] + tx, q[1], q[2] + tz], q, 0x5a5650); } }/* the joints */
    for (const l of [-.3, .3]) { g.quad(pt(i, l - .06, .14), pt(j, l - .06, .14), pt(j, l + .06, .14), pt(i, l + .06, .14), 0x6a6a72); g.quad(pt(i, l + .06, .14), pt(j, l + .06, .14), pt(j, l + .06, 0), pt(i, l + .06, 0), 0x3a3a42); g.quad(pt(i, l - .06, 0), pt(j, l - .06, 0), pt(j, l - .06, .14), pt(i, l - .06, .14), 0x3a3a42); } }/* the guide rails */
  return g.geo(); }
export const prop = (T, i, out) => { out.x = T.X[i]; out.y = T.Y[i]; out.z = T.Z[i]; return out; };
