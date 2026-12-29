/* NEVER STUCK (2026-12-28). A parked bike by a wall once shoved Miko through the drawn stone, and there every step was refused for good.
   The shove is checked now (core.js moveCircle); this is the net under it, for every nook nobody has walked yet: told to walk, not moving, and
   not free to step more than one way of eight, she slips back to the last open spot she ran over. */
import { S, moveCircle, solidAt, world } from './core.js';
const GOOD = [], T = { still: 0, rec: 0, back: null, ax: 1e9, az: 0 };/* ax, az: where she last got a hand's breadth further */
export const UNWEDGE = { n: 0, last: null };/* (how often, and where: for the checks) */
/* how many of eight ways she could go from here */
function ways(p) { const x = p.x, z = p.z, y = p.y; let n = 0; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, dx = Math.sin(a) * 0.06, dz = Math.cos(a) * 0.06; p.x = x; p.z = z; moveCircle(p, dx, dz, 0.13, y); moveCircle(p, dx, dz, 0.13, y); if ((p.x - x) * dx + (p.z - z) * dz > 0.0024) n++; } p.x = x; p.z = z; return n; }
/* room to stand and turn: nothing solid or drawn within a third of a metre of her */
const roomy = p => !solidAt(p.x, p.z, p.y + 0.4, 0.28) && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => world.bodyBlocked && world.bodyBlocked(p.x, p.y, p.z, a * 0.02, b * 0.02, 0.36)) && ways(p) >= 6;
/* mag: how hard she is told to walk; off: riding, flying */
export function unwedge(dt, dog, mag, off) {
  const p = dog.pos; if (off) { T.still = 0; T.back = null; T.ax = 1e9; return; }
  if (T.back) { const b = T.back; b.t = Math.min(1, b.t + dt / 0.2); const k = b.t * b.t * (3 - 2 * b.t); p.x = b.x0 + (b.x1 - b.x0) * k; p.z = b.z0 + (b.z1 - b.z0) * k; if (p.y < b.y1) p.y = b.y1; dog.speed = 0; if (b.t >= 1) T.back = null; return; }
  if (Math.hypot(p.x - T.ax, p.z - T.az) > 0.2) { T.ax = p.x; T.az = p.z; T.still = 0; if (dog.grounded && (T.rec -= dt) <= 0) { T.rec = 0.1; GOOD.push([p.x, p.y, p.z]); if (GOOD.length > 16) GOOD.shift(); } return; }
  if (mag < 0.05 || S.cine) { T.still = 0; return; } T.still += dt; if (T.still < 0.6) return; T.still = 0.25; if (ways(p) > 1) return;/* (only a wall ahead: she can turn round) */
  const x0 = p.x, y0 = p.y, z0 = p.z; let to = null;
  for (let k = GOOD.length - 1; k >= 0 && !to; k--) { const g = GOOD[k]; if (Math.hypot(g[0] - x0, g[2] - z0) > 6 || Math.abs(g[1] - y0) > 1.5) continue; p.x = g[0]; p.y = g[1]; p.z = g[2]; if (roomy(p)) to = g; }
  for (let r = 0.4; r <= 4 && !to; r += 0.3) for (let i = 0; i < 12 && !to; i++) { const x = x0 + Math.sin(i * 0.5236) * r, z = z0 + Math.cos(i * 0.5236) * r, y = world.heightAt(x, z, y0); if (Math.abs(y - y0) > 0.5 || !world.walkable(x, z) || solidAt(x, z, y + 0.3, 0.2)) continue; p.x = x; p.y = y; p.z = z; if (roomy(p)) to = [x, y, z]; }
  p.x = x0; p.y = y0; p.z = z0; if (!to) return; UNWEDGE.n++; UNWEDGE.last = [x0, y0, z0]; T.still = 0; T.back = { t: 0, x0, z0, x1: to[0], y1: to[1], z1: to[2] };
}
try { window.__unwedge = UNWEDGE; } catch (e) {}
