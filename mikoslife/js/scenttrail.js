// ============================================================================
//  What Miko smells (2026-12-26, the owner's story: "steps out into Old Port and catches the first scent trail", "scent-led discovery pulls Miko to each
//  landmark"): while she sniffs, the first stretch of the real way to the nearest place not found yet shows as a pale ribbon on the ground, and thins out
//  ahead of her. It stays a few seconds after the nose comes up. The very first time she is out, with nothing found, it comes by itself once.
//  Not in the air, not indoors, not once everything is found (the way home has its own: walkhome.js). S.noScentTrail: off.
// ============================================================================
import { S, TODS } from './core.js';
import * as A from './actors.js';
import { makeRibbon } from './ribbon.js';
import { walkRoute } from './nav.js';
import { nearestUnfound, foundOrder } from './explore.js';
const RB = makeRibbon({ name: 'scentTrail', a: [0.95, 0.52, 0.16], b: [1, 0.86, 0.5], end: 16 });
const ST = { k: 0, hold: 0, x: 1e9, z: 0, id: '', first: false, wasIn: false, t: 0 };
const REACH = 38, FIRST = 60;
function put(reach) { const d = A.dog.pos, g = nearestUnfound(d.x, d.z); if (!g) return false; const R = walkRoute(d.x, d.z, g.x, g.z); if (!R || R.length < 2) return false; RB.lay(R, 0.62, reach); ST.x = d.x; ST.z = d.z; ST.id = g.id; return true; }
export function scentTrail(dt, T) {
  const d = A.dog; if (S.indoor) { ST.wasIn = true; ST.hold = 0; }
  const free = !S.indoor && !S.noScentTrail && !S.fly && !S.mikoFly && !S.cine && !S.menuOpen && d.grounded, nose = free && d.sniff > 0.6 && !(d.eatT > 0);
  if (free && ST.wasIn && !ST.first && !foundOrder().length) { ST.t += dt; if (ST.t > 1.2) { if (put(FIRST)) { ST.first = true; ST.hold = 11; } else ST.t = 0.6; } }/* (the walking map may still be read: try again) */
  if (nose) { const g = nearestUnfound(d.pos.x, d.pos.z); if (!g) ST.hold = 0; else { if (ST.k < 0.02 && ST.hold <= 0 || g.id !== ST.id || Math.hypot(d.pos.x - ST.x, d.pos.z - ST.z) > 14) { if (put(REACH)) ST.hold = 3.5; } else ST.hold = Math.max(ST.hold, 3.5); } }
  ST.hold -= dt; const want = free && ST.hold > 0 ? 1 : 0; ST.k += (want - ST.k) * (1 - Math.exp(-dt * (want ? 2.6 : 1.5))); if (ST.k < 0.01 && !want) { ST.k = 0; if (RB.mesh) RB.mesh.visible = false; return; }
  RB.get().visible = true; const u = RB.u(); u.uT.value = T; u.uK.value = ST.k * 0.95; u.uS.value = RB.near(d.pos.x, d.pos.z); u.uD.value = S.dayK ?? 0; u.uN.value = TODS.look === 'nuit' ? 1 : 0; }
try { window.__scent = ST; } catch (e) {}
