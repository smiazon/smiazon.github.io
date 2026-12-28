// Small tools for the celebrations: feet that stay where they are put, hands that go to a place, and the things somebody holds.
// All of it in metres of a body of normal size: x to his left, y up, z the way he looks.
import { J, ZERO } from './pose.js';
const { sin, cos, asin, acos, atan2, hypot, min, max, PI } = Math, TAU = PI * 2, LEG = 0.435, UP = 0.28, FORE = 0.29;
export const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), span = (t, a, b) => ease((t - a) / (b - a)), hump = (u) => (u <= 0 || u >= 1 ? 0 : sin(u * PI)), mix = (a, b, u) => a + (b - a) * u, Z = (P) => Object.assign(P, ZERO);
/** past the mark and back, like something with weight */
export const over = (u, k = 1.7) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2);
/** both feet on the ground. H: the hips over the ankles (0.9 stands, 0.4 is a deep squat). l, r: [left of the hips, in front of them, how high, heel up (radians)]. Set roll and twist before */
export function feet(P, H, l, r) {
  const a = P.twist * 0.3, c = cos(a), n = sin(a), cr = cos(P.roll), sr = sin(P.roll);
  for (const s of [1, -1]) {
    const f = s > 0 ? l : r, hl = f[3] || 0, up = (f[2] || 0) + (hl > 0 ? 0.17 * sin(hl) : 0), z0 = f[1] + (hl > 0 ? 0.17 * (1 - cos(hl)) : 0), X = c * f[0] - n * z0, dz = n * f[0] + c * z0, y = up - H, dx = cr * X + sr * y - s * 0.1, dy = -sr * X + cr * y + 0.05;
    const d = min(hypot(dx, dy, dz), LEG * 1.998), k = 2 * acos(d / (2 * LEG)), L = LEG * (1 + cos(k)), p = asin(max(-1, min(1, dx / L))), h = atan2(dz, -dy) - atan2(-LEG * sin(k), cos(p) * L), g = h - k + 0.08 + hl;
    if (s > 0) { P.hipL = h; P.kneeL = k; P.hipLs = p; P.footL = g; } else { P.hipR = h; P.kneeR = k; P.hipRs = -p; P.footR = g; }
  }
}
/** the same from places on the pitch: b [right, toward the camera, turned] is the body, l and r are where the feet are, in the same metres */
export function track(P, H, b, l, r) { const c = cos(b[2]), s = sin(b[2]), q = (f) => { const x = f[0] - b[0], z = f[1] - b[1]; return [x * c - z * s, x * s + z * c, f[2], f[3]]; }; feet(P, H, q(l), q(r)); }
/** a wrist goes to x, y, z, measured from the hips along the back (the shoulders are at 0.44). s 1 left, -1 right. k: how much of the way */
export function hand(P, s, x, y, z, k = 1) {
  const dx = x - s * 0.195, dy = y - 0.44, D = min(0.566, max(0.19, hypot(dx, dy, z))), ce = (D * D - UP * UP - FORE * FORE) / (2 * UP * FORE), el = min(2.4, acos(max(-1, min(1, ce)))), A = max(0.04, UP + FORE * cos(el)), p = asin(max(-0.7, min(1, s * dx / A))) * s; let a = atan2(z, -dy) - atan2(FORE * sin(el), cos(p) * A); if (a < -1.4) a += TAU;
  const n = s > 0 ? ['armL', 'armLs', 'elbowL'] : ['armR', 'armRs', 'elbowR']; P[n[0]] += (a - P[n[0]]) * k; P[n[1]] += (s * p - P[n[1]]) * k; P[n[2]] += (el - P[n[2]]) * k;
}
/** the same, but y is over the grass and z in front of his hips, whatever the back does. H as in feet() */
export function grab(P, s, x, y, z, H, k = 1) { const c = cos(P.spine), n = sin(P.spine), v = y - H - 0.095; hand(P, s, x, c * v + n * z, -n * v + c * z, k); }

/** somebody as the things he holds see him. o: {J, x, z, yaw, S, kit} */
export function holder(o) {
  const { J: Q, x, z, yaw, S = {} } = o, y = o.y || 0, T = S.tall || 1, at = (j) => [x + Q[j * 3], y + Q[j * 3 + 1], z + Q[j * 3 + 2]], sub = (a, b) => { const v = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const p = at(J.pel), u = sub(at(J.neck), p), l = sub(at(J.shL), at(J.shR)), f = [l[1] * u[2] - l[2] * u[1], l[2] * u[0] - l[0] * u[2], l[0] * u[1] - l[1] * u[0]], c = cos(yaw), s = sin(yaw), hu = sub(at(J.up), at(J.head)), n = (S.neck || 0) * 0.24 + ((o.big || 1) - 1) * 0.3;
  return { at, kit: o.kit || {}, L: at(J.haL), R: at(J.haR), /** along his back */ C: (a, b, d) => [0, 1, 2].map((i) => p[i] + (l[i] * a + u[i] * b + f[i] * d) * T), /** on the grass around him */ G: (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c], /** over the head: up, and to his left */ top: (b = 0, a = 0) => { const q = at(J.up); return [0, 1, 2].map((i) => q[i] + hu[i] * (n + b) + l[i] * a); } };
}
export const lerp3 = (a, b, u) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * u);
