// DEAD SHIFT — what every place has in common: doors, boarded windows, lamps. field.js puts the ground under it.
import * as THREE from 'three';
import { ps2 } from './ps2.js';
import { rnd, UVS } from './textures.js';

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
  // ---------------------------------------------------------------- doors
  resetState() {
    this.openZones = new Set(['a']);
    this.locked = null;
    for (const d of Object.values(this.doors)) { d.open = false; d.anim = 0; d.drop = 0; d.slab.visible = true; d.slab.position.set(d.x, DOOR_H / 2, d.z); }
    this.resetBoards();
  }
  resetBoards() {
    for (const w of this.windows) {
      w.planks = w.max; w.tearer = null; w.climber = null;
      for (const m of w.meshes) { const h = m.userData.home; m.userData.state = 'on'; m.visible = true; m.position.set(h.x, h.y, h.z); m.rotation.set(0, 0, h.rz); }
    }
    this.setPlanks(true);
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
      w.group = new THREE.Object3D(); w.group.position.set(w.innerX, w.y, w.innerZ); w.group.rotation.y = w.yaw; w.group.updateMatrix();
      w.meshes = [];
      for (let p = 0; p < 6; p++) {
        const m = new THREE.Object3D();
        const home = { x: (rnd() - 0.5) * 0.12, y: 1.05 + p * 0.21 + (rnd() - 0.5) * 0.04, z: (p % 2) * 0.05, rz: (rnd() - 0.5) * 0.35 + (p % 2 ? 0.12 : -0.12) };
        m.userData = { home, t: 1, state: 'on' };
        m.position.set(home.x, home.y, home.z); m.rotation.z = home.rz;
        w.meshes.push(m);
      }
    });
    // every board in the place is one draw: the boards themselves are only positions
    this.planks = new THREE.InstancedMesh(plankGeo, plankMat, Math.max(1, this.windows.length * 6)); this.planks.frustumCulled = false; this.planks.castShadow = true; this.planks.receiveShadow = true; this.group.add(this.planks); this.setPlanks(true);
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
  /** put the boards where they are now. all: every one, or only those on the move */
  setPlanks(all = false) {
    if (!this.planks) return; const M = this._pm || (this._pm = new THREE.Matrix4()); let any = false;
    this.windows.forEach((w, i) => w.meshes.forEach((m, k) => {
      const u = m.userData, still = u.state === 'on' || !m.visible; if (!all && still && u.set) return; u.set = still; any = true;
      if (m.visible) { m.updateMatrix(); M.multiplyMatrices(w.group.matrix, m.matrix); } else M.makeScale(0, 0, 0);
      this.planks.setMatrixAt(i * 6 + k, M);
    }));
    if (any) this.planks.instanceMatrix.needsUpdate = true;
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
    this.setPlanks();
  }

  updateDecor(t, power, dt = 0.016, game = null) { this.decor.update(t, power, dt, game); }

  spawnPoint() { const s = this.objects.find((o) => o.type === 'spawn'); return { x: this.center(s.cx), y: 0, z: this.center(s.cz), yaw: 0 }; }
}
