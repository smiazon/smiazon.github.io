// ============================================================================
//  The town's small sounds, spaced out (2026-12-28, the owner: "please take care of the sounds, the amount of times i hear bells and the same sound
//  repeat in saint paul west is ridiculous ... add more and space it out evenly so its not overloading, also bells should only sound near churches ...
//  same with near the water i hear that sqweak alot ... also near the circus i hear the same sounds over and over").
//  Before this every kind of sound rolled its own dice every second and a half, so by the water a door hinge creaked five times a minute, a terrace's
//  one glass rang fourteen times, and a church rang every half minute as far as Saint-Paul. Now one hand plays them:
//    - one sound at a time, a few seconds apart, and after five or six of them a real pause where only the street's own bed is heard;
//    - each kind rests after it has played (REST, seconds), and never the same family three times running;
//    - every kind has several takes (audio/free/CREDITS.md), and one that hasn't been heard for long comes first;
//    - people, wheels and bicycles pass by: the sound moves along the street past her;
//    - bells only at the three churches, close by, three strokes, minutes apart (and the noon and six o'clock ones, no farther).
//  gate() does the same for the sounds the animals and people of the scene make themselves. AU.simT: a clock for tests; AU.dry: nothing is heard,
//  AU.log only says what would have been.
// ============================================================================
import { AU, sfx } from './audio.js';
import { TOD } from './daytime.js';
import { emit as sigEmit } from './signals.js';
import { geo } from './world.js';
import { playStreetGuitar } from './streetguitar.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
const now = () => AU.simT ?? performance.now() / 1000;
export const ST = { next: 0, rest: {}, last: {}, fam: [], run: 0, n: 0, act: null, said: '' };
if (typeof window !== 'undefined') window.__street = ST;

/* where Miko stands, put together once a tick */
function here() {
  const N = AU.near || {}, SP = AU.spots || {}, P = AU.listener || { x: 0, z: 0 }, W = AU.W || {}, h = TOD.h;
  return { N, SP, P, W, h, z: AU.zone, ld: AU.loud ?? 0.3, busy: AU.busy ?? 0.3, night: !!AU.night, day: h >= 7 && h < 20, snow: AU.snowAmt || 0, rain: AU.rainAmt || 0, small: clamp(1.15 - 0.65 * (AU.loud ?? 0.3), 0.5, 1), street: 0.55 + 0.6 * (AU.loud ?? 0.3) };
}
const jit = (p, d) => [p[0] + rnd(-d, d), p[1] + rnd(-d, d)];
const ring = (P, a, b) => { const t = Math.random() * 6.283, r = rnd(a, b); return [P.x + Math.cos(t) * r, P.z + Math.sin(t) * r]; };
const along = (g, sp) => { const u = clamp(g.u + rnd(-sp, sp), 0, g.l); return [g.ax + g.tx * u, g.az + g.tz * u]; };
/* somebody goes by: from one end of the street to the other, a little to the side of her */
function pass(H, type, o = {}) { const g = H.SP.road || H.SP.square, s = Math.random() < 0.5 ? -1 : 1, r = o.r || 15; let tx, tz, bx, bz;
  if (g) { tx = g.tx * s; tz = g.tz * s; bx = g.x; bz = g.z; } else { const a = Math.random() * 6.283; tx = Math.cos(a); tz = Math.sin(a); bx = H.P.x - tz * 4; bz = H.P.z + tx * 4; }
  const sx = g ? -g.tz * rnd(2.5, 4) * (Math.random() < 0.5 ? -1 : 1) : 0, sz = g ? g.tx * rnd(2.5, 4) * (Math.random() < 0.5 ? -1 : 1) : 0;
  sfx(type, bx - tx * r + sx, bz - tz * r + sz, { vol: o.vol || 1, range: 0, reach: o.reach || 30, to: [bx + tx * r + sx, bz + tz * r + sz] }); }
const terrace = H => H.SP.pjc && H.SP.pjc.length ? [pick(H.SP.pjc)].map(c => [c.x, c.z])[0] : H.SP.cafes && H.SP.cafes.length ? pick(H.SP.cafes) : null;
const open = H => H.day || H.h < 23.5;

/* the kinds. f: its family; rest: seconds before it may play again; w: how likely here and now (0: not here); go: play it */
const K = {
  /* the water: soft laps, gulls out over it, steps on a pontoon, an engine far out. No creaking hull any more: it was a door */
  lap: { f: 'water', rest: [24, 55], w: H => H.SP.water && H.SP.wd < 20 ? 0.9 * (1 - H.SP.wd / 24) : 0, go: H => sfx('lap', ...jit(H.SP.water, 4)) },
  gull: { f: 'birds', rest: [38, 105], w: H => H.SP.water && H.SP.wd < 90 && H.snow < 0.8 ? (H.night ? 0.25 : 0.9) * (1 - H.SP.wd / 110) : 0, go: H => sfx('gull', ...jit(H.SP.water, 18), { vol: 0.8 }) },
  dock: { f: 'water', rest: [80, 190], w: H => (H.W.marina || 0) > 0.2 ? 0.7 : 0, go: H => sfx('dock', ...(H.SP.water ? jit(H.SP.water, 5) : ring(H.P, 6, 14))) },
  boat: { f: 'far', rest: [170, 380], w: H => H.SP.far && H.SP.wd < 70 ? 0.5 : 0, go: H => sfx('boat', ...H.SP.far) },
  /* the terraces: glasses, plates, a spoon, somebody pouring, talk, a laugh */
  glass: { f: 'table', rest: [20, 48], w: H => terrace(H) && open(H) ? 0.8 : 0, go: H => sfx(Math.random() < 0.2 ? 'clink' : 'glass', ...jit(terrace(H), 2.5), { vol: H.small }) },
  plates: { f: 'table', rest: [30, 80], w: H => terrace(H) && open(H) ? 0.6 : 0, go: H => sfx('plates', ...jit(terrace(H), 2.5), { vol: H.small }) },
  stir: { f: 'table', rest: [70, 170], w: H => terrace(H) && H.day ? 0.45 : 0, go: H => sfx('stir', ...jit(terrace(H), 2), { vol: H.small }) },
  pour: { f: 'table', rest: [90, 210], w: H => terrace(H) && open(H) ? 0.4 : 0, go: H => sfx('pour', ...jit(terrace(H), 2), { vol: H.small }) },
  tabletalk: { f: 'voices', rest: [26, 60], w: H => terrace(H) && open(H) ? 0.8 : 0, go: H => sfx(voice(['murmur', 'talk', 'chatter']), ...jit(terrace(H), 4), { vol: H.street }) },
  laugh: { f: 'voices', rest: [75, 190], w: H => open(H) && (terrace(H) || H.busy > 0.5) ? (H.h > 17 ? 0.6 : 0.35) : 0, go: H => sfx('laugh', ...(terrace(H) ? jit(terrace(H), 4) : ring(H.P, 12, 22)), { vol: 0.8 }) },
  /* people in the street, by how busy it is */
  voices: { f: 'voices', rest: [30, 75], w: H => H.busy > 0.6 ? 0.9 : H.busy > 0.25 ? 0.6 : 0.2, go: H => sfx(voice(H.busy > 0.25 ? ['talk', 'chatter', 'murmur'] : ['murmur']), ...ring(H.P, H.busy > 0.6 ? 9 : 14, 24), { vol: H.street }) },
  heels: { f: 'passing', rest: [45, 115], w: H => H.busy > 0.12 && H.snow < 0.3 ? 0.35 + 0.5 * H.busy : 0, go: H => pass(H, 'heels', { r: 13 }) },
  suitcase: { f: 'passing', rest: [170, 420], w: H => H.day && H.snow < 0.2 && (H.z === 'old' || H.z === 'plat') ? 0.45 : 0, go: H => pass(H, 'suitcase', { r: 13 }) },
  bikepass: { f: 'passing', rest: [80, 200], w: H => H.SP.road && H.snow < 0.2 ? (H.day ? 0.55 : 0.25) : 0, go: H => pass(H, 'bikepass', { r: 20, reach: 34 }) },
  bikebell: { f: 'passing', rest: [200, 480], w: H => H.SP.road && H.day && (H.z === 'plat' || H.z === 'east') ? 0.4 : 0, go: H => sfx('bikebell', ...along(H.SP.road, 20), { vol: 0.8 }) },
  /* the shops' day: a broom before the door in the morning, the shutter up and down, a door, keys at night */
  broom: { f: 'work', rest: [90, 220], w: H => H.SP.front && H.h > 6 && H.h < 11 && H.snow < 0.3 && H.rain < 0.2 ? 0.7 : 0, go: H => sfx('broom', ...H.SP.front, { vol: H.small }) },
  shutter: { f: 'work', rest: [240, 600], w: H => H.SP.front && H.busy > 0.2 && ((H.h > 7.5 && H.h < 10.5) || (H.h > 18 && H.h < 23)) ? 0.55 : 0, go: H => sfx(H.h < 12 ? 'rollup' : 'rolldown', ...H.SP.front, { vol: 0.8 }) },
  door: { f: 'work', rest: [80, 200], w: H => H.SP.front ? 0.4 : 0, go: H => sfx('latch', ...H.SP.front, { vol: H.small }) },
  keys: { f: 'work', rest: [180, 420], w: H => H.SP.front && (H.h > 17 || H.h < 2) ? 0.4 : 0, go: H => sfx('keys', ...H.SP.front, { vol: H.small }) },
  farbark: { f: 'far', rest: [200, 460], w: H => H.N.homes || H.N.park ? 0.35 : 0.12, go: H => sfx('bark', ...ring(H.P, 34, 48), { vol: 0.55, range: 70, pitch: rnd(0.72, 0.95) }) },
  /* a square: one player in it, a phrase now and then (the accordion's four, or a guitar that never plays the same thing twice), and the pigeons */
  busker: { f: 'music', rest: [50, 130], w: H => H.SP.square && H.h > 10 && H.h < 23 && H.rain < 0.2 && (/^Place /.test(H.SP.square.n) || H.busy > 0.5) ? 0.8 : 0, go: busker },
  terrguitar: { f: 'music', rest: [110, 260], w: H => H.SP.pjc && H.SP.pjc.length && H.h > 16 ? 0.5 : 0, go: H => { const c = pick(H.SP.pjc); playStreetGuitar(c.x, c.z, { vol: 0.6 * H.small, reach: 38 }); log('guitar', c.x, c.z); sigEmit('music', { x: c.x, z: c.z, loud: 0.5, range: 40, kind: 'terrace', src: 'terrace' }); } },
  coo: { f: 'birds', rest: [60, 150], w: H => H.SP.square && H.day ? 0.5 : 0, go: H => sfx('coo', ...jit([H.SP.square.x, H.SP.square.z], 6)) },
  wings: { f: 'birds', rest: [80, 200], w: H => H.day && H.snow < 0.6 && (H.SP.square || (H.SP.wd || 99) < 40) ? 0.4 : 0, go: H => sfx('wings', ...ring(H.P, 6, 14), { vol: 0.8 }) },
  /* the trees */
  bird: { f: 'birds', rest: [22, 62], w: H => (H.SP.trees || []).length && H.snow < 0.5 ? (H.night ? 0.12 : 0.75) * Math.min(1, H.SP.trees.length / 4) : 0, go: H => { const t = pick(H.SP.trees); sfx('bird', t[0], t[1], { vol: H.small }); } },
  rustle: { f: 'leaves', rest: [45, 110], w: H => (H.SP.trees || []).length && H.SP.trees[0][2] < 16 && H.snow < 0.5 ? 0.5 : 0, go: H => sfx('rustle', H.SP.trees[0][0], H.SP.trees[0][1], { vol: H.small * (0.6 + 0.6 * Math.min(1, AU.wind || 0)) }) },
  owl: { f: 'birds', rest: [90, 240], w: H => H.z === 'mount' && H.night ? 0.6 : 0, go: H => sfx('owl', ...((H.SP.trees || []).length ? pick(H.SP.trees) : ring(H.P, 15, 40))) },
  /* houses */
  crackle: { f: 'leaves', rest: [70, 170], w: H => H.N.homes && H.SP.front && AU.cold && H.night ? 0.6 : 0, go: H => sfx('crackle', ...H.SP.front, { vol: H.small }) },
  meow: { f: 'far', rest: [320, 800], w: H => H.N.homes && H.SP.front ? 0.25 : 0, go: H => sfx('meow', ...H.SP.front, { vol: H.small }) },
  /* the road */
  carpass: { f: 'road', rest: [26, 90], w: H => H.SP.road ? 0.08 + 0.9 * H.ld * H.ld : 0, go: H => sfx('carpass', ...along(H.SP.road, 25), { vol: H.street, pitch: rnd(0.88, 1.14) }) },
  horn: { f: 'road', rest: [110, 320], w: H => AU.art && AU.art.d < 35 ? 0.4 : 0, go: H => sfx('horn', ...along(AU.art, 40)) },
  siren: { f: 'far', rest: [480, 1200], w: H => AU.art && AU.art.d < 35 ? 0.2 : 0, go: H => sfx('siren', ...along(AU.art, 150)) },
  chimes: { f: 'music', rest: [70, 170], w: H => (H.SP.doors || []).length ? 0.6 : 0, go: H => { const d = pick(H.SP.doors); sfx('chimes', d[0], d[1]); } },
  /* a church, close by, by day: three strokes of its own bell, five to ten minutes apart */
  church: { f: 'bell', rest: [320, 620], w: H => AU.nearChurch && H.h > 8 && H.h < 21 && !(AU.tollUntil > performance.now()) ? 0.35 : 0, go: () => { const c = AU.nearChurch; strokes(c, 3); } }
};
export const KINDS = K;
const log = (t, x, z) => { if (AU.log) { const P = AU.listener || { x: 0, z: 0 }; AU.log.push([t, +x.toFixed(1), +z.toFixed(1), +hyp(x - P.x, z - P.z).toFixed(1), 0, now()]); } };
/* a voice, never the same sort twice running */
function voice(L) { const q = L.filter(v => v !== ST.said); return ST.said = pick(q.length ? q : L); }
/* each church its own bell: the basilica's deep, the sailors' chapel's light, the Chinese mission's lighter still */
export function strokes(c, n, gap = 2.9) { const big = c.big ?? /Basilica/.test(c.name || ''), ty = big ? 'bellbig' : 'bellsmall', pitch = big ? 1 : c.pitch || 1;
  if (AU.dry) { for (let i = 0; i < n; i++) sfx(ty, c.x, c.z, { reach: BELL_REACH, pitch }); } else for (let i = 0; i < n; i++) setTimeout(() => sfx(ty, c.x, c.z, { reach: BELL_REACH, pitch }), i * gap * 1000);
  sigEmit('bell', { x: c.x, z: c.z, loud: 0.7, range: BELL_REACH, src: c.name || 'church', count: n }); }
export const BELL_REACH = 95;/* metres: its own square and the next street, very faint */
/* the churches with a bell on the map: the basilica, the sailors' chapel beside the pub on Saint-Paul, and the Chinese mission's church. (Sainte-Anne's is a park now: no bell) */
export const CHURCH = [{ name: 'Notre-Dame Basilica', big: true, at: geo(45.50452, -73.55613) }, { name: 'Notre-Dame-de-Bon-Secours Chapel', big: false, at: geo(45.50922, -73.55105) }, { name: 'Church of the Holy Spirit', big: false, pitch: 1.19, at: [-436, -125] }].map(c => ({ ...c, x: c.at[0], z: c.at[1] }));
export const churchNear = (x, z) => CHURCH.find(c => hyp(c.x - x, c.z - z) < BELL_REACH) || null;
/* the one player of a square: an accordion or a guitar for as long as she stays about */
function busker(H) { const q = [H.SP.square.x, H.SP.square.z]; let b = ST.act; if (!b || hyp(b.x - H.P.x, b.z - H.P.z) > 45) { const p = jit(q, 8); b = ST.act = { x: p[0], z: p[1], i: Math.random() < 0.4 ? 'accordion' : 'guitar' }; } AU.busker = [b.x, b.z];
  if (b.i === 'accordion') sfx('accordion', b.x, b.z); else { playStreetGuitar(b.x, b.z, { vol: 0.8, reach: 40 }); log('guitar', b.x, b.z); }
  sigEmit('music', { x: b.x, z: b.z, loud: 0.6, range: 45, kind: b.i, src: 'square busker' }); }

/* one tick (every 1.5 s, audio.js) */
function tick() {
  if (AU.indoor) return; const t = now(), H = here();
  /* rain off the eaves round her: a texture of its own, soft */
  if (H.rain > 0.3 && !AU.dry && Math.random() < H.rain * 0.6) setTimeout(() => sfx('drip', H.P.x + rnd(-6, 6), H.P.z + rnd(-6, 6)), Math.random() * 1400);
  if (!ST.t0) { ST.t0 = t; for (const k in K) ST.rest[k] = t + rnd(0, K[k].rest[0] * 0.7); ST.next = t + 2; }/* (a new start: nothing all at once) */
  if (t < ST.next) return;
  let best = null, bw = 0; const f1 = ST.fam[ST.fam.length - 1], f2 = ST.fam[ST.fam.length - 2];
  for (const k in K) { const q = K[k]; if (t < (ST.rest[k] || 0)) continue; if (q.f === f1 && q.f === f2) continue; let w = q.w(H); if (!(w > 0)) continue;
    w *= Math.min(3, 1 + (t - (ST.last[k] ?? t - 120)) / 90) * (q.f === f1 ? 0.3 : 1);/* (what hasn't been heard for long comes first, a change of family too) */ bw += w; if (Math.random() * bw < w) best = k; }
  if (!best || (bw < 1 && Math.random() > bw * 0.5)) { ST.next = t + rnd(1.5, 4); return; }/* (little to hear here: leave it quiet) */
  const q = K[best]; q.go(H); ST.n++; ST.last[best] = t; ST.rest[best] = t + rnd(q.rest[0], q.rest[1]); ST.fam.push(q.f); if (ST.fam.length > 4) ST.fam.shift();
  const b = clamp(H.busy, 0, 1); let g = rnd(4.5 - 1.5 * b, 11 - 4 * b); if (++ST.run >= (ST.stop || (ST.stop = 4 + (Math.random() * 3 | 0)))) { ST.run = 0; ST.stop = 0; g += rnd(9, 19); }/* (a pause) */
  ST.next = t + g;
}
AU.street = tick;

/* the sounds the scene's own animals and people make (main.js, the frame's queue): each kind at least this long after its last, whoever makes it */
const GATE = { gull: 22, flap: 9, coo: 30, bird: 14, hiss: 25, shutter: 25, murmur: 14, chatter: 14, clink: 12, bikebell: 60, horn: 45, jet: 120, rustle: 12, meow: 60, chitter: 12, trainhorn: 50, shiphorn: 150, cheer: 20, crewchat: 12, splash: 1.2 }, G0 = {};
export function gate(type, x) { if (x === undefined) return true; const g = GATE[type]; if (!g) return true; const t = now(); if (t - (G0[type] ?? -1e9) < g) return false; G0[type] = t; return true; }
export const gateReset = () => { for (const k in G0) delete G0[k]; ST.t0 = 0; ST.rest = {}; ST.last = {}; ST.fam = []; ST.run = 0; ST.n = 0; ST.act = null; ST.next = 0; };
ST.reset = gateReset;
