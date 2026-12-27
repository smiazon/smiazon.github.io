// The box art of the big games (2026-12-27, the owner: "make each of the AAA thumbnails more simple and unique with real simple but captivating styles").
// One picture, one idea, two or three flat colours each. 600 x 840, painted in code. SILO 5 keeps its face.
const W = 600, H = 840, TAU = Math.PI * 2, SANS = '"Helvetica Neue", Inter, Arial, sans-serif', COND = 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif', FUT = 'Futura, "Avenir Next", "Century Gothic", sans-serif', HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive', MONO = '"Courier New", Menlo, monospace';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const poly = (g, p, f) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } };
const disc = (g, x, y, r, f, ry = r, a = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, r, ry, a, 0, TAU); g.fill(); };
const line = (g, p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const lin = (g, y0, y1, S, x0 = 0, x1 = 0) => { const q = g.createLinearGradient(x0, y0, x1, y1); S.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
const rad = (g, x, y, r, S) => { const q = g.createRadialGradient(x, y, 0, x, y, r); S.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
/** Words set to an exact width. */
function words(g, t, x, y, w, size, font, fill, o = {}) { g.save(); g.font = font.replace('$', size); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const m = g.measureText(t).width; g.translate(x, y); if (o.turn) g.rotate(o.turn); if (o.slant) g.transform(1, 0, o.slant, 1, 0, 0); g.scale(w ? w / m : 1, 1); if (o.under) { g.fillStyle = o.under; g.fillText(t, o.dx ?? 5, o.dy ?? 5); } if (o.edge) { g.lineJoin = 'round'; g.lineWidth = o.ew || 8; g.strokeStyle = o.edge; g.strokeText(t, 0, 0); } g.fillStyle = fill; g.fillText(t, 0, 0); g.restore(); }
function grain(g, rnd, a) { const im = g.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(im, 0, 0); }
const flat = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };

// ------------------------------------------------------------------ KILLCAM: a sun cut in two by one straight line
function killcam(g, r) {
  flat(g, '#ece5d6'); const cx = 300, cy = 372, R = 214, a = -0.42, ux = Math.cos(a), uy = Math.sin(a);
  for (const [s, d] of [[-1, 30], [1, 30]]) { g.save(); g.beginPath(); g.translate(cx, cy); g.rotate(a); g.rect(-700, s < 0 ? -700 : 0, 1400, 700); g.clip(); g.rotate(-a); disc(g, ux * d * s, uy * d * s + s * 7, R, '#ff4a14'); g.restore(); }
  line(g, [[cx - ux * 520, cy - uy * 520], [cx + ux * 250, cy + uy * 250]], 3, '#14120e');
  g.save(); g.translate(cx + ux * 262, cy + uy * 262); g.rotate(a); g.fillStyle = '#14120e'; g.beginPath(); g.moveTo(-26, -9); g.lineTo(8, -9); g.quadraticCurveTo(30, -7, 36, 0); g.quadraticCurveTo(30, 7, 8, 9); g.lineTo(-26, 9); g.fill(); g.restore();
  words(g, 'KILLCAM', 48, 772, 504, 118, `900 $px ${SANS}`, '#14120e'); grain(g, r, 9);
}

// ------------------------------------------------------------------ DEAD SHIFT: a door left ajar, and who is standing in it
function deadshift(g, r) {
  flat(g, '#0b1512'); g.fillStyle = lin(g, 470, 840, [[0, '#f2b43c'], [1, '#5a3a10']]); poly(g, [[252, 500], [352, 500], [520, 840], [96, 840]]); g.fill();
  g.fillStyle = '#ffd566'; g.fillRect(252, 138, 100, 362); poly(g, [[352, 138], [428, 100], [428, 548], [352, 500]], '#17302a'); disc(g, 414, 330, 6, '#ffd566');
  const K = '#0b1512'; disc(g, 306, 236, 21, K, 25, 0.24); poly(g, [[284, 270], [326, 264], [334, 386], [326, 500], [310, 500], [306, 404], [298, 500], [281, 500], [278, 386]], K); line(g, [[286, 278], [268, 344], [276, 418]], 12, K); line(g, [[326, 274], [342, 340], [333, 432]], 12, K);
  g.globalAlpha = 0.92; poly(g, [[281, 500], [328, 500], [352, 690], [344, 800], [262, 800], [256, 690]], K); disc(g, 300, 826, 40, K, 50); line(g, [[276, 540], [214, 690], [196, 840]], 20, K); line(g, [[336, 540], [392, 700], [420, 840]], 20, K); g.globalAlpha = 1;
  words(g, 'DEAD SHIFT', 60, 82, 480, 62, `900 $px ${MONO}`, '#f3ead2'); grain(g, r, 12);
}

// ------------------------------------------------------------------ NIGHTLINE: a road that is one line of light, tied round the moon
function nightline(g, r) {
  flat(g, '#101440'); disc(g, 356, 262, 142, '#ffe9c2');
  const C = new Path2D(); C.moveTo(-40, 660); C.bezierCurveTo(180, 690, 520, 650, 300, 520); C.bezierCurveTo(170, 445, 60, 260, 250, 262); C.bezierCurveTo(430, 264, 590, 240, 548, 346); C.bezierCurveTo(520, 420, 420, 402, 392, 356);
  g.lineCap = 'round'; for (const [w, c] of [[50, '#101440'], [32, '#ff3d6e'], [4, '#ffe9c2']]) { g.lineWidth = w; g.strokeStyle = c; if (w === 4) g.setLineDash([22, 26]); g.stroke(C); g.setLineDash([]); }
  g.save(); g.translate(205, 446); g.rotate(-2.42); g.fillStyle = '#ffe9c2'; g.beginPath(); g.roundRect(-26, -12, 52, 24, 9); g.fill(); g.fillStyle = '#101440'; g.beginPath(); g.roundRect(-8, -9, 20, 18, 5); g.fill(); g.restore();
  words(g, 'NIGHTLINE', 50, 782, 500, 86, `800 $px ${FUT}`, '#ffe9c2'); grain(g, r, 9);
}

// ------------------------------------------------------------------ BANQUITAS: the ball has the best seat
function banquitas(g, r) {
  flat(g, '#1f8a4c'); g.fillStyle = '#f4f1e4'; g.fillRect(0, 588, W, 9); g.strokeStyle = '#f4f1e4'; g.lineWidth = 9; g.beginPath(); g.arc(300, 592, 236, Math.PI, 0); g.stroke();
  const cx = 300, cy = 374, R = 132; disc(g, cx, cy, R, '#f4f1e4'); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip(); const pent = (x, y, q, a, sx = 1) => poly(g, Array.from({ length: 5 }, (_, i) => [x + Math.sin(a + i / 5 * TAU) * q * sx, y - Math.cos(a + i / 5 * TAU) * q]), '#15151a');
  pent(cx, cy, 47, 0.2); for (let i = 0; i < 5; i++) { const a = 0.2 + i / 5 * TAU, b = a + TAU / 10; line(g, [[cx + Math.sin(a) * 44, cy - Math.cos(a) * 44], [cx + Math.sin(a) * 92, cy - Math.cos(a) * 92]], 6, '#15151a'); pent(cx + Math.sin(a) * 124, cy - Math.cos(a) * 124, 42, a + Math.PI); void b; } g.restore();
  g.fillStyle = '#ffc42e'; g.beginPath(); g.roundRect(128, 502, 344, 32, 10); g.fill(); for (const x of [166, 412]) g.fillRect(x, 534, 22, 92); g.fillStyle = '#d99a10'; g.fillRect(188, 566, 224, 14);
  words(g, 'BANQUITAS', 44, 770, 512, 104, `900 italic $px ${SANS}`, '#f4f1e4'); grain(g, r, 9);
}

// ------------------------------------------------------------------ MARROW SPRING: a backbone that is also a spring
function marrow(g, r) {
  flat(g, '#ff6f91'); const N = 9; for (let i = 0; i < N; i++) { const y = 640 - i * 47, x = 300 + Math.sin(i * 0.72) * 30, w = 98 - i * 5, t = i % 2 ? 0.16 : -0.16; g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = '#25304f'; g.beginPath(); g.roundRect(-w, -9, w * 2, 27, 13); g.fill(); g.fillStyle = '#fbf3e2'; g.beginPath(); g.roundRect(-w, -15, w * 2, 26, 13); g.fill(); for (const s of [-1, 1]) disc(g, s * w, -2, 17, '#fbf3e2'); g.restore(); }
  const hx = 300 + Math.sin(9 * 0.72) * 30, hy = 150; disc(g, hx, hy, 66, '#fbf3e2', 60); g.fillStyle = '#fbf3e2'; g.beginPath(); g.roundRect(hx - 38, hy + 26, 76, 56, 16); g.fill(); disc(g, hx - 25, hy + 6, 18, '#25304f', 21); disc(g, hx + 25, hy + 6, 18, '#25304f', 21); disc(g, hx - 20, hy, 5, '#fbf3e2'); disc(g, hx + 30, hy, 5, '#fbf3e2'); poly(g, [[hx, hy + 24], [hx - 7, hy + 38], [hx + 7, hy + 38]], '#25304f'); for (const x of [-18, 0, 18]) line(g, [[hx + x, hy + 56], [hx + x, hy + 74]], 4, '#25304f');
  disc(g, 300, 694, 120, '#d94b70', 13); words(g, 'Marrow Spring', 62, 790, 476, 74, `700 $px ${HAND}`, '#25304f'); grain(g, r, 10);
}

// ------------------------------------------------------------------ MABEL: two cups, and one thread of steam
function mabel(g, r) {
  flat(g, '#f7e7da'); disc(g, 300, 330, 178, '#f3c3b4'); g.fillStyle = '#7b4a55'; g.fillRect(0, 588, W, 7);
  const cup = (x, c, s) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - 62, 486); g.lineTo(x + 62, 486); g.quadraticCurveTo(x + 58, 586, x + 26, 588); g.lineTo(x - 26, 588); g.quadraticCurveTo(x - 58, 586, x - 62, 486); g.fill(); g.strokeStyle = c; g.lineWidth = 13; g.beginPath(); g.arc(x + s * 66, 524, 23, 0, TAU); g.stroke(); disc(g, x, 487, 62, '#5a3a4a', 10); }; cup(188, '#d9636a', -1); cup(412, '#4f7f86', 1);
  g.strokeStyle = '#fffaf2'; g.lineCap = 'round'; g.lineWidth = 11; g.beginPath(); g.moveTo(188, 470); g.bezierCurveTo(170, 430, 236, 416, 300, 398); g.bezierCurveTo(424, 330, 420, 214, 352, 210); g.bezierCurveTo(318, 208, 304, 236, 300, 258); g.bezierCurveTo(296, 236, 282, 208, 248, 210); g.bezierCurveTo(180, 214, 176, 330, 300, 398); g.bezierCurveTo(364, 416, 430, 430, 412, 470); g.stroke();
  words(g, 'Mabel', 178, 748, 244, 116, 'italic 400 $px Baskerville, Georgia, serif', '#5a3a4a'); grain(g, r, 8);
}

// ------------------------------------------------------------------ MIKO'S LIFE LITE: Miko folded out of a handful of triangles
function lite(g, r) {
  flat(g, '#2fb6b0'); const A = '#f08a3c', B = '#d96a24', C = '#ffb066', D = '#b84f16', E = '#fff1dc', K = '#22203a';
  poly(g, [[0, 600], [150, 540], [330, 610], [470, 560], [600, 612], [600, 840], [0, 840]], '#ffd34d'); poly(g, [[0, 600], [150, 540], [210, 840], [0, 840]], '#f3bd2e');
  poly(g, [[214, 640], [268, 420], [356, 440], [402, 640]], A); poly(g, [[214, 640], [268, 420], [300, 640]], B); poly(g, [[300, 640], [318, 470], [356, 640]], E);
  poly(g, [[246, 440], [226, 262], [318, 222], [370, 330], [352, 450]], A); poly(g, [[226, 262], [318, 222], [300, 330]], C); poly(g, [[246, 440], [226, 262], [300, 330]], B); poly(g, [[318, 222], [370, 330], [300, 330]], '#f79a4e');
  poly(g, [[300, 330], [370, 330], [498, 372], [488, 402], [352, 420]], C); poly(g, [[352, 420], [488, 402], [440, 424]], E); poly(g, [[476, 364], [506, 376], [488, 398]], K); disc(g, 326, 304, 11, K); disc(g, 330, 300, 3.5, E);
  poly(g, [[262, 247], [206, 214], [150, 262], [176, 344], [238, 312]], D); poly(g, [[262, 247], [206, 214], [150, 262], [214, 282]], B); poly(g, [[318, 222], [292, 186], [254, 200], [250, 252]], D);
  poly(g, [[262, 440], [354, 440], [360, 468], [262, 470]], '#e8344e');
  words(g, 'LITE', 156, 790, 288, 116, `900 italic $px ${SANS}`, K); words(g, 'MIKO’S LIFE', 156, 692, 288, 40, `900 $px ${SANS}`, K); grain(g, r, 7);
}

// ------------------------------------------------------------------ CODESCAPE: an island of letters, hanging in nothing
function codescape(g, r) {
  flat(g, '#0b0b12'); g.textAlign = 'center'; g.textBaseline = 'middle'; const S = 15, put = (x, y, t, c) => { g.fillStyle = c; g.font = `800 17px ${MONO}`; g.fillText(t, x, y); }, pick = (t) => t[Math.floor(r() * t.length)];
  for (let y = 120; y < 640; y += S) for (let x = 60; x < 550; x += 11) { const u = (x - 300) / 210, d = y - 372, mt = 372 - Math.max(0, 210 * (1 - Math.abs(x - 252) / 104)), low = 372 + 214 * Math.sqrt(Math.max(0, 1 - u * u)) * (0.72 + 0.28 * Math.sin(x * 0.09)) * (1 - 0.35 * Math.abs(u));
    if (Math.abs(u) > 1) continue; if (x > 428 && x < 462 && y > 366) { if (r() < 0.93 - (y - 366) / 420) put(x, y, pick('01'), y < 470 ? '#8fffe0' : '#3aa89a'); continue; }
    if (d < 0 && y > mt) put(x, y, pick('/\\^A'), y < mt + 46 ? '#f4f0ff' : '#8a78ff'); else if (d >= 0 && d < 30) put(x, y, pick('wWvY'), '#7dff7a'); else if (d >= 30 && y < low) put(x, y, pick('{}();=#'), d < 90 ? '#ff9a5a' : '#9a4a3a'); }
  words(g, 'CODESCAPE', 60, 772, 480, 82, `800 $px ${MONO}`, '#8fffe0');
}

export const NEW = { killcam, deadshift, nightline, banquitas, marrow, mabel, lite, codescape };
export const NEWSPINE = { codescape: ['#0b0b12', '#050508', '#8fffe0', `800 $px ${MONO}`], killcam: ['#ff4a14', '#d93a0a', '#14120e', `900 $px ${SANS}`], deadshift: ['#17302a', '#0b1512', '#ffd566', `900 $px ${MONO}`], nightline: ['#101440', '#0a0c2c', '#ffe9c2', `800 $px ${FUT}`], banquitas: ['#1f8a4c', '#14663a', '#f4f1e4', `900 italic $px ${SANS}`], marrow: ['#ff6f91', '#d94b70', '#25304f', `700 $px ${HAND}`], mabel: ['#f3c3b4', '#e0a090', '#5a3a4a', `italic 400 $px Baskerville, Georgia, serif`], lite: ['#2fb6b0', '#1f8f8a', '#22203a', `900 italic $px ${SANS}`] };
