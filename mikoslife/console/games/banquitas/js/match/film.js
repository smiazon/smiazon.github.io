// The film crew. While the ball is dead somebody else holds the camera: a fan with a phone, the operator by the corner, the referee, the
// drone, or a lens on the grass beside the boots. One short shot, a new one every time, and gone the moment you touch something.
import { L, W } from './pitch.js';
const R = Math.random, any = (a) => a[R() * a.length | 0], HL = L / 2, HW = W / 2;
export class Film {
  constructor(play) { this.p = play; this.on = false; this.last = []; this.t = 0; }
  reset() { this.on = false; this.last.length = 0; this.p.hud.film(null); }
  /** when: 'dead' the ball has gone out, 'set' somebody stands over it, 'hold' a keeper has it in his hands */
  pick(when, s) {
    const g = this.p.g, v = this.p.view, seats = v.st.seats, b = g.ball, team = s.team ?? 0, near = g.near(g.side[team].filter((m) => !m.gk), s.x ?? b.x, s.z ?? b.z), her = g.men.find((m) => m.magic && !m.off), hero = her && R() < 0.4 ? her : g.scorers?.[0] && R() < 0.3 ? g.scorers[0] : near, who = when === 'dead' ? hero : s.man || s.taker, taker = s.man || s.taker; const O = [];
    const sideOf = (m) => (m.z > 0 ? 1 : -1), a0 = () => (who.face + (R() < 0.5 ? 1 : -1) * (0.25 + R() * 0.5));
    // up close: the face, and slowly round him
    O.push(['face', () => ({ k: 'man', man: who, a: a0(), d: 2.5, h: 1.72, y: 1.62, fov: 27, spin: 0.1 }), '']);
    if (seats?.length > 40) {
      const pool = seats.filter((q) => q[1] < 4.6 && Math.hypot(q[0] - who.x, q[2] - who.z) < 46), q = any(pool.length ? pool : seats); const c = [q[0], q[1] + 1.0, q[2]], i = 1 - 0.7 / (Math.hypot(q[0], q[2]) || 1);
      O.push(['phone', () => ({ k: 'hand', x: c[0] * i, y: c[1] + 0.35, z: c[2] * i, man: who, fov: Math.max(11, Math.min(30, 330 / Math.hypot(c[0] - who.x, c[2] - who.z))), amp: 1, zoom: 0.72 }), 'phone']); O.push(O[O.length - 1]);
      const rows = seats.filter((q) => q[1] > 1.4 && q[1] < 3.2 && Math.abs(q[2]) > HW + 5 && Math.abs(q[0]) < HL - 8 && q[2] < 0), f = any(rows.length ? rows : seats), d = f[2] < 0 ? 1 : -1; O.push(['crowd', () => ({ k: 'pan', a: [f[0] - 3.2, f[1] + 1.1, f[2] + d * 5.2], b: [f[0] + 3.2, f[1] + 1.4, f[2] + d * 5.0], p: [f[0] - 1.6, f[1] + 0.75, f[2]], q: [f[0] + 1.6, f[1] + 0.95, f[2]], fov: 38, dur: 3.4 }), '']);
    }
    { const T = [[-31, -HW - 6.6], [31, -HW - 6.6], [-HL - 8, -13], [HL + 8, -13], [-HL - 8, 15], [HL + 8, 15]].sort((p, q) => Math.hypot(p[0] - who.x, p[1] - who.z) - Math.hypot(q[0] - who.x, q[1] - who.z))[R() < 0.7 ? 0 : 1], D = Math.hypot(T[0] - who.x, T[1] - who.z), k = 1.1 / D; O.push(['tv', () => ({ k: 'hand', x: T[0] + (who.x - T[0]) * k, y: 1.9, z: T[1] + (who.z - T[1]) * k, man: who, fov: Math.max(7, Math.min(34, 220 / D)), amp: 0.25, zoom: 0.62 }), 'tv']); }
    O.push(['ref', () => ({ k: 'ref', man: who }), 'ref']);
    { const a = R() * 6.28, x = Math.max(-HL + 8, Math.min(HL - 8, s.x ?? who.x)) * 0.86, z = (s.z ?? who.z) * 0.6; O.push(['drone', () => ({ k: 'orbit', x, z, y: 0, h: 20, d: 24, a, spin: (R() < 0.5 ? 1 : -1) * 0.16, fov: 50 }), 'drone']); }
    if (when !== 'dead') { const b0 = s.type === 'throwin' ? null : g.ball; if (b0) { const side = (R() < 0.5 ? 1 : -1); O.push(['boots', () => ({ k: 'boots', man: taker, side }), '']); O.push(['boots', () => ({ k: 'man', man: taker, a: taker.face + Math.PI + side * 0.35, d: 3.1, h: 0.9, y: 1.1, fov: 46, spin: 0.05 }), '']); } }
    if (s.type === 'corner' || s.type === 'goalkick' || when === 'hold') { const e = Math.sign(s.x ?? b.x) || 1; O.push(['net', () => ({ k: 'pan', a: [e * (HL + 3.3), 1.1, -1.8], b: [e * (HL + 3.1), 1.7, 1.4], p: [e * (HL - 12), 1.1, 0], q: [e * (HL - 12), 1.0, (s.z ?? 0) * 0.1], fov: 60, dur: 3.2 }), '']); }
    const L_ = O.filter((o) => !this.last.includes(o[0])), c = any(L_.length ? L_ : O); this.last.unshift(c[0]); this.last.length = Math.min(3, this.last.length); this.name = c[0]; return c;
  }
  roll(when, s, sec) { const c = this.force ? this.pickOne(this.force, when, s) : this.pick(when, s), p = this.p, k = c[1](); if (when === 'hold' && c[0] === 'crowd') return false; this.on = true; this.t = sec; this.age = 0; this.when = when; p.view.cut(k); p.hud.show(false); p.hud.film(c[2] || 'clean'); return true; }
  pickOne(n, when, s) { for (let i = 0; i < 200; i++) { this.last.length = 0; const c = this.pick(when, s); if (c[0] === n) return c; } return this.pick(when, s); }
  cut() { if (!this.on) return; this.on = false; this.p.hud.film(null); this.p.hud.show(true); }
  tick(dt) { if (!this.on) return; this.age += dt; this.t -= dt; if (this.t <= 0) this.end(); }
  /** back to the match */
  end() { if (!this.on) return; const p = this.p; this.cut(); if (this.when !== 'dead') { const s = p.g.set; if (p.g.phase === 'set' && s) p.setCam(s); else p.view.cut({ k: 'live' }); } else { p.g.wait = 0; p.view.cut({ k: 'live' }); } }
}
