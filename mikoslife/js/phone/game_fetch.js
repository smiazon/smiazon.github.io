// ============================================================================
//  Fetch (2026-12-14, the owner: "in the smiphone make more games"; our own). The park on the mountain: a flag stands somewhere down the
//  lawn, the swing meter runs up and down; tap (or Space) to throw the stick, and the closer it lands to the flag the more it's worth
//  (a perfect one, right on it, 100). The wind leans it. Miko runs it back. Five throws a round.
// ============================================================================
import { FONT, clamp, R, sfx, hud, card, title, keepBest, dogSide, listen } from './gamekit.js';
const THROWS = 5, X0 = 12, X1 = 94;/* (the lawn in units across the screen: 0 m at X0, 100 m at X1) */
export function fetchgame(cv, P) {
  const c = cv.getContext('2d'); let best = P.SET.best.fetch || 0, st = 'title', t = 0, sc = 0, n = 0, ph = 'aim', m = 0, mv = 1, flag = 50, wind = 0, stick = null, dog = { x: 0, face: 1, run: 0, has: 0 }, last = null, endK = 0, line = '', wait = 0;
  const U = () => cv.width / 100, mx = d => X0 + (X1 - X0) * d / 100;
  function round() { flag = Math.round(R(25, 92)); wind = Math.round(R(-8, 8)); m = 0; mv = 1; ph = 'aim'; stick = null; dog.x = 0; dog.has = 0; }
  function reset() { st = 'play'; sc = 0; n = 0; last = null; endK = 0; round(); }
  function end() { st = 'over'; endK = 0; const nb = keepBest(P, 'fetch', sc); best = Math.max(best, sc); line = nb && sc ? 'New best' : sc >= 350 ? 'Good arm' : 'Round over'; sfx(nb && sc ? 'best' : 'over'); }
  function throwNow() { if (st !== 'play' || ph !== 'aim') return; const d = clamp(m * 100 + wind * (0.6 + m * 0.6), 2, 104); stick = { d0: 0, d, k: 0, rot: 0 }; ph = 'fly'; sfx('throw'); }
  function land() { const off = Math.abs(stick.d - flag), pts = Math.max(0, Math.round(100 - off * 6)); sc += pts; last = { pts, off, t: 0 }; n++; ph = 'run'; dog.run = 1; sfx(pts >= 90 ? 'gold' : pts > 0 ? 'thud' : 'thud'); if (pts >= 90) sfx('bark'); }
  function step(dt) { if (ph === 'aim') { m += mv * dt * (0.9 + n * 0.12); if (m > 1) { m = 1; mv = -1; } if (m < 0) { m = 0; mv = 1; } }
    else if (ph === 'fly') { stick.k = Math.min(1, stick.k + dt / (0.6 + stick.d / 160)); stick.rot += dt * 14; if (stick.k >= 1) land(); }
    else if (ph === 'run') { const goal = dog.has ? 0 : stick.d; const d = goal - dog.x, v = 70 * dt; dog.face = d >= 0 ? 1 : -1; if (Math.abs(d) <= v) { dog.x = goal; if (!dog.has) { dog.has = 1; sfx('catch'); } else { ph = 'back'; wait = 0.6; dog.run = 0; } } else dog.x += Math.sign(d) * v; }
    else if (ph === 'back') { if ((wait -= dt) <= 0) { if (n >= THROWS) end(); else round(); } }
    if (last) last.t += dt; }
  function draw(dt) { t += dt; if (st === 'play') step(Math.min(dt, 0.05)); else endK = Math.min(1, endK + dt * 2);
    const W = cv.width, H = cv.height, u = U(), gy = H * 0.72;
    const g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#7ab8e8'); g.addColorStop(1, '#d8ecf0'); c.fillStyle = g; c.fillRect(0, 0, W, gy);
    c.fillStyle = '#9ab8a0'; c.beginPath(); c.moveTo(0, gy); c.quadraticCurveTo(W * 0.35, H * 0.5, W * 0.7, gy - H * 0.06); c.quadraticCurveTo(W * 0.85, gy - H * 0.1, W, gy); c.fill();/* (the mountain) */
    c.fillStyle = 'rgba(255,255,255,.7)'; for (const [cx, cy, r] of [[0.2, 0.18, 6], [0.27, 0.17, 4.5], [0.7, 0.3, 5], [0.76, 0.29, 3.5]]) { c.beginPath(); c.arc(W * cx, H * cy, r * u, 0, 7); c.fill(); }/* (clouds) */
    const gg = c.createLinearGradient(0, gy, 0, H); gg.addColorStop(0, '#6ab04a'); gg.addColorStop(1, '#3a7a34'); c.fillStyle = gg; c.fillRect(0, gy, W, H - gy);
    c.fillStyle = 'rgba(255,255,255,.25)'; for (let d = 0; d <= 100; d += 10) c.fillRect(mx(d) * u, gy + u, u * 0.3, u * (d % 50 ? 1.2 : 2.5));
    c.font = FONT(400, W * 0.028); c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = 'rgba(255,255,255,.6)'; for (const d of [0, 50, 100]) c.fillText(d + ' m', mx(d) * u, gy + u * 3);
    // the flag, its pole and a ring round its foot
    const fx = mx(flag) * u; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = u * 0.3; c.beginPath(); c.ellipse(fx, gy, u * 4, u * 1, 0, 0, 7); c.stroke(); c.fillStyle = '#eee'; c.fillRect(fx - u * 0.25, gy - u * 12, u * 0.5, u * 12);
    c.fillStyle = '#e84a5a'; c.beginPath(); c.moveTo(fx + u * 0.25, gy - u * 12); c.lineTo(fx + u * (4 + Math.sin(t * 6) * 0.5) * (wind >= 0 ? 1 : -1), gy - u * 10.5); c.lineTo(fx + u * 0.25, gy - u * 9); c.fill();
    // the stick: up and over in an arc
    if (stick && !dog.has) { const k = stick.k, d = stick.d * k, h = Math.sin(Math.PI * k) * (8 + stick.d * 0.35), sx = mx(d) * u, sy = gy - h * u - u * 4 * (1 - k); c.save(); c.translate(sx, sy); c.rotate(stick.k < 1 ? stick.rot : 0.1); c.strokeStyle = '#8a5a2a'; c.lineWidth = u * 0.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-u * 2.5, 0); c.lineTo(u * 2.5, 0); c.moveTo(u, 0); c.lineTo(u * 2, -u); c.stroke(); c.restore(); }
    dogSide(c, mx(dog.x) * u, gy, u * 1.15, dog.face, t, { run: ph === 'run' ? 1 : 0, stick: !!dog.has, mouth: ph === 'aim' });
    // the meter and the wind
    if (st === 'play') { const bx = W * 0.1, bw = W * 0.8, by = H * 0.86, bh = u * 3; c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.roundRect(bx, by, bw, bh, bh / 2); c.fill();
      const gm = c.createLinearGradient(bx, 0, bx + bw, 0); gm.addColorStop(0, '#9ae06a'); gm.addColorStop(0.7, '#f8d04a'); gm.addColorStop(1, '#f86a4a'); c.fillStyle = gm; c.beginPath(); c.roundRect(bx, by, Math.max(bh, bw * m), bh, bh / 2); c.fill();
      c.fillStyle = '#fff'; c.fillRect(bx + bw * clamp(flag / 100, 0, 1) - 1, by - u, 2, bh + 2 * u);
      c.font = FONT(400, W * 0.036); c.textAlign = 'left'; c.textBaseline = 'bottom'; c.fillText(wind ? 'Wind ' + (wind > 0 ? 'behind ' : 'against ') + Math.abs(wind) : 'No wind', bx, by - u * 1.5);
      c.textAlign = 'right'; c.fillText('Throw ' + Math.min(THROWS, n + (ph === 'aim' || ph === 'fly' ? 1 : 0)) + ' of ' + THROWS, bx + bw, by - u * 1.5); }
    if (last && last.t < 1.6) { c.globalAlpha = clamp(1.6 - last.t, 0, 1); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(500, W * 0.07); c.fillText(last.pts >= 98 ? 'Right on it' : '+' + last.pts, W / 2, H * 0.3); c.globalAlpha = 1; }
    hud(c, W, H, sc, best);
    if (st === 'title') title(c, W, H, 'Fetch', 'Throw it close to the flag'); else if (st === 'over') card(c, W, H, sc, line, endK); }
  const off = listen(cv, { pointerdown: () => { if (st !== 'play') { if (st === 'title' || endK > 0.6) reset(); return; } throwNow(); } });
  return { tick: draw, key(code, d) { if (!d || !(code === 'Space' || code === 'Enter' || code === 'ArrowUp')) return; if (st === 'play') throwNow(); else if (st === 'title' || endK > 0.6) reset(); }, close: off };
}
