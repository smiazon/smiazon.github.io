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
import { dog } from './actors.js';
import { sfx } from './audio.js';
import * as NV from './nav.js';
import * as MA from './mapart.js';
import { TYPE_COL, ITEMS, NPCS, QUESTS, questById, npcById } from './questdata.js';
import { initFriends, tickFriends, friend, setMode, place, behind, onScreen, distMiko, hop, headY, FRIENDS } from './questnpc.js';
import { give as invGive, has as invHas } from './inventory.js';
import { keyOf, keyLabel } from './controls.js';
import { play as playStep, snap } from './questplay.js';/* (2026-12-13, the owner: "make the quest lines have activities": the small activities) */

const KEY = 'miko.quests.v1';
const QS = { done: {}, failed: {}, active: null, flags: {}, met: {}, offered: {}, v: 2 };/* done: {qid: ending}, active: {id, i, flags}, offered: {qid: n} (talked to, its start on the maps) */
try { Object.assign(QS, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
/* (2026-12-13, quests round 2: the stories were rewritten, the ids kept: done stays done. A quest half way through starts again from
   its first step, and one that failed (the old sneak could end it) may be tried again) */
/* (2026-12-14, the owner's revised stories: the step lists changed again (v3): a quest half way through starts again from its first step) */
if (QS.v !== 3) { QS.v = 3; if (QS.active) { QS.active.i = 0; QS.active.flags = {}; } QS.failed = {}; } QS.offered = QS.offered || {};
function save() { try { localStorage.setItem(KEY, JSON.stringify(QS)); } catch (e) {} }
import('./save.js').then(m => m.onWipe && m.onWipe.push(() => { abort(); QS.done = {}; QS.failed = {}; QS.active = null; QS.flags = {}; QS.met = {}; QS.offered = {}; for (const f of FRIENDS.values()) { setMode(f.n.id, 'home'); place(f.n.id, f.n.home[0], f.n.home[1]); } })).catch(() => {});

const useKey = () => { try { return keyLabel(keyOf('use')); } catch (e) { return 'X'; } };
const nameOf = who => who === 'miko' ? 'Miko' : who === 'p' ? '' : (npcById(who) || {}).name || '';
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
body.qcine #invhot,body.qcine #invtoast{opacity:0!important;transition:opacity .4s}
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
const trackEl = el('qtrack', '<div class="h"><i></i><span></span></div><div class="ti"></div><div class="o"></div><div class="n"></div>');
const cardEl = el('qcard', '<div class="in"><div class="k"></div><div class="m"></div><div class="l"></div></div>');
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
async function say(who, raw, col) { const text = plain(raw), T = typeTimes(raw), s = showLine(who, text, col); TK.adv = false; TK.typing = true; let n = 0; const t0 = S.time;
  await until(() => { if (TK.adv) { n = text.length; TK.adv = false; } else { const e = S.time - t0; while (n < T.length && T[n] <= e) n++; } s.textContent = text.slice(0, n); return n >= text.length; });
  TK.typing = false; talkEl.classList.add('ready'); const hold = Math.max(2.2, text.length * 0.06 + 1.2), t1 = S.time;
  await until(() => TK.adv || S.time - t1 > hold); TK.adv = false; live(); }
function faceTalk(id) { const f = friend(id); if (!f) return; if (distMiko(f) > 12) { const b = behind(3.5); place(id, b[0], b[1]); } setMode(id, 'face'); }
async function talk(s, q) { const col = TYPE_COL[q.type]; TK.on = true; lockMiko(true); talkEl.style.setProperty('--qc', col); talkEl.classList.add('on');
  const used = new Set();
  try {
    for (const [who, text, delay] of s.lines) { live();
      if (who !== 'miko' && who !== 'p' && friend(who)) { if (!used.has(who)) { used.add(who); faceTalk(who); if (who !== q.npc) hop(who); } RUN.talkTo = who; }
      if (delay > 350) { typingDots(who, col); await sleep(delay * 1.25 / 1000); } else await sleep(0.35);/* (a real beat between lines) */
      await say(who, text, col); }
    if (s.choices) { live(); const c = talkEl.querySelector('.c'); talkEl.querySelector('.w').textContent = 'Miko'; talkEl.classList.add('miko'); talkEl.querySelector('.s').textContent = '';
      c.innerHTML = s.choices.map((o, i) => `<button data-i="${i}"><b>${i + 1}</b>${esc(o.say)}</button>`).join(''); TK.sel = 0; TK.choice = -1;
      const paint = () => c.querySelectorAll('button').forEach((b, i) => b.classList.toggle('sel', i === TK.sel)); paint(); TK.paint = paint;
      c.querySelectorAll('button').forEach(b => { b.onclick = () => { TK.choice = +b.dataset.i; }; b.onmouseenter = () => { TK.sel = +b.dataset.i; paint(); }; });
      try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
      await until(() => TK.choice >= 0); const o = s.choices[TK.choice]; TK.paint = null; c.innerHTML = ''; RUN.flags[o.set] = true; QS.active.flags = RUN.flags; save();
      await say('miko', o.say, col);
      if (window.__mikoLock) try { window.__mikoLock(); } catch (e) {}
      return o.next || null; }/* (2026-12-13, quests round 2: a choice can jump to a step label) */
  } finally { TK.on = false; TK.choice = null; talkEl.classList.remove('on', 'ready'); lockMiko(false); for (const id of used) if (id !== q.npc) setMode(id, 'home'); setMode(q.npc, 'follow'); }
}

// ---------------------------------------------------------------- cinematics: the bars, a camera that holds or dollies, lines under it
const CN = { on: false, at: null, from: null, to: null, mv: null, t: 0, dur: 1, fov: 0, gy: 0 };
const _p = new THREE.Vector3(), _l = new THREE.Vector3();
function cineCam(c, dt) { CN.t += dt; const u = clamp(CN.t / CN.dur, 0, 1), e = u * u * (3 - 2 * u), [ax, az] = CN.at, g = CN.gy;
  const fr = CN.mv ? [0, 1, 2].map(i => CN.mv.from[i] + (CN.mv.to[i] - CN.mv.from[i]) * e) : CN.from;
  _p.set(ax + fr[0], g + fr[1] + 0.02 * Math.sin(CN.t * 0.7), az + fr[2]); _p.y = Math.max(_p.y, heightAt(_p.x, _p.z) + 0.25);
  _l.set(ax + CN.to[0], g + CN.to[1], az + CN.to[2]); shotClear(dt); c.position.copy(_p); c.lookAt(_l); if (CN.fov) { c.fov = CN.fov; c.updateProjectionMatrix(); } }
/* (2026-12-13, quests play pass: never inside a wall. From the subject out to the camera: the building footprints on the ground mask
   (a low shot stops short of the first one it meets after open ground), then camcol's rays. In at once, out slowly) */
function shotClear(dt) { const dx = _p.x - _l.x, dy = _p.y - _l.y, dz = _p.z - _l.z, L = Math.hypot(dx, dy, dz); if (L < 0.5) return; let t = L;
  const hz = Math.hypot(dx, dz); if (hz > 0.5 && _p.y - heightAt(_p.x, _p.z) < 22) { let out = false; for (let k = 0.5; k < hz; k += 0.5) { const b = maskAt(_l.x + dx / hz * k, _l.z + dz / hz * k) === M.BLD; if (!b) out = true; else if (out) { t = Math.min(t, Math.max(0.8, (k - 0.8)) * L / hz); break; } } }
  if (maskAt(_l.x, _l.z) !== M.BLD) try { t = Math.min(t, camClear(_l.x, _l.y, _l.z, dx / L, dy / L, dz / L, L) - 0.3); } catch (e) {}
  t = Math.max(0.8, t); CN.clip = CN.clip == null || t < CN.clip ? t : Math.min(t, CN.clip + dt * 2); const u = Math.min(L, CN.clip) / L;
  _p.set(_l.x + dx * u, _l.y + dy * u, _l.z + dz * u); _p.y = Math.max(_p.y, heightAt(_p.x, _p.z) + 0.25); }
async function cine(s, q, first) { let at = s.at ? s.at.slice() : spot({ p: s.p || [0, 0] }, q); const f = friend(q.npc);
  if (first && f) at = [f.x, f.z];/* (the opening shot finds the friend where it stopped her) */
  else if (f && Math.hypot(f.x - at[0], f.z - at[1]) > 14) place(q.npc, at[0] + (s.up ? 0.9 : 1.2), at[1] + (s.up ? 0.6 : 1.2), s.up);
  CN.clip = null; Object.assign(CN, { on: true, at, from: s.from, to: s.to, mv: s.move || null, t: 0, dur: s.dur || 3, fov: s.fov || 0, gy: s.up || heightAt(at[0], at[1]) });
  try { camColAt(at[0], CN.gy + 1.5, at[1]); } catch (e) {} lockMiko(true); S.cine = true; S.camOut = cineCam; document.body.classList.add('qcine'); if (s.lb !== false) barsEl.classList.add('on');
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  const sub = barsEl.querySelector('#qsub'); let len = s.dur || 3;
  try { if (s.lines) { for (const [who, text, delay] of s.lines) { await sleep((delay || 0) / 1000); live(); const nm = nameOf(who); const tx = plain(text); sub.innerHTML = (nm ? `<b>${esc(nm)}</b>` : '') + esc(tx); sub.style.opacity = 1; await sleep(Math.max(2.4, tx.length * 0.08 + 0.8)); sub.style.opacity = 0; await sleep(0.3); } }
    await until(() => CN.t >= len); live();
  } finally { sub.style.opacity = 0; CN.on = false; if (S.camOut === cineCam) S.camOut = null; S.cine = false; S.camSnap = true; barsEl.classList.remove('on'); document.body.classList.remove('qcine'); lockMiko(false); if (CN.fov) { camera.fov = 62; camera.updateProjectionMatrix(); }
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
  trackEl.querySelector('.o').innerHTML = o; trackEl.querySelector('.n').textContent = n; }
async function card(top, main, col, s = 4.2) { cardEl.style.setProperty('--qc', col); cardEl.querySelector('.k').textContent = top; cardEl.querySelector('.m').textContent = main; cardEl.classList.add('on'); await sleep(s); cardEl.classList.remove('on'); await sleep(1.2); }
async function gift(id, q) { const nm = (ITEMS[id] || {}).name || id; try { invGive(id === 'smiphone' ? 'phone' : id, true); }/* (the bag knows the Smiphone as 'phone') */ catch (e) { console.warn('[quests] give', id, e); }
  giftEl.style.setProperty('--qc', TYPE_COL[q.type]); giftEl.querySelector('.m').textContent = nm; giftEl.classList.add('on'); sfx('unlock'); await sleep(3.2); giftEl.classList.remove('on'); }

// ---------------------------------------------------------------- the runner
async function steps(list, q, top) { if (top) for (const s of list.slice(0, QS.active.i || 0)) if (s.set) await play(s, q);/* (picked up again after a reload: what stood there stands again) */
  for (let i = top ? (QS.active.i || 0) : 0; i < list.length; i++) { live(); const s = list[i]; if (top) { QS.active.i = i; save(); }
    switch (s.t) {
      case 'talk': { const nx = await talk(s, q); if (nx) { const j = list.findIndex(o => o.label === nx); if (j >= 0) { i = j - 1; continue; } } break; }
      case 'goto': await go(s, q); break;
      case 'sneak': await sneak(s, q); break;
      case 'find': await find(s, q); break;
      case 'play': await play(s, q); break;
      case 'wait': if (s.line) toastLine(s.line); setMode(q.npc, 'face'); await sleep(s.s || 3); break;
      case 'cine': await cine(s, q, top && i === 0); break;
      case 'give': await gift(s.item, q); break;
      case 'if': await steps(RUN.flags[s.flag] ? s.then || [] : s.else || [], q, false); break;
      case 'ending': RUN.ending = s.ending; RUN.card = s.card; break;
      case 'end': if (s.ending) RUN.ending = s.ending; if (s.card) RUN.card = s.card; return true;
    } } return true; }
async function runQuest(q) { if (RUN) return; RUN = { q, alive: true, flags: (QS.active && QS.active.flags) || {}, obj: null, find: null, line: '', kept: [] };
  if (!QS.active || QS.active.id !== q.id) QS.active = { id: q.id, i: 0, flags: RUN.flags }; QS.met[q.npc] = true; save(); paintTrack();
  if (OFFER.k) { OFFER.k = ''; const o = NV.NAV.obj; if (o && o.label === OFFER.label) NV.clearObjective(); }
  const f = friend(q.npc); if (f && distMiko(f) > 20) { const b = behind(4); place(q.npc, b[0], b[1]); }
  try { if (!q.auto && !QS.active.i && Math.hypot(dog.pos.x - q.start[0], dog.pos.z - q.start[1]) > 25) await go({ p: [0, 0], r: 9, mode: 'lead', label: q.goal }, q);/* (begun far from its start: the friend takes her there first) */
    await steps(q.beats, q, true); QS.done[q.id] = RUN.ending || 'one'; delete QS.offered[q.id]; QS.active = null; save(); clearObj(); RUN.q = null; paintTrack();
    await card((npcById(q.npc) || {}).name || '', RUN.card || q.title, TYPE_COL[q.type]);
  } catch (e) { if (e instanceof Fail) { QS.failed[q.id] = true; QS.active = null; save(); clearObj(); RUN.q = null; paintTrack(); await card(q.title, 'Not this time', '#8a8a94', 3.2).catch(() => {}); }
    else if (!(e instanceof Abort)) console.error('[quests]', e); }
  finally { for (const K of RUN.kept || []) K.done(); setMode(q.npc, 'home'); RUN = null; paintTrack(); } }
function abort() { if (!RUN) return; RUN.alive = false; for (const w of WAITS.splice(0)) w.res(); clearObj(); }

// ---------------------------------------------------------------- an activity (questplay.js): what it may touch of the quest
async function play(s, q) { if (s.npcAt) { const [x, z] = at(q, s.npcAt); setMode(q.npc, 'wait', { tgt: [x, z] }); } else setMode(q.npc, 'follow');
  const ctx = { q, col: TYPE_COL[q.type], until, sleep, live, kept: RUN.kept, friend, setMode, place, toast: toastLine, route: (a, b, c, d) => NV.walkRoute(a, b, c, d),
    goal: (t, k, n) => { if (!RUN) return; RUN.line = t || ''; RUN.count = n ? k + ' / ' + n : ''; paintTrack(); }, obj: (x, z, label) => objective(x, z, label), clearObj,
    hop: id => hop(id || q.npc), dive: () => hop(q.npc) };
  await playStep(s, ctx); live(); sfx('chime'); }

// ---------------------------------------------------------------- offered: talked to, its start on the maps, begun on arriving there
const OFFER = { k: '', label: '' };
/* the one the objective points at: the last offered (when no quest runs) */
function offerNow() { let best = null, bn = -1; for (const q of QUESTS) { const n = QS.offered[q.id]; if (n && !isDone(q.id) && n > bn) { bn = n; best = q; } } return best; }
async function offerQuest(q) { if (RUN) return; RUN = { q, alive: true, flags: {}, obj: null, find: null, line: '', offer: true, kept: [] };
  try { await talk({ lines: q.offer || [] }, q); QS.offered[q.id] = Date.now(); QS.met[q.npc] = true; save(); sfx('chime'); toastLine('On your map'); }
  catch (e) { if (!(e instanceof Abort)) console.error('[quests] offer', e); }
  finally { RUN = null; setMode(q.npc, 'home'); paintTrack(); } }
function tickOffers() { if (RUN || S.indoor) return; const cur = offerNow();
  for (const q of QUESTS) { if (!QS.offered[q.id] || isDone(q.id)) continue; const f = friend(q.npc), [sx, sz] = q.start;
    if (f) { if (Math.hypot(f.x - sx, f.z - sz) > 6 && !onScreen(f) && distMiko(f) > 20) place(q.npc, sx + 1.5, sz + 1.5); if (f.mode !== 'wait') setMode(q.npc, 'wait', { tgt: [sx + 1.2, sz + 1.2] }); }
    if (canCall() && near(sx, sz, q.r || 9)) { runQuest(q); return; } }
  const k = cur ? cur.id : ''; if (k !== OFFER.k) { const o = NV.NAV.obj; if (OFFER.k && o && o.label === OFFER.label) NV.clearObjective(); OFFER.k = k; OFFER.label = cur ? cur.goal : ''; if (cur) try { NV.setObjective({ x: cur.start[0], z: cur.start[1], label: cur.goal }); } catch (e) {} paintTrack(); }
  else if (cur && !NV.NAV.obj) try { NV.setObjective({ x: cur.start[0], z: cur.start[1], label: cur.goal }); } catch (e) {} }

// ---------------------------------------------------------------- the calls: each friend's own way of saying hey
const CALL = { f: null, q: null, t: 0, i: 0, cool: {}, nearT: 0 };
/* dev: every quest done, layered over the save (main.js dev panel, 'all quests done'): never written to it */
const isDone = id => QS.done[id] || (window.__mikoDev && window.__mikoDev.quests ? 'one' : undefined);
const questOf = npcId => QUESTS.find(q => q.npc === npcId && !isDone(q.id) && !QS.failed[q.id] && !QS.offered[q.id]);
function canCall() { return !RUN && !S.indoor && !S.cine && !S.dream && !S.dreamOn && !S.fly && !S.mikoFly && !dog.ride && document.body.classList.contains('playing'); }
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
addEventListener('keydown', e => { if (e.repeat && e.code !== 'ArrowUp' && e.code !== 'ArrowDown') return; let used = false;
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
  for (const q of QUESTS) { if (RUN && RUN.q === q) continue; if (isDone(q.id)) out.push({ q, x: q.start[0], z: q.start[1], kind: 'done' }); else if (QS.offered[q.id]) out.push({ q, x: q.start[0], z: q.start[1], kind: 'offer', main: !RUN && offerNow() === q }); else if (S.dev) out.push({ q, x: q.start[0], z: q.start[1], kind: 'dev' }); }
  return out; }
/* a small paper tag with ink words (the mini map's label for the quest it points at) */
function tag(g, x, y, t, u, r) { MA.inkTag(g, x, y, t, u, r); }/* (2026-12-14, the owner: "restyle the minimap labels in ink too": mapart.js inks it, no box) */
function diamond(g, x, y, s, col, a = 1) { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = '#f3ead8'; g.fillRect(-s - 1.6, -s - 1.6, 2 * s + 3.2, 2 * s + 3.2); g.fillStyle = col; g.fillRect(-s, -s, 2 * s, 2 * s); g.restore(); }
S.questMini = (g, scr, r, u, T) => { for (const m of marks()) { if (m.kind === 'done') continue; const col = TYPE_COL[m.q.type]; let [x, y] = scr(m.x, m.z); const dd = Math.hypot(x - r, y - r), rm = r * 0.8;
    if (m.kind === 'dev') { if (dd < rm) diamond(g, x, y, 3 * u, col, 0.55); continue; }
    if (dd > rm) { const a = Math.atan2(y - r, x - r); x = r + Math.cos(a) * rm; y = r + Math.sin(a) * rm; }
    const p = 1 + 0.12 * Math.sin(T * 3); g.save(); g.globalAlpha = 0.35 * (0.5 + 0.5 * Math.sin(T * 3)); g.strokeStyle = col; g.lineWidth = 2 * u; g.beginPath(); g.arc(x, y, 9 * u * (1.2 + 0.3 * Math.sin(T * 3)), 0, Math.PI * 2); g.stroke(); g.restore(); diamond(g, x, y, 4.4 * u * p, col);
    if (m.kind === 'now' && RUN && RUN.obj) tag(g, x, y, RUN.obj.label ? RUN.obj.label.charAt(0).toUpperCase() + RUN.obj.label.slice(1) : '', u, r); else if (m.main) tag(g, x, y, m.q.goal, u, r); } };/* (2026-12-13, the owner: the objective on the mini map with a clear label) */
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
function openCard(q) { if (!q || !mcard) return; cardQ = q; const n = npcById(q.npc), col = TYPE_COL[q.type], now = RUN && RUN.q === q, done = isDone(q.id), failed = QS.failed[q.id];
  const st = now ? (RUN.obj && RUN.obj.label ? 'Now: ' + RUN.obj.label : 'Now') : done ? 'Done' : failed ? 'Not this time' : QS.offered[q.id] ? q.goal : n.name + ' is waiting';
  mcard.style.setProperty('--qc', col);
  { const w = document.getElementById('mapwrap'), m = mcard.offsetParent || document.getElementById('map'); if (w && m) { const wr = w.getBoundingClientRect(), mr = m.getBoundingClientRect(); mcard.style.left = (wr.left - mr.left + 18).toFixed(0) + 'px'; mcard.style.top = (wr.bottom - mr.top - 22).toFixed(0) + 'px'; } }/* (pinned in the map's own lower corner: never over the carnet) */
  mcard.innerHTML = `<button class="x">×</button><h3>${esc(q.title)}</h3><div class="who">${esc(n.name)}, ${esc(n.species)}</div><div class="story">${esc(q.hook || '')}</div><div class="st">${esc(st)}</div>${done ? `<div class="story">${esc(n.story)}</div>` : ''}${now && RUN.obj ? '<button class="go">Route</button>' : ''}`;
  mcard.querySelector('.x').onclick = closeCard; const g = mcard.querySelector('.go'); if (g) g.onclick = () => { try { NV.setObjective({ x: RUN.obj.x, z: RUN.obj.z, label: RUN.obj.label }); } catch (e) {} closeCard(); };
  mcard.classList.remove('on'); void mcard.offsetWidth; mcard.classList.add('on'); try { sfx('rustle'); } catch (e) {} }
function closeCard() { cardQ = null; mcard && mcard.classList.remove('on'); }
addEventListener('keydown', e => { if (e.code === 'Escape' && cardQ) { closeCard(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);

// ---------------------------------------------------------------- the loop (main.js: S.questTick)
let inited = false, resumed = false;
S.questTick = (rdt, dt) => { if (!inited) { inited = true; initFriends(); }
  for (let i = WAITS.length - 1; i >= 0; i--) { let ok = false; try { ok = WAITS[i].pred(); } catch (e) { console.error('[quests] step', e); ok = true; } if (ok) WAITS.splice(i, 1)[0].res(); }
  if (!resumed && document.body.classList.contains('playing') && !S.indoor) { resumed = true; if (QS.active) { const q = questById(QS.active.id); if (q) { setTimeout(() => runQuest(q), 1500); } else QS.active = null; } }
  if (RUN && TK.on && RUN.talkTo) { const f = friend(RUN.talkTo); if (f) { const a = Math.atan2(f.x - dog.pos.x, f.z - dog.pos.z); dog.yaw += Math.atan2(Math.sin(a - dog.yaw), Math.cos(a - dog.yaw)) * Math.min(1, rdt * 4); } }
  tickFriends(rdt, S.time); tickCall(rdt); tickOffers(); if (RUN) trackEl.classList.toggle('on', !!RUN.q && !TK.on && !S.indoor); else trackEl.classList.toggle('on', !!offerNow() && !S.indoor && !S.cine); };

window.__mikoQuests = { isDone, QS, QUESTS, FRIENDS, start: id => runQuest(questById(id)), offer: id => offerQuest(questById(id)), abort, reset: id => { abort(); if (id) { delete QS.done[id]; delete QS.failed[id]; delete QS.offered[id]; } else { QS.done = {}; QS.failed = {}; QS.offered = {}; } QS.active = null; save(); }, RUN: () => RUN, CALL, TK, CN, showRoute };
