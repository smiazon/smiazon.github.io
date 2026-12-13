// ============================================================================
//  Bubs (2026-12-13, the owner: "call them bubs and make the apps be like bubbles that move; make the icons all liquid glass").
//  A field of glass bubbles in a box: each floats round its own place (a slow drift, its own wobble), is pushed a little by the pointer,
//  bumps its neighbours and squashes along the bump, can be flung (drag and let go: it springs home), and pops open on a tap.
//  Arrow keys move a soft ring from bub to bub, Enter pops the one ringed. Plain DOM: a wrapper moved by transform, the glass in CSS
//  (phone_css.js .bub: the backdrop refracted through the lens filter, a rim, two glints). Nothing allocated per frame.
//    bubField(host, items, { onOpen(item, el), wobble: () => bool, pad })   items: { id, name, hue, glyph | art, k (size), at: [fx, fy] }
// ============================================================================
import { glyph } from './icons.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function bubField(host, items, o = {}) {
  const B = items.map((it, i) => {
    const w = document.createElement('div'); w.className = 'bw' + (it.cls ? ' ' + it.cls : ''); w.dataset.i = i;
    w.innerHTML = `<button class="bub" type="button" tabindex="-1" aria-label="${it.name}" style="--h:${it.hue}">${it.art ? '<span class="art"></span>' : glyph(it.glyph || it.id)}</button>${it.name && !it.noLabel ? `<span class="bl">${it.name}</span>` : ''}`;
    if (it.art) w.querySelector('.art').appendChild(it.art);
    host.appendChild(w);
    return { it, w, b: w.firstChild, x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0, r: 20, ph: i * 1.7 + 0.4, sq: 0, sqv: 0, ang: 0, hidden: false };
  });
  const F = { B, focus: -1, drag: null, px: -1e4, py: -1e4, W: 0, H: 0, t: 0, dead: false };
  function layout() { const r = host.getBoundingClientRect(), sc = host.offsetWidth ? r.width / host.offsetWidth : 1; F.W = host.offsetWidth; F.H = host.offsetHeight; F.sc = sc || 1;
    const base = Math.min(F.W * 0.245, F.H * 0.2) * (o.size || 1);
    for (const q of B) { const s = base * (q.it.k || 1); q.r = s / 2; q.b.style.setProperty('--s', s.toFixed(1) + 'px'); q.hx = q.it.at[0] * F.W; q.hy = q.it.at[1] * F.H;
      if (!q.placed) { q.x = q.hx; q.y = q.hy + 30 + Math.random() * 20; q.placed = true; } } }
  layout();
  // ---- the pointer: near, a soft push; on a bub, a press (a tap pops it, a drag flings it)
  const loc = e => { const r = host.getBoundingClientRect(); return [(e.clientX - r.left) / F.sc, (e.clientY - r.top) / F.sc]; };
  const onMove = e => { [F.px, F.py] = loc(e); const d = F.drag; if (!d) return; const q = B[d.i];
    if (!d.moved && Math.hypot(F.px - d.x0, F.py - d.y0) > 7) d.moved = true;
    if (d.moved) { const nx = F.px - d.ox, ny = F.py - d.oy, now = performance.now(), dt = Math.max(8, now - d.t) / 1000; q.vx = (nx - q.x) / dt * 0.6; q.vy = (ny - q.y) / dt * 0.6; q.x = nx; q.y = ny; d.t = now; } };
  const onDown = e => { const w = e.target.closest && e.target.closest('.bw'); if (!w || !host.contains(w)) return; const i = +w.dataset.i, q = B[i]; if (q.hidden) return;
    const [x, y] = loc(e); F.drag = { i, x0: x, y0: y, ox: x - q.x, oy: y - q.y, moved: false, t: performance.now() }; q.sqv -= 2.5; try { host.setPointerCapture(e.pointerId); } catch (_) { } e.preventDefault(); };
  const onUp = e => { const d = F.drag; F.drag = null; if (!d) return; try { host.releasePointerCapture(e.pointerId); } catch (_) { } if (!d.moved && o.onOpen) { F.focus = d.i; o.onOpen(B[d.i].it, B[d.i].w); } };
  const onLeave = () => { if (!F.drag) { F.px = F.py = -1e4; } };
  host.addEventListener('pointermove', onMove); host.addEventListener('pointerdown', onDown); host.addEventListener('pointerup', onUp); host.addEventListener('pointercancel', onUp); host.addEventListener('pointerleave', onLeave);
  addEventListener('resize', layout);
  // ---- a frame: springs home with a drift, the pointer's push, the bumps (squash along the hit), the wobble
  function tick(dt) { if (F.dead) return; dt = Math.min(dt, 0.05); F.t += dt; const t = F.t, wob = o.wobble ? o.wobble() : true, n = B.length;
    for (let i = 0; i < n; i++) { const q = B[i]; if (F.drag && F.drag.i === i && F.drag.moved) continue;
      const dx = wob ? Math.sin(t * 0.37 + q.ph) * 5 + Math.sin(t * 0.83 + q.ph * 2.1) * 2 : 0, dy = wob ? Math.cos(t * 0.29 + q.ph * 1.3) * 5 + Math.sin(t * 0.71 + q.ph) * 2 : 0;
      let ax = (q.hx + dx - q.x) * 16 - q.vx * 4.6, ay = (q.hy + dy - q.y) * 16 - q.vy * 4.6;
      const px = q.x - F.px, py = q.y - F.py, pd = Math.hypot(px, py), pr = q.r + 34; if (pd < pr && pd > 0.01 && !F.drag) { const k = (1 - pd / pr) * 340; ax += px / pd * k; ay += py / pd * k; }
      q.vx += ax * dt; q.vy += ay * dt; }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = B[i], b = B[j]; if (a.hidden || b.hidden) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, m = a.r + b.r + 3;
      if (d < m) { const ov = (m - d) / 2, ux = dx / d, uy = dy / d; a.x -= ux * ov; a.y -= uy * ov; b.x += ux * ov; b.y += uy * ov;
        const rv = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy; if (rv < 0) { const imp = -rv * 0.8; a.vx -= ux * imp * 0.5; a.vy -= uy * imp * 0.5; b.vx += ux * imp * 0.5; b.vy += uy * imp * 0.5;
          const k = clamp(imp / 260, 0, 0.6); a.sqv -= k * 9; b.sqv -= k * 9; a.ang = Math.atan2(uy, ux); b.ang = a.ang; } } }
    for (let i = 0; i < n; i++) { const q = B[i]; if (!(F.drag && F.drag.i === i && F.drag.moved)) { q.x += q.vx * dt; q.y += q.vy * dt; }
      q.x = clamp(q.x, q.r * 0.6, F.W - q.r * 0.6); q.y = clamp(q.y, q.r * 0.6, F.H - q.r * 0.3);
      q.sqv += (-q.sq * 220 - q.sqv * 9) * dt; q.sq += q.sqv * dt; const sp = Math.hypot(q.vx, q.vy); if (sp > 30) q.ang = Math.atan2(q.vy, q.vx);
      const w = (wob ? 0.022 * Math.sin(t * 2.1 + q.ph) : 0) + clamp(q.sq, -0.25, 0.25) + clamp(sp / 4000, 0, 0.08), a = (q.ang * 57.2958).toFixed(1);
      q.w.style.transform = `translate3d(${(q.x - q.r).toFixed(1)}px,${(q.y - q.r).toFixed(1)}px,0)`;
      q.b.style.transform = `rotate(${a}deg) scale(${(1 + w).toFixed(3)},${(1 - w).toFixed(3)}) rotate(${-a}deg)`;
      q.w.classList.toggle('f', i === F.focus); } }
  // ---- keys: the ring moves to the nearest bub that way; Enter pops it
  function key(code) { const n = B.length; if (!n) return false; const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[code];
    if (dir) { if (F.focus < 0) { F.focus = 0; return true; } const c = B[F.focus]; let best = -1, bs = 1e9;
      for (let i = 0; i < n; i++) { if (i === F.focus) continue; const dx = B[i].hx - c.hx, dy = B[i].hy - c.hy, along = dx * dir[0] + dy * dir[1]; if (along <= 4) continue; const side = Math.abs(dx * dir[1] - dy * dir[0]), s = along + side * 2.2; if (s < bs) { bs = s; best = i; } }
      if (best >= 0) { F.focus = best; B[best].sqv -= 2; } else c.sqv += 3; return true; }
    if ((code === 'Enter' || code === 'Space' || code === 'NumpadEnter') && o.onOpen) { if (F.focus < 0) F.focus = 0; const q = B[F.focus]; o.onOpen(q.it, q.w); return true; }
    return false; }
  function destroy() { F.dead = true; removeEventListener('resize', layout); host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerdown', onDown); host.removeEventListener('pointerup', onUp); host.removeEventListener('pointercancel', onUp); host.removeEventListener('pointerleave', onLeave); for (const q of B) q.w.remove(); B.length = 0; }
  const centre = i => { const q = B[i]; return q ? [q.x, q.y, q.r] : null; };
  const indexOf = id => B.findIndex(q => q.it.id === id);
  return { F, tick, key, layout, destroy, centre, indexOf };
}
