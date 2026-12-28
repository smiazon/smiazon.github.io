// Seven, five, three, two and one a side. Where everybody stands, when they press and what they do with the ball on a short pitch.
// The big game's brain hands over to these whenever the match is smaller than eleven a side (g.small).
import { L, HL, HW, GOAL, SPOT, WALLS } from './pitch.js';
import { clamp } from './man.js';
import { MOVE_BY_ID } from './skills.js';
const rnd = Math.random, ANY = ['stepover', 'feint', 'shuffle', 'ballroll', 'doublestep', 'roulette', 'heelchop', 'flipflap', 'nutmeg', 'spinescape', 'pivot', 'elastico', 'revelastico', 'fakeshot', 'rabona', 'halo'];
const inX = (x, e = 0.9) => clamp(x, -HL + e, HL - e), inZ = (z, e = 0.8) => clamp(z, -HW + e, HW - e);
/** how far away a goal is worth a try */
export const RANGE = { 7: 17, 5: 11.5, 3: 9.5, 2: 8, 1: 5.6 };

const home = (g, m) => { const h = g.board[m.team].zone(m); return [h[0] * g.dir[m.team], h[1]]; };
/** the last one back when nobody wears the gloves: between the ball and the goal, close enough to get a foot to a shot */
export const guard = (g, t, o) => { const gx = g.goalOf(t), dx = o.x - gx, dz = o.z, l = Math.hypot(dx, dz) || 1, k = clamp(l * 0.36, 1.1, 0.2 * L); return [gx + dx / l * k, dz / l * k]; };

/** one against one: always between the ball and the goal, giving ground a little, and a foot in when it is near */
export function shield(g, m) {
  const b = g.ball, o = b.owner; if (!o) return false; const gx = g.goalOf(m.team), bx = b.x + o.vx * 0.3, bz = b.z + o.vz * 0.3, dx = gx - bx, dz = -bz, l = Math.hypot(dx, dz) || 1, k = Math.min(1.5, l * 0.5), tx = bx + dx / l * k - m.x, tz = bz + dz / l * k - m.z, q = Math.hypot(tx, tz) || 1, w = Math.min(1, q / 0.5); m.wx = tx / q * w; m.wz = tz / q * w; m.sprint = q > 0.9; m.watch = q < 3; return m.dist(b.x, b.z) < 1.6;
}

/** the piece of the goal with the clearest road to it: [z, how clear] */
export function gap(g, m) { const gx = -g.goalOf(m.team), hw = GOAL.w / 2; let bz = 0, bl = -9; for (const k of [0, -0.62, 0.62]) { const l = g.lane(m, gx, k * hw) - Math.abs(k) * 0.12; if (l > bl) { bl = l; bz = k * hw; } } return [bz, bl]; }

/** no keepers: is there a road to the goal, and is it near enough. w: how likely he takes it on */
export function open(g, m) {
  const t = m.team, n = g.rule.n, gx = -g.goalOf(t), dg = Math.hypot(gx - m.x, m.z), far = RANGE[n], w = g.board[t].wit; if (dg > far || g.up(t, m.x) < 0.5) return null; const [z, cl] = gap(g, m), hw = GOAL.w / 2, close = 1 - dg / far, q = cl > 1.05 ? (n === 1 ? 0.05 + close * close * 0.8 : 0.02 + close * close * 0.75) : cl > 0.7 ? close * close * 0.3 : 0;
  return { w: q * (1.15 - w.noise * 0.5), p: clamp(0.3 + dg / 60 + rnd() * 0.15, 0.25, 0.7), o: { tz: z + (rnd() - 0.5) * hw * 0.4, ty: GOAL.h * (rnd() < 0.6 ? 0.18 + rnd() * 0.2 : 0.5 + rnd() * 0.25), fin: rnd() < 0.25 } };
}
/** one against one, the ball at his feet: a shot when there is a road, a move when somebody stands there */
export function alone(g, m, front) {
  const D = g.levels ? g.levels[m.team] : g.human && m.team === 1 ? g.diff : 2, gx = -g.goalOf(m.team), dg = Math.hypot(gx - m.x, m.z); if (m.magic && dg < RANGE[1] * 1.5 && g.up(m.team, m.x) > 0.5 && rnd() < (dg < RANGE[1] ? 0.55 : 0.2)) return g.shoot(m, 1, rnd() < 0.5 ? -1 : 1);
  const s = open(g, m); if (s && rnd() < s.w) return g.shoot(m, s.p, 0, s.o);
  if (front < 2.3 && front > 0.7 && m.p.skill > 1 && g.time - (m.lastTrick || -9) > 3 && rnd() < 0.12 + m.p.skill * 0.05 * (D * 0.3 + 0.35)) { const L_ = ANY.map((k) => MOVE_BY_ID[k]).filter((v) => v && v.stars <= m.p.skill), mv = L_[rnd() * L_.length | 0]; if (mv) { m.lastTrick = g.time; m.begin(mv, rnd() < 0.5 ? 1 : -1); } }
}

/** a restart taken by the machine */
export function taker(g, m) {
  const s = g.set; m.wx = m.wz = 0; if (s.gone || g.pt < (s.type === 'kickoff' ? 1 : s.type === 'throwin' ? 0.8 : 1.3) || (g.waitUser && g.waitUser())) return; const t = m.team, gx = -g.goalOf(t), D = Math.hypot(gx - s.x, s.z);
  if (s.type === 'penalty') return g.strike(m, { k: 'shoot', p: 0.35 + rnd() * 0.5, a: m.face, z: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5) }); if (s.type === 'corner') return g.strike(m, { k: rnd() < 0.7 ? 'lob' : 'pass', p: rnd() * 0.6, a: m.face });
  if (s.type === 'freekick' && D < RANGE[g.rule.n] * 1.1 && g.rule.keeper && rnd() < 0.7) return g.strike(m, { k: 'shoot', p: 0.35 + rnd() * 0.4, a: m.face, z: rnd() < 0.5 ? -1 : 1 });
  const C = g.side[t].filter((c) => c !== m && !c.gk && !c.off).map((c) => { g.near(g.opp(t), c.x, c.z); return [c, g.nd * 0.5 + g.lane(m, c.x, c.z) + rnd() * 1.5]; }).sort((a, b) => b[1] - a[1]), q = C[0]?.[0]; const a = q ? Math.atan2(q.z - s.z, q.x - s.x) : m.face; m.face = a; g.strike(m, { k: 'pass', p: 0.3, a });
}

/** where everybody stands when the ball is dead */
export function place(g, s) {
  const n = g.rule.n, F = g.rule.free; for (const m of g.men) { if (m.off) continue; const t = m.team, d = g.dir[t]; m.watch = true;
    if (s.type === 'kickoff') { let x = Math.min((m.slot.x - 0.5) * L * 0.7 - 0.06 * L, -0.8), z = (m.slot.y - 0.5) * d * HW * 1.6; if (m.gk) { x = -HL + 1.2; z = 0; } else if (t !== s.team && Math.hypot(x, z) < F) x = -Math.sqrt(Math.max(0, F * F - z * z)); m.x = inX(x) * d; m.z = inZ(z); m.face = d > 0 ? 0 : Math.PI; continue; }
    const h = home(g, m); m.x = h[0]; m.z = h[1]; if (m.gk) { m.x = g.goalOf(t) + d * 0.9; m.z = 0; } m.face = Math.atan2(s.z - m.z, s.x - m.x); }
  const A = g.side[s.team].filter((m) => !m.off && !m.gk), B = g.side[1 - s.team].filter((m) => !m.off && !m.gk), gx = -g.goalOf(s.team), d = g.dir[s.team], set = (m, x, z) => { if (!m) return; m.x = inX(x); m.z = inZ(z); m.face = Math.atan2(s.z - m.z, s.x - m.x); };
  if (s.type === 'corner') { const Z = Math.sign(s.z); [[4, -2.4], [6, 1.4], [8, 4.5], [12, -3]].forEach(([x, z], i) => { set(A[i], gx - d * x, z * Z); set(B[i], gx - d * (x - 0.9), z * Z + 0.4 * Z); }); set(B[4], gx - d * 1.2, 2 * Z); set(A[4], gx - d * 17, 0); set(A[5], gx - d * 6, (HW - 5) * Z); set(B[5], gx - d * 9, 7 * Z); }
  if (s.type === 'penalty') { A.concat(B).forEach((m, i) => set(m, gx - d * (SPOT + 3.2 + (i % 2) * 1.2), (i % 2 ? 1 : -1) * (2.4 + i * 0.9))); const k = g.side[1 - s.team].find((m) => m.gk && !m.off); if (k) { k.x = gx - d * 0.3; k.z = 0; k.face = d > 0 ? Math.PI : 0; } }
  if (s.type === 'freekick' && n > 3 && Math.hypot(gx - s.x, s.z) < RANGE[n] * 1.2) { const a = Math.atan2(-s.z, gx - s.x), c = B.slice().sort((p, q) => p.dist(s.x, s.z) - q.dist(s.x, s.z)), w = n > 5 ? 3 : 2; for (let i = 0; i < w; i++) set(c[i], s.x + Math.cos(a) * F - Math.sin(a) * (i - (w - 1) / 2) * 0.74, s.z + Math.sin(a) * F + Math.cos(a) * (i - (w - 1) / 2) * 0.74); }
  if (s.type === 'goalkick') for (const m of B) if (Math.abs(g.goalOf(s.team) - m.x) < 0.3 * L) m.x = g.goalOf(s.team) + d * 0.3 * L;
  if (s.type !== 'penalty' && s.type !== 'corner') { const r = s.type === 'throwin' ? 2 : F; for (const m of B) for (let k = 0; k < 4; k++) { const q = Math.hypot(m.x - s.x, m.z - s.z); if (q >= r - 0.05) break; let ax = m.x - s.x, az = m.z - s.z; if (q < 0.2) { ax = -d; az = 0; } const e = r / (Math.hypot(ax, az) || 1); m.x = inX(s.x + ax * e); m.z = inZ(s.z + az * e); if (Math.hypot(m.x - s.x, m.z - s.z) < r - 0.05) { m.x = inX(s.x + (gx - s.x > 0 ? 1 : -1) * r); m.z = inZ(s.z * 0.4); } } }
}
export { WALLS };
