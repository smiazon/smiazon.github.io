// ============================================================================
//  The ten friends in 3D (2026-12-13, the owner: "i want these npcs to be 3d. its a sign of deeper understandment to those npcs").
//  Low-poly, built from a handful of shapes each (no files), one rig: body, head, legs, tail, ears. Each walks the way questdata.js
//  says it does: Bobo bounces and weaves, Pistache skips every fourth step, Sol freezes then darts, Colette head-bobs and hops into the
//  air, Augustin barely moves, Tico zips, Lin waddles and sits, Pique scurries and balls up when startled, Rémi scampers, Nonna lopes.
//  Modes (set by quests.js): home (wander a few metres round home), call (its own way of getting Miko's attention), face (talking),
//  lead (walks the route ahead of her and looks back), follow (trails her on her own path), wait (stands where told).
//  Never seen through a wall for long: far and out of sight, a friend catches up (warps behind Miko on her own trail).
//  Draw calls: only the friends within 90 m are shown, each ~15 parts.
// ============================================================================
import { THREE, S, scene, camera, angDiff, clamp, damp, SPH, BOX, CYL, CONE, HEMI, figFlat, groundAt } from './core.js';
import { heightAt } from './world.js';
import { dog, shadowAt } from './actors.js';
import { sfx } from './audio.js';
import { NPCS } from './questdata.js';

const MATS = new Map();
const mat = c => { const k = typeof c === 'number' ? c : new THREE.Color(c).getHex(); if (!MATS.has(k)) MATS.set(k, new THREE.MeshLambertMaterial({ color: k })); return MATS.get(k); };
const EYE = new THREE.MeshBasicMaterial({ color: 0x14110f }), GLINT = new THREE.MeshBasicMaterial({ color: 0xffffff });
function part(par, geo, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, typeof m === 'object' && m.isMaterial ? m : mat(m)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.frustumCulled = false; par.add(o); return o; }
const pivot = (par, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); par.add(p); return p; };
/* (2026-12-13, quests play pass: expressive eyes: a touch bigger, a big and a small glint, and a blink every few seconds) */
function eyes(h, x, y, z, r) { r *= 1.3; const L = h.userData.eyes || (h.userData.eyes = []); for (const s of [-1, 1]) { const e = pivot(h, s * x, y, z); part(e, SPH, EYE, 0, 0, 0, r, r * 1.08, r * 0.9);
  part(e, SPH, GLINT, s * r * 0.05 + r * 0.32, r * 0.38, r * 0.62, r * 0.34, r * 0.34, r * 0.34); part(e, SPH, GLINT, -r * 0.28, -r * 0.3, r * 0.72, r * 0.15, r * 0.15, r * 0.15); L.push(e); } }
function leg(par, x, y, z, len, w, c, foot) { const p = pivot(par, x, y, z); part(p, CYL, c, 0, -len / 2, 0, w, len, w); if (foot) part(p, SPH, foot, 0, -len, 0.01, w * 1.3, w * 0.8, w * 1.6); p.userData.len = len; return p; }

/* every species in a 1 m tall box, facing +z; the rig: R.body (bobs), R.head, R.legs [fl, fr, bl, br] or [l, r], R.tail, R.ears, R.wings */
const BUILD = {
  monkey(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.42, 0), face = 0xd9b48c;
    part(b, SPH, c, 0, 0.05, 0, 0.2, 0.24, 0.18, 0.25); part(b, SPH, face, 0, 0.02, 0.1, 0.13, 0.16, 0.08);
    const h = R.head = pivot(b, 0, 0.3, 0.05); part(h, SPH, c, 0, 0.07, 0, 0.16, 0.15, 0.15); part(h, SPH, face, 0, 0.05, 0.1, 0.12, 0.1, 0.08); eyes(h, 0.05, 0.09, 0.15, 0.022);
    for (const s of [-1, 1]) { const e = pivot(h, s * 0.15, 0.09, 0); part(e, SPH, face, 0, 0, 0, 0.06, 0.07, 0.025); R.ears.push(e); }
    R.legs.push(leg(b, -0.14, 0.12, 0.06, 0.42, 0.045, c, face), leg(b, 0.14, 0.12, 0.06, 0.42, 0.045, c, face), leg(b, -0.09, -0.12, -0.04, 0.3, 0.055, c, face), leg(b, 0.09, -0.12, -0.04, 0.3, 0.055, c, face));
    const t = R.tail = pivot(b, 0, -0.1, -0.16); for (let i = 0; i < 6; i++) part(t, SPH, c, 0, 0.04 * i + Math.sin(i * 0.6) * 0.02, -0.05 * i, 0.03, 0.03, 0.05); return R; },
  piglet(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.42, 0), dk = 0xe29a92;
    part(b, SPH, c, 0, 0.05, 0, 0.27, 0.25, 0.34);
    const h = R.head = pivot(b, 0, 0.12, 0.28); part(h, SPH, c, 0, 0.04, 0.02, 0.2, 0.19, 0.18); part(h, CYL, dk, 0, 0.0, 0.19, 0.08, 0.06, 0.08, Math.PI / 2); eyes(h, 0.08, 0.09, 0.15, 0.024);
    for (const s of [-1, 1]) { const e = pivot(h, s * 0.12, 0.19, 0.02); part(e, CONE, dk, 0, 0.05, 0, 0.06, 0.12, 0.03, 0.4, 0, s * -0.4); R.ears.push(e); }
    R.legs.push(leg(b, -0.13, -0.12, 0.17, 0.2, 0.05, c, dk), leg(b, 0.13, -0.12, 0.17, 0.2, 0.05, c, dk), leg(b, -0.13, -0.12, -0.17, 0.2, 0.05, c, dk), leg(b, 0.13, -0.12, -0.17, 0.2, 0.05, c, dk));
    const t = R.tail = pivot(b, 0, 0.1, -0.32); part(t, new THREE.TorusGeometry(0.04, 0.012, 5, 10, Math.PI * 1.6), dk, 0, 0, -0.03, 1, 1, 1, 0, Math.PI / 2, 0); return R; },
  iguana(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.2, 0), bel = 0xa9cf8a, sp = 0x3f7a3c;
    part(b, SPH, c, 0, 0, 0, 0.14, 0.11, 0.36);
    for (let i = 0; i < 6; i++) part(b, CONE, sp, 0, 0.1, 0.26 - i * 0.1, 0.02, 0.07, 0.02);
    const h = R.head = pivot(b, 0, 0.04, 0.34); part(h, SPH, c, 0, 0.02, 0.06, 0.09, 0.08, 0.13); part(h, SPH, bel, 0, -0.06, 0.03, 0.05, 0.07, 0.06); eyes(h, 0.075, 0.05, 0.08, 0.018);
    R.legs.push(leg(b, -0.14, -0.02, 0.2, 0.2, 0.035, c), leg(b, 0.14, -0.02, 0.2, 0.2, 0.035, c), leg(b, -0.14, -0.02, -0.18, 0.2, 0.035, c), leg(b, 0.14, -0.02, -0.18, 0.2, 0.035, c));
    for (const l of R.legs) l.rotation.z = (l.position.x > 0 ? -1 : 1) * 0.6;
    const t = R.tail = pivot(b, 0, 0, -0.34); for (let i = 0; i < 6; i++) part(t, CONE, i % 2 ? sp : c, 0, 0, -0.1 * i - 0.05, 0.06 - i * 0.008, 0.14, 0.06 - i * 0.008, -Math.PI / 2); return R; },
  pigeon(g, c) { const R = { legs: [], ears: [], wings: [] }, b = R.body = pivot(g, 0, 0.38, 0), neck = 0x5f8f7f;
    part(b, SPH, c, 0, 0, 0, 0.2, 0.2, 0.3, -0.3); part(b, SPH, neck, 0, 0.16, 0.14, 0.12, 0.13, 0.12);
    const h = R.head = pivot(b, 0, 0.3, 0.18); part(h, SPH, 0x8a90a4, 0, 0.02, 0, 0.11, 0.11, 0.12); part(h, CONE, 0x3a3a3a, 0, 0.0, 0.14, 0.025, 0.08, 0.025, Math.PI / 2); part(h, SPH, 0xf2f2f2, 0, 0.04, 0.1, 0.03, 0.02, 0.02); eyes(h, 0.07, 0.04, 0.05, 0.02);
    for (const s of [-1, 1]) { const w = pivot(b, s * 0.17, 0.06, 0); part(w, SPH, 0x7c8296, s * 0.1, 0, -0.08, 0.14, 0.03, 0.26); R.wings.push(w); }
    R.legs.push(leg(b, -0.06, -0.15, 0.02, 0.2, 0.02, 0xd8705a, 0xd8705a), leg(b, 0.06, -0.15, 0.02, 0.2, 0.02, 0xd8705a, 0xd8705a));
    const t = R.tail = pivot(b, 0, 0.02, -0.28); part(t, BOX, 0x52566a, 0, 0, -0.1, 0.16, 0.025, 0.2, 0.3); return R; },
  turtle(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.3, 0), skin = 0x8fa06a;
    part(b, HEMI, c, 0, -0.08, 0, 0.42, 0.55, 0.5); part(b, CYL, 0xc9b27a, 0, -0.09, 0, 0.42, 0.04, 0.5);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(b, HEMI, 0x46613a, Math.cos(a) * 0.22, 0.12, Math.sin(a) * 0.26, 0.1, 0.06, 0.1); } part(b, HEMI, 0x46613a, 0, 0.36, 0, 0.13, 0.1, 0.13);
    const h = R.head = pivot(b, 0, 0.0, 0.46); part(h, SPH, skin, 0, 0.04, 0.08, 0.12, 0.11, 0.15); eyes(h, 0.08, 0.08, 0.15, 0.022);
    R.legs.push(leg(b, -0.3, -0.06, 0.28, 0.18, 0.07, skin), leg(b, 0.3, -0.06, 0.28, 0.18, 0.07, skin), leg(b, -0.3, -0.06, -0.28, 0.18, 0.07, skin), leg(b, 0.3, -0.06, -0.28, 0.18, 0.07, skin));
    const t = R.tail = pivot(b, 0, -0.08, -0.48); part(t, CONE, skin, 0, 0, -0.05, 0.04, 0.12, 0.04, -Math.PI / 2); return R; },
  gecko(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.25, 0), dot = 0x7a4a1c;
    part(b, SPH, c, 0, 0, 0, 0.16, 0.12, 0.34); for (let i = 0; i < 4; i++) part(b, SPH, dot, (i % 2 ? 0.06 : -0.06), 0.1, 0.2 - i * 0.12, 0.035, 0.02, 0.035);
    const h = R.head = pivot(b, 0, 0.04, 0.32); part(h, SPH, c, 0, 0.03, 0.06, 0.15, 0.11, 0.15); eyes(h, 0.1, 0.09, 0.1, 0.05);
    R.legs.push(leg(b, -0.15, 0, 0.18, 0.2, 0.035, c, c), leg(b, 0.15, 0, 0.18, 0.2, 0.035, c, c), leg(b, -0.15, 0, -0.18, 0.2, 0.035, c, c), leg(b, 0.15, 0, -0.18, 0.2, 0.035, c, c));
    for (const l of R.legs) l.rotation.z = (l.position.x > 0 ? -1 : 1) * 0.7;
    const t = R.tail = pivot(b, 0, 0, -0.3); for (let i = 0; i < 5; i++) part(t, SPH, c, Math.sin(i) * 0.03, 0, -0.09 * i - 0.05, 0.07 - i * 0.011, 0.06 - i * 0.009, 0.08); return R; },
  panda(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.42, 0), k = 0x1e1c1c;
    part(b, SPH, c, 0, 0.04, 0, 0.3, 0.3, 0.36); part(b, SPH, k, 0, 0.12, 0.08, 0.31, 0.14, 0.2);
    const h = R.head = pivot(b, 0, 0.3, 0.26); part(h, SPH, c, 0, 0.04, 0, 0.22, 0.2, 0.2); part(h, SPH, 0xf6f4ee, 0, -0.01, 0.17, 0.09, 0.07, 0.06); part(h, SPH, k, 0, 0.02, 0.22, 0.03, 0.022, 0.02);
    for (const s of [-1, 1]) { part(h, SPH, k, s * 0.08, 0.07, 0.15, 0.06, 0.075, 0.04, 0, 0, s * 0.5); part(h, SPH, GLINT, s * 0.075, 0.08, 0.185, 0.018, 0.018, 0.012); const e = pivot(h, s * 0.17, 0.19, -0.02); part(e, SPH, k, 0, 0, 0, 0.07, 0.07, 0.04); R.ears.push(e); }
    R.legs.push(leg(b, -0.17, -0.12, 0.2, 0.26, 0.09, k, k), leg(b, 0.17, -0.12, 0.2, 0.26, 0.09, k, k), leg(b, -0.17, -0.12, -0.18, 0.26, 0.09, k, k), leg(b, 0.17, -0.12, -0.18, 0.26, 0.09, k, k));
    const t = R.tail = pivot(b, 0, 0.05, -0.35); part(t, SPH, c, 0, 0, 0, 0.06, 0.06, 0.05); return R; },
  hedgehog(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.42, 0), face = 0xe6cfa8, sp = 0x5a4430;
    part(b, SPH, face, 0, -0.06, 0.04, 0.3, 0.26, 0.36);
    const quills = []; for (let i = 0; i < 34; i++) { const u = i / 34, a = u * Math.PI * 7.3, el = 0.25 + 0.75 * ((i * 0.618) % 1); const x = Math.cos(a) * Math.cos(el) * 0.3, y = Math.sin(el) * 0.36 - 0.02, z = -0.06 + Math.sin(a) * Math.cos(el) * 0.36;
      const q = new THREE.ConeGeometry(0.04, 0.16, 4); q.translate(0, 0.08, 0); const d = new THREE.Vector3(x, y + 0.1, z - 0.06).normalize(); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); q.translate(x * 0.9, y * 0.9, z * 0.9 - 0.04); quills.push(q); }
    part(b, SPH, c, 0, 0.02, -0.06, 0.31, 0.3, 0.33); const qg = mergeGeo(quills); part(b, qg, sp, 0, 0, 0, 1, 1, 1);
    const h = R.head = pivot(b, 0, -0.04, 0.32); part(h, SPH, face, 0, 0, 0.04, 0.13, 0.12, 0.16); part(h, SPH, 0x1a1414, 0, -0.01, 0.2, 0.03, 0.03, 0.03); eyes(h, 0.07, 0.06, 0.1, 0.022);
    for (const s of [-1, 1]) { const e = pivot(h, s * 0.1, 0.1, -0.02); part(e, SPH, face, 0, 0, 0, 0.04, 0.05, 0.02); R.ears.push(e); }
    R.legs.push(leg(b, -0.12, -0.26, 0.15, 0.14, 0.04, face), leg(b, 0.12, -0.26, 0.15, 0.14, 0.04, face), leg(b, -0.12, -0.26, -0.15, 0.14, 0.04, face), leg(b, 0.12, -0.26, -0.15, 0.14, 0.04, face)); return R; },
  'raccoon kit'(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.42, 0), k = 0x2a2626, w = 0xe8e4dc;
    part(b, SPH, c, 0, 0.04, 0, 0.24, 0.24, 0.3);
    const h = R.head = pivot(b, 0, 0.22, 0.24); part(h, SPH, c, 0, 0.04, 0, 0.21, 0.18, 0.18); part(h, SPH, w, 0, 0.0, 0.14, 0.12, 0.08, 0.09); part(h, SPH, k, 0, 0.06, 0.14, 0.2, 0.05, 0.06); part(h, SPH, k, 0, 0.01, 0.23, 0.03, 0.025, 0.02);
    for (const s of [-1, 1]) { part(h, SPH, GLINT, s * 0.075, 0.075, 0.2, 0.016, 0.016, 0.01); const e = pivot(h, s * 0.13, 0.18, -0.02); part(e, CONE, c, 0, 0.04, 0, 0.07, 0.1, 0.03); part(e, CONE, w, 0, 0.035, 0.01, 0.04, 0.06, 0.02); R.ears.push(e); }
    R.legs.push(leg(b, -0.13, -0.1, 0.16, 0.22, 0.05, k, k), leg(b, 0.13, -0.1, 0.16, 0.22, 0.05, k, k), leg(b, -0.13, -0.1, -0.16, 0.22, 0.05, k, k), leg(b, 0.13, -0.1, -0.16, 0.22, 0.05, k, k));
    const t = R.tail = pivot(b, 0, 0.05, -0.28); for (let i = 0; i < 5; i++) part(t, SPH, i % 2 ? k : c, 0, 0.02 * i, -0.07 * i - 0.05, 0.09, 0.09, 0.06); return R; },
  otter(g, c) { const R = { legs: [], ears: [] }, b = R.body = pivot(g, 0, 0.3, 0), face = 0xd8c4a4;
    part(b, SPH, c, 0, 0.02, 0, 0.2, 0.2, 0.46); part(b, SPH, face, 0, -0.02, 0.18, 0.17, 0.16, 0.24);
    const h = R.head = pivot(b, 0, 0.18, 0.42); part(h, SPH, c, 0, 0.04, 0, 0.17, 0.15, 0.17); part(h, SPH, face, 0, 0.0, 0.12, 0.12, 0.09, 0.08); part(h, SPH, 0x1a1414, 0, 0.03, 0.19, 0.035, 0.025, 0.02); eyes(h, 0.075, 0.08, 0.12, 0.02);
    for (const s of [-1, 1]) { part(h, BOX, 0xf4efe6, s * 0.11, 0.0, 0.16, 0.12, 0.004, 0.004, 0, s * 0.3, 0); const e = pivot(h, s * 0.13, 0.12, -0.02); part(e, SPH, c, 0, 0, 0, 0.035, 0.035, 0.02); R.ears.push(e); }
    R.legs.push(leg(b, -0.14, -0.1, 0.26, 0.18, 0.05, c, c), leg(b, 0.14, -0.1, 0.26, 0.18, 0.05, c, c), leg(b, -0.14, -0.1, -0.24, 0.18, 0.055, c, c), leg(b, 0.14, -0.1, -0.24, 0.18, 0.055, c, c));
    const t = R.tail = pivot(b, 0, -0.02, -0.44); for (let i = 0; i < 4; i++) part(t, SPH, c, 0, -0.02 * i, -0.09 * i - 0.06, 0.09 - i * 0.018, 0.07 - i * 0.012, 0.1); return R; },
};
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
function make(n) { const g = new THREE.Group(), R = (BUILD[n.species] || BUILD.monkey)(g, n.colour); const s = (n.size || 0.5) * (GROW[n.species] || 1.85); g.scale.setScalar(s); g.visible = false; root.add(g);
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
  let by = Math.abs(sw) * st.bob * Math.min(1, walkK) * 1.5; if (st.skip && walkK > 0.2 && Math.floor(f.ph / Math.PI) % st.skip === 0) by += Math.abs(sw) * 0.08;
  const breathe = 1 + Math.sin(T * 2.4 + f.t) * 0.02 * (1 - Math.min(1, walkK)); R.body.scale.set(1, breathe, 1);
  R.body.position.y = R.body.userData.y0 + by - f.sit * 0.12; R.body.rotation.x = -f.sit * 0.45; R.body.rotation.z = st.roll ? Math.sin(f.ph) * st.roll * Math.min(1, walkK) : 0;
  if (st.undulate) R.body.rotation.x += Math.sin(f.ph * 2) * 0.08 * Math.min(1, walkK);
  if (st.sway) R.body.rotation.y = Math.sin(f.ph) * st.sway * Math.min(1, walkK);
  if (R.tail) { R.tail.rotation.y = Math.sin(T * (2 + walkK * 3) + f.t) * 0.35; R.tail.rotation.x = st.flier ? 0 : Math.sin(T * 1.3 + f.t) * 0.1 + (f.mode === 'face' || f.mode === 'call' ? -0.25 : 0); }
  if (R.wings) { const fl = f.air > 0.15 ? Math.sin(T * 28) * 1.1 : f.wave > 0 ? Math.sin(T * 18) * 0.6 : 0; R.wings[0].rotation.z = fl; R.wings[1].rotation.z = -fl; }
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
  const L = TRAIL[TRAIL.length - 1]; if (!S.indoor && (!L || Math.hypot(L[0] - dog.pos.x, L[1] - dog.pos.z) > 1.2)) { TRAIL.push([dog.pos.x, dog.pos.z, dog.pos.y]); if (TRAIL.length > 240) TRAIL.shift(); }
  if (S.indoor) return; const cx = camera.position.x, cz = camera.position.z;
  for (const f of FRIENDS.values()) { const near = Math.hypot(f.x - cx, f.z - cz) < 90 || f.mode !== 'home'; f.g.visible = near && Math.hypot(f.x - cx, f.z - cz) < 140 && !f.hide; if (!near) continue;/* (hide: in a bush, questplay's hide and seek) */
    f.look = 0; let w = want(f, dt);
    /* far and not in sight: catch up on her trail */
    if ((f.mode === 'follow' || f.mode === 'lead' || f.mode === 'face') && distMiko(f) > 28 && !onScreen(f)) { const b = behind(7); place(f.n.id, b[0], b[1], b[2]); w = null; }
    else if (f.mode === 'home' && Math.hypot(f.x - f.n.home[0], f.z - f.n.home[1]) > 30 && !onScreen(f)) { place(f.n.id, f.n.home[0], f.n.home[1]); w = null; }/* (gone home the short way, unseen) */
    let sp = 0; if (w) { const tx = w[0] - f.x, tz = w[1] - f.z, td = Math.hypot(tx, tz); if (td > 0.45) { const a = Math.atan2(tx, tz) + (f.st.weave ? Math.sin(T * 1.7 + f.t) * f.st.weave : 0); f.yaw += angDiff(f.yaw, a) * Math.min(1, dt * 6); sp = Math.min(w[2], td / Math.max(dt, 0.016)); } }
    else if (f.look > 0.5) { const a = Math.atan2(dog.pos.x - f.x, dog.pos.z - f.z); if (Math.abs(angDiff(f.yaw, a)) > 1.2) f.yaw += angDiff(f.yaw, a) * Math.min(1, dt * 2.5); }
    /* habits that change the pace: an iguana's freeze, a gecko's zip */
    if (f.st.freeze && sp > 0) { f.frz -= dt; if (f.frz < -1.4) f.frz = 0.7 + Math.random() * 0.6; if (f.frz > 0) sp = 0; else sp *= 1.6; }
    if (f.st.zip && sp > 0) { const z = (T * 1.6 + f.t) % 1; sp *= z < 0.55 ? 2.2 : 0; }
    f.v = damp(f.v, sp, sp > f.v ? 8 : 10, dt); f.x += Math.sin(f.yaw) * f.v * dt; f.z += Math.cos(f.yaw) * f.v * dt;
    f.y = floorOf(f.x, f.z, f.mode === 'follow' || f.mode === 'lead' || f.mode === 'face' ? Math.max(f.y, distMiko(f) < 5 ? dog.pos.y : -99) : f.y);
    /* sitting (Lin), a hop, the pigeon's flight */
    f.sit = damp(f.sit, f.st.sitter && f.v < 0.15 && (f.mode === 'face' || f.mode === 'call' || f.mode === 'home' || f.mode === 'wait') ? 1 : 0, 3, dt);
    if (f.st.flier) { const fly = f.mode === 'call' && distMiko(f) > 2.6 ? 3.5 : f.v > 2.2 ? 1.2 : 0; f.air = damp(f.air, fly, 2.5, dt); }
    else if (f.hop > 0) { f.hop -= dt; f.air = Math.sin(clamp(1 - f.hop / 0.35, 0, 1) * Math.PI) * 0.25 * f.s * 2; } else f.air = 0;
    if (f.st.roller) f.ball = damp(f.ball, dog.speed > 6 && distMiko(f) < 4 && f.mode === 'home' ? 1 : 0, 6, dt);
    f.wave = Math.max(0, f.wave - dt);
    /* steps, heard (she hears them before she sees them) */
    if (f.v > 0.2 && f.air < 0.1 && !f.hide && distMiko(f) < 8) { f.stepT -= dt * f.v / (f.st.stride * f.s * 1.6); if (f.stepT <= 0) { f.stepT = 1; stepSound(f); } }
    if (!R0.has(f)) { R0.add(f); f.R.body.userData.y0 = f.R.body.position.y; f.R.head.userData.z0 = f.R.head.position.z; }
    animate(f, dt, T); if (f.g.visible && !f.hide) shadowAt(f.x, f.y, f.z, f.s * 0.6, f.s * 0.8, f.yaw); }
}
const R0 = new Set();
export function disposeFriends() { if (!root) return; scene.remove(root); root.traverse(o => { if (o.isMesh && o.geometry && ![SPH, BOX, CYL, CONE, HEMI].includes(o.geometry)) o.geometry.dispose(); }); root = null; FRIENDS.clear(); }
