// ============================================================================
//  The drawings at the end of the quests (2026-12-28, the owner: "little animations when the quests are done that look hand drawn and 2d
//  that match the vibe"). One for each story, all by the pen in questpen.js: a few frames, eight a second, an ink line and two colours.
//  DRAW[id] = { t: its title in the sketchbook, dur (seconds), fn(p, t) } drawn round (0, 0), about 400 wide and 300 high.
//  show(id): over the live street, never in the way, then gone. thumb/paint: the sketchbook's pages (questbook.js) and the checks.
//  think(name, s): what Miko thinks, a small drawing over her head.
// ============================================================================
import { ink, INK, PAPER, CREAM, WOOL, STRIPE, FAWN, FAWN2, PINK, mitten, mikoHead, mikoSit, mikoCurl, hand, handRest, seg, easeO } from './questpen.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, mix = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u);
const WARM = '#e9b04c', GLOW = '#f6dc9a', GREY = '#a9aab4', DUSK = '#39465f', RUST = '#b8553f', LEAF = '#7d9a6b';

// ---------------------------------------------------------------- the friends, each in a few lines
/* Rémi, sitting, seen from the front: 84 high on y 0. ghost: only a line of steam, somebody bigger */
export function raccoon(p, o = {}) { const gh = o.ghost, c = gh ? '#c58a35' : INK, L = { c, to: o.to }, F = x => gh ? null : x, w = gh ? 2.4 : 2.8;
  if (!gh) { p.s([20, -8, 38, -4, 52, -14, 50, -28, 38, -26, 28, -20, 18, -20], '#8d8a92', 2.6); p.l([33, -22, 36, -6], 4, { c: '#4a4650' }); p.l([43, -26, 48, -10], 4, { c: '#4a4650' }); }
  p.s([-20, -40, -26, -20, -23, -3, -8, 0, 8, 0, 23, -3, 26, -20, 20, -40, 0, -46], F('#9a979f'), w, L); if (!gh) p.f([-11, -34, -14, -14, -8, -4, 8, -4, 14, -14, 11, -34], '#e9e4da', { j: 0.6 });
  p.s([-24, -74, -33, -88, -22, -92, -12, -84], F('#8d8a92'), w, L); p.s([24, -74, 33, -88, 22, -92, 12, -84], F('#8d8a92'), w, L);
  p.s([-32, -62, -26, -78, -8, -86, 8, -86, 26, -78, 32, -62, 22, -46, 8, -41, -8, -41, -22, -46], F('#a3a0a8'), w, L);
  if (gh) { p.l([-15, -62, -11, -65, -7, -62], 2, L); p.l([7, -62, 11, -65, 15, -62], 2, L); return; }
  p.f([-29, -60, -17, -70, -4, -62, -8, -54, -24, -52], '#4a4650', { j: 0.6 }); p.f([29, -60, 17, -70, 4, -62, 8, -54, 24, -52], '#4a4650', { j: 0.6 }); p.f([-9, -54, 0, -58, 9, -54, 6, -45, -6, -45], '#efeae0', { j: 0.5 });
  if (o.eye === 'shut') { p.l([-18, -60, -14, -57, -10, -60], 2.2, { c: CREAM }); p.l([10, -60, 14, -57, 18, -60], 2.2, { c: CREAM }); } else for (const s of [-1, 1]) { p.d(s * 13.5 + (o.dx || 0), -60, 3.1, '#fff'); p.d(s * 13.5 + 0.8 + (o.dx || 0), -59.6, 1.8); }
  p.o(0, -53, 3.6, 2.6, INK, 0); p.l([-4, -47, 0, -45.6, 4, -47], 1.6); }
/* a pigeon from the side, looking right: 80 high on y 0 */
export function pigeon(p, o = {}) { const c = o.fill || GREY; p.l([-4, -14, -5, 0, 4, 0], 2.6, { c: '#c9776a' }); p.l([6, -14, 6, 0, 15, 0], 2.6, { c: '#c9776a' });
  p.s([-62, -24, -44, -34, -20, -44, 4, -50, 14, -62, 13, -76, 24, -86, 38, -80, 40, -68, 34, -56, 34, -36, 22, -18, 0, -11, -26, -16], c, 2.9); if (!o.nowing) { p.s([-50, -28, -24, -42, 4, -42, 12, -32, -2, -22, -26, -20], o.wing || '#8f919e', 2.5); p.l([-34, -31, -10, -33, 0, -30], 1.5); }
  p.s([39, -73, 52, -69, 39, -66], '#d9a78c', 2.2); if (o.eye === 'shut') p.l([25, -73, 29, -70, 33, -73], 2.2); else { p.o(29, -73, 4, 4, '#e8a24a', 1.4); p.d(29.6, -73, 2.1); } p.l([14, -58, 22, -54, 34, -57], 1.6, { c: '#5f9a86' }); }
export function chick(p, o = {}) { p.s([-20, -4, -23, -18, -14, -32, 0, -37, 14, -32, 23, -18, 20, -4, 0, 1], o.fill || '#c9c6c4', 2.6); p.l([-3, -37, -6, -45], 1.6); p.l([2, -37, 3, -46], 1.6); p.l([-11, -21, -7, -18.5, -3, -21], 2); p.l([5, -21, 9, -18.5, 13, -21], 2); p.s([-2, -15, 5, -15, 1.5, -8.5 - (o.peep || 0) * 1], '#d9a78c', 1.8); if (o.blush) { p.d(-13, -14, 3, PINK); p.d(16, -14, 3, PINK); } }
export function hedgehog(p, o = {}) { const S = []; for (let i = 0; i <= 13; i++) { const a = PI * (1.02 - i / 13 * 0.98), r = i % 2 ? 39 : 31; S.push(-4 + cos(a) * r, -16 - sin(a) * r * 0.92, -4 + cos(a) * r, -16 - sin(a) * r * 0.92); } p.s([...S, 26, -4, 0, 2, -32, -2], '#7a5a42', 2.6);
  p.s([14, -30, 28, -29, 36, -20, 46, -13, 40, -6, 24, -2, 10, -6, 8, -20], '#f0d9b5', 2.5); p.o(46, -13, 3.2, 2.8, INK, 0); if (o.eye === 'shut') p.l([24, -18, 28, -15.5, 32, -18], 2.1); else p.d(28, -18, 2.6); p.l([-14, 1, -8, 5, -2, 1], 2.4); p.l([18, 0, 24, 4, 30, 0], 2.4); }
export function piglet(p, o = {}) { const c = '#efb9af'; p.l([-34, -34, -44, -38, -40, -46, -48, -47], 2.6, { c: '#d88f86' }); for (const x of [-20, -8, 14, 24]) p.s([x - 5, -14, x - 4, 0, x - 4, 0, x + 5, 0, x + 5, 0, x + 6, -14], c, 2.4);
  p.s([-36, -30, -24, -46, 4, -50, 24, -42, 28, -24, 14, -10, -20, -10, -34, -18], c, 2.9); p.s([2, -62, -2, -78, 12, -72], '#e09c92', 2.4);
  p.s([6, -46, 8, -64, 24, -72, 42, -66, 48, -48, 40, -32, 22, -28, 10, -34], c, 2.9); p.s([28, -69, 40, -84, 42, -66], '#e09c92', 2.4); p.s([40, -52, 54, -54, 58, -46, 54, -38, 41, -38], '#e29a90', 2.4); p.d(48, -48, 1.8); p.d(53, -47, 1.8);
  if (o.eye === 'shut') p.l([25, -52, 29.5, -56, 34, -52], 2.3); else p.d(30, -54, 2.9); }
export function iguana(p, o = {}) { const c = '#86b27a'; p.l([-34, -14, -60, -6, -86, -10, -104, -2], 7, { c }); p.l([-34, -20, -62, -12, -88, -14, -104, -2], 2); p.l([-34, -10, -60, -2, -86, -6, -104, -2], 2);
  for (const x of [-22, 16]) p.s([x, -16, x - 8, -4, x - 2, 0, x + 10, 0, x + 6, -4, x + 8, -14], c, 2.3); p.s([-40, -16, -24, -30, 4, -34, 24, -32, 28, -20, 10, -9, -22, -7], c, 2.8);
  for (let i = 0; i < 6; i++) p.l([-24 + i * 9, -31 - (i > 1 ? 2 : 0), -20 + i * 9, -41, -17 + i * 9, -32 - (i > 1 ? 2 : 0)], 2); p.s([18, -28, 22, -46, 38, -52, 54, -44, 60, -34, 50, -26, 34, -22], c, 2.8); p.l([42, -31, 52, -32, 59, -35], 1.7); if (o.eye === 'shut') p.l([33, -41, 37, -38, 41, -41], 2.1); else { p.o(37, -42, 5, 5, '#f7efd2', 1.8); p.d(38.4, -41.6, 2.4); } }
export function rat(p, o = {}) { p.s([-30, -4, -32, -20, -16, -31, 4, -30, 16, -22, 30, -16, 38, -8, 30, -2, 0, 1], '#a89a90', 2.7); p.o(6, -31, 7, 7.5, '#cfaaa0', 2.3); p.o(38, -8, 2.6, 2.4, '#c9776a', 0); p.l([19, -16, 23, -13.5, 27, -15], 2); p.l([30, -7, 44, -3], 1.1); p.l([30, -9, 45, -9], 1.1); }
export function panda(p, o = {}) { const k = '#3a3632', w = '#f4efe4'; p.s([-34, -52, -44, -26, -36, -4, -12, 2, 14, 2, 36, -4, 44, -26, 34, -52, 0, -62], w, 3); p.s([-34, -54, -46, -36, -40, -18, -28, -22, -26, -44], k, 2); p.s([34, -54, 46, -36, 40, -18, 28, -22, 26, -44], k, 2); p.s([-34, -8, -30, 4, -12, 4, -10, -8, -22, -14], k, 2); p.s([34, -8, 30, 4, 12, 4, 10, -8, 22, -14], k, 2);
  p.o(-24, -104, 10, 10, k, 1.6); p.o(24, -104, 10, 10, k, 1.6); p.s([-34, -78, -28, -98, -8, -106, 8, -106, 28, -98, 34, -78, 22, -58, 0, -53, -22, -58], w, 3); if (o.back) return;
  const up = o.up ? -4 : 0; p.o(-13, -80 + up, 6.5, 8.5, k, 0, { r: 0.4 }); p.o(13, -80 + up, 6.5, 8.5, k, 0, { r: -0.4 }); p.d(-12, -82 + up, 2, '#fff'); p.d(14, -82 + up, 2, '#fff'); p.o(0, -71 + up, 4, 2.8, INK, 0); p.l([-5, -65 + up, 0, -63 + up, 5, -65 + up], 1.7); }
/* a person from behind, in a coat: h high on y 0. Nobody in particular: a coat, a scarf, some hair */
export function back(p, o = {}) { const c = o.coat, to = o.to ?? 1, A = { to }; const F = to >= 1 ? c : null;
  p.s([-11, -4, -12, -34, -2, -34, -3, -2, -3, -2, -14, -2], to >= 1 ? '#4a4650' : null, 2.6, A); p.s([11, -4, 12, -34, 2, -34, 3, -2, 3, -2, 14, -2], to >= 1 ? '#4a4650' : null, 2.6, A);
  p.s([-16, -96, -24, -84, -25, -52, -27, -28, 0, -24, 27, -28, 25, -52, 24, -84, 16, -96, 0, -100], F, 3, A); p.l([0, -88, 0, -26], 1.4, A);
  if (o.long) p.s([-15, -122, -19, -104, -17, -84, 0, -80, 17, -84, 19, -104, 15, -122, 0, -132], to >= 1 ? o.hair : null, 2.8, A); else { p.s([-13, -104, -15, -118, -8, -130, 8, -130, 15, -118, 13, -104, 0, -98], to >= 1 ? o.hair : null, 2.8, A); p.s([-16, -99, 0, -95, 16, -99, 17, -92, 0, -88, -17, -92], to >= 1 ? o.scarf || WARM : null, 2.4, A); } }
const arm = (p, x0, y0, x1, y1, c, w = 13) => { const mx = (x0 + x1) / 2 + (y1 - y0) * 0.06, my = (y0 + y1) / 2; p.l([x0, y0, mx, my, x1, y1], w + 5, { j: 0.7 }); p.l([x0, y0, mx, my, x1, y1], w, { c, j: 0.7 }); };
/* two bare hands holding, small, at (0, 0) */
const holding = p => { p.s([-13, -8, -3, -9, 8, -3, 7, 5, -2, 8, -11, 5], '#e9bd9b', 2.4); p.s([13, -7, 4, -7, -4, -1, -2, 6, 8, 6, 14, 2], '#dfa983', 2.4); p.l([-1, -3, 5, -1], 1.3); p.l([-2, 1, 4, 3], 1.3); };
const lamp = (p, x, y, on = 1) => { if (on > 0.02) p.o(x, y - 128, 46 * on, 42 * on, GLOW, 0, { a: 0.75 }); p.l([x, y, x + 1, y - 60, x, y - 112], 5); p.l([x - 9, y, x + 9, y], 4); p.s([x - 9, y - 112, x - 12, y - 136, x + 12, y - 136, x + 9, y - 112], on > 0.5 ? '#fbeec2' : '#d9d3c4', 2.6); p.l([x - 15, y - 137, x, y - 146, x + 15, y - 137], 3); };
const steam = (p, x, y, t, k = 1) => { for (let i = 0; i < 3; i++) { const h = ((t * 0.5 + i / 3) % 1), q = y - h * 46; p.l([x + (i - 1) * 9, q, x + (i - 1) * 9 + 5 * sin(t * 3 + i), q - 9, x + (i - 1) * 9 - 4 * sin(t * 3 + i), q - 19], 2.2, { c: '#b9a78a', a: k * sin(h * PI) }); } };
const box = (p, x, y, s = 1) => p.at(x, y, s, 0, q => { q.s([-26, 0, -26, 0, -27, -20, -27, -20, 27, -20, 27, -20, 26, 0, 26, 0], '#dcb983', 2.8); q.s([-29, -20, -29, -20, -24, -29, -24, -29, 24, -29, 24, -29, 29, -20, 29, -20], '#e8cb9a', 2.8); q.l([0, -29, 0, 0], 2.8, { c: WOOL }); q.l([-27, -11, 27, -11], 2.8, { c: WOOL }); q.l([0, -29, -9, -38, -13, -31, 0, -29, 9, -38, 13, -31, 0, -29], 2.5, { c: WOOL }); });
const star = (p, x, y, r, a = 0) => { const P = []; for (let i = 0; i < 10; i++) { const q = a - PI / 2 + i * PI / 5, R = i % 2 ? r * 0.42 : r; P.push(x + cos(q) * R, y + sin(q) * R, x + cos(q) * R, y + sin(q) * R); } p.f(P, '#fbf1cf', { j: 0.5 }); };

// ---------------------------------------------------------------- one drawing for each story
export const DRAW = {
  q_mitten: { t: 'One Mitten', dur: 3, fn(p, t) { const u = seg(t, 0, 1.7), land = t >= 1.7, S = 1.42, ox = -26, oy = 122, nx = ox + 47 * S, ny = oy - 97 * S;
      for (let i = 0; i < 3; i++) { const q = seg(t, i * 0.28, 0.7 + i * 0.28); if (t < 2.1 + i * 0.15) p.l([-190 + i * 20, -96 + i * 62, -110 + i * 24, -112 + i * 62, -52 + i * 30, -92 + i * 58, -74 + i * 30, -70 + i * 58, -92 + i * 30, -88 + i * 58], 2.6, { to: q, c: '#8aa0b4', a: 1 - seg(t, 1.6, 2.1 + i * 0.15) }); }
      p.at(ox, oy, S, 0, q => mikoSit(q, { eye: land ? 'cross' : t > 0.5 ? 'up' : 'open', ear: land ? 1 : 0.4 + 0.3 * sin(t * 6), tail: land ? 0.6 + 0.5 * sin(t * 13) : 0, tilt: land ? 0.05 : -0.18 * sin(t * 2.4) }));
      if (!land) { const R = 200 * Math.pow(1 - u, 0.9), a = -2.5 + u * 7.4; p.at(nx + cos(a) * R, ny + sin(a) * R * 0.55 - 30 * (1 - u), 1.05, u * 9.4, q => mitten(q, { tail: [-60, 6, -72, 16] })); }
      else p.at(nx + 6, ny - 26, 1.12, PI + 0.16 + 0.05 * sin((t - 1.7) * 9) * Math.max(0, 1 - (t - 1.7)), q => mitten(q)); } },

  q_remi: { t: 'Pie Night', dur: 3.2, fn(p, t) { const g = seg(t, 0.9, 2), y = 66;
      lamp(p, -158, 112, 0.92 + 0.08 * sin(t * 9)); for (const x of [-104, 128]) p.l([x, y, x - 2, y + 46], 5); for (let i = 0; i < 3; i++) p.s([-122, y - 50 + i * 15, -122, y - 50 + i * 15, 146, y - 50 + i * 15, 146, y - 50 + i * 15, 146, y - 40 + i * 15, 146, y - 40 + i * 15, -122, y - 40 + i * 15, -122, y - 40 + i * 15], '#b98a5c', 2.4);
      if (g > 0) p.at(12, y, 1.52, 0, q => raccoon(q, { ghost: 1, to: g })); /* she used to sit there */ p.s([-130, y, -130, y, 154, y, 154, y, 154, y + 13, 154, y + 13, -130, y + 13, -130, y + 13], '#c99a68', 2.8);
      p.at(-74, y, 0.98, 0.06 * g, q => raccoon(q, { eye: g > 0.75 ? 'shut' : 'open', dx: 1 })); if (g > 0.5) p.l([-20, y - 62, -46, y - 74, -92, y - 60, -98, y - 44], 2.6, { c: '#c58a35', to: seg(t, 1.6, 2.3) });
      box(p, 14, y, 0.94); steam(p, 14, y - 38, t, 1); p.at(112, y, -0.86, 0, q => mikoSit(q, { eye: g > 0.9 ? 'happy' : 'open', tail: 0.2 })); } },

  q_colette: { t: 'First Morning', dur: 3.4, fn(p, t) { const a = seg(t, 0.35, 0.75), b = seg(t, 0.95, 1.35), c = seg(t, 1.6, 2.4), y = 104;
      const blot = (x, y, r, k, col) => { if (k > 0) p.o(x, y, r * easeO(k), r * easeO(k) * 0.92, col, 0, { j: 3 }); }; blot(-120, -72, 58, a, '#d6533d'); blot(104, -92, 52, b, '#f0c14b');
      if (a > 0.4) p.at(-120, -56, 1.1, -0.06, q => { q.s([-26, 0, -30, -16, -18, -26, 18, -26, 30, -16, 26, 0], '#e8c08a', 2.6); q.l([-12, -23, -7, -12], 2); q.l([1, -24, 6, -13], 2); q.l([14, -23, 18, -13], 2); }); if (b > 0.4) p.at(104, -64, 1, 0.05, q => { for (const [x, h, r] of [[-12, 40, -0.12], [-4, 47, -0.03], [4, 42, 0.06], [12, 37, 0.17]]) q.at(x, -16, 1, r, z => z.s([-3.4, 0, -3.4, 0, -3, -h, -3, -h, 3, -h, 3, -h, 3.4, 0, 3.4, 0], '#fbe08f', 1.9)); q.s([-19, -26, -19, -26, 19, -26, 19, -26, 14, 6, 14, 6, -14, 6, -14, 6], '#f7f1e2', 2.6); q.l([-9, -22, -7, 2], 1.6, { c: '#c4543a' }); q.l([8, -22, 7, 2], 1.6, { c: '#c4543a' }); });
      for (let i = 0; i < 5; i++) p.l([-78 + i * 8, y + 2 - i * 3, -14, y + 11 - i * 4, 62 - i * 6, y + 1 - i * 3], 3.4, { c: ['#8f6f4c', '#7a5c3e', '#a08660'][i % 3] }); p.l([-66, y - 9, -10, y + 3, 50, y - 8], 3, { c: WOOL });/* (a bit of blue wool in the nest) */
      p.at(26, y - 6, 1.3, 0.05 * sin(t * 5) * (1 - c), q => chick(q, { peep: sin(t * 9) > 0.4 ? 1 : 0, blush: c > 0.6 })); const g = c > 0 ? '#aeabb0' : '#f3efe6'; p.at(-66, y - 2, 1.55, 0, q => pigeon(q, { fill: c > 0.15 ? '#a9aab4' : '#f3efe6', nowing: 1, eye: c > 0.7 ? 'shut' : 'open' }));
      const w = ease(seg(t, 1.3, 2.1)); p.s([-96, y - 62, -60, y - 88 - 14 * w, mix(-30, 10, w), y - 84 - 12 * w, mix(-14, 66, w), y - 50, mix(-22, 78, w), y - 12, mix(-34, 60, w), y - 22, mix(-44, 44, w), y - 38, mix(-60, 6, w), y - 50, -78, y - 36], c > 0.15 ? '#c4bdb8' : '#f3efe6', 2.9); p.l([-70, y - 66, mix(-40, 0, w), y - 74, mix(-26, 50, w), y - 46], 1.6); } },

  q_pique: { t: 'The Last Note', dur: 3.4, fn(p, t) { const N = 6, y0 = 78; p.s([42, -132, 42, -132, 158, -132, 158, -132, 158, -34, 158, -34, 42, -34, 42, -34], t > 2.1 ? '#f3cf7d' : '#c9b48a', 3); p.l([100, -132, 100, -34], 2.4); p.l([42, -86, 158, -86], 2.4); p.s([32, -34, 32, -34, 168, -34, 168, -34, 164, -22, 164, -22, 36, -22, 36, -22], '#d8cbb2', 2.8);
      p.at(104, -35, 0.98, 0, q => { const b = 1.6 * sin(t * 2.6); q.s([-46, 0, -48, -20 - b, -26, -38 - b, 8, -38 - b, 34, -26, 44, -8, 34, 0], '#5d5560', 2.8); q.s([18, -20, 16, -36, 22, -46, 28, -38, 38, -38, 46, -46, 48, -32, 44, -16, 30, -11], '#5d5560', 2.6); q.l([25, -26, 29, -23.6, 33, -26], 2, { c: CREAM }); q.l([37, -26, 40, -24, 43, -26], 1.8, { c: CREAM }); q.l([-40, -4, -14, 1, 12, -3, 22, -9], 5.4, { c: '#6d6470' }); });
      p.at(-150, 112, 1.42, 0, q => { hedgehog(q, { eye: 'shut' }); q.l([44, -8, 70, 4], 6.4); q.l([44, -8, 70, 4], 3.6, { c: '#d9b98a' }); });
      for (let i = 0; i < 4; i++) p.l([-46, 112 - i * 13, 14, 106 - i * 13 - 8 * sin(t * 3), 66, 58 - i * 10, 86, 8 - i * 5], 1.7, { to: seg(t, 0.05, 0.9), a: 0.85 });
      for (let i = 0; i < N - 1; i++) { const k = seg(t, 0.35 + i * 0.27, 0.5 + i * 0.27); if (k <= 0) continue; const u = i / (N - 1), x = -30 + u * 112, y = 92 - u * u * 62 - 5 * (1 - k) - 3 * sin(t * 6 + i); p.o(x, y, 6.6, 5, INK, 1, { r: -0.4 }); p.l([x + 6, y - 1, x + 6.6, y - 25], 2.3); if (i % 2) p.l([x + 6.6, y - 25, x + 15, y - 17], 2.6); }
      /* the last one, empty until it is not */ const k = seg(t, 1.9, 2.3); p.o(88, -4, 11, 9, k > 0.3 ? WARM : null, 2.6, { r: -0.3 }); if (k > 0.3) for (let i = 0; i < 5; i++) { const a = -PI * (0.08 + i * 0.21); p.l([88 + cos(a) * 17, -4 + sin(a) * 15, 88 + cos(a) * (17 + 9 * k), -4 + sin(a) * (15 + 8 * k)], 2, { c: '#c58a35' }); } } },

  q_pose: { t: 'Sit Still', dur: 3.6, fn(p, t, o = {}) { if (!o.bare) { p.l([-64, -108, -96, 128], 6, { c: '#8a5a36' }); p.l([62, -108, 92, 128], 6, { c: '#8a5a36' }); p.l([-86, 52, 86, 52], 7, { c: '#8a5a36' });
      p.s([-98, -132, -98, -132, 98, -130, 98, -130, 98, 48, 98, 48, -98, 48, -98, 48], '#fbf7ec', 3.2); } const a = seg(t, 0.1, 0.9), b = seg(t, 0.6, 1.4), c = seg(t, 1.7, 2.2), w = o.pair ? 0 : seg(t, 1.2, 1.9); if (!o.pair) p.f([-88, 24, -30, 14, 40, 20, 88, 12, 90, 42, -90, 42], '#d9d2c0', { a: 0.8 });
      if (w > 0) { p.f([-90, -124, 90, -122, 90, -122, 90, -64 - 6 * w, 20, -82, -40, -70, -90, -82, -90, -124], '#cfdde0', { a: 0.75 * w }); }
      if (a > 0) p.at(-31, 38, 1.08, 0, q => back(q, { coat: '#4a5a78', hair: '#4b382b', scarf: WARM, to: a })); if (b > 0) p.at(34, 38, 0.96, 0, q => back(q, { coat: RUST, hair: '#7a4e34', long: 1, to: b }));
      if (b >= 1) { arm(p, -55, -44, -60, -8, '#4a5a78'); arm(p, 56, -40, 61, -7, RUST); p.at(-61, 8, 0.3, PI + 0.1, q => mitten(q)); p.at(62, 8, 0.28, PI - 0.1, q => mitten(q)); arm(p, -10, -44, -2, -12, '#4a5a78', 11); arm(p, 13, -42, 5, -12, RUST, 11); }
      if (c > 0.2) { p.at(1.5, -4, 1.05, 0, holding); if (c >= 1) for (let i = 0; i < 6; i++) { const q = i / 6 * PI * 2 + 0.3; p.l([1 + cos(q) * 19, -4 + sin(q) * 17, 1 + cos(q) * 26, -4 + sin(q) * 23], 1.9, { c: '#c58a35' }); } }
      if (o.bare) return; const bx = t < 0.9 ? -31 + 22 * sin(t * 13) : t < 1.6 ? 34 + 20 * sin(t * 13) : t < 2.3 ? 8 + 6 * sin(t * 16) : 128, by = t < 1.6 ? -98 + (t % 0.8) * 130 : t < 2.3 ? -4 : 40; if (t < 2.6) { p.l([bx, by, bx + 24, by + 16, bx + 62, by + 38], 5.4); p.l([bx + 14, by + 9, bx + 62, by + 38], 3, { c: '#d9b98a' }); }
      p.at(-138, 134, 0.98, 0, q => mikoSit(q, { eye: t > 2.2 ? 'wide' : 'open', ear: t > 2.2 ? 1 : 0.1, tilt: -0.22, tail: t > 2.4 ? 0.5 + 0.5 * sin(t * 12) : 0 })); } },

  q_pistache: { t: 'The Mixed-Up Show', dur: 3.4, fn(p, t) { const k = seg(t, 0.35, 1.5), h = seg(t, 1.3, 2.2), on = t > 2.35;
      if (on) p.o(98, -2, 84, 74, GLOW, 0, { a: 0.8, j: 2 }); p.l([-76, 60, -58, 92, -18, 102, 4, 84, -14, 66, -30, 84, -6, 108, 40, 112, 62, 112], 4.2, { to: k, c: RUST }); p.l([-76, 60, -58, 92, -18, 102, 4, 84, -14, 66, -30, 84, -6, 108, 40, 112, 62, 112], 1.2, { to: k });
      if (h >= 1) p.f([60, 28, 100, -20, 144, 28, 142, 110, 60, 110], on ? '#fbe9b8' : '#e6ddcb');
      if (h > 0) { p.l([62, 112, 60, 112, 60, 112, 58, 24, 58, 24, 100, -26, 100, -26, 146, 26, 146, 26, 144, 112, 144, 112, 62, 112], 3.8, { to: h, c: h < 1 ? RUST : INK }); if (h >= 1) { p.s([92, 112, 92, 112, 92, 70, 92, 70, 116, 70, 116, 70, 116, 112, 116, 112], '#9a6a48', 2.8); p.d(111, 92, 1.8, CREAM); p.s([68, 44, 68, 44, 84, 44, 84, 44, 84, 60, 84, 60, 68, 60, 68, 60], on ? WARM : '#b9b2a4', 2.4); p.l([122, 50, 132, 50, 132, 58], 2.6); p.o(132, 63, 6, 6.5, on ? WARM : '#cfc7b6', 2.2); } }
      if (h >= 1) { p.o(172, 116, 17, 5, '#5a4636', 2.2); p.s([186, 114, 192, 102, 202, 114], '#7a5c44', 2.2); }/* (a hole exactly his size) */
      p.at(-128, 118, 1.42, 0, q => { piglet(q, { eye: on ? 'shut' : 'open' }); q.at(14, -46, 1, -0.35, z => { z.s([-7, -14, -7, -14, 7, -14, 7, -14, 7, 14, 7, 14, -7, 14, -7, 14], '#2f2c30', 2.2); z.f([-4.5, -11, -4.5, -11, 4.5, -11, 4.5, -11, 4.5, 8, 4.5, 8, -4.5, 8, -4.5, 8], on ? '#bfe0b0' : '#dfe7e4'); }); });
      if (on) { const q = seg(t, 2.35, 2.8); for (let i = 0; i < 3; i++) p.l([-66 + i * 9, 12 - i * 4, -58 + i * 9, 24, -64 + i * 9, 36 + i * 3], 2.2, { to: q }); } } },

  q_sol: { t: 'The Night Monster', dur: 3.4, fn(p, t) { const k = ease(seg(t, 0.8, 1.7)), y = 104, s = 1 - k; if (k > 0.02) p.o(10, 34, 172 * k, 92 * k, GLOW, 0, { a: 0.85, j: 2 });
      if (s > 0.03) p.at(10, y, 0.2 + 1.25 * s, 0.03 * sin(t * 7), q => { q.s([-96, 0, -110, -58, -98, -120, -116, -158, -78, -138, -40, -168, -20, -146, 14, -172, 34, -142, 78, -160, 92, -128, 116, -136, 100, -96, 112, -48, 96, 0], '#2f2b33', 3.4); for (const [x, yy, r] of [[-34, -104, 13], [6, -112, 17], [44, -98, 11], [-6, -78, 9]]) { q.o(x, yy, r, r * 0.9, '#f3e7b4', 2); q.d(x + 3 * sin(t * 4), yy + 1, r * 0.36); } q.s([-60, -40, -40, -54, -20, -40, 0, -54, 20, -40, 40, -54, 60, -40, 40, -26, 0, -20, -40, -26], CREAM, 2.6); });
      if (k > 0.55) { p.at(14, y, 1.42, 0, q => rat(q)); p.at(-86, y, 1.12, 0, q => iguana(q, { eye: t > 2.3 ? 'shut' : 'open' })); const w = easeO(seg(t, 1.8, 2.4)); p.s([-100, y - 34 * w - 2, -60, y - 44 * w - 2, 0, y - 44 * w - 2, 30, y - 30 * w, 38, y + 4, -30, y + 8, -110, y + 4], '#a8614a', 3); for (let i = 0; i < 3; i++) p.l([-78 + i * 34, y - 38 * w + 2, -74 + i * 34, y - 24, -78 + i * 34, y - 12], 2.4, { c: '#e6c79a' });
        /* the hem Miko knitted on: now it reaches */ const hm = easeO(seg(t, 2.3, 2.9)); if (hm > 0.02) { const x1 = -112 + 152 * hm; p.l([-112, y + 0, (-112 + x1) / 2, y + 2, x1, y - 1], 13); p.l([-112, y + 0, (-112 + x1) / 2, y + 2, x1, y - 1], 9.4, { c: WOOL }); p.l([-108, y + 0, (-112 + x1) / 2, y + 2, x1 - 3, y - 1], 2, { c: STRIPE }); } }
      p.at(118, y + 2, 1.2, 0, q => { q.l([-15, -44, 0, -60, 15, -44], 2.6); q.s([-15, -44, -15, -44, 15, -44, 15, -44, 18, -36, 18, -36, -18, -36, -18, -36], '#c79a45', 2.4); q.s([-13, -36, -13, -36, 13, -36, 13, -36, 13, -8, 13, -8, -13, -8, -13, -8], k > 0.1 ? '#fbe9ae' : '#8f8a80', 2.4); if (k > 0.1) q.s([0, -29, 5, -20, 0, -12, -5, -20], '#e88f3a', 1.6); q.s([-18, -8, -18, -8, 18, -8, 18, -8, 15, 1, 15, 1, -15, 1, -15, 1], '#c79a45', 2.4); }); } },

  q_lin: { t: 'Counting Stars', dur: 3.8, line: [[-112, -44], [-74, -92], [-30, -70], [8, -108], [50, -74], [88, -100], [122, -46]], fn(p, t, o = {}) { const L = o.line || DRAW.q_lin.line, n = L.length, on = seg(t, 0.2, 1.3), k = seg(t, 1.3, 2.8) * (n - 1);
      p.f([-186, 26, -190, -70, -150, -134, -40, -146, 70, -144, 164, -128, 190, -60, 184, 30, 90, 44, -90, 44], DUSK, { j: 2.4 }); for (let i = 0; i < 4; i++) p.l([-64 + i * 6, 58 + i * 12, -34, 52 + i * 12, -6, 60 + i * 12, 24, 53 + i * 12, 62 - i * 6, 59 + i * 12], 2.6, { c: '#6f8fa6' });
      L.forEach(([x, y], i) => { const a = seg(on, i / n, i / n + 0.12); if (a > 0) star(p, x, y, (8.5 + 1.6 * sin(t * 6 + i * 2)) * a); }); for (let i = 0; i < 9; i++) { const x = -160 + ((i * 97) % 320), y = -124 + ((i * 53) % 108); if (sin(t * 3 + i * 1.9) > -0.5) p.d(x, y, 1.5, '#e9e2c8'); }
      for (let i = 0; i < n - 1; i++) { const q = Math.max(0, Math.min(1, k - i)); if (q > 0) p.l([...L[i], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2 - 2, ...L[i + 1]], 1.9, { c: '#f3e4b0', to: q }); }
      p.s([-196, 112, -190, 78, -140, 62, -84, 70, -62, 112], LEAF, 2.8); p.s([196, 112, 190, 78, 140, 62, 84, 70, 62, 112], LEAF, 2.8); p.at(-134, 74, 0.8, 0, q => panda(q, { up: 1 })); p.at(136, 74, 0.8, 0, q => panda(q, { up: 1 })); p.at(-78, 82, 0.5, 0, q => mikoSit(q, { eye: 'up', tilt: -0.4 }));
      if (t > 2.9) { const q = seg(t, 2.9, 3.4); p.l([150, -132, 80, -122, 10, -126, -80, -138], 2.6, { c: '#fff4cf', to: q, a: 1 - seg(t, 3.4, 3.8) }); } } },

  q_home: { t: 'The Day They Met', dur: 6.5, fn(p, t) { const y = 98, k = seg(t, 0.2, 1.7), h = easeO(seg(t, 1.6, 2.8)), r = Math.floor(seg(t, 3.4, 6) * 6.99);
      p.s([-176, y + 32, -178, y - 5, -164, y - 14, 0, y - 15, 160, y - 14, 176, y - 6, 174, y + 32, 0, y + 34], '#cdbfa6', 3); p.l([-20, y - 13, -16, y + 34], 1.8); p.at(-44, y - 10, 1.55, 0, q => mikoCurl(q, { eye: h > 0.75 ? 'shut' : 'up', br: 1.2 * sin(t * 2.2), ear: h > 0.4 && h < 1 ? 0.3 : -0.1 }));
      p.l([22, y - 26, 48, y + 4, 86, y + 12, 118, y - 4, 128, y - 26], 2.6, { c: WOOL, to: k });
      p.at(136, y - 24, 1.02, 0, q => { q.l([-30, -52, 26, 24], 6.4); q.l([-30, -52, 26, 24], 3.8, { c: '#d9b98a' }); q.l([34, -54, -20, 26], 6.4); q.l([34, -54, -20, 26], 3.8, { c: '#d9b98a' }); q.d(-31, -54, 4.4, RUST); q.d(35, -56, 4.4, RUST); if (r > 0 || k >= 1) q.s([-15, -20, -15, -20, 17, -20, 17, -20, 16, -14 + r * 5, 16, -14 + r * 5, -14, -14 + r * 5, -14, -14 + r * 5], WOOL, 2.6); for (let i = 1; i <= r; i++) q.l([-14, -18 + i * 5, 0, -17 + i * 5, 16, -18 + i * 5], 1.2); });
      p.at(mix(-250, -58, h) + 2 * sin(t * 1.6) * (h >= 1 ? 1 : 0), mix(y - 150, y - 90, h), 1.24, mix(-0.1, 0.34, h), q => { handRest(q, { cuff: RUST, curl: h }); }); } },
};
/* the ones the sketchbook keeps, in the order of the thread */
// ---------------------------------------------------------------- what a colour smells like (First Morning, in the dark): drawn in pale ink on its colour
const PALE = '#fdf6e6', HM = { c: PALE };
export const SMELLS = {
  /* a bakery door, open: the light falls out of it, two loaves inside */
  door(p, t) { p.f([-20, 62, -118, 118, 40, 118, 34, 62], 'rgba(253,240,200,.34)'); p.l([-42, 62, -42, 62, -42, -96, -42, -96, 34, -96, 34, -96, 34, 62], 4.6, HM); p.l([34, -96, 34, -96, 74, -80, 74, -80, 74, 78, 74, 78, 34, 62], 4, HM); p.o(66, 2, 3.6, 3.6, PALE, 0); p.s([-34, 34, -30, 18, -8, 14, 8, 22, 10, 36, -10, 40], null, 3.6, HM); p.l([-20, 22, -16, 32], 2.6, HM); p.l([-6, 20, -2, 31], 2.6, HM); for (let i = 0; i < 3; i++) p.l([-24 + i * 18, 6, -29 + i * 18, -10, -19 + i * 18, -26, -25 + i * 18, -44], 3, HM); p.l([-60, 62, 96, 62], 3.4, HM); },
  /* a greyhound flat out, ears back */
  run(p, t) { const k = Math.floor(t * 8) % 2 ? 1 : -1; p.l([-86, -6, -50, -22, -8, -20, 32, -34, 58, -52, 84, -50, 108, -36, 84, -30, 62, -28, 40, -4, 6, 8, -34, 4, -70, 6, -86, -6], 4.4, HM); p.l([62, -52, 38, -66, 30, -58, 54, -46], 3.4, HM); if (k > 0) { p.l([32, -2, 70, 18, 112, 22], 4.2, HM); p.l([22, 2, 58, 30, 98, 38], 4.2, HM); p.l([-74, 2, -108, 26, -142, 26], 4.2, HM); p.l([-60, 4, -92, 36, -124, 42], 4.2, HM); } else { p.l([32, -2, 28, 24, 4, 36, -6, 34], 4.2, HM); p.l([20, 4, 12, 28, -10, 28], 4.2, HM); p.l([-74, 2, -48, 26, -14, 34], 4.2, HM); p.l([-60, 4, -34, 24, -4, 24], 4.2, HM); } p.l([-86, -6, -112, -14, -134, -4], 3, HM); p.d(82, -42, 3, PALE); for (let i = 0; i < 3; i++) p.l([-160 - i * 6, -40 + i * 22, -120 - i * 10, -41 + i * 22], 2.6, HM); },
  /* a paper cone of fries, one of them leaving */
  fries(p, t) { p.s([-44, -6, -44, -6, 44, -6, 44, -6, 22, 84, 22, 84, -22, 84, -22, 84], null, 4.4, HM); for (let i = 0; i < 6; i++) { const x = -36 + i * 13, h = 44 + (i * 29 % 34); p.l([x, -8, x - 3, -h, x - 3, -h, x + 8, -h - 2, x + 8, -h - 2, x + 11, -8], 3.4, HM); } const u = (t * 0.7) % 1; p.at(62 + u * 34, -44 - u * 34, 1, 0.9 + u, q => q.s([-5, -22, -5, -22, 5, -22, 5, -22, 5, 22, 5, 22, -5, 22, -5, 22], null, 3.2, HM)); p.l([-28, 18, 28, 18], 2.6, HM); },
  /* a wing, and who is under it */
  grey(p, t) { const b = Math.sin(t * 2.2) * 2; p.s([-122, 58, -106, 2 - b, -50, -46 - b, 24, -56 - b, 92, -24 - b, 118, 30, 120, 58], null, 5, HM); for (let i = 0; i < 5; i++) p.l([-84 + i * 38, 56, -78 + i * 36, 26, -58 + i * 30, -4 - b], 3.4, HM); p.o(0, 44, 27, 24, PALE, 0); p.l([-12, 40, -7, 44, -2, 40], 2.6, { c: '#77747c' }); p.l([5, 40, 10, 44, 15, 40], 2.6, { c: '#77747c' }); p.f([-2, 48, 6, 48, 2, 55], '#d9a78c'); p.l([-140, 62, 140, 62], 3.4, HM); },
};
export const PAGES = ['q_mitten', 'q_remi', 'q_colette', 'q_pique', 'q_pose', 'q_pistache', 'q_sol', 'q_lin', 'q_home'];

export function paint(g, id, t, w, h, o = {}) { const D = DRAW[id]; if (!D) return; const s = Math.min(w / 420, h / 316) * (o.k || 1), f = Math.floor(t * 8); g.save(); g.translate(w / 2, h / 2 + (o.dy || 0)); g.scale(s, s); ink(g, f, p => D.fn(p, Math.min(f / 8, o.cap ?? 1e9), o), o.halo !== false); g.restore(); }

// ---------------------------------------------------------------- over the street: at a quest's end
const css = document.createElement('style'); css.textContent = `
#qart{position:fixed;left:50%;top:43%;width:min(500px,72vw,86vh);aspect-ratio:4/3;transform:translate(-50%,-50%);z-index:9;pointer-events:none;opacity:0;transition:opacity .35s}
#qart.on{opacity:1}#qart canvas{width:100%;height:100%;display:block}
#qart .t{position:absolute;left:50%;top:98%;transform:translateX(-50%) rotate(-1.2deg);white-space:nowrap;font:italic 400 clamp(20px,3.4vh,30px)/1.1 var(--ek-serif,Georgia,serif);color:${INK};background:${CREAM};padding:7px 20px 9px;border-radius:3px 7px 4px 6px;filter:url(#mkink);opacity:0;transition:opacity .4s}
#qart.w .t{opacity:1}
#qthink{position:fixed;left:0;top:0;width:96px;height:96px;z-index:6;pointer-events:none;opacity:0;transition:opacity .25s;margin:-104px 0 0 6px}
#qthink canvas{width:100%;height:100%;display:block}
body.qcine #qart,body.nohud #qart{transition:opacity .35s}
@media (max-height:480px){#qart{top:40%;width:min(300px,60vw)}#qthink{width:72px;height:72px;margin-top:-80px}}
`; document.head.appendChild(css);
const mk = (id, html) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; document.body.appendChild(d); return d; };
const artEl = mk('qart', '<canvas width="840" height="630"></canvas><div class="t"></div>'), cv = artEl.querySelector('canvas');
const A = { id: '', t: 0, f: -1, res: null, len: 0, o: {} };
/* the drawing plays over the street and goes; words: a line said, written under it. Resolves when it is gone. X, Space or a click (skip) ends it early */
export function show(id, words, o = {}) { stop(); if (!DRAW[id]) return Promise.resolve(); Object.assign(A, { id, t: 0, f: -1, len: DRAW[id].dur + (o.hold ?? 1.6), o }); artEl.querySelector('.t').textContent = words || ''; artEl.classList.toggle('w', false); artEl.classList.add('on'); return new Promise(r => { A.res = r; }); }
export function stop() { if (!A.id) return; A.id = ''; artEl.classList.remove('on', 'w'); const r = A.res; A.res = null; if (r) r(); }
export const showing = () => A.id;

// ---------------------------------------------------------------- what she thinks: a small drawing over her head
const THINK = {
  mitten: (p, t, o) => p.at(-4, 30, 1.02, 0.1 * sin(t * 3), q => mitten(q, { rows: o.rows ?? 7 })),
  cold: (p, t) => { p.at(6, 6, 0.92, 0.12, q => hand(q, { cuff: RUST })); for (let i = 0; i < 3; i++) p.l([-6 + i * 20, -34 - 3 * sin(t * 9 + i), -1 + i * 20, -40, 4 + i * 20, -34 - 3 * sin(t * 9 + i), 9 + i * 20, -40], 2.2, { c: '#7fa2bd' }); p.at(-2, 48, 0.5, 0, () => {}); },
  sit: (p, t) => { p.at(8, 46, 0.78, 0, q => mikoSit(q, { eye: 'shut' })); },
  door: (p, t, o) => { const k = o.k ?? 1; p.s([-24, 42, -24, 42, -24, -42, -24, -42, 24, -42, 24, -42, 24, 42, 24, 42], k > 0.5 ? '#f3cf7d' : '#6f7a72', 3); if (k > 0.5) p.s([-24, 42, -24, 42, -24, -42, -24, -42, -4, -34, -4, -34, -4, 50, -4, 50], '#6f7a72', 2.8); else p.d(16, 4, 3, WARM); },
  ear: (p, t) => { p.at(-8, 14, 1.15, -0.1, q => mikoHead(q, { ear: 1, eye: 'shut' })); for (let i = 0; i < 2; i++) p.l([-44 - i * 9, -30 - i * 4, -52 - i * 9, -16, -44 - i * 9, 0 + i * 4], 2.4, { a: 0.4 + 0.6 * Math.abs(sin(t * 4 + i)) }); },
  stay: (p, t) => { p.at(0, 34, 0.9, 0, q => { for (const x of [-20, 20]) { q.o(x, -8, 13, 11, '#e9dcc8', 2.8); for (let i = -1; i < 2; i++) q.o(x + i * 11, -26 + Math.abs(i) * 4, 5, 6, '#e9dcc8', 2.4); } }); },
  eye: (p, t) => { p.s([-38, 0, -18, -20, 14, -21, 38, 0, 14, 19, -18, 19], '#fbf6ea', 3); p.o(0, -1, 13, 13, '#7a5a3c', 2.6); p.d(0, -1, 6); },
  lamp: (p, t) => { p.o(0, 0, 40, 40, GLOW, 0, { a: 0.8 }); p.s([-14, -20, 14, -20, 14, -20, 14, 20, 14, 20, -14, 20, -14, 20, -14, -20], '#fbe9ae', 3); p.s([0, -11, 6, 2, 0, 12, -6, 2], '#e88f3a', 2); p.l([-14, -22, 0, -38, 14, -22], 2.8); },
  gull: (p, t) => { p.at(0, 26, 0.86, 0, q => pigeon(q, { fill: '#fbfaf4', wing: '#c6ccd2' })); },
  two: (p, t) => { p.at(-17, 50, 0.7, 0, q => back(q, { coat: '#4a5a78', hair: '#4b382b' })); p.at(19, 50, 0.63, 0, q => back(q, { coat: RUST, hair: '#7a4e34', long: 1 })); },
  gone: (p, t) => { p.l([-30, 18, -16, 4, -2, 16, 12, 6, 30, 14], 2.6, { c: WOOL, a: 0.5 + 0.4 * sin(t * 5) }); p.l([-6, -30, 4, -40, 14, -30, 4, -14, 3, -8], 3); p.d(3, 0, 2.8); },
  warm: (p, t) => { for (let i = 0; i < 3; i++) p.l([-22 + i * 22, 30, -30 + i * 22 + 5 * sin(t * 4 + i), 10, -16 + i * 22, -8, -24 + i * 22 + 5 * sin(t * 4 + i), -30], 4, { c: '#d9813f' }); },
  bark: (p, t) => { p.at(-14, 12, 1.05, -0.12, q => mikoHead(q, { mouth: 1, eye: 'open', ear: 0.6 })); for (let i = 0; i < 3; i++) p.l([42, -8 + i * 12, 54 + 3 * sin(t * 12), -14 + i * 15], 2.8); },
  what: (p, t) => { p.l([-14, -20, -4, -36, 14, -32, 16, -14, 2, -2, 1, 10], 5); p.d(1, 24, 4.4); },
  heart: (p, t) => { p.s([0, 30, -30, 2, -28, -22, -12, -28, 0, -14, 0, -14, 12, -28, 28, -22, 30, 2, 0, 30], '#c4543a', 3); },
};
const thEl = mk('qthink', '<canvas width="192" height="192"></canvas>'), tc = thEl.querySelector('canvas');
const TH = { name: '', until: 0, t: 0, f: -1, o: {} };
/* s seconds of it (0: till the next one or think('')) */
export function think(name, s = 2.6, o = {}) { if (!name || !THINK[name]) { TH.name = ''; thEl.style.opacity = 0; return; } if (TH.name === name && TH.o.k === o.k) { TH.until = s ? TH.t + s : 1e9; return; } TH.name = name; TH.t = 0; TH.f = -1; TH.o = o; TH.until = s || 1e9; }
export const THOUGHTS = Object.keys(THINK);
export function paintThought(g, name, t, w, h, o = {}) { const s = w / 128, f = Math.floor(t * 8); g.save(); g.translate(w * 0.54, h * 0.46); g.scale(s, s); ink(g, f, p => THINK[name](p, f / 8, o), true); g.restore();
  g.save(); g.translate(w * 0.1, h * 0.92); g.scale(s, s); ink(g, f, p => { p.o(0, 0, 3, 2.8, CREAM, 2); p.o(9, -10, 4.6, 4.2, CREAM, 2.2); }, true); g.restore(); }

/* every frame (quests.js): dt seconds; at: where her head is on the screen [x, y] or null */
export function tick(dt, at) {
  if (A.id) { A.t += dt; const f = Math.floor(A.t * 8); if (f !== A.f) { A.f = f; const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); paint(g, A.id, A.t, cv.width, cv.height, A.o); if (A.t > 0.9) artEl.classList.toggle('w', !!artEl.querySelector('.t').textContent); } if (A.t > A.len) stop(); }
  if (TH.name) { TH.t += dt; if (TH.t > TH.until) { TH.name = ''; thEl.style.opacity = 0; } else { thEl.style.opacity = at ? 1 : 0; const f = Math.floor(TH.t * 8); if (at && f !== TH.f) { TH.f = f; const g = tc.getContext('2d'); g.clearRect(0, 0, 192, 192); paintThought(g, TH.name, TH.t, 192, 192, TH.o); } if (at) thEl.style.transform = `translate(${Math.min(innerWidth - 120, Math.max(4, at[0])).toFixed(0)}px,${Math.min(innerHeight - 10, Math.max(110, at[1])).toFixed(0)}px)`; } } }
