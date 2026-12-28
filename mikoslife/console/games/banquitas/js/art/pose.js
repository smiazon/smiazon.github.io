// The skeleton and how it moves. A pose is a handful of angles, joints() turns it into points in space, and both painters
// (the pitch, art/puppets, and the drawn figures of the menus, art/figure) draw the same points.
// The man faces +z, his left is +x. hip > 0 swings a leg forward, arm > 0 an arm, spine > 0 leans forward, pitch tips the whole body forward, cart to his right.
import { reach, place } from './reach.js';
export const KEYS = ['hipL', 'kneeL', 'hipR', 'kneeR', 'hipLs', 'hipRs', 'armL', 'armR', 'armLs', 'armRs', 'elbowL', 'elbowR', 'spine', 'twist', 'bodyY', 'roll', 'head', 'pitch', 'footL', 'footR', 'look', 'air', 'tiltH', 'fold', 'akimbo', 'cart'];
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
  const root = rot(IDN, P.pitch, yaw, P.cart || 0), pel = rot(root, 0, P.twist * 0.3, P.roll);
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

/** one leg of a run at phase p (0 the foot lands in front, pi it leaves the ground behind). z: 0 a jog, 1 flat out. The knee gives when the weight comes down on it */
function runLeg(p, A, K, lean, z) { // hip, knee
  p = ((p % TAU) + TAU) % TAU; const c = cos(p); let hip = c * A + lean, knee;
  if (p < Math.PI) knee = 0.12 + (0.34 - 0.12 * z) * sin(Math.PI * Math.pow(p / Math.PI, 0.62)) * (0.5 + A * 0.5); else { const u = (p - Math.PI) / Math.PI; knee = 0.12 + K * sin(Math.PI * Math.pow(u, 0.72 - 0.1 * z)); hip += sin(Math.PI * u) * (0.2 + 0.46 * z) * A; }
  return [hip, knee];
}
/** a run. s 0..1 how fast, sprint 0..1: upright and springy, or bent forward with high knees and pumping arms. dir: which way he goes against the way he looks
 *  (0 ahead, half pi to his left, pi backwards), so he steps sideways and back instead of sliding. b: how heavy he is */
export function runPose(P, phase, s, sprint, dir = 0, b = 1) {
  Object.assign(P, ZERO); const z = +sprint || 0, A = 0.22 + s * 0.42 + z * 0.3, K = 0.46 + s * 1.1 + z * 0.72, f = cos(dir), d = sin(dir), ln = (0.08 + s * 0.12 + z * 0.1) * f, g = Math.max(0.35, Math.abs(f));
  const [hl, kl] = runLeg(phase, A, K, 0, z), [hr, kr] = runLeg(phase + Math.PI, A, K, 0, z), c = cos(phase), q = sin(phase);
  P.hipL = hl * f + ln + (1 - g) * 0.2; P.kneeL = kl * (0.5 + 0.5 * g) + (1 - g) * 0.22; P.hipR = hr * f + ln + (1 - g) * 0.2; P.kneeR = kr * (0.5 + 0.5 * g) + (1 - g) * 0.22; P.footL = kl * 0.32 - 0.1 + z * 0.16; P.footR = kr * 0.32 - 0.1 + z * 0.16;
  if (Math.abs(d) > 0.12) { P.hipLs = Math.max(-0.22, 0.12 + c * A * d); P.hipRs = Math.max(-0.22, 0.12 + c * A * d); }
  const w = A * (0.95 + z * 0.55) * f; P.armL = -c * w + 0.05 + z * 0.12; P.armR = c * w + 0.05 + z * 0.12; const e = 0.6 + s * 0.6 + z * 0.62; P.elbowL = e - c * 0.25 * s - z * 0.3 * c; P.elbowR = e + c * 0.25 * s + z * 0.3 * c; P.armLs = P.armRs = 0.24 - z * 0.12 + (1 - g) * 0.3;
  P.spine = 0.04 + s * 0.15 * f + z * 0.3; P.twist = -c * (0.22 * (0.4 + s) + z * 0.14) * g; P.roll = q * (0.035 + 0.05 * Math.max(0, b - 0.95)) * (1 - z * 0.4); P.tiltH = -P.roll * 0.6; P.air = Math.max(0, cos(phase * 2 + 0.7)) * (0.06 * s + 0.075 * z); P.head = 0.02 - z * 0.12;
  return P;
}
export function walkPose(P, phase) { runPose(P, phase, 0.08, false); P.elbowL = P.elbowR = 0.35; P.spine = 0.03; P.kneeL *= 0.75; P.kneeR *= 0.75; return P; }
export function idlePose(P, t) { Object.assign(P, ZERO); const b = sin(t * 2.1); P.kneeL = 0.16; P.kneeR = 0.1; P.hipL = 0.1; P.hipR = 0.02; P.hipLs = 0.1; P.hipRs = 0.12; P.spine = 0.05 + b * 0.015; P.elbowL = P.elbowR = 0.35; P.armLs = P.armRs = 0.22; P.twist = sin(t * 0.7) * 0.06; P.head = b * 0.02; return P; }
/** ready to go: knees bent, arms out */
export function readyPose(P, t, deep = 1) { Object.assign(P, ZERO); const b = sin(t * 5); P.kneeL = P.kneeR = 0.55 * deep; P.hipL = P.hipR = 0.42 * deep; P.hipLs = P.hipRs = 0.2; P.spine = 0.34 * deep; P.armL = P.armR = 0.35; P.elbowL = P.elbowR = 0.7; P.armLs = P.armRs = 0.5; P.air = Math.max(0, b) * 0.02; return P; }

/** from pose P toward Q by m. The arms come down first, then they fold (and the other way round), so they never cut across the face */
export function mixPose(P, Q, m) { const a = Math.min(1, m * 1.9), f = Math.max(0, (m - 0.4) / 0.6); for (const k of KEYS) P[k] += (Q[k] - P[k]) * (k === 'fold' || k === 'akimbo' ? f : k.startsWith('arm') || k.startsWith('elb') ? a : m); }

const bump = (u, a = 0, b = 1) => (u <= a || u >= b ? 0 : sin(((u - a) / (b - a)) * Math.PI)), ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** somebody took his legs. v 0 trips and lands on his front, 1 is spun round and lands on his side, 2 rolls right over, 3 sits down hard with his legs in the air, 4 flies. Then a hand on the grass, a knee, and up.
 *  s: which side the knock came from. Every one has a beat where the weight comes down */
function fall(P, v, u, s) {
  const up = 0.7, w = u < up ? 1 : 1 - ease((u - up) / (1 - up)), g = bump(u, up - 0.04, 1), thud = bump(u, 0.26, 0.42); Object.assign(P, ZERO);
  if (v === 1) { const k = ease(u / 0.26) * w; P.roll = s * 1.35 * k; P.twist = s * 0.8 * bump(u, 0, 0.4); P.air = 0.34 * bump(u, 0, 0.27) + 0.05 * thud; P.hipL = 0.75 * k; P.kneeL = 1.3 * k; P.hipR = 0.25 * k; P.kneeR = 0.8 * k; P.armL = 1.5 * k; P.armR = 0.9 * k; P.armLs = P.armRs = 0.7 * k; P.elbowL = P.elbowR = 0.6; P.spine = 0.3 * k; }
  else if (v === 2) { const r = ease(u / 0.6), k = bump(u, 0, 0.66); P.pitch = TAU * r; P.air = 0.28 * bump(u, 0, 0.24); P.hipL = P.hipR = 1.9 * k; P.kneeL = 1.9 * k; P.kneeR = 1.7 * k; P.spine = 0.75 * k; P.head = 0.4 * k; P.armL = P.armR = 1.3 * k; P.armLs = P.armRs = 0.35; P.elbowL = P.elbowR = 1.1 * k + 0.2; const q = bump(u, 0.55, 1); P.kneeL += 1.3 * q; P.kneeR += 0.9 * q; P.hipL += 1.0 * q; P.hipR += 0.2 * q; P.spine += 0.3 * q; return; }
  else if (v === 3) { const k = ease(u / 0.22) * w; P.pitch = -1.0 * k; P.air = 0.2 * bump(u, 0, 0.23) + 0.04 * thud; P.hipL = (1.5 + 0.35 * thud) * k; P.hipR = (1.15 + 0.5 * thud) * k; P.kneeL = 0.55 * k + 0.1; P.kneeR = 0.9 * k + 0.1; P.spine = 0.85 * k; P.armL = P.armR = -0.95 * k; P.armLs = P.armRs = 0.45 * k + 0.1; P.elbowL = P.elbowR = 0.1; P.head = -0.25 * thud + 0.15 * k; P.hipLs = P.hipRs = 0.25 * k; }
  else if (v === 4) { const k = ease(u / 0.2) * w, f = bump(u, 0, 0.36); P.pitch = 1.5 * k; P.air = 0.62 * f + 0.09 * bump(u, 0.36, 0.5); P.armL = P.armR = 2.7 * k; P.armLs = P.armRs = (0.3 + 0.7 * f) * k; P.elbowL = P.elbowR = 0.25; P.hipLs = P.hipRs = (0.15 + 0.4 * f) * k; P.hipL = -0.15 * k + 0.4 * f; P.hipR = -0.05 * k - 0.4 * f; P.kneeL = 0.5 * k; P.kneeR = 0.7 * k; P.head = -0.5 * k; }
  else { const k = ease((u - 0.08) / 0.2) * w, st = bump(u, 0, 0.2); P.pitch = 1.42 * k; P.hipL = 0.9 * st + 0.3 * k; P.kneeL = 0.6 * st + 0.85 * k; P.hipR = -0.5 * st; P.kneeR = 0.9 * st + 0.25 * k; P.spine = 0.35 * st; P.armL = 1.9 * k + 0.9 * st; P.armR = 1.6 * k + 0.6 * st; P.armLs = P.armRs = 0.55 * k + 0.5 * st; P.elbowL = P.elbowR = 0.35 + 0.5 * thud; P.air = 0.2 * bump(u, 0.05, 0.28) + 0.04 * thud; P.roll = s * 0.24 * k; P.head = -0.35 * k; }
  P.hipL += 1.15 * g; P.kneeL += 1.45 * g; P.hipR -= 0.3 * g; P.kneeR += 1.65 * g; P.spine += 0.5 * g; P.armL += 0.5 * g; P.armR += 0.35 * g; P.elbowL += 0.3 * g;
}
/** knocked, but still on his feet. u 0..1 how far he is through it */
function stagger(P, k, s, u, t) {
  const b = 1 - ease(u), q = t * 15; Object.assign(P, ZERO);
  if (k === 'bump') { P.roll = s * 0.55 * b; P.hipLs = s > 0 ? -0.18 * b : 0.62 * b; P.hipRs = s > 0 ? 0.62 * b : -0.18 * b; P.kneeL = 0.35 + 0.5 * b; P.kneeR = 0.35 + 0.5 * b; P.hipL = 0.3 * b; P.hipR = 0.3 * b; P.armLs = 0.35 + 0.95 * b; P.armRs = 0.35 + 0.95 * b; P.twist = s * 0.4 * b; P.spine = 0.2 * b; P.tiltH = -s * 0.25 * b; }
  else if (k === 'hop') { const h = Math.abs(sin(t * 8.5)); P[s > 0 ? 'hipR' : 'hipL'] = 1.25 * b + 0.1; P[s > 0 ? 'kneeR' : 'kneeL'] = 1.9 * b + 0.1; P[s > 0 ? 'hipL' : 'hipR'] = 0.1; P[s > 0 ? 'kneeL' : 'kneeR'] = 0.2 + 0.4 * (1 - h) * b; P.air = 0.13 * h * b; P.spine = 0.5 * b; P[s > 0 ? 'armR' : 'armL'] = 0.9 * b; P[s > 0 ? 'armL' : 'armR'] = 0.4; P[s > 0 ? 'armLs' : 'armRs'] = 1.0 * b; P.elbowL = P.elbowR = 0.6; P.head = 0.2 * b; }
  else if (k === 'wrong') { const L_ = s > 0; P.roll = s * 0.62 * b; P[L_ ? 'hipRs' : 'hipLs'] = 0.85 * b; P[L_ ? 'kneeR' : 'kneeL'] = 0.25 + 0.2 * b; P[L_ ? 'hipL' : 'hipR'] = 0.75 * b; P[L_ ? 'kneeL' : 'kneeR'] = 0.2 + 1.35 * b; P.spine = 0.6 * b; P[L_ ? 'armRs' : 'armLs'] = 0.7 * b; P[L_ ? 'armLs' : 'armRs'] = 1.35 * b; P.armL = P.armR = 0.4 * b; P.elbowL = P.elbowR = 0.2; P.twist = -s * 0.5 * b; P.head = -0.2 * b; P.tiltH = -s * 0.3 * b; }
  else if (k === 'spin') { P.armLs = P.armRs = 1.15 * b + 0.15; P.kneeL = 0.35 + 0.5 * b; P.hipL = 0.55 * b; P.kneeR = 0.35; P.hipR = -0.2 * b; P.spine = 0.22 * b; P.roll = s * 0.22 * b; P.head = 0.15 * b; }
  else { const c = sin(q); P.spine = 0.72 * b + 0.05; P.hipL = 0.3 + 0.75 * c * b; P.hipR = 0.3 - 0.75 * c * b; P.kneeL = 0.35 + 0.6 * Math.max(0, -c) * b; P.kneeR = 0.35 + 0.6 * Math.max(0, c) * b; P.armL = 1.0 * b + 1.3 * sin(q * 0.8) * b; P.armR = 1.0 * b - 1.3 * sin(q * 0.8) * b; P.armLs = P.armRs = 0.75 * b + 0.15; P.elbowL = P.elbowR = 0.3; P.head = -0.35 * b; P.roll = 0.16 * sin(q * 0.5) * b; }
}
/** everything that is not running: kick, tackle, slide, dive, header, throw, fall, celebrations, catch ... written over the pose P */
export function actPose(P, a, u, t) {
  switch (a.type) {
    case 'kick': {
      const s = a.foot || 1, w = a.at || 0.35, pw = a.power ?? 0.6, back = ease(Math.min(1, u / w)), fw = u < w ? 0 : (u - w) / (1 - w), sw = sin(Math.min(1, fw * 1.7) * Math.PI / 2) * (1 - ease((fw - 0.62) / 0.38) * 0.75);
      const hip = u < w ? -0.95 * back * pw : -0.95 * pw + (1.55 + pw * 0.85) * sw, knee = u < w ? 1.75 * back * (0.4 + pw * 0.6) : 0.12 + 1.2 * Math.max(0, 0.18 - fw) + ease((fw - 0.6) / 0.4) * 0.4;
      Object.assign(P, ZERO); if (s > 0) { P.hipR = hip; P.kneeR = knee; P.hipL = 0.12; P.kneeL = 0.32; P.footR = 0.55; } else { P.hipL = hip; P.kneeL = knee; P.hipR = 0.12; P.kneeR = 0.32; P.footL = 0.55; }
      P.armLs = 0.55 + pw * 0.6; P.armRs = 0.5 + pw * 0.45; const ar = s > 0 ? -1 : 1; P.armL = ar * -0.7 * (u < w ? -back : sw) * 0.8; P.armR = -P.armL; P.elbowL = P.elbowR = 0.45; P.spine = a.lob ? -0.22 * sw + 0.05 : 0.1 + 0.18 * sw - 0.12 * back * (u < w); P.twist = s * (u < w ? -0.35 * back : 0.4 * sw) * pw; P.air = pw > 0.75 ? 0.06 * bump(fw, 0.1, 0.8) : 0;
      if (pw < 0.5 && !a.lob) { const q = (0.5 - pw) * 1.6 * (u < w ? back * 0.5 : sw); if (s > 0) { P.hipRs = 0.5 * q; P.footR = -0.25; } else { P.hipLs = 0.5 * q; P.footL = -0.25; } P.spine += 0.08; } else { if (s > 0) { P.hipL += 0.06; P.kneeL += 0.22 * back * (1 - ease(fw * 1.4)); } else { P.hipR += 0.06; P.kneeR += 0.22 * back * (1 - ease(fw * 1.4)); } P.roll = s * 0.16 * pw * (u < w ? back : 1 - ease((fw - 0.5) / 0.5)); }
      if (a.volley) { P.roll = -s * 0.55 * bump(u, 0.1, 1); if (s > 0) P.hipRs = 0.7 * bump(u, 0.1, 1); else P.hipLs = 0.7 * bump(u, 0.1, 1); P.air = 0.25 * bump(u, 0.1, 0.9); }
      if (a.bike) { P.pitch = -1.7 * bump(u, 0, 1.0); P.air = 1.0 * bump(u, 0, 1); P.hipR = 2.0 * bump(u, 0.15, 0.8); P.kneeR = 0.3; P.hipL = 1.2 * bump(u, 0, 0.6); P.kneeL = 0.9; } break; }
    case 'touch': { const b = bump(u); if ((a.foot || 1) > 0) { P.hipR = 0.55 * b; P.kneeR = 0.45; P.footR = -0.3 * b; } else { P.hipL = 0.55 * b; P.kneeL = 0.45; P.footL = -0.3 * b; } P.armLs = P.armRs = 0.4; break; }
    case 'chest': { const b = bump(u); P.spine = -0.42 * b; P.armLs = P.armRs = 0.9 * b + 0.1; P.elbowL = P.elbowR = 0.6; P.kneeL = P.kneeR = 0.4 * b; P.head = 0.3 * b; break; }
    case 'header': { Object.assign(P, ZERO); const h = a.h ?? 0.45, w = a.at || 0.4; P.air = h * bump(u, 0.02, 0.95); const c = u < w ? ease(u / w) : 1 - ease((u - w) / 0.18); P.spine = u < w ? -0.45 * c : 0.5 * (1 - c) * (1 - ease((u - 0.75) / 0.25)); P.head = u < w ? 0.1 : 0.35 * (1 - c) * (1 - ease((u - 0.7) / 0.3)); P.armL = P.armR = 0.7; P.armLs = P.armRs = 0.75; P.elbowL = P.elbowR = 0.9; P.kneeL = 0.9 * bump(u, 0, 1); P.kneeR = 0.4; P.hipL = 0.1; P.hipR = -0.15; if (a.diving) { P.pitch = 1.15 * bump(u, 0, 1.3); P.air = 0.55 * bump(u, 0, 0.75); P.armL = P.armR = 1.6; } break; }
    case 'tackle': { const b = bump(u), v = a.v || 0, R_ = (a.foot || 1) > 0, h = R_ ? 'hipR' : 'hipL', k = R_ ? 'kneeR' : 'kneeL', h2 = R_ ? 'hipL' : 'hipR', k2 = R_ ? 'kneeL' : 'kneeR', s = R_ ? 1 : -1; Object.assign(P, ZERO); P.armLs = 0.8 * b + 0.15; P.armRs = 0.65 * b + 0.15; if (v === 1) { P[h] = 0.85 * b; P[k] = 0.35 + 0.35 * b; P[R_ ? 'footR' : 'footL'] = -0.45 * b; P[R_ ? 'hipRs' : 'hipLs'] = 0.3 * b; P[h2] = -0.35 * b; P[k2] = 0.95 * b + 0.1; P.spine = 0.42 * b + 0.08; P.roll = s * 0.14 * b; P.armL = P.armR = -0.35 * b; } else if (v === 2) { P[h] = 0.45 * b; P[k] = 0.55 * b + 0.1; P[h2] = -0.3 * b; P[k2] = 0.5 * b + 0.1; P.spine = 0.3 * b; P.roll = s * 0.42 * b; P.twist = -s * 0.5 * b; P[R_ ? 'armRs' : 'armLs'] = 0.05; P[R_ ? 'elbowR' : 'elbowL'] = 1.6 * b; P[R_ ? 'hipRs' : 'hipLs'] = 0.45 * b; } else { P[h] = 1.25 * b; P[k] = 0.25; P[R_ ? 'footR' : 'footL'] = -0.3; P[h2] = -0.15 * b; P[k2] = 0.75 * b + 0.1; P.spine = -0.08 * b + 0.12; P.armL = -0.3 * b; } break; }
    case 'slide': { const k = Math.min(1, u * 5) * (1 - ease((u - 0.7) / 0.12)), g = bump(u, 0.68, 1.02), s = a.v ? -1 : 1, L_ = s > 0; Object.assign(P, ZERO); P.pitch = -1.12 * k; P[L_ ? 'hipR' : 'hipL'] = 0.52 * k + 0.95 * g; P[L_ ? 'kneeR' : 'kneeL'] = 0.05 + 1.35 * g; P[L_ ? 'footR' : 'footL'] = -0.4 * k; P[L_ ? 'hipL' : 'hipR'] = 0.9 * k - 0.35 * g; P[L_ ? 'kneeL' : 'kneeR'] = 1.75 * k + 1.5 * g; P.roll = -s * 0.2 * k; P.spine = 0.72 * k + 0.55 * g; P.armLs = 1.0 * k + 0.2; P.armL = (L_ ? -0.9 : 0.5) * k + (L_ ? 0.4 : 0.7) * g; P.armRs = 0.9 * k + 0.2; P.armR = (L_ ? 0.5 : -0.9) * k + (L_ ? 0.7 : 0.4) * g; P.elbowL = P.elbowR = 0.35; break; }
    case 'dive': { const k = Math.min(1, u * 4.2) * (u > 0.8 ? 1 - ease((u - 0.8) / 0.2) : 1), s = a.side || 1, h = a.h ?? 0.6; Object.assign(P, ZERO); P.roll = -s * 1.42 * k; P.air = (h * 0.9 + 0.05) * bump(u, 0.02, 0.52); P.armL = P.armR = 2.9 * k; P.armLs = P.armRs = 0.12; P.elbowL = P.elbowR = 0.12; P.hipLs = 0.22 * k; P.hipRs = 0.3 * k; P.kneeL = s > 0 ? 0.9 * k : 0.25; P.kneeR = s > 0 ? 0.25 : 0.9 * k; P.hipL = s > 0 ? 0.5 * k : 0; P.hipR = s > 0 ? 0 : 0.5 * k; break; }
    case 'catch': { const b = bump(u, 0, 1.4); Object.assign(P, ZERO); const h = a.h ?? 1; if (h > 1.5) { P.armL = P.armR = 2.7 * b; P.air = 0.35 * bump(u, 0, 0.8); P.kneeL = 0.5; } else if (h < 0.5) { P.spine = 1.0 * b; P.kneeL = P.kneeR = 1.1 * b; P.hipL = P.hipR = 0.8 * b; P.armL = P.armR = 0.7; } else { P.armL = P.armR = 1.3 * b; P.elbowL = P.elbowR = 0.6; P.spine = 0.2; } P.armLs = P.armRs = -0.05; break; }
    case 'hold': Object.assign(P, ZERO); P.armL = P.armR = 0.75; P.elbowL = P.elbowR = 1.5; P.armLs = P.armRs = -0.12; P.kneeL = P.kneeR = 0.15; P.hipL = P.hipR = 0.1; break;
    case 'throw': { Object.assign(P, ZERO); const w = 0.55, c = u < w ? ease(u / w) : 1 - ease((u - w) / 0.25); P.armL = P.armR = 2.75 + 0.5 * c - (u > w ? 1.5 * (1 - c) : 0); P.elbowL = P.elbowR = 0.35 + 0.8 * c; P.armLs = P.armRs = 0.05; P.spine = -0.35 * c + (u > w ? 0.35 * (1 - c) : 0); P.hipL = 0.25; P.hipR = -0.25; P.kneeL = 0.3; P.kneeR = 0.3; break; }
    case 'gkthrow': { Object.assign(P, ZERO); const b = ease(Math.min(1, u / 0.45)), f = ease((u - 0.45) / 0.35); P.armR = -1.2 * b + 3.6 * f; P.armRs = 0.4; P.armL = 0.9; P.elbowR = 0.2; P.twist = 0.5 * b - 1.0 * f; P.hipL = 0.5 * f; P.hipR = -0.4 * f; P.spine = 0.25 * f; break; }
    case 'fall': fall(P, a.v || 0, u, a.side || 1); break;
    case 'stumble': stagger(P, a.v || 'trip', a.side || 1, u, t); break;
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
    default: if (extra[a.type]) P.spin = extra[a.type](P, t, a.i || 0, a.n || 7) || 0;
  }
  return P;
}
