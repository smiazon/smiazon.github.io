// The players as the game knows them: numbers from their rating, place and animal, card colours, and how eleven of them fit together.
import { RAW, LEGENDS } from './roster.js';
import { LEAGUE, TEAMS, CLUBS, QUARTERS, FAMOF } from './teams.js';
import { CLASSICS, WORLD, rows } from './world.js';
import { ICONS } from './icons.js';
import * as ART from '../art/icons.js';
import { FORM, fit, LINE } from './formations.js';
import { RNG } from '../core/rng.js';
import { SPECIES } from '../art/head.js';

export const STATS = ['pac', 'sho', 'pas', 'dri', 'def', 'phy'];
export const STATNAME = { pac: 'PAC', sho: 'SHO', pas: 'PAS', dri: 'DRI', def: 'DEF', phy: 'PHY' };
export const GKNAME = { pac: 'SPD', sho: 'DIV', pas: 'KIC', dri: 'REF', def: 'POS', phy: 'HAN' };
const SHAPE = { GK: [-14, 0, -6, 2, 0, 0], CB: [-8, -30, -12, -14, 4, 6], LB: [6, -18, -2, -2, 0, 0], RB: [6, -18, -2, -2, 0, 0], CDM: [-4, -14, 0, -4, 1, 4], CM: [-3, -6, 4, 1, -8, -2], CAM: [0, 0, 4, 4, -26, -8], LM: [6, -4, 1, 3, -20, -6], RM: [6, -4, 1, 3, -20, -6], LW: [8, 0, -2, 4, -34, -10], RW: [8, 0, -2, 4, -34, -10], ST: [2, 4, -10, 0, -38, 2] };
const BEAST = { hare: [8, 0, 0, 2, -2, -6], elephant: [-12, 2, 0, -8, 6, 12], bear: [-6, 2, -2, -4, 4, 9], horse: [6, 0, 0, 0, 0, 3], turtle: [-14, 0, 4, 2, 6, 4], rat: [4, 0, 1, 5, -3, -8], fox: [3, 2, 0, 4, -3, -4], cat: [3, 0, 0, 6, -3, -4], heron: [0, 0, 5, 0, 1, -5], bull: [0, 2, -4, -5, 4, 9], hippo: [-10, 3, 0, -6, 5, 10], moose: [-3, 2, -2, -4, 3, 8], frog: [2, 2, 0, 4, -3, -4], croc: [-3, 2, -3, -3, 5, 5], goose: [2, 0, 1, 0, 1, 1], pigeon: [3, -2, 4, 0, -1, -3], otter: [1, 0, 2, 4, 0, -2], owl: [-2, 0, 5, 0, 3, -2], lynx: [5, 1, 0, 3, 0, -1], wolf: [3, 1, 0, 0, 2, 2], pug: [-3, 1, 1, 3, 1, 1], goat: [2, 3, -1, 1, -1, 2], giraffe: [2, 1, 1, -5, 0, 2] };
const BOOTS = ['#f4f4f0', '#26262c', '#e8f03a', '#ff5a3a', '#4ac8f0', '#ff6ab0', '#f4f4f0'];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const P = [], BYID = {};
function make(row, i, legend, real, n0) {
  const [name, sp0, pos, r, club, coat, style, tint] = row.split('|'), sp = sp0, ovr = +r, R = new RNG(name + sp), sh = SHAPE[pos], bt = BEAST[sp] || SPECIES[sp].stat || [0, 0, 0, 0, 0, 0], st = {};
  STATS.forEach((k, n) => { st[k] = Math.round(clamp(ovr + sh[n] + bt[n] * 0.8 + R.range(-3, 3), 22, 99)); });
  const p = { id: (legend ? 'l' : 'p') + i, i, name, sp, pos, ovr, club, num: 0, st, look: { sp, coat: +coat || 0, style: style || '', tint: tint || '' }, quarter: legend ? 'Old Port' : R.pick(QUARTERS), fam: FAMOF[sp] || SPECIES[sp].fam, boot: R.pick(BOOTS), skill: ovr >= 84 ? 5 : clamp(1 + Math.floor((st.dri - 46) / 10), 1, 5), foot: R.chance(0.22) ? -1 : 1, weak: 3, legend: !!legend }; { const Q = new RNG(name + 'other foot'), u = Q.range(0, 1) + (st.dri + st.pas - 140) * 0.006; p.weak = pos === 'GK' ? 1 + (u > 0.5) : u < 0.1 ? 1 : u < 0.42 ? 2 : u < 0.78 ? 3 : u < 1.0 ? 4 : 5; } // the other foot, 1 to 5
  if (real) { p.id = 'w' + club + n0; p.real = true; p.quarter = ''; p.tier = ovr >= 75 ? 'gold' : 'silver'; p.rare = ovr >= 84; BYID[p.id] = p; return p; }
  p.tier = legend ? 'legend' : ovr >= 75 ? 'gold' : ovr >= 65 ? 'silver' : 'bronze'; p.rare = legend || ovr % 10 >= 8 || ovr >= 80 || R.chance(0.2); P.push(p); BYID[p.id] = p; return p;
}
RAW.split('\n').forEach((r, i) => make(r, i)); const nRaw = RAW.split('\n').length; LEGENDS.split('\n').forEach((r, i) => { make(r, i, true).i = nRaw + i; });
// the real teams keep to themselves: never in a pack, never on the market
export const W = []; { let n = nRaw + LEGENDS.split('\n').length; for (const t of [...CLASSICS, ...WORLD]) rows(t).forEach((r, k) => W.push(make(r, n++, false, true, k))); }
// the icons: one card each for packs and the market, and one for every side they play for (they start there)
export const ICON = []; ICONS.forEach((c, k) => { if (!SPECIES[c.sp]) return; const card = (id, club, pos, num, base) => { const p = { id, base, i: 0, name: c.name, sp: c.sp, pos, ovr: c.ovr, club, num, st: Object.fromEntries(STATS.map((s, n) => [s, c.st[n]])), look: { ...(ART.ICON_LOOKS?.[c.sp]?.look || { sp: c.sp, coat: 0, style: '', tint: '' }) }, quarter: '', fam: SPECIES[c.sp].fam, boot: c.boot, skill: c.skill, weak: c.weak, foot: c.foot, legend: false, icon: c.king ? 'king' : 'icon', line: c.line, dance: c.dance, joy: c.joy || '', tier: 'icon', rare: true, real: !!base }; ICON.push(p); BYID[id] = p; return p; };
  P.push(card('ic' + k, c.teams[0][0], c.pos, c.teams[0][2])); for (const [club, pos, num] of c.teams) { let n = 16; while (BYID['w' + club + n]) n++; W.push(card('w' + club + n, club, pos, num, 'ic' + k)); } });
TEAMS.forEach((t) => { const L = [...P, ...W].filter((p) => p.club === t.id && (!p.icon || p.base)); const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; t.squad = L.map((p) => p.id); const want = { GK: [1, 12], LB: [3, 14], RB: [2, 15], CB: [4, 5, 16, 17], CDM: [6, 18], CM: [8, 13, 19], CAM: [10, 20], LM: [11, 21], LW: [11, 21], RM: [7, 22], RW: [7, 22], ST: [9, 10, 23, 24] }, used = new Set(L.filter((p) => p.icon).map((p) => p.num)); for (const p of L) { if (p.icon) continue; let n = (want[p.pos] || []).find((q) => !used.has(q)); if (!n) { n = 25; while (used.has(n)) n++; } used.add(n); p.num = n; } });
for (const p of P) if (!p.num) p.num = { GK: 1, LB: 3, RB: 2, CB: 4, CDM: 6, CM: 8, CAM: 10, LM: 11, LW: 11, RM: 7, RW: 7, ST: 9 }[p.pos];
// the golden hour: ten players on a good night, better numbers, their own card
const HOUR = ['Pistache', 'Vasquez', 'Granger', 'Zephyr', 'Lockhart', 'Beaumont', 'Holloway', 'Nightingale', 'Figaro', 'Rye'];
HOUR.forEach((n, i) => { const b = P.find((p) => p.name === n); if (!b) return; const st = {}; for (const k of STATS) st[k] = Math.min(99, b.st[k] + 5); const p = { ...b, id: 'h' + i, base: b.id, ovr: Math.min(96, b.ovr + 5), st, tier: 'hour', rare: true, look: { ...b.look } }; P.push(p); BYID[p.id] = p; });

// Miko. One card, never in a pack, never for sale. Every number says 123; the legs use what a body can take and the rest is magic (match/magic.js)
export const MIKO = { id: 'miko', i: nRaw + LEGENDS.split('\n').length + W.filter((p) => !p.icon).length, name: 'Miko', sp: 'iggy', pos: 'ST', ovr: 123, club: 'miko', num: 1, st: Object.fromEntries(STATS.map((k) => [k, 123])), look: { sp: 'iggy', coat: 0, style: 'crown', tint: '#d9941a' }, quarter: 'Old Port', fam: 'paw', boot: '#f2c33c', skill: 6, weak: 6, foot: 1, legend: false, magic: true, tier: 'royal', rare: true };
BYID.miko = MIKO; ICON.forEach((p, k) => { p.i = MIKO.i + 1 + k; });

export const byId = (id) => BYID[id];
export const teamOvr = (ids) => { const L = ids.map(byId).filter(Boolean); return L.length ? Math.round(L.reduce((s, p) => s + p.ovr, 0) / Math.max(11, L.length)) : 0; };
/** attack, middle, defence of an eleven, for the select screen */
export function lines(ids) { const g = [[], [], []]; for (const id of ids) { const p = byId(id); if (!p) continue; const l = LINE[p.pos]; g[l >= 3 ? 0 : l === 2 ? 1 : 2].push(p.ovr); } return g.map((a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 50)); }
/** 0 no link, 1 thin, 2 strong: the same club, the same quarter of town, the same family */
export function link(a, b) { if (!a || !b) return -1; if (a.legend || b.legend || a.magic || b.magic || a.icon || b.icon) return 2; const n = (a.club === b.club) + (a.quarter === b.quarter) + (a.fam === b.fam); return Math.min(2, n + (a.club === b.club && LEAGUE.some((t) => t.id === a.club) ? 1 : 0)); }
/** ids in the order of the formation -> {total 0..100, per: [0..10], links} */
export function chemistry(ids, formId) {
  const f = FORM[formId], L = ids.map(byId), links = f.links.map(([a, b]) => [a, b, link(L[a], L[b])]);
  const per = L.map((p, i) => { if (!p) return 0; const m = links.filter((l) => l[0] === i || l[1] === i), av = m.length ? m.reduce((s, l) => s + Math.max(0, l[2]), 0) / m.length : 0; return clamp(Math.round([0.2, 0.55, 0.85, 1][p.magic && f.slots[i].pos !== 'GK' ? 3 : fit(f.slots[i].pos, p.pos)] * (4 + av * 4)), 0, 10); });
  return { total: Math.min(100, Math.round(per.reduce((a, b) => a + b, 0) / 0.95)), per, links };
}
/** price on the transfer list */
export const price = (p) => { const base = p.tier === 'icon' ? 150000 : p.tier === 'legend' ? 60000 : p.tier === 'hour' ? 24000 : p.ovr >= 84 ? 9000 : p.ovr >= 80 ? 3600 : p.ovr >= 75 ? 1100 : p.ovr >= 65 ? 380 : 160; return Math.round(base * (1 + Math.max(0, (p.ovr % 5)) * 0.18) / 10) * 10; };
export const quickSell = (p) => Math.round(price(p) * 0.32 / 10) * 10;
/** put the best eleven of these in a formation */
export function bestEleven(ids, formId) { const pool = ids.map(byId).filter(Boolean), used = new Set(), out = Array(11).fill(null); /* Miko and the icons choose their place first */ for (const p of pool.filter((q) => q.magic || q.icon).sort((a, b) => (b.magic ? 1 : 0) - (a.magic ? 1 : 0) || b.ovr - a.ovr)) { if (used.has(p.id) || (p.base && used.has(p.base))) continue; let k = -1, bf = 1; FORM[formId].slots.forEach((s, i) => { const f = s.pos === 'GK' ? 0 : p.magic ? (s.pos === 'ST' ? 3 : 0) : fit(s.pos, p.pos); if (!out[i] && f > bf) { bf = f; k = i; } }); if (k >= 0) { out[k] = p.id; used.add(p.id); if (p.base) used.add(p.base); } }
  FORM[formId].slots.map((s, i) => [s, i]).filter(([, i]) => !out[i]).sort((a, b) => (a[0].pos === 'GK' ? -1 : 0) - (b[0].pos === 'GK' ? -1 : 0)).forEach(([s, i]) => { let best = null, bs = -1; for (const p of pool) { if (used.has(p.id) || (p.base && used.has(p.base))) continue; const v = p.ovr + fit(s.pos, p.pos) * 9 - (p.magic && s.pos !== 'ST' ? 200 : 0); /* she plays up front, that is all she wants */ if (v > bs) { bs = v; best = p; } } if (best) { used.add(best.id); if (best.base) used.add(best.base); out[i] = best.id; } }); return out; }
export { CLUBS };
