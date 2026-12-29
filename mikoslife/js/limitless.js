// ============================================================================
//  The Limitless Console under the flat's TV (2026-12-25, the owner: "replace the gaming console we have to the new limitless console",
//  "have a retro folder in the console related to miko games"). The console is its own project; data/console/sync.py brings it here as
//  console/, with Miko's old games in its Retro folder. It runs in a frame of its own: across the room the TV shows a copy of its picture,
//  a few times a second; Enter in front of the set and the picture grows out of the TV to the whole window, with the keys and the mouse.
//  Off the channel or out of the flat, the frame is thrown away with all it held.
//  On and off (2026-12-29, the owner: "like press enter to turn on. like a default state before it turns on", "hold escape to turn it off and go back to the
//  press enter screen"): off, the TV shows the console's dark water, the band's thin light, its name and "Press Enter to turn on". Enter turns it on. Esc held,
//  anywhere in it, a game too, or the word at the top right, turns it off: the picture goes back into the set and she is still in front of it (home.js: X leaves,
//  C is the set's switch). O is the console's own side menu over a game (console.js); the two never do the same. In a full screen browser window Esc is held back
//  from the browser while the console is on, and till the press that turned it off is let go.
//  Same handles as the old console (tvconsole.js), so home.js drives it the same way.
// ============================================================================
import { achieve } from './progress.js';
/* (2026-12-27, the owner: "play all games in limitless console / win all achievements in limitless console") the console keeps its own record: its Whole Shelf
   trophy is every game started, its last one every other trophy earned. Read now and then while it is on, and as she leaves it */
let recT = 0; function record() { try { const t = (JSON.parse(localStorage.getItem('limitless.console.profile') || '{}').trophies) || {}; if (t['whole-shelf']) achieve('shelf'); if (t.platinum) achieve('limitless'); } catch (e) { /* no record yet */ } }
export function createLimitless(canvas, o) {
  const X = canvas.getContext('2d'), HOST = window.__limitlessHost = { vol: 0, idle: true, off: () => off() }, R = document.documentElement.classList;
  const css = document.createElement('style'); css.textContent = `#limitless{position:fixed;left:0;top:0;border:0;margin:0;padding:0;background:#05070b;opacity:0;pointer-events:none;z-index:-1;transform-origin:0 0}
#limitless.on{opacity:1;pointer-events:auto;z-index:99990}#limitless.go{transition:transform .62s cubic-bezier(.3,.7,.2,1)}
@media (prefers-reduced-motion:reduce){#limitless.go{transition:none}}
#lmtop{position:fixed;right:14px;top:10px;z-index:99992;display:flex;align-items:center;gap:8px;pointer-events:none}
#lmtop button{position:relative;display:flex;align-items:center;gap:7px;padding:6px 10px 6px 9px;border:0;border-radius:4px 7px 5px 6px;background:rgba(12,12,16,.82);color:#f7f4ec;font:400 14px/1 var(--ek-serif,Georgia,serif);white-space:nowrap;cursor:pointer;opacity:0;visibility:hidden;transform:translateY(-6px);transition:opacity .22s,transform .22s,visibility 0s .22s;overflow:hidden}
#lmtop button.on{opacity:1;visibility:visible;pointer-events:auto;transform:none;transition:opacity .22s,transform .22s}#lmtop button:hover{background:#000}
#lmtop #lmmenu{background:rgba(12,12,16,.62);color:rgba(247,244,236,.86)}
#lmtop em{font-style:normal}#lmtop b{font:600 11px/1 var(--ek-sans,Inter,sans-serif);padding:3px 5px 2px;border:1px solid currentColor;border-radius:3px 5px 4px 4px}#lmtop b+b{margin-left:-3px}html.touch #lmexit :is(em,b),html.touch #lmtop #lmmenu{display:none}
#lmexit i{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#f2b23a;transform:scaleX(var(--k,0));transform-origin:0 0}`; document.head.appendChild(css);
  const TOP = document.createElement('div'), HOLD = 600, XT = { eat: 0, t0: 0, until: 0, raf: 0, lost: 0, held: false, was: '' }; TOP.id = 'lmtop'; TOP.innerHTML = '<button id="lmmenu" type="button" tabindex="-1"></button><button id="lmexit" type="button" tabindex="-1"><em>Hold</em><b>Esc</b><span>Turn off</span><i></i></button>'; document.body.appendChild(TOP);
  const [MN, EX] = TOP.children; EX.onclick = e => { e.stopPropagation(); off(); }; MN.onclick = e => { e.stopPropagation(); const L = inner(); if (level && L && L.menu) { L.menu(); el.contentWindow.focus(); if (L.state === 'game' && L.game) L.game.contentWindow.focus(); } };
  /* (2026-12-28) with a controller: its Menu button held, as Esc. (2026-12-29) View and Menu together are the side menu: not a hold */
  const padMenu = () => { try { return !!level && [...navigator.getGamepads()].some(p => p && p.connected && p.buttons[9] && p.buttons[9].pressed && !(p.buttons[8] && p.buttons[8].pressed)); } catch (e) { return false; } };
  function hold() { XT.raf = 0; const L = inner(), now = performance.now(), gp = padMenu(), st = L ? L.state : '', pad = R.contains('pad'); if (gp !== !!XT.gp) { XT.gp = gp; XT.t0 = gp ? now : 0; }
    if (st !== XT.was) { if (st === 'game') XT.until = now + (XT.was === 'guide' ? 2500 : 6000); XT.was = st; }/* (a game starts: the two keys are said, for a while) */
    const cap = pad ? 'Menu' : 'Esc', m = `${pad ? '<b>View</b><b>Menu</b>' : '<b>O</b>'}<span>${st === 'guide' ? 'Close' : pad ? 'Side menu' : 'Menu'}</span>`; if (EX.children[1].textContent !== cap) EX.children[1].textContent = cap; if (MN.dataset.t !== m) { MN.dataset.t = m; MN.innerHTML = m; }
    const k = XT.t0 ? Math.min(1, (now - XT.t0 - 120) / (HOLD - 120)) : 0; EX.style.setProperty('--k', Math.max(0, k).toFixed(3)); if (level && k >= 1) off();
    EX.classList.toggle('on', !!level && (k > 0 || now < XT.until || !!L && st !== 'game' && st !== 'launch')); MN.classList.toggle('on', !!level && (st === 'guide' || st === 'game' && now < XT.until)); if (level || k > 0) XT.raf = requestAnimationFrame(hold); }
  /* Esc held in the console's window, the game's or the town's, the mouse moved in either. (2026-12-29: the hold used to die: the keys going from the game's window to the
     console's counted as letting go, and with the mouse caught the browser keeps the first press for itself, so only its repeats come: they count too now) */
  function esc(e) { if (e.key !== 'Escape' || !level) return; if (e.type === 'keyup') { XT.t0 = 0; return; } if (XT.t0) return; const now = performance.now(); XT.t0 = !e.repeat ? now : now - XT.lost < 1500 ? XT.lost : now - 250; if (!XT.raf) hold(); }
  function ears(w) { try { if (!w || w.__lmears) return; w.__lmears = true; if (el && w === el.contentWindow) { const st = w.document.createElement('style'); st.textContent = '#pop,#trophies.on~#pop{top:max(62px,calc(62*var(--u)))}'; w.document.head.appendChild(st); }/* (its trophy note under the Esc line, not behind it) */ w.addEventListener('keydown', esc, true); w.addEventListener('keyup', esc, true); w.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) XT.t0 = 0; }, 0));
    w.addEventListener('mousemove', e => { if (level && !w.document.pointerLockElement && (e.movementX || e.movementY)) XT.until = Math.max(XT.until, performance.now() + 2600); }, true); w.document.addEventListener('pointerlockchange', () => { if (!w.document.pointerLockElement) { XT.lost = performance.now(); XT.until = Math.max(XT.until, XT.lost + 3500); } }); } catch (e) { /* loading */ } }
  const lock = on => { try { const k = navigator.keyboard; if (k && k.lock) { if (on && document.fullscreenElement) k.lock(['Escape']).catch(() => {}); else k.unlock(); } } catch (e) { /* not here */ } }; document.addEventListener('fullscreenchange', () => { if (level) lock(true); });
  /* the same press, still held, must not open the town's own menu, nor (full screen) the browser's: it is the console's till it is let go */
  const free = () => { if (!XT.held) return; XT.held = false; if (!level) lock(false); };
  document.documentElement.addEventListener('keydown', e => { esc(e); if (e.key === 'Escape' && (e.repeat || performance.now() < XT.eat)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('keyup', e => { esc(e); if (e.key === 'Escape') setTimeout(free, 60); }, true); addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) free(); }, 0));
  let el = null, level = 0, acc = 1, seen = false, turn = 0, want = 0, wordsAt = 0; const W = 768, H = 432;
  const inner = () => { try { return el && el.contentWindow && el.contentWindow.LIMITLESS || null; } catch (e) { return null; } };
  function load() { if (el) return; el = document.createElement('iframe'); el.id = 'limitless'; el.title = 'Limitless Console'; el.allow = 'autoplay; fullscreen; gamepad'; el.tabIndex = -1; el.inert = true;/* (closed, it can't take the keys: its own page asks for them each time a screen opens) */ el.style.width = W + 'px'; el.style.height = H + 'px'; el.src = 'console/index.html'; document.body.appendChild(el); seen = false; blank(); }
  /* before its first picture: the dark water and the band's thin light */
  function blank() { const g = X.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#070b14'); g.addColorStop(0.6, '#0b1220'); g.addColorStop(1, '#04060a'); X.fillStyle = g; X.fillRect(0, 0, W, H); X.strokeStyle = '#ffe6c2'; X.lineWidth = 2; X.beginPath(); X.ellipse(W / 2, H * 0.24, 62, 17, 0, 0, 6.2832); X.stroke(); }
  /* (2026-12-29) off: over that water its name, as it writes it itself (world.js wordmark: round bars, one weight), and how to turn it on, breathing very slowly */
  const MARK = [[], 0]; { const h = 1, r = h * 0.24, P = Math.PI, gap = 0.62; let o = 0; const G = {
    L: q => { q.moveTo(o, 0); q.lineTo(o, h - r); q.arc(o + r, h - r, r, P, P / 2, true); q.lineTo(o + 0.46, h); return 0.46; }, I: q => { q.moveTo(o, 0); q.lineTo(o, h); return 0; },
    M: q => { const a = 0.21; q.moveTo(o, h); q.lineTo(o, a); q.arc(o + a, a, a, P, 2 * P); q.lineTo(o + 2 * a, h); q.moveTo(o + 2 * a, a); q.arc(o + 3 * a, a, a, P, 2 * P); q.lineTo(o + 4 * a, h); return 4 * a; }, T: q => { q.moveTo(o, 0); q.lineTo(o + 0.56, 0); q.moveTo(o + 0.28, 0); q.lineTo(o + 0.28, h); return 0.56; },
    E: q => { const w = 0.48; q.moveTo(o + w, 0); q.lineTo(o + r, 0); q.arc(o + r, r, r, -P / 2, -P, true); q.lineTo(o, h - r); q.arc(o + r, h - r, r, P, P / 2, true); q.lineTo(o + w, h); q.moveTo(o, h / 2); q.lineTo(o + w * 0.86, h / 2); return w; },
    S: q => { const w = 0.54, a = 0.25; q.moveTo(o + w, 0); q.lineTo(o + a, 0); q.arc(o + a, a, a, -P / 2, -1.5 * P, true); q.lineTo(o + w - a, h / 2); q.arc(o + w - a, h - a, a, -P / 2, P / 2); q.lineTo(o, h); return w; } };
    const p = new Path2D(); for (const c of 'LIMITLESS') o += G[c](p) + gap; MARK[0] = p; MARK[1] = o - gap; }
  function words() { const now = performance.now(), k = Math.max(0, Math.min(1, (now - wordsAt) / 900)), br = want ? 0.45 : 0.8 + 0.2 * Math.sin(now / 1000 * 2 * Math.PI / 6.5); X.save(); X.textBaseline = 'alphabetic'; X.lineCap = 'round'; X.lineJoin = 'round';
    X.globalAlpha = k * 0.92; X.save(); const mh = 34; X.translate(W / 2 - MARK[1] * mh / 2, H * 0.6); X.scale(mh, mh); X.lineWidth = 3.4 / mh; X.strokeStyle = '#ffe6c2'; X.stroke(MARK[0]); X.restore();
    const F = 'Optima,Candara,"Segoe UI","Noto Sans",sans-serif', key = R.contains('touch') ? 'Start' : R.contains('pad') ? 'A' : 'Enter', T = 46, y = H * 0.87; X.globalAlpha = k * br; X.fillStyle = X.strokeStyle = '#f2ebdf';
    X.font = `400 ${T}px ${F}`; const a = X.measureText('Press').width, c = X.measureText('to turn on').width; X.font = `600 ${T * 0.74}px ${F}`; const b = X.measureText(key).width, bw = b + 34, g = 17, x0 = (W - a - c - bw - g * 2) / 2;
    X.fillText(key, x0 + a + g + 17, y - 4); X.lineWidth = 3; X.beginPath(); if (X.roundRect) X.roundRect(x0 + a + g, y - 43, bw, 55, 9); else X.rect(x0 + a + g, y - 43, bw, 55); X.stroke(); X.font = `400 ${T}px ${F}`; X.fillText('Press', x0, y); X.fillText('to turn on', x0 + a + bw + g * 2, y); X.restore(); }
  const isOff = () => { const L = inner(); return !L || L.state === 'power'; };
  /* the biggest picture on now: a game's, or the console's own */
  function source() { const L = inner(); if (!L) return null; let d = el.contentDocument; try { if (L.game && L.game.contentDocument) d = L.game.contentDocument; } catch (e) { /* loading */ }
    let b = null, a = 0; for (const c of d.querySelectorAll('canvas')) { const r = c.getBoundingClientRect(), s = r.width * r.height; if (s > a && c.width > 8 && getComputedStyle(c).visibility !== 'hidden') { a = s; b = c; } } return b; }
  function copy(up = 0) { const c = source(); if (!c) return false; const k = Math.max(W / c.width, H / c.height), w = c.width * k, h = c.height * k; try { X.fillStyle = '#05070b'; X.fillRect(0, 0, W, H); X.drawImage(c, (W - w) / 2, (H - h) / 2 - up, w, h);
    if (up) { const y = (H + h) / 2 - up; X.save(); X.beginPath(); X.rect(0, y - 0.5, W, H - y + 1); X.clip(); X.translate(0, 2 * y); X.scale(1, -1); X.drawImage(c, (W - w) / 2, (H - h) / 2 - up, w, h); X.restore(); X.save(); X.globalCompositeOperation = 'lighter'; X.drawImage(canvas, 0, 0); X.globalAlpha = 0.6; X.drawImage(canvas, 0, 0); X.restore();/* (the flat's look drops the darks: three times the light, so the water is still there from the sofa) */ const g = X.createLinearGradient(0, H * 0.5, 0, H * 0.8); g.addColorStop(0, 'rgba(5,7,11,0)'); g.addColorStop(1, 'rgba(5,7,11,.55)'); X.fillStyle = g; X.fillRect(0, H * 0.5, W, H * 0.5); }/* (off: the band of light lifted clear of the words, its water carried on below, a little darker) */ } catch (e) { return false; } return true; }
  const onTv = () => { const r = o.rect(); return `translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px) scale(${(r.w / innerWidth).toFixed(4)},${(r.h / innerHeight).toFixed(4)})`; };
  const fit = () => { if (el && level) { el.style.width = innerWidth + 'px'; el.style.height = innerHeight + 'px'; } }; addEventListener('resize', fit);
  function enter() { const L = inner(); if (level) return true; if (!L || !L.power) { want = performance.now(); return true; }/* (still loading: it comes on by itself when it is there) */ want = 0; level = 1; document.body.classList.add('conson'); el.inert = false; HOST.idle = false; XT.t0 = 0; XT.was = ''; XT.until = performance.now() + 4000; lock(true); if (!XT.raf) XT.raf = requestAnimationFrame(hold); const my = ++turn; if (document.pointerLockElement) document.exitPointerLock(); fit(); el.classList.remove('go'); el.style.transform = onTv();
    if (L.state === 'power') L.power(); el.contentWindow.focus(); if (L.state === 'game' && L.game) L.game.contentWindow.focus();
    setTimeout(() => { if (my !== turn) return; el.classList.add('on', 'go'); el.style.transform = 'none'; setTimeout(() => { if (my === turn) document.body.classList.add('tvfull'); }, 660); }, 90); return true; }
  /* back to the room: the picture shrinks into the set, and goes on there */
  /* the keyboard back to the town (2026-12-27, the owner: "my miko is stuck"): a page in a frame keeps the keys even once it is put away, so the game's own picture is given them */
  function giveBack() { try { el.inert = true; el.blur(); } catch (e) { /* gone */ } window.focus(); let c = null, m = 0; for (const q of document.querySelectorAll('canvas')) { const r = q.getBoundingClientRect(), v = r.width * r.height; if (v > m && getComputedStyle(q).visibility !== 'hidden') { m = v; c = q; } } if (c) { if (!c.hasAttribute('tabindex')) c.tabIndex = -1; c.style.outline = 'none'; c.focus({ preventScroll: true }); } }
  /* (2026-12-29, the owner: "it bugs out sorta and makes me unfocus") turned off: the console puts itself away behind the shrinking picture, the keys are the town's again at once,
     and she stays in front of the set, on the screen that says Press Enter */
  function off(now) { if (!level) return; level = 0; want = 0; XT.t0 = 0; XT.eat = performance.now() + 350; XT.held = true; HOST.idle = true; document.body.classList.remove('conson', 'tvfull'); EX.classList.remove('on'); MN.classList.remove('on'); const my = ++turn, L = inner(); try { if (L) (L.off || L.reset)(); } catch (e) { /* loading */ } giveBack(); setTimeout(free, 1500);
    const end = () => { if (my !== turn || !el) return; el.classList.remove('on', 'go'); el.style.transform = 'none'; el.style.width = W + 'px'; el.style.height = H + 'px'; acc = 1; wordsAt = performance.now(); }; wordsAt = 1e12; acc = 1;
    if (now) return end(); record(); if (o.left) o.left(); setTimeout(() => { if (my === turn && el) el.style.transform = onTv(); }, 40); setTimeout(end, 700); }
  return {
    get level() { return level; }, get ext() { return false; }, get playing() { return false; }, get state() { const L = inner(); return L ? L.state : 'off'; }, get frame() { return el; }, HOST,
    resize() {}, set vol(v) { HOST.vol = v; },
    update(dt, focused) { load(); if (!level && document.activeElement === el) giveBack(); if ((recT -= dt) < 0) { recT = 20; if (!level) record(); } if (level) { ears(el.contentWindow); const L = inner(); if (L && L.game) ears(L.game.contentWindow); } if (!focused) { want = 0; if (level) off(true); } else if (want && !level && inner() && inner().power) enter(); if (level === 1 && document.body.classList.contains('tvfull')) return false;
      const dark = !level && isOff(); if ((acc += dt) < (dark ? (focused ? 0.066 : 0.2) : focused ? 0.05 : 0.12)) return false; acc = 0; if (dark) { if (!copy(H * 0.13)) blank(); words(); seen = true; return true; } const ok = copy(); if (ok) seen = true; return ok || !seen; },
    key(code, down) { if (level) { el.contentWindow.focus(); return true; } if (down && (code === 'Enter' || code === 'NumpadEnter' || code === 'Space')) return enter(); return false; },
    back() { if (level) { off(); return true; } return false; }, isOff: () => !level && isOff(),
    sleep() { if (!el) return; if (level) off(true); want = 0; el.remove(); el = null; HOST.vol = 0; blank(); },
  };
}
