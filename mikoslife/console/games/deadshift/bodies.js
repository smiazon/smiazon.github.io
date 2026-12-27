// DEAD SHIFT — the dead: plasticine puppets on wire. Thumb marks, button and bead eyes, stitched cloth, wire showing where they tore.
// A puppet is a skeleton of empty groups (zombies.js poses those) and ONE skinned mesh hung on it, so a crowd costs a draw a head.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ps2 } from './ps2.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
const CLAY = 0, CLOTH = 1, SHINY = 2, GLOW = 3;
const n3 = (x, y, z) => Math.sin(x * 1.7 + y * 2.3) * Math.cos(y * 1.9 - z * 2.1) + Math.sin(z * 2.7 + x * 1.3) * 0.6; // smooth lumps, the same everywhere so seams stay shut
const _c = new THREE.Color(), _d = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

/** one piece of a puppet, pressed together out of smaller pieces */
class Lump {
  constructor() { this.g = []; this.k = CLAY; }
  as(k) { this.k = k; return this; }
  add(geo, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], c = 0xffffff, c2 = null, k = this.k, lump = k === CLAY ? 0.009 : k === CLOTH ? 0.006 : 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); g.applyMatrix4(_m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s.set(...s))); const P = g.attributes.position, N = g.attributes.normal, n = P.count, col = new Float32Array(n * 3), kind = new Float32Array(n).fill(k);
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, h = Math.max(1e-5, g.boundingBox.max.y - y0); _d.set(c2 ?? c);
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); _c.set(c); if (c2 !== null) _c.lerp(_d, 1 - (y - y0) / h); col.set([_c.r, _c.g, _c.b], i * 3); if (lump) { const a = n3(x * 17, y * 17, z * 17) * lump * 0.6; P.setXYZ(i, x + N.getX(i) * a, y + N.getY(i) * a, z + N.getZ(i) * a); } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1)); this.g.push(g); return this;
  }
  /** a tapered roll of clay hanging from y to y - h, its ends rounded off */
  tube(c, y, h, rt, rb, { x = 0, z = 0, sx = 1, sz = 1, seg = 9, r = [0, 0, 0], c2 = null, k } = {}) { const pts = [[0.001, h / 2], [rt * 0.72, h / 2 - rt * 0.06], [rt, h / 2 - Math.min(h * 0.2, rt * 0.4)], [(rt + rb) / 2, 0], [rb, -h / 2 + Math.min(h * 0.2, rb * 0.4)], [rb * 0.72, -h / 2 + rb * 0.06], [0.001, -h / 2]].reverse().map((q) => new THREE.Vector2(...q)); return this.add(new THREE.LatheGeometry(pts, seg), { p: [x, y - h / 2, z], r, s: [sx, 1, sz], c, c2, k }); }
  ball(c, x, y, z, r, sx = 1, sy = 1, sz = 1, seg = 10, k) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.65)), { p: [x, y, z], s: [sx, sy, sz], c, k }); }
  b(c, x, y, z, sx, sy, sz, r, k) { return this.add(new THREE.BoxGeometry(sx, sy, sz), { p: [x, y, z], r, c, k, lump: 0 }); }
  /** bent wire through some points: two strands twisted round each other */
  wire(pts, c = 0xb8b4a8, rad = 0.011) { const v = pts.map((q) => new THREE.Vector3(...q)), cv = new THREE.CatmullRomCurve3(v), n = pts.length * 3; for (const o of [0, Math.PI]) { const w = []; for (let i = 0; i <= n; i++) { const f = i / n, a = f * pts.length * 4 + o, q = cv.getPoint(f); w.push(q.add(new THREE.Vector3(Math.cos(a) * rad, 0, Math.sin(a) * rad))); } this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(w), n, rad * 0.8, 4), { c, k: SHINY }); } return this; }
  /** a row of stitches from a to b, lying on the cloth */
  stitch(a, b, n, c = 0xe8dcc0, len = 0.03, tilt = 0.5) { for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; this.b(c, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, len, 0.009, 0.009, [0, 0, (i % 2 ? 1 : -1) * tilt], SHINY); } return this; }
  /** a sewn-on button: a disc, its rim and four holes */
  button(c, x, y, z, r, turn = 0) { this.add(new THREE.CylinderGeometry(r, r, r * 0.36, 14), { p: [x, y, z], r: [Math.PI / 2, 0, 0], c, k: SHINY }); this.add(new THREE.TorusGeometry(r * 0.86, r * 0.16, 5, 14), { p: [x, y, z + r * 0.18], c: shade(c, 1.25), k: SHINY }); for (let i = 0; i < 2; i++) this.b(0xe8dcc0, x, y, z + r * 0.22, r * 0.95, r * 0.13, r * 0.12, [0, 0, turn + (i ? 0.785 : -0.785)], SHINY); return this; }
  geo() { return mergeGeometries(this.g, false); }
}

// clay in four colours: pale enough to be seen against any wall
const SKINS = [[0xaebf96, 0x7b9070], [0xd8c8a6, 0xa58d6c], [0xa9b3ba, 0x74808c], [0xc9b0a4, 0x957268]];
const BLOOD = 0xb01a10, DARK = 0x17110f, WIRE = 0xb8b4a8, THREAD = 0xeee2c6;

function headGeo(skin, o) {
  const [s, s2] = skin, h = new Lump(), t = o.face ?? Math.floor(Math.random() * 3);
  h.ball(s, 0, 0.025, -0.005, 0.155, 0.96, 1.08, 1.0, 14);                                  // one ball of clay
  h.ball(s, 0, -0.085, 0.045, 0.105, 1.0, 0.72, 0.95, 10);                                  // jaw, pushed on
  h.ball(s2, 0, 0.088, 0.112, 0.05, 2.1, 0.5, 0.7, 8);                                      // brow
  for (const k of [-1, 1]) { h.ball(DARK, k * 0.06, 0.028, 0.118, 0.046, 1, 1.05, 0.6, 9); h.ball(s, k * 0.156, 0.01, 0.0, 0.042, 0.5, 1.05, 0.8, 7); }
  h.ball(s2, 0.004, -0.018, 0.158, 0.03, 0.9, 1.1, 0.9, 7);                                 // nose, pinched
  if (t === 0) { h.b(DARK, 0, -0.082, 0.136, 0.125, 0.02, 0.03, [0, 0, 0.05]); h.stitch([-0.058, -0.084, 0.152], [0.058, -0.08, 0.152], 6, THREAD, 0.042, 1.35); } // sewn shut
  else if (t === 1) { h.ball(0x2a0a0a, 0.006, -0.088, 0.118, 0.05, 1.15, 0.85, 0.6, 9); for (let i = 0; i < 4; i++) h.b(0xe8dcc0, -0.036 + i * 0.024, -0.062 - (i % 2) * 0.004, 0.145, 0.017, 0.022, 0.012, [0, 0, (i - 1.5) * 0.1], SHINY); } // a howl
  else { h.b(DARK, 0.01, -0.082, 0.134, 0.13, 0.034, 0.03, [0, 0, -0.16]); for (let i = 0; i < 5; i++) h.b(0xe8dcc0, -0.04 + i * 0.024, -0.075 - i * 0.004, 0.147, 0.016, 0.02, 0.012, [0, 0, -0.16], SHINY); } // a grin on one side
  if (o.wound) { h.ball(BLOOD, -0.1, 0.12, 0.062, 0.05, 1.1, 0.8, 0.7, 8); h.wire([[-0.07, 0.12, 0.09], [-0.12, 0.2, 0.08], [-0.17, 0.17, 0.05]], WIRE, 0.008); }
  o.hat?.(h);
  h.tube(s2, -0.1, 0.12, 0.05, 0.062, { z: -0.01, k: CLAY });
  return h.geo();
}
const HAIR = {
  short: (c) => (h) => { h.ball(c, 0, 0.07, -0.03, 0.158, 0.99, 0.95, 1.0, 12, CLOTH); for (let i = 0; i < 6; i++) h.ball(c, Math.sin(i * 1.9) * 0.1, 0.15 + (i % 2) * 0.02, -0.02 + Math.cos(i * 2.3) * 0.08, 0.05, 1, 0.9, 1, 7, CLOTH); },
  bald: (c) => (h) => { for (const k of [-1, 1]) h.ball(c, k * 0.135, 0.02, -0.055, 0.055, 0.6, 1, 1.2, 7, CLOTH); h.wire([[0.02, 0.17, 0], [0.05, 0.25, 0.02], [0.0, 0.27, 0.04]], WIRE, 0.006); },
  long: (c) => (h) => { h.ball(c, 0, 0.07, -0.032, 0.163, 1.02, 0.98, 1.02, 12, CLOTH); for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.63; h.tube(c, 0.06, 0.32 + (i % 3) * 0.05, 0.036, 0.018, { x: Math.sin(a + Math.PI) * -0.13, z: -Math.cos(a) * 0.1 - 0.035, seg: 6, k: CLOTH }); } },
  cap: (c) => (h) => { h.tube(c, 0.235, 0.1, 0.13, 0.155, { z: -0.01, seg: 14, k: CLOTH }); h.tube(shade(c, 0.5), 0.145, 0.03, 0.162, 0.162, { z: -0.01, seg: 14, k: CLOTH }); h.ball(shade(c, 0.4), 0, 0.125, 0.12, 0.09, 1.1, 0.16, 0.8, 10, SHINY); h.button(0xc8962c, 0, 0.18, 0.142, 0.026); },
  hat: (c) => (h) => { h.tube(c, 0.3, 0.17, 0.115, 0.145, { z: -0.01, seg: 14, k: CLOTH }); h.tube(c, 0.148, 0.022, 0.24, 0.24, { z: -0.01, seg: 18, k: CLOTH }); h.tube(0x8a1c1c, 0.175, 0.032, 0.15, 0.152, { z: -0.01, seg: 14, k: CLOTH }); },
};
function torsoGeo(skin, C, o) { // origin at the waist, up to 0.6
  const t = new Lump(), c = C.top, d = shade(c, 0.62); t.as(CLOTH);
  t.tube(c, 0.34, 0.4, 0.2, 0.17, { sx: 1.1, sz: 0.8, seg: 12, c2: d }); t.tube(c, 0.6, 0.36, 0.19, 0.205, { sx: 1.12, sz: 0.78, seg: 12 });
  for (const k of [-1, 1]) t.ball(c, k * 0.225, 0.53, 0, 0.085, 1.05, 0.95, 1, 9);
  t.tube(skin[1], 0.67, 0.13, 0.05, 0.08, { k: CLAY });
  if (o.shirt) { t.b(o.shirt, 0, 0.43, 0.148, 0.12, 0.27, 0.03, [-0.06, 0, 0], CLOTH); if (o.tie) { t.ball(o.tie, 0, 0.555, 0.165, 0.024, 1.1, 1, 0.8, 6, CLOTH); t.b(o.tie, 0.004, 0.42, 0.166, 0.044, 0.22, 0.016, [-0.05, 0, 0.09], CLOTH); } for (const k of [-1, 1]) t.b(shade(c, 1.3), k * 0.08, 0.45, 0.152, 0.046, 0.25, 0.03, [0, 0, k * 0.24], CLOTH); }
  if (o.buttons) for (let i = 0; i < 3; i++) t.button(o.brass || 0xd09a30, 0.0, 0.49 - i * 0.12, 0.162, 0.024, i);
  if (o.braces) for (const k of [-1, 1]) { t.b(o.braces, k * 0.09, 0.4, 0.155, 0.042, 0.36, 0.02, [-0.06, 0, k * 0.05], CLOTH); t.button(0xd8ccb0, k * 0.095, 0.24, 0.165, 0.02); }
  if (o.pocket) { t.b(shade(c, 0.82), 0.095, 0.4, 0.156, 0.1, 0.1, 0.014, undefined, CLOTH); t.stitch([0.05, 0.352, 0.168], [0.14, 0.352, 0.168], 4, THREAD, 0.018, 0); }
  if (!o.ribs) { t.stitch([-0.13, 0.2, 0.152], [-0.03, 0.32, 0.162], 6); if (o.patch) { t.b(o.patch, -0.09, 0.2, 0.15, 0.12, 0.12, 0.016, [0, 0, 0.15], CLOTH); t.stitch([-0.15, 0.255, 0.162], [-0.035, 0.27, 0.162], 4, THREAD, 0.022, 1.4); t.stitch([-0.145, 0.14, 0.158], [-0.03, 0.155, 0.158], 4, THREAD, 0.022, 1.4); } }
  else { t.ball(0x3a0c0c, -0.085, 0.28, 0.095, 0.1, 0.9, 1.15, 0.7, 10, CLAY); for (let i = 0; i < 4; i++) t.wire([[-0.17, 0.36 - i * 0.05, 0.11], [-0.09, 0.365 - i * 0.05, 0.185], [0.0, 0.35 - i * 0.05, 0.15]], WIRE, 0.009); } // torn open: the wire that holds him up
  o.back?.(t); return t.geo();
}
const armGeo = (skin, c, o = {}) => { const a = new Lump(); a.tube(c, 0.05, 0.4, 0.072, 0.05, { c2: shade(c, 0.72), k: c === skin[0] ? CLAY : CLOTH }); if (o.band) a.tube(o.band, -0.1, 0.05, 0.075, 0.073, { k: CLOTH }); return a.geo(); };
function foreGeo(skin, c, sleeve, torn, glove) {
  const a = new Lump(), [s, s2] = glove ? [glove, shade(glove, 0.7)] : skin;
  if (torn) { a.tube(skin[0], 0.03, 0.12, 0.05, 0.036, {}); a.ball(BLOOD, 0, -0.085, 0, 0.034, 1, 0.5, 1, 7); a.wire([[0, -0.05, 0], [0.014, -0.15, 0.008], [-0.008, -0.24, 0], [0, -0.33, 0]]); } else a.tube(s, 0.03, 0.34, 0.05, 0.036, { c2: s2 });
  if (sleeve > 0) a.tube(c, 0.04, sleeve + 0.05, 0.06, 0.072, { c2: shade(c, 0.6), k: CLOTH });
  a.ball(s, 0, -0.335, 0.004, 0.056, 1, 1.05, 0.62, 9); for (let i = 0; i < 3; i++) a.tube(s2, -0.36, 0.11 - (i === 1 ? 0 : 0.014), 0.021, 0.016, { x: -0.034 + i * 0.034, z: 0.012, r: [-0.3, 0, (i - 1) * 0.16], seg: 6 }); a.tube(s2, -0.31, 0.08, 0.02, 0.016, { x: 0.06, z: 0.018, r: [-0.2, 0, 0.75], seg: 6 }); // three fingers and a thumb, like any good puppet
  return a.geo();
}
const thighGeo = (c) => new Lump().as(CLOTH).tube(c, 0.06, 0.52, 0.1, 0.07, { c2: shade(c, 0.72), seg: 9 }).geo();
function shinGeo(c, shoe, bare, skin, torn) {
  const a = new Lump(); if (torn) { a.tube(c, 0.03, 0.16, 0.072, 0.08, { k: CLOTH }); a.wire([[0, -0.1, 0], [0.012, -0.22, 0], [-0.006, -0.32, 0.004], [0, -0.42, 0]]); } else { a.tube(bare ? skin[0] : c, 0.03, 0.45, 0.066, bare ? 0.042 : 0.074, { c2: bare ? skin[1] : shade(c, 0.6), k: bare ? CLAY : CLOTH }); if (bare) a.tube(c, 0.04, 0.12, 0.078, 0.086, { k: CLOTH }); }
  a.ball(shoe, 0, -0.45, 0.055, 0.078, 0.85, 0.62, 1.75, 10); a.ball(shoe, 0, -0.415, 0.0, 0.066, 0.9, 0.9, 1, 8); a.b(shade(shoe, 0.45), 0, -0.49, 0.055, 0.125, 0.018, 0.26, undefined, SHINY); return a.geo(); // big clay boots keep him standing
}
function pelvisGeo(c, o = {}) {
  const p = new Lump().as(CLOTH); p.tube(c, 0.13, 0.27, 0.175, 0.16, { sx: 1.08, sz: 0.84, seg: 12 }); p.tube(0x3a2416, 0.1, 0.045, 0.186, 0.186, { sx: 1.08, sz: 0.84, seg: 12, k: SHINY }); p.button(0xc8962c, 0, 0.077, 0.152, 0.03);
  if (o.skirt) p.tube(o.skirt, 0.07, o.skirtLen || 0.52, 0.18, 0.3, { sx: 1.04, sz: 0.95, seg: 14, c2: shade(o.skirt, 0.55) });
  if (o.coat) { p.tube(o.coat, 0.1, 0.54, 0.195, 0.27, { sx: 1.06, sz: 0.88, seg: 14, c2: shade(o.coat, 0.62) }); p.stitch([0.01, 0.02, 0.19], [0.02, -0.36, 0.232], 7, THREAD, 0.03, 0.1); }
  return p.geo();
}

// who came to the show
const OUTFITS = {
  patron: () => { const top = pick([0x6a5238, 0x3f5a68, 0x5a5a48, 0x7a4a34]), leg = shade(top, 0.75); return { top, leg, shoe: 0x2a1a14, sleeve: 0.24, torso: { shirt: 0xe0d4b4, tie: pick([0xa8242a, 0x3a5a8a, 0xb88a24]), ribs: Math.random() < 0.35 }, hat: pick([HAIR.hat(shade(top, 0.8)), HAIR.short(0x4a2c18), HAIR.bald(0x6a5a48)]) }; },
  usher: () => ({ top: 0xb0242c, leg: 0x2e2c3c, shoe: 0x1c1614, sleeve: 0.24, torso: { buttons: 1 }, arm: { band: 0xd8a43c }, hat: HAIR.cap(0xb0242c) }),
  lady: () => { const top = pick([0x6a8a72, 0xb06a78, 0x5a72a8, 0xc8a24a]); return { top, leg: 0x7a6a5c, shoe: 0x4a2018, sleeve: 0.06, bare: 1, pelvis: { skirt: top }, torso: { patch: shade(top, 1.4), ribs: Math.random() < 0.25 }, hat: HAIR.long(pick([0x4a2a18, 0x9a6428, 0x2a2224])) }; },
  lab: () => ({ top: 0xd8d4c0, leg: 0x4c5450, shoe: 0x2a221c, sleeve: 0.26, pelvis: { coat: 0xd8d4c0 }, torso: { shirt: 0x7a9a7e, tie: 0x34383a, pocket: 1 }, hat: pick([HAIR.bald(0x8a8074), HAIR.short(0x4a3828)]) }),
  worker: () => ({ top: 0xb8a47a, leg: 0x3e5c7c, shoe: 0x3a2618, sleeve: 0.1, torso: { braces: 0x3e5c7c, patch: 0xa04a30, ribs: Math.random() < 0.3 }, hat: pick([HAIR.short(0x34241c), HAIR.cap(0x3e5c7c)]) }),
};

// the newer places dress their own dead
const PASTEL = [0x9cc0d0, 0xe0a898, 0xd8c478, 0x9cb88a], stripes = (c) => (t) => { for (let i = 0; i < 4; i++) t.tube(c, 0.52 - i * 0.12, 0.034, 0.205, 0.206, { sx: 1.13, sz: 0.82, seg: 12, k: CLOTH }); };
const wrap = (c) => (h) => { h.ball(c, 0, 0.12, -0.035, 0.175, 1.02, 0.86, 1.04, 12, CLOTH); h.ball(shade(c, 0.88), 0.03, 0.26, -0.05, 0.1, 1.2, 0.85, 1.15, 9, CLOTH); }, curlers = (c) => (h) => { h.ball(0x7a4a2c, 0, 0.065, -0.03, 0.16, 1, 1, 1, 12, CLOTH); for (let i = 0; i < 9; i++) { const a = -0.95 + (i % 3) * 0.95, z = 0.07 - Math.floor(i / 3) * 0.09; h.add(new THREE.CylinderGeometry(0.036, 0.036, 0.09, 8), { p: [Math.sin(a) * 0.15, 0.065 + Math.cos(a) * 0.145, z], r: [0, 0, Math.PI / 2 - a], c, k: SHINY }); } };
const mask = (h) => { h.ball(0x6a7850, 0, 0.02, 0.012, 0.164, 0.98, 1.08, 1.0, 12, CLOTH); for (const k of [-1, 1]) h.add(new THREE.CylinderGeometry(0.058, 0.062, 0.04, 14), { p: [k * 0.066, 0.03, 0.158], r: [Math.PI / 2, 0, k * -0.15], c: 0x23261c, k: SHINY }); h.add(new THREE.CylinderGeometry(0.052, 0.06, 0.13, 12), { p: [0, -0.115, 0.19], r: [Math.PI / 2 + 0.4, 0, 0], c: 0x8a8a78, k: SHINY }); h.add(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 12), { p: [0, -0.142, 0.245], r: [Math.PI / 2 + 0.4, 0, 0], c: 0xb8982c, k: SHINY }); };
const hood = (c) => (h) => { mask(h); h.ball(c, 0, 0.05, -0.055, 0.185, 1.05, 1.1, 0.96, 12, CLOTH); h.tube(c, -0.03, 0.17, 0.17, 0.215, { z: -0.03, seg: 12, k: CLOTH }); }, swimcap = (c) => (h) => { h.ball(c, 0, 0.06, -0.018, 0.162, 0.97, 1.02, 1.0, 12, SHINY); };
const sack = (h) => { h.ball(0xd8b878, 0, 0.03, 0, 0.19, 1, 1.16, 0.98, 12, CLOTH); h.tube(0xc0a068, -0.13, 0.09, 0.115, 0.18, { k: CLOTH }); h.tube(0x8a5a24, -0.115, 0.03, 0.13, 0.13, { k: SHINY }); for (const x of [-0.12, 0.12]) h.ball(0xc8a86c, x, 0.235, 0, 0.05, 0.9, 1.3, 0.7, 7, CLOTH); h.stitch([-0.07, -0.085, 0.178], [0.075, -0.075, 0.178], 7, 0x3a2010, 0.045, 1.3); h.stitch([0.02, 0.24, 0.05], [0.06, 0.12, 0.172], 5, 0x3a2010, 0.034, 0.2); };
const beanie = (c) => (h) => { h.ball(c, 0, 0.085, -0.02, 0.164, 1, 0.95, 1.0, 12, CLOTH); h.tube(shade(c, 1.35), 0.12, 0.055, 0.168, 0.17, { z: -0.014, seg: 14, k: CLOTH }); h.ball(shade(c, 1.5), 0, 0.26, -0.02, 0.05, 1, 1, 1, 7, CLOTH); }, helmet = (c) => (h) => { h.ball(c, 0, 0.1, -0.012, 0.18, 1, 0.82, 1.08, 14, SHINY); h.tube(c, 0.1, 0.022, 0.215, 0.22, { z: 0.012, seg: 18, k: SHINY }); };
Object.assign(OUTFITS, {
  pyjama: () => { const c = pick(PASTEL); return { top: c, leg: shade(c, 0.92), shoe: 0xb08a68, sleeve: 0.24, torso: { buttons: 1, brass: 0xf0e6d0, back: stripes(shade(c, 0.55)) }, hat: pick([HAIR.short(0x5a3420), HAIR.bald(0x8a7868), HAIR.long(0x7a4a24)]) }; },
  robe: () => { const c = pick([0xb8463c, 0x3a8480, 0xe0c48c]); return { top: c, leg: 0xb8ac98, shoe: 0xe0a0a8, sleeve: 0.28, bare: 1, pelvis: { coat: c }, torso: { shirt: 0xe0d0b0, patch: shade(c, 1.35) }, hat: pick([curlers(0xf08a98), HAIR.bald(0x9a8c7c), wrap(0xf0e8d4)]) }; },
  towel: () => ({ top: 0xd8c4a0, leg: 0xf0e8d4, shoe: 0xc8b098, sleeve: 0, bare: 1, skinTop: 1, pelvis: { skirt: 0xf0e8d4, skirtLen: 0.6 }, torso: { ribs: 1 }, hat: wrap(0xf0e8d4) }),
  gloves: () => ({ top: pick([0x8a9c54, 0xb07a58]), leg: 0x46546c, shoe: 0x34241c, sleeve: 0.5, glove: 0xffc820, torso: { back: (t) => { t.b(0xf0e6cc, 0, 0.27, 0.164, 0.32, 0.44, 0.022, [-0.03, 0, 0], CLOTH); t.b(0xf0e6cc, 0, 0.53, 0.155, 0.035, 0.14, 0.02, undefined, CLOTH); t.stitch([-0.1, 0.2, 0.18], [0.1, 0.2, 0.18], 5); } }, hat: pick([HAIR.long(0x4a2c1c), HAIR.short(0x8a5428)]) }),
  liquidator: () => ({ top: 0x8a9464, leg: 0x6a7454, shoe: 0x23231c, sleeve: 0.3, pelvis: { coat: 0x8a9464 }, torso: { braces: 0x3e4634, back: (t) => { t.b(0x5a5e48, 0.15, 0.17, 0.155, 0.14, 0.15, 0.08, undefined, CLOTH); } }, hat: hood(0x8a9464) }),
  apron: () => ({ top: 0xe0dcc8, leg: 0xc8c4b0, shoe: 0x34342c, sleeve: 0.3, pelvis: { coat: 0xe0dcc8 }, torso: { back: (t) => { t.b(0x4e6068, 0, 0.27, 0.168, 0.38, 0.54, 0.04, [-0.03, 0, 0], CLOTH); for (const k of [-1, 1]) t.b(0x3a464c, k * 0.14, 0.58, 0.06, 0.055, 0.08, 0.24, undefined, CLOTH); t.button(0xc8962c, -0.13, 0.5, 0.196, 0.026); t.button(0xc8962c, 0.13, 0.5, 0.196, 0.026); } }, hat: (h) => { mask(h); h.tube(0xf0ecd8, 0.25, 0.12, 0.15, 0.165, { z: -0.015, seg: 14, k: CLOTH }); } }),
  bather: () => ({ top: pick([0x2f6a9a, 0xb03440]), leg: 0xc8bca4, shoe: 0xb8ac98, sleeve: 0, bare: 1, torso: { ribs: Math.random() < 0.6, back: stripes(0xf0e6cc) }, hat: swimcap(pick([0xf0e6cc, 0xd8443c, 0x3a9cc0])) }),
  ticket: () => ({ top: 0xa83434, leg: 0x34363e, shoe: 0x1c1816, sleeve: 0.24, torso: { buttons: 1 }, arm: { band: 0xe8b43c }, hat: HAIR.cap(0xa83434) }),
  parka: () => { const c = pick([0xb08a3c, 0x46688a, 0x9a4a3c]); return { top: c, leg: 0x3e4048, shoe: 0x241e1a, sleeve: 0.3, pelvis: { coat: c }, torso: { patch: shade(c, 0.7), back: (t) => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; t.ball(0xe8dcc0, Math.sin(a) * 0.145, 0.61 + Math.cos(a) * 0.03, Math.cos(a) * 0.12 - 0.01, 0.06, 1, 0.9, 1, 7, CLOTH); } } }, hat: beanie(pick([0xc03a30, 0x3a6a7a])) }; },
  miller: () => ({ top: 0xe8dcc0, leg: 0xd0c4a8, shoe: 0x9a8260, sleeve: 0.24, skin: [0xeadfc8, 0xbcae90], pelvis: { coat: 0xe8dcc0 }, torso: { buttons: 1, brass: 0x8a5a24, patch: 0xc08a4a }, hat: (h) => { h.tube(0xf4ead0, 0.24, 0.13, 0.165, 0.158, { z: -0.015, seg: 14, k: CLOTH }); h.ball(0xf4ead0, 0, 0.24, -0.015, 0.185, 1, 0.45, 1, 12, CLOTH); } }),
  sackhead: () => ({ top: 0x8a6c44, leg: 0x4a4c56, shoe: 0x34261c, sleeve: 0.1, torso: { braces: 0x3a2a20, ribs: Math.random() < 0.5 }, hat: sack, sack: 1 }),
  docker: () => ({ top: pick([0x34587a, 0x7a5434]), leg: 0x3a4658, shoe: 0x2a201a, sleeve: 0.24, torso: { back: (t) => { for (const k of [-1, 1]) t.b(0xf07a1c, k * 0.11, 0.37, 0.156, 0.11, 0.4, 0.03, undefined, CLOTH); t.b(0xf0e6a0, 0, 0.26, 0.176, 0.34, 0.034, 0.02, undefined, SHINY); } }, hat: pick([beanie(0x3a7a58), helmet(0xe8a42c), beanie(0xb8342c)]) }),
  foreman: () => ({ top: 0x7a6246, leg: 0x54483a, shoe: 0x241a14, sleeve: 0.26, pelvis: { coat: 0x7a6246 }, torso: { shirt: 0xe8dcc0, tie: 0xa8242a }, hat: HAIR.hat(0x6a5238) }),
});
const CAST = {
  flat: { l: ['pyjama', 'gloves', 'towel'], k: ['gloves', 'pyjama', 'robe'], e: ['robe', 'pyjama', 'lady'], b: ['towel', 'towel', 'robe'], v: ['pyjama', 'robe', 'patron', 'lady'], d: ['pyjama', 'pyjama', 'robe'], y: ['robe', 'gloves', 'lady'], o: ['patron', 'lab', 'pyjama'], w: ['towel', 'robe', 'gloves'] },
  zone: { a: ['parka', 'parka', 'liquidator'], b: ['ticket', 'parka', 'lady'], c: ['parka', 'lady', 'patron'], p: ['bather', 'bather', 'liquidator'], d: ['liquidator', 'apron', 'liquidator'], s: ['liquidator', 'parka', 'worker'] },
  silo: { a: ['docker', 'sackhead', 'docker'], b: ['miller', 'sackhead', 'miller'], c: ['docker', 'docker', 'foreman'], d: ['miller', 'sackhead', 'docker'], e: ['foreman', 'miller', 'sackhead'] },
};
const EYES = { flat: 0xffa020, zone: 0xa8ff30, silo: 0xff4a30 };
const eye = (color) => ({ color: new THREE.Color(color), dispose() {} });

// ------------------------------------------------------------------ hanging the clay on the wire
const DATA = 15; // the last matrix of a skeleton carries no bone: its columns are the colour of the eyes, a tint, a seed and the flash of a hit
/** reads the pose straight out of the groups. a hidden limb folds up into nothing */
class Rig extends THREE.Skeleton {
  constructor(root) { super([]); this.boneMatrices = new Float32Array(256); this.root = root; this.joints = []; this.eyes = null; this.seed = Math.random() * 6.28; this.flash = 0; this.computeBoneTexture(); }
  computeBoneTexture() { const t = new THREE.DataTexture(this.boneMatrices, 8, 8, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.boneTexture = t; return this; }
  calculateInverses() {} pose() {}
  update() {
    const M = this.boneMatrices; for (let i = 0; i < this.joints.length; i++) { const j = this.joints[i]; let on = true; for (let o = j; o && o !== this.root; o = o.parent) if (!o.visible) { on = false; break; } if (on) j.matrixWorld.toArray(M, i * 16); else M.fill(0, i * 16, i * 16 + 16); }
    const e = this.eyes?.[0]?.material.color || WHITE, o = DATA * 16; M[o] = e.r; M[o + 1] = e.g; M[o + 2] = e.b; M[o + 4] = this.seed; M[o + 5] = this.flash; this.boneTexture.needsUpdate = true;
  }
}
const WHITE = new THREE.Color(1, 1, 1);
function skinned(list) { // [[geometry, joint number]]
  const gs = list.map(([g, i]) => { const n = g.attributes.position.count, q = g.clone(), a = new Uint8Array(n * 4), w = new Float32Array(n * 4); for (let k = 0; k < n; k++) { a[k * 4] = i; w[k * 4] = 1; } q.setAttribute('skinIndex', new THREE.BufferAttribute(a, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); return q; }); return mergeGeometries(gs, false);
}
const clay = (o) => ps2(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x24221e, ...o }), false, { kind: 'clay', rim: true, key: 'puppet',
  vert: { head: 'attribute float aKind; varying float vKind; varying vec3 vEye; varying float vFlash;', body: `vKind = aKind; vEye = vec3(1.0); vFlash = 0.0;
    #ifdef USE_SKINNING
      mat4 dm = getBoneMatrix(${DATA}.0); vEye = dm[0].rgb; vFlash = dm[1].y; if (aKind < 2.5) transformed += objectNormal * sin(dot(position, vec3(61.0, 47.0, 53.0)) + dm[1].x + uBoil * 2.4) * 0.0022;
    #endif` },
  frag: { head: 'varying float vKind; varying vec3 vEye; varying float vFlash;', color: `float cloth = step(0.5, vKind) * step(vKind, 1.5), shiny = step(1.5, vKind); { vec2 w = dsP * 190.0; float f = smoothstep(2.2, 0.6, max(fwidth(w.x), fwidth(w.y))); diffuseColor.rgb *= 1.0 + cloth * (sin(w.x) * sin(w.y) * 0.30 * f - 0.04); } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.93, 0.82), vFlash * 0.6);`,
    out: `{ float s = pow(max(0.0, dot(normal, normalize(normalize(vViewPosition) + vec3(0.25, 0.7, 0.1)))), 26.0); outgoingLight += shiny * s * 0.35; if (vKind > 2.5) outgoingLight = vEye * 1.5; }` } });

export class Wardrobe {
  constructor(tex, map = 'orpheum') {
    this.map = map; this.cast = CAST[map]; this.free = [];
    this.mat = clay({ emissive: 0x0c0b0a }); this.hot = clay({ emissive: 0x2a0c02 });
    this.eyes = { norm: eye(EYES[map] || 0xffc040), red: eye(0xff2418), shock: eye(0x90e8ff), green: eye(0x9dff4a), white: eye(0xf8f2ff) };
    this.eyeGeo = [new Lump().as(GLOW).ball(0xffffff, 0, 0, 0, 0.033, 1, 1, 0.8, 9).geo(), (() => { const l = new Lump(); l.as(GLOW).add(new THREE.CylinderGeometry(0.04, 0.04, 0.016, 14), { r: [Math.PI / 2, 0, 0] }); l.add(new THREE.TorusGeometry(0.041, 0.009, 5, 14), { c: 0x2a1c14, k: SHINY }); for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) l.b(0x1a100c, x * 0.012, y * 0.012, 0.01, 0.01, 0.01, 0.006, undefined, SHINY); return l.geo(); })()];
    this.sets = {}; const kinds = this.cast ? new Set([...Object.values(this.cast).flat(), 'lab', 'usher', 'patron']) : new Set(['patron', 'usher', 'lady', 'lab', 'worker']); for (const k of kinds) this.sets[k] = [0, 1, 2].map((i) => this.cut(OUTFITS[k](), this.mat, i));
    // four that change how you move, four outlines you know from across the room
    this.sets.chemist = [this.cut({ ...OUTFITS.lab(), top: 0xb8c468, pelvis: { coat: 0xb8c468 }, skin: [0xa8d060, 0x7a9a3c], eyeZ: 0.182, eyes: 'big', hat: (h) => { h.ball(0x2f3428, 0, -0.045, 0.06, 0.14, 1.1, 0.95, 1.0, 11, CLOTH); for (const k of [-1, 1]) h.add(new THREE.CylinderGeometry(0.06, 0.064, 0.05, 14), { p: [k * 0.068, 0.03, 0.15], r: [Math.PI / 2, 0, 0], c: 0x1c1e18, k: SHINY }); h.add(new THREE.CylinderGeometry(0.05, 0.075, 0.16, 12), { p: [0, -0.12, 0.2], r: [Math.PI / 2 - 0.3, 0, 0], c: 0x8a9460, k: SHINY }); h.tube(0x2f3428, 0.07, 0.03, 0.165, 0.165, { z: -0.01, seg: 14, k: SHINY }); },
      torso: { shirt: 0x7a8a50, back: (t) => { for (const k of [-1, 1]) { t.tube(0x9db84a, 0.56, 0.5, 0.095, 0.095, { x: k * 0.1, z: -0.23, seg: 12, k: SHINY }); t.tube(0x3a4430, 0.6, 0.06, 0.04, 0.05, { x: k * 0.1, z: -0.23, k: SHINY }); } t.b(0x2f3428, 0, 0.3, -0.15, 0.38, 0.06, 0.07, undefined, CLOTH); t.wire([[0.1, 0.58, -0.22], [0.26, 0.7, -0.1], [0.12, 0.72, 0.1]], 0x3a4430, 0.014); } } })];
    this.sets.stoker = [this.cut({ skin: [0x5a3428, 0x34201a], top: 0x3e2a22, leg: 0x342822, shoe: 0x201814, sleeve: 0, face: 1, hat: (h) => { HAIR.bald(0x201814)(h); for (let i = 0; i < 5; i++) h.b(0xff8a2a, Math.sin(i * 2.1) * 0.1, 0.1 + (i % 3) * 0.03, 0.1 + Math.cos(i * 2.1) * 0.02, 0.05, 0.012, 0.03, [0, 0, i], GLOW); }, torso: { back: (t) => { t.ball(0x6a2c14, 0, 0.18, 0.07, 0.25, 1.08, 1.05, 0.98, 14, CLAY); for (let i = 0; i < 9; i++) t.b(0xffffff, Math.sin(i * 2.4) * 0.15, 0.06 + (i % 4) * 0.075, 0.305 - Math.abs(Math.sin(i * 2.4)) * 0.075, 0.08, 0.02, 0.03, [0, 0, i], GLOW); t.wire([[-0.22, 0.3, 0.1], [0, 0.42, 0.24], [0.22, 0.3, 0.1]], WIRE, 0.012); } } }, this.hot)];
    this.sets.bruiser = [this.cut({ skin: SKINS[1], top: 0xa01c28, leg: 0x2c2838, shoe: 0x181414, sleeve: 0.28, arm: { band: 0xd8a43c }, torso: { back: (t) => { // a tin tray strapped on in front, a lamp on the back
      t.b(0x8a9298, 0, 0.32, 0.225, 0.56, 0.62, 0.04, [-0.04, 0, 0], SHINY); for (const y of [0.62, 0.02]) t.b(0xb0b8bc, 0, y, 0.235, 0.6, 0.05, 0.06, undefined, SHINY); for (const x of [-0.29, 0.29]) t.b(0xb0b8bc, x, 0.32, 0.232, 0.05, 0.62, 0.06, undefined, SHINY); t.button(0xd8a43c, 0, 0.34, 0.262, 0.11, 0.4); t.stitch([-0.2, 0.12, 0.262], [0.2, 0.14, 0.262], 7, 0x3a3e40, 0.05, 0.9);
      for (const k of [-1, 1]) { t.ball(0x8a9298, k * 0.28, 0.56, 0, 0.14, 1, 0.85, 1, 11, SHINY); t.b(0x5a3a20, k * 0.25, 0.32, 0.08, 0.045, 0.5, 0.28, undefined, CLOTH); } t.b(0x3a2c24, 0, 0.42, -0.19, 0.26, 0.28, 0.1, undefined, SHINY); } },
    hat: (h) => { h.add(new THREE.CylinderGeometry(0.15, 0.178, 0.24, 16), { p: [0, 0.13, -0.005], c: 0x8a9298, k: SHINY }); h.add(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 16), { p: [0, 0.02, -0.005], c: 0xb0b8bc, k: SHINY }); h.b(0x8a9298, 0, -0.08, 0.142, 0.24, 0.13, 0.04, undefined, SHINY); h.ball(0xd8a43c, 0, 0.26, 0, 0.045, 1, 1, 1, 9, SHINY); } })]; // a saucepan for a helmet
    this.sets.soprano = [this.cut({ skin: [0xeae4da, 0xb0a8b0], top: 0xd8cce0, leg: 0xb0a4b8, shoe: 0x6a5a70, sleeve: 0, bare: 1, face: 1, pelvis: { skirt: 0xd8cce0, skirtLen: 0.86 }, torso: { back: (t) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; t.ball(0xf4ecf4, Math.sin(a) * 0.12, 0.62, Math.cos(a) * 0.1, 0.028, 1, 1, 1, 7, SHINY); } } }, hat: (h) => { HAIR.long(0x241c30)(h); h.ball(0x241c30, 0, 0.26, -0.06, 0.12, 1, 1.1, 1, 10, CLOTH); h.button(0xd8443c, 0.1, 0.17, 0.1, 0.04); } })];
    const lamp = (g, c) => [g, c]; this.lampGeo = lamp(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14).rotateX(Math.PI / 2)); this.gaugeGeo = lamp(new THREE.BoxGeometry(0.06, 0.28, 0.03));
  }
  cut(o, mat = this.mat, i = Math.floor(Math.random() * 3)) {
    const skin = o.skin || SKINS[(i + Math.floor(Math.random() * 4)) % 4], G = { mat, skin, head: headGeo(skin, { wound: Math.random() < 0.45 && !o.skin && !o.sack, hat: o.hat, face: o.face ?? i }), torso: torsoGeo(skin, o.skinTop ? { ...o, top: skin[0] } : o, o.torso || {}), pelvis: pelvisGeo(o.leg, o.pelvis), upper: armGeo(skin, o.sleeve > 0 ? o.top : skin[0], o.arm), fore: foreGeo(skin, o.top, Math.max(0, Math.min(0.3, o.sleeve) - 0.1), false, o.glove), foreT: foreGeo(skin, o.top, Math.max(0, Math.min(0.3, o.sleeve) - 0.1), i !== 2 && !o.glove, o.glove), thigh: thighGeo(o.leg), shin: shinGeo(o.leg, o.shoe, o.bare, skin, false), shinT: shinGeo(o.leg, o.shoe, o.bare, skin, i === 1) };
    G.eyeZ = o.eyeZ || (/mask|0\.19,/.test(String(o.hat || '')) ? 0.182 : 0.152); G.eyeKind = o.eyes === 'big' ? [0, 0] : i === 0 ? [0, 1] : i === 1 ? [1, 1] : [0, 0]; if (o.sack) G.eyeZ = 0.176;
    G.body = skinned([[G.pelvis, 0], [G.torso, 1], [G.head, 2], [G.upper, 3], [G.fore, 4], [G.upper, 5], [G.foreT, 6], [G.thigh, 7], [G.shin, 8], [G.thigh, 9], [G.shinT, 10], [this.eyeGeo[G.eyeKind[0]], 11], [this.eyeGeo[G.eyeKind[1]], 12]]); return G;
  }
  /** what the next one wears, by where it climbs in */
  outfit(zone) { if (this.cast) return pick(this.cast[zone] || Object.values(this.cast)[0]); return pick({ a: ['patron', 'lady', 'usher', 'patron'], b: ['worker', 'usher', 'patron'], c: ['patron', 'lady', 'usher'], d: ['lab', 'lab', 'worker'], e: ['worker', 'worker', 'patron'] }[zone] || ['patron']); }

  /** a mesh and its skeleton. the ones nobody wears any more are used again */
  hang(geo, mat, root, joints) {
    let m = this.free.find((q) => { let o = q; while (o.parent) o = o.parent; return !o.isScene && !q.fresh; });
    if (!m) { m = new THREE.SkinnedMesh(geo, mat); m.bind(new Rig(root), new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = true; this.free.push(m); } m.removeFromParent(); m.geometry = geo; m.material = mat; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7); m.fresh = true; const R = m.skeleton; R.root = root; R.joints = joints; R.eyes = null; R.flash = 0; R.seed = Math.random() * 6.28; root.add(m); return m;
  }
  dress(kind) {
    const S = pick(this.sets[kind] || this.sets.usher), J = [], skin = (g) => { const o = new THREE.Object3D(); g.add(o); J.push(o); return o; };
    const root = new THREE.Group(), hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips); skin(hips);
    const torso = new THREE.Group(); torso.position.y = 0.06; hips.add(torso); skin(torso);
    const neck = new THREE.Group(); neck.position.y = 0.6; torso.add(neck);
    const head = new THREE.Group(); head.position.y = 0.17; neck.add(head); skin(head);
    const arm = (s) => { const sh = new THREE.Group(); sh.position.set(0.27 * s, 0.53, 0); torso.add(sh); skin(sh); const el = new THREE.Group(); el.position.y = -0.33; sh.add(el); skin(el); return { sh, el }; };
    const leg = (s) => { const hp = new THREE.Group(); hp.position.set(0.1 * s, -0.05, 0); hips.add(hp); skin(hp); const kn = new THREE.Group(); kn.position.y = -0.43; hp.add(kn); skin(kn); return { hp, kn }; };
    const armL = arm(-1), armR = arm(1), legL = leg(-1), legR = leg(1), eyes = [-0.06, 0.06].map((x) => { const e = new THREE.Object3D(); e.position.set(x, 0.028, S.eyeZ); head.add(e); e.material = this.eyes.norm; J.push(e); return e; });
    const mesh = this.hang(S.body, S.mat, root, J); mesh.skeleton.eyes = eyes; const parts = { root, hips, torso, neck, head, eyes, armL, armR, legL, legR, shadow: { visible: true }, set: S, mesh, rig: mesh.skeleton };
    const lamp = (g, color, o = {}) => { const l = new THREE.Mesh(g[0], new THREE.MeshBasicMaterial({ color, ...o })); torso.add(l); return (parts.lamp = l); };
    if (kind === 'bruiser') lamp(this.lampGeo, 0xff5a2a).position.set(0, 0.42, -0.26);
    if (kind === 'chemist') { lamp(this.gaugeGeo, 0x8dff4a).position.set(0, 0.32, -0.325); eyes.forEach((e) => { e.position.z = 0.172; e.scale.setScalar(1.35); e.material = this.eyes.green; }); }
    if (kind === 'soprano') eyes.forEach((e) => (e.material = this.eyes.white));
    if (kind === 'stoker') lamp([this.fireGeo || (this.fireGeo = new THREE.SphereGeometry(0.2, 10, 8))], 0xff7a1a, { transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }).position.set(0, 0.18, 0.14);
    return parts;
  }

  /** the Projectionist: three metres of overcoat with a tin projector where the face should be */
  boss() {
    const skin = [0xb8a88c, 0x7a6a54], coat = 0x3a3450, J = [], T = (l, parent) => { const o = new THREE.Object3D(); parent.add(o); J.push([l.geo(), o]); };
    const root = new THREE.Group(), hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
    const pelvis = new Lump().as(CLOTH); pelvis.tube(coat, 0.12, 0.98, 0.2, 0.35, { sx: 1.05, sz: 0.86, seg: 16, c2: 0x201c30 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; pelvis.b(0x2a263c, Math.sin(a) * 0.33, -0.82, Math.cos(a) * 0.28, 0.12, 0.2, 0.03, [0, a, Math.sin(i * 3) * 0.2], CLOTH); } pelvis.stitch([0.02, 0.0, 0.18], [0.04, -0.75, 0.3], 12, THREAD, 0.04, 0.1); T(pelvis, hips);
    const torso = new THREE.Group(); torso.position.y = 0.06; hips.add(torso);
    const t = new Lump().as(CLOTH); t.tube(coat, 0.34, 0.4, 0.215, 0.2, { sx: 1.1, sz: 0.8, seg: 14 }); t.tube(coat, 0.64, 0.38, 0.24, 0.22, { sx: 1.25, sz: 0.8, seg: 14 }); for (const k of [-1, 1]) { t.ball(0x4a4464, k * 0.31, 0.56, 0, 0.125, 1, 1, 1, 10); t.b(0x564e70, k * 0.09, 0.42, 0.185, 0.1, 0.42, 0.04, [0, 0, k * 0.18], CLOTH); }
    for (let i = 0; i < 4; i++) t.button(0xd8a43c, 0.02, 0.5 - i * 0.12, 0.212, 0.03, i); for (let i = 0; i < 14; i++) t.b(i % 2 ? 0x6a3c24 : 0x2a1a14, -0.26 + i * 0.04, 0.55 - i * 0.034, 0.228, 0.05, 0.08, 0.012, [0, 0, -0.7], SHINY); T(t, torso); // a sash of film
    const neck = new THREE.Group(); neck.position.y = 0.62; torso.add(neck); const head = new THREE.Group(); head.position.y = 0.2; neck.add(head);
    const h = new Lump().as(SHINY); h.wire([[0, -0.26, 0], [0.02, -0.18, 0.01], [0, -0.1, 0]], WIRE, 0.02); h.b(0x7a8a84, 0, 0.02, 0, 0.27, 0.27, 0.42); h.b(0x54605c, 0, 0.02, -0.24, 0.2, 0.2, 0.08); for (const y of [0.16, -0.12]) h.b(0xd8a43c, 0, y, 0, 0.285, 0.022, 0.44);
    h.add(new THREE.CylinderGeometry(0.09, 0.105, 0.18, 16), { p: [0, 0.02, 0.29], r: [Math.PI / 2, 0, 0], c: 0x2a2a2c }); h.add(new THREE.TorusGeometry(0.098, 0.014, 6, 18), { p: [0, 0.02, 0.38], c: 0xd8a43c }); for (let i = 0; i < 5; i++) h.b(0x1c1c1a, 0.138, 0.09 - i * 0.035, -0.04, 0.012, 0.014, 0.2); h.button(0xd8443c, -0.09, 0.09, 0.216, 0.024); T(h, head);
    const reelG = () => { const r = new Lump().as(SHINY); r.add(new THREE.TorusGeometry(0.2, 0.02, 6, 20), { p: [0.03, 0, 0], r: [0, Math.PI / 2, 0], c: 0xb8b8a8 }); r.add(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 18), { r: [0, 0, Math.PI / 2], c: 0x4a2a1c }); r.add(new THREE.CylinderGeometry(0.05, 0.05, 0.09, 12), { r: [0, 0, Math.PI / 2], c: 0xb8b8a8 }); for (let i = 0; i < 5; i++) r.b(0xc8c8b8, 0.036, Math.cos(i * 1.257) * 0.11, Math.sin(i * 1.257) * 0.11, 0.02, 0.19, 0.032, [i * 1.257, 0, 0]); return r.geo(); };
    const rg = reelG(), reels = [[0.27, 0.13], [0.24, -0.2]].map(([y, z]) => { const m = new THREE.Mesh(rg, this.mat); m.castShadow = true; m.position.set(0, y + 0.08, z); head.add(m); return m; });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.086, 18), new THREE.MeshBasicMaterial({ color: 0xfff2cc })); lens.position.set(0, 0.02, 0.386); head.add(lens);
    const arm = (s) => { const sh = new THREE.Group(); sh.position.set(0.33 * s, 0.55, 0); torso.add(sh); T(new Lump().as(CLOTH).tube(coat, 0.06, 0.45, 0.085, 0.06, {}), sh); const el = new THREE.Group(); el.position.y = -0.37; sh.add(el); const fo = new Lump(); fo.tube(coat, 0.04, 0.32, 0.062, 0.078, { c2: 0x201c30, k: CLOTH }); fo.wire([[0, -0.24, 0], [0.01, -0.3, 0], [0, -0.36, 0]], WIRE, 0.013); fo.ball(skin[0], 0, -0.4, 0, 0.062, 1, 1.1, 0.6); for (let i = 0; i < 4; i++) fo.tube(skin[1], -0.43, 0.19, 0.018, 0.012, { x: -0.038 + i * 0.026, z: 0.012, r: [-0.2, 0, (i - 1.5) * 0.1], seg: 6 }); T(fo, el); return { sh, el }; };
    const leg = (s) => { const hp = new THREE.Group(); hp.position.set(0.1 * s, -0.05, 0); hips.add(hp); T(new Lump().as(CLOTH).tube(0x2a263c, 0.05, 0.5, 0.09, 0.07, {}), hp); const kn = new THREE.Group(); kn.position.y = -0.43; hp.add(kn); const sg = new Lump(); sg.tube(0x2a263c, 0.02, 0.44, 0.07, 0.06, { k: CLOTH }); sg.ball(0x181418, 0, -0.45, 0.06, 0.085, 0.9, 0.6, 1.9); T(sg, kn); return { hp, kn }; };
    const armL = arm(-1), armR = arm(1), legL = leg(-1), legR = leg(1), mesh = this.hang(skinned(J.map(([g], i) => [g, i])), this.mat, root, J.map((j) => j[1]));
    return { root, hips, torso, neck, head, eyes: [], armL, armR, legL, legR, shadow: { visible: true }, reels, lens, mesh, rig: mesh.skeleton, set: this.sets.patron[0] };
  }
}

/** soft pools of dark under everybody's feet, one draw for the lot */
export class Feet {
  constructor(scene, n = 48) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(6,6,7,.62)'); g.addColorStop(0.45, 'rgba(6,6,7,.36)'); g.addColorStop(1, 'rgba(6,6,7,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.n = n; this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), n); this.m.frustumCulled = false; this.m.count = 0; this.m.renderOrder = 1; scene.add(this.m);
  }
  update(list) { let k = 0; for (const z of list) if (k < this.n && z.parts.shadow.visible && z.parts.root.visible) this.m.setMatrixAt(k++, _m.makeScale(z.scale, 1, z.scale).setPosition(z.parts.root.position.x, z.y + 0.022, z.parts.root.position.z)); this.m.count = k; this.m.instanceMatrix.needsUpdate = true; }
}
