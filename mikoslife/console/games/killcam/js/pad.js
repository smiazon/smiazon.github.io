// A controller, read once a frame. Sticks have a round dead zone; triggers count as buttons.
const B = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, ls: 10, rs: 11, up: 12, down: 13, left: 14, right: 15 };
export const pad = { active: false, mx: 0, my: 0, lx: 0, ly: 0, hit: {}, up: {}, held: {} };
export function pollPad() {
  const g = navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected && p.mapping === 'standard') : null;
  pad.hit = {}; pad.up = {};
  if (!g) { pad.mx = pad.my = pad.lx = pad.ly = 0; pad.held = {}; return; }
  const dz = (x, y) => { const l = Math.hypot(x, y); if (l < 0.16) return [0, 0]; const k = Math.min(1, (l - 0.16) / 0.8) / l; return [x * k, y * k]; };
  const [a, b] = dz(g.axes[0] || 0, g.axes[1] || 0), [c, d] = dz(g.axes[2] || 0, g.axes[3] || 0);
  pad.mx = a; pad.my = -b; pad.lx = c; pad.ly = d;
  for (const k in B) { const q = g.buttons[B[k]], on = !!q && (q.pressed || q.value > 0.4); if (on && !pad.held[k]) pad.hit[k] = true; if (!on && pad.held[k]) pad.up[k] = true; pad.held[k] = on; }
  if (a || b || c || d || Object.keys(pad.hit).length) pad.active = true;
}
window.addEventListener('mousemove', (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) pad.active = false; }, { passive: true });
