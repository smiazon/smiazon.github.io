// ============================================================================
//  The main menu's own page (2026-12-14, the owner: "remove the main menu background we have and make it white paper or ink pressed
//  vibe instead ... swirls and moving lines ... and when you press new game or load game, the same white background but with a unique
//  clever way to tell the loading time"). The painted window scene is gone: the menu now sits on one sheet of warm paper (grain,
//  fibres, uneven tone), and a little living ink moves on it (the oval once drawn round the title went, 2026-12-14, the owner: "i dont
//  like the wrapping around the mikos life"; the title stands alone): one thin line that wanders round the edge of the page and loops now and then; ink blooming in the margin
//  (one in three in Miko's collar teal). After New game / Continue the same paper stays and the loading is one ink spiral, from the
//  centre out, drawn as far as the real load has got (stageBoot / window.__ldStep below), the word Loading under it with its dots
//  stepping in. When the spiral is whole the page fades into the game.
//  All the drawing runs in a worker on an OffscreenCanvas (inkMain), so the ink keeps moving while the city builds on the main thread;
//  where a worker can't draw, the same code runs here. As before: at the start the page comes up inside #loading after the first key
//  (the film and the song before it are untouched) and fades with it into the game; from inside the game (ESC menu, Main menu) it has
//  its own layer over the town, held still under it. Its music: js/menumusic.js.
// ============================================================================
import { startMenuMusic, stopMenuMusic } from './menumusic.js';

const OFF = /[?&]record\b/.test(location.search);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = document.createElement('style'); css.textContent = `
#mstage{position:absolute;inset:0;width:100%;height:100%;z-index:0;display:block}
#mstagewrap{position:fixed;inset:0;z-index:59;background:#f1ece1;opacity:0;transition:opacity .6s ease;pointer-events:none}
#mstagewrap.on{opacity:1}#mstagewrap.out{opacity:0;transition:opacity .45s ease}
#mstagewrap.boot{position:absolute;z-index:3;opacity:1;transition:none}/* (over the film and its bars, there at once: 2026-12-14, the owner: the film and the song stop the moment the menu comes) */
/* the word under the spiral: "Loading", then one dot, two, three, then none again (0.4 s a step, CSS so it steps while the city builds) */
#mstagewrap .mword{position:absolute;left:0;right:0;top:calc(46% + min(40vw, 18vh, 140px) + 30px);text-align:center;font:italic 400 19px/1 'IM Fell English','Cormorant Garamond',Georgia,serif;letter-spacing:.02em;color:#1d1b18;opacity:0;transition:opacity .6s ease;pointer-events:none;z-index:1}
#mstagewrap.go .mword{opacity:.8;transition-delay:.45s}
#mstagewrap .mword span{display:inline-block;width:22px;text-align:left;margin-left:1px}
#mstagewrap .mword i{display:inline-block;width:3.4px;height:3.2px;margin-right:3.6px;border-radius:50% 46% 52% 48%;background:#1d1b18;opacity:0;animation:mwd1 1.6s step-end infinite}
#mstagewrap .mword i:nth-child(2){animation-name:mwd2;border-radius:46% 52% 48% 50%}#mstagewrap .mword i:nth-child(3){animation-name:mwd3}
@keyframes mwd1{0%{opacity:0}25%{opacity:1}100%{opacity:1}}@keyframes mwd2{0%{opacity:0}50%{opacity:1}100%{opacity:1}}@keyframes mwd3{0%{opacity:0}75%{opacity:1}100%{opacity:1}}
/* the tips under "Loading" (2026-12-14, the owner: the loading screen tips in ink too): one short line at a time, a pen mark drawn before it, a slow fade between */
#mstagewrap .mtip{position:absolute;left:24px;right:24px;top:calc(46% + min(40vw, 18vh, 140px) + 74px);display:flex;justify-content:center;align-items:center;gap:10px;font:italic 400 17px/1.3 'Cormorant Garamond',Georgia,serif;color:#3a3530;opacity:0;transition:opacity .9s ease;pointer-events:none;z-index:1;text-align:center}
#mstagewrap .mtip.on{opacity:.85}
#mstagewrap .mtip svg{flex:none;width:22px;height:10px;overflow:visible}
#mstagewrap .mtip path{fill:none;stroke:#1d1b18;stroke-width:1.3;stroke-linecap:round;stroke-dasharray:1 1;stroke-dashoffset:1}
#mstagewrap .mtip.on path{animation:mtipd .8s .15s cubic-bezier(.4,.1,.3,1) forwards}
@keyframes mtipd{to{stroke-dashoffset:0}}
@media (max-height:560px){#mstagewrap .mtip{display:none}}
@media (prefers-reduced-motion:reduce){#mstagewrap .mtip path{stroke-dashoffset:0;animation:none!important}}
body.mstageon #achtoast,body.mstageon #toast{visibility:hidden!important}
body.mstageon #loading .ld,body.mstageon #loading .place,body.mstageon #loading .ldhint{opacity:0!important}
/* (2026-12-29, the owner: "it goes into purple just when you hit resume game or new game why?" the sheet took the class ld when the choice was made, and ld
   is the old progress line, hidden while the page is up: the paper went out and the start screen's own dark ink showed. The sheet says go now, what lies
   under it is paper too, and the start screen's grain stops while nobody can see it) */
html:root body.mstageon #loading{background:#f1ece1}
html:root body.mstageon #loading::before,html:root body.mstageon #loading::after{display:none!important;animation:none!important}`;
document.head.appendChild(css);

const ST = { cv: null, wrap: null, mode: '', idle: false, musicOut: false, send: null, wk: null, iv: 0, onDrawn: null, path: null };

// ------------------------------------------------------------------ the ink (runs in the worker; self-contained, nothing from outside)
function inkMain(post) {
  const P = { on: false, g: null, cv: null, W: 0, H: 0, dpr: 1, rm: false, paper: null, pat: null, acc: null, last: 0, t0: 0,
    title: null, tc: null, avoid: [], hideT: false, mode: 'menu', mA: 0, lA: 0, eA: 0, path: null,
    lo: 0, hi: 0, tau: 1, tP: 0, tgt: 0, dG: 0, G0: 0, f: 0, fin: -1, sent: false, E: null, s: 0, hist: [], bl: [], nextBl: 4 };
  const raf = typeof requestAnimationFrame === 'function' ? f => requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
  const mk = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const nz = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
  const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const nib = a => 0.34 + 0.8 * Math.abs(Math.sin(a + 0.75));/* (a broad pen held at an angle: thick one way, thin the other) */

  /* the sheet: warm paper, a tone that wanders, grain, fibres, a few specks, the edges a touch older */
  function makePaper() {
    const w = P.cv.width, h = P.cv.height, d = P.dpr, c = mk(w, h), g = c.getContext('2d'); sd = 7;
    g.fillStyle = '#f1ece1'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) { const x = rnd() * w, y = rnd() * h, r = (0.2 + rnd() * 0.45) * Math.max(w, h), dk = rnd() < 0.55, rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, dk ? 'rgba(160,138,104,.055)' : 'rgba(255,253,246,.28)'); rg.addColorStop(1, dk ? 'rgba(160,138,104,0)' : 'rgba(255,253,246,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); }
    const T = 256, t = mk(T, T), tg = t.getContext('2d'), im = tg.createImageData(T, T), a = im.data;
    for (let i = 0; i < T * T; i++) { const v = rnd() - 0.5, k = i * 4; if (v < 0) { a[k] = 92; a[k + 1] = 80; a[k + 2] = 62; a[k + 3] = -v * 44; } else { a[k] = 255; a[k + 1] = 253; a[k + 2] = 247; a[k + 3] = v * 64; } }
    tg.putImageData(im, 0, 0); g.fillStyle = g.createPattern(t, 'repeat'); g.fillRect(0, 0, w, h);
    g.save(); g.scale(2.6, 2.6); g.globalAlpha = 0.45; g.fillRect(0, 0, w / 2.6 + 1, h / 2.6 + 1); g.restore();/* (and once more, bigger: the grain clumps) */
    g.lineCap = 'round';
    for (let i = 0, n = Math.round(w * h / 5200 / d); i < n; i++) { const x = rnd() * w, y = rnd() * h, l = (8 + rnd() * 46) * d, an = rnd() * 6.283, b = (rnd() - 0.5) * 0.9, lt = rnd() < 0.3;
      g.strokeStyle = lt ? `rgba(255,255,250,${(0.3 + rnd() * 0.3).toFixed(2)})` : `rgba(120,104,82,${(0.05 + rnd() * 0.08).toFixed(3)})`; g.lineWidth = (0.4 + rnd() * 0.6) * d;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(an + b) * l * 0.5, y + Math.sin(an + b) * l * 0.5, x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(60,50,40,${(0.12 + rnd() * 0.25).toFixed(2)})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, (0.3 + rnd() * 0.7) * d, 0, 7); g.fill(); }
    const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.62); vg.addColorStop(0, 'rgba(140,116,80,0)'); vg.addColorStop(1, 'rgba(140,116,80,.13)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
    t.width = t.height = 0; return c;
  }
  /* the ink itself: never one flat black, a slow unevenness and a few dry specks, as it lies after the press */
  function inkTile(rgb, s0) {
    const T = 192, c = mk(T, T), g = c.getContext('2d'), im = g.createImageData(T, T), a = im.data, N = 12, G = []; sd = s0;
    for (let i = 0; i < N * N; i++) G.push(rnd());
    const at = (x, y) => G[(y % N) * N + (x % N)];
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const fx = x / T * N, fy = y / T * N, ix = Math.floor(fx), iy = Math.floor(fy), u = ease(fx - ix), v = ease(fy - iy), k = (y * T + x) * 4;
      const n = (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v; let al = 0.8 + 0.2 * n; if (rnd() < 0.014) al *= 0.35;
      a[k] = rgb[0]; a[k + 1] = rgb[1]; a[k + 2] = rgb[2]; a[k + 3] = al * 255; }
    g.putImageData(im, 0, 0); const p = P.g.createPattern(c, 'repeat'); return p;
  }
  /* a brush stroke along points: its width from the pen's angle and pressure, a faint bleed round its edge */
  function ribbon(g, pts, wf, fill, halo) {
    const n = pts.length / 2; if (n < 2) return; const L = [], R = [];
    for (let i = 0; i < n; i++) { const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1), a = Math.atan2(pts[i1 * 2 + 1] - pts[i0 * 2 + 1], pts[i1 * 2] - pts[i0 * 2]), w = Math.max(0, wf(i, i / (n - 1), a)) / 2, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
      L.push(pts[i * 2] + nx, pts[i * 2 + 1] + ny); R.push(pts[i * 2] - nx, pts[i * 2 + 1] - ny); }
    g.beginPath(); g.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); for (let i = R.length - 2; i >= 0; i -= 2) g.lineTo(R[i], R[i + 1]); g.closePath();
    if (halo) { g.lineWidth = halo; g.lineJoin = 'round'; g.strokeStyle = 'rgba(29,27,24,.09)'; g.stroke(); }
    g.fillStyle = fill; g.fill();
  }

  /* 2. one thin line going round the page by its edges, looping now and then; it slips under the words rather than over them */
  function edgeAt(s) {
    const W = P.W, H = P.H, m = Math.max(24, Math.min(W, H) * 0.07), w = W - 2 * m, h = H - 2 * m, r = Math.min(w, h) * 0.22, a = w - 2 * r, b = h - 2 * r, q = Math.PI * r / 2, per = 2 * (a + b) + 4 * q;
    s = ((s % per) + per) % per; let x, y;
    const seg = [[a, 0], [q, 1], [b, 2], [q, 3], [a, 4], [q, 5], [b, 6], [q, 7]]; let i = 0; for (; i < 8 && s > seg[i][0]; i++) s -= seg[i][0]; i = Math.min(i, 7);
    const cor = (cx, cy, a0) => { const f = a0 + s / r; return [cx + Math.cos(f) * r, cy + Math.sin(f) * r]; };
    switch (i) { case 0: x = m + r + s; y = m; break; case 1: [x, y] = cor(m + r + a, m + r, -Math.PI / 2); break; case 2: x = m + w; y = m + r + s; break; case 3: [x, y] = cor(m + r + a, m + r + b, 0); break;
      case 4: x = m + r + a - s; y = m + h; break; case 5: [x, y] = cor(m + r, m + r + b, Math.PI / 2); break; case 6: x = m; y = m + r + b - s; break; default: [x, y] = cor(m + r, m + r, Math.PI); }
    return [x, y];
  }
  function wanderAt(s) {
    const p = edgeAt(s), m = Math.max(24, Math.min(P.W, P.H) * 0.07); let x = p[0] + (nz(s * 0.004 + 3) - 0.5) * m * 1.1, y = p[1] + (nz(s * 0.004 + 9) - 0.5) * m * 1.1;
    const r = 24 * Math.pow(Math.max(0, Math.sin(s / 560 * Math.PI)), 6); x += r * Math.cos(s / 12); y += r * Math.sin(s / 12);/* (a loop now and then, where the line lingers) */
    return [x, y];
  }
  function outside(x, y) { let d = 1e9; for (const q of P.avoid) { const dx = Math.max(q.x - 14 - x, 0, x - (q.x + q.w + 14)), dy = Math.max(q.y - 14 - y, 0, y - (q.y + q.h + 14)); d = Math.min(d, dx || dy ? Math.hypot(dx, dy) : 0); } return d; }
  function wander(g, t, dt) {
    const H = P.hist; if (P.rm) { if (!H.length) for (let s = 0; s < 760; s += 3) { const p = wanderAt(s + 300); H.push(p[0], p[1]); } }
    else { P.s += 36 * dt; const p = wanderAt(P.s); const n = H.length; if (!n || Math.hypot(p[0] - H[n - 2], p[1] - H[n - 1]) > 2.5) { H.push(p[0], p[1]); if (H.length > 560) H.splice(0, 2); } }
    const n = H.length / 2; if (n < 3) return; const vis = new Float32Array(n), yT = P.title ? P.title.y + P.title.h * 0.3 : P.H * 0.24;
    for (let i = 0; i < n; i++) vis[i] = clamp(outside(H[i * 2], H[i * 2 + 1]) / 22, 0, 1) * clamp((H[i * 2 + 1] - yT + 60) / 60, 0, 1);/* (nothing drawn above the title: 2026-12-14, the owner: "in the main menu i dont like the drawing in the top"; the line slips out of sight up there) */
    const S = clamp(Math.min(P.W, P.H) / 800, 0.7, 1.2); g.globalAlpha = P.mA * 0.82;
    ribbon(g, H, (i, u, a) => 2.2 * S * (0.55 + 0.45 * Math.abs(Math.sin(a + 0.75))) * Math.pow(u, 0.8) * vis[i] * (0.8 + 0.3 * nz(i * 0.05 + t * 0.1)), P.pat, 0);
  }
  /* 3. ink blooming in the margin: a pale wash that spreads, a darker heart, a tide line at its edge, then it fades back into the paper */
  function blooms(g, t) {
    if (!P.rm && t > P.nextBl && P.bl.length < 3 && P.W > 0) { for (let k = 0; k < 14; k++) { const x = 30 + rnd() * (P.W - 60), y = 30 + rnd() * (P.H - 60), R = 12 + rnd() * 26; if (outside(x, y) < R + 30 || (P.title && y < P.title.y + P.title.h + R)) continue;
      P.bl.push({ x, y, R, born: t, acc: rnd() < 0.34, p: [rnd() * 7, rnd() * 7, rnd() * 7], a: 0.06 + rnd() * 0.05 }); break; } P.nextBl = t + 6 + rnd() * 6; }
    for (let i = P.bl.length - 1; i >= 0; i--) { const b = P.bl[i], e = t - b.born, life = 15; if (e > life) { P.bl.splice(i, 1); continue; }
      const k = 1 - Math.pow(1 - Math.min(1, e / 3.2), 3), al = b.a * Math.min(1, e / 0.6) * (1 - ease((e - 9) / 6)), pat = b.acc ? P.acc : P.pat;
      const shape = (rr) => { g.beginPath(); for (let j = 0; j <= 24; j++) { const th = j / 24 * Math.PI * 2, r = rr * (1 + 0.13 * Math.sin(3 * th + b.p[0] + e * 0.05) + 0.08 * Math.sin(5 * th + b.p[1]) + 0.05 * Math.sin(8 * th + b.p[2])), x = b.x + Math.cos(th) * r, y = b.y + Math.sin(th) * r * 0.86; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
      g.fillStyle = pat; g.globalAlpha = P.mA * al; shape(b.R * k); g.fill(); g.globalAlpha = P.mA * al * 1.2; g.lineWidth = 0.9; g.strokeStyle = pat; g.stroke();
      g.globalAlpha = P.mA * al * 1.1; shape(b.R * k * 0.5); g.fill(); }
  }
  /* the loading line: one spiral from the centre out, as far along as the load has got; a dot of ink at the pen; the nib lifts at 100% */
  function loader(g, t) {
    const Q = P.path, S = Math.min(P.W * 0.8 / Q.bw, P.H * 0.36 / Q.bh, 1.4), ox = P.W / 2 - (Q.x0 + Q.bw / 2) * S, oy = P.H * 0.46 - (Q.y0 + Q.bh / 2) * S, base = 3.4 * clamp(S, 0.5, 1.3), D = P.f * Q.L;
    const tb = P.rm ? 0 : Math.floor(t * 7) * 7.31, bo = 0.8 * clamp(S, 0.6, 1.3);/* (the boil: the line redrawn a hair off, seven times a second) */
    g.globalAlpha = P.lA; let seg = [], cs = [];
    const flush = head => { if (seg.length >= 4) { const c0 = cs[0], c1 = cs[cs.length - 1];
      for (let i = 0; i < cs.length; i++) { seg[i * 2] += (nz(cs[i] * 0.03 + tb) - 0.5) * 2 * bo; seg[i * 2 + 1] += (nz(cs[i] * 0.03 + tb + 57) - 0.5) * 2 * bo; }
      if (head) { P.hx = seg[seg.length - 2]; P.hy = seg[seg.length - 1]; }
      ribbon(g, seg, (i, u, a) => base * nib(a) * (0.78 + 0.42 * nz(cs[i] * 0.012 + 3)) * Math.min(1, (cs[i] - c0) / 10 + 0.25) * (head ? Math.min(1, (c1 - cs[i]) / 14 + (P.f < 1 ? 0.55 : 0.12)) : 1), P.pat, 1.4); } seg = []; cs = []; };
    for (let i = 0; i < Q.n; i++) { const c = Q.cum[i]; if (Q.lift[i]) flush(false);
      if (c > D) { if (i > 0 && !Q.lift[i]) { const c0 = Q.cum[i - 1], k = (D - c0) / Math.max(1e-6, c - c0); seg.push(ox + (Q.pts[i * 2 - 2] + (Q.pts[i * 2] - Q.pts[i * 2 - 2]) * k) * S, oy + (Q.pts[i * 2 - 1] + (Q.pts[i * 2 + 1] - Q.pts[i * 2 - 1]) * k) * S); cs.push(D); } break; }
      seg.push(ox + Q.pts[i * 2] * S, oy + Q.pts[i * 2 + 1] * S); cs.push(c); }
    P.hx = undefined; flush(true);
    g.fillStyle = P.pat;
    if (P.f < 1 && P.hx !== undefined) { g.beginPath(); g.arc(P.hx, P.hy, base * 0.5 * (P.rm ? 1 : 1 + 0.22 * Math.sin(t * 5)), 0, 7); g.fill(); }
    if (P.f >= 1) { if (P.fin < 0) P.fin = t; if (!P.sent && t - P.fin > 0.12) { P.sent = true; post({ k: 'drawn' }); } }
    g.globalAlpha = 1;
  }
  /* the shown progress: the measured value, a slow creep inside the step under way (never still), eased, never backwards */
  function progress(dt) {
    const ts = performance.now() / 1000, ct = P.lo + (P.hi - P.lo) * 0.9 * (1 - Math.exp(-(ts - P.tP) / Math.max(0.05, P.tau)));
    P.tgt = Math.max(P.tgt, P.lo, ct); const span = Math.max(1e-3, 1 - P.G0), done = P.lo >= 1;
    let st = (P.tgt - P.dG) * (1 - Math.exp(-dt * (done ? 7 : 3)));/* (2026-12-29: once the game is there the ring closes quickly) */
    if (P.mode === 'load') { st = Math.min(st, (done ? 3.2 : 0.8) * span * dt); if (done) st = Math.max(st, Math.min(P.tgt - P.dG, 0.9 * span * dt)); }
    P.dG += Math.max(0, st); P.f = clamp((P.dG - P.G0) / span, 0, 1); if (done && P.f > 0.996) P.f = 1;
  }
  function frame(now) {
    if (!P.on) return; raf(frame); const ld = P.mode === 'load';
    if (!ld && now - P.last < 30) return;/* (thirty a second is plenty for slow ink; the loading line gets every frame) */
    const dt = Math.min(0.1, (now - (P.last || now)) / 1000), t = (now - P.t0) / 1000; P.last = now; progress(dt);
    const g = P.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(P.paper, 0, 0); g.setTransform(P.dpr, 0, 0, P.dpr, 0, 0);
    P.mA = clamp(P.mA + (ld ? -dt / 0.6 : dt / 1.2), 0, 1); P.lA = ld ? (P.mA < 0.5 ? Math.min(1, P.lA + dt / 0.5) : P.lA) : 0;
    if (P.mA > 0.003) { blooms(g, t); wander(g, t, dt); }
    if (P.lA > 0.003 && P.path) loader(g, t);
    g.globalAlpha = 1;
  }
  function size(m) { P.W = m.w; P.H = m.h; P.dpr = m.dpr; P.cv.width = Math.max(1, Math.round(m.w * m.dpr)); P.cv.height = Math.max(1, Math.round(m.h * m.dpr));
    if (P.paper) P.paper.width = P.paper.height = 0; P.paper = makePaper(); P.pat = inkTile([29, 27, 24], 11); P.acc = inkTile(P.accRGB || [46, 127, 122], 23); P.hist = []; }
  return m => {
    switch (m.k) {
      case 'init': P.cv = m.cv; P.g = P.cv.getContext('2d', { alpha: false }); P.rm = !!m.rm; P.accRGB = m.acc; P.t0 = performance.now(); sd = 1 + Math.floor(Math.random() * 1e6); size(m);
        { const mm = Math.max(24, Math.min(P.W, P.H) * 0.07), w = P.W - 2 * mm, h = P.H - 2 * mm, r = Math.min(w, h) * 0.22; P.s = (w - 2 * r) + Math.PI * r / 2 + (h - 2 * r) * 0.3; }/* (the line starts on the right side, below the title, and draws in at once) */
        P.on = true; raf(frame); break;
      case 'size': if (P.cv) size(m); break;
      case 'rects': P.title = m.title; P.avoid = m.avoid || []; P.hideT = !!m.hideT; break;
      case 'path': { const pts = m.pts; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
        P.path = { pts, lift: m.lift, cum: m.cum, n: pts.length / 2, L: m.cum[m.cum.length - 1], eye: m.eye, x0, y0, bw: x1 - x0, bh: y1 - y0 }; break; }
      case 'prog': P.lo = m.lo; P.hi = m.hi; P.tau = m.tau; P.tP = performance.now() / 1000; break;
      case 'load': if (m.reset) { P.tgt = P.dG = P.lo = P.hi = 0; } P.mode = 'load'; P.G0 = P.dG; P.fin = -1; P.sent = false; break;
      case 'state': post({ k: 'state', f: P.f, dG: P.dG, G0: P.G0, tgt: P.tgt, lo: P.lo, hi: P.hi, mode: P.mode, mA: P.mA, lA: P.lA }); break;
      case 'stop': P.on = false; if (P.paper) P.paper.width = P.paper.height = 0; P.paper = null; if (P.cv) P.cv.width = P.cv.height = 1; break;
    }
  };
}

// ------------------------------------------------------------------ the loading line: one hand-drawn spiral, from the centre out
/* (2026-12-14, the owner: "in the loading screen id rather see a spiral") four and a half turns, the radius a touch uneven as a hand
   makes it, a little wider than tall; sampled every ~2 units so the progress runs along its length */
function samplePath() {
  if (ST.path) return ST.path; const P = [], TT = Math.PI * 2 * 4.5, R0 = 3, R1 = 100;
  const hz = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, nzz = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hz(i) * (1 - u) + hz(i + 1) * u; };
  for (let th = 0; th <= TT;) { const r = (R0 + (R1 - R0) * th / TT) * (1 + (nzz(th * 0.9 + 4) - 0.5) * 0.07), a = th - Math.PI / 2; P.push(Math.cos(a) * r * 1.06, Math.sin(a) * r * 0.97); th += 2 / Math.max(r, 6); }
  const n = P.length / 2, cum = new Float32Array(n); for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]);
  return (ST.path = { pts: new Float32Array(P), lift: new Uint8Array(n), cum, eye: null });
}

// ------------------------------------------------------------------ how far the load has got (0..1 over the whole start, from real signals)
/* the shares are the measured times (2026-12-14, a desktop load: the city ~25 s, the uploads and programs ~3 s, the hold under the film
   2-3.5 s). The city's own steps say where they start (world.js step p); between them the line creeps on toward the next one */
const BST = [0, 0.045, 0.13, 0.295, 0.3, 0.34, 0.68, 0.69, 0.845, 0.885, 0.94, 1], WB = 0.8;
const PR = { rank: 0, lo: 0, hi: 0.036, tau: 2, log: [] };/* (log: when each real signal came, for testing) */
function prog(rank, lo, hi, tau) {
  if (rank < PR.rank) return; PR.rank = rank; PR.lo = Math.max(PR.lo, lo); PR.hi = Math.max(hi, PR.lo); PR.tau = tau; if (PR.log.length < 400) PR.log.push([Math.round(performance.now()), rank, +PR.lo.toFixed(4)]);
  if (ST.send) ST.send({ k: 'prog', lo: PR.lo, hi: PR.hi, tau: PR.tau });
}
/* the city's build (mainmenu setLoad: p 0..1, 1 = built and sent up) */
export function stageBoot(p) { p = Math.max(0, Math.min(1, +p || 0)); if (p >= 1) return prog(1, WB, 0.84, 0.8); const nx = BST.find(v => v > p + 1e-4) ?? 1; prog(0, p * WB, nx * WB, Math.max(0.4, (nx - p) * 26 / 1.5)); }
/* the rest (main.js): textures sent up one by one, the programs compiled, the town warmed, then the hold under the cover till frames run smooth */
window.__ldStep = (k, u = 0) => {
  switch (k) {
    case 'tex': prog(2, 0.8 + 0.04 * u, 0.84, 0.6); break;
    case 'compile': prog(3, 0.84, 0.875, 0.8); break;
    case 'warm': prog(4, 0.875 + 0.025 * u, 0.9, 0.4); break;
    case 'body': prog(5, 0.9, 0.95, 1.2); break;
    case 'hold': prog(6, 0.9, 0.95, 1.2); break;
    case 'frames': prog(7, 0.95 + 0.05 * u, 1, 0.3); break;
    case 'done': prog(9, 1, 1, 0.1); break;
  }
};
/* main.js enterGame waits on this before it fades the page: the spiral finishes, the nib lifts */
window.__inkDone = () => { window.__ldStep('done'); if (!ST.send || ST.mode !== 'boot') return Promise.resolve(); return new Promise(r => { const to = setTimeout(() => { ST.onDrawn = null; r(); }, 2500); ST.onDrawn = () => { clearTimeout(to); ST.onDrawn = null; r(); }; }); };
/* the choice made (boot): the menu's ink lifts and the loading line begins from nothing */
export function stageLoad() { if (ST.send) ST.send({ k: 'load' }); if (ST.wrap) ST.wrap.classList.add('go'); tipsGo(); }
/* the tips: short, true whatever the keys are bound to, never the same twice in a row */
const TIPS = ['Lost? Sniff and follow your nose.', 'Sit still. Shy ones come closer.', 'Find places, earn new glasses.', 'Long way? Take the Métro.', 'Stuck? Esc, then Get unstuck.', 'Photos go in the album.'];
function tipsGo() {
  const w = ST.wrap; if (!w || w.querySelector('.mtip')) return; const el = document.createElement('div'); el.className = 'mtip'; el.setAttribute('aria-live', 'off'); w.appendChild(el);
  let i = Math.floor(Math.random() * TIPS.length);
  const show = () => { if (!el.isConnected) return clearInterval(ST.tipIv); i = (i + 1) % TIPS.length; el.classList.remove('on');
    setTimeout(() => { if (!el.isConnected) return; el.innerHTML = `<svg viewBox="0 0 22 10" aria-hidden="true"><path pathLength="1" d="M1 6.5C4 3.5 6.5 3 9 5.2S14 8 16.5 5.4 20 3.2 21 3.6"/></svg><span></span>`; el.lastChild.textContent = TIPS[i]; void el.offsetWidth; el.classList.add('on'); }, el.textContent ? 950 : 0); };
  clearInterval(ST.tipIv); setTimeout(show, 1400); ST.tipIv = setInterval(show, 6200);
}
/* (from the game: New game or Continue) the same line, over the real work left: the reset, then the town drawn again till it runs smooth */
export async function stageLoadGame() {
  if (!ST.wrap || ST.mode !== 'game' || !ST.send) return; Object.assign(PR, { rank: 0, lo: 0, hi: 0, tau: 1, log: [] }); ST.send({ k: 'load', reset: true }); ST.wrap.classList.add('go'); hold(ST.wrap); tipsGo(); prog(1, 0.05, 0.5, 0.4);
  ST.idle = false; const t0 = performance.now(); let ok = 0, tp = t0;
  await new Promise(r => setTimeout(r, 60));
  for (let i = 0; i < 120 && ok < 3 && performance.now() - t0 < 3000; i++) { await new Promise(r => requestAnimationFrame(() => r())); const tn = performance.now(); ok = tn - tp < 45 ? ok + 1 : 0; tp = tn; prog(2, 0.5 + 0.5 * ok / 3, 1, 0.3); }
  prog(9, 1, 1, 0.1); await new Promise(r => { const to = setTimeout(r, 2500); ST.onDrawn = () => { clearTimeout(to); ST.onDrawn = null; r(); }; });
  hideStage();
}
/* (2026-12-29) the sheet stays whole until the game says it is ready, then goes in under half a second: the opening's own slow fade (body.tlapse) would
   thin it while the town is still not drawn. Whoever sets opacity 0 on it by hand lets it go */
const FADE = 'opacity .45s ease';
function hold(e) { e.style.setProperty('opacity', '1', 'important'); e.style.setProperty('transition', FADE, 'important'); }
/* where the title and the words are (mainmenu.js calls this when they move): the wandering line slips under the words */
export function stageLayout() {
  if (!ST.send) return; const m = document.getElementById('mainmenu'); if (!m) return;
  const r = e => { if (!e) return null; const q = e.getBoundingClientRect(); return q.width && q.height ? { x: q.left, y: q.top, w: q.width, h: q.height } : null; };
  const inc = m.classList.contains('incard'), avoid = ['nav', '.bwr', '.bwr.b', '.confirm.on', '.foot', '.sig', '.ver', inc ? '.card' : ''].filter(Boolean).map(s => r(m.querySelector(s))).filter(Boolean);
  ST.send({ k: 'rects', title: r(m.querySelector('.bwt h1')), avoid, hideT: (inc && innerWidth <= 980) || m.classList.contains('chosen') });
}

// ------------------------------------------------------------------ up and down
function got(m) { if (m.k === 'drawn' && ST.onDrawn) ST.onDrawn(); if (m.k === 'state') ST.lastState = m; }
const dims = () => { const p = ST.cv && ST.cv.parentElement; return { w: (p && p.clientWidth) || innerWidth, h: (p && p.clientHeight) || innerHeight, dpr: Math.min(1.5, devicePixelRatio || 1) }; };
let szT = 0; const onSize = () => { clearTimeout(szT); szT = setTimeout(() => { if (ST.send) { ST.send(Object.assign({ k: 'size' }, dims())); stageLayout(); } }, 120); };
function begin(parent, mode) {
  const cv = ST.cv = document.createElement('canvas'); cv.id = 'mstage'; cv.setAttribute('aria-hidden', 'true'); parent.prepend(cv);
  const wd = document.createElement('div'); wd.className = 'mword'; wd.setAttribute('aria-live', 'off'); wd.innerHTML = 'Loading<span aria-hidden="true"><i></i><i></i><i></i></span>'; parent.appendChild(wd); ST.mode = mode; ST.musicOut = false;
  const ac = window.__introPal && window.__introPal.acc, init = Object.assign({ k: 'init', rm: RM, acc: ac ? [1, 3, 5].map(k => parseInt(ac.substr(k, 2), 16)) : null }, dims());/* (the blooms' one colour: this session's print's mid ink, index.html) */
  try {
    if (!cv.transferControlToOffscreen || !window.Worker) throw 0;
    const url = URL.createObjectURL(new Blob([`const H=(${inkMain})(m=>postMessage(m));onmessage=e=>H(e.data);`], { type: 'text/javascript' }));
    const wk = ST.wk = new Worker(url); setTimeout(() => URL.revokeObjectURL(url), 4000); wk.onmessage = e => got(e.data);
    const oc = cv.transferControlToOffscreen(); init.cv = oc; wk.postMessage(init, [oc]); ST.send = m => wk.postMessage(m);
  } catch (e) { const H = inkMain(got); init.cv = cv; H(init); ST.send = H; }/* (no worker that can draw: the same ink, here) */
  const p = samplePath(); ST.send({ k: 'path', pts: p.pts, lift: p.lift, cum: p.cum, eye: p.eye }); ST.send({ k: 'prog', lo: PR.lo, hi: PR.hi, tau: PR.tau });
  addEventListener('resize', onSize); stageLayout(); document.body.classList.add('mstageon');
}
function dispose() {
  clearInterval(ST.iv); ST.iv = 0; clearInterval(ST.tipIv); ST.tipIv = 0; removeEventListener('resize', onSize);
  if (ST.send) try { ST.send({ k: 'stop' }); } catch (e) {} if (ST.wk) ST.wk.terminate(); ST.wk = null; ST.send = null; ST.onDrawn = null;
  if (ST.cv) ST.cv.remove(); ST.cv = null; ST.mode = ''; ST.idle = false;
  if (ST.wrap) { ST.wrap.remove(); ST.wrap = null; } document.body.classList.remove('mstageon');
}
/* (from inside the game: ESC menu → Main menu) its own layer over the town, the game held still under it */
export function showStage(mode = 'game') {
  if (OFF) return; if (mode === 'boot') return bootStage(); if (ST.wrap && ST.mode === 'boot') return; if (ST.wrap) { ST.wrap.classList.remove('out'); ST.wrap.style.opacity = ''; ST.wrap.style.transition = ''; ST.wrap.classList.add('on'); ST.idle = true; startMenuMusic(); return; }
  if (ST.mode) return;
  const w = ST.wrap = document.createElement('div'); w.id = 'mstagewrap'; document.body.appendChild(w); begin(w, 'game');
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('on'))); setTimeout(() => { if (ST.wrap === w && !w.classList.contains('out') && ST.send) ST.idle = true; }, 650);
  startMenuMusic(); duckGame(true);
}
export function hideStage() {
  const w = ST.wrap; if (!w || ST.mode === 'boot' || w.classList.contains('out')) return; ST.idle = false;/* (the start's page goes with #loading) */ w.classList.add('out'); if (w.style.opacity) w.style.setProperty('opacity', '0', 'important'); stopMenuMusic(1.2); duckGame(false);
  setTimeout(() => { if (ST.wrap === w && w.classList.contains('out')) dispose(); }, 550);
}
/* the game's own sound steps back under the menu's song, and comes back after */
function duckGame(on) { import('./audio.js').then(({ AU }) => { const c = AU.ctx, g = AU.gate; if (!c || !g || AU.held) return; const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(on ? 0 : 1, t + (on ? 0.6 : 1.2)); }).catch(() => {}); }
export const stageUp = () => !!ST.mode;
/* main.js tick: nothing to update or draw while the page hides the town (before the start; or fully up over a held game) */
export function stageIdle(started) { return ST.mode === 'boot' ? !started : ST.mode === 'game' ? ST.idle : false; }
window.__mstageIdle = stageIdle;
window.__mstage = { stageUp, showStage, hideStage, stageLoad, stageLayout, send: m => ST.send && ST.send(m), progress: () => Object.assign({}, PR), state: () => { if (ST.send) ST.send({ k: 'state' }); return Object.assign({ mode: ST.mode, idle: ST.idle, worker: !!ST.wk }, ST.lastState || {}); } };

/* the menu at the start (the first key): the paper fades up over the film, inside #loading (so it fades with it into the game), and the
   guitar comes in as the intro song bows out (the song let go for good: no key or switch can start it again under the menu) */
function bootStage() {
  const ld = document.getElementById('loading'); if (ST.mode || !ld || ld.style.display === 'none' || document.body.classList.contains('playing')) return;
  const w = ST.wrap = document.createElement('div'); w.id = 'mstagewrap'; w.className = 'boot'; ld.appendChild(w); begin(w, 'boot');
  w.classList.add('on'); hold(ld);
  filmOut();/* (2026-12-14, the owner: "the intro video and audio should stop instantly when we change to the main menu, so they don't blend over each other") */
  ST.iv = setInterval(() => { if (document.body.classList.contains('playing') && !ST.musicOut) { ST.musicOut = true; stopMenuMusic(2.4); } if (ld.style.opacity === '0' && !ST.bye) { ST.bye = setTimeout(() => { ld.style.visibility = 'hidden'; dispose(); }, 550); ld.style.pointerEvents = 'none'; } if (!ld.isConnected || ld.style.display === 'none') dispose(); }, 100);/* (the guitar bows out as the game starts; all of it let go once #loading is gone) */
  songOut(() => startMenuMusic());/* (2026-12-14, the owner: "when you click any key, the music should fade, instead of cutting": the song fades, then the guitar) */
}
/* the cut: the owner's song and the film stop at once, their sources let go (nothing of them can start again under the menu) */
function songOut(then) {
  const a = document.getElementById('introMusic'); window.__introOver = true;/* (a late media.json answer won't set it again: index.html) */
  const bye = () => { if (a) { try { a.pause(); a.currentTime = 0; } catch (e) {} a.removeAttribute('src'); try { a.load(); } catch (e) {} } if (then) then(); };
  if (!a || a.paused || !a.getAttribute('src')) { bye(); return; }
  const v0 = a.volume, t0 = performance.now(), D = 1400;/* a soft 1.4 s fade, eased, then let go */
  const iv = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / D); try { a.volume = v0 * (1 - u) * (1 - u); } catch (e) {} if (u >= 1) { clearInterval(iv); bye(); } }, 30);
}
function filmOut() {
  const v = document.getElementById('introVid'); if (!v) return; v.onerror = null; v.dataset.fb = '1';/* (no fallback source when it is let go) */
  try { v.pause(); } catch (e) {} v.removeAttribute('src'); try { v.load(); } catch (e) {} v.style.visibility = 'hidden';
}
