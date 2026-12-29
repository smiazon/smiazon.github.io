// ============================================================================
//  Quests (2026-12-13, the owner: "i want quests ... triggered by NPC's the NPC's being unique animals that wander ... you see a text box
//  that your visuals doesnt get locked in ... tells you what direction the npc is talking you from ... once you stop and press x on him,
//  it triggers an event, and he begins dialog ... then your mini map gets updated with a new quest somewhere").
//  The engine for js/questdata.js. Ten friends (questnpc.js) wander their corners. Near one, it calls her its own way: its steps first,
//  then a little box held at the edge of the screen on its side, wherever she looks. Stop near it and X: the quest's beats run in order
//  (talk, goto, sneak, find, wait, cine, give, if, ending, end). One quest at a time. Markers by type colour on the mini map and the map,
//  a card on the map for each (click). Dev (S.dev): every start point shows on both maps.
//  main.js hooks: S.questTick (the loop), S.questMini (the mini map), S.questMap (the map's overlay). Saved in miko.quests.v1.
//  Rewards go through js/inventory.js give(id) only.
// ============================================================================
import { boxOf } from './boxof.js';
import { S, THREE, scene, camera, clamp, damp, CYL, SPH, BOX } from './core.js';
import { cardURL } from './cardarrow.js';
import { heightAt, maskAt, M } from './world.js';
import { camClear, camColAt } from './camcol.js';
import { dog, D } from './actors.js';
import { sfx, duck } from './audio.js';
import * as NV from './nav.js';
import * as MA from './mapart.js';
import { TYPE_COL, ITEMS, NPCS, QUESTS, questById, npcById } from './questdata.js';
import { initFriends, tickFriends, friend, setMode, place, behind, onScreen, distMiko, hop, headY, FRIENDS } from './questnpc.js';
import { give as invGive, has as invHas } from './inventory.js';
import { capOf, padOn, onPad } from './controls.js';
import { play as playStep, snap, open as walkFree, Kit, PL, clearView } from './questplay.js';
import { G, mittenGeo, SHOTFX } from './questgames.js';/* (2026-12-28) each mission its own game */
import * as ART from './questart.js';/* (the drawings, and what she thinks) */
import { CLK } from './daytime.js';
import { MAT } from './tools/held.js';
import { ink } from './questpen.js';
import * as BOOK from './questbook.js';/* (K: the sketchbook) */
/* (2026-12-13, the owner: "make the quest lines have activities": the small activities) */

const KEY = 'miko.quests.v1';
const QS = { done: {}, failed: {}, active: null, flags: {}, met: {}, offered: {}, art: {}, v: 2 };/* done: {qid: ending}, active: {id, i, flags}, offered: {qid: n} (talked to, its start on the maps) */
try { Object.assign(QS, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
/* (2026-12-13, quests round 2: the stories were rewritten, the ids kept: done stays done. A quest half way through starts again from
   its first step, and one that failed (the old sneak could end it) may be tried again) */
/* (2026-12-14, the owner's revised stories: the step lists changed again (v3): a quest half way through starts again from its first step) */
/* (2026-12-28, the story quests again: one thread through them all, every step list new (v4): the same rule, done stays done) */
if (QS.v !== 4) { QS.v = 4; if (QS.active) { QS.active.i = 0; QS.active.flags = {}; } QS.failed = {}; } QS.done = QS.done || {}; QS.flags = QS.flags || {}; QS.met = QS.met || {}; QS.failed = QS.failed || {}; QS.offered = QS.offered || {}; QS.art = QS.art || {};
/* a save from before: a story that is gone is let go of, one begun before there was a mitten waits on the map till she has it */
{ const has = id => QUESTS.some(q => q.id === id); if (QS.active && (!has(QS.active.id) || QS.done[QS.active.id])) QS.active = null; if (QS.active && QS.active.id !== 'q_mitten' && !QS.done.q_mitten) { if (questById(QS.active.id).npc) QS.offered[QS.active.id] = 1; QS.active = null; } for (const k of Object.keys(QS.offered)) if (!has(k) || QS.done[k]) delete QS.offered[k]; }
/* the six friends, in the thread's order: each has a row of the mitten's wool once its story is done */
const SIX = ['q_remi', 'q_colette', 'q_pique', 'q_pistache', 'q_sol', 'q_lin'], given = () => SIX.filter(id => isDone(id)).length;
export const rowsLeft = () => Math.max(1, 7 - given());
function save() { try { localStorage.setItem(KEY, JSON.stringify(QS)); } catch (e) {} }
import('./save.js').then(m => m.onWipe && m.onWipe.push(() => { abort(); QS.done = {}; QS.failed = {}; QS.active = null; QS.flags = {}; QS.met = {}; QS.offered = {}; QS.art = {}; wearAll(); for (const f of FRIENDS.values()) { setMode(f.n.id, 'home'); place(f.n.id, f.n.home[0], f.n.home[1]); } })).catch(() => {});

const useKey = () => { try { return capOf('use'); } catch (e) { return 'X'; } };
const nameOf = who => who === 'miko' ? 'Miko' : who === 'p' ? '' : who === 'painter' ? 'The painter' : (npcById(who) || {}).name || '';
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// ---------------------------------------------------------------- the page bits
const css = document.createElement('style'); css.textContent = `
#qcall{position:fixed;left:0;top:0;z-index:7;pointer-events:none;opacity:0;transition:opacity .35s;font-family:var(--mk-serif);color:#f6eedd;max-width:min(300px,40vw)}
#qcall .b{position:relative;padding:9px 14px 10px;border-radius:14px;background:rgba(24,20,28,.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 6px 22px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.08)}
#qcall .n{font-family:var(--mk-caps);font-size:10px;letter-spacing:.16em;text-transform:uppercase;opacity:.75;display:flex;gap:8px;align-items:center}
#qcall .n i{width:7px;height:7px;border-radius:50%;display:inline-block}
#qcall .t{font-size:16px;line-height:1.3;margin-top:3px;font-style:italic}
#qcall .k{display:none;margin-top:7px;font-family:var(--mk-caps);font-size:11px;letter-spacing:.12em;opacity:.9}
#qcall.near .k{display:block}#qcall .k b{display:inline-block;min-width:18px;padding:1px 5px;margin-right:6px;border:1px solid rgba(246,238,221,.6);border-radius:5px;text-align:center}
#qcall .ar{position:absolute;width:12px;height:12px;background:rgba(24,20,28,.78);transform:rotate(45deg)}
#qtalk{position:fixed;left:50%;bottom:14vh;z-index:8;width:min(620px,86vw);transform:translate(-50%,12px);opacity:0;transition:opacity .35s,transform .45s cubic-bezier(.2,.8,.2,1);pointer-events:none;font-family:var(--mk-serif);color:#f6eedd}
#qtalk.on{opacity:1;transform:translate(-50%,0)}
#qtalk .p{padding:16px 22px 18px;border-radius:18px;background:rgba(22,18,26,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 14px 40px rgba(0,0,0,.4);border-top:3px solid var(--qc,#ffb547);min-height:54px}
#qtalk .w{font-family:var(--mk-caps);font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--qc,#ffb547);margin-bottom:6px;min-height:13px}
#qtalk.miko .p{border-top-color:#f6eedd}#qtalk.miko .w{color:#f6eedd;text-align:right}#qtalk.miko .s{text-align:right}
#qtalk.pass .s{font-style:italic;opacity:.85}
#qtalk .s{font-size:19px;line-height:1.38;min-height:26px}
#qtalk .dots{display:inline-flex;gap:5px;padding:6px 0}#qtalk .dots i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.4;animation:qdot 1s infinite}#qtalk .dots i:nth-child(2){animation-delay:.15s}#qtalk .dots i:nth-child(3){animation-delay:.3s}
@keyframes qdot{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:.9;transform:translateY(-3px)}}
#qtalk .c{display:flex;flex-direction:column;gap:6px;margin-top:12px}
#qtalk .c button{all:unset;pointer-events:auto;cursor:pointer;padding:8px 14px;border-radius:11px;background:rgba(255,255,255,.06);font-family:var(--mk-serif);font-size:17px;color:#f6eedd;transition:background .2s,transform .2s}
#qtalk .c button b{font-family:var(--mk-caps);font-size:11px;opacity:.6;margin-right:10px}
#qtalk .c button.sel{background:color-mix(in srgb,var(--qc,#ffb547) 30%,transparent);transform:translateX(4px)}
#qtalk .nx{position:absolute;right:18px;bottom:10px;font-family:var(--mk-caps);font-size:10px;letter-spacing:.14em;opacity:0;transition:opacity .3s}#qtalk.ready .nx{opacity:.5}
#qbars{position:fixed;inset:0;z-index:7;pointer-events:none}
#qbars::before,#qbars::after{content:'';position:absolute;left:0;right:0;height:11vh;background:#07060a;transform:scaleY(0);transition:transform .7s cubic-bezier(.6,0,.2,1)}
#qbars::before{top:0;transform-origin:top}#qbars::after{bottom:0;transform-origin:bottom}
#qbars.on::before,#qbars.on::after{transform:scaleY(1)}
#qsub{position:absolute;left:0;right:0;bottom:3.2vh;text-align:center;font-family:var(--mk-serif);font-style:italic;font-size:19px;color:#f6eedd;opacity:0;transition:opacity .5s;z-index:1}
#qsub b{font-style:normal;font-family:var(--mk-caps);font-size:11px;letter-spacing:.18em;margin-right:12px;opacity:.75}
#qtrack{position:fixed;left:22px;top:118px;z-index:5;pointer-events:none;font-family:var(--mk-serif);color:#f6eedd;opacity:0;transform:translateX(-8px);transition:opacity .5s,transform .5s;max-width:260px;text-shadow:0 1px 10px rgba(0,0,0,.6)}
#qtrack.on{opacity:1;transform:none}
#qtrack .h{display:flex;align-items:center;gap:8px;font-family:var(--mk-caps);font-size:10px;letter-spacing:.18em;text-transform:uppercase;opacity:.85}
#qtrack .h i{width:8px;height:8px;transform:rotate(45deg);display:inline-block}
#qtrack .ti{font-size:18px;font-style:italic;margin-top:3px}
#qtrack .o{font-size:14px;opacity:.85;margin-top:4px;line-height:1.3}
#qtrack .n{font-size:24px;font-style:italic;margin-top:2px;letter-spacing:.02em}#qtrack .n:empty{display:none}
body.cinematic #qtrack,body.mcine #qtrack,body.qcine #qtrack,body.dreaming #qtrack{opacity:0!important}
body.qplay #qbars{z-index:10}body.qplay #tipline,body.qtalking #tipline,body.qcine .say,body.qhold .say,body.qtalking .say,body.qtalking #area,body.qtalking #street,body.qhold #area,body.qhold #street,body.qhold #qtrack,body.qcine #invhot,body.qcine #invtoast,body.qcine #tipline,body.qcine #area,body.qcine #street{opacity:0!important;transition:opacity .4s}
html:root body.qhush :is(#qtrack,#minimap,#hudstack,#street,#area,#mapzbtn,#qsub,#tipline){opacity:0!important;transition:opacity .9s!important}
#qfade{position:fixed;inset:0;z-index:40;background:#0b0a0e;opacity:0;pointer-events:none;transition:opacity .28s}#qfade.on{opacity:1}
#qtrack canvas{display:none;width:150px;height:46px;margin:5px 0 0 -6px}#qtrack.pic canvas{display:block}
#qskip{position:fixed;right:22px;bottom:2.6vh;z-index:9;font:italic 400 14px/1 var(--ek-serif,serif);color:#f6eedd;opacity:0;transition:opacity .4s;pointer-events:none}#qskip b{font:500 11px/1 var(--ek-sans,sans-serif);border-bottom:1.3px solid currentColor;padding:0 1px 2px;margin-right:7px}#qbars.on~#qskip.on{opacity:.75}
#qcard{position:fixed;inset:0;z-index:9;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0;transition:opacity 1.2s}
#qcard.on{opacity:1}
#qcard .in{text-align:center;color:#f6eedd;font-family:var(--mk-serif);text-shadow:0 2px 24px rgba(0,0,0,.7);transform:translateY(8px);transition:transform 2.4s cubic-bezier(.2,.8,.2,1)}
#qcard.on .in{transform:none}
#qcard .k{font-family:var(--mk-caps);font-size:11px;letter-spacing:.3em;text-transform:uppercase;opacity:.8}
#qcard .m{font-size:46px;font-style:italic;margin:10px 0 8px;font-weight:300}
#qcard .l{width:0;height:1px;margin:0 auto;background:var(--qc,#ffb547);transition:width 1.6s .4s}
#qcard.on .l{width:120px}
#qgift{position:fixed;left:50%;top:22vh;z-index:9;transform:translate(-50%,-10px) rotate(-2deg);opacity:0;pointer-events:none;transition:opacity .6s,transform .9s cubic-bezier(.2,.9,.25,1.2);background:#f3ead8;color:#2a2622;padding:16px 26px 14px;border-radius:4px;box-shadow:0 18px 40px rgba(0,0,0,.45);font-family:var(--mk-serif);text-align:center}
#qgift.on{opacity:1;transform:translate(-50%,0) rotate(-1deg)}
#qgift::before{content:'';position:absolute;left:50%;top:-10px;width:70px;height:20px;transform:translateX(-50%) rotate(3deg);background:color-mix(in srgb,var(--qc,#ffb547) 55%,#fff8);opacity:.85}
#qgift .k{font-family:var(--mk-caps);font-size:10px;letter-spacing:.2em;text-transform:uppercase;opacity:.6}
#qgift .m{font-size:26px;font-style:italic;margin-top:4px}
#qmarks{position:absolute;inset:0;pointer-events:none;z-index:3}
#qmarks button{all:unset;position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;pointer-events:auto;cursor:pointer}
#qmarks button i{position:absolute;inset:5px;transform:rotate(45deg);border-radius:3px;background:var(--qc);box-shadow:0 0 0 2px #f3ead8,0 3px 8px rgba(0,0,0,.35);transition:transform .25s}
#qmarks button:hover i{transform:rotate(45deg) scale(1.25)}
#qmarks button.now::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:2px solid var(--qc);animation:qping 1.8s infinite}
#qmarks button.done i{opacity:.55;inset:7px}#qmarks button.dev i{opacity:.45;inset:8px}
@keyframes qping{0%{transform:scale(.6);opacity:.9}100%{transform:scale(1.6);opacity:0}}
#qmapcard{position:absolute;left:40px;top:60%;z-index:6;width:min(300px,34vw);background:#f3ead8;color:#2a2622;padding:20px 22px 18px;border-radius:3px;font-family:var(--mk-serif);box-shadow:0 26px 60px rgba(0,0,0,.5);transform:translateY(-96%) rotate(2.5deg);opacity:0;pointer-events:none;transition:opacity .4s,transform .6s cubic-bezier(.2,.9,.25,1.15)}
#qmapcard.on{opacity:1;transform:translateY(-100%) rotate(-1.2deg);pointer-events:auto}
#qmapcard::before{content:'';position:absolute;left:38%;top:-11px;width:84px;height:22px;transform:rotate(-4deg);background:color-mix(in srgb,var(--qc) 50%,#fff9);opacity:.9}
#qmapcard .ty{font-family:var(--mk-caps);font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:color-mix(in srgb,var(--qc) 70%,#2a2622)}
#qmapcard h3{margin:6px 0 2px;font-size:25px;font-style:italic;font-weight:400;line-height:1.15}
#qmapcard .who{font-size:14px;opacity:.75}
#qmapcard .st{margin-top:12px;font-size:15px;padding-top:10px;border-top:1px dashed rgba(42,38,34,.25)}
#qmapcard .story{margin-top:10px;font-size:14px;font-style:italic;line-height:1.4;opacity:.8}
#qmapcard .x{all:unset;position:absolute;right:10px;top:8px;cursor:pointer;font-family:var(--mk-caps);font-size:14px;opacity:.5}
#qmapcard .go{all:unset;cursor:pointer;margin-top:14px;display:inline-block;padding:6px 14px;border-radius:20px;background:#2a2622;color:#f3ead8;font-family:var(--mk-caps);font-size:11px;letter-spacing:.14em}
.qglint{position:fixed;z-index:6;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,#fff 0,#fff8 35%,transparent 70%);opacity:0;transition:opacity .4s}
`; document.head.appendChild(css);
const el = (id, html, par = document.body) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; par.appendChild(d); return d; };
const callEl = el('qcall', '<div class="b"><div class="n"><i></i><span></span></div><div class="t"></div><div class="k"><b></b>Talk</div></div><div class="ar"></div>');
const talkEl = el('qtalk', '<div class="p"><div class="w"></div><div class="s"></div><div class="c"></div><div class="nx"></div></div>');
const barsEl = el('qbars', '<div id="qsub"></div>');
const trackEl = el('qtrack', '<div class="h"><i></i><span></span></div><div class="ti"></div><div class="o"></div><div class="n"></div><canvas width="300" height="92"></canvas>');
const cardEl = el('qcard', '<div class="in"><div class="k"></div><div class="m"></div><div class="l"></div></div>');
const skipEl = el('qskip', '<b></b>Skip'), fadeEl = el('qfade', '');
const giftEl = el('qgift', '<div class="k">For you</div><div class="m"></div>');

// ---------------------------------------------------------------- time and waiting (game time: the menu pauses a quest)
const WAITS = [];
const until = pred => new Promise(res => WAITS.push({ pred, res }));
const sleep = s => { const t = S.time + s; return until(() => S.time >= t); };
let RUN = null;/* { q, alive, obj:{x,z,label}, find:[], line } */
class Abort extends Error {}
const live = () => { if (!RUN || !RUN.alive) throw new Abort(); };

// ---------------------------------------------------------------- talking
const TK = { on: false, adv: false, typing: false, choice: null, sel: 0, who: null };
let talkLock = 0;
function lockMiko(on) { talkLock = Math.max(0, talkLock + (on ? 1 : -1)); S.camHold = talkLock > 0 || !!S.camPOV; }
function showLine(who, text, col) { const nm = nameOf(who); talkEl.classList.toggle('miko', who === 'miko'); talkEl.classList.toggle('pass', who === 'p');
  talkEl.style.setProperty('--qc', col); talkEl.querySelector('.w').textContent = nm; const s = talkEl.querySelector('.s'); s.textContent = ''; talkEl.querySelector('.c').innerHTML = ''; talkEl.classList.remove('ready');
  talkEl.querySelector('.nx').textContent = useKey(); return s; }
function typingDots(who, col) { const s = showLine(who, '', col); s.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; }
/* (2026-12-14, the owner: "make the dialogue slower ... more unique pauses. like ugh.."): slower typing, a little stop on each . and , and
   a | in a line is a held breath (the typing stops a moment, the | never shows). Each line stays up longer, by its length */
const CPS = 24, PAUSE = 0.8;
function typeTimes(raw) { const T = []; let t = 0; String(raw).split('|').forEach((part, k) => { if (k) t += PAUSE; for (const ch of part) { t += ch === '.' ? 0.16 : ch === ',' || ch === '?' ? 0.12 : 1 / CPS; T.push(t); } }); return T; }
const plain = raw => String(raw).replace(/\|/g, '');
/* (hold X: the rest of a talk goes by at once) */
const HOLD = { t: 0 }, rush = () => HOLD.t && S.time - HOLD.t > 0.55;
async function say(who, raw, col) { const text = plain(raw), T = typeTimes(raw), s = showLine(who, text, col); TK.adv = false; TK.typing = true; let n = 0; const t0 = S.time;
  await until(() => { if (TK.adv || rush()) { n = text.length; TK.adv = false; } else { const e = S.time - t0; while (n < T.length && T[n] <= e) n++; } s.textContent = text.slice(0, n); return n >= text.length; });
  TK.typing = false; talkEl.classList.add('ready'); const hold = Math.max(2.2, text.length * 0.06 + 1.2), t1 = S.time;
  await until(() => TK.adv || rush() || S.time - t1 > hold); TK.adv = false; live(); }
function faceTalk(id) { const f = friend(id); if (!f) return; if (distMiko(f) > 12) { const b = behind(3.5); place(id, b[0], b[1]); } const d = distMiko(f), k = 1.25 + f.s * 0.6; if (d > k + 0.5) setMode(id, 'wait', { tgt: [dog.pos.x + (f.x - dog.pos.x) / d * k, dog.pos.z + (f.z - dog.pos.z) / d * k], speed: 2.4 }); else setMode(id, 'face'); }/* (near enough for one picture of the two) */
/* (2026-12-28) a talk is a shot: the two of them from the side, sliding a little towards the one who speaks, nearer on the slow lines. The side with
   room, and of two good ones the side the camera is on already. s.side [x, z]: which side it must be; s.with [x, z]: with somebody who is no friend */
const TC = { f: null, w: null, s: 1, k: 0, who: 0, tw: 1, close: 0, set: false, side: null };
function talkCam(c, dt) { const f = TC.f, sh = f.mode === 'ride', ax = dog.pos.x, az = dog.pos.z, B = TC.w || (sh ? [ax + Math.sin(dog.yaw) * 1.1, az + Math.cos(dog.yaw) * 1.1] : [f.x, f.z]), by = TC.w || sh ? dog.pos.y : f.y;
  let dx = B[0] - ax, dz = B[1] - az; const L = Math.hypot(dx, dz) || 1, sep = clamp(L, 0.9, 5); dx /= L; dz /= L; const fh = TC.w ? 0.4 : sh ? 0.5 : Math.min(1.5, f.s || 0.6);
  TC.k = damp(TC.k, TC.close, 1.3, dt); TC.who = damp(TC.who, TC.tw, 2, dt); const D = (sep + 1.25 + fh * 0.7) * (1 - 0.18 * TC.k), ly = (dog.pos.y + by) / 2 + 0.2 + fh * 0.12;
  const shot = e => { const m = 0.5 + 0.1 * TC.who, sl = -0.24 * TC.who; _l.set(ax + dx * L * m, ly, az + dz * L * m); _p.set(_l.x + dz * e * D + dx * sl * D, ly + 0.42 + 0.1 * fh, _l.z - dx * e * D + dz * sl * D); };
  if (!TC.set) { TC.set = true; let best = -1e9; for (const e of [1, -1]) { shot(e); const ux = _p.x - _l.x, uz = _p.z - _l.z, q = Math.hypot(ux, uz); let r = q; try { r = camClear(_l.x, ly + 0.3, _l.z, ux / q, 0.1, uz / q, q); } catch (e2) {} for (let k = 0.5; k < q; k += 0.5) if (maskAt(_l.x + ux / q * k, _l.z + uz / q * k) === M.BLD) { r = Math.min(r, k); break; }
      const v = Math.min(1, r / q) * 4 - Math.hypot(c.position.x - _p.x, c.position.z - _p.z) * 0.12 + (TC.side ? 9 * Math.sign((ux * TC.side[0] + uz * TC.side[1])) : 0); if (v > best) { best = v; TC.s = e; } } CN.clip = null; }
  { const a = Math.atan2(dx, dz) - dog.yaw; dog.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 3); }/* she looks at who she talks to */
  shot(TC.s); shotClear(dt); const k = 1 - Math.exp(-3.2 * dt); clearView(c, _l.x, _l.z, sep / 2 + 0.55, 6);/* (nor anybody standing right behind the two who talk) */ c.position.lerp(_p, k); TC.l.lerp(_l, k * 1.2 > 1 ? 1 : k * 1.2); c.lookAt(TC.l); c.fov = damp(c.fov, 40, 3, dt); c.updateProjectionMatrix(); }
TC.l = new THREE.Vector3();
function talkShot(s, q) { const f = friend(q.npc); if (!f || s.free || S.indoor) return; if (distMiko(f) > 12) { const b = behind(3.5); place(q.npc, b[0], b[1]); } TC.f = f; TC.w = s.with ? at(q, s.with) : null; TC.side = s.side || null; TC.set = false; TC.k = 0; TC.who = 0; TC.close = 0; camera.getWorldDirection(TC.l).multiplyScalar(3).add(camera.position); S.camOut = talkCam; try { camColAt(dog.pos.x, dog.pos.y + 1, dog.pos.z); } catch (e) {} }
/* marks: where the two of them stand for a talk. She walks there herself, two seconds at most ({ dog, npc, look }, from the quest's start or abs) */
async function toMarks(m, q) { const P = v => m.abs ? v : at(q, v), [x, z] = P(m.dog), L = P(m.look), d = () => Math.hypot(x - dog.pos.x, z - dog.pos.z), t0 = S.time, y = dog.pos.y; if (m.npc) setMode(q.npc, 'wait', { tgt: P(m.npc) });
  if (d() < 9 && d() > 0.35) { const go1 = () => { const k = d(); return { dx: (x - dog.pos.x) / k, dz: (z - dog.pos.z) / k, mag: k < 0.3 ? 0 : clamp(k * 0.6, 0.3, 0.8) }; }; S.auto = go1; await until(() => d() < 0.35 || S.time - t0 > 2.4); if (S.auto === go1) S.auto = null; }
  if (d() > 0.35) dog.pos.set(x, Math.abs(y - heightAt(x, z)) < 0.6 ? heightAt(x, z) : y, z); dog.speed = 0; dog.yaw = Math.atan2(L[0] - x, L[1] - z); if (m.npc && friend(q.npc)) { const f = friend(q.npc), n = P(m.npc); if (Math.hypot(f.x - n[0], f.z - n[1]) > 1.2) place(q.npc, n[0], n[1], y); } }
async function talk(s, q) { const col = TYPE_COL[q.type]; if (s.marks) await toMarks(s.marks, q); TK.on = true; lockMiko(true); talkEl.style.setProperty('--qc', col); talkEl.classList.add('on'); document.body.classList.add('qtalking');
  const used = new Set(); talkShot(s, q);
  try {
    for (const [who, text, delay] of s.lines) { live(); TC.tw = who === 'miko' ? -1 : 1; TC.close = delay >= 1650 || text.includes('|') ? 1 : 0;
      if (who !== 'miko' && who !== 'p' && friend(who)) { if (!used.has(who)) { used.add(who); faceTalk(who); if (who !== q.npc) hop(who); } RUN.talkTo = who; }
      if (delay > 350 && !rush()) { typingDots(who, col); const t9 = S.time + delay * 1.05 / 1000; await until(() => S.time >= t9 || TK.adv || rush()); TK.adv = false; } else if (!rush()) await sleep(0.35);/* (a real beat between lines) */
      await say(who, text, col); }
    if (s.choices) { live(); const c = talkEl.querySelector('.c'); talkEl.querySelector('.w').textContent = 'Miko'; talkEl.classList.add('miko'); talkEl.querySelector('.s').textContent = '';
      c.innerHTML = s.choices.map((o, i) => `<button data-i="${i}"><b>${i + 1}</b>${esc(o.say)}</button>`).join(''); TK.sel = 0; TK.choice = -1;
      const paint = () => c.querySelectorAll('button').forEach((b, i) => b.classList.toggle('sel', i === TK.sel)); paint(); TK.paint = paint;
      c.querySelectorAll('button').forEach(b => { b.onclick = () => { TK.choice = +b.dataset.i; }; b.onmouseenter = () => { TK.sel = +b.dataset.i; paint(); }; });
      try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
      await until(() => TK.choice >= 0); const o = s.choices[TK.choice]; TK.paint = null; c.innerHTML = ''; RUN.flags[o.set] = true; RUN.act.flags = RUN.flags; save();
      await say('miko', o.say, col);
      if (window.__mikoLock) try { window.__mikoLock(); } catch (e) {}
      return o.next || null; }/* (2026-12-13, quests round 2: a choice can jump to a step label) */
  } finally { if (S.camOut === talkCam) { S.camOut = null; S.camEase = 1; } TK.on = false; TK.choice = null; document.body.classList.remove('qtalking'); talkEl.classList.remove('on', 'ready'); lockMiko(false); for (const id of used) if (id !== q.npc) setMode(id, 'home'); if (friend(q.npc) && friend(q.npc).mode !== 'ride') setMode(q.npc, s.after || 'follow'); }
}

// ---------------------------------------------------------------- cinematics: the bars, a camera that holds or dollies, lines under it
const CN = { on: false, at: null, from: null, to: null, mv: null, t: 0, dur: 1, fov: 0, gy: 0 };
const _p = new THREE.Vector3(), _l = new THREE.Vector3();
function cineCam(c, dt) { CN.t += dt; const u = clamp(CN.t / CN.dur, 0, 1), e = u * u * (3 - 2 * u), [ax, az] = CN.at, g = CN.gy;
  const fr = CN.mv ? [0, 1, 2].map(i => CN.mv.from[i] + (CN.mv.to[i] - CN.mv.from[i]) * e) : CN.from;
  _p.set(ax + fr[0], g + fr[1] + 0.02 * Math.sin(CN.t * 0.7), az + fr[2]); _p.y = Math.max(_p.y, heightAt(_p.x, _p.z) + 0.25);
  const lo = CN.mv && CN.mv.look ? [0, 1, 2].map(i => CN.mv.look[i] + (CN.to[i] - CN.mv.look[i]) * e) : CN.to; _l.set(ax + lo[0], g + lo[1], az + lo[2]); shotClear(dt); c.position.copy(_p); clearView(c, _l.x, _l.z, 1.3); c.lookAt(_l); if (CN.fov) { c.fov = CN.fov; c.updateProjectionMatrix(); } }
/* (2026-12-13, quests play pass: never inside a wall. From the subject out to the camera: the building footprints on the ground mask
   (a low shot stops short of the first one it meets after open ground), then camcol's rays. In at once, out slowly) */
function shotClear(dt) { const dx = _p.x - _l.x, dy = _p.y - _l.y, dz = _p.z - _l.z, L = Math.hypot(dx, dy, dz); if (L < 0.5) return; let t = L;
  const hz = Math.hypot(dx, dz); if (hz > 0.5 && _p.y - heightAt(_p.x, _p.z) < 22) { let out = false; for (let k = 0.5; k < hz; k += 0.5) { const b = maskAt(_l.x + dx / hz * k, _l.z + dz / hz * k) === M.BLD; if (!b) out = true; else if (out) { t = Math.min(t, Math.max(0.8, (k - 0.8)) * L / hz); break; } } }
  if (maskAt(_l.x, _l.z) !== M.BLD) try { const oy = Math.max(_l.y, heightAt(_l.x, _l.z) + 0.6), d2 = _p.y - oy, L2 = Math.hypot(dx, d2, dz); t = Math.min(t, camClear(_l.x, oy, _l.z, dx / L2, d2 / L2, dz / L2, L2) * L / L2 - 0.3); } catch (e) {}/* (from knee height: a kerb or a low step is no wall) */
  t = Math.max(0.8, t); CN.clip = CN.clip == null || t < CN.clip ? t : Math.min(t, CN.clip + dt * 2); const u = Math.min(L, CN.clip) / L;
  _p.set(_l.x + dx * u, _l.y + dy * u, _l.z + dz * u); _p.y = Math.max(_p.y, heightAt(_p.x, _p.z) + 0.25); }
/* rel: the shot in her own frame ([to her right, up, ahead]); on: 'npc' round the friend instead. X, Space, Enter or a click goes on */
/* a shot in her own frame goes to the side that is free: never through a bench, a tree or a wall. The same shot, its mirror, then the two from the front */
function freeSide(s, at) { const a = dog.yaw, c = Math.cos(a), n = Math.sin(a), clr = v => { const x = at[0] + v[0] * c + v[2] * n, z = at[1] - v[0] * n + v[2] * c, L = Math.hypot(x - at[0], z - at[1]), k = Math.ceil(L / 0.3); for (let i = 2; i <= k; i++) if (!walkFree(at[0] + (x - at[0]) * i / k, at[1] + (z - at[1]) * i / k)) return false; return true; };
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const f = v => v && [v[0] * sx, v[1], v[2] * sz], m = s.move ? { from: f(s.move.from), to: f(s.move.to) } : null; if (clr(m ? m.from : f(s.from)) && (!m || clr(m.to))) return { ...s, from: f(s.from), to: f(s.to), move: m }; } return s; }
const csleep = s => { const t = S.time + s; return until(() => S.time >= t || CN.skip); };
async function cine(s, q, first) { const f = friend(q.npc); let at = s.at ? s.at.slice() : s.here ? [dog.pos.x, dog.pos.z] : s.rel ? (s.on === 'npc' && f ? [f.x, f.z] : [dog.pos.x, dog.pos.z]) : spot({ p: s.p || [0, 0] }, q);
  if (s.rel && !s.at) s = freeSide(s, at);
  if (s.rel) { const a = s.on === 'npc' && f ? f.yaw : dog.yaw, c = Math.cos(a), n = Math.sin(a), W = v => [v[0] * c + v[2] * n, v[1], -v[0] * n + v[2] * c]; s = { ...s, from: W(s.from || s.move.from), to: W(s.to), move: s.move ? { from: W(s.move.from), to: W(s.move.to) } : null, up: s.up ?? (s.on === 'npc' && f ? f.y : dog.pos.y) }; }
  if (first && f) at = [f.x, f.z];/* (the opening shot finds the friend where it stopped her) */
  else if (!s.rel && !s.solo && f && Math.hypot(f.x - at[0], f.z - at[1]) > 14) place(q.npc, at[0] + (s.up ? 0.9 : 1.2), at[1] + (s.up ? 0.6 : 1.2), s.up);
  CN.clip = null; CN.skip = false; CN.look = s.look ? s.look : null; skipEl.querySelector('b').textContent = useKey(); skipEl.classList.toggle('on', (s.dur || 3) > 3); Object.assign(CN, { on: true, at, from: s.from, to: s.to, mv: s.move || null, t: 0, dur: s.dur || 3, fov: s.fov || 0, gy: s.up || heightAt(at[0], at[1]) });
  try { camColAt(at[0], CN.gy + 1.5, at[1]); } catch (e) {} lockMiko(true); S.cine = true; S.camOut = cineCam; document.body.classList.add('qcine'); if (s.lb !== false) barsEl.classList.add('on');
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  const sub = barsEl.querySelector('#qsub'), fx = s.fx && SHOTFX[s.fx] && SHOTFX[s.fx](at, CN); let len = s.dur || 3;
  try { if (s.lines) { for (const [who, text, delay] of s.lines) { await csleep((delay || 0) / 1000); live(); if (CN.skip) break; const nm = nameOf(who); const tx = plain(text); sub.innerHTML = (nm ? `<b>${esc(nm)}</b>` : '') + esc(tx); sub.style.opacity = 1; await csleep(Math.max(2.4, tx.length * 0.08 + 0.8)); sub.style.opacity = 0; await csleep(0.3); } }
    if (s.think) ART.think(s.think, s.thinkS || len, { rows: rowsLeft() }); if (s.snd) sfx(s.snd); await until(() => { if (s.tick) s.tick(CN.t); return CN.t >= len || CN.skip; }); live();
  } finally { sub.style.opacity = 0; CN.on = false; if (fx) fx(); if (S.camOut === cineCam) S.camOut = null; S.cine = false; if (s.ease) S.camEase = s.ease; else S.camSnap = true; skipEl.classList.remove('on'); barsEl.classList.remove('on'); document.body.classList.remove('qcine'); lockMiko(false); if (CN.fov) { camera.fov = 62; camera.updateProjectionMatrix(); }
    if (window.__mikoLock) try { window.__mikoLock(); } catch (e) {} } }

// ---------------------------------------------------------------- going places: an objective with the game's route, the friend's way of coming
function objective(x, z, label) { RUN.obj = { x, z, label: label || '' }; try { NV.setObjective({ x, z, label: label || '' }); } catch (e) {} paintTrack(); }
function clearObj() { if (RUN && RUN.obj) { const o = NV.NAV.obj; if (o && Math.abs(o.x - RUN.obj.x) < 0.01 && Math.abs(o.z - RUN.obj.z) < 0.01) NV.clearObjective(); RUN.obj = null; } paintTrack(); }
const near = (x, z, r) => !S.indoor && Math.hypot(dog.pos.x - x, dog.pos.z - z) < r;
/* a step's spot: p [dx, dz] from the quest's start (on open ground), or its own x, z */
const at = (q, p) => snap(q.start[0] + p[0], q.start[1] + p[1]);
const spot = (s, q) => s.p ? at(q, s.p) : [s.x, s.z];
/* a point some metres ahead of Miko on the route to the goal (the friend walks it, not through walls) */
function leadPoint(x, z) { return () => { const rt = NV.routeAhead(); const d0 = Math.hypot(dog.pos.x - x, dog.pos.z - z); if (!rt || rt.length < 2 || d0 < 10) return [x, z];
  let acc = 0; for (let i = 1; i < rt.length; i++) { const a = rt[i - 1], b = rt[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + l >= 5) { const k = (5 - acc) / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } acc += l; } return [x, z]; }; }
async function go(s, q) { const [x, z] = spot(s, q); objective(x, z, s.label); const id = s.npc || q.npc; if (s.up) place(id, x + 0.9, z + 0.6, s.up);/* (up on a deck: the friend is there already) */
  if (s.mode === 'lead') setMode(id, 'lead', { lead: leadPoint(x, z), pace: s.pace });
  else if (s.mode === 'follow') setMode(id, 'follow');
  else setMode(id, 'wait', { tgt: s.up ? [x + 0.9, z + 0.6] : [x + 1.5, z + 1.5] });
  await until(() => near(x, z, s.r || 8) && (!s.up || dog.pos.y > s.up - 1)); live(); clearObj(); setMode(id, 'face'); sfx('chime'); }

// ---------------------------------------------------------------- the sneak: walk, never run. A lamp's cone on the ground for each watcher
/* (2026-12-13, quests play pass: a watcher you can see, a night guard with a torch whose beam sweeps a little. Walk past the edge of
   the light, sneak through it; in the light a walk only gives you away up close, a run anywhere near) */
const GMAT = { coat: new THREE.MeshLambertMaterial({ color: 0x2c3442 }), skin: new THREE.MeshLambertMaterial({ color: 0xd9a57e }), cap: new THREE.MeshLambertMaterial({ color: 0x1c2230 }), lamp: new THREE.MeshBasicMaterial({ color: 0xfff4cf }) };
function guard(w) { const g = new THREE.Group(), y = heightAt(w.x, w.z); g.position.set(w.x, y, w.z); const P = (geo, m, x, yy, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  P(CYL, GMAT.cap, -0.12, 0.42, 0, 0.09, 0.84, 0.09); P(CYL, GMAT.cap, 0.12, 0.42, 0, 0.09, 0.84, 0.09); P(CYL, GMAT.coat, 0, 1.2, 0, 0.26, 0.8, 0.2); P(SPH, GMAT.skin, 0, 1.78, 0, 0.14, 0.16, 0.14); P(CYL, GMAT.cap, 0, 1.9, 0.02, 0.15, 0.06, 0.15); P(BOX, GMAT.cap, 0, 1.88, 0.14, 0.2, 0.02, 0.12);
  P(CYL, GMAT.coat, -0.3, 1.2, 0.05, 0.07, 0.55, 0.07); const arm = P(CYL, GMAT.coat, 0.28, 1.22, 0.2, 0.07, 0.5, 0.07); arm.rotation.x = 1.2; P(SPH, GMAT.lamp, 0.28, 1.12, 0.46, 0.06, 0.06, 0.06);
  g.rotation.y = (w.face || 0) * Math.PI / 180; scene.add(g); return g; }
async function sneak(s, q) { const [sx, sz] = spot(s, q); s = Object.assign({}, s, { x: sx, z: sz }); objective(sx, sz, 'Quietly'); RUN.line = 'Walk slowly'; paintTrack(); setMode(q.npc, 'follow');
  const cones = (s.watch || []).map(w => { if (w.p) { const [wx, wz] = at(q, w.p); w = Object.assign({}, w, { x: wx, z: wz }); } const len = w.range || 8, a = (w.fov || 60) * Math.PI / 180; const sh = new THREE.Shape(); sh.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const t = -a / 2 + a * i / 12; sh.lineTo(Math.sin(t) * len, Math.cos(t) * len); } sh.lineTo(0, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.16, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = -(w.face || 0) * Math.PI / 180; m.position.set(w.x, heightAt(w.x, w.z) + 0.04, w.z); m.renderOrder = 2; scene.add(m); return { w, m, g: guard(w), f: w.face || 0 }; });
  let failed = false;
  try { await until(() => { if (near(s.x, s.z, s.r || 4)) return true;
      const sp = dog.speed; let seen = false;
      for (const c of cones) { const { w, m } = c; c.f = (w.face || 0) + Math.sin(S.time * 0.45 + w.x) * 18;/* (the sweep) */ m.rotation.z = -c.f * Math.PI / 180; c.g.rotation.y = c.f * Math.PI / 180;
        m.material.opacity = 0.12 + 0.05 * Math.sin(S.time * 3); const dx = dog.pos.x - w.x, dz = dog.pos.z - w.z, d = Math.hypot(dx, dz), R = w.range || 8;
        if (d < R) { const a = Math.atan2(dx, dz) - c.f * Math.PI / 180; const da = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (da < (w.fov || 60) * Math.PI / 360 && !dog.sneak && (sp > 3.2 || (sp > 1.3 && d < R * 0.55))) seen = true; } }
      if (s.noRun && sp > 4.6 || seen) { failed = true; return true; } return false; });
  } finally { for (const { m, g } of cones) { m.parent && m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); g.parent && g.parent.remove(g); } RUN.line = ''; }
  live(); clearObj();
  if (failed) { if (s.fail === 'retry') { await sub(s.failLine || 'Too loud.', 2.4); const b = behind(5); dog.pos.x = b[0]; dog.pos.z = b[1]; return sneak(s, q); }/* (a step back along her own way, and again) */
    await sub(s.failLine || 'Too loud.', 3); throw new Fail(); }
  sfx('chime'); }
class Fail extends Error {}

// ---------------------------------------------------------------- finding: a sniff and a glint, never a marker. The tracker names what
async function find(s, q) { const left = s.items.map(it => { const o = Object.assign({ got: false, g: null }, it); if (it.p) [o.x, o.z] = at(q, it.p); return o; }); RUN.find = left; paintTrack(); setMode(q.npc, 'follow');
  for (const it of left) { const g = document.createElement('div'); g.className = 'qglint'; document.body.appendChild(g); it.g = g; }
  let ok = '';/* (2026-12-13, round 2: "make it obvious": the nearest one left is the objective on the mini map, the glint on the spot) */
  try { await until(() => { let nb = null, nd = 1e9; for (const it of left) if (!it.got) { const dd = Math.hypot(dog.pos.x - it.x, dog.pos.z - it.z); if (dd < nd) { nd = dd; nb = it; } }
      if (nb && ok !== nb.what) { ok = nb.what; objective(nb.x, nb.z, nb.what); }
      for (const it of left) { if (it.got) continue; const d = Math.hypot(dog.pos.x - it.x, dog.pos.z - it.z);
        const y = heightAt(it.x, it.z) + 0.35; _p.set(it.x, y, it.z).project(camera); const vis = !S.indoor && !S.cine && d < 26 && _p.z < 1 && Math.abs(_p.x) < 1 && Math.abs(_p.y) < 1;
        it.g.style.opacity = vis ? (0.45 + 0.5 * Math.abs(Math.sin(S.time * 2.2 + it.x))) * clamp((26 - d) / 10, 0, 1) : 0;
        if (vis) { it.g.style.left = ((_p.x * 0.5 + 0.5) * innerWidth).toFixed(1) + 'px'; it.g.style.top = ((-_p.y * 0.5 + 0.5) * innerHeight).toFixed(1) + 'px'; }
        if (d < (it.r || 3)) { it.got = true; it.g.remove(); sfx('sniff'); sfx(it.snd || 'chime'); if (it.snd) setTimeout(() => sfx('chime'), 500); toastLine(it.what); paintTrack(); if (s.any) return true; } }
      return left.every(it => it.got); });
  } finally { for (const it of left) it.g && it.g.remove(); RUN.find = null; clearObj(); paintTrack(); } live(); }

// ---------------------------------------------------------------- small words on screen: a passing line, the tracker, the cards
let toastT = 0;
function toastLine(t) { const sb = barsEl.querySelector('#qsub'); sb.textContent = t; sb.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { if (!CN.on) sb.style.opacity = 0; }, 2600); }
async function sub(t, s) { toastLine(t); await sleep(s); }
function paintTrack() { const oq = !RUN && offerNow(), q = RUN && RUN.q || oq; trackEl.classList.toggle('on', !!q && !TK.on); if (!q) return; const col = TYPE_COL[q.type];
  trackEl.querySelector('.h i').style.background = col; trackEl.querySelector('.h span').textContent = (npcById(q.npc) || {}).name || ''; trackEl.querySelector('.ti').textContent = q.title;
  let o = '', n = ''; if (oq) o = esc(oq.goal || ''); else if (RUN.find) { o = RUN.find.filter(it => !it.got).map(it => it.what).slice(0, 3).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('<br>'); n = RUN.find.filter(it => it.got).length + ' / ' + RUN.find.length; } else if (RUN.line) { o = esc(RUN.line); n = RUN.count || ''; } else if (RUN.obj && RUN.obj.label) o = esc(RUN.obj.label.charAt(0).toUpperCase() + RUN.obj.label.slice(1));
  trackEl.querySelector('.o').innerHTML = o; trackEl.querySelector('.n').textContent = n; trackEl.classList.toggle('pic', !!(RUN && RUN.pic)); }
async function card(top, main, col, s = 4.2) { cardEl.style.setProperty('--qc', col); cardEl.querySelector('.k').textContent = top; cardEl.querySelector('.m').textContent = main; cardEl.classList.add('on'); await sleep(s); cardEl.classList.remove('on'); await sleep(1.2); }
async function gift(id, q) { const nm = (ITEMS[id] || {}).name || id; try { invGive(id === 'smiphone' ? 'phone' : id, true); }/* (the bag knows the Smiphone as 'phone') */ catch (e) { console.warn('[quests] give', id, e); }
  giftEl.style.setProperty('--qc', TYPE_COL[q.type]); giftEl.querySelector('.m').textContent = nm; giftEl.classList.add('on'); sfx('unlock'); await sleep(3.2); giftEl.classList.remove('on'); }

// ---------------------------------------------------------------- the runner
async function steps(list, q, top) { const A = RUN.act; if (top) for (const s of list.slice(0, A.i || 0)) if (s.set) { if (s.t === 'do') s.fn({ q, RUN, S, dog, friend, setMode, place, sfx, sleep, until, fade, snapTo: snap }); else await play({ ...s, replay: true }, q); }/* (picked up again after a reload: what stood there stands again) */
  for (let i = top ? (A.i || 0) : 0; i < list.length; i++) { live(); const s = list[i]; RUN.step = s; RUN.prog = S.time; if (top) { A.i = i; save(); }
    switch (s.t) {
      case 'talk': { const nx = await talk(s, q); if (nx) { const j = list.findIndex(o => o.label === nx); if (j >= 0) { i = j - 1; continue; } } break; }
      case 'goto': await go(s, q); break;
      case 'sneak': await sneak(s, q); break;
      case 'find': await find(s, q); break;
      case 'play': await play(s, q); break;
      case 'wait': if (s.line) toastLine(s.line); setMode(q.npc, 'face'); await sleep(s.s || 3); break;
      case 'cine': await cine(s, q, top && i === 0); break;
      case 'give': if (!RUN.again) await gift(s.item, q); break;
      case 'wool': await wool(s, q); break;
      case 'night': await night(s, q); break;
      case 'think': ART.think(s.name, s.s || 3, { rows: rowsLeft(), k: s.k }); if (s.wait) await sleep(s.wait); break;
      case 'do': await s.fn({ q, RUN, S, dog, friend, setMode, place, sfx, sleep, until, fade, snapTo: snap }); break;
      case 'if': await steps(RUN.flags[s.flag] ? s.then || [] : s.else || [], q, false); break;
      case 'ending': RUN.ending = s.ending; RUN.card = s.card; break;
      case 'end': if (s.ending) RUN.ending = s.ending; if (s.card) RUN.card = s.card; return true;
    } } return true; }
async function runQuest(q, again) { if (RUN) return; const act = again ? { id: q.id, i: 0, flags: {} } : QS.active && QS.active.id === q.id ? QS.active : { id: q.id, i: 0, flags: {} }; act.flags = act.flags || {};
  RUN = { q, alive: true, again: !!again, act, flags: act.flags, obj: null, find: null, line: '', kept: [], prog: S.time, nudged: 0 }; if (q.id === 'q_mitten') RUN.rows = 7; if (!again) QS.active = act; if (q.npc) QS.met[q.npc] = true; save(); paintTrack();
  if (OFFER.k) { OFFER.k = ''; const o = NV.NAV.obj; if (o && o.label === OFFER.label) NV.clearObjective(); }
  const f = friend(q.npc); if (f) f.hide = false; if (f && distMiko(f) > 20) { const b = behind(4); place(q.npc, b[0], b[1]); }
  try { if (q.start && q.npc && !q.auto && !act.i && Math.hypot(dog.pos.x - q.start[0], dog.pos.z - q.start[1]) > 25) await go({ p: [0, 0], r: 9, mode: 'lead', label: q.goal }, q);/* (begun far from its start: the friend takes her there first) */
    await steps(q.beats, q, true); if (!again) { QS.done[q.id] = RUN.ending || 'one'; QS.art[q.id] = { ...(QS.art[q.id] || {}), n: rowsLeft() }; delete QS.offered[q.id]; QS.active = null; } save(); wearAll(); clearObj(); RUN.q = null; paintTrack(); dispatchEvent(new CustomEvent('miko-quest', { detail: q.id }));
    /* the end: its own small drawing over the street, a line said under it (questart.js). She can walk on at once */
    ART.think(''); sfx('stamp'); { const shown = ART.show(q.id, RUN.card || q.title, drawO(q.id)); await until(() => { clearView(camera, dog.pos.x, dog.pos.z, 1.5); return !ART.showing(); }); await shown; }/* (nobody walks between her and the drawing) */ if (!QS.flags.book && !again) { QS.flags.book = 1; save(); toastLine(document.body.classList.contains('touch') ? 'Kept in the sketchbook, on the Story page' : ''); if (!document.body.classList.contains('touch')) { const sb = barsEl.querySelector('#qsub'); sb.innerHTML = padOn() && !onPad('book') ? '<b>Menu</b>Story, the sketchbook' : `<b>${capOf('book')}</b>The sketchbook`; } } await afterQuest(q, again);
  } catch (e) { if (e instanceof Fail) { QS.failed[q.id] = true; QS.active = null; save(); clearObj(); RUN.q = null; paintTrack(); await card(q.title, 'Not this time', '#8a8a94', 3.2).catch(() => {}); }
    else if (!(e instanceof Abort)) console.error('[quests]', e); }
  finally { for (const K of RUN.kept || []) K.done(); if (q.npc && friend(q.npc)) setMode(q.npc, 'home'); RUN = null; hush(false); document.body.classList.remove('qhold', 'qplay', 'qtalking'); S.slowMo = 0; if (S.camOut && S.camOut !== cineCam && S._qcam) { S.camOut = null; } talkLock = 0; S.camHold = !!S.camPOV; ART.think(''); G.now = null; paintTrack(); } }
function abort() { if (!RUN) return; RUN.alive = false; CN.skip = true; ART.stop(); for (const w of WAITS.splice(0)) w.res(); clearObj(); }

// ---------------------------------------------------------------- an activity (questplay.js): what it may touch of the quest
async function play(s, q) { const f0 = friend(q.npc); if (f0 && f0.mode === 'ride' && s.kind !== 'listen') setMode(q.npc, 'follow');
  if (s.npcAt) { const [x, z] = at(q, s.npcAt); setMode(q.npc, 'wait', { tgt: [x, z] }); } else if (f0 && f0.mode !== 'ride') setMode(q.npc, 'follow');
  const own = RUN, alive = () => { if (!own.alive || RUN !== own) throw new Abort(); }, ctx = { q, col: TYPE_COL[q.type], until: async p => { await until(() => { if (!S.camOut && !S.cine && !S.indoor) clearView(camera, dog.pos.x, dog.pos.z, 0.25, 0.1, true);/* (nobody walks between the lens and her while she is busy) */ return p(); }); alive(); }, sleep: async t => { await sleep(t); alive(); }, live: alive,/* (2026-12-28: a step whose quest was left stops at its next wait, it never plays on beside the next one) */ kept: RUN.kept, friend, setMode, place, toast: toastLine, route: (a, b, c, d) => NV.walkRoute(a, b, c, d),
    goal: (t, k, n) => { if (!RUN) return; RUN.prog = S.time; RUN.line = t || ''; RUN.count = n ? k + ' / ' + n : ''; paintTrack(); }, obj: (x, z, label) => objective(x, z, label), follow: (x, z) => { const o = NV.NAV.obj; if (o && RUN && RUN.obj && o.label === RUN.obj.label) { o.x = RUN.obj.x = x; o.z = RUN.obj.z = z; } }, clearObj,
    hop: id => hop(id || q.npc), dive: () => hop(q.npc),
    /* (2026-12-28) for questgames.js: a small moving picture under the goal, the page's words put away, her feet held, a blink of black, a try gone wrong, a choice made by what she did, a thing the sketchbook keeps */
    pic: fn => { if (RUN) { RUN.pic = fn; paintTrack(); } }, hush, hold: on => document.body.classList.toggle('qhold', !!on), talk: lines => talk({ lines, free: 1 }, q), lock: on => lockMiko(on), fade, fails: () => { if (RUN) { RUN.fails = (RUN.fails || 0) + 1; RUN.prog = S.time; } }, half: () => { if (RUN) { RUN.half = true; RUN.prog = S.time; } }, flag: n => { RUN.flags[n] = true; RUN.act.flags = RUN.flags; save(); }, keep: (k, v) => { QS.art[q.id] = { ...(QS.art[q.id] || {}), [k]: v }; save(); }, skip: () => CN.skip,
    nosed: s.nosed ? (m, K) => { RUN.mit = m; } : null };
  RUN.play = s; RUN.half = false; document.body.classList.add('qplay'); try { await playStep(s, ctx); live(); if (s.snd !== 0) sfx('chime'); } finally { document.body.classList.remove('qplay'); if (RUN) { RUN.play = null; RUN.pic = null; paintTrack(); } if (S.camOut && S.camOut !== cineCam) { S.camOut = null; S.camSnap = true; } } }
const hush = on => document.body.classList.toggle('qhush', !!on);
function fade() { fadeEl.classList.add('on'); setTimeout(() => fadeEl.classList.remove('on'), 330); }
const drawO = id => QS.art[id] || {};

// ---------------------------------------------------------------- the thread (2026-12-28): a bit of the mitten's wool for each friend
/* the mitten hangs at her collar till the couch, a row shorter for every friend; each friend wears its row round the neck */
let hung = null; const wearing = new Map();
function wear(id) { const f = friend(id); if (!f || wearing.has(id)) return; const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.16, 6, 18).rotateX(Math.PI / 2), MAT); const n = m.geometry.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(0x1d4590), w = new THREE.Color(0xe9dcc0); for (let i = 0; i < n; i++) { const q = (i % 19) % 6 === 3 ? w : k; c.set([q.r, q.g, q.b], i * 3); } m.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const r = { pigeon: 0.13, hedgehog: 0.17, piglet: 0.17, iguana: 0.11, panda: 0.2 }[f.n.species] || 0.16; m.scale.set(r, r * 0.9, r); m.position.set(0, 0.015, 0.0); f.R.head.add(m); wearing.set(id, m); }
function wearAll() { for (const id of SIX) { const n = questById(id); if (!n) continue; if (isDone(id)) wear(n.npc); else if (wearing.has(n.npc)) { const m = wearing.get(n.npc); m.parent && m.parent.remove(m); m.geometry.dispose(); wearing.delete(n.npc); } } }
const hasMit = () => isDone('q_mitten') || (RUN && RUN.mitOn);
function hang() { const on = hasMit() && !QS.done.q_home && !S.indoor || hasMit() && S.indoor && !QS.done.q_home, n = RUN && RUN.rows !== undefined ? RUN.rows : rowsLeft(); if (!on || !D.neck) { if (hung) hung.visible = hungOn.visible = false; return; }
  if (!hung) { hung = new THREE.Mesh(mittenGeo(n), MAT); hung.name = 'mitten'; hung.frustumCulled = false; hung.scale.setScalar(1.1); D.neck.add(hung); hungOn = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.006, 5, 16).rotateX(Math.PI / 2), hungMat()); hungOn.position.set(0, HANG[1], 0.008); D.neck.add(hungOn); }
  hung.visible = hungOn.visible = !S.fp; if (hung.userData.n !== n) { hung.userData.n = n; hung.geometry = mittenGeo(n); }
  /* it hangs straight down from the wool round her neck, whatever her neck does, and swings when she runs */
  const sw = Math.min(1, dog.speed / 4), T = S.time; D.neck.getWorldQuaternion(HQ).invert(); hung.quaternion.setFromEuler(HE.set(0.1 + 0.3 * sw * Math.sin(T * 9), dog.yaw + HANG[3], Math.PI + 0.12 * Math.sin(T * 1.7) + 0.25 * sw * Math.sin(T * 9 + 1), 'YXZ')).premultiply(HQ); hung.position.set(HANG[0], HANG[1], HANG[2]); }
let hungOn = null; const HQ = new THREE.Quaternion(), HE = new THREE.Euler(), hungMat = () => new THREE.MeshLambertMaterial({ color: 0x16356f });
export const HANG = [0.05, 0.05, 0.035, 1.05];
/* she gives a row: the camera low and close on the two of them, the wool comes off, it goes round the friend's neck */
async function wool(s, q) { if (!hasMit()) return; const f = friend(q.npc), n0 = RUN.again ? Math.min(7, rowsLeft() + 1) : rowsLeft(); RUN.rows = n0; if (f) { setMode(q.npc, 'wait', { tgt: [f.x, f.z] }); if (distMiko(f) > 3.4 || distMiko(f) < 0.9) { const a = dog.yaw; place(q.npc, dog.pos.x + Math.sin(a) * 1.7, dog.pos.z + Math.cos(a) * 1.7, f.y > heightAt(f.x, f.z) + 0.3 ? f.y : undefined); } f.yaw = Math.atan2(dog.pos.x - f.x, dog.pos.z - f.z); dog.yaw = f.yaw + Math.PI; }
  const st = new THREE.Mesh(mittenGeo(0), MAT); st.scale.setScalar(1.6); st.visible = false; scene.add(st); let cut = false, on = false; const a = dog.yaw, d = f ? Math.max(1.2, distMiko(f)) : 1.7;
  try { const e = TC.f === f ? TC.s : 1;/* (the side the talk was seen from) */
    await cine({ rel: true, from: [2.7 * e, 0.75, d * 0.5], to: [0, 0.5, d * 0.5], move: { from: [3.0 * e, 0.9, d * 0.4], to: [2.45 * e, 0.68, d * 0.52] }, dur: s.dur || 4.4, lines: s.lines, think: s.think, thinkS: 2.4, ease: 0.9, tick: t => { const u = clamp((t - 1.3) / 1.1, 0, 1); if (t > 1.2 && !cut) { cut = true; RUN.rows = n0 - 1; sfx('rustle'); st.visible = true; } if (cut && !on) { const x0 = dog.pos.x + Math.sin(a) * 0.3, z0 = dog.pos.z + Math.cos(a) * 0.3, y0 = dog.pos.y + 0.6; if (f) st.position.set(x0 + (f.x - x0) * u, y0 + ((f.y + Math.min(0.7, f.s * 0.6)) - y0) * u + Math.sin(u * Math.PI) * 0.22, z0 + (f.z - z0) * u); st.rotation.set(t * 3, t * 2, 0); if (u >= 1) { on = true; st.visible = false; wear(q.npc); hop(q.npc); sfx('chime'); } } } }, q); if (!on) { RUN.rows = n0 - 1; wear(q.npc); } }
  finally { scene.remove(st); if (f) setMode(q.npc, 'face'); } }

// ---------------------------------------------------------------- night, when a story needs it: the sky goes over, quick, and it is dark
async function night(s, q) { const h = CLK.h, dark = h > 19.2 || h < 4.6; if (dark || CLK.hold !== null) return; const r = CLK.rate, y = heightAt(dog.pos.x, dog.pos.z), a = s.yaw ?? 2.2; const need = (19.8 - h + 24) % 24, sec = clamp(need * 0.55, 3.2, 6);
  try { CLK.rate = need / sec / (24 / 1440); await cine({ at: [dog.pos.x, dog.pos.z], solo: true, from: [Math.sin(a) * 4, 1.0, Math.cos(a) * 4], to: [-Math.sin(a) * 6, 6.5, -Math.cos(a) * 6], dur: sec, ease: 1 }, q); if (CN.skip) { CLK.h = 19.8; } } finally { CLK.rate = r; } }

// ---------------------------------------------------------------- after one: who next. A line, and a mark on both maps
const nextQuest = () => { if (!isDone('q_mitten')) return questById('q_mitten'); if (!isDone('q_pose') && given() >= 3) return questById('q_pose'); const id = SIX.find(k => !isDone(k)); return id ? questById(id) : isDone('q_pose') ? null : questById('q_pose'); };
/* (the couch waits for the whole city, story.js) */ const homeNow = () => { const T = window.__mikoStory; try { return !T || T.chapterNow() >= 4; } catch (e) { return true; } };
async function afterQuest(q, again) { if (again) return; if (q.id === 'q_mitten' && given()) { await sleep(1.2); toastLine('Everyone you helped before has had a row of it'); await sleep(4); }/* (an old save: friends helped before there was a mitten) */ const n = nextQuest(); if (n && n.lead && !QS.offered[n.id]) { await sleep(1.2); toastLine(n.lead); } else if (!n && q.id !== 'q_home') { await sleep(1.2); toastLine(homeNow() ? 'Almost no wool left. Home, then.' : 'Almost no wool left. The rest of the city, then home.'); } }
/* a story again, from the sketchbook: nothing is lost, nothing is given twice */
async function again(id) { const q = questById(id); if (!q || RUN) return false; if (S.indoor) { toastLine('Outside, first.'); return false; } fade(); await new Promise(r => setTimeout(r, 300)); const p = q.start || [dog.pos.x, dog.pos.z], [x, z] = snap(p[0] + 4, p[1] + 3); dog.pos.set(x, heightAt(x, z), z); dog.speed = 0; if (q.npc) place(q.npc, p[0], p[1]); S.camSnap = true; setTimeout(() => runQuest(q, true), 500); return true; }

// ---------------------------------------------------------------- offered: talked to, its start on the maps, begun on arriving there
const OFFER = { k: '', label: '' };
/* the two that nobody gives her: the mitten comes on the wind once she has been out a little while, and the painter waits on the square after three friends */
let outT = 0;
function tickOwn() { if (!canCall() || S.homeOn || S.menuOpen || document.body.classList.contains('waking') || document.body.classList.contains('areaon')) { if (!canCall()) outT = Math.min(outT, 8); return; }
  if (!isDone('q_mitten')) { if (dog.speed > 0.4) outT += OWN.dt; if (outT > 14 && heightAt(dog.pos.x, dog.pos.z) > dog.pos.y - 0.5) { outT = 0; runQuest(questById('q_mitten')); } return; }
  const p = questById('q_pose'); if (p && !isDone('q_pose') && given() >= 3 && near(p.start[0], p.start[1], 11)) runQuest(p); }
const OWN = { dt: 0 };
/* the one the objective points at: the last offered (when no quest runs) */
function offerNow() { let best = null, bn = -1; for (const q of QUESTS) { const n = QS.offered[q.id]; if (n && !isDone(q.id) && n > bn) { bn = n; best = q; } } return best; }
async function offerQuest(q) { if (RUN) return; RUN = { q, alive: true, flags: {}, obj: null, find: null, line: '', offer: true, kept: [] };
  try { await talk({ lines: q.offer || [] }, q); QS.offered[q.id] = Date.now(); QS.met[q.npc] = true; save(); sfx('chime'); toastLine('On your map'); }
  catch (e) { if (!(e instanceof Abort)) console.error('[quests] offer', e); }
  finally { RUN = null; setMode(q.npc, 'home'); paintTrack(); } }
function tickOffers() { if (RUN || S.indoor) return; tickOwn(); if (RUN || !isDone('q_mitten')) return; const cur = offerNow();
  for (const q of QUESTS) { if (!QS.offered[q.id] || isDone(q.id)) continue; const f = friend(q.npc), [sx, sz] = q.start;
    if (f) { if (Math.hypot(f.x - sx, f.z - sz) > 6 && !onScreen(f) && distMiko(f) > 20) place(q.npc, sx + 1.5, sz + 1.5); if (f.mode !== 'wait') setMode(q.npc, 'wait', { tgt: [sx + 1.2, sz + 1.2] }); }
    if (canCall() && near(sx, sz, q.r || 9)) { runQuest(q); return; } }
  const k = cur ? cur.id : ''; if (k !== OFFER.k) { const o = NV.NAV.obj; if (OFFER.k && o && o.label === OFFER.label) NV.clearObjective(); OFFER.k = k; OFFER.label = cur ? cur.goal : ''; if (cur) try { NV.setObjective({ x: cur.start[0], z: cur.start[1], label: cur.goal }); } catch (e) {} paintTrack(); }
  else if (cur && !NV.NAV.obj) try { NV.setObjective({ x: cur.start[0], z: cur.start[1], label: cur.goal }); } catch (e) {} }

// ---------------------------------------------------------------- the calls: each friend's own way of saying hey
const CALL = { f: null, q: null, t: 0, i: 0, cool: {}, nearT: 0 };
/* dev: every quest done, layered over the save (main.js dev panel, 'all quests done'): never written to it */
const isDone = id => QS.done[id] || (window.__mikoDev && window.__mikoDev.quests ? 'one' : undefined);
const questOf = npcId => isDone('q_mitten') && QUESTS.find(q => q.npc === npcId && !isDone(q.id) && !QS.failed[q.id] && !QS.offered[q.id]);
const bookOn = BOOK.isOpen;
function canCall() { return !RUN && !bookOn() && !ART.showing() && !S.indoor && !S.cine && !S.dream && !S.dreamOn && !S.fly && !S.mikoFly && !dog.ride && document.body.classList.contains('playing'); }
function startCall(f, q) { CALL.f = f; CALL.q = q; CALL.t = 0; CALL.i = -1; CALL.next = 0; const k = f.n.call.kind;
  if ((k === 'chase' || k === 'tug') && !onScreen(f)) { const b = behind(k === 'tug' ? 7 : 16); place(f.n.id, b[0], b[1]); }
  if (k === 'sit' && !onScreen(f)) { const d = 6; place(f.n.id, dog.pos.x + Math.sin(dog.yaw) * d, dog.pos.z + Math.cos(dog.yaw) * d); sfx('stamp', f.x, f.z); }
  setMode(f.n.id, 'call'); f.wave = 1.5; voice(f); }
function endCall(cool = 45) { if (!CALL.f) return; CALL.cool[CALL.f.n.id] = S.time + cool; if (!RUN) setMode(CALL.f.n.id, 'home'); CALL.f = null; CALL.q = null; callEl.style.opacity = 0; }
function voice(f) { const sp = f.n.species, x = f.x, z = f.z; try { sfx(sp === 'pigeon' ? 'flap' : sp === 'otter' ? 'splash' : sp === 'turtle' ? 'clack' : sp === 'panda' ? 'stamp' : sp === 'monkey' || sp === 'raccoon kit' ? 'chitter' : 'squeak', x, z); } catch (e) {} }
const _s = new THREE.Vector3(), _f = new THREE.Vector3();
function tickCall(dt) {
  if (!CALL.f) { if (!canCall()) return; let best = null, bd = 1e9; for (const f of FRIENDS.values()) { const q = questOf(f.n.id); if (!q) continue; const d0 = distMiko(f);
      if (q.auto && d0 < 7) { hop(f.n.id); runQuest(q); return; }/* (2026-12-13, the owner: "sometimes quests start automatically": the linear ones, walking near) */
      if ((CALL.cool[f.n.id] || 0) > S.time) continue; const d = distMiko(f), r = ['chase', 'tug', 'flyby', 'sit'].includes(f.n.call.kind) ? 32 : 22; if (d < r && d < bd) { bd = d; best = [f, q]; } }
    if (best) startCall(best[0], best[1]); return; }
  const f = CALL.f, d = distMiko(f); CALL.off = canCall() ? 0 : (CALL.off || 0) + dt; if (CALL.off > 1.5 || d > 48) return endCall(d > 48 ? 60 : 8); if (CALL.off) return;/* (a blink of something else, a frame of a page: not the end of a call) */
  CALL.t += dt; const L = f.n.call.lines; if (CALL.t >= CALL.next) { CALL.i = (CALL.i + 1) % L.length; CALL.next = CALL.t + Math.max(2.8, L[CALL.i].length * 0.07 + 1.6); callEl.querySelector('.t').textContent = L[CALL.i]; if (CALL.i) voice(f); }
  const col = TYPE_COL[CALL.q.type]; callEl.querySelector('.n i').style.background = col; callEl.querySelector('.n span').textContent = f.n.name;
  if (CALL.q.auto && d < 7) { const q = CALL.q; callEl.style.opacity = 0; CALL.f = null; CALL.q = null; hop(f.n.id); runQuest(q); return; }
  const close = d < 3.6 + f.s; callEl.classList.toggle('near', close); callEl.querySelector('.k b').textContent = useKey();
  /* where it is on the screen, or the edge on its side (behind her: the bottom) */
  _s.set(f.x, headY(f) + 0.25, f.z).project(camera); const W = innerWidth, H = innerHeight, _bx = boxOf(callEl, 220, 70), bw = _bx.w, bh = _bx.h, m = 18;
  let x, y, ar = 'b'; const front = _s.z < 1 && Math.abs(_s.x) < 1.1 && Math.abs(_s.y) < 1.1;
  if (front) { x = (_s.x * 0.5 + 0.5) * W - bw / 2; y = (-_s.y * 0.5 + 0.5) * H - bh - 16; }
  else { camera.getWorldDirection(_f); const rx = -_f.z, rz = _f.x; const dx = f.x - camera.position.x, dz = f.z - camera.position.z; const side = dx * rx + dz * rz, fwd = dx * _f.x + dz * _f.z;
    const a = Math.atan2(side, fwd); if (Math.abs(a) > 2.3) { x = W / 2 - bw / 2 + Math.sin(a) * W * 0.25; y = H - bh - m - 70; ar = 'd'; } else if (a > 0) { x = W - bw - m; y = H * 0.42 - bh / 2; ar = 'r'; } else { x = m; y = H * 0.42 - bh / 2; ar = 'l'; } }
  x = clamp(x, m, W - bw - m); y = clamp(y, m + 40, H - bh - m);
  { const mm = document.getElementById('minimap'), b = document.body.classList;/* (2026-12-27: never over the mini map or the street's plate under it: it stands to their left) */
    if (mm && !b.contains('rest-mm') && !b.contains('nohud')) { const q = boxOf(mm, 180, 180), st = document.getElementById('street'), sb = st ? boxOf(st, 180, 40) : { w: 0, h: 0 }; if (y < q.h + sb.h + 48) x = Math.max(m, Math.min(x, W - bw - Math.max(q.w, sb.w) - 44)); } }
  const lx = callEl._x === undefined ? x : damp(callEl._x, x, 10, dt), ly = callEl._y === undefined ? y : damp(callEl._y, y, 10, dt); callEl._x = lx; callEl._y = ly;
  callEl.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`; callEl.style.opacity = S.cine ? 0 : 1;
  const A = callEl.querySelector('.ar'); A.style.left = ar === 'r' ? (bw - 6) + 'px' : ar === 'l' ? '-6px' : (bw / 2 - 6) + 'px'; A.style.top = ar === 'r' || ar === 'l' ? (bh / 2 - 6) + 'px' : ar === 'd' ? (bh - 6) + 'px' : (bh - 6) + 'px';
  A.style.display = 'block'; }
function accept() { const f = CALL.f, q = CALL.q; if (!f || !q) return false; if (distMiko(f) > 3.6 + f.s) return false; callEl.style.opacity = 0; CALL.f = null; CALL.q = null; hop(f.n.id); if (q.auto) runQuest(q); else offerQuest(q); return true; }

// ---------------------------------------------------------------- keys (before the game's own: X here is talk, not sit)
addEventListener('keyup', e => { if (e.code === 'KeyX' || e.code === 'Space' || e.code === 'Enter') HOLD.t = 0; }, true);
addEventListener('pointerdown', () => { if (CN.on && CN.t > 0.4) CN.skip = true; }, true);
addEventListener('keydown', e => { if (TK.on && !e.repeat && (e.code === 'KeyX' || e.code === 'Space' || e.code === 'Enter')) HOLD.t = S.time; if (CN.on && !S.menuOpen && (e.code === 'KeyX' || e.code === 'Space' || e.code === 'Enter')) { if (!e.repeat && CN.t > 0.4) CN.skip = true; e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (e.repeat && e.code !== 'ArrowUp' && e.code !== 'ArrowDown') return; let used = false;
  if (TK.choice === -1 && TK.on) { const n = talkEl.querySelectorAll('.c button').length;
    if (/^Digit[1-9]$/.test(e.code) && +e.code.slice(5) <= n) { TK.choice = +e.code.slice(5) - 1; used = true; }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { TK.sel = (TK.sel + 1) % n; TK.paint && TK.paint(); used = true; }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { TK.sel = (TK.sel + n - 1) % n; TK.paint && TK.paint(); used = true; }
    else if (e.code === 'KeyX' || e.code === 'Enter' || e.code === 'Space') { TK.choice = TK.sel; used = true; } }
  else if (TK.on && (e.code === 'KeyX' || e.code === 'Space' || e.code === 'Enter')) { TK.adv = true; used = true; }
  else if (e.code === 'KeyX' && CALL.f && !S.cine && accept()) used = true;
  if (used) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

// ---------------------------------------------------------------- the maps
function marks() { const out = []; if (RUN && RUN.q && RUN.obj) out.push({ q: RUN.q, x: RUN.obj.x, z: RUN.obj.z, kind: 'now' });
  else if (RUN && RUN.q) { const f = friend(RUN.q.npc); if (f) out.push({ q: RUN.q, x: f.x, z: f.z, kind: 'now' }); }
  const nx = !RUN && !Object.keys(QS.offered).length && nextQuest();
  for (const q of QUESTS) { if (!q.start) continue; if (RUN && RUN.q === q) continue; if (nx === q && !isDone(q.id)) { const f = q.npc && friend(q.npc); out.push({ q, x: f ? f.x : q.start[0], z: f ? f.z : q.start[1], kind: 'next' }); } else if (isDone(q.id)) out.push({ q, x: q.start[0], z: q.start[1], kind: 'done' }); else if (QS.offered[q.id]) out.push({ q, x: q.start[0], z: q.start[1], kind: 'offer', main: !RUN && offerNow() === q }); else if (S.dev) out.push({ q, x: q.start[0], z: q.start[1], kind: 'dev' }); }
  return out; }
/* a small paper tag with ink words (the mini map's label for the quest it points at) */
function tag(g, x, y, t, u, r) { MA.inkTag(g, x, y, t, u, r); }/* (2026-12-14, the owner: "restyle the minimap labels in ink too": mapart.js inks it, no box) */
function diamond(g, x, y, s, col, a = 1) { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = '#f3ead8'; g.fillRect(-s - 1.6, -s - 1.6, 2 * s + 3.2, 2 * s + 3.2); g.fillStyle = col; g.fillRect(-s, -s, 2 * s, 2 * s); g.restore(); }
S.questMini = (g, scr, r, u, T) => { for (const m of marks()) { if (m.kind === 'done') continue; const col = TYPE_COL[m.q.type]; let [x, y] = scr(m.x, m.z); const dd = Math.hypot(x - r, y - r), rm = r * 0.8;
    if (m.kind === 'dev') { if (dd < rm) diamond(g, x, y, 3 * u, col, 0.55); continue; }
    if (dd > rm) { const a = Math.atan2(y - r, x - r); x = r + Math.cos(a) * rm; y = r + Math.sin(a) * rm; }
    const p = 1 + 0.12 * Math.sin(T * 3); g.save(); g.globalAlpha = 0.35 * (0.5 + 0.5 * Math.sin(T * 3)); g.strokeStyle = col; g.lineWidth = 2 * u; g.beginPath(); g.arc(x, y, 9 * u * (1.2 + 0.3 * Math.sin(T * 3)), 0, Math.PI * 2); g.stroke(); g.restore(); diamond(g, x, y, 4.4 * u * p, col);
    if (m.kind === 'now' && RUN && RUN.obj) tag(g, x, y, RUN.obj.label ? RUN.obj.label.charAt(0).toUpperCase() + RUN.obj.label.slice(1) : '', u, r); else if (m.main) tag(g, x, y, m.q.goal, u, r); else if (m.kind === 'next') tag(g, x, y, (npcById(m.q.npc) || {}).name || m.q.goal, u, r); } };/* (2026-12-13, the owner: the objective on the mini map with a clear label) */
let mk = null, mcard = null, cardQ = null;
S.questMap = (P, V) => { const wrap = document.getElementById('mapwrap'); if (!wrap) return; if (!mk || !mk.isConnected) { mk = document.createElement('div'); mk.id = 'qmarks'; wrap.appendChild(mk); }
  if (!mcard || !mcard.isConnected) { mcard = document.createElement('div'); mcard.id = 'qmapcard'; (document.getElementById('map') || wrap).appendChild(mcard); for (const ev of ['pointerdown', 'click', 'wheel']) mcard.addEventListener(ev, e => e.stopPropagation()); }
  if (S.indoor && document.getElementById('map').classList.contains('inplan')) { mk.innerHTML = ''; return; }
  const list = marks(), key = list.map(m => m.q.id + m.kind).join(); if (mk.dataset.k !== key) { mk.dataset.k = key; mk.innerHTML = list.map((m, i) => `<button class="${m.kind}" data-q="${m.q.id}" style="--qc:${TYPE_COL[m.q.type]};--qi:url(${cardURL(TYPE_COL[m.q.type])})" title="${esc(m.q.title)}"><i></i></button>`).join('');
    mk.querySelectorAll('button').forEach(b => { for (const ev of ['pointerdown', 'dblclick']) b.addEventListener(ev, e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); const q = questById(b.dataset.q), m = marks().find(o => o.q === q); openCard(q); if (m && m.kind !== 'done') showRoute(m.x, m.z, m.kind === 'now' && RUN && RUN.obj ? RUN.obj.label : q.goal); }); }); }
  const bs = mk.querySelectorAll('button'); list.forEach((m, i) => { const [x, y] = P(m.x, m.z), b = bs[i]; if (b) { b.style.left = x.toFixed(1) + 'px'; b.style.top = y.toFixed(1) + 'px'; } });
  if (cardQ && !document.getElementById('map').classList.contains('open')) closeCard(); };
/* (2026-12-13, the owner: "if you click it you can see the path that leads you to the thing that starts the quest") the player's own
   pin on it, and its route found at once (the map is open: the game's half-second route check waits) */
function showRoute(x, z, label) { try { const o = NV.NAV.obj; if (o && Math.hypot(o.x - x, o.z - z) < 1) label = '';/* (the objective's own label already says it) */ NV.setWaypoint({ x, z, label: label || '', indoor: false }); const R = NV.walkRoute(dog.pos.x, dog.pos.z, x, z); if (R && R.length > 1 && !S.indoor) { NV.NAV.route = R; NV.NAV.rIn = false; NV.NAV.seg = 0; NV.NAV.rAge = 0; } } catch (e) { console.warn('[quests] route', e); } }
function openCard(q) { if (!q || !mcard) return; cardQ = q; const n = npcById(q.npc) || { name: q.who || '', species: '', story: q.story || '' }, col = TYPE_COL[q.type], now = RUN && RUN.q === q, done = isDone(q.id), failed = QS.failed[q.id];
  const st = now ? (RUN.obj && RUN.obj.label ? 'Now: ' + RUN.obj.label : 'Now') : done ? 'Done' : failed ? 'Not this time' : QS.offered[q.id] ? q.goal : n.name + ' is waiting';
  mcard.style.setProperty('--qc', col);
  { const w = document.getElementById('mapwrap'), m = mcard.offsetParent || document.getElementById('map'); if (w && m) { const wr = w.getBoundingClientRect(), mr = m.getBoundingClientRect(); mcard.style.left = (wr.left - mr.left + 18).toFixed(0) + 'px'; mcard.style.top = (wr.bottom - mr.top - 22).toFixed(0) + 'px'; } }/* (pinned in the map's own lower corner: never over the carnet) */
  mcard.innerHTML = `<button class="x">×</button><h3>${esc(q.title)}</h3><div class="who">${esc(n.name)}${n.species ? ', ' + esc(n.species) : ''}</div><div class="story">${esc(q.hook || '')}</div><div class="st">${esc(st)}</div>${done ? `<div class="story">${esc(n.story)}</div>` : ''}${now && RUN.obj ? '<button class="go">Route</button>' : ''}${done && !RUN ? '<button class="go ag">Again</button>' : ''}`;
  { const b = mcard.querySelector('.ag'); if (b) b.onclick = () => { closeCard(); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', key: 'm' })); again(q.id); }; }
  mcard.querySelector('.x').onclick = closeCard; const g = mcard.querySelector('.go:not(.ag)'); if (g) g.onclick = () => { try { NV.setObjective({ x: RUN.obj.x, z: RUN.obj.z, label: RUN.obj.label }); } catch (e) {} closeCard(); };
  mcard.classList.remove('on'); void mcard.offsetWidth; mcard.classList.add('on'); try { sfx('rustle'); } catch (e) {} }
function closeCard() { cardQ = null; mcard && mcard.classList.remove('on'); }
addEventListener('keydown', e => { if (e.code === 'Escape' && cardQ) { closeCard(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);

// ---------------------------------------------------------------- the loop (main.js: S.questTick)
let inited = false, resumed = false;
const _hv = new THREE.Vector3(); let picF = -1;
S.questTick = (rdt, dt) => { if (!inited) { inited = true; initFriends(); wearAll(); } OWN.dt = rdt; hang();
  for (let i = WAITS.length - 1; i >= 0; i--) { let ok = false; try { ok = WAITS[i].pred(); } catch (e) { console.error('[quests] step', e); ok = true; } if (ok) WAITS.splice(i, 1)[0].res(); }
  if (!resumed && document.body.classList.contains('playing') && !S.indoor) { resumed = true; if (QS.active) { const q = questById(QS.active.id); if (q) { setTimeout(() => runQuest(q), 1500); } else QS.active = null; } }
  if (RUN && TK.on && RUN.talkTo) { const f = friend(RUN.talkTo); if (f) { const a = Math.atan2(f.x - dog.pos.x, f.z - dog.pos.z); dog.yaw += Math.atan2(Math.sin(a - dog.yaw), Math.cos(a - dog.yaw)) * Math.min(1, rdt * 4); } }
  tickFriends(rdt, S.time); tickCall(rdt); tickOffers(); if (S.questEnd) S.questEnd(rdt); if (S.bookTick) S.bookTick(rdt);
  { let at = null; if (!document.body.classList.contains('qhush') && !S.indoor) { _hv.set(dog.pos.x, dog.pos.y + 0.95, dog.pos.z).project(camera); if (_hv.z < 1 && Math.abs(_hv.x) < 1 && Math.abs(_hv.y) < 1) at = [(_hv.x * 0.5 + 0.5) * innerWidth, (-_hv.y * 0.5 + 0.5) * innerHeight]; } ART.tick(rdt, at); }
  if (RUN && RUN.pic) { const f = Math.floor(S.time * 8); if (f !== picF) { picF = f; const cv = trackEl.querySelector('canvas'), g = cv.getContext('2d'); g.clearRect(0, 0, 300, 92); g.save(); g.translate(130, 48); g.scale(1.7, 1.7); try { const w = trackEl.classList; ink(g, f, p => RUN.pic(p, f / 8), true); } catch (e) {} g.restore(); } }
  /* no way forward for a while: a thought, then the thing said plainly */
  if (RUN && RUN.play && !TK.on && !S.cine && !S.menuOpen && S.time - RUN.prog > (RUN.nudged ? 24 : 20)) { RUN.prog = S.time; const s = RUN.play; RUN.nudged = (RUN.nudged || 0) + 1; if (s.think && RUN.nudged % 2) ART.think(s.think, 4.5, { rows: rowsLeft() }); else if (s.nudge) toastLine(RUN.half && s.nudge2 || s.nudge); else if (s.think) ART.think(s.think, 4.5); } if (RUN) trackEl.classList.toggle('on', !!RUN.q && !TK.on && !S.indoor); else trackEl.classList.toggle('on', !!offerNow() && !S.indoor && !S.cine); };

window.__mikoQuests = { busy: () => TK.on || ART.showing() || PL.on, isDone, homeNow, QS, QUESTS, FRIENDS, start: id => runQuest(questById(id)), again, nextQuest, rowsLeft, given, wearAll, HANG,  drawO, save, PL, G, offer: id => offerQuest(questById(id)), abort, reset: id => { abort(); if (id) { delete QS.done[id]; delete QS.failed[id]; delete QS.offered[id]; } else { QS.done = {}; QS.failed = {}; QS.offered = {}; } QS.active = null; save(); }, RUN: () => RUN, CALL, TK, CN, showRoute };
