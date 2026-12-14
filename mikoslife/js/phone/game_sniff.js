// ============================================================================
//  Sniff Trail (2026-12-14, the owner: "in the smiphone make more games"; our own). The back lanes at night, a hedge maze: a bone is
//  hidden somewhere, Miko sees only round her nose. Sniff (Space, or tap her) and the scent shows the way a few steps on for a moment.
//  Each bone found is a point and a few more seconds, and the next maze is bigger. 40 seconds to start. Arrows or WASD (or tap a side).
// ============================================================================
import { FONT, clamp, sfx, hud, card, title, keepBest, dogTop, bone, at, listen } from './gamekit.js';
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function sniff(cv, P) {
  const c = cv.getContext('2d'); let best = P.SET.best.sniff || 0, st = 'title', t = 0, T = 0, sc = 0, N = 0, M = 0, walls = null, seen = null, px = 0, py = 0, dx = 0, dy = 0, ang = 0, bx = 0, by = 0, mv = 0, held = -1, rep = 0, trail = [], trailT = 0, cool = 0, endK = 0, line = '', flash = 0;
  /* the maze: walls[y][x] bit per side (1 up, 2 right, 4 down, 8 left), carved by a random walk back over its own steps */
  function maze(w, h) { N = w; M = h; walls = []; seen = []; for (let y = 0; y < h; y++) { walls.push(new Array(w).fill(15)); seen.push(new Array(w).fill(0)); }
    const vis = walls.map(r => r.map(() => 0)), stack = [[0, 0]]; vis[0][0] = 1;
    while (stack.length) { const [x, y] = stack[stack.length - 1], opts = []; for (let d = 0; d < 4; d++) { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; if (nx >= 0 && ny >= 0 && nx < w && ny < h && !vis[ny][nx]) opts.push(d); }
      if (!opts.length) { stack.pop(); continue; } const d = opts[Math.floor(Math.random() * opts.length)], nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      walls[y][x] &= ~(1 << d); walls[ny][nx] &= ~(1 << ((d + 2) % 4)); vis[ny][nx] = 1; stack.push([nx, ny]); }
    px = py = dx = dy = 0; // the bone: the farthest spot from her
    const D = far(0, 0); bx = D[0]; by = D[1]; look(); }
  function far(sx, sy) { const dist = walls.map(r => r.map(() => -1)), q = [[sx, sy]]; dist[sy][sx] = 0; let last = [sx, sy];
    while (q.length) { const [x, y] = q.shift(); last = [x, y]; for (let d = 0; d < 4; d++) if (!(walls[y][x] & (1 << d))) { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; if (dist[ny][nx] < 0) { dist[ny][nx] = dist[y][x] + 1; q.push([nx, ny]); } } } return last; }
  function path() { const prev = walls.map(r => r.map(() => null)), q = [[px, py]]; prev[py][px] = [px, py];
    while (q.length) { const [x, y] = q.shift(); if (x === bx && y === by) break; for (let d = 0; d < 4; d++) if (!(walls[y][x] & (1 << d))) { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; if (!prev[ny][nx]) { prev[ny][nx] = [x, y]; q.push([nx, ny]); } } }
    const out = []; let p = [bx, by]; while (p && !(p[0] === px && p[1] === py)) { out.unshift(p); p = prev[p[1]][p[0]]; } return out; }
  function look() { for (let y = Math.max(0, py - 1); y <= Math.min(M - 1, py + 1); y++) for (let x = Math.max(0, px - 1); x <= Math.min(N - 1, px + 1); x++) seen[y][x] = 1; }
  function reset() { st = 'play'; sc = 0; T = 40; maze(5, 7); trail = []; cool = 0; endK = 0; }
  function end() { st = 'over'; endK = 0; const nb = keepBest(P, 'sniff', sc); best = Math.max(best, sc); line = nb && sc ? 'New best' : 'Time'; sfx(nb && sc ? 'best' : 'over'); }
  function go(d) { if (st !== 'play' || mv > 0) return; if (walls[py][px] & (1 << d)) { flash = 0.15; return; } dx = px; dy = py; px += DIRS[d][0]; py += DIRS[d][1]; mv = 1; ang = Math.atan2(DIRS[d][1], DIRS[d][0]); sfx('step'); look();
    if (px === bx && py === by) { sc++; T += 6; sfx('find'); const n = Math.min(9, 5 + sc), m = Math.min(13, 7 + sc); setTimeout(() => { if (st === 'play') maze(n, m); trail = []; }, 350); } }
  function sniffNow() { if (st !== 'play' || cool > 0) return; cool = 2.5; trail = path().slice(0, 6); trailT = 1.6; sfx('sniff'); }
  function geo() { const W = cv.width, H = cv.height, s = Math.min(W * 0.92 / N, H * 0.72 / M); return { s, ox: (W - N * s) / 2, oy: H * 0.16 + (H * 0.74 - M * s) / 2, W, H }; }
  function draw(dt) { t += dt; if (st === 'play') { T -= dt; if (T <= 0) { T = 0; end(); } } else endK = Math.min(1, endK + dt * 2);
    mv = Math.max(0, mv - dt / 0.12); cool = Math.max(0, cool - dt); trailT = Math.max(0, trailT - dt); flash = Math.max(0, flash - dt);
    if (held >= 0 && mv <= 0 && (rep -= dt) <= 0) { go(held); rep = 0.05; }
    const { s, ox, oy, W, H } = geo(); c.fillStyle = '#0e1420'; c.fillRect(0, 0, W, H);
    if (walls) { const mx = ox + (px + 0.5 - (px - dx) * mv) * s, my = oy + (py + 0.5 - (py - dy) * mv) * s;
      c.strokeStyle = 'rgba(63,122,70,.25)'; c.lineWidth = 1; c.strokeRect(ox, oy, N * s, M * s);/* (the maze's edge, faint) */
      // the lanes: cobbles where she's been, dark elsewhere
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) { const k = seen[y][x]; if (!k) continue; c.fillStyle = '#3a3a48'; c.fillRect(ox + x * s, oy + y * s, s + 0.5, s + 0.5); }
      c.strokeStyle = '#3f7a46'; c.lineWidth = Math.max(2, s * 0.16); c.lineCap = 'round'; c.beginPath();
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) { if (!seen[y][x]) continue; const w = walls[y][x], X = ox + x * s, Y = oy + y * s;
        if (w & 1) { c.moveTo(X, Y); c.lineTo(X + s, Y); } if (w & 2) { c.moveTo(X + s, Y); c.lineTo(X + s, Y + s); } if (w & 4) { c.moveTo(X, Y + s); c.lineTo(X + s, Y + s); } if (w & 8) { c.moveTo(X, Y); c.lineTo(X, Y + s); } } c.stroke();
      // the scent: a wavy green line a few steps ahead
      if (trailT > 0 && trail.length) { c.strokeStyle = `rgba(170,240,140,${Math.min(1, trailT) * 0.8})`; c.lineWidth = s * 0.1; c.setLineDash([s * 0.15, s * 0.12]); c.beginPath(); c.moveTo(mx, my);
        for (const [x, y] of trail) c.lineTo(ox + (x + 0.5) * s + Math.sin(t * 6 + x) * s * 0.06, oy + (y + 0.5) * s + Math.cos(t * 6 + y) * s * 0.06); c.stroke(); c.setLineDash([]); }
      if (seen[by][bx] || st !== 'play') bone(c, ox + (bx + 0.5) * s, oy + (by + 0.5) * s, s * 0.26, Math.sin(t * 2) * 0.3);
      // her light: a soft round clearing in the dark
      const g = c.createRadialGradient(mx, my, s * 0.6, mx, my, s * 2.4); g.addColorStop(0, 'rgba(14,20,32,0)'); g.addColorStop(1, 'rgba(14,20,32,.72)'); c.fillStyle = g; c.fillRect(ox - 2, oy - 2, N * s + 4, M * s + 4);
      dogTop(c, mx, my, s * 0.36, ang, t); if (flash > 0) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(mx, my, s * 0.45, 0, 7); c.stroke(); } }
    hud(c, W, H, sc, best, Math.ceil(T) + 's');
    if (st === 'play') { c.fillStyle = 'rgba(255,255,255,.55)'; c.font = FONT(400, W * 0.036); c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText(cool > 0 ? 'Sniffing' : 'Space or tap her to sniff', W / 2, H * 0.94); }
    if (st === 'title') title(c, W, H, 'Sniff Trail', 'Find the bone in the dark'); else if (st === 'over') card(c, W, H, sc, line, endK); }
  const off = listen(cv, { pointerdown: e => { if (st !== 'play') { if (st === 'title' || endK > 0.6) reset(); return; } const { s, ox, oy } = geo(), [x, y] = at(cv, e), mx = ox + (px + 0.5) * s, my = oy + (py + 0.5) * s, ddx = x - mx, ddy = y - my;
      if (Math.hypot(ddx, ddy) < s * 0.6) { sniffNow(); return; } held = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 1 : 3) : (ddy > 0 ? 2 : 0); go(held); rep = 0.22; try { cv.setPointerCapture(e.pointerId); } catch (_) { } },
    pointerup: () => { held = -1; }, pointercancel: () => { held = -1; } });
  const KD = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  return { tick: draw, key(code, d) { if (code in KD) { if (d) { if (held !== KD[code]) { go(KD[code]); rep = 0.22; } held = KD[code]; } else if (held === KD[code]) held = -1; return; }
      if (!d) return; if (code === 'Space' || code === 'Enter') { if (st === 'play') sniffNow(); else if (st === 'title' || endK > 0.6) reset(); } }, close: off };
}
