// NIGHTLINE: the plan of Port Halcyon. Seven quarters, five kinds of country between them, and every road that joins them.
// Only numbers here, no pictures. The old street grid (0..12 by -1..12, 80 m apart) sits inside it exactly where it always was.
export const B = 80, N = 12, RW = 9, HW = 12, HWY_Z = -B, DOCK_X = N * B + 40, TUN0 = 104, TUN1 = 440;
/** the drawn plan: everything outside is open country with no road */
export const MAP = { x: -1420, z: -1420, w: 2520, h: 3480 };
/** there are two cities. The Old Port brings its own hills, water and quarters and puts them here while you are in it */
let PL = null; const HOME = { ...MAP };
export function usePlan(p) { PL = p || null; Object.assign(MAP, p ? p.map : HOME); }
export const plan = () => PL;
export function mulberry(a) {
  return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- quarters and country ----------
export const Z = { iron: 1, hoshi: 2, belle: 3, fog: 4, jin: 5, givre: 6, fork: 7, desert: 8, forest: 9, coast: 10, snow: 11, moor: 12, park: 13, yard: 14, heights: 15, dock: 16 };
export const ZNAME = []; for (const k in Z) ZNAME[Z[k]] = k;
export const QUARTERS = {
  iron:  { name: 'Ironside', x: 480, z: 440, r: 480, box: [-14, -95, 1000, 975], col: '#ffb43a', note: 'Long blocks, green waves, trains overhead' },
  hoshi: { name: 'Hoshimachi', x: 70, z: 1600, r: 350, box: [-300, 1262, 402, 1960], col: '#ff5a8a', note: 'Lanes one car wide, corners every breath' },
  belle: { name: 'Belrive', x: -640, z: 480, r: 350, box: [-1010, 120, -280, 850], col: '#f2d9a0', note: 'Wide avenues that all meet in one star' },
  fog:   { name: 'Fogmarket', x: -640, z: -920, r: 350, box: [-1010, -1290, -290, -570], col: '#9fc0b4', note: 'Crooked, foggy, traffic on the left' },
  jin:   { name: 'Jinwan', x: 700, z: 1600, r: 350, box: [402, 1262, 1000, 1960], col: '#6aa8ff', note: 'A road in the sky and no reason to lift' },
  givre: { name: 'Mont-Givre', x: -960, z: 1580, r: 350, box: [-1360, 1236, -590, 1980], col: '#d8ecff', note: 'Snow, ice, stairs and orange cones' },
  fork:  { name: 'Dry Fork', x: 560, z: -930, r: 420, box: [120, -1330, 1000, -600], col: '#ff8a3a', note: 'Six lanes, flat out, big jumps' },
};
export const LAND = { desert: 'Rust Flats', forest: 'Mossback Wood', coast: 'Gull Coast', snow: 'White Pass', moor: 'Low Moor' };
/** the river comes down between Belrive and Ironside; the sea is east of everything */
export const riverX = (z) => -158 + 20 * Math.sin(z * 0.006) + 8 * Math.sin(z * 0.017);
export const RIVER_W = 40, RIVER_TOP = 1130, SEA_X = 1000;
/** metres to the water's edge, negative in the water */
export function shore(x, z) { if (PL) return PL.shore(x, z); const r = Math.hypot(x - riverX(Math.min(z, RIVER_TOP)), Math.max(0, z - RIVER_TOP)) - RIVER_W * (1 + 0.5 * smooth(RIVER_TOP - 130, RIVER_TOP, z)); return Math.min(r, SEA_X - x); }
const inBox = (b, x, z) => x > b[0] && x < b[2] && z > b[1] && z < b[3];
export function zoneAt(x, z) {
  if (PL) return PL.zoneAt(x, z);
  for (const k in QUARTERS) if (inBox(QUARTERS[k].box, x, z)) return Z[k];
  if (x < -560 && z > 1180) return Z.snow; if (x < -230 && z > 1262) return Z.snow;
  if (z > 960) return x > 420 ? Z.coast : Z.forest;
  if (z < -90) { if (x > -30) return Z.desert; if (z < -590) return Z.moor; return Z.moor; }
  if (x < -215) return z > 850 ? Z.forest : z < 130 ? Z.moor : Z.belle; return z > 800 ? Z.forest : Z.moor;
}
const PARKS = new Set(['2,3', '8,9', '1,1', '6,10']);
/** the old centre, block by block */
export function districtOf(i, j) {
  if (PARKS.has(i + ',' + j)) return 'park'; if (i >= 9) return 'harbor'; if (i <= 4 && j >= 7 && j <= 10) return 'hills';
  const dc = Math.max(Math.abs(i + 0.5 - 6), Math.abs(j + 0.5 - 6)); return dc <= 1.5 ? 'downtown' : dc <= 2.5 ? 'uptown' : 'mid';
}
const BLOCKZ = { park: Z.park, harbor: Z.yard, hills: Z.heights };
/** the same, down to single blocks: what the ground is made of */
export function groundZone(x, z) { if (PL) return PL.groundZone(x, z); const k = zoneAt(x, z); if (k !== Z.iron) return k; if (x > N * B + RW) return Z.dock; if (x < 0 || z < 0 || x > N * B || z > N * B) return Z.iron; return BLOCKZ[districtOf(Math.floor(x / B), Math.floor(z / B))] || Z.iron; }
/** snow (+) and blown sand (-) on the ground, 0 to 1, soft at the borders */
export function coverAt(x, z) {
  if (PL) return 0;
  const s = smooth(1150, 1300, z) * smooth(-215, -420, x), q = smooth(1300, 1240, z) * smooth(960, 975, z) * smooth(955, 985, x), d = smooth(-95, -190, z) * smooth(-60, 60, x);
  return s - Math.max(d * (0.75 + 0.25 * Math.sin(x * 0.02) * Math.sin(z * 0.017)), q);
}

// ---------- hills ----------
// between two cross streets: level as wide as the street, a hollow, a steady climb, a round crest
const FLAT = 9.8, HOLLOW = 9, CREST = 21, SLOPE = 0.42, HILL = (d) => { const t = d - FLAT; if (t <= 0) return 0; if (t < HOLLOW) return SLOPE * t * t / (2 * HOLLOW); const c = Math.max(0, B / 2 - d), top = SLOPE * HOLLOW / 2 + SLOPE * (B / 2 - FLAT - HOLLOW - CREST) + SLOPE * CREST / 2; return c < CREST ? top - SLOPE * c * c / (2 * CREST) : SLOPE * (t - HOLLOW / 2); };
const oldHill = (x, z) => {
  if (z <= 7 * B || z >= 11 * B || x > 5 * B - RW - 4 || x < -84) return 0;
  const f = ((z - 7 * B) / B) % 1; let w = 1; const xa = 4 * B + RW + 4, xb = 5 * B - RW - 4; if (x > xa) w = 1 - smooth(xa, xb, x); if (x < -14) w = smooth(-84, -14, x); return HILL(Math.min(f, 1 - f) * B) * w;
};
/** mounds: x, z, height, reach. The land is flat past the reach, so the wet mirror of the flat ground is never cut by accident */
export const MOUNDS = [
  [-1080, 1690, 30, 230], [-880, 1420, 9, 120],                                                    // the hill Mont-Givre climbs
  [-720, 985, 13, 110], [-820, 1130, 15, 105], [-640, 1105, 9, 80], [-330, 1010, 12, 120],         // the wood
  [500, -205, 7, 85], [430, -345, 9, 90], [545, -470, 8, 85], [760, -330, 17, 130], [250, -430, 14, 120], // desert crests
  [-430, 1605, 14, 125], [240, 1110, 13, 110], [690, 1110, 11, 95],                                // the pass, and the hills behind the coast
  [-600, -110, 7, 105], [-560, -350, 9, 120], [-330, -300, 6, 90],                                 // the moor
];
export function hillH(x, z) {
  if (PL) return PL.hillH(x, z);
  let h = oldHill(x, z);
  for (let i = 0; i < MOUNDS.length; i++) { const m = MOUNDS[i], dx = x - m[0], dz = z - m[1], d = (dx * dx + dz * dz) / (m[3] * m[3]); if (d < 1) { const k = 1 - d; h += m[2] * k * k * k; } }
  return h;
}

// ---------- roads ----------
/** how each quarter's roads are painted */
export const STYLE = { city: 0, tokyo: 1, paris: 2, london: 3, bay: 4, snow: 5, desert: 6, wood: 7, coast: 8, highway: 9, strip: 10, moor: 11, sett: 12, plain: 13 };
export class Net {
  constructor() { this.nodes = []; this.adj = []; this.edges = []; this.E = []; this.decks = []; this.rounds = []; this.names = {}; this._old(); this._new(); this._chains(); }
  add(x, z, o = {}) { const n = { i: 900, j: 900 + this.nodes.length, x, z, y: 0, id: this.nodes.length, ...o }; this.nodes.push(n); this.adj.push([]); if (o.name) this.names[o.name] = n; return n; }
  link(a, b, o = {}) {
    if (a === b || this.adj[a.id].some((e) => e.to === b.id)) return null; const d = Math.hypot(a.x - b.x, a.z - b.z), e = { a: a.id, b: b.id, d, hw: 8, st: 0, lamp: 1, q: 0, ...o }; e.k = this.E.length; this.E.push(e); this.edges.push([a.id, b.id]);
    this.adj[a.id].push({ to: b.id, d, e }); this.adj[b.id].push({ to: a.id, d, e }); return e;
  }
  edge(a, b) { for (const q of this.adj[a]) if (q.to === b) return q.e; return null; }
  cut(a, b) { const e = this.edge(a.id, b.id); if (!e) return; this.adj[a.id] = this.adj[a.id].filter((q) => q.e !== e); this.adj[b.id] = this.adj[b.id].filter((q) => q.e !== e); const k = this.E.indexOf(e); this.E.splice(k, 1); this.edges.splice(k, 1); }
  /** a road that bends: through the points, a node every 30 m or so */
  road(a, pts, b, o) {
    const P = [[a.x, a.z], ...pts, [b.x, b.z]], at = (i) => P[clamp(i, 0, P.length - 1)], out = [], gap = o.gap || 18; let prev = a, run = 0, lx = a.x, lz = a.z;
    for (let i = 0; i < P.length - 1; i++) { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2); for (let k = 1; k <= 24; k++) { const t = k / 24, t2 = t * t, t3 = t2 * t, f = (q) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t3); const x = f(0), z = f(1); run += Math.hypot(x - lx, z - lz); lx = x; lz = z; const left = Math.hypot(b.x - x, b.z - z); if (run >= gap && left > gap * 0.7) { const n = this.add(x, z, { bend: true }); this.link(prev, n, o); prev = n; run = 0; out.push(n); } } }
    this.link(prev, b, o); return out;
  }
  id(i, j) { if (i < 0 || i > N || j < -1 || j > N) return -1; return (j + 1) * (N + 1) + i; }
  node(i, j) { return this.nodes[this.id(i, j)]; }
  _old() {
    for (let j = -1; j <= N; j++) for (let i = 0; i <= N; i++) this.add(i * B, j === -1 ? HWY_Z : j * B, { i, j, old: true });
    const L = (a, b, o) => { if (a >= 0 && b >= 0) this.link(this.nodes[a], this.nodes[b], { hw: RW, st: STYLE.city, q: Z.iron, old: true, ...o }); };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { if (i < N) L(this.id(i, j), this.id(i + 1, j)); if (j < N) L(this.id(i, j), this.id(i, j + 1)); }
    for (let k = 0; k < N; k++) { L(this.id(k, k), this.id(k + 1, k + 1), { diag: true }); L(this.id(k, N - k), this.id(k + 1, N - k - 1), { diag: true }); }
    for (let i = 0; i < N; i++) L(this.id(i, -1), this.id(i + 1, -1), { hw: HW, st: STYLE.highway, hwy: true, lamp: 0 });
    for (const i of [0, 6, 12]) L(this.id(i, -1), this.id(i, 0));
    for (const n of this.nodes) n.light = n.i > 0 && n.j > 0 && n.i < N && n.j < N && n.i !== n.j && n.i + n.j !== N && !(n.i <= 4 && n.j >= 7), n.ph = ((n.i * 7 + n.j * 5) % 4) * 2.5;
  }
  _new() {
    const r = mulberry(2026), T = Math.PI * 2, nd = (i, j) => this.node(i, j);
    // ---- Belrive: a star. Eight avenues, a round place in the middle, three rings ----
    { const cx = -640, cz = 480, q = Z.belle, av = { hw: 9.5, st: STYLE.paris, q, trees: 1 }, st = { hw: 6.6, st: STYLE.paris, q }, R1 = [], R2 = [], R3 = [], arc = (a, b, rad, n, o) => { const a0 = Math.atan2(a.z - cz, a.x - cx); let d = Math.atan2(b.z - cz, b.x - cx) - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); let p = a; for (let k = 1; k < n; k++) { const w = a0 + d * k / n, m = this.add(cx + Math.cos(w) * rad, cz + Math.sin(w) * rad, { bend: true }); this.link(p, m, o); p = m; } this.link(p, b, o); };
      for (let k = 0; k < 8; k++) { const a = k * T / 8; R1.push(this.add(cx + Math.cos(a) * 37, cz + Math.sin(a) * 37, { name: 'star' + k, ring: true })); }
      for (let k = 0; k < 16; k++) { const a = k * T / 16; R2.push(this.add(cx + Math.cos(a) * 172, cz + Math.sin(a) * 172, { name: 'mid' + k, light: k % 2 === 0, ph: (k % 4) * 2.5 })); }
      for (let k = 0; k < 16; k++) { const a = k * T / 16; R3.push(this.add(cx + Math.cos(a) * 322, cz + Math.sin(a) * 322, { name: 'rim' + k, light: k % 2 === 0, ph: (k % 4) * 2.5 })); }
      for (let k = 0; k < 8; k++) { arc(R1[k], R1[(k + 1) % 8], 37, 2, { ...av, hw: 9, trees: 0, lamp: 0, round: 1 }); this.link(R1[k], R2[k * 2], av); this.link(R2[k * 2], R3[k * 2], av); }
      for (let k = 0; k < 16; k++) { this.link(R2[k], R2[(k + 1) % 16], st); arc(R3[k], R3[(k + 1) % 16], 322, 4, { ...av, hw: 9 }); if (k % 2) this.link(R2[k], R3[k], st); }
      this.rounds.push({ x: cx, z: cz, r: 27, k: 'star' });
      const br = { hw: 8, st: STYLE.paris, q, rail: 1, bridge: 1 }; this.road(R3[0], [[-250, 480]], nd(0, 6), br); this.road(R3[2], [[-340, 716], [-240, 720]], nd(0, 9), br); this.road(R3[14], [[-340, 244], [-240, 240]], nd(0, 3), br); }
    // ---- Fogmarket: a lattice somebody sat on ----
    { const q = Z.fog, g = [], n = 6, s = 118, x0 = -640 - s * 2.5, z0 = -920 - s * 2.5, main = { hw: 8, st: STYLE.london, q }, lane = { hw: 6.2, st: STYLE.london, q };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = i === 0 || j === 0 || i === n - 1 || j === n - 1; g.push(this.add(x0 + i * s + (r() - 0.5) * (e ? 34 : 56), z0 + j * s + (r() - 0.5) * (e ? 34 : 56), { name: `fog${i}${j}`, light: false })); }
      const at = (i, j) => g[j * n + i], gone = new Set(['1,1h', '3,1v', '2,3h', '4,2v', '0,3h', '3,4h', '1,3v', '2,0v', '4,4h', '3,2h']);
      const bend = (a, b, o) => { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), k = (r() - 0.5) * 24, m = this.add((a.x + b.x) / 2 - dz / l * k, (a.z + b.z) / 2 + dx / l * k, { bend: true }); this.link(a, m, o); this.link(m, b, o); };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (i < n - 1 && !gone.has(`${i},${j}h`)) bend(at(i, j), at(i + 1, j), j === 2 || j === 0 || j === 5 ? main : lane); if (j < n - 1 && !gone.has(`${i},${j}v`)) bend(at(i, j), at(i, j + 1), i === 2 || i === 0 || i === 5 ? main : lane); }
      for (const [i, j] of [[2, 2], [4, 3], [1, 4]]) { const c = at(i, j); c.disc = 15; this.rounds.push({ x: c.x, z: c.z, r: 5.4, k: 'fog' }); } this.fogAt = at; }
    // ---- Hoshimachi: narrow lanes, two wider streets, one great crossing ----
    { const q = Z.hoshi, xs = [-220, -150, -80, -10, 60, 130, 200, 270, 340], zs = [1336, 1424, 1512, 1600, 1688, 1776, 1864], M = { hw: 8.6, st: STYLE.tokyo, q, main: 1 }, S = { hw: 5.3, st: STYLE.tokyo, q, lamp: 0 }, g = zs.map((z, j) => xs.map((x, i) => { const m = i === 4 || j === 3, e = m || i === 0 || i === 8; return this.add(x + (e ? 0 : (r() - 0.5) * 11), z + (m || i === 4 ? 0 : (r() - 0.5) * 11), { name: `ho${i}${j}`, light: i === 4 || j === 3, ph: ((i * 3 + j) % 4) * 2.5 }); }));
      const no = new Set(['1,1h', '3,0v', '5,1v', '6,2h', '2,4v', '5,4h', '7,4v', '1,5h', '6,5v', '3,5h', '0,4h', '7,1h', '1,2v', '2,2v']);
      for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { if (i < 8 && !no.has(`${i},${j}h`)) this.link(g[j][i], g[j][i + 1], j === 3 ? M : S); if (j < 6 && !no.has(`${i},${j}v`)) this.link(g[j][i], g[j + 1][i], i === 4 || i === 0 || i === 8 ? (i === 4 ? M : { ...S, hw: 7, lamp: 1 }) : S); }
      this.scramble = g[3][4]; this.ho = g; this.road(nd(0, 12), [[-20, 1060], [40, 1160], [70, 1260]], g[0][4], { hw: 7.6, st: STYLE.wood, q: Z.forest, trees: 0, wild: 1 }); }
    // ---- Jinwan: wide avenues, glass towers, and the High Road above them ----
    { const q = Z.jin, xs = [460, 620, 780, 942], zs = [1300, 1460, 1620, 1780, 1920], A = { hw: 12, st: STYLE.bay, q }, g = zs.map((z, j) => xs.map((x, i) => this.add(x, z, { name: `ji${i}${j}`, light: true, ph: ((i + j * 2) % 4) * 2.5 })));
      for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { if (i < 3) this.link(g[j][i], g[j][i + 1], A); if (j < 4) this.link(g[j][i], g[j + 1][i], i === 3 ? { ...A, quay: 1 } : A); } this.ji = g;
      for (const [j, k] of [[0, 0], [2, 1], [5, 3]]) this.link(this.ho[j][8], g[k][0], { hw: 7.5, st: STYLE.tokyo, q: Z.hoshi });
      this.link(this.ho[3][8], g[2][0], { hw: 8.6, st: STYLE.tokyo, q: Z.hoshi }); this.link(this.ho[6][8], g[4][0], { hw: 7.5, st: STYLE.tokyo, q: Z.hoshi });
      this.road(nd(12, 12), [[968, 1030], [900, 1100], [935, 1185], [915, 1250]], g[0][3], { hw: 8, st: STYLE.coast, q: Z.coast, rail: 1, wild: 1 });
      this.road(nd(8, 12), [[650, 1040], [745, 1110], [700, 1200], [625, 1250]], g[0][1], { hw: 8, st: STYLE.coast, q: Z.coast, wild: 1 });
      // the High Road: up out of a lane in Hoshimachi, over the roofs, round the towers and down again
      const y = 9.5, P = [[-220, 1556, 0], [-196, 1556, 0.15], [-168, 1556, 2.2], [-128, 1556, 6.8], [-96, 1556, y], [0, 1556, y], [100, 1554, y], [200, 1556, y], [300, 1554, y], [400, 1548, y], [500, 1541, y], [600, 1540, y], [700, 1540, y + 1], [790, 1542, y + 3], [845, 1566, y + 4], [866, 1620, y + 4], [846, 1676, y + 4], [790, 1700, y + 3], [700, 1702, y + 1], [610, 1700, y], [560, 1682, y], [538, 1640, y], [538, 1560, y + 6], [538, 1500, y + 6], [540, 1440, y + 3], [540, 1400, 6.2], [540, 1360, 2.2], [540, 1330, 0.15], [540, 1300, 0]];
      for (let k = P.length - 2; k > 0; k--) { const a0 = P[k - 1], c0 = P[k], b0 = P[k + 1], ux = c0[0] - a0[0], uz = c0[1] - a0[1], vx = b0[0] - c0[0], vz = b0[1] - c0[1]; if (Math.abs(ux * vz - uz * vx) / (Math.hypot(ux, uz) * Math.hypot(vx, vz)) < 0.18) continue; const at = (o, t) => [c0[0] + (o[0] - c0[0]) * t, c0[1] + (o[1] - c0[1]) * t, c0[2] + (o[2] - c0[2]) * t]; P.splice(k, 1, at(a0, 0.3), at(b0, 0.3)); } // cut the corners of the bends
      const D = { hw: 8, st: STYLE.bay, q, deck: 1, lamp: 0 }, h0 = this.ho[2][0], h1 = this.ho[3][0]; this.cut(h0, h1); const a = this.add(-220, 1556, { name: 'up' }); this.link(h0, a, { hw: 7, st: STYLE.tokyo, q: Z.hoshi }); this.link(a, h1, { hw: 7, st: STYLE.tokyo, q: Z.hoshi });
      const b = this.add(540, 1300, { name: 'down' }); this.cut(g[0][0], g[0][1]); this.link(g[0][0], b, A); this.link(b, g[0][1], A); let p = a; const chain = [a]; for (let k = 1; k < P.length - 1; k++) { const n = this.add(P[k][0], P[k][1], { y: P[k][2], bend: true, high: true }); this.link(p, n, D); chain.push(n); p = n; } this.link(p, b, D); chain.push(b); this.decks.push({ n: chain, hw: 8 }); this.high = chain; }
    // ---- Mont-Givre: long blocks set askew on the hill ----
    { const q = Z.givre, a = -0.42, c = Math.cos(a), s = Math.sin(a), cx = -950, cz = 1585, M = { hw: 8.6, st: STYLE.snow, q, main: 1 }, S = { hw: 6.8, st: STYLE.snow, q, lamp: 1 }, us = [-270, -180, -90, 0, 90, 180, 270], vs = [-265, -130, 10, 145, 265], g = vs.map((v, j) => us.map((u, i) => { const x = cx + u * c - v * s, z = cz + u * s + v * c; return this.add(x, z, { name: `gi${i}${j}`, light: i === 3 && j > 0 && j < 4, ph: (j % 4) * 2.5 }); }));
      const no = new Set(['2,1h', '1,3h']); for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { if (i < 6 && !no.has(`${i},${j}h`)) this.link(g[j][i], g[j][i + 1], j === 2 ? M : S); if (j < 4) this.link(g[j][i], g[j + 1][i], i === 3 ? M : S); } this.gi = g;
      const w = { hw: 7.6, st: STYLE.wood, q: Z.forest, wild: 1 }, w2 = { hw: 8, st: STYLE.snow, q: Z.snow, wild: 1 };
      this.road(this.names.rim4, [[-655, 860], [-730, 930], [-790, 1010], [-700, 1060], [-660, 1130], [-740, 1180], [-840, 1186], [-960, 1186], [-1052, 1214], [-1087, 1276]], g[0][3], w);
      this.road(g[2][6], [[-600, 1500], [-530, 1520], [-480, 1590], [-400, 1640], [-330, 1590], [-280, 1580]], this.ho[3][0], w2); }
    // ---- Dry Fork: one road as wide as a field, and room on both sides ----
    { const q = Z.fork, X = { hw: 14, st: STYLE.strip, q }, S = { hw: 8.5, st: STYLE.strip, q, lamp: 1 }, xs = [180, 330, 500, 690, 880], zs = [-1270, -1100, -930, -770, -640], g = zs.map((z, j) => xs.map((x, i) => this.add(x, z, { name: `fo${i}${j}`, light: (i === 2 || j === 2) && !(i === 2 && j === 4), ph: ((i + j) % 4) * 2.5 })));
      const no = new Set(['1,1h', '3,3v', '1,1v', '2,0h']); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { if (i < 4 && !no.has(`${i},${j}h`)) this.link(g[j][i], g[j][i + 1], j === 2 ? X : S); if (j < 4 && !no.has(`${i},${j}v`)) this.link(g[j][i], g[j + 1][i], i === 2 ? X : S); } this.fo = g;
      const d = { hw: 9.5, st: STYLE.desert, q: Z.desert, wild: 1, lamp: 0 };
      this.road(nd(6, -1), [[486, -150], [540, -230], [440, -330], [410, -420], [540, -500], [520, -580]], g[4][2], d);
      this.road(nd(12, -1), [[956, -160], [860, -260], [800, -330], [880, -430], [886, -540]], g[4][4], d);
      this.road(this.fogAt(5, 2), [[-250, -930], [-160, -915], [-60, -940], [60, -905]], g[2][0], { hw: 8.6, st: STYLE.moor, q: Z.moor, wild: 1, lamp: 0 }); }
    // ---- the moor: Ironside and Belrive down to Fogmarket ----
    { const m = { hw: 7.4, st: STYLE.moor, q: Z.moor, wild: 1, lamp: 0 }, k = this.add(-560, -240, { name: 'cross' });
      this.road(this.names.rim12, [[-650, 100], [-590, 10], [-650, -90], [-620, -180]], k, m); this.road(k, [[-520, -320], [-600, -420], [-640, -520]], this.fogAt(3, 5), m); this.road(nd(0, -1), [[-70, -110], [-160, -150], [-260, -170], [-350, -260], [-450, -220]], k, m); }
    for (const e of this.E) { const A = this.nodes[e.a], C = this.nodes[e.b]; if (e.q === undefined) e.q = zoneAt((A.x + C.x) / 2, (A.z + C.z) / 2); }
  }
  /** how far each end of each edge is from a real junction, so paint knows where to stop */
  _chains() {
    const deg = (n) => this.adj[n].length, half = (n, e) => { let w = 0; const A = this.nodes[n]; for (const q of this.adj[n]) if (q.e !== e) { const B1 = this.nodes[q.to], o = e.a === n ? this.nodes[e.b] : this.nodes[e.a], s = Math.abs((B1.x - A.x) * (o.z - A.z) - (B1.z - A.z) * (o.x - A.x)) / (q.d * e.d); if (s > 0.35) w = Math.max(w, q.e.hw); } return Math.max(w, this.nodes[n].disc || 0); };
    const walk = (e, n) => { let s = 0, at = n, via = e, g = 0; while (deg(at) === 2 && g++ < 60) { const q = this.adj[at].find((k) => k.e !== via); s += q.d; at = q.to; via = q.e; } return deg(at) === 1 ? 900 : s - half(at, via); };
    for (const e of this.E) { e.sa = walk(e, e.a); e.sb = walk(e, e.b); }
    for (const n of this.nodes) { n.deg = deg(n.id); if (n.light && n.deg < 3) n.light = false; }
  }
  // ---------- questions ----------
  distField(target) {
    const n = this.nodes.length, dist = new Float32Array(n).fill(1e9), heap = [[0, target]]; dist[target] = 0;
    while (heap.length) { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; const t = heap[c]; heap[c] = heap[i]; heap[i] = t; i = c; } } const [d, u] = top; if (d > dist[u] + 1e-3) continue; for (const e of this.adj[u]) { const v = d + e.d; if (v < dist[e.to]) { dist[e.to] = v; let i = heap.push([v, e.to]) - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } } } }
    return dist;
  }
  nearestNode(x, z, y = 0) { let best = 1e18, id = 0; for (const nd of this.nodes) { const d = (nd.x - x) ** 2 + (nd.z - z) ** 2 + (nd.high ? ((nd.y - y) * 9) ** 2 : 0); if (d < best) { best = d; id = nd.id; } } return id; }
  /** nearest point on any road: { x, z, ax, az, a, b, t, e, far }. y tells the street from the High Road above it */
  nearestOnRoad(x, z, y = 0) {
    const c = this._cells(), out = {}; let best = 1e18, hit = null; const seek = (list) => { for (const e of list) { const A = this.nodes[e.a], C = this.nodes[e.b], dx = C.x - A.x, dz = C.z - A.z, t = clamp(((x - A.x) * dx + (z - A.z) * dz) / (e.d * e.d), 0, 1), px = A.x + dx * t, pz = A.z + dz * t; let d = (px - x) ** 2 + (pz - z) ** 2; if (e.deck) d += ((A.y + (C.y - A.y) * t - y) * 9) ** 2; if (d < best) { best = d; hit = e; out.x = px; out.z = pz; out.t = t; } } };
    const k = c.get(Math.floor(x / 80) * 4096 + Math.floor(z / 80)); if (k) seek(k); if (!hit || best > 1600) seek(this.E); const A = this.nodes[hit.a], C = this.nodes[hit.b]; out.ax = (C.x - A.x) / hit.d; out.az = (C.z - A.z) / hit.d; out.a = hit.a; out.b = hit.b; out.e = hit; out.far = Math.sqrt(best); return out;
  }
  _cells() { if (this.cellMap) return this.cellMap; const m = (this.cellMap = new Map()); for (const e of this.E) { const A = this.nodes[e.a], C = this.nodes[e.b]; for (let a = Math.floor((Math.min(A.x, C.x) - 45) / 80); a <= Math.floor((Math.max(A.x, C.x) + 45) / 80); a++) for (let b = Math.floor((Math.min(A.z, C.z) - 45) / 80); b <= Math.floor((Math.max(A.z, C.z) + 45) / 80); b++) { const k = a * 4096 + b; let l = m.get(k); if (!l) m.set(k, (l = [])); l.push(e); } } return m; }
  remaining(x, z, dist) { let best = 1e9; for (const nd of this.nodes) { const d = Math.hypot(nd.x - x, nd.z - z); if (d < 260) { const r = d + dist[nd.id]; if (r < best) best = r; } } return best; }
  /** node to node, the short way */
  path(from, to) { const f = this.distField(to), out = [from]; let at = from, g = 0; while (at !== to && g++ < 400) { let b = -1, v = 1e12; for (const e of this.adj[at]) if (e.d + f[e.to] < v) { v = e.d + f[e.to]; b = e.to; } if (b < 0) break; out.push(b); at = b; } return out; }
}
