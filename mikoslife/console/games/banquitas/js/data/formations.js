// Eleven places on the grass. x 0 own goal line .. 1 theirs, y 0 left .. 1 right (as the side attacks)
const F = (id, rows) => ({ id, slots: rows.map(([pos, x, y]) => ({ pos, x, y })) });
export const FORMATIONS = [
  F('4-4-2', [['GK', 0.03, 0.5], ['LB', 0.22, 0.14], ['CB', 0.17, 0.37], ['CB', 0.17, 0.63], ['RB', 0.22, 0.86], ['LM', 0.48, 0.1], ['CM', 0.42, 0.38], ['CM', 0.42, 0.62], ['RM', 0.48, 0.9], ['ST', 0.72, 0.38], ['ST', 0.72, 0.62]]),
  F('4-3-3', [['GK', 0.03, 0.5], ['LB', 0.23, 0.13], ['CB', 0.17, 0.37], ['CB', 0.17, 0.63], ['RB', 0.23, 0.87], ['CDM', 0.34, 0.5], ['CM', 0.46, 0.3], ['CM', 0.46, 0.7], ['LW', 0.7, 0.14], ['ST', 0.76, 0.5], ['RW', 0.7, 0.86]]),
  F('4-2-3-1', [['GK', 0.03, 0.5], ['LB', 0.22, 0.13], ['CB', 0.17, 0.37], ['CB', 0.17, 0.63], ['RB', 0.22, 0.87], ['CDM', 0.35, 0.36], ['CDM', 0.35, 0.64], ['LM', 0.57, 0.14], ['CAM', 0.58, 0.5], ['RM', 0.57, 0.86], ['ST', 0.76, 0.5]]),
  F('3-5-2', [['GK', 0.03, 0.5], ['CB', 0.17, 0.25], ['CB', 0.15, 0.5], ['CB', 0.17, 0.75], ['LM', 0.45, 0.08], ['CM', 0.4, 0.33], ['CDM', 0.33, 0.5], ['CM', 0.4, 0.67], ['RM', 0.45, 0.92], ['ST', 0.72, 0.38], ['ST', 0.72, 0.62]]),
  F('4-1-2-1-2', [['GK', 0.03, 0.5], ['LB', 0.23, 0.14], ['CB', 0.17, 0.37], ['CB', 0.17, 0.63], ['RB', 0.23, 0.86], ['CDM', 0.32, 0.5], ['CM', 0.45, 0.27], ['CM', 0.45, 0.73], ['CAM', 0.59, 0.5], ['ST', 0.74, 0.36], ['ST', 0.74, 0.64]]),
  F('5-3-2', [['GK', 0.03, 0.5], ['LB', 0.25, 0.09], ['CB', 0.16, 0.3], ['CB', 0.14, 0.5], ['CB', 0.16, 0.7], ['RB', 0.25, 0.91], ['CM', 0.43, 0.27], ['CDM', 0.38, 0.5], ['CM', 0.43, 0.73], ['ST', 0.71, 0.38], ['ST', 0.71, 0.62]]),
  F('3-4-3', [['GK', 0.03, 0.5], ['CB', 0.18, 0.25], ['CB', 0.15, 0.5], ['CB', 0.18, 0.75], ['LM', 0.46, 0.1], ['CM', 0.4, 0.38], ['CM', 0.4, 0.62], ['RM', 0.46, 0.9], ['LW', 0.7, 0.18], ['ST', 0.76, 0.5], ['RW', 0.7, 0.82]]),
];
export const FORM = Object.fromEntries(FORMATIONS.map((f) => [f.id, f]));
/** the smaller games, two or three shapes each. Three, two and one a side play without a keeper */
export const FEW = {
  7: [F('2-3-1', [['GK', 0.03, 0.5], ['CB', 0.2, 0.28], ['CB', 0.2, 0.72], ['CM', 0.42, 0.5], ['LM', 0.5, 0.12], ['RM', 0.5, 0.88], ['ST', 0.76, 0.5]]), F('3-2-1', [['GK', 0.03, 0.5], ['LB', 0.23, 0.16], ['CB', 0.18, 0.5], ['RB', 0.23, 0.84], ['CM', 0.48, 0.3], ['CM', 0.48, 0.7], ['ST', 0.76, 0.5]]), F('2-2-2', [['GK', 0.03, 0.5], ['CB', 0.2, 0.28], ['CB', 0.2, 0.72], ['CM', 0.44, 0.25], ['CM', 0.44, 0.75], ['ST', 0.74, 0.34], ['ST', 0.74, 0.66]])],
  5: [F('1-2-1', [['GK', 0.03, 0.5], ['CB', 0.2, 0.5], ['LM', 0.5, 0.14], ['RM', 0.5, 0.86], ['ST', 0.78, 0.5]]), F('2-2', [['GK', 0.03, 0.5], ['CB', 0.22, 0.27], ['CB', 0.22, 0.73], ['ST', 0.7, 0.27], ['ST', 0.7, 0.73]])],
  3: [F('1-2', [['CB', 0.18, 0.5], ['LW', 0.62, 0.18], ['RW', 0.62, 0.82]]), F('2-1', [['CB', 0.24, 0.25], ['CB', 0.24, 0.75], ['ST', 0.72, 0.5]])],
  2: [F('1-1', [['CB', 0.24, 0.5], ['ST', 0.68, 0.5]]), F('Side by side', [['LM', 0.45, 0.22], ['RM', 0.45, 0.78]])],
  1: [F('Alone', [['ST', 0.4, 0.5]])],
};
export const LINE = { GK: 0, LB: 1, CB: 1, RB: 1, CDM: 2, CM: 2, LM: 2, RM: 2, CAM: 3, LW: 3, RW: 3, ST: 4 };
const NEAR = { LB: 'RB CB LM', RB: 'LB CB RM', CB: 'LB RB CDM', CDM: 'CM CB', CM: 'CDM CAM LM RM', CAM: 'CM ST LW RW', LM: 'LW RM CM LB', RM: 'RW LM CM RB', LW: 'LM RW ST', RW: 'RM LW ST', ST: 'CAM LW RW', GK: '' };
/** how well a player fits a place: 3 his own, 2 close, 0 lost */
export const fit = (slot, pos) => (slot === pos ? 3 : (NEAR[slot] || '').split(' ').includes(pos) ? 2 : slot === 'GK' || pos === 'GK' ? 0 : Math.abs(LINE[slot] - LINE[pos]) <= 1 ? 1 : 0);
/** who stands next to whom, for the lines between the cards */
for (const f of FORMATIONS) { const L = [], S = f.slots; for (let i = 0; i < 11; i++) { const near = S.map((s, j) => [j, Math.hypot((s.x - S[i].x) * 1.15, s.y - S[i].y)]).filter((q) => q[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, i ? 3 : 2); for (const [j, d] of near) if (d < 0.5 && !L.some((l) => (l[0] === i && l[1] === j) || (l[0] === j && l[1] === i))) L.push([i, j]); } f.links = L; }
