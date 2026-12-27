// The film crew. While the ball is dead somebody else holds the camera: a fan with a phone, the operator by the corner, the referee, the
// drone, or a lens on the grass beside the boots. One short shot, a new one every time, and gone the moment you touch something.
import { L, HL, HW, GOAL } from './pitch.js';
import { FANS } from './lens.js';
const R = Math.random, any = (a) => a[R() * a.length | 0];
export class Film {
  constructor(play) { this.p = play; this.on = false; this.last = []; this.t = 0; }
  reset() { this.on = false; this.last.length = 0; this.p.hud.film(null); }
  /** when: 'dead' the ball has gone out, 'set' somebody stands over it, 'hold' a keeper has it in his hands */
  pick(when, s) {
    const g = this.p.g, v = this.p.view, seats = v.st.seats, b = g.ball, team = s.team ?? 0, near = g.near(g.side[team].filter((m) => !m.gk), s.x ?? b.x, s.z ?? b.z), her = g.men.find((m) => m.magic && !m.off), hero = her && R() < 0.4 ? her : g.scorers?.[0] && R() < 0.3 ? g.scorers[0] : near, who = when === 'dead' ? hero : s.man || s.taker, taker = s.man || s.taker; const O = [], court = v.st.court, sky = !court || v.st.F.sky;
    const sideOf = (m) => (m.z > 0 ? 1 : -1), a0 = () => (who.face + (R() < 0.5 ? 1 : -1) * (0.25 + R() * 0.5));
    // up close: the face, and slowly round him
    O.push(['face', () => ({ k: 'man', man: who, a: a0(), d: 2.5, h: 1.72, y: 1.62, fov: 27, spin: 0.1 }), '']);
    if (seats?.length > (court ? 8 : 40)) {
      const pool = seats.filter((q) => q[1] < 4.6 && Math.hypot(q[0] - who.x, q[2] - who.z) < 46), q = any(pool.length ? pool : seats); const c = [q[0], q[1] + 1.0, q[2]], i = 1 - 0.7 / (Math.hypot(q[0], q[2]) || 1), F = v.st.F || {}, gy = F.lip ?? F.deck ?? 0, sx = Math.max(-HL + 1, Math.min(HL - 1, who.x * 0.6 + (R() - 0.5) * HL * 0.8));
      O.push(['phone', () => (court ? { k: 'lens', x: sx, y: gy + (v.court.deck === -1 ? 0.95 : 1.72), z: HW + (v.court.deck === -1 ? -0.1 : 1.1), man: who } : { k: 'lens', x: c[0] * i, y: c[1] + 0.45, z: c[2] * i, man: who }), 'phone']); O.push(O[O.length - 1]);
      { const up = seats.filter((q) => q[1] > 1.4 && q[1] < 3.7 && Math.abs(q[0] - who.x) < 22 && q[2] > HW + 6), w = any(up.length ? up : seats.filter((q) => q[1] < 3.7)), kit = g.teams[R() < 0.75 ? 0 : 1].kit; O.push(['over', () => ({ k: 'over', x: court ? sx : w[0], y: court ? gy : w[1], z: court ? HW + 1.15 : w[2], man: who, side: R() < 0.5 ? 1 : -1, look: any(FANS), kit }), 'clean']); }

      const rows = court ? seats.filter((q) => q[2] < -HW && Math.abs(q[0]) < HL - 2) : seats.filter((q) => q[1] > 1.4 && q[1] < 3.2 && Math.abs(q[2]) > HW + 5 && Math.abs(q[0]) < HL - 8 && q[2] < 0), f = any(rows.length ? rows : seats), d = f[2] < 0 ? 1 : -1; O.push(['crowd', () => ({ k: 'pan', a: [f[0] - 3.2, f[1] + 1.1, f[2] + d * 5.2], b: [f[0] + 3.2, f[1] + 1.4, f[2] + d * 5.0], p: [f[0] - 1.6, f[1] + 0.75, f[2]], q: [f[0] + 1.6, f[1] + 0.95, f[2]], fov: 38, dur: 3.4 }), '']);
    }
    { const T = (court ? [[-HL + 0.7, -HW + 0.6], [HL - 0.7, -HW + 0.6], [-HL + 0.7, HW - 0.6], [HL - 0.7, HW - 0.6]] : [[-31, -HW - 6.6], [31, -HW - 6.6], [-HL - 8, -13], [HL + 8, -13], [-HL - 8, 15], [HL + 8, 15]]).sort((p, q) => Math.hypot(p[0] - who.x, p[1] - who.z) - Math.hypot(q[0] - who.x, q[1] - who.z))[R() < 0.7 ? 0 : 1], D = Math.hypot(T[0] - who.x, T[1] - who.z), k = 1.1 / D; O.push(['tv', () => ({ k: 'hand', x: T[0] + (who.x - T[0]) * k, y: 1.9, z: T[1] + (who.z - T[1]) * k, man: who, fov: Math.max(7, Math.min(34, 220 / D)), amp: 0.25, zoom: 0.62 }), 'tv']); }
    if (g.rule.ref) O.push(['ref', () => ({ k: 'ref', man: who }), 'ref']);
    if (sky) { const a = R() * 6.28, x = Math.max(-HL + 8 * g.k, Math.min(HL - 8 * g.k, s.x ?? who.x)) * 0.86, z = (s.z ?? who.z) * 0.6; O.push(['drone', () => ({ k: 'orbit', x, z, y: 0, h: court ? 12 : 20, d: court ? 11 : 24, a, spin: (R() < 0.5 ? 1 : -1) * 0.16, fov: 50 }), 'drone']); }
    if (when !== 'dead') { const b0 = s.type === 'throwin' ? null : g.ball; if (b0) { const side = (R() < 0.5 ? 1 : -1); O.push(['boots', () => ({ k: 'boots', man: taker, side }), '']); O.push(['boots', () => ({ k: 'man', man: taker, a: taker.face + Math.PI + side * 0.35, d: 3.1, h: 0.9, y: 1.1, fov: 46, spin: 0.05 }), '']); } }
    if (s.type === 'corner' || s.type === 'goalkick' || when === 'hold') { const e = Math.sign(s.x ?? b.x) || 1; O.push(['net', () => ({ k: 'pan', a: [e * (HL + GOAL.d + (court ? 0.25 : 1.1)), 1.1, -1.8 * g.gw], b: [e * (HL + GOAL.d + (court ? 0.2 : 0.9)), court ? 1.35 : 1.7, 1.4 * g.gw], p: [e * (HL - 12 * g.k), 1.1, 0], q: [e * (HL - 12 * g.k), 1.0, (s.z ?? 0) * 0.1], fov: 60, dur: 3.2 }), '']); }
    const L_ = O.filter((o) => !this.last.includes(o[0])), c = any(L_.length ? L_ : O); this.last.unshift(c[0]); this.last.length = Math.min(3, this.last.length); this.name = c[0]; return c;
  }
  roll(when, s, sec) { const c = this.force ? this.pickOne(this.force, when, s) : this.pick(when, s), p = this.p, k = c[1](); if (c[0] === 'over') { sec += 0.9; if (when === 'dead') p.g.wait += 0.9; else if (s.man?.hold) s.man.wait += 0.9; } if (when === 'hold' && c[0] === 'crowd') return false; this.on = true; this.t = sec; this.age = 0; this.when = when; p.view.cut(k); p.hud.show(false); p.hud.film(c[2] || 'clean'); return true; }
  pickOne(n, when, s) { for (let i = 0; i < 200; i++) { this.last.length = 0; const c = this.pick(when, s); if (c[0] === n) return c; } return this.pick(when, s); }
  cut() { if (!this.on) return; this.on = false; this.p.hud.film(null); this.p.hud.show(true); }
  tick(dt) { if (!this.on) return; this.age += dt; this.t -= dt; if (this.t <= 0) this.end(); }
  /** back to the match */
  end() { if (!this.on) return; const p = this.p; this.cut(); if (this.when !== 'dead') { const s = p.g.set; if (p.g.phase === 'set' && s) p.setCam(s); else p.view.cut({ k: 'live' }); } else { p.g.wait = 0; p.view.cut({ k: 'live' }); } }
}
