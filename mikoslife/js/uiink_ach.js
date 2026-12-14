// ============================================================================
//  The achievement in ink (2026-12-14, the owner: "restyle the achievements popup in ink too"). The look only, over progress.js's
//  #achtoast (its timing, its sound, its wait for the menus) and hud.js's place for it (under the top-left stack): by day a paper slip with
//  the pen's wobbling edge, at night white ink on a soft wash (the tracker's switch); the badge drawn in ink, a pen ring drawing itself
//  round it each time; the name in the italic serif, one quiet line under it. It keeps clear of the quest tracker.
// ============================================================================
import { ringSvg, redraw } from './uiink.js';
const BRIGHTQ = 'html:root:is(.skday,[data-skin=pixel],[data-skin=eclipse])';/* (the tracker's switch, uiink.js) */

const Q = 'html:root:root body', DAY = `${BRIGHTQ} body`, INK = '#2a241c';
const EDGE = 'background:var(--mkhA) 0 0/100% 10px no-repeat,var(--mkhB) 0 100%/100% 10px no-repeat,var(--mkvA) 0 0/10px 100% no-repeat,var(--mkvB) 100% 0/10px 100% no-repeat';
const css = document.createElement('style'); css.id = 'uiink-ach'; css.textContent = `
${Q} #achtoast{gap:12px!important;padding:9px 20px 10px 8px!important;background:transparent!important;border:0!important;outline:0!important;box-shadow:none!important;mix-blend-mode:normal!important;isolation:isolate;border-radius:2px!important;color:#f7f4ec!important;max-width:min(330px,calc(100vw - 32px))!important}
${Q} #achtoast::before{content:''!important;position:absolute!important;inset:-14px -30px -14px -12px!important;border:0!important;background:radial-gradient(closest-side,rgba(10,10,14,.55),rgba(10,10,14,.32) 64%,transparent)!important;filter:none!important;z-index:-1!important}
${Q} #achtoast::after{content:'';position:absolute;left:0;top:8px;bottom:8px;border-left:1.4px solid currentColor;border-radius:2px;filter:url(#mkwob) drop-shadow(0 0 1.5px rgba(10,10,14,.6));pointer-events:none}
${Q} #achtoast .ag{position:relative;flex:none;width:52px;height:52px;display:flex;align-items:center;justify-content:center}
${Q} #achtoast .ag canvas{width:36px!important;height:36px!important;filter:grayscale(.55) contrast(1.15) url(#mkwob)!important;animation:none!important}
${Q} #achtoast .ag .ink-ring{position:absolute;left:0;top:0;width:100%;height:100%}
${Q} #achtoast .ag .ink-ring path{animation-delay:.35s}
${Q} #achtoast .k{font:500 10px/1 var(--ek-sans,sans-serif)!important;letter-spacing:.1em!important;text-transform:uppercase;opacity:.75;color:inherit!important}
${Q} #achtoast .n{font:italic 400 19px/1.15 var(--ek-serif,serif)!important;margin-top:4px!important;color:inherit!important;filter:url(#mkink)}
${Q} #achtoast .d{font:400 13px/1.35 var(--ek-serif,serif)!important;margin-top:2px!important;opacity:.85;color:inherit!important}
${Q} #achtoast :is(.k,.n,.d){text-shadow:0 0 3px rgba(10,10,14,.8),0 1px 8px rgba(10,10,14,.5)!important}
${DAY} #achtoast{background:var(--ek-sheet,#efebe2)!important;color:${INK}!important;box-shadow:var(--ek-slip,0 6px 18px rgba(0,0,0,.22))!important;padding-left:10px!important}
${DAY} #achtoast::before{inset:-5px!important;${EDGE};opacity:.75;z-index:1!important}
${DAY} #achtoast::after{display:none}
${DAY} #achtoast :is(.k,.n,.d){text-shadow:none!important;color:${INK}!important}
${DAY} #achtoast .k{color:var(--ek-acc,#b5541f)!important;opacity:1}
@media (prefers-reduced-motion:reduce){${Q} #achtoast .ag .ink-ring path{animation:none;stroke-dashoffset:0}}
`; document.head.appendChild(css);

/* the badge in a little holder with its ring; the ring drawn afresh each time it slides in; clear of the tracker */
let el = null;
function hook() { el = document.getElementById('achtoast'); if (!el) return false; const cv = el.querySelector('canvas'); if (!cv) return false;
  if (!cv.parentElement.classList.contains('ag')) { const g = document.createElement('span'); g.className = 'ag'; cv.before(g); g.appendChild(cv); g.insertAdjacentHTML('beforeend', ringSvg()); }
  new MutationObserver(() => { if (!el.classList.contains('on')) return; const s = el.querySelector('.ag .ink-ring'); if (s) { redraw(s); const p = s.querySelector('path'); if (p) { p.style.animation = 'none'; void p.getBoundingClientRect(); p.style.animation = ''; } } })
    .observe(el, { attributes: true, attributeFilter: ['class'] });
  setInterval(clear, 150); return true; }
function clear() { const t = document.getElementById('qtrack'); if (!el || !t) return; let m = 0;
  if (el.classList.contains('on') && +getComputedStyle(t).opacity > 0.05) { const a = el.getBoundingClientRect(), r = t.getBoundingClientRect(), top = a.top - (parseFloat(el.style.marginTop) || 0);
    if (r.height > 4 && r.left < a.right && r.right > a.left && r.bottom + 10 > top && r.top < top + a.height) m = Math.ceil(r.bottom + 12 - top); }
  const v = m > 0 ? m + 'px' : ''; if (el.style.marginTop !== v) el.style.marginTop = v; }
if (!hook()) { const mo = new MutationObserver(() => { if (hook()) mo.disconnect(); }); mo.observe(document.body, { childList: true }); }
