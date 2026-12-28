// NIGHTLINE: street races have no grid. Everybody waits somewhere near the first checkpoint: a side street, an alley, a yard, a quay. Each has its own way there, all the same length.
// The same seed gives the same places. Nothing is drawn here.
import { Route, fillet } from './route.js';
import { hillH, shore, mulberry } from './net.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2;

/** the junction where a race comes together: the last one before the line on a loop, the first one on a run */
export function meetOf(G, R) {
  let best = null, cost = 1e9; const span = R.closed ? 460 : 260;
  for (const nd of G.nodes) {
    if (nd.high || G.adj[nd.id].length < 3 || G.adj[nd.id].some((e) => e.e.deck)) continue; const near = R.closed ? [R.L - span, R.L] : [0, span];
    for (let s = near[0]; s <= near[1]; s += 6) { const p = R.at(s); if (Math.abs(p.x - nd.x) > 12 || Math.abs(p.z - nd.z) > 12) continue; const f = R.find(nd.x, nd.z, p.i, {}, 6); if (f.far > 9) break; const rel = R.closed ? f.s - R.L : f.s; if (R.closed && f.s < R.L / 2) break;
      // somewhere you can only reach from one side is no place to meet
      const q = R.at(f.s + 16), h = Math.atan2(q.x - nd.x, q.z - nd.z); let arms = 0; for (const e of G.adj[nd.id]) { const o = G.nodes[e.to]; if (e.d > 30 && Math.abs(wrap(h - Math.atan2(nd.x - o.x, nd.z - o.z))) < 1.9) arms++; }
      const c = Math.abs(rel) + (arms < 2 ? 1000 : 0); if (c < cost) { cost = c; best = { x: nd.x, z: nd.z, id: nd.id, i: f.i, s: f.s, rel }; } break; }
  }
  if (!best) return null; const a = R.at(best.s + 16); let out = -1, v = -2; for (const e of G.adj[best.id]) { const q = G.nodes[e.to], c = ((q.x - best.x) * (a.x - best.x) + (q.z - best.z) * (a.z - best.z)) / (e.d * Math.hypot(a.x - best.x, a.z - best.z) || 1); if (c > v) { v = c; out = e.to; } }
  // roads you would have to turn back from are no way in: the drive goes round the block instead
  const o = G.nodes[out], h = Math.atan2(o.x - best.x, o.z - best.z); best.bar = new Set([out]); for (const e of G.adj[best.id]) { const q = G.nodes[e.to]; if (Math.abs(wrap(h - Math.atan2(best.x - q.x, best.z - q.z))) > 1.92) best.bar.add(e.to); }
  best.out = out; best.field = field(G, best.id, best.bar); return best;
}
/** metres to the junction from every other one, never arriving against the race */
function field(G, to, bar) {
  const n = G.nodes.length, d = new Float32Array(n).fill(1e9), done = new Uint8Array(n), Q = [to]; d[to] = 0;
  while (Q.length) { let k = 0; for (let i = 1; i < Q.length; i++) if (d[Q[i]] < d[Q[k]]) k = i; const u = Q[k]; Q[k] = Q[Q.length - 1]; Q.pop(); if (done[u]) continue; done[u] = 1; if (d[u] > 900) continue; for (const e of G.adj[u]) { if (e.e.deck || (u === to && bar.has(e.to))) continue; const v = d[u] + e.d; if (v < d[e.to]) { d[e.to] = v; Q.push(e.to); } } }
  return d;
}
/** junction to junction, down the field */
function walk(G, F, a, to, bar) { const o = [a]; let g = 0; while (a !== to && g++ < 90) { let b = -1, v = 1e8; for (const e of G.adj[a]) if (!e.e.deck && !(e.to === to && bar.has(a)) && F[e.to] < F[a] && e.d + F[e.to] < v) { v = e.d + F[e.to]; b = e.to; } if (b < 0) return null; o.push(b); a = b; } return o; }

/** the way from a place to the checkpoint and on into the race: a proper line the drivers can follow */
function way(city, G, R, M, c) {
  const ids = walk(G, M.field, c.to, M.id, M.bar); if (!ids) return null; const N = ids.map((i) => G.nodes[i]), P = [[c.x, c.z, 0, c.off ? 5.4 : c.hw * 1.5]]; if (c.off) P.push([c.px, c.pz, 7, c.hw * 1.5]);
  let last = c.from; N.forEach((n, k) => { const e = G.edge(last, ids[k]) || c.e; last = ids[k]; P.push([n.x, n.z, 0, e.hw * 2 - 2.4]); }); for (const s of [22, 46, 72, 100]) { const p = R.at(M.s + s); P.push([p.x, p.z, 0, p.w]); }
  const Q = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 3.5); for (let i = 1; i < Q.length - 1; i++) { const [ax, az] = Q[i - 1], [bx, bz] = Q[i], [dx, dz] = Q[i + 1], t = Math.abs(wrap(Math.atan2(dx - bx, dz - bz) - Math.atan2(bx - ax, bz - az))); if (t > (Q[i][2] ? 2.2 : 1.95)) return null; if (!Q[i][2]) { const h = Q[i][3] / 2 + 1.2; Q[i][2] = t < 0.45 ? 90 : t < 1.1 ? 24 + h : 10 + h * 0.9; } }
  const A = new Route(fillet(Q, false, 12).pts, { closed: false, height: hillH, margin: 2, ease: 3, line: false }), f = A.find(M.x, M.z, -1, {}); let turns = 0; for (let i = 1; i < f.i; i++) turns += Math.abs(wrap(Math.atan2(A.tx[i], A.tz[i]) - Math.atan2(A.tx[i - 1], A.tz[i - 1])));
  // a post or the corner of a house on the way out and the car would never get here
  for (let s = 0; s < f.s; s += 1.8) { const p = A.at(s); if (city.collideCircle(p.x, p.z, p.y + 0.4, 1.45, hits)) return null; } return { R: A, len: f.s, turns };
}

const hits = [];
/** nothing in the way, dry, and level with the road */
function free(city, x, z, y, r = 1.75) { const g = city.groundAt(x, z, y + 0.5); return shore(x, z) > 5 && Math.abs(g - y) < 0.55 && !city.collideCircle(x, z, g + 0.3, r, hits); }

/** n places, all the same drive from the checkpoint to within a few metres. null if there is no such thing here */
export function scatter(city, R, n, seed) {
  const G = city.graph, M = meetOf(G, R); if (!M) return null; const F = (id, o) => (id === M.id && M.bar.has(o) ? 1e9 : M.field[id]); const r = mulberry(seed | 0);
  for (let a = 0; a < 44; a++) { const lv = a < 3 ? 0 : a < 9 ? 1 : 2;
    const D = 230 + r() * 150 + (lv > 1 ? (r() - 0.35) * 220 : 0), C = [], put = (c) => { c.w = r() * (c.kind === 'road' ? 1 : c.kind === 'alley' ? 2.6 : 1.9); C.push(c); };
    for (const e of G.E) {
      if (e.deck || (M.field[e.a] > 700 && M.field[e.b] > 700)) continue; const A = G.nodes[e.a], B = G.nodes[e.b], ux = (B.x - A.x) / e.d, uz = (B.z - A.z) / e.d, room = (id) => (G.adj[id].length > 2 ? Math.max(...G.adj[id].map((q) => q.e.hw)) + 6 : 3), ra = room(e.a), rb = room(e.b);
      for (let t = ra + r() * 5; t < e.d - rb; t += lv > 1 ? 4.5 : 9) {
        const da = F(e.a, e.b) + t, db = F(e.b, e.a) + e.d - t, ka = da < db, d = ka ? da : db; if (d > D * 1.12 || d < D * 0.8 || ((e.a === M.id && e.b === M.out) || (e.b === M.id && e.a === M.out))) continue; const k = ka ? -1 : 1, x = A.x + ux * t, z = A.z + uz * t, y = hillH(x, z), to = ka ? e.a : e.b, from = ka ? e.b : e.a, s = r() < 0.5 ? -1 : 1;
        { const o = e.hw * (0.3 + r() * 0.2) * s; put({ kind: 'road', x: x - uz * o, z: z + ux * o, y, yaw: Math.atan2(ux * k, uz * k) + (r() - 0.5) * 0.3, to, from, e, hw: e.hw }); }
        // beside the road, nose towards it: yards, squares, quays, gaps between houses
        { const o = (e.hw + 4 + r() * 11) * s, X = x - uz * o, Z = z + ux * o; { const px = x + ux * k * 7, pz = z + uz * k * 7; put({ kind: 'yard', off: true, x: X, z: Z, y, px, pz, yaw: Math.atan2(px - X, pz - Z), to, from, e, hw: e.hw, ok: () => { if (city.gm.road(X, Z) < 1.5) return false; for (let q = 0; q <= Math.abs(o); q += 1.6) if (!free(city, x - uz * q * s, z + ux * q * s, y)) return false; return free(city, X, Z, y, 2.6); } }); } }
      }
    }
    for (const c of city.cuts) { if (c.pts) continue; const mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2, l = c.alongX ? c.x1 - c.x0 : c.z1 - c.z0; if (Math.hypot(mx - M.x, mz - M.z) > 420) continue; for (const k of [-1, 1]) { const q = l / 2 + 9, px = mx + (c.alongX ? q * k : 0), pz = mz + (c.alongX ? 0 : q * k), h = G.nearestOnRoad(px, pz, 0); if (h.far > 5) continue; const e = h.e, t = h.t * e.d, da = F(e.a, e.b) + t, db = F(e.b, e.a) + e.d - t, ka = da < db, b = l / 2 - 5 - r() * (l - 12); if (Math.min(da, db) + q - b > D * 1.12 || (e.a === M.id && e.b === M.out) || (e.b === M.id && e.a === M.out)) continue; const x = mx + (c.alongX ? b * k : 0), z = mz + (c.alongX ? 0 : b * k); if (free(city, x, z, hillH(x, z))) put({ kind: 'alley', off: true, x, z, y: hillH(x, z), px, pz, yaw: Math.atan2(px - x, pz - z), to: ka ? e.a : e.b, from: ka ? e.b : e.a, e, hw: e.hw }); } }
    C.sort((p, q) => q.w - p.w); const S = [], ref = { v: D }, gap = [17, 12, 7.5][lv], most = Math.max(2, Math.ceil(n / [4, 2.4, 1][lv])), arms = {}, roads = new Map();
    for (const c of C) {
      if (S.length >= n) break; if (S.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < gap) || (roads.get(c.e) || 0) >= [1, 2, 5][lv]) continue; const rough = M.field[c.to] + Math.hypot(G.nodes[c.to].x - (c.px ?? c.x), G.nodes[c.to].z - (c.pz ?? c.z)) + (c.off ? Math.hypot(c.px - c.x, c.pz - c.z) : 0); if (rough < ref.v * 0.96 || rough > ref.v * 1.13 || !free(city, c.x, c.z, c.y) || (c.ok && !c.ok())) continue; const w = way(city, G, R, M, c); if (!w || Math.abs(w.len - ref.v) > ref.v * 0.022 || w.turns > 8) continue; const p = w.R.at(w.len - 22), arm = Math.round(Math.atan2(p.x - M.x, p.z - M.z) / TAU * 8 + 8) % 8; if ((arms[arm] || 0) >= most) continue;
      arms[arm] = (arms[arm] || 0) + 1; roads.set(c.e, (roads.get(c.e) || 0) + 1); S.push({ x: c.x, z: c.z, y: c.y, yaw: c.yaw, kind: c.kind, R: w.R, len: w.len, turns: w.turns });
    }
    if (S.length < n) continue; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [S[i], S[j]] = [S[j], S[i]]; } S.forEach((q) => q.R._line()); return { ...M, spots: S, dist: D, tries: a + 1 };
  }
  return null;
}

/** from anywhere to the checkpoint: the points on the way and how far it still is */
export function guide(G, M, p) {
  const q = G.nearestOnRoad(p.x, p.z, p.y), at = (id) => Math.hypot(G.nodes[id].x - q.x, G.nodes[id].z - q.z) + M.field[id], a = at(q.a) < at(q.b) ? q.a : q.b, ids = walk(G, M.field, a, M.id, M.bar) || [M.id], P = [[p.x, p.z], [q.x, q.z], ...ids.map((i) => [G.nodes[i].x, G.nodes[i].z])]; const e = G.nodes[M.out], l = Math.hypot(e.x - M.x, e.z - M.z); P.push([M.x + (e.x - M.x) / l * 24, M.z + (e.z - M.z) / l * 24]);
  let len = -24; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return { P, len: Math.max(0, len) };
}
/** the next real bend on that way */
export function bend(P, yaw) { let d = 0, h = null; for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dz); if (l < 4) continue; const b = Math.atan2(dx, dz); const t = h === null ? 0 : wrap(b - h); if (Math.abs(t) > 0.5) return { right: t < 0, d, sharp: Math.abs(t) > 1 }; h = b; d += l; if (d > 190) break; } return null; }
