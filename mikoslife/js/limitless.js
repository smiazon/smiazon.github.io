// ============================================================================
//  The Limitless Console under the flat's TV (2026-12-25, the owner: "replace the gaming console we have to the new limitless console",
//  "have a retro folder in the console related to miko games"). The console is its own project; data/console/sync.py brings it here as
//  console/, with Miko's old games in its Retro folder. It runs in a frame of its own: across the room the TV shows a copy of its picture,
//  a few times a second; Enter in front of the set and the picture grows out of the TV to the whole window, with the keys and the mouse.
//  Back, on its home row, puts it back in the room. Off the channel or out of the flat, the frame is thrown away with all it held.
//  Leaving (2026-12-26, the owner: "make it simple and seamless"): hold Esc anywhere, in a game too, or the word at the top right, and she is back on
//  her feet in the room; the game waits where it was. In a full screen browser window Esc is held back from the browser while the console is on.
//  Same handles as the old console (tvconsole.js), so home.js drives it the same way.
// ============================================================================
import { achieve } from './progress.js';
/* (2026-12-27, the owner: "play all games in limitless console / win all achievements in limitless console") the console keeps its own record: its Whole Shelf
   trophy is every game started, its last one every other trophy earned. Read now and then while it is on, and as she leaves it */
let recT = 0; function record() { try { const t = (JSON.parse(localStorage.getItem('limitless.console.profile') || '{}').trophies) || {}; if (t['whole-shelf']) achieve('shelf'); if (t.platinum) achieve('limitless'); } catch (e) { /* no record yet */ } }
export function createLimitless(canvas, o) {
  const X = canvas.getContext('2d'), HOST = window.__limitlessHost = { vol: 0, idle: true, off: () => leave() };
  const css = document.createElement('style'); css.textContent = `#limitless{position:fixed;left:0;top:0;border:0;margin:0;padding:0;background:#05070b;opacity:0;pointer-events:none;z-index:-1;transform-origin:0 0}
#limitless.on{opacity:1;pointer-events:auto;z-index:99990}#limitless.go{transition:transform .62s cubic-bezier(.3,.7,.2,1)}
@media (prefers-reduced-motion:reduce){#limitless.go{transition:none}}
#lmexit{position:fixed;right:22px;top:18px;z-index:99992;display:flex;align-items:center;gap:9px;padding:9px 14px 9px 10px;border:0;border-radius:4px 7px 5px 6px;background:rgba(12,12,16,.82);color:#f7f4ec;font:400 16px/1 var(--ek-serif,Georgia,serif);cursor:pointer;opacity:0;pointer-events:none;transform:translateY(-6px);transition:opacity .22s,transform .22s;overflow:hidden}
#lmexit.on{opacity:1;pointer-events:auto;transform:none}#lmexit:hover{background:#000}#lmexit b{font:600 12px/1 var(--ek-sans,Inter,sans-serif);padding:4px 6px 3px;border:1px solid currentColor;border-radius:3px 5px 4px 4px}#lmexit i{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#f2b23a;transform:scaleX(var(--k,0));transform-origin:0 0}`; document.head.appendChild(css);
  const EX = document.createElement('button'), XT = { eat: 0, t0: 0, until: 0, raf: 0 }, HOLD = 600; EX.id = 'lmexit'; EX.type = 'button'; EX.tabIndex = -1; EX.innerHTML = '<b>Esc</b><span>Hold to leave</span><i></i>'; EX.onclick = e => { e.stopPropagation(); leave(); }; document.body.appendChild(EX);
  /* (2026-12-28) with a controller: its Menu button held, as Esc */
  const padMenu = () => { try { return !!level && [...navigator.getGamepads()].some(p => p && p.connected && p.buttons[9] && p.buttons[9].pressed); } catch (e) { return false; } };
  function hold() { XT.raf = 0; const L = inner(), now = performance.now(), gp = padMenu(); if (gp !== !!XT.gp) { XT.gp = gp; XT.t0 = gp ? now : 0; } const cap = document.documentElement.classList.contains('pad') ? 'Menu' : 'Esc'; if (EX.firstChild.textContent !== cap) EX.firstChild.textContent = cap; const k = XT.t0 ? Math.min(1, (now - XT.t0 - 120) / (HOLD - 120)) : 0; EX.style.setProperty('--k', Math.max(0, k).toFixed(3)); if (level && k >= 1) { XT.t0 = 0; leave(); }
    EX.classList.toggle('on', !!level && (k > 0 || now < XT.until || !!L && L.state !== 'game' && L.state !== 'launch')); if (level || k > 0) XT.raf = requestAnimationFrame(hold); }
  /* the console's window and the game's: Esc held in either, the mouse moved in either */
  function ears(w) { try { if (!w || w.__lmears) return; w.__lmears = true; w.addEventListener('keydown', e => { if (e.key === 'Escape' && level && !e.repeat) { XT.t0 = performance.now(); if (!XT.raf) hold(); } }, true); w.addEventListener('keyup', e => { if (e.key === 'Escape') XT.t0 = 0; }, true); w.addEventListener('blur', () => { XT.t0 = 0; });
    w.addEventListener('mousemove', e => { if (level && !w.document.pointerLockElement && (e.movementX || e.movementY)) XT.until = performance.now() + 1800; }, true); w.document.addEventListener('pointerlockchange', () => { if (!w.document.pointerLockElement) XT.until = performance.now() + 3500; }); } catch (e) { /* loading */ } }
  const lock = on => { try { const k = navigator.keyboard; if (k && k.lock) { if (on && document.fullscreenElement) k.lock(['Escape']).catch(() => {}); else k.unlock(); } } catch (e) { /* not here */ } }; document.addEventListener('fullscreenchange', () => { if (level) lock(true); });
  /* the same press, still held, must not open the town's own menu */
  document.documentElement.addEventListener('keydown', e => { if (e.key === 'Escape' && (e.repeat || performance.now() < XT.eat)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  let el = null, level = 0, acc = 1, seen = false, turn = 0; const W = 768, H = 432;
  const inner = () => { try { return el && el.contentWindow && el.contentWindow.LIMITLESS || null; } catch (e) { return null; } };
  function load() { if (el) return; el = document.createElement('iframe'); el.id = 'limitless'; el.title = 'Limitless Console'; el.allow = 'autoplay; fullscreen; gamepad'; el.tabIndex = -1; el.inert = true;/* (closed, it can't take the keys: its own page asks for them each time a screen opens) */ el.style.width = W + 'px'; el.style.height = H + 'px'; el.src = 'console/index.html'; document.body.appendChild(el); seen = false; blank(); }
  /* before its first picture: the dark water and the band's thin light */
  function blank() { const g = X.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#070b14'); g.addColorStop(0.6, '#0b1220'); g.addColorStop(1, '#04060a'); X.fillStyle = g; X.fillRect(0, 0, W, H); X.strokeStyle = '#ffe6c2'; X.lineWidth = 2; X.beginPath(); X.ellipse(W / 2, H * 0.44, 74, 26, 0, 0, 6.2832); X.stroke(); }
  /* the biggest picture on now: a game's, or the console's own */
  function source() { const L = inner(); if (!L) return null; let d = el.contentDocument; try { if (L.game && L.game.contentDocument) d = L.game.contentDocument; } catch (e) { /* loading */ }
    let b = null, a = 0; for (const c of d.querySelectorAll('canvas')) { const r = c.getBoundingClientRect(), s = r.width * r.height; if (s > a && c.width > 8 && getComputedStyle(c).visibility !== 'hidden') { a = s; b = c; } } return b; }
  function copy() { const c = source(); if (!c) return false; const k = Math.max(W / c.width, H / c.height), w = c.width * k, h = c.height * k; try { X.fillStyle = '#05070b'; X.fillRect(0, 0, W, H); X.drawImage(c, (W - w) / 2, (H - h) / 2, w, h); } catch (e) { return false; } return true; }
  const onTv = () => { const r = o.rect(); return `translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px) scale(${(r.w / innerWidth).toFixed(4)},${(r.h / innerHeight).toFixed(4)})`; };
  const fit = () => { if (el && level) { el.style.width = innerWidth + 'px'; el.style.height = innerHeight + 'px'; } }; addEventListener('resize', fit);
  function enter() { const L = inner(); if (!L || level) return !!level; level = 1; document.body.classList.add('conson'); el.inert = false; HOST.idle = false; XT.t0 = 0; XT.until = performance.now() + 4000; lock(true); if (!XT.raf) XT.raf = requestAnimationFrame(hold); const my = ++turn; if (document.pointerLockElement) document.exitPointerLock(); fit(); el.classList.remove('go'); el.style.transform = onTv();
    if (L.state === 'power') L.power(); el.contentWindow.focus(); if (L.state === 'game' && L.game) L.game.contentWindow.focus();
    setTimeout(() => { if (my !== turn) return; el.classList.add('on', 'go'); el.style.transform = 'none'; setTimeout(() => { if (my === turn) document.body.classList.add('tvfull'); }, 660); }, 90); return true; }
  /* back to the room: the picture shrinks into the set, and goes on there */
  /* the keyboard back to the town (2026-12-27, the owner: "my miko is stuck"): a page in a frame keeps the keys even once it is put away, so the game's own picture is given them */
  function giveBack() { try { el.inert = true; el.blur(); } catch (e) { /* gone */ } window.focus(); let c = null, m = 0; for (const q of document.querySelectorAll('canvas')) { const r = q.getBoundingClientRect(), v = r.width * r.height; if (v > m && getComputedStyle(q).visibility !== 'hidden') { m = v; c = q; } } if (c) { if (!c.hasAttribute('tabindex')) c.tabIndex = -1; c.style.outline = 'none'; c.focus({ preventScroll: true }); } }
  function leave(now) { if (!level) return; level = 0; XT.t0 = 0; document.body.classList.remove('conson'); XT.eat = performance.now() + 350; EX.classList.remove('on'); lock(false); const my = ++turn, L = inner(); if (L && L.reset) try { L.reset(); } catch (e) { /* loading */ } else if (L && L.state === 'game') L.pause(); /* (2026-12-27, the owner: hold to leave goes back to the console's own first screen, and Miko walks about at once) */ document.body.classList.remove('tvfull'); giveBack(); const end = () => { if (my !== turn || !el) return; el.classList.remove('on', 'go'); el.style.transform = 'none'; el.style.width = W + 'px'; el.style.height = H + 'px'; HOST.idle = true; acc = 1; };
    copy(); if (now) return end(); record(); if (o.left) o.left(); setTimeout(() => { if (my === turn && el) el.style.transform = onTv(); }, 40); setTimeout(end, 700); }
  return {
    get level() { return level; }, get ext() { return false; }, get playing() { return false; }, get state() { const L = inner(); return L ? L.state : 'off'; }, get frame() { return el; }, HOST,
    resize() {}, set vol(v) { HOST.vol = v; },
    update(dt, focused) { load(); if (!level && document.activeElement === el) giveBack(); if ((recT -= dt) < 0) { recT = 20; if (!level) record(); } if (level) { ears(el.contentWindow); const L = inner(); if (L && L.game) ears(L.game.contentWindow); } if (!focused && level) leave(true); if (level === 1 && document.body.classList.contains('tvfull')) return false; if ((acc += dt) < (focused ? 0.05 : 0.12)) return false; acc = 0; const ok = copy(); if (ok) seen = true; return ok || !seen; },
    key(code, down) { if (level) { el.contentWindow.focus(); return true; } if (down && (code === 'Enter' || code === 'NumpadEnter' || code === 'Space')) return enter(); return false; },
    back() { if (level) { leave(); return true; } return false; },
    sleep() { if (!el) return; if (level) leave(true); el.remove(); el = null; HOST.vol = 0; blank(); },
  };
}
