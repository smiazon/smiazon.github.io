// MARROW SPRING: a test rider. Climbs the route with the same inputs a player has. Only loaded by tests.
import { Player, launchSpeed, MAX_LEAN, COIL_T } from './player.js';
import { clamp } from './util.js';
const DT = 1 / 240;

export class Bot {
  constructor(world, player, echo) { this.W = world; this.p = player; this.echo = echo; this.i = 0; this.inp = { dir: 0, aim: null, charge: false, kick: false }; this.mode = 'plan'; this.sim = new Player(world); this.sim.dry = true; this.log = []; this.fail = 0; this.t = 0; this.tries = 0; this.maxTries = 0; }
  on(r) { const p = this.p; return p.state === 'ground' && Math.abs(-p.tipY - 5 - r.h) < 26 && p.tipX > r.x1 - 12 && p.tipX < r.x2 + 12; }
  // where would this launch come down
  fly(x, y, seg, th, pw, target, mat, delay = 0) {
    const s = this.sim, p = this.p; s.mods = p.mods; s.events.length = 0; s.frags.length = 0; s.hist.length = 0; s.time = p.time + delay; s.state = 'ground'; s.th = th; s.comp = 6 + pw * 28; s.compV = 0; s.len = 72 - s.comp; s.tipX = x; s.tipY = y; s._hip(); s.contact.seg = seg; s.contact.mat = mat; s.contact.nx = 0; s.contact.ny = -1; s.charge = 0; s.water = null; s.slideV = 0;
    if (mat === 'ice') { const v = p.slideV, k = Math.exp(-1.6 * delay), r = this.W.route[this.i]; s.tipX += v * (1 - k) / 1.6; s.slideV = v * k; if (s.tipX < r.x1 + 8 || s.tipX > r.x2 - 8) return -1; }
    s._launch(launchSpeed(pw, s.mods, mat), pw); const inp = { dir: 0, aim: null, charge: true, kick: false };
    for (let k = 0; k < 900 && s.state === 'air'; k++) { inp.dir = this.steer(s, target); s.step(DT, inp); }
    if (s.state !== 'ground') return -1; const h = -s.tipY - 5;
    return Math.abs(h - target.h) < 30 && s.tipX > target.x1 && s.tipX < target.x2 ? Math.min(s.tipX - target.x1, target.x2 - s.tipX) : -1;
  }
  steer(s, t) {
    if (s.airTime < 0.05) return 0; const g = 1500 * (s.h > 15000 ? 0.42 : 1), dy = -s.tipY - t.h, d = s.vy * s.vy + 2 * g * dy; if (d < 0) return 0; // cannot get that high any more
    const tt = (s.vy < 0 ? (-s.vy + Math.sqrt(d)) / g : (-s.vy + Math.sqrt(d)) / g), x = s.tipX + s.vx * tt, c = clamp(x, t.x1 + 30, t.x2 - 30), e = (t.x1 + t.x2) / 2 - x; return x === c ? 0 : Math.sign(e);
  }
  plan(target) {
    const p = this.p; let best = null; let n = 0;
    for (let a = -8; a <= 8; a++) for (let q = 1; q <= 10; q++) { const th = a / 8 * MAX_LEAN, pw = q / 10, m = this.fly(p.tipX, p.tipY, p.contact.seg, th, pw, target, p.contact.mat, COIL_T * pw); if (m < 0) continue; n++; const sc = Math.min(m, 60) - Math.abs(a) * 0.4 - Math.abs(q - 8); if (!best || sc > best.sc) best = { th, pw, sc }; }
    if (best) best.n = n; return best;
  }
  step(dt) {
    const p = this.p, R = this.W.route, inp = this.inp; this.t += dt; inp.dir = 0; inp.aim = null; inp.charge = false; if (p.crumpled) { this.mode = 'plan'; return inp; }
    if (p.state === 'ground') { for (let k = R.length - 1; k >= 0; k--) if (this.on(R[k])) { if (k !== this.i) { this.log.push([k, +this.t.toFixed(1), this.tries]); this.maxTries = Math.max(this.maxTries, this.tries); this.tries = 0; this.best = Math.max(this.best || 0, k); this.i = k; this.mode = 'plan'; } break; } }
    const at = R[this.i], to = R[this.i + 1]; if (!to || (this.stop && this.i >= this.stop)) { this.done = true; return inp; }
    const cr = to.echo && this.crys && this.W.crystals.includes(this.crys) ? this.crys : (this.crys = null);
    if (this.mode === 'plan') {
      if (p.state === 'air') { if (p.hop && this.want != null) inp.dir = Math.abs(this.want - p.tipX - p.vx * 0.12) < 14 ? 0 : Math.sign(this.want - p.tipX - p.vx * 0.12); else if (!p.hop) inp.dir = this.steer(p, at); return inp; }
      const onC = p.contact.mat === 'crystal';
      if (to.echo && !onC && !cr) { // stand where the step will help, jump straight up, plant
        const lean = this.W.route[this.i], side = (to.x1 + to.x2) / 2 > (lean.x1 + lean.x2) / 2 ? 1 : -1, x = clamp(side > 0 ? to.x1 - 95 : to.x2 + 95, lean.x1 + 40, lean.x2 - 40);
        if (Math.abs(p.tipX - x) > 20) { this.want = x; inp.dir = Math.sign(x - p.tipX); return inp; }
        this.plan_ = { th: 0, pw: 1 }; this.px = p.tipX; this.mode = 'coil'; this.next = 'plant'; this.tries++; return inp;
      }
      const target = cr && !(onC && p.contact.seg.crystal === cr) ? { x1: cr.x - cr.w + 6, x2: cr.x + cr.w - 6, h: -cr.y } : to;
      if (onC && to.echo === 2 && !this.second) { this.plan_ = { th: 0, pw: 1 }; this.mode = 'coil'; this.next = 'plant2'; return inp; }
      if (this.hold > 0 && (this.hold += dt) < 0.25) { inp.dir = Math.sign(this.want - p.tipX); return inp; } this.hold = 0;
      const b = this.plan(target); if (!b) { // walk along the ledge and look again
        this.fail++; this.k = (this.k || 0) + 1; const u = ((this.k * 0.382) % 1); this.want = at.x1 + 25 + u * (at.x2 - at.x1 - 50); inp.dir = Math.sign(this.want - p.tipX); this.hold = dt; return inp; }
      this.plan_ = b; this.mode = 'coil'; this.next = 'fly'; this.target = target; this.tries++; this.n = b.n;
    }
    if (this.mode === 'coil') { inp.aim = this.plan_.th; if (p.state === 'ground' && p.charge >= this.plan_.pw - 0.004) { inp.charge = false; this.mode = this.next; this.t0 = this.t; return inp; } inp.charge = true; return inp; }
    if (this.mode === 'fly') { if (this.t - this.t0 > 0.1 && p.state === 'ground') { this.mode = 'plan'; return inp; } inp.dir = this.steer(p, this.target); inp.charge = p.vy > 0 && !(this.target.x1 > this.target.x2); return inp; }
    if (this.mode === 'plant' || this.mode === 'plant2') { const g = p.ghostAt(1.5); inp.charge = false; if (this.t - this.t0 > 1.5 + 0.72 && g) { const c = this.echo(); if (c) { this.crys = c; if (this.mode === 'plant2') this.second = c; else this.second = null; } this.mode = 'plan'; } else if (this.t - this.t0 > 5) this.mode = 'plan'; else if (this.t - this.t0 > 0.4 && p.state === 'air' && !p.hop) inp.dir = this.steer(p, { x1: p.tipX - 1, x2: p.tipX + 1, h: at.h, ...(this.px == null ? {} : { x1: this.px - 1, x2: this.px + 1 }) }); return inp; }
    return inp;
  }
}
