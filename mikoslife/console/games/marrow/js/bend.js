// MARROW SPRING: where the flat climb stands in the round world. (x m, h m, d m towards you) becomes a place.
// Two things, and both are dead straight from the ground to the moon:
//  the tube   the tower itself, one round wall of one size at every height. It turns past you as you go along it.
//  the sheet  everything you stand on, hit or read. One flat upright board that touches the tube right in front of the camera
//             and turns with it as one stiff piece. Nothing on it can lean, stretch or curl, wherever you are.
import * as THREE from 'three';

export const R = 14, MID = 16; // how round the tower is, and the x (m) that faces you at the start
export const sheet = { x: MID, a: 0, m: new THREE.Matrix4() };
export function turnSheet(x) { // bring the board round to where the camera looks
  sheet.x = x; const a = (sheet.a = (x - MID) / R), c = Math.cos(a), s = Math.sin(a), e = sheet.m.elements;
  e[0] = c; e[1] = 0; e[2] = -s; e[3] = 0; e[4] = 0; e[5] = 1; e[6] = 0; e[7] = 0; e[8] = s; e[9] = 0; e[10] = c; e[11] = 0; e[12] = R * s - x * c; e[13] = 0; e[14] = R * c - R + x * s; e[15] = 1;
}
turnSheet(MID);

export const stage = { d: 0 }; // the title stands on a hill in front of the tower
const X0 = 5.2, SA = (X0 - MID) / R, SX = Math.sin(SA) * (R + 26), SZ = -R + Math.cos(SA) * (R + 26);
const O = { x: 0, y: 0, z: 0, a: 0 };
function onStage(x, h, d, out) { const c = Math.cos(SA), n = Math.sin(SA), u = x - X0; out.x = SX + u * c + d * n; out.y = h; out.z = SZ - u * n + d * c; out.a = SA; return out; }
export function bend(x, h, d, out = O) { // a place on the sheet
  if (stage.d) return onStage(x, h, d, out);
  const e = sheet.m.elements; out.x = e[0] * x + e[8] * d + e[12]; out.y = h; out.z = e[2] * x + e[10] * d + e[14]; out.a = sheet.a; return out;
}
export function wrap(x, h, d, out = O) { // a place on the tube
  if (stage.d) return onStage(x, h, d, out);
  const a = (x - MID) / R; out.x = Math.sin(a) * (R + d); out.y = h; out.z = Math.cos(a) * (R + d) - R; out.a = a; return out;
}
// Matrix elements for something standing at a place, facing out: x along the path, y up, z towards you, then turned in the picture plane.
export function place(e, x, h, d, rot = 0, sx = 1, sy = sx, sz = sx) {
  const p = bend(x, h, d), c = Math.cos(p.a), s = Math.sin(p.a), cr = Math.cos(rot), sr = Math.sin(rot);
  // right = (c, 0, -s), up = (0, 1, 0), out = (s, 0, c)
  e[0] = (c * cr) * sx; e[1] = sr * sx; e[2] = (-s * cr) * sx; e[3] = 0;
  e[4] = (-c * sr) * sy; e[5] = cr * sy; e[6] = (s * sr) * sy; e[7] = 0;
  e[8] = s * sz; e[9] = 0; e[10] = c * sz; e[11] = 0; e[12] = p.x; e[13] = p.y; e[14] = p.z; e[15] = 1; return e;
}
