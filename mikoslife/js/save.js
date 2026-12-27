// ============================================================================
//  Saving: where Miko is (street or home, the spot, which way he faces), the hour and the time played go in one save, written
//  every few seconds and when the page closes. Everything else the game remembers (places found, glasses, radio stations, photos,
//  achievements, the piglet, arcade scores) already lives in its own miko.* keys — a new game clears those too.
//  Settings stay across games: sound, film grain, first person, Miko's looks, the dev panel.
//  2026-12-12 (the owner: "saves you can trust"): every save goes to a spare key first and only then over the real one, the one
//  before it is kept (miko.save.bak) and read if the real one won't parse; old saves come up through a chain of small steps
//  (MIGRATE) to the shape of today; a little drawn hound in the corner says when the game was saved.
// ============================================================================
const SAVE = 'miko.save.v1', TMP = 'miko.save.tmp', BAK = 'miko.save.bak';/* (the key keeps its name: glasses.js and every old copy look for it) */
export const PROGRESS_KEYS = ['miko.polaroids', 'miko.progress.v2', 'miko.explore', 'miko.explore.v2', 'miko.glasses', 'miko.glasses.v2', 'miko.glasses.v3', 'miko.glasses.v4', 'miko.glasses.v5', 'miko.glasses.v6', 'miko.glasses.v7', 'miko.radio', 'miko.ninja', 'miko.piggy', 'miko.album', 'miko.orbs', 'miko.arcade', 'miko.style', 'miko.intro', 'miko.lights', 'miko.plants', 'miko.desks', 'miko.tips.v1', 'miko.inv.v1', 'miko.quests.v1'];/* (2026-12-13, the owner: inventory, inventory.js) *//* (2026-12-13, the owner: learn-by-doing tips: which tips were shown or learned, tips.js; their on / off switch is a setting, miko.tips.on) */
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };

/* the shapes a save has had (from git log -p on main.js saveNow / save.js writeSave), each step lifts one to the next:
   v1  2026-10 (first commit)  {v:1,t,pos,yaw,indoor,street,play}
   v1c 2026-11 (the day clock) the same + clock:[hour,day]; still marked v:1, told apart by the clock
   v2  2026-12-12              every field there and sane: a save from before the clock gets the old nine at night (OLD_HOUR in
                               daytime.js, what restoreSave did by hand), numbers that aren't numbers are dropped, the yaw turned back
                               into one turn, the play time whole seconds */
export const SAVE_V = 2;
const num = (x, d) => Number.isFinite(+x) && x !== null && x !== '' ? +x : d;
export const MIGRATE = {
  1: s => { if (!Array.isArray(s.clock)) s.clock = [21, 0];/* (OLD_HOUR) */ return s; },/* v1 and v1c → v2 */
};
const tidy = s => { const p = Array.isArray(s.pos) && s.pos.length === 3 && s.pos.every(Number.isFinite) ? s.pos : null;
  let y = num(s.yaw, 0) % (Math.PI * 2); if (y > Math.PI) y -= Math.PI * 2; else if (y < -Math.PI) y += Math.PI * 2;
  const c = Array.isArray(s.clock) ? [Math.min(24, Math.max(0, num(s.clock[0], 21))), Math.max(0, num(s.clock[1], 0) | 0)] : [21, 0];
  return { v: SAVE_V, t: num(s.t, 0), pos: p, yaw: y, indoor: !!s.indoor, street: typeof s.street === 'string' ? s.street : '', play: Math.max(0, Math.round(num(s.play, 0))), clock: c }; };
export function migrate(s) { if (!s || typeof s !== 'object' || Array.isArray(s)) return null; s = { ...s }; let v = num(s.v, 1) | 0; if (v < 1) v = 1;
  if (v > SAVE_V) return s;/* (a save from a newer copy of the game: read as it is, never cut down) */
  while (v < SAVE_V) { const f = MIGRATE[v]; if (f) s = f(s) || s; v++; } return tidy(s); }
const parse = raw => { if (!raw) return null; try { return migrate(JSON.parse(raw)); } catch (e) { return null; } };

/* the real key, or (a write cut off half way) the spare one if it is newer, or the one before: never a save lost to one bad write */
export function readSave() { const m = parse(ls.get(SAVE)), t = parse(ls.get(TMP)); if (t && (!m || t.t >= m.t)) return t; return m || parse(ls.get(BAK)); }
/* only real play counts: the save (written every 5 s while playing), places found or photos taken. Not the glasses and style keys,
   which the game writes the moment it boots: a first-timer must never be offered Continue or warned about erasing a save */
export function hasProgress() { return !!readSave() || ['miko.explore.v2', 'miko.album'].some(k => ls.get(k) !== null); }
/* pagehide, beforeunload and the tab going hidden come together: the same save inside a second is written once */
let lastBody = '', lastAt = 0;
export function writeSave(d) { const body = JSON.stringify(d), now = Date.now(); if (body === lastBody && now - lastAt < 1500) return true;
  const s = JSON.stringify({ v: SAVE_V, t: now, ...d });
  if (!ls.set(TMP, s)) return false;/* (storage full or blocked: the real save stays as it was) */
  const prev = ls.get(SAVE); if (prev && prev !== s && parse(prev)) ls.set(BAK, prev);
  if (!ls.set(SAVE, s)) return false; ls.del(TMP); lastBody = body; lastAt = now; savedMark(d); return true; }
export const onWipe = [];/* (modules that keep progress in memory reset with it: flatlights.js) */
export function wipeProgress() { for (const k of PROGRESS_KEYS.concat([SAVE, TMP, BAK])) ls.del(k); lastBody = ''; for (const f of onWipe) try { f(); } catch (e) {} }

/* the mark: the greyhound of the title, a few centimetres long, drawn in white pencil bottom right as the game is saved, then
   gone. Quiet: once in a while (the first save, going in or out, then at most once a minute), never over a page or the film */
const HOUND = 'M10 40 C20 44 26 40 34 34 C50 26 74 26 90 30 C98 28 104 22 108 16 L114 14 C118 14 126 16 140 20 L138 23 C128 24 120 24 114 26 C110 32 106 38 102 44 C108 52 116 60 126 70 L124 73 C112 64 104 56 96 48 C88 52 76 52 64 46 C58 52 48 58 34 64 L33 61 C44 54 52 48 56 42 M110 16 L104 12 L108 18';
let mark = null, markAt = 0, markIn = null;
function savedMark(d) { if (typeof document === 'undefined' || document.visibilityState !== 'visible') return; const now = Date.now(), inn = !!d.indoor;
  if (markAt && now - markAt < 60000 && inn === markIn) return; markAt = now; markIn = inn;
  if (!mark) { mark = document.createElement('div'); mark.id = 'savemark'; mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = `<style>#savemark{position:fixed;right:var(--sa-r,22px);bottom:var(--sa-b,22px);z-index:40;width:46px;height:26px;pointer-events:none;opacity:0;transition:opacity .5s ease}
#savemark.on{opacity:.82}#savemark svg{width:100%;height:100%;overflow:visible;filter:url(#mkwob) drop-shadow(0 0 1.5px rgba(10,10,14,.6))}
#savemark path{fill:none;stroke:#f7f4ec;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1}
#savemark.dr path{transition:stroke-dashoffset 1.3s cubic-bezier(.45,.05,.35,1);stroke-dashoffset:0}
html.touch #savemark{bottom:auto;top:var(--sa-t,22px);right:calc(var(--sa-r,22px) + var(--mm,148px) + 14px)}
body.nohud #savemark,body.menuon #savemark,body.pausemenu #savemark,body.cinematic #savemark,body:not(.playing) #savemark{visibility:hidden}</style>
<svg viewBox="8 10 134 66"><path pathLength="1" d="${HOUND}"/></svg>`; document.body.appendChild(mark); }
  mark.classList.remove('dr'); void mark.offsetWidth; mark.classList.add('on', 'dr'); clearTimeout(mark._t); mark._t = setTimeout(() => mark.classList.remove('on'), 2600); }

export function fmtPlay(sec) { sec = Math.max(0, sec | 0); const h = sec / 3600 | 0, m = (sec % 3600) / 60 | 0; return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${Math.max(1, m)} min`; }
export function fmtAgo(t) { const s = (Date.now() - t) / 1000; if (s < 90) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`; const d = Math.round(s / 86400); return d === 1 ? 'yesterday' : `${d} days ago`; }
