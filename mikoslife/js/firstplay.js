// ============================================================================
//  The first play, slowly (2026-12-13, the owner: "during the first time playing, make the user see the tutorial on how to play slowly,
//  dont throw all these different buttons and ui things to him, not even snapping on a thing to look at it, only until it shows you to
//  do this"). A new game (or a save still in the opening with no tips kept) starts with the picture, moving and the camera; every other
//  bit of the HUD waits for its moment, and comes with one short line (tips.js, one at a time, a pause between two):
//    look     the camera: after her first steps, if the mouse (a drag, the pad's right stick) hasn't turned it yet
//    X        the note on the fridge: the only thing offered until it's read (its own prompt says X); the opening's pickups as before
//    things   every other thing to use, the paper corners round it, the gaze rising to things up high, the prompts in town: once the
//             opening is done and something is in reach
//    map      the map, the mini map, the street's plaque, the places counter: out in town a little while
//    sniff    the opening's last line says it; else a line of its own outdoors
//    bark     out in town, a while after the map
//    bag      the first thing in it besides the radio
//    tools    the two hands (the slots at the foot): a while after the bag
//    sleep    the bed's own prompt, the first time she's curled in bed
//  A key pressed before its line: known, no line, the HUD bit shows. Returning players (a save past the opening, or tips kept) never
//  see any of it. State: miko.tips.v1 (tips.js: s shown, l learned, n.fp 1 running / 2 done; New game clears it).
// ============================================================================
import { S } from './core.js';
import { ST, tip, learn, seen, tipsOn, setN, mark } from './tips.js';
import { onWipe } from './save.js';
import { introOn, introLets } from './onboard.js';

const B = () => document.body.classList, $ = id => document.getElementById(id);
const GAP = 9000;/* (ms between the end of one first-play line and the next) */
// ---------------------------------------------------------------- hidden until introduced (visibility, so hud.js's slot never counts them)
const css = document.createElement('style'); css.textContent = `
body.fp:not(.fp-things) :is(#prompt,#rideprompt,.mk-prompt:not(#obprompt):not(#ctlhint):not(#homeprompt)){visibility:hidden!important}/* (in the flat the choice itself holds them back: flatact.js asks fpAllow) */
body.fp:not(.fp-map) :is(#minimap,#street,#carnetchip){visibility:hidden!important}
body.fp:not(.fp-tools) :is(#invhot,#itemchips){visibility:hidden!important}
body.fp:not(.fp-sleep):not(.dreaming) #sleepprompt{visibility:hidden!important}`;
document.head.appendChild(css);

// ---------------------------------------------------------------- the steps: id, its body class, the line (or none: its own prompt says it), when it's useful
const outT = () => FP.out, inv = () => { try { return window.__mikoInv.list().filter(i => i.id !== 'radio').length; } catch (e) { return 0; } };
const STEPS = [
  { id: 'fp-look', line: 'Move the mouse to look around', touch: 'Drag to look around', op: true, when: () => FP.walked > 1.5 && FP.walkT > 2.5 },
  { id: 'fp-things', cls: 'fp-things', line: 'Walk up to things. {use} to use them', when: () => introLets() && performance.now() - FP.want < 1500 },/* (2026-12-14, the owner: the opening opens it itself once the radio is picked up, onboard.js go) */
  { id: 'fp-map', cls: 'fp-map', line: '{map} for your map', touch: 'Tap Map for your map', when: () => !introOn() && !S.indoor && outT() > 25 },
  { id: 'fp-sniff', line: 'Hold {sniff} to follow the scent', touch: 'Hold Sniff to follow the scent', when: () => !introOn() && !S.indoor && outT() > 40 },
  { id: 'fp-bark', line: '{bark} to bark', touch: 'Tap Bark to bark', when: () => !S.indoor && outT() > 90 && FP.sinceFp > 40000 },
  { id: 'fp-bag', line: '{bag} opens your bag', touch: 'Tap Bag to open it', when: () => inv() > 0 && introLets() },
  { id: 'fp-tools', cls: 'fp-tools', line: '{tool1} and {tool2} hold your things', touch: 'Your things wait at the bottom', when: () => inv() > 0 && seen('fp-bag') && FP.sinceFp > 20000 && introLets() },
  { id: 'fp-sleep', cls: 'fp-sleep', when: () => { const p = $('sleepprompt'); return introLets() && !!(p && p.classList.contains('on')); } },/* (its prompt says G sleep: no line) */
];
/* the code's key (after controls.js) that shows a thing is known */
const KNOW = { KeyM: 'fp-map', KeyF: 'fp-sniff', KeyE: 'fp-bark', F15: 'fp-bag', F13: 'fp-tools', F14: 'fp-tools', KeyG: 'fp-sleep' };

const FP = { on: false, decided: false, walked: 0, walkT: 0, lx: null, lz: 0, look: 0, want: 0, out: 0, lastEnd: 0, sinceFp: 1e9 };
const isOn = () => FP.on && tipsOn();
const known = id => !!ST.l[id] || (ST.s[id] || 0) > 0;
function reveal() { const c = B(); c.toggle('fp', isOn()); for (const s of STEPS) if (s.cls) c.toggle(s.cls, !isOn() || known(s.id)); }
/* a prompt in town held back: something there to use (the flat's are counted by fpAllow) */
const opq = e => !!e && (e.classList.contains('on') || parseFloat(e.style.opacity || 0) > 0.05);
const townWant = () => opq($('prompt')) || opq($('rideprompt')) || [...document.querySelectorAll('.mk-prompt')].some(e => !/^(obprompt|ctlhint|homeprompt|tipline)$/.test(e.id) && opq(e));
function know(id) { if (!FP.on || ST.l[id]) return; learn(id); reveal(); }
/* a new game: from the start */
onWipe.push(() => { FP.on = true; FP.decided = true; FP.walked = 0; FP.walkT = 0; FP.lx = null; FP.out = 0; FP.look = 0; FP.lastEnd = 0; setN('fp', 1); reveal(); });
/* the first frame of play: a save that's still in the opening with no tips kept is a first play too; anything else is a returning player */
function decide() { FP.decided = true; const n = ST.n.fp; if (n === 1) FP.on = true; else if (n === 2) FP.on = false;
  else { let intro = null; try { intro = localStorage.getItem('miko.intro'); } catch (e) {} const kept = Object.keys(ST.s).length + Object.keys(ST.l).length;
    FP.on = !kept && !!intro && intro !== 'done'; if (FP.on) setN('fp', 1); }
  if (FP.on) { let intro = null; try { intro = localStorage.getItem('miko.intro'); } catch (e) {} if (intro && !['wake', 'note'].includes(intro)) { if (!ST.l['fp-x']) learn('fp-x'); } }/* (a save past the note: X is known) */
  reveal(); }

// ---------------------------------------------------------------- what the player does
addEventListener('keydown', e => { if (!FP.on || !B().contains('playing') || B().contains('menuon') || B().contains('pausemenu')) return; const id = KNOW[e.code]; if (id) know(id); }, true);/* (capture: the game's own handlers eat their keys) *//* (X: the note read, below) */
addEventListener('mousemove', e => { if (!FP.on || !(document.pointerLockElement || e.buttons)) return; FP.look += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); if (FP.look > 160) know('fp-look'); });
addEventListener('touchmove', e => { if (!FP.on) return; const t = e.touches[0]; if (t && t.clientX > innerWidth * 0.45 && ++FP.look > 25) know('fp-look'); }, { passive: true });
addEventListener('miko-note', () => { if (FP.on) know('fp-x'); });

// ---------------------------------------------------------------- every quarter second
let lastT = performance.now();
function step() { const now = performance.now(), dt = Math.min(0.5, (now - lastT) / 1000); lastT = now;
  if (!B().contains('playing')) return; if (!FP.decided) decide(); reveal(); if (!isOn()) return;
  const d = window.__miko && window.__miko.A && window.__miko.A.dog;
  if (d) { if (FP.lx !== null && !S.waking && !S.auto) { const m = Math.hypot(d.pos.x - FP.lx, d.pos.z - FP.lz); if (m < 2) FP.walked += m; } FP.lx = d.pos.x; FP.lz = d.pos.z; if (FP.walked > 1.5) FP.walkT += dt; }
  try { const g = navigator.getGamepads && [...navigator.getGamepads()].find(p => p); if (g && Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.5 && (FP.look += 4) > 160) know('fp-look'); } catch (e) {}
  if (!S.indoor && !introOn()) { FP.out += dt; if (fpGate() && townWant()) FP.want = now; }
  const TP = window.__mikoTips, cur = TP && TP.cur(); if (cur && /^fp-/.test(cur.id)) { FP.lastEnd = now; FP.sinceFp = 0; return; } FP.sinceFp = now - FP.lastEnd;
  if (STEPS.every(s => known(s.id))) { FP.on = false; setN('fp', 2); reveal(); return; }/* (all of it introduced: the HUD is the full one from now on) */
  if (cur || (TP && TP.queue.length) || FP.sinceFp < GAP) return;/* (one at a time, a pause between) */
  for (const s of STEPS) { if (known(s.id)) continue; if (!s.when()) continue;
    if (!s.line) { mark(s.id); FP.lastEnd = now; reveal(); return; }/* (its own prompt says it) */
    tip(s.id, s.line, { touch: s.touch, op: s.op, ttl: 6, ms: 5200, onshow: () => { reveal(); if (s.id === 'fp-map') try { window.__mikoCTL.C.seen.mapk = 1; } catch (e) {} },/* (controls.js's own late M map: said already) */ ok: () => s.when() || s.id === 'fp-things' }); return; } }
setInterval(step, 250);

// ---------------------------------------------------------------- the flat's choice asks (flatact.js): what may be offered yet
export const fpGate = () => isOn() && !known('fp-things');
export function fpAllow(C) { if (!fpGate()) return C; const OB = window.__mikoOB, tv = OB && OB.on && /^(tv|find|case|choose|ack|look|rfind|bag|pocket|radio)$/.test(OB.s)/* (2026-12-29: "watch tv" is asked, so the TV answers) */, o = C.filter(c => (c.k === 'fnote' && !known('fp-x')) || (tv && c.k === 'tv')); FP.noteOk = o.length > 0; if (C.length > o.length) FP.want = performance.now(); return o; }
/* the opening said it itself (onboard.js: the way out names the scent) */
export const fpSaid = id => { if (FP.on && !known(id)) { mark(id); FP.lastEnd = performance.now(); } };
window.__mikoFP = { FP, STEPS, gate: fpGate, allow: fpAllow, said: fpSaid, reveal, decide, known, force: v => { FP.on = !!v; FP.decided = true; reveal(); } };/* (tests: force(true) a first play in memory) */
