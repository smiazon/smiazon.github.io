// MARROW SPRING: keys, a gamepad, and a mouse for the menus. The mouse never turns anything.
// (F1, Home and gamepad button 16 belong to the console and are never used here.)
export class Input {
  constructor() {
    this.down = new Set(); this.hit = new Set(); this.mouse = { x: -1, y: -1, hit: false, moved: 0 }; this.pad = null; this.prev = []; this.padHit = []; this.ax = [0, 0]; this.device = 'kb'; this.onAny = null;
    const block = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter']);
    addEventListener('keydown', (e) => { if (e.code === 'F1' || e.code === 'Home' || e.metaKey) return; if (block.has(e.code)) e.preventDefault(); if (!this.down.has(e.code) && !e.repeat) this.hit.add(e.code); this.down.add(e.code); this.device = 'kb'; this.onAny && this.onAny(); });
    addEventListener('keyup', (e) => this.down.delete(e.code)); addEventListener('blur', () => this.down.clear()); addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('pointerdown', (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (e.button === 0) this.mouse.hit = true; this.onAny && this.onAny(); });
    addEventListener('pointermove', (e) => { if (Math.abs(e.clientX - this.mouse.x) + Math.abs(e.clientY - this.mouse.y) > 1) this.mouse.moved = performance.now(); this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
  }
  poll() {
    const L = navigator.getGamepads ? navigator.getGamepads() : []; let p = null; for (let i = 0; i < L.length; i++) if (L[i] && L[i].connected) { p = L[i]; break; } this.pad = p; this.padHit.length = 0; if (!p) { this.ax[0] = this.ax[1] = 0; return; }
    for (let i = 0; i < p.buttons.length; i++) { if (i === 16) continue; const b = p.buttons[i].pressed || p.buttons[i].value > 0.5; if (b && !this.prev[i]) { this.padHit[i] = true; this.device = 'pad'; this.onAny && this.onAny(); } this.prev[i] = b; }
    for (let i = 0; i < 2; i++) { const v = p.axes[i] || 0; this.ax[i] = Math.abs(v) < 0.2 ? 0 : (v - Math.sign(v) * 0.2) / 0.8; if (Math.abs(v) > 0.4) this.device = 'pad'; }
  }
  endFrame() { this.hit.clear(); this.mouse.hit = false; }
  k(...c) { for (const q of c) if (this.down.has(q)) return true; return false; }
  h(...c) { for (const q of c) if (this.hit.has(q)) return true; return false; }
  b(i) { return !!(this.pad && this.prev[i]); }
  bh(i) { return !!this.padHit[i]; }
  // ---------- the climb
  dir() { return (this.k('KeyD', 'ArrowRight') || this.b(15) ? 1 : 0) - (this.k('KeyA', 'ArrowLeft') || this.b(14) ? 1 : 0); }
  coil() { return this.k('Space', 'KeyW', 'ArrowUp') || this.b(0) || this.b(7); }
  echo() { return this.h('KeyE', 'KeyS', 'ArrowDown') || this.bh(2) || this.bh(13); }
  recall() { return this.h('KeyR') || this.bh(3); }
  swap() { return this.h('KeyX', 'Tab') || this.bh(12); }
  kick() { return this.h('ShiftLeft', 'ShiftRight') || this.bh(1); }
  pause() { return this.h('Escape', 'KeyP') || this.bh(9) || this.bh(8); }
  name(k) { return ({ kb: { coil: 'Space', lean: 'A  D', echo: 'E', recall: 'R', swap: 'X', kick: 'Shift', pause: 'Esc' }, pad: { coil: 'A', lean: 'the stick', echo: 'X', recall: 'Y', swap: 'D-pad up', kick: 'B', pause: 'Start' } })[this.device][k] || k; }
  // ---------- menus
  _edge(d) { const s = this.ax[1] * d > 0.5, n = performance.now(); if (s && (!this._e || this._e.d !== d || n - this._e.t > 280)) { this._e = { d, t: n }; return true; } if (!s && this._e && this._e.d === d) this._e = null; return false; }
  up() { return this.h('ArrowUp', 'KeyW') || this.bh(12) || this._edge(-1); }
  downM() { return this.h('ArrowDown', 'KeyS') || this.bh(13) || this._edge(1); }
  side() { return this.h('ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD') || this.bh(14) || this.bh(15); }
  ok() { return this.h('Enter', 'Space', 'NumpadEnter') || this.bh(0); }
  back() { return this.h('Escape', 'Backspace') || this.bh(1); }
}
