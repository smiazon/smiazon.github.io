// ============================================================================
//  Level crossings on the Old Port line (2026-11-30): where a street meets the port train's rails, a classic crossing on the right-hand
//  kerb of each approach: a galvanised post, the white crossbuck (PASSAGE À NIVEAU / RAILWAY CROSSING), a pair of red lamps on a crossarm,
//  the bell on top, a signal cabinet, and a red-and-white striped arm with small red lamps along it. A footpath crossing gets the post,
//  crossbuck and lamps, no arm.
//  Driven by the port train (porttrain.js PT): about 25 s (130 m) before the train reaches a crossing its lamps flash in turn and the bell
//  rings; 3 s on, the arms come down over 6 s; they stay down while any car is over the crossing, then rise over 6 s and the lamps and
//  bell stop. Cars stop short of a lowered arm (world.js XSTOP, actors.js); the arm is solid while down only.
//  Draws: 4 in all (the posts and cabinets merged, the arms instanced, the lenses instanced, the glows instanced).
//  window.__xing: list() where they are, info() their state.
// ============================================================================
import { THREE, scene, camera, PI, addObb, glowTex, uTime } from './core.js';
import { XINGS, XSTOP, heightAt, onTrack } from './world.js';
import { PT } from './porttrain.js';
import { sfx } from './audio.js';
import { TOD } from './daytime.js';
import { Q } from './quality.js';
import { emit as sigEmit } from './signals.js';/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") */

const V3 = THREE.Vector3, LOW = Q.low, UP = new V3(0, 1, 0);
const WARN = 130, LEAD = 3, MOVE = 6, ARM_UP = 1.48, LA = 4;/* (warning reach in m, lamps before the arms, the arms' travel in s, the arm's own length) */
let X = null, failed = false;
let armM, lensM, haloM, ARMS, LENS, HALO;

// ---------------------------------------------------------------- paint: the crossbuck's two boards and a white patch
let TEX = null; const AW = 512, AH = 160;
function tex() {
  if (TEX) return TEX; const c = document.createElement('canvas'); c.width = AW; c.height = AH; const x = c.getContext('2d');
  const board = (y, t) => { x.fillStyle = '#f4f2ec'; x.fillRect(0, y, AW, 64); x.fillStyle = '#c8202a'; x.fillRect(0, y, AW, 6); x.fillRect(0, y + 58, AW, 6); x.fillRect(0, y, 6, 64); x.fillRect(AW - 6, y, 6, 64);
    x.fillStyle = '#141414'; x.font = '700 36px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width, k = Math.min(1, (AW - 40) / w); x.save(); x.translate(AW / 2, y + 33); x.scale(k, 1); x.fillText(t, 0, 0); x.restore(); };
  board(0, 'PASSAGE  À  NIVEAU'); board(64, 'RAILWAY  CROSSING'); x.fillStyle = '#ffffff'; x.fillRect(0, 128, AW, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return TEX = t;
}
const RG = { FR: [0.01, 1 - 63 / AH, 0.99, 1 - 1 / AH], EN: [0.01, 1 - 127 / AH, 0.99, 1 - 65 / AH], W: [0.1, 1 - 152 / AH, 0.2, 1 - 136 / AH] };

// ---------------------------------------------------------------- a kit: geometries put through a matrix, vertex colours, uv per face
const kit = () => ({ p: [], n: [], u: [], c: [] }), _v = new V3(), _n3 = new THREE.Matrix3(), _col = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const BXG = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), SPH = new THREE.SphereGeometry(1, 10, 6, 0, PI * 2, 0, PI / 2).toNonIndexed();
const CYL = {}; const cylG = s => CYL[s] || (CYL[s] = new THREE.CylinderGeometry(1, 1, 1, s).toNonIndexed());
function put(K, g, m, col, front) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; _n3.getNormalMatrix(m); _col.set(col); const W = RG.W;
  for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(m); K.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); K.n.push(_v.x, _v.y, _v.z); K.c.push(_col.r, _col.g, _col.b);
    if (front && Math.floor(i / 6) === 4) { const u = U.getX(i), v = U.getY(i); K.u.push(front[0] + (front[2] - front[0]) * u, front[1] + (front[3] - front[1]) * v); } else K.u.push((W[0] + W[2]) / 2, (W[1] + W[3]) / 2); }
}
function geoOf(K) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(K.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(K.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(K.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K.c, 3)); g.computeBoundingSphere(); return g; }

// ---------------------------------------------------------------- the crossings: from world.js's list, those on the port train's route
function nearestS(R, x, z) { let bs = 0, bd = 1e18; for (let s = 0; s <= R.L; s++) { const d = (R.X[s] - x) ** 2 + (R.Z[s] - z) ** 2; if (d < bd) { bd = d; bs = s; } } return [bs, Math.sqrt(bd)]; }
function plan(R) {
  const all = [];
  for (const q of XINGS) { const [s, d] = nearestS(R, q.x, q.z); if (d > 2.5) continue; all.push({ ...q, s }); }
  all.sort((a, b) => (b.veh - a.veh) || (b.w - a.w));
  const out = [];
  for (const q of all) { if (out.some(o => Math.abs(o.s - q.s) < (o.veh || q.veh ? 12 : 6))) continue;/* (the parallel track's copy, a sidewalk along a street) */out.push(q); }
  return out.sort((a, b) => a.s - b.s);
}

// ---------------------------------------------------------------- building
function build() {
  const R = PT.R; const list = plan(R); if (!list.length) return null;
  const S = kit(), A = kit(); let nArm = 0, nLens = 0, nPost = 0;
  /* the arm (local: x along it from the pivot, 4 m; scaled to each road): eight stripes, a counterweight, a hub, three small lamp hoods */
  for (let i = 0; i < 8; i++) put(A, BXG, M(0.15 + (i + 0.5) * (LA - 0.15) / 8, 0, 0, (LA - 0.15) / 8 + 0.002, 0.12, 0.07), i & 1 ? 0xf2f0ea : 0xc8202a);
  put(A, BXG, M(-0.38, 0, 0, 0.5, 0.36, 0.16), 0x2a2a2c); put(A, cylG(12), M(0, 0, 0, 0.11, 0.12, 0.11, PI / 2), 0x3a3a3e);
  for (const ax of [1.4, 2.7, 3.92]) put(A, BXG, M(ax, 0.1, 0, 0.09, 0.08, 0.09), 0x1c1c1e);
  const xs = [];
  for (const q of list) {
    const road = q.veh, w = Math.max(2.4, q.w), rx = q.rx, rz = q.rz, cx = R.X[q.s], cz = R.Z[q.s];
    const C = { x: cx, z: cz, s: q.s, road, n: q.n || q.k, w, rx, rz, gates: [], on: false, lt: 0, arm: 1, bellT: 0, down: false };
    for (const sd of [-1, 1]) {
      const rgx = sd * rz, rgz = -sd * rx;/* the right-hand kerb of the traffic coming toward the crossing from this side (as seen: (−tz, tx) of the way it drives) */
      const off = w / 2 + (road ? 0.6 : 0.45), L = road ? Math.max(2.2, w / 2 + 0.3) : 0;
      let d = 2.5; for (; d < 24; d += 0.25) { const px = cx + rx * sd * d + rgx * off, pz = cz + rz * sd * d + rgz * off; if (onTrack(px, pz, 5, undefined, 3.1)) continue; if (road && onTrack(px - rgx * L, pz - rgz * L, 2, undefined, 2.7)) continue; break; }
      d += road ? 0.5 : 0.2;
      const px = cx + rx * sd * d + rgx * off, pz = cz + rz * sd * d + rgz * off, gy = heightAt(px, pz);
      /* its frame: Z faces the oncoming traffic, X = up × Z; toward the road is −right, which is ±X */
      const fz = new V3(rx * sd, 0, rz * sd), fx = new V3().crossVectors(UP, fz), tr = new V3(-rgx, 0, -rgz), sa = Math.sign(fx.dot(tr)) || 1;
      const B = new THREE.Matrix4().makeBasis(fx, UP, fz).setPosition(px, gy, pz);
      const P = (u, y, v, sx, sy, sz, rx0 = 0, ry0 = 0, rz0 = 0) => new THREE.Matrix4().multiplyMatrices(B, M(u, y, v, sx, sy, sz, rx0, ry0, rz0));
      const H = road ? 4.4 : 3.7, yb = H - 0.62, yl = road ? 2.75 : 2.35;
      put(S, BXG, P(0, 0.06, 0, 0.55, 0.12, 0.55), 0x9a968e);                                         // footing
      put(S, cylG(10), P(0, H / 2, 0, 0.07, H, 0.07), 0xb8bcc0);                                       // the post
      put(S, cylG(12), P(0, H + 0.03, 0, 0.17, 0.06, 0.17), 0x2a2a2c); put(S, SPH, P(0, H + 0.06, 0, 0.16, 0.13, 0.16), 0x1c1c1e);   // the bell, a dome on top
      for (const [a, rg] of [[PI / 4, RG.FR], [-PI / 4, RG.EN]]) put(S, BXG, P(0, yb, 0.07 + (a > 0 ? 0.02 : 0), 1.36, 0.24, 0.025, 0, 0, a), 0xffffff, rg);   // the crossbuck
      put(S, BXG, P(0, yl, 0.05, 1.42, 0.1, 0.08), 0x1c1c1e);                                         // the crossarm
      for (const u of [-0.53, 0.53]) {
        put(S, cylG(16), P(u, yl, 0.11, 0.3, 0.03, 0.3, PI / 2), 0x141416);                            // the black target round each lamp
        put(S, cylG(14), P(u, yl, 0.17, 0.165, 0.1, 0.165, PI / 2), 0x2a2a2c);                         // its housing
        put(S, BXG, P(u, yl + 0.18, 0.28, 0.36, 0.025, 0.24, -0.18), 0x1c1c1e);                        // the hood
        C.lens = C.lens || []; }
      /* the signal cabinet, set back from the road (one each side of a street, one at a path) */
      if (road || sd > 0) { const cu = -sa * 1.15; put(S, BXG, P(cu, 0.66, -0.35, 0.72, 1.32, 0.52), 0x9aa29a); put(S, BXG, P(cu, 1.35, -0.35, 0.8, 0.05, 0.6), 0x8a928a); put(S, BXG, P(cu, 0.68, -0.085, 0.02, 1.1, 0.02), 0x6a726a);
        _v.set(cu, 0, -0.35).applyMatrix4(B); addObb(_v.x, _v.z, 0.38, 0.28, Math.atan2(fz.x, fz.z), 1.4, -1); }
      addObb(px, pz, 0.12, 0.12, 0, H + 0.2, -1);
      const g = { x: px, z: pz, y: gy, sd, B, fz, sa, yl, L, road, d };
      if (road) {
        /* the gate mechanism on the road side of the post, the arm pivoting in front of it, across the lane toward the middle of the street */
        put(S, BXG, P(sa * 0.27, 0.62, 0, 0.36, 1.24, 0.42), 0xdcdcd8); put(S, BXG, P(sa * 0.27, 1.26, 0, 0.4, 0.04, 0.46), 0xb8b8b4);
        _v.set(sa * 0.27, 0, 0).applyMatrix4(B); addObb(_v.x, _v.z, 0.2, 0.22, Math.atan2(fz.x, fz.z), 1.3, -1);
        const pv = new V3(sa * 0.27, 1.06, 0.3).applyMatrix4(B); g.pv = pv; g.dir = tr.clone();
        const az = new V3().crossVectors(tr, UP); g.rb = new THREE.Matrix4().makeBasis(tr, UP, az);
        const ccx = pv.x + tr.x * L / 2, ccz = pv.z + tr.z * L / 2; g.col = addObb(ccx, ccz, 0.12, L / 2, Math.atan2(tr.x, tr.z), 1.4, -0.5); g.ct = g.col.top; g.cb = g.col.bottom; g.col.top = -1e9; g.col.bottom = -1e9 - 1;/* (solid only while down) */
        nArm++; nLens += 3; }
      nLens += 2; nPost++; C.gates.push(g);
    }
    C.stop = { x: cx, z: cz, rx, rz, w, d: Math.max(...C.gates.map(g => g.d)), down: false }; if (road) XSTOP.push(C.stop);
    xs.push(C);
  }
  const mat = new THREE.MeshLambertMaterial({ map: tex(), vertexColors: true });
  const posts = new THREE.Mesh(geoOf(S), mat); posts.name = 'xing'; scene.add(posts);/* (scene-level and static: the camera's walls, camcol.js) */
  ARMS = new THREE.InstancedMesh(geoOf(A), mat, Math.max(1, nArm)); ARMS.name = 'xing-arms';
  lensM = new THREE.MeshBasicMaterial({ toneMapped: false });
  LENS = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.3, 12).rotateX(PI / 2), lensM, Math.max(1, nLens)); LENS.name = 'xing-lamps';
  haloM = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  HALO = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), haloM, nLens + nPost * 2 + 4); HALO.name = 'xing-glow'; HALO.renderOrder = 3;
  for (const m of [ARMS, LENS, HALO]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.setColorAt(0, _col.set(0)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  console.info('[xing] crossings', xs.length, '(streets', xs.filter(c => c.road).length + ', paths', xs.filter(c => !c.road).length + '), gates', nPost, 'arms', nArm);
  return xs;
}
function M(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz, 'XYZ'); _q.setFromEuler(_e); return new THREE.Matrix4().compose(new V3(x, y, z), _q, new V3(sx, sy, sz)); }

// ---------------------------------------------------------------- each frame
const _a = new V3(), _b = new V3(), _s = new V3(), _M = new THREE.Matrix4(), _AM = new THREE.Matrix4(), _R = new THREE.Matrix4(), _qq = new THREE.Quaternion(), _qf = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0));
const ON = new THREE.Color(3.2, 0.28, 0.16), DIM = new THREE.Color(0.16, 0.03, 0.03), TIP = new THREE.Color(2.4, 0.2, 0.12);
const ease = u => u * u * (3 - 2 * u);
/* is the train coming to (or over) arc s? */
function wants(s) {
  const t = PT.T, R = PT.R; if (!t || t.mode === 'away') return false;
  const a = Math.min(t.sHead, t.sHead - t.face * t.total), b = Math.max(t.sHead, t.sHead - t.face * t.total);
  if (s > a - 4 && s < b + 4) return true;/* (a car over it, or about to be) */
  if (t.mode !== 'run') return false;
  const dir = t.back ? -1 : 1, front = dir > 0 ? b : a, ah = (s - front) * dir;
  return ah > 0 && ah < WARN;
}
export function updateXing(dt) {
  if (!X) { if (failed || !PT.R || !XINGS.length) return; X = build(); if (!X) { failed = true; return; } }
  const tt = uTime.value, cp = camera.position, night = TOD.lampK || 0;
  let na = 0, nl = 0, nh = 0, near = false;
  for (const C of X) {
    const w = wants(C.s);
    if (w) { if (!C.on) sigEmit('train', { x: C.x, z: C.z, phase: 'warn', loud: 0.7, range: 300, kind: 'port', src: 'crossing' }); C.on = true; C.lt += dt; } else if (C.arm >= 1) { if (C.on) sigEmit('train', { x: C.x, z: C.z, phase: 'clear', loud: 0.5, range: 300, kind: 'port', src: 'crossing' }); C.on = false; C.lt = 0; }/* (Step 4 signals: the lamps start, the arms are up again) */
    const down = w && C.lt > LEAD;
    if (C.road) C.arm = Math.max(0, Math.min(1, C.arm + (down ? -1 : 1) * dt / MOVE)); else C.arm = 1;
    C.stop.down = C.road && C.on && C.arm < 0.97;/* (cars stop from the moment the arm leaves the top) */
    const solid = C.road && C.arm < 0.35; if (solid !== C.down) { C.down = solid; for (const g of C.gates) if (g.col) { g.col.top = solid ? g.ct : -1e9; g.col.bottom = solid ? g.cb : -1e9 - 1; } }
    const cd = Math.hypot(C.x - cp.x, C.z - cp.z); if (cd < 420) near = true;
    if (C.on && cd < 50 && C.lt < 8) { C.bellT -= dt; if (C.bellT <= 0) { C.bellT = 0.62; sfx('xbell', C.x, C.z); } }/* (2026-12-28, the owner: bells everywhere: it rings while the arms come down, for whoever stands near it, then the lamps do the rest) */
    const th = ARM_UP * ease(C.arm), ph = (tt * 1.05) % 1, lit = C.on;
    for (const g of C.gates) {
      /* the arm: pivot, turned across the road, lifted by th about the facing axis, stretched to the road */
      if (g.road) { _AM.copy(g.rb).multiply(_R.makeRotationZ(th)).scale(_s.set(g.L / LA, 1, 1)).setPosition(g.pv); ARMS.setMatrixAt(na, _AM); ARMS.setColorAt(na, _col.setRGB(1, 1, 1)); na++;
        _qq.setFromRotationMatrix(_R.extractRotation(g.B));
        for (const [ax, k] of [[1.4, 0], [2.7, 1], [3.92, 2]]) { _a.set(ax, 0.1, 0.06).applyMatrix4(_AM); const on = lit && (k === 2 || (ph < 0.5) === (k === 0));
          _M.compose(_a, _qq, _s.set(0.055, 0.055, 0.055)); LENS.setMatrixAt(nl, _M); LENS.setColorAt(nl, on ? (k === 2 ? TIP : ON) : DIM); nl++;
          if (on && !LOW && cd < 260 && nh < HALO.instanceMatrix.count) { _M.compose(_a, camera.quaternion, _s.set(0.5, 0.5, 0.5)); HALO.setMatrixAt(nh, _M); HALO.setColorAt(nh, _col.setRGB(0.9, 0.08, 0.04)); nh++; } } }
      /* the two lamps on the crossarm, in turn */
      for (const [u, k] of [[-0.53, 0], [0.53, 1]]) { _a.set(u, g.yl, 0.23).applyMatrix4(g.B); const on = lit && (ph < 0.5) === (k === 0);
        _M.compose(_a, _qq.setFromRotationMatrix(_R.extractRotation(g.B)), _s.set(0.13, 0.13, 0.13)); LENS.setMatrixAt(nl, _M); LENS.setColorAt(nl, on ? ON : DIM); nl++;
        if (on && cd < 420 && nh < HALO.instanceMatrix.count - 1) { _b.copy(g.fz).multiplyScalar(0.15).add(_a); const sz = 1.3 + night * 1.2; _M.compose(_b, camera.quaternion, _s.set(sz, sz, sz)); HALO.setMatrixAt(nh, _M); HALO.setColorAt(nh, _col.setRGB(1, 0.1, 0.05).multiplyScalar(0.55 + night * 0.45)); nh++;
          if (!LOW && night > 0.05 && cd < 200) { _b.copy(g.fz).multiplyScalar(2.4).add(_a); _b.y = g.y + 0.06; const gs = 6.5; _M.compose(_b, _qf, _s.set(gs, gs, 1)); HALO.setMatrixAt(nh, _M); HALO.setColorAt(nh, _col.setRGB(0.5, 0.04, 0.02).multiplyScalar(night)); nh++; } } }/* a soft red on the road under it at night */
    }
  }
  if (!near && !LENS.visible) return;
  for (const [m, n] of [[ARMS, na], [LENS, nl], [HALO, nh]]) { m.count = n; m.visible = near && n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}

try { window.__xing = { list: () => X && X.map(c => ({ n: c.n, road: c.road, s: c.s, x: Math.round(c.x), z: Math.round(c.z), w: c.w, gates: c.gates.map(g => [+g.x.toFixed(1), +g.z.toFixed(1)]) })), info: () => X && X.map(c => ({ n: c.n, on: c.on, lt: +c.lt.toFixed(1), arm: +c.arm.toFixed(2), down: c.down })) }; } catch (e) { }
