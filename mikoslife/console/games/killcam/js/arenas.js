// The six newer sniper maps. Three are places of our own: a brickworks, a pool with the water out, a museum after closing.
// Three stand in the Old Port of Montréal at real size: street lines, slope and trees come from data/oldport.json, turned so the long side runs north to south.
// Solids and ramps read as in layouts.js. A ninth number on a solid: 1 is there but not drawn (towns.js draws it), 2 is drawn but throws no shadow (ceilings, so rooms stay lit).
import { room } from './solid.js';
import { flatLayout } from './flat650.js';
const P = 'plaster', B = 'board', G = 'brass', K = 'brick', M = 'metal', S = 'stone', W = 'ply', N = 'snow', V = 'bank';

export function kit(half, start) {
  const s = [], r = [], posts = [], parts = [];
  const k = {
    s, r, posts, parts,
    box: (x, z, w, d, h, y = 0, kind = P, c = 0, f = 0) => { s.push([x, z, w, d, h, y, kind, c, f]); },
    // from corner to corner, seen from above
    span: (x0, x1, z0, z1, y0, y1, kind = P, c = 0, f = 0) => { if (x1 - x0 > 0.01 && z1 - z0 > 0.01 && y1 - y0 > 0.01) s.push([(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y1 - y0, y0, kind, c, f]); },
    ramp: (x, z, w, d, h, dir, y = 0, kind = W, c = 4, thin = 0, hid = 0) => { r.push([x, z, w, d, h, dir, V, y, kind, c, thin, hid]); },
    room: (x, z, w, d, h, y, kind, c, open, t = 0.3, roof = 0.3) => { const l = room(x, z, w, d, h, y, kind, c, open, t, roof); if (roof) l[l.length - 1][8] = 2; s.push(...l); },
    // a floor whose top is at y, with a hole [x0, x1, z0, z1] for the stairs
    slab: (x0, x1, z0, z1, y, kind = W, c = 4, hole = null, th = 0.3) => { const b = y - th; if (!hole) { k.span(x0, x1, z0, z1, b, y, kind, c, 2); return; } const [a, e, f, g] = hole; k.span(x0, x1, z0, f, b, y, kind, c, 2); k.span(x0, x1, g, z1, b, y, kind, c, 2); k.span(x0, a, f, g, b, y, kind, c, 2); k.span(e, x1, f, g, b, y, kind, c, 2); },
    // a car: a low block and a cabin, hidden. dressparts.js draws it
    car: (x, z, y = 0, alongX = false) => { for (const [o, l, w, h] of [[0, 4.4, 1.9, 0.92], [-0.35, 2.5, 1.56, 1.42]]) s.push([x + (alongX ? o : 0), z + (alongX ? 0 : o), alongX ? l : w, alongX ? w : l, h + 0.3, y - 0.3, M, 2, 1]); k.cars.push([x, z, y, alongX]); }, cars: [],
    // something round: five boxes that nobody sees inside a drum that towns.js draws
    drum: (x, z, rad, h, y = 0, kind = M, c = 0) => { for (let i = 1; i < 6; i++) { const a = i * Math.PI / 12; s.push([x, z, 2 * rad * Math.cos(a), 2 * rad * Math.sin(a), h, y, kind, c, 1]); } k.drums.push([x, z, rad, h, y, c]); }, drums: [],
    // somewhere to stand and wait. The name is what the check calls it
    post: (name, x, y, z) => { posts.push([x, y, z]); parts.push([name, x, y, z]); }, part: (name, x, y, z) => { parts.push([name, x, y, z]); },
    done: (o = {}) => ({ half, start, autos: k.cars, solids: s, ramps: r, posts, parts, drums: k.drums, tapes: [], couriers: [], far: [], open: true, ...o }),
  };
  return k;
}

// ======== Twin Kilns: an old brickworks. The same half twice, turned about the middle: a round kiln, a kiln house, and one drying shed between them
function kilns() {
  const k = kit(24, [0, 21, 0]), { box, ramp, slab, room, post, part } = k, F = 3.3;
  slab(-3, 3, -8, 8, 3.4, W, 4, null, 0.3);
  for (const q of [1, -1]) {
    const o = (l) => l.map(([s, off, ...e]) => [q > 0 ? s : (s + 2) % 4, off * q, ...e]), b = (x, z, w, d, h, y, kind, c, f) => box(x * q, z * q, w, d, h, y, kind, c, f), u = (x, z, w, d, h, dir, y, kind, c, t) => ramp(x * q, z * q, w, d, h, q > 0 ? dir : (dir + 2) % 4, y, kind, c, t);
    // the shed: posts, racks of drying brick, a way up at each end, a plank to the kiln
    for (const x of [-2.8, 2.8]) for (const z of [2.6, 7.8]) b(x, z, 0.3, 0.3, 3.1, 0, W, 4); for (const x of [-1.5, 1.5]) b(x, 4.6, 0.9, 4, 1.5, 0, K, 1); u(1.5, -11.4, 2.2, 6.8, 3.4, 1, 0, W, 4, 0.25); b(-2.9, -4.4, 0.12, 6.6, 1, 3.4, B, 4); b(0.4, -2.2, 1.6, 1, 1.1, 3.4, K, 0);
    if (q > 0) slab(3, 8.9, -6.8, -5.2, 3.4, W, 4, null, 0.25); else slab(-8.9, -3, 5.2, 6.8, 3.4, W, 4, null, 0.25);
    // the kiln, and the ramp the barrows went up
    k.drum(13 * q, -6 * q, 4.6, 3.6, 0, K, 0); u(13, -13.6, 2.2, 6.6, 3.6, 1, 0, W, 4, 0.25); b(13.6, -5.2, 1.3, 1.3, 1.5, 3.6, K, 1); b(20.4, -20, 2.4, 2.4, 21, 0, K, 0);
    // the kiln house, two floors
    room(-15 * q, -14 * q, 10, 8, 3, 0, K, 1, o([[1, 2.4, 2.2, 0, 2.3], [1, -2, 2.6, 1, 2.2], [0, 1.8, 2.2, 0, 2.3], [3, 3.4, 1.6, 1.2, 2.2], [2, 1.6, 2, 0, 2.3]]), 0.35, 0);
    { const X = [-20, -10], Z = [-18, -10], H = [-17.6, -12.2, -17.6, -15.6]; if (q > 0) slab(...X, ...Z, F, W, 4, H); else slab(10, 20, 10, 18, F, W, 4, [12.2, 17.6, 15.6, 17.6]); }
    u(-15, -16.6, 6, 2, F, 0, 0, W, 4, 0.25); room(-15 * q, -14 * q, 10, 8, 2.6, F, K, 1, o([[1, -2.6, 2.2, 0.9, 2.1], [1, 2.2, 2.2, 0.9, 2.1], [0, 1.4, 2.4, 0.9, 2.1], [2, 1, 2.2, 0.9, 2.1]]), 0.35, 0.3); b(-17.6, -11.4, 2.4, 1, 0.9, F, W, 4); b(-13, -12.6, 1.4, 1, 0.8, 0, W, 4);
    // brick by the pallet, a wagon, a screen
    b(5.6, -19.2, 3.4, 1.3, 1.5, 0, K, 0); b(-5.6, -20, 1.3, 3.4, 1.3, 0, K, 1); b(-6.6, -3, 1.4, 3, 1.3, 0, K, 0); b(6.4, 0.6, 1.4, 1.4, 1.1, 0, K, 1); b(-21, -4, 2.6, 1.3, 1.4, 0, K, 0); b(22.4, -9.6, 1.5, 2.6, 1.2, 0, M, 3); b(-7.4, -11.4, 1.3, 1.3, 1.2, 0, W, 4); b(20.6, -1.8, 0.2, 5, 2, 0, B, 4); b(9, -21.6, 0.2, 4, 2, 0, B, 4); b(-15.4, -21.4, 3, 1.2, 1.2, 0, K, 1);
    b(0, -24, 48.4, 0.4, 2.8, 0, K, 1); b(24, 0, 0.4, 48, 2.8, 0, K, 1);
    const n = q > 0 ? 'North' : 'South'; post(n + ' kiln', 12 * q, 3.6, -8 * q); post(n + ' house, upstairs', -11 * q, F, -11 * q); post(n + ' end of the shed roof', 1.6 * q, 3.4, -6 * q); post(n + ' yard', 2 * q, 0, -21 * q);
    part(n + ' house, ground', -14 * q, 0, -13 * q); part('Behind the ' + n.toLowerCase() + ' kiln', 20 * q, 0, -8 * q); part(n + ' chimney corner', 22 * q, 0, -22.4 * q); part(n + ' house corner', -22 * q, 0, -21.6 * q); part('Under the shed, ' + n.toLowerCase(), 0, 0, -5 * q);
  }
  return k.done();
}

// ======== High Dive: an open-air pool with the water let out. Everything in it can be seen from the top board
function dive() {
  const k = kit(30, [0, 24, 0]), { box, ramp, slab, span, room, post, part } = k, D = 1.6, A = D + 3.2, C = D + 6.4, T = D + 9.6;
  // the deck round the basin, and the ways down into it
  span(-30, -11, -30, 30, 0, D, S, 0); span(11, 30, -30, 30, 0, D, S, 0); span(-11, 11, -30, -20, 0, D, S, 0); span(-11, 11, 14, 30, 0, D, S, 0); ramp(0, 10, 22, 8, D, 1, 0, 'tile', 0); ramp(-9.4, -12, 3.2, 2.4, D, 2, 0, 'tile', 0); ramp(9.4, -5, 3.2, 2.4, D, 0, 0, 'tile', 0);
  // the tower: three boards, one above the other but for the middle one
  ramp(-2, -27, 6, 2, 3.2, 0, D, S, 0, 0.25); slab(0.8, 3.4, -28, -18, A, S, 0, null, 0.3); ramp(-2.2, -24.6, 6, 2, 3.2, 2, A, S, 0, 0.25); slab(-7.8, -5.2, -28, -16.5, C, S, 0, null, 0.3); ramp(-2.2, -27, 6, 2, 3.2, 0, C, S, 0, 0.25); slab(0.8, 3.4, -28, -15, T, S, 0, null, 0.35);
  span(3.4, 3.8, -28.2, -21.6, D, T + 1, S, 1); span(-8.2, -7.8, -28.2, -21.6, D, C + 1, S, 1); box(2.1, -20.6, 0.7, 0.7, 2.9, D, S, 0); span(0.8, 3.4, -28.3, -28, D, T + 1, S, 1); span(-7.8, -5.2, -28.3, -28, D, C + 1, S, 1);
  for (const [y, z0, z1] of [[A, -23, -18.6], [T, -25.6, -15.6]]) box(0.86, (z0 + z1) / 2, 0.1, z1 - z0, 1, y, B, 2); box(3.34, -20, 0.1, 3, 1, A, B, 2); box(3.34, -18.4, 0.1, 6, 1, T, B, 2); box(-5.26, -20, 0.1, 6.6, 1, C, B, 2); box(-7.74, -19.2, 0.1, 4.6, 1, C, B, 2);
  // the changing rooms, cabins down one side, a roof to lie on
  room(-21, -6, 10, 22, 2.8, D, P, 1, [[0, -8, 2.2, 0, 2.3], [0, 0, 2.2, 0, 2.3], [0, 8, 2.2, 0, 2.3], [1, 2, 2, 0, 2.3], [3, 2, 2, 0, 2.3], [0, -4, 3, 1.1, 2.1], [0, 4, 3, 1.1, 2.1], [2, 0, 2, 0, 2.3]], 0.3, 0.3); for (const z of [-14, -10.6, -7.8, -4.2, -1.4, 2]) box(-24.2, z, 2.8, 0.14, 2, D, B, 1); box(-19, -10, 0.8, 3, 0.5, D, W, 4); box(-19, -2, 0.8, 3, 0.5, D, W, 4); ramp(-23.4, 8.1, 2.2, 6.4, 3.1, 3, D, S, 0, 0.25); box(-16.2, -6, 0.12, 14, 0.95, D + 3.1, B, 4); box(-20, -9, 2.4, 1.6, 1.2, D + 3.1, M, 3);
  // the stand: six rows, a roof on four legs, a box for the judges
  for (let i = 0; i < 6; i++) box(19.4 + i * 1.6, -5, 1.62, 24, 0.44 * (i + 1), D, S, i % 2); ramp(22.6, 9.6, 2.2, 5.2, 2.64, 3, D, S, 0, 0.25); slab(20.2, 28.2, 5.4, 7, D + 2.64, S, 0, null, 0.25); for (const z of [-16, 6]) box(28.4, z, 0.5, 0.5, 6.4, D, M, 3); box(24.2, -5, 9, 25, 0.25, D + 6.4, M, 1, 2); box(27.4, -5, 1.2, 5, 1.1, D + 2.64, W, 4); box(23.6, -12, 1.2, 2.4, 1, D + 1.32, W, 4);
  // the way in, with the ticket windows, and the café
  room(12, 22, 12, 7, 3, D, P, 2, [[3, -3.4, 3.6, 1, 2.3], [3, 2.4, 2.2, 0, 2.3], [2, 0, 2.2, 0, 2.3], [1, 0, 2.2, 0, 2.3], [0, 0, 2.2, 0.9, 2.2]], 0.3, 0.3); box(9, 20.4, 4.4, 0.8, 1, D, W, 4); box(15.6, 23, 1.2, 1.2, 0.8, D, W, 4); box(19.2, 20, 2, 2, 1.1, D, W, 4); box(19.2, 22, 2, 2, 2.1, D, W, 4); box(12, 18.4, 12, 0.12, 0.9, D + 3.3, B, 4);
  room(-24, -24.6, 8, 7, 2.8, D, S, 1, [[0, 1, 2, 0, 2.3], [1, -1.6, 2, 0, 2.3], [0, -2, 1.4, 1.2, 2.1]], 0.3, 0.3); box(-25.6, -26, 2.6, 1.6, 1.4, D, M, 2);
  // the small pool, dry as well: a rim to sit behind, a mushroom in the middle
  box(-17, 16.4, 9, 0.6, 0.9, D, 'tile', 1); box(-17, 24.6, 9, 0.6, 0.9, D, 'tile', 1); box(-21.4, 18.6, 0.6, 3.8, 0.9, D, 'tile', 1); box(-12.6, 22.4, 0.6, 3.8, 0.9, D, 'tile', 1); k.drum(-17, 20.5, 0.8, 2.6, D, P, 2);
  // what the workmen left in the basin
  box(5, 0, 2.4, 5, 1.4, 0, M, 2); box(-5, 1.6, 2, 2, 1.3, 0, W, 4); box(-3.6, -8.6, 3.4, 1.4, 1.2, 0, 'tile', 0); box(6.4, -15, 1.4, 3.4, 1.2, 0, 'tile', 1); box(-8.4, -4, 1.4, 1.4, 1, 0, W, 4); slab(-3.4, 0.6, -15.6, -12, 2.2, W, 4, null, 0.2); for (const x of [-3.3, 0.5]) for (const z of [-15.5, -12.1]) box(x, z, 0.14, 0.14, 2, 0, M, 3); ramp(-1.4, -9.8, 1.8, 4.4, 2.2, 3, 0, W, 4, 0.2); box(1.6, -4.4, 1.3, 1.3, 1.1, 0, W, 4);
  // on the deck: loungers in heaps, a lifeguard chair, planters
  for (const [x, z, w, d, h] of [[-13.6, 4, 1.2, 3, 1.1], [13.8, 2, 1.2, 3, 1.1], [14, -16, 1.2, 3.2, 1.2], [-13.4, -20, 3, 1.2, 1.2], [8, -24.6, 3, 1.4, 1.2], [15, -25.4, 1.4, 1.4, 1.3], [4, 17, 3, 1.1, 1.1], [-5, 18, 3, 1.1, 1.1], [-27.6, 14, 1.4, 3, 1.2], [26, 14, 3, 1.3, 1.2], [-4, 27, 3, 1.2, 1.2], [26.4, 24.6, 1.4, 3, 1.3], [-27.4, 25.6, 2, 2, 1.3], [24.6, -24, 3, 3, 1.3], [-14, -26.6, 1.4, 1.4, 1.2]]) box(x, z, w, d, h, D, h > 1.25 ? S : W, h > 1.25 ? 0 : 4);
  for (const [x, z, w, d] of [[0, -30, 60.4, 0.4], [0, 30, 60.4, 0.4], [-30, 0, 0.4, 60], [30, 0, 0.4, 60]]) box(x, z, w, d, 2.6, D, P, 1);
  post('Top board', 2.1, T, -16.6); post('Middle board', -6.5, C, -18); post('Low board', 2.1, A, -19.4); post('Roof of the cabins', -17.4, D + 3.1, -3); post('Top row', 26, D + 2.2, -8); post('Scaffold', -1.4, 2.2, -13); post('Judges', 26, D + 2.2, 3); post('Low rows', 20, D + 0.44, -15);
  part('Deep end', 2, 0, -18); part('Shallow end', 0, 0, 4); part('Changing rooms', -19, D, -5); part('A cabin', -24, D, -9.2); part('Ticket hall', 12, D, 23); part('Pump room', -23, D, -23); part('Small pool', -15, D, 20); part('Foot of the tower', -6.5, D, -23); part('Behind the cabins', -28, D, 0); part('North east corner', 28, D, -28); part('South east corner', 28, D, 28); part('South west corner', -28, D, 28);
  return k.done();
}

// ======== Whale Hall: a museum after closing. One nave 64 m long, a line of doors straight across it, balconies all the way round
function whale() {
  const k = kit(32, [0, 23, 0]), { box, ramp, slab, span, post, part } = k, F = 4.2;
  // a wall along z (or x) with holes in it: [where, width, sill, head]
  const wall = (ax, at, a, b, y, h, open, kind = P, c = 0, t = 0.4) => { const put = (p, q, y0, y1) => ax === 'z' ? span(at - t / 2, at + t / 2, p, q, y0, y1, kind, c) : span(p, q, at - t / 2, at + t / 2, y0, y1, kind, c); let p = a; for (const [o, w, lo, hi] of [...open].sort((m, n) => m[0] - n[0])) { put(p, o - w / 2, y, y + h); if (lo) put(o - w / 2, o + w / 2, y, y + lo); if (hi < h) put(o - w / 2, o + w / 2, y + hi, y + h); p = o + w / 2; } put(p, b, y, y + h); };
  for (const q of [-1, 1]) {
    for (let i = -5; i <= 5; i++) if (i) box(q * 8.2, i * 5.4, 0.9, 0.9, F - 0.3, 0, S, 0);
    // the balcony, and a stair up to it inside each aisle
    if (q > 0) { slab(7.8, 13, -32, 32, F, S, 0, [10.2, 12.7, 12.6, 19.6]); ramp(11.5, 16, 2.2, 8, F, 1, 0, S, 0, 0.3); } else { slab(-13, -7.8, -32, 32, F, S, 0, [-12.7, -10.2, -19.6, -12.6]); ramp(-11.5, -16, 2.2, 8, F, 3, 0, S, 0, 0.3); }
    box(q * 7.9, 0, 0.14, 50, 0.95, F, B, 4);
    wall('z', q * 13, -32, 32, 0, F - 0.3, [[-25, 3, 0, 2.8], [-8.6, 3, 0, 2.8], [0, 3.6, 0, 3], [8.6, 3, 0, 2.8], [25, 3, 0, 2.8]]);
    wall('z', q * 13, -32, 32, F, 3.4, [[-26, 2.6, 0, 2.6], [-17, 3, 0.9, 2.6], [-7, 2.6, 0, 2.6], [0, 3, 0.9, 2.6], [7, 2.6, 0, 2.6], [17, 3, 0.9, 2.6], [26, 2.6, 0, 2.6]]);
    slab(q > 0 ? 13 : -32, q > 0 ? 32 : -13, -32, 32, F, S, 0); wall('x', -2.2, q > 0 ? 13 : -32, q > 0 ? 32 : -13, 0, F - 0.3, [[q * 23, 2.6, 0, 2.6]]); wall('x', 2.2, q > 0 ? 13 : -32, q > 0 ? 32 : -13, 0, F - 0.3, [[q * 18, 2.6, 0, 2.6]]);
    wall('x', q * 2.4, q > 0 ? 13 : -32, q > 0 ? 32 : -13, F, 3, [[q * 17, 2.4, 0, 2.4], [q * 24, 4, 0.9, 2.4]]);
  }
  // the great stair at one end, a bridge across the other
  slab(-7.8, 7.8, -32, -25.6, F, S, 0); ramp(0, -21.6, 5, 8, F, 3, 0, S, 0); for (const x of [-5.2, 5.2]) box(x, -25.65, 5, 0.14, 0.95, F, B, 4); slab(-7.8, 7.8, 27.6, 32, F, S, 0); box(0, 27.7, 15.4, 0.14, 0.95, F, B, 4);
  // the reading room, upstairs in the north east: shelves to look between. The study, south west. The other two corners are roof terraces
  span(13.2, 32, -32, -2.6, F + 3, F + 3.25, W, 4, 2); for (const z of [-28, -23, -18, -13, -8]) { box(18.6, z, 5.4, 0.7, 2.3, F, W, 4); box(27.4, z, 5.4, 0.7, 2.3, F, W, 4); } box(23, -20.5, 1.4, 2.6, 0.8, F, W, 4); box(23, -10.5, 1.4, 2.6, 0.8, F, W, 4);
  span(-32, -13.2, 2.6, 32, F + 3, F + 3.25, W, 4, 2); for (const [x, z, w, d, h] of [[-18, 8, 3.4, 1.4, 0.8], [-26, 8, 3.4, 1.4, 0.8], [-18, 18, 1, 6, 2.2], [-24, 24, 6, 1, 2.2], [-28, 15, 1.4, 3, 0.8]]) box(x, z, w, d, h, F, W, 4);
  for (const [x, z, w, d] of [[-18, -8, 5, 1.6], [-26, -14, 1.6, 6], [-18, -22, 6, 1.6], [-26, -27, 3, 3], [18, 8, 5, 1.6], [26, 14, 1.6, 6], [18, 22, 6, 1.6], [26, 27, 3, 3]]) box(x, z, w, d, 0.95, F, S, 1);
  k.cases = []; // glass: a bullet goes through, a body does not
  // the nave: a desk, benches, cases, the stone the whale's plaque is on
  box(0, 18.6, 5, 1.3, 1.1, 0, W, 4); box(0, 0, 2.6, 2.6, 0.9, 0, S, 1); for (const [x, z] of [[-3.6, -11], [3.6, -6], [-3.6, 6], [3.6, 11]]) { box(x, z, 2.2, 1.2, 0.8, 0, W, 4); box(x, z, 2, 1, 1.1, 0.8, B, 4, 1); k.cases.push([x, z, 2, 1, 1.1, 0.8]); } for (const [x, z] of [[4.6, -15], [-4.6, 13.6], [5.4, 23.6], [-5.4, 23.6]]) box(x, z, 0.8, 2.6, 0.5, 0, W, 4); for (const [x, z] of [[10.6, -20], [-10.6, 20], [10.6, -4.6], [-10.6, 4.6]]) box(x, z, 1.5, 1.5, 1.25, 0, S, 1);
  // north east: stones. south east: birds. north west: the deep. south west: the workshop
  for (const [x, z, r2, h] of [[19, -10, 1.5, 1.3], [27, -9, 1.2, 1.2], [22, -18, 1.9, 1.6], [28, -20, 1.2, 1.3], [18, -26, 1.4, 1.2], [26, -27, 1.6, 1.3]]) box(x, z, r2 * 1.5, r2 * 1.5, h, 0, S, 1);
  for (const [x, z, w, d] of [[18, 10, 1, 5], [23, 10, 1, 5], [28, 10, 1, 5], [18, 21, 1, 6], [23, 21, 1, 6], [28, 21, 1, 6]]) { box(x, z, w, d, 0.7, 0, W, 4); box(x, z, w * 0.9, d * 0.96, 1.9, 0.7, B, 4, 1); k.cases.push([x, z, w * 0.9, d * 0.96, 1.9, 0.7]); }
  for (const [x, z, w, d, h] of [[-19, -10, 5, 1.2, 1.2], [-27, -12, 1.2, 5, 1.2], [-21, -19, 3, 3, 1.4], [-28, -25, 3, 1.2, 1.2], [-18, -27, 1.2, 3, 1.2]]) box(x, z, w, d, h, 0, S, 1);
  for (const [x, z, w, d, h] of [[-18, 9, 4, 1.3, 0.9], [-26, 9, 2.2, 2.2, 1.5], [-28, 18, 1.2, 6, 2.4], [-20, 19, 4, 1.4, 0.9], [-19, 27, 2, 2, 1.2], [-21, 27, 2, 2, 2.1], [-28, 28, 2.2, 2.2, 1.3]]) box(x, z, w, d, h, 0, W, 4);
  k.gems = [[19, -10, 1.5, 1.3], [27, -9, 1.2, 1.2], [22, -18, 1.9, 1.6], [28, -20, 1.2, 1.3], [18, -26, 1.4, 1.2], [26, -27, 1.6, 1.3]];
  for (const [x, z, w, d] of [[0, -32, 64.4, 0.4], [0, 32, 64.4, 0.4], [-32, 0, 0.4, 64], [32, 0, 0.4, 64]]) box(x, z, w, d, F + 3, 0, P, 0);
  post('Great stair', 0, F, -27); post('South bridge', 0, F, 29.4); post('East balcony', 9, F, -3); post('West balcony', -9, F, 3); post('Reading room', 15, F, -20); post('Study', -15, F, 14); post('North terrace', -15, F, -12); post('South terrace', 15, F, 12); post('East window', 30, 0, 0); post('West window', -30, 0, 0);
  part('The nave', 0, 0, 4); part('Stones', 24, 0, -13); part('Birds', 20.5, 0, 16); part('The deep', -23, 0, -15); part('Workshop', -23, 0, 14); part('East aisle', 10, 0, 6); part('West aisle', -10, 0, -6); part('Reading room, far end', 30, F, -30); part('Study, far end', -30, F, 30); part('North terrace, far end', -30, F, -30); part('South terrace, far end', 30, F, 30); part('Under the south bridge', 0, 0, 30); part('Behind the stair', 5, 0, -30);
  return k.done({ gems: k.gems, cases: k.cases });
}

// ======== Place Jacques-Cartier, from Le Royer down to Saint-Paul: 88 m of it, 5.9 m of slope, the houses 35 m apart
export const JAC = { top: 0.5, rise: 5.9, at: (z) => 0.5 + (44 - z) * 5.9 / 88 };
function jacques() {
  const k = kit(44, [0, 34, 0]), { ramp, slab, span, post, part } = k, g = JAC.at;
  ramp(0, 0, 88, 88, JAC.rise, 3, JAC.top, S, 0, 0, 1);
  const on = (x, z, w, d, h, kind = P, c = 0, f = 0) => { const y = g(z + d / 2) - 0.25; k.box(x, z, w, d, g(z) + h - y, y, kind, c, f); }, house = (x0, x1, z0, z1, h, c = 0, y0 = 0) => span(x0, x1, z0, z1, y0, g((z0 + z1) / 2) + h, S, c);
  // the west side, uphill to downhill
  house(-44, -17.5, -44, -28, 17, 0); house(-30, -17.5, -28, -22.9, 13.6, 1); house(-30, -17.5, -20.1, -15, 13.6, 1); house(-30, -17.5, -22.9, -20.1, 13.6 , 1, g(-21.5) + 3);
  const F3 = 7.6; span(-30, -17.5, -15, 6.5, 0, F3, S, 0); k.room(-23.75, -4.25, 12.5, 21.5, 3, F3, S, 0, [[0, -7.6, 2, 0.8, 2.2], [0, -3.6, 2, 0.8, 2.2], [0, 0.4, 2, 0, 2.3], [0, 4.4, 2, 0.8, 2.2], [0, 8.2, 2, 0.8, 2.2], [2, -2, 2, 0, 2.3], [2, 5, 2.4, 0.9, 2.2]], 0.35, 0.3); span(-30, -17.5, -15, 6.5, F3 + 3.3, g(-4) + 13.8, S, 0);
  slab(-17.9, -15.6, -7, -0.6, F3, S, 0, null, 0.25); k.box(-15.7, -3.8, 0.14, 6.4, 1, F3, B, 4); k.box(-24, 0.8, 0.25, 11, 3, F3, P, 1); k.box(-20.6, 3.4, 1.4, 3, 0.8, F3, W, 4); k.box(-20.6, -11, 3, 1.4, 0.8, F3, W, 4); k.box(-28.8, 4.9, 2, 2.4, 0.6, F3, P, 2);
  ramp(-31.2, -1, 2.4, 8, F3 - 3, 3, 3, W, 4, 0.25); slab(-32.4, -30, -8.2, -5, F3, W, 4, null, 0.25);
  house(-39, -30, 3, 6.5, 9, 1); house(-44, -42, 3, 6.5, 9, 1); // the court behind them, and its way into the lane
  // Saint-Amable, five metres wide. Then the corner house: a restaurant, its stairs, its rooms
  span(-34, -17.5, 12, 28.5, 0, 1.8, S, 1); k.room(-25.75, 20.25, 16.5, 16.5, 3.2, 1.8, S, 1, [[0, 4.6, 2, 0, 2.4], [0, 0.4, 3.4, 0.9, 2.4], [0, -4.6, 3, 1.4, 2.5], [1, -4, 2, 0, 2.4], [1, 3, 4, 1, 2.3]], 0.35, 0);
  slab(-34, -17.5, 12, 28.5, 5.3, W, 4, [-33.6, -31.6, 14.6, 20.4]); ramp(-32.6, 18, 2, 7, 3.5, 3, 1.8, W, 4, 0.25);
  k.room(-25.75, 20.25, 16.5, 16.5, 2.8, 5.3, S, 1, [[0, -5, 2.2, 0.8, 2.1], [0, 0, 2.2, 0.8, 2.1], [0, 5, 2.2, 0.8, 2.1], [1, 3, 2.2, 0.8, 2.1], [1, -3, 2.2, 0.8, 2.1], [3, 2, 2.2, 0.8, 2.1]], 0.35, 0.3); span(-34, -17.5, 12, 28.5, 8.4, 14.6, S, 1);
  k.box(-26, 14.4, 5, 0.9, 1.1, 1.8, W, 4); for (const [x, z] of [[-21, 17], [-21, 21.6], [-26, 24]]) k.box(x, z, 1.2, 1.2, 0.8, 1.8, W, 4); k.box(-24, 20, 0.25, 8, 2.8, 5.3, P, 1); k.box(-20.4, 26.4, 2, 2.4, 0.6, 5.3, P, 2); k.box(-28, 25.6, 3, 1, 1.1, 5.3, W, 4);
  house(-44, -34, 12, 28.5, 12, 0); house(-44, -17.5, 37.5, 44, 9.6, 2);
  // the east side: a hotel you can go up in, an arch, a court
  const H0 = 5.4, H1 = 8.9; span(17.5, 32, -33, -20.4, 0, H0, S, 0); k.room(24.75, -26.7, 14.5, 12.6, 3.2, H0, S, 0, [[2, -2.3, 2, 0, 2.4], [2, 2.6, 4, 0.9, 2.4], [0, 1, 2, 0, 2.4]], 0.35, 0);
  slab(17.5, 32, -33, -20.4, H1, W, 4, [22, 28, -32.7, -30.7]); ramp(24.5, -31.7, 7, 2, 3.5, 0, H0, W, 4, 0.25); k.room(24.75, -26.7, 14.5, 12.6, 2.8, H1, S, 0, [[2, -4, 2, 0.8, 2.1], [2, 0, 2, 0.8, 2.1], [2, 4, 2, 0.8, 2.1], [0, 2, 2.4, 0.8, 2.1], [0, -3, 2.4, 0.8, 2.1]], 0.35, 0.3); span(17.5, 32, -33, -20.4, H1 + 3.1, g(-26) + 16, S, 0);
  k.box(22, -22, 4, 1, 1.1, H0, W, 4); k.box(28.6, -23.4, 2, 2.6, 0.6, H1, P, 2); k.box(24.4, -25.8, 0.25, 7, 2.8, H1, P, 1); k.box(20, -22.4, 2, 1.2, 0.8, H1, W, 4);
  house(17.5, 32, -20.4, -17.6, 16, 0, g(-19) + 3.1); house(17.5, 32, -17.6, -3, 16, 0); house(32, 39.6, -35, -33, 9, 1); house(43, 44, -35, -33, 9, 1);
  house(17.5, 26, 0, 7.5, 15, 2); house(17.5, 26, 16.5, 27.5, 15, 2); span(17.5, 26, 7.5, 16.5, 0, 2.6, S, 2); k.room(21.75, 12, 8.5, 9, 3.2, 2.6, S, 2, [[2, -2.6, 2, 0, 2.4], [2, 1.6, 3.4, 0.8, 2.3], [0, 2, 2, 0, 2.4], [0, -2, 2.4, 1, 2.2]], 0.35, 0.3); span(17.5, 26, 7.5, 16.5, 6.1, g(12) + 15, S, 2); k.box(21.6, 12.4, 1, 4, 1.3, 2.6, W, 4);
  house(26, 36, 21, 27.5, 11, 2); house(39, 44, 21, 27.5, 11, 2); house(17.5, 44, 37.5, 44, 14, 0);
  // a scaffold on the top house: it is always being repaired
  slab(-17.4, -15, -42, -30, 8.8, W, 4, null, 0.2); ramp(-16.2, -26.5, 2, 7, 3.9, 3, 4.9, W, 4, 0.2); for (const z of [-41.8, -36, -30.2]) for (const x of [-15.1, -17.2]) on(x, z, 0.12, 0.12, 6.4, M, 3); k.box(-15.05, -37.4, 0.08, 9, 1, 8.8, B, 4); on(-16.2, -36, 1.4, 1.4, 1.3, W, 4);
  // what stands in the square: the trees where they really are, beds, terraces, a stage, a kiosk
  k.trees = [[-6, -30], [6, -30], [-6, -16], [6, -16], [-6, -2], [6, -3], [-5, 12], [6, 13], [-6, 27], [6, 28]]; for (const [x, z] of k.trees) { on(x, z, 2, 2, 0.5, S, 0); on(x, z, 0.5, 0.5, 4, P, 4, 1); }
  on(0, -24, 3, 8, 0.8, S, 0); on(0, -8, 3, 7, 0.8, S, 0); on(0, 21.6, 3, 7, 0.8, S, 0); on(0, 5, 5, 4, 0.7, W, 4); on(12.4, -22.4, 3.2, 3.4, 2.8, P, 2);
  for (const [x, z0, z1] of [[-12.6, 13.6, 26.6], [-12.6, -14, -8.6], [12.6, 15.4, 26.4], [12.6, -16.6, -4.6]]) { const n = Math.round((z1 - z0) / 5.4); for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * (z1 - z0) / n; on(x + (x > 0 ? -2.4 : 2.4), z, 0.12, (z1 - z0) / n - 1.7, 1, B, 4); } on(x, z0, 4.6, 0.12, 1, B, 4); on(x, z1, 4.6, 0.12, 1, B, 4); }
  k.tables = [[-13.6, 16], [-13.6, 20], [-13.6, 24], [-13.6, -11.4], [13.6, 18], [13.6, 22.6], [13.6, -13.6], [13.6, -9.4]]; for (const [x, z] of k.tables) on(x, z, 1.1, 1.1, 0.78, W, 4);
  on(9, 33, 5.2, 2.2, 2.3, M, 1); k.car(-26, 34.6, g(34.6), true); k.car(32, 31.4, g(31.4), true); on(-6, 33.4, 1.6, 1.6, 1.3, W, 4); on(-36, 32, 1.6, 1.6, 1.3, W, 4); on(38, 34.8, 3, 1, 1.1, S, 0); on(0, 40, 6, 0.8, 1.1, S, 0); on(-12, 41, 3, 0.8, 1.1, S, 0); on(12, 41, 3, 0.8, 1.1, S, 0);
  on(-24, 8, 0.14, 1.9, 2, B, 4); on(-31, 10.4, 0.14, 1.9, 2, B, 4); on(-38, 9.3, 1.6, 1.4, 1.3, W, 4); k.car(-35, -14, g(-14)); on(-40, -22, 1.6, 1.6, 1.3, W, 4); on(-41, -4, 2, 2, 1.4, W, 4); on(-37, -24.4, 3, 1, 1.2, S, 0);
  k.car(37, -14, g(-14), true); on(39, -26, 1.6, 1.6, 1.3, W, 4); on(35, -6, 2, 2, 1.3, W, 4); on(34, 8, 2, 4, 1.3, W, 4); on(40, 15, 3, 3, 0.8, S, 0); on(29.6, 16.6, 1.6, 1.6, 1.3, W, 4); k.car(28, -40, g(-40), true); on(38, -38.6, 1.6, 1.6, 1.3, W, 4); on(10, -40.6, 3, 0.9, 1.1, S, 0); on(-8, -39.6, 3, 0.9, 1.1, S, 0);
  // the works that close every street, as they always do
  k.span(-17.5, 44, -44.2, -43.8, 4, g(-44) + 2.6, B, 4); k.span(-17.5, 17.5, 43.8, 44.2, 0, g(44) + 2.4, B, 4); for (const x of [-44, 44]) k.span(x - 0.2, x + 0.2, 28.5, 37.5, 0, g(33) + 2.8, B, 4); k.span(-44.2, -43.8, -28, 3, 0, g(-28) + 3, K, 1); k.span(-44.2, -43.8, 6.5, 12, 0, g(8) + 3, B, 4); k.span(43.8, 44.2, -44, 21, 0, g(-44) + 3, K, 1);
  post('Hotel, upstairs', 19.4, H1, -27.5); post('House over the square', -19.4, F3, -8); post('Restaurant, upstairs', -19.4, 5.3, 21); post('Scaffold', -16.2, 8.8, -38.4); post('Balcony', -16.5, F3, -4); post('Stage', 0, 3.8, 5); post('Terrace, west', -11.6, 2.2, 22); post('Terrace, east', 11.6, 4.2, -11.6); post('Saint-Paul, east', 27, 1.2, 34);
  part('Hotel, ground', 25, H0, -25); part('Restaurant, ground', -23, 1.8, 19); part('Shop', 20, 2.6, 13.6); part('Saint-Amable', -28, 2.8, 9); part('West court', -37, 4.2, -10); part('East court', 37, 5, -21); part('Garden court', 32, 2.9, 12); part('Le Royer', 34, 6, -39); part('Saint-Paul, west', -40, 1.3, 34); part('Top of the square', 0, 6.2, -41); part('Bottom of the square', 6, 0.7, 42); part('House, back room', -27, F3, -2); part('East lane', 24, 3.6, -1.5);
  return k.done({ slope: JAC, trees: k.trees, tables: k.tables });
}

// ======== the Clock Tower quay: the tower and its colonnade, the bathing huts, the beach, the car park, the river on three sides
function clock() {
  const k = kit(44, [4, 38, 0]), { box, ramp, slab, span, post, part } = k;
  // the tower, 45 m of it. Two flights inside, a walk round the foot of the shaft
  k.room(31.8, -22, 9.6, 9.6, 5, 0, S, 0, [[1, 0, 2.4, 0, 3], [2, 0, 2.4, 0, 3], [0, 0, 1.6, 1.2, 3]], 0.6, 0); slab(27, 36.6, -26.8, -17.2, 5.3, S, 0, [34, 36, -23.6, -19.6]);
  ramp(30.8, -25.2, 6.4, 2, 2.65, 0, 0, S, 0, 0.25); box(35, -25.2, 2, 2, 0.25, 2.4, S, 0, 2); ramp(35, -21.9, 2, 4.6, 2.65, 1, 2.65, S, 0, 0.25);
  box(31.8, -26.6, 9.6, 0.4, 1, 5.3, S, 0); box(31.8, -17.4, 9.6, 0.4, 1, 5.3, S, 0); box(36.4, -22, 0.4, 8.8, 1, 5.3, S, 0); box(27.2, -25, 0.4, 3.2, 1, 5.3, S, 0); box(27.2, -19, 0.4, 3.2, 1, 5.3, S, 0); box(31.8, -22, 4, 4, 31, 5.3, S, 0);
  // the colonnade, and the pavilion at its end
  box(18.7, -22, 16.6, 2, 0.5, 3.9, S, 0, 2); for (let x = 12.4; x < 27; x += 2.8) box(x, -22, 0.7, 0.7, 3.9, 0, S, 0); k.room(7.5, -22.4, 6, 6, 4, 0, S, 0, [[1, 0, 2.4, 0, 2.8], [0, 0.4, 2, 0, 2.8], [2, 0, 2, 0, 2.8]], 0.4, 0.4); ramp(7.5, -29.1, 2.4, 7.2, 4.4, 1, 0, S, 0, 0.3); box(7.5, -19.6, 6, 0.3, 0.9, 4.4, S, 0);
  // the huts, in one long row, and the snack bar
  span(-3, -0.4, -29, -20.6, 0, 2.7, W, 1); span(-3, -0.4, -18.4, -10, 0, 2.7, W, 1); box(-1.7, -9, 2, 2, 1.35, 0, W, 4); box(-1.7, -30, 2, 2, 1.35, 0, W, 4); box(-1.7, -19.5, 2.6, 2.4, 0.2, 2.5, W, 4, 2);
  k.room(-15.6, -12.4, 14, 6.4, 3, 0, P, 2, [[1, -3, 4, 1, 2.3], [1, 4, 2, 0, 2.3], [3, 1, 2, 0, 2.3], [0, 0, 2, 0, 2.3]], 0.3, 0.3); box(-17, -11.6, 6, 0.8, 1.05, 0, W, 4); box(-22, -7.9, 2, 2, 1.1, 0, W, 4); box(-24, -8.4, 2, 2, 2.2, 0, W, 4); box(-24, -10.4, 2, 2, 2.6, 0, W, 4);
  // the beach
  slab(-24.5, -20.5, -39, -35, 2.4, W, 4, null, 0.25); for (const x of [-24.3, -20.7]) for (const z of [-38.8, -35.2]) box(x, z, 0.25, 0.25, 2.15, 0, W, 4); ramp(-22.5, -32.6, 2, 4.8, 2.4, 3, 0, W, 4, 0.25); box(-22.5, -38.9, 4, 0.12, 0.95, 2.4, B, 4);
  k.chairs = [[-14, -34], [-9, -37], [-5, -33], [2, -38], [-31, -38], [-36, -33], [-30, -31.5], [14, -38]]; for (const [x, z] of k.chairs) box(x, z, 0.8, 2, 0.35, 0, W, 4); ramp(-39, -39, 8, 4, 1.3, 3, 0, P, 5); ramp(19, -39, 8, 5, 1.4, 3, 0, P, 5); box(-13, -40, 5, 1.8, 0.95, 0, W, 1);
  // two boxes with a bar in them and a deck on top
  k.room(-34, -21, 3, 10, 2.5, 0, M, 1, [[0, -2.4, 4, 1, 2.1], [1, 0, 2, 0, 2.2], [3, 0, 2, 0, 2.2]], 0.16, 0.2); box(-30, -17, 5, 2.7, 2.7, 0, M, 2); ramp(-29.5, -12.7, 2.2, 6, 2.7, 3, 0, W, 4, 0.25); box(-32.5, -22.4, 0.1, 6.4, 0.95, 2.7, B, 4);
  // the car park: two buses, cars, a van with its doors open
  box(-32, 12, 2.7, 12, 3.2, 0, M, 0); box(-21.6, 20, 2.7, 12, 3.2, 0, M, 1); for (const [x, z] of [[-38, 26], [-34, 33], [-26, 36], [-14, 8], [-14, 28]]) k.car(x, z); box(-24, 17, 2, 2, 1.2, 0, W, 4); box(-24, 19, 2, 2, 2.2, 0, W, 4); box(-40, 4, 2, 4, 1.3, 0, S, 0); box(-10, 18, 0.9, 6, 1.1, 0, S, 0); box(-18, 41, 5, 0.9, 1.1, 0, S, 0);
  // a boat on its cradle, a stage, a kiosk, hedges, two rows of trees
  box(16, 4, 11, 3.6, 1.5, 0.9, M, 1); box(14.6, 4, 4.4, 2.2, 1.8, 2.4, P, 0); for (const x of [12, 20]) box(x, 4, 0.5, 3, 0.9, 0, W, 4); ramp(24, 4, 5, 2, 2.4, 2, 0, W, 4, 0.25);
  box(15, 32, 11, 7, 1.1, 0, W, 3); ramp(7.8, 32, 3.4, 2.4, 1.1, 0, 0, W, 4); ramp(22.2, 32, 3.4, 2.4, 1.1, 2, 0, W, 4); box(11, 34, 1.6, 1.6, 1.6, 1.1, M, 3); box(19, 34, 1.6, 1.6, 1.6, 1.1, M, 3); box(15, 35.3, 11, 0.3, 4, 1.1, B, 4); box(27.5, 18, 4, 4, 2.8, 0, P, 2); box(26, 15, 2, 2, 1.3, 0, W, 4);
  box(8, -8, 9, 0.9, 1.2, 0, P, 3); box(22, -9, 8, 0.9, 1.2, 0, P, 3); box(5, 14, 0.9, 7, 1.2, 0, P, 3); box(12, 20, 7, 0.9, 1.2, 0, P, 3); box(33, 34, 6, 0.9, 1.2, 0, P, 3);
  k.trees = [[2, 6], [2, 22], [2, 30], [34, -6], [34, 4], [34, 13], [35, 24], [22, 12], [9, 40], [24, 41], [-7, -2], [-4, 40]]; for (const [x, z] of k.trees) box(x, z, 0.5, 0.5, 4, 0, P, 4, 1);
  box(20, -31, 2, 2, 1.3, 0, S, 0); box(39, -34, 2, 2, 1.3, 0, S, 0); box(39.5, 10, 2, 3, 1.2, 0, S, 0); box(38, 38, 2, 2, 1.4, 0, W, 4); box(-41, -10, 1.6, 1.6, 1.3, 0, W, 4); box(-6, 33, 1.6, 1.6, 1.3, 0, W, 4); box(12, -15, 1.4, 3, 1, 0, S, 0);
  span(43.4, 44.2, -44, 44, 0, 1.05, S, 0); span(-44.2, -43.4, -44, 44, 0, 1.05, S, 0); span(-44, 44, -44.2, -43.4, 0, 1.05, S, 0); span(-44, 44, 43.8, 44.2, 0, 2.6, B, 4);
  post('Clock tower', 28.6, 5.3, -20); post('Colonnade', 18, 4.4, -22); post('Pavilion roof', 7.5, 4.4, -21.5); post('Lifeguard', -22.5, 2.4, -37); post('Bar deck', -34, 2.7, -21); post('Boat', 19.5, 2.4, 4); post('Bus roof', -22, 3.2, 20); post('Snack bar roof', -15.6, 3.3, -12.4); post('Stage', 15, 1.1, 31); post('Hut roof', -1.7, 2.7, -16);
  part('Inside the tower', 31, 0, -21); part('Tower, sea side', 35, 5.3, -18.4); part('Pavilion', 7.5, 0, -22); part('Snack bar', -13, 0, -13.6); part('The bar', -34, 0, -21); part('Beach, west', -40, 0, -36); part('Beach, east', 28, 0, -38); part('River walk', 40.5, 0, -10); part('Car park, corner', -41, 0, 40); part('Lawn', 26, 0, 27); part('Behind the stage', 15, 0, 38); part('Point', 41, 0, -41); part('River walk, south', 40, 0, 30);
  return k.done({ trees: k.trees, chairs: k.chairs });
}

// ======== Silo 5 in January: the frozen lock, the grain wagons, the belt bridge, and under the bins
function silo() {
  const k = kit(48, [0, 40, 0]), { box, ramp, slab, span, post, part } = k, L = 1.4;
  span(-26.5, 48, -48, 48, 0, L, N, 0); span(-48, -41.5, -48, 48, 0, L, N, 0);
  // the lock: 15 m of ice between two walls, a gate at each end you can walk on, a barge that stayed
  for (const z of [-30, 26]) { box(-34, z, 15, 0.9, L, 0, W, 4); box(-34, z, 15.4, 1.7, 0.25, L, W, 4); } box(-34, -31, 15, 0.1, 0.9, L + 0.25, B, 4); box(-34, 27, 15, 0.1, 0.9, L + 0.25, B, 4);
  ramp(-29, -12, 5, 4, L, 0, 0, N, 0); ramp(-39.4, 14, 4.2, 4, L, 2, 0, N, 0); ramp(-29, 38, 5, 4, L, 0, 0, N, 0); ramp(-39.4, -40, 4.2, 4, L, 2, 0, N, 0);
  // on the ice: the barge, what came off it, and three cabins put out for the fishing
  box(-34.6, 3, 5, 17, 1.5, 0, M, 1); box(-34.6, 8, 3.6, 4, 2.1, 1.5, M, 2); box(-34.6, -2, 2, 2, 0.9, 1.5, W, 4); box(-30.7, -1, 1.6, 1.6, 1.2, 0, W, 4); box(-30.7, 0.65, 1.6, 1.6, 1.2, 0, W, 4);
  { const c = [[1, 0, 1.3, 0, 1.85], [3, 0, 1.3, 0, 1.85], [0, 0, 1, 0.95, 1.6], [2, 0, 1, 0.95, 1.6]]; k.room(-33.4, -19, 2.8, 3.4, 2.1, 0, W, 1, c, 0.14, 0.16); k.room(-35.4, 35.6, 2.8, 3.4, 2.1, 0, W, 2, c, 0.14, 0.16); k.room(-37.2, 19.8, 2.8, 3.4, 2.1, 0, W, 5, c, 0.14, 0.16); k.room(-32.6, -40.4, 2.8, 3.4, 2.1, 0, W, 2, c, 0.14, 0.16); }
  k.room(-45, -8, 5, 7, 2.6, L, K, 1, [[0, 0, 2, 0, 2.2], [1, 0, 2, 0, 2.2], [0, 2.4, 1.2, 1, 2], [3, 0, 2, 1, 2]], 0.25, 0.3); box(-46.4, -10, 1.4, 1.6, 0.9, L, W, 4); for (const z of [-32, 20, 38]) box(-47, z, 1.5, 4.2, 1.2, L, W, 4);
  // the wagons on the near track: over one, through the next
  box(-4, -22, 3, 13, 3.7, L, M, 1); box(-4, -5, 3, 13, 1, L, M, 3); k.room(-4, -5, 3, 13, 2.5, L + 1, M, 2, [[0, 0, 3.4, 0, 2.2], [2, 0, 3.4, 0, 2.2]], 0.14, 0.25); ramp(-1.2, -5, 2.6, 2.6, 1, 2, L, W, 4); ramp(-6.8, -5, 2.6, 2.6, 1, 0, L, W, 4); box(-4, 12, 3, 13, 3.7, L, M, 1); ramp(-4, 22.2, 2.2, 7.4, 3.7, 3, L, W, 4, 0.25); box(-3.6, -27, 1.2, 1.2, 1.1, L + 3.7, W, 4); slab(-4.9, -3.1, -15.8, -11.3, L + 3.7, W, 4, null, 0.14); slab(-4.9, -3.1, 1.3, 5.7, L + 3.7, W, 4, null, 0.14);
  // the hoppers on the far track
  box(20, 24, 3, 11, 3.8, L, M, 0); box(20, 38, 3, 11, 3.8, L, M, 3); box(20, -30, 3, 11, 3.8, L, M, 0); box(20, -17.4, 3, 9, 3.8, L, M, 3);
  // the transfer tower, two flights, and the belt bridge to the bins
  const T = 6.8; k.room(9.5, 2, 8, 8, 5.1, L, S, 3, [[2, 1, 2.2, 0, 2.6], [1, -1.6, 2.2, 0, 2.6], [3, 2, 1.8, 1.4, 2.8]], 0.3, 0); slab(5.5, 13.5, -2, 6, T, S, 3, [11, 13.4, 0.4, 4.2]);
  ramp(8.5, -0.7, 5.4, 2, 2.7, 0, L, M, 3, 0.25); box(12.2, -0.7, 2, 2, 0.25, L + 2.45, M, 3, 2); ramp(12.2, 2.25, 2, 3.9, 2.7, 1, L + 2.7, M, 3, 0.25);
  k.room(9.5, 2, 8, 8, 2.6, T, S, 3, [[0, -2.2, 2.2, 0, 2.3], [2, 0, 3, 0.9, 2.1], [1, 0, 3, 0.9, 2.1], [3, -1, 3, 0.9, 2.1]], 0.3, 0.3); box(24.05, -0.2, 21.1, 3, 0.3, T - 0.3, M, 3, 2); k.room(24.05, -0.2, 21.1, 3, 2.4, T, M, 1, [[0, 0, 2.6, 0, 2.3], [2, 0, 2.6, 0, 2.3], [1, -6, 5, 0.95, 1.8], [1, 0.4, 5, 0.95, 1.8], [1, 7, 5, 0.95, 1.8], [3, -6, 5, 0.95, 1.8], [3, 0.4, 5, 0.95, 1.8], [3, 7, 5, 0.95, 1.8]], 0.14, 0.2); for (const x of [17, 26]) box(x, -0.2, 0.6, 2.4, 5.1, L, M, 3);
  // under the bins: one hall 82 m long, and the gallery over it
  const door = [-34, -12, 12, 34], wind = [-23, 0, 23]; k.room(41.3, 7, 13.4, 82, 5.1, L, S, 0, [...door.map((z) => [2, z, 3.4, 0, 3.4]), ...wind.map((z) => [2, z, 6, 1.1, 3.2]), [3, 0, 4, 0, 3.4]], 0.5, 0);
  slab(34.6, 48, -34, 48, T, S, 0, [45, 47.5, -18, -11]); { const l = k.s.splice(-4); for (const q of l) if (q[1] - q[3] / 2 > -12 && q[3] > 20) { const x0 = q[0] - q[2] / 2, x1 = q[0] + q[2] / 2, z0 = q[1] - q[3] / 2, z1 = q[1] + q[3] / 2; slab(x0, x1, z0, z1, T, S, 0, [45, 47.5, 24, 31]); } else k.s.push(q); }
  ramp(46.25, -16, 2.4, 10, 5.4, 1, L, M, 3, 0.25); ramp(46.25, 29, 2.4, 10, 5.4, 3, L, M, 3, 0.25);
  // pillars down both sides, and between them the belt the grain fell on
  for (const x of [37.8, 44.4]) for (const z of [-23, -16, -9, 0, 8, 15, 23.5, 30, 36.5]) box(x, z, 1, 1, 5.1, L, S, 0); for (const [z, l] of [[-14, 14], [10, 14], [31, 12]]) box(41.1, z, 1.5, l, 0.95, L, M, 3); for (const [z, d] of [[-29, 1.8], [-2, 1.8], [5, 3], [42, 2]]) box(47 - 0.1, z, 1.6, d, 1.3, L, W, 4); box(35.8, 11.6, 1.4, 3, 1.3, L, W, 4);
  k.room(41.3, 7, 13.4, 82, 3, T, S, 0, [[2, -7.2, 2.6, 0, 2.4], ...[-36, -30, -24, -18, -12.6, -1.6, 4, 10, 16, 22, 28, 34].map((z) => [2, z, 2.6, 0.9, 2.2]), [3, 0, 3, 0.9, 2.2]], 0.5, 0); for (const x of [37.8, 44.4]) for (const z of [-24, -8, 8, 21, 40]) box(x, z, 1, 1, 3, T, S, 0); for (const [z, l] of [[-12, 10], [14, 14], [33, 10]]) box(41.1, z, 1.4, l, 0.95, T, M, 3); box(46.8, -28, 1.8, 1.8, 1.2, T, W, 4); box(46.8, 2, 1.6, 3, 1.2, T, W, 4); box(46.8, 38, 1.8, 1.8, 1.2, T, W, 4);
  span(34.6, 48, -34, 48, 9.8, 44, S, 0, 1);
  // the yard. Snow is ploughed up against the fences; the road runs past the weigh hut between two rows of barriers
  for (const [x, z, w, d, h] of [[-15.6, -42.6, 8, 4, 1.6], [9, -42.6, 9, 4, 1.6], [-16.4, 42.6, 8, 4, 1.6]]) { ramp(x, z - d * 0.62, w, d, h, 1, L, N, 0); box(x, z, w, d * 0.24, h, L, N, 0); ramp(x, z + d * 0.62, w, d, h, 3, L, N, 0); }
  k.room(-20, -12, 4.4, 5.4, 2.6, L, W, 2, [[0, 0, 2, 0, 2.2], [2, 1, 1.8, 0, 2.2], [1, 0, 2, 1, 2]], 0.22, 0.3); box(-20, -8.55, 2.4, 1.4, 1.2, L, W, 4); for (const z of [2, 17, 32]) box(-18.6, z, 0.6, 7.2, 0.95, L, S, 0);
  // sleepers for the track, stacked beside it
  for (const [x, z] of [[-9, -30], [-9, 26], [16, 15], [24.4, -40]]) box(x, z, 1.5, 5, 1.2, L, W, 4);
  // the lorry being loaded, its boxes, two containers with a plank up, cable on drums
  box(8, 27, 2.6, 7, 3, L, M, 2); box(8, 21.9, 2.4, 2.4, 2.1, L, M, 0); box(7.1, 32.4, 1.6, 1.6, 1.3, L, W, 4); box(8.75, 32.4, 1.6, 1.6, 1.3, L, W, 4); box(4.65, -0.9, 1.6, 1.6, 1.3, L, W, 4); box(14.35, 4.9, 1.6, 1.6, 1.3, L, W, 4);
  box(11, -24, 2.4, 6, 2.6, L, M, 1); ramp(11, -18, 2.2, 6, 2.6, 3, L, W, 4, 0.25); box(13.44, -26.4, 2.4, 6, 2.6, L, M, 2); for (const z of [38, 40.1]) box(2.2, z, 1.3, 1.9, 1.9, L, W, 4, 1);
  // in front of the silo doors: a barrier to come out behind, sacks on pallets, a lorry waiting its turn
  for (const z of [-5, 41]) box(30.2, z, 0.6, 5, 0.95, L, S, 0); box(29, -38, 5, 0.6, 0.95, L, S, 0); for (const z of [-24, 9]) for (const x of [26.6, 28.7]) { box(x, z, 2, 1.8, 0.16, L, W, 4); box(x, z, 1.86, 1.66, 1.14, L + 0.16, P, 0); } box(30.6, 31, 2.6, 7, 3, L, M, 1); box(30.6, 25.9, 2.4, 2.4, 2.1, L, M, 0);
  span(-26.5, 48, -48.2, -47.8, 0, L + 2.4, B, 4); span(-26.5, 34.6, 47.8, 48.2, 0, L + 2.4, B, 4); span(-48, -41.5, -48.2, -47.8, 0, L + 2.4, B, 4); span(-48, -41.5, 47.8, 48.2, 0, L + 2.4, B, 4); span(-48.2, -47.8, -48, 48, 0, L + 2.2, K, 1); span(-41.5, -26.5, -48.2, -47.8, 0, 2.6, S, 0); span(-41.5, -26.5, 47.8, 48.2, 0, 2.6, S, 0); span(47.8, 48.2, -48, -34, 0, L + 2.4, B, 4);
  post('Gallery, north', 36.6, T, -28); post('Gallery, south', 36.6, T, 20); post('Belt bridge', 24, T, -0.2); post('Transfer tower', 7, T, 4); post('Wagon roof', -4, L + 3.7, 12); post('Barge', -34.6, 1.5, -4); post('North gate', -34, L + 0.25, -30); post('Red box roof', 11, L + 2.6, -24); post('South gate', -34, L + 0.25, 26); post('Hut door', -20, L, -12);
  part('Under the bins, north', 41, L, -31.4); part('Under the bins, middle', 41, L, 1); part('Under the bins, south', 38, L, 45); part('Gallery, far end', 43, T, 45); part('Inside the wagon', -4, L + 1, -5); part('Transfer tower, ground', 7, L, 3.6); part('Lock house', -45, L, -7); part('On the ice, north', -36, 0, -44); part('On the ice, south', -34, 0, 43); part('Far bank', -46, L, 42); part('North yard', 40, L, -44); part('South yard', 14, L, 45); part('Between the tracks', 14, L, 30);
  return k.done({ winter: true });
}

export const ARENAS = { kilns: kilns(), dive: dive(), whale: whale(), jacques: jacques(), clock: clock(), silo: silo(), flat: flatLayout() };
