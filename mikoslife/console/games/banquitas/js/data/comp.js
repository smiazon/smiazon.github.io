// The season and the cup: who meets whom, what happened on the other grounds, the table, the bracket and the scorers. No screens in here.
// A match is [home, away, goals, goals, shots, shots] (the last two only after a shoot-out). [team, null] is a free day.
import { S, save } from '../core/save.js';
import { LEAGUES, teamOf } from './teams.js';
import { lineOf } from './state.js';
import { byId, teamOvr } from './db.js';
const rnd = Math.random, mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const might = (id) => teamOvr(lineOf(id, true).eleven);
const goals = (l) => { let k = 0, p = rnd(), e = Math.exp(-l); while (p > e && k < 8) { k++; p *= rnd(); } return k; };
/** a match nobody watched */
const far = (a, b, even) => { const d = (might(a) - might(b)) * 0.085, h = even ? 1 : 1.13; return [goals(1.3 * h * Math.exp(d)), goals(1.3 / h * Math.exp(-d))]; };
const score = (c, id, n) => { const l = lineOf(id, true).eleven.map(byId).filter((p) => p.pos !== 'GK'), w = l.map((p) => ({ ST: 6, LW: 3.4, RW: 3.4, CAM: 3, LM: 2, RM: 2, CM: 1.3 })[p.pos] || 0.35), all = w.reduce((x, y) => x + y, 0); while (n-- > 0) { let r = rnd() * all, i = 0; while (i < l.length - 1 && (r -= w[i]) > 0) i++; note(c, l[i].id, id); } };
const note = (c, p, t) => { const k = p + '@' + t; c.sc[k] = (c.sc[k] || 0) + 1; };

/** everybody meets everybody, twice when the league is small */
export function fixtures(ids) {
  const T = mix(ids); if (T.length % 2) T.push(null); const n = T.length, R = [];
  for (let r = 0; r < n - 1; r++) { const m = []; for (let i = 0; i < n / 2; i++) { const a = T[i], b = T[n - 1 - i], home = i ? i % 2 === 0 : r % 2 === 0; if (a === null || b === null) m.push([a ?? b, null]); else m.push(home ? [a, b] : [b, a]); } R.push(m); T.splice(1, 0, T.pop()); }
  return ids.length < 6 ? [...R, ...R.map((m) => m.map((x) => (x[1] === null ? [x[0], null] : [x[1], x[0]])))] : R;
}
/** eight at most, and never a free day for you */
export function drawCup(ids, me) { const n = ids.length >= 7 ? 8 : 4, L = [me, ...mix(ids.filter((x) => x !== me))].slice(0, n); if (L.length < n) { const best = L.slice(1).sort((a, b) => might(b) - might(a))[0], rest = mix(L.filter((x) => x !== best)); const m = [[best, null]]; while (rest.length) m.push([rest.pop(), rest.pop()]); return mix(m); } const x = mix(L), m = []; while (x.length) m.push([x.pop(), x.pop()]); return m; }

export const running = (k) => { const c = S.data.comp[k]; if (!c) return null; const ok = c.R && c.sc && LEAGUES.some((l) => l.id === c.lg) && teamOf(c.me) && c.R.every((r) => r.every((m) => teamOf(m[0]) && (m[1] === null || teamOf(m[1])))); if (!ok) S.data.comp[k] = null; return ok ? c : null; };
export function begin(k, lg, me, diff) { const ids = LEAGUES.find((l) => l.id === lg).teams.map((t) => t.id); const c = S.data.comp[k] = { k, lg, me, diff, md: 0, R: k === 'season' ? fixtures(ids) : [drawCup(ids, me)], sc: {}, end: 0 }; roll(c); save(); return c; }
export const mine = (c) => (c.end ? null : c.R[c.md]?.find((m) => m[1] !== null && m.includes(c.me)) || null);
export const won = (m) => (m[1] === null ? m[0] : m[2] + (m[4] || 0) > m[3] + (m[5] || 0) ? m[0] : m[1]);
const lost = (m) => (won(m) === m[0] ? m[1] : m[0]);
/** the other grounds of this round */
const others = (c) => { for (const m of c.R[c.md]) { if (m[1] === null || m[2] !== undefined) continue; [m[2], m[3]] = far(m[0], m[1], c.k === 'cup'); if (c.k === 'cup' && m[2] === m[3]) { const a = 3 + (rnd() * 3 | 0), h = rnd() < 0.5; m[4] = h ? a : a - 1; m[5] = h ? a - 1 : a; } score(c, m[0], m[2]); score(c, m[1], m[3]); } };
/** on to your next match, or to the end */
function roll(c) {
  for (let g = 0; g < 60 && !c.end && !mineOpen(c); g++) {
    others(c); if (c.k === 'cup') { const w = c.R[c.md].map(won); if (w.length === 1) { c.end = 1; break; } const next = []; for (let i = 0; i < w.length; i += 2) next.push([w[i], w[i + 1]]); c.R.push(next); c.md++; } else if (++c.md >= c.R.length) c.end = 1;
  }
}
const mineOpen = (c) => { const m = mine(c); return m && m[2] === undefined; };
/** your result. my, their: goals. events: [[player, mine?]]. pens: [mine, theirs] after a shoot-out. Answers 'pens' when a cup tie is still level */
export function result(c, my, their, events = [], pens) {
  const m = mine(c); if (!m) return 'over'; const h = m[0] === c.me;
  if (c.hold) { [my, their] = c.hold.s; events = c.hold.e; } else if (c.k === 'cup' && my === their && !pens) { c.hold = { s: [my, their], e: events }; save(); return 'pens'; }
  delete c.hold; m[2] = h ? my : their; m[3] = h ? their : my; if (pens) { m[4] = h ? pens[0] : pens[1]; m[5] = h ? pens[1] : pens[0]; }
  for (const [p, us] of events) note(c, p, us ? c.me : m[h ? 1 : 0]); roll(c); let gift = null; if (c.end) gift = prize(c); save(); return gift || 'next';
}
export function table(c) {
  const T = new Map(LEAGUES.find((l) => l.id === c.lg).teams.map((t) => [t.id, { id: t.id, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0, run: [] }]));
  for (const r of c.R) for (const m of r) { if (m[1] === null || m[2] === undefined) continue; const x = T.get(m[0]), y = T.get(m[1]), d = Math.sign(m[2] - m[3]); for (const [q, f, a, s] of [[x, m[2], m[3], d], [y, m[3], m[2], -d]]) { q.p++; q.f += f; q.a += a; q[s > 0 ? 'w' : s < 0 ? 'l' : 'd']++; q.pts += s > 0 ? 3 : s < 0 ? 0 : 1; q.run.push('LDW'[s + 1]); } }
  return [...T.values()].sort((a, b) => b.pts - a.pts || b.f - b.a - (a.f - a.a) || b.f - a.f || (a.id < b.id ? -1 : 1));
}
export const champion = (c) => (!c.end ? null : c.k === 'season' ? table(c)[0].id : won(c.R[c.R.length - 1][0]));
export const scorers = (c, n = 5) => Object.entries(c.sc).map(([k, v]) => { const i = k.lastIndexOf('@'); return { p: byId(k.slice(0, i)), t: k.slice(i + 1), n: v }; }).filter((x) => x.p).sort((a, b) => b.n - a.n || (a.p.name < b.p.name ? -1 : 1)).slice(0, n);
export const roundName = (c, i = c.md) => { if (c.k === 'season') return `Round ${Math.min(i + 1, c.R.length)} of ${c.R.length}`; const n = c.R[0].length >> i; return n <= 1 ? 'Final' : n === 2 ? 'Semi-final' : 'Quarter-final'; };
/** what it was worth. Paid once, when the last whistle has gone */
function prize(c) {
  const D = S.data, w = champion(c) === c.me; let coins = 0; if (c.k === 'season') coins = [4000, 1500, 800][table(c).findIndex((x) => x.id === c.me)] || 0; else { const f = c.R[c.R.length - 1][0]; coins = w ? 3000 : lost(f) === c.me ? 1200 : 0; }
  D.coins += coins; if (w) { D.packs.push('gold'); D.comp.won[c.k]++; } return { win: w, coins, pack: w ? 'gold' : null };
}
export { S, save };
