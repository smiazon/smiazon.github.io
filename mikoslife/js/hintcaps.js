/* The flat's hints (2026-12-26, the owner: "sometimes i see like (e)nter and its confusing, fix it across all actions and make it clear"). A hint is written
   'enter play · ← → channel · c leave'; every key in it becomes a key cap, whole, and its verb stands beside it. (Before, a style boxed the first letter only.) */
const NAMES = { enter: 'Enter', space: 'Space', esc: 'Esc', tab: 'Tab', shift: 'Shift', arrows: '← ↑ ↓ →', click: 'Click' }, KEY = /^([a-z0-9;`]|[←→↑↓⇧]+|enter|space|esc|tab|shift|arrows|click)$/i;
export function hintHtml(raw) { return raw.split(' · ').map(p => { const w = p.trim().split(/\s+/), k = []; while (w.length && KEY.test(w[0]) && (w.length > 1 || !k.length)) k.push(w.shift());
  return `<span class="hk">${k.map(c => `<b>${NAMES[c.toLowerCase()] || c.toUpperCase()}</b>`).join('')}${w.join(' ')}</span>`; }).join(''); }
export function setHint(el, raw) { if (el.dataset.raw === raw) return false; el.dataset.raw = raw; el.innerHTML = raw ? hintHtml(raw) : ''; return true; }
