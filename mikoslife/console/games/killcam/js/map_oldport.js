// La Commune: the Old Port at night. Two long streets and a way round, like a rectangle: Saint-Paul, narrow and cobbled, on one side, the quay on the other, tight lanes between.
// Everything is laid out for x > 0 and then again mirrored, so both teams have the same place. Written with the block in the middle and then moved down by SH, so that the edge of the quay
// is the edge of the ground and there is only water past it. Solids read as in arenas.js. The street names are real, the shops are not.
import * as THREE from 'three';
import { room } from './solid.js';
import { KIND } from './surf.js';
import { band } from './places.js';
import { nightSound } from './jazz.js';
import { furnish } from './commune_rooms.js';

const B = 'board', M = 'metal', S = 'stone', W = 'ply', TAU = Math.PI * 2, LEAF = KIND.leaf, HALF = 42, C = (c) => (c.isColor ? c : new THREE.Color(c));
const F = 3.4, UP = 2.8, T = 0.35; // the first floor, how high its rooms are, how thick a wall is
const N0 = -22, N1 = -16.5, Q0 = 12, Q1 = 20.5, END = 33.5, EDGE = 40, SH = HALF - Q1; // Saint-Paul runs N0..N1, the quay Q0..Q1, the end streets END..EDGE

function build() {
  const s = [], r = [], posts = [], parts = [];
  const box = (x, z, w, d, h, y = 0, kind = 'plaster', c = 0, f = 0) => s.push([x, z + SH, w, d, h, y, kind, c, f]);
  for (const q of [1, -1]) {
    const b = (x, z, ...e) => box(x * q, z, ...e), n = q > 0 ? 'East' : 'West';
    const span = (x0, x1, z0, z1, y0, y1, kind = S, c = 0, f = 0) => { if (x1 - x0 > 0.01 && z1 - z0 > 0.01 && y1 - y0 > 0.01) b((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y1 - y0, y0, kind, c, f); };
    const ramp = (x, z, w, d, h, dir, y = 0) => r.push([x * q, z + SH, w, d, h, q > 0 || dir % 2 ? dir : 2 - dir, 'bank', y, W, 4, 0.25, 0]);
    const slab = (x0, x1, z0, z1, y, h = null, kind = W, c = 4) => { const lo = y - 0.3, f = 2; if (!h) return span(x0, x1, z0, z1, lo, y, kind, c, f); const [a, e, g, i] = h; span(x0, x1, z0, g, lo, y, kind, c, f); span(x0, x1, i, z1, lo, y, kind, c, f); span(x0, a, g, i, lo, y, kind, c, f); span(e, x1, g, i, lo, y, kind, c, f); };
    // four walls. open: [side, where along it, width, sill, head], written for the east half
    const walls = (x0, x1, z0, z1, h, y, c, open) => s.push(...room((x0 + x1) / 2 * q, (z0 + z1) / 2 + SH, x1 - x0, z1 - z0, h, y, S, c, open.map(([a, at, w, lo, hi]) => (a % 2 ? [a, (at - (x0 + x1) / 2) * q, w, lo, hi] : [q > 0 ? a : 2 - a, at - (z0 + z1) / 2, w, lo, hi])), T, 0));
    const part = (name, x, y, z) => parts.push([`${n} ${name}`, x * q, y, z + SH]), post = (name, x, y, z) => { posts.push([x * q, y, z + SH]); part(name, x, y, z); };

    // ---- the houses all round
    for (const [x0, x1, h, c] of [[0, 9, 11, 1], [9, 20, 13.4, 0], [20, 31, 10.4, 2], [31, 42, 12.6, 0]]) span(x0, x1, -36, N0, 0, h, S, c);
    for (const [z0, z1, h, c] of [[N0, -8, 11.4, 1], [-8, 6, 13, 2], [6, Q1, 10.4, 0]]) span(EDGE, 42, z0, z1, 0, h, S, c);

    span(0, 42, -63.4, -36, 0, 8, S, 0, 1); // the blocks behind them, only for the map in the corner

    // ---- the corner on Saint-Paul: a room with a small stage, houses on top
    walls(1.75, 15.5, N1, -6, F - 0.3, 0, 0, [[3, 11.6, 2, 0, 2.4], [3, 4.2, 1.8, 0.95, 2.4], [3, 7.6, 1.8, 0.95, 2.4], [1, 3.1, 2, 0, 2.3], [0, -11, 2, 0, 2.3], [2, -13, 1.6, 0.95, 2.3]]); slab(1.75, 15.5, N1, -6, F, null, S, 0); span(1.75, 15.5, N1, -6, F, 10.6, S, 0, 2);
    b(3.85, -14.8, 3.4, 2.6, 0.32, 0, W, 4); b(3.5, -15, 1.5, 1.3, 1, 0.32, W, 3); b(9.2, -7.7, 4.6, 0.8, 1.1, 0, W, 4); b(7.4, -12, 0.9, 0.9, 0.76, 0, W, 4); b(10.2, -10.6, 0.9, 0.9, 0.76, 0, W, 4);
    // ---- between them: a way through to the court, and a terrace on top of it
    span(10, 15.5, -6, -0.8, 0, F, S, 2); span(10, 15.5, 1.6, 2, 0, F, S, 2); span(10, 15.5, -0.8, 1.6, F - 0.35, F, S, 2, 2); ramp(7.1, -5.1, 5.8, 1.8, F, 0); b(15.42, -2, 0.16, 7.9, 1, F, S, 2); b(10.08, -1.1, 0.16, 6.1, 1, F, B, 4);
    // ---- the corner on the quay: a sail loft and the room over it
    walls(1.75, 15.5, 2, Q0, F - 0.3, 0, 2, [[1, 11.8, 2, 0, 2.4], [1, 5.4, 2, 0.95, 2.4], [1, 8.6, 1.8, 0.95, 2.4], [3, 7.6, 2, 0, 2.3], [0, 7, 2, 0, 2.3]]); slab(1.75, 15.5, 2, Q0, F, [2.1, 3.95, 4.7, 10.1]); ramp(3.02, 7.8, 1.84, 6.2, F, 3);
    walls(1.75, 15.5, 2, Q0, UP, F, 2, [[1, 5, 1.8, 0.8, 2.1], [1, 8.4, 1.8, 0.8, 2.1], [1, 12, 1.8, 0.8, 2.1], [3, 12.7, 2, 0, 2.25], [3, 7, 1.8, 0.8, 2.1], [0, 8, 1.8, 0.8, 2.1]]); span(1.75, 15.5, 2, Q0, F + UP, 9.6, S, 2, 2);
    b(4.02, 7.9, 0.12, 4.4, 1, F, B, 4); b(8.6, 7.4, 4, 1.4, 0.9, 0, W, 4); b(9.6, 6.8, 1.4, 2.6, 0.8, F, W, 4); b(14.4, 10.8, 1.2, 1.2, 0.85, F, W, 4);

    // ---- the end house on Saint-Paul: an inn
    walls(18.5, END, N1, -5.2, F - 0.3, 0, 2, [[3, 29, 2, 0, 2.4], [3, 21.4, 1.8, 0.95, 2.4], [3, 24.4, 1.8, 0.95, 2.4], [1, 31.4, 2, 0, 2.3], [0, -11, 2, 0, 2.3], [2, -13, 1.6, 0.95, 2.3]]); slab(18.5, END, N1, -5.2, F, [20.2, 25.5, -7.4, -5.55]); ramp(22.4, -6.47, 6.2, 1.84, F, 0);
    walls(18.5, END, N1, -5.2, UP, F, 2, [[3, 21.4, 1.8, 0.8, 2.1], [3, 25.4, 1.8, 0.8, 2.1], [3, 30, 1.8, 0.8, 2.1], [0, -13.4, 1.8, 0.8, 2.1], [0, -8.8, 1.8, 0.8, 2.1], [1, 28, 2, 0, 2.25]]); span(18.5, END, N1, -5.2, F + UP, 11, S, 2, 2);
    b(22.6, -7.46, 4.4, 0.12, 1, F, B, 4); b(24.4, -12, 4, 0.9, 1.1, 0, W, 4); b(23.6, -11, 1.2, 2.4, 0.8, F, W, 4); b(32.4, -11.1, 1.4, 1.4, 0.85, F, W, 4); b(28.4, -8.6, 1.2, 1.2, 0.8, 0, W, 4);
    // ---- the lane between, with a stair and a bridge
    ramp(23.5, -1.75, 6.2, 1.5, F, 0); slab(26.6, 29.4, -5.2, -1, F); b(29.34, -3.1, 0.12, 4.2, 1, F, B, 4); b(26.66, -3.85, 0.12, 2.7, 1, F, B, 4);
    // ---- the end house on the quay: a warehouse with a balcony
    walls(18.5, END, -1, Q0, F - 0.3, 0, 1, [[1, 29.4, 2.4, 0, 2.5], [1, 21.4, 2, 0.95, 2.4], [1, 25, 2, 0.95, 2.4], [0, 3, 2, 0, 2.3], [2, 8, 2, 0, 2.3], [3, 31.4, 2, 0, 2.3]]); slab(18.5, END, -1, Q0, F, [20.2, 25.5, -0.65, 1.2]); ramp(22.4, 0.27, 6.2, 1.84, F, 0);
    walls(18.5, END, -1, Q0, UP, F, 1, [[1, 26, 2, 0, 2.25], [1, 21, 1.8, 0.8, 2.1], [1, 31, 1.8, 0.8, 2.1], [0, 2.6, 1.8, 0.8, 2.1], [0, 8, 1.8, 0.8, 2.1], [3, 28, 2, 0, 2.25], [2, 8, 1.8, 0.8, 2.1]]); span(18.5, END, -1, Q0, F + UP, 10.4, S, 1, 2);
    b(22.6, 1.28, 4.4, 0.12, 1, F, B, 4); slab(23, 29, Q0, 13.9, F); b(26, 13.84, 6, 0.12, 1, F, B, 4); for (const x of [23.06, 28.94]) b(x, 12.89, 0.12, 1.78, 1, F, B, 4);
    b(23.6, 6.2, 1.6, 1.6, 1.4, 0, W, 4); b(29.6, 6.8, 1.6, 1.6, 1.1, 0, W, 4); b(26.6, 3.8, 1.4, 1.4, 1.2, 0, W, 4); b(32.75, 9.9, 0.8, 3, 1, 0, W, 4, 1); b(18.95 + 0.3, 3.4, 0.7, 2.6, 0.8, 0, W, 4, 1); b(24, 6.4, 2.6, 1.2, 0.8, F, W, 4); b(32.4, 5.3, 1.4, 1.4, 0.85, F, W, 4);

    // ---- what stands in the way. Saint-Paul: a van on one side, boxes on the other, so nobody sees from one end to the other
    b(11, -20.95, 4.4, 1.9, 2.2, 0, M, 3); b(26.6, -17.4, 1.6, 1.6, 1.5, 0, W, 4); b(26.6, -17.4, 1.2, 1.2, 1.1, 1.5, W, 4); b(21, -21.2, 3, 1.2, 1, 0, S, 0); b(33, -21.1, 1.5, 1.5, 1.3, 0, W, 4); b(5.6, -17.05, 3, 0.9, 0.9, 0, S, 0);
    // the end streets
    b(38.9, -15, 1.6, 1.6, 1.3, 0, W, 4); b(38.7, -2.6, 1.9, 4.4, 1.4, 0, M, 1); b(34.3, 7.4, 1, 3, 1.1, 0, S, 0); b(36.6, 14.4, 3, 0.14, 2, 0, B, 4); b(38.9, 9.6, 1.6, 1.6, 1.3, 0, W, 4); b(36.4, -16.4, 2.6, 0.14, 2, 0, B, 4);
    // the quay
    b(11.2, 19.2, 2.2, 1.8, 2.2, 0, W, 4); b(21.6, 14.6, 4.4, 1.9, 1.4, 0, M, 5); b(25.6, 19.4, 4, 1.1, 1.05, 0, S, 0); b(33, 17.4, 1.8, 1.8, 1.4, 0, W, 4); b(33, 17.4, 1.2, 1.2, 1.1, 1.4, W, 4); b(17, 17.6, 1.4, 1.4, 1.2, 0, W, 4);
    // the lanes and the court
    b(18.05, -8.2, 0.8, 1.6, 1.2, 0, W, 4); b(15.95, 3.9, 0.8, 1.4, 1.2, 0, W, 4); b(6.2, -1.6, 1.1, 1.1, 0.78, 0, W, 4); b(4.4, 0.7, 1.1, 1.1, 0.78, 0, W, 4);

    post('inn, over Saint-Paul', 25.4, F, -15.2); post('inn, corner window', 32.2, F, -13.4); post('loft, over the quay', 8.4, F, 10.8); post('warehouse balcony', 26, F, 13); post('warehouse, corner window', 32.2, F, 8); post('terrace', 14.4, F, -3); post('bridge', 28, F, -3); post('quay, behind the crates', 13.2, 0, 19.3); post('Saint-Paul, behind the van', 14.4, 0, -21);
    part('room with the stage', 8, 0, -13.6); part('stage', 5, 0.32, -14.2); part('inn, ground', 28, 0, -13.5); part('inn, back room', 28, F, -8); part('warehouse, ground', 28, 0, 9.5); part('warehouse, upstairs', 28, F, 4); part('sail loft', 7, 0, 10); part('passage', 12.6, 0, 0.4); part('side lane, top', 17, 0, -15); part('side lane, bottom', 17, 0, 10); part('cross lane', 31, 0, -3); part('end street, top', 37, 0, -20); part('end street, middle', 36, 0, 2); part('end street, bottom', 38, 0, 18.5); part('court', 8, 0, -2.6); part('quay by the wagon', 7, 0, 14); part('quay edge', 6, 0, 19);
  }
  // ---- the middle: a news stand, the well in the court, a goods wagon on the quay
  box(0, -19.3, 1.9, 1.4, 2.6, 0, W, 5); box(0, 16.4, 8, 2.2, 2.9, 0, M, 1);
  for (let i = 1; i < 6; i++) { const a = i * Math.PI / 12; box(0, -2, 2.6 * Math.cos(a), 2.6 * Math.sin(a), 0.85, 0, S, 0, 1); }
  posts.push([0, 0, -21 + SH], [0, 0, 7 + SH]); parts.push(['News stand', 0, 0, -21 + SH], ['Middle lane, bottom', 0, 0, 7 + SH], ['Middle lane, top', 0, 0, -14 + SH]);
  const side = [[38.5, -12.5], [38.5, -10.5], [38.5, -8.5], [38.5, -6.5], [38.5, 1.5], [38.5, 3.5], [38.5, 5.5], [38.5, 7.5]];
  return { half: HALF, start: [38, 3 + SH, 0], solids: s, ramps: r, posts, parts, drums: [], tapes: [], couriers: [], far: [], open: true, spawns: [side.map(([x, z]) => [x, 0, z + SH]), side.map(([x, z]) => [-x, 0, z + SH])] };
}

// ======== the look. Ink and night blue, slate where the moon falls, and one warm colour that belongs to the lamps
const press = ['#070a18', '#29406e', '#7088b4', '#ffdf9e', '#2c8a72', '#1d3056'];
const look = { pal: ['#b4b0ac', '#8c8a94', '#c0b6a4', '#5a6a84', '#8c7058', '#d8b04c'], pal2: ['#8a8890', '#64626e', '#94897c', '#3c485e', '#5e4838', '#a87c30'], wall: ['#8a8890', '#64626e'], wallH: 0.8, flags: [[-33, 13.8, -2.6], [33, 13.8, -2.6]], drop: 3, ground: '#5a5e6e', fog: '#1d3056', fogNear: 50, fogFar: 300, sun: '#c8d8ff', sunI: 1.7, sunDir: [0.42, 0.72, 0.42], turn: 0.88 - Math.PI / 2, sky: '#7c94cc', earth: '#4a4a58', hemi: 1, env: 0.6, exposure: 1.1, tint: [1, 1, 1.02], bloom: 1, wet: 0.8, tile: 1.2, motes: { col: '#ffd28a', big: 14 } };
const sky = { grad: [[0, '#050a20'], [0.45, '#0f1f4a'], [0.75, '#26407a'], [0.92, '#4a5a94'], [1, '#8a7a94']], sun: [0.36, 0.7, 6, '#26407a', 'rgba(38,64,122,0)'], stars: 90, bands: band(30, '92,112,168', '16,26,62', 0.5, 0.9, 220, 640, 26), flow: (x, y) => Math.sin(x * TAU * 3 + y * 5) * 0.2 };

// every lamp: x, z, how high, how wide its light falls, and which way its arm points (0 a post, 1 +z, -1 -z, 2 +x, -2 -x, 9 on a string)
const LAMPS = [[0, -6.3, 4.2, 3, 9]]; for (const q of [1, -1]) LAMPS.push([5.4 * q, -21.6, 4.1, 3.6, 1], [15.4 * q, -21.6, 4.1, 3.6, 1], [23.6 * q, -16.9, 4.2, 3.4, -1], [31 * q, -21.6, 4.1, 3.6, 1], [15.9 * q, -7.6, 3.9, 2.6, 2 * q], [18.1 * q, 9.8, 3.9, 2.6, -2 * q], [39.6 * q, -11.6, 4.2, 3.8, -2 * q], [39.6 * q, 4.4, 4.2, 3.8, -2 * q], [33.9 * q, -3.1, 4.6, 3, 2 * q], [6 * q, 20.1, 4.2, 4.2, 0], [18.4 * q, 20.1, 4.2, 4.2, 0], [30 * q, 20.1, 4.2, 4.2, 0], [38.6 * q, 19.9, 4.2, 3.8, 0], [14 * q, 12.4, 4.4, 3.2, 1]);

function floor(x, { P, k, N, r }) {
  const V = (z) => P(z + SH), R = (a, b, c, d, col) => { x.fillStyle = col; x.fillRect(P(a), V(c), (b - a) * k, (d - c) * k); }, tone = (l) => `rgb(${l + r() * 26 | 0},${l + 4 + r() * 26 | 0},${l + 18 + r() * 26 | 0})`;
  x.fillStyle = '#2a2c38'; x.fillRect(0, 0, N, N);
  // setts, laid in rows across the street
  const setts = (a, b, c, d, w, h, l) => { let n = 0; for (let v = c; v < d - 0.02; v += h, n++) for (let u = a - (n % 2) * w / 2; u < b; u += w) { const u0 = Math.max(a, u), u1 = Math.min(b, u + w); if (u1 - u0 > 0.05) R(u0 + 0.02, u1 - 0.02, v + 0.02, Math.min(d, v + h) - 0.02, tone(l)); } };
  setts(-42, 42, N0, N1, 0.42, 0.26, 92); setts(-42, 42, -44, -36, 0.42, 0.26, 92);
  for (const q of [-1, 1]) {
    const e = (a, b) => (q > 0 ? [a, b] : [-b, -a]); setts(...e(END, EDGE), N1, Q0, 0.42, 0.26, 92); setts(...e(15.5, 18.5), N1, Q0, 0.36, 0.24, 84); setts(...e(18.5, END), -5.2, -1, 0.36, 0.24, 84); setts(...e(0, 10), -6, 2, 0.8, 0.8, 104); setts(...e(10, 15.5), -0.8, 1.6, 0.5, 0.3, 84);
    for (const [a, b, c, d] of [[1.75, 15.5, N1, -6], [1.75, 15.5, 2, Q0], [18.5, END, N1, -5.2], [18.5, END, -1, Q0]]) { const [f, g] = e(a, b); for (let v = c; v < d; v += 0.24) R(f, g, v + 0.012, Math.min(d, v + 0.24) - 0.012, `rgb(${120 + r() * 30 | 0},${92 + r() * 24 | 0},${66 + r() * 18 | 0})`); }
  }
  setts(-1.75, 1.75, N1, -6, 0.36, 0.24, 84); setts(-1.75, 1.75, 2, Q0, 0.36, 0.24, 84);
  // the quay: big slabs, a kerb, two rails with nothing left to carry but the wagon
  setts(-42, 42, Q0, 14.6, 0.42, 0.26, 92); setts(-42, 42, 14.6, Q1, 1.6, 0.9, 98); R(-42, 42, 14.5, 14.7, '#a8a8b0'); for (let u = -42; u < 42; u += 0.8) R(u, u + 0.24, 15.3, 17.5, 'rgba(30,26,30,.5)'); for (const z of [15.7, 17.1]) { R(-42, 42, z - 0.12, z + 0.12, 'rgba(12,12,20,.8)'); R(-42, 42, z - 0.045, z + 0.045, '#c0c4d0'); }
  for (const z of [N0 + 0.3, N1 - 0.3]) R(-42, 42, z - 0.1, z + 0.1, 'rgba(14,14,24,.6)'); // gutters
  // light on the stones
  for (const [a, b, , w] of LAMPS) { const g = x.createRadialGradient(P(a), V(b), 0, P(a), V(b), w * k); g.addColorStop(0, 'rgba(255,240,200,.98)'); g.addColorStop(0.5, 'rgba(255,238,196,.9)'); g.addColorStop(0.72, 'rgba(255,232,186,.6)'); g.addColorStop(1, 'rgba(255,228,180,0)'); x.fillStyle = g; x.beginPath(); x.arc(P(a), V(b), w * k, 0, TAU); x.fill(); }
}

// ======== the dressing. Everything below is written like the layout, block in the middle: moved() puts it where it belongs
const moved = (o) => { const mv = (b) => ({ box: (x, y, z, ...e) => b.box(x, y, z + SH, ...e), geo: (...e) => b.geo(...e) }); return { ...o, near: mv(o.near), farB: mv(o.farB), place: (x, y, z, ...e) => o.place(x, y, z + SH, ...e), string: (a, b, ...e) => o.string([a[0], a[1], a[2] + SH], [b[0], b[1], b[2] + SH], ...e), lampAt: (x, y, z, ...e) => o.lampAt(x, y, z + SH, ...e), bulbs: { push: (...l) => o.bulbs.push(...l.map(([x, y, z]) => [x, y, z + SH])) } }; };
const wall = (o, x, y, z, w, h, d, a, b = a, kind = LEAF, ry = 0) => o.near.box(x, y, z, w, h, d, typeof a === 'number' ? o.pal[a] : C(a), typeof b === 'number' ? o.pal2[b] : C(b), kind, (Math.abs(x) * 0.37 + Math.abs(z) * 0.61) % 5 + 5, ry);
const rod = (o, x, y, z, r0, r1, h, a, b, seg = 12) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); o.near.geo(g, o.place(x, y, z), [r1, h / 2, r1], C(a), C(b), LEAF, 2); g.dispose(); };
const paneAt = (o, m, col, k) => { (o.panes[col + k] || (o.panes[col + k] = [])).push(m); }, glass = (o, x, y, z, w, h, ry, col, k) => paneAt(o, o.place(x, y, z, 0, ry, 0, w, h, 1), col, k);
const FRAME = '#c8c0b4', IRON = '#1c2030', WARM = '#ffc874', DARK = '#1c2744';

// rows of windows. a face runs along z (it looks to side s of x) or along x
function rows(o, along, at, s, a, b, y0, n, { step = 2.5, w = 1, h = 1.6, gap = 3, lit = 0.34, shut = 0 } = {}) {
  const c = Math.max(1, Math.floor((b - a) / step)), m = (b - a) / c, ry = along ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : s > 0 ? 0 : Math.PI, e = at + s * 0.03;
  for (let i = 0; i < c; i++) for (let j = 0; j < n; j++) {
    const q = a + (i + 0.5) * m, y = y0 + j * gap, on = o.r() < lit; glass(o, along ? e : q, y, along ? q : e, w, h, ry, on ? WARM : DARK, on ? 1.2 : 1);
    const f = (dx, dy, fw, fh, t = 0.12, col = FRAME) => (along ? wall(o, at + s * t / 2, y + dy, q + dx, t, fh, fw, col) : wall(o, q + dx, y + dy, at + s * t / 2, fw, fh, t, col)); f(0, -h / 2 - 0.08, w + 0.36, 0.16, 0.2); f(0, h / 2 + 0.12, w + 0.3, 0.24, 0.14); f(0, 0, 0.07, h, 0.08); f(0, h * 0.12, w, 0.06, 0.08);
    if (shut) for (const g of [-1, 1]) f(g * (w / 2 + 0.24), 0, 0.42, h, 0.1, shut);
  }
}
// round-headed shop windows and doors, the way they are down there: glass in one mesh, a stone ring round each
function arches(o, list) { // [x, z, which way it looks, width, lit]
  const a = new THREE.Shape(); a.moveTo(-0.5, 0); a.lineTo(0.5, 0); a.lineTo(0.5, 1); a.absarc(0, 1, 0.5, 0, Math.PI); a.lineTo(-0.5, 0);
  const g = new THREE.ShapeGeometry(a, 10), im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff' }), list.length), c = new THREE.Color(), hoop = new THREE.TorusGeometry(0.57, 0.075, 5, 12, Math.PI);
  list.forEach(([x, z, ry, w, lit], i) => {
    const nx = Math.sin(ry), nz = Math.cos(ry), y = 0.05, at = (u, v, n) => [x + nz * u + nx * n, y + v, z - nx * u + nz * n]; im.setMatrixAt(i, o.place(...at(0, 0, 0.04), 0, ry, 0, w, w * 1.18, 1)); im.setColorAt(i, lit ? c.set(lit === 2 ? '#ffb45c' : WARM).multiplyScalar(1.25) : c.set('#1a2440'));
    o.near.geo(hoop, o.place(...at(0, w * 1.18, 0.06), 0, ry, 0, w, w * 1.18, 1.6), [1, 1, 1], C(FRAME), C('#9a948c'), LEAF, 3);
    const bar = (u, v, bw, bh, t, col) => { const p = at(u, v, t / 2), f = Math.abs(nz) > 0.5; wall(o, p[0], p[1], p[2], f ? bw : t, bh, f ? t : bw, col); };
    for (const s of [-1, 1]) bar(s * w * 0.57, w * 0.59, w * 0.15, w * 1.18, 0.16, FRAME); bar(0, w * 1.78, 0.26, 0.36, 0.22, FRAME); for (const u of [-0.17, 0.17]) bar(u * w, w * 0.8, 0.06, w * 1.6, 0.09, IRON); bar(0, w * 1.16, w, 0.09, 0.1, IRON); bar(0, 0.26, w, 0.52, 0.12, '#2c3c5c');
  }); im.instanceColor.needsUpdate = true; o.group.add(im); hoop.dispose();
}
// everything written on the walls, in one picture and one mesh: [text, width, x, y, z, turn, colour, board or nothing]
function writing(o, list) {
  const RH = 96, c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const x = c.getContext('2d'), pos = [], uv = [], idx = [], v = new THREE.Vector3();
  list.forEach(([t, w, px, py, pz, ry, col, bg], i) => {
    const y0 = i * RH; x.save(); let fs = 62; const font = () => { x.font = `600 ${fs}px "Didot", "Bodoni 72", Georgia, serif`; x.letterSpacing = '4px'; }; font(); const tw = x.measureText(t).width; if (tw > 960) { fs *= 960 / tw; font(); } const W2 = Math.min(1024, x.measureText(t).width + 56);
    if (bg) { x.fillStyle = bg; x.fillRect(0, y0 + 3, W2, RH - 6); x.strokeStyle = col; x.lineWidth = 3; x.strokeRect(7, y0 + 10, W2 - 14, RH - 20); } x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W2 / 2, y0 + RH * 0.53); x.restore();
    const h = w * (RH - 6) / W2, m = o.place(px, py, pz, 0, ry, 0), n = pos.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a * w / 2, b * h / 2, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); uv.push(a < 0 ? 0 : W2 / 1024, 1 - (y0 + (b < 0 ? RH - 3 : 3)) / 2048); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; o.group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.2, polygonOffset: true, polygonOffsetFactor: -2 })));
}
function lantern(o, [x, z, h, , arm]) {
  let lx = x, lz = z; if (arm === 0) { rod(o, x, h / 2, z, 0.05, 0.08, h, IRON, IRON, 8); rod(o, x, 0.3, z, 0.1, 0.17, 0.6, IRON, IRON, 8); rod(o, x, h - 0.5, z, 0.09, 0.09, 0.08, IRON, IRON, 8); } else if (arm !== 9) { const dx = Math.abs(arm) === 2 ? Math.sign(arm) : 0, dz = Math.abs(arm) === 1 ? arm : 0; lx += dx * 0.45; lz += dz * 0.45; wall(o, x + dx * 0.05, h + 0.68, z + dz * 0.05, dx ? 0.9 : 0.06, 0.06, dz ? 0.9 : 0.06, IRON); wall(o, x - dx * 0.36, h + 0.4, z - dz * 0.36, dx ? 0.06 : 0.16, 0.7, dz ? 0.06 : 0.16, IRON); }
  const g = new THREE.CylinderGeometry(0.2, 0.13, 0.42, 6); o.near.geo(g, o.place(lx, h + 0.24, lz), [0.2, 0.2, 0.2], C('#ffeec0'), C('#ffd070'), LEAF, 1); g.dispose(); const t = new THREE.ConeGeometry(0.27, 0.24, 6); o.near.geo(t, o.place(lx, h + 0.57, lz), [0.2, 0.2, 0.2], C(IRON), C(IRON), LEAF, 1); t.dispose(); o.bulbs.push([lx, h + 0.24, lz]); return [lx, h + 0.24, lz + SH];
}
const spot = (stops) => { const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (const [o, k] of stops) g.addColorStop(o, k); x.fillStyle = g; x.fillRect(0, 0, n, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const INSIDE = [[4.2, -13, 2.4, 0], [9.2, -9.6, 2.6, 0], [26, -10, 3, 0], [26, 5, 3, 0], [8.6, 6, 3, 0], [26, -10.8, 3, F], [26, 4.6, 3, F], [8.4, 7, 2.6, F], [12.6, 0.4, 1.6, 0]];
function halos(o, at) { // the glow round every lamp, and what it throws on the ground
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(at.flat(), 3)); const p = new THREE.Points(b, new THREE.PointsMaterial({ map: spot([[0, 'rgba(255,220,150,.9)'], [0.22, 'rgba(255,200,120,.34)'], [1, 'rgba(255,190,110,0)']]), size: 2.6, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.8 })); p.frustumCulled = false; o.group.add(p);
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spot([[0, 'rgba(255,176,84,.34)'], [0.55, 'rgba(255,160,70,.2)'], [1, 'rgba(255,150,60,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 }), LAMPS.length + INSIDE.length * 2); LAMPS.forEach(([a, z, , w], i) => im.setMatrixAt(i, o.place(a, 0.025, z, 0, 0, 0, w * 2.1, 1, w * 2.1))); INSIDE.forEach(([a, z, w, y], i) => { for (const q of [0, 1]) im.setMatrixAt(LAMPS.length + i * 2 + q, o.place(q ? -a : a, y + 0.025, z, 0, 0, 0, w * 2, 1, w * 2)); }); im.renderOrder = 2; o.group.add(im);
}
const roof = (o, x0, x1, z0, z1, y, h, alongX = true) => { // tin, steep, black against the sky
  const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2); if (!alongX) g.rotateY(Math.PI / 2); g.computeBoundingBox(); const b = g.boundingBox, w = x1 - x0 + 0.5, d = z1 - z0 + 0.5, sx = w / (b.max.x - b.min.x), sy = h / (b.max.y - b.min.y), sz = d / (b.max.z - b.min.z); o.near.geo(g, o.place((x0 + x1) / 2, y - b.min.y * sy, (z0 + z1) / 2 - (alongX ? (b.max.z + b.min.z) / 2 * sz : 0), 0, 0, 0, sx, sy, sz), [1, 1, 1], C('#46587c'), C('#2c3a58'), LEAF, 2); g.dispose();
};
const awning = (o, x, y, z, w, s, col) => { const g = new THREE.BoxGeometry(w, 0.07, 1.3); o.near.geo(g, o.place(x, y, z + s * 0.6, s * 0.34, 0, 0), [w / 2, 0.04, 0.65], C(col), C(col).multiplyScalar(0.7), LEAF, 1); g.dispose(); for (let i = 0; i < Math.round(w / 0.4); i++) wall(o, x - w / 2 + 0.2 + i * 0.4, y - 0.34, z + s * 1.21, 0.36, 0.26, 0.04, i % 2 ? '#ffe6b0' : col); };

const dress = {
  far(o0) {
    const o = moved(o0);
    // the water: dark, with a little moon on every ripple, and the lamps drawn out long in it
    const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#0e1836'; x.fillRect(0, 0, n, n); for (let i = 0; i < 420; i++) { x.fillStyle = o.r() > 0.72 ? '#5c74a8' : o.r() > 0.5 ? '#1d3056' : '#070a18'; x.fillRect(o.r() * n, o.r() * n, 8 + o.r() * 46, 1 + o.r() * 2.4); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 8); t.anisotropy = 8;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 190).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t })); sea.position.set(0, -1.5, HALF + 1 + 95); o.group.add(sea); o.anim.push((s) => { t.offset.set(Math.sin(s * 0.11) * 0.02, s * 0.006); });
    { // a full moon over the water, with its seas on it
      const n = 256, c = document.createElement('canvas'), x = (c.width = c.height = n, c.getContext('2d')); x.beginPath(); x.arc(n / 2, n / 2, 122, 0, TAU); x.fillStyle = '#fff2cf'; x.fill(); x.clip(); x.fillStyle = '#d9c9a6'; for (const [a, b, w, h] of [[92, 88, 40, 30], [140, 74, 26, 20], [84, 142, 30, 38], [160, 128, 20, 16], [128, 188, 34, 14], [188, 96, 12, 18]]) { x.beginPath(); x.ellipse(a, b, w, h, a, 0, TAU); x.fill(); } x.fillStyle = 'rgba(112,136,180,.45)'; x.beginPath(); x.arc(n / 2, n / 2, 124, 0, TAU); x.arc(n / 2 - 22, n / 2 - 16, 122, 0, TAU, true); x.fill('evenodd');
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; for (const [map, w, a, d] of [[spot([[0, 'rgba(190,208,255,.5)'], [0.35, 'rgba(150,176,235,.3)'], [1, 'rgba(120,150,220,0)']]), 96, 0.55, 372], [t, 40, 1, 370]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: a, depthWrite: false, fog: false })); m.position.set(0.2, 0.5, 0.84).normalize().multiplyScalar(d); m.lookAt(0, 0, 0); m.renderOrder = d === 370 ? 2 : 1; o.group.add(m); } }
    { const l = []; for (let i = 0; i < 260; i++) { const a = o.r() * TAU, e = 0.12 + o.r() ** 0.7 * 1.2; l.push(Math.cos(a) * Math.cos(e) * 380, Math.sin(e) * 380, Math.sin(a) * Math.cos(e) * 380); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: spot([[0, '#fff'], [0.4, 'rgba(230,238,255,.9)'], [1, 'rgba(200,220,255,0)']]), size: 3.4, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false, opacity: 0.85 })); p.frustumCulled = false; o.group.add(p); }
    const streak = (px, z, l, w0) => { for (let v = 0; v < l; v += 0.55) { const w = (w0 + o.r() * w0) * (1 - v / l * 0.7); paneAt(o, o.place(px + (o.r() - 0.5) * 0.8, -1.46, z + v, -Math.PI / 2, 0, 0, w, 0.2, 1), WARM, 0.95); } }; for (const [a, b, , , e] of LAMPS) if (!e) streak(a, Q1 + 2, 7, 0.7); for (let i = 0; i < 9; i++) streak(-17 + i * 4.2, 29.5, 4.5, 0.4);
    // the town going up behind, a dome, a tower with a clock, the far bank with its lights, and a bridge
    for (let i = 0; i < 8; i++) { const u = -36.75 + i * 10.5, h = 9 + (i * 37 % 5) * 1.1; o.farB.box(u, h / 2, -53, 10.2, h, 17, C(i % 2 ? '#50546a' : '#5e5c68'), C('#3a4468'), KIND.house, 3 + i); roof(o, u - 5.1, u + 5.1, -61.5, -44.5, h, 3.4); }
    for (let i = 0; i < 70; i++) { const a = o.r() * TAU, d = 66 + o.r() * 100, px = Math.cos(a) * d, z = Math.sin(a) * d - 20; if (z > 14 && Math.abs(px) < 130 || Math.abs(px) < 48 && z > -66) continue; const w = 9 + o.r() * 11, h = 12 + o.r() * 10 + (z < -80 ? o.r() * 44 : 0); o.farB.box(px, h / 2 - 0.6, z, w, h, 10 + o.r() * 6, C(['#4a5068', '#5a5c6e', '#3e465e'][i % 3]), C('#3a4468'), h > 28 ? KIND.tower : KIND.house, o.r() * 9, Math.round(o.r() * 3) * Math.PI / 2); }
    for (const q of [1, -1]) for (const [px, z, w, d, h] of [[50, -12, 14, 26, 13], [51, 10, 15, 16, 11]]) { o.farB.box(px * q, h / 2, z, w, h, d, C('#50546a'), C('#3a4468'), KIND.house, 3 + px * q); roof(o, px * q - w / 2, px * q + w / 2, z - d / 2, z + d / 2, h, 3.4, false); }
    { const g = new THREE.CylinderGeometry(9, 9.6, 12, 20), px = -92, z = 22; o.farB.geo(g, o.place(px, 12, z), [9.6, 6, 9.6], C('#7c86a4'), C('#4a5674'), LEAF, 1); g.dispose(); o.farB.box(px, 4, z, 30, 9, 50, C('#50546a'), C('#3a4468'), KIND.house, 2); const d = new THREE.SphereGeometry(9.6, 22, 12, 0, TAU, 0, Math.PI / 2); o.farB.geo(d, o.place(px, 18, z, 0, 0, 0, 1, 1.1, 1), [1, 1, 1], C('#90a0c4'), C('#5a6a94'), LEAF, 1); d.dispose(); }
    { const px = 62, z = 58; o.farB.box(px, 0, z, 16, 5, 16, C('#5a6480'), C('#3a4468'), KIND.stone, 2); o.farB.box(px, 13, z, 7, 27, 7, C('#a0a8c0'), C('#6a7494'), KIND.stone, 2); o.farB.box(px, 27, z, 8, 1, 8, C('#c8cede'), C('#8a94b0'), LEAF, 2); o.farB.box(px, 30.4, z, 4.6, 6, 4.6, C('#a0a8c0'), C('#6a7494'), LEAF, 2); for (const [a, b, ry] of [[0, -3.56, Math.PI], [-3.56, 0, -Math.PI / 2]]) glass(o, px + a, 21.5, z + b, 4, 4, ry, '#ffe6b0', 1.3); }
    for (let i = 0; i < 60; i++) { const px = -230 + i * 8 + o.r() * 5, h = 3 + o.r() * 8; o.farB.box(px, h / 2 - 1, 180 + o.r() * 20, 7 + o.r() * 6, h, 6, C('#2c3a5e'), C('#3a4468'), KIND.house, o.r() * 9); }
    for (let i = 0; i < 13; i++) { const px = 96 + i * 11, y = 14 + Math.abs(((i % 6) / 6) * 2 - 1) * 14; o.farB.box(px, 13, 130 - i * 3, 12, 1, 3, C('#5a6c98'), C('#3a4a74'), LEAF, 1, 0.26); o.farB.box(px, y / 2 + 6, 130 - i * 3, 0.8, y, 0.8, C('#5a6c98'), C('#3a4a74'), LEAF, 1); o.bulbs.push([px, y + 13.4, 130 - i * 3]); }
  },
  near(o0) {
    const o = moved(o0), lit = [], write = [], G = { lit: 0.36 };
    for (const q of [1, -1]) {
      const f = (along, at, s, a, b, ...e) => (along ? rows(o, true, at * q, s * q, a, b, ...e) : rows(o, false, at, s, ...(q > 0 ? [a, b] : [-b, -a]), ...e)), A = (x, z, ry, w, l) => lit.push([x * q, z, Math.abs(Math.cos(ry)) > 0.5 ? ry : ry * q, w, l]);
      // fronts across Saint-Paul, the houses at both ends, and what stands on the four corners
      for (const [x0, x1, n, sh] of [[0.3, 9, 2, 0], [9, 20, 3, '#33507c'], [20, 31, 2, 0], [31, 40, 3, '#33507c']]) f(false, N0, 1, x0, x1, 5.1, n, { ...G, shut: sh });
      for (const [z0, z1, n] of [[N0 + 0.5, -8, 2], [-8, 6, 3], [6, Q1 - 0.5, 2]]) f(true, EDGE, -1, z0, z1, 5.1, n, G);
      f(false, N1, -1, 2, 15.3, 5, 2, G); f(false, -6, 1, 2, 9.8, 5.2, 2, G); f(true, 15.5, 1, N1, -6.4, 5, 2, { ...G, step: 3.2 }); f(true, 1.75, -1, N1, -6.4, 5, 2, { ...G, step: 3.2 });
      for (const [x0, x1, z0, z1] of [[1.75, 15.5, 2, Q0], [18.5, END, N1, -5.2], [18.5, END, -1, Q0]]) { f(false, z1, 1, x0, x1, 8, 1, G); f(false, z0, -1, x0, x1, 8, 1, G); f(true, x1, 1, z0, z1, 8, 1, G); f(true, x0, -1, z0, z1, 8, 1, G); }
      // shops in the shut houses
      for (const [x, w, l] of [[2.6, 1.5, 1], [5, 1.5, 0], [7.3, 1.5, 1], [15.2, 1.5, 1], [17.6, 1.5, 2], [24, 1.6, 0], [26.4, 1.6, 1], [28.8, 1.6, 1], [36.4, 1.6, 2], [38.7, 1.5, 0]]) A(x, N0, 0, w, l); for (const [z, l] of [[-19, 1], [-9.8, 0], [-6, 1], [1.6, 1], [7.4, 0], [11.8, 2], [14.4, 1], [17.4, 1]]) A(EDGE, z, -Math.PI / 2, 1.5, l);
      // ledges between the storeys, roofs, chimneys
      for (const [x0, x1, z0, z1] of [[1.75, 15.5, N1, -6], [1.75, 15.5, 2, Q0], [18.5, END, N1, -5.2], [18.5, END, -1, Q0]]) { const y = F - 0.14; for (const [z, s] of [[z0, -1], [z1, 1]]) wall(o, (x0 + x1) / 2 * q, y, z + s * 0.06, x1 - x0 + 0.24, 0.18, 0.12, FRAME); for (const [x, s] of [[x0, -1], [x1, 1]]) wall(o, (x + s * 0.06) * q, y, (z0 + z1) / 2, 0.12, 0.18, z1 - z0, FRAME); }
      for (const [x0, x1, h] of [[0, 9, 11], [9, 20, 13.4], [20, 31, 10.4], [31, 42, 12.6]]) { wall(o, (x0 + x1) / 2 * q, 3.75, N0 + 0.07, x1 - x0, 0.22, 0.16, FRAME); wall(o, (x0 + x1) / 2 * q, h - 0.1, N0 + 0.12, x1 - x0, 0.34, 0.26, FRAME); const e = q > 0 ? [x0, x1] : [-x1, -x0]; roof(o, ...e, -36, N0, h, 3.6); }
      for (const [x0, x1, z0, z1, h, a] of [[1.75, 15.5, N1, -6, 10.6, 1], [1.75, 15.5, 2, Q0, 9.6, 1], [18.5, END, N1, -5.2, 11, 1], [18.5, END, -1, Q0, 10.4, 0]]) { const e = q > 0 ? [x0, x1] : [-x1, -x0]; roof(o, ...e, z0, z1, h, 3.2, !!a); wall(o, (x0 + 1.4) * q, h + 1.8, (z0 + z1) / 2 + 2, 1.1, 3.8, 0.9, 1, 1, KIND.brick); wall(o, (x1 - 1.4) * q, h + 1.8, (z0 + z1) / 2 - 2, 1.1, 3.8, 0.9, 1, 1, KIND.brick); }
      // awnings over the open windows, stone round the doors you can use
      awning(o, 5.9 * q, 2.95, N1, 5.6, -1, '#2c8a72'); awning(o, 22.9 * q, 2.95, N1, 5.4, -1, '#2f4a7c'); awning(o, 7 * q, 2.95, Q0, 5.8, 1, '#2c8a72'); awning(o, 16.4 * q, 3.3, N0, 4.4, 1, '#2c8a72'); awning(o, 27.6 * q, 3.4, N0, 5, 1, '#2f4a7c');
      const door = (along, at, s, u, y, w, h) => { for (const e of [-1, 1]) along ? wall(o, (at + s * 0.05) * q, y + h / 2, u + e * (w / 2 + 0.1), 0.14, h, 0.2, FRAME) : wall(o, (u + e * (w / 2 + 0.1)) * q, y + h / 2, at + s * 0.05, 0.2, h, 0.14, FRAME); along ? wall(o, (at + s * 0.05) * q, y + h + 0.12, u, 0.18, 0.24, w + 0.5, FRAME) : wall(o, u * q, y + h + 0.12, at + s * 0.05, w + 0.5, 0.24, 0.18, FRAME); };
      for (const d of [[false, N1, -1, 11.6, 0, 2, 2.4], [false, N1, -1, 29, 0, 2, 2.4], [false, -6, 1, 3.1, 0, 2, 2.3], [true, 15.5, 1, -11, 0, 2, 2.3], [false, Q0, 1, 11.8, 0, 2, 2.4], [false, 2, -1, 7.6, 0, 2, 2.3], [true, 15.5, 1, 7, 0, 2, 2.3], [true, END, 1, -11, 0, 2, 2.3], [false, -5.2, 1, 31.4, 0, 2, 2.3], [false, Q0, 1, 29.4, 0, 2.4, 2.5], [true, END, 1, 3, 0, 2, 2.3], [true, 18.5, -1, 8, 0, 2, 2.3], [false, -1, -1, 31.4, 0, 2, 2.3], [false, Q0, 1, 26, F, 2, 2.25], [true, 10, -1, 0.4, 0, 2.4, 2.8], [true, 15.5, 1, 0.4, 0, 2.4, 2.8]]) door(...d);
      const win = (along, at, s, u, y, w, h) => { along ? (wall(o, (at + s * 0.08) * q, y - 0.08, u, 0.24, 0.16, w + 0.4, FRAME), wall(o, (at + s * 0.05) * q, y + h + 0.1, u, 0.16, 0.2, w + 0.4, FRAME)) : (wall(o, u * q, y - 0.08, at + s * 0.08, w + 0.4, 0.16, 0.24, FRAME), wall(o, u * q, y + h + 0.1, at + s * 0.05, w + 0.4, 0.2, 0.16, FRAME)); };
      for (const [u, w] of [[4.2, 1.8], [7.6, 1.8], [21.4, 1.8], [24.4, 1.8]]) win(false, N1, -1, u, 0.95, w, 1.45); for (const u of [21.4, 25.4, 30]) win(false, N1, -1, u, F + 0.8, 1.8, 1.3); for (const [u, w] of [[5.4, 2], [8.6, 1.8], [21.4, 2], [25, 2]]) win(false, Q0, 1, u, 0.95, w, 1.45); for (const u of [5, 8.4, 12, 21, 31]) win(false, Q0, 1, u, F + 0.8, 1.8, 1.3); for (const u of [-13.4, -8.8, 2.6, 8]) win(true, END, 1, u, F + 0.8, 1.8, 1.3); win(true, 15.5, 1, 8, F + 0.8, 1.8, 1.3); win(true, 18.5, -1, 8, F + 0.8, 1.8, 1.3); win(true, 18.5, -1, -13, 0.95, 1.6, 1.35);
      for (const x of [23.2, 28.8]) wall(o, x * q, F - 0.62, Q0 + 0.5, 0.16, 0.6, 1, FRAME);
      // the van and the cars: wheels, glass, lights
      const wheel = new THREE.CylinderGeometry(0.36, 0.36, 0.2, 14).rotateX(Math.PI / 2), turned = wheel.clone().rotateY(Math.PI / 2), ink = [C('#12121c'), C('#22222e')];
      for (const [x, z] of [[11, -20.95], [21.6, 14.6]]) for (const dx of [-1.4, 1.4]) for (const s of [-1, 1]) o.near.geo(wheel, o.place((x + dx) * q, 0.36, z + s * 0.93), [1, 1, 1], ...ink, LEAF, 1); for (const dz of [-1.4, 1.4]) for (const s of [-1, 1]) o.near.geo(turned, o.place((38.7 + s * 0.93) * q, 0.36, -2.6 + dz), [1, 1, 1], ...ink, LEAF, 1); wheel.dispose(); turned.dispose();
      for (const s of [-1, 1]) { wall(o, 21.6 * q, 1.06, 14.6 + s * 0.965, 2.6, 0.42, 0.03, '#141c30'); wall(o, (38.7 + s * 0.965) * q, 1.06, -2.6, 0.03, 0.42, 2.6, '#141c30'); wall(o, 12 * q, 1.62, -20.95 + s * 0.965, 1.3, 0.56, 0.03, '#141c30'); for (const e of [-0.62, 0.62]) { const col = s > 0 ? '#ffe9c0' : '#ff4030'; glass(o, (21.6 + s * 2.215) * q, 0.68, 14.6 + e, 0.34, 0.16, s * q * Math.PI / 2, col, 1.3); glass(o, (38.7 + e) * q, 0.68, -2.6 + s * 2.215, 0.34, 0.16, s > 0 ? 0 : Math.PI, col, 1.3); glass(o, (11 + s * 2.215) * q, 0.7, -20.95 + e, 0.3, 0.18, s * q * Math.PI / 2, col, 1.3); } }
      // green in the planters, bollards and a coil of rope on the quay
      for (const [x, z, w, d] of [[5.6, -17.05, 2.7, 0.6], [21, -21.2, 2.7, 0.9], [25.6, 19.4, 3.6, 0.8]]) for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(0.3, 0); o.near.geo(g, o.place((x + (o.r() - 0.5) * w) * q, 1.02, z + (o.r() - 0.5) * d, 0, o.r() * 3, 0, 1, 0.7, 1), [1, 1, 1], C(i % 3 ? '#4a7a64' : '#2c8a72'), C('#28483c'), LEAF, 1); g.dispose(); }
      for (const x of [3, 9, 15, 22, 28.6, 35]) { rod(o, x * q, 1.24, Q1 + 0.5, 0.14, 0.18, 0.5, IRON, IRON, 10); rod(o, x * q, 1.5, Q1 + 0.5, 0.21, 0.21, 0.1, IRON, IRON, 10); } { const g = new THREE.TorusGeometry(0.36, 0.09, 6, 16).rotateX(Math.PI / 2); for (const y of [0.09, 0.25]) o.near.geo(g, o.place(14.6 * q, y, 19.9), [1, 1, 1], C('#c0a878'), C('#8a7450'), LEAF, 1); g.dispose(); }
      // the little stage: a piano with its keys, a bass leaning on it, bottles behind the bar
      wall(o, 3.5 * q, 1.14, -14.27, 1.3, 0.06, 0.16, '#f4ecd8'); wall(o, 3.5 * q, 1.19, -14.32, 1.3, 0.03, 0.08, '#12121c'); { const g = new THREE.SphereGeometry(0.34, 10, 8); o.near.geo(g, o.place(5 * q, 0.8, -15.6, 0, 0, 0.12, 1, 1.4, 0.5), [1, 1, 1], C('#a8703c'), C('#6a4020'), LEAF, 1); o.near.geo(g, o.place(5.04 * q, 1.36, -15.6, 0, 0, 0.12, 0.76, 1.1, 0.46), [1, 1, 1], C('#a8703c'), C('#6a4020'), LEAF, 1); g.dispose(); } wall(o, 5.08 * q, 2.02, -15.6, 0.07, 1.1, 0.07, '#4a2c1c'); for (let i = 0; i < 7; i++) rod(o, (7.4 + i * 0.6) * q, 1.25, -7.7, 0.04, 0.05, 0.3, i % 2 ? '#4a8a6c' : '#c8803c', '#4a3020', 6);
      for (const p of [[4.2, 2.7, -14.2], [9.2, 2.6, -8.6], [26, 2.7, -10], [26, 2.7, 5], [8.6, 2.7, 7.4], [26, 5.9, -10.8], [26, 5.9, 5.4], [9, 5.9, 7]]) { o.bulbs.push([p[0] * q, p[1], p[2]]); wall(o, p[0] * q, p[1] + 0.24, p[2], 0.03, 0.4, 0.03, IRON); }
      o.string([1.75 * q, 5.6, -8], [15.4 * q, 4.7, 1.8], 0.9, 12); o.string([15.6 * q, 5.8, -2], [18.4 * q, 5.8, 2], 0.3, 4); o.string([2 * q, 6.2, N0 + 0.1], [13 * q, 6.2, N1 - 0.1], 0.8, 10); o.string([19 * q, 6, N1 - 0.1], [31 * q, 6, N0 + 0.1], 0.8, 10); o.string([33.6 * q, 6.2, 11], [39.9 * q, 6.2, 5], 0.6, 7);
      const BD = ['#ffe6b0', '#1a2644'], BL = ['#f4f0e4', '#24406e'];
      write.push([q > 0 ? 'LA CHOUETTE BLEUE' : 'LE PIANO DU FOND', 4.6, 6 * q, 3.62, N1 - 0.14, Math.PI, ...BD], [q > 0 ? 'AUBERGE DES TROIS PHARES' : 'AUBERGE DU PETIT MOUSSE', 5, 25 * q, 3.62, N1 - 0.14, Math.PI, ...BD], [q > 0 ? 'VOILES ET CORDAGES' : 'CARTES ET BOUSSOLES', 4.8, 7 * q, 3.62, Q0 + 0.14, 0, ...BD], [q > 0 ? 'ENTREPÔT NO 9' : 'ENTREPÔT NO 6', 5.4, 26 * q, 6.65, Q0 + 0.04, 0, '#ffe6b0'], [q > 0 ? 'TABAC DE MINUIT' : 'LIBRAIRIE DU QUAI', 4, 16.4 * q, 3.72, N0 + 0.18, 0, ...BD], [q > 0 ? 'CHAPEAUX ODETTE' : 'HORLOGER FANAL', 4.2, 27.6 * q, 3.76, N0 + 0.18, 0, ...BD], ['RUE SAINT-PAUL', 1.7, 32.4 * q, 2.86, N1 - 0.04, Math.PI, ...BL], ['RUE DE LA COMMUNE', 1.9, 32.2 * q, 2.86, Q0 + 0.04, 0, ...BL]);
    }
    arches(o, lit); for (const s of [1, -1]) write.push(['JOURNAUX', 1.7, 0, 2.32, -19.3 + s * 0.72, s > 0 ? 0 : Math.PI, '#ffe6b0'], ['PORT 1847', 3, 0, 1.9, 16.4 + s * 1.2, s > 0 ? 0 : Math.PI, '#ffe6b0']); writing(o, write);
    // the news stand, the wagon, the well
    wall(o, 0, 2.7, -19.3, 2.5, 0.16, 2, '#2c8a72'); wall(o, 0, 2.9, -19.3, 1.5, 0.3, 1.1, '#1f6654'); for (const s of [-1, 1]) { glass(o, 0, 1.6, -19.3 + s * 0.72, 1.5, 0.8, s > 0 ? 0 : Math.PI, WARM, 1.2); for (let i = 0; i < 4; i++) wall(o, -0.6 + i * 0.4, 1.45, -19.3 + s * 0.76, 0.3, 0.4, 0.04, ['#f4ecd8', '#2c8a72', '#2f4a7c', '#f4ecd8'][i]); }
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) wall(o, -3.9 + i * 1.3, 1.6, 16.4 + s * 1.13, 0.1, 2.5, 0.08, '#1c2744'); for (const s of [-1, 1]) wall(o, 0, 2.98, 16.4 + s * 0.6, 8.2, 0.14, 1.2, '#33507c'); { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14).rotateX(Math.PI / 2); for (const x of [-3, -1.9, 1.9, 3]) for (const s of [-1, 1]) o.near.geo(g, o.place(x, 0.42, 16.4 + s * 1.16), [1, 1, 1], C('#12121c'), C('#22222e'), LEAF, 1); g.dispose(); }
    { const g = new THREE.CylinderGeometry(1.3, 1.36, 0.85, 24); o.near.geo(g, o.place(0, 0.425, -2), [1.3, 0.42, 1.3], o.pal[0], o.pal2[0], KIND.stone, 1); g.dispose(); rod(o, 0, 0.86, -2, 1.1, 1.1, 0.03, '#2a4878', '#3c5c94', 20); for (const s of [-1, 1]) rod(o, s * 1.05, 1.7, -2, 0.05, 0.05, 1.8, IRON, IRON, 6); wall(o, 0, 2.6, -2, 2.3, 0.08, 0.08, IRON); }
    // a ship in the basin, still loading
    const ship = '#33466e', deck = '#d8d0c0', Z = 34; wall(o, -2, 0.6, Z, 34, 4.4, 6.4, ship, '#24345a'); for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(3.2, 2.4, 4.4, 3, 1).rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2); o.near.geo(g, o.place(-2 + s * 17.6, 0.6, Z, 0, 0, 0, 1.5, 1, 1.14), [1, 1, 1], C(ship), C('#24345a'), LEAF, 2); g.dispose(); } wall(o, -2, 2.86, Z - 3.25, 35, 0.2, 0.14, deck); wall(o, -2, -0.6, Z - 3.22, 34, 0.6, 0.06, '#1f6654'); wall(o, -12, 4.5, Z, 7, 3.4, 5, deck, '#a8a090'); wall(o, -12, 7.2, Z, 4.6, 2, 4, deck, '#a8a090'); rod(o, -9.6, 9.1, Z, 0.8, 0.9, 3.6, '#2c8a72', '#1f6654'); wall(o, 9, 5.5, Z, 0.3, 9, 0.3, IRON); wall(o, -1, 3.7, Z, 8, 1.6, 4, '#5a6c90', '#3c4a6a');
    for (let i = 0; i < 9; i++) glass(o, -16 + i * 3.6, 1.7, Z - 3.24, 0.42, 0.42, Math.PI, WARM, 1.2); for (let i = 0; i < 5; i++) glass(o, -14.6 + i * 1.3, 5, Z - 2.54, 0.7, 0.8, Math.PI, WARM, 1.2); glass(o, -12, 7.4, Z - 2.04, 3.6, 0.8, Math.PI, WARM, 1.2); o.string([-14, 8.4, Z - 1], [9, 9.9, Z], 1.6, 20); o.string([9, 9.9, Z], [17, 3.4, Z], 0.5, 8);
    furnish(o);
    // lamps, last: a glow for each, real light for eight of them
    halos(o, LAMPS.map((l) => lantern(o, l))); o.string([-10, 4.8, -5.8], [10, 4.8, -5.8], 0.6, 16); for (const [x, y, z, i, d] of [[20, 4.2, -17.4, 56, 27], [-20, 4.2, -17.4, 56, 27], [17, 4, 3, 40, 22], [-17, 4, 3, 40, 22], [36.4, 4.4, -9, 60, 30], [-36.4, 4.4, -9, 60, 30], [0, 4.2, -9, 40, 24], [0, 4.2, 4, 34, 20], [26, 2.8, -3.1, 70, 15], [-26, 2.8, -3.1, 70, 15], [8.6, 2.8, -2.2, 60, 15], [-8.6, 2.8, -2.2, 60, 15]]) o.lampAt(x, y, z, '#ffc878', i, d);
  },
};
export default { layout: build(), press, look, sky, floor, dress, sound: nightSound, music: 0 };
