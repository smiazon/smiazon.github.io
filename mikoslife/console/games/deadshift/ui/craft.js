// DEAD SHIFT — the craft table: felt, card, wood and tin made on small canvases, and everything the menus and the HUD draw with them.
// The look has one rule: anything on screen could have been cut, glued or struck by hand and put in front of the same camera as the set.
import { LETTERS } from './letters.js';
import { glyph } from '../world.js';

const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const INK = '#21140b', CREAM = '#f6ead0', RED = '#b8321f', GOLD = '#e8a62c', NIGHT = '#1b2733', KRAFT = '#c79a66';
export const num = (n) => Math.round(n).toLocaleString('en-US');

// ------------------------------------------------------------ surfaces
/** wool felt: thousands of short crossed hairs */
function felt(col, seed, S = 256) {
  const c = canvas(S, S), x = c.getContext('2d'), r = rnd(seed); x.fillStyle = col; x.fillRect(0, 0, S, S); x.lineCap = 'round';
  for (let i = 0; i < 3000; i++) {
    const a = r() * 6.28, l = 3 + r() * 9, px = r() * S, py = r() * S, b = (r() - 0.5) * 6; x.strokeStyle = r() < 0.5 ? `rgba(255,246,226,${0.03 + r() * 0.07})` : `rgba(12,4,0,${0.04 + r() * 0.1})`; x.lineWidth = 0.6 + r() * 0.8;
    for (const ox of px < 14 ? [0, S] : px > S - 14 ? [0, -S] : [0]) for (const oy of py < 14 ? [0, S] : py > S - 14 ? [0, -S] : [0]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + Math.cos(a) * l / 2 + b, py + oy + Math.sin(a) * l / 2 + b, px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); }
  }
  return c;
}
/** card: flecks and short fibres */
function card(col, seed, S = 256, k = 1) {
  const c = canvas(S, S), x = c.getContext('2d'), r = rnd(seed); x.fillStyle = col; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 1500; i++) { x.fillStyle = r() < 0.55 ? `rgba(70,38,10,${(0.03 + r() * 0.11) * k})` : `rgba(255,248,228,${(0.05 + r() * 0.15) * k})`; const w = r() < 0.2 ? 3 + r() * 7 : 1 + r() * 1.4; x.fillRect(r() * S, r() * S, w, 0.8 + r() * 0.8); }
  return c;
}
/** a planed stick: long grain that wanders a little */
function wood(seed, W = 640, H = 96) {
  const c = canvas(W, H), x = c.getContext('2d'), r = rnd(seed); x.fillStyle = '#dbb780'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 74; i++) { const y = r() * H, a = 1 + r() * 3.5, p = r() * 6, f = 1 + Math.floor(r() * 2); x.strokeStyle = r() < 0.7 ? `rgba(122,72,24,${0.05 + r() * 0.2})` : `rgba(255,240,205,${0.08 + r() * 0.2})`; x.lineWidth = 0.6 + r() * 2; x.beginPath(); for (let q = 0; q <= W; q += 16) x.lineTo(q, y + Math.sin(q / W * 6.283 * f + p) * a); x.stroke(); }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(86,46,12,${0.1 + r() * 0.2})`; x.fillRect(r() * W, r() * H, 4 + r() * 14, 1); }
  return c;
}
/** a rolled tin lid: fine lines and a few dents */
function tin(seed, S = 256) {
  const c = canvas(S, S), x = c.getContext('2d'), r = rnd(seed); x.fillStyle = '#98a2a0'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) { x.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.12})` : `rgba(20,30,32,${r() * 0.12})`; x.fillRect(0, r() * S, S, 0.6 + r()); }
  for (let i = 0; i < 26; i++) { const px = r() * S, py = r() * S, q = 2 + r() * 7; x.fillStyle = 'rgba(25,34,36,.13)'; x.beginPath(); x.ellipse(px, py, q, q * 0.6, r() * 3, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(px + 1, py + 1.5, q * 0.8, q * 0.4, r() * 3, 0, 7); x.fill(); }
  return c;
}
export const CLOTH = {};
const PAT = new Map();
const paint = (x, name) => { let m = PAT.get(x); if (!m) PAT.set(x, m = {}); return m[name] || (m[name] = x.createPattern(CLOTH[name], 'repeat')); };

// ------------------------------------------------------------ one piece on top of another
const trace = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
/** the same outline a little further in, for the thread to follow */
function inset(pts, d) {
  const n = pts.length, area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), k = area > 0 ? d : -d;
  return pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, n1 = [-u[1] / lu, u[0] / lu], n2 = [-v[1] / lv, v[0] / lv], m = [n1[0] + n2[0], n1[1] + n2[1]], q = Math.max(0.5, (m[0] * m[0] + m[1] * m[1]) / 2); return [p[0] + m[0] / q * k, p[1] + m[1] / q * k]; });
}
function stitch(x, pts, w, col) { x.lineCap = 'round'; x.lineJoin = 'round'; x.setLineDash([w * 3, w * 2.6]); x.lineWidth = w * 1.7; x.strokeStyle = 'rgba(0,0,0,.34)'; x.save(); x.translate(w * 0.3, w * 0.55); trace(x, pts); x.stroke(); x.restore(); x.lineWidth = w; x.strokeStyle = col; trace(x, pts); x.stroke(); x.setLineDash([]); }
/** a cut piece with a thickness, a shadow and maybe a seam. holes: further outlines */
export function piece(x, pts, fill, { holes = [], deep = 5, side = '#5d150c', shade = 0.4, seam = 0, thread = CREAM, in: far = seam * 3.4 } = {}) {
  const all = [pts, ...holes], P = () => { x.beginPath(); for (const c of all) { c.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); } };
  x.save(); x.lineJoin = 'round'; if (shade) { x.save(); x.translate(deep * 1.5, deep * 2.3); x.fillStyle = `rgba(0,0,0,${shade})`; P(); x.fill('evenodd'); x.restore(); }
  x.fillStyle = side; for (let k = Math.ceil(deep); k > 0; k--) { x.save(); x.translate(k * 0.4, k); P(); x.fill('evenodd'); x.restore(); }
  P(); x.fillStyle = CLOTH[fill] ? paint(x, fill) : fill; x.fill('evenodd');
  x.save(); P(); x.clip('evenodd'); x.lineWidth = Math.max(2, deep * 0.6); x.strokeStyle = 'rgba(255,240,214,.34)'; x.translate(deep * 0.12, deep * 0.24); P(); x.stroke(); x.restore();
  if (seam) { stitch(x, inset(pts, far), seam, thread); }
  x.restore();
}
const box = (x, y, w, h, q = 0, s = 1) => { const r = rnd(Math.floor(x * 7 + y * 13 + w * 3 + s) + 11), j = () => (r() - 0.5) * 2 * q; return [[x + j(), y + j()], [x + w + j(), y + j()], [x + w + j(), y + h + j()], [x + j(), y + h + j()]]; };
const round = (cx, cy, rx, ry = rx, n = 26, a0 = 0, q = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2, k = 1 + Math.sin(i * 5.7) * q; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });

// ------------------------------------------------------------ titles in stitched felt
/** words as felt letters. h: how tall, in rem. two threads can hold them up */
export function feltText(text, h = 4, { fill = 'red', side = '#5d150c', thread = CREAM, seam = true, wobble = 1, cls = '', room = innerWidth * 0.84, hang = false } = {}) {
  const el = document.createElement('div'); el.className = 'felt ' + cls; el.setAttribute('role', 'heading'); el.setAttribute('aria-label', text);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, dpr = Math.min(2, devicePixelRatio || 1), wide = [...text].reduce((s, ch) => s + ((LETTERS[ch] || LETTERS[ch.toUpperCase()])?.[0] || 2.8), 0) / 10; h = Math.min(h, room / rem / wide); const u = h * rem * dpr / 10, r = rnd(text.length * 97 + text.charCodeAt(0) + 5), pad = 1.3 * u;
  [...text].forEach((ch, i) => {
    const L = LETTERS[ch] || LETTERS[ch.toUpperCase()]; if (!L) { const g = document.createElement('i'); g.className = 'gap'; g.style.width = `${h * 0.28}rem`; el.appendChild(g); return; }
    const w = L[0] * u, c = canvas(w + pad * 2, 10 * u + pad * 2.4), x = c.getContext('2d'), map = L[1].map((o) => o.map(([a, b]) => [pad + a * u, pad + (10 - b) * u]));
    const outer = map[0]; piece(x, outer, fill, { holes: map.slice(1), deep: Math.max(2, u * 0.42), side, seam: seam ? Math.max(1, u * 0.13) : 0, thread, in: u * 0.55 });
    c.style.width = `${c.width / dpr / rem}rem`; c.style.margin = `${-pad / dpr / rem}rem ${-pad / dpr / rem}rem ${-pad * 1.4 / dpr / rem}rem`; const s = document.createElement('span'); s.style.setProperty('--r', `${((r() - 0.5) * 5 * wobble).toFixed(1)}deg`); s.style.setProperty('--y', `${((r() - 0.5) * 0.035 * h * wobble).toFixed(2)}rem`); s.style.setProperty('--d', `${(-r() * 0.5).toFixed(2)}s`); s.style.setProperty('--i', i); s.appendChild(c); el.appendChild(s);
    if (hang && (i === 0 || i === text.length - 1)) { // a thread sewn into the top of the first and the last letter, wherever that letter is highest
      const top = Math.max(...outer.map((p, k) => L[1][0][k][1])), at = L[1][0].filter((p) => p[1] > top - 0.8).map((p) => p[0]), k = document.createElement('u'), X = at.reduce((a, b) => a + b, 0) / at.length; k.className = 'cord'; k.style.left = `${X * u / dpr / rem}rem`; k.style.bottom = `${(top - 0.9) * u / dpr / rem}rem`; s.appendChild(k);
    }
  });
  return el;
}

// ------------------------------------------------------------ small things
/** the money of the place: a tin token with a bird stamped on it. for text */
export const BUTTON = '<svg class="btnic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3.6 21.6 7.4 22.8 16.4 16.6 23.4 8 22.6 2.8 15.6 5 7Z" fill="#6d3f08"/><path d="M12 1.6 20.4 5.4 21.8 14.4 15.4 21.4 7 20.8 1.8 13.6 4 5Z" fill="#e8a62c"/><path d="M12 4.2 18.4 7 19.4 13.8 14.6 19 8.2 18.6 4.4 13.2 6 6.8Z" fill="#f2bd52"/><path d="M5.8 11.2 10 10.6 13.6 6.6 14.2 10.4 18.4 9.2 15.2 13.4 11.6 15.4 12.4 17.8 9.2 15.2Z" fill="#5a2f06"/></svg>';
export const SPOTS = ['#e8a62c', '#d8452e', '#f2e4c2', '#5e9a8c', '#e27d35', '#8c5a9c'];
/** the same token as a picture, for the ones that fall: seven corners, cut with snips */
export function buttonSprite(col, S = 40) {
  const c = canvas(S, S), x = c.getContext('2d'), m = S / 2, R = S * 0.42, disc = (a, b, r, f) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i < 7; i++) { const q = i * 0.8976 + 0.3, k = r * (i % 3 === 1 ? 0.95 : 1.03); x.lineTo(a + Math.cos(q) * k, b + Math.sin(q) * k); } x.closePath(); x.fill(); };
  disc(m + S * 0.03, m + S * 0.06, R, 'rgba(0,0,0,.45)'); disc(m, m, R, col); disc(m, m, R, 'rgba(0,0,0,.22)'); disc(m - S * 0.012, m - S * 0.022, R * 0.93, col); disc(m, m, R * 0.72, 'rgba(255,250,230,.2)');
  x.fillStyle = 'rgba(40,18,4,.82)'; x.beginPath(); for (const [a, b] of [[-0.26, -0.03], [-0.08, -0.06], [0.07, -0.23], [0.1, -0.07], [0.27, -0.12], [0.13, 0.06], [-0.02, 0.14], [0.02, 0.24], [-0.12, 0.13]]) x.lineTo(m + a * S, m + b * S); x.closePath(); x.fill(); return c;
}
/** a tonic you carry: its bottle cap */
export function bottleCap(perk) {
  const c = canvas(80, 84), x = c.getContext('2d'), rim = (r0, r1) => Array.from({ length: 42 }, (_, i) => { const a = i / 42 * 6.283, r = i % 2 ? r0 : r1; return [40 + Math.cos(a) * r, 39 + Math.sin(a) * r]; });
  piece(x, rim(35, 38.5), perk.css, { deep: 4, side: 'rgba(20,10,5,.95)', shade: 0.4 }); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2.5; x.beginPath(); x.arc(40, 39, 28, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.arc(40, 40.5, 28, 3.5, 5.6); x.stroke();
  glyph(x, perk.glyph, 41.5, 42, 16, 'rgba(40,10,0,.45)'); glyph(x, perk.glyph, 40, 40, 16, CREAM); return c;
}
/** one match, from its foot to its head. lit 0..1, burnt: how much is already coal */
export function match(x, x0, y0, x1, y1, w, { lit = 0, burnt = false, pose = 0 } = {}) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); x.save(); x.translate(x0, y0); x.rotate(a);
  x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(w * 0.4, -w / 2 + w * 0.5, L - w * 0.3, w); x.fillStyle = '#8b5a26'; x.fillRect(0, -w / 2 + w * 0.16, L - w * 0.5, w); x.fillStyle = '#e2bf88'; x.fillRect(0, -w / 2, L - w * 0.5, w * 0.86); x.fillStyle = 'rgba(120,70,20,.35)'; x.fillRect(L * 0.1, -w * 0.12, L * 0.5, w * 0.12);
  if (burnt) { x.fillStyle = '#2b2019'; x.fillRect(L * 0.62, -w / 2, L * 0.38 - w * 0.5, w * 0.9); }
  const hw = w * 1.25, hh = w * 0.86; x.fillStyle = burnt ? '#120c0a' : '#6e150b'; x.beginPath(); x.ellipse(L - w * 0.3, w * 0.12, hw, hh, 0, 0, 7); x.fill(); x.fillStyle = burnt ? '#2a201c' : '#cf3a22'; x.beginPath(); x.ellipse(L - w * 0.3, 0, hw * 0.95, hh * 0.92, 0, 0, 7); x.fill(); if (!burnt) { x.fillStyle = 'rgba(255,190,150,.55)'; x.beginPath(); x.ellipse(L - w * 0.1, -hh * 0.35, hw * 0.4, hh * 0.22, 0, 0, 7); x.fill(); } x.restore();
  if (lit > 0) flame(x, x1, y1, w * 3.3 * lit, pose);
}
/** a flame cut from three papers. pose 0..2 */
export function flame(x, cx, cy, s, pose = 0) {
  const lean = [0.0, 0.22, -0.2][pose % 3], tall = [1, 0.9, 1.1][pose % 3];
  for (const [k, col] of [[1, '#e4581c'], [0.68, '#f6a81f'], [0.36, '#fff1c4']]) { x.fillStyle = col; const S = s * k; x.beginPath(); x.moveTo(cx - S * 0.62, cy); x.lineTo(cx - S * 0.7, cy - S * 0.55); x.lineTo(cx - S * 0.3, cy - S * 0.95); x.lineTo(cx - S * 0.22 + lean * S * 0.4, cy - S * 1.35); x.lineTo(cx + lean * S, cy - S * 2.05 * tall); x.lineTo(cx + S * 0.34, cy - S * 1.25); x.lineTo(cx + S * 0.7, cy - S * 0.6); x.lineTo(cx + S * 0.55, cy + S * 0.02); x.lineTo(cx, cy + S * 0.42); x.closePath(); x.fill(); }
}
/** which round it is: matches up to five, then a number cut from card */
export function drawRound(c, n, { flare = 0, pose = 0 } = {}) {
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); if (!n) return; const k = c.height / 160; x.save(); x.scale(k, k);
  if (n <= 5) { const r = rnd(41); for (let i = 0; i < Math.min(4, n); i++) match(x, 26 + i * 30 + r() * 5, 152 - r() * 4, 22 + i * 30 + r() * 10, 52 + r() * 5, 10, { lit: flare && i === n - 1 ? flare : 0, burnt: i < n - 1, pose }); if (n === 5) match(x, 6, 128, 140, 74, 10, { lit: flare, pose }); }
  else { let px = 8; for (const d of String(n)) { const L = LETTERS[d], u = 10.4; piece(x, L[1][0].map(([a, b]) => [px + a * u, 44 + (10 - b) * u]), 'cream', { side: '#7d6433', thread: '#9c2715', holes: L[1].slice(1).map((o) => o.map(([a, b]) => [px + a * u, 44 + (10 - b) * u])), deep: 5, seam: 1.7, in: 6 }); px += L[0] * u; } if (flare) flame(x, px + 8, 50, 26 * flare, pose); }
  x.restore();
}

// ------------------------------------------------------------ the shop
const good = {
  /** a thimble with a few in it */
  thimble(x) { piece(x, [[86, 92], [154, 92], [168, 210], [72, 210]], 'tin', { side: '#4c5654', deep: 7 }); x.fillStyle = 'rgba(30,40,42,.4)'; for (let j = 0; j < 5; j++) for (let i = 0; i < 6 + j * 0.4; i++) { x.beginPath(); x.arc(92 - j * 2.6 + i * 11.4 + (j % 2) * 5, 112 + j * 15, 2.8, 0, 7); x.fill(); } piece(x, box(66, 200, 108, 17, 2), 'tin', { side: '#4c5654', deep: 5, shade: 0 }); },
  /** a matchbox, tray half out */
  matchbox(x) { piece(x, box(58, 96, 124, 60, 2), 'card', { side: '#8b6233', deep: 5 }); piece(x, box(38, 138, 164, 78, 3), 'mustard', { side: '#7d4d0c', deep: 8, seam: 0 }); piece(x, box(62, 154, 116, 44, 2), 'red', { deep: 3, shade: 0.2, seam: 2 }); match(x, 84, 184, 158, 167, 7, {}); },
  /** a round tin, lid leaning on it */
  tin(x) { piece(x, box(44, 128, 152, 90, 2), 'teal', { side: '#1f423c', deep: 8 }); piece(x, box(40, 116, 160, 18, 2), 'tin', { side: '#4c5654', deep: 4, shade: 0.25 }); piece(x, box(76, 150, 88, 48, 3), 'card', { side: '#8b6233', deep: 2, shade: 0.2 }); x.drawImage(buttonSprite('#d8452e', 76), 101, 154, 38, 38); },
  /** a jar, full to the neck */
  jar(x) { x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.roundRect(56, 74, 146, 158, 26); x.fill(); x.fillStyle = 'rgba(196,220,214,.42)'; x.strokeStyle = 'rgba(238,250,244,.85)'; x.lineWidth = 5; x.beginPath(); x.roundRect(47, 62, 146, 156, 26); x.fill(); x.save(); x.clip(); const r = rnd(9), S = SPOTS.map((c) => buttonSprite(c, 56)); for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) x.drawImage(S[Math.floor(r() * S.length)], 40 + i * 25 + (j % 2) * 11 + r() * 5, 184 - j * 17 + r() * 6, 33, 33); x.restore(); x.beginPath(); x.roundRect(47, 62, 146, 156, 26); x.stroke(); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(62, 86, 8, 88); piece(x, box(54, 40, 132, 27, 2), 'red', { deep: 6, seam: 1.8 }); },
};
/** one thing on the shelf. some lie open with their buttons showing */
export function drawGood(kind) {
  const c = canvas(240, 240), x = c.getContext('2d'), top = { thimble: [120, 88, 24, 5], matchbox: [120, 100, 46, 7], tin: [120, 112, 62, 11] }[kind];
  if (top) { const r = rnd(top[3] * 31), S = SPOTS.map((q) => buttonSprite(q, 60)); for (let i = 0; i < top[3] * 2; i++) { const q = r() * 2 - 1; x.save(); x.translate(top[0] + q * top[2], top[1] - (1 - q * q) * (top[2] * 0.42) + r() * 10); x.rotate(r() * 3); x.drawImage(S[Math.floor(r() * S.length)], -17, -17, 34, 34); x.restore(); } }
  good[kind](x); return c;
}
/** what is already in the dish. full 0..1 */
export function drawDish(full) {
  const c = canvas(420, 150), x = c.getContext('2d'), r = rnd(77), S = SPOTS.map((q) => buttonSprite(q, 60)), n = Math.round(full * 44) + (full > 0 ? 5 : 0);
  for (let i = 0; i < n; i++) { const q = (r() * 2 - 1) * (0.55 + full * 0.45), h = (1 - q * q) * (12 + full * 62) * r(); x.save(); x.translate(210 + q * 150, 82 - h); x.rotate(r() * 6); x.drawImage(S[Math.floor(r() * S.length)], -21, -21, 42, 42); x.restore(); }
  piece(x, [[34, 78], [386, 78], [338, 134], [82, 134]], 'tin', { side: '#4c5654', deep: 6, shade: 0.3 }); return c;
}
/** the pretend card: navy felt, a tin chip, a nose stitched in the corner. no number, no name, nothing to fill in */
export function drawPayCard() {
  const c = canvas(440, 286), x = c.getContext('2d'), R = 26, P = []; for (const [cx, cy, a] of [[412 - R, 14 + R, -90], [412 - R, 258 - R, 0], [16 + R, 258 - R, 90], [16 + R, 14 + R, 180]]) for (let i = 0; i <= 4; i++) { const t = (a + i * 22.5) * Math.PI / 180; P.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R]); }
  piece(x, P, 'night', { side: '#080d12', deep: 7, seam: 3, in: 13, thread: '#e8a62c' });
  piece(x, box(52, 98, 62, 46, 1.5), 'tin', { side: '#4c5654', deep: 3, shade: 0.3 }); x.strokeStyle = 'rgba(30,40,42,.6)'; x.lineWidth = 2; for (const [a, b, d, e] of [[52, 114, 72, 114], [52, 129, 72, 129], [94, 114, 114, 114], [94, 129, 114, 129], [72, 98, 72, 144], [94, 98, 94, 144]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }
  x.fillStyle = CREAM; x.font = '41px Cut'; x.fillText('Play money', 52, 226);
  const N = 'M34 5C49 5 61 11 61 21C61 32 50 38 41 40C38 41 37 44 37 50Q37 53 34 53Q31 53 31 50C31 44 30 41 27 40C18 38 7 32 7 21C7 11 19 5 34 5Z', p = new Path2D(N); x.save(); x.translate(296, 44); x.scale(1.35, 1.35); x.save(); x.translate(2, 3); x.fillStyle = 'rgba(0,0,0,.4)'; x.fill(p); x.restore(); x.fillStyle = paint(x, 'red'); x.fill(p); x.fillStyle = '#1a0a08'; for (const [ex, r] of [[22, 0.42], [46, -0.42]]) { x.beginPath(); x.ellipse(ex, 25, 6.2, 4, r, 0, 7); x.fill(); } x.restore();
  return c;
}

// ------------------------------------------------------------ hand all of it to the style sheet
export function dress() {
  Object.assign(CLOTH, { red: felt('#b8321f', 7), night: felt('#1b2733', 11), mustard: felt('#d9962a', 13), teal: felt('#3f776c', 17), cream: felt('#ecdcb6', 19), card: card('#ecdcb8', 23), kraft: card('#c79a66', 29, 256, 1.3), wood: wood(31), tin: tin(37) });
  const R = document.documentElement.style, url = (c, t = 'image/jpeg') => `url(${c.toDataURL(t, 0.86)})`; for (const [k, c] of Object.entries(CLOTH)) R.setProperty('--' + (k === 'cream' ? 'creamf' : k), url(c)); // --cream is the colour
  const fl = canvas(288, 128), x = fl.getContext('2d'); for (let i = 0; i < 3; i++) flame(x, 48 + i * 96, 98, 42, i); R.setProperty('--flame', url(fl, 'image/png'));
  // scissor cuts: straight edges that are never quite straight
  for (let k = 1; k <= 5; k++) { const r = rnd(k * 733), P = [], e = (n, f) => { for (let i = 0; i <= n; i++) P.push(f(i / n, r())); }; e(5, (t, q) => `${(t * 100).toFixed(1)}% ${(q * 0.16).toFixed(2)}rem`); e(2, (t, q) => `calc(100% - ${(q * 0.16).toFixed(2)}rem) ${(t * 100).toFixed(1)}%`); e(5, (t, q) => `${(100 - t * 100).toFixed(1)}% calc(100% - ${(q * 0.16).toFixed(2)}rem)`); e(2, (t, q) => `${(q * 0.16).toFixed(2)}rem ${(100 - t * 100).toFixed(1)}%`); R.setProperty('--cut' + k, `polygon(${P.join(',')})`); }
  // the hurt: two sheets of red felt closing in from the edges, the lower one a little further. two cuts of each, one after the other
  for (let k = 1; k <= 4; k++) { const r = rnd(k * 97 + 3), low = k % 2, P = ['0% 0%', '100% 0%', '100% 100%', '0% 100%', '0% 0%'], n = 34, I = []; for (let i = 0; i < n; i++) { const a = (i + r() * 0.5) / n * 6.283, d = (i % 2 ? 0.965 : 0.9) + r() * 0.03 - (low ? 0.05 : 0), sq = 1 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2; I.push(`${(50 + Math.cos(a) * 50 * d * sq).toFixed(1)}% ${(50 + Math.sin(a) * 50 * d * sq).toFixed(1)}%`); } R.setProperty('--hurt' + k, `polygon(evenodd,${[...P, ...I, I[0], '0% 0%'].join(',')})`); }
}
