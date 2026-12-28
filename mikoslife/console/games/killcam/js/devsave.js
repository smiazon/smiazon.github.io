// Dev mode plays on a copy of the save: what is written while it is on lives in memory and is gone when you leave.
// This file has to be the first one read, before anything looks at the save.
const P = 'limitless.killcam.', KEY = `${P}dev`, S = Storage.prototype, raw = { get: S.getItem, set: S.setItem, del: S.removeItem };
let on = false; try { on = raw.get.call(localStorage, KEY) === '1'; } catch { /* private window */ }
export const DEV = { on, god: false, ammo: false, fly: false, still: false, see: false, numbers: false, rate: 1,
  set(v) { try { if (v) raw.set.call(localStorage, KEY, '1'); else raw.del.call(localStorage, KEY); } catch { return; } location.reload(); } };
if (on) {
  const copy = new Map(), ours = (s, k) => s === localStorage && k !== KEY && (String(k).startsWith(P) || String(k).startsWith('kc_'));
  S.getItem = function (k) { return ours(this, k) && copy.has(k) ? copy.get(k) : raw.get.call(this, k); };
  S.setItem = function (k, v) { if (ours(this, k)) copy.set(k, String(v)); else raw.set.call(this, k, v); };
  S.removeItem = function (k) { if (ours(this, k)) copy.set(k, null); else raw.del.call(this, k); };
}
