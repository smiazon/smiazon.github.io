// ============================================================================
//  Games (2026-12-13, the owner: "have little arcade games in the games folder"). A folder: the wallpaper frosted, a bub for each game,
//  floating as the home screen's do. All our own, made for the phone, upright, each a minute or less (game_*.js, gamekit.js):
//  Bub Pop, Roof Hop, and (2026-12-14, the owner: "in the smiphone dont have any xbox 360 games ... make more games") Treat Rain,
//  Sniff Trail, Pigeon Dash, Fetch and Sun Nap. The TV console's games stay on the TV (tvconsole.js, the Dogbox 360). A game gets the
//  whole screen: its canvas, its own keys and touches, a best kept in the phone's settings; the back key or button leaves it.
// ============================================================================
import { addCSS } from './phone.js';
import { bubField } from './bubs.js';
addCSS('sp-games', `
#smiphone .gms .ttl{position:absolute;top:2.2em;left:0;right:0;text-align:center;font-size:1.5em;font-weight:300}
#smiphone .gms .fld{position:absolute;left:0;right:0;top:5em;bottom:2em;touch-action:none}
#smiphone .gms .play{position:absolute;inset:0;background:#0b0b10;z-index:6;display:none}#smiphone .gms .play.on{display:block}
#smiphone .gms .play canvas.g{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none}
#smiphone .gms .play .x{position:absolute;top:2.4em;left:.6em;z-index:3;color:#fff}
`);
const OWN = [
  { id: 'bubpop', name: 'Bub Pop', hue: 300, mod: () => import('./game_bubpop.js'), make: 'bubpop' },
  { id: 'roofhop', name: 'Roof Hop', hue: 30, mod: () => import('./game_roofhop.js'), make: 'roofhop' },
  { id: 'treats', name: 'Treat Rain', hue: 12, mod: () => import('./game_treats.js'), make: 'treats' },
  { id: 'sniff', name: 'Sniff Trail', hue: 130, mod: () => import('./game_sniff.js'), make: 'sniff' },
  { id: 'pigeons', name: 'Pigeon Dash', hue: 220, mod: () => import('./game_pigeons.js'), make: 'pigeons' },
  { id: 'fetch', name: 'Fetch', hue: 95, mod: () => import('./game_fetch.js'), make: 'fetchgame' },
  { id: 'nap', name: 'Sun Nap', hue: 45, mod: () => import('./game_nap.js'), make: 'nap' },
];
export function app(P, el) {
  el.innerHTML = `<div class="gms"><div class="ttl">Games</div><div class="fld"></div><div class="play"><button class="ib x" type="button" aria-label="Back">${P.glyph('back')}</button><canvas class="g"></canvas></div></div>`;
  const root = el.firstChild, fld = root.querySelector('.fld'), play = root.querySelector('.play'), gc = play.querySelector('canvas.g'); let G = null, field = null, cur = null;
  const items = OWN.map(g => ({ ...g }));
  // the shelf: rows of four and three, staggered
  { const rows = [], n = items.length; for (let i = 0, r = 0; i < n; r++) { const k = Math.min(r % 2 ? 3 : 4, n - i); rows.push(k); i += k; }
    let i = 0; rows.forEach((k, r) => { for (let j = 0; j < k; j++, i++) { const it = items[i]; it.at = [0.5 + (j - (k - 1) / 2) * 0.24, 0.46 + (r - (rows.length - 1) / 2) * 0.26]; it.k = 1; } });
    field = bubField(fld, items, { onOpen: it => start(it), wobble: () => P.SET.wobble, size: 0.78 }); }
  async function start(it) { if (cur) return; P.blip('pop'); cur = it; play.classList.add('on'); P.setDark(true); let M; try { M = await it.mod(); } catch (e) { console.warn('smiphone games:', e); stop(); return; }
    if (cur !== it) return; size(); G = M[it.make](gc, P); }
  function size() { const px = Math.min(2, devicePixelRatio || 1); gc.width = Math.round(play.offsetWidth * px); gc.height = Math.round(play.offsetHeight * px); }
  function stop() { if (!cur) return; if (G) { G.close(); G = null; } cur = null; play.classList.remove('on'); P.setDark(false); gc.width = gc.height = 1; }
  play.querySelector('.x').addEventListener('click', stop);
  return { clear: true,
    tick(dt) { if (!cur) { if (field) field.tick(dt); return; } if (G) G.tick(dt); },
    key(e) { const k = e.code; if (!cur) return field ? field.key(k) : false; if (k === 'Escape' || k === 'Backspace') return false; if (G) { G.key(k, true); return true; } return false; },
    keyup(e) { if (G) G.key(e.code, false); },
    back() { if (cur) { stop(); return true; } return false; },
    close() { stop(); if (field) field.destroy(); field = null; } };
}
