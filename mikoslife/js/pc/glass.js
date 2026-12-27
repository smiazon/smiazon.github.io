// ============================================================================
//  The glass kit (2026-12-27, the owner: "simpler and better, glossy, liquid glass"): one look for both computers (js/flatpc.js), drawn on
//  their 960 x 540 canvas. A pane shows the wallpaper behind it: strongly blurred under the words, a lens at the rim (the picture bent inward
//  over the last few points, brighter), a tint that thickens over a busy or contrary wallpaper so words keep their contrast, a thin bright rim
//  that follows the corner, a soft glow inside, a soft shadow outside. A pane is painted once a place and a wallpaper and kept (one picture to
//  draw after that); the blur is halving and doubling a small copy, no filters. Emily's glass is light, Mark's is dark: same parts, two inks.
//  Controls sit on a pane and only add light: button, round, segments, stepper, toggle, slider, field, row, card, swatch, tooltip, app tile.
//  Drawing a control says where it is (G.hits, live screen only): the pointer, hover, press and tooltips read that. Moves are eased by name (ez).
// ============================================================================
const PI = Math.PI, TAU = PI * 2, LW = 960, LH = 540, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const SANS = 'Inter, system-ui, sans-serif', MONO = '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace';
export const mkc = (w, h) => { const v = document.createElement('canvas'); v.width = Math.max(1, Math.round(w)); v.height = Math.max(1, Math.round(h)); return v; };
export const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
export const grad = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [o, col] of st) g.addColorStop(o, col); return g; };
const ball = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); };
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (h, to, k) => { const a = rgb(h), b = rgb(to); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; };
export const blend = (h, to, k) => { const a = rgb(h), b = rgb(to); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const fade = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
const lumOf = h => { const [r, g, b] = rgb(h); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };

// the inks: words and fills on light and on dark glass (the second ink still strong enough to read)
const LIGHT = { dark: false, ink: '#14171d', ink2: '#3d434e', line: 'rgba(20,26,40,.10)', fill: 'rgba(255,255,255,.50)', fillH: 'rgba(255,255,255,.82)', card: 'rgba(255,255,255,.72)', well: 'rgba(24,32,52,.09)', rim: 0.9 };
const DARK = { dark: true, ink: '#ffffff', ink2: 'rgba(255,255,255,.80)', line: 'rgba(255,255,255,.10)', fill: 'rgba(255,255,255,.12)', fillH: 'rgba(255,255,255,.24)', card: 'rgba(8,8,16,.34)', well: 'rgba(0,0,0,.30)', rim: 0.55 };
export const G = { id: '', k: 1, live: false, T: LIGHT, acc: '#2f8cff', W: null, ox: 0, oy: 0, hits: [], hot: null, hotT: 0, press: null, dt: 0.016, at: 0, busy: false, kb: true };

// ---------------------------------------------------------------- the wallpaper behind: soft (for the lens) and deep (under words), how light it is where
const WALL = new Map();
function step(src, w, h) { const v = mkc(w, h), c = v.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, w, h); return v; }
export function wallOf(id, key, paint) { const o = WALL.get(id); if (o && o.key === key) return o; const src = paint();/* (a 480 x 270 copy) */
  const a = step(src, 240, 135), b = step(a, 120, 68), soft = step(step(b, 240, 135), 480, 270); let d = step(step(b, 60, 34), 30, 17); for (const [w, h] of [[60, 34], [120, 68], [240, 135]]) d = step(d, w, h);
  { const c = d.getContext('2d'); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.55; c.drawImage(step(d, 240, 135), 0, 0); }/* (its colours a little richer, as through thick glass) */
  let lum = null; try { const s = mkc(16, 9), x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(d, 0, 0, 16, 9); lum = x.getImageData(0, 0, 16, 9).data; } catch (e) {}
  const W = { key, soft, deep: d, lum }; WALL.set(id, W); return W; }
export function lumAt(x, y, w, h) { const L = G.W && G.W.lum; if (!L) return 0.5; let s = 0, n = 0; const i0 = clamp(Math.floor(x / 60), 0, 15), i1 = clamp(Math.floor((x + w) / 60), 0, 15), j0 = clamp(Math.floor(y / 60), 0, 8), j1 = clamp(Math.floor((y + h) / 60), 0, 8);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = (j * 16 + i) * 4; s += (L[o] * 0.3 + L[o + 1] * 0.59 + L[o + 2] * 0.11) / 255; n++; } return n ? s / n : 0.5; }

// a frame begins: whose screen, how sharp, live (it takes the pointer and eases) or the still for the monitor in the room
export function begin(o) { Object.assign(G, o); G.T = o.dark ? DARK : LIGHT; G.ox = G.oy = 0; if (!o.live) return; const n = performance.now(); G.dt = clamp((n - G.at) / 1000, 0.001, 0.05); G.at = n; G.hits.length = 0; G.busy = false; if (G.hot) G.hotT += G.dt; }
export const ink = dark => { G.T = dark ? DARK : LIGHT; };/* (glass over a film: dark, on either desk) */

// ---------------------------------------------------------------- moves: a value eased by name (at rest at once on the still)
const EZ = new Map();
export function ez(key, to, sp = 18) { if (!G.live) return to; const kk = G.id + key, v = EZ.get(kk); if (v === undefined || Math.abs(v - to) < 0.004) { EZ.set(kk, to); return to; } const n = v + (to - v) * (1 - Math.exp(-sp * G.dt)); EZ.set(kk, n); G.busy = true; return n; }
export function ezSet(key, v) { EZ.set(G.id + key, v); }
export function hit(id, x, y, w, h, tip) { if (G.live) G.hits.push([id, x - G.ox, y - G.oy, w, h, tip]); }
export function hitAt(x, y) { for (let i = G.hits.length - 1; i >= 0; i--) { const h = G.hits[i]; if (x >= h[1] && x <= h[1] + h[3] && y >= h[2] && y <= h[2] + h[4]) return h; } return null; }
const hov = id => G.live && G.hot === id ? 1 : 0;
/* a control under the finger: it gives a little and springs back */
function pressed(c, id, x, y, w, h, draw) { const p = ez('p' + id, G.live && G.press === id ? 1 : 0, 26), s = 1 - p * 0.06; if (p < 0.01) { draw(); return; } c.save(); c.translate(x + w / 2, y + h / 2); c.scale(s, s); c.translate(-x - w / 2, -y - h / 2); draw(); c.restore(); }

// ---------------------------------------------------------------- words
export function say(c, s, x, y, px = 13, w = 500, col = G.T.ink, al = 'left') { c.font = `${w} ${px}px ${SANS}`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y + 0.5); }
export function wid(c, s, px = 13, w = 500) { c.font = `${w} ${px}px ${SANS}`; return c.measureText(s).width; }
export function clip(c, s, max, px, w) { if (wid(c, s, px, w) <= max) return s; while (s.length > 1 && wid(c, s + '…', px, w) > max) s = s.slice(0, -1); return s.trimEnd() + '…'; }

// ---------------------------------------------------------------- the pane
const PANES = new Map();
export function dropPanes(all) { PANES.clear(); if (all) EZ.clear(); }
function rim(c, x, y, w, h, r, a = 1) { const q = Math.min(1, 80 / w), o = v => `rgba(255,255,255,${(v * a).toFixed(3)})`;/* the bright edge: strongest top left and bottom right, thin along the sides */
  c.lineWidth = 1; c.strokeStyle = grad(c, x, y, x + w * 0.35 + h * 0.3, y + h, [[0, o(1)], [0.3 * q + 0.1, o(0.62)], [0.55, o(0.2)], [0.8, o(0.3)], [1, o(0.72)]]); rr(c, x + 0.5, y + 0.5, w - 1, h - 1, r - 0.5); c.stroke(); }
export function panel(c, name, x, y, w, h, r, o = {}) { const W = G.W, k = G.k, dark = G.T.dark, key = G.id + (G.live ? 'L' : 'M') + name, sig = [W.key, k.toFixed(4), x, y, w, h, r, dark, o.a || 0].join('|'), P0 = PANES.get(key), pad = o.sh === 0 ? 2 : 36;
  const px = Math.floor((x - pad) * k) / k, py = Math.floor((y - pad) * k) / k; if (P0 && P0.sig === sig) { c.drawImage(P0.cv, px, py, P0.cv.width / k, P0.cv.height / k); return; }
  const cv = P0 && P0.cv.width === Math.ceil((w + pad * 2) * k) && P0.cv.height === Math.ceil((h + pad * 2) * k) ? P0.cv : mkc(Math.ceil((w + pad * 2) * k), Math.ceil((h + pad * 2) * k)), g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, -px * k, -py * k); g.imageSmoothingQuality = 'high';
  if (o.sh !== 0) { g.save(); for (const [b, dy, a] of [[26 * k, 12 * k, 0.26], [6 * k, 2 * k, 0.16]]) { g.shadowColor = `rgba(8,10,24,${a})`; g.shadowBlur = b; g.shadowOffsetY = dy; g.fillStyle = '#000'; rr(g, x + 1, y + 1, w - 2, h - 2, r); g.fill(); } g.restore(); }
  g.save(); rr(g, x, y, w, h, r); g.clip(); g.drawImage(W.deep, 0, 0, LW, LH);
  if (dark) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#7d7596'; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; }/* (smoked glass: darker, its colours kept) */
  const L = lumAt(x, y, w, h), a = clamp((dark ? 0.28 + 0.34 * L : 0.52 + 0.3 * (1 - L)) + (o.a || 0), 0, 0.95), tc = dark ? '18,17,28' : '250,251,255';/* (thicker where the wallpaper fights the ink) */
  g.fillStyle = grad(g, 0, y, 0, y + h, [[0, `rgba(${tc},${(a - 0.05).toFixed(3)})`], [1, `rgba(${tc},${Math.min(0.96, a + 0.04).toFixed(3)})`]]); g.fillRect(x, y, w, h); g.restore();
  // the lens: bands along the edge, each narrower than the last and showing the picture from further in, less blurred and less tinted; the steps melt into each other
  const n = Math.round(Math.min(14, h * 0.24)), D = Math.min(h * 0.42, 34), cx = x + w / 2, cy = y + h / 2;
  for (let i = n - 1; i >= 0; i--) { const t = i / n, d = D * Math.pow(1 - t, 2), sx = (w / 2) / (w / 2 - d), sy = (h / 2) / (h / 2 - d), q = i + 1; g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.roundRect(x + q, y + q, w - q * 2, h - q * 2, Math.max(0, r - q)); g.clip('evenodd');
    g.globalAlpha = 0.1 + 0.12 * (1 - t); g.translate(cx, cy); g.scale(sx, sy); g.translate(-cx, -cy); g.drawImage(W.soft, 0, 0, LW, LH); g.restore(); }
  g.save(); rr(g, x, y, w, h, r); g.clip(); const gw = Math.min(20, h * 0.5); for (let i = 1; i <= 16; i++) { g.lineWidth = gw * i / 16; g.strokeStyle = `rgba(255,255,255,${dark ? 0.016 : 0.026})`; rr(g, x, y, w, h, r); g.stroke(); }/* (the glow inside the edge) */
  g.fillStyle = grad(g, 0, y, 0, y + Math.min(h, 90), [[0, `rgba(255,255,255,${dark ? 0.09 : 0.26})`], [1, 'rgba(255,255,255,0)']]); g.fillRect(x, y, w, Math.min(h, 90)); g.restore();
  rim(g, x, y, w, h, r, dark ? 0.8 : 1); if (PANES.size > 14) PANES.delete(PANES.keys().next().value); PANES.delete(key); PANES.set(key, { sig, cv }); c.drawImage(cv, px, py, cv.width / k, cv.height / k); }
// the same pane drawn wider or narrower than it was painted (the dock as it swells): its two halves slid apart
export function panelSlide(c, name, x, y, w, W0, h, r) { const x0 = (LW - W0) / 2; if (Math.abs(w - W0) < 0.5) { panel(c, name, x0, y, W0, h, r); return; } const half = (s, dx) => { c.save(); c.beginPath(); if (s < 0) c.rect(0, 0, LW / 2 + 0.25, LH); else c.rect(LW / 2 - 0.25, 0, LW / 2, LH); c.clip(); c.translate(dx, 0); panel(c, name, x0, y, W0, h, r); c.restore(); }; half(-1, x - x0); half(1, x + w - x0 - W0); }
export const edge = (c, x, y, w, h, r, a = 0.8) => rim(c, x, y, w, h, r, a);/* (the rim again, over a picture that fills a pane) */

// ---------------------------------------------------------------- glass over a moving picture (the call, the arena): its own small copy, halved twice and drawn back up
const FILM = { a: null, b: null, x: 0, y: 0, w: 0, h: 0, key: null };
/* a body with its soft shadow from a kept picture: blurred once a size */
const SH = new Map();
export function shade(c, x, y, w, h, r, blur, dy, al, col = '#14131c') { const x0 = x, y0 = y, w0 = w, h0 = h; w = Math.round(w); h = Math.round(h); r = Math.round(r); const k = G.k, p = blur + dy + 2, key = `${w}|${h}|${r}|${blur}|${dy}|${al}|${col}|${k.toFixed(3)}`; let v = SH.get(key);
  if (!v) { if (SH.size > 40) SH.clear(); v = mkc(Math.ceil((w + p * 2) * k), Math.ceil((h + p * 2) * k)); const g = v.getContext('2d'); g.scale(k, k); g.shadowColor = `rgba(4,6,16,${al})`; g.shadowBlur = blur * k; g.shadowOffsetY = dy * k; g.fillStyle = col; rr(g, p, p, w, h, r); g.fill(); SH.set(key, v); } c.drawImage(v, x0 - p, y0 - p, v.width / k + w0 - w, v.height / k + h0 - h); }
/* (key: a still picture is copied once, not every draw) */
export function film(src, sx, sy, sw, sh, x, y, w, h, flip, key = null) { if (key && FILM.key === key) { Object.assign(FILM, { x, y, w, h }); return; } FILM.key = key; if (!FILM.a) { FILM.a = mkc(160, 94); FILM.b = mkc(40, 24); FILM.c = mkc(160, 94); } Object.assign(FILM, { x, y, w, h }); const a = FILM.a.getContext('2d'), b = FILM.b.getContext('2d'), d = FILM.c.getContext('2d');
  a.setTransform(1, 0, 0, flip ? -1 : 1, 0, flip ? 94 : 0); a.drawImage(src, sx, sy, sw, sh, 0, 0, 160, 94); b.drawImage(FILM.a, 0, 0, 40, 24); d.drawImage(FILM.b, 0, 0, 160, 94); }
export function filmBack(col, x, y, w, h) { const v = mkc(4, 4), g = v.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 4, 4); film(v, 0, 0, 4, 4, x, y, w, h, false, 'one' + col); }/* (no picture yet: one colour) */
export function pane(c, x, y, w, h, r, a = 0.46) { const F = FILM; shade(c, x, y, w, h, r, 18, 6, 0.35);
  c.save(); rr(c, x, y, w, h, r); c.clip(); if (F.c) c.drawImage(F.c, F.x, F.y, F.w, F.h); c.fillStyle = G.T.dark ? `rgba(18,17,28,${a})` : `rgba(250,251,255,${a + 0.2})`; c.fillRect(x, y, w, h); c.fillStyle = grad(c, 0, y, 0, y + Math.min(60, h), [[0, 'rgba(255,255,255,.14)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(x, y, w, Math.min(60, h)); c.restore(); rim(c, x, y, w, h, r, 0.7); }

// ---------------------------------------------------------------- the controls
/* a coloured glass body: lit from above, deeper in the middle, glowing at the foot */
export function gel(c, x, y, w, h, r, col, a = 1) { c.save(); c.globalAlpha *= a; c.fillStyle = grad(c, 0, y, 0, y + h, [[0, mix(col, '#ffffff', 0.36)], [0.36, mix(col, '#ffffff', 0.08)], [0.62, col], [0.82, mix(col, '#ffffff', 0.04)], [1, mix(col, '#ffffff', 0.18)]]); rr(c, x, y, w, h, r); c.fill(); rim(c, x, y, w, h, r, 0.75); c.restore(); }
/* the same body from a kept picture, for grids of pads: painted once a colour and a size */
const GS = new Map();
export function gelS(c, x, y, w, h, r, col) { const k = G.k, key = `${col}|${w}|${h}|${r}|${k.toFixed(3)}`; let v = GS.get(key); if (!v) { if (GS.size > 60) GS.clear(); v = mkc(Math.ceil(w * k) + 2, Math.ceil(h * k) + 2); const g = v.getContext('2d'); g.scale(k, k); gel(g, 1 / k, 1 / k, w, h, r, col); GS.set(key, v); } c.drawImage(v, x - 1 / k, y - 1 / k, v.width / k, v.height / k); }
const onGel = col => lumOf(col) > 0.62 ? '#14171d' : '#ffffff';
export function soft(c, x, y, w, h, r, on = 0) { const T = G.T; c.fillStyle = T.fill; rr(c, x, y, w, h, r); c.fill(); if (on > 0.01) { c.save(); c.globalAlpha *= on; c.fillStyle = T.fillH; c.fill(); c.restore(); } rim(c, x, y, w, h, r, T.rim); }
export function button(c, id, x, y, w, h, label, o = {}) { const col = o.danger ? '#f0443e' : o.acc || G.acc, main = o.main || o.danger || o.on; pressed(c, id, x, y, w, h, () => { c.save(); if (o.off) c.globalAlpha *= 0.4; const e = ez('h' + id, hov(id));
    if (main) { gel(c, x, y, w, h, h / 2, col); if (e > 0.01) { c.fillStyle = `rgba(255,255,255,${0.16 * e})`; rr(c, x, y, w, h, h / 2); c.fill(); } } else soft(c, x, y, w, h, h / 2, e);
    const tc = main ? onGel(col) : o.ink || G.T.ink, px = o.px || 13, tw = label ? wid(c, label, px, 600) : 0, gs = o.icon ? (o.gs || 16) : 0, gap = o.icon && label ? 7 : 0, x0 = x + (w - tw - gs - gap) / 2;
    if (o.icon) glyph(c, o.icon, x0 + gs / 2, y + h / 2, gs, tc); if (label) say(c, label, x0 + gs + gap, y + h / 2, px, 600, tc); c.restore(); }); if (!o.off) hit(id, x, y, w, h, o.tip); }
export const round = (c, id, cx, cy, r, icon, o = {}) => button(c, id, cx - r, cy - r, r * 2, r * 2, '', { gs: Math.round(r * 0.86), ...o, icon });
/* segments: one well, the chosen one a pill of glass that slides */
export function seg(c, id, x, y, w, h, opts, sel, o = {}) { const T = G.T, bw = w / opts.length; c.fillStyle = T.well; rr(c, x, y, w, h, h / 2); c.fill(); if (sel >= 0) { const p = ez('s' + id, sel, 20), bx = x + p * bw + 2; if (o.acc) gel(c, bx, y + 2, bw - 4, h - 4, h / 2 - 2, G.acc); else { c.fillStyle = T.dark ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.94)'; rr(c, bx, y + 2, bw - 4, h - 4, h / 2 - 2); c.fill(); rim(c, bx, y + 2, bw - 4, h - 4, h / 2 - 2, 0.8); } }
  opts.forEach((s, i) => { const on = i === sel, e = ez('h' + id + i, hov(id + i)); say(c, s, x + (i + 0.5) * bw, y + h / 2, o.px || 13, 600, on ? (o.acc ? onGel(G.acc) : T.ink) : e > 0.5 ? T.ink : T.ink2, 'center'); hit(id + i, x + i * bw, y, bw, h, o.tips && o.tips[i]); }); }
export function stepper(c, id, x, y, w, h, label, tips = []) { soft(c, x, y, w, h, h / 2); say(c, label, x + w / 2, y + h / 2, 13, 600, G.T.ink, 'center'); for (const [s, g, bx] of [['-', 'minus', x + 3], ['+', 'plus', x + w - h + 3]]) { const d = h - 6, q = id + s; pressed(c, q, bx, y + 3, d, d, () => { c.fillStyle = G.T.fillH; c.save(); c.globalAlpha *= 0.35 + 0.65 * ez('h' + q, hov(q)); ball(c, bx + d / 2, y + h / 2, d / 2); c.fill(); c.restore(); glyph(c, g, bx + d / 2, y + h / 2, 13, G.T.ink); }); hit(q, bx - 3, y, h, h, tips[s === '-' ? 0 : 1]); } }
export function toggle(c, id, x, y, on, w = 42, h = 24) { const v = ez('t' + id, on ? 1 : 0, 20); c.fillStyle = G.T.dark ? 'rgba(255,255,255,.2)' : 'rgba(24,32,52,.16)'; rr(c, x, y, w, h, h / 2); c.fill(); if (v > 0.01) gel(c, x, y, w, h, h / 2, G.acc, v); knob(c, x + h / 2 + v * (w - h), y + h / 2, h / 2 - 2.5); hit(id, x - 4, y - 4, w + 8, h + 8); }
export function knob(c, x, y, r) { c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 4 * G.k; c.shadowOffsetY = 1.5 * G.k; c.fillStyle = grad(c, 0, y - r, 0, y + r, [[0, '#ffffff'], [1, '#e6e9f0']]); ball(c, x, y, r); c.fill(); c.restore(); }
export function slider(c, id, x, y, w, v, o = {}) { c.fillStyle = o.track || G.T.well; rr(c, x, y - 3, w, 6, 3); c.fill(); if (!o.track && v > 0) { c.fillStyle = G.acc; rr(c, x, y - 3, Math.max(6, w * v), 6, 3); c.fill(); } knob(c, x + clamp(v, 0, 1) * w, y, 9); hit(id, x - 10, y - 13, w + 20, 26, o.tip); return [x, w]; }
export function field(c, x, y, w, h, s, o = {}) { c.fillStyle = G.T.dark ? 'rgba(0,0,0,.26)' : 'rgba(255,255,255,.78)'; rr(c, x, y, w, h, o.r || h / 2); c.fill(); rim(c, x, y, w, h, o.r || h / 2, G.T.dark ? 0.4 : 0.9); if (s) say(c, clip(c, s, w - 28, o.px || 13, 500), o.al === 'center' ? x + w / 2 : x + 14, y + h / 2, o.px || 13, 500, o.col || G.T.ink, o.al); }
export function card(c, x, y, w, h, r = 14, col) { c.fillStyle = col || G.T.card; rr(c, x, y, w, h, r); c.fill(); }
export function row(c, id, x, y, w, h, on, r = 14) { const e = on ? 1 : ez('h' + id, hov(id)); if (e > 0.01) { c.save(); c.globalAlpha *= e; c.fillStyle = on ? G.T.fillH : G.T.fill; rr(c, x, y, w, h, r); c.fill(); if (on) rim(c, x, y, w, h, r, G.T.rim); c.restore(); } hit(id, x, y, w, h); }
export function swatch(c, id, cx, cy, r, col, on, tip) { const v = ez('w' + id, on ? 1 : 0, 20), e = ez('h' + id, hov(id)); if (v > 0.01) { c.strokeStyle = G.T.dark ? `rgba(255,255,255,${v})` : `rgba(20,23,29,${v})`; c.lineWidth = 2; ball(c, cx, cy, r + 3.4); c.stroke(); } const q = r * (1 + 0.08 * e); c.fillStyle = col; ball(c, cx, cy, q); c.fill(); c.fillStyle = grad(c, 0, cy - q, 0, cy + q, [[0, 'rgba(255,255,255,.42)'], [0.5, 'rgba(255,255,255,.04)'], [1, 'rgba(255,255,255,.18)']]); c.fill(); rim(c, cx - q, cy - q, q * 2, q * 2, q, 0.7); c.lineWidth = 1; if (id) hit(id, cx - r - 4, cy - r - 4, r * 2 + 8, r * 2 + 8, tip); }
/* the ring round what the keys are on: only while the keys are in hand */
export function ring(c, x, y, w, h, r, col = '#ffffff') { if (!G.kb) return; c.strokeStyle = col; c.lineWidth = 2; rr(c, x, y, w, h, r); c.stroke(); c.lineWidth = 1; }
/* the name of what the pointer rests on, over everything */
export function tips(c) { if (!G.live || !G.hot || G.press) return; const h = G.hits.find(q => q[0] === G.hot); if (!h || !h[5]) return; if (G.hotT < 0.35) { G.busy = true; return; } const a = clamp((G.hotT - 0.35) / 0.12, 0, 1); if (a < 1) G.busy = true; const w = wid(c, h[5], 12, 600) + 22, x = clamp(h[1] + h[3] / 2 - w / 2, 6, LW - w - 6), y = h[2] > 44 ? h[2] - 32 : h[2] + h[4] + 8;
  c.save(); c.globalAlpha = a; tipBox(c, h[5], x, y, w); c.restore(); }
export function tipBox(c, s, x, y, w) { c.fillStyle = 'rgba(20,20,28,.88)'; rr(c, x, y, w, 24, 12); c.fill(); rim(c, x, y, w, 24, 12, 0.35); say(c, s, x + w / 2, y + 12, 12, 600, '#ffffff', 'center'); }

// ---------------------------------------------------------------- the small signs, one line weight (s: the box's side)
export function paw(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y + r * 0.36, r * 0.6, r * 0.48, 0, 0, TAU); c.fill(); for (const [dx, dy] of [[-0.72, -0.16], [-0.26, -0.62], [0.26, -0.62], [0.72, -0.16]]) { c.beginPath(); c.ellipse(x + dx * r, y + dy * r, r * 0.21, r * 0.27, dx * 0.35, 0, TAU); c.fill(); } }
export function glyph(c, g, x, y, s, col) { const u = s / 16; if (g === 'paw') { paw(c, x, y - u * 0.6, 7.4 * u, col); return; } c.save(); c.translate(x, y); c.scale(u, u); c.strokeStyle = c.fillStyle = col; c.lineWidth = 1.9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); const m = (a, b) => c.moveTo(a, b), l = (a, b) => c.lineTo(a, b); let f = false;
  if (g === 'close') { m(-4, -4); l(4, 4); m(4, -4); l(-4, 4); } else if (g === 'minus') { m(-4.5, 0); l(4.5, 0); } else if (g === 'plus') { m(-4.5, 0); l(4.5, 0); m(0, -4.5); l(0, 4.5); }
  else if (g === 'play') { m(-3.6, -5.6); l(5.8, 0); l(-3.6, 5.6); c.closePath(); f = true; } else if (g === 'stop') { c.roundRect(-4.6, -4.6, 9.2, 9.2, 1.4); f = true; } else if (g === 'rec') { c.arc(0, 0, 5, 0, TAU); f = true; }
  else if (g === 'cam') { c.roundRect(-7, -4.6, 9.4, 9.2, 2.4); m(4, -1); l(7.4, -3.4); l(7.4, 3.4); l(4, 1); c.closePath(); f = true; } else if (g === 'hang') { c.arc(0, 5, 8, PI * 1.2, PI * 1.8); m(-6.4, 0.4); l(-6, 3); m(6.4, 0.4); l(6, 3); c.lineWidth = 3; }
  else if (g === 'check') { m(-4.6, 0.4); l(-1.4, 3.8); l(5, -3.8); } else if (g === 'trash') { m(-5.6, -4); l(5.6, -4); m(-2, -6.4); l(2, -6.4); m(-4.2, -4); l(-3.4, 6.2); l(3.4, 6.2); l(4.2, -4); }
  else if (g === 'drop') { m(0, -7); c.bezierCurveTo(4, -2, 5.2, 0, 5.2, 2.2); c.arc(0, 2.2, 5.2, 0, PI); c.bezierCurveTo(-5.2, 0, -4, -2, 0, -7); f = true; } else if (g === 'image') { c.roundRect(-7, -5.6, 14, 11.2, 2.6); m(-6, 3.6); l(-2, -0.6); l(1, 2.4); l(3, 0.8); l(6, 3.6); m(3.6, -2.4); c.arc(3.2, -2.4, 0.5, 0, TAU); }
  else if (g === 'back') { m(2.6, -5.4); l(-2.8, 0); l(2.6, 5.4); } else if (g === 'fwd') { m(-2.6, -5.4); l(2.8, 0); l(-2.6, 5.4); } else if (g === 'reload') { c.arc(0, 0, 5.4, -0.5, PI * 1.55); m(5.6, -6.2); l(5, -2.4); l(1.4, -3); } else if (g === 'home') { m(-6.4, -0.4); l(0, -6); l(6.4, -0.4); m(-4.6, -1.6); l(-4.6, 5.8); l(4.6, 5.8); l(4.6, -1.6); }
  else if (g === 'out') { m(0.6, -5.6); l(5.6, -5.6); l(5.6, -0.6); m(5.4, -5.4); l(-0.8, 0.8); m(4, 3); l(4, 5.6); l(-5.6, 5.6); l(-5.6, -4); l(-3, -4); } else if (g === 'power') { c.arc(0, 0.8, 5.6, -PI * 0.28, PI * 1.28); m(0, -6.4); l(0, -0.6); } else if (g === 'leave') { m(-1, -5.8); l(-5.6, -5.8); l(-5.6, 5.8); l(-1, 5.8); m(-1.6, 0); l(6, 0); m(3, -3); l(6, 0); l(3, 3); }
  else if (g === 'find') { c.arc(-1.2, -1.2, 5, 0, TAU); m(2.6, 2.6); l(6.4, 6.4); c.lineWidth = 2.1; }
  else if (g === 'focus') for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { m(a * 5.8, b * 2); l(a * 5.8, b * 5.8); l(a * 2, b * 5.8); }
  else if (g === 'gear') { for (const [yy, kx] of [[-4.4, 2], [0, -2.4], [4.4, 1]]) { m(-6.4, yy); l(6.4, yy); m(kx + 1.4, yy); c.arc(kx, yy, 1.4, 0, TAU); } } else if (g === 'build') { m(-6.4, 6); l(6.4, 6); m(-5, 6); l(-5, -1.6); l(0, -6); l(5, -1.6); l(5, 6); m(-1.4, 6); l(-1.4, 1.6); l(1.4, 1.6); l(1.4, 6); }
  else if (g === 'star') { for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? 3 : 7; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); f = true; } else if (g === 'show') { for (const [a, b] of [[-4.6, 2.2], [0, 5.6], [4.6, 3.4]]) { m(a, b); l(a, -b); } c.lineWidth = 2.6; }
  else if (g === 'pyro') { m(0, -7); c.bezierCurveTo(5, -2, 5.4, 1, 4.6, 3); c.bezierCurveTo(3.4, 7.4, -3.4, 7.4, -4.6, 3); c.bezierCurveTo(-5, 0.6, -3, 0.2, -2.6, -2.4); c.bezierCurveTo(-1, -2, 0.4, -4, 0, -7); } else if (g === 'las') { for (const a of [-6.4, -2.2, 2.2, 6.4]) { m(0, 6.4); l(a, -6.4); } c.lineWidth = 1.5; }
  else if (g === 'conf') { m(-6, 6.4); l(-2.4, -2.4); l(2.8, 2.8); c.closePath(); for (const [a, b] of [[1, -6], [5, -4.4], [6.4, 0.4]]) { m(a, b); l(a + 0.2, b + 0.2); } } else if (g === 'bolt') { m(1.4, -7); l(-4.6, 1); l(-0.4, 1); l(-1.4, 7); l(4.6, -1); l(0.4, -1); c.closePath(); f = true; }
  else if (g === 'ball') { c.arc(0, 0, 6, 0, TAU); m(-5.6, -2); c.quadraticCurveTo(0, 1.6, 5.6, -2); } else if (g === 'bird') { m(-7, -2.4); c.quadraticCurveTo(-3, -6, 0, -0.4); c.quadraticCurveTo(3, -6, 7, -2.4); m(-3.4, 4.6); c.quadraticCurveTo(-1.6, 2.8, 0, 5.4); c.quadraticCurveTo(1.6, 2.8, 3.4, 4.6); }
  if (f) c.fill(); c.lineWidth = f ? 1.2 : c.lineWidth; c.stroke(); c.restore(); }

// ---------------------------------------------------------------- the app tiles: coloured glass with a white sign inside, painted once each, big, and drawn at any size
export const TILES = {};/* id: { col: [top, foot], draw(c) in a 100 x 100 box, full: the drawing is the tile's whole face } */
const TC = new Map(), TS = 200, TP = 28;
export function dropTile(id) { TC.delete(id); }
export function tile(c, id, x, y, s) { let v = TC.get(id); if (!v) { const D = TILES[id] || { col: ['#888888', '#555555'], draw() {} }; v = mkc(TS + TP * 2, TS + TP * 2); const g = v.getContext('2d'); g.translate(TP, TP); g.scale(TS / 100, TS / 100); const R = 27;
    g.save(); g.shadowColor = 'rgba(8,10,24,.42)'; g.shadowBlur = 16; g.shadowOffsetY = 7; g.fillStyle = D.col[1]; rr(g, 1, 1, 98, 98, R); g.fill(); g.restore();
    g.save(); rr(g, 0, 0, 100, 100, R); g.clip(); g.fillStyle = grad(g, 0, 0, 0, 100, [[0, D.col[0]], [1, D.col[1]]]); g.fillRect(0, 0, 100, 100); if (!D.full) { const b = g.createRadialGradient(50, 112, 4, 50, 112, 76); b.addColorStop(0, 'rgba(255,255,255,.42)'); b.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = b; g.fillRect(0, 0, 100, 100); }/* (light gathered at the foot) */
    g.save(); if (!D.full) { g.shadowColor = 'rgba(10,10,30,.28)'; g.shadowBlur = 7; g.shadowOffsetY = 4; } D.draw(g); g.restore();
    const a = D.full ? 0.22 : 0.4; g.fillStyle = grad(g, 0, 0, 0, 50, [[0, `rgba(255,255,255,${a})`], [1, `rgba(255,255,255,${a * 0.14})`]]); g.beginPath(); g.moveTo(-2, -2); g.lineTo(102, -2); g.lineTo(102, 36); g.quadraticCurveTo(50, 56, -2, 36); g.closePath(); g.fill();/* (the gloss) */
    for (const [lw, al] of [[9, 0.1], [5, 0.14]]) { g.lineWidth = lw; g.strokeStyle = `rgba(255,255,255,${al})`; rr(g, 0, 0, 100, 100, R); g.stroke(); } g.restore();
    g.lineWidth = 1.7; g.strokeStyle = grad(g, 0, 0, 70, 100, [[0, 'rgba(255,255,255,.95)'], [0.4, 'rgba(255,255,255,.3)'], [0.7, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,.65)']]); rr(g, 0.9, 0.9, 98.2, 98.2, R - 0.9); g.stroke(); TC.set(id, v); }
  const q = c.imageSmoothingQuality; c.imageSmoothingQuality = 'high'; const f = s / TS; c.drawImage(v, x - TP * f, y - TP * f, v.width * f, v.height * f); c.imageSmoothingQuality = q; }
