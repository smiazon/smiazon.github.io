// ============================================================================
//  Settings (2026-12-13, the owner: smiphone). The wallpaper, and the bubs' wobble on or off. Kept in miko.phone.
// ============================================================================
import { addCSS, WALLS } from './phone.js';
addCSS('sp-settings', `
#smiphone .stg{background:#efeff4}
#smiphone .stg .grp{background:#fff;box-shadow:0 .5px 0 rgba(0,0,0,.14),0 -.5px 0 rgba(0,0,0,.14)}
#smiphone .stg .walls{display:flex;gap:.7em;padding:.9em 1.1em;overflow-x:auto;scrollbar-width:none}
#smiphone .stg .walls div{flex:none;width:4.2em;height:7.4em;border-radius:.9em;cursor:pointer;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.15);display:flex;align-items:flex-end;justify-content:center;padding-bottom:.4em;color:#fff;font-size:.72em;text-shadow:0 1px 2px rgba(0,0,0,.4)}
#smiphone .stg .walls div.on{box-shadow:0 0 0 .18em #fff,0 0 0 .32em #0a7aff}
#smiphone .stg .ab{text-align:center;opacity:.45;font-size:.8em;padding:2em 0}
`);
export function app(P, el) {
  const f = P.frame(el, 'Settings'); el.classList.add('stg'); let sel = 0;
  f.body.innerHTML = `<div class="sec">Wallpaper</div><div class="grp"><div class="walls">${WALLS.map(([n, bg], i) => `<div data-w="${i}" style="background:${bg}">${n}</div>`).join('')}</div></div>
    <div class="sec">Bubs</div><div class="grp"><div class="row" data-a="wob"><div class="tx"><b>Wobble</b></div><span class="sw"></span></div></div><div class="ab">smiphone</div>`;
  const ws = [...f.body.querySelectorAll('.walls div')], sw = f.body.querySelector('.sw');
  const paint = () => { ws.forEach((w, i) => w.classList.toggle('on', i === P.SET.wall)); sw.classList.toggle('on', !!P.SET.wobble); f.body.querySelector('.row').classList.toggle('f', sel === 1); };
  const setWall = i => { P.SET.wall = (i + WALLS.length) % WALLS.length; P.saveSet(); P.wall(); paint(); P.blip(); };
  const wob = () => { P.SET.wobble = !P.SET.wobble; P.saveSet(); paint(); P.blip(); };
  ws.forEach((w, i) => w.addEventListener('click', () => setWall(i))); f.body.querySelector('[data-a=wob]').addEventListener('click', wob); paint();
  return { key(e) { const k = e.code; if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'KeyW' || k === 'KeyS') { sel = 1 - sel; paint(); return true; }
      if (sel === 0 && (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'KeyA' || k === 'KeyD')) { setWall(P.SET.wall + (k === 'ArrowRight' || k === 'KeyD' ? 1 : -1)); return true; }
      if (sel === 1 && (k === 'Enter' || k === 'Space' || k === 'KeyX')) { wob(); return true; } return false; }, close() { } };
}
