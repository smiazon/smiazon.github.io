// ============================================================================
//  Sun Nap (2026-12-14, the owner: "in the smiphone make more games"; our own). The flat's floor on a winter afternoon: the patch of sun
//  from the window creeps across the boards and clouds pass. Keep Miko in it: the longer she lies still in the sun, the deeper the nap
//  and the faster the points come (up to four times). The robot vacuum wanders: a bump wakes her right up. 40 seconds.
//  Arrows or WASD, or drag her.
// ============================================================================
import { FONT, clamp, R, sfx, hud, card, title, keepBest, dogTop, at, listen } from './gamekit.js';
const TIME = 40;
export function nap(cv, P) {
  const c = cv.getContext('2d'); let best = P.SET.best.nap || 0, st = 'title', t = 0, T = 0, sc = 0, acc = 0, x = 50, y = 60, vx = 0, vy = 0, ang = 0, keys = { l: 0, r: 0, u: 0, d: 0 }, aim = null, still = 0, deep = 1, sun = null, cloud = 0, cl = 0, vac = null, endK = 0, line = '', zz = [], bump = 0;
  const U = () => cv.width / 100, HU = () => cv.height / U();
  function reset() { st = 'play'; T = TIME; sc = 0; acc = 0; x = 50; y = HU() * 0.6; vx = vy = 0; still = 0; deep = 1; sun = { x: 20, y: HU() * 0.35, w: 34, h: 26, vx: 4.5, vy: 2.2 }; cloud = R(3, 6); cl = 0; vac = { x: 80, y: HU() * 0.8, a: R(0, 6.28), t: 0 }; zz = []; endK = 0; }
  function end() { st = 'over'; endK = 0; const nb = keepBest(P, 'nap', sc); best = Math.max(best, sc); line = nb && sc ? 'New best' : 'Awake'; sfx(nb && sc ? 'best' : 'over'); }
  function step(dt) { const Hu = HU(); T -= dt; if (T <= 0) { T = 0; end(); return; }
    let ax = keys.r - keys.l, ay = keys.d - keys.u; if (aim) { const dx = aim[0] - x, dy = aim[1] - y, d = Math.hypot(dx, dy); if (d > 1.5) { ax = dx / d; ay = dy / d; } }
    vx += (ax * 34 - vx) * Math.min(1, dt * 10); vy += (ay * 34 - vy) * Math.min(1, dt * 10); x = clamp(x + vx * dt, 6, 94); y = clamp(y + vy * dt, Hu * 0.24, Hu * 0.95);
    const sp = Math.hypot(vx, vy); if (sp > 4) { ang = Math.atan2(vy, vx); still = 0; deep = 1; } else still += dt;
    // the sun: drifts, bounces off the room's edges, shrinks slowly as the afternoon goes
    const s = sun; s.x += s.vx * dt; s.y += s.vy * dt; s.w = Math.max(16, 34 - (TIME - T) * 0.35); s.h = Math.max(13, 26 - (TIME - T) * 0.25);
    if (s.x < 2 || s.x + s.w > 98) s.vx *= -1; if (s.y < Hu * 0.22 || s.y + s.h > Hu * 0.97) s.vy *= -1;
    if ((cloud -= dt) <= 0) { cl = 2.2; cloud = R(5, 8); } cl = Math.max(0, cl - dt);
    const inSun = x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h && cl <= 0;
    if (inSun) { if (still > 1) deep = Math.min(4, 1 + Math.floor((still - 1) / 2)); acc += dt * 10 * deep; if (acc >= 1) { const n = Math.floor(acc); acc -= n; sc += n; }
      if (still > 1 && Math.random() < dt * 1.2) zz.push({ x: x + 3, y: y - 3, t: 0 }); if (still > 1 && Math.floor(still * 2) !== Math.floor((still - dt) * 2) && Math.floor(still) % 3 === 0) sfx('warm'); } else if (still > 1) deep = 1;
    // the vacuum: rolls straight, turns at walls and now and then on its own
    const v = vac; v.t += dt; v.x += Math.cos(v.a) * 16 * dt; v.y += Math.sin(v.a) * 16 * dt; if (v.x < 6 || v.x > 94 || v.y < Hu * 0.24 || v.y > Hu * 0.95 || Math.random() < dt * 0.3) { v.a += R(1.6, 3.2); v.x = clamp(v.x, 6, 94); v.y = clamp(v.y, Hu * 0.24, Hu * 0.95); }
    if (Math.floor(v.t * 2) !== Math.floor((v.t - dt) * 2) && Math.random() < 0.3) sfx('hum');
    bump = Math.max(0, bump - dt); if (Math.hypot(v.x - x, v.y - y) < 8 && bump <= 0) { bump = 1; deep = 1; still = 0; const a = Math.atan2(y - v.y, x - v.x); vx = Math.cos(a) * 60; vy = Math.sin(a) * 60; sfx('bark'); v.a += Math.PI; }
    for (let i = zz.length - 1; i >= 0; i--) if ((zz[i].t += dt) > 1.4) zz.splice(i, 1); }
  function draw(dt) { t += dt; if (st === 'play') step(Math.min(dt, 0.05)); else endK = Math.min(1, endK + dt * 2);
    const W = cv.width, H = cv.height, u = U();
    c.fillStyle = '#7a5a40'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(40,24,14,.35)'; c.lineWidth = 1; for (let i = 0; i < 40; i++) { const yy = H * 0.2 + i * u * 7; c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); for (let k = 0; k < 4; k++) { const xx = ((k * 31 + i * 17) % 100) * u; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + u * 7); c.stroke(); } }
    c.fillStyle = '#5a4a5a'; c.fillRect(0, 0, W, H * 0.2); c.fillStyle = '#9ac8e8'; c.fillRect(W * 0.3, H * 0.115, W * 0.4, H * 0.075); c.strokeStyle = '#e8dcc8'; c.lineWidth = u; c.strokeRect(W * 0.3, H * 0.115, W * 0.4, H * 0.075); c.beginPath(); c.moveTo(W * 0.5, H * 0.115); c.lineTo(W * 0.5, H * 0.19); c.stroke();
    c.fillStyle = '#b8483c'; c.beginPath(); c.ellipse(W * 0.8, H * 0.62, u * 12, u * 8, 0, 0, 7); c.fill();/* (the rug) */
    if (sun) { const s = sun, k = cl > 0 ? 0.25 : 1; c.fillStyle = `rgba(255,236,170,${0.1 * k})`; c.beginPath(); c.moveTo(W * 0.3, H * 0.19); c.lineTo(W * 0.7, H * 0.19); c.lineTo((s.x + s.w) * u, (s.y + s.h) * u); c.lineTo(s.x * u, (s.y + s.h) * u); c.fill();/* (the shaft from the window) */
      c.shadowColor = 'rgba(255,220,120,.8)'; c.shadowBlur = u * 3 * k; c.fillStyle = `rgba(255,214,110,${0.8 * k})`; c.beginPath(); c.roundRect(s.x * u, s.y * u, s.w * u, s.h * u, u * 2); c.fill(); c.shadowBlur = 0;
      c.strokeStyle = `rgba(255,240,200,${0.35 * k})`; c.lineWidth = u * 0.4; c.beginPath(); c.moveTo((s.x + s.w / 2) * u, s.y * u); c.lineTo((s.x + s.w / 2) * u, (s.y + s.h) * u); c.moveTo(s.x * u, (s.y + s.h / 2) * u); c.lineTo((s.x + s.w) * u, (s.y + s.h / 2) * u); c.stroke(); }
    if (vac) { const v = vac; c.fillStyle = '#2a2a30'; c.beginPath(); c.arc(v.x * u, v.y * u, u * 5, 0, 7); c.fill(); c.fillStyle = '#4a4a54'; c.beginPath(); c.arc(v.x * u, v.y * u, u * 3.6, 0, 7); c.fill(); c.fillStyle = Math.sin(t * 6) > 0 ? '#6af0a0' : '#2a6a4a'; c.beginPath(); c.arc((v.x + Math.cos(v.a) * 2.6) * u, (v.y + Math.sin(v.a) * 2.6) * u, u * 0.7, 0, 7); c.fill(); }
    const sleep = still > 1; dogTop(c, x * u, y * u, u * 7, ang, t, { sleep });
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const z of zz) { c.globalAlpha = 1 - z.t / 1.4; c.font = FONT(500, u * (3 + z.t * 2)); c.fillText('z', (z.x + z.t * 3) * u, (z.y - z.t * 8) * u); } c.globalAlpha = 1;
    hud(c, W, H, sc, best, Math.ceil(T) + 's');
    if (st === 'play' && deep > 1) { c.font = FONT(500, W * 0.05); c.fillStyle = '#ffe28a'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText('Nap x' + deep, W / 2, H * 0.27); }
    if (st === 'title') title(c, W, H, 'Sun Nap', 'Stay in the sun, stay still'); else if (st === 'over') card(c, W, H, sc, line, endK); }
  const off = listen(cv, { pointerdown: e => { if (st !== 'play') { if (st === 'title' || endK > 0.6) reset(); return; } const p = at(cv, e); aim = [p[0] / U(), p[1] / U()]; try { cv.setPointerCapture(e.pointerId); } catch (_) { } },
    pointermove: e => { if (aim) { const p = at(cv, e); aim = [p[0] / U(), p[1] / U()]; } }, pointerup: () => { aim = null; }, pointercancel: () => { aim = null; } });
  const KD = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  return { tick: draw, key(code, d) { if (code in KD) { keys[KD[code]] = d ? 1 : 0; return; } if (d && (code === 'Space' || code === 'Enter') && (st === 'title' || (st === 'over' && endK > 0.6))) reset(); }, close: off };
}
