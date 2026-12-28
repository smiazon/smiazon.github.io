// Your own body: two whole arms from the shoulder to the hand, legs and a chest when you look down, and one rule: nothing passes through anything else.
import * as THREE from 'three';
import { fig } from './comic.js';
import { buildPerson, poser, YOU } from './people.js';
import { buildBoardVM } from './models.js';

const V3 = THREE.Vector3, Qn = THREE.Quaternion, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const RINGS = 34, SEG = 16;
// along the arm, 0 at the shoulder to 1 at the wrist: how thick, then which cloth
const PROFILE = []; for (let i = 0; i < RINGS; i++) {
  const u = i / (RINGS - 1); let r = 0.074 - 0.03 * u + 0.007 * Math.exp(-(((u - 0.52) / 0.09) ** 2)), z = 0;
  if (u > 0.9) { z = 1; r = 0.0475; } if (u > 0.965) { z = 2; r = 0.0275; } if (i === RINGS - 1) r = 0.021; PROFILE.push([u, r, z]);
}
const P0 = PROFILE.findIndex((q) => q[2] === 1), P1 = PROFILE.findIndex((q) => q[2] === 2); PROFILE[P0][1] = 0.044; PROFILE[P1 - 1][1] = 0.045;
PROFILE.splice(P1, 0, [PROFILE[P1][0], 0.044, 1], [PROFILE[P1][0], 0.0275, 1]); PROFILE.splice(P0, 0, [PROFILE[P0][0], PROFILE[P0 - 1][1], 0]); const NR = PROFILE.length; // a clean edge where one cloth ends
const fold = (i, a) => { const u = PROFILE[i][0]; if (u > 0.9) return 1; const el = Math.exp(-(((u - 0.52) / 0.13) ** 2)), wr = Math.exp(-(((u - 0.86) / 0.07) ** 2)); return 1 + (0.055 * el + 0.05 * wr) * Math.sin(i * 1.9 + Math.sin(a) * 2.2) + 0.018 * Math.sin(a * 3 + i * 0.7); };

function sleeve(c) {
  const g = new THREE.BufferGeometry(), n = NR * (SEG + 1), col = new Float32Array(n * 3), idx = [], C = [c.top, c.trim, c.skin].map((x) => new THREE.Color(x));
  for (let i = 0; i < NR; i++) for (let k = 0; k <= SEG; k++) { const q = C[PROFILE[i][2]], j = (i * (SEG + 1) + k) * 3; col[j] = q.r; col[j + 1] = q.g; col[j + 2] = q.b; if (i < NR - 1 && k < SEG) { const a = i * (SEG + 1) + k, b = a + SEG + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, fig(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }))); m.frustumCulled = false; return m;
}
const _p = new V3(), _q = new V3(), _t = new V3(), _n = new V3(), _b = new V3(), _l = new V3();
/** draw the cloth through shoulder, elbow and wrist, with the elbow rounded off */
function lay(mesh, S, E, W, k) {
  const pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal, a = S.distanceTo(E), b = E.distanceTo(W), L = a + b, bend = 0.36; let have = false;
  const at = (u, o) => { const d = u * L, r = Math.min(a, b) * bend; if (d < a - r) return o.copy(S).lerp(E, d / a); if (d > a + r) return o.copy(E).lerp(W, (d - a) / b); const t = (d - a + r) / (2 * r), A = _p.copy(E).lerp(S, r / a), B = _q.copy(E).lerp(W, r / b); return o.set(0, 0, 0).addScaledVector(A, (1 - t) * (1 - t)).addScaledVector(E, 2 * t * (1 - t)).addScaledVector(B, t * t); };
  const c = new V3(), c2 = new V3();
  for (let i = 0; i < NR; i++) {
    const [u, r] = PROFILE[i]; at(Math.min(u, 1), c); at(Math.min(1, u + 0.02), c2); _l.copy(c2); at(Math.max(0, u - 0.02), c2); _t.copy(_l).sub(c2).normalize();
    if (!have) { _n.set(0, 0, 1).addScaledVector(_t, -_t.z).normalize(); have = true; } else _n.addScaledVector(_t, -_n.dot(_t)).normalize(); _b.crossVectors(_t, _n);
    for (let s = 0; s <= SEG; s++) { const an = s / SEG * TAU, x = Math.cos(an), y = Math.sin(an), R = r * k * fold(i, an), j = i * (SEG + 1) + s; const nx = _n.x * x + _b.x * y, ny = _n.y * x + _b.y * y, nz = _n.z * x + _b.z * y; pos.setXYZ(j, c.x + nx * R, c.y + ny * R, c.z + nz * R); nor.setXYZ(j, nx, ny, nz); }
  }
  pos.needsUpdate = nor.needsUpdate = true;
}

// ---- keeping things apart: everything is a rounded rod [from, to, thickness]
const u1 = new V3(), u2 = new V3(), u3 = new V3();
export function gap(A, B, out) { // how far two rods are from touching; out: which way B should go
  u1.copy(A[1]).sub(A[0]); u2.copy(B[1]).sub(B[0]); u3.copy(A[0]).sub(B[0]); const a = u1.dot(u1) || 1e-9, e = u2.dot(u2) || 1e-9, f = u2.dot(u3), c = u1.dot(u3), b = u1.dot(u2), D = a * e - b * b; let s = D > 1e-10 ? clamp((b * f - c * e) / D, 0, 1) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
  const x = B[0].x + u2.x * t - A[0].x - u1.x * s, y = B[0].y + u2.y * t - A[0].y - u1.y * s, z = B[0].z + u2.z * t - A[0].z - u1.z * s, d = Math.hypot(x, y, z); if (out) d > 1e-6 ? out.set(x / d, y / d, z / d) : out.set(0, -1, 0); return d - A[2] - B[2];
}
// the guns as rods, in their own metres
const RODS = {
  rifle: [[[0, 0, -1.2], [0, 0, -0.6], 0.02], [[0, -0.004, -0.62], [0, -0.004, 0.05], 0.036], [[0, -0.03, 0.05], [0, -0.05, 0.36], 0.034], [[0, 0.088, -0.36], [0, 0.088, 0.16], 0.036]],
  needle: [[[0, 0.03, -0.52], [0, 0.03, 0.05], 0.034], [[0, -0.03, 0.02], [0, -0.13, 0.054], 0.03]],
  other: [[[0, 0, -0.4], [0, 0, 0.12], 0.034]],
};
const rod = (o, a, b, r, k) => [new V3(...a).applyMatrix4(o.matrixWorld), new V3(...b).applyMatrix4(o.matrixWorld), r * k];
const S0 = { R: new V3(0.185, -0.25, 0.05), L: new V3(-0.185, -0.25, 0.05) }, POLE = { R: new V3(0.75, -1, 0.15).normalize(), L: new V3(-0.75, -1, 0.1).normalize() }, LEN = [0.2, 0.195];
const D = new V3(), Pv = new V3(), Pw = new V3(), qs = new Qn();
function elbow(S, W, pole, sw, out) {
  D.copy(W).sub(S); const l = D.length(), k = Math.max(1, l / ((LEN[0] + LEN[1]) * 0.975)), a = LEN[0] * k, b = LEN[1] * k; D.divideScalar(l || 1); Pv.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); if (sw) Pv.applyQuaternion(qs.setFromAxisAngle(D, sw)); const ca = clamp((a * a + l * l - b * b) / (2 * a * l), -1, 1); return out.copy(S).addScaledVector(D, a * ca).addScaledVector(Pv, a * Math.sqrt(1 - ca * ca));
}
const TRY = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3, 1.7, -1.7, 2.1, -2.1];

/** every hand of a gun gets its arm. Call dress(model) once, then arms(model, dt) each frame after it has moved */
export function dressArms(model, root, c) {
  const list = []; model.traverse((o) => { if (o.userData.wrist) list.push(o); });
  model.userData.arms = list.map((hand) => { const m = sleeve(c); root.add(m); return { hand, side: hand.userData.side, m, sw: 0, S: new V3(), E: new V3(), W: new V3(), rods: [], set: false }; }).sort((a, b) => (a.side === 'R' ? -1 : 1) - (b.side === 'R' ? -1 : 1));
}
export const stripArms = (model, root) => { for (const a of model.userData.arms || []) { root.remove(a.m); a.m.geometry.dispose(); } };
const push = new V3(), tmp = new V3(), mi = new THREE.Matrix4();
const fistRod = (a, k) => [tmp.set(a.side === 'R' ? 0.012 : -0.012, 0.028, 0.004).applyMatrix4(a.hand.matrixWorld).clone(), new V3(a.side === 'R' ? 0.012 : -0.012, -0.03, 0.004).applyMatrix4(a.hand.matrixWorld), 0.04 * k];
export function arms(model, dt = 1) {
  const A = model.userData.arms; if (!A) return; model.updateWorldMatrix(true, true); const rig = model.userData.rig, gunO = rig ? rig.gun : model, gk = gunO.matrixWorld.getMaxScaleOnAxis(), R = RODS[rig ? rig.id : 'other'].map((r) => rod(gunO, r[0], r[1], r[2], gk));
  const busy = []; // what the next arm has to stay clear of
  for (const a of A) {
    a.m.visible = model.visible && a.hand.visible; const k = a.hand.matrixWorld.getMaxScaleOnAxis(), free = rig && rig.id === 'needle' && a.side === 'L';
    const solve = () => {
      a.W.fromArray(a.hand.userData.wrist).applyMatrix4(a.hand.matrixWorld); a.S.copy(S0[a.side]); if (a.W.y < -0.3) a.S.y += (a.W.y + 0.3) * 0.7;
      if (a.push) a.S.add(a.push); let best = a.sw, bc = 1e9; for (const s of TRY) { elbow(a.S, a.W, POLE[a.side], s, a.E); const fw = [tmp.copy(a.W).lerp(a.E, 0.2).clone(), a.E, 0.043 * k], up = [a.E, a.S, 0.055 * k]; let c = Math.abs(s) * 0.004 + Math.abs(s - a.sw) * 0.003; for (const r of R) c += Math.max(0, 0.004 - gap(r, fw)) * (free ? 1 : 1) + Math.max(0, -gap(r, up)); for (const r of busy) c += Math.max(0, 0.003 - gap(r, fw)) + Math.max(0, -gap(r, up)); if (c < bc - 1e-6) { bc = c; best = s; } }
      return best;
    };
    a.push = a.push || new V3(); a.push.multiplyScalar(Math.exp(-6 * dt)); let want = solve();
    if (!free) for (let i = 0; i < 6; i++) { elbow(a.S, a.W, POLE[a.side], want, a.E); const m = [tmp.copy(a.W).lerp(a.E, 0.2).clone(), a.E, 0.043 * k]; let g0 = -0.0005; push.set(0, 0, 0); for (const r of [...R, ...busy]) { const g = gap(r, m, Pw) - 0.002; if (g < g0) { g0 = g; push.copy(Pw).multiplyScalar(-g * 2.4); } } if (g0 >= -0.0005) break; a.push.add(push); want = solve(); }
    if (free) { // the knife hand is its own: move it until it touches nothing
      for (let i = 0; i < 7; i++) {
        elbow(a.S, a.W, POLE.L, want, a.E); const mine = [fistRod(a, k), [tmp.copy(a.W).lerp(a.E, 0.06).clone(), a.E.clone(), 0.043 * k]]; let deep = 0;
        push.set(0, 0, 0); for (const m of mine) for (const r of [...R, ...busy]) { const g = gap(r, m, Pw) - 0.003; if (g < 0) { Pw.y -= 0.35; Pw.z -= 0.25; Pw.normalize(); push.addScaledVector(Pw, -g * 1.05); deep = Math.min(deep, g); } }
        if (deep > -0.0006) break; a.hand.position.add(push); a.hand.updateMatrixWorld(true); want = solve();
      }
    }
    a.sw = a.set ? a.sw + (want - a.sw) * (1 - Math.exp(-14 * dt)) : want; a.set = true; elbow(a.S, a.W, POLE[a.side], a.sw, a.E); lay(a.m, a.S, a.E, tmp.copy(a.W), k);
    const F = [a.W.clone().lerp(a.E, 0.06), a.E.clone(), 0.043 * k], U = [a.E.clone(), a.S.clone(), 0.055 * k]; a.rods = [F, U, fistRod(a, k)]; busy.push(...a.rods);
    if (free && rig.knife) { // the blade too, in the hand or in the air
      const K = rig.knife, kk = K.matrixWorld.getMaxScaleOnAxis(); for (let i = 0; i < 6; i++) { const kr = rod(K, [0, 0.07, 0], [0, 0.29, 0], 0.014, kk); let g0 = 0; for (const r of [...R, ...A.filter((x) => x !== a).flatMap((x) => x.rods)]) { const g = gap(r, kr, Pw) - 0.002; if (g < g0) { g0 = g; push.copy(Pw).multiplyScalar(-g); } } if (g0 > -0.0006) break; if (rig.away > 0.03) { mi.copy(a.hand.matrixWorld).invert(); K.position.add(push.transformDirection(mi).multiplyScalar(-g0 / k)); } else a.hand.position.add(push); a.hand.updateMatrixWorld(true); }
      a.W.fromArray(a.hand.userData.wrist).applyMatrix4(a.hand.matrixWorld); elbow(a.S, a.W, POLE.L, a.sw, a.E); lay(a.m, a.S, a.E, a.W, k); a.rods = [[a.W.clone().lerp(a.E, 0.06), a.E.clone(), 0.043 * k], [a.E.clone(), a.S.clone(), 0.055 * k], fistRod(a, k)];
    }
  }
}
/** the worst overlap of a model as it stands now, in millimetres, and what it is between. For the test page */
export function overlap(model) {
  const rig = model.userData.rig, A = model.userData.arms, g = rig ? rig.gun : model; model.updateWorldMatrix(true, true); const gk = g.matrixWorld.getMaxScaleOnAxis(), R = RODS[rig ? rig.id : 'other'].map((r) => rod(g, r[0], r[1], r[2], gk)); let w = [0, '']; const t = (a, b, n) => { const d = gap(a, b); if (d < w[0]) w = [d, n]; };
  const [r, l] = [A.find((x) => x.side === 'R'), A.find((x) => x.side === 'L')]; if (r && l) for (const p of r.rods) for (const q of l.rods) t(p, q, 'arm and arm'); for (const a of [r, l]) if (a) { const free = rig && rig.id === 'needle' && a.side === 'L'; for (const q of R) { t(q, a.rods[0], `${a.side} forearm and gun`); t(q, a.rods[1], `${a.side} upper arm and gun`); if (free) t(q, a.rods[2], 'knife fist and gun'); } }
  if (rig && rig.knife) { const K = rig.knife, kr = rod(K, [0, 0.07, 0], [0, 0.29, 0], 0.014, K.matrixWorld.getMaxScaleOnAxis()); for (const q of R) t(q, kr, 'knife and gun'); if (r) for (const q of r.rods) t(q, kr, 'knife and right arm'); if (l) t(l.rods[0], kr, 'knife and its own arm'); }
  return [Math.round(-w[0] * 1000 * 10) / 10, w[1]];
}

// ---- looking down: chest, belt, legs and boots, walking under you
export function buildBody(accent, wrap, toy = null) { // toy: one colour all over, for the flat
  const g = new THREE.Group(), P = buildPerson({ ...YOU, p: 'pants boots hoodie rig' }, toy || { top: accent }); g.add(P.root); P.mesh.castShadow = false; for (const s of 'RL') P.J[`ua${s}`].scale.setScalar(0.001); P.J.chest.scale.set(0.9, 1, 0.8);
  const board = buildBoardVM(accent, wrap); board.position.y = 0.1; g.add(board); const pose = poser(P, new THREE.Group(), { scale: 1, one: false, board }); g.visible = false; g.userData = { pose, board, P }; return g;
}
