// The skeleton and how it moves. A pose is a handful of angles, joints() turns it into points in space, and both painters
// (the pitch, art/puppets, and the drawn figures of the menus, art/figure) draw the same points.
// The man faces +z, his left is +x. hip > 0 swings a leg forward, arm > 0 an arm, spine > 0 leans forward, pitch tips the whole body.
import { reach, place } from './reach.js';
export const KEYS = ['hipL', 'kneeL', 'hipR', 'kneeR', 'hipLs', 'hipRs', 'armL', 'armR', 'armLs', 'armRs', 'elbowL', 'elbowR', 'spine', 'twist', 'bodyY', 'roll', 'head', 'pitch', 'footL', 'footR', 'look', 'air', 'tiltH', 'fold', 'akimbo'];
export const ZERO = Object.fromEntries(KEYS.map((k) => [k, 0])); ZERO.armLs = ZERO.armRs = 0.15; ZERO.elbowL = ZERO.elbowR = 0.3;
export const J = { pel: 0, chest: 1, neck: 2, head: 3, shL: 4, elL: 5, haL: 6, shR: 7, elR: 8, haR: 9, hiL: 10, knL: 11, anL: 12, toL: 13, hiR: 14, knR: 15, anR: 16, toR: 17, bum: 18, up: 19 };
export const NJ = 20;
/** more things a body can do, put here by art/dance.js */
export const extra = {};
const lim = (v, a, b) => (v < a ? a : v > b ? b : v); // what a shoulder and an elbow can do
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;

// 3x3 matrices, row major, kept in a small pool: nothing is allocated while playing
const pool = Array.from({ length: 24 }, () => new Float64Array(9)); let pi = 0;
const next = () => pool[pi++ % 24];
const IDN = Float64Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1]);
function rot(m, rx, ry, rz) { // m * Ry * Rx * Rz
  const a = cos(ry), b = sin(ry), c = cos(rx), d = sin(rx), e = cos(rz), f = sin(rz), o = next();
  const r00 = a * e + b * d * f, r01 = -a * f + b * d * e, r02 = b * c, r10 = c * f, r11 = c * e, r12 = -d, r20 = -b * e + a * d * f, r21 = b * f + a * d * e, r22 = a * c;
  for (let i = 0; i < 3; i++) { const x = m[i * 3], y = m[i * 3 + 1], z = m[i * 3 + 2]; o[i * 3] = x * r00 + y * r10 + z * r20; o[i * 3 + 1] = x * r01 + y * r11 + z * r21; o[i * 3 + 2] = x * r02 + y * r12 + z * r22; }
  return o;
}
const put = (out, j, fx, fy, fz, m, x, y, z) => { const i = j * 3; out[i] = fx + m[0] * x + m[1] * y + m[2] * z; out[i + 1] = fy + m[3] * x + m[4] * y + m[5] * z; out[i + 2] = fz + m[6] * x + m[7] * y + m[8] * z; };

/** pose P -> out (NJ points, metres, feet on y = 0). yaw turns the man, S = {tall, build} his size */
export function joints(P, yaw, S, out) {
  pi = 0; const T = S.tall || 1, B = 0.82 + (S.build || 1) * 0.18, leg = 0.435 * T, sw = 0.195 * B;
  const root = rot(IDN, P.pitch, yaw, 0), pel = rot(root, 0, P.twist * 0.3, P.roll);
  put(out, J.pel, 0, 0, 0, root, 0, 0.93 * T, 0); const px = out[0], py = out[1], pz = out[2];
  const sp = rot(pel, P.spine, P.twist * 0.7, -P.roll * 0.45);
  put(out, J.chest, px, py, pz, sp, 0, 0.42 * T, 0.0); put(out, J.neck, px, py, pz, sp, 0, 0.52 * T, 0); put(out, J.bum, px, py, pz, pel, 0, -0.02, -0.05);
  const nx = out[J.neck * 3], ny = out[J.neck * 3 + 1], nz = out[J.neck * 3 + 2], hd = rot(sp, -P.spine * 0.72 + P.head, 0, P.tiltH);
  put(out, J.head, nx, ny, nz, hd, 0, 0.215, 0.04); put(out, J.up, nx, ny, nz, hd, 0, 0.52, 0.04);
  for (const s of [1, -1]) {
    const L = s > 0, a = lim(L ? P.armL : P.armR, -1.35, 3.25), as = lim(L ? P.armLs : P.armRs, -0.75, 2.4), el = lim(L ? P.elbowL : P.elbowR, 0, 2.45), sj = L ? J.shL : J.shR;
    put(out, sj, px, py, pz, sp, s * sw, 0.44 * T, 0); let x = out[sj * 3], y = out[sj * 3 + 1], z = out[sj * 3 + 2];
    const up = rot(sp, -a, 0, s * as); put(out, sj + 1, x, y, z, up, 0, -0.28 * T, 0); x = out[sj * 3 + 3]; y = out[sj * 3 + 4]; z = out[sj * 3 + 5];
    const lo = rot(up, -el, 0, 0); put(out, sj + 2, x, y, z, lo, 0, -0.29 * T, 0);
    const h = L ? P.hipL : P.hipR, hs = L ? P.hipLs : P.hipRs, k = L ? P.kneeL : P.kneeR, f = L ? P.footL : P.footR, hj = L ? J.hiL : J.hiR;
    put(out, hj, px, py, pz, pel, s * 0.1 * B, -0.05, 0); x = out[hj * 3]; y = out[hj * 3 + 1]; z = out[hj * 3 + 2];
    const th = rot(pel, -h, 0, s * hs); put(out, hj + 1, x, y, z, th, 0, -leg, 0); x = out[hj * 3 + 3]; y = out[hj * 3 + 4]; z = out[hj * 3 + 5];
    const sh = rot(th, k, 0, 0); put(out, hj + 2, x, y, z, sh, 0, -leg, 0); x = out[hj * 3 + 6]; y = out[hj * 3 + 7]; z = out[hj * 3 + 8];
    const ft = rot(sh, f - 0.08, 0, 0); put(out, hj + 3, x, y, z, ft, 0, -0.045, 0.17);
  }
  if (P.fold > 0.01) place(out, S, 0, P.fold); if (P.akimbo > 0.01) place(out, S, 1, P.akimbo); reach(out, S);
  // the lowest point of the body stands on the grass, unless he is in the air
  let low = 9; for (const j of [J.anL, J.toL, J.anR, J.toR, J.knL, J.knR, J.haL, J.haR, J.bum, J.chest]) { const r = j === J.bum ? 0.14 : j === J.chest ? 0.16 : j === J.anL || j === J.anR ? 0.075 : 0.05, y = out[j * 3 + 1] - r; if (y < low) low = y; }
  const up = P.air + P.bodyY * 0 - low; for (let i = 1; i < NJ * 3; i += 3) out[i] += up;
  return out;
}

/** one leg of a run at phase p (0 foot lands in front, pi leaves the ground behind) */
function runLeg(p, A, K, lean) { // hip, knee
  p = ((p % TAU) + TAU) % TAU; const c = cos(p); let hip = c * A + lean, knee;
  if (p < Math.PI) knee = 0.12 + 0.28 * sin(p) * (0.4 + A * 0.4); else { const u = (p - Math.PI) / Math.PI; knee = 0.12 + K * sin(Math.PI * Math.pow(u, 0.72)); hip += sin(Math.PI * u) * 0.22 * A; }
  return [hip, knee];
}
/** a run. s 0..1 how fast */
export function runPose(P, phase, s, sprint) {
  Object.assign(P, ZERO); const A = 0.24 + s * 0.46 + (sprint ? 0.08 : 0), K = 0.5 + s * 1.35 + (sprint ? 0.2 : 0);
  const [hl, kl] = runLeg(phase, A, K, 0.1 + s * 0.12), [hr, kr] = runLeg(phase + Math.PI, A, K, 0.1 + s * 0.12), c = cos(phase);
  P.hipL = hl; P.kneeL = kl; P.hipR = hr; P.kneeR = kr; P.footL = kl * 0.32 - 0.1; P.footR = kr * 0.32 - 0.1;
  P.armL = -c * A * 0.95 + 0.05; P.armR = c * A * 0.95 + 0.05; P.elbowL = 0.75 + s * 0.75 + c * -0.25 * s; P.elbowR = 0.75 + s * 0.75 + c * 0.25 * s; P.armLs = P.armRs = 0.2;
  P.spine = 0.06 + s * 0.2 + (sprint ? 0.1 : 0); P.twist = -c * 0.22 * (0.4 + s); P.air = Math.max(0, cos(phase * 2 + 0.7)) * 0.075 * s; P.head = 0.02;
  return P;
}
export function walkPose(P, phase) { runPose(P, phase, 0.08, false); P.elbowL = P.elbowR = 0.35; P.spine = 0.03; P.kneeL *= 0.75; P.kneeR *= 0.75; return P; }
export function idlePose(P, t) { Object.assign(P, ZERO); const b = sin(t * 2.1); P.kneeL = 0.16; P.kneeR = 0.1; P.hipL = 0.1; P.hipR = 0.02; P.hipLs = 0.1; P.hipRs = 0.12; P.spine = 0.05 + b * 0.015; P.elbowL = P.elbowR = 0.35; P.armLs = P.armRs = 0.22; P.twist = sin(t * 0.7) * 0.06; P.head = b * 0.02; return P; }
/** ready to go: knees bent, arms out */
export function readyPose(P, t, deep = 1) { Object.assign(P, ZERO); const b = sin(t * 5); P.kneeL = P.kneeR = 0.55 * deep; P.hipL = P.hipR = 0.42 * deep; P.hipLs = P.hipRs = 0.2; P.spine = 0.34 * deep; P.armL = P.armR = 0.35; P.elbowL = P.elbowR = 0.7; P.armLs = P.armRs = 0.5; P.air = Math.max(0, b) * 0.02; return P; }

/** from pose P toward Q by m. The arms come down first, then they fold (and the other way round), so they never cut across the face */
export function mixPose(P, Q, m) { const a = Math.min(1, m * 1.9), f = Math.max(0, (m - 0.4) / 0.6); for (const k of KEYS) P[k] += (Q[k] - P[k]) * (k === 'fold' || k === 'akimbo' ? f : k.startsWith('arm') || k.startsWith('elb') ? a : m); }

const bump = (u, a = 0, b = 1) => (u <= a || u >= b ? 0 : sin(((u - a) / (b - a)) * Math.PI)), ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** everything that is not running: kick, tackle, slide, dive, header, throw, fall, celebrations, catch ... written over the pose P */
export function actPose(P, a, u, t) {
  switch (a.type) {
    case 'kick': {
      const s = a.foot || 1, w = a.at || 0.35, pw = a.power ?? 0.6, back = ease(Math.min(1, u / w)), fw = u < w ? 0 : (u - w) / (1 - w), sw = sin(Math.min(1, fw * 1.7) * Math.PI / 2) * (1 - ease((fw - 0.62) / 0.38) * 0.75);
      const hip = u < w ? -0.95 * back * pw : -0.95 * pw + (1.55 + pw * 0.85) * sw, knee = u < w ? 1.75 * back * (0.4 + pw * 0.6) : 0.12 + 1.2 * Math.max(0, 0.18 - fw) + ease((fw - 0.6) / 0.4) * 0.4;
      Object.assign(P, ZERO); if (s > 0) { P.hipR = hip; P.kneeR = knee; P.hipL = 0.12; P.kneeL = 0.32; P.footR = 0.55; } else { P.hipL = hip; P.kneeL = knee; P.hipR = 0.12; P.kneeR = 0.32; P.footL = 0.55; }
      P.armLs = 0.55 + pw * 0.6; P.armRs = 0.5 + pw * 0.45; const ar = s > 0 ? -1 : 1; P.armL = ar * -0.7 * (u < w ? -back : sw) * 0.8; P.armR = -P.armL; P.elbowL = P.elbowR = 0.45; P.spine = a.lob ? -0.22 * sw + 0.05 : 0.1 + 0.18 * sw - 0.12 * back * (u < w); P.twist = s * (u < w ? -0.35 * back : 0.4 * sw) * pw; P.air = pw > 0.75 ? 0.06 * bump(fw, 0.1, 0.8) : 0;
      if (a.volley) { P.roll = -s * 0.55 * bump(u, 0.1, 1); if (s > 0) P.hipRs = 0.7 * bump(u, 0.1, 1); else P.hipLs = 0.7 * bump(u, 0.1, 1); P.air = 0.25 * bump(u, 0.1, 0.9); }
      if (a.bike) { P.pitch = -1.7 * bump(u, 0, 1.0); P.air = 1.0 * bump(u, 0, 1); P.hipR = 2.0 * bump(u, 0.15, 0.8); P.kneeR = 0.3; P.hipL = 1.2 * bump(u, 0, 0.6); P.kneeL = 0.9; } break; }
    case 'touch': { const b = bump(u); if ((a.foot || 1) > 0) { P.hipR = 0.55 * b; P.kneeR = 0.45; P.footR = -0.3 * b; } else { P.hipL = 0.55 * b; P.kneeL = 0.45; P.footL = -0.3 * b; } P.armLs = P.armRs = 0.4; break; }
    case 'chest': { const b = bump(u); P.spine = -0.42 * b; P.armLs = P.armRs = 0.9 * b + 0.1; P.elbowL = P.elbowR = 0.6; P.kneeL = P.kneeR = 0.4 * b; P.head = 0.3 * b; break; }
    case 'header': { Object.assign(P, ZERO); const h = a.h ?? 0.45, w = a.at || 0.4; P.air = h * bump(u, 0.02, 0.95); const c = u < w ? ease(u / w) : 1 - ease((u - w) / 0.18); P.spine = u < w ? -0.45 * c : 0.5 * (1 - c) * (1 - ease((u - 0.75) / 0.25)); P.head = u < w ? 0.1 : 0.35 * (1 - c) * (1 - ease((u - 0.7) / 0.3)); P.armL = P.armR = 0.7; P.armLs = P.armRs = 0.75; P.elbowL = P.elbowR = 0.9; P.kneeL = 0.9 * bump(u, 0, 1); P.kneeR = 0.4; P.hipL = 0.1; P.hipR = -0.15; if (a.diving) { P.pitch = 1.15 * bump(u, 0, 1.3); P.air = 0.55 * bump(u, 0, 0.75); P.armL = P.armR = 1.6; } break; }
    case 'tackle': { const b = bump(u); Object.assign(P, ZERO); P.hipR = 1.25 * b; P.kneeR = 0.25; P.footR = -0.3; P.hipL = -0.15 * b; P.kneeL = 0.75 * b + 0.1; P.spine = -0.08 * b + 0.12; P.armLs = 0.8 * b + 0.15; P.armRs = 0.65 * b + 0.15; P.armL = -0.3 * b; break; }
    case 'slide': { const k = Math.min(1, u * 5) * (u > 0.82 ? 1 - ease((u - 0.82) / 0.18) : 1); Object.assign(P, ZERO); P.pitch = -1.12 * k; P.hipR = 0.52 * k; P.kneeR = 0.05; P.footR = -0.4 * k; P.hipL = 0.9 * k; P.kneeL = 1.75 * k; P.spine = 0.72 * k; P.armLs = 1.0 * k; P.armL = -0.9 * k; P.armRs = 0.9 * k; P.armR = 0.5 * k; P.elbowL = P.elbowR = 0.35; break; }
    case 'dive': { const k = Math.min(1, u * 4.2) * (u > 0.8 ? 1 - ease((u - 0.8) / 0.2) : 1), s = a.side || 1, h = a.h ?? 0.6; Object.assign(P, ZERO); P.roll = -s * 1.42 * k; P.air = (h * 0.9 + 0.05) * bump(u, 0.02, 0.52); P.armL = P.armR = 2.9 * k; P.armLs = P.armRs = 0.12; P.elbowL = P.elbowR = 0.12; P.hipLs = 0.22 * k; P.hipRs = 0.3 * k; P.kneeL = s > 0 ? 0.9 * k : 0.25; P.kneeR = s > 0 ? 0.25 : 0.9 * k; P.hipL = s > 0 ? 0.5 * k : 0; P.hipR = s > 0 ? 0 : 0.5 * k; break; }
    case 'catch': { const b = bump(u, 0, 1.4); Object.assign(P, ZERO); const h = a.h ?? 1; if (h > 1.5) { P.armL = P.armR = 2.7 * b; P.air = 0.35 * bump(u, 0, 0.8); P.kneeL = 0.5; } else if (h < 0.5) { P.spine = 1.0 * b; P.kneeL = P.kneeR = 1.1 * b; P.hipL = P.hipR = 0.8 * b; P.armL = P.armR = 0.7; } else { P.armL = P.armR = 1.3 * b; P.elbowL = P.elbowR = 0.6; P.spine = 0.2; } P.armLs = P.armRs = -0.05; break; }
    case 'hold': Object.assign(P, ZERO); P.armL = P.armR = 0.75; P.elbowL = P.elbowR = 1.5; P.armLs = P.armRs = -0.12; P.kneeL = P.kneeR = 0.15; P.hipL = P.hipR = 0.1; break;
    case 'throw': { Object.assign(P, ZERO); const w = 0.55, c = u < w ? ease(u / w) : 1 - ease((u - w) / 0.25); P.armL = P.armR = 2.75 + 0.5 * c - (u > w ? 1.5 * (1 - c) : 0); P.elbowL = P.elbowR = 0.35 + 0.8 * c; P.armLs = P.armRs = 0.05; P.spine = -0.35 * c + (u > w ? 0.35 * (1 - c) : 0); P.hipL = 0.25; P.hipR = -0.25; P.kneeL = 0.3; P.kneeR = 0.3; break; }
    case 'gkthrow': { Object.assign(P, ZERO); const b = ease(Math.min(1, u / 0.45)), f = ease((u - 0.45) / 0.35); P.armR = -1.2 * b + 3.6 * f; P.armRs = 0.4; P.armL = 0.9; P.elbowR = 0.2; P.twist = 0.5 * b - 1.0 * f; P.hipL = 0.5 * f; P.hipR = -0.4 * f; P.spine = 0.25 * f; break; }
    case 'fall': { const k = Math.min(1, u * 3.6) * (u > 0.72 ? 1 - ease((u - 0.72) / 0.28) : 1); Object.assign(P, ZERO); P.pitch = 1.45 * k; P.armL = 2.2 * k; P.armR = 1.7 * k; P.armLs = P.armRs = 0.6 * k; P.hipL = 0.35 * k; P.kneeL = 0.9 * k; P.kneeR = 0.2 * k; P.air = 0.3 * bump(u, 0, 0.3); P.roll = 0.25 * k; break; }
    case 'knees': { const k = Math.min(1, u * 5); Object.assign(P, ZERO); P.kneeL = P.kneeR = 1.95 * k; P.hipL = P.hipR = 0.3 * k; P.spine = -0.38 * k; P.armLs = P.armRs = 1.2 * k; P.armL = P.armR = 0.5; P.elbowL = P.elbowR = 1.2; P.head = -0.25 * k; break; }
    case 'fist': { const b = Math.abs(sin(t * 6)); idlePose(P, t); P.armR = 1.5 + 0.7 * b; P.elbowR = 1.9 - 0.7 * b; P.armRs = 0.2; P.armL = 0.3; P.air = 0.05 * b; P.spine = -0.05; break; }
    case 'plane': { const b = P.spine; P.armLs = P.armRs = 1.5; P.armL = P.armR = 0; P.elbowL = P.elbowR = 0.05; P.spine = b + 0.12; P.roll = 0.22 * sin(t * 3); break; }
    case 'spin': { Object.assign(P, ZERO); P.armLs = P.armRs = 1.1; P.air = 0.35 * bump(u, 0, 0.55); P.kneeL = P.kneeR = 0.4 * bump(u, 0, 0.6); if (u > 0.55) { P.armLs = P.armRs = 0.55; P.armL = P.armR = -0.35; P.hipLs = P.hipRs = 0.32; P.spine = -0.14; P.head = -0.12; } break; }
    case 'shrug': { idlePose(P, t); const b = bump(u, 0, 1); P.armLs = P.armRs = 0.75 * b; P.armL = P.armR = 0.35 * b; P.elbowL = P.elbowR = 1.3 * b; P.tiltH = 0.22 * b; break; }
    case 'ear': { idlePose(P, t); const b = Math.min(1, u * 5); P.armR = 1.75 * b; P.armRs = 0.75 * b; P.elbowR = 2.1 * b; P.tiltH = -0.18 * b; P.armL = 0.1; break; }
    case 'robot': { const k = Math.floor(t * 4) % 4; idlePose(P, 0); P.armL = [1.5, 0, 1.5, 0][k]; P.elbowL = [0.05, 1.57, 1.57, 0.05][k]; P.armR = [0, 1.5, 0, 1.5][k]; P.elbowR = [1.57, 0.05, 0.05, 1.57][k]; P.twist = [0.3, -0.3, 0.3, -0.3][k]; P.tiltH = [0.15, -0.15, 0, 0.1][k]; break; }
    case 'swim': { Object.assign(P, ZERO); const k = Math.min(1, u * 5); P.pitch = 1.5 * k; P.armL = 1.4 + 1.3 * sin(t * 7); P.armR = 1.4 - 1.3 * sin(t * 7); P.hipL = 0.25 * sin(t * 14) - 0.1; P.hipR = -0.25 * sin(t * 14) - 0.1; P.kneeL = P.kneeR = 0.25; P.head = -0.6 * k; break; }
    case 'arms': { idlePose(P, t); const b = Math.min(1, u * 5); P.armLs = P.armRs = 0.45 * b + 0.1; P.armL = P.armR = 2.6 * b; P.elbowL = P.elbowR = 0.35; P.spine = -0.12 * b; P.head = -0.15 * b; P.air = 0.1 * Math.abs(sin(t * 8)) * b; break; }
    case 'sad': { idlePose(P, t); const b = Math.min(1, u * 4); P.armL = P.armR = 2.35 * b; P.armLs = P.armRs = 0.62 * b; P.elbowL = P.elbowR = 2.25 * b; P.spine = 0.14 * b; P.head = 0.3 * b; break; }
    case 'point': { idlePose(P, t); const b = Math.min(1, u * 5); P.armR = 1.55 * b; P.elbowR = 0.05; P.armRs = 0.2; break; }
    case 'card': { idlePose(P, t); const b = ease(Math.min(1, u * 4)); P.armR = 2.9 * b; P.elbowR = 0.12; P.armRs = 0.05; break; }
    case 'clap': { idlePose(P, t); const b = Math.abs(sin(t * 9)); P.armL = P.armR = 1.35; P.elbowL = P.elbowR = 0.85; P.armLs = P.armRs = -0.12 + b * 0.3; break; }
    case 'hips': idlePose(P, t); P.armLs = P.armRs = 0.75; P.elbowL = P.elbowR = 1.75; P.armL = P.armR = -0.35; P.hipLs = P.hipRs = 0.16; P.akimbo = 1; break;
    case 'fold': idlePose(P, t); P.armL = 0.22; P.armR = 0.12; P.elbowL = 1.15; P.elbowR = 1.25; P.armLs = P.armRs = 0.1; P.fold = 1; P.spine = -0.04; P.hipLs = P.hipRs = 0.14; break;
    case 'ballhip': idlePose(P, t); P.armRs = 0.62; P.elbowR = 1.0; P.armR = 0.1; P.armL = 0.1; P.armLs = 0.24; P.roll = 0.05; break;
    default: if (extra[a.type]) P.spin = extra[a.type](P, t, a.i || 0) || 0;
  }
  return P;
}
