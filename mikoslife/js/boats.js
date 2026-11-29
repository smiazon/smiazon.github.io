// ============================================================================
//  Boats: lofted hulls (flared bow, sheer, boot stripe, antifouling) and detailed kits
//  — motor yachts, sailboats, runabouts, the river shuttle — shared by the marinas,
//  the river and the Grand Quai cruise ship. Local frame: bow toward +Z, beam along X,
//  waterline at y = 0. Each kit gives a body geometry (vertex colours) and a glow
//  geometry (cabin windows and navigation lights, drawn unlit so they bloom at night).
// ============================================================================
import { THREE, PI, TAU, mat } from './core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3;
const WHITE = 0xf4f4f2, OFF = 0xe4e2dc, GLASS = 0x18202c, TEAK = 0xa27a48, NAVY = 0x1a2a48, CANVAS = 0x22385a, STEEL = 0xc4c8ce, BLACK = 0x141417;

// merge parts {g, m, c}; c = null keeps the geometry's own vertex colours
export function mergeParts(parts) {
  let n = 0; const list = [];
  for (const p of parts) { let g = p.g.index ? p.g.toNonIndexed() : p.g; if (!g.attributes.normal) g.computeVertexNormals(); list.push([g, p]); n += g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  const v = new V3(), nm = new THREE.Matrix3(), col = new THREE.Color();
  for (const [g, p] of list) {
    const pa = g.attributes.position, na = g.attributes.normal, ca = g.attributes.color; const m = p.m || new THREE.Matrix4(); nm.getNormalMatrix(m);
    if (p.c !== null && p.c !== undefined) col.set(p.c);
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(m); P[(o + i) * 3] = v.x; P[(o + i) * 3 + 1] = v.y; P[(o + i) * 3 + 2] = v.z;
      v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N[(o + i) * 3] = v.x; N[(o + i) * 3 + 1] = v.y; N[(o + i) * 3 + 2] = v.z;
      const k = p.k || 1;
      if ((p.c === null || p.c === undefined) && ca) { C[(o + i) * 3] = ca.getX(i) * k; C[(o + i) * 3 + 1] = ca.getY(i) * k; C[(o + i) * 3 + 2] = ca.getZ(i) * k; }
      else { C[(o + i) * 3] = col.r * k; C[(o + i) * 3 + 1] = col.g * k; C[(o + i) * 3 + 2] = col.b * k; }
    }
    o += pa.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.computeBoundingSphere(); return out;
}

// (bow +Z: starboard, the green light, is -X; port, the red, is +X)
// lofted hull: stern transom, fullest at 40 %, fine entry, sheer rising to the bow, keel sweeping up into the stem
export function hullGeo(L, B, D, o = {}) {
  const NS = o.stations || 28, stern = o.stern ?? 0.86, keel = o.keel ?? 0.55 * D;
  const hullC = new THREE.Color(o.hull ?? WHITE), stripeC = new THREE.Color(o.stripe ?? NAVY), botC = new THREE.Color(o.bottom ?? 0x5a1a1a), deckC = new THREE.Color(o.deck ?? TEAK);
  const half = u => B / 2 * (u < 0.55 ? stern + (1 - stern) * Math.sin(u / 0.55 * PI / 2) : Math.pow(Math.max(0, Math.cos((u - 0.55) / 0.45 * PI / 2)), 0.72));
  const top = u => D * (1 + (o.sheer ?? 0.22) * u * u);
  const bot = u => -keel * (u < 0.7 ? 1 : 1 - Math.pow((u - 0.7) / 0.3, 1.6) * 0.85);
  const ring = u => { const b = half(u), t = top(u), k = bot(u), z = -L / 2 + u * L;
    // hull edges sit exactly on the colour lines (stripe top, waterline, bottom paint) so the bands are clean
    const sT = Math.min(t * 0.98, D * (o.stripeTop ?? 0.42)), wl = -0.06 * D;
    const s = [[b, t], [b * 1.01, sT], [b * 0.985, 0.0], [b * 0.96, wl], [b * 0.55, k * 0.72], [0, k]];
    return s.concat(s.slice(0, 5).reverse().map(([x, y]) => [-x, y])).map(([x, y]) => [x, y, z]); };
  const rings = []; for (let i = 0; i <= NS; i++) rings.push(ring(i / NS));
  const pos = [], cols = [];
  const tri = (a, b, c, col) => { pos.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) cols.push(col.r, col.g, col.b); };
  const shade = (a, b, c) => { const y = Math.max(a[1], b[1], c[1]), yl = Math.min(a[1], b[1], c[1]); return yl >= D * (o.stripeTop ?? 0.42) * 0.97 - 1e-4 && y > D * (o.stripeTop ?? 0.42) ? hullC : yl >= -0.06 * D - 1e-4 ? stripeC : botC; };
  for (let i = 0; i < NS; i++) { const A = rings[i], Bn = rings[i + 1];
    for (let j = 0; j + 1 < A.length; j++) { const a = A[j], b = A[j + 1], c = Bn[j], d = Bn[j + 1]; tri(a, c, b, shade(a, c, b)); tri(b, c, d, shade(b, c, d)); }
    // deck between the sheer lines
    const pa = A[0], pb = A[A.length - 1], qa = Bn[0], qb = Bn[Bn.length - 1]; tri(pa, pb, qa, deckC); tri(pb, qb, qa, deckC); }
  // transom
  { const R0 = rings[0]; const cx = 0, cy = R0.reduce((s, p) => s + p[1], 0) / R0.length, z = R0[0][2]; for (let j = 0; j + 1 < R0.length; j++) tri([cx, cy, z], R0[j + 1], R0[j], shade(R0[j], R0[j + 1], [cx, cy, z])); tri([cx, cy, z], R0[0], R0[R0.length - 1], hullC); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
  g.userData = { half, top, L, B, D }; return g;
}

const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), SPH = new THREE.IcosahedronGeometry(1, 0), CAP = new THREE.CapsuleGeometry(1, 1, 3, 8), TOR = new THREE.TorusGeometry(1, 0.08, 5, 16);
function rod(list, a, b, r, c) { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  list.push({ g: CYL, m: new THREE.Matrix4().compose(new V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new V3(r, L, r)), c }); }
// stanchions + lifeline following the sheer from u0 to u1 on both sides
function lifelines(body, hg, u0, u1, h, c = STEEL) { const { half, top, L } = hg.userData; for (const sd of [-1, 1]) { let prev = null;
  for (let u = u0; u <= u1 + 1e-6; u += (u1 - u0) / 7) { const x = sd * half(u) * 0.93, y = top(u), z = -L / 2 + u * L; rod(body, [x, y, z], [x, y + h, z], 0.018 * L / 12, c); const p = [x, y + h, z]; if (prev) rod(body, prev, p, 0.012 * L / 12, c); prev = p; } } }

// ---------------------------------------------------------------- motor yacht (12 m)
function yacht() {
  const body = [], glow = []; const hg = hullGeo(12, 4, 1.35, { deck: WHITE, stripe: NAVY }); body.push({ g: hg, c: null });
  body.push({ g: BOX, m: mat(0, 0.35, -6.25, 0, 0, 0, 3.3, 0.12, 0.8), c: TEAK }); // swim platform
  // salon: stepped white house, raked windscreen, dark side glazing, rounded aft deck roof
  body.push({ g: BOX, m: mat(0, 1.95, -0.9, 0, 0, 0, 3.1, 1.2, 5.2), c: WHITE });
  body.push({ g: BOX, m: mat(0, 2.05, 2.05, -0.62, 0, 0, 2.9, 1.1, 0.12), c: GLASS });
  for (const sd of [-1, 1]) { body.push({ g: BOX, m: mat(sd * 1.56, 2.05, -0.8, 0, 0, 0, 0.04, 0.55, 4.4), c: GLASS }); glow.push({ g: BOX, m: mat(sd * 1.58, 2.05, -0.8, 0, 0, 0, 0.02, 0.4, 4.0), c: 0xffd9a0, k: 1.5 }); }
  body.push({ g: BOX, m: mat(0, 2.62, -1.6, 0, 0, 0, 3.3, 0.14, 7.0), c: OFF }); // roof / flybridge floor
  for (const [x, z] of [[1.5, -4.9], [-1.5, -4.9]]) rod(body, [x, 1.35, z], [x, 2.6, z], 0.05, STEEL);
  // flybridge: console, seats, rail, bimini, radar arch
  body.push({ g: BOX, m: mat(0.6, 2.95, 0.4, 0, 0, 0, 1.1, 0.6, 0.7), c: WHITE }); body.push({ g: BOX, m: mat(0.6, 3.3, 0.7, -0.5, 0, 0, 1.0, 0.3, 0.05), c: GLASS });
  body.push({ g: BOX, m: mat(-0.4, 2.9, -2.0, 0, 0, 0, 2.2, 0.45, 0.8), c: 0xe8e0d0 });
  for (const sd of [-1, 1]) { rod(body, [sd * 1.55, 2.7, -4.9], [sd * 1.55, 3.35, -4.9], 0.03, STEEL); rod(body, [sd * 1.55, 3.35, -4.9], [sd * 1.55, 3.35, 1.1], 0.03, STEEL); rod(body, [sd * 1.55, 2.7, 1.1], [sd * 1.55, 3.35, 1.1], 0.03, STEEL);
    rod(body, [sd * 1.4, 2.7, -1.0], [sd * 1.1, 4.1, -1.6], 0.06, WHITE); }
  body.push({ g: BOX, m: mat(0, 3.75, -2.5, 0, 0, 0, 2.9, 0.06, 2.8), c: CANVAS });
  body.push({ g: BOX, m: mat(0, 4.1, -1.6, 0, 0, 0, 2.3, 0.12, 0.3), c: WHITE }); body.push({ g: CYL, m: mat(0, 4.3, -1.6, 0, 0, 0, 0.35, 0.18, 0.35), c: WHITE });
  // foredeck sunpads, bow rail, anchor, portholes, navigation lights
  body.push({ g: BOX, m: mat(0, 1.55, 3.4, 0.05, 0, 0, 2.2, 0.16, 1.8), c: 0xece6da });
  lifelines(body, hg, 0.55, 0.97, 0.55);
  body.push({ g: BOX, m: mat(0, 1.2, 5.95, 0.4, 0, 0, 0.25, 0.3, 0.35), c: STEEL });
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const z = 1.2 + i * 0.9, x = sd * (hg.userData.half((z + 6) / 12) + 0.005); body.push({ g: CYL, m: mat(x, 0.95, z, 0, 0, PI / 2, 0.11, 0.03, 0.11), c: GLASS }); glow.push({ g: CYL, m: mat(x + sd * 0.01, 0.95, z, 0, 0, PI / 2, 0.08, 0.02, 0.08), c: 0xffd08a, k: 1.4 }); }
  glow.push({ g: SPH, m: mat(-1.56, 2.4, 1.3, 0, 0, 0, 0.06, 0.06, 0.06), c: 0x40ff60, k: 2.2 }, { g: SPH, m: mat(1.56, 2.4, 1.3, 0, 0, 0, 0.06, 0.06, 0.06), c: 0xff3030, k: 2.2 }, { g: SPH, m: mat(0, 4.45, -1.6, 0, 0, 0, 0.07, 0.07, 0.07), c: 0xffffff, k: 2.4 });
  return { body: mergeParts(body), glow: mergeParts(glow), L: 12 };
}
// ---------------------------------------------------------------- sailboat (12 m)
function sailboat() {
  const body = [], glow = []; const hg = hullGeo(12, 3.8, 1.15, { deck: 0xf0eee8, stripe: pickC([NAVY, 0x2a6a8a, 0x8a1a2a]), stern: 0.8, keel: 0.5 }); body.push({ g: hg, c: null });
  body.push({ g: BOX, m: mat(0, 1.45, 1.0, 0, 0, 0, 2.3, 0.5, 4.2), c: WHITE }); body.push({ g: BOX, m: mat(0, 1.45, 3.2, -0.5, 0, 0, 2.1, 0.45, 0.4), c: WHITE });
  for (const sd of [-1, 1]) { body.push({ g: BOX, m: mat(sd * 1.16, 1.5, 1.0, 0, 0, 0, 0.03, 0.2, 3.0), c: GLASS }); glow.push({ g: BOX, m: mat(sd * 1.18, 1.5, 1.0, 0, 0, 0, 0.02, 0.14, 2.6), c: 0xffd9a0, k: 1.5 }); }
  body.push({ g: BOX, m: mat(0, 1.2, -3.2, 0, 0, 0, 2.6, 0.12, 3.6), c: TEAK });// cockpit sole
  for (const sd of [-1, 1]) body.push({ g: BOX, m: mat(sd * 1.35, 1.45, -3.0, 0, 0, 0, 0.1, 0.35, 3.8), c: WHITE });
  body.push({ g: TOR, m: mat(0, 1.9, -4.6, 0, 0, 0, 0.55, 0.55, 0.55), c: STEEL }); rod(body, [0, 1.2, -4.6], [0, 1.9, -4.6], 0.05, STEEL);
  const mz = 1.6, mh = 16; rod(body, [0, 1.2, mz], [0, 1.2 + mh, mz], 0.1, STEEL);
  rod(body, [-1.3, 9.5, mz], [1.3, 9.5, mz], 0.04, STEEL);
  rod(body, [0, 2.4, mz], [0, 2.4, -4.2], 0.07, STEEL); body.push({ g: CAP, m: mat(0, 2.62, -1.3, PI / 2, 0, 0, 0.22, 5.2, 0.22), c: CANVAS });
  rod(body, [0, 1.2 + mh, mz], [0, 1.3, 5.9], 0.018, STEEL); rod(body, [0, 1.2 + mh, mz], [0, 1.3, -5.9], 0.018, STEEL);
  for (const sd of [-1, 1]) { rod(body, [0, 1.2 + mh, mz], [sd * 1.3, 9.5, mz], 0.015, STEEL); rod(body, [sd * 1.3, 9.5, mz], [sd * 1.75, 1.2, mz - 0.2], 0.015, STEEL); }
  body.push({ g: CAP, m: mat(0, 1.6 + 7.2, mz + 2.2, -0.42, 0, 0, 0.14, 11, 0.14), c: CANVAS }); // furled jib on the forestay
  lifelines(body, hg, 0.05, 0.95, 0.6);
  glow.push({ g: SPH, m: mat(0, 1.3 + mh, mz, 0, 0, 0, 0.09, 0.09, 0.09), c: 0xffffff, k: 2.6 }, { g: SPH, m: mat(-1.2, 1.3, 5.2, 0, 0, 0, 0.05, 0.05, 0.05), c: 0x40ff60, k: 2.2 }, { g: SPH, m: mat(1.2, 1.3, 5.2, 0, 0, 0, 0.05, 0.05, 0.05), c: 0xff3030, k: 2.2 });
  return { body: mergeParts(body), glow: mergeParts(glow), L: 12, mast: 1.2 + mh };
}
function pickC(a) { return a[Math.floor(Math.random() * a.length)]; }
// ---------------------------------------------------------------- runabout (7 m)
function runabout() {
  const body = [], glow = []; const hg = hullGeo(7, 2.5, 0.95, { deck: 0xe8e2d6, stripe: pickC([0xc8202c, NAVY, 0x2a8ac8]), sheer: 0.3 }); body.push({ g: hg, c: null });
  body.push({ g: BOX, m: mat(0, 1.25, 0.6, -0.9, 0, 0, 2.0, 0.55, 0.05), c: GLASS }); body.push({ g: BOX, m: mat(0.5, 1.15, 0.1, 0, 0, 0, 0.6, 0.4, 0.5), c: WHITE });
  for (const x of [-0.5, 0.5]) body.push({ g: BOX, m: mat(x, 1.1, -0.9, 0, 0, 0, 0.6, 0.35, 0.6), c: 0xe8e0d0 });
  body.push({ g: BOX, m: mat(0, 1.05, -2.6, 0, 0, 0, 2.0, 0.3, 0.9), c: 0xe8e0d0 });
  body.push({ g: BOX, m: mat(0, 0.9, -3.75, 0, 0, 0, 0.45, 1.0, 0.5), c: BLACK }); body.push({ g: BOX, m: mat(0, 0.2, -3.85, 0, 0, 0, 0.15, 0.8, 0.2), c: BLACK });
  lifelines(body, hg, 0.72, 0.96, 0.35);
  glow.push({ g: SPH, m: mat(0, 1.9, -3.2, 0, 0, 0, 0.05, 0.05, 0.05), c: 0xffffff, k: 2.4 }); rod(body, [0, 1.0, -3.2], [0, 1.9, -3.2], 0.02, STEEL);
  return { body: mergeParts(body), glow: mergeParts(glow), L: 7 };
}
// ---------------------------------------------------------------- river shuttle (≈ 24 m): two decks, wheelhouse, flag, life rings
export function shuttleKit() {
  const body = [], glow = []; const hg = hullGeo(24, 7, 1.6, { hull: 0x1a3a6a, stripe: 0xf0f0f0, deck: 0x8a8a90, stern: 0.9, stripeTop: 0.75 }); body.push({ g: hg, c: null });
  body.push({ g: BOX, m: mat(0, 2.8, -1.5, 0, 0, 0, 6.2, 2.4, 15), c: WHITE });
  for (const sd of [-1, 1]) { body.push({ g: BOX, m: mat(sd * 3.11, 3.0, -1.5, 0, 0, 0, 0.04, 1.1, 14), c: GLASS }); for (let i = 0; i < 9; i++) glow.push({ g: BOX, m: mat(sd * 3.13, 3.0, -8 + i * 1.62, 0, 0, 0, 0.02, 0.85, 1.3), c: 0xffe0b0, k: 1.5 }); }
  body.push({ g: BOX, m: mat(0, 4.05, -1.5, 0, 0, 0, 6.6, 0.12, 16), c: OFF });
  for (const sd of [-1, 1]) { rod(body, [sd * 3.2, 4.1, -9.4], [sd * 3.2, 5.1, -9.4], 0.04, STEEL); rod(body, [sd * 3.2, 5.1, -9.4], [sd * 3.2, 5.1, 6.4], 0.04, STEEL); for (let z = -9.4; z <= 6.4; z += 1.6) rod(body, [sd * 3.2, 4.1, z], [sd * 3.2, 5.1, z], 0.025, STEEL);
    for (let i = 0; i < 3; i++) body.push({ g: TOR, m: mat(sd * 3.2, 4.6, -6 + i * 5, 0, PI / 2, 0, 0.35, 0.35, 1.8), c: 0xf07020 }); }
  for (let i = 0; i < 5; i++) for (const x of [-1.6, 1.6]) body.push({ g: BOX, m: mat(x, 4.4, -8 + i * 2.6, 0, 0, 0, 1.8, 0.45, 0.5), c: 0x5a3a24 });
  body.push({ g: BOX, m: mat(0, 5.0, 4.6, 0, 0, 0, 3.4, 1.8, 2.8), c: WHITE }); body.push({ g: BOX, m: mat(0, 5.35, 6.0, -0.3, 0, 0, 3.2, 0.7, 0.06), c: GLASS }); glow.push({ g: BOX, m: mat(0, 5.35, 6.04, -0.3, 0, 0, 3.0, 0.5, 0.03), c: 0xa0d0ff, k: 1.1 });
  rod(body, [0, 5.9, 4.6], [0, 9.5, 4.6], 0.06, STEEL); body.push({ g: BOX, m: mat(0.55, 9.1, 4.6, 0, 0, 0, 1.0, 0.6, 0.02), c: 0xd8202a }); body.push({ g: BOX, m: mat(0.55, 9.1, 4.6, 0, 0, 0, 0.34, 0.6, 0.03), c: 0xffffff });
  glow.push({ g: SPH, m: mat(0, 9.6, 4.6, 0, 0, 0, 0.1, 0.1, 0.1), c: 0xffffff, k: 2.6 }, { g: SPH, m: mat(-1.75, 5.5, 5.6, 0, 0, 0, 0.08, 0.08, 0.08), c: 0x40ff60, k: 2.4 }, { g: SPH, m: mat(1.75, 5.5, 5.6, 0, 0, 0, 0.08, 0.08, 0.08), c: 0xff3030, k: 2.4 });
  return { body: mergeParts(body), glow: mergeParts(glow), L: 24 };
}

let KITS = null;
export function boatKits() { if (!KITS) KITS = { yacht: yacht(), yacht2: yacht(), sail: sailboat(), sail2: sailboat(), run: runabout() }; return KITS; }

// ---------------------------------------------------------------- real boat models (Kenney Watercraft Kit, CC0: assets/boats/)
// kit kind -> Kenney models it can become; each model is merged, centred, bow toward +Z, and sunk to a waterline
export const KENNEY_BOATS = { run: ['boat-speed-a', 'boat-speed-b', 'boat-speed-c', 'boat-speed-e', 'boat-speed-f', 'boat-speed-h'],
  yacht: ['boat-speed-d', 'boat-speed-g', 'boat-speed-i', 'boat-speed-j', 'boat-fishing-small'], sail: ['boat-sail-a', 'boat-sail-b'] };
export const kenneyGroup = kind => kind.startsWith('sail') ? 'sail' : kind === 'run' ? 'run' : 'yacht';
let KB = null;
// the cabin windows: triangles textured with the kit's light glass blue, lifted a hair off the hull so they can glow on their own
function windowGlow(geo, map) {
  const img = map && map.image; if (!img) return null;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const D = g.getImageData(0, 0, c.width, c.height).data;
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, out = [];
  for (let t = 0; t < P.count; t += 3) {
    const u = (U.getX(t) + U.getX(t + 1) + U.getX(t + 2)) / 3, v = (U.getY(t) + U.getY(t + 1) + U.getY(t + 2)) / 3;
    const x = Math.min(c.width - 1, Math.max(0, Math.floor(u * c.width))), y = Math.min(c.height - 1, Math.max(0, Math.floor(v * c.height))), o = (y * c.width + x) * 4;
    const r = D[o], gg = D[o + 1], bl = D[o + 2];
    if (!(bl > 235 && gg > 200 && r > 165 && r < 215 && bl - r > 30)) continue;
    for (let k = 0; k < 3; k++) out.push(P.getX(t + k) + N.getX(t + k) * 0.015, P.getY(t + k) + N.getY(t + k) * 0.015, P.getZ(t + k) + N.getZ(t + k) * 0.015);
  }
  if (!out.length) return null;
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return ge;
}
const WINDOW_LIT = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 1.0, 0.56) });
export function loadKenneyBoats() {
  if (KB) return KB; const ld = new GLTFLoader(); const names = [...new Set(Object.values(KENNEY_BOATS).flat())];
  KB = Promise.all(names.map(async n => { try { const g = await ld.loadAsync('assets/boats/' + n + '.glb'); g.scene.updateMatrixWorld(true); const geos = []; let map = null;
      g.scene.traverse(o => { if (!o.isMesh) return; const ge = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(ge.attributes)) if (!['position', 'normal', 'uv'].includes(k)) ge.deleteAttribute(k); geos.push(ge.index ? ge.toNonIndexed() : ge); map = map || o.material.map; });
      const geo = mergeGeometries(geos); geo.computeBoundingBox(); const b = geo.boundingBox;
      geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y - 0.28, -(b.min.z + b.max.z) / 2);/* about a quarter of the hull below the waterline */
      if (map) map.colorSpace = THREE.SRGBColorSpace;
      return [n, { geo, glow: windowGlow(geo, map), L: b.max.z - b.min.z, mat: new THREE.MeshLambertMaterial({ map, color: new THREE.Color(1.15, 1.15, 1.15), emissive: 0x0a0b10 }) }];
    } catch (e) { console.warn('[boats] could not load', n, e); return null; } }))
    .then(L => { const o = Object.fromEntries(L.filter(Boolean)); console.info('[boats] real boat models:', Object.keys(o).length); return Object.keys(o).length ? o : null; });
  return KB;
}
const hash01 = (x, z) => { const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h); };
export const windowLit = () => WINDOW_LIT;
export function kenneyFor(kind, x, z, K) { const L = KENNEY_BOATS[kenneyGroup(kind)].filter(n => K[n]); return L.length ? L[Math.floor(hash01(x, z) * L.length)] : null; }

// instanced placement helper: collects transforms per kit, then builds body + (lit subset) glow meshes
export class BoatFleet {
  constructor() { this.list = {}; }
  add(kind, x, y, z, ry, len, lit) { (this.list[kind] = this.list[kind] || []).push({ x, y, z, ry, s: len / boatKits()[kind].L, lit }); }
  build(scene) { const K = boatKits(); const bodyM = new THREE.MeshLambertMaterial({ vertexColors: true }), glowM = new THREE.MeshBasicMaterial({ vertexColors: true });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
    for (const [kind, arr] of Object.entries(this.list)) { const kit = K[kind];
      const b = new THREE.InstancedMesh(kit.body, bodyM, arr.length); arr.forEach((o, i) => { m4.compose(new V3(o.x, o.y, o.z), q.setFromAxisAngle(up, o.ry), new V3(o.s, o.s, o.s)); b.setMatrixAt(i, m4); }); b.computeBoundingSphere(); scene.add(b);
      const lit = arr.filter(o => o.lit); let g = null; if (lit.length) { g = new THREE.InstancedMesh(kit.glow, glowM, lit.length); lit.forEach((o, i) => { m4.compose(new V3(o.x, o.y, o.z), q.setFromAxisAngle(up, o.ry), new V3(o.s, o.s, o.s)); g.setMatrixAt(i, m4); }); g.computeBoundingSphere(); scene.add(g); }
      this.meshes = (this.meshes || []).concat([b, g].filter(Boolean)); }
    // swap in the real Kenney boats once they load (the built ones stay if they don't)
    loadKenneyBoats().then(KB => { if (!KB) return; const by = {};
      for (const [kind, arr] of Object.entries(this.list)) for (const o of arr) { const n = kenneyFor(kind, o.x, o.z, KB); if (!n) continue; (by[n] = by[n] || []).push({ ...o, len: o.s * K[kind].L }); }
      for (const [n, arr] of Object.entries(by)) { const k = KB[n]; const im = new THREE.InstancedMesh(k.geo, k.mat, arr.length);
        arr.forEach((o, i) => { const sc = o.len / k.L; m4.compose(new V3(o.x, o.y, o.z), q.setFromAxisAngle(up, o.ry), new V3(sc, sc, sc)); im.setMatrixAt(i, m4); }); im.computeBoundingSphere(); scene.add(im);
        const lit = arr.filter(o => o.lit); if (k.glow && lit.length) { const gm = new THREE.InstancedMesh(k.glow, WINDOW_LIT, lit.length);
          lit.forEach((o, i) => { const sc = o.len / k.L; m4.compose(new V3(o.x, o.y, o.z), q.setFromAxisAngle(up, o.ry), new V3(sc, sc, sc)); gm.setMatrixAt(i, m4); }); gm.computeBoundingSphere(); scene.add(gm); } }
      for (const m of this.meshes) m.visible = false; }); }
}
