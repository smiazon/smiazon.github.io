// The island: how high, what kind of ground, and where a foot can go. One metre is one unit, x east, z south, the middle is 0, 0.
import * as THREE from 'three';
import { RAMP } from '../gfx/glyph.js';
export const N = 400, HALF = N / 2, NK = 800, SEA = 0;
export const K = { SEA: 0, GRASS: 1, PATH: 2, COBBLE: 3, SAND: 4, ROAD: 5, WALK: 6, WOOD: 7, STONE: 8, DIRT: 9, NULL: 10, HEAP: 11, ROCK: 12, CARPET: 13, DISCO: 14, TILE: 15 };
// ramp, colour, second colour, size, how untidy the rows are
export const KINDS = [
  ['WATER', '#3f6fd0', '#37b4d6', 1.15, 0], ['GRASS', '#6f9a5c', '#8fae62', 1.5, 1], ['PATH', '#b4aedb', '#dcb6cf', 1, 0], ['COBBLE', '#aaa8d2', '#d8b2c0', 1.05, 0], ['SAND', '#ecd3a0', '#f2b48c', 1, 0.25], ['ROAD', '#a2a4dc', '#8c9ad4', 1.05, 0], ['TILE', '#c4bee8', '#e0c4e4', 1, 0], ['FLOOR', '#c48c58', '#a8703f', 1, 0],
  ['FLOOR', '#9aa2c0', '#8088ac', 1, 0], ['DIRT', '#b07f5c', '#8f6248', 1.1, 0.5], ['NULL', '#6d55ae', '#3f7fa6', 1, 0], ['GRASS', '#3f8c74', '#5aa86c', 1.6, 1], ['ROCK', '#8f90a8', '#a89a9c', 1.1, 0.4], ['CLOTH', '#c43c50', '#e0584a', 1, 0], ['TILE', '#ff5ab4', '#4ac8ff', 1.2, 0], ['TILE', '#e8e4f4', '#9fd8e0', 1, 0],
];
const HT = new Float32Array((N + 1) * (N + 1)), KD = new Uint8Array(NK * NK), NAV = new Uint8Array(NK * NK); // NAV: 1 a wall, 2 water, 4 too steep
export { KD, NAV };
let seed = 7; const srnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const P = new Uint8Array(512); { const a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = srnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
export const noise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), f = x - xi, g = z - zi, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => P[P[a & 255] + (b & 255)] / 255; return (h(xi, zi) * (1 - u) + h(xi + 1, zi) * u) * (1 - v) + (h(xi, zi + 1) * (1 - u) + h(xi + 1, zi + 1) * u) * v; };
export const fbm = (x, z, o = 4) => { let a = 0.5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, z); n += a; x = x * 2.03 + 17; z = z * 2.03 + 9; a *= 0.5; } return s / n; };
export const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; const mix = (a, b, t) => a + (b - a) * t;
export const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
/** two worlds on one map, the sea between them. 1: the real one, 0: the other */
export const BX = 25, BZ = 10, side = (x, z) => (x > BX && z > BZ ? 1 : 0);
/** the places. r: how far the name counts */
export const PLACES = [{ id: 'main', name: 'MAIN', sub: 'population 41', x: -45, z: 45, r: 52, h: 5 }, { id: 'heap', name: 'THE HEAP', sub: 'everything grows here', x: -125, z: -40, r: 62 }, { id: 'stack', name: 'THE STACK', sub: 'last in, first out', x: 118, z: -78, r: 58 }, { id: 'cache', name: 'PORT CITY', sub: 'rent is due', x: 98, z: 82, r: 78, h: 3 }, { id: 'null', name: 'NULL', sub: 'nothing lives here', x: -5, z: -148, r: 62 }, { id: 'stream', name: 'THE STREAM', sub: 'always moving', x: -60, z: -22, r: 24 }];
export const RIVER = [[150, -128], [122, -112], [92, -96], [62, -74], [40, -46], [12, -28], [-22, -20], [-58, -24], [-92, -6], [-112, 20], [-138, 38], [-172, 48], [-215, 52]];
export const PATHS = [ // width, kind, points
  [4.6, K.PATH, [-45, 45], [-45, 20], [-44, -2], [-46, -22], [-52, -44], [-60, -70], [-44, -96], [-20, -112], [-6, -128]], [3.6, K.PATH, [-45, 36], [-76, 30], [-96, 12], [-106, -14], [-122, -36], [-118, -62], [-100, -80], [-62, -72]], [5, K.PATH, [-40, 50], [-16, 54], [6, 52], [9, 53]],
  [3.6, K.PATH, [-10, 52], [8, 30], [14, 2], [36, -20], [64, -34], [86, -52], [104, -66]], [3, K.PATH, [-58, 70], [-64, 92], [-54, 112], [-60, 136], [-72, 152]], [3, K.DIRT, [104, -66], [122, -72], [134, -88], [120, -100], [104, -92], [112, -80]], [3, K.PATH, [107, -9], [104, -36], [104, -66]],
];
const seg = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = cl(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return [Math.hypot(px - ax - dx * t, pz - az - dz * t), t]; };
export const lineD = (x, z, L, from = 0) => { let d = 1e9; for (let i = from; i < L.length - 1; i++) { const q = seg(x, z, L[i][0], L[i][1], L[i + 1][0], L[i + 1][1])[0]; if (q < d) d = q; } return d; };
export const CITY = { x0: 38, x1: 158, z0: 24, z1: 146, streets: { x: [44, 84, 124, 154], z: [30, 62, 94, 126] }, w: 9 }; // streets run along these lines
const inCity = (x, z, m = 0) => x > CITY.x0 - m && x < CITY.x1 + m && z > CITY.z0 - m && z < CITY.z1 + m;
function rawH(x, z) {
  const wx = x + (fbm(x * 0.012 + 4, z * 0.012, 3) - 0.5) * 60, wz = z + (fbm(x * 0.012, z * 0.012 + 40, 3) - 0.5) * 60, e = Math.pow(Math.pow(Math.abs(wx) / 184, 3) + Math.pow(Math.abs(wz) / 178, 3), 1 / 3), land = 1 - sm(0.86, 1.03, e); let h = -5 + land * (9.5 + fbm(x * 0.02, z * 0.02) * 5 - 2);
  const dh = Math.hypot(x + 125, z + 45); h += (1 - sm(20, 74, dh)) * fbm(x * 0.05 + 7, z * 0.05, 3) * 9 * land; // the heap: hills
  const ds = Math.hypot((x - 124) * 0.95, z + 92); { const t = (1 - sm(8, 60, ds)) * 26 + fbm(x * 0.07, z * 0.07, 2) * 3; const st = Math.floor(t / 4) * 4 + sm(0.72, 1, (t / 4) % 1) * 4; h += st * land * (1 - sm(50, 66, ds)); } // the stack: terraces
  const dn = Math.hypot(x + 5, (z + 150) * 1.1); { const w = (1 - sm(42, 66, dn)) * land; h = mix(h, 7 + fbm(x * 0.09, z * 0.09, 3) * 3.4 - 1.5, w); const a = Math.hypot(x + 5, z + 158); h = mix(h, 6.2, (1 - sm(23, 29, a)) * w); h += Math.exp(-((a - 30) ** 2) / 14) * 4.6 * w * sm(0.1, 0.45, Math.abs(Math.atan2(x + 5, z + 158)) - 0.12); } // null: a bowl with one way in
  const dm = Math.hypot(x + 45, z - 45); h = mix(h, 5, 1 - sm(40, 62, dm)); // main lies flat
  const cx = Math.max(CITY.x0 - x, 0, x - CITY.x1), cz = Math.max(CITY.z0 - z, 0, z - CITY.z1), dc = Math.hypot(cx, cz); if (dc < 26) h = mix(h, 3, 1 - sm(3, 26, dc)); // the city: flat, then the beach
  if (z > CITY.z1 - 2 && x > 20 && x < 186) { const t = sm(CITY.z1 + 2, CITY.z1 + 34, z), b = sm(20, 40, x) * (1 - sm(172, 186, x)); h = mix(h, 2.6 - t * 5.4, b); } if (x > CITY.x1 && z > 10 && z < 190) h = mix(h, 2.7 - sm(CITY.x1 + 4, CITY.x1 + 30, x) * 5.6, sm(10, 30, z)); // and the sea between the worlds
  { const d = side(x, z) ? Math.min(x - BX, z - BZ) : Math.hypot(Math.max(BX - x, 0), Math.max(BZ - z, 0)); h = mix(Math.min(h, -4), h, sm(4, 13, d)); }
  return h;
}
export function buildMap() {
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) HT[j * (N + 1) + i] = rawH(i - HALF, j - HALF);
  // the river cuts, the paths smooth
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = i - HALF, z = j - HALF, k = j * (N + 1) + i; let d = lineD(x, z, RIVER); d += (noise(x * 0.2, z * 0.2) - 0.5) * 2.4; if (d < 15 && !inCity(x, z, 6)) { const bed = -1.5, t = sm(4.2, 13, d); HT[k] = Math.min(HT[k], mix(bed, Math.max(HT[k], 1.2), t)); } }
  for (const [w, , ...L] of PATHS) for (let s = 0; s < L.length - 1; s++) { const [ax, az] = L[s], [bx, bz] = L[s + 1], len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len); for (let q = 0; q <= n; q++) { const x = mix(ax, bx, q / n), z = mix(az, bz, q / n), h = Math.max(1.1, groundRaw(x, z)); for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) { const i = Math.round(x + HALF) + dx, j = Math.round(z + HALF) + dz; if (i < 0 || j < 0 || i > N || j > N) continue; const d = Math.hypot(i - HALF - x, j - HALF - z), t = 1 - sm(w * 0.5, 5.4, d), k = j * (N + 1) + i; HT[k] += (h - HT[k]) * t * 0.35; } } }
  for (let j = 0; j < NK; j++) for (let i = 0; i < NK; i++) { const x = (i + 0.5) / 2 - HALF, z = (j + 0.5) / 2 - HALF; KD[j * NK + i] = kindAt0(x, z); }
}
const groundRaw = (x, z) => { const fx = cl(x + HALF, 0, N - 0.001), fz = cl(z + HALF, 0, N - 0.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = j * (N + 1) + i; return (HT[a] * (1 - u) + HT[a + 1] * u) * (1 - v) + (HT[a + N + 1] * (1 - u) + HT[a + N + 2] * u) * v; };
export const H = groundRaw;
/** where feet stand: a boat, a bridge, or the ground */
export const DECKS = []; export const height = (x, z) => { let h = groundRaw(x, z); for (const d of DECKS) { const c = (x - d.x) * d.c + (z - d.z) * d.s, s = -(x - d.x) * d.s + (z - d.z) * d.c; if (Math.abs(c) < d.hx && Math.abs(s) < d.hz) h = Math.max(h, d.y + d.arch * (1 - (c / d.hx) ** 2)); } return h; };
function kindAt0(x, z) {
  const h = groundRaw(x, z), n = noise(x * 0.35, z * 0.35) * 0.6 + noise(x * 1.1, z * 1.1) * 0.4; if (h < 0.05) return K.SAND;
  if (inCity(x, z, 0)) { const S = CITY.streets, w = CITY.w / 2; let r = false, s = false; for (const a of S.x) { const d = Math.abs(x - a); if (d < w) r = true; else if (d < w + 3) s = true; } for (const a of S.z) { const d = Math.abs(z - a); if (d < w) r = true; else if (d < w + 3) s = true; } return r ? K.ROAD : s ? K.WALK : K.WALK; }
  if (h < 1.15 + n * 0.5 || (z > CITY.z1 && x > 28 && h < 2.75) || (x > CITY.x1 && z > 16 && h < 2.75)) return K.SAND;
  for (const [w, k, ...L] of PATHS) if (lineD(x, z, L) < w * 0.5 + (n - 0.5) * 1.3) return k;
  if (Math.hypot(x + 45, z - 45) < 15.5 + (n - 0.5) * 1.6) return K.COBBLE; if (Math.hypot(x + 5, (z + 150) * 1.1) < 56 + (n - 0.5) * 16) return K.NULL;
  const e = 1.2, sl = Math.hypot(groundRaw(x + e, z) - groundRaw(x - e, z), groundRaw(x, z + e) - groundRaw(x, z - e)) / (2 * e); if (sl > 0.75 || Math.hypot(x - 124, z + 92) < 46 + n * 10) return sl > 0.6 || n > 0.42 ? K.ROCK : K.GRASS;
  return Math.hypot(x + 125, z + 45) < 62 + n * 10 ? K.HEAP : K.GRASS;
}
export const kind = (x, z) => { const i = (x + HALF) * 2 | 0, j = (z + HALF) * 2 | 0; return i < 0 || j < 0 || i >= NK || j >= NK ? 0 : groundRaw(x, z) < SEA - 0.02 ? K.SEA : KD[j * NK + i]; };
/** paint the ground. f(x, z) false leaves it */
export function paint(x0, z0, x1, z1, k, f) { for (let j = Math.max(0, Math.round((z0 + HALF) * 2)); j < Math.min(NK, Math.round((z1 + HALF) * 2)); j++) for (let i = Math.max(0, Math.round((x0 + HALF) * 2)); i < Math.min(NK, Math.round((x1 + HALF) * 2)); i++) { const x = (i + 0.5) / 2 - HALF, z = (j + 0.5) / 2 - HALF; if (!f || f(x, z)) KD[j * NK + i] = k; } }
export function flat(x0, z0, x1, z1, h, soft = 3) { for (let j = Math.max(0, Math.floor(z0 - soft + HALF)); j <= Math.min(N, Math.ceil(z1 + soft + HALF)); j++) for (let i = Math.max(0, Math.floor(x0 - soft + HALF)); i <= Math.min(N, Math.ceil(x1 + soft + HALF)); i++) { const x = i - HALF, z = j - HALF, d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), k = j * (N + 1) + i; HT[k] = mix(h, HT[k], sm(0.5, soft, d)); } }
/** a wall for feet, in metres */
export function block(x0, z0, x1, z1, v = 1) { for (let j = Math.max(0, Math.round((z0 + HALF) * 2)); j < Math.min(NK, Math.max(Math.round((z1 + HALF) * 2), Math.round((z0 + HALF) * 2) + 1)); j++) for (let i = Math.max(0, Math.round((x0 + HALF) * 2)); i < Math.min(NK, Math.max(Math.round((x1 + HALF) * 2), Math.round((x0 + HALF) * 2) + 1)); i++) { if (v) NAV[j * NK + i] |= v; else NAV[j * NK + i] = 0; } }
export function blockDisc(x, z, r, v = 1) { for (let j = Math.floor((z - r + HALF) * 2); j <= (z + r + HALF) * 2; j++) for (let i = Math.floor((x - r + HALF) * 2); i <= (x + r + HALF) * 2; i++) if (Math.hypot((i + 0.5) / 2 - HALF - x, (j + 0.5) / 2 - HALF - z) < r && i >= 0 && j >= 0 && i < NK && j < NK) { if (v) NAV[j * NK + i] |= v; else NAV[j * NK + i] &= ~1; } }
export const solid = (x, z) => { const i = Math.floor((x + HALF) * 2), j = Math.floor((z + HALF) * 2); return i < 0 || j < 0 || i >= NK || j >= NK ? 1 : NAV[j * NK + i]; };
/** after everything stands: water and cliffs stop feet too */
export function finishNav() { for (let j = 0; j < NK; j++) for (let i = 0; i < NK; i++) { const x = (i + 0.5) / 2 - HALF, z = (j + 0.5) / 2 - HALF, h = height(x, z); if (h < -0.42) NAV[j * NK + i] |= 2; else { const s = Math.max(Math.abs(height(x + 0.5, z) - h), Math.abs(height(x - 0.5, z) - h), Math.abs(height(x, z + 0.5) - h), Math.abs(height(x, z - 0.5) - h)); if (s > 0.8) NAV[j * NK + i] |= 4; } } }
/** a way over the half metre squares. Returns [[x, z], ...] or null */
const G = new Float32Array(NK * NK), CAME = new Int32Array(NK * NK), SEEN = new Uint32Array(NK * NK); let run = 0; const HE = new Int32Array(120000), HF = new Float32Array(120000);
export function route(x0, z0, x1, z1, max = 26000) {
  const c = (v) => cl(Math.floor((v + HALF) * 2), 1, NK - 2); let sx = c(x0), sz = c(z0), tx = c(x1), tz = c(z1); if (NAV[tz * NK + tx]) { let b = null, bd = 99; for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) { const i = tx + dx, j = tz + dz; if (i < 1 || j < 1 || i >= NK - 1 || j >= NK - 1 || NAV[j * NK + i]) continue; const d = Math.hypot(dx, dz) + Math.hypot(i - sx, j - sz) * 0.02; if (d < bd) { bd = d; b = [i, j]; } } if (!b) return null; [tx, tz] = b; }
  if (NAV[sz * NK + sx]) { let bd = 99, b = null; for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) { const i = sx + dx, j = sz + dz; if (i < 1 || j < 1 || i >= NK - 1 || j >= NK - 1 || NAV[j * NK + i]) continue; const d = Math.hypot(dx, dz); if (d < bd) { bd = d; b = [i, j]; } } if (!b) return null; [sx, sz] = b; }
  run++; let n = 0; const T = tz * NK + tx, S = sz * NK + sx, hh = (k) => { const dx = Math.abs((k % NK) - tx), dz = Math.abs((k / NK | 0) - tz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); }; const push = (k, f) => { let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (HF[p] <= f) break; HF[i] = HF[p]; HE[i] = HE[p]; i = p; } HF[i] = f; HE[i] = k; }; const pop = () => { const r = HE[0], f = HF[--n], k = HE[n]; let i = 0; for (;;) { let q = i * 2 + 1; if (q >= n) break; if (q + 1 < n && HF[q + 1] < HF[q]) q++; if (HF[q] >= f) break; HF[i] = HF[q]; HE[i] = HE[q]; i = q; } HF[i] = f; HE[i] = k; return r; };
  G[S] = 0; SEEN[S] = run; CAME[S] = -1; push(S, hh(S)); let it = 0, best = S, bh = hh(S), ok = false; while (n && it++ < max) { const k = pop(); if (k === T) { ok = true; best = T; break; } const h = hh(k); if (h < bh) { bh = h; best = k; } for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const q = k + dz * NK + dx; if (q < 0 || q >= NK * NK || NAV[q]) continue; if (dx && dz && (NAV[k + dx] || NAV[k + dz * NK])) continue; const near = NAV[q + 1] || NAV[q - 1] || NAV[q + NK] || NAV[q - NK] ? 0.7 : 0, g = G[k] + (dx && dz ? 1.414 : 1) + near; if (SEEN[q] === run && G[q] <= g) continue; SEEN[q] = run; G[q] = g; CAME[q] = k; if (n < 119990) push(q, g + hh(q) * 1.02); } }
  const out = []; for (let k = best; k >= 0; k = CAME[k]) out.push([((k % NK) + 0.5) / 2 - HALF, ((k / NK | 0) + 0.5) / 2 - HALF]); out.reverse(); // pull it straight
  const L = [out[0]]; let i = 0; while (i < out.length - 1) { let j = Math.min(out.length - 1, i + 60); while (j > i + 1 && !sees(out[i], out[j])) j--; L.push(out[j]); i = j; } L.shift(); L.ok = ok; return L;
}
export function sees(a, b, r = 0.32) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.25), ux = (b[0] - a[0]) / (d || 1) * r, uz = (b[1] - a[1]) / (d || 1) * r; for (let i = 0; i <= n; i++) { const x = mix(a[0], b[0], i / n), z = mix(a[1], b[1], i / n); if (solid(x - uz, z + ux) || solid(x + uz, z - ux)) return false; } return true; }
export const placeAt = (x, z) => { let b = null, bd = 1; for (const p of PLACES) { const d = Math.hypot(x - p.x, z - p.z) / p.r; if (d < bd) { bd = d; b = p; } } return b; };
let texH, texK; export function mapTextures() { const h = new Uint16Array((N + 1) * (N + 1)); for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(HT[i]); texH = new THREE.DataTexture(h, N + 1, N + 1, THREE.RedFormat, THREE.HalfFloatType); texH.minFilter = texH.magFilter = THREE.LinearFilter; texH.needsUpdate = true; texK = new THREE.DataTexture(KD, NK, NK, THREE.RedIntegerFormat, THREE.UnsignedByteType); texK.internalFormat = 'R8UI'; texK.needsUpdate = true; return { texH, texK }; }
export const kindUniforms = () => ({ uKA: { value: KINDS.map((k) => new THREE.Color(k[1])) }, uKB: { value: KINDS.map((k) => new THREE.Color(k[2])) }, uKR: { value: new Int32Array(KINDS.map((k) => RAMP[k[0]])) }, uKS: { value: KINDS.map((k) => new THREE.Vector2(k[3], k[4])) } });
