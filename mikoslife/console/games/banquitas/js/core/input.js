// Unified keyboard + mouse + Gamepad (standard mapping) input.
// Never binds F1, Home or gamepad button 16 (reserved by the console).
const keys = new Set();
const pressedKeys = new Set();
let padPrev = [], padCur = [], axes = [0, 0, 0, 0];
let lastDevice = 'kb';
const listeners = [];

addEventListener('keydown', (e) => {
  if (e.code === 'F1' || e.code === 'Home') return;
  if (e.target.matches?.('input') && !['Enter', 'NumpadEnter', 'Escape', 'ArrowUp', 'ArrowDown'].includes(e.code)) return; // typing the club's name
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  // Enter chooses what the game points at. Left alone, the browser would also press the button last clicked with the mouse.
  if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.target.matches?.('input')) e.preventDefault();
  if (!keys.has(e.code)) pressedKeys.add(e.code);
  keys.add(e.code);
  lastDevice = 'kb';
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
addEventListener('mousemove', () => { lastDevice = 'kb'; });
/** for the tests: press and hold keys without a keyboard */
export const FAKE = { down(c) { pressedKeys.add(c); keys.add(c); }, up(c) { keys.delete(c); }, tap(c) { pressedKeys.add(c); } };

export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

// menu action repeat state
const rep = { up: 0, down: 0, left: 0, right: 0 };
const repNext = { up: 0, down: 0, left: 0, right: 0 };
const menuFired = new Set();
const waiting = new Set(); // directions that were already held when a menu opened over the match
let dirNow = {};

export const Input = {
  get device() { return lastDevice; },
  down(code) { return keys.has(code); },
  hit(code) { return pressedKeys.has(code); },
  pad(i) { return !!padCur[i]; },
  padHit(i) { return !!padCur[i] && !padPrev[i]; },
  padVal(i) { return padCur[i] || 0; },
  axes() { return axes; },
  menu(a) { return menuFired.has(a); },
  /** forget what is held, so the key that closed a menu does nothing on the court */
  flush() { keys.clear(); pressedKeys.clear(); menuFired.clear(); },
  /** a menu opens while you are still running: that direction counts for nothing in it until it is let go or pressed anew */
  settle() { waiting.clear(); for (const k in dirNow) if (dirNow[k]) waiting.add(k); for (const k in rep) menuFired.delete(k); },
  /** poll once per frame BEFORE game logic */
  poll(now) {
    padPrev = padCur;
    padCur = [];
    axes = [0, 0, 0, 0];
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      for (let i = 0; i < p.buttons.length && i < 16; i++) {
        const v = p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0);
        if (v > 0.12) padCur[i] = Math.max(padCur[i] || 0, v);
      }
      for (let i = 0; i < 4; i++) {
        const v = p.axes[i] || 0;
        if (Math.abs(v) > Math.abs(axes[i])) axes[i] = v;
      }
    }
    if (padCur.some(Boolean) || axes.some((a) => Math.abs(a) > 0.4)) lastDevice = 'pad';

    menuFired.clear();
    const dir = {
      up: keys.has('ArrowUp') || keys.has('KeyW') || !!padCur[PAD.UP] || axes[1] < -0.55,
      down: keys.has('ArrowDown') || keys.has('KeyS') || !!padCur[PAD.DOWN] || axes[1] > 0.55,
      left: keys.has('ArrowLeft') || keys.has('KeyA') || !!padCur[PAD.LEFT] || axes[0] < -0.55,
      right: keys.has('ArrowRight') || keys.has('KeyD') || !!padCur[PAD.RIGHT] || axes[0] > 0.55,
    };
    const tap = { up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'] };
    dirNow = dir;
    for (const k in dir) {
      if (waiting.has(k)) { rep[k] = 0; if (tap[k].some((c) => pressedKeys.has(c))) menuFired.add(k); if (!dir[k]) waiting.delete(k); continue; }
      // quick taps (down+up inside one frame) still count
      if (!dir[k] && tap[k].some((c) => pressedKeys.has(c))) { menuFired.add(k); rep[k] = 0; continue; }
      if (dir[k]) {
        if (!rep[k]) { menuFired.add(k); rep[k] = now; repNext[k] = now + 380; }
        else if (now >= repNext[k]) { menuFired.add(k); repNext[k] = now + 95; }
      } else rep[k] = 0;
    }
    const kb = (c) => pressedKeys.has(c);
    if (kb('Enter') || kb('NumpadEnter') || kb('Space') || this.padHit(PAD.A)) menuFired.add('confirm');
    if (kb('Escape') || kb('Backspace') || this.padHit(PAD.B)) menuFired.add('back');
    if (kb('KeyQ') || this.padHit(PAD.LB)) menuFired.add('tabPrev');
    if (kb('KeyE') || this.padHit(PAD.RB)) menuFired.add('tabNext');
    if (kb('KeyZ') || this.padHit(PAD.LT)) menuFired.add('tab2Prev');
    if (kb('KeyC') || this.padHit(PAD.RT)) menuFired.add('tab2Next');
    if (kb('KeyX') || this.padHit(PAD.X)) menuFired.add('x');
    if (kb('KeyY') || kb('KeyF') || this.padHit(PAD.Y)) menuFired.add('y');
    if (kb('Escape') || kb('KeyP') || this.padHit(PAD.START)) menuFired.add('start');
  },
  /** call at END of frame */
  endFrame() { pressedKeys.clear(); },
  vibrate(strong = 0.5, ms = 120) {
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 });
    } catch (e) {}
  },
};
// the mouse counts as two keys on the pitch: left Mouse0, right Mouse2. Never on a menu
const onPitch = (e) => e.target.id === 'gl' || e.target.closest?.('#hud');
addEventListener('mousedown', (e) => { if (!onPitch(e)) return; const c = 'Mouse' + e.button; pressedKeys.add(c); keys.add(c); lastDevice = 'kb'; });
addEventListener('mouseup', (e) => keys.delete('Mouse' + e.button));
addEventListener('contextmenu', (e) => { if (onPitch(e)) e.preventDefault(); });
