// NIGHTLINE: the drawn layer under every menu, in the look of the box. The page lays out the words, this puts flat plates, the pink road, the moon and the big letters beneath them.
// It redraws 14 times a second and never more, so the dashes run and the little car moves like something shot frame by frame while the car behind them turns at full speed.
import { G } from './g.js';
import { PAPER, INK, RED, TAPE, PLATE, hand, handW, torn, tape, road, lap, wee, cross } from './hand.js';
import { castCanvas, CW, CH, F } from './people.js';
import { FPS } from './grow.js';
const $ = (id) => document.getElementById(id); let cv, x, acc = 0, n = 0, shown = false, W = 0, H = 0, D = 1, U = 1; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const boil = (k = 2) => (calm ? 0 : Math.floor(n / k) % 4);
const box = (e) => { const r = e.getBoundingClientRect(); return [r.left * D, r.top * D, r.width * D, r.height * D]; };
/** how far the dashes have run */
const run = (k = 0.25) => (calm ? 0 : (n * k) % 1);
/** a plate under an element. The one you are on is pink, a little bigger, and dashes run round it */
function piece(e, c, o = {}) { const [a, b, w, h] = box(e); if (w < 2 || h < 2 || b > H || b + h < 0) return false; const on = e.classList.contains('focus'), g = ((o.grow ?? 0) + (on && !o.flat ? 0.18 : 0)) * U, k = U / 9; torn(x, a - g, b - g, w + 2 * g, h + 2 * g, on ? RED : c, { k }); if (on) lap(x, a - g, b - g, w + 2 * g, h + 2 * g, k * (h > 7 * U ? 1.25 : 0.8), run()); return on; }
/** the words of an element in the big letters, where the page would have put them */
function letter(e, o = {}) { const [a, b, w, h] = box(e); let size = parseFloat(getComputedStyle(e).fontSize) * D * (o.size || 1); const t = o.text || e.textContent, on = e.classList.contains('focus'), pad = (o.pad || 0) * U, max = (o.max ? o.max * U : w) - pad * 2, ww = handW(t, size); if (ww > max) size *= max / ww; hand(x, t, o.align === 'center' ? a + w / 2 : a + pad, o.at === 'b' ? b + h - pad - size * 0.06 : b + h / 2 + size * 0.34, size, { color: on ? INK : o.color || PAPER, edge: null, align: o.align }); return handW(t, size); }
const each = (s, q, f) => s.querySelectorAll(q).forEach((e, i) => { if (e.offsetParent !== null) f(e, i); });
/** somebody walking past, on twos */
function walker(col, px, y, h, dir = 1) { const c = castCanvas(), f = F.side + (calm ? 1 : Math.floor(n / 3) % 4); x.save(); x.translate(px, y); x.scale(dir, 1); x.rotate((Math.floor(n / 3) & 1 ? 0.03 : -0.03)); x.drawImage(c, col * CW, f * CH, CW, CH, -h / 4, -h, h / 2, h); x.restore(); }
/** the wall paint that grows and divides, printed in one ink */
let pr = null; const grow = (k, px, py, w, c = PEN2) => { if (!G.world || !G.world.colony) return; if (!pr) { pr = document.createElement('canvas'); pr.width = pr.height = 256; } const q = pr.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 256, 256); G.world.colony.draw(q, k, 128, 128, 256, 0, 1); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.86; q.fillStyle = c; q.fillRect(0, 0, 256, 256); q.globalAlpha = 1; x.drawImage(pr, px - w / 2, py - w / 2, w, w); }, PEN2 = '#3a43b4';
/** a road through points (curves, as x y in U from ox, oy) and the car that drives it */
function drive(ox, oy, lw, P, o = {}) { const p = new Path2D(), pt = []; let [cx, cy] = P[0]; p.moveTo(ox + cx * U, oy + cy * U); for (const c of P.slice(1)) { const [a, b, d, e, f, g] = c; p.bezierCurveTo(ox + a * U, oy + b * U, ox + d * U, oy + e * U, ox + f * U, oy + g * U); for (let i = 1; i <= 24; i++) { const t = i / 24, u = 1 - t; pt.push([u * u * u * cx + 3 * u * u * t * a + 3 * u * t * t * d + t * t * t * f, u * u * u * cy + 3 * u * u * t * b + 3 * u * t * t * e + t * t * t * g]); } cx = f; cy = g; }
  road(x, p, lw * U, run(0.12), { rim: o.rim }); if (o.car === false) return; const L = [0]; for (let i = 1; i < pt.length; i++) L.push(L[i - 1] + Math.hypot(pt[i][0] - pt[i - 1][0], pt[i][1] - pt[i - 1][1])); const all = L[L.length - 1], s = calm ? all * 0.4 : (n * 0.55) % (all + 14); let i = 1; while (i < L.length - 1 && L[i] < s) i++; if (s < all) { const k = (s - L[i - 1]) / Math.max(0.001, L[i] - L[i - 1]), A = pt[i - 1], B = pt[i]; wee(x, ox + (A[0] + (B[0] - A[0]) * k) * U, oy + (A[1] + (B[1] - A[1]) * k) * U, lw * 1.7 * U, Math.atan2(B[1] - A[1], B[0] - A[0])); } }
const moon = (px, py, r) => { x.fillStyle = PAPER; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }, night = (a) => { x.fillStyle = `rgba(16,20,64,${a})`; x.fillRect(0, 0, W, H); };

const DRAW = {
  home(s) {
    // the box, laid on its side: the road is the edge of the night, then it goes once round the moon
    x.fillStyle = INK; x.fillRect(0, 0, W, 18.2 * U); const R = W / U; grow(2, W - 33 * U, 8 * U, 11 * U); moon(W - 14 * U, 9.4 * U, 6 * U);
    { const w = Math.min(56 * U, W - 40 * U), size = w / handW('NIGHTLINE', 1); hand(x, 'NIGHTLINE', 3.4 * U, 13.2 * U, size, { edge: null }); }
    drive(0, 0, 2.4, [[-6, 18.2], [R * 0.2, 18.2, R * 0.45, 18.2, R - 31, 18.2], [R - 17, 18.2, R - 4.6, 18.8, R - 4.4, 9.8], [R - 4.2, 2.6, R - 10.5, 1.6, R - 15.5, 2], [R - 23, 2.7, R - 24, 10.6, R - 17.6, 11.6]]);
    { const span = W + 30 * U, p = calm ? W * 0.75 : (n * 0.42 * U) % span - 15 * U, col = [0, 2, 8, 12, 14, 9][Math.floor(n * 0.42 * U / span) % 6]; walker(col, p, H + 0.6 * U, 15 * U); }
    each(s, '.tile', (e, i) => { piece(e, i ? PLATE : PAPER); letter(e, { at: 'b', pad: 1.7, color: i ? PAPER : INK }); }); each(s, '.small button', (e) => piece(e, INK));
  },
  setup(s) { night(0.95); each(s, 'h1', (e) => { const w = letter(e), [a, b, , h] = box(e), p = new Path2D(); p.moveTo(a + w + 3 * U, b + h * 0.52); p.lineTo(W + 4 * U, b + h * 0.52); road(x, p, 1.9 * U, run(0.12), { rim: null }); if (!calm) { const l = W - a - w + 4 * U; wee(x, a + w + 3 * U + (n * 0.6 * U) % l, b + h * 0.52, 3.3 * U); } }); each(s, '.card', (e) => piece(e, e.classList.contains('on') ? PAPER : PLATE)); each(s, '.row', (e) => piece(e, PLATE, { flat: 1 })); each(s, '.go', (e) => { piece(e, PAPER); letter(e, { align: 'center', color: INK }); }); each(s, '.rgt canvas', (e) => { const [a, b, w, h] = box(e); torn(x, a, b, w, h, PLATE, { k: U / 9 }); }); },
  garage(s) { each(s, '.gl h1', (e) => { const [a, b, w, h] = box(e), size = parseFloat(getComputedStyle(e).fontSize) * D, l = Math.min(w, handW(e.textContent, size)); torn(x, a - 1.4 * U, b - 0.9 * U, l + 2.8 * U, h + 1.8 * U, INK, { k: U / 9 }); letter(e); }); each(s, '.gr', (e) => piece(e, INK, { grow: 0.6, flat: 1 })); each(s, '.tabs .on', (e) => { const [a, b, w, h] = box(e); tape(x, a + w / 2, b + h / 2, w - 0.2 * U, h - 0.9 * U, 0, PAPER); }); each(s, '.row.focus', (e) => piece(e, RED, { flat: 1 })); each(s, '.backb', (e) => piece(e, INK)); },
  options(s) { night(0.95); const cx = W - 21 * U, cy = H * 0.42; grow(6, W - 36 * U, H * 0.8, 15 * U); moon(cx, cy, 10 * U); drive(cx, cy, 3.4, [[24, 26], [8, 25, -19, 22, -17.5, 5], [-16, -10, -6, -16, 3, -14.5], [16, -12, 17, 5, 5, 6]]); each(s, 'h1', (e) => letter(e)); each(s, '.row', (e) => piece(e, PLATE)); },
  pause(s) { night(0.35); each(s, '.panel', (e) => piece(e, INK, { grow: 1, flat: 1 })); each(s, 'h1', (e) => letter(e)); each(s, '.list .row', (e) => piece(e, PLATE)); },
  results(s) { const S = G.session, won = S && S.me && (S.crew && S.crew.type === 'trial' ? S.results && S.results.won : S.me.place === 1); each(s, '.panel', (e) => { const [a, b, w] = box(e); if (won) { moon(a + w + 3 * U, b + 6 * U, 9 * U); const p = new Path2D(); p.arc(a + w + 3 * U, b + 6 * U, 11.6 * U, Math.PI, Math.PI * 2.75); road(x, p, 2.4 * U, run(0.12)); } piece(e, INK, { grow: 1, flat: 1 }); }); each(s, 'h1', (e) => letter(e, { color: won ? RED : PAPER })); each(s, 'tr.me', (e) => { const [a, b, w, h] = box(e); torn(x, a - 0.6 * U, b, w + 1.2 * U, h, PAPER, { k: U / 9 }); }); each(s, '.two .row', (e) => piece(e, PLATE)); if (won) for (const [i, c] of [[0, 15], [1, 6], [2, 2]]) { x.drawImage(castCanvas(), c * CW, (Math.floor(n / 4) + i & 1 ? F.wave : F.front) * CH, CW, CH, W - (30 - i * 9) * U, H - 25 * U + (Math.floor(n / 3) + i & 1) * U, 13 * U, 26 * U); } },
  ending(s) { each(s, '#endLines', (e) => { const o = +getComputedStyle(e).opacity; if (!e.textContent || o < 0.02) return; const [a, b, w, h] = box(e); x.globalAlpha = o; torn(x, a - 2 * U, b - 1.1 * U, w + 4 * U, h + 2.2 * U, PAPER, { k: U / 9 }); x.globalAlpha = 1; }); },
};
/** call every frame. Draws only when a new drawing is due */
export function punk(dt) {
  if (!cv) { cv = $('art'); x = cv.getContext('2d'); } const s = document.querySelector('.screen.on'); if (!s) { if (shown) { x.clearRect(0, 0, cv.width, cv.height); shown = false; } return; }
  const f = ui && ui.menu && ui.menu.it && ui.menu.it.el; acc += dt; const now = s.id !== punk.id || f !== punk.f; if (acc < 1 / FPS && !now) return; acc = now ? 0 : Math.min(acc - 1 / FPS, 1 / FPS); punk.id = s.id; punk.f = f; if (!now) n++; if (!now && G.world && G.world.colony && s.id !== 'results' && s.id !== 'ending') G.world.colony.update(1 / FPS);
  D = Math.min(1.5, devicePixelRatio || 1); const w = Math.round(innerWidth * D), h = Math.round(innerHeight * D); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } W = w; H = h; U = Math.min(w / 100, h / 56.25); x.clearRect(0, 0, W, H); shown = true; (DRAW[s.id] || DRAW.ending)(s);
}
let ui = null; export const punkMenu = (u) => (ui = u);
export { cross };
