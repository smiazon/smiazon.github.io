// Skill move library. Directions are relative to the dribbler's facing: F (forward), B (back), L, R.
// u = normalised time 0..1, s = side (+1 right, -1 left).
// ball(u,s) -> [forward, up, right] offset in the player's current frame.
// spd(u,s) -> [forward, right] m/s in the START frame. turn = exit yaw change (radians, + = right).
const ease = (u) => u * u * (3 - 2 * u);
const bump = (u, a = 0, b = 1) => (u <= a || u >= b ? 0 : Math.sin(((u - a) / (b - a)) * Math.PI));
function leg(P, s, hip, knee = 0, abd = 0) {
  if (s > 0) { P.hipR = hip; P.kneeR = knee; P.hipRs = abd; } else { P.hipL = hip; P.kneeL = knee; P.hipLs = abd; }
}
function plant(P, s) { // standing leg straight-ish
  if (s > 0) { P.hipR = 0.05; P.kneeR = 0.2; } else { P.hipL = 0.05; P.kneeL = 0.2; }
}

export const MOVES = [
  {
    id: 'feint', name: 'Body feint', stars: 1, input: 'Flick R', seq: ['R'], flick: true, mirror: true, dur: 0.42,
    spd: (u, s) => (u < 0.5 ? [3.5, s * 1.8] : [6.2, -s * 3.4]), turn: (s) => -s * 0.45,
    ball: (u, s) => [0.42, 0.11, s * 0.08 * bump(u, 0, 0.6)],
    pose: (u, s, P) => { P.roll = s * 0.38 * bump(u, 0, 0.7); P.spine += 0.15; leg(P, s, 0.3 * bump(u, 0, 0.5), 0.4, 0.3 * bump(u, 0, 0.5)); },
    fool: 0.3, window: [0.15, 0.6],
  },
  {
    id: 'dragback', name: 'Drag-back', stars: 1, input: 'Hold Space, Flick B', seq: ['B'], mod: true, flick: true, dur: 0.55,
    spd: (u) => [u < 0.5 ? -1.2 : -3.2, 0], turn: () => Math.PI, turnCurve: (u) => ease(Math.min(1, Math.max(0, (u - 0.35) / 0.65))),
    ball: (u) => (u < 0.45 ? [0.42 - u * 0.4, 0.11, 0.08] : [0.32 + (u - 0.45) * 0.2, 0.11, 0.05]),
    pose: (u, s, P) => { if (u < 0.5) { leg(P, 1, 0.55 - u * 0.8, 0.25); P.footR = -0.5; } P.spine -= 0.1; },
    fool: 0.2, window: [0.2, 0.6],
  },
  {
    id: 'juggle', name: 'Ball juggle', stars: 1, input: 'Hold Space, Hold F', hold: 'F', mod: true, juggle: true, dur: 0.4,
    spd: () => [0, 0], turn: () => 0,
    ball: (u) => [0.38, 0.11 + 0.6 * ease(u), 0.05],
    pose: (u, s, P) => { leg(P, 1, 0.6 * bump(u), 0.6, 0); P.footR = 0.3; },
    fool: 0, window: [0, 0],
  },
  {
    id: 'volley', name: 'Juggle volley', stars: 1, input: 'While juggling: Shoot', special: 'volley', listOnly: true, dur: 0.3,
  },
  {
    id: 'stepover', name: 'Step-over', stars: 2, input: 'F → R', seq: ['F', 'R'], mirror: true, dur: 0.5,
    spd: (u, s) => (u < 0.5 ? [3, s * 0.8] : [6.6, -s * 2.6]), turn: (s) => -s * 0.5,
    ball: () => [0.42, 0.11, 0],
    pose: (u, s, P) => { const b = bump(u, 0, 0.6); leg(P, s, 0.65 * b, 0.9 * b, 0.55 * b); plant(P, -s); P.roll = s * 0.28 * b; },
    fool: 0.45, window: [0.25, 0.7],
  },
  {
    id: 'revstepover', name: 'Reverse step-over', stars: 2, input: 'R → F', seq: ['R', 'F'], mirror: true, dur: 0.5,
    spd: (u, s) => (u < 0.5 ? [3, -s * 0.8] : [6.6, s * 2.6]), turn: (s) => s * 0.5,
    ball: () => [0.42, 0.11, 0],
    pose: (u, s, P) => { const b = bump(u, 0, 0.6); leg(P, -s, 0.6 * b, 0.9 * b, 0.5 * b); plant(P, s); P.roll = -s * 0.28 * b; },
    fool: 0.45, window: [0.25, 0.7],
  },
  {
    id: 'ballroll', name: 'Ball roll', stars: 2, input: 'Hold R', hold: 'R', mirror: true, dur: 0.6,
    spd: (u, s) => [0.6, s * 3.2 * bump(u, 0, 1.1)], turn: () => 0,
    ball: (u, s) => [0.36, 0.11, s * (0.12 + 0.12 * Math.sin(u * Math.PI))],
    pose: (u, s, P) => { leg(P, s, 0.35, 0.55, 0.25); P.footR = s > 0 ? -0.4 : 0; P.footL = s < 0 ? -0.4 : 0; P.roll = s * 0.12; P.spine += 0.1; },
    fool: 0.25, window: [0.2, 0.8],
  },
  {
    id: 'shuffle', name: 'Quick shuffle', stars: 2, input: 'L → R', seq: ['L', 'R'], mirror: true, dur: 0.36,
    spd: (u, s) => [3.2, s * 5 * bump(u, 0, 1.2)], turn: (s) => s * 0.3,
    ball: (u, s) => [0.36, 0.11, s * (-0.12 + 0.3 * ease(u))],
    pose: (u, s, P) => { leg(P, -s, 0.3 * bump(u, 0, 0.5), 0.3, 0.4 * bump(u, 0, 0.5)); leg(P, s, 0.3 * bump(u, 0.4, 1), 0.3, -0.2 * bump(u, 0.4, 1)); P.roll = s * 0.25 * bump(u); },
    fool: 0.5, window: [0.1, 0.5],
  },
  {
    id: 'heel2heel', name: 'Heel-to-heel', stars: 3, input: 'F → B', seq: ['F', 'B'], dur: 0.46,
    spd: (u, s) => (u < 0.4 ? [2.5, 0] : [6.8, s * 2]), turn: (s) => s * 0.55,
    ball: (u, s) => (u < 0.4 ? [0.3 - u * 0.9, 0.11, 0.05 * s] : [-0.06 + (u - 0.4) * 1.6, 0.11, s * 0.3 * ease((u - 0.4) / 0.6)]),
    pose: (u, s, P) => { leg(P, 1, -0.5 * bump(u, 0, 0.45), 1.3 * bump(u, 0, 0.45)); leg(P, -1, -0.4 * bump(u, 0.3, 0.7), 1.2 * bump(u, 0.3, 0.7)); },
    fool: 0.45, window: [0.3, 0.75],
  },
  {
    id: 'roulette', name: 'Roulette', stars: 3, input: 'B → R → F', seq: ['B', 'R', 'F'], mirror: true, dur: 0.66,
    spd: (u, s) => [2.2 + 3 * u, s * 2.6 * bump(u, 0, 1)], turn: (s) => s * 0.85, spin: (u, s) => s * Math.PI * 2 * ease(u),
    ball: (u, s) => [0.32, 0.11, s * 0.08 * Math.sin(u * Math.PI * 2)],
    pose: (u, s, P) => { leg(P, 1, -0.2 * bump(u, 0, 0.5), 0.5 * bump(u, 0, 0.5)); leg(P, -1, -0.2 * bump(u, 0.5, 1), 0.5 * bump(u, 0.5, 1)); P.armLs = P.armRs = 0.7; P.spine += 0.12; },
    fool: 0.55, window: [0.15, 0.7],
  },
  {
    id: 'fakeshot', name: 'Fake shot', stars: 3, input: 'Shoot → Pass (quick)', special: 'fakeshot', dur: 0.5,
    spd: (u, s) => (u < 0.45 ? [1.5, 0] : [4.8, s * 3]), turn: (s) => s * 1.15,
    ball: (u, s) => (u < 0.45 ? [0.42, 0.11, 0] : [0.42, 0.11, s * 0.35 * ease((u - 0.45) / 0.55)]),
    pose: (u, s, P) => { leg(P, 1, u < 0.45 ? -0.9 * ease(u / 0.45) : -0.9 + 1.2 * ease((u - 0.45) / 0.55), u < 0.45 ? 1.4 * ease(u / 0.45) : 0.4, u > 0.45 ? 0.4 : 0); P.armL = 0.6 * bump(u); P.armLs = 0.6; P.spine -= 0.1 * bump(u); },
    fool: 0.65, window: [0.3, 0.75], gkFool: true,
  },
  {
    id: 'scoop', name: 'Scoop turn', stars: 3, input: 'B → B', seq: ['B', 'B'], dur: 0.55,
    spd: (u) => (u < 0.4 ? [-0.5, 0] : [-5.4, 0]), turn: () => Math.PI, turnCurve: (u) => ease(Math.min(1, u / 0.6)),
    ball: (u) => [0.36 + 0.15 * bump(u, 0.1, 0.6), 0.11 + 0.25 * bump(u, 0.15, 0.6), 0.05],
    pose: (u, s, P) => { leg(P, 1, 0.5 * bump(u, 0, 0.5), 0.3, 0.2); P.roll = -0.2 * bump(u); P.spine += 0.18; },
    fool: 0.35, window: [0.25, 0.7],
  },
  {
    id: 'heelchop', name: 'Heel chop', stars: 3, input: 'B → R', seq: ['B', 'R'], mirror: true, dur: 0.46,
    spd: (u, s) => (u < 0.35 ? [1, 0] : [3, s * 4.2]), turn: (s) => s * 1.55,
    ball: (u, s) => [0.38 - 0.25 * bump(u, 0.1, 0.6), 0.11, s * 0.15 * ease(u)],
    pose: (u, s, P) => { leg(P, -s, -0.4 * bump(u, 0, 0.6), 1.2 * bump(u, 0, 0.6), -0.5 * bump(u, 0, 0.6)); P.roll = s * 0.2 * bump(u); },
    fool: 0.42, window: [0.2, 0.7],
  },
  {
    id: 'rainbow', name: 'Rainbow flick', stars: 4, input: 'B → F → F', seq: ['B', 'F', 'F'], dur: 0.62,
    spd: (u) => [u < 0.3 ? 2.5 : 6.5, 0], turn: () => 0,
    ball: (u) => [0.25 - u * 0.8, 0.11 + u * 1.2, 0],
    release: { at: 0.32, vel: [6, 6.6, 0], nocatch: 0.75 },
    pose: (u, s, P) => { leg(P, 1, -0.6 * bump(u, 0.1, 0.5), 2.1 * bump(u, 0.05, 0.5)); P.footR = 0.8 * bump(u, 0.1, 0.5); P.spine += 0.2 * bump(u, 0, 0.5); P.armL = P.armR = 0.4 * bump(u, 0, 0.6); P.armLs = P.armRs = 0.6; },
    fool: 0.6, window: [0.25, 0.8], over: true,
  },
  {
    id: 'nutmeg', name: 'Nutmeg bridge', stars: 4, input: 'F → F', seq: ['F', 'F'], dur: 0.48,
    spd: (u, s) => [7.6, s * 1.6 * bump(u, 0.1, 0.9)], turn: () => 0,
    ball: () => [0.45, 0.11, 0],
    release: { at: 0.14, vel: [9.5, 0.2, 0], nocatch: 0.45 },
    pose: (u, s, P) => { leg(P, 1, 0.7 * bump(u, 0, 0.35), 0.3); P.spine += 0.15; },
    fool: 0.5, window: [0.1, 0.6], through: true,
  },
  {
    id: 'spinescape', name: 'Spin escape', stars: 4, input: 'Hold Space, Flick R', seq: ['R'], mod: true, flick: true, mirror: true, dur: 0.46,
    spd: (u, s) => [3.2, s * 4.2], turn: (s) => s * 1.57, spin: (u, s) => -s * Math.PI * 2 * ease(u),
    ball: (u, s) => [0.36, 0.11, s * 0.1 * bump(u)],
    pose: (u, s, P) => { leg(P, s, 0.3 * bump(u), 0.6, 0.3); P.armLs = P.armRs = 0.55; P.spine += 0.15; },
    fool: 0.5, window: [0.1, 0.7],
  },
  {
    id: 'pivot', name: 'Pivot spin', stars: 4, input: 'Hold Space, F → R', seq: ['F', 'R'], mod: true, mirror: true, dur: 0.6,
    spd: (u, s) => [2.6 + 2 * u, s * 3.6 * bump(u, 0.2, 1.2)], turn: (s) => s * 0.8, spin: (u, s) => s * Math.PI * 2 * ease(Math.min(1, u * 1.15)),
    ball: (u, s) => [0.34, 0.11, s * (0.05 + 0.22 * bump(u, 0.2, 0.7))],
    pose: (u, s, P) => { leg(P, s, 0.45 * bump(u, 0.1, 0.5), 0.5, 0.4 * bump(u, 0.1, 0.5)); P.armLs = P.armRs = 0.6; },
    fool: 0.55, window: [0.2, 0.75],
  },
  {
    id: 'flipflap', name: 'Flip-flap', stars: 4, input: 'L → F → R', seq: ['L', 'F', 'R'], mirror: true, dur: 0.44,
    spd: (u, s) => [4, s * 4.6 * ease(u)], turn: (s) => s * 0.72,
    ball: (u, s) => [0.38, 0.11, u < 0.35 ? -s * 0.18 * ease(u / 0.35) : -s * 0.18 + s * 0.6 * ease((u - 0.35) / 0.65)],
    pose: (u, s, P) => { leg(P, s, 0.45 * bump(u), 0.4, (u < 0.35 ? 0.4 : -0.4) * bump(u)); plant(P, -s); P.roll = s * 0.2 * bump(u, 0.3, 1); },
    fool: 0.6, window: [0.2, 0.65],
  },
  {
    id: 'elastico', name: 'Elastico', stars: 5, input: 'R → B → L', seq: ['R', 'B', 'L'], side: -1, dur: 0.48,
    spd: (u, s) => [4.4, s * 5.4 * ease(u)], turn: (s) => s * 0.8,
    ball: (u, s) => [0.38, 0.11, u < 0.4 ? -s * 0.22 * ease(u / 0.4) : -s * 0.22 + s * 0.7 * ease((u - 0.4) / 0.6)],
    pose: (u, s, P) => { leg(P, -s, 0.5 * bump(u), 0.4, (u < 0.4 ? 0.55 : -0.5) * bump(u)); P.roll = s * 0.3 * bump(u, 0.3, 1); },
    fool: 0.7, window: [0.25, 0.65],
  },
  {
    id: 'revelastico', name: 'Reverse elastico', stars: 5, input: 'L → B → R', seq: ['L', 'B', 'R'], side: 1, dur: 0.48,
    spd: (u, s) => [4.4, s * 5.4 * ease(u)], turn: (s) => s * 0.8,
    ball: (u, s) => [0.38, 0.11, u < 0.4 ? -s * 0.22 * ease(u / 0.4) : -s * 0.22 + s * 0.7 * ease((u - 0.4) / 0.6)],
    pose: (u, s, P) => { leg(P, -s, 0.5 * bump(u), 0.4, (u < 0.4 ? 0.55 : -0.5) * bump(u)); P.roll = s * 0.3 * bump(u, 0.3, 1); },
    fool: 0.7, window: [0.25, 0.65],
  },
  {
    id: 'hatflick', name: 'Hat flick', stars: 5, input: 'B → B → F', seq: ['B', 'B', 'F'], dur: 0.66,
    spd: (u) => [u < 0.3 ? 1.5 : 6.2, 0], turn: () => 0,
    ball: (u) => [0.4 - u * 0.2, 0.11 + u * 1.4, 0],
    release: { at: 0.3, vel: [4.2, 6.2, 0], nocatch: 0.8 },
    pose: (u, s, P) => { leg(P, 1, 0.9 * bump(u, 0, 0.45), 0.2); P.footR = 0.6 * bump(u, 0, 0.45); P.spine -= 0.2 * bump(u, 0, 0.5); P.head = -0.4 * bump(u, 0.2, 0.8); },
    fool: 0.65, window: [0.25, 0.8], over: true,
  },
  {
    id: 'rabona', name: 'Rabona fake', stars: 5, input: 'Hold Space, Pass', special: 'rabona', dur: 0.56,
    spd: (u, s) => (u < 0.45 ? [1.8, 0] : [4.8, s * 3.6]), turn: (s) => s * 1.0,
    ball: (u, s) => (u < 0.45 ? [0.42, 0.11, 0] : [0.42, 0.11, s * 0.35 * ease((u - 0.45) / 0.55)]),
    pose: (u, s, P) => { const b = bump(u, 0, 0.6); P.hipR = -0.5 * b; P.kneeR = 1.1 * b; P.hipRs = -0.6 * b; P.twist = 0.5 * b; P.armRs = 0.8 * b; P.armLs = 0.6 * b; },
    fool: 0.65, window: [0.3, 0.75],
  },
  {
    id: 'orbit', name: 'Orbit juggle', stars: 5, input: 'F → R → B → L', seq: ['F', 'R', 'B', 'L'], juggle: true, dur: 0.95,
    spd: () => [0.6, 0], turn: () => 0,
    ball: (u) => [0.38, 0.11 + 0.9 * bump(u, 0, 0.9) + (u > 0.8 ? 0.5 * (u - 0.8) / 0.2 : 0), 0.04],
    pose: (u, s, P) => { const a = u * Math.PI * 2; leg(P, 1, 0.55 + 0.25 * Math.sin(a), 0.6, 0.5 * Math.cos(a)); P.spine += 0.12; P.armLs = P.armRs = 0.55; },
    fool: 0.25, window: [0.2, 0.9],
  },
];

/** expanded lookup entries for the recogniser */
const DIRS = { F: 'F', B: 'B', L: 'R', R: 'L' };
export const GESTURES = [];
for (const m of MOVES) {
  if (m.listOnly || m.special) continue;
  const base = m.side ?? 1;
  if (m.seq) {
    GESTURES.push({ m, seq: m.seq, mod: !!m.mod, side: base, flick: !!m.flick });
    if (m.mirror) GESTURES.push({ m, seq: m.seq.map((d) => DIRS[d]), mod: !!m.mod, side: -base, flick: !!m.flick });
  }
  if (m.hold) {
    GESTURES.push({ m, hold: m.hold, mod: !!m.mod, side: base });
    if (m.mirror) GESTURES.push({ m, hold: DIRS[m.hold], mod: !!m.mod, side: -base });
  }
}
// The base 'L,R' shuffle goes right; 'L,F,R' flip-flap goes right (exit side = last direction)
for (const gst of GESTURES) if (gst.seq && (gst.m.id === 'shuffle' || gst.m.id === 'flipflap')) gst.side = gst.seq[gst.seq.length - 1] === 'R' ? 1 : -1;
/** three families. side: past a lunge. turn: away from someone charging in. over: through or over someone who stands and waits. */
export const KIND = { feint: 'side', stepover: 'side', revstepover: 'side', ballroll: 'side', shuffle: 'side', flipflap: 'side', elastico: 'side', revelastico: 'side', fakeshot: 'side', rabona: 'side', dragback: 'turn', scoop: 'turn', heelchop: 'turn', roulette: 'turn', spinescape: 'turn', heel2heel: 'turn', pivot: 'turn', rainbow: 'over', nutmeg: 'over', hatflick: 'over', orbit: 'over', juggle: 'over', volley: 'over' };
export const KIND_NAME = { side: 'Beats a lunge', turn: 'Beats a rush', over: 'Beats a set defender' };
export const EDGE = { side: { lunge: 0.3, rush: 0.08, set: -0.16 }, turn: { lunge: 0.12, rush: 0.28, set: -0.18 }, over: { lunge: 0.1, rush: -0.06, set: 0.26 } };
/** what the defender is doing right now */
export function stateOf(o, pl) {
  if (o.action && (o.action.type === 'tackle' || o.action.type === 'slide')) return 'lunge';
  if (o.jockey) return 'set';
  const dx = pl.pos.x - o.pos.x, dz = pl.pos.z - o.pos.z, d = Math.hypot(dx, dz) || 1;
  return (o.vel.x * dx + o.vel.z * dz) / d > 3.4 ? 'rush' : 'set';
}
export const MOVE_BY_ID = Object.fromEntries(MOVES.map((m) => [m.id, m]));

/** Right-stick gesture recogniser. */
export class Gesture {
  constructor() { this.zone = null; this.zoneT = 0; this.seq = []; this.lastT = 0; this.holdFired = false; this.mod = false; this.pending = null; }
  reset() { this.zone = null; this.seq = []; this.holdFired = false; this.pending = null; }
  /** v = [fwd, right] relative stick vector. returns {m, side} or null */
  update(now, v, mod, stars) {
    const mag = Math.hypot(v[0], v[1]);
    let z = this.zone;
    if (mag > 0.6) {
      const ang = Math.atan2(v[1], v[0]); // 0 = F, +pi/2 = R
      const k = Math.round(ang / (Math.PI / 2));
      z = k === 0 ? 'F' : k === 1 ? 'R' : k === -1 ? 'L' : 'B';
    } else if (mag < 0.3) z = null;
    let out = null;
    if (z !== this.zone) {
      const prev = this.zone;
      this.zone = z;
      if (z) {
        if (now - this.lastT > 0.45 && !this.pending) this.seq = [];
        this.pending = null;
        if (!this.seq.length) this.mod = mod; else this.mod = this.mod || mod;
        this.seq.push(z); this.lastT = now; this.zoneT = now; this.holdFired = false;
        out = this._tryImmediate(stars);
      } else if (prev) {
        out = this._resolve(stars, now - this.zoneT < 0.3, now);
      }
    } else if (z && !this.holdFired && now - this.zoneT > 0.3 && this.seq.length === 1) {
      this.holdFired = true;
      const g = GESTURES.find((g) => g.hold === z && g.mod === (mod || this.mod) && g.m.stars <= stars);
      if (g) { this.seq = []; out = { m: g.m, side: g.side }; }
    }
    if (!out && this.pending && !this.zone && now - this.pending.t > 0.17) { const p = this.pending; this.pending = null; this.seq = []; out = { m: p.m, side: p.side }; }
    if (!out && !this.pending && !z && this.seq.length && now - this.lastT > 0.4) this.seq = [];
    return out;
  }
  _cands(stars) { return GESTURES.filter((g) => g.seq && g.mod === this.mod && g.m.stars <= stars); }
  _longer(c) { const s = this.seq.join(','); return c.some((g) => g.seq.length > this.seq.length && g.seq.slice(0, this.seq.length).join(',') === s); }
  _tryImmediate(stars) {
    const s = this.seq.join(',');
    const c = this._cands(stars);
    const exact = c.find((g) => g.seq.join(',') === s && !g.flick);
    if (exact && !this._longer(c)) { this.seq = []; return { m: exact.m, side: exact.side }; }
    return null;
  }
  _resolve(stars, quick, now) {
    const s = this.seq.join(',');
    const c = this._cands(stars);
    const exact = c.find((g) => g.seq.join(',') === s && (!g.flick || quick));
    if (!exact) return null;
    if (this._longer(c)) { this.pending = { m: exact.m, side: exact.side, t: now }; return null; }
    this.seq = []; return { m: exact.m, side: exact.side };
  }
}
