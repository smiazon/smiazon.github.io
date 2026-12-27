// MARROW SPRING: everything you see that does not move by itself. The rule that keeps it readable:
// by day the world behind is bright ink and paper, what you stand on is dark and solid, and only a landing place has a bare paper top.
// By night it is printed inside out: dark behind, bright under your feet, the same paper tops.
import { ZONES, zoneIndexAt } from './level.js';
import { MID, R as R0, stage } from './bend.js';
import { rng, clamp } from './util.js';

const TAU = Math.PI * 2, P = [0, 0, 0, 0];
const DAY = { top: P, lip: [1, 1, 0, 0], body: [1, 1, 0.78, 1], cut: [0.1, 0.2, 0, 0], wall: [0.5, 0.74, 0, 0.16], wall2: [0.62, 0.84, 0, 0.22], deep: [1, 1, 0.3, 0.55], trim: [0.24, 0.5, 0, 0.1], dark: [1, 1, 1, 1], bone: [0.16, 0.42, 0, 0.16], a: [1, 1, 0, 0.3], a2: [0.6, 0.85, 0, 0.12], b: [0, 0.1, 1, 1], b2: [0, 0.1, 0.45, 0.8], hole: [1, 1, 1, 1], glow: P, far: [0.34, 0.5, 0, 0], far2: [0.5, 0.7, 0, 0.08] };
const NIGHT = { top: P, lip: [1, 1, 0, 0], body: [1, 1, 0, 0.42], cut: [0, 0, 1, 1], wall: [0.12, 0.05, 0.72, 0.93], wall2: [0.3, 0.1, 0.62, 0.88], deep: [0, 0, 1, 1], trim: [0.55, 0.3, 0.35, 0.75], dark: [0.2, 0, 1, 1], bone: [0, 0.2, 0, 0.3], a: [1, 1, 0, 0.35], a2: [0.85, 0.7, 0.3, 0.6], b: [0, 0, 0.5, 0.8], b2: [0.1, 0.1, 0.4, 0.7], hole: [0, 0, 1, 1], glow: P, far: [0.25, 0.1, 0.72, 0.86], far2: [0.5, 0.3, 0.6, 0.8] };
export const inkOf = (h) => (ZONES[zoneIndexAt(h * 50)].night ? NIGHT : DAY);
const mixI = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ------------------------------------------------------------------ small things, used again and again
export function flower(G, x, h, d, ht, r, ink, stem, R) { // the marrow flower of the poster: six petals on a long stem
  G.swing(0.028, h, () => {
    const b = (R() - 0.5) * ht * 0.12; G.tube([[x, h, d, r * 0.13], [x + b * 0.4, h + ht * 0.5, d, r * 0.11], [x + b, h + ht, d, r * 0.1]], 4, stem, false);
    const t0 = R() * TAU; for (let i = 0; i < 6; i++) { const t = t0 + i / 6 * TAU; G.disc(x + b + Math.cos(t) * r * 0.62, h + ht + Math.sin(t) * r * 0.62, d + 0.02 + (i % 2) * 0.015, r * 0.46, r * 0.3, ink, 9, t); }
    G.disc(x + b, h + ht, d + 0.05, r * 0.2, r * 0.2, P, 8);
  });
}
export function skull(G, x, h, d, r, ink, hole, seg = 9) { // looks out at you
  G.ball(x, h, d, r, r * 0.94, r * 0.8, ink, seg, 7); G.box(x - r * 0.52, x + r * 0.52, h - r * 1.34, h - r * 0.7, d - r * 0.2, d + r * 0.66, ink);
  G.disc(x - r * 0.37, h - r * 0.08, d + r * 0.86, r * 0.25, r * 0.3, hole, 9); G.disc(x + r * 0.37, h - r * 0.08, d + r * 0.86, r * 0.25, r * 0.3, hole, 9); G.tri([x, h - r * 0.32, d + r * 0.86], [x - r * 0.13, h - r * 0.56, d + r * 0.86], [x + r * 0.13, h - r * 0.56, d + r * 0.86], hole);
  for (let i = -1; i <= 1; i++) G.box(x + i * r * 0.26 - r * 0.03, x + i * r * 0.26 + r * 0.03, h - r * 1.34, h - r * 0.9, d + r * 0.6, d + r * 0.7, hole);
}
export function longBone(G, x0, h0, x1, h1, d, r, ink) {
  G.tube([[x0, h0, d, r], [x1, h1, d, r]], 6, ink); const l = Math.hypot(x1 - x0, h1 - h0) || 1, nx = -(h1 - h0) / l * r, ny = (x1 - x0) / l * r;
  for (const [x, h] of [[x0, h0], [x1, h1]]) for (const s of [-1, 1]) G.ball(x + nx * s * 0.8, h + ny * s * 0.8, d, r * 1.25, r * 1.25, r * 1.25, ink, 6, 4);
}
function vertebra(G, x, h, d, w, t, ink, ink2) { G.ball(x, h, d, w, t * 0.62, w * 0.9, ink, 8, 4); for (const s of [-1, 1]) G.tube([[x + s * w * 0.7, h, d, t * 0.24], [x + s * w * 1.7, h - t * 0.25, d + w * 0.3, t * 0.12]], 5, ink2); G.tube([[x, h, d + w * 0.6, t * 0.24], [x, h - t * 0.3, d + w * 1.7, t * 0.1]], 5, ink2); }

// ------------------------------------------------------------------ what you stand on
function top(G, x1, x2, h, K, o = {}) { // paper top and a bright lip that sticks out a little
  const a = o.d0 ?? -2.5, b = o.d1 ?? 1.35; G.box(x1 - 0.1, x2 + 0.1, h - (o.t || 0.2), h, a, b + 0.12, K.lip, P);
}
function solid(G, p, K, R) {
  const M = p.pts.map(([x, y]) => [x / 50, -y / 50]), x1 = p.x1 / 50, x2 = p.x2 / 50, h = p.top / 50, w = x2 - x1, z = zoneIndexAt(p.top + 5), D = 1.25;
  if (p.kind === 'mush') {
    const cx = p.cx / 50, hw = p.hw / 50; G.tube([[cx, h - 3.4, -0.6, 0.16], [cx + 0.1, h - 1.4, -0.4, 0.2], [cx, h - 0.4, -0.2, 0.32]], 7, K.bone); return; // the cap is alive: view.js
  }
  if (p.kind === 'orb') { const r = p.r / 50, x = p.cx / 50, y = -p.cy / 50; G.ball(x, y, 0, r, r, r, (i) => (i < 2 ? P : i < 3 ? K.a : K.body), 14, 9); G.tube(Array.from({ length: 25 }, (_, i) => [x + Math.cos(i / 24 * TAU) * r * 1.9, y + Math.sin(i / 24 * TAU) * r * 0.5, Math.sin(i / 24 * TAU) * r * 1.5, 0.05]), 4, K.a, false); return; }
  if (p.mat === 'cloud') { const n = Math.round(w / 0.55); for (let i = 0; i <= n; i++) { const u = i / n, r = 0.42 + Math.sin(u * Math.PI) * 0.4 + R() * 0.12; G.ball(x1 + 0.2 + u * (w - 0.4), h - r * 0.72, -0.4 + (R() - 0.5) * 1.1, r * 1.15, r * 0.7, r * 1.2, [0, 0.55, 0, 0.12], 9, 6); } G.box(x1, x2, h - 0.1, h, -1.4, 0.9, P, P); return; }
  G.slab(M, -2.4, D, K.body, (nx, ny, i, bev) => (ny > 0.5 ? P : bev ? K.lip : K.body), 0.12);
  if (p.kind === 'spire') { top(G, x1, x2, h, K, { d1: D }); for (let i = 1; i < 5; i++) { const y = h - i * 1.1, k = 1 - i * 0.12; G.box(x1 + w * 0.5 - w * 0.34 * k, x1 + w * 0.5 + w * 0.34 * k, y - 0.1, y, D - 0.05, D + 0.05, K.cut); } return; }
  top(G, x1, x2, h, K, { d1: D });
  const t = p.kind === 'island' ? 1.4 : 0.9, dd = D + 0.02;
  if (p.crack) { // a cracked ledge is told by its lip in pieces and a zigzag
    for (let i = 0; i < 3; i++) { let x = x1 + w * (0.22 + i * 0.28), y = h - 0.25; for (let k = 0; k < 3; k++) { const nx = x + (k % 2 ? -0.16 : 0.2), ny = y - 0.3; G.quad([x - 0.05, y, dd], [x + 0.05, y, dd], [nx + 0.05, ny, dd], [nx - 0.05, ny, dd], P); x = nx; y = ny; } } return;
  }
  if (z === 0 || p.mat === 'bone') { const n = Math.max(1, Math.floor(w / 1.25)); for (let i = 0; i < n; i++) { const x = x1 + w * (i + 0.5) / n; if (i % 2) skull(G, x, h - 0.72, D - 0.18, 0.3, K === DAY ? [0, 0.1, 0, 0] : P, K.body, 8); else longBone(G, x - 0.3, h - 0.56, x + 0.3, h - 0.8, D, 0.06, P); } }
  else if (z === 1 || p.mat === 'temple') { const n = Math.max(2, Math.round(w / 0.62)); for (let i = 0; i < n; i++) { const x = x1 + w * (i + 0.5) / n; if (p.mat === 'temple') G.box(x - 0.05, x + 0.05, h - 0.95, h - 0.32, D - 0.05, D + 0.05, K.cut); else { G.box(x - 0.17, x + 0.17, h - 0.8, h - 0.4, D - 0.04, D + 0.04, K.cut); G.disc(x, h - 0.4, D + 0.045, 0.17, 0.17, K.cut, 10); } } }
  else if (p.mat === 'fungus') for (let i = 0; i < w * 1.6; i++) { const x = x1 + 0.3 + R() * (w - 0.6), r = 0.06 + R() * 0.12; G.disc(x, h - 0.45 - R() * t * 0.6, dd, r, r, P, 8); }
  else if (p.mat === 'root') for (let i = 0; i < 4; i++) { const x = x1 + w * (i + 0.5) / 4; G.swing(0.03, h - 0.7, () => G.tube([[x, h - 0.6, D - 0.3, 0.16], [x + 0.2 * (R() - 0.5), h - 1.5, D - 0.1, 0.1], [x + (R() - 0.5), h - 2.3 - R(), D - 0.2, 0.02]], 5, K.body), -1); }
  else if (p.mat === 'ice' || z === 6) for (let i = 0; i < w * 1.8; i++) { const x = x1 + 0.2 + R() * (w - 0.4), l = 0.5 + R() * 1.3, r = 0.09 + R() * 0.07; G.tube([[x, h - 0.4, D - 0.1 - R() * 0.5, r], [x, h - 0.4 - l, D - 0.2, 0.01]], 5, i % 3 ? [0, 0.3, 0, 0] : K.b2, false); }
  else for (let i = 0; i < w * 0.9; i++) { const x = x1 + 0.4 + R() * (w - 0.8), y = h - 0.5 - R() * t * 0.5, q = 0.18 + R() * 0.3; G.box(x - q, x + q, y - 0.04, y + 0.04, D, D + 0.03, K.cut); }
  if (p.mat === 'ice') G.box(x1 + 0.3, x1 + w * 0.6, h - 0.01, h + 0.012, 0.3, 0.42, [0.8, 0.8, 0, 0]);
}

// the two sides of the climb: a giant spine by day and by night, a trunk among the roots
function sideWall(G, p, R) {
  const s = p.side, M = p.pts.filter(([x, y]) => x > -4900 && x < 6500 && y < 900).map(([x, y]) => [x / 50, -y / 50]);
  for (let i = 0; i + 1 < M.length; i++) {
    const a = M[i], b = M[i + 1]; if (Math.max(a[1], b[1]) > 405 || Math.min(a[1], b[1]) < -1) continue; const K = inkOf((a[1] + b[1]) / 2), ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1; let nx = ey / l, ny = -ex / l; // out of the rock
    if (Math.abs(ey) > Math.abs(ex) ? nx * s > 0 : false) { nx = -nx; ny = -ny; } const T = 1.5;
    const o = (q) => [q[0] - nx * T, q[1] - ny * T], horizontal = Math.abs(ex) > Math.abs(ey) * 1.5, floor = horizontal && inCave((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 0;
    if (horizontal) { const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y = (a[1] + b[1]) / 2; G.slab(floor ? [[x0, y - 1.8], [x1, y - 1.8], [b[0] > a[0] ? b[0] : a[0], b[0] > a[0] ? b[1] : a[1]], [b[0] > a[0] ? a[0] : b[0], b[0] > a[0] ? a[1] : b[1]]] : [[x0, y], [x1, y], [x1, y + 2.4], [x0, y + 2.4]], -2.6, 1.5, K.body, floor ? (n, m) => (m > 0.3 ? P : K.body) : K.body); continue; }
    G.quad([a[0], a[1], -2.6], [a[0], a[1], 1.5], [b[0], b[1], 1.5], [b[0], b[1], -2.6], K.wall2); const c = o(a), d = o(b); G.quad([a[0], a[1], 1.5], [c[0], c[1], 1.5], [d[0], d[1], 1.5], [b[0], b[1], 1.5], K.body);
    if (l > 1.5) { const mx = (a[0] + b[0]) / 2 - nx * 0.55, my = (a[1] + b[1]) / 2, z = zoneIndexAt(my * 50); if (z === 3 || z === 2) G.tube([[a[0] - nx * 0.6, a[1] - 0.1, 1.3, 0.6 + 0.12 * Math.sin(i)], [mx, my, 1.45, 0.72], [b[0] - nx * 0.6, b[1] + 0.1, 1.3, 0.6 + 0.12 * Math.sin(i + 1)]], 8, K.body, false); else vertebra(G, mx, my, 1.5, 0.72, l * 0.72, K === DAY ? [1, 1, 0.35, 0.8] : [0.85, 1, 0, 0.5], K === DAY ? [1, 1, 0.7, 1] : [0.7, 0.9, 0.2, 0.6]); }
  }
}
let CAVES = []; const inCave = (x, h) => { for (const c of CAVES) if (x > c.x0 - 1 && x < c.x1 + 1 && h > c.h0 - 1 && h < c.h1 + 1) return h < (c.h0 + c.h1) / 2 ? -1 : 1; return 0; };

// ------------------------------------------------------------------ the tower behind
const W0 = -2.5;
function arch(G, x, h, w, t, K, R, what) { // an opening with a round top, and something inside
  const r = w / 2, y = h + t - r, N = 8, D = W0, B = W0 - 1.5; const ring = [[x - r, h]]; for (let i = 0; i <= N; i++) { const a = Math.PI - i / N * Math.PI; ring.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } ring.push([x + r, h]);
  for (let i = 0; i + 1 < ring.length; i++) { const a = ring[i], b = ring[i + 1], q = (p, k) => [x + (p[0] - x) * k, h + (p[1] - h) * (1 + (k - 1) * 0.75)]; const c = q(a, 1.22), d = q(b, 1.22); G.quad([a[0], a[1], D + 0.2], [b[0], b[1], D + 0.2], [d[0], d[1], D + 0.2], [c[0], c[1], D + 0.2], K.trim); G.quad([a[0], a[1], B], [b[0], b[1], B], [b[0], b[1], D + 0.2], [a[0], a[1], D + 0.2], K.deep); }
  const c = [x, h + t * 0.5]; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; G.tri([c[0], c[1], B], [b[0], b[1], B], [a[0], a[1], B], K.deep); } G.box(x - r * 1.3, x + r * 1.3, h - 0.18, h, D - 0.4, D + 0.42, K.trim);
  if (what === 'skull') skull(G, x, h + r * 0.95, D - 0.6, r * 0.62, K.bone, K.hole);
  else if (what === 'lamp') { G.tube([[x, h + t, D - 0.6, 0.03], [x, h + t * 0.62, D - 0.6, 0.03]], 4, K.dark); G.ball(x, h + t * 0.5, D - 0.6, r * 0.36, r * 0.46, r * 0.36, P, 8, 6); }
  else if (what === 'sun') G.disc(x, h + t * 0.48, B + 0.05, r * 0.6, r * 0.6, P, 16);
  else if (what === 'bones') for (let i = 0; i < 3; i++) longBone(G, x - r * 0.6 + i * r * 0.6, h + 0.2, x - r * 0.45 + i * r * 0.5 + (R() - 0.5) * 0.3, h + t * 0.72, D - 0.7, 0.09, K.bone);
}
function hole(G, x0, x1, h, t, wOpen, tOpen, ink) { // the wall round an opening
  const x = (x0 + x1) / 2, r = wOpen / 2, y = h + 0.5 + tOpen - r, N = 8; G.box(x0, x1, h, h + 0.5, W0 - 0.1, W0, ink); G.box(x0, x - r, h + 0.5, h + t, W0 - 0.1, W0, ink); G.box(x + r, x1, h + 0.5, h + t, W0 - 0.1, W0, ink);
  for (let i = 0; i < N; i++) { const a = Math.PI - i / N * Math.PI, b = Math.PI - (i + 1) / N * Math.PI; G.quad([x + Math.cos(a) * r, y + Math.sin(a) * r, W0], [x + Math.cos(b) * r, y + Math.sin(b) * r, W0], [x + Math.cos(b) * r, h + t, W0], [x + Math.cos(a) * r, h + t, W0], ink); }
}
function tower(G, R) {
  const rowH = 3.2;
  for (let row = 0; row * rowH < 296; row++) {
    const h = row * rowH, z = zoneIndexAt((h + 1.5) * 50), K = inkOf(h + 1.5); if (z === 4) continue;
    const cave = CAVES.find((c) => h > c.h0 - 3 && h < c.h1); const lo = cave && cave.side < 0 ? -40 : -26, hi = cave && cave.side > 0 ? 47 : 26, cw = z === 5 ? 2.6 : 3.2, n0 = Math.ceil(Math.max(-43, lo) / cw), n1 = Math.floor(Math.min(43, hi) / cw);
    for (let c = n0; c < n1; c++) {
      const x0 = MID + c * cw, x1 = x0 + cw, xm = (x0 + x1) / 2, v = R(), kind = (row * 7 + c * 3 + ((v * 3) | 0)) % 6, ink = mixI(K.wall, K.wall2, v);
      if (z === 0) {
        if (row % 3 === 1) { hole(G, x0, x1, h, rowH, 1.7, 2.1, ink); arch(G, xm, h + 0.5, 1.7, 2.1, K, R, kind < 3 ? 'skull' : kind === 3 ? 'lamp' : 'bones'); }
        else if (row % 3 === 2) { G.box(x0, x1, h, h + rowH, W0 - 0.5, W0 - 0.35, K.wall2); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (R() < 0.86) skull(G, x0 + (i + 0.5) * cw / 3, h + 0.95 + j * 1.45, W0 - 0.15, 0.46, K.bone, K.a, 7); }
        else { G.box(x0, x1, h, h + rowH, W0 - 0.4, W0 - 0.2, ink); for (let j = 0; j < 4; j++) longBone(G, x0 + 0.25 + (j % 2) * 0.35, h + 0.5 + j * 0.72, x1 - 0.3 + (j % 2) * 0.1, h + 0.5 + j * 0.72, W0, 0.17, j % 2 ? K.bone : [0.36, 0.62, 0, 0.12]); }
        if (row % 3 !== 0) G.box(x0, x1, h - 0.16, h + 0.16, W0, W0 + 0.32, K.trim);
      } else if (z === 1) { // arcades, some fallen in
        if (v < 0.16) { G.box(x0, x1, h, h + 0.9 + R(), W0 - 0.5, W0, ink); G.box(x0, x1, h, h + rowH, W0 - 3.2, W0 - 3, K.deep); }
        else { hole(G, x0, x1, h, rowH, 2, 2.3, ink); arch(G, xm, h + 0.5, 2, 2.3, K, R, kind < 2 ? 'sun' : kind === 2 ? 'lamp' : ''); G.tube([[x0, h + 0.2, W0 + 0.25, 0.24], [x0, h + 2.7, W0 + 0.25, 0.19]], 7, K.trim, false); G.box(x0 - 0.34, x0 + 0.34, h + 2.6, h + 2.9, W0, W0 + 0.6, K.trim); }
        G.box(x0, x1, h - 0.14, h + 0.14, W0, W0 + 0.5, K.trim); if (kind === 4) for (let j = 0; j < 3; j++) G.box(x0 + 0.4 + j * 0.8, x0 + 0.9 + j * 0.8, h + 2.95, h + 3.1, W0, W0 + 0.12, K.a);
      } else if (z === 2 || z === 3) { // living walls
        G.box(x0, x1, h, h + rowH, W0 - 1.1, W0 - 0.9 + v * 0.3, ink);
        if (z === 2) { if (v < 0.4) G.ball(xm + (R() - 0.5), h + R() * rowH, W0 - 0.9, 0.7 + R() * 1.1, 0.35 + R() * 0.5, 0.9, (i) => (i < 2 ? [0.62, 1, 0.1, 0.8] : [0.3, 1, 0, 1]), 10, 6, 0, 0.62); for (let j = 0; j < 2; j++) { const r = 0.06 + R() * 0.16; G.disc(x0 + R() * cw, h + R() * rowH, W0 - 0.55, r, r, R() < 0.5 ? P : [1, 1, 0, 0], 8); } }
      } else if (z === 5) { // tall windows between ribs of stone
        if (row % 2) { hole(G, x0, x1, h, rowH, 0.9, 2.4, ink); arch(G, xm, h + 0.5, 0.9, 2.4, K, R, kind < 2 ? 'sun' : ''); } else { G.box(x0, x1, h, h + rowH, W0 - 0.2, W0, ink); G.slab([[xm - 0.5, h + 0.5], [xm + 0.5, h + 0.5], [xm, h + 2.6]], W0, W0 + 0.12, K.trim); }
        G.box(x0 - 0.2, x0 + 0.2, h, h + rowH, W0, W0 + 0.7, K.trim); if (row % 4 === 0) G.slab([[x0 - 0.2, h], [x0 + 0.2, h], [x0, h + 2.2]], W0 + 0.7, W0 + 1, K.a);
      } else if (z === 6) { // crystals standing side by side
        for (let j = 0; j < 2; j++) { const x = x0 + (j + 0.5) * cw / 2, t = 1.4 + R() * 1.8, r = 0.7 + R() * 0.35, l = (R() - 0.5) * 0.5; G.tube([[x, h - 0.4, W0 - 0.6, r], [x + l, h + t, W0 - 0.35, r * 0.9], [x + l * 1.3, h + t + 1.1, W0 - 0.5, 0.04]], 5, j ? [0.2, 0.62, 0, 0.1] : [0.4, 0.8, 0, 0.22], false); } G.box(x0, x1, h, h + rowH, W0 - 1.4, W0 - 1.2, K.wall2);
      } else { // the temple: flutes, and lamps in the dark
        const o = row % 4 === 1; if (o) { hole(G, x0, x1, h, rowH, 1.5, 2.3, ink); arch(G, xm, h + 0.5, 1.5, 2.3, K, R, kind < 3 ? 'lamp' : kind === 3 ? 'skull' : ''); } else { G.box(x0, x1, h, h + rowH, W0 - 0.5, W0 - 0.3, ink); for (let j = 0; j < 3; j++) G.tube([[x0 + (j + 0.5) * cw / 3, h, W0 - 0.3, 0.36], [x0 + (j + 0.5) * cw / 3, h + rowH, W0 - 0.3, 0.36]], 6, [0.3, 0.06, 0.5, 0.92], false); }
        if (row % 4 === 1 || row % 4 === 2) G.box(x0, x1, h - 0.2, h + 0.2, W0, W0 + 0.6, K.trim);
      }
    }
  }
  // roots that go all the way round, for the Rootwell and a little above and below
  for (let i = 0; i < 26; i++) { const pts = [], x0 = MID - 24 + i * 1.95 + R(), f = 0.05 + R() * 0.05, q = R() * TAU, r = 0.35 + R() * 0.55, a = 104 + R() * 6, b = 141 + R() * 5; for (let h = a; h < b; h += 1.7) { const u = clamp(Math.min(h - a, b - h) / 7, 0.12, 1); pts.push([x0 + Math.sin(h * f * 3 + q) * 2.3, h, W0 - 0.6 + Math.sin(h * 0.31 + q) * 0.5, r * u]); } for (let k = 0; k + 4 < pts.length; k += 4) G.tube(pts.slice(k, k + 5), 7, i % 3 ? [0.5, 0.86, 0, 0.24] : [0.26, 0.56, 0, 0.12], false); }
}

// ------------------------------------------------------------------ things on the ledges
const DEC = {
  flowers(G, d, K, R) { const x = d.x / 50, h = d.h / 50; for (let i = 0; i < d.n; i++) { const f = i % 2; flower(G, x + (R() - 0.5) * d.n * 0.8, h, f ? -1.9 + R() * 0.7 : -1.2 - R(), 1.3 + R() * 2, 0.42 + R() * 0.24, f ? K.b : [1, 1, 0, 0], f ? K.b : [1, 1, 0, 0], R); } },
  column(G, d, K, R) { const x = d.x / 50, h = d.h / 50, t = d.ht / 50; G.box(x - 0.42, x + 0.42, h, h + 0.2, -2, -1.1, K.trim); for (let y = 0; y < t; y += 0.7) G.tube([[x, h + 0.2 + y, -1.55, 0.3], [x + (R() - 0.5) * 0.05, h + 0.86 + y, -1.55, 0.29]], 8, K.bone); if (!d.broken || d.temple) G.box(x - 0.46, x + 0.46, h + t + 0.1, h + t + 0.36, -2.05, -1.05, K.trim); },
  statue(G, d, K, R) { const x = d.x / 50, h = d.h / 50, s = d.ht / 380; G.box(x - 1.1 * s, x + 1.1 * s, h, h + 0.8 * s, -2.4, -1, K.trim); G.tube([[x, h + 0.8 * s, -1.7, 0.9 * s], [x, h + 3.2 * s, -1.7, 0.62 * s], [x, h + 4.3 * s, -1.7, 0.74 * s], [x, h + 4.9 * s, -1.7, 0.2 * s]], 9, K.wall2); skull(G, x, h + 5.7 * s, -1.6, 0.8 * s, K.bone, K.hole); G.tube([[x - 0.7 * s, h + 4.2 * s, -1.6, 0.16 * s], [x - 0.5 * s, h + 3 * s, -0.9, 0.14 * s], [x, h + 3.1 * s, -0.7, 0.13 * s], [x + 0.5 * s, h + 3 * s, -0.9, 0.14 * s], [x + 0.7 * s, h + 4.2 * s, -1.6, 0.16 * s]], 6, K.bone); flower(G, x, h + 3.1 * s, -0.6, 1 * s, 0.36 * s, [1, 1, 0, 0], K.b, R); },
  arch(G, d, K) { const x = d.x / 50, h = d.h / 50, w = d.w / 100, t = d.ht / 50, pts = []; for (let i = 0; i <= 14; i++) { const a = Math.PI - i / 14 * Math.PI; pts.push([x + Math.cos(a) * w, h + t - w + Math.sin(a) * w * 1.25, -1.9, 0.26]); } G.tube([[x - w, h, -1.9, 0.3], ...pts, [x + w, h, -1.9, 0.3]], 7, K.bone, false); for (let i = 1; i < 14; i += 2) vertebra(G, pts[i][0], pts[i][1], -1.9, 0.36, 0.4, K.bone, K.a2); },
  skulls(G, d, K, R) { const x = d.x / 50, h = d.h / 50; for (const [a, b, r] of [[-0.55, 0.36, 0.34], [0.2, 0.32, 0.3], [0.8, 0.28, 0.26], [-0.12, 0.86, 0.28]]) skull(G, x + a, h + b, -1.5 + R() * 0.3, r, K.bone, K.hole, 8); },
  chains(G, d, K, R) { for (let k = 0; k < 2; k++) { const x = d.x / 50 + (k ? 1.6 : -1.2), h = d.h / 50 - 1; G.swing(0.012, h, () => { for (let i = 0; i < 9 + k * 5; i++) { const y = h - i * 0.42; if (i % 2) G.box(x - 0.04, x + 0.04, y - 0.28, y + 0.14, -0.7, -0.5, K.b); else { G.tube([[x - 0.12, y - 0.2, -0.6, 0.04], [x - 0.12, y + 0.14, -0.6, 0.04], [x + 0.12, y + 0.14, -0.6, 0.04], [x + 0.12, y - 0.2, -0.6, 0.04], [x - 0.12, y - 0.2, -0.6, 0.04]], 4, K.b, false); } } const y = h - (9 + k * 5) * 0.42; G.ball(x, y - 0.3, -0.6, 0.3, 0.4, 0.3, P, 8, 6); G.box(x - 0.32, x + 0.32, y + 0.02, y + 0.14, -0.9, -0.3, K.a); }, -1); } },
  banner(G, d, K) { const x = d.x / 50, h = d.h / 50; G.box(x - 0.06, x + 0.06, h, h + 4.4, -1.8, -1.7, K.b); G.swing(0.03, h + 4.2, () => { for (let i = 0; i < 6; i++) G.quad([x + 0.05, h + 4.2 - i * 0.45, -1.7], [x + 1.5, h + 4.1 - i * 0.45, -1.7], [x + 1.5 - (i === 5 ? 0.6 : 0), h + 3.65 - i * 0.45, -1.7], [x + 0.05, h + 3.75 - i * 0.45, -1.7], i % 2 ? P : [1, 1, 0, 0]); }, -1); },
  shrooms(G, d, K, R) { const x = d.x / 50, h = d.h / 50; for (let i = 0; i < 5; i++) { const a = x + (i - 2) * 0.55 + R() * 0.2, t = 0.5 + R() * 1.5, r = 0.24 + R() * 0.4; G.tube([[a, h, -1.5, 0.1], [a, h + t, -1.5, 0.07]], 6, K.bone, false); G.ball(a, h + t - 0.05, -1.5, r, r * 0.75, r, (j) => (j < 1 ? P : K.a), 10, 6, 0, 0.55); } },
  vines(G, d, K, R) { for (let i = 0; i < 5; i++) { const x = d.x / 50 - 1.4 + i * 0.7, h = d.h / 50 - 1, l = 1.6 + R() * 3; G.swing(0.02, h, () => { G.tube([[x, h, -0.4, 0.05], [x + 0.1, h - l * 0.5, -0.4, 0.04], [x, h - l, -0.4, 0.02]], 4, K.b, false); for (let k = 1; k < 5; k++) G.disc(x + (k % 2 ? 0.12 : -0.08), h - l * k / 5, -0.35, 0.13, 0.09, k % 2 ? P : [1, 1, 0, 0], 7, k); }, -1); } },
  roots(G, d, K, R) { const x = d.x / 50, h = d.h / 50; for (let i = 0; i < 3; i++) G.tube([[x - 0.6 + i * 0.6, h - 0.2, -1.8, 0.2], [x - 0.9 + i * 0.8, h + 0.9 + R(), -1.6, 0.16], [x - 0.3 + i * 0.3 + R(), h + 2 + R(), -1.9, 0.03]], 6, i % 2 ? K.a : K.b); },
  bulbs(G, d, K, R) { const x = d.x / 50, h = d.h / 50; for (let i = 0; i < 4; i++) { const a = x + (i - 1.5) * 0.6, t = 0.7 + R() * 1.4; G.swing(0.03, h, () => { G.tube([[a, h, -1.5, 0.05], [a + 0.1, h + t, -1.5, 0.04]], 4, K.b, false); G.ball(a + 0.1, h + t + 0.18, -1.5, 0.22, 0.28, 0.22, i % 2 ? P : [1, 1, 0, 0], 8, 6); }); } },
  tree(G, d, K, R) { const x = d.x / 50, h = d.h / 50; G.tube([[x, h - 0.1, -1.5, 0.24], [x + 0.25, h + 1.5, -1.5, 0.16], [x + 0.1, h + 3, -1.5, 0.1]], 6, K.b); G.swing(0.012, h, () => { for (let i = 0; i < 9; i++) { const t = i * 2.4, r = 0.35 + i * 0.12; G.ball(x + 0.1 + Math.cos(t) * r, h + 3.3 + Math.sin(t) * r * 0.7, -1.5 + Math.sin(t * 2) * 0.5, 0.55, 0.5, 0.5, i % 3 ? [1, 1, 0, 0.3] : [0.35, 0.8, 0, 0.1], 7, 5); } }); },
  falls(G, d, K) { const x = d.x / 50, h = d.h / 50; for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const a = x - 0.7 + i * 0.4, y = h - 1.6 - j * 1.3; G.quad([a, y, 0.6 - i * 0.1], [a + 0.22, y, 0.6 - i * 0.1], [a + 0.2, y - 1.0 - (i % 2) * 0.2, 0.6 - i * 0.1], [a + 0.02, y - 1.0, 0.6 - i * 0.1], j % 2 === i % 2 ? P : [0.5, 0.5, 0, 0]); } },
  flags(G, d, K) { const x = d.x / 50, h = d.h / 50; G.box(x - 0.05, x + 0.05, h, h + 4.6, -1.6, -1.5, K.b); G.kind = 3; for (let f = 0; f < 3; f++) for (let i = 0; i < 6; i++) { const y = h + 4.4 - f * 1.05, a = i / 6, b = (i + 1) / 6, w = 2.1 - f * 0.4, q = (u) => 0.4 * (1 - u); G.sway = 0; const S = (u, v) => [x + u * w, y - 0.4 + v * q(u), -1.55]; const ink = f % 2 ? P : [1, 1, 0, 0]; G.quad(S(a, -1), S(b, -1), S(b, 1), S(a, 1), ink); } G.kind = 0; },
  icicles(G, d, K, R) { const x = d.x / 50, h = d.h / 50; for (let i = 0; i < 4; i++) { const a = x - 0.9 + i * 0.6 + R() * 0.2, t = 0.6 + R() * 1.7; G.tube([[a, h - 0.1, -1.7, 0.26], [a + (R() - 0.5) * 0.4, h + t, -1.7, 0.02]], 5, i % 2 ? [0, 0.4, 0, 0.12] : K.b2, false); } },
  lantern(G, d, K) { const x = d.x / 50, h = d.h / 50; G.box(x - 0.4, x + 0.4, h, h + 0.25, -1.9, -1.1, K.a); G.box(x - 0.1, x + 0.1, h + 0.25, h + 1.5, -1.6, -1.4, K.a); G.box(x - 0.34, x + 0.34, h + 1.5, h + 2.3, -1.84, -1.16, P, P); for (const s of [-1, 0, 1]) G.box(x + s * 0.32 - 0.03, x + s * 0.32 + 0.03, h + 1.5, h + 2.3, -1.16, -1.1, K.b); G.slab([[x - 0.6, h + 2.3], [x + 0.6, h + 2.3], [x, h + 2.85]], -2, -1, K.a); },
  plinth(G, d, K) { const x = d.x / 50, h = d.h / 50; G.box(x - 0.6, x + 0.6, h, h + 0.22, -1, 0.3, K.a, P); G.box(x - 0.42, x + 0.42, h + 0.22, h + 0.62, -0.8, 0.1, K.body, P); },
  bellpost(G, d, K) { const x = d.x / 50, h = d.h / 50, t = 4.35; for (const s of [-1, 1]) longBone(G, x + s * 1.15, h + 0.1, x + s * 0.95, h + t, -1.2, 0.13, K.bone); longBone(G, x - 1.35, h + t, x + 1.35, h + t, -1.2, 0.15, K.bone); },
  vent(G, d, K, R) { const x = d.x / 50, h = d.h / 50 + 0.2, w = d.w / 50; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; G.ball(x + Math.cos(a) * w * 0.46, h, Math.sin(a) * w * 0.4 - 0.4, 0.5, 0.34 + R() * 0.2, 0.5, K.a, 7, 5); } },
  moongate(G, d, K) { const x = d.x / 50, h = d.h / 50, N = 28, r = 3.1; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 0.8) / N * TAU, q = (t, k) => [x + Math.cos(t) * r * k, h + 3.3 + Math.sin(t) * r * k]; if (Math.sin(a) < -0.93) continue; G.slab([q(a, 0.94), q(b, 0.94), q(b, 1.18), q(a, 1.18)], -2.1, -1.2, i % 2 ? P : [1, 1, 0, 0.2]); } G.disc(x, h + 3.3, -2.2, r * 0.93, r * 0.93, [0.5, 0.5, 0, 0], 40); G.disc(x + 0.5, h + 3.7, -2.15, r * 0.7, r * 0.7, P, 36); for (const s of [-1, 1]) { G.box(x + s * 2.6 - 0.5, x + s * 2.6 + 0.5, h, h + 1.1, -2.2, -1.1, K.a); } },
  heart() {},
};

// ------------------------------------------------------------------ far away: rings round the tower
function distance(F, R) { // F: real places in the world, on neither the tube nor the sheet
  const ring = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r - 14], big = F;
  const hills = (r, base, amp, f, ink, dep) => { const N = 140; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, y = (t) => base + Math.sin(t * f) * amp + Math.sin(t * f * 2.7 + 1) * amp * 0.45 + Math.sin(t * f * 7 + 2) * amp * 0.1; big.quad(ring(r, a, dep), ring(r, b, dep), ring(r, b, y(b)), ring(r, a, y(a)), ink); } };
  const D = DAY; hills(150, 15, 6, 3, [0.62, 0.62, 0, 0], -30); hills(112, 9, 5, 4, [1, 1, 0, 0], -30); hills(82, 4.5, 3.4, 5, [1, 1, 1, 1], -30);
  const bill = (r, a, y, fn) => { const o = ring(r, a, y), c = Math.cos(a), s = Math.sin(a); F.M = (p) => [o[0] + p[0] * c + p[2] * s, o[1] + p[1], o[2] - p[0] * s + p[2] * c]; fn(); F.M = null; };
  for (let i = 0; i < 130; i++) { const a = R() * TAU, f = R() < 0.5, r = f ? 78 + R() * 6 : 104 + R() * 6, o = ring(r, a, 0); if (f && o[2] < 30 && Math.abs(Math.atan2(o[0] + 26.6, 39.2 - o[2]) + 0.05) < 0.085) continue; bill(r, a, f ? 1 : 5, () => { const ink = f ? [0, 0, 1, 1] : [1, 1, 0, 0]; flower(F, 0, 0, 0, (f ? 8 : 12) + R() * 9, 1.6 + R() * 1.4, ink, ink, R); }); }
  // hanging houses, upside down, on long threads
  for (let i = 0; i < 34; i++) bill(70 + R() * 42, R() * TAU, 34 + R() * 42, () => { const w = 1.6 + R() * 2.4, t = 2 + R() * 3.4, ink = i % 3 ? [0.55, 0.8, 0, 0.12] : [1, 1, 0.5, 0.9]; F.box(-w, w, 0, t, -w, w, ink); F.slab([[-w * 1.2, 0], [w * 1.2, 0], [0, -w * 1.1]], -w, w, i % 3 ? [1, 1, 0, 0.3] : [1, 1, 1, 1]); for (let k = 0; k < 3; k++) F.box(-w * 0.7 + k * w * 0.55, -w * 0.4 + k * w * 0.55, t * 0.35, t * 0.7, w, w + 0.05, P); F.tube([[0, t, 0, 0.07], [0, t + 46, 0, 0.05]], 4, [1, 1, 0.6, 0.9], false); });
  // far isles with a tree or a house, and long flat clouds
  for (let i = 0; i < 40; i++) bill(70 + R() * 50, R() * TAU, 140 + R() * 78, () => { const w = 2 + R() * 5, dk = i % 4 === 0, ink = dk ? [1, 1, 0.4, 0.9] : [0.5, 0.8, 0, 0.1]; const pts = [[-w, 0], [w, 0]]; for (let k = 1; k < 7; k++) pts.push([w - k / 7 * w * 2, -Math.sin(k / 7 * Math.PI) * w * (0.7 + R() * 0.4)]); F.slab(pts, -w * 0.5, w * 0.5, ink); F.box(-w, w, 0, 0.25, -w * 0.5, w * 0.55, P); if (i % 2) DEC.tree({ __proto__: F, swing: (a, b, f) => f(), tube: (p, ...q) => F.tube(p, ...q), ball: (...q) => F.ball(...q) }, { x: 0, h: 12 }, dk ? DAY : { ...DAY, b: [1, 1, 0, 0.3] }, R); });
  const cloud = (h0, h1, n, inks) => { for (let i = 0; i < n; i++) bill(74 + R() * 60, R() * TAU, h0 + R() * (h1 - h0), () => { const w = 5 + R() * 11, y = 0; F.box(-w, w, y, y + 0.7 + R(), -0.5, 0.5, inks[i % inks.length]); F.box(-w * 0.6, w * 0.7, y + 0.9, y + 1.7 + R(), -0.5, 0.5, inks[(i + 1) % inks.length]); F.box(-w * 0.3, w * 0.35, y - 0.8, y - 0.1, -0.5, 0.5, inks[i % inks.length]); }); };
  cloud(20, 70, 26, [P, [0.2, 0.2, 0, 0]]); cloud(142, 255, 74, [P, [0.12, 0.12, 0, 0], P]); cloud(256, 292, 26, [[0.5, 0.5, 0.45, 0.45], [0.15, 0.15, 0.75, 0.75]]);
  // spires in the wind, ice teeth
  for (let i = 0; i < 26; i++) bill(70 + R() * 50, R() * TAU, 150 + R() * 20, () => { const t = 30 + R() * 36, r = 1.4 + R() * 1.8, ink = i % 3 ? [0.4, 0.75, 0, 0.1] : [1, 1, 0.35, 0.8]; F.tube([[0, 0, 0, r * 0.5], [0, t * 0.7, 0, r], [0, t * 0.82, 0, r * 1.15], [0, t + 6, 0, 0.05]], 7, ink, false); for (let k = 0; k < 3; k++) F.box(-0.25, 0.25, t * 0.6 - k * 4, t * 0.6 - k * 4 + 1.6, r * 0.8, r + 0.4, P); });
  // the far side: ribs the size of hills
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2, y = 318 + (i % 3) * 12; for (let j = 0; j < 3; j++) bill(72 + j * 3, a, y + j * 9, () => { const N = 12, pts = []; for (let k = 0; k <= N; k++) { const t = -0.4 + k / N * 2.6; pts.push([Math.cos(t) * 9, Math.sin(t) * 6, 0, 0.9 * (1 - k / N) + 0.2]); } F.tube(pts, 6, i % 2 ? [0.9, 0.7, 0.2, 0.6] : [0.1, 0.4, 0.1, 0.5], false); }); }
}

// ------------------------------------------------------------------ things that pass in front of you. They fade in dots when you are behind them.
function near(G, R) {
  G.kind = 2; const K = DAY.dark;
  for (let h = 2; h < 296; h += 7 + R() * 5) {
    const z = zoneIndexAt(h * 50), s = R() < 0.5 ? -1 : 1, x = MID + s * (8 + R() * 11), d = 7 + R() * 4; if ((z === 4 && R() < 0.5) || h > 282) continue; const N = inkOf(h) === NIGHT ? [0, 0, 1, 1] : K;
    if (z === 0) { if (h < 12) continue; else if (h < 34) flower(G, x, h - 13, d, 15 + R() * 5, 1.2 + R() * 0.7, N, N, R); else G.swing(0.01, h + 14, () => { for (let i = 0; i < 16; i++) vertebra(G, x, h + 13 - i * 0.95, d, 0.24, 0.8, N, N); }, -1); }
    else if (z === 1 || z === 7) G.swing(0.01, h + 14, () => { for (let i = 0; i < 26; i++) { const y = h + 13 - i * 0.55; i % 2 ? G.box(x - 0.05, x + 0.05, y - 0.35, y + 0.2, d, d + 0.1, N) : G.tube([[x - 0.17, y - 0.25, d, 0.06], [x - 0.17, y + 0.2, d, 0.06], [x + 0.17, y + 0.2, d, 0.06], [x + 0.17, y - 0.25, d, 0.06], [x - 0.17, y - 0.25, d, 0.06]], 4, N, false); } G.ball(x, h - 1.8, d, 0.6, 0.8, 0.6, N, 8, 6); }, -1);
    else if (z === 2) { G.tube([[x, h - 9, d, 0.3], [x + s * 0.4, h, d, 0.22]], 7, N, false); G.ball(x + s * 0.4, h, d, 1.7, 1.1, 1.7, N, 12, 6, 0, 0.55); }
    else if (z === 3) G.tube([[x + s * 5, h - 7, d, 0.7], [x, h - 2, d, 0.5], [x + s * 1.4, h + 4, d, 0.4], [x + s * 6, h + 8, d, 0.6]], 7, N, false);
    else if (z === 5) { G.box(x, x + 0.14, h - 9, h + 5, d, d + 0.14, N); G.kind = 2; for (let i = 0; i < 3; i++) G.slab([[x, h + 4.4 - i * 1.6], [x, h + 3.2 - i * 1.6], [x + 2.6, h + 3.8 - i * 1.6]], d, d + 0.05, N); }
    else if (z === 6) for (let i = 0; i < 4; i++) G.tube([[x + i * 0.9, h + 8, d, 0.45], [x + i * 0.9, h + 1 - R() * 3, d, 0.02]], 5, N, false);
    else G.ball(x, h, d, 3.2, 0.7, 1.2, [0, 0, 0, 0.2], 10, 6);
  }
  G.kind = 0;
}

export function buildScenery(W, G, F, L, B, E) { // E the ground, G the tube, L the sheet with shadows, B the sheet without, F far away
  const R = rng(4711); CAVES = W.regions.map((r) => ({ x0: r.x0 / 50, x1: r.x1 / 50, h0: r.h0 / 50, h1: r.h1 / 50, side: r.side }));
  G.wob = 0.07; tower(G, R); G.wob = 0.06; B.wob = 0.06;
  for (const p of W.polys) { if (p.kind === 'wall') sideWall(B, p, R); else if (p.kind === 'ground' || p.crack) continue; else { L.wob = 0.05; solid(L, p, inkOf(p.top / 50 + 0.1), R); } }
  E.wob = 0.05; // the ground: a mound with a cut front, as on the poster
  // round like the tube, and wide enough to be under your feet wherever the sheet touches it
  for (let i = -36; i < 60; i += 2) { const K = DAY, f = 7; E.quad([i, 0, f], [i + 2, 0, f], [i + 2, 0, -R0], [i, 0, -R0], [0, 0.42, 0, 0.16]); E.quad([i, 0, f], [i + 2, 0, f], [i + 2, -0.25, f + 0.1], [i, -0.25, f + 0.1], [1, 1, 0, 0]); E.quad([i, -0.25, f + 0.1], [i + 2, -0.25, f + 0.1], [i + 2, -16, f + 4], [i, -16, f + 4], K.dark); }
  for (const d of W.decor) DEC[d.type] && DEC[d.type](d.type === 'chains' || d.type === 'vines' ? B : L, d, inkOf(d.h / 50 + 0.1), R);
  { const m = 26, K = [1, 1, 1, 1], pts = []; for (let i = 0; i <= 40; i++) pts.push([MID - 26 + i * 1.3, 0.05 + 0.55 * Math.sin(i * 0.31 + 0.6) * Math.min(1, Math.abs(i - 17) / 9)]); // the hill of the title
    for (let i = 0; i < 40; i++) { const a = pts[i], b = pts[i + 1]; G.quad([a[0], a[1], m + 1.6], [b[0], b[1], m + 1.6], [b[0], b[1] - 0.3, m - 9], [a[0], a[1] - 0.3, m - 9], K); G.quad([a[0], -14, m + 2.4], [b[0], -14, m + 2.4], [b[0], b[1], m + 1.6], [a[0], a[1], m + 1.6], K); }
    stage.d = m; for (let i = 0; i < 13; i++) { const x = i < 11 ? -3.4 + i * 0.62 + R() * 0.4 : 8.4 + (i - 11) * 0.7, d = -0.8 - R() * 4.5, f = i % 3; flower(G, x, -0.4, d, 0.9 + R() * 2, 0.34 + R() * 0.2, f ? DAY.b : [1, 1, 0, 0], f ? DAY.b : [1, 1, 0, 0], R); } stage.d = 0; }
  near(B, R); F.big = true; F.wob = 0; distance(F, R);
}
export { solid as cutSolid, DAY, NIGHT, P as PAPER };
