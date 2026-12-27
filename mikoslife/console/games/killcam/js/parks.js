// Your own parks: the pieces, how a park becomes a layout, and where parks are kept.
import { stairs } from './solid.js';
import { store } from './store.js';

const W = 'ply', S = 'stone';
// every piece: name, footprint in metres before turning, and what it puts down. dir 0..3 is the way it climbs. y is what it stands on
const turn = (dir, a, b) => (dir % 2 ? [a, b] : [b, a]); // a runs across, b runs along the climb
export const PIECES = [
  { id: 'quarter', name: 'Quarter pipe', w: 6, d: 5, make: (o) => { const [w, d] = turn(o.dir, 6, 3), [pw, pd] = turn(o.dir, 6, 2), k = [[1, 0], [0, 1], [-1, 0], [0, -1]][o.dir]; return { ramps: [[o.x - k[0], o.z - k[1], w, d, 2.4 * o.s, o.dir, 'quarter', o.y, W, 4]], solids: [[o.x + k[0] * 1.5, o.z + k[1] * 1.5, pw, pd, 2.4 * o.s, o.y, W, 4]] }; } },
  { id: 'bank', name: 'Bank', w: 6, d: 5, make: (o) => { const [w, d] = turn(o.dir, 6, 5); return { ramps: [[o.x, o.z, w, d, 1.8 * o.s, o.dir, 'bank', o.y, S, 0]] }; } },
  { id: 'kicker', name: 'Kicker', w: 3, d: 3, make: (o) => { const [w, d] = turn(o.dir, 3, 3); return { ramps: [[o.x, o.z, w, d, 1.1 * o.s, o.dir, 'bank', o.y, W, 4]] }; } },
  { id: 'funbox', name: 'Funbox', w: 5, d: 12, make: (o) => { const f = o.dir % 2, h = 1.1 * o.s, [w, d] = turn(o.dir, 5, 4), a = f ? [0, 4] : [4, 0], q = f ? 1 : 0; return { solids: [[o.x, o.z, w, d, h, o.y, W, 4]], ramps: [[o.x - a[0], o.z - a[1], w, d, h, q, 'bank', o.y, W, 4], [o.x + a[0], o.z + a[1], w, d, h, q + 2, 'bank', o.y, W, 4]], rails: [f ? [o.x + 1.6, o.y + h + 0.5, o.z - 2, o.x + 1.6, o.y + h + 0.5, o.z + 2] : [o.x - 2, o.y + h + 0.5, o.z + 1.6, o.x + 2, o.y + h + 0.5, o.z + 1.6]] }; } },
  { id: 'spine', name: 'Spine', w: 7, d: 5, make: (o) => { const f = o.dir % 2, [w, d] = turn(o.dir, 7, 2.5), a = f ? [0, 1.25] : [1.25, 0], q = f ? 1 : 0; return { ramps: [[o.x - a[0], o.z - a[1], w, d, 2 * o.s, q, 'quarter', o.y, W, 4], [o.x + a[0], o.z + a[1], w, d, 2 * o.s, q + 2, 'quarter', o.y, W, 4]] }; } },
  { id: 'stairs', name: 'Stairs', w: 5, d: 8, make: (o) => { const k = [[1, 0], [0, 1], [-1, 0], [0, -1]][o.dir], h = 0.4 * o.s, [w, d] = turn(o.dir, 5, 4.8), t = 4 * h + o.y; return { solids: [...stairs(o.x - k[0] * 4, o.z - k[1] * 4, 5, o.dir, 4, h, 0.8, o.y, S, 0), [o.x + k[0] * 1.6, o.z + k[1] * 1.6, w, d, 4 * h, o.y, S, 0]], rails: [[o.x + k[0] * -0.4, t + 0.72, o.z + k[1] * -0.4, o.x - k[0] * 4.6, o.y + 0.7, o.z - k[1] * 4.6]] }; } },
  { id: 'ledge', name: 'Ledge', w: 1, d: 6, make: (o) => { const [w, d] = turn(o.dir, 0.9, 6); return { solids: [[o.x, o.z, w, d, 0.45 * o.s, o.y, S, 0]] }; } },
  { id: 'rail', name: 'Rail', w: 1, d: 6, make: (o) => { const f = o.dir % 2, h = o.y + 0.6 * o.s; return { rails: [f ? [o.x, h, o.z - 3, o.x, h, o.z + 3] : [o.x - 3, h, o.z, o.x + 3, h, o.z]] }; } },
  { id: 'gap', name: 'Gap', w: 4, d: 12, make: (o) => { const f = o.dir % 2, [w, d] = turn(o.dir, 4, 3), a = f ? [0, 4.5] : [4.5, 0], q = f ? 1 : 0, h = 1.2 * o.s; return { ramps: [[o.x - a[0], o.z - a[1], w, d, h, q, 'bank', o.y, W, 4], [o.x + a[0], o.z + a[1], w, d, h, q + 2, 'bank', o.y, W, 4]], gap: true }; } },
  { id: 'box', name: 'Platform', w: 4, d: 4, make: (o) => ({ solids: [[o.x, o.z, 4, 4, 1.2 * o.s, o.y, W, 4]] }) },
  { id: 'light', name: 'Light', w: 1, d: 1, make: (o) => ({ lights: [[o.x, o.y, o.z]] }) },
  { id: 'cone', name: 'Cone', w: 1, d: 1, make: (o) => ({ cones: [[o.x, o.y, o.z]] }) },
];
export const pieceOf = (id) => PIECES.find((p) => p.id === id);
export const THEMES = [['ring', 'Neon'], ['pool', 'Noon'], ['plaza', 'October'], ['tide', 'Dawn'], ['snow', 'Dusk'], ['depot', 'Night']];

export function parkLayout(park) {
  const L = { start: park.start || [0, 26, 0], solids: [], ramps: [], rails: [], letters: [], gaps: [], lights: [], cones: [], tapes: [], couriers: [], far: [] };
  let n = 0;
  for (const it of park.items) {
    const m = pieceOf(it.p).make({ x: it.x, z: it.z, y: it.y || 0, dir: it.r || 0, s: it.s || 1 });
    for (const k of ['solids', 'ramps', 'rails', 'lights', 'cones']) if (m[k]) L[k].push(...m[k]);
    if (it.y > 0.05 && (m.solids || m.ramps)) { const p = pieceOf(it.p), t = (it.r || 0) % 2, w = (t ? p.w : p.d) - 0.4, d = (t ? p.d : p.w) - 0.4; L.solids.push([it.x, it.z, Math.max(0.4, w), Math.max(0.4, d), it.y - 0.02, 0, S, 0]); } // raised pieces stand on something
    if (m.gap) { const f = (it.r || 0) % 2, b = (s) => (f ? [it.x - 2.4, it.z + (s < 0 ? -8 : 2.2), it.x + 2.4, it.z + (s < 0 ? -2.2 : 8)] : [it.x + (s < 0 ? -8 : 2.2), it.z - 2.4, it.x + (s < 0 ? -2.2 : 8), it.z + 2.4]); L.gaps.push({ name: `Gap ${++n}`, pts: 400, a: b(-1), b: b(1), both: true }); }
  }
  return L;
}

const START = { name: 'First park', theme: 'ring', start: [0, 26, 0], items: [
  { p: 'quarter', x: 0, z: -28, r: 3 }, { p: 'quarter', x: -6, z: -28, r: 3 }, { p: 'quarter', x: 6, z: -28, r: 3 }, { p: 'quarter', x: 0, z: 29, r: 1 }, { p: 'quarter', x: -6, z: 29, r: 1 }, { p: 'quarter', x: 6, z: 29, r: 1 },
  { p: 'funbox', x: 0, z: 0, r: 1 }, { p: 'rail', x: 9, z: 4, r: 1 }, { p: 'ledge', x: -9, z: 2, r: 1 }, { p: 'stairs', x: 18, z: -8, r: 3 }, { p: 'spine', x: -20, z: 0, r: 1 }, { p: 'gap', x: 19, z: 14, r: 1 }, { p: 'light', x: -12, z: -14 }, { p: 'light', x: 12, z: 12 }, { p: 'cone', x: 4, z: 14 }, { p: 'cone', x: 4, z: 17 }, { p: 'cone', x: 4, z: 20 },
] };
export const parks = {
  all() { const l = store.get('parks', null); return Array.isArray(l) && l.length ? l : [JSON.parse(JSON.stringify({ ...START, id: 'p1' }))]; },
  get(id) { return parks.all().find((p) => p.id === id) || parks.all()[0]; },
  save(p) { const l = parks.all(), i = l.findIndex((q) => q.id === p.id), c = JSON.parse(JSON.stringify(p)); if (i < 0) l.push(c); else l[i] = c; return store.set('parks', l); },
  drop(id) { const l = parks.all().filter((p) => p.id !== id); store.set('parks', l); },
  fresh() { const l = parks.all(); let n = l.length + 1; while (l.some((p) => p.name === `Park ${n}`)) n++; return { id: `p${Date.now().toString(36)}`, name: `Park ${n}`, theme: 'pool', start: [0, 26, 0], items: [] }; },
};
