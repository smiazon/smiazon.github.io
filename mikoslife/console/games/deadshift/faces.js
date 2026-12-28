// DEAD SHIFT — the heads of the dead: one ball of clay pushed into a face, a mouth that never moves, and two buttons for eyes.
// head(m, o) presses it into a Clay. Buttons draws every eye on the map: each kind of button is one draw however many wear it.
import * as THREE from 'three';
import { Clay, L, FACES, faceUV, buttonMat, stuff, clay, dark } from './doll.js';

const { sin, cos, abs, max, min, exp, PI } = Math, sat = (v) => max(0, min(1, v)), sm = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); }, bump = (x, y, a, b) => exp(-(x * x) / (a * a) - (y * y) / (b * b));
const pick = (a) => a[Math.floor(Math.random() * a.length)], span = (a, b) => a + Math.random() * (b - a);

/** the shape of one head. at(d): where the clay is in the direction d (y up, z the face). on(x, y): the front of the face at a place */
export class Skull {
  constructor({ wide = 1, long = 1, chin = 0.5, cheek = 0.5, nose = 1, seed = 0 } = {}) { Object.assign(this, { wide, long, chin, cheek, nose, seed }); }
  at(x, y, z, out) {
    const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const down = sm(-0.05, -1, y), front = max(0, z), k = this.seed;
    let W = 0.174 * this.wide * (1 - down * down * (0.36 + this.chin * 0.16) - down * 0.05), H = 0.212 * this.long, D = 0.165 * (1 - down * (z < 0 ? 0.5 : 0.16)); H *= y > 0 ? 0.98 : 0.94;
    let X = x * W, Y = y * H, Z = z * D; const g = 1 + 0.012 * sin(x * 5 + k) * cos(y * 4 + k * 2) + 0.007 * sin(z * 7 + y * 6 + k * 3); X *= g; Y *= g; Z *= g; // nobody rolls a perfect ball
    if (front > 0) { const f = front, c = this.cheek; Z += f * (0.011 * c * (bump(X - 0.082, Y + 0.05, 0.04, 0.036) + bump(X + 0.082, Y + 0.05, 0.04, 0.036)) - 0.010 * (bump(X - 0.07, Y - 0.036, 0.05, 0.045) + bump(X + 0.07, Y - 0.036, 0.05, 0.045)) + 0.008 * bump(X, Y - 0.105, 0.1, 0.024) + 0.013 * this.chin * bump(X, Y + 0.165, 0.04, 0.026) + 0.006 * bump(X, Y + 0.108, 0.045, 0.02) - 0.005 * bump(X, Y + 0.137, 0.035, 0.01));
      const n = this.nose; Z += f * n * (0.041 * bump(X, Y + 0.03, 0.0165 * (0.7 + n * 0.3), 0.0165) + 0.016 * bump(X, 0, 0.0135, 1) * sm(-0.035, -0.01, Y) * sm(0.085, 0.02, Y) + 0.013 * (bump(X - 0.017, Y + 0.036, 0.009, 0.009) + bump(X + 0.017, Y + 0.036, 0.009, 0.009))); X += 0.004 * f * sin(k * 7) * bump(X, Y + 0.03, 0.03, 0.04); }
    out.x = X; out.y = Y; out.z = Z; return out;
  }
  on(x, y, off = 0) { const p = {}; let a = x / 0.172, b = y / 0.21, c = 1; for (let i = 0; i < 12; i++) { const r = Math.hypot(a, b); if (r > 0.97) { a *= 0.97 / r; b *= 0.97 / r; } c = Math.sqrt(max(0.01, 1 - a * a - b * b)); this.at(a, b, c, p); a += (x - p.x) / 0.18; b += (y - p.y) / 0.215; } return p.z + off; }
  normal(x, y, e = 0.006) { const n = new THREE.Vector3(this.on(x - e, y) - this.on(x + e, y), this.on(x, y - e) - this.on(x, y + e), 2 * e); return n.normalize(); }
  /** the back plane of a button of radius r laid on the face at x, y: nothing of the face comes through it */
  seat(x, y, r) { const n = this.normal(x, y, r * 0.7).lerp(new THREE.Vector3(0, 0, 1), 0.35).normalize(); let up = -9; for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, k = i % 2 ? 1 : 0.6, px = x + cos(a) * r * k, py = y + sin(a) * r * k; up = max(up, (px - x) * n.x + (py - y) * n.y + this.on(px, py) * n.z); } up = max(up, this.on(x, y) * n.z); return { p: new THREE.Vector3(x, y, (up - 0.004) / n.z), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), n, r }; }
  /** a skin laid over part of the head: everything within edge(a) of the crown (a: 0 the front, in radians round) */
  shell(m, st, { edge, thick = 0.012, seg = 24, rows = 8, tile = 5, tilt = 0, lean = 0, puff = null, hem = 0.6, len = 2 }) {
    const p = {}, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, lean)), d = new THREE.Vector3(), E = []; const sg = m.n(seg, 8), rw = m.n(rows, 4); for (let i = 0; i <= sg; i++) E.push(edge((i / sg - 0.5) * 2 * PI));
    return m.grid(sg, rw, st, (u, v, o) => { const a = (u - 0.5) * 2 * PI, e = E[Math.round(u * sg)], b = (1 - v) * e; d.set(sin(a) * sin(b), cos(b), cos(a) * sin(b)).applyQuaternion(q); this.at(d.x, d.y, d.z, p); const t = (typeof thick === 'function' ? thick(a, 1 - v) : thick) * (v < 0.01 ? hem : 1); o.x = p.x + d.x * t; o.y = p.y + d.y * t; o.z = p.z + d.z * t; puff?.(o, a, 1 - v); o.s = u * tile; o.t = b * len * 0.5; o.ao = v < 0.01 ? 0.7 : 1; });
  }
}

/** what is painted on the clay of one head: skin [light, dark], mouth 'thread' | 'line' | 'open' | 'lips' | 'none' */
export function head(m, o) {
  const S = o.skull, [c, c2] = o.skin, face = stuff(c, L.FACE + (o.face ?? 0) % FACES, o.speck || 0x74482e, { fuzz: 0 }), at = {}; const warp = (t, k) => t * (1 - k) + t * t * t * k;
  m.grid(m.fine ? 38 : 20, m.fine ? 30 : 16, face, (u, v, p) => { const a = PI * warp(u * 2 - 1, 0.52), b = PI / 2 * (warp(v * 2 - 1, 0.35)) - 0.1 * (1 - (v * 2 - 1) ** 2); S.at(sin(a) * cos(b), sin(b), cos(a) * cos(b), at); p.x = at.x; p.y = at.y; p.z = at.z; const w = faceUV(at.x, at.y), s = at.z > 0 ? 1 : 0; p.s = s ? w[0] : at.x > 0 ? 0.93 : 0.07; p.t = w[1]; p.ao = 1 - 0.45 * sm(-0.11, -0.2, at.y) * sm(0.08, -0.04, at.z); });
  // ears: a pat of clay with a thumb pushed in
  if (!o.noEars) for (const k of [-1, 1]) { S.at(k, -0.02, -0.12, at); const ex = at.x + k * 0.004; m.ball(clay(c), ex, 0.004, -0.018, 0.036, 0.5, 1.08, 0.78, m.fine ? 10 : 6, { rot: [0, -k * 0.35, k * 0.12] }); if (m.fine) { m.ball(clay(c2), ex + k * 0.011, 0.006, -0.006, 0.02, 0.45, 1.1, 0.8, 7, { rot: [0, -k * 0.35, k * 0.12] }); } }
  // brows: two thin rolls that say nothing
  if (o.brow) for (const k of [-1, 1]) { const y0 = 0.108 + (o.browY || 0) + (k > 0 ? o.odd || 0 : 0), P = []; for (let i = 0; i <= 4; i++) { const f = i / 4, x = k * (0.034 + f * 0.072), y = y0 + sin(f * PI * 0.8) * 0.012 - f * 0.006; P.push([x, y, S.on(x, y, 0.001), 0.0062 * (o.browW || 1) * (0.55 + sin((f * 0.8 + 0.15) * PI) * 0.6)]); } m.tube(o.brow, P, 5, { flat: 1 }); }
  mouth(m, S, o);
  // mended: a seam somewhere on the head
  if (o.seam && m.fine) { const A = o.seam, P = []; for (let i = 0; i <= 6; i++) { const f = i / 6, x = A[0] + (A[2] - A[0]) * f + sin(f * 5) * 0.003, y = A[1] + (A[3] - A[1]) * f; P.push([x, y, S.on(x, y, -0.0005), 0.0022]); } m.tube(clay(dark(c2, 0.5)), P, 4); const dx = A[2] - A[0], dy = A[3] - A[1], l = Math.hypot(dx, dy), nx = -dy / l * 0.012, ny = dx / l * 0.012; for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6, x = A[0] + dx * f, y = A[1] + dy * f, t = i % 2 ? 0.15 : -0.15; m.stitch(stuff(o.thread || 0x2a1a16, L.YARN), [x - nx, y - ny + t * 0.012, S.on(x - nx, y - ny, 0.001)], [x + nx, y + ny - t * 0.012, S.on(x + nx, y + ny, 0.001)], [0, 0, 1], 0.0022, 0.003); } }
}
function mouth(m, S, o) {
  const [c, c2] = o.skin, y = -0.104, w = o.mouthW || 0.036, tilt = o.mouthTilt || 0, P = (f, up = 0, off = 0) => { const x = f * w, q = y + f * tilt + up; return [x, q, S.on(x, q, off)]; }, ink = o.thread || 0x2a1a16;
  if (o.mouth === 'thread') { // sewn shut
    const T = stuff(ink, L.YARN, dark(ink, 0.6)), Q = []; for (let i = 0; i <= 8; i++) { const f = i / 4 - 1; Q.push([...P(f, sin(i * 2.2) * 0.0012, 0), 0.0026]); } m.tube(T, Q, 4); const n = m.fine ? Math.round(w / 0.0068) : 4; for (let i = 0; i < n; i++) { const f = (i + 0.5) / n * 2 - 1, h = 0.0085 + (i * 7 % 3) * 0.0016, l = ((i * 5 % 4) - 1.5) * 0.03; m.stitch(T, P(f - l, -h, 0.0005), P(f + l, h, 0.0005), [0, 0, 1], m.fine ? 0.0023 : 0.003, 0.004); } }
  else if (o.mouth === 'line') { const Q = []; for (let i = 0; i <= 6; i++) { const f = i / 3 - 1; Q.push([...P(f, 0, -0.0012), 0.003 * (1 - f * f * 0.6)]); } m.tube(clay(dark(c2, 0.32)), Q, 4); }
  else if (o.mouth === 'open') { // a small dark hole that never changes
    const a = o.mouthR?.[0] || 0.019, b = o.mouthR?.[1] || 0.014, z0 = S.on(0, y), lip = clay(o.lip || dark(c2, 0.86)), R = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * PI * 2, x = cos(t) * a, q = y + sin(t) * b; R.push([x, q, S.on(x, q, 0.0008), 0.0044 + (sin(t) < 0 ? 0.0014 : 0)]); } m.tube(lip, R, 5, { cap: false }); m.grid(m.n(14, 8), 2, clay(0x1a0c0c), (u, v, p) => { const t = u * PI * 2, r = 1 - v; p.x = cos(t) * a * r; p.y = y + sin(t) * b * r; p.z = max(S.on(p.x, p.y, 0.0014), z0) - 0; p.ao = 0.25 + 0.6 * r; }); }
  else if (o.mouth === 'lips') { const st = clay(o.lip || 0x94584c), up = [], lo = []; for (let i = 0; i <= 6; i++) { const f = i / 3 - 1, k = 1 - f * f; up.push([...P(f * 0.78, 0.0042 * k - (abs(f) < 0.1 ? 0.001 : 0), -0.0014), 0.0024 + 0.003 * k]); lo.push([...P(f * 0.72, -0.0052 * k, -0.0014), 0.0022 + 0.0036 * k]); } m.tube(st, up, 5).tube(st, lo, 5); const Q = []; for (let i = 0; i <= 6; i++) { const f = i / 3 - 1; Q.push([...P(f * 0.82, 0, 0.0014), 0.0013]); } if (m.fine) m.tube(clay(dark(o.lip || 0x94584c, 0.32)), Q, 3); }
}
/** a head nobody else has */
export function faceOf(o = {}) {
  const S = { wide: span(0.92, 1.08), long: span(0.95, 1.06), chin: span(0.1, 1), cheek: span(0.3, 1.3), nose: pick([0.75, 0.9, 1, 1.15, 1.45]), seed: span(0, 6), ...o.skull };
  return { mouth: pick(['thread', 'thread', 'line', 'open', 'lips']), mouthW: span(0.028, 0.042), mouthTilt: span(-0.003, 0.003), mouthR: pick([[0.017, 0.012], [0.02, 0.009], [0.013, 0.015]]), face: Math.floor(Math.random() * FACES), odd: span(-0.008, 0.008), browW: pick([0.7, 1, 1.35]), seam: Math.random() < 0.3 ? pick([[0.02, 0.17, 0.11, 0.12], [-0.13, -0.03, -0.07, -0.1], [0.075, -0.05, 0.12, -0.09]]) : null, ...o, skull: new Skull(S) };
}

// ------------------------------------------------------------------ buttons
const BODY = 0, RIM = 1, HOLE = 2, THREAD = 3, TINT = (part) => ({ c: 0, c2: 0xffffff, l: part, shine: 0, fuzz: 0, glow: 0 }); // on a button the sheet number says which part of it this is
const turned = (m, outline, part, seg = 28) => m.grid(m.n(seg, 10), outline.length - 1, TINT(part), (u, v, o) => { const [r, h, ao] = outline[Math.round(v * (outline.length - 1))], a = -u * PI * 2; o.x = cos(a) * r; o.y = sin(a) * r; o.z = h; o.ao = ao ?? 1; }, { flip: true });
const holes = (m, at, z, r = 0.085) => { for (const [x, y] of at) { m.grid(7, 1, TINT(RIM + 10), (u, v, o) => { const a = u * PI * 2, k = r * (v ? 1 : 1.35); o.x = x + cos(a) * k; o.y = y + sin(a) * k; o.z = z + (v ? 0.012 : 0.001); }, { flip: false }); m.grid(7, 1, TINT(HOLE), (u, v, o) => { const a = u * PI * 2, k = r * (1 - v); o.x = x + cos(a) * k; o.y = y + sin(a) * k; o.z = z + 0.012; }); } };
const sew = (m, a, b, z, r = 0.062, up = 0.09) => m.tube({ ...TINT(THREAD) }, [[a[0], a[1], z - 0.02, r], [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, z + up * 0.8, r], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + up, r], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, z + up * 0.8, r], [b[0], b[1], z - 0.02, r]], 5, { cap: false });
const four = (d) => [[-d, d], [d, d], [d, -d], [-d, -d]], two = (d) => [[-d, 0], [d, 0]];
/** the shapes. every one lies on its back, one across from middle to edge, facing +z */
const SHAPES = {
  wide: (m) => { turned(m, [[0.94, 0, 0.5], [1, 0.07], [1, 0.17], [0.95, 0.245], [0.86, 0.26], [0.77, 0.2, 0.8], [0.7, 0.125, 0.62], [0.45, 0.11], [0.001, 0.11]], BODY); const h = four(0.21); holes(m, h, 0.112); sew(m, h[0], h[2], 0.12); sew(m, h[1], h[3], 0.12, 0.062, 0.14); },
  dish: (m) => { turned(m, [[0.95, 0, 0.5], [1, 0.09], [0.97, 0.2], [0.88, 0.25], [0.74, 0.2], [0.5, 0.12, 0.85], [0.001, 0.085, 0.8]], BODY); const h = two(0.23); holes(m, h, 0.1, 0.1); sew(m, h[0], h[1], 0.11, 0.075); for (const s of [-1, 1]) sew(m, [-0.21, s * 0.055], [0.21, s * 0.055], 0.1, 0.045, 0.07); },
  step: (m) => { turned(m, [[0.95, 0, 0.5], [1, 0.06], [0.97, 0.14], [0.9, 0.16], [0.68, 0.13, 0.7], [0.64, 0.2], [0.57, 0.235], [0.47, 0.17, 0.75], [0.001, 0.16]], BODY); const h = four(0.18); holes(m, h, 0.165, 0.075); sew(m, h[0], h[1], 0.17, 0.055); sew(m, h[3], h[2], 0.17, 0.055); },
  frill: (m) => { m.grid(m.n(60, 12), 6, TINT(BODY), (u, v, o) => { const a = -u * PI * 2, i = Math.round(v * 6), [r, h] = [[0.93, 0], [1, 0.08], [0.95, 0.19], [0.8, 0.22], [0.7, 0.16], [0.4, 0.13], [0.001, 0.13]][i], w = i < 4 ? 1 + 0.028 * cos(a * 15) * (i / 3 + 0.4) : 1; o.x = cos(a) * r * w; o.y = sin(a) * r * w; o.z = h + (i === 3 ? 0.016 * cos(a * 15) : 0); o.ao = i === 0 ? 0.5 : i === 4 ? 0.7 : 1; }, { flip: true }); const h = two(0.2); holes(m, h, 0.132, 0.09); sew(m, h[0], h[1], 0.14, 0.07); },
  covered: (m) => { turned(m, [[0.8, 0.12, 0.6], [0.72, 0.19, 0.85], [0.45, 0.26], [0.001, 0.28]], BODY); turned(m, [[0.94, 0, 0.5], [1, 0.07], [0.99, 0.18], [0.92, 0.235], [0.84, 0.21], [0.79, 0.13, 0.6]], RIM); const h = two(0.15); sew(m, h[0], h[1], 0.27, 0.06, 0.05); sew(m, [0, -0.15], [0, 0.15], 0.27, 0.06, 0.09); },
  // an eye that came off: a dent, and what is left of the thread
  gone: (m) => { turned(m, [[0.44, 0.02], [0.3, 0.035, 0.6], [0.001, 0.03, 0.5]], RIM + 10, 14); for (const h of [0, 1]) for (const [a, b] of [[four(0.24)[0], four(0.24)[2]], [four(0.24)[1], four(0.24)[3]]]) sew(m, [a[0] + h * 0.09, a[1]], [b[0] + h * 0.09, b[1]], 0.06, 0.05, 0.08 + h * 0.03); m.tube(TINT(THREAD), [[0.2, -0.2, 0.06, 0.045], [0.3, -0.42, 0.13, 0.045], [0.24, -0.75, 0.12, 0.04], [0.33, -0.98, 0.1, 0.035]], 4); },
  string: (m) => { m.tube(TINT(THREAD), [[-0.05, 0, 0, 0.05], [0.03, -0.25, 0, 0.05], [-0.03, -0.5, 0, 0.05], [0.03, -0.75, 0, 0.05], [0, -1, 0, 0.05]], 4, { cap: false }); },
};
const KINDS = Object.keys(SHAPES);
/** what buttons are made of: [first colour, second colour, sheet, how shiny, colour of a rim] */
const STUFFS = {
  black: () => [0x17161a, 0x2e2c34, L.CLAY, 0.95], ink: () => [0x1d2a3c, 0x0e141f, L.TORT, 0.95], bone: () => [0xe2d5b4, 0xb89a68, L.WOOD, 0.55], pearl: () => [0xf0ece2, 0xb9c3c6, L.PEARL, 1], abalone: () => [0x7f9a8c, 0x8a6f94, L.PEARL, 1],
  wood: () => [0xa8743e, 0x5e3a1c, L.WOOD, 0.35], dark: () => [0x5a3a24, 0x2c1a10, L.WOOD, 0.45], tortoise: () => [0xc07a2c, 0x34180c, L.TORT, 1], red: () => [0xb02a26, 0x7e1716, L.TORT, 0.95], teal: () => [0x1f5f5c, 0x123c3e, L.TORT, 0.95], plum: () => [0x7c2648, 0x4c122c, L.TORT, 0.95], mustard: () => [0xd09a2a, 0xa8701a, L.PEARL, 0.8], green: () => [0x4d6e2e, 0x2a4218, L.TORT, 0.95], grey: () => [0x7c8184, 0x5a5f64, L.CLAY, 0.7], rose: () => [0xd69a98, 0xe8c4bc, L.PEARL, 0.95],
};
const CLOTHED = [[0x8a5a3c, 0x4a2c20, L.TWEED], [0x7a2a36, 0xd8c8a0, L.PLAID], [0x6a7a52, 0xe0d8b8, L.DOTS], [0x3e4c62, 0xb8b0a0, L.WEAVE], [0xb88a3a, 0x5a3418, L.CORD]], RIMS = [0xa88a4c, 0x8e8c86, 0x6a4a2c, 0xb87a50];
const COMMON = [...Array(13).fill('black'), 'ink', 'ink', 'dark', 'bone', 'pearl', 'wood', 'dark', 'tortoise', 'red', 'teal', 'plum', 'mustard', 'green', 'grey', 'abalone', 'rose'], THREADS = [0xeee4cc, 0xeee4cc, 0xeee4cc, 0xb8342c, 0x2a1c18, 0xd8b04a];
export function newButton(what, shape) {
  shape ||= pick(['wide', 'wide', 'wide', 'wide', 'dish', 'dish', 'step', 'step', 'step', 'frill', 'covered']); const M = shape === 'covered' && !what ? [...pick(CLOTHED), 0.12] : STUFFS[what || pick(COMMON)](), bright = ((M[0] >> 16 & 255) + (M[0] >> 8 & 255)) > 330;
  return { shape, a: new THREE.Color().setHex(M[0], THREE.LinearSRGBColorSpace), b: new THREE.Color().setHex(shape === 'covered' ? pick(RIMS) : M[1], THREE.LinearSRGBColorSpace), l: M[2], shine: M[3], t: new THREE.Color().setHex(bright ? pick([0x3a2018, 0x8a2a24, 0x2a3a4a]) : pick(THREADS), THREE.LinearSRGBColorSpace), turn: span(-0.6, 0.6), off: Math.random(), size: 1 };
}
/** the eyes of one of them: usually a pair, sometimes two that do not match, one that hangs, one that is gone */
export function newEyes(kind) {
  const same = (w, s, k = 1) => { const a = newButton(w, s), b = { ...a, turn: span(-0.6, 0.6) }; a.size = b.size = k; return [a, b]; };
  if (kind === 'chemist') return same('green', 'covered', 1.12).map((e) => Object.assign(e, { a: new THREE.Color(0.24, 0.4, 0.1), l: L.TORT, shine: 1, b: new THREE.Color(0.62, 0.55, 0.36) })); // the glasses of a gas mask
  if (kind === 'stoker') return same('black', 'step', 1.05).map((e) => Object.assign(e, { t: new THREE.Color(1, 0.5, 0.15) }));
  if (kind === 'bruiser') return same('grey', 'wide', 1.02).map((e) => Object.assign(e, { a: new THREE.Color(0.66, 0.5, 0.24), b: new THREE.Color(0.5, 0.36, 0.16), l: L.CLAY, shine: 1, t: new THREE.Color(0.16, 0.1, 0.08) }));
  if (kind === 'soprano') return same('pearl', 'frill', 1.12).map((e) => Object.assign(e, { t: new THREE.Color(0.55, 0.12, 0.18) }));
  const t = Math.random(), P = t < 0.62 ? same(undefined, undefined, span(0.94, 1.1)) : [newButton(), newButton()]; if (t >= 0.62) { P[0].size = span(1.02, 1.2); P[1].size = span(0.78, 0.96); if (Math.random() < 0.5) P.reverse(); }
  const u = Math.random(), k = Math.random() < 0.5 ? 0 : 1; if (u < 0.1) P[k].hang = 1; else if (u < 0.17) P[k].gone = 1; return P;
}

const _m = new THREE.Matrix4(), _o = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _s = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), DOWN = new THREE.Vector3(0, -1, 0), NONE = new THREE.Color(0, 0, 0);
export class Buttons {
  constructor(scene, n = 96) {
    this.n = n; this.sets = {}; const mat = this.mat = buttonMat();
    for (const k of KINDS) { const m = new Clay(1); SHAPES[k](m); const g = m.geo(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.deleteAttribute('aC'); { const A = g.attributes.aA.array, B = g.attributes.aB.array, C = m.C; for (let i = 0; i < A.length; i += 4) { if (A[i + 3] >= 10) { A[i + 3] = k === 'covered' ? RIM : k === 'gone' ? HOLE : BODY; } B[i] = C[i + 2]; } }
      const S = this.sets[k] = { iA: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), iB: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), iT: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), iG: new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3) }; for (const a in S) { S[a].setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, S[a]); } S.m = new THREE.InstancedMesh(g, mat, n); S.m.frustumCulled = false; S.m.count = 0; S.m.receiveShadow = true; scene.add(S.m); }
  }
  put(shape, M, e, glow, k = 1) { const S = this.sets[shape], i = S.m.count; if (i >= this.n) return; S.m.setMatrixAt(i, M); S.iA.setXYZW(i, e.a.r, e.a.g, e.a.b, e.l); S.iB.setXYZW(i, e.b.r, e.b.g, e.b.b, e.shine); S.iT.setXYZW(i, e.t.r, e.t.g, e.t.b, e.off); S.iG.setXYZ(i, glow.r * k, glow.g * k, glow.b * k); S.m.count = i + 1; }
  /** both eyes on one head. seats: where they were sewn. H: where the head is now */
  pair(eyes, seats, H, far, glow, k, t, id) {
    for (let i = 0; i < 2; i++) { const e = eyes[i], s = seats[i], r = s.r * e.size * (e.gone || e.hang ? 1 : far); _q.copy(s.q).multiply(_q2.setFromAxisAngle(Z, e.turn));
      if (!e.gone && !e.hang) { this.put(e.shape, _m.multiplyMatrices(H, _o.compose(s.p, _q, _s.setScalar(r))), e, glow, k); continue; }
      this.put('gone', _m.multiplyMatrices(H, _o.compose(_p.copy(s.p).addScaledVector(s.n, 0.002), s.q, _s.setScalar(s.r))), e, glow, k); if (e.gone) continue;
      // down it goes, on its own weight, swinging twelve times a second like the rest
      _a.copy(s.p).addScaledVector(s.n, 0.012).applyMatrix4(H); const size = H.getMaxScaleOnAxis(), b = Math.floor(t * 12) / 12, sw = sin(b * 5 + id) * 0.16, out = _b.copy(s.n).transformDirection(H), len = 0.105 * size; _p.set(DOWN.x, DOWN.y, DOWN.z).addScaledVector(out, 0.42).add(_s.set(out.z * sw, 0, -out.x * sw)).normalize();
      _q.setFromUnitVectors(DOWN, _p); this.put('string', _m.compose(_a, _q, _s.set(0.05 * size, len, 0.05 * size)), e, glow, k); _a.addScaledVector(_p, len + s.r * size * 0.62); _q.setFromUnitVectors(Z, _b.set(out.x, out.y * 0.3 - 0.12, out.z).normalize()).multiply(_q2.setFromAxisAngle(Z, e.turn + sw * 2)); this.put(e.shape, _m.compose(_a, _q, _s.setScalar(s.r * e.size * size * 0.95)), e, glow, k); }
  }
  update(list, t, cam, gibs = null) {
    for (const k of KINDS) this.sets[k].m.count = 0;
    for (const z of list) { const p = z.parts; if (z.kind === 'boss' || z.headless || !z.eyes || !p.root.visible || !p.head.visible) continue; const d = Math.hypot(z.x - cam.x, z.z - cam.z), far = 1 + min(0.22, max(0, d - 7) * 0.018); // a little bigger from across the room, so they still read as buttons
      p.head.updateWorldMatrix(true, false); const m = p.eyes[0].material, hot = m.hot || 0; this.pair(z.eyes, p.set.seats, p.head.matrixWorld, far, m.color, hot, t, z.id); }
    if (gibs) for (const g of gibs) if (g.m.userData.eyes) { g.m.updateWorldMatrix(true, false); this.pair(g.m.userData.eyes, g.m.userData.seats, g.m.matrixWorld, 1, NONE, 0, t, 1); }
    for (const k of KINDS) { const S = this.sets[k]; if (!S.m.count) continue; S.m.instanceMatrix.needsUpdate = S.iA.needsUpdate = S.iB.needsUpdate = S.iT.needsUpdate = S.iG.needsUpdate = true; }
  }
}
