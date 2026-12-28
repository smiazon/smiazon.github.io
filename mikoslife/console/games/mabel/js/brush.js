// The hand that draws everything: gouache shapes with a loose pencil line on top, redrawn 8 times a second (B.k),
// and the colour mixer that can wash any colour out to grey (B.sat). All on one 2D canvas, js/paper.js adds paper and paint.
export const B = { g: null, k: 0, sat: 1, i: 0, px: 1 };
const H = new Float32Array(4096); { let s = 7919; for (let i = 0; i < 4096; i++) { s = (s * 48271) % 2147483647; H[i] = s / 1073741823.5 - 1; } }
export const n = () => H[(B.i++ + B.k * 97) & 4095];           // boils
export const h = (i) => H[(i * 31 + 5) & 4095];                // stays put
export const seed = (i) => { B.i = i * 131; };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// ---- colour -------------------------------------------------------------------------------------------------------------
export const K = {
  paper: '#ece6da', ink: '#2b2935', pencil: '#4a4650', night: '#2f3350',
  gold: '#eaa928', goldD: '#c17c1b', goldL: '#f6cf6d', blue: '#2f73a8', blueD: '#1f4d7a', blueL: '#8dbbd3',
  green: '#5d8f4c', greenD: '#3b6640', greenL: '#a9c564', coral: '#e8846f', coralD: '#c45f52', pink: '#f1b9a8', red: '#cf2a22', redD: '#96191c',
  skinM: '#f2c7a4', skinMd: '#dd9f7c', skinT: '#8c5637', skinTd: '#683c28', hairM: '#292838', hairT: '#241c1f',
  wall: '#ecd3bd', wallD: '#d9b49c', sage: '#a8b894', sageD: '#849874', wood: '#bd8450', woodD: '#8f5c37', woodL: '#d9ab74', floor: '#c98f62',
  cream: '#f7efdd', white: '#fbf8ef', tile: '#d8e2d8', steel: '#a9b3b8', steelD: '#78848c', plum: '#7a4f74', plumL: '#b48aa8', sky: '#a9d0dc', dusk: '#e79a7c',
};
const mem = new Map();
export function c(hex, a = 1) {
  const s = Math.round(clamp(B.sat) * 24), key = hex + s + '|' + a; let v = mem.get(key); if (v) return v;
  let r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  const y = clamp(((.3 * r + .59 * g + .11 * b) / 255 - .55) * 1.28 + .6), t = .07 + .93 * s / 24, G = [62 + 172 * y, 62 + 168 * y, 69 + 155 * y];
  r = lerp(G[0], r, t); g = lerp(G[1], g, t); b = lerp(G[2], b, t); v = `rgba(${r | 0},${g | 0},${b | 0},${a})`; if (mem.size > 6000) mem.clear(); mem.set(key, v); return v;
}
const hexMix = new Map();
export function mix(a, b, t) { const q = Math.round(t * 20), key = a + b + q; let v = hexMix.get(key); if (v) return v; t = q / 20; v = '#'; for (let i = 1; i < 7; i += 2) v += (Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)) + 256).toString(16).slice(1); hexMix.set(key, v); return v; }
export function withSat(s, fn) { const o = B.sat; B.sat = s; fn(); B.sat = o; }

// ---- paths --------------------------------------------------------------------------------------------------------------
// smooth closed path through flat points [x,y,x,y..]; a point given twice makes a corner
const X = new Float32Array(600), Y = new Float32Array(600);
function load(p, w) { const m = p.length >> 1; for (let i = 0; i < m; i++) { X[i] = p[i * 2]; Y[i] = p[i * 2 + 1]; if (w) { X[i] += n() * w; Y[i] += n() * w; } } return m; }
function trace(m, closed) {
  const g = B.g; g.beginPath(); g.moveTo(X[0], Y[0]); const L = closed ? m : m - 1;
  for (let i = 0; i < L; i++) {
    const a = closed ? (i + m - 1) % m : Math.max(0, i - 1), b = i, d = closed ? (i + 1) % m : i + 1, e = closed ? (i + 2) % m : Math.min(m - 1, i + 2);
    g.bezierCurveTo(X[b] + (X[d] - X[a]) / 6, Y[b] + (Y[d] - Y[a]) / 6, X[d] - (X[e] - X[b]) / 6, Y[d] - (Y[e] - Y[b]) / 6, X[d], Y[d]);
  }
  if (closed) g.closePath();
}
let grain = null; const pats = new Map();
function pattern(col) {   // a pencil: colour broken by the tooth of the paper
  let p = pats.get(col); if (p) return p;
  if (!grain) { grain = document.createElement('canvas'); grain.width = grain.height = 128; const g = grain.getContext('2d'), d = g.createImageData(128, 128); for (let i = 0; i < 128 * 128; i++) { const v = .5 + .5 * h(i * 7 + (i >> 7) * 3); d.data[i * 4 + 3] = v < .16 ? 30 : 150 + 105 * v; } g.putImageData(d, 0, 0); }
  const q = document.createElement('canvas'); q.width = q.height = 128; const g = q.getContext('2d'); g.drawImage(grain, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 128, 128);
  p = B.g.createPattern(q, 'repeat'); if (pats.size > 160) pats.clear(); pats.set(col, p); return p;
}
const D1 = [160, 5, 90, 3], D2 = [60, 26, 110, 40];
// the pencil goes round the shape a hair off the paint, twice in places, like somebody looking at the model and not at the page
function outline(col, w, twice = true) {
  const g = B.g; g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = pattern(c(col)); g.lineWidth = w; g.translate(n() * .7 + .5, n() * .7 - .4); g.setLineDash(D1); g.lineDashOffset = n() * 60; g.stroke();
  if (twice) { g.lineWidth = w * .55; g.translate(n() * 1.1 - 1, n() * 1.1 + .8); g.setLineDash(D2); g.lineDashOffset = n() * 140; g.stroke(); } g.restore();
}
export function blob(p, fill, line, w = 1.8, wob = .7) { const m = load(p, wob); trace(m, true); if (fill) { B.g.fillStyle = c(fill); B.g.fill(); } if (line) outline(line, w); }
export function poly(p, fill, line, w = 1.8, wob = .8) { const m = load(p, wob), g = B.g; g.beginPath(); g.moveTo(X[0], Y[0]); for (let i = 1; i < m; i++) g.lineTo(X[i], Y[i]); g.closePath(); if (fill) { g.fillStyle = c(fill); g.fill(); } if (line) outline(line, w); }
export function box(x, y, w, hh, fill, line, lw, r = 0) { if (r) { const g = B.g, q = Math.min(r, w / 2, hh / 2), X1 = x + w, Y1 = y + hh, u = n() * .6, v = n() * .6; g.beginPath(); g.moveTo(x + q, y); g.quadraticCurveTo(x + w / 2, y + u, X1 - q, y); g.quadraticCurveTo(X1, y, X1, y + q); g.quadraticCurveTo(X1 + v, y + hh / 2, X1, Y1 - q); g.quadraticCurveTo(X1, Y1, X1 - q, Y1); g.quadraticCurveTo(x + w / 2, Y1 + v, x + q, Y1); g.quadraticCurveTo(x, Y1, x, Y1 - q); g.quadraticCurveTo(x + u, y + hh / 2, x, y + q); g.quadraticCurveTo(x, y, x + q, y); g.closePath(); if (fill) { g.fillStyle = c(fill); g.fill(); } if (line) outline(line, lw || 1.8); } else poly([x, y, x + w, y, x + w, y + hh, x, y + hh], fill, line, lw); }
export function ell(x, y, rx, ry, fill, line, w = 1.8, rot = 0) { const g = B.g; g.beginPath(); g.ellipse(x + n() * .5, y + n() * .5, Math.max(.1, rx + n() * .4), Math.max(.1, ry + n() * .4), rot, 0, 6.2832); if (fill) { g.fillStyle = c(fill); g.fill(); } if (line) outline(line, w); }
export function dot(x, y, r, fill, a = 1) { const g = B.g; g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, 6.2832); g.fillStyle = c(fill, a); g.fill(); }
export function line(p, col = K.pencil, w = 1.8, wob = .6, closed = false) { const m = load(p, wob); trace(m, closed); const g = B.g; g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = pattern(c(col)); g.lineWidth = w; g.stroke(); g.restore(); }
export function brush(p, col, w, a = 1) { const m = load(p, .4); trace(m, false); const g = B.g; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c(col, a); g.lineWidth = w; g.stroke(); }
// a stroke that swells and thins: centre points and widths, as one filled shape (limbs, hair, stems, steam)
const RX = new Float32Array(64), RY = new Float32Array(64), out = [];
export function rib(p, ws, fill, ln, lw = 1.8, wob = .5, caps = 1) {
  const m = p.length >> 1, S = m < 3 ? 2 : (m - 1) * 3, g = B.g; let q = 0;
  for (let i = 0; i <= S; i++) { const u = i / S * (m - 1), j = Math.min(m - 2, u | 0), t = u - j, a = Math.max(0, j - 1), d = Math.min(m - 1, j + 2), t2 = t * t, t3 = t2 * t;
    const f = (k) => .5 * (2 * p[j * 2 + k] + (p[j * 2 + 2 + k] - p[a * 2 + k]) * t + (2 * p[a * 2 + k] - 5 * p[j * 2 + k] + 4 * p[j * 2 + 2 + k] - p[d * 2 + k]) * t2 + (3 * p[j * 2 + k] - p[a * 2 + k] - 3 * p[j * 2 + 2 + k] + p[d * 2 + k]) * t3);
    RX[q] = f(0); RY[q++] = f(1); }
  out.length = 0; const W = (i) => { const u = i / S * (ws.length - 1), j = Math.min(ws.length - 2, u | 0); return lerp(ws[j], ws[j + 1], smooth(u - j)); };
  for (let s = 1; s >= -1; s -= 2) for (let e = 0; e <= S; e++) { const i = s > 0 ? e : S - e, a = Math.max(0, i - 1), b = Math.min(S, i + 1), dx = RX[b] - RX[a], dy = RY[b] - RY[a], l = Math.hypot(dx, dy) || 1, w = W(i) / 2 * s;
    out.push(RX[i] - dy / l * w, RY[i] + dx / l * w); if (caps && ((s > 0 && i === S) || (s < 0 && i === 0))) { const k = s * W(i) * .42 * caps; out.push(RX[i] + dx / l * k, RY[i] + dy / l * k); } }
  blob(out, fill, ln, lw, wob);
}
export function hatch(x, y, w, hh, ang, m, col = K.pencil, lw = 1.2) { const cs = Math.cos(ang), sn = Math.sin(ang); for (let i = 0; i < m; i++) { const t = (i + .5) / m, l = .5 + .3 * n(), cx = x + w * t, cy = y + hh * (.5 + .1 * n()); line([cx - cs * hh * l, cy - sn * hh * l, cx + cs * hh * l, cy + sn * hh * l], col, lw, .8); } }
// a big flat brush over a surface: the paint, then the strokes you can still see in it (use inside cels, it is not cheap)
export function wash(x, y, w, hh, col, o = {}) {
  const g = B.g, m = o.n ?? 14, dir = o.v ? 1 : 0, L = o.l || mix(col, '#ffffff', .35), D = o.d || mix(col, '#5a4a60', .28); poly([x, y, x + w, y, x + w, y + hh, x, y + hh], col, null, 0, o.edge ?? 1.5); g.save(); g.beginPath(); g.rect(x, y, w, hh); g.clip(); g.lineCap = 'round';
  for (let i = 0; i < m; i++) { const u = .5 + .5 * h(i * 3 + (x | 0)), v = .5 + .5 * h(i * 5 + (y | 0) + 2), l = .18 + .32 * Math.abs(h(i * 7)), t = (dir ? w : hh) / m * (.7 + 1.1 * Math.abs(h(i * 11 + 3))); g.strokeStyle = c(i & 1 ? L : D, .09 + .10 * Math.abs(h(i * 13))); g.lineWidth = t; g.beginPath();
    if (dir) { const X0 = x + w * u, Y0 = y + hh * (v - l); g.moveTo(X0, Y0); g.quadraticCurveTo(X0 + h(i) * 9, y + hh * v, X0 + h(i + 9) * 6, Y0 + hh * l * 2); } else { const Y0 = y + hh * u, X0 = x + w * (v - l); g.moveTo(X0, Y0); g.quadraticCurveTo(x + w * v, Y0 + h(i) * 9, X0 + w * l * 2, Y0 + h(i + 9) * 6); } g.stroke(); }
  g.restore();
}
export function glow(x, y, r, col, a = .5) { const g = B.g, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c(col, a)); q.addColorStop(.55, c(col, a * .42)); q.addColorStop(1, c(col, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
export function at(x, y, rot, s, fn, sy) { const g = B.g; g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (s !== 1) g.scale(s, sy ?? Math.abs(s)); fn(g); g.restore(); }
export function clipBlob(p) { const m = load(p, 0); trace(m, true); B.g.clip(); }

// ---- cels: a painting that does not move is painted once and kept -----------------------------------------------------
const cels = new Map();
export function cel(id, sig, x, y, w, hh, fn, dx = 0) {
  let q = cels.get(id); const s = B.px, W = Math.ceil(w * s), Hh = Math.ceil(hh * s), key = sig + '|' + W + '|' + (Math.round(B.sat * 40) / 40);
  if (!q) { if (cels.size > 44) { const k = cels.keys().next().value; cels.get(k).cv.width = 0; cels.delete(k); } q = { cv: document.createElement('canvas'), key: '' }; q.g = q.cv.getContext('2d'); } else cels.delete(id); cels.set(id, q);
  if (q.key !== key) { q.key = key; if (q.cv.width !== W || q.cv.height !== Hh) { q.cv.width = W; q.cv.height = Hh; } else { q.g.setTransform(1, 0, 0, 1, 0, 0); q.g.clearRect(0, 0, W, Hh); } const o = B.g, k = B.k, i = B.i; q.g.setTransform(s, 0, 0, s, -x * s, -y * s); B.g = q.g; B.k = 0; seed(1); fn(); B.g = o; B.k = k; B.i = i; }
  B.g.drawImage(q.cv, x + dx, y, W / s, Hh / s);
}
export const celCount = () => cels.size;
export const clearCels = () => { cels.forEach((q) => { q.cv.width = 0; }); cels.clear(); };

// ---- colour that bleeds into things one at a time ------------------------------------------------------------------------
export const T = { base: 0, o: {} };
const lev = (v) => clamp(T.base + (1 - T.base) * v);
export function bleed(id, to = 1, dur = 1.6) { const o = T.o[id] || (T.o[id] = { a: 0, b: 0, t: 1, d: 1 }); if (o.b === to && o.t >= 0) return false; o.a = lerp(o.a, o.b, o.t >= 1 ? 1 : 0); o.b = to; o.t = 0; o.d = dur; return true; }
export const has = (id) => (T.o[id]?.b || 0) > .5;
export const stepBleed = (dt) => { for (const k in T.o) { const o = T.o[k]; if (o.t < 1) o.t = Math.min(1, o.t + dt / o.d); } };
export const sigOf = (...ids) => { let s = (Math.round(T.base * 40) / 40).toFixed(3); for (const i of ids) { const o = T.o[i]; s += o ? '|' + o.b + ':' + (o.t * 12 | 0) : '|'; } return s; };
export function tint(id, x, y, r, fn) {
  const o = T.o[id], s = B.sat, top = (v) => Math.max(0, lev(v)) ; if (!o || o.t >= 1 || o.a === o.b) { B.sat = top(o ? o.b : 0); const i0 = B.i; fn(); B.sat = s; return; }
  const i0 = B.i; B.sat = top(o.a); fn(); B.i = i0; const g = B.g, R = r * 1.25 * Math.pow(o.t, .7) + 2, p = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, q = R * (1 + .16 * h(i * 3 + (r | 0)) + .07 * Math.sin(o.t * 9 + i * 2)); p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.save(); const m = load(p, 0); trace(m, true); g.clip(); B.sat = top(o.b); fn(); g.restore(); B.sat = s;
}
