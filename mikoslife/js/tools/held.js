// ============================================================================
//  What Miko holds (2026-12-14, the owner: "show animations of all the tools miko has ... revamp all tool animations and models, make it
//  very asmr friendly and aesthetic"). One place for the tools as things in her mouth or between her paws:
//  - The models: small, low-poly, one palette (cream, ink, brass, rust, teal, maple), each tool one merged mesh, vertex colours, one shared
//    Lambert material: one draw per thing in her mouth, built once the first time it's needed, never per frame.
//  - Held in the mouth (D.jaw, the bite a little behind the canines): rigid ones set in the bite (the recorder at the lips, the telescope,
//    the phone, the board crosswise like a stick, the frisbee by its rim); hanging ones swing from it on a damped pendulum (the radio by
//    its handle, the lantern by its bail). Between the paws (the synth while she plays): the radio's dial pose (actors.js dog.toolWant).
//  - Out of the bag: a little toss up past her nose, a turn in the air, caught with a snap of the jaw and a nod. Put away: a turn of the
//    head to her side and it's gone. Used: each its own small move (a kick of a fore paw, a flick of the head for the frisbee, a nod for the
//    radio's knob, a lift of the lantern).
//  - The hook: actors.js updateDog calls dog.toolPose(dt, t) after poseMiko; every pose change here is laid over that frame only and taken
//    off after (queueMicrotask), the way miko.js does its own, so updateDog's eases never pile it up. Tools hang their own per-frame work
//    on onFrame(fn) (the board under her, the kite's string from the spool).
//  window.__mikoHeld: { H, SPEC, pulse, mouthWorld } for tests and tuning.
// ============================================================================
import { S, THREE } from '../core.js';
import { AU, recPlay } from '../audio.js';
import { D, dog } from '../actors.js';
import { inHand } from '../inventory.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------- the palette (one for every tool)
export const PAL = { CREAM: 0xf1ead8, BONE: 0xe9dcc0, INK: 0x23201c, BRASS: 0xc79a45, RUST: 0xc4543a, TEAL: 0x2f7f86, MAPLE: 0xd9b98a, WOOD: 0x8a5a36, STEEL: 0xaab0b8, SAGE: 0x8fa58a, AMBER: 0xffb45a, GRIP: 0x2b2a2e };
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
/* a model: put(geometry, colour, x, y, z, rx, ry, rz) as many times as it takes, merged into one geometry with its colours */
export function kit(fn) { const parts = [], C = new THREE.Color();
  const put = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { let h = g.index ? g.toNonIndexed() : g.clone(); g.dispose(); if (h.attributes.uv) h.deleteAttribute('uv'); if (h.attributes.uv1) h.deleteAttribute('uv1');
    if (!h.attributes.normal) h.computeVertexNormals(); h.rotateX(rx); h.rotateY(ry); h.rotateZ(rz); h.translate(x, y, z); C.set(c); const n = h.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } h.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(h); return h; };
  fn(put); const g = mergeGeometries(parts); parts.forEach(p => p.dispose()); g.computeBoundingSphere(); return g; }
const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const rbox = (x, y, z, r, s = 2) => new RoundedBoxGeometry(x, y, z, s, r);
const sph = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const tor = (r, t, a = 6, b = 16, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);
const H = Math.PI / 2, TAU = Math.PI * 2;

// ---------------------------------------------------------------- the models (each in its grip's frame: the bite at 0,0,0)
/* jaw: set in the bite (p, r); hang: swings from the bite on a pendulum (the model below the origin, L its length); paws: between the front
   paws (the dial pose); jaw: how far the mouth opens round it */
export const SPEC = {
  radio: { grip: 'hang', L: 0.06, jaw: 0.1, build: put => { const { RUST, INK, BRASS, AMBER, CREAM, STEEL } = PAL;
      put(tor(0.022, 0.0042, 6, 14, Math.PI), INK, 0, -0.022, 0, 0, 0, 0);/* the carry handle (the bite) */
      for (const s of [-1, 1]) put(cyl(0.004, 0.004, 0.01, 6), INK, s * 0.022, -0.027, 0);
      put(rbox(0.11, 0.064, 0.036, 0.008), RUST, 0, -0.064, 0);/* the body */
      for (const s of [-1, 1]) { put(cyl(0.017, 0.017, 0.004, 16), INK, s * 0.03, -0.068, 0.018, H); put(tor(0.017, 0.0022, 4, 16), BRASS, s * 0.03, -0.068, 0.0195); put(cyl(0.006, 0.006, 0.005, 10), STEEL, s * 0.03, -0.068, 0.019, H); }
      put(box(0.026, 0.012, 0.004), AMBER, 0, -0.05, 0.0185);/* the dial's little window */
      put(cyl(0.004, 0.004, 0.006, 8), CREAM, 0.0, -0.08, 0.019, H);
      put(cyl(0.0014, 0.0014, 0.07, 4), STEEL, 0.045, -0.006, -0.01, 0, 0, -0.3); put(sph(0.0035, 6, 4), INK, 0.055, 0.027, -0.01); } },
  lantern: { grip: 'hang', L: 0.05, s: 1.25, jaw: 0.08, build: put => { const { BRASS, INK, CREAM } = PAL;
      put(tor(0.016, 0.0018, 4, 14, Math.PI), INK, 0, -0.016, 0);/* the bail */
      put(cyl(0.004, 0.006, 0.008, 8), BRASS, 0, -0.02, 0); put(cyl(0.008, 0.026, 0.02, 12), BRASS, 0, -0.033, 0);/* the cap */
      put(cyl(0.027, 0.027, 0.004, 14), BRASS, 0, -0.044, 0);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; put(cyl(0.0018, 0.0018, 0.052, 4), BRASS, Math.cos(a) * 0.024, -0.072, Math.sin(a) * 0.024); }/* the four posts */
      put(cyl(0.028, 0.025, 0.006, 14), BRASS, 0, -0.1, 0); put(cyl(0.02, 0.016, 0.006, 12), INK, 0, -0.105, 0);
      put(cyl(0.0035, 0.0035, 0.01, 6), CREAM, 0, -0.088, 0); } },/* the wick's candle (the glass is its own glowing mesh, lantern.js) */
  recorder: { grip: 'jaw', p: [0, 0.006, 0.03], r: [-0.72, 0, 0], jaw: 0.1, build: put => { const { MAPLE, WOOD, INK } = PAL;
      put(cyl(0.0075, 0.0105, 0.035, 12), MAPLE, 0, -0.0175, 0);/* the beak */ put(box(0.008, 0.004, 0.003), INK, 0, -0.003, 0.004);/* its windway */
      put(box(0.006, 0.005, 0.002), INK, 0, -0.03, 0.0105);/* the window, the edge that sings */
      put(cyl(0.0122, 0.0122, 0.008, 12), WOOD, 0, -0.04, 0);/* the head joint's ring */
      put(cyl(0.0102, 0.0088, 0.14, 12), MAPLE, 0, -0.114, 0);
      put(cyl(0.0112, 0.0112, 0.006, 12), WOOD, 0, -0.186, 0); put(cyl(0.0098, 0.0132, 0.03, 12), MAPLE, 0, -0.204, 0);/* the foot, flared */
      for (let i = 0; i < 7; i++) put(cyl(0.0024, 0.0024, 0.002, 6), INK, 0, -0.06 - i * 0.017, 0.0096 - i * 0.0002, H);
      put(cyl(0.0024, 0.0024, 0.002, 6), INK, 0, -0.058, -0.0098, H); } },/* the thumb hole, behind */
  telescope: { grip: 'jaw', p: [0, 0.004, 0.002], r: [0, 0.15, 0], jaw: 0.14, build: put => { const { BRASS, INK, WOOD } = PAL;
      put(cyl(0.017, 0.017, 0.1, 14), BRASS, -0.02, 0, 0, 0, 0, H);/* the barrel */
      put(cyl(0.0175, 0.0175, 0.04, 14), WOOD, 0.0, 0, 0, 0, 0, H);/* its leather (the bite) */
      put(cyl(0.0205, 0.0185, 0.014, 14), BRASS, -0.072, 0, 0, 0, 0, H); put(cyl(0.017, 0.017, 0.002, 14), INK, -0.08, 0, 0, 0, 0, H);/* the objective's hood */
      put(cyl(0.0135, 0.0135, 0.04, 12), BRASS, 0.05, 0, 0, 0, 0, H); put(cyl(0.0105, 0.0105, 0.03, 12), BRASS, 0.083, 0, 0, 0, 0, H);/* the draws */
      put(cyl(0.0125, 0.0105, 0.008, 12), INK, 0.1, 0, 0, 0, 0, H);/* the eyepiece */
      for (const x of [0.031, 0.069]) put(cyl(0.0148, 0.0148, 0.003, 12), BRASS, x, 0, 0, 0, 0, H); } },
  synth: { grip: 'jaw', p: [0, -0.004, 0.004], r: [0.1, 0, 0], jaw: 0.12, paws: true, build: put => { const { CREAM, INK, BONE, RUST, TEAL, BRASS, SAGE, AMBER } = PAL;
      put(rbox(0.15, 0.062, 0.016, 0.005), CREAM, 0, -0.035, 0);/* the body: x across, y down from the bite, keys on +z */
      for (let i = 0; i < 8; i++) put(rbox(0.0158, 0.03, 0.004, 0.0012, 1), BONE, -0.0602 + i * 0.0172, -0.048, 0.008);
      for (const i of [0, 1, 3, 4, 5]) put(box(0.009, 0.017, 0.0045), INK, -0.0516 + i * 0.0172, -0.0405, 0.0094);/* the black keys */
      [RUST, TEAL, BRASS, SAGE].forEach((c, i) => put(cyl(0.0045, 0.0045, 0.004, 10), c, -0.06 + i * 0.013, -0.019, 0.008, H));
      put(box(0.03, 0.011, 0.003), AMBER, 0.022, -0.019, 0.0085); put(cyl(0.006, 0.006, 0.006, 12), INK, 0.056, -0.019, 0.008, H);
      put(box(0.02, 0.006, 0.004), INK, 0, -0.002, 0); } },/* the strap tab she bites */
  phone: { grip: 'jaw', p: [0, -0.006, 0.006], r: [0.1, 0, 0], jaw: 0.08, build: put => { const { CREAM, INK, RUST } = PAL;
      put(rbox(0.11, 0.054, 0.009, 0.006), CREAM, 0, -0.012, 0);/* the case */ put(rbox(0.1, 0.045, 0.002, 0.004, 1), 0x1c2230, 0, -0.012, 0.0046);/* the screen */
      put(cyl(0.006, 0.006, 0.003, 10), INK, -0.04, -0.0, -0.0055, H); put(cyl(0.002, 0.002, 0.004, 6), RUST, -0.03, 0.006, -0.005, H); } },
  ball: { grip: 'jaw', release: true, p: [0, -0.09, 0.1], r: [0, 0, 0], s: 0.75, jaw: 0.42, mesh: () => window.__mikoBall && window.__mikoBall.mesh && window.__mikoBall.mesh() },
  frisbee: { grip: 'jaw', release: true, p: [0, -0.02, 0.15], r: [0, 0, H], s: 0.85, jaw: 0.1, build: put => { const { RUST, CREAM } = PAL;
      const prof = [[0, 0.012], [0.05, 0.0115], [0.085, 0.009], [0.102, 0.005], [0.108, -0.002], [0.106, -0.008], [0.1, -0.01], [0.097, -0.004], [0.092, 0.004], [0.05, 0.006], [0, 0.0065]].map(([r, y]) => new THREE.Vector2(r, y));
      put(new THREE.LatheGeometry(prof, 24), RUST); put(new THREE.RingGeometry(0.05, 0.062, 24).rotateX(-H), CREAM, 0, 0.0121, 0); put(new THREE.RingGeometry(0.075, 0.08, 24).rotateX(-H), CREAM, 0, 0.0099, 0); } },
  skateboard: { grip: 'jaw', release: true, p: [0, -0.006, 0.075], r: [0, H, 0],/* (crosswise, flat, wheels down, bitten at the middle of its near edge) */ jaw: 0.1, mesh: () => window.__mikoSkate && window.__mikoSkate.carry && window.__mikoSkate.carry() },
  kite: { grip: 'jaw', release: true, p: [0.04, 0.0, 0.02], r: [1.0, H, 0],/* (folded along her cheek, the nose forward and up) */ jaw: 0.08, mesh: () => window.__mikoKite && window.__mikoKite.carry && window.__mikoKite.carry() },
  spool: { grip: 'jaw', p: [0, -0.002, 0.004], r: [0, 0, 0], jaw: 0.12, build: put => { const { MAPLE, WOOD, RUST } = PAL;
      put(cyl(0.012, 0.012, 0.07, 12), WOOD, 0, 0, 0, 0, 0, H); put(cyl(0.02, 0.02, 0.046, 14), 0xe8e2d4, 0, 0, 0, 0, 0, H);/* the wound string */
      for (const s of [-1, 1]) put(cyl(0.028, 0.028, 0.006, 16), MAPLE, s * 0.026, 0, 0, 0, 0, H); put(box(0.01, 0.004, 0.01), RUST, 0, 0.021, 0); } },
};
/* which model shows for a tool, now (null: nothing in her mouth: it's out in the world, up to her eye, or open) */
export const WHICH = {
  radio: () => dog.radioWant ? null : 'radio',/* (the dial open: it's between her paws, actors.js D.radioHeld) */
  lantern: () => 'lantern',
  recorder: () => 'recorder',
  telescope: () => S.scope ? null : 'telescope',
  synth: () => 'synth',
  phone: () => S.phone ? null : 'phone',
  ball: () => window.__mikoBall && window.__mikoBall.out ? null : 'ball',
  frisbee: () => window.__mikoFris && window.__mikoFris.out ? null : 'frisbee',
  skateboard: () => window.__mikoSkate && (window.__mikoSkate.on || window.__mikoSkate.k > 0) ? null : 'skateboard',
  kite: () => window.__mikoKite && (window.__mikoKite.on || window.__mikoKite.reel > 0) ? 'spool' : 'kite',
};
const ACTIVE_SHOWN = ['recorder', 'synth', 'kite', 'lantern'];/* (in use without being in hand, a quest's useItem: still in her mouth) */

// ---------------------------------------------------------------- the state
export const Hd = { id: null, key: null, m: null, k: 0, ph: 'none', t: 0, u: 0, useK: null, mouth: null, paws: null, bob: new THREE.Vector3(), bobP: new THREE.Vector3(), bobOn: false, frames: [], last: 0, hidden: false, tune: {} };
const MESH = new Map();
export function meshFor(key) { if (MESH.has(key)) return MESH.get(key); const sp = SPEC[key]; let m = null;
  if (sp.mesh) { const src = sp.mesh(); if (!src) return null; m = src.isMesh ? new THREE.Mesh(src.geometry, src.material) : src; }
  else m = new THREE.Mesh(kit(sp.build), MAT);
  m.userData.noFig = true; m.traverse(o => { o.userData.noFig = true; o.frustumCulled = false; }); m.name = 'held-' + key; m.visible = false; MESH.set(key, m); if (sp.extra) sp.extra(m); return m; }
function anchors() { if (Hd.mouth || !D.jaw || !D.legs) return !!Hd.mouth;
  const g = new THREE.Group(); g.name = 'held-mouth'; g.position.set(0, -0.004, 0.058); D.jaw.add(g); Hd.mouth = g;
  const p = new THREE.Group(); p.name = 'held-paws'; p.position.set(-0.026, -0.15, 0.022); D.legs[0].knee.add(p); Hd.paws = p; return true; }
export const onFrame = fn => { Hd.frames.push(fn); return () => { const i = Hd.frames.indexOf(fn); if (i >= 0) Hd.frames.splice(i, 1); }; };
/* a tool's use: its own small move, for d seconds (the frisbee's flick, the ball's kick, the radio's knob) */
/* back in her mouth at once (a catch, a pick-up: no toss) */
export function snapIn() { Hd.snap = true; }
export function pulse(id, d = 0.45) { Hd.useK = id; Hd.u = 1; Hd.ud = d; }
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
/* the bite in the world (the frisbee leaves from it and comes back to it; the ball drops from it) */
export function mouthWorld(v = new THREE.Vector3()) { if (!Hd.mouth) { v.set(dog.pos.x + Math.sin(dog.yaw) * 0.25, dog.pos.y + 0.42, dog.pos.z + Math.cos(dog.yaw) * 0.25); return v; } Hd.mouth.updateWorldMatrix(true, false); return Hd.mouth.getWorldPosition(v); }
export const heldNow = () => Hd.ph !== 'none' && Hd.m && Hd.m.visible ? Hd.key : null;

// ---------------------------------------------------------------- sound: soft, close, small (a rustle, a tock, a tuck)
function snd(kind) { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; const t = c.currentTime, out = AU.sfx || AU.master || c.destination;
  const nz = (f, q, vol, a, d, t0 = 0, type = 'bandpass') => { const n = c.createBufferSource(); n.buffer = AU.noise; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t + t0); g.gain.linearRampToValueAtTime(vol, t + t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t + t0 + a + d); n.connect(b); b.connect(g); g.connect(out); n.start(t + t0, Math.random() * 2); n.stop(t + t0 + a + d + 0.05); };
  const tk = (f, vol, d, t0 = 0) => { const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; o.type = 'sine'; o.frequency.setValueAtTime(f * 1.25, t + t0); o.frequency.exponentialRampToValueAtTime(f, t + t0 + 0.03);
    g.gain.setValueAtTime(0.0001, t + t0); g.gain.linearRampToValueAtTime(vol, t + t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + t0 + d); o.connect(lp); lp.connect(g); g.connect(out); o.start(t + t0); o.stop(t + t0 + d + 0.03); };
  /* (2026-12-21: real first, Kenney CC0: cloth as it comes out and goes away, a soft impact in the teeth; the made ones while they load) */
  if (kind === 'out' && recPlay('cloth', { vol: 0.06, vary: 0.06 })) return;
  if (kind === 'catch' && recPlay('sit', { vol: 0.07, rate: 1.4, vary: 0.06 })) return;
  if (kind === 'away' && recPlay('cloth', { vol: 0.05, rate: 0.92, vary: 0.06 })) { recPlay('sit', { vol: 0.035, rate: 1.25, at: 0.16, vary: 0.06 }); return; }
  if (kind === 'out') { nz(1800, 0.6, 0.035, 0.03, 0.16); nz(900, 0.8, 0.02, 0.02, 0.12, 0.08); }/* (fabric, as it comes out) */
  else if (kind === 'catch') { tk(210, 0.07, 0.09); nz(1200, 1.2, 0.02, 0.003, 0.05); }/* (a soft tock in the teeth) */
  else if (kind === 'away') { nz(1500, 0.6, 0.03, 0.04, 0.2); tk(170, 0.035, 0.08, 0.16); } }

// ---------------------------------------------------------------- each frame (dog.toolPose, actors.js, after poseMiko)
const ease = u => u * u * (3 - 2 * u), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const OV = []; const add = (o, k, d) => { if (!d) return; o[k] += d; OV.push(o, k, d); };
function want() { if (S.cine || S.waking || S.fly || window.__mikoFly || S.mikoFly || dog.ride || dog.curl > 0.3 || dog.lie > 0.4 || (window.__mikoDream && window.__mikoDream.active)) return null;
  let id = inHand(); if (!id) { const A = window.__mikoInv; if (A) for (const a of ACTIVE_SHOWN) if (A.isActive(a)) { id = a; break; } }
  const w = id && WHICH[id]; const key = w ? w() : null; return key ? { id, key } : null; }
function setMesh(key) { const m = meshFor(key); if (!m) return null; const sp = SPEC[key], par = sp.paws && Hd.pawsOn ? Hd.paws : Hd.mouth;
  if (m.parent !== par) par.add(m); Hd.m = m; Hd.key = key; Hd.bobOn = false; return m; }
function pose(dt, t) { if (!anchors()) return; const now = performance.now(); Hd.last = now; Hd.t += dt;
  const w = want(), cur = Hd.key, sp = cur && SPEC[cur];
  /* the synth in use: she sits up with it between her paws (the radio's dial pose) */
  const pawsWant = !!(w && w.key === 'synth' && window.__mikoSynth && window.__mikoSynth.out); dog.toolWant = pawsWant;
  if (Hd.pawsOn !== pawsWant && Hd.m && cur === 'synth') { Hd.pawsOn = pawsWant; (pawsWant ? Hd.paws : Hd.mouth).add(Hd.m); } else Hd.pawsOn = pawsWant;
  // what's in her mouth: going, coming, held
  if (Hd.ph === 'none') { if (w) { if (setMesh(w.key)) { Hd.ph = 'in'; Hd.k = Hd.snap ? 1 : 0; Hd.id = w.id; if (!Hd.snap) snd('out'); Hd.snap = false; } } }
  else if ((Hd.ph === 'held' || Hd.ph === 'in') && (!w || w.key !== cur) && sp.release && inHand() === Hd.id) { Hd.m.visible = false; Hd.m = null; Hd.key = null; Hd.ph = 'none'; }/* (let go into the world: the ball dropped, the frisbee thrown, the board set down: gone from her mouth at once) */
  else if (Hd.ph === 'held' || Hd.ph === 'in') { if (!w || w.key !== cur) { if (Hd.ph === 'held' || Hd.k > 0.5) { Hd.ph = 'out'; Hd.k = 1; snd('away'); } else { Hd.m.visible = false; Hd.ph = 'none'; } } }
  if (Hd.ph === 'in') { Hd.k = Math.min(1, Hd.k + dt / 0.55); if (Hd.k >= 1) Hd.ph = 'held'; }
  else if (Hd.ph === 'out') { Hd.k = Math.max(0, Hd.k - dt / 0.34); if (Hd.k <= 0) { Hd.m.visible = false; Hd.m = null; Hd.key = null; Hd.ph = 'none'; } }
  if (Hd.u > 0) Hd.u = Math.max(0, Hd.u - dt / (Hd.ud || 0.45));
  for (const f of Hd.frames) try { f(dt, t, add); } catch (e) { console.warn('[held]', e); }/* (first: the board lifts her before the mouth is placed) */
  if (Hd.m && Hd.ph !== 'none') place(dt, t);
  if (Hd.u > 0 && USE[Hd.useK] && !(Hd.m && Hd.ph !== 'none' && Hd.useK === Hd.id)) USE[Hd.useK]({ m: null, u: Hd.u, t, dt, k: 1, add, D, dog, ox: 0, oy: 0, oz: 0, rx: 0, ry: 0, rz: 0, sc: 1 });/* (a move that outlives the thing in her mouth: the frisbee's follow-through) */
  if (OV.length) { const L = OV.splice(0); queueMicrotask(() => { for (let i = 0; i < L.length; i += 3) L[i][L[i + 1]] -= L[i + 2]; }); } }
let caught = false;
function place(dt, t) { const m = Hd.m, key = Hd.key, sp = SPEC[key], tn = Hd.tune[key] || {}, P = tn.p || sp.p || [0, 0, 0], Rr = tn.r || sp.r || [0, 0, 0], inPaws = sp.paws && Hd.pawsOn;
  m.visible = !Hd.hidden; let k = Hd.k, sc = sp.s || 1, ox = 0, oy = 0, oz = 0, spin = 0;
  // the toss: up from her chest, a turn in the air past her nose, into the bite (k 0..1); put away: back down to her side, small
  if (Hd.ph === 'in') { const u = ease(k), a = 1 - u; ox = 0; oy = a * a * -0.12 + 2 * u * a * 0.16; oz = a * a * -0.12 + 2 * u * a * 0.05; spin = -a * TAU * (sp.grip === 'hang' ? 0 : 1); sc *= 0.35 + 0.65 * Math.min(1, k * 2.2);
    const open = k > 0.25 && k < 0.88 ? 0.3 : 0; add(D.jaw.rotation, 'x', open);/* (open for it, snapped shut on it) */
    if (k > 0.86 && !caught) { caught = true; snd('catch'); } if (k < 0.5) caught = false; }
  else if (Hd.ph === 'out') { const u = ease(1 - k); ox = u * 0.1; oy = -u * 0.1; oz = -u * 0.16; sc *= 1 - u * 0.85; add(D.neckBase.rotation, 'y', Math.sin(Math.PI * u) * 0.55); add(D.head.rotation, 'x', Math.sin(Math.PI * u) * 0.25); }
  if (Hd.ph === 'held' && Hd.heldSince !== m) { Hd.heldSince = m; Hd.caughtT = Hd.t; } if (Hd.ph !== 'held') Hd.heldSince = null;
  const nod = Hd.ph === 'held' ? Math.max(0, 1 - (Hd.t - Hd.caughtT) / 0.35) : 0;
  if (nod > 0) add(D.head.rotation, 'x', Math.sin(nod * Math.PI) * 0.12);/* (the little nod as it lands) */
  if (!inPaws) add(D.jaw.rotation, 'x', (sp.jaw || 0.08) * Math.min(1, k * 1.5));
  // the tool's own use, and its life while held
  const U = Hd.useK === Hd.id ? Hd.u : 0, Q = { m, u: U, t, dt, k, add, D, dog, ox: 0, oy: 0, oz: 0, rx: 0, ry: 0, rz: 0, sc: 1 };
  const fx = USE[Hd.id]; if (fx) fx(Q);
  if (inPaws) {/* the dial pose's grip: set square to her, a little tipped up to her eyes, whatever the paws do */
    m.position.set(0, 0.0, 0.0); m.scale.setScalar(sc * Q.sc); const par = m.parent; par.updateWorldMatrix(true, false); _q.setFromRotationMatrix(par.matrixWorld).invert();
    _q2.setFromEuler(_e.set(-0.95 + Q.rx, dog.yaw + Math.PI + Q.ry, Q.rz, 'YXZ')); m.quaternion.copy(_q.multiply(_q2)); return; }
  if (sp.grip === 'hang') { m.position.set(ox + Q.ox, oy + Q.oy, oz + Q.oz); m.scale.setScalar(sc * Q.sc); hang(m, sp, dt, Q); return; }
  m.position.set(P[0] + ox + Q.ox, P[1] + oy + Q.oy, P[2] + oz + Q.oz); m.rotation.set(Rr[0] + spin + Q.rx, Rr[1] + Q.ry, Rr[2] + Q.rz); m.scale.setScalar(sc * Q.sc); }
/* hanging from the bite: a damped pendulum in the world, so it swings as she trots and turns, and settles */
function hang(m, sp, dt, Q) { const par = m.parent; par.updateWorldMatrix(true, false); m.getWorldPosition(_v);/* (the grip) */ const L = sp.L || 0.05;
  if (!Hd.bobOn) { Hd.bob.set(_v.x, _v.y - L, _v.z); Hd.bobP.copy(Hd.bob); Hd.bobOn = true; }
  const d = Math.min(dt, 0.05); _w.copy(Hd.bob).sub(Hd.bobP).multiplyScalar(Math.exp(-d * 3.2)); Hd.bobP.copy(Hd.bob); Hd.bob.add(_w); Hd.bob.y -= 9.8 * d * d;
  if (Q.kick) Hd.bob.addScaledVector(Q.kick, d);/* (a use's little swing) */
  _w.copy(Hd.bob).sub(_v); const l = _w.length() || 1; _w.multiplyScalar(1 / l); if (_w.y > -0.2) { _w.y = -0.2; _w.normalize(); } Hd.bob.copy(_v).addScaledVector(_w, L);
  _y.copy(_w).negate();/* (the model's up: from the bob to the grip) */ _z.set(Math.sin(dog.yaw), 0, Math.cos(dog.yaw)); _z.addScaledVector(_y, -_z.dot(_y)).normalize(); _x.crossVectors(_y, _z);
  _m.makeBasis(_x, _y, _z); _q2.setFromRotationMatrix(_m); _q.setFromRotationMatrix(par.matrixWorld).invert(); m.quaternion.copy(_q.multiply(_q2)); }

// ---------------------------------------------------------------- each tool's use (Q: add offsets to the model, add() pose over this frame)
const _kk = new THREE.Vector3();
const USE = {
  radio: Q => { const on = window.__mikoInv && window.__mikoInv.isActive('radio'); if (on) { const b = Math.sin(Q.t * TAU * 1.6); Q.add(Q.D.head.rotation, 'x', b * 0.035); Q.add(Q.D.head.rotation, 'z', Math.sin(Q.t * TAU * 0.8) * 0.04); }/* (a little bob to it) */
    if (Q.u > 0) { Q.add(Q.D.head.rotation, 'x', Math.sin(Q.u * Math.PI) * 0.16); Q.kick = _kk.set(Math.sin(dog.yaw + 1.2), 0, Math.cos(dog.yaw + 1.2)).multiplyScalar(Q.u * 0.25); } },/* (the knob: a nod, and it swings) */
  lantern: Q => { if (Q.u > 0) { Q.add(Q.D.neck.rotation, 'x', -Math.sin(Q.u * Math.PI) * 0.3); Q.add(Q.D.head.rotation, 'x', Math.sin(Q.u * Math.PI) * 0.12); } },/* (lifted to light it) */
  recorder: Q => { const R = window.__mikoRecorder; if (!R) return; const b = R.blow ? 1 : 0; Hd.rb = lerp(Hd.rb || 0, b, Math.min(1, Q.dt * 8)); const n = R.note >= 0 ? R.note : 3;
    Hd.rn = lerp(Hd.rn ?? n, n, Math.min(1, Q.dt * 10)); Q.rx = Hd.rb * (0.12 - Hd.rn * 0.025);/* (the bell rises a little as the notes go up, the way a player's does) */ Q.rz = Math.sin(Q.t * 1.3) * 0.03 * (1 - Hd.rb);
    Q.add(Q.D.head.rotation, 'x', -Hd.rb * 0.12); if (R.note >= 0) Q.add(Q.D.head.rotation, 'z', Math.sin(Q.t * 5.1) * 0.012); },
  telescope: Q => { if (Q.u > 0) Q.add(Q.D.head.rotation, 'x', -Math.sin(Q.u * Math.PI) * 0.3); },
  synth: Q => { const Y = window.__mikoSynth; if (!Y) return; const n = Y.v ? Y.v.size : 0; if (n !== Hd.sn) { if (n > (Hd.sn || 0)) Hd.sp = 1; Hd.sn = n; } Hd.sp = Math.max(0, (Hd.sp || 0) - Q.dt * 5);
    Q.add(Q.D.head.rotation, 'x', Hd.sp * 0.08 + (n ? Math.sin(Q.t * 6) * 0.015 : 0)); Q.rx = -Hd.sp * 0.05; },
  phone: Q => {}, kite: Q => {}, skateboard: Q => {},
  ball: Q => { if (Q.u > 0) { const s = Math.sin(Q.u * Math.PI); Q.add(Q.D.head.rotation, 'x', s * 0.25); } },
  frisbee: Q => { if (Q.u > 0) { const u = 1 - Q.u, w = u < 0.45 ? -Math.sin(u / 0.45 * H) : -Math.cos((u - 0.45) / 0.55 * Math.PI); Q.add(Q.D.neckBase.rotation, 'y', w * 0.55); Q.add(Q.D.head.rotation, 'z', w * 0.2); } },
};
/* the ball's kick: a fore paw swung through it (laid over the pose this frame) */
export function pawKick(add, u) { if (!(u > 0) || !D.legs) return; const s = Math.sin(u * Math.PI); add(D.legs[0].hip.rotation, 'x', -0.9 * s); add(D.legs[0].knee.rotation, 'x', 0.5 * s); add(D.body.rotation, 'x', 0.05 * s); }
dog.toolPose = pose;
window.__mikoHeld = { Hd, SPEC, WHICH, pulse, mouthWorld, MESH, meshFor };
