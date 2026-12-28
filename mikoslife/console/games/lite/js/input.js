// Keys, mouse, pad and fingers, all turned into the same few wishes.
import { clamp } from './core.js';
const K = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run' }, ACT = { KeyE: 'use', Enter: 'use', KeyF: 'sniff', KeyC: 'sit', Space: 'hop', Escape: 'pause', KeyP: 'pause', Backquote: 'dev' };
export const inp = {
  mx: 0, my: 0, mag: 0, run: false, dx: 0, dy: 0, kind: 'keys', held: new Set(), hit: new Set(), menu: () => false, nav: () => {}, stick: null, locked: false, sens: 1,
  init(cv) {
    this.cv = cv; const nav = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', KeyE: 'ok', Escape: 'back' };
    addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; this.kind = 'keys'; if (e.code === 'Backquote' && !e.repeat) { this.hit.add('dev'); e.preventDefault(); return; } if (this.menu()) { if (nav[e.code]) { e.preventDefault(); this.nav(nav[e.code]); } return; } if (K[e.code] || ACT[e.code]) e.preventDefault(); if (e.repeat) return; if (K[e.code]) this.held.add(K[e.code]); if (ACT[e.code]) this.hit.add(ACT[e.code]); });
    addEventListener('keyup', (e) => { if (K[e.code]) this.held.delete(K[e.code]); }); addEventListener('blur', () => { this.held.clear(); this.drag = null; });
    cv.addEventListener('mousedown', (e) => { if (this.menu() || this.kind === 'touch') return; this.kind = 'keys'; this.drag = [e.clientX, e.clientY]; if (!document.pointerLockElement && cv.requestPointerLock) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* the drag still works */ } } });
    addEventListener('mouseup', () => { this.drag = null; }); addEventListener('mousemove', (e) => { if (document.pointerLockElement === cv) { this.dx += clamp(e.movementX, -120, 120) * .0024; this.dy += clamp(e.movementY, -120, 120) * .0020; } else if (this.drag) { this.dx += (e.clientX - this.drag[0]) * .005; this.dy += (e.clientY - this.drag[1]) * .004; this.drag = [e.clientX, e.clientY]; } });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === cv; if (this.locked && !on && !this.menu() && this.onUnlock) this.onUnlock(); this.locked = on; });
    // fingers: the left half walks, the right half looks, a small push is a walk and a long one a run
    const T = {}; cv.addEventListener('touchstart', (e) => { if (this.menu()) return; e.preventDefault(); this.kind = 'touch'; for (const t of e.changedTouches) T[t.identifier] = { x: t.clientX, y: t.clientY, l: t.clientX < innerWidth * .45, lx: t.clientX, ly: t.clientY }; }, { passive: false });
    cv.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) { const q = T[t.identifier]; if (!q) continue; if (q.l) { const dx = t.clientX - q.x, dy = t.clientY - q.y, d = Math.hypot(dx, dy), m = clamp(d / 62); this.stick = d < 8 ? null : { x: dx / d * m, y: -dy / d * m, r: d > 84, ox: q.x, oy: q.y }; } else { this.dx += (t.clientX - q.lx) * .006; this.dy += (t.clientY - q.ly) * .005; q.lx = t.clientX; q.ly = t.clientY; } } }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) { if (T[t.identifier]?.l) this.stick = null; delete T[t.identifier]; } }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
  },
  lock() { if (this.quiet || this.kind !== 'keys' || document.pointerLockElement || !this.cv?.requestPointerLock || matchMedia('(pointer:coarse)').matches) return; try { const p = this.cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* a click does it later */ } },
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); },
  read(dt) {
    let x = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0), y = (this.held.has('up') ? 1 : 0) - (this.held.has('down') ? 1 : 0), run = this.held.has('run'); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (this.stick) { x = this.stick.x; y = this.stick.y; run = this.stick.r; }
    const p = [...(navigator.getGamepads?.() || [])].find((q) => q && q.connected && q.axes.length >= 4);
    if (p) { const dz = (v) => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, ax = dz(p.axes[0]), ay = -dz(p.axes[1]), bx = dz(p.axes[2]), by = dz(p.axes[3]), B = p.buttons.map((b) => b.pressed || b.value > .4), was = this.pb || []; if (B.some(Boolean) || ax || ay || bx || by) this.kind = 'pad'; const press = (i) => B[i] && !was[i];
      if (this.menu()) { this.rep = (this.rep || 0) - dt; const d = B[12] || ay > .6 ? 'up' : B[13] || ay < -.6 ? 'down' : B[14] || ax < -.6 ? 'left' : B[15] || ax > .6 ? 'right' : null; if (d && (d !== this.last || this.rep < 0)) { this.nav(d); this.rep = d === this.last ? .12 : .38; } this.last = d; if (press(0)) this.nav('ok'); if (press(1) || press(9)) this.nav('back'); }
      else { if (ax || ay) { x = ax; y = ay; run = run || B[7] || B[10]; } this.dx += bx * Math.abs(bx) * dt * 3.0; this.dy += by * Math.abs(by) * dt * 2.0; if (press(0)) this.hit.add('use'); if (press(2)) this.hit.add('sniff'); if (press(1)) this.hit.add('sit'); if (press(3)) this.hit.add('hop'); if (press(9)) this.hit.add('pause'); if (press(8)) this.hit.add('dev'); } this.pb = B; }
    if (this.menu()) { x = y = 0; run = false; } this.mx = x; this.my = y; this.mag = Math.min(1, Math.hypot(x, y)); this.run = run;
  },
  take(a) { const h = this.hit.has(a); this.hit.delete(a); return h; }
};
