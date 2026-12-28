// NIGHTLINE: procedural night city "Port Halcyon": layout, collision, road graph, meshes
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildingShader, signShader } from './shaders.js';

import { Net, mulberry, hillH, districtOf, zoneAt, shore, Z, ZNAME, QUARTERS, LAND, MAP, MOUNDS, B, N, RW, HW, HWY_Z, DOCK_X, TUN0, TUN1 } from './net.js';
import { GroundMap, groundShader } from './ground.js';
import { Quarters } from './quarters.js';
import { makeSignAtlas, SIGN_H, SIGN_V } from './signs.js';
import { inkU } from './inkglsl.js';
import { plan } from './net.js';
import { SPOTS, portRegion, portTurf } from './portplan.js';
/** places to go to by name */
export const places = () => (plan() ? SPOTS : Object.values(QUARTERS)).map((q) => ({ name: q.name, x: q.x, z: q.z }));
export { mulberry, hillH, districtOf, B, N, RW, HW, HWY_Z, DOCK_X, TUN0, TUN1 };
const SQ2 = Math.SQRT2;
const inOld = (x, z) => x > -RW - 5 && x < DOCK_X && z > HWY_Z - HW - 2 && z < N * B + RW + 5;
export function regionName(x, z, y = 0) {
  if (plan()) return portRegion(x, z);
  if (y > 5 && z > 1262 && x > -240 && y > hillH(x, z) + 3) return 'The High Road'; if (!inOld(x, z)) { if (Math.abs(shore(x, z)) < 48 && x < 0) return 'River Sallow'; const k = ZNAME[zoneAt(x, z)]; return QUARTERS[k] ? QUARTERS[k].name : LAND[k]; }
  if (z < -RW - 2) return x > TUN0 && x < TUN1 ? 'Expressway tunnel' : 'South Expressway';
  if (x > N * B + RW) return 'The Docks';
  const i = Math.floor(x / B), j = Math.floor(z / B);
  const d = districtOf(Math.min(N - 1, Math.max(0, i)), Math.min(N - 1, Math.max(0, j)));
  return { park: 'Greenline Park', harbor: 'Harbor Front', hills: 'West Heights', downtown: 'Downtown', uptown: 'Neon Mile', mid: 'Midtown' }[d];
}
/** which crew's streets are these? */
export function turfOf(x, z) {
  if (plan()) return portTurf(x, z);
  if (!inOld(x, z)) return 'express';
  if (z < -RW - 2 || x > N * B + RW) return 'express';
  const d = districtOf(Math.min(N - 1, Math.max(0, Math.floor(x / B))), Math.min(N - 1, Math.max(0, Math.floor(z / B))));
  return { harbor: 'harbor', hills: 'heights', downtown: 'neon', uptown: 'neon', mid: 'mid', park: 'mid' }[d];
}
const CUT_NAMES = ['Tin Alley', 'Needle Row', 'Cat Walk', 'Low Door', 'Soap Lane', 'Copper Cut', 'Quiet Street', 'Fishbone', 'Nine Steps', 'Lantern Way', 'Old Press', 'Dripping Lane', 'Pepper Yard', 'Glass Hands', 'Button Court', 'The Gutter', 'Short Change', 'Milk Run', 'Wet Paint', 'Tailor Gap', 'Paper Mill', 'Long Shadow', 'Knife Edge', 'Rope Walk', 'Hollow Way', 'Black Kettle', 'Sleepers', 'Cold Store', 'Coin Slot', 'Penny Lift', 'Thin Air', 'Two Doors', 'Laundry Pass', 'Backstage', 'The Notch', 'Bell Yard', 'Spare Key', 'Last Orders', 'Rain Shadow', 'Match Lane', 'Elbow', 'Rust Belt'];

// ---------- collision world ----------
export class BoxHash {
  constructor(cell = 40) { this.cell = cell; this.map = new Map(); this.boxes = []; }
  add(b) {
    const i = this.boxes.length; this.boxes.push(b);
    const c = this.cell;
    for (let cx = Math.floor(b.minX / c); cx <= Math.floor(b.maxX / c); cx++)
      for (let cz = Math.floor(b.minZ / c); cz <= Math.floor(b.maxZ / c); cz++) {
        const k = cx * 10007 + cz; let a = this.map.get(k); if (!a) this.map.set(k, a = []); a.push(i);
      }
  }
  query(x, z) { return this.map.get(Math.floor(x / this.cell) * 10007 + Math.floor(z / this.cell)) || EMPTY; }
}
const EMPTY = [];

export class City {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.rng = mulberry(1337); this.rng2 = mulberry(4242); // rng decides the street plan (never changes), rng2 only decoration
    this.cuts = []; this.props = []; this.upper = []; this.roofs = []; this.signUse = [[], []];
    if (!opts.bare) { this.graph = new Net(); this.gm = new GroundMap(this.graph); }
    this.hash = new BoxHash(40);
    this.ramps = [];
    this.fogUniforms = { uFogColor: { value: new THREE.Color(0x0b0a18) }, uFogDensity: { value: 0.0019 } };
    this.timeUniform = { value: 0 };
    this.instances = []; // building instance data
    this.signs = { pos: [], uv: [], flick: [], idx: [] };
    this.trims = []; this.redLights = [];
    this.lamps = []; this.trees = [];
    this.group = new THREE.Group(); scene.add(this.group); if (opts.bare) return; // the Old Port fills the rest in itself
    this._layout();
    this.quarters = new Quarters(this, this.gm);
    this._buildMeshes(opts);
  }

  // =========== queries ===========
  rampH(r, x, z) {
    const dx = x - r.x, dz = z - r.z;
    const u = dx * r.dx + dz * r.dz + r.len / 2, v = dx * r.dz - dz * r.dx;
    if (u < 0 || u > r.len || Math.abs(v) > r.w / 2) return -1;
    return r.h * u / r.len;
  }
  groundAt(x, z, y = 0) {
    let h = hillH(x, z);
    if (!this.noRamps) for (const r of this.ramps) {
      if (Math.abs(x - r.x) > 14 || Math.abs(z - r.z) > 14) continue;
      const rh = this.rampH(r, x, z);
      if (rh > h && rh <= y + 0.9) h = rh;
    }
    const list = this.hash.query(x, z);
    for (let k = 0; k < list.length; k++) {
      const b = this.hash.boxes[list[k]];
      if (b.o) continue; if (b.walk && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && b.top <= y + 0.9 && b.top > h) h = b.top;
    }
    const D = this.deck, L = D && y > -0.6 ? D.grid.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) : null;
    if (L) for (let n = 0; n < L.length; n++) {
      const a = D.rows[L[n]], b = D.rows[L[n] + 1], u = (x - a.p.x) * a.rz - (z - a.p.z) * a.rx, v = (b.p.x - x) * b.rz - (b.p.z - z) * b.rx; if (u < 0 || v < 0) continue; const f = u / (u + v || 1);
      if (Math.abs((x - a.p.x - (b.p.x - a.p.x) * f) * a.rx + (z - a.p.z - (b.p.z - a.p.z) * f) * a.rz) > D.W + 0.9) continue; const e = a.p.y + (b.p.y - a.p.y) * f; if (e > h && e <= y + 0.9) h = e;
    }
    return h;
  }
  /** a box that stands at an angle: centre, direction of its length, half sizes */
  addObb(x, z, ux, uz, hl, hd, bot, top, ramp = false) { const l = Math.hypot(ux, uz); ux /= l; uz /= l; const ex = Math.abs(ux) * hl + Math.abs(uz) * hd, ez = Math.abs(uz) * hl + Math.abs(ux) * hd; this.hash.add({ minX: x - ex, maxX: x + ex, minZ: z - ez, maxZ: z + ez, bot, top, walk: false, o: true, ramp, x, z, ux, uz, hl, hd }); }
  /** circle vs static boxes. returns deepest contact {nx,nz,pen} or null; calls cb for each contact */
  collideCircle(x, z, y, r, out) {
    const list = this.hash.query(x, z);
    let n = 0;
    for (let k = 0; k < list.length; k++) {
      const b = this.hash.boxes[list[k]];
      if (y > b.top - (b.ramp ? 0.9 : 0.35) || y + 1.4 < b.bot || (b.ramp && this.noRamps)) continue;
      if (b.o) {
        const px = x - b.x, pz = z - b.z, u = px * b.ux + pz * b.uz, v = -px * b.uz + pz * b.ux, au = Math.abs(u) - b.hl, av = Math.abs(v) - b.hd; if (au > r || av > r) continue; let nu, nv, pen; if (au <= 0 && av <= 0) { if (au > av) { nu = Math.sign(u) || 1; nv = 0; pen = r - au; } else { nu = 0; nv = Math.sign(v) || 1; pen = r - av; } } else { const du = Math.max(0, au), dv = Math.max(0, av), d = Math.hypot(du, dv); if (d > r) continue; nu = Math.sign(u) * du / d; nv = Math.sign(v) * dv / d; pen = r - d; }
        const o = out[n] || (out[n] = {}); n++; o.nx = nu * b.ux - nv * b.uz; o.nz = nu * b.uz + nv * b.ux; o.pen = pen; if (n >= 4) break; continue;
      }
      const cx = Math.max(b.minX, Math.min(x, b.maxX)), cz = Math.max(b.minZ, Math.min(z, b.maxZ));
      let dx = x - cx, dz = z - cz; let d2 = dx * dx + dz * dz;
      if (d2 > r * r) continue;
      let nx, nz, pen;
      if (d2 < 1e-6) { // inside: push out along min axis
        const l = x - b.minX, rr = b.maxX - x, f = z - b.minZ, bk = b.maxZ - z;
        const m = Math.min(l, rr, f, bk);
        if (m === l) { nx = -1; nz = 0; pen = l + r; } else if (m === rr) { nx = 1; nz = 0; pen = rr + r; }
        else if (m === f) { nx = 0; nz = -1; pen = f + r; } else { nx = 0; nz = 1; pen = bk + r; }
      } else { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = r - d; }
      const o = out[n] || (out[n] = {}); n++; o.nx = nx; o.nz = nz; o.pen = pen;
      if (n >= 4) break;
    }
    return n;
  }
  pointBlocked(x, z, y) {
    const list = this.hash.query(x, z);
    for (let k = 0; k < list.length; k++) { const b = this.hash.boxes[list[k]]; if (y < b.top && y > b.bot - 1 && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && (!b.o || (Math.abs((x - b.x) * b.ux + (z - b.z) * b.uz) < b.hl && Math.abs((z - b.z) * b.ux - (x - b.x) * b.uz) < b.hd))) return true; }
    return false;
  }

  // =========== layout ===========
  addBox(x0, z0, x1, z1, bot, top, walk = false) { this.hash.add({ minX: x0, minZ: z0, maxX: x1, maxZ: z1, bot, top, walk }); }
  building(x0, z0, x1, z1, h, style, lit, tint, collide = true, base = null) {
    if (base === null) base = Math.min(hillH(x0, z0), hillH(x1, z0), hillH(x0, z1), hillH(x1, z1)) - (hillH((x0 + x1) / 2, (z0 + z1) / 2) > 0 ? 1.5 : 0);
    this.instances.push({ x0, z0, x1, z1, base, h, style, seed: this.rng() * 100, lit, tint });
    if (collide) this.addBox(x0, z0, x1, z1, base - 2, base + h, style === 3);
    return { x0, z0, x1, z1, base, top: base + h };
  }
  // a drivable alley: remembered so finding it can be rewarded, and dressed with things to drive through
  _cut(i, j, alongX, ax, az, gap, x0, x1, z0, z1) {
    const c = alongX ? { x0: i * B + RW, x1: (i + 1) * B - RW, z0: az, z1: az + gap } : { x0: ax, x1: ax + gap, z0: j * B + RW, z1: (j + 1) * B - RW };
    const mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2;
    if (this.hitsDiag(mx - 14, mz - 14, mx + 14, mz + 14, RW)) return; // a boulevard runs through it: not much of a secret
    this.cuts.push({ ...c, id: `${i}.${j}`, name: CUT_NAMES[this.cuts.length % CUT_NAMES.length], alongX });
    const r = this.rng2, n = 3 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) { const a = (r() - 0.5) * 44, s = (r() < 0.5 ? -1 : 1) * (2.4 + r() * 1.3); this.props.push({ kind: Math.floor(r() * 3), x: alongX ? mx + a : mx + s, z: alongX ? mz + s : mz + a, yaw: r() * 6 }); }
  }
  hitsDiag(x0, z0, x1, z1, m = RW + 2) {
    const k = m * SQ2;
    if (x0 - z1 < k && x1 - z0 > -k && x1 > -5 && z1 > -5 && x0 < N * B + 5 && z0 < N * B + 5) return true;
    const s0 = x0 + z0 - N * B, s1 = x1 + z1 - N * B;
    if (s0 < k && s1 > -k && x1 > -5 && z1 > -5 && x0 < N * B + 5 && z0 < N * B + 5) return true;
    return false;
  }
  _layout() {
    const R = this.rng, P = 2.5;
    const rr = (a, b) => a + R() * (b - a);
    this.blockTypes = new Uint8Array(16 * 16 * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const d = districtOf(i, j);
      const t = { park: 1, harbor: 2, hills: 3 }[d] || 0;
      this.blockTypes[(j * 16 + i) * 4] = t;
      const x0 = i * B + RW + P, x1 = (i + 1) * B - RW - P, z0 = j * B + RW + P, z1 = (j + 1) * B - RW - P;
      const W = x1 - x0;
      const tryB = (a, b, c, e, h, style, lit, tint) => {
        if (c - a < 3 || e - b < 3) return null;
        if (this.hitsDiag(a, b, c, e)) return null;
        return this.building(a, b, c, e, h, style, lit, tint);
      };
      const cdist = Math.hypot(i + 0.5 - 6, j + 0.5 - 6);
      if (d === 'downtown' || d === 'uptown') {
        const gap = 7;
        const half = (W - gap) / 2;
        const lots = [[x0, z0], [x0 + half + gap, z0], [x0, z0 + half + gap], [x0 + half + gap, z0 + half + gap]];
        const merge = R() < 0.3 && d === 'downtown';
        if (merge) {
          const ins = rr(2, 6), h = rr(110, 190) * (1 - cdist * 0.08);
          const b = tryB(x0 + ins, z0 + ins, x1 - ins, z1 - ins, h, 0, rr(0.35, 0.6), Math.floor(R() * 6));
          if (b) this._tower(b, true);
          else this._lotsFallback(lots, half, d, cdist, tryB);
        } else this._lotsFallback(lots, half, d, cdist, tryB);
      } else if (d === 'mid') {
        if (R() < 0.6) { // alley through the block
          const alongX = R() < 0.5, gap = 9, depth = (W - gap) / 2;
          this._cut(i, j, alongX, x0 + depth, z0 + depth, gap, x0, x1, z0, z1);
          for (let s = 0; s < 2; s++) {
            let pos = 0;
            while (pos < W - 4) {
              const len = Math.min(W - pos, rr(12, 26));
              const h = rr(10, 38), lit = rr(0.25, 0.55), tint = Math.floor(R() * 6);
              const o = s ? depth + gap : 0;
              const bb = alongX ? tryB(x0 + pos, z0 + o, x0 + pos + len, z0 + o + depth, h, 1, lit, tint)
                : tryB(x0 + o, z0 + pos, x0 + o + depth, z0 + pos + len, h, 1, lit, tint);
              if (bb) this._decorate(bb, 'mid');
              pos += len + (R() < 0.25 ? 2.5 : 0);
            }
          }
        } else {
          const nx = 2, nz = 2, cw = W / nx;
          for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
            const h = rr(12, 45);
            const bb = tryB(x0 + a * cw, z0 + b * cw, x0 + (a + 1) * cw - (R() < 0.3 ? 3 : 0), z0 + (b + 1) * cw, h, 1, rr(0.25, 0.55), Math.floor(R() * 6));
            if (bb) this._decorate(bb, 'mid');
          }
        }
      } else if (d === 'harbor') {
        if ((i + j) % 2 === 0) { // container yard: rows with lanes
          for (let row = 0; row < 4; row++) {
            const zz = z0 + row * (W / 4) + 1;
            for (let col = 0; col < 4; col++) {
              if (R() < 0.18) continue;
              const xx = x0 + col * 15;
              const stack = 1 + Math.floor(R() * 3);
              if (this.hitsDiag(xx, zz, xx + 12.2, zz + 2.6)) continue;
              for (let s = 0; s < stack; s++) this.building(xx, zz, xx + 12.2, zz + 2.6, 2.6, 3, 0, Math.floor(R() * 5), false, s * 2.6);
              // the whole stack is one walkable collision box
              this.addBox(xx, zz, xx + 12.2, zz + 2.6, -2, stack * 2.6, true);
            }
          }
        } else {
          const h = rr(10, 16);
          const b1 = tryB(x0, z0, x1, z0 + W * 0.45, h, 2, 0.6, 2 + Math.floor(R() * 2));
          const b2 = tryB(x0, z0 + W * 0.58, x1 - rr(0, 15), z1, rr(9, 14), 2, 0.6, 4);
          [b1, b2].forEach((b) => b && this._decorate(b, 'harbor'));
        }
      } else if (d === 'hills') {
        for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
          const cw = W / 3, ch = W / 2;
          const xa = x0 + a * cw + 2, za = z0 + b * ch + 2;
          const bb = tryB(xa, za, xa + cw - 4, za + ch - 4, rr(7, 18), 1, rr(0.3, 0.6), 1 + Math.floor(R() * 3));
          if (bb) this._decorate(bb, 'hills');
        }
      } else if (d === 'park') {
        this.cuts.push({ id: `p${i}.${j}`, name: 'Greenline Park', x0: i * B + RW, x1: (i + 1) * B - RW, z0: (z0 + z1) / 2 - 8, z1: (z0 + z1) / 2 + 8, alongX: true });
        for (let k = 0; k < 28; k++) {
          const tx = rr(x0, x1), tz = rr(z0, z1);
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
          if (Math.abs(tx - cx) < 8 || Math.abs(tz - cz) < 8) continue; // paths through the middle
          if (this.hitsDiag(tx - 1, tz - 1, tx + 1, tz + 1)) continue;
          const s = rr(0.8, 1.4);
          this.trees.push({ x: tx, z: tz, s, y: hillH(tx, tz) });
          this.addBox(tx - 0.5, tz - 0.5, tx + 0.5, tz + 0.5, -1, 6);
        }
      }
    }
    // ---- south industrial strip between highway and city ----
    const sz0 = HWY_Z + HW + 2, sz1 = -RW - 4;
    for (const [a, b] of [[RW + 3, 6 * B - RW - 3], [6 * B + RW + 3, N * B - RW - 3]]) {
      let x = a;
      while (x < b - 10) {
        const len = Math.min(b - x, rr(30, 70));
        const bb = this.building(x, sz0 + rr(0, 6), x + len, sz1 - rr(0, 10), rr(8, 18), 2, 0.5, Math.floor(R() * 6));
        this._decorate(bb, 'harbor');
        x += len + rr(4, 10);
      }
    }
    // ---- barriers ----
    const wall = (x0, z0, x1, z1, h, vis = true) => { const m = x1 - x0 < 2 && z1 - z0 > 8 ? Math.ceil((z1 - z0) / 4) : 1; let up = false; for (let k = 0; k <= m && m > 1; k++) if (hillH(x0, z0 + (z1 - z0) * k / m) > 0) up = true; if (!up) this.addBox(x0, z0, x1, z1, -2, h); else for (let k = 0; k < m; k++) { const a = z0 + (z1 - z0) * k / m, b = z0 + (z1 - z0) * (k + 1) / m; this.addBox(x0, a, x1, b, -2, h + Math.max(hillH(x0, a), hillH(x0, b))); } // it climbs with the hill
      if (vis) this.walls.push([x0, z0, x1, z1, h]); };
    this.walls = [];
    // low walls round the old centre, open wherever a road leaves it
    const line = (ax, at, th, from, to, holes, h) => { let p = from; for (const [c, w] of holes) { const q = c - w; if (q > p) (ax ? wall(p, at, q, at + th, h) : wall(at, p, at + th, q, h)); p = c + w; } if (to > p) (ax ? wall(p, at, to, at + th, h) : wall(at, p, at + th, to, h)); };
    line(true, HWY_Z - HW - 1.2, 1.2, 14, DOCK_X, [[6 * B, 12.5], [N * B, 13]], 1.2);
    line(true, HWY_Z + HW, 1.2, -13, N * B - RW - 6, [[0, RW + 6], [6 * B, RW + 6]], 1.2);
    wall(TUN0, HWY_Z - HW - 1.2, TUN1, HWY_Z - HW, 8, false); wall(TUN0, HWY_Z + HW, TUN1, HWY_Z + HW + 1.2, 8, false);
    line(false, -RW - 6, 1.2, HWY_Z + HW, N * B + RW + 6, [[3 * B, 11], [6 * B, 11], [9 * B, 11]], 1.1);
    line(true, N * B + RW + 4, 1.2, -RW - 6, DOCK_X + 2, [[-4, 12], [8 * B, 12], [N * B, 13]], 1.1);
    wall(DOCK_X, HWY_Z - HW - 2, DOCK_X + 1.2, N * B + RW + 6, 1.0);
    // ---- outer skyline ring (no collision) ----
    const ring = (x0, z0, x1, z1, hmin, hmax) => {
      for (let k = 0; k < 40; k++) {
        const w = rr(14, 40), dd = rr(14, 40), x = rr(x0, x1), z = rr(z0, z1);
        this.building(x, z, x + w, z + dd, rr(hmin, hmax), R() < 0.5 ? 0 : 1, rr(0.2, 0.5), Math.floor(R() * 6), false, 0);
      }
    };
    ring(1290, -1300, 1540, 2000, 30, 200); ring(1290, -200, 1500, N * B + 300, 30, 220); // across the water
    // ---- docks: cranes ----
    this.cranes = [];
    for (const cz of [1.5 * B, 4.5 * B, 7.5 * B, 10.5 * B]) {
      const cx = DOCK_X - 14;
      this.cranes.push({ x: cx, z: cz });
      for (const [ox, oz] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) this.addBox(cx + ox - 0.7, cz + oz - 0.7, cx + ox + 0.7, cz + oz + 0.7, -1, 30);
    }
    // ---- ramps ----
    const ramp = (this.addRamp = (x, z, yaw, len = 16, w = 7, h = 2.2) => {
      const r = { x, z, dx: Math.sin(yaw), dz: Math.cos(yaw), len, w, h, yaw };
      this.ramps.push(r);
      // back face blocker (thin box at the high end)
      const ex = x + r.dx * len / 2, ez = z + r.dz * len / 2;
      const bx = Math.abs(r.dx) > 0.5 ? 0.4 : w / 2, bz = Math.abs(r.dx) > 0.5 ? w / 2 : 0.4;
      if (Math.abs(r.dx) < 0.01 || Math.abs(r.dz) < 0.01) this.hash.add({ minX: ex - bx, minZ: ez - bz, maxX: ex + bx, maxZ: ez + bz, bot: -1, top: h, walk: false, ramp: true });
      else this.addObb(ex, ez, r.dz, -r.dx, w / 2, 0.4, -1, h, true);
    });
    ramp(3 * B - 4.5, 1.5 * B, 0);
    ramp(8 * B + 4.5, 2.5 * B, Math.PI);
    ramp(1.5 * B, 5 * B + 4.5, Math.PI / 2);
    ramp(10.5 * B, 3 * B - 4.5, -Math.PI / 2);
    ramp(2.5 * B, 3.5 * B - 14, 0, 16, 8, 2.8);         // park launch
    ramp(8.5 * B, 9.5 * B - 14, 0, 16, 8, 2.8);         // park launch
    ramp(1 * B + 4.5, 1.6 * B, 0, 16, 7, 2.4);
    ramp(7 * B - 4.5, 11.5 * B, Math.PI, 16, 7, 2.4);
    ramp(11 * B + 4.5, 7.5 * B, 0, 16, 7, 2.0);
    ramp(2.4 * B + 3, 2.4 * B - 3, Math.PI / 4, 18, 7, 2.6); // diagonal
    ramp(5.5 * B, N * B - 4.5, Math.PI / 2, 16, 7, 2.2);
    ramp(DOCK_X - 30, 9 * B, Math.PI, 16, 7, 2.4);
    // ---- street lamps ----
    for (let r = 0; r <= N; r++) for (let k = 0; k < N * 2; k++) {
      const s = k * 40 + 20;
      for (const side of [-1, 1]) {
        this._lamp(r * B + side * (RW + 0.6), s, side > 0 ? -Math.PI / 2 : Math.PI / 2);
        this._lamp(s, r * B + side * (RW + 0.6), side > 0 ? Math.PI : 0);
      }
    }
    // no post in the mouth of a side street
    const G = this.graph, mouth = (x, z) => !!G && G.E.some((e) => { if (e.deck) return false; const p = G.nodes[e.a], q = G.nodes[e.b], ux = (q.x - p.x) / e.d, uz = (q.z - p.z) / e.d, t = (x - p.x) * ux + (z - p.z) * uz; return t > 0 && t < e.d && Math.abs((x - p.x) * uz - (z - p.z) * ux) < e.hw + 0.4; });
    for (let x = -40; x < DOCK_X; x += 40) {
      if (x > TUN0 - 10 && x < TUN1 + 10) continue;
      for (const [z, rot] of [[HWY_Z - HW - 0.6, 0], [HWY_Z + HW + 0.6, Math.PI]]) if (!mouth(x, z)) this.lamps.push({ x, z, y: 0, rot, hw: true });
    }
  }
  _lamp(x, z, rot) {
    // skip lamps on diagonal roads and outside
    if (Math.abs(x - z) < RW * SQ2 + 1 && x > 0 && z > 0 && x < N * B && z < N * B) return;
    if (Math.abs(x + z - N * B) < RW * SQ2 + 1 && x > 0 && z > 0 && x < N * B && z < N * B) return;
    if (this.pointBlocked(x, z, 1)) return;
    this.lamps.push({ x, z, y: hillH(x, z), rot });
  }
  _lotsFallback(lots, half, d, cdist, tryB) {
    const R = this.rng, rr = (a, b) => a + R() * (b - a);
    for (const [lx, lz] of lots) {
      const ins = rr(0.5, 3);
      const tall = d === 'downtown' ? rr(55, 150) * (1.2 - cdist * 0.12) : rr(28, 80);
      const b = tryB(lx + ins, lz + ins, lx + half - ins, lz + half - ins, tall, d === 'downtown' ? 0 : (R() < 0.5 ? 0 : 1), rr(0.3, 0.6), Math.floor(R() * 6));
      if (b) this._tower(b, d === 'downtown');
    }
  }
  _tower(b, big) {
    const R = this.rng, rr = (a, c) => a + R() * (c - a);
    const h = b.top - b.base;
    if (h > 60 && R() < 0.75) {
      const s = rr(0.15, 0.3), w = b.x1 - b.x0, dd = b.z1 - b.z0;
      const t = { x0: b.x0 + w * s, z0: b.z0 + dd * s, x1: b.x1 - w * s, z1: b.z1 - dd * s };
      const th = rr(12, h * 0.35);
      this.building(t.x0, t.z0, t.x1, t.z1, th, 0, rr(0.3, 0.6), Math.floor(R() * 6), false, b.top);
      const top = b.top + th, r2 = this.rng2;
      if (r2() < 0.55 && th > 14) { // one more, narrower, eight-sided tier
        const g = 0.16 + r2() * 0.1, tw = t.x1 - t.x0, td = t.z1 - t.z0;
        this.upper.push({ x0: t.x0 + tw * g, z0: t.z0 + td * g, x1: t.x1 - tw * g, z1: t.z1 - td * g, base: top, h: 5 + r2() * th * 0.5, style: 0, seed: r2() * 100, lit: 0.4 + r2() * 0.4, tint: Math.floor(r2() * 10) });
      }
      if (R() < 0.6) this._trim(t.x0, t.z0, t.x1, t.z1, top);
      if (h > 90) this.redLights.push([(t.x0 + t.x1) / 2, top + 1.5, (t.z0 + t.z1) / 2]);
      if (R() < 0.5) { // spire
        const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2;
        this.building(cx - 0.6, cz - 0.6, cx + 0.6, cz + 0.6, rr(10, 30), 2, 0, 2, false, top);
        this.redLights.push([cx, top + 30, cz]);
      }
    }
    if (R() < 0.55 && this.rng2() < 0.45) this._trim(b.x0, b.z0, b.x1, b.z1, b.top);
    if (R() < 0.35) { // vertical corner strips
      const c = this._neonColor();
      for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z1]]) this.trims.push({ x, z, y: b.base + h / 2, sx: 0.25, sy: h, sz: 0.25, c });
    }
    this._decorate(b, big ? 'downtown' : 'mid');
  }
  _neonColor() { const P = [0x00e5ff, 0xff2a9a, 0xb03aff, 0xff8a1a, 0x2aff8a, 0x3a6aff, 0xff3040]; return P[Math.floor(this.rng() * P.length)]; }
  _trim(x0, z0, x1, z1, y) {
    const c = this._neonColor(), t = 0.35;
    this.trims.push({ x: (x0 + x1) / 2, z: z0, y, sx: x1 - x0, sy: t, sz: t, c });
    this.trims.push({ x: (x0 + x1) / 2, z: z1, y, sx: x1 - x0, sy: t, sz: t, c });
    this.trims.push({ x: x0, z: (z0 + z1) / 2, y, sx: t, sy: t, sz: z1 - z0, c });
    this.trims.push({ x: x1, z: (z0 + z1) / 2, y, sx: t, sy: t, sz: z1 - z0, c });
  }
  // neon signs on road-facing facades
  _decorate(b, kind) {
    const R = this.rng;
    const h = b.top - b.base;
    const faces = [];
    const cellX = Math.floor(((b.x0 + b.x1) / 2) / B), cellZ = Math.floor(((b.z0 + b.z1) / 2) / B);
    const edge = (v, lo) => v - lo;
    if (edge(b.x0, cellX * B + RW) < 7) faces.push({ nx: -1, nz: 0, x: b.x0, z: (b.z0 + b.z1) / 2, len: b.z1 - b.z0 });
    if ((cellX + 1) * B - RW - b.x1 < 7) faces.push({ nx: 1, nz: 0, x: b.x1, z: (b.z0 + b.z1) / 2, len: b.z1 - b.z0 });
    if (edge(b.z0, cellZ * B + RW) < 7) faces.push({ nx: 0, nz: -1, x: (b.x0 + b.x1) / 2, z: b.z0, len: b.x1 - b.x0 });
    if ((cellZ + 1) * B - RW - b.z1 < 7) faces.push({ nx: 0, nz: 1, x: (b.x0 + b.x1) / 2, z: b.z1, len: b.x1 - b.x0 });
    if (!faces.length) { if (kind === 'harbor' || kind === 'hills') faces.push({ nx: 0, nz: -1, x: (b.x0 + b.x1) / 2, z: b.z0, len: b.x1 - b.x0 }); else return; }
    const p = { downtown: 0.9, mid: 0.85, harbor: 0.5, hills: 0.35 }[kind] || 0.5;
    for (const f of faces) {
      if (R() > p) continue;
      const w = Math.min(f.len * 0.75, 6 + R() * 7), hh = w / 4;
      const y = b.base + Math.min(4.5 + R() * 8, Math.max(4.5, h - hh - 1));
      const off = (R() - 0.5) * Math.max(0, f.len - w - 2);
      const cx = f.x + f.nx * 0.25 + (f.nz !== 0 ? off : 0), cz = f.z + f.nz * 0.25 + (f.nx !== 0 ? off : 0);
      this._signQuad(cx, y, cz, f.nx, f.nz, w, hh, this._cellH(cx, cz), R() < 0.15 ? 1 + R() * 3 : 0);
      if (R() < 0.45 && kind !== 'hills') { // vertical blade sign
        const along = (R() - 0.5) * (f.len - 4);
        const bx = f.x + (f.nz !== 0 ? along : 0) + f.nx * 1.4, bz = f.z + (f.nx !== 0 ? along : 0) + f.nz * 1.4;
        const by = b.base + 4 + R() * Math.min(10, Math.max(0, h - 12));
        // blade is perpendicular to facade: its normal is along the facade
        const pnx = f.nz !== 0 ? 1 : 0, pnz = f.nx !== 0 ? 1 : 0;
        const cell = this._cellV(bx, bz);
        this._signQuad(bx, by, bz, pnx, pnz, 1.5, 6, cell, 0);
        this._signQuad(bx, by, bz, -pnx, -pnz, 1.5, 6, cell, 0);
      }
    }
    // rooftop billboard on tall towers
    if (kind === 'downtown' && h > 50 && R() < 0.55) {
      const f = faces[Math.floor(R() * faces.length)];
      const w = Math.min(f.len * 0.85, 26), hh = w / 4;
      this._signQuad(f.x - f.nx * 2, b.top + hh / 2 + 0.6, f.z - f.nz * 2, f.nx, f.nz, w, hh, this._cellH(f.x, f.z), 0);
    }
  }
  // every sign takes the design whose nearest copy is furthest away, so the same name never shows up twice on one street
  _pickCell(list, n, x, z) {
    let best = 0, bd = -1;
    const s = Math.floor(this.rng() * n);
    for (let q = 0; q < n; q++) { const k = (s + q) % n; let d = 1e9; for (const u of (list[k] || EMPTY)) d = Math.min(d, Math.hypot(u[0] - x, u[1] - z)); if (d > bd) { bd = d; best = k; if (d > 1e8) break; } }
    (list[best] = list[best] || []).push([x, z]); return best;
  }
  _cellH(x, z) { const i = this._pickCell(this.signUse[0], SIGN_H, x, z); return [(i % 8) / 8, 1 - (Math.floor(i / 8) + 1) * 128 / 2048, 1 / 8, 128 / 2048]; }
  _cellV(x, z) { const i = this._pickCell(this.signUse[1], SIGN_V, x, z); return [i / 32, 0, 1 / 32, 512 / 2048]; }
  _signQuad(cx, cy, cz, nx, nz, w, h, cell, flick, S = this.signs) {
    const base = S.pos.length / 3;
    const rx = -nz, rz = nx; // right vector when looking at face from outside
    // tangent "right" when viewed from the front (normal toward viewer): right = up x n
    const r = [nz, 0, -nx];
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      S.pos.push(cx + r[0] * sx * w / 2, cy + sy * h / 2, cz + r[2] * sx * w / 2);
      S.uv.push(cell[0] + (sx > 0 ? cell[2] : 0), cell[1] + (sy > 0 ? cell[3] : 0));
      S.flick.push(flick);
    }
    S.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // =========== meshes ===========
  _buildMeshes(opts) {
    const g = this.group;
    // ---- ground: one mirror plane under everything, hills laid over it, the High Road above it ----
    const gm = this.gm; for (const l of this.lamps) { const c = l.hw ? null : oldLamp(l.x, l.z); if (!c) continue; const lx = l.x + Math.sin(l.rot) * 3.1, lz = l.z + Math.cos(l.rot) * 3.1; gm.lamp(lx, lz, 7.4, c, 2.4); gm.lamp(lx, lz, 24, c, 0.2); }
    { const h = [1, 0.5, 0.16]; for (let z = -40; z < N * B; z += 60) gm.lamp(DOCK_X - 12, z, 26, h, 0.7); for (let j = 0; j < N; j++) for (let i = 9; i < N; i++) gm.lamp(i * B + 40, j * B + 40, 30, h, 0.3); }
    { const S = this.signs.pos; for (let k = 0; k < S.length; k += 36) { const y = S[k + 1]; if (y < 9) { const c = NEONL[(k / 36) % NEONL.length]; gm.lamp(S[k], S[k + 2], 5.5, c, 0.55); } } }
    gm.bakeLight(); const GU = gm.uniforms(), mk = (kind) => { const sh = groundShader(kind); Object.assign(sh.uniforms, GU, inkU, this.fogUniforms, { uTime: this.timeUniform }); return sh; };
    this.ground = new Reflector(new THREE.PlaneGeometry(MAP.w + 1500, MAP.h + 1500), { shader: mk('mirror'), textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: 0.003 });
    this.ground.rotation.x = -Math.PI / 2; this.ground.position.set(MAP.x + MAP.w / 2, 0, MAP.z + MAP.h / 2);
    const U = (this.groundU = this.ground.material.uniforms); Object.assign(U, GU, inkU, this.fogUniforms, { uTime: this.timeUniform }); // Reflector copies its uniforms: tie them together again
    U.uSky.value = new THREE.Color(0.1, 0.11, 0.16); U.uSiren.value = new THREE.Vector4(); { const s = this.graph.scramble; U.uScr.value = new THREE.Vector2(s.x, s.z); } U.uDots.value = Array.from({ length: 4 }, (_, k) => { const r = this.graph.rounds.filter((q) => q.k === 'fog')[k]; return r ? new THREE.Vector3(r.x, r.z, r.r) : new THREE.Vector3(1e6, 1e6, 1); });
    g.add(this.ground);
    const shared = ['uHead', 'uHeadI', 'uWet', 'uRain', 'uSky', 'uSiren', 'uScr', 'uDots', 'uReflect'], land = mk('land'); for (const k of shared) land.uniforms[k] = U[k]; land.uniforms.textureMatrix.value = new THREE.Matrix4();
    const hmat = new THREE.ShaderMaterial({ ...land, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); this.hills = new THREE.Group(); g.add(this.hills);
    const patch = (x0, z0, x1, z1, step, own) => { const nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step), id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), P = [], I = [], H = new Float32Array((nx + 1) * (nz + 1)); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = hillH(x0 + i * step, z0 + j * step); const v = (i, j) => { const k = j * (nx + 1) + i; if (id[k] < 0) { id[k] = P.length / 3; P.push(x0 + i * step, H[k], z0 + j * step); } return id[k]; }; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; if (!(H[k] || H[k + 1] || H[k + nx + 1] || H[k + nx + 2]) || (own && !own(x0 + (i + 0.5) * step, z0 + (j + 0.5) * step))) continue; const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1); I.push(a, c, b, a, d, c); } if (!I.length) return; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeBoundingSphere(); const m = new THREE.Mesh(q, hmat); m.renderOrder = 5; this.hills.add(m); };
    patch(-86, 7 * B, 5 * B - RW, 11 * B, 2, null); const T = 300; for (let x = MAP.x; x < 1000; x += T) for (let z = MAP.z; z < MAP.z + MAP.h; z += T) if (MOUNDS.some((m) => Math.abs(m[0] - x - T / 2) < m[3] + T / 2 && Math.abs(m[1] - z - T / 2) < m[3] + T / 2)) patch(x, z, x + T, z + T, 5, (a, b) => !(a > -86 && a < 391 && b > 560 && b < 880));
    const dk = mk('deck'); for (const k of shared) dk.uniforms[k] = U[k]; this.deckMesh = new THREE.Mesh(this.quarters.deckG, new THREE.ShaderMaterial({ ...dk, side: THREE.DoubleSide })); this.deckMesh.renderOrder = 4; g.add(this.deckMesh);
    this.litU = { ...GU, ...this.fogUniforms, uTime: this.timeUniform, uSky: U.uSky, uHead: U.uHead, uHeadI: U.uHeadI, uSiren: U.uSiren }; this.quarters.build(g, this.litU, this.fogUniforms);

    // ---- buildings (one instanced mesh) ----
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const bsh = buildingShader;
    const bmat = new THREE.ShaderMaterial({ vertexShader: bsh.vertexShader, fragmentShader: bsh.fragmentShader, uniforms: this.litU });
    const m = new THREE.Matrix4(), tiles = new Map(); this.instances.forEach((b) => { const k = Math.floor(b.x0 / 340) * 100 + Math.floor(b.z0 / 340); let l = tiles.get(k); if (!l) tiles.set(k, (l = [])); l.push(b); });
    for (const l of tiles.values()) { const bg = box.clone(), im = new THREE.InstancedMesh(bg, bmat, l.length), info = new Float32Array(l.length * 4); l.forEach((b, k) => { m.makeScale(b.x1 - b.x0, b.h, b.z1 - b.z0); m.setPosition((b.x0 + b.x1) / 2, b.base, (b.z0 + b.z1) / 2); im.setMatrixAt(k, m); info.set([b.style, b.seed, b.lit, b.tint], k * 4); }); bg.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4)); im.computeBoundingSphere(); g.add(im); }
    // eight-sided upper tiers
    if (this.upper.length) {
      const og = octagon(), um = new THREE.InstancedMesh(og, bmat, this.upper.length), ui = new Float32Array(this.upper.length * 4);
      this.upper.forEach((b, k) => { m.makeScale(b.x1 - b.x0, b.h, b.z1 - b.z0); m.setPosition((b.x0 + b.x1) / 2, b.base, (b.z0 + b.z1) / 2); um.setMatrixAt(k, m); ui.set([b.style, b.seed, b.lit, b.tint], k * 4); });
      og.setAttribute('aInfo', new THREE.InstancedBufferAttribute(ui, 4)); um.frustumCulled = false; g.add(um);
    }
    this._roofKit(g);

    // ---- neon signs ----
    const atlas = makeSignAtlas();
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(this.signs.pos, 3));
    sg.setAttribute('uv', new THREE.Float32BufferAttribute(this.signs.uv, 2));
    sg.setAttribute('aFlick', new THREE.Float32BufferAttribute(this.signs.flick, 1));
    sg.setIndex(this.signs.idx);
    const smat = new THREE.ShaderMaterial({ vertexShader: signShader.vertexShader, fragmentShader: signShader.fragmentShader, uniforms: { map: { value: atlas }, uTime: this.timeUniform, ...this.fogUniforms } });
    g.add(new THREE.Mesh(sg, smat));

    // ---- neon trims ----
    const tm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 2, 2) }), this.trims.length);
    const col = new THREE.Color();
    this.trims.forEach((t, k) => { m.makeScale(t.sx, t.sy, t.sz); m.setPosition(t.x, t.y, t.z); tm.setMatrixAt(k, m); tm.setColorAt(k, col.set(t.c)); });
    tm.frustumCulled = false; g.add(tm);
    // aviation lights
    const rl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.8, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 0.2, 0.2) }), this.redLights.length + this.cranes.length * 2);
    let ri = 0;
    this.redLights.forEach(([x, y, z]) => { m.makeTranslation(x, y, z); rl.setMatrixAt(ri++, m); });
    this.cranes.forEach((c) => { m.makeTranslation(c.x, 33, c.z); rl.setMatrixAt(ri++, m); m.makeTranslation(c.x + 40, 31, c.z); rl.setMatrixAt(ri++, m); });
    rl.frustumCulled = false; g.add(rl); this.redLightMesh = rl;

    // ---- street lamps ----
    const poleG = mergeGeometries([
      new THREE.CylinderGeometry(0.1, 0.16, 8, 6).translate(0, 4, 0),
      new THREE.BoxGeometry(0.14, 0.14, 3.2).translate(0, 7.9, 1.5),
    ]);
    const headG = new THREE.BoxGeometry(0.5, 0.18, 1.1).translate(0, 7.78, 3.0);
    const poles = new THREE.InstancedMesh(poleG, new THREE.MeshStandardMaterial({ color: 0x22252c, roughness: 0.6, metalness: 0.7 }), this.lamps.length);
    const heads = new THREE.InstancedMesh(headG, new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.4, 1.1) }), this.lamps.length);
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
    this.lamps.forEach((l, k) => {
      q.setFromAxisAngle(up, l.rot); m.compose(pv.set(l.x, l.y, l.z), q, one);
      poles.setMatrixAt(k, m); heads.setMatrixAt(k, m);
      if (l.hw) heads.setColorAt(k, col.setRGB(0.6, 0.8, 1.2)); else heads.setColorAt(k, l.x > 720 ? col.setRGB(1.1, 0.8, 0.45) : Math.max(Math.abs(l.x - 480), Math.abs(l.z - 480)) < 205 ? col.setRGB(0.62, 1.05, 2.4) : col.setRGB(1, 1, 1));
    });
    poles.frustumCulled = heads.frustumCulled = false;
    g.add(poles, heads); this.lampMesh = [poles, heads];

    // ---- trees: trunk with two limbs, a crown of lumpy blobs, three tints ----
    if (this.trees.length) {
      const r2 = this.rng2;
      const trunkG = mergeGeometries([new THREE.CylinderGeometry(0.13, 0.26, 3.2, 7).translate(0, 1.6, 0), new THREE.CylinderGeometry(0.06, 0.11, 1.7, 5).rotateZ(0.6).translate(-0.45, 3.4, 0), new THREE.CylinderGeometry(0.06, 0.11, 1.6, 5).rotateX(0.65).translate(0, 3.3, 0.45)]);
      const blobs = [[0, 5.2, 0, 1.7], [-1.1, 4.4, 0.2, 1.25], [1.0, 4.5, -0.5, 1.3], [0.2, 4.3, 1.1, 1.2], [-0.2, 4.6, -1.1, 1.15]].map(([x, y, z, s]) => {
        const ig = new THREE.IcosahedronGeometry(s, 2), pa = ig.attributes.position;
        for (let i = 0; i < pa.count; i++) { const f = 0.86 + 0.24 * Math.sin(pa.getX(i) * 5.1 + y) * Math.cos(pa.getY(i) * 4.3 + x) + 0.1 * Math.sin(pa.getZ(i) * 9); pa.setXYZ(i, pa.getX(i) * f, pa.getY(i) * f * 0.86, pa.getZ(i) * f); }
        ig.computeVertexNormals(); return ig.translate(x, y, z);
      });
      const trunk = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x2a1f16, roughness: 1 }), this.trees.length);
      const crown = new THREE.InstancedMesh(mergeGeometries(blobs), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), this.trees.length);
      this.trees.forEach((t, k) => { q.setFromAxisAngle(up, r2() * 6.28); m.compose(pv.set(t.x, t.y, t.z), q, new THREE.Vector3(t.s, t.s * (0.85 + r2() * 0.35), t.s)); trunk.setMatrixAt(k, m); crown.setMatrixAt(k, m); const a = r2(); crown.setColorAt(k, col.setRGB(0.03 + a * 0.05, 0.1 + a * 0.05, 0.035)); });
      trunk.frustumCulled = crown.frustumCulled = false; g.add(trunk, crown);
    }

    // ---- walls / barriers ----
    const wg = [], bar = (x0, z0, x1, z1, t, y, o) => { const long = z1 - z0 > 8, q = new THREE.BoxGeometry(x1 - x0 + o, t, z1 - z0 + o, 1, 1, long ? Math.ceil((z1 - z0) / 2) : 1).translate((x0 + x1) / 2, y, (z0 + z1) / 2), P = q.attributes.position; if (long) for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + hillH(x0, P.getZ(i))); return q; };
    for (const [x0, z0, x1, z1, h] of this.walls) wg.push(bar(x0, z0, x1, z1, h, h / 2, 0));
    const wallMesh = new THREE.Mesh(mergeGeometries(wg), new THREE.MeshStandardMaterial({ color: 0x3a3c44, roughness: 0.9 }));
    g.add(wallMesh);
    // reflective stripe on barriers
    const sgArr = [];
    for (const [x0, z0, x1, z1, h] of this.walls) if (h < 2) sgArr.push(bar(x0, z0, x1, z1, 0.12, h - 0.25, 0.02));
    if (sgArr.length) g.add(new THREE.Mesh(mergeGeometries(sgArr), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.9, 0.1) })));

    // ---- tunnel ----
    const tun = [];
    tun.push(new THREE.BoxGeometry(TUN1 - TUN0, 1.5, HW * 2 + 6).translate((TUN0 + TUN1) / 2, 8.2, HWY_Z));
    tun.push(new THREE.BoxGeometry(TUN1 - TUN0, 8, 1.2).translate((TUN0 + TUN1) / 2, 4, HWY_Z - HW - 0.6));
    tun.push(new THREE.BoxGeometry(TUN1 - TUN0, 8, 1.2).translate((TUN0 + TUN1) / 2, 4, HWY_Z + HW + 0.6));
    for (const x of [TUN0, TUN1]) tun.push(new THREE.BoxGeometry(2, 3, HW * 2 + 6).translate(x, 9, HWY_Z));
    g.add(new THREE.Mesh(mergeGeometries(tun), new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.95, side: THREE.DoubleSide })));
    // a concrete frame round both mouths, lit along its lower edge
    const por = [], edge = []; for (const [x, d] of [[TUN0, -1], [TUN1, 1]]) { por.push(new THREE.BoxGeometry(1.6, 3.6, HW * 2 + 9).translate(x + d * 1.6, 9.4, HWY_Z), new THREE.BoxGeometry(2.2, 0.5, HW * 2 + 10).translate(x + d * 1.6, 11.4, HWY_Z)); for (const o of [-1, 1]) por.push(new THREE.BoxGeometry(1.6, 7.7, 3.2).translate(x + d * 1.6, 3.8, HWY_Z + o * (HW + 2.9))); edge.push(new THREE.BoxGeometry(0.12, 0.22, HW * 2 + 2).translate(x + d * 2.46, 7.8, HWY_Z)); }
    g.add(new THREE.Mesh(mergeGeometries(por), new THREE.MeshStandardMaterial({ color: 0x8a857c, roughness: 0.95, emissive: 0x1c1712 })), new THREE.Mesh(mergeGeometries(edge), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.3, 0.35) })));
    const tl = [];
    for (let x = TUN0 + 4; x < TUN1; x += 8) for (const oz of [-5, 5]) tl.push(new THREE.BoxGeometry(3, 0.12, 0.5).translate(x, 7.4, HWY_Z + oz));
    for (let x = TUN0 + 2; x < TUN1; x += 4) for (const oz of [-HW - 0.05, HW + 0.05]) tl.push(new THREE.BoxGeometry(1.2, 0.25, 0.1).translate(x, 1.2, HWY_Z + oz));
    g.add(new THREE.Mesh(mergeGeometries(tl), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.0, 0.4) })));

    // ---- ramps ----
    const rampGeos = [];
    for (const r of this.ramps) {
      const geo = wedgeGeometry(r.len, r.w, r.h);
      geo.rotateY(r.yaw); geo.translate(r.x, hillH(r.x, r.z), r.z);
      rampGeos.push(geo);
    }
    const stripe = document.createElement('canvas'); stripe.width = 64; stripe.height = 64;
    const sc = stripe.getContext('2d'); sc.fillStyle = '#111'; sc.fillRect(0, 0, 64, 64);
    sc.fillStyle = '#ffb000'; for (let k = -64; k < 128; k += 32) { sc.beginPath(); sc.moveTo(k, 0); sc.lineTo(k + 16, 0); sc.lineTo(k + 16 + 64, 64); sc.lineTo(k + 64, 64); sc.fill(); }
    const stex = new THREE.CanvasTexture(stripe); stex.wrapS = stex.wrapT = THREE.RepeatWrapping; stex.colorSpace = THREE.SRGBColorSpace;
    g.add(this.rampMesh = new THREE.Mesh(mergeGeometries(rampGeos), new THREE.MeshStandardMaterial({ map: stex, emissiveMap: stex, emissive: 0x996600, emissiveIntensity: 0.8, roughness: 0.6 })));

    // ---- cranes ----
    const cg = [];
    for (const c of this.cranes) {
      for (const [ox, oz] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) cg.push(new THREE.BoxGeometry(1.2, 30, 1.2).translate(c.x + ox, 15, c.z + oz));
      cg.push(new THREE.BoxGeometry(14, 2.5, 12).translate(c.x, 30, c.z));
      cg.push(new THREE.BoxGeometry(60, 1.6, 2.2).translate(c.x + 18, 31, c.z));
      cg.push(new THREE.BoxGeometry(4, 4, 5).translate(c.x - 4, 33, c.z));
      for (const oz of [-5, 5]) cg.push(new THREE.BoxGeometry(13, 0.8, 0.8).translate(c.x, 12, c.z + oz));
    }
    g.add(new THREE.Mesh(mergeGeometries(cg), new THREE.MeshStandardMaterial({ color: 0xc87a10, roughness: 0.7, metalness: 0.3, emissive: 0x2a1000 })));
    // dock flood light masts glow
    const fl = [];
    for (let z = -60; z < N * B + 20; z += 60) fl.push(new THREE.BoxGeometry(1.2, 0.5, 2).translate(DOCK_X - 4, 14, z));
    g.add(new THREE.Mesh(mergeGeometries(fl), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1) })));
    const flp = [];
    for (let z = -60; z < N * B + 20; z += 60) flp.push(new THREE.CylinderGeometry(0.2, 0.25, 14, 5).translate(DOCK_X - 4, 7, z));
    g.add(new THREE.Mesh(mergeGeometries(flp), new THREE.MeshStandardMaterial({ color: 0x333333 })));
  }

  // water tanks, plant rooms, dishes, masts: the outline of a roof is what tells buildings apart at night
  _roofKit(g) {
    const r = this.rng2, dark = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.9 });
    const tank = mergeGeometries([new THREE.CylinderGeometry(1.25, 1.25, 2.2, 12).translate(0, 3.1, 0), new THREE.ConeGeometry(1.4, 0.9, 12).translate(0, 4.65, 0), ...[[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].map(([x, z]) => new THREE.BoxGeometry(0.14, 2.1, 0.14).translate(x, 1.05, z))]);
    const plant = mergeGeometries([new THREE.BoxGeometry(3.2, 1.5, 2.2).translate(0, 0.75, 0), new THREE.CylinderGeometry(0.6, 0.6, 0.35, 10).translate(-0.7, 1.65, 0), new THREE.CylinderGeometry(0.6, 0.6, 0.35, 10).translate(0.8, 1.65, 0)]);
    const hut = mergeGeometries([new THREE.BoxGeometry(2.6, 2.7, 3.4).translate(0, 1.35, 0), new THREE.BoxGeometry(2.9, 0.16, 3.7).translate(0, 2.75, 0)]);
    const mast = mergeGeometries([new THREE.CylinderGeometry(0.05, 0.09, 7, 5).translate(0, 3.5, 0), new THREE.BoxGeometry(1.8, 0.05, 0.05).translate(0, 5.6, 0), new THREE.BoxGeometry(1.2, 0.05, 0.05).translate(0, 6.3, 0), new THREE.SphereGeometry(0.75, 10, 5, 0, 6.3, 0, 1.2).rotateX(1.2).translate(0.5, 2.2, 0.2)]);
    const lists = [[], [], [], []];
    for (const b of this.instances) {
      if (b.style > 1.5 || b.h < 6) continue;
      const w = b.x1 - b.x0, d = b.z1 - b.z0; if (w < 7 || d < 7) continue;
      const n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) lists[Math.floor(r() * 4)].push([b.x0 + 2.4 + r() * (w - 4.8), b.base + b.h, b.z0 + 2.4 + r() * (d - 4.8), Math.floor(r() * 4) * Math.PI / 2, 0.8 + r() * 0.5]);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
    [tank, plant, hut, mast].forEach((geo, i) => { const L = lists[i]; if (!L.length) return; const im = new THREE.InstancedMesh(geo, dark, L.length); L.forEach(([x, y, z, ry, sc], k) => { m.compose(v.set(x, y, z), q.setFromAxisAngle(up, ry), s.setScalar(sc)); im.setMatrixAt(k, m); }); im.frustumCulled = false; g.add(im); });
  }

  update(t, cam) { this.timeUniform.value = t; if (cam) this.quarters.update(t, cam); }
  /** races are run without the jump ramps in the road */
  setRamps(on) { this.noRamps = !on; this.rampMesh.visible = on; }
  setReflectionSize(w, h) { this.ground.getRenderTarget().setSize(Math.max(64, w | 0), Math.max(64, h | 0)); }

  // =========== minimap ===========
  buildMinimap(scale = 0.5) {
    const minX = MAP.x, minZ = MAP.z, c = document.createElement('canvas'); c.width = Math.ceil((MAP.w + 140) * scale); c.height = Math.ceil(MAP.h * scale);
    const x = c.getContext('2d'), X = (v) => (v - minX) * scale, ZZ = (v) => (v - minZ) * scale, st = 8;
    // torn-paper map: each quarter its own flat colour, country hatched
    const tone = { [Z.iron]: '#3a3128', [Z.hoshi]: '#4a2434', [Z.belle]: '#4a4230', [Z.fog]: '#2c3f3a', [Z.jin]: '#243452', [Z.givre]: '#4c5866', [Z.fork]: '#50321f', [Z.desert]: '#3b2a1c', [Z.forest]: '#1c2c1e', [Z.coast]: '#33352a', [Z.snow]: '#3b444e', [Z.moor]: '#262d20' };
    for (let z = MAP.z; z < MAP.z + MAP.h; z += st) for (let v = MAP.x; v < MAP.x + MAP.w + 140; v += st) { const w = shore(v + st / 2, z + st / 2) < 0; x.fillStyle = w ? '#12283a' : tone[zoneAt(v + st / 2, z + st / 2)] || '#222'; x.fillRect(X(v), ZZ(z), st * scale + 1, st * scale + 1); }
    x.globalAlpha = 0.25; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (districtOf(i, j) === 'park') { x.fillStyle = '#4a8a50'; x.fillRect(X(i * B + RW), ZZ(j * B + RW), (B - 2 * RW) * scale, (B - 2 * RW) * scale); } x.globalAlpha = 1;
    x.lineCap = 'round'; for (const pass of [0, 1, 2]) for (const e of this.graph.E) { if ((pass === 2) !== !!e.deck) { if (pass === 2 || e.deck) continue; } const A = this.graph.nodes[e.a], Bn = this.graph.nodes[e.b]; x.strokeStyle = pass === 0 ? '#0c0a0c' : pass === 2 ? '#7ac0ff' : e.hwy ? '#e0b070' : '#c9bfa8'; x.lineWidth = Math.max(2, e.hw * 2 * scale * 0.62) + (pass === 0 ? 2.4 : 0); x.beginPath(); x.moveTo(X(A.x), ZZ(A.z)); x.lineTo(X(Bn.x), ZZ(Bn.z)); x.stroke(); }
    return { canvas: c, minX, minZ, scale };
  }
}

const NEONL = [[0, 0.9, 1], [1, 0.16, 0.6], [0.7, 0.23, 1], [1, 0.54, 0.1], [0.16, 1, 0.55], [0.23, 0.48, 1]];
/** street lamps of the old centre: cool white in the middle, warm around it, sodium by the water */
function oldLamp(x, z) { const s = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, a = s(170, 240, Math.max(Math.abs(x - 480), Math.abs(z - 480))), h = s(690, 740, x), m = (u, v, k) => u + (v - u) * k; return [m(m(0.72, 1, a), 1, h), m(m(0.86, 0.66, a), 0.5, h), m(m(1.05, 0.36, a), 0.16, h)]; }
function octagon() {
  // unit footprint with the corners cut, sides only plus a cap, base at y = 0
  const c = 0.21, p = [[-0.5 + c, -0.5], [0.5 - c, -0.5], [0.5, -0.5 + c], [0.5, 0.5 - c], [0.5 - c, 0.5], [-0.5 + c, 0.5], [-0.5, 0.5 - c], [-0.5, -0.5 + c]];
  const pos = [], nor = [];
  for (let i = 0; i < 8; i++) {
    const a = p[i], b = p[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
    for (const [v, y] of [[a, 0], [b, 1], [b, 0], [a, 0], [a, 1], [b, 1]]) { pos.push(v[0], y, v[1]); nor.push(nx, 0, nz); }
    pos.push(0, 1, 0, b[0], 1, b[1], a[0], 1, a[1]); nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

export function wedgeGeometry(len, w, h) {
  const L = len / 2, W = w / 2;
  // vertices: bottom front (low end at -z), top back (high end at +z)
  const p = [
    -W, 0, -L, W, 0, -L, W, h, L, -W, h, L, // slope
    -W, 0, L, W, 0, L, W, h, L, -W, h, L,   // back face
    -W, 0, -L, -W, 0, L, -W, h, L,          // left side
    W, 0, -L, W, h, L, W, 0, L,             // right side
  ];
  const uv = [0, 0, 1, 0, 1, len / 4, 0, len / 4, 0, 0, 1, 0, 1, 0.3, 0, 0.3, 0, 0, 1, 0, 1, 0.3, 0, 0, 1, 0.3, 1, 0];
  const idx = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 8, 9, 10, 11, 12, 13];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

