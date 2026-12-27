// NIGHTLINE: races through the city. Corner by corner on the street grid ([i, j], world = 80 m each; j = -1 is the expressway).
import { Route, fillet } from './route.js';
import { B, HWY_Z, Net, hillH } from './net.js';
export const CITY_ROUTES = [
  { id: 'neon', name: 'Neon Loop', blurb: 'Four corners round the towers.', closed: true, laps: 3, start: 150, n: [[4, 4], [8, 4], [8, 8], [4, 8]] },
  { id: 'tunnel', name: 'Tunnel Run', blurb: 'Into the expressway tunnel and out again, flat.', closed: true, laps: 2, start: 220, n: [[0, 2], [0, -1], [12, -1], [12, 1], [7, 1], [7, 2]] },
  { id: 'harbour', name: 'Harbour Mile', blurb: 'Container yards and long wet straights.', closed: true, laps: 2, start: 120, n: [[9, 1], [9, 5], [11, 5], [11, 9], [12, 9], [12, 1]] },
  { id: 'heights', name: 'West Heights', blurb: 'Crests you leave the ground on.', closed: true, laps: 2, start: 100, n: [[0, 6], [0, 11], [3, 11], [3, 8], [6, 8], [6, 6]] },
  { id: 'ring', name: 'Ring Road', blurb: 'Once round the whole city. Nearly four kilometres.', closed: true, laps: 1, start: 400, n: [[0, 0], [12, 0], [12, 12], [0, 12]] },
  { id: 'cross', name: 'Both Diagonals', blurb: 'A sprint down one boulevard and back up the other.', closed: false, laps: 1, n: [[1, 0], [1, 1], [6, 6], [11, 1], [12, 1], [12, 6], [9, 6], [9, 9], [12, 12]] },
  { id: 'night', name: 'The Long Way Home', blurb: 'Hills, towers, harbour, expressway. One go.', closed: false, laps: 1, n: [[0, 12], [4, 12], [4, 7], [6, 7], [6, 3], [10, 3], [10, 0], [6, 0], [6, -1], [0, -1]] },
  // the other quarters. `way` is a list of junction names, the road between them is found by itself
  { id: 'lantern', name: 'Lantern Lanes', blurb: 'Lanes one car wide. Brake early, there is no late.', closed: true, laps: 2, start: 60, way: ['ho43', 'ho73', 'ho75', 'ho45', 'ho46', 'ho06', 'ho03'] },
  { id: 'star', name: 'The Star', blurb: 'Every avenue leads to the same roundabout.', closed: true, laps: 2, start: 60, way: ['mid0', 'star0', 'star2', 'mid4', 'rim4', 'rim2', 'rim0'] },
  { id: 'crooked', name: 'Crooked Mile', blurb: 'No two corners alike and you cannot see the next.', closed: true, laps: 2, start: 40, way: ['fog50', 'fog53', 'fog33', 'fog35', 'fog05', 'fog03', 'fog00'] },
  { id: 'highroad', name: 'The High Road', blurb: 'Nine metres up, over the roofs, no lights.', closed: false, laps: 1, way: ['ho01', 'up', 'deck', 'down', 'ji00', 'ji04', 'ji34'] },
  { id: 'snowline', name: 'Snowline', blurb: 'Up the hill on ice, down the other side on hope.', closed: true, laps: 2, start: 60, way: ['gi02', 'gi32', 'gi62', 'gi64', 'gi34', 'gi04'] },
  { id: 'sixlanes', name: 'Six Lanes', blurb: 'Flat out through the diners. The road is wide enough for any mistake.', closed: true, laps: 2, start: 60, way: ['fo22', 'fo20', 'fo00', 'fo03', 'fo23'] },
  { id: 'seven', name: 'Seven Quarters', blurb: 'Nine kilometres. Every quarter and all the country between.', closed: false, laps: 1, way: ['ho43', 'ho83', 'gi02', 'gi32', 'gi30', 'rim4', 'star2', 'star4', 'star6', 'rim12', 'cross', 'fog30', 'fog33', 'fog03', 'fo42', 'fo22', 'fo24', [6, -1], [6, 12], [4, 12], 'ji10', 'ji13'] },
];
const pt = ([i, j]) => [i * B, j < 0 ? HWY_Z : j * B];
/** nodes to a drivable line. Corners are arcs that stay on the tarmac; the road is a touch narrower than the real one so nobody aims at a kerb */
export function cityRoute(nodes, closed, start = 0, reverse = false) {
  let N = nodes.slice(); if (reverse) N.reverse();
  const V = N.map((n, k) => { const [x, z] = pt(n); const a = N[(k - 1 + N.length) % N.length], b = N[(k + 1) % N.length]; const [ax, az] = pt(a), [bx, bz] = pt(b); const c = ((x - ax) * (bx - x) + (z - az) * (bz - z)) / (Math.hypot(x - ax, z - az) * Math.hypot(bx - x, bz - z) || 1); return [x, z, c > 0.95 ? 60 : c > 0.5 ? 34 : c < -0.3 ? 12 : n[1] < 0 ? 16 : 19, n[1] < 0 ? 12 : 13.5]; });
  const f = fillet(V, closed, 13.5), R = new Route(f.pts, { closed, start: reverse ? -start : start, height: hillH, margin: 2.1, ease: 4 });
  // gates: the middle of every corner, plus the finish
  R.gates = []; N.forEach((n, k) => { if (!closed && k === 0) return; const [x, z] = pt(n), p = R.find(x, z); R.gates.push({ x: R.x[p.i], z: R.z[p.i], s: R.s[p.i], r: 21, i: p.i }); });
  R.gates.sort((a, b) => a.s - b.s); if (closed) { R.gates = R.gates.filter((g) => g.s > 60 && g.s < R.L - 40); R.gates.push({ x: R.x[0], z: R.z[0], s: R.L, r: 21, i: 0 }); } else { const e = R.n - 1; R.gates[R.gates.length - 1] = { x: R.x[e], z: R.z[e], s: R.L, r: 21, i: e }; }
  return R;
}
/** the same for roads that are not on the grid: each stretch keeps its own width and height */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function wayRoute(G, q, reverse = false) {
  const way = q.way.flatMap((w) => (w === 'deck' ? G.high.slice(1, -1).map((n) => n.id) : Array.isArray(w) ? G.id(...w) : G.names[w].id)), ids = [way[0]];
  for (let k = 1; k < way.length + (q.closed ? 1 : 0); k++) for (const id of G.path(way[k - 1], way[k % way.length]).slice(1)) { if (ids.length > 1 && ids[ids.length - 2] === id) ids.pop(); else ids.push(id); }
  if (q.closed) ids.pop(); if (reverse) ids.reverse(); const n = ids.length, P = ids.map((i) => G.nodes[i]), E = ids.map((a, k) => (k < n - 1 || q.closed ? G.edge(a, ids[(k + 1) % n]) : null)), hw = (k) => { const a = E[(k - 1 + n) % n], b = E[k]; return Math.min(a ? a.hw : 99, b ? b.hw : 99); };
  const turn = P.map((p, k) => { if (!q.closed && (k === 0 || k === n - 1)) return 0; const a = P[(k - 1 + n) % n], b = P[(k + 1) % n]; return wrap(Math.atan2(b.x - p.x, b.z - p.z) - Math.atan2(p.x - a.x, p.z - a.z)); });
  const V = P.map((p, k) => { const h = hw(k), t = Math.abs(turn[k]); return [p.x, p.z, t < 0.45 ? 120 : t < 1.1 ? 26 + h : 10 + h * 0.95, h * 2 - (E[k] && E[k].deck ? 6 : 2.4)]; });
  const R = new Route(fillet(V, q.closed, 13.5).pts, { closed: q.closed, start: reverse ? -(q.start || 0) : q.start || 0, height: hillH, margin: 2, ease: 4 });
  // the parts on stilts
  E.forEach((e, k) => { if (!e || !e.deck) return; const a = P[k], b = P[(k + 1) % n], L = e.d, tx = (b.x - a.x) / L, tz = (b.z - a.z) / L; for (let i = 0; i < R.n; i++) { const s = (R.x[i] - a.x) * tx + (R.z[i] - a.z) * tz, d = Math.abs(-(R.x[i] - a.x) * tz + (R.z[i] - a.z) * tx); if (s > -3 && s < L + 3 && d < 7 && R.tx[i] * tx + R.tz[i] * tz > 0.6) R.y[i] = a.y + (b.y - a.y) * Math.max(0, Math.min(1, s / L)); } });
  // gates: real corners, and never more than 260 m without one
  const g = []; let hint = -1, last = -1e9; P.forEach((p, k) => { if (!q.closed && k === 0) return; const f = R.find(p.x, p.z, -1), far = f.s - last; if (Math.abs(turn[k]) > 0.5 ? far > 40 || far < 0 : far > 260) { last = f.s; g.push({ x: R.x[f.i], z: R.z[f.i], s: R.s[f.i], r: 24, i: f.i, y: R.y[f.i] }); } });
  g.sort((a, b) => a.s - b.s); const end = q.closed ? 0 : R.n - 1; R.gates = g.filter((o) => o.s > 60 && o.s < R.L - 45); R.gates.push({ x: R.x[end], z: R.z[end], s: R.L, r: 24, i: end, y: R.y[end] }); return R;
}
/** a crew's old checkpoint list becomes a route: the shortest way through its nodes */
export function crewRoute(graph, race) {
  const D = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0], NE: [1, 1] }[race.start.dir], st = race.start.node, closed = race.type === 'circuit' || race.id === 'ring', nodes = []; let at = graph.id(...st);
  const back = graph.id(st[0] - D[0], st[1] - D[1]), push = (id) => { const n = graph.nodes[id]; nodes.push([n.i, n.j]); }; if (!closed && back >= 0) push(back); push(at); let prev = back;
  for (const c of race.cps) { const goal = graph.id(...c), f = graph.distField(goal); let g = 0; while (at !== goal && g++ < 40) { let b = -1, bv = 1e9; const A = graph.nodes[at], P = graph.nodes[prev]; for (const e of graph.adj[at]) { const q = graph.nodes[e.to], bend = P ? 1 - ((A.x - P.x) * (q.x - A.x) + (A.z - P.z) * (q.z - A.z)) / (Math.hypot(A.x - P.x, A.z - P.z) * e.d || 1) : 0; const v = e.d + f[e.to] + bend * 14 + (e.to === prev ? 500 : 0); if (v < bv) { bv = v; b = e.to; } } prev = at; at = b; push(at); } }
  if (closed && nodes.length > 1 && nodes[0].join() === nodes[nodes.length - 1].join()) nodes.pop();
  // drop nodes that lie on a straight
  const keep = nodes.filter((n, k) => { if (!closed && (k === 0 || k === nodes.length - 1)) return true; const a = pt(nodes[(k - 1 + nodes.length) % nodes.length]), b = pt(nodes[(k + 1) % nodes.length]), p = pt(n); return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1; });
  const R = cityRoute(keep, closed, 0); return R;
}
