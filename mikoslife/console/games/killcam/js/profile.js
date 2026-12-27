// What is saved about you. Read once and checked here, so nothing else has to doubt it.
// Old saves keep every field they had, including ones this version does not know.
import { MAPS, MIXTAPES, WEAPONS } from './data.js';
import { WRAPS } from './models.js';
import { starsOf } from './contracts.js';

const KEY = 'limitless.killcam.profile', OLD = 'kc_profile';
export const thing = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const text = (v, d) => (typeof v === 'string' && v ? v : d), num = (v, d) => (Number.isFinite(v) ? v : d);
const numbers = (o) => Object.fromEntries(Object.entries(thing(o)).filter(([, v]) => Number.isFinite(v)));
const names = (l) => (Array.isArray(l) ? l.filter((v) => typeof v === 'string') : []);
const known = (v, l) => (l.some((x) => x.id === v) ? v : undefined);

let saved = {};
try { saved = thing(JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD) || '{}')); } catch { /* unreadable: start fresh, touch nothing until the next save */ }

const custom = [...new Set(names(saved.custom))].filter((id) => WEAPONS[id]);
export const profile = {
  ...saved,
  tag: saved.tag ?? '',
  name: text(saved.name, 'unranked.kid'),
  level: Math.max(1, num(saved.level, 1)),
  mixtape: text(saved.mixtape, 'sideA'),
  tutorialDone: saved.tutorialV === 2 && !!saved.tutorialDone,
  tutorialV: 2,
  cassettes: num(saved.cassettes, 0),
  contracts: Object.fromEntries(Object.entries(thing(saved.contracts)).filter(([, r]) => r && typeof r === 'object').map(([id, r]) => [id, numbers(r)])),
  tapes: names(saved.tapes),
  learned: names(saved.learned),
  stats: numbers(saved.stats),
  sessions: numbers(saved.sessions),
  nightly: saved.nightly ? numbers(saved.nightly) : undefined,
  custom: custom.length === 3 ? custom : undefined,
  wrap: known(saved.wrap, WRAPS),
  yard: known(saved.yard, MAPS),
  save() {
    const { save, ...data } = this;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full or private */ }
  },
};
if (!MIXTAPES.some((t) => t.id === profile.mixtape && (!t.need || starsOf(profile) >= t.need))) profile.mixtape = 'sideA';

/** has this person been here before, in this version or an older one? */
export function played() {
  const p = profile; let goal = 0; try { goal = +localStorage.getItem('kc_goal_best') || 0; } catch { /* private */ }
  return p.level > 1 || p.tutorialDone || p.cassettes > 0 || goal > 0 || [p.contracts, p.sessions, p.stats].some((o) => Object.keys(o).length > 0);
}
