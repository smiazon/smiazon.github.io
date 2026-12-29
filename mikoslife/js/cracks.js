// ============================================================================
//  No little cracks (2026-12-28, the owner: "make sure there arent little cracks we can walk it, we have to fuse and close down everylittle nook and
//  crack in all of oldport or playable area ... especailyl next to the water and silo where its bugy with water").
//  world.js already walls off the gaps between two buildings (HOLES, SHUT_WAYS). What was left: slots a hand wide beside a drawn wall, between a post
//  and the quay's edge, behind a planter; and strips at the foot of the quays where the map says ground and the river is over it.
//  The first are baked: data/check_cracks.js finds them in the game's page, data/bake_cracks.py writes js/cracksdata.js. The second is a rule: where the
//  ground lies under the water there is nothing to stand on. Somebody already in one can always walk out. After the ground or the props change, run both.
// ============================================================================
import { S, world } from './core.js';
import { waterYAt, heightAt, maskAt, AUDIT, M } from './world.js';
import { SEAL } from './cracksdata.js';

export const CRACKS = { off: false, cells: 0 };
const T = 128, TILES = new Map();
{ const s = atob(SEAL), n = s.length / 6, i16 = k => { const v = s.charCodeAt(k) | (s.charCodeAt(k + 1) << 8); return v > 32767 ? v - 65536 : v; };
  for (let r = 0; r < n; r++) { const z = i16(r * 6), x = i16(r * 6 + 2), l = i16(r * 6 + 4); for (let i = 0; i < l; i++) { const a = Math.floor((x + i) / T), b = Math.floor(z / T), k = a * 65536 + b; let t = TILES.get(k); if (!t) { t = new Uint8Array(T * T / 8); TILES.set(k, t); } const c = (z - b * T) * T + (x + i - a * T); t[c >> 3] |= 1 << (c & 7); CRACKS.cells++; } } }
export function crackAt(x, z) { const i = Math.floor(x * 10), j = Math.floor(z * 10), a = Math.floor(i / T), b = Math.floor(j / T), t = TILES.get(a * 65536 + b); if (!t) return false; const c = (j - b * T) * T + (i - a * T); return ((t[c >> 3] >> (c & 7)) & 1) === 1; }
/* by the water (within 5 m): ground under the river, or a ledge at the foot of a quay wall (the ground beside it stands 70 cm higher within a step). Worked out
   once for every quarter metre */
let G = null;
export const deckAt = (x, z) => { G = G || (AUDIT.grid && AUDIT.grid()); if (!G || !G.DECK) return false; const k = Math.floor(z - G.Z0) * G.GW + Math.floor(x - G.X0), d = G.DECK[k]; return d === d; };
const NEAR = [[5, 0], [-5, 0], [0, 5], [0, -5], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [3.4, 3.4], [-3.4, 3.4], [3.4, -3.4], [-3.4, -3.4]], WET = new Map();
export function wetAt(x, z) { const i = Math.round(x * 4), j = Math.round(z * 4), k = i * 65536 + j; let v = WET.get(k); if (v !== undefined) return v; x = i / 4; z = j / 4; v = false;
  if (maskAt(x, z) !== M.WATER && NEAR.some(([a, b]) => maskAt(x + a, z + b) === M.WATER) && !deckAt(x, z)) { const y = heightAt(x, z); v = y < waterYAt(x, z) + 0.12; if (!v) for (const [a, b] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) if (maskAt(x + a, z + b) !== M.WATER && !deckAt(x + a, z + b) && heightAt(x + a, z + b) - y > 0.7) { v = true; break; } }
  if (WET.size > 400000) WET.clear(); WET.set(k, v); return v; }
/* and never off a quay onto a pontoon, or up from one, in a single step (a metre or more between two spots a stride apart); the ramps and stairs are gentle */
const BYW = new Map(); export const byWater = (x, z) => { const i = Math.floor(x), j = Math.floor(z), k = i * 65536 + j; let v = BYW.get(k); if (v === undefined) { v = maskAt(i + 0.5, j + 0.5) === M.WATER || NEAR.some(([a, b]) => maskAt(i + 0.5 + a, j + 0.5 + b) === M.WATER); BYW.set(k, v); } return v; };
const ledge = (ox, oz, x, z, y) => { if (Math.abs(x - ox) + Math.abs(z - oz) > 1.2) return false; const h = heightAt(x, z, y); if (y !== undefined && Math.abs(y - h) > 1.5 && Math.abs(y - heightAt(ox, oz, y)) > 1.5) return false; return Math.abs(heightAt(ox, oz, y) - h) > 0.95; };
const w0 = world.walkable, shut = (x, z, y) => (crackAt(x, z) || wetAt(x, z)) && (y === undefined || Math.abs(y - heightAt(x, z)) < 1.5);/* (a bridge over it, or a way under, is not it) */
world.walkable = (x, z, ox, oz, y) => { if (!w0(x, z, ox, oz, y)) return false; if (CRACKS.off || S.indoor || S.mikoFly || S.fly) return true;
  if (ox !== undefined && byWater(x, z) && ledge(ox, oz, x, z, y)) return false;
  return !shut(x, z, y) || (ox !== undefined && (crackAt(ox, oz) || wetAt(ox, oz))); };
if (typeof window !== 'undefined') window.__cracks = CRACKS;
