// The ladder. Twenty five contracts on five sides, a finale, and a new one every night.
// A contract counts kills that satisfy `want`; star one is finishing, two is pace, three is style.
import { rand } from './art.js';

const has = (...t) => (k) => t.every((x) => k.tags.has(x));
const any = () => true;
const under = (s) => ({ text: `Under ${s} s`, pace: s, ok: (r) => r.done && r.t <= s, dead: (r) => r.t > s });
const each = (n, text, f) => ({ text, n, count: (r) => r.kills.filter(f).length, ok: (r) => r.kills.filter(f).length >= n, dead: () => false });
const unseen = { text: 'Never exposed', ok: (r) => r.exposed === 0, dead: (r) => r.exposed > 0 };
const misses = (n) => ({ text: n ? `Miss ${n} at most` : 'Miss nothing', ok: (r) => r.misses <= n, dead: (r) => r.misses > n });
const points = (n) => ({ text: `${n.toLocaleString('en-US')} points`, points: n, ok: (r) => r.score >= n, dead: () => false });

export const SIDES = [
  { id: 'A', map: 'starry', need: 0 }, { id: 'B', map: 'crosswalk', need: 6 }, { id: 'C', map: 'sunflower', need: 15 }, { id: 'D', map: 'tide', need: 0 }, { id: 'E', map: 'snow', need: 8 },
];

export const CONTRACTS = [
  { id: 'a1', name: 'Warm up', map: 'starry', line: 'Take out 8 Watchers', n: 8, want: any, time: 110, pool: { watcher: 7 }, marks: [under(40), misses(2)] },
  { id: 'a2', name: 'Off the ground', map: 'starry', line: '6 kills while airborne', n: 6, want: (k) => k.air, time: 110, pool: { watcher: 7 }, marks: [under(45), each(2, 'Two off a kickflip', has('kickflip'))] },
  { id: 'a3', name: 'Blank glass', map: 'starry', line: '5 kills without the scope', n: 5, want: has('noscope'), time: 110, pool: { watcher: 8 }, marks: [under(40), each(1, 'One from 20 m or more', (k) => k.tags.has('noscope') && k.dist >= 20)] },
  { id: 'a4', name: 'Half turn', map: 'starry', line: '4 trickshots, 180° or more', n: 4, want: (k) => k.spin >= 180 && k.air, time: 120, pool: { watcher: 8 }, marks: [under(50), each(1, 'One full 360°', (k) => k.spin >= 345 && k.air)] },
  { id: 'a5', name: 'Quiet yard', map: 'starry', line: '10 Watchers. Exposed once, it ends', n: 10, want: any, time: 120, strict: true, pool: { watcher: 9 }, marks: [under(60), points(3500)] },

  { id: 'b1', name: 'Rush hour', map: 'crosswalk', line: '7 flyers, on the wing', n: 7, want: (k) => k.kind === 'courier', time: 110, pool: { courier: 5, watcher: 2 }, marks: [under(50), each(3, 'Three from the air', (k) => k.kind === 'courier' && k.air)] },
  { id: 'b2', name: 'Plywood', map: 'crosswalk', line: '4 kills through the boards', n: 4, want: has('through'), time: 120, screened: true, pool: { watcher: 8 }, marks: [under(50), each(1, 'One without the scope', has('through', 'noscope'))] },
  { id: 'b3', name: 'Brass section', map: 'crosswalk', line: '3 kills off the brass', n: 3, want: has('bank'), time: 130, pool: { watcher: 9 }, marks: [under(60), each(1, 'One from the air', (k) => k.tags.has('bank') && k.air)] },
  { id: 'b4', name: 'Eyes shut', map: 'crosswalk', line: '6 Shutters. They open to look at you', n: 6, want: (k) => k.kind === 'shutter', time: 130, pool: { shutter: 5 }, marks: [under(70), unseen] },
  { id: 'b5', name: 'Hit a five', map: 'crosswalk', line: '5 kills inside 6 seconds', n: 5, streak: true, want: any, time: 120, pool: { watcher: 10, courier: 2 }, marks: [under(35), points(4500)] },

  { id: 'c1', name: 'First wind', map: 'sunflower', line: '3 lookouts, past the wall', n: 3, want: (k) => k.kind === 'far', time: 120, wind: [5, 0.2, 0], pool: { far: 3, watcher: 3 }, marks: [under(45), misses(1)] },
  { id: 'c2', name: 'Double act', map: 'sunflower', line: '3 pairs of Twins, both within 2 seconds', n: 3, pairs: true, want: (k) => k.pair, time: 130, pool: { twin: 6 }, marks: [under(60), unseen] },
  { id: 'c3', name: 'Cut flowers', map: 'sunflower', line: '8 kills, thrown only', n: 8, want: (k) => k.thrown, time: 130, tape: 'throws', pool: { watcher: 9 }, marks: [under(65), each(2, 'Two off a bounce', has('ricochet'))] },
  { id: 'c4', name: 'Crosswind', map: 'sunflower', line: '5 lookouts. The wind turns', n: 5, want: (k) => k.kind === 'far', time: 130, wind: [9, 0.5, 0.16], pool: { far: 4, watcher: 4 }, marks: [under(70), each(1, 'One from the air', (k) => k.kind === 'far' && k.air)] },
  { id: 'c5', name: 'Whole album', map: 'sunflower', line: '12,000 points. Never the same trick twice', n: 12000, score: true, want: any, time: 150, wind: [4, 0.4, 0.05], pool: { watcher: 6, courier: 2, shutter: 1, twin: 2, far: 1 }, marks: [points(18000), points(26000)] },

  { id: 'd1', name: 'Low water', map: 'tide', line: '6 kills with a board under you', n: 6, want: (k) => k.roll, time: 120, pool: { watcher: 8 }, marks: [under(50), each(2, 'Two off a kickflip', has('kickflip'))] },
  { id: 'd2', name: 'Handrail', map: 'tide', line: '2 kills while you grind', n: 2, want: has('grind'), time: 130, pool: { watcher: 10 }, marks: [under(50), each(1, 'One without the scope', has('grind', 'noscope'))] },
  { id: 'd3', name: 'Off the seawall', map: 'tide', line: '3 kills off the lip of a ramp', n: 3, want: has('vert'), time: 130, pool: { watcher: 10 }, marks: [under(60), each(1, 'One with a 180° or more', (k) => k.tags.has('vert') && k.spin >= 165)] },
  { id: 'd4', name: 'Gulls', map: 'tide', line: '8 flyers, on the wing', n: 8, want: (k) => k.kind === 'courier', time: 120, pool: { courier: 6, watcher: 3 }, marks: [under(55), misses(4)] },
  { id: 'd5', name: 'High water', map: 'tide', line: '9,000 points. Never the same trick twice', n: 9000, score: true, want: any, time: 140, wind: [5, 0.4, 0.05], pool: { watcher: 8, courier: 3, far: 1 }, marks: [points(14000), points(20000)] },

  { id: 'e1', name: 'First tracks', map: 'snow', line: '10 Watchers before the lifts open', n: 10, want: any, time: 110, pool: { watcher: 10 }, marks: [under(45), misses(3)] },
  { id: 'e2', name: 'Woodpile', map: 'snow', line: '4 kills through the boards', n: 4, want: has('through'), time: 120, screened: true, pool: { watcher: 9 }, marks: [under(50), each(1, 'One off a kickflip', has('through', 'kickflip'))] },
  { id: 'e3', name: 'Switchback', map: 'snow', line: '3 trickshots, 360° or more', n: 3, want: (k) => k.spin >= 345 && k.air, time: 130, pool: { watcher: 10 }, marks: [under(60), each(1, 'One 540°', (k) => k.spin >= 525 && k.air)] },
  { id: 'e4', name: 'White out', map: 'snow', line: '4 lookouts. The wind will not sit still', n: 4, want: (k) => k.kind === 'far', time: 130, wind: [10, 0.6, 0.2], pool: { far: 4, watcher: 4 }, marks: [under(70), each(1, 'One from the air', (k) => k.kind === 'far' && k.air)] },
  { id: 'e5', name: 'Last lift', map: 'snow', line: '5 kills inside 6 seconds', n: 5, streak: true, want: any, time: 120, pool: { watcher: 11, courier: 2 }, marks: [under(35), unseen] },

  { id: 'z1', name: 'The Director', map: 'starry', line: 'It has been watching the whole time', boss: true, n: 8, want: () => false, time: 300, finale: true, wind: [3, 0.4, 0.05], pool: { watcher: 3 }, marks: [under(150), unseen] },
];
export const FINALE_NEED = 24;
export const byId = (id) => CONTRACTS.find((c) => c.id === id);
export const sideOf = (s) => CONTRACTS.filter((c) => c.id[0] === s.toLowerCase());

export const starsOf = (p) => Object.values(p.contracts || {}).reduce((n, r) => n + bits(r.s), 0);
export const bits = (m) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);
export function isOpen(p, c) {
  if (c.finale) return starsOf(p) >= FINALE_NEED;
  const side = SIDES.find((s) => s.id === c.id[0].toUpperCase());
  if (starsOf(p) < side.need) return false;
  const l = sideOf(side.id), i = l.indexOf(c);
  return i === 0 || !!(p.contracts?.[l[i - 1].id]?.s & 1);
}
export const nextOpen = (p) => CONTRACTS.find((c) => isOpen(p, c) && !(p.contracts?.[c.id]?.s & 1)) || CONTRACTS.find((c) => isOpen(p, c) && bits(p.contracts[c.id].s) < 3) || CONTRACTS[0];

// ---- tonight: the same for the whole evening, different tomorrow -----------------
const A = ['Slow', 'Paper', 'Velvet', 'Broken', 'Second', 'Golden', 'Quiet', 'Crooked', 'Electric', 'Borrowed', 'Late', 'Silver', 'Loose', 'Tall'];
const B = ['thunder', 'moon', 'static', 'staircase', 'encore', 'weather', 'signal', 'postcard', 'chorus', 'lantern', 'rooftop', 'echo', 'mile', 'garden'];
const TWISTS = [
  { line: (n) => `${n} kills while airborne`, n: 7, want: (k) => k.air, pool: { watcher: 6, courier: 2 } },
  { line: (n) => `${n} kills without the scope`, n: 6, want: has('noscope'), pool: { watcher: 7, courier: 1 } },
  { line: (n) => `${n} trickshots, 180° or more`, n: 4, want: (k) => k.spin >= 180 && k.air, pool: { watcher: 8 } },
  { line: (n) => `${n} kills through the boards`, n: 4, want: has('through'), screened: true, pool: { watcher: 9 } },
  { line: (n) => `${n} kills off the brass`, n: 3, want: has('bank'), pool: { watcher: 9 } },
  { line: (n) => `${n} lookouts, in the wind`, n: 4, want: (k) => k.kind === 'far', wind: [8, 0.4, 0.12], pool: { far: 4, watcher: 3 } },
  { line: (n) => `${n} thrown kills`, n: 7, want: (k) => k.thrown, tape: 'throws', pool: { watcher: 8 } },
  { line: (n) => `${n} flyers`, n: 7, want: (k) => k.kind === 'courier', pool: { courier: 5, watcher: 3 } },
  { line: (n) => `${n} kills off a wall, a ledge or the board`, n: 5, want: (k) => ['wallride', 'hanging', 'kickflip', 'rolling'].some((t) => k.tags.has(t)), pool: { watcher: 8 } },
  { line: (n) => `${n} kills out of a flip`, n: 4, want: has('bodyflip'), pool: { watcher: 8 } },
  { line: (n) => `${n} kills straight after a gun trick`, n: 5, want: has('gunplay'), pool: { watcher: 8 } },
  { line: (n) => `${n} Shutters`, n: 6, want: (k) => k.kind === 'shutter', solo: true, pool: { shutter: 5, watcher: 1 } },
];
const day = (d) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
export function tonight(date = new Date()) {
  const id = day(date), r = rand(id * 31 + 7); r(); r();
  const pick = (l) => l[Math.floor(r() * l.length)];
  const t = pick(TWISTS), map = pick(['starry', 'crosswalk', 'sunflower', 'tide', 'snow']), name = `${pick(A)} ${pick(B)}`, strict = r() > 0.75 && !t.solo;
  return { ...t, id: 'n' + id, day: id, nightly: true, name, map, strict, line: t.line(t.n) + (strict ? '. Exposed once, it ends' : ''), time: 120, wind: t.wind || (r() > 0.6 ? [4, 0.4, 0.06] : null), marks: [under(50), points(4000)] };
}

// ---- tricks ------------------------------------------------------------------------
// id, what the board calls it, what it is worth. Repeating yourself inside a chain pays less and less.
export const TRICKS = {
  noscope: ['No scope', 150], quick: ['Quickscope', 100], through: ['Through the boards', 200], bank: ['Off the brass', 250], ricochet: ['Bounce', 150], collateral: ['Two for one', 300],
  kickflip: ['Kickflip', 150], wallride: ['Wall ride', 120], hanging: ['Hanging', 100], sliding: ['Sliding', 80], rolling: ['Rolling', 80], grind: ['On a rail', 180], vert: ['Off the lip', 180], airborne: ['Airborne', 50],
  thrown: ['Thrown', 100], swap: ['Fast hands', 80], behind: ['From behind', 60], moving: ['On the move', 80], far: ['Lookout', 300], pair: ['Both of them', 200], blind: ['Blind', 150], buzzer: ['At the buzzer', 200], opened: ['Eye to eye', 120], bodyflip: ['Flip', 200], gunplay: ['Gun trick', 120],
};
export const spinName = (d) => (d >= 1060 ? `${Math.floor((d + 20) / 180) * 180}°` : d >= 880 ? '900°' : d >= 700 ? '720°' : d >= 525 ? '540°' : d >= 345 ? '360°' : d >= 260 ? '270°' : '180°');
export const spinPoints = (d) => Math.round(d / 90) * 90;
export const UNLOCKS = [[10, 'Hidden track', 'The Echo .30 bounces off anything'], [15, 'Your own tape', 'Any three weapons']];
