// The manager's board, one for each team. It sees the ball a moment late, like people do, and keeps the shape: how high the line stands, how long and how wide
// the team is, who goes to the ball, who covers him, who marks whom, who comes short, who runs behind. The men read it in brain.js and small.js.
import { L, W, HL, HW, GOAL, BOX } from './pitch.js';
import { LINE } from '../data/formations.js';
const rnd = Math.random, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot, TAU = Math.PI * 2, turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

/** how a manager wants it. width: how wide with the ball. high: where the line may stand when they build up (metres from halfway). press: how far out they go to meet the ball.
 *  gegen: seconds they hunt after losing it. keep: what holding the ball is worth. risk: how they like a long ball. tempo: how fast they carry it. over: how often a full back goes past his winger */
export const STYLE = {
  wide: { width: 1.06, high: 0, press: 26, gegen: 3, keep: 0.02, risk: 1.0, tempo: 1.0, over: 0.9 }, direct: { width: 1.0, high: -4, press: 24, gegen: 2.4, keep: 0.015, risk: 1.5, tempo: 1.18, over: 0.45 },
  patient: { width: 1.02, high: 1, press: 23, gegen: 3.2, keep: 0.026, risk: 0.75, tempo: 0.88, over: 0.6 }, press: { width: 0.98, high: 6, press: 36, gegen: 6, keep: 0.018, risk: 1.05, tempo: 1.12, over: 0.6 }, deep: { width: 0.94, high: -13, press: 15, gegen: 0.8, keep: 0.013, risk: 1.4, tempo: 1.05, over: 0.3 },
};
/** the levels. Nobody runs faster at a higher one: he sees sooner, thinks quicker, picks better and stands closer.
 *  lag: how old what he sees is. noise: how far off his judgement is. dec: how long he needs to make up his mind. bite: how ready he is to put a foot in. err: how clean his feet are. gap: how tight he marks */
export const WITS = [
  { lag: 0.46, noise: 0.85, dec: 0.5, bite: 0.42, err: 1.7, gap: 1.75, brave: 0.35 }, { lag: 0.38, noise: 0.62, dec: 0.32, bite: 0.64, err: 1.42, gap: 1.55, brave: 0.7 },
  { lag: 0.26, noise: 0.34, dec: 0.17, bite: 1.0, err: 1.12, gap: 1.2, brave: 1 }, { lag: 0.13, noise: 0.14, dec: 0.05, bite: 1.45, err: 0.96, gap: 1.0, brave: 1.15 },
];
const EVEN = { lag: 0.2, noise: 0.24, dec: 0.12, bite: 1.1, err: 1.0, gap: 1.05, brave: 1 };

/** what a place on the grass is worth: nearly nothing at home, a lot in front of their goal. A goal is 1 */
export function worth(g, t, x, z) { const S = g.S, u = g.up(t, x), d = hyp(HL - u, z * 1.15) / S, q = d * d; return 0.007 + 0.011 * (u + HL) / HL + 0.065 * Math.exp(-q / 900) + 0.2 * Math.exp(-q / 150); }
/** the chance that a shot from here goes in: how much of the goal he sees, how far it is, who stands in the way and who breathes down his neck */
export function chance(g, m, x = m.x, z = m.z) {
  const S = g.S, t = m.team, du = Math.max(0.4, HL - g.up(t, x)), hw = GOAL.w / 2, ang = Math.atan2(hw - z, du) + Math.atan2(hw + z, du), d = hyp(du, z); let q = -3.35 + 4.2 * ang - 0.05 * d / S, near = 9; const gx = -g.goalOf(t), ux = (gx - x) / d, uz = -z / d;
  for (const o of g.opp(t)) { if (o.off || o.gk) continue; const dx = o.x - x, dz = o.z - z, f = dx * ux + dz * uz, s = Math.abs(dx * uz - dz * ux), r = hyp(dx, dz); if (r < near) near = r; if (f > 0.3 * S && f < d && s < 0.75 + (d - f) / d * hw * 0.42) q -= s < 0.6 ? 0.95 : 0.4; } if (near < 1.4 * Math.sqrt(S)) q -= 0.4; const b = Math.abs(turn(m.face, Math.atan2(-z, gx - x))); if (b > 1.2) q -= (b - 1.2) * 0.7; return 1 / (1 + Math.exp(-q));
}
/** how sure a ball along the grass from him to that place is: everybody who could step into its way is timed against it. B.late: how long after the ball the closest one gets there */
export function sure(g, m, x, z, q) {
  const dx = x - m.x, dz = z - m.z, D = hyp(dx, dz) || 1, ux = dx / D, uz = dz / D, S = g.S, v1 = g.small ? 6.4 : 8.2, a = 0.43, v0 = v1 + a * D, T = Math.log(v0 / v1) / a + 0.12; let late = 3, second = 3;
  for (const o of g.opp(m.team)) { if (o.off) continue; const ox = o.x + o.vx * 0.22 - m.x, oz = o.z + o.vz * 0.22 - m.z, f = ox * ux + oz * uz, s = Math.abs(ox * uz - oz * ux); if (f < -1 || s > 16 * S + 3 || (f < 1.3 && s < 1.5 && D > 4)) { if (f < 1.3 && f > 0 && s < 0.45) late = Math.min(late, 0); continue; } let w = 3; for (let k = 0; k < 3; k++) { const p = clamp(f + k * 3.4 * S, 0.8, D), dd = hyp(ox - ux * p, oz - uz * p), tb = Math.log(v0 / (v0 - a * p)) / a + 0.12, to = 0.16 + Math.max(0, dd - 0.95) / (o.top * 0.92); if (to - tb < w) w = to - tb; } if (w < late) { second = late; late = w; } else if (w < second) second = w; }
  /* fitted to some seven thousand passes: a man who only just gets there mostly does not */ const b0 = g.small ? 0.05 : 0.15; let P = b0 + (0.98 - b0) / (1 + Math.exp(-(late + (g.small ? 0.34 : 0.42)) * 10)); /* on a short pitch somebody is always near */ if (second < 0.2) P *= 1 - 0.25 * Math.min(1, (0.2 - second) / 0.6); if (q) { const tq = Math.max(0, hyp(x - q.x - q.vx * 0.25, z - q.z - q.vz * 0.25) - 1.1) / (q.top * 0.94); if (tq > T) P *= Math.exp(-(tq - T) * 2.2); } sure.T = T; sure.late = late; return P;
}
/** the same for a ball through the air: only where it comes down counts */
export function sureHigh(g, m, x, z, q) {
  const D = hyp(x - m.x, z - m.z), T = 0.85 + D * 0.026, tq = Math.max(0, hyp(x - q.x - q.vx * 0.25, z - q.z - q.vz * 0.25) - 1) / (q.top * 0.94); let late = 3; for (const o of g.opp(m.team)) { if (o.off) continue; const to = 0.2 + Math.max(0, hyp(o.x + o.vx * 0.25 - x, o.z + o.vz * 0.25 - z) - 1) / (o.top * 0.92); if (to < late) late = to; } const w = late - Math.max(T * 0.9, tq); sureHigh.T = T; return (0.93 / (1 + Math.exp(-(w + 0.08) * 4.6))) * (tq > T + 0.25 ? 0.5 : 1);
}

const SEEN = 44;
export class Board {
  constructor(g, t) {
    this.g = g; this.t = t; this.st = STYLE[g.teams[t].style] || STYLE.patient; const lv = g.levels ? g.levels[t] : g.human && t === 1 ? g.diff : -1; this.wit = lv < 0 ? EVEN : WITS[lv]; this.line = -18; this.lv = 0; this.front = 12; this.cz = 0; this.wd = 1; this.tick0 = rnd() * 0.12; this.hot = 0; this.press = this.cover = this.trap = null; this.tag = new Map(); this.runs = []; this.lastRun = -9; this.counter = 0; this.H = Array.from({ length: SEEN }, () => ({ t: -9, x: 0, z: 0, vx: 0, vz: 0, o: null, to: null })); this.hi = 0; this.s = this.H[0]; this.ours = false; this.box = null;
  }
  /** a restart: nobody walks to his place, it is where the ball says it should be */
  /** another level, in the middle of a match */
  wise(lv) { this.wit = lv < 0 ? EVEN : WITS[lv]; }
  snap(x, z, ours) { const s = { t: 0, x, z, vx: 0, vz: 0, o: null, to: null }; this.s = s; for (const h of this.H) Object.assign(h, s, { t: -9 }); this.ours = ours; this.press = this.cover = this.trap = null; this.runs.length = 0; this.tag.clear(); this.hot = 0; this.counter = 0; this.box = null; for (const m of this.g.side[this.t]) { m.mk = null; m.go = null; m.rest = 0; } this.shape(9); }
  tick(dt) {
    const g = this.g, b = g.ball, h = this.H[this.hi = (this.hi + 1) % SEEN]; h.t = g.time; h.x = b.x; h.z = b.z; h.vx = b.owner ? b.owner.vx : b.vx; h.vz = b.owner ? b.owner.vz : b.vz; h.o = b.owner; h.to = b.to && b.to.man;
    let s = h; for (let i = 1; i < SEEN; i++) { const q = this.H[(this.hi - i + SEEN) % SEEN]; if (q.t < 0 || g.time - q.t > this.wit.lag) break; s = q; } this.s = s; const o = s.o || s.to, was = this.ours; this.ours = o ? o.team === this.t : g.lastPoss === this.t; if (was !== this.ours) this.turned(); this.hot -= dt; this.counter -= dt; this.shape(dt);
    if ((this.tick0 -= dt) < 0) { this.tick0 = 0.11; if (this.ours) this.going(); else this.stopping(); }
  }
  /** the ball changed hands */
  turned() {
    const g = this.g, t = this.t, bu = g.up(t, this.s.x); this.tag.clear(); this.runs.length = 0; this.box = null; for (const m of g.side[t]) { m.mk = null; m.go = null; } this.press = this.cover = this.trap = null;
    if (!this.ours) { this.hot = Math.max(this.hot, this.st.gegen * (bu > -15 * g.S ? 1 : 0.5)); this.counter = 0; return; }
    let back = 0; for (const o of g.opp(t)) if (!o.off && !o.gk && g.up(t, o.x) > bu + 1) back++; this.counter = back <= Math.max(1, Math.round(g.n * 0.5)) && bu < 22 * g.S ? 6.5 : 0; // few of them behind the ball: go
  }
  /** something to pounce on: a bad touch, a ball played back, a man with his face to his own goal */
  smell(sec) { this.hot = Math.max(this.hot, sec); }

  /** the block. Everything here is eased, so eleven men move as one */
  shape(dt) {
    const g = this.g, t = this.t, S = g.S * (g.small ? 1.32 : 1), s = this.s, st = this.st, o = s.o, held = o && o.hold && o.team !== t, bu = held ? Math.min(g.up(t, s.x), HL - (g.small ? 26 : 34) * S) : g.up(t, s.x); let line, front, cz, wd; // a short pitch is played with more air between them than its size says
    if (this.ours) { const dp = 25 * S; line = clamp(bu - dp + (this.counter > 0 ? -3 : 2) * S, -HL + 13 * S, Math.min(6 * S, st.high * S + 10 * S)); front = Math.min(HL - 7 * S, Math.max(g.offLine(t) - 0.6 * S, bu + 14 * S, -4 * S), bu + 40 * S); cz = s.z * 0.12; wd = st.width; }
    else {
      const facing = o ? Math.cos(turn(o.face, g.dir[t] > 0 ? Math.PI : 0)) : 0; let room = 9; if (o) { g.near(g.side[t], o.x, o.z); room = g.nd / S; } const time = o && facing > 0.35 && room > 4.5 ? 1 : 0, back = !o || facing < -0.2 || room < 2 ? 1 : 0;
      line = bu - (15.5 + time * 5 - back * 2.5) * S; line = Math.min(line, st.high * S); const floor = bu < -HL + 19 * S ? -HL + clamp((bu + HL) / S - 5, 4.5, 12) * S : -HL + 14 * S; line = Math.max(line, floor); front = clamp(bu + 3 * S, line + 19 * S, line + (this.hot > 0 ? 36 : 29) * S); cz = s.z * (g.small ? 0.34 : 0.46); wd = g.small ? 0.84 : 0.68;
    }
    const v = clamp((line - this.line) * 2.6, -6.4, 4.3); this.lv += clamp(v - this.lv, -14 * dt, 11 * dt); if (dt > 1) { this.line = line; this.lv = 0; this.front = front; this.cz = cz; this.wd = wd; return; } this.line += this.lv * dt; const e = 1 - Math.exp(-dt * 2.2); this.front += (front - this.front) * e; this.cz += (cz - this.cz) * e; this.wd += (wd - this.wd) * (1 - Math.exp(-dt * 1.5));
  }
  /** his place in the block now: metres up the pitch, metres across */
  zone(m) {
    const g = this.g, S = g.S, s = m.slot, ln = LINE[s.pos], d = g.dir[this.t], side = Math.sign(s.y - 0.5) * d, wide = Math.abs(s.y - 0.5) > 0.28; let r = clamp((s.x - 0.17) / 0.59, 0, 1), u, z = (s.y - 0.5) * d * W * 0.94 * this.wd + this.cz; const bu = g.up(this.t, this.s.x), near = Math.sign(this.s.z || 1) === side;
    if (g.n < 5) { u = (s.x - 0.5) * L * 0.82 + bu * (this.ours ? 0.46 : 0.46) + (this.ours ? 0.05 : -0.05) * L; if (!this.ours && ln >= 3) u = Math.min(u, HL * 0.35); z = (s.y - 0.5) * d * HW * 1.7 * (this.ours ? 1.05 : 0.8) + this.s.z * (this.ours ? 0.1 : 0.3); }
    else if (this.ours) {
      if (ln === 1) { u = this.line + (wide ? (near ? 13 : 6) * (0.6 + this.st.over * 0.5) * S : 0); if (wide && !near) z *= 0.8; if (this.counter > 0 && wide) u = this.line + 5 * S; }
      else if (ln === 2) { u = this.line + (this.front - this.line) * (0.12 + r * 0.92); const hold = s.pos === 'CDM'; u = hold ? Math.min(u, bu - 6 * S) : clamp(u, bu - 9 * S, bu + 16 * S); if (wide) u = Math.max(u, bu + 2 * S); if (hold) z *= 0.75; }
      else u = ln === 3 ? this.front - (s.pos === 'CAM' ? 9 : 1.5) * S : this.front;
      u = Math.min(u, g.offLine(this.t) - 0.4 * S);
    } else {
      if (ln === 1) u = this.line + (wide && near && Math.abs(this.s.z) > HW * 0.55 ? 1.6 : 0) * S; else { const wing = s.pos === 'LW' || s.pos === 'RW'; if (wing) r = 0.6; u = this.line + (this.front - this.line) * (0.1 + r * 0.86); if (ln === 2 || wing) u = Math.min(u, Math.max(this.line + 7 * S, bu + 4 * S)); }
    }
    return [clamp(u, -HL + 2.5 * S, HL - 3 * S), clamp(z, -HW + 1.8 * S, HW - 1.8 * S)];
  }

  // ---- they have it ---------------------------------------------------------------------------------------------------------
  stopping() {
    const g = this.g, t = this.t, S = g.S, s = this.s, d = g.dir[t], o = s.o && s.o.team !== t ? s.o : s.to && s.to.team !== t ? s.to : null, bu = g.up(t, s.x), user = t === 0 && g.human ? g.me : null, M = g.side[t].filter((m) => !m.off && !m.gk && m !== user), own = g.goalOf(t); for (const m of M) m.mk = null;
    if (o && s.o) { // the signals to go: he looks at his own goal, he is stuck on the line, he has only just got it
      const f = Math.cos(turn(o.face, d > 0 ? Math.PI : 0)); if (f < -0.3 && bu > -HL * 0.75) this.smell(0.5); if (Math.abs(s.z) > HW - 5 * S && f < 0.5) this.smell(0.5); if (o.gk && this.st.press > 25) this.smell(0.4); }
    const bx = s.x + clamp(s.vx, -8, 8) * 0.32, bz = s.z + clamp(s.vz, -8, 8) * 0.32, was = this.press, wasC = this.cover; let P = null, ps = 1e9;
    for (const m of M) { const mu = g.up(t, m.x); let c = m.dist(bx, bz) + (mu > bu + 1.2 * S ? 5 * S : 0) + (m.busy() ? 3 * S : 0); if (LINE[m.slot.pos] === 1 && Math.abs(m.slot.y - 0.5) < 0.28 && bu > this.line + 12 * S) c += 5 * S; if (m === was) c -= 2.4 * S; if (c < ps) { ps = c; P = m; } }
    const deep = bu < -HL * 0.24, reach = (deep ? 34 : this.st.press + (this.hot > 0 ? 12 : 0)) * S * (g.n < 7 ? 1.7 : 1) * (0.7 + 0.3 * this.wit.brave), near = user && user.dist(s.x, s.z) < (g.lvl([3, 4, 6, 7]) + 1) * S; this.go = P && ps < reach && !(o && o.hold) && (g.n < 5 || bu < HL - 20 * S || this.st.press > 25 || this.hot > 0); this.press = this.go && (!near || g.press2) ? P : null;
    // the second one stands behind him, on the side of the goal
    const gx = own - s.x, gz = -s.z, gl = hyp(gx, gz) || 1, ck = Math.min(gl * 0.6, g.small ? 8.5 * S + 1.2 : 6), cx = s.x + gx / gl * ck, cz = s.z + gz / gl * ck; let C = null, cs = 1e9; if (g.n > 3) for (const m of M) { if (m === this.press) continue; let c = m.dist(cx, cz) + (g.up(t, m.x) > bu ? 6 * S : 0) + (LINE[m.slot.pos] === 1 && !deep ? 6 * S : 0) - (m === wasC ? 2.5 * S : 0); if (c < cs) { cs = c; C = m; } } this.cover = this.go && cs < 16 * S ? C : null;
    // when it smells good a third one shuts the way back
    this.trap = null; if (this.hot > 0 && g.n > 5 && this.press) { let T = null, ts = 1e9; const tx = s.x + d * 6.5 * S, tz = s.z * 0.8; for (const m of M) { if (m === this.press || m === this.cover || LINE[m.slot.pos] < 2) continue; const c = m.dist(tx, tz); if (c < ts) { ts = c; T = m; } } if (ts < 17 * S) this.trap = T; }
    // everybody else takes whoever stands in his part of the pitch, the most dangerous ones first
    const X = g.opp(t).filter((q) => !q.off && !q.gk && q !== o && g.up(t, q.x) < (o && o.hold ? HL - 30 * S : bu + (g.small ? HL : 13))).map((q) => [q, worth(g, 1 - t, q.x, q.z) + (this.run(q) ? 0.08 : 0) - q.dist(s.x, s.z) * 0.0006 / S]).sort((a, b) => b[1] - a[1]), left = M.filter((m) => m !== this.press && m !== this.cover && m !== this.trap);
    for (const [q] of X) { let B = null, bs = (g.small ? 0.42 * L : 13.5); for (const m of left) { if (m.mk) continue; const ln = LINE[m.slot.pos], h = this.zone(m), hx = h[0] * d, hz = h[1], c = hyp(hx - q.x, hz - q.z) * 0.62 + m.dist(q.x, q.z) * 0.45 - (m.was === q ? 3 * S : 0) + (ln >= 3 && !g.small ? 4 : 0) + (ln === 1 && g.up(t, q.x) > this.line + 13 * S ? 6 * S : 0); if (c < bs) { bs = c; B = m; } } if (B) B.mk = q; } for (const m of M) m.was = m.mk;
  }
  /** is he on his way in behind */
  run(q) { const t = this.t, g = this.g, v = -q.vx * g.dir[t]; return v > 3.4 && g.up(t, q.x) - v * 0.7 < this.line + 2.5 * g.S; }

  // ---- we have it -----------------------------------------------------------------------------------------------------------
  going() {
    const g = this.g, t = this.t, S = g.S, d = g.dir[t], b = g.ball, o = b.owner && b.owner.team === t ? b.owner : b.to && b.to.man.team === t ? b.to.man : null; if (!o) return; const ox = b.owner ? o.x : b.to.x, oz = b.owner ? o.z : b.to.z, ou = g.up(t, ox), user = t === 0 && g.human ? g.me : null, M = g.side[t].filter((m) => !m.off && !m.gk && m !== o && m !== user);
    // two safe ones and a brave one: somebody behind him, somebody beside him, somebody between their lines
    const inn = -Math.sign(oz || 1), old = this.tag; this.tag = new Map(); if (g.n > 2) { const W_ = o.gk ? [['back', 11, HW * 0.62 - oz], ['side', 11, -HW * 0.62 - oz], ['up', 24, -oz * 0.5]].slice(0, g.n < 5 ? 1 : 3) : [['back', -9, inn * 5], ['side', 1, inn * 12], ['up', 12, Math.abs(oz) > HW * 0.5 ? inn * 7 : (Math.sin(g.time * 0.7 + t) > 0 ? 7 : -7)], ['line', 6, -inn * 10]].slice(0, g.n < 5 ? 1 : g.n < 7 ? 2 : 4); for (const [k, du, dz] of W_) { const x = clamp(ou + du * S, -HL + 3 * S, g.offLine(t) - 0.5) * d, z = clamp(oz + dz * S, -HW + 2 * S, HW - 2 * S); if (k === 'line' && Math.abs(oz) > HW - 9 * S) continue; let B = null, bs = 15 * S; for (const m of M) { if (this.tag.has(m) || m.go || (this.box && this.box.has(m))) continue; const h = this.zone(m), ln = LINE[m.slot.pos]; let c = m.dist(x, z) * 0.7 + hyp(h[0] * d - x, h[1] - z) * 0.55 - (old.get(m)?.k === k ? 3 * S : 0) + (k === 'up' && ln === 1 ? 6 * S : 0) + (k === 'back' && ln >= 3 ? 5 * S : 0) + (k === 'side' && ln === 4 ? 4 * S : 0); if (c < bs) { bs = c; B = m; } } if (B) this.tag.set(B, { k, x, z }); } }
    this.fill(o, ox, oz, ou, M); if (b.owner) this.call(o, M, ou);
  }
  /** the ball is out wide or deep: near post, far post, the spot, the edge */
  fill(o, ox, oz, ou, M) {
    const g = this.g, t = this.t, S = g.S, d = g.dir[t]; if (g.n < 5 || ou < HL - 27 * S || (Math.abs(oz) < 9 * S && ou < HL - 20 * S)) { this.box = null; return; } const s = Math.sign(oz || 1), wide = Math.abs(oz) > 9 * S, lim = Math.max(ou, g.offLine(t)) - 0.4, cue = ou > HL - 19 * S, C = M.filter((m) => LINE[m.slot.pos] >= 3 || (LINE[m.slot.pos] === 2 && m.slot.pos !== 'CDM'));
    const P = [['near', 5.5, s * (wide ? 3 : 6)], ['spot', 10.5, -s * 0.5], ['far', 6.5, -s * 5.5], ['cut', 15, s * (wide ? 7 : 11)], ['edge', 20, -s * 5]].slice(0, g.n > 5 ? 5 : 2), old = this.box || new Map(), N = new Map(); for (const [k, du, z] of P) { const u = Math.min(HL - (du + (cue || k === 'edge' ? 0 : 3.5)) * S, k === 'edge' || k === 'cut' ? 99 : lim); let B = null, bs = 1e9; for (const m of C) { if (N.has(m)) continue; const c = m.dist(u * d, z * S) - (old.get(m)?.k === k ? 3.5 * S : 0) + (LINE[m.slot.pos] === 2 && du < 12 ? 4 * S : 0) + (LINE[m.slot.pos] === 4 && du > 12 ? 5 * S : 0) + (m.go ? 4 : 0); if (c < bs) { bs = c; B = m; } } if (B && bs < 32 * S) N.set(B, { k, x: u * d, z: z * S, cue }); } this.box = N;
  }
  /** who goes. Only when the man on the ball can lift his head, and never two into the same hole */
  call(o, M, ou) {
    const g = this.g, t = this.t, S = g.S, d = g.dir[t], hot = this.counter > 0; for (const m of M) if (m.go && (m.go.t < g.time || (m.go.k !== 'over' && g.time - m.go.at > 0.9 && g.up(t, m.x) > g.offLine(t) + 0.3))) { m.go = null; m.rest = g.time + (hot ? 0.7 : 1.8 + rnd() * 1.4); }
    if (g.n < 3 || o.gk || Math.cos(turn(o.face, d > 0 ? 0 : Math.PI)) < 0.1 || g.time - o.gotT < 0.16 || g.time - this.lastRun < (hot ? 0.35 : 0.8)) return; g.near(g.opp(t), o.x, o.z); if (g.nd < 1.3 * S) return; const on = M.filter((m) => m.go); if (on.length >= (hot ? 3 : g.n < 7 ? 1 : 2)) return;
    const off = g.offLine(t), space = HL - off; let B = null, bs = 0.32 - (hot ? 0.15 : 0), R = null;
    for (const m of M) {
      if (m.go || g.time < (m.rest || 0) || m.busy()) continue; const ln = LINE[m.slot.pos], mu = g.up(t, m.x), D = m.dist(o.x, o.z); if (D > 42 * S || D < 5 * S) continue; const wide = Math.abs(m.slot.y - 0.5) > 0.28;
      if (ln === 1 && wide && !g.small) { // past his winger on the outside
        if (Math.sign(m.z) === Math.sign(o.z) && Math.abs(o.z) > HW * 0.42 && ou > -12 && ou < HL - 14 && mu > ou - 20 && mu < ou + 4 && rnd() < this.st.over * 0.35 && !hot) { const u = Math.min(HL - 9, ou + 14), z = Math.sign(o.z) * (HW - 3), q = 0.34 + rnd() * 0.3; if (q > bs) { bs = q; B = m; R = { k: 'over', x: u * d, z, sec: 2.6 }; } } continue; }
      if (ln < 2 || (ln === 2 && (m.slot.pos === 'CDM' || rnd() < (hot ? 0.5 : 0.72))) || space < 11 * S || mu < off - (hot ? 40 : 21) * S || ou < -HL * 0.7) continue;
      const u = Math.min(HL - 7 * S, Math.max(off, mu) + (9 + rnd() * 5) * S); for (const z of [m.z * 0.86, m.z * 0.45, m.z + (m.z > o.z ? -6 : 6) * S]) { if (on.some((q) => Math.abs(q.go.z - z) < 8 * S)) continue; const x = u * d; let r = 99; for (const q of g.opp(t)) { if (q.off || q.gk) continue; const e = q.dist(x, z); if (e < r) r = e; } const me = hyp(x - m.x, z - m.z), q = (r - me * 0.72) / (9 * S) * 0.3 + worth(g, t, x, z) * 2.2 + (ln === 4 ? 0.12 : ln === 3 ? 0.1 : 0) + (m.st.pac - 74) * 0.005 + rnd() * 0.2 - Math.max(0, D - 30 * S) * 0.01; if (q > bs) { bs = q; B = m; R = { k: 'behind', x, z: clamp(z, -HW + 3 * S, HW - 3 * S), sec: 1.7 + rnd() * 0.5 }; } }
    }
    if (B) { this.lastRun = g.time; B.go = { ...R, at: g.time, t: g.time + R.sec }; }
  }
}
export { turn };
