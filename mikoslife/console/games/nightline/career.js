// NIGHTLINE: career rules. Pure functions over the save object, no rendering, so they can be tested alone.
import { RACES, RIVALS, TURFS, REP_CALL, HOURS } from './data.js';

// wins from earlier seasons still count, so a new season never locks a car again
export const winCount = (s) => new Set([...Object.keys(s.wins), ...Object.keys(s.seasonWins || {})]).size;
export const bossesBeaten = (s) => Object.keys(TURFS).filter((t) => s.wins['duel_' + TURFS[t].boss]).length;
/** the crown is won: the ending and the next season wait in the menu until you want them */
export const seasonDone = (s) => !!(s.ended || s.wins.crown);
export const cutsFound = (s) => Object.keys(s.cuts).length;
/** the ending sums up your season. The first version counted only wins, so a save from then says wins, and nothing is ever listed as zero */
export function seasonLine(s) {
  const wins = Math.max(s.totalWins || 0, winCount(s)), of = (n, one, many = one + 's') => (n > 0 ? [`${n} ${n === 1 ? one : many}`] : []);
  const all = [...(s.nights >= wins ? of(s.nights, 'race') : of(wins, 'win')), ...of(Math.floor(s.dist || 0), 'km', 'km'), ...of(cutsFound(s), 'back road'), ...of(s.escapes, 'clean getaway')];
  return `Season ${s.season}.` + (all.length ? ` ${all.join(', ')}.` : '');
}

export function raceUnlocked(s, race) {
  if (s.wins[race.id]) return true;
  if (race.duel) return (s.rep[race.turf] || 0) >= REP_CALL;
  if (race.id === 'crown') return s.legacyCrown || bossesBeaten(s) >= 5;
  return true;
}

/** where the map points you: a leader who called, then the closest open race you have not won, then the crown */
export function nextGoal(s, from, posOf) {
  const open = RACES.filter((r) => r.host && raceUnlocked(s, r) && !s.wins[r.id]);
  if (!open.length) return null;
  const crown = open.find((r) => r.id === 'crown');
  if (crown) return crown;
  const duel = open.find((r) => r.duel);
  if (duel) return duel;
  if (!from) return open[0];
  return open.map((r) => { const p = posOf(r); return { r, d: Math.hypot(p.x - from.x, p.z - from.z) + r.tier * 160 }; }).sort((a, b) => a.d - b.d)[0].r;
}

// ---------- parts ----------
export const fitted = (s, carId) => ({ tyre: 'stock', engine: 'stock', body: 'stock', nitro: 'stock', ...(s.setup[carId] || {}) });
export function fitPart(s, carId, slot, id) { s.setup[carId] = { ...fitted(s, carId), [slot]: id }; }

/** grip multiplier for a tyre on a road that is `wet` (0 dry .. 1 soaked) */
export function tyreGrip(tyre, wet) {
  switch (tyre) {
    case 'slick': return 1.13 - 0.43 * wet;
    case 'rain': return 0.95 + 0.06 * wet;
    case 'drift': return 0.9 - 0.12 * wet;
    default: return 1 - 0.17 * wet;
  }
}
/** the car as it drives tonight: base stats + parts */
export function tuned(spec, fit, wet = 0) {
  const st = { ...spec.stats }, f = { ...spec.feel };
  const x = { ...spec, stats: st, feel: f, fit, driftFill: 1, push: 1, burn: 1, wetGrip: tyreGrip(fit.tyre, wet) };
  if (fit.tyre === 'drift') { f.slide *= 1.35; f.hold *= 1.3; x.driftFill = 1.9; }
  if (fit.engine === 'low') { st.accel *= 1.15; st.top *= 0.95; }
  if (fit.engine === 'high') { st.accel *= 0.92; st.top *= 1.08; }
  if (fit.body === 'light') { st.accel *= 1.07; st.grip *= 1.06; f.turn *= 1.08; st.mass *= 0.72; }
  if (fit.body === 'heavy') { st.accel *= 0.94; st.mass *= 1.55; }
  if (fit.nitro === 'long') { x.push = 0.8; x.burn = 0.6; }
  if (fit.nitro === 'shot') { x.push = 1.6; x.burn = 1.7; }
  return x;
}

// ---------- nights: weather and hour move on after every race ----------
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export function tonight(n) {
  const first = ['drizzle', 'dry', 'rain'];
  const r = hash(n);
  const sky = n < 3 ? first[n] : r < 0.42 ? 'dry' : r < 0.6 ? 'drizzle' : r < 0.86 ? 'rain' : 'fog';
  return { sky, hour: HOURS[n % 3] };
}

// ---------- rivals ----------
/** how good a rival drives in this race: base skill, race tier, season, and a quiet hand if you keep losing it */
export function rivalSkill(s, race, id) {
  const base = RIVALS[id].skill + (race.tier - 2) * 0.034 + (s.season - 1) * 0.03;
  const ease = Math.min(0.05, Math.max(0, (s.losses[race.id] || 0) - 1) * 0.017);
  return Math.max(0.76, Math.min(1.12, base - ease));
}
export function rivalLine(s, id) {
  const r = RIVALS[id], m = s.record[id];
  return !m || !(m.w + m.l) ? r.meet : r.again;
}
/** settle a crew race met on the street into the save. Returns what to show. */
export function settleRace(s, race, { place, time, trialWon }) {
  const won = race.type === 'trial' ? !!trialWon : place === 1;
  const open = RACES.filter((r) => raceUnlocked(s, r)).map((r) => r.id), prevBest = s.best[race.id];
  if (!prevBest || time < prevBest) s.best[race.id] = time;
  const firstWin = won && !s.wins[race.id];
  if (won) { s.wins[race.id] = true; s.totalWins = (s.totalWins || 0) + 1; delete s.losses[race.id]; }
  else s.losses[race.id] = (s.losses[race.id] || 0) + 1;
  for (const id of race.rivals) { const m = (s.record[id] = s.record[id] || { w: 0, l: 0 }); if (won) m.w++; else if (id === race.host) m.l++; }
  let rep = 0;
  if (race.turf) { rep = won ? (firstWin ? 200 : 110) : place === 2 ? 60 : 30; s.rep[race.turf] = (s.rep[race.turf] || 0) + rep; }
  s.nights++;
  return { won, firstWin, rep, prevBest, best: s.best[race.id], races: RACES.filter((r) => !open.includes(r.id) && raceUnlocked(s, r)), turf: race.turf };
}

/** a new season: the crews want their streets back, and they have practised. Cars, cash, parts, best times and finds stay. */
export function newSeason(s) {
  s.season++;
  s.rep = {}; s.called = {}; s.losses = {}; s.legacyCrown = false; s.ended = false;
  for (const r of RACES) if (r.duel || r.id === 'crown') { s.seasonWins = s.seasonWins || {}; s.seasonWins[r.id] = s.season - 1; delete s.wins[r.id]; }
}
