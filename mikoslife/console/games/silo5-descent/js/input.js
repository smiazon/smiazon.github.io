// SILO 5 — keyboard + mouse (pointer lock) + Gamepad API (standard mapping).
// Avoids F1, Home and gamepad button 16 (reserved by the console).

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();   // edge-triggered this frame (keyboard codes + virtual actions)
    this.mdx = 0; this.mdy = 0;
    this.mouseDown = false;
    this.sens = 1;
    this.zoom = 1;
    this.invertY = false;
    this.pad = null;
    this.padPrev = [];
    this.padAxesPrev = [0, 0];
    this.lastDevice = 'kb';
    this.locked = false;

    addEventListener('keydown', (e) => {
      if (e.code === 'F1' || e.code === 'Home') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      this.lastDevice = 'kb';
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.release());
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (!this.want) return;
      this.mdx += e.movementX; this.mdy += e.movementY; this.lastDevice = 'kb';
      if (!document.pointerLockElement) { this.at = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; this.left = 0; }
    });
    document.documentElement.addEventListener('mouseleave', () => { this.left = performance.now(); });
    addEventListener('mousedown', (e) => {
      const live = !!document.pointerLockElement || (this.want && !this.everLocked); // the click that takes the mouse back does nothing else
      if (e.button === 0) { this.mouseDown = live; if (live) this.pressed.add('Mouse0'); } else if (e.button === 2 && live) this.pressed.add('Mouse2');
      this.ask();
    });
    addEventListener('keydown', (e) => { if (e.code !== 'Escape') this.ask(); });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseDown = false; });
    // The mouse. want: the game is asking for it. A browser may say no (for about a second after Esc it always does),
    // so a no is never final: ask again shortly, and on the next key or click. Until it says yes, the plain cursor
    // steers, and resting it against the side of the screen keeps you turning.
    this.want = false; this.everLocked = false; this.refused = false; this.asking = 0; this.at = null; this.left = 0;
    document.addEventListener('pointerlockchange', () => {
      this.locked = !!document.pointerLockElement; this.asking = 0; clearTimeout(this.again);
      if (this.locked) { this.everLocked = true; this.refused = false; this.at = null; this.mdx = this.mdy = 0; if (!this.want) document.exitPointerLock(); }
    });
    document.addEventListener('pointerlockerror', () => this.no());
  }

  release() { this.keys.clear(); this.mouseDown = false; this.mdx = this.mdy = 0; }

  lock() { this.want = true; this.at = null; this.asking = 0; this.ask(); }
  unlock() { this.want = false; this.refused = false; clearTimeout(this.again); if (document.pointerLockElement) document.exitPointerLock(); }
  no() { if (document.pointerLockElement) return; this.refused = true; this.asking = 0; clearTimeout(this.again); if (this.want) this.again = setTimeout(() => { if (document.hasFocus()) this.ask(); }, 1300); }
  ask(raw = true) {
    const now = performance.now();
    if (!this.want || document.pointerLockElement || now - this.asking < 700) return;
    this.asking = now;
    // raw movement first (no pointer acceleration); not every system has it
    const bad = (e) => { if (raw && e && e.name === 'NotSupportedError') { this.asking = 0; this.ask(false); } else this.no(); };
    try { const p = raw ? this.canvas.requestPointerLock({ unadjustedMovement: true }) : this.canvas.requestPointerLock(); if (p && p.catch) p.catch(bad); } catch (e) { bad(e); }
  }
  /** Without the mouse captured the cursor runs out of screen, so its place near an edge becomes a turning speed. */
  edge(dt) {
    if (this.want && !this.refused && this.asking && !document.pointerLockElement && performance.now() - this.asking > 900) this.refused = true; // no answer at all
    if (!this.want || !this.refused || document.pointerLockElement || !this.at || this.lastDevice === 'pad') return [0, 0];
    if (this.left && performance.now() - this.left > 2500) return [0, 0];
    const f = (v, from, k) => { const a = Math.max(0, Math.min(1, (Math.abs(v) - from) / (1 - from - .02))); return Math.sign(v) * a * a * k * dt; };
    return [f(this.at[0], .72, 3.4), f(this.at[1], .82, 1.3)];
  }

  poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    this.pad = null;
    for (const p of pads) if (p && p.connected) { this.pad = p; break; }
    const p = this.pad;
    if (!p) return;
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    for (let i = 0; i < p.buttons.length; i++) {
      if (i === 16) continue;
      const now = b(i);
      if (now && !this.padPrev[i]) { this.pressed.add('Pad' + i); this.lastDevice = 'pad'; }
      this.padPrev[i] = now;
    }
    // stick as menu d-pad
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    if (ay < -0.6 && this.padAxesPrev[1] >= -0.6) this.pressed.add('PadUp');
    if (ay > 0.6 && this.padAxesPrev[1] <= 0.6) this.pressed.add('PadDown');
    if (ax < -0.6 && this.padAxesPrev[0] >= -0.6) this.pressed.add('PadLeft');
    if (ax > 0.6 && this.padAxesPrev[0] <= 0.6) this.pressed.add('PadRight');
    this.padAxesPrev = [ax, ay];
    if (Math.abs(ax) > 0.3 || Math.abs(ay) > 0.3) this.lastDevice = 'pad';
  }

  padBtn(i) { return !!(this.pad && this.pad.buttons[i] && this.pad.buttons[i].pressed); }
  dz(v, d = 0.15) { return Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d); }

  // ----- gameplay queries -----
  move() {
    let x = 0, y = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.pad) { x += this.dz(this.pad.axes[0] || 0); y -= this.dz(this.pad.axes[1] || 0); }
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
  look(dt) {
    let x = this.mdx * 0.0022 * this.sens, y = this.mdy * 0.0022 * this.sens;
    this.mdx = 0; this.mdy = 0;
    const [ex, ey] = this.edge(dt); x += ex * this.sens; y += ey * this.sens;
    if (this.pad) {
      const rx = this.dz(this.pad.axes[2] || 0, 0.12), ry = this.dz(this.pad.axes[3] || 0, 0.12);
      x += Math.sign(rx) * rx * rx * 3.2 * dt * this.sens;
      y += Math.sign(ry) * ry * ry * 2.4 * dt * this.sens;
    }
    if (this.invertY) y = -y;
    return { x: x * this.zoom, y: y * this.zoom };
  }
  run() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.padBtn(10) || this.padBtn(7); }
  crouchHeld() { return this.keys.has('KeyC') || this.keys.has('ControlLeft'); }
  crouchToggle() { return this.pressed.has('Pad1'); }
  interactPressed() { return this.pressed.has('KeyE') || this.pressed.has('Pad0') || this.pressed.has('Mouse0'); }
  interactHeld() { return this.keys.has('KeyE') || this.padBtn(0) || this.mouseDown; }
  flashPressed() { return this.pressed.has('KeyF') || this.pressed.has('Pad3') || this.pressed.has('Pad4'); }
  journalPressed() { return this.pressed.has('KeyJ') || this.pressed.has('Tab') || this.pressed.has('Pad8'); }
  pausePressed() { return this.pressed.has('Escape') || this.pressed.has('KeyP') || this.pressed.has('Pad9'); }
  breathHeld() { return this.run() || this.crouchHeld(); }
  throwPressed() { return this.pressed.has('KeyG') || this.pressed.has('Mouse2') || this.pressed.has('Pad5'); }
  peekHeld() { return this.keys.has('KeyQ') || this.padBtn(6); }

  // ----- menu queries -----
  menuUp() { return this.pressed.has('ArrowUp') || this.pressed.has('KeyW') || this.pressed.has('Pad12') || this.pressed.has('PadUp'); }
  menuDown() { return this.pressed.has('ArrowDown') || this.pressed.has('KeyS') || this.pressed.has('Pad13') || this.pressed.has('PadDown'); }
  menuLeft() { return this.pressed.has('ArrowLeft') || this.pressed.has('KeyA') || this.pressed.has('Pad14') || this.pressed.has('PadLeft'); }
  menuRight() { return this.pressed.has('ArrowRight') || this.pressed.has('KeyD') || this.pressed.has('Pad15') || this.pressed.has('PadRight'); }
  menuOk() { return this.pressed.has('Enter') || this.pressed.has('Space') || this.pressed.has('Pad0'); }
  menuBack() { return this.pressed.has('Escape') || this.pressed.has('Backspace') || this.pressed.has('Pad1'); }
  anyPressed() { return this.pressed.size > 0; }

  endFrame() { this.pressed.clear(); this.mdx = this.mdy = 0; } // what the mouse did during a loading screen or a note does not swing the view afterwards
}
