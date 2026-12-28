// DEAD SHIFT — the job under the job on the newer maps: a short list of steps, each with one line of help, and a way home.
// A map writes its own steps (maps/*.js): { goal(J), enter(J), tick(J, dt, t), kill(J, z), shot(J, o, d, max), power(J) }.
import * as THREE from 'three';
import { Shift } from './shift.js';

export class Job extends Shift {
  constructor(game, def) { super(game); this.def = def; this.step = 0; this.s = {}; this.clearBets(); def.build(this); this.reset(); }
  reset() { this.clearBets(); this.s = {}; this.step = 0; this.stay = false; this.holdT = 0; this.holdFor = 0; if (this.game.round) this.game.round.hold = false; this.def.reset?.(this); this.def.steps[0].enter?.(this); }
  get cur() { return this.def.steps[this.step]; }
  /** no blackouts and no bets while the last stand runs */
  get busy() { return this.holdT > 0 || (!!this.cur?.busy && !this.stay); }
  at(id) { return this.cur?.id === id; }
  after(id) { return this.step > this.def.steps.findIndex((q) => q.id === id); }
  go() { this.step = Math.min(this.def.steps.length - 1, this.step + 1); this.cur.enter?.(this); this.game.audio.chime(2); }
  objective() { const g = this.game; if (this.stay || (g.night && !this.busy)) return ''; if (!g.power && g.stats.doors === 0 && this.L.openZones.size === 1) return 'Clear a door. Points come from the dead'; const t = this.cur.goal?.(this) || ''; return this.holdT > 0 ? `${t}  ${Math.ceil(this.holdT)}` : t; }
  onPower() { this.cur.power?.(this); }
  onKill(z) { this.cur.kill?.(this, z); }
  shot(o, d, max) { this.cur.shot?.(this, o, d, max); this.def.shot?.(this, o, d, max); }
  blast(p, r) { this.cur.blast?.(this, p, r); this.def.blast?.(this, p, r); }
  roundStart(r) { this.cur.round?.(this, r); this.def.round?.(this, r); this.clockIn(r); }

  /** hold on for a while: they keep coming, whatever the round says. done() when it is over */
  hold(sec, done, rate = 0.8) { this.holdT = this.holdFor = sec; this.holdDone = done; this.rate = rate; this.rateT = 0; this.game.round.hold = true; this.game.audio.boss(true); }
  endHold() { const g = this.game, r = g.round; this.holdT = 0; r.hold = false; g.audio.boss(false); this.holdDone?.(); if (r.active && r.spawned >= r.toSpawn && g.zombies.alive === 0) g.endRound(); if (!r.active) r.betweenT = Math.max(r.betweenT, 6); }
  /** the shift counts as worked */
  leave() { this.game.clockOut(); }
  remain() { this.stay = true; const g = this.game; g.addPoints(3000); g.weapons.refill(); this.say('Another late one, then.', 4); }

  update(dt, t) {
    const g = this.game; this.cur.tick?.(this, dt, t); this.def.tick?.(this, dt, t);
    if (this.holdT > 0) { this.holdT -= dt; this.rateT -= dt; if (this.rateT <= 0 && g.zombies.alive < 22) { this.rateT = this.rate * (0.7 + Math.random() * 0.6); const w = g.pickSpawnWindow(); if (w) { const z = g.zombies.spawn(w, Math.max(1, g.round.n), Math.random() < 0.06 ? 'stoker' : 'dead'); if (z.gait === 'walk') { z.gait = 'run'; z.speed = 3; } } } if (this.holdT <= 0) this.endHold(); }
  }

  /** a thing to pick up. returns it, with .take() called when you do */
  pick(o, make, prompt, when, take) { const G = make; this.grp.add(G); G.position.set(o.x, (o.y || 0) + (o.up ?? 0.5), o.z); const it = this.world.add({ type: 'pick', x: o.x, y: o.y || 0, z: o.z, r: 1.7, prompt: () => (G.visible && when() ? `${this.key()} ${prompt}` : null), use: () => { if (!G.visible) return; G.visible = false; this.game.audio.powerupGrab(); take(); } }); it.mesh = G; return it; }
  model(fn) { const G = new THREE.Group(); this.batch(G, fn); return G; }
}
