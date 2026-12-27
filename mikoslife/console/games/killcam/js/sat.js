// What moves behind the menus: a satellite picture of the town with every yard in it (art/sat.jpg, made by art/make_sat.py), a camera that
// glides from yard to yard, and what is drawn on the glass over it: grid, ticks, coordinates, a target, a sweep of light, dust, dirt.
import { mapOf } from './data.js';
import { rand } from './art.js';

const IW = 3600, IH = 2400, YARD = 548; // the picture, and one yard in it
const AT = { sunflower: [3300, 300], plaza: [900, 300], pool: [2100, 300], starry: [670, 900], crosswalk: [1870, 900], depot: [2470, 900], tide: [3410, 1500], wash: [1610, 1500], ring: [2210, 1500], snow: [580, 2100], lock: [2380, 2100], lot: [330, 1500] };
const FONT = '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", sans-serif', LIGHT = '226,236,222';
const wrap = (d, n) => ((d + n / 2) % n + n) % n - n / 2, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createSat(bg, fx) {
  const b = bg.getContext('2d', { alpha: false }), f = fx.getContext('2d');
  let pat = null, haze = null, w = 0, h = 0, on = false, t = 0, dirtT = 0, still = false;
  const cam = { x: 670, y: 900, z: 0.9, r: -0.22, vx: 0, vy: 0 }, to = { x: 670, y: 900, z: 1, r: -0.22 }; let spot = 'starry', label = null, lock = 0, side = 0.64;
  const img = new Image(); img.onload = () => { pat = b.createPattern(img, 'repeat'); }; img.src = 'art/sat.jpg';
  // haze: soft noise that repeats
  { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = rand(4); for (let i = 0; i < 46; i++) { const cx = r() * 512, cy = r() * 512, q = 50 + r() * 120, a = 0.05 + r() * 0.1; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, q); g.addColorStop(0, `rgba(170,184,180,${a})`); g.addColorStop(1, 'rgba(170,184,180,0)'); x.fillStyle = g; x.fillRect(cx + ox - q, cy + oy - q, q * 2, q * 2); } } haze = b.createPattern(c, 'repeat'); }
  const sweep = document.createElement('canvas'); sweep.width = 256; sweep.height = 1; { const x = sweep.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(230,240,226,0)'); g.addColorStop(0.8, 'rgba(230,240,226,.09)'); g.addColorStop(0.97, 'rgba(240,248,236,.2)'); g.addColorStop(1, 'rgba(230,240,226,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 1); }
  const mote = document.createElement('canvas'); mote.width = mote.height = 32; { const x = mote.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(236,242,230,.8)'); g.addColorStop(0.3, 'rgba(236,242,230,.3)'); g.addColorStop(1, 'rgba(236,242,230,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  const dust = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), s: 1.5 + Math.random() ** 3 * 9, v: 0.004 + Math.random() * 0.012, p: Math.random() * 6.28 })), dirt = Array.from({ length: 5 }, () => ({ on: false, x: 0, y: 0, a: 0, s: 1, hair: false }));

  function resize() {
    const cw = innerWidth, ch = innerHeight; if (cw === w && ch === h) return; w = cw; h = ch; const q = Math.min(1, 1100 / w); // a little soft on purpose, and cheap
    bg.width = Math.round(w * q); bg.height = Math.round(h * q); const d = Math.min(1.5, devicePixelRatio || 1, Math.max(1, 2200 / w)); fx.width = Math.round(w * d); fx.height = Math.round(h * d);
  }
  const k = () => 0.8 * h / YARD * cam.z; // picture pixels to screen pixels
  function frame(dt) {
    if (!on) return; resize(); t += dt; if (still) dt = 0;
    // the glide: up a little on the way, never quite still at the end
    const ex = wrap(to.x - cam.x, IW), ey = wrap(to.y - cam.y, IH), far = Math.hypot(ex, ey); cam.x += ex * (1 - Math.exp(-3.1 * dt)); cam.y += ey * (1 - Math.exp(-3.1 * dt)); cam.x = (cam.x + IW) % IW; cam.y = (cam.y + IH) % IH;
    cam.z = damp(cam.z, to.z * (1 - Math.min(0.34, far / 3800)), 2.4, dt); cam.r = damp(cam.r, to.r + Math.sin(t * 0.05) * 0.02, 1.6, dt); lock = far < 50 ? Math.min(1, lock + dt * 2.6) : Math.max(0, lock - dt * 6);
    const sx = Math.sin(t * 0.083) * 26, sy = Math.cos(t * 0.061) * 18;
    b.setTransform(1, 0, 0, 1, 0, 0); if (!pat) { b.fillStyle = '#1a2122'; b.fillRect(0, 0, bg.width, bg.height); } else {
      const q = bg.width / w; pat.setTransform(pic(q, 1, sx, sy)); b.fillStyle = pat; b.fillRect(0, 0, bg.width, bg.height);
      if (haze) { haze.setTransform(pic(q * 1, 2.6, sx + t * 9, sy + t * 3)); b.fillStyle = haze; b.fillRect(0, 0, bg.width, bg.height); }
    }
    glass(dt, sx, sy);
  }
  // the matrix that lays the picture under the screen, `s` times nearer
  const pm = new DOMMatrix(); function pic(q, s, dx, dy) { const z = k() * s * q, c = Math.cos(cam.r) * z, n = Math.sin(cam.r) * z, ox = cam.x + dx, oy = cam.y + dy; pm.a = c; pm.b = n; pm.c = -n; pm.d = c; pm.e = w * side * q - (ox * c - oy * n); pm.f = h * 0.5 * q - (ox * n + oy * c); return pm; }

  function glass(dt, sx, sy) {
    const d = fx.width / w, u = Math.max(1, h / 720); f.setTransform(d, 0, 0, d, 0, 0); f.clearRect(0, 0, w, h);
    // grid: it follows the camera at half the speed of the ground
    const g = 150 * u, gx = -((cam.x + sx) * 0.5 % g + g) % g, gy = -((cam.y + sy) * 0.5 % g + g) % g; f.lineWidth = 1; f.strokeStyle = `rgba(${LIGHT},.075)`; f.beginPath();
    for (let x = gx; x < w; x += g) { const p = Math.round(x) + 0.5; f.moveTo(p, 0); f.lineTo(p, h); } for (let y = gy; y < h; y += g) { const p = Math.round(y) + 0.5; f.moveTo(0, p); f.lineTo(w, p); } f.stroke();
    f.strokeStyle = `rgba(${LIGHT},.3)`; f.beginPath(); for (let x = gx; x < w; x += g) for (let y = gy; y < h; y += g) { const p = Math.round(x) + 0.5, q = Math.round(y) + 0.5; f.moveTo(p - 4, q); f.lineTo(p + 5, q); f.moveTo(p, q - 4); f.lineTo(p, q + 5); } f.stroke();
    // coordinates along the top edge
    f.font = `500 ${Math.round(11 * u)}px ${FONT}`; f.fillStyle = `rgba(${LIGHT},.42)`; f.textAlign = 'left'; f.textBaseline = 'top'; for (let x = gx, i = 0; x < w; x += g, i++) f.fillText(num(73, (cam.x + (x - w * side) / k()) * 0.00021), x + 5, 7 * u);
    f.textAlign = 'right'; for (let y = gy; y < h - 60 * u; y += g) if (y > 30 * u) f.fillText(num(45, (cam.y + (y - h / 2) / k()) * 0.00021), w - 8 * u, y + 4);
    if (label) target(sx, sy, u);
    // light, dust, dirt
    const sw = (t % 8.5) / 3.2; if (sw < 1.2 && !still) f.drawImage(sweep, (sw * 1.3 - 0.4) * w, 0, w * 0.36, h);
    for (const o of dust) { o.y -= o.v * dt; o.x += Math.sin(t * 0.3 + o.p) * 0.004 * dt; if (o.y < -0.03) { o.y = 1.03; o.x = Math.random(); } f.globalAlpha = 0.22 + 0.2 * Math.sin(t * 0.7 + o.p); const s = o.s * u; f.drawImage(mote, o.x * w - s, o.y * h - s, s * 2, s * 2); } f.globalAlpha = 1;
    if (!still) { dirtT -= dt; if (dirtT < 0) { dirtT = 1 / 14; for (const o of dirt) { o.on = Math.random() < 0.055; o.x = Math.random() * w; o.y = Math.random() * h; o.a = Math.random() * 6.28; o.s = (4 + Math.random() * 16) * u; o.hair = Math.random() < 0.45; } }
      for (const o of dirt) if (o.on) { if (o.hair) { f.strokeStyle = 'rgba(8,10,10,.5)'; f.lineWidth = 1.2; f.beginPath(); f.arc(o.x, o.y, o.s * 1.6, o.a, o.a + 1.5); f.stroke(); } else { f.fillStyle = 'rgba(6,8,8,.42)'; f.beginPath(); f.ellipse(o.x, o.y, o.s * 0.22, o.s * 0.13, o.a, 0, 6.28); f.fill(); } } }
  }
  const num = (base, v) => { const q = base + ((v % 1) + 1) % 1; return `${Math.floor(q)}.${String(Math.floor((q % 1) * 1e5)).padStart(5, '0')}`; };
  // four corners closing on the yard, its name and where it is
  function target(sx, sy, u) {
    const p = AT[spot] || AT.starry, s = k(), c = Math.cos(cam.r) * s, n = Math.sin(cam.r) * s, dx = wrap(p[0] - cam.x, IW) - sx, dy = wrap(p[1] - cam.y, IH) - sy, x = w * side + dx * c - dy * n, y = h * 0.5 + dx * n + dy * c, a = lock * lock * (3 - 2 * lock), r = YARD / 2 * s * (1.02 + (1 - a) * 0.22);
    if (a <= 0) return; f.globalAlpha = a; f.strokeStyle = `rgba(${LIGHT},.16)`; f.lineWidth = 1; f.beginPath(); f.moveTo(0, Math.round(y) + 0.5); f.lineTo(w, Math.round(y) + 0.5); f.moveTo(Math.round(x) + 0.5, 0); f.lineTo(Math.round(x) + 0.5, h); f.stroke();
    f.save(); f.translate(x, y); f.rotate(cam.r); f.strokeStyle = `rgba(${LIGHT},.85)`; f.lineWidth = 2 * u; const l = r * 0.13; f.beginPath(); for (const i of [-1, 1]) for (const j of [-1, 1]) { f.moveTo(i * r, j * (r - l)); f.lineTo(i * r, j * r); f.lineTo(i * (r - l), j * r); } f.stroke();
    f.strokeStyle = 'rgba(244,210,76,.9)'; f.lineWidth = 1.5 * u; f.beginPath(); f.arc(0, 0, 13 * u, 0, 6.29); f.moveTo(-22 * u, 0); f.lineTo(-7 * u, 0); f.moveTo(22 * u, 0); f.lineTo(7 * u, 0); f.moveTo(0, -22 * u); f.lineTo(0, -7 * u); f.moveTo(0, 22 * u); f.lineTo(0, 7 * u); f.stroke(); f.restore();
    const tx = x + 30 * u, ty = y - 12 * u; f.textAlign = 'left'; f.textBaseline = 'alphabetic'; f.font = `700 ${Math.round(21 * u)}px ${FONT}`; const T = label[0].toUpperCase(), sub = label[1] || '', N = Math.ceil(T.length * a); f.shadowColor = 'rgba(0,0,0,.9)'; f.shadowBlur = 8; f.fillStyle = '#eef4ea'; f.fillText(T.slice(0, N), tx, ty); f.font = `500 ${Math.round(14 * u)}px ${FONT}`; f.fillStyle = 'rgba(244,210,76,.95)'; if (sub) f.fillText(sub, tx, ty + 34 * u); f.shadowBlur = 0; f.globalAlpha = 1;
  }
  return {
    frame, get on() { return on; },
    show(v) { on = v; bg.style.display = fx.style.display = v ? 'block' : 'none'; },
    // look at a yard. z: nearer or farther. lab: [name, line] draws the target, null hides it
    look(id, z = 1, lab = null, at = 0.64) { id = AT[id] ? id : 'lot'; if (id !== spot) lock = 0; spot = id; to.x = AT[id][0]; to.y = AT[id][1]; to.z = z; to.r = [-0.22, 0.16, -0.12, 0.24][id.length % 4]; label = lab; side = at; },
    settle() { cam.x = to.x; cam.y = to.y; cam.z = to.z; cam.r = to.r; lock = 1; }, set still(v) { still = v; }, name: (id) => mapOf(id).name,
  };
}
