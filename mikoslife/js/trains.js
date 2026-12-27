// ============================================================================
//  Trains on the Griffintown viaduct: a commuter set (locomotive + bi-level
//  coaches) rolls through about every 30 s, alternating direction — bright
//  headlights and ditch lights, a pool of light sliding along the ballast,
//  rows of warm lit windows, red marker lights on the last car.
// ============================================================================
import { THREE, scene, glowTex, PI, camera } from './core.js';
import { sfx, trainRumble } from './audio.js';
import { TRAINLINES } from './world.js';
import { mergeParts } from './boats.js';
import { PT_SND } from './porttrain.js';
import { emit as sigEmit } from './signals.js';/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") */

let route = null, trains = [], clock = 26, dirFlip = 1;
const V3 = THREE.Vector3;

// chain the City's track pieces into the longest route through the viaduct (end points within 4 m join up)
function buildRoute() {
  // the CN main line: Central Station → the Griffintown viaduct → Pointe-Saint-Charles (keep west of the Old Port lines)
  const L = TRAINLINES.filter(l => l.P.length > 1 && l.P.every(p => p[0] < 150));
  if (!L.length) return null;
  const start = L.filter(l => l.viaduct).sort((a, b) => b.len - a.len)[0] || L.sort((a, b) => b.len - a.len)[0];
  let pts = start.P.map((p, i) => [p[0], p[1], start.Y[i]]);
  const used = new Set([start]);
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 4;
  for (let grow = 0; grow < 8; grow++) {
    let best = null, bestEnd = 0, bestRev = false;
    for (const l of L) {
      if (used.has(l)) continue;
      const a = l.P[0], b = l.P[l.P.length - 1], head = pts[0], tail = pts[pts.length - 1];
      // only continue roughly straight on (no reversing onto a parallel track)
      const cand = [[tail, a, 1, false], [tail, b, 1, true], [head, b, 0, false], [head, a, 0, true]];
      for (const [end, p, e, rev] of cand) {
        if (!near(end, p)) continue;
        const ref = e ? pts[Math.max(0, pts.length - 4)] : pts[Math.min(pts.length - 1, 3)];
        const nxt = rev ? l.P[Math.max(0, l.P.length - 4)] : l.P[Math.min(l.P.length - 1, 3)];
        const d1 = [end[0] - ref[0], end[1] - ref[1]], d2 = [nxt[0] - p[0], nxt[1] - p[1]];
        const dot = (d1[0] * d2[0] + d1[1] * d2[1]) / (Math.hypot(...d1) * Math.hypot(...d2) + 1e-6);
        if (dot < 0.8) continue;
        if (!best || l.len > best.len) { best = l; bestEnd = e; bestRev = rev; }
      }
    }
    if (!best) break;
    used.add(best);
    let seg = best.P.map((p, i) => [p[0], p[1], best.Y[i]]);
    if (bestRev) seg.reverse();
    pts = bestEnd ? pts.concat(seg.slice(1)) : seg.slice(0, -1).concat(pts);
  }
  // arc length table
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, s, L: s[s.length - 1] };
}
function at(s, out) {
  const R = route; s = Math.max(0, Math.min(R.L, s));
  let lo = 0, hi = R.s.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.s[m] <= s) lo = m; else hi = m; }
  const t = (s - R.s[lo]) / Math.max(1e-6, R.s[hi] - R.s[lo]), a = R.pts[lo], b = R.pts[hi];
  return out.set(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, a[1] + (b[1] - a[1]) * t);
}

// ---- rolling stock (built once, shared by every train)
const BX = new THREE.BoxGeometry(1, 1, 1), CY = new THREE.CylinderGeometry(1, 1, 1, 12);
const box = (L, x, y, z, sx, sy, sz, c) => L.push({ g: BX, m: new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion(), new V3(sx, sy, sz)), c });
const wheel = (L, x, z) => L.push({ g: CY, m: new THREE.Matrix4().compose(new V3(x, 0.48, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, 0, 0)), new V3(0.46, 0.14, 0.46)), c: 0x1a1a1c });
function bogies(L, len) { for (const bz of [-len / 2 + 3, len / 2 - 3]) { box(L, 0, 0.62, bz, 2.4, 0.5, 3.2, 0x202024); for (const wz of [-1.1, 1.1]) for (const wx of [-0.75, 0.75]) wheel(L, wx, bz + wz); } }
function locoKit() {
  // diesel locomotive (local frame: length along +Z = forward, rails at y=0)
  const b = [], g = [], len = 21;
  bogies(b, len);
  box(b, 0, 1.3, 0, 3.0, 0.5, len, 0x18181c);                       // frame
  box(b, 0, 2.9, -1.6, 2.9, 2.8, len - 6, 0x22262e);                 // long hood
  box(b, 0, 3.1, len / 2 - 3.2, 3.1, 3.2, 4.4, 0x2a2e38);           // cab
  box(b, 0, 2.2, len / 2 - 0.5, 3.0, 1.8, 1.4, 0x22262e);           // nose
  box(b, 0, 2.6, len / 2 + 0.02, 3.02, 0.35, 0.1, 0xf0c020);         // yellow nose stripe
  for (const sd of [-1, 1]) box(b, sd * 1.46, 2.0, -1, 0.06, 0.25, len - 2, 0xf0c020); // side stripe
  box(b, 0, 4.8, len / 2 - 3.2, 3.0, 0.2, 4.2, 0x3a3e46);           // cab roof
  box(b, 0, 4.4, -4, 1.4, 0.4, 3.2, 0x2a2e36);                       // radiator / exhaust
  box(g, 0, 3.9, len / 2 - 0.95, 2.4, 0.9, 0.06, 0x8ab0d8);          // windscreen (faint glow)
  box(g, 0, 4.7, len / 2 - 1.0, 0.7, 0.32, 0.06, 0xffd890);           // number board
  return { body: mergeParts(b), glow: mergeParts(g), len };
}
function coachKit() {
  // bi-level commuter coach: two decks of windows, a dark band, doors
  const b = [], g = [], len = 25.9;
  bogies(b, len);
  box(b, 0, 1.15, 0, 3.0, 0.45, len - 0.4, 0x18181c);
  box(b, 0, 3.0, 0, 3.05, 3.4, len - 0.6, 0xd8dadc);                  // body
  box(b, 0, 4.85, 0, 2.7, 0.35, len - 1.2, 0xb8bcc2);                 // roof
  for (const sd of [-1, 1]) {
    box(b, sd * 1.53, 1.6, 0, 0.04, 0.5, len - 0.8, 0x1a1a1e);       // skirt band
    box(b, sd * 1.535, 4.35, 0, 0.04, 0.18, len - 0.8, 0x2ab0a0);     // exo-ish teal stripe
    for (const dz of [-len / 2 + 2.6, len / 2 - 2.6]) box(b, sd * 1.54, 2.6, dz, 0.04, 2.4, 1.3, 0x3a3e46); // doors
    for (const y of [2.35, 3.75]) for (let i = 0; i < 11; i++) {
      const z = -len / 2 + 4.6 + i * 1.65;
      if (Math.random() < 0.88) box(g, sd * 1.545, y, z, 0.03, 0.75, 1.25, Math.random() < 0.8 ? 0xffe2a8 : 0xfff2d8);
      else box(b, sd * 1.545, y, z, 0.03, 0.75, 1.25, 0x2a3040);
    }
  }
  return { body: mergeParts(b), glow: mergeParts(g), len };
}
let KIT = null;
const bodyM = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x15171c });
const glowM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const sprM = (c, o = 1) => new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,210,0.9)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

function makeTrain(nCoaches) {
  const cars = [];
  /* (each car's body and windows are drawn by the shared instanced sets, INST: two draws per kind for every train in view, not two per car;
     the group carries the car's place and its lights) */
  const add = (kit, flip) => { const g = new THREE.Group(); scene.add(g); g.visible = false; cars.push({ g, len: kit.len, kit }); return g; };
  const loco = add(KIT.loco, false);
  for (let i = 0; i < nCoaches; i++) add(KIT.coach, false);
  // headlight pair + ditch lights + the beam pool ahead on the ballast
  const lights = [];
  for (const [x, y, s, o] of [[0, 4.25, 3.4, 1], [-1.1, 1.9, 2.0, 0.9], [1.1, 1.9, 2.0, 0.9]]) { const sp = new THREE.Sprite(sprM(0xfff0d0, o)); sp.scale.set(s, s, s); sp.position.set(x, y, 10.6); loco.add(sp); lights.push(sp); }
  const flare = new THREE.Sprite(sprM(0xffe8c0, 0.35)); flare.scale.set(16, 16, 16); flare.position.set(0, 3.2, 12); loco.add(flare);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 26), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55, fog: false }));
  pool.rotation.x = -PI / 2; pool.position.set(0, 0.12, 24); loco.add(pool);
  // red markers on the last coach
  const last = cars[cars.length - 1].g;
  for (const x of [-1.1, 1.1]) { const sp = new THREE.Sprite(sprM(0xff2a1a, 0.95)); sp.scale.set(1.3, 1.3, 1.3); sp.position.set(x, 1.9, -13.1); last.add(sp); }
  return { cars, s: 0, dir: 1, speed: 16, active: false, honked: false, clk: 0, total: cars.reduce((a, c) => a + c.len + 0.8, 0) };
}

/* every car of every train as instances of its kit's body and windows (8 trains × 7 cars were 112 meshes; seen a kilometre off from the Old
   Port they were ~40 draw calls a frame): the same meshes and materials, placed each frame from the cars' groups */
let INST = null;
function instSets() { const mk = (geo, m, n) => { const im = new THREE.InstancedMesh(geo, m, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.matrixAutoUpdate = false; scene.add(im); return im; };
  INST = new Map(); for (const k of [KIT.loco, KIT.coach]) { const n = k === KIT.loco ? 8 : 48; INST.set(k, [mk(k.body, bodyM, n), mk(k.glow, glowM, n)]); } }
function instPlace() { const n = new Map(); for (const k of INST.keys()) n.set(k, 0);
  for (const t of trains) { if (!t.active) continue; for (const c of t.cars) { if (!c.g.visible) continue; c.g.updateMatrix(); const s = INST.get(c.kit), i = n.get(c.kit); if (i >= s[0].instanceMatrix.count) continue; s[0].setMatrixAt(i, c.g.matrix); s[1].setMatrixAt(i, c.g.matrix); n.set(c.kit, i + 1); } }
  for (const [k, s] of INST) { const i = n.get(k); for (const m of s) { if (i || m.count) m.instanceMatrix.needsUpdate = true; m.count = i; } } }
const _a = new V3(), _b = new V3(), _c = new V3();
export function updateTrains(dt) {
  if (!route) { if (!TRAINLINES.length) return; route = buildRoute(); if (!route || route.L < 150) { route = null; TRAINLINES.length = 0; return; } KIT = { loco: locoKit(), coach: coachKit() }; trains = Array.from({ length: 8 }, () => makeTrain(6)); instSets(); console.info('[trains] route', Math.round(route.L), 'm', route.pts[0].map(Math.round).join(','), '→', route.pts[route.pts.length - 1].map(Math.round).join(',')); }
  clock += dt;
  if (clock > 30) { const t = trains.find(q => !q.active); if (t) { clock = 0; dirFlip = -dirFlip; t.dir = dirFlip; t.active = true; t.speed = 14 + Math.random() * 5; t.s = t.dir > 0 ? -12 : route.L + 12; t.honked = false; t.clk = 0; } }
  let loud = 0, lpan = 0;
  for (const t of trains) {
    if (!t.active) continue;
    t.s += t.speed * t.dir * dt;
    let off = 0;
    for (const c of t.cars) {
      const sc = t.s - t.dir * (off + c.len / 2); off += c.len + 0.8;
      const inRoute = sc > c.len / 2 && sc < route.L - c.len / 2;
      c.g.visible = inRoute;
      if (!inRoute) continue;
      at(sc + t.dir * c.len * 0.4, _a); at(sc - t.dir * c.len * 0.4, _b);
      c.g.position.copy(_c.addVectors(_a, _b).multiplyScalar(0.5));
      c.g.rotation.set(0, Math.atan2(_a.x - _b.x, _a.z - _b.z), 0, 'YXZ');
      c.g.rotation.x = -Math.atan2(_a.y - _b.y, Math.hypot(_a.x - _b.x, _a.z - _b.z));
    }
    // sound: rumble by the nearest car, clacks at the rail joints, the horn as the train approaches (and once near)
    let nd = 1e9, np = null;
    for (const c of t.cars) { if (!c.g.visible) continue; const d = c.g.position.distanceTo(camera.position); if (d < nd) { nd = d; np = c.g.position; } }
    if (np) {
      const v = Math.max(0, 1 - nd / 170) ** 2;/* heard two or three streets off, no further */
      if (v > loud) { loud = v; const fw = new V3(); camera.getWorldDirection(fw); const dx = np.x - camera.position.x, dz = np.z - camera.position.z; lpan = Math.max(-1, Math.min(1, (dx * -fw.z + dz * fw.x) / (Math.hypot(dx, dz) + 0.1))) * 0.8; }
      t.clk += t.speed * dt; if (t.clk > 6.5) { t.clk = 0; if (nd < 120) sfx('clack', np.x, np.z); }
      if (!t.honked && nd < 200) { const lead = t.cars[0].g; if (lead.visible) { sfx('trainhorn', lead.position.x, lead.position.z); sigEmit('train', { x: lead.position.x, z: lead.position.z, phase: 'horn', loud: 1, range: 800, kind: 'viaduct', src: 'commuter train' }); t.honked = true; } }
    }
    // finished once the last car has left the route
    const tailS = t.s - t.dir * t.total;
    if ((t.dir > 0 && tailS > route.L + 5) || (t.dir < 0 && tailS < -5)) { t.active = false; t.cars.forEach(c => c.g.visible = false); }
  }
  instPlace();
  if (PT_SND.v > loud) { loud = PT_SND.v; lpan = PT_SND.pan; }/* (the Old Port train shares the one rumble loop) */
  trainRumble(loud, lpan);
}
