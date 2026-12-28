// DEAD SHIFT — the ground the newer maps stand on: real shapes (boxes, drums, ramps) at any height. Bodies, bullets and
// the way the dead find you are all worked out from the same shapes, so what you see is what you bump into.
import * as THREE from 'three';
import { Level } from './map.js';
import { ps2 } from './ps2.js';
import { rnd } from './textures.js';

const B = 2, STEP = 0.6, HOP = 1.3, TALL = 1.75; // hash cell; what a body walks up; what it clambers up; how tall it is
const WALK = 0, CLAMBER = 1, DROP = 2;

export class Field extends Level {
  /** def: { id, name, size: [w, d], zones, start, spawn: {x, z, y, yaw}, build(field, kit) , ...} */
  constructor(scene, tex, def) {
    super(scene, tex, def);
    this.W = def.size[0]; this.D = def.size[1]; this.bw = Math.ceil(this.W / B) + 2; this.bd = Math.ceil(this.D / B) + 2;
    this.hash = Array.from({ length: this.bw * this.bd }, () => []);
    this.solids = []; this.rooms = []; this.spawns = []; this.stampN = 0; this.flowTo = null;
    this.zones = def.zones; this.start = def.start; this.openZones = new Set([def.start]);
    this.bulbMat = new THREE.MeshBasicMaterial({ color: 0x665544 }); this.bulbMatOn = new THREE.MeshBasicMaterial({ color: 0xfff0c0 }); this.ambient = new THREE.HemisphereLight(0x5a6a8a, 0x4a3a2c, 1.5); scene.add(this.ambient);
  }

  // ------------------------------------------------------------ shapes
  _put(s) { s.stamp = 0; this.solids.push(s); const m = 0.8, x0 = this._bx(s.x0 - m), x1 = this._bx(s.x1 + m), z0 = this._bz(s.z0 - m), z1 = this._bz(s.z1 + m); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.hash[z * this.bw + x].push(s); return s; }
  _bx(x) { return Math.max(0, Math.min(this.bw - 1, Math.floor(x / B) + 1)); }
  _bz(z) { return Math.max(0, Math.min(this.bd - 1, Math.floor(z / B) + 1)); }
  _near(x, z) { return this.hash[this._bz(z) * this.bw + this._bx(x)]; }
  /** opt.body: stops bodies, not bullets. opt.who: 'player' or 'dead' only. opt.nostand: slides you off its top */
  box(x0, z0, x1, z1, y0, y1, opt = {}) { return this._put({ k: 0, x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, ...opt }); }
  drum(cx, cz, r, y0, y1, opt = {}) { return this._put({ k: 1, cx, cz, r, x0: cx - r, x1: cx + r, z0: cz - r, z1: cz + r, y0, y1, ...opt }); }
  /** the top runs from ya (at the low x or z end) to yb. thick: how deep the board is; without it the ramp is solid down to y0 */
  ramp(axis, x0, z0, x1, z1, ya, yb, { thick = 0, y0 = Math.min(ya, yb) - 0.6, ...opt } = {}) { return this._put({ k: 2, axis, x0, x1, z0, z1, ya, yb, thick, y0, y1: Math.max(ya, yb), ...opt }); }
  _top(s, x, z) { if (s.k !== 2) return s.y1; const f = s.axis === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0); return s.ya + (s.yb - s.ya) * Math.max(0, Math.min(1, f)); }
  _bottom(s, top) { return s.k === 2 && s.thick ? top - s.thick : s.y0; }

  /** the highest thing under your feet, given you are at height y */
  groundAt(x, z, y = 0, step = STEP) {
    let best = -40; for (const s of this._near(x, z)) {
      if (s.off || s.body || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      if (s.k === 1 && (x - s.cx) ** 2 + (z - s.cz) ** 2 > s.r * s.r) continue;
      const t = this._top(s, x, z); if (t <= y + step && t > best) best = t;
    } return best;
  }
  /** what is under your feet (its shape), for grain and belts */
  under(x, z, y) { let best = -40, hit = null; for (const s of this._near(x, z)) { if (s.off || s.body || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; if (s.k === 1 && (x - s.cx) ** 2 + (z - s.cz) ** 2 > s.r * s.r) continue; const t = this._top(s, x, z); if (t <= y + 0.3 && t > best) { best = t; hit = s; } } return hit; }

  /** the lowest thing over your head */
  headAt(x, z, y) { let low = 1e9; for (const s of this._near(x, z)) { if (s.off || x < s.x0 - 0.2 || x > s.x1 + 0.2 || z < s.z0 - 0.2 || z > s.z1 + 0.2) continue; const px = Math.max(s.x0, Math.min(x, s.x1)), pz = Math.max(s.z0, Math.min(z, s.z1)); if (s.k === 1 && (x - s.cx) ** 2 + (z - s.cz) ** 2 > (s.r + 0.2) ** 2) continue; const b = this._bottom(s, this._top(s, px, pz)); if (b >= y + 1.2 && b < low) low = b; } return low; }

  /** move a round body out of anything it stands in. who: 'player' | 'dead' */
  push(pos, r, y = 0, who = 'dead', step = STEP, tall = TALL) {
    let hit = false;
    for (let pass = 0; pass < 3; pass++) { let any = false;
      for (const s of this._near(pos.x, pos.z)) {
        if (s.off || (s.who && s.who !== who)) continue;
        if (pos.x < s.x0 - r || pos.x > s.x1 + r || pos.z < s.z0 - r || pos.z > s.z1 + r) continue;
        const px = Math.max(s.x0, Math.min(pos.x, s.x1)), pz = Math.max(s.z0, Math.min(pos.z, s.z1)), top = this._top(s, px, pz);
        if (top <= y + step || this._bottom(s, top) >= y + tall) continue;
        if (s.k === 1) { const dx = pos.x - s.cx, dz = pos.z - s.cz, d = Math.hypot(dx, dz), R = s.r + r; if (d >= R) continue; if (d < 1e-4) pos.x += R; else { pos.x = s.cx + dx / d * R; pos.z = s.cz + dz / d * R; } any = true; continue; }
        const dx = pos.x - px, dz = pos.z - pz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
        if (d2 < 1e-8) { const a = pos.x - s.x0, b = s.x1 - pos.x, c = pos.z - s.z0, e = s.z1 - pos.z, m = Math.min(a, b, c, e); if (m === a) pos.x = s.x0 - r; else if (m === b) pos.x = s.x1 + r; else if (m === c) pos.z = s.z0 - r; else pos.z = s.z1 + r; }
        else { const d = Math.sqrt(d2), k = (r - d) / d; pos.x += dx * k; pos.z += dz * k; } any = true;
      } if (!any) break; hit = true; }
    return hit;
  }

  /** ray against every shape on its way. {t, normal} or null */
  raycast(o, d, maxT = 120, tall = 0) { // tall: only what is at least this high counts
    let bx = Math.floor(o.x / B) + 1, bz = Math.floor(o.z / B) + 1; const stamp = ++this.stampN, sx = d.x > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1, big = 1e9;
    const tdx = Math.abs(d.x) > 1e-9 ? B / Math.abs(d.x) : big, tdz = Math.abs(d.z) > 1e-9 ? B / Math.abs(d.z) : big;
    let tx = Math.abs(d.x) > 1e-9 ? ((d.x > 0 ? bx * B : (bx - 1) * B) - o.x) / d.x : big, tz = Math.abs(d.z) > 1e-9 ? ((d.z > 0 ? bz * B : (bz - 1) * B) - o.z) / d.z : big, best = maxT, hs = null; const n = [0, 0, 0], q = [0, 0, 0];
    for (let i = 0; i < 260; i++) {
      if (bx >= 0 && bz >= 0 && bx < this.bw && bz < this.bd) for (const s of this.hash[bz * this.bw + bx]) { if (s.stamp === stamp) continue; s.stamp = stamp; if (s.off || s.body || (tall && s.y1 - s.y0 < tall)) continue; const t = this._ray(s, o, d, best, q); if (t !== null) { best = t; hs = s; n[0] = q[0]; n[1] = q[1]; n[2] = q[2]; } }
      const t = Math.min(tx, tz); if (t >= best) break; if (tx < tz) { bx += sx; tx += tdx; } else { bz += sz; tz += tdz; }
    }
    return hs ? { t: best, normal: new THREE.Vector3(n[0], n[1], n[2]), solid: hs } : null;
  }
  /** clip the ray by the shape's planes; writes the normal into q */
  _ray(s, o, d, max, q) {
    let a = 0, b = max, nx = 0, ny = 0, nz = 0, ok = true;
    const cut = (num, den, x, y, z) => { // keep where num + den * t <= 0
      if (Math.abs(den) < 1e-9) { if (num > 0) ok = false; return; } const t = -num / den; if (den < 0) { if (t > a) { a = t; nx = x; ny = y; nz = z; } } else if (t < b) b = t; };
    cut(o.y - s.y1, d.y, 0, 1, 0);
    if (s.k === 1) {
      cut(s.y0 - o.y, -d.y, 0, -1, 0); const ox = o.x - s.cx, oz = o.z - s.cz, A = d.x * d.x + d.z * d.z, H = ox * d.x + oz * d.z, C = ox * ox + oz * oz - s.r * s.r; if (A < 1e-9) { if (C > 0) return null; } else { const D = H * H - A * C; if (D < 0) return null; const r = Math.sqrt(D), t0 = (-H - r) / A, t1 = (-H + r) / A; if (t0 > a) { a = t0; nx = (ox + d.x * t0) / s.r; ny = 0; nz = (oz + d.z * t0) / s.r; } if (t1 < b) b = t1; }
    } else {
      cut(o.x - s.x1, d.x, 1, 0, 0); cut(s.x0 - o.x, -d.x, -1, 0, 0); cut(o.z - s.z1, d.z, 0, 0, 1); cut(s.z0 - o.z, -d.z, 0, 0, -1);
      if (s.k === 2) { const X = s.axis === 'x', L = X ? s.x1 - s.x0 : s.z1 - s.z0, m = (s.yb - s.ya) / L, p0 = X ? o.x - s.x0 : o.z - s.z0, dp = X ? d.x : d.z, l = Math.hypot(1, m); cut(o.y - s.ya - m * p0, d.y - m * dp, X ? -m / l : 0, 1 / l, X ? 0 : -m / l); if (s.thick) cut(s.ya + m * p0 - s.thick - o.y, m * dp - d.y, 0, -1, 0); else cut(s.y0 - o.y, -d.y, 0, -1, 0); } else cut(s.y0 - o.y, -d.y, 0, -1, 0);
    }
    if (!ok || a >= b || b <= 0 || a >= max) return null; if (a <= 0) return null; // started inside: let it out
    q[0] = nx; q[1] = ny; q[2] = nz; return a;
  }
  sight(ax, ay, az, bx, by, bz) { const v = _v.set(bx - ax, by - ay, bz - az), l = v.length(); return !this.raycast(_o.set(ax, ay, az), v.multiplyScalar(1 / (l || 1)), l); }

  /** could a body walk there in a straight line? */
  walkLine(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dz = bz - az, n = Math.ceil(Math.hypot(dx, dz) / 0.45); let y = ay;
    for (let i = 1; i <= n; i++) { const x = ax + dx * i / n, z = az + dz * i / n, g = this.groundAt(x, z, y); if (y - g > STEP) return false; y = g; if (i < n) { _p.x = x; _p.z = z; if (this.push(_p, 0.3, y, 'dead') && Math.hypot(_p.x - x, _p.z - z) > 0.12) return false; } }
    return Math.abs(y - by) < 1.2;
  }
  los(ax, az, bx, bz) { return this.walkLine(ax, 0, az, bx, 0, bz); }

  // ------------------------------------------------------------ rooms
  /** which part of the map a place belongs to: the first room that holds it */
  room(id, x0, z0, x1, z1, y0 = -50, y1 = this.def.roof || 200) { this.rooms.push({ id, x0, z0, x1, z1, y0, y1 }); }
  zoneOfPos(x, z, y = 0) { for (const r of this.rooms) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && y >= r.y0 && y <= r.y1) return r.id; return null; }

  // ------------------------------------------------------------ the way to you
  /** one point per square metre per floor, joined where a body can pass. Closed doors are left in as gaps to be opened */
  buildNav() {
    const W = this.nw = Math.ceil(this.W), D = this.nd = Math.ceil(this.D), X = [], Y = [], Z = [], cell = this.cellNodes = Array.from({ length: W * D }, () => null), doorOf = [], p = { x: 0, z: 0 };
    for (const d of Object.values(this.doors)) for (const s of d.solids) s.off = true;
    for (let cz = 0; cz < D; cz++) for (let cx = 0; cx < W; cx++) {
      const x = cx + 0.5, z = cz + 0.5; if (!this.zoneOfPos(x, z, 1) && !this.rooms.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)) continue;
      const tops = []; for (const s of this._near(x, z)) if (!s.off && !s.body && x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && !(s.k === 1 && (x - s.cx) ** 2 + (z - s.cz) ** 2 > s.r * s.r)) tops.push(this._top(s, x, z));
      tops.sort((a, b) => a - b); let last = -99;
      for (const t of tops) {
        if (t - last < 0.05) continue; last = t; p.x = x; p.z = z; if (this.push(p, 0.42, t + 0.02, 'dead') && Math.hypot(p.x - x, p.z - z) > 0.45) continue;
        const g = this.groundAt(p.x, p.z, t + 0.02, 0.3); if (Math.abs(g - t) > 0.3 || this.groundAt(p.x, p.z, g + 0.01) > g + 0.08) continue; /* buried under something you would step onto */ if (this.push({ x: p.x, z: p.z }, 0.3, g, 'dead')) continue;
        if (!this.zoneOfPos(p.x, p.z, g)) continue; const i = X.length; X.push(p.x); Y.push(g); Z.push(p.z); (cell[cz * W + cx] || (cell[cz * W + cx] = [])).push(i);
        let id = 0; for (const d of Object.values(this.doors)) for (const s of d.solids) if (p.x > s.x0 - 0.45 && p.x < s.x1 + 0.45 && p.z > s.z0 - 0.45 && p.z < s.z1 + 0.45 && g < s.y1 && g > s.y0 - 1.5) id = d.id; doorOf.push(id);
      }
    }
    const N = this.N = X.length; this.X = Float32Array.from(X); this.Y = Float32Array.from(Y); this.Z = Float32Array.from(Z); this.doorOf = Uint8Array.from(doorOf); this.zoneN = X.map((x, i) => this.zoneOfPos(x, Z[i], Y[i]));
    const from = [], to = [], cost = [], kind = [], add = (a, b, c, k) => { from.push(a); to.push(b); cost.push(c); kind.push(k); };
    for (let cz = 0; cz < D; cz++) for (let cx = 0; cx < W; cx++) { const A = cell[cz * W + cx]; if (!A) continue;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if ((!dx && !dz) || cx + dx < 0 || cz + dz < 0 || cx + dx >= W || cz + dz >= D) continue; const C = cell[(cz + dz) * W + cx + dx]; if (!C) continue;
        for (const a of A) for (const b of C) { const h = Y[b] - Y[a], l = Math.hypot(X[b] - X[a], Z[b] - Z[a]);
          if (Math.abs(h) < STEP * 2 + 0.3 && this.walkLine(X[a], Y[a], Z[a], X[b], Y[b], Z[b]) && Math.abs(this.follow(X[a], Y[a], Z[a], X[b], Z[b]) - Y[b]) < 0.2) { add(a, b, l + Math.abs(h) * 0.4, WALK); continue; }
          if (dx && dz) continue; const hi = Math.max(Y[a], Y[b]);
          if ((h > STEP - 0.05 && h <= HOP) || h < -STEP + 0.05) { const lo = h < 0 ? b : a; let clear = Math.abs(this.groundAt(X[lo], Z[lo], hi) - Y[lo]) < 0.3; /* no floor between the two */ for (let i = 1; i <= 4 && clear; i++) { p.x = X[a] + (X[b] - X[a]) * i / 4; p.z = Z[a] + (Z[b] - Z[a]) * i / 4; const x = p.x, z = p.z; if (this.push(p, 0.28, hi, 'dead') && Math.hypot(p.x - x, p.z - z) > 0.1) clear = false; } // the air above must be free, and nothing in between to land on
            if (clear) add(a, b, l + (h > 0 ? 3 : 2 + Math.min(4, -h * 0.4)), h > 0 ? CLAMBER : DROP); } } } }
    // stored by where they lead, so the search can run outward from you
    const M = from.length, start = new Int32Array(N + 1); for (const b of to) start[b + 1]++; for (let i = 0; i < N; i++) start[i + 1] += start[i]; const at = start.slice(); this.eFrom = new Int32Array(M); this.eCost = new Float32Array(M); this.eKind = new Uint8Array(M);
    for (let i = 0; i < M; i++) { const k = at[to[i]]++; this.eFrom[k] = from[i]; this.eCost[k] = cost[i]; this.eKind[k] = kind[i]; } this.eStart = start; this.edges = { from, to, kind };
    this.dist = new Float32Array(N); this.next = new Int32Array(N); this.how = new Uint8Array(N); this.heap = new Int32Array(M + N + 8); this.heapD = new Float32Array(M + N + 8);
    for (const d of Object.values(this.doors)) for (const s of d.solids) s.off = d.open;
  }
  follow(ax, ay, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.45); let y = ay; for (let i = 1; i <= n; i++) y = this.groundAt(ax + (bx - ax) * i / n, az + (bz - az) * i / n, y); return y; }
  nodeAt(x, y, z) {
    const cx = Math.floor(x), cz = Math.floor(z); let best = -1, bd = 1e9;
    for (let r = 0; r <= 3; r++) { for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= this.nw || Z >= this.nd) continue; const C = this.cellNodes[Z * this.nw + X]; if (!C) continue; for (const i of C) { const h = this.Y[i] - y, d = Math.hypot(this.X[i] - x, this.Z[i] - z) + Math.abs(h) * (h > 0.7 ? 6 : 1.5); if (d < bd) { bd = d; best = i; } } } if (best >= 0 && bd < r + 1.2) break; }
    return best;
  }
  computeFlow(px, py, pz) {
    const T = this.flowTo, s = T ? this.nodeAt(T.x, T.y || 0, T.z) : this.nodeAt(px, py, pz); this.dist.fill(1e9); this.next.fill(-1); if (s < 0) return; this.root = s;
    const H = this.heap, V = this.heapD, D = this.dist; let n = 0; const far = this.reach || 1e9; /* a big map is only searched as far as the dead near you need */ const shut = this._shut || (this._shut = new Uint8Array(64)); for (const d of Object.values(this.doors)) shut[d.id] = d.open ? 0 : 1; shut[0] = 0;
    const add = (d, i) => { let k = n++; while (k > 0) { const p = (k - 1) >> 1; if (V[p] <= d) break; V[k] = V[p]; H[k] = H[p]; k = p; } V[k] = d; H[k] = i; };
    D[s] = 0; add(0, s);
    while (n > 0) { const d = V[0], i = H[0]; n--; if (n > 0) { const dv = V[n], hv = H[n]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && V[c + 1] < V[c]) c++; if (V[c] >= dv) break; V[k] = V[c]; H[k] = H[c]; k = c; } V[k] = dv; H[k] = hv; }
      if (d > D[i] + 1e-3) continue; if (d > far) break; for (let e = this.eStart[i]; e < this.eStart[i + 1]; e++) { const a = this.eFrom[e]; if (shut[this.doorOf[a]]) continue; const nd = d + this.eCost[e]; if (nd < D[a] - 1e-4) { D[a] = nd; this.next[a] = i; this.how[a] = this.eKind[e]; add(nd, a); } } }
  }
  distAt(x, y, z) { const n = this.nodeAt(x, y, z); return n < 0 ? 1e9 : this.dist[n]; }
  /** the next place to walk to, straightened out: as far along the way as a body can go in one line */
  route(z) {
    if (z.outside && z.win) return { win: z.win, x: z.win.outX, z: z.win.outZ, y: z.win.y };
    const n = this.nodeAt(z.x, z.y, z.z); if (n < 0 || this.next[n] < 0) return null;
    if (z.path !== undefined && z.pathT > 0 && z.pathN === n) return z.path;
    let a = this.next[n], how = this.how[n]; if (how !== WALK) return (z.pathT = 0, { x: this.X[a], y: this.Y[a], z: this.Z[a], hop: true });
    let far = a; for (let i = z.shy > 0 ? 6 : 0; i < 6; i++) { if (this.how[a] !== WALK || this.next[a] < 0) break; a = this.next[a]; if (!this.walkLine(z.x, z.y, z.z, this.X[a], this.Y[a], this.Z[a])) break; far = a; }
    z.pathN = n; z.pathT = 0.4; return z.path = { x: this.X[far], y: this.Y[far], z: this.Z[far] };
  }
  onFloor() { return true; }

  // ------------------------------------------------------------ things in the world
  static face(f) { return { n: { x: 0, z: -1 }, s: { x: 0, z: 1 }, e: { x: 1, z: 0 }, w: { x: -1, z: 0 } }[f]; }
  /** something you use: its back is at (x, z) and it looks toward f (n, s, e, w) */
  obj(type, x, z, f, extra = {}) { const face = Field.face(f), y = extra.y ?? 0, o = { type, x, z, y, face, yaw: Math.atan2(face.x, face.z), zone: this.zoneOfPos(x + face.x, z + face.z, y + 1), ...extra }; this.objects.push(o); return o; }
  /** a way in that can be boarded up: (x, z) is on the inner face of the wall, f points out */
  window(x, z, f, extra = {}) { const d = Field.face(f); this.windows.push({ x: x + d.x, z: z + d.z, y: 0, dx: d.x, dz: d.z, zone: this.zoneOfPos(x - d.x, z - d.z, (extra.y || 0) + 1), type: 'window', ...extra }); }
  /** a way in nobody can close. hole: crawls out at height my and drops to the floor. ground: digs itself out. fall: comes down from above */
  way(type, x, z, f, extra = {}) { const d = f ? Field.face(f) : { x: 0, z: 0 }, y = extra.y ?? 0, zone = extra.zone || this.zoneOfPos(x + d.x, z + d.z, y + 0.5); this.spawns.push({ type, x, z, y, dx: d.x, dz: d.z, my: extra.my ?? y + 0.4, zone, spawnX: x, spawnZ: z, standX: x + d.x * 1.4, standZ: z + d.z * 1.4, ...extra }); }
  /** boxes: what blocks the way until you pay. slab: the thing you see, how: how it goes away (swing, lift, sink, burst) */
  door(id, cost, zones, x, z, boxes, slab, { how = 'lift', hinge = null, open = 1.75, hx = 0, hz = 0, h = 3, verb = 'Open the door to', y = 0 } = {}) { const solids = boxes.map((b) => this.box(b[0], b[1], b[2], b[3], b[4] ?? -0.5, b[5] ?? 40)); if (!slab.parent) this.group.add(slab); slab.userData.home = slab.position.clone(); this.doors[id] = { id, cost, zones, x, z, y, solids, slab, how, hinge, swing: open, hx, hz, h, verb, open: false, anim: 0, drop: 0 }; }

  finish() {
    for (const w of this.windows) { w.back = { x: w.x, z: w.z }; } this.buildWindows();
    for (const w of this.windows) { w.spawnX = w.x + w.dx * 2.4; w.spawnZ = w.z + w.dz * 2.4; this.spawns.push(w); this.box(w.innerX - 1, w.innerZ - 1, w.innerX + 1, w.innerZ + 1, w.y, w.y + 3, { body: true }); const s = this.solids[this.solids.length - 1]; if (w.dx) { s.x0 = Math.min(w.innerX, w.innerX + w.dx * 2); s.x1 = Math.max(w.innerX, w.innerX + w.dx * 2); } else { s.z0 = Math.min(w.innerZ, w.innerZ + w.dz * 2); s.z1 = Math.max(w.innerZ, w.innerZ + w.dz * 2); } }
    this.buildNav();
  }
  resetState() {
    this.openZones = new Set([this.start]); this.locked = null; this.flowTo = null;
    for (const d of Object.values(this.doors)) { d.open = false; d.anim = 0; d.drop = 0; for (const s of d.solids) s.off = false; d.slab.visible = true; d.slab.position.copy(d.slab.userData.home); d.slab.rotation.set(0, 0, 0); d.slab.scale.setScalar(1); }
    this.resetBoards();
  }
  openDoor(id) { super.openDoor(id); const d = this.doors[id]; if (d) for (const s of d.solids) s.off = true; }
  lockdown() {}
  moveDoors(dt) {
    for (const d of Object.values(this.doors)) { if (!(d.anim > 0 && d.anim < 1)) continue; d.anim = Math.min(1, d.anim + dt * (d.how === 'swing' ? 0.42 : 0.8)); const e = d.anim * d.anim * (3 - 2 * d.anim), h = d.slab.userData.home;
      if (d.how === 'swing') d.slab.rotation.y = e * d.swing; else if (d.how === 'lift') { d.slab.position.y = h.y + e * (d.h + 0.2); if (d.anim >= 1) d.slab.visible = false; }
      else { d.slab.position.y = h.y - e * (d.h + 0.4); d.slab.position.x = h.x + Math.sin(d.anim * 60) * 0.05 * (1 - d.anim); d.slab.rotation.z = Math.sin(d.anim * 9) * 0.03; if (d.anim >= 1) d.slab.visible = false; } }
  }
  spawnPoint() { return this.def.spawn; }

  // ------------------------------------------------------------ lamps
  /** a map may hang as many lamps as it likes: only the ten that matter most from where you stand are real lights (see spread).
   * zones: only seen from these parts of the map. gy: the floor it hangs over */
  lamp(x, y, z, color, base, { powered = false, dist = 40, flicker = 0.05, gy = 0, cone = 0, bulb = null, red = false, decay = 1.2, zones = null, far = false } = {}) {
    const l = { position: new THREE.Vector3(x, y, z), color: new THREE.Color(color), intensity: 0, distance: dist, decay }, o = { l, base: base * 4, powered, flicker, phase: rnd() * 100, gy, dist, bulb, red, zones, far, score: 0, slot: -1, want: 0 }; (red ? this.redLights : this.lights).push(o);
    o.bulb = bulb || new THREE.Object3D(); if (cone) o.coneR = cone; return o;
  }
  updateLights(t, dt, power, blackout = 0) { super.updateLights(t, dt, power, Math.max(blackout, this.snuff || 0)); if (this.eye) this.spread(this.eye, dt); }
  /** hand the real lights to the lamps nearest the eye; one that changes hands goes dark first */
  spread(P, dt) {
    if (!this.pool) { this.pool = []; const n = Math.min(10, this.lights.length + this.redLights.length); for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.2); this.scene.add(l); this.pool.push({ l, o: null, k: 0 }); } this.all = [...this.lights, ...this.redLights]; }
    const Z = this.zoneOfPos(P.x, P.z, P.y - 1) || this.lastZ || this.start; this.lastZ = Z; let n = this.pool.length; const jump = this.lastEye ? this.lastEye.distanceToSquared(P) > 40 : (this.lastEye = new THREE.Vector3(), true); this.lastEye.copy(P);
    for (const o of this.all) { o.want = 0; const d = o.l.position.distanceTo(P), on = o.zones ? o.zones.includes(Z) : P.y > o.gy - 1.5 && P.y < o.l.position.y + 7; o.score = !on || (o.l.intensity < 0.02 && !o.red) ? 0 : o.far ? 9e9 : o.base * (o.red ? 0.6 : 1) * (o.slot >= 0 ? 1.25 : 1) / (4 + d * d * 0.35) * (d > o.dist + 22 ? 0 : 1); }
    while (n-- > 0) { let b = null; for (const o of this.all) if (!o.want && o.score > 0 && (!b || o.score > b.score)) b = o; if (!b) break; b.want = 1; }
    for (let i = 0; i < this.pool.length; i++) { const S = this.pool[i]; if (S.o && !S.o.want) { S.k = jump ? 0 : S.k - dt * 5; if (S.k <= 0) { S.o.slot = -1; S.o = null; S.k = 0; } } if (!S.o) for (const o of this.all) if (o.want && o.slot < 0) { S.o = o; o.slot = i; S.k = jump ? 1 : 0; break; } if (S.o && S.o.want) S.k = Math.min(1, S.k + dt * 4); const o = S.o; if (!o) { S.l.intensity = 0; continue; } S.l.position.copy(o.l.position); S.l.color.copy(o.l.color); S.l.distance = o.l.distance; S.l.decay = o.l.decay; S.l.intensity = o.l.intensity * S.k; }
  }
}
const _v = new THREE.Vector3(), _o = new THREE.Vector3(), _p = { x: 0, z: 0 };
