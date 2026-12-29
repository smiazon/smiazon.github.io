// One soft cursor for everything: mouse, finger, arrows or a pad's stick move it, press and hold is the only verb.
export const I = { x: 800, y: 450, dx: 0, dy: 0, down: false, hit: false, up: false, idle: 0, touch: false, keys: {}, menu: [], esc: false, ox: 800, oy: 450, held: 0, speed: 0, show: 0, type: 0, ax: 0, byPad: false, sim: null, near: 0, tap: false, moved: 0, dev: false };
const nav = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }; let raw = null, pd = false, kd = false, gd = false, was = false, pad0 = 0, nav0 = 0, ex = false, quick = false, first = null; /* quick: a tap that came and went between two frames still counts */
export const wake = (f) => { first = f; };
export function bindInput(view, toPage) {
  const go = (e) => { const p = toPage(e.clientX, e.clientY); raw = p; I.touch = e.pointerType === 'touch'; I.byPad = false; I.gp = false; };
  view.addEventListener('pointermove', (e) => { go(e); }); view.addEventListener('pointerdown', (e) => { view.focus(); go(e); pd = quick = true; if (I.touch) { I.x = I.ox = raw[0]; I.y = I.oy = raw[1]; } try { view.setPointerCapture(e.pointerId); } catch (_) { /* fine */ } first?.(); e.preventDefault(); });
  for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(q, () => { pd = false; }); view.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => { I.gp = false; if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.repeat) I.type++; if (e.code === 'F1' || e.code === 'Home' || e.metaKey || e.ctrlKey) return; if (nav[e.code] || ['Space', 'Enter', 'Escape', 'Backspace'].includes(e.code)) e.preventDefault(); I.keys[e.code] = true; first?.(); if (e.repeat) return; if (nav[e.code]) I.menu.push(nav[e.code]); if (e.code === 'Escape' || e.code === 'KeyP') ex = true; if (e.code === 'Backquote' || e.key === '`') I.dev = true; if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { kd = quick = true; I.menu.push('ok'); } });
  addEventListener('keyup', (e) => { I.keys[e.code] = false; if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') kd = false; });
  addEventListener('blur', () => { I.keys = {}; pd = kd = quick = false; });
}
let vx = 0, vy = 0;
export function readInput(dt, W, H) {
  I.esc = ex; ex = false; let ax = 0, ay = 0; for (const k in nav) if (I.keys[k]) { if (nav[k] === 'left') ax--; if (nav[k] === 'right') ax++; if (nav[k] === 'up') ay--; if (nav[k] === 'down') ay++; } I.ax = Math.sign(ax);
  gd = false; const P = navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected) : null;
  if (P) { const f = (v) => Math.abs(v) < .16 ? 0 : v; ax += f(P.axes[0] || 0) + f(P.axes[2] || 0); ay += f(P.axes[1] || 0) + f(P.axes[3] || 0); const b = (i) => !!P.buttons[i]?.pressed; gd = b(0) || b(5) || b(7); const m = (b(0) ? 1 : 0) | (b(1) ? 2 : 0) | (b(9) ? 4 : 0) | (b(12) ? 8 : 0) | (b(13) ? 16 : 0) | (b(14) ? 32 : 0) | (b(15) ? 64 : 0), ed = m & ~pad0; pad0 = m; if (m) first?.(); if (m || Math.hypot(P.axes[0] || 0, P.axes[1] || 0) > .3) I.gp = true; if (ed & 1) I.menu.push('ok'); if (ed & 6) I.esc = true; if (ed & 8) I.menu.push('up'); if (ed & 16) I.menu.push('down'); if (ed & 32) I.menu.push('left'); if (ed & 64) I.menu.push('right');
    const n0 = Math.abs(P.axes[1] || 0) > .6 ? Math.sign(P.axes[1]) * 2 : Math.abs(P.axes[0] || 0) > .6 ? Math.sign(P.axes[0]) : 0; if (n0 !== nav0 && n0) I.menu.push(n0 === 2 ? 'down' : n0 === -2 ? 'up' : n0 > 0 ? 'right' : 'left'); nav0 = n0; }
  if (Math.abs(ax) > .3) I.ax = Math.sign(ax); const px = I.x, py = I.y, l = Math.hypot(ax, ay);
  if (l > .1) { const m = Math.min(1, l), sp = I.keys.ShiftLeft ? 330 : 760; vx += (ax / l * m * sp - vx) * Math.min(1, dt * 9); vy += (ay / l * m * sp - vy) * Math.min(1, dt * 9); I.x += vx * dt; I.y += vy * dt; raw = null; I.byPad = true; I.show = 1; } else { vx = vy = 0; }
  if (raw) { I.x = raw[0]; I.y = raw[1]; } I.x = Math.min(W, Math.max(0, I.x)); I.y = Math.min(H, Math.max(0, I.y)); I.dx = I.x - px; I.dy = I.y - py;
  if (I.sim) { const j = I.sim.down && !was; I.dx = j ? 0 : I.sim.x - px; I.dy = j ? 0 : I.sim.y - py; I.x = I.sim.x; I.y = I.sim.y; }
  I.down = I.sim ? I.sim.down : pd || kd || gd || quick; quick = false; I.hit = I.down && !was; I.up = !I.down && was; was = I.down; const m = Math.hypot(I.dx, I.dy); I.speed = I.speed * .7 + (m / Math.max(dt, .001)) * .3;
  if (I.hit) { I.ox = I.x; I.oy = I.y; I.held = 0; I.moved = 0; } if (I.down) { I.held += dt; I.moved += m; } I.tap = I.up && I.held < .35 && I.moved < 26; I.idle = I.down || m > 1.5 || I.hit ? 0 : I.idle + dt; I.show = Math.max(0, I.show - dt * .05); if (m > 1) I.show = 1;
}
export const near = (x, y, r) => (I.x - x) ** 2 + (I.y - y) ** 2 < r * r;
