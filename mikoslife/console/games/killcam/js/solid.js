// What you can stand on, roll up and shoot at. Boxes, ramps (straight, curved, and the inside corner of a bowl) and rails.
// Every mode asks the same questions here: how high is the ground, which way does it lean, what does this ray hit.
import * as THREE from 'three';

const V3 = THREE.Vector3;
// uphill directions a ramp can face: +x, +z, -x, -z
export const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1];

/** [x, z, w, d, h, dir, type, y0, kind, colour, thin]. type: 'bank' straight, 'quarter' curved up to a lip, 'bowl' the inside corner of a pool (dir is the low corner: 0 -x-z, 1 +x-z, 2 +x+z, 3 -x+z) */
export function makeRamp([x, z, w, d, h, dir, type = 'bank', y0 = 0, kind = 'ply', ci = 0, thin = 0, hid = 0]) { // hid: the sloping ground itself, not something leaning on a box
  const r = { ramp: true, type, dir, h, y0, kind, ci, thin, hid, x, z, w, d, min: new V3(x - w / 2, y0, z - d / 2), max: new V3(x + w / 2, y0 + h, z + d / 2) };
  r.L = type === 'bowl' ? w : dir % 2 ? d : w;
  r.A = 2 * Math.atan(Math.min(0.9, h / r.L)); r.R = r.L / Math.sin(r.A);
  if (type === 'bowl') { r.cx = dir === 0 || dir === 3 ? r.min.x : r.max.x; r.cz = dir < 2 ? r.min.z : r.max.z; }
  return r;
}
/** height gained and slope after d metres of a ramp */
export function profile(r, d) {
  if (r.type === 'bank') return [r.h * Math.min(1, Math.max(0, d / r.L)), r.h / r.L];
  const q = Math.min(r.L, Math.max(0, d)), k = Math.sqrt(Math.max(1e-4, r.R * r.R - q * q)); return [r.R - k, q / k];
}
export const surf = { y: 0, nx: 0, ny: 1, nz: 0, d: 0, ux: 0, uz: 0, s: 0 };
/** the surface of a ramp at x, z into `surf`; false when x, z is not on it (m grows the footprint) */
export function onRamp(r, x, z, m = 0) {
  if (x < r.min.x - m || x > r.max.x + m || z < r.min.z - m || z > r.max.z + m) return false;
  if (m) { x = Math.max(r.min.x, Math.min(r.max.x, x)); z = Math.max(r.min.z, Math.min(r.max.z, z)); }
  let d, ux, uz;
  if (r.type === 'bowl') { const a = x - r.cx, b = z - r.cz; d = Math.hypot(a, b); ux = d > 1e-5 ? a / d : 0; uz = d > 1e-5 ? b / d : 0; if (d >= r.L) { surf.y = r.y0 + r.h; surf.nx = surf.nz = 0; surf.ny = 1; surf.d = r.L; surf.ux = ux; surf.uz = uz; surf.s = 0; return true; } }
  else { ux = DX[r.dir]; uz = DZ[r.dir]; d = r.dir === 0 ? x - r.min.x : r.dir === 1 ? z - r.min.z : r.dir === 2 ? r.max.x - x : r.max.z - z; }
  const [y, s] = profile(r, d), k = 1 / Math.sqrt(1 + s * s);
  surf.y = r.y0 + y; surf.nx = -s * ux * k; surf.nz = -s * uz * k; surf.ny = k; surf.d = d; surf.ux = ux; surf.uz = uz; surf.s = s; return true;
}
/** the ramp under a point standing at height y (within reach), leaves its surface in `surf` */
export function rampUnder(ramps, x, y, z, up = 0.6) {
  let best = null, by = -1e9;
  for (const r of ramps) if (onRamp(r, x, z) && surf.y <= y + up && surf.y > by) { by = surf.y; best = r; }
  if (best) onRamp(best, x, z); return best;
}
/** highest thing to stand on at x, z that is not above y */
export function floorAt(boxes, ramps, x, y, z) {
  let h = 0;
  for (const b of boxes) if (!b.bound && !b.soft && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= y && b.max.y > h) h = b.max.y;
  for (const r of ramps) if (onRamp(r, x, z) && surf.y <= y && surf.y > h) h = surf.y;
  return h;
}
// ray against a box, with the face normal; null if it misses or starts inside
export function rayFace(o, d, b) {
  let tmin = -Infinity, tmax = Infinity, ax = null;
  for (const k of ['x', 'y', 'z']) {
    if (Math.abs(d[k]) < 1e-9) { if (o[k] < b.min[k] || o[k] > b.max[k]) return null; continue; }
    const inv = 1 / d[k]; let a = (b.min[k] - o[k]) * inv, c = (b.max[k] - o[k]) * inv;
    if (a > c) { const s = a; a = c; c = s; }
    if (a > tmin) { tmin = a; ax = k; }
    if (c < tmax) tmax = c;
    if (tmax < tmin) return null;
  }
  if (tmin < 0 || !ax) return null;
  const n = new V3(); n[ax] = d[ax] > 0 ? -1 : 1;
  return { t: tmin, n, out: tmax };
}
/** ray against a ramp: walks through its box and finds where it dips under the surface */
export function rayRamp(o, d, r, far = 200) {
  let t0 = 0, t1 = far, ax = null;
  for (const k of ['x', 'y', 'z']) {
    if (Math.abs(d[k]) < 1e-9) { if (o[k] < r.min[k] || o[k] > r.max[k]) return null; continue; }
    let a = (r.min[k] - o[k]) / d[k], c = (r.max[k] - o[k]) / d[k]; if (a > c) { const s = a; a = c; c = s; }
    if (a > t0) { t0 = a; ax = k; } if (c < t1) t1 = c; if (t1 <= t0) return null;
  }
  const under = (t) => { onRamp(r, o.x + d.x * t, o.z + d.z * t, 1e-3); const y = o.y + d.y * t; return y < surf.y - 1e-4 && (!r.thin || y > surf.y - r.thin); };
  if (under(t0 + 1e-4)) { if (!ax || t0 <= 0) return null; const n = new V3(); n[ax] = d[ax] > 0 ? -1 : 1; return { t: t0, n, out: t1 }; }
  const N = 18, h = (t1 - t0) / N;
  for (let i = 1; i <= N; i++) if (under(t0 + h * i)) {
    let a = t0 + h * (i - 1), c = t0 + h * i; for (let k = 0; k < 7; k++) { const m = (a + c) / 2; if (under(m)) c = m; else a = m; }
    onRamp(r, o.x + d.x * a, o.z + d.z * a, 1e-3); return { t: a, n: new V3(surf.nx, surf.ny, surf.nz), out: t1 };
  }
  return null;
}

// ---- rails: straight lines you can grind. a, b are ends
export function makeRail([x0, y0, z0, x1, y1, z1, style = 'round']) {
  const a = new V3(x0, y0, z0), b = new V3(x1, y1, z1), dir = b.clone().sub(a), len = dir.length(); dir.divideScalar(len); return { a, b, dir, len, style };
}
/** closest point along a rail to p: [distance along it, sideways distance, height of p over it] */
export function nearRail(r, x, y, z) {
  const hx = r.dir.x, hz = r.dir.z, hh = hx * hx + hz * hz || 1e-6, s = Math.max(0, Math.min(r.len, ((x - r.a.x) * hx + (z - r.a.z) * hz) / hh));
  return [s, Math.hypot(r.a.x + hx * s - x, r.a.z + hz * s - z), y - (r.a.y + r.dir.y * s)];
}
/** the top edges of a low box, as rails */
export function edges(x, z, w, d, top) {
  const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, l = [];
  if (w > 1.2) l.push([a, top, c, b, top, c, 'edge'], [a, top, e, b, top, e, 'edge']); if (d > 1.2) l.push([a, top, c, a, top, e, 'edge'], [b, top, c, b, top, e, 'edge']); return l;
}
// ---- things to build layouts with
/** a flight of steps going up towards dir from the low edge at x, z */
export function stairs(x, z, w, dir, n, rise, run, y0 = 0, kind = 'plaster', ci = 0) {
  return Array.from({ length: n }, (_, i) => { const at = run * (i + 0.5), h = rise * (i + 1), a = x + DX[dir] * at, b = z + DZ[dir] * at; return dir % 2 ? [a, b, w, run, h, y0, kind, ci] : [a, b, run, w, h, y0, kind, ci]; });
}
/** four walls with openings. open: [side 0 +x, 1 +z, 2 -x, 3 -z, offset along the wall, width, sill, head] */
export function room(x, z, w, d, h, y0, kind, ci, open = [], t = 0.35, roof = 0.3) {
  const out = [];
  for (let s = 0; s < 4; s++) {
    const alongZ = s % 2 === 0, len = alongZ ? d : w - t * 2, cx = x + DX[s] * (w / 2 - t / 2), cz = z + DZ[s] * (d / 2 - t / 2);
    const put = (a, b, lo, hi) => { if (b - a > 0.02 && hi - lo > 0.02) { const m = (a + b) / 2; out.push(alongZ ? [cx, z + m, t, b - a, hi - lo, y0 + lo, kind, ci] : [x + m, cz, b - a, t, hi - lo, y0 + lo, kind, ci]); } };
    let at = -len / 2; for (const [, off, ow, sill, head] of open.filter((o) => o[0] === s).sort((a, b) => a[1] - b[1])) { put(at, off - ow / 2, 0, h); put(off - ow / 2, off + ow / 2, 0, sill); put(off - ow / 2, off + ow / 2, head, h); at = off + ow / 2; }
    put(at, len / 2, 0, h);
  }
  if (roof) out.push([x, z, w + 0.3, d + 0.3, roof, y0 + h, kind, ci]); return out;
}
