// ============================================================================
//  Touch controls (phones and tablets; quality.js Q.touch). Nothing here runs on a desktop with a mouse.
//  Left thumb: a joystick that appears where the thumb lands (a gentle push walks, a full push runs).
//  Anywhere else: drag to turn the camera, pinch to bring it nearer or further.
//  Buttons: the keys of the desktop game, sent as the same key events, so every module answers them as it does now.
//  The action button takes the word of whatever prompt is up (look closer, metro, pay respect...), and sits Miko otherwise.
// ============================================================================
import { Q } from './quality.js';

export const TOUCH = { x: 0, y: 0, mag: 0, run: false, look: [0, 0], on: false };
/* main.js reads the stick each frame (like a gamepad) */
export function readTouch() { if (!TOUCH.on) return null; return { x: TOUCH.x, y: TOUCH.y, run: TOUCH.run || TOUCH.mag > 0.92 }; }

const NAME = { Space: ' ', Escape: 'Escape', Enter: 'Enter', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', Comma: ',', Period: '.', ShiftLeft: 'Shift' };
const keyName = c => NAME[c] || (c.startsWith('Key') ? c.slice(3).toLowerCase() : c.startsWith('Digit') ? c.slice(5) : c);
export function sendKey(code, down = true) { dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: keyName(code), bubbles: true, cancelable: true })); }
export function tapKey(code) { sendKey(code, true); setTimeout(() => sendKey(code, false), 70); }

if (Q.touch) init();

function init() {
  /* no page zoom, scroll, text selection or long-press menu while playing (panels keep their own scrolling) */
  const css = document.createElement('style'); css.id = 'touchcss'; css.textContent = `
html.touch,html.touch body{overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
html.touch *{touch-action:pan-x pan-y}
html.touch canvas,html.touch #tc .zone,html.touch #tc button,html.touch #mapwrap,html.touch #minimap{touch-action:none}
#tc{position:fixed;inset:0;z-index:3;pointer-events:none;display:none;font:600 10px/1 var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.2em;text-transform:uppercase;color:var(--mk-cream,#f4efe6)}
body.tc-play #tc{display:block}
#tc .zone{position:absolute;top:0;bottom:0;pointer-events:auto}
#tc .zl{left:0;width:45%}#tc .zr{right:0;width:55%}
#tc .stick{position:absolute;width:124px;height:124px;margin:-62px 0 0 -62px;border-radius:50%;border:1px solid rgba(232,182,100,.45);background:radial-gradient(circle,rgba(9,12,24,.28),rgba(9,12,24,.12));opacity:0;transition:opacity .2s;pointer-events:none}
#tc .stick.on{opacity:1}
#tc .knob{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(244,239,230,.22);border:1px solid rgba(244,239,230,.55);box-shadow:0 2px 10px rgba(0,0,0,.4)}
#tc .stick.run .knob{background:rgba(232,182,100,.45);border-color:rgba(255,210,122,.9)}
#tc .ghost{position:absolute;left:calc(env(safe-area-inset-left) + 44px);bottom:calc(env(safe-area-inset-bottom) + 44px);width:96px;height:96px;border-radius:50%;border:1px dashed rgba(244,239,230,.22);pointer-events:none;transition:opacity .3s}
#tc.held .ghost{opacity:0}
#tc button{position:absolute;pointer-events:auto;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:0;margin:0;color:var(--mk-cream,#f4efe6);font:inherit;letter-spacing:inherit;text-transform:inherit;
  background:rgba(9,12,24,.5);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);border:1px solid rgba(232,182,100,.42);border-radius:50%;box-shadow:0 2px 12px rgba(0,0,0,.35);transition:background .12s,border-color .12s,opacity .2s}
#tc button.down{background:rgba(232,182,100,.42);border-color:rgba(255,210,122,.95)}
#tc button[hidden]{display:none}
#tc .act{--s:66px}#tc .big{--s:76px}#tc .mid{--s:58px}
#tc .act,#tc .big,#tc .mid{width:var(--s);height:var(--s)}
#tc .b-jump{right:calc(env(safe-area-inset-right) + 22px);bottom:calc(env(safe-area-inset-bottom) + 30px)}
#tc .b-bark{right:calc(env(safe-area-inset-right) + 112px);bottom:calc(env(safe-area-inset-bottom) + 18px)}
#tc .b-sniff{right:calc(env(safe-area-inset-right) + 30px);bottom:calc(env(safe-area-inset-bottom) + 122px)}
#tc .b-run{right:calc(env(safe-area-inset-right) + 186px);bottom:calc(env(safe-area-inset-bottom) + 20px)}
#tc .b-act{right:calc(env(safe-area-inset-right) + 104px);bottom:calc(env(safe-area-inset-bottom) + 100px);width:auto;min-width:66px;max-width:46vw;height:44px;border-radius:22px;padding:0 16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;line-height:44px;border-color:rgba(255,210,122,.8)}
#tc .side{position:absolute;left:calc(env(safe-area-inset-left) + 16px);top:calc(env(safe-area-inset-top) + 64px);display:flex;flex-direction:row;flex-wrap:wrap;max-width:calc(55vw - 32px);gap:8px;pointer-events:none}
#tc .side button,#tc .tvrow button{position:relative;width:auto;min-width:58px;height:44px;border-radius:22px;padding:0 11px;font-size:9px}
#tc .side .mo{display:none}#tc .side.more .mo,#tc .side.hand .mo[data-k=F16],body.ob-glass #tc .side .mo[data-k=KeyI],body.ob-radio #tc .side .mo[data-k=KeyQ]{display:flex}
#tc .tvrow button{min-width:50px}
#tc .tvrow{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 18px);display:none;gap:10px;pointer-events:none}
body.tc-look #tc .tvrow{display:flex}
/* over a computer or the full screen picture: only its buttons, the taps under them are the page's own; over a guitar's sheet: at the top */
body.tc-over #tc{z-index:9}body.tc-over #tc .zone{pointer-events:none}
body.tc-top #tc .tvrow{bottom:auto;top:calc(env(safe-area-inset-top) + 14px)}
html.touch #pcview .ph{visibility:hidden}
body.tc-look #tc .b,body.tc-look #tc .side{display:none}
#tc .back{left:calc(env(safe-area-inset-left) + 14px);bottom:calc(env(safe-area-inset-bottom) + 14px);width:auto;height:44px;border-radius:22px;padding:0 18px;z-index:2;display:none}
body.tc-panel #tc,body.tc-item #tc{display:block}body.tc-panel #tc .zone,body.tc-panel #tc .b,body.tc-panel #tc .side,body.tc-panel #tc .stick,body.tc-panel #tc .ghost,body.tc-panel #tc .tvrow{display:none}
body.tc-item #tc .b,body.tc-item #tc .side,body.tc-item #tc .ghost,body.tc-item #tc .tvrow,body.tc-item #tc .zl{display:none}body.tc-item #tc .zr{width:100%}
body.tc-panel #tc .back,body.tc-item #tc .back{display:flex}
body.tc-panel #tc{z-index:80}
@media (orientation:portrait){#tc .side{max-width:calc(100vw - 150px)}#tc .b-act{bottom:calc(env(safe-area-inset-bottom) + 112px)}}
body.tc-own #tc .back{display:none!important}
/* keyboard reminders mean nothing under a thumb */
html.touch #specs .hint,html.touch #radio .hint,html.touch #scopeview .tip,html.touch #viewfinder .tip,html.touch #mainmenu .foot .keys,html.touch #mainmenu .card footer,html.touch #menu footer.foot,html.touch #menu nav kbd,html.touch #loading .ldhint,html.touch #keycap,html.touch #hint,html.touch #maphelp,
html.touch #specschip,html.touch #itemchips,html.touch #radiochip,html.touch #menuchip,html.touch #metro .mf,html.touch #tvhint{display:none!important}
@media (max-height:420px){#tc .big{--s:66px}#tc .act{--s:58px}#tc .mid{--s:52px}#tc .b-sniff{bottom:calc(env(safe-area-inset-bottom) + 104px)}#tc .b-act{bottom:calc(env(safe-area-inset-bottom) + 86px)}#tc .side{gap:6px}}
/* 44 px under a thumb, the drawing itself no bigger */
html.touch #mainmenu nav button,html.touch #menu nav .mk-item,html.touch #mainmenu .tabs button,html.touch #mainmenu .snd,html.touch #radio .stop,html.touch #tcturn button{min-height:44px!important}
html.touch #mapzbtn button{width:44px;height:44px}
html.touch :is(#mainmenu .card .x,#specs .x,#radio .x){min-width:44px!important;min-height:44px!important}
html.touch #specs .x,html.touch #radio .x{margin:-10px}
html.touch #menu .sh .back{min-width:44px;min-height:44px}
#tcturn{position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;background:rgba(4,5,9,.94);color:var(--mk-cream,#f4efe6);font:italic 300 22px/1.3 var(--mk-serif,'Fraunces',serif);text-align:center;padding:24px}
#tcturn small{font:600 10px var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.24em;text-transform:uppercase;color:var(--mk-muted,#9a9a9a)}
#tcturn button{font:600 10px var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.24em;text-transform:uppercase;color:var(--mk-cream,#f4efe6);background:transparent;border:1px solid rgba(232,182,100,.5);border-radius:18px;padding:10px 18px}
@media (orientation:portrait) and (max-width:600px){body.tc-play:not(.tc-wide) #tcturn{display:flex}}
`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'tc';
  el.innerHTML = `<div class="zone zl"></div><div class="zone zr"></div><div class="ghost"></div><div class="stick"><div class="knob"></div></div>
<button class="b big b-jump" data-k="Space" data-hold="1">Jump</button><button class="b act b-bark" data-k="KeyE">Bark</button><button class="b mid b-sniff" data-k="KeyF" data-hold="1">Sniff</button>
<button class="b mid b-run" data-run="1">Run</button><button class="b b-act" data-act="1">Sit</button>
<div class="side"><button data-k="Escape">Menu</button><button data-k="KeyM">Map</button><button data-k="F15">Bag</button><button data-more="1" aria-expanded="false">More</button><button class="mo" data-k="KeyI">Glasses</button><button class="mo" data-k="KeyQ">Radio</button><button class="mo" data-k="KeyB">Home</button><button class="mo" data-k="F16">Use</button></div>
<div class="tvrow">${'<button data-k="KeyX">Leave</button>'.repeat(5)}</div>
<button class="back" data-k="Escape">Back</button>`;
  document.body.appendChild(el);
  /* portrait on a phone: a word to turn it (the game still plays upright if the player taps on) */
  const turn = document.createElement('div'); turn.id = 'tcturn'; turn.innerHTML = `Turn your phone<small>Best sideways</small><button>Play upright</button>`; document.body.appendChild(turn);
  turn.querySelector('button').addEventListener('click', () => document.body.classList.add('tc-wide'));

  document.addEventListener('gesturestart', e => e.preventDefault());/* (iOS pinch-zooming the page) */
  document.addEventListener('contextmenu', e => { if (document.body.classList.contains('playing')) e.preventDefault(); });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });

  /* sound needs a real touch on iOS: every lift of a finger wakes the game's audio if it was waiting */
  addEventListener('pointerup', () => { try { const c = window.__mikoAudioCtx; if (c && c.state === 'suspended') c.resume(); } catch (e) { } }, true);

  const stick = el.querySelector('.stick'), knob = el.querySelector('.knob'), R = 50;
  const P = new Map();/* pointerId → {kind:'stick'|'look', x0,y0,x,y} */
  const st = { id: null, ox: 0, oy: 0 };
  const zl = el.querySelector('.zl'), zr = el.querySelector('.zr');
  const stickTo = (x, y) => { let dx = x - st.ox, dy = y - st.oy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / R), dz = 0.12; const k = m < dz ? 0 : (m - dz) / (1 - dz);
    TOUCH.mag = k; TOUCH.x = d ? dx / R * (k / Math.max(m, 1e-3)) : 0; TOUCH.y = d ? -dy / R * (k / Math.max(m, 1e-3)) : 0; stick.classList.toggle('run', TOUCH.mag > 0.92 || TOUCH.run); };
  const stickEnd = () => { st.id = null; TOUCH.mag = 0; TOUCH.x = TOUCH.y = 0; stick.classList.remove('on', 'run'); el.classList.remove('held'); knob.style.transform = ''; tvArrows(0, 0); };
  const down = (e, kind) => { e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch (_) { }
    if (kind === 'stick' && st.id === null) { st.id = e.pointerId; st.ox = e.clientX; st.oy = e.clientY; stick.style.left = st.ox + 'px'; stick.style.top = st.oy + 'px'; stick.classList.add('on'); el.classList.add('held'); stickTo(e.clientX, e.clientY); return; }
    P.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  zl.addEventListener('pointerdown', e => down(e, 'stick')); zr.addEventListener('pointerdown', e => down(e, 'look'));
  let pinch = 0;
  const move = e => {
    if (e.pointerId === st.id) { e.preventDefault(); stickTo(e.clientX, e.clientY); if (document.body.classList.contains('tc-tv')) tvArrows(TOUCH.x, TOUCH.y); return; }
    const p = P.get(e.pointerId); if (!p) return; e.preventDefault();
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (P.size >= 2) { const [a, b] = [...P.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { const r = pinch / Math.max(20, d); wheel((r - 1) * 900); } pinch = d; return; }
    pinch = 0; if (window.__mikoLook) window.__mikoLook(dx * 1.7, dy * 1.5);
  };
  const up = e => { if (e.pointerId === st.id) { stickEnd(); return; } if (P.delete(e.pointerId)) pinch = 0; };
  for (const z of [zl, zr]) { z.addEventListener('pointermove', move); z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up); z.addEventListener('lostpointercapture', up); }
  /* a pinch zooms whatever the mouse wheel zooms: the camera, the telescope, the photo camera */
  function wheel(dy) { if (!dy) return; dispatchEvent(new WheelEvent('wheel', { deltaY: dy, bubbles: true })); }

  /* watching the TV, in its console's games, or at the records: the stick is the arrow keys (Prev and Next are the same two) */
  const arr = { ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false };
  function tvArrows(x, y) { const want = { ArrowLeft: x < -0.45, ArrowRight: x > 0.45, ArrowUp: y > 0.45, ArrowDown: y < -0.45 };
    for (const k in arr) if (want[k] !== arr[k]) { arr[k] = want[k]; sendKey(k, want[k]); } }

  /* buttons: a tap is a key press; held ones (jump, sniff) hold their key; Run holds the gallop */
  let actKey = 'F17';/* (2026-12-14: nothing near, the button sits: Sit's own code, controls.js) */
  /* (2026-12-22) four buttons up while she walks; More brings the glasses, the radio, home and the thing in hand, and puts them away again after one is used or a few seconds */
  const side = el.querySelector('.side'), moreB = side.querySelector('[data-more]'); let moreT = 0;
  const more = on => { clearTimeout(moreT); side.classList.toggle('more', on); moreB.textContent = on ? 'Less' : 'More'; moreB.setAttribute('aria-expanded', on); if (on) moreT = setTimeout(() => more(false), 8000); };
  /* (2026-12-22) a tap opens a page on the way down; its click then fell on that page's backdrop and shut it at once (Menu, Bag): that one click is let go */
  let tapT = -1e9; addEventListener('click', e => { if (e.isTrusted && performance.now() - tapT < 500 && !el.contains(e.target)) { tapT = -1e9; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  el.querySelectorAll('button').forEach(b => {
    const press = e => { tapT = performance.now(); e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (_) { } b.classList.add('down');
      if (b.dataset.run) { TOUCH.run = true; return; }
      if (b.dataset.more) return more(!side.classList.contains('more')); if (b.classList.contains('mo')) more(false);
      const k = b.dataset.act ? actKey : b.dataset.k; b.dataset.sent = k; b._hold = !!b.dataset.hold || k === 'F17' || !!(b.dataset.act && window.__qTouch && window.__qTouch());/* (2026-12-29: Sit is held to fly) */ if (b._hold) sendKey(k, true); else tapKey(k); if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) { } };
    const release = e => { if (!b.classList.contains('down')) return; tapT = performance.now(); b.classList.remove('down'); if (b.dataset.more) return; if (b.dataset.run) { TOUCH.run = false; return; } if (b._hold) sendKey(b.dataset.sent || b.dataset.k, false); };
    b.addEventListener('pointerdown', press); b.addEventListener('pointerup', release); b.addEventListener('pointercancel', release); b.addEventListener('lostpointercapture', release);
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  });
  /* the minimap opens the map */
  const mm = document.getElementById('minimap'); if (mm) { mm.addEventListener('click', () => { if (document.body.classList.contains('tc-play')) tapKey('KeyM'); }); }

  /* what's on screen decides which controls show, and what the action button says */
  /* (2026-12-29) up close to a thing in the flat: its few keys as buttons, the way out last, as the line at the foot has them (home.js __mikoCloseKeys) */
  const rowB = [...el.querySelectorAll('.tvrow button')]; let rowT = '';
  const actB = el.querySelector('.b-act'), camB = el.querySelector('[data-k="KeyO"]');
  function promptKey() {
    const q = window.__qTouch && window.__qTouch(); if (q) return q;/* (2026-12-28: a mission's step wants its key: snap, look, join two stars, hold a note) */
    const list = window.__hudPrompt ? [window.__hudPrompt] : [];/* (js/hud.js picks the one prompt that holds the slot; on touch it isn't drawn, this button is it) */
    if (list[0] && list[0].id === 'qtalk') return ['KeyX', 'Next'];/* (a talk's card: the button turns its page) */
    for (const n of list) { const b = n.querySelector('b,kbd'); if (!b) continue; const k = b.textContent.trim().toUpperCase(); if (!/^[A-Z]$/.test(k) && k !== 'ENTER') continue;
      const word = n.textContent.replace(b.textContent, '').trim(); return [k === 'ENTER' ? 'Enter' : 'Key' + k, word]; }
    return null; }
  setInterval(() => {
    const s = window.__mikoTouch ? window.__mikoTouch() : null, B = document.body;
    const live = !!(s && s.started && !s.cine && !s.mainMenu), panel = live && !!s.panel, item = live && !panel && !!s.item, play = live && !panel && !item;
    B.classList.toggle('tc-play', play);B.classList.toggle('tc-own', panel && !!s.ownClose); B.classList.toggle('tc-panel', panel); B.classList.toggle('tc-item', item); B.classList.toggle('tc-tv', !!(s && s.tv && play));
    const row = play && window.__mikoCloseKeys ? window.__mikoCloseKeys() : null, rt = JSON.stringify(row); B.classList.toggle('tc-look', !!row); B.classList.toggle('tc-over', !!row && (B.classList.contains('tvfull') || window.__mikoClose() === 'pc')); B.classList.toggle('tc-top', !!row && row[0][1] === 'Again'); if (rt !== rowT) { rowT = rt; rowB.forEach((b, i) => { const k = row && row[i]; b.hidden = !k; if (k) { b.dataset.k = k[0]; b.textContent = k[1]; } }); }
    TOUCH.on = play; if (!TOUCH.on && st.id !== null) stickEnd(); if (!play && !item && P.size) { P.clear(); pinch = 0; }
    const fly = !!(s && s.fly), pk = !play ? null : fly ? (window.__qTouch && window.__qTouch()) || ['F17', 'Land'] : promptKey();
    if (el.dataset.fly !== String(fly)) { el.dataset.fly = fly; el.querySelector('.b-jump').textContent = fly ? 'Up' : 'Jump'; const d = el.querySelector('.b-sniff'); d.textContent = fly ? 'Down' : 'Sniff'; d.dataset.k = fly ? 'KeyC' : 'KeyF'; }/* (2026-12-29: in the air the same thumbs go up, down and land) */
    actKey = pk ? pk[0] : 'F17'; const w0 = pk ? (pk[1] || 'Go') : (s && s.sitting ? 'Stand' : 'Sit'), word = w0[0].toUpperCase() + w0.slice(1);
    if (actB.textContent !== word) actB.textContent = word;
    const inv = window.__mikoInv; side.classList.toggle('hand', !!(inv && inv.inHand && inv.inHand()));/* (something in hand: Use stays up) */
    if (camB) camB.hidden = !(window.__mikoCam && window.__mikoCam.owned());/* (the instant camera: once it's taken from the desk, indoors too, instantcam.js) */
    const back = el.querySelector('.back'); const bw = s && s.item === 'cam' ? 'Close' : 'Back'; if (back.textContent !== bw) back.textContent = bw; back.dataset.k = item ? 'KeyC' : 'Escape';/* (a page backs out with ESC, the camera and the telescope with C) */
  }, 200);
  /* the photo camera is up: a shutter button where the action button is */
  const snap = document.createElement('button'); snap.className = 'snap'; snap.textContent = 'Photo'; snap.style.cssText = 'right:calc(env(safe-area-inset-right) + 22px);bottom:calc(env(safe-area-inset-bottom) + 30px);width:76px;height:76px;display:none';
  el.appendChild(snap); snap.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tapKey('KeyT'); });
  const snapCss = document.createElement('style'); snapCss.textContent = 'body.tc-cam #tc .snap{display:flex!important}'; document.head.appendChild(snapCss);
  setInterval(() => { const s = window.__mikoTouch ? window.__mikoTouch() : null; document.body.classList.toggle('tc-cam', !!(s && s.item === 'cam')); }, 250);
}
