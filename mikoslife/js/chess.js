// ============================================================================
//  Chess on the coffee table (2026-12-08, the owner: "a playable chess board vs ai on the coffee table (next to the first pair of glasses)").
//  A small walnut and maple board stands on the table's sofa end, beside where the first pair of glasses lies, white toward the sofa. X
//  there ("X play chess") opens the board full screen, drawn by hand in white like the book reader: Miko plays white against the house
//  (chessai.js: the rules, and a small alpha-beta opponent that answers after a short pause). A click or a tap on a piece then on a square
//  moves it; the arrows and X do the same. N starts a new game, C or Esc leaves; the game is kept for the session, and the pieces on the
//  table follow it (one merged mesh, rebuilt on each move: one draw).
// ============================================================================
import { S, THREE } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';
import { dog } from './actors.js';
import { AU, recPlay } from './audio.js';
import { addInteraction, ACT, stopAct, goTo } from './flatact.js';
import { startPos, moves, make, status, bestMove, inCheck, kingSq } from './chessai.js';

/* where: the coffee table is u 4.97–5.73, v 7.33–8.37, its top 0.46 up; the glasses lie at u 5.08, v 7.6 (onboard.js), the wine glass at
   5.13, 7.72, the mugs at 5.07, 7.45 and 5.64, 7.98, the vase at 5.3, 7.95 (world.js; the laptop went down to the shelf under the top for
   it): the board goes on the sofa end, in line with the glasses, clear of all of them */
export const CH = { u: 5.47, v: 7.62, y: 0.46, g: null, mesh: null, st: startPos(), sel: -1, cur: 12, kbd: false, last: null, busy: false, open: false, over: '', tid: 0 };
const SQ = 0.031, HB = SQ * 4 + 0.011;/* a square, half the board with its frame */

// ---------------------------------------------------------------- the board on the table: walnut and maple, turned pieces in ivory and ebony
const _c = new THREE.Color();
function put(parts, g, col, x, y, z, ry = 0) { if (g.index) g = g.toNonIndexed(); if (g.attributes.uv) g.deleteAttribute('uv'); if (ry) g.rotateY(ry); g.translate(x, y, z);
  _c.set(col); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); }
const V2 = a => a.map(([r, h]) => new THREE.Vector2(r, h));
/* the turned profiles (radius, height), in metres: a 3 cm square, a king of 4.8 cm */
const BASE = [[0, 0], [0.0108, 0], [0.0108, 0.003], [0.0085, 0.005]];
const PROF = {
  p: [...BASE, [0.0052, 0.012], [0.0068, 0.0138], [0.004, 0.0152]],
  r: [...BASE, [0.0068, 0.0235], [0.0088, 0.0255], [0.0088, 0.031], [0.0055, 0.031], [0.0055, 0.0285], [0, 0.0285]],
  b: [...BASE, [0.0052, 0.018], [0.0082, 0.0198], [0.0044, 0.0218], [0.0064, 0.0278], [0.0052, 0.0328], [0.0018, 0.0358], [0, 0.0362]],
  q: [...BASE, [0.0058, 0.0235], [0.0088, 0.0255], [0.0058, 0.0275], [0.0094, 0.0372], [0.0068, 0.0385], [0, 0.0392]],
  k: [...BASE, [0.006, 0.026], [0.009, 0.028], [0.006, 0.030], [0.0084, 0.0385], [0.0062, 0.0398], [0, 0.0405]],
  n: [...BASE, [0.0072, 0.011], [0, 0.0118]],
};
const GEO = {};
function pieceGeo(k) { if (GEO[k]) return GEO[k]; const parts = [], W = 0xffffff;
  put(parts, new THREE.LatheGeometry(V2(PROF[k]), 14), W, 0, 0, 0);
  if (k === 'p') put(parts, new THREE.SphereGeometry(0.0056, 12, 8), W, 0, 0.0198, 0);
  if (k === 'b') put(parts, new THREE.SphereGeometry(0.0022, 8, 6), W, 0, 0.0378, 0);
  if (k === 'q') put(parts, new THREE.SphereGeometry(0.0029, 8, 6), W, 0, 0.0418, 0);
  if (k === 'k') { put(parts, new THREE.BoxGeometry(0.0028, 0.0085, 0.0028), W, 0, 0.0445, 0); put(parts, new THREE.BoxGeometry(0.0072, 0.0026, 0.0028), W, 0, 0.0452, 0); }
  if (k === 'n') {/* the horse: a neck leaning back, the head reaching forward (-z), the ears, the mane */
    const neck = new THREE.BoxGeometry(0.0085, 0.019, 0.011); neck.rotateX(0.32); put(parts, neck, W, 0, 0.02, 0.0015);
    const head = new THREE.BoxGeometry(0.0072, 0.0075, 0.0165); head.rotateX(-0.42); put(parts, head, W, 0, 0.0285, -0.0045);
    put(parts, new THREE.BoxGeometry(0.0062, 0.0045, 0.004), W, 0, 0.0335, 0.0022);
    const mane = new THREE.BoxGeometry(0.0034, 0.017, 0.003); mane.rotateX(0.32); put(parts, mane, W, 0, 0.022, 0.0068); }
  return GEO[k] = mergeGeometries(parts); }
const sqXZ = s => [((s & 7) - 3.5) * SQ, (3.5 - (s >> 3)) * SQ];/* (file to x, rank to z: rank 1 toward +z, the sofa) */
function boardParts() { const parts = [];
  put(parts, new THREE.BoxGeometry(HB * 2, 0.012, HB * 2), 0x4a2c18, 0, 0.006, 0);/* the walnut frame */
  put(parts, new THREE.BoxGeometry(HB * 2 - 0.004, 0.0015, HB * 2 - 0.004), 0x3a2212, 0, 0.0004, 0);/* (a shadowed foot) */
  for (let s = 0; s < 64; s++) { const [x, z] = sqXZ(s), dark = ((s & 7) + (s >> 3)) % 2 === 0; put(parts, new THREE.BoxGeometry(SQ, 0.0016, SQ), dark ? 0x7a4a26 : 0xdcbf8e, x, 0.0128, z); }
  return parts; }
/* the board and every piece where the game has them: one geometry, made again after each move */
function rebuild() { if (!CH.g) return; const parts = boardParts(), b = CH.st.b, cw = new THREE.Color(0xe8dcc0), cb = new THREE.Color(0x2a211c);
  for (let s = 0; s < 64; s++) { const p = b[s]; if (!p) continue; const k = p.toLowerCase(), w = p !== k, [x, z] = sqXZ(s), g = pieceGeo(k).clone();
    if (k === 'n') g.rotateY(w ? 0.25 : Math.PI + 0.25); else g.rotateY(((s * 37) % 7) * 0.4);/* (the knights look at each other; the rest sit any old way) */
    g.translate(x, 0.0136, z); const c = g.attributes.color, col = w ? cw : cb; for (let i = 0; i < c.count; i++) c.setXYZ(i, col.r, col.g, col.b); parts.push(g); }
  const geo = mergeGeometries(parts); parts.forEach(p => p.dispose()); geo.computeBoundingSphere();
  if (CH.mesh) { CH.mesh.geometry.dispose(); CH.mesh.geometry = geo; } else { CH.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 })); CH.g.add(CH.mesh); } }
function build() { if (CH.g || !APT.group || !FURN.built) return; const g = new THREE.Group(); g.name = 'chess';
  g.position.set(CH.u, (APT.fy || 0) + CH.y, CH.v); g.rotation.y = Math.PI / 2 - 0.06;/* (white to the sofa, set down not quite square) */ APT.group.add(g); CH.g = g; rebuild(); }

// ---------------------------------------------------------------- the table: X there
addInteraction({ k: 'chess', label: 'X play chess', r: 0.85, size: 0.3, hi: false, p: [CH.u, CH.y + 0.03, CH.v],
  ok: L => !!CH.g && L.y < 1.0, near: L => Math.hypot(L.u - CH.u, L.v - CH.v),
  box: [CH.u, CH.v, HB + 0.01, HB + 0.01, CH.y - 0.003, CH.y + 0.05], use: () => { goTo(null, [CH.u, CH.v]); openChess(); } });
FURN.anim.push(() => { if (!CH.g) build(); });

// ---------------------------------------------------------------- the sound: a soft wooden knock (a short filtered tap and a low thud), quiet
function knock(hard) { const ctx = AU.ctx; if (!ctx || !AU.on || !AU.noise) return; if (recPlay('chess', { vol: hard ? 0.16 : 0.11, rate: hard ? 0.92 : 1.05, vary: 0.05 })) return;/* (2026-12-21: a real wooden knock first, Kenney CC0) */ const t = ctx.currentTime, out = AU.sfx || AU.master || ctx.destination;
  const n = ctx.createBufferSource(); n.buffer = AU.noise; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500 + Math.random() * 300; bp.Q.value = 2.2;
  const g = ctx.createGain(); g.gain.setValueAtTime(hard ? 0.16 : 0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.035); n.connect(bp); bp.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + 0.05);
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(hard ? 300 : 360, t); o.frequency.exponentialRampToValueAtTime(170, t + 0.06);
  const g2 = ctx.createGain(); g2.gain.setValueAtTime(hard ? 0.09 : 0.06, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.08); o.connect(g2); g2.connect(out); o.start(t); o.stop(t + 0.1); }

// ---------------------------------------------------------------- the view: the board full screen, drawn by hand in white
const css = document.createElement('style'); css.textContent = `
#chessv{position:fixed;inset:0;z-index:7;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(20,18,15,.74);opacity:0;transition:opacity .35s var(--ek-ease,ease);user-select:none;-webkit-user-select:none;touch-action:none}
#chessv.on{display:flex}#chessv.in{opacity:1}
#chessv canvas{display:block;flex:0 0 auto;cursor:pointer}
#chessv :is(.hd,.ft){display:flex;align-items:center;gap:26px;color:#f7f4ec;text-shadow:0 0 3px rgba(10,10,14,.7),0 1px 8px rgba(10,10,14,.4);flex:0 0 auto}
#chessv .hd{justify-content:space-between;height:54px;padding-bottom:4px}#chessv .ft{justify-content:center;height:62px;padding-top:4px}
#chessv .dw{filter:url(#chwob)}#chessv [data-ln]{position:relative}#chessv .ln{position:absolute;left:0;top:0;overflow:visible;pointer-events:none;filter:drop-shadow(0 0 1.5px rgba(10,10,14,.6))}
#chessv .ln path{fill:none;stroke:#f7f4ec;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}#chessv .ln path+path{opacity:.4;stroke-width:1}
#chessv .ti{position:relative;font:italic 400 21px/1.3 'Literata',Georgia,serif;padding:0 4px 6px}
#chessv .st{font:500 12px 'Inter',sans-serif;letter-spacing:.14em;text-transform:uppercase;min-width:9em;text-align:center}
#chessv .x,#chessv .nw{position:relative;font:500 12px 'Inter',sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:8px 13px;cursor:pointer}
#chessv b{font:600 12px 'Inter',sans-serif;letter-spacing:.08em;margin-right:.5em}
#chessv .k{font:500 12px 'Inter',sans-serif;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap}
html.touch #chessv .k,html.touch #chessv b{display:none}
`; document.head.appendChild(css);
const CV = document.createElement('div'); CV.id = 'chessv'; CV.lang = 'en';
CV.innerHTML = `<div class="hd"><div class="ti" data-ln="u"><svg class="ln"><path/><path/></svg><span class="dw">Chess</span></div><span class="st dw"></span><div class="x" data-ln="b"><svg class="ln"><path/><path/></svg><span class="dw"><b>X</b>leave</span></div></div>
<canvas></canvas>
<div class="ft"><span class="k dw"><b>↑ ↓ ← →</b>choose</span><span class="k dw"><b>C</b>move</span><div class="nw" data-ln="b"><svg class="ln"><path/><path/></svg><span class="dw"><b>N</b>new game</span></div></div>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="chwob" x="-4%" y="-30%" width="108%" height="160%"><feTurbulence id="chwobT" type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter></svg>`;
document.body.appendChild(CV);
const cv = CV.querySelector('canvas'), q = cv.getContext('2d'), stEl = CV.querySelector('.st'), wobT = CV.querySelector('#chwobT');
const LY = { s: 60, m: 22, dpr: 1 };/* a square in css px, the margin round the board (its letters and numbers) */
function layout() { const W = innerWidth, H = innerHeight, side = Math.max(200, Math.min(W - 32, H - 54 - 62 - 24, 680)); LY.m = Math.round(Math.max(16, side * 0.04)); LY.s = (side - LY.m * 2) / 8;
  LY.dpr = Math.min(2, devicePixelRatio || 1); cv.style.width = cv.style.height = side + 'px'; cv.width = cv.height = Math.round(side * LY.dpr); }
addEventListener('resize', () => { if (CH.open) { layout(); draw(); lines(); } });

/* the hand: a stroke from a to b in a few soft bends, never quite straight, never quite where it was (as the book's lines) */
const rnd = a => (Math.random() * 2 - 1) * a;
function seg(ax, ay, bx, by, j, first) { const L = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(1, Math.round(L / 30)), nx = -(by - ay) / L, ny = (bx - ax) / L;
  if (first) q.moveTo(ax + rnd(j * 0.4), ay + rnd(j * 0.4));
  for (let i = 1; i <= n; i++) { const t = i / n, tm = (i - 0.5) / n, k = rnd(j), e = rnd(j * 0.4); q.quadraticCurveTo(ax + (bx - ax) * tm + nx * k, ay + (by - ay) * tm + ny * k, ax + (bx - ax) * t + nx * e, ay + (by - ay) * t + ny * e); } }
function poly(P, j, closed = true) { q.beginPath(); for (let i = 0; i < P.length - (closed ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length]; seg(a[0], a[1], b[0], b[1], j, i === 0); } if (closed) q.closePath(); }
function ring(x, y, r, j) { q.beginPath(); const n = Math.max(10, Math.round(r * 0.9)), a0 = Math.random() * 6.28, ov = 0.25 + Math.random() * 0.3;
  for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (6.283 + ov), rr = r + rnd(j); i ? q.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : q.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } }

/* the pieces as drawn shapes, in a unit square (y down): a half outline turned round the middle, or the horse whole; dots and strokes on top */
const half = H => { const R = H.map(([x, y]) => [0.5 + x, y]), L = H.slice().reverse().map(([x, y]) => [0.5 - x, y]); return R.concat(L.slice(1, -1)); };
const FOOT = [[0, 0.9], [0.31, 0.9], [0.31, 0.82], [0.23, 0.78]];
const SHAPE = {
  p: { P: half([...FOOT, [0.14, 0.74], [0.1, 0.57], [0.18, 0.54], [0.18, 0.5], [0.07, 0.48], [0, 0.48]]), O: [[0.5, 0.36, 0.13]] },
  r: { P: half([...FOOT, [0.2, 0.74], [0.17, 0.38], [0.25, 0.34], [0.25, 0.17], [0.17, 0.17], [0.17, 0.23], [0.06, 0.23], [0.06, 0.17], [0, 0.17]]), L: [[[0.33, 0.38], [0.67, 0.38]]] },
  b: { P: half([...FOOT, [0.14, 0.74], [0.1, 0.58], [0.2, 0.55], [0.2, 0.51], [0.11, 0.49], [0.18, 0.37], [0.15, 0.26], [0.05, 0.16], [0, 0.15]]), O: [[0.5, 0.11, 0.045]], L: [[[0.52, 0.27], [0.6, 0.36]]] },
  q: { P: half([...FOOT, [0.15, 0.74], [0.11, 0.56], [0.21, 0.52], [0.21, 0.48], [0.13, 0.46], [0.3, 0.21], [0.2, 0.33], [0.15, 0.17], [0.07, 0.31], [0, 0.15]]), O: [[0.2, 0.19, 0.04], [0.8, 0.19, 0.04], [0.35, 0.15, 0.04], [0.65, 0.15, 0.04], [0.5, 0.12, 0.04]] },
  k: { P: half([...FOOT, [0.15, 0.74], [0.11, 0.56], [0.21, 0.52], [0.21, 0.48], [0.13, 0.46], [0.24, 0.3], [0.09, 0.25], [0.04, 0.25], [0.04, 0.18], [0.1, 0.18], [0.1, 0.12], [0.04, 0.12], [0.04, 0.05], [0, 0.05]]) },
  n: { P: [[0.19, 0.9], [0.81, 0.9], [0.81, 0.82], [0.73, 0.78], [0.71, 0.6], [0.75, 0.4], [0.69, 0.23], [0.56, 0.13], [0.5, 0.05], [0.45, 0.13], [0.35, 0.18], [0.23, 0.36], [0.18, 0.47], [0.24, 0.54], [0.35, 0.49], [0.45, 0.46], [0.37, 0.62], [0.29, 0.78], [0.19, 0.82]], D: [[0.46, 0.25, 0.03]] },
};
function drawPiece(p, x, y, s, j) { const k = p.toLowerCase(), w = p !== k, D = SHAPE[k], pad = s * 0.1, sz = s - pad * 2, X = u => x + pad + u * sz, Y = v => y + pad + v * sz;
  const fill = w ? '#f7f4ec' : '#1f1d1a', ink = w ? '#1f1d1a' : '#f7f4ec'; q.lineJoin = q.lineCap = 'round'; q.lineWidth = Math.max(1.3, s * 0.028);
  const outline = () => { poly(D.P.map(([u, v]) => [X(u), Y(v)]), j); }, dots = () => { for (const [u, v, r] of D.O || []) ring(X(u), Y(v), r * sz, j * 0.5); };
  q.save(); q.shadowColor = 'rgba(10,10,14,.55)'; q.shadowBlur = s * 0.08; q.shadowOffsetY = s * 0.02; q.fillStyle = fill; outline(); q.fill(); for (const [u, v, r] of D.O || []) { ring(X(u), Y(v), r * sz, j * 0.5); q.fill(); } q.restore();
  q.strokeStyle = ink; outline(); q.stroke(); for (const o of D.O || []) { ring(X(o[0]), Y(o[1]), o[2] * sz, j * 0.5); q.stroke(); }
  for (const [a, b] of D.L || []) { q.beginPath(); seg(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), j * 0.5, true); q.stroke(); }
  for (const [u, v, r] of D.D || []) { q.beginPath(); q.arc(X(u), Y(v), r * sz, 0, 6.283); q.fillStyle = ink; q.fill(); } }

const sqAt = s => [LY.m + (s & 7) * LY.s, LY.m + (7 - (s >> 3)) * LY.s];/* (white at the bottom) */
function draw() { if (!CH.open) return; const d = LY.dpr, s = LY.s, m = LY.m, B = s * 8; q.setTransform(d, 0, 0, d, 0, 0); q.clearRect(0, 0, cv.width, cv.height);
  const st = CH.st, b = st.b, j = Math.max(0.6, s * 0.018);
  // the board's ground a little darker than the room behind it; the dark squares a wash of paper; the last move a little brighter
  q.fillStyle = 'rgba(20,18,15,.5)'; q.fillRect(m, m, B, B);
  for (let i = 0; i < 64; i++) { const [x, y] = sqAt(i), dark = ((i & 7) + (i >> 3)) % 2 === 0, lm = CH.last && (CH.last.f === i || CH.last.t === i);
    if (dark || lm) { q.fillStyle = `rgba(247,244,236,${(dark ? 0.15 : 0) + (lm ? 0.16 : 0)})`; q.beginPath(); q.rect(x, y, s, s); q.fill(); } }
  // the grid by hand: the frame twice round, the lines between
  q.strokeStyle = '#f7f4ec'; q.lineCap = q.lineJoin = 'round'; q.save(); q.shadowColor = 'rgba(10,10,14,.6)'; q.shadowBlur = 2;
  q.lineWidth = 1.6; poly([[m, m], [m + B, m], [m + B, m + B], [m, m + B]], j * 1.2); q.stroke(); q.globalAlpha = 0.4; q.lineWidth = 1; poly([[m - 3, m - 2], [m + B + 2, m - 3], [m + B + 3, m + B + 2], [m - 2, m + B + 3]], j * 1.6); q.stroke();
  q.globalAlpha = 0.35; q.lineWidth = 1; for (let i = 1; i < 8; i++) { q.beginPath(); seg(m + i * s, m, m + i * s, m + B, j * 0.8, true); seg(m, m + i * s, m + B, m + i * s, j * 0.8, true); q.stroke(); } q.restore();
  // the letters and numbers in the margin
  q.fillStyle = 'rgba(247,244,236,.7)'; q.font = `500 ${Math.round(Math.max(9, m * 0.48))}px Inter,sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) { q.fillText('abcdefgh'[i], m + (i + 0.5) * s, m + B + m * 0.5 + 1); q.fillText(String(8 - i), m * 0.5, m + (i + 0.5) * s); }
  // check: a ring round the king in trouble
  if (inCheck(st)) { const [x, y] = sqAt(kingSq(b, st.w)); q.strokeStyle = '#e0866a'; q.lineWidth = 2.2; ring(x + s / 2, y + s / 2, s * 0.47, j); q.stroke(); }
  // the pieces
  for (let i = 0; i < 64; i++) if (b[i]) { const [x, y] = sqAt(i); drawPiece(b[i], x, y, s, j * 0.55); }
  // the chosen piece: a box round it; where it can go: a dot, or a ring round what it would take
  if (CH.sel >= 0) { const [x, y] = sqAt(CH.sel); q.strokeStyle = '#f7f4ec'; q.lineWidth = 2; poly([[x + 2, y + 2], [x + s - 2, y + 2], [x + s - 2, y + s - 2], [x + 2, y + s - 2]], j); q.stroke();
    for (const mv of legalFrom(CH.sel)) { const [tx, ty] = sqAt(mv.t); if (b[mv.t] || mv.ep) { q.lineWidth = 1.8; ring(tx + s / 2, ty + s / 2, s * 0.44, j); q.stroke(); } else { q.fillStyle = 'rgba(247,244,236,.75)'; ring(tx + s / 2, ty + s / 2, s * 0.1, j * 0.4); q.fill(); } } }
  // the keys' square: four corners
  if (CH.kbd) { const [x, y] = sqAt(CH.cur), c = s * 0.26; q.strokeStyle = '#f7f4ec'; q.lineWidth = 2.2;
    for (const [ax, ay, sx, sy] of [[x, y, 1, 1], [x + s, y, -1, 1], [x, y + s, 1, -1], [x + s, y + s, -1, -1]]) { q.beginPath(); seg(ax + sx * c, ay + sy * 1, ax + sx * 1, ay + sy * 1, j * 0.4, true); seg(ax + sx * 1, ay + sy * 1, ax + sx * 1, ay + sy * c, j * 0.4); q.stroke(); } }
  stEl.textContent = statusText(); }
function statusText() { const o = CH.over; if (o === 'mate') return CH.st.w ? 'You lose' : 'You win'; if (o === 'stale') return 'Stalemate'; if (o === 'draw') return 'Draw';
  if (CH.busy) return 'Thinking'; return inCheck(CH.st) ? 'Check' : 'Your move'; }

/* the white lines round the words (data-ln: u under, b a box), drawn again on every boil */
function lines() { for (const el of CV.querySelectorAll('[data-ln]')) { const w = el.offsetWidth, h = el.offsetHeight, sv = el.firstChild; if (!w || !sv) continue; sv.setAttribute('width', w); sv.setAttribute('height', h);
  const P = el.dataset.ln === 'b' ? [[0, 0, w, 0], [w, 0, w, h], [w, h, 0, h], [0, h, 0, 0]] : [[0, h - 1, w, h - 1]], f1 = v => v.toFixed(1);
  const path = j => P.map(([a, b, c, e]) => { const L = Math.hypot(c - a, e - b) || 1, ux = (c - a) / L, uy = (e - b) / L, o1 = 1.5 + rnd(1.5), o2 = 1.5 + rnd(1.5), ax = a - ux * o1, ay = b - uy * o1, bx = c + ux * o2, by = e + uy * o2, nx = -uy, ny = ux, k = rnd(j);
    return `M${f1(ax)} ${f1(ay)} Q${f1((ax + bx) / 2 + nx * k)} ${f1((ay + by) / 2 + ny * k)} ${f1(bx)} ${f1(by)}`; }).join(' ');
  sv.firstChild.setAttribute('d', path(0.9)); sv.lastChild.setAttribute('d', path(1.4)); } }
const BOIL = { id: 0, k: 1 };
function boil(on) { clearInterval(BOIL.id); BOIL.id = 0; if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  BOIL.id = setInterval(() => { if (document.hidden) return; BOIL.k = BOIL.k % 6 + 1; wobT.setAttribute('seed', BOIL.k); lines(); draw(); }, 120); }/* (eight times a second, like the book) */

// ---------------------------------------------------------------- the game
const legalFrom = s => moves(CH.st).filter(m => m.f === s);
function play(m) { const took = !!m.c; CH.st = make(CH.st, m); CH.last = m; CH.sel = -1; knock(took); const s = status(CH.st); CH.over = s === 'mate' || s === 'stale' || s === 'draw' ? s : ''; rebuild(); draw(); }
function reply() { CH.busy = true; draw(); clearTimeout(CH.tid);
  CH.tid = setTimeout(() => { const m = bestMove(CH.st, 3); CH.busy = false; if (m) play(m); else draw(); }, 520 + Math.random() * 380); }/* (a short pause, as if it were thinking) */
function pick(s) { if (CH.busy || CH.over || !CH.st.w) return; const p = CH.st.b[s];
  if (CH.sel >= 0) { const m = legalFrom(CH.sel).find(m => m.t === s); if (m) { play(m); if (!CH.over) reply(); return; } }
  CH.sel = p && p === p.toUpperCase() && legalFrom(s).length ? (CH.sel === s ? -1 : s) : -1; draw(); }
export function newGame() { clearTimeout(CH.tid); CH.st = startPos(); CH.sel = -1; CH.last = null; CH.busy = false; CH.over = ''; CH.cur = 12; rebuild(); draw(); }
/* a position by hand (tests): b as 64 letters, a1 first ('.' empty) */
export function setPos(str, w = true, cs = '') { clearTimeout(CH.tid); CH.st = { b: [...str].map(c => c === '.' ? '' : c), w, cs, ep: -1, hm: 0 }; CH.sel = -1; CH.last = null; CH.busy = false; CH.over = ''; rebuild(); draw(); }

// ---------------------------------------------------------------- in and out
export function openChess() { if (ACT.on || CH.open) return; ACT.on = 'chess'; ACT.t = 0; ACT.hint = ''; ACT.onStop = closeChess; S.homeUI = true; CH.open = true;
  document.body.classList.add('tvfocus'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} dog.sitReq = true;
  CV.classList.add('on'); layout(); draw(); lines(); boil(true); requestAnimationFrame(() => CV.classList.add('in')); setTimeout(() => CV.classList.add('in'), 30); }
function closeChess() { CH.open = false; CH.sel = -1; dog.sitReq = false; boil(false); CV.classList.remove('in'); setTimeout(() => { if (!CH.open) CV.classList.remove('on'); }, 360); }
/* (the AI's move still lands while the view is shut: the table shows it) */
cv.addEventListener('pointerdown', e => { if (!CH.open || e.button) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left - LY.m, y = e.clientY - r.top - LY.m;
  if (x < 0 || y < 0 || x >= LY.s * 8 || y >= LY.s * 8) return; const f = Math.floor(x / LY.s), rk = 7 - Math.floor(y / LY.s); CH.kbd = false; CH.cur = rk * 8 + f; pick(CH.cur); });
CV.querySelector('.x').addEventListener('click', () => { if (CH.open && ACT.on === 'chess') stopAct(); });
CV.querySelector('.nw').addEventListener('click', () => { if (CH.open) newGame(); });
/* keys while it's open (capture: before home.js and the game): the arrows choose, C moves, X or walking off leaves; Esc is the menu's */
addEventListener('keydown', e => { if (!CH.open || ACT.on !== 'chess' || S.menuOpen || e.metaKey || e.ctrlKey) return; const k = e.code; if (k === 'Escape') return; if (/^Key[WASD]$/.test(k)) { if (!e.repeat) stopAct(); return; } e.preventDefault(); e.stopImmediatePropagation();
  if (k === 'KeyX') { if (!e.repeat) stopAct(); return; }
  const dir = { ArrowUp: 8, ArrowDown: -8, ArrowLeft: -1, ArrowRight: 1 }[k];
  if (dir) { const f = (CH.cur & 7) + (dir === 1 ? 1 : dir === -1 ? -1 : 0), r = (CH.cur >> 3) + (dir === 8 ? 1 : dir === -8 ? -1 : 0); if (CH.kbd && f >= 0 && f < 8 && r >= 0 && r < 8) CH.cur = r * 8 + f; CH.kbd = true; draw(); return; }/* (the first press shows where it is) */
  if ((k === 'KeyC' || k === 'Enter' || k === 'Space' || k === 'NumpadEnter') && !e.repeat) { if (!CH.kbd) { CH.kbd = true; draw(); return; } pick(CH.cur); return; }
  if (k === 'KeyN' && !e.repeat) newGame(); }, true);
setInterval(() => { if (CH.open && ACT.on !== 'chess') closeChess(); }, 250);/* (left some other way: out of the flat, the menu's Home) */
try { window.__mikoChess = { CH, openChess, newGame, setPos, pick, draw }; } catch (e) {}/* (for tests) */
