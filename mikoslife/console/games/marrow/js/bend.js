// MARROW SPRING: rolls the flat climb round the tower. (x m, h m, d m towards you) becomes a place in the world.
// Each part has its own curve: tight round a spire, open for the isles, bent the other way when the path runs inside the hollow.
import { ZONES } from './level.js';
import { clamp, smooth } from './util.js';

const CURVE = [1 / 14, 1 / 14, -1 / 29, 1 / 13, 1 / 30, 1 / 10.5, 1 / 14, 1 / 15, 1 / 44];
export const MID = 16; // the x (m) that faces you at the start
export function curveAt(h) {
  let k = CURVE[0];
  for (let i = 1; i < ZONES.length; i++) { const t = smooth(clamp((h - ZONES[i].h0 / 50 + 3.5) / 7, 0, 1)); if (t <= 0) break; k += (CURVE[i] - k) * t; }
  return k;
}
// the path itself also wanders towards you and away
export const depthAt = (x, h) => 1.5 * Math.sin(h * 0.045 + 1) * smooth(clamp(h / 12, 0, 1)) + (h > 140 && h < 190 ? 2.6 * Math.sin(x * 0.21) * smooth(clamp(Math.min(h - 140, 190 - h) / 10, 0, 1)) : 0);

export const stage = { d: 0 }; // the title stands on a hill in front of the tower
const X0 = 5.2, SA = CURVE[0] * (X0 - MID), SX = Math.sin(SA) * (14 + 26), SZ = -14 + Math.cos(SA) * (14 + 26);
const O = { x: 0, y: 0, z: 0, a: 0 };
export function bend(x, h, d, out = O) {
  if (stage.d) { const c = Math.cos(SA), n = Math.sin(SA), u = x - X0; out.x = SX + u * c + d * n; out.y = h; out.z = SZ - u * n + d * c; out.a = SA; return out; }
  const s = x - MID, k = curveAt(h), a = k * s, dd = d + depthAt(x, h), sn = Math.sin(a), cs = Math.cos(a);
  const T = Math.abs(k) < 1e-5 ? s : sn / k, N = Math.abs(k) < 1e-5 ? 0 : (cs - 1) / k;
  out.x = T + dd * sn; out.y = h; out.z = N + dd * cs; out.a = a; return out;
}
// Matrix elements for something standing at a place, facing out: x along the path, y up, z towards you, then turned in the picture plane.
export function place(e, x, h, d, rot = 0, sx = 1, sy = sx, sz = sx) {
  const p = bend(x, h, d), c = Math.cos(p.a), s = Math.sin(p.a), cr = Math.cos(rot), sr = Math.sin(rot);
  // right = (c, 0, -s), up = (0, 1, 0), out = (s, 0, c)
  e[0] = (c * cr) * sx; e[1] = sr * sx; e[2] = (-s * cr) * sx; e[3] = 0;
  e[4] = (-c * sr) * sy; e[5] = cr * sy; e[6] = (s * sr) * sy; e[7] = 0;
  e[8] = s * sz; e[9] = 0; e[10] = c * sz; e[11] = 0; e[12] = p.x; e[13] = p.y; e[14] = p.z; e[15] = 1; return e;
}
