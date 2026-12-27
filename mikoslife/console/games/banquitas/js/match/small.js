// Seven, five, three, two and one a side. Where everybody stands, when they press and what they do with the ball on a short pitch.
// The big game's brain hands over to these whenever the match is smaller than eleven a side (g.small).
import { L, HL, HW, GOAL, SPOT, WALLS } from './pitch.js';
import { LINE } from '../data/formations.js';
import { diff, clamp } from './man.js';
import { MOVE_BY_ID } from './skills.js';
const rnd = Math.random, ANY = ['stepover', 'feint', 'shuffle', 'ballroll', 'doublestep', 'roulette', 'heelchop', 'flipflap', 'nutmeg', 'spinescape', 'pivot', 'elastico', 'revelastico', 'fakeshot', 'rabona', 'halo'];
const inX = (x, e = 0.9) => clamp(x, -HL + e, HL - e), inZ = (z, e = 0.8) => clamp(z, -HW + e, HW - e);
/** how far away a goal is worth a try */
export const RANGE = { 7: 17, 5: 11.5, 3: 9.5, 2: 8, 1: 5.6 };

/** his place now. The whole shape moves with the ball, opens up going forward and closes when defending */
export function home(g, m) {
  const t = m.team, d = g.dir[t], s = m.slot, bu = g.up(t, g.ball.x), mine = g.lastPoss === t, ln = LINE[s.pos];
  let x = (s.x - 0.5) * L * 0.82 + bu * (mine ? 0.5 : 0.46) + (mine ? 0.05 : -0.05) * L, z = (s.y - 0.5) * d * HW * 1.7 * (mine ? 1 : 0.66) + g.ball.z * (mine ? 0.12 : 0.34);
  if (ln <= 1) x = Math.min(x, mine ? HL * 0.2 : bu - 0.05 * L); if (!mine && ln >= 3) x = Math.min(x, HL * 0.35); return [inX(x, 1.6) * d, inZ(z, 1)];
}
/** the last one back when nobody wears the gloves: between the ball and the goal, close enough to get a foot to a shot */
const guard = (g, t, o) => { const gx = g.goalOf(t), dx = o.x - gx, dz = o.z, l = Math.hypot(dx, dz) || 1, k = clamp(l * 0.36, 1.1, 0.2 * L); return [gx + dx / l * k, dz / l * k]; };

/** one against one: always between the ball and the goal, giving ground a little, and a foot in when it is near */
export function shield(g, m) {
  const b = g.ball, o = b.owner; if (!o) return false; const gx = g.goalOf(m.team), bx = b.x + o.vx * 0.3, bz = b.z + o.vz * 0.3, dx = gx - bx, dz = -bz, l = Math.hypot(dx, dz) || 1, k = Math.min(1.5, l * 0.5), tx = bx + dx / l * k - m.x, tz = bz + dz / l * k - m.z, q = Math.hypot(tx, tz) || 1, w = Math.min(1, q / 0.5); m.wx = tx / q * w; m.wz = tz / q * w; m.sprint = q > 0.9; m.watch = q < 3; return m.dist(b.x, b.z) < 1.6;
}

export function decide(g, m, loose) {
  const b = g.ball, t = m.team, d = g.dir[t], mine = b.owner ? b.owner.team === t : b.to && b.to.man.team === t, h = home(g, m), S = g.side[t]; const lone = !g.rule.keeper;
  if (loose && !(b.to && b.to.man.team === t) && g.closest(t, true) === m) return void (m.T = { k: 'ball' });
  if (mine) { // get free: a few places near his own, the best one wins
    const o = b.owner || b.to.man, uo = g.up(t, o.x); let safe = lone && g.rule.n > 2; if (safe) for (const q of S) if (q !== m && q !== o && !q.off && g.up(t, q.x) < g.up(t, m.x)) safe = false;
    if (safe) { m.T = { x: inX(d * (uo - 0.17 * L), 1.4), z: inZ(-o.z * 0.35), fast: g.up(t, m.x) > uo }; return; }
    let bx = h[0], bz = h[1], bs = -99; const R = 0.13 * L, fw = uo > HL * 0.25;
    for (let i = 0; i < 6; i++) { const x = inX(i ? (i < 4 ? h[0] : m.x) + (rnd() - 0.5) * 2 * R + d * (fw ? R * 0.5 : 0) : h[0], 1.4), z = inZ(i ? (i < 4 ? h[1] : m.z) + (rnd() - 0.5) * 2 * R : h[1], 1), D = Math.hypot(x - o.x, z - o.z); if (D < 0.12 * L) continue; g.near(g.opp(t), x, z); const s = Math.min(2.4, g.lane(o, x, z)) * 0.55 + Math.min(5, g.nd) * 0.22 + g.up(t, x) * 0.7 / HL - Math.hypot(x - h[0], z - h[1]) / HL * 0.8 - Math.hypot(x - m.x, z - m.z) / HL * 0.4; if (s > bs) { bs = s; bx = x; bz = z; } }
    if (m.T && m.T.free && g.time < m.T.free && !m.T.track) { return; } m.T = { x: bx, z: bz, fast: Math.hypot(bx - m.x, bz - m.z) > 0.12 * L, free: g.time + 0.5 + rnd() * 0.5 }; return;
  }
  const o = b.owner; if (!o) { m.T = lone && g.rule.n > 1 && last(g, m, null) ? { x: guard(g, t, b)[0], z: guard(g, t, b)[1], fast: true } : { x: h[0], z: h[1], fast: true }; return; }
  // defending: one goes to the ball, the last one looks after the goal, everybody else takes a man
  let P = null, bs = 1e9; const user = t === 0 && g.human; for (const q of S) { if (q.off || q.gk || (user && q === g.me)) continue; const dd = q.dist(o.x + o.vx * 0.25, o.z + o.vz * 0.25) + (g.up(t, q.x) > g.up(t, o.x) + 0.6 ? 0.07 * L : 0); if (dd < bs) { bs = dd; P = q; } }
  const meNear = user && g.me && g.me.dist(o.x, o.z) < g.lvl([2.5, 3.5, 5, 6]), reach = (t === 1 ? g.lvl([0.6, 0.8, 0.95, 1.1]) : 1) * L * (g.rule.n > 3 ? 0.42 : 0.8) * (g.up(t, o.x) < 0 ? 1.7 : 1);
  if (g.rule.n === 1) return void (m.T = { k: 'guard' });
  if (P === m && bs < reach && (!user || g.press2 || !meNear)) return void (m.T = { k: 'press' });
  if (lone && last(g, m, P)) { const p = guard(g, t, o); return void (m.T = { x: p[0], z: p[1], fast: true }); }
  let best = null, s0 = 1e9; for (const q of g.opp(t)) { if (q.off || q.gk || q === o) continue; if (q.mark && q.mark !== m && !q.mark.off && q.mark.T && q.mark.T.track === q) continue; const s = m.dist(q.x, q.z) + (g.up(t, q.x) < 0 ? -0.05 * L : 0); if (s < s0) { s0 = s; best = q; } }
  if (best && s0 < 0.36 * L) { best.mark = m; return void (m.T = { track: best, gap: g.up(t, o.x) < -HL * 0.2 ? 0.9 : 1.5 }); } m.T = { x: h[0], z: h[1], fast: m.dist(h[0], h[1]) > 0.1 * L };
}
/** is he the one nearest his own goal, not counting p who is busy with the ball */
const last = (g, m, p) => { const gx = g.goalOf(m.team), a = Math.abs(gx - m.x); for (const q of g.side[m.team]) if (q !== m && q !== p && !q.off && !q.gk && !(g.human && q === g.me) && Math.abs(gx - q.x) < a) return false; return m !== p; };

/** the piece of the goal with the clearest road to it: [z, how clear] */
export function gap(g, m) { const gx = -g.goalOf(m.team), hw = GOAL.w / 2; let bz = 0, bl = -9; for (const k of [0, -0.62, 0.62]) { const l = g.lane(m, gx, k * hw) - Math.abs(k) * 0.12; if (l > bl) { bl = l; bz = k * hw; } } return [bz, bl]; }

/** the one with the ball, when the machine has it */
export function withBall(g, m, dt) {
  const t = m.team, d = g.dir[t], gx = -g.goalOf(t), dg = Math.hypot(gx - m.x, m.z), u = g.up(t, m.x), D = g.human && t === 1 ? g.diff : 2, n = g.rule.n, lone = !g.rule.keeper; g.near(g.opp(t), m.x, m.z); const pr = g.nd; m.dec -= dt;
  let vx = gx - m.x, vz = -m.z * (u > HL * 0.35 ? 1 : 0.3); const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; for (const o of g.opp(t)) { if (o.off) continue; const dx = m.x - o.x, dz = m.z - o.z, q = dx * dx + dz * dz; if (q < 16) { const k = 3.4 / (q + 1.1), s = dx * vx + dz * vz < 0 ? 1 : 0.3, side = Math.abs(dz) < 0.25 ? (m.veer ||= rnd() < 0.5 ? -1 : 1) * 0.6 : dz; vx += dx * k * 0.25 * s; vz += side * k * 0.75 * s; } }
  if (Math.abs(m.z) > HW - 1.4) vz -= Math.sign(m.z) * 1.1; if (Math.abs(m.x) > HL - 1.4 && dg > 2.4) vx -= Math.sign(m.x) * 1.3; const q = Math.hypot(vx, vz) || 1; m.wx = vx / q; m.wz = vz / q;
  let front = 99; for (const o of g.opp(t)) { if (o.off || o.gk) continue; const dx = o.x - m.x, dz = o.z - m.z, f = dx * m.wx + dz * m.wz, s = Math.abs(dx * m.wz - dz * m.wx); if (f > 0 && s < 1.6 && f < front) front = f; } m.sprint = front > 4 && m.en > 0.2; if (m.dec > 0 || m.busy()) return; m.dec = [0.5, 0.36, 0.24, 0.15][D] + rnd() * 0.14; m.veer = 0;
  const far = RANGE[n]; if (m.magic && dg < far * 1.5 && (!lone || u > 0.5) && rnd() < (dg < far ? 0.55 : 0.2)) return g.shoot(m, 1, rnd() < 0.5 ? -1 : 1);
  if (dg < far && (!lone || u > 0.5)) { const [z, cl] = gap(g, m), hw = GOAL.w / 2, close = 1 - dg / far, w = lone ? (cl > 1.05 ? n === 1 ? 0.05 + close * close * 0.8 : 0.16 + close * 0.6 : cl > 0.7 ? close * close * 0.5 : 0.01) : 0.04 + close * 0.62 + (cl > 0.7 ? 0.2 : -0.12) + (pr < 1.3 ? 0.1 : 0) + (m.st.sho - 74) * 0.006; if (rnd() < w - [0.16, 0.08, 0, -0.04][D]) { const k = g.opp(t).find((o) => o.gk && !o.off), tz = k ? (k.z > m.z * 0.1 ? -1 : 1) * (hw - 0.4 - rnd() * 0.3) * (rnd() < 0.75 ? 1 : -1) : z + (rnd() - 0.5) * hw * 0.4; return g.shoot(m, clamp(0.3 + dg / 60 + rnd() * 0.15, 0.25, 0.7), 0, { tz, ty: GOAL.h * (rnd() < 0.6 ? 0.18 + rnd() * 0.2 : 0.5 + rnd() * 0.25), fin: rnd() < 0.25 }); } }
  if (front < 2.3 && front > 0.7 && m.p.skill > 1 && g.time - (m.lastTrick || -9) > (n === 1 ? 3 : 2) && rnd() < 0.12 + m.p.skill * 0.05 * (D * 0.3 + 0.35)) { const L_ = ANY.map((k) => MOVE_BY_ID[k]).filter((v) => v && v.stars <= m.p.skill), mv = L_[rnd() * L_.length | 0]; if (mv) return (m.lastTrick = g.time), m.begin(mv, rnd() < 0.5 ? 1 : -1); }
  if (n === 1) return; let best = null, bs = -9; const deep = u < -HL * 0.45; for (const c of g.side[t]) { if (c === m || c.off) continue; const dd = m.dist(c.x, c.z); if (dd < 2.6 || dd > 0.62 * L) continue; const an = Math.abs(diff(m.face, Math.atan2(c.z - m.z, c.x - m.x))); if (an > 2.3) continue; const ln = g.lane(m, c.x, c.z); if (ln < 0.55) continue; g.near(g.opp(t), c.x, c.z); const s = (g.up(t, c.x) - u) / L * 2.2 * (deep ? 0.6 : 1) + Math.min(2.2, ln) * 0.2 + Math.min(4, g.nd) * 0.13 - an * 0.15 - (c.gk ? 0.8 : 0) + rnd() * 0.3; if (s > bs) { bs = s; best = c; } }
  const need = (pr < 1.9 ? 0.42 : 0.8) + (front > 6 ? 0.35 : 0) - (g.time - m.gotT) * 0.12; if (best && (bs > need || (pr < 1.1 && rnd() < 0.45))) { const run = g.up(t, best.x) > u && g.up(t, best.x) < HL * 0.5 && rnd() < 0.25; return run ? g.through(m, 0, 0.3, best) : g.pass(m, 0, 0.4, best); }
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
