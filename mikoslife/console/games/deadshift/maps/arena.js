// DEAD SHIFT — the rink as a building: the boards with their round corners, the benches, the box you sit in when you were bad, a steep
// bowl of seats all the way round, the rooms with glass fronts over it, the lights in the roof, and the ones who never went home.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shade } from '../kit.js';
import { Batch } from '../decor.js';
import { hand } from '../pictures.js';
import * as P from '../pieces.js';
import { rng, painted } from './common.js';

const C = P.C, OR = 0xc8662a, CR = 0xd8c8a4, BOT = 0x2c5648, PLUM = 0x7a2c3c, CONC = 0x6e645e, Q = Math.PI / 2;
const DEEP = 0.82, RISE = 0.54, WIDE = 0.57; // one row of seats: how deep, how much higher than the last, and how much room you get
/** the four sides: where the first row starts, which way it runs, which way is up the hill */
const SIDES = [
  { id: 'n', at: [21.9, 3.9], along: [1, 0], out: [0, -1], len: 69, y: 3.6, rows: 13, yaw: 0, aisles: [8.6, 17.2, 25.8, 34.5, 43.2, 51.8, 60.4], doors: [17.2, 34.5, 51.8], first: 101 },
  { id: 's', at: [21.9, 45.1], along: [1, 0], out: [0, 1], len: 69, y: 5.5, rows: 10, yaw: Math.PI, aisles: [8.6, 17.2, 25.8, 34.5, 43.2, 51.8, 60.4], doors: [8.6, 25.8, 43.2, 60.4], first: 201 },
  { id: 'w', at: [21.9, 3.9], along: [0, 1], out: [-1, 0], len: 40.2, y: 3.6, rows: 13, yaw: Q, aisles: [9.8, 20.1, 30.4], doors: [20.1], first: 111 },
  { id: 'e', at: [90.9, 3.9], along: [0, 1], out: [1, 0], len: 40.2, y: 3.6, rows: 13, yaw: -Q, aisles: [9.8, 20.1, 30.4], doors: [9.8, 30.4], first: 121 },
];
const FONT = { L: '10000 10000 10000 10000 10000 10000 11111', A: '01110 10001 10001 11111 10001 10001 10001', N: '10001 11001 10101 10101 10011 10001 10001', T: '11111 00100 00100 00100 00100 00100 00100', E: '11111 10000 10000 11110 10000 10000 11111', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110' };

/** the rooms with glass fronts: a warm light, a table, somebody standing very still */
const rooms = (seed) => painted(2048, 160, (x, W, H) => {
  const v = rng(seed), h = hand(x, () => v()); x.fillStyle = '#1b1614'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) { const X = i * 128 + 8, lit = v() < 0.72, w = 112, warm = ['#e8b468', '#d89a50', '#e8c890', '#b8c8a0'][(v() * 4) | 0]; x.fillStyle = lit ? warm : '#2a2422'; x.fillRect(X, 22, w, 104); if (!lit) { h.line([[X + 8, 30], [X + 40, 120]], 'rgba(255,255,255,.07)', 10); }
    else { x.fillStyle = 'rgba(60,24,10,.35)'; x.fillRect(X, 22, w, 16); x.fillRect(X, 104, w, 22); h.line([[X + w / 2, 22], [X + w / 2, 40]], '#3a2010', 3).round(X + w / 2, 46, 13, 8, '#fff0c0', 2); const n = 1 + (v() * 2.4 | 0); for (let k = 0; k < n; k++) { const px = X + 20 + v() * (w - 40), s = 0.8 + v() * 0.4; h.poly([[px - 17 * s, 126], [px - 13 * s, 92], [px + 13 * s, 92], [px + 17 * s, 126]], '#2a1614', 3).round(px, 80, 12 * s, 13 * s, '#3a201a', 3); x.fillStyle = '#f0d8a0'; for (const e of [-1, 1]) { x.beginPath(); x.arc(px + e * 5 * s, 79, 2.6 * s, 0, 7); x.fill(); } } if (v() < 0.4) { x.fillStyle = '#4a2818'; x.fillRect(X + 10, 100, 60, 7); } }
    x.fillStyle = '#4a3a30'; x.fillRect(X + w, 16, 16, 116); x.fillRect(X + w / 2 - 2, 22, 4, 104); }
  x.fillStyle = '#5a463a'; x.fillRect(0, 12, W, 10); x.fillRect(0, 126, W, 10); x.fillStyle = '#7a2c3c'; x.fillRect(0, 136, W, 24); h.dirt(W, H, 50);
});
/** the long lit line that runs all the way round and never stops talking */
const ticker = () => painted(2048, 40, (x, W, H) => { x.fillStyle = '#120a08'; x.fillRect(0, 0, W, H); x.font = '900 30px Impact, "Arial Black", sans-serif'; x.textBaseline = 'middle'; const T = [['LANTERNS', '#ffb040'], ['WARM TEA UNDER THE STAND', '#ff6a40'], ['TONIGHT GRAVEL AUNT', '#7ad8c8'], ['PLEASE STAY IN YOUR SEATS', '#ffe0a0'], ['LAST TRAIN HAS GONE', '#ff6a40']]; let u = 20; for (const [t, c] of T) { x.fillStyle = c; x.fillText(t, u, H / 2 + 2); u += x.measureText(t).width + 40; x.beginPath(); x.arc(u - 20, H / 2, 6, 0, 7); x.fill(); u += 14; } x.fillStyle = 'rgba(0,0,0,.5)'; for (let i = 0; i < W; i += 4) x.fillRect(i, 0, 1, H); for (let j = 0; j < H; j += 4) x.fillRect(0, j, W, 1); });

/** one length of the boards, standing at 0, 0 and looking down +z */
const fence = (l, n0 = 0, ads = true) => (K) => {
  const n = Math.max(1, Math.round(l / 2.4)), a = -l / 2; K.b('lam', a, -0.1, -a, 0.1, 0, 1.1, 0xe0d8c4, false); K.b('lam', a, -0.12, -a, 0.12, 0, 0.2, C.mustard, false); K.b('lam', a, -0.14, -a, 0.14, 1.08, 1.16, PLUM, false); K.quad('glass', 0, 1.83, 0, l, 1.34, 0xa8c0cc); K.F.box(a, -0.1, -a, 0.1, 0, 2.8);
  for (let i = 0; i <= n; i++) K.pipe('metal', [[a + i * l / n, 1.1, 0], [a + i * l / n, 2.55, 0]], 0.03, C.steel, 5);
  if (ads) for (let i = 0; i < n; i++) { const m = a + (i + 0.5) * l / n, k = (i * 3 + n0) % 4, t = ['BREAD|EVERY DAY', 'LAMPS|FOR DARK ROOMS', 'WARM TEA|UNDER THE STAND', 'HATS|HATS HATS'][k], c = ['#a83426,#f4e8c8', '#22384a,#f0c848', '#2f6a64,#f4e8c8', '#c8942c,#3a1c10'][(i + n0) % 4]; for (const s of [-1, 1]) K.pic('ad', m, 0.64, s * 0.115, l / n * 0.92, 0.6, s > 0 ? 0 : Math.PI, { a: t, b: c }); }
};

export function boards(F, K) {
  const put = K.put.bind(K), R = 4, run = (x0, z0, x1, z1, n = 0) => { const X = x1 - x0 > z1 - z0; put((x0 + x1) / 2, 0, (z0 + z1) / 2, X ? 's' : 'e', fence(X ? x1 - x0 : z1 - z0, n), { lean: 0 }); };
  run(34, 10.8, 43.4, 11, 0); run(47.4, 10.8, 60, 11, 2); run(37.4, 37, 53, 37.2, 1); run(29.8, 14.9, 30, 22, 3); run(29.8, 26, 30, 33.1, 0);
  for (const [cx, cz, a0] of [[33.9, 14.9, Math.PI], [33.9, 33.1, Q]]) { // the round corners, six short boards each
    const n = 6, step = Q / n, l = 2 * R * Math.tan(step / 2) + 0.03; for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * step; put(cx + Math.cos(a) * R, 0, cz + Math.sin(a) * R, Math.atan2(Math.cos(a), Math.sin(a)), fence(l, i, false), { lean: 0 }); }
    const X = cx + Math.cos(a0 + Math.PI / 4) * R * 1.4142, Z = cz + Math.sin(a0 + Math.PI / 4) * R * 1.4142, V = []; for (let i = 0; i < n; i++) { const p = [a0 + i * step, a0 + (i + 1) * step].map((a) => [cx + Math.cos(a) * R, cz + Math.sin(a) * R]); V.push(X, 0, Z, p[0][0], 0, p[0][1], p[1][0], 0, p[1][1]); }
    const g = new THREE.BufferGeometry(), N = V.length / 3; { const A = new THREE.Vector3(V[3] - V[0], 0, V[5] - V[2]), B = new THREE.Vector3(V[6] - V[0], 0, V[8] - V[2]); if (A.cross(B).y < 0) for (let i = 0; i < V.length; i += 9) for (let k = 0; k < 3; k++) { const t = V[i + 3 + k]; V[i + 3 + k] = V[i + 6 + k]; V[i + 6 + k] = t; } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: N * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(N * 2), 2)); K.add('concrete', g, { p: [0, 0.03, 0], c: 0x4e4642 });
  }
}

/** three rows you can climb. gaps: where the benches took the first one away */
export function stands(F, K) {
  const b = K.b.bind(K), put = K.put.bind(K), row = (x0, x1, j, south) => { const h = 0.5 * (j + 1), a = south ? 38.4 + j * 1.9 : 9.7 - (j + 1) * 1.9, e = south ? Math.min(44, a + 1.9) : a + 1.9; b('concrete', x0, a, x1, e, 0, h, 0x7a7068, {}, 0x5a504a); b('lam', x0, south ? a : e - 0.1, x1, south ? a + 0.1 : e, h, h + 0.012, C.mustard, false); const n = Math.floor((x1 - x0 - 0.6) / 4.6); for (let i = 0; i < n; i++) put(x0 + (x1 - x0 - n * 4.6) / 2 + (i + 0.5) * 4.6, h, south ? e - 0.42 : a + 0.42, south ? 'n' : 's', P.seats({ n: 7, c: j === 2 ? C.mustard : OR }), { lean: 0 }); };
  row(24, 30.8, 0, false); row(60.4, 88, 0, false); row(24, 88, 1, false); row(24, 88, 2, false); for (let j = 0; j < 3; j++) { row(24, 31.4, j, true); row(59, 88, j, true); } row(38, 53, 1, true); row(38, 53, 2, true); row(52, 53, 0, true);
}

const sign = (K, x, y, z, f, a, b, w = 1.8) => K.put(x, 0, z, f, P.wallSign({ a, b, w, y, key: 'lit' }), { lean: 0 });
/** two benches side by side, just as they were left; and across the ice the two boxes with the clock between them */
export function benches(F, K, S, W0) {
  const b = K.b.bind(K), put = K.put.bind(K), glass = (x, z0, z1, h = 2.4) => { b('lam', x - 0.05, z0, x + 0.05, z1, 0, 1.0, 0xe0d8c4, false); K.quad('glass', x, (1 + h) / 2, (z0 + z1) / 2, z1 - z0, h - 1, 0xa8c0cc, [0, Q, 0]); for (const z of [z0, z1]) K.pipe('metal', [[x, 0, z], [x, h, z]], 0.035, C.steel, 5); F.box(x - 0.06, z0, x + 0.06, z1, 0, 2.8); };
  const stick = (x, y, z, c, tip) => (k) => { k.pipe('oak', [[0, 0, 0], [0.02, 1.32, tip]], 0.016, C.pine, 5); k.box('lam', 0.02, 1.22, tip * 0.94, 0.04, 0.26, 0.04, c); k.box('oak', 0.13, 0.03, 0, 0.3, 0.07, 0.03, 0x2a221e, [0, 0, 0.14]); };
  const helmet = (c) => (k) => { k.add('lam', new THREE.SphereGeometry(0.15, 12, 8, 0, 6.3, 0, 1.7), { p: [0, 0.05, 0], s: [1, 1, 1.18], c, c2: shade(c, 1.15) }); k.box('metal', 0, 0.05, 0.19, 0.22, 0.02, 0.02, C.steel); for (const s of [-1, 0, 1]) k.box('metal', s * 0.08, 0.0, 0.19, 0.015, 0.14, 0.015, C.steel); };
  const glove = (c) => (k) => { k.box('cloth', 0, 0.07, 0, 0.17, 0.11, 0.3, c); k.box('cloth', 0.1, 0.07, 0.05, 0.08, 0.09, 0.15, shade(c, 0.8), [0, 0.5, 0]); k.box('cloth', 0, 0.08, -0.17, 0.2, 0.14, 0.1, C.cream); };
  const bottle = (c) => (k) => { k.cyl('lam', 0, 0.11, 0, 0.042, 0.038, 0.2, 0xe8e0d0, [0, 0, 0], 9); k.cyl('lam', 0, 0.235, 0, 0.034, 0.03, 0.05, c, [0, 0, 0], 9); };
  for (const [x0, x1, name, col, trim] of [[31.4, 43.0, 'LANTERNS', PLUM, C.mustard], [48.0, 59.8, 'VISITORS', BOT, C.cream]]) {
    const L = x1 - x0, m = (x0 + x1) / 2; b('jute', x0, 7.84, x1, 10.76, 0, 0.03, 0x34302e, false); b('oak', x0 + 0.3, 9.1, x1 - 0.3, 9.5, 0.4, 0.47, 0xa87a48, false); F.box(x0 + 0.3, 9.1, x1 - 0.3, 9.5, 0, 0.47); for (let x = x0 + 0.8; x < x1 - 0.4; x += 1.7) K.pipe('metal', [[x, 0, 9.3], [x, 0.4, 9.3]], 0.04, C.iron, 6);
    b('oak', x0 + 0.1, 10.52, x1 - 0.1, 10.78, 0.92, 0.97, 0xa87a48, false); K.quad('glass', m, 1.65, 7.84, L, 1.3, 0x90a4b0); b('metal', x0, 7.8, x1, 7.88, 2.3, 2.36, col, false); F.box(x0, 7.76, x1, 7.86, 0, 2.8); for (let x = x0; x <= x1 + 0.01; x += L / 5) K.pipe('metal', [[x, 0.9, 7.84], [x, 2.36, 7.84]], 0.03, C.steel, 5);
    sign(K, m, 1.75, 7.9, 's', name, name === 'LANTERNS' ? '#7a2c3c,#f0dcb0' : '#2c5648,#f0dcb0', 3); for (let i = 0; i < 9; i++) { const x = x0 + 0.7 + i * (L - 1.4) / 8; if (i % 4 !== 2) put(x, 0.97, 10.65, i, bottle(i % 2 ? OR : C.teal)); if (i % 3 === 0) put(x + 0.2, 0.47, 9.3, i * 0.9, helmet(i % 2 ? C.cream : col)); else if (i % 3 === 1) { put(x, 0.47, 9.28, 0.3 + i, glove(col)); put(x + 0.26, 0.47, 9.34, -0.4 + i, glove(col)); } }
    for (let i = 0; i < 5; i++) put(x0 + 0.5 + i * 0.3, 0.03, 10.4 - (i % 2) * 0.05, 0, stick(0, 0, 0, i % 2 ? col : trim, 0.22), { lean: 0.02 });
    for (const [x, n, c] of [[m - 3.4, '71', col], [m + 3.2, '9', col]]) { K.pic('shirt', x, 1.55, 7.98, 0.86, 0, 0, { n: 1 }); K.pic('banner', x, 1.5, 8.0, 0.34, 0, 0, { a: n, b: name === 'LANTERNS' ? '#7a2c3c,#f0dcb0,#d8843a' : '#2c5648,#f0dcb0,#f0b448' }); }
    put(m + 1.6, 0.03, 8.4, 0.2, P.roadCase({ a: 'TAPE', w: 0.9, h: 0.5, d: 0.5, c: col })); put(m - 1.2, 0.03, 8.4, 0, P.litter({ n: 5, r: 1, kinds: ['plan', 'scrap'] }), { lean: 0 });
  }
  glass(43.2, 8.7, 10.76); glass(47.8, 8.7, 10.76); b('oak', 31.4, 8.0, 31.44, 9.2, 0.9, 1.9, 0x6a4a34, false); K.pic('chalk', 31.46, 1.4, 8.6, 1.2, 0, Q, { a: 'GO LEFT|THEN LEFT', b: '#26382e' }); b('metal', 30.8, 7.84, 31.3, 10.76, 0, 0.5, 0x5a504a, {});
  // the boxes
  b('jute', 38, 37.2, 52, 40.3, 0, 0.03, 0x34302e, false); for (const x of [38.05, 42.4, 47.2, 51.95]) glass(x, 37.2, 40.3); b('concrete', 38, 40.28, 52, 40.32, 0, 1.0, 0x5a504a, false); K.quad('glass', 45, 1.7, 40.28, 14, 1.4, 0x90a4b0); F.box(38, 40.2, 52, 40.34, 0, 2.8);
  for (const [x, a] of [[40.2, 'BE GOOD'], [49.6, 'SIT DOWN']]) { b('oak', x - 1.5, 39.3, x + 1.5, 39.72, 0.4, 0.47, 0xa87a48, false); for (const s of [-1, 1]) K.pipe('metal', [[x + s * 1.2, 0, 39.5], [x + s * 1.2, 0.4, 39.5]], 0.04, C.iron, 6); sign(K, x, 2.0, 40.2, 'n', a, '#c8942c,#3a1c10', 1.9); put(x + 1, 0.47, 39.5, 2, helmet(PLUM)); put(x - 1.1, 0.03, 37.9, Math.PI, stick(0, 0, 0, OR, 0.2), { lean: 0.02 }); }
  b('oak', 43.1, 37.7, 46.5, 38.4, 0.72, 0.8, 0x6a4a34, false); for (const x of [43.2, 46.4]) K.pipe('metal', [[x, 0, 38], [x, 0.72, 38]], 0.04, C.iron, 6); put(44, 0.8, 38, 0, (k) => { k.box('metal', 0, 0.14, 0, 0.7, 0.28, 0.4, 0x4a4442); k.pic('gauges', 0, 0.16, 0.205, 0.6, 0.22, 0, { n: 3 }); k.box('lam', 0.2, 0.3, 0.06, 0.1, 0.04, 0.1, 0xc83a28); }); put(45.2, 0.8, 38.02, 0.2, (k) => { k.pipe('metal', [[0, 0, 0], [0, 0.26, 0.02], [0.02, 0.34, 0.12]], 0.012, C.steel, 5); k.add('metal', new THREE.SphereGeometry(0.035, 8, 6), { p: [0.02, 0.35, 0.15], c: 0x3a3a3a }); k.cyl('lam', 0, 0.01, 0, 0.09, 0.09, 0.02, C.black, [0, 0, 0], 12); }); K.pic('clock', 44.8, 2.0, 40.2, 0.9, 0, Math.PI, { key: 'lit' }); put(44.8, 0.03, 39.2, 'n', P.stool({ c: OR }));
}

/** the hill of seats, the rooms above it and what hangs in the roof */
export function bowl(F, K, S, W0) {
  const b = K.b.bind(K), v = rng(811), seats = { n: [], s: [], w: [], e: [] }, tint = new THREE.Color(), word = 'LANTERNS', O = new THREE.Object3D();
  const step = (x, z, w, d, y, a = 0, c = CONC, h = 0.62) => K.box('concrete', x, y - h / 2, z, w, h, d, shade(c, 0.55), [0, a, 0], c), plain = K.plain; K.plain = true;
  const colour = (j, u, letter) => { const q = letter ? 0xfff0cc : j < 3 ? C.mustard : v() < 0.94 ? OR : 0xa8502a; tint.set(q).multiplyScalar(letter ? 2.4 : (1.75 - j * 0.05) * (0.88 + v() * 0.2)); return tint.clone(); };
  for (const D of SIDES) {
    const at = (u, d) => [D.at[0] + D.along[0] * u + D.out[0] * d, D.at[1] + D.along[1] * u + D.out[1] * d], X = D.along[0] === 1, mid = D.len / 2;
    for (let j = 0; j < D.rows; j++) {
      const y = D.y + j * RISE, [cx, cz] = at(mid, (j + 0.5) * DEEP); step(cx, cz, X ? D.len : DEEP, X ? DEEP : D.len, y); if (j % 2 === 0) { const [ex, ez] = at(mid, j * DEEP + 0.02); K.box('lam', ex, y + 0.004, ez, X ? D.len : 0.05, 0.012, X ? 0.05 : D.len, 0x9a8868); }
      for (const a of D.aisles) { if (D.doors.includes(a) && j > 2 && j < 10) continue; const [hx, hz] = at(a, (j + 0.76) * DEEP), [nx, nz] = at(a, j * DEEP + 0.03); K.box('concrete', hx, y + RISE / 4, hz, X ? 1.1 : DEEP * 0.48, RISE / 2, X ? DEEP * 0.48 : 1.1, 0x8a8078); K.box('lam', nx, y + 0.008, nz, X ? 1.1 : 0.07, 0.02, X ? 0.07 : 1.1, C.mustard); }
      const n = Math.floor((D.len - 0.4) / WIDE), u0 = (D.len - n * WIDE) / 2 + WIDE / 2; for (let i = 0; i < n; i++) { const u = u0 + i * WIDE; if (D.aisles.some((a) => Math.abs(u - a) < 0.55 + WIDE / 2)) continue; if (j > 2 && j < 10 && D.doors.some((a) => Math.abs(u - a) < 1.75 + WIDE / 2)) continue; if (v() < 0.012) continue;
        let on = false; if (D.id === 's' && j >= 1 && j <= 7) for (let k = 0; k < 8; k++) { const c0 = 24 + k * 9 + Math.floor(k / 2) * 2 + (n - 120) / 2, c = Math.floor(n - 1 - i - c0 + 0.5); if (c >= 0 && c < 5 && FONT[word[k]].split(' ')[7 - j][c] === '1') on = true; }
        const [x, z] = at(u, (j + 0.52) * DEEP); seats[D.id].push({ x, y, z, yaw: D.yaw + (v() - 0.5) * 0.05, c: colour(j, u, on), j }); }
    }
    // the ways out: a lit mouth in the hill with its number over it
    for (const [k, a] of D.doors.entries()) { const y = D.y + 2 * RISE, [x, z] = at(a, 3 * DEEP), f = D.yaw, ty = y + 2.5; K.put(x, y, z, f, (q) => { for (const s of [-1, 1]) q.b('concrete', s > 0 ? 1.15 : -1.55, -5.4, s > 0 ? 1.55 : -1.15, 0, 0, 2.5, 0x8a7c70, false); q.b('concrete', -1.55, -5.4, 1.55, 0, 2.2, 2.62, 0x8a7c70, false); q.quad('glow', 0, 1.1, -1.5, 2.3, 2.2, 0xd88a48, [0, 0, 0], 0xffd49a); q.b('concrete', -1.15, -1.5, 1.15, 0, -0.3, 0, 0x8a8078, false); q.b('lam', -1.6, -0.02, 1.6, 0.06, 2.18, 2.66, PLUM, false); q.pic('sign', 0, 2.42, 0.075, 0.9, 0.42, 0, { a: String(D.first + k * 2), b: '#7a2c3c,#f4dca8', key: 'lit' }); q.pipe('metal', [[-1.5, 0, 0.7], [-1.5, 0.95, 0.7], [1.5, 0.95, 0.7], [1.5, 0, 0.7]], 0.03, C.steel, 5); }, { lean: 0 }); }
    for (const a of D.aisles) { const lo = D.doors.includes(a) ? 10 : 1, [x0, z0] = at(a, lo * DEEP), [x1, z1] = at(a, (D.rows - 0.6) * DEEP), y0 = D.y + lo * RISE, y1 = D.y + (D.rows - 1) * RISE; K.pipe('metal', [[x0, y0, z0], [x0, y0 + 0.92, z0], [x1, y1 + 0.92, z1], [x1, y1, z1]], 0.025, C.steel, 5); }
    { const [x0, z0] = at(0, 0.06), [x1, z1] = at(D.len, 0.06), m = Math.round(D.len / 3); K.pipe('metal', [[x0, D.y + 1, z0], [x1, D.y + 1, z1]], 0.03, C.steel, 6); for (let i = 0; i <= m; i++) { const [x, z] = at(D.len * i / m, 0.06); K.pipe('metal', [[x, D.y, z], [x, D.y + 1, z]], 0.022, C.steel, 5); } for (const q of [0.35, 0.68]) K.pipe('metal', [[x0, D.y + q, z0], [x1, D.y + q, z1]], 0.014, C.steel, 4); }
  }
  // the two round ends of the hill
  for (const [cx, cz, a0] of [[21.9, 3.9, Math.PI], [90.9, 3.9, 1.5 * Math.PI]]) for (let j = 0; j < 13; j++) { const y = 3.6 + j * RISE, r = (j + 0.5) * DEEP, last = j === 12, o = last ? 5 : 0, n = 5; for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * Q / n, R1 = r + DEEP / 2 + o, m = r + o / 2; step(cx + Math.cos(a) * m, cz + Math.sin(a) * m, 2 * R1 * Math.tan(Q / n / 2) + 0.02, DEEP + o, y, Math.atan2(Math.cos(a), Math.sin(a))); } const k = Math.floor(Q * r / WIDE); for (let i = 0; i < k; i++) { if (r < 1.2) break; const a = a0 + (i + 0.5) * Q / k; seats[a0 > 4 ? 'e' : 'w'].push({ x: cx + Math.cos(a) * r, y, z: cz + Math.sin(a) * r, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), c: colour(j, 0, false), j }); } }
  // the corners by the concourse are stair towers
  for (const [x0, x1, f, t] of [[11, 21.9, 'e', '#7a2c3c,#f0dcb0'], [90.9, 101.7, 'w', '#2c5648,#f0dcb0']]) { b('concrete', x0, 44.1, x1, 53.4, 3, 12.4, 0x7a6e66, false, 0x4a403c); b('lam', x0 - 0.05, 44.05, x1 + 0.05, 53.45, 8.6, 9.1, PLUM, false); for (let i = 0; i < 3; i++) K.quad('glow', x0 + (x1 - x0) * (0.24 + i * 0.26), 7.2, 44.08, 1.1, 1.7, [0xd8a058, 0x3a302a, 0xe8c080][i], [0, Math.PI, 0]); K.pic('clock', f === 'e' ? x1 - 3 : x0 + 3, 10.7, 44.03, 2.2, 0, Math.PI, { key: 'lit' }); }
  // the rooms with glass fronts, the talking line under them, and the dark wall behind it all
  const strip = (D, y0, y1, d, rep) => { const X = D.along[0] === 1, l = D.len + (D.id === 's' ? 0 : D.id === 'n' ? 21 : 10.6), off = D.id === 'w' || D.id === 'e' ? -5.3 : 0, g = new THREE.PlaneGeometry(l, y1 - y0), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, U.getX(i) * l / rep); g.rotateY(D.yaw); g.translate(D.at[0] + D.along[0] * (D.len / 2 + (X ? 0 : off)) + D.out[0] * d, (y0 + y1) / 2, D.at[1] + D.along[1] * (D.len / 2 + (X ? 0 : off)) + D.out[1] * d); return g; };
  const top = (D) => D.y + (D.rows - 1) * RISE, T1 = rooms(301), T2 = ticker(); for (const t of [T1, T2]) t.wrapS = THREE.RepeatWrapping;
  const glassy = new THREE.Mesh(mergeGeometries(SIDES.map((D) => strip(D, top(D) + 0.5, top(D) + 2.8, D.rows * DEEP - 0.02, 34))), new THREE.MeshBasicMaterial({ map: T1, color: 0xb0a8a4 })), talk = new THREE.Mesh(mergeGeometries(SIDES.map((D) => strip(D, top(D) + 0.02, top(D) + 0.5, D.rows * DEEP - 0.06, 24))), new THREE.MeshBasicMaterial({ map: T2, color: 0x282422 })); K.group.add(glassy, talk);
  for (const D of SIDES) { const X = D.along[0] === 1, y = top(D), d = D.rows * DEEP, x0 = X ? 0 : D.at[0] + D.out[0] * d, z0 = X ? D.at[1] + D.out[1] * d : -8, s = X ? D.out[1] : D.out[0]; const q = X ? [9, s < 0 ? z0 - 0.4 : z0, 103, s < 0 ? z0 : z0 + 0.4] : [s < 0 ? x0 - 0.4 : x0, -8, s < 0 ? x0 : x0 + 0.4, 54]; b('concrete', ...q, y - 0.6, 16.6, 0x2a2426, false, 0x3a3230); const l = X ? 90 : 60; K.box('lam', X ? 56.4 : D.at[0] + D.out[0] * (d - 0.2), y + 2.95, X ? D.at[1] + D.out[1] * (d - 0.2) : 22, X ? l : 0.5, 0.3, X ? 0.5 : l, PLUM); }
  b('concrete', 9, -8, 103.4, 60, 16.4, 16.8, 0x221e20, false);
  // steel, ducts and rows of lamps
  for (let i = 0; i < 9; i++) K.put(56.4, 0, 0.5 + i * 5.6, 0, P.truss({ len: 90, y: 15.3, s: 0.9, c: 0x5a5458 }), { lean: 0 }); for (const z of [9.6, 38.6]) { K.pipe('plate', [[14, 13.9, z], [99, 13.9, z]], 0.5, 0x6a6468, 10); for (let x = 18; x < 98; x += 8) K.add('metal', new THREE.TorusGeometry(0.53, 0.04, 5, 16), { p: [x, 13.9, z], r: [0, Q, 0], c: 0x4a4448 }); }
  for (let i = 0; i < 6; i++) for (let k = 0; k < 9; k++) { const x = 20 + k * 9.2, z = 11.7 + i * 5.6 - 5.6 * 0.5; K.box('metal', x, 14.72, z, 1.5, 0.2, 0.62, 0x3a3634); K.quad('powered', x, 14.61, z, 1.34, 0.48, 0xfff0cc, [Q, 0, 0]); K.pipe('metal', [[x, 14.8, z], [x, 15.3, z]], 0.02, C.iron, 4); }
  K.plain = plain;
  for (let i = 0; i < 8; i++) for (const [j, z] of [[0, 14.4], [1, 33.6]]) { const x = 30 + i * 6.6; if (j && i > 5) continue; for (const s of [0, 1]) K.pic('banner', x, 12.5, z + (s ? -0.012 : 0.012), 2, 0, s * Math.PI, { a: ['71', '4', '9', '22', '13', '31', '7', '2'][(i + j * 3) % 8], b: (i + j) % 2 ? '#7a2c3c,#f0dcb0,#d8843a' : '#2c5648,#f0dcb0,#f0b448' }); K.pipe('metal', [[x, 14, z], [x, 15.2, z]], 0.015, C.black, 3); }
  scoreboard(F, K, S, W0);
  crowd(F, K, S, W0, seats);
  let k = 0; K.moving.push((dt, t, on, g) => { const s = Math.floor(t * 12); if (s === k) return; k = s; const P1 = !!g?.power; talk.material.color.setHex(P1 ? 0xffffff : 0x282422); if (P1) T2.offset.x = (s * 0.0022) % 1; });
}

/** the cube over the middle of the ice keeps the real score: which night it is, and how many you have put down */
function scoreboard(F, K, S, W0) {
  const x = 41.5, y = 8.6, z = 24, c = document.createElement('canvas'); c.width = 512; c.height = 288; const q = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; let last = '';
  const paint = (night, down, on) => { const id = `${night} ${down} ${on}`; if (id === last) return; last = id; const A = on ? '#ffb040' : '#5a4020', R = on ? '#ff5a38' : '#4a2018', G = on ? '#7ad8c8' : '#2a4440'; q.fillStyle = '#0e0a08'; q.fillRect(0, 0, 512, 288); q.strokeStyle = '#3a2a20'; q.lineWidth = 6; q.strokeRect(5, 5, 502, 278); q.textAlign = 'center'; q.textBaseline = 'middle'; const w = (t, X, Y, s, col) => { q.font = `900 ${s}px Impact, "Arial Black", sans-serif`; q.fillStyle = col; q.fillText(t, X, Y); };
    w('LANTERNS', 130, 40, 38, A); w('VISITORS', 382, 40, 38, G); w(String(Math.min(999, down)), 130, 124, 108, R); w('0', 382, 124, 108, R); q.fillStyle = '#3a2a20'; q.fillRect(253, 24, 6, 150); q.fillRect(20, 190, 472, 5); w(`NIGHT ${night}`, 256, 238, 68, A); q.fillStyle = 'rgba(0,0,0,.42)'; for (let i = 0; i < 512; i += 4) q.fillRect(i, 0, 1.4, 288); for (let j = 0; j < 288; j += 4) q.fillRect(0, j, 512, 1.4); tex.needsUpdate = true; };
  paint(1, 0, false); K.b('metal', x - 2.6, z - 2.6, x + 2.6, z + 2.6, y - 1.6, y + 1.9, 0x3a2a24, false, 0x241a18); K.b('metal', x - 2.8, z - 2.8, x + 2.8, z + 2.8, y + 1.9, y + 2.2, PLUM, false);
  const gs = [[0, 1, 0], [0, -1, Math.PI], [1, 0, Q], [-1, 0, -Q]].map(([dx, dz, a]) => { K.pic('hazard', x + dx * 2.63, y - 1.42, z + dz * 2.63, 5, 0.26, a); K.pic('sign', x + dx * 2.64, y + 1.62, z + dz * 2.64, 3.4, 0.44, a, { a: 'LANTERN PARK', b: '#7a2c3c,#f4dca8', key: 'lit' }); const g = new THREE.PlaneGeometry(4.7, 2.64); g.rotateY(a); g.translate(x + dx * 2.64, y + 0.08, z + dz * 2.64); return g; });
  K.group.add(new THREE.Mesh(mergeGeometries(gs), new THREE.MeshBasicMaterial({ map: tex }))); K.add('metal', new THREE.TorusGeometry(3.1, 0.12, 7, 34), { p: [x, y - 1.95, z], r: [Q, 0, 0], c: C.brass }); for (const [a, e] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]) { K.pipe('metal', [[x + a, y + 2.2, z + e], [x + a * 0.6, 15.3, z + e * 0.6]], 0.03, C.steel, 5); K.pipe('metal', [[x + a, y - 1.6, z + e], [x + a * 0.95, y - 1.95, z + e * 0.95]], 0.03, C.steel, 5); }
  for (let i = 0; i < 20; i++) K.add('powered', new THREE.SphereGeometry(0.1, 6, 5), { p: [x + Math.cos(i * 0.31416) * 3.1, y - 1.97, z + Math.sin(i * 0.31416) * 3.1], c: i % 2 ? 0xffb040 : 0xff6a40 }); for (const [dx, dz, a] of [[1, 1, Q / 2], [1, -1, Q * 1.5], [-1, 1, -Q / 2], [-1, -1, -Q * 1.5]]) K.put(x + dx * 2.9, y - 0.4, z + dz * 2.9, a, (k) => { for (let i = 0; i < 3; i++) { k.box('metal', 0, i * 0.7, 0, 0.8, 0.62, 0.5, 0x2a2624, [0.1 + i * 0.06, 0, 0]); k.cyl('lam', 0, i * 0.7, 0.27, 0.24, 0.24, 0.04, 0x4a4442, [Q, 0, 0], 14); } }, { lean: 0 });
  K.moving.push((dt, t, on, g) => paint(Math.max(1, g?.round?.n || 1), g?.stats?.kills || 0, !!g?.power));
}

/** a seat, a doll that sits in it, and what each of them does when you are not looking */
function crowd(F, K, S, W0, seats) {
  const O = new THREE.Object3D(), geo = (fn) => { const B = new Batch(); fn(B); return mergeGeometries(B.g.lam, false); }, lam = K.mats.lam, all = [], v = rng(77);
  const chair = geo((B) => { B.box('lam', 0, 0.72, -0.1, 0.5, 0.5, 0.05, 0xffffff, [-0.12, 0, 0], 0xb8b0a8); B.box('lam', 0, 0.56, 0.0, 0.48, 0.4, 0.05, 0xd8d0c8, [0.08, 0, 0]); B.box('lam', 0.27, 0.3, 0, 0.04, 0.6, 0.06, 0x4a4644); });
  for (const L of Object.values(seats)) { const m = new THREE.InstancedMesh(chair, lam, L.length); L.forEach((s, i) => { O.position.set(s.x, s.y, s.z); O.rotation.set(0, s.yaw, 0); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, s.c); if (s.j > 0) all.push(s); }); m.receiveShadow = true; m.computeBoundingSphere(); K.group.add(m); }
  const MAX = 720, FEW = 60, coat = geo((B) => { B.add('lam', new THREE.CylinderGeometry(0.15, 0.24, 0.56, 9), { p: [0, 0.74, 0], c: 0xffffff, c2: 0xc8c0b8 }); for (const s of [-1, 1]) { B.box('lam', s * 0.1, 0.5, 0.2, 0.15, 0.14, 0.44, 0x8a8480); B.box('lam', s * 0.1, 0.24, 0.4, 0.12, 0.44, 0.13, 0x6a6460); B.box('lam', s * 0.24, 0.74, 0.1, 0.09, 0.4, 0.11, 0xe8e0d8, [-0.5, 0, s * 0.1]); } B.add('lam', new THREE.TorusGeometry(0.14, 0.05, 5, 10), { p: [0, 1.02, 0], r: [Q, 0, 0], c: 0xffffff }); });
  const head = geo((B) => { B.add('lam', new THREE.SphereGeometry(0.21, 12, 9), { p: [0, 1.22, 0], s: [1, 1.06, 0.96], c: 0xe0c8a0, c2: 0xc8aa80 }); for (const s of [-1, 1]) { B.add('lam', new THREE.CylinderGeometry(0.062, 0.062, 0.025, 10), { p: [s * 0.082, 1.245, 0.196], r: [Q, 0, -s * 0.36], c: 0x1a1412 }); for (const a of [0.78, -0.78]) B.box('lam', s * 0.083, 1.245, 0.212, 0.07, 0.013, 0.012, 0xf0e4c8, [0, s * 0.36, a]); } B.box('lam', 0, 1.13, 0.196, 0.13, 0.012, 0.014, 0x3a2018, [0.2, 0, 0.06]); B.add('lam', new THREE.SphereGeometry(0.22, 10, 6, 0, 6.3, 0, 1.25), { p: [0, 1.255, -0.02], s: [1.02, 1.02, 1], c: 0x3a2a22 }); });
  const body = new THREE.InstancedMesh(coat, lam, MAX), top = new THREE.InstancedMesh(head, lam, MAX), light = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 7, 5), new THREE.MeshBasicMaterial({ color: 0xffc070 }), 300); for (const m of [body, top, light]) { m.frustumCulled = false; m.count = 0; K.group.add(m); }
  const used = new Set(), who = [], COATS = [0xa84a2c, 0xc8942c, 0x3a6a6e, 0x7a3c50, 0x5a6a3c, 0xb8a888, 0x4a4a5a, 0x8a5a3a], c = new THREE.Color(), pick = () => { for (let i = 0; i < 60; i++) { const k = Math.random() * all.length | 0; if (!used.has(k)) { used.add(k); return k; } } return -1; };
  for (let i = 0; i < MAX; i++) { const k = i < 9 ? all.findIndex((s, n) => !used.has(n) && s.j === 1 + (i % 3) && v() < 0.02) : -1, s = k >= 0 ? (used.add(k), k) : pick(); who.push({ s, a: 0, ph: v() * 6.28, sp: 0.85 + v() * 0.3 }); body.setColorAt(i, c.set(COATS[i % 8]).multiplyScalar(0.8 + v() * 0.4)); }
  const set = (i, lift = 0, roll = 0, turn = 0) => { const w = who[i], s = all[w.s]; O.position.set(s.x - Math.sin(s.yaw) * -0.06, s.y + lift, s.z + Math.cos(s.yaw) * 0.06); O.rotation.set(0, s.yaw, roll, 'YXZ'); O.scale.setScalar(1); O.updateMatrix(); body.setMatrixAt(i, O.matrix); O.rotation.set(0, s.yaw + turn, roll * 1.6, 'YXZ'); O.updateMatrix(); top.setMatrixAt(i, O.matrix); };
  for (let i = 0; i < MAX; i++) set(i); let n = FEW, beat = -1; body.count = top.count = FEW; const eye = {}, dir = new THREE.Vector3();
  K.moving.push((dt, t, on, g) => {
    const b = Math.floor(t * 12); if (b === beat || !g) return; beat = b; const show = W0.show, goal = show ? MAX : FEW; n = n < goal ? Math.min(goal, n + 7) : Math.max(goal, n - 12); body.count = top.count = n; light.count = show ? Math.min(300, n >> 1) : 0;
    if (show) { const k = b / 12; for (let i = 0; i < n; i++) { const w = who[i], h = Math.abs(Math.sin(k * 3.9 * w.sp + w.ph)); set(i, 0.2 + h * 0.16, Math.sin(k * 1.95 + w.ph) * 0.13, Math.sin(k * 1.3 + w.ph) * 0.2); if (i % 2 === 0 && i < 600) { const s = all[w.s]; O.position.set(s.x + Math.cos(s.yaw) * 0.26 + Math.sin(k * 1.95 + w.ph) * 0.1, s.y + 1.72 + h * 0.2, s.z - Math.sin(s.yaw) * 0.26); O.rotation.set(0, 0, 0); O.updateMatrix(); light.setMatrixAt(i >> 1, O.matrix); } } light.instanceMatrix.needsUpdate = true; }
    else { S.local(g.camera.position, eye); g.camera.getWorldDirection(dir); const a = S.yaw, dx = dir.x * Math.cos(a) - dir.z * Math.sin(a), dz = dir.x * Math.sin(a) + dir.z * Math.cos(a), out = (s) => { const X = s.x - eye.x, Z = s.z - eye.z; return (X * dx + Z * dz) < 0.35 * Math.hypot(X, Z); }; for (let i = b % 3; i < n; i += 3) { const w = who[i], s = all[w.s]; if (!out(s)) continue; if (Math.random() < 0.006) { const k = pick(); if (k >= 0 && out(all[k])) { used.delete(w.s); w.s = k; } else if (k >= 0) used.delete(k); } let q = Math.atan2(eye.x - all[w.s].x, eye.z - all[w.s].z) - all[w.s].yaw; while (q > Math.PI) q -= 6.283; while (q < -Math.PI) q += 6.283; set(i, 0, 0, Math.max(-1.3, Math.min(1.3, q))); } }
    body.instanceMatrix.needsUpdate = top.instanceMatrix.needsUpdate = true;
  });
}
