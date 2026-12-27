// ============================================================================
//  Boats: lofted hulls (flared bow, sheer, boot stripe, antifouling) and detailed kits
//  — motor yachts, sailboats, runabouts, the river shuttle — shared by the marinas,
//  the river and the Grand Quai cruise ship. Local frame: bow toward +Z, beam along X,
//  waterline at y = 0. Each kit gives a body geometry (vertex colours) and a glow
//  geometry (cabin windows and navigation lights, drawn unlit so they bloom at night).
// ============================================================================
import { THREE, PI, TAU, mat } from './core.js';
import { kits as fineKits, shuttle as fineShuttle, VARIANTS } from './boatkits.js';/* (2026-12-25, the owner: "update the low rez boats") */
import { twin } from './pbr.js';/* (2026-12-23, Step 2 realism, the owner: "Materials: real roughness and normal maps": the boats' hulls in Human vision, pbr.js) */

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

/* the river shuttle */
export const shuttleKit = () => fineShuttle();

let KITS = null;
export function boatKits() { if (!KITS) KITS = fineKits(); return KITS; }

const hash01 = (x, z) => { const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h); };
/* which boat a berth has: by its place, the same every time */
export const variantFor = (kind, x, z) => { const L = VARIANTS[kind] || [kind]; return L[Math.floor(hash01(x, z) * L.length)]; };

// instanced placement helper: collects transforms per kit, then builds body + (lit subset) glow meshes
export class BoatFleet {
  constructor() { this.list = {}; if (typeof window !== 'undefined') window.__fleet = this; }
  add(kind, x, y, z, ry, len, lit) { kind = variantFor(kind, x, z); (this.list[kind] = this.list[kind] || []).push({ x, y, z, ry, s: len / boatKits()[kind].L, lit }); }
  build(scene) { const K = boatKits(); const bodyM = new THREE.MeshLambertMaterial({ vertexColors: true }), glowM = new THREE.MeshBasicMaterial({ vertexColors: true }); twin(bodyM, { rough: 0.55, metal: 0.05 });/* (2026-12-23, Step 2 realism: painted hulls, pbr.js) */
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
    for (const [kind, arr] of Object.entries(this.list)) { const kit = K[kind];
      const b = new THREE.InstancedMesh(kit.body, bodyM, arr.length); arr.forEach((o, i) => { m4.compose(new V3(o.x, o.y, o.z), q.setFromAxisAngle(up, o.ry), new V3(o.s, o.s, o.s)); b.setMatrixAt(i, m4); }); b.computeBoundingSphere(); scene.add(b);
      const lit = arr.filter(o => o.lit); let g = null; if (lit.length) { g = new THREE.InstancedMesh(kit.glow, glowM, lit.length); lit.forEach((o, i) => { m4.compose(new V3(o.x, o.y, o.z), q.setFromAxisAngle(up, o.ry), new V3(o.s, o.s, o.s)); g.setMatrixAt(i, m4); }); g.computeBoundingSphere(); scene.add(g); }
      this.meshes = (this.meshes || []).concat([b, g].filter(Boolean)); }
  }
}
