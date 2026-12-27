// DEAD SHIFT — unified keyboard/mouse + gamepad input with edge detection.
const KEYMAP = {
  KeyW: 'fwd', ArrowUp: 'fwd', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'crouch', ControlLeft: 'crouch',
  KeyR: 'reload', KeyF: 'interact', KeyE: 'interact', KeyQ: 'swap', KeyV: 'knife', KeyG: 'grenade',
  Digit1: 'slot1', Digit2: 'slot2', Escape: 'pause', KeyP: 'pause', Tab: 'score',
};
const MENUKEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'mleft', KeyA: 'mleft', ArrowRight: 'mright', KeyD: 'mright', Enter: 'ok', Space: 'ok', Escape: 'cancel', Backspace: 'cancel', KeyB: 'shop' };

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set(); this.taps = new Set(); // taps: pressed and let go between two frames
    this.cur = new Set();
    this.prev = new Set();
    this.mouse = { dx: 0, dy: 0, b0: false, b2: false, wheel: 0 };
    this.pad = null;
    this.device = 'kbm';
    this.moveX = 0; this.moveY = 0;
    this.lookX = 0; this.lookY = 0; // gamepad stick (-1..1)
    this.locked = false;
    this.free = false; // set when pointer lock is unavailable (some embedded browsers): mouse-look without capture
    document.addEventListener('pointerlockerror', () => setTimeout(() => { if (!this.locked) this._lockFailed(); }, 250));
    this.menuRepeat = 0; this.lastStickDir = null; this.aim = false; // taking aim, until told otherwise
    addEventListener('keydown', (e) => {
      if (e.code === 'F1' || e.code === 'Home') return; // console reserved
      this.keys.add(e.code); if (!e.repeat) this.taps.add(e.code); this.device = 'kbm';
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ControlLeft'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouse.b0 = this.mouse.b2 = false; this.onBlur?.(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.keys.clear(); this.onBlur?.(); } });
    addEventListener('mousemove', (e) => {
      if (!this.locked && !this.free) return;
      if (Math.abs(e.movementX) > 700 || Math.abs(e.movementY) > 700) return; // a browser hiccup, not a hand
      this.mouse.dx += e.movementX; this.mouse.dy += e.movementY; this.device = 'kbm';
    });
    addEventListener('mousedown', (e) => { if (e.button === 0) { this.mouse.b0 = true; this.tapFire = true; } if (e.button === 2) { this.mouse.b2 = true; this.tapAim = true; } this.device = 'kbm'; });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.b0 = false; if (e.button === 2) this.mouse.b2 = false; });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('wheel', (e) => { this.mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (this.locked) this.everLocked = true;
      if (!this.locked) { this.mouse.b0 = false; this.mouse.b2 = false; }
      this.onLockChange?.(this.locked);
    });
  }
  _lockFailed() {
    // browsers refuse the mouse for a second after Esc: that is not "no mouse lock here", so try once more and wait for a click
    if (this.everLocked) { clearTimeout(this._again); this._again = setTimeout(() => { if (!this.locked && document.hasFocus() && this.wantLock) { this.wantLock = false; try { this.canvas.requestPointerLock()?.catch?.(() => {}); } catch (e) { /* the click will do it */ } } }, 1300); return; }
    if (this.free) return; this.free = true; this.onLockFail?.(); }
  lock() {
    if (this.locked) return; this.wantLock = true;
    if (this.free) { this.onLockFail?.(); return; }
    const plain = () => { try { const q = this.canvas.requestPointerLock(); q?.catch?.(() => this._lockFailed()); } catch (e) { this._lockFailed(); } };
    try { const p = this.canvas.requestPointerLock({ unadjustedMovement: true }); if (p?.catch) p.catch(plain); } catch (e) { plain(); }
  }
  unlock() { this.wantLock = false; if (document.pointerLockElement) document.exitPointerLock(); }

  update(dt) {
    this.prev = this.cur;
    const c = new Set();
    for (const k of [...this.keys, ...this.taps]) { if (KEYMAP[k]) c.add(KEYMAP[k]); if (MENUKEYS[k]) c.add(MENUKEYS[k]); }
    this.taps.clear();
    if (this.mouse.b0 || this.tapFire) c.add('fire'); this.tapFire = false;
    let aim = this.mouse.b2 || this.tapAim; this.tapAim = false; // one press takes aim, the next lets it go
    let mx = (c.has('right') ? 1 : 0) - (c.has('left') ? 1 : 0);
    let my = (c.has('fwd') ? 1 : 0) - (c.has('back') ? 1 : 0);
    this.lookX = 0; this.lookY = 0;
    // gamepad
    const pads = this.asked && navigator.getGamepads ? navigator.getGamepads() : []; this.asked = true; // the first question starts the browser's gamepad service, so it waits until one picture is up
    let pad = null; for (const p of pads) if (p && p.connected) { pad = p; break; }
    this.pad = pad;
    if (pad) {
      const b = (i) => pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.35);
      const dz = (v, d = 0.16) => Math.abs(v) < d ? 0 : Math.sign(v) * (Math.abs(v) - d) / (1 - d);
      const lx = dz(pad.axes[0] || 0), ly = dz(pad.axes[1] || 0);
      const rx = dz(pad.axes[2] || 0, 0.12), ry = dz(pad.axes[3] || 0, 0.12);
      const any = Math.abs(lx) + Math.abs(ly) + Math.abs(rx) + Math.abs(ry) > 0.1 || pad.buttons.some((x, i) => i !== 16 && x.pressed);
      if (any) this.device = 'pad';
      if (Math.abs(lx) + Math.abs(ly) > 0) { mx = lx; my = -ly; }
      this.lookX = Math.sign(rx) * Math.pow(Math.abs(rx), 1.8);
      this.lookY = Math.sign(ry) * Math.pow(Math.abs(ry), 1.8);
      if (b(0)) { c.add('jump'); c.add('ok'); }
      if (b(1)) { c.add('crouch'); c.add('cancel'); }
      if (b(2)) { c.add('interact'); c.add('reload'); c.add('padX'); }
      if (b(3)) { c.add('swap'); c.add('shop'); }
      if (b(4)) c.add('grenade');
      if (b(5)) c.add('knife');
      if (b(6)) aim = true;
      if (b(7)) c.add('fire');
      if (b(9)) c.add('pause');
      if (b(8)) c.add('score');
      if (b(10)) c.add('sprint');
      if (b(11)) c.add('knife');
      if (b(12)) c.add('up'); if (b(13)) c.add('down'); if (b(14)) c.add('mleft'); if (b(15)) c.add('mright');
      // left stick as menu nav with repeat
      const sy = pad.axes[1] || 0, sx = pad.axes[0] || 0;
      let dir = null;
      if (sy < -0.6) dir = 'up'; else if (sy > 0.6) dir = 'down'; else if (sx < -0.6) dir = 'mleft'; else if (sx > 0.6) dir = 'mright';
      if (dir) {
        if (dir !== this.lastStickDir) { this.menuRepeat = 0.4; c.add(dir + '!'); }
        else { this.menuRepeat -= dt; if (this.menuRepeat <= 0) { this.menuRepeat = 0.12; c.add(dir + '!'); } }
      }
      this.lastStickDir = dir;
    }
    if (aim && !this.aimWas) this.aim = !this.aim; this.aimWas = aim; if (this.aim) c.add('ads');
    const len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; }
    this.moveX = mx; this.moveY = my;
    this.cur = c;
    this.wheel = this.mouse.wheel; this.mouse.wheel = 0;
  }
  takeMouse() { const d = [this.mouse.dx, this.mouse.dy]; this.mouse.dx = 0; this.mouse.dy = 0; return d; }
  held(a) { return this.cur.has(a); }
  pressed(a) { return this.cur.has(a) && !this.prev.has(a); }
  released(a) { return !this.cur.has(a) && this.prev.has(a); }
  menu(a) { return this.pressed(a) || this.cur.has(a + '!'); }
  get padUsed() { return this.device === 'pad'; }
  btn(action) { // prompt glyph
    const pad = this.padUsed;
    const m = { interact: pad ? 'X' : 'E', reload: pad ? 'X' : 'R', knife: pad ? 'RB' : 'V', grenade: pad ? 'LB' : 'G', swap: pad ? 'Y' : 'Q', ok: pad ? 'A' : 'Enter', cancel: pad ? 'B' : 'Esc', shop: pad ? 'Y' : 'B', sprint: pad ? 'L3' : 'Shift', crouch: pad ? 'B' : 'C' };
    return m[action] || action;
  }
  rumble(strong = 0.5, weak = 0.5, ms = 80) {
    const a = this.pad?.vibrationActuator; if (!a) return;
    try { a.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch (e) { /* */ }
  }
}
