// AREA 51: a desert base in the mouth of a canyon, at night, under a moon as wide as a hill. All of it is in this file: where you can stand, the ink, the light, the dressing, the visitors and the air.
// The base stands on ground 3.4 m up (G), so that a passage can run under the runway. East and west are the same half twice, turned about the middle: a hangar, its low wing, a tower, a hut, a yard.
// In the east hangar is the lab, in the west one the saucer that came down. Both are the same thing to walk on.
import * as THREE from 'three';
import { KIND, floorMaterial, brush } from './surf.js';
import { kit } from './arenas.js';
import { band, cyl, pane } from './places.js';
import { canvas, rand } from './art.js';
import { INK } from './comic.js';

const TAU = Math.PI * 2, G = 3.4, H = 40, LEAF = KIND.leaf, V3 = THREE.Vector3;
const C = (c) => (typeof c === 'string' ? new THREE.Color(c) : c);
const S = 'stone', M = 'metal', W = 'ply', B = 'board', P = 'plaster';
const arch = (z) => 5.6 + 3.4 * Math.sqrt(Math.max(0, 1 - (z / 10) ** 2)); // the roof of a hangar, z metres from its ridge
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ======== where you can stand
const TREES = [[9.4, -13.4, 4.4], [33.8, 25.5, 4.8], [17.6, 35.4, 5.4], [24.4, -34.8, 5]], CACTI = [[21.4, 29.4, 3.2], [12.6, -35.2, 3.8], [34.4, -34.6, 3]], ROCKS = [[31.4, 35, 2.4, 1.5], [9.8, 35.6, 1.8, 1.2], [22.6, -24.6, 1.8, 1.3], [35.6, -26.4, 1.5, 1.1]];
function layout() {
  const k = kit(H, [37.2, 0, Math.PI / 2]), { box, span, ramp, post, part } = k;
  // the ground, with the passage cut out of it. Seven, eight: drawn in near(), as the walls of the passage
  span(-H, H, -H, -8.5, 0, G, S, 0, 1); span(-H, H, 8.5, H, 0, G, S, 0, 1); span(-5, 5, -8.5, 8.5, 3.05, G, S, 0, 1);
  for (const q of [1, -1]) {
    const o = (l) => l.map(([s, off, ...e]) => [q > 0 ? s : (s + 2) % 4, off * q, ...e]), b = (x, z, w, d, h, y, kind, c, f) => box(x * q, z * q, w, d, h, G + y, kind, c, f), u = (x, z, w, d, h, dir, y, kind, c, t) => ramp(x * q, z * q, w, d, h, q > 0 ? dir : (dir + 2) % 4, y, kind, c, t);
    const sp = (x0, x1, z0, z1, y0, y1) => (q > 0 ? span(x0, x1, z0, z1, y0, y1, S, 0, 1) : span(-x1, -x0, -z1, -z0, y0, y1, S, 0, 1));
    sp(5, H, -8.5, -7.4, 0, G); sp(5, H, -4.8, 8.5, 0, G); sp(27, H, -7.4, -4.8, 0, G); sp(5, 19.6, -7.4, -4.8, 3.05, G);
    // the way down, under the side of the thing in the hangar
    u(23.3, -6.1, 7.4, 2.6, G, 0, 0, S, 3); b(23.3, -4.72, 7.4, 0.1, 0.95, 0, B, 5); b(19.52, -6.1, 0.1, 2.6, 0.95, 0, B, 5);
    // the hangar
    k.room(22 * q, 0, 20, 20, 5.6, G, M, 0, o([[2, 0, 11, 0, 4.6], [0, 5.6, 2.4, 0, 2.7], [0, -5, 4, 3.9, 5.1], [1, -3.6, 2.2, 0, 2.5], [1, 8, 2.2, 3, 5.3], [3, -4.6, 2.4, 0, 2.7], [3, 6.6, 3, 3.9, 5.1]]), 0.35, 0);
    for (let i = 0; i < 12; i++) { const a0 = i * Math.PI / 12, a1 = a0 + Math.PI / 12, z0 = 10 * Math.cos(a0), z1 = 10 * Math.cos(a1), lo = 5.6 + 3.4 * Math.min(Math.sin(a0), Math.sin(a1)), hi = 5.6 + 3.4 * Math.max(Math.sin(a0), Math.sin(a1)), zc = (z0 + z1) / 2, d = z0 - z1; b(22, zc, 20.2, d, hi - lo + 0.12, lo - 0.12, M, 0, 1); for (const x of [12.17, 31.83]) b(x, zc, 0.35, d, Math.max(0.05, (lo + hi) / 2 - 5.6), 5.6, M, 0, 1); }
    // the thing on its legs: up the front, across, and over a bridge to the balcony
    b(22.4, 0, 8.4, 3.2, 0.3, 2.7, M, 3, 1); for (const s of [-1, 1]) { b(22, s * 2.4, 6.8, 1.6, 0.3, 2.7, M, 3, 1); b(22, s * 3.8, 3.6, 1.2, 0.3, 2.7, M, 3, 1); b(22, s * 4.25, 3.6, 0.3, 1, 3, M, 3, 1); for (const e of [-1, 1]) { b(22 + e * 2.5, s * 3.35, 1.7, 0.3, 1, 3, M, 3, 1); b(22 + e * 3.3, s * 2.4, 0.3, 1.7, 1, 3, M, 3, 1); b(22 + e * 3.75, s * 1.6, 0.9, 0.3, 1, 3, M, 3, 1); } }
    b(22, 0, 6.4, 6.4, 0.25, 5.75, M, 3, 1); b(22, 0, 1.2, 1.2, 0.9, 3, M, 3, 1); for (const s of [-1, 1]) for (const e of [-1, 1]) k.drum((22 + e * 2.6) * q, s * 2.6 * q, 0.72, 2.7, G, M, 0);
    u(15.6, 0, 5.2, 2.2, 3, 0, G, W, 3, 0.2); b(27.32, 0, 1.44, 2.4, 0.3, 2.7, M, 3);
    b(29.85, 0, 3.6, 19.3, 0.3, 2.7, W, 4); b(28.12, -5.43, 0.1, 8.4, 1, 3, B, 5); b(28.12, 4.25, 0.1, 6.1, 1, 3, B, 5); u(24.35, 8.5, 7.4, 2.2, 3, 0, G, W, 3, 0.2); for (const s of [-1, 1]) b(28.4, s * 4.4, 0.35, 0.35, 2.7, 0, M, 3);
    b(30.6, -7.8, 1.4, 1.4, 1.1, 3, W, 4); b(31, 0.4, 1.1, 5, 1, 0, M, 3); b(30.4, -7.6, 2, 2, 1.4, 0, W, 4); b(13.7, -8.3, 1.5, 2.2, 1.9, 0, M, 1); b(14, 8, 1.7, 1.7, 1.3, 0, W, 4);
    // the wing: a low room, and its roof to lie on
    k.room(24.5 * q, 12.8 * q, 15, 5.6, 2.7, G, P, 1, o([[3, 0, 14.4, 0, 2.7], [2, 0.2, 2.2, 0, 2.4], [1, -5.4, 2.2, 0, 2.4], [0, 0, 2.2, 0, 2.4]]), 0.3, 0); b(24.5, 12.85, 15.3, 5.7, 0.3, 2.7, M, 3, 2);
    b(17, 11.5, 0.3, 3, 0.9, 3, P, 1); b(28.7, 15.55, 5.4, 0.3, 0.9, 3, P, 1); b(24.8, 12, 1.7, 1.7, 1.1, 3, M, 3); u(27.6, 16.8, 7, 2.2, 3, 2, G, W, 3, 0.2); b(23, 16.8, 2.2, 2.2, 0.3, 2.7, M, 3); for (const x of [22.1, 23.9]) b(x, 17.7, 0.2, 0.2, 2.7, 0, M, 3);
    b(24, 13.2, 3, 1.1, 0.95, 0, M, 3); b(30.4, 14.4, 1.3, 1.3, 1.2, 0, W, 4);
    // the tower
    b(29, -27, 6, 6, 0.3, 4.3, M, 3); u(27, -19.2, 2.2, 9.6, 4.6, 3, G, W, 3, 0.2); for (const x of [26.2, 31.8]) for (const z of [-29.8, -24.2]) b(x, z, 0.35, 0.35, 4.3, 0, M, 3); k.drum(29.8 * q, -27.8 * q, 0.95, 2.6, G + 4.6, M, 0); b(29, -29.9, 6, 0.1, 0.95, 4.6, B, 5); b(31.9, -27, 0.1, 5.8, 0.95, 4.6, B, 5); b(26.1, -27, 0.1, 5.8, 0.95, 4.6, B, 5); b(30.1, -24.1, 3.6, 0.1, 0.95, 4.6, B, 5); b(29, -27, 2.4, 2.4, 1.2, 0, W, 4);
    // the hut, with somebody's desk in it
    k.room(13.6 * q, 27 * q, 4.6, 4.6, 2.6, G, P, 0, o([[0, -0.6, 2.1, 0, 2.3], [3, -0.2, 2.6, 1, 2.1], [2, 0, 2.8, 1, 2.1], [1, 0, 2.4, 1, 2.1]]), 0.25, 0.25); b(12.9, 27.35, 2.9, 0.7, 0.9, 0, W, 4); b(12.7, 28.45, 0.9, 0.8, 1.2, 0, W, 4, 1);
    // on the runway: a fuel lorry, low walls, crates. The two edges are left open from end to end
    b(2.9, -17, 2.5, 6.4, 2.3, 0, M, 1); b(-2.6, -9.6, 3.4, 0.6, 1, 0, S, 0); b(2.8, 6.2, 1.5, 1.5, 1.3, 0, W, 4); b(2.9, 7.8, 1.3, 1.3, 1.1, 0, W, 4); b(-2.4, -28, 3.4, 0.6, 1, 0, S, 0); b(9.4, 19.6, 0.6, 3.4, 1, 0, S, 0);
    // the yards
    k.drum(15.4 * q, -19.4 * q, 1.7, 3, G, M, 0); k.drum(19.6 * q, -19.4 * q, 1.7, 3, G, M, 0); b(21.4, -13.6, 3, 1.6, 1.5, 0, M, 3); b(12.4, -28.6, 2, 2, 1.4, 0, W, 4); b(18.4, -31, 4, 0.8, 1, 0, S, 0); b(10, -23.6, 0.6, 3.4, 1, 0, S, 0);
    b(28, 30, 6, 2.5, 2.6, 0, M, 1); b(24.1, 30, 1.7, 1.7, 1.3, 0, W, 4); b(22.6, 23, 2, 2, 1.4, 0, W, 4); b(29.4, 22.6, 3.4, 0.6, 1, 0, S, 0); b(16.4, 32, 0.6, 3.4, 1, 0, S, 0); b(34.4, 18, 1.4, 2.6, 1.1, 0, W, 4); b(34.6, -16.6, 1.4, 2.6, 1.1, 0, W, 4);
    for (const [x, z] of TREES) b(x, z, 0.5, 0.5, 2.4, 0, W, 4, 1); for (const [x, z] of CACTI) b(x, z, 0.6, 0.6, 2.6, 0, W, 4, 1); for (const [x, z, r, h] of ROCKS) { b(x, z, r * 1.5, r * 1.1, h * 0.8, 0, S, 0, 1); b(x, z, r * 1.1, r * 1.5, h * 0.8, 0, S, 0, 1); }
    // under the runway
    box(-3.1 * q, -6.2 * q, 1.5, 1.5, 1.2, 0, W, 4); box(3 * q, -1.8 * q, 1.1, 3, 1, 0, M, 3);
    const n = q > 0 ? 'East' : 'West';
    post(n + ' deck', 23.8 * q, G + 3, 1.9 * q); post(n + ' balcony', 29.6 * q, G + 3, -4 * q); post(n + ' wing roof', 18.6 * q, G + 3, 14.2 * q); post(n + ' tower', 27.6 * q, G + 4.6, -28 * q); post(n + ' container', 28 * q, G + 2.6, 30 * q); post(n + ' runway edge', 6 * q, G, -25 * q); post(n + ' hangar door', 13.6 * q, G, 5 * q);
    part(n + ' passage', 13 * q, 0, -6.1 * q); part(n + ' hangar, under the deck', 22 * q, G, 0.6 * q); part(n + ' hangar, back', 30 * q, G, 5.6 * q); part(n + ' wing', 27 * q, G, 12.4 * q); part(n + ' hut', 14.4 * q, G, 26 * q); part('Behind the ' + n.toLowerCase() + ' tanks', 17.5 * q, G, -22.6 * q); part(n + ' back line', 37.4 * q, G, -8 * q); part(n + ' north corner', 37.6 * q, G, -37.6 * q); part(n + ' south corner', 37.8 * q, G, 37.6 * q); part('Under the ' + n.toLowerCase() + ' tower', 31 * q, G, -25.4 * q); part(n + ' landing', 23 * q, G + 3, 16.8 * q);
  }
  k.drum(0, 0, 1.25, 3.05, 0, M, 0); box(0, 0, 2.6, 4.4, 1.7, G, W, 4, 1); part('Under the runway', 2.6, 0, 4); part('Middle of the runway', 4, G, 1);
  const line = (q) => [-12, -8.6, -5.2, -1.8, 1.6, 5, 8.4, 11.8].map((z) => [37.4 * q, G, z * q]);
  return k.done({ spawns: [line(1), line(-1)] });
}

// ======== the ink, the light, the sky
const press = ['#161642', '#7c3d63', '#aeabdb', '#f7efdf', '#ffa53a', '#3f4c9c'];
const look = {
  wallH: 1.15, flags: [[8.6, G + 3.4, -31.4], [-8.6, G + 3.4, 31.4]], fogNear: 74, fogFar: 460, pal: ['#a49cbc', '#7d5a86', '#ffb04a', '#5e587c', '#a0889c', '#ffb04a'], pal2: ['#8a82a6', '#5e3f6c', '#e08a2a', '#453f62', '#7c6680', '#e08a2a'], wall: ['#5e587c', '#453f62'], ground: '#a49cbc', fog: '#3f4c9c',
  sun: '#dfe4ff', sunI: 3, sunDir: [0.6, 0.52, 0.6], turn: 2.86, sky: '#aab4f0', earth: '#6a5a80', hemi: 1.1, env: 0.7, exposure: 1, tint: [1, 1, 1.03], bloom: 0.7, wet: 0, tile: 60, motes: { col: '#dfe4ff', big: 9 },
};
const sky = { grad: [[0, '#07071a'], [0.45, '#12102c'], [0.7, '#2a2448'], [0.86, '#54466e'], [1, '#7a6690']], sun: [0.305, 0.815, 430, '#8f8fcc', 'rgba(128,126,190,.75)'], stars: 230, bands: band(16, '96,88,140', '26,22,52', 0.6, 0.9, 300, 900, 10), flow: (x, y) => Math.sin(x * TAU * 3 + y * 4) * 0.16 };
// the floor of the passage. The desert itself is painted further down
function floor(x, { P: p, k, N, r }) {
  x.fillStyle = '#8f88a8'; x.fillRect(0, 0, N, N); for (let i = 0; i < 900; i++) { x.fillStyle = r() > 0.5 ? 'rgba(20,14,40,.16)' : 'rgba(255,250,255,.12)'; x.fillRect(r() * N, r() * N, k * (0.2 + r()), k * (0.1 + r() * 0.4)); }
  x.fillStyle = '#ffb04a'; for (const q of [1, -1]) for (const s of [-1.05, 1.05]) x.fillRect(p(q > 0 ? 5 : -27), p(-6.1 * q + s - 0.06), 22 * k, 0.12 * k); x.strokeStyle = '#ffb04a'; x.lineWidth = k * 0.12; x.beginPath(); x.arc(p(0), p(0), 2.2 * k, 0, TAU); x.stroke();
}
const LAMPS = [[10.4, -11.6, 4.2, 5.6], [10.6, 15.4, 4.2, 5.4], [16.9, 24.6, 3.4, 5], [24.4, -15.2, 4, 5], [33.4, 13.2, 3.6, 4.6], [33.2, 5.6, 0, 3.6], [30.6, 26.4, 4, 4.6], [13.4, -31.6, 4, 4.6]]; // x, z, height of the post (0: on a wall), how wide the pool is

// the desert, seen from above: sand combed by the wind, the runway, two aprons, the floors of the hangars
function sand(L) {
  const A = 46, N = 2048, c = canvas(N, N), x = c.getContext('2d'), r = rand(51), k = N / (A * 2), p = (v) => (v + A) * k, R = (x0, z0, w, d, col) => { x.fillStyle = col; x.fillRect(p(x0), p(z0), w * k, d * k); };
  x.fillStyle = '#c3bcd3'; x.fillRect(0, 0, N, N); x.lineCap = 'round';
  for (let i = 0; i < 230; i++) { const y0 = -46 + i * 0.4, l = r() * 60 - 45, n = 5 + r() * 26; x.strokeStyle = i % 3 ? 'rgba(92,72,128,.2)' : 'rgba(255,252,244,.42)'; x.lineWidth = k * (0.05 + r() * 0.13); x.beginPath(); for (let q = 0; q <= n; q += 0.7) x.lineTo(p(l + q), p(y0 + Math.sin((l + q) * 0.3 + i * 0.16) * 0.7 + Math.sin((l + q) * 0.09 + i * 0.05) * 1.8)); x.stroke(); }
  for (let i = 0; i < 700; i++) { x.fillStyle = r() > 0.4 ? 'rgba(84,58,110,.4)' : 'rgba(255,252,244,.5)'; const s = k * (0.05 + r() * r() * 0.16); x.beginPath(); x.ellipse(r() * N, r() * N, s * 1.4, s, r() * 3, 0, TAU); x.fill(); }
  // aprons, a road round the back of each hangar, tyre marks
  for (const q of [1, -1]) { const F = (x0, z0, w, d, col) => (q > 0 ? R(x0, z0, w, d, col) : R(-x0 - w, -z0 - d, w, d, col)); F(6.4, -8.4, 5.8, 16.8, '#a098b4'); F(12, -10, 20, 20, '#9088a6'); F(17, 10, 15, 5.6, '#a79fbc'); F(11.4, 24.8, 4.4, 4.4, '#a098b4');
    for (let i = 13.6; i < 32; i += 3) F(i, -10, 0.07, 20, 'rgba(40,28,64,.5)'); for (let i = -8; i < 10; i += 3) F(12, i, 20, 0.07, 'rgba(40,28,64,.5)'); F(6.6, -5.6, 6, 0.18, '#ffb04a'); F(6.6, 5.4, 6, 0.18, '#ffb04a');
    x.strokeStyle = '#ffb04a'; x.lineWidth = k * 0.16; x.beginPath(); x.arc(p(22 * q), 0 + p(0), 5.7 * k, 0, TAU); x.stroke(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; x.save(); x.translate(p(22 * q + Math.cos(a) * 6.1), p(Math.sin(a) * 6.1)); x.rotate(a); x.fillStyle = '#ffb04a'; x.fillRect(-0.2 * k, -0.24 * k, 0.4 * k, 0.24 * k); x.restore(); }
    x.strokeStyle = 'rgba(84,58,110,.42)'; x.lineWidth = k * 0.26; for (const e of [0, 1.7]) { x.beginPath(); x.moveTo(p(6 * q), p((20 + e) * q)); x.bezierCurveTo(p(18 * q), p((21 + e) * q), p(26 * q), p((26 + e) * q), p(42 * q), p((21 + e) * q)); x.stroke(); x.beginPath(); x.moveTo(p(6 * q), p((-34 - e) * q)); x.bezierCurveTo(p(16 * q), p((-37 + e) * q), p(24 * q), p((-28 - e) * q), p(42 * q), p((-33 - e) * q)); x.stroke(); } }
  R(-7, -A, 14, A * 2, '#6d6486'); R(-6.9, -A, 0.2, A * 2, '#f7efdf'); R(6.7, -A, 0.2, A * 2, '#f7efdf'); for (let i = -26; i < 26; i += 5) R(-0.16, i, 0.32, 2.8, '#f7efdf');
  for (const s of [-1, 1]) { for (let i = -5; i <= 5; i++) if (i) R(i * 1.05 - 0.3, s > 0 ? 34.4 : -37.8, 0.6, 3.4, '#f7efdf'); x.save(); x.translate(p(0), p(s * 30)); x.rotate(s > 0 ? 0 : Math.PI); x.font = `800 ${4.2 * k}px "Avenir Next Condensed", "Arial Narrow", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f7efdf'; x.fillText('51', 0, 0); x.restore(); }
  for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(24,14,40,.3)'; x.lineWidth = k * 0.2; const a = r() * 9 - 4.5, b = r() * 60 - 34; x.beginPath(); x.moveTo(p(a), p(b)); x.lineTo(p(a + r() - 0.5), p(b + 4 + r() * 10)); x.stroke(); }
  for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(200,192,220,.4)'; x.beginPath(); x.ellipse(p((r() > 0.5 ? 1 : -1) * (6.4 + r() * 0.8)), p(r() * 88 - 44), k * (0.2 + r() * 0.5), k * (0.6 + r() * 1.6), 0, 0, TAU); x.fill(); } // sand coming back over the edge
  for (const e of [0, 1]) { R(-A, e ? A - 0.4 : -A, A * 2, 0.4, '#c3bcd3'); R(e ? A - 0.4 : -A, -A, 0.4, A * 2, '#c3bcd3'); R(-7, e ? A - 0.4 : -A, 14, 0.4, '#6d6486'); for (const s of [-6.9, 6.7]) R(s, e ? A - 0.4 : -A, 0.2, 0.4, '#f7efdf'); }
  // where the lander burned the floor, and shade where things meet the ground
  { const g = x.createRadialGradient(p(-22), p(0), k, p(-22), p(0), 8 * k); g.addColorStop(0, 'rgba(24,14,40,.6)'); g.addColorStop(1, 'rgba(24,14,40,0)'); x.fillStyle = g; x.fillRect(p(-32), p(-10), 20 * k, 20 * k); }
  x.save(); const off = N * 3; x.shadowColor = 'rgba(10,6,30,.7)'; x.shadowOffsetX = off; x.fillStyle = '#000'; for (const [bx, bz, w, d, h, y0] of L.solids) if (Math.abs(y0 - G) < 0.05 && w < 60) { x.shadowBlur = k * Math.min(1.1, 0.3 + h * 0.2); x.fillRect(p(bx - w / 2) - off, p(bz - d / 2), w * k, d * k); } x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [t, A];
}

// ======== small tools of this place
const bx = (o, x, y, z, w, h, d, a, b = a, kind = LEAF, ry = 0, B0 = o.near) => B0.box(x, y, z, w, h, d, C(a), C(b), kind, (x * 0.37 + z * 0.61) % 5 + 5, ry);
const put = (o, g, m, a, b = a, B0 = o.near) => { B0.geo(g, m, [1, 1, 1], C(a), C(b), LEAF, o.r() * 5); g.dispose(); };
const rot = (o, ry) => (x, y, z, rx = 0, r2 = 0, rz = 0, sx = 1, sy = 1, sz = 1) => o.place(0, 0, 0, 0, ry, 0).multiply(o.place(x, y, z, rx, r2, rz, sx, sy, sz));
// things with colours of their own: two flat tones and a hatch between, printed like the rest but not from its six inks
class Heap {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, m, col) { const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position, b = q.attributes.normal, v = new V3(), nm = new THREE.Matrix3().getNormalMatrix(m), k = C(col); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(k.r, k.g, k.b); } g.dispose(); if (q !== g) q.dispose(); return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g; }
}
const toon = (dir, shade = '#4a4684', rim = '#8fa4ff') => new THREE.ShaderMaterial({
  vertexColors: true, uniforms: { uL: { value: new V3(...dir).normalize() }, uS: { value: C(shade) }, uR: { value: C(rim) }, uHat: INK.uHat },
  vertexShader: 'varying vec3 vN, vC, vV; void main(){ vN = mat3(modelMatrix) * normal; vC = color; vec4 w = modelMatrix * vec4(position, 1.); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vN, vC, vV; uniform vec3 uL, uS, uR; uniform float uHat; void main(){ vec3 n = normalize(vN), v = normalize(vV); float k = dot(n, uL), ln = sin((gl_FragCoord.x + gl_FragCoord.y) * .9 / uHat) * .5 + .5, th = mix(-.06, .16, ln);
    vec3 c = mix(vC * uS, vC, smoothstep(th - .03, th + .03, k)); float f = 1. - abs(dot(n, v)); c = mix(c, uR, smoothstep(.72, .8, f) * .55 * step(k, .3)); gl_FragColor = vec4(c, 1.); }`,
});
const flatM = (k = 1) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); m.color.setScalar(k); return m; };

// ======== the canyon: one long wall, bent round the base and open to the north, in seven beds of rock
const LINE = [[-104, -330], [-80, -210], [-66, -120], [-57, -60], [-55, -10], [-54, 28], [-44, 52], [-22, 63], [0, 66], [22, 63], [44, 52], [54, 28], [55, -10], [57, -60], [66, -120], [80, -210], [104, -330]];
const curve = new THREE.CatmullRomCurve3(LINE.map(([x, z]) => new V3(x, 0, z)));
const BED = [0, 0.2, 0.37, 0.43, 0.63, 0.83, 0.9, 1];
const wob = (s, a) => Math.sin(s * 0.17 + a) * 0.5 + Math.sin(s * 0.43 + a * 2.3) * 0.3 + Math.sin(s * 1.13 + a * 4.1) * 0.2;
const LEN = curve.getLength(), rimH = (s) => 12.2 + wob(s, 1.4) * 2.8 + Math.max(0, wob(s * 0.4, 5)) * 5 + (Math.abs(s - LEN / 2) > 190 ? 6 : 0);
const back = (s, i) => i * 1.05 + Math.round((wob(s, i * 0.35) * 1.8 + wob(s * 0.31, 9) * 3.2) * 2.2) / 2.2;
/** the top front edge of the canyon, s metres along it */
function rim(s) { const u = s / LEN, p = curve.getPointAt(u), t = curve.getTangentAt(u), n = new V3(t.z, 0, -t.x); if (n.dot(new V3(p.x, 0, p.z + 20)) < 0) n.negate(); return { p: p.clone().addScaledVector(n, back(s, 6)).setY(G + rimH(s)), n }; }
function canyon(o) {
  const cols = [['#8a5072', '#a06a88'], ['#4a2a48', '#7c4a6a'], ['#d8bccc', '#c8a4ba'], ['#8a5072', '#6a3a5c'], ['#57304f', '#8a5474'], ['#d8bccc', '#c0a0b4'], ['#8a5072', '#a87494']], step = 2.4, n = Math.floor(LEN / step), at = [];
  for (let j = 0; j <= n; j++) { const s = Math.min(LEN - 0.01, j * step), u = s / LEN, p = curve.getPointAt(u), t = curve.getTangentAt(u), q = new V3(t.z, 0, -t.x); if (q.dot(new V3(p.x, 0, p.z + 20)) < 0) q.negate(); at.push({ s, p, q, h: rimH(s) }); }
  const v = (a, off, y) => [a.p.x + a.q.x * off, G + y, a.p.z + a.q.z * off];
  for (let i = 0; i < 7; i++) {
    const pos = []; const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let j = 0; j < n; j++) { const a = at[j], b = at[j + 1], y0a = a.h * BED[i] - (i ? 0 : 0.6), y1a = a.h * BED[i + 1], y0b = b.h * BED[i] - (i ? 0 : 0.6), y1b = b.h * BED[i + 1], ia = back(a.s, i), ib = back(b.s, i), oa = i < 6 ? back(a.s, i + 1) : ia + 60, ob = i < 6 ? back(b.s, i + 1) : ib + 60, lean = i === 0 ? 1.6 : -0.12;
      quad(v(a, ia - lean, y0a), v(b, ib - lean, y0b), v(b, ib, y1b), v(a, ia, y1a)); const fl = i === 6 ? 13 : 0; quad(v(a, ia, y1a), v(b, ib, y1b), v(b, Math.max(ob, ib - 0.4), fl || y1b), v(a, Math.max(oa, ia - 0.4), fl || y1a)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    // which way round: the wall must face the base
    const nn = g.attributes.normal; { const m = 6 * 2 * (n >> 1), w = at[n >> 1]; if (nn.getX(m) * w.q.x + nn.getZ(m) * w.q.z > 0) { for (let e = 0; e < pos.length; e += 9) for (let f = 0; f < 3; f++) { const t = pos[e + 3 + f]; pos[e + 3 + f] = pos[e + 6 + f]; pos[e + 6 + f] = t; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); } }
    put(o, g, o.place(0, 0, 0), cols[i][0], cols[i][1], o.farB);
  }
  // table mountains far down the valley, either side of the moon
  for (const [x, z, r, h] of [[-120, -300, 34, 40], [92, -330, 40, 34], [-52, -350, 13, 27], [34, -345, 8, 20], [140, -260, 30, 46]]) for (let i = 0; i < 4; i++) { const g = new THREE.CylinderGeometry(r * (1 - i * 0.07), r * (1.05 - i * 0.05) + (i ? 0 : r * 0.35), h / 4, 9, 1); put(o, g, o.place(x, G + h / 4 * (i + 0.5), z, 0, i * 0.2 + x, 0), cols[i + 1][0], cols[i + 1][1], o.farB); }
}

// plants and stones of the desert
function joshua(o, B0, x, z, h, y = G) {
  const bark = ['#6e5674', '#4e3a5c'], tuft = (p, s) => { for (let i = 0; i < 13; i++) { const a = i * 2.4, e = 1.25 - i / 13 * 1.7, d = new V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), g = new THREE.ConeGeometry(0.085 * s, 0.72 * s, 3).translate(0, 0.36 * s, 0); B0.geo(g, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d), new V3(1, 1, 1)), [1, 1, 1], C(i % 3 ? '#9c96bc' : '#ded6e8'), C('#6a5a86'), LEAF, i); g.dispose(); } };
  const limb = (a, b, r0, r1) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, 6).translate(0, l / 2, 0); B0.geo(g, new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)), [1, 1, 1], C(bark[0]), C(bark[1]), LEAF, 1); g.dispose(); };
  const base = new V3(x, y - 0.1, z), fork = new V3(x + (o.r() - 0.5) * 0.4, y + h * 0.46, z + (o.r() - 0.5) * 0.4), t0 = o.r() * TAU, n = 3 + (o.r() * 2 | 0); limb(base, fork, h * 0.055, h * 0.042);
  for (let i = 0; i < n; i++) { const a = t0 + i / n * TAU, e = new V3(fork.x + Math.cos(a) * h * 0.2, fork.y + h * (0.14 + o.r() * 0.12), fork.z + Math.sin(a) * h * 0.2), f = new V3(e.x + Math.cos(a + 0.5) * h * 0.08, e.y + h * (0.1 + o.r() * 0.12), e.z + Math.sin(a + 0.5) * h * 0.08); limb(fork, e, h * 0.036, h * 0.03); limb(e, f, h * 0.03, h * 0.026); tuft(f, h * 0.19); }
}
function cactus(o, B0, x, z, h, y = G) {
  const r = h * 0.085, c = ['#8a86a8', '#5a4f78'], pipe = (px, py, pz, l, rr) => { cyl(o, B0, px, py + l / 2, pz, rr, rr, l, ...c, 9); const g = new THREE.SphereGeometry(rr, 9, 5, 0, TAU, 0, Math.PI / 2); put(o, g, o.place(px, py + l, pz), ...c, B0); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; bx(o, px + Math.cos(a) * rr * 0.98, py + l / 2, pz + Math.sin(a) * rr * 0.98, 0.03, l, 0.03, '#e6def0', '#e6def0', LEAF, a, B0); } };
  pipe(x, y, z, h, r); const a = o.r() * TAU; for (const [s, u, l] of [[1, 0.42, 0.36], [-1, 0.3, 0.42]]) { const X = x + Math.cos(a) * s * r * 2.7, Z = z + Math.sin(a) * s * r * 2.7; const g = new THREE.CylinderGeometry(r * 0.7, r * 0.7, r * 2.8, 8).rotateZ(Math.PI / 2); put(o, g, o.place((x + X) / 2, y + h * u, (z + Z) / 2, 0, -a, 0), ...c, B0); pipe(X, y + h * u - r * 0.3, Z, h * l, r * 0.7); }
}
function rock(o, B0, x, z, r, h, y = G) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, sd = o.r() * 9; for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.24 * Math.abs(Math.sin(p.getX(i) * 5 + sd) * Math.cos(p.getZ(i) * 4 + p.getY(i) * 3 + sd)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); put(o, g, o.place(x, y + h * 0.3, z, 0, sd, 0, r, h * 0.75, r * 0.86), '#a8809e', '#7a4c70', B0); }

// ======== the visitors. Small, round eyes, a quiet mouth, long fingers, freckles and one curl on top. Nobody shoots them and they shoot nobody
const SKIN = '#a8ecd0', SKIN2 = '#7fd0c4', TIP = '#ffe59a';
const face = new V3(0, 0, 1);
function headGeo() {
  const H0 = new Heap(), g = new THREE.SphereGeometry(0.3, 26, 20), p = g.attributes.position, I = new THREE.Matrix4(), at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.3, k = 0.66 + 0.52 * smooth(-0.95, 0.35, y); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (0.72 + 0.24 * smooth(-0.9, 0.2, y))); p.setY(i, p.getY(i) * (y < 0 ? 1.12 : 0.96)); } g.computeVertexNormals(); H0.add(g, I, SKIN);
  for (const [x, y, s] of [[-0.09, 0.2, 0.017], [0, 0.225, 0.02], [0.1, 0.195, 0.015], [0.05, 0.25, 0.012]]) H0.add(new THREE.SphereGeometry(s, 7, 5), at(x, y, 0.29 * Math.sqrt(Math.max(0, 1 - (y / 0.29) ** 2 - (x / 0.35) ** 2)) * 0.96, 0, 0, 0, 1, 1, 0.4), '#5fb0b4');
  for (const s of [-1, 1]) H0.add(new THREE.SphereGeometry(0.045, 10, 7), at(s * 0.185, -0.13, 0.195, 0, s * 0.7, 0, 1.2, 0.7, 0.25), '#ffb0b8');
  H0.add(new THREE.TorusGeometry(0.045, 0.0085, 5, 12, 2.1), at(0, -0.15, 0.206, 0.42, 0, Math.PI + 0.52), '#20204a');
  let a = new V3(0, 0.27, 0); for (let i = 0; i < 9; i++) { const t = i / 8, b = new V3(Math.sin(t * 4.2) * 0.07 * t * 1.6, 0.29 + t * 0.17 - Math.max(0, t - 0.7) * 0.12, -0.02); const d = b.clone().sub(a), l = d.length(); H0.add(new THREE.CylinderGeometry(0.013, 0.014, l * 1.15, 6), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)), SKIN2); a = b; } H0.add(new THREE.SphereGeometry(0.032, 10, 8), at(a.x, a.y, a.z), TIP);
  const E = new Heap(); for (const s of [-1, 1]) { E.add(new THREE.SphereGeometry(1, 18, 14), at(s * 0.135, 0, 0.222, 0, s * 0.42, s * -0.36, 0.083, 0.122, 0.05), '#12112e'); E.add(new THREE.SphereGeometry(0.026, 9, 7), at(s * 0.135 + 0.028, 0.052, 0.272, 0, 0, 0, 1, 1, 0.4), '#ffffff'); E.add(new THREE.SphereGeometry(0.012, 7, 5), at(s * 0.135 - 0.03, -0.045, 0.262, 0, 0, 0, 1, 1, 0.4), '#b8f0ff'); }
  return [H0.geo(), E.geo()];
}
const pipe = (h, a, b, r0, r1, col) => { const d = b.clone().sub(a), l = d.length(); h.add(new THREE.CylinderGeometry(r1, r0, l, 7).translate(0, l / 2, 0), new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)), col); h.add(new THREE.SphereGeometry(r1, 7, 6), new THREE.Matrix4().makeTranslation(b.x, b.y, b.z), col); };
// an arm from shoulder over elbow to wrist, and three long fingers that point along f and open along s
const arm = (h, a, e, w, f, s, col = SKIN) => { pipe(h, a, e, 0.034, 0.027, col); pipe(h, e, w, 0.027, 0.022, col); for (let i = -1; i < 2; i++) { const m = w.clone().addScaledVector(f, 0.1).addScaledVector(s, i * 0.055), t = w.clone().addScaledVector(f, 0.2 - Math.abs(i) * 0.03).addScaledVector(s, i * 0.085); pipe(h, w, m, 0.016, 0.014, col); pipe(h, m, t, 0.014, 0.017, col); } };
const v3 = (x, y, z) => new V3(x, y, z);
const HEADG = {}; // made once and shared
/** pose: stand, sit, float, wave, peek. Returns the group and the parts that move */
function visitor(o, mat, pose, size = 1) {
  if (!HEADG.g || HEADG.world !== o.group) { HEADG.g = headGeo(); HEADG.world = o.group; HEADG.eye = flatM(1); }
  const g = new THREE.Group(), b = new Heap(), head = new THREE.Mesh(HEADG.g[0], mat), eyes = new THREE.Mesh(HEADG.g[1], HEADG.eye), out = { g, head, eyes }, add = (h) => { const m = new THREE.Mesh(h.geo(), mat); g.add(m); return m; };
  const sph = (x, y, z, sx, sy, sz, col) => b.add(new THREE.SphereGeometry(1, 14, 10), new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion(), v3(sx, sy, sz)), col);
  head.add(eyes); g.add(head); let hy = 0.98;
  if (pose === 'peek') { hy = 0.12; for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { const x = s * 0.4 + i * 0.075; pipe(b, v3(x, -0.05, 0.02), v3(x, 0.02, 0.13), 0.024, 0.022, SKIN); pipe(b, v3(x, 0.02, 0.13), v3(x, -0.11, 0.17), 0.022, 0.024, SKIN); } }
  else {
    sph(0, 0.55, 0, 0.155, 0.235, 0.125, SKIN); sph(0, 0.52, 0.03, 0.115, 0.17, 0.11, '#d4f8e4'); pipe(b, v3(0, 0.7, 0), v3(0, 0.82, 0), 0.045, 0.04, SKIN2);
    if (pose === 'sit') { for (const s of [-1, 1]) { pipe(b, v3(s * 0.07, 0.38, 0.04), v3(s * 0.09, 0.56, 0.34), 0.045, 0.035, SKIN); pipe(b, v3(s * 0.09, 0.56, 0.34), v3(s * 0.06 + 0.03, 0.53, 0.68), 0.035, 0.028, SKIN); b.add(new THREE.SphereGeometry(1, 10, 8), new THREE.Matrix4().compose(v3(s * 0.06 + 0.03, 0.59, 0.72), new THREE.Quaternion(), v3(0.055, 0.1, 0.045)), SKIN2); } arm(b, v3(-0.14, 0.7, 0), v3(-0.32, 0.6, -0.12), v3(-0.16, 0.84, -0.17), v3(0.7, 0.4, 0), v3(0, 0.4, 0.8)); arm(b, v3(0.14, 0.7, 0), v3(0.32, 0.6, -0.12), v3(0.16, 0.84, -0.17), v3(-0.7, 0.4, 0), v3(0, 0.4, 0.8)); }
    else if (pose === 'float') { for (const s of [-1, 1]) { pipe(b, v3(s * 0.07, 0.38, 0), v3(s * 0.1, 0.2, 0.09), 0.045, 0.034, SKIN); pipe(b, v3(s * 0.1, 0.2, 0.09), v3(s * 0.08, 0.02, -0.03), 0.034, 0.028, SKIN); sph(s * 0.08, -0.03, 0.0, 0.05, 0.04, 0.09, SKIN2); arm(b, v3(s * 0.14, 0.68, 0), v3(s * 0.3, 0.56, 0.05), v3(s * 0.34, 0.72, 0.2), v3(s * 0.2, 0.8, 0.45), v3(1, 0, 0)); } }
    else if (pose === 'stand' || pose === 'wave') { arm(b, v3(-0.14, 0.68, 0), v3(-0.24, 0.48, 0.03), v3(-0.22, 0.28, 0.1), v3(0, -1, 0.1), v3(0, 0, 1)); if (pose === 'wave') { const h = new Heap(); arm(h, v3(0, 0, 0), v3(0.15, 0.02, 0.03), v3(0.23, 0.24, 0.06), v3(0.1, 1, 0), v3(1, 0, 0)); out.arm = add(h); out.arm.position.set(0.13, 0.68, 0); } else { arm(b, v3(0.14, 0.68, 0), v3(0.26, 0.5, 0.06), v3(0.22, 0.42, 0.24), v3(0, 0.2, 0.7), v3(1, 0, 0)); }
      out.legs = []; if (pose === 'stand') for (const s of [-1, 1]) { const h = new Heap(); pipe(h, v3(0, 0, 0), v3(s * 0.01, -0.33, 0), 0.046, 0.03, SKIN); h.add(new THREE.SphereGeometry(1, 10, 8), new THREE.Matrix4().compose(v3(s * 0.01, -0.35, 0.04), new THREE.Quaternion(), v3(0.055, 0.032, 0.095)), SKIN2); const l = add(h); l.position.set(s * 0.075, 0.385, 0); out.legs.push(l); } }
  }
  head.position.y = hy + (pose === 'peek' ? 0 : 0.1); out.hy = head.position.y; add(b); g.scale.setScalar(size); g.traverse((m) => { m.castShadow = false; }); out.blink = (t, d) => { const q = (t * 0.27 + d) % 1; eyes.scale.y = q < 0.03 ? 0.08 : 1; }; return out;
}

// ======== a saucer: hull, a string of lamps, a window on top, soft light underneath
const beamMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: C('#a8ffe0') }, a: { value: 1 } }, vertexShader: 'varying float vY; varying vec3 vN, vV; void main(){ vY = uv.y; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); vV = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vY; varying vec3 vN, vV; uniform vec3 c; uniform float a; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(c * a * vY * vY * smoothstep(0., .7, f) * .34, 1.); }' });
const lathe = (pts, n = 40, from = 0, len = TAU) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n, from, len);
function saucer(o, mat, glowM, col) {
  const g = new THREE.Group(), h = new Heap(), l = new Heap(), I = new THREE.Matrix4();
  h.add(lathe([[0.01, -0.62], [1.6, -0.6], [3.4, -0.34], [5.6, -0.02], [6.4, 0.16]]), I, '#8f98c8'); h.add(lathe([[6.4, 0.16], [6.3, 0.34], [4.2, 0.78], [2.5, 1.16], [2.2, 1.3]]), I, '#dfe6f4'); h.add(lathe([[2.34, 1.18], [2.34, 1.42], [2.16, 1.46]]), I, '#ffa53a');
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; h.add(new THREE.BoxGeometry(0.05, 0.05, 1.9), new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 0.68, 4.8)).multiply(new THREE.Matrix4().makeRotationX(0.21)), '#8f98c8'); l.add(new THREE.SphereGeometry(0.24, 10, 8), new THREE.Matrix4().makeTranslation(Math.sin(a) * 5.7, 0.02, Math.cos(a) * 5.7), i % 2 ? col : '#fff3d0'); }
  l.add(new THREE.CylinderGeometry(1.9, 1.5, 0.12, 30), new THREE.Matrix4().makeTranslation(0, -0.64, 0), col); g.add(new THREE.Mesh(h.geo(), mat), new THREE.Mesh(l.geo(), glowM));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 5.4, 15, 30, 1, true).translate(0, -8.2, 0), beamMat()); beam.material.uniforms.c.value.set(col); beam.renderOrder = 4; g.add(beam); g.userData.beam = beam;
  const glass = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.24, depthWrite: false, fog: false })); glass.position.y = 1.4; glass.scale.y = 0.92; glass.renderOrder = 3; g.add(glass); g.traverse((m) => { m.frustumCulled = true; }); return g;
}

// ======== the lights that fly in patterns. One set of points for all of them. Each fleet goes from one figure to the next and never stops moving
const Q = { x: 0, y: 0, s: 1 };
const FIG = {
  vee(i, n, t) { const row = i % 3, m = Math.ceil(n / 3), e = i / 3 | 0, s = e % 2 ? 1 : -1, j = Math.ceil(e / 2) / (m / 2), l = 1 - row * 0.24; Q.x = s * j * 1.05 * l; Q.y = 0.66 - row * 0.44 - j * 0.86 * l + Math.sin(t * 1.4 + row) * 0.03; Q.s = 1.25 - row * 0.2 - j * 0.2; },
  ring(i, n, t) { const k = i % 3 === 2, m = k ? Math.ceil(n / 3) : Math.ceil(n * 2 / 3), a = (k ? (i / 3 | 0) : i - (i / 3 | 0)) / m * TAU + t * (k ? -0.9 : 0.55), r = k ? 0.42 : 0.92; Q.x = Math.cos(a) * r; Q.y = Math.sin(a) * r * 0.86; Q.s = k ? 0.8 : 1; },
  tri(i, n, t) { const u = (i / n * 3 + t * 0.12) % 3, e = u | 0, f = u - e, a = TAU / 4 + e * TAU / 3 + Math.sin(t * 0.4) * 0.5, b = a + TAU / 3; Q.x = Math.cos(a) * (1 - f) + Math.cos(b) * f; Q.y = Math.sin(a) * (1 - f) + Math.sin(b) * f; Q.s = f < 0.08 || f > 0.92 ? 1.5 : 0.9; },
  snake(i, n, t) { const m = Math.ceil(n / 2), x = (i >> 1) / (m - 1) * 2 - 1, w = 1 - 0.75 * Math.max(0, x); Q.x = x * 1.3; Q.y = Math.sin(x * 4.6 - t * 2.1) * 0.36 + (i % 2 ? 0.1 : -0.1) * w; Q.s = 1.25 - (x + 1) * 0.32; },
  spiral(i, n, t) { const u = i / n, a = Math.sqrt(u) * 13 - t * 0.8, r = 0.08 + 0.92 * Math.sqrt(u); Q.x = Math.cos(a) * r; Q.y = Math.sin(a) * r * 0.9; Q.s = 0.7 + u * 0.6; },
  grid(i, n, t) { const w = Math.ceil(Math.sqrt(n * 1.7)), h = Math.ceil(n / w), a = (i % w) / (w - 1) * 2 - 1, b = (i / w | 0) / Math.max(1, h - 1) * 2 - 1, d = Math.hypot(a, b * 0.7), k = Math.sin(d * 5 - t * 2.6); Q.x = a * 1.1; Q.y = b * 0.62 + k * 0.09; Q.s = 0.95 + k * 0.4; },
  eight(i, n, t) { const a = i / n * TAU + t * 0.5; Q.x = Math.sin(a) * 1.12; Q.y = Math.sin(a * 2) * 0.46; Q.s = 0.85 + 0.45 * Math.max(0, Math.cos(a - t)); },
};
// az: where in the sky (0 east, 90 south, 180 west, 270 north, degrees), far, high, how much it sways and rises, size, dots, colours, figures
const FLEETS = [
  { az: 243, d: 128, y: 47, sway: 9, rise: 3, k: 15, n: 42, a: '#9dfff0', b: '#ffffff', f: ['vee', 'ring', 'spiral', 'tri'] },
  { az: 298, d: 128, y: 43, sway: 8, rise: 4, k: 14, n: 40, a: '#ffd27a', b: '#ffffff', f: ['spiral', 'eight', 'vee', 'grid'] },
  { az: 190, d: 100, y: 62, sway: 12, rise: 4, k: 12.5, n: 44, a: '#9dfff0', b: '#c9b8ff', f: ['grid', 'snake', 'ring', 'eight'] },
  { az: 350, d: 100, y: 62, sway: 12, rise: 4, k: 12.5, n: 44, a: '#ff9ad2', b: '#ffe2a0', f: ['ring', 'tri', 'snake', 'spiral'] },
  { az: 92, d: 110, y: 34, sway: 14, rise: 5, k: 13, n: 40, a: '#c0ff9a', b: '#ffffff', f: ['eight', 'vee', 'grid', 'ring'] },
  // these two go low, behind the edge of the canyon, and come up again
  { az: 140, d: 92, y: 19, sway: 26, rise: 9, k: 10, n: 26, a: '#ffd27a', b: '#ff9ad2', f: ['snake', 'vee', 'eight'] },
  { az: 222, d: 96, y: 20, sway: 24, rise: 9, k: 10, n: 26, a: '#a8c4ff', b: '#9dfff0', f: ['vee', 'snake', 'tri'] },
];
function fleets(o) {
  const N = FLEETS.reduce((a, f) => a + f.n, 0), pos = new Float32Array(N * 3), size = new Float32Array(N), col = new Float32Array(N * 3), g = new THREE.BufferGeometry(); let e = 0;
  for (const f of FLEETS) { const a = C(f.a), b = C(f.b), c = new THREE.Color(); for (let i = 0; i < f.n; i++, e++) { c.copy(a).lerp(b, i % 4 === 0 ? 1 : 0.12); c.toArray(col, e * 3); } }
  const pa = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), sa = new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pa); g.setAttribute('aS', sa); g.setAttribute('aC', new THREE.BufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 720 } },
    vertexShader: 'attribute float aS; attribute vec3 aC; uniform float uH; varying vec3 vC; varying float vP; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; vP = max(3.4 * uH / 720., aS * projectionMatrix[1][1] * uH / -p.z); gl_PointSize = vP * 1.3 + 2.; vC = aC; }',
    fragmentShader: 'varying vec3 vC; varying float vP; void main(){ float d = length(gl_PointCoord - .5) * (vP * 1.3 + 2.), r = vP * .5, o = r * 1.3 + .4; float a = 1. - smoothstep(o - .7, o + .3, d); if (a < .02) discard; vec3 c = mix(vC, vec3(1.), 1. - smoothstep(r * .3, r * .52, d)) * 1.12; gl_FragColor = vec4(mix(c, vec3(.012, .014, .06), smoothstep(r - .5, r + .4, d)), a); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; pts.name = 'fleets'; pts.onBeforeRender = (ren) => { const t = ren.getRenderTarget(); m.uniforms.uH.value = t ? t.height : ren.domElement.height; }; o.group.add(pts);
  const HOLD = 7.5, GO = 3.2;
  o.anim.push((t) => { let i0 = 0;
    for (let k = 0; k < FLEETS.length; k++) { const f = FLEETS[k], T = t + k * 3.7, u = T / (HOLD + GO), n = Math.floor(u), into = (u - n) * (HOLD + GO) - HOLD, A = FIG[f.f[n % f.f.length]], Z = FIG[f.f[(n + 1) % f.f.length]], az = (f.az + Math.sin(t * 0.07 + k * 1.9) * f.sway) * Math.PI / 180, ca = Math.cos(az), sa2 = Math.sin(az), y = f.y + Math.sin(t * 0.16 + k * 2.3) * f.rise, bank = Math.cos(t * 0.07 + k * 1.9) * 0.16, cb = Math.cos(bank), sb = Math.sin(bank);
      for (let i = 0; i < f.n; i++) { A(i, f.n, t); let x = Q.x, w = Q.y, s = Q.s; if (into > 0) { const h = smooth(0, 1, into / GO * 1.5 - (i / f.n) * 0.5); Z(i, f.n, t); x += (Q.x - x) * h; w += (Q.y - w) * h; s += (Q.s - s) * h; const lift = Math.sin(h * Math.PI) * 0.16; x *= 1 + lift; w *= 1 + lift; }
        const X = (x * cb - w * sb) * f.k, Y = (x * sb + w * cb) * f.k, j = (i0 + i) * 3; pos[j] = ca * f.d - sa2 * X; pos[j + 1] = G + y + Y; pos[j + 2] = sa2 * f.d + ca * X; size[i0 + i] = s * f.d * 0.0076; }
      i0 += f.n; }
    pa.needsUpdate = sa.needsUpdate = true; });
}

const AIR = { near: 0, pan: 0 }; // what the saucers tell the sound
// each saucer: in from behind the edge, slowly over, a dead stop, a tilt, and gone
const RUNS = [ // seconds of one round, offset, from (degrees, far, high) to, size, colour
  { T: 34, at: 3, a: [205, 105, 33], b: [262, 84, 34], k: 1, col: '#a8ffe0' },
  { T: 41, at: 21, a: [20, 100, 30], b: [318, 92, 36], k: 0.92, col: '#ffd27a' },
  { T: 47, at: 9, a: [128, 96, 27], b: [62, 80, 31], k: 0.86, col: '#ff9ad2' },
];
const polar = (v, d, r, y) => v.set(Math.cos(d * Math.PI / 180) * r, G + y, Math.sin(d * Math.PI / 180) * r);
function ships(o, mat, glowM) {
  const a = v3(0, 0, 0), b = v3(0, 0, 0), d = v3(0, 0, 0), L = RUNS.map((r) => { const g = saucer(o, mat, glowM, r.col); o.group.add(g); return g; });
  const pilot = visitor(o, mat, 'wave', 1.72); pilot.g.position.y = 0.35; L[0].add(pilot.g); const pal2 = visitor(o, mat, 'wave', 1.72); pal2.g.position.y = 0.35; L[1].add(pal2.g); const crew = [pilot, pal2];
  o.anim.push((t) => { let near = 0, pan = 0;
    for (let i = 0; i < 3; i++) { const r = RUNS[i], g = L[i], u = (t + r.at) % r.T, fly = r.T * 0.5, stop = fly + r.T * 0.2, go = stop + 1.5; polar(a, ...r.a); polar(b, ...r.b); g.visible = u < go; if (!g.visible) continue;
      const e = Math.min(1, u / fly), q = 1 - (1 - e) ** 1.35; g.position.lerpVectors(a, b, q); g.position.y += Math.sin(q * Math.PI) * 3 + Math.sin(t * 1.1 + i) * 0.25 - (1 - smooth(0, 0.16, e)) * 16; d.subVectors(b, a).setY(0).normalize(); let tilt = 0.1 * (1 - smooth(0.8, 1, e));
      if (u > stop - 1.4) tilt = -0.42 * smooth(stop - 1.4, stop - 0.3, u); let st = 1; if (u > stop) { const w = (u - stop) / 1.5; g.position.addScaledVector(d, w * w * w * 260); g.position.y += w * w * w * 120; st = 1 + w * w * 2.4; }
      g.scale.set(r.k, r.k, r.k); g.rotation.set(d.z * tilt * 1, 0, -d.x * tilt); g.scale.multiplyScalar(st > 1 ? 1 / st : 1); g.userData.beam.material.uniforms.a.value = u > stop - 1 ? 0.3 : 0.8 + Math.sin(t * 2.2 + i) * 0.2;
      const c = crew[i]; if (c) { const y = Math.atan2(-g.position.x, -g.position.z); c.g.rotation.y = y; c.arm.rotation.z = 0.25 + Math.sin(t * 5.4) * 0.42 * (Math.sin(t * 0.8 + i) > -0.3 ? 1 : 0); c.head.rotation.z = Math.sin(t * 1.3 + i) * 0.12; c.blink(t, i * 0.4); }
      const n = u > stop ? Math.max(0, 1 - (u - stop) / 1.5) : smooth(0, 0.35, e) * (1 - 0.35 * smooth(fly, fly + 1, u)); if (n > near) { near = n; pan = g.position.x / 105; } }
    AIR.near = near; AIR.pan = pan; });
}

// ======== all of it, far things first
const dress = {
  far(o) {
    canyon(o); for (let i = 0; i < 46; i++) { const a = o.r() * TAU, d = 45 + o.r() * 6, x = Math.cos(a) * d * 1.02, z = Math.sin(a) * d; if (Math.abs(x) < 12 || Math.abs(x) < 43 && Math.abs(z) < 43) continue; (i % 3 ? i % 3 === 1 ? joshua : cactus : (p, q, X, Z, h) => rock(p, q, X, Z, h * 0.5, h * 0.4))(o, o.farB, x, z, 3.4 + o.r() * 2.8); }
    for (let i = 0; i < 30; i++) { const z = -50 - o.r() * 130, x = (o.r() > 0.5 ? 1 : -1) * (13 + o.r() * 34); (i % 4 ? joshua : cactus)(o, o.farB, x, z, 4 + o.r() * 3); }
  },
  near(o) {
    const { L, group } = o, q12 = [1, -1];
    // ---- the ground
    const [tex, A] = sand(L), xs = [-260, -27, -19.6, 19.6, 27, 260], zs = [-430, -7.4, -4.8, 4.8, 7.4, 120], pos = [], uv = [], nor = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { if (i === 3 && j === 1 || i === 1 && j === 3) continue; for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const x = xs[i + a], z = zs[j + b]; pos.push(x, G, z); nor.push(0, 1, 0); uv.push((x + A) / (2 * A), 1 - (z + A) / (2 * A)); } }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const gm = floorMaterial(tex, { wet: 0, tile: 60 }), base = gm.onBeforeCompile, pools = []; gm.shadowSide = THREE.DoubleSide; for (const q of q12) for (const [x, z, , w] of LAMPS) pools.push(new V3(x * q, z * q, w));
    gm.onBeforeCompile = (s) => { base(s); s.uniforms.uPool = { value: pools }; s.uniforms.uWarm = { value: C('#ffc069') }; s.fragmentShader = s.fragmentShader.replace('uniform sampler2D uBrush;', `uniform sampler2D uBrush; uniform vec3 uPool[${pools.length}], uWarm;`).replace('#include <opaque_fragment>', `{ float w = 0.; for (int i = 0; i < ${pools.length}; i++) { float d = length(vWP.xz - uPool[i].xy) / uPool[i].z; w = max(w, 1. - d); }
      float hn = sin((gl_FragCoord.x - gl_FragCoord.y) * .9 / uHat) * .5 + .5, on = smoothstep(.0, .05, w - hn * .16 - .02), core = smoothstep(.0, .05, w - .5 - hn * .1); float g2 = kcLum(diffuseColor.rgb); if (abs(vWP.x) < 7.2 && g2 < .3) { float lt = kcLum(outgoingLight) / max(.001, kcLum(uMid)); outgoingLight = mix(uInk * .8, vec3(.075, .07, .235) * (.86 + .3 * smoothstep(.09, .16, g2)), clamp(lt, 0., 1.)); } vec3 pc = uWarm * mix(.34, 1., smoothstep(.12, .4, g2)); outgoingLight = mix(outgoingLight, mix(pc, mix(pc, vec3(1., .93, .74), .6), core), on); }\n#include <opaque_fragment>`); };
    gm.customProgramCacheKey = () => 'kc-floor-51'; const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.castShadow = true; group.add(ground);

    heaven(o);
    // ---- the moon. It is as wide as the mouth of the canyon
    { const N = 1024, c = canvas(N, N), x = c.getContext('2d'), r = rand(9), R = N * 0.49, disc = () => { x.beginPath(); x.arc(N / 2, N / 2, R, 0, TAU); }; x.save(); disc(); x.clip(); x.fillStyle = '#fbf1d6'; x.fillRect(0, 0, N, N);
      x.fillStyle = '#ddcfd2'; for (const [a, b, w, h, e] of [[0.34, 0.3, 0.17, 0.13, 0.3], [0.52, 0.24, 0.1, 0.08, 0], [0.27, 0.5, 0.1, 0.16, 0.2], [0.42, 0.44, 0.12, 0.09, -0.4], [0.64, 0.36, 0.11, 0.09, 0.5], [0.72, 0.5, 0.07, 0.1, 0.2], [0.38, 0.62, 0.09, 0.06, 0.2]]) for (let i = 0; i < 12; i++) { x.beginPath(); x.ellipse((a + (r() - 0.5) * w * 0.9) * N, (b + (r() - 0.5) * h * 0.9) * N, w * N * (0.3 + r() * 0.42), h * N * (0.3 + r() * 0.42), e + r(), 0, TAU); x.fill(); }
      for (let i = 0; i < 54; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.45, s = (0.007 + r() ** 3 * 0.05) * N, X = (0.5 + Math.cos(a) * d) * N, Y = (0.5 + Math.sin(a) * d) * N, sq = Math.sqrt(1 - (d / 0.5) ** 2 * 0.8); x.save(); x.translate(X, Y); x.rotate(a); x.scale(sq, 1); x.fillStyle = '#c3b2c4'; x.beginPath(); x.arc(0, 0, s, 0, TAU); x.fill(); x.fillStyle = '#fff9e6'; x.beginPath(); x.arc(s * 0.2, s * 0.16, s * 0.86, 0, TAU); x.fill(); x.fillStyle = i % 2 ? '#ede0d2' : '#e2d4d2'; x.beginPath(); x.arc(s * 0.12, s * 0.1, s * 0.7, 0, TAU); x.fill(); x.restore(); }
      x.strokeStyle = 'rgba(255,250,232,.75)'; for (const [a, b] of [[0.55, 0.78], [0.3, 0.28]]) for (let i = 0; i < 17; i++) { const e = i / 17 * TAU + r() * 0.2, l = (0.06 + r() * 0.16) * N; x.lineWidth = 2 + r() * 5; x.beginPath(); x.moveTo(a * N + Math.cos(e) * 22, b * N + Math.sin(e) * 22); x.lineTo(a * N + Math.cos(e) * l, b * N + Math.sin(e) * l); x.stroke(); }
      for (let i = 0; i < 70; i++) for (let j = 0; j < 70; j++) { const X = (i + (j % 2) * 0.5) / 70 * N, Y = j / 70 * N, d = Math.hypot(X - N * 0.36, Y - N * 0.36) / N, k = (d - 0.44) * 24; if (k > 0) { x.fillStyle = '#b79fc0'; x.beginPath(); x.arc(X, Y, Math.min(9, k * 1.6), 0, TAU); x.fill(); } } x.restore();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.CircleGeometry(104, 96), new THREE.MeshBasicMaterial({ map: t, fog: false, depthWrite: false })); m.material.color.setScalar(0.93); const az = -96 * Math.PI / 180, el = 16 * Math.PI / 180; m.position.set(Math.cos(az) * Math.cos(el) * 400, G + Math.sin(el) * 400, Math.sin(az) * Math.cos(el) * 400); m.lookAt(0, G, 0); m.renderOrder = -9; m.name = 'moon'; group.add(m); }

    // ---- the passage and the room under the runway
    const wallC = ['#a59dbc', '#7e769c'], T = 0.4, h = G - 0.05; for (const q of q12) { bx(o, 16 * q, h / 2, (-7.4 - T / 2) * q, 22, h, T, ...wallC, KIND.wall); bx(o, 16 * q, h / 2, (-4.8 + T / 2) * q, 22, h, T, ...wallC, KIND.wall); bx(o, 12.3 * q, (3.05 + h) / 2, -6.1 * q, 14.6, h - 3.05, 2.6, ...wallC); bx(o, (5 + T / 2) * q, h / 2, 1.85 * q, T, h, 13.3 - 0.8, ...wallC, KIND.wall); bx(o, (5 + T / 2) * q, h / 2, -8.05 * q, T, h, 0.5, ...wallC, KIND.wall); bx(o, 0, h / 2, (8.5 + T / 2) * q, 10.8, h, T, ...wallC, KIND.wall);
      for (let x = 7; x < 19; x += 3) { for (const z of [-7.33, -4.87]) bx(o, x * q, 1.5, z * q, 0.24, 3, 0.14, '#5e587c', '#453f62'); bx(o, x * q, 2.97, -6.1 * q, 0.24, 0.14, 2.6, '#5e587c', '#453f62'); bx(o, (x + 1.5) * q, 2.98, -6.1 * q, 1.5, 0.1, 0.3, '#2a2448'); strip(o, (x + 1.5) * q, 2.92, -6.1 * q, 1.3, 0.16); }
      for (const z of [-7.27, -4.93]) cyl(o, o.near, 12.3 * q, z < -6 ? 2.6 : 2.4, z * q, 0.07, 0.07, 14.4, '#ffb04a', '#e08a2a', 7, LEAF, 0, Math.PI / 2);
      for (const [x, z, w, d] of [[23.3, -7.5, 7.8, 0.16], [23.3, -4.7, 7.8, 0.16], [19.5, -6.1, 0.16, 2.7]]) bx(o, x * q, G + 0.04, z * q, w, 0.1, d, '#ffb04a', '#e08a2a'); }
    bx(o, 0, (3.05 + h) / 2, 0, 10.4, h - 3.05, 17, ...wallC); for (const z of [-6, -3, 3, 6]) { bx(o, 0, 2.98, z, 6, 0.1, 0.3, '#2a2448'); strip(o, 0, 2.92, z, 5.6, 0.16); }
    for (const [x, z, r, hh, y] of L.drums.filter((d) => d[4] < 1)) { cyl(o, o.near, x, y + hh / 2, z, r, r, hh, '#5e587c', '#453f62', 24); for (const e of [0.3, 1.1, 1.9, 2.7]) cyl(o, o.near, x, e, z, r + 0.07, r + 0.07, 0.16, '#ffb04a', '#e08a2a', 24); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; pane(o, x + Math.sin(a) * (r + 0.02), 1.5, z + Math.cos(a) * (r + 0.02), 0.3, 0.42, a, '#9dfff0', 1.3); } }
    o.lampAt(0, 2.8, 0, '#c8fff0', 70, 19); for (const q of q12) o.lampAt(14.5 * q, 2.4, -6.1 * q, '#c8fff0', 20, 13);
    for (const q of q12) { for (let i = 0; i < 4; i++) bx(o, (4.75) * q, 1.1 + 0, (1.2 + i * 1.5) * q, 0.4, 2.2, 1.3, i % 2 ? '#7d7698' : '#5e587c', '#453f62', KIND.metal); for (let i = 0; i < 4; i++) for (let e = 0; e < 3; e++) pane(o, 4.54 * q, 1.7 - e * 0.32, (0.85 + i * 1.5 + e * 0.3) * q, 0.18, 0.12, -Math.PI / 2 * q, ['#9dfff0', '#ffd27a', '#ff9ad2'][(i + e) % 3], 1.3); }

    // ---- the hangars
    for (const q of q12) { const X = (x) => x * q;
      const shell = (rr, x0, x1, up, a, b) => { const pts = [], n = 26; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; pts.push([Math.cos(t) * (10 + rr), 5.6 + Math.sin(t) * (3.4 + rr)]); } const ps = []; for (let i = 0; i < n; i++) { const [z0, y0] = pts[i], [z1, y1] = pts[i + 1], A1 = [x0, y0, z0], B1 = [x1, y0, z0], C1 = [x1, y1, z1], D1 = [x0, y1, z1]; ps.push(...(up ? [...A1, ...C1, ...B1, ...A1, ...D1, ...C1] : [...A1, ...B1, ...C1, ...A1, ...C1, ...D1])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.computeVertexNormals(); put(o, g, o.place(0, G, 0, 0, q > 0 ? 0 : Math.PI, 0), a, b); };
      shell(0.12, 11.7, 32.3, true, '#b4adcc', '#8a82a6'); shell(-0.02, 11.7, 32.3, false, '#6a6288', '#524a70');
      for (let x = 12; x <= 32; x += 2.5) { const g = new THREE.TorusGeometry(1, 0.012, 4, 30, Math.PI).rotateY(Math.PI / 2); put(o, g, o.place(X(x), G + 5.6, 0, 0, 0, 0, 8, 3.56, 10.16), '#6a6288', '#524a70'); const g2 = new THREE.TorusGeometry(1, 0.016, 4, 26, Math.PI).rotateY(Math.PI / 2); put(o, g2, o.place(X(x + 0.01), G + 5.6, 0, 0, 0, 0, 9, 3.3, 9.8), '#8a5a86', '#6a3f6c'); }
      for (const [x, s] of [[12.02, -1], [31.98, 1]]) { const sh = new THREE.Shape(); sh.moveTo(-9.98, 0); for (let i = 0; i <= 26; i++) { const t = Math.PI - i / 26 * Math.PI; sh.lineTo(Math.cos(t) * 9.98, Math.sin(t) * 3.38); } const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15).rotateY(Math.PI / 2); put(o, g, o.place(X(x - s * 0.15), G + 5.6, 0), '#a49cbc', '#8a82a6'); }
      // front: the track the doors run on, braces, lamps, a row of high windows
      bx(o, X(11.86), G + 4.86, 0, 0.3, 0.34, 20.4, '#ffb04a', '#e08a2a'); for (const s of [-1, 1]) for (const [z0, z1] of [[5.7, 9.9]]) { for (const y of [0.3, 2.3, 4.4]) bx(o, X(11.92), G + y, s * (z0 + z1) / 2, 0.14, 0.16, z1 - z0, '#5e587c', '#453f62'); for (const z of [z0, z1]) bx(o, X(11.92), G + 2.3, s * z, 0.14, 4.5, 0.18, '#5e587c', '#453f62'); for (const e of [0, 1]) { const g = new THREE.BoxGeometry(0.1, 0.12, 4.6); put(o, g, o.place(X(11.92), G + 1.3 + e * 2.05, s * (z0 + z1) / 2, (e ? 1 : -1) * 0.44, 0, 0), '#5e587c', '#453f62'); } }
      for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) pane(o, X(11.97), G + 6.5 - Math.abs(i) * 0.12, i * 2.05, 1.3, 0.7, -Math.PI / 2 * q, '#ffc069', 1.05);
      for (const z of [-6.4, 6.4]) { bx(o, X(11.6), G + 5.36, z, 0.7, 0.1, 0.16, '#2a2448'); const g = new THREE.ConeGeometry(0.34, 0.3, 12); put(o, g, o.place(X(11.3), G + 5.3, z), '#2a2448'); o.bulbs.push([X(11.3), G + 5.14, z]); }
      o.lampAt(X(20), G + 6.6, 3 * q, '#fff0d0', 120, 25); for (const x of [15, 20, 25, 30]) for (const s of [-1, 1]) { bx(o, X(x), G + arch(5) - 0.34, s * 5, 1.9, 0.12, 0.4, '#2a2448'); strip(o, X(x), G + arch(5) - 0.42, s * 5, 1.7, 0.26, '#fff0c8', 1.15); }
      const rib = (x, z, y0, y1, side) => bx(o, X(x), G + (y0 + y1) / 2, z * q, side ? 0.16 : 0.09, y1 - y0, side ? 0.09 : 0.16, '#5e587c', '#453f62');
      for (let z = -9.6; z < 10; z += 1.2) { const door = Math.abs(z - 5.6) < 1.4, win = Math.abs(z + 5) < 2.1; if (door) rib(32.04, z, 2.8, 5.5); else if (win) { rib(32.04, z, 0, 3.8); rib(32.04, z, 5.2, 5.5); } else rib(32.04, z, 0, 5.5); } for (let x = 13; x < 32; x += 1.2) { const door = Math.abs(x - 17.4) < 1.4, win = Math.abs(x - 28.6) < 1.65; if (door) rib(x, -10.04, 2.8, 5.5, 1); else if (win) { rib(x, -10.04, 0, 3.8, 1); rib(x, -10.04, 5.2, 5.5, 1); } else rib(x, -10.04, 0, 5.5, 1); if (x < 16.9) rib(x, 10.04, 0, 5.5, 1); else if (Math.abs(x - 30) > 1.4) rib(x, 10.04, 3.1, 5.5, 1); }
      for (const y of [0.16, 5.5]) { bx(o, X(32.06), G + y, 0, 0.12, 0.24, 20.1, '#ffb04a', '#e08a2a'); bx(o, X(22), G + y, -10.06 * q, 20.1, 0.24, 0.12, '#ffb04a', '#e08a2a'); } bx(o, X(32.09), G + 3.9, 0.6 * q, 0.1, 1.5, 4.2, '#7d5a86', '#5e3f6c'); o.word(q > 0 ? 'LAB 1' : 'BAY 2', 3.6, X(32.16), G + 3.9, 0.6 * q, Math.PI / 2 * q, '#f7efdf'); for (const y of [2.9, 5.1]) bx(o, X(32.1), G + y, -5 * q, 0.16, 0.14, 4.2, '#ffb04a', '#e08a2a');
      cyl(o, o.near, X(32.24), G + 2.7, -8.8 * q, 0.13, 0.13, 5.2, '#a49cbc', '#7e769c', 9); cyl(o, o.near, X(32.24), G + 2.7, -8.4 * q, 0.09, 0.09, 5.2, '#ffb04a', '#e08a2a', 8); for (let i = 0; i < 3; i++) cyl(o, o.near, X(32.7 + (i % 2) * 0.1), G + 0.45, (-1.6 - i * 0.72) * q, 0.3, 0.3, 0.9, i === 1 ? '#ffb04a' : '#7d5a86', i === 1 ? '#e08a2a' : '#5e3f6c', 14);
      // balcony edge, wing windows, lamp over the back door, pipes
      bx(o, X(28.02), G + 2.86, -1, 0.1, 0.34, 19.2 - 0.2, '#ffb04a', '#e08a2a');
      for (const x of [21.4]) pane(o, X(x), G + 1.6, 15.62 * q, 1.5, 0.8, q > 0 ? 0 : Math.PI, '#ffc069', 1.05); bx(o, X(32.3), G + 3, 5.6 * q, 0.5, 0.1, 1.2, '#ffb04a', '#e08a2a'); o.bulbs.push([X(32.36), G + 2.85, 5.6 * q]); bx(o, X(32.4), G + 2.72, 12.8 * q, 0.5, 0.1, 1.6, '#ffb04a', '#e08a2a'); o.bulbs.push([X(32.5), G + 2.58, 12.8 * q]);
      bx(o, X(24.5), G + 3.02, 12.85 * q, 15.4, 0.02, 5.7, '#8a82a6', '#a49cbc');
      // inside the wing: tubes, lockers, frames round the doors
      for (const x of [19.6, 24.4, 29.2]) { bx(o, X(x), G + 2.64, 12.7 * q, 2, 0.1, 0.3, '#2a2448'); strip(o, X(x), G + 2.58, 12.7 * q, 1.8, 0.2, '#fff0c8', 1.15); } for (let i = 0; i < 7; i++) { const x = 21.2 + i * 0.62; bx(o, X(x), G + 1.02, 15.08 * q, 0.6, 2.04, 0.44, i % 3 ? '#8d86ac' : '#ffb04a', i % 3 ? '#6a6288' : '#e08a2a'); for (const y of [1.6, 1.7, 1.8]) bx(o, X(x), G + y, 14.85 * q, 0.34, 0.03, 0.03, '#2a2448'); bx(o, X(x + 0.2), G + 1.05, 14.85 * q, 0.04, 0.2, 0.05, '#2a2448'); }
      for (const [x, z, al] of [[17.02, 13, 0], [31.98, 12.8, 0], [19.1, 15.58, 1], [18.4, 10.02, 1], [17.4, -9.98, 1], [31.98, 5.6, 0]]) { const w = x > 31 && z < 6 ? 2.4 : x === 17.4 ? 2.4 : 2.2, h0 = x > 31 && z < 6 || x === 17.4 ? 2.7 : x === 18.4 ? 2.5 : 2.4; for (const s of [-1, 1]) bx(o, X(x + (al ? s * (w / 2 - 0.04) : 0)), G + h0 / 2, (z + (al ? 0 : s * (w / 2 - 0.04))) * q, al ? 0.12 : 0.46, h0, al ? 0.46 : 0.12, '#ffb04a', '#e08a2a'); bx(o, X(x), G + h0 - 0.05, z * q, al ? w : 0.46, 0.12, al ? 0.46 : w, '#ffb04a', '#e08a2a'); }
      // the low roof's hatch, a small aerial, ducts
      cyl(o, o.near, X(20.6), G + 4.2, 14.6 * q, 0.03, 0.04, 2.4, '#2a2448', '#2a2448', 5); for (const e of [0.4, 0.8, 1.1]) bx(o, X(20.6), G + 4.2 + e, 14.6 * q, 0.03, 0.03, 0.9 - e * 0.4, '#2a2448'); for (const e of [-0.4, 0, 0.4]) bx(o, X(24.8 + e), G + 3.6, 11.12 * q, 0.16, 0.7, 0.04, '#2a2448');
      // stripes at both ends of the ramps
      for (let i = 0; i < 7; i++) bx(o, X(13.02), G + 0.03, (-0.95 + i * 0.32), 0.3, 0.05, 0.17, i % 2 ? '#2a2448' : '#ffb04a');
    }
    o.lampAt(35.6, G + 4.2, 1.5, '#ffd9a0', 34, 15); o.lampAt(-7.6, G + 5.6, 0, '#ffd9a0', 34, 15); // the two faces the moon never sees
    lab(o); wreck(o);

    // ---- towers: a dish that turns, and a tank of water
    { const [x, z] = [29.8, -27.8]; cyl(o, o.near, x, G + 5.9, z, 0.6, 0.95, 2.6, '#a49cbc', '#7e769c', 16); const h0 = new Heap(); h0.add(lathe([[0.01, 0], [1.3, 0.16], [2.5, 0.72], [3.3, 1.5]], 28), new THREE.Matrix4().makeRotationX(1.12), '#f7efdf'); h0.add(lathe([[3.3, 1.5], [3.36, 1.56], [2.5, 0.84], [1.3, 0.28], [0.01, 0.12]].reverse().map(([a, b]) => [a, b - 0.2]), 28), new THREE.Matrix4().makeRotationX(1.12), '#7e769c');
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const p0 = v3(Math.cos(a) * 2.5, 0.72, Math.sin(a) * 2.5).applyMatrix4(new THREE.Matrix4().makeRotationX(1.12)), p1 = v3(0, 2.7, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(1.12)); pipe(h0, p0, p1, 0.05, 0.05, '#453f62'); } h0.add(new THREE.SphereGeometry(0.26, 10, 8), new THREE.Matrix4().makeTranslation(0, 2.7 * Math.cos(1.12), 2.7 * Math.sin(1.12)), '#ffb04a');
      const m = new THREE.Mesh(h0.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); m.position.set(x, G + 8.6, z); m.castShadow = m.receiveShadow = true; group.add(m); o.anim.push((t) => { m.rotation.y = t * 0.22; }); cyl(o, o.near, x, G + 7.6, z, 0.3, 0.6, 1.4, '#5e587c', '#453f62', 12); }
    { const [x, z] = [-29, 27]; cyl(o, o.near, -29.8, G + 5.9, 27.8, 0.95, 0.95, 2.6, '#a49cbc', '#7e769c', 16); cyl(o, o.near, x, G + 8.9, z, 2.75, 2.75, 3.2, '#b4adcc', '#8a82a6', 28); cyl(o, o.near, x, G + 7.24, z, 2.75, 1.1, 0.3, '#5e587c', '#453f62', 28); for (const y of [7.5, 8.6, 9.6, 10.4]) cyl(o, o.near, x, G + y, z, 2.8, 2.8, 0.09, '#5e587c', '#453f62', 28); cyl(o, o.near, x, G + 11.2, z, 0.12, 3.05, 1.4, '#8a5a86', '#6a3f6c', 28); o.bulbs.push([x, G + 12.1, z]); for (const e of [-1, 1]) for (const s of [-1, 1]) cyl(o, o.near, x + e * 2.6, G + 6.1, z + s * 2.6, 0.1, 0.1, 3, '#5e587c', '#453f62', 7); }
    for (const q of q12) { for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.1, 0.1, 6.9); put(o, g, o.place(29 * q + s * 2.8, G + 2.15, -27 * q, 0.66), '#5e587c', '#453f62'); const g2 = new THREE.BoxGeometry(0.1, 0.1, 6.9); put(o, g2, o.place(29 * q + s * 2.8, G + 2.15, -27 * q, -0.66), '#5e587c', '#453f62'); } }

    // ---- yard things: tanks, the lorry, containers, low walls with stripes, lamps
    for (const q of q12) { const X = (x) => x * q, Z = X;
      for (const x of [15.4, 19.6]) { cyl(o, o.near, X(x), G + 1.5, Z(-19.4), 1.7, 1.7, 3, '#b4adcc', '#8a82a6', 26); for (const y of [0.14, 1.5, 2.9]) cyl(o, o.near, X(x), G + y, Z(-19.4), 1.76, 1.76, 0.12, '#5e587c', '#453f62', 26); cyl(o, o.near, X(x), G + 3.2, Z(-19.4), 0.2, 1.7, 0.4, '#8a82a6', '#6a6288', 26); cyl(o, o.near, X(x), G + 2.2, Z(-19.4), 1.74, 1.74, 0.36, '#ffb04a', '#e08a2a', 26); } cyl(o, o.near, X(17.5), G + 0.7, Z(-19.4), 0.12, 0.12, 1.4, '#ffb04a', '#e08a2a', 8, LEAF, 0, Math.PI / 2);
      // the fuel lorry: a barrel on wheels, and its cab
      { const x = X(2.9), z = Z(-17), g = new THREE.CylinderGeometry(1.08, 1.08, 4.3, 20).rotateX(Math.PI / 2); put(o, g, o.place(x, G + 1.62, z + 1.08 * q), '#b4adcc', '#8a82a6'); for (const e of [-0.9, 0.9, 2.9]) { const g2 = new THREE.CylinderGeometry(1.12, 1.12, 0.14, 20).rotateX(Math.PI / 2); put(o, g2, o.place(x, G + 1.62, z + (0.1 + e) * q), '#ffb04a', '#e08a2a'); } pane(o, x, G + 1.75, z - 3.23 * q, 1.9, 0.7, q > 0 ? Math.PI : 0, '#2a2f5c', 1); for (const s of [-1, 1]) { pane(o, x + s * 0.8, G + 0.7, z - 3.23 * q, 0.34, 0.2, q > 0 ? Math.PI : 0, '#ffe2a0', 1.2); pane(o, x + s * 1.27, G + 1.75, z - 2.5 * q, 0.9, 0.7, s * Math.PI / 2, '#2a2f5c', 1); for (const e of [-2.4, 1, 2.4]) { const w = new THREE.CylinderGeometry(0.46, 0.46, 0.26, 16).rotateZ(Math.PI / 2); put(o, w, o.place(x + s * 1.2, G + 0.46, z + e * q), '#15131b', '#26232e'); } } }
      { const x = X(28), z = Z(30); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) bx(o, x - 2.8 + i * 0.4, G + 1.3, z + s * 1.27, 0.14, 2.4, 0.07, '#5e3f6c', '#4a2f58'); for (const s of [-1, 1]) { for (const e of [-0.95, -0.3, 0.3, 0.95]) bx(o, x + s * 3.05, G + 1.3, z + e, 0.07, 2.36, 0.07, '#e6def0', '#c8b8d8'); bx(o, x + s * 3.02, G + 1.3, z, 0.04, 2.5, 0.05, '#2a2448'); for (const y of [0.1, 2.5]) bx(o, x + s * 3.03, G + y, z, 0.1, 0.18, 2.54, '#ffb04a', '#e08a2a'); for (const e of [-0.42, 0.42]) bx(o, x + s * 3.1, G + 1.05, z + e, 0.05, 0.06, 0.4, '#ffb04a', '#e08a2a'); } }
      for (const [x, z, w, d] of [[-2.6, -9.6, 3.4, 0.6], [-2.4, -28, 3.4, 0.6], [9.4, 19.6, 0.6, 3.4], [18.4, -31, 4, 0.8], [10, -23.6, 0.6, 3.4], [29.4, 22.6, 3.4, 0.6], [16.4, 32, 0.6, 3.4]]) { const al = w > d, l = al ? w : d; for (let i = 0; i < l / 0.68; i++) for (const s of [-1, 1]) { const p = -l / 2 + 0.34 + i * 0.68; if (i % 2 === 0) bx(o, X(x) + (al ? p : s * (w / 2 + 0.01)), G + 0.74, Z(z) + (al ? s * (d / 2 + 0.01) : p), al ? 0.62 : 0.03, 0.26, al ? 0.03 : 0.62, '#ffb04a', '#e08a2a'); } }
      for (const [x, z, h0] of LAMPS) if (h0) { bx(o, X(x), G + h0 / 2, Z(z), 0.12, h0, 0.12, '#2a2448', '#453f62'); bx(o, X(x), G + 0.15, Z(z), 0.34, 0.3, 0.34, '#2a2448', '#453f62'); const g = new THREE.ConeGeometry(0.5, 0.42, 14); put(o, g, o.place(X(x), G + h0 + 0.16, Z(z)), '#ffb04a', '#e08a2a'); o.bulbs.push([X(x), G + h0 - 0.08, Z(z)]); }
      { const x = X(13.6), z = Z(27); for (const [dx, dz, w, d] of [[0, -2.36, 5, 0.12], [0, 2.36, 5, 0.12], [-2.36, 0, 0.12, 5], [2.36, 0, 0.12, 5]]) bx(o, x + dx, G + 2.78, z + dz, w, 0.2, d, '#ffb04a', '#e08a2a'); o.bulbs.push([x, G + 2.4, z]); cyl(o, o.near, x + 1.4, G + 4, z + 1.4, 0.03, 0.03, 2.4, '#2a2448', '#2a2448', 5); }
      for (const [x, z, h0] of TREES) joshua(o, o.near, X(x), Z(z), h0); for (const [x, z, h0] of CACTI) cactus(o, o.near, X(x), Z(z), h0); for (const [x, z, r, h0] of ROCKS) rock(o, o.near, X(x), Z(z), r * 0.9, h0, G);
    }
    o.lampAt(24.5, G + 2.3, 12.4, '#ffe6c0', 24, 13); // the east wing lies behind its hangar, out of the moon
    // what is under the sheet in the middle of the runway: round, on wheels, and nobody's business
    { const g = new THREE.SphereGeometry(1, 26, 14, 0, TAU, 0, Math.PI * 0.62), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + (1 - smooth(-0.35, 0.5, y)) * 0.07 * Math.sin(a * 11); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); if (y < 0) p.setY(i, y * 0.9); } g.computeVertexNormals(); put(o, g, o.place(0, G + 0.62, 0, 0, 0, 0, 1.55, 1.12, 2.4), '#8f6a96', '#6a4676'); for (const z of [-1, 1]) { const t = new THREE.TorusGeometry(1, 0.03, 5, 30, Math.PI); put(o, t, o.place(0, G + 0.62, z * 0.95, 0, 0, 0, 1.46, 1.06, 1), '#ffb04a', '#e08a2a'); } for (const x of [-1, 1]) for (const z of [-1.6, 1.6]) { const w = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14).rotateZ(Math.PI / 2); put(o, w, o.place(x, G + 0.28, z), '#15131b', '#26232e'); } }

    // ---- runway lights, out through the gap and on to the moon
    { const l = []; for (let z = 39; z > -210; z -= 6) for (const s of [-1, 1]) l.push([s * 7.5, z]); const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: C('#2f74ff').multiplyScalar(1.7), fog: false }), l.length), m = new THREE.Matrix4(); l.forEach(([x, z], i) => { const k = z < -40 ? 1 + (-40 - z) * 0.012 : 1; im.setMatrixAt(i, m.makeScale(k, k, k).setPosition(x, G + 0.2, z)); }); im.frustumCulled = false; group.add(im); for (const [x, z] of l) if (z > -60) cyl(o, o.near, x, G + 0.06, z, 0.12, 0.16, 0.14, '#2a2448', '#453f62', 7); }
    fence(o);
    // crates: a frame on every edge and a slat across each side
    for (const [x, z, w, d, h0, y0, kind, , f] of L.solids) { if (kind !== W || f || y0 < G - 0.01 && y0 > 0.01 || w > 3 || d > 3 || h0 > 2 || h0 < 0.95) continue; const e = 0.09, y = y0 + h0 / 2, ca = '#c9a2b4', cb = '#9a6c88'; for (const s of [-1, 1]) for (const v of [-1, 1]) { bx(o, x + s * (w / 2 - 0.05), y, z + v * (d / 2 - 0.05), e * 1.5, h0 + 0.03, e * 1.5, ca, cb); bx(o, x, y + v * (h0 / 2 - 0.05), z + s * (d / 2 - 0.05), w + 0.02, e * 1.4, e * 1.5, ca, cb); bx(o, x + s * (w / 2 - 0.05), y + v * (h0 / 2 - 0.05), z, e * 1.5, e * 1.4, d + 0.02, ca, cb); }
      const a = Math.atan2(h0 - 0.2, w - 0.2), l = Math.hypot(h0 - 0.2, w - 0.2), a2 = Math.atan2(h0 - 0.2, d - 0.2), l2 = Math.hypot(h0 - 0.2, d - 0.2); for (const s of [-1, 1]) { put(o, new THREE.BoxGeometry(l, 0.13, 0.04), o.place(x, y, z + s * (d / 2 + 0.005), 0, 0, a * s), ca, cb); put(o, new THREE.BoxGeometry(0.04, 0.13, l2), o.place(x + s * (w / 2 + 0.005), y, z, a2 * s, 0, 0), ca, cb); } }

    // ---- words
    const wd = (s, w, x, y, z, ry, col, bg) => o.word(s, w, x, G + y, z, ry, col, bg); for (const q of q12) { wd('AREA 51', 6.2, 11.98 * q, 7.55, 0, -Math.PI / 2 * q, '#f7efdf'); board(o, 39.7 * q, 1.75, -11 * q, 3.4, 1.1, -Math.PI / 2 * q); wd('NO PHOTOS', 3.2, 39.58 * q, 1.75, -11 * q, -Math.PI / 2 * q, '#0b0a20', '#f7efdf'); board(o, 39.7 * q, 1.75, 15 * q, 3.2, 1.05, -Math.PI / 2 * q); wd('KEEP OUT', 3, 39.58 * q, 1.75, 15 * q, -Math.PI / 2 * q, '#0b0a20', '#ffa53a'); board(o, 0, 1.7, -39.75 * q, 4.4, 1.4, q > 0 ? 0 : Math.PI); wd('KEEP OUT', 4.2, 0, 1.7, -39.63 * q, q > 0 ? 0 : Math.PI, '#0b0a20', '#ffa53a'); }

    // ---- who else is here
    const out = toon([-0.42, 0.6, -0.68]), inn = toon([0.3, 0.75, 0.5], '#8496d8', '#c8fff0'), glowM = flatM(1.25); fleets(o); ships(o, out, glowM); folk(o, out, inn);
  },
};
// the night: five flat blues, a dotted edge where one turns into the next, rings of light round the moon, the milky way, and stars that stay sharp
function heaven(o) {
  const az = -96 * Math.PI / 180, el = 16 * Math.PI / 180, md = v3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
  const m = new THREE.Mesh(new THREE.SphereGeometry(415, 48, 24, 0, TAU, 0, Math.PI * 0.53), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uB: { value: brush() }, uM: { value: md }, uHat: INK.uHat }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; uniform sampler2D uB; uniform vec3 uM; uniform float uHat; void main(){ vec3 d = normalize(vD); float e = asin(clamp(d.y, -1., 1.)), a = atan(d.z, d.x), ang = acos(clamp(dot(d, uM), -1., 1.));
      vec2 q = vec2(a * 1.6, e * 2.4); float b = texture2D(uB, q * vec2(.32, 1.1)).r, b2 = texture2D(uB, q.yx * .5 + .3).b; vec2 g = vec2(gl_FragCoord.x + gl_FragCoord.y, gl_FragCoord.x - gl_FragCoord.y) / (7. * uHat) * 3.1416; float dots = cos(g.x) * cos(g.y);
      float l = 1.9 * exp(-max(0., e) * 3.4) + (b - .5) * .9 + 2.5 * exp(-max(0., ang - .26) * 4.6); vec3 mw = normalize(vec3(.72, .5, .36)); float w = abs(dot(d, mw)); l += (1. - smoothstep(.0, .2, w + (b2 - .5) * .16)) * 1.1 * smoothstep(.12, .5, e);
      l += dots * .3; vec3 c0 = vec3(.0065, .007, .03), c1 = vec3(.012, .0135, .062), c2 = vec3(.021, .026, .115), c3 = vec3(.04, .052, .2), c4 = vec3(.085, .105, .34); float s = fwidth(l) * .6 + .01;
      vec3 c = mix(c0, c1, smoothstep(.55 - s, .55 + s, l)); c = mix(c, c2, smoothstep(1.2 - s, 1.2 + s, l)); c = mix(c, c3, smoothstep(1.95 - s, 1.95 + s, l)); c = mix(c, c4, smoothstep(2.9 - s, 2.9 + s, l)); gl_FragColor = vec4(c, 1.); }` })); m.renderOrder = -9.8; m.frustumCulled = false; o.group.add(m);
  const n = 760, r = rand(400), p = new Float32Array(n * 3), z = new Float32Array(n), mw = v3(0.72, 0.5, 0.36).normalize(), u = v3(0, 1, 0).cross(mw).normalize(), w = mw.clone().cross(u), d = v3(0, 0, 0); for (let i = 0; i < n; i++) { do { if (i % 5 < 2) { const a = r() * TAU, k = (r() + r() - 1) * 0.2; d.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)).addScaledVector(mw, k); } else d.set(r() * 2 - 1, r(), r() * 2 - 1); d.normalize(); } while (d.y < 0.03 || d.dot(md) > 0.955); d.toArray(p, i * 3); p[i * 3] *= 410; p[i * 3 + 1] *= 410; p[i * 3 + 2] *= 410; z[i] = r() < 0.05 ? 3.6 + r() * 1.6 : 1.1 + r() * r() * 1.7; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(z, 1)); const st = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uHat: INK.uHat }, vertexShader: 'attribute float aS; uniform float uHat; varying float vS; void main(){ vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = max(1.5, aS * uHat * (aS > 3. ? 2.6 : 1.7)); }', fragmentShader: 'varying float vS; void main(){ vec2 p = abs(gl_PointCoord - .5) * 2.; float a = vS > 3. ? step(p.x * p.y * 14. + max(p.x, p.y) * .9, .9) : 1. - smoothstep(.7, 1., length(p)); if (a < .02) discard; gl_FragColor = vec4(vec3(.93, .95, 1.) * .9, a); }' })); st.renderOrder = -9.5; st.frustumCulled = false; o.group.add(st);
}
// a tube of light under its hood
const strip = (o, x, y, z, w, d, col = '#9dfff0', k = 1.2) => { const key = col + k; (o.panes[key] || (o.panes[key] = [])).push(o.place(x, y, z, Math.PI / 2, 0, 0, w, d, 1)); };
const board = (o, x, y, z, w, h, ry) => { bx(o, x, G + y, z, ry % Math.PI ? 0.08 : w, h, ry % Math.PI ? w : 0.08, '#2a2448', '#453f62'); for (const s of [-1, 1]) bx(o, x + (ry % Math.PI ? 0 : s * w * 0.42), G + (y - 0.3) / 2, z + (ry % Math.PI ? s * w * 0.42 : 0), 0.1, y + h * 0.4, 0.1, '#2a2448', '#453f62'); };
// wire all the way round, with two gates where the runway goes through
function fence(o) {
  const F = H + 0.35, hi = 3, pos = [], uv = [], wall = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pos.push(x0 + (x1 - x0) * a, G + b * hi, z0 + (z1 - z0) * a); uv.push(a * l, b * hi); } const n = Math.round(l / 4); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; cyl(o, o.near, x, G + 1.6, z, 0.06, 0.06, 3.2, '#8a82a6', '#5e587c', 6); const out = Math.abs(x) > F - 0.1 ? [Math.sign(x), 0] : [0, Math.sign(z)]; pipeB(o, [x, G + 3.15, z], [x + out[0] * 0.4, G + 3.6, z + out[1] * 0.4], 0.04); } for (const e of [0, 0.5, 1]) { const ox = Math.abs(x0) > F - 0.1 && x0 === x1 ? Math.sign(x0) : 0, oz = ox ? 0 : Math.sign(z0); pipeB(o, [x0 + ox * e * 0.4, G + 3.15 + e * 0.45, z0 + oz * e * 0.4], [x1 + ox * e * 0.4, G + 3.15 + e * 0.45, z1 + oz * e * 0.4], 0.018); } pipeB(o, [x0, G + 0.1, z0], [x1, G + 0.1, z1], 0.03); };
  for (const s of [-1, 1]) { wall(s * F, -F, s * F, F); wall(-F, s * F, -7.6, s * F); wall(7.6, s * F, F, s * F); for (const e of [-1, 1]) { bx(o, e * 7.6, G + 1.7, s * F, 0.3, 3.4, 0.3, '#ffb04a', '#e08a2a'); o.bulbs.push([e * 7.6, G + 3.55, s * F]); } for (let i = 0; i < 14; i++) bx(o, -6.9 + i * 1.06, G + 1.05, s * F, 1.06, 0.2, 0.12, i % 2 ? '#f7efdf' : '#ffb04a', i % 2 ? '#f7efdf' : '#e08a2a'); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: C('#9a96c4') } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform vec3 c; void main(){ vec2 p = vec2(vU.x + vU.y, vU.x - vU.y) / .17, w = fwidth(p), d = abs(fract(p) - .5); vec2 l = 1. - smoothstep(vec2(.06), vec2(.06) + w * 1.2, d); float far = smoothstep(.22, .7, max(w.x, w.y)); float a = mix(max(l.x, l.y) * .85, .2, far); if (a < .02) discard; gl_FragColor = vec4(c, a); }' })); m.renderOrder = 2; o.group.add(m);
}
const pipeB = (o, a, b, r) => { const A = v3(...a), D = v3(...b).sub(A), l = D.length(), g = new THREE.CylinderGeometry(r, r, l, 5).translate(0, l / 2, 0); o.near.geo(g, new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), D.normalize()), v3(1, 1, 1)), [1, 1, 1], C('#8a82a6'), C('#5e587c'), LEAF, 1); g.dispose(); };

// ---- the lab, in the east: a round table up on a deck that stands on four tanks
const TANK = [[19.4, 2.6], [19.4, -2.6], [24.6, 2.6], [24.6, -2.6]];
function deck(o, cx) { // floor and lip, the same shape both times
  const g = new THREE.CylinderGeometry(4.7, 4.7, 0.28, 40); put(o, g, o.place(cx, G + 2.86, 0), '#8a82a6', '#6a6288');
}
function lab(o) {
  const x = 22; deck(o, x); cyl(o, o.near, x, G + 2.84, 0, 4.86, 4.86, 0.16, '#ffb04a', '#e08a2a', 40);
  // the round table, its lamp ring, stools
  cyl(o, o.near, x, G + 3.86, 0, 0.95, 0.95, 0.1, '#f7efdf', '#d8cfe0', 30); cyl(o, o.near, x, G + 3.4, 0, 0.22, 0.4, 0.82, '#5e587c', '#453f62', 14); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; pane2(o, x + Math.cos(a) * 0.55, G + 3.925, Math.sin(a) * 0.55, 0.36, 0.24, a, i % 2 ? '#9dfff0' : '#ffd27a'); }
  { const g = new THREE.TorusGeometry(2.9, 0.12, 6, 40).rotateX(Math.PI / 2); put(o, g, o.place(x, G + 5.86, 0), '#2a2448', '#453f62'); const g2 = new THREE.CylinderGeometry(3.3, 3.3, 0.1, 36); put(o, g2, o.place(x, G + 5.96, 0), '#a49cbc', '#8a82a6'); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; strip(o, x + Math.cos(a) * 2.4, G + 5.9, Math.sin(a) * 2.4, 0.5, 0.5, '#fff0c8', 1.15); } for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; pipeB(o, [x + Math.cos(a) * 3.2, G + 5.95, Math.sin(a) * 3.2], [x + Math.cos(a) * 3.2, G + arch(Math.sin(a) * 3.2), Math.sin(a) * 3.2], 0.04); } }
  // a rail of glass
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU, X = Math.cos(a) * 4.2, Z = Math.sin(a) * 4.2; if (Math.abs(Z) < 1.25) continue; bx(o, x + X, G + 3.5, Z, 1.06, 0.92, 0.06, '#9088b4', '#7a72a4', LEAF, -a + Math.PI / 2); bx(o, x + X, G + 4, Z, 1.12, 0.08, 0.14, '#ffb04a', '#e08a2a', LEAF, -a + Math.PI / 2); }
  // four tanks: a visitor, a cactus, a jelly that glows, and something that is only bubbles
  const liquid = new THREE.MeshBasicMaterial({ color: '#8affdc', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, fog: false }), lg = new THREE.CylinderGeometry(0.66, 0.66, 2.1, 26, 1, true), im = new THREE.InstancedMesh(lg, liquid, 4), back0 = new Heap();
  TANK.forEach(([X, Z], i) => { im.setMatrixAt(i, o.place(X, G + 1.35, Z)); for (const [y, h, r] of [[0.15, 0.3, 0.76], [2.52, 0.36, 0.76]]) cyl(o, o.near, X, G + y, Z, r, r, h, '#5e587c', '#453f62', 24); cyl(o, o.near, X, G + 0.32, Z, 0.7, 0.7, 0.06, '#ffb04a', '#e08a2a', 24); for (const a of [0.6, 2.7, 4.3]) cyl(o, o.near, X + Math.cos(a) * 0.7, G + 1.35, Z + Math.sin(a) * 0.7, 0.025, 0.025, 2.1, '#e6def0', '#e6def0', 5); back0.add(new THREE.CylinderGeometry(0.6, 0.6, 0.03, 24), o.place(X, G + 0.36, Z), '#c8fff0'); back0.add(new THREE.CylinderGeometry(0.6, 0.6, 0.03, 24), o.place(X, G + 2.33, Z), '#c8fff0'); });
  back0.add(new THREE.SphereGeometry(0.34, 18, 10, 0, TAU, 0, Math.PI / 2), o.place(24.6, G + 1.5, 2.6), '#ff9ad2'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; back0.add(new THREE.CylinderGeometry(0.02, 0.012, 0.7, 5), o.place(24.6 + Math.cos(a) * 0.22, G + 1.16, 2.6 + Math.sin(a) * 0.22, 0.12 * Math.sin(a), 0, -0.12 * Math.cos(a)), '#ffd0ea'); } cactus(o, o.near, 24.6, -2.6, 1.3, G + 0.38);
  o.group.add(new THREE.Mesh(back0.geo(), flatM(1.02))); im.renderOrder = 3; o.group.add(im);
  const n = 34, bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 7, 5), new THREE.MeshBasicMaterial({ color: '#e8fff6', fog: false }), n), m = new THREE.Matrix4(); bub.frustumCulled = false; o.group.add(bub); o.anim.push((t) => { for (let i = 0; i < n; i++) { const k = i < 16 ? 1 : i % 4, [X, Z] = TANK[k], u = (t * (0.13 + (i % 5) * 0.03) + i * 0.37) % 1, a = i * 2.4, s = 0.5 + (i % 4) * 0.4; m.makeScale(s, s, s).setPosition(X + Math.cos(a) * 0.4 + Math.sin(t * 2 + i) * 0.03, G + 0.42 + u * 1.86, Z + Math.sin(a) * 0.4); bub.setMatrixAt(i, m); } bub.instanceMatrix.needsUpdate = true; });
  // benches and screens under the balcony and in the wing
  for (let i = 0; i < 4; i++) { bx(o, 31.3, G + 1.35, -1.5 + i * 1.25, 0.1, 0.66, 1, '#2a2448'); pane(o, 31.24, G + 1.35, -1.5 + i * 1.25, 0.86, 0.52, -Math.PI / 2, ['#9dfff0', '#ffd27a', '#ff9ad2', '#9dfff0'][i], 1.05); } for (let i = 0; i < 5; i++) { cyl(o, o.near, 22.9 + i * 0.54, G + 1.12, 13.2, 0.11, 0.13, 0.32, ['#9dfff0', '#ffb04a', '#ff9ad2'][i % 3], '#e6def0', 9); }
}
const pane2 = (o, x, y, z, w, h, a, col) => { const key = col + 1.05; (o.panes[key] || (o.panes[key] = [])).push(o.place(x, y, z, -Math.PI / 2, 0, a, w, h, 1)); };

// ---- the one that came down, in the west: its side is torn open, the ribs show, a piece of the edge lies on the floor
function wreck(o) {
  const cx = -22, hull = new Heap(), at = (...a) => o.place(cx, G, 0).multiply(o.place(...a)), skin = '#cfe4ea', skin2 = '#8fb0c8', under = '#7484ac', gap = [[-0.29, 0.29, 'front'], [2.05, 2.95, 'torn']]; // angles from the front (+x here), where the edge is missing
  const parts = []; let a = 0.29; for (const [s, e] of [[2.05, 2.95], [TAU - 0.29, TAU + 0.29]]) { parts.push([a, s]); a = e; }
  // lathe angles start at +z and go towards +x. Front is +x, so an angle f from the front is PI / 2 - f there
  for (const [s, e] of parts) { const n = Math.max(6, Math.round((e - s) * 9)), from = Math.PI / 2 - e, len = e - s;
    hull.add(lathe([[2.2, 2.56], [4.2, 2.62], [6, 2.9], [6.5, 3.06]], n, from, len), at(0, 0, 0), under); hull.add(lathe([[6.5, 3.06], [6.42, 3.24], [5.2, 3.74], [4.3, 4.06], [3.9, 4.06]], n, from, len), at(0, 0, 0), skin); hull.add(lathe([[3.9, 4.06], [3.9, 3]], n, from, len), at(0, 0, 0), under); hull.add(lathe([[4.5, 4.0], [4.42, 4.14], [4.1, 4.16]], n, from, len), at(0, 0, 0), '#ffa53a');
    for (let i = 0; i < n; i += 2) { const f = s + (i + 0.5) / n * len; hull.add(new THREE.BoxGeometry(1.9, 0.05, 0.05), at(Math.cos(f) * 5.36, 3.7, -Math.sin(f) * 5.36, 0, f, -0.36), skin2); } }
  // where it tore: ribs, bent plates, a spark or two of wire
  for (let i = 0; i < 6; i++) { const f = 2.1 + i * 0.16; hull.add(new THREE.BoxGeometry(2.2 - (i % 3) * 0.4, 0.1, 0.09), at(Math.cos(f) * 5.1, 2.94 - (i % 2) * 0.12, -Math.sin(f) * 5.1, 0, f, 0.04 * i - 0.1), '#5a5488'); hull.add(new THREE.BoxGeometry(0.09, 0.9, 0.09), at(Math.cos(f) * 4.4, 3.4, -Math.sin(f) * 4.4, 0.1 * (i % 3), f, 0.2), '#5a5488'); }
  hull.add(lathe([[4.6, 2.9], [6, 3], [6.5, 3.06], [6.42, 3.24], [5.2, 3.74]], 8, 0, 0.62), o.place(cx - 0.9, G - 2.86, -6.4, 0.2, 0.5, 0.42), skin); // the piece, dug in
  // deck, dome with its ribs and windows, the seat of the pilot
  hull.add(new THREE.CylinderGeometry(4.4, 4.4, 0.26, 44), at(0, 2.86, 0), '#9aa8cc'); for (let i = 0; i < 10; i++) { const f = i / 10 * TAU + 0.31; hull.add(new THREE.TorusGeometry(3.86, 0.07, 6, 14, Math.PI * 0.42), at(0, 4.02, 0, 0, f, 0, 1, 0.86, 1), skin2); } hull.add(new THREE.SphereGeometry(1, 30, 8, 0, TAU, 0, 0.72), at(0, 4.06, 0, 0, 0, 0, 3.96, 3.4, 3.96), skin); hull.add(new THREE.CylinderGeometry(0.5, 0.75, 0.24, 24), at(0, 7.48, 0), '#ffa53a');
  hull.add(new THREE.CylinderGeometry(0.62, 0.5, 0.86, 22), at(0, 3.43, 0), '#5a5488'); hull.add(new THREE.SphereGeometry(0.6, 20, 10, 0, TAU, 0, Math.PI / 2), at(0, 3.84, 0, 0, 0, 0, 1, 0.4, 1), '#9dfff0');
  const m = new THREE.Mesh(hull.geo(), toon([0.25, 1, 0.3], '#4a4a86', '#a8c4ff')); m.material.side = THREE.DoubleSide; o.group.add(m);
  // jacks and beams that hold it up. Lamps in the edge, half of them out
  for (const [X, Z] of TANK) { cyl(o, o.near, -X, G + 1.3, -Z, 0.3, 0.3, 2.6, '#ffb04a', '#e08a2a', 12); cyl(o, o.near, -X, G + 0.12, -Z, 0.72, 0.72, 0.24, '#5e587c', '#453f62', 8); cyl(o, o.near, -X, G + 2.44, -Z, 0.6, 0.4, 0.3, '#5e587c', '#453f62', 8); for (let i = 0; i < 4; i++) { const f = i / 4 * TAU + 0.4; pipeB(o, [-X + Math.cos(f) * 0.66, G + 0.2, -Z + Math.sin(f) * 0.66], [-X + Math.cos(f) * 0.28, G + 1.5, -Z + Math.sin(f) * 0.28], 0.05); } }
  const l = new Heap(); for (let i = 0; i < 26; i++) { const f = i / 26 * TAU; if (Math.abs(f - 2.5) < 0.55 || f < 0.34 || f > TAU - 0.34) continue; l.add(new THREE.SphereGeometry(0.12, 9, 7), at(Math.cos(f) * 6.2, 2.98, -Math.sin(f) * 6.2), i % 3 ? '#9dfff0' : '#ffe59a'); } l.add(new THREE.TorusGeometry(1.7, 0.09, 6, 36), at(0, 2.66, 0, Math.PI / 2), '#9dfff0'); l.add(new THREE.TorusGeometry(3.7, 0.05, 6, 44), at(0, 4.02, 0, Math.PI / 2), '#9dfff0'); const lm = flatM(1.2); o.group.add(new THREE.Mesh(l.geo(), lm)); o.anim.push((t) => { const f = Math.sin(t * 1.3) + Math.sin(t * 7.1) * 0.3; lm.color.setScalar(f > -0.9 ? 1.2 : 0.5); });
  for (let i = 0; i < 4; i++) { bx(o, -31.3, G + 1.35, 1.5 - i * 1.25, 0.1, 0.66, 1, '#2a2448'); pane(o, -31.24, G + 1.35, 1.5 - i * 1.25, 0.86, 0.52, Math.PI / 2, ['#ffd27a', '#9dfff0', '#ffd27a', '#ff9ad2'][i], 1.05); } for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(0.9 + o.r() * 0.6, 0.05, 0.6 + o.r() * 0.4); put(o, g, o.place(-24.4 + i * 0.9 - 0.4, G + 0.99, -13.2 + (i % 2) * 0.1, 0, o.r() * 3, 0.05, 0.6, 1, 0.6), '#e6def0', '#9aa8cc'); }
  for (let i = 0; i < 9; i++) { const g = new THREE.BoxGeometry(0.3 + o.r() * 0.6, 0.03, 0.2 + o.r() * 0.4), f = 2 + o.r(); put(o, g, o.place(cx + Math.cos(f) * (5.4 + o.r() * 1.6), G + 0.03, -Math.sin(f) * (5.4 + o.r() * 1.6), 0, o.r() * 3, 0), '#e6def0', '#9aa8cc'); }
}

// ---- everyone who lives here
function folk(o, out, inn) {
  const { group } = o, eye = v3(0, 0, 0), add = (v, x, y, z, ry = 0) => { v.g.position.set(x, y, z); v.g.rotation.y = ry; group.add(v.g); return v; };
  // the one in the tank turns to look at you
  const tank = add(visitor(o, inn, 'float', 1.22), TANK[0][0], G + 0.72, TANK[0][1], -Math.PI / 2); tank.head.onBeforeRender = (r, s, cam) => { eye.setFromMatrixPosition(cam.matrixWorld); }; let yaw = -Math.PI / 2, was = 0;
  // the one at the desk: feet up, and a cup
  const hut = add(visitor(o, inn, 'sit', 1.15), 12.7, G + 0.12, 28.42, Math.PI + 0.1); bx(o, 12.7, G + 0.3, 28.5, 0.6, 0.12, 0.6, '#5e3f6c', '#4a2f58'); bx(o, 12.7, G + 0.15, 28.5, 0.1, 0.3, 0.1, '#2a2448'); bx(o, 12.7, G + 0.72, 28.8, 0.56, 0.8, 0.1, '#5e3f6c', '#4a2f58'); cyl(o, o.near, 11.9, G + 0.98, 27.4, 0.07, 0.06, 0.16, '#f7efdf', '#ffb04a', 10); bx(o, 13.9, G + 1.12, 27.4, 0.5, 0.4, 0.34, '#2a2448'); pane(o, 13.9, G + 1.14, 27.58, 0.4, 0.28, 0, '#9dfff0', 1.05); for (let i = 0; i < 3; i++) bx(o, 12.4 + i * 0.1, G + 0.915 + i * 0.02, 27.2, 0.32, 0.02, 0.24, '#f7efdf', '#d8cfe0', LEAF, i * 0.3);
  // the one on the other side of the wire, with a lamp in its hand
  const walk = add(visitor(o, out, 'stand', 1.5), 0, G, -44.4), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: C('#ffd27a').multiplyScalar(1.7), fog: false })); lamp.position.set(0.22, 0.34, 0.36); walk.g.add(lamp);
  // and three that look over the edge
  const level = (s) => { let best = 1e9, at = s; for (let j = Math.round((s - 16) / 2.4); j <= Math.round((s + 16) / 2.4); j++) { const a = j * 2.4, d = Math.abs(rimH(a) - rimH(a - 2.4)) + Math.abs(rimH(a) - rimH(a + 2.4)) + Math.abs(back(a, 6) - back(a - 2.4, 6)) + Math.abs(back(a, 6) - back(a + 2.4, 6)); if (d < best) { best = d; at = a; } } return at; };
  const peek = [[LEN * 0.5 - 26, 4.6], [LEN * 0.5 + 62, 4.2], [LEN * 0.5 - 88, 4.2], [LEN * 0.5 + 24, 3.8]].map(([s, k], i) => { const e = rim(level(s)), v = add(visitor(o, out, 'peek', k), e.p.x - e.n.x * 0.1, e.p.y, e.p.z - e.n.z * 0.1, Math.atan2(-e.p.x, -e.p.z)); return { v, y: e.p.y, k, i }; });
  o.anim.push((t) => {
    const dt = Math.min(0.1, Math.max(0, t - was)); was = t; const want = Math.atan2(eye.x - tank.g.position.x, eye.z - tank.g.position.z), d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); yaw += d * (1 - Math.exp(-1.6 * dt)); tank.g.rotation.y = yaw; tank.head.rotation.y = Math.max(-0.5, Math.min(0.5, d * 0.6)); tank.head.rotation.x = Math.max(-0.35, Math.min(0.35, -Math.atan2(eye.y - (tank.g.position.y + 1.2), 5) * 0.7)); tank.g.position.y = G + 0.62 + Math.sin(t * 0.7) * 0.07; tank.g.rotation.z = Math.sin(t * 0.5) * 0.05; tank.blink(t, 0.1);
    hut.head.rotation.y = Math.sin(t * 0.21) * 0.7; hut.head.rotation.z = Math.sin(t * 0.9) * 0.07; hut.g.rotation.x = -0.12 + Math.sin(t * 0.6) * 0.03; hut.blink(t, 0.5);
    const T = 84, u = (t / T) % 1, go = u < 0.5 ? u * 2 : 2 - u * 2, x = -35 + go * 70, ph = t * 5.2; walk.g.position.set(x, G + Math.abs(Math.sin(ph)) * 0.05, -44.4 + Math.sin(x * 0.2) * 0.7); walk.g.rotation.y = u < 0.5 ? Math.PI / 2 : -Math.PI / 2; walk.legs[0].rotation.x = Math.sin(ph) * 0.55; walk.legs[1].rotation.x = -Math.sin(ph) * 0.55; walk.head.rotation.y = Math.sin(t * 0.5) * 0.8 * (u < 0.5 ? 1 : -1); walk.head.rotation.z = Math.sin(ph) * 0.04; walk.blink(t, 0.8);
    for (const p of peek) { const c = (t * 0.052 + p.i * 0.29) % 1, up = smooth(0, 0.06, c) * (1 - smooth(0.78, 0.83, c)); p.v.g.position.y = p.y - 0.62 * p.k * (1 - up) + 0.02; p.v.head.rotation.y = Math.sin(t * 0.4 + p.i * 2) * 0.35; p.v.head.rotation.z = Math.sin(t * 0.7 + p.i) * 0.12; p.v.blink(t, p.i * 0.23); p.v.g.visible = up > 0.01; }
  });
}

// ======== the air: crickets, a warm low wind, now and then a coyote a long way off, and a wavering note when a saucer goes by
// where (-1 left, 1 right), pitch, pulses in a chirp, seconds of one pulse and between pulses, between chirps, chirps before it rests, the rest, how loud, how much of the canyon in it, seconds before it all comes round again
const CRICKETS = [
  [-0.72, 4480, 3, 0.017, 0.031, 0.62, 7, 2.3, 0.2, 0.16, 13.3], [0.66, 4180, 4, 0.016, 0.029, 0.78, 5, 3.1, 0.17, 0.2, 17.9], [-0.2, 4920, 3, 0.014, 0.027, 0.51, 9, 4.4, 0.085, 0.4, 19.7], [0.3, 4660, 5, 0.015, 0.026, 0.94, 4, 3.6, 0.1, 0.36, 15.1], [0.94, 4330, 4, 0.018, 0.033, 0.7, 6, 5.2, 0.075, 0.5, 21.1], [-0.95, 4070, 3, 0.019, 0.036, 0.86, 6, 4.1, 0.08, 0.5, 23.3],
];
function cricket(ac, [, f, n, p, gap, every, row, rest, , , len], seed) {
  const sr = ac.sampleRate, N = Math.round(len * sr), buf = ac.createBuffer(1, N, sr), d = buf.getChannelData(0), r = rand(seed); let t = 0.2 + r() * 1.2;
  while (t < len - 1) { const m = Math.max(2, row + Math.round((r() - 0.5) * 3)); for (let c = 0; c < m && t < len - 0.4; c++) { const lift = 0.75 + 0.25 * Math.sin((c + 0.5) / m * Math.PI), bend = 1 + (r() - 0.5) * 0.006;
    for (let i = 0; i < n; i++) { const s0 = Math.round((t + i * gap) * sr), l = Math.round(p * (0.86 + i * 0.07) * sr), a = lift * (0.62 + 0.38 * (i + 1) / n) * (0.94 + r() * 0.1); let ph = 0; for (let e = 0; e < l && s0 + e < N; e++) { const u = e / l, env = Math.sin(Math.PI * Math.pow(u, 0.72)) ** 2, w = f * bend * (1.012 - 0.026 * u); ph += TAU * w / sr; d[s0 + e] += (Math.sin(ph) + 0.09 * Math.sin(ph * 2) + 0.05 * Math.sin(ph * 0.5 + 1)) * env * a; } }
    t += every * (0.95 + r() * 0.1); } t += rest * (0.7 + r() * 0.6); }
  return buf;
}
function sound(ac, out) {
  const src = [], nodes = [], keep = (n) => (nodes.push(n), n), gain = (v, to) => { const g = keep(ac.createGain()); g.gain.value = v; if (to) g.connect(to); return g; }, sr = ac.sampleRate, r = rand(77), bus = gain(0.52, out), loop = (b, to, at = 0) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(0, at); src.push(s); return s; };
  // the canyon answers: soft, dark, two seconds long
  const ir = ac.createBuffer(2, Math.round(sr * 2.3), sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, k = 0.5 - 0.3 * Math.min(1, t); y += (r() * 2 - 1 - y) * k; d[i] = y * Math.exp(-t * 2.7) * Math.min(1, t * 40); } for (const [t, a] of [[0.19, 0.5], [0.31, 0.36], [0.52, 0.22]]) d[Math.round((t + c * 0.013) * sr)] += a; }
  const hall = keep(ac.createConvolver()); hall.buffer = ir; const wet = gain(0.55, bus); hall.connect(wet);
  const pan = (p, to) => { const n = keep(ac.createStereoPanner()); n.pan.value = p; n.connect(to); return n; };
  CRICKETS.forEach((c, i) => { const g = gain(c[8], pan(c[0], bus)), s = gain(c[8] * c[9] * 2, hall); const b = cricket(ac, c, 11 + i * 7), l = loop(b, g, i * 1.7); l.connect(s); });
  // the many far ones, that you only notice when they stop
  { const len = 9, b = ac.createBuffer(2, len * sr, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let v = 0; v < 5; v++) { const f = Math.round((3900 + r() * 900) * len) / len, w = Math.round((13 + r() * 9) * len) / len, slow = (1 + (r() * 3 | 0)) / len, p0 = r() * 6; for (let i = 0; i < d.length; i++) { const t = i / sr, e = Math.max(0, Math.sin(TAU * w * t + p0)) ** 3 * (0.55 + 0.45 * Math.sin(TAU * slow * t + p0 * 2)); d[i] += Math.sin(TAU * f * t + p0) * e * 0.2; } } } loop(b, gain(0.05, bus)); }
  // wind: brown noise, joined end to end, opened and closed slowly
  { const len = 11, n = len * sr, x = sr, b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), raw = new Float32Array(n + x); let y = 0; for (let i = 0; i < n + x; i++) { y = y * 0.996 + (r() * 2 - 1) * 0.075; raw[i] = y; } for (let i = 0; i < n; i++) d[i] = i < x ? raw[i] * Math.sin(i / x * Math.PI / 2) + raw[n + i] * Math.cos(i / x * Math.PI / 2) : raw[i]; } const lo = keep(ac.createBiquadFilter()); lo.type = 'lowpass'; lo.frequency.value = 190; lo.Q.value = 0.3; const g = gain(0.24, bus); lo.connect(g); loop(b, lo); const hi = keep(ac.createBiquadFilter()); hi.type = 'bandpass'; hi.frequency.value = 460; hi.Q.value = 0.8; const g2 = gain(0.09, bus); hi.connect(g2); loop(b, hi, 5);
    for (const [f, a, p] of [[0.061, 0.09, g.gain], [0.097, 0.06, g2.gain], [0.043, 170, hi.frequency]]) { const o = ac.createOscillator(); o.frequency.value = f; o.connect(gain(a, p)); o.start(); src.push(o); } }
  // the saucer's note: two voices that never quite agree
  const near = gain(0, null), side = pan(0, bus); near.connect(side); near.connect(gain(0.6, hall)); const wave = ac.createOscillator(); wave.frequency.value = 5.1; wave.start(); src.push(wave); const wander = ac.createOscillator(); wander.frequency.value = 0.23; wander.start(); src.push(wander); for (const [f, a] of [[329.6, 0.5], [493.9, 0.22], [662, 0.1]]) { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f; wave.connect(gain(f * 0.013, o.frequency)); wander.connect(gain(f * 0.05, o.frequency)); o.connect(gain(a, near)); o.start(); src.push(o); }
  const howl = (t, v = 1) => { const g = ac.createGain(), lp = ac.createBiquadFilter(), p = ac.createStereoPanner(); p.pan.value = r() > 0.5 ? 0.75 : -0.75; lp.type = 'lowpass'; lp.frequency.value = 1500; g.connect(lp).connect(p); p.connect(hall); p.connect(gain(0.12, bus)); let q = t; const cry = (d, f0, f1, f2, a) => { for (const [k, w] of [[1, 1], [2, 0.28], [3, 0.1]]) { const o = ac.createOscillator(), e = ac.createGain(), vb = ac.createOscillator(), vg = ac.createGain(); vb.frequency.value = 5.6; vg.gain.value = f1 * k * 0.012; vb.connect(vg).connect(o.frequency); o.frequency.setValueAtTime(f0 * k, q); o.frequency.exponentialRampToValueAtTime(f1 * k, q + d * 0.28); o.frequency.setValueAtTime(f1 * k, q + d * 0.62); o.frequency.exponentialRampToValueAtTime(f2 * k, q + d); e.gain.setValueAtTime(0, q); e.gain.linearRampToValueAtTime(a * w * v, q + d * 0.2); e.gain.setValueAtTime(a * w * v, q + d * 0.6); e.gain.linearRampToValueAtTime(0, q + d); o.connect(e).connect(g); o.start(q); vb.start(q); o.stop(q + d + 0.05); vb.stop(q + d + 0.05); } q += d + 0.1; }; cry(0.3, 560, 760, 640, 0.08); cry(0.26, 600, 800, 660, 0.09); cry(2.5, 430, 820, 520, 0.135); setTimeout(() => { p.disconnect(); }, 9000); };
  let next = ac.currentTime + 24 + r() * 20; const tick = setInterval(() => { const t = ac.currentTime; near.gain.setTargetAtTime(AIR.near * 0.068, t, 0.35); side.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, AIR.pan)), t, 0.4); wander.frequency.setTargetAtTime(0.2 + AIR.near * 0.25, t, 0.5); if (t > next) { howl(t + 0.05); next = t + 55 + r() * 70; } }, 140);
  return { howl, near, stop() { clearInterval(tick); for (const s of src) { try { s.stop(); } catch { /* over already */ } s.disconnect(); } for (const n of nodes) n.disconnect(); } };
}

export default { layout: layout(), press, look, sky, floor, dress, sound, music: 0.3 };
