// The order of things, and what is remembered between chapters. Nothing here is ever shown as a number.
import { S, wipe, run, kill } from './stage.js'; import { T, clearCels } from './brush.js'; import { flat } from './sets.js'; import { Snd } from './audio.js'; import { G } from './ui.js';
import * as a1 from './scenes/act1.js'; import * as a2 from './scenes/act2.js'; import * as a3 from './scenes/act3.js'; import * as a4 from './scenes/act4.js'; import * as en from './scenes/endings.js';
// near: how much she has been there. the rest is what happened to the words.
export const fresh = () => ({ near: 0, seen: 0, letter: 0, thrown: 0, turned: 0, said: 0, swallowed: 0, left: 0, col: [], ask: 0, wait: 0, end: '' });
export let ST = fresh();
export const CH = [
  { id: 'every day', f: a1.everyDay }, { id: 'the glove', f: a1.theGlove }, { id: 'safe', f: a1.safe }, { id: 'thursday', f: a1.thursday },
  { id: 'two knives', f: a2.twoKnives }, { id: 'player two', f: a2.playerTwo }, { id: 'keys', f: a2.keys }, { id: 'snow', f: a2.snow },
  { id: 'dishes', f: a3.dishes }, { id: 'awake', f: a3.awake }, { id: 'supper', f: a3.supper },
  { id: 'the mug', f: a4.theMug }, { id: 'the door', f: a4.theDoor },
];
export const ENDS = { pearls: { name: 'string of pearls', f: en.pearls }, red: { name: 'the red flower', f: en.red }, grey: { name: 'fade to grey', f: en.grey }, glove: { name: 'one glove each', f: en.glove }, four: { name: 'track four', f: en.four } };
export const ORDER = ['pearls', 'red', 'grey', 'glove', 'four'];
// ---- saves ---------------------------------------------------------------------------------------------------------------------
const TEST = /[?&]test/.test(location.search); // a test never writes over a real save
const KEY = TEST ? 'limitless.mabel.test' : 'limitless.mabel.v1'; export const SAVE = { ch: -1, st: null, snaps: {}, ends: [], far: -1, mus: 1, sfx: 1 };
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* private window */ } };
export function boot() { try { Object.assign(SAVE, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* start over */ } Snd.vol = SAVE.mus; Snd.sfxVol = SAVE.sfx; }
let cur = null; export let at = -1;
export function stop() { kill(cur); cur = null; wipe(); Snd.quiet(.1); S.papTo = [.925, .9, .85]; S.dry = 1; S.cursor = 0; }
export function goto(c, st) { stop(); ST = Object.assign(fresh(), JSON.parse(JSON.stringify(st || SAVE.snaps[c] || ST))); if (!TEST) delete ST.force; T.o = {}; T.base = 0; for (const k of ST.col) T.o[k] = { a: 1, b: 1, t: 1, d: 1 }; G.playing = true; cur = run(from(c)); }
function* from(c) {
  for (let i = c; i < CH.length; i++) { at = i; remember(); SAVE.ch = i; SAVE.far = Math.max(SAVE.far, i); SAVE.st = JSON.parse(JSON.stringify(ST)); SAVE.snaps[i] = SAVE.st; save(); yield* CH[i].f(ST); wipe(); }
  yield* ending(ST.end || 'pearls');
}
const remember = () => { ST.col = [...new Set([...ST.col, ...Object.keys(T.o).filter((k) => T.o[k].b > .5)])]; };
// the last page of an ending is up: keep it, and tell the console so it can give a trophy
function reached(k) { const tell = (title) => { if (window.parent !== window) window.parent.postMessage({ type: 'limitless:moment', game: 'mabel', title, subtitle: ENDS[k].name }, '*'); }; const first = !SAVE.ends.includes(k); if (first) { SAVE.ends.push(k); SAVE.fresh = k; } SAVE.ch = -1; save(); tell('THE END'); if (first && ORDER.every((q) => SAVE.ends.includes(q))) tell('ALL ENDINGS'); }
export function* ending(k) { at = 100; T.o = {}; clearCels(); S.endKey = k; S.last = () => { S.last = null; reached(k); }; yield* ENDS[k].f(ST); S.last?.(); wipe(); Snd.quiet(); G.playing = false; G.home(k); }
export function playEnd(k, st) { stop(); ST = Object.assign(fresh(), st); G.playing = true; cur = run(ending(k)); }
// which way it goes. read once, after the door
export function decide(s) {
  const open = s.turned, own = s.said, heat = s.thrown, care = s.near; const warm = care >= 7 ? 1 : 0;
  if (heat >= 4 && heat > open + own + warm) return 'red'; if (open + own + warm < 4) return 'grey'; if (own < 2) return 'four'; return 'pearls';
}
