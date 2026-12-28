// The dances. A dance is a function of time and of the place somebody has in the group, so a whole team can do it together,
// and the menu, a card and the pitch all draw the same thing. Steps only, no songs belong to them.
import { ZERO, idlePose, extra } from './pose.js';
import { JOYS } from './joy.js';
import { TOGETHER } from './dance2.js';
const { sin, cos, PI, floor, abs, max, min } = Math, TAU = PI * 2, ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), frac = (v) => v - floor(v), Z = (P) => Object.assign(P, ZERO), mix = (a, b, u) => a + (b - a) * u;
/** goes through a list of values, one per beat, and gets there early in the beat like somebody who knows the steps */
const step = (L, b, snap = 0.42) => { const i = floor(b), n = L.length, a = L[((i % n) + n) % n], c = L[(((i + 1) % n) + n) % n]; return mix(a, c, ease((frac(b) - (1 - snap)) / snap)); };
const knees = (P, k, h = k * 0.5) => { P.kneeL = P.kneeR = k; P.hipL = P.hipR = h; };
const BPM = 122, beat = (t) => t * BPM / 60;

export const DANCES = {
  /** arms go across together, one in front and one behind, the hips go the other way */
  floss: { name: 'The floss', form: 'crowd', pose(P, t) {
    const b = beat(t) * 1.5, x = -cos(b * PI), i = floor(b), f = [1, -1, -1][((i % 3) + 3) % 3], n = [1, -1, -1][(((i + 1) % 3) + 3) % 3], q = mix(f, n, ease((frac(b) - 0.34) / 0.32)); Z(P); knees(P, 0.22 + 0.1 * abs(sin(b * PI)), 0.12); P.hipLs = P.hipRs = 0.2; P.armLs = 0.12 + x * 0.78; P.armRs = 0.12 - x * 0.78; P.armL = 0.36 * q; P.armR = -0.36 * q; P.elbowL = P.elbowR = 0.02; P.roll = x * 0.17; P.tiltH = -x * 0.14; P.twist = x * 0.12; return 0; } },
  /** two open hands weighing nothing at all */
  six: { name: 'Six seven', form: 'crowd', pose(P, t) {
    const b = beat(t), s = sin(b * PI); Z(P); knees(P, 0.16 + 0.08 * abs(s), 0.08); P.hipLs = P.hipRs = 0.17; P.armLs = P.armRs = 0.34; P.armL = 0.34 + s * 0.42; P.armR = 0.34 - s * 0.42; P.elbowL = 1.3 + s * 0.22; P.elbowR = 1.3 - s * 0.22; P.tiltH = s * 0.14; P.roll = s * 0.05; P.head = -0.06; P.spine = -0.03; return 0; } },
  /** riding a horse that is not there, reins first, then the rope */
  horse: { name: 'The horse', form: 'v', pose(P, t) {
    const b = beat(t) * 1.06, h = abs(sin(b * PI)), L = floor(b) % 4, side = [1, 0, 1, 1][((L % 4) + 4) % 4], rope = floor(b / 8) % 2; Z(P); P.air = 0.085 * h; P.hipLs = P.hipRs = 0.4; const up = 0.5 * h; P.kneeL = 0.55 + (side ? up * 1.7 : 0); P.hipL = 0.36 + (side ? up : 0); P.kneeR = 0.55 + (side ? 0 : up * 1.7); P.hipR = 0.36 + (side ? 0 : up); P.spine = 0.12 + 0.06 * h; P.head = -0.1 + 0.1 * h;
    if (!rope) { P.armL = 1.15 + 0.22 * h; P.armR = 1.0 + 0.22 * h; P.elbowL = P.elbowR = 0.75; P.armLs = P.armRs = -0.42; } else { P.armR = 2.85 + 0.22 * sin(b * TAU); P.armRs = 0.2 + 0.4 * cos(b * TAU); P.elbowR = 0.85; P.armL = 0.8; P.armLs = -0.5; P.elbowL = 1.55; P.tiltH = 0.12; } return 0; } },
  /** a few steps, down on the back with the legs open, up on the head, and hold it */
  break: { name: 'Breakdance', form: 'ring', pose(P, t, i) {
    const c = 9.6, q = ((t + i * 0.0) % c + c) % c, b = beat(t); Z(P); const kick = (s) => { const k = abs(sin(b * PI)); P.hipLs = P.hipRs = 0.2; knees(P, 0.35, 0.2); if (s) { P.hipL = 1.05 * k; P.kneeL = 0.4; P.armR = 1.1 * k; P.armL = -0.6 * k; } else { P.hipR = 1.05 * k; P.kneeR = 0.4; P.armL = 1.1 * k; P.armR = -0.6 * k; } P.elbowL = P.elbowR = 1.1; P.armLs = P.armRs = 0.6; P.air = 0.05 * k; P.spine = 0.18; };
    if (q < 2.4) { kick(floor(b) % 2); return 0; }
    if (q < 5.4) { const u = q - 2.4, k = ease(u / 0.35) * (1 - ease((u - 2.7) / 0.3)); P.pitch = -1.36 * k; P.hipLs = P.hipRs = (0.75 + 0.2 * sin(u * 7)) * k; P.hipL = (0.55 + 0.5 * sin(u * 8.4)) * k; P.hipR = (0.55 - 0.5 * sin(u * 8.4)) * k; P.kneeL = P.kneeR = 0.25; P.armLs = P.armRs = 0.9; P.elbowL = P.elbowR = 1.4; P.spine = 0.4 * k; return u * 8.4 * k; }
    if (q < 8.3) { const u = q - 5.4, k = ease(u / 0.4) * (1 - ease((u - 2.5) / 0.4)); P.pitch = 3.02 * k; P.armL = P.armR = 2.5 * k; P.armLs = P.armRs = 0.55 * k + 0.1; P.elbowL = P.elbowR = 0.95; P.hipLs = P.hipRs = (0.35 + 0.45 * abs(sin(u * 2.3))) * k; P.kneeL = 0.3 + 0.8 * k * abs(sin(u * 2.3 + 1)); P.kneeR = 0.3; P.air = 0.02; return ease((u - 0.3) / 2.2) * TAU * 3; }
    const u = min(1, (q - 8.3) / 0.25); P.armL = 0.22 * u; P.armR = 0.12 * u; P.elbowL = 1.15 * u; P.elbowR = 1.25 * u; P.armLs = P.armRs = 0.15; P.fold = u; P.hipLs = P.hipRs = 0.24 * u; P.spine = -0.12 * u; P.tiltH = 0.16 * u; P.head = -0.1; return 0; } },
  /** the group in a V, every count on the beat, front to back */
  kpop: { name: 'The formation', form: 'v', pose(P, t, i) {
    const b = beat(t) - (floor(beat(t) / 16) % 2 ? (i ? (floor((i + 1) / 2)) * 0.25 : 0) : 0), S = (L, k) => step(L, b, k); Z(P); const hop = abs(sin(b * PI)); knees(P, 0.2 + 0.12 * hop, 0.12); P.hipLs = S([0.14, 0.34, 0.14, 0.14, 0.3, 0.3, 0.14, 0.4]); P.hipRs = S([0.14, 0.14, 0.34, 0.14, 0.3, 0.3, 0.14, 0.4]);
    P.armR = S([2.9, 1.5, 0.3, 1.9, 2.7, 0.2, -0.35, 2.4]); P.armRs = S([0.35, -0.15, 0.7, -0.5, 0.3, 1.45, 0.7, 0.55]); P.elbowR = S([0.1, 0.1, 1.4, 1.9, 1.5, 0.1, 1.7, 1.75]); P.armL = S([-0.35, 0.3, 1.5, 1.9, 2.7, 0.2, -0.35, 0.1]); P.armLs = S([0.7, 0.7, -0.15, -0.5, 0.3, 1.45, 0.7, 0.3]); P.elbowL = S([1.7, 1.4, 0.1, 1.9, 1.5, 0.1, 1.7, 0.2]);
    P.twist = S([0.15, 0.3, -0.3, 0, 0, 0, 0.25, -0.2]); P.roll = S([0.06, -0.1, 0.1, 0, 0.09, -0.09, 0.08, 0]); P.tiltH = S([0.12, -0.1, 0.1, 0, 0.15, -0.15, 0, 0.18]); P.spine = S([-0.08, 0.05, 0.05, 0.22, -0.1, 0, -0.05, -0.12]); return step([0, 0, 0, 0, 0, TAU, TAU, TAU].map((v, k) => (k > 4 ? v : 0)), b % 8 < 7 ? b : 7, 0.6); } },
  /** the elbow over the face, first one way, then the other */
  dab: { name: 'The dab', form: 'crowd', pose(P, t) {
    const b = beat(t) * 0.5, s = floor(b) % 2 ? -1 : 1, k = ease(frac(b) / 0.16) * (1 - ease((frac(b) - 0.84) / 0.16)); Z(P); knees(P, 0.2 + 0.16 * k, 0.12); P.hipLs = P.hipRs = 0.2 + 0.1 * k; const A = s > 0 ? ['armL', 'armLs', 'elbowL', 'armR', 'armRs', 'elbowR'] : ['armR', 'armRs', 'elbowR', 'armL', 'armLs', 'elbowL']; P[A[0]] = 1.95 * k; P[A[1]] = 0.15 - 0.6 * k; P[A[2]] = 0.3 + 1.6 * k; P[A[3]] = 0.25 * k; P[A[4]] = 0.15 + 2.0 * k; P[A[5]] = 0.3 * (1 - k); P.tiltH = -s * 0.42 * k; P.head = 0.34 * k; P.roll = s * 0.1 * k; P.spine = 0.12 * k; P.twist = s * 0.2 * k; return 0; } },
  /** flat on the grass and rolling from the chest to the feet */
  worm: { name: 'The worm', form: 'line', pose(P, t, i) { const w = t * 6.2 - i * 0.55, k = min(1, t * 2.5); Z(P); P.pitch = (1.5 + 0.2 * sin(w)) * k; P.spine = -0.48 * sin(w + 0.4) * k; P.hipL = P.hipR = -0.36 * sin(w - 0.9) * k; P.kneeL = P.kneeR = (0.55 + 0.5 * sin(w - 1.6)) * k; P.armL = P.armR = 0.75 + 0.4 * sin(w); P.armLs = P.armRs = 0.4; P.elbowL = P.elbowR = 1.0 + 0.4 * sin(w); P.head = -0.7 * k; P.air = 0.09 * max(0, sin(w - 0.5)); return 0; } },
  /** hands on the shoulders in front, three steps and a kick */
  conga: { name: 'The conga', form: 'conga', pose(P, t, i) { const b = beat(t) * 0.96, c = ((b % 4) + 4) % 4, s = floor(b / 4) % 2 ? -1 : 1, h = abs(sin(b * PI)); Z(P); knees(P, 0.22 + 0.2 * h, 0.14); const l = floor(b) % 2; P.hipL += l ? 0.35 * h : 0; P.hipR += l ? 0 : 0.35 * h; if (i) { P.armL = P.armR = 1.42; P.elbowL = P.elbowR = 0.12; P.armLs = P.armRs = 0.02; } else { P.armL = P.armR = 2.7; P.armLs = 0.35 + 0.35 * sin(b * PI); P.armRs = 0.35 - 0.35 * sin(b * PI); P.elbowL = P.elbowR = 0.4; } if (c > 3) { const k = sin((c - 3) * PI); if (s > 0) { P.hipLs = 0.95 * k; P.kneeL = 0.1; P.hipL = 0.1; } else { P.hipRs = 0.95 * k; P.kneeR = 0.1; P.hipR = 0.1; } P.roll = s * 0.16 * k; } P.tiltH = 0.1 * sin(b * PI); return 0; } },
  /** up one after the other, the way a stand does it */
  wave: { name: 'The wave', form: 'row', pose(P, t, i) { const w = ((t * 1.5 - i * 0.17) % 2.2 + 2.2) % 2.2, k = w < 1 ? sin(w * PI) : 0; idlePose(P, t + i); P.kneeL = P.kneeR = 0.6 * (1 - k); P.hipL = P.hipR = 0.4 * (1 - k); P.spine = 0.3 * (1 - k) - 0.1 * k; P.armL = P.armR = 0.4 + 2.5 * k; P.armLs = P.armRs = 0.25 + 0.2 * k; P.elbowL = P.elbowR = 0.7 * (1 - k) + 0.05; P.air = 0.3 * k * k; return 0; } },
  /** a man running very hard and going nowhere */
  running: { name: 'The running man', form: 'v', pose(P, t) { const b = beat(t) * 1.04, s = floor(b) % 2, u = frac(b), k = sin(min(1, u * 1.15) * PI); Z(P); const a = s ? ['hipL', 'kneeL', 'hipR', 'kneeR'] : ['hipR', 'kneeR', 'hipL', 'kneeL']; P[a[0]] = 1.25 * k + 0.1 * (1 - u); P[a[1]] = 1.5 * k + 0.1; P[a[2]] = 0.32 - 0.85 * u; P[a[3]] = 0.15 + 0.3 * u; P.armL = 1.0 + 0.4 * k; P.armR = 1.0 + 0.4 * k; P.elbowL = P.elbowR = 1.75 - 0.7 * k; P.armLs = P.armRs = 0.2; P.spine = 0.1 + 0.1 * k; P.air = 0.03 * k; P.head = -0.05; return 0; } },
  /** putting out a match with both feet */
  twist: { name: 'The twist', form: 'crowd', pose(P, t, i) { const b = beat(t) * 1.02 + i * 0.5, s = sin(b * PI), low = 0.5 + 0.5 * sin(b * PI / 8); Z(P); knees(P, 0.45 + 0.65 * low, 0.32 + 0.42 * low); P.hipLs = P.hipRs = 0.2; P.twist = s * 0.75; P.armL = 0.55 - s * 0.55; P.armR = 0.55 + s * 0.55; P.elbowL = P.elbowR = 1.25; P.armLs = P.armRs = 0.42; P.spine = 0.12 + 0.12 * low; P.tiltH = s * 0.14; return -s * 0.42; } },
  robot: { name: 'The robot', form: 'row', pose(P, t, i) { const b = beat(t) * 0.5 + (i % 2) * 0.5, S = (L) => step(L, b, 0.16); Z(P); P.armL = S([1.5, 0, 1.5, 0]); P.elbowL = S([0.05, 1.57, 1.57, 0.05]); P.armR = S([0, 1.5, 0, 1.5]); P.elbowR = S([1.57, 0.05, 0.05, 1.57]); P.armLs = P.armRs = 0.1; P.twist = S([0.35, -0.35, 0.35, -0.35]); P.tiltH = S([0.2, -0.2, 0, 0.14]); P.kneeL = S([0.1, 0.5, 0.1, 0.3]); P.kneeR = S([0.4, 0.1, 0.3, 0.1]); P.hipL = P.kneeL * 0.5; P.hipR = P.kneeR * 0.5; return 0; } },
  /** sat down one behind the other, and all together on the oars */
  boat: { name: 'The boat', form: 'boat', pose(P, t, i) { const b = ((t * 0.62) % 1 + 1) % 1, k = ease(min(1, t * 2.2)), q = b < 0.4 ? 1 - ease(b / 0.4) : ease((b - 0.4) / 0.6), arm = b < 0.4 ? ease((b - 0.2) / 0.2) : 1 - ease((b - 0.4) / 0.25); Z(P); P.hipL = P.hipR = (1.42 + 0.42 * q) * k; P.kneeL = P.kneeR = (0.28 + 1.0 * q) * k; P.hipLs = P.hipRs = 0.14; P.spine = (-0.32 + 0.72 * q) * k; P.armL = P.armR = (1.18 + 0.12 * q - 0.75 * arm) * k; P.elbowL = P.elbowR = 0.08 + 1.5 * arm * k; P.armLs = P.armRs = 0.06 + 0.24 * arm; P.head = -0.1 * q; P.footL = P.footR = -0.2; return 0; } },
  /** the first one throws, the rest are the pins */
  bowl: { name: 'Bowling', form: 'pins', pose(P, t, i) {
    const c = 5.8, q = (t % c + c) % c, r = i > 3 ? 2 : i > 1 ? 1 : 0; Z(P); if (!i) { const back = ease(q / 0.55) * (1 - ease((q - 0.75) / 0.3)), go = ease((q - 0.75) / 0.3) * (1 - ease((q - 1.7) / 0.4)), up = ease((q - 2.1) / 0.3) * (1 - ease((q - 5.3) / 0.4)), h = abs(sin(q * 6.5)); P.armR = -1.15 * back + 1.75 * go + 2.7 * up; P.elbowR = 0.08 + 0.2 * up; P.armRs = 0.15 + 0.25 * up; P.armL = 0.5 * go + 2.7 * up; P.armLs = 0.3 + 0.9 * go; P.elbowL = 0.25; P.hipL = 0.16 + 0.5 * back + 0.95 * go; P.kneeL = 0.25 + 0.6 * back + 1.0 * go; P.hipR = 0.1 - 0.4 * go; P.kneeR = 0.2 + 0.35 * back + 0.85 * go; P.spine = 0.1 + 0.4 * back + 0.42 * go - 0.12 * up; P.head = -0.2 * go; P.hipLs = P.hipRs = 0.12; P.air = 0.07 * h * up; return PI * (1 - ease((q - 2.0) / 0.35)) + PI * ease((q - 5.3) / 0.45); }
    const T0 = 1.45 + r * 0.16 + (i % 2) * 0.05, d = q - T0, f = ease(d / 0.34) * (1 - ease((q - 4.3 - r * 0.1) / 0.75)), s = i % 2 ? 1 : -1, thud = d > 0.3 ? Math.exp(-(d - 0.3) * 6) : 0, w = d < 0 ? sin(max(0, d + 0.5) * 24) * 0.03 : 0; P.armL = P.armR = 0; P.armLs = P.armRs = 0.03 + 1.1 * f; P.elbowL = P.elbowR = 0.04 + 0.3 * f; P.pitch = -1.42 * f; P.roll = w; P.hipL = (0.2 + 0.9 * thud) * f; P.hipR = (0.1 + 0.6 * thud) * f; P.kneeL = 0.1 + 0.4 * f; P.kneeR = 0.1 + 0.2 * f; P.hipLs = P.hipRs = 0.02 + 0.3 * f; P.spine = 0.12 * f; P.head = 0.2 * f; P.air = 0.22 * (d > 0 && d < 0.34 ? sin(d / 0.34 * PI) : 0); const g = q > 4.2 ? sin(min(1, max(0, (q - 4.2 - r * 0.1) / 0.85)) * PI) : 0; P.kneeL += 1.3 * g; P.kneeR += 1.1 * g; P.hipL += 1.0 * g; P.hipR += 0.8 * g; P.spine += 0.5 * g; return s * 0.35 * f; } },
  /** taps of the heel, then the goggles */
  heel: { name: 'Heel dance', form: 'v', pose: (P, t, i) => JOYS.heel.pose(P, (t + (i ? 0.02 : 0)) % 4) },
  /** the scorer's big jump, everybody at once */
  bigjump: { name: 'All together', form: 'wide', pose(P, t, i) { const c = 3.1, q = (t % c + c) % c; if (q < 0.4) { Z(P); const k = ease(q / 0.4); knees(P, 0.15 + 0.8 * k, 0.08 + 0.5 * k); P.spine = 0.35 * k; P.armL = P.armR = -0.8 * k; P.hipLs = P.hipRs = 0.14; return 0; } const s = JOYS.siu.pose(P, q + 0.32) / 2.5 * TAU, e = ease((q - 2.7) / 0.4); for (const k in P) if (typeof P[k] === 'number' && k !== 'spin') P[k] += ((k === 'armLs' || k === 'armRs' ? 0.15 : k === 'elbowL' || k === 'elbowR' ? 0.3 : k === 'kneeL' || k === 'kneeR' ? 0.15 : k === 'hipLs' || k === 'hipRs' ? 0.14 : 0) - P[k]) * e; return s; } },
};
Object.assign(DANCES, TOGETHER); export const DANCE_IDS = Object.keys(DANCES);
/** the dances n of them can do */
export const dancesFor = (n) => DANCE_IDS.filter((k) => (DANCES[k].few || 0) <= n);
/** where number i of n is at t. Some stay on their place, some move (art/dance2.js) */
export const placeIn = (id, i, n, t) => (DANCES[id].go ? DANCES[id].go(t, i, n) : spot(DANCES[id].form, i, n));
/** the place of number i out of n in the group: metres to the right of the camera and away from it, and how he is turned */
export function spot(form, i, n) {
  const s = i % 2 ? 1 : -1, r = floor((i + 1) / 2);
  if (form === 'v') return [s * r * 1.15, r * 0.85, 0]; if (form === 'row') return [(i - (n - 1) / 2) * 1.0, (i % 2) * 0.25, 0];
  if (form === 'ring') { if (!i) return [0, 0, 0]; const a = PI + (i - 0.5) / (n - 1) * PI; return [cos(a) * 2.7, -sin(a) * 2.1 + 0.2, 0]; }
  if (form === 'boat') return [i * 1.06 - (n - 1) * 0.53, 0, -PI / 2]; if (form === 'pins') { if (!i) return [-1.3, -0.7, 0.35]; const w = i > 3 ? 3 : i > 1 ? 2 : 1, k = i - (i > 3 ? 4 : i > 1 ? 2 : 1); return [0.55 + (k - (w - 1) / 2) * 1.05, 1.9 + (w - 1) * 0.95, 0]; }
  if (form === 'wide') return [(i - (n - 1) / 2) * 1.2, (i % 2) * 1.0, 0]; if (form === 'line') return [(i % 2 ? 0.9 : -0.9) + (i > 3 ? 1.8 : 0), floor(i / 2) * 0.8, -PI / 2]; if (form === 'conga') return [i * 0.86 - n * 0.35, 0, -PI / 2];
  return i ? [s * (0.3 + r * 1.12), 0.45 + (r % 2) * 0.75, s * 0.12] : [0, 0, 0];
}
// arms have weight: the shoulder follows the dance a moment late, the forearm later still, and it swings past and settles
const AK = ['armL', 'armR', 'armLs', 'armRs'], EK = ['elbowL', 'elbowR'], LAG = [0.03, 0.06, 0.1, 0.14], G = LAG.map(() => ({ ...ZERO })), WA = [0.4, 0.3, 0.2, 0.1, 0], WE = [0.1, 0.2, 0.3, 0.25, 0.15];
const loose = (fn) => (P, t, i, m) => { const spin = fn(P, t, i, m); for (let k = 0; k < 4; k++) fn(G[k], max(0, t - LAG[k]), i, m); for (const [K, W] of [[EK, WE], [AK, WA]]) for (const n of K) { let v = P[n] * W[0]; for (let k = 0; k < 4; k++) v += G[k][n] * W[k + 1]; if (K === EK) { const a = n === 'elbowL' ? 'armL' : 'armR'; v = max(0.02, v - 0.3 * (G[0][a] - G[2][a])); } P[n] = v; } return spin; };
for (const k of DANCE_IDS) extra['d_' + k] = DANCES[k].go ? (P, t, i, n) => DANCES[k].pose(P, t, i, n) : loose((P, t, i) => DANCES[k].pose(P, t, i));
// little things she does on her card
extra.hello = (P, t) => { idlePose(P, t); const k = ease(min(1, t * 3.4)) * (1 - ease((t - 1.75) / 0.35)); P.armR = 2.75 * k; P.armRs = 0.15 + k * (0.38 + 0.42 * sin(t * 11)); P.elbowR = 0.35 + 0.25 * k; P.tiltH = 0.16 * k; P.roll = 0.04 * k; };
extra.flex = (P, t) => { idlePose(P, t); const k = ease(min(1, t * 3.4)) * (1 - ease((t - 1.75) / 0.35)), q = 1 + 0.06 * sin(t * 14) * k; P.armL = P.armR = 1.5 * k; P.armLs = P.armRs = 0.15 + 1.25 * k; P.elbowL = P.elbowR = 0.35 + 1.75 * k * q; P.spine = -0.08 * k; P.head = -0.08 * k; };
extra.bow = (P, t) => { idlePose(P, t); const k = sin(min(1, t / 2.1) * PI); P.spine = 0.5 * k; P.armR = 0.75 * k; P.elbowR = 0.35 + 1.5 * k; P.armRs = 0.15 - 0.5 * k; P.armLs = 0.2 + 0.9 * k; P.armL = -0.3 * k; P.kneeL = 0.16 + 0.4 * k; };
for (const k of ['hello', 'flex', 'bow']) extra[k] = loose(extra[k]);
