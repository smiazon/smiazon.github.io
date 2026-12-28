/* THE ANIMALS, DRAWN AGAIN (2026-12-27, the owner: "make the characters more cute ... i perfer more sorta cute small cartoonish simple looking characters ...
   and while we are at it, lets redesign the NPC animals too"). One small language for all of them: a huge round head, wide at the cheeks, on a stubby
   body with short thick legs; two small upright eyes, low and far apart, a tiny nose between them, a small w of a smile, one pale mask, a little blush;
   one clean outline round the whole, hardly a line inside.
   chars2d.js makes every animal kit through aniKit(name, o); beast(name, o) hands back other options (clips, box, how it is drawn), used instead.
   pen(T) receives chars2d.js's own pen (primates.js draws with the same head, below: headOf).
   Metres; y up, z the way it faces, x its side. Colours: 0 coat, 1 pale part, 2 second colour, 3 beak and feet, 4 pink (blush, ears, tongue), 5 the light in the eyes. */
const PI = Math.PI, TAU = PI * 2, sn = Math.sin, cs = Math.cos, hy = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
let T = null;
export function pen(t) { T = t; }
/* the pen in hand (primates.js) */
export const tool = () => T;
/* the plain monkey is drawn by primates.js, which hands its maker over here */
let MONKEY = null; export function monkeyBy(f) { MONKEY = f; }

// ---------------------------------------------------------------- how big a picture is: the same drawing, run once with a pen that only measures
class Box2 { constructor() { this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1e9; } at(x, y, r = 0) { if (x - r < this.x0) this.x0 = x - r; if (y - r < this.y0) this.y0 = y - r; if (x + r > this.x1) this.x1 = x + r; if (y + r > this.y1) this.y1 = y + r; }
  addPath(o) { if (o.x1 > o.x0) { this.at(o.x0, o.y0); this.at(o.x1, o.y1); } } moveTo(x, y) { this.at(x, y); } lineTo(x, y) { this.at(x, y); } quadraticCurveTo(a, b, x, y) { this.at((a + x) / 2, (b + y) / 2); this.at(x, y); } bezierCurveTo(a, b, c, d, x, y) { this.at(x, y); } closePath() {} }
function measurer(R, ink, out) { const each = (q, P) => { for (const p of P) q.at(p[0], p[1]); return q; }, put = (q, r, o) => { if (q.x1 < q.x0) return; const t = o && o.ink !== undefined ? o.ink : ink; out.at(q.x0, q.y0, t); out.at(q.x1, q.y1, t); }, no = () => {};
  const cap = (q, a, ra, b, rb) => { q.at(a[0], a[1], ra); q.at(b[0], b[1], rb); return q; };
  return { ...R, NP: () => new Box2(), cap, circ: (q, a, r) => { q.at(a[0], a[1], r); return q; }, ell: (q, a, rx, ry) => { q.at(a[0] - rx, a[1] - ry); q.at(a[0] + rx, a[1] + ry); return q; }, blob: each, poly: each, limb: (q, P, r) => { P.forEach((p, i) => q.at(p[0], p[1], r[i])); return q; },
    part: put, partX: put, sub: no, inkL: (q, w) => put(q, 0, { ink: (w || ink) / 2 }), inkF: no, eyeHi: no, fillR: no, cell: null, ink: () => ink, setInk: no }; }
const SIDES = [0, PI / 4, PI / 2, PI * 3 / 4, PI];
/* the clips with the box each needs from each side; draw(J, th) */
export function boxed(clips, draw, ppm) { const R = T, m = 1.6 / ppm, done = {};
  for (const k in clips) { const c = clips[k]; if (c.alias) { done[k] = c; continue; } const n = c.n || 1, v = SIDES.map(th => { const b = new Box2(); T = measurer(R, 1.3 / (ppm * 0.62), b); try { for (let i = 0; i < n; i++) draw(c.f(i / n), th); } finally { T = R; } return [b.x0 - m, b.y0 - m, b.x1 - b.x0 + 2 * m, b.y1 - b.y0 + 2 * m]; }); done[k] = { ...c, box: { v } }; }
  return done; }
export const boxV = (b, th) => b.v[Math.round(th / (PI / 4))];

// ---------------------------------------------------------------- shapes
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export function hull(P) { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } lo.pop(); up.pop(); return lo.concat(up); }
/* a rope through points, thick as r says at each, its bends round */
export function bend(q, pts, r, P, k = 4) { const N = pts.length - 1; if (N < 1) return q; let a = pts[0], ra = r[0]; for (let i = 0; i < N; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(N, i + 2)]; for (let j = 1; j <= k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, b = [0, 1, 2].map(n => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t2 + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t3)), rb = r[i] + (r[i + 1] - r[i]) * t * t * (3 - 2 * t); T.cap(q, P(a), ra, P(b), rb); a = b; ra = rb; } } return q; }
const NE = 28, ring = (c, a, b, rot = 0) => { const o = [], cr = cs(rot), sr = sn(rot); for (let i = 0; i < NE; i++) { const t = i / NE * TAU, x = a * cs(t), y = b * sn(t); o.push([c[0] + x * cr - y * sr, c[1] + x * sr + y * cr]); } return o; };
/* a side to look from: P puts a point on the paper, Z how near it is; E an ellipsoid's outline; loft: each two neighbours wrapped in one skin */
export function look(th) { const c = cs(th), s = sn(th), P = p => [p[0] * c - p[2] * s, p[1]], Z = p => p[0] * s + p[2] * c, E = (p, r) => ring(P(p), hy(r[0] * c, r[2] * s), r[1]);
  const loft = (q, L) => { if (L.length === 1) T.poly(q, E(...L[0])); for (let i = 0; i < L.length - 1; i++) T.poly(q, hull([...E(...L[i]), ...E(...L[i + 1])])); return q; };
  return { th, c, s, P, Z, E, loft, v: Math.round(th / (PI / 4)) }; }

// ---------------------------------------------------------------- THE HEAD, everyone's
/* it is drawn flat, as from in front, u across and v up (1: half its width), and laid onto the round of it, so it turns with the head. A head seen from the
   side is turned a little to the eye: that is where the charm is.
   h: shape (three ellipsoids: skull, cheeks, and mz the muzzle), eu ev er the eyes, nv nw the nose, mv the mouth, mask, ears, blush...
   J: hd the middle, nod, roll, jaw (how far the mouth is open), ear [left, right] (a flick), fl (hanging ears swinging), shut */
const FY = [0, 0.52, 1.06, 2.45, PI];
export const SHAPE = [[0, 0.12, -0.02, 0.88, 0.78, 0.84], [0, -0.14, 0, 1, 0.72, 0.88]];
export function headOf(V, J, h, hs) { const { NP, part, partX, sub, inkL, inkF, eyeHi, blob, ell, circ, cap, poly, R3 } = T, fy = FY[V.v], cf = cs(fy), sf = sn(fy), C = V.P(J.hd), nod = J.nod || 0, roll = (J.roll || 0) * cf, cr = cs(roll), sr = sn(roll), K = T.ink();
  const pt = p => { const [x, y, z] = nod ? R3(p, nod, 0, 0) : p, X = x * cf - z * sf; return [C[0] + hs * (X * cr - y * sr), C[1] + hs * (X * sr + y * cr), x * sf + z * cf]; };
  const E = e => { const p = pt([e[0], e[1], e[2]]); return ring(p, hs * hy(e[3] * cf, e[5] * sf), hs * hy(e[4] * cs(nod), e[5] * sn(nod)), roll); };
  const loft = (q, L) => { for (let i = 0; i < L.length - 1; i++) poly(q, hull([...E(L[i]), ...E(L[i + 1])])); return q; };
  const shape = h.shape || SHAPE, solid = h.mz ? [...shape, h.mz] : shape, jw = J.jaw || 0;
  /* the point of the skin at u, v */
  const F = (u, v, only) => { let best = -9, n = null; for (const e of only || solid) { const a = (u - e[0]) / e[3], b = (v - e[1]) / e[4], t = 1 - a * a - b * b; if (t > 0) { const z = e[2] + e[5] * Math.sqrt(t); if (z > best) { best = z; n = [a / e[3], b / e[4], (z - e[2]) / (e[5] * e[5])]; } } }
    if (!n) { const l = hy(u, v) || 1; best = 0; n = [u / l, v / l, 0]; } const l = hy(...n), N = R3([n[0] / l, n[1] / l, n[2] / l], nod, 0, 0), p = pt([u, v, best]), nx = N[0] * cf - N[2] * sf; p[2] = N[0] * sf + N[2] * cf; p[3] = nx; p[4] = N[1]; return p; };
  /* a patch laid on it: what is round the corner is pushed off the edge, the outline cuts it */
  const patch = (pts, only) => pts.map(([u, v]) => { const p = F(u, v, only); if (p[2] < 0) { const k = hs * 0.5 / (hy(p[3], p[4]) || 1); return [p[0] + p[3] * k, p[1] + p[4] * k]; } return p; });
  const both = H => [...H, ...H.filter(p => p[0] > 1e-6).reverse().map(([u, v]) => [-u, v])], q = NP(), qs = loft(NP(), shape); loft(q, shape); if (h.mz) loft(q, [h.mz, h.mz]);
  if (h.pre) h.pre({ pt, E, loft, F, q, qs, hs, K, V, cf, sf, J });
  // ears
  const ears = h.ear ? [-1, 1].map(e => ({ e, z: e * sf + (h.earZ ?? -0.1) * cf })).sort((a, b) => a.z - b.z) : [];
  const ear = ({ e }) => { const a = h.ear, k = (J.ear || [0, 0])[e > 0 ? 0 : 1] || 0, fl = J.fl || 0, i = NP(), q2 = NP(); let base, rr = 0.3, inn = null;
    if (a.t === 'prick') { const b = a.b || [0.56, 0.56, -0.02], r = a.r || [0.27, 0.2, 0.17], t = a.tip || [0.74, 1.2, -0.06], bk = J.back || 0, tp = [e * (t[0] + k * 0.16 + bk * 0.25), t[1] - Math.abs(k) * 0.1 - bk * 0.32, t[2] - bk * 0.3], B = [e * b[0], b[1], b[2]], tr = a.tr || 0.055; base = B; rr = a.rr || 0.5;
      loft(q2, [[...B, ...r], [...tp, tr, tr, tr]]); const f = 0.62, bi = [B[0] + e * 0.03, B[1] + 0.03, B[2] + 0.1], ti = [B[0] + (tp[0] - B[0]) * 0.76, B[1] + (tp[1] - B[1]) * 0.76, tp[2] + 0.05]; if (cf > 0.1) { inn = i; loft(i, [[...bi, r[0] * f, r[1] * f, r[2] * 0.4], [...ti, tr * 0.6, tr * 0.6, tr * 0.4]]); } }
    else if (a.t === 'round') { const b = a.b || [0.94, 0.0, -0.08], r = a.r || [0.27, 0.27, 0.12]; base = [e * b[0] * 0.86, b[1], b[2]]; rr = r[0] * 0.95; const m = [e * (b[0] + Math.abs(k) * 0.05), b[1] + k * 0.06, b[2], ...r]; loft(q2, [m, m]); if (cf > -0.1 && a.inn !== null) { inn = i; const n = [e * (b[0] + 0.05), b[1] - 0.01, b[2] + 0.08, r[0] * 0.55, r[1] * 0.58, r[2] * 0.6]; loft(i, [n, n]); } }
    else if (a.t === 'flop') { const L = (a.L || [[0.7, 0.5, 0, 0.2, 0.2, 0.2], [0.98, 0.16, 0, 0.19, 0.26, 0.25], [1.03, -0.26, 0.02, 0.17, 0.24, 0.24]]).map((p, j) => [e * (p[0] + Math.abs(fl) * 0.1 * j), p[1] + fl * 0.09 * j + Math.abs(k) * 0.08 * j, p[2] - (J.back || 0) * 0.12 * j, p[3], p[4], p[5]]); base = L[0]; rr = a.rr ?? 0.2; loft(q2, L); }
    else if (a.t === 'long') { const b = [e * 0.4, 0.62, -0.05], w = a.w || 0.2, bk = J.back || 0, t1 = [e * (0.46 + k * 0.1), 1.25 - bk * 0.35, -0.12 - bk * 0.55], t2 = [e * (0.56 + k * 0.32), 1.86 - bk * 0.9 - Math.abs(k) * 0.12, -0.18 - bk * 0.95]; base = b; rr = 0.46; loft(q2, [[...b, w * 0.8, w, w * 0.6], [...t1, w * 1.08, w, w * 0.62], [...t2, w * 0.72, w * 0.72, w * 0.5]]);
      if (cf > 0.1) { inn = i; loft(i, [[b[0], b[1] + 0.2, b[2] + 0.1, w * 0.4, w * 0.4, 0.05], [t1[0], t1[1], t1[2] + 0.1, w * 0.56, w * 0.6, 0.06], [t2[0], t2[1] - 0.1, t2[2] + 0.08, w * 0.3, w * 0.3, 0.05]]); } }
    partX(q2, a.c ?? 0, { sh: a.sh ?? 0.6 }, circ(NP(), pt(base), hs * rr), qs); if (inn) sub(inn, a.inn ?? 4, q2); if (a.end !== undefined) { const tp = a.tip || [0.74, 1.2, -0.06], m = NP(); circ(m, pt([e * tp[0], tp[1], tp[2]]), hs * (a.endR || 0.3)); sub(m, a.end, q2); } };
  const behind = o => h.ear.t === 'flop' ? cf < -0.2 ? false : o.z < -0.3 : h.ear.front ? false : o.z < -0.12 || h.ear.t === 'round' && cf > -0.5 && o.z < 0.5; for (const o of ears) if (behind(o)) ear(o);
  // the head itself, its mask
  part(q, h.c ?? 0, { sh: h.sh ?? 1.1 });
  if (h.fluff) h.fluff({ pt, E, loft, F, q, qs, hs, K, V, cf, sf, J });
  if (h.cap && T) { sub(blob(NP(), patch(both(h.cap.p), shape)), h.cap.c, q); }
  const face = cf > -0.55;
  if (face) {
    for (const m of h.masks || []) sub(blob(NP(), patch(m.one ? m.p : both(m.p), m.on ? undefined : shape), m.k ?? 0.9), m.c, q);
    if (h.marks) h.marks({ pt, E, loft, F, q, qs, hs, K, V, cf, sf, J, patch, both });
    if (h.mz && h.mzc !== undefined) { const m = NP(); poly(m, E(h.mz)); sub(m, h.mzc, q); }
    if (h.blush !== null) for (const e of [-1, 1]) { const [bu, bv, bw] = h.blush || [0.66, -0.3, 0.15], p = F(e * bu, bv, shape); if (p[2] < 0.12) continue; sub(ell(NP(), p, hs * bw * Math.min(1, 0.35 + p[2] * 0.75), hs * bw * 0.68, roll), h.bc ?? 4, q); }
    if (h.under) h.under({ pt, E, loft, F, q, qs, hs, K, V, cf, sf, J });
    // the mouth: a small w; open, a round of ink and a tongue
    const mv = h.mv ?? -0.36, mw = h.mw ?? 0.2, m0 = F(0, mv + 0.09), md = m0[2] > -0.25;
    if (md && jw > 0.15) { const p = F(0, mv - 0.05 - jw * 0.05), kx = Math.max(0.5, Math.abs(cf)), o = NP(); ell(o, [p[0] + (sf > 0.4 ? hs * 0.1 * sf : 0), p[1]], hs * (0.12 + 0.05 * jw) * kx, hs * (0.07 + 0.1 * jw), roll); inkF(o); inkL(o, K * 0.6); const t = NP(); ell(t, [p[0] + (sf > 0.4 ? hs * 0.1 * sf : 0), p[1] - hs * (0.03 + 0.05 * jw)], hs * 0.085 * kx, hs * (0.03 + 0.045 * jw), roll); sub(t, 4, o); T.fillR(t, 4); }
    if (md && jw <= 0.15 && h.mouth !== 0) { const g = NP(); for (const e of [-1, 1]) { const a = F(e * mw, mv + 0.015), b = F(e * mw * 0.5, mv - 0.075); if (a[2] < 0.05) continue; g.moveTo(m0[0], m0[1]); g.quadraticCurveTo(b[0], b[1], a[0], a[1]); } inkL(g, K * (h.ml ?? 0.95)); }
    // the nose, a soft triangle
    { const p = F(0, h.nv ?? -0.13), w = hs * (h.nw ?? 0.115) * (0.5 + 0.5 * Math.max(0, cf)), n = hs * (h.nh ?? (h.nw ?? 0.115) * 0.62); if (p[2] > -0.3 && w > 0) { const o = NP(), r = (x, y) => [p[0] + x * cr - y * sr, p[1] + x * sr + y * cr]; blob(o, [r(-w, n * 0.75), r(0, n), r(w, n * 0.75), r(w * 0.55, -n * 0.45), r(0, -n), r(-w * 0.55, -n * 0.45)]); if (h.nc !== undefined) part(o, h.nc, { sh: 0, ink: K * 0.45 }); else inkF(o); } }
    if (h.whisk) for (const e of [-1, 1]) for (const d of [0, 1]) { const a = F(e * 0.74, -0.2 - d * 0.16, shape); if (a[2] < 0.02) continue; const g = NP(), x = e * (cf > 0.3 ? 1 : 1) * (e * cf > 0 || Math.abs(sf) < 0.3 ? 1 : 1); g.moveTo(a[0], a[1]); const o = pt([e * 1.22, -0.16 - d * 0.24, 0.55 - 0.1 * d]); g.lineTo(o[0], o[1]); inkL(g, K * 0.5 * Math.abs(x)); }
    // the eyes: small, upright, low and wide apart
    if (T.cell && (h.glow || h.mask)) { const D = T.cell(); if (D) { D.eg = h.glow ? 1 : 0; D.em = h.mask ? 1 : 0; } }
    for (const e of [-1, 1]) { const p = F(e * (h.eu ?? 0.47), h.ev ?? -0.06, shape); if (p[2] < 0.1) continue; const r = hs * (h.er ?? 0.14), rx = r / 1.28, o = NP(); if (h.ring !== undefined) { const w = NP(); ell(w, p, rx * 1.55, r * 1.4, roll); sub(w, h.ring, q); }
      ell(o, p, rx, r, roll); if (h.glow) { part(o, 5, { sh: 0, ink: K * 0.5 }); const u = NP(); ell(u, p, rx * 0.5, r * 0.8, roll); inkF(u); } else inkF(o); eyeHi(p, r); }
    if (h.brow) for (const e of [-1, 1]) { const p = F(e * (h.eu ?? 0.47) * 0.95, (h.ev ?? -0.06) + (h.browY ?? 0.27), shape); if (p[2] < 0.1) continue; sub(ell(NP(), p, hs * 0.09 * (0.5 + p[2] * 0.5), hs * 0.07, roll), h.brow, q); }
  }
  for (const o of ears) if (!behind(o)) ear(o);
  if (h.post) h.post({ pt, E, loft, F, q, qs, hs, K, V, cf, sf, J, face });
}
/* the simple masks: two lobes over the eyes and all the face below (top: how high the lobes go, dip: the point between them, out: how wide) */
export const lobes = (top, dip, out = 0.8, lu = 0.42, side = -0.1) => [[0, dip], [lu * 0.42, (dip + top * 2) / 3], [lu, top], [out * 0.92, top * 0.45 + side * 0.5], [out, side - 0.12], [out * 1.02, -0.5], [0.62, -0.95], [0, -1.15]];
export const chin = (top, w = 0.62) => [[0, top], [w * 0.55, top - 0.03], [w, top - 0.24], [w * 1.12, -0.6], [0.6, -1], [0, -1.15]];

// ---------------------------------------------------------------- FOUR LEGS
/* sp: H the height of the hips, L between hips and shoulders, br bw the body's radius up and across, w the legs' half width apart, lr their thickness; hs the head, hu hz where it sits
   from the shoulders; tail {l, a (the way it leaves: 0 back, 1.6 up), k (how each piece turns), r (thickness along it)}; S the step, lift */
const gait = (u, ph, S, d, lift) => ph.map(f => { const p = ((u + f) % 1 + 1) % 1; if (p < d) return [0, S / 2 - S * p / d]; const t = (p - d) / (1 - d); return [lift * Math.pow(sn(PI * t), 1.1), -S / 2 + S * (1 - cs(PI * t)) / 2]; });
const PH = { walk: [0, 0.5, 0.25, 0.75], trot: [0, 0.5, 0.5, 0], bound: [0, 0.07, 0.5, 0.57] };
function pose(sp, o = {}) { const b = o.bob || 0, pit = o.pit || 0, st = (o.st || 0) + 1, hip = o.hip || [0, sp.H + b - pit * sp.L / 2, -sp.L / 2 * st], ch = o.ch || [0, sp.H + (sp.up ?? 0.008) + b + pit * sp.L / 2, sp.L / 2 * st], hd = add(add(ch, [0, sp.hu, sp.hz]), o.hd || [0, 0, 0]);
  const g = o.g || [[0, 0], [0, 0], [0, 0], [0, 0]], lr = sp.lr, feet = o.feet ? o.feet : [[1, 1], [-1, 1], [1, 0], [-1, 0]].map(([e, f], i) => [e * sp.w, lr + g[i][0], (f ? sp.L / 2 : -sp.L / 2) + (f ? 0.012 : -0.004) + g[i][1]]);
  const J = { ...o, hip, ch, hd, feet, legs: o.legs !== 0 }; J.tail = o.tailP || tailOf(sp, hip, o); J.nb = mix(ch, hd, 0.42); return J; }
function tailOf(sp, hip, o) { const t = sp.tail; if (!t) return null; const n = t.r.length - 1, seg = t.l / n; let a = t.a + (o.ta || 0), p = add(hip, [0, sp.br * (t.y ?? 0.4), -sp.br * (t.z ?? 0.86)]); const L = [p];
  for (let i = 0; i < n; i++) { if (i) a += (Array.isArray(t.k) ? t.k[i - 1] ?? 0 : t.k) + (o.tk || 0); const w = (o.sw || 0) * sn((o.sp || 0) - i * 0.75) * (0.5 + i * 0.35), d = [sn(w) * (0.35 + 0.65 * Math.abs(cs(a))), sn(a), -cs(a) * cs(w)], l = hy(...d) || 1; p = add(p, [d[0] / l * seg, d[1] / l * seg, d[2] / l * seg]); if (p[1] < t.r[i + 1] * 0.8) p[1] = t.r[i + 1] * 0.8; L.push(p); } return L; }
function drawQuad(J, th, sp) { const { NP, part, partX, sub, inkL, limb, cap, circ, ell, poly } = T; T.setInk(T.ink() * (sp.ik || 1)); const V = look(th), { P, Z, c, s, loft } = V, L = [], br = sp.br, bw = sp.bw, lr = sp.lr, K = T.ink();
  const mid = add(mix(J.hip, J.ch, 0.5), [0, (J.arch || 0) - br * 0.04, 0]), rump = [J.hip, [bw * (sp.rw || 1), br * (sp.rh || 1), br * (sp.rh || 1)]], chest = [J.ch, [bw * 0.98, br * (sp.ck || 1.02), br * 0.98]], neck = [mix(J.ch, J.hd, 0.42), [bw * 0.86, br * 0.8, br * 0.8]], back = V.v > 2;
  const body = () => loft(NP(), J.arch ? [rump, [mid, [bw, br * 1.02, br]], chest] : [rump, chest]), trunk = () => T.poly(NP(), hull([...V.E(...rump), ...(J.arch ? V.E(mid, [bw, br * 1.02, br]) : []), ...V.E(...chest)])), whole = () => { const q = body(); if (!back) loft(q, [chest, neck]); return q; };
  const HD = () => headOf(V, J, sp.head, sp.hs);
  const legs = J.legs ? (J.flat && back ? [] : J.feet).map((f, i) => { const e = i % 2 ? -1 : 1, fr = i < 2, at = add(fr ? J.ch : J.hip, [e * sp.w * 0.92, -br * (fr ? 0.2 : 0.12), fr ? br * 0.05 : -br * 0.1]), near = e * s > 0.2 || (fr ? c > 0.2 : c < -0.2); return { e, fr, at, f, near, z: e * s * 0.5 + (fr ? c : -c) * 0.3, sit: !fr && J.sit }; }).sort((a, b) => a.z - b.z) : [];
  const leg = l => { const len = Math.max(0, sp.H - br * 0.2 - l.f[1]), m = add(mix(l.at, l.f, 0.55), [0, 0, l.sit ? 0 : Math.max(0, l.f[1] - lr) * 0.9]), q = NP(), k = l.fr ? 1.12 : 1.3; void len;
    if (l.sit) { /* the haunch of one that sits, and the foot flat in front of it */const hq = add(J.hip, [l.e * bw * 0.62, -br * 0.18, br * 0.2]); loft(q, [[hq, [bw * 0.45, br * 0.78, br * 0.74]], [add(l.f, [0, lr * 0.1, -lr * 0.6]), [lr, lr, lr]]]); cap(q, P(l.f), lr, P(add(l.f, [0, 0, lr * 0.9])), lr * 0.92);
      if (l.near) partX(q, 0, { sh: 0.5 }, circ(NP(), P(add(hq, [0, -br * 0.35, -br * 0.55])), br * 0.95), trunk()); else part(q, 0, { sh: 2 }); }
    else { limb(q, [P(l.at), P(m), P(l.f)], [lr * k, lr * (l.fr ? 1.03 : 1.1), lr * 0.98]); cap(q, P(l.f), lr * 0.98, P(add(l.f, [0, -lr * 0.03, lr * 0.62])), lr * 0.9); if (l.near) partX(q, 0, { sh: 0.5 }, circ(NP(), P(l.at), br * 0.86), trunk()); else part(q, 0, { sh: 2 }); }
    if (sp.sock !== undefined) { const t = NP(), y = lr * (sp.sockH || 1.25); cap(t, P(l.f), lr * 1.15, P(add(l.f, [0, 0, lr * 1.2])), lr * 1.1); if (!l.sit) cap(t, P(l.f), lr * 1.15, P(mix(l.f, m, cl(y / (Math.abs(m[1] - l.f[1]) + 1e-4), 0, 1) * 0.6)), lr * 1.15); sub(t, sp.sock, q); } };
  const tail = on => { const t = sp.tail, r = t.r, N = J.tail.length - 1, q = bend(NP(), J.tail, r, P); if (t.fluff) t.fluff(q, J.tail, P); if (on) partX(q, t.c ?? 0, { sh: 0.6 }, circ(NP(), P(J.tail[0]), Math.max(r[0] * 1.7, br * 0.42)), trunk()); else part(q, t.c ?? 0, { sh: 0.6 });
    if (t.tip !== undefined) { const m = NP(), k = t.tipN ?? 0.6, a = J.tail[N - 1], b = J.tail[N]; cap(m, P(mix(a, b, k)), r[N - 1] * 1.25, P(add(b, mul(sub3(b, a), 0.6))), r[N] * 1.7); sub(m, t.tip, q); }
    if (t.rings) for (const u of t.rings) { const g = Math.min(N - 1, Math.floor(u * N)), f = u * N - g, p = P(mix(J.tail[g], J.tail[g + 1], f)), a = P(J.tail[g]), b = P(J.tail[g + 1]), l = hy(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l, w = u > 0.9 ? 0.05 : t.rw, h = 0.12, m = NP(); poly(m, [[p[0] - x * w - y * h, p[1] - y * w + x * h], [p[0] + x * w - y * h, p[1] + y * w + x * h], [p[0] + x * w + y * h, p[1] + y * w - x * h], [p[0] - x * w + y * h, p[1] - y * w - x * h]]); sub(m, 2, q); } };
  /* from the far side to the near */
  if (J.tail && !back) tail(false); for (const l of legs) if (!l.near) leg(l); if (back) HD();
  const q = whole(); part(q, 0, { sh: 1.3 });
  if (sp.saddle !== undefined) { const m = NP(), a = add(J.hip, [0, br * 0.75, -br * 0.1]), b = add(J.ch, [0, br * 0.85, -br * 0.2]); loft(m, [[a, [bw * 0.92, br * 0.72, br * 0.75]], [b, [bw * 0.92, br * 0.72, br * 0.7]]]); sub(m, sp.saddle, q); }
  if (sp.belly !== undefined) { const m = NP(); loft(m, [[add(J.hip, [0, -br * 0.98, br * 0.3]), [bw * 0.7, br * 0.42, br * 0.5]], [add(J.ch, [0, -br * 0.9, 0]), [bw * 0.72, br * 0.5, br * 0.6]]]); sub(m, sp.belly, q); }
  if (sp.bib !== undefined && c > -0.4) { const m = NP(); loft(m, [[add(J.ch, [0, -br * 0.42, br * 0.62]), [bw * 0.66, br * 0.62, br * 0.5]], [add(J.ch, [0, br * 0.5, br * 0.75]), [bw * 0.74, br * 0.6, br * 0.6]]]); sub(m, sp.bib, q); }
  if (sp.coat) sp.coat({ V, q, J, sp, K, whole });
  for (const l of legs) if (l.near) leg(l);
  if (J.tail && back) tail(true); if (!back) HD(); if (sp.after) sp.after({ V, q, J, sp, K }); }
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/* what they do: a wag, an ear that flicks, a tilt of the head, a soft bounce in the walk */
function quadClips(sp, x = {}) { const S = sp.S ?? sp.H * 0.8, SR = S * 1.2, dW = 0.62, dR = 0.44, wag = sp.wag ?? 0.5, W = u => sn(u * TAU), A = (u, k = 1) => ({ sw: wag * k, sp: u * TAU }), run = sp.run || 'trot';
  const sit = (u, o = {}) => { const hip = [0, sp.br * 0.92, -sp.L * 0.5], ch = [0, sp.H + sp.br * (sp.sitUp ?? 0.42), sp.L * 0.12], w = sp.w; return pose(sp, { sit: 1, hip, ch, hd: [0, 0, -sp.hz * 0.35], ta: sp.sitTail ?? -0.5, feet: [[w * 0.86, sp.lr, ch[2] + sp.br * 0.55], [-w * 0.86, sp.lr, ch[2] + sp.br * 0.55], [w + sp.bw * 0.42, sp.lr, hip[2] + sp.br * 1.02], [-w - sp.bw * 0.42, sp.lr, hip[2] + sp.br * 1.02]], ...o }); };
  const C = {
    idle: { n: 4, dur: 2.2, f: u => pose(sp, { ...A(u), hd: [0, u > 0.4 && u < 0.6 ? -0.006 : 0, 0], ear: u > 0.7 ? [0.9, 0] : [0, 0] }) },
    walk: { n: 6, dur: 1, f: u => run === 'hop' ? bound(u, S) : pose(sp, { ...A(u, 0.8), g: gait(u, PH.walk, S, dW, sp.H * 0.2), bob: 0.03 * sp.H * cs(u * TAU * 2), hd: [0, 0.03 * sp.H * cs(u * TAU * 2 - 1), 0], fl: W(u * 2) * 0.35 }) },
    run: { n: 6, dur: 0.5, f: u => run === 'trot' ? pose(sp, { ...A(u, 0.5), ta: sp.runTail ?? 0.15, g: gait(u, PH.trot, SR, dR, sp.H * 0.34), bob: 0.1 * sp.H * Math.abs(sn(u * TAU + 0.6)), hd: [0, 0.05 * sp.H * sn(u * TAU * 2), 0.01], fl: 0.6 + W(u * 2) * 0.7, back: 0.35 }) : bound(u, SR) },
    sniff: { n: 2, dur: 0.8, f: u => pose(sp, { ...A(u, 1.2), hd: [0, -(sp.H + sp.hu + (sp.up ?? 0.008)) + sp.hs * 0.86 + 0.012 + (u < 0.5 ? 0 : 0.014), sp.br * 0.75], nod: 0.3, fl: -0.5 }) },
    sit: { n: 2, dur: 2.6, f: u => sit(u, { ...A(u + 0.25), roll: u < 0.5 ? 0 : 0.13, ear: u < 0.5 ? [0, 0] : [0, 0.5] }) },
    bark: { n: 2, dur: 0.4, f: u => pose(sp, { ...A(u, 1.4), jaw: u < 0.5 ? 1 : 0, hd: [0, u < 0.5 ? 0.018 : 0, u < 0.5 ? 0.01 : 0], nod: u < 0.5 ? -0.16 : 0, ta: 0.1 }) } };
  function bound(u, S1) { const v = u * TAU; return pose(sp, { ...A(u, 0.4), g: gait(u, PH.bound, S1, 0.42, sp.H * 0.34), pit: 0.34 * sn(v - 0.5), st: 0.14 * sn(v + 0.9), bob: 0.14 * sp.H * Math.max(0, sn(v * 2 + 0.4)), tk: 0.12 * sn(v), ta: (sp.runTail ?? -0.3) + 0.15 * sn(v), back: 0.4, fl: 0.5 }); }
  const L = { ...C, ...(typeof x === 'function' ? x({ sit, A, W, bound }) : x) }; for (const k in L) if (!L[k]) delete L[k];
  for (const [a, b] of [['gallop', 'run'], ['trot', 'run'], ['eat', 'sniff'], ['low', 'sniff'], ['idle2', 'idle'], ['greet', 'bark']]) if (!L[a]) L[a] = { alias: L[b] ? b : 'idle' }; return L; }
/* asleep: flat on the belly, the chin on the paws, the tail round */
const sleepy = (sp, k = 1) => u => { const y = sp.br * 0.99, hip = [0, y, -sp.L * 0.5], ch = [0, y, sp.L * 0.42], hd = [0.0, sp.hs * 0.84 + 0.004, ch[2] + sp.br * 0.55 + sp.hs * 0.3]; const t = sp.tail && sp.tail.r, n = t ? t.length - 1 : 0, l = sp.tail ? sp.tail.l : 0;
  return pose(sp, { hip, ch, hd: sub3(hd, add(ch, [0, sp.hu, sp.hz])), sit: 1, flat: 1, nod: 0.06, fl: 0.2, back: 0.15 * k, tailP: t && Array.from({ length: n + 1 }, (_, i) => { const a = i / n; return [sp.bw * 1.15 * sn(a * 2.0) + a * 0.01, t[i] * 1.0 + sp.br * 0.2 * (1 - a), hip[2] - sp.br * (0.86 - a * 0.1) + l * 0.75 * a * a]; }),
    feet: [[sp.w * 1.1, sp.lr, hd[2] + sp.hs * 0.42], [-sp.w * 1.1, sp.lr, hd[2] + sp.hs * 0.42], [sp.w + sp.bw * 0.45, sp.lr, hip[2] + sp.br * 1.1], [-sp.w - sp.bw * 0.45, sp.lr, hip[2] + sp.br * 1.1]] }); };

// ---------------------------------------------------------------- the dogs
const DOG = { H: 0.2, L: 0.235, br: 0.112, bw: 0.105, w: 0.06, lr: 0.043, hs: 0.188, hu: 0.205, hz: 0.09, S: 0.27, belly: 1, bib: 1, ppm: 103 };
const MZ = [0, -0.3, 0.72, 0.36, 0.27, 0.36];
const DOGS = {
  /* fox red, the cheeks and the brows pale, a fat curl on the back */
  shiba: { ...DOG, sock: 1, sockH: 0.9, wag: 0.25, sitTail: 0, runTail: 0, tail: { l: 0.27, a: 1.35, y: 0.55, z: 0.72, k: [0.75, 0.75, 0.75, 0.6], r: [0.036, 0.046, 0.05, 0.046, 0.032, 0.02], tip: 1, tipN: 0 }, head: { mz: MZ, ear: { t: 'prick', b: [0.55, 0.56, -0.02], tip: [0.72, 1.14, -0.05], r: [0.27, 0.2, 0.17], tr: 0.08 }, masks: [{ c: 1, p: lobes(0.05, -0.12, 0.98, 0.5, -0.02) }], brow: 1, mw: 0.19 } },
  /* the pricked, plain one: tall ears, a husky's mask, a dark back, a brush held up */
  dogP: { ...DOG, H: 0.215, sock: 1, saddle: 2, tail: { l: 0.27, a: 0.9, k: [0.35, 0.2, -0.1], r: [0.026, 0.044, 0.05, 0.026], tip: 1, tipN: 0.2 }, head: { mz: MZ, ear: { t: 'prick', b: [0.5, 0.58, -0.02], tip: [0.6, 1.36, -0.05], r: [0.26, 0.2, 0.16], tr: 0.06 }, masks: [{ c: 1, p: lobes(0.22, 0.02, 0.84, 0.4) }], cap: { c: 2, p: [[0, 0.16], [0.16, 0.5], [0.5, 0.62], [1.1, 0.4], [1.0, 1.2], [0, 1.3]] } } },
  /* the hanging ears, the good soft one */
  dogF: { ...DOG, tail: { l: 0.25, a: 0.55, k: [0.25, 0.2], r: [0.034, 0.034, 0.03, 0.018], tip: 1, tipN: 0.3 }, sock: 1, sockH: 0.8, head: { mz: [0, -0.3, 0.74, 0.4, 0.29, 0.38], ear: { t: 'flop', c: 2, L: [[0.72, 0.5, 0, 0.2, 0.2, 0.2], [0.97, 0.12, 0.02, 0.18, 0.27, 0.25], [1.02, -0.36, 0.05, 0.19, 0.27, 0.25]] }, masks: [{ c: 1, p: [[0, 0.62], [0.12, 0.35], [0.2, -0.02], [0.5, -0.14], [0.66, -0.4], [0.62, -0.95], [0, -1.15]] }] } },
  /* long and low, long ears, the tan points */
  dogLow: { ...DOG, H: 0.128, L: 0.36, br: 0.1, bw: 0.095, w: 0.055, lr: 0.038, hs: 0.17, hu: 0.17, hz: 0.1, S: 0.127, sock: 1, sockH: 0.7, tail: { l: 0.24, a: 0.6, k: [0.22, 0.2], r: [0.028, 0.023, 0.018, 0.012] }, head: { mz: [0, -0.32, 0.86, 0.33, 0.25, 0.46], ear: { t: 'flop', c: 2, L: [[0.7, 0.42, 0, 0.2, 0.2, 0.2], [0.98, -0.02, 0.0, 0.18, 0.3, 0.26], [1.02, -0.56, 0.02, 0.2, 0.3, 0.28]] }, masks: [{ c: 1, p: chin(-0.12, 0.66) }], brow: 1, nw: 0.13 } },
  /* the pug: a barrel, a black mask, folded ears, a tight curl */
  dogPug: { ...DOG, H: 0.158, L: 0.19, br: 0.118, bw: 0.118, w: 0.068, lr: 0.041, hs: 0.192, hu: 0.17, hz: 0.085, S: 0.176, belly: undefined, bib: undefined, wag: 0.3, sitTail: 0.1, tail: { l: 0.16, a: 1.6, y: 0.6, z: 0.75, k: [1.2, 1.3, 1.2], r: [0.026, 0.03, 0.03, 0.026, 0.018] }, head: { mz: [0, -0.32, 0.66, 0.42, 0.27, 0.3], er: 0.16, eu: 0.48, ear: { t: 'flop', c: 2, rr: 0.16, L: [[0.68, 0.52, 0.04, 0.2, 0.14, 0.2], [0.9, 0.36, 0.08, 0.16, 0.14, 0.18], [0.95, 0.16, 0.14, 0.09, 0.1, 0.1]] }, masks: [{ c: 2, p: [[0, 0.02], [0.24, 0.0], [0.46, -0.16], [0.5, -0.42], [0.34, -0.62], [0, -0.68]] }], nw: 0.13, mark: 1, marks: a => { const g = T.NP(); for (const e of [-1, 1]) { const p = a.F(e * 0.05, 0.42), b = a.F(e * 0.16, 0.36), d = a.F(e * 0.22, 0.24); if (b[2] < 0.1) continue; g.moveTo(p[0], p[1]); g.quadraticCurveTo(b[0], b[1], d[0], d[1]); } T.inkL(g, a.K * 0.5); } } },
  /* the poodle: a cloud on the head, on the ears, the feet and the tail */
  dogFluff: { ...DOG, H: 0.215, br: 0.118, bw: 0.112, lr: 0.036, hs: 0.18, hu: 0.21, belly: undefined, bib: undefined, tail: { l: 0.17, a: 1.15, k: [0.1], r: [0.018, 0.018, 0.02], fluff: (q, t, P) => puff(q, P(add(t[2], [0, 0.022, 0])), 0.06, 7) },
    head: { mz: [0, -0.34, 0.74, 0.33, 0.25, 0.36], ear: { t: 'flop', L: [[0.8, 0.3, 0, 0.2, 0.22, 0.22], [1.0, -0.06, 0.0, 0.24, 0.28, 0.27], [1.02, -0.42, 0.0, 0.28, 0.26, 0.29]], rr: 0.3 }, sh: 0.8, post: a => { const q = T.NP(), c = a.pt([0, 0.66, -0.1]); puff(q, c, a.hs * 0.62, 9, a.hs * 0.42); T.partX(q, 0, { sh: 0.7 }, T.ell(T.NP(), a.pt([0, 0.3, 0]), a.hs * 0.78, a.hs * 0.42), a.qs); } } },
  /* the corgi: big ears, a white blaze and collar, no legs to speak of, no tail, a heart of a rump */
  dogCorgi: { ...DOG, H: 0.13, L: 0.29, br: 0.112, bw: 0.112, w: 0.062, lr: 0.039, hs: 0.184, hu: 0.182, hz: 0.095, S: 0.12, sock: 1, wag: 0.6, tail: { l: 0.045, a: 0.9, k: 0, r: [0.034, 0.028] }, head: { mz: MZ, ear: { t: 'prick', b: [0.56, 0.54, -0.02], tip: [0.86, 1.36, -0.05], r: [0.29, 0.22, 0.17], tr: 0.1 }, masks: [{ c: 1, p: [[0, 0.78], [0.1, 0.5], [0.16, 0.05], [0.46, -0.16], [0.86, -0.3], [0.9, -0.6], [0.5, -1], [0, -1.15]] }] },
    coat: a => { if (a.V.c < -0.3) { const { J, sp, V } = a, m = T.NP(); for (const e of [-1, 1]) V.loft(m, [[add(J.hip, [e * sp.bw * 0.36, -sp.br * 0.05, -sp.br * 0.7]), [sp.bw * 0.36, sp.br * 0.4, sp.br * 0.3]], [add(J.hip, [0, -sp.br * 0.8, -sp.br * 0.5]), [sp.bw * 0.16, sp.br * 0.16, sp.br * 0.2]]]); T.sub(m, 1, a.q); } } },
};
/* a cloud: a ring of rounds */
export function puff(q, c, r, n, ry = r) { T.ell(q, c, r * 0.9, ry * 0.9); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.35; T.circ(q, [c[0] + cs(a) * r * 0.78, c[1] + sn(a) * ry * 0.78], Math.min(r, ry) * 0.42); } return q; }
const rgb = c => [c >> 16 & 255, c >> 8 & 255, c & 255], ton = (a, b, t) => { const A = rgb(a), B = rgb(b), m = i => Math.round(A[i] + (B[i] - A[i]) * t); return m(0) << 16 | m(1) << 8 | m(2); }, lum = c => { const [r, g, b] = rgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const EW = 0xf6f4ee, PINK = 0xf07f7c, lk = (f, fl = 0) => b => ({ pal: f(b.look || { a: [0, 0, 0], b: [0, 0, 0] }), flags: fl });
const dogPal = L => { const a = L.a[2] || 0xc0743a, b = L.b[0] || 0xf0e6d8; return [a, b, ton(a, lum(a) < 0.2 ? 0x0c0a0c : 0x2a1a14, lum(a) > 0.75 ? 0.14 : 0.3), 0x1a1414, ton(b, PINK, 0.5), EW]; };

// ---------------------------------------------------------------- the wild ones and the cat
/* bars across the back, in the second colour, for a tabby */
const bars = us => a => { const { V, J, sp } = a, m = T.NP(); if (Math.abs(V.s) < 0.3) return; const e = V.s > 0 ? 1 : -1; for (const u of us) { const p = mix(J.hip, J.ch, u); T.cap(m, V.P(add(p, [e * sp.bw * 0.1, sp.br * 1.04, 0])), sp.br * 0.17, V.P(add(p, [e * sp.bw * 0.9, sp.br * 0.3, 0])), sp.br * 0.07); } T.sub(m, 2, a.q); };
const stripes = a => { const m = T.NP(); for (const [u, h, w] of [[0, 0.44, 0.07], [0.24, 0.5, 0.06], [-0.24, 0.5, 0.06]]) { const p = a.F(u, h, SHAPE), q = a.F(u * 1.25, 0.86, SHAPE); if (p[2] < 0.05) continue; T.cap(m, p, a.hs * w * 0.5, q, a.hs * w * 1.2); } T.sub(m, 2, a.q); };
const WILD = {
  fox: { H: 0.2, L: 0.25, br: 0.1, bw: 0.092, w: 0.054, lr: 0.035, hs: 0.172, hu: 0.182, hz: 0.095, S: 0.215, ppm: 102, belly: 1, bib: 1, sock: 2, sockH: 2.6, sitTail: -0.2, runTail: 0.1, wag: 0.4, tail: { l: 0.38, a: -0.35, k: [0.35, 0.3, 0.12, 0.1], r: [0.026, 0.056, 0.08, 0.084, 0.06, 0.02], tip: 1, tipN: 0 },
    head: { mz: [0, -0.3, 0.8, 0.3, 0.23, 0.46], ear: { t: 'prick', b: [0.56, 0.52, -0.02], tip: [0.86, 1.36, -0.05], r: [0.32, 0.22, 0.17], tr: 0.07, end: 2, endR: 0.36 }, masks: [{ c: 1, p: [[0, -0.02], [0.16, -0.06], [0.46, -0.2], [0.8, -0.02], [1.02, 0.02], [1.1, -0.6], [0.5, -1], [0, -1.15]] }], pre: a => { for (const e of [-1, 1]) a.loft(a.q, [[e * 0.78, -0.2, 0, 0.2, 0.26, 0.24], [e * 1.16, -0.46, -0.06, 0.045, 0.045, 0.045]]); }, nw: 0.12 } },
  cat: { H: 0.125, L: 0.155, br: 0.073, bw: 0.068, w: 0.038, lr: 0.026, hs: 0.118, hu: 0.128, hz: 0.052, S: 0.127, ppm: 152, ik: 0.95, belly: 1, bib: 1, sock: 1, sockH: 0.9, shine: 1, wag: 0.35, run: 'bound', sitTail: -1.2, runTail: -0.2, coat: bars([0.0, 0.34, 0.68]), tail: { l: 0.25, a: 1.0, k: [0.4, 0.15, -0.25, -0.5], r: [0.019, 0.019, 0.019, 0.018, 0.018, 0.016], tip: 2, tipN: 0.2 },
    head: { shape: [[0, 0.08, -0.02, 0.9, 0.76, 0.82], [0, -0.16, 0, 1, 0.66, 0.86]], mz: [0, -0.3, 0.72, 0.3, 0.2, 0.22], er: 0.17, glow: 1, ear: { t: 'prick', b: [0.56, 0.5, -0.02], tip: [0.76, 1.12, -0.05], r: [0.32, 0.2, 0.17], tr: 0.05 }, masks: [{ c: 1, p: [[0, 0.02], [0.12, -0.06], [0.42, -0.24], [0.52, -0.5], [0.4, -0.95], [0, -1.15]] }], marks: stripes, nc: 4, nw: 0.1, whisk: 1 } },
  raccoon: { H: 0.13, L: 0.2, br: 0.105, bw: 0.105, w: 0.06, lr: 0.034, hs: 0.142, hu: 0.13, hz: 0.085, S: 0.135, ppm: 118, ik: 0.95, belly: 1, sock: 2, sockH: 1, shine: 1, wag: 0.3, sitTail: -0.1, runTail: 0.2, tail: { l: 0.27, a: 0.25, k: [0.16, 0.14, 0.1], r: [0.036, 0.05, 0.056, 0.052, 0.03], rings: [0.2, 0.44, 0.68, 0.97], rw: 0.017 },
    head: { mz: [0, -0.3, 0.76, 0.3, 0.23, 0.34], er: 0.15, eu: 0.44, glow: 1, mask: 1, ear: { t: 'round', b: [0.74, 0.68, -0.08], r: [0.27, 0.28, 0.13], inn: 1 }, masks: [{ c: 1, p: lobes(0.3, 0.14, 0.98, 0.5, 0.08), k: 1 }, { c: 2, p: [[0, 0.02], [0.2, 0.13], [0.46, 0.17], [0.74, 0.02], [0.96, -0.26], [0.84, -0.42], [0.5, -0.32], [0.24, -0.2], [0, -0.1]] }, { c: 2, p: [[0, 0.95], [0.1, 0.6], [0.07, 0.1], [0, 0.0]] }], blush: null } },
  rat: { H: 0.04, L: 0.075, br: 0.041, bw: 0.04, w: 0.024, lr: 0.0135, hs: 0.06, hu: 0.05, hz: 0.034, S: 0.05, ppm: 235, ik: 0.95, belly: 1, sock: 3, sockH: 0.9, wag: 0.5, sitTail: -0.3, tail: { l: 0.16, a: 0.2, c: 3, y: 0, k: [-0.3, 0.25, 0.35, 0.3], r: [0.0085, 0.008, 0.0075, 0.007, 0.006, 0.005] },
    head: { mz: [0, -0.28, 0.78, 0.3, 0.24, 0.42], ear: { t: 'round', b: [0.88, 0.58, -0.1], r: [0.42, 0.42, 0.13], inn: 3 }, masks: [{ c: 1, p: chin(-0.12, 0.56) }], nc: 3, nw: 0.12, whisk: 1 } },
  squirrel: { H: 0.056, L: 0.07, br: 0.047, bw: 0.044, w: 0.025, lr: 0.0155, hs: 0.064, hu: 0.06, hz: 0.036, S: 0.055, ppm: 210, ik: 0.95, run: 'hop', belly: 1, bib: 1, wag: 0.22, sitTail: 0.1, runTail: -0.25, tail: { l: 0.23, a: 0.75, y: 0.3, z: 0.7, k: [0.7, 0.36, -0.25, -0.85, -0.95], r: [0.014, 0.031, 0.042, 0.046, 0.042, 0.03, 0.014] },
    head: { mz: [0, -0.28, 0.72, 0.32, 0.23, 0.26], ear: { t: 'prick', b: [0.54, 0.56, -0.02], tip: [0.68, 1.2, -0.05], r: [0.2, 0.18, 0.13], tr: 0.05, end: 2, endR: 0.16 }, masks: [{ c: 1, p: chin(-0.08, 0.68) }], er: 0.16, nw: 0.1 } },
  bunny: { H: 0.05, L: 0.075, br: 0.064, bw: 0.063, w: 0.034, lr: 0.02, hs: 0.082, hu: 0.09, hz: 0.045, S: 0.08, ppm: 200, ik: 0.95, belly: 1, bib: 1, wag: 0, tail: { l: 0.02, a: 0.5, c: 1, k: 0, y: 0.15, z: 0.95, r: [0.024, 0.026] },
    head: { mz: [0, -0.3, 0.72, 0.32, 0.22, 0.22], ear: { t: 'long', w: 0.21 }, masks: [{ c: 1, p: chin(-0.14, 0.5) }], nc: 3, nw: 0.1, er: 0.15 } },
};
/* the bunny sits with its feet out, hops, and sleeps in a loaf, its ears laid back */
function bunnyClips(sp) { const f = (y, z, w = 1) => [[sp.w * 0.7, y + sp.lr * 0.8, z], [-sp.w * 0.7, y + sp.lr * 0.8, z]], sit = o => pose(sp, { sit: 1, hip: [0, sp.br * 0.96, -0.035], ch: [0, sp.br * 1.12, 0.03], hd: [0, 0.006, 0], feet: [...f(0, 0.082), [sp.w + 0.02, sp.lr, 0.036], [-sp.w - 0.02, sp.lr, 0.036]], ...o });
  return { sit: { n: 2, dur: 2.4, f: u => sit(u < 0.5 ? {} : { ear: [0.5, 0], hd: [0, 0.004, 0] }) }, hop: { n: 4, dur: 0.6, f: u => { const a = Math.max(0, sn(u * TAU)), k = sn(u * TAU); return pose(sp, { hip: [0, sp.br * 0.95 + a * 0.075, -0.036 - 0.012 * a], ch: [0, sp.br * 1.1 + a * 0.085, 0.034 + 0.014 * a], pit: 0, back: 0.45 * a, g: 0, sit: a < 0.2, feet: [[sp.w * 0.7, sp.lr * 0.8 + a * 0.06, 0.08 + 0.03 * k], [-sp.w * 0.7, sp.lr * 0.8 + a * 0.06, 0.08 + 0.03 * k], [sp.w + 0.016, sp.lr + a * 0.05, 0.03 - 0.1 * a], [-sp.w - 0.016, sp.lr + a * 0.05, 0.03 - 0.1 * a]] }); } },
    sleep: { n: 1, f: () => sit({ ch: [0, sp.br * 0.95, 0.03], hd: [0, -0.02, 0.012], back: 0.95, nod: 0.08 }) }, idle: { alias: 'sit' } }; }

// ---------------------------------------------------------------- THE BIRDS
/* round as an egg, a big head, the wings folded flat along the sides, two short legs. br bw bl: the body's radius up, across, along; hs the head; bill: [half width, half height, how far out, tip width] */
const BIRD = {
  pigeon: { lg: 0.03, br: 0.055, bw: 0.054, bl: 0.066, hs: 0.056, hu: 0.078, hz: 0.036, lw: 0.02, lr: 0.0072, tl: 0.052, ppm: 235, tail: 2, wing: 0, bars: 1, head: { nw: 0, mouth: 0, eu: 0.56, ev: 0.05, er: 0.17, bill: [0.15, 0.12, 1.1, 0.05, 2], blush: [0.68, -0.26, 0.16] }, neck: 1 },
  gull: { lg: 0.045, br: 0.074, bw: 0.072, bl: 0.094, hs: 0.075, hu: 0.104, hz: 0.05, lw: 0.028, lr: 0.0095, tl: 0.07, ppm: 175, tail: 0, wing: 2, head: { nw: 0, mouth: 0, eu: 0.56, ev: 0.05, er: 0.16, bill: [0.19, 0.15, 1.24, 0.08, 3], blush: [0.68, -0.26, 0.16] } },
  duck: { lg: 0.03, br: 0.078, bw: 0.08, bl: 0.1, hs: 0.082, hu: 0.108, hz: 0.052, lw: 0.032, lr: 0.0105, tl: 0.05, up: 0.35, ppm: 170, tail: 4, wing: 0, breast: 1, collar: 5, head: { c: 2, nw: 0, mouth: 0, eu: 0.56, ev: 0.06, er: 0.15, bill: [0.3, 0.14, 1.24, 0.25, 3], blush: null } },
  gullFly: { lg: 0.075, br: 0.066, bw: 0.066, bl: 0.1, hs: 0.07, hu: 0.05, hz: 0.09, lw: 0.028, lr: 0.0095, tl: 0.09, span: 1.12, ppm: 84, tail: 0, wing: 0, fly: 1, head: { nw: 0, mouth: 0, eu: 0.56, ev: 0.05, er: 0.17, bill: [0.2, 0.16, 1.24, 0.08, 3], blush: [0.68, -0.26, 0.16] } },
};
function birdPose(sp, o = {}) { const C = [0, sp.lg + sp.br + (o.bob || 0), 0], g = o.g || [[0, 0], [0, 0]]; return { ...o, C, hd: add(C, o.hd || [0, sp.hu, sp.hz]), pit: o.pit || 0, feet: [1, -1].map((e, i) => [e * sp.lw, sp.lr * 0.9 + g[i][0], g[i][1]]) }; }
function drawBird(J, th, sp) { const { NP, part, partX, sub, cap, circ, blob, poly, limb } = T; T.setInk(T.ink() * 0.95); const V = look(th), { P, Z, c, s, loft } = V, { br, bw, bl } = sp, C = J.C, R = v => add(C, T.R3(v, J.pit, 0, 0)), back = V.v > 2, tip = sp.up || 0.05;
  const L = [[R([0, br * tip, -bl * 0.95]), [bw * 0.42, br * 0.4, br * 0.4]], [C, [bw, br, br * 1.02]], [R([0, br * 0.12, bl * 0.42]), [bw * 0.92, br * 0.92, br * 0.9]]], body = () => loft(NP(), L), hl = () => poly(NP(), hull(L.flatMap(x => V.E(...x))));
  if (!J.fly) for (const f of [...J.feet].sort((a, b) => Z(a) - Z(b))) { const q = NP(), l = sp.lr; cap(q, P(add(C, [f[0], -br * 0.7, 0])), l, P(f), l); cap(q, P(f), l, P(add(f, [0, -l * 0.1, l * 3.6])), l * 0.85); part(q, 3, { sh: 0.2 }); }
  const tail = () => { const q = NP(), w = bw * 0.42, y = br * tip, a = R([0, y, -bl * 0.8]), b = R([0, y + (sp.up ? br * 0.35 : -br * 0.15), -bl * 0.95 - sp.tl]); loft(q, [[a, [w, br * 0.24, 0.01]], [b, [w * (J.fly ? 1.5 : 0.85), br * 0.12, 0.008]]]); part(q, sp.tail, { sh: 0.5 }); };
  const head = () => headOf(V, J, sp.head, sp.hs);
  /* folded: a drop from the shoulder to the tail, flat on the side. Spread: an arm and a hand, the feathers behind it */
  const fold = (e, n) => { const q = NP(), k = [[R([e * bw * 0.74, br * 0.14, bl * (V.v === 3 ? -0.02 : 0.2)]), [bw * 0.3, br * 0.56, bl * 0.42]], [R([e * bw * 0.66, br * 0.02, -bl * 0.42]), [bw * 0.24, br * 0.44, bl * 0.4]], [R([e * bw * 0.3, br * 0.06, -bl * 1.22]), [bw * 0.1, br * 0.1, bl * 0.08]]]; loft(q, k); part(q, sp.wing, { sh: 0.6 });
    if (sp.bars && n && Math.abs(s) > 0.3) { const m = NP(); for (const z of [-0.28, -0.62]) cap(m, P(R([e * bw * 0.9, br * 0.42, bl * z])), br * 0.085, P(R([e * bw * 0.9, -br * 0.5, bl * (z + 0.12)])), br * 0.085); sub(m, 2, q); } };
  const spread = e => { const a = J.flap * 0.95, S = sp.span / 2, at = R([e * bw * 0.55, br * 0.35, bl * 0.15]), m = add(at, [e * S * 0.45 * cs(a * 0.6), S * 0.45 * sn(a * 0.6), 0.012]), t = add(m, [e * S * 0.55 * cs(a * 1.25), S * 0.55 * sn(a * 1.25), -0.05]), q = NP(), dz = -0.13, dy = -0.045, u = 0.026;
    blob(q, [at, m, t, add(mix(m, t, 0.62), [0, dy * 0.8, dz * 0.62]), add(m, [0, dy, dz]), add(at, [0, dy, dz])].map(P), 0.75); limb(q, [P(at), P(m), P(t)], [u, u * 0.9, u * 0.55]); return [q, m, t, Z(m)]; };
  const wing = (e, on) => { const [q, m, t] = spread(e); if (on) partX(q, sp.wing, { sh: 0.8 }, circ(NP(), P(R([e * bw * 0.4, br * 0.2, 0])), br * 0.8), hl()); else part(q, sp.wing, { sh: 0.8 }); const w = NP(); cap(w, P(mix(m, t, 0.72)), 0.05, P(add(t, mul(sub3(t, m), 0.2))), 0.07); sub(w, 2, q); };
  const tone = q => { if (sp.breast) { const m = NP(); loft(m, [[R([0, -br * 0.28, bl * 0.55]), [bw * 1.05, br * 0.66, br * 0.62]], [R([0, br * 0.3, bl * 0.62]), [bw * 1.05, br * 0.6, br * 0.6]]]); if (!back) sub(m, 1, q); } };
  if (J.fly) { const o = [1, -1].sort((a, b) => a * s - b * s); if (!back) tail(); if (Math.abs(s) > 0.3) wing(o[0]); else if (c > 0) { wing(1); wing(-1); } if (back) head(); const q = body(); part(q, 0, { sh: 1.2 }); if (back) { if (Math.abs(s) < 0.3) { wing(1, 1); wing(-1, 1); } tail(); } if (!back) head(); if (Math.abs(s) > 0.3) wing(o[1], 1); return; }
  const near = s > 0 ? 1 : -1, sd = Math.abs(s) > 0.3; if (!back) tail(); if (!sd && c > 0) { fold(1); fold(-1); } if (sd) fold(-near); if (back) head(); const q = body(); part(q, 0, { sh: 1.2 }); tone(q); if (!sd && c < 0) { fold(1); fold(-1); } if (back) tail(); if (sd) fold(near, 1);
  if (!back) { if (sp.neck !== undefined || sp.collar !== undefined) { const n = NP(); loft(n, [[mix(C, J.hd, 0.55), [bw * 0.86, br * 0.52, br * 0.7]], [mix(C, J.hd, 0.85), [bw * 0.7, br * 0.4, br * 0.5]]]); part(n, sp.collar ?? sp.neck, { sh: 0.8 }); } head(); } }
const bill = a => { const [w, h, z, t, c] = a.K0, q = T.NP(), y = -0.17; const o = a.J.open || 0; a.loft(q, [[0, y, 0.72, w, h, 0.16], [0, y - 0.09 + o * 0.05, z, t, Math.max(0.05, t * 0.32), 0.05]]); T.part(q, c, { sh: 0.4, ink: a.K * 0.8 }); if (w > 0.2) { for (const e of [-1, 1]) { const p = a.pt([e * 0.08, y + 0.04, 1.08]); if (e * a.sf < -0.3) continue; T.inkF(T.circ(T.NP(), p, a.hs * 0.026)); } } };
function birdClips(sp) { const S = 0.08, f = x => birdPose(sp, x), W = u => sn(u * TAU);
  if (sp.fly) return { fly: { n: 5, f: u => f({ fly: 1, flap: u * 5 / 4 * 2 - 1, bob: -0.012 * (u * 5 / 4 * 2 - 1) }) }, still: { alias: 'fly' }, idle: { alias: 'fly' } };
  const dn = [0, -(sp.br + sp.lg) + sp.hs * 1.02, sp.bl * 0.98];
  return { idle: { n: 2, dur: 2.4, f: u => f({ hd: [0, sp.hu - (u < 0.5 ? 0 : 0.003), sp.hz], roll: u < 0.5 ? 0 : 0.14 }) },
    walk: { n: 4, dur: 0.5, f: u => { const g = gait(u, [0, 0.5], S, 0.6, 0.016), k = W(u * 2 + 0.1); return f({ g, bob: 0.004 * Math.abs(W(u)), hd: [0, sp.hu, sp.hz + 0.011 * k] }); } },
    peck: { n: 2, dur: 0.5, f: u => f(u < 0.5 ? { pit: 0.5, hd: dn, nod: 0.55 } : { pit: 0.32, hd: add(dn, [0, sp.hs * 0.42, -0.004]), nod: 0.38 }) },
    bob: { n: 2, dur: 0.6, f: u => f({ hd: [0, sp.hu + (u < 0.5 ? 0.006 : -0.012), sp.hz + (u < 0.5 ? 0.008 : -0.002)] }) }, hop: { alias: 'walk' } }; }
for (const k in BIRD) { const h = BIRD[k].head; h.under = a => bill({ ...a, K0: h.bill }); h.shape = [[0, 0.06, -0.02, 0.92, 0.84, 0.88], [0, -0.14, 0, 1, 0.74, 0.9]]; }

// ---------------------------------------------------------------- THE HORSE
/* still a proper horse, a draught horse: its joints, its gaits, its size and where the reins are tied are chars2d.js's own (T.horseClips). Rounder: a full
   barrel, a thick arched neck, feathered feet, a mane in soft locks, a deep cheeked head with a pale blaze and big kind eyes. Its harness: collar, saddle and girth, traces, breeching, bridle, in colour 5 */
function drawHorse(J, th) { const { NP, part, partX, sub, inkL, inkF, eyeHi, cap, circ, ell, poly } = T, V = look(th), { P, Z, c, s, loft } = V, L = [], side = Math.abs(s), by = J.by, K = T.ink(), bb = J.br * 0.012, H = J.H, nz = (z, w = 1) => mul(z, w);
  const B = [[0.36, 1.125, 0.265, 0.325, 0.26], [-0.04, 1.105 - bb, 0.29 + bb, 0.325 + bb, 0.26], [-0.47, 1.135, 0.285, 0.315, 0.26]].map(([z, y, a, b, d]) => [[0, y + by, z], [a, b, d]]), body = () => loft(NP(), B);
  const NR = [0.275, 0.215, 0.178, 0.16], nk = J.nk.map(([p], i) => [p, [NR[i] * 0.64, NR[i], NR[i]]]), neck = () => loft(NP(), nk);
  const strap = (q, pts, w) => { for (let i = 0; i < pts.length - 1; i++) { const [a, na] = pts[i], [b, nb] = pts[i + 1]; if (Z(na) < -0.02 || Z(nb) < -0.02) continue; cap(q, P(a), w / 2, P(b), w / 2); } return q; };
  // the tail: one full curve
  L.push([Z([0, 1, -0.95]), () => { const q = NP(), R = [0.055, 0.088, 0.112, 0.1, 0.03]; bend(q, J.tail, R, P); if (c < -0.3) partX(q, 2, { sh: 0.9 }, circ(NP(), P(J.tail[0]), 0.06), body()); else part(q, 2, { sh: 0.9 }); }]);
  // the legs, one soft shape each, feathers at the foot, a round hoof
  for (const l of J.legs) { const zl = Z([l.s * 0.2, 0, l.fr ? 0.44 : -0.6]); L.push([zl, () => { const q = NP(), R = l.fr ? [0.16, 0.128, 0.082, 0.068, 0.08] : [0.215, 0.142, 0.088, 0.07, 0.082], mid = mix(l.k, l.f, 0.5), pt = [l.top, l.at, l.k, mid, l.f], hb = l.hoof.reduce((a, h) => add(a, mul(h, 1 / l.hoof.length)), [0, 0, 0]);
      const h = NP(); poly(h, hull(l.hoof.map(p => { const d = sub3(p, hb); return P(add(hb, [d[0] * 1.35, d[1], d[2] * 1.2])); }))); part(h, 3, { sh: 0.3 });
      for (let i = 0; i < 4; i++) cap(q, P(pt[i]), R[i], P(pt[i + 1]), R[i + 1]); cap(q, P(l.f), R[4], P(mix(l.f, hb, 0.55)), 0.085);
      if (zl > 0 || side < 0.5) partX(q, 0, { sh: 0.9 }, circ(NP(), P(l.top), l.fr ? 0.36 : 0.46), body()); else part(q, 0, { sh: 2.4 });
      const f = NP(); cap(f, P(mix(l.k, l.f, 0.72)), 0.1, P(hb), 0.12); sub(f, 1, q); }]); }
  // the body; the saddle, the girth, the traces along the sides
  L.push([0, () => { const q = body(); part(q, 0, { sh: 2.2 }); const m = NP(), g = []; for (let i = 0; i <= 26; i++) { const t = i / 26 * TAU; g.push([[0.285 * cs(t), 1.108 + by + 0.335 * sn(t), 0.12], [cs(t), sn(t) * 0.6, 0]]); } strap(m, g, 0.06);
    for (const z of [0.05, 0.19]) for (const e of [1, -1]) cap(m, P([0, 1.42 + by, z]), 0.05, P([e * 0.13, 1.37 + by, z]), 0.045);
    for (const e of [1, -1]) strap(m, [0.4, 0.2, 0, -0.22, -0.46].map(z => [[e * 0.28, 1.0 + by, z], [e, 0, 0]]), 0.042); sub(m, 5, q); }]);
  // the breeching round the quarters
  L.push([side > 0.35 ? 0.24 : Z([0, 0, -0.7]) + 0.01, () => { const q = body(); for (const l of J.legs) if (!l.fr) cap(q, P(l.top), 0.215, P(l.at), 0.142); const m = NP(); strap(m, Array.from({ length: 17 }, (_, i) => { const t = -PI / 2 + PI * i / 16; return [[0.29 * sn(t), 1.0 + by, -0.44 - 0.33 * cs(t)], [sn(t), 0, -cs(t)]]; }), 0.055);
    for (const e of [1, -1]) strap(m, [[[e * 0.02, 1.46 + by, -0.44], [e * 0.3, 1, 0]], [[e * 0.18, 1.37 + by, -0.46], [e, 0.5, 0]], [[e * 0.27, 1.18 + by, -0.48], [e, 0, 0]], [[e * 0.285, 1.0 + by, -0.5], [e, 0, -0.1]]], 0.04); sub(m, 5, q); }]);
  // the loops that carry the shafts
  for (const e of [1, -1]) L.push([Z([e * 0.42, 0, 0.17]) + 0.02, () => { if (side > 0.95) return; const q = NP(); cap(q, P([e * 0.28, 1.045 + by, 0.17]), 0.02, P([e * 0.462, 1.0, 0.17]), 0.024); sub(q, 5); }]);
  // the neck, its mane, the collar
  const zn = Z(J.nk[2][0]) * 0.9 + 0.02, N = J.nk, up = N.map((x, i) => { const a = N[Math.max(0, i - 1)][0], b = N[Math.min(3, i + 1)][0], d = sub3(b, a), l = hy(...d); return [0, d[2] / l, -d[1] / l]; }), e0 = side < 0.3 ? 0 : s > 0 ? 1 : -1;
  const mane = () => { const q = NP(); for (let i = 0; i <= 6; i++) { const t = 0.12 + i / 6 * 2.78, k = Math.min(2, Math.floor(t)), f = t - k, p = mix(N[k][0], N[k + 1][0], f), rr = NR[k] + (NR[k + 1] - NR[k]) * f, u = mix(up[k], up[k + 1], f), a = add(p, mul(u, rr * 0.93)), b = add(add(p, mul(u, rr * 0.38)), [e0 * rr * 0.6, -0.035, 0]); cap(q, P(a), 0.075, P(b), 0.066); } part(q, 2, { sh: 0.7 }); };
  L.push([zn, () => { if (c > 0.3 && !e0) mane(); const q = neck(); partX(q, 0, { sh: 1.5 }, circ(NP(), P(J.nk[0][0]), 0.38), body()); if (e0 || c < 0) mane(); }]);
  L.push([side > 0.35 ? 0.25 : zn + 0.001, () => { const q = neck(); for (const l of J.legs) if (l.fr) cap(q, P(l.top), 0.16, P(l.at), 0.128); q.addPath(body()); const cu = [0, 0.864, -0.503], cc = add(J.nk[0][0], [0, -0.03, 0.06]), cp = []; for (let i = 0; i <= 28; i++) { const t = i / 28 * TAU; cp.push([add(cc, add([0.2 * cs(t), 0, 0], mul(cu, 0.29 * sn(t)))), add([cs(t), 0, 0], add(mul(cu, sn(t) * 0.6), [0, 0, 0.35]))]); }
    const m = strap(NP(), cp, 0.09); sub(m, 5, q); }]);
  // the head
  L.push([Z(H(0.2)) * 0.9 + 0.06, () => { const E = (t, u, r, k) => [H(t, u), [r * k, r, r]], hq = loft(NP(), [E(0.03, 0.0, 0.135, 0.86), E(0.17, -0.025, 0.158, 0.84), E(0.33, -0.012, 0.115, 0.86), E(0.5, -0.004, 0.106, 1.0)]);
    if (J.jaw) loft(hq, [[H(0.32, -0.06), [0.06, 0.07, 0.07]], [H(0.52, -0.1 - 0.035 * J.jaw), [0.062, 0.045, 0.045]]]);
    const ear = e => { const an = J.ear[e > 0 ? 0 : 1], b = H(-0.045, 0.07, e * 0.075), v = add(add(mul(J.hd, -0.92 * cs(an) - 0.1), mul(J.hn, 0.55 - 1.1 * sn(an))), [e * 0.24, 0, 0]), d = mul(v, 1 / hy(...v)), q = NP(), i = NP(); loft(q, [[b, [0.05, 0.05, 0.05]], [add(b, mul(d, 0.085)), [0.046, 0.05, 0.05]], [add(b, mul(d, 0.17)), [0.016, 0.018, 0.018]]]); partX(q, 0, { sh: 0.4 }, circ(NP(), P(b), 0.066), hq);
      if (c > -0.3) { loft(i, [[add(b, mul(d, 0.055)), [0.024, 0.026, 0.026]], [add(b, mul(d, 0.13)), [0.01, 0.012, 0.012]]]); sub(i, 4, q); } }, es = [-1, 1].sort((a, b) => a * s - b * s);
    const lock = () => { const q = NP(); for (const [t, u, r] of [[-0.05, 0.1, 0.062], [0.03, 0.135, 0.058], [0.1, 0.135, 0.036]]) circ(q, P(H(t, u, 0.01)), r); part(q, 2, { sh: 0.5 }); };
    if (c < -0.3) { part(hq, 0, { sh: 1.2 }); es.forEach(ear); const q = NP(); for (const t of [-0.05, 0.05]) circ(q, P(H(t, 0.085)), 0.075); part(q, 2, { sh: 0.4 }); if (e0) return; mane(); return; }
    ear(es[0]); partX(hq, 0, { sh: 1.2 }, circ(NP(), P(J.nk[3][0]), 0.15), neck());
    { const m = NP(); loft(m, [E(0.5, -0.006, 0.112, 1.0), E(0.66, -0.01, 0.12, 1)]); sub(m, 1, hq); const z = NP(); loft(z, [[H(0.1, 0.13), [0.022, 0.03, 0.03]], [H(0.2, 0.12), [0.04, 0.035, 0.035]], [H(0.45, 0.085), [0.034, 0.04, 0.04]]]); sub(z, 1, hq); }
    for (const e of [1, -1]) if (e * s > -0.3 && (side < 0.3 || e * s > 0)) sub(ell(NP(), P(H(0.3, -0.045, e * 0.09)), 0.038, 0.026, 0), 4, hq);
    /* the bridle, and the ring of the bit */
    { const m = NP(); for (const e of [1, -1]) { const n = [e, 0, 0]; strap(m, [[H(-0.03, 0.03, e * 0.1), n], [H(0.2, -0.085, e * 0.12), n], [H(0.45, -0.05, e * 0.095), n]], 0.028); } strap(m, Array.from({ length: 15 }, (_, i) => { const t = -PI * 0.15 + PI * 1.3 * i / 14; return [H(0.4, 0.098 * sn(t) - 0.006, 0.098 * cs(t)), add([cs(t), 0, 0], mul(J.hn, sn(t)))]; }), 0.034); sub(m, 5, hq); }
    for (const e of [1, -1]) { if (Z([e * 0.75, 0.1, 0.55]) < 0.12) continue; const n = P(H(0.565, 0.035, e * 0.048)); inkF(ell(NP(), n, 0.011 + 0.005 * side, 0.017, 0)); }
    if (side > 0.35) { const e = s > 0 ? 1 : -1, m = NP(); m.moveTo(...P(H(0.592, -0.052, e * 0.03))); m.quadraticCurveTo(...P(H(0.54, -0.066, e * 0.05)), ...P(H(0.47, -0.04, e * 0.08))); inkL(m, K * 0.65); } else { const m = NP(), a = P(H(0.56, -0.045, -0.045)), b = P(H(0.6, -0.066)), d = P(H(0.56, -0.045, 0.045)); m.moveTo(...a); m.quadraticCurveTo(b[0], b[1], ...d); inkL(m, K * 0.65); }
    lock(); ear(es[1]);
    for (const e of [-1, 1]) { if (Z([e * 0.92, 0.1, 0.38]) < 0.14) continue; const p = P(H(0.17, 0.02, e * (side < 0.3 ? 0.098 : 0.09))), r = 0.057; inkF(ell(NP(), p, r / 1.28, r, 0)); eyeHi(p, r); } }]);
  L.sort((a, b) => a[0] - b[0]); for (const e of L) e[1](); }

// ---------------------------------------------------------------- hand it over
const strides = sp => { const S = sp.S ?? sp.H * 0.8; return { stride: S / 0.62, runStride: S * 1.2 / 0.44 / 0.5, trotStride: S * 1.2 / 0.44 / 0.5 }; };
function quad(o, sp, x, pal, more = {}) { const clips = boxed(quadClips(sp, x), (J, th) => drawQuad(J, th, sp), sp.ppm); return { ...o, old: undefined, clips, ppm: sp.ppm, boxV, draw: (J, th) => drawQuad(J, th, sp), track: o.track === null ? null : J => [J.hd, J.nb], ...strides(sp), look: pal ? lk(pal, sp.shine ? 1 : 0) : o.look, ...more }; }
export function beast(name, o) { if (!T) return null; try { return make(name, o); } catch (e) { console.warn('[beasts2d]', name, e); return null; } }
function make(name, o) {
  if (DOGS[name]) { const sp = DOGS[name], pal = name === 'dogPug' ? L => { const p = dogPal(L); p[2] = 0x2c2422; p[4] = ton(p[0], PINK, 0.5); return p; } : dogPal; return quad(o, sp, { curl: { n: 1, f: sleepy(sp) } }, pal); }
  if (name === 'monkey') return MONKEY && MONKEY(o);
  if (name === 'horse') { const C = T.horseClips(), lk0 = o.look, d = drawHorse; return { ...o, old: undefined, clips: { ...boxed(C, d, 52), gallop: { alias: 'run' }, trot: { alias: 'run' }, eat: { alias: 'sniff' }, low: { alias: 'sniff' }, greet: { alias: 'bark' }, sit: { alias: 'idle' } }, ppm: 52, boxV, draw: d, look: b => { const q = lk0(b), p = q.pal.slice(); p[1] = lum(p[0]) > 0.7 ? 0xfaf4ea : ton(p[0], 0xfff2dc, 0.78); p[4] = ton(p[0], PINK, 0.5); return { ...q, pal: p }; } }; }
  if (BIRD[name]) { const sp = BIRD[name], lk0 = o.look, d = (J, th) => drawBird(J, th, sp); return { ...o, old: undefined, clips: boxed(birdClips(sp), d, sp.ppm), ppm: sp.ppm, boxV, draw: d, track: o.track ? J => [J.hd] : o.track, look: lk(L => { const p = lk0({ look: L }).pal.slice(); if (name === 'pigeon') { p[1] = ton(p[1], lum(p[0]) > 0.75 ? 0xb8d8c8 : 0x4a9a86, 0.42); p[2] = ton(p[0], 0x1c1c26, 0.52); p[3] = 0xe8857e; } if (name !== 'duck') p[4] = ton(p[0], PINK, name === 'pigeon' ? 0.42 : 0.5); return p; }) }; }
  const sp = WILD[name]; if (!sp) return null; const lk0 = o.look, pal = f => L => f(lk0({ look: L }).pal);
  if (name === 'fox') return quad(o, sp, {}, pal(p => [p[0], 0xf8efe2, 0x33242a, 0x1a1414, ton(0xf8efe2, PINK, 0.5), p[5]]));
  if (name === 'cat') { const low = { nod: 0.02 }; return quad(o, sp, x => ({ hiss: { n: 1, f: u => pose(sp, { arch: 0.045, tailP: tailOf({ ...sp, tail: { ...sp.tail, a: 1.5, k: [0.15, 0.1, 0, 0] } }, [0, sp.H, -sp.L / 2], {}), back: 1.1, jaw: 1.1, hd: [0, -0.02, 0.012], nod: -0.05 }) }, loaf: { n: 1, f: u => ({ ...sleepy(sp)(u), hd: [0, sp.br * 0.86 + sp.hu * 0.8, sp.L * 0.42 + sp.hz * 0.7], legs: false, back: 0, ...low }) } }), pal(p => [p[0], p[1], ton(p[0], lum(p[0]) < 0.3 ? 0x08080a : 0x4a2410, lum(p[0]) < 0.3 ? 0.4 : 0.42), 0x1a1a1e, 0xef9a9c, p[5]])); }
  if (name === 'raccoon') return quad(o, sp, {}, () => [0x8b8a94, 0xeceae6, 0x3a3742, 0x2a2a2e, 0xf09a98, 0xffeaa0], { track: J => [add(J.hd, [0, -0.04, 0.05]), J.nb] });
  if (name === 'rat') return quad(o, sp, {}, pal(p => [p[0], ton(p[0], 0xffffff, 0.6), p[2], 0xeba0a4, ton(p[0], PINK, 0.5), EW]));
  if (name === 'squirrel') return quad(o, sp, { sniff: { n: 2, dur: 0.5, f: u => pose(sp, { sw: 0.2, sp: u * TAU, hd: [0, -0.03 + (u < 0.5 ? 0 : 0.005), 0.018], nod: 0.2 }) } }, () => [0xa5643a, 0xf6e6cc, 0x74402a, 0x2a1a12, 0xf0948a, EW]);
  if (name === 'bunny') { const c = boxed(bunnyClips(sp), (J, th) => drawQuad(J, th, sp), sp.ppm); return { ...o, old: undefined, clips: c, ppm: sp.ppm, boxV, draw: (J, th) => drawQuad(J, th, sp), look: lk(pal(p => [p[0], 0xf4eadb, p[2], 0xf09aa0, 0xf0a0a4, EW])) }; }
  return null; }

export { ton, lum, PINK, add, mix, sub3, mul };
