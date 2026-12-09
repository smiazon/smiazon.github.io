// ============================================================================
//  The Deep End's sets (g_pool.js): four liminal mazes, each one merged geometry under a grid of ceiling lights. A maze is n×n cells
//  of CS metres inside a ring of RING cells of the same tiled maze that can't be reached (it only makes the hall look endless); the
//  exit is a lit doorway in the maze's north side. Cells are deck (dry tile), shallow (shin-deep water) or deep (swim).
//  buildMaze(L) the plan (walls, cells, start, exit), buildWorld(S, L, M) the scene for it (one tiled mesh, lights, water, balls,
//  ladders, the exit), plus the plan's helpers for the game: floorAt, wallTop, collide, los, bfs.
// ============================================================================
import { THREE, LP, psGlowTex, psFree } from './ps1.js';

export const CS = 3.4, T = .34, RING = 3, FY = [.06, -.42, -1.7], SWIM = -1.15;
// the mazes: size, seed, walls, the hall's light and haze, the tile colours, the share of deck / shallow / deep, the dog's pace
export const LEVELS = [
  { id: 'pool', name: 'The pool', n: 9, seed: 31, wallH: 1.0, ceil: 6.6, fog: 0xb4babd, sky: 0xc0c6c8, fogN: 1.5, fogF: 25, hemi: [0xf4f8ff, 0x90a4a8], hemiI: 2.7,
    wall: 0xf4f4f0, top: 0xffffff, floor: 0xcfe8ea, deck: 0xecece8, deep: 0x5e9eaa, ceilC: 0xa8acae, hall: 0xe4e6e4, water: 0x9cbcc2, wA: .5, mix: [.3, .5, .2],
    balls: 12, lights: { sp: 2.3, sz: [.95, .95], col: 2.3, dead: .02, flick: .01 }, dog: 1, sight: 34, bloom: .55, exp: .95, room: 420, outs: 0, peek: 45, howl: 30 },
  { id: 'locker', name: 'Locker room', n: 10, seed: 77, wallH: 2.6, lockers: true, ceil: 6.4, fog: 0x0e1210, sky: 0x0e1210, fogN: 1, fogF: 18, hemi: [0xc0dccc, 0x141e1a], hemiI: .9,
    wall: 0x8c9e92, top: 0x6c7c72, floor: 0xb8c8c0, deck: 0xb8c8c0, deep: 0x4a6a64, ceilC: 0x4a524e, hall: 0x7a8a80, water: 0x40605a, wA: .62, mix: [0, 1, 0],
    balls: 3, lights: { sp: 3.4, sz: [2.4, .18], col: 2.1, dead: .45, flick: .3 }, dog: 1.07, sight: 28, bloom: .75, exp: .95, room: 300, outs: 34, peek: 30, howl: 24 },
  { id: 'slide', name: 'Slide hall', n: 11, seed: 123, wallH: 1.35, ceil: 9, fog: 0x3a3840, sky: 0x2c2a32, fogN: .5, fogF: 12, hemi: [0xd8d0e0, 0x404858], hemiI: 1.3,
    wall: 0xc8e4ea, top: 0xf0fafc, floor: 0xb4dce4, deck: 0xe6eef0, deep: 0x5aa0b4, ceilC: 0xc8c4cc, hall: 0xd8e8ec, water: 0xa8ccd6, wA: .5, mix: [.55, .45, 0],
    balls: 10, slides: 6, lights: { sp: 3, sz: [1.2, 1.2], col: 2.2, dead: .4, flick: .2 }, dog: 1.09, sight: 24, bloom: .6, exp: .85, room: 520, outs: 20, peek: 22, howl: 18 },
  { id: 'drained', name: 'Drained pool', n: 12, seed: 501, wallH: 1.8, ceil: 7, night: true, fog: 0x010203, sky: 0x010102, fogN: .5, fogF: 7, hemi: [0x6070a0, 0x080a0e], hemiI: .16,
    wall: 0xb4b0a4, top: 0xc8c4b8, floor: 0x8e8a7e, deck: 0x8e8a7e, deep: 0x8e8a7e, ceilC: 0x24282c, hall: 0x6e6a60, water: null, wA: 0, mix: [1, 0, 0],
    balls: 5, lights: { sp: 3.4, sz: [1, 1], col: 1.5, dead: .96, flick: .6 }, dog: 1.2, sight: 20, bloom: .8, exp: 1, room: 260, outs: 11, peek: 16, howl: 14 } ];

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- the plan
// V[j*(N+1)+i]: a wall on the line x = i between cells (i-1, j) and (i, j); H[j*N+i]: on the line z = j between (i, j-1) and (i, j)
export function buildMaze(L) { const n = L.n, N = n + RING * 2, r = rng(L.seed), V = new Uint8Array((N + 1) * N).fill(1), H = new Uint8Array(N * (N + 1)).fill(1), ox = -N * CS / 2;
  const inn = (i, j) => i >= RING && i < RING + n && j >= RING && j < RING + n, ok = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
  const open = (i, j, di, dj) => { if (di === 1) V[j * (N + 1) + i + 1] = 0; else if (di === -1) V[j * (N + 1) + i] = 0; else if (dj === 1) H[(j + 1) * N + i] = 0; else H[j * N + i] = 0; };
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // a backtracker in each region (the maze, the ring), so the ring never joins the maze
  const seen = new Uint8Array(N * N); for (const s of [[RING + (n >> 1), RING + n - 1], [0, 0]]) { const reg = inn(s[0], s[1]), st = [s]; seen[s[1] * N + s[0]] = 1;
    while (st.length) { const [i, j] = st[st.length - 1], nb = D4.filter(([a, b]) => ok(i + a, j + b) && !seen[(j + b) * N + i + a] && inn(i + a, j + b) === reg);
      if (!nb.length) { st.pop(); continue; } const [a, b] = nb[(r() * nb.length) | 0]; open(i, j, a, b); seen[(j + b) * N + i + a] = 1; st.push([i + a, j + b]); } }
  // loops, so it can be run round
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (const [a, b] of [[1, 0], [0, 1]]) { if (!ok(i + a, j + b) || inn(i, j) !== inn(i + a, j + b)) continue; if (r() < (inn(i, j) ? .14 : .2)) open(i, j, a, b); }
  const start = [RING + (n >> 1), RING + n - 1], ex = RING + 1 + ((r() * (n - 2)) | 0), exit = [ex, RING - 1];
  H[RING * N + ex] = 0; V[(RING - 1) * (N + 1) + ex] = 1; V[(RING - 1) * (N + 1) + ex + 1] = 1; H[(RING - 1) * N + ex] = 1;
  // the water: a smoothed random field, cut at the level's shares
  const f = new Float32Array(N * N).map(() => r()), g = new Float32Array(N * N), type = new Uint8Array(N * N);
  for (let k = 0; k < 2; k++) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let s = f[j * N + i] * 2, c = 2; for (const [a, b] of D4) if (ok(i + a, j + b)) { s += f[(j + b) * N + i + a]; c++; } g[j * N + i] = s / c; } f.set(g); }
  const sorted = Array.from(f).sort((a, b) => a - b), q0 = sorted[Math.floor(L.mix[0] * (N * N - 1))], q1 = sorted[Math.floor((L.mix[0] + L.mix[1]) * (N * N - 1))];
  for (let k = 0; k < N * N; k++) type[k] = L.mix[0] >= 1 ? 0 : L.mix[1] >= 1 ? 1 : f[k] <= q0 ? 0 : f[k] <= q1 || L.mix[2] <= 0 ? 1 : 2;
  for (const [i, j] of [start, exit, [ex, RING]]) type[j * N + i] = 0;
  return { L, n, N, V, H, type, ox, start, exit, ex, inn, r, cx: i => ox + (i + .5) * CS }; }

// ---------------------------------------------------------------- the plan's helpers
export const cellOf = (M, x) => Math.floor((x - M.ox) / CS);
export function floorAt(M, x, z) { const i = cellOf(M, x), j = cellOf(M, z); if (i < 0 || j < 0 || i >= M.N || j >= M.N) return FY[0]; return FY[M.type[j * M.N + i]]; }
// the top of a wall under (x, z), or -9 (for the dog's feet, the sight lines and the camera)
export function wallTop(M, x, z) { const N = M.N, fx = (x - M.ox) / CS, fz = (z - M.ox) / CS, i = Math.round(fx), j = Math.round(fz), ci = Math.floor(fx), cj = Math.floor(fz), w = T / 2 / CS + .02, h = M.L.wallH;
  if (Math.abs(fx - i) < w && cj >= 0 && cj < N && i >= 0 && i <= N && M.V[cj * (N + 1) + i]) return h;
  if (Math.abs(fz - j) < w && ci >= 0 && ci < N && j >= 0 && j <= N && M.H[j * N + ci]) return h; return -9; }
// a body of radius r at (x, z) pushed out of the walls round its cell; writes o.x, o.z
export function collide(M, x, z, r, o) { const N = M.N, t2 = T / 2 + r; let i = cellOf(M, x), j = cellOf(M, z);
  i = Math.max(0, Math.min(N - 1, i)); j = Math.max(0, Math.min(N - 1, j)); const x0 = M.ox + i * CS, z0 = M.ox + j * CS;
  if (M.V[j * (N + 1) + i] && x < x0 + t2) x = x0 + t2; if (M.V[j * (N + 1) + i + 1] && x > x0 + CS - t2) x = x0 + CS - t2;
  if (M.H[j * N + i] && z < z0 + t2) z = z0 + t2; if (M.H[(j + 1) * N + i] && z > z0 + CS - t2) z = z0 + CS - t2;
  // the corners: a wall end poking into the cell
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const vi = i + a, vj = j + b; if (!post(M, vi, vj)) continue; const px = M.ox + vi * CS, pz = M.ox + vj * CS, dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
    if (d < t2 && d > 1e-4) { x = px + dx / d * t2; z = pz + dz / d * t2; } }
  o.x = x; o.z = z; return o; }
function post(M, i, j) { const N = M.N; return (j > 0 && i <= N && M.V[(j - 1) * (N + 1) + i]) || (j < N && i <= N && M.V[j * (N + 1) + i]) || (i > 0 && j <= N && M.H[j * N + i - 1]) || (i < N && j <= N && M.H[j * N + i]); }
// can a straight line from a to b pass over the walls (sampled every 0.35 m)
export function los(M, ax, ay, az, bx, by, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / .35));
  for (let k = 1; k < n; k++) { const t = k / n; if (wallTop(M, ax + (bx - ax) * t, az + (bz - az) * t) > ay + (by - ay) * t) return false; } return true; }
// steps from every maze cell to the goal cell (-1 where it can't go); into dist
export function bfs(M, gi, gj, dist) { const N = M.N; dist.fill(-1); if (gi < 0 || gj < 0 || gi >= N || gj >= N) return dist; const q = [gj * N + gi]; dist[q[0]] = 0;
  for (let h = 0; h < q.length; h++) { const k = q[h], i = k % N, j = (k / N) | 0, d = dist[k] + 1;
    if (i + 1 < N && !M.V[j * (N + 1) + i + 1] && dist[k + 1] < 0) { dist[k + 1] = d; q.push(k + 1); } if (i > 0 && !M.V[j * (N + 1) + i] && dist[k - 1] < 0) { dist[k - 1] = d; q.push(k - 1); }
    if (j + 1 < N && !M.H[(j + 1) * N + i] && dist[k + N] < 0) { dist[k + N] = d; q.push(k + N); } if (j > 0 && !M.H[j * N + i] && dist[k - N] < 0) { dist[k - N] = d; q.push(k - N); } }
  return dist; }
export const passable = (M, i, j, di, dj) => { const N = M.N; if (di === 1) return !M.V[j * (N + 1) + i + 1]; if (di === -1) return !M.V[j * (N + 1) + i]; if (dj === 1) return !M.H[(j + 1) * N + i]; return !M.H[j * N + i]; };

// ---------------------------------------------------------------- textures (drawn once a game, small)
function canvasTex(w, h, draw) { const o = document.createElement('canvas'); o.width = w; o.height = h; draw(o.getContext('2d'), w, h); const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
// a metre of small square tiles (8 × 8), white with grey grout, a few a shade off
export const tileTex = () => canvasTex(128, 128, (g, w) => { const r = rng(5); g.fillStyle = '#9ea4a6'; g.fillRect(0, 0, w, w);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = 236 + r() * 16 - (r() < .04 ? 30 : 0) | 0; g.fillStyle = `rgb(${k},${k},${k - 2})`; g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x * 16 + 2, y * 16 + 2, 10, 2); } });
// lockers, 0.5 m a door: grey-green paint, vents, a handle, a number plate
const lockTex = () => canvasTex(64, 256, (g) => { const r = rng(9); g.fillStyle = '#c8ccc8'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#e8ece8'; g.fillRect(3, 6, 58, 244); g.fillStyle = '#7a807c'; g.fillRect(0, 0, 3, 256);
  for (let i = 0; i < 6; i++) { g.fillStyle = '#4a504c'; g.fillRect(14, 20 + i * 7, 36, 3); g.fillRect(14, 200 + i * 7, 36, 3); } g.fillStyle = '#5a605c'; g.fillRect(48, 110, 6, 30); g.fillStyle = '#d8c890'; g.fillRect(22, 66, 20, 9);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,70,50,${r() * .25})`; g.fillRect(r() * 64, 150 + r() * 106, 2 + r() * 6, 1 + r() * 10); } });
const waterTex = () => canvasTex(128, 128, (g, w) => { const r = rng(3); g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * w, s = 8 + r() * 22; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + s, y - s * .4, x + s * 1.4, y + s * .5, x + s * 2, y + s * .1); g.stroke(); for (const dx of [-w, w]) { g.beginPath(); g.moveTo(x + dx, y); g.bezierCurveTo(x + dx + s, y - s * .4, x + dx + s * 1.4, y + s * .5, x + dx + s * 2, y + s * .1); g.stroke(); } } });
const exitTex = () => canvasTex(128, 48, (g) => { g.fillStyle = '#1a0606'; g.fillRect(0, 0, 128, 48); g.fillStyle = '#ff3a2a'; g.font = '800 34px Inter, "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', 64, 26);
  g.strokeStyle = '#5a1410'; g.lineWidth = 3; g.strokeRect(2, 2, 124, 44); });

// ---------------------------------------------------------------- the merged, textured geometry: boxes and quads, uv in metres
function GB() { const P = [], Nn = [], U = [], C = []; const k = new THREE.Color();
  const q = (a, b, c, d, n, col, uv) => { k.set(col); for (const p of [a, b, c, a, c, d]) { P.push(p[0], p[1], p[2]); Nn.push(n[0], n[1], n[2]); C.push(k.r, k.g, k.b); const t = uv(p); U.push(t[0], t[1]); } };
  const ux = p => [p[0], p[1]], uz = p => [p[2], p[1]], uy = p => [p[0], p[2]];
  const api = { P,
    // a box; col for the sides, top for the top; no bottom
    box(x0, x1, y0, y1, z0, z1, col, top = col, uvS = 1) { const s = uvS === 1 ? null : uvS, sx = s ? p => [p[0] * s, p[1] * s] : ux, sz = s ? p => [p[2] * s, p[1] * s] : uz;
      q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col, sz); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, sz);
      q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, sx); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col, sx);
      q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], top, uy); return api; },
    up(x0, x1, y, z0, z1, col, s = 1) { q([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], col, p => [p[0] * s, p[2] * s]); return api; },
    down(x0, x1, y, z0, z1, col, s = 1) { q([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], col, p => [p[0] * s, p[2] * s]); return api; },
    // a vertical quad facing +x / -x / +z / -z
    px(x, y0, y1, z0, z1, col) { q([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], [1, 0, 0], col, uz); return api; },
    nx(x, y0, y1, z0, z1, col) { q([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [-1, 0, 0], col, uz); return api; },
    pz(z, y0, y1, x0, x1, col) { q([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], col, ux); return api; },
    nz(z, y0, y1, x0, x1, col) { q([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], [0, 0, -1], col, ux); return api; },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; } };
  return api; }

// ---------------------------------------------------------------- the scene for a plan
export function buildWorld(S, L, M) { const N = M.N, ox = M.ox, E = ox + N * CS, grp = new THREE.Group(), r = rng(L.seed + 7), lv = L.water ? 1 : 0, yb = L.water ? -1.75 : FY[0] - .02;
  const tile = new GB(), lock = L.lockers ? new GB() : null, wallG = lock || tile, col = new THREE.Color(), shade = (c, k) => col.set(c).multiplyScalar(k).getHex();
  // the walls of the maze (and the ring), each a box from below the pool floor to wallH, the coping a shade lighter
  for (let j = 0; j < N; j++) for (let i = 0; i <= N; i++) if (M.V[j * (N + 1) + i]) { const x = ox + i * CS, z = ox + j * CS; wallG.box(x - T / 2, x + T / 2, yb, L.wallH, z - T / 2, z + CS + T / 2, L.wall, L.top); }
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++) if (M.H[j * N + i]) { const x = ox + i * CS, z = ox + j * CS; wallG.box(x - T / 2, x + CS + T / 2, yb, L.wallH, z - T / 2, z + T / 2, L.wall, L.top); }
  if (lock) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) tile.box(ox + i * CS - T / 2 - .02, ox + i * CS + T / 2 + .02, L.wallH, L.wallH + .08, ox + j * CS - T / 2 - .02, ox + j * CS + T / 2 + .02, L.top, L.top);
  // the floor: each cell at its depth, steps down its sides where the next is deeper
  const fc = t => t === 0 ? L.deck : t === 1 ? L.floor : L.deep;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const t = M.type[j * N + i], y = FY[t], x0 = ox + i * CS, z0 = ox + j * CS, c = fc(t), dirt = L.night && r() < .5 ? .78 + r() * .2 : 1;
    tile.up(x0, x0 + CS, y, z0, z0 + CS, dirt < 1 ? shade(c, dirt) : c);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + a, nj = j + b; const ny = ni < 0 || nj < 0 || ni >= N || nj >= N ? yb : FY[M.type[nj * N + ni]]; if (ny >= y) continue;
      if (a === 1) tile.px(x0 + CS, ny, y, z0, z0 + CS, shade(c, .9)); else if (a === -1) tile.nx(x0, ny, y, z0, z0 + CS, shade(c, .9)); else if (b === 1) tile.pz(z0 + CS, ny, y, x0, x0 + CS, shade(c, .9)); else tile.nz(z0, ny, y, x0, x0 + CS, shade(c, .9)); } }
  // the hall: walls round it to the ceiling, the ceiling
  const m = 1.2, H0 = ox - m, H1 = E + m; tile.px(H0, yb, L.ceil, H0, H1, L.hall).nx(H1, yb, L.ceil, H0, H1, L.hall).pz(H0, yb, L.ceil, H0, H1, L.hall).nz(H1, yb, L.ceil, H0, H1, L.hall);
  tile.up(H0, ox, FY[0], H0, H1, L.deck).up(E, H1, FY[0], H0, H1, L.deck).up(ox, E, FY[0], H0, ox, L.deck).up(ox, E, FY[0], E, H1, L.deck);
  tile.down(H0, H1, L.ceil, H0, H1, L.ceilC, .5);
  // the exit: a lit doorway, tall walls each side, a lintel with the sign
  const ex0 = ox + M.ex * CS, ez0 = ox + (RING - 1) * CS, ez1 = ez0 + CS, DH = 2.7, TH = Math.max(3.4, L.wallH + .5);
  tile.box(ex0 - T, ex0 + T * .5, yb, TH, ez0 - T, ez1, L.hall).box(ex0 + CS - T * .5, ex0 + CS + T, yb, TH, ez0 - T, ez1, L.hall).box(ex0 - T, ex0 + CS + T, DH, TH, ez1 - .4, ez1 + .05, L.hall)
    .box(ex0 - T, ex0 + CS + T, yb, TH, ez0 - T, ez0, L.hall).down(ex0, ex0 + CS, TH - .02, ez0, ez1, L.hall);
  const tm = S.mat({ vc: true, map: tileTex(), rough: L.night ? .7 : .32 }); tm.map.repeat.set(1, 1); const tmesh = new THREE.Mesh(tile.geo(), tm); grp.add(tmesh);
  if (lock) { const lm = S.mat({ vc: true, map: lockTex(), rough: .55, metal: .25 }); lm.map.repeat.set(2, 1 / L.wallH); grp.add(new THREE.Mesh(lock.geo(), lm)); }
  const glowM = S.mat({ lit: 0, color: 0xffffff }); glowM.color.setRGB(3, 3.1, 3); const door = new THREE.Mesh(new THREE.PlaneGeometry(CS - .2, DH + 1.8), glowM); door.position.set(ex0 + CS / 2, DH / 2 - .9, ez0 + .05); grp.add(door);
  const sm = S.mat({ lit: 0, map: exitTex(), noFog: true }); sm.color.setRGB(2.6, 2.6, 2.6); const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .56), sm); sign.position.set(ex0 + CS / 2, DH + .36, ez1 + .07); grp.add(sign);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), S.mat({ add: true, map: psGlowTex(), color: 0xff3020, opacity: .55 })); halo.position.set(ex0 + CS / 2, DH + .36, ez1 + .1); grp.add(halo);
  const exitL = new THREE.PointLight(S.lin(0xfff4ea), L.night ? 30 : 14, 14, 1.6); exitL.position.set(ex0 + CS / 2, 2, ez1 + .6); grp.add(exitL);
  // the light grid: one instanced quad (tubes in the locker room); a few dead, some flicker
  const LT = L.lights, nx = Math.floor((H1 - H0) / LT.sp), pos = [], pm = S.mat({ lit: 0, color: 0xffffff }); pm.color.setRGB(LT.col, LT.col, LT.col * 1.02);
  for (let a = 0; a < nx; a++) for (let b = 0; b < nx; b++) pos.push(H0 + (a + .5) * LT.sp, H0 + (b + .5) * LT.sp);
  const pg = new THREE.PlaneGeometry(LT.sz[0], LT.sz[1]); pg.rotateX(Math.PI / 2); const panels = new THREE.InstancedMesh(pg, pm, pos.length / 2); panels.frustumCulled = false; const _o = new THREE.Object3D(), flick = [], state = new Float32Array(pos.length / 2);
  for (let k = 0; k < pos.length / 2; k++) { _o.position.set(pos[k * 2], L.ceil - .03, pos[k * 2 + 1]); _o.updateMatrix(); panels.setMatrixAt(k, _o.matrix); const v = r(), dead = v < LT.dead; state[k] = dead ? .05 : 1; panels.setColorAt(k, col.setScalar(state[k])); if (!dead && v < LT.dead + LT.flick) flick.push(k); }
  grp.add(panels);
  // water: one plane, a ripple map that drifts; the reflections of the lights on it (placed each frame by the game)
  let water = null, refl = null; if (L.water) { water = new THREE.Mesh(new THREE.PlaneGeometry(N * CS, N * CS), S.mat({ color: L.water, map: waterTex(), transparent: true, opacity: L.wA, rough: .18 }));
    water.rotation.x = -Math.PI / 2; water.position.set(ox + N * CS / 2, 0, ox + N * CS / 2); water.material.map.repeat.set(N * CS / 4, N * CS / 4); water.userData.noShadow = true; grp.add(water);
    const rg = new THREE.PlaneGeometry(1, 1); rg.rotateX(-Math.PI / 2); refl = new THREE.InstancedMesh(rg, S.mat({ add: true, map: psGlowTex(), color: 0xffffff, opacity: .8 }), 160); refl.frustumCulled = false; refl.count = 0; refl.position.y = .012; grp.add(refl);
    for (let k = 0; k < 160; k++) refl.setColorAt(k, col.setScalar(1)); }
  // ladders: chrome rails down into the deep cells from a shallower side
  const metal = LP({ jitter: 0 }); let nl = 0;
  for (let j = RING; j < RING + M.n && nl < 10; j++) for (let i = RING; i < RING + M.n && nl < 10; i++) { if (M.type[j * N + i] !== 2) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t2 = M.type[(j + b) * N + i + a]; if (t2 === 2 || !passable(M, i, j, a, b) || r() < .3) continue; const cx = M.cx(i) + a * (CS / 2 - .25), cz = M.cx(j) + b * (CS / 2 - .25), sx = b ? .55 : 0, sz = a ? .55 : 0;
      for (const s of [-1, 1]) { const x = cx + sx * s / 2, z = cz + sz * s / 2; metal.cyl(x, FY[2], z, .035, .9 - FY[2], 0xd8dce0, 8).boxc(x + a * .2, .9, z + b * .2, a ? .4 : .07, .07, b ? .4 : .07, 0xd8dce0).cyl(x + a * .4, FY[t2], z + b * .4, .035, .9 - FY[t2], 0xd8dce0, 8); }
      for (let k = 0; k < 4; k++) metal.boxc(cx, FY[2] + .3 + k * .42, cz, sx + .04, .05, sz + .04, 0xc0c4c8); nl++; break; } }
  // the slide hall's slides: big tubes looping over the maze on posts
  if (L.slides) { const cols = [0xf0c040, 0x40b8c8, 0xe86a5a, 0xf0f0e8]; for (let k = 0; k < L.slides; k++) { const cx = ox + RING * CS + r() * M.n * CS, cz = ox + RING * CS + r() * M.n * CS, R = 4 + r() * 5, y = 4 + r() * 3.5, a0 = r() * 6.28, sw = 2 + r() * 2.5, c = cols[k % 4];
      for (let s = 0; s < 22; s++) { const a = a0 + sw * s / 22, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, yy = y - s * .14; metal.sph(x, yy, z, 1.5, 1.5, 1.5, c, 0, 0, 0, 2); if (s % 7 === 3) metal.cyl(x, yb, z, .09, yy - yb, 0xe8e8e8, 8); } } }
  // the locker room's benches
  if (L.lockers) for (let k = 0; k < 14; k++) { const i = RING + ((r() * M.n) | 0), j = RING + ((r() * M.n) | 0); if (i === M.start[0] && j === M.start[1]) continue; const rot = r() < .5;
    metal.boxc(M.cx(i), .42, M.cx(j), rot ? 1.8 : .4, .07, rot ? .4 : 1.8, 0x8a6a48); for (const s of [-1, 1]) metal.boxc(M.cx(i) + (rot ? s * .7 : 0), .17, M.cx(j) + (rot ? 0 : s * .7), .06, .5, .06, 0x5a5e60); }
  if (!metal.empty) grp.add(new THREE.Mesh(metal.geo(), S.mat({ vc: true, rough: .28, metal: L.slides ? 0 : .6 })));
  // beach balls: instanced, striped
  let balls = null; const bl = []; if (L.balls) { const bg = LP({ jitter: 0 }); bg.sph(0, 0, 0, .66, .66, .66, 0xffffff, 0, 0, 0, 2); const g = bg.geo(), pa = g.attributes.position, ca = g.attributes.color, BC = [0xe8382c, 0xf4f0e8, 0xf0c020, 0xf4f0e8, 0x2a6ad8, 0xf4f0e8];
    for (let k = 0; k < pa.count; k++) { const x = pa.getX(k), y = pa.getY(k), z = pa.getZ(k); col.set(Math.abs(y) > .29 ? 0xf8f8f0 : BC[((Math.atan2(z, x) + Math.PI) / (Math.PI * 2) * 6 | 0) % 6]); ca.setXYZ(k, col.r, col.g, col.b); }
    balls = new THREE.InstancedMesh(g, S.mat({ vc: true, rough: .35 }), L.balls); balls.frustumCulled = false; grp.add(balls);
    for (let k = 0; k < L.balls; k++) { let i, j, n = 0; do { i = RING + ((r() * M.n) | 0); j = RING + ((r() * M.n) | 0); n++; } while (n < 30 && ((i === M.start[0] && j === M.start[1]) || (L.water && M.type[j * N + i] === 0)));
      bl.push({ x: M.cx(i) + (r() - .5) * 1.6, z: M.cx(j) + (r() - .5) * 1.6, vx: 0, vz: 0, ph: r() * 6, spin: r() * 6, y: 0 }); } }
  S.scene.add(grp);
  const W = { grp, M, L, panels, panelPos: pos, panelState: state, flick, water, refl, balls, bl, exitL, door, sign, halo, exitBox: [ex0, ex0 + CS, ez0, ez1],
    dispose() { S.scene.remove(grp); psFree(grp); } };
  return W; }
