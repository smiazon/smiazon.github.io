// ============================================================================
//  The HUD's layout, kept in one place. Four corners and one message slot:
//    top left    the chips (carnet, glasses, radio), an achievement under them
//    top right   the mini map, the street plaque under it, the status toast (#mode) under that
//    top centre  names: a district, a landmark, a place found (one at a time: index.html)
//    bottom      ONE line: the opening's line > its key cap > a tip (tips.js) > a prompt (X, T, Enter) > the TV hint > the scent
//  Every module still says what it wants (its .on class or its opacity); this only picks who is seen. The losers fade
//  (opacity, never display), so nothing jumps, and the moment the winner goes the next one in line comes back.
//  On touch the prompts never show: the action button wears the winner's words (touch.js reads window.__hudPrompt).
// ============================================================================
import { Q } from './quality.js';
import './legible.js';/* (2026-12-13, the owner: words readable over a dark scene too) */

const T = !!Q.touch, $ = id => document.getElementById(id), B = document.body;
const op = e => parseFloat(e.style.opacity || 0) > 0.05;
const on = e => e.classList.contains('on');
/* the line, in order; a prompt is anything with a key cap the action button can press */
const LINE = [
  ['obline', on], ['keycap', on], ['gfxhint', on],/* (graphics.js: the one Light suggestion) */ ['tipline', on],/* (2026-12-13, the owner: learn-by-doing tips, tips.js; under a prompt, which sits on top of it) */
  ['obprompt', on, 1], ['rideprompt', op, 1], ['homeprompt', on, 1], ['.mk-prompt', op, 1], ['prompt', op, 1],
  ['tvhint', e => on(e) && !e.classList.contains('rest')], ['scent', op],
];
const shown = e => { const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden'; };/* (a page or panel hid it: it can't hold the slot) */
let last = null;
function pick() {
  const els = []; for (const [sel, want, pr] of LINE) { const list = sel[0] === '.' ? [...document.querySelectorAll(sel)].filter(e => e.id !== 'obprompt' && e.id !== 'rideprompt') : [$(sel)];
    for (const e of list) if (e) { e.classList.add('slotm'); if (pr) e.classList.add('slotp'); els.push([e, want(e) && shown(e), pr]); } }
  const prompt = els.find(([e, w, pr]) => pr && w); window.__hudPrompt = prompt ? prompt[0] : null;
  const win = els.find(([e, w, pr]) => w && !(T && pr));/* (touch: the button says it) */
  const over = win && !win[2] && prompt && !T ? prompt[0] : null;/* (2026-12-06, the owner: a line up and a thing to use, both seen: the prompt sits on top of the line) */
  for (const [e] of els) { e.classList.toggle('slotwin', !!win && e === win[0] || e === over); e.classList.toggle('slotover', e === over); }
  const ov = over ? win[0].offsetHeight + 12 + 'px' : ''; if (B.style.getPropertyValue('--slot-over') !== ov) { if (ov) B.style.setProperty('--slot-over', ov); else B.style.removeProperty('--slot-over'); }
  B.classList.toggle('slotbusy', !!win); if (win && win[0] !== last) last = win[0];
}
/* the slot rides over the glasses case or the radio while one is up (their open size, not their sliding one) */
function lift() {
  let b = 0; for (const id of ['specs', 'radio']) { const e = $(id); if (!e || !e.classList.contains('open')) continue; b = Math.max(b, 22 + e.offsetHeight + (id === 'radio' ? 64 : 16)); }
  for (const id of ['recbar', 'synthkb']) { const e = $(id); if (e && e.classList.contains('on')) b = Math.max(b, innerHeight - e.getBoundingClientRect().top + 12); }/* (2026-12-13, the owner: inventory: over the recorder and the synth) */
  for (const id of ['objective', 'petcard']) { const e = $(id); if (!e || !on(e) || !shown(e)) continue; const t = e.getBoundingClientRect().top; if (t > innerHeight * 0.4) b = Math.max(b, innerHeight - t + 18); }/* (2026-12-06: and over a card low in the middle, never under it; its drawn top, tilt and all, not its offsetTop) */
  const v = b ? b + 'px' : ''; if (B.style.getPropertyValue('--slot-lift') !== v) { if (v) B.style.setProperty('--slot-lift', v); else B.style.removeProperty('--slot-lift'); }
}
const probe = document.createElement('i'); probe.style.cssText = 'position:fixed;top:var(--sa-t);left:0;width:1px;height:1px;visibility:hidden;pointer-events:none'; document.body.appendChild(probe);/* (the top margin as the page resolves it) */
/* the top right stacks down from the map: plaque, then toast, each only if it's showing */
function stack() {
  const top = probe.getBoundingClientRect().top || 22, gap = 10;
  const mm = $('minimap'), st = $('street'), md = $('mode'); if (!md) return;
  let y = top; if (mm && mm.classList.contains('on') && shown(mm) && B.classList.contains('playing')) y += mm.offsetHeight + gap + 2;
  if (st) { st.style.setProperty('top', y + 'px', 'important'); if (on(st) && shown(st) && !B.classList.contains('areaon') && !B.classList.contains('discovering')) y += st.offsetHeight + gap; }/* (where it's going, not where its fade is: the toast never sits under a plaque fading in) */
  md.style.setProperty('top', y + 'px', 'important');
  const hs = $('hudstack'), at = $('achtoast'); if (hs && at) { const r = hs.getBoundingClientRect(), y2 = !B.classList.contains('pausemenu') && r.height > 4 && shown(hs) ? r.bottom + gap : top;/* (over the ESC menu it waits top right) */ at.style.setProperty('top', Math.round(y2) + 'px', 'important'); }
}
export function updateHud() { pick(); lift(); stack(); }
setInterval(updateHud, 90);/* (its own clock: the menus pause the game's frame, not the HUD) */
