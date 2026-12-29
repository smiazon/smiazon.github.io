// ============================================================================
//  js/talk/memory.js: who says what, and never twice (2026-12-28, the owner: "i want it to basically never repeat what someone is saying, i want
//  every convo to feel unique ... each street being a unique data set of phrases. each plcace too").
//  What Miko has heard is kept across visits in 'miko.talk.v1': five letters a line, oldest first, wiped with a new game. A line comes back
//  only when every other line that fits here and now has been said, and then the one heard longest ago comes first.
//  A person: the nearest place's own lines, then their street's, the streets next to it, then the lines that fit anywhere; the older talk
//  (poems.js, wildfacts.js) is mixed in by whoever calls. An animal: its kind's lines, and the ground's it stands on.
//  The text is brought in by area, a file at a time, as she comes near (index.js). S.plainTalk and S.noAlive turn it off. window.__talk for tests.
// ============================================================================
import { S, VIBE } from '../core.js';
import { streetAt } from '../world.js';
import { CLK } from '../daytime.js';
import { dog } from '../actors.js';
import { PLACES, STREETS, LIFE, BEASTS, GROUND } from './index.js';
import { readSet, fits, idOf, openOf, hourTag } from './hash.js';

const KEY = 'miko.talk.v1', hyp = Math.hypot;
/* ---- what she has heard: a Set keeps the order things were put in, so its first is the oldest */
const HEARD = new Set(); try { const s = localStorage.getItem(KEY) || ''; for (let i = 0; i + 5 <= s.length; i += 5) HEARD.add(s.slice(i, i + 5)); } catch (e) {}
let saveT = 0; const write = () => { saveT = 0; try { localStorage.setItem(KEY, [...HEARD].join('')); } catch (e) {} };
const save = () => { if (!saveT) saveT = setTimeout(write, 2500); };
if (typeof addEventListener === 'function') addEventListener('pagehide', () => { if (saveT) { clearTimeout(saveT); write(); } });
import('../save.js').then(m => m.onWipe && m.onWipe.push(() => { HEARD.clear(); RECENT.length = 0; clearTimeout(saveT); saveT = 0; try { localStorage.removeItem(KEY); } catch (e) {} })).catch(() => {});
export const heard = t => HEARD.has(idOf(t));
/* ---- the last openings said: nobody close by begins the same way */
const RECENT = [], NEAR = 16;
const free = l => !RECENT.includes(l.op);
export function note(t) { const id = idOf(t); HEARD.delete(id); HEARD.add(id); RECENT.push(openOf(t)); if (RECENT.length > NEAR) RECENT.shift(); save(); return t; }

/* ---- the text, a file at a time */
const FILES = new Map(), SETS = new Map();/* file → its texts | a promise; set id → its lines */
export function bring(f) { let q = FILES.get(f); if (!q) { q = import(`./${f}.js`).then(m => { FILES.set(f, m.default); return m.default; }).catch(e => { console.warn('[talk]', f, e.message); FILES.set(f, {}); return {}; }); FILES.set(f, q); } return q; }
const set = (f, id) => { const k = f + '/' + id; let L = SETS.get(k); if (L) return L; const F = FILES.get(f); if (!F || F.then) { bring(f); return null; } L = readSet(F[id] || ''); SETS.set(k, L); return L; };

/* ---- where one stands */
const placesAt = (x, z, more = 0) => PLACES.map(p => [p, hyp(p[2][0] - x, p[2][1] - z) - p[3]]).filter(q => q[1] < more).sort((a, b) => a[1] - b[1]).map(q => q[0]);
const nameAt = (x, z) => { try { return streetAt(x, z) || ''; } catch (e) { return ''; } };
const NB = new Map();/* the streets round a spot, worked out once for every 24 m of ground */
function streetsAt(x, z) { const k = Math.round(x / 24) + ',' + Math.round(z / 24); let L = NB.get(k); if (L) return L; const N = []; for (const r of [34, 70]) for (let i = 0; i < 6; i++) { const n = nameAt(x + Math.sin(i * 1.047) * r, z + Math.cos(i * 1.047) * r); if (n && !N.includes(n)) N.push(n); } if (NB.size > 400) NB.clear(); NB.set(k, N); return N; }

/* ---- the moment */
/* the season and the sky as they look: the glasses that bring their own winter, spring or rain count too */
const LOOK = { snow: 'winter', snownight: 'winter', spring: 'spring', summer: 'summer', autumn: 'fall' };
export const seaNow = q => VIBE && (LOOK[VIBE.key] || VIBE.snow && 'winter') || q || 'fall';
export const wetNow = () => /rain|storm|shower/.test(S.weather || '') || !!(VIBE && VIBE.rain);
export const snowNow = () => S.weather === 'snow' || !!(VIBE && VIBE.snow);
const now = (o = {}) => { const h = o.h ?? CLK.hold ?? CLK.h ?? 12, T = new Set([hourTag(h)]), sea = seaNow(o.sea); T.add(sea === 'winter' ? 'wi' : sea === 'spring' ? 'sp' : sea === 'summer' ? 'su' : 'fa'); if (wetNow()) T.add('r'); if (snowNow()) T.add('sn'); return { tags: T, kid: !!o.kid }; };

/* one of these pools: [weight, lines]. What she hasn't heard comes first; the line that suits this very hour or weather before the ones that always do */
const pick = a => a[Math.random() * a.length | 0];
function choose(P, n) { const A = P.filter(p => p[1] && p[1].length).map(([w, L]) => [w, L.filter(l => fits(l, n))]); let F = A.map(([w, L]) => [w, L.filter(l => !HEARD.has(l.id) && free(l))]).filter(p => p[1].length);
  if (!F.length) F = A.map(([w, L]) => [w, L.filter(l => !HEARD.has(l.id))]).filter(p => p[1].length);
  if (F.length) { let s = 0; for (const p of F) s += p[0]; let r = Math.random() * s, L = F[F.length - 1][1]; for (const p of F) if ((r -= p[0]) <= 0) { L = p[1]; break; } const own = L.filter(l => l.w && l.w.some(t => t !== 'k')); return { t: pick(own.length && Math.random() < 0.45 ? own : L).t, fresh: true }; }
  /* everything that fits has been said: the one from longest ago */
  const by = new Map(); for (const p of A) for (const l of p[1]) by.set(l.id, l); for (const id of HEARD) { const l = by.get(id); if (l && free(l)) return { t: l.t, fresh: false }; } for (const id of HEARD) if (by.has(id)) return { t: by.get(id).t, fresh: false }; return null; }

/* a person's line. o: {x, z, bump, h, sea, kid, old: () => a line of the older talk, or null} */
export function human(o) { if (S.plainTalk || S.noAlive) return null; const n = now(o), L = f => LIFE.map(q => set(q, f)).filter(Boolean).flat();
  if (o.bump) { const c = choose([[1, L('bump')]], n); return c ? note(c.t) : null; }
  if (o.old && Math.random() < 0.14) for (let k = 0; k < 4; k++) { const t = o.old(); if (t && !heard(t) && free({ op: openOf(t) })) return note(t); }
  const P = placesAt(o.x, o.z), pools = P.slice(0, 2).map((p, i) => [i ? 1 : 5, set(p[1], p[0])]), here = nameAt(o.x, o.z), H = STREETS[here]; if (H) pools.push([P.length ? 2.2 : 5, set(H[1], H[0])]);
  for (const s of streetsAt(o.x, o.z)) { const q = STREETS[s]; if (q && s !== here && !(H && q[0] === H[0])) pools.push([0.22, set(q[1], q[0])]); }
  pools.push([1.5, L('any')]); const c = choose(pools, n); if (!c) return null;
  if (!c.fresh && o.old) for (let k = 0; k < 6; k++) { const t = o.old(); if (t && !heard(t)) return note(t); }
  return note(c.t); }

/* an animal's line. k: its kind; o: {x, z, near: it has just told a story she listened to} */
export function beast(k, o) { if (S.noAlive || !BEASTS[k]) return null; const f = BEASTS[k], n = now({ h: o.h, sea: o.sea }), all = Object.values(BEASTS).filter((v, i, a) => a.indexOf(v) === i), any = all.map(q => set(q, 'any')).filter(Boolean).flat();
  if (o.near) { const c = choose([[1, all.map(q => set(q, 'near')).filter(Boolean).flat()]], n); if (c && c.fresh) return note(c.t); }
  const g = GROUND.filter(q => hyp(q[2][0] - o.x, q[2][1] - o.z) < q[3]).map(q => [2, set(q[1], q[0])]); const c = choose([[5, set(f, k)], [2, any], ...g], n);
  if (c && !c.fresh && o.old) for (let i = 0; i < 6; i++) { const t = o.old(); if (t && !heard(t)) return note(t); }
  return c ? note(c.t) : null; }

/* ---- the files round her, before anybody speaks */
let lx = 1e9, lz = 1e9;
export function around(x, z) { for (const p of placesAt(x, z, 130)) bring(p[1]); for (const s of [nameAt(x, z), ...streetsAt(x, z)]) if (STREETS[s]) bring(STREETS[s][1]); for (const f of LIFE) bring(f); for (const f of new Set(Object.values(BEASTS))) bring(f); for (const g of GROUND) if (hyp(g[2][0] - x, g[2][1] - z) < g[3] + 130) bring(g[1]); }
if (typeof document !== 'undefined') setInterval(() => { if (!document.body.classList.contains('playing') || S.indoor || S.noAlive || !dog || !dog.pos) return; const { x, z } = dog.pos; if (hyp(x - lx, z - lz) < 30) return; lx = x; lz = z; around(x, z); }, 1200);
export const TALK = { HEARD, RECENT, FILES, SETS, human, beast, around, placesAt, streetsAt, nameAt, now, write };
if (typeof window !== 'undefined') window.__talk = TALK;
