// ============================================================================
//  Notes (2026-12-13, the owner: smiphone). A list of notes and a page to write on; kept with the phone's settings (miko.phone).
// ============================================================================
import { addCSS, esc } from './phone.js';
addCSS('sp-notes', `
#smiphone .nts{--acc:#d9a400;background:#fbf8f0}
#smiphone .nts .row b{font-weight:500}
#smiphone .nts textarea{position:absolute;inset:0;width:100%;height:100%;border:0;outline:none;resize:none;padding:1em 1.3em 3em;background:repeating-linear-gradient(#fbf8f0 0 1.95em,rgba(160,130,60,.16) 1.95em 2em);background-attachment:local;line-height:2em;font-size:1em;font-weight:300;color:#2a2620}
`);
const fmt = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
export function app(P, el) {
  if (!P.SET.notes) P.SET.notes = [{ t: Date.now(), s: 'To find\nThe mural by the canal\nWhere the monkeys play music' }];
  const N = P.SET.notes; let cur = -1, sel = 0; el.classList.add('nts');
  const save = () => { for (let i = N.length - 1; i >= 0; i--) if (!N[i].s.trim()) N.splice(i, 1); P.saveSet(); };
  function list() { cur = -1; const f = P.frame(el, 'Notes', { right: P.glyph('plus'), onRight: () => edit(-1), acc: '#d9a400' });
    f.body.innerHTML = N.length ? N.map((n, i) => `<div class="row" data-i="${i}"><div class="tx"><b>${esc(n.s.split('\n')[0] || 'Note')}</b><small>${fmt(n.t)}  ${esc((n.s.split('\n')[1] || '').slice(0, 40))}</small></div></div>`).join('') : '<div class="empty">No notes</div>';
    f.body.querySelectorAll('.row').forEach(r => r.addEventListener('click', () => edit(+r.dataset.i))); mark(); }
  function mark() { el.querySelectorAll('.row').forEach((r, i) => r.classList.toggle('f', i === sel)); }
  function edit(i) { if (i < 0) { N.unshift({ t: Date.now(), s: '' }); i = 0; } cur = i; const n = N[i];
    const f = P.frame(el, '', { right: 'Done', onRight: () => ta.blur(), acc: '#d9a400' }); f.body.innerHTML = '<textarea spellcheck="false"></textarea>';
    const ta = f.body.querySelector('textarea'); ta.value = n.s; ta.addEventListener('input', () => { n.s = ta.value; n.t = Date.now(); }); ta.addEventListener('blur', () => P.saveSet());
    setTimeout(() => { if (cur === i) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }, 420); }
  list();
  return {
    key(e) { if (cur >= 0) { if (e.code === 'Enter') { const ta = el.querySelector('textarea'); if (ta) ta.focus(); return true; } return false; }
      const k = e.code; if (k === 'ArrowDown' || k === 'KeyS') { sel = Math.min(N.length - 1, sel + 1); mark(); return true; } if (k === 'ArrowUp' || k === 'KeyW') { sel = Math.max(0, sel - 1); mark(); return true; }
      if (k === 'Enter' || k === 'Space' || k === 'KeyX') { if (N.length) edit(sel); return true; } if (k === 'KeyN') { edit(-1); return true; } return false; },
    back() { if (cur >= 0) { save(); list(); return true; } return false; },
    close() { save(); } };
}
