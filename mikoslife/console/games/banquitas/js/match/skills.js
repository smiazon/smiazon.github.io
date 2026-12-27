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

/** 0 before a, 1 after b, soft in between */
const E = (u, a, b) => ease(u <= a ? 0 : u >= b ? 1 : (u - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
/** arms go out to the side for balance: k how much, o how far, up: how high they swing forward */
function arms(P, k, o = 1, up = 0.1) { P.armLs = mix(P.armLs, o, k); P.armRs = mix(P.armRs, o, k); P.armL = mix(P.armL, up, k); P.armR = mix(P.armR, up, k); P.elbowL = mix(P.elbowL, 0.4, k); P.elbowR = mix(P.elbowR, 0.4, k); }
/** the standing leg gives a little: the lower he goes, the better it looks */
function dip(P, s, k) { leg(P, s, 0.16 + 0.42 * k, 0.24 + 0.82 * k, 0.1 * k); }
/** a foot drawn once round the ball. dir 1 from the inside out */
function around(P, s, u, dir = 1) { const a = E(u, 0, 1) * TAU, c = bump(u); leg(P, s, 0.3 * c + 0.5 * c * (0.55 + 0.45 * cos(a)), 0.25 + 0.75 * c * (0.6 - 0.4 * cos(a)), dir * 0.85 * sin(a / 2) * (0.35 + 0.65 * sin(a / 2)) ); if (s > 0) P.footR = -0.25 * c; else P.footL = -0.25 * c; }

export const MOVES = [
  {
    id: 'feint', name: 'Body feint', stars: 1, input: 'Flick R', seq: ['R'], flick: true, mirror: true, dur: 0.5,
    spd: (u, s) => (u < 0.46 ? [3.2, s * 2.6] : [6.8, -s * 4.2]), turn: (s) => -s * 0.5,
    ball: (u, s) => [0.46, 0.11, s * 0.1 * bump(u, 0, 0.6) - s * 0.3 * E(u, 0.45, 1)],
    pose: (u, s, P) => { const b = bump(u, 0, 0.62), c = bump(u, 0.42, 1); leg(P, s, 0.4 * b, 0.4 + 0.5 * b, 0.62 * b); dip(P, -s, b * 0.8 + c * 0.4); P.roll = s * 0.62 * b - s * 0.3 * c; P.spine += 0.26 * b; P.twist = s * 0.4 * b - s * 0.3 * c; P.tiltH = s * 0.2 * b; arms(P, Math.max(b, c * 0.7), 1.05, 0.25); },
    fool: 0.3, window: [0.15, 0.6],
  },
  {
    id: 'dragback', name: 'Drag-back', stars: 1, input: 'Hold Space, Flick B', seq: ['B'], mod: true, flick: true, dur: 0.62,
    spd: (u) => [u < 0.45 ? -0.8 : -4.6, 0], turn: () => Math.PI, turnCurve: (u) => E(u, 0.3, 0.86),
    ball: (u) => [0.56 - 0.42 * E(u, 0.05, 0.45) + 0.34 * E(u, 0.55, 1), 0.11, 0.1 * bump(u)],
    pose: (u, s, P) => { const b = bump(u, 0, 0.55), c = bump(u, 0.35, 0.95); if (u < 0.5) { leg(P, 1, 0.92 - u * 1.3, 0.5); P.footR = -0.55; dip(P, -1, b * 0.6); } P.spine += -0.22 * b + 0.25 * c; P.air = 0.14 * bump(u, 0.35, 0.8); arms(P, Math.max(b, c), 1.1); },
    fool: 0.2, window: [0.2, 0.6],
  },
  {
    id: 'juggle', name: 'Ball juggle', stars: 1, input: 'Hold Space, Hold F', hold: 'F', mod: true, juggle: true, listOnly: true, dur: 0.4,
    spd: () => [0, 0], turn: () => 0,
    ball: (u) => [0.38, 0.11 + 0.6 * ease(u), 0.05],
    pose: (u, s, P) => { leg(P, 1, 0.6 * bump(u), 0.6, 0); P.footR = 0.3; },
    fool: 0, window: [0, 0],
  },
  {
    id: 'volley', name: 'Juggle volley', stars: 1, input: 'While juggling: Shoot', special: 'volley', listOnly: true, dur: 0.3,
  },
  {
    id: 'stepover', name: 'Step-over', stars: 2, input: 'F → R', seq: ['F', 'R'], mirror: true, dur: 0.58, foot: 1,
    spd: (u, s) => (u < 0.55 ? [3.6, s * 1.3] : [7.1, -s * 3.6]), turn: (s) => -s * 0.52,
    ball: (u, s) => [0.5, 0.11, -s * 0.34 * E(u, 0.55, 1)],
    pose: (u, s, P) => { const b = bump(u, 0, 0.64), c = bump(u, 0.52, 1); around(P, s, Math.min(1, u / 0.62)); dip(P, -s, b * 0.85); P.roll = s * 0.46 * b - s * 0.24 * c; P.twist = s * 0.35 * b; P.spine += 0.22 * b; arms(P, b, 1.1, 0.3); },
    fool: 0.45, window: [0.25, 0.7],
  },
  {
    id: 'revstepover', name: 'Reverse step-over', stars: 2, input: 'R → F', seq: ['R', 'F'], mirror: true, dur: 0.58, foot: -1,
    spd: (u, s) => (u < 0.55 ? [3.6, -s * 1.3] : [7.1, s * 3.6]), turn: (s) => s * 0.52,
    ball: (u, s) => [0.5, 0.11, s * 0.34 * E(u, 0.55, 1)],
    pose: (u, s, P) => { const b = bump(u, 0, 0.64), c = bump(u, 0.52, 1); around(P, -s, Math.min(1, u / 0.62), -0.7); dip(P, s, b * 0.85); P.roll = -s * 0.46 * b + s * 0.24 * c; P.twist = -s * 0.35 * b; P.spine += 0.22 * b; arms(P, b, 1.1, 0.3); },
    fool: 0.45, window: [0.25, 0.7],
  },
  {
    id: 'ballroll', name: 'Ball roll', stars: 2, input: 'Hold R', hold: 'R', mirror: true, dur: 0.62,
    spd: (u, s) => [1.4 + 2.4 * E(u, 0.6, 1), s * 4.4 * bump(u, 0, 1.15)], turn: (s) => s * 0.12,
    ball: (u, s) => [0.44, 0.11, s * (-0.26 + 0.62 * E(u, 0.08, 0.85))],
    pose: (u, s, P) => { const b = bump(u, 0, 0.95); leg(P, -s, 0.72 * b, 0.5, mix(0.35, -0.5, E(u, 0.1, 0.8)) * b); if (s > 0) P.footL = -0.55 * b; else P.footR = -0.55 * b; dip(P, s, b * 0.7); P.roll = s * 0.3 * b; P.twist = -s * 0.28 * b; P.air = 0.07 * bump(u, 0.3, 0.75); arms(P, b, 1.15); },
    fool: 0.25, window: [0.2, 0.8],
  },
  {
    id: 'shuffle', name: 'Quick shuffle', stars: 2, input: 'L → R', seq: ['L', 'R'], mirror: true, dur: 0.44,
    spd: (u, s) => [3.6, s * 6.2 * bump(u, 0.05, 1.2)], turn: (s) => s * 0.32,
    ball: (u, s) => [0.4, 0.11, s * (-0.3 + 0.68 * E(u, 0.1, 0.8))],
    pose: (u, s, P) => { const a = bump(u, 0, 0.5), c = bump(u, 0.42, 1); leg(P, s, 0.45 * a, 0.45 + 0.4 * a, 0.55 * a); leg(P, -s, 0.5 * c, 0.4 + 0.4 * c, -0.35 * c); P.air = 0.1 * a + 0.13 * c; P.roll = -s * 0.24 * a + s * 0.38 * c; arms(P, bump(u), 1.0, 0.35); },
    fool: 0.5, window: [0.1, 0.5],
  },
  {
    id: 'heel2heel', name: 'Heel-to-heel', stars: 3, input: 'F → B', seq: ['F', 'B'], dur: 0.58,
    spd: (u, s) => (u < 0.42 ? [2.8, 0] : [7.6, s * 2]), turn: (s) => s * 0.45,
    ball: (u, s) => [u < 0.45 ? 0.36 - 0.62 * E(u, 0.05, 0.45) : -0.26 + 0.92 * E(u, 0.45, 1), 0.11 + 0.05 * bump(u, 0.35, 0.7), s * 0.26 * E(u, 0.4, 1)],
    pose: (u, s, P) => { const a = bump(u, 0, 0.48), c = bump(u, 0.32, 0.8); leg(P, 1, -0.55 * a, 0.2 + 1.6 * a, -0.15 * a); leg(P, -1, -0.6 * c, 0.2 + 1.7 * c, -0.15 * c); P.air = 0.16 * bump(u, 0.18, 0.72); P.spine += 0.26 * bump(u, 0, 0.8); P.twist = s * 0.4 * (a - c); arms(P, bump(u), 1.0, -0.25); },
    fool: 0.45, window: [0.3, 0.75],
  },
  {
    id: 'doublestep', name: 'Double step-over', stars: 3, input: 'Space', special: 'space', dur: 0.88, foot: 2,
    spd: (u, s) => (u < 0.74 ? [4, s * 1.7 * sin(u / 0.74 * TAU)] : [7.6, s * 4]), turn: (s) => s * 0.55,
    ball: (u, s) => [0.52, 0.11, s * 0.36 * E(u, 0.74, 1)],
    pose: (u, s, P) => { const a = bump(u, 0, 0.42), b = bump(u, 0.36, 0.78), c = bump(u, 0.72, 1); if (u < 0.39) { around(P, s, u / 0.4); dip(P, -s, a); } else if (u < 0.78) { around(P, -s, (u - 0.38) / 0.4); dip(P, s, b); } P.roll = s * 0.48 * (a - b) + s * 0.3 * c; P.twist = s * 0.4 * (a - b); P.spine += 0.24 * (a + b); P.air = 0.07 * bump(u, 0.32, 0.46); arms(P, Math.max(a, b), 1.15, 0.3); },
    fool: 0.6, window: [0.25, 0.8],
  },
  {
    id: 'roulette', name: 'Roulette', stars: 3, input: 'B → R → F', seq: ['B', 'R', 'F'], mirror: true, dur: 0.82,
    spd: (u, s) => [2.4 + 4.6 * E(u, 0.45, 1), s * 3.0 * bump(u, 0, 1)], turn: (s) => s * 0.5, spin: (u, s) => s * TAU * E(u, 0.04, 0.92),
    ball: (u, s) => [0.4 - 0.26 * bump(u, 0.1, 0.8), 0.11, s * 0.3 * sin(u * TAU)],
    pose: (u, s, P) => { const a = bump(u, 0, 0.5), c = bump(u, 0.42, 0.92), b = bump(u); leg(P, 1, 0.62 * a - 0.2 * c, 0.3 + 0.55 * a + 0.3 * c, 0.2 * a); leg(P, -1, 0.62 * c - 0.2 * a, 0.3 + 0.55 * c + 0.3 * a, 0.2 * c); P.footR = -0.5 * a; P.footL = -0.5 * c; P.air = 0.12 * bump(u, 0.3, 0.62); P.roll = -s * 0.26 * b; P.spine += 0.14 * b; arms(P, b, 1.35, 0.15); },
    fool: 0.55, window: [0.15, 0.7],
  },
  {
    id: 'fakeshot', name: 'Fake shot', stars: 3, input: 'Shoot → Pass (quick)', special: 'fakeshot', dur: 0.58,
    spd: (u, s) => (u < 0.48 ? [1.8, 0] : [5.6, s * 4.2]), turn: (s) => s * 1.1, turnCurve: (u) => E(u, 0.42, 1),
    ball: (u, s) => [0.46, 0.11, s * 0.42 * E(u, 0.48, 1)],
    pose: (u, s, P) => { const w = E(u, 0, 0.4), d = E(u, 0.44, 0.74); leg(P, 1, -1.15 * w + 1.55 * d, 0.2 + 1.75 * w - 1.4 * d, 0.35 * d); dip(P, -1, w * 0.6); P.armL = 1.25 * w - 1.6 * d; P.armR = -1.0 * w + 1.2 * d; P.armLs = P.armRs = 0.2 + 0.85 * w; P.elbowL = P.elbowR = 0.4; P.twist = -0.55 * w + 0.8 * d; P.spine += -0.14 * w + 0.4 * d; P.roll = s * 0.3 * bump(u, 0.45, 1); },
    fool: 0.65, window: [0.3, 0.75], gkFool: true,
  },
  {
    id: 'scoop', name: 'Scoop turn', stars: 3, input: 'B → B', seq: ['B', 'B'], dur: 0.66,
    spd: (u) => [u < 0.38 ? 0.3 : -6.4, 0], turn: () => Math.PI, turnCurve: (u) => E(u, 0.22, 0.75),
    ball: (u) => [0.36 + 0.2 * bump(u, 0.1, 0.7), 0.11 + 0.62 * bump(u, 0.12, 0.8), 0.06],
    pose: (u, s, P) => { const b = bump(u, 0, 0.6); leg(P, 1, 0.95 * b, 0.35, 0.3 * b); P.footR = -0.4 * b; dip(P, -1, b * 0.7); P.roll = -0.42 * bump(u); P.air = 0.13 * bump(u, 0.35, 0.8); P.head = -0.2 * b; arms(P, bump(u), 1.25); },
    fool: 0.35, window: [0.25, 0.7],
  },
  {
    id: 'heelchop', name: 'Heel chop', stars: 3, input: 'B → R', seq: ['B', 'R'], mirror: true, dur: 0.56,
    spd: (u, s) => (u < 0.36 ? [2.2, 0] : [3.4, s * 5.4]), turn: (s) => s * 1.5, turnCurve: (u) => E(u, 0.25, 0.9),
    ball: (u, s) => [0.44 - 0.5 * bump(u, 0.08, 0.72), 0.11 + 0.07 * bump(u, 0.2, 0.6), s * 0.24 * E(u, 0.3, 1)],
    pose: (u, s, P) => { const b = bump(u, 0, 0.62); leg(P, -s, -0.55 * b, 0.25 + 1.55 * b, -0.6 * b); leg(P, s, 0.55 * b, 0.4 + 0.5 * b, 0.25 * b); P.air = 0.24 * bump(u, 0.08, 0.6); P.roll = s * 0.4 * bump(u, 0.1, 0.9); P.twist = s * 0.4 * b; arms(P, b, 1.2, 0.3); },
    fool: 0.42, window: [0.2, 0.7],
  },
  {
    id: 'rainbow', name: 'Rainbow flick', stars: 4, input: 'B → F → F', seq: ['B', 'F', 'F'], dur: 0.8,
    spd: (u) => [u < 0.34 ? 2.8 : 7.2, 0], turn: () => 0,
    ball: (u) => [0.28 - E(u, 0, 0.36) * 0.5, 0.11 + E(u, 0.08, 0.36) * 0.62, 0.03],
    release: { at: 0.36, vel: [6.5, 7.0, 0], nocatch: 0.85 },
    pose: (u, s, P) => { const a = bump(u, 0.02, 0.5), c = bump(u, 0.34, 1); leg(P, 1, -0.85 * a, 0.2 + 2.1 * a, 0); leg(P, -1, 0.4 * a, 0.3 + 0.3 * a, 0); P.footR = 0.9 * a; P.spine += 0.42 * a - 0.24 * c; P.head = -0.5 * c; P.air = 0.2 * bump(u, 0.24, 0.66); arms(P, Math.max(a, c), 1.3, 0.2 + 0.8 * c); },
    fool: 0.6, window: [0.25, 0.8], over: true,
  },
  {
    id: 'nutmeg', name: 'Nutmeg bridge', stars: 4, input: 'F → F', seq: ['F', 'F'], dur: 0.54,
    spd: (u, s) => [8.2, s * 2.6 * bump(u, 0.1, 0.9)], turn: () => 0,
    ball: () => [0.46, 0.11, 0],
    release: { at: 0.16, vel: [9.8, 0.2, 0], nocatch: 0.45 },
    pose: (u, s, P) => { const a = bump(u, 0, 0.38), c = bump(u, 0.22, 1); leg(P, 1, 0.95 * a + 0.3 * c, 0.25 + 0.7 * c, 0); P.footR = -0.2 * a; P.spine += 0.2 + 0.18 * c; P.roll = s * 0.38 * c; P.twist = s * 0.3 * c; P.air = 0.1 * c; arms(P, c, 0.9, 0.5); },
    fool: 0.5, window: [0.1, 0.6], through: true,
  },
  {
    id: 'spinescape', name: 'Spin escape', stars: 4, input: 'Hold Space, Flick R', seq: ['R'], mod: true, flick: true, mirror: true, dur: 0.62,
    spd: (u, s) => [3.0 + 2 * u, s * 5.4 * bump(u, 0, 1.25)], turn: (s) => s * 1.2, spin: (u, s) => -s * TAU * E(u, 0.05, 0.9),
    ball: (u, s) => [0.42, 0.11, s * 0.3 * bump(u, 0.05, 0.95)],
    pose: (u, s, P) => { const b = bump(u); leg(P, s, 0.75 * b, 0.3 + 1.0 * b, 0.35 * b); dip(P, -s, 0.3 * b); P.air = 0.13 * bump(u, 0.15, 0.75); P.roll = s * 0.28 * b; P.head = -0.1 * b; arms(P, b, 1.3); },
    fool: 0.5, window: [0.1, 0.7],
  },
  {
    id: 'pivot', name: 'Pivot spin', stars: 4, input: 'Hold Space, F → R', seq: ['F', 'R'], mod: true, mirror: true, dur: 0.76,
    spd: (u, s) => [2.8 + 3.6 * E(u, 0.5, 1), s * 4.2 * bump(u, 0.15, 1.15)], turn: (s) => s * 0.7, spin: (u, s) => s * TAU * E(u, 0.04, 0.86),
    ball: (u, s) => { const a = s * TAU * E(u, 0.06, 0.86); return [0.42 * cos(a) * (1 - 0.15 * bump(u)), 0.11, 0.46 * sin(a)]; },
    pose: (u, s, P) => { const b = bump(u, 0, 0.95); leg(P, s, 0.7 * b, 0.35 + 0.35 * b, 0.55 * b); dip(P, -s, 0.55 * b); P.spine += 0.2 * b; P.roll = s * 0.34 * b; arms(P, b, 1.45, 0); },
    fool: 0.55, window: [0.2, 0.75],
  },
  {
    id: 'flipflap', name: 'Flip-flap', stars: 4, input: 'L → F → R', seq: ['L', 'F', 'R'], mirror: true, dur: 0.56,
    spd: (u, s) => [4.4, -s * 1.6 * bump(u, 0, 0.42) + s * 5.8 * E(u, 0.34, 0.8)], turn: (s) => s * 0.72, turnCurve: (u) => E(u, 0.3, 1),
    ball: (u, s) => [0.46, 0.11 + 0.05 * bump(u, 0.3, 0.6), u < 0.4 ? -s * 0.38 * E(u, 0.02, 0.4) : -s * 0.38 + s * 0.84 * E(u, 0.4, 0.82)],
    pose: (u, s, P) => { const b = bump(u, 0, 0.92), r = u < 0.4 ? -E(u, 0.02, 0.4) : -1 + 2.1 * E(u, 0.4, 0.82); leg(P, s, 0.62 * b, 0.35 + 0.2 * b, 0.62 * r * b); dip(P, -s, 0.75 * b); P.roll = -s * 0.3 * bump(u, 0, 0.46) + s * 0.44 * bump(u, 0.36, 1); P.twist = s * 0.4 * r * b; arms(P, b, 1.1, 0.25); },
    fool: 0.6, window: [0.2, 0.65],
  },
  {
    id: 'elastico', name: 'Elastico', stars: 5, input: 'R → B → L', seq: ['R', 'B', 'L'], side: -1, dur: 0.6,
    spd: (u, s) => [4.8, -s * 2.4 * bump(u, 0, 0.46) + s * 6.8 * E(u, 0.38, 0.8)], turn: (s) => s * 0.8, turnCurve: (u) => E(u, 0.34, 1),
    ball: (u, s) => [0.46 + 0.05 * bump(u), 0.11 + 0.08 * bump(u, 0.32, 0.64), u < 0.44 ? -s * 0.52 * E(u, 0.02, 0.44) : -s * 0.52 + s * 1.06 * E(u, 0.44, 0.8)],
    pose: (u, s, P) => { const b = bump(u, 0, 0.94), r = u < 0.44 ? E(u, 0.02, 0.44) : 1 - 1.9 * E(u, 0.44, 0.8); leg(P, -s, 0.68 * b, 0.35 + 0.25 * b, 0.8 * r * b); dip(P, s, 0.95 * b); P.roll = -s * 0.42 * bump(u, 0, 0.5) + s * 0.56 * bump(u, 0.4, 1); P.twist = -s * 0.45 * r * b; P.spine += 0.18 * b; P.air = 0.08 * bump(u, 0.55, 1); arms(P, b, 1.25, 0.3); },
    fool: 0.7, window: [0.25, 0.65],
  },
  {
    id: 'revelastico', name: 'Reverse elastico', stars: 5, input: 'L → B → R', seq: ['L', 'B', 'R'], side: 1, dur: 0.6,
    spd: (u, s) => [4.8, -s * 2.4 * bump(u, 0, 0.46) + s * 6.8 * E(u, 0.38, 0.8)], turn: (s) => s * 0.8, turnCurve: (u) => E(u, 0.34, 1),
    ball: (u, s) => [0.46 + 0.05 * bump(u), 0.11 + 0.08 * bump(u, 0.32, 0.64), u < 0.44 ? -s * 0.46 * E(u, 0.02, 0.44) : -s * 0.46 + s * 1.0 * E(u, 0.44, 0.8)],
    pose: (u, s, P) => { const b = bump(u, 0, 0.94), r = u < 0.44 ? -0.7 * E(u, 0.02, 0.44) : -0.7 + 1.7 * E(u, 0.44, 0.8); leg(P, s, 0.68 * b, 0.35 + 0.25 * b, 0.8 * r * b); dip(P, -s, 0.95 * b); P.roll = -s * 0.42 * bump(u, 0, 0.5) + s * 0.56 * bump(u, 0.4, 1); P.twist = s * 0.45 * r * b; P.spine += 0.18 * b; P.air = 0.08 * bump(u, 0.55, 1); arms(P, b, 1.25, 0.3); },
    fool: 0.7, window: [0.25, 0.65],
  },
  {
    id: 'hatflick', name: 'Hat flick', stars: 5, input: 'B → B → F', seq: ['B', 'B', 'F'], dur: 0.84,
    spd: (u) => [u < 0.32 ? 1.8 : 7, 0], turn: () => 0,
    ball: (u) => [0.46 - 0.16 * E(u, 0, 0.32), 0.11 + 0.55 * E(u, 0.06, 0.34), 0.04],
    release: { at: 0.34, vel: [4.6, 6.7, 0], nocatch: 0.85 },
    pose: (u, s, P) => { const a = bump(u, 0, 0.5), c = bump(u, 0.32, 1); leg(P, 1, 1.25 * a, 0.15 + 0.7 * c, 0); P.footR = 0.7 * a; dip(P, -1, a * 0.5); P.spine += -0.36 * a + 0.2 * c; P.head = -0.55 * bump(u, 0.2, 0.85); P.air = 0.2 * bump(u, 0.24, 0.64); arms(P, Math.max(a, c), 1.35, 0.5 * a); },
    fool: 0.65, window: [0.25, 0.8], over: true,
  },
  {
    id: 'rabona', name: 'Rabona fake', stars: 5, input: 'Hold Space, Pass', special: 'rabona', dur: 0.68,
    spd: (u, s) => (u < 0.48 ? [2, 0] : [5.4, s * 4.6]), turn: (s) => s * 0.95, turnCurve: (u) => E(u, 0.42, 1),
    ball: (u, s) => [0.44, 0.11, s * 0.44 * E(u, 0.5, 1)],
    pose: (u, s, P) => { const w = E(u, 0, 0.32), d = E(u, 0.36, 0.62), b = bump(u, 0, 0.72); P.hipR = -0.95 * w + 0.75 * d; P.kneeR = 0.2 + 1.5 * w - 0.9 * d; P.hipRs = -0.85 * b; leg(P, -1, 0.3 * b, 0.35 + 0.35 * b, 0.12); P.twist = 0.7 * b; P.roll = -0.36 * b + s * 0.3 * bump(u, 0.55, 1); P.spine += 0.12 * b; arms(P, b, 1.35, 0.2); },
    fool: 0.65, window: [0.3, 0.75],
  },
  {
    id: 'orbit', name: 'Around the world', stars: 5, input: 'F → R → B → L', seq: ['F', 'R', 'B', 'L'], dur: 1.0,
    spd: (u) => [1.6 + 5.4 * E(u, 0.78, 1), 0], turn: () => 0,
    ball: (u) => [0.42, 0.11 + 1.12 * bump(u, 0.02, 0.92), 0.06],
    pose: (u, s, P) => { const a = E(u, 0.14, 0.78) * TAU, b = bump(u, 0, 0.94); leg(P, 1, (0.95 - 0.35 * cos(a)) * b, 0.35 + 0.35 * b, 0.6 * sin(a) * b); dip(P, -1, 0.3 * b); P.spine += -0.12 * b; P.head = -0.14 * b; P.air = 0.1 * bump(u, 0.3, 0.75); arms(P, b, 1.3, 0.15); },
    fool: 0.45, window: [0.2, 0.9],
  },
  // ---- six stars: nobody but Miko
  {
    id: 'halo', name: 'Halo', stars: 6, input: 'F → L → B → R', seq: ['F', 'L', 'B', 'R'], dur: 1.1,
    spd: (u) => [2.2 + 5.6 * E(u, 0.6, 1), 0], turn: () => 0, spin: (u, s) => s * TAU * 2 * E(u, 0.03, 0.94),
    ball: (u, s) => { const a = -s * TAU * 2 * E(u, 0.03, 0.95), r = 0.44 + 0.5 * bump(u); return [r * cos(a), 0.11 + 1.35 * bump(u, 0.02, 0.98), r * sin(a)]; },
    pose: (u, s, P) => { const b = bump(u, 0.02, 0.98), k = Math.min(1, b * 1.7); leg(P, 1, 1.0 * k, 0.2 + 1.75 * k, 0.55 * k); leg(P, -1, 0.04, 0.14, 0); P.footL = 0.7 * k; P.armL = mix(P.armL, 2.75, k); P.armR = mix(P.armR, 2.75, k); P.armLs = P.armRs = 0.42 * k + 0.1; P.elbowL = P.elbowR = 0.85 * k + 0.2; P.spine = -0.08 * k; P.head = -0.12 * k; P.air = 0.34 * bump(u, 0.12, 0.9); },
    fool: 0.8, window: [0.15, 0.85],
  },
  {
    id: 'comet', name: 'Comet', stars: 6, input: 'F → B → F', seq: ['F', 'B', 'F'], dur: 1.0, flip: true,
    spd: () => [7.4, 0], turn: () => 0,
    ball: (u) => [0.46 + 0.5 * bump(u), 0.11 + 2.35 * bump(u, 0.04, 0.96), 0],
    pose: (u, s, P) => { const k = bump(u, 0.12, 0.88), t = Math.min(1, k * 1.5); P.pitch = TAU * E(u, 0.14, 0.84); P.air = 1.15 * bump(u, 0.08, 0.92); P.hipL = P.hipR = 0.2 + 1.55 * t; P.kneeL = P.kneeR = 0.3 + 1.75 * t; P.hipLs = P.hipRs = 0.14; P.spine = 0.12 + 0.55 * t; P.armL = P.armR = 0.4 + 0.9 * t; P.armLs = P.armRs = 0.35 + 0.8 * (1 - t); P.elbowL = P.elbowR = 0.4 + 0.9 * t; P.head = 0.15 * t; },
    fool: 0.8, window: [0.2, 0.85], over: true,
  },
  {
    id: 'moonwalk', name: 'Moonwalk', stars: 6, input: 'B → L → B', seq: ['B', 'L', 'B'], dur: 1.05,
    spd: (u) => [u < 0.7 ? -2.7 : 8.6, 0], turn: () => 0,
    ball: (u) => [0.42 + 0.1 * sin(u * 18) * (u < 0.7), 0.11, 0.05],
    pose: (u, s, P) => { if (u < 0.72) { const q = u / 0.72 * 3, n = q | 0, f = E(q - n, 0, 1), one = n % 2 ? -1 : 1; leg(P, one, 0.5 - 0.95 * f, 0.06, 0.02); leg(P, -one, -0.12 + 0.55 * f, 0.95 - 0.8 * f, 0.02); if (one > 0) { P.footR = -0.12; P.footL = 0.75 * (1 - f); } else { P.footL = -0.12; P.footR = 0.75 * (1 - f); } P.spine = 0.2; P.head = 0.18; P.twist = 0.12 * one; P.armR = 2.05; P.elbowR = 2.15; P.armRs = 0.35; P.armL = -0.35 * one; P.armLs = 0.25; P.elbowL = 0.3; } else { P.spine += 0.3; P.air = 0.12 * bump(u, 0.7, 0.95); } },
    fool: 0.75, window: [0.2, 0.9],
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
export const KIND = { feint: 'side', stepover: 'side', revstepover: 'side', ballroll: 'side', shuffle: 'side', flipflap: 'side', elastico: 'side', revelastico: 'side', fakeshot: 'side', rabona: 'side', dragback: 'turn', scoop: 'turn', heelchop: 'turn', roulette: 'turn', spinescape: 'turn', heel2heel: 'turn', pivot: 'turn', rainbow: 'over', nutmeg: 'over', hatflick: 'over', orbit: 'over', juggle: 'over', volley: 'over', doublestep: 'side', halo: 'turn', comet: 'over', moonwalk: 'turn' };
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
