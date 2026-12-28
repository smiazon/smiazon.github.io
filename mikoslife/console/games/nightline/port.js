// NIGHTLINE: the Old Port and Old Montréal at night, to drive in. Same questions and answers as the big city (city.js), other streets.
// Built in small steps, so the menu can go on while it is being put up.
import * as THREE from 'three';
import { City, BoxHash, wedgeGeometry } from './city.js';
import { GroundMap, groundShader } from './ground.js';
import { Baker, propMaterial } from './baker.js';
import { makeSignAtlas, SIGN_H, SIGN_V } from './signs.js';
import { signShader } from './shaders.js';
import { RoadMirror } from './mirror3.js';
import { MAP, Z, mulberry, hillH, shore, usePlan } from './net.js';
import { PORT } from './portdata.js';
import { P, PortNet, poly, inside, SEA } from './portplan.js';
import { wallShader, waterShader } from './portshader.js';
import { landmarks, dressing } from './portmarks.js';
import { inkU } from './inkglsl.js';

const V2 = THREE.Vector2, TILE = 320, V = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
/** height of the street storey for each way of building */
const STOREY = [4.3, 2.9, 4.5, 5.4, 0, 0, 5, 5, 0];

/** where the ramps stand: x, z, heading. Down the square, off the hill, out on the quays */
const JUMPS = [[279, -360, 67.5], [207, -513, 247.5], [576, -864, 157.5], [342, -162, 337.5], [261, 9, 157.5], [963, 540, 0], [954, 369, 180], [765, 1143, 270], [468, 1413, 22.5], [396, 1296, 180], [-279, 801, 0], [-45, -360, 315]];
export class Port extends City {
  constructor(scene, home) {
    super(scene, { bare: true }); this.home = home; this.fogUniforms = home.fogUniforms; this.timeUniform = home.timeUniform; this.group.visible = false; this.done = false; this.walls = new Map(); this.solids = []; this.solidMap = new Map(); this.movers = []; this.boats = []; this.lampLists = {}; this.signs = { pos: [], uv: [], flick: [], idx: [] }; this.job = this._steps();
  }
  /** works for about ms milliseconds. true when the port stands */
  work(ms = 1e9) { if (this.done) return true; const t = performance.now(); usePlan(P); try { while (performance.now() - t < ms) if (this.job.next().done) { this.done = true; break; } } finally { usePlan(this.on ? P : null); } return this.done; }

  // =========== questions ===========
  groundAt(x, z, y = 0) {
    let h = hillH(x, z); if (shore(x, z) < -0.3 && this.gm.road(x, z) > 1.3) h = SEA;
    if (!this.noRamps) for (const r of this.ramps) { if (Math.abs(x - r.x) > 14 || Math.abs(z - r.z) > 14) continue; const q = this.rampH(r, x, z); if (q >= 0 && r.y + q > h && r.y + q <= y + 0.9) h = r.y + q; }
    const L = this.hash.query(x, z); for (let k = 0; k < L.length; k++) { const b = this.hash.boxes[L[k]]; if (!b.o && b.walk && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && b.top <= y + 0.9 && b.top > h) h = b.top; }
    return h;
  }
  _solid(p, bot, top) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } const s = { p, bot, top, a, b, c, d }; this.solids.push(s); for (let i = Math.floor((a - 3) / 40); i <= Math.floor((b + 3) / 40); i++) for (let j = Math.floor((c - 3) / 40); j <= Math.floor((d + 3) / 40); j++) { const k = i * 10007 + j; (this.solidMap.get(k) || this.solidMap.set(k, []).get(k)).push(s); } return s; }
  collideCircle(x, z, y, r, out) {
    let n = super.collideCircle(x, z, y, r, out); const L = this.solidMap.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (!L) return n;
    for (const s of L) {
      if (n >= 4) break; if (x < s.a - r || x > s.b + r || z < s.c - r || z > s.d + r || y > s.top - 0.35 || y + 1.4 < s.bot) continue; const p = s.p, m = p.length; let best = 1e9, bx = 0, bz = 0, ix = 0, iz = 0, in1 = false, d2 = 1e9, cx = 0, cz = 0;
      for (let i = 0, j = m - 1; i < m; j = i++) { const ax = p[j][0], az = p[j][1], ex = p[i][0] - ax, ez = p[i][1] - az; if (az > z !== p[i][1] > z && x < (ex * (z - az)) / ez + ax) in1 = !in1; const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(x - qx, z - qz); if (d < best) { d2 = best; cx = bx; cz = bz; best = d; bx = qx; bz = qz; const l = Math.hypot(ex, ez) || 1; ix = ez / l; iz = -ex / l; } else if (d < d2) { d2 = d; cx = qx; cz = qz; } }
      if (!in1 && best >= r) continue; const o = out[n] || (out[n] = {}); n++; let nx = x - bx, nz = z - bz; const l = Math.hypot(nx, nz); if (l > 1e-4) { nx /= l; nz /= l; if (in1) { nx = -nx; nz = -nz; } } else { nx = ix; nz = iz; } o.nx = nx; o.nz = nz; o.pen = in1 ? best + r : r - best;
      if (!in1 && d2 < r && n < 4) { const ux = x - cx, uz = z - cz, u = Math.hypot(ux, uz) || 1; if ((ux * nx + uz * nz) / u < 0.75) { const o2 = out[n] || (out[n] = {}); n++; o2.nx = ux / u; o2.nz = uz / u; o2.pen = r - d2; } }
    }
    return n;
  }
  houseAt(x, z) { const L = this.solidMap.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (L) for (const s of L) if (x > s.a && x < s.b && z > s.c && z < s.d && inside(s.p, x, z)) return s; return null; }
  pointBlocked(x, z, y) { const L = this.solidMap.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)); if (L) for (const s of L) if (y < s.top && y > s.bot - 1 && x > s.a && x < s.b && z > s.c && z < s.d && inside(s.p, x, z)) return true; return super.pointBlocked(x, z, y); }
  /** under a house, where the lane goes through */
  passageAt(x, z, y = 0) { for (const q of this.passages) if (y < q.y && inside(q.p, x, z)) return true; return false; }
  hitsDiag() { return false; }
  groundZ(x, z) { return P.groundZone(x, z); }
  /** dry, level, off the road and nothing standing there */
  clear(x, z, r = 0.8, road = 0.5) { for (const [a, b, dx, dz] of this.runways) { const s = (x - a) * dx + (z - b) * dz; if (s > -46 && s < 82 && Math.abs((z - b) * dx - (x - a) * dz) < 4.6 + r) return false; } if (shore(x, z) < 1 || this.gm.road(x, z) < road) return false; const o = this._ct || (this._ct = []); return !this.collideCircle(x, z, hillH(x, z) + 0.3, r, o); }

  // =========== building ===========
  *_steps() {
    this.runways = []; this.passages = [];
    yield* P.work(); yield; P.greens(); this.graph = new PortNet(); P.bridge(this.graph); P.spots(this.graph); yield; this.gm = new GroundMap(this.graph, true); yield* this.gm.it; yield;
    this.hash = new BoxHash(40); this.baker = new Baker(300, true); this.rng2 = mulberry(4242); yield* this._houses(); yield; for (const f of landmarks.all) { f(this); yield; } this._jumps(); yield; yield* this._lamps(); this._cuts(); yield; yield* dressing(this); yield;
    yield* this._groundMesh(); yield; yield* this._meshes(); this.map = this.buildMinimap(0.5);
  }
  /** one flat piece of wall, corner to corner. gw: the pavement at its foot, f0: where the first floor begins */
  wall(ax, az, bx, bz, y0, y1, gw, f0, st, seed, lit = 0.4, shop = 0, u0 = 0, W = 0, slope = null) {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.05) return; const k = Math.floor((ax + bx) / 2 / TILE) * 1000 + Math.floor((az + bz) / 2 / TILE), T = this.walls.get(k) || this.walls.set(k, { p: [], a: [], b: [], c: [], i: [] }).get(k), nx = (bz - az) / L, nz = -(bx - ax) / L, n = T.p.length / 3, w = W || L, t = y1 - f0, gr = STOREY[Math.floor(st)], sx = slope ? -nx * slope : 0, sz = slope ? -nz * slope : 0;
    for (const [u, y, x, z] of [[0, y0, ax, az], [L, y0, bx, bz], [L, y1, bx + sx, bz + sz], [0, y1, ax + sx, az + sz]]) { T.p.push(x, y, z); T.a.push(nx, nz, u0 + u, w); T.b.push(y - gw, slope !== null ? (y - y0) / (y1 - y0) : y - f0, slope !== null ? -1 : t, seed); T.c.push(st, lit, shop, gr); } T.i.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  /** any triangles, painted like the roof or the wall of a house */
  tris(pts, st, seed, nx = 0, nz = 0, info = null) { const [x0, , z0] = pts[0], k = Math.floor(x0 / TILE) * 1000 + Math.floor(z0 / TILE), T = this.walls.get(k) || this.walls.set(k, { p: [], a: [], b: [], c: [], i: [] }).get(k), n = T.p.length / 3; pts.forEach(([x, y, z, u = 0, h = 0], i) => { T.p.push(x, y, z); T.a.push(nx, nz, u, info ? info[0] : 0); T.b.push(h, info ? info[1] + h : 0, info ? info[2] : 0, seed); T.c.push(st, 0, 0, 0); T.i.push(n + i); }); }
  flat(p, y, st, seed) { const c = p.map(([x, z]) => new V2(x, z)); for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(c, [])) { const A = p[a], B = p[b], D = p[d], up = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) < 0; this.tris((up ? [A, B, D] : [A, D, B]).map(([x, z]) => [x, y, z]), st + 0.5, seed); } }
  /** a house that stands over a lane keeps the lane: the ground floor is cut in two and you drive under the rest, as people do in this quarter. One that stands on a real road is a mistake in the map and is left out */
  _through(p, h, st, seed) {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } const N = this.graph.nodes;
    for (const e of this.graph.E) { if (e.deck) continue; const A = N[e.a], B = N[e.b]; if (Math.max(A.x, B.x) < a || Math.min(A.x, B.x) > b || Math.max(A.z, B.z) < c || Math.min(A.z, B.z) > d) continue; const ux = (B.x - A.x) / e.d, uz = (B.z - A.z) / e.d; let n = 0, sx = 0, sz = 0; for (let t = 0.7; t < e.d; t += 1.4) if (inside(p, A.x + ux * t, A.z + uz * t)) { n++; sx += A.x + ux * t; sz += A.z + uz * t; } if (n < 2) continue; if (e.kind !== 'lane' || h < 9) return true;
      const cut = (k) => { const w = e.hw + 0.7, o = [], v = ([x, z]) => ((x - A.x) * -uz + (z - A.z) * ux) * k - w; p.forEach((q, i) => { const r = p[(i + 1) % p.length], f = v(q), g = v(r); if (f >= 0) o.push(q); if (f * g < 0) { const t = f / (f - g); o.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]); } }); return o; }, up = 5.2;
      for (const k of [1, -1]) { const q = cut(k); if (q.length > 2 && Math.abs(area(q)) > 6) this.house(q, up + 0.2, st, seed, { roof: 'none' }); } this.house(p, h, st, seed, { lift: up }); const mx = sx / n, mz = sz / n; this.gm.lamp(mx, mz, 7, [1, 0.66, 0.34], 1.5); this.passages.push({ p, y: hillH(mx, mz) + up }); return true; }
    return false;
  }
  /** a house: its outline, how high, how it is built */
  house(p, h, st, seed, o = {}) {
    if (area(p) < 0) p = p.slice().reverse(); const n = p.length, G = p.map(([x, z]) => hillH(x, z)), lo = Math.min(...G), hi = Math.max(...G), mean = G.reduce((a, b) => a + b, 0) / n, y1 = (o.y ?? mean) + h, f0 = hi + STOREY[st], lit = o.lit ?? 0.22 + ((seed * 7.3) % 1) * 0.35, A = Math.abs(area(p)), r = (k) => (seed * k) % 1; const s = this._solid(p, o.lift ? mean + o.lift : lo - 3, y1); s.st = st; if (o.lift) this.flat(p, mean + o.lift, st, seed);
    let per = 0; for (let i = 0; i < n; i++) { const a = p[(i + 1) % n], b = p[i], L = Math.hypot(a[0] - b[0], a[1] - b[1]); per += L; }
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], gw = (G[i] + G[(i + 1) % n]) / 2, L = Math.hypot(a[0] - b[0], a[1] - b[1]); if (L < 0.05) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, q = this.gm.road(mx + nx * 2, mz + nz * 2); let shop = 0; if (q < 7 && L > 3.4 && !o.plain && !o.lift) { const e = this.graph.nearestOnRoad(mx, mz).e, k = e.kind; shop = (k === 'stone' ? 0.85 : k === 'road' ? 0.6 : k === 'side' ? 0.42 : 0.12) > (r(3.7) + i * 0.37) % 1 ? 1 : 0; if (shop) s.shops = (s.shops || []).concat([{ x: mx + nx * 0.14, z: mz + nz * 0.14, nx, nz, L, y: gw, st }]); }
      this.wall(a[0], a[1], b[0], b[1], o.lift ? mean + o.lift : Math.min(G[i], G[(i + 1) % n]) - 1.5, y1, gw, Math.min(f0, y1 - 0.2), st, seed, lit, shop); }
    s.y = y1; s.area = A; if (o.roof === 'none') return s;
    // ---- roofs ----
    if (n === 4 && (st === 1 || o.roof === 'gable')) { // two slopes, stone gables, a chimney at each end
      const l0 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) + Math.hypot(p[3][0] - p[2][0], p[3][1] - p[2][1]), l1 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) + Math.hypot(p[0][0] - p[3][0], p[0][1] - p[3][1]), k = l0 > l1 ? 0 : 1, c = [p[k], p[(k + 1) % 4], p[(k + 2) % 4], p[(k + 3) % 4]], w = Math.min(l0, l1) / 2, len = Math.max(l0, l1) / 2, up = o.rise ?? Math.min(4.6, w * 0.46), R1 = [(c[1][0] + c[2][0]) / 2, (c[1][1] + c[2][1]) / 2], R0 = [(c[3][0] + c[0][0]) / 2, (c[3][1] + c[0][1]) / 2];
      const sl = (a, b, r1, r0) => { const nx = 0, st2 = st + (o.copper ? 0.9 : 0.75), T = -1; const pts = [[...a, 0, 0], [...b, len, 0], [...r1, len, 1], [...a, 0, 0], [...r1, len, 1], [...r0, 0, 1]].map(([x, z, u, v]) => [x, y1 + v * up, z, u, v]); this.tris(pts, st2, seed, nx, 0, [w > 6.5 ? len : 0, 0, T]); };
      sl(c[1], c[0], R0, R1); sl(c[3], c[2], R1, R0); for (const [a, b, m] of [[c[2], c[1], R1], [c[0], c[3], R0]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.tris([[a[0], y1, a[1], 0, 0], [b[0], y1, b[1], L, 0], [m[0], y1 + up, m[1], L / 2, up]], st, seed, (b[1] - a[1]) / L, -(b[0] - a[0]) / L, [1, 0.1, 0]); if (!o.bare) { const gx = (m[0] + (m === R1 ? R0 : R1)[0] * 0.06) / 1.06, gz = (m[1] + (m === R1 ? R0 : R1)[1] * 0.06) / 1.06; this.baker.put(this.PR.chimney, gx, y1 + up - 0.7, gz, Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2); } } return s;
    }
    let minE = 1e9; for (let i = 0; i < n; i++) minE = Math.min(minE, Math.hypot(p[i][0] - p[(i + 1) % n][0], p[i][1] - p[(i + 1) % n][1]));
    if (o.roof === 'mansard' || (!o.roof && (st === 0 || st === 3) && A > 150 && A < 2600 && n < 13 && minE > 3 && h > 9 && r(11.3) < 0.36)) { // a slate storey leaning back, a flat top behind it
      const d = o.in || 1.5, up = o.up || 3.5, q = this._inset(p, d); if (q) { for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], qa = q[i], qb = q[(i + 1) % n], L = Math.hypot(a[0] - b[0], a[1] - b[1]); if (L < 0.1) continue; this.tris([[...a, 0, 0], [...b, L, 0], [...qb, L, 1], [...a, 0, 0], [...qb, L, 1], [...qa, 0, 1]].map(([x, z, u, v]) => [x, y1 + v * up, z, u, v]), st + (o.copper ? 0.9 : 0.75), seed, (b[1] - a[1]) / L, -(b[0] - a[0]) / L, [L, 0, -1]); } this.flat(q, y1 + up, st, seed); s.top += up; return s; } }
    this.flat(p, y1 - 0.45, st, seed); return s;
  }
  _inset(p, d) { const n = p.length, o = []; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]); const n1 = [-(b[1] - a[1]) / l1, (b[0] - a[0]) / l1], n2 = [-(c[1] - b[1]) / l2, (c[0] - b[0]) / l2], mx = n1[0] + n2[0], mz = n1[1] + n2[1], k = d / Math.max(0.45, (1 + n1[0] * n2[0] + n1[1] * n2[1])); o.push([b[0] + mx * k, b[1] + mz * k]); } return Math.sign(area(o)) === Math.sign(area(p)) && Math.abs(area(o)) > Math.abs(area(p)) * 0.3 ? o : null; }
  *_houses() {
    this.markP = {}; for (const k in PORT.marks) this.markP[k] = poly(PORT.marks[k]); this.PR = {}; landmarks.protos(this.PR); const MP = Object.values(this.markP), r = mulberry(77); let c = 0; this.onRoad = [];
    for (const H of PORT.houses) {
      const kind = H[0], p = poly(H, 2), h = H[1] / 10; let cx = 0, cz = 0; for (const [x, z] of p) { cx += x / p.length; cz += z / p.length; } if (MP.some((m) => inside(m, cx, cz) || (Math.abs(area(m) / area(p)) > 0.8 && Math.abs(area(m) / area(p)) < 1.25 && Math.hypot(m[0][0] - p[0][0], m[0][1] - p[0][1]) < 60 && inside(p, m[0][0] * 0.5 + m[Math.floor(m.length / 2)][0] * 0.5, m[0][1] * 0.5 + m[Math.floor(m.length / 2)][1] * 0.5)))) continue; if (landmarks.owns(cx, cz)) continue;
      const seed = 1 + r() * 97, A = Math.abs(area(p)), q = P.zoneAt(cx, cz), k = r(); let st = kind === 1 ? 2 : kind === 2 ? (h > 24 ? 6 : 3) : kind === 3 ? 3 : kind === 4 ? 4 : kind === 5 ? 5 : kind === 6 ? (A > 1700 && k < 0.6 ? 7 : 6) : kind === 7 ? 7 : -1;
      if (st < 0) st = h < 12.5 && A < 420 ? (k < 0.75 ? 1 : 0) : q === Z.iron ? (k < 0.68 ? 2 : k < 0.9 ? 0 : 3) : h > 30 ? 6 : A > 900 && k < 0.22 ? 3 : k < 0.72 ? 0 : k < 0.92 ? 2 : 1; if (st === 1 && h > 14) st = 0;
      if (!this._through(p, h, st, seed)) this.house(p, h, st, seed); if (++c % 60 === 0) yield;
    }
    // blocks the map only knows as a box: solid where you can get to them
    this.far = []; for (const [x, z, yaw, w, d, h] of PORT.far) { if (w * d > 40000) continue; if (x < MAP.x + 20 || x > MAP.x + MAP.w - 20 || z < MAP.z + 20 || z > MAP.z + MAP.h - 20 || this.gm.road(x, z) > 90 || shore(x, z) < 3) { this.far.push([x, z, yaw, w, d, h]); continue; } const s = Math.sin(yaw), q = Math.cos(yaw), hw = w / 2, hl = d / 2, p = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([a, b]) => [x + a * q + b * s, z - a * s + b * q]); if (p.some(([a, b]) => this.gm.road(a, b) < 1)) continue; this.house(p, h, h < 21 && w * d > 1500 ? 5 : h > 30 ? 6 : 2, 1 + r() * 90); }
  }
  *_lamps() {
    const L = (this.lampLists = { iron: [], tall: [] }), gm = this.gm, r = mulberry(5), warm = [1.0, 0.62, 0.28], white = [0.86, 0.9, 1.0], put = (k, x, z, rot) => { if (gm.road(x, z) < 0.35 || shore(x, z) < 0.9 || this.pointBlocked(x, z, hillH(x, z) + 1) || L.iron.some((q) => Math.hypot(q.x - x, q.z - z) < 11) || L.tall.some((q) => Math.hypot(q.x - x, q.z - z) < 13)) return; L[k].push({ x, z, y: hillH(x, z), rot }); if (k === 'iron') { gm.lamp(x, z, 6.4, warm, 2.3); gm.lamp(x, z, 17, warm, 0.24); } else { const lx = x + Math.sin(rot) * 2.2, lz = z + Math.cos(rot) * 2.2; gm.lamp(lx, lz, 9, white, 1.5); gm.lamp(lx, lz, 24, white, 0.2); } };
    let run = 0, c0 = 0; for (const e of this.graph.E) { if (++c0 % 30 === 0) yield; const A = this.graph.nodes[e.a], C = this.graph.nodes[e.b], ux = (C.x - A.x) / e.d, uz = (C.z - A.z) / e.d, tall = e.kind === 'quay' || e.kind === 'fast' || e.kind === 'bridge' || (e.kind === 'road' && (e.q === Z.iron || e.hw > 6.8)), gap = e.kind === 'lane' ? 34 : tall ? 32 : 19; let s = gap * 0.5 - (run % gap) + (run % gap > gap * 0.5 ? gap : 0); let k = Math.floor(run / gap); for (; s < e.d; s += gap, k++) for (const side of tall ? [k % 2 ? 1 : -1] : e.kind === 'lane' ? [1] : [k % 2 ? 1 : -1]) { const o = e.hw + 0.75, x = A.x + ux * s - uz * o * side, z = A.z + uz * s + ux * o * side; put(tall ? 'tall' : 'iron', x, z, Math.atan2(uz * side, -ux * side)); } run += e.d; }
    // lit windows spill on the pavement
    for (const s of this.solids) for (const w of s.shops || []) { const x = w.x + w.nx * 1.6, z = w.z + w.nz * 1.6; gm.lamp(x, z, Math.min(5, 2.4 + w.L * 0.16), [1, 0.66, 0.34], 0.5); }
  }
  /** lanes worth finding: each is known by its real street name */
  _cuts() {
    const G = this.graph, by = new Map(); for (const e of G.E) if (e.kind === 'lane') (by.get(e.name) || by.set(e.name, []).get(e.name)).push(e);
    for (const [nm, L] of by) { const left = new Set(L); let part = 0; while (left.size) { const e0 = left.values().next().value; left.delete(e0); const ids = [e0.a, e0.b]; for (let go = true; go;) { go = false; for (const e of left) { const a = ids[0], b = ids[ids.length - 1]; if (e.a === b || e.b === b) { ids.push(e.a === b ? e.b : e.a); left.delete(e); go = true; break; } if (e.a === a || e.b === a) { ids.unshift(e.a === a ? e.b : e.a); left.delete(e); go = true; break; } } } const pts = ids.map((i) => [G.nodes[i].x, G.nodes[i].z]); let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (len > 38) this.cuts.push({ id: 'p.' + nm + (part ? '.' + part : ''), name: G.streets[nm], pts, len, hw: 4.4 }); part++; } }
  }
  /** wooden ramps on open ground, each with room to run up and room to land. Nothing else is put in that strip */
  _jumps() { for (const [x, z, a] of JUMPS) { const q = a * Math.PI / 180, dx = Math.sin(q), dz = Math.cos(q); this.runways.push([x, z, dx, dz]); this.ramp(x, z, q); } }
  /** a wooden ramp on level ground */
  ramp(x, z, yaw, len = 15, w = 6.5, h = 2.3) { const r = { x, z, y: hillH(x, z), dx: Math.sin(yaw), dz: Math.cos(yaw), len, w, h, yaw }; this.ramps.push(r); this.addObb(x + r.dx * len / 2, z + r.dz * len / 2, r.dz, -r.dx, w / 2, 0.4, -4, r.y + h, true); return r; }

  // =========== pictures ===========
  *_groundMesh() {
    const gm = this.gm, S = 6, x0 = MAP.x - 300, z0 = MAP.z - 300, nx = Math.ceil((MAP.w + 600) / S), nz = Math.ceil((MAP.h + 600) / S), K = 30, hU = this.home.groundU; gm.bakeLight(); yield; const GU = gm.uniforms(), sh = groundShader('port'), sd = yield* P.shoreTex(), t = new THREE.DataTexture(sd.d, sd.w, sd.h, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    this.mirror = new RoadMirror(); const U = (this.groundU = { ...sh.uniforms, ...GU, ...inkU, ...this.fogUniforms, uTime: this.timeUniform, tShore: { value: t }, tDiffuse: { value: this.mirror.rt.texture }, textureMatrix: { value: this.mirror.matrix }, uFlat: { value: 1 }, uWheel: { value: new THREE.Vector4(621, -443, 1, 0) } }); for (const k of ['uHead', 'uHeadI', 'uWet', 'uRain', 'uSky', 'uSiren', 'uReflect']) U[k] = hU[k]; U.uScr = { value: new V2(1e6, 1e6) }; U.uDots = { value: Array.from({ length: 4 }, () => new THREE.Vector3(1e6, 1e6, 1)) };
    this.litU = { tLight: U.tLight, uMap: U.uMap, ...this.fogUniforms, uTime: this.timeUniform, uSky: U.uSky, uHead: U.uHead, uHeadI: U.uHeadI, uSiren: U.uSiren };
    const mat = new THREE.ShaderMaterial({ name: 'NightlinePortGround', uniforms: U, vertexShader: sh.vertexShader, fragmentShader: sh.fragmentShader }), wet = (x, z) => shore(x, z) < -4 && gm.road(x, z) > 5;
    for (let a = 0; a < nx; a += K) for (let b = 0; b < nz; b += K) { yield; const id = new Map(), Pn = [], I = [], v = (i, j) => { const k = i * 9999 + j; let n = id.get(k); if (n === undefined) { n = Pn.length / 3; id.set(k, n); const x = x0 + i * S, z = z0 + j * S; Pn.push(x, hillH(x, z), z); } return n; }; for (let i = a; i < Math.min(nx, a + K); i++) for (let j = b; j < Math.min(nz, b + K); j++) { const x = x0 + i * S, z = z0 + j * S; if (wet(x, z) && wet(x + S, z) && wet(x, z + S) && wet(x + S, z + S)) continue; const p = v(i, j), q = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1); I.push(p, c, q, p, d, c); } if (!I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pn, 3)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.renderOrder = 5; m.layers.set(1); this.group.add(m); }
    const w = new THREE.Mesh(new THREE.PlaneGeometry(MAP.w + 3000, MAP.h + 3000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...waterShader, uniforms: { tDiffuse: U.tDiffuse, textureMatrix: U.textureMatrix, tShore: U.tShore, tLight: U.tLight, uMap: U.uMap, ...this.fogUniforms, uSky: U.uSky, uTime: this.timeUniform, uReflect: U.uReflect, uFlat: U.uFlat, uRain: U.uRain, uWheel: U.uWheel } })); w.position.set(MAP.x + MAP.w / 2, SEA, MAP.z + MAP.h / 2); w.layers.set(1); w.renderOrder = 6; this.group.add(w); this.water = w;
  }
  *_meshes() {
    const g = this.group, mat = new THREE.ShaderMaterial({ ...wallShader, uniforms: this.litU, side: THREE.DoubleSide });
    for (const T of this.walls.values()) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(T.p, 3)); q.setAttribute('aA', new THREE.Float32BufferAttribute(T.a, 4)); q.setAttribute('aB', new THREE.Float32BufferAttribute(T.b, 4)); q.setAttribute('aC', new THREE.Float32BufferAttribute(T.c, 4)); q.setIndex(T.i); q.computeBoundingSphere(); const m = new THREE.Mesh(q, mat); m.matrixAutoUpdate = false; g.add(m); } this.walls = null; yield;
    this.props3 = propMaterial(this.litU, true); this.small = yield* this.baker.work(g, this.props3, 640); yield; this.treeHi = yield* this.treeB.work(g, this.props3, 520); yield; this.treeLo = yield* this.treeL.work(g, this.props3, 520); this.treeHi.forEach((m) => m.geometry.computeBoundingSphere()); yield;
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(this.signs.pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(this.signs.uv, 2)); sg.setAttribute('aFlick', new THREE.Float32BufferAttribute(this.signs.flick, 1)); sg.setIndex(this.signs.idx); g.add(new THREE.Mesh(sg, new THREE.ShaderMaterial({ ...signShader, uniforms: { map: { value: makeSignAtlas(SIGNS, BLADES, 1642) }, uTime: this.timeUniform, ...this.fogUniforms } }))); yield;
    // ---- lamps: cast iron with a glass lantern in the old streets, tall ones by the water ----
    this.lampSets = []; const S = lampShapes(); this.posts3 = []; const cells = []; for (const k in this.lampLists) { const by = new Map(); for (const q of this.lampLists[k]) { const c = Math.floor(q.x / 220) * 1000 + Math.floor(q.z / 220); (by.get(c) || by.set(c, []).get(c)).push(q); } for (const l of by.values()) cells.push([k, l]); }
    const MP3 = new THREE.MeshStandardMaterial({ color: 0x15181a, roughness: 0.6, metalness: 0.5 }), MH3 = {}; for (const [k, l] of cells) { const pm = new THREE.InstancedMesh(S[k][0], MP3, l.length), hm = new THREE.InstancedMesh(S[k][1], MH3[k] || (MH3[k] = new THREE.MeshBasicMaterial({ color: new THREE.Color(...S[k][2]) })), l.length); l.forEach((p, i) => { Q.setFromAxisAngle(UP, p.rot); M.compose(V.set(p.x, p.y, p.z), Q, ONE); pm.setMatrixAt(i, M); hm.setMatrixAt(i, M); }); pm.computeBoundingSphere(); hm.computeBoundingSphere(); g.add(pm, hm); this.lampSets.push({ list: l, meshes: [pm, hm] }); this.posts3.push([pm, { x: l.reduce((a, q) => a + q.x, 0) / l.length, z: l.reduce((a, q) => a + q.z, 0) / l.length }]); }
    this.lamps = []; this.lampMesh = []; this.quarters = { hs: [], lampSets: this.lampSets, update() {}, pillarAt: () => false };
    // ---- ramps ----
    { const p = [], uv = [], ix = [], no = []; for (const r of this.ramps) { const q = wedgeGeometry(r.len, r.w, r.h).rotateY(r.yaw).translate(r.x, r.y, r.z), n = p.length / 3; p.push(...q.attributes.position.array); uv.push(...q.attributes.uv.array); no.push(...q.attributes.normal.array); for (const i of q.index.array) ix.push(i + n); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); q.setIndex(ix); this.rampMesh = new THREE.Mesh(q, this.home.rampMesh.material); g.add(this.rampMesh); }
  }
  setReflectionSize(w, h) { this.size = [w, h]; if (this.mirror) this.mirror.setSize(w, h); }
  /** the picture in the wet stones and in the water, drawn once before the frame */
  reflect(renderer, scene, camera) { const m = this.mirror; if (!m) return; const f = (x, z) => hillH(x, z); const hid = []; for (const o of this.small) if (o.visible) { const s = o.geometry.boundingSphere; if (Math.hypot(s.center.x - camera.position.x, s.center.z - camera.position.z) > s.radius + 130) { o.visible = false; hid.push(o); } } const sw = []; this.treeHi.forEach((h, i) => { const l = this.treeLo[i], s = l.geometry.boundingSphere, far = Math.hypot(s.center.x - camera.position.x, s.center.z - camera.position.z) - s.radius > 190; if (h.visible) { h.visible = false; l.visible = true; sw.push([h, l, 1]); } else if (l.visible && far) { l.visible = false; sw.push([h, l, 0]); } }); m.render(renderer, scene, camera, f); for (const [h, l, k] of sw) { h.visible = !!k; l.visible = !k; } for (const o of hid) o.visible = true; const y = f(camera.position.x, camera.position.z); this.groundU.uFlat.value = 1 - Math.max(0, Math.min(1, (y - SEA - 5) / 8)); }
  update(t, cam) { this.timeUniform.value = t; if (cam && this.small) for (const m of this.small) { const s = m.geometry.boundingSphere, q = cam.position || cam; m.visible = Math.hypot(s.center.x - q.x, s.center.z - q.z) < s.radius + m.userData.far; }
    // trees: the full ones near you, a lighter cut of the same tree further off
    if (cam && this.treeHi) { const q = cam.position || cam; this.treeHi.forEach((m, i) => { const s = m.geometry.boundingSphere, d = Math.hypot(s.center.x - q.x, s.center.z - q.z) - s.radius; m.visible = d < 60; this.treeLo[i].visible = d >= 60 && d < 560; }); for (const [m, s] of this.posts3) m.visible = Math.hypot(s.x - q.x, s.z - q.z) < 480; }
    for (const f of this.movers) f(t); }

  buildMinimap(scale = 0.5) {
    const c = document.createElement('canvas'); c.width = Math.ceil(MAP.w * scale); c.height = Math.ceil(MAP.h * scale); const x = c.getContext('2d'), X = (v) => (v - MAP.x) * scale, Y = (v) => (v - MAP.z) * scale, path = (p) => { x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.closePath(); };
    x.fillStyle = '#2c2823'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#12283a'; for (const p of P.water) { path(p); x.fill(); } x.fillStyle = '#2a2e35'; for (const p of P.quays) { path(p); x.fill(); } for (const g of P.green) { x.fillStyle = g.k === 1 ? '#26402b' : '#4a4236'; path(g.p); x.fill(); }
    x.fillStyle = '#4b4339'; for (const s of this.solids) { path(s.p); x.fill(); } x.fillStyle = '#8f7f62'; for (const k in this.markP) { path(this.markP[k]); x.fill(); }
    x.lineCap = 'round'; for (const pass of [0, 1]) for (const e of this.graph.E) { const A = this.graph.nodes[e.a], C = this.graph.nodes[e.b]; x.strokeStyle = pass ? (e.kind === 'bridge' || e.kind === 'fast' ? '#e0b070' : e.kind === 'lane' ? '#8f866f' : '#c9bfa8') : '#0c0a0c'; x.lineWidth = Math.max(2, e.hw * 2 * scale * 0.72) + (pass ? 0 : 2.2); x.beginPath(); x.moveTo(X(A.x), Y(A.z)); x.lineTo(X(C.x), Y(C.z)); x.stroke(); }
    return { canvas: c, minX: MAP.x, minZ: MAP.z, scale };
  }
}
function lampShapes() {
  const G = (l) => { const p = [], n = [], ix = []; for (const g of l) { const o = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); if (g.index) for (const i of g.index.array) ix.push(i + o); else for (let i = 0; i < g.attributes.position.count; i++) ix.push(i + o); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix); return q; }, C = (a, b, h, s, x, y, z) => new THREE.CylinderGeometry(a, b, h, s).translate(x, y, z), B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  return {
    iron: [G([C(0.2, 0.26, 0.34, 8, 0, 0.17, 0), C(0.13, 0.19, 0.5, 8, 0, 0.58, 0), C(0.055, 0.09, 2.7, 8, 0, 2.1, 0), C(0.11, 0.06, 0.14, 8, 0, 3.46, 0), B(0.62, 0.05, 0.05, 0, 3.2, 0), C(0.03, 0.17, 0.2, 6, 0, 4.2, 0), new THREE.SphereGeometry(0.05, 6, 4).translate(0, 4.34, 0)]), G([C(0.2, 0.13, 0.56, 6, 0, 3.82, 0)]), [4.6, 2.7, 1.15]],
    tall: [G([C(0.16, 0.2, 0.6, 8, 0, 0.3, 0), C(0.07, 0.12, 7.2, 8, 0, 3.8, 0), B(0.09, 0.09, 2.1, 0, 7.35, 0.95)]), G([B(0.34, 0.09, 0.9, 0, 7.27, 1.75)]), [3.2, 3.4, 3.8]],
  };
}
// Every name here is made up. None of them is a shop in Montréal.
const SIGNS = ['Café Minuit', 'La Bonne Pluie', 'Chez Personne', 'Le Quai Sec', 'Boulangerie Lune', 'Bar du Brouillard', 'Hôtel des Marées', 'Tabac Rouge', 'Au Chat Pressé', 'Librairie Tard', 'Le Dernier Feu', 'Bistro Tangente', 'Crêpes et Cie', 'La Corde Raide', 'Auberge Oblique', 'Disques Velours', 'Le Pont Levé', 'Galerie Vingt Pas', 'Fromages Dubord', 'Savon et Sel', 'La Petite Ourse', 'Le Rideau Bleu', 'Pizza Diagonale', 'Vélos Perdus', 'Le Phare Bas', 'Fleurs de Nuit', 'La Marmite', 'Horloger', 'Parapluies', 'Chocolat Noir', 'Le Grand Détour', 'Barbier Moderne', 'Chapeaux Hiver', 'Tisane et Tonnerre', 'Le Coin Tranquille', 'Bar Sans Nom', 'Encre et Papier', 'Vins du Port', 'La Clé de Sol', 'Cuir Tanguay', 'Poutine Express', 'Le Sous-Sol', 'Hôtel Paratonnerre', 'Souvenirs Usés', 'Le Hublot', 'Ruelle Neuf', 'Pêche du Soir', 'Bougies', 'Café Ficelle', 'Le Tambour', 'Maison Corbeau', 'Loup de Rivière', 'Le Banc Public', 'Studio Zinc', 'Érable et Fumée', 'La Rampe', 'Antiquités', 'Le Dé Rouge', 'Laine Folle', 'Soupe Midi', 'Casse Croûte', 'La Fenêtre', 'Photo Argent', 'Le Merle', 'Bagels Tournesol', 'Tapis Volant', 'La Dent Creuse', 'Orgue et Orange', 'Brume', 'Le Septième', 'Pharmacie', 'Dépanneur', 'Imprimerie', 'La Truite', 'Terrasse', 'Bar à Glace', 'Joaillier', 'Le Sifflet', 'Marionnettes', 'Bureau de Poste', 'La Passerelle', 'Cordonnier', 'Sirop', 'Thé Brûlé', 'Le Gros Clou', 'Café Boréal', 'Patins', 'La Valise', 'Pierre de Lune', 'Cartes et Globes', 'Le Voilier', 'Moulin à Poivre', 'Jazz en Bas', 'Lanterne', 'Au Bon Dieu Vert', 'Fin de Rue'];
const BLADES = ['CAFÉ', 'HÔTEL', 'BAR', 'OUVERT', 'PAIN', 'VINS', 'JAZZ', 'TABAC', 'LIVRES', 'THÉ', 'GLACE', 'DISQUES', 'BISTRO', 'FLEURS', 'SOUPE', 'PORT', 'PIZZA', 'CRÊPES', 'CLÉS', 'ART', 'BIÈRE', 'MENU', 'QUAI', 'DANSE', 'FILM', 'LUNE', 'POSTE', 'GRILL', 'SALON', 'VÉLOS', 'RADIO', 'NUIT'];
export { SIGN_H, SIGN_V };
