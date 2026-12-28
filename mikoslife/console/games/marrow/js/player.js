// MARROW SPRING: the skeleton and its pogo. Two keys to lean, one to coil. It never stops bouncing on its own.
// Units are px on the unrolled climb (50 px = 1 m), y down. bend.js stands it up in front of the tower for the eye.
import { G, gravityAt } from './level.js';
import { clamp, wrapAngle, ik, lerp } from './util.js';

export const L0 = 72;                 // hip to tip at rest
const CMAX = 34, TIP_R = 5, BODY_R = 15, HEAD_R = 13;
export const VMIN = 430, VMAX = 1200; // slowest and fastest launch
export const MAX_LEAN = 0.74;         // how far you can aim off straight up
export const COIL_T = 0.6;            // seconds to a full coil
export const ECHO_DELAY = 1.5;
const BREAK_V = 1580;                 // land harder than this and the bones fly
const K_SPRING = 520, D_SPRING = 16;

// The old bones. Each one changes the bounce, and each one costs something.
const PLAIN = { power: 1, coil: 1, fall: 1, weight: 1, wind: 1, keep: 0.42, ironLegs: false, kick: false, grip: false };
export const BONES = {
  iron: { name: 'Iron heel', gives: 'Long drops throw you back up', costs: 'A heavier jump', ...PLAIN, power: 0.965, keep: 0.76, ironLegs: true },
  hollow: { name: 'Hollow rib', gives: 'You fall slower', costs: 'Wind pushes harder', ...PLAIN, fall: 0.62, wind: 1.7 },
  cricket: { name: 'Cricket knee', gives: 'Kick once in the air with {kick}', costs: 'A weaker spring', ...PLAIN, power: 0.95, kick: true },
  long: { name: 'Long femur', gives: 'A higher jump', costs: 'A slower coil', ...PLAIN, power: 1.1, coil: 0.62 },
  moth: { name: 'Moth claw', gives: 'Holds on ice and steep stone', costs: 'No bounce of its own', ...PLAIN, grip: true, keep: 0 },
};
export const BONE_IDS = Object.keys(BONES);
export const launchSpeed = (p, M = PLAIN, mat = 'stone') => (VMIN + (VMAX - VMIN) * Math.pow(p, 0.85)) * (mat === 'mush' ? 1.3 : 1) * M.power;

// ------------------------------------------------------------------ pose
// Every joint, facing you like on the poster: elbows and knees out, the stick down the middle.
// Joint = [x, y, depth]: x and y in px, depth in px towards the camera.
const J = () => [0, 0, 0];
export function makePose() {
  return { th: 0, len: L0, look: 0, jaw: 0, skA: 0, tip: J(), peg: J(), bar: J(), pel: J(), che: J(), sku: J(), h1: J(), h2: J(), e1: J(), e2: J(), s1: J(), s2: J(), f1: J(), f2: J(), k1: J(), k2: J(), p1: J(), p2: J(), _t: { x: 0, y: 0 } };
}
export function computePose(x, y, th, len, P, o = ZERO) {
  const s = Math.sin(th), c = Math.cos(th); // stick runs along (s, c) to the tip, u is up the stick, r is right
  const set = (j, u, r, d) => { j[0] = x - s * u + c * r; j[1] = y - c * u - s * r; j[2] = d; };
  const cr = o.crouch, cx = o.cx, cy = o.cy, sx = o.sx, sy = o.sy;
  P.th = th; P.len = len; P.look = o.look; P.jaw = o.jaw; P.pop = o.pop; P.scare = o.scare;
  set(P.tip, -len, 0, 4); set(P.peg, -36, 0, 4); set(P.bar, 22, 0, 13);
  set(P.pel, 3 - cr * 19, 0, 0); P.pel[0] += cx * 0.4;
  set(P.che, 33 - cr * 15, 0, 0); P.che[0] += cx; P.che[1] += cy;
  set(P.sku, 61 - cr * 17, 0, 3); P.sku[0] += cx + sx; P.sku[1] += cy + sy;
  P.skA = th * 0.55 - (cx + sx) * 0.03;
  set(P.h1, 23, -17, 14); set(P.h2, 23, 17, 14);
  set(P.f1, -35, -10, 6); set(P.f2, -35, 10, 6);
  const j = (out, base, r, u) => { out[0] = base[0] + c * r - s * u; out[1] = base[1] - s * r - c * u; out[2] = base[2]; };
  j(P.s1, P.che, -14, 7); j(P.s2, P.che, 14, 7); j(P.p1, P.pel, -7, -2); j(P.p2, P.pel, 7, -2);
  const t = P._t, el = 17 + cr * 1, kn = 21;
  ik(P.s1[0], P.s1[1], P.h1[0], P.h1[1], el, el, -c, s - 0.2, t); P.e1[0] = t.x; P.e1[1] = t.y; P.e1[2] = 3;
  ik(P.s2[0], P.s2[1], P.h2[0], P.h2[1], el, el, c, -s - 0.2, t); P.e2[0] = t.x; P.e2[1] = t.y; P.e2[2] = 3;
  ik(P.p1[0], P.p1[1], P.f1[0], P.f1[1], kn, kn, -c, s, t); P.k1[0] = t.x; P.k1[1] = t.y; P.k1[2] = 9;
  ik(P.p2[0], P.p2[1], P.f2[0], P.f2[1], kn, kn, c, -s, t); P.k2[0] = t.x; P.k2[1] = t.y; P.k2[2] = 9;
  return P;
}
const ZERO = { crouch: 0, cx: 0, cy: 0, sx: 0, sy: 0, look: 0, jaw: 0, pop: 0, scare: 0 };

// Loose pieces of a pose: what flies off in a big fall. kind, middle, angle, length.
export function poseBones(P) {
  const b = (kind, a, c) => ({ kind, x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2, d: (a[2] + c[2]) / 2, a: Math.atan2(c[1] - a[1], c[0] - a[0]), l: Math.hypot(c[0] - a[0], c[1] - a[1]) });
  return [b('stick', P.bar, P.tip), b('bone', P.p1, P.k1), b('bone', P.k1, P.f1), b('bone', P.p2, P.k2), b('bone', P.k2, P.f2), b('bone', P.s1, P.e1), b('bone', P.e1, P.h1), b('bone', P.s2, P.e2), b('bone', P.e2, P.h2),
    { kind: 'ribs', x: P.che[0], y: P.che[1], d: 0, a: P.th, l: 30 }, { kind: 'pelvis', x: P.pel[0], y: P.pel[1], d: 0, a: P.th, l: 18 },
    { kind: 'skull', x: P.sku[0], y: P.sku[1], d: 3, a: P.skA, l: 34 }, { kind: 'jaw', x: P.sku[0], y: P.sku[1] + 13, d: 4, a: P.skA, l: 16 }];
}

// ------------------------------------------------------------------ player
export class Player {
  constructor(world) {
    this.world = world; this.events = []; this.hist = []; this.pose = makePose(); this.frags = [];
    this.ch = { x: 0, y: 0, vx: 0, vy: 0 }; this.sk = { x: 0, y: 0, vx: 0, vy: 0 };
    this.contact = { seg: null, nx: 0, ny: -1, mat: 'stone' };
    this.bone = null; this.mods = PLAIN; this._f = { x: 0, y: 0 }; this.o = { ...ZERO }; this.water = null; this.time = 0;
    this.reset(world.start.x, -world.start.h);
  }
  wear(id) { this.bone = BONES[id] ? id : null; this.mods = BONES[id] || PLAIN; }

  reset(x, groundY) {
    this.state = 'ground'; this.kicked = false; this.strokeT = 0; this.water = null; this.hop = false;
    this.th = 0; this.len = L0; this.comp = 0; this.compV = 0; this.charge = 0; this.holding = false; this.early = 0;
    this.tipX = x; this.tipY = groundY - TIP_R; this.x = x; this.y = this.tipY - L0; this.vx = 0; this.vy = 0; this.slideV = 0;
    this.airTime = 0; this.groundTime = 0; this.pendingBounce = 0; this.ignoreSeg = null; this.ignoreT = 0;
    this.lastGroundH = -this.tipY; this.airPeakH = -this.y; this.frags.length = 0; this.ct = 0; this.core = null; this.restT = 0;
    this.jaw = 0; this.jawV = 0; this.pop = 0; this.popV = 0; this.hist.length = 0; this.histT = 0;
    this.ch.x = this.ch.y = this.ch.vx = this.ch.vy = 0; this.sk.x = this.sk.y = this.sk.vx = this.sk.vy = 0; this.pvx = 0; this.pvy = 0; this._lx = undefined;
    this.snapGround();
  }
  snapGround() { // put the tip on the nearest standing place below
    for (let k = 0; k < 80; k++) {
      const py = this.tipY + k * 3, c = this.world.contact(this.tipX, py, TIP_R, null, true);
      if (c && c.ny < -0.45) { this.tipY = py + c.ny * c.depth; this.tipX += c.nx * c.depth; this._touch(c); this.state = 'ground'; this._hip(); return true; }
    }
    return false;
  }
  _touch(c) { const C = this.contact; C.seg = c.seg; C.nx = c.nx; C.ny = c.ny; C.mat = c.seg.mat; }
  _hip() { this.x = this.tipX - Math.sin(this.th) * this.len; this.y = this.tipY - Math.cos(this.th) * this.len; }
  get h() { return -this.y; }
  get crumpled() { return this.state === 'crumple' || this.state === 'reassemble'; }

  // inp: { dir: -1..1, aim: exact lean of a stick or null, charge: bool, kick: bool }
  step(dt, inp) {
    this.time += dt; if (this.ignoreT > 0) this.ignoreT -= dt;
    this.holding = !!inp.charge;
    if (this.state === 'ground') this._ground(dt, inp); else if (this.state === 'air') this._air(dt, inp); else if (this.state === 'crumple') this._crumple(dt); else if (this.state === 'reassemble') this._reassemble(dt);
    this.histT += dt;
    if (this.histT >= 1 / 60) {
      this.histT -= 1 / 60;
      const H = this.hist, o = H.length > 130 ? H.shift() : {}; // the oldest one is used again
      o.t = this.time; o.x = this.x; o.y = this.y; o.tx = this.tipX; o.ty = this.tipY; o.th = this.th; o.len = this.len; o.cr = this.state === 'crumple'; H.push(o);
    }
  }
  ghostAt(delay = ECHO_DELAY, out = {}) {
    const t = this.time - delay, H = this.hist; if (H.length < 2 || H[0].t > t) return null;
    let i = H.length - 1; while (i > 0 && H[i - 1].t > t) i--;
    const b = H[i], a = H[i - 1] || b, k = b.t === a.t ? 0 : clamp((t - a.t) / (b.t - a.t), 0, 1);
    out.x = lerp(a.x, b.x, k); out.y = lerp(a.y, b.y, k); out.tx = lerp(a.tx, b.tx, k); out.ty = lerp(a.ty, b.ty, k); out.th = a.th + wrapAngle(b.th - a.th) * k; out.len = lerp(a.len, b.len, k); out.cr = b.cr;
    return out;
  }

  // Lean. Coiled: the aim turns while a key is down and stays when you let go. Otherwise it swings back up by itself.
  _lean(dt, inp) {
    const coil = this.state === 'ground' && this.holding;
    if (inp.aim != null) { const m = (coil ? MAX_LEAN : 0.5) / MAX_LEAN; this.th += (inp.aim * m - this.th) * Math.min(1, dt * 12); }
    else if (coil) this.th = clamp(this.th - inp.dir * 2.1 * dt, -MAX_LEAN, MAX_LEAN);
    else { const to = -inp.dir * (this.state === 'ground' || this.hop ? 0.32 : 0.5); this.th += (to - this.th) * Math.min(1, dt * (this.hop || this.state === 'ground' ? 11 : 5)); }
  }
  _bodyHit() { const s = Math.sin(this.th), c = Math.cos(this.th), W = this.world; return W.contact(this.x - s * 14, this.y - c * 14, BODY_R - 3) || W.contact(this.x - s * 52, this.y - c * 52, HEAD_R - 2); }

  _ground(dt, inp) {
    const C = this.contact; this.groundTime += dt;
    if (C.seg && C.seg.dead) { this._toAir(); return; }
    const prev = this.th; this._lean(dt, inp); this._hip();
    if (this._bodyHit()) { this.th = prev; this._hip(); }
    if (this.holding) { this.charge = Math.min(1, this.charge + dt / COIL_T * this.mods.coil); this.pendingBounce = 0; }
    else if (this.charge > 0) { const p = this.charge; this.charge = 0; this._launch(launchSpeed(p, this.mods, C.mat), p); return; }
    const target = this.holding ? 6 + this.charge * (CMAX - 6) : 0;
    this.compV += (-K_SPRING * (this.comp - target) - D_SPRING * this.compV) * dt; this.comp += this.compV * dt;
    if (this.comp > CMAX + 8) { this.comp = CMAX + 8; if (this.compV > 0) this.compV = 0; }
    if (this.comp < -10) { this.comp = -10; if (this.compV < 0) this.compV = 0; }
    this.len = L0 - this.comp;
    // the spring gives back what it took: a big bounce, or the small one that never ends
    if (!this.holding && this.groundTime > 0.05 && this.compV <= 0 && this.comp <= 5) {
      if (this.pendingBounce > 0) { const b = this.pendingBounce; this.pendingBounce = 0; this._launch(b, Math.min(1, b / VMAX), true); }
      else this._launch(235 + Math.abs(this.th) * 210, 0, true, true);
      return;
    }
    const tx = -C.ny, ty = C.nx, steep = C.ny > -0.78;
    if (this.mods.grip) { this.slideV *= 1 - Math.min(1, 14 * dt); if (Math.abs(this.slideV) < 4) this.slideV = 0; }
    else if (C.mat === 'ice') { this.slideV += G * ty * dt; this.slideV *= 1 - 1.6 * dt; }
    else if (steep) { this.slideV += G * ty * dt * 0.7; this.slideV *= 1 - 1.5 * dt; }
    else { const dec = 2600 * dt; this.slideV = Math.abs(this.slideV) <= dec ? 0 : this.slideV - Math.sign(this.slideV) * dec; }
    if (this.slideV !== 0) {
      this.tipX += tx * this.slideV * dt; this.tipY += ty * this.slideV * dt;
      const c = this.world.contact(this.tipX, this.tipY, TIP_R + 7, null, true);
      if (c && c.ny < -0.45) { this.tipX += c.nx * (c.depth - 7); this.tipY += c.ny * (c.depth - 7); this._touch(c); } else { this._toAir(); return; }
    }
    this._hip();
  }
  _toAir() {
    const C = this.contact; this.vx = -C.ny * this.slideV; this.vy = C.nx * this.slideV; this.state = 'air'; this.airTime = 0; this.airPeakH = -this.y; this.ignoreSeg = null; this.slideV = 0; this.charge = 0; this.hop = false;
  }
  _launch(speed, power, bounce = false, hop = false) {
    const C = this.contact, ux = -Math.sin(this.th), uy = -Math.cos(this.th);
    this.vx = ux * speed - C.ny * this.slideV * 0.6; this.vy = uy * speed + C.nx * this.slideV * 0.6;
    if (hop && C.mat === 'ice') this.vx += -C.ny * this.slideV * 0.3;
    this.state = 'air'; this.airTime = 0; this.kicked = false; this.hop = hop; this.early = 0; this.ignoreSeg = C.seg; this.ignoreT = 0.09;
    this.pendingBounce = 0; this.slideV = 0; this.charge = 0; this.compV = -Math.min(520, speed * 0.45); this.airPeakH = -this.y;
    this.events.push({ type: hop ? 'hop' : 'launch', power, bounce, mat: C.mat, x: this.tipX, y: this.tipY, speed });
  }

  _air(dt, inp) {
    this.airTime += dt; this._lean(dt, inp);
    if (this.holding) this.early += dt; else this.early = 0;
    const W = this.world, M = this.mods, g = G * gravityAt(this.x, -this.y) * (this.vy > 0 ? M.fall : 1), wet = W.waterAt(this.x, -this.y), dir = inp.aim != null ? clamp(-inp.aim / MAX_LEAN * 1.2, -1, 1) : inp.dir;
    if (wet !== this.water) { this.events.push({ type: 'splash', v: Math.hypot(this.vx, this.vy), x: this.x, y: wet ? -wet.h1 : -this.water.h1, into: !!wet }); this.water = wet; this.charge = 0; }
    if (wet) { // under water: almost weightless, and the spring can push off the water itself
      this.vy += g * 0.13 * dt; const drag = Math.max(0, 1 - 1.9 * dt); this.vx *= drag; this.vy *= drag; this.vx += dir * 420 * dt; this.strokeT -= dt; this.hop = false;
      if (this.holding && this.strokeT <= 0) this.charge = Math.min(1, this.charge + dt / 0.45);
      else if (this.charge > 0) {
        const p = this.charge, v = 260 + 440 * p; this.charge = 0; this.strokeT = 0.1;
        this.vx = this.vx * 0.5 - Math.sin(this.th) * v; this.vy = this.vy * 0.5 - Math.cos(this.th) * v; this.compV = -220; this.kicked = false; this.events.push({ type: 'stroke', power: p, x: this.tipX, y: this.tipY });
      }
    } else {
      this.vx += W.windAt(this.x, -this.y, this.time) * M.wind * dt * (this.hop ? 0.35 : 1); this.vy += g * dt;
      // a little say in the air: enough to correct, not enough to fly
      if (dir && !(Math.sign(dir) === Math.sign(this.vx) && Math.abs(this.vx) > (this.hop ? 115 : 330))) this.vx += dir * (this.hop ? 280 : 560) * dt;
      if (this.hop && !dir) this.vx *= Math.max(0, 1 - 5 * dt);
      if (inp.kick && M.kick && !this.kicked && this.airTime > 0.1) {
        this.kicked = true; const v = 560, s0 = Math.sin(this.th), c0 = Math.cos(this.th); this.vx = this.vx * 0.55 - s0 * v; this.vy = Math.min(this.vy, 0) * 0.45 - c0 * v; this.compV = -260; this.airPeakH = -this.y; this.hop = false;
        this.events.push({ type: 'kick', x: this.tipX, y: this.tipY });
      }
    }
    // held against the side of a moon, or wedged: after a moment it kicks itself loose
    this.restT = (this.restT || 0) + dt; if (Math.abs(this.x - (this.restX ?? 1e9)) + Math.abs(this.y - this.restY) > 26 || this.hop || wet || this.airTime < 0.2) { this.restX = this.x; this.restY = this.y; this.restT = 0; }
    if (this.restT > 0.7) { const f = W.forceAt(this.x, -this.y, this.time, this._f); this.vx = (dir || (f.x > 0 ? -1 : 1)) * 240; this.vy = -Math.sqrt(2 * g * 150); this.free = 0.9; this.restT = 0; this.airPeakH = -this.y; this.events.push({ type: 'knock', v: 300, x: this.x, y: this.y }); }
    if (this.free > 0) this.free -= dt; else { const F = W.forceAt(this.x, -this.y, this.time, this._f); this.vx += F.x * dt; this.vy += F.y * dt; }
    if (this.vy > 1900) this.vy = 1900;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.compV += (-K_SPRING * this.comp - D_SPRING * this.compV) * dt; this.comp += this.compV * dt; this.len = L0 - this.comp;
    if (-this.y > this.airPeakH) this.airPeakH = -this.y;
    const s = Math.sin(this.th), co = Math.cos(this.th); this.tipX = this.x + s * this.len; this.tipY = this.y + co * this.len;
    let c = W.contact(this.tipX, this.tipY, TIP_R, this.ignoreT > 0 ? this.ignoreSeg : null, this.vy > 0);
    if (c) {
      const vn = this.vx * c.nx + this.vy * c.ny;
      if (vn < 0 && c.ny < -0.45) {
        const soft = c.seg.mat === 'mush' || c.seg.mat === 'cloud' || c.seg.mat === 'crystal';
        if (-vn > BREAK_V && !M.ironLegs && !soft && !this.tough) { this._break(c, -vn); return; }
        this._land(c); return;
      }
      this.x += c.nx * c.depth; this.y += c.ny * c.depth;
      if (vn < 0) { this.vx -= c.nx * vn * 1.12; this.vy -= c.ny * vn * 1.12; this.vx *= 0.97; if (-vn > 260) this.events.push({ type: 'scrape', v: -vn, x: this.tipX, y: this.tipY }); }
    }
    for (let k = 0; k < 2; k++) { // body and head: a knock, never the end of a jump
      const off = k ? 52 : 14, px = this.x - s * off, py = this.y - co * off; c = W.contact(px, py, k ? HEAD_R : BODY_R); if (!c) continue;
      const vn = this.vx * c.nx + this.vy * c.ny; this.x += c.nx * c.depth; this.y += c.ny * c.depth;
      if (!k && c.ny < -0.5 && this.vy > -60) { this.vy = -Math.sqrt(2 * g * 84); this.vx = clamp(this.vx, -120, 120); this.hop = false; this.events.push({ type: 'knock', v: 420, x: px, y: py }); continue; } // hips on the edge: scramble up
      if (vn < 0) {
        this.vx -= c.nx * vn * 1.2; this.vy -= c.ny * vn * 1.2; this.vx *= 0.94;
        if (-vn > 120) { this.events.push({ type: 'knock', v: -vn, head: !!k, x: px, y: py }); if (k) { this.popV -= Math.min(150, -vn * 0.2); this.jawV += Math.min(30, -vn * 0.05); } }
      }
    }
  }

  _land(c) {
    const vImp = -(this.vx * c.nx + this.vy * c.ny), hop = this.hop; this._touch(c); if (c.seg.crystal && !c.seg.crystal.save && !this.dry) c.seg.crystal.life = Math.max(c.seg.crystal.life, 6); const C = this.contact, co = Math.cos(this.th), s = Math.sin(this.th);
    this.tipX += c.nx * c.depth; this.tipY += c.ny * c.depth;
    const vt = -this.vx * c.ny + this.vy * c.nx;
    this.slideV = this.mods.grip ? 0 : C.mat === 'ice' ? vt * 0.55 : hop ? vt * 0.6 : vt * 0.12;
    this.compV = clamp((this.vx * s + this.vy * co) * 0.4, 0, 620); this.vx = this.vy = 0; this.state = 'ground'; this.groundTime = 0; this.kicked = false;
    let b = 0;
    if (C.mat === 'mush') b = this.holding ? 0 : Math.max(vImp * 0.92, 1250); else if (C.mat === 'crystal') b = this.holding ? 0 : vImp > 420 ? Math.min(1400, vImp * 0.84) : 0; else if (C.mat !== 'cloud') b = !this.holding && vImp > 1000 ? Math.min(1400, vImp * this.mods.keep) : 0;
    this.pendingBounce = b;
    if (this.holding) this.charge = clamp(Math.max(vImp / 3000, this.early * 0.5), 0, 0.5); // pressed early: part of the coil is already there
    this._hip(); if (!hop) this.jawV += Math.min(44, vImp * 0.036);
    const h = -this.tipY, drop = this.lastGroundH - h;
    this.events.push({ type: 'land', impact: vImp, mat: C.mat, x: this.tipX, y: this.tipY, drop, hop, crystal: c.seg.crystal || null, peakDrop: this.airPeakH + this.y }); this.lastGroundH = h; this.hop = false; if (!this.dry && c.seg.poly && this.world.crackle(c.seg.poly)) this.events.push({ type: 'crack', x: this.tipX, y: this.tipY });
  }

  // ------------------------------------------------ bones everywhere, then back in line
  _break(c, impact) {
    this.state = 'crumple'; this.ct = 0; this.restT = 0;
    const cx = this.x - Math.sin(this.th) * 14, cy = this.y - Math.cos(this.th) * 14; let vx = this.vx * 0.5, vy = this.vy * 0.5; const vn = vx * c.nx + vy * c.ny; if (vn < 0) { vx -= c.nx * vn * 1.35; vy -= c.ny * vn * 1.35; }
    this.core = { x: cx + c.nx * c.depth, y: cy + c.ny * c.depth, vx, vy };
    computePose(this.x, this.y, this.th, this.len, this.pose, this.o);
    this.frags = poseBones(this.pose).map((b) => ({ ...b, vx: vx * 0.8 + c.nx * impact * (0.15 + Math.random() * 0.3) + (Math.random() - 0.5) * 460, vy: vy * 0.8 + c.ny * impact * (0.18 + Math.random() * 0.32) - Math.random() * 260, vd: (Math.random() - 0.35) * 170, av: (Math.random() - 0.5) * 26, ox: b.x - cx, oy: b.y - cy }));
    this.charge = 0; this.pendingBounce = 0; this.comp = 0; this.compV = 0; this.events.push({ type: 'crumple', impact, x: cx, y: cy });
  }
  _crumple(dt) {
    this.ct += dt; const W = this.world, k = this.core, g = G * gravityAt(k.x, -k.y), wet = W.waterAt(k.x, -k.y);
    k.vy += g * (wet ? 0.3 : 1) * dt; if (wet) { const d = Math.max(0, 1 - 2.4 * dt); k.vx *= d; k.vy *= d; }
    k.x += k.vx * dt; k.y += k.vy * dt; const c = W.contact(k.x, k.y, 14, null, k.vy > 0); let rest = false;
    if (c) {
      k.x += c.nx * c.depth; k.y += c.ny * c.depth; const vn = k.vx * c.nx + k.vy * c.ny; if (vn < 0) { k.vx -= c.nx * vn * 1.32; k.vy -= c.ny * vn * 1.32; if (-vn > 180) this.events.push({ type: 'clatter', v: -vn, x: k.x, y: k.y }); }
      const tx = -c.ny, ty = c.nx, vt = k.vx * tx + k.vy * ty, fr = c.ny < -0.7 ? 0.9 : 0.985; k.vx -= tx * vt * (1 - fr); k.vy -= ty * vt * (1 - fr); if (c.ny < -0.5) rest = true;
    }
    if (rest && Math.hypot(k.vx, k.vy) < 90) this.restT += dt; else this.restT = 0;
    this.x = k.x; this.y = k.y; this.vx = k.vx; this.vy = k.vy;
    for (const f of this.frags) {
      f.vy += g * (wet ? 0.3 : 1) * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.av * dt; f.d = clamp(f.d + f.vd * dt, -90, 60);
      const q = W.contact(f.x, f.y, 5, null, f.vy > 0);
      if (q) {
        f.x += q.nx * q.depth; f.y += q.ny * q.depth; const vn = f.vx * q.nx + f.vy * q.ny; f.vd *= 0.9;
        if (vn < 0) { f.vx -= q.nx * vn * 1.5; f.vy -= q.ny * vn * 1.5; f.vx *= 0.82; f.av *= 0.7; if (-vn > 260 && Math.random() < 0.3) this.events.push({ type: 'clatter', v: -vn * 0.5, x: f.x, y: f.y, small: true }); }
      }
    }
    if ((this.ct > 1.05 && this.restT > 0.12) || (this.ct > 2.4 && Math.hypot(k.vx, k.vy) < 160)) this._gather();
  }
  _gather() {
    const k = this.core;
    for (let j = 0; j < 40 * 9; j++) { // straight below first, then a little to either side (a crack between a ledge and a wall)
      const i = j % 40, q = (j / 40) | 0, px = k.x + (q % 2 ? -1 : 1) * ((q + 1) >> 1) * 18, py = k.y - 20 + i * 3, c = this.world.contact(px, py, TIP_R, null, true); if (!c || c.ny > -0.45) continue;
      this.tipX = px + c.nx * c.depth; this.tipY = py + c.ny * c.depth; this._touch(c); this.th = 0; this.len = L0; this.comp = 0; this.compV = 0; this.slideV = 0; this._hip();
      for (let n = 0; n < 12 && this._bodyHit(); n++) { this.tipX += k.x < 800 ? 6 : -6; this._hip(); }
      this.state = 'reassemble'; this.rt = 0; this.from = this.frags.map((f) => ({ x: f.x, y: f.y, a: f.a, d: f.d })); this.to = poseBones(computePose(this.x, this.y, 0, L0, makePose())); this.landed = 0;
      this.events.push({ type: 'reassemble', x: this.x, y: this.y }); return;
    }
    this.restT = 0;
  }
  _reassemble(dt) { // stick first, then feet, legs, hips, ribs, arms, and the skull hops on last
    this.rt += dt; const ORDER = [0, 2, 1, 4, 3, 7, 6, 9, 8, 6, 5, 11, 10]; let all = true;
    for (let i = 0; i < this.frags.length; i++) {
      const f = this.frags[i], a = this.from[i], b = this.to[i], t = clamp((this.rt - ORDER[i] * 0.045) / 0.3, 0, 1), e = t * t * (3 - 2 * t); if (t < 1) all = false; else if (!f.home) { f.home = true; this.events.push({ type: 'click', i: ORDER[i], x: f.x, y: f.y }); }
      f.x = lerp(a.x, b.x, e); f.y = lerp(a.y, b.y, e) - Math.sin(e * Math.PI) * (30 + (i % 4) * 14); f.d = lerp(a.d, b.d, e); f.a = a.a + wrapAngle(b.a - a.a) * e; f.l = lerp(f.l, b.l, e);
    }
    if (all) {
      this.state = 'ground'; this.groundTime = 0; this.frags.length = 0; const h = -this.tipY, drop = this.lastGroundH - h; this.lastGroundH = h; this.jawV += 30; this.popV += 60;
      this.events.push({ type: 'land', impact: 0, mat: this.contact.mat, x: this.tipX, y: this.tipY, drop, crystal: null, rebuilt: true, peakDrop: 0 });
    }
  }

  // Loose parts: once a drawn frame.
  updateRig(dt) {
    dt = Math.min(dt, 0.033); if (dt <= 0) return;
    const ax = (this.x - (this._lx ?? this.x)) / dt, ay = (this.y - (this._ly ?? this.y)) / dt, accx = clamp((ax - this.pvx) / dt, -40000, 40000), accy = clamp((ay - this.pvy) / dt, -40000, 40000); this.pvx = ax; this.pvy = ay; this._lx = this.x; this._ly = this.y;
    const n = 3, q = dt / n;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 2; k++) { const o = k ? this.sk : this.ch, K = k ? 190 : 270, D = k ? 8 : 11, kk = k ? 0.006 : 0.0038; o.vx += (-K * o.x - D * o.vx - accx * kk) * q; o.vy += (-K * o.y - D * o.vy - accy * kk) * q; o.x += o.vx * q; o.y += o.vy * q; const l = Math.hypot(o.x, o.y), m = k ? 11 : 8; if (l > m) { o.x *= m / l; o.y *= m / l; } }
      this.jawV += (-150 * this.jaw - 9 * this.jawV) * q; this.jaw += this.jawV * q;
      if (this.jaw < 0) { if (this.jawV < -8) this.events.push({ type: 'jaw', v: -this.jawV }); this.jaw = 0; this.jawV = Math.abs(this.jawV) * 0.35; }
      this.popV += (-260 * this.pop - 10 * this.popV) * q; this.pop += this.popV * q;
    }
    const o = this.o, scare = this.state === 'air' && this.vy > 900 ? 1 : 0;
    o.crouch = lerp(o.crouch, this.state === 'ground' ? clamp(this.comp / CMAX, 0, 1.2) : clamp(-this.vy / 3000, -0.25, 0.1), Math.min(1, dt * 24)); o.cx = this.ch.x; o.cy = this.ch.y; o.sx = this.sk.x; o.sy = this.sk.y;
    o.look = lerp(o.look, clamp(this.vx / 500 - this.th * 0.8, -1, 1), Math.min(1, dt * 7)); o.scare = lerp(o.scare, scare, Math.min(1, dt * 8)); o.jaw = clamp(this.jaw / 20 + o.scare * (0.55 + Math.sin(this.time * 38) * 0.18), 0, 1); o.pop = clamp(this.pop / 10, -1, 1);
    if (!this.crumpled) computePose(this.x, this.y, this.th, this.len, this.pose, o);
  }
}
