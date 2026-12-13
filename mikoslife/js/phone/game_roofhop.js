// ============================================================================
//  Roof Hop (2026-12-13, the owner: "little arcade games in the games folder"; our own). Miko bounces up the Old Port's roofs at night:
//  she springs off every awning and ledge she lands on; left and right steer (or hold a side of the screen); a chimney top springs her
//  high, a sagging awning gives once, a pigeon's ledge drifts. How high before she falls is the score. Off one side, on at the other.
// ============================================================================
export function roofhop(cv, P) {
  const c = cv.getContext('2d'); let best = P.SET.best.roofhop || 0, M, Lg, cam, sc, over, t = 0, hold = 0, keys = { l: 0, r: 0 }, stars = [];
  for (let i = 0; i < 60; i++) stars.push([Math.random(), Math.random() * 3, Math.random() * 1.5 + 0.5]);
  const U = () => cv.width / 100;/* (a unit: the screen is 100 wide) */
  function reset() { M = { x: 50, y: 20, vx: 0, vy: 70, face: 1, sq: 0 }; Lg = []; cam = 0; sc = 0; over = false; let y = 8; Lg.push({ x: 50, y: 6, w: 30, k: 0 }); while (y < 400) add(y += 11 + Math.random() * 6); }
  function add(y) { const r = Math.random(), lvl = Math.min(1, y / 1500); const k = r < 0.08 ? 2 : r < 0.08 + 0.18 * lvl + 0.05 ? 3 : r < 0.3 + 0.25 * lvl ? 1 : 0;
    Lg.push({ x: 10 + Math.random() * 80, y, w: k === 2 ? 12 : 16 + Math.random() * 6 - lvl * 4, k, vx: k === 1 ? (Math.random() < 0.5 ? -1 : 1) * (10 + lvl * 14) : 0, gone: 0, hue: [8, 200, 40, 150, 330][Math.floor(Math.random() * 5)] }); }
  function step(dt) { t += dt; if (over) return; const ax = (keys.r - keys.l + hold) * 160; M.vx += ax * dt; M.vx *= Math.pow(0.02, dt); M.x += M.vx * dt; if (M.x < -4) M.x += 108; if (M.x > 104) M.x -= 108; if (Math.abs(M.vx) > 4) M.face = Math.sign(M.vx);
    const y0 = M.y; M.vy -= 120 * dt; M.y += M.vy * dt; M.sq *= Math.pow(0.001, dt);
    if (M.vy < 0) for (const l of Lg) { if (l.gone) continue; if (y0 >= l.y && M.y <= l.y && Math.abs(M.x - l.x) < l.w / 2 + 2.5) { M.y = l.y; M.vy = l.k === 2 ? 125 : 78; M.sq = 0.35; P.blip(l.k === 2 ? 'up' : 'tick'); if (l.k === 3) l.gone = 0.01; break; } }
    for (const l of Lg) { if (l.k === 1) { l.x += l.vx * dt; if (l.x < l.w / 2 || l.x > 100 - l.w / 2) l.vx *= -1; } if (l.gone) l.gone += dt; }
    cam = Math.max(cam, M.y - 40); sc = Math.max(sc, Math.floor(M.y / 3));
    while (Lg.length && Lg[0].y < cam - 20) Lg.shift(); let top = Lg.length ? Lg[Lg.length - 1].y : cam; while (top < cam + 160) add(top += 11 + Math.random() * 7 + Math.min(6, cam / 300));
    if (M.y < cam - 8) { over = true; P.blip('down'); if (sc > best) { best = sc; P.SET.best.roofhop = best; P.saveSet(); } } }
  function draw(dt) { step(Math.min(dt, 0.04)); const W = cv.width, H = cv.height, u = U(), sy = y => H - (y - cam) * u;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1030'); g.addColorStop(0.7, '#2a2458'); g.addColorStop(1, '#5a3a6a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const [x, y, r] of stars) { c.fillStyle = `rgba(255,250,230,${0.4 + 0.3 * Math.sin(t * 2 + x * 40)})`; c.fillRect(x * W, ((y * H - cam * u * 0.1) % H + H) % H, r, r); }
    c.fillStyle = '#f4f0dc'; c.beginPath(); c.arc(W * 0.8, H * 0.14, u * 6, 0, 7); c.fill();
    for (let i = 0; i < 8; i++) { const bx = ((i * 17 + 3) % 100) * u - 4 * u, bh = (22 + (i * 37 % 30)) * u, by = H - bh + (cam * u * 0.25) % (H * 0.2); c.fillStyle = '#1a1838'; c.fillRect(bx, by, 15 * u, bh + H); c.fillStyle = 'rgba(255,200,120,.55)'; for (let w = 0; w < 6; w++) if ((i * 7 + w * 3) % 4 === 0) c.fillRect(bx + 3 * u + (w % 2) * 6 * u, by + 4 * u + Math.floor(w / 2) * 6 * u, 2.5 * u, 3 * u); }
    for (const l of Lg) { const y = sy(l.y), x = (l.x - l.w / 2) * u, w = l.w * u; if (l.gone > 0.4) continue; c.globalAlpha = l.gone ? 1 - l.gone / 0.4 : 1; const dy = l.gone ? l.gone * 30 * u : 0;
      if (l.k === 2) { c.fillStyle = '#6a4a3a'; c.fillRect(x + w * 0.2, y + dy, w * 0.6, 6 * u); c.fillStyle = '#ffb36b'; c.fillRect(x, y + dy - u, w, 1.6 * u); }
      else { c.fillStyle = `hsl(${l.hue},55%,${l.k === 3 ? 35 : 52}%)`; c.beginPath(); c.moveTo(x, y + dy); c.lineTo(x + w, y + dy); c.lineTo(x + w - u, y + dy + 2.6 * u); c.lineTo(x + u, y + dy + 2.6 * u); c.fill();
        c.fillStyle = 'rgba(255,255,255,.5)'; for (let s = 0; s < l.w / 3; s++) c.fillRect(x + s * 3 * u, y + dy, 1.5 * u, 2.6 * u); if (l.k === 1) { c.fillStyle = '#bfc4cc'; c.beginPath(); c.arc(x + w * 0.7, y + dy - 1.4 * u, 1.3 * u, 0, 7); c.fill(); } }
      c.globalAlpha = 1; }
    // Miko: a small tan dog, ears up, squashing when she lands
    const mx = M.x * u, my = sy(M.y), q = M.sq; c.save(); c.translate(mx, my); c.scale(M.face * (1 + q * 0.4), 1 - q * 0.4); c.fillStyle = '#c8803e';
    c.beginPath(); c.ellipse(0, -3.4 * u, 3.4 * u, 2.4 * u, 0, 0, 7); c.fill(); c.beginPath(); c.arc(2.8 * u, -5.6 * u, 1.9 * u, 0, 7); c.fill();
    c.beginPath(); c.moveTo(2 * u, -7 * u); c.lineTo(2.4 * u, -8.8 * u); c.lineTo(3.2 * u, -7.2 * u); c.moveTo(3.4 * u, -7 * u); c.lineTo(4.2 * u, -8.6 * u); c.lineTo(4.6 * u, -6.6 * u); c.fill();
    c.fillStyle = '#f4e4cc'; c.beginPath(); c.arc(4.2 * u, -5.2 * u, 0.9 * u, 0, 7); c.fill(); c.fillStyle = '#1a1410'; c.beginPath(); c.arc(3.2 * u, -6 * u, 0.35 * u, 0, 7); c.fill();
    c.strokeStyle = '#c8803e'; c.lineWidth = 0.9 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3 * u, -4 * u); c.quadraticCurveTo(-5 * u, -6 * u + Math.sin(t * 14) * u, -4.4 * u, -7 * u); c.stroke();
    c.fillStyle = '#d8343c'; c.fillRect(1 * u, -4.6 * u, 2.6 * u, 0.7 * u); c.restore();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `300 ${Math.round(W * 0.09)}px Inter, sans-serif`; c.fillText(String(sc), W / 2, H * 0.06);
    c.textAlign = 'right'; c.font = `400 ${Math.round(W * 0.04)}px Inter, sans-serif`; c.globalAlpha = 0.6; c.fillText('Best ' + best, W * 0.94, H * 0.075); c.globalAlpha = 1;
    if (over) { c.fillStyle = 'rgba(8,8,24,.55)'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `200 ${Math.round(W * 0.13)}px Inter, sans-serif`; c.fillText(String(sc), W / 2, H * 0.42);
      c.font = `400 ${Math.round(W * 0.045)}px Inter, sans-serif`; c.globalAlpha = 0.6; c.fillText('Tap to play', W / 2, H * 0.52); c.globalAlpha = 1; } }
  const side = e => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) < r.width / 2 ? -1 : 1; };
  const down = e => { if (over) { reset(); return; } hold = side(e); try { cv.setPointerCapture(e.pointerId); } catch (_) { } }, mv = e => { if (hold) hold = side(e); }, up = () => { hold = 0; };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  reset();
  return { tick: draw, key(code, d) { if (code === 'ArrowLeft' || code === 'KeyA') keys.l = d ? 1 : 0; else if (code === 'ArrowRight' || code === 'KeyD') keys.r = d ? 1 : 0; else if (d && over && (code === 'Space' || code === 'Enter')) reset(); },
    close() { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); } };
}
