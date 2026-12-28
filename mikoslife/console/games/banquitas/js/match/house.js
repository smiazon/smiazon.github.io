// How the house feels. One place listens to the match and decides for everybody who came: who is on their feet, who claps, when it goes quiet,
// what is heard. Home fans live the match of the home side, the corner with the visitors lives the other one.
// Most of the time a crowd murmurs. It leans forward when a move comes near, holds its breath for a shot, and only then is it loud.
import { crowd } from '../core/sound.js';
import { GOAL, L } from './pitch.js';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random;
export class House {
  constructor(g, st, o = {}) { this.g = g; this.st = st; this.o = o; this.t = 0; this.h = 0; this.a = 0; this.hx = 0; this.ax = 0; this.clapT = 0; this.sad = [0, 0]; this.last = {}; this.calm = 0; this.passes = 0; this.feel = st.feel = { home: 0, away: 0, pop: 0, clap: 0, wave: false }; this.flow = g.tide = []; this.push = 0; this.pushT = 0; g.log = []; crowd.room(st.court ? cl(st.crowdN / 260, 0.1, 0.5) : 1, !!st.F?.inside); }
  /** one kind of shout never comes twice in a row, and never on top of the last one */
  say(n, g = 1, gap = 5, rate = 1) { if (this.t - (this.last[n] ?? -99) < gap || (n !== 'roar' && this.t - (this.lastAny ?? -9) < 1.1)) return; this.last[n] = this.lastAny = this.t; crowd.shot(n, g, rate * (0.97 + R() * 0.06)); }
  up(team, v, clap = 0) { if (team === 0) this.hx = Math.max(this.hx, v); else this.ax = Math.max(this.ax, v); if (clap) this.clapT = Math.max(this.clapT, clap); }
  /** the match as it will be told later: every shot with the place it came from, and how good a chance it was */
  book(n, d) {
    const g = this.g, l = g.log, last = l[l.length - 1]; if (n === 'shot') { const m = d.man, k = g.up(m.team, 1), x = g.up(m.team, g.ball.x), z = g.ball.z * k, a = Math.abs(Math.atan2(GOAL.w / 2 - z, L / 2 - x) - Math.atan2(-GOAL.w / 2 - z, L / 2 - x)); l.push({ t: m.team, x, z, p: d.pen ? 0.8 : cl((a / 1.25) ** 1.25 * (d.head ? 0.6 : 1), 0.02, 0.95), tz: (d.tz || 0) * k, r: 'off', min: g.minute(), man: m }); this.push += (m.team ? -1 : 1) * 1.3; }
    else if (last && (n === 'save' || n === 'post' || n === 'block') && last.r === 'off') last.r = n; else if (n === 'goal') { if (!d.own && last && last.t === d.team) last.r = 'goal'; this.push += d.team ? -2 : 2; }
  }
  /** and minute by minute, who was pushing */
  tell(dt, ow, x) { const g = this.g, f = this.flow, i = Math.min(89, g.clock / 60 | 0); if (g.duel || g.phase !== 'play') return; if (i !== this.min) { this.min = i; this.push = this.pushT = 0; } this.pushT += dt; if (ow >= 0) this.push += dt * (ow ? -1 : 1) * (0.22 + 0.95 * cl((x + 12) / 42)); f[i] = cl(this.push / Math.max(1.6, this.pushT) * 0.95, -1, 1); }
  hear(n, d) {
    this.book(n, d); const g = this.g, T = d?.man?.team; switch (n) {
      case 'ball': if (T === this.pt) { if (++this.passes === 9 && T === 0) { this.say('ole', 0.3, 20); this.clapT = Math.max(this.clapT, 1.6); } } else { this.pt = T; this.passes = 1; } break;
      case 'play': if (d.type === 'kickoff' && !g.score[0] && !g.score[1] && g.half === 1) { this.up(0, 0.9, 3); this.up(1, 0.9); this.say('cheer', 0.5); } break;
      case 'skill': if (d.chain > 2) this.say('ole', 0.3, 6); break; case 'beat': this.say('ole', 0.5, 7); this.up(T, 0.25); break; case 'magic': if (d.k !== 'dodge') this.say('ooh', 0.6, 5); this.up(T, 0.5); break;
      case 'shot': this.up(T, d.pen ? 0.9 : 0.62); break;
      case 'save': { const k = 1 - (d.shot?.man?.team ?? 1); this.say('ooh', d.big ? 0.95 : 0.6, 3); this.up(1 - k, 0.45); if (k === 0) { this.clapT = Math.max(this.clapT, d.big ? 3.4 : 2); this.up(0, d.big ? 0.4 : 0.1); if (d.big) this.later(1.1, 'clap', 0.55); } break; }
      case 'post': this.say('ooh', 1, 2); this.up(0, 0.7); break; case 'wide': case 'over': { const near = n === 'wide' && d.near; this.say(near ? 'ooh' : 'aww', near ? 0.9 : T === 0 ? 0.7 : 0.3, 3); if (T === 1) this.clapT = Math.max(this.clapT, 1.2); break; }
      case 'slide': if (T === 0) { this.later(0.5, 'clap', 0.4); this.clapT = Math.max(this.clapT, 2); } break; case 'block': if (T === 0) this.clapT = Math.max(this.clapT, 1.6); break;
      case 'foul': if (d.pen) { this.say(T === 0 ? 'aww' : 'roar', T === 0 ? 0.9 : 0.4, 2); this.up(1 - T, 0.95); this.hush = 7; } else { this.say(T === 0 ? 'aww' : 'boo', T === 0 ? 0.35 : 0.6, 9); } break; case 'card': if (T === 1) this.say('cheer', 0.3, 6); else this.say('boo', 0.7, 6); break;
      case 'offside': this.say(T === 0 ? 'aww' : 'clap', 0.45, 5); break; case 'dead': if (d.type === 'corner') { this.up(d.team, 0.5, d.team === 0 ? 3 : 0); if (d.team === 0) this.later(0.4, 'clap', 0.5); } break; case 'sub': this.clapT = Math.max(this.clapT, 2.4); break;
      case 'duel': this.say(d.ok === (d.team === 0) ? 'cheer' : 'aww', 0.9, 0.5); this.up(d.ok ? d.team : 1 - d.team, 1); break;
      case 'goal': { const k = d.team; this.last = {}; this.lastAny = this.t; this.sad[1 - k] = 7.5; this.sad[k] = 0; this.up(k, 1); if (k === 0) { crowd.shot('roar', 1.1); crowd.shot('cheer', 0.8); this.clapT = 9; if (!this.st.court) { this.later(1.6, 'horn', 0.5); this.later(4.2, 'drums', 0.75); } else this.later(1.4, 'rattle', 0.6); } else { crowd.shot('aww', 0.8); crowd.shot('cheer', 0.28, 1.04); this.hx = 0; crowd.drop(); } break; }
      case 'half': this.beat = 0; this.clapT = 5; this.say('clap', 0.6, 1); break; case 'full': { const w = g.score[0] - g.score[1]; this.say(w >= 0 ? 'cheer' : 'clap', w > 0 ? 0.9 : 0.4, 0.1); this.clapT = 8; this.up(w >= 0 ? 0 : 1, 1); this.won = w > 0 ? 0 : w < 0 ? 1 : -1; break; }
    }
  }
  /** the people with the drum and the rattle: only when little is happening, never twice within half a minute, never on top of a shout */
  band(dt, quiet) { if (this.st.court && crowd.size < 0.3) return; this.beat = (this.beat ?? -(8 + R() * 14)) + dt * (quiet ? 1 : 0.25); if (this.beat < 0 || !quiet || this.sad[0] > 0 || this.t - (this.lastAny ?? -9) < 3) return; this.beat = -(32 + R() * 30); crowd.shot(R() < 0.72 && !this.st.court ? 'drums' : 'rattle', 0.3 + R() * 0.2); }
  later(s, n, g) { (this.q ||= []).push([this.t + s, n, g]); }
  tick(dt, st) {
    this.t += dt; const g = this.g, b = g.ball, f = this.feel, ow = b.owner ? b.owner.team : g.lastPoss, play = g.phase === 'play', x = ow >= 0 ? g.up(ow, b.x) / g.k : 0; this.tell(dt, ow, x); if (this.q?.length) for (let i = 0; i < this.q.length; i++) if (this.t >= this.q[i][0]) { const q = this.q.splice(i--, 1)[0]; this.say(q[1], q[2], 4); }
    // how close it is, from the halfway line to the goal
    const near = play ? cl((x - 14) / 30) : 0, wide = cl(1.25 - Math.abs(b.z) / (34 * g.k)), dg = near * near * (0.45 + 0.55 * wide) + (b.shot ? 0.35 : 0), late = g.half === 2 && g.clock > 4800 && Math.abs(g.score[0] - g.score[1]) < 2 ? 0.16 : 0; this.sad[0] = Math.max(0, this.sad[0] - dt); this.sad[1] = Math.max(0, this.sad[1] - dt); this.hush = Math.max(0, (this.hush || 0) - dt); this.clapT = Math.max(0, this.clapT - dt);
    const party = st === 'goal' || st === 'full', win = party ? (st === 'full' ? this.won : this.g.scoreT) : -1; this.hx = Math.max(0, this.hx - dt * (this.hx > 0.8 ? 0.16 : 0.34)); this.ax = Math.max(0, this.ax - dt * (this.ax > 0.8 ? 0.13 : 0.34)); if (win === 0) this.hx = Math.max(this.hx, 0.97); if (win === 1) this.ax = Math.max(this.ax, 0.97);
    f.home = this.sad[0] > 0 ? 0.01 : cl(Math.max(this.hx, (ow === 0 ? dg * 0.6 : dg * 0.12) + late)); f.away = this.sad[1] > 0 ? 0.02 : cl(Math.max(this.ax, 0.1 + (ow === 1 ? dg * 0.7 : 0) + late)); f.pop = win >= 0 ? 1 : cl((Math.max(this.hx, this.ax) - 0.7) * 2); f.clap = cl(this.clapT * 0.5) * 0.62;
    // the wave: only when they win and nothing much is going on
    this.calm = play && dg < 0.12 && g.score[0] - g.score[1] >= 2 && g.half === 2 ? this.calm + dt : Math.max(0, this.calm - dt * 0.5); if (this.calm > 11 && !this.st.court && !this.waved) { this.waved = true; f.wave = true; }
    const want = party ? (win === 0 ? 1 : 0.35) : g.phase === 'set' ? (g.set.type === 'penalty' ? 0.02 : g.set.type === 'corner' ? 0.4 : 0.14) : cl(0.1 + dg * (ow === 0 ? 1 : 0.6) + this.hx * 0.35 + late); this.band(dt, play && want < 0.34 && !late); crowd.tick(dt, this.hush > 0 && g.phase === 'set' ? 0 : want, this.sad[0] > 0 && win !== 0); return want;
  }
}
