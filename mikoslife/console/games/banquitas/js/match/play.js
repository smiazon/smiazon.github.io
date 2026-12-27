// One evening at the ground: walk out, first half, talk, second half, whistle. Joins the match to the picture, the sound and the menus.
import { Match, CELEBS } from './match.js';
import { read, controls } from './controls.js';
import { Input } from '../core/input.js';
import { crowd, booth, juke, SFX, fx } from '../core/sound.js';
import { S } from '../core/save.js';
import { Voice } from './voice.js';
import { NAMES } from './magic.js';
import { Film } from './film.js';
import { DANCES, DANCE_IDS } from '../art/dance.js';
import { L, W } from './pitch.js';
import { Killcam } from '../../../../shared/killcam.js';
import { TEAMS } from '../data/teams.js';
import { fieldOf } from '../gfx/fields.js';
import { pic, sideBadge, clubBadge, esc, num } from '../ui/kit.js';
const chipK = (k) => `<i style="background:${k.c1}"></i>`;
export class Play {
  constructor(view, hud, ui) { this.view = view; this.hud = hud; this.ui = ui; this.on = false; this.kc = new Killcam(view.r.domElement); this.film = new Film(this); }
  /** o: {teams, stand, ground, time, weather, half, diff, human, mode} */
  async start(o, step) {
    this.o = o; const looks = []; for (const t of o.teams) for (const p of [...t.eleven, ...t.bench]) looks.push(p.look); await this.view.open({ home: o.teams[0].kit, away: o.teams[1].kit, stand: o.stand, field: o.field, names: o.teams.map((t) => t.short), time: o.time, weather: o.weather, looks }, step); await Promise.all([crowd.load(), booth.load()]).catch(() => {});
    const g = this.g = new Match({ play: o.play, teams: o.teams, human: o.human, diff: o.diff, half: o.half, weather: o.weather, feel: fieldOf(o.field).ball, offside: S.settings.offside, assist: S.settings.assist, help: S.settings.help }); g.view = true; g.first = Math.random() < 0.5 ? 0 : 1; this.voice = new Voice(g, o); g.on = (n, d) => this.hear(n, d); this.view.kind = S.settings.cam; this.view.start(g); this.hud.open(g); this.film.reset(); g.waitUser = () => this.film.on && this.film.when === 'set'; this.hud.show(false); this.on = true; this.paused = false; this.acc = 0; this.st = 'intro'; this.t = 0; this.cs = 0; this.ended = false; crowd.start(Math.max(0, TEAMS.findIndex((l) => l.id === o.teams[0].id)) % 4); crowd.shot('cheer', 0.6); juke.want(false); this.walkout(); this.voice.intro(); this.view.live(0);
  }
  /** both elevens in a row, the camera goes along the faces */
  walkout() { const g = this.g; g.phase = 'wait'; g.side.forEach((s, k) => s.forEach((m, i) => { m.x = (k ? 1 : -1) * (1.3 + i * 1.02); m.z = 4; m.face = Math.PI / 2; m.vx = m.vz = 0; })); g.ref.x = 0; g.ref.z = 4; g.ref.vx = g.ref.vz = 0; g.ball.place(0, 5.2); const v = this.view; v.cut({ k: 'pan', a: [-46, 26, 44], b: [-30, 15, 40], p: [10, 2, -20], q: [0, 4, -14], fov: 42, dur: 4 }); const [a, b] = g.teams; this.hud.lower(`<div class="vs"><b>${sideBadge(this.o, 0)}${esc(a.name)}</b><u>v</u><b>${esc(b.name)}${sideBadge(this.o, 1)}</b><small>${[this.o.ground, { day: 'Afternoon', dusk: 'Evening', night: 'Under the lights' }[this.o.time], { clear: 'Dry', rain: 'Rain', snow: 'Snow' }[this.o.weather]].filter(Boolean).join(' &nbsp; ')}</small></div>`, 3.5); this.cs = 0; }
  /** the team sheet beside the row of faces */
  sheet(k) { const t = this.g.teams[k]; this.hud.lower(`<div class="xi"><h3>${sideBadge(this.o, k)}${esc(t.name)}<em>${t.form || ''}</em></h3>${this.g.side[k].slice().sort((a, b) => a.slot.i - b.slot.i).map((m) => `<p><u style="${this.tag(m)}">${m.num}</u>${esc(m.p.name)}<i>${m.slot.pos}</i></p>`).join('')}</div>`, 2.8, 'side'); }
  toss() { const g = this.g; this.hud.clear(); this.st = 'play'; this.hud.show(true); this.hud.swish(); this.view.cut({ k: 'live' }); this.view.tape.clear(); g.start(g.first); if (g.duel) this.hud.duel(g.duel.marks, g.duel.team); SFX.whistle(1); }
  /** which dance: yours is the one you chose, theirs is anybody's guess */
  step(t) { const k = S.settings.dance; return t === 0 && DANCES[k] ? k : DANCE_IDS[Math.random() * DANCE_IDS.length | 0]; }
  finish() { this.film.on = false; this.on = false; crowd.far = false; crowd.stop(); booth.hush(); this.hud.close(); this.view.close(); }

  hear(n, d) {
    const g = this.g, v = this.view, X = (x) => Math.max(-0.8, Math.min(0.8, (x - v.lookX) / 34)); this.voice.hear(n, d);
    if (n === 'fx') { const p = X(d.x || 0); if (d.n === 'kick') SFX.kick(d.g ?? 0.5, p); else if (d.n === 'pass') SFX.pass(p); else if (d.n === 'touch') SFX.touch(p); else if (d.n === 'bounce') SFX.bounce(d.g, p); else if (d.n === 'post') SFX.post(); else if (d.n === 'glove') SFX.glove(); else if (d.n === 'tackle') SFX.tackle(p); else if (d.n === 'slide') SFX.slide(p); return; }
    if (n === 'magic') { if (v.aura) { const b = g.ball; if (d.k === 'dodge') v.aura.burst(d.man.x, 0.6, d.man.z, 16); else v.aura.burst(b.x, b.y, b.z, d.k === 'moon' ? 16 : 34, d.k === 'moon'); } if (d.k === 'rocket' || d.k === 'crown') { v.shake = 0.3; Input.vibrate(0.7, 200); } if (d.k !== 'moon' && d.k !== 'dodge' || g.time - (this.mgT || -9) > 7) { this.mgT = g.time; this.hud.note(NAMES[d.k], 1.6); } return; }
    if (n === 'duel') { this.hud.duel(d.marks, g.duel.team); this.hud.note(d.ok ? 'Goal' : 'No goal', 1.3); this.duelT = 0.55; this.man = d.man; if (d.ok) SFX.net(); crowd.shot(d.ok === (d.team === 0) ? 'cheer' : 'aww', 0.9); return; }
    if (n === 'dead' && !g.duel && this.st === 'play' && ['throwin', 'corner', 'goalkick'].includes(d.type)) { const s = g.next; if (S.settings.cine && (d.type !== 'throwin' || Math.random() < 0.55)) { g.wait = d.type === 'throwin' ? 2.5 : 3.1; g.film = true; this.filmIn = { t: d.type === 'throwin' ? 0.35 : 0.6, s, sec: d.type === 'throwin' ? 2.0 : 2.4 }; } if (g.play === 'party') { const k = this.step(1); g.danceT = g.time; g.men.forEach((m, i) => { if (!m.off && !m.busy()) { m.gesture = 'd_' + (DANCES[k].form === 'line' ? 'floss' : k); m.di = i % 7; } }); g.wait = Math.max(g.wait, 2.6); } }
    else if (n === 'wipe') { this.filmIn = null; g.film = false; if (this.film.on) this.film.cut(); }
    else if ((n === 'claim' || (n === 'save' && d.hold)) && !g.duel && S.settings.cine && this.st === 'play' && !this.film.on && Math.random() < 0.6) this.filmIn = { t: 0.5, hold: d.man, sec: 1.5 };
    if (n === 'net') { v.st.hitNet(d[1], d[2], d[3], d[4], d[5] / 14); } else if (n === 'goal') this.goal(d);
    else if (n === 'wipe') { if (d.wipe) this.hud.swish(); } else if (n === 'set') { this.setCam(d); v.tape.clear(); if (this.st === 'play' && ['goalkick', 'corner', 'throwin'].includes(d.type)) { this.stat(); if (S.settings.cine && !g.duel && Math.random() < (d.type === 'throwin' ? 0.25 : 0.6)) this.film.roll('set', d, 1.35); } if (g.duel) this.hud.duel(g.duel.marks, g.duel.team); } else if (n === 'play') { if (v.shot.k === 'behind') this.back = 1.5; if (d.type === 'kickoff' && !g.score[0] && !g.score[1] && g.half === 1) SFX.whistle(1); if (d.type === 'penalty' || d.type === 'freekick') SFX.whistle(1); }
    else if (n === 'skill' && d.man === g.me) this.hud.note(d.move.name); else if (n === 'offside') this.hud.note('Offside'); else if (n === 'foul' && d.pen) this.hud.note('Penalty', 2.4);
    else if (n === 'card') { this.st = 'card'; this.t = -0.7; this.man = d.man; this.hud.lower(`<div class="ev">${pic(d.man.p)}<i class="cd ${d.red ? 'red' : ''}"></i><span class="no" style="${this.tag(d.man)}">${d.man.num}</span><b>${d.man.p.name}</b><small>${d.red ? 'Sent off' : 'Booked'}</small></div>`, 4); }
    else if (n === 'sub') this.hud.lower(`<div class="ev">${pic(d.on)}<b class="in">${d.on.name}</b><small>on for</small><b>${d.off.name}</b></div>`, 4); else if (n === 'added') this.hud.added(d.n); else if (n === 'half') { this.st = 'half'; this.t = 0; } else if (n === 'full') { this.st = 'full'; this.t = 0; this.duelT = 0; const w = g.score[0] > g.score[1] ? 0 : g.score[1] > g.score[0] ? 1 : -1; const c = g.side[w < 0 ? 0 : w].filter((m) => !m.off && !m.gk); this.man = c.sort((a, b) => b.goals - a.goals)[0]; this.won = w; }
  }
  /** a number now and then while the ball is out, never twice the same */
  stat() { const g = this.g, m = g.clock / 60; this.told ||= []; if (this.hud.lowT > 0 || m < 18 + this.told.length * 17 || this.told.length > 4) return; const [a, b] = g.stat, pos = Math.round(100 * g.pos[0] / Math.max(1, g.pos[0] + g.pos[1])), hot = g.men.filter((x) => !x.off && !x.gk).sort((x, y) => g.rating(y) - g.rating(x))[0], L = [['pos', 'Possession', pos + '%', 100 - pos + '%'], ['sh', 'Shots', a.shots, b.shots], ['crowd', 'Attendance', num(31000 + (this.seat ||= Math.random() * 9400 | 0))], ['co', 'Corners', a.corners, b.corners], ['hot', 'Best so far', hot]]; const k = L[this.told.length]; this.told.push(k[0]); const T = g.teams; this.hud.lower(k[0] === 'hot' ? `<div class="ev">${pic(hot.p)}<span class="no" style="${this.tag(hot)}">${hot.num}</span><b>${esc(hot.p.name)}</b><small>${k[1]}</small><em>${g.rating(hot).toFixed(1)}</em></div>` : k[3] === undefined ? `<div class="ev"><b>${k[1]}</b><em>${k[2]}</em></div>` : `<div class="ev st2"><b>${T[0].short}</b><em>${k[2]}</em><b>${k[1]}</b><em>${k[3]}</em><b>${T[1].short}</b></div>`, 4); }
  tag(m) { return `background:${m.kit.c1};color:${m.kit.num}`; }
  setCam(s) { const g = this.g, d = Math.hypot(-g.goalOf(s.team) - s.x, s.z); if (this.st === 'card') this.st = 'play'; if (s.type === 'penalty' || (s.type === 'freekick' && d < 32)) this.view.cut({ k: 'behind', team: s.team, x: s.x, z: s.z }); else if (this.view.shot.k !== 'live') this.view.cut({ k: 'live' }); else this.view.snap = true; this.back = 0; }

  goal(d) { const g = this.g; if (this.film.on) this.film.cut(); this.filmIn = null; this.ev = d; this.st = 'goal'; this.t = 0; this.goalAt = g.time; const a = d.assist; this.hud.lower(`<div class="ev goal"><em>Goal</em>${pic(d.man.p)}<span class="no" style="${this.tag(d.man)}">${d.man.num}</span><b>${d.man.p.name}${d.own ? ' (own goal)' : ''}</b><small>${d.min}'${a ? ' &nbsp; Assist ' + a.p.name : ''}</small></div>`, 6); this.view.shake = 0.25; Input.vibrate(0.8, 320); if (d.team === 0) this.pay = (this.pay || 0) + 1; }
  /** they line up and dance, the camera rolls past in front */
  party(t, m, x, z) { const g = this.g, all = g.play === 'party', id = g.startDance(this.step(t), t, m, x, z, all); this.view.cut({ k: 'dance', x, z, all, s: Math.random() < 0.5 ? 1 : -1 }); this.hud.show(false); this.hud.note(DANCES[id].name, 2.2); this.voice.dance(id); return id; }
  replay() {
    const g = this.g, d = this.ev, s = Math.sign(g.ball.x) || 1, tp = this.view.tape, end = Math.min(tp.to, this.goalAt + 0.9), a = Math.max(tp.from + 0.1, end - 4.6), z = (g.ball.shot?.man.z ?? 0) >= 0 ? 1 : -1; this.takes = [{ from: a, to: end, cam: { k: 'rail', z: W / 2 + 3, off: s * -3 }, sp: 0.75 }, { from: Math.max(a, end - 2.7), to: end, cam: { k: 'goalcam', side: s }, sp: 0.42 }]; if (d.skill || d.long || d.magic) this.takes.splice(1, 0, { from: Math.max(a, end - 3.4), to: end - 0.7, cam: { k: 'man', man: d.man, tape: true, a: z * 1.1, d: 7, h: 1.2, fov: 34, spin: -z * 0.12 }, sp: 0.5 });
    this.st = 'replay'; this.hud.clear(); this.take = -1; this.next(); const T = d.skill ? 'SKILL REPLAY' : 'GOAL REPLAY'; try { this.kc.play({ title: T, subtitle: `${d.man.p.name} ${d.min}'` }); } catch (e) { /* the shelf of trophies is not listening */ } this.hud.show(false); this.hud.replay(true, d.skill ? d.skill.name : 'Replay'); this.hud.swish(); if (Math.random() < 0.5) booth.say(['replay'], 1);
  }
  next() { const k = this.takes[++this.take]; if (!k) { this.hud.replay(false); this.hud.show(true); this.hud.swish(); this.st = 'play'; this.view.cut({ k: 'live' }); this.g.resume(); return; } this.tt = k.from; this.view.cut(k.cam); }

  /** ms are real time; draw false for the tests */
  frame(dt, draw = true) {
    this.keep = false; // true: no step ran this frame, so what was pressed still waits for the next one
    const g = this.g, v = this.view; if (!this.on) return; dt = Math.min(dt, 0.1); if (this.paused) { if (draw) v.frame(0); return; } const skip = Input.menu('confirm') || Input.hit('Mouse0'); this.t += dt; v.mood = this.st === 'goal' || this.st === 'full' ? 1 : g.phase === 'set' ? 0.12 : this.voice.heat * 0.6; this.voice.tick(dt, this.st !== 'play');
    if (Input.menu('start') && ['play', 'card'].includes(this.st)) { this.pause(); return; }
    if (this.st === 'replay') { const k = this.takes[this.take], slow = this.tt > this.goalAt - 0.55 && this.tt < this.goalAt + 0.12 ? 0.55 : 1; this.tt += dt * k.sp * slow; if (skip || Input.menu('start')) { this.take = 9; this.next(); if (draw && this.st === 'play') { v.live(0); v.frame(dt); } return; } if (this.tt >= k.to) { this.next(); if (this.st !== 'replay') { v.live(0); if (draw) v.frame(dt); return; } } if (draw) v.frame(dt, this.tt); else v.tape.seek(this.tt); return; }
    if (this.st === 'intro') { if (this.cs === 0 && this.t > 3.6) { this.cs = 1; v.cut({ k: 'pan', a: [-13.5, 1.75, 9.2], b: [13.5, 1.75, 9.2], p: [-12.3, 1.35, 4], q: [12.3, 1.35, 4], fov: 27, dur: 5.6 }); this.sheet(0); } if (this.cs === 1 && this.t > 6.5) { this.cs = 2; this.sheet(1); } if (this.t > 9.4 || (skip && this.t > 0.5)) return this.toss(); for (const m of g.men) m.update(dt, (g.time += 0)); g.time += dt; v.live(dt); if (draw) v.frame(dt); this.hud.tick(dt); return; }
    // one step per picture, as long as the picture lasted, so nothing ever waits or doubles. A slow picture is cut in pieces.
    this.beat = this.beat && Math.abs(dt - this.beat) < this.beat * 0.35 ? this.beat + (dt - this.beat) * 0.06 : dt; const d1 = Math.abs(dt - this.beat) < this.beat * 0.35 ? this.beat : dt, k = Math.max(1, Math.ceil(d1 / 0.0185)); for (let n = 0; n < k; n++) { const [fx_, fz] = v.dir; g.step(d1 / k, read(fx_, fz)); if (!n) Input.endFrame(); }
    if (this.st !== 'play') { this.filmIn = null; if (this.film.on) this.film.cut(); }
    if (this.filmIn && (this.filmIn.t -= dt) <= 0) { const f = this.filmIn; this.filmIn = null; if (f.hold ? f.hold.hold && g.phase === 'play' && g.ball.owner === f.hold : g.phase === 'dead') { if (f.hold) f.hold.wait += f.sec; this.film.roll(f.hold ? 'hold' : 'dead', f.hold ? { man: f.hold, team: f.hold.team, x: f.hold.x, z: f.hold.z } : f.s, f.sec); } }
    if (this.film.on) { const F = this.film, act = ['pass', 'shoot', 'lob', 'through', 'switch'].some((k) => controls.hit(k)); if (F.age > 0.12 && (skip || act || (F.when !== 'dead' && F.age > 0.3 && g.human && (F.when === 'hold' ? g.me && g.me.hold : g.set?.team === 0) && Math.hypot(controls.x, controls.z) > 0.3))) F.end(); else F.tick(dt); }
    if (this.duelT > 0 && (this.duelT -= dt) <= 0) { const m = this.man; v.cut({ k: 'man', man: m, a: m.face + 0.35, d: 4.6, h: 1.3, y: 1.15, fov: 31, spin: 0.12 }); }
    v.live(dt); this.target(); if (this.back > 0 && (this.back -= dt) <= 0 && this.st === 'play' && g.phase === 'play') v.cut({ k: 'live' });
    if (this.st === 'goal') { if (this.t > 1.15 && v.shot.k !== 'man' && v.shot.k !== 'dance' && !this.ev.own) { const m = this.ev.man, a = Math.atan2(m.vz, m.vx) + 0.5; v.cut({ k: 'man', man: m, a, d: 6.4, h: 1.35, fov: 30, spin: 0.16 }); this.hud.show(false); } if (this.t > 2.75 && !g.dance && !this.ev.own) this.party(this.ev.team, this.ev.man, Math.sign(g.ball.x || 1) * (L / 2 - 21), -5); if (this.t > (this.ev.own ? 3 : 7.7) || (skip && this.t > 0.8)) this.replay(); }
    if (this.st === 'card') { if (this.t > 0 && v.shot.k === 'live') { v.cut({ k: 'man', man: this.man, a: 1.0, d: 6.2, h: 1.5, fov: 29 }); } }
    if (this.st === 'half' && this.t > 2.6 && !this.asked) { this.asked = true; crowd.far = true; this.hud.show(false); this.ui.half(this); }
    if (this.st === 'full') { if (this.t > 1.2 && this.won >= 0 && !g.dance) this.party(this.won, this.man, 0, -3); else if (this.t > 1.2 && this.won < 0 && v.shot.k !== 'man' && this.man) { v.cut({ k: 'man', man: this.man, a: Math.PI / 2 - 0.3, d: 5.6, h: 1.4, fov: 32 }); this.hud.show(false); } if ((this.t > 7 || (skip && this.t > 1.5)) && !this.ended) { this.ended = true; this.ui.full(this); } }
    this.hud.noMap = v.shot.k === 'behind'; if (draw) v.frame(dt); this.hud.tick(dt);
  }
  /** who the pass would go to, for the small mark over his head */
  target() { const g = this.g, v = this.view; v.hint = null; if (g.human && g.ball.owner === g.me && g.me && !g.me.gk) { const i = g.aim, a = Math.hypot(i.x, i.z) > 0.25 ? Math.atan2(i.z, i.x) : g.me.face; v.hint = g.full ? g.mate(g.me, Math.hypot(i.x, i.z) > 0.25 ? a : g.dir[0] > 0 ? 0 : Math.PI, g.pow > 0.17, Math.hypot(i.x, i.z) <= 0.25) : g.target(g.me, a, 6 + Math.max(0.2, g.pow) * 30); } }
  pause() { this.paused = true; crowd.far = true; crowd.tick(0, 0.1); juke.want(true, 0.8); booth.hush(); this.hud.show(false); this.ui.pause(this); }
  resume() { this.paused = false; crowd.far = false; juke.want(false); this.hud.show(true); Input.flush(); }
  secondHalf() { crowd.far = false; const g = this.g; this.asked = false; this.st = 'play'; this.hud.show(true); this.hud.swish(); this.view.cut({ k: 'live' }); g.second(); this.voice.hear('second', {}); SFX.whistle(1); Input.flush(); }
}
export { CELEBS, chipK };
