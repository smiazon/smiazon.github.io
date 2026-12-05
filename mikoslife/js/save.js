// ============================================================================
//  Saving: where Miko is (street or home, the spot, which way he faces), the weather and the time played go in one save, written
//  every few seconds and when the page closes. Everything else the game remembers (places found, glasses, radio stations, photos,
//  achievements, the piglet, arcade scores) already lives in its own miko.* keys — a new game clears those too.
//  Settings stay across games: sound, film grain, first person, Miko's looks, the dev panel.
// ============================================================================
const SAVE = 'miko.save.v1';
export const PROGRESS_KEYS = ['miko.progress.v2', 'miko.explore', 'miko.explore.v2', 'miko.glasses', 'miko.glasses.v2', 'miko.glasses.v3', 'miko.glasses.v4', 'miko.glasses.v5', 'miko.glasses.v6', 'miko.radio', 'miko.ninja', 'miko.piggy', 'miko.album', 'miko.orbs', 'miko.arcade', 'miko.style', 'miko.intro', 'miko.lights', 'miko.plants', 'miko.desks'];
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };

export function readSave() { try { return JSON.parse(ls.get(SAVE) || 'null'); } catch (e) { return null; } }
/* only real play counts: the save (written every 5 s while playing), places found or photos taken. Not the glasses and style keys,
   which the game writes the moment it boots: a first-timer must never be offered Continue or warned about erasing a save */
export function hasProgress() { return !!readSave() || ['miko.explore.v2', 'miko.album'].some(k => ls.get(k) !== null); }
export function writeSave(d) { return ls.set(SAVE, JSON.stringify({ v: 1, t: Date.now(), ...d })); }
export const onWipe = [];/* (modules that keep progress in memory reset with it: flatlights.js) */
export function wipeProgress() { for (const k of PROGRESS_KEYS.concat([SAVE])) ls.del(k); for (const f of onWipe) try { f(); } catch (e) {} }

export function fmtPlay(sec) { sec = Math.max(0, sec | 0); const h = sec / 3600 | 0, m = (sec % 3600) / 60 | 0; return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${Math.max(1, m)} min`; }
export function fmtAgo(t) { const s = (Date.now() - t) / 1000; if (s < 90) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`; const d = Math.round(s / 86400); return d === 1 ? 'yesterday' : `${d} days ago`; }
