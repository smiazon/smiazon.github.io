// ============================================================================
//  Bub Pop (2026-12-13, the owner: "little arcade games in the games folder"; our own). A jar of glass bubs in five colours: tap a cluster
//  of two or more of one colour and they pop, those above drop, empty columns close up. Bigger clusters score far more (n × (n − 1)).
//  It ends when nothing touches its own colour; a clear jar is a bonus. Arrows and Space work too. Drawn on a canvas, nothing per frame.
// ============================================================================
const COLS = 8, ROWS = 11, HUES = [350, 42, 150, 205, 275];
export function bubpop(cv, P) {
  const c = cv.getContext('2d'); let G, sc = 0, best = P.SET.best.bubpop || 0, over = false, cx = 3, cy = 5, hover = null, t = 0, pops = [], msg = 0;
  function reset() { G = []; for (let x = 0; x < COLS; x++) { const col = []; for (let y = 0; y < ROWS; y++) col.push({ h: Math.floor(Math.random() * 5), y: y + ROWS + 1 + x * 0.5 + y * 0.15, vy: 0 }); G.push(col); } sc = 0; over = false; msg = 0; }
  // the grid: G[x][i], i = 0 at the bottom; each bub falls to its row
  const at = (x, y) => G[x] && G[x][y];
  function group(x, y) { const b = at(x, y); if (!b) return []; const seen = new Set([x + ',' + y]), out = [[x, y]], q = [[x, y]];
    while (q.length) { const [a, d] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, ny = d + dy, k = nx + ',' + ny, n = at(nx, ny); if (n && n.h === b.h && !seen.has(k)) { seen.add(k); out.push([nx, ny]); q.push([nx, ny]); } } } return out; }
  function anyMove() { for (let x = 0; x < G.length; x++) for (let y = 0; y < G[x].length; y++) { const b = G[x][y], r = at(x + 1, y), u = at(x, y + 1); if ((r && r.h === b.h) || (u && u.h === b.h)) return true; } return false; }
  function pop(x, y) { if (over) { reset(); return; } const g = group(x, y); if (g.length < 2) { P.blip('tick'); return; } const L = geo();
    for (const [a, d] of g) pops.push({ x: L.ox + (a + 0.5) * L.s, y: L.oy - (d + 0.5) * L.s, h: G[a][d].h, t: 0 });
    g.sort((p, q) => q[1] - p[1]); for (const [a, d] of g) G[a].splice(d, 1); for (let a = G.length - 1; a >= 0; a--) if (!G[a].length) G.splice(a, 1);
    sc += g.length * (g.length - 1); P.blip('pop');
    if (!G.length) { sc += 500; end(); } else if (!anyMove()) end(); }
  function end() { over = true; msg = 0; if (sc > best) { best = sc; P.SET.best.bubpop = best; P.saveSet(); } }
  function geo() { const W = cv.width, H = cv.height, s = Math.min(W / (COLS + 0.6), (H * 0.8) / ROWS); return { s, ox: (W - COLS * s) / 2, oy: H - s * 0.5, W, H }; }
  function bub(x, y, r, h, a = 1) { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r); g.addColorStop(0, `hsla(${h},100%,92%,${a})`); g.addColorStop(0.35, `hsla(${h},85%,66%,${a * 0.9})`); g.addColorStop(1, `hsla(${h},80%,42%,${a * 0.85})`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = `rgba(255,255,255,${0.55 * a})`; c.lineWidth = Math.max(1, r * 0.06); c.stroke();
    c.fillStyle = `rgba(255,255,255,${0.75 * a})`; c.beginPath(); c.ellipse(x - r * 0.32, y - r * 0.42, r * 0.28, r * 0.15, -0.5, 0, 7); c.fill(); }
  function draw(dt) { t += dt; const L = geo(), { s, ox, oy, W, H } = L; const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1d1840'); bg.addColorStop(1, '#3a2a6a'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const hg = hover && !over ? group(hover[0], hover[1]) : [], hs = new Set(hg.length > 1 ? hg.map(p => p[0] + ',' + p[1]) : []);
    for (let x = 0; x < G.length; x++) for (let y = 0; y < G[x].length; y++) { const b = G[x][y]; b.vy = Math.min(b.vy + dt * 40, 30); b.y = Math.max(y, b.y - b.vy * dt); if (b.y <= y) { b.y = y; b.vy = 0; }
      const px = ox + (x + 0.5) * s, py = oy - (b.y + 0.5) * s, wob = Math.sin(t * 2 + x + y * 1.7) * 0.02, k = hs.has(x + ',' + y) ? 1.08 : 1; bub(px, py, s * 0.46 * k * (1 + wob), HUES[b.h]); }
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; const u = p.t / 0.3; if (u >= 1) { pops.splice(i, 1); continue; } c.strokeStyle = `hsla(${HUES[p.h]},90%,80%,${1 - u})`; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, s * (0.4 + u * 0.5), 0, 7); c.stroke(); }
    if (P.kb && !over && at(cx, cy)) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(ox + (cx + 0.5) * s, oy - (cy + 0.5) * s, s * 0.52, 0, 7); c.stroke(); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `300 ${Math.round(W * 0.09)}px Inter, sans-serif`; c.fillText(String(sc), W / 2, H * 0.06);
    c.textAlign = 'right'; c.font = `400 ${Math.round(W * 0.04)}px Inter, sans-serif`; c.globalAlpha = 0.6; c.fillText('Best ' + best, W * 0.94, H * 0.075); c.globalAlpha = 1;
    if (over) { msg = Math.min(1, msg + dt * 2); c.fillStyle = `rgba(10,8,30,${0.55 * msg})`; c.fillRect(0, 0, W, H); c.globalAlpha = msg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `200 ${Math.round(W * 0.13)}px Inter, sans-serif`; c.fillText(String(sc), W / 2, H * 0.42); c.font = `400 ${Math.round(W * 0.045)}px Inter, sans-serif`; c.fillText(G.length ? 'No more pairs' : 'Clear', W / 2, H * 0.52); c.globalAlpha = 0.6; c.fillText('Tap to play', W / 2, H * 0.6); c.globalAlpha = 1; } }
  function cell(e) { const r = cv.getBoundingClientRect(), L = geo(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height; return [Math.floor((x - L.ox) / L.s), Math.floor((L.oy - y) / L.s)]; }
  const down = e => { P.kb = false; const [x, y] = cell(e); pop(x, y); }, move = e => { hover = cell(e); };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
  reset();
  return { tick: draw, key(code, d) { if (!d) return; P.kb = true; if (code === 'ArrowLeft') cx = Math.max(0, cx - 1); else if (code === 'ArrowRight') cx = Math.min(G.length - 1, cx + 1); else if (code === 'ArrowUp') cy = Math.min(ROWS - 1, cy + 1); else if (code === 'ArrowDown') cy = Math.max(0, cy - 1);
      else if (code === 'Space' || code === 'Enter') pop(cx, cy); if (G[cx]) cy = Math.min(cy, G[cx].length - 1); hover = [cx, cy]; },
    close() { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); } };
}
