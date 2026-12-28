// Dev mode plays on a copy of the save: what is written while it is on lives in memory and is gone when you leave.
// First file read, before anything looks at the save. ?mute and ?save=name keep to a save of their own.
const Q = new URLSearchParams(location.search), T = Q.has('save') ? `.test.${Q.get('save')}` : Q.has('mute') ? '.test' : '';
export const KEY = `limitless.lite.heaven${T}`, SET = `limitless.lite.heaven.set${T}`, DK = `limitless.lite.heaven.dev${T}`;
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window */ } };
export const DEV = { on: get(DK) === '1', fly: false, rate: 1, numbers: false, set(v) { put(DK, v ? '1' : null); DEV.on = v; if (!v) { copy = null; } else copy = get(KEY); } };
let copy = DEV.on ? get(KEY) : null;
export const store = {
  load() { try { return JSON.parse((DEV.on ? copy : get(KEY)) || 'null'); } catch { return null; } },
  save(o) { const s = o ? JSON.stringify(o) : null; if (DEV.on) copy = s; else put(KEY, s); },
  settings() { try { return JSON.parse(get(SET) || 'null') || {}; } catch { return {}; } }, keep(o) { put(SET, JSON.stringify(o)); }
};
