// NIGHTLINE: unified keyboard / mouse / gamepad input
const BLOCK = new Set(['F1', 'Home']);
const DIR = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };

export class Input {
  constructor() {
    this.keys = new Set();
    this.edges = new Set();      // keys pressed since last poll
    this.pad = null;
    this.padPrev = [];
    this.padEdges = new Set();
    this.navRepeat = { dir: null, t: 0 };
    this.lastDevice = 'kb';
    this.onAnyInput = null;
    addEventListener('keydown', (e) => {
      if (this.typing) { if (e.code !== 'Escape' && e.code !== 'Enter') return; } // a plate is being typed
      if (BLOCK.has(e.code) || BLOCK.has(e.key)) return; // console owns these
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Enter', 'NumpadEnter'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.edges.add(e.code);
      this.keys.add(e.code);
      this.lastDevice = 'kb';
      this.onAnyInput && this.onAnyInput();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('pointerdown', () => { this.onAnyInput && this.onAnyInput(); });
  }

  poll(dt) {
    this.padEdges.clear();
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    this.pad = pads.find((p) => p.mapping === 'standard') || pads[0] || null;
    if (this.pad) {
      const b = this.pad.buttons;
      for (let i = 0; i < b.length; i++) {
        if (i === 16) continue; // console home button
        const down = b[i].pressed || b[i].value > 0.5;
        if (down && !this.padPrev[i]) { this.padEdges.add(i); this.lastDevice = 'pad'; this.onAnyInput && this.onAnyInput(); }
        this.padPrev[i] = down;
      }
      if (Math.abs(this.pad.axes[0] || 0) > 0.4 || Math.abs(this.pad.axes[1] || 0) > 0.4) this.lastDevice = 'pad';
    }
    // menu navigation with auto-repeat (stick + dpad + keys)
    this._nav = new Set();
    let dir = this._heldDir();
    if (this.held && dir !== this.held) this.held = null;
    if (this.held) dir = null;
    if (dir) {
      let tap = false; for (const c of this.edges) if (DIR[c] === dir) tap = true;
      if (this.navRepeat.dir !== dir || tap) { this.navRepeat.dir = dir; this.navRepeat.t = 0.38; this._nav.add(dir); }
      else { this.navRepeat.t -= dt; if (this.navRepeat.t <= 0) { this.navRepeat.t = 0.11; this._nav.add(dir); } }
    } else this.navRepeat.dir = null;
    if (this.held) for (const c of this.edges) if (DIR[c]) this._nav.add(DIR[c]); // a fresh press still counts while the old key is down
  }
  endFrame() { this.edges.clear(); this.click = false; }
  /** a new screen: a direction that is already held counts for nothing until it is let go */
  settle() { this.held = this._heldDir(); this.navRepeat.dir = null; if (this._nav) this._nav.clear(); }

  _heldDir() {
    const k = { has: (c) => this.keys.has(c) || this.edges.has(c) }, p = this.pad; // a very quick tap still counts
    const ax = p ? p.axes[0] || 0 : 0, ay = p ? p.axes[1] || 0 : 0;
    const pb = (i) => p && p.buttons[i] && p.buttons[i].pressed;
    if (k.has('ArrowUp') || k.has('KeyW') || pb(12) || ay < -0.6) return 'up';
    if (k.has('ArrowDown') || k.has('KeyS') || pb(13) || ay > 0.6) return 'down';
    if (k.has('ArrowLeft') || k.has('KeyA') || pb(14) || ax < -0.6) return 'left';
    if (k.has('ArrowRight') || k.has('KeyD') || pb(15) || ax > 0.6) return 'right';
    return null;
  }
  nav(d) { return this._nav && this._nav.has(d); }
  get ok() { return this.edges.has('Enter') || this.edges.has('Space') || this.edges.has('NumpadEnter') || this.padEdges.has(0); }
  get back() { return this.edges.has('Escape') || this.edges.has('Backspace') || this.padEdges.has(1); }
  get start() { return this.edges.has('Enter') || this.edges.has('Space') || this.padEdges.has(9) || this.padEdges.has(0); }

  // ---- driving ----
  _btn(i) { const p = this.pad; return p && p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0; }
  get throttle() {
    const k = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    return Math.max(k, this._btn(7));
  }
  get brake() {
    const k = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;
    return Math.max(k, this._btn(6));
  }
  get steer() {
    let s = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) s -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) s += 1;
    if (this.pad) {
      const a = this.pad.axes[0] || 0;
      if (Math.abs(a) > 0.12) s += Math.sign(a) * Math.pow((Math.abs(a) - 0.12) / 0.88, 1.4);
      if (this._btn(14)) s -= 1;
      if (this._btn(15)) s += 1;
    }
    return Math.max(-1, Math.min(1, s));
  }
  get analogSteer() { return this.lastDevice === 'pad'; }
  get handbrake() { return this.keys.has('Space') || this._btn(2) > 0.5 || this._btn(5) > 0.5; }
  get nitro() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyN') || this._btn(0) > 0.5; }
  get lookBack() { return this.keys.has('KeyB') || this._btn(1) > 0.5; }
  get flash() { return this.edges.has('KeyL') || this.padEdges.has(3); }
  get act() { return this.edges.has('KeyE') || this.padEdges.has(3); }
  get horn() { return this.edges.has('KeyH') || this.padEdges.has(10); }
  get tabL() { return this.edges.has('KeyQ') || this.padEdges.has(4); }
  get tabR() { return this.edges.has('KeyE') || this.edges.has('Tab') || this.padEdges.has(5); }
  /** right stick, for looking round the car in the garage */
  get lookX() { const a = this.pad ? this.pad.axes[2] || 0 : 0; return Math.abs(a) > 0.15 ? a : 0; }
  get lookY() { const a = this.pad ? this.pad.axes[3] || 0 : 0; return Math.abs(a) > 0.15 ? a : 0; }
  get camera() { return this.edges.has('KeyC') || this.padEdges.has(4); }
  get reset() { return this.edges.has('KeyR') || this.padEdges.has(8); }
  get pause() { return this.edges.has('Escape') || this.edges.has('KeyP') || this.padEdges.has(9); }
  get musicSkip() { return this.edges.has('KeyM') || (this.driving && this.padEdges.has(12)); }
}
