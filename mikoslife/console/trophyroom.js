// LIMITLESS — the trophy room: a round stone gallery on the lake. Every trophy has its own niche in the wall, and earning it
// lights that niche, so the room fills with light over the years. In the middle, a still pool with the platinum standing in it;
// through the open side, the same water, shore and band as on the menus. Everything is procedural: no assets, no network.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bandGeometry } from './band.js';
import { NOISE, SKY } from './world.js';

const P = Math.PI;
const R = 5;                 // from the centre to the wall
const WALL = 3.4, TOP = 4.5; // where the dome begins and where it is open to the sky
const EYE_R = 1.15;          // radius of that opening
const OPEN = 0.66;           // half the angle left open toward the lake
const BACK = 0.14;           // half the angle of the wall opposite, where the clock hangs
const POOL = 1.5, LIFT = 0.55; // the pool, and how far the floor is above the lake
const NICHE = { w: 0.27, sill: 1.12, spring: 1.66, depth: 0.36 }; // half width, height of the sill and of the arch's start
const EYE = 1.6, SPEED = 1.7, NEAR_WALL = 0.5, FOCUS_DIST = 2.5;
const FIT = { h: 0.42, w: 0.40, d: 0.27 }, CROWN_FIT = { h: 0.34, w: 0.42, d: 0.42 };
const SHAPE_FIT = { wing: { h: 0.4, w: 0.46, d: 0.28 }, car: { h: 0.4, w: 0.46, d: 0.32 } };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const GAME_NAMES = { killcam: 'KILLCAM', deadshift: 'DEAD SHIFT', nightline: 'NIGHTLINE', banquitas: 'BANQUITAS', marrow: 'MARROW SPRING', silo5: 'SILO 5', mabel: 'MABEL', codescape: 'CODESCAPE', lite: 'MIKO\'S LIFE LITE', quickglass: 'QUICKGLASS' };
const TIERS = {
  bronze: { label: 'Bronze', color: 0xc07a45, rough: 0.34, css: '#e3a673' },
  silver: { label: 'Silver', color: 0xd4d9e0, rough: 0.26, css: '#dfe4ea' },
  gold: { label: 'Gold', color: 0xf3c24a, rough: 0.22, css: '#f4cb4e' },
  platinum: { label: 'Platinum', color: 0xe4ecf7, rough: 0.12, css: '#d4e6ff' },
};

// ------------------------------------------------------------------ small helpers
function rng(seed) { // mulberry32: the room looks the same every visit
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = THREE.MathUtils.clamp;
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg = 12, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
const sph = (r, ws = 14, hs = 10, ...rest) => new THREE.SphereGeometry(r, ws, hs, ...rest);
const tor = (R, t, rs = 8, ts = 20, arc = P * 2) => new THREE.TorusGeometry(R, t, rs, ts, arc);
const cone = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg);
const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 8);
const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
function extrude(shape, depth, bevel = 0.006, curve = 12) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments: curve });
  g.translate(0, 0, -depth / 2);
  return g;
}
function poly(points) { const s = new THREE.Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; }
function circle(r, x = 0, y = 0, Cls = THREE.Shape) { const s = new Cls(); s.absarc(x, y, r, 0, P * 2, false); return s; }
function crescent(R, r, d) {
  const x = (R * R - r * r + d * d) / (2 * d), y = Math.sqrt(R * R - x * x);
  const a = Math.atan2(y, x), b = Math.atan2(y, x - d);
  const s = new THREE.Shape();
  s.absarc(0, 0, R, a, P * 2 - a, false);
  s.absarc(d, 0, r, P * 2 - b, b, true);
  return s;
}
function leafShape(len, w) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.bezierCurveTo(w * 1.3, len * 0.2, w, len * 0.75, 0, len); s.bezierCurveTo(-w, len * 0.75, -w * 1.3, len * 0.2, 0, 0);
  return s;
}

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function mat4({ p = [0, 0, 0], r = [0, 0, 0], s = 1, q = null } = {}) {
  if (q) _q.copy(q); else _q.setFromEuler(_e.set(r[0], r[1], r[2], r[3] || 'XYZ'));
  if (typeof s === 'number') _s.setScalar(s); else _s.set(s[0], s[1], s[2]);
  return new THREE.Matrix4().compose(_p.set(p[0], p[1], p[2]), _q, _s);
}

/** Collects primitive parts per material channel and merges each channel into one geometry. */
class Kit {
  constructor() { this.parts = {}; }
  add(geo, o = {}, ch = 'main') {
    if (o.deform) { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { _p.fromBufferAttribute(a, i); o.deform(_p); a.setXYZ(i, _p.x, _p.y, _p.z); } geo.computeVertexNormals(); }
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    geo.dispose();
    g.applyMatrix4(mat4(o));
    if (o.flat) g.computeVertexNormals(); // non-indexed: face normals, a faceted look
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    (this.parts[ch] ||= []).push(g);
    return this;
  }
  /** Apply a transform to everything added so far (all channels). */
  xform(o) { const m = mat4(o); for (const list of Object.values(this.parts)) for (const g of list) g.applyMatrix4(m); return this; }
  merged(ch = 'main') { return mergeGeometries(this.parts[ch]); }
  /** Merge; with fit, scale uniformly into the box, stand it on y = 0 and centre it on x/z. */
  build(fit) {
    const geos = {};
    for (const [ch, list] of Object.entries(this.parts)) if (list.length) geos[ch] = mergeGeometries(list);
    let height = 0;
    if (fit) {
      const bb = new THREE.Box3();
      for (const g of Object.values(geos)) { g.computeBoundingBox(); bb.union(g.boundingBox); }
      const size = bb.getSize(new THREE.Vector3());
      const s = clamp(Math.min(fit.h / size.y, fit.w / size.x, fit.d / size.z), 0.5, 2.4);
      const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
      for (const g of Object.values(geos)) { g.translate(-cx, -bb.min.y, -cz); g.scale(s, s, s); g.computeBoundingSphere(); }
      height = size.y * s;
    }
    return { geos, height };
  }
}

// ------------------------------------------------------------------ the trophies, one procedural object per shape
// Built standing on y = 0, facing +z (into the room). Channels: main (tier metal), dark (enamel/glass), glow (lit), velvet.
const SHAPES = {
  band(k) {
    k.add(bandGeometry({ R: 0.105, width: 0.62, thick: 0.085, segments: 96 }), { p: [0, 0.2, 0], r: [-0.1, 0.55, 0] });
    k.add(cyl(0.012, 0.018, 0.075, 10), { p: [0, 0.035, 0] });
  },
  plaque(k) {
    k.add(box(0.2, 0.26, 0.024), { p: [0, 0.13, 0] });
    k.add(box(0.15, 0.19, 0.012), { p: [0, 0.135, 0.016] });
    k.add(cyl(0.036, 0.036, 0.012, 18), { p: [0, 0.158, 0.026], r: [P / 2, 0, 0] });
    k.add(box(0.1, 0.014, 0.006), { p: [0, 0.084, 0.024] }, 'dark');
    k.add(box(0.07, 0.01, 0.006), { p: [0, 0.064, 0.024] }, 'dark');
    k.xform({ r: [-0.14, 0, 0], p: [0, 0.02, 0] });
    k.add(box(0.24, 0.022, 0.09), { p: [0, 0.011, -0.01] });
  },
  moon(k) {
    k.add(extrude(crescent(0.13, 0.112, 0.07), 0.036, 0.01, 24), { p: [0, 0.165, 0], r: [0, 0, 0.35] });
    k.add(cyl(0.011, 0.015, 0.05, 8), { p: [0, 0.025, 0] });
  },
  flame(k) {
    const drop = (h, w) => { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push([Math.max(0.0005, w * Math.sin(P * Math.pow(t, 0.7))), t * h]); } return lathe(pts, 28); };
    k.add(cyl(0.075, 0.045, 0.05, 10), { p: [0, 0.025, 0] });
    k.add(tor(0.073, 0.008, 6, 16), { p: [0, 0.05, 0], r: [P / 2, 0, 0] });
    k.add(drop(0.25, 0.07), { p: [0, 0.042, 0], deform: (v) => { v.x += 0.05 * Math.pow(v.y / 0.25, 2.2); } });
    k.add(drop(0.15, 0.042), { p: [-0.05, 0.045, 0.012], r: [0, 0, 0.38] });
    k.add(drop(0.13, 0.04), { p: [0.05, 0.045, -0.012], r: [0, 0, -0.42] });
  },
  orb(k) {
    k.add(cyl(0.03, 0.045, 0.07, 10), { p: [0, 0.035, 0] });
    k.add(tor(0.05, 0.01, 6, 18), { p: [0, 0.075, 0], r: [P / 2, 0, 0] });
    k.add(sph(0.095, 22, 16), { p: [0, 0.165, 0] });
    k.add(tor(0.138, 0.007, 6, 40), { p: [0, 0.165, 0], r: [1.25, 0.2, 0.35] });
  },
  disc(k) {
    const s = circle(0.125); s.holes.push(circle(0.022, 0, 0, THREE.Path));
    k.add(extrude(s, 0.008, 0.003, 40), { p: [0, 0.14, 0] });
    k.add(tor(0.042, 0.005, 6, 24), { p: [0, 0.14, 0.008] });
    k.add(tor(0.042, 0.005, 6, 24), { p: [0, 0.14, -0.008] });
    const ring = new THREE.RingGeometry(0.062, 0.066, 40);
    k.add(ring.clone(), { p: [0, 0.14, 0.0082] }, 'dark');
    k.add(ring, { p: [0, 0.14, -0.0082], r: [0, P, 0] }, 'dark');
    k.add(box(0.15, 0.03, 0.06), { p: [0, 0.015, 0] });
  },
  star(k) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.055 : 0.13, a = P / 2 + (i * P) / 5; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    s.closePath();
    k.add(extrude(s, 0.03, 0.014, 4), { p: [0, 0.18, 0] });
    k.add(cyl(0.012, 0.016, 0.13, 8), { p: [0, 0.065, 0] });
  },
  'band-open'(k) { // caught half way through unrolling
    k.add(bandGeometry({ R: 0.085, width: 0.62, thick: 0.085, open: 0.52, segments: 96 }), { p: [0, 0.14, 0], r: [-0.25, 0.35, 0] });
    k.add(sph(0.026, 14, 10), { p: [0, 0.155, 0] }, 'glow');
    k.add(cyl(0.012, 0.018, 0.1, 10), { p: [0, 0.05, 0] });
  },
  clock(k) {
    const cy = 0.135, R = [P / 2, 0, 0];
    k.add(cyl(0.1, 0.1, 0.05, 28), { p: [0, cy, 0], r: R });
    k.add(tor(0.1, 0.012, 6, 32), { p: [0, cy, 0.024] });
    k.add(cyl(0.089, 0.089, 0.004, 28), { p: [0, cy, 0.026], r: R }, 'dark');
    for (let i = 0; i < 12; i++) { const a = (i * P) / 6, big = i % 3 === 0; k.add(box(big ? 0.011 : 0.006, big ? 0.022 : 0.012, 0.006), { p: [Math.sin(a) * 0.072, cy + Math.cos(a) * 0.072, 0.03], r: [0, 0, -a] }); }
    const hand = (len, w, a) => k.add(box(w, len, 0.005), { p: [(Math.sin(a) * len) / 2, cy + (Math.cos(a) * len) / 2, 0.034], r: [0, 0, -a] });
    hand(0.068, 0.007, (33 / 60) * P * 2); // 3:33
    hand(0.046, 0.011, (3.55 / 12) * P * 2);
    k.add(cyl(0.01, 0.01, 0.012, 10), { p: [0, cy, 0.036], r: R });
    for (const sx of [-1, 1]) {
      k.add(sph(0.04, 14, 10), { p: [sx * 0.066, cy + 0.098, -0.005], r: [0, 0, -sx * 0.55], s: [1, 0.8, 1] });
      k.add(cyl(0.008, 0.008, 0.045, 6), { p: [sx * 0.045, 0.02, 0], r: [0, 0, sx * 0.5] });
    }
    k.add(box(0.012, 0.035, 0.012), { p: [0, cy + 0.11, 0] });
    k.add(sph(0.013, 8, 6), { p: [0, cy + 0.132, 0] });
  },
  lens(k) {
    const R = [P / 2, 0, 0];
    k.add(cyl(0.058, 0.058, 0.03, 22), { p: [0, 0, -0.085], r: R });
    k.add(cyl(0.066, 0.066, 0.09, 22), { p: [0, 0, -0.025], r: R });
    for (let i = 0; i < 6; i++) k.add(cyl(0.072, 0.072, 0.006, 22), { p: [0, 0, -0.055 + i * 0.011], r: R });
    k.add(cyl(0.086, 0.07, 0.045, 22), { p: [0, 0, 0.04], r: R });
    k.add(tor(0.083, 0.006, 6, 30), { p: [0, 0, 0.062] });
    k.add(sph(0.11, 22, 8, 0, P * 2, 0, 0.62), { p: [0, 0, -0.035], r: R }, 'dark');
    k.xform({ r: [-0.3, 0, 0], p: [0, 0.11, 0] });
    k.add(box(0.12, 0.04, 0.1), { p: [0, 0.02, 0] });
  },
  reel(k) {
    const s = circle(0.13);
    for (let i = 0; i < 6; i++) { const a = (i * P) / 3 + P / 6; s.holes.push(circle(0.03, Math.cos(a) * 0.075, Math.sin(a) * 0.075, THREE.Path)); }
    k.add(extrude(s, 0.014, 0.004, 32), { p: [0, 0.145, 0] });
    k.add(tor(0.126, 0.008, 6, 40), { p: [0, 0.145, 0] });
    k.add(cyl(0.028, 0.028, 0.05, 14), { p: [0, 0.145, 0], r: [P / 2, 0, 0] });
    k.add(box(0.16, 0.025, 0.07), { p: [0, 0.0125, 0] });
    k.add(box(0.034, 0.12, 0.004), { p: [0.11, 0.07, 0.032], r: [0, 0, 0.35] }, 'dark'); // a curl of film
  },
  hand(k) {
    k.add(cyl(0.036, 0.04, 0.07, 10), { p: [0, 0.035, 0] });
    k.add(box(0.1, 0.105, 0.036), { p: [0, 0.12, 0] });
    k.add(sph(0.05, 12, 8), { p: [0, 0.08, 0], s: [1, 0.55, 0.38] });
    for (const [x, len, rz] of [[-0.036, 0.062, 0.1], [-0.012, 0.074, 0.03], [0.012, 0.07, -0.03], [0.036, 0.054, -0.1]]) {
      const r = 0.0125, l = len / 2 + r;
      k.add(cap(r, len), { p: [x - Math.sin(rz) * l, 0.165 + Math.cos(rz) * l, 0], r: [0, 0, rz] });
    }
    k.add(cap(0.015, 0.05), { p: [-0.077, 0.128, 0.008], r: [0, 0, 0.75] });
  },
  skull(k) { // rounded volumes with dark sockets, so it reads as a skull from every side while it turns
    k.add(sph(0.09, 18, 14), { p: [0, 0.165, -0.005], s: [1, 0.95, 1.1] });             // cranium
    k.add(sph(0.07, 16, 10), { p: [0, 0.1, 0.028], s: [1.02, 0.8, 0.9] });                // cheeks
    for (const sx of [-1, 1]) k.add(sph(0.018, 8, 6), { p: [sx * 0.058, 0.1, 0.045], s: [1, 0.8, 1.2] }); // cheekbones
    k.add(box(0.084, 0.046, 0.074), { p: [0, 0.048, 0.034] });                            // jaw
    k.add(cyl(0.035, 0.035, 0.074, 12), { p: [0, 0.028, 0.034], r: [P / 2, 0, 0], s: [1.2, 1, 0.55] });
    for (const sx of [-1, 1]) k.add(sph(0.027, 12, 8), { p: [sx * 0.035, 0.123, 0.08], s: [1, 0.92, 0.32] }, 'dark');
    k.add(cone(0.015, 0.026, 3), { p: [0, 0.088, 0.086], r: [P, 0, 0], s: [1, 1, 0.5] }, 'dark');
    k.add(box(0.068, 0.004, 0.006), { p: [0, 0.05, 0.071] }, 'dark');
    for (let i = -2; i <= 2; i++) k.add(box(0.003, 0.03, 0.006), { p: [i * 0.013, 0.05, 0.0712] }, 'dark');
  },
  tombstone(k) {
    const s = new THREE.Shape(); s.moveTo(-0.085, 0); s.lineTo(0.085, 0); s.lineTo(0.085, 0.19); s.absarc(0, 0.19, 0.085, 0, P, false); s.closePath();
    k.add(extrude(s, 0.045, 0.008, 18), { p: [0, 0.012, 0] });
    k.add(box(0.016, 0.1, 0.012), { p: [0, 0.19, 0.03] });
    k.add(box(0.064, 0.016, 0.012), { p: [0, 0.21, 0.03] });
    k.add(box(0.09, 0.008, 0.006), { p: [0, 0.095, 0.03] }, 'dark');
    k.add(box(0.066, 0.008, 0.006), { p: [0, 0.075, 0.03] }, 'dark');
    k.xform({ r: [-0.06, 0, 0.07] });
    k.add(sph(0.12, 16, 6, 0, P * 2, 0, P / 2), { p: [0, 0, 0.035], s: [1.15, 0.22, 0.75] });
  },
  wheel(k) {
    const cy = 0.135;
    k.add(tor(0.098, 0.034, 8, 24), { p: [0, cy, 0] });
    k.add(cyl(0.068, 0.068, 0.03, 20), { p: [0, cy, -0.004], r: [P / 2, 0, 0] }, 'dark');
    for (let i = 0; i < 5; i++) { const a = (i * P * 2) / 5; k.add(box(0.016, 0.07, 0.014), { p: [Math.sin(a) * 0.035, cy + Math.cos(a) * 0.035, 0.018], r: [0, 0, -a] }); }
    k.add(cyl(0.02, 0.022, 0.05, 10), { p: [0, cy, 0.01], r: [P / 2, 0, 0] });
    k.add(tor(0.068, 0.006, 6, 26), { p: [0, cy, 0.016] });
    k.add(box(0.15, 0.025, 0.08), { p: [0, 0.0125, 0] });
  },
  wing(k) { // a pair of spread wings, like an aviator's badge
    const T = [0.2, 0.17], B = [0.018, -0.045], R0 = [0, 0.03];
    const dx = B[0] - T[0], dy = B[1] - T[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    const make = (sg) => {
      const s = new THREE.Shape(); s.moveTo(sg * R0[0], R0[1]); s.quadraticCurveTo(sg * 0.035, 0.175, sg * T[0], T[1]);
      let prev = T;
      for (let j = 1; j <= 6; j++) { // scalloped feather tips
        const t = j / 6, bow = Math.sin(P * t) * 0.05, p = [T[0] + dx * t + nx * bow, T[1] + dy * t + ny * bow];
        s.quadraticCurveTo(sg * ((prev[0] + p[0]) / 2 + nx * 0.045), (prev[1] + p[1]) / 2 + ny * 0.045, sg * p[0], p[1]); prev = p;
      }
      s.closePath(); return s;
    };
    for (const sg of [-1, 1]) {
      const kw = new Kit();
      kw.add(extrude(make(sg), 0.018, 0.005, 10), {});
      for (const [sc, z] of [[0.62, 0.015], [0.34, 0.027]]) kw.add(extrude(make(sg), 0.01, 0.004, 8), { p: [0, R0[1] * (1 - sc), z], s: sc });
      k.add(kw.merged(), { p: [sg * 0.025, 0.2, 0], r: [0, sg * 0.25, sg * 0.12] });
    }
    k.add(sph(0.032, 14, 10), { p: [0, 0.23, 0.012] });
    k.add(cyl(0.011, 0.016, 0.2, 8), { p: [0, 0.1, 0] });
  },
  car(k) {
    const s = new THREE.Shape();
    s.moveTo(-0.14, 0.02); s.lineTo(-0.152, 0.045); s.lineTo(-0.145, 0.062); s.lineTo(-0.05, 0.074); s.lineTo(-0.008, 0.118); s.lineTo(0.07, 0.122);
    s.lineTo(0.118, 0.084); s.lineTo(0.15, 0.08); s.lineTo(0.156, 0.042); s.lineTo(0.145, 0.02);
    s.lineTo(0.125, 0.02); s.absarc(0.09, 0.02, 0.035, 0, P, false); s.lineTo(-0.055, 0.02); s.absarc(-0.09, 0.02, 0.035, 0, P, false); s.closePath();
    k.add(extrude(s, 0.1, 0.012, 10), {});
    for (const x of [-0.09, 0.09]) for (const z of [-0.055, 0.055]) {
      k.add(cyl(0.031, 0.031, 0.026, 16), { p: [x, 0.022, z], r: [P / 2, 0, 0] }, 'dark');
      k.add(cyl(0.017, 0.017, 0.03, 10), { p: [x, 0.022, z * 1.04], r: [P / 2, 0, 0] });
    }
    const win = poly([[-0.004, 0.083], [0.0, 0.11], [0.064, 0.114], [0.103, 0.085]]);
    for (const z of [-0.0635, 0.0635]) k.add(extrude(win, 0.004, 0), { p: [0, 0, z] }, 'dark');
    k.add(box(0.062, 0.004, 0.09), { p: [-0.029, 0.1, 0], r: [0, 0, 0.81] }, 'dark');
    k.add(box(0.062, 0.004, 0.09), { p: [0.094, 0.105, 0], r: [0, 0, -0.67] }, 'dark');
    k.add(box(0.032, 0.006, 0.12), { p: [0.148, 0.104, 0] });
    for (const z of [-0.04, 0.04]) k.add(box(0.006, 0.022, 0.006), { p: [0.148, 0.09, z] });
    k.xform({ r: [0, -0.6, 0] });
  },
  ball(k) {
    const r = 0.1, cy = 0.125, up = new THREE.Vector3(0, 1, 0);
    k.add(sph(r, 36, 24), { p: [0, cy, 0] });
    const ico = new THREE.IcosahedronGeometry(1, 0), pos = ico.attributes.position, dirs = [];
    for (let i = 0; i < pos.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pos, i).normalize(); if (!dirs.some((u) => u.distanceTo(v) < 1e-3)) dirs.push(v); }
    ico.dispose();
    for (const v of dirs) k.add(sph(r * 1.012, 5, 3, 0, P * 2, 0, 0.36), { p: [0, cy, 0], q: new THREE.Quaternion().setFromUnitVectors(up, v) }, 'dark');
    k.add(tor(0.045, 0.012, 10, 36), { p: [0, 0.018, 0], r: [P / 2, 0, 0] });
  },
  boot(k) {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(0.205, 0); s.quadraticCurveTo(0.245, 0.002, 0.238, 0.032); s.quadraticCurveTo(0.228, 0.058, 0.19, 0.062);
    s.lineTo(0.115, 0.085); s.lineTo(0.098, 0.15); s.lineTo(0.092, 0.172); s.quadraticCurveTo(0.045, 0.162, 0.002, 0.172);
    s.quadraticCurveTo(-0.022, 0.09, -0.012, 0.035); s.quadraticCurveTo(-0.01, 0.0, 0, 0);
    k.add(extrude(s, 0.07, 0.014, 10), {});
    k.add(box(0.25, 0.012, 0.076), { p: [0.11, -0.014, 0] }, 'dark');
    for (const [x, z] of [[0.02, -0.022], [0.02, 0.022], [0.13, -0.025], [0.13, 0.025], [0.19, 0], [0.075, 0]]) k.add(cyl(0.008, 0.006, 0.018, 6), { p: [x, -0.028, z] });
    for (let i = 0; i < 4; i++) { const t = i / 3; k.add(box(0.008, 0.006, 0.062), { p: [0.18 - t * 0.065, 0.077 + t * 0.018, 0], r: [0, 0, 0.3] }, 'dark'); }
    k.xform({ r: [0, -0.5, 0] });
  },
  bone(k) {
    k.add(cyl(0.019, 0.019, 0.21, 10), {});
    for (const y of [-0.105, 0.105]) for (const x of [-0.021, 0.021]) k.add(sph(0.031, 12, 10), { p: [x, y, 0] });
    k.xform({ r: [0, 0, 0.62], p: [0, 0.15, 0] });
    k.add(box(0.07, 0.032, 0.06), { p: [0.06, 0.016, 0] });
  },
  crystal(k) {
    const prism = (h, r) => { const sk = new Kit(); sk.add(cyl(r, r * 1.08, h, 6), { p: [0, h / 2, 0] }); sk.add(cone(r, r * 1.6, 6), { p: [0, h + r * 0.8, 0] }); return sk.merged(); };
    k.add(new THREE.DodecahedronGeometry(0.075, 0), { p: [0, 0.02, 0], s: [1.2, 0.45, 1], flat: true });
    k.add(prism(0.17, 0.034), { p: [0, 0.02, 0], r: [0.05, 0, -0.04], flat: true });
    k.add(prism(0.11, 0.026), { p: [-0.035, 0.02, 0.01], r: [0, 0.3, 0.5], flat: true });
    k.add(prism(0.09, 0.024), { p: [0.04, 0.02, -0.005], r: [0.1, 0.5, -0.55], flat: true });
    k.add(prism(0.07, 0.02), { p: [0.005, 0.02, 0.04], r: [0.6, 0, 0.1], flat: true });
  },
  peak(k) {
    k.add(cyl(0.15, 0.16, 0.022, 9), { p: [0, 0.011, 0], flat: true });
    k.add(cone(0.12, 0.24, 6), { p: [0, 0.142, 0], flat: true });
    k.add(cone(0.085, 0.15, 5), { p: [-0.09, 0.097, 0.03], r: [0, 0.5, 0], flat: true });
    k.add(cone(0.075, 0.12, 5), { p: [0.085, 0.082, -0.035], r: [0, 1.1, 0], flat: true });
    k.add(cyl(0.004, 0.004, 0.08, 5), { p: [0, 0.292, 0] });
    k.add(box(0.05, 0.03, 0.004), { p: [0.026, 0.316, 0] });
  },
  lantern(k) {
    k.add(cyl(0.062, 0.068, 0.028, 12), { p: [0, 0.014, 0] });
    k.add(lathe([[0.0005, 0.028], [0.035, 0.03], [0.05, 0.06], [0.054, 0.09], [0.048, 0.125], [0.03, 0.15], [0.0005, 0.152]], 14), {}, 'glow');
    for (let i = 0; i < 4; i++) { const a = (i * P) / 2 + P / 4; k.add(cyl(0.004, 0.004, 0.125, 5), { p: [Math.cos(a) * 0.056, 0.09, Math.sin(a) * 0.056] }); }
    k.add(cyl(0.035, 0.066, 0.035, 12), { p: [0, 0.165, 0] });
    k.add(cyl(0.016, 0.02, 0.03, 8), { p: [0, 0.195, 0] });
    k.add(tor(0.045, 0.005, 5, 16, P), { p: [0, 0.2, 0] });
  },
  rose(k) {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.012, 0.07, 0), new THREE.Vector3(-0.01, 0.14, 0.008), new THREE.Vector3(0, 0.205, 0)]);
    k.add(new THREE.TubeGeometry(curve, 16, 0.007, 6, false), {});
    k.add(extrude(leafShape(0.055, 0.024), 0.004, 0.002, 6), { p: [0.012, 0.07, 0], r: [0.3, 0.2, -1.0] });
    k.add(extrude(leafShape(0.05, 0.022), 0.004, 0.002, 6), { p: [-0.008, 0.12, 0.004], r: [-0.2, -0.3, 1.1] });
    const by = 0.235;
    k.add(cone(0.03, 0.03, 6), { p: [0, by - 0.028, 0], r: [P, 0, 0] });
    k.add(sph(0.026, 10, 8), { p: [0, by + 0.012, 0], s: [1, 1.35, 1] });
    for (let i = 0; i < 5; i++) { const a = (i * P * 2) / 5; k.add(sph(0.036, 10, 8), { p: [Math.sin(a) * 0.022, by + 0.004, Math.cos(a) * 0.022], r: [0.2, a, 0, 'YXZ'], s: [0.85, 1.05, 0.4] }); }
    for (let i = 0; i < 6; i++) { const a = (i * P) / 3 + 0.4; k.add(sph(0.042, 10, 8), { p: [Math.sin(a) * 0.036, by - 0.006, Math.cos(a) * 0.036], r: [0.65, a, 0, 'YXZ'], s: [0.95, 0.9, 0.34] }); }
  },
  leaf(k) {
    k.add(extrude(leafShape(0.27, 0.11), 0.01, 0.005, 16), { p: [0, 0.035, 0] });
    k.add(cyl(0.005, 0.007, 0.26, 6), { p: [0, 0.165, 0.009] });
    for (let i = 0; i < 4; i++) {
      const y = 0.08 + i * 0.045, len = 0.07 - i * 0.01;
      for (const sx of [-1, 1]) k.add(box(len, 0.004, 0.004), { p: [sx * len * 0.43, 0.035 + y + len * 0.26, 0.009], r: [0, 0, sx * 0.55] });
    }
    k.add(cyl(0.006, 0.008, 0.05, 6), { p: [0.003, 0.02, 0], r: [0, 0, 0.15] });
    k.xform({ r: [-0.25, 0, 0.12] });
  },
  sword(k) {
    k.add(extrude(poly([[-0.016, 0], [0.016, 0], [0.016, 0.2], [0, 0.238], [-0.016, 0.2]]), 0.006, 0.004, 4), { p: [0, 0.1, 0] });
    k.add(box(0.004, 0.16, 0.0154), { p: [0, 0.19, 0] }, 'dark');
    k.add(box(0.11, 0.016, 0.026), { p: [0, 0.1, 0] });
    for (const sx of [-1, 1]) k.add(sph(0.013, 8, 6), { p: [sx * 0.056, 0.1, 0] });
    k.add(cyl(0.011, 0.012, 0.062, 8), { p: [0, 0.061, 0] }, 'dark');
    k.add(sph(0.018, 10, 8), { p: [0, 0.022, 0] });
    k.xform({ r: [0, 0, 0.06] });
  },
  crown(k) {
    k.add(lathe([[0.1, 0], [0.112, 0], [0.112, 0.065], [0.1, 0.065], [0.1, 0]], 36), { flat: true });
    k.add(tor(0.111, 0.007, 6, 44), { p: [0, 0.004, 0], r: [P / 2, 0, 0] });
    k.add(tor(0.111, 0.006, 6, 44), { p: [0, 0.062, 0], r: [P / 2, 0, 0] });
    const spike = (h, w) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.quadraticCurveTo(-w * 0.12, h * 0.35, 0, h); s.quadraticCurveTo(w * 0.12, h * 0.35, w / 2, 0); s.closePath(); return s; };
    for (let i = 0; i < 10; i++) {
      const a = (i * P) / 5, big = i % 2 === 0, h = big ? 0.1 : 0.055, sa = Math.sin(a), ca = Math.cos(a);
      k.add(extrude(spike(h, big ? 0.07 : 0.05), 0.008, 0.003, 6), { p: [sa * 0.106, 0.06, ca * 0.106], r: [0, a, 0] });
      k.add(sph(big ? 0.013 : 0.009, 8, 6), { p: [sa * 0.106, 0.068 + h, ca * 0.106] });
      if (big) k.add(sph(0.013, 8, 6), { p: [sa * 0.116, 0.033, ca * 0.116], r: [0, a, 0], s: [1, 1, 0.6] }, 'dark');
    }
    k.add(sph(0.1, 22, 10, 0, P * 2, 0, P / 2), { p: [0, 0.03, 0], s: [1, 0.75, 1] }, 'velvet');
    k.add(sph(0.016, 10, 8), { p: [0, 0.117, 0] });
    k.add(box(0.006, 0.032, 0.006), { p: [0, 0.14, 0] });
    k.add(box(0.022, 0.006, 0.006), { p: [0, 0.145, 0] });
  },
  // any shape the catalog adds later that the room does not know yet
  cup(k) {
    k.add(lathe([[0.0005, 0], [0.06, 0], [0.06, 0.018], [0.02, 0.03], [0.014, 0.09], [0.03, 0.11], [0.075, 0.16], [0.085, 0.24], [0.078, 0.24], [0.068, 0.165], [0.0005, 0.13]], 22), {});
    for (const sx of [-1, 1]) k.add(tor(0.035, 0.007, 6, 12, P), { p: [sx * 0.08, 0.19, 0], r: [0, 0, -sx * P / 2] });
  },
};

// ------------------------------------------------------------------ the place, in three shaders
// Angles run round the room from the lake (0) to the clock (π), left negative, right positive.
const MAXN = 40;
const LIGHT = /* glsl */`
#define PI 3.14159265
uniform float uSide, uTime, uHalf, uDa, uDark;
uniform vec3 uWarm;
uniform vec4 uNiche[${MAXN}];       // the light in every niche
varying vec3 vW, vN; varying vec2 vUv, vInfo;
${NOISE}
${SKY}
float fbm(vec2 p){ return vnoise(p) * 0.55 + vnoise(p * 2.3 + 3.1) * 0.28 + vnoise(p * 5.3 + 8.7) * 0.17; }
vec3 nicheDir(float i){ float a = i < uHalf ? -(PI - ${BACK} - (i + 0.5) * uDa) : ${OPEN} + (i - uHalf + 0.5) * uDa; return vec3(sin(a), 0.0, -cos(a)); }
vec3 nicheAt(float i, float side){ if (side < 0.0 ? (i < -0.5 || i > uHalf - 0.5) : (i < uHalf - 0.5 || i > uHalf * 2.0 - 0.5)) return vec3(0.0); return uNiche[int(i + 0.5)].rgb; }
vec3 ambient(vec3 P, vec3 N){
  vec3 L = vec3(0.0, 1.9, -${R.toFixed(1)}) - P; float d2 = dot(L, L); L /= sqrt(d2);                     // the lake, through the open side
  float lake = max(dot(N, L) * 0.8 + 0.2, 0.0) / (1.0 + d2 * 0.05);
  vec3 E = vec3(0.0, ${TOP}, 0.0) - P; float e2 = dot(E, E); E /= sqrt(e2);                                // the sky, through the eye of the dome
  float eye = max(dot(N, E), 0.0) * max(E.y, 0.0) / (0.4 + e2 * 0.15);
  return uHor * (lake * 1.9 + eye * 1.9 + 0.20) + uLight * eye * 0.16 + uWarm * (0.42 - 0.12 * N.y);
}
void frame(out vec3 P, out vec3 N, out vec3 V){ P = vW; P.y *= uSide; N = normalize(vN); N.y *= uSide; vec3 c = cameraPosition; c.y *= uSide; V = normalize(c - P); if (dot(N, V) < 0.0) N = -N; }
vec3 done(vec3 c){ return c * uDark + (hash12(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.011; }`;
const ROOM_VERT = /* glsl */`
attribute vec2 info; varying vec3 vW, vN; varying vec2 vUv, vInfo;
void main(){ vUv = uv; vInfo = info; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const STONE_FRAG = /* glsl */`
${LIGHT}
float outside(vec2 p){ // how far a point of the wall is from the niche beside it
  p.x = abs(p.x);
  if (p.y > ${NICHE.spring}) return length(p - vec2(0.0, ${NICHE.spring})) - ${NICHE.w};
  return length(max(vec2(p.x - ${NICHE.w}, ${NICHE.sill} - p.y), 0.0));
}
float glow(float d){ return exp(-d * 5.5) * 0.20 + exp(-d * 1.7) * 0.075; }
void main(){
  vec3 P, N, V; frame(P, N, V);
  float kind = vInfo.x, i = vInfo.y; vec3 col;
  float az = atan(P.x, -P.z), grain = fbm(vec2(az * 9.0, P.y * 2.2) + kind * 3.0), fine = vnoise(vec2(az * 160.0, P.y * 34.0)); if (kind > 2.5) { grain = fbm(P.xz * 6.0 + P.y * 4.0); fine = vnoise(P.xz * 70.0 + P.y * 50.0); }
  vec3 A = vec3(0.45, 0.435, 0.415) * (0.72 + 0.42 * grain + 0.08 * fine);                                  // honed grey limestone
  vec3 amb = ambient(P, N);
  if (kind < 0.5) { // wall
    float pw = 2.0 * ${R.toFixed(1)} * tan(uDa * 0.5), side = az < 0.0 ? -1.0 : 1.0;
    vec3 warm = vec3(0.0);
    if (i > -0.5) for (int k = -1; k <= 1; k++) { float d = outside(vUv - vec2(float(k) * pw, 0.0)); float below = vUv.y < ${NICHE.sill} ? 1.5 : 1.0; warm += nicheAt(i + float(k), side) * glow(d) * below; }
    else { float o = ${R.toFixed(1)} * (tan(${BACK}) + tan(uDa * 0.5)); warm = uNiche[0].rgb * glow(outside(vUv - vec2(o, 0.0))) + uNiche[int(uHalf * 2.0 - 0.5)].rgb * glow(outside(vUv + vec2(o, 0.0))); }
    col = A * (amb + warm);
    if (i > -0.5) { float d = outside(vUv); col += nicheAt(i, side) * exp(-d * 120.0) * 0.22; float j = pw * 0.5 - abs(vUv.x), w = fwidth(vUv.x) + 0.002; col *= 1.0 - 0.45 * smoothstep(w + 0.002, 0.0, j); }
    float course = abs(fract(P.y / 1.12 + 0.0001) - 0.5) * 2.0; col *= 1.0 - 0.30 * smoothstep(1.0 - (fwidth(P.y) + 0.002) * 1.8, 1.0, course);
    col *= 0.45 + 0.55 * smoothstep(0.0, 0.5, P.y); col *= 0.62 + 0.38 * smoothstep(${WALL}, ${WALL - 0.9}, P.y);
  } else if (kind < 1.5) { // inside a niche
    vec3 lit = i > -0.5 ? uNiche[int(i + 0.5)].rgb : vec3(0.0), D = i > -0.5 ? nicheDir(i) : vec3(0.0, 0.0, 1.0);
    vec3 S = D * ${(R + 0.13).toFixed(2)}; S.y = ${(NICHE.spring + NICHE.w - 0.03).toFixed(3)};
    vec3 L = S - P; float d2 = dot(L, L); float I = max(dot(N, L / sqrt(d2)) * 0.85 + 0.15, 0.0) / (0.10 + d2 * 2.6);
    float foot = 1.0;
    if (N.y > 0.7) { vec3 c = D * ${(R + NICHE.depth / 2).toFixed(3)}; float r = length(P.xz - c.xz); foot = 1.0 - 0.72 * exp(-r * r * 75.0); }
    col = A * 1.12 * (amb * 0.42 + lit * (I * 0.34 + 0.05)) * foot;
  } else if (kind < 2.5) { // dome, with light thrown up from the pool
    float r = length(P.xz); vec2 c = P.xz * 1.5; float t = uTime * 0.16;
    float n = abs(vnoise(c * 1.6 + vec2(t, -t * 0.7)) - vnoise(c * 1.9 + vec2(-t * 0.8, t) + 7.3)), net = pow(1.0 - clamp(n * 1.5, 0.0, 1.0), 3.0);
    col = A * 0.62 * amb + A * net * (uHor * 0.34 + uLight * 0.030) * smoothstep(5.0, 3.0, r) * smoothstep(0.9, 1.8, r) + A * uWarm * 0.55 * smoothstep(2.5, 5.0, r);
    col *= 1.0 - 0.5 * smoothstep(4.55, 5.02, r);
  } else { // smooth pale stone: pool rim, plinth, the edges of the opening
    vec3 Rf = reflect(-V, N); float F = 0.04 + 0.7 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
    col = A * 1.3 * amb + skyBase(vec3(Rf.x, abs(Rf.y), Rf.z)) * F;
    if (kind > 3.5) { vec3 E = vec3(0.0, ${TOP}, 0.0) - P; col += A * (uHor * 1.3 + uLight * 0.40) * max(N.y, 0.0) * exp(-dot(P.xz, P.xz) * 3.0) * smoothstep(0.5, 0.95, P.y); col *= 0.35 + 0.65 * smoothstep(-0.1, 0.7, P.y); }
  }
  gl_FragColor = vec4(done(col), 1.0);
}`;
const FLOOR_FRAG = /* glsl */`
uniform sampler2D uMirror; uniform vec2 uRes; uniform float uPlat; uniform vec4 uDrop[3];
${LIGHT}
vec4 mirror(vec2 uv, float lod){ return textureLod(uMirror, clamp(uv, 0.002, 0.998), lod); }
void main(){
  vec3 P, N, V; frame(P, N, V);
  vec2 uv = gl_FragCoord.xy / uRes; float r = length(P.xz), az = atan(P.x, -P.z), ndv = clamp(V.y, 0.0, 1.0); vec3 col;
  if (vInfo.x < 0.5) { // dark polished stone, laid in rings
    float ring = (r - ${(POOL + 0.16).toFixed(2)}) / 0.84, k = floor(ring), n = 18.0 + k * 6.0, a = (az / (2.0 * PI) + 0.5) * n + 0.5 * mod(k, 2.0), slab = hash12(vec2(floor(a), k + 3.0));
    float w = fwidth(P.x) + fwidth(P.z) + 0.0025, ja = min(fract(a), 1.0 - fract(a)) * 2.0 * PI * r / n, jr = min(fract(ring), 1.0 - fract(ring)) * 0.84;
    float joint = smoothstep(w, 0.0, min(ja, jr)) * min(1.0, 0.011 / w);
    vec3 A = vec3(0.150, 0.148, 0.150) * (0.72 + 0.36 * slab + 0.34 * fbm(P.xz * 3.1 + slab * 40.0)) * (1.0 - 0.55 * joint);
    vec3 light = ambient(P, N);
    float side = az < 0.0 ? -1.0 : 1.0, i0 = side < 0.0 ? floor((PI - ${BACK} + az) / uDa) : uHalf + floor((az - ${OPEN}) / uDa);
    for (float k = -2.0; k <= 2.0; k += 1.0) { vec3 lit = nicheAt(i0 + k, side); if (lit.r <= 0.0) continue; vec3 S = nicheDir(i0 + k) * ${(R + 0.1).toFixed(2)}; S.y = 1.85; vec3 L = S - P; float d2 = dot(L, L); light += lit * (L.y / sqrt(d2)) * 0.62 / (0.35 + d2 * 0.55) * smoothstep(${(R - 0.12).toFixed(2)}, ${(R - 0.7).toFixed(2)}, r); }
    float F = 0.055 + 0.62 * pow(1.0 - ndv, 3.4), l = 1.7 + 1.3 * fbm(P.xz * 1.7); vec2 q = vec2(0.0035, 0.007) * (1.0 + l);
    vec4 m = mirror(uv, l) * 0.36 + mirror(uv + q, l) * 0.16 + mirror(uv - q, l) * 0.16 + mirror(uv + vec2(-q.x, q.y), l) * 0.16 + mirror(uv + vec2(q.x, -q.y), l) * 0.16;
    vec3 Rf = reflect(-V, N), refl = m.rgb + (1.0 - m.a) * skyBase(Rf);
    col = A * light * (0.55 + 0.45 * smoothstep(${R.toFixed(1)}, ${(R - 0.5).toFixed(1)}, r)) + refl * (F + 0.05) * (1.0 - 0.6 * joint);
  } else { // the pool
    vec2 g = vec2(0.0), q = P.xz * 1.6 + uTime * 0.05; float e = 0.15, a0 = vnoise(q);
    g += vec2(vnoise(q + vec2(e, 0.0)) - a0, vnoise(q + vec2(0.0, e)) - a0) * 0.030;
    float glint = 0.0;
    for (int i = 0; i < 3; i++) { vec4 D = uDrop[i]; if (D.w <= 0.0) continue; vec2 v = P.xz - D.xy; float d = length(v) + 1e-3, x = d - D.z * 0.42, w = 0.07 + 0.09 * D.z, env = D.w * exp(-x * x / (w * w)) * exp(-D.z * 0.75); g += v / d * cos(x * 42.0 / (1.0 + D.z * 0.5)) * env * 0.16; glint += env; }
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); float F = 0.10 + 0.90 * pow(1.0 - clamp(dot(V, n), 0.0, 1.0), 3.0);
    vec4 m = mirror(uv + vec2(-g.x, g.y) * 0.9, 0.4); vec3 Rf = reflect(-V, n);
    vec3 refl = m.rgb + (1.0 - m.a) * skyBase(vec3(Rf.x, abs(Rf.y), Rf.z)) * 1.2;
    col = uZen * 0.30 + refl * (0.30 + 0.62 * F) + (uHor * 0.30 + uLight * 0.05) * glint * F * 2.0;
    col += (uLight * 0.10 + uHor * 0.18) * exp(-(${POOL.toFixed(2)} - r) * 9.0) * (0.35 + uPlat) + uLight * uPlat * 0.12 * exp(-r * r * 2.2);   // a little light under the rim
  }
  gl_FragColor = vec4(done(col), 1.0);
}`;
const AIR_FRAG = /* glsl */`
uniform vec3 uHor, uLight; uniform float uDark, uK, uPlat; varying vec2 vUv; varying vec3 vN, vW;
void main(){ vec3 V = normalize(cameraPosition - vW); float e = pow(abs(dot(normalize(vN), V)), 2.0); gl_FragColor = vec4((uHor * 0.9 + uLight * (0.22 + 0.3 * uPlat)) * e * uK * uDark * smoothstep(0.0, 0.35, vUv.y) * mix(0.35, 1.0, vUv.y), 1.0); }`;

// ------------------------------------------------------------------ small textures
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const texStone = (rnd) => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#87878a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 30, v = rnd() < 0.6 ? 0 : 255, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},${rnd() * 0.16})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  for (let i = 0; i < 5200; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${rnd() * 0.2})` : `rgba(255,250,240,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 1.4, 1.4); }
});
const texMote = () => canvasTex(32, 32, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const texClock = () => canvasTex(256, 256, (g, w) => { // it stopped at 3:33
  const c = w / 2, ray = (a, r0, r1, lw) => { g.lineWidth = lw; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); g.stroke(); };
  g.fillStyle = '#0d0e11'; g.fillRect(0, 0, w, w); g.strokeStyle = '#a99c86'; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) ray((i * P) / 6, i % 3 ? 104 : 92, 112, i % 3 ? 2 : 4);
  g.strokeStyle = '#e6d9c0'; ray((33 / 60) * P * 2, -18, 88, 4); ray((3.55 / 12) * P * 2, -14, 58, 7); g.fillStyle = '#e6d9c0'; g.beginPath(); g.arc(c, c, 7, 0, P * 2); g.fill();
});
/** Where metal in here gets its shine: one warm light above, tall soft windows all round, the lake low on one side. */
function studio(renderer) {
  const s = new THREE.Scene(), add = (geo, c, p, look = [0, 0, 0]) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide, toneMapped: false })); m.position.set(...p); m.lookAt(...look); s.add(m); };
  s.background = new THREE.Color(0.022, 0.024, 0.030);
  add(new THREE.CircleGeometry(2.6, 24), [9, 7.0, 4.6], [0, 5, 0]);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * P * 2 + 0.3; add(new THREE.PlaneGeometry(i % 2 ? 0.9 : 1.7, 4.4), i % 2 ? [2.6, 2.9, 3.5] : [3.4, 2.9, 2.2], [Math.sin(a) * 6, 2.0, Math.cos(a) * 6], [0, 1, 0]); }
  add(new THREE.PlaneGeometry(9, 1.6), [0.5, 0.66, 0.86], [0, 0.4, -7]);
  add(new THREE.PlaneGeometry(30, 30), [0.030, 0.027, 0.024], [0, -4, 0], [0, 0, 0.001]);
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture; pm.dispose(); renderer.setClearColor(cc, ca); return t;
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const at = (th, r, y = 0) => new THREE.Vector3(Math.sin(th) * r, y, -Math.cos(th) * r);

/** Collects the stonework into one mesh. info: which kind of stone, and which niche it belongs to. */
class Stone {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.info = []; }
  add(geo, m, kind, niche = -1) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes, v = new THREE.Vector3(), nm = m && new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i); if (m) v.applyMatrix4(m); this.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i); if (nm) v.applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z); this.uv.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0); this.info.push(kind, niche); }
  }
  /** The sides and back of a hole in the wall. pts: its outline, anticlockwise. */
  recess(pts, depth, m, niche) {
    const p = [], n = [], u = [];
    const N = pts.length, side = pts.map(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % N], l = Math.hypot(x1 - x0, y1 - y0) || 1; return [-(y1 - y0) / l, (x1 - x0) / l]; });
    const soft = (a, b) => (a[0] * b[0] + a[1] * b[1] > 0.9 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a); // round where the outline curves, crisp at its corners
    pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % N], n0 = soft(side[i], side[(i + N - 1) % N]), n1 = soft(side[i], side[(i + 1) % N]); for (const [x, y, z, k] of [[x0, y0, 0, n0], [x1, y1, 0, n1], [x1, y1, -depth, n1], [x0, y0, 0, n0], [x1, y1, -depth, n1], [x0, y0, -depth, n0]]) { p.push(x, y, z); n.push(k[0], k[1], 0); u.push(x, y); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); this.add(g, m, 1, niche);
    this.add(new THREE.ShapeGeometry(poly(pts)), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -depth)), 1, niche);
  }
  build() { const g = new THREE.BufferGeometry(); for (const [k, n, d] of [['position', 3, this.pos], ['normal', 3, this.nor], ['uv', 2, this.uv], ['info', 2, this.info]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, n)); return g; }
}

export class TrophyRoom {
  /** lake: the World whose water lies outside. earned(id) → when, or null. */
  constructor(renderer, { container, trophies, earned, lake, sound = {} }) {
    Object.assign(this, { renderer, container, earned, lake, sound });
    this.crown = trophies.find((t) => t.tier === 'platinum'); this.trophies = trophies; this.wall = trophies.filter((t) => t !== this.crown);
    this.half = Math.ceil(this.wall.length / 2); this.da = (P - BACK - OPEN) / this.half;
    this.camera = new THREE.PerspectiveCamera(58, 1.6, 0.05, 40); this.camera.rotation.order = 'YXZ';
    this.pos = new THREE.Vector2(); this.vel = new THREE.Vector2(); this.yaw = 0; this.pitch = 0; this.bob = 0; this.bobAmt = 0; this.time = 0;
    this.keys = new Set(); this.records = []; this.lights = new Float32Array(MAXN); this.drops = 0; this.nextDrop = 3; this.goal = null; this.pads = {};
    const on = (type, f, el = window) => ({ add: () => el.addEventListener(type, f), del: () => el.removeEventListener(type, f) });
    this.listeners = [on('keydown', (e) => this.keyDown(e)), on('keyup', (e) => this.keys.delete(e.code)), on('blur', () => { this.keys.clear(); this.drag = null; }), on('pointermove', (e) => this.pointerMove(e)), on('pointerup', (e) => this.pointerUp(e)), on('pointercancel', () => { this.drag = null; }), on('pointerdown', (e) => this.pointerDown(e), container)];
    this.build();
  }
  angle(i) { return i < this.half ? -(P - BACK - (i + 0.5) * this.da) : OPEN + (i - this.half + 0.5) * this.da; }

  // ---------------------------------------------------------------- public
  enter() {
    this.pos.set(0, R - 1.05); this.vel.set(0, 0); this.yaw = 0; this.pitch = 0; this.bobAmt = 0; this.goal = null; this.focus = null; this.since = 0; this.keys.clear(); this.drag = null; this.fillInfo(null);
    for (const p of navigator.getGamepads?.() || []) if (p) this.pads[p.index] = p.buttons.map((b) => b.pressed); // what is still held from the menu does nothing in here
    for (const r of this.records) { const at = this.earned(r.t.id) || null, state = at ? 'earned' : r.t.secret ? 'secret' : 'locked'; r.earnedAt = at; if (state !== r.state) this.applyState(r, state); }
    this.lights.fill(0); this.ui.count.textContent = `${this.records.filter((r) => r.earnedAt).length} of ${this.records.length}`;
    this.lake.setView('room'); this.placeCamera(); if (!this.active) { this.active = true; this.listeners.forEach((l) => l.add()); }
  }
  exit() { if (this.active) { this.active = false; this.listeners.forEach((l) => l.del()); this.keys.clear(); } }
  resize(w, h) {
    this.camera.aspect = w / Math.max(1, h); this.camera.fov = 58 + 16 * clamp((1.1 - this.camera.aspect) / 0.6, 0, 1); this.camera.updateProjectionMatrix(); this.w = w; this.h = h;
  }
  update(dt) {
    this.time += dt; this.since += dt;
    this.move(dt); this.placeCamera(); this.setFocus(this.pickFocus()); this.animate(dt); this.lake.update(dt);
  }
  render() {
    const r = this.renderer, size = r.getDrawingBufferSize(this.v2), rt = this.mirror, W = Math.max(2, size.x >> 1), H = Math.max(2, size.y >> 1);
    if (rt.width !== W || rt.height !== H) rt.setSize(W, H); this.U.uRes.value.copy(size);
    const te = r.toneMappingExposure; r.toneMappingExposure = 1.05; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    this.floor.visible = this.air.visible = this.motes.visible = false; this.U.uSide.value = -1; this.world.scale.y = -1; this.world.updateMatrixWorld(true);
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(this.scene, this.camera); r.setRenderTarget(null);
    this.floor.visible = this.air.visible = this.motes.visible = true; this.U.uSide.value = 1; this.world.scale.y = 1; this.world.updateMatrixWorld(true);
    this.air.visible = this.motes.visible = false; r.clear(); r.render(this.scene, this.camera);
    this.lake.now.bright = 1; this.lake.now.veil = 0; this.lake.U.uBright.value = 1; this.lake.U.uVeil.value = 0; this.lake.behind(this.camera, LIFT);
    this.air.visible = this.motes.visible = true; this.camera.layers.set(1); r.render(this.scene, this.camera); this.camera.layers.set(0);
    r.toneMapping = THREE.NoToneMapping; r.toneMappingExposure = te;
  }

  // ---------------------------------------------------------------- walking: sticks, keys, or a tap on where you want to be
  keyDown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Enter' || e.code === 'Space') { if (e.target?.closest?.('button')) return; e.preventDefault(); if (!e.repeat) this.step(1); return; }
    if (/^(Arrow|Page)/.test(e.code)) e.preventDefault();
    this.keys.add(e.code);
  }
  pointerDown(e) { if (e.button) return; this.drag = { x: e.clientX, y: e.clientY, far: 0, t: performance.now() }; }
  pointerMove(e) {
    const d = this.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.far += Math.abs(dx) + Math.abs(dy);
    if (d.far > 9) { const k = (e.pointerType === 'touch' ? 2.4 : 1.7) / Math.min(this.w, this.h); this.yaw -= dx * k; this.pitch = clamp(this.pitch - dy * k, -1, 0.95); if (this.goal) this.goal.yaw = null; }
  }
  pointerUp(e) { const d = this.drag; this.drag = null; if (d && d.far <= 9 && performance.now() - d.t < 500) this.tap(e.clientX, e.clientY); }
  tap(x, y) {
    const o = this.camera.position, d = this._v.set((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5).unproject(this.camera).sub(o).normalize();
    const flat = Math.hypot(d.x, d.z) || 1e-6, along = -(o.x * d.x + o.z * d.z) / flat, off = Math.abs(o.x * d.z - o.z * d.x) / flat, yAxis = o.y + (d.y * along) / flat;
    if (along > 0 && off < 0.45 && yAxis > 0 && yAxis < 1.75) return this.goCrown();
    const a = d.x * d.x + d.z * d.z, b = o.x * d.x + o.z * d.z, t = (-b + Math.sqrt(b * b - a * (o.x * o.x + o.z * o.z - R * R))) / a, tf = d.y < 0 ? -o.y / d.y : 1e9;
    if (t < tf) { const th = Math.atan2(o.x + d.x * t, -(o.z + d.z * t)), i = this.wall.findIndex((_, k) => Math.abs(wrap(th - this.angle(k))) < this.da / 2); if (i >= 0) return this.goNiche(i); if (Math.abs(th) < OPEN) this.go(th, R - NEAR_WALL, -th); return; }
    this.go(Math.atan2(o.x + d.x * tf, -(o.z + d.z * tf)), Math.hypot(o.x + d.x * tf, o.z + d.z * tf), null);
  }
  go(th, r, yaw) {
    this.goal = { th, r: clamp(r, POOL + 0.55, R - NEAR_WALL), yaw, t: 0 };
    if (calm.matches) { const p = at(th, this.goal.r); this.pos.set(p.x, p.z); if (yaw !== null) { this.yaw = yaw; this.pitch = -0.08; } this.goal = null; }
  }
  goNiche(i) { this.at = i; this.go(this.angle(i), R - 1.05, -this.angle(i)); }
  goCrown() { const th = Math.atan2(this.pos.x, -this.pos.y); this.at = -1; this.go(th, POOL + 0.62, P - th); }
  /** On to the next trophy along the wall, or the one before. */
  step(d) {
    const n = this.wall.length; let i = this.focus && !this.focus.isCrown ? this.records.indexOf(this.focus) : -1;
    if (this.goal && this.at >= 0) i = this.at; if (i < 0) { const th = Math.atan2(this.pos.x, -this.pos.y); if (Math.abs(th) > P - BACK * 3) i = d > 0 ? -1 : n; else { let best = 9; for (let k = 0; k < n; k++) { const a = Math.abs(wrap(th - this.angle(k))); if (a < best) { best = a; i = k; } } i -= d; } }
    this.goNiche((i + d + n) % n);
  }
  move(dt) {
    const k = this.keys, has = (...c) => (c.some((x) => k.has(x)) ? 1 : 0), dz = (v) => (Math.abs(v) < 0.18 ? 0 : (Math.sign(v) * (Math.abs(v) - 0.18)) / 0.82);
    let fwd = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'), side = has('KeyD') - has('KeyA'), turn = has('ArrowLeft', 'KeyQ') - has('ArrowRight', 'KeyE'), look = has('KeyR', 'PageUp') - has('KeyF', 'PageDown');
    for (const p of navigator.getGamepads?.() || []) {
      if (!p || !p.connected) continue; const b = p.buttons.map((x) => x.pressed), was = this.pads[p.index] || [], hit = (i) => b[i] && !was[i]; this.pads[p.index] = b;
      fwd += (b[12] ? 1 : 0) - (b[13] ? 1 : 0) - dz(p.axes[1] || 0); side += dz(p.axes[0] || 0); turn += (b[14] ? 1 : 0) - (b[15] ? 1 : 0) - dz(p.axes[2] || 0) * 1.15; look -= dz(p.axes[3] || 0);
      if (hit(0) || hit(5)) this.step(1); if (hit(4)) this.step(-1);
    }
    if (fwd || side || turn || look) this.goal = null;
    this.yaw += clamp(turn, -1.2, 1.2) * 1.9 * dt; this.pitch = clamp(this.pitch + clamp(look, -1, 1) * 1.2 * dt, -1, 0.95);
    fwd = clamp(fwd, -1, 1); side = clamp(side, -1, 1); const len = Math.max(1, Math.hypot(fwd, side)), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    let tx = ((-sy * fwd + cy * side) / len) * SPEED, tz = ((-cy * fwd - sy * side) / len) * SPEED;
    const g = this.goal;
    if (g) { // round the pool, never through it
      const r = this.pos.length(), th = Math.atan2(this.pos.x, -this.pos.y), da = wrap(g.th - th), dr = g.r - r, left = Math.hypot(da * r, dr), v = SPEED * 1.5 * Math.min(1, left * 1.8 + 0.06), ur = left ? dr / left : 0, ua = left ? (da * r) / left : 0;
      tx = (Math.sin(th) * ur + Math.cos(th) * ua) * v; tz = (-Math.cos(th) * ur + Math.sin(th) * ua) * v; g.t += dt;
      const face = left > 1.5 ? Math.atan2(-tx, -tz) : g.yaw; if (face !== null) { this.yaw += wrap(face - this.yaw) * damp(left > 1.5 ? 2.6 : 3.4, dt); this.pitch += (-0.07 - this.pitch) * damp(2.5, dt); }
      if ((left < 0.03 && (g.yaw === null || Math.abs(wrap(g.yaw - this.yaw)) < 0.01)) || g.t > 14) this.goal = null;
    }
    const a = damp(7, dt); this.vel.x += (tx - this.vel.x) * a; this.vel.y += (tz - this.vel.y) * a; this.pos.addScaledVector(this.vel, dt);
    const r = this.pos.length() || 1e-6, c = clamp(r, POOL + 0.5, R - NEAR_WALL); if (c !== r) this.pos.multiplyScalar(c / r);
    const speed = this.vel.length(); this.bob += dt * speed * 3.6; this.bobAmt += ((calm.matches ? 0 : Math.min(1, speed / SPEED)) - this.bobAmt) * damp(6, dt);
  }
  placeCamera() {
    const s = Math.sin(this.bob), sway = s * 0.010 * this.bobAmt;
    this.camera.position.set(this.pos.x + Math.cos(this.yaw) * sway, EYE - (1 - Math.abs(s)) * 0.022 * this.bobAmt, this.pos.y - Math.sin(this.yaw) * sway); this.camera.rotation.set(this.pitch, this.yaw, s * 0.004 * this.bobAmt); this.camera.updateMatrixWorld();
  }

  // ---------------------------------------------------------------- what you are looking at
  pickFocus() {
    const eye = this.camera.position, fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); let best = null, bs = Infinity;
    for (const r of this.records) {
      const dx = r.center.x - eye.x, dy = r.center.y - eye.y, dz = r.center.z - eye.z, h = Math.hypot(dx, dz), keep = r === this.focus; if (h > FOCUS_DIST * (keep ? 1.1 : 1)) continue;
      let s = (Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) / 0.27) ** 2 + ((Math.atan2(dy, h) - this.pitch) / 0.5) ** 2; if (s > (keep ? 1.4 : 1)) continue; s += (h / FOCUS_DIST) * 0.25 - (keep ? 0.15 : 0); if (s < bs) { bs = s; best = r; }
    }
    return best;
  }
  setFocus(r) { if (r === this.focus) return; this.focus = r; this.fillInfo(r); if (r) this.sound.focus?.(); }
  fillInfo(r) {
    const ui = this.ui; ui.info.classList.toggle('on', !!r); if (!r) return;
    const t = r.t, hidden = r.state === 'secret', d = new Date(r.earnedAt), when = !r.earnedAt ? 'not earned yet' : typeof r.earnedAt === 'number' && r.earnedAt > 1e11 && !isNaN(d) ? `earned ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'earned';
    ui.name.textContent = hidden ? 'Secret' : t.name; ui.desc.textContent = hidden ? 'You will know it when it happens.' : t.desc; ui.meta.textContent = `${TIERS[t.tier].label}${GAME_NAMES[t.game] ? `, ${GAME_NAMES[t.game]}` : ''}, ${when}`; ui.meta.style.color = r.earnedAt ? TIERS[t.tier].css : '';
  }

  animate(dt) {
    const f = this.focus, t = this.time, U = this.U, warm = this._c.setRGB(0, 0, 0);
    this.records.forEach((r, i) => {
      const want = r.isCrown ? 0 : (r.earnedAt ? 1 : 0.13) + (r === f ? (r.earnedAt ? 0.35 : 0.32) : 0), wait = 0.25 + Math.abs(i - this.half + 0.5) * 0.09; // on arrival the lights come up one after another, from the lake inward
      if (!r.isCrown) { if (this.since > wait) this.lights[i] += (want - this.lights[i]) * damp(want > this.lights[i] ? 3 : 5, dt); const l = this.lights[i], c = U.uNiche.value[i]; r.earnedAt ? c.set(1.00 * l, 0.79 * l, 0.54 * l, 1) : c.set(0.62 * l, 0.72 * l, 0.86 * l, 1); warm.r += c.x; warm.g += c.y; warm.b += c.z; }
      if (r === f && !calm.matches) r.spin += dt * 0.7; else if (r.isCrown && r.earnedAt && !calm.matches) r.spin += dt * 0.18; else r.spin += (Math.round(r.spin / (P * 2)) * P * 2 - r.spin) * damp(2.2, dt);
      r.body.rotation.y = r.spin;
    });
    U.uWarm.value.lerp(warm.multiplyScalar(0.55 / this.wall.length), damp(3, dt)); const up = Math.min(1, this.since / 1.4);
    for (const m of Object.values(this.mats.tier)) m.envMapIntensity = 0.25 + 0.85 * up;
    const fl = this.focusLight; if (f) { this._v.copy(this.camera.position).sub(f.center).setY(0).normalize().multiplyScalar(0.6).add(f.center); this._v.y += 0.12; if (fl.intensity < 0.02) fl.position.copy(this._v); else fl.position.lerp(this._v, damp(10, dt)); }
    fl.intensity += ((f ? (f.earnedAt ? 0.5 : 1.1) : 0) - fl.intensity) * damp(5, dt); fl.visible = fl.intensity > 0.01;
    this.pendulum.rotation.z = calm.matches ? 0.05 : Math.sin(t * P) * 0.10;
    // now and then a drop falls from the eye of the dome
    for (const D of U.uDrop.value) if (D.w > 0) { D.z += dt; if (D.z > 6) D.w = 0; }
    if ((this.nextDrop -= dt) < 0) { this.nextDrop = 7 + Math.random() * 9; const a = Math.random() * 6.3, r = 0.55 + Math.random() * 0.6; U.uDrop.value[this.drops++ % 3].set(Math.sin(a) * r, Math.cos(a) * r, 0, calm.matches ? 0.4 : 1); this.sound.drop?.(); }
    const pos = this.motes.geometry.attributes.position, d = this.motes.userData;
    for (let i = 0; i < pos.count; i++) { let y = pos.getY(i) - dt * d.speed[i]; if (y < 1.2) y = 4.2; pos.setY(i, y); pos.setX(i, d.x[i] * (0.5 + y * 0.18) + Math.sin(t * 0.3 + d.ph[i]) * 0.06); } pos.needsUpdate = true;
  }

  applyState(r, state) {
    r.state = state; const M = this.mats, mats = state === 'earned' ? { main: M.tier[r.t.tier], dark: M.dark, glow: M.glow, velvet: M.velvet } : { main: M.stone, dark: M.stoneDark, glow: M.stoneDark, velvet: M.stoneDark };
    for (const [ch, mesh] of Object.entries(r.meshes)) { mesh.material = mats[ch] || mats.main; mesh.visible = state !== 'secret'; } r.block.visible = state === 'secret'; // a secret is a stone nobody has cut yet
    r.center.copy(r.group.position); r.center.y += r.baseTop + (state === 'secret' ? 0.14 : r.height / 2); if (r.isCrown) this.U.uPlat.value = state === 'earned' ? 1 : 0;
  }

  // ---------------------------------------------------------------- build (once)
  build() {
    this._v = new THREE.Vector3(); this._c = new THREE.Color(); this.v2 = new THREE.Vector2();
    const rnd = rng(333), scene = (this.scene = new THREE.Scene()), world = (this.world = new THREE.Group()), L = this.lake.U, env = studio(this.renderer); scene.add(world);
    this.mirror = new THREE.WebGLRenderTarget(4, 4, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const U = (this.U = { uZen: L.uZen, uHor: L.uHor, uLight: L.uLight, uBandDir: L.uBandDir, uGlow: L.uGlow, uTime: L.uTime, uSide: { value: 1 }, uDark: { value: 1 }, uHalf: { value: this.half }, uDa: { value: this.da }, uWarm: { value: new THREE.Vector3() }, uNiche: { value: Array.from({ length: MAXN }, () => new THREE.Vector4()) }, uMirror: { value: this.mirror.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uPlat: { value: 0 }, uDrop: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uK: { value: 0.075 } });
    U.uWarm.value.lerp = function (c, a) { this.x += (c.r - this.x) * a; this.y += (c.g - this.y) * a; this.z += (c.b - this.z) * a; return this; };
    const mat = (frag, o = {}) => new THREE.ShaderMaterial({ vertexShader: ROOM_VERT, fragmentShader: frag, uniforms: U, side: THREE.DoubleSide, ...o });

    // ---- the wall, one facet per niche
    const S = new Stone(), face = (th, r = R) => new THREE.Matrix4().makeRotationY(-th).setPosition(at(th, r)), hw = R * Math.tan(this.da / 2), id = new THREE.Matrix4();
    const arch = [[-NICHE.w, NICHE.sill], [NICHE.w, NICHE.sill]]; for (let i = 0; i <= 32; i++) { const a = (i / 32) * P; arch.push([Math.cos(a) * NICHE.w, NICHE.spring + Math.sin(a) * NICHE.w]); }
    for (let i = 0; i < this.half * 2; i++) {
      const m = face(this.angle(i)), sh = poly([[-hw, 0], [hw, 0], [hw, WALL], [-hw, WALL]]), used = i < this.wall.length;
      if (used) { sh.holes.push(new THREE.Path(arch.map(([x, y]) => new THREE.Vector2(x, y)))); S.recess(arch, NICHE.depth, m, i); } S.add(new THREE.ShapeGeometry(sh, 4), m, 0, used ? i : -1);
    }
    const bw = R * Math.tan(BACK), back = face(P), bs = poly([[-bw, 0], [bw, 0], [bw, WALL], [-bw, WALL]]), slot = [[-0.12, 0.86], [0.12, 0.86], [0.12, 1.62], [-0.12, 1.62]]; bs.holes.push(new THREE.Path(slot.map(([x, y]) => new THREE.Vector2(x, y)))); S.recess(slot, 0.16, back, -1); S.add(new THREE.ShapeGeometry(bs), back, 0, -1);
    // the opening: its two edges, and the beam over it
    for (const s of [-1, 1]) { const p = at(s * OPEN, R + 0.3, WALL / 2); S.add(new THREE.PlaneGeometry(0.62, WALL), new THREE.Matrix4().makeRotationY(-s * OPEN - s * P / 2).setPosition(p), 3); S.add(cyl(0.035, 0.035, WALL, 10), new THREE.Matrix4().makeTranslation(...at(s * OPEN, R - 0.01, WALL / 2)), 3); }
    const beam = new THREE.CylinderGeometry(R * 1.003, R * 1.003, 0.42, 14, 1, true, P - OPEN - 0.01, OPEN * 2 + 0.02); S.add(beam, id.clone().makeTranslation(0, WALL - 0.21, 0), 3);
    const under = new THREE.RingGeometry(R, R + 0.6, 14, 1, P / 2 - OPEN - 0.01, OPEN * 2 + 0.02); S.add(under, new THREE.Matrix4().makeRotationX(-P / 2).setPosition(0, WALL - 0.42, 0), 3);
    // the dome, open to the sky
    const prof = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * (P / 2); prof.push([EYE_R + (R * 1.004 - EYE_R) * Math.cos(a), WALL + (TOP - WALL) * Math.sin(a)]); } S.add(lathe(prof, 72), id, 2);
    S.add(lathe([[EYE_R, TOP], [EYE_R - 0.05, TOP + 0.04], [EYE_R - 0.05, TOP + 0.34]], 56), id, 3); S.add(lathe([[R * 0.999, WALL - 0.05], [R - 0.05, WALL - 0.03], [R - 0.05, WALL + 0.02], [R * 0.999, WALL + 0.05]], 72), id, 3);
    // the pool's rim and the plinth in the middle
    S.add(lathe([[POOL, -0.12], [POOL, 0.035], [POOL + 0.012, 0.05], [POOL + 0.15, 0.05], [POOL + 0.162, 0.038], [POOL + 0.162, 0]], 84), id, 3);
    S.add(lathe([[0.42, -0.1], [0.40, -0.03], [0.25, 0.10], [0.21, 0.42], [0.23, 0.76], [0.30, 0.86], [0.30, 0.895], [0.292, 0.905], [0.0005, 0.905]], 48), id, 4);
    this.stone = new THREE.Mesh(S.build(), mat(STONE_FRAG)); this.stone.frustumCulled = false; world.add(this.stone);
    const F = new Stone(); F.add(new THREE.RingGeometry(POOL + 0.1, R + 0.62, 96, 1), new THREE.Matrix4().makeRotationX(-P / 2), 0); F.add(new THREE.CircleGeometry(POOL + 0.02, 64), new THREE.Matrix4().makeRotationX(-P / 2).setPosition(0, -0.05, 0), 1);
    this.floor = new THREE.Mesh(F.build(), mat(FLOOR_FRAG)); this.floor.frustumCulled = false; world.add(this.floor);

    // ---- light standing in the air over the plinth, and dust in it
    this.air = new THREE.Mesh(new THREE.CylinderGeometry(EYE_R * 0.86, 0.42, TOP - 0.9, 40, 1, true), mat(AIR_FRAG, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.air.position.y = (TOP + 0.9) / 2; this.air.layers.set(1);
    this.air.geometry.setAttribute('info', new THREE.BufferAttribute(new Float32Array(this.air.geometry.attributes.position.count * 2), 2)); world.add(this.air);
    const N = 80, mp = new Float32Array(N * 3), md = { x: [], ph: [], speed: [] }; for (let i = 0; i < N; i++) { const a = rnd() * P * 2, rr = Math.sqrt(rnd()) * 0.7; md.x.push(Math.cos(a) * rr); md.ph.push(rnd() * 6.28); md.speed.push(0.012 + rnd() * 0.03); mp.set([md.x[i], 1.2 + rnd() * 3, Math.sin(a) * rr], i * 3); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); this.motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: 0xe8e2d6, size: 0.017, map: texMote(), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); this.motes.userData = md; this.motes.frustumCulled = false; this.motes.layers.set(1); world.add(this.motes);

    // ---- materials of the trophies
    const st = texStone(rnd); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(3, 3);
    const std = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o }), tier = {}; for (const [k, t] of Object.entries(TIERS)) tier[k] = std({ color: t.color, metalness: 1, roughness: t.rough });
    this.mats = { tier, dark: std({ color: 0x0b0a0c, metalness: 0.3, roughness: 0.25, envMapIntensity: 0.7 }), glow: new THREE.MeshBasicMaterial({ color: 0xffb060, toneMapped: false }), velvet: std({ color: 0x3a0c12, roughness: 0.95, envMapIntensity: 0.6 }), stone: std({ color: 0x9a9da2, map: st, roughness: 0.95, envMapIntensity: 0.36 }), stoneDark: std({ color: 0x4c4e52, map: st, roughness: 0.95, envMapIntensity: 0.3 }), base: std({ color: 0x1a1a1d, metalness: 0.1, roughness: 0.35, envMapIntensity: 0.45 }) };
    const M = this.mats;

    // ---- names of the games, cut into the wall over their trophies
    let from = 0; const GOLD = new THREE.Color(0x8f8677);
    for (let i = 1; i <= this.wall.length; i++) {
      if (i < this.wall.length && this.wall[i].game === this.wall[from].game && i !== this.half) continue;
      const name = GAME_NAMES[this.wall[from].game] || 'LIMITLESS', mid = (this.angle(from) + this.angle(i - 1)) / 2, W = 1024, H = 72; if (!(i - from === 1 && from > 0 && this.wall[from - 1].game === this.wall[from].game)) {
        let used = 0; const tx = canvasTex(W, H, (g) => { g.font = '44px Optima, Candara, "Segoe UI", sans-serif'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; const gap = 15; used = [...name].reduce((s, c) => s + g.measureText(c).width + gap, -gap); let x = (W - used) / 2; for (const c of name) { g.fillText(c, x, H / 2 + 2); x += g.measureText(c).width + gap; } });
        const arc = 0.52, rr = R * 0.997, geo = new THREE.CylinderGeometry(rr, rr, (arc * rr * H) / W, 24, 1, true, P - mid - arc / 2, arc), uv = geo.attributes.uv;
        for (let j = 0; j < uv.count; j++) uv.setX(j, 1 - uv.getX(j)); // read from inside
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tx, color: GOLD, transparent: true, side: THREE.BackSide, depthWrite: false, toneMapped: false })); m.position.y = 2.36; world.add(m);
      }
      from = i;
    }

    // ---- the clock that stopped, its pendulum still swinging
    const brass = std({ color: 0xb08d4e, metalness: 1, roughness: 0.36, envMapIntensity: 0.7 }), put = (o, x, y, z) => { o.position.copy(this._v.set(x, y, z).applyMatrix4(back)); o.quaternion.setFromRotationMatrix(back); world.add(o); return o; };
    put(new THREE.Mesh(new THREE.CircleGeometry(0.235, 48), new THREE.MeshBasicMaterial({ map: texClock(), color: 0xb8b8b8, toneMapped: false })), 0, 1.98, 0.012); put(new THREE.Mesh(tor(0.24, 0.011, 10, 60), brass), 0, 1.98, 0.012);
    const holder = put(new THREE.Group(), 0, 1.60, -0.08); this.pendulum = new THREE.Mesh(new Kit().add(box(0.009, 0.52, 0.005), { p: [0, -0.26, 0] }).add(cyl(0.052, 0.052, 0.012, 28), { p: [0, -0.54, 0], r: [P / 2, 0, 0] }).merged(), brass); holder.add(this.pendulum);

    // ---- the trophies themselves
    const cache = {}, shapeGeo = (name, fit) => (cache[name + fit.w] ||= (() => { const kit = new Kit(); (SHAPES[name] || SHAPES.cup)(kit); return kit.build(fit === FIT ? SHAPE_FIT[name] || fit : fit); })());
    const block = new Kit().add(new THREE.BoxGeometry(0.2, 0.3, 0.17, 3, 4, 3), { p: [0, 0.15, 0], deform: (v) => { const n = Math.sin(v.x * 71 + v.y * 37 + v.z * 53) * 0.5 + Math.sin(v.y * 91 - v.z * 41) * 0.5; if (v.y > -0.14) { v.x += n * 0.011; v.z += n * 0.009; v.y += n * 0.007; } }, flat: true }).merged();
    const base = lathe([[0.125, 0], [0.125, 0.018], [0.119, 0.026], [0.0005, 0.026]], 40);
    this.wall.concat(this.crown || []).forEach((t, i) => {
      const isCrown = t === this.crown, group = new THREE.Group(), th = isCrown ? P : this.angle(i); group.position.copy(isCrown ? this._v.set(0, 0.905, 0) : at(th, R + NICHE.depth / 2, NICHE.sill)); group.rotation.y = isCrown ? 0 : -th; world.add(group);
      if (!isCrown) group.add(new THREE.Mesh(base, M.base)); const baseTop = isCrown ? 0.06 : 0.026, body = new THREE.Group(); body.position.y = baseTop; group.add(body);
      const shape = shapeGeo(t.shape, isCrown ? CROWN_FIT : FIT), meshes = {}; for (const [ch, g] of Object.entries(shape.geos)) body.add((meshes[ch] = new THREE.Mesh(g, M.stone)));
      const b = new THREE.Mesh(block, M.stone); b.visible = false; body.add(b); this.records.push({ t, group, body, meshes, block: b, baseTop, height: shape.height, center: new THREE.Vector3(), spin: 0, state: null, isCrown, earnedAt: null });
    });
    scene.add(new THREE.HemisphereLight(0x9fb0c4, 0x2a2622, 0.35)); this.focusLight = new THREE.PointLight(0xfff0dc, 0, 1.8, 2); scene.add(this.focusLight);

    this.container.innerHTML = '<p class="tr-count"></p><div class="caption tr-info" aria-live="polite"><h1></h1><p class="tr-desc"></p><p class="tr-meta"></p></div>';
    const q = (s) => this.container.querySelector(s); this.ui = { count: q('.tr-count'), info: q('.tr-info'), name: q('h1'), desc: q('.tr-desc'), meta: q('.tr-meta') };
    for (const state of ['earned', 'locked']) { for (const r of this.records) this.applyState(r, state); try { this.renderer.compile(scene, this.camera); } catch (e) { /* only a warm-up */ } } for (const r of this.records) r.state = null;
  }
}
