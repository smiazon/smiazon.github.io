// DEAD SHIFT — LOWER TOWN. One place that goes down: a crowded town beside a plant that still shines (plant.js), a hangar under both,
// a broken wall into the shed of a metro station with a rink on top of it (station.js), and under the rails the people who have been
// sitting up for you since long before any of it (deep.js). This file sets the three down in one place and builds the ways between.
import * as THREE from 'three';
import { Kit, shade } from '../kit.js';
import * as P from '../pieces.js';
import { frame } from './frame.js';
import { doorMaker, vents } from './common.js';
import * as plant from './plant.js';
import * as station from './station.js';
import * as deep from './deep.js';
import * as sleepers from './sleepers.js';

const C = P.C, U = -6, D = -13; // the hangar and the platforms; the bottom
const ROCK = 0x7a6e60, BONE = 0xcdb98c, OR = 0xc8662a;
const zones = { ...plant.zones, p: station.zones.p, b: station.zones.m, c: station.zones.c, i: station.zones.i, t: station.zones.t, u: deep.zones.a, o: deep.zones.o, e: deep.zones.h, n: deep.zones.n, g: deep.zones.c, q: sleepers.zone };
/** which of the three old places a part belongs to: how it sounds, how the picture is made, what its people wear */
const AREA = {}; for (const z of 'aswmhrk') AREA[z] = ['zone', z]; for (const [z, o] of ['pp', 'bm', 'cc', 'ii', 'tt']) AREA[z] = ['metro', o]; for (const [z, o] of ['ua', 'oo', 'eh', 'nn', 'gc', 'qo']) AREA[z] = ['bones', o];

function build(F) {
  const K = F.kit = F.decor = new Kit(F), open = (id) => F.doors[id]?.open, box = (p, x0, z0, x1, z1) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1, is = (s) => (z) => s.includes(z);
  // ------------------------------------------------------------ what can be seen from where
  const stair = (p) => box(p, 56, 3, 82, 17), slope = (p) => box(p, 76, 74, 108, 94), up = is('aswmh'), shop = (p) => box(p, 5, 50, 27, 72), top = (z, p) => up(z) || (z === 'q' && open(27) && p.y > -8 && shop(p)) || (z === 'r' && stair(p)) || (z === 'k' && open(8) && slope(p)) || (z === 'c' && open(13) && box(p, 74, 94, 94, 128)), cold = (z, p) => z === 'r' || (z === 'k' && open(9)) || (z === 'h' && stair(p));
  const hangar = (z, p) => z === 'k' || (z === 'r' && open(9)) || (z === 'm' && open(8) && slope(p)) || (z === 't' && open(10));
  const hall = (z, p) => z === 'c' || ('ib'.includes(z)) || (z === 'p' && open(14)) || (z === 'm' && open(13) && box(p, 66, 78, 90, 96)) || (z === 't' && open(12)), rink = (z) => z === 'i' || (z === 'c' && (open(15) || open(16))), rails = (z, p) => z === 'p' || z === 'b' || (z === 'c' && open(14)) || (z === 't' && open(11)) || (z === 'u' && p.x > 66 /* bars: you see through them shut */), shed = (z, p) => z === 't' || (z === 'p' && open(11)) || (z === 'c' && open(12)) || (z === 'k' && open(10)) || (z === 'g' && open(17) && p.x > 62);
  const low = (z, p) => 'uoeng'.includes(z) || (z === 't' && open(17) && p.x < 112) || (z === 'p' && open(25) && p.x < 112);
  const A = frame(F, K, { id: 'plant', see: { over: top, cold, hangar, all: (z, p) => top(z, p) || cold(z, p) || hangar(z, p) } });
  const B = frame(F, K, { id: 'station', x: 30, z: 204, turn: 1, zones: { p: 'p', m: 'b', c: 'c', i: 'i', t: 't', mk: 'm' }, see: { hall, rink, station: rails, shed, between: (z, p) => rails(z, p) || shed(z, p), all: (z, p) => hall(z, p) || rink(z) || rails(z, p) || shed(z, p) || (z === 'm' && box(p, 66, 78, 90, 96)) } });
  const E = frame(F, K, { id: 'deep', x: 9, y: D, z: 100, zones: { a: 'u', o: 'o', h: 'e', n: 'n', c: 'g' }, see: { all: low, low, well: (z, p) => 'uo'.includes(z) || (z === 'e' && open(22)) || (z === 'g' && open(21) && open(22)) || (z === 'p' && low(z, p)), lanes: (z) => 'uo'.includes(z) || (z === 'e' && open(18)) || (z === 'n' && open(19)), chapel: (z) => z === 'e' || (z === 'u' && open(22)) || (z === 'o' && open(18)) || (z === 'n' && open(24)) || (z === 'g' && open(21)), family: (z, p) => z === 'n' || (z === 'q' && open(28) && p.z > 106) || (z === 'o' && open(19)) || (z === 'g' && open(20)) || (z === 'e' && open(24)), organ: (z, p) => z === 'g' || (z === 'e' && open(21)) || (z === 'n' && open(20)) || (z === 'u' && open(21) && open(22)) || (z === 't' && low(z, p)) } });
  const X = frame(F, K, { id: 'ways', see: { wall: (z) => 'kt'.includes(z), down: (z, p) => z === 'g' || (z === 't' && p.x < 112), shaft: (z, p) => z === 'u' || (z === 'p' && p.x < 112), all: is('ktpgu') } });
  const N = frame(F, K, { id: 'sleepers', y: D, see: { stair: (z, p) => (z === 'q' && p.z < 76) || (z === 'w' && open(27) && shop(p)), hall: (z, p) => z === 'q' && p.y < -7, beds: (z, p) => (z === 'q' && p.z > 84) || (z === 'n' && open(28) && p.z < 142) } });
  sleepers.rooms(F); ways(X); sleepers.build(N, F); sleepers.doors(F, K); plant.build(A, F); station.build(B, F); deep.build(E, F);
  K.air({ n: 460, color: 0xffc890, fall: 0.02, box: 18, size: 3, drift: 0.7, wind: [0.08, 0.04] });
  F.bell = E.out(55.2, 0, 50.4); hush(F, K); K.done(); K.lampCones();
  const parts = [A, B, E]; F.revive = (g) => { for (const q of parts) q.revive?.(g); }; F.live = (dt, t, g) => { for (const q of parts) q.live?.(dt, t, g); };
  const q = {}; F.stepSound = (p) => { const z = F.zoneOfPos(p.x, p.z, p.y + 1); if (z === 'i') { B.local(p, q); return q.z > 11 && q.z < 37 && q.x > 30 && q.x < 84 ? (q.x > 52 ? 'c' : 'snow') : 'd'; } if (z === 'a' || z === 'n') return 'c'; if (z === 'h') return 'e'; if ('rkoeug'.includes(z)) return 'd'; if (z === 'p') { B.local(p, q); return q.z > 76 && q.z < 84 ? 'e' : 'a'; } return 'a'; };
}

/** doors, boards and machines are things of their own: only what is near you, on your floor or the next, is drawn at all */
function hush(F, K) {
  let n = 0; K.moving.push((dt, t, on, g) => {
    if (n++ % 6 || !g?.world) return; const E = g.camera.position, y = E.y - 1.6, near = (o, r = 60) => Math.abs((o.y || 0) - y) < 7.6 && Math.hypot(o.x - E.x, o.z - E.z) < r;
    for (const d of Object.values(F.doors)) { const v = near(d); for (const m of d.slab.children) m.visible = v; } for (const w of F.windows) w.group.visible = near(w, 48); for (const { o, list } of g.world.far || []) { const v = near(o); for (const m of list) m.visible = v; }
    const c = g.world.crate; g.world.crateNotes.forEach((m, i) => { const q = g.world.crateSpots[i]; m.visible = q !== c.spot && near(q, 40); }); for (const p of g.quest?.things || []) { const v = near(p); for (const m of p.mesh.children) m.visible = v; }
  });
}
/** the three ways from one place into the next */
function ways(S) {
  const { f: F, k: K } = S, b = K.b.bind(K), put = K.put.bind(K), Z = (x, y, z, c, q, d, zn, e = {}) => F.lamp(x, y, z, c, q, { dist: d, zones: zn, flicker: 0.12, ...e }), fl = (m, x0, z0, x1, z1, y, c) => { b(m, x0, z0, x1, z1, y - 0.5, y, c, false, c); F.box(x0, z0, x1, z1, y - 1.4, y); };
  F.room('g', 72.6, 106.4, 93.4, 118, -14, -2); F.room('u', 66.6, 180.4, 93.4, 191.6, -14, -2);

  // ------------------------------------------------------------ 1. somebody on one side was digging, and so was somebody on the other
  K.layer('wall'); const lump = (x, y, z, s, c = ROCK, i = 0) => K.box(i % 3 ? 'concrete' : 'brick', x, y, z, s, s * 0.8, s * 0.9, shade(c, 0.8 + (i * 7 % 5) * 0.09), [i * 1.3, i * 2.1, i * 0.7]);
  for (const [x0, x1] of [[119.6, 121.4], [125.6, 127.4]]) b('rock', x0, 90.4, x1, 95.2, U, U + 4.2, ROCK, {}); b('rock', 119.6, 90.8, 127.4, 94.8, U + 3.2, U + 4.6, ROCK, {}); fl('earth', 121.4, 90, 125.6, 95.4, U + 0.004, 0x5a4c40);
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, z = 89.9 + (i * 0.37 % 5.6), y = U + (i * 0.71 % 3.3), w = 0.24 + (i * 3 % 5) * 0.07; lump(123.5 + s * (2.12 - (i % 4) * 0.05), y, z, w, i % 3 ? 0x9a9488 : 0x8a4c3c, i); } for (let i = 0; i < 16; i++) lump(121.7 + i * 0.25, U + 3.22 - (i % 3) * 0.08, i % 2 ? 90.1 : 95.5, 0.4 + (i % 3) * 0.12, i % 2 ? 0x9a9488 : 0x8a4c3c, i + 3);
  for (let i = 0; i < 9; i++) { const x = 121.6 + i * 0.47, z = i % 2 ? 90.2 : 95.4, d = i % 2 ? -1 : 1, h = 0.4 + (i % 3) * 0.22; K.pipe('metal', [[x, U + 3.5, z], [x + 0.05, U + 3.2 - h * 0.6, z + d * 0.1], [x + 0.12, U + 3.1 - h, z + d * 0.34]], 0.022, 0x8a4a2c, 5); }
  put(121.9, U, 93.9, 0.6, P.rubble({ r: 0.6, n: 9, solid: false })); put(125.2, U, 91.6, 2, P.rubble({ r: 0.6, n: 9, solid: false })); put(120.2, U, 96.6, 0.2, P.rubble({ r: 0.9, n: 14, solid: false })); put(126, U, 89, 1.2, P.rubble({ r: 0.9, n: 14, solid: false })); K.pic('mark', 123.5, U + 3.75, 89.55, 3.6, 0, Math.PI, { a: 'WE HEARD|DIGGING', b: '#d86a3a' }); K.pic('mark', 123.5, U + 3.8, 96.05, 3.4, 0, 0, { a: 'SO DID WE', b: '#f0dcb0' });
  K.pipe('metal', [[121.44, U + 2.2, 92.9], [121.44, U + 2.5, 92.9]], 0.03, C.iron, 5); K.add('glow', new THREE.SphereGeometry(0.11, 10, 8), { p: [121.52, U + 2.16, 92.9], c: 0xffd898 }); Z(122.1, U + 2.2, 92.9, 0xffc080, 5, 13, 'kt');

  // ------------------------------------------------------------ 2. from the shed down to the organ: a stair of station brick that turns into something older
  const stairs = (x0, x1, z0, z1, ya, yb, m, c, edge) => { K.ramp(m, 'x', x0, z0, x1, z1, ya, yb, c, { thick: 0.4 }); const n = Math.round((x1 - x0) / 0.42); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n, y = ya + (yb - ya) * (i + 0.5) / n; b(edge[0], x - 0.05, z0 + 0.02, x + 0.05, z1 - 0.02, y - 0.05, y + 0.045, edge[1], false); } };
  const arch = (x, z0, z1, y, h, m, c, r = 0.09) => { const w = (z1 - z0) / 2, zm = (z0 + z1) / 2, L = [[x, y, z0 + 0.06]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; L.push([x, y + h - 0.9 + Math.sin(a) * 0.9, zm - Math.cos(a) * (w - 0.06)]); } L.push([x, y, z1 - 0.06]); K.pipe(m, L, r, c, 6); };
  K.layer('down'); fl('tile', 90.6, 108, 94, 112, U, 0xa08468); stairs(85.4, 90.6, 108, 112, -9, U, 'tile', 0x8a7460, ['metal', C.brass]); fl('slab', 80.6, 108, 85.4, 112, -9, 0x7a6c5c); fl('slab', 80.6, 112, 85.4, 116.6, -9, 0x7a6c5c); stairs(74.2, 80.6, 108, 112, D, -9, 'rock', 0x7a6e60, ['rock', 0x9a8c78]); fl('earth', 70.9, 108, 74.2, 112, D, 0x5a4a3a);
  for (const [x0, x1, y0, y1, m, c] of [[85.4, 94, -9.6, -2.4, 'brick', 0x8a5644], [80.6, 85.4, -9.6, -4.8, 'rock', ROCK], [72.2, 80.6, -13.6, -5.4, 'rock', ROCK]]) { b(m, x0, 107, x1, 108, y0, y1, c, {}); if (x0 !== 80.6) b(m, x0, 112, x1, 113, y0, y1, c, {}); } b('rock', 79.6, 113, 80.6, 117.6, -9.6, -4.8, ROCK, {}); b('rock', 85.4, 113, 86.4, 117.6, -9.6, -4.8, ROCK, {}); b('rock', 79.6, 116.6, 86.4, 117.6, -9.6, -4.8, ROCK, {});
  for (const [x0, x1, ya, yb, m, c] of [[90.4, 94, U + 3.3, U + 3.3, 'brick', 0x7a4c3c], [85.2, 90.6, -5.6, U + 3.3, 'brick', 0x7a4c3c], [74, 80.8, -10.1, -5.6, 'rock', 0x6a5e50], [72.2, 74.2, -10.1, -10.1, 'rock', 0x6a5e50]]) ya === yb ? b(m, x0, 107, x1, 113, ya, ya + 0.8, c, {}) : K.ramp(m, 'x', x0, 107, x1, 113, ya + 0.8, yb + 0.8, c, { thick: 0.7 }); b('rock', 79.6, 107, 86.4, 117.6, -5.6, -4.8, 0x6a5e50, {});
  for (const x of [93.4, 91, 88.4, 86]) arch(x, 108, 112, x > 90.6 ? U : -9 + (x - 85.4) * 3 / 5.2, 3.0, 'retro', OR, 0.11); for (const x of [79.6, 77.6, 75.6, 73.6]) arch(x, 108, 112, x < 74.2 ? D : D + (x - 74.2) * 4 / 6.4, 2.7, 'lam', BONE, 0.09);
  for (const z of [108.12, 111.88]) { K.pipe('metal', [[90.6, U + 1, z], [85.4, -8, z]], 0.04, C.brass, 6); K.pipe('metal', [[93.8, U + 1, z], [90.6, U + 1, z]], 0.04, C.brass, 6); K.pipe('jute', [[80.4, -8, z], [77.4, -10.2, z], [74.4, -12, z]], 0.035, 0xb89a68, 5); }
  for (let i = 0; i < 9; i++) for (const s of [0, 1]) { if ((i * 5 + s * 3) % 4 === 0) continue; const x = 74.6 + i * 0.7; put(x, D + (x - 74.2) * 4 / 6.4 + 1.5, s ? 111.98 : 108.02, s ? 'n' : 's', P.skull({ s: 1, jaw: i % 2 > 0 }), { lean: 0.06 }); }
  put(83, -9, 116.5, 'n', P.shrine({ y: 1.1 })); put(81.4, -9, 115, 'e', P.bench({ c: OR, w: 1.8 })); put(84.6, -9, 115.6, -0.5, P.crates({ n: 2, word: 'LAMPS' })); put(84.4, -9, 113.4, 0.2, P.cases({})); put(82, -9, 116.3, 0, P.candles({ n: 9 })); put(83, -9, 114, 0, P.litter({ n: 6, r: 1.4, kinds: ['map', 'plan', 'scrap'] }), { lean: 0 }); K.pic('mark', 83, -6.4, 108.03, 3.4, 0, 0, { a: 'NOT ON|THE PLAN', b: '#f0dcb0' }); K.pic('netmap', 92.2, -3.9, 108.03, 1.3, 0, 0); put(92.2, U, 111.96, 'n', P.wallSign({ a: 'NO TRAINS|THIS WAY', b: '#7a2c3c,#f4dca8', w: 1.8, y: 2.1 }));
  Z(92, U + 2.7, 110, 0xffc890, 6, 13, 'tg', { gy: U }); put(92, U, 110, 0, P.shade1({ y: 2.9, top: 3.3, c: OR, r: 0.36 })); Z(83, -6.9, 115, 0xffb870, 6, 13, 'g', { gy: -9 }); Z(77, -8.6, 110, 0xffb870, 5, 12, 'g', { gy: D, flicker: 0.3 }); put(74.4, D, 108.5, 0, P.candles({ n: 7, r: 0.24 }));

  // ------------------------------------------------------------ 3. from the platform down to the well: the pumps that keep the tunnels dry, and the shaft under them
  K.layer('shaft'); const T = 0x5a6a64; fl('concrete', 85, 181.4, 94, 190.6, U, 0x7a7468); for (const [x0, z0, x1, z1] of [[84, 180.4, 94, 181.4], [84, 190.6, 94, 191.6], [84, 181.4, 85, 184], [84, 188, 85, 190.6]]) b('concrete', x0, z0, x1, z1, U - 0.6, -2.4, 0x8a8478, {}); b('concrete', 84, 180.4, 94, 191.6, -2.7, -2.1, 0x6a645a, {}); for (const z of [183.6, 188.4]) b('metal', 85, z - 0.1, 92.8, z + 0.1, -3, -2.7, 0x5a4434, false);
  for (const [z, f] of [[182.4, 's'], [189.6, 'n']]) for (const x of [87, 90]) put(x, U, z, f, (k) => { k.b('concrete', -0.9, -0.6, 0.9, 0.6, 0, 0.3, 0x6a645a, {}); k.cyl('metal', -0.1, 0.8, 0, 0.44, 0.44, 1.1, T, [0, 0, Math.PI / 2], 16, shade(T, 0.6)); k.cyl('metal', 0.58, 0.8, 0, 0.28, 0.34, 0.3, C.mustard, [0, 0, Math.PI / 2], 14); for (let i = 0; i < 5; i++) k.b('metal', -0.56 + i * 0.2, -0.47, -0.5 + i * 0.2, 0.47, 0.36, 1.24, shade(T, 0.8), false); k.pipe('metal', [[0.62, 0.8, 0], [0.84, 0.8, 0], [0.84, 3.2, 0]], 0.12, C.rust, 8); k.pic('hazard', -0.1, 0.16, 0.61, 1.6, 0.2, 0); k.F.box(-0.8, -1, 0.95, 0.5, 0, 1.4); }, { lean: 0 });
  put(92.7, U, 182.4, 'w', P.panel({ n: 5, w: 1.6 })); put(92.7, U, 189.7, 'w', P.lockers({ n: 3, c: OR })); put(89, U, 181.45, 's', P.wallSign({ a: 'KEEP THE|WATER OUT', b: '#c8942c,#3a1c10', w: 1.8, y: 2.3 })); put(85.05, U, 189.3, 'e', P.papers({ w: 1.6, n: 3, kinds: ['plan', 'calendar'], y: 1.8 }), { lean: 0 }); put(89, U, 186, 0, P.litter({ n: 8, r: 2, kinds: ['plan', 'scrap'] }), { lean: 0 });
  const steel = (x0, x1, ya, yb) => { K.ramp('plate', 'x', x0, 184, x1, 188, ya, yb, 0x6a7a78, { thick: 0.16 }); const n = Math.round((x1 - x0) / 0.45); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n, y = ya + (yb - ya) * (i + 0.5) / n; b('metal', x - 0.03, 184.05, x + 0.03, 187.95, y, y + 0.04, C.mustard, false); } for (const z of [184.08, 187.92]) { K.pipe('metal', [[x0, ya + 1, z], [x1, yb + 1, z]], 0.035, C.mustard, 6); for (let i = 0; i <= 4; i++) { const x = x0 + (x1 - x0) * i / 4, y = ya + (yb - ya) * i / 4; K.pipe('metal', [[x, y, z], [x, y + 1, z]], 0.026, C.mustard, 5); } } };
  steel(77.6, 85, -9.6, U); b('plate', 74.6, 184, 77.6, 188, -9.76, -9.6, 0x6a7a78, {}); F.box(74.6, 184, 77.6, 188, -9.9, -9.6); steel(68.6, 74.6, D, -9.6); fl('earth', 66.2, 183, 85, 189, D, 0x4a4038); fl('earth', 64.9, 184, 66.2, 188, D, 0x4a4038);
  for (const [z0, z1] of [[182.4, 183.4], [188.6, 189.6]]) { b('concrete', 66.2, z0, 84, z1, -8.2, -2.4, 0x7a7468, {}); b('rock', 66.2, z0, 84, z1, D - 0.4, -8.2, ROCK, {}); } b('rock', 83.8, 183.4, 85, 188.6, D - 0.4, U - 0.5, ROCK, {}); b('concrete', 66.2, 182.4, 85, 189.6, -2.5, -2.1, 0x5a544c, {}); b('rock', 66.2, 183.4, 67, 188.6, D + 2.8, -2.4, ROCK, {}); for (const z of [183.4, 188]) b('rock', 66.2, z, 67, z + 0.6, D, D + 2.8, ROCK, {}); for (const z of [183.96, 188.04]) F.box(68.6, z - 0.05, 85, z + 0.05, D, -4.6);
  for (const [z, y, c, r] of [[183.66, -3.4, C.rust, 0.16], [183.62, -4.7, T, 0.12], [188.36, -3.6, C.rust, 0.18]]) K.pipe('metal', [[92, y, z], [70, y, z], [69.6, y - 0.4, z], [69.6, D, z]], r, c, 9); for (let i = 0; i < 6; i++) { K.add('metal', new THREE.TorusGeometry(0.2, 0.05, 6, 14), { p: [71 + i * 2.4, -3.6, 188.36], r: [0, Math.PI / 2, 0], c: C.iron }); } K.add('metal', new THREE.TorusGeometry(0.34, 0.04, 6, 18), { p: [76.1, -7.6, 188.3], c: C.brick }); K.pipe('metal', [[76.1, -7.6, 188.5], [76.1, -7.6, 188.3]], 0.05, C.iron, 6);
  put(70.2, D, 188.1, 0.2, P.bonePile({ r: 0.4, solid: false })); put(68, D, 184, 0.4, P.candles({ n: 8, r: 0.26 })); K.pic('mark', 80.6, -5.6, 188.58, 3.6, 0, Math.PI, { a: 'IT IS NOT|WATER', b: '#c83a24' }); K.pic('arrow', 72.4, -9.4, 183.42, 1.4, 0, 0, { rz: -0.5 });
  Z(88.6, U + 3, 186, 0xffd8a0, 7, 15, 'pu', { gy: U }); put(88.6, U, 186, 0, P.shade1({ y: 3.05, top: 3.4, c: C.teal, r: 0.36 })); Z(76.1, -6, 186, 0xffc890, 6, 14, 'u', { gy: -9.6 }); K.add('glow', new THREE.SphereGeometry(0.12, 10, 8), { p: [76.1, -5.7, 183.5], c: 0xffd898 }); Z(69, D + 2.2, 185, 0xffb870, 5, 12, 'u', { gy: D, flicker: 0.3 });

  // ------------------------------------------------------------ the ways in, and what keeps each way shut
  K.layer('down'); vents(F, K, [[83, 107.96, 's']], -9, () => 'g'); K.layer('shaft'); vents(F, K, [[88.6, 190.6, 'n']], U, () => 'u');
  const roll = doorMaker(F, K, () => K.layer('all')); roll(17, 1250, ['t', 'g'], 'z', 93.4, 110, 4, OR, { y: U }); roll(25, 1250, ['p', 'u'], 'z', 93.4, 186, 4, C.teal, { y: U, bars: true });
  K.layer('all'); const G = K.part((p) => { for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const w = 4.3 / 5, x = -2.15 + (i + 0.5 + (j % 2 ? 0.24 : -0.12)) * w; p.box(j > 4 || (i + j) % 4 ? 'concrete' : 'brick', Math.max(-1.75, Math.min(1.75, x)), (j + 0.5) * 0.47, ((i * 3 + j) % 3 - 1) * 0.06, w * 0.96, 0.45, 0.62, shade((i + j) % 4 ? 0x9a9488 : 0x8a4c3c, 0.8 + (i * 5 + j * 3) % 5 * 0.08), [0, ((i + j) % 3 - 1) * 0.05, ((i * 2 + j) % 3 - 1) * 0.03]); } for (let i = 0; i < 5; i++) p.pipe('metal', [[-1.6 + i * 0.8, 0.4 + i % 2, 0.3], [-1.5 + i * 0.8, 1 + i % 2, 0.5]], 0.022, 0x8a4a2c, 5); }, 123.5, U, 93);
  F.door(10, 1500, ['k', 't'], 123.5, 93, [[121.4, 92.65, 125.6, 93.35, U - 0.5, U + 3.5]], G, { how: 'sink', hx: 1.3, h: 3.4, y: U, verb: 'Knock through to' });
}

// ------------------------------------------------------------ one job, from the switch at the top to the bucket at the bottom
const JARS = [[8.0, 0, 90.4], [86.6, 0, 90.6], [50.2, U, 12.6]], DRUM = [117.4, U + 1.1, 114], RED = [[37.4, D, 190.4], [32.4, D, 149.6], [66.6, D, 114.6]], DESK = [54, 0, 144.6], ALTAR = [57, D, 139.2], WELL = [57, D, 184.6];
const at = ([x, y, z]) => ({ x, y, z });
const job = {
  build(J) {
    const F = J.L, g = J.game, use = (p, r, when, words, fn) => J.world.add({ type: 'pick', ...at(p), r, prompt: () => (when() ? `${J.key()} ${words}` : null), use: () => { if (when()) fn(); } }), one = () => { J.s.n = (J.s.n || 0) + 1; if (J.s.n >= 3) { J.s.n = 0; J.go(); } };
    J.buildPunch({ x: 57.4, z: 86.4, face: { x: 0, z: -1 }, yaw: Math.PI, y: 0 });
    const jar = () => J.model((q) => { q.cyl('m', 0, 0, 0, 0.2, 0.2, 0.1, C.brass, [0, 0, 0], 12); q.cyl('g', 0, 0.26, 0, 0.15, 0.15, 0.4, 0x7affd8, [0, 0, 0], 12); q.cyl('m', 0, 0.5, 0, 0.17, 0.19, 0.1, C.brass, [0, 0, 0], 12); q.add('m', new THREE.TorusGeometry(0.12, 0.02, 5, 12, 3.14), { p: [0, 0.55, 0], c: C.iron }); });
    const drum = () => J.model((q) => { for (const s of [-1, 1]) q.cyl('m', 0, 0, s * 0.13, 0.26, 0.26, 0.03, OR, [Math.PI / 2, 0, 0], 18); q.cyl('m', 0, 0, 0, 0.19, 0.19, 0.24, 0x1e1a18, [Math.PI / 2, 0, 0], 16); q.cyl('m', 0, 0, 0.16, 0.05, 0.05, 0.06, C.brass, [Math.PI / 2, 0, 0], 10); });
    const red = () => J.model((q) => { q.cyl('m', 0, 0, 0, 0.14, 0.12, 0.7, 0x9a2c24, [0, 0, 0], 14); q.cyl('m', 0, -0.32, 0, 0.2, 0.22, 0.06, C.brass, [0, 0, 0], 16); q.add('g', new THREE.SphereGeometry(0.07, 10, 8), { p: [0, 0.48, 0], s: [1, 2, 1], c: 0xffd070 }); for (let i = 0; i < 4; i++) q.add('m', new THREE.SphereGeometry(0.045, 6, 5), { p: [Math.cos(i * 1.7) * 0.14, 0.2 - i * 0.07, Math.sin(i * 1.7) * 0.14], s: [1, 2.4, 1], c: 0x9a2c24 }); });
    J.things = [...JARS.map((p) => J.pick({ ...at(p), up: 0.3 }, jar(), 'Take the jar of light', () => J.at('jars'), one)), J.pick({ ...at([DRUM[0], U, DRUM[2]]), up: DRUM[1] - U }, drum(), 'Take the cable', () => J.at('cable'), () => J.go()), ...RED.map((p) => J.pick({ ...at(p), up: 0.4 }, red(), 'Take the red candle', () => J.at('wax'), () => { g.audio.whisper({ x: p[0], y: p[1] + 1.4, z: p[2] }); one(); }))];
    J.fed = [-0.5, 0, 0.5].map((o) => { const m = jar(); m.position.set(F.boat.x - 1.9 + o * 0.9, U + 0.2, F.boat.z + 1.6); J.grp.add(m); return m; }); J.set = [-0.6, 0, 0.6].map((q) => { const m = red(); m.position.set(ALTAR[0] + q, D + 1.55, ALTAR[2] - 0.9); J.grp.add(m); return m; });
    use([107, U, 62.4], 2.4, () => J.at('feed'), 'Hang the jars under the boat', () => { for (const m of J.fed) m.visible = true; g.audio.clang({ x: 107, y: U + 1, z: 62 }, 0.5); J.go(); });
    use(DESK, 2.2, () => J.at('desk'), 'Plug it in and press play', () => { g.audio.clang({ x: DESK[0], y: 1, z: DESK[2] }, 0.5); J.go(); });
    use(ALTAR, 2.2, () => J.at('altar'), 'Light them on the altar', () => { for (const m of J.set) m.visible = true; g.audio.bell({ x: ALTAR[0], y: D + 7, z: 149 }); J.go(); });
    use(WELL, 2.6, () => J.at('up'), 'Get in the bucket', () => J.leave()); use([62.4, D, 185.2], 1.6, () => J.at('up') && !J.stay, 'Send it up empty and stay', () => J.remain());
    // three things that help you, each once in a while
    const trap = (p, r, S, cost, words, wait, go, dead = true) => J.world.add({ type: 'trap', ...at(p), r, prompt: () => (S.t > 0 ? null : dead && !g.power ? 'No power' : S.cool > 0 ? `${wait}  ${Math.ceil(S.cool)}` : `${J.key()} ${words}  ${cost}`), use: () => { if (S.t > 0 || S.cool > 0 || (dead && !g.power) || !g.spend(cost)) return; go(S); } }), call = (S, x, y, z) => { S.t = 13; S.cool = 75; F.flowTo = { x, y, z }; for (const q of g.zombies.list) q.pathT = 0; };
    trap([56.4, 0, 48], 2, F.siren, 750, 'Sound the horns, they follow it', 'Winding down', (S) => { call(S, S.x + 1.2, 0, S.z); g.audio.siren({ x: S.x, y: 6, z: S.z }, 13); });
    trap([65.6, 0, 153.4], 2.4, F.ice, 1000, 'Send the ice machine round', 'Cooling', (S) => { S.t = 24; S.cool = 90; S.i = 0; g.audio.bolt?.(); });
    trap([F.bell.x, D, F.bell.z], 1.9, F.ring, 750, 'Ring the bell, they come to it', 'The rope is still swinging', (S) => { call(S, F.bell.x, D, F.bell.z); g.audio.bell({ x: F.bell.x, y: D + 7, z: F.bell.z }); }, false);
    sleepers.secret(J, F);
  },
  shot(J, o, d, max) { J.hit?.(o, d, max); }, blast(J, p, r) { J.near?.(p, r); }, tick(J, dt, t) { if (J.hats) sleepers.secretTick(J, dt, t); },
  reset(J) { sleepers.secretReset(J); for (const p of J.things || []) p.mesh.visible = true; for (const m of [...(J.fed || []), ...(J.set || [])]) m.visible = false; J.L.show = false; J.L.down = 0; },
  steps: [
    { id: 'power', goal: () => 'The big switch is in the turbine hall', power: (J) => J.go() },
    { id: 'jars', goal: (J) => `Find the jars of light: lanes, night market, cold rooms  ${J.s.n || 0} of 3` },
    { id: 'feed', goal: () => 'Something in the hangar has been waiting for those. Go down' },
    { id: 'warm', busy: true, goal: () => 'It is warming up. Hold on', enter: (J) => J.hold(40, () => J.go(), 0.75) },
    { id: 'cable', goal: () => 'Its light went through the wall. There is a drum of cable in the train shed', enter: (J) => { const g = J.game; J.L.hotK = 0; g.audio.horn({ x: 109, y: 0, z: 60 }); burst(J, 10); } },
    { id: 'desk', goal: () => 'The band upstairs is short of cable. Plug it in at the desk on the ice' },
    { id: 'show', busy: true, goal: () => 'Everybody came. Hold on until the last song', enter: (J) => { J.L.show = true; J.hold(60, () => J.go(), 0.65); } },
    { id: 'wax', goal: (J) => `They all went home, down the stairs behind the shed. Find the red candles: lanes of bones, family, organ  ${J.s.n || 0} of 3`, enter: (J) => { J.L.show = false; burst(J, 17); } },
    { id: 'altar', goal: () => 'They belong on the altar in the chapel' },
    { id: 'burn', busy: true, goal: () => 'Keep them burning', enter: (J) => J.hold(60, () => J.go(), 0.7) },
    { id: 'up', goal: () => 'The bucket is coming down the well', enter: (J) => { J.L.down = 1; J.game.audio.bell({ x: 57, y: D + 6, z: 186 }); } },
  ],
  ending: (full, n) => [{ scene: 'candles', sec: 6, text: 'They kept the candles. They said it was their turn to sit up.' }, { scene: 'bucket', sec: 6, text: 'Nobody up there would say who had been turning the handle.' }, { scene: 'lanes', sec: 6, text: 'All the windows were still lit. Somebody was making tea.' }, { scene: 'empty', sec: 3.5, text: `You survived ${n}.` }],
};
/** a way that opens by itself, wherever you are */
function burst(J, id) { const d = J.L.doors[id]; if (d.open) return; J.L.openDoor(id); J.game.audio.doorOpen({ x: d.x, y: d.y + 1.5, z: d.z }, d.how); }

export default {
  id: 'lower', name: 'Lower Town', line: 'A town, a train and a great many stairs, all going down. The ones at the bottom have been sitting up for you.', size: [130, 206], zones, start: 'a', spawn: { x: 55, y: 0, z: 78.4, yaw: 0 }, sight: 260, far: 44, near: 11, pace: 1.1, area: AREA, reach: 95,
  shots: [
    { a: [50, 1.7, 63.6], b: [52.4, 2.1, 61], la: [58, 21, -10], lb: [58, 26, -10], z: 's' }, { a: [20.3, 1.6, 79.6], b: [20.4, 1.8, 76], la: [20.3, 3, 62], lb: [20.3, 3.4, 62], z: 'w' }, { a: [122, -3.6, 83], b: [119, -3.2, 81.6], la: [108, -3, 58], lb: [108, -2.6, 58], z: 'k' }, { a: [64, 2.2, 174], b: [62, 2.6, 172.5], la: [52, 3.4, 134], lb: [52, 4, 132], z: 'i' }, { a: [108, -4.4, 147], b: [108, -4.4, 150], la: [108, -4.5, 174], lb: [108, -4.5, 174], z: 'p' }, { a: [57, D + 1.7, 158], b: [57, D + 2.2, 156], la: [57, D + 3, 138], lb: [57, D + 3.4, 138], z: 'e' }, { a: [27, D + 1.8, 145], b: [27, D + 2, 143], la: [27, D + 1.4, 130], lb: [27, D + 1.4, 130], z: 'n' },
  ], build, job,
};
