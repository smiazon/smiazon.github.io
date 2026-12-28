// What you take into a Snipers match: five classes. Each is a gun with one thing on it, a second gun, something to throw, three perks and three streaks.
// Everything here is numbers and names. game.js applies them, streaks.js runs the streaks, menu.js lets you choose.
import { WEAPONS } from './data.js';

export const PRIMARY = ['mural', 'paperplane', 'echo'], SECOND = ['needle', 'hummingbird'], THROW = ['rose', 'vinyl'];

// `at`: where it goes on the gun
export const PARTS = {
  long: { name: 'Long barrel', at: 'barrel', text: 'Shoots flat for 70 m', d: (w) => ({ ...w, flat: 70, spread: w.spread * 1.15 }) },
  hush: { name: 'Silencer', at: 'barrel', text: 'Your shots stay off their map', d: (w) => ({ ...w, hush: true }) },
  wide: { name: 'Wide glass', at: 'glass', text: 'Less zoom, faster to your eye', d: (w) => ({ ...w, zoom: w.zoom * 1.45, ads: 0.72 }) },
  deep: { name: 'Deep glass', at: 'glass', text: 'More zoom, a little slower', d: (w) => ({ ...w, zoom: w.zoom * 0.68, ads: 1.12 }) },
  tape: { name: 'Grip tape', at: 'grip', text: 'Tighter from the hip', d: (w) => ({ ...w, spread: w.spread * 0.5 }) },
  pull: { name: 'Pull tab', at: 'mag', text: 'Reloads a third faster', d: (w) => ({ ...w, reload: w.reload * 0.66 }) },
  tall: { name: 'Tall mag', at: 'mag', text: 'More in the mag', d: (w) => ({ ...w, mag: Math.round(w.mag * 1.6) }) },
  bolt: { name: 'Light bolt', at: 'bolt', text: 'Fires faster', d: (w) => ({ ...w, cycle: w.cycle * 0.78 }) },
};
export const FITS = Object.keys(PARTS);

export const PERKS = {
  runner: { name: 'Runner', icon: 'fast', text: 'Moves faster', m: { speed: 1.12 } },
  spring: { name: 'Spring', icon: 'back', text: 'One more jump', m: { jumps: 1 } },
  socks: { name: 'Socks', icon: 'board', text: 'They notice you later', m: { quiet: 1 } },
  quick: { name: 'Quick hands', icon: 'hold', text: 'Reloads and aims faster', m: { reload: 0.62, ads: 0.8 } },
  steady: { name: 'Steady', icon: 'steady', text: 'Tighter hip, no shake when hit', m: { spread: 0.7, calm: 1 } },
  pockets: { name: 'Pockets', icon: 'tape', text: 'One more to throw', m: { extra: 1 } },
  early: { name: 'Head start', icon: 'bolt', text: 'Streaks cost one less', m: { cheap: 1 } },
  ghost: { name: 'Unseen', icon: 'ghost', text: 'Hidden from their UAV', m: { ghost: 1 } },
  mend: { name: 'Mend', icon: 'flower', text: 'Heals twice as fast', m: { heal: 2 } },
  ears: { name: 'Good ears', icon: 'eye', text: 'Anyone near shows on the map', m: { ears: 14 } },
};

// None of these kills anyone for you. The last one is always there, and it ends the match
export const STREAKS = {
  uav: { n: 3, name: 'UAV', icon: 'plane', text: 'Sweeps the map for 30 s', time: 30 },
  sniff: { n: 4, name: 'Miko', icon: 'paw', text: 'She finds the nearest one and points', time: 30 },
  box: { n: 5, name: 'Care package', icon: 'crate', text: 'Every perk until you die' },
  copy: { n: 6, name: 'Double take', icon: 'double', text: 'Two of you run ahead. Whoever shoots one is marked', time: 25 },
  flock: { n: 7, name: 'Flock', icon: 'bird', text: 'Birds land and watch. You see who they see', time: 35 },
  rewind: { n: 8, name: 'Rewind', icon: 'turn', text: 'Your next death is taken back' },
  uav2: { n: 9, name: 'Advanced UAV', icon: 'lens', text: 'Everyone, all the time, for 30 s', time: 30 },
  aura: { n: 11, name: 'Aura', icon: 'shades', text: 'Everything 1.5 times better for 30 s', time: 30 },
  nuke: { n: 25, name: 'Tactical nuke', icon: 'nuke', text: 'Ends the match' },
};
export const PICKS = Object.keys(STREAKS).filter((k) => k !== 'nuke');

const DEF = [
  { name: 'Rooftop', a: 'mural', fit: ['long'], b: 'needle', c: 'rose', perks: ['runner', 'quick', 'early'], streaks: ['uav', 'box', 'aura'] },
  { name: 'Sprinter', a: 'paperplane', fit: ['wide'], b: 'hummingbird', c: 'rose', perks: ['spring', 'quick', 'mend'], streaks: ['uav', 'copy', 'rewind'] },
  { name: 'Quiet', a: 'mural', fit: ['hush'], b: 'needle', c: 'rose', perks: ['socks', 'steady', 'ghost'], streaks: ['sniff', 'flock', 'uav2'] },
  { name: 'Bouncer', a: 'echo', fit: ['tall'], b: 'needle', c: 'vinyl', perks: ['spring', 'pockets', 'ears'], streaks: ['sniff', 'box', 'rewind'] },
  { name: 'Showboat', a: 'paperplane', fit: ['tape'], b: 'needle', c: 'vinyl', perks: ['runner', 'steady', 'early'], streaks: ['box', 'aura', 'uav2'] },
];
const one = (v, l, d) => (l.includes(v) ? v : d);
/** five good classes, whatever was saved */
export function classes(p) {
  const L = Array.isArray(p.classes) ? p.classes : [];
  p.classes = DEF.map((d, i) => {
    const s = L[i] && typeof L[i] === 'object' ? L[i] : {}, three = (v, ok, d) => { const l = Array.isArray(v) ? [...new Set(v.filter(ok))].slice(0, 3) : []; return l.length === 3 ? l : [...d]; };
    return { name: typeof s.name === 'string' && s.name.trim() ? s.name.slice(0, 14) : d.name, a: one(s.a, PRIMARY, d.a), b: one(s.b, SECOND, d.b), c: one(s.c, THROW, d.c), fit: [one(Array.isArray(s.fit) ? s.fit[0] : '', FITS, d.fit[0])], perks: three(s.perks, (k) => PERKS[k], d.perks), streaks: three(s.streaks, (k) => PICKS.includes(k), d.streaks) };
  });
  p.classAt = Number.isInteger(p.classAt) && p.classAt >= 0 && p.classAt < DEF.length ? p.classAt : 0; return p.classes;
}
/** the next thing in a list that is allowed */
export function turn(list, v, d, ok = () => true) { let i = list.indexOf(v); for (let k = 0; k < list.length; k++) { i = (i + d + list.length) % list.length; if (ok(list[i])) return list[i]; } return v; }

export const gunWith = (id, fit) => fit.filter(Boolean).reduce((w, k) => PARTS[k].d(w), WEAPONS[id]);
/** the three things in your hands, as the match wants them */
export const slotsOf = (c) => [{ id: c.a, fit: [...c.fit], def: gunWith(c.a, c.fit) }, { id: c.b, fit: [], def: WEAPONS[c.b] }, { id: c.c, fit: [], def: WEAPONS[c.c] }];

const NONE = { speed: 1, jumps: 0, quiet: 0, reload: 1, ads: 1, spread: 1, calm: 0, extra: 0, cheap: 0, ghost: 0, heal: 1, ears: 0, assist: 1, leap: 1, cycle: 1, tough: 1, hide: 0 };
export const none = () => ({ ...NONE });
/** perks added up. aura: 1.5 times everything, on top */
export function powers(list, aura = false) {
  const m = none(); for (const k of list) for (const [n, v] of Object.entries(PERKS[k].m)) m[n] = ['speed', 'reload', 'ads', 'spread', 'heal'].includes(n) ? m[n] * v : m[n] + v;
  if (aura) { m.speed *= 1.5; m.leap = 1.5; m.reload /= 1.5; m.ads /= 1.5; m.spread /= 1.5; m.cycle /= 1.5; m.heal *= 1.5; m.assist = 1.5; m.tough = 1.5; m.hide = 1; m.calm = 1; }
  return m;
}
