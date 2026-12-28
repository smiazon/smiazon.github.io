// NIGHTLINE: the Tour. Twelve places, twelve people, three things to do in each. Win and the poster gets printed in that place's own inks, which are yours from then on.
// Pure rules over the save, no drawing, so they can be tested alone. The old crews and their save live on untouched beside it.
import { fmt } from './g.js';

const win = { k: 'win', n: 1, t: 'Win' }, pass = (n) => ({ k: 'passes', n, t: `Pass ${n} cars`, l: 'Passed' }), one = (n) => ({ k: 'slide', n, t: `One slide of ${n} s`, l: 'Longest slide', u: 's' }), all = (n) => ({ k: 'slides', n, t: `Slide for ${n} s in all`, l: 'Slides', u: 's' }), tow = (n) => ({ k: 'tow', n, t: `Slipstream for ${n} s`, l: 'Slipstream', u: 's' }), near = (n) => ({ k: 'close', n, t: `${n} close passes`, l: 'Close passes' }), sling = (n) => ({ k: 'sling', n, t: n === 1 ? 'A slingshot' : `${n} slingshots`, l: 'Slingshots' }), nitro = (n) => ({ k: 'nitro', n, t: `Nitro for ${n} s`, l: 'Nitro', u: 's' }), top = (n) => ({ k: 'top', n, t: '', u: 'v' }), lap = (n) => ({ k: 'best', n, t: `A lap under ${fmt(n, 0)}`, low: 1 }), start = { k: 'start', n: 1, t: 'A perfect start' }, lead = { k: 'lead', n: 1, t: 'Lead at the end of lap 1' };
export const STOPS = [
  { id: 'iron', ink: 'box', name: 'Ironside', host: 'juno', cfg: { map: 'city', route: 0, laps: 2, field: 1, level: 0, sky: 'drizzle' }, goals: [win, start, all(6)] },
  { id: 'hoshi', ink: 'hoshi', name: 'Hoshimachi', host: 'pia', cfg: { map: 'city', route: 7, laps: 2, field: 1, level: 0, sky: 'rain' }, goals: [win, tow(5), near(2)] },
  { id: 'belle', ink: 'belle', name: 'Belrive', host: 'odile', cfg: { map: 'city', route: 8, laps: 2, field: 1, level: 0, sky: 'dry' }, goals: [win, one(2.5), sling(1)] },
  { id: 'saltwharf', ink: 'saltwharf', name: 'Saltwharf', host: 'duke', cfg: { map: 'saltwharf', laps: 3, field: 2, level: 0, sky: 'track' }, goals: [win, nitro(12), lap(0)] },
  { id: 'fog', ink: 'fog', name: 'Fogmarket', host: 'tomas', cfg: { map: 'city', route: 9, laps: 2, field: 1, level: 1, sky: 'fog' }, goals: [win, near(3), all(9)] },
  { id: 'jin', ink: 'jin', name: 'Jinwan', host: 'wren', cfg: { map: 'city', route: 10, laps: 1, field: 1, level: 1, sky: 'dry' }, goals: [win, top(63), nitro(10)] },
  { id: 'mirador', ink: 'mirador', name: 'Mirador', host: 'ines', cfg: { map: 'mirador', laps: 3, field: 2, level: 1, sky: 'track' }, goals: [win, sling(2), lap(0)] },
  { id: 'fork', ink: 'fork', name: 'Dry Fork', host: 'marlo', cfg: { map: 'city', route: 12, laps: 2, field: 1, level: 1, sky: 'dry' }, goals: [win, top(70), nitro(18)] },
  { id: 'blackpine', ink: 'blackpine', name: 'Blackpine', host: 'ozzy', cfg: { map: 'blackpine', laps: 3, field: 2, level: 1, sky: 'track' }, goals: [win, one(3), lap(0)] },
  { id: 'givre', ink: 'givre', name: 'Mont-Givre', host: 'nils', cfg: { map: 'city', route: 11, laps: 2, field: 1, level: 1, sky: 'dry' }, goals: [win, all(15), start] },
  { id: 'lantern', ink: 'lantern', name: 'Lantern Island', host: 'kit', cfg: { map: 'lantern', laps: 3, field: 2, level: 1, sky: 'track' }, goals: [win, lead, lap(0)] },
  { id: 'notredame', ink: 'notredame', name: '\u00cele Notre-Dame', host: 'sable', cfg: { map: 'notredame', laps: 3, field: 2, level: 1, sky: 'track' }, goals: [win, { k: 'trap', n: 66, t: '', u: 'v' }, lap(0)] },
];
/** seconds for the third goal on the circuits, three more than a computer driver needs alone on the road (measured 28 December) */
const LAPS = { saltwharf: 76, mirador: 88, blackpine: 92, lantern: 70, notredame: 98 };
for (const s of STOPS) for (let i = 0; i < 3; i++) if (s.goals[i].k === 'best') s.goals[i] = lap(LAPS[s.id]);
export const LAST = { id: 'dawn', ink: 'dawn', name: 'First light', host: 'sable', last: true, cfg: { map: 'notredame', laps: 3, field: 2, level: 2, sky: 'dry', hour: 'dawn' }, goals: [win, pass(6), sling(2)] };
export const ALL = [...STOPS, LAST], stopOf = (id) => ALL.find((s) => s.id === id);
export const tourCfg = (id) => ({ route: 0, rev: false, ...stopOf(id).cfg, tour: id });
export const goalText = (g, mph) => (g.u === 'v' ? `${g.k === 'trap' ? 'Speed trap at' : 'Reach'} ${Math.round(g.n * (mph ? 2.237 : 3.6) / 5) * 5} ${mph ? 'mph' : 'km/h'}` : g.t);
const need = (g, mph) => (g.u === 'v' ? Math.round(g.n * (mph ? 2.237 : 3.6) / 5) * 5 / (mph ? 2.237 : 3.6) - 0.15 : g.n);

export const stampsAt = (save, id) => (save.tour && save.tour[id]) || [0, 0, 0];
export const stamps = (save) => ALL.reduce((n, s) => n + stampsAt(save, s.id).reduce((a, b) => a + (b ? 1 : 0), 0), 0);
export const printed = (save, id) => !!stampsAt(save, id)[0];
/** a place opens when you have done anything at all in the one before. The last one opens when all twelve are printed */
export const isOpen = (save, id) => { if (id === 'dawn') return STOPS.every((s) => printed(save, s.id)); const i = STOPS.findIndex((s) => s.id === id); return i <= 0 || stampsAt(save, id).some(Boolean) || stampsAt(save, STOPS[i - 1].id).some(Boolean); };
/** where to go next */
export const nextStop = (save) => STOPS.find((s) => isOpen(save, s.id) && !printed(save, s.id)) || (isOpen(save, 'dawn') && !printed(save, 'dawn') ? LAST : null);
/** patterns for the car that come with stamps, after the eleven everybody has */
export const EXTRA = [['Moons', 5], ['Night road', 12], ['Skyline', 20], ['Lattice', 30]];
export const wrapsOpen = (save) => EXTRA.filter(([, n]) => stamps(save) >= n).length;

// ---------- Tonight: one race a night, gone in the morning ----------
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function nightCfg(day = dayKey()) {
  let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const r = () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; for (let i = 0; i < 4; i++) r();
  const maps = ['saltwharf', 'mirador', 'blackpine', 'lantern', 'notredame'], k = Math.floor(r() * 19), track = k >= 14, sky = ['dry', 'dry', 'drizzle', 'rain', 'fog'][Math.floor(r() * 5)], extra = [track ? pass(4) : one(2.5), all(8), tow(5), near(2), start, nitro(12)][Math.floor(r() * 6)];
  return { map: track ? maps[k - 14] : 'city', route: track ? 0 : k, rev: r() < 0.4, laps: k === 4 || k === 13 ? 1 : 2, field: track ? 2 : 1, level: 1, sky, night: day, goals: [win, extra] };
}
/** the last seven nights, oldest first: won or not */
export function week(save, now = new Date()) { const o = []; for (let i = 6; i >= 0; i--) o.push(!!(save.moons && save.moons[dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i))])); return o; }

// ---------- while you race ----------
export const freshStats = () => ({ passes: 0, slide: 0, slides: 0, tow: 0, close: 0, sling: 0, nitro: 0, top: 0, trap: 0, start: 0, lead: 0, win: 0, best: 0 });
export const goalsOf = (cfg) => (cfg.tour ? stopOf(cfg.tour).goals : cfg.night ? cfg.goals : null);
export const goalDone = (g, st, mph) => (g.low ? st[g.k] > 0 && st[g.k] < g.n : st[g.k] >= need(g, mph));
/** how far along, as words, for goals that count up */
export const along = (g, st) => (!g.l ? '' : g.u === 's' ? `${g.l} ${Math.min(g.n, st[g.k]).toFixed(1)} of ${g.n} s` : `${g.l} ${Math.min(g.n, st[g.k])} of ${g.n}`);

/** after the flag: put the stamps in the save, say what is new */
export function settleTour(save, cfg, st, mph) {
  const G = goalsOf(cfg); if (!G) return null; const now = G.map((g) => goalDone(g, st, mph));
  if (cfg.night) { save.moons = save.moons || {}; const had = !!save.moons[cfg.night], ok = now.every(Boolean); if (ok) save.moons[cfg.night] = 1; return { night: true, goals: G, now, all: now, fresh: now.map((v) => v && !had), moon: ok && !had, news: ok && !had ? ['Tonight is yours'] : [] }; }
  const w0 = wrapsOpen(save), was = ALL.filter((s) => isOpen(save, s.id)).map((s) => s.id), had = stampsAt(save, cfg.tour).map(Boolean), sum = had.map((v, i) => (v || now[i] ? 1 : 0)); save.tour = save.tour || {}; save.tour[cfg.tour] = sum;
  const S = stopOf(cfg.tour), news = [], first = now[0] && !had[0]; if (first) news.push('Printed. These inks are in your garage now'); for (const [name] of EXTRA.slice(w0, wrapsOpen(save))) news.push(`New pattern in the garage: ${name}`); const o = ALL.find((s) => s.id !== cfg.tour && !was.includes(s.id) && isOpen(save, s.id)); if (o) news.push(`Next: ${o.name}`);
  return { stop: S, goals: G, now, all: sum, fresh: now.map((v, i) => v && !had[i]), first, news, next: o || null };
}
