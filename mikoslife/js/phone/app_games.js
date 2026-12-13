// ============================================================================
//  Games (2026-12-13, the owner: "have little arcade games in the games folder"). A folder: the wallpaper frosted, a bub for each game,
//  floating as the home screen's do. Our two made for the phone, upright (Bub Pop, Roof Hop: game_*.js), then the TV console's own
//  (tvconsole.js, js/tv/g_*.js and the classics) each run alone in the console at the top of the screen, a pad under it (arrows, A for
//  Space, B for Enter) and the keys as on the TV. The console is made when the folder opens and let go when it closes.
// ============================================================================
import { addCSS, esc } from './phone.js';
import { bubField } from './bubs.js';
import { AU } from '../audio.js';
addCSS('sp-games', `
#smiphone .gms .ttl{position:absolute;top:2.2em;left:0;right:0;text-align:center;font-size:1.5em;font-weight:300}
#smiphone .gms .fld{position:absolute;left:0;right:0;top:5em;bottom:2em;touch-action:none}
#smiphone .gms .play{position:absolute;inset:0;background:#0b0b10;z-index:6;display:none}#smiphone .gms .play.on{display:block}
#smiphone .gms .play canvas.g{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none}
#smiphone .gms .play.con canvas.g{top:3.4em;height:auto;aspect-ratio:16/9;image-rendering:auto}
#smiphone .gms .pad{position:absolute;left:0;right:0;bottom:2.4em;height:13em;display:none}#smiphone .gms .play.con .pad{display:block}
#smiphone .gms .dp{position:absolute;left:1.4em;bottom:1em;width:9em;height:9em}
#smiphone .gms .dp button,#smiphone .gms .ab button{position:absolute;border:0;cursor:pointer;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.2),inset 0 .2em .4em rgba(255,255,255,.12);touch-action:none}
#smiphone .gms .dp button{width:3em;height:3em;border-radius:.8em}#smiphone .gms .dp button.on,#smiphone .gms .ab button.on{background:rgba(255,255,255,.3)}
#smiphone .gms .dp [data-k=ArrowUp]{left:3em;top:0}#smiphone .gms .dp [data-k=ArrowDown]{left:3em;bottom:0}#smiphone .gms .dp [data-k=ArrowLeft]{left:0;top:3em}#smiphone .gms .dp [data-k=ArrowRight]{right:0;top:3em}
#smiphone .gms .ab{position:absolute;right:1.4em;bottom:2em;width:8em;height:7em}#smiphone .gms .ab button{width:3.6em;height:3.6em;border-radius:50%;font-size:.9em;color:#fff}
#smiphone .gms .ab [data-k=Space]{right:0;top:0;background:hsla(330,80%,60%,.35)}#smiphone .gms .ab [data-k=Enter]{left:0;bottom:0;background:hsla(200,80%,60%,.3)}
#smiphone .gms .play .x{position:absolute;top:2.4em;left:.6em;z-index:3;color:#fff}
`);
const OWN = [{ id: 'bubpop', name: 'Bub Pop', hue: 300, mod: () => import('./game_bubpop.js'), make: 'bubpop' }, { id: 'roofhop', name: 'Roof Hop', hue: 30, mod: () => import('./game_roofhop.js'), make: 'roofhop' }];
export function app(P, el) {
  el.innerHTML = `<div class="gms"><div class="ttl">Games</div><div class="fld"></div><div class="play"><button class="ib x" type="button">${P.glyph('back')}</button><canvas class="g"></canvas>
    <div class="pad"><div class="dp">${['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].map(k => `<button type="button" data-k="${k}"></button>`).join('')}</div><div class="ab"><button type="button" data-k="Space">A</button><button type="button" data-k="Enter">B</button></div></div></div></div>`;
  const root = el.firstChild, fld = root.querySelector('.fld'), play = root.querySelector('.play'), gc = play.querySelector('canvas.g'); let con = null, ccv = null, G = null, field = null, cur = null, dead = false;
  // the console, for its games' list and covers (and to run them)
  try { ccv = document.createElement('canvas'); ccv.width = 768; ccv.height = 432; } catch (e) { }
  const snd = { get ctx() { return AU.ctx; }, get out() { return AU.on ? AU.sfx : null; }, get noise() { return AU.noise; } };
  const items = OWN.map(g => ({ ...g, own: true }));
  const cover = (e, art) => { try { const k = con.kit.c; k.save(); k.setTransform(1, 0, 0, 1, 0, 0); e.cover(); k.restore(); const g = art.getContext('2d'); g.clearRect(0, 0, 112, 112); g.drawImage(ccv, 20, 0, 56, 56, 0, 0, 112, 112); } catch (err) { } };
  import('../tvconsole.js').then(M => { if (dead) return; con = M.createConsole(ccv, snd, { noTown: true });
    for (const e of con.list) { if (e.id === 'mini') continue; const art = document.createElement('canvas'); art.width = art.height = 112; items.push({ id: e.id, name: e.name, hue: 230, art, e, noLabel: false }); }
    makeField(); const paint = () => { if (!dead) for (const it of items) if (it.e) cover(it.e, it.art); }; paint(); setTimeout(paint, 900); setTimeout(paint, 2600); }).catch(e => { console.warn('smiphone games:', e); makeField(); });
  function makeField() { if (field) field.destroy(); const rows = [], n = items.length; for (let i = 0, r = 0; i < n; r++) { const k = Math.min(r % 2 ? 3 : 4, n - i); rows.push(k); i += k; }
    let i = 0; rows.forEach((k, r) => { for (let j = 0; j < k; j++, i++) { const it = items[i], w = k === 4 ? 0.24 : 0.24; it.at = [0.5 + (j - (k - 1) / 2) * w, (r + 0.6) / (rows.length + 0.4)]; it.k = it.own ? 1 : 0.86; } });
    field = bubField(fld, items, { onOpen: it => start(it), wobble: () => P.SET.wobble, size: 0.78 }); }
  async function start(it) { if (cur) return; seen = false; P.blip('pop'); cur = it; play.classList.add('on'); P.setDark(true);
    if (it.own) { play.classList.remove('con'); const M = await it.mod(); if (cur !== it) return; size(); G = M[it.make](gc, P); }
    else { play.classList.add('con'); size(); const p = con.open(it.id, { intro: false }); if (p && p.catch) p.catch(() => stop()); } }
  function size() { const r = play.getBoundingClientRect(), px = Math.min(2, devicePixelRatio || 1), w = Math.round(play.offsetWidth * px); if (cur && !cur.own) { gc.width = w; gc.height = Math.round(w * 9 / 16); if (con) con.resize(w / 384); } else { gc.width = w; gc.height = Math.round(play.offsetHeight * px); } }
  function stop() { if (!cur) return; if (G) { G.close(); G = null; } if (con && !cur.own) con.sleep(); for (const b of play.querySelectorAll('.on')) b.classList.remove('on'); cur = null; play.classList.remove('on', 'con'); P.setDark(false); gc.width = gc.height = 1; }
  play.querySelector('.x').addEventListener('click', stop);
  // the pad: held while pressed
  play.querySelectorAll('.pad button').forEach(b => { const k = b.dataset.k, on = v => { b.classList.toggle('on', v); if (con && cur && !cur.own) con.key(k, v); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } on(true); }); b.addEventListener('pointerup', () => on(false)); b.addEventListener('pointercancel', () => on(false)); });
  let ex = 0, seen = false;
  return { clear: true,
    tick(dt) { if (!cur) { if (field) field.tick(dt); return; } if (G) { G.tick(dt); return; }
      if (con) { con.update(dt, true); const g = gc.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(ccv, 0, 0, ccv.width, ccv.height, 0, 0, gc.width, gc.height);
        if (!String(con.state).startsWith('game')) { if (seen && (ex += dt) > 0.2) stop(); } else { ex = 0; seen = true; } } },
    key(e) { const k = e.code; if (!cur) return field ? field.key(k) : false; if (k === 'Escape' || k === 'Backspace') return false;
      if (G) { G.key(k, true); return true; } if (con) { con.key(k, true); return true; } return false; },
    keyup(e) { if (G) G.key(e.code, false); else if (con && cur) con.key(e.code, false); },
    back() { if (cur) { stop(); return true; } return false; },
    close() { dead = true; stop(); if (field) field.destroy(); field = null; if (con) { try { con.sleep(); } catch (e) { } con = null; } if (ccv) ccv.width = ccv.height = 1; ccv = null; } };
}
