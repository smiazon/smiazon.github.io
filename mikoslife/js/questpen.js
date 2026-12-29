// ============================================================================
//  The quests' pen (2026-12-28, the owner: "little animations when the quests are done that look hand drawn and 2d"). A small ink pen on a
//  2D canvas: a line through a few points, thick in the middle and thin at its ends, drawn again a little differently on each frame so it
//  boils like a flip book. Everything the story quests draw goes through it: the drawing at a quest's end and the sketchbook
//  (questart.js, questbook.js), the thoughts over Miko's head, the marks on the ground of the games.
//  Pen(g, f, halo): g a 2d context, f the frame (whole, about 8 a second), halo true for the first pass (a cream edge under the whole
//  drawing, like a cut-out, so that it reads over any street and any look).
//   l(pts, w, o)        an open line       pts: [x, y, x, y ...], a point given twice in a row is a corner
//   s(pts, fill, w, o)  a closed shape, its colour a touch out of its line      f(pts, fill)  the colour alone
//   o(x, y, rx, ry, fill, w)  a round       d(x, y, r)  a dot of ink
//   at(x, y, s, rot, fn)      a drawing inside the drawing
//   o: { c: line colour, to: 0..1 how much of it is drawn yet, j: how much it wobbles, a: alpha }
// ============================================================================
export const INK = '#2a241c', PAPER = '#efebe2', CREAM = '#f7f3e9', WOOL = '#4f74a8', STRIPE = '#efe6d0', FAWN = '#d79a68', FAWN2 = '#c08050', PINK = '#e2a49c';
const TAU = Math.PI * 2;
/* smooth noise in one dimension, its own for each line and frame */
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, k) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i + k * 57.31) * (1 - u) + hash(i + 1 + k * 57.31) * u) * 2 - 1; };
/* the points of a curve through the given ones (Catmull and Rom), about every st units; a doubled point is a corner */
function curve(P, close, st) { const runs = []; let run = []; for (let i = 0; i < P.length; i += 2) { const x = P[i], y = P[i + 1]; run.push([x, y]); if (i + 3 < P.length && P[i + 2] === x && P[i + 3] === y) { runs.push(run); run = [[x, y]]; i += 2; } } runs.push(run);
  const whole = runs.length === 1 && close, out = []; if (close && !whole) { const last = runs[runs.length - 1], f0 = runs[0][0]; last.push([f0[0], f0[1]]); }
  for (const R of runs) { const n = R.length; if (n < 2) { if (!out.length) out.push(R[0]); continue; } const at = i => whole ? R[(i + n) % n] : R[Math.max(0, Math.min(n - 1, i))], m = whole ? n : n - 1;
    for (let i = 0; i < m; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), L = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.max(1, Math.ceil(L / st));
      for (let j = i || out.length ? 1 : 0; j <= k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3), 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3)]); } } }
  return out; }
export class Pen {
  constructor(g, f = 0, halo = false) { this.g = g; this.fr = f | 0; this.halo = halo; this.k = 1; this.n = 0; this.ink = INK; this.jit = 1; }
  at(x, y, s, r, fn) { const g = this.g, k = this.k; g.save(); g.translate(x, y); if (r) g.rotate(r); g.scale(s, Math.abs(s)); this.k *= Math.abs(s); fn(this); this.k = k; g.restore(); }
  /* the points pushed about: slow waves along the line, new ones each frame */
  wob(Q, amp, seed) { const a = amp * this.jit / Math.max(0.35, this.k); let s = 0; return Q.map((p, i) => { if (i) s += Math.hypot(p[0] - Q[i - 1][0], p[1] - Q[i - 1][1]) * this.k; const u = s / 26; return [p[0] + noise(u, seed) * a, p[1] + noise(u + 40, seed + 7) * a]; }); }
  seed() { this.n++; return this.n * 3.17 + (this.fr % 4) * 101.3; }
  path(Q) { const g = this.g; g.beginPath(); g.moveTo(Q[0][0], Q[0][1]); for (let i = 1; i < Q.length; i++) g.lineTo(Q[i][0], Q[i][1]); }
  /* one stroke as a shape: thin at its ends, a heavier middle, the pressure of a hand */
  stroke(Q, w, o, seed, close) { const g = this.g, to = o.to === undefined ? 1 : o.to; if (to <= 0 || Q.length < 2) return; if (this.halo) { g.strokeStyle = CREAM; g.lineWidth = w + 11 / this.k; g.lineCap = g.lineJoin = 'round'; if (to < 1) Q = Q.slice(0, Math.max(2, Math.ceil(Q.length * to))); this.path(Q); g.stroke(); return; }
    let L = 0; const S = [0]; for (let i = 1; i < Q.length; i++) { L += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); S.push(L); } const end = L * to, l = [], r = [];
    for (let i = 0; i < Q.length && S[i] <= end; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1, u = L ? S[i] / L : 0, e = close ? 1 : Math.min(1, 0.32 + Math.min(u, (end - S[i]) / (L || 1)) * 7), h = w * 0.5 * e * (1 + 0.32 * noise(S[i] * this.k / 34, seed + 19));
      l.push([Q[i][0] - dy / q * h, Q[i][1] + dx / q * h]); r.push([Q[i][0] + dy / q * h, Q[i][1] - dx / q * h]); }
    if (l.length < 2) return; g.fillStyle = o.c || this.ink; g.beginPath(); g.moveTo(l[0][0], l[0][1]); for (const p of l) g.lineTo(p[0], p[1]); if (close) { g.closePath(); g.moveTo(r[0][0], r[0][1]); for (const p of r) g.lineTo(p[0], p[1]); g.closePath(); g.fill('evenodd'); } else { for (let i = r.length - 1; i >= 0; i--) g.lineTo(r[i][0], r[i][1]); g.closePath(); g.fill(); } }
  alpha(o, fn) { if (o.a === undefined || this.halo) { if (this.halo && o.a !== undefined && o.a < 0.3) return; fn(); return; } const g = this.g, a = g.globalAlpha; g.globalAlpha = a * o.a; fn(); g.globalAlpha = a; }
  l(P, w = 3, o = {}) { const sd = this.seed(); this.alpha(o, () => this.stroke(this.wob(curve(P, false, 5 / this.k), o.j ?? 1.1, sd), w, o, sd, false)); }
  s(P, fill, w = 3, o = {}) { const sd = this.seed(), C = curve(P, true, 5 / this.k); this.alpha(o, () => { if (fill) { const g = this.g; g.fillStyle = this.halo ? CREAM : fill; const Q = this.wob(C, (o.j ?? 1.1) * 0.8, sd + 3); g.save(); if (!this.halo) g.translate(1.3 / this.k, 1.0 / this.k); this.path(Q); g.closePath(); g.fill(); g.restore(); } if (w > 0) this.stroke(this.wob(C, o.j ?? 1.1, sd), w, o, sd, true); }); }
  f(P, fill, o = {}) { this.s(P, fill, 0, o); }
  o(x, y, rx, ry, fill, w = 3, o = {}) { const P = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + (o.r || 0); P.push(x + Math.cos(a) * rx, y + Math.sin(a) * ry); } this.s(P, fill, w, o); }
  d(x, y, r, c) { const g = this.g, sd = this.seed(), q = 0.5 * this.jit / Math.max(0.35, this.k); if (this.halo) return; g.fillStyle = c || this.ink; g.beginPath(); g.ellipse(x + noise(1, sd) * q, y + noise(2, sd) * q, r, r * 1.08, 0, 0, TAU); g.fill(); }
  /* pencil lines across a shape's shade: from (x, y), n of them, each (dx, dy) long, a gap apart */
  hatch(x, y, n, dx, dy, gx, gy, w = 1.4, o = {}) { if (this.halo) return; for (let i = 0; i < n; i++) this.l([x + gx * i, y + gy * i, x + gx * i + dx * 0.5 + 0.8, y + gy * i + dy * 0.5, x + gx * i + dx, y + gy * i + dy], w, { a: 0.55, ...o }); }
}
/* draws fn(pen) on a context at a scale, its cream edge first */
export function ink(g, f, fn, halo = true) { if (halo) { const h = new Pen(g, f, true); fn(h); } fn(new Pen(g, f, false)); }

// ---------------------------------------------------------------- the things that come back in many drawings
/* the mitten, its cuff down at (0, 0), about 60 high: rows 7 whole ... 0 gone, the loose end of its wool from the cuff */
export function mitten(p, o = {}) { const n = o.rows ?? 7, top = -62, cut = top + 62 * (n / 7);/* (it comes undone from the cuff up) */ if (n <= 0) { p.l([-14, -2, -4, -14, 8, -6, 0, 4, -10, -4, 4, -16, 16, -6, 26, 0, 40, -8], 2.6, { c: WOOL }); return; }
  const y = v => Math.min(v, cut); p.s([-17, y(0), -18, y(-22), -19, y(-40), -12, y(-56), 1, y(-63), 13, y(-55), 17, y(-40), 17, y(-22), 17, y(0), 17, y(0), -17, y(0)], WOOL, 2.8);
  if (n >= 4) p.s([16, -38, 22, -44, 31, -46, 34, -38, 28, -29, 17, -21], WOOL, 2.8);
  if (n >= 3) { p.f([-18, -29, -18, -36, 17, -36, 17, -29], STRIPE, { j: 0.7 }); p.l([-18, -29, 0, -27.5, 17, -29], 1.5); p.l([-18, -36, 0, -34.5, 17, -36], 1.5); }
  if (n >= 6) for (let i = 0; i < 5; i++) p.l([-13 + i * 6.6, -11, -13.4 + i * 6.6, -1], 1.4);
  if (n >= 7) p.l([-17, -12, 0, -10, 17, -12], 1.6);
  if (n < 7 || o.tail) p.l([-16, cut, -26, cut + 8, -20, cut + 18, -34, cut + 22, -44, cut + 14].concat(o.tail || []), 2.2, { c: WOOL }); }
/* Miko's head from the side, looking right: the skull at (0, 0), the nose at (47, 8). o: eye 'open' | 'shut' | 'up' | 'wide' | 'cross', ear -1 back .. 1 up, mouth 0..1 */
export function mikoHead(p, o = {}) { const e = o.ear || 0, m = o.mouth || 0;
  if (m > 0.05) p.s([8, 12, 22, 14 + m * 6, 38, 13 + m * 9, 36, 10, 20, 9], PINK, 2);
  p.s([-17, 2, -14, -12, 0, -18, 13, -14, 22, -5, 34, -1, 46, 3, 49, 8, 44, 12, 28, 12, 13, 14, 2, 17, -10, 14], FAWN, 2.8);
  p.f([24, 3, 34, 3, 46, 6, 45, 11, 30, 11, 20, 11], '#efd9bf', { j: 0.6 }); p.o(46.5, 4.6, 3.6, 2.9, INK, 0); p.l([44, 10.5, 34, 9.5, 27, 10.5], 1.6);
  if (o.eye === 'shut') p.l([7, -2.5, 11, 0.6, 16, -1.5], 2.3); else if (o.eye === 'happy') p.l([7, 0, 11.5, -4, 16, 0], 2.3); else { const r = o.eye === 'wide' ? 4.1 : 3.3, dx = o.eye === 'cross' ? 1.8 : 0, dy = o.eye === 'up' ? -1.2 : o.eye === 'cross' ? 1 : 0; p.o(11.5, -2.5, r + 0.9, r + 0.7, '#fbf6ea', 0); p.d(12 + dx, -2.3 + dy, r); if (!p.halo) p.d(11.2 + dx, -3.8 + dy, 1.05, '#fff'); }
  p.l([5, -8.5 - (o.eye === 'wide' || o.eye === 'up' ? 3 : 0), 10, -10.5 - (o.eye === 'wide' || o.eye === 'up' ? 3 : 0), 15, -8.5], 1.4, { a: 0.7 });
  /* the ear: a soft fold laid back along her neck, up when something is */
  p.at(-6, -11, 1, -e * 0.75, q => q.s([2, -3, -9, -7, -22, -2 - e * 6, -28, 6, -19, 9, -8, 8, 3, 4], FAWN2, 2.5)); }
/* Miko sitting, seen from the side, looking right: her paws on y 0, about 118 high. o as the head's, tilt: her head's turn */
export function mikoSit(p, o = {}) { const br = o.br || 0;
  p.l([-34, -7, -50, -3, -62, -6, -70, -14 - (o.tail || 0) * 14], 4.6, { c: FAWN2 }); p.l([-34, -7, -50, -3, -62, -6, -70, -14 - (o.tail || 0) * 14], 1.6);
  p.s([2, -46, 6, -24, 8, -4, 17, -3, 19, 1, 4, 1, 0, -4, -5, -24, -8, -40], FAWN2, 2.4);/* the far fore leg */
  p.s([-3, -88, -13, -74, -22, -58, -34, -40, -40, -22, -36, -6, -22, 0, 4, 1, 8, -2, 4, -7, -7, -8, -4, -22, 6, -34, 15, -48 - br, 17, -62 - br, 12, -78, 12, -90], FAWN, 2.9);
  p.l([-27, -10, -12, -14, -5, -25, -10, -36], 1.8, { a: 0.8 });/* the thigh */
  p.s([8, -44, 14, -24, 16, -5, 25, -4, 27, 1, 11, 1, 7, -4, 2, -26, -3, -42], FAWN, 2.6);
  p.f([10, -72, 16, -62 - br, 13, -48, 7, -40, 5, -56], '#efd9bf', { j: 0.6 });
  if (o.collar !== 0) p.l([-6, -83, 3, -78, 13, -81], 3.4, { c: WOOL });
  p.at(4, -101, 1, o.tilt || 0, q => mikoHead(q, o)); }
/* Miko curled up asleep, seen from the side, her nose under her tail: 110 wide on y 0 */
export function mikoCurl(p, o = {}) { const b = o.br || 0; p.s([-54, -14, -48, -34 - b, -22, -47 - b, 8, -45 - b, 36, -34, 50, -16, 44, -2, 12, 2, -28, 2, -48, -3], FAWN, 2.9);
  p.l([-44, -8, -20, -3, 8, -3, 26, -9], 5, { c: FAWN2 }); p.l([-44, -8, -20, -3, 8, -3, 26, -9], 1.6); p.l([-34, -30, -22, -16, -28, -6], 1.7, { a: 0.8 }); p.at(26, -20, 0.92, 0.42, q => mikoHead(q, { eye: 'shut', ear: -0.1, ...o })); }
/* the same hand at rest on something round: four fingers side by side, bent over it, the thumb tucked in front. Wrist at (0, 0), tips about (52, 26) */
export function handRest(p, o = {}) { const skin = o.skin || '#e9bd9b', cl = o.curl ?? 1; for (let i = 0; i < 4; i++) { const x = 45 - i * 8.5, y = 2 + i * 3.2, F = [x - 20, y - 11 + i * 0.6, x - 2, y - 7, x + 7 - i, y + 5, x + 6 - i * 1.5, y + 13 + 6 * cl - Math.abs(i - 1.2) * 2.4]; p.l(F, 13.4, { j: 0.7 }); p.l(F, 8.8, { c: skin, j: 0.7 }); }
  p.s([-60, -15, -30, -14, -4, -14, 14, -15, 28, -10, 33, -2, 24, 8, 10, 14, -8, 13, -30, 13, -60, 15], skin, 0); p.l([-60, -15, -30, -14, -4, -14, 14, -15, 29, -10], 2.8); p.l([-60, 15, -30, 13, -8, 13, 4, 15], 2.8); p.l([2, 14, 12, 21, 22, 22], 12.4, { j: 0.7 }); p.l([0, 11, 12, 20, 21, 21.5], 8, { c: skin, j: 0.7 }); p.l([22, -3, 27, 1], 1.4, { a: 0.6 }); p.l([14, 1, 18, 5], 1.4, { a: 0.6 });
  if (o.cuff) p.s([-62, -21, -62, -21, -36, -20, -36, -20, -36, 19, -36, 19, -62, 20, -62, 20], o.cuff, 2.8); }
/* a hand reaching in from the left, palm down, bare; its wrist at (0, 0), the fingers out to (62, 14) */
export function hand(p, o = {}) { const skin = o.skin || '#e9bd9b'; p.s([-60, -16, -30, -15, -6, -14, 14, -17, 34, -11, 52, 0, 62, 11, 57, 16, 46, 9, 50, 19, 44, 23, 34, 12, 36, 22, 30, 25, 21, 13, 21, 20, 14, 21, 6, 11, -8, 13, -30, 14, -60, 16], skin, 2.8); p.l([34, 0, 41, 5], 1.5, { a: 0.7 }); p.l([22, 2, 27, 8], 1.5, { a: 0.7 });
  if (o.cuff) p.s([-64, -20, -44, -21, -42, 0, -44, 20, -64, 21], o.cuff, 2.8); }
export const easeO = u => 1 - (1 - u) * (1 - u) * (1 - u), seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
