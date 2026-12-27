// What only Miko can do. A shot nobody stops, passes that bend round everybody and always arrive, a kick with her back to the goal,
// and feet nobody takes the ball from. The match calls these when the player on the ball is hers.
import { HL, HW, GOAL } from './pitch.js';
import { R, G } from './ball.js';
const rnd = Math.random, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const NAMES = { rocket: 'Royal Rocket', crown: 'Flying Crown', moon: 'Moonbow', dodge: 'Untouchable' };

/** a pass that leaves in one direction and arrives from another. x z: where to, y: how high it comes down */
export function moonbow(g, m, q, x, z, kind, y = R) {
  const an = Math.atan2(z - m.z, x - m.x), D0 = Math.hypot(x - m.x, z - m.z);
  g.swing(m, an, clamp(D0 / 40, 0.3, 0.95), () => {
    const b = g.ball, dx = x - b.x, dz = z - b.z, D = Math.hypot(dx, dz) || 1, sp = clamp(14 + D * 0.3, 15, 27), T = Math.max(D / sp, kind === 'through' ? q.dist(x, z) / (q.top * 0.96) : 0, 0.22), up = kind === 'lob' || kind === 'cross' ? 1.6 + D * 0.12 : D > 26 ? D * 0.07 : 0;
    let bend = clamp(D * 0.26, 0.8, 8.5) * (rnd() < 0.5 ? -1 : 1); const side = (k) => Math.abs((b.z + z) / 2 + dx / D * k); if (side(bend) > HW - 1.5) bend = -bend; if (side(bend) > HW - 1.5) bend *= 0.2;
    if (kind === 'through') q.run = { x, z, t: T + 0.8 };
    g.send(m, dx / T, 0, dz / T, 0, { man: q, x, z }, kind === 'lob' ? 'lob' : kind); g.offside = null; b.guide = { man: q, t: 0, T, ax: b.x, ay: b.y, az: b.z, x, z, y, h: up, bend }; b.safe = { team: 1 - m.team, until: g.time + T + 0.5 }; b.hot = 2;
    g.fx(D > 22 ? 'kick' : 'pass', b.x, 0.45); g.on(kind === 'through' ? 'through' : kind === 'cross' ? 'cross' : 'pass', { man: m, to: q, d: D, prog: g.up(m.team, x) - g.up(m.team, m.x), moon: true }); if (D > 14) g.on('magic', { k: 'moon', man: m, to: q, d: D });
  });
}

/** hard, flat and into a corner. From the air, or when there is time for it, she turns her back and does it over her head */
export function rocket(g, m, sz, o = {}) {
  const gx = -g.goalOf(m.team), b = g.ball, hw = GOAL.w / 2, k = g.opp(m.team).find((q) => q.gk && !q.off), D = Math.hypot(gx - m.x, m.z), side = Math.abs(sz || 0) > 0.28 ? Math.sign(sz) : k && Math.abs(k.x - gx) < 14 ? (k.z > m.z * 0.12 ? -1 : 1) : rnd() < 0.5 ? -1 : 1, tz = side * (hw - 0.4 - rnd() * 0.4), ty = rnd() < 0.5 ? 0.3 + rnd() * 0.4 : GOAL.h - 0.42 - rnd() * 0.3, an = Math.atan2(tz - m.z, gx - m.x);
  const air = o.first && b.y > 0.5, crown = air || (!o.first && !o.set && D < 26 && g.press(m) < 0.55 && (o.fin || o.chip || rnd() < 0.3));
  const fly = () => {
    if (b.owner !== m && !air) return; m.hold = false; const d = Math.hypot(gx - b.x, tz - b.z), v = crown ? 37 : 45, T = d / v, e = Math.atan2(tz - b.z, gx - b.x), w = v * (1 + T * 0.055); b.guide = null; b.kick(Math.cos(e) * w, (ty - b.y) / T + G * T / 2, Math.sin(e) * w, 0); b.last = m; b.to = null; b.safe = null; g.offside = null; b.kind = 'shot'; b.hot = 1;
    b.shot = { man: m, d, on: true, t: g.time, tz, ty, p: 1, head: false, skill: null, long: d > 25, saved: false, rocket: true, crown }; m.shots++; g.stat[m.team].shots++; g.stat[m.team].on++; m.cd = 0.4; g.fx('kick', b.x, 1); g.on('shot', b.shot); g.on('magic', { k: crown ? 'crown' : 'rocket', man: m, d });
  };
  m.skill = null; m.charge = 0;
  if (crown) { m.face = an + Math.PI; m.act('kick', air ? 0.85 : 1.15, { at: air ? 0.3 : 0.52, power: 1, foot: 1, bike: true, flick: !air, free: true, fn: fly }); if (air) { b.owner = m; m.still = true; } return; }
  m.face = an; m.act('kick', o.first ? 0.46 : 0.62, { at: o.first ? 0.25 : 0.46, power: 1.15, foot: m.p.foot, run: true, twirl: !o.first, fn: fly });
}

/** somebody puts a foot in. She is not there any more */
export function dodge(g, o, m, slide) {
  if (slide && m.action) m.action.done = true; if (rnd() < 0.03) return false; m.tcd = 1.5; if (!slide) { m.action = null; m.knock(rnd() < 0.5 ? 'spin' : 'wrong', rnd() < 0.5 ? 1 : -1, 0.95); } if (g.time - (o.hop || -9) > 0.6) { o.hop = g.time; g.on('magic', { k: 'dodge', man: o, by: m }); g.fx('touch', o.x); } return true;
}
