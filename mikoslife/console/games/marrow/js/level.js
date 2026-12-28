// MARROW SPRING: the world, one hand-built climb. Written as (x, h) in px on an unrolled sheet, h = height above the ground, 50 px = 1 m.
// At run time y = -h. bend.js stands this sheet up in front of the tower, flat and upright, so every jump looks like what it is.
import { rng, clamp, smooth } from './util.js';

export const G = 1500;
export const PX_PER_M = 50;
export const SUMMIT_H = 14700;   // the moon gate
export const HEART_H = 18620;    // the far side, past the gate

// inks: a = the bright drum, b = the dark drum. Each part of the climb changes one of them. night: the sheet is printed inside out.
export const ZONES = [
  { name: 'Ossuary Gate', sub: 'the way in is up', h0: -99999, a: '#ff5a86', b: '#2350a8', night: 0, wind: 0 },
  { name: 'Hanging Ruins', sub: 'a town that forgot to fall', h0: 1800, a: '#ffcf1a', b: '#2350a8', night: 0, wind: 0 },
  { name: 'Glowcap Hollow', sub: 'soft underfoot', h0: 3600, a: '#ffcf1a', b: '#0f5c46', night: 1, wind: 0 },
  { name: 'Rootwell', sub: 'nobody has seen the tree', h0: 5400, a: '#ff7a4d', b: '#0f5c46', night: 0, wind: 0 },
  { name: 'Drifting Isles', sub: 'the ground let go here', h0: 7200, a: '#ff7a4d', b: '#1b5fae', night: 0, wind: 120 },
  { name: 'Gale Spires', sub: 'wait for the calm', h0: 9200, a: '#5fd0c4', b: '#1b5fae', night: 0, wind: 480 },
  { name: 'Rime Stair', sub: 'everything slides', h0: 11000, a: '#5fd0c4', b: '#55409c', night: 0, wind: 90 },
  { name: 'Moonveil', sub: 'the last bell is the moon', h0: 12800, a: '#ffc02e', b: '#3b2f86', night: 1, wind: 0 },
  { name: 'The Far Side', sub: 'where weight lets go', h0: 15000, a: '#ff5a86', b: '#3b2f86', night: 1, wind: 0, grav: 0.42 },
];
// Caves behind the walls, each with one idea of its own. Beside the climb, never needed.
export const REGIONS = [
  { id: 'cistern', name: 'Drowned Cistern', sub: 'the spring pushes off water', side: 1, mouth: 1650, x0: 1650, x1: 2900, h0: 1880, h1: 2980, a: '#5fd0c4', b: '#2350a8', night: 1, wind: 0 },
  { id: 'bellows', name: 'The Bellows', sub: 'ride the breath', side: -1, mouth: 90, x0: -1080, x1: 90, h0: 5180, h1: 7060, a: '#ff5a3c', b: '#0f5c46', night: 1, wind: 0 },
  { id: 'orrery', name: 'The Orrery', sub: 'small moons bend your flight', side: 1, mouth: 1680, x0: 1680, x1: 3050, h0: 11780, h1: 13420, a: '#ff5a86', b: '#55409c', night: 1, wind: 0, grav: 0.8 },
];

export function regionAt(x, h) {
  for (const r of REGIONS) if (h > r.h0 && h < r.h1 && (r.side > 0 ? x > r.mouth : x < r.mouth)) return r;
  return null;
}
// 0..1: how far inside a side region a point is (soft edges, for colour and sound)
export function regionBlend(x, h, out) {
  for (const r of REGIONS) {
    const v = Math.min((h - r.h0 + 60) / 180, (r.h1 + 60 - h) / 180);
    const u = (r.side > 0 ? x - (r.mouth - 170) : r.mouth + 170 - x) / 420;
    const t = smooth(clamp(Math.min(u, v), 0, 1));
    if (t > 0) { out.region = r; out.t = t; return out; }
  }
  out.region = null; out.t = 0;
  return out;
}
export function gravityAt(x, h) {
  const r = regionAt(x, h);
  if (r) return r.grav || 1;
  if (h < 14880) return 1;
  return 1 + (0.42 - 1) * smooth(clamp((h - 14880) / 260, 0, 1));
}

export function zoneIndexAt(h) {
  let i = 0;
  for (let k = 1; k < ZONES.length; k++) if (h >= ZONES[k].h0) i = k;
  return i;
}

const CELL = 128;

export class World {
  constructor() {
    this.polys = [];
    this.segs = [];
    this.grid = new Map();
    this.bells = [];
    this.moss = [];
    this.runes = [];
    this.decor = [];
    this.crystals = [];
    this.waters = [];   // { x0, x1, h0, h1 }  the spring can push off water itself
    this.vents = [];    // { x, w, h0, h1, phase, on, off }  breathing columns of air
    this.orbs = [];     // { x, h, r, reach, pull }  little moons that bend a flight
    this.bones = [];    // { id, x, h }  resting places of the old bones
    this.prints = [];   // { id, x, h }  misprints, small secrets off the path
    this.folk = [];     // { id, x, h, say }  who lives here
    this.route = [];    // the way up, in order: { x1, x2, h, mat, echo }
    this.stamp = 1; this.regions = REGIONS;
    this.start = { x: 300, h: 0 };
    this.summit = null;
    this.windPhase = 0;
    this._res = { seg: null, nx: 0, ny: 0, depth: 0, qx: 0, qy: 0 };
    build(this);
    for (const p of this.polys) this._indexPoly(p);
    this.cracks = this.polys.filter((p) => p.crack);
  }

  addPoly(pts, mat = 'stone', opts = {}) {
    // orient so outward normal = (e.y, -e.x)
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (area < 0) pts.reverse();
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (const [x, y] of pts) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const poly = { pts, mat, minX, minY, maxX, maxY, zone: zoneIndexAt(-minY + 0), segs: [], ...opts };
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ex = b[0] - a[0], ey = b[1] - a[1];
      const len = Math.hypot(ex, ey);
      if (len < 0.5) continue;
      poly.segs.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], ex, ey, len2: len * len, nx: ey / len, ny: -ex / len, mat, poly, dead: false, stamp: 0 });
    }
    this.polys.push(poly);
    return poly;
  }

  _indexPoly(poly) {
    for (const s of poly.segs) {
      this.segs.push(s);
      const x0 = Math.floor(Math.min(s.ax, s.bx) / CELL) - 1, x1 = Math.floor(Math.max(s.ax, s.bx) / CELL) + 1;
      const y0 = Math.floor(Math.min(s.ay, s.by) / CELL) - 1, y1 = Math.floor(Math.max(s.ay, s.by) / CELL) + 1;
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
        const k = (cx + 4096) * 65536 + (cy + 32768);
        let arr = this.grid.get(k);
        if (!arr) this.grid.set(k, (arr = []));
        arr.push(s);
      }
    }
  }

  // Deepest contact of a circle against all solid geometry, or null.
  // crystals: echo crystals are one-way platforms (only their upward faces, only from above).
  contact(px, py, r, ignore = null, crystals = false) {
    const st = ++this.stamp;
    const res = this._res;
    let best = -1;
    const cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
    const test = (s) => {
      if (s.stamp === st || s === ignore || s.dead) return;
      s.stamp = st;
      const rx = px - s.ax, ry = py - s.ay;
      let t = (rx * s.ex + ry * s.ey) / s.len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = s.ax + s.ex * t, qy = s.ay + s.ey * t;
      const dx = px - qx, dy = py - qy;
      const side = rx * s.nx + ry * s.ny;
      if (side < -r * 2.6) return;
      let depth, nx, ny;
      if (side >= 0) {
        const d2 = dx * dx + dy * dy;
        if (d2 >= r * r) return;
        const d = Math.sqrt(d2);
        depth = r - d;
        if (d > 1e-4) { nx = dx / d; ny = dy / d; } else { nx = s.nx; ny = s.ny; }
      } else {
        if (t <= 0 || t >= 1) return;
        depth = r - side;
        nx = s.nx; ny = s.ny;
      }
      if (depth > best) {
        best = depth;
        res.seg = s; res.nx = nx; res.ny = ny; res.depth = depth; res.qx = qx; res.qy = qy;
      }
    };
    const span = r > CELL * 0.5 ? 1 : 0;
    for (let ix = cx - span; ix <= cx + span; ix++) for (let iy = cy - span; iy <= cy + span; iy++) {
      const arr = this.grid.get((ix + 4096) * 65536 + (iy + 32768));
      if (arr) for (let i = 0; i < arr.length; i++) test(arr[i]);
    }
    if (crystals) for (const c of this.crystals) {
      if (px < c.minX - r || px > c.maxX + r || py < c.minY - r || py > c.maxY + r) continue;
      for (const s of c.segs) {
        if (s.ny > -0.3 || s.dead || s === ignore) continue;
        const side = (px - s.ax) * s.nx + (py - s.ay) * s.ny;
        if (side < -1.5) continue;
        test(s);
      }
    }
    return best > 0 ? res : null;
  }

  waterAt(x, h) {
    for (const w of this.waters) if (x > w.x0 && x < w.x1 && h > w.h0 && h < w.h1) return w;
    return null;
  }
  // 0..1: how hard a vent is blowing right now
  ventPower(v, t) {
    const p = (t + v.phase) % (v.on + v.off);
    if (p > v.on) return 0;
    return smooth(clamp(Math.min(p / 0.35, (v.on - p) / 0.4), 0, 1));
  }
  // extra pull at a point: vents push up, moons pull in
  forceAt(x, h, t, out) {
    out.x = 0; out.y = 0;
    for (const v of this.vents) {
      if (h < v.h0 || h > v.h1 + 120) continue;
      const d = Math.abs(x - v.x) / (v.w * 0.5);
      if (d > 1.25) continue;
      const k = this.ventPower(v, t) * smooth(clamp((1.25 - d) / 0.4, 0, 1)) * smooth(clamp((v.h1 + 120 - h) / 260, 0, 1));
      out.y -= 2750 * k;
      out.x += clamp(v.x - x, -40, 40) * 6 * k;
    }
    for (const o of this.orbs) {
      const dx = o.x - x, dy = -o.h - (-h);
      const d = Math.hypot(dx, dy);
      if (d > o.reach || d < 1) continue;
      const k = Math.pow(1 - d / o.reach, 0.6) * o.pull / d;
      out.x += dx * k; out.y += dy * k;
    }
    return out;
  }

  windAt(x, h, t) {
    if (regionAt(x, h)) return 0;
    const zi = zoneIndexAt(h);
    const z = ZONES[zi];
    if (!z.wind) return 0;
    // gusts that swap direction, with a calm window between
    const ph = t * 0.42 + h * 0.0004;
    const g = Math.sin(ph) * 0.85 + Math.sin(ph * 2.7 + 1.3) * 0.25;
    const shaped = Math.sign(g) * Math.pow(Math.abs(g), 1.6);
    return shaped * z.wind;
  }

  // An echo set hard: a flat step at (x, top y). You rise through it and stand on it.
  addCrystal(x, y, ghost, now, w = 64) {
    const pts = [[x - w, y + 5], [x - w + 9, y], [x + w - 9, y], [x + w, y + 5], [x + w * 0.5, y + 24], [x - w * 0.5, y + 24]], segs = [];
    const c = { x, y, w, pts, segs, born: now, life: 9, maxLife: 9, ghost: { ...ghost }, minX: x - w, minY: y, maxX: x + w, maxY: y + 24, hits: 0 };
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], ex = q[0] - p[0], ey = q[1] - p[1], len = Math.hypot(ex, ey); segs.push({ ax: p[0], ay: p[1], bx: q[0], by: q[1], ex, ey, len2: len * len, nx: ey / len, ny: -ex / len, mat: 'crystal', poly: null, crystal: c, dead: false, stamp: 0 }); }
    this.crystals.push(c); return c;
  }

  updateCrystals(dt, onShatter) {
    for (let i = this.crystals.length - 1; i >= 0; i--) {
      const c = this.crystals[i];
      c.life -= dt;
      if (c.life <= 0) {
        for (const s of c.segs) s.dead = true;
        this.crystals.splice(i, 1);
        onShatter && onShatter(c);
      }
    }
  }

  // cracked ledges: stand on one and it goes, a little later it is back
  crackle(poly) { if (poly.crack && !(poly.fuse > 0) && !(poly.gone > 0)) { poly.fuse = 1.5; return true; } return false; }
  updateCracks(dt, onFall, onBack) {
    for (const p of this.cracks) {
      if (p.fuse > 0) { p.fuse -= dt; if (p.fuse <= 0) { p.gone = 2.4; for (const s of p.segs) s.dead = true; onFall && onFall(p); } }
      else if (p.gone > 0) { p.gone -= dt; if (p.gone <= 0) { for (const s of p.segs) s.dead = false; onBack && onBack(p); } }
    }
  }
  mendCracks() { for (const p of this.cracks) { p.fuse = p.gone = 0; for (const s of p.segs) s.dead = false; } }

  clearCrystals() {
    for (const c of this.crystals) for (const s of c.segs) s.dead = true;
    this.crystals.length = 0;
  }
}

// ---------------------------------------------------------------- level build
function build(W) {
  const R = rng(90210);
  const jag = (a) => (R() - 0.5) * 2 * a;

  // ---- shape helpers (x, h authoring) ----
  function ledge(x1, x2, h, mat = 'stone', t = 70, opts = {}) {
    const y = -h;
    const w = x2 - x1;
    const pts = [[x1, y + 6], [x1 + 6, y], [x2 - 6, y], [x2, y + 6], [x2 - 3, y + t * 0.5]];
    const n = Math.max(2, Math.round(w / 45));
    for (let i = 1; i < n; i++) {
      const fx = x2 - (w * i) / n;
      const mid = 1 - Math.abs(i / n - 0.5) * 2;
      pts.push([fx + jag(8), y + t * (0.75 + mid * 0.45) + jag(12)]);
    }
    pts.push([x1 + 3, y + t * 0.5]);
    return W.addPoly(pts, mat, { kind: 'ledge', top: h, x1, x2, ...opts });
  }
  function island(x1, x2, h, mat = 'stone', depth = 160, opts = {}) {
    const y = -h;
    const w = x2 - x1;
    const pts = [[x1, y + 8], [x1 + 8, y], [x2 - 8, y], [x2, y + 8]];
    const n = Math.max(4, Math.round(w / 34));
    for (let i = 1; i < n; i++) {
      const f = i / n;
      const bulge = Math.sin(f * Math.PI);
      pts.push([x2 - w * f + jag(6), y + 14 + depth * Math.pow(bulge, 1.6) + jag(depth * 0.08)]);
    }
    return W.addPoly(pts, mat, { kind: 'island', top: h, x1, x2, ...opts });
  }
  function slab(x1, h1, x2, h2, t, mat = 'root', opts = {}) {
    const pts = [[x1, -h1], [x2, -h2], [x2, -h2 + t], [x1, -h1 + t]];
    return W.addPoly(pts, mat, { kind: 'slope', top: Math.min(h1, h2), x1: Math.min(x1, x2), x2: Math.max(x1, x2), ...opts });
  }
  function mushroom(cx, h, hw) {
    const y = -h;
    const pts = [];
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI; // left -> top -> right
      pts.push([cx + Math.cos(a) * hw, y + 22 + Math.sin(a) * 22]);
    }
    pts.push([cx + hw * 0.7, y + 30], [cx - hw * 0.7, y + 30]);
    // collider top sits at y (cap apex)
    return W.addPoly(pts, 'mush', { kind: 'mush', cx, top: h, hw, x1: cx - hw * 0.6, x2: cx + hw * 0.6 });
  }
  function bell(x, h) {
    const b = { id: W.bells.length, x, h: h + 178, standX: x, standH: h, rung: false, swing: 0, swingV: 0 };
    W.bells.push(b);
    W.decor.push({ type: 'bellpost', x, h });
  }
  const moss = (x1, x2, h) => W.moss.push({ x1, x2, h, pulse: 0 });
  const rune = (x, h, text, size = 20) => W.runes.push({ x, h, text, size });
  const dec = (type, x, h, o = {}) => W.decor.push({ type, x, h, seed: R(), ...o });

  // ---- side walls (zone-shaped canyon) ----
  const LW = [-60, -40, 40, 110, -520, -520, -20, -320, -900];
  const RW = [1680, 1650, 1550, 1630, 2120, 2120, 1660, 1920, 2500];
  const wallX = (arr, h) => {
    const i = zoneIndexAt(h);
    let v = arr[i];
    if (i + 1 < ZONES.length) {
      const t = clamp((h - (ZONES[i + 1].h0 - 60)) / 60, 0, 1);
      v += (arr[i + 1] - arr[i]) * t;
    }
    return v;
  };
  const TOP = 20400;
  const profile = (arr, side) => {
    const pts = [];
    for (let h = -800; h <= TOP; h += 120) {
      const n = (Math.sin(h * 0.011) * 14 + Math.sin(h * 0.0037 + 2) * 12) * (side < 0 ? 1 : -0.9);
      pts.push([wallX(arr, h) + n, h]);
    }
    // carve the side regions out of the wall
    for (const r of REGIONS) {
      if (r.side !== side) continue;
      const far = side > 0 ? r.x1 : r.x0;
      const near = (h) => { let k = 0; while (k < pts.length - 2 && pts[k + 1][1] < h) k++; const a = pts[k], b = pts[k + 1]; return a[0] + (b[0] - a[0]) * ((h - a[1]) / (b[1] - a[1])); };
      const lo = near(r.h0 + 20), hi = near(r.h1 - 20);
      const cave = [[lo, r.h0 + 20], [lo + side * 26, r.h0 + 14]];
      const deep = Math.abs(far - lo);
      for (let u = 0.2; u < 1; u += 0.2) cave.push([lo + side * deep * u, r.h0 + 20 + Math.sin(u * 9) * 5]);
      cave.push([far, r.h0 + 60]);
      for (let h = r.h0 + 180; h < r.h1 - 120; h += 120) cave.push([far + Math.sin(h * 0.013) * 24, h]);
      cave.push([far, r.h1 - 70]);
      for (let u = 0.8; u > 0.05; u -= 0.12) cave.push([hi + side * Math.abs(far - hi) * u, r.h1 - 20 + Math.sin(u * 23) * 34]);
      cave.push([hi, r.h1 - 16]);
      const i0 = pts.findIndex((q) => q[1] >= r.h0 + 14), i1 = pts.findIndex((q) => q[1] > r.h1 - 16);
      pts.splice(i0, i1 - i0, ...cave);
    }
    return pts.map(([x, h]) => [x, -h]);
  };
  const left = profile(LW, -1), right = profile(RW, 1);
  W.addPoly([...left, [-5000, -TOP], [-5000, 800]], 'wall', { kind: 'wall', side: -1 });
  W.addPoly([...right, [6600, -TOP], [6600, 800]], 'wall', { kind: 'wall', side: 1 });
  // ground
  W.addPoly([[-5000, 0], [6600, 0], [6600, 900], [-5000, 900]], 'stone', { kind: 'ground', top: 0, x1: -5000, x2: 6600 });

  // ---- the way up is written as it is climbed: go() keeps the order for the camera and for the test rider
  const go = (p, o = {}) => { const m = p.mat === 'mush'; W.route.push({ x1: m ? p.cx - p.hw * 0.7 : p.x1, x2: m ? p.cx + p.hw * 0.7 : p.x2, h: p.top, mat: p.mat, ...o }); return p; };
  const print = (x, h) => W.prints.push({ id: W.prints.length, x, h: h + 62 });
  const folk = (id, x, h, say) => W.folk.push({ id, x, h, say });
  W.route.push({ x1: 230, x2: 470, h: 0, mat: 'stone' });

  // ================= 0 · OSSUARY GATE: learn to coil, learn to lean =================
  rune(330, 262, 'Hold {coil}, let go', 30);
  rune(690, 372, 'Lean with {lean}', 28);
  dec('arch', 90, 0, { w: 260, ht: 300 });
  dec('flowers', 420, 0, { n: 5 }); dec('flowers', 180, 0, { n: 4 }); dec('flowers', 1010, 0, { n: 7 }); dec('flowers', 1480, 0, { n: 5 });
  dec('statue', 1290, 0, { ht: 380 });
  go(ledge(540, 820, 150)); dec('flowers', 580, 150, { n: 3 });
  go(ledge(930, 1140, 360)); folk('snail', 1080, 360, 'Everyone goes up. Bones come down.');
  go(ledge(1220, 1540, 560)); bell(1400, 560); dec('column', 1250, 560, { ht: 200, broken: 0.2 });
  rune(1300, 900, '{recall} brings you back to the bell', 22);
  go(ledge(880, 1080, 800)); dec('flowers', 1040, 800, { n: 3 });
  go(ledge(500, 740, 1010)); dec('column', 700, 1010, { ht: 180, broken: 0.5 });
  go(ledge(170, 420, 1240)); moss(210, 380, 1240); dec('skulls', 220, 1240);
  go(ledge(540, 680, 1480, 'bone', 90));
  go(ledge(800, 1050, 1700)); dec('arch', 925, 1700, { w: 200, ht: 220 });
  ledge(60, 170, 700, 'bone', 60); print(110, 700);          // a hop back to the left from the fifth ledge

  // ================= 1 · HANGING RUINS: the first wall no jump can reach =================
  go(ledge(1150, 1350, 1930)); dec('chains', 1240, 1930);
  go(ledge(1410, 1640, 2160)); bell(1520, 2160); moss(1440, 1600, 2160);
  rune(1190, 2650, 'Too high? Jump, then stand on your echo', 24);
  rune(1190, 2510, '{echo} when the echo is at its top', 22);
  go(ledge(1060, 1310, 2810, 'stone', 80), { echo: 1 }); dec('column', 1100, 2810, { ht: 220, broken: 0.25 }); dec('chains', 1180, 2810);
  go(ledge(690, 900, 3040, 'stone', 60, { crack: true })); rune(800, 3270, 'Cracked. Be quick', 22); dec('banner', 760, 3040);
  go(ledge(290, 520, 3270)); folk('thread', 340, 3270, 'This town hangs by a thread. I am the thread.');
  go(ledge(60, 250, 3490));
  ledge(620, 720, 2480, 'stone', 60); print(670, 2480); dec('chains', 670, 2480);

  // ================= 2 · GLOWCAP HOLLOW: things that throw you =================
  go(ledge(370, 640, 3700, 'fungus')); bell(500, 3700); dec('shrooms', 600, 3700);
  go(mushroom(840, 3650, 84)); rune(840, 3900, 'Land on a cap', 24);
  go(ledge(1010, 1240, 4110, 'fungus')); dec('shrooms', 1060, 4110); folk('aunt', 1180, 4110, 'Bounce on my sisters. They like it.');
  go(ledge(1330, 1500, 4340, 'fungus')); dec('vines', 1420, 4340);
  go(mushroom(1060, 4470, 76));
  go(ledge(640, 870, 4960, 'fungus')); dec('shrooms', 700, 4960); dec('vines', 700, 4960);
  go(ledge(270, 470, 5190, 'fungus')); moss(290, 450, 5190);
  go(ledge(560, 740, 5400, 'fungus')); dec('shrooms', 580, 5400);
  mushroom(1520, 4640, 60); ledge(1440, 1540, 5180, 'fungus', 60); print(1490, 5180);

  // ================= 3 · ROOTWELL =================
  go(ledge(880, 1100, 5610, 'root')); bell(990, 5610);
  go(ledge(1180, 1310, 5830, 'root', 60)); dec('roots', 1270, 5830);
  go(ledge(1390, 1580, 6040, 'root')); moss(1410, 1570, 6040);
  go(ledge(1000, 1260, 6700, 'root', 80), { echo: 1 }); dec('roots', 1100, 6700); folk('mole', 1050, 6700, 'I dug all my life. Turns out it was up.');
  go(ledge(570, 750, 6930, 'root', 60, { crack: true })); dec('bulbs', 640, 6930);
  go(ledge(190, 420, 7150, 'root')); dec('roots', 280, 7150);
  ledge(1480, 1570, 7060, 'root', 60); print(1525, 7060);

  // ================= 4 · DRIFTING ISLES: the ground lets go =================
  go(island(470, 730, 7370, 'stone', 110)); bell(580, 7370); dec('tree', 480, 7370);
  go(island(920, 1060, 7600, 'stone', 140));
  go(island(1250, 1440, 7830, 'stone', 180)); moss(1270, 1420, 7830); dec('tree', 1410, 7830);
  go(island(850, 1130, 8490, 'stone', 240), { echo: 1 }); dec('falls', 980, 8490); folk('sheep', 920, 8490, 'Please do not cut the string.');
  go(island(470, 650, 8720, 'stone', 150)); dec('tree', 520, 8720);
  go(island(90, 290, 8950, 'stone', 160)); dec('falls', 200, 8950);
  island(1620, 1740, 8260, 'stone', 100); print(1680, 8260);

  // ================= 5 · GALE SPIRES: narrow tops and a wind that turns =================
  go(ledge(380, 640, 9180, 'stone', 90)); bell(510, 9180); moss(400, 620, 9180); dec('flags', 610, 9180);
  rune(520, 9600, 'The wind turns. Coil to hold on', 22);
  const spire = (x1, x2, h, d) => W.addPoly([[x1, -h], [x2, -h], [x2 - 12, -h + d * 0.36], [(x1 + x2) / 2 + 8, -h + d], [(x1 + x2) / 2 - 8, -h + d], [x1 + 12, -h + d * 0.36]], 'stone', { kind: 'spire', top: h, x1, x2 });
  go(spire(820, 930, 9410, 500));
  go(spire(1090, 1190, 9650, 520));
  go(ledge(1330, 1530, 9890, 'stone', 90)); moss(1350, 1510, 9890); dec('flags', 1490, 9890); folk('fisher', 1390, 9890, 'I fish for hats up here. You have no hat.');
  go(ledge(950, 1190, 10540, 'stone', 90), { echo: 1 }); dec('flags', 980, 10540);
  go(ledge(620, 730, 10760, 'stone', 60, { crack: true }));
  go(ledge(230, 400, 10980, 'stone', 80));
  spire(-330, -230, 10300, 460); print(-280, 10300);

  // ================= 6 · RIME STAIR: nothing stays put =================
  go(ledge(470, 720, 11200, 'stone')); bell(600, 11200); moss(490, 700, 11200);
  rune(600, 11610, 'Coil early on ice', 24);
  go(ledge(890, 1040, 11430, 'ice')); dec('icicles', 960, 11430);
  go(ledge(1165, 1285, 11650, 'ice', 60, { crack: true })); dec('icicles', 1220, 11650);
  go(ledge(1380, 1580, 11860, 'ice')); moss(1400, 1570, 11860);
  go(ledge(1000, 1250, 12500, 'stone', 80), { echo: 1 }); dec('icicles', 1120, 12500); folk('tooth', 1060, 12500, 'I was a puddle once. Good years.');
  go(ledge(640, 770, 12720, 'ice')); dec('icicles', 720, 12720);
  ledge(60, 160, 12330, 'ice', 60); print(110, 12330);

  // ================= 7 · MOONVEIL =================
  go(island(260, 510, 12940, 'cloud', 60)); bell(390, 12940); moss(280, 500, 12940);
  go(island(650, 790, 13170, 'cloud', 50));
  go(ledge(940, 1070, 13400, 'temple', 60, { crack: true })); dec('lantern', 1000, 13400);
  go(ledge(1220, 1500, 13620, 'temple')); moss(1240, 1480, 13620); dec('lantern', 1460, 13620); folk('porter', 1290, 13620, 'The moon is open. Mind the step.');
  rune(990, 13900, 'Stand on your echo. Then echo again', 24);
  go(ledge(820, 1070, 14550, 'temple', 90), { echo: 2 }); dec('lantern', 860, 14550); dec('column', 1040, 14550, { ht: 170, broken: 0, temple: true });
  go(ledge(120, 450, SUMMIT_H, 'temple', 110, { summit: true })); W.summit = { x1: 120, x2: 450, h: SUMMIT_H }; dec('moongate', 300, SUMMIT_H);
  ledge(1540, 1640, 14060, 'temple', 60); print(1590, 14060);

  // ================= beside the climb: old bones and caves =================
  const bone = (id, x, h) => { W.bones.push({ id, x, h }); W.decor.push({ type: 'plinth', x, h }); };
  const orb = (x, h, r, reach, pull) => {
    const pts = [];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; pts.push([x + Math.cos(a) * r, -h + Math.sin(a) * r]); }
    W.addPoly(pts, 'moon', { kind: 'orb', cx: x, cy: -h, r, top: h + r, x1: x - r * 0.4, x2: x + r * 0.4 });
    W.orbs.push({ x, h, r, reach, pull });
  };
  const vent = (x, w, h0, h1, phase, on = 2.6, off = 2.2) => { W.vents.push({ x, w, h0, h1, phase, on, off }); dec('vent', x, h0, { w }); };

  // ---- the first old bone, one hop off the path
  ledge(1300, 1470, 1090, 'bone', 80);
  bone('iron', 1395, 1090);
  dec('skulls', 1330, 1090);

  // ---- THE DROWNED CISTERN (behind the wall beside the second bell)
  W.addPoly([[1630, -1880], [1640, -2330], [1652, -2350], [1742, -2350], [1756, -2330], [1770, -1880]], 'stone', { kind: 'ledge', dam: true, top: 2350, x1: 1652, x2: 1742 });
  rune(1560, 2560, 'Something hums under the water', 22);
  W.waters.push({ x0: 1700, x1: 2960, h0: 1860, h1: 2318 });
  rune(1960, 2130, '{coil} pushes off the water', 24);
  slab(1755, 2120, 1900, 2095, 60, 'stone');
  W.addPoly([[2230, -3000], [2370, -3000], [2352, -2500], [2338, -2190], [2300, -2118], [2262, -2190], [2246, -2600]], 'stone', { kind: 'spire', top: 3000, x1: 2262, x2: 2338 });
  ledge(2440, 2560, 2070, 'stone', 60);
  dec('shrooms', 2500, 2070);
  ledge(2600, 2830, 2336, 'stone', 90);
  bone('hollow', 2730, 2336);
  moss(2620, 2690, 2336);
  dec('column', 2806, 2336, { ht: 190, broken: 0.4 });
  dec('chains', 2050, 3000); dec('chains', 1880, 3010);
  dec('statue', 2100, 1898, { ht: 250 });

  // ---- THE BELLOWS (left of the Rootwell: a way round the second echo wall, if you can ride it)
  W.addPoly([[34, -5760], [70, -5720], [124, -5770], [136, -6200], [120, -6560], [76, -6590], [40, -6540], [22, -6150]], 'root', { kind: 'spire', top: 6590, x1: 40, x2: 120 });
  ledge(-30, 110, 5300, 'root', 70);
  rune(40, 5500, 'A cave that breathes', 24);
  vent(-260, 200, 5196, 6200, 0);
  ledge(-600, -400, 5990, 'root', 80);
  moss(-580, -500, 5990);
  dec('bulbs', -440, 5990);
  ledge(-800, -640, 5520, 'root', 70);
  dec('roots', -720, 5520);
  vent(-880, 200, 5196, 6600, 2.1);
  ledge(-740, -560, 6500, 'root', 80);
  bone('cricket', -660, 6500);
  dec('shrooms', -600, 6500);
  vent(-300, 180, 6060, 6700, 1.1);
  ledge(-60, 130, 6760, 'root', 80);
  dec('bulbs', 20, 6760);

  // ---- THE LONG FEMUR (across the wind, far left of the isles)
  island(-430, -240, 9120, 'stone', 150);
  bone('long', -340, 9120);
  dec('tree', -410, 9120);

  // ---- THE ORRERY (right of the Rime Stair: a way round the fifth echo wall)
  W.addPoly([[1650, -12340], [1690, -12290], [1744, -12350], [1756, -12640], [1738, -12900], [1690, -12930], [1640, -12890], [1636, -12600]], 'stone', { kind: 'spire', top: 12930, x1: 1650, x2: 1740 });
  ledge(1720, 1860, 11990, 'ice', 70);
  rune(1835, 12190, 'Small moons bend your flight', 24);
  orb(2150, 12360, 44, 430, 2600);
  ledge(2420, 2560, 12130, 'stone', 70);
  moss(2440, 2540, 12130);
  orb(2760, 12420, 40, 400, 2500);
  ledge(2860, 3020, 12700, 'stone', 80);
  bone('moth', 2950, 12700);
  dec('lantern', 2890, 12700);
  orb(2540, 12880, 52, 470, 2700);
  ledge(2060, 2230, 12860, 'stone', 70);
  dec('icicles', 2140, 12860);
  ledge(1700, 1840, 13160, 'temple', 70);
  dec('lantern', 1730, 13160);

  // ================= 8 · THE FAR SIDE: past the moon gate, low gravity =================
  W.main = W.route.length; // the climb ends here, what follows is for those who go through the gate
  go(island(600, 860, 15250, 'temple', 90)); moss(620, 740, 15250); bell(780, 15250);
  rune(740, 15640, 'You weigh less here', 26);
  orb(1330, 15760, 70, 620, 1500);
  go(ledge(1760, 1960, 15900, 'bone', 90)); dec('skulls', 1860, 15900);
  orb(1260, 16320, 56, 540, 1500);
  go(ledge(520, 720, 16440, 'bone', 90)); moss(540, 700, 16440);
  orb(60, 16900, 80, 640, 1600);
  go(ledge(-420, -240, 17150, 'bone', 90)); dec('skulls', -330, 17150);
  orb(340, 17480, 50, 480, 1500);
  go(ledge(900, 1120, 17560, 'bone', 90)); moss(920, 1100, 17560); bell(1050, 17560);
  orb(1560, 17980, 70, 620, 1600);
  go(ledge(1760, 1960, 18170, 'bone', 90)); print(1890, 18170);
  go(ledge(640, 1120, HEART_H, 'bone', 120, { heart: true })); dec('heart', 800, HEART_H); W.heart = { x: 800, h: HEART_H };
}
