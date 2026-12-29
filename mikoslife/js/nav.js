// ============================================================================
//  Way-finding, GTA style: an objective (a cyan dot other code sets: the tutorial points at the flat's door, the coffee table…) and the
//  player's own waypoint (violet, set on the big map), each with a small marker floating over the real spot, and a route to the one that
//  leads (the waypoint if there is one, else the objective) along the streets: A* over a 2 m grid read from the walk mask, sidewalks and
//  paths cheap, lawns a little dearer, roadway dear (so she crosses, not walks down the middle). Indoors the same on the flat's own floor:
//  a 10 cm grid rasterised from its colliders, which also draws the floor plan the mini map and the map show at home.
//  The route is found once and followed: every half second Miko's place on it is found again, and only when she wanders off it (or the
//  target moves) is it searched anew.
// ============================================================================
import { S, THREE, scene, camera, glowTex, colliders, world as coreWorld, solidAt, OVL, OVU, OV_LENS } from './core.js';
import { CUT, cardFace } from './cardarrow.js';
import { maskAt, M, APT, heightAt } from './world.js';
import * as Wm from './world.js';
import { sfx } from './audio.js';
import { FURN } from './homefurn.js';
import { tip, learn, tipInto, intoBusy } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */

const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const NAV = { obj: null, wp: null, route: null, rIn: false, rKey: '', rT: 0, rAge: 9, near: 0, cur: null };
export const OBJ_COL = '#5ff2ff', WP_COL = '#f06ae0';/* cyan: the game's; pink-purple: the player's own (2026-12-12, the owner: "a pink/purple icon") */
/* on the maps (paper, 2026-12-01 e-ink): the game's in ink, the player's own in the red second ink */
const MAP_OBJ = '#1f1d1a', MAP_WP = '#b8379f', PAPER = 'rgba(239,235,226,.95)';
const dog = () => window.__miko && window.__miko.A && window.__miko.A.dog;

// ---------------------------------------------------------------- the flat's frame (u across, v deep; world.js buildApartment)
const RT = () => { const r = APT.entryYaw || 0; return [Math.cos(r), Math.sin(r)]; };
/* a spot in the flat (its own u, v metres) as a world point, on its floor */
export function flatXZ(u, v) { const [c, s] = RT(); return { x: APT.ox + u * c + v * s, z: APT.oz - u * s + v * c, y: APT.fy, indoor: true }; }
export const flatUV = (x, z) => APT.toLocal ? APT.toLocal(x, z) : [0, 0];
/* named spots in the flat, for the tutorial: flatSpot('door'), flatSpot('coffeeTable')… (read live: furniture is placed the first time home) */
export function flatSpots() {
  const F = FURN, b = F.bed, sp = {
    door: [2.88, -0.35], coffeeTable: [5.35, 7.85], tv: [3.95, 7.7], sofa: [6.5, 8.3], records: [4.95, 9.55], kitchen: [6.4, 2.6], fishTank: [7.28, 4.06],
    bath: [8.7, 3.3], shower: [1.1, 2.2], balcony: [1.8, 9.3], bedroom: [1.9, 6.4], studio: [8.8, 7.8], water: APT.water, food: APT.food,
    bed: b ? [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2] : [1.3, 7.0], dogBed: F.dog ? [F.dog[0], F.dog[1]] : [9.98, 7.92],
    piano: F.piano ? F.piano.seat : [9.8, 7.0], drums: F.drums ? F.drums.seat : [9.6, 9.3], wallMap: [10.2, 7.6] };
  return sp;
}
export function flatSpot(name) { const p = flatSpots()[name]; if (!p) return null; const w = flatXZ(p[0], p[1]); w.label = ''; return w; }
/* inside the flat's walls? (the landing past the front door counts as outside) */
export function inFlat(x, z) { if (!APT.toLocal) return false; const [u, v] = APT.toLocal(x, z); return u > -0.2 && u < 10.9 && v > -0.1 && v < 10.5; }

// ---------------------------------------------------------------- the API
/* setObjective({x, z, y?, label?, indoor?}) or setObjective({u, v, label?}) for a spot in the flat (its own metres), or
   setObjective('door' | 'coffeeTable' | …) for one of flatSpots(); clearObjective() */
export function setObjective(o) {
  if (typeof o === 'string') o = flatSpot(o); if (!o) return clearObjective();
  if (o.u !== undefined) { const w = flatXZ(o.u, o.v); o = Object.assign({}, o, { x: w.x, z: w.z, y: o.y ?? w.y, indoor: true }); }
  NAV.obj = { x: +o.x, z: +o.z, y: o.y, label: o.label || '', indoor: o.indoor ?? inFlat(o.x, o.z) }; NAV.rKey = ''; mk.obj.show(NAV.obj); return NAV.obj;
}
export function clearObjective() { NAV.obj = null; NAV.rKey = ''; mk.obj.hide(); }
export function setWaypoint(o) { if (!o) return clearWaypoint(); NAV.wp = { x: +o.x, z: +o.z, y: o.y, label: o.label || '', indoor: o.indoor ?? (S.indoor && inFlat(o.x, o.z)) }; NAV.rKey = ''; mk.wp.show(NAV.wp); return NAV.wp; }
export function clearWaypoint() { NAV.wp = null; NAV.rKey = ''; mk.wp.hide(); }
/* the map's click / Enter: a waypoint there, or (on the one already there) none */
export function toggleWaypointAt(x, z, indoor, near, label) { const w = NAV.wp; if (w && !!w.indoor === !!indoor && Math.hypot(w.x - x, w.z - z) < near) { clearWaypoint(); learn('waypoint-hides-story'); return false; }
  setWaypoint({ x, z, indoor, label }); learn('map-click-route');/* (2026-12-13, the owner: learn-by-doing tips) a pin set: the map's route is known; one over the story's cyan route hides it, so say how to clear it */
  if (NAV.obj && !indoor) { const h = document.getElementById('maphelp'), mo = document.getElementById('map'), o = { touch: 'Tap your pin again to clear it', ttl: 25 };
    if (mo && mo.classList.contains('open') && h && !intoBusy(h)) tipInto('waypoint-hides-story', h, 'Click your pin again to clear it', o); else tip('waypoint-hides-story', 'Click your pin again to clear it', o); }
  return true; }
export const navTarget = () => NAV.wp || NAV.obj;

// ---------------------------------------------------------------- the town's walk grid (2 m cells), read a few rows a frame after start
const CS = 2; const G = { w: 0, h: 0, x0: 0, z0: 0, cost: null, row: 0, ready: false };
function costAt(x, z) { const m = maskAt(x, z); if (m === M.WATER || m === M.BLD || m === M.TRENCH) return 0; if (!coreWorld.walkable(x, z)) return 0;
  return m === M.WALK || m === M.BRIDGE ? 10 : m === M.PARK ? 12 : m === M.ROAD ? 26 : 14; }
function gridStep(rows) {
  if (G.ready) return; if (!G.cost) { G.x0 = Wm.X0; G.z0 = Wm.Z0; G.w = Math.ceil(Wm.MW / CS); G.h = Math.ceil(Wm.MH / CS); G.cost = new Uint8Array(G.w * G.h); G.q = new Uint8Array(G.w * G.h); G.e = new Uint8Array(G.w * G.h); }/* q: which quarters of a cell are open (bits, SUB order) */
  const end = Math.min(G.h, G.row + rows), t0 = performance.now();
  for (let j = G.row; j < end; j++) { if (j > G.row && performance.now() - t0 > GB.ms) { G.row = j; return; }/* (2026-12-12: rows by the clock too, not by the count: dense rows ran 30 ms a frame under the opening's waking) */ for (let i = 0; i < G.w; i++) { const x = G.x0 + i * CS, z = G.z0 + j * CS; let best = 0;
    let qb = 0; SUB.forEach(([ox, oz], b) => { const c = costAt(x + ox, z + oz); if (c) qb |= 1 << b; if (c && (!best || c < best)) best = c; });/* (a cell any quarter of which she can walk) */
    G.cost[j * G.w + i] = best; G.q[j * G.w + i] = qb; } }
  G.row = end; if (G.row >= G.h) G.ready = true;
}
const SUB = [[0.5, 0.5], [1.5, 0.5], [0.5, 1.5], [1.5, 1.5]];
/* then the solid things the mask doesn't know (city buildings over a lawn, fences, kiosks): 32-cell blocks nearest Miko first, a couple of
   milliseconds a frame; a quarter of a cell is shut when something at her height stands within 25 cm of it */
const BK = 32; let BQ = null; const BD = [], BC = { bk: null, j: 0 };/* BC: the block part read */
export const GB = { ms: 4 };/* the grid's own time a frame (ms): onboard.js's waking takes it down *//* BD: blocks round the flat, put off while she's in it (its building's walls stand aside for her then) */
function solidStep(budget) {
  const d = dog(); if (!d) return; if (!BQ) { const bw = Math.ceil(G.w / BK), bh = Math.ceil(G.h / BK), ci = (d.pos.x - G.x0) / CS / BK, cj = (d.pos.z - G.z0) / CS / BK; BQ = [];
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) BQ.push([i, j, (i + 0.5 - ci) ** 2 + (j + 0.5 - cj) ** 2]); BQ.sort((a, b) => b[2] - a[2]); }
  if (!S.indoor && BD.length) { BQ.push(...BD.splice(0)); TF.i = 0; }
  const t0 = performance.now(); let n = 0;
  budget = Math.min(budget, GB.ms);
  while ((BQ.length || BC.bk) && performance.now() - t0 < budget) { const bk = BC.bk || BQ.pop(), [bi, bj] = bk; if (!BC.bk) { n++; BC.j = bj * BK; }
    if (!BC.bk && S.indoor && Math.hypot(G.x0 + (bi + 0.5) * BK * CS - APT.ox, G.z0 + (bj + 0.5) * BK * CS - APT.oz) < 110) { BD.push(bk); continue; }
    BC.bk = bk;/* (a block read a few rows at a time, by the clock: a whole one in a frame was up to 30 ms) */
    for (let j = BC.j, j0 = BC.j; j < Math.min(G.h, bj * BK + BK); j++, BC.j = j) { if (j > j0 && performance.now() - t0 > budget) break; for (let i = bi * BK; i < Math.min(G.w, bi * BK + BK); i++) { const k = j * G.w + i; if (!G.cost[k]) continue; const x = G.x0 + i * CS, z = G.z0 + j * CS; let open = 0;
      let qb = 0; SUB.forEach(([ox, oz], b) => { const qx = x + ox, qz = z + oz; if (costAt(qx, qz) && !solidAt(qx, qz, heightAt(qx, qz) + 0.45, 0.25)) { open++; qb |= 1 << b; } }); G.q[k] = qb;
      if (!open) G.cost[k] = 0; else if (open < 3) G.cost[k] = Math.min(60, G.cost[k] + 6);/* (half shut: squeeze by, but rather not) */ } }
    if (BC.j >= Math.min(G.h, bj * BK + BK)) BC.bk = null; }
  if (!BQ.length && !BC.bk && TF.i < colliders.length) { thinStep(t0 + budget); return; }
  if (!BQ.length && !BD.length && !BC.bk) { G.solid = true; NAV.rKey = ''; }/* all read: the route found again on the full grid */
  else if (n) G.solidN = (G.solidN || 0) + n;
}

/* (2026-12-28) fences are thinner than the grid: a panel of 16 cm passed between two quarters and the route went straight through it. So last,
   every thin thing at her height marks the steps from cell to cell that would cross it. G.e: a bit for each way on from a cell, east, south,
   south east, south west (the other four are the neighbour's). A step over a fence is as dear as a long way round (OVER), never shut: a place
   that is fenced all the way in still gets its route */
const TF = { i: 0 }, OVER = 900, WAYS = [[1, 0], [0, 1], [1, 1], [-1, 1]];
const crossing = (ax, az, bx, bz, cx, cz, dx, dz) => { const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px); return o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) <= 0 && o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) <= 0; };
function thinStep(until) { do { for (let n = 32; n-- && TF.i < colliders.length;) thinOne(colliders[TF.i++]); } while (TF.i < colliders.length && performance.now() < until); }
function thinOne(c) { if (c.poly || c.aptHole) return; const W = G.w, b = Math.max(c.hx, c.hz); if (Math.min(c.hx, c.hz) > 0.3 || b < 0.4) return; const y = heightAt(c.cx, c.cz) + 0.45; if (y >= c.top || y < c.bottom) return;
  const L = b + 0.12, ux = c.hx >= c.hz ? c.co : c.si, uz = c.hx >= c.hz ? -c.si : c.co, x0 = c.cx - ux * L, z0 = c.cz - uz * L, x1 = c.cx + ux * L, z1 = c.cz + uz * L, cell = (v, o) => Math.floor((v - o) / CS);
  const i0 = Math.max(1, cell(Math.min(x0, x1), G.x0) - 1), i1 = Math.min(W - 2, cell(Math.max(x0, x1), G.x0) + 1), j0 = Math.max(0, cell(Math.min(z0, z1), G.z0) - 1), j1 = Math.min(G.h - 2, cell(Math.max(z0, z1), G.z0) + 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W + i; if (!G.cost[k] || G.e[k] === 15) continue; let P = null;
    WAYS.forEach(([dx, dz], w) => { const n = k + dz * W + dx; if (G.e[k] >> w & 1 || !G.cost[n]) return; P = P || cellPt(k); const Q = cellPt(n); if (crossing(P[0], P[1], Q[0], Q[1], x0, z0, x1, z1)) G.e[k] |= 1 << w; }); } }
/* does the step from cell c to its neighbour q (dx, dz away) go over a fence */
const fenced = (e, c, q, dx, dz) => dz > 0 ? e[c] >> (dx ? dx > 0 ? 2 : 3 : 1) & 1 : dz < 0 ? e[q] >> (dx ? dx < 0 ? 2 : 3 : 1) & 1 : dx > 0 ? e[c] & 1 : e[q] & 1;

// ---------------------------------------------------------------- A* on a cost grid (8 neighbours, octile, a little greedy: weight 1.25)
function astar(cost, W, H, s, t, cmin, maxN, edge = 0, E = null) {
  const N = W * H; if (!astar.g || astar.g.length < N) { astar.g = new Float32Array(N); astar.p = new Int32Array(N); astar.st = new Uint32Array(N); astar.cl = new Uint32Array(N); astar.stamp = 0; }
  const g = astar.g, par = astar.p, st = astar.st, cl = astar.cl, sp = ++astar.stamp;
  let hk = new Float32Array(4096), hv = new Int32Array(4096), hn = 0;
  const push = (k, v) => { if (hn >= hk.length) { const a = new Float32Array(hk.length * 2); a.set(hk); hk = a; const b = new Int32Array(hv.length * 2); b.set(hv); hv = b; } let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
  const pop = () => { const v = hv[0], k = hk[--hn], x = hv[hn]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = x; return v; };
  const tx = t % W, tz = (t / W) | 0, hW = cmin * 1.25;
  const h = n => { const dx = Math.abs(n % W - tx), dz = Math.abs(((n / W) | 0) - tz); return hW * (Math.max(dx, dz) + 0.4142 * Math.min(dx, dz)); };
  g[s] = 0; st[s] = sp; par[s] = -1; push(h(s), s); let n = 0;
  while (hn) { const c = pop(); if (cl[c] === sp) continue; cl[c] = sp; if (c === t) break; if (++n > maxN) return null;
    const cx = c % W, cz = (c / W) | 0, gc = g[c];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
      const q = nz * W + nx, cq = cost[q]; if (!cq || cl[q] === sp) continue; if (dx && dz && (!cost[cz * W + nx] || !cost[nz * W + cx])) continue;/* (no cutting a corner) */
      let ce = cq; if (edge && (!cost[q - 1] || !cost[q + 1] || !cost[q - W] || !cost[q + W])) ce += edge;/* (hugging a wall: dearer, so the line keeps to the middle of the walk) */
      const ng = gc + (dx && dz ? 1.4142 : 1) * (ce + cost[c]) * 0.5 + (E && fenced(E, c, q, dx, dz) ? OVER : 0); if (st[q] === sp && g[q] <= ng) continue; st[q] = sp; g[q] = ng; par[q] = c; push(ng + h(q), q); } }
  if (cl[t] !== sp) return null; const out = []; for (let c = t; c >= 0; c = par[c]) out.push(c); return out.reverse();
}
/* the nearest open cell (a waypoint dropped on a roof, Miko on a bench) */
function snap(cost, W, H, i, j, R) { i = clamp(i, 0, W - 1); j = clamp(j, 0, H - 1); if (cost[j * W + i]) return j * W + i;
  for (let r = 1; r <= R; r++) for (let a = -r; a <= r; a++) for (const [x, z] of [[i + a, j - r], [i + a, j + r], [i - r, j + a], [i + r, j + a]]) if (x >= 0 && z >= 0 && x < W && z < H && cost[z * W + x]) return z * W + x; return -1; }
/* string-pulling: from each kept cell, straight on to the farthest cell ahead it can see over ground no dearer than what the path itself
   crossed between them (so a line never cuts across a roadway the path didn't, nor through a wall) */
function pull(cost, W, p, look, Qb, E = null) { if (p.length < 3) return p; const out = [p[0]]; let i = 0;
  const los = (a, b, cmax, road) => { const ax = a % W + 0.5, az = ((a / W) | 0) + 0.5, bx = b % W + 0.5, bz = ((b / W) | 0) + 0.5, n = Math.ceil(Math.hypot(bx - ax, bz - az) * 4); let rd = 0, lastK = -1;
    for (let k = 1; k < n; k++) { const fx = ax + (bx - ax) * k / n, fz = az + (bz - az) * k / n, ix = fx | 0, iz = fz | 0, ck = iz * W + ix, c = cost[ck]; if (!c || c > cmax) return false;
      if (Qb && !(Qb[ck] >> (((fx - ix) >= 0.5 ? 1 : 0) + ((fz - iz) >= 0.5 ? 2 : 0)) & 1)) return false;/* (a shut quarter of the cell) */
      if (E && lastK >= 0 && ck !== lastK && fenced(E, lastK, ck, ix - lastK % W, iz - ((lastK / W) | 0))) return false;
      if (ck !== lastK) { lastK = ck; if (c > 14 && ++rd > road + 1) return false; } } return true; };
  while (i < p.length - 1) { let best = i + 1, cmax = cost[p[i]], road = 0; for (let j = i + 1; j < Math.min(p.length, i + look); j++) { const cj = cost[p[j]]; cmax = Math.max(cmax, cj); if (cj > 14) road++; if (los(p[i], p[j], cmax, road)) best = j; } out.push(p[best]); i = best; }
  return out; }
/* a cell's point: the middle of its open quarters (a cell half in a wall puts its point on the open side) */
function cellPt(c) { const W = G.w, x = G.x0 + (c % W) * CS, z = G.z0 + ((c / W) | 0) * CS, qb = G.q[c]; let sx = 0, sz = 0, n = 0; SUB.forEach(([ox, oz], b) => { if (qb >> b & 1) { sx += ox; sz += oz; n++; } }); return n ? [x + sx / n, z + sz / n] : [x + 1, z + 1]; }
/* fewer points (Douglas-Peucker), then a softer line (one round of Chaikin) */
function simplify(P, eps) { if (P.length < 3) return P; const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const stk = [[0, P.length - 1]];
  while (stk.length) { const [a, b] = stk.pop(); const [ax, az] = P[a], [bx, bz] = P[b], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1; let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - ax) * dz - (P[i][1] - az) * dx) / L; if (d > md) { md = d; mi = i; } } if (md > eps) { keep[mi] = 1; stk.push([a, mi], [mi, b]); } }
  return P.filter((_, i) => keep[i]); }
function chaikin(P) { if (P.length < 3) return P; const o = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1]; if (i) o.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25]); if (i + 2 < P.length) o.push([ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]); } o.push(P[P.length - 1]); return o; }

/* (2026-12-28) a leg from where she really stands, or between two cells' open sides, could still clip a slanted corner or a parked bike: each leg is
   walked once against the solid things, and one that touches goes by the path's own cells instead */
function legOpen(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.45); for (let k = 1; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; if (k * L / n < 0.5) continue; if (solidAt(x, z, heightAt(x, z) + 0.45, 0.2)) return false; } return true; }
function clearLegs(p, K, sx, sz) { const P = [[sx, sz]]; let i = -1, m = 0; for (let k = 1; k < K.length; k++) { let e = m; while (e < p.length - 1 && p[e] !== K[k]) e++; m = e; let cur = P[P.length - 1]; const end = cellPt(K[k]);
    if (legOpen(cur, end)) { P.push(end); i = e; continue; }
    while (i < e) { let j = e; while (j > i + 1 && !legOpen(cur, cellPt(p[j]))) j = i + Math.max(1, Math.floor((j - i) * 0.7)); i = j; cur = cellPt(p[j]); if (Math.hypot(cur[0] - P[P.length - 1][0], cur[1] - P[P.length - 1][1]) > 0.3) P.push(cur); } } return P; }
function townRoute(sx, sz, tx, tz) {
  if (!G.ready) return [[sx, sz], [tx, tz]];/* (the grid still being read: a straight line meanwhile) */
  const W = G.w, H = G.h, s = snap(G.cost, W, H, Math.floor((sx - G.x0) / CS), Math.floor((sz - G.z0) / CS), 8), t = snap(G.cost, W, H, Math.floor((tx - G.x0) / CS), Math.floor((tz - G.z0) / CS), 25);
  if (s < 0 || t < 0) return [[sx, sz], [tx, tz]]; const p = astar(G.cost, W, H, s, t, 10, 600000, 8, G.e); if (!p) return [[sx, sz], [tx, tz]];
  NAV.end = cellPt(t);/* (2026-12-13, the owner: waypoint goes on arriving) the reachable spot nearest the pin: a pin on a roof snaps up to 50 m away */
  const P = clearLegs(p, pull(G.cost, W, p, 80, G.q, G.e), sx, sz); P.push([tx, tz]); return P;/* (no corner rounding: a rounded corner would cut into the building it goes round) */
}

// ---------------------------------------------------------------- the flat: its plan and its floor grid, from its colliders
const PU0 = -0.45, PV0 = -1.35, PU1 = 11.05, PV1 = 10.75, PC = 0.1, PW = Math.round((PU1 - PU0) / PC), PH = Math.round((PV1 - PV0) / PC);
export const PLAN = { c: null, big: null, n: -1, cost: null, boxes: [], PU0, PV0, PU1, PV1, PX: 48 };
function flatBoxes() {
  const FY = APT.fy, [cR, sR] = RT(), out = [];
  for (const c of colliders) { if (c.poly || c.aptHole) continue; const [cu, cv] = APT.toLocal(c.cx, c.cz); if (cu < PU0 - 1 || cu > PU1 + 1 || cv < PV0 - 1 || cv > PV1 + 1) continue;
    if (Math.abs(c.bottom - FY) > 0.7 && !(c.bottom < FY && c.top > FY + 0.2)) continue;/* (the floors above and below: not ours) */
    if (c.top < FY + 0.05 || c.bottom > FY + 2.6) continue;/* the floor slab itself, the ceiling's lights */
    if (c.hx > 7 || c.hz > 7) continue;
    const pts = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = a * c.hx, lz = b * c.hz, dx = lx * c.co + lz * c.si, dz = -lx * c.si + lz * c.co; pts.push(APT.toLocal(c.cx + dx, c.cz + dz)); }
    const ht = c.top - FY; out.push({ pts, wall: ht > 2.0 && c.bottom <= FY + 0.2 && Math.min(c.hx, c.hz) < 0.2, ht, low: ht < 0.26 });/* (a wall is tall and thin: the fridge is furniture) */ }
  return out;
}
function buildPlan() {
  if (!APT.toLocal) return false; PLAN.n = colliders.length; const B = PLAN.boxes = flatBoxes();
  // the floor grid: open where the slab is (or the landing past the door), shut under anything Miko can't walk through
  const cost = new Uint8Array(PW * PH), onFloor = (u, v) => (u > -0.1 && u < 10.85 && v > -0.12 && v < 10.42) || (u > 1.98 && u < 3.78 && v > -1.3 && v <= 0.2);
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) { const u = PU0 + (i + 0.5) * PC, v = PV0 + (j + 0.5) * PC; cost[j * PW + i] = onFloor(u, v) ? 1 : 0; }
  const fill = (b, pad, val) => { const P = b.pts; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [u, v] of P) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    for (let j = Math.max(0, Math.floor((v0 - pad - PV0) / PC)); j <= Math.min(PH - 1, Math.floor((v1 + pad - PV0) / PC)); j++) for (let i = Math.max(0, Math.floor((u0 - pad - PU0) / PC)); i <= Math.min(PW - 1, Math.floor((u1 + pad - PU0) / PC)); i++) {
      const u = PU0 + (i + 0.5) * PC, v = PV0 + (j + 0.5) * PC; if (inQuad(P, u, v, pad)) { const k = j * PW + i; if (val === 0) cost[k] = 0; else if (cost[k]) cost[k] = Math.max(cost[k], val); } } };
  for (const b of B) if (!b.low) fill(b, 0.32, 3);/* a soft margin: the route keeps off the furniture */
  for (const b of B) if (!b.low) fill(b, 0.16, 0);
  PLAN.cost = cost; drawPlan(); return true;
}
function inQuad(P, u, v, pad) { let inside = true; for (let k = 0; k < 4; k++) { const [au, av] = P[k], [bu, bv] = P[(k + 1) % 4], eu = bu - au, ev = bv - av, L = Math.hypot(eu, ev) || 1; if (((u - au) * ev - (v - av) * eu) / L > pad) { inside = false; break; } } if (inside) return true;
  inside = true; for (let k = 0; k < 4; k++) { const [au, av] = P[k], [bu, bv] = P[(k + 1) % 4], eu = bu - au, ev = bv - av, L = Math.hypot(eu, ev) || 1; if (((u - au) * ev - (v - av) * eu) / L < -pad) { inside = false; break; } } return inside; }/* (either winding) */
// room names, in the flat's own metres
const ROOMS = [['Entry', 3.72, 1.05], ['Bath', 1.1, 2.6], ['Kitchen', 6.3, 2.35], ['Bath', 8.75, 3.85], ['Bedroom', 1.85, 5.6], ['Living', 5.15, 6.2], ['Studio', 8.85, 6.65], ['Balcony', 1.75, 9.45]];
const THINGS = [['bed', 'Bed'], ['sofa', 'Sofa'], ['coffeeTable', 'Table'], ['tv', 'TV'], ['fishTank', 'Tank'], ['piano', 'Piano'], ['drums', 'Drums'], ['records', 'Records']];
export const planRooms = () => ROOMS;
function drawPlan() {
  const PX = PLAN.PX, w = Math.round((PU1 - PU0) * PX), h = Math.round((PV1 - PV0) * PX);
  const c = PLAN.c || (PLAN.c = document.createElement('canvas')); c.width = w; c.height = h; const g = c.getContext('2d');
  const P = (u, v) => [(u - PU0) * PX, (v - PV0) * PX];
  g.fillStyle = '#e4dfd3'; g.fillRect(0, 0, w, h);
  // the floor: the page itself in the rooms, the landing a little greyer (ink on paper, 2026-12-01)
  g.fillStyle = '#f1ede4'; { const [a, b] = P(-0.13, -0.16), [d, e] = P(10.87, 10.44); g.fillRect(a, b, d - a, e - b); }
  g.fillStyle = '#dcd6ca'; { const [a, b] = P(1.98, -1.3), [d, e] = P(3.78, -0.1); g.fillRect(a, b, d - a, e - b); }
  const quad = b => { g.beginPath(); b.pts.forEach(([u, v], i) => { const [x, y] = P(u, v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); };
  // furniture: soft gold outlines; low things (rugs, steps) fainter
  g.lineJoin = 'round';
  for (const b of PLAN.boxes) { if (b.wall) continue; quad(b); g.fillStyle = b.low ? 'rgba(31,29,26,.04)' : 'rgba(31,29,26,.08)'; g.fill(); g.strokeStyle = b.low ? 'rgba(31,29,26,.25)' : 'rgba(31,29,26,.7)'; g.lineWidth = Math.max(1, PX * 0.025); g.stroke(); }
  // walls: cream, solid
  g.fillStyle = '#2a2723'; for (const b of PLAN.boxes) if (b.wall) { quad(b); g.fill(); }
  PLAN.big = null;
}
/* the map's version: the plan bigger, with room and furniture names (upright, the map isn't turned) */
export function planBig() {
  if (!PLAN.c) return null; if (PLAN.big) return PLAN.big; const k = 2, c = PLAN.big = document.createElement('canvas'); c.width = PLAN.c.width * k; c.height = PLAN.c.height * k; const g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.drawImage(PLAN.c, 0, 0, c.width, c.height); const PX = PLAN.PX * k, P = (u, v) => [(u - PU0) * PX, (v - PV0) * PX];
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `600 ${Math.round(PX * 0.2)}px Josefin Sans, sans-serif`; g.fillStyle = 'rgba(31,29,26,.7)'; for (const [n, u, v] of ROOMS) { const [x, y] = P(u, v); g.fillText(n.toUpperCase(), x, y); }
  g.font = `italic 400 ${Math.round(PX * 0.19)}px Fraunces, Georgia, serif`; g.fillStyle = 'rgba(31,29,26,.55)'; const SP = flatSpots();
  for (const [k2, n] of THINGS) { const p = SP[k2]; if (!p) continue; const [x, y] = P(p[0], p[1]); g.fillText(n, x, y + PX * 0.28); }
  return c;
}
function flatRoute(su, sv, tu, tv) {
  if (!PLAN.cost) return null; const W = PW, H = PH, s = snap(PLAN.cost, W, H, Math.floor((su - PU0) / PC), Math.floor((sv - PV0) / PC), 6), t = snap(PLAN.cost, W, H, Math.floor((tu - PU0) / PC), Math.floor((tv - PV0) / PC), 12);
  if (s < 0 || t < 0) return null; const p = astar(PLAN.cost, W, H, s, t, 1, 60000); if (!p) return null;
  { const e = flatXZ(PU0 + (t % W + 0.5) * PC, PV0 + (((t / W) | 0) + 0.5) * PC); NAV.end = [e.x, e.z]; }/* (2026-12-13: the open floor nearest a pin dropped on furniture) */
  const P = p.map(c => [PU0 + (c % W + 0.5) * PC, PV0 + (((c / W) | 0) + 0.5) * PC]); P[0] = [su, sv]; P.push([tu, tv]);
  return chaikin(chaikin(simplify(P, 0.08))).map(([u, v]) => { const w = flatXZ(u, v); return [w.x, w.z]; });
}
export function planReady() { if (!APT.toLocal) return false; const now = performance.now(); if (PLAN.n !== colliders.length && (!PLAN.c || now > (PLAN.t || 0))) { PLAN.t = now + 3000; buildPlan(); } return !!PLAN.c; }/* (built again when colliders come: the furniture arrives the first time home) */

// ---------------------------------------------------------------- the 3D markers: a small technicolor prism over the spot, bobbing, seen faintly through walls
/* (2026-12-05, the owner: sharper and easier to see across all filters, like the TV screen: drawn last, over every look, at the screen's own
   size: core.js OVL. 2026-12-06: "a beautiful sorta technicolor prism that looks artistic, with a hint and slight design of the white borders
   that move like when seeing things in the apartment": a three-sided glass prism, its faces running through the spectrum as it turns, its edges
   drawn in pickline.js's thin white boiling hand line (an ink shadow under it for the pale looks), and a faint fan of split light under its
   point. Two draws: the halo with the fan (a billboard, added, through walls too) and the prism (fainter behind a wall). Its own colour
   (cyan the game's, violet the player's) is the halo's heart and a tint in the glass) */
/* (2026-12-25, the owner: "the little crystal indicating where things are and waypoints it should look more diy and hand made"): an arrow cut out of a cardboard
   box with a kitchen knife, poster paint in its own colour, a white paw (the player's own pin: a star), stitches, a strip of tape and the string it hangs
   from. It swings a little and moves in steps, like a puppet film; round it a few crayon strokes. Still two draws, over every look, fainter behind a wall */
const PR_VS = `uniform float kind;varying vec3 vO;varying vec3 vN;varying vec2 vQ;void main(){vO=position;vN=normal;vec4 mv;
  if(kind<0.5){mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);vQ=position.xy;mv.xy+=position.xy*length(modelMatrix[0].xyz);}else mv=modelViewMatrix*vec4(position,1.0);
  gl_Position=projectionMatrix*mv;if(lens>0.5&&gl_Position.w>0.0){vec2 s=gl_Position.xy/gl_Position.w*0.5+0.5;gl_Position.xy=(lensI(s)*2.0-1.0)*gl_Position.w;}}`;
const PR_FS = `uniform sampler2D tD,tx;uniform vec2 res;uniform vec3 col;uniform float al,kind,uT,uS;varying vec3 vO,vN;varying vec2 vQ;
float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  if(kind<0.5){vec2 q=vQ-vec2(0.0,-0.06);q.x*=1.12;float r=length(q),a=atan(q.y,q.x)+(n2(q*3.0+uT)-0.5)*0.12,k=a/6.2832*11.0,f=abs(fract(k)-0.5);/* eleven crayon strokes, drawn again a few times a second */
    float id=floor(k),r0=0.80+0.07*h2(vec2(id,uT)),r1=r0+0.2+0.14*h2(vec2(id+3.0,uT)),m=smoothstep(0.052/r,0.024/r,f*0.62)*smoothstep(r0,r0+0.03,r)*smoothstep(r1,r1-0.04,r);
    if(abs(q.x)<0.2&&q.y>0.0)m=0.0;m*=0.55+0.45*n2(gl_FragCoord.xy*0.55+uT*5.0);float g=max(1.0-r/1.25,0.0);gl_FragColor=vec4(mix(col,vec3(1.0,0.97,0.9),0.45)*m*al+col*g*g*0.32*al,1.0);return;}
  vec2 mu=lensU(gl_FragCoord.xy/res);if(lens>0.5)mu=(floor(mu/(2.0*sp))+0.5)*2.0*sp;bool hid=gl_FragCoord.z>texture2D(tD,mu).r+0.00002;
  vec3 c;if(abs(vN.z)>0.5){c=texture2D(tx,vec2(vN.z>0.0?vO.x:-vO.x,vO.y)/vec2(1.2,1.5)+vec2(0.5,0.54)).rgb;}
  else{float w=0.5+0.5*sin((vO.x+vO.y)*150.0);c=mix(vec3(0.42,0.30,0.19),vec3(0.80,0.64,0.44),abs(vO.z)>0.036?1.0:w*0.7);}/* the cut edge: the box's own waves between two sheets */
  gl_FragColor=vec4(c,(hid?0.45:1.0)*al);}`;
function cardTex(hex, own) { const t = new THREE.CanvasTexture(cardFace(hex, own)); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; }/* (cardarrow.js: the maps' marks are cut from the same card) */
function prMat(kind, hex, al, own) { const h = parseInt(hex.slice(1), 16);
  return new THREE.ShaderMaterial({ uniforms: { ...OVU, col: { value: new THREE.Vector3((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255) }, al: { value: al }, kind: { value: kind }, uT: { value: 0 }, uS: { value: 0 }, tx: { value: kind ? cardTex(hex, own) : null } },
    transparent: true, depthTest: false, depthWrite: false, fog: false, blending: kind ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: OV_LENS + PR_VS, fragmentShader: OV_LENS + PR_FS }); }
/* the arrow, 9 cm of card at its own size; and the string over it, a thin strip up from the tape. Faces turned away are not drawn, so the near ones never fight */
function cardGeo() { const sh = new THREE.Shape(CUT.map(([x, y]) => new THREE.Vector2(x, y))), a = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.045), P = [...a.attributes.position.array], N = [...a.attributes.normal.array];
  for (const [x0, y0, x1, y1] of [[-0.012, 0.5, -0.03, 1.05]]) for (const z of [1, -1]) { const q = [[x0 - 0.011, y0], [x0 + 0.011, y0], [x1 + 0.011, y1], [x1 - 0.011, y1]], ix = z > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const i of ix) { P.push(q[i][0], q[i][1], z * 0.047); N.push(1, 0, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); a.dispose(); return g; }
const PRISM = cardGeo(), FAN = new THREE.PlaneGeometry(2.7, 2.7);
function marker(col) {
  const grp = new THREE.Group(); grp.visible = false; grp.name = 'navmarker';
  const solid = new THREE.Mesh(PRISM, prMat(1, col, 1, col === WP_COL)); solid.renderOrder = 2;
  const glow = new THREE.Mesh(FAN, prMat(0, col, 0.6)); glow.renderOrder = 1;/* (the halo and the fan show through walls too: where it is, even behind a building) */
  for (const m of [glow, solid]) { m.frustumCulled = false; grp.add(m); }
  OVL.add(grp); let tgt = null; const gu = glow.material.uniforms, su = solid.material.uniforms;
  let popT = -1;
  return { grp, show(t) { tgt = t; popT = -1; }, hide() { tgt = null; grp.visible = false; }, pop() { if (tgt) popT = -2; },/* (arrived: it swells and fades away, half a second) */
    tick(T, ph) { if (!tgt) return; if (popT === -2) popT = T; const pk = popT >= 0 ? clamp((T - popT) / 0.5, 0, 1) : 0; if (pk >= 1) { tgt = null; grp.visible = false; popT = -1; return; } const on = !S.cine && !!tgt.indoor === !!S.indoor && !(tgt.indoor && (S.ringHere || S.tvFocus || S.homeUI));/* (at home the to-do's own circle marks the place: todo.js. One sign for one thing) */ grp.visible = on; if (!on) return;
      const y0 = tgt.y ?? (tgt.indoor ? APT.fy : heightAt(tgt.x, tgt.z)), d = Math.hypot(camera.position.x - tgt.x, camera.position.y - y0, camera.position.z - tgt.z);
      const s = clamp(d * (tgt.indoor ? 0.032 : 0.062), tgt.indoor ? 0.16 : 0.4, 48), lift = tgt.indoor ? 0.95 : 1.6 + s * 0.9;/* (the same size on screen out to ~770 m) */
      grp.position.set(tgt.x, y0 + lift + Math.sin(T * 2.1 + ph) * 0.12 * s + pk * s * 0.8, tgt.z); grp.scale.setScalar(s * (1 + pk * 0.9)); { const q = Math.floor(T * 9) / 9; solid.rotation.set(0, Math.atan2(camera.position.x - tgt.x, camera.position.z - tgt.z) + Math.sin(q * 1.15 + ph) * 0.62, Math.sin(q * 1.9 + ph) * 0.11); }/* (it faces who looks for it, swinging on its string, nine drawings a second) */
      gu.al.value = (0.52 + 0.14 * Math.sin(T * 3 + ph)) * (1 - pk); su.al.value = 1 - pk; gu.uT.value = Math.floor(T * 5) * 0.37 % 97; } };
}
const mk = { obj: marker(OBJ_COL), wp: marker(WP_COL) };

// ---------------------------------------------------------------- each frame: read the grid, follow the route, arrive
let started = false;
export function updateNav(dt, T) {
  if (!started) { started = true; } if (!S.cine) { if (!G.ready) gridStep(S.indoor ? 14 : 8); else if (!G.solid) solidStep(S.indoor ? 4 : 2); }
  mk.obj.tick(T, 0); mk.wp.tick(T, 1.7); trailTick(T);
  if (window.__miko && !window.__miko.route) window.__miko.route = ROUTE;
  const d = dog(); if (!d) return; const tg = navTarget(); if (!tg) { NAV.route = null; return; }
  NAV.rT -= dt; NAV.rAge += dt; if (NAV.rT > 0) return; NAV.rT = 0.5;
  const px = d.pos.x, pz = d.pos.z, inn = !!S.indoor;
  // arrived: the waypoint goes (a soft sound); an objective stays until its owner clears it
  const dd = Math.hypot(tg.x - px, tg.z - pz), arr = tg.indoor ? 0.7 : 6; NAV.near = dd;
  /* (2026-12-13, the owner: "when you reach your waypoint the waypoint disappears") a pin on a building, a roof or the sofa can't be reached within arr: the route
     ends at the nearest open spot (NAV.end, up to 50 m off outside), so standing there counts as arriving too. Only the route made for this pin (NAV.endKey) */
  const ek = (tg === NAV.wp ? 'w' : 'o') + (inn ? 'i' : 't') + tg.x.toFixed(1) + ',' + tg.z.toFixed(1), atEnd = NAV.end && NAV.endKey === ek && Math.hypot(NAV.end[0] - px, NAV.end[1] - pz) < (inn ? 0.6 : 4);
  if (!!tg.indoor === inn && (dd < arr || atEnd)) { if (tg === NAV.wp) { const w = NAV.wp; NAV.wp = null; NAV.rKey = ''; mk.wp.pop(); NAV.pop = { x: w.x, z: w.z, indoor: !!w.indoor, t: performance.now() / 1000 }; try { sfx('arrive'); } catch (e) {}
      try { dispatchEvent(new CustomEvent('miko-arrived', { detail: { x: w.x, z: w.z, label: w.label || '' } })); } catch (e) {} NAV.route = null; return; }/* (the marker pops away; window 'miko-arrived' for the story) */ NAV.route = null; return; }
  const key = (tg === NAV.wp ? 'w' : 'o') + (inn ? 'i' : 't') + tg.x.toFixed(1) + ',' + tg.z.toFixed(1);
  if (key === NAV.rKey && NAV.route && NAV.rAge < (G.solid || inn ? 30 : 4)) {/* (while the grid is still being read: found again every few seconds) */ const off = onRoute(px, pz); if (off < (inn ? 0.9 : 9)) return; if (NAV.rAge < 1) return; }/* still on it */
  NAV.rKey = key; NAV.rAge = 0; NAV.rIn = inn; NAV.end = null; NAV.endKey = key;/* (townRoute / flatRoute fill NAV.end when they find a way) */
  if (inn) { if (!planReady()) { NAV.route = null; return; } const [su, sv] = flatUV(px, pz); let tu, tv; if (tg.indoor) [tu, tv] = flatUV(tg.x, tg.z); else[tu, tv] = [2.88, -1.0];/* outside: out the front door first */ NAV.route = flatRoute(su, sv, tu, tv); }
  else { let tx = tg.x, tz = tg.z; if (tg.indoor && APT.door) [tx, tz] = APT.door;/* home: to the street door */ NAV.route = townRoute(px, pz, tx, tz); }
  NAV.seg = 0;
}
/* how far Miko is off the route, and where on it she is (NAV.seg, NAV.cur: the point on it) */
function onRoute(px, pz) { const R = NAV.route; if (!R || R.length < 2) return 1e9; let bd = 1e9, bs = 0, bx = px, bz = pz;
  for (let i = Math.max(0, (NAV.seg || 0) - 3); i + 1 < R.length; i++) { const [ax, az] = R[i], [cx, cz] = R[i + 1], ex = cx - ax, ez = cz - az, L2 = ex * ex + ez * ez || 1, t = clamp(((px - ax) * ex + (pz - az) * ez) / L2, 0, 1), qx = ax + ex * t, qz = az + ez * t, dd = Math.hypot(px - qx, pz - qz);
    if (dd < bd) { bd = dd; bs = i; bx = qx; bz = qz; } if (bd < 1 && i > bs + 30) break; }
  NAV.seg = bs; NAV.cur = [bx, bz]; return bd; }
/* the route ahead of Miko, from her own spot (for drawing) */
export function routeAhead() { const R = NAV.route, d = dog(); if (!R || !d || NAV.rIn !== !!S.indoor) return null; onRoute(d.pos.x, d.pos.z); const o = [[d.pos.x, d.pos.z]]; if (NAV.cur) o.push(NAV.cur); for (let i = (NAV.seg || 0) + 1; i < R.length; i++) o.push(R[i]); return o; }
export const routeColor = () => NAV.wp ? WP_COL : OBJ_COL;
const mapRouteCol = () => NAV.wp ? MAP_WP : MAP_OBJ;

// ---------------------------------------------------------------- drawing helpers for main.js's maps (in whatever transform the map is in)
/* the route as a glowing line with chevrons every `gap` units pointing the way; w: line width in the context's units */
export function drawRoute(g, pts, w, gap, P = (x, z) => [x, z]) {
  if (!pts || pts.length < 2) return; const col = mapRouteCol(), Q = pts.map(([x, z]) => P(x, z));
  g.save(); g.lineJoin = g.lineCap = 'round'; g.beginPath(); Q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.strokeStyle = PAPER; g.lineWidth = w * 1.9; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  // chevrons
  g.strokeStyle = PAPER; g.lineWidth = w * 0.42; let acc = gap * 0.6;
  for (let i = 0; i + 1 < Q.length; i++) { const [ax, ay] = Q[i], [bx, by] = Q[i + 1], L = Math.hypot(bx - ax, by - ay); if (!L) continue; const ux = (bx - ax) / L, uy = (by - ay) / L;
    while (acc < L) { const x = ax + ux * acc, y = ay + uy * acc, s = w * 0.62; g.beginPath(); g.moveTo(x - ux * s - uy * s, y - uy * s + ux * s); g.lineTo(x + ux * s * 0.6, y + uy * s * 0.6); g.lineTo(x - ux * s + uy * s, y - uy * s - ux * s); g.stroke(); acc += gap; }
    acc -= L; }
  g.restore();
}
/* a target's dot: cyan disc (objective) or violet pin-diamond (waypoint), radius r */
export function drawDot(g, x, y, r, kind, T = 0) {
  const col = kind === 'wp' ? MAP_WP : MAP_OBJ; g.save(); g.translate(x, y);
  const pulse = 1 + 0.25 * (0.5 + 0.5 * Math.sin(T * 3)); g.globalAlpha = 0.18; g.fillStyle = col; g.beginPath(); g.arc(0, 0, r * 1.7 * pulse, 0, TAU); g.fill(); g.globalAlpha = 1;
  g.fillStyle = col; g.strokeStyle = PAPER; g.lineWidth = r * 0.35; g.beginPath();
  if (kind === 'wp') { g.moveTo(0, -r * 1.25); g.lineTo(r, 0); g.lineTo(0, r * 1.25); g.lineTo(-r, 0); g.closePath(); } else g.arc(0, 0, r, 0, TAU);
  g.stroke(); g.fill(); g.restore();
}
/* off the mini map: the dot held on its rim with a little arrow pointing out toward it */
export function drawEdge(g, cx, cy, R, ang, r, kind) {
  const col = kind === 'wp' ? MAP_WP : MAP_OBJ, x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R; g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = col; g.strokeStyle = PAPER; g.lineWidth = r * 0.3; g.beginPath(); g.moveTo(r * 1.9, 0); g.lineTo(r * 0.5, -r * 1.1); g.lineTo(r * 0.5, r * 1.1); g.closePath(); g.stroke(); g.fill(); g.restore();
  drawDot(g, x, y, r * 0.8, kind);
}
// ---------------------------------------------------------------- the way in the world: a few hand-drawn chevrons on the ground ahead of Miko
/* (2026-12-12: the route of the player's own waypoint only, pink-purple, in every look: OVL like the prism, fainter behind a wall; one instanced draw)
   (2026-12-14, the owner: "make the lines that guide you not move and be more ink style") still: each chevron is set down on the ground at a
   whole number of gaps back from the end of the route, so it stays where it is as she walks (the near one fades as she reaches it, a new one
   comes in far off); no float, no boil. Inked: a nib's stroke, fuller at the point, a fainter second pass a hair off, a little paper round it */
const TN = 6, TR_VS = `attribute float ia;varying vec2 vU;varying float vA;varying float vS;varying vec3 vP;void main(){vU=uv;vA=ia;vS=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.0);vP=mv.xyz;
  gl_Position=projectionMatrix*mv;if(lens>0.5&&gl_Position.w>0.0){vec2 s=gl_Position.xy/gl_Position.w*0.5+0.5;gl_Position.xy=(lensI(s)*2.0-1.0)*gl_Position.w;}}`;
const TR_FS = `uniform sampler2D tD;uniform vec2 res;uniform vec3 col;uniform float uT;varying vec2 vU;varying float vA;varying float vS;varying vec3 vP;
float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float sg(vec2 p,vec2 a,vec2 b,out float t){vec2 pa=p-a,ba=b-a;t=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0);return length(pa-ba*t);}
void main(){vec2 q=vU-0.5;q.x+=(n2(vU*5.0+vS*17.0)-0.5)*0.035;q.y+=(n2(vU*4.0+vec2(3.1,7.7)+vS*11.0)-0.5)*0.035;/* the hand: each one its own, and still */
  vec2 A=vec2(-0.3,-0.1),B=vec2(0.3,-0.1),C=vec2(0.0,0.2);float t1,t2,t3,t4;float d1=sg(q,A,C,t1),d2=sg(q,B,C,t2);
  float w1=0.03+0.045*t1*(0.75+0.5*n2(vec2(t1*4.0,vS*9.0))),w2=0.03+0.045*t2*(0.75+0.5*n2(vec2(t2*4.0,vS*7.0+3.0)));/* the nib: thin where it starts, full at the point */
  float ln=max(1.0-smoothstep(w1,w1+0.014,d1),1.0-smoothstep(w2,w2+0.014,d2));
  vec2 q2=q-vec2(0.028,-0.026);float e=min(sg(q2,A,C,t3),sg(q2,B,C,t4)),ln2=(1.0-smoothstep(0.016,0.03,e))*0.42;/* the second pass */
  float halo=(1.0-smoothstep(0.085,0.13,min(d1,d2)))*0.5;
  vec3 ink=mix(vec3(0.2,0.05,0.17),col,0.5),c=mix(vec3(0.96,0.93,0.87),ink,clamp(ln+ln2,0.0,1.0));float a=max(max(ln,ln2),halo)*vA;
  vec2 mu=lensU(gl_FragCoord.xy/res);if(gl_FragCoord.z>texture2D(tD,mu).r+0.00002)a*=0.35;if(a<0.01)discard;gl_FragColor=vec4(c,a);}`;
const trail = (() => { const g = new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), h = parseInt(WP_COL.slice(1), 16);
  const m = new THREE.ShaderMaterial({ uniforms: { ...OVU, col: { value: new THREE.Vector3((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255) }, uT: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: OV_LENS + TR_VS, fragmentShader: OV_LENS + TR_FS });
  const ia = new THREE.InstancedBufferAttribute(new Float32Array(TN), 1); g.setAttribute('ia', ia);
  const im = new THREE.InstancedMesh(g, m, TN); im.frustumCulled = false; im.visible = false; im.renderOrder = 3; im.name = 'navtrail'; OVL.add(im); return { im, ia, m, o: new THREE.Object3D(), a: 0 }; })();
function trailTick(T) { const d = dog(), R0 = NAV.wp && !S.cine && !(S.homeOn && !S.indoor)/* (the walk home's ribbon is the one trail: walkhome.js) */ ? routeAhead() : null; const want = R0 && R0.length > 1 ? 1 : 0; trail.a += (want - trail.a) * 0.08;
  if (trail.a < 0.02 || !R0) { trail.im.visible = false; return; } trail.im.visible = true; const inn = !!S.indoor, gap = inn ? 0.75 : 2.8, d0 = inn ? 0.8 : 3.2, sc = inn ? 0.5 : 1.4;
  const R = R0.length > 2 ? R0.slice(1) : R0;/* (from her spot on the route, not from her: a step aside doesn't slide them) */
  const cum = [0]; for (let i = 1; i < R.length; i++) cum.push(cum[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1])); const L = cum[cum.length - 1], far = d0 + TN * gap, mT = Math.floor((L - d0) / gap); let j = 0;
  for (let k = 0; k < TN; k++) { const mm = mT - k, s = L - mm * gap; let a = 0; const o = trail.o;
    if (mm >= 1 && s >= d0 - 0.01) { while (j + 1 < cum.length - 1 && cum[j + 1] < s) j++; const f = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]), [ax, az] = R[j], [bx, bz] = R[j + 1], x = ax + (bx - ax) * f, z = az + (bz - az) * f;
      const y = inn ? APT.fy : heightAt(x, z, d.pos.y + 0.6); o.position.set(x, y + (inn ? 0.05 : 0.14), z); o.rotation.set(0, Math.atan2(bx - ax, bz - az), 0); o.scale.setScalar(sc);
      a = clamp(Math.min((s - d0) / (gap * 0.7), (far - s) / gap, 1), 0, 1) * trail.a; } else o.scale.setScalar(0);
    o.updateMatrix(); trail.im.setMatrixAt(k, o.matrix); trail.ia.array[k] = Math.max(0, a); }
  trail.im.instanceMatrix.needsUpdate = true; trail.ia.needsUpdate = true; }

// ---------------------------------------------------------------- the route, for others (the story's ending: window.__miko.route.home())
/* set(x, z, {label}) a waypoint and its route; clear(); home(): the flat's street door; get(); on(fn): fn({x, z, label}) on arriving (window 'miko-arrived') */
export const ROUTE = { set(x, z, o = {}) { return setWaypoint({ x, z, label: o.label, indoor: o.indoor }); }, clear() { clearWaypoint(); },
  home(o = {}) { if (!APT.door) return null; return setWaypoint({ x: APT.door[0], z: APT.door[1], label: o.label ?? 'Home', indoor: false }); },
  get: () => NAV.wp, on(fn) { const h = e => fn(e.detail); addEventListener('miko-arrived', h); return () => removeEventListener('miko-arrived', h); } };
window.__mikoNav = { ROUTE, setObjective, clearObjective, setWaypoint, clearWaypoint, flatXZ, flatSpot, flatSpots, NAV, G, PLAN };
export const walkRoute = (sx, sz, tx, tz) => G.ready ? townRoute(sx, sz, tx, tz) : null, walkGrid = () => { if (!G.ready) { const k = GB.ms; GB.ms = 45; gridStep(2000); GB.ms = k; } return G.ready; };/* (read fast while the screen is black) *//* (2026-12-13, the owner: the walk with Mark and Emily: its way along the streets, js/homewalk.js) */
