// The other ways to play. First goal wins and Party are small changes in the match; the shoot-out has its own order of things, kept here.
import { L, HL, HW, SPOT } from './pitch.js';
import { LINE } from '../data/formations.js';
export class Duel {
  constructor(g, first) { this.g = g; this.n = [0, 0]; this.marks = [[], []]; this.first = first; this.turn = 0; this.wait = 0; this.over = false; this.line = [0, 1].map((t) => g.side[t].filter((m) => !m.gk).sort((a, b) => (b.magic ? 1 : 0) - (a.magic ? 1 : 0) || b.st.sho - a.st.sho)); }
  get team() { return this.turn % 2 ? 1 - this.first : this.first; }
  /** the next one walks up. Both sides shoot at the same goal */
  next() {
    const g = this.g, t = this.team; g.dir = t === 0 ? [1, -1] : [-1, 1]; g.setup('penalty', t, L / 2 - SPOT, 0); const s = g.set, k0 = s.taker, k = this.line[t][this.n[t] % this.line[t].length]; if (k !== k0) { k.x = k0.x; k.z = k0.z; k.face = k0.face; s.taker = k; if (g.human && t === 0) { g.me = null; g.take(k); } } this.man = k; this.live = 0;
    for (const u of [0, 1]) this.g.side[u].filter((m) => m !== k).forEach((m, i) => { if (m.gk) { if (u === t) { m.x = HL - (g.small ? SPOT + 1 : 9); m.z = g.small ? HW - 1.2 : 21; m.face = -Math.PI / 2; } return; } m.x = (g.small ? 0.6 : 2) + (i % 2) * 0.5; m.z = (u ? 1 : -1) * ((g.small ? 1.4 : 3.4) + i * 1.05); m.face = 0; }); g.ref.x = HL - (g.small ? SPOT + 1.6 : 13); g.ref.z = g.small ? -HW + 1.4 : -7; g.ref.vx = g.ref.vz = 0;
  }
  start() { this.next(); }
  done(ok) { if (this.wait > 0 || this.over) return; const g = this.g, t = this.team; this.marks[t].push(ok); this.n[t]++; g.phase = 'pause'; g.pt = 0; this.wait = ok ? 2.7 : 2.3; const m = this.man, k = g.side[1 - t].find((q) => q.gk); m.gesture = ok ? (m.magic ? 'bow' : ['arms', 'fist', 'd_dab', 'd_six'][Math.random() * 4 | 0]) : 'sad'; g.danceT = g.time; m.feel(ok ? 'joy' : 'sad', 3); k.feel(ok ? 'sad' : 'joy', 3); if (!ok) this.kj = k; if (ok) { g.score[t]++; m.goals++; g.events.push({ k: 'goal', team: t, man: m, min: this.n[t] }); } g.on('duel', { ok, man: ok ? m : k, team: t, taker: m, marks: this.marks }); this.settled = this.end(); }
  end() { const [a, b] = this.n, [x, y] = this.g.score; if (a >= 5 && b >= 5) return a === b && x !== y; return x > y + Math.max(0, 5 - b) || y > x + Math.max(0, 5 - a); }
  flow(dt) {
    const g = this.g, b = g.ball; g.ref.x = HL - (g.small ? SPOT - 1 : 9); g.ref.z = g.small ? -HW + 1.4 : -14; g.ref.vx = g.ref.vz = 0; if (g.phase === 'play') { this.live += dt; if (b.owner && b.owner.gk || this.live > 2.6 || (this.live > 0.5 && b.speed < 0.6) || (this.live > 0.4 && b.vx < -0.5)) this.done(false); return; }
    if (g.phase === 'pause') { this.wait -= dt; if (this.kj && !this.kj.action && g.pt > 0.5) { this.kj.gesture = 'arms'; this.kj = null; } if (this.wait <= 0) { this.wait = 0; if (this.settled) { this.over = true; g.finish(); return; } this.turn++; g.on('wipe', { type: 'penalty', wipe: true }); this.next(); } }
  }
}
