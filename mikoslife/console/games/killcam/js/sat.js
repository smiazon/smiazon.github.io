// What moves behind the menus: a satellite picture of the town with every yard in it (art/sat.jpg, made by art/make_sat.py), a camera that
// glides from yard to yard, four thin corners round the one that is chosen, and a little dust.
import { mapOf } from './data.js';
import { rand } from './art.js';

const IW = 3600, IH = 2400, YARD = 548; // the picture, and one yard in it
const AT = { sunflower: [3300, 300], plaza: [900, 300], pool: [2100, 300], starry: [670, 900], crosswalk: [1870, 900], depot: [2470, 900], tide: [3410, 1500], wash: [1610, 1500], ring: [2210, 1500], snow: [580, 2100], lock: [2380, 2100], lot: [330, 1500], kilns: [1270, 900], dive: [1500, 300], whale: [1010, 1500], jacques: [2980, 2100], clock: [300, 300], silo: [2810, 1500], flat: [2700, 300], chernobyl: [1270, 900], catacombs: [1010, 1500], walled: [1500, 300], area51: [2380, 2100], oldport: [1610, 1500] }; // the new five stand where the ones that were put away stood
const LATE = ['flat', 'chernobyl', 'catacombs', 'walled', 'area51', 'oldport'].map((id) => [id, `art/sat_${id}.jpg`]); // yards laid over the picture afterwards, 572 across
const FONT = '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", sans-serif', LIGHT = '226,236,222';
const wrap = (d, n) => ((d + n / 2) % n + n) % n - n / 2, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createSat(bg, fx) {
  const b = bg.getContext('2d', { alpha: false }), f = fx.getContext('2d');
  let pat = null, haze = null, w = 0, h = 0, on = false, t = 0, still = false;
  const cam = { x: 670, y: 900, z: 0.9, r: -0.22, vx: 0, vy: 0 }, to = { x: 670, y: 900, z: 1, r: -0.22 }; let spot = 'starry', label = null, lock = 0, side = 0.64;
  const img = new Image(); img.onload = () => { pat = b.createPattern(img, 'repeat'); }; img.src = 'art/sat.jpg';
  const late = LATE.map(([id, src]) => { const i = new Image(); i.src = src; return [AT[id], i]; });
  // haze: soft noise that repeats
  { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = rand(4); for (let i = 0; i < 46; i++) { const cx = r() * 512, cy = r() * 512, q = 50 + r() * 120, a = 0.05 + r() * 0.1; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, q); g.addColorStop(0, `rgba(170,184,180,${a})`); g.addColorStop(1, 'rgba(170,184,180,0)'); x.fillStyle = g; x.fillRect(cx + ox - q, cy + oy - q, q * 2, q * 2); } } haze = b.createPattern(c, 'repeat'); }
  const mote = document.createElement('canvas'); mote.width = mote.height = 32; { const x = mote.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(236,242,230,.8)'); g.addColorStop(0.3, 'rgba(236,242,230,.3)'); g.addColorStop(1, 'rgba(236,242,230,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  const dust = Array.from({ length: 18 }, () => ({ x: Math.random(), y: Math.random(), s: 1.5 + Math.random() ** 3 * 9, v: 0.004 + Math.random() * 0.012, p: Math.random() * 6.28 }));

  function resize() {
    const cw = innerWidth, ch = innerHeight; if (cw === w && ch === h) return; w = cw; h = ch; const q = Math.min(1, 1100 / w); // a little soft on purpose, and cheap
    bg.width = Math.round(w * q); bg.height = Math.round(h * q); const d = Math.min(1.5, devicePixelRatio || 1, Math.max(1, 2200 / w)); fx.width = Math.round(w * d); fx.height = Math.round(h * d);
  }
  const k = () => 0.8 * h / YARD * cam.z; // picture pixels to screen pixels
  function frame(dt) {
    if (!on) return; resize(); t += dt; if (still) dt = 0;
    // the glide: up a little on the way, never quite still at the end
    const ex = wrap(to.x - cam.x, IW), ey = wrap(to.y - cam.y, IH), far = Math.hypot(ex, ey); cam.x += ex * (1 - Math.exp(-2 * dt)); cam.y += ey * (1 - Math.exp(-2 * dt)); cam.x = (cam.x + IW) % IW; cam.y = (cam.y + IH) % IH;
    cam.z = damp(cam.z, to.z * (1 - Math.min(0.34, far / 3800)), 1.6, dt); cam.r = damp(cam.r, to.r + Math.sin(t * 0.05) * 0.02, 1.6, dt); lock = far < 50 ? Math.min(1, lock + dt * 1.5) : Math.max(0, lock - dt * 4);
    const sx = Math.sin(t * 0.083) * 26, sy = Math.cos(t * 0.061) * 18;
    b.setTransform(1, 0, 0, 1, 0, 0); if (!pat) { b.fillStyle = '#1a2122'; b.fillRect(0, 0, bg.width, bg.height); } else {
      const q = bg.width / w; pat.setTransform(pic(q, 1, sx, sy)); b.fillStyle = pat; b.fillRect(0, 0, bg.width, bg.height);
      b.setTransform(pic(q, 1, sx, sy)); for (const [p, i] of late) if (i.complete && i.naturalWidth) b.drawImage(i, cam.x + wrap(p[0] - cam.x, IW) - 286, cam.y + wrap(p[1] - cam.y, IH) - 286, 572, 572); b.setTransform(1, 0, 0, 1, 0, 0);
      if (haze) { haze.setTransform(pic(q * 1, 2.6, sx + t * 9, sy + t * 3)); b.fillStyle = haze; b.fillRect(0, 0, bg.width, bg.height); }
    }
    glass(dt, sx, sy);
  }
  // the matrix that lays the picture under the screen, `s` times nearer
  const pm = new DOMMatrix(); function pic(q, s, dx, dy) { const z = k() * s * q, c = Math.cos(cam.r) * z, n = Math.sin(cam.r) * z, ox = cam.x + dx, oy = cam.y + dy; pm.a = c; pm.b = n; pm.c = -n; pm.d = c; pm.e = w * side * q - (ox * c - oy * n); pm.f = h * 0.5 * q - (ox * n + oy * c); return pm; }

  function glass(dt, sx, sy) {
    const d = fx.width / w, u = Math.max(1, h / 720); f.setTransform(d, 0, 0, d, 0, 0); f.clearRect(0, 0, w, h);
    if (label) target(sx, sy, u);
    for (const o of dust) { o.y -= o.v * dt; o.x += Math.sin(t * 0.3 + o.p) * 0.004 * dt; if (o.y < -0.03) { o.y = 1.03; o.x = Math.random(); } f.globalAlpha = 0.22 + 0.2 * Math.sin(t * 0.7 + o.p); const s = o.s * u; f.drawImage(mote, o.x * w - s, o.y * h - s, s * 2, s * 2); } f.globalAlpha = 1;
  }
  // four corners closing on the yard, its name and where it is
  function target(sx, sy, u) {
    const p = AT[spot] || AT.starry, s = k(), c = Math.cos(cam.r) * s, n = Math.sin(cam.r) * s, dx = wrap(p[0] - cam.x, IW) - sx, dy = wrap(p[1] - cam.y, IH) - sy, x = w * side + dx * c - dy * n, y = h * 0.5 + dx * n + dy * c, a = lock * lock * (3 - 2 * lock), r = YARD / 2 * s * (1.02 + (1 - a) * 0.22);
    if (a <= 0) return; f.globalAlpha = a; f.save(); f.translate(x, y); f.rotate(cam.r); f.strokeStyle = `rgba(${LIGHT},.7)`; f.lineWidth = 1; const l = r * 0.09; f.beginPath(); for (const i of [-1, 1]) for (const j of [-1, 1]) { f.moveTo(i * r, j * (r - l)); f.lineTo(i * r, j * r); f.lineTo(i * (r - l), j * r); } f.stroke(); f.restore();
    f.globalAlpha = 1;
  }
  return {
    frame, get on() { return on; },
    show(v) { on = v; bg.style.display = fx.style.display = v ? 'block' : 'none'; },
    // look at a yard. z: nearer or farther. lab: [name, line] draws the target, null hides it
    look(id, z = 1, lab = null, at = 0.64) { id = AT[id] ? id : 'lot'; if (id !== spot) lock = 0; spot = id; to.x = AT[id][0]; to.y = AT[id][1]; to.z = z; to.r = [-0.22, 0.16, -0.12, 0.24][id.length % 4]; label = lab; side = at; },
    settle() { cam.x = to.x; cam.y = to.y; cam.z = to.z; cam.r = to.r; lock = 1; }, set still(v) { still = v; }, name: (id) => mapOf(id).name,
  };
}
