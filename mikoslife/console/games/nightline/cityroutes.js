// NIGHTLINE: races through the city. Corner by corner on the street grid ([i, j], world = 80 m each; j = -1 is the expressway).
import { Route, fillet } from './route.js';
import { B, HWY_Z, hillH } from './city.js';
export const CITY_ROUTES = [
  { id: 'neon', name: 'Neon Loop', blurb: 'Four corners round the towers.', closed: true, laps: 3, start: 150, n: [[4, 4], [8, 4], [8, 8], [4, 8]] },
  { id: 'tunnel', name: 'Tunnel Run', blurb: 'Into the expressway tunnel and out again, flat.', closed: true, laps: 2, start: 220, n: [[0, 2], [0, -1], [12, -1], [12, 1], [7, 1], [7, 2]] },
  { id: 'harbour', name: 'Harbour Mile', blurb: 'Container yards and long wet straights.', closed: true, laps: 2, start: 120, n: [[9, 1], [9, 5], [11, 5], [11, 9], [12, 9], [12, 1]] },
  { id: 'heights', name: 'West Heights', blurb: 'Crests you leave the ground on.', closed: true, laps: 2, start: 100, n: [[0, 6], [0, 11], [3, 11], [3, 8], [6, 8], [6, 6]] },
  { id: 'ring', name: 'Ring Road', blurb: 'Once round the whole city. Nearly four kilometres.', closed: true, laps: 1, start: 400, n: [[0, 0], [12, 0], [12, 12], [0, 12]] },
  { id: 'cross', name: 'Both Diagonals', blurb: 'A sprint down one boulevard and back up the other.', closed: false, laps: 1, n: [[1, 0], [1, 1], [6, 6], [11, 1], [12, 1], [12, 6], [9, 6], [9, 9], [12, 12]] },
  { id: 'night', name: 'The Long Way Home', blurb: 'Hills, towers, harbour, expressway. One go.', closed: false, laps: 1, n: [[0, 12], [4, 12], [4, 7], [6, 7], [6, 3], [10, 3], [10, 0], [6, 0], [6, -1], [0, -1]] },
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
