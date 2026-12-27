// DEAD SHIFT — map "ORPHEUM-6": an abandoned 1960s research bunker hidden beneath a cinema.
// Grid based (2m cells): used for rendering, collision, bullet raycasts and zombie flow-field pathing.
import * as THREE from 'three';
import { ps2 } from '../ps2.js';
import { rnd, UVS } from '../textures.js';
import { Decor } from './decor.js';

export const CELL = 2;
export const GW = 44, GH = 36;
export const K = { VOID: 0, WALL: 1, FLOOR: 2, DOOR: 3, WINDOW: 4, POCKET: 5, PROP: 6 };
const OX = 3;

// look: fog colour + density, ambient sky/ground, and the grade of the darks and lights for each part of the building
export const ZONES = {
  a: { name: 'Reception lobby', h: 4.2, look: { fog: 0x14100c, den: 0.030, sky: 0x6a6a86, gnd: 0x5a4028, amb: 1.45, dark: [0.94, 0.97, 1.10], light: [1.06, 1.0, 0.92] } },
  b: { name: 'Service corridor', h: 3.4, look: { fog: 0x0a1216, den: 0.040, sky: 0x4a6a80, gnd: 0x2c3432, amb: 1.25, dark: [0.88, 1.0, 1.12], light: [0.96, 1.02, 1.02] } },
  c: { name: 'Projection theater', h: 7.0, look: { fog: 0x140a0e, den: 0.026, sky: 0x6a5470, gnd: 0x4c2420, amb: 1.35, dark: [1.02, 0.92, 1.06], light: [1.07, 0.98, 0.94] } },
  d: { name: 'Laboratory 4', h: 3.4, look: { fog: 0x0c1610, den: 0.036, sky: 0x5c7c6c, gnd: 0x2c3c2c, amb: 1.35, dark: [0.90, 1.05, 0.96], light: [0.98, 1.05, 0.95] } },
  e: { name: 'Boiler hall', h: 5.2, look: { fog: 0x1a0d06, den: 0.034, sky: 0x5a4a50, gnd: 0x6a3214, amb: 1.25, dark: [1.02, 0.95, 0.98], light: [1.09, 0.98, 0.88] } },
  o: { name: 'Outside', h: 4.6 },
};
const DOOR_H = 2.8;
const SILL = 0.9, LINTEL = 2.35;
const PROP_H = { seat: 1.0, bench: 1.05, rubble: 1.15, desk: 1.15, pillar: 99, boiler: 3.5, tank: 2.8 };
const DOOR_COST = { 1: 750, 2: 1000, 3: 1000, 4: 1250, 5: 1250, 6: 1000 };

export class Level {
  constructor(scene, tex, def = { id: 'orpheum' }) {
    this.scene = scene;
    this.tex = tex; this.def = def; this.id = def.id; this.zones = ZONES; this.start = 'a'; this.lights = []; this.redLights = []; this.spawns = []; this.ways = [];
    this.kind = new Uint8Array(GW * GH);
    this.zone = new Array(GW * GH).fill(null);
    this.prop = new Array(GW * GH).fill(null);
    this.doorId = new Int8Array(GW * GH).fill(-1);
    this.windowAt = new Int16Array(GW * GH).fill(-1);
    this.doors = {};
    this.windows = [];
    this.objects = [];
    this.openZones = new Set(['a']);
    this.dist = new Float32Array(GW * GH);
    this.group = new THREE.Group();
    scene.add(this.group);
    if (new.target !== Level) return; // the newer maps bring their own ground (field.js)
    this.layout();
    this.buildGeometry();
    this.buildDoors();
    this.buildWindows();
    this.buildLights();
    this.decor = new Decor(this); this.spawns = this.windows; for (const w of this.windows) w.type = 'window';
  }
  // the questions every map answers, whatever it is built from. This one is flat: the height never matters
  groundAt() { return 0; }
  headAt() { return 1e9; }
  push(pos, r, y, who) { return this.collide(pos, r, who === 'player' ? (cx, cz) => this.blocksPlayer(cx, cz) : (cx, cz) => this.blocksZombie(cx, cz, false)); }
  walkLine(ax, ay, az, bx, by, bz) { return this.los(ax, az, bx, bz); }
  sight(ax, ay, az, bx, by, bz) { return this.los(ax, az, bx, bz); }
  onFloor(x, z) { return this.k(this.cellOf(x), this.cellOf(z)) === K.FLOOR; }
  distAt(x, y, z) { const cx = this.cellOf(x), cz = this.cellOf(z); return this.inb(cx, cz) ? this.dist[this.idx(cx, cz)] : 1e9; }
  route(z) { const n = this.flowNext(z.x, z.z); if (!n) return null; return this.k(n.cx, n.cz) === K.WINDOW ? { win: this.windows[this.windowAt[this.idx(n.cx, n.cz)]], x: n.x, z: n.z, y: 0 } : { x: n.x, z: n.z, y: 0 }; }

  idx(cx, cz) { return cz * GW + cx; }
  inb(cx, cz) { return cx >= 0 && cz >= 0 && cx < GW && cz < GH; }
  k(cx, cz) { return this.inb(cx, cz) ? this.kind[cz * GW + cx] : K.VOID; }
  zoneAt(cx, cz) { return this.inb(cx, cz) ? this.zone[cz * GW + cx] : null; }
  cellOf(v) { return Math.floor(v / CELL); }
  center(c) { return c * CELL + CELL / 2; }
  zoneOfPos(x, z) { return this.zoneAt(this.cellOf(x), this.cellOf(z)); }

  // ---------------------------------------------------------------- layout
  layout() {
    const set = (x, z, kind, zone) => { const i = this.idx(x + OX, z); this.kind[i] = kind; if (zone !== undefined) this.zone[i] = zone; };
    const rect = (x0, z0, x1, z1, zone) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, z, K.FLOOR, zone); };
    rect(4, 4, 31, 10, 'c');   // projection theater
    rect(16, 12, 19, 19, 'b'); // service corridor
    rect(12, 21, 23, 30, 'a'); // lobby (start)
    rect(2, 12, 10, 28, 'd');  // laboratory
    rect(28, 12, 35, 28, 'e'); // boiler hall
    rect(25, 27, 27, 28, 'e'); // and its passage from the lobby
    const door = (id, cells) => cells.forEach(([x, z]) => { set(x, z, K.DOOR, 'door'); this.doorId[this.idx(x + OX, z)] = id; });
    door(1, [[17, 20], [18, 20]]);
    door(2, [[17, 11], [18, 11]]);
    door(3, [[11, 25], [11, 26]]);
    door(4, [[5, 11], [6, 11]]);
    door(5, [[28, 11], [29, 11]]);
    door(6, [[24, 27], [24, 28]]);
    // windows: (x,z, outward dx,dz) + 3x2 pocket behind
    const win = (x, z, dx, dz) => {
      set(x, z, K.WINDOW, 'win');
      for (let d = 1; d <= 2; d++) for (let s = -1; s <= 1; s++) {
        const px = x + dx * d + (dz !== 0 ? s : 0), pz = z + dz * d + (dx !== 0 ? s : 0);
        set(px, pz, K.POCKET, 'o');
      }
      this.windows.push({ cx: x + OX, cz: z, dx, dz });
    };
    win(15, 31, 0, 1); win(20, 31, 0, 1); win(24, 24, 1, 0);       // lobby
    win(20, 15, 1, 0);                                            // corridor
    win(9, 3, 0, -1); win(26, 3, 0, -1); win(32, 7, 1, 0); win(3, 6, -1, 0); // theater
    win(1, 16, -1, 0); win(1, 24, -1, 0); win(6, 29, 0, 1);        // lab
    win(36, 15, 1, 0); win(36, 22, 1, 0); win(31, 29, 0, 1);       // boiler hall
    // props (blocked cells)
    const prop = (x, z, type) => { set(x, z, K.PROP); this.prop[this.idx(x + OX, z)] = type; };
    for (const z of [7, 9]) { for (let x = 7; x <= 14; x++) prop(x, z, 'seat'); for (let x = 21; x <= 28; x++) prop(x, z, 'seat'); }
    for (let x = 5; x <= 7; x++) { prop(x, 16, 'bench'); prop(x, 21, 'bench'); }
    prop(13, 25, 'rubble'); prop(22, 25, 'rubble');
    for (const [x, z] of [[15, 23], [20, 23], [15, 28], [20, 28]]) prop(x, z, 'pillar'); // lobby columns
    prop(17, 25, 'desk'); prop(18, 25, 'desk');                                             // ticket desk
    for (const z of [17, 19, 22]) prop(10, z, 'tank');                                      // specimen tanks
    for (const [x0, z0] of [[30, 15], [30, 22]]) for (let z = z0; z < z0 + 3; z++) for (let x = x0; x < x0 + 2; x++) prop(x, z, 'boiler');
    // walls = solid cells adjacent to something open
    for (let z = 0; z < GH; z++) for (let x = 0; x < GW; x++) {
      if (this.k(x, z) !== K.VOID) continue;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const n = this.k(x + dx, z + dz);
        if (n !== K.VOID && n !== K.WALL) { this.kind[this.idx(x, z)] = K.WALL; }
      }
    }
    // objects
    const obj = (type, x, z, extra = {}) => this.objects.push({ type, cx: x + OX, cz: z, ...extra });
    obj('spawn', 17, 27);
    obj('wallbuy', 12, 22, { weapon: 'elkhorn' });
    obj('wallbuy', 22, 30, { weapon: 'stryzh' });
    obj('wallbuy', 16, 14, { weapon: 'hound' });
    obj('wallbuy', 31, 9, { weapon: 'falchion' });
    obj('wallbuy', 9, 12, { weapon: 'grenades' });
    obj('wallbuy', 28, 18, { weapon: 'riveter' });
    obj('power', 2, 20);
    obj('perk', 10, 14, { perk: 'ironhide' });
    obj('perk', 7, 12, { perk: 'quickdraw' });
    obj('perk', 4, 8, { perk: 'twinfire' });
    obj('perk', 23, 22, { perk: 'secondwind' });
    obj('perk', 35, 26, { perk: 'stride' });
    obj('crate', 13, 30, { start: true });
    obj('crate', 12, 4);
    obj('crate', 9, 28);
    obj('crate', 19, 18);
    obj('crate', 34, 12);
    obj('upgrade', 18, 4);
    // the hidden job
    obj('phone', 12, 27);
    obj('console', 21, 10);
    obj('valve', 28, 14, { n: 0 }); obj('valve', 35, 19, { n: 1 }); obj('valve', 29, 28, { n: 2 });
    obj('safe', 28, 23);
    obj('tank', 9, 19);
    obj('clock', 13, 21, { n: 0 }); obj('clock', 19, 13, { n: 1 }); obj('clock', 6, 4, { n: 2 }); obj('clock', 3, 28, { n: 3 }); obj('clock', 33, 12, { n: 4 });
    for (const o of this.objects) {
      const z = this.zoneAt(o.cx, o.cz); o.zone = z;
      // find wall to attach to
      let face = { x: 0, z: 1 };
      for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        if (this.k(o.cx + dx, o.cz + dz) === K.WALL) { face = { x: -dx, z: -dz }; break; }
      }
      o.face = face;
      o.x = this.center(o.cx) - face.x * (CELL / 2);
      o.z = this.center(o.cz) - face.z * (CELL / 2);
      o.yaw = Math.atan2(face.x, face.z);
    }
  }

  blocksPlayer(cx, cz) {
    const k = this.k(cx, cz);
    if (k === K.FLOOR) return false;
    if (k === K.DOOR) return !this.doors[this.doorId[this.idx(cx, cz)]]?.open;
    return true;
  }
  blocksZombie(cx, cz, climbing) {
    const k = this.k(cx, cz);
    if (k === K.FLOOR || k === K.POCKET) return false;
    if (k === K.WINDOW) return !climbing;
    if (k === K.DOOR) return !this.doors[this.doorId[this.idx(cx, cz)]]?.open;
    return true;
  }

  /** push a circle out of blocked cells. blockFn(cx,cz)->bool */
  collide(pos, r, blockFn) {
    const cx = this.cellOf(pos.x), cz = this.cellOf(pos.z);
    let hit = false;
    for (let pass = 0; pass < 2; pass++)
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, z = cz + dz;
        if (!blockFn(x, z)) continue;
        const x0 = x * CELL, x1 = x0 + CELL, z0 = z * CELL, z1 = z0 + CELL;
        const px = Math.max(x0, Math.min(pos.x, x1)), pz = Math.max(z0, Math.min(pos.z, z1));
        let ddx = pos.x - px, ddz = pos.z - pz;
        const d2 = ddx * ddx + ddz * ddz;
        if (d2 < r * r) {
          if (d2 < 1e-8) { // inside: push to nearest edge
            const l = pos.x - x0, rr = x1 - pos.x, t = pos.z - z0, b = z1 - pos.z;
            const m = Math.min(l, rr, t, b);
            if (m === l) pos.x = x0 - r; else if (m === rr) pos.x = x1 + r; else if (m === t) pos.z = z0 - r; else pos.z = z1 + r;
          } else {
            const d = Math.sqrt(d2), push = (r - d) / d;
            pos.x += ddx * push; pos.z += ddz * push;
          }
          hit = true;
        }
      }
    return hit;
  }

  /** blocked y-intervals for a cell (bullets) */
  _blockIntervals(cx, cz) {
    const k = this.k(cx, cz);
    switch (k) {
      case K.FLOOR: { const h = ZONES[this.zoneAt(cx, cz)]?.h ?? 4; return [[-1e9, 0], [h, 1e9]]; }
      case K.POCKET: return [[-1e9, 0], [20, 1e9]];
      case K.DOOR: return this.doors[this.doorId[this.idx(cx, cz)]]?.open ? [[-1e9, 0], [DOOR_H, 1e9]] : [[-1e9, 1e9]];
      case K.WINDOW: return [[-1e9, SILL], [LINTEL, 1e9]];
      case K.PROP: { const h = PROP_H[this.prop[this.idx(cx, cz)]] ?? 1; return [[-1e9, h], [ZONES[this.zoneAt(cx, cz)]?.h ?? 4, 1e9]]; }
      default: return [[-1e9, 1e9]];
    }
  }

  /** ray vs level. returns {t, normal} or null */
  raycast(o, d, maxT = 120) {
    let cx = this.cellOf(o.x), cz = this.cellOf(o.z);
    const stepX = d.x > 0 ? 1 : -1, stepZ = d.z > 0 ? 1 : -1;
    const tdx = Math.abs(d.x) > 1e-9 ? Math.abs(CELL / d.x) : 1e9;
    const tdz = Math.abs(d.z) > 1e-9 ? Math.abs(CELL / d.z) : 1e9;
    let tmx = Math.abs(d.x) > 1e-9 ? ((d.x > 0 ? (cx + 1) * CELL - o.x : o.x - cx * CELL) / Math.abs(d.x)) : 1e9;
    let tmz = Math.abs(d.z) > 1e-9 ? ((d.z > 0 ? (cz + 1) * CELL - o.z : o.z - cz * CELL) / Math.abs(d.z)) : 1e9;
    let t0 = 0, axis = -1;
    for (let it = 0; it < 200 && t0 < maxT; it++) {
      const t1 = Math.min(tmx, tmz, maxT);
      const iv = this._blockIntervals(cx, cz);
      const y0 = o.y + d.y * t0;
      for (const [lo, hi] of iv) {
        let th = -1;
        if (y0 >= lo && y0 <= hi) th = t0;
        else if (d.y > 1e-9 && y0 < lo) { const t = t0 + (lo - y0) / d.y; if (t <= t1) th = t; }
        else if (d.y < -1e-9 && y0 > hi) { const t = t0 + (hi - y0) / d.y; if (t <= t1) th = t; }
        if (th >= 0) {
          let n;
          if (th === t0 && axis >= 0) n = axis === 0 ? new THREE.Vector3(-stepX, 0, 0) : new THREE.Vector3(0, 0, -stepZ);
          else n = new THREE.Vector3(0, d.y > 0 ? -1 : 1, 0);
          return { t: th, normal: n };
        }
      }
      if (t1 >= maxT) break;
      if (tmx < tmz) { cx += stepX; t0 = tmx; tmx += tdx; axis = 0; } else { cz += stepZ; t0 = tmz; tmz += tdz; axis = 1; }
    }
    return null;
  }

  /** 2D line of sight for zombie direct-chase (walls, props, windows, closed doors block) */
  los(x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    const n = Math.ceil(len / 0.5);
    for (let i = 1; i < n; i++) {
      const x = x0 + dx * i / n, z = z0 + dz * i / n;
      if (this.blocksZombie(this.cellOf(x), this.cellOf(z), false)) return false;
    }
    return true;
  }

  flowPassable(cx, cz) {
    const k = this.k(cx, cz);
    if (k === K.FLOOR || k === K.POCKET || k === K.WINDOW) return true;
    if (k === K.DOOR) return !!this.doors[this.doorId[this.idx(cx, cz)]]?.open;
    return false;
  }

  /** Dijkstra flow field toward the player's cell */
  computeFlow(px, py, pz) {
    const D = this.dist; D.fill(1e9);
    const sx = this.cellOf(px), sz = this.cellOf(pz);
    if (!this.inb(sx, sz)) return;
    const open = [[0, sx, sz]];
    D[this.idx(sx, sz)] = 0;
    const nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    while (open.length) {
      // small grid: linear min extraction is fine
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [d, x, z] = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (d > D[this.idx(x, z)] + 1e-3) continue; // the grid stores 32-bit numbers: compare loosely or whole rooms go missing
      for (const [dx, dz, c] of nb) {
        const nx = x + dx, nz = z + dz;
        if (!this.flowPassable(nx, nz)) continue;
        if (dx && dz) { // no corner cutting, no diagonal through windows
          if (!this.flowPassable(x + dx, z) || !this.flowPassable(x, z + dz)) continue;
          if (this.k(nx, nz) === K.WINDOW || this.k(x, z) === K.WINDOW) continue;
        }
        const cost = c + (this.k(nx, nz) === K.WINDOW ? 2 : 0);
        const nd = d + cost, ni = this.idx(nx, nz);
        if (nd < D[ni]) { D[ni] = nd; open.push([nd, nx, nz]); }
      }
    }
  }

  /** next waypoint cell for a zombie at (x,z) */
  flowNext(x, z) {
    const cx = this.cellOf(x), cz = this.cellOf(z);
    const here = this.inb(cx, cz) ? this.dist[this.idx(cx, cz)] : 1e9;
    let best = here, bx = -1, bz = -1;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz;
      if (!this.flowPassable(nx, nz)) continue;
      if (dx && dz) {
        if (!this.flowPassable(cx + dx, cz) || !this.flowPassable(cx, cz + dz)) continue;
        if (this.k(nx, nz) === K.WINDOW || this.k(cx, cz) === K.WINDOW) continue;
      }
      const d = this.dist[this.idx(nx, nz)];
      if (d < best) { best = d; bx = nx; bz = nz; }
    }
    if (bx < 0) return null;
    return { cx: bx, cz: bz, x: this.center(bx), z: this.center(bz), d: best, here };
  }

  // ---------------------------------------------------------------- geometry
  buildGeometry() {
    const T = this.tex;
    const mats = {
      plaster: T.plaster, plasterLab: T.plasterLab, green: T.green, fabric: T.fabric, woodPanel: T.woodPanel, labTile: T.labTile, brick: T.brick, concreteW: T.concrete,
    };
    this.mats = {};
    for (const [k, t] of Object.entries(mats)) this.mats[k] = ps2(new THREE.MeshLambertMaterial({ map: t, vertexColors: true }), false, { surface: 'wall' });
    // floors catch the lamps where they are wet or polished
    for (const [k, t, wet, shine, spec] of [['tile', T.tile, 0.45, 60, 0x9a9488], ['concrete', T.concrete, 0.5, 46, 0x7a8a8e], ['boards', T.boards, 0, 24, 0xffffff], ['concreteLab', T.concrete, 0.75, 60, 0x88a894], ['plate', T.plate, 0.7, 40, 0xb09a84], ['dirt', T.dirt, 0.3, 20, 0x667788]]) this.mats[k] = ps2(new THREE.MeshPhongMaterial({ map: t, vertexColors: true, shininess: shine, specular: spec }), false, { surface: 'floor', wet });
    this.mats.ceiling = ps2(new THREE.MeshLambertMaterial({ map: T.ceiling, vertexColors: true }), false, { surface: 'ceil' });
    this.mats.concreteC = ps2(new THREE.MeshLambertMaterial({ map: T.concrete, vertexColors: true }), false, { surface: 'ceil' });
    this.mats.metal = ps2(new THREE.MeshLambertMaterial({ map: T.metal, vertexColors: true }));
    this.mats.concreteP = ps2(new THREE.MeshLambertMaterial({ map: T.concrete, vertexColors: true }));
    this.mats.boardsP = ps2(new THREE.MeshLambertMaterial({ map: T.boards, vertexColors: true }));
    this.mats.labTileP = ps2(new THREE.MeshLambertMaterial({ map: T.labTile, vertexColors: true }));
    this.mats.seat = ps2(new THREE.MeshLambertMaterial({ map: T.fabric, color: 0xffb0a8, vertexColors: true }));
    this.mats.dark = ps2(new THREE.MeshLambertMaterial({ map: T.metal, color: 0x5a524a, vertexColors: true }));

    const B = {}; // key -> {p:[],n:[],u:[],c:[]}
    const buf = (k) => B[k] || (B[k] = { p: [], n: [], u: [], c: [] });
    const quad = (key, pts, n, uvs, cols) => {
      // ensure CCW facing n
      const [a, b, c] = pts;
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cxp = uy * vz - uz * vy, cyp = uz * vx - ux * vz, czp = ux * vy - uy * vx;
      let order = [0, 1, 2, 0, 2, 3];
      if (cxp * n[0] + cyp * n[1] + czp * n[2] < 0) order = [0, 2, 1, 0, 3, 2];
      const g = buf(key);
      for (const i of order) { g.p.push(...pts[i]); g.n.push(...n); g.u.push(...uvs[i]); g.c.push(cols[i], cols[i], cols[i]); }
    };
    const solidish = (x, z) => { const k = this.k(x, z); return k === K.WALL || k === K.VOID; };
    const ao = (x, z) => { // vertex at grid corner (x,z)
      let s = 0; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (solidish(x + a, z + b)) s++;
      return s >= 2 ? 0.55 : s === 1 ? 0.7 : 1;
    };
    const wallShade = (y, h) => Math.min(1, 0.45 + y * 0.35) * (y > h - 0.01 ? 0.75 : 1);
    // vertical wall strip on edge p->q, normal n, y range
    const wall = (key, p, q, n, y0, y1, h) => {
      const uOf = (pt) => (pt[0] * Math.abs(n[2]) + pt[1] * Math.abs(n[0])) * UVS;
      quad(key, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], n,
        [[uOf(p), y0 * UVS], [uOf(q), y0 * UVS], [uOf(q), y1 * UVS], [uOf(p), y1 * UVS]],
        [wallShade(y0, h), wallShade(y0, h), wallShade(y1, h), wallShade(y1, h)]);
    };
    const wallSplit = (zone, p, q, n, y0, y1) => {
      const lower = { a: 'green', b: 'green', c: 'woodPanel', d: 'labTile', e: 'brick', o: 'concreteW', door: 'metal' }[zone] || 'concreteW';
      const upper = { a: 'plaster', b: 'plaster', c: 'fabric', d: 'plasterLab', e: 'brick', o: 'concreteW', door: 'metal' }[zone] || 'concreteW';
      const split = 1.2;
      if (y0 < split && y1 > split) { wall(lower, p, q, n, y0, split, y1); wall(upper, p, q, n, split, y1, y1); }
      else wall(y1 <= split ? lower : upper, p, q, n, y0, y1, y1);
    };
    const horiz = (key, x0, z0, x1, z1, y, up, shadeFn) => {
      const pts = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
      quad(key, pts, [0, up ? 1 : -1, 0], pts.map((p) => [p[0] * UVS, p[2] * UVS]), pts.map((p) => shadeFn ? shadeFn(p[0], p[2]) : 1));
    };
    const floorKey = { a: 'tile', b: 'concrete', c: 'boards', d: 'concreteLab', e: 'plate', o: 'dirt' };
    const ceilKey = { a: 'ceiling', b: 'ceiling', c: 'dark', d: 'ceiling', e: 'concreteC' };
    const openH = (x, z) => { // height of open space in a non-solid cell
      const k = this.k(x, z);
      if (k === K.FLOOR || k === K.PROP) return ZONES[this.zoneAt(x, z)]?.h ?? 3.4;
      if (k === K.POCKET) return ZONES.o.h;
      if (k === K.DOOR) return DOOR_H;
      if (k === K.WINDOW) return LINTEL;
      return 0;
    };
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const edge = (x, z, dx, dz) => { // boundary edge between cell (x,z) and (x+dx,z+dz)
      const X0 = x * CELL, Z0 = z * CELL, X1 = X0 + CELL, Z1 = Z0 + CELL;
      if (dx === 1) return [[X1, Z0], [X1, Z1]]; if (dx === -1) return [[X0, Z0], [X0, Z1]];
      if (dz === 1) return [[X0, Z1], [X1, Z1]]; return [[X0, Z0], [X1, Z0]];
    };

    for (let z = 0; z < GH; z++) for (let x = 0; x < GW; x++) {
      const k = this.k(x, z);
      const X0 = x * CELL, Z0 = z * CELL, X1 = X0 + CELL, Z1 = Z0 + CELL;
      if (k === K.WALL) {
        for (const [dx, dz] of dirs) {
          const nk = this.k(x + dx, z + dz);
          if (nk === K.WALL || nk === K.VOID) continue;
          const [p, q] = edge(x, z, dx, dz);
          const nz = nk === K.WINDOW ? 'b' : nk === K.DOOR ? 'door' : this.zoneAt(x + dx, z + dz);
          let h = openH(x + dx, z + dz);
          if (nk === K.WINDOW) h = 3.6;
          wallSplit(nz, p, q, [dx, 0, dz], 0, h);
        }
        continue;
      }
      if (k === K.VOID) continue;
      // floors
      const zn = this.zoneAt(x, z);
      const shade = (px, pz) => ao(Math.round(px / CELL), Math.round(pz / CELL));
      if (k === K.FLOOR || k === K.PROP) {
        horiz(floorKey[zn] || 'concrete', X0, Z0, X1, Z1, 0, true, shade);
        horiz(ceilKey[zn] || 'ceiling', X0, Z0, X1, Z1, ZONES[zn].h, false, (px, pz) => shade(px, pz) * 0.8);
      } else if (k === K.POCKET) {
        horiz('dirt', X0, Z0, X1, Z1, 0, true, shade);
      } else if (k === K.DOOR) {
        horiz('concrete', X0, Z0, X1, Z1, 0, true);
        horiz('metal', X0, Z0, X1, Z1, DOOR_H, false);
        // lintel faces toward taller neighbors
        for (const [dx, dz] of dirs) {
          const nk = this.k(x + dx, z + dz);
          if (nk !== K.FLOOR) continue;
          const h = openH(x + dx, z + dz);
          const [p, q] = edge(x, z, dx, dz);
          wallSplit(this.zoneAt(x + dx, z + dz), p, q, [dx, 0, dz], DOOR_H, h);
        }
      } else if (k === K.WINDOW) {
        horiz('concrete', X0, Z0, X1, Z1, SILL, true);
        horiz('concreteC', X0, Z0, X1, Z1, LINTEL, false);
        for (const [dx, dz] of dirs) {
          const nk = this.k(x + dx, z + dz);
          if (nk !== K.FLOOR && nk !== K.POCKET) continue;
          const h = openH(x + dx, z + dz);
          const [p, q] = edge(x, z, dx, dz);
          const zz = nk === K.POCKET ? 'o' : this.zoneAt(x + dx, z + dz);
          wallSplit(zz, p, q, [dx, 0, dz], 0, SILL);
          wallSplit(zz, p, q, [dx, 0, dz], LINTEL, h);
        }
      }
      // pockets get walls to void handled by WALL cells; props
      if (k === K.PROP) this.propGeo(x, z, this.prop[this.idx(x, z)], quad);
    }

    for (const [key, g] of Object.entries(B)) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, this.mats[key]);
      m.matrixAutoUpdate = false;
      this.group.add(m);
    }
  }

  propGeo(x, z, type, quad) {
    const cx = this.center(x), cz = this.center(z);
    const box = (key, px, py, pz, sx, sy, sz, shade = 1) => {
      const x0 = px - sx / 2, x1 = px + sx / 2, y0 = py - sy / 2, y1 = py + sy / 2, z0 = pz - sz / 2, z1 = pz + sz / 2;
      const f = (pts, n) => quad(key, pts, n, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => [u * Math.max(sx, sz) * UVS, v * sy * UVS]), [shade * 0.8, shade * 0.8, shade, shade]);
      f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
      f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1]);
      f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]);
      f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
      const top = [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      quad(key, top, [0, 1, 0], top.map((p) => [p[0] * UVS, p[2] * UVS]), [shade, shade, shade, shade]);
    };
    if (type === 'seat') {
      for (let r = 0; r < 2; r++) for (let s = 0; s < 3; s++) {
        const sx = cx - 0.62 + s * 0.62, sz = cz - 0.45 + r * 0.9;
        const broken = rnd() < 0.2;
        box('seat', sx, 0.42, sz, 0.52, 0.14, 0.5, 0.9);
        if (!broken) box('seat', sx, 0.8, sz + 0.24, 0.52, 0.7, 0.1, 0.9);
        box('metal', sx - 0.28, 0.3, sz, 0.05, 0.6, 0.5, 0.7);
      }
    } else if (type === 'bench') {
      box('metal', cx, 0.98, cz, 2.0, 0.08, 1.2);
      box('metal', cx - 0.9, 0.47, cz - 0.5, 0.08, 0.94, 0.08, 0.6); box('metal', cx + 0.9, 0.47, cz - 0.5, 0.08, 0.94, 0.08, 0.6);
      box('metal', cx - 0.9, 0.47, cz + 0.5, 0.08, 0.94, 0.08, 0.6); box('metal', cx + 0.9, 0.47, cz + 0.5, 0.08, 0.94, 0.08, 0.6);
      box('dark', cx, 0.5, cz, 1.8, 0.7, 1.0, 0.5);
      for (let i = 0; i < 3; i++) box('labTileP', cx - 0.6 + rnd() * 1.2, 1.12, cz - 0.4 + rnd() * 0.8, 0.12, 0.22, 0.12);
      box('dark', cx + 0.4, 1.2, cz, 0.6, 0.36, 0.45, 0.8);
    } else if (type === 'pillar') {
      const h = ZONES[this.zoneAt(x, z)].h;
      box('concreteP', cx, 0.2, cz, 1.9, 0.4, 1.9, 0.6); box('concreteP', cx, h / 2, cz, 1.3, h, 1.3, 0.95);
      box('concreteP', cx, h - 0.16, cz, 1.9, 0.32, 1.9, 0.7); box('concreteP', cx, h - 0.42, cz, 1.6, 0.2, 1.6, 0.7);
    } else if (type === 'desk' || type === 'boiler' || type === 'tank') {
      // modelled in decor.js
    } else {
      for (let i = 0; i < 6; i++) box('concreteP', cx - 0.6 + rnd() * 1.2, 0.2 + rnd() * 0.5, cz - 0.6 + rnd() * 1.2, 0.5 + rnd() * 0.7, 0.4 + rnd() * 0.5, 0.5 + rnd() * 0.7, 0.8);
      box('boardsP', cx, 0.95, cz, 1.6, 0.15, 0.3);
    }
  }

  // ---------------------------------------------------------------- doors
  buildDoors() {
    const groups = {};
    for (let z = 0; z < GH; z++) for (let x = 0; x < GW; x++) {
      const id = this.doorId[this.idx(x, z)];
      if (id < 0) continue;
      (groups[id] || (groups[id] = [])).push([x, z]);
    }
    const doorMat = ps2(new THREE.MeshPhongMaterial({ map: this.tex.door, shininess: 30, specular: 0x222222 }));
    for (const [id, cells] of Object.entries(groups)) {
      const xs = cells.map((c) => c[0]), zs = cells.map((c) => c[1]);
      const minx = Math.min(...xs), maxx = Math.max(...xs), minz = Math.min(...zs), maxz = Math.max(...zs);
      const alongX = maxx > minx;
      const w = (alongX ? maxx - minx + 1 : maxz - minz + 1) * CELL;
      const cx = (minx + maxx + 1) * CELL / 2, cz = (minz + maxz + 1) * CELL / 2;
      const geo = new THREE.BoxGeometry(alongX ? w : 0.3, DOOR_H, alongX ? 0.3 : w);
      const slab = new THREE.Mesh(geo, doorMat);
      slab.position.set(cx, DOOR_H / 2, cz);
      this.group.add(slab);
      // zones it connects
      const zones = new Set();
      for (const [x, z] of cells) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (this.k(x + dx, z + dz) === K.FLOOR) zones.add(this.zoneAt(x + dx, z + dz));
      }
      this.doors[id] = { id: +id, cells, cost: DOOR_COST[id], open: false, zones: [...zones], slab, x: cx, z: cz, anim: 0, alongX };
    }
  }

  resetState() {
    this.openZones = new Set(['a']);
    this.locked = null;
    for (const d of Object.values(this.doors)) { d.open = false; d.anim = 0; d.drop = 0; d.slab.visible = true; d.slab.position.set(d.x, DOOR_H / 2, d.z); }
    this.resetBoards();
  }
  resetBoards() {
    for (const w of this.windows) {
      w.planks = w.max; w.tearer = null; w.climber = null;
      for (const m of w.meshes) { const h = m.userData.home; m.userData.state = 'on'; m.visible = true; m.castShadow = true; m.position.set(h.x, h.y, h.z); m.rotation.set(0, 0, h.rz); }
    }
  }

  /** the last show: every way out of the theater drops shut. returns the doors it closed */
  lockdown(on) {
    if (on) {
      this.locked = Object.values(this.doors).filter((d) => d.open && d.zones.includes('c'));
      for (const d of this.locked) { d.open = false; d.anim = 0; d.drop = 1; d.slab.visible = true; }
    } else { for (const d of this.locked || []) { d.open = true; d.anim = 0.0001; d.drop = 0; } this.locked = null; }
  }

  openDoor(id) {
    const d = this.doors[id];
    if (!d || d.open) return;
    d.open = true; d.anim = 0.0001;
    for (const z of d.zones) this.openZones.add(z);
  }

  // ---------------------------------------------------------------- windows / barricades
  buildWindows() {
    const plankGeo = new THREE.BoxGeometry(1.95, 0.2, 0.06);
    const plankMat = ps2(new THREE.MeshLambertMaterial({ map: this.tex.plank }));
    this.windows.forEach((w, i) => {
      w.id = i; w.y = w.y || 0;
      if (w.cx !== undefined) { this.windowAt[this.idx(w.cx, w.cz)] = i; w.inside = { cx: w.cx - w.dx, cz: w.cz - w.dz }; w.zone = this.zoneAt(w.inside.cx, w.inside.cz); w.x = this.center(w.cx); w.z = this.center(w.cz); }
      w.innerX = w.x - w.dx * (CELL / 2 + 0.05); w.innerZ = w.z - w.dz * (CELL / 2 + 0.05);
      w.standX = w.x - w.dx * (CELL / 2 + 0.6); w.standZ = w.z - w.dz * (CELL / 2 + 0.6);  // inside, where the player rebuilds
      w.outX = w.x + w.dx * (CELL / 2 + 0.45); w.outZ = w.z + w.dz * (CELL / 2 + 0.45);    // outside, where zombies tear
      w.spawnX = w.x + w.dx * CELL * 2; w.spawnZ = w.z + w.dz * CELL * 2;
      w.yaw = Math.atan2(w.dx, w.dz);
      w.planks = 6; w.max = 6;
      w.group = new THREE.Group();
      w.group.position.set(w.innerX, w.y, w.innerZ);
      w.group.rotation.y = w.yaw;
      this.group.add(w.group);
      w.meshes = [];
      for (let p = 0; p < 6; p++) {
        const m = new THREE.Mesh(plankGeo, plankMat);
        const home = { x: (rnd() - 0.5) * 0.12, y: 1.05 + p * 0.21 + (rnd() - 0.5) * 0.04, z: (p % 2) * 0.05, rz: (rnd() - 0.5) * 0.35 + (p % 2 ? 0.12 : -0.12) };
        m.userData = { home, t: 1, state: 'on' };
        m.position.set(home.x, home.y, home.z); m.rotation.z = home.rz;
        w.group.add(m); w.meshes.push(m);
      }
    });
  }

  removePlank(w) {
    if (w.planks <= 0) return false;
    w.planks--;
    const m = w.meshes[w.planks];
    m.userData.state = 'off'; m.userData.t = 0;
    m.userData.vel = new THREE.Vector3((rnd() - 0.5) * 2, 2 + rnd() * 2, 3 + rnd() * 2); // local +z = outward
    return true;
  }
  addPlank(w) {
    if (w.planks >= w.max) return false;
    const m = w.meshes[w.planks];
    w.planks++;
    m.userData.state = 'fly'; m.userData.t = 0; m.visible = true;
    return true;
  }
  repairAll() { for (const w of this.windows) while (w.planks < w.max) this.addPlank(w); }

  // ---------------------------------------------------------------- lights
  buildLights() {
    const L = (cx, cz, y, color, base, powered, dist = 14, flicker = 0) => {
      const l = new THREE.PointLight(color, 0, dist, 1.2);
      base *= 4;
      l.position.set(this.center(cx + OX), y, this.center(cz));
      this.scene.add(l);
      return { l, base, powered, flicker, phase: rnd() * 100 };
    };
    this.lights = [
      L(14, 25, 3.3, 0xffc07a, 6, false, 16, 0.15),
      L(20.5, 26, 3.3, 0xffc07a, 5.5, false, 16, 0.05),
      L(17.5, 15, 3.0, 0xa8d0ff, 4, true, 14, 0.5),
      L(10, 8, 5.5, 0xffa860, 9, true, 21, 0.05),
      L(25, 8, 5.5, 0xffa860, 9, true, 21, 0.08),
      L(17.5, 5, 4.5, 0xcfdcff, 7, true, 17, 0.3),
      L(6, 14, 3.0, 0xc8ffe4, 6, true, 16, 0.25),
      L(6, 24, 3.0, 0xc8ffe4, 6, true, 16, 0.1),
      L(28.9, 19, 4.4, 0xffc890, 7, true, 17, 0.12),
      L(33.5, 25, 4.4, 0xffc890, 6, true, 16, 0.2),
    ];
    this.redLights = [
      { ...L(22, 21.5, 3.0, 0xff1a10, 5, false, 12), red: true },
      { ...L(3, 20, 3.0, 0xff1a10, 4, false, 12), red: true },
      { ...L(31, 5, 5.0, 0xff1a10, 5, false, 16), red: true },
    ];
    // the furnaces never went out
    this.furnace = L(29.4, 19.4, 1.3, 0xff6a1a, 5, false, 13);
    // lamp fixtures
    const shade = ps2(new THREE.MeshLambertMaterial({ color: 0x2a2a26 }));
    this.bulbMat = new THREE.MeshBasicMaterial({ color: 0x665544 });
    this.bulbMatOn = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });
    this.redBulb = new THREE.MeshBasicMaterial({ color: 0xff2010 });
    const coneG = new THREE.CylinderGeometry(0.12, 0.45, 0.3, 6, 1, true);
    const bulbG = new THREE.BoxGeometry(0.16, 0.12, 0.16);
    for (const o of this.lights) {
      const g = new THREE.Group();
      const c = new THREE.Mesh(coneG, shade); c.material.side = THREE.DoubleSide; c.castShadow = false;
      const b = new THREE.Mesh(bulbG, this.bulbMat); b.position.y = -0.12;
      g.add(c, b);
      const zh = ZONES[this.zoneOfPos(o.l.position.x, o.l.position.z)]?.h ?? 3.4;
      g.position.set(o.l.position.x, Math.min(zh - 0.25, o.l.position.y + 0.4), o.l.position.z);
      const cord = new THREE.Mesh(new THREE.BoxGeometry(0.02, zh - g.position.y, 0.02), shade); cord.position.y = (zh - g.position.y) / 2; g.add(cord);
      this.group.add(g); o.bulb = b;
    }
    for (const o of this.redLights) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), this.redBulb);
      b.position.copy(o.l.position); b.position.y += 0.3; this.group.add(b); o.bulb = b;
    }
    this.ambient = new THREE.HemisphereLight(0x5a6a8a, 0x4a3a2c, 1.5);
    this.scene.add(this.ambient);
    this.power = false;
  }

  /** blackout: 0 = normal, 1 = every lamp out (the red ones take over) */
  updateLights(t, dt, power, blackout = 0) {
    for (const o of this.lights) {
      let target = o.powered ? (power ? o.base : 0) : (power ? o.base : o.base * 0.5);
      if (o.flicker > 0) {
        const n = Math.sin(t * 13 + o.phase) * Math.sin(t * 7.3 + o.phase * 2);
        if (n > 1 - o.flicker * 0.6) target *= 0.25;
        if (Math.sin(t * 0.7 + o.phase) > 0.995) target = 0;
      }
      target *= 1 - blackout; if (this.quake > 0.02) target *= 1 - this.quake * (0.35 + 0.35 * Math.sin(t * 41 + o.phase)); // something heavy walks by
      o.l.intensity += (target - o.l.intensity) * Math.min(1, dt * 14);
      const k = o.l.intensity / o.base;
      o.bulb.material = k > 0.3 ? this.bulbMatOn : this.bulbMat;
      if (o.cone) { o.cone.material.opacity = Math.min(1, k) * 0.42; o.cone.visible = k > 0.02; }
    }
    for (const o of this.redLights) {
      const pulse = Math.max(0, Math.sin(t * 2.4 + o.phase));
      o.l.intensity = (blackout > 0.5 ? 1.7 : power ? 0.25 : 1) * o.base * pulse * pulse;
      o.bulb.visible = pulse > 0.3;
    }
    const f = this.furnace; if (f) f.l.intensity = f.base * (0.75 + 0.18 * Math.sin(t * 7.1) * Math.sin(t * 3.3) + 0.08 * Math.sin(t * 17));
    this.moveDoors(dt); this.movePlanks(dt);
  }
  moveDoors(dt) {
    for (const d of Object.values(this.doors)) {
      if (d.anim > 0 && d.anim < 1) {
        d.anim = Math.min(1, d.anim + dt * 1.2);
        d.slab.position.y = DOOR_H / 2 + d.anim * d.anim * (DOOR_H + 0.1);
        d.slab.position.x = d.x + (Math.random() - 0.5) * 0.04 * (1 - d.anim);
        if (d.anim >= 1) d.slab.visible = false;
      } else if (d.drop > 0) {
        d.drop = Math.max(0, d.drop - dt * 2.6);
        d.slab.position.set(d.x, DOOR_H / 2 + d.drop * d.drop * DOOR_H, d.z);
      }
    }
  }
  movePlanks(dt) {
    for (const w of this.windows) for (const m of w.meshes) {
      const u = m.userData;
      if (u.state === 'off') {
        u.t += dt;
        if (u.t < 1.2) {
          u.vel.y -= 12 * dt;
          m.position.x += u.vel.x * dt; m.position.y += u.vel.y * dt; m.position.z += u.vel.z * dt;
          m.rotation.x += dt * 6; m.rotation.z += dt * 4;
        } else m.visible = false;
      } else if (u.state === 'fly') {
        u.t = Math.min(1, u.t + dt * 3.2);
        const e = 1 - Math.pow(1 - u.t, 3);
        m.position.set(u.home.x, 0.1 + (u.home.y - 0.1) * e + Math.sin(e * Math.PI) * 0.4, u.home.z - (1 - e) * 1.2);
        m.rotation.set((1 - e) * 2, 0, u.home.rz * e);
        if (u.t >= 1) u.state = 'on';
      }
    }
  }

  updateDecor(t, power, dt = 0.016, game = null) { this.decor.update(t, power, dt, game); }

  spawnPoint() { const s = this.objects.find((o) => o.type === 'spawn'); return { x: this.center(s.cx), y: 0, z: this.center(s.cz), yaw: 0 }; }
}
