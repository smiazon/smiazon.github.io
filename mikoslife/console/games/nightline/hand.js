// NIGHTLINE: the look of the box, for every menu and the driving display. Three flat inks: a night, a moon and one pink road, and one round, even alphabet.
// Every shape takes a seed (what it is) and a boil number (which drawing of it): things move by turning over a new drawing 14 times a second.
export const PAPER = '#ffe9c2', INK = '#101440', RED = '#ff3d6e', TAPE = '#ffb489', PEN = '#2a3192', DEEP = '#0a0c2c', PLATE = '#1d2363', T2 = Math.PI * 2;
/** the alphabet: Futura where there is one, else the nearest round letters */
export const FACE = 'Futura, "Jost", "Century Gothic", "URW Gothic", "Avenir Next", "Trebuchet MS", sans-serif';
export const h1 = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const up = (t) => String(t).toUpperCase(), M = document.createElement('canvas').getContext('2d'), WID = new Map(), fnt = (size) => `800 ${size}px ${FACE}`, FIT = 0.92;
/** how wide a word comes out in capitals. size is like a font size: capitals are about 0.7 of it tall */
export function handW(t, size) { t = up(t); let w = WID.get(t); if (w === undefined) { M.font = fnt(100); w = M.measureText(t).width * FIT / 100; if (WID.size > 900) WID.clear(); WID.set(t, w); } return w * size; }
/** capitals, set flat. o: color, align, edge (a rim so it reads on a picture, or null) */
export function hand(x, text, px, y, size, o = {}) {
  const t = up(text), W = handW(t, size), x0 = o.align === 'center' ? px - W / 2 : o.align === 'right' ? px - W : px; x.save(); x.font = fnt(size * FIT); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const e = o.edge === undefined ? INK : o.edge; if (e) { x.lineJoin = 'round'; x.strokeStyle = e; x.lineWidth = Math.max(3, size * 0.13); x.strokeText(t, x0, y); } x.fillStyle = o.color || PAPER; x.fillText(t, x0, y); x.restore(); return W;
}
/** the outline of a plate: a stadium when it is low, a soft rectangle when it is tall */
export function tornPath(x0, y0, w, h, seed = 1, boil = 0, rough = 1, k = 1) { const p = new Path2D(); w = Math.max(1, w); h = Math.max(1, h); p.roundRect(x0, y0, w, h, Math.min(h * 0.3, w * 0.3, 15 * k)); return p; }
/** a flat plate */
export function torn(x, x0, y0, w, h, c = INK, o = {}) { const p = tornPath(x0, y0, w, h, 1, 0, 1, o.k || 1); x.fillStyle = c; x.fill(p); return p; }
/** a pill for a short word */
export function tape(x, cx, cy, w, h, rot = 0, c = TAPE) { x.fillStyle = c; x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); x.fill(); }
/** a flat round moon behind something */
export function spray(x, cx, cy, r, c, seed = 1, o = {}) { x.save(); x.globalAlpha *= o.a ?? 1; x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r * 0.82, 0, T2); x.fill(); x.restore(); }
/** the road: a thick pink line and the dashes down its middle, which run. at: how far they have run, in dashes */
export function road(x, path, lw, at = 0, o = {}) { x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; if (o.rim !== null) { x.strokeStyle = o.rim || INK; x.lineWidth = lw * 1.56; x.stroke(path); } x.strokeStyle = o.color || RED; x.lineWidth = lw; x.stroke(path); x.strokeStyle = o.dash || PAPER; x.lineWidth = lw * 0.125; const d = lw * 0.69, g = lw * 0.81; x.setLineDash([d, g]); x.lineDashOffset = -at * (d + g); x.stroke(path); x.restore(); }
/** a straight stretch of it */
export function scribble(x, x0, y, w, c, lw = 4, seed = 1, boil = 0) { const p = new Path2D(); p.moveTo(x0, y); p.lineTo(x0 + w, y); road(x, p, lw * 1.5, boil / 4, { rim: null, color: c === TAPE ? RED : c }); }
/** dashes that run round the inside of a plate: this is the one you are on */
export function lap(x, x0, y0, w, h, k, at = 0, c = PAPER) { const i = 4.2 * k; x.save(); x.strokeStyle = c; x.lineWidth = 2.1 * k; x.lineCap = 'round'; const d = 9 * k, g = 10 * k; x.setLineDash([d, g]); x.lineDashOffset = -at * (d + g); x.beginPath(); x.roundRect(x0 + i, y0 + i, Math.max(1, w - 2 * i), Math.max(1, h - 2 * i), Math.max(0, Math.min(h * 0.3, w * 0.3, 15 * k) - i)); x.stroke(); x.restore(); }
export function dots() {}
/** a cross made with two strokes */
export function cross(x, cx, cy, r, c, lw) { x.strokeStyle = c; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - r, cy - r); x.lineTo(cx + r, cy + r); x.moveTo(cx + r, cy - r); x.lineTo(cx - r, cy + r); x.stroke(); }
/** the little car from the box, seen from above. Points along a */
export function wee(x, cx, cy, l, a = 0, c = PAPER, g = INK) { x.save(); x.translate(cx, cy); x.rotate(a); const u = l / 52; x.fillStyle = c; x.beginPath(); x.roundRect(-26 * u, -12 * u, 52 * u, 24 * u, 9 * u); x.fill(); x.fillStyle = g; x.beginPath(); x.roundRect(-12 * u, -9 * u, 20 * u, 18 * u, 5 * u); x.fill(); x.restore(); }
