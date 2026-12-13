// ============================================================================
//  Miko's things: the instant camera (instantcam.js since 2026-12-06: taken from the desk in the flat, O raises it) and the portable telescope earned with 5 places (L: look through it at 5×, scroll to zoom out, mouse to aim).
// ============================================================================
import { S } from './core.js';
import { STATS } from './progress.js';
import { camOwned, camActive, toggleCamera, lower as lowerCam } from './instantcam.js';/* the camera: its own module */
export { toggleCamera };

S.scope = false; S.scopeFov = 62 / 5; S.camPOV = false; S.camFov = 62;
const has = k => (k === 'camera' && camOwned()) || (k === 'telescope' && ((window.__mikoInv && window.__mikoInv.has('telescope')) ||/* (2026-12-13, the owner: inventory) */ STATS.telescope || (window.__mikoDev && window.__mikoDev.places)));
export const itemActive = () => camActive() || S.scope;

// ---------------------------------------------------------------- markup
const sc = document.createElement('div'); sc.id = 'scopeview';
sc.innerHTML = `<div class="ring"></div><div class="ret"><i></i><i></i></div><div class="zoom"></div><div class="tip">scroll zoom &nbsp;·&nbsp; <kbd>C</kbd> close</div>`;
document.body.appendChild(sc);
const chips = document.createElement('div'); chips.id = 'itemchips'; (document.getElementById('hudstack') || document.body).appendChild(chips);/* (in the top-left HUD stack, under the menu / glasses / radio chips) */
const css = document.createElement('style'); css.textContent = `
#scopeview .tip{position:absolute;left:16px;right:16px;bottom:calc(9vh + 16px);text-align:center;font:500 12px var(--mk-sans);color:#fff;letter-spacing:.06em;text-shadow:0 0 3px #000;opacity:.85}
#scopeview{position:fixed;inset:0;pointer-events:none;z-index:25;opacity:0;transition:opacity .35s;background:radial-gradient(circle at 50% 50%,transparent 0,transparent min(38vh,38vw),rgba(0,0,0,.97) calc(min(38vh,38vw) + 2px))}
#scopeview.on{opacity:1}
#scopeview .ring{position:absolute;left:50%;top:50%;width:calc(2 * min(38vh,38vw) + 14px);height:calc(2 * min(38vh,38vw) + 14px);transform:translate(-50%,-50%);border-radius:50%;border:7px solid #8a6a2a;box-shadow:inset 0 0 0 2px #e0c070,0 0 0 2px #3a2a0a,inset 0 0 60px rgba(0,0,0,.6)}
#scopeview .ret i{position:absolute;left:50%;top:50%;background:rgba(255,240,200,.5)}
#scopeview .ret i:nth-child(1){width:28%;height:1px;transform:translate(-50%,-50%)}#scopeview .ret i:nth-child(2){width:1px;height:28%;transform:translate(-50%,-50%)}
#scopeview .zoom{position:absolute;left:50%;top:calc(50% + min(38vh,38vw) - 46px);transform:translateX(-50%);font:600 13px var(--mk-mono);color:#ffe2a0;letter-spacing:.1em}
#itemchips{order:3;display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none}
#itemchips span{font:500 12px/1 var(--mk-sans);color:var(--mk-cream);background:var(--mk-ink);backdrop-filter:var(--mk-blur);-webkit-backdrop-filter:var(--mk-blur);border:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);padding:7px 10px;letter-spacing:.04em;width:max-content}
#itemchips span kbd{margin:0 0 0 2px}
#itemchips span.new{animation:chipnew 1.4s ease-in-out 4}@keyframes chipnew{50%{background:var(--mk-wash);border-color:var(--mk-hair-gold);color:var(--mk-gold)}}
body.nohud #itemchips{visibility:hidden}
`; document.head.appendChild(css);
function paintChips() { chips.innerHTML = ''; }/* (2026-12-13, the owner: inventory: the camera and the telescope are in the bag now, their pockets shown by inventory.js) */
paintChips(); addEventListener('miko-telescope', () => paintChips(true)); addEventListener('miko-camera', () => paintChips(false, true)); /* (a new game takes the camera back to the desk) */

// ---------------------------------------------------------------- the telescope
export function toggleScope(v) { const want = v === undefined ? !S.scope : v; if (want && !has('telescope')) return false; S.scope = want; if (want && camActive()) lowerCam(); sc.classList.toggle('on', S.scope); if (want) S.scopeFov = 62 / 5;/* opens at 5× */ return S.scope; }
setInterval(() => { if (S.scope) sc.querySelector('.zoom').textContent = `× ${(62 / S.scopeFov).toFixed(1)}`; }, 120);

// ---------------------------------------------------------------- input (capture phase: while an item is up, SPACE and clicks belong to it)
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (!document.body.classList.contains('playing') || S.cine || window.__mikoFly || S.menuOpen) return;
  if (e.code === 'KeyL' && S.busy && S.busy()) return;/* (busy at home, home.js: the key is the moment's, e.g. a piano key) */
  if (e.code === 'KeyL' && window.__mikoInv && has('telescope')) { window.__mikoInv.useItem('telescope'); e.stopImmediatePropagation(); return; }/* (2026-12-13, the owner: inventory: the old key goes through the bag's telescope, the balcony rule and all) */
  if (e.code === 'KeyL') { if (!toggleScope() && !has('telescope')) { const m = document.getElementById('mode'); if (m) { m.textContent = '5 places'; m.style.opacity = 1; setTimeout(() => m.style.opacity = 0, 2200); } } e.stopImmediatePropagation(); return; }
  if (e.code === 'KeyC' && S.scope) { toggleScope(false); e.stopImmediatePropagation(); }
}, true);
addEventListener('wheel', e => { if (S.scope) S.scopeFov = Math.max(62 / 5, Math.min(40,/* 5× at most */ S.scopeFov * (1 + e.deltaY * 0.0012))); }, { passive: true });
