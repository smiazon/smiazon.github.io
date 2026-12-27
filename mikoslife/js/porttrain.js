// ============================================================================
//  The Old Port train (2026-11-29): a little heritage train along the port
//  railway by Rue de la Commune. A green tank engine (rounded cab, copper-
//  capped chimney, brass dome and bell, buffers, coupling rods on turning
//  wheels, a warm headlamp), three open-sided wooden coaches with benches and
//  a few passengers, a red caboose with lanterns. Strings of small warm bulbs
//  along every roof and draped between the cars, lit interiors, a soft glow on
//  the ground under it. It comes in from the east edge of the map, runs the
//  whole port line past the Silo to the buffer stop by Five Roses, waits there,
//  then goes back. Slow (17 km/h) wherever anyone can see it; much quicker out
//  of sight, so it comes by every few minutes.
//  Per car three draws (body, lights, glows) plus one each for all the wheels,
//  all the bogies and the engine's rods. Cars push Miko aside and block the
//  camera and walkers (core.js MOVERS). window.__portTrain: pass() sends it
//  past the camera now, at(s) parks it, info() says where it is.
// ============================================================================
import { THREE, scene, camera, PI, TAU, MOVERS, uTime } from './core.js';
import { TRAINLINES, X0, X1, Z0, Z1, maskAt, M } from './world.js';
import { sfx } from './audio.js';
import { dog } from './actors.js';
import { Q } from './quality.js';
import { Body, seeded } from './people.js';
import { seatAt } from './performers.js';
import { emit as sigEmit } from './signals.js';/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") */

const V3 = THREE.Vector3, LOW = Q.low;
const V_NEAR = 4.8, V_FAR = 26, NEAR_R = 460, SHOW_R = 650, GAP = 1.1;
export const PT_SND = { v: 0, pan: 0 };/* (trains.js mixes it into the one rumble loop) */
export const PT = { R: null, T: null };/* (xing.js: the route and the train, for the crossing gates) */

// ---------------------------------------------------------------- the route
let R = null;/* {X,Y,Z: Float32Array per metre, L, sIn, sStop, cross: [s...]} */
function lineScore(l, marks) { let sc = 0; for (const [mx, mz] of marks) { let d = 1e9; for (const p of l.P) d = Math.min(d, Math.hypot(p[0] - mx, p[1] - mz)); if (d > 40) return -1; sc += d; } return l.len - sc * 4; }
function buildRoute() {
  const T = TRAINLINES.filter(l => !l.viaduct && l.P.length > 4);
  /* the line along de la Commune: the one that runs by the foot of Place Jacques-Cartier, Pointe-à-Callière and the Silo */
  let main = null, best = -1;
  for (const l of T) { const s = lineScore(l, [[300, -98], [250, 342], [474, 706]]); if (s > best) { best = s; main = l; } }
  if (!main) return null;
  const pts = main.P.map((p, i) => [p[0], p[1], main.Y[i]]);
  /* the way in from the east: a line that ends on it and runs off the map, heading the same way (the CN spur past the Clock Tower) */
  let join = null;
  for (const l of T) {
    if (l === main) continue;
    for (const e of [0, 1]) {
      const p = e ? l.P[l.P.length - 1] : l.P[0], o = e ? l.P[0] : l.P[l.P.length - 1];
      if (o[0] > X0 && o[0] < X1 && o[1] > Z0 && o[1] < Z1) continue;
      let k = -1; for (let i = 0; i < pts.length; i++) if (Math.hypot(pts[i][0] - p[0], pts[i][1] - p[1]) < 1.5) { k = i; break; }
      if (k < 1 || k > pts.length * 0.3) continue;
      const nb = e ? l.P[l.P.length - 4] : l.P[3], d1x = p[0] - nb[0], d1z = p[1] - nb[1], d2x = pts[k + 3][0] - pts[k][0], d2z = pts[k + 3][1] - pts[k][1];
      if ((d1x * d2x + d1z * d2z) / (Math.hypot(d1x, d1z) * Math.hypot(d2x, d2z) + 1e-6) < 0.8) continue;
      if (!join || l.len > join.l.len) join = { l, e, k };
    }
  }
  let all = pts;
  if (join) { const l = join.l; let a = l.P.map((p, i) => [p[0], p[1], l.Y[i]]); if (!join.e) a.reverse(); all = a.concat(pts.slice(join.k + 1)); }
  /* from where it comes onto the map (the drawn rails start there) */
  let i0 = 0; while (i0 < all.length - 2 && !(all[i0][0] > X0 + 8 && all[i0][0] < X1 - 8 && all[i0][1] > Z0 + 8 && all[i0][1] < Z1 - 8)) i0++;
  all = all.slice(i0);
  /* one sample a metre */
  const S = [0]; for (let i = 1; i < all.length; i++) S.push(S[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
  const L = S[S.length - 1], n = Math.floor(L) + 1, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
  for (let s = 0, j = 0; s < n; s++) { while (j < S.length - 2 && S[j + 1] < s) j++; const t = Math.min(1, Math.max(0, (s - S[j]) / Math.max(1e-6, S[j + 1] - S[j]))); X[s] = all[j][0] + (all[j + 1][0] - all[j][0]) * t; Z[s] = all[j][1] + (all[j + 1][1] - all[j][1]) * t; Y[s] = all[j][2] + (all[j + 1][2] - all[j][2]) * t; }
  const cross = []; let inC = false; for (let s = 0; s < n; s++) { const c = maskAt(X[s], Z[s]) === M.ROAD; if (c && !inC) cross.push(s); inC = c; }
  return { X, Y, Z, L: n - 1, sStop: n - 1 - 7, cross };
}
const _p = new V3(), _q = new V3();
function at(s, o) { const r = R, f = Math.max(0, Math.min(r.L - 1e-3, s)), i = Math.floor(f), t = f - i; return o.set(r.X[i] + (r.X[i + 1] - r.X[i]) * t, r.Y[i] + (r.Y[i + 1] - r.Y[i]) * t, r.Z[i] + (r.Z[i + 1] - r.Z[i]) * t); }
function yawAt(s) { at(s + 1.2, _p); at(s - 1.2, _q); return Math.atan2(_p.x - _q.x, _p.z - _q.z); }

// ---------------------------------------------------------------- paint: one atlas for every car
const AW = 512, REG = {};
let ATLAS = null;
function atlas() {
  if (ATLAS) return ATLAS;
  const c = document.createElement('canvas'); c.width = c.height = AW; const x = c.getContext('2d'); let sd = 311; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const reg = (k, X, Y, W, H) => { REG[k] = [X / AW, 1 - (Y + H) / AW, (X + W) / AW, 1 - Y / AW]; };
  x.fillStyle = '#fff'; x.fillRect(0, 0, 32, 32); reg('W', 8, 8, 16, 16);
  // tongue-and-groove planks, near white (the car's paint is its vertex colour), grain, a lining edge, rivets
  { const X0 = 32, W = 224, H = 128; x.fillStyle = '#f4f0ea'; x.fillRect(X0, 0, W, H);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(150,130,110,${0.05 + rnd() * 0.08})`; x.fillRect(X0 + rnd() * W, rnd() * H, 1 + rnd() * 2, 6 + rnd() * 30); }
    for (let px = X0; px < X0 + W; px += 28) { x.fillStyle = 'rgba(60,45,35,0.55)'; x.fillRect(px, 0, 2, H); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(px + 2, 0, 1, H); }
    x.fillStyle = 'rgba(60,45,35,0.6)'; x.fillRect(X0, 0, W, 5); x.fillRect(X0, H - 5, W, 5);
    for (let px = X0 + 7; px < X0 + W; px += 14) for (const py of [10, H - 10]) { x.fillStyle = 'rgba(40,30,25,0.7)'; x.beginPath(); x.arc(px, py, 2.2, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(px - 1, py - 2, 1, 1); }
    reg('PLANK', X0 + 1, 1, W - 2, H - 2); }
  // riveted steel plate
  { const X0 = 256, W = 256, H = 128; x.fillStyle = '#eceae6'; x.fillRect(X0, 0, W, H);
    for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(120,120,125,${0.04 + rnd() * 0.06})`; x.fillRect(X0 + rnd() * W, rnd() * H, 8 + rnd() * 30, 1 + rnd() * 3); }
    for (const py of [8, H - 8]) for (let px = X0 + 6; px < X0 + W; px += 12) { x.fillStyle = 'rgba(50,50,55,0.6)'; x.beginPath(); x.arc(px, py, 2.4, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillRect(px - 1, py - 2, 1, 1); }
    for (const px of [X0 + 4, X0 + W - 4]) for (let py = 18; py < H - 14; py += 12) { x.fillStyle = 'rgba(50,50,55,0.6)'; x.beginPath(); x.arc(px, py, 2.4, 0, TAU); x.fill(); }
    reg('PLATE', X0 + 1, 1, W - 2, H - 2); }
  // lettering bands, in their own colours
  const band = (k, Y, W, bg, fg, line, text, size) => { x.fillStyle = bg; x.fillRect(0, Y, W, 64); x.strokeStyle = line; x.lineWidth = 2; x.strokeRect(5, Y + 5, W - 10, 54); x.strokeRect(9, Y + 9, W - 18, 46);
    x.font = `600 ${size}px Georgia, "Times New Roman", serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const tw = x.measureText(text).width, sc = Math.min(1, (W - 40) / tw);
    x.save(); x.translate(W / 2, Y + 33); x.scale(sc, 1); x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillText(text, 1.5, 1.5); x.fillStyle = fg; x.fillText(text, 0, 0); x.restore(); reg(k, 1, Y + 1, W - 2, 62); };
  band('L_MAROON', 128, 512, '#6e2229', '#e8c56a', '#c9a24a', 'PORT  DE  MONTRÉAL', 34);
  band('L_GREEN', 320, 512, '#24503f', '#ecd08a', '#c9a24a', 'PORT  DE  MONTRÉAL', 34);
  band('L_CREAM', 384, 512, '#e9dcc0', '#7a2630', '#8a6a3a', 'VIEUX-PORT', 36);
  { const Y = 192; x.fillStyle = '#24503f'; x.fillRect(0, Y, 256, 64); x.strokeStyle = '#c9a24a'; x.lineWidth = 2; x.strokeRect(6, Y + 6, 244, 52); x.font = '600 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillText('VIEUX-PORT', 129, Y + 34); x.fillStyle = '#ecd08a'; x.fillText('VIEUX-PORT', 128, Y + 33); reg('L_LOCO', 1, Y + 1, 254, 62); }
  { const Y = 192, X0 = 256; x.fillStyle = '#9a2c24'; x.fillRect(X0, Y, 256, 64); x.strokeStyle = '#f0e2c4'; x.lineWidth = 2; x.strokeRect(X0 + 6, Y + 6, 244, 52); x.font = '600 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f0e2c4'; x.fillText('MONTRÉAL', X0 + 128, Y + 33); reg('L_CAB', X0 + 1, Y + 1, 254, 62); }
  { const Y = 256; x.fillStyle = '#b8902e'; x.beginPath(); x.ellipse(64, Y + 32, 60, 28, 0, 0, TAU); x.fill(); x.fillStyle = '#2a1a10'; x.beginPath(); x.ellipse(64, Y + 32, 53, 22, 0, 0, TAU); x.fill(); x.fillStyle = '#e8c56a'; x.font = '600 26px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('No 5', 64, Y + 33); reg('NO5', 2, Y + 2, 124, 60); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return ATLAS = t;
}

// ---------------------------------------------------------------- building kits (local frame: +Z forward, rail top y=0, x across)
const _m = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _v = new V3(), _col = new THREE.Color(), _e = new THREE.Euler(), _qq = new THREE.Quaternion();
const kit = () => ({ p: [], n: [], u: [], c: [] }), lkit = () => ({ p: [], c: [] }), hkit = () => ({ p: [], k: [], s: [], c: [], h: [], f: [] });
const BXG = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), SPHG = new THREE.SphereGeometry(1, 10, 7).toNonIndexed(), OCT = new THREE.OctahedronGeometry(1, 0);/* (polyhedra come non-indexed: toNonIndexed only warned) */
const cylG = {}; const CYLG = (seg, open) => cylG[seg + '' + open] || (cylG[seg + '' + open] = new THREE.CylinderGeometry(1, 1, 1, seg, 1, !!open).toNonIndexed());
function M4(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz, 'YXZ'); _qq.setFromEuler(_e); return _m.compose(_v.set(x, y, z), _qq, new V3(sx, sy, sz)); }
/* put a geometry into a kit: uvf(face) gives a region for a box face (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z), else white */
function put(K, g, m, col, uvf) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; _nm.getNormalMatrix(m); _col.set(col); const W = REG.W;
  for (let i = 0; i < P.count; i++) {
    _v.fromBufferAttribute(P, i).applyMatrix4(m); K.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); K.n.push(_v.x, _v.y, _v.z); K.c.push(_col.r, _col.g, _col.b);
    const r = uvf ? uvf(Math.floor(i / 6)) : null; if (r && U) { const u = U.getX(i), v = U.getY(i); K.u.push(r[0] + (r[2] - r[0]) * u, r[1] + (r[3] - r[1]) * v); } else K.u.push((W[0] + W[2]) / 2, (W[1] + W[3]) / 2);
  }
}
const box = (K, w, h, d, x, y, z, col, o = {}) => put(K, BXG, M4(x, y, z, w, h, d, o.rx, o.ry, o.rz), col, o.side || o.end || o.top ? f => (f < 2 ? o.side : f < 4 ? o.top : o.end) || null : null);
const cyl = (K, r, len, x, y, z, ax, col, seg = 12, sc) => put(K, CYLG(seg), M4(x, y, z, r * (sc || 1), len, r, ax === 'z' ? PI / 2 : 0, 0, ax === 'x' ? PI / 2 : 0), col);
const sph = (K, r, x, y, z, col, sy = 1) => put(K, SPHG, M4(x, y, z, r, r * sy, r), col);
function lput(K, g, m, col) { const P = g.attributes.position; _col.set(col); for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(m); K.p.push(_v.x, _v.y, _v.z); K.c.push(_col.r, _col.g, _col.b); } }
const lbox = (K, w, h, d, x, y, z, col) => lput(K, BXG, M4(x, y, z, w, h, d), col);
/* a glow: a billboard (flat 0) or a flat quad on the ground (flat = its length over its width); ph > 0 twinkles */
function halo(H, x, y, z, size, col, ph = 0, flat = 0) { _col.set(col); for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { H.p.push(x, y, z); H.k.push(cx, cy); H.s.push(size); H.c.push(_col.r, _col.g, _col.b); H.h.push(ph); H.f.push(flat); } }
/* an arched roof: an open cylinder's top arc, along Z */
function roof(K, w, len, rise, y, z, col, th = 0.06) {
  const half = w / 2, r = (half * half + rise * rise) / (2 * rise), a = Math.asin(half / r), seg = 10;
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true, PI - a, 2 * a).toNonIndexed(); g.rotateX(PI / 2);
  put(K, g, M4(0, y - r * Math.cos(a), z, 1, 1, 1), col);
  const g2 = new THREE.CylinderGeometry(r - th, r - th, len, seg, 1, true, PI - a, 2 * a).toNonIndexed(); g2.rotateX(PI / 2); put(K, g2, M4(0, y - r * Math.cos(a), z, 1, 1, 1), 0xd8c8a8);/* (the ceiling under it, cream boards) */
}
const BULBS = [0xffe0a0, 0xffd080, 0xffb860, 0xffe8c8, 0xffc070, 0xff9fa8, 0xffd890, 0xfff0d0, 0xffb0c8, 0xc8f0a8];
/* a string of fairy lights from a to b sagging between hooks every `hook` metres; bulbs every `step` (half as many on phones) */
function fairy(G, H, B, a, b, sag, hook, step, wire = true) {
  const L = a.distanceTo(b), nh = Math.max(1, Math.round(L / hook)), nb = Math.max(2, Math.round(L / step)); let j = 0;
  const pt = (t) => { const f = (t * nh) % 1; return new V3().lerpVectors(a, b, t).add(new V3(0, -sag * Math.sin(PI * f), 0)); };
  if (wire) for (let i = 0; i < nb * 2; i++) { const p0 = pt(i / (nb * 2)), p1 = pt((i + 1) / (nb * 2)), mid = p0.clone().add(p1).multiplyScalar(0.5), d = p1.clone().sub(p0); const l = d.length(); put(B, BXG, _m.compose(mid, _qq.setFromUnitVectors(new V3(0, 0, 1), d.normalize()), new V3(0.012, 0.012, l)), 0x1a1a18); }
  for (let i = 0; i < nb; i++) { if (LOW && i % 2) continue; const p = pt((i + 0.5) / nb); p.y -= 0.035; const col = BULBS[(j++ * 7 + Math.floor(p.x * 13 + p.z * 5)) & 7 ^ 0] || BULBS[0]; const c2 = ((i * 37 + Math.round(p.z * 11)) % 23 === 0) ? BULBS[9] : ((i * 13) % 9 === 0 ? BULBS[5] : col);
    lput(G, OCT, M4(p.x, p.y, p.z, 0.045, 0.06, 0.045), c2); halo(H, p.x, p.y, p.z, 0.26, c2, 0.3 + ((i * 0.618) % 1) * 0.7); }
}
/* the people riding (2026-11-30): flat figures like everyone in town (people.js Body, chars2d.js), not modelled into the cars. A kit keeps
   their spots in the car's own frame: x, y (a seat's top, or the floor for one standing), z, which way they face, the clip */
const seat = (S, x, y, z, ry, clip = 'sit', o = {}) => S.push({ x, y, z, ry, clip, ...o });
// ---- the engine: a little green tank engine, 7.4 m over the buffers
function locoKit() {
  const B = kit(), G = lkit(), H = hkit(), len = 7.4, GREEN = 0x1f5444, BLACK = 0x1c1c1e, BRASS = 0xc9a24a, RED = 0xa8322a, COPPER = 0xb5693a;
  box(B, 2.0, 0.3, 6.6, 0, 0.95, 0, BLACK);                                      // frames
  box(B, 2.6, 0.07, 6.7, 0, 1.24, 0, 0x2a2a2c);                                  // footplate
  for (const sd of [-1, 1]) box(B, 0.05, 0.28, 6.4, sd * 1.29, 1.1, 0, RED);      // valance, red
  for (const zz of [3.3, -3.3]) { box(B, 2.6, 0.42, 0.18, 0, 1.0, zz, RED); for (const sd of [-1, 1]) { cyl(B, 0.09, 0.36, sd * 0.86, 1.0, zz + Math.sign(zz) * 0.27, 'z', BLACK, 8); cyl(B, 0.18, 0.05, sd * 0.86, 1.0, zz + Math.sign(zz) * 0.45, 'z', 0x3a3a3e, 12); } box(B, 0.12, 0.12, 0.3, 0, 0.92, zz + Math.sign(zz) * 0.2, BLACK); }
  // boiler, bands, smokebox and its door
  cyl(B, 0.72, 3.0, 0, 2.05, 1.1, 'z', GREEN, 16); for (const zz of [-0.3, 0.75, 1.8, 2.55]) cyl(B, 0.735, 0.06, 0, 2.05, zz, 'z', BRASS, 16);
  cyl(B, 0.75, 0.62, 0, 2.05, 2.92, 'z', 0x232327, 16); cyl(B, 0.66, 0.04, 0, 2.05, 3.24, 'z', BRASS, 16); cyl(B, 0.6, 0.08, 0, 2.05, 3.28, 'z', 0x2c2c30, 16); cyl(B, 0.07, 0.05, 0, 2.05, 3.34, 'z', BRASS, 8); for (const sd of [-1, 1]) box(B, 0.3, 0.04, 0.03, sd * 0.12, 2.05, 3.33, BRASS);
  // chimney with a copper cap, brass dome, a little bell, whistle
  cyl(B, 0.19, 0.75, 0, 3.05, 2.85, 'y', 0x232327, 12); cyl(B, 0.27, 0.12, 0, 3.45, 2.85, 'y', COPPER, 14); cyl(B, 0.22, 0.04, 0, 3.52, 2.85, 'y', 0x161618, 12);
  sph(B, 0.32, 0, 2.72, 1.25, BRASS, 0.9); cyl(B, 0.33, 0.15, 0, 2.68, 1.25, 'y', BRASS, 14);
  cyl(B, 0.025, 0.25, 0, 2.85, 0.35, 'y', BRASS, 6); sph(B, 0.12, 0, 3.03, 0.35, BRASS, 1.05); cyl(B, 0.13, 0.04, 0, 2.95, 0.35, 'y', BRASS, 10);
  cyl(B, 0.04, 0.22, 0.3, 2.85, -0.35, 'y', BRASS, 6); cyl(B, 0.06, 0.06, 0.3, 2.98, -0.35, 'y', BRASS, 6);
  // side tanks with the name, and the cylinders
  for (const sd of [-1, 1]) { box(B, 0.5, 1.0, 2.8, sd * 0.98, 1.78, 1.05, GREEN, { side: REG.PLATE }); box(B, 0.52, 0.04, 2.82, sd * 0.98, 2.3, 1.05, 0x2a2a2c); box(B, 0.02, 0.36, 1.7, sd * 1.235, 1.82, 1.05, 0xffffff, { side: REG.L_LOCO });
    cyl(B, 0.25, 0.95, sd * 1.02, 1.0, 2.55, 'z', GREEN, 12); cyl(B, 0.27, 0.05, sd * 1.02, 1.0, 3.03, 'z', BRASS, 12); cyl(B, 0.27, 0.05, sd * 1.02, 1.0, 2.07, 'z', BRASS, 12); }
  // the cab: rounded roof, round front windows, open sides
  const CZ = -1.55, CL = 1.9;
  box(B, 2.3, 1.5, 0.08, 0, 2.0, CZ + CL / 2, GREEN); box(B, 2.3, 0.5, 0.08, 0, 1.5, CZ - CL / 2, GREEN); box(B, 2.3, 0.6, 0.08, 0, 2.95, CZ - CL / 2, GREEN);
  for (const sd of [-1, 1]) { box(B, 0.08, 1.1, CL, sd * 1.15, 1.8, CZ, GREEN, { side: REG.PLATE }); box(B, 0.08, 1.95, 0.22, sd * 1.15, 2.22, CZ + CL / 2 - 0.11, GREEN); box(B, 0.08, 1.95, 0.22, sd * 1.15, 2.22, CZ - CL / 2 + 0.11, GREEN); box(B, 0.09, 0.06, CL, sd * 1.15, 2.37, CZ, BRASS);
    box(B, 0.02, 0.36, 0.56, sd * 1.195, 1.85, CZ, 0xffffff, { side: REG.NO5 });
    cyl(B, 0.22, 0.04, sd * 0.6, 2.4, CZ + CL / 2 + 0.03, 'z', BRASS, 14); lput(G, CYLG(14), M4(sd * 0.6, 2.4, CZ + CL / 2 + 0.05, 0.19, 0.02, 0.19, PI / 2), 0xffd9a0); halo(H, sd * 0.6, 2.4, CZ + CL / 2 + 0.15, 0.5, 0xffb870, 0); }
  roof(B, 2.6, CL + 0.5, 0.32, 3.25, CZ, 0x2a2a2e);
  box(B, 0.9, 0.9, 0.3, 0, 1.85, CZ + CL / 2 - 0.25, 0x2a2a2e); lbox(G, 0.36, 0.24, 0.04, 0, 1.62, CZ + CL / 2 - 0.42, 0xff8a30); halo(H, 0, 1.62, CZ + CL / 2 - 0.5, 0.7, 0xff7a28, 0.15);/* the firebox door, glowing */
  for (const [gx, gy] of [[-0.25, 2.18], [0.25, 2.18]]) { cyl(B, 0.07, 0.03, gx, gy, CZ + CL / 2 - 0.42, 'z', BRASS, 10); lput(G, CYLG(10), M4(gx, gy, CZ + CL / 2 - 0.44, 0.055, 0.01, 0.055, PI / 2), 0xfff0d0); }
  const S = []; seat(S, 0.55, 1.28, CZ - 0.2, PI / 2 + 0.4, 'idle', { driver: 1 });/* the driver, at the controls in a cap */
  lbox(G, 0.3, 0.05, 0.3, 0, 3.12, CZ, 0xffe2b0); halo(H, 0, 3.0, CZ, 0.9, 0xffc888, 0);/* the cab lamp */
  // coal bunker
  box(B, 2.2, 0.9, 0.8, 0, 1.7, -2.95, GREEN, { side: REG.PLATE }); for (let i = 0; i < 10; i++) sph(B, 0.18 + (i % 3) * 0.05, -0.8 + (i % 5) * 0.4, 2.15, -3.1 + Math.floor(i / 5) * 0.3, 0x141416, 0.6);
  box(B, 0.5, 0.06, 0.5, 0.75, 1.28, 3.0, 0x2a2a2c);/* a step */
  // the headlamp: a brass lamp on the smokebox, a warm lens, its glow and a soft pool on the rails ahead
  box(B, 0.34, 0.36, 0.3, 0, 2.95, 3.12, 0x1e1e22); cyl(B, 0.17, 0.08, 0, 2.95, 3.3, 'z', BRASS, 14); cyl(B, 0.04, 0.2, 0, 3.22, 3.12, 'y', 0x1e1e22, 6);
  lput(G, CYLG(14), M4(0, 2.95, 3.345, 0.145, 0.01, 0.145, PI / 2), 0xfff2d8); halo(H, 0, 2.95, 3.5, 0.9, 0xffe0b0, 0); halo(H, 0, 2.95, 3.6, 2.4, 0x8a6a48, 0);
  for (const sd of [-1, 1]) { box(B, 0.14, 0.18, 0.12, sd * 0.85, 1.45, 3.3, 0x1e1e22); lbox(G, 0.1, 0.12, 0.02, sd * 0.85, 1.45, 3.37, 0xffe6c0); halo(H, sd * 0.85, 1.45, 3.45, 0.5, 0xffd8a8, 0); }/* two small marker lamps */
  if (!LOW) halo(H, 0, 0.02, 9.5, 1.7, 0x7a6040, 0, 3.6);/* (the pool ahead) */
  // fairy lights: along the running boards, over the cab roof, and a swag from the chimney to the cab
  for (const sd of [-1, 1]) { fairy(G, H, B, new V3(sd * 1.3, 1.3, 3.2), new V3(sd * 1.3, 1.3, -3.2), 0.08, 0.8, 0.4); fairy(G, H, B, new V3(sd * 1.3, 3.27, CZ + 1.15), new V3(sd * 1.3, 3.27, CZ - 1.15), 0.1, 0.8, 0.4);
    fairy(G, H, B, new V3(sd * 0.22, 3.4, 2.85), new V3(sd * 1.0, 3.3, CZ + CL / 2 + 0.2), 0.3, 6, 0.36); }
  if (!LOW) halo(H, 0, 0.03, 0, 1.7, 0x5a4026, 0, 2.6);
  return finish(B, G, H, len, 'loco', S);
}

// ---- an open-sided wooden excursion coach, 9.2 m
function coachKit(paint, band, roofc, seed) {
  const B = kit(), G = lkit(), H = hkit(), len = 9.2, BLACK = 0x1c1c1e, WOOD = 0x7a4e2c, BR = 0xc9a24a; let sd0 = seed * 977 + 13; const rnd = () => ((sd0 = (sd0 * 16807) % 2147483647) / 2147483647);
  box(B, 2.2, 0.28, 8.8, 0, 0.95, 0, BLACK); box(B, 2.6, 0.14, 8.9, 0, 1.16, 0, 0x5a3e2a);
  for (const zz of [len / 2 - 0.12, -len / 2 + 0.12]) { box(B, 2.5, 0.36, 0.16, 0, 0.98, zz, 0x8a2a24); for (const sd of [-1, 1]) { cyl(B, 0.08, 0.3, sd * 0.86, 0.98, zz + Math.sign(zz) * 0.22, 'z', BLACK, 8); cyl(B, 0.16, 0.05, sd * 0.86, 0.98, zz + Math.sign(zz) * 0.38, 'z', 0x3a3a3e, 10); } }
  const BODY = 7.4, bz0 = -BODY / 2;
  for (const sd of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const zz = bz0 + (i + 0.5) * BODY / 8; box(B, 0.06, 0.82, BODY / 8 + 0.002, sd * 1.24, 1.64, zz, paint, { side: REG.PLANK }); }   // the wainscot
    box(B, 0.02, 0.24, 4.4, sd * 1.275, 1.78, 0, 0xffffff, { side: band });                                                                                     // lettering
    box(B, 0.1, 0.07, BODY + 0.06, sd * 1.24, 2.08, 0, WOOD); box(B, 0.1, 0.1, BODY + 0.06, sd * 1.24, 1.23, 0, WOOD);                                       // rail and sill
    for (let i = 0; i <= 5; i++) { const zz = bz0 + i * BODY / 5; box(B, 0.09, 1.3, 0.09, sd * 1.24, 2.7, zz, WOOD); }                                         // posts
    box(B, 0.1, 0.16, BODY + 0.1, sd * 1.24, 3.33, 0, paint, { side: REG.PLANK });                                                                               // the eave board
    for (const zz of [len / 2 - 0.45, -len / 2 + 0.45]) { for (let k = 0; k < 2; k++) box(B, 0.5, 0.05, 0.25, sd * 0.95, 0.62 + k * 0.28, zz, 0x2a2a2c); box(B, 0.04, 0.9, 0.04, sd * 1.22, 1.68, zz, BR); }   // steps and grab rail
  }
  // end bulkheads with a doorway, end platforms with a railing
  for (const zz of [BODY / 2, -BODY / 2]) { for (const sd of [-1, 1]) box(B, 0.75, 2.1, 0.07, sd * 0.86, 2.26, zz, paint, { end: REG.PLANK }); box(B, 2.5, 0.25, 0.07, 0, 3.2, zz, paint); }
  for (const zz of [len / 2 - 0.42, -len / 2 + 0.42]) { box(B, 2.4, 0.04, 0.04, 0, 2.15, zz + Math.sign(zz) * 0.3, BR); for (const sd of [-1, 1]) box(B, 0.04, 0.95, 0.04, sd * 1.18, 1.7, zz + Math.sign(zz) * 0.3, BR); }
  roof(B, 2.86, len - 0.3, 0.38, 3.82, 0, roofc);
  // benches facing the way it goes, and a few passengers
  const NB = 6, S = [];
  for (let i = 0; i < NB; i++) { const zz = bz0 + 0.65 + i * (BODY - 1.1) / (NB - 1);
    for (const sd of [-1, 1]) { box(B, 0.95, 0.07, 0.42, sd * 0.62, 1.62, zz, WOOD); box(B, 0.95, 0.42, 0.05, sd * 0.62, 1.88, zz - 0.22, WOOD); box(B, 0.05, 0.42, 0.4, sd * 1.08, 1.42, zz, 0x2a2a2c); }
    for (const sd of [-1, 1]) for (const q of [-1, 1]) if (rnd() < 0.24) seat(S, sd * 0.62 + q * 0.24, 1.655, zz + 0.02, 0, 'sit', { s: 0.92 + rnd() * 0.12 }); }
  if (seed === 2) { /* a small dog on a bench, looking out */ const x = 0.85, y = 1.68, z = bz0 + 0.65 + 2 * (BODY - 1.1) / (NB - 1); box(B, 0.18, 0.16, 0.32, x, y + 0.1, z, 0xd8c8b0); sph(B, 0.09, x + 0.05, y + 0.27, z + 0.17, 0xd8c8b0); box(B, 0.05, 0.08, 0.06, x + 0.11, y + 0.36, z + 0.17, 0xb8a890); }
  // lamps under the roof, warm
  for (const zz of [-2.2, 0, 2.2]) { cyl(B, 0.012, 0.35, 0, 3.75, zz, 'y', 0x1a1a1a, 4); cyl(B, 0.14, 0.06, 0, 3.58, zz, 'y', BR, 10); lput(G, SPHG, M4(0, 3.46, zz, 0.12, 0.13, 0.12), 0xffe2b0); halo(H, 0, 3.46, zz, 1.1, 0xffc888, 0); }
  // fairy lights along both eaves and across each end; and the swag over to the next car
  for (const sd of [-1, 1]) { fairy(G, H, B, new V3(sd * 1.43, 3.36, len / 2 - 0.2), new V3(sd * 1.43, 3.36, -len / 2 + 0.2), 0.14, 1.5, 0.42); }
  for (const zz of [len / 2 - 0.16, -len / 2 + 0.16]) fairy(G, H, B, new V3(-1.4, 3.3, zz), new V3(1.4, 3.3, zz), 0.18, 1.4, 0.4);
  for (const sd of [-0.9, 0.9]) fairy(G, H, B, new V3(sd, 3.55, len / 2 - 0.1), new V3(sd, 3.55, len / 2 + GAP + 0.1), 0.28, 9, 0.45);
  if (!LOW) halo(H, 0, 0.03, 0, 2.1, 0x6a4a28, 0, 2.8);/* the glow on the ground under it */
  if (seed === 3) seat(S, 0.55, 1.23, -len / 2 + 0.5, PI / 2, 'idle', { wave: 1 });/* someone out on the back platform, who waves to Miko */
  return finish(B, G, H, len, 'coach', S);
}

// ---- the caboose: red, a cupola, lit windows, lanterns at the back
function cabooseKit() {
  const B = kit(), G = lkit(), H = hkit(), len = 6.6, RED = 0x9a2c24, BLACK = 0x1c1c1e, BR = 0xc9a24a, WARM = 0xffd49a;
  box(B, 2.2, 0.28, 6.2, 0, 0.95, 0, BLACK); box(B, 2.6, 0.12, 6.3, 0, 1.16, 0, 0x4a3628);
  for (const zz of [len / 2 - 0.12, -len / 2 + 0.12]) { box(B, 2.5, 0.36, 0.16, 0, 0.98, zz, 0x1c1c1e); for (const sd of [-1, 1]) { cyl(B, 0.08, 0.3, sd * 0.86, 0.98, zz + Math.sign(zz) * 0.22, 'z', BLACK, 8); cyl(B, 0.16, 0.05, sd * 0.86, 0.98, zz + Math.sign(zz) * 0.38, 'z', 0x3a3a3e, 10); } }
  const BODY = 4.6;
  for (const sd of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const zz = -BODY / 2 + (i + 0.5) * BODY / 5; const win = i === 1 || i === 3;
      if (!win) box(B, 0.07, 1.95, BODY / 5 + 0.002, sd * 1.2, 2.2, zz, RED, { side: REG.PLANK });
      else { box(B, 0.07, 0.95, BODY / 5, sd * 1.2, 1.7, zz, RED, { side: REG.PLANK }); box(B, 0.07, 0.45, BODY / 5, sd * 1.2, 2.95, zz, RED, { side: REG.PLANK }); lbox(G, 0.03, 0.52, BODY / 5 - 0.16, sd * 1.19, 2.45, zz, WARM); box(B, 0.09, 0.05, BODY / 5, sd * 1.21, 2.18, zz, 0xf0e2c4); halo(H, sd * 1.32, 2.45, zz, 0.75, 0xffb870, 0); } }
    box(B, 0.02, 0.26, 2.0, sd * 1.24, 1.55, 0, 0xffffff, { side: REG.L_CAB });
    for (const zz of [len / 2 - 0.4, -len / 2 + 0.4]) { for (let k = 0; k < 2; k++) box(B, 0.5, 0.05, 0.25, sd * 0.95, 0.62 + k * 0.28, zz, 0x2a2a2c); box(B, 0.04, 1.0, 0.04, sd * 1.15, 1.72, zz, 0xf0e2c4); }
  }
  for (const zz of [BODY / 2, -BODY / 2]) { for (const sd of [-1, 1]) box(B, 0.8, 1.95, 0.07, sd * 0.8, 2.2, zz, RED, { end: REG.PLANK }); box(B, 0.8, 0.4, 0.07, 0, 2.98, zz, RED); lbox(G, 0.6, 1.4, 0.03, 0, 1.95, zz + Math.sign(zz) * 0.01, 0x5a3418); box(B, 0.5, 0.5, 0.02, 0, 2.25, zz + Math.sign(zz) * 0.03, 0x7a2620); lbox(G, 0.36, 0.32, 0.02, 0, 2.3, zz + Math.sign(zz) * 0.045, 0xffc070); }/* the doors, open: warm light inside */
  for (const zz of [len / 2 - 0.3, -len / 2 + 0.3]) { box(B, 2.3, 0.04, 0.04, 0, 2.15, zz + Math.sign(zz) * 0.15, 0xf0e2c4); }
  roof(B, 2.7, len - 0.2, 0.3, 3.3, 0, 0x3a2a26);
  // the cupola, its windows lit
  box(B, 1.7, 0.75, 1.5, 0, 3.55, 0, RED, { side: REG.PLANK, end: REG.PLANK }); roof(B, 1.95, 1.75, 0.18, 4.05, 0, 0x3a2a26);
  for (const sd of [-1, 1]) { lbox(G, 0.02, 0.36, 1.1, sd * 0.86, 3.62, 0, WARM); lbox(G, 1.2, 0.36, 0.02, 0, 3.62, sd * 0.76, WARM); }
  cyl(B, 0.08, 0.8, 0.6, 3.6, -1.6, 'y', 0x1a1a1a, 8); cyl(B, 0.13, 0.08, 0.6, 4.0, -1.6, 'y', 0x1a1a1a, 8);/* the stove pipe */
  // inside: a lamp, someone at the desk
  lput(G, SPHG, M4(0, 2.95, 0, 0.12, 0.12, 0.12), 0xffe2b0); const S = []; box(B, 0.4, 0.42, 0.4, -0.5, 1.44, 0.8, 0x4a3628); seat(S, -0.5, 1.66, 0.8, PI / 2);/* the guard on a stool by the desk */
  // lanterns: at each back corner, a brass lantern with a warm flame; red markers under them
  for (const sd of [-1, 1]) { const x = sd * 1.25, z = -len / 2 + 0.25;
    box(B, 0.04, 0.3, 0.04, x, 2.45, z, 0x1a1a1a); box(B, 0.24, 0.05, 0.24, x, 2.25, z, 0x1a1a1a); box(B, 0.2, 0.06, 0.2, x, 1.97, z, 0x1a1a1a); cyl(B, 0.06, 0.12, x, 2.32, z, 'y', BR, 8);
    lbox(G, 0.16, 0.22, 0.16, x, 2.11, z, 0xffc070); halo(H, x, 2.11, z, 0.9, 0xffb050, 0.08); halo(H, x, 2.11, z, 1.5, 0x8a5020, 0);
    lbox(G, 0.1, 0.1, 0.03, sd * 0.7, 1.45, -len / 2 - 0.01, 0xff3a24); halo(H, sd * 0.7, 1.45, -len / 2 - 0.1, 0.6, 0xff3020, 0); }
  for (const sd of [-1, 1]) fairy(G, H, B, new V3(sd * 1.37, 3.1, len / 2 - 0.15), new V3(sd * 1.37, 3.1, -len / 2 + 0.15), 0.13, 1.3, 0.42);
  for (const sd of [-1, 1]) fairy(G, H, B, new V3(sd * 0.9, 3.97, 0.78), new V3(sd * 0.9, 3.97, -0.78), 0.08, 0.8, 0.3);
  fairy(G, H, B, new V3(-1.35, 3.05, -len / 2 + 0.12), new V3(1.35, 3.05, -len / 2 + 0.12), 0.2, 1.35, 0.4);
  if (!LOW) halo(H, 0, 0.03, 0, 2.0, 0x6a4026, 0, 2.2);
  return finish(B, G, H, len, 'caboose', S);
}

// ---- running gear: a wheelset (unit radius, scaled in y,z per wheel), a bogie frame
function wheelGeo() {
  const K = kit(); const add = (g, m, c) => put(K, g, m, c);
  for (const sd of [-1, 1]) { const x = sd * 0.7535;
    add(CYLG(18), M4(x, 0, 0, 1, 0.12, 1, 0, 0, PI / 2), 0x2a2a2c);                    // tyre
    add(CYLG(18), M4(x - sd * 0.075, 0, 0, 1.07, 0.03, 1.07, 0, 0, PI / 2), 0x222224);  // flange (inside)
    add(CYLG(16), M4(x + sd * 0.062, 0, 0, 0.86, 0.01, 0.86, 0, 0, PI / 2), 0x8a2a22);  // the wheel's face, red
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10; add(BXG, M4(x + sd * 0.07, -Math.sin(a) * 0.45, Math.cos(a) * 0.45, 0.025, 0.09, 0.8, a, 0, 0), 0xb03a2e); }   // spokes
    add(CYLG(10), M4(x + sd * 0.08, 0, 0, 0.2, 0.04, 0.2, 0, 0, PI / 2), 0xc9a24a);  // hub
    add(CYLG(8), M4(x + sd * 0.09, 0.46, 0, 0.09, 0.05, 0.09, 0, 0, PI / 2), 0xd8d8dc); // crank boss
    add(BXG, M4(x + sd * 0.07, -0.55, 0, 0.03, 0.28, 0.5), 0x7a2a22); }               // balance weight
  add(CYLG(8), M4(0, 0, 0, 0.09, 1.5, 0.09, 0, 0, PI / 2), 0x2a2a2c);                    // axle
  return geoOf(K);
}
function bogieGeo() {
  const K = kit();
  for (const sd of [-1, 1]) { const x = sd * 0.98; box(K, 0.1, 0.22, 2.4, x, 0.5, 0, 0x202024); box(K, 0.12, 0.08, 1.2, x, 0.68, 0, 0x2a2a2e); for (const zz of [-0.9, 0.9]) box(K, 0.2, 0.26, 0.3, x, 0.42, zz, 0x2a2a2e); for (const zz of [-0.3, 0.3]) cyl(K, 0.07, 0.2, x, 0.72, zz, 'y', 0x6a6a70, 8); }
  box(K, 2.0, 0.16, 0.3, 0, 0.62, 0, 0x202024);
  return geoOf(K);
}
function rodGeo() { const K = kit(); for (const sd of [-1, 1]) { box(K, 0.05, 0.08, 3.1, sd * 0.9, 0, 0, 0xc8c8cc); for (const zz of [-1.5, 0, 1.5]) cyl(K, 0.06, 0.06, sd * 0.9, 0, zz, 'x', 0xd8d8dc, 8); } return geoOf(K); }
function geoOf(K) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(K.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(K.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(K.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K.c, 3)); g.computeBoundingSphere(); return g; }
function finish(B, G, H, len, kind, seats = []) {
  const body = geoOf(B);
  const glow = new THREE.BufferGeometry(); glow.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); glow.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); glow.computeBoundingSphere();
  const h = new THREE.BufferGeometry(), n = H.p.length / 3, idx = []; for (let i = 0; i < n; i += 4) idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  h.setAttribute('position', new THREE.Float32BufferAttribute(H.p, 3)); h.setAttribute('aCorner', new THREE.Float32BufferAttribute(H.k, 2)); h.setAttribute('aSize', new THREE.Float32BufferAttribute(H.s, 1)); h.setAttribute('aCol', new THREE.Float32BufferAttribute(H.c, 3)); h.setAttribute('aPh', new THREE.Float32BufferAttribute(H.h, 1)); h.setAttribute('aFlat', new THREE.Float32BufferAttribute(H.f, 1));
  h.setIndex(idx); h.boundingSphere = new THREE.Sphere(new V3(0, 2, 0), len / 2 + 12);
  return { body, glow, halo: h, len, kind, seats };
}

// ---------------------------------------------------------------- materials
let bodyM, glowM, haloM;
function mats() {
  bodyM = new THREE.MeshLambertMaterial({ map: atlas(), vertexColors: true, side: THREE.DoubleSide }); bodyM.userData.noSign = 1;/* (a whole car on one picture: core.js signNote) */
  /* lit a little by its own bulbs: a share of its paint comes back as light, so the cars read warm at night */
  bodyM.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.30, 0.24, 0.17);'); };
  bodyM.customProgramCacheKey = () => 'porttrainBody';
  glowM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  haloM = new THREE.ShaderMaterial({
    uniforms: { uT: uTime, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute vec2 aCorner;attribute float aSize,aPh,aFlat;attribute vec3 aCol;uniform float uT,uK;varying vec3 vCol;varying vec2 vC;varying float vF;
      void main(){float tw=aPh>0.0?(0.78+0.22*sin(uT*(1.1+aPh*1.9)+aPh*53.0)):1.0;vCol=aCol*tw*uK;vC=aCorner;vF=aFlat;vec4 mv;
        if(aFlat>0.0){mv=modelViewMatrix*vec4(position+vec3(aCorner.x*aSize,0.0,aCorner.y*aSize*aFlat),1.0);}else{mv=modelViewMatrix*vec4(position,1.0);mv.xy+=aCorner*aSize;}
        gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vCol;varying vec2 vC;varying float vF;void main(){float d=length(vC);if(d>1.0)discard;float a=vF>0.0?pow(1.0-d,1.5)*0.55:pow(1.0-d,2.4);gl_FragColor=vec4(vCol*a,1.0);}`
  });
}

// ---------------------------------------------------------------- the train
let T = null;
const KITS = {};
function build() {
  mats();
  KITS.loco = locoKit(); KITS.c1 = coachKit(0x7a2a30, REG.L_MAROON, 0x3a2a28, 1); KITS.c2 = coachKit(0x2f5d4a, REG.L_GREEN, 0x2e2a28, 2); KITS.c3 = coachKit(0xe6d4ae, REG.L_CREAM, 0x5a2a26, 3); KITS.cab = cabooseKit();
  const order = [KITS.loco, KITS.c1, KITS.c2, KITS.c3, KITS.cab];
  const cars = order.map(k => { const g = new THREE.Group(); g.add(new THREE.Mesh(k.body, bodyM)); g.add(new THREE.Mesh(k.glow, glowM)); const hm = new THREE.Mesh(k.halo, haloM); hm.renderOrder = 3; g.add(hm); g.visible = false; g.rotation.order = 'YXZ'; scene.add(g);
    const mv = { cx: 0, cz: 0, hx: 1.32, hz: k.len / 2 + 0.25, co: 1, si: 0, top: 0, bottom: 0, s: 0, on: false, rr: k.len / 2 + 1.6, npc: true, train: true }; MOVERS.push(mv);
    return { g, k, len: k.len, mv, bog: k.kind === 'loco' ? null : (k.kind === 'caboose' ? [1.7, -1.7] : [3.0, -3.0]), axles: k.kind === 'loco' ? [-1.5, 0, 1.5] : null, r: k.kind === 'loco' ? 0.56 : 0.42 }; });
  let off = 0; for (const c of cars) { c.off = off + c.len / 2; off += c.len + GAP; } const total = off - GAP;
  const nW = cars.reduce((a, c) => a + (c.axles ? c.axles.length : c.bog.length * 2), 0), nBg = cars.reduce((a, c) => a + (c.bog ? c.bog.length : 0), 0);
  const wheels = new THREE.InstancedMesh(wheelGeo(), bodyM, nW), bogies = new THREE.InstancedMesh(bogieGeo(), bodyM, nBg);
  for (const m of [wheels, bogies]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; scene.add(m); }
  const rods = new THREE.Mesh(rodGeo(), bodyM); cars[0].g.add(rods);
  /* the riders: one Body per seat, drawn only while their car is near (flat: no draw calls of their own, the town's one flat set) */
  let rs = 7; const KW = ['man', 'woman', 'casual', 'suit', 'dress'];
  for (const c of cars) c.ride = c.k.seats.map(st => { const r = seeded(++rs * 131 + 17); const b = new Body(r, { kit: st.driver ? 'man' : KW[Math.floor(r() * KW.length)], prop: null, scarf: r() < 0.4, s: st.s || 1 }); if (st.driver) b.cap = 2; return { st, b, ph: r() * 9, look: r() < 0.4, yo: 0 }; });
  T = { cars, total, wheels, bogies, rods, sHead: -10, face: 1, v: 0, mode: 'away', wait: 12, odo: 0, clk: 0, hornT: 0, crossI: 0, dogT: 0, pushing: false };
}

const _a = new V3(), _b = new V3(), _w = new V3(), _sc = new V3(), _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(0, 0, 0, 'YXZ'), UP = new V3(0, 1, 0);
function place() {
  const t = T; let wi = 0, bi = 0, any = false; const cp = camera.position;
  for (const c of t.cars) {
    const sc = t.sHead - t.face * c.off, half = c.len / 2;
    const on = sc - half > 0.5 && sc + half < R.L - 0.5;
    const bz = c.bog ? c.bog[0] : 1.5;
    at(sc + t.face * bz, _a); at(sc - t.face * bz, _b);
    c.g.position.addVectors(_a, _b).multiplyScalar(0.5);
    const yaw = Math.atan2(_a.x - _b.x, _a.z - _b.z); c.g.rotation.set(-Math.atan2(_a.y - _b.y, Math.hypot(_a.x - _b.x, _a.z - _b.z)), yaw, 0);
    c.near = on && c.g.position.distanceTo(cp) < SHOW_R; c.g.visible = c.near; if (c.near) any = true;
    const mv = c.mv; mv.on = on; mv.cx = c.g.position.x; mv.cz = c.g.position.z; mv.co = Math.cos(yaw); mv.si = Math.sin(yaw); mv.top = c.g.position.y + 4.1; mv.bottom = c.g.position.y - 0.4;
    c.sc = sc;
  }
  t.any = any; t.wheels.visible = t.bogies.visible = any;
  riders(RDT);
  if (!any) return;
  for (const c of t.cars) {
    if (c.axles) { c.g.updateMatrixWorld(); const th = t.odo * t.face / c.r;
      for (const z of c.axles) { _w.set(0, c.r, z).applyMatrix4(c.g.matrixWorld); _E.set(c.g.rotation.x + th, c.g.rotation.y, 0); _Q.setFromEuler(_E); _M.compose(_w, _Q, _sc.set(c.near ? 1 : 0, c.r, c.r)); t.wheels.setMatrixAt(wi++, _M); }
      t.rods.position.set(0, c.r + Math.cos(th) * 0.26, Math.sin(th) * 0.26); continue; }
    const th = t.odo / c.r;
    for (const bz of c.bog) { const sb = c.sc + t.face * bz, y = yawAt(sb); at(sb, _w); _Q.setFromAxisAngle(UP, y); _M.compose(_w, _Q, _sc.set(c.near ? 1 : 0, c.near ? 1 : 0, c.near ? 1 : 0)); t.bogies.setMatrixAt(bi++, _M);
      for (const az of [-0.9, 0.9]) { const sa = sb + az; at(sa, _w); _w.y += c.r; _E.set(th, yawAt(sa), 0); _Q.setFromEuler(_E); _M.compose(_w, _Q, _sc.set(c.near ? 1 : 0, c.r, c.r)); t.wheels.setMatrixAt(wi++, _M); } }
  }
  t.wheels.instanceMatrix.needsUpdate = t.bogies.instanceMatrix.needsUpdate = true;
}

/* seated on the benches facing the way the car goes; a few look round, or turn to Miko when she's close; the one on the back platform
   waves to her. Placed from the car each frame (its matrix), hidden with the car past RIDE_R */
let RDT = 0; const _rp = [0, 0, 0], RIDE_R = LOW ? 45 : 70;
function riders(dt) {
  const cp = camera.position, dp = dog.pos, tt = uTime.value;
  for (const c of T.cars) {
    const near = c.g.visible && c.mv.on && c.g.position.distanceTo(cp) < RIDE_R;
    if (!near) { if (c.rideOn) { for (const p of c.ride) p.b.hide(); c.rideOn = false; } continue; }
    c.rideOn = true; c.g.updateMatrixWorld(); const cy = c.g.rotation.y, cd = c.g.position.distanceTo(cp);
    for (const p of c.ride) { const b = p.b, st = p.st; if (!b.ready) continue; _w.set(st.x, st.y, st.z).applyMatrix4(c.g.matrixWorld);
      const dm = Math.hypot(dp.x - _w.x, dp.z - _w.z), toM = Math.atan2(dp.x - _w.x, dp.z - _w.z); let yaw = cy + st.ry;
      if (st.wave) { const w = dm < 40 ? toM - yaw : 0; p.yo += (Math.atan2(Math.sin(w), Math.cos(w)) - p.yo) * Math.min(1, dt * 3); b.play(dm < 30 ? 'wave' : 'idle', dt); b.show(_w.x, _w.y, _w.z, yaw + p.yo, cd); continue; }
      if (st.clip !== 'sit') { b.play(st.clip, dt); b.show(_w.x, _w.y, _w.z, yaw, cd); continue; }
      let want = 0; if (p.look) { const w = toM - yaw, a = Math.atan2(Math.sin(w), Math.cos(w)); want = dm < 22 ? Math.max(-0.9, Math.min(0.9, a)) : Math.sin(tt * 0.23 + p.ph) * (Math.sin(tt * 0.07 + p.ph * 3) > 0.3 ? 0.55 : 0.05); }/* (a look out at the water now and then; Miko close by: at her) */
      p.yo += (want - p.yo) * Math.min(1, dt * 2.5); yaw += p.yo;
      b.play('sit', dt); const q = seatAt(b, 'sit', _w.x, _w.y, _w.z, yaw, _rp); if (q) b.show(q[0], q[1], q[2], yaw, cd); } } }

// Miko never ends up inside a car: pushed out sideways (to the side she's on), not shoved along the track
function pushDog() {
  const p = dog.pos;
  for (const c of T.cars) { const mv = c.mv; if (!mv.on || Math.abs(mv.cx - p.x) > mv.rr + 1 || Math.abs(mv.cz - p.z) > mv.rr + 1) continue; if (p.y > mv.top || p.y < mv.bottom - 0.5) continue;
    const dx = p.x - mv.cx, dz = p.z - mv.cz, lx = dx * mv.co - dz * mv.si, lz = dx * mv.si + dz * mv.co, r = 0.16;
    if (Math.abs(lx) < mv.hx + r && Math.abs(lz) < mv.hz + r) { const nx = Math.sign(lx || 1) * (mv.hx + r + 0.02); p.x = mv.cx + nx * mv.co + lz * mv.si; p.z = mv.cz - nx * mv.si + lz * mv.co; } }
}

function nearestS(x, z) { let bs = 0, bd = 1e18; for (let s = 0; s <= R.L; s += 2) { const d = (R.X[s] - x) ** 2 + (R.Z[s] - z) ** 2; if (d < bd) { bd = d; bs = s; } } return [bs, Math.sqrt(bd)]; }
function start(dir) { const t = T; t.mode = 'run'; t.v = 0; if (dir > 0) { t.face = 1; t.sHead = 2; } else { t.face = -1; t.sHead = R.sStop - t.total; } t.crossI = 0; t.hornT = 0; }

export function updatePortTrain(dt) {
  if (!R) { if (!TRAINLINES.length || updatePortTrain.failed) return; R = buildRoute(); if (!R || R.L < 400) { R = null; updatePortTrain.failed = true; return; } build(); PT.R = R; PT.T = T; console.info('[port train] route', R.L, 'm,', R.cross.length, 'crossings'); }
  const t = T; RDT = Math.max(0, dt); if (dt <= 0) { place(); return; }
  const cp = camera.position;
  // how near anyone is: the nearest car, or the head when none is placed
  let dmin = 1e9; for (const c of t.cars) { const d = c.g.position.distanceTo(cp); if (c.mv.on && d < dmin) dmin = d; }
  if (t.mode === 'away') { t.wait -= dt; for (const c of t.cars) { c.g.visible = false; c.mv.on = false; } t.wheels.visible = t.bogies.visible = false; riders(dt); PT_SND.v = 0; if (t.wait <= 0) start(1); return; }
  if (t.mode === 'hold') { place(); return; }
  if (t.mode === 'dwell') {
    t.wait -= dt; t.v = 0;
    if (t.wait <= 0) { const seen = dmin < 300; if (!seen || t.wait < -80) { if (!seen) { t.face = -1; t.sHead = R.sStop - t.total; t.pushing = false; } else t.pushing = true; t.mode = 'run'; t.v = 0; t.back = true; if (dmin < 220) sfx('trainhorn', t.cars[0].g.position.x, t.cars[0].g.position.z); } }
    place(); return;
  }
  // running: south (+s) on the way in, north (-s) on the way back
  const dir = t.back ? -1 : 1;
  let vt = dmin < NEAR_R ? V_NEAR : Math.min(V_FAR, V_NEAR + (dmin - NEAR_R) * 0.08);/* (eased up with distance: never a sudden dash in view) */
  const front = dir > 0 ? (t.face > 0 ? t.sHead : t.sHead + t.total) : (t.face > 0 ? t.sHead - t.total : t.sHead);/* (the end of the train going first) */
  if (dir > 0) { const left = R.sStop - front; vt = Math.min(vt, Math.sqrt(Math.max(0, 2 * 0.3 * left)) + 0.15); if (left <= 0.05) { t.mode = 'dwell'; t.wait = 35 + Math.random() * 25; t.v = 0; t.back = false; place(); return; } }
  // Miko on the rails ahead: it slows to a walk and sounds the horn
  { const [ds, dd] = nearestS(dog.pos.x, dog.pos.z); const ahead = (ds - front) * dir; if (dd < 2.4 && ahead > 0 && ahead < 26) { vt = Math.min(vt, 0.7); if (t.dogT <= 0 && dmin < 200) { sfx('trainhorn', dog.pos.x, dog.pos.z); t.dogT = 25; } } t.dogT -= dt; }
  const acc = dmin < NEAR_R ? 0.45 : 4;
  t.v += Math.max(-acc * dt * 1.5, Math.min(acc * dt, vt - t.v));
  const ds = t.v * dir * dt; t.sHead += ds; t.odo += ds;
  if (dir < 0) { const tail = t.face > 0 ? t.sHead : t.sHead + t.total; if (tail < -2) { t.mode = 'away'; t.wait = 20 + Math.random() * 40; t.back = false; t.pushing = false; for (const c of t.cars) { c.g.visible = false; c.mv.on = false; } riders(dt); PT_SND.v = 0; return; } }
  place(); pushDog();
  // sound: the rumble by the nearest car (soft: a little train), clacks at the rail joints, the horn before a level crossing
  if (dmin < 160) { let np = null; for (const c of t.cars) if (c.mv.on && c.g.position.distanceTo(cp) <= dmin + 0.01) np = c.g.position;
    const sp = Math.min(1, t.v / V_NEAR); PT_SND.v = Math.max(0, 1 - dmin / 160) ** 2 * 0.55 * (0.25 + 0.75 * sp);
    if (np) { const fw = _a; camera.getWorldDirection(fw); const dx = np.x - cp.x, dz = np.z - cp.z; PT_SND.pan = Math.max(-1, Math.min(1, (dx * -fw.z + dz * fw.x) / (Math.hypot(dx, dz) + 0.1))) * 0.8;
      t.clk += Math.abs(ds); if (t.clk > 7.2) { t.clk = 0; if (dmin < 110) sfx('clack', np.x, np.z); } } }
  else PT_SND.v = 0;
  t.hornT -= dt;
  for (const cs of R.cross) { const ah = (cs - front) * dir; if (ah > 18 && ah < 30 && t.hornT <= 0 && dmin < 240) { const p = t.cars[0].g.position; sfx('trainhorn', p.x, p.z); sigEmit('train', { x: p.x, z: p.z, phase: 'horn', loud: 1, range: 800, kind: 'port', src: 'port train' }); t.hornT = 40; break; } }
}

// ---- debug: window.__portTrain.pass() sends it past the camera now; .at(s, face) parks it there; .info()
try {
  window.__portTrain = {
    pass(back = false) { if (!R) return 'no route yet'; const [s] = nearestS(camera.position.x, camera.position.z); const t = T; t.mode = 'run'; t.back = !!back; t.v = V_NEAR; if (!back) { t.face = 1; t.sHead = Math.max(t.total + 2, s - 110); } else { t.face = -1; t.sHead = Math.min(R.L - t.total - 2, s + 110); } return { s, sHead: Math.round(t.sHead) }; },
    at(s, face = 1) { if (!R) return 'no route yet'; const t = T; t.mode = 'hold'; t.face = face; t.sHead = s; t.v = 0; place(); return t.cars.map(c => c.g.position.toArray().map(Math.round)); },
    run() { if (T) { T.mode = 'run'; T.back = false; } },
    info() { if (!R) return null; const t = T; return { mode: t.mode, sHead: Math.round(t.sHead), face: t.face, v: +t.v.toFixed(2), L: R.L, back: !!t.back, head: t.cars[0].g.position.toArray().map(Math.round), visible: t.any }; },
    route: () => R
  };
} catch (e) { }
