// Walled City: the tightest place in the game. Three storeys of alleys two metres wide, a roof on top, and one light well down through all of it.
// The plan is drawn below, a letter a metre. Only the north half is drawn: the south half is the same one turned about the middle, so neither end is better.
// Nearly nothing here is a real lamp. The light of every tube is worked out once, when the place is built, into a small block of colour that the walls read from (bake).
import * as THREE from 'three';
import { kit } from './arenas.js';
import { band } from './places.js';
import { KIND, Builder, paintMaterial, brush } from './surf.js';
import { BOXES, CARVE, solidAt, inRoom } from './walled_shapes.js';
import { rooms } from './walled_rooms.js';

const TAU = Math.PI * 2, C = (c) => new THREE.Color(c), LEAF = KIND.leaf, H = 18, N = 36, F = 3.2, CEIL = 2.95, HEAD = 2.3, SILL = 0.9;
// # wall. floor D doorway W window to jump through t table R the foot of a stair (solid) h hole x the light well b bridge over it s the shrine
// on the roof: p parapet T tank = something low H hut wall i inside a hut
const PLAN = [
  [
    '####################################',
    '#...............RRRRR..............#',
    '#...............RRRRR..............#',
    '##DD##WWWW###..#######WWW##..####..#',
    '#...tt......D..#.tt.......D..####..#',
    '#...........D..#..........D..####..#',
    '#...........#..#..........#..####..#',
    '#DD##WWW#DD##..##WWWW##DD##..####..#',
    '#..................................#',
    '#..................................#',
    '#..##########..#WWWW####..#######..#',
    '#..##########..#....####..#######..#',
    '#..##########..#WWWW####..#######..#',
    '#.........................#######..#',
    '#.........................#######..#',
    '#..##########..........##########..#',
    '#....RRRRR###..........D........D..#',
    '#....RRRRR###....ss....D........D..#',
  ], [
    '####################################',
    '#................hhhh..............#',
    '#................hhhh..............#',
    '#..#WWW##DD##..######..##DD#WWWW#..#',
    '#RR#..t.....#..#....#..#......t.D..#',
    '#RR#........D..D....D..D........D..#',
    '#RR#........D..D....D..D........#..#',
    '#RR##DD#WWWW#..######..#WWW##DD##..#',
    '#RR#.............hh................#',
    '####.............hh................#',
    '####..##WWW##..######..######..##..#',
    '####..##...##..######..######..##..#',
    '####..##WWW##..######..######..##..#',
    '#..............................##..#',
    '#..............................##..#',
    '#.....#######..xxxxxx..#######.....#',
    '#.....hhhh.....xxxxxx...RRRRR......#',
    '#.....hhhh.....bbbbbb...RRRRR......#',
  ], [
    '####################################',
    '#.....RRRRR........................#',
    '#.....RRRRR........................#',
    '#..#DD###########..#DD#WWWW#DD###..#',
    '#..D..t...t...t.D..D............#..#',
    '#hhD............D..D............D..#',
    '#hh#............#..#..t.....t...D..#',
    '#hh##WWWW##DD####..##DD##WWWW####..#',
    '#hh......................hh........#',
    '#........................hh........#',
    '#..######..#WWWW#..######..######RR#',
    '#..######..#....#..######..######RR#',
    '#..######..#WWWW#..######..######RR#',
    '#............................####RR#',
    '#............................####RR#',
    '#..##########..xxbbxx..##########..#',
    '#..D........D..xxbbxx....hhhh......#',
    '#..D........D..xxbbxx....hhhh......#',
  ], [
    'pppppppppppppppppppppppppppppppppppp',
    'p......hhhh........................p',
    'p......hhhh........................p',
    'p.....................HHDDHHHH.....p',
    'p..TT......====.......HiiiiiiD.....p',
    'p..TT.................DiiiiiiD.....p',
    'p..............TT.....DiiiiiiH.....p',
    'p..............TT.....HHHDDHHH.....p',
    'p.........hhhhhh...................p',
    'p.........hhhhhh...................p',
    'p....====....................TT..hhp',
    'p............................TT..hhp',
    'p.....TT.......======............hhp',
    'p.....TT.........................hhp',
    'p..................................p',
    'p..............xxxxxx..............p',
    'p.......hh.....xxxxxx.....====.....p',
    'p.......hh.....xxxxxx..............p',
  ],
].map((half) => [...half, ...half.map((r) => [...r].reverse().join('')).reverse()]);
// what walled_shapes.js builds in its own way is open floor here
for (const [l, x0, x1, z0, z1] of CARVE) for (let r = z0 + H; r < z1 + H; r++) PLAN[l][r] = PLAN[l][r].slice(0, x0 + H) + '.'.repeat(x1 - x0) + PLAN[l][r].slice(x1 + H);
const at = (l, c, r) => (c < 0 || r < 0 || c >= N || r >= N ? (l > 2 ? 'p' : '#') : PLAN[l][r][c]);
// stairs: [storey, columns, rows, which way is up]. Their other halves are turned like the rest
const STAIRS = [[0, 16, 20, 1, 2, 0], [0, 5, 9, 16, 17, 0], [1, 1, 2, 4, 8, 1], [1, 24, 28, 16, 17, 0], [2, 33, 34, 10, 14, 3], [2, 6, 10, 1, 2, 0]].flatMap((q) => [q, [q[0], N - 1 - q[2], N - 1 - q[1], N - 1 - q[4], N - 1 - q[3], (q[5] + 2) % 4]]);

// ---- letters into boxes. Walls are a hand slimmer than their squares on every open side, so a two metre alley is 2.2 m wide
const CUT = [0, 0.1, 0.9, 1];
const slim = (l, is) => { const M = 3 * N, m = new Uint8Array(M * M), on = (c, r) => is(at(l, c, r)); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { if (!on(c, r)) continue; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const dx = a - 1, dz = b - 1; if ((dx && !on(c + dx, r)) || (dz && !on(c, r + dz)) || (dx && dz && !on(c + dx, r + dz))) continue; m[(r * 3 + b) * M + c * 3 + a] = 1; } } return m; };
const whole = (l, is) => { const m = new Uint8Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (is(at(l, c, r))) m[r * N + c] = 1; return m; };
const edge3 = (i) => Math.floor(i / 3) + CUT[i % 3] - H;
function rects(m, fine = true) { // as few pieces as it goes, long ones first
  const M = fine ? 3 * N : N, e = fine ? edge3 : (i) => i - H, u = m.slice(), out = [], full = (a, b, c, d) => { for (let r = c; r <= d; r++) for (let q = a; q <= b; q++) if (!u[r * M + q]) return false; return true; };
  for (let r = 0; r < M; r++) for (let c = 0; c < M; c++) {
    if (!u[r * M + c]) continue; let a = c; while (a + 1 < M && u[r * M + a + 1]) a++; let b = r; while (b + 1 < M && full(c, a, b + 1, b + 1)) b++; let b2 = r; while (b2 + 1 < M && u[(b2 + 1) * M + c]) b2++; let a2 = c; while (a2 + 1 < M && full(a2 + 1, a2 + 1, r, b2)) a2++;
    const sz = (p, q) => (e(p + 1) - e(c)) * (e(q + 1) - e(r)); if (sz(a2, b2) > sz(a, b)) { a = a2; b = b2; } for (let q = r; q <= b; q++) for (let p = c; p <= a; p++) u[q * M + p] = 0; out.push([e(c), e(a + 1), e(r), e(b + 1)]);
  } return out;
}
const minus = (a, b) => a.map((v, i) => (v && !b[i] ? 1 : 0)), wallish = (c) => c === '#', holes = 'hx';
const PIECES = []; // [x0, x1, z0, z1, y0, y1 to stand on, y1 to look at, what it is, storey]
for (let l = 0; l < 4; l++) {
  const y = l * F, add = (m, y0, y1, seen, what, fine = true) => { for (const q of rects(m, fine)) PIECES.push([...q, y0, y1, seen, what, l]); };
  if (l) add(whole(l, (c) => !holes.includes(c)), y - F + CEIL, y, y, 'slab', false);
  if (l < 3) { const w = slim(l, wallish); add(w, y, y + F, y + CEIL, 'wall'); add(minus(slim(l, (c) => c === '#' || c === 'D'), w), y + HEAD, y + F, y + CEIL, 'head'); add(minus(slim(l, (c) => c === '#' || c === 'W'), w), y, y + SILL, y + SILL, 'sill'); }
  else { add(slim(l, (c) => c === 'p'), y, y + 1.1, y + 1.1, 'parapet'); const h = slim(l, (c) => c === 'H'); add(h, y, y + 2.5, y + 2.5, 'hut'); add(minus(slim(l, (c) => c === 'H' || c === 'D'), h), y + 2.2, y + 2.5, y + 2.5, 'huthead'); add(slim(l, (c) => 'HDi'.includes(c)), y + 2.5, y + 2.7, y + 2.7, 'hutroof'); add(slim(l, (c) => c === 'T'), y, y + 2.4, y + 2.4, 'tank'); add(slim(l, (c) => c === '='), y, y + 1, y + 1, 'low'); }
  add(slim(l, (c) => c === 't'), y, y + 0.8, y + 0.8, 'table'); add(slim(l, (c) => c === 's'), y, y + 1.5, y + 1.5, 'shrine');
}
// the rail round the well
const RAILS = []; for (let l = 1; l < 4; l++) for (const s of [-1, 1]) { if (l !== 2) RAILS.push([l, -1, 1, s * 3.05, 0]); if (l !== 1) RAILS.push([l, -1, 1, s * 3.05, 1]); } // the corners are round: walled_shapes.js

function build() {
  const k = kit(H, [0, 14, 0]), { span, ramp, post, part } = k, kind = { slab: 'stone', wall: 'plaster', head: 'plaster', sill: 'plaster', parapet: 'stone', hut: 'metal', huthead: 'metal', hutroof: 'metal', tank: 'metal', low: 'metal', table: 'ply', shrine: 'stone' };
  for (const [a, b, c, d, y0, y1, , w] of PIECES) span(a, b, c, d, y0, y1, kind[w], 0, 1);
  for (const [x0, x1, z0, z1, y0, y1, sh] of BOXES) span(x0, x1, z0, z1, y0, y1, { zinc: 'metal', rust: 'metal', iron: 'metal', steel: 'metal', cage: 'metal', rail: 'board', boards: 'ply', cherry: 'ply', wire: 'metal', slab: 'stone', ochre: 'brick' }[sh.skin] || 'plaster', 0, 3);
  for (const [l, a, b, v, along] of RAILS) along ? span(v - 0.04, v + 0.04, a, b, l * F, l * F + 0.95, 'board', 4, 1) : span(a, b, v - 0.04, v + 0.04, l * F, l * F + 0.95, 'board', 4, 1);
  for (const [l, a, b, c, d, dir] of STAIRS) ramp((a + b + 1) / 2 - H, (c + d + 1) / 2 - H, b - a + 1 + (dir % 2 ? 0.2 : 0), d - c + 1 + (dir % 2 ? 0 : 0.2), F, dir, l * F, 'stone', 0, 0, 2);
  // washing: over the well, and on the roof
  const wash = (x, z, w, d, h, y, c) => { k.box(x, z, w, d, h, y, 'cloth', c); k.box(-x, -z, w, d, h, y, 'cloth', (c + 1) % 4); }; wash(-10, -9.4, 0.06, 5, 1.5, 3 * F + 0.45, 0); wash(1, -12.6, 5, 0.06, 1.5, 3 * F + 0.45, 1); wash(13.4, -3.4, 0.06, 4.6, 1.5, 3 * F + 0.45, 2); wash(0, -1.6, 5, 0.06, 1.2, 3 * F + 1.5, 3);
  for (const q of [1, -1]) {
    const n = q > 0 ? 'North' : 'South', P = (name, x, l, z) => post(`${n} ${name}`, x * q, l * F, z * q), A = (name, x, l, z) => part(`${n} ${name}`, x * q, l * F, z * q);
    P('slot, end', -4, 1, -15); P('second slot', 4, 1, -12); P('bridge end', -3.6, 1, -0.6); P('middle slot', 0, 2, -15); P('top bridge', 0.4, 2, -2.4); P('stair head', 13.6, 2, -1); P('roof, by the well', -4.4, 3, -4.6); P('roof corner', 14.4, 3, -14.4); P('hut', 8, 3, -12.6); P('long alley', 14, 0, -9); P('kitchen window', -9.4, 0, -12.4);
    A('back lane, west', -14, 0, -16); A('back lane, east', 12, 0, -16); A('kitchen', -13, 0, -12.6); A('ice store', 2.4, 0, -12.6); A('stall', -1.4, 0, -6.5); A('barber', -11, 0, 0.9); A('well floor', 2.2, 0, -2.4); A('outer lane', 16, 0, -4); A('flower workshop', -11, 1, -12); A('lock shop', 0, 1, -12.4); A('tailor', 12, 1, -12.4); A('west pocket', -14.6, 1, -1); A('little stall', -8.5, 1, -6.5); A('back lane upstairs', 8, 1, -16); A('outer lane upstairs', 16, 1, -8);
    A('tile room', -8, 2, -12); A('cage homes', 7, 2, -12.9); A('west lane, top', -16, 2, -6); A('top back lane', 10, 2, -16); A('hall over the stairs', -10, 2, -1); A('roof, west', -12, 3, -3); A('roof, back', 2, 3, -16);
  }
  const S = []; for (const q of [1, -1]) S.push([[-14.5, 0, -16], [-10.5, 0, -16], [8.5, 0, -16], [13.5, 0, -16], [-10, 1, -16], [8, 1, -16], [2, 2, -16], [13, 2, -16]].map(([x, l, z]) => [x * q, l * F, z * q]));
  return k.done({ spawns: S });
}

// ======== whose alley it is: a colour of light and a trade for every corner of every storey
const ZONES = [ // north west, north east, south west, south east, west middle, east middle, the well
  [['#ffa62e', 'bowls'], ['#4cc4ff', 'ice'], ['#c8ffe6', 'teeth'], ['#4dff9a', 'fish'], ['#ff4f74', 'barber'], ['#ffe04a', 'mail'], ['#ff3528', 'bowls']],
  [['#ff45ac', 'flowers'], ['#9a6cff', 'cloth'], ['#34efbe', 'drawers'], ['#ff7f30', 'shoes'], ['#ffc27a', 'keys'], ['#7fb4ff', 'keys'], ['#ffd2a0', 'flowers']],
  [['#38e082', 'tiles'], ['#ffb764', 'cages'], ['#5a9cff', 'wash'], ['#ffd63e', 'clocks'], ['#ff62bc', 'window'], ['#54e8ff', 'window'], ['#ff62bc', 'window']],
  [['#ffb764', 'window'], ['#ffb764', 'window'], ['#ffb764', 'window'], ['#ffb764', 'window'], ['#ffb764', 'window'], ['#ffb764', 'window'], ['#ffb764', 'window']],
];
const zone = (l, x, z) => ZONES[Math.max(0, Math.min(3, l))][Math.abs(x) < 5 && Math.abs(z) < 5 ? 6 : Math.abs(z) < 5 ? (x < 0 ? 4 : 5) : (z < 0 ? 0 : 2) + (x < 0 ? 0 : 1)];
const MOON = new THREE.Vector3(0.5, 0.74, 0.44).normalize();

// is this point inside something
function dense(x, y, z) {
  const l = Math.floor(y / F); if (l > 3 || y < 0) return y < 0; if (solidAt(x, y, z)) return true; const c = Math.floor(x + H), r = Math.floor(z + H), t = y - l * F, k = at(l, c, r);
  if (l < 3) { if (t > CEIL) return !holes.includes(at(l + 1, c, r)); return k === '#' || (k === 'W' && t < SILL) || (k === 'D' && t > HEAD) || (k === 't' && t < 0.8) || (k === 's' && t < 1.5); }
  return (k === 'p' && t < 1.1) || (k === 'T' && t < 2.4) || (k === '=' && t < 1) || (k === 'H' && t < 2.5) || (k === 'D' && t > 2.2 && t < 2.5) || ('HDi'.includes(k) && t > 2.5 && t < 2.7);
}
const LAMPS = []; // [x, y, z, colour, how bright, how far, along x or z]
function lamps(r) {
  const open = (l, c, q) => '.bRt'.includes(at(l, c, q)), roofed = (l, c, q) => !holes.includes(at(l + 1, c, q));
  for (let l = 0; l < 3; l++) { const got = []; for (const gap of [4.6, 3.4]) for (let q = 2; q < N; q++) for (let c = 2; c < N; c++) { // the middle of four open squares, in the middle of the lane
    if (![[c - 1, q - 1], [c, q - 1], [c - 1, q], [c, q]].every(([a, b]) => '.bt'.includes(at(l, a, b)) && roofed(l, a, b))) continue; const x = c - H, z = q - H; if ([1.4, 2.4, 2.8].some((h) => [-0.5, 0, 0.5].some((d) => solidAt(x + d, l * F + h, z) || solidAt(x, l * F + h, z + d)))) continue; let near = 0; for (const g of got) { const d = Math.hypot(g[0] - x, g[1] - z); if (d < gap * 0.72) { near = 9; break; } if (d < gap) { let blocked = false; for (let i = 1; i < 12; i++) if (dense(x + (g[0] - x) * i / 12, l * F + 1.6, z + (g[1] - z) * i / 12)) { blocked = true; break; } if (!blocked) { near = 9; break; } } } if (near) continue;
    const run = (dx, dz) => { let n = 0; while (n < 6 && open(l, c + dx * n, q + dz * n) && open(l, c - 1 - dx * n + (dx ? 0 : 1), q - 1 - dz * n + (dz ? 0 : 1))) n++; return n; }, ax = run(1, 0) >= run(0, 1); got.push([x, z]); LAMPS.push([x, l * F + 2.8, z, zone(l, x, z)[0], 0.9 + r() * 0.35, 5.2 + r() * 0.9, ax ? 0 : 1]);
  } }
  // the shrine, the roof, the huts
  LAMPS.push([0, 1.9, 1.5, '#ff3528', 1.3, 6, 2], [0, 1.9, -1.5, '#ff3528', 1.3, 6, 2]); for (const q of [1, -1]) LAMPS.push([8 * q, 3 * F + 2.2, -12.4 * q, '#ffb764', 1.2, 6, 0], [2.6 * q, 3 * F + 2.3, -5.4 * q, '#ff45ac', 1.1, 6, 2], [-13 * q, 3 * F + 2.3, -12 * q, '#4dff9a', 1.1, 6.4, 2], [14.4 * q, 3 * F + 2.3, -6 * q, '#ff4030', 1, 5.6, 2]);
}
const BX = 72, BY = 33, BZ = 72, SX = N / BX, SY = 0.4; // the block of light: half a metre by 0.4
function bake() {
  const n = BX * BY * BZ, col = new Float32Array(n * 3), way = new Float32Array(n * 4), solid = new Uint8Array(n), sky = new Float32Array(n), id = (i, j, k) => (k * BY + j) * BX + i;
  for (let k = 0; k < BZ; k++) for (let j = 0; j < BY; j++) for (let i = 0; i < BX; i++) { const x = (i + 0.5) * SX - H, y = (j + 0.5) * SY, z = (k + 0.5) * SX - H, q = id(i, j, k); if (dense(x, y, z)) { solid[q] = 1; continue; } let s = 1; for (let t = 0.3; y + MOON.y * t < 13; t += 0.3) if (dense(x + MOON.x * t, y + MOON.y * t, z + MOON.z * t)) { s = 0; break; } sky[q] = s; }
  for (const [lx, ly, lz, c, I, R] of LAMPS) { const K = C(c), lo = (v, s, o) => Math.max(0, Math.floor((v - R + o) / s)), hi = (v, s, o, m) => Math.min(m - 1, Math.ceil((v + R + o) / s));
    for (let k = lo(lz, SX, H); k <= hi(lz, SX, H, BZ); k++) for (let j = lo(ly, SY, 0); j <= hi(ly, SY, 0, BY); j++) for (let i = lo(lx, SX, H); i <= hi(lx, SX, H, BX); i++) {
      const q = id(i, j, k); if (solid[q]) continue; const dx = lx - (i + 0.5) * SX + H, dy = ly - (j + 0.5) * SY, dz = lz - (k + 0.5) * SX + H, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R * R) continue; const d = Math.sqrt(d2), m = Math.ceil(d / 0.28); let no = false; for (let s = 1; s < m; s++) if (dense(lx - dx * s / m, ly - dy * s / m, lz - dz * s / m)) { no = true; break; } if (no) continue;
      const f = 1 - d2 / (R * R), v = I * f * f, w = v / Math.max(0.4, d); col[q * 3] += K.r * v; col[q * 3 + 1] += K.g * v; col[q * 3 + 2] += K.b * v; way[q * 4] += dx * w; way[q * 4 + 1] += dy * w; way[q * 4 + 2] += dz * w; way[q * 4 + 3] += v;
    } }
  // what is inside a wall borrows from next door, so nothing goes dark at the corners
  const a = new Uint8Array(n * 4), b = new Uint8Array(n * 4);
  for (let k = 0; k < BZ; k++) for (let j = 0; j < BY; j++) for (let i = 0; i < BX; i++) { const q = id(i, j, k); let src = [q]; if (solid[q]) { src = []; for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (i + x >= 0 && i + x < BX && k + z >= 0 && k + z < BZ && !solid[id(i + x, j, k + z)]) src.push(id(i + x, j, k + z)); }
    let R = 0, G = 0, Bl = 0, S = 0, X = 0, Y = 0, Z = 0, W = 0; for (const s of src) { R += col[s * 3]; G += col[s * 3 + 1]; Bl += col[s * 3 + 2]; S += sky[s]; X += way[s * 4]; Y += way[s * 4 + 1]; Z += way[s * 4 + 2]; W += way[s * 4 + 3]; } const m = src.length || 1, e = (v) => Math.min(255, Math.sqrt(v / m / 3) * 255); a.set([e(R), e(G), e(Bl), S / m * 255], q * 4); W = W || 1; b.set([(X / W * 0.5 + 0.5) * 255, (Y / W * 0.5 + 0.5) * 255, (Z / W * 0.5 + 0.5) * 255, 255], q * 4); }
  return [a, b].map((d) => { const t = new THREE.Data3DTexture(d, BX, BY, BZ); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; });
}
// the same painted surfaces as everywhere else, but lit from the block instead of from lamps
function cityMaterial(time) {
  const m = paintMaterial(time), old = m.onBeforeCompile, [light, way] = bake();
  m.onBeforeCompile = (s) => {
    old(s); Object.assign(s.uniforms, { uLight: { value: light }, uWay: { value: way }, uMoon: { value: MOON } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n precision highp sampler3D; uniform sampler3D uLight, uWay; uniform vec3 uMoon;').replace('#include <opaque_fragment>', /* glsl */`
      {
        vec3 gn = normalize(vWN), wn = inverseTransformDirection(normal, viewMatrix), q = (vWP + gn * .35 + vec3(18., 0., 18.)) / vec3(36., 13.2, 36.);
        vec4 a = texture(uLight, q); vec3 dir = texture(uWay, q).rgb * 2. - 1., lc = a.rgb * a.rgb * 3. * (.62 + .62 * dot(wn, dir)); lc += vec3(.42, .56, 1.) * a.a * max(0., dot(wn, uMoon)) * .8;
        #if NUM_DIR_LIGHT_SHADOWS > 0
          vec3 sc = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; // people throw a shadow on the floor right under them, never through it
          float sd = sc.z - unpackRGBAToDepth(texture2D(directionalShadowMap[0], sc.xy)), sr = 129.; lc *= 1. - .82 * step(.05 / sr, sd) * step(sd, 2.3 / sr) * step(.5, gn.y);
        #endif
        float k = kcLum(lc), hl = max(lc.r, max(lc.g, lc.b)), ln2 = sin((gl_FragCoord.x + gl_FragCoord.y) * .9 / uHat) * .5 + .5, th2 = mix(.07, .2, ln2), on = smoothstep(th2 - .03, th2 + .03, k), hot = smoothstep(.62, .66, k + (ln2 - .5) * .12);
        vec3 hue = mix(vec3(.62, .7, 1.), lc / max(hl, .001), smoothstep(.0, .03, hl)), tint = mix(vec3(1.), hue, .58), fl2 = kcPress(max(diffuseColor.rgb, vec3(.002)), wn.y) * tint;
        vec3 dk = mix(uInk, fl2, .1) + hue * .008; outgoingLight = mix(dk, fl2, on); outgoingLight = mix(outgoingLight, mix(fl2 * 1.5, tint * .8, .22), hot);
        if (gn.y > .5 && vWP.y < .1) { // water that never dries, on the lowest floor
          float w1 = texture2D(uBrush, vWP.xz * .045 + .13).b, w2 = texture2D(uBrush, vWP.zx * .11).b, pud = smoothstep(.6, .612, w1 * .6 + w2 * .4); float rip = texture2D(uBrush, vWP.xz * vec2(.12, .4) + uTime * .006).g;
          outgoingLight = mix(outgoingLight, mix(uInk, tint, .16 + .7 * smoothstep(.6, .625, rip) * on), pud);
        }
        outgoingLight += totalEmissiveRadiance;
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'kc-walled'; m.addEventListener('dispose', () => { light.dispose(); way.dispose(); }); return m;
}

// ======== pictures and signs, all on one sheet
const TRADES = { bowls: '麵', ice: '冰', teeth: '牙科', fish: '魚蛋', barber: '理髮', mail: '信箱', flowers: '膠花', cloth: '裁縫', drawers: '藥', shoes: '鞋', keys: '鎖', tiles: '麻雀', cages: '茶', wash: '洗衣', clocks: '鐘錶', window: '福' };
const KEYS = Object.keys(TRADES);
function sheet(r) {
  const c = document.createElement('canvas'); c.width = c.height = 2048; const x = c.getContext('2d'), font = (n) => `900 ${n}px "PingFang HK", "PingFang TC", "Hiragino Sans CNS", "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
  const col = {}; ZONES.flat().forEach(([h, k]) => { if (!col[k]) col[k] = h; });
  const dot = (a, b, q, f) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill(); }, bar = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); }, poly = (f, ...p) => { x.fillStyle = f; x.beginPath(); p.forEach(([a, b]) => x.lineTo(a, b)); x.fill(); }, rr = (a, b, w, h, q, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, q); x.fill(); };
  const D = '#14121c', shelf = (n) => { for (let i = 1; i <= n; i++) bar(0, 384 * i / n - 14, 512, 14, D); };
  const PIC = {
    bowls() { bar(0, 0, 512, 384, '#ffb84a'); shelf(2); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const a = 66 + i * 126, b = 178 + j * 192; x.strokeStyle = '#fff0cc'; x.lineWidth = 7; for (let q = -1; q < 2; q++) { x.beginPath(); x.moveTo(a + q * 18, b - 96); x.bezierCurveTo(a + q * 18 + 16, b - 118, a + q * 18 - 16, b - 128, a + q * 18, b - 150); x.stroke(); } x.fillStyle = '#c8281e'; x.beginPath(); x.arc(a, b - 72, 52, 0, Math.PI); x.fill(); bar(a - 22, b - 24, 44, 12, '#c8281e'); bar(a - 52, b - 78, 104, 10, D); } },
    ice() { bar(0, 0, 512, 384, '#8fe0ff'); shelf(2); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const a = 20 + i * 54, b = 36 + j * 192, f = ['#1d6fb8', '#ff5a4a', '#f4fbff', '#2fa86a'][(i * 3 + j) % 4]; rr(a, b + 50, 38, 92, 8, f); bar(a + 12, b + 14, 14, 40, f); bar(a + 10, b + 8, 18, 10, D); bar(a, b + 84, 38, 20, '#f4fbff'); } },
    teeth() { bar(0, 0, 512, 384, '#e4fff4'); for (const [a, b, s] of [[130, 190, 1], [382, 190, 1]]) { x.fillStyle = '#ff6f7c'; x.beginPath(); x.ellipse(a, b, 106 * s, 138 * s, 0, 0, TAU); x.fill(); x.fillStyle = '#7a1826'; x.beginPath(); x.ellipse(a, b, 58, 84, 0, 0, TAU); x.fill(); for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; x.save(); x.translate(a + Math.cos(q) * 70, b + Math.sin(q) * 98); x.rotate(q); rr(-20, -17, 40, 34, 11, '#ffffff'); x.restore(); } } bar(0, 356, 512, 28, D); },
    fish() { bar(0, 0, 512, 384, '#7affb0'); shelf(2); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const a = 90 + i * 166, b = 106 + j * 190; x.fillStyle = i % 2 ? '#ff7a4a' : '#eafff2'; x.beginPath(); x.ellipse(a, b, 58, 27, 0, 0, TAU); x.fill(); poly(i % 2 ? '#ff7a4a' : '#eafff2', [a + 48, b], [a + 82, b - 28], [a + 82, b + 28]); dot(a - 34, b - 6, 6, D); x.strokeStyle = D; x.lineWidth = 4; for (let q = -1; q < 2; q++) { x.beginPath(); x.arc(a + q * 18 - 4, b, 16, -0.9, 0.9); x.stroke(); } } },
    barber() { bar(0, 0, 512, 384, '#ffd2da'); for (const a of [36, 420]) { rr(a, 40, 56, 296, 28, '#ffffff'); x.save(); x.beginPath(); x.roundRect(a, 40, 56, 296, 28); x.clip(); for (let i = -2; i < 12; i++) poly(i % 2 ? '#e0283c' : '#2a5fd0', [a, 40 + i * 32], [a + 56, 8 + i * 32], [a + 56, 26 + i * 32], [a, 58 + i * 32]); x.restore(); } x.strokeStyle = D; x.lineWidth = 16; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(256 - s * 60, 70); x.lineTo(256 + s * 34, 236); x.stroke(); x.beginPath(); x.arc(256 + s * 52, 274, 34, 0, TAU); x.stroke(); } },
    mail() { bar(0, 0, 512, 384, '#4a4632'); for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const a = 8 + i * 72, b = 6 + j * 76; bar(a, b, 64, 66, ['#ffd84a', '#3fa06a', '#e8e2c8', '#d85a3a'][(i * 5 + j * 3) % 4]); bar(a + 12, b + 14, 40, 7, D); dot(a + 32, b + 44, 6, D); if ((i * 3 + j) % 5 === 0) poly('#ffffff', [a + 16, b + 16], [a + 50, b + 16], [a + 44, b - 6], [a + 10, b - 2]); } },
    flowers() { bar(0, 0, 512, 384, '#ffd0ea'); for (let i = 0; i < 26; i++) { const a = 30 + (i * 0.7549 % 1) * 450, b = 44 + (i * 0.5698 % 1) * 270, f = ['#ff2f8a', '#ff7a3a', '#fff4d0', '#9a4cff'][i % 4]; x.strokeStyle = '#2f9a5a'; x.lineWidth = 7; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 8, 384); x.stroke(); for (let q = 0; q < 6; q++) dot(a + Math.cos(q) * 24, b + Math.sin(q) * 24, 17, f); dot(a, b, 13, '#ffe25a'); } bar(0, 350, 512, 34, '#c8281e'); },
    cloth() { bar(0, 0, 512, 384, '#d8c8ff'); shelf(3); const f = ['#6a3ae0', '#ff5a8a', '#2a2448', '#ffd24a', '#4ac8e0', '#f6f0ff']; for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const a = 8 + i * 63, b = 18 + j * 128; bar(a, b, 56, 96, f[(i * 5 + j * 2) % 6]); dot(a + 28, b + 48, 13, '#f6f0ff'); dot(a + 28, b + 48, 5, D); } },
    drawers() { bar(0, 0, 512, 384, '#8a4a2a'); for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) { bar(5 + i * 64, 4 + j * 64, 55, 56, (i + j) % 7 ? '#c87a42' : '#ffcf8a'); dot(32 + i * 64, 42 + j * 64, 6, '#ffe9a0'); bar(20 + i * 64, 14 + j * 64, 25, 14, '#fff4dc'); } },
    shoes() { bar(0, 0, 512, 384, '#ffb070'); shelf(3); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const a = 20 + i * 124, b = 108 + j * 128, f = ['#c8281e', '#2a2448', '#f6f0e0', '#2f8a6a'][(i + j * 2) % 4]; poly(f, [a, b], [a, b - 56], [a + 32, b - 56], [a + 48, b - 30], [a + 92, b - 20], [a + 96, b]); bar(a - 2, b, 100, 7, D); } },
    keys() { bar(0, 0, 512, 384, '#ffe0a8'); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const a = 30 + i * 56, b = 30 + j * 92, f = ['#a8762a', '#5a6478', '#c8281e'][(i + j) % 3]; x.strokeStyle = f; x.lineWidth = 8; x.beginPath(); x.arc(a, b, 12, 0, TAU); x.stroke(); bar(a - 4, b + 12, 8, 46, f); bar(a + 4, b + 36, 11, 7, f); bar(a + 4, b + 49, 11, 7, f); } },
    tiles() { bar(0, 0, 512, 384, '#1f8a56'); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const a = 14 + i * 83, b = 14 + j * 122; rr(a + 5, b + 7, 68, 100, 9, '#0c4a2c'); rr(a, b, 68, 100, 9, '#fff8e4'); const n = (i * 2 + j * 3) % 5 + 1, f = ['#c8281e', '#1f5ab8', '#1f8a56'][(i + j) % 3]; for (let q = 0; q < n; q++) dot(a + 34 + (n > 1 ? (q % 2 ? 15 : -15) : 0), b + 50 + (Math.floor(q / 2) - (Math.ceil(n / 2) - 1) / 2) * 28, n === 1 ? 24 : 11, f); } },
    cages() { bar(0, 0, 512, 384, '#ffc06a'); for (let j = 0; j < 2; j++) { const b = j * 192; bar(0, b + 150, 512, 42, '#5a3420'); rr(24, b + 112, 330, 40, 12, j ? '#c8281e' : '#3a6ab8'); rr(28, b + 92, 84, 40, 14, '#fff4dc'); bar(400, b + 60, 70, 92, '#7a4a2a'); dot(436, b + 44, 22, '#fff4dc'); } for (let i = 0; i < 18; i++) bar(i * 30 + 6, 0, 5, 384, D); for (const b of [4, 96, 186, 288, 376]) bar(0, b, 512, 6, D); },
    clocks() { bar(0, 0, 512, 384, '#ffe27a'); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const a = 66 + i * 126, b = 66 + j * 126, q = 40 + (i * 3 + j) % 3 * 8; dot(a, b, q + 8, ['#c8281e', D, '#8a5a2a', '#1f5ab8'][(i + j) % 4]); dot(a, b, q, '#fffbe8'); x.strokeStyle = D; x.lineWidth = 6; x.beginPath(); x.moveTo(a + Math.cos(i * 2 + j) * q * 0.7, b + Math.sin(i * 2 + j) * q * 0.7); x.lineTo(a, b); x.lineTo(a + Math.cos(i + j * 3) * q * 0.5, b + Math.sin(i + j * 3) * q * 0.5); x.stroke(); } },
    wash() { bar(0, 0, 512, 384, '#cfe4ff'); for (let i = 0; i < 3; i++) { const a = 88 + i * 168; rr(a - 76, 40, 152, 300, 14, '#f6fbff'); bar(a - 76, 40, 152, 54, '#3a6ab8'); dot(a, 214, 62, D); dot(a, 214, 48, '#5a9cff'); x.fillStyle = ['#ff5a8a', '#ffd24a', '#f6fbff'][i]; x.beginPath(); x.arc(a, 222, 38, i, Math.PI + i); x.fill(); dot(a + 48, 66, 11, '#ffd24a'); } bar(0, 352, 512, 32, D); },
    window() { bar(0, 0, 512, 384, '#ffd28a'); poly('#e88a5a', [0, 0], [190, 0], [70, 384], [0, 384]); poly('#e88a5a', [512, 0], [322, 0], [442, 384], [512, 384]); rr(196, 236, 120, 110, 10, '#4a2a2a'); for (let i = 0; i < 5; i++) { x.strokeStyle = '#2f8a5a'; x.lineWidth = 9; x.beginPath(); x.moveTo(256, 240); x.quadraticCurveTo(256 + (i - 2) * 30, 160, 256 + (i - 2) * 52, 130 + Math.abs(i - 2) * 24); x.stroke(); } bar(250, 0, 12, 384, D); bar(0, 120, 512, 10, D); for (const b of [0, 372]) bar(0, b, 512, 12, D); },
  };
  KEYS.forEach((k, i) => { x.save(); x.translate((i % 4) * 512, Math.floor(i / 4) * 384); x.beginPath(); x.rect(0, 0, 512, 384); x.clip(); PIC[k]();
    let g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, 'rgba(255,246,220,.3)'); g.addColorStop(0.3, 'rgba(255,246,220,0)'); g.addColorStop(0.62, 'rgba(24,10,40,0)'); g.addColorStop(1, 'rgba(24,10,40,.5)'); x.fillStyle = g; x.fillRect(0, 0, 512, 384); // lit from the top
    g = x.createRadialGradient(256, 170, 150, 256, 192, 350); g.addColorStop(0, 'rgba(24,10,40,0)'); g.addColorStop(1, 'rgba(24,10,40,.55)'); x.fillStyle = g; x.fillRect(0, 0, 512, 384);
    x.fillStyle = 'rgba(24,10,40,.2)'; for (let b = 0; b < 384; b += 8) for (let a = b % 16 ? 4 : 0; a < 512; a += 8) { const q = Math.max(0, (b - 150) / 234) * 2.6; if (q > 0.4) { x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill(); } }
    poly('rgba(255,255,255,.13)', [60, 0], [150, 0], [-10, 384], [-100, 384]); poly('rgba(255,255,255,.1)', [400, 0], [430, 0], [270, 384], [240, 384]); x.strokeStyle = D; x.lineWidth = 12; x.strokeRect(4, 4, 504, 376); x.restore(); });
  // tall signs in a row, then wide ones
  KEYS.forEach((k, i) => { const s = [...TRADES[k]], a = i * 128, b = 1536, f = col[k], inv = i % 3 === 0; bar(a, b, 128, 256, inv ? f : D); x.strokeStyle = inv ? D : f; x.lineWidth = 7; x.strokeRect(a + 8, b + 8, 112, 240); x.fillStyle = inv ? D : f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(s.length > 1 ? 96 : 104); s.forEach((g, j) => x.fillText(g, a + 64, b + 132 + (j - (s.length - 1) / 2) * 108)); });
  KEYS.forEach((k, i) => { const s = [...TRADES[k]], a = (i % 8) * 256, b = 1792 + Math.floor(i / 8) * 128, f = col[k], inv = i % 2; bar(a, b, 256, 128, inv ? f : D); x.strokeStyle = inv ? D : f; x.lineWidth = 6; x.strokeRect(a + 7, b + 7, 242, 114); x.fillStyle = inv ? D : f; x.font = font(92); s.forEach((g, j) => x.fillText(g, a + 128 + (j - (s.length - 1) / 2) * 108, b + 68)); });
  // thirty years of soot
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(20,14,20,${r() * 0.12})`; x.fillRect(r() * 2048, r() * 2048, 2 + r() * 40, 1 + r() * 5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const UV = { pic: (k) => { const i = KEYS.indexOf(k); return [(i % 4) * 512, Math.floor(i / 4) * 384, 512, 384]; }, tall: (k) => [KEYS.indexOf(k) * 128, 1536, 128, 256], wide: (k) => { const i = KEYS.indexOf(k); return [(i % 8) * 256, 1792 + Math.floor(i / 8) * 128, 256, 128]; } };

const SHOW = { plane: 0 }; // what the ears need to know about what the eyes see

function dress(o) {
  const { r, place, group } = o, time = { value: 0 }; o.anim.push((t) => { time.value = t; });
  const old = group.children.find((m) => m.isMesh && m.geometry.type === 'PlaneGeometry' && m.receiveShadow); if (old) old.visible = false; // the yard's own floor: ours lies on it
  LAMPS.length = 0; lamps(r); const paint = cityMaterial(time), parts = new Map();
  // sorted by storey and corner, so what is behind you or far away costs little
  const bin = (x, y, z) => { const l = y > 3 * F + 3.4 ? 4 : Math.max(0, Math.min(3, Math.floor((y + 0.02) / F))), id = l * 9 + (x < -6 ? 0 : x > 6 ? 2 : 1) * 3 + (z < -6 ? 0 : z > 6 ? 2 : 1); if (!parts.has(id)) parts.set(id, new Builder()); return parts.get(id); };
  const col = {}, K = (c) => col[c] || (col[c] = C(c)), box = (x, y, z, w, h, d, a, b = a, kind = LEAF, ry = 0) => bin(x, y, z).box(x, y, z, w, h, d, K(a), K(b), kind, (Math.abs(x * 0.37 + z * 0.61 + y) % 5) + 5, ry);
  const geo = (g, x, y, z, rx, ry, rz, a, b = a, s = [1, 1, 1]) => bin(x, y, z).geo(g, place(x, y, z, rx, ry, rz, ...s), [1, 1, 1], K(a), K(b), LEAF, 1);
  const slabs = (a, b, c, d, y0, y1, ca, cb, kind) => { for (let x = a; x < b - 0.01;) { const x1 = Math.min(b, x < -6 ? -6 : x < 6 ? 6 : 18.01); for (let z = c; z < d - 0.01;) { const z1 = Math.min(d, z < -6 ? -6 : z < 6 ? 6 : 18.01); box((x + x1) / 2, (y0 + y1) / 2, (z + z1) / 2, x1 - x, y1 - y0, z1 - z, ca, cb, kind); z = z1; } x = x1; } };
  // glowing things: one mesh for every tube, one for every sign
  const glow = [], tube = (x, y, z, w, h, d, c, k = 2.2) => glow.push([x, y, z, w, h, d, c, k]), sp = [], su = [], si = [];
  const sign = (which, k, x, y, z, ry, w, h, back = 0.05) => { const [u, v, uw, vh] = UV[which](k), s = Math.sin(ry), c = Math.cos(ry), n = sp.length / 3; for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { sp.push(x + c * a * w + s * 0.012, y + b * h, z - s * a * w + c * 0.012); su.push((u + (a + 0.5) * uw) / 2048, 1 - (v + (0.5 - b) * vh) / 2048); } si.push(n, n + 1, n + 2, n, n + 2, n + 3); if (back) box(x - s * back / 2, y, z - c * back / 2, w + 0.08, h + 0.08, back, '#1a1a24', '#24242e', LEAF, ry); };
  const steam = [], drip = [];

  // ---- the shell. Two colours to a wall: a dark band to the hip, pale above it, so whoever stands there shows
  const WALLS = [[['#8a9088', '#a8a89c'], ['#5e6a6a', '#4e5a5c']], [['#a09c98', '#8c8a8a'], ['#66606e', '#54505e']], [['#90988c', '#aaa898'], ['#5c665e', '#4c564e']]], ZK = [KIND.plaster, KIND.tile, KIND.tile, KIND.plaster, KIND.plaster, KIND.brick, KIND.plaster];
  slabs(-H, H, -H, H, -0.3, 0, '#9a9c98', '#84888a', KIND.plaster);
  for (const [a, b, c, d, y0, , y1, what, l] of PIECES) {
    const x = (a + b) / 2, z = (c + d) / 2, W = b - a, D = d - c, q = Math.abs(x) < 5 && Math.abs(z) < 5 ? 6 : Math.abs(z) < 5 ? (x < 0 ? 4 : 5) : (z < 0 ? 0 : 2) + (x < 0 ? 0 : 1);
    if (what === 'slab') slabs(a, b, c, d, y0, y1, l === 3 ? '#a4a8ac' : '#a4a49c', l === 3 ? '#8c9096' : '#8e908c', l === 3 ? KIND.stone : KIND.plaster);
    else if (what === 'wall') { const [up, low] = WALLS[l]; slabs(a, b, c, d, y0, y0 + 0.95, low[0], low[1], ZK[q] === KIND.brick ? KIND.plaster : ZK[q]); slabs(a, b, c, d, y0 + 0.95, y1, up[0], up[1], KIND.plaster); }
    else if (what === 'head') { box(x, (y0 + y1) / 2, z, W, y1 - y0, D, '#6a6e70', '#5a5e62', KIND.plaster); }
    else if (what === 'sill') { box(x, (y0 + y1) / 2 - 0.03, z, W, y1 - y0 - 0.06, D, '#7a7470', '#68625e', KIND.tile); box(x, y1 - 0.03, z, W + (W < D ? 0.12 : 0), 0.06, D + (D < W ? 0.12 : 0), '#d8d4c8', '#c4c0b4', LEAF); box(x, y0 + CEIL - 0.1, z, W, 0.2, D, '#54565c', '#44464c', KIND.metal); }
    else if (what === 'parapet') { slabs(a, b, c, d, y0, y1 - 0.08, '#8a8e92', '#74787e', KIND.brick); slabs(a, b, c, d, y1 - 0.08, y1, '#c0c2c0', '#a8aaaa', LEAF); }
    else if (what === 'hut' || what === 'huthead') { box(x, (y0 + y1) / 2, z, W, y1 - y0, D, '#7c8a8c', '#64727a', KIND.metal); const n = Math.floor(Math.max(W, D) / 0.4); if (what === 'hut') for (let i = 0; i <= n; i++) { const t = (i / n - 0.5) * (Math.max(W, D) - 0.08); box(x + (W > D ? t : 0), (y0 + y1) / 2, z + (W > D ? 0 : t), W > D ? 0.05 : W + 0.05, y1 - y0 - 0.04, W > D ? D + 0.05 : 0.05, '#5e6a70'); } }
    else if (what === 'hutroof') { box(x, (y0 + y1) / 2, z, W + 0.5, y1 - y0, D + 0.5, '#94a0a0', '#7a868a', KIND.metal); for (let i = 0; i < 9; i++) box(x - W / 2 + (i + 0.5) * W / 9, y1 + 0.02, z, 0.08, 0.05, D + 0.5, '#6a767c'); }
    else if (what === 'tank') { const g = new THREE.CylinderGeometry(0.86, 0.86, 1.7, 20); geo(g, x, y0 + 1.55, z, 0, 0, 0, '#b8c0c0', '#8e989c'); g.dispose(); for (const v of [0.9, 1.55, 2.2]) { const t = new THREE.TorusGeometry(0.88, 0.035, 5, 20).rotateX(Math.PI / 2); geo(t, x, y0 + v, z, 0, 0, 0, '#4a5258'); t.dispose(); } for (const s of [-1, 1]) for (const v of [-1, 1]) box(x + s * 0.7, y0 + 0.35, z + v * 0.7, 0.14, 0.7, 0.14, '#4a4e56'); box(x, y0 + 0.66, z, 1.7, 0.1, 1.7, '#5a5e66'); box(x, y0 + 0.3, z, 1.76, 0.6, 1.76, '#6e7276', '#5c6066', KIND.brick); }
    else if (what === 'low') { box(x, (y0 + y1) / 2, z, W, y1 - y0, D, '#8a9294', '#727a7e', KIND.metal); for (let i = 0; i < 5; i++) box(x, y0 + 0.2 + i * 0.15, z, W + 0.03, 0.05, D + 0.03, '#4a5056'); box(x, y1 + 0.02, z, W + 0.1, 0.05, D + 0.1, '#5a6066'); }
    else if (what === 'table') table(x, y0, z, W, D, zone(l, x, z)[1]);
  }
  function table(x, y, z, W, D, k) {
    box(x, y + 0.77, z, W, 0.06, D, '#b0a898', '#968e80', LEAF); box(x, y + 0.72, z, W - 0.06, 0.05, D - 0.06, '#4a4a50'); for (const s of [-1, 1]) for (const v of [-1, 1]) box(x + s * (W / 2 - 0.07), y + 0.36, z + v * (D / 2 - 0.07), 0.07, 0.72, 0.07, '#3a3c44'); box(x, y + 0.2, z, W - 0.1, 0.04, D - 0.1, '#5a5c60'); const T = y + 0.8, cy = (a, b, h, dx, dz, c, c2 = c, q = 14) => { const g = new THREE.CylinderGeometry(a, b, h, q); geo(g, x + dx, T + h / 2, z + dz, 0, 0, 0, c, c2); g.dispose(); };
    if (k === 'bowls') { cy(0.3, 0.3, 0.42, -0.5, 0, '#c8ccd0', '#8a9098', 18); cy(0.31, 0.31, 0.03, -0.5, 0, '#5a6068'); for (let i = 0; i < 4; i++) cy(0.26, 0.26, 0.11, 0.25, 0, '#e0b070', '#a87840', 18), geoUp(0.115 * i, x + 0.25, z); steam.push([x - 0.5, T + 0.4, z, 1], [x + 0.25, T + 0.5, z, 1]); }
    else if (k === 'ice') { box(x - 0.3, T + 0.2, z, 0.7, 0.4, 0.5, '#e8f6ff', '#a8d8f0'); box(x + 0.45, T + 0.12, z + 0.1, 0.4, 0.24, 0.4, '#e8f6ff', '#a8d8f0', LEAF, 0.4); steam.push([x, T + 0.2, z, 0.5]); }
    else if (k === 'tiles') { box(x, T + 0.005, z, W - 0.12, 0.02, D - 0.12, '#2f8a56'); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { box(x - 0.24 + i * 0.08, T + 0.05, z + s * 0.26, 0.07, 0.09, 0.05, '#fff8e4', '#e8dcc0'); box(x + s * 0.3, T + 0.05, z - 0.2 + i * 0.066, 0.05, 0.09, 0.06, '#fff8e4', '#e8dcc0'); } }
    else if (k === 'flowers') for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(0.1, 0), a = i * 2.4; geo(g, x + Math.cos(a) * 0.26, T + 0.2 + (i % 3) * 0.1, z + Math.sin(a) * 0.26, a, a, 0, i % 3 ? '#ff2f55' : '#fff4d0'); g.dispose(); }
    else { cy(0.16, 0.13, 0.26, -0.15, 0.1, '#c8c0b0'); box(x + 0.2, T + 0.09, z - 0.08, 0.3, 0.18, 0.36, '#7a5a4a', '#5a4238', LEAF, 0.3); }
  }
  function geoUp(h, x, z) { const g = new THREE.CylinderGeometry(0.27, 0.27, 0.015, 18); geo(g, x, 0.8 + h + 0.11, z, 0, 0, 0, '#5a3a20'); g.dispose(); }
  // steps on the stairs, a yellow line on the edge of each
  for (const [l, a, b, c, d, dir] of STAIRS) { const n = 16, X = (a + b + 1) / 2 - H, Z = (c + d + 1) / 2 - H, L = 5, ux = [1, 0, -1, 0][dir], uz = [0, 1, 0, -1][dir]; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, h = F * (i + 0.72) / n, x = X + ux * t * L, z = Z + uz * t * L; box(x, l * F + h / 2, z, ux ? L / n : 2.2, h, ux ? 2.2 : L / n, '#8c8e8c', '#76797a', LEAF); const e = -0.5 / n * L + 0.02; box(x + ux * e, l * F + h - 0.02, z + uz * e, ux ? 0.05 : 2.2, 0.045, ux ? 2.2 : 0.05, '#e8d890', '#d0bc6a'); } }
  // rails round the well, and a kerb along the bridges
  for (const [l, a, b, v, along] of RAILS) { const m = (a + b) / 2, w = b - a, p = (t, y, W, hh, D, c) => (along ? box(v, l * F + y, t, D, hh, W, c) : box(t, l * F + y, v, W, hh, D, c)); p(m, 0.93, w, 0.06, 0.07, '#d0503c'); p(m, 0.5, w, 0.03, 0.03, '#5a5c66'); p(m, 0.08, w, 0.12, 0.05, '#5a5c66'); for (let i = 0; i <= w * 2; i++) p(a + 0.03 + i * (w - 0.06) / (w * 2), 0.47, 0.04, 0.9, 0.04, '#5a5c66'); }
  for (const s of [-1, 1]) { box(0, F + 0.05, s * 0.96, 6, 0.1, 0.07, '#e8d890'); box(s * 0.96, 2 * F + 0.05, 0, 0.07, 0.1, 6, '#e8d890'); }

  // ---- walls get their things: every stretch of wall, one after another
  const FACES = []; for (let l = 0; l < 3; l++) for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const alongX = !dc; for (let v = 0; v < N; v++) { let run = null; for (let u = 0; u <= N; u++) { const c = alongX ? u : v, q = alongX ? v : u, ok = u < N && '.ht'.includes(at(l, c, q)) && at(l, c + dc, q + dr) === '#'; if (ok) { if (!run) run = { l, alongX, a: u, b: u, face: (alongX ? q + (dr > 0 ? 1.1 : -0.1) : c + (dc > 0 ? 1.1 : -0.1)) - H, s: alongX ? -dr : -dc, cell: [] }; run.b = u; run.cell.push(at(l, c, q)); } else if (run) { FACES.push(run); run = null; } } } }
  const SIDE = ['window', 'cages', 'clocks', 'keys', 'drawers', 'mail', 'shoes'], PIPE = ['#6a7074', '#8a5a48', '#54646a', '#a09a88', '#5e6470'];
  for (const f of FACES) {
    const { l, alongX, a, b, face, s, cell } = f, y = l * F, len = b - a + 1, ry = alongX ? (s > 0 ? 0 : Math.PI) : s > 0 ? Math.PI / 2 : -Math.PI / 2, P = (u, off) => (alongX ? [u - H, face + s * off] : [face + s * off, u - H]), mid = P((a + b + 1) / 2, 0), [hex, trade] = zone(l, ...mid);
    const put = (u, off, v, w, h, d, ...e) => { const [x, z] = P(u, off + d / 2); box(x, y + v, z, alongX ? w : d, h, alongX ? d : w, ...e); };
    // pipes along the top, one of them comes down
    const n = len > 2 ? 1 + Math.floor(r() * 3) : 1; for (let i = 0; i < n; i++) { const h = 2.86 - i * 0.13, t = 0.05 + r() * 0.05; put((a + b + 1) / 2, 0.01 + (i % 2) * 0.04, h, len, t, t, PIPE[Math.floor(r() * 5)]); }
    if (r() > 0.45) { const u = r() > 0.5 ? a + 0.12 : b + 0.88, t = 0.09 + r() * 0.05; put(u, 0.01, CEIL / 2, t, CEIL, t, PIPE[Math.floor(r() * 5)], '#4a5054'); for (const h of [0.5, 1.5, 2.4]) put(u, 0.005, h, t + 0.05, 0.05, t + 0.03, '#3a3e44'); }
    if (len < 2 || inRoom(l, ...P((a + b + 1) / 2, 0.5))) continue;
    for (let u = a + 0.3; u < b + 0.7;) {
      const left = b + 0.7 - u, i = Math.floor(u - a), hole = cell[Math.min(cell.length - 1, i)] === 'h' || cell[Math.min(cell.length - 1, i + 1)] === 'h', t = r();
      if (left > 1.9 && t < 0.34 && !hole) { const w = 1.42, m = u + 0.95, [x, z] = P(m, 0.1); put(m, 0, 1.94, w + 0.12, 1.08, 0.085, '#2a2a34'); sign('pic', r() < 0.66 ? trade : SIDE[Math.floor(r() * SIDE.length)], x, y + 1.94, z, ry, w, 0.98, 0); put(m, 0, 2.54, w + 0.3, 0.07, 0.3, '#a89c88', '#8a7e6c'); u += 2.3; if (r() > 0.5) { const [X, Z] = P(m, 0.24); tube(X, y + 2.49, Z, alongX ? 1.2 : 0.05, 0.05, alongX ? 0.05 : 1.2, hex, 2); } }
      else if (t < 0.5 && left > 0.62) { const [x, z] = P(u + 0.35, 0.09); sign('tall', r() > 0.35 ? KEYS[Math.floor(r() * 16)] : trade, x, y + 2.02, z, ry, 0.46, 0.92, 0.07); u += 1.1; }
      else if (t < 0.62 && left > 0.9) { const m = Math.min(4, Math.floor(left / 0.3)); for (let j = 0; j < 2; j++) for (let q = 0; q < m; q++) { put(u + 0.16 + q * 0.29, 0, 1.74 + j * 0.34, 0.25, 0.3, 0.1, ['#a8a294', '#7a8a86', '#8a6a5a'][(q + j) % 3]); put(u + 0.16 + q * 0.29, 0.1, 1.8 + j * 0.34, 0.14, 0.03, 0.01, '#1a1a22'); } u += m * 0.29 + 0.5; }
      else if (t < 0.74 && !hole) { put(u + 0.4, 0, 2.44, 0.72, 0.44, 0.2, '#b0b4b0', '#8c9290', KIND.metal); for (let q = 0; q < 5; q++) put(u + 0.3, 0.2, 2.3 + q * 0.07, 0.42, 0.02, 0.012, '#4a5054'); const [x, z] = P(u + 0.4, 0.14); drip.push([x, y + 2.2, z, 2.2]); u += 1.2; }
      else if (t < 0.84) { const q = Math.min(2, 1 + Math.floor(r() * 2)), up = 1.86 + r() * 0.2; for (let j = 0; j < q; j++) { const [x, z] = P(u + 0.3 + j * 0.62, 0.02); sign(j ? 'wide' : 'pic', j ? 'window' : KEYS[Math.floor(r() * 16)], x, y + up + j * 0.07, z, ry, j ? 0.42 : 0.52, j ? 0.21 : 0.39, 0.018); } u += q * 0.62 + 0.5; }
      else u += 0.9 + r();
    }
  }
  // over every door its trade, both sides, and now and then a line of neon under it
  const DOORS = PIECES.filter((q) => q[7] === 'head'); DOORS.forEach(([a, b, c, d, y0, , y1, , l], i) => { const x = (a + b) / 2, z = (c + d) / 2, alongX = b - a > d - c, e = (alongX ? d - c : b - a) / 2; for (const s of [-1, 1]) { const px = x + (alongX ? 0 : s * (e + 0.05)), pz = z + (alongX ? s * (e + 0.05) : 0), k = zone(l, px + (alongX ? 0 : s), pz + (alongX ? s : 0)); sign('wide', k[1], px, (y0 + y1) / 2, pz, alongX ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2, 1.16, 0.56, 0.045); if ((i + s) % 3 === 0) { const w = 2.05, n = ['#ff45ac', '#4dff9a', '#4cc4ff'][i % 3]; tube(px, y0 - 0.01, pz, alongX ? w : 0.045, 0.045, alongX ? 0.045 : w, n, 2.4); } } });
  // the lamps themselves
  LAMPS.forEach(([x, y, z, c, , , ax], i) => { if (ax === 2) return; const long = 1.15; if (y > 9 || i % 4 === 3) { const g = new THREE.CylinderGeometry(0.16, 0.16, 0.3, 10); geo(g, x, y - 0.1, z, 0, 0, 0, c, c); g.dispose(); tube(x, y - 0.1, z, 0.2, 0.2, 0.2, c, 2.6); box(x, y + 0.08, z, 0.12, 0.08, 0.12, '#2a2a30'); } else { box(x, y + 0.08, z, ax ? 0.16 : long + 0.12, 0.08, ax ? long + 0.12 : 0.16, '#c8ccc8', '#a0a4a0'); tube(x, y, z, ax ? 0.055 : long, 0.055, ax ? long : 0.055, c, 2.6); } });

  // ---- the shrine at the bottom of the well
  { const g = (y, w, h, d, c, c2 = c) => box(0, y, 0, w, h, d, c, c2); g(0.12, 2.1, 0.24, 2.1, '#8a8e92', '#74787e'); g(0.5, 1.8, 0.55, 1.8, '#6a5a58', '#4c4044'); g(0.68, 1.88, 0.09, 1.88, '#a82a24', '#7c1c1c'); for (const u of [-0.6, -0.2, 0.2, 0.6]) for (const s of [-0.915, 0.915]) { box(u, 0.45, s, 0.24, 0.26, 0.03, '#d8a840', '#a87c30'); box(s, 0.45, u, 0.03, 0.26, 0.24, '#d8a840', '#a87c30'); } g(0.8, 1.96, 0.08, 1.96, '#d8a840'); g(1.46, 1.8, 0.09, 1.8, '#d8a840'); for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) box(x, 1.12, z, 0.14, 0.62, 0.14, '#a82a24'); box(0, 1.12, 0, 0.9, 0.62, 0.9, '#4c4044', '#3a3036');
    const t = new THREE.CylinderGeometry(0.2, 1.72, 0.5, 4, 1).rotateY(Math.PI / 4); geo(t, 0, 1.76, 0, 0, 0, 0, '#3f6a58', '#2c4c42'); t.dispose(); for (const s of [-1, 1]) { sign('wide', 'window', 0, 1.13, s * 0.47, s > 0 ? 0 : Math.PI, 0.84, 0.42, 0); for (let i = -1; i < 2; i++) { box(i * 0.24, 0.96, s * 0.72, 0.02, 0.26, 0.02, '#c8a060'); tube(i * 0.24, 1.1, s * 0.72, 0.03, 0.03, 0.03, '#ff5a20', 5); } for (const x of [-0.62, 0.62]) { const q = new THREE.SphereGeometry(0.17, 12, 8); geo(q, x, 1.25, s * 0.98, 0, 0, 0, '#ff2f55', '#c8281e', [1, 1.15, 1]); q.dispose(); tube(x, 1.25, s * 0.98, 0.2, 0.22, 0.2, '#ff3a20', 2.4); } steam.push([0, 1.1, s * 0.72, 0.35]); } }

  // ---- hundreds of cables: along every lane, across the well, over the roof
  const wire = []; const cable = (a, b, sag, n = 6) => { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; wire.push(...p, ...q); p = q; } };
  for (const f of FACES) { const len = f.b - f.a + 1; if (len < 3) continue; for (let i = 0; i < 2 + len * 0.7; i++) { const u0 = f.a + r() * len * 0.5, u1 = u0 + 1.5 + r() * (f.b + 1 - u0 - 1.5), y = f.l * F + 2.9 - r() * 0.1, o0 = 0.08 + r() * 1.9, o1 = 0.08 + r() * 1.9; const Q = (u, q) => (f.alongX ? [u - H, y, f.face + f.s * q] : [f.face + f.s * q, y, u - H]); if (u1 > u0 + 0.6) cable(Q(u0, o0), Q(Math.min(f.b + 1, u1), o1), 0.08 + r() * 0.3); } }
  for (let i = 0; i < 46; i++) { const y = 3 + r() * 10, s = r() > 0.5, a = (r() - 0.5) * 5.6, b = a + (r() - 0.5) * 2; if (s) cable([-3.1, y, a], [3.1, y + r() - 0.5, b], 0.2 + r() * 0.5, 8); else cable([a, y, -3.1], [b, y + r() - 0.5, 3.1], 0.2 + r() * 0.5, 8); }
  for (let i = 0; i < 54; i++) { const y = 12.6 + r() * 5, a = (r() - 0.5) * 34, b = a + (r() - 0.5) * 9; cable([-18.4, y, a], [18.4, y + (r() - 0.5) * 3, b], 0.8 + r() * 1.6, 12); }

  // ---- washing on poles over the lanes, always above a head
  for (const f of FACES) { const len = f.b - f.a + 1; if (len < 5 || f.s < 0) continue; for (let u = f.a + 1.4 + r() * 2; u < f.b - 0.6; u += 3.4 + r() * 3) { const y = f.l * F + 2.78, i0 = Math.floor(u), c = f.alongX ? i0 : Math.round(f.face + H + f.s * 0.6 - 0.5), q = f.alongX ? Math.round(f.face + H + f.s * 0.6 - 0.5) : i0; if (holes.includes(at(f.l + 1, c, q)) || holes.includes(at(f.l, c, q))) continue; let wide = 1; while (wide < 4 && at(f.l, c + (f.alongX ? 0 : wide * f.s), q + (f.alongX ? wide * f.s : 0)) !== '#' && !'DW'.includes(at(f.l, c + (f.alongX ? 0 : wide * f.s), q + (f.alongX ? wide * f.s : 0)))) wide++; if (wide > 3 || wide < 2) continue;
    const W = wide + 0.2, P = (o1) => (f.alongX ? [u - H, f.face + f.s * o1] : [f.face + f.s * o1, u - H]), [px, pz] = P(W / 2); box(px, y, pz, f.alongX ? 0.035 : W, 0.035, f.alongX ? W : 0.035, '#c8a870'); for (let o1 = 0.35; o1 < W - 0.3;) { const w = 0.3 + r() * 0.22, h = 0.3 + r() * 0.2, [x, z] = P(o1 + w / 2), co = ['#f0ece0', '#c8384a', '#5a86c8', '#f0ece0', '#e0b050'][Math.floor(r() * 5)]; if (r() > 0.25) { box(x, y - h / 2 - 0.01, z, f.alongX ? 0.03 : w, h, f.alongX ? w : 0.03, co); if (h > 0.4) box(x, y - 0.1, z, f.alongX ? 0.032 : w + 0.16, 0.15, f.alongX ? w + 0.16 : 0.032, co); } o1 += w + 0.14; } } }
  // ---- the well: boxes of plants hung on the rails, little signs in its corners, a line for the two lamps
  for (const [l, a, b, v, along] of RAILS) for (let t = a + 0.75; t < b - 0.4; t += 1.35) { if (r() > 0.62) continue; const s = -Math.sign(v), V = v + s * 0.17, y = l * F + 0.62, Q = (u, w) => (along ? [w, u] : [u, w]), [x, z] = Q(t, V); box(x, y, z, along ? 0.22 : 0.8, 0.2, along ? 0.8 : 0.22, '#8a8c92', '#64666e'); for (let i = 0; i < 4; i++) { const g = new THREE.IcosahedronGeometry(0.12 + r() * 0.05, 0), [X, Z] = Q(t - 0.3 + i * 0.2, V); geo(g, X, y + 0.16 - (i % 2) * 0.05, Z, i, t, 0, i === 1 ? '#c8384a' : '#5a9a5e', i === 1 ? '#8e2c3c' : '#3a6a48'); g.dispose(); } }
  { let i = 0; const ks = ['teeth', 'bowls', 'barber', 'tiles', 'flowers', 'fish', 'shoes', 'wash', 'ice', 'clocks', 'keys', 'cloth']; for (let l = 0; l < 3; l++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * 2.62, z = sz * 2.62, y = l * F + 2.72, k = ks[i++]; for (const t of [0, Math.PI]) sign('tall', k, x + (t ? -1 : 1) * 0.03 * Math.sin(sx * sz * Math.PI / 4), y, z + (t ? -1 : 1) * 0.03 * Math.cos(Math.PI / 4), sx * sz * Math.PI / 4 + t, 0.52, 1.04, t ? 0 : 0.055); box(x, y + 0.6, z, 0.03, 0.2, 0.03, '#2a2a30'); } }
  box(0, 3 * F + 0.35, 0, 6.1, 0.05, 0.05, '#5a5c66');
  // ---- strings of bulbs over the roof
  for (const [x0, z0, x1, z1, c] of [[-16.8, -11, -3, -5, '#ffcf72'], [16.8, 11, 3, 5, '#ffcf72'], [-3, 5, -16.8, 10, '#ff62bc'], [3, -5, 12, -9.8, '#ff62bc']]) { const A = [x0, 3 * F + 3.6, z0], B = [x1, 3 * F + 2.9, z1]; cable(A, B, 0.7, 14); for (const p of [A, B]) box(p[0], 3 * F + (p[1] - 3 * F) / 2, p[2], 0.06, p[1] - 3 * F, 0.06, '#5a5e66'); for (let i = 1; i < 14; i++) { const t = i / 14; tube(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - Math.sin(t * Math.PI) * 0.7 - 0.07, A[2] + (B[2] - A[2]) * t, 0.075, 0.1, 0.075, c, 1.5); } }

  // ---- the roof: aerials like a wood, vents, washing poles, a slow tap
  const T = 3 * F; const aerial = (x, z, h, ry, y0 = 0) => { box(x, T + (h + y0) / 2, z, 0.045, h - y0, 0.045, '#8a9298'); const c = Math.cos(ry), s = Math.sin(ry); box(x, T + h - 0.1, z, 1.5, 0.035, 0.035, '#aab2b6', '#aab2b6', LEAF, ry); for (let i = 0; i < 6; i++) { const t = -0.68 + i * 0.27; box(x + c * t, T + h - 0.1, z - s * t, 0.028, 0.028, 0.9 - i * 0.1, '#aab2b6', '#aab2b6', LEAF, ry); } cable([x, T + h, z], [x + (r() - 0.5) * 3, T + y0 + 0.02, z + (r() - 0.5) * 3], 0.1, 3); };
  for (const q of [1, -1]) { for (const [x, z, h, y0] of [[-16.9, -14, 3.4], [-16.9, -6, 2.8], [-16.9, 2, 3.8], [-5, -17, 3], [3, -17, 4], [10, -17, 2.6], [16.9, -13, 3], [-11.4, -13.5, 3.6], [7, -8, 4.2], [12.2, -7, 3], [-7, -4.6, 3.2], [10.6, -11.6, 6.4, 2.7], [5.4, -13, 5.8, 2.7], [-16.9, 9, 4.4], [16.9, 13.6, 3.6], [-14, -16.9, 4.8], [-9.6, -16.9, 3.2], [6.6, -16.9, 5]]) aerial(x * q, z * q, h, r() * 3, y0);
    for (const [x, z, d] of [[-10, -11.9, 0], [-10, -6.9, 0], [-1.5, -12.6, 1], [3.5, -12.6, 1], [13.4, -5.7, 0], [13.4, -1.1, 0]]) { box(x * q, T + 1.05, z * q, 0.07, 2.1, 0.07, '#8e9096'); box(x * q, T + 2, z * q, d ? 0.07 : 0.7, 0.05, d ? 0.7 : 0.07, '#8e9096'); }
    for (const [x, z, h, y0] of [[-14, -13, 4.6, 2.4], [-2, -11, 5, 2.4], [12, -7, 4.4, 2.4], [-11, -5, 5.2, 2.4], [-13.4, -4.6, 4.2, 2.4], [-1.4, -13.5, 3.2, 1], [-1.6, -5.5, 3.6, 1], [9.4, -1.5, 3.4, 1], [-17.8, -11, 3, 1.1], [-17.8, 5, 3.4, 1.1], [17.8, -4, 3.2, 1.1], [-7, -17.8, 3.6, 1.1], [1, -17.8, 3, 1.1], [12, -17.8, 3.8, 1.1], [15, -7, 4.6, 0]]) aerial(x * q, z * q, h, x + z, y0);
    // small washing, strung high enough to run under
    for (const [x0, z0, x1, z1] of [[-16.9, -9, -11.4, -9], [-6.4, -7, -6.4, -14], [6, -7.4, 6, -1.6], [15.4, -15.4, 8.6, -16.4]]) { const A = [x0 * q, T + 2.75, z0 * q], B = [x1 * q, T + 2.75, z1 * q], L = Math.hypot(x1 - x0, z1 - z0), yw = Math.atan2(-(B[2] - A[2]), B[0] - A[0]); cable(A, B, 0.12, 6); for (const p of [A, B]) box(p[0], T + 1.4, p[2], 0.06, 2.8, 0.06, '#5a5e66'); for (let u = 0.5; u < L - 0.5;) { const w = 0.34 + r() * 0.3, h = 0.34 + r() * 0.26, t = (u + w / 2) / L, y = T + 2.75 - Math.sin(t * Math.PI) * 0.12, X = A[0] + (B[0] - A[0]) * t, Z = A[2] + (B[2] - A[2]) * t, c = ['#f0ece0', '#c8384a', '#5a86c8', '#f0ece0', '#e0b050'][Math.floor(r() * 5)]; if (r() > 0.2) { box(X, y - h / 2, Z, w, h, 0.03, c, c, LEAF, yw); if (h > 0.45) box(X, y - 0.1, Z, w + 0.18, 0.16, 0.032, c, c, LEAF, yw); } u += w + 0.16; } }
    for (const [x, z] of [[-14, -16.8], [14.6, -2], [-7.6, -14.8]]) { box(x * q, T + 0.3, z * q, 0.8, 0.6, 0.6, '#9aa2a2', '#7c8486', KIND.metal); steam.push([x * q, T + 0.7, z * q, 1.1]); } for (const [x, z] of [[-3.4, -9.4], [16.6, -9.6], [-12.6, -2.6]]) { const g = new THREE.CylinderGeometry(0.19, 0.24, 0.42, 12); geo(g, x * q, T + 0.21, z * q, 0, 0, 0, '#a85a40', '#7c3c2c'); g.dispose(); const b = new THREE.IcosahedronGeometry(0.36, 1); geo(b, x * q, T + 0.72, z * q, 0, x, 0, '#5a8a5a', '#3c6244'); b.dispose(); }
    sign('tall', 'cages', 3.94 * q, T + 1.35, -10.4 * q, q > 0 ? -Math.PI / 2 : Math.PI / 2, 0.6, 1.2); }
  for (const [x, y, z, c, , , ax] of LAMPS) if (ax === 2 && y > 9) { box(x, y - 1.15, z, 0.06, 2.3, 0.06, '#5a5e66'); tube(x, y, z, 0.2, 0.2, 0.2, c, 2.6); box(x, y + 0.16, z, 0.34, 0.06, 0.34, '#3a3e46'); }
  // the houses that lean over it, their cages full of plants and bedding: what is left between them is the sky
  const face = (x, z, w, d, h, i) => { box(x, T + h / 2 - 3, z, w, h + 6, d, ['#8e8a86', '#787c84', '#9a9288', '#6e7078'][i % 4], '#5c5e6a', KIND.house); box(x, T + h + 0.1, z, w + 0.3, 0.3, d + 0.3, '#5a5c64'); };
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -17 + i * 6.8, h = [7.5, 10, 6.4, 9, 11, 7][(i + (s > 0 ? 2 : 0)) % 6], x = s * 21.7; face(x, z, 6, 6.7, h, i + (s > 0 ? 1 : 0)); for (let j = 0; j < Math.floor(h / 2.6); j++) for (const q of [-1.7, 1.6]) { if (r() < 0.24) continue; const X = s * 18.4, Y = T + 1.5 + j * 2.5, Z = z + q; box(X, Y, Z, 0.75, 0.06, 1.9, '#5a5e66'); box(X, Y + 1.25, Z, 0.75, 0.05, 1.9, '#5a5e66'); for (let b = 0; b <= 8; b++) box(X - s * 0.36, Y + 0.62, Z - 0.92 + b * 0.23, 0.035, 1.25, 0.035, '#7a8086'); const w = r(); if (w < 0.4) for (let b = 0; b < 3; b++) { const g = new THREE.IcosahedronGeometry(0.22 + r() * 0.1, 0); geo(g, X, Y + 0.28, Z - 0.5 + b * 0.5, 0, b, 0, '#5a9a5e', '#3a6a48'); g.dispose(); } else if (w < 0.8) box(X - s * 0.4, Y + 0.45, Z, 0.04, 0.95, 1.1, ['#e4e0d4', '#c84a5a', '#5a86b8'][Math.floor(r() * 3)], '#a8a49c'); } }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) face(-17 + i * 6.8, s * 21.7, 6.7, 6, [3.4, 2.2, 5, 1.6, 4.2, 2.8][(i + (s > 0 ? 3 : 0)) % 6], i + 2);
  for (const s of [-1, 1]) for (const [z, k, h] of [[-9, 'fish', 3.2], [4.5, 'teeth', 3.4], [12, 'tiles', 3]]) sign('tall', k, s * 17.86, T + 4.6, z * s, -s * Math.PI / 2, h / 2, h, 0.2);

  rooms({ box, geo, bin, K, glow, tube, sign, steam, drip, r, KEYS, letter: (l, x, z) => at(l, x + H, z + H), trade: (l, x, z) => zone(l, x, z)[1] });

  // ---- build it all
  for (const b of parts.values()) { const m = b.build(paint); m.receiveShadow = true; m.name = 'walled'; group.add(m); }
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), glow.length), q = new THREE.Color(); glow.forEach(([x, y, z, w, h, d, c, k, ry = 0], i) => { im.setMatrixAt(i, place(x, y, z, 0, ry, 0, w, h, d)); im.setColorAt(i, q.set(c).lerp(K('#ffffff'), 0.25).multiplyScalar(k)); }); im.name = 'tubes'; group.add(im); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); g.setIndex(si); g.computeBoundingSphere(); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: sheet(r), color: C('#ffffff').multiplyScalar(0.92) })); m.name = 'signs'; group.add(m); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#07080e' })); m.frustumCulled = false; group.add(m); }

  // ---- what moves: steam and drops in one go, a lamp on a chain, the plane
  for (const f of FACES) if (r() > 0.72 && f.b > f.a) { const u = f.a + 0.5 + r() * (f.b - f.a), q = 0.3 + r() * 0.8; drip.push(f.alongX ? [u - H, f.l * F + 2.8, f.face + f.s * q, 2.8] : [f.face + f.s * q, f.l * F + 2.8, u - H, 2.8]); }
  { const p = [], e = []; for (const [x, y, z, k] of steam) for (let i = 0; i < 12; i++) { p.push(x, y, z); e.push(k, (i + r()) / 12, r(), 0); } for (const [x, y, z, h] of drip) { p.push(x, y, z); e.push(h, r(), 0.5 + r(), 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time }, vertexShader: 'attribute vec4 e; uniform float t; varying float vA, vK; void main(){ vec3 p = position; float s; vK = e.w; if (e.w < .5) { float u = fract(e.y + t * .22); p.y += u * 1.7 * e.x; p.x += sin(u * 5. + e.z * 20.) * .22 * u; p.z += cos(u * 4. + e.z * 30.) * .22 * u; s = (.16 + u * .5) * e.x; vA = smoothstep(0., .15, u) * (1. - u); } else { float u = fract(e.y * 7. + t * .45 * e.z), f = max(0., u - .55) / .45; p.y -= min(e.x, 5. * f * f * 1.6); s = .05; vA = step(.02, u) * step(5. * f * f * 1.6, e.x); } vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = s * 900. / max(.4, -v.z); vA *= smoothstep(.5, 1.6, -v.z); }', fragmentShader: 'varying float vA, vK; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; float dots = (cos(gl_FragCoord.x * .9) * cos(gl_FragCoord.y * .9)) * .12; if (vK < .5) { float a = step(.36, vA * (1.2 - d * 1.6) + dots + .1); gl_FragColor = vec4(vec3(.92, .9, .84), a * .34); } else gl_FragColor = vec4(.8, .95, 1., vA * .9); }' })); m.frustumCulled = false; m.name = 'steam'; group.add(m); }
  // a big moon, with a ring of light round it
  { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), g = x.createRadialGradient(256, 256, 120, 256, 256, 256); g.addColorStop(0, 'rgba(190,205,255,.5)'); g.addColorStop(1, 'rgba(120,140,220,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); x.fillStyle = '#fff6da'; x.beginPath(); x.arc(256, 256, 138, 0, TAU); x.fill(); x.save(); x.clip(); for (const [a, b, q] of [[210, 210, 46], [300, 180, 30], [310, 290, 54], [200, 320, 26], [250, 260, 18], [360, 230, 22], [160, 260, 20], [270, 360, 24]]) { x.fillStyle = 'rgba(150,150,190,.42)'; x.beginPath(); x.ellipse(a, b, q, q * 0.86, 0.4, 0, TAU); x.fill(); } x.fillStyle = 'rgba(70,80,150,.3)'; x.beginPath(); x.arc(256, 256, 138, 0, TAU); x.arc(214, 226, 140, 0, TAU, true); x.fill('evenodd'); x.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(62, 62), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); m.position.copy(MOON).multiplyScalar(170); m.lookAt(0, 10, 0); m.name = 'moon'; m.renderOrder = -1; group.add(m); }
  const swing = []; for (const [x, z, y] of [[-2.1, 0, 2 * F + CEIL], [2.1, 0, 2 * F + CEIL]]) { const s = new THREE.Group(), g1 = new THREE.CylinderGeometry(0.02, 0.02, 1.6, 5).translate(0, -0.8, 0), g2 = new THREE.CylinderGeometry(0.06, 0.38, 0.26, 14).translate(0, -1.66, 0), g3 = new THREE.SphereGeometry(0.13, 10, 8).translate(0, -1.8, 0); s.add(new THREE.Mesh(g1, new THREE.MeshBasicMaterial({ color: '#0c0c12' })), new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: '#1f5a44' })), new THREE.Mesh(g3, new THREE.MeshBasicMaterial({ color: C('#ffd49a').multiplyScalar(3) }))); s.position.set(x, y + 0.6, z); group.add(s); swing.push(s); }
  const plane = new THREE.Group(); { const b = new Builder(), dark = C('#2c365a'), pale = C('#5c6a94'), cy = (r0, r1, h, seg, ...m) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg).rotateX(Math.PI / 2); b.geo(g, place(...m), [1, 1, 1], pale, dark, LEAF, 1); g.dispose(); };
    cy(1.9, 1.9, 26, 18, 0, 0, 0); cy(0.4, 1.9, 5, 18, 0, 0, -15.4); cy(1.9, 0.5, 8, 18, 0, 0.4, 17); const wing = (x0, z0, x1, z1, y0, y1, c0, c1) => { for (const s of [-1, 1]) { const V = (x, y, z) => new THREE.Vector3(x * s, y, z), p = [V(x0, y0, z0), V(x1, y1, z1), V(x1, y1, z1 + c1), V(x0, y0, z0 + c0)]; for (const u of [1, -1]) b.quad(p.map((v) => v.clone().add(new THREE.Vector3(0, u * 0.12, 0))), new THREE.Vector3(0, u, 0), [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [9, 9, 0], pale, dark, LEAF, 1); } }; wing(1.5, -5, 17, 5, -0.8, 0.4, 7, 2.4); wing(0.6, 15, 6.4, 19, 0.6, 1, 4, 1.8); for (const s of [-1, 1]) cy(0.95, 0.8, 4, 14, s * 6.2, -2, -3); b.box(0, 4, 18.4, 0.3, 6.4, 4, pale, dark, LEAF, 1);
    const L = []; for (let i = 0; i < 22; i++) for (const s of [-1, 1]) L.push([s * 1.92, 0.3, -11 + i, 0.05, 0.3, 0.36, '#ffe2a8', 2]); L.push([0, -2, -9, 0.5, 0.5, 0.5, '#ffffff', 9], [-17, 0.4, 6, 0.4, 0.4, 0.8, '#ff3020', 5], [17, 0.4, 6, 0.4, 0.4, 0.8, '#30ff70', 5], [-2.4, -1, -5, 0.6, 0.6, 0.6, '#ffffff', 9], [2.4, -1, -5, 0.6, 0.6, 0.6, '#ffffff', 9], [0, -2.1, 4, 0.5, 0.5, 0.5, '#ff3020', 6]);
    const m = b.build(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: false }), L.length), q = new THREE.Color(); L.forEach(([x, y, z, w, h, d, c, k], i) => { im.setMatrixAt(i, place(x, y, z, 0, 0, 0, w, h, d)); im.setColorAt(i, q.set(c).multiplyScalar(k)); }); plane.add(m, im); plane.visible = false; m.frustumCulled = im.frustumCulled = false; group.add(plane); }
  o.anim.push((t) => { swing[0].rotation.z = Math.sin(t * 1.5) * 0.22; swing[0].rotation.x = Math.cos(t * 1.1) * 0.08; swing[1].rotation.z = Math.sin(t * 1.4 + 2) * 0.18; swing[1].rotation.x = Math.sin(t * 1.2) * 0.1; const p = (t + 26) % 41, on = p < 8; plane.visible = on; if (on) { const d = Math.floor((t + 26) / 41) % 2 ? 1 : -1; plane.position.set(-4 + d * 5, 27 + p * 0.6, d * (300 - p * 75)); plane.rotation.set(-0.05, d > 0 ? 0 : Math.PI, 0.04); if (!SHOW.on) SHOW.plane++; } SHOW.on = on; });
  o.lampAt(0, 3.4, 4, '#ffb0a0', 10, 12); o.lampAt(0, 7.4, -4, '#ffd0a0', 10, 12);
}

// ======== what you hear
function sound(ac, out) {
  const bus = ac.createGain(), soft = ac.createDynamicsCompressor(); bus.gain.value = 2.1; soft.threshold.value = -16; soft.ratio.value = 6; bus.connect(soft).connect(out); const live = new Set(), keep = (n) => { live.add(n); n.onended = () => live.delete(n); return n; };
  const nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const G = (v, to = bus) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, Fl = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, Pan = (p, to = bus) => { const n = ac.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };
  const noise = (to, t0 = 0, len = 0) => { const s = keep(ac.createBufferSource()); s.buffer = nb; s.loop = true; s.connect(to); s.start(t0, Math.random() * 2); if (len) s.stop(t0 + len); return s; }, osc = (type, f, to, t0 = 0, len = 0) => { const s = keep(ac.createOscillator()); s.type = type; s.frequency.value = f; s.connect(to); s.start(t0); if (len) s.stop(t0 + len); return s; };
  // the echo of a stairwell
  const wet = G(0.5), d1 = ac.createDelay(0.5), d2 = ac.createDelay(0.5), fb = ac.createGain(); d1.delayTime.value = 0.093; d2.delayTime.value = 0.141; fb.gain.value = 0.42; const cut = Fl('lowpass', 1900, 0.4, wet); d1.connect(cut); d2.connect(cut); d1.connect(d2); d2.connect(fb).connect(d1);
  // the block breathing, and the tubes: mains hum with its overtones, two of them a hair apart
  noise(Fl('lowpass', 190, 0.5, G(0.075))); const hum = G(0.011); for (const [f, v] of [[100, 1], [200.4, 0.6], [300, 0.34], [399.2, 0.2], [600.5, 0.1]]) osc('sine', f, G(v, hum)); noise(Fl('bandpass', 3800, 1.2, G(0.0035)));
  const drop = (t) => { const p = Pan(Math.random() * 1.6 - 0.8), f = 700 + Math.random() * 1100, g = G(0, p), v = 0.025 + Math.random() * 0.05; g.connect(d1); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13); const s = osc('sine', f, g, t, 0.16); s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.05); };
  const clack = (t, p, v) => { const g = G(0, p); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); noise(Fl('bandpass', 1500 + Math.random() * 900, 5, g), t, 0.06); const b = G(0, p); b.gain.setValueAtTime(v * 0.3, t); b.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); osc('triangle', 2100 + Math.random() * 500, b, t, 0.04); };
  const table = (t) => { const p = Pan(Math.random() * 1.4 - 0.7, Fl('lowpass', 2600, 0.5, bus)); if (Math.random() < 0.3) for (let i = 0; i < 26; i++) clack(t + i * 0.055 + Math.random() * 0.06, p, 0.03 + Math.random() * 0.035); else for (let i = 0, q = t; i < 3 + Math.random() * 6; i++) { clack(q, p, 0.1 + Math.random() * 0.06); q += 0.24 + Math.random() * 0.5; } };
  // a radio behind a wall: an old slow waltz that belongs to nobody
  const radio = Fl('bandpass', 760, 0.9, Fl('lowpass', 1500, 0.6, G(0.3, Pan(-0.35)))), TUNE = [[0, 2], [2, 1], [4, 2], [7, 1], [9, 3], [7, 2], [4, 1], [7, 3], [4, 2], [2, 1], [0, 2], [-3, 1], [2, 5], [null, 1], [4, 2], [7, 1], [9, 2], [12, 1], [14, 3], [12, 2], [9, 1], [7, 3], [9, 1], [7, 1], [4, 1], [2, 2], [4, 1], [0, 5], [null, 1]];
  const song = (t) => { const b = 0.42; let q = t; for (const [n, l] of TUNE) { if (n !== null) { const f = 392 * 2 ** (n / 12), g = G(0, radio), d = l * b; g.gain.setValueAtTime(0.0001, q); g.gain.exponentialRampToValueAtTime(0.09, q + 0.05); g.gain.setValueAtTime(0.09, q + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, q + d * 1.05); const s = osc('triangle', f, g, q, d * 1.1), v = osc('sine', 5.2, G(f * 0.006, s.frequency), q, d * 1.1); void v; } q += l * b; } for (let i = 0; i < Math.floor((q - t) / b); i++) { const root = [196, 146.8, 220, 146.8][Math.floor(i / 6) % 4], g = G(0, radio), k = t + i * b; g.gain.setValueAtTime(i % 3 ? 0.03 : 0.07, k); g.gain.exponentialRampToValueAtTime(0.0001, k + 0.3); osc('sine', i % 3 ? root * 1.5 : root, g, k, 0.32); } return q - t; };
  const over = (t) => { const p = Pan(0), low = Fl('lowpass', 160, 0.7, G(0, p)), g = G(0, p); const env = (q, v) => { q.setValueAtTime(0.0001, t); q.exponentialRampToValueAtTime(v * 0.12, t + 2); q.exponentialRampToValueAtTime(v, t + 3.9); q.exponentialRampToValueAtTime(v * 0.3, t + 5.4); q.exponentialRampToValueAtTime(0.0001, t + 9); }; const lg = ac.createGain(); low.disconnect(); low.connect(lg).connect(p); env(lg.gain, 0.5); low.frequency.setValueAtTime(160, t); low.frequency.exponentialRampToValueAtTime(900, t + 3.9); low.frequency.exponentialRampToValueAtTime(130, t + 8); noise(low, t, 9.2); env(g.gain, 0.03); const s = osc('sawtooth', 620, Fl('bandpass', 900, 2, g), t, 9.2); s.frequency.setValueAtTime(640, t); s.frequency.setValueAtTime(640, t + 3.5); s.frequency.exponentialRampToValueAtTime(470, t + 4.7); };
  let nd1 = 0, nt = 2, ns = 1, seen = SHOW.plane; const t00 = ac.currentTime;
  const plan = (to) => { while (nd1 < to) { drop(t00 + nd1 + 0.05); nd1 += 0.35 + Math.random() ** 2 * 2.4; } while (nt < to) { table(t00 + nt); nt += 5 + Math.random() * 7; } while (ns < to) { ns += song(t00 + ns) + 9 + Math.random() * 8; } if (SHOW.plane !== seen) { seen = SHOW.plane; over(ac.currentTime + 0.05); } };
  plan(1.5); const timer = setInterval(() => plan(ac.currentTime - t00 + 1.5), 250);
  return { plan, over, stop() { clearInterval(timer); for (const n of live) { try { n.stop(); } catch { /* had not begun */ } } live.clear(); bus.disconnect(); soft.disconnect(); } };
}

export default {
  layout: build(), press: ['#07070f', '#39415a', '#a3a6a0', '#f6eed8', '#ff2f55', '#2a3560'],
  look: { wallH: 0.1, flags: [], fogNear: 26, fogFar: 170, pal: ['#e8e2d2', '#c84a5a', '#4a78b8', '#d8a84a', '#8a6a4a', '#ffcf72'], pal2: ['#c4beb0', '#8e2c3c', '#2f5286', '#a87a2c', '#64482f', '#d98c2c'], wall: ['#5a5c66', '#44464e'], ground: '#5a5c60', fog: '#2a3560', sun: '#c8d4ff', sunI: 1, sunDir: [0.5, 0.74, 0.44], turn: 0.2, sky: '#5a6aa0', earth: '#3a3440', hemi: 0.9, env: 0.6, exposure: 1.05, tint: [1, 1, 1.02], bloom: 0.75, wet: 0, tile: 2, drop: 12, motes: { col: '#ffd9a0', big: 12 } },
  sky: { grad: [[0, '#070b1e'], [0.45, '#141d42'], [0.75, '#2c3468'], [0.92, '#6a4a7c'], [1, '#b0647a']], sun: [0.36, 0.3, 10, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)'], stars: 110, bands: band(22, '96,88,140', '18,22,52', 0.4, 0.9, 220, 640, 26), flow: (x, y) => Math.sin(x * TAU * 3 + y * 5) * 0.2 },
  floor: (x, { N: n }) => { x.fillStyle = '#5a5c60'; x.fillRect(0, 0, n, n); }, dress: { far() {}, near: dress }, sound, music: 0.45,
};
export { PLAN, PIECES };
