// What is in a pack and what it costs. Everything is earned by playing or bought with pretend points.
import { P, price, ICON } from './db.js';
import { S, save } from '../core/save.js';
export const PACKS = {
  welcome: { name: 'Welcome Pack', n: 18, col: '#e8ebe6', ink: '#1c2126', text: 'Eighteen players to start a club', starter: true },
  bronze: { name: 'Dockside Pack', n: 5, coins: 400, points: 25, col: '#b0713f', ink: '#1c2126', text: '5 players, bronze and silver', odds: { bronze: 62, silver: 35, gold: 3 } },
  silver: { name: 'Market Pack', n: 5, coins: 1500, points: 75, col: '#aeb9bf', ink: '#1c2126', text: '5 players, one gold for sure', odds: { bronze: 18, silver: 62, gold: 19.4, hour: 0.6 }, sure: ['gold'] },
  gold: { name: 'Gold Whistle Pack', n: 6, coins: 5000, points: 200, col: '#e0b13a', ink: '#1c2126', text: '6 players, all gold', odds: { gold: 96.7, hour: 2.4, legend: 0.5, icon: 0.4 }, sure: ['rare'] },
  hour: { name: 'Golden Hour Pack', n: 5, coins: 15000, points: 500, col: '#e2632c', ink: '#fff3dc', text: '5 gold, better chance of a special', odds: { gold: 78.5, hour: 16, legend: 3, icon: 2.5 }, sure: ['r80'] },
};
if (ICON.length) PACKS.icon = { name: 'Icon Pack', n: 3, coins: 40000, points: 1200, col: '#8a5ac8', ink: '#fff7e6', text: '3 players, one is an icon for sure', odds: { gold: 80, hour: 20 }, sure: ['icon'] }; // the greatest of all time, at home only
export const BUNDLES = [{ id: 'a', points: 100, price: '0.99' }, { id: 'b', points: 500, price: '4.99' }, { id: 'c', points: 1050, price: '9.99', tag: '50 extra' }, { id: 'd', points: 2200, price: '19.99', tag: '200 extra' }, { id: 'e', points: 4600, price: '39.99', tag: '600 extra' }, { id: 'f', points: 12000, price: '99.99', tag: '2000 extra' }];
const R = Math.random, any = (a) => a[R() * a.length | 0], tier = (t, f) => P.filter((p) => p.tier === t && (!f || f(p)));
const weigh = (L) => { let s = 0; const w = L.map((p) => { const v = Math.pow(0.86, Math.max(0, p.ovr - 74)); s += v; return v; }); let r = R() * s; for (let i = 0; i < L.length; i++) if ((r -= w[i]) <= 0) return L[i]; return L[0]; };
/** open one: a list of player ids, the best one last */
export function draw(id) {
  const k = PACKS[id], out = [], have = new Set(), add = (p) => { if (!p || have.has(p.id)) return false; /* the same face twice in a pack: no */ have.add(p.id); out.push(p); return true; };
  if (k.starter) { const need = ['GK', 'GK', 'LB', 'RB', 'CB', 'CB', 'CB', 'CDM', 'CM', 'CM', 'LM', 'RM', 'CAM', 'ST', 'ST', 'ST', 'CM', 'LB']; need.forEach((pos, i) => { const L = P.filter((p) => p.pos === pos && !p.base && !p.legend && (i % 6 === 3 ? p.ovr >= 73 && p.ovr <= 78 : p.ovr >= 60 && p.ovr <= 71) && !have.has(p.id)); add(any(L.length ? L : P.filter((p) => (p.pos === pos || (pos === 'LM' && p.pos === 'LW') || (pos === 'RM' && p.pos === 'RW')) && !p.base && !p.legend && p.ovr < 77 && !have.has(p.id)))); }); }
  else { const need = k.sure ? k.sure[0] : ''; if (need === 'icon') { const own = new Set((S.data.club || []).map((c) => c.p)), L = tier('icon'), fresh = L.filter((p) => !own.has(p.id)); add(any(fresh.length ? fresh : L)); } if (need === 'gold') add(weigh(tier('gold'))); if (need === 'rare') add(weigh(tier('gold', (p) => p.rare))); if (need === 'r80') add(weigh(tier('gold', (p) => p.ovr >= 80))); let guard = 0; while (out.length < k.n && guard++ < 200) { let r = R() * 100, t = 'silver'; for (const q in k.odds) if ((r -= k.odds[q]) <= 0) { t = q; break; } if (!tier(t).length) t = 'gold'; add(weigh(tier(t))); } }
  return out.sort((a, b) => price(a) - price(b)).map((p) => p.id);
}

/** the first Icon Pack is a present, once for every club */
export const gift = () => { if (!ICON.length || S.data.iconGift) return; S.data.iconGift = 1; S.data.packs.push('icon'); save(); };
