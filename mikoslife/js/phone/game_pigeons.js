// ============================================================================
//  Pigeon Dash (2026-12-14, the owner: "in the smiphone make more games"; our own). Miko runs the Old Port's rooftops at sunset, the
//  wheel and the water behind: jump the gaps between roofs and the pigeons strutting on them, keep low under the ones flying past.
//  Space, Up or a tap jumps (hold for higher, once more in the air). The metres run is the score; it speeds up.
// ============================================================================
import { FONT, R, sfx, hud, card, title, keepBest, dogSide, listen } from './gamekit.js';
export function pigeons(cv, P) {
  const c = cv.getContext('2d'); let best = P.SET.best.pigeons || 0, st = 'title', t = 0, X = 0, sp = 0, y = 0, vy = 0, air = 0, jumps = 0, hold = 0, roofs = [], birds = [], feathers = [], endK = 0, line = '', sq = 0;
  const MX = 24;/* (where she runs, in units from the left; the screen is 100 wide) */
  const U = () => cv.width / 100, GH = () => cv.height / U();
  function reset() { st = 'play'; X = 0; sp = 34; y = 0; vy = 0; air = 0; jumps = 0; roofs = [{ x: -10, w: 90, h: 0 }]; birds = []; feathers = []; endK = 0; while (roofs[roofs.length - 1].x < 300) addRoof(); }
  function addRoof() { const L = roofs[roofs.length - 1], lvl = Math.min(1, X / 3000), gap = R(9, 16 + lvl * 10), w = R(40, 80) - lvl * 15, h = Math.max(-8, Math.min(10, L.h + R(-1, 1) * (2 + 4 * lvl)));/* (gentle steps at first) */
    const r = { x: L.x + L.w + gap, w, h, hue: [14, 28, 200, 340, 40][Math.floor(Math.random() * 5)] }; roofs.push(r);
    if (Math.random() < 0.55 + lvl * 0.3) birds.push({ x: r.x + R(15, w - 10), y: r.h, fly: 0, ph: R(0, 6), gone: 0 });
    if (Math.random() < 0.2 + lvl * 0.35) birds.push({ x: r.x + R(0, w), y: r.h + R(13, 17), fly: 1, ph: R(0, 6), gone: 0 }); }
  const roofAt = x => { for (const r of roofs) if (x >= r.x && x <= r.x + r.w) return r; return null; };
  function end(why) { if (st !== 'play') return; st = 'over'; endK = 0; const sc = Math.floor(X / 4), nb = keepBest(P, 'pigeons', sc); best = Math.max(best, sc); line = nb && sc ? 'New best' : why; sfx(nb && sc ? 'best' : 'over'); }
  function jump() { if (st !== 'play') return; if (jumps < 2) { vy = jumps ? 52 : 60; jumps++; air = 1; hold = 1; sfx('jump'); } }
  function step(dt) { sp = Math.min(70, sp + dt * 1.2); X += sp * dt;
    vy -= (hold && vy > 0 ? 150 : 260) * dt; const ny = y + vy * dt, me = X + MX, r = roofAt(me) || roofAt(me - 2) || roofAt(me + 2);
    if (r && vy <= 0 && y >= r.h - 1 && ny <= r.h) { y = r.h; if (air) { sq = 0.35; sfx('land'); } vy = 0; air = 0; jumps = 0; } else { y = ny; if (!r || y > r.h + 0.5) air = 1; }
    if (r && !air && y < r.h - 0.5) { end('Into a wall'); return; }/* (a higher roof, met head on) */
    if (r && air && y < r.h - 2 && vy < 0) { end('Into a wall'); return; }
    if (y < -40) { end('Down the gap'); return; }
    sq = Math.max(0, sq - dt * 3);
    for (const b of birds) { if (b.gone) { b.gone += dt; continue; } if (b.fly) b.x -= 14 * dt; const bx = b.x - X;
      if (Math.abs(bx - MX) < 4 && Math.abs((y + 4) - (b.y + 1.5)) < 4.5) { if (!b.fly && vy < 0 && y > b.y + 2) { b.gone = 0.01; vy = 40; sfx('coo'); for (let i = 0; i < 6; i++) feathers.push({ x: b.x, y: b.y + 2, vx: R(-10, 10), vy: R(5, 20), t: 0 }); } else { sfx('coo'); end('A pigeon'); return; } } }
    for (let i = feathers.length - 1; i >= 0; i--) { const f = feathers[i]; f.t += dt; f.x += f.vx * dt; f.vy -= 20 * dt; f.y += f.vy * dt; if (f.t > 1.2) feathers.splice(i, 1); }
    while (roofs.length && roofs[0].x + roofs[0].w < X - 20) roofs.shift(); while (birds.length && birds[0].x < X - 20) birds.shift(); while (roofs[roofs.length - 1].x < X + 200) addRoof(); }
  function pigeon(x, yy, u, fly, ph, a = 1) { c.save(); c.globalAlpha = a; c.translate(x, yy); c.scale(-1, 1); c.fillStyle = '#8a8fa0'; c.beginPath(); c.ellipse(0, -1.6 * u, 2 * u, 1.3 * u, -0.2, 0, 7); c.fill();
    c.fillStyle = '#6a7088'; c.beginPath(); c.arc(1.6 * u, -3 * u + (fly ? 0 : Math.abs(Math.sin(ph)) * 0.4 * u), 0.9 * u, 0, 7); c.fill(); c.fillStyle = '#5ab89a'; c.fillRect(1 * u, -2.5 * u, 1 * u, 0.5 * u);
    c.fillStyle = '#e8a040'; c.beginPath(); c.moveTo(2.4 * u, -3.1 * u); c.lineTo(3.2 * u, -2.9 * u); c.lineTo(2.4 * u, -2.7 * u); c.fill();
    if (fly) { const w = Math.sin(ph * 3) * 2 * u; c.fillStyle = '#9aa0b4'; c.beginPath(); c.moveTo(-0.5 * u, -2 * u); c.lineTo(-1.5 * u, -2 * u - w - u); c.lineTo(1 * u, -2 * u); c.fill(); }
    else { c.strokeStyle = '#d06a4a'; c.lineWidth = 0.3 * u; c.beginPath(); c.moveTo(0, -0.5 * u); c.lineTo(0, 0); c.stroke(); } c.restore(); }
  function draw(dt) { t += dt; if (st === 'play') step(Math.min(dt, 0.04)); else endK = Math.min(1, endK + dt * 2);
    const W = cv.width, H = cv.height, u = U(), base = H * 0.68, sy = v => base - v * u;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a3a7a'); g.addColorStop(0.45, '#e87a6a'); g.addColorStop(0.7, '#f8c07a'); g.addColorStop(1, '#2a3050'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffe2a0'; c.beginPath(); c.arc(W * 0.72, H * 0.5, u * 9, 0, 7); c.fill();
    // far: the wheel and the harbour, slow
    const wx = ((W * 0.6 - X * u * 0.08) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * 0.3, wy = H * 0.46; c.strokeStyle = 'rgba(70,50,90,.7)'; c.lineWidth = u * 0.5; c.beginPath(); c.arc(wx, wy, u * 16, 0, 7);
    for (let k = 0; k < 12; k++) { const a = k * 0.5236 + t * 0.1; c.moveTo(wx, wy); c.lineTo(wx + Math.cos(a) * u * 16, wy + Math.sin(a) * u * 16); } c.moveTo(wx - u * 6, H * 0.62); c.lineTo(wx, wy); c.lineTo(wx + u * 6, H * 0.62); c.stroke();
    c.fillStyle = '#3a4a70'; c.fillRect(0, H * 0.6, W, H * 0.4); c.fillStyle = 'rgba(255,210,150,.25)'; for (let i = 0; i < 8; i++) c.fillRect(((i * 23 - X * 0.2) % 100 + 100) % 100 * u, H * 0.62 + i * u * 1.3, u * 8, u * 0.4);
    // the roofs: a front face, a lit edge, a chimney now and then
    for (const r of roofs) { const x0 = (r.x - X) * u, w = r.w * u, top = sy(r.h); if (x0 > W || x0 + w < 0) continue; c.fillStyle = `hsl(${r.hue},30%,26%)`; c.fillRect(x0, top, w, H - top);
      c.fillStyle = `hsl(${r.hue},45%,58%)`; c.fillRect(x0, top, w, u * 1.2); c.fillStyle = 'rgba(255,214,140,.55)'; for (let k = 4; k < r.w - 4; k += 9) for (let j = 0; j < 3; j++) if ((k * 7 + j * 3 + r.hue) % 5 < 2) c.fillRect(x0 + k * u, top + (5 + j * 8) * u, 3 * u, 4 * u);
      if (r.w > 50) { c.fillStyle = `hsl(${r.hue},25%,20%)`; c.fillRect(x0 + w * 0.7, top - 5 * u, 3.5 * u, 5 * u); } }
    for (const b of birds) { if (b.gone > 0.5) continue; b.ph += dt * 4; pigeon((b.x - X) * u, sy(b.y), u * 1.3, b.fly, b.ph, b.gone ? 1 - b.gone * 2 : 1); }
    c.fillStyle = '#c8ccd8'; for (const f of feathers) { c.globalAlpha = 1 - f.t / 1.2; c.fillRect((f.x - X) * u, sy(f.y), u * 0.9, u * 0.4); } c.globalAlpha = 1;
    dogSide(c, MX * u, sy(y), u * 1.3, 1, t, { run: air ? 0.2 : 1, rate: 8 + sp * 0.2, sq });
    hud(c, W, H, Math.floor(X / 4), best);
    if (st === 'title') title(c, W, H, 'Pigeon Dash', 'Jump the gaps and the pigeons'); else if (st === 'over') card(c, W, H, Math.floor(X / 4), line, endK); }
  const off = listen(cv, { pointerdown: () => { if (st !== 'play') { if (st === 'title' || endK > 0.6) reset(); return; } jump(); }, pointerup: () => { hold = 0; }, pointercancel: () => { hold = 0; } });
  return { tick: draw, key(code, d) { const j = code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter'; if (!j) return; if (!d) { hold = 0; return; }
      if (st === 'play') { if (hold === 0) jump(); } else if (st === 'title' || endK > 0.6) reset(); }, close: off };
}
