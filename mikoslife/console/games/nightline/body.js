// NIGHTLINE: car bodies. A continuous side band that wraps round nose and tail, a bonnet and deck, a glasshouse with real openings.
// Lamps, grilles, shut lines and vents are cut from the same surface, so they follow the curve they sit on.
import * as THREE from 'three';
import { mergeGeometries as _merge } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePaint, applyPaint } from './paint.js';
import { LOOK0 } from './look.js';
export { LOOK0 };

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const pw = (v, p) => Math.pow(Math.max(0, v), p);

/** merge anything into one non-indexed geometry with position, normal, uv */
export function merge(list) {
  return _merge(list.filter(Boolean).map((g) => {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.clearGroups(); return g;
  }));
}
/** smooth grid from rows of points; skip(r, c) leaves a hole */
function grid(rows, skip, flip) {
  const pos = [], idx = [], n = rows[0].length;
  for (const r of rows) for (const p of r) pos.push(p[0], p[1], p[2]);
  for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < n - 1; c++) { if (skip && skip(r, c)) continue; const a = r * n + c, b = a + 1, d = a + n, e = d + 1; if (flip) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
const cyl = (r0, r1, h, x, y, z, ax = 'z', n = 18, open = false) => { const g = new THREE.CylinderGeometry(r0, r1, h, n, 1, open); if (ax === 'z') g.rotateX(Math.PI / 2); if (ax === 'x') g.rotateZ(Math.PI / 2); return g.translate(x, y, z); };

/** the mathematics of one body: band(s, y) runs from the middle of the nose (0) round the corner (1) down the side to the tail corner (3) and the middle of the tail (4) */
export class Surface {
  constructor(S) {
    this.S = S; const H = S.L / 2; this.H = H; this.ar = S.wheelR + 0.07; this.kF = Math.pow(2, -1 / S.nF); this.kR = Math.pow(2, -1 / S.nR);
    this.hp = S.hump.slice(); for (const k of [0, 1, 0, 1]) { const zw = k ? S.zr : S.zf, need = S.wheelR + this.ar + 0.055 - this.edgeY(zw); if (need > 0) this.hp[k] += need; } this.bRef = this.b(0.5, true); this.rRef = this.b(0.5, false);
  }
  b(y, front) { const S = this.S, n = front ? S.nose : S.tail; const up = y - n.bump; return this.H - (up > 0 ? n.rake * pw(up, n.pow || 1.25) : n.lip * -up); }
  // height of the shoulder line along the car
  shoulder(z) {
    const S = this.S, [c0, , , c3] = S.cab, H = this.H; let h;
    if (z > c0) { const t = clamp((z - c0) / (H - c0)); h = mix(S.cowl, S.nose.top, S.wedge ? t * 0.62 + t * t * 0.38 : Math.pow(t, 2.1) * 0.9 + t * 0.1); }
    else if (z < c3) { const t = clamp((c3 - z) / (H + c3)); h = mix(S.belt, S.tail.top, t * t * (S.kick ? 1 : 0.8) + t * 0.2 * (S.kick ? 0 : 1)); }
    else h = mix(S.belt, S.cowl, ss(c3, c0, z));
    return h;
  }
  hump(z) { const S = this.S; return this.hp[0] * Math.exp(-(((z - S.zf) / 0.62) ** 2)) + this.hp[1] * Math.exp(-(((z - S.zr) / 0.68) ** 2)); }
  edgeY(z) { return this.shoulder(z) + this.hump(z); }
  half(y, z) {
    const S = this.S, bt = this.edgeY(z), yc = S.crease, u = z / this.H; let k;
    if (y < yc) k = 0.93 + 0.07 * Math.sin(clamp((y - 0.18) / (yc - 0.18)) * Math.PI / 2); else k = 1 - S.tuck * pw((y - yc) / Math.max(0.1, bt - yc), 1.5);
    k += 0.007 * Math.exp(-(((y - yc) / 0.022) ** 2)); // the character line catches the light
    const plan = 1 - (u > 0 ? S.taper[0] : S.taper[1]) * pw(Math.abs(u), 2.6), waist = 1 - 0.022 * Math.exp(-(((z - (S.zf + S.zr) / 2) / 0.75) ** 2)) * ss(0.2, 0.5, y) * (1 - ss(yc, bt, y));
    const f = (zw, a) => a * Math.exp(-(((z - zw) / 0.56) ** 2)) * ss(0.15, 0.6, y) * (1 - 0.55 * ss(S.wheelR * 2, bt + 0.05, y));
    return (S.W / 2) * k * plan * waist + f(S.zf, S.flare[0]) + f(S.zr, S.flare[1]);
  }
  band(s, y, out = 0) {
    const sg = s < 0 ? -1 : 1, t = Math.abs(s), S = this.S; let x, z;
    if (t <= 1) { const q = this.kF * t, b = this.b(y, true); z = b * pw(1 - pw(q, S.nF), 1 / S.nF); x = q * this.half(y, z); }
    else if (t < 3) {
      const b = this.b(y, true), r = this.b(y, false), k = (t - 1) / 2; z = mix(this.kF * this.bRef, -this.kR * this.rRef, k);
      z += this.kF * (b - this.bRef) * pw(clamp(1 - k / 0.16), 1.6) - this.kR * (r - this.rRef) * pw(clamp(1 - (1 - k) / 0.16), 1.6);
      const w = this.half(y, z); x = z > 0 ? w * pw(1 - pw(z / b, S.nF), 1 / S.nF) : w * pw(1 - pw(-z / r, S.nR), 1 / S.nR);
    } else { const q = this.kR * (4 - t), r = this.b(y, false); z = -r * pw(1 - pw(q, S.nR), 1 / S.nR); x = q * this.half(y, z); }
    const p = [x * sg, y, z]; if (!out) return p;
    const n = this.bandN(s, y); return [p[0] + n[0] * out, p[1] + n[1] * out, p[2] + n[2] * out];
  }
  bandN(s, y) {
    const e = 0.012, a = this.band(s - e, y), b = this.band(s + e, y), c = this.band(s, y - e), d = this.band(s, y + e), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l);
    const p = this.band(s, y); if (n[0] * p[0] + n[2] * p[2] * 0.4 < 0) n = n.map((q) => -q); return n;
  }
  /** s for a place along the side */
  sOf(z) { return 1 + 2 * clamp((this.kF * this.bRef - z) / (this.kF * this.bRef + this.kR * this.rRef)); }
  top(x, z) { const S = this.S, e = Math.max(0.05, Math.abs(this.band(z > 0 ? Math.min(this.sOf(z), 3) : this.sOf(z), this.edgeY(z))[0])), q = clamp(Math.abs(x) / e), base = this.shoulder(z), front = z > S.cab[0];
    const spine = front && S.spine ? S.spine * Math.exp(-(((q - 0.46) / 0.12) ** 2)) * ss(this.H, S.cab[0] + 0.3, z) : 0;
    return base + (front ? S.crown[0] : S.crown[1]) * (1 - q * q) + this.hump(z) * ss(0.45, 1, q) + spine; }
  /** glasshouse: outline round the car at height r (0 at the shoulder, 1 at the roof edge) */
  glass(s, r, out = 0) {
    const S = this.S, [z0, z1, z2, z3] = S.cab, f = Math.pow(r, 1.12), sg = s < 0 ? -1 : 1, t = Math.abs(s), n = 5, k = Math.pow(2, -1 / n);
    const cz = mix((z0 + z3) / 2, (z1 + z2) / 2, f), hl = mix((z0 - z3) / 2, (z1 - z2) / 2, f) + out, hw = mix(S.W / 2 * S.waistK, S.W / 2 * S.tumble, Math.pow(r, 1.25)) + out;
    let x, z; if (t <= 1) { const q = k * t; x = q * hw; z = hl * pw(1 - pw(q, n), 1 / n); } else if (t < 3) { const q = mix(k, -k, (t - 1) / 2); z = q * hl; x = hw * pw(1 - pw(Math.abs(q), n), 1 / n); } else { const q = k * (4 - t); x = q * hw; z = -hl * pw(1 - pw(q, n), 1 / n); }
    z += cz; const y0 = this.shoulder(clamp(z, z3, z0)) - 0.02, y1 = S.roof - 0.045 * pw(Math.abs(x) / (S.W / 2 * S.tumble), 3); return [x * sg, mix(y0, y1, r), z];
  }
}

/** a quad laid on the surface: four corners in (s, y), bent to follow it */
function patch(f, c, off = 0.006, nu = 10, nv = 3) {
  const rows = []; for (let j = 0; j <= nv; j++) { const v = j / nv, row = []; for (let i = 0; i <= nu; i++) { const u = i / nu, s = mix(mix(c[0][0], c[1][0], u), mix(c[3][0], c[2][0], u), v), y = mix(mix(c[0][1], c[1][1], u), mix(c[3][1], c[2][1], u), v); row.push(f(s, y, off)); } rows.push(row); }
  return grid(rows);
}
const both = (fn) => [fn(1), fn(-1)];

/** sweep a small profile [[out, y]...] along the band between two s values */
function sweep(F, s0, s1, prof, n = 26, yRef = 0.3) {
  const rows = prof.map(([o, y]) => { const row = []; for (let i = 0; i <= n; i++) { const s = mix(s0, s1, i / n); row.push(typeof y === 'function' ? F.band(s, y(s), o) : (() => { const p = F.band(s, yRef, o); return [p[0], y, p[2]]; })()); } return row; });
  return grid(rows);
}

export function buildShell(S, lo) { // lo: traffic, a quarter of the triangles
  const F = new Surface(S), { zf, zr, wheelR: wr } = S, ar = F.ar;
  // ---- columns: the whole way round, close together at corners and wheels ----
  const cs = new Set([0]); const nE = lo ? 4 : 9, nS = lo ? 10 : 30, nA = lo ? 8 : 14; for (let k = 1; k <= nE; k++) cs.add(k / nE); for (let k = 0; k <= nE; k++) cs.add(4 - k / nE);
  for (let k = 0; k <= nS; k++) cs.add(1 + k * 2 / nS);
  for (const zw of [zf, zr]) for (let k = 0; k <= nA; k++) cs.add(F.sOf(zw + Math.cos(k / nA * Math.PI) * ar * 0.9995)); for (const zw of [zf, zr]) for (const q of [-1, 1]) cs.add(F.sOf(zw + q * (ar + 0.003)));
  let C = [...cs].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 0.0009); C = [...C.slice(1).reverse().map((v) => -v), ...C];
  const sill = (s) => { const t = Math.abs(s); return 0.2 + 0.05 * (1 - ss(0.6, 1.4, t)) + 0.1 * ss(2.75, 3.5, t) * (S.dive ?? 1); };
  const arch = (z) => { for (const zw of [zf, zr]) { const d = Math.abs(z - zw); if (d < ar) return wr + Math.sqrt(ar * ar - d * d); } return 0; };
  const R = lo ? 5 : 11, cols = C.map((s) => { const z = F.band(s, 0.5)[2], a = Math.abs(s) > 1 && Math.abs(s) < 3 ? arch(z) : 0, y0 = Math.max(sill(s), a), y1 = F.edgeY(z), zt = F.band(s, y1)[2]; const y2 = F.edgeY(zt); const col = []; for (let r = 0; r <= R; r++) { const t = r / R; col.push(F.band(s, mix(y0, y2, t < 0.5 ? t * 1.0 : t))); } return col; });
  const rows = []; for (let r = 0; r <= R; r++) rows.push(cols.map((c) => c[r]));
  const paint = [grid(rows)];
  // ---- bonnet, deck: strips across the car from edge to edge ----
  const half = C.filter((s) => s >= 0), ix0 = C.indexOf(0), J = lo ? 6 : 14, topRows = half.map((s, i) => { const e = cols[ix0 + i][R], row = []; for (let j = 0; j <= J; j++) { const q = -1 + 2 * j / J, x = q * e[0]; row.push([x, Math.abs(q) === 1 ? e[1] : mix(F.top(x, e[2]), e[1], pw(Math.abs(q), 6)), e[2]]); } return row; });
  paint.push(grid(topRows));
  // ---- glasshouse ----
  const gs = [0, 0.3, 0.6, 0.8, 0.9, 1.02, 1.14, 1.24], [b0, b1] = S.pillar; const sideS = [1.24, 1.5, b0, b1, mix(b1, S.cEnd, 0.5), S.cEnd, mix(S.cEnd, 3, 0.5), 3, 3.1, 3.4, 3.7, 4]; let GS = [...new Set([...gs, ...sideS])].sort((a, b) => a - b); GS = [...GS.slice(1).reverse().map((v) => -v), ...GS];
  const GR = [0, 0.09, 0.3, 0.55, 0.78, 0.9, 1]; const gRows = GR.map((r) => GS.map((s) => F.glass(s, r)));
  const isGlass = (s, r) => { const t = Math.abs(s); if (r < 0.09 || r > 0.9) return false; return t < 0.9 || (t > 1.14 && t < b0) || (t > b1 && t < S.cEnd) || (t > 3.1 && !S.noRear); };
  const mid = (a, i) => (a[i] + a[i + 1]) / 2;
  paint.push(grid(gRows, (r, c) => isGlass(mid(GS, c), mid(GR, r))));
  const gh = GS.filter((s) => s >= 0), roofRows = gh.map((s) => { const e = F.glass(s, 1), row = []; for (let j = 0; j <= 8; j++) { const q = -1 + j / 4, x = q * e[0]; row.push([x, e[1] + 0.042 * (1 - q * q) * ss(0, 0.5, Math.min(Math.abs(e[2] - S.cab[1]) + 0.12, Math.abs(e[2] - S.cab[2]) + 0.12) * 2), e[2]]); } return row; });
  paint.push(grid(roofRows));
  const gf = (s, r, o) => F.glass(s, r, o), pane = (s0, s1, r0 = 0.085, r1 = 0.905) => patch(gf, [[s0, r0], [s1, r0], [s1, r1], [s0, r1]], -0.006, 8, 4);
  const glass = [pane(-0.9, 0.9), ...both((q) => pane(1.14 * q, b0 * q)), ...both((q) => pane(b1 * q, S.cEnd * q))]; if (!S.noRear) { glass.push(pane(3.1, 4), pane(-3.1, -4)); }
  // black seal round every opening
  const seal = []; const fr = (s0, s1, r0, r1, w = 0.03, h = 0.028) => { for (const c of [[[s0, r0 - h], [s1, r0 - h], [s1, r0 + h * 0.6], [s0, r0 + h * 0.6]], [[s0, r1 - h * 0.6], [s1, r1 - h * 0.6], [s1, r1 + h * 0.5], [s0, r1 + h * 0.5]], [[s0 - w * Math.sign(s1 - s0), r0], [s0 + w * 0.4 * Math.sign(s1 - s0), r0], [s0 + w * 0.4 * Math.sign(s1 - s0), r1], [s0 - w * Math.sign(s1 - s0), r1]], [[s1 - w * 0.4 * Math.sign(s1 - s0), r0], [s1 + w * Math.sign(s1 - s0), r0], [s1 + w * Math.sign(s1 - s0), r1], [s1 - w * 0.4 * Math.sign(s1 - s0), r1]]]) seal.push(patch(gf, c, 0.004, 6, 2)); };
  fr(-0.9, 0.9, 0.09, 0.9); for (const q of [1, -1]) { fr(1.14 * q, b0 * q, 0.09, 0.9, 0.012); fr(b1 * q, S.cEnd * q, 0.09, 0.9, 0.012); } if (!S.noRear) { seal.push(patch(gf, [[-3.1, 0.06], [-4, 0.06], [-4, 0.11], [-3.1, 0.11]], 0.004, 6, 1), patch(gf, [[3.1, 0.06], [4, 0.06], [4, 0.11], [3.1, 0.11]], 0.004, 6, 1)); }
  // ---- underneath ----
  const dark = [...seal, box(S.W * 0.84, 0.03, zf - zr - ar * 2, 0, 0.21, (zf + zr) / 2), box(S.W * 0.5, 0.03, S.L * 0.86, 0, 0.21, 0)];
  const hw = (z) => Math.min(F.half(wr + ar * 0.7, z), F.half(0.3, z));
  for (const z of [zf, zr]) for (const q of [-1, 1]) { const g = new THREE.CylinderGeometry(ar + 0.004, ar + 0.004, 0.42, 26, 1, true).rotateZ(Math.PI / 2).translate(q * (hw(z) - 0.25), wr, z); dark.push(g); dark.push(new THREE.CircleGeometry(ar, 22).rotateY(Math.PI / 2).translate(q * (hw(z) - 0.45), wr, z)); }
  // rolled lip of each arch
  const lip = []; for (const zw of [zf, zr]) for (const q of [-1, 1]) { const a = [], b = [], c = []; for (let k = 0; k <= 22; k++) { const th = mix(-0.12, Math.PI + 0.12, k / 22), z = zw + Math.cos(th) * ar, y = wr + Math.sin(th) * ar, s = F.sOf(z), p = F.band(s * q, Math.max(0.2, y)); a.push([p[0] + q * 0.004, y + Math.sin(th) * 0.028, z + Math.cos(th) * 0.028]); b.push([p[0] + q * 0.014, y, z]); c.push([p[0] - q * 0.07, y - Math.sin(th) * 0.012, z - Math.cos(th) * 0.012]); } lip.push(grid([a, b, c])); }
  paint.push(...lip);
  const doorZ = (F.glass(b0, 0)[2] + F.glass(1.14, 0)[2]) / 2;
  return { F, paint: merge(paint), glass: merge(glass), dark: merge(dark), ar, dims: { L: S.L, W: S.W, belt: S.belt, roof: S.roof, crease: S.crease, cowl: S.cab[0], doorZ, doorY: (S.crease + S.belt) / 2 - 0.13, roofZ: (S.cab[1] + S.cab[2]) / 2 } };
}

// ---------- faces: lamps and grilles ----------
export function buildFace(S, F) {
  const f = (s, y, o) => F.band(s, y, o), dark = [], head = [], drl = [], tail = [], lens = [], chrome = [];
  const top = S.nose.top, H = (a, b, c, d, o = 0.006, nu = 10, nv = 3) => patch(f, [a, b, c, d], o, nu, nv);
  const spot = (s, y, r = 0.045, list = head) => { const p = f(s, y, 0.014), n = F.bandN(s, y); const g = new THREE.CircleGeometry(r, 18); g.lookAt(new THREE.Vector3(...n)); list.push(g.translate(...p)); const ring = new THREE.TorusGeometry(r * 1.18, r * 0.13, 6, 20); ring.lookAt(new THREE.Vector3(...n)); chrome.push(ring.translate(...p)); };
  const slats = (s0, s1, y0, y1, n) => { for (let k = 0; k < n; k++) { const y = mix(y0, y1, (k + 0.5) / n); chrome.push(H([s0, y - 0.004], [s1, y - 0.004], [s1, y + 0.004], [s0, y + 0.004], 0.012, 14, 1)); } };
  const hy = top - S.nose.lampDrop;
  // -- nose --
  switch (S.front) {
    case 'quad': for (const q of [1, -1]) { dark.push(H([0.6 * q, hy - 0.075], [1.16 * q, hy - 0.05], [1.2 * q, hy + 0.055], [0.6 * q, hy + 0.05])); spot(0.71 * q, hy - 0.012, 0.046); spot(0.92 * q, hy - 0.006, 0.046); drl.push(H([0.62 * q, hy + 0.036], [1.17 * q, hy + 0.044], [1.18 * q, hy + 0.053], [0.62 * q, hy + 0.046], 0.012)); }
      dark.push(H([-0.56, hy - 0.05], [0.56, hy - 0.05], [0.56, hy + 0.035], [-0.56, hy + 0.035])); slats(-0.54, 0.54, hy - 0.045, hy + 0.03, 3); break;
    case 'round': dark.push(H([-1.02, hy - 0.115], [1.02, hy - 0.115], [1.02, hy + 0.07], [-1.02, hy + 0.07], 0.004, 24)); for (const q of [1, -1]) { spot(0.63 * q, hy - 0.022, 0.07); spot(0.86 * q, hy - 0.022, 0.07); } slats(-0.5, 0.5, hy - 0.1, hy + 0.055, 5); break;
    case 'slash': for (const q of [1, -1]) { dark.push(H([0.6 * q, hy - 0.075], [1.3 * q, hy + 0.01], [1.36 * q, hy + 0.06], [0.62 * q, hy - 0.012])); spot(0.8 * q, hy - 0.024, 0.026); spot(0.93 * q, hy - 0.008, 0.026); drl.push(H([0.58 * q, hy - 0.084], [1.3 * q, hy - 0.002], [1.31 * q, hy + 0.009], [0.58 * q, hy - 0.072], 0.012)); } break;
    case 'line': drl.push(H([-1.24, hy], [1.24, hy], [1.24, hy + 0.015], [-1.24, hy + 0.015], 0.012, 34, 1)); dark.push(H([-1.26, hy - 0.03], [1.26, hy - 0.03], [1.26, hy + 0.028], [-1.26, hy + 0.028], 0.006, 34, 1)); for (const q of [1, -1]) { dark.push(H([0.72 * q, hy - 0.13], [1.08 * q, hy - 0.12], [1.12 * q, hy - 0.06], [0.72 * q, hy - 0.07])); for (const k of [0.8, 0.9, 1.0]) spot(k * q, hy - 0.098, 0.021); } break;
    case 'pixel': dark.push(H([-1.12, hy - 0.06], [1.12, hy - 0.06], [1.12, hy + 0.05], [-1.12, hy + 0.05], 0.005, 30)); for (const q of [1, -1]) for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) head.push(H([(0.7 + a * 0.135) * q, hy - 0.05 + b * 0.05], [(0.8 + a * 0.135) * q, hy - 0.05 + b * 0.05], [(0.8 + a * 0.135) * q, hy - 0.012 + b * 0.05], [(0.7 + a * 0.135) * q, hy - 0.012 + b * 0.05], 0.012, 3, 1)); break;
    case 'eye': for (const q of [1, -1]) { dark.push(H([0.72 * q, hy - 0.11], [1.08 * q, hy - 0.1], [1.12 * q, hy + 0.05], [0.72 * q, hy + 0.055])); spot(0.9 * q, hy - 0.025, 0.074); drl.push(H([0.74 * q, hy + 0.044], [1.1 * q, hy + 0.04], [1.1 * q, hy + 0.05], [0.74 * q, hy + 0.054], 0.012)); } chrome.push(H([-0.6, hy - 0.02], [0.6, hy - 0.02], [0.6, hy - 0.008], [-0.6, hy - 0.008], 0.008, 16, 1)); break;
  }
  // -- tail --
  const ty = S.tail.top - S.tail.lampDrop, T = (q, a) => (4 - a) * q; // a: distance from the middle, 1 = corner
  switch (S.back) {
    case 'pair': for (const q of [1, -1]) { dark.push(H([T(q, 0.42), ty - 0.075], [T(q, 1.14), ty - 0.06], [T(q, 1.18), ty + 0.065], [T(q, 0.42), ty + 0.065])); tail.push(H([T(q, 0.8), ty - 0.045], [T(q, 1.12), ty - 0.035], [T(q, 1.14), ty + 0.045], [T(q, 0.8), ty + 0.045], 0.014)); tail.push(H([T(q, 0.48), ty - 0.045], [T(q, 0.74), ty - 0.045], [T(q, 0.74), ty + 0.045], [T(q, 0.48), ty + 0.045], 0.014)); } break;
    case 'triple': dark.push(H([T(1, 0.3), ty - 0.095], [T(1, 1.08), ty - 0.095], [T(1, 1.08), ty + 0.08], [T(1, 0.3), ty + 0.08]), H([T(-1, 0.3), ty - 0.095], [T(-1, 1.08), ty - 0.095], [T(-1, 1.08), ty + 0.08], [T(-1, 0.3), ty + 0.08])); for (const q of [1, -1]) for (let k = 0; k < 3; k++) tail.push(H([T(q, 0.42 + k * 0.215), ty - 0.075], [T(q, 0.55 + k * 0.215), ty - 0.075], [T(q, 0.58 + k * 0.215), ty + 0.06], [T(q, 0.45 + k * 0.215), ty + 0.06], 0.014, 4)); break;
    case 'round': for (const q of [1, -1]) for (const a of [0.52, 0.83]) { const p = f(T(q, a), ty, 0.014), n = F.bandN(T(q, a), ty); const g = new THREE.RingGeometry(0.04, 0.072, 24); g.lookAt(new THREE.Vector3(...n)); tail.push(g.translate(...p)); const d = new THREE.CircleGeometry(0.086, 22); d.lookAt(new THREE.Vector3(...n)); dark.push(d.translate(p[0] - n[0] * 0.006, p[1] - n[1] * 0.006, p[2] - n[2] * 0.006)); } break;
    case 'bar': for (const q of [1, -1]) { dark.push(H([T(q, 0), ty - 0.035], [T(q, 1.2), ty - 0.05], [T(q, 1.22), ty + 0.045], [T(q, 0), ty + 0.03], 0.005, 20)); tail.push(H([T(q, 0), ty + 0.002], [T(q, 1.2), ty + 0.006], [T(q, 1.2), ty + 0.026], [T(q, 0), ty + 0.018], 0.014, 20, 1)); tail.push(H([T(q, 0.82), ty - 0.04], [T(q, 1.18), ty - 0.036], [T(q, 1.19), ty - 0.008], [T(q, 0.82), ty - 0.012], 0.014, 8, 1)); } break;
    case 'line': for (const q of [1, -1]) { dark.push(H([T(q, 0), ty - 0.05], [T(q, 1.26), ty - 0.03], [T(q, 1.28), ty + 0.03], [T(q, 0), ty + 0.03], 0.005, 20)); tail.push(H([T(q, 0), ty - 0.008], [T(q, 1.25), ty - 0.002], [T(q, 1.25), ty + 0.012], [T(q, 0), ty + 0.008], 0.014, 20, 1)); } break;
    case 'block': for (const q of [1, -1]) { dark.push(H([T(q, 0.62), ty - 0.09], [T(q, 1.12), ty - 0.08], [T(q, 1.14), ty + 0.08], [T(q, 0.62), ty + 0.08])); for (let k = 0; k < 2; k++) tail.push(H([T(q, 0.67), ty - 0.07 + k * 0.072], [T(q, 1.09), ty - 0.062 + k * 0.07], [T(q, 1.09), ty - 0.012 + k * 0.07], [T(q, 0.67), ty - 0.015 + k * 0.072], 0.014, 8, 1)); } break;
  }
  // shut lines, handles, filler cap
  const sA = F.sOf(F.glass(1.14, 0)[2] - 0.12), sB = F.sOf(F.glass(S.pillar[1], 0)[2] - 0.03), w = 0.0035;
  for (const q of [1, -1]) {
    for (const s of [sA, sB]) { const e = F.edgeY(F.band(s, 0.6)[2]) - 0.01; dark.push(H([(s - w) * q, 0.27], [(s + w) * q, 0.27], [(s + w) * q, e], [(s - w) * q, e], 0.003, 1, 10)); }
    dark.push(H([sA * q, 0.266], [sB * q, 0.266], [sB * q, 0.273], [sA * q, 0.273], 0.003, 14, 1)); const hs = sB - 0.09, he = S.crease + 0.06; chrome.push(H([(hs - 0.055) * q, he], [(hs + 0.035) * q, he], [(hs + 0.035) * q, he + 0.02], [(hs - 0.055) * q, he + 0.02], 0.014, 4, 1));
    const t0 = [0.3, 0.9]; dark.push(H([(sA - 0.24) * q, S.crease + 0.02], [(sA - 0.17) * q, S.crease + 0.02], [(sA - 0.15) * q, S.crease + 0.05], [(sA - 0.22) * q, S.crease + 0.05], 0.004, 3, 1)); // side repeater
  }
  // bonnet shut line, across at the nose
  { const z = Math.min(F.H - 0.1, F.b(top, true) - 0.07), row = (dz) => { const r = [], e = F.band(F.sOf(z), F.edgeY(z))[0] * 0.86; for (let i = 0; i <= 16; i++) { const x = mix(-e, e, i / 16); r.push([x, F.top(x, z + dz) + 0.003, z + dz]); } return r; }; if (!S.mid) dark.push(grid([row(0), row(0.006)], null, true)); }
  { const z = S.cab[3] - 0.07; if (z - 0.2 > -F.H) { const row = (dz) => { const r = [], e = F.band(F.sOf(z), F.edgeY(z))[0] * 0.8; for (let i = 0; i <= 14; i++) { const x = mix(-e, e, i / 14); r.push([x, F.top(x, z + dz) + 0.003, z + dz]); } return r; }; dark.push(grid([row(0), row(0.006)], null, true)); } }
  return { dark: merge(dark), head: head.length ? merge([...head, ...drl]) : merge(drl), tail: merge(tail), chrome: chrome.length ? merge(chrome) : null, ty, hy };
}

// ---------- things you can bolt on. each returns { paint, dark, chrome } lists ----------
export const KITS = {
  bumper: ['Standard', 'Street lip', 'Track splitter', 'Wide mouth'],
  skirt: ['Standard', 'Side skirts', 'Blades'],
  fender: ['Standard', 'Bolt on arches'],
  hood: ['Standard', 'Vents', 'Scoop', 'Carbon'],
  spoiler: ['None', 'Lip', 'Ducktail', 'Low wing', 'GT wing', 'Twin deck'],
  exhaust: ['Twin', 'Quad', 'Centre', 'Side exit', 'Big bore'],
};
function buildKit(S, F, look) {
  const paint = [], dark = [], chrome = [], pipes = [], H = F.H, W = S.W, f = (s, y, o) => F.band(s, y, o), P = (a, b, c, d, o = 0.006, nu = 14, nv = 3) => patch(f, [a, b, c, d], o, nu, nv);
  const sf = F.sOf(S.zf + F.ar + 0.03); const intake = (s0, s1, y0, y1, n = 2) => { dark.push(P([s0, y0], [s1, y0], [s1 * 0.97, y1], [s0 * 0.97, y1], 0.004, 18)); for (let k = 1; k <= n; k++) { const y = mix(y0, y1, k / (n + 1)); dark.push(P([s0 * 0.98, y - 0.005], [s1 * 0.98, y - 0.005], [s1 * 0.98, y + 0.005], [s0 * 0.98, y + 0.005], 0.02, 16, 1)); } };
  // front
  if (look.bumper === 0) { intake(-0.66, 0.66, 0.28, 0.4); for (const q of [1, -1]) dark.push(P([0.8 * q, 0.29], [1.06 * q, 0.3], [1.04 * q, 0.38], [0.8 * q, 0.38], 0.004, 6)); dark.push(sweep(F, -sf, sf, [[0.0, 0.25], [0.028, 0.225], [-0.02, 0.2], [-0.2, 0.2]], 40)); }
  if (look.bumper === 1) { intake(-0.74, 0.74, 0.28, 0.42, 3); for (const q of [1, -1]) dark.push(P([0.84 * q, 0.28], [1.12 * q, 0.3], [1.08 * q, 0.42], [0.86 * q, 0.41], 0.004, 6)); paint.push(sweep(F, -sf, sf, [[0.004, 0.275], [0.05, 0.235], [0.052, 0.215], [-0.05, 0.2]], 44)); dark.push(sweep(F, -sf, sf, [[0.052, 0.215], [0.07, 0.2], [-0.2, 0.19]], 44)); }
  if (look.bumper === 2) { intake(-0.86, 0.86, 0.27, 0.43, 3); dark.push(sweep(F, -sf, sf, [[-0.1, 0.212], [0.13, 0.198], [0.13, 0.18], [-0.2, 0.18]], 44)); for (const x of [-0.5, 0.5]) { const p = f(Math.abs(x) / W * 2.2, 0.36, 0.03); chrome.push(box(0.012, 0.17, 0.012, x, 0.275, p[2] + 0.02, 0.5)); } for (const q of [1, -1]) { dark.push(box(0.17, 0.012, 0.2, q * (W / 2 - 0.02), 0.42, S.zf + F.ar + 0.12, 0.22, 0, -q * 0.12)); dark.push(box(0.14, 0.012, 0.16, q * (W / 2 - 0.02), 0.33, S.zf + F.ar + 0.12, 0.22, 0, -q * 0.12)); } }
  if (look.bumper === 3) { intake(-0.62, 0.62, 0.27, 0.47, 4); for (const q of [1, -1]) { dark.push(P([0.7 * q, 0.27], [1.14 * q, 0.28], [1.12 * q, 0.46], [0.72 * q, 0.48], 0.004, 8)); chrome.push(P([0.72 * q, 0.37], [1.12 * q, 0.37], [1.12 * q, 0.376], [0.72 * q, 0.376], 0.022, 8, 1)); } paint.push(sweep(F, -sf, sf, [[0.006, 0.27], [0.06, 0.24], [0.06, 0.212], [-0.02, 0.2]], 44)); }
  // tail: diffuser follows the front
  const dn = look.bumper === 2 ? 6 : 4; dark.push(patch(f, [[3.1, 0.3], [4, 0.3], [4, 0.43], [3.1, 0.4]], 0.006, 12, 3), patch(f, [[-3.1, 0.3], [-4, 0.3], [-4, 0.43], [-3.1, 0.4]], 0.006, 12, 3));
  for (let k = 0; k < dn; k++) { const x = (k / (dn - 1) - 0.5) * W * (look.bumper === 2 ? 0.66 : 0.5); dark.push(box(0.016, look.bumper === 2 ? 0.16 : 0.11, look.bumper === 2 ? 0.42 : 0.26, x, 0.245, -H + (look.bumper === 2 ? 0.12 : 0.13), 0.25)); }
  // sides
  const s0 = F.sOf(S.zf - F.ar - 0.02), s1 = F.sOf(S.zr + F.ar + 0.02);
  for (const q of [1, -1]) {
    if (look.skirt === 0) dark.push(sweep(F, s0 * q, s1 * q, [[0.006, 0.235], [0.012, 0.21], [-0.1, 0.2]], 18));
    if (look.skirt === 1) { paint.push(sweep(F, s0 * q, s1 * q, [[0.002, 0.33], [0.034, 0.27], [0.04, 0.2]], 18)); dark.push(sweep(F, s0 * q, s1 * q, [[0.04, 0.2], [0.05, 0.178], [-0.1, 0.178]], 18)); }
    if (look.skirt === 2) { dark.push(sweep(F, s0 * q, s1 * q, [[-0.05, 0.2], [0.13, 0.182], [0.13, 0.166], [-0.1, 0.166]], 18)); const p = f((s1 - 0.03) * q, 0.3, 0.1); dark.push(box(0.012, 0.15, 0.22, p[0], 0.24, p[2] + 0.02)); }
    if (look.fender === 1) for (const zw of [S.zf, S.zr]) { const a = [], b = [], c = [], d = []; for (let k = 0; k <= 24; k++) { const th = mix(-0.05, Math.PI + 0.05, k / 24), cz = Math.cos(th), sy = Math.sin(th), s = F.sOf(zw + cz * (F.ar + 0.1)); const base = F.band(s * q, clamp(S.wheelR + sy * (F.ar + 0.1), 0.2, F.edgeY(zw) - 0.02))[0]; const p = (r, o) => [base + q * o, Math.max(0.2, S.wheelR + sy * r), zw + cz * r]; a.push(p(F.ar + 0.105, -0.005)); b.push(p(F.ar + 0.075, 0.045)); c.push(p(F.ar + 0.012, 0.06)); d.push(p(F.ar - 0.012, -0.08)); } paint.push(grid([a, b, c, d])); for (let k = 1; k < 7; k++) { const th = Math.PI * k / 7, r = F.ar + 0.088, base = F.band(F.sOf(zw + Math.cos(th) * r) * q, clamp(S.wheelR + Math.sin(th) * r, 0.2, F.edgeY(zw) - 0.02))[0]; chrome.push(cyl(0.011, 0.011, 0.016, base + q * 0.03, S.wheelR + Math.sin(th) * r, zw + Math.cos(th) * r, 'x', 8)); } }
  }
  // bonnet
  const cw = S.cab[0], onTop = (x0, x1, z0, z1, o = 0.006, nx = 8, nz = 8) => { const rows = []; for (let j = 0; j <= nz; j++) { const z = mix(z0, z1, j / nz), r = []; for (let i = 0; i <= nx; i++) { const x = mix(x0, x1, i / nx); r.push([x, F.top(x, z) + o, z]); } rows.push(r); } return grid(rows, null, true); };
  const eng = S.mid ? [S.cab[3] - 0.15, -H + 0.3] : [cw + 0.25, H - 0.55]; // where the engine breathes
  if (look.hood === 1) for (const q of [1, -1]) for (let k = 0; k < 5; k++) { const z = mix(eng[0] + (S.mid ? 0 : 0.12), eng[0] + (S.mid ? -0.5 : 0.62), k / 5); dark.push(onTop(q * 0.2, q * 0.5, z, z + 0.05, 0.007, 4, 1)); }
  if (look.hood === 2) { const z = S.mid ? eng[0] - 0.25 : cw + 0.7, y = F.top(0, z); const g = new THREE.BoxGeometry(0.64, 0.12, 0.74, 8, 3, 8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i), zz = p.getZ(i), t = (zz + 0.37) / 0.74; const h = yy > 0 ? 0.035 + 0.085 * Math.pow(Math.max(0, t), 0.8) * (1 - 0.35 * Math.pow(Math.abs(x) / 0.32, 4)) : -0.02; p.setXYZ(i, x * (yy > 0 ? 0.86 : 1), F.top(x, z + zz) + h, z + zz); } g.computeVertexNormals(); paint.push(g); dark.push(box(0.46, 0.05, 0.02, 0, F.top(0, z + 0.37) + 0.055, z + 0.375)); }
  if (look.hood === 3) { const rows = [], z0 = cw + 0.05, z1 = F.b(S.nose.top, true) - 0.15; for (let j = 0; j <= 16; j++) { const z = mix(z0, z1, j / 16), e = Math.abs(F.band(F.sOf(z), F.edgeY(z))[0]) * 0.8, r = []; for (let i = 0; i <= 14; i++) { const x = mix(-e, e, i / 14); r.push([x, F.top(x, z) + 0.006, z]); } rows.push(r); } dark.push(grid(rows, null, true)); }
  // tail wing
  const dz = -H + 0.2, dy = F.top(0, dz), dyE = (x) => F.top(x, dz), foil = (w, chord, y, z, tip = 0.14, at = 0.1) => { const rows = [], N = 12; for (const side of [1, -1]) { for (let i = 0; i <= N; i++) { const t = side > 0 ? i / N : 1 - i / N, th = 0.05 * Math.sin(Math.PI * Math.pow(t, 0.6)) + 0.004, camber = -0.05 * Math.sin(Math.PI * t); const zz = z + chord * (0.5 - t), yy = y + camber + side * th * 0.42 + (t - 0.5) * chord * at * 2; rows.push([[-w / 2, yy, zz], [-w / 6, yy, zz], [w / 6, yy, zz], [w / 2, yy, zz]]); } } const e = []; for (const q of [-1, 1]) e.push(box(0.014, tip, chord * 1.06, q * w / 2, y + 0.01, z)); return [grid(rows), ...e]; };
  if (look.spoiler === 1) { const rows = [[], [], []]; for (let i = 0; i <= 16; i++) { const x = mix(-W * 0.4, W * 0.4, i / 16), z = -F.b(S.tail.top, false) + 0.03 + 0.18 * pw(Math.abs(x) / (W * 0.43), 4), y = F.top(x, z); rows[0].push([x, F.top(x, z + 0.14) + 0.002, z + 0.14]); rows[1].push([x, y + 0.042, z + 0.005]); rows[2].push([x, y - 0.01, z - 0.012]); } dark.push(grid(rows, null, true)); }
  if (look.spoiler === 2) { const rows = [[], [], [], []]; for (let i = 0; i <= 18; i++) { const x = mix(-W * 0.45, W * 0.45, i / 18), k = 1 - 0.5 * pw(Math.abs(x) / (W * 0.45), 3), z = -F.b(S.tail.top, false) + 0.02 + 0.24 * pw(Math.abs(x) / (W * 0.47), 4), y = F.top(x, z); rows[0].push([x, F.top(x, z + 0.42) + 0.002, z + 0.42]); rows[1].push([x, y + 0.045 * k, z + 0.16]); rows[2].push([x, y + 0.135 * k, z - 0.05]); rows[3].push([x, y - 0.03, z - 0.012]); } paint.push(grid(rows, null, true)); }
  if (look.spoiler === 3) { const y = dy + 0.17; paint.push(...foil(W * 0.86, 0.27, y, dz, 0.1, 0.09)); for (const q of [-1, 1]) dark.push(box(0.03, y - dyE(W * 0.28) + 0.03, 0.14, q * W * 0.28, (y + dyE(W * 0.28)) / 2 - 0.02, dz + 0.03, 0.25)); }
  if (look.spoiler === 4) { const y = Math.max(S.roof + 0.05, dy + 0.42); dark.push(...foil(W * 0.98, 0.33, y, dz - 0.06, 0.2, 0.1)); for (const q of [-1, 1]) { const x = q * W * 0.27, a = dyE(x); for (let k = 0; k < 6; k++) { const t = k / 5, py = mix(a, y + 0.09, t), pz = dz + 0.16 - 0.2 * t + 0.13 * Math.sin(t * Math.PI); dark.push(box(0.02, (y + 0.09 - a) / 5 + 0.03, 0.1 - 0.03 * t, x, py, pz, 0.3 - t * 0.9)); } } }
  if (look.spoiler === 5) { const y = dy + 0.3; paint.push(...foil(W * 0.9, 0.29, y, dz, 0.24, 0.09)); paint.push(...foil(W * 0.9, 0.2, y + 0.2, dz - 0.09, 0.02, 0.16)); for (const q of [-1, 1]) dark.push(box(0.03, y - dyE(W * 0.3) + 0.04, 0.16, q * W * 0.3, (y + dyE(W * 0.3)) / 2, dz + 0.02, 0.15)); }
  // exhaust
  const pipe = (x, y, z, r, side) => { if (side) { chrome.push(cyl(r, r, 0.16, x, y, z, 'x', 18, true)); pipes.push([x + Math.sign(x) * 0.09, y, z, Math.sign(x)]); return; } chrome.push(cyl(r, r * 1.06, 0.2, x, y, z, 'z', 20, true)); chrome.push(new THREE.TorusGeometry(r * 1.02, 0.008, 6, 20).translate(x, y, z - 0.1)); dark.push(new THREE.CircleGeometry(r * 0.96, 16).rotateY(Math.PI).translate(x, y, z - 0.03)); pipes.push([x, y, z - 0.11, 0]); };
  const ez = -F.b(0.35, false) + 0.03, ex = W * 0.29;
  if (look.exhaust === 0) for (const q of [-1, 1]) pipe(q * ex, 0.32, ez, 0.045);
  if (look.exhaust === 1) for (const q of [-1, 1]) for (const o of [-0.055, 0.055]) pipe(q * ex + o, 0.32, ez, 0.042);
  if (look.exhaust === 2) for (const q of [-1, 1]) pipe(q * 0.062, 0.36, ez - 0.02, 0.05);
  if (look.exhaust === 3) for (const q of [-1, 1]) pipe(q * (W / 2 - 0.05), 0.25, S.zr + F.ar + 0.22, 0.045, true);
  if (look.exhaust === 4) pipe(-ex, 0.35, ez - 0.05, 0.075);
  return { paint: paint.length ? merge(paint) : null, dark: merge(dark), chrome: merge(chrome), pipes };
}

// ---------- wheels ----------
export const WHEELS = ['Five split', 'Mesh', 'Six spoke', 'Turbine', 'Deep dish', 'Steelie', 'Star', 'Aero disc'];
const wheelCache = new Map();
function wheelGeo(kind, r) {
  const key = kind + ':' + r; if (wheelCache.has(key)) return wheelCache.get(key);
  const R = r * 0.74, spk = [], dark = [], out = 0.118, spoke = (a, w, d, z0, z1, x0, x1, tw = 0) => { const g = new THREE.BoxGeometry(d, z1 - z0, w, 1, 4, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + (z1 - z0) / 2) / (z1 - z0); p.setX(i, p.getX(i) + mix(x0, x1, t)); p.setZ(i, p.getZ(i) * mix(1.25, 0.8, t) + tw * t); } g.computeVertexNormals(); return g.translate(0, (z0 + z1) / 2, 0).rotateX(a); };
  const rimP = [[R * 0.99, -0.125], [R, -0.11], [R * 0.9, -0.09], [R * 0.86, 0.02], [R * 0.9, 0.095], [R * 1.01, 0.118], [R * 1.03, 0.13], [R * 0.985, 0.134]].map(([a, b]) => new THREE.Vector2(a, b)), barrel = new THREE.LatheGeometry(rimP, 36).rotateZ(-Math.PI / 2);
  const hub = (x, rr = 0.075) => spk.push(cyl(rr, rr * 1.1, 0.05, x, 0, 0, 'x', 16)), N = (n, fn) => { for (let k = 0; k < n; k++) fn(k / n * Math.PI * 2, k); };
  if (kind === 0) { N(5, (a) => { for (const o of [-0.13, 0.13]) spk.push(spoke(a + o, 0.034, 0.036, 0.05, R * 0.95, 0.1, 0.1)); }); hub(0.105); }
  if (kind === 1) { N(12, (a) => { spk.push(spoke(a + 0.13, 0.017, 0.026, 0.05, R * 0.95, 0.075, 0.1, -0.08)); spk.push(spoke(a - 0.13, 0.017, 0.026, 0.05, R * 0.95, 0.075, 0.1, 0.08)); }); hub(0.09, 0.07); }
  if (kind === 2) { N(6, (a) => spk.push(spoke(a, 0.06, 0.04, 0.04, R * 0.95, 0.1, 0.08))); hub(0.11, 0.08); }
  if (kind === 3) { N(16, (a) => spk.push(spoke(a, 0.03, 0.02, 0.06, R * 0.95, 0.105, 0.09, 0.1))); hub(0.11, 0.09); }
  if (kind === 4) { N(5, (a) => spk.push(spoke(a, 0.1, 0.03, 0.04, R * 0.86, 0.0, -0.01))); hub(0.01, 0.09); spk.push(new THREE.LatheGeometry([[R * 0.84, 0.0], [R * 0.93, 0.03], [R * 0.97, 0.12]].map(([a, b]) => new THREE.Vector2(a, b)), 36).rotateZ(-Math.PI / 2)); }
  if (kind === 5) { spk.push(new THREE.LatheGeometry([[0.0, 0.1], [0.07, 0.1], [0.08, 0.07], [R * 0.5, 0.06], [R * 0.62, 0.085], [R * 0.9, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 30).rotateZ(-Math.PI / 2)); N(10, (a) => dark.push(new THREE.CircleGeometry(0.026, 10).rotateY(Math.PI / 2).translate(0.078, Math.cos(a) * R * 0.76, Math.sin(a) * R * 0.76))); hub(0.105, 0.05); }
  if (kind === 6) { N(5, (a) => { spk.push(spoke(a, 0.085, 0.035, 0.03, R * 0.6, 0.11, 0.095)); for (const o of [-1, 1]) spk.push(spoke(a, 0.03, 0.032, R * 0.5, R * 0.95, 0.095, 0.085, o * 0.075)); }); hub(0.115, 0.08); }
  if (kind === 7) { spk.push(new THREE.LatheGeometry([[0.0, 0.122], [R * 0.3, 0.12], [R * 0.72, 0.112], [R * 0.95, 0.098]].map(([a, b]) => new THREE.Vector2(a, b)), 36).rotateZ(-Math.PI / 2)); N(8, (a) => dark.push(new THREE.PlaneGeometry(0.03, R * 0.4).rotateY(Math.PI / 2).translate(0.121, R * 0.55, 0).rotateX(a))); }
  N(5, (a) => spk.push(cyl(0.009, 0.009, 0.02, kind === 4 ? 0.035 : 0.118, Math.cos(a) * 0.05, Math.sin(a) * 0.05, 'x', 6)));
  dark.push(cyl(r * 0.5, r * 0.5, 0.022, 0.02, 0, 0, 'x', 26));
  const prof = [[r * 0.735, -0.118], [r * 0.8, -0.136], [r * 0.93, -0.134], [r * 0.985, -0.112], [r, -0.07], [r, 0.07], [r * 0.985, 0.112], [r * 0.93, 0.134], [r * 0.8, 0.136], [r * 0.735, 0.118]].map(([a, b]) => new THREE.Vector2(a, b));
  const tyre = new THREE.LatheGeometry(prof, 36).rotateZ(-Math.PI / 2), wall = new THREE.RingGeometry(r * 0.79, r * 0.935, 48, 1).rotateY(Math.PI / 2).translate(0.1375, 0, 0);
  { const uv = wall.attributes.uv, p = wall.attributes.position; for (let i = 0; i < uv.count; i++) { const row = Math.floor(i / 49), c = i % 49; uv.setXY(i, c / 48, row); } }
  const g = { rim: merge([barrel, ...spk]), dark: merge(dark), tyre, wall, cal: merge([box(0.075, r * 0.34, 0.095, 0.03, 0.03, -r * 0.44)]) }; wheelCache.set(key, g); return g;
}
const wallTex = new Map();
function tyreText(txt, col) {
  const k = txt + col; if (wallTex.has(k)) return wallTex.get(k); const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 64); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 58px "DIN Condensed", "Avenir Next Condensed", "Arial Narrow", sans-serif';
  for (const p of [256, 768]) { x.save(); x.translate(p, 38); x.scale(1.35, 1); x.fillText(txt, 0, 0, 330); x.restore(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; wallTex.set(k, t); return t;
}

let glowTex = null;
export function getGlowTex() {
  if (glowTex) return glowTex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (glowTex = new THREE.CanvasTexture(c));
}
let shadowTex = null;
function getShadowTex() { // a soft rounded rectangle: the car's own shadow
  if (shadowTex) return shadowTex; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(12, 14, 40, 100, 14); x.fill(); x.fill(); return (shadowTex = new THREE.CanvasTexture(c));
}
const plates = new Map();
function getPlate(txt) {
  if (plates.has(txt)) return plates.get(txt); const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#d6d8dc'; x.beginPath(); x.roundRect(0, 0, 256, 80, 8); x.fill(); x.fillStyle = '#e8912a'; x.fillRect(0, 66, 256, 6);
  x.fillStyle = '#14161c'; x.font = '700 62px "DIN Condensed", "Avenir Next Condensed", "Arial Narrow", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 38, 236); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; plates.set(txt, t); return t;
}

const cache = new Map(), cached = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
let shared = null;
function sharedMats(env) {
  return shared || (shared = {
    trim: new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.42, metalness: 0.35, envMap: env, envMapIntensity: 0.55, side: THREE.DoubleSide }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.22, metalness: 1, envMap: env, envMapIntensity: 1.3, side: THREE.DoubleSide }),
    tyre: new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.9, side: THREE.DoubleSide }), disc: new THREE.MeshStandardMaterial({ color: 0x25262a, metalness: 0.8, roughness: 0.45, envMap: env, envMapIntensity: 0.6, side: THREE.DoubleSide }),
    cabin: new THREE.MeshStandardMaterial({ color: 0x131318, roughness: 0.85, side: THREE.DoubleSide }),
    shadow: new THREE.MeshBasicMaterial({ map: getShadowTex(), color: 0x000000, transparent: true, opacity: 0.82, depthWrite: false }),
    dead: new THREE.MeshBasicMaterial({ color: 0x000000 }),
  });
}
const TINTS = [[0.22, 0x9fb0b8], [0.45, 0x3c464c], [0.72, 0x15181b], [0.93, 0x050607], [0.8, 0x6a2a10], [0.8, 0x10305a]];
export const TINT_NAMES = ['Clear', 'Light', 'Dark', 'Limo', 'Amber', 'Blue'];


/** a whole car. layer 1 keeps small parts out of the road's mirror. simple: rivals, police and parked cars skip the cabin */
export function buildCar(spec, look, env, opts = {}) {
  look = { ...LOOK0, ...look }; const S = spec.shape, shell = cached('shell.' + spec.id, () => buildShell(S)), F = shell.F, face = cached('face.' + spec.id, () => buildFace(S, F)), mats = sharedMats(env), L = S.L, W = S.W, H = L / 2, wr = S.wheelR;
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; const body = new THREE.Group(); root.add(body);
  const paint = makePaint(env, shell.dims), kitG = new THREE.Group(), lay = (m) => { if (opts.layer) m.layers.set(opts.layer); return m; }; let fine = []; const small = (m) => { fine.push(lay(m)); return m; }; // small: nobody can see it from seventy metres away
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x15181b, metalness: 0.2, roughness: 0.04, envMap: env, envMapIntensity: 1.5, transparent: true, opacity: 0.9, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.03 });
  body.add(new THREE.Mesh(shell.paint, paint), new THREE.Mesh(shell.dark, mats.trim), new THREE.Mesh(face.dark, mats.trim), kitG); if (face.chrome) body.add(small(new THREE.Mesh(face.chrome, mats.chrome)));
  const gm = new THREE.Mesh(shell.glass, glass); gm.renderOrder = 2; body.add(gm);
  // mirrors
  const mir = cached('mir.' + spec.id, () => { const p = F.glass(1.16, 0.12), o = [], d = []; for (const q of [-1, 1]) { const g = new THREE.SphereGeometry(0.1, 14, 10).scale(1.05, 0.62, 0.62); g.translate(q * (p[0] + 0.17), p[1] + 0.075, p[2] - 0.02); o.push(g); d.push(box(0.14, 0.03, 0.05, q * (p[0] + 0.05), p[1] + 0.03, p[2] - 0.02, 0, 0, q * 0.25)); d.push(new THREE.CircleGeometry(0.062, 14).scale(1.4, 0.8, 1).rotateY(Math.PI).translate(q * (p[0] + 0.17), p[1] + 0.075, p[2] - 0.079)); } return { o: merge(o), d: merge(d) }; });
  body.add(new THREE.Mesh(mir.o, paint), small(new THREE.Mesh(mir.d, mats.trim)));
  if (!opts.simple) { // two seats, a wheel, a dash and somebody driving
    const cab = cached('cab.' + spec.id, () => { const [c0, c1, c2, c3] = S.cab, y = S.belt, o = []; const sz = (c1 + c2) / 2 - 0.05, hr = S.roof - 0.26; for (const q of [-1, 1]) { o.push(box(0.46, 0.5, 0.13, q * 0.36, hr - 0.34, sz - 0.2, -0.2), box(0.24, 0.15, 0.1, q * 0.36, hr, sz - 0.27, -0.12), box(0.46, 0.12, 0.44, q * 0.36, hr - 0.6, sz + 0.06)); } o.push(box(W * 0.74, 0.16, 0.36, 0, y - 0.05, c0 - 0.38, 0.1), new THREE.TorusGeometry(0.16, 0.018, 8, 22).rotateX(-0.35).translate(0.36, y + 0.05, c1 + 0.05), box(W * 0.72, 0.03, 1.2, 0, y - 0.34, sz)); const he = [new THREE.SphereGeometry(0.115, 16, 12).translate(0.36, hr + 0.03, sz - 0.1), new THREE.CapsuleGeometry(0.15, 0.22, 4, 10).scale(1.25, 1, 0.8).translate(0.36, hr - 0.32, sz - 0.08)]; return merge([...o, ...he]); });
    body.add(small(new THREE.Mesh(cab, mats.cabin)));
  }
  // lamps
  const headMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0, 0.015), side: THREE.DoubleSide }); headMat.color.setScalar(3.4);
  body.add(new THREE.Mesh(face.head, headMat), new THREE.Mesh(face.tail, tailMat));
  const plateM = new THREE.MeshBasicMaterial({ color: 0x9a9ea8 }), plate = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.137).rotateY(Math.PI), plateM); { const y = Math.min(face.ty - 0.17, S.tail.top - 0.24), py = Math.max(0.5, y), p = F.band(4, py, 0.012); plate.position.set(0, py, p[2]); plate.rotation.x = -0.05; } body.add(small(plate));
  // roof bar, white doors: police
  let bar = null;
  if (S.cop) { const white = new THREE.MeshPhysicalMaterial({ color: 0xe4e6ea, roughness: 0.35, clearcoat: 1, envMap: env }), dz = shell.dims.doorZ, s0 = F.sOf(dz + 0.62), s1 = F.sOf(dz - 1.2), f = (s, y, o) => F.band(s, y, o); body.add(new THREE.Mesh(merge([1, -1].map((q) => patch(f, [[s0 * q, 0.3], [s1 * q, 0.3], [s1 * q, S.belt - 0.03], [s0 * q, S.belt - 0.03]], 0.005, 14, 6))), white)); const red = new THREE.MeshBasicMaterial({ color: 0x330000 }), blue = new THREE.MeshBasicMaterial({ color: 0x000033 }), bz = shell.dims.roofZ + 0.05, ry = S.roof + 0.04; body.add(new THREE.Mesh(box(1.16, 0.05, 0.28, 0, ry + 0.02, bz), mats.trim), new THREE.Mesh(box(0.5, 0.09, 0.22, -0.29, ry + 0.085, bz), red), new THREE.Mesh(box(0.5, 0.09, 0.22, 0.29, ry + 0.085, bz), blue)); bar = { red, blue }; }
  // shadow, underglow
  const shadow = new THREE.Mesh(cached('sh.' + spec.id, () => new THREE.PlaneGeometry(W * 1.55, L * 1.22).rotateX(-Math.PI / 2)), mats.shadow); shadow.position.y = 0.025; shadow.renderOrder = 6; root.add(shadow);
  const glowMat = new THREE.MeshBasicMaterial({ map: getGlowTex(), color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), glow = new THREE.Mesh(cached('gl.' + spec.id, () => new THREE.PlaneGeometry(W * 1.95, L * 1.32).rotateX(-Math.PI / 2)), glowMat); glow.position.y = 0.05; glow.renderOrder = 7; glow.visible = false; root.add(glow);
  // beams
  let beam = null; if (opts.beams) { beam = new THREE.Mesh(cached('beam.' + spec.id, () => _merge([-1, 1].map((q) => new THREE.ConeGeometry(2.6, 17, 20, 1, true).translate(0, -8.5, 0).rotateX(-Math.PI / 2).translate(q * (W / 2 - 0.36), face.hy, H - 0.1)))), opts.beams); beam.rotation.x = 0.035; beam.layers.set(1); beam.renderOrder = 8; body.add(beam); }
  // flames
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.2, 4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9, side: THREE.DoubleSide }), flames = []; const flameGeo = cached('flame', () => { const o = new THREE.LatheGeometry([[0.0, 0], [0.05, 0.02], [0.075, 0.16], [0.05, 0.5], [0.0, 1]].map(([a, b]) => new THREE.Vector2(a, b)), 10).rotateX(-Math.PI / 2); return o; });
  // wheels
  const wheels = [], rimMat = new THREE.MeshStandardMaterial({ metalness: 0.95, roughness: 0.27, envMap: env, envMapIntensity: 1.35, side: THREE.DoubleSide }), calMat = new THREE.MeshStandardMaterial({ roughness: 0.4 }), wallMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x8f8f8f });
  for (const [q, z, front] of [[1, S.zf, true], [-1, S.zf, true], [1, S.zr, false], [-1, S.zr, false]]) {
    const pivot = new THREE.Group(), wx = F.half(Math.min(F.edgeY(z) - 0.05, wr * 2 - 0.02), z) - 0.15; pivot.position.set(q * wx, wr, z); const tilt = new THREE.Group(), spin = new THREE.Group(); tilt.add(spin); if (q < 0) tilt.rotation.y = Math.PI; pivot.add(tilt);
    const m = { rim: new THREE.Mesh(undefined, rimMat), dark: new THREE.Mesh(undefined, mats.disc), tyre: new THREE.Mesh(undefined, mats.tyre), wall: new THREE.Mesh(undefined, wallMat), cal: new THREE.Mesh(undefined, calMat) }; spin.add(m.rim, m.dark, m.tyre, m.wall); tilt.add(m.cal); for (const k in m) (k === 'dark' || k === 'cal' || k === 'wall' ? small : lay)(m[k]); m.wall.layers.set(1); root.add(pivot);
    wheels.push({ pivot, tilt, spin, front, baseY: wr, x: q * wx, z, q, m });
  }
  const model = {
    root, body, wheels, flames, glow, glowMat, paint, headMat, tailMat, bar, beam, glass, plate, spec, look, shell, face, lamp: new THREE.Color(1, 0.96, 0.88), ride: 0, length: L, width: W, flameCol: new THREE.Color(),
    taillightLocal: [new THREE.Vector3(W / 2 - 0.26, face.ty, -H - 0.01), new THREE.Vector3(-W / 2 + 0.26, face.ty, -H - 0.01)], rearWheelLocal: [new THREE.Vector3(W / 2 - 0.15, 0, S.zr), new THREE.Vector3(-W / 2 + 0.15, 0, S.zr)],
    setLook(next) {
      this.near(true); const o = this.look, l = this.look = { ...LOOK0, ...next }; applyPaint(paint, l);
      const [op, tc] = TINTS[l.tint] || TINTS[2]; glass.opacity = opts.simple ? Math.max(0.94, op) : op; glass.color.setHex(opts.simple && op < 0.7 ? 0x15181b : tc);
      const kk = spec.id + '|' + ['bumper', 'skirt', 'fender', 'hood', 'spoiler', 'exhaust'].map((k) => l[k]).join(','); if (this.kitKey !== kk) { this.kitKey = kk; const kit = cached('kit.' + kk, () => buildKit(S, F, l)); kitG.clear(); if (kit.paint) kitG.add(new THREE.Mesh(kit.paint, paint)); kitG.add(new THREE.Mesh(kit.dark, mats.trim), small(new THREE.Mesh(kit.chrome, mats.chrome))); fine = fine.filter((m) => m.parent); for (const fl of flames) body.remove(fl); flames.length = 0; for (const p of kit.pipes) { const fm = new THREE.Mesh(flameGeo, flameMat); fm.position.set(p[0], p[1], p[2]); if (p[3]) fm.rotation.y = -Math.PI / 2 * p[3]; fm.visible = false; fm.layers.set(1); body.add(fm); flames.push(fm); } }
      const wg = wheelGeo(l.wheel, wr), out = l.fender ? 0.035 : 0; for (const w of wheels) { w.m.rim.geometry = wg.rim; w.m.dark.geometry = wg.dark; w.m.tyre.geometry = wg.tyre; w.m.wall.geometry = wg.wall; w.m.cal.geometry = wg.cal; w.m.wall.visible = !!l.tyreText; w.tilt.rotation.z = -(l.camber || 0) * 0.13 * (w.q < 0 ? 1 : 1); w.pivot.position.x = w.x + w.q * out; w.m.wall.material = wallMat; }
      if (l.tyreText) { wallMat.map = tyreText(l.tyreText.toUpperCase(), l.tyreCol); wallMat.needsUpdate = true; } rimMat.color.set(l.rimCol); rimMat.roughness = l.rimCol === '#101114' ? 0.4 : 0.25; calMat.color.set(l.calCol);
      this.ride = (l.ride || 0) * 0.045; plateM.map = getPlate((l.plate || 'NIGHT').toUpperCase()); plateM.needsUpdate = true; this.lamp.set(l.lamp); headMat.color.copy(this.lamp).multiplyScalar(3.4);
      glow.visible = !!l.glow; if (l.glow) glowMat.color.set(l.glow).multiplyScalar(0.62); this.flameCol.set(l.flames); flameMat.color.copy(this.flameCol).multiplyScalar(3.2).addScalar(0.25);
    },
    /** brake discs, chrome, the cabin and the plate only when somebody can see them */
    near(v) { if (this.isNear === v) return; this.isNear = v; for (const m of fine) if (v) { if (m.userData.lm) m.layers.mask = m.userData.lm; } else { m.userData.lm = m.layers.mask; m.layers.set(31); } },
    setHead(k) { headMat.color.copy(this.lamp).multiplyScalar(k); },
    dispose() { paint.dispose(); glass.dispose(); headMat.dispose(); tailMat.dispose(); glowMat.dispose(); flameMat.dispose(); rimMat.dispose(); calMat.dispose(); wallMat.dispose(); plateM.dispose(); },
  };
  model.setLook(look); return model;
}
/** body for traffic: painted, glass and dark parts as plain geometry */
export function plainShell(S) { const sh = buildShell(S, true), fc = buildFace(S, sh.F), k = buildKit(S, sh.F, LOOK0); return { paint: sh.paint, glass: sh.glass, dark: merge([sh.dark, fc.dark, k.dark]), head: fc.head, tail: fc.tail, F: sh.F, ar: sh.ar }; }
