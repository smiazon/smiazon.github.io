// ============================================================================
//  The ten friends in 3D (2026-12-13, the owner: "i want these npcs to be 3d. its a sign of deeper understandment to those npcs").
//  (2026-12-27, the owner: "i perfer more sorta cute small cartoonish simple looking characters ... lets redesign the NPC animals too":
//  all ten made again: a big round head, low wide eyes, a small smile, a stubby round body.)
//  Built from a handful of shapes each (no files), one rig: body, head, legs, tail, ears. Each walks the way questdata.js
//  says it does: Bobo bounces and weaves, Pistache skips every fourth step, Sol freezes then darts, Colette head-bobs and hops into the
//  air, Augustin barely moves, Tico zips, Lin waddles and sits, Pique scurries and balls up when startled, Rémi scampers, Nonna lopes.
//  Modes (set by quests.js): home (wander a few metres round home), call (its own way of getting Miko's attention), face (talking),
//  lead (walks the route ahead of her and looks back), follow (trails her on her own path), wait (stands where told).
//  Never seen through a wall for long: far and out of sight, a friend catches up (warps behind Miko on her own trail).
//  Draw calls: only the friends within 90 m are shown, each ~20 parts (tidy() melts the still ones of a colour together).
// ============================================================================
import { THREE, S, scene, camera, angDiff, clamp, damp, SPH, CYL, figFlat, groundAt } from './core.js';
import { heightAt } from './world.js';
import { dog, shadowAt } from './actors.js';
import { sfx } from './audio.js';
import { NPCS } from './questdata.js';

const MATS = new Map();
const mat = c => { const k = typeof c === 'number' ? c : new THREE.Color(c).getHex(); if (!MATS.has(k)) MATS.set(k, new THREE.MeshLambertMaterial({ color: k })); return MATS.get(k); };
const EYE = new THREE.MeshBasicMaterial({ color: 0x14110f }), GLINT = new THREE.MeshBasicMaterial({ color: 0xffffff });
function part(par, geo, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, typeof m === 'object' && m.isMaterial ? m : mat(m)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.frustumCulled = false; par.add(o); return o; }
const pivot = (par, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); par.add(p); return p; };
const BALL = new THREE.SphereGeometry(1, 20, 12), TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), own = g => { g.userData.own = 1; return g; };
/* an eye: an upright dark oval, a big and a small glint; it blinks every few seconds (its pivot's scale) */
function eyes(h, x, y, z, r) { const L = h.userData.eyes || (h.userData.eyes = []); for (const s of [-1, 1]) { const e = pivot(h, s * x, y, z); e.rotation.y = s * 0.42; part(e, BALL, EYE, 0, 0, 0, r * 0.82, r * 1.12, r * 0.5);
  part(e, SPH, GLINT, -s * r * 0.1 - r * 0.2, r * 0.42, r * 0.4, r * 0.3, r * 0.34, r * 0.16); part(e, SPH, GLINT, r * 0.24, -r * 0.4, r * 0.4, r * 0.14, r * 0.14, r * 0.1); L.push(e); } }
/* a round patch of colour lying on a ball (radii H = [x, y, z], its middle at y, z): towards (u, v), a wide, grown by k */
function patch(par, H, at, u, v, a, c, k = 1.012) { const g = own(new THREE.SphereGeometry(1, 20, 6, 0, TAU, 0, a)), n = V(u, v, Math.sqrt(Math.max(0, 1 - u * u - v * v))); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n.normalize())); return part(par, g, c, at[0], at[1], at[2], H[0] * k, H[1] * k, H[2] * k); }
/* a head and its face. H its radii, at its middle; o: eu ev er the eyes, muz [w, h, d, v, colour], nose [w, v], blush, smile's half width m */
function head(h, H, at, c, o = {}) { part(h, BALL, c, ...at, ...H); const z = (u, v) => at[2] + H[2] * Math.sqrt(Math.max(0, 1 - u * u - v * v)), X = u => u * H[0], Y = v => at[1] + v * H[1], { eu = 0.46, ev = -0.08, er = 0.036, m = 0.03, nose = [0.026, -0.2] } = o; let nz = z(0, nose[1]);
  if (o.muz) { const [w, hh, d, v, mc] = o.muz; part(h, BALL, mc, 0, Y(v), z(0, v) - d * 0.35, w, hh, d); nz = z(0, v) + d * 0.6; }
  if (o.blush) for (const s of [-1, 1]) patch(h, H, at, s * 0.68, -0.32, 0.19, o.blush, 1.02);
  eyes(h, X(eu), Y(ev), z(eu, ev) - er * 0.1, er);
  if (nose[0]) part(h, BALL, EYE, 0, Y(nose[1]), nz, nose[0], nose[0] * 0.68, nose[0] * 0.6);
  if (m) for (const s of [-1, 1]) { const g = own(new THREE.TorusGeometry(m, 0.0065, 5, 9, Math.PI)); part(h, g, EYE, s * m, Y(nose[1]) - nose[0] * 0.9 - 0.012, nz - 0.004 - (o.muz ? 0 : 0.004), 1, 0.8, 1, 0.12, s * 0.16, Math.PI); }
  return { X, Y, z }; }
/* a stub of a leg, its foot's sole len under the hip */
function leg(par, x, y, z, len, w, c, foot) { const p = pivot(par, x, y, z); part(p, own(new THREE.CapsuleGeometry(w, Math.max(0.01, len - w * 1.4), 5, 14)), c, 0, -(len - w * 1.4) / 2 - w * 0.2, 0, 1, 1, 1); part(p, BALL, foot || c, 0, -len + w * 0.78, w * 0.3, w * 1.14, w * 0.78, w * 1.42); p.userData.len = len; return p; }
/* a rope through points, r thick along it: a tail */
function rope(par, pts, r, c, n = 18) { const C = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), F = C.computeFrenetFrames(n, false), M = 10, pos = [], nor = [], idx = [], R_ = t => { const k = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(k)); return r[i] + (r[i + 1] - r[i]) * (k - i); };
  for (let i = 0; i <= n; i++) { const p = C.getPoint(i / n), q = R_(i / n); for (let j = 0; j <= M; j++) { const a = j / M * TAU, x = Math.cos(a) * q, y = Math.sin(a) * q, N = F.normals[i], B = F.binormals[i]; pos.push(p.x + N.x * x + B.x * y, p.y + N.y * x + B.y * y, p.z + N.z * x + B.z * y); nor.push(...[N.x * x + B.x * y, N.y * x + B.y * y, N.z * x + B.z * y].map(v => v / q)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); part(par, g, c, 0, 0, 0, 1, 1, 1); const e = pts[pts.length - 1], q = r[r.length - 1]; part(par, BALL, c, ...e, q, q, q); return C; }
const ear = (R, h, x, y, z, w, hh, d, c, inn, rz = 0) => { for (const s of [-1, 1]) { const e = pivot(h, s * x, y, z); part(e, BALL, c, 0, 0, 0, w, hh, d, 0, 0, s * rz); if (inn !== undefined) part(e, BALL, inn, 0, -hh * 0.04, d * 0.62, w * 0.6, hh * 0.62, d * 0.55, 0, 0, s * rz); R.ears.push(e); } };
/* the four legs: x and z apart from the middle, y the hips in the body, up the body's own height */
const four = (b, up, x, zf, zb, y, w, c, foot) => [[-x, zf], [x, zf], [-x, zb], [x, zb]].map(([a, z]) => leg(b, a, y, z, up + y, w, c, foot));

/* every species in a 1 m tall box, facing +z; the rig: R.body (bobs), R.head, R.legs [fl, fr, bl, br] or [l, r], R.tail, R.ears, R.wings */
const BUILD = {
  monkey(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.3, 0), face = 0xf2d3ae, pink = 0xf0a392, dk = 0x5a3a28;
    part(b, BALL, c, 0, 0, 0, 0.17, 0.19, 0.155); patch(b, [0.17, 0.19, 0.155], [0, 0, 0], 0, -0.12, 0.72, face);
    const h = R.head = pivot(b, 0, 0.17, 0.02), H = [0.31, 0.25, 0.25], at = [0, 0.18, 0.02]; for (const s of [-1, 1]) patch(h, H, at, s * 0.34, 0.06, 0.52, face); patch(h, H, at, 0, -0.44, 0.74, face, 1.014);
    head(h, H, at, c, { eu: 0.42, blush: pink, nose: [0.022, -0.2] }); ear(R, h, 0.31, 0.16, 0, 0.09, 0.095, 0.045, c, pink);
    R.legs.push(leg(b, -0.155, 0.08, 0.02, 0.24, 0.05, c, dk), leg(b, 0.155, 0.08, 0.02, 0.24, 0.05, c, dk), leg(b, -0.085, -0.1, 0.02, 0.2, 0.06, c, dk), leg(b, 0.085, -0.1, 0.02, 0.2, 0.06, c, dk)); R.legs[0].rotation.z = -0.3; R.legs[1].rotation.z = 0.3;
    const t = R.tail = pivot(b, 0, -0.1, -0.12); rope(t, [[0, 0, 0], [0, -0.03, -0.13], [0, 0.08, -0.25], [0, 0.24, -0.25], [0, 0.28, -0.16]], [0.034, 0.034, 0.033, 0.03], c); return R; },
  piglet(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.29, 0), dk = 0xe58f8c;
    part(b, BALL, c, 0, 0, -0.03, 0.215, 0.2, 0.26);
    const h = R.head = pivot(b, 0, 0.12, 0.13), H = [0.29, 0.24, 0.24], at = [0, 0.13, 0.04]; head(h, H, at, c, { eu: 0.5, ev: 0.0, blush: 0xf39a9c, nose: [0, -0.2], m: 0 });
    part(h, BALL, dk, 0, 0.09, 0.272, 0.088, 0.066, 0.05); for (const s of [-1, 1]) part(h, BALL, EYE, s * 0.03, 0.092, 0.318, 0.011, 0.019, 0.008); { const m = own(new THREE.TorusGeometry(0.036, 0.0065, 5, 9, Math.PI)); part(h, m, EYE, 0, 0.026, 0.262, 1, 0.7, 1, 0.3, 0, Math.PI); }
    ear(R, h, 0.19, 0.31, 0.05, 0.075, 0.1, 0.035, c, dk, 0.62);
    R.legs.push(...four(b, 0.29, 0.115, 0.12, -0.17, -0.1, 0.06, c, dk));
    const t = R.tail = pivot(b, 0, 0.05, -0.28); rope(t, [[0, 0, 0.02], [0.035, 0.03, -0.03], [0, 0.07, -0.05], [-0.035, 0.03, -0.075], [0, -0.005, -0.1], [0.03, 0.03, -0.125]], [0.017, 0.016, 0.012], dk, 24); return R; },
  iguana(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.19, 0), bel = 0xcbe6a4, sp = 0x3f7a3c;
    part(b, BALL, c, 0, 0, -0.04, 0.155, 0.125, 0.29); part(b, BALL, bel, 0, -0.035, -0.02, 0.135, 0.1, 0.26);
    for (let i = 0; i < 5; i++) part(b, BALL, sp, 0, 0.125 - Math.abs(i - 1.4) * 0.011, 0.08 - i * 0.085, 0.02, 0.05 - i * 0.004, 0.032, -0.35);
    const h = R.head = pivot(b, 0, 0.07, 0.17), H = [0.235, 0.18, 0.205], at = [0, 0.11, 0.05]; patch(h, H, at, 0, -0.62, 0.8, bel); head(h, H, at, c, { eu: 0.54, ev: 0.08, er: 0.036, blush: 0xf0a88c, nose: [0, -0.18], m: 0.034 }); for (const s of [-1, 1]) part(h, SPH, EYE, s * 0.022, 0.095, 0.253, 0.006, 0.008, 0.005);
    for (let i = 0; i < 3; i++) part(h, BALL, sp, 0, 0.3 - i * i * 0.022, 0.04 - i * 0.085, 0.022, 0.055, 0.034, -0.4 - i * 0.3);
    R.legs.push(...four(b, 0.19, 0.125, 0.12, -0.2, -0.02, 0.042, c)); for (const l of R.legs) l.rotation.z = (l.position.x > 0 ? 1 : -1) * 0.32;
    const t = R.tail = pivot(b, 0, 0.0, -0.27), T = [[0, 0, 0.06], [0, -0.03, -0.12], [0.03, -0.1, -0.28], [0.1, -0.12, -0.42], [0.2, -0.1, -0.48]]; rope(t, T, [0.09, 0.066, 0.045, 0.028, 0.016], c); for (let i = 0; i < 3; i++) part(t, BALL, sp, 0.002 * i, 0.066 - i * 0.045, -0.05 - i * 0.075, 0.016, 0.034 - i * 0.005, 0.026, -0.5); return R; },
  pigeon(g, c) { const R = { legs: [], ears: [], wings: [] }, b = R.body = pivot(g, 0, 0.33, 0), pk = 0xe8857e, dk = 0x565c72;
    part(b, BALL, c, 0, 0, 0, 0.215, 0.21, 0.25, -0.22); part(b, BALL, 0x5fa08c, 0, 0.15, 0.06, 0.165, 0.09, 0.165, 0.2);
    const h = R.head = pivot(b, 0, 0.2, 0.08), H = [0.225, 0.2, 0.2], at = [0, 0.13, 0.01]; head(h, H, at, c, { eu: 0.56, ev: 0.02, er: 0.034, blush: 0xe59a9c, nose: [0, -0.2], m: 0 });
    part(h, BALL, 0x3c3a40, 0, 0.09, 0.225, 0.034, 0.026, 0.055, 0.25); part(h, BALL, 0xf6f2ec, 0, 0.118, 0.205, 0.03, 0.017, 0.022);
    for (const s of [-1, 1]) { const w = pivot(b, s * 0.17, 0.09, 0.02); part(w, BALL, 0x8288a0, s * 0.035, -0.09, -0.06, 0.04, 0.115, 0.2, 0.2, s * 0.1, 0); for (const z of [-0.1, -0.17]) part(w, BALL, dk, s * (0.066 + (z + 0.1) * 0.16), -0.1, z, 0.014, 0.075, 0.016, 0.25); R.wings.push(w); }
    R.legs.push(leg(b, -0.075, -0.15, 0.02, 0.18, 0.026, pk, pk), leg(b, 0.075, -0.15, 0.02, 0.18, 0.026, pk, pk));
    const t = R.tail = pivot(b, 0, -0.06, -0.2); part(t, BALL, dk, 0, 0, -0.09, 0.085, 0.028, 0.14, 0.12); return R; },
  turtle(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.25, 0), skin = 0xa8bf7c, pl = 0x55763f, S = [0.33, 0.32, 0.35], at = [0, -0.03, -0.06];
    part(b, own(new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, Math.PI / 2)), c, ...at, ...S); part(b, BALL, 0xe0cd92, 0, -0.045, -0.06, 0.355, 0.06, 0.375); part(b, BALL, 0xd9c890, 0, -0.06, -0.06, 0.28, 0.1, 0.3);
    for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, e = i === 6 ? 0 : 0.92, q = own(new THREE.SphereGeometry(1, 14, 4, 0, TAU, 0, i === 6 ? 0.36 : 0.27)); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(Math.sin(e) * Math.sin(a), Math.cos(e), Math.sin(e) * Math.cos(a)))); part(b, q, pl, ...at, ...S.map(v => v * 1.014)); }
    const h = R.head = pivot(b, 0, 0.02, 0.24), H = [0.24, 0.2, 0.21], ha = [0, 0.13, 0.12]; part(h, BALL, skin, 0, 0.01, 0.04, 0.12, 0.12, 0.14); head(h, H, ha, skin, { eu: 0.5, ev: 0.0, blush: 0xefa48c, nose: [0, -0.2], m: 0.032 }); for (const s of [-1, 1]) part(h, SPH, EYE, s * 0.018, 0.11, 0.33, 0.006, 0.008, 0.005);
    R.legs.push(...four(b, 0.25, 0.23, 0.14, -0.26, -0.06, 0.075, skin));
    const t = R.tail = pivot(b, 0, -0.07, -0.4); part(t, BALL, skin, 0, 0, -0.04, 0.04, 0.035, 0.075); return R; },
  gecko(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.18, 0), dot = 0xb5652a, bel = 0xffe6b8;
    part(b, BALL, c, 0, 0, -0.05, 0.14, 0.115, 0.27); part(b, BALL, bel, 0, -0.03, -0.03, 0.122, 0.095, 0.24);
    for (let i = 0; i < 4; i++) part(b, BALL, dot, (i % 2 ? 0.05 : -0.05), 0.098 - i * 0.004, 0.06 - i * 0.09, 0.034, 0.018, 0.034);
    const h = R.head = pivot(b, 0, 0.06, 0.15), H = [0.26, 0.185, 0.21], at = [0, 0.11, 0.05]; patch(h, H, at, 0, -0.66, 0.82, bel); head(h, H, at, c, { eu: 0.56, ev: 0.2, er: 0.056, blush: 0xf28f7c, nose: [0, -0.14], m: 0.042 }); for (const s of [-1, 1]) part(h, SPH, EYE, s * 0.02, 0.1, 0.258, 0.006, 0.007, 0.005); for (const s of [-1, 1]) patch(h, H, at, s * 0.3, 0.86, 0.16, dot);
    R.legs.push(...four(b, 0.18, 0.12, 0.09, -0.22, -0.02, 0.04, c, bel)); for (const l of R.legs) l.rotation.z = (l.position.x > 0 ? 1 : -1) * 0.4;
    const t = R.tail = pivot(b, 0, 0.0, -0.28), T = [[0, 0, 0.06], [0, -0.03, -0.1], [-0.03, -0.07, -0.22], [-0.12, -0.08, -0.33], [-0.22, -0.02, -0.34]]; rope(t, T, [0.075, 0.075, 0.065, 0.045, 0.018], c); part(t, BALL, dot, 0, 0.036, -0.09, 0.034, 0.018, 0.034); return R; },
  panda(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.32, 0), k = 0x35302f;
    part(b, BALL, c, 0, 0, -0.03, 0.26, 0.24, 0.27); part(b, BALL, k, 0, 0.07, 0.07, 0.235, 0.17, 0.17);
    const h = R.head = pivot(b, 0, 0.17, 0.11), H = [0.335, 0.27, 0.27], at = [0, 0.17, 0.03]; for (const s of [-1, 1]) { patch(h, H, at, s * 0.44, -0.04, 0.27, k); patch(h, H, at, s * 0.52, -0.2, 0.24, k); }
    head(h, H, at, c, { eu: 0.43, ev: -0.05, er: 0.036, blush: 0xf3b0a8, nose: [0.03, -0.24], m: 0.03 }); ear(R, h, 0.23, 0.39, 0.0, 0.092, 0.09, 0.05, k);
    R.legs.push(...four(b, 0.32, 0.15, 0.12, -0.15, -0.09, 0.082, k)); const t = R.tail = pivot(b, 0, 0.02, -0.28); part(t, BALL, c, 0, 0, -0.01, 0.06, 0.06, 0.055); return R; },
  hedgehog(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.3, 0), face = 0xf4dfba, sp = 0x6a4c36;
    part(b, BALL, face, 0, -0.05, 0.03, 0.24, 0.19, 0.25);
    const quills = [], N = 74; for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) / N * 1.28, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > 0.62 && d.y < 0.75) continue; const q = new THREE.ConeGeometry(0.036, 0.1, 6); q.translate(0, 0.035, 0); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(d.x, d.y + 0.1, d.z - 0.35).normalize())); q.translate(d.x * 0.28, d.y * 0.265 + 0.03, d.z * 0.28 - 0.05); quills.push(q); }
    part(b, BALL, c, 0, 0.03, -0.05, 0.285, 0.27, 0.285); part(b, own(mergeGeo(quills)), sp, 0, 0, 0, 1, 1, 1);
    const h = R.head = pivot(b, 0, 0.0, 0.19), H = [0.235, 0.195, 0.2], at = [0, 0.07, 0.05]; head(h, H, at, face, { eu: 0.48, ev: 0.02, er: 0.034, blush: 0xf0a08c, muz: [0.07, 0.055, 0.075, -0.2, face], nose: [0.03, -0.13], m: 0 }); { const m = own(new THREE.TorusGeometry(0.026, 0.0065, 5, 9, Math.PI)); part(h, m, EYE, 0, 0.012, 0.302, 1, 0.8, 1, 0.3, 0, Math.PI); }
    ear(R, h, 0.17, 0.22, 0.02, 0.06, 0.062, 0.035, face, 0xeeb09c); R.legs.push(...four(b, 0.3, 0.12, 0.12, -0.12, -0.17, 0.05, face)); return R; },
  'raccoon kit'(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.29, 0), k = 0x3c3840, w = 0xf2efe8;
    part(b, BALL, c, 0, 0, -0.03, 0.2, 0.19, 0.245); part(b, BALL, w, 0, -0.04, 0.05, 0.155, 0.145, 0.17);
    const h = R.head = pivot(b, 0, 0.13, 0.11), H = [0.305, 0.235, 0.235], at = [0, 0.15, 0.03]; patch(h, H, at, 0, -0.5, 0.78, w); for (const s of [-1, 1]) { patch(h, H, at, s * 0.42, 0.2, 0.46, w, 1.013); patch(h, H, at, s * 0.44, -0.02, 0.31, k, 1.02); patch(h, H, at, s * 0.66, -0.12, 0.25, k, 1.02); }
    head(h, H, at, c, { eu: 0.44, ev: 0.0, er: 0.036, nose: [0.028, -0.2], m: 0.028 }); ear(R, h, 0.21, 0.345, 0.0, 0.078, 0.082, 0.042, c, w);
    R.legs.push(...four(b, 0.29, 0.115, 0.12, -0.15, -0.09, 0.057, c, k));
    const t = R.tail = pivot(b, 0, 0.0, -0.25); [[0.06, 0], [0.078, 1], [0.084, 0], [0.08, 1], [0.068, 0], [0.05, 1]].forEach(([r, d], i) => part(t, BALL, d ? k : c, 0, 0.012 * i * i * 0.6 - 0.005, -0.055 * i - 0.01, r, r, 0.052, 0.12 * i)); return R; },
  otter(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.26, 0), face = 0xf0dfc2, dk = 0x5c4030;
    part(b, BALL, c, 0, 0, -0.06, 0.18, 0.17, 0.34); part(b, BALL, face, 0, -0.025, 0.06, 0.15, 0.14, 0.23);
    const h = R.head = pivot(b, 0, 0.11, 0.18), H = [0.275, 0.215, 0.22], at = [0, 0.13, 0.03]; patch(h, H, at, 0, -0.42, 0.72, face); for (const s of [-1, 1]) patch(h, H, at, s * 0.42, -0.3, 0.44, face, 1.013); head(h, H, at, c, { eu: 0.48, ev: 0.06, blush: 0xf0a898, muz: [0.075, 0.05, 0.05, -0.24, 0xfaf0dc], nose: [0.034, -0.1], m: 0.026 });
    for (const s of [-1, 1]) for (const d of [0, 1]) part(h, CYL, EYE, s * 0.2, 0.085 - d * 0.035, 0.225, 0.0035, 0.11, 0.0035, 0, s * 0.35, s * (1.5 + d * 0.22)); ear(R, h, 0.225, 0.245, 0.0, 0.052, 0.052, 0.032, c, dk);
    R.legs.push(...four(b, 0.26, 0.11, 0.13, -0.26, -0.08, 0.058, c, dk));
    const t = R.tail = pivot(b, 0, -0.02, -0.36); rope(t, [[0, 0, 0.05], [0, -0.03, -0.1], [0, -0.09, -0.24], [0, -0.09, -0.4], [0, -0.02, -0.5]], [0.1, 0.085, 0.07, 0.052, 0.026], c); return R; },
};
/* the still parts of one colour in one pivot, melted into one: a draw each */
function tidy(g) { const P = []; g.traverse(o => { if (!o.isMesh) P.push(o); }); for (const p of P) { const by = new Map(); for (const m of [...p.children]) if (m.isMesh) { if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); }
    for (const [mt, L] of by) { if (L.length < 2) continue; const G = L.map(m => { m.updateMatrix(); const q = m.geometry.clone().applyMatrix4(m.matrix); p.remove(m); if (m.geometry.userData.own) m.geometry.dispose(); return q; }); part(p, own(mergeGeo(G)), mt, 0, 0, 0, 1, 1, 1); for (const q of G) q.dispose(); } } }
function mergeGeo(list) { let n = 0; for (const g of list) n += g.index ? g.index.count : g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (let g of list) { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position.array, q = g.attributes.normal.array; pos.set(p, o); nor.set(q, o); o += p.length; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return m; }

/* how each moves: stride (m per step cycle at size 1), bounce, the little habits */
const STYLE = {
  monkey: { stride: 0.55, bob: 0.08, swing: 0.9, weave: 0.35, gallop: true },
  piglet: { stride: 0.32, bob: 0.03, swing: 0.7, skip: 4 },
  iguana: { stride: 0.5, bob: 0.0, swing: 0.6, freeze: true, sway: 0.25 },
  pigeon: { stride: 0.3, bob: 0.02, swing: 0.7, headBob: true, biped: true, flier: true },
  turtle: { stride: 0.4, bob: 0.01, swing: 0.4 },
  gecko: { stride: 0.6, bob: 0.0, swing: 0.8, zip: true, sway: 0.35 },
  panda: { stride: 0.55, bob: 0.03, swing: 0.5, roll: 0.09, sitter: true },
  hedgehog: { stride: 0.25, bob: 0.015, swing: 0.9, roller: true },
  'raccoon kit': { stride: 0.4, bob: 0.05, swing: 0.8, busy: true },
  otter: { stride: 0.6, bob: 0.02, swing: 0.6, undulate: true },
};

export const FRIENDS = new Map();
const TRAIL = [];/* Miko's own path (every 1.2 m), the safe way for a friend to come after her */
const _v = new THREE.Vector3();
let root = null;

/* (2026-12-13, the owner: "make the animals bigger": about 1.8 times, the big ones (Lin, Bobo) a little less. The rigs stand on y 0,
   so a bigger scale keeps the feet on the ground; headY and the calls read f.s) */
const GROW = { panda: 1.6, monkey: 1.65 };
function make(n) { const g = new THREE.Group(), R = (BUILD[n.species] || BUILD.monkey)(g, n.colour); tidy(g); const s = (n.size || 0.5) * (GROW[n.species] || 1.85); g.scale.setScalar(s); g.visible = false; root.add(g);
  const st = STYLE[n.species] || STYLE.monkey; const [hx, hz] = n.home;
  return { n, g, R, st, s, x: hx, z: hz, y: heightAt(hx, hz), yaw: Math.random() * 6.28, v: 0, ph: Math.random() * 10, t: Math.random() * 10,
    mode: 'home', tgt: null, pace: 'walk', wT: 0, wx: hx, wz: hz, look: 0, sit: 0, ball: 0, air: 0, hop: 0, stepT: 0, frz: 0, wave: 0, say: 0 }; }
export function initFriends() { if (root) return; root = new THREE.Group(); root.name = 'questfriends'; scene.add(root); for (const n of NPCS) FRIENDS.set(n.id, make(n)); figFlat(root);/* (2026-12-14, the owner: the people white in Nuit claire by day and night: the friends too, white all over with the ink line, their eyes ink) */ }
export const friend = id => FRIENDS.get(id);
export function setMode(id, mode, o = {}) { const f = FRIENDS.get(id); if (!f) return; f.mode = mode; f.tgt = o.tgt || null; f.pace = o.pace || 'walk'; f.lead = o.lead || null; f.spd = o.speed || 0;/* (questplay: a turtle towed by its kite) */ if (mode === 'home') { f.wx = f.n.home[0]; f.wz = f.n.home[1]; } }
/* the floor a friend stands on: the ground, or the deck she is up on (a roof park, a bridge) */
const floorOf = (x, z, y) => { const h = heightAt(x, z); return y > h + 0.3 ? groundAt(x, z, y + 0.35, 0.05) : h; };
export function place(id, x, z, y) { const f = FRIENDS.get(id); if (!f) return; f.x = x; f.z = z; f.y = y === undefined ? heightAt(x, z) : floorOf(x, z, y); f.v = 0; }
/* somewhere behind Miko on her own path, at least d metres back (and out of sight if it can be) */
export function behind(d = 8) { let acc = 0, px = dog.pos.x, pz = dog.pos.z; for (let i = TRAIL.length - 1; i >= 0; i--) { const p = TRAIL[i]; acc += Math.hypot(p[0] - px, p[1] - pz); px = p[0]; pz = p[1]; if (acc >= d) return [px, pz, p[2]]; }
  return [dog.pos.x - Math.sin(dog.yaw) * d * 0.5, dog.pos.z - Math.cos(dog.yaw) * d * 0.5]; }
export function onScreen(f, m = 0.05) { _v.set(f.x, f.y + f.s * 0.6, f.z).project(camera); return _v.z < 1 && Math.abs(_v.x) < 1 - m && Math.abs(_v.y) < 1 - m; }
export const distMiko = f => Math.hypot(f.x - dog.pos.x, f.z - dog.pos.z);
export function hop(id) { const f = FRIENDS.get(id); if (f && f.air <= 0) f.hop = 0.35; }
export function headY(f) { return f.y + f.s * (f.st.sitter && f.sit > 0.5 ? 0.85 : 1.05) + f.air; }

function speedOf(f, pace) { const g = f.n.gait; return pace === 'run' ? g.run : pace === 'slow' ? g.walk * 0.8 : g.walk; }
/* (2026-12-13, the owner: "dont make the footsteps of the animal npcs super loud": a soft tick, heard only close) */
function stepSound(f) { sfx('step_soft', f.x, f.z, { range: 7, vol: 0.22 }); }

/* where the friend wants to be this frame: [x, z, speed] or null (stand) */
function want(f, dt) { const dx = dog.pos.x - f.x, dz = dog.pos.z - f.z, d = Math.hypot(dx, dz);
  switch (f.mode) {
    case 'home': { f.wT -= dt; if (f.wT <= 0) { f.wT = 3 + Math.random() * 6; const a = Math.random() * 6.28, r = Math.random() * (f.n.species === 'turtle' ? 1.5 : 4); f.wx = f.n.home[0] + Math.cos(a) * r; f.wz = f.n.home[1] + Math.sin(a) * r; }
      const w = Math.hypot(f.wx - f.x, f.wz - f.z); if (d < 6 && dog.speed < 0.5) { f.look = 1; return null; } return w > 0.3 ? [f.wx, f.wz, f.n.gait.walk * 0.6] : null; }
    case 'face': { f.look = 1; const k = 1.6 + f.s * 0.6; return d > k + 1 ? [dog.pos.x - dx / d * k, dog.pos.z - dz / d * k, f.n.gait.walk * 1.4] : null; }
    case 'ride': return null;
    case 'wait': f.look = d < 10 ? 1 : 0; if (!f.tgt) return null; return Math.hypot(f.tgt[0] - f.x, f.tgt[1] - f.z) > 0.6 ? [f.tgt[0], f.tgt[1], f.spd || Math.max(1.2, f.n.gait.walk)] : null;
    case 'call': { f.look = 1; const k = f.n.call.kind;
      if (k === 'chase' || k === 'tug') { const stop = k === 'tug' ? 0.8 : 2.2; if (d < stop) return null; const p = trailNear(f, 2); return [p[0], p[1], d > 6 ? f.n.gait.run : f.n.gait.walk * 1.3]; }
      if (k === 'slow') return d > 1.5 ? [dog.pos.x, dog.pos.z, f.n.gait.walk] : null;
      if (k === 'sit') return null;
      if (k === 'flyby') return d > 2.5 ? [dog.pos.x - dx / d * 2, dog.pos.z - dz / d * 2, 3.5] : null;
      return null; }
    case 'follow': { f.look = 0.5; if (d < 2.2) return null; const p = trailNear(f, 2.2); return [p[0], p[1], d > 6 ? f.n.gait.run * 1.1 : Math.max(dog.speed, f.n.gait.walk)]; }
    case 'lead': { if (!f.lead) return null; const L = f.lead(); if (!L) return null; f.look = d > 7 ? 1 : 0;
      if (d > 9) return null;/* (she's fallen behind: wait and look back) */
      return [L[0], L[1], Math.max(speedOf(f, f.pace), Math.min(dog.speed + 0.6, f.n.gait.run * 1.2), 1.4)]; }
  } return null; }
/* the point on Miko's trail closest to where she is, d metres back, never ahead of her */
function trailNear(f, d) { const b = behind(d); const L = TRAIL.length; if (!L) return b; let best = null, bd = 1e9; for (let i = Math.max(0, L - 60); i < L; i++) { const p = TRAIL[i], q = Math.hypot(p[0] - f.x, p[1] - f.z); if (q < bd) { bd = q; best = i; } }
  if (best === null || bd > 6) return b; const nx = TRAIL[Math.min(L - 1, best + 2)]; const md = Math.hypot(nx[0] - dog.pos.x, nx[1] - dog.pos.z); return md < d ? b : nx; }

function animate(f, dt, T) { const R = f.R, st = f.st; const v = f.v, walkK = clamp(v / Math.max(0.2, f.n.gait.walk), 0, 2.4);
  f.ph += dt * v / (st.stride * f.s * 1.6) * Math.PI;
  const sw = Math.sin(f.ph), cw = Math.cos(f.ph), amp = st.swing * Math.min(1, walkK) * (1 - f.sit);
  if (R.legs.length === 4) { const gal = st.gallop && walkK > 1.5; R.legs[0].rotation.x = (gal ? sw : sw) * amp; R.legs[1].rotation.x = (gal ? sw : -sw) * amp; R.legs[2].rotation.x = (gal ? -sw : -sw) * amp; R.legs[3].rotation.x = (gal ? -sw : sw) * amp; }
  else if (R.legs.length === 2) { R.legs[0].rotation.x = sw * amp; R.legs[1].rotation.x = -sw * amp; }
  if (st.sitter) for (const [i, l] of R.legs.entries()) l.rotation.x -= f.sit * (i < 2 ? 0.45 : 1.1);/* (sitting: the hind feet out in front, the hands on the lap) */
  let by = Math.abs(sw) * st.bob * Math.min(1, walkK) * 1.5; if (st.skip && walkK > 0.2 && Math.floor(f.ph / Math.PI) % st.skip === 0) by += Math.abs(sw) * 0.08;
  const breathe = 1 + Math.sin(T * 2.4 + f.t) * 0.02 * (1 - Math.min(1, walkK)); R.body.scale.set(1, breathe, 1);
  R.body.position.y = R.body.userData.y0 + by - f.sit * 0.07; R.body.rotation.x = -f.sit * 0.45; R.body.rotation.z = st.roll ? Math.sin(f.ph) * st.roll * Math.min(1, walkK) : 0;
  if (st.undulate) R.body.rotation.x += Math.sin(f.ph * 2) * 0.08 * Math.min(1, walkK);
  if (st.sway) R.body.rotation.y = Math.sin(f.ph) * st.sway * Math.min(1, walkK);
  if (R.tail) { R.tail.rotation.y = Math.sin(T * (2 + walkK * 3) + f.t) * 0.35; R.tail.rotation.x = st.flier ? 0 : Math.sin(T * 1.3 + f.t) * 0.1 + (f.mode === 'face' || f.mode === 'call' ? -0.25 : 0); }
  if (R.wings) { const fl = f.air > 0.15 ? -1.35 - Math.sin(T * 28) * 0.7 : f.wave > 0 ? -0.6 - Math.sin(T * 18) * 0.5 : 0;/* (hung from the shoulder, folded at 0: out and up) */ R.wings[0].rotation.z = fl; R.wings[1].rotation.z = -fl; }
  { const E = R.head && R.head.userData.eyes; if (E) { const b = ((T + f.t * 7) % 4.2) < 0.13 ? 0.12 : 1; for (const e of E) e.scale.y = b; } }/* (a blink) */
  for (const [i, e] of R.ears.entries()) e.rotation.z = (i ? -1 : 1) * (Math.max(0, Math.sin(T * 0.9 + f.t * 3) - 0.94) * 6) * 0.25;
  /* the head: towards Miko when it means to, a pigeon's strut, a curious tilt */
  const h = R.head; let hy = 0, hp = 0;
  if (f.look > 0) { const a = Math.atan2(dog.pos.x - f.x, dog.pos.z - f.z); hy = clamp(angDiff(f.yaw, a), -1.1, 1.1) * f.look; hp = -0.15 * f.look; }
  h.rotation.y = damp(h.rotation.y, hy, 6, dt); h.rotation.x = damp(h.rotation.x, hp, 6, dt); h.rotation.z = f.look > 0 && v < 0.2 ? Math.sin(T * 0.7 + f.t) * 0.18 : 0;
  if (st.headBob) h.position.z = h.userData.z0 + (walkK > 0.1 ? Math.max(0, Math.sin(f.ph * 2)) * 0.06 : 0);
  /* a hedgehog's ball */
  if (st.roller) { const b = f.ball; R.body.scale.set(1 + b * 0.1, breathe * (1 - b * 0.3), 1 - b * 0.15); h.visible = b < 0.6; for (const l of R.legs) l.visible = b < 0.4; }
  f.g.position.set(f.x, f.y + f.air, f.z); f.g.rotation.y = f.yaw; }

let tSnd = 0;
export function tickFriends(dt, T) { if (!root) return; root.visible = !S.indoor;
  const L = TRAIL[TRAIL.length - 1]; if (!S.indoor && (!L || Math.hypot(L[0] - dog.pos.x, L[1] - dog.pos.z) > 1.2)) { if (L && Math.hypot(L[0] - dog.pos.x, L[1] - dog.pos.z) > 12) TRAIL.length = 0;/* (she was set down somewhere else: the old trail means nothing) */ TRAIL.push([dog.pos.x, dog.pos.z, dog.pos.y]); if (TRAIL.length > 240) TRAIL.shift(); }
  if (S.indoor) return; const cx = camera.position.x, cz = camera.position.z;
  for (const f of FRIENDS.values()) { const near = Math.hypot(f.x - cx, f.z - cz) < 90 || f.mode !== 'home'; f.g.visible = near && Math.hypot(f.x - cx, f.z - cz) < 140 && !f.hide; if (!near) continue;/* (hide: in a bush, questplay's hide and seek) */
    f.look = 0; let w = want(f, dt);
    /* far and not in sight: catch up on her trail */
    if ((f.mode === 'follow' || f.mode === 'lead' || f.mode === 'face') && distMiko(f) > 28 && !onScreen(f)) { const b = behind(7); place(f.n.id, b[0], b[1], b[2]); w = null; }
    else if (f.mode === 'wait' && f.tgt && Math.hypot(f.tgt[0] - f.x, f.tgt[1] - f.z) > 30 && distMiko(f) > 28 && !onScreen(f)) { const by = Math.hypot(f.tgt[0] - dog.pos.x, f.tgt[1] - dog.pos.z) < 28, b = by ? behind(7) : f.tgt; place(f.n.id, b[0], b[1], by ? b[2] : undefined); w = null; }/* (left far behind: beside her again, unseen) */
    else if (f.mode === 'home' && Math.hypot(f.x - f.n.home[0], f.z - f.n.home[1]) > 30 && !onScreen(f)) { place(f.n.id, f.n.home[0], f.n.home[1]); w = null; }/* (gone home the short way, unseen) */
    let sp = 0; if (w) { const tx = w[0] - f.x, tz = w[1] - f.z, td = Math.hypot(tx, tz); if (td > 0.45) { const a = Math.atan2(tx, tz) + (f.st.weave ? Math.sin(T * 1.7 + f.t) * f.st.weave : 0); f.yaw += angDiff(f.yaw, a) * Math.min(1, dt * 6); sp = Math.min(w[2], td / Math.max(dt, 0.016)); } }
    else if (f.look > 0.5) { const a = Math.atan2(dog.pos.x - f.x, dog.pos.z - f.z); if (Math.abs(angDiff(f.yaw, a)) > 1.2) f.yaw += angDiff(f.yaw, a) * Math.min(1, dt * 2.5); }
    /* habits that change the pace: an iguana's freeze, a gecko's zip */
    if (f.st.freeze && sp > 0) { f.frz -= dt; if (f.frz < -1.4) f.frz = 0.7 + Math.random() * 0.6; if (f.frz > 0) sp = 0; else sp *= 1.6; }
    if (f.st.zip && sp > 0) { const z = (T * 1.6 + f.t) % 1; sp *= z < 0.55 ? 2.2 : 0; }
    f.v = damp(f.v, sp, sp > f.v ? 8 : 10, dt); f.x += Math.sin(f.yaw) * f.v * dt; f.z += Math.cos(f.yaw) * f.v * dt;
    f.y = floorOf(f.x, f.z, f.mode === 'follow' || f.mode === 'lead' || f.mode === 'face' ? Math.max(f.y, distMiko(f) < 5 ? dog.pos.y : -99) : f.y);
    /* sitting (Lin), a hop, the pigeon's flight */
    if (f.mode === 'ride') { const b = 0.42 + 0.03 * Math.abs(Math.sin(T * 9)) * Math.min(1, dog.speed / 3); f.x = dog.pos.x - Math.sin(dog.yaw) * 0.02; f.z = dog.pos.z - Math.cos(dog.yaw) * 0.02; f.y = dog.pos.y + b; f.yaw = dog.yaw; f.v = 0; }/* (2026-12-28: Pique on her back) */ { const k = f.g.scale.x, w = (f.sc0 = f.sc0 || k) * (f.mode === 'ride' ? 0.72 : 1); if (Math.abs(k - w) > 0.002) f.g.scale.setScalar(damp(k, w, 6, dt)); }
    f.sit = damp(f.sit, f.st.sitter && f.v < 0.15 && (f.mode === 'face' || f.mode === 'call' || f.mode === 'home' || f.mode === 'wait') ? 1 : 0, 3, dt);
    if (f.st.flier) { const fly = f.mode === 'call' && distMiko(f) > 2.6 ? 3.5 : f.v > 2.2 ? 1.2 : 0; f.air = damp(f.air, fly, 2.5, dt); }
    else if (f.hop > 0) { f.hop -= dt; f.air = Math.sin(clamp(1 - f.hop / 0.35, 0, 1) * Math.PI) * 0.25 * f.s * 2; } else f.air = 0;
    if (f.st.roller) f.ball = damp(f.ball, dog.speed > 6 && distMiko(f) < 4 && f.mode === 'home' ? 1 : 0, 6, dt);
    f.wave = Math.max(0, f.wave - dt);
    /* steps, heard (she hears them before she sees them) */
    if (f.v > 0.2 && f.air < 0.1 && !f.hide && distMiko(f) < 8) { f.stepT -= dt * f.v / (f.st.stride * f.s * 1.6); if (f.stepT <= 0) { f.stepT = 1; stepSound(f); } }
    if (!R0.has(f)) { R0.add(f); f.R.body.userData.y0 = f.R.body.position.y; f.R.head.userData.z0 = f.R.head.position.z; }
    animate(f, dt, T); if (f.g.visible && !f.hide && f.mode !== 'ride') shadowAt(f.x, f.y, f.z, f.s * 0.6, f.s * 0.8, f.yaw); }
}
const R0 = new Set();
export function disposeFriends() { if (!root) return; scene.remove(root); root.traverse(o => { if (o.isMesh && o.geometry && ![SPH, BALL, CYL].includes(o.geometry)) o.geometry.dispose(); }); root = null; FRIENDS.clear(); }
