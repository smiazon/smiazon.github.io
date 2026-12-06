// ============================================================================
//  The kid's drawing itself (2026-12-06): pure pixels, no canvas calls, so it is the same drawing on every load (seeded) and can be
//  painted anywhere (kiddrawing.js puts it on the book). An open cahier, two pages side by side (CW x CH, the spine in the middle):
//  the left page some letter practice, the right page the drawing: a lopsided shaded heart, "family" pressed hard (the y backwards,
//  an erased first try under it), dad and mum as stick people holding hands, and Miko bigger and drawn with more care, the sun in the
//  corner, grass along the bottom. Pencil as a hand makes it: each stroke a polyline with a slow hand wobble (not per-point noise),
//  pressure that ramps in, tails off and drifts, graphite laid as grains into the paper's tooth (light specks where the paper is low),
//  overshoot at corners, a few strokes gone over twice, a rubbed-out mistake with its ghost and smudge.
// ============================================================================
export const KW = 2048, KH = 1324, KPW = 1024;
function rngF(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y, s) => { const gx = x / s, gy = y / s, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy + 9999), b = hash(ix + 1, iy + 9999), c = hash(ix, iy + 10000), d = hash(ix + 1, iy + 10000); return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; };
/* the paper's tooth: fine grain and a softer mottle; low spots take less graphite */
const tooth = (x, y) => 0.5 * hash(x, y) + 0.5 * vnoise(x, y, 3.2);

export function paintKid() {
  const R = rngF(20261206), G = new Float32Array(KW * KH);
  let OX = 0;/* (which page: 0 the left, KPW the right) */
  // ---------------------------------------------------------------- laying graphite
  const dep = (x, y, a, pr) => { x += OX; const ix = Math.floor(x), iy = Math.floor(y); if (ix < 0 || iy < 0 || ix >= KW - 1 || iy >= KH - 1) return; const fx = x - ix, fy = y - iy;
    for (let k = 0; k < 4; k++) { const px = ix + (k & 1), py = iy + (k >> 1), w = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy); if (w < 0.02) continue;
      const t = tooth(px, py), v = a * w * Math.min(1, t * 1.5 + pr * 0.35 - 0.2); if (v <= 0) continue; const i = py * KW + px; G[i] += v * (1 - G[i]); } };
  /* one stroke: P the path (any spacing), o.w width px, o.p pressure, o.wob the hand's wobble px, o.tail the lift-off length */
  function stroke(P, o = {}) {
    const w = o.w ?? 3.2, pr = o.p ?? 0.8, wob = o.wob ?? 2.2, S = [];
    for (let i = 0; i < P.length - 1; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.1)); for (let j = 0; j < n; j++) S.push([x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n]); }
    S.push(P[P.length - 1]); const L = S.length * 1.1;
    const l1 = 45 + R() * 60, l2 = 12 + R() * 9, f1 = R() * 6.3, f2 = R() * 6.3, a1 = wob * (0.7 + R() * 0.6), a2 = wob * 0.28, lp = 25 + R() * 70, fp = R() * 6.3, tail = o.tail ?? 14 + R() * 16;
    for (let k = 0; k < S.length; k++) {
      const s = k * 1.1, A = S[Math.max(0, k - 3)], B = S[Math.min(S.length - 1, k + 3)]; let tx = B[0] - A[0], ty = B[1] - A[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl; const nx = -ty, ny = tx;
      const off = a1 * Math.sin(s / l1 + f1) + a2 * Math.sin(s / l2 + f2), x = S[k][0] + nx * off, y = S[k][1] + ny * off;
      let p = pr * Math.min(1, (s + 4) / 12) * Math.min(1, (L - s + 3) / tail) * (0.8 + 0.2 * Math.sin(s / lp + fp)); if (s < 5) p *= 1.18;/* (the press at the start) */
      const ww = w * (0.75 + 0.35 * p), m = Math.ceil(ww * 2.6);
      for (let j = 0; j < m; j++) { const r = (R() + R() - 1) * ww * 0.55, t = (R() - 0.5) * 1.3; dep(x + nx * r + tx * t, y + ny * r + ty * t, 0.36 * p * (0.55 + 0.45 * R()), p); } } }
  // ---------------------------------------------------------------- shapes a hand makes
  const cr = (P, closed = false, n = 8) => { const out = [], m = P.length, g = i => closed ? P[(i + m) % m] : P[Math.max(0, Math.min(m - 1, i))];
    for (let i = 0; i < (closed ? m : m - 1); i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
    out.push(closed ? P[0] : P[m - 1]); return out; };
  /* an ellipse as a hand goes round one: the radius drifts, it starts at a0 and runs sw radians (over 2PI: past the start, the overshoot) */
  const ell = (cx, cy, rx, ry, a0, sw, rw = 0.05) => { const out = [], n = Math.max(48, Math.ceil(Math.abs(sw) * Math.max(rx, ry) / 3)), ph = R() * 6.3, ph2 = R() * 6.3;
    for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + sw * t, k = 1 + rw * Math.sin(a * 2 + ph) + rw * 0.5 * Math.sin(a * 3 + ph2) + rw * 0.8 * t; out.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return out; };
  const seg = (x0, y0, x1, y1, bow = 0) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, l = Math.hypot(x1 - x0, y1 - y0) || 1, cx = mx - (y1 - y0) / l * bow, cy = my + (x1 - x0) / l * bow, out = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, u = 1 - t; out.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]); } return out; };
  const dot = (x, y, r = 5, p = 1) => stroke(ell(x, y, r, r * 0.9, R() * 6, -Math.PI * 2 * 2.6, 0.25).map(([a, b], i, A) => { const k = 1 - 0.75 * i / A.length; return [x + (a - x) * k, y + (b - y) * k]; }), { w: 3, p, wob: 0.5, tail: 4 });
  const inside = (Pl, x, y) => { let c = false; for (let i = 0, j = Pl.length - 1; i < Pl.length; j = i++) { const [xi, yi] = Pl[i], [xj, yj] = Pl[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  /* shading the way a kid does: one long zigzag back and forth across the shape, running over its line now and then */
  function scribble(Pl, ang, gap, o = {}, keep = () => true) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of Pl) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rr = Math.hypot(x1 - x0, y1 - y0) / 2, pts = []; let dir = 1;
    for (let d = -rr; d <= rr; d += gap * (0.75 + R() * 0.5)) { let a = null, b = null; for (let t = -rr; t <= rr; t += 2) { const x = cx + ca * t - sa * d, y = cy + sa * t + ca * d; if (inside(Pl, x, y) && keep(x, y)) { if (a === null) a = t; b = t; } }
      if (a === null) continue; const ov = o.over ?? 9; a -= R() * ov - 2; b += R() * ov - 2; const [s, e] = dir > 0 ? [a, b] : [b, a]; dir = -dir;
      pts.push([cx + ca * s - sa * d, cy + sa * s + ca * d], [cx + ca * e - sa * d, cy + sa * e + ca * d]); }
    for (let i = 0; i < pts.length; i += 14 + Math.floor(R() * 10)) stroke(pts.slice(Math.max(0, i - 1), i + 24), { w: o.w ?? 2.6, p: o.p ?? 0.55, wob: 1.2, tail: 8 }); }/* (lifted now and then: a new pass) */
  const heart = (cx, cy, s, lop = 0.12) => cr([[cx + s * 0.04, cy + s * 0.98], [cx - s * 0.5, cy + s * 0.5], [cx - s * (0.95 + lop), cy - s * 0.02], [cx - s * (0.9 + lop), cy - s * 0.5], [cx - s * 0.55, cy - s * 0.78],
    [cx - s * 0.15, cy - s * 0.66], [cx + s * 0.01, cy - s * 0.38], [cx + s * 0.22, cy - s * 0.72], [cx + s * 0.62, cy - s * 0.8], [cx + s * 0.9, cy - s * 0.45], [cx + s * 0.82, cy + s * 0.1], [cx + s * 0.42, cy + s * 0.6], [cx - s * 0.04, cy + s * 1.06]], false, 10);
  const erase = (cx, cy, rx, ry, str = 0.85) => { const ph = R() * 6.3; for (let y = Math.floor(cy - ry * 1.3); y < cy + ry * 1.3; y++) for (let x = Math.floor(cx - rx * 1.3); x < cx + rx * 1.3; x++) {
      const X = x + OX; if (X < 0 || y < 0 || X >= KW || y >= KH) continue; const a = Math.atan2((y - cy) / ry, (x - cx) / rx), k = 1 + 0.18 * Math.sin(a * 3 + ph) + 0.1 * Math.sin(a * 7 + ph * 2), d = Math.hypot((x - cx) / rx, (y - cy) / ry) / k;
      if (d > 1.15) continue; const f = Math.min(1, (1.15 - d) / 0.3), i = y * KW + X; G[i] *= 1 - str * f * (0.85 + 0.15 * hash(X, y)); G[i] += 0.028 * f * vnoise(X, y, 14) * (1 - G[i]); } };/* (the rubbed-out patch: a grey haze where it was) */
  const smudge = (cx, cy, rx, ry, amt) => { for (let y = Math.floor(cy - ry); y < cy + ry; y++) for (let x = Math.floor(cx - rx); x < cx + rx; x++) { const X = x + OX; if (X < 0 || y < 0 || X >= KW || y >= KH) continue;
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d > 1) continue; const i = y * KW + X, v = amt * (1 - d) * (1 - d) * (0.5 + vnoise(X, y, 6)); G[i] += v * (1 - G[i]); } };
  // ---------------------------------------------------------------- the letters, as a 6 year old prints them: unit box, y 0 the top of a tall letter, 1 the line, 1.45 a tail
  const TAU = Math.PI * 2, gl = {
    f: [{ s: 1, p: [[0.82, 0.1], [0.6, -0.02], [0.38, 0.05], [0.3, 0.3], [0.31, 1.0]] }, { p: [[0.0, 0.47], [0.72, 0.43]] }],
    a: [{ e: [0.42, 0.73, 0.33, 0.28, -0.6, -TAU * 1.04] }, { p: [[0.77, 0.44], [0.79, 1.03]] }],
    m: [{ s: 1, p: [[0.06, 0.46], [0.06, 1.01], [0.07, 0.7], [0.2, 0.48], [0.36, 0.5], [0.43, 0.68], [0.43, 1.0]] }, { s: 1, p: [[0.43, 0.68], [0.58, 0.48], [0.74, 0.5], [0.81, 0.68], [0.82, 1.02]] }],
    i: [{ p: [[0.3, 0.48], [0.31, 1.01]] }, { d: [0.33, 0.27] }],
    l: [{ p: [[0.32, -0.02], [0.3, 1.01]] }],
    y: [{ p: [[0.04, 0.46], [0.46, 0.9]] }, { s: 1, p: [[0.86, 0.45], [0.6, 0.85], [0.44, 1.16], [0.35, 1.36]] }],
    M: [{ p: [[0.05, 1.01], [0.09, -0.01], [0.48, 0.62], [0.86, -0.02], [0.9, 1.02]] }],
    k: [{ p: [[0.18, -0.02], [0.2, 1.01]] }, { p: [[0.76, 0.42], [0.22, 0.72], [0.82, 1.02]] }],
    o: [{ e: [0.45, 0.73, 0.34, 0.28, -1.7, -TAU * 1.08] }],
    1: [{ p: [[0.2, 0.25], [0.55, -0.01], [0.55, 1.01]] }],
    2: [{ s: 1, p: [[0.1, 0.25], [0.35, 0.02], [0.68, 0.08], [0.72, 0.36], [0.12, 1.0]] }, { p: [[0.1, 1.0], [0.86, 0.97]] }],
    3: [{ s: 1, p: [[0.1, 0.12], [0.5, -0.01], [0.76, 0.2], [0.42, 0.48]] }, { s: 1, p: [[0.4, 0.48], [0.8, 0.68], [0.56, 1.0], [0.1, 0.9]] }],
    4: [{ p: [[0.62, 1.02], [0.6, -0.01], [0.05, 0.66], [0.9, 0.64]] }],
    5: [{ p: [[0.8, 0.02], [0.24, 0.03], [0.2, 0.42]] }, { s: 1, p: [[0.2, 0.42], [0.6, 0.36], [0.82, 0.66], [0.55, 0.99], [0.12, 0.88]] }] },
    gw = { f: 0.55, a: 0.78, m: 0.95, i: 0.36, l: 0.36, y: 0.75, M: 0.95, k: 0.7, o: 0.78, 1: 0.55, 2: 0.75, 3: 0.75, 4: 0.8, 5: 0.75, ' ': 0.45 };
  /* writing a word: each letter its own size, lean and bump off the line; back: the letters drawn mirrored; o.idot a heart for the i's dot */
  function write(t, x, y, sz, o = {}) { let cx = x;
    for (let n = 0; n < t.length; n++) { const c = t[n], k = (o.vary ?? 0.2), s = sz * (1 - k + R() * 2 * k), wf = gw[c] ?? 0.7, w = s * wf, by = y + (o.slope || 0) * (cx - x) + (R() - 0.5) * sz * 0.14, rot = (R() - 0.5) * (o.lean ?? 0.24), back = o.back && o.back.includes(n);
      if (gl[c]) { const ca = Math.cos(rot), sa = Math.sin(rot), T = ([u, v]) => { u = back ? 1 - u : u; const px = (u - 0.5) * w * 1.25, py = (v - 1) * s; return [cx + w / 2 + px * ca - py * sa, by + px * sa + py * ca]; };
        for (const g of gl[c]) { const so = { w: o.w ?? 3.2, p: (o.p ?? 0.85) * (0.9 + R() * 0.2), wob: o.wob ?? 1.6 };
          if (g.p) stroke((g.s ? cr(g.p, false, 8) : g.p.flatMap((q, i, A) => i ? seg(...A[i - 1], ...q, (R() - 0.5) * 0.05).slice(1) : [q])).map(T), so);
          else if (g.e) { const [ex, ey, rx, ry, a0, sw] = g.e; stroke(ell(0, 0, rx, ry, back ? Math.PI - a0 : a0, back ? -sw : sw, 0.06).map(([u, v]) => T([ex + u, ey + v])), so); }
          else if (g.d) { const [dx, dy] = T(g.d); if (o.idot) stroke(heart(dx, dy - s * 0.06, s * 0.17, 0.15), { ...so, w: so.w * 0.8 }); else dot(dx, dy, s * 0.035, so.p); } } }
      cx += w + sz * (o.gap ?? 0.14) * (0.6 + R() * 0.8); }
    return cx; }

  // ================================================================ the left page: letter practice on the lines, lighter
  OX = 0;
  write('1 2 3 4 5', 150, 279, 58, { p: 0.6, w: 2.6, back: [4], gap: 0.25 });/* (the 3 the wrong way round) */
  write('a a a a a a a', 150, 408, 44, { p: 0.55, w: 2.5, back: [6, 10], gap: 0.3 });
  write('Miko Miko', 150, 537, 62, { p: 0.6, w: 2.6, gap: 0.2 });
  stroke(cr([[60, 650], [72, 618], [86, 650], [54, 630], [92, 632], [60, 652]], false, 6), { w: 2.4, p: 0.5, wob: 0.8 });/* a star in the margin */
  stroke(seg(150, 700, 420, 690, 6), { w: 2.2, p: 0.35, wob: 1.5 });/* (a line tried and left) */

  // ================================================================ the right page: the drawing
  OX = KPW;
  /* first: "famly", a go at the word that came out wrong, rubbed out (its ghost and a haze stay under the right one) */
  write('famly', 176, 520, 128, { p: 0.75, w: 3.4, slope: -0.035, back: [4] });
  erase(330, 470, 210, 95, 0.83);
  /* and a back leg drawn too far out, rubbed out too */
  stroke(cr([[958, 900], [975, 980], [962, 1050], [966, 1120]]), { w: 3, p: 0.8, wob: 1.3 }); erase(965, 1010, 30, 120, 0.86);

  // the sun in the corner, its rays all different
  stroke(ell(1046, -26, 150, 140, Math.PI * 0.46, Math.PI * 0.6, 0.04), { w: 3.4, p: 0.8, wob: 1.8 });
  scribble(ell(1046, -26, 146, 136, Math.PI * 0.4, Math.PI * 0.75, 0.04).concat([[1060, -40]]), 0.4, 13, { p: 0.35, w: 2.4, over: 6 });
  for (let a = Math.PI * 0.53; a < Math.PI * 1.0; a += Math.PI * (0.06 + R() * 0.035)) { const r0 = 168 + R() * 10, r1 = 205 + R() * 55; stroke(seg(1046 + Math.cos(a) * r0, -26 + Math.sin(a) * r0, 1046 + Math.cos(a + 0.04) * r1, -26 + Math.sin(a + 0.04) * r1, (R() - 0.5) * 8), { w: 3, p: 0.7, wob: 1.2 }); }
  /* two birds */
  for (const [bx, by, bs] of [[200, 120, 1], [262, 96, 0.75]]) stroke(cr([[bx - 22 * bs, by + 4], [bx - 10 * bs, by - 8 * bs], [bx, by + 3], [bx + 11 * bs, by - 9 * bs], [bx + 24 * bs, by + 2]]), { w: 2.6, p: 0.6, wob: 0.6 });

  // the heart at the top: one line round, a second go at the left side, then shaded hard, over the line
  const H = heart(520, 210, 138, 0.16); stroke(H, { w: 3.8, p: 0.95, wob: 2.4 }); stroke(H.slice(8, 50).map(([x, y]) => [x - 3, y + 2]), { w: 3.2, p: 0.7, wob: 2 });
  scribble(H, -0.55, 10.5, { p: 0.8, w: 3.2, over: 13 });

  // "family", pressed hard: the y backwards, the i dotted with a heart
  write('family', 196, 566, 150, { p: 1.15, w: 5, slope: -0.05, back: [5], idot: 1, wob: 2 });
  smudge(700, 560, 120, 40, 0.06);/* (the side of a hand through it) */

  // dad: a big round head, spiky hair, dot eyes, a U smile, rake fingers, one arm out, the other holding mum's hand
  stroke(ell(215, 690, 58, 54, -2.2, TAU * 1.1, 0.06), { w: 3.4, p: 0.85, wob: 2.4 });
  for (let a = -2.5; a < -0.5; a += 0.3 + R() * 0.15) stroke(seg(215 + Math.cos(a) * 54, 690 + Math.sin(a) * 50, 215 + Math.cos(a) * (76 + R() * 14), 690 + Math.sin(a) * (72 + R() * 14), (R() - 0.5) * 6), { w: 3, p: 0.75, wob: 1 });
  dot(194, 680, 5); dot(236, 683, 5); stroke(ell(216, 692, 27, 23, 0.35, 2.3, 0.08), { w: 3, p: 0.85, wob: 0.8 });
  stroke(seg(214, 742, 209, 958, 5), { w: 3.4, p: 0.85 }); stroke(seg(213, 748, 210, 940, 4), { w: 2.8, p: 0.55 });/* (gone over twice) */
  stroke(seg(212, 800, 106, 768, -7), { w: 3.2 }); for (const a of [-0.7, -0.25, 0.2, 0.6]) stroke(seg(106, 768, 106 - Math.cos(0.29 + a) * (20 + R() * 8), 768 - Math.sin(0.29 + a) * (20 + R() * 8)), { w: 2.6, p: 0.75, wob: 0.6 });
  stroke(seg(213, 806, 316, 828, 5), { w: 3.2 });
  stroke(seg(209, 956, 166, 1140, -4), { w: 3.3 }); stroke(seg(166, 1140, 136, 1144, 2), { w: 3.3 }); stroke(seg(209, 956, 258, 1138, 4), { w: 3.3 }); stroke(seg(258, 1138, 290, 1131, -2), { w: 3.3 });
  // mum: a smaller head, curly scribble hair to her shoulders, lashes, a triangle dress with three buttons
  stroke(ell(412, 722, 47, 50, -1.9, TAU * 1.08, 0.06), { w: 3.4, p: 0.85, wob: 2.2 });
  { const P = []; for (let i = 0; i <= 260; i++) { const t = i / 260, th = Math.PI * (0.62 + t * 1.76), Rr = 58 + 6 * Math.sin(t * 9), drop = 46 * Math.max(0, Math.abs(t - 0.5) * 2 - 0.55) / 0.45, ph = t * TAU * 15;
      P.push([412 + Math.cos(th) * Rr + 10 * Math.cos(ph), 722 + Math.sin(th) * Rr + 10 * Math.sin(ph) + drop * 1.6]); } stroke(P, { w: 2.8, p: 0.75, wob: 1.5 }); }
  dot(394, 716, 4.5); dot(430, 718, 4.5); for (const [ex, ey] of [[394, 716], [430, 718]]) for (const a of [-2.2, -1.6, -1.0]) stroke(seg(ex + Math.cos(a) * 6, ey + Math.sin(a) * 6, ex + Math.cos(a) * 14, ey + Math.sin(a) * 14), { w: 2.2, p: 0.7, wob: 0.3 });
  stroke(ell(412, 728, 22, 20, 0.45, 2.1, 0.08), { w: 3, p: 0.85, wob: 0.8 });
  stroke(seg(412, 772, 411, 790), { w: 3 });
  stroke([[410, 786], ...seg(410, 786, 336, 994, 6).slice(1), ...seg(336, 994, 486, 986, -4).slice(1), ...seg(486, 986, 404, 778, 5).slice(1)], { w: 3.4, p: 0.9, wob: 2 });/* (back past the top) */
  for (const by of [840, 882, 924]) stroke(ell(411 + (by - 840) * 0.03, by, 5.5, 5, R() * 6, TAU * 1.1, 0.1), { w: 2.4, p: 0.75, wob: 0.3 });
  stroke(seg(398, 828, 320, 828, -4), { w: 3.2 }); stroke(ell(320, 829, 12, 11, R() * 6, TAU * 1.15, 0.12), { w: 3, p: 0.85, wob: 0.8 });/* (the two hands, one round blob) */
  stroke(seg(424, 830, 508, 796, 6), { w: 3.2 }); for (const a of [-0.8, -0.3, 0.15, 0.6]) stroke(seg(508, 796, 508 + Math.cos(-0.38 + a) * (19 + R() * 8), 796 + Math.sin(-0.38 + a) * (19 + R() * 8)), { w: 2.6, p: 0.75, wob: 0.6 });
  stroke(seg(384, 990, 380, 1137, 3), { w: 3.3 }); stroke(seg(380, 1137, 356, 1139), { w: 3.3 }); stroke(seg(436, 988, 442, 1134, -3), { w: 3.3 }); stroke(seg(442, 1134, 468, 1129), { w: 3.3 });

  // Miko, bigger and with care: the long thin snout, the big eye, the ear folded back, the deep chest, the waist tucked up, the long legs (one too long), the curl of a tail
  const mk = { w: 3.1, p: 0.85, wob: 1.2 };
  stroke(cr([[644, 744], [630, 716], [604, 707], [581, 717], [558, 735], [532, 751], [512, 762], [509, 772], [524, 780], [556, 785], [585, 787], [614, 792]]), mk);
  const BODY = cr([[614, 790], [620, 828], [630, 872], [646, 915], [670, 948], [704, 958], [744, 946], [786, 925], [826, 918], [866, 922], [898, 914], [918, 892], [914, 866], [888, 858], [840, 862], [782, 866], [728, 862], [694, 840], [668, 806], [650, 768], [644, 742]]);
  stroke(BODY, mk);
  scribble(BODY, 0.95, 11, { p: 0.42, w: 2.6, over: 5 }, (x, y) => x > 718 && y < 950);/* (her coat, shaded; the white chest left) */
  stroke(cr([[626, 716], [642, 707], [659, 711], [651, 721], [634, 724]]), mk);/* the ear */
  stroke(ell(592, 737, 13, 14, -2, TAU * 1.08, 0.05), { ...mk, wob: 0.4 }); dot(590, 739, 7.5, 1);
  for (let y = 730; y < 736; y++) for (let x = 583; x < 590; x++) { if (Math.hypot(x - 586.5, y - 733) < 2.8) G[y * KW + x + OX] *= 0.08; }/* (the shine in her eye, left white) */
  dot(514, 767, 6.5, 1);
  stroke(cr([[524, 777], [540, 782], [557, 779]]), { ...mk, w: 2.6 });
  stroke(cr([[548, 781], [546, 799], [556, 809], [566, 800], [563, 782]]), { ...mk, w: 2.6 }); stroke(seg(556, 787, 556, 801), { w: 2, p: 0.55, wob: 0.3 });/* her tongue out */
  const leg = (A, B, paw) => { stroke(cr(A), mk); stroke(cr(B), mk); stroke(ell(paw[0], paw[1], 15, 7, -0.2, TAU * 1.06, 0.06), { ...mk, wob: 0.6 }); };
  leg([[664, 942], [660, 1050], [657, 1140]], [[677, 950], [672, 1050], [670, 1140]], [659, 1146]);
  leg([[700, 956], [699, 1080], [697, 1190]], [[713, 954], [712, 1082], [711, 1190]], [699, 1196]);/* (the one too long) */
  leg([[866, 921], [880, 990], [866, 1062], [864, 1142]], [[881, 919], [895, 990], [880, 1062], [877, 1142]], [866, 1148]);
  leg([[897, 913], [916, 986], [902, 1062], [902, 1140]], [[911, 905], [930, 984], [915, 1062], [915, 1140]], [905, 1146]);
  const TAIL = cr([[916, 880], [946, 902], [973, 900], [991, 870], [993, 838], [979, 821], [964, 829], [968, 846], [981, 848]]); stroke(TAIL, { ...mk, wob: 1 }); stroke(TAIL.slice(0, 40).map(([x, y]) => [x + 1.5, y + 3]), { w: 2.6, p: 0.6, wob: 1 });
  for (const r of [0, 14]) stroke(ell(985, 862, 34 + r, 36 + r, -0.6, 0.55, 0.02), { w: 2.4, p: 0.6, wob: 0.4 });/* (wagging) */
  stroke(heart(560, 664, 24, 0.1), { w: 2.8, p: 0.8, wob: 1 }); stroke(heart(612, 626, 16, 0.2), { w: 2.6, p: 0.75, wob: 0.8 });
  write('Miko', 712, 718, 78, { p: 0.9, w: 3.4, gap: 0.12 });
  stroke(seg(800, 734, 784, 820, 6), { w: 2.8, p: 0.75 }); stroke([[768, 800], [784, 822], [800, 798]], { w: 2.8, p: 0.75, wob: 0.8 });/* the arrow to her */

  // the grass along the bottom, in quick zigzags, lifting off now and then; a flower
  for (let x = 24; x < 1004;) { const P = [], n = 9 + Math.floor(R() * 9); for (let j = 0; j < n && x < 1004; j++) { const yb = 1160 + Math.sin(x * 0.011) * 7 + R() * 6; P.push([x, yb], [x + 4 + R() * 4, yb - 18 - R() * 26]); x += 10 + R() * 7; }
    if (P.length > 2) stroke(P, { w: 2.8, p: 0.7, wob: 0.8, tail: 6 }); x += R() * 10; }
  stroke(seg(86, 1160, 80, 1082, -5), { w: 2.8, p: 0.75 }); stroke(ell(80, 1072, 9, 9, R() * 6, TAU * 1.1, 0.1), { w: 2.8, p: 0.85, wob: 0.4 });
  for (let a = 0; a < TAU - 0.3; a += TAU / 6) stroke(ell(80 + Math.cos(a) * 20, 1072 + Math.sin(a) * 20, 11, 7, a + Math.PI, TAU * 1.05, 0.1).map(([x, y]) => { const dx = x - 80 - Math.cos(a) * 20, dy = y - 1072 - Math.sin(a) * 20; return [80 + Math.cos(a) * 20 + dx * Math.cos(a) - dy * Math.sin(a), 1072 + Math.sin(a) * 20 + dx * Math.sin(a) + dy * Math.cos(a)]; }), { w: 2.4, p: 0.7, wob: 0.4 });
  smudge(280, 1200, 160, 30, 0.04);

  // ================================================================ the paper under it all, and the graphite on top
  const px = new Uint8ClampedArray(KW * KH * 4);
  for (let y = 0; y < KH; y++) { const lineY = y >= 150 && y < 1300 ? (y - 150) % 43.0 : 99, onLine = lineY < 2.2 ? 1 - Math.abs(lineY - 1.1) / 1.3 : 0;
    for (let X = 0; X < KW; X++) { const x = X % KPW, i = (y * KW + X) * 4, n = 3.5 * (vnoise(X, y, 60) - 0.5) + 4 * (hash(X + 7, y) - 0.5);
      let r = 246 + n, g = 243 + n, b = 233 + n * 0.8;
      if (onLine > 0) { const k = 0.5 * onLine; r += (128 - r) * k; g += (162 - g) * k; b += (208 - b) * k; }
      const mx = Math.abs(x - 110); if (mx < 1.6) { const k = 0.55 * (1 - mx / 1.6); r += (214 - r) * k; g += (92 - g) * k; b += (96 - b) * k; }/* the red margin */
      const sp = Math.abs(X - KPW), sh = 1 - 0.24 * Math.exp(-sp / 34) - 0.08 * Math.exp(-sp / 150) - 0.07 * Math.exp(-Math.min(X, KW - 1 - X, y, KH - 1 - y) / 10);/* (the fold, and the edges) */
      const gg = Math.min(0.9, G[y * KW + X]); r = (r * sh) * (1 - gg) + 52 * gg; g = (g * sh) * (1 - gg) + 53 * gg; b = (b * sh) * (1 - gg) + 60 * gg;
      px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255; } }
  return px;
}
/* (run as a worker, it paints and hands the pixels back: the half second of painting never stalls the game) */
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { const px = paintKid(); postMessage(px, [px.buffer]); }
