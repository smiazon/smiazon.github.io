// Dev mode: a sheet of paper over the right of the page with everything needed to look at one moment of the game. Settings switches it on, the ` key opens it.
// It plays on a copy of the save, so nothing done here reaches the real one.
import { B, K, c, h, seed, box, line, poly, clamp, T, celCount } from './brush.js'; import { S } from './stage.js'; import { I } from './input.js'; import { text, measure } from './letter.js'; import { Snd } from './audio.js'; import * as story from './story.js'; import { G } from './ui.js';
const { DEV, SAVE, CH, ENDS, ORDER } = story; export const view = { x: 0, y: 0, z: 1 }; let open = false, free = false, nums = false, busy = '', L = [], last = 0, fps = 60, ms = 0, wheel = 0, all = null;
export const openDev = () => { if (DEV.on) { open = true; Snd.play('page', .2); } };
const home = () => { view.x = view.y = 0; view.z = 1; };
addEventListener('wheel', (e) => { wheel += e.deltaY; }, { passive: true });
const go = (f) => { G.paused = false; Snd.hush(0); G.leave?.(); f(); };
// solve plays the part in front of you to its end, reset puts you back where it began. both run the chapter again from its first page, very fast, with the scripted hand
async function replay(kind) {
  const c0 = story.at, k = S.endKey, tag = S.tag, t = window.__t; if (busy || c0 < 0) return; busy = kind; await import('./bots.js'); let seen = false; const rate = DEV.rate; DEV.rate = 1; const gone = () => c0 > 90 ? story.at < 90 || !G.playing : story.at !== c0;
  if (c0 > 90) story.playEnd(k, SAVE.snaps[12] || {}); else story.goto(c0); S.tag = ''; t.fast(10); Snd.vol = Snd.sfxVol = 0; Snd.levels(); const t0 = performance.now(); t.halt = () => { if (performance.now() - t0 > 60000) return true; if (gone()) return true; if (S.tag === tag) seen = true; return kind === 'reset' ? seen : seen && S.tag !== tag; };
  try { await window.__bot.bots[c0 > 90 ? k : c0]({}); } catch (e) { if (e.message !== 'halt') console.warn('dev', e.message); } t.halt = null; t.fast(0); I.sim = null; t.live(); Snd.vol = SAVE.mus; Snd.sfxVol = SAVE.sfx; Snd.levels(); DEV.rate = rate; busy = '';
}
const colour = (v) => { if (v) { all = { b: T.base, o: { ...T.o } }; T.base = 1; for (const q in T.o) T.o[q] = { a: 1, b: 1, t: 1, d: 1 }; } else if (all) { T.base = all.b; Object.assign(T.o, all.o); all = null; } };
function rows() {
  L = []; const add = (x, y, s, f, on, z = 21) => L.push({ x, y, s, f, on, z, w: measure(s, z) }), say = (x, y, s) => L.push({ x, y, s, z: 19, w: 0 });
  CH.forEach((q, i) => add(1066 + (i > 6 ? 170 : 0), 118 + (i % 7) * 31, q.id, () => go(() => story.goto(i, SAVE.snaps[i])), story.at === i && G.playing)); ORDER.forEach((k, i) => add(1384, 118 + i * 31, ENDS[k].name, () => go(() => story.playEnd(k, SAVE.snaps[12] || {})), story.at > 90 && S.endKey === k && G.playing));
  const st = story.ST, x = 1066, line2 = (y, name, B0) => { say(x, y, name); let q = x + 118; for (const [s, f, on] of B0) { add(q, y, s, f, on); q += measure(s, 21) + 30; } };
  line2(372, 'part', [['solve', () => replay('solve')], ['reset', () => replay('reset')], ['next', () => { if (story.at >= 0 && story.at < 12) go(() => story.goto(story.at + 1, st)); }]]); say(1440, 372, busy || S.tag || '');
  line2(412, 'things', [['all in colour', () => colour(!all), !!all], ['all chapters', () => { SAVE.far = 12; SAVE.ends = [...ORDER]; story.save(); }, SAVE.far >= 12 && SAVE.ends.length > 4]]);
  line2(452, 'time', [['stop', () => { DEV.rate = 0; }, DEV.rate === 0], ['slow', () => { DEV.rate = .25; }, DEV.rate === .25], ['usual', () => { DEV.rate = 1; }, DEV.rate === 1], ['fast', () => { DEV.rate = 4; }, DEV.rate === 4], ['step', () => { DEV.rate = 0; DEV.one = 1; }]]);
  line2(492, 'camera', [['free', () => { free = !free; }, free], ['back', () => { free = false; home(); }]]); line2(532, 'frames', [['numbers', () => { nums = !nums; }, nums]]);
  say(x, 590, 'the door'); ['turned', 'said', 'thrown', 'near'].forEach((k, i) => { const X = x + 118 + (i % 2) * 190, Y = 590 + (i >> 1) * 36; add(X, Y, '-', () => { st[k] = Math.max(0, st[k] - 1); }); say(X + 26, Y, k + ' ' + Math.round(st[k])); add(X + 136, Y, '+', () => { st[k]++; }); }); say(x + 118, 662, ENDS[story.decide(st)].name); add(x, 726, 'close', () => { open = false; });
}
export function stepDev(dt) {
  if (!DEV.on) { open = false; if (free) { free = false; home(); } return; } if (I.dev) { open = !open; Snd.play('page', .16); } if (busy) return;
  if (open) { rows(); const over = I.x > 1040; if (over) { const q = L.find((z) => z.f && I.x > z.x - 9 && I.x < z.x + z.w + 9 && I.y > z.y - 24 && I.y < z.y + 9); if (q) { S.cursor = 1; q.hot = 1; if (I.hit) { Snd.play('tap', .16, 1.3); q.f(); } } I.hit = I.down = I.tap = I.up = false; I.menu.length = 0; } if (I.esc) { I.esc = false; open = false; } }
  if (free) { if (I.down) { view.x += I.dx; view.y += I.dy; } if (wheel) { const z = clamp(view.z * Math.exp(-wheel * .0015), .4, 6), k = z / view.z; view.x = I.x - (I.x - view.x) * k; view.y = I.y - (I.y - view.y) * k; view.z = z; } I.hit = I.down = I.tap = I.up = false; } wheel = 0;
}
export function drawDev(dt) {
  const now = performance.now(); fps += (1000 / Math.max(1, now - last) - fps) * .06; last = now; if (!DEV.on) return; B.sat = 1; const g = B.g;
  if (nums) { ms += ((window.__t?.ms || 0) - ms) * .1; seed(4); box(14, 12, 330, 66, '#fbf6ea', K.pencil, 1.6, 4); text(Math.round(fps) + ' frames', 30, 40, 20); text(ms.toFixed(1) + ' ms', 170, 40, 20); text(S.panels.length + ' panels', 30, 66, 20); text(celCount() + ' paintings', 170, 66, 20); }
  if (!open) return; seed(31); g.globalAlpha = .16; box(1036, 24, 552, 740, '#4a3040', null); g.globalAlpha = 1; poly([1040, 22, 1586, 18, 1588, 752, 1042, 756], '#fbf6ea', K.pencil, 2); for (let i = 0; i < 24; i++) line([1041, 96 + i * 28, 1586, 95 + i * 28], '#dfe4e2', 1.2); line([1056, 20, 1058, 754], '#e6b8ae', 1.6); text('dev mode', 1066, 66, 34, { w: 3.4 }); text('` to close', 1460, 62, 19, { col: K.pencil });
  for (const q of L) { if (q.on) { g.globalAlpha = .55; box(q.x - 6, q.y - 18, q.w + 12, 23, '#f7d98c', null, 0, 4); g.globalAlpha = 1; } text(q.s, q.x, q.y, q.z, { col: q.f ? K.ink : K.pencil, w: q.hot ? 2.7 : 1.8 }); }
}
