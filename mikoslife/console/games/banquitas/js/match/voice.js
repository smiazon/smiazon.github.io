// The commentary: two voices who watch the match. The first tells you what happens, the second says what it means to her.
import { booth, crowd, SFX } from '../core/sound.js';
import { TEAMS } from '../data/teams.js';
const say = (p, prio, gap) => booth.say(p, prio, gap), R = Math.random, nm = (m) => ['name', m.p.i], NM = (m) => ['NAME', m.p.i];
export class Voice {
  constructor(g, o = {}) { this.g = g; this.o = o; this.t = 0; this.idle = 6; this.queue = []; this.ti = g.teams.map((t) => TEAMS.findIndex((l) => l.id === t.id)); this.lastName = null; this.heat = 0; }
  later(s, parts, prio) { this.queue.push([this.t + s, parts, prio]); }
  intro() { const [a, b] = this.ti, w = this.o.weather, l = []; if (this.g.play === 'shootout') this.later(0.1, ['shootout'], 3); else if (a >= 0 && b >= 0) { l.push('intro'); this.later(0.1, [a >= 4 && R() < 0.6 ? 'introBig' : 'intro', 0.25, 'its', ['teamCalm', a], 'versus', ['teamCalm', b]], 3); } else this.later(0.1, ['introUT'], 3); this.later(5.2, [w === 'rain' ? 'rain' : w === 'snow' ? 'snow' : this.o.time === 'night' ? 'nightw' : 'sky'], 2); this.later(8.5, [this.g.men.some((m) => m.magic) ? 'mIntro' : this.g.play === 'golden' ? 'golden' : 'b_intro'], 2); }
  dance(id) { say([id === 'six' ? 'six' : id === 'break' ? 'break' : 'dance'], 3); if (R() < 0.7) this.later(2.6, ['b_dance'], 2); }
  score() { const s = this.g.score, h = Math.max(...s), l = Math.min(...s); const k = h >= 5 ? 15 : l === h ? [0, 5, 9, 12, 14][h] : l === 0 ? h : l === 1 ? [0, 0, 6, 7, 8][h] : l === 2 ? [0, 0, 0, 10, 11][h] : 13; return ['score', k]; }
  /** everything the match tells */
  hear(n, d) {
    const g = this.g; switch (n) {
      case 'play': if (d.type === 'kickoff' && !g.score[0] && !g.score[1] && g.half === 1) { say(['kickoff'], 3); crowd.shot('cheer', 0.5); } break;
      case 'ball': { const m = d.man; if (m === this.lastName) break; this.lastName = m; this.idle = 0; if (this.t - (this.lastCall || 0) > 2.4 && R() < 0.62) { if (say(R() < 0.4 ? ['here', nm(m)] : R() < 0.35 ? [nm(m), 'on'] : [nm(m)], 1)) this.lastCall = this.t; } break; }
      case 'through': if (R() < 0.6) say(['through'], 1); break; case 'cross': say(R() < 0.8 ? ['cross'] : [nm(d.man), 'cross'], 2); break;
      case 'skill': crowd.shot('ole', 0.35); if (R() < 0.5) say([nm(d.man)], 1); break; case 'beat': if (d.meg && R() < 0.8) say(['meg'], 2); else if (R() < 0.7) say(['skill'], 2); if (R() < 0.5) this.later(1.6, ['b_skill'], 1); crowd.shot('ole', 0.7); break;
      case 'magic': { if (d.k === 'moon' && this.t - (this.mp || -99) < 9) break; if (d.k === 'moon') this.mp = this.t; say([{ rocket: 'mShot', crown: 'mBike', moon: 'mPass', dodge: 'mKeep' }[d.k]], d.k === 'moon' || d.k === 'dodge' ? 2 : 3); if (d.k !== 'dodge') crowd.shot('ooh', 0.7); if (R() < 0.35) this.later(2.2, ['b_miko'], 1); break; }
      case 'duel': say([d.ok ? 'goal' : 'penMiss'], 3); break;
      case 'shot': if (d.pen || d.rocket) break; if (d.head) say(['header'], 2); else if (d.long) say([nm(d.man), 'long'], 3); else say(R() < 0.6 ? [NM(d.man), 'shoot'] : ['shoot'], 3); break;
      case 'save': if (d.shot.pen) { say(['penMiss'], 3); crowd.shot('ooh', 1); break; } if (d.big || !d.hold) { say(['save'], 3); crowd.shot('ooh', 0.95); if (R() < 0.6) this.later(1.9, ['b_save'], 1); } else say(['catch'], 2); break;
      case 'wide': if (g.wasPen && g.time - g.wasPen < 4) { say(['penMiss'], 3); crowd.shot('aww', 1); break; } say(['wide'], 3); crowd.shot(d.near ? 'ooh' : 'aww', 0.9); if (R() < 0.6) this.later(1.8, ['b_miss'], 1); break; case 'over': say(['over'], 3); crowd.shot('aww', 0.9); if (R() < 0.5) this.later(1.8, ['b_miss'], 1); break;
      case 'post': if (d.man) { say(['post'], 3); crowd.shot('ooh', 1); this.later(1.6, ['b_post'], 1); } break; case 'block': if (R() < 0.6) say(['block'], 2); break;
      case 'tackle': if (R() < 0.55) say(R() < 0.4 ? [nm(d.man), 'tackle'] : ['tackle'], 1); break; case 'slide': say(['slide'], 2); crowd.shot('clap', 0.6); if (R() < 0.5) this.later(1.5, ['b_tackle'], 1); break; case 'cut': if (R() < 0.4) say(['cut'], 1); break; case 'headclear': if (R() < 0.08) say(['clear'], 1); break;
      case 'claim': if (R() < 0.7) say(['catch'], 1); break; case 'gkout': if (R() < 0.5) say(['gkOut'], 1); break;
      case 'foul': if (d.pen) { say(['pen'], 3); crowd.shot('roar', 0.45); this.later(3.4, ['penWait'], 2); this.later(5.8, ['b_pen'], 1); } else { say(['foul'], 2); crowd.shot(d.man.team === 0 ? 'aww' : 'boo', 0.7); if (R() < 0.6) this.later(1.6, ['b_foul'], 1); } break;
      case 'card': this.later(1.0, d.red ? (d.second ? ['second2'] : ['red']) : ['yellow'], 3); this.later(3.2, [d.red ? 'b_red' : 'b_card'], 1); crowd.shot('boo', 0.7); break;
      case 'offside': say(['offside'], 3); crowd.shot('aww', 0.6); break; case 'dead': if (d.type === 'corner') { this.later(0.7, ['corner'], 2); crowd.shot('clap', 0.6); if (R() < 0.4) this.later(2.4, ['b_corner'], 1); } else if (d.type === 'throwin' && R() < 0.45) this.later(0.3, ['throwin'], 1); else if (d.type === 'goalkick' && R() < 0.4) this.later(1.6, ['goalkick'], 1); break;
      case 'goal': this.goal(d); break; case 'added': say(['added'], 2); break; case 'sub': say(['sub', 'subOn', ['name', d.on.i], 'subOff', ['name', d.off.i]], 2); break;
      case 'half': SFX.whistle(2); booth.hush(); this.later(0.9, ['half'], 3); this.later(2.8, ['b_half'], 2); break;
      case 'full': { SFX.whistle(3); booth.hush(); crowd.shot('cheer', 0.8); const d0 = g.score[0] - g.score[1]; this.later(1.6, ['full'], 3); this.later(3.4, [Math.abs(d0) >= 3 ? 'thrash' : d0 === 0 ? (g.score[0] ? 'draw' : 'goalless') : g.human ? (d0 > 0 ? 'win' : 'lose') : 'win'], 2); this.later(5.8, ['b_full'], 2); break; }
      case 'second': say(['second'], 3); break; case 'whistle': SFX.whistle(1); break;
    }
  }
  goal(d) {
    const g = this.g, s = g.score, me = d.team, lead = s[me] - s[1 - me]; this.queue.length = 0; crowd.shot('roar', me === 0 ? 1.1 : 0.75); crowd.shot('cheer', me === 0 ? 0.8 : 0.4); SFX.net(); if (d.own) { say(['own'], 3); this.later(4.5, ['b_own'], 2); } else { const late = g.half === 2 && g.clock > 4900 && Math.abs(lead) <= 1; say([d.magic ? 'mGoal' : d.skill ? 'goalSkill' : late ? 'goalLate' : d.head ? 'goalHead' : d.long ? 'goalLong' : 'goal', 0.12, NM(d.man)], 3); this.later(3.6, ['goalBy', nm(d.man)], 2); }
    const sum = s[0] + s[1]; this.later(5.4, [sum === 1 ? 'opener' : lead === 0 ? 'level' : lead === 1 ? 'ahead' : lead > 1 ? 'extend' : 'consol'], 2); if (!d.own) this.later(7.4, [d.magic ? 'b_miko' : d.long ? 'b_goalLong' : d.head ? 'b_goalHead' : 'b_goal'], 2); if (this.ti[me] >= 0 && R() < 0.5) this.later(9.6, [this.score(), 0.1, ['teamCalm', this.ti[me]]], 2); else this.later(9.6, [this.score()], 2);
  }
  /** fill the air when nothing happens, and let the crowd breathe with the ball */
  tick(dt, show) {
    this.t += dt; const g = this.g; for (let i = 0; i < this.queue.length; i++) { const q = this.queue[i]; if (this.t >= q[0]) { this.queue.splice(i--, 1); const ok = say(q[1], q[2]); if (!ok && q[2] >= 2 && this.t - q[0] < 2.5) { this.queue.push([q[0] + 0.5 > this.t ? q[0] + 0.5 : this.t + 0.4, q[1], q[2]]); } } }
    const b = g.ball, ow = b.owner ? b.owner.team : g.lastPoss, u = ow >= 0 ? g.up(ow, b.x) : 0, home = ow === 0; let want = g.phase === 'goal' ? 1 : g.phase === 'play' ? Math.max(0, (u - 8) / 38) * (home ? 1 : 0.7) + (b.shot ? 0.5 : 0) : g.phase === 'set' && (g.set.type === 'penalty' || g.set.type === 'corner') ? 0.55 : 0.12; want = Math.min(1, want); crowd.tick(dt, want, g.phase === 'play' && want < 0.45); this.heat = want;
    if (g.phase !== 'play' || show) return; this.idle += dt; if (b.owner && Math.hypot(b.owner.vx, b.owner.vz) > 7.4 && this.idle > 1.5 && R() < dt * 0.6) { this.idle = 0; say(Math.abs(b.z) > 18 ? ['wing'] : ['run'], 1); } else if (u > 30 && b.owner && Math.abs(b.z) < 16 && this.idle > 0.8 && R() < dt * 1.0) { this.idle = 0; say(['chance'], 2); } else if (this.t - (this.col || 0) > 24 && R() < dt * 0.3) { this.col = this.t; const mn = g.clock / 60, tired = g.men.some((m) => m.en < 0.25); say([g.half === 2 && mn > 78 ? (R() < 0.5 ? 'late' : 'b_late') : tired && R() < 0.4 ? 'b_tired' : R() < 0.25 ? 'crowd' : R() < 0.3 ? 'b_dull' : R() < 0.3 ? 'b_press' : 'b_mid'], 1); }
  }
}
