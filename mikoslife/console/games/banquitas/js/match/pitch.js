// The pitch in metres, for every size of team, and what the weather does to the ball. Shared by the match, the picture and the menus.
// Everything here is live: setPitch() changes the numbers and whoever imported them sees the new ones. Eleven a side is what they start as.
export let N = 11, L = 100, W = 64, HL = 50, HW = 32, SPOT = 11, RING = 9.15, WALLS = 0, EDGE_X = 3.6, EDGE_Z = 3.4;
export const GOAL = { w: 7.32, h: 2.44, d: 2.2 }, BOX = { d: 15.5, w: 38 }, SIX = { d: 5.5, w: 18.3 };
export const WEATHERS = { clear: { name: 'Clear', roll: 1, bounce: 0.62 }, rain: { name: 'Rain', roll: 0.78, bounce: 0.52 }, snow: { name: 'Snow', roll: 1.3, bounce: 0.44 } };
/** the rules of each size. goal: width, height, depth. box: depth, width. free: how far they stand from a free kick. walls: the ball comes back
 *  off the boards, so it never goes out. pace: how fast legs are on a short pitch. save: how much harder it is for a keeper in a small goal */
export const RULES = {
  11: { n: 11, L: 100, W: 64, goal: [7.32, 2.44, 2.2], box: [15.5, 38], six: [5.5, 18.3], spot: 11, ring: 9.15, free: 9, keeper: 1, walls: 0, offside: 1, cards: 1, ref: 1, pace: 1, save: 0 },
  7: { n: 7, L: 60, W: 38, goal: [5.4, 2.1, 1.7], box: [9.5, 21], six: [0, 0], spot: 8, ring: 6, free: 6, keeper: 1, walls: 0, offside: 0, cards: 1, ref: 1, pace: 0.9, save: -0.03 },
  5: { n: 5, L: 40, W: 22, goal: [3.8, 1.95, 1.2], box: [6, 12], six: [0, 0], spot: 6, ring: 3, free: 4, keeper: 1, walls: 0.95, offside: 0, cards: 1, ref: 1, pace: 0.82, save: -0.06 },
  3: { n: 3, L: 28, W: 16, goal: [2.4, 1.4, 0.9], box: [0, 0], six: [0, 0], spot: 0, ring: 2.4, free: 3, keeper: 0, walls: 0.95, offside: 0, cards: 0, ref: 0, pace: 0.76, save: 0 },
  2: { n: 2, L: 22, W: 11, goal: [2.0, 1.3, 0.8], box: [0, 0], six: [0, 0], spot: 0, ring: 1.8, free: 2.6, keeper: 0, walls: 0.95, offside: 0, cards: 0, ref: 0, pace: 0.72, save: 0 },
  1: { n: 1, L: 16, W: 9.6, goal: [1.6, 1.15, 0.7], box: [0, 0], six: [0, 0], spot: 0, ring: 1.4, free: 2.4, keeper: 0, walls: 0.95, offside: 0, cards: 0, ref: 0, pace: 0.7, save: 0 },
};
export const SIZES = [11, 7, 5, 3, 2, 1];
/** n: how many a side. o: a field may have its own length, width and edge {L, W, ex, ez, walls} */
export function setPitch(n = 11, o = {}) {
  const r = RULES[n] || RULES[11]; N = r.n; L = o.L || r.L; W = o.W || r.W; HL = L / 2; HW = W / 2; SPOT = r.spot; RING = r.ring; WALLS = r.walls ? o.walls || r.walls : 0; EDGE_X = r.walls ? -0.3 : o.ex || (n === 11 ? 3.6 : 2.6); EDGE_Z = r.walls ? -0.3 : o.ez || (n === 11 ? 3.4 : 2.4);
  [GOAL.w, GOAL.h, GOAL.d] = r.goal; [BOX.d, BOX.w] = r.box; [SIX.d, SIX.w] = r.six; return r;
}
