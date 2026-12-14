// ============================================================================
//  Treat Rain (2026-12-14, the owner: "in the smiphone make more games"; our own). Treats tip off the bakery's awning on a windy evening:
//  Miko runs under them, mouth open. A biscuit is 1, a bone 3, a gold biscuit 10; an onion costs one of her three hearts. 45 seconds.
//  Left and right (or drag a finger, or hold a side). Faster as it goes.
// ============================================================================
import { FONT, clamp, R, sfx, hud, card, title, keepBest, dogSide, bone, at, listen } from './gamekit.js';
const KINDS = [{ p: 1, w: 0.5 }, { p: 3, w: 0.25 }, { p: 10, w: 0.05 }, { p: -1, w: 0.2 }], TIME = 45;
export function treats(cv, P) {
  const c = cv.getContext('2d'); let best = P.SET.best.treats || 0, st = 'title', t = 0, T = 0, sc = 0, lives = 3, mx = 50, vx = 0, face = 1, keys = { l: 0, r: 0 }, aim = null, spawn = 0, items = [], pops = [], endK = 0, line = '', mouth = 0, hurt = 0;
  const U = () => cv.width / 100;
  function reset() { st = 'play'; T = TIME; sc = 0; lives = 3; mx = 50; vx = 0; items.length = 0; pops.length = 0; spawn = 0.4; endK = 0; }
  function end() { st = 'over'; endK = 0; const nb = keepBest(P, 'treats', sc); best = Math.max(best, sc); line = nb && sc ? 'New best' : lives ? 'Time' : 'Too many onions'; sfx(nb && sc ? 'best' : 'over'); }
  function pick() { let r = Math.random(); for (let i = 0; i < KINDS.length; i++) { if ((r -= KINDS[i].w) < 0) return i; } return 0; }
  function step(dt) { const H = cv.height / U(), lvl = 1 - T / TIME;
    T -= dt; if (T <= 0) { T = 0; end(); return; }
    let want = (keys.r - keys.l) * 70; if (aim !== null) want = clamp((aim - mx) * 9, -90, 90); vx += (want - vx) * Math.min(1, dt * 12); mx = clamp(mx + vx * dt, 9, 91); if (Math.abs(vx) > 3) face = Math.sign(vx);
    if ((spawn -= dt) <= 0) { spawn = R(0.35, 0.75) * (1 - lvl * 0.45); const k = pick(); items.push({ x: R(8, 92), y: -6, vy: R(28, 38) * (1 + lvl * 0.8), vx: R(-6, 6), k, r: R(0, 6), vr: R(-3, 3) }); }
    const my = H - 14; mouth = Math.max(0, mouth - dt * 4); hurt = Math.max(0, hurt - dt * 2);
    for (let i = items.length - 1; i >= 0; i--) { const o = items[i]; o.vy += 20 * dt; o.y += o.vy * dt; o.x = clamp(o.x + o.vx * dt, 4, 96); o.r += o.vr * dt;
      if (Math.abs(o.y - my) < 5 && Math.abs(o.x - (mx + face * 7.5)) < 7) { items.splice(i, 1); const K = KINDS[o.k];
        if (K.p < 0) { lives--; hurt = 1; sfx('yuck'); if (lives <= 0) { end(); return; } } else { sc += K.p; mouth = 1; sfx(o.k === 2 ? 'gold' : 'catch'); }
        pops.push({ x: o.x, y: o.y, s: K.p < 0 ? '' : '+' + K.p, t: 0 }); continue; }
      if (o.y > H + 8) items.splice(i, 1); }
    for (let i = pops.length - 1; i >= 0; i--) if ((pops[i].t += dt) > 0.7) pops.splice(i, 1); }
  function treat(x, y, u, k, r) { c.save(); c.translate(x, y); c.rotate(r);
    if (k === 0) { c.fillStyle = '#d9a35a'; c.beginPath(); c.roundRect(-2.6 * u, -1.6 * u, 5.2 * u, 3.2 * u, 0.8 * u); c.fill(); c.fillStyle = '#9a6a2e'; for (const [a, b] of [[-1.3, -0.5], [0, 0.4], [1.3, -0.5]]) { c.beginPath(); c.arc(a * u, b * u, 0.3 * u, 0, 7); c.fill(); } }
    else if (k === 1) bone(c, 0, 0, 2.4 * u);
    else if (k === 2) { c.shadowColor = '#ffd84a'; c.shadowBlur = 3 * u; c.fillStyle = '#ffd24a'; c.beginPath(); c.roundRect(-2.6 * u, -1.6 * u, 5.2 * u, 3.2 * u, 0.8 * u); c.fill(); c.shadowBlur = 0; c.fillStyle = '#fff6c8'; c.fillRect(-1.8 * u, -1 * u, 1.2 * u, 0.5 * u); }
    else { c.fillStyle = '#9a5ab0'; c.beginPath(); c.moveTo(0, -3 * u); c.quadraticCurveTo(2.8 * u, -0.6 * u, 0, 2.2 * u); c.quadraticCurveTo(-2.8 * u, -0.6 * u, 0, -3 * u); c.fill();
      c.strokeStyle = '#e8d0f0'; c.lineWidth = 0.3 * u; c.beginPath(); c.moveTo(0, -2.6 * u); c.lineTo(0, 1.8 * u); c.stroke(); c.strokeStyle = '#6a8a3a'; c.lineWidth = 0.5 * u; c.beginPath(); c.moveTo(0, -3 * u); c.lineTo(0.6 * u, -4.4 * u); c.stroke(); }
    c.restore(); }
  function draw(dt) { t += dt; if (st === 'play') step(Math.min(dt, 0.05)); else endK = Math.min(1, endK + dt * 2);
    const W = cv.width, H = cv.height, u = U();
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f0a06a'); g.addColorStop(0.55, '#c86a7a'); g.addColorStop(1, '#4a3a6a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // the bakery: a striped awning across the top, a window glow, the pavement
    c.fillStyle = '#3a2a3a'; c.fillRect(0, H * 0.22, W, H * 0.5); for (const wx of [0.12, 0.58]) { const gw = c.createLinearGradient(0, H * 0.3, 0, H * 0.55); gw.addColorStop(0, '#ffd890'); gw.addColorStop(1, '#e89a50'); c.fillStyle = gw; c.fillRect(W * wx, H * 0.3, W * 0.3, H * 0.25);
      c.fillStyle = '#a8642e'; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(W * (wx + 0.06 + i * 0.09), H * 0.5, W * 0.04, H * 0.014, 0, 0, 7); c.fill(); } c.fillStyle = '#6a3a2a'; c.fillRect(W * wx, H * 0.515, W * 0.3, H * 0.006); c.fillRect(W * (wx + 0.148), H * 0.3, W * 0.006, H * 0.25); }/* (the bakery's windows: warm, loaves on the sill) */
    for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#f4ece0' : '#d8443c'; c.beginPath(); c.moveTo(i * W / 10, H * 0.14); c.lineTo((i + 1) * W / 10, H * 0.14); c.lineTo((i + 1) * W / 10, H * 0.21); c.quadraticCurveTo((i + 0.5) * W / 10, H * 0.24, i * W / 10, H * 0.21); c.fill(); }
    c.fillStyle = '#6a5a6a'; c.fillRect(0, H - 12 * u, W, 12 * u); c.fillStyle = '#5a4a5a'; for (let x = 0; x < 100; x += 12) c.fillRect(x * u, H - 12 * u, 0.4 * u, 12 * u);
    for (const o of items) treat(o.x * u, o.y * u, u * 1.4, o.k, o.r);
    if (!(hurt > 0 && Math.sin(t * 40) > 0)) dogSide(c, mx * u, H - 6 * u, u * 1.8, face, t, { run: Math.min(1, Math.abs(vx) / 30), mouth: mouth > 0 || st === 'play' });
    c.textAlign = 'center'; c.textBaseline = 'middle'; for (const p of pops) { if (!p.s) continue; c.globalAlpha = 1 - p.t / 0.7; c.fillStyle = '#fff'; c.font = FONT(600, W * 0.05); c.fillText(p.s, p.x * u, (p.y - p.t * 14) * u); } c.globalAlpha = 1;
    hud(c, W, H, sc, best, Math.ceil(T) + 's');
    for (let i = 0; i < 3; i++) { c.fillStyle = i < lives ? '#ff6a7a' : 'rgba(255,255,255,.25)'; const x = W * 0.07 + i * W * 0.055, y = H * 0.12; c.beginPath(); c.arc(x - u * 0.9, y, u * 1.1, 0, 7); c.arc(x + u * 0.9, y, u * 1.1, 0, 7); c.moveTo(x - u * 2, y + u * 0.3); c.lineTo(x, y + u * 2.4); c.lineTo(x + u * 2, y + u * 0.3); c.fill(); }
    if (st === 'title') title(c, W, H, 'Treat Rain', 'Catch the treats, not the onions'); else if (st === 'over') card(c, W, H, sc, line, endK); }
  const off = listen(cv, { pointerdown: e => { if (st !== 'play') { if (st === 'title' || endK > 0.6) reset(); return; } aim = at(cv, e)[0] / U(); try { cv.setPointerCapture(e.pointerId); } catch (_) { } },
    pointermove: e => { if (aim !== null) aim = at(cv, e)[0] / U(); }, pointerup: () => { aim = null; }, pointercancel: () => { aim = null; } });
  return { tick: draw, key(code, d) { if (code === 'ArrowLeft' || code === 'KeyA') keys.l = d ? 1 : 0; else if (code === 'ArrowRight' || code === 'KeyD') keys.r = d ? 1 : 0;
      else if (d && (code === 'Space' || code === 'Enter') && (st === 'title' || (st === 'over' && endK > 0.6))) reset(); }, close: off };
}
