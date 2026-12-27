// The clubs as you left them: league sides with your shirts and line ups, and your own club with its cards, coins and market.
import { S, save } from '../core/save.js';
import { teamOf, leagueOf, clash } from './teams.js';
import { byId, bestEleven, chemistry, teamOvr, price, quickSell, P } from './db.js';
import { FORM, FEW, fit } from './formations.js';
const HEX = /^#[0-9a-f]{6}$/i, okKit = (k, d) => { const o = { ...d }; if (k && typeof k === 'object') for (const q in d) if (typeof k[q] === 'string' && (q === 'pattern' ? /^[a-z]+$/.test(k[q]) : HEX.test(k[q]))) o[q] = k[q]; return o; };
export const team = teamOf;
export function kitOf(id, which) { const t = team(id); return okKit(S.data.kits[id]?.[which], t[which]); }
export function setKit(id, which, k) { (S.data.kits[id] ||= {})[which] = k; save(); }
/** once claimed, Miko plays for every team you pick, but not for a country */
export const hasMiko = (id) => !!S.data.miko && leagueOf(id).id !== 'world';
export function lineOf(id, opp) { const t = team(id), s = S.data.lineups[id], sq = hasMiko(id) && !opp ? [...t.squad, 'miko'] : t.squad; let form = t.form, eleven = null; if (s && FORM[s.form]) { form = s.form; if (Array.isArray(s.eleven) && s.eleven.length === 11 && new Set(s.eleven).size === 11) { const e = s.eleven.slice(), k = e.indexOf('miko'); if (k >= 0 && !sq.includes('miko')) e[k] = bestOf(t.squad.filter((x) => !e.includes(x)), FORM[form].slots[k].pos); else if (sq.includes('miko') && k < 0 && !s.saw) { const f = FORM[form].slots.findIndex((q) => q.pos === 'ST'); e[f] = 'miko'; } if (e.every((x) => sq.includes(x))) eleven = e; } } eleven ||= bestEleven(sq, form); return { form, eleven, bench: sq.filter((x) => !eleven.includes(x)) }; }
const bestOf = (ids, pos) => ids.map(byId).sort((a, b) => b.ovr + fit(pos, b.pos) * 9 - a.ovr - fit(pos, a.pos) * 9)[0]?.id;
export function setLine(id, l) { S.data.lineups[id] = { form: l.form, eleven: l.eleven, saw: hasMiko(id) }; save(); }
/** how somebody feels this week, -2 to 2. It changes after every match you play and moves his numbers by as much */
export function formOf(p) { const k = (p.base || p.id) + ':' + (S.data.played + S.data.league.played); let h = 2166136261; for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; const v = (h >>> 3) % 100; return v < 8 ? -2 : v < 26 ? -1 : v < 66 ? 0 : v < 90 ? 1 : 2; }
const felt = (p, add = 0) => { if (p.magic) return p; const d = add + formOf(p); if (!d) return p; const st = {}; for (const q in p.st) st[q] = Math.max(20, Math.min(99, p.st[q] + d)); return { ...p, st }; };
export function leagueSide(id, which, opp) { const t = team(id), l = lineOf(id, opp); return { id, name: t.name, short: t.short, form: l.form, style: t.style, eleven: l.eleven.map((x) => felt(byId(x))), bench: l.bench.slice(0, 7).map((x) => felt(byId(x))), kit: kitOf(id, which), gk: t.gk }; }
/** the few who play when it is fewer than eleven. mine: {form, ids} as picked by hand, else the best for each place */
export function fewSide(a, n, mine) {
  if (n >= 11) return a; const F = FEW[n].find((f) => f.id === mine?.form) || FEW[n][0], all = [...a.eleven, ...a.bench], by = new Map(all.map((p) => [p.id, p])), got = Array.isArray(mine?.ids) && mine.ids.length === n && new Set(mine.ids).size === n && mine.ids.every((i, k) => by.has(i) && (F.slots[k].pos === 'GK') === (by.get(i).pos === 'GK')) ? mine.ids.map((i) => by.get(i)) : null, used = new Set();
  const out = got || []; if (!got) [...F.slots.keys()].sort((x, y) => (F.slots[y].pos === 'ST' ? 1 : 0) - (F.slots[x].pos === 'ST' ? 1 : 0)).forEach((i) => { const s = F.slots[i]; let best = null, bs = -1e9; for (const p of all) { if (used.has(p.id) || (p.base && used.has(p.base)) || (s.pos === 'GK') !== (p.pos === 'GK')) continue; const v = p.ovr + fit(s.pos, p.pos) * 7 + (p.magic ? (s.pos === 'ST' || (n < 4 && /W|M/.test(s.pos)) ? 300 : -200) : 0); if (v > bs) { bs = v; best = p; } } used.add(best.id); if (best.base) used.add(best.base); out[i] = best; });
  return { ...a, n, few: F.id, slots: F.slots, eleven: out, bench: [], all };
}
/** the away side wears whatever can be told apart */
export function dress(a, b, bAlt) { if (clash(a.kit, b.kit) && bAlt) b.kit = bAlt; if (clash(a.kit, b.kit)) b.kit = { ...b.kit, c1: clash(a.kit, { c1: '#f4f0e6' }) ? '#26262c' : '#f4f0e6', num: clash(a.kit, { c1: '#f4f0e6' }) ? '#f4f0e6' : '#26262c' }; return b; }

// ---- your club
export const item = (u) => S.data.club.find((c) => c.u === u);
export const cardOf = (u) => { const c = item(u); return c ? byId(c.p) : null; };
export const addCard = (pid) => { const c = { u: S.data.uid++, p: pid, g: 0 }; S.data.club.push(c); return c; };
export const DEFKIT = { c1: '#a8c84a', c2: '#1c2126', pattern: 'chevron', shorts: '#1c2126', socks: '#1c2126', num: '#1c2126', trim: '#1c2126' };
export const utKit = () => okKit(S.data.kit, DEFKIT);
export function tidy() { const D = S.data; if (!FORM[D.form]) D.form = '4-4-2'; D.club = D.club.filter((c) => c && byId(c.p)); let mx = 0; for (const c of D.club) mx = Math.max(mx, c.u || 0); if (!(D.uid > mx)) D.uid = mx + 1; const seen = new Set(), chk = (u) => { if (u === null || !item(u) || seen.has(u)) return null; seen.add(u); return u; }; D.squad = D.squad.map(chk); D.bench = D.bench.map(chk); D.list = D.list.filter((l) => l && byId(l.p)); }
/** the one offer in the game: she joins the club, takes the front place, and plays for every team at kick off */
export function claimMiko() { const D = S.data; if (D.miko) return false; D.miko = true; if (!D.club.some((c) => c.p === 'miko')) addCard('miko'); if (D.squad.some(Boolean)) seatMiko(); save(); return true; }
export function seatMiko() { const D = S.data, c = D.club.find((q) => q.p === 'miko'); if (!c || D.squad.includes(c.u)) return; const k = FORM[D.form].slots.findIndex((s) => s.pos === 'ST'), old = D.squad[k]; D.bench = D.bench.map((u) => (u === c.u ? null : u)); D.squad[k] = c.u; if (old) { const e = D.bench.indexOf(null); if (e >= 0) D.bench[e] = old; else D.bench[6] = old; } }
export const inSquad = (u) => S.data.squad.includes(u) || S.data.bench.includes(u);
export const twin = (a, b) => { const p = byId(a), q = byId(b); return p && q && (p.base || p.id) === (q.base || q.id); };
/** fill the eleven and the bench with the best there is */
export function autoSquad() { const D = S.data, by = new Map(); for (const c of [...D.club].sort((a, b) => byId(b.p).ovr - byId(a.p).ovr)) { const k = byId(c.p).base || c.p; if (!by.has(k)) by.set(k, c); } const L = [...by.values()], e = bestEleven(L.map((c) => c.p), D.form); D.squad = e.map((id) => (id ? L.find((c) => c.p === id).u : null)); const rest = L.filter((c) => !D.squad.includes(c.u)); const gk = rest.find((c) => byId(c.p).pos === 'GK'), b = [gk, ...rest.filter((c) => c !== gk)].filter(Boolean).slice(0, 7); D.bench = Array.from({ length: 7 }, (_, i) => b[i]?.u ?? null); save(); }
export const squadIds = () => S.data.squad.map((u) => cardOf(u)?.id || null);
export const squadInfo = () => { const ids = squadIds(); return { ids, ovr: teamOvr(ids.filter(Boolean)), chem: chemistry(ids, S.data.form), full: ids.every(Boolean) }; };
export function utSide() { const D = S.data, i = squadInfo(), up = (p, k) => felt(p, Math.round(((i.chem.per[k] ?? 6) - 6) * 0.6)); const kit = utKit(); return { id: 'me', name: D.name || 'My Club', short: (D.name || 'My Club').replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase() || 'CLU', form: D.form, style: 'patient', eleven: i.ids.map((x, k) => up(byId(x), k)), bench: D.bench.map(cardOf).filter(Boolean).map((p) => felt(p)), kit, gk: { ...kit, c1: '#e0a82e', c2: '#e0a82e', pattern: 'plain', socks: '#e0a82e', num: '#1c2126', shorts: '#1c2126' } }; }
export function sell(u) { const D = S.data, c = item(u); if (!c || inSquad(u) || c.p === 'miko') return 0; const v = quickSell(byId(c.p)); D.club = D.club.filter((x) => x !== c); D.coins += v; save(); return v; }
/** the market: ten cards that change every quarter of an hour or when you ask again */
export function market(force) { const D = S.data, k = Math.floor(Date.now() / 9e5); if (!D.market || !Array.isArray(D.market.items) || force || D.market.k !== k) { const L = P.filter((p) => (p.icon ? Math.random() < 0.05 : !p.legend || Math.random() < 0.12)), out = [], have = new Set(); while (out.length < 10) { const p = L[Math.random() * L.length | 0]; if (have.has(p.id) || (p.ovr < 65 && Math.random() < 0.6)) continue; have.add(p.id); out.push({ p: p.id, price: Math.round(price(p) * (0.85 + Math.random() * 0.5) / 10) * 10 }); } D.market = { k, items: out.sort((a, b) => byId(b.p).ovr - byId(a.p).ovr) }; save(); } return D.market.items; }
export function buy(it) { const D = S.data; if (D.coins < it.price) return false; D.coins -= it.price; D.market.items = D.market.items.filter((x) => x !== it); const c = addCard(it.p); save(); return c; }
export function offer(u, pr) { const D = S.data, c = item(u); if (!c || inSquad(u) || c.p === 'miko' || D.list.length >= 12) return false; D.club = D.club.filter((x) => x !== c); D.list.push({ p: c.p, price: pr, n: 0 }); save(); return true; }
export function withdraw(l) { const D = S.data; D.list = D.list.filter((x) => x !== l); addCard(l.p); save(); }
/** somebody may have bought what you listed. Called after every match */
export function sales() { const D = S.data, sold = []; D.list = D.list.filter((l) => { const r = l.price / price(byId(l.p)); l.n = (l.n || 0) + 1; if (Math.random() < Math.max(0, 1.15 - r * 0.62)) { sold.push(l); D.coins += Math.round(l.price * 0.95); return false; } return true; }); return sold; }
/** the money after a match */
export function wages(g, bonus = 0, ut = true) { const d = g.score[0] - g.score[1], L = [['Played', ut ? 300 : 120], [d > 0 ? 'Win' : d === 0 ? 'Draw' : 'Defeat', d > 0 ? (ut ? 500 : 200) : d === 0 ? (ut ? 220 : 80) : 0], ['Goals', Math.min(6, g.score[0]) * (ut ? 80 : 30)]]; if (!g.score[1]) L.push(['Clean sheet', ut ? 150 : 50]); if (bonus) L.push(['Strong opponent', bonus]); return L.filter((x) => x[1]); }
export { save, S };
