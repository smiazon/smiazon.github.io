// How the two carried guns move. Every move is a short list of moments per part, drawn through with one smooth curve, and added on top of how the gun is held.
// When a move is cut short, what was showing fades into what comes next, so nothing ever jumps.
// A part's six numbers: right, up, back (metres in front of your eyes), then tips up, turns left, rolls left (radians).
import * as THREE from 'three';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), TAU = Math.PI * 2;
export const SIZE = 0.62; // the guns are built life size and carried a little smaller

const O = [0, 0, 0, 0, 0, 0];
export const HOLD = {
  rifle: { gun: [0.15, -0.165, -0.37, 0.035, 0.075, 0.03], R: [0, -0.118, 0.066, 0, 0, 0], L: [-0.004, -0.052, -0.47, 0, 0, 0], mag: O, bolt: O },
  needle: { gun: [0.112, -0.092, -0.42, 0.01, 0.012, 0], R: [0, -0.08, 0.036, 0, 0, 0], L: [0.276, -0.206, -0.47, 0.065, -0.022, 0.735], knife: [0, 0, 0, 0, 1.2, 0], drum: O, pin: O },
};
export const RUN = { // low and level across you, seen from the side
  rifle: { gun: [-0.03, -0.018, 0.02, -0.1, 1.0, 0.16] },
  needle: { gun: [0.02, -0.02, 0.05, 0.62, 0.35, 0.3], L: [0.055, -0.035, 0.03, 0.63, 0.317, 0.04] }, // the blade tips and turns with the barrel
};
export const AIM = { rifle: { gun: [0, -0.0837, -0.225, 0, 0, 0] }, needle: { gun: [0.0, -0.07, -0.36, 0, 0, 0], L: [0.14, -0.155, -0.45, 0.015, -0.122, 0.739] } };

// [when, six numbers]. When runs 0 to 1 over the move
const CLIPS = {
  rifle: {
    raise: { gun: [[0, [0.34, -0.2, 0.1, 1.15, -0.35, -0.95]], [0.3, [0.17, -0.02, 0.05, 0.78, -0.2, -0.62]], [0.62, [0.0, 0.028, -0.012, 0.1, 0.05, 0.1]], [0.82, [-0.004, -0.007, 0.004, -0.025, 0, 0.02]], [1, O]], L: [[0, [-0.3, -0.42, 0.3, 0.4, 0, 0.5]], [0.34, [-0.12, -0.2, 0.12, 0.2, 0, 0.25]], [0.6, [0, -0.012, 0.0, 0, 0, 0]], [1, O]] },
    drop: { gun: [[0, O], [0.3, [0.01, 0.012, 0.0, 0.1, 0, -0.12]], [1, [0.2, -0.42, 0.1, -0.35, -0.3, -0.95]]] },
    bolt: { gun: [[0, O], [0.14, O], [0.34, [0.0, -0.014, 0.012, 0.035, 0.05, 0.2]], [0.5, [0.006, -0.02, 0.03, 0.055, 0.06, 0.25]], [0.7, [0.0, -0.01, -0.006, 0.015, 0.03, 0.17]], [0.86, [0, 0.003, 0, 0, 0, -0.02]], [1, O]], R: [[0, O], [0.1, O], [0.27, [0.145, 0.105, 0.03, 0.15, 0, -0.35]], [0.36, [0.15, 0.17, 0.035, 0.15, 0, -0.55]], [0.52, [0.155, 0.17, 0.155, 0.2, 0, -0.5]], [0.66, [0.15, 0.165, 0.035, 0.15, 0, -0.45]], [0.75, [0.14, 0.1, 0.03, 0.1, 0, -0.25]], [0.93, O], [1, O]], bolt: [[0, O], [0.27, O], [0.36, [0, 0, 0, 0, 0, 0.85]], [0.52, [0, 0, 0.12, 0, 0, 0.85]], [0.66, [0, 0, 0, 0, 0, 0.85]], [0.75, O], [1, O]] },
    reload: { gun: [[0, O], [0.15, [-0.035, 0.05, 0.02, 0.42, 0.1, -0.52]], [0.3, [-0.04, 0.055, 0.03, 0.5, 0.12, -0.66]], [0.36, [-0.04, 0.045, 0.03, 0.46, 0.12, -0.64]], [0.6, [-0.036, 0.055, 0.03, 0.52, 0.1, -0.68]], [0.685, [-0.034, 0.075, 0.025, 0.56, 0.09, -0.62]], [0.76, [-0.02, 0.045, 0.012, 0.36, 0.05, -0.36]], [0.9, [0, -0.008, 0, -0.02, 0, 0.05]], [1, O]],
      L: [[0, O], [0.1, [0, -0.06, 0.1, 0, 0, 0]], [0.24, [0.0, -0.14, 0.33, 0.1, 0.1, 0]], [0.3, [0.0, -0.14, 0.33, 0.1, 0.1, 0]], [0.42, [-0.22, -0.46, 0.42, 0.3, 0.2, 0.5]], [0.5, [-0.26, -0.52, 0.42, 0.3, 0.2, 0.5]], [0.62, [-0.02, -0.23, 0.35, 0.12, 0.1, 0.05]], [0.68, [0, -0.135, 0.33, 0.1, 0.1, 0]], [0.74, [0, -0.17, 0.32, 0.1, 0.1, 0]], [0.89, [0, -0.02, 0.02, 0, 0, 0]], [1, O]],
      mag: [[0, O], [0.3, O], [0.42, [-0.22, -0.34, 0.09, 0.3, 0.1, 0.5]], [0.5, [-0.26, -0.4, 0.09, 0.3, 0.1, 0.5]], [0.62, [-0.02, -0.1, 0.02, 0.06, 0, 0.05]], [0.68, O], [1, O]] },
    spin: { gun: [[0, O], [0.25, [-0.05, 0.05, 0.02, 0.4, 0.3, -0.5]], [0.5, [-0.06, 0.06, 0.02, 0.34, 0.42, -0.72]], [0.75, [-0.02, 0.03, 0.01, 0.2, -0.1, 0.3]], [1, O]] },
  },
  needle: {
    raise: { gun: [[0, [0.1, -0.36, 0.08, -0.9, 0.1, -0.5]], [0.42, [0.0, 0.012, 0.0, 0.22, 0, 0.1]], [0.66, [-0.003, 0.008, 0, -0.05, 0, -0.02]], [1, O]], L: [[0, [-0.34, -0.42, 0.06, 0, 0, 0.5]], [0.5, [0.02, 0.012, -0.01, 0, 0, -0.1]], [0.78, [0, -0.004, 0, 0, 0, 0.02]], [1, O]], knife: [[0, [0, 0, 0, 0, 0, -TAU * 1.5]], [0.3, [0, 0.03, 0, 0, 0, -TAU * 1.1]], [0.62, [0.0, 0.05, 0, 0.3, 0, -TAU * 0.42]], [0.86, [0, 0.0, 0, 0, 0, 0.12]], [1, O]] },
    drop: { gun: [[0, O], [0.16, [0.0, 0.012, 0, 0.14, 0, 0.05]], [0.6, [0.15, -0.3, 0.09, -0.75, -0.2, -0.7]], [1, [0.2, -0.5, 0.12, -0.9, -0.3, -0.9]]], L: [[0, O], [0.3, [-0.03, 0.045, -0.02, 0, 0, 0.2]], [0.62, [-0.13, 0.03, -0.02, 0, 0, 0.45]], [1, [-0.4, -0.3, 0.05, 0.2, 0, 0.9]]], knife: [[0, O], [0.18, [0, 0.01, 0, 0, 0, 0.5]], [0.5, [0.02, 0.09, 0, 0.4, 0, TAU * 0.62]], [0.8, [0, 0.01, 0, 0, 0, TAU * 1.02]], [1, [0, 0, 0, 0, 0, TAU * 1.1]]] },
    bolt: { gun: [[0, O], [0.22, [0, 0.026, 0.02, 0.42, 0, 0.06]], [0.55, [0, 0.004, 0, 0.04, 0, -0.02]], [1, O]], L: [[0, O], [0.25, [0.004, 0.01, 0.01, 0, 0, -0.06]], [1, O]], pin: [[0, [0, 0, 0.16, 0, 0, 0]], [0.45, [0, 0, 0.16, 0, 0, 0]], [0.8, [0, 0, -0.01, 0, 0, 0]], [1, O]] },
    reload: { gun: [[0, O], [0.16, [-0.03, 0.045, 0, 0.55, 0.25, 0.75]], [0.34, [-0.03, 0.03, 0, 0.6, 0.25, 0.85]], [0.5, [-0.03, 0.055, 0, 0.62, 0.22, 0.8]], [0.62, [-0.03, 0.035, 0.01, 0.5, 0.22, 0.72]], [0.8, [0, -0.006, 0, -0.08, 0, -0.1]], [1, O]], L: [[0, O], [0.2, [-0.05, 0.02, 0, 0, 0, 0.3]], [0.4, [-0.13, -0.2, 0.02, 0, 0, 0.6]], [0.56, [-0.02, 0.075, -0.03, 0, 0, 0.1]], [0.63, [-0.015, 0.085, -0.04, 0, 0, 0.1]], [0.82, [0.0, 0.012, 0, 0, 0, -0.06]], [1, O]], drum: [[0, O], [0.12, O], [0.3, [-0.052, -0.01, 0.0, 0, 0, 2]], [0.56, [-0.052, -0.01, 0, 0, 0, 5]], [0.66, [0, 0, 0, 0, 0, TAU + 1.4]], [0.95, [0, 0, 0, 0, 0, TAU * 2]], [1, [0, 0, 0, 0, 0, TAU * 2]]], knife: [[0, O], [0.4, [0, 0, 0, 0, 0, 0.6]], [0.62, [0, 0, 0, 0, 0, 0.2]], [0.72, [0.0, 0.04, 0, 0, 0, -2.6]], [0.92, [0, 0, 0, 0, 0, -TAU]], [1, [0, 0, 0, 0, 0, -TAU]]] },
    spin: { L: [[0, O], [0.3, [0.05, 0.05, 0, 0.5, 0, 0.1]], [0.75, [0.04, 0.035, 0, 0.3, 0, -0.05]], [1, O]], knife: [[0, O], [0.15, [0, 0, 0, 0, 0, 0.35]], [0.5, [0, 0.2, 0, 0.5, 0, -TAU * 1.1]], [0.85, [0, 0.0, 0, 0, 0, -TAU * 2.02]], [1, [0, 0, 0, 0, 0, -TAU * 2]]], gun: [[0, O], [0.4, [0.012, -0.01, 0, 0.05, 0, -0.12]], [1, O]] },
  },
};
// ---- gun tricks. `gun` is what the gun does, `hand` is where the hands would be if it had stayed in them, `free` is how much each hand lets go
export const PLAY = { rifle: [], needle: [] };
// ---- the rare ones: tricks with the knife when a swap is called back. Each gives the hand, the knife in the hand, and how far it has left the hand (right, up, back)
const bump = (t, a, b) => { const u = clamp((t - a) / (b - a)); return Math.sin(u * Math.PI); }, go = (t, a, b) => ease(clamp((t - a) / (b - a))), RING = 0.074;
const roundRing = (an) => [-RING * Math.sin(an), -RING + RING * Math.cos(an), 0, 0, 0, an]; // turning on one finger through the ring
const show = (t, x = -0.13, y = 0.055, z = 0.03, tip = 0.5, turn = 0.25, roll = 0.1) => { const w = go(t, 0, 0.2) * (1 - go(t, 0.8, 1)); return [x * w, y * w, z * w, tip * w, turn * w, roll * w]; }; // up in front of you, then back
export const TRICKS = [
  { name: 'Ring spin', d: 1.05, L: (t) => { const q = show(t, -0.26, 0.11, -0.03, 1.0, 0.35, 0.1); q[0] += 0.012 * Math.sin(t * 25) * bump(t, 0.15, 0.85); return q; }, knife: (t) => roundRing(TAU * 4 * go(t, 0.12, 0.86)) },
  { name: 'High toss', d: 1.15, L: (t) => { const q = show(t, -0.23, 0.03, 0.0, 0.9, 0.2, 0); q[1] += -0.035 * bump(t, 0.16, 0.34) - 0.03 * bump(t, 0.68, 0.86); return q; }, knife: (t) => [0, 0, 0, 0, 0, TAU * 3 * clamp((t - 0.24) / 0.48), 0, 0.2 * 4 * clamp((t - 0.24) / 0.48) * (1 - clamp((t - 0.24) / 0.48)), 0] },
  { name: 'Spinning top', d: 1.2, L: (t) => { const q = show(t, -0.24, 0.035, 0.0, 1.32, 0.0, 0.0); q[1] += 0.018 * bump(t, 0.2, 0.75); return q; }, knife: (t) => [0, 0.085 * go(t, 0.18, 0.3) * (1 - go(t, 0.68, 0.8)), 0, 0, TAU * 6 * go(t, 0.18, 0.76), 0] },
  { name: 'Across and back', d: 1.2, L: (t) => { const q = show(t, -0.22, 0.045, 0.0, 0.9, 0.2, 0); q[0] += -0.13 * go(t, 0.2, 0.44) * (1 - go(t, 0.62, 0.82)); q[1] += -0.05 * bump(t, 0.18, 0.46); return q; }, knife: (t) => { const u = clamp((t - 0.2) / 0.27), v = clamp((t - 0.52) / 0.26); return [0, 0, 0, 0, 0, TAU * (1.5 * u + 0.5 * go(t, 0.44, 0.54) + 2 * v), 0.13 * (go(t, 0.2, 0.44) - u) , 0.13 * 4 * u * (1 - u) + 0.05 * bump(t, 0.18, 0.46) + 0.12 * 4 * v * (1 - v), 0]; } },
  { name: 'Figure eight', d: 1.3, L: (t) => { const q = show(t, -0.26, 0.09, -0.03, 0.75, 0.2, 0), w = bump(t, 0.12, 0.9), a = t * TAU * 1.5; q[0] += 0.05 * Math.sin(a) * w; q[1] += 0.03 * Math.sin(a * 2) * w; q[5] += -0.9 * Math.sin(a) * w; q[4] += 0.5 * Math.cos(a) * w; return q; }, knife: (t) => roundRing(TAU * (2 * go(t, 0.12, 0.48) - 2 * go(t, 0.5, 0.86))) },
];
const UP = [[0, [0.1, -0.36, 0.08, -0.9, 0.1, -0.5]], [0.2, [0.0, 0.012, 0.0, 0.12, 0, 0.06]], [0.32, [0.012, -0.012, 0, 0, 0, -0.05]], [0.86, [0.012, -0.012, 0, 0, 0, -0.05]], [1, O]], GONE = [[0, O], [0.22, [0.15, -0.34, 0.09, -0.75, -0.2, -0.7]], [1, [0.2, -0.6, 0.12, -0.9, -0.3, -0.9]]];
const LEAVE = [[0, O], [0.84, O], [1, [-0.24, -0.4, 0.05, 0.2, 0, 0.5]]];
const HL = HOLD.needle.L, SIDE = [0.138, -0.15, -0.56].map((v, i) => v - HL[i]), FREE = [0.083, -0.135, -0.44, 0, 0, 0].map((v, i) => v - HL[i]), FLAT = -1.2; // the tricks need room: the hand comes out from under the gun first
TRICKS.forEach((k, i) => { const L = k.L; k.L = (t) => { const q = [...L(t)], e = ease(clamp(t / 0.16)) * (1 - ease(clamp((t - 0.86) / 0.14))); for (let j = 0; j < 6; j++) q[j] += FREE[j] * e; return q; }; const N = k.knife; k.knife = (t) => { const q = [...N(t)]; q[4] += FLAT * ease(clamp(t / 0.16)) * (1 - ease(clamp((t - 0.86) / 0.14))); return q; }; CLIPS.needle[`trick${i}`] = { gun: UP, L: k.L, knife: k.knife }; CLIPS.needle[`solo${i}`] = { gun: GONE, L: k.L, knife: k.knife, leave: LEAVE }; }); // solo: the other gun is the one coming back
// the knife arm lies across under the gun arm. Before it does anything else it comes back to its own side
{ const N = CLIPS.needle, on = { raise: (t) => 1 - ease(clamp((t - 0.45) / 0.5)), drop: (t) => ease(clamp(t / 0.3)), reload: (t) => ease(clamp(t / 0.2)) * (1 - ease(clamp((t - 0.78) / 0.22))), spin: (t) => ease(clamp(t / 0.2)) * (1 - ease(clamp((t - 0.78) / 0.22))) };
  for (const k in on) { const keys = N[k].L; N[k].L = (t) => { const q = [0, 0, 0, 0, 0, 0], e = on[k](t); at(keys, t, q); for (let j = 0; j < 3; j++) q[j] += SIDE[j] * e; return q; }; } }
{
  const w = (t, a = 0.14, b = 0.86) => go(t, 0, a) * (1 - go(t, b, 1)), hold = (t, a, b, c = 0.07) => go(t, a, a + c) * (1 - go(t, b - c, b)), away = (k) => [-0.16 * k, -0.34 * k, 0.24 * k, 0, 0, 0.3 * k], wait = (k) => [-0.14 * k, -0.17 * k, 0.3 * k, 0, 0, 0.15 * k];
  const add = (id, name, d, clip) => { CLIPS[id][`play${PLAY[id].length}`] = clip; PLAY[id].push({ name, d }); };
  // round one finger, flat to you like a propeller
  add('rifle', 'Propeller', 0.95, { gun: (t) => { const k = w(t); return [-0.13 * k, 0.075 * k, -0.3 * k, -TAU * 2 * go(t, 0.1, 0.9), 1.5 * k, 0]; }, hand: (t) => { const k = w(t); return [-0.13 * k, 0.075 * k, -0.3 * k, 0.25 * k, 0.55 * k, 0]; }, L: (t) => away(w(t, 0.12, 0.82)), free: { R: (t) => hold(t, 0.04, 0.96), L: (t) => hold(t, 0, 0.98) }, pose: { R: 'index', L: 'open' } });
  // up, twice over, and down into both hands
  add('rifle', 'High toss', 1.1, { gun: (t) => { const u = clamp((t - 0.17) / 0.62), k = hold(t, 0.12, 0.86, 0.12); return [-0.1 * k, -0.06 * bump(t, 0.02, 0.2) + 1.7 * u * (1 - u) - 0.07 * bump(t, 0.76, 0.94), -0.26 * k, TAU * 2 * u, 1.5 * k, 0]; }, hand: (t) => { const k = hold(t, 0.1, 0.9, 0.12); return [-0.06 * k, 0.02 * k - 0.07 * bump(t, 0.76, 0.96), -0.16 * k, 0.5 * k, 0.2 * k, 0]; }, L: (t) => wait(hold(t, 0.17, 0.84, 0.12)), free: { R: (t) => hold(t, 0.17, 0.82, 0.03), L: (t) => hold(t, 0.17, 0.82, 0.03) }, pose: { R: 'open', L: 'open' } });
  // flat on the palm, three times round
  add('rifle', 'Helicopter', 1.05, { gun: (t) => { const k = w(t); return [-0.12 * k, 0.02 * k, -0.42 * k, 0.16 * k, TAU * 3 * go(t, 0.1, 0.9), 0.1 * Math.sin(t * 22) * k]; }, hand: (t) => { const k = w(t); return [-0.12 * k, -0.015 * k, -0.42 * k, 0.2 * k, 0.25 * k, 0]; }, L: (t) => away(w(t, 0.12, 0.82)), free: { R: (t) => hold(t, 0.04, 0.96), L: (t) => hold(t, 0, 0.98) }, pose: { R: 'open', L: 'open' } });
  // out on the right, behind you, in on the left
  const BACK_OUT = [[0, O], [0.14, [0.03, 0.06, -0.06, 0.35, -0.5, -0.35]], [0.28, [0.2, 0.05, 0.0, 0.2, -1.35, -0.7]], [0.42, [0.62, -0.08, 0.42, 0.1, -2.5, -0.9]], [0.5, [0.9, -0.2, 0.7, 0, -3, -0.9]]], BACK_IN = [[0.5, [-1.1, -0.12, 0.55, 0.1, 2.7, 0.9]], [0.64, [-0.62, 0.0, 0.05, 0.22, 1.9, 0.7]], [0.79, [-0.24, 0.07, -0.12, 0.3, 0.95, 0.35]], [0.92, [-0.01, -0.012, 0, -0.03, 0.03, 0]], [1, O]];
  add('rifle', 'Round the back', 1.15, { gun: (t) => { const q = [0, 0, 0, 0, 0, 0]; at(t < 0.5 ? BACK_OUT : BACK_IN, t, q); return q; }, hand: (t) => { const k = hold(t, 0.42, 0.98, 0.16); return [0.02 * k, -0.02 * k, 0.03 * k, 0.15 * k, 0, 0]; }, L: (t) => (t < 0.5 ? wait(go(t, 0.04, 0.2)) : [0, 0, 0, 0, 0, 0]), free: { R: (t) => (t < 0.45 ? 0 : 1 - go(t, 0.84, 0.95)), L: (t) => (t < 0.5 ? go(t, 0.02, 0.12) : 0) }, pose: { R: 'open', L: 'open' } });
  // a hop, and the gun turns round its own barrel
  add('rifle', 'Log roll', 0.66, { gun: (t) => [-0.02 * w(t), 0.11 * bump(t, 0.08, 0.9) - 0.03 * bump(t, 0, 0.16), -0.06 * w(t), 0.1 * w(t), 0.2 * w(t), TAU * 2 * go(t, 0.08, 0.9)], hand: (t) => [0, -0.02 * w(t), -0.02 * w(t), 0, 0, 0], free: { R: (t) => hold(t, 0.06, 0.92, 0.05), L: (t) => hold(t, 0.06, 0.92, 0.05) }, pose: { R: 'open', L: 'open' } });
  // let it fall, and your foot sends it back
  add('rifle', 'Kick up', 1.15, { gun: (t) => { const f = clamp((t - 0.1) / 0.34), u = clamp((t - 0.44) / 0.44); return [-0.08 * hold(t, 0.1, 0.9, 0.12), t < 0.44 ? -0.95 * f * f : -0.95 + 0.95 * u + 1.05 * u * (1 - u) - 0.05 * bump(t, 0.85, 1), -0.24 * hold(t, 0.1, 0.92, 0.12), t < 0.44 ? -0.9 * f : -0.9 + (TAU * 2 + 0.9) * u, 1.3 * hold(t, 0.12, 0.92, 0.14), 0]; }, hand: (t) => { const k = hold(t, 0.1, 0.92, 0.14); return [-0.04 * k, -0.03 * k - 0.05 * bump(t, 0.85, 1), -0.1 * k, 0.3 * k, 0.1 * k, 0]; }, L: (t) => wait(hold(t, 0.08, 0.92, 0.12)), free: { R: (t) => hold(t, 0.08, 0.9, 0.03), L: (t) => hold(t, 0.08, 0.9, 0.03) }, pose: { R: 'open', L: 'open' } });
  add('needle', 'Finger spin', 0.85, { gun: (t) => { const k = w(t); return [-0.02 * k, 0.05 * k, -0.05 * k, TAU * 3 * go(t, 0.08, 0.92), 0.25 * k, 0]; }, hand: (t) => { const k = w(t); return [-0.02 * k, 0.05 * k, -0.05 * k, 0.15 * k, 0.1 * k, 0]; }, free: { R: (t) => hold(t, 0.03, 0.97) }, pose: { R: 'index' } });
  add('needle', 'Tag toss', 1.0, { gun: (t) => { const u = clamp((t - 0.16) / 0.64); return [-0.03 * w(t), -0.05 * bump(t, 0, 0.2) + 1.35 * u * (1 - u) - 0.05 * bump(t, 0.78, 0.95), -0.08 * w(t), TAU * 2 * u, 1.2 * hold(t, 0.12, 0.86, 0.12), 0]; }, hand: (t) => [0, 0.02 * w(t) - 0.05 * bump(t, 0.78, 0.95), -0.03 * w(t), 0.3 * w(t), 0, 0], free: { R: (t) => hold(t, 0.16, 0.83, 0.03) }, pose: { R: 'open' } });
}
export const TIMES = { rifle: { raise: 0.4, drop: 0.19 }, needle: { raise: 0.42, drop: 0.36, hand: 0.2 }, other: { raise: 0.22, drop: 0.1 } };
const PARTS = { rifle: ['gun', 'R', 'L', 'mag', 'bolt'], needle: ['gun', 'R', 'L', 'knife', 'drum', 'pin'] };

function at(keys, t, out) {
  if (typeof keys === 'function') { const q = keys(t); for (let i = 0; i < q.length; i++) out[i] += q[i]; return; }
  // one smooth line through the moments: slopes from the neighbours, flat at both ends and at a rest
  if (t <= keys[0][0]) { for (let i = 0; i < 6; i++) out[i] += keys[0][1][i]; return; } const n = keys.length; if (t >= keys[n - 1][0]) { for (let i = 0; i < 6; i++) out[i] += keys[n - 1][1][i]; return; }
  let k = 0; while (t > keys[k + 1][0]) k++; const a = keys[k], b = keys[k + 1], p = keys[k - 1], q = keys[k + 2], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
  for (let i = 0; i < 6; i++) { const d = (b[1][i] - a[1][i]) / h; const sl = (l, r) => (l * r <= 0 ? 0 : (2 * l * r) / (l + r)); const m0 = p ? sl((a[1][i] - p[1][i]) / (a[0] - p[0]), d) : 0, m1 = q ? sl(d, (q[1][i] - b[1][i]) / (q[0] - b[0])) : 0; out[i] += (2 * u3 - 3 * u2 + 1) * a[1][i] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b[1][i] + (u3 - u2) * h * m1; }
}
export function mount(rig) { // hang the hands on the gun, and remember where every part rests
  const { gun, L, R, knife } = rig, rf = rig.id === 'rifle'; gun.scale.setScalar(SIZE); if (R) gun.add(R); if (L) { if (rf) gun.add(L); else { L.scale.setScalar(SIZE); L.add(knife); } }
  rig.rest = {}; for (const n of PARTS[rig.id]) { const o = rig[n]; if (!o) continue; o.rotation.order = 'YXZ'; rig.rest[n] = n === 'gun' || n === 'R' || n === 'L' || n === 'knife' ? O : [o.position.x, o.position.y, o.position.z, 0, 0, 0]; }
  if (L && !rf) { const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Qn = THREE.Quaternion; rig.lay = new Qn().setFromAxisAngle(Y, 0.1).multiply(new Qn().setFromAxisAngle(X, -1.5)).multiply(new Qn().setFromAxisAngle(Y, -1.5)); } // each hand keeps to its own side, so no arm ever covers the other, and the blade points straight ahead, like the barrel
  rig.v = {}; rig.off = {}; rig.was = ''; rig.wt = 0; for (const n of PARTS[rig.id]) { rig.v[n] = Array(9).fill(0); rig.off[n] = Array(9).fill(0); } return rig;
}
const fly = new THREE.Vector3(), back = new THREE.Quaternion();
const L_ = (rig, k) => { rig.L.userData.lean = k; if (rig.R) { rig.R.userData.lean = 1; const h = rig.R.children[0], r = rig.gun.rotation; if (h && h.userData.card) h.userData.pose = Math.abs(r.x) + Math.abs(r.z) > 0.5 ? 'index' : 'grip'; } const c = rig.L.children[0]; if (c && c.userData.card) c.userData.pose = k > 0.5 ? 'guard' : 'fist'; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** s: { move, t, aim, run, phase, stride, sway:[x,y], roll, recoil, dip, lift, beat, cut } */
export function drive(rig, s, dt) {
  const id = rig.id, H = HOLD[id], c = s.move ? CLIPS[id][s.move] : null, key = `${s.move || ''}${s.n || 0}`, fresh = key !== rig.was; rig.wt = fresh ? 0 : rig.wt + dt;
  rig.clk = (rig.clk || 0) + dt * 16; const beat = Math.floor(rig.clk); if (fresh || beat !== rig.beat || !s.move || s.cut) { rig.beat = beat; rig.tq = s.t; } // the gun moves on every picture, the hands and what they hold on sixteen a second
  const aim = ease(clamp(s.aim || 0)), run = ease(clamp(s.run || 0)) * (1 - aim), fade = Math.pow(1 - clamp(rig.wt / 0.13), 3);
  for (const n of PARTS[id]) {
    const o = rig[n]; if (!o) continue; const d = [0, 0, 0, 0, 0, 0, 0, 0, 0]; const st = n === 'gun' ? s.t : rig.tq; if (c && c[n]) at(c[n], st, d); if (n === 'L' && c && c.leave) at(c.leave, st, d);
    const off = rig.off[n], v = rig.v[n]; if (fresh) for (let i = 0; i < 9; i++) { off[i] = s.cut ? 0 : i > 2 && i < 6 ? wrap(v[i] - d[i]) : v[i] - d[i]; }
    for (let i = 0; i < 9; i++) { v[i] = d[i] + off[i] * fade; }
    if (n === 'L' && id === 'needle') { rig.cross = 1 - ease(clamp(Math.hypot(v[0], v[1], v[2]) * (1 - aim * 0.9) / 0.12)); L_(rig, rig.cross); }
    const h = H[n], q = [0, 0, 0, 0, 0, 0], rs = rig.rest[n], P = RUN[id][n], A = AIM[id][n];
    for (let i = 0; i < 6; i++) { let w = h[i] + (P ? P[i] * run : 0); if (A) w += (A[i] - w) * aim; q[i] = rs[i] + w + v[i] * (A ? 1 - aim * 0.9 : 1); }
    if (n === 'gun' || (n === 'L' && id === 'needle')) {
      const k = 1 - aim * 0.92, g = n === 'gun', a = Math.sin(s.phase), foot = Math.abs(Math.cos(s.phase)), late = g ? 1 : 0.75;
      q[0] += (s.sway[0] * late + Math.sin(s.phase) * 0.011 * s.stride * (1 - run) + run * a * 0.026) * k; q[1] += (s.sway[1] * late - foot * 0.009 * s.stride * (1 - run) + run * (0.012 - foot * 0.036) + s.beat * 0.0022 + s.dip * 0.5 - s.lift * 0.3) * k; q[2] += (s.recoil * (g ? 0.1 : 0.03) + run * Math.cos(s.phase) * 0.016) * k;
      q[3] += (s.recoil * (g ? 0.16 : 0.02) + s.sway[1] * 1.3 + s.air - s.lift * 0.5 - run * foot * 0.05) * k; q[4] += (s.sway[0] * 1.7 + run * a * 0.07) * k; q[5] += (s.roll + s.beat * 0.008 + run * a * 0.06) * k + Math.sin((s.aim || 0) * Math.PI) * (g ? 0.16 : 0.05);
      if (g) q[1] += Math.sin((s.aim || 0) * Math.PI) * 0.012;
    }
    if (n === 'drum') q[5] += rig.click || 0;
    o.position.set(q[0], q[1], q[2]); o.rotation.set(q[3], q[4], q[5]); if (n === 'L' && rig.lay) o.quaternion.multiply(rig.lay);
    if (n === 'knife') { fly.set(v[6], v[7], v[8]).applyQuaternion(back.copy(rig.L.quaternion).invert()).multiplyScalar(1 / SIZE); o.position.add(fly); rig.away = Math.hypot(v[0] + fly.x, v[1] + fly.y, v[2] + fly.z); const open = rig.away > 0.03, H = rig.L.children; if (H[1]) { H[0].visible = !open; H[1].visible = open; } }
  }
  if (c && c.free) letGo(rig, c, s.t); else if (rig.loose) { for (const n of ['R', 'L']) for (const h of cardsOf(rig[n])) if (h.userData.rest) h.userData.pose = h.userData.rest; rig.loose = false; }
  rig.was = key;
}
const gA = new THREE.Matrix4(), gB = new THREE.Matrix4(), gP = new THREE.Vector3(), gQ = new THREE.Quaternion(), gS = new THREE.Vector3(), gE = new THREE.Euler(0, 0, 0, 'YXZ');
const cardsOf = (o) => { if (!o) return []; if (!o.userData.cards) { const l = []; o.traverse((q) => { if (q.userData.card) l.push(q); }); o.userData.cards = l; } return o.userData.cards; };
/** hands that have let go stay where the gun would have been, and come back to it */
function letGo(rig, c, t) {
  const g = rig.gun, v = rig.v.gun, h = c.hand(t); rig.loose = true;
  gP.set(g.position.x - v[0] + h[0], g.position.y - v[1] + h[1], g.position.z - v[2] + h[2]); gE.set(g.rotation.x - v[3] + h[3], g.rotation.y - v[4] + h[4], g.rotation.z - v[5] + h[5]); gA.compose(gP, gQ.setFromEuler(gE), g.scale);
  g.updateMatrix(); gB.copy(g.matrix).invert().multiply(gA);
  for (const n in c.free) { const o = rig[n], k = clamp(c.free[n](t)); if (!o || o.parent !== g) continue; for (const q of cardsOf(o)) { q.userData.rest = q.userData.rest || (rig.id === 'needle' ? 'grip' : q.userData.pose); q.userData.pose = k > 0.5 ? c.pose[n] : q.userData.rest; } if (k <= 0) continue; o.updateMatrix(); gA.multiplyMatrices(gB, o.matrix).decompose(gP, gQ, gS); o.position.lerp(gP, k); o.quaternion.slerp(gQ, k); }
}
export { damp };
