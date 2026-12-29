// ============================================================================
//  How the game sits in the hand (2026-12-29, the owner: "make the movement smooth when you're in the apartment, like when in gta you have sorta heavy but
//  steady movements in console. instead of having hyper sensitive mouses", "start at 30fps but have a switch to 60fps in settings", "have sensitivity bar
//  control", and out in the street "you can move faster, more sensitivity and you can walk faster").
//  - The look: what the mouse, the finger or the stick asks for is taken up over a few frames. At home slowly and never faster than a head can turn; out
//    in the street almost at once.
//  - The frame rate: 30 or 60 a second, kept in miko.fps (30 until it is changed). An even 30 has twice the time for each picture, so it is the sharper one.
//  - Her pace: FEEL.pace over the walk and the run outside (half a percent under what they were, as asked).
//  main.js calls capped, lookIn, lookOut and stick; actors.js reads FEEL.home and FEEL.pace; the rows are in Settings (menu.js).
// ============================================================================
import { S } from './core.js';
import { CTL, CTL_SETTINGS } from './controls.js';

const kept = () => { try { return +localStorage.getItem('miko.fps') === 60 ? 60 : 30; } catch (e) { return 30; } };
export const FEEL = { cap: kept(), last: -1, x: 0, y: 0, sx: 0, sy: 0, pace: 0.995, home: () => !!S.indoor && !S.auto && !S.noHeavy };
/* true: not this one (the screen asks 60 or 120 times a second). S.noCap: every one (tests) */
export function capped(ts) { if (S.noCap || typeof ts !== 'number') return false; const iv = 1000 / FEEL.cap, d = ts - FEEL.last; if (FEEL.last < 0 || d < 0 || d > iv * 0.86) { FEEL.last = ts; return false; } return true; }

/* at home: a slower hand (HOME.k), and what is still owed never more than HOME.max, so a flick is a turn, not a spin */
const HOME = { k: 0.6, rate: 7.5, max: 190 }, STREET = { k: 1.05, rate: 30, max: 1e4 };
const side = () => S.indoor && !S.noHeavy ? HOME : STREET, lim = (v, m) => v < -m ? -m : v > m ? m : v;
export function lookIn(mx, my) { const F = side(); FEEL.x = lim(FEEL.x + mx * F.k, F.max); FEEL.y = lim(FEEL.y + my * F.k, F.max); }
const _o = { x: 0, y: 0 };
export function lookOut(dt) { const k = 1 - Math.exp(-side().rate * dt); _o.x = FEEL.x * k; _o.y = FEEL.y * k; FEEL.x -= _o.x; FEEL.y -= _o.y; if (Math.abs(FEEL.x) < 0.02) FEEL.x = 0; if (Math.abs(FEEL.y) < 0.02) FEEL.y = 0; return _o; }
export function lookStop() { FEEL.x = FEEL.y = FEEL.sx = FEEL.sy = 0; }
/* the pad's right stick: the same weight */
export function stick(x, y, dt) { const h = side() === HOME, k = 1 - Math.exp(-(h ? 6 : 16) * dt), g = h ? 0.72 : 1; FEEL.sx += (x * g - FEEL.sx) * k; FEEL.sy += (y * g - FEEL.sy) * k; if (!x && Math.abs(FEEL.sx) < 0.004) FEEL.sx = 0; if (!y && Math.abs(FEEL.sy) < 0.004) FEEL.sy = 0; _o.x = FEEL.sx; _o.y = FEEL.sy; return _o; }

// ---------------------------------------------------------------- the rows
export const FPS_SETTING = { id: 'fps', name: 'Frame rate', key: '', vals: [30, 60], text: true, lab: v => `${v} fps`, get: () => FEEL.cap, set: v => { FEEL.cap = v === 60 ? 60 : 30; try { localStorage.setItem('miko.fps', String(FEEL.cap)); } catch (e) {} } };
/* the look speed as a bar, 0 to 100, the middle being the speed it always had (controls.js keeps the number itself: 0.4 to 2.5) */
const STEP = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], toK = n => +Math.pow(2.5, (n - 50) / 50).toFixed(3), toN = k => STEP.reduce((a, b) => Math.abs(toK(b) - k) < Math.abs(toK(a) - k) ? b : a, 50);
export const LOOK_SETTING = { id: 'look', name: 'Sensitivity', key: '', vals: STEP, stop: true, bar: true, lab: v => String(v), get: () => toN(CTL.look || 1), set: v => CTL_SETTINGS.find(s => s.id === 'look').set(toK(v)) };
try { window.__mikoFeel = FEEL; } catch (e) {}
