// ============================================================================
//  The secret ask (2026-12-13, the owner: "if you bark at mark or emily you get a secret action where if you hold g, you can either go for a
//  walk or ask mark or emily to give you a treat"). After a bark near one of them (homelife.js sees it), a small slip a few seconds: G hold.
//  Held, the slip opens on the two: A Walk, Treat D (A or D, the arrows too, picks; Treat first), let go of G and it's asked.
//  While it's up G is the ask's alone (S.keyGate, first of every key handler: no tool, no sleep). Also here: the fast forward mark (two small
//  arrows by the skip ring) while G is held through a walk or a treat.
// ============================================================================
import { S } from './core.js';

const B = document.body.classList;
export const BK = { on: false, t: 0, who: '', open: false, sel: 1, down: false, hold: 0, cb: null, gate: null, prev: null };
export const FF = { held: false, want: null, k: 3 };/* want(): is there something timed to hurry (a treat going on) */
const OPEN_T = 0.3, LIFE = 5;

{ const st = document.createElement('style'); st.textContent = `#barkpr .o{opacity:.42;margin:0 .55em;transition:opacity .15s}#barkpr .o.on{opacity:1;text-decoration:underline;text-underline-offset:4px}
#ffmark{position:fixed;right:calc(max(4vw,22px) + 44px);bottom:max(4vh,22px);z-index:47;height:34px;display:flex;align-items:center;pointer-events:none;opacity:0;transition:opacity .2s}
#ffmark.on{opacity:.9}#ffmark svg{height:16px;width:26px;fill:#f7f4ec;filter:drop-shadow(0 1px 4px rgba(10,10,14,.6))}`; document.head.appendChild(st); }
const pr = document.createElement('div'); pr.className = 'mk-prompt'; pr.id = 'barkpr'; pr.style.opacity = 0; document.body.appendChild(pr);
const ffEl = document.createElement('div'); ffEl.id = 'ffmark'; ffEl.setAttribute('aria-hidden', 'true'); ffEl.innerHTML = '<svg viewBox="0 0 26 16"><path d="M1 1l11 7-11 7zM13 1l11 7-11 7z"/></svg>'; document.body.appendChild(ffEl);
export function ffMark(on) { ffEl.classList.toggle('on', !!on); }

function paint() { pr.innerHTML = BK.open ? `<b>A</b><span class="o${BK.sel === 0 ? ' on' : ''}">Walk</span><span class="o${BK.sel === 1 ? ' on' : ''}">Treat</span><b>D</b>` : '<b>G</b>hold'; }
const LEFT = new Set(['KeyA', 'ArrowLeft']), RIGHT = new Set(['KeyD', 'ArrowRight']);
/* the gate: G (and while it's open A, D and the arrows) are the ask's; a held G hurries a treat; anything else on to whoever had the gate before */
function gate(e) {
  if (S.menuOpen || B.contains('pausemenu')) return BK.prev ? BK.prev(e) : false;
  if (e.code === 'KeyG') { if (BK.on) { if (!e.repeat && !BK.down) { BK.down = true; BK.hold = 0; } return true; }
    if (FF.want && FF.want()) { FF.held = true; return true; } }
  if (BK.on && BK.open && (LEFT.has(e.code) || RIGHT.has(e.code))) { BK.sel = LEFT.has(e.code) ? 0 : 1; paint(); return true; }
  return BK.prev ? BK.prev(e) : false; }
function gateOn() { if (S.keyGate === gate) return; BK.prev = S.keyGate || null; S.keyGate = gate; }
function gateOff() { if (S.keyGate === gate) S.keyGate = BK.prev || null; BK.prev = null; }
addEventListener('keyup', e => { if (e.code !== 'KeyG') return; let ate = false;
  if (FF.held) { FF.held = false; ate = true; }
  if (BK.down) { BK.down = false; ate = true; if (BK.open) { const c = BK.cb, w = BK.who, k = BK.sel ? 'treat' : 'walk'; close(); if (c) try { c(k, w); } catch (err) { console.warn('[homebark]', err); } } }
  if (ate) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
addEventListener('blur', () => { FF.held = false; BK.down = false; });

/* a bark near one of them: the slip, LIFE seconds (again from the top on another bark) */
export function offer(who, cb) { if (BK.open) return; Object.assign(BK, { on: true, t: 0, who, cb, sel: 1, down: false, hold: 0 }); paint(); pr.style.opacity = 0.92; gateOn(); }
export function close() { BK.on = BK.open = BK.down = false; BK.cb = null; pr.style.opacity = 0; if (!FF.want || !FF.want()) gateOff(); }
/* every frame (homelife.js): the hold, the slip's life; ok false (out, a scene, the walk) closes it */
export function barkStep(dt, ok) {
  if (FF.want && FF.want()) gateOn(); else { FF.held = false; if (!BK.on) gateOff(); }
  if (!BK.on) return; if (!ok) { close(); return; }
  if (BK.down) { BK.hold += dt; if (!BK.open && BK.hold > OPEN_T) { BK.open = true; paint(); } }
  else { BK.t += dt; if (BK.t > LIFE) close(); } }
