// ============================================================================
//  Map (2026-12-14, the owner: "make the map app show in the phone"). The town's paper map inside the smiphone, as a phone's maps app: the
//  big map's own page and ink (mapart.js: the washed page, drawInk's streets and names, drawLive's places, fog, route, pins and Miko's paw),
//  centred on Miko and following her until it is dragged; the quests as small inked diamonds (the big map's look). Tap a quest: its card,
//  and its route set as the big map does (quests.js showRoute); tap a place: its name; hold the map: a pin there and the way to it.
//  Drag or arrows to pan, pinch, wheel or + and - to zoom, the round button (or 0, C) back to Miko, Enter steps through the quests.
//  Three stacked canvases (page, ink, live) drawn only when something changes (Miko moves, the view, the route, the marks); freed on close.
// ============================================================================
import { addCSS, esc } from './phone.js';
import { S } from '../core.js';
import * as Wm from '../world.js';
import * as NV from '../nav.js';
import * as MA from '../mapart.js';
import { TYPE_COL, QUESTS, npcById } from '../questdata.js';
import { carnetList } from '../explore.js';

addCSS('sp-map', `
#smiphone .mapa .body{overflow:hidden;touch-action:none;background:#f2eada}
#smiphone .mapa .mv{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab}#smiphone .mapa .mv.drag{cursor:grabbing}
#smiphone .mapa .mv canvas{position:absolute;pointer-events:none}
#smiphone .mapa .zb{position:absolute;right:.7em;top:.8em;display:flex;flex-direction:column;z-index:3;background:rgba(242,234,218,.95);border:1.2px solid rgba(43,38,34,.7);border-radius:.5em .6em .45em .55em;box-shadow:0 1px 4px rgba(20,14,8,.25)}
#smiphone .mapa .zb button,#smiphone .mapa .me{border:0;background:none;width:2.3em;height:2.3em;display:grid;place-items:center;color:#2b2622;cursor:pointer;padding:0}
#smiphone .mapa .zb button+button{border-top:1px solid rgba(43,38,34,.25)}
#smiphone .mapa .zb svg,#smiphone .mapa .me svg{width:1.3em;height:1.3em;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
#smiphone .mapa .me{position:absolute;right:.7em;bottom:2.6em;z-index:3;border-radius:50%;width:2.7em;height:2.7em;background:rgba(242,234,218,.96);border:1.2px solid rgba(43,38,34,.7);box-shadow:0 1px 4px rgba(20,14,8,.25);transition:bottom .3s}
#smiphone .mapa .me.on{color:var(--ek-acc,#b8379f)}#smiphone .mapa.card .me{bottom:9.6em}
#smiphone .mapa .cd{position:absolute;left:.7em;right:.7em;bottom:2.2em;z-index:4;background:#f2eada;border:1.3px solid rgba(43,38,34,.8);border-radius:.35em .5em .4em .45em;padding:.75em .9em .8em;box-shadow:0 2px 10px rgba(20,14,8,.25);color:#2b2622;transform:translateY(130%);opacity:0;transition:transform .32s cubic-bezier(.3,.9,.3,1),opacity .2s}
#smiphone .mapa.card .cd{transform:none;opacity:1}
#smiphone .mapa .cd .ty{font-size:.68em;letter-spacing:.08em;text-transform:uppercase;opacity:.6;display:flex;align-items:center;gap:.5em}
#smiphone .mapa .cd .ty i{width:.62em;height:.62em;transform:rotate(45deg);background:var(--qc,#b8379f);border:1px solid #2b2622;display:inline-block}
#smiphone .mapa .cd h3{margin:.2em 0 .15em;font:italic 500 1.15em/1.2 var(--ek-serif,Literata,Georgia,serif)}
#smiphone .mapa .cd p{margin:0;font-size:.82em;line-height:1.35;opacity:.8}
#smiphone .mapa .cd .bt{display:flex;gap:.5em;margin-top:.6em}#smiphone .mapa .cd .bt:empty{display:none}
#smiphone .mapa .cd .bt button{flex:1;border:1.2px solid rgba(43,38,34,.75);background:none;border-radius:.3em .45em .35em .4em;padding:.45em 0;font:inherit;font-size:.85em;color:#2b2622;cursor:pointer}
#smiphone .mapa .cd .bt button.go{background:var(--ek-acc,#b8379f);border-color:var(--ek-acc,#b8379f);color:#f7f2e6}
#smiphone .mapa .cd .x{position:absolute;right:.4em;top:.35em;border:0;background:none;font-size:1.1em;line-height:1;color:#2b2622;opacity:.6;cursor:pointer;padding:.2em .35em}
#smiphone .mapa .cr{position:absolute;left:.8em;top:.7em;z-index:2;font:400 .55em/1 Inter,system-ui,sans-serif;color:rgba(43,38,34,.55);pointer-events:none}
`);

const MINUS = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 24h24"/></svg>';
const ME = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 8l12 30-12-7-12 7z"/></svg>';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
const Z0 = 0.35, Z1 = 7;

export function app(P, el) {
  el.classList.add('mapa'); const f = P.frame(el, 'Map'), body = f.body;
  body.innerHTML = `<div class="mv"><canvas></canvas><canvas></canvas><canvas></canvas></div><div class="zb"><button type="button" class="zi" aria-label="Zoom in">${P.glyph('plus')}</button><button type="button" class="zo" aria-label="Zoom out">${MINUS}</button></div>
    <button type="button" class="me on" aria-label="Miko">${ME}</button><div class="cd"><button type="button" class="x" aria-label="Close">×</button><div class="in"></div></div><div class="cr">© OpenStreetMap contributors</div>`;
  const mv = body.querySelector('.mv'), [c0, c1, c2] = mv.querySelectorAll('canvas'), meB = body.querySelector('.me'), card = body.querySelector('.cd .in');
  const M = { ppm: 1.7, cx: 0, cz: 0, follow: true, W: 0, H: 0, V: null, sig: '', acc: 0, force: 0, sel: null, ki: -1, dead: false };
  const A = () => window.__miko && window.__miko.A, Q = () => window.__mikoQuests;
  /* where Miko is on the town map: at home, the flat's door */
  function mikoAt() { const a = A(), d = a && a.dog; if (!d) return { x: 0, z: 0, yaw: 0 }; if (S.indoor && Wm.APT.door) return { x: Wm.APT.door[0], z: Wm.APT.door[1], yaw: d.yaw }; return { x: d.pos.x, z: d.pos.z, yaw: d.yaw }; }
  { const m = mikoAt(); M.cx = m.x; M.cz = m.z; }
  /* the view in mapart's terms: a frame of the page's own shape, bigger than the phone's screen, centred on it */
  function view() { const W = body.clientWidth, H = body.clientHeight; if (!W || !H) return null; const asp = Wm.MW / Wm.MH, VH = Math.max(H + 100, (W + 360) / asp), VW = VH * asp;/* (a margin all round: drawLive's corner marks, made for the big map's frame, fall off the screen) */
    const V = { W: VW, H: VH, z: M.ppm * Wm.MW / VW, x: VW / 2 - (M.cx - Wm.X0) * M.ppm, y: VH / 2 - (M.cz - Wm.Z0) * M.ppm, dpr: Math.min(2, devicePixelRatio || 1), ox: (W - VW) / 2, oy: (H - VH) / 2 };
    if (V.W !== M.vw || V.H !== M.vh) { M.vw = V.W; M.vh = V.H; for (const c of [c0, c1, c2]) { c.style.left = V.ox + 'px'; c.style.top = V.oy + 'px'; c.style.width = V.W + 'px'; c.style.height = V.H + 'px'; } }
    M.W = W; M.H = H; return M.V = V; }
  // ---- the quests, as the big map shows them (quests.js marks(): the one running at its objective, the rest at their starts)
  function marks() { const QQ = Q(), out = []; if (!QQ) return out; const R = QQ.RUN && QQ.RUN(); if (R && R.q && R.obj) out.push({ q: R.q, x: R.obj.x, z: R.obj.z, kind: 'now', label: R.obj.label });
    for (const q of QUESTS) { if (R && R.q === q) continue; if (QQ.isDone(q.id)) out.push({ q, x: q.start[0], z: q.start[1], kind: 'done' }); else if (QQ.QS.offered[q.id]) out.push({ q, x: q.start[0], z: q.start[1], kind: 'offer' }); }
    return out; }
  function diamond(g, x, y, s, col, done, sel) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.lineJoin = 'round';
    g.fillStyle = done ? '#f2eada' : mix(col); g.strokeStyle = done ? 'rgba(43,38,34,.55)' : '#2b2622'; g.lineWidth = 1.4; g.fillRect(-s, -s, 2 * s, 2 * s); g.strokeRect(-s, -s, 2 * s, 2 * s);
    if (!done) { g.strokeStyle = 'rgba(43,38,34,.32)'; g.lineWidth = 1; g.strokeRect(-s - 3, -s - 3, 2 * s + 2, 2 * s + 2); } g.restore();
    if (sel) { g.save(); g.strokeStyle = MA.ACC; g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = -0.6 + i / 40 * (TAU + 0.3), r = s * 2.4 * (1 + 0.05 * Math.sin(a * 3 + 1)); i ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); g.restore(); } }
  const MIX = {}; function mix(c) { if (MIX[c]) return MIX[c]; const h = s => parseInt(c.slice(s, s + 2), 16), p = [242, 234, 218], k = 0.62; return MIX[c] = `rgb(${[1, 3, 5].map((s, i) => Math.round(h(s) * k + p[i] * (1 - k))).join(',')})`; }/* (the colour a wash a hair off the line, as the big map's) */
  // ---- one picture: the page, the ink, the live marks and the quests
  function draw() { const V = view(); if (!V) return; const Pm = MA.viewP(V), dpr = V.dpr;
    { const w = Math.round(V.W * dpr), h = Math.round(V.H * dpr); if (c0.width !== w || c0.height !== h) { c0.width = w; c0.height = h; } const g = c0.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = MA.PAPER; g.fillRect(0, 0, V.W, V.H);
      const pg = MA.PAPERS.wash || document.getElementById('mapc'); if (pg && pg.width > 1) { const [ax, ay] = Pm(Wm.X0, Wm.Z0); const sx = clamp(-ax / M.ppm, 0, pg.width), sy = clamp(-ay / M.ppm, 0, pg.height), sw = clamp(V.W / M.ppm, 1, pg.width - sx), sh = clamp(V.H / M.ppm, 1, pg.height - sy);
        if (sw > 0 && sh > 0) { g.imageSmoothingEnabled = true; g.drawImage(pg, sx, sy, sw, sh, ax + sx * M.ppm, ay + sy * M.ppm, sw * M.ppm, sh * M.ppm); } } }
    MA.DIRTY.ink = true; MA.drawInk(c1, V); MA.DIRTY.ink = true;/* (its cache is shared with the big map: drawn again there too) */
    const rt = S.indoor ? null : NV.routeAhead(), o = NV.NAV.obj, w = NV.NAV.wp, at = t => t && (t.indoor && Wm.APT.door ? { x: Wm.APT.door[0], z: Wm.APT.door[1], label: t.label } : t), m = mikoAt(), a = A();
    MA.drawLive(c2, V, { dog: { x: m.x, z: m.z, yaw: m.yaw }, home: Wm.APT.door || null, orbs: a && a.orbs, route: rt, wp: at(w), obj: at(o), pop: null, cursor: null, T: 0 });
    const g = c2.getContext('2d'), s = clamp(4 + M.ppm * 1.2, 5, 8);
    /* a scale in the phone's own corner (the big map's is off the screen) */
    { const steps = [25, 50, 100, 200, 250, 500, 1000]; let mm = steps[0]; for (const q of steps) if (q * M.ppm <= 90) mm = q; const w = mm * M.ppm, x0 = -V.ox + 14, y0 = -V.oy + M.H - 20;
      g.save(); g.strokeStyle = MA.INK; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w, y0 + 0.4); g.moveTo(x0, y0 - 4); g.lineTo(x0, y0 + 3); g.moveTo(x0 + w, y0 - 4); g.lineTo(x0 + w, y0 + 3); g.stroke();
      g.font = '500 10px Inter, system-ui, sans-serif'; g.fillStyle = MA.INK2; g.textBaseline = 'bottom'; g.fillText(mm >= 1000 ? mm / 1000 + ' km' : mm + ' m', x0, y0 - 5); g.restore(); }
    for (const k of marks()) { const [x, y] = Pm(k.x, k.z); if (x < -20 || y < -20 || x > V.W + 20 || y > V.H + 20) continue; diamond(g, x, y, s, TYPE_COL[k.q.type] || MA.ACC, k.kind === 'done', M.sel && M.sel.q === k.q); }
    meB.classList.toggle('on', M.follow); }
  /* what changed since the last picture (checked ten times a second; drawn only when it differs) */
  function sig() { const m = mikoAt(), R = NV.NAV.route, w = NV.NAV.wp, o = NV.NAV.obj, a = A();
    return [M.follow ? 1 : 0, Math.round(m.x * 2), Math.round(m.z * 2), Math.round(m.yaw * 16), M.ppm.toFixed(3), M.cx.toFixed(1), M.cz.toFixed(1), body.clientWidth, body.clientHeight, R ? R.length + ':' + Math.round(R[R.length - 1][0]) : '-', NV.NAV.seg || 0,
      w ? Math.round(w.x) + ',' + Math.round(w.z) : '-', o ? Math.round(o.x) + ',' + Math.round(o.z) : '-', carnetList().filter(p => p.found).length, marks().map(k => k.q.id + k.kind).join(), M.sel ? M.sel.id : '', MA.PAPERS.wash ? 1 : 0, a && a.orbs ? a.orbs.filter(b => b.got).length : 0].join('|'); }
  // ---- the card at the foot: a quest (its route set), a place, a pin
  function showCard(html, col) { card.innerHTML = html; el.classList.add('card'); if (col) card.parentNode.style.setProperty('--qc', col); }
  function hideCard() { el.classList.remove('card'); if (M.sel) { M.sel = null; M.force = 1; } }
  body.querySelector('.cd .x').addEventListener('click', hideCard);
  const distTo = () => { const R = NV.NAV.route; return R && R.length > 1 ? MA.distWords(MA.routeLength(R)) : ''; };
  function pickQuest(k) { const QQ = Q(); M.sel = { id: 'q' + k.q.id, q: k.q, x: k.x, z: k.z }; P.blip('pop');
    if (k.kind !== 'done' && QQ && QQ.showRoute) QQ.showRoute(k.x, k.z, k.kind === 'now' && k.label ? k.label : k.q.goal);
    const n = npcById(k.q.npc), st = k.kind === 'now' ? (k.label ? 'Now: ' + k.label : 'Now') : k.kind === 'done' ? 'Done' : k.q.goal;
    const line = () => `<div class="ty"><i></i>${esc(n ? n.name : 'Quest')}</div><h3>${esc(k.q.title)}</h3><p>${esc(st)}${k.kind !== 'done' && distTo() ? '  ·  ' + distTo() : ''}</p>`;
    showCard(line() + (k.kind !== 'done' ? '<div class="bt"><button type="button" class="cl">Clear route</button></div>' : ''), TYPE_COL[k.q.type]);
    const cl = card.querySelector('.cl'); if (cl) cl.addEventListener('click', () => { NV.clearWaypoint(); hideCard(); M.force = 1; });
    setTimeout(() => { if (!M.dead && M.sel && M.sel.q === k.q) { const p = card.querySelector('p'); if (p) p.textContent = st + (k.kind !== 'done' && distTo() ? '  ·  ' + distTo() : ''); } }, 400);/* (the route is found a beat later) */
    M.force = 1; }
  function pickPlace(p) { M.sel = { id: 'p' + p.id }; P.blip('tick'); showCard(`<div class="ty">Place</div><h3>${esc(p.found ? p.name : 'Not found yet')}</h3><p>${p.found ? 'Found' : 'Somewhere near here'}</p>`); }
  function dropPin(x, z) { const QQ = Q(); if (!QQ || !QQ.showRoute) return; QQ.showRoute(x, z, ''); M.sel = { id: 'pin' }; P.blip('pop');
    showCard('<div class="ty">Pin</div><h3>Dropped pin</h3><p></p><div class="bt"><button type="button" class="cl">Clear</button></div>'); card.querySelector('.cl').addEventListener('click', () => { NV.clearWaypoint(); hideCard(); M.force = 1; });
    setTimeout(() => { const p = !M.dead && card.querySelector('p'); if (p) p.textContent = distTo(); }, 400); M.force = 1; }
  // ---- moving the view
  const toWorld = (sx, sy) => [M.cx + (sx - M.W / 2) / M.ppm, M.cz + (sy - M.H / 2) / M.ppm];
  function zoomAt(k, sx = M.W / 2, sy = M.H / 2) { const np = clamp(M.ppm * k, Z0, Z1); if (np === M.ppm) return; if (M.follow) { sx = M.W / 2; sy = M.H / 2; } const [wx, wz] = toWorld(sx, sy); M.ppm = np; M.cx = wx - (sx - M.W / 2) / np; M.cz = wz - (sy - M.H / 2) / np; }
  function pan(dx, dy) { M.follow = false; M.cx -= dx / M.ppm; M.cz -= dy / M.ppm; const pad = 60; M.cx = clamp(M.cx, Wm.X0 - pad, Wm.X0 + Wm.MW + pad); M.cz = clamp(M.cz, Wm.Z0 - pad, Wm.Z0 + Wm.MH + pad); }
  function recentre() { M.follow = true; const m = mikoAt(); M.cx = m.x; M.cz = m.z; P.blip('tick'); }
  body.querySelector('.zi').addEventListener('click', () => { zoomAt(1.5); P.blip('tick'); });
  body.querySelector('.zo').addEventListener('click', () => { zoomAt(1 / 1.5); P.blip('tick'); });
  meB.addEventListener('click', recentre);
  // the pointer: one finger drags (a tap picks, a hold drops a pin), two pinch
  const PT = new Map(); let g0 = null, hold = 0;
  const loc = e => { const r = mv.getBoundingClientRect(), sc = r.width / (mv.offsetWidth || 1) || 1; return [(e.clientX - r.left) / sc, (e.clientY - r.top) / sc]; };
  mv.addEventListener('pointerdown', e => { e.preventDefault(); try { mv.setPointerCapture(e.pointerId); } catch (_) { } const p = loc(e); PT.set(e.pointerId, p);
    if (PT.size === 1) { g0 = { x: p[0], y: p[1], lx: p[0], ly: p[1], moved: false, t: performance.now() }; clearTimeout(hold); hold = setTimeout(() => { if (g0 && !g0.moved && PT.size === 1) { const [wx, wz] = toWorld(g0.x, g0.y); g0.held = true; dropPin(wx, wz); } }, 560); }
    else { clearTimeout(hold); if (g0) g0.moved = true; const [a, b] = [...PT.values()]; M.pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, p: M.ppm }; } mv.classList.add('drag'); });
  mv.addEventListener('pointermove', e => { if (!PT.has(e.pointerId)) return; const p = loc(e); PT.set(e.pointerId, p);
    if (PT.size >= 2 && M.pinch) { const [a, b] = [...PT.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; zoomAt(M.pinch.p * d / M.pinch.d / M.ppm, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
    if (!g0) return; if (!g0.moved && Math.hypot(p[0] - g0.x, p[1] - g0.y) > 6) { g0.moved = true; clearTimeout(hold); } if (g0.moved) { pan(p[0] - g0.lx, p[1] - g0.ly); } g0.lx = p[0]; g0.ly = p[1]; });
  const up = e => { if (!PT.has(e.pointerId)) return; PT.delete(e.pointerId); if (PT.size < 2) M.pinch = null; if (PT.size) return; mv.classList.remove('drag'); clearTimeout(hold); const g = g0; g0 = null;
    if (!g || g.moved || g.held) return; tap(g.x, g.y); };
  mv.addEventListener('pointerup', up); mv.addEventListener('pointercancel', up);
  mv.addEventListener('wheel', e => { e.preventDefault(); const p = loc(e); zoomAt(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 40 : 1), -300, 300) * 0.002), p[0], p[1]); }, { passive: false });
  function tap(sx, sy) { const V = M.V; if (!V) return; const Pm = MA.viewP(V), vx = sx - V.ox, vy = sy - V.oy; let best = null, bd = 18;
    for (const k of marks()) { const [x, y] = Pm(k.x, k.z), d = Math.hypot(x - vx, y - vy); if (d < bd) { bd = d; best = k; } }
    if (best) return pickQuest(best); const p = MA.placeAt(V, vx, vy); if (p) return pickPlace(p); if (el.classList.contains('card')) hideCard(); }
  // ---- a frame: drawn only on a change
  draw(); M.sig = sig();
  return {
    tick(dt) { if (M.dead) return; M.acc += dt; M.force = M.force || 0; if (M.acc < 0.1 && !M.force) return; M.acc = 0; M.t3 = (M.t3 || 0) + 0.1;
      if (M.follow) { const m = mikoAt(); M.cx = m.x; M.cz = m.z; }
      const s = sig(); if (s !== M.sig || M.force || M.t3 > 3) { M.sig = s; M.force = 0; M.t3 = 0; draw(); } },
    key(e) { const k = e.code, st = 46; if (k === 'ArrowLeft' || k === 'KeyA') pan(st, 0); else if (k === 'ArrowRight' || k === 'KeyD') pan(-st, 0); else if (k === 'ArrowUp' || k === 'KeyW') pan(0, st); else if (k === 'ArrowDown' || k === 'KeyS') pan(0, -st);
      else if (k === 'Equal' || k === 'NumpadAdd') zoomAt(1.5); else if (k === 'Minus' || k === 'NumpadSubtract') zoomAt(1 / 1.5);
      else if (k === 'Digit0' || k === 'Numpad0' || k === 'KeyC' || k === 'Space') recentre();
      else if (k === 'Enter' || k === 'NumpadEnter' || k === 'KeyX') { const L = marks().filter(m => m.kind !== 'done'); if (!L.length) return true; M.ki = (M.ki + 1) % L.length; const m = L[M.ki]; M.follow = false; M.cx = m.x; M.cz = m.z; pickQuest(m); }
      else return false; M.force = 1; return true; },
    back() { if (el.classList.contains('card')) { hideCard(); return true; } return false; },
    close() { M.dead = true; clearTimeout(hold); for (const c of [c0, c1, c2]) { c.width = c.height = 1; } } };
}
