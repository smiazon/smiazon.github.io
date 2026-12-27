// NIGHTLINE: what you see while driving. Flat paint on the picture: white, one amber, and red and blue only for the police.
import { G, fmt, ORD, clamp } from './g.js';
const F = '"DIN Condensed","Bahnschrift SemiCondensed","Bahnschrift","Avenir Next Condensed","Arial Narrow",sans-serif', AM = '#e8912a', TAU = Math.PI * 2, INK = 'rgba(8,9,11,.62)';
export class HUD {
  constructor(canvas, minimap) { this.c = canvas; this.x = canvas.getContext('2d'); this.mm = minimap; this.pops = []; this.bn = null; this.talk = null; this.queue = []; this.region = ''; this.regionT = 0; this.glow = 0; this.song = null; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.outlines = new Map(); this.resize(); }
  resize() { const d = Math.min(2, devicePixelRatio || 1); this.c.width = innerWidth * d; this.c.height = innerHeight * d; this.s = Math.min(this.c.width / 1280, this.c.height / 720); if (innerWidth < 700) this.s = Math.max(this.s, d * 0.62); }
  pop(text, color = '#fff', sub = '') { const o = this.pops.find((p) => p.text === text && p.t < 0.9); if (o) { o.t = 0.12; o.sub = sub; return; } this.pops.push({ text, color, sub, t: 0 }); if (this.pops.length > 3) this.pops.shift(); }
  banner(text, sub = '', dur = 2.4) { this.bn = { text, sub, t: 0, dur }; }
  say(name, text, color) { if (!text) return; if (this.talk) { if (this.queue.length < 2) this.queue.push([name, text, color]); return; } this.talk = { name, text, color, t: 0, dur: 1.8 + text.length * 0.045 }; }
  nowPlaying(name) { this.song = { name, t: 0 }; }
  reset() { this.pops = []; this.bn = null; this.talk = null; this.queue = []; this.region = ''; this.glow = 0; }
  clear() { if (this.dirty) { this.x.clearRect(0, 0, this.c.width, this.c.height); this.dirty = false; } }
  /** text on its baseline, with a hard dark edge so it reads on anything */
  tx(t, x, y, size, color = '#fff', align = 'left', shade = true) { const c = this.x; c.font = `700 ${size}px ${F}`; c.textAlign = align; if (shade) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(t, x + 1.2 * this.s, y + 1.8 * this.s); } c.fillStyle = color; c.fillText(t, x, y); }
  wid(t, size) { this.x.font = `700 ${size}px ${F}`; return this.x.measureText(t).width; }
  box(x, y, w, h, c = INK) { this.x.fillStyle = c; this.x.fillRect(x, y, w, h); }

  draw(st, dt) {
    const x = this.x, W = this.c.width, H = this.c.height, s = this.s; x.clearRect(0, 0, W, H); this.dirty = true; x.textBaseline = 'alphabetic'; const P = G.session.player, m = 30 * s;
    if (st.chase || this.glow > 0.01) this._edges(st, dt, W, H, s);
    if (st.arrest) { this._arrest(st, W, H, s); return; }
    if (st.intro) { this._intro(st, W, H, s); this._talk(dt, W, H, s, st); return; }
    this._speed(P, st, W - m, H - m, s); if (st.mode === 'race') { this._raceMap(st, m, H - m, s); this._race(st, W, H, s, m); } else { this._cityMap(st, P, m, H - m, s, dt); this._street(st, W, H, s, m); }
    this._talk(dt, W, H, s, st); this._notes(st, P, dt, W, H, s); this._song(dt, W, H, s, m);
  }
  // ---------- speed: numbers, a lane line for the revs, a solid line for nitro ----------
  _speed(P, st, r, b, s) {
    const x = this.x, mph = G.save.opts.units === 'mph', v = Math.round(P.speed * (mph ? 2.237 : 3.6)), rpm = clamp((P.rpm - 900) / 6900, 0, 1), w = 212 * s, n = 14, y = b - 20 * s;
    this.tx(String(v), r - 44 * s, y - 16 * s, 86 * s, '#fff', 'right'); this.tx(mph ? 'mph' : 'km/h', r, y - 16 * s, 19 * s, 'rgba(255,255,255,.8)', 'right'); this.tx(P.gear === 0 ? 'R' : String(P.gear), r, y - 42 * s, 38 * s, rpm > 0.93 ? AM : '#fff', 'right');
    for (let i = 0; i < n; i++) { const on = i / n < rpm; x.fillStyle = on ? (i > n - 3 ? AM : '#fff') : 'rgba(255,255,255,.2)'; x.fillRect(r - w + i * (w / n), y - 6 * s, w / n - 5 * s, 5 * s); }
    x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(r - w, y + 6 * s, w - 5 * s, 9 * s); x.fillStyle = P.nitroOn ? '#fff' : AM; x.fillRect(r - w, y + 6 * s, (w - 5 * s) * P.nitro, 9 * s);
    if (P.flat > 0) this.tx('Flat tyre', r - w, y - 14 * s, 20 * s, AM);
  }
  // ---------- race ----------
  _raceMap(st, x0, b, s) {
    const x = this.x, R = st.route, S = 168 * s; let o = this.outlines.get(R); if (!o) { let a = 1e9, c = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < R.n; i++) { a = Math.min(a, R.x[i]); c = Math.max(c, R.x[i]); d = Math.min(d, R.z[i]); e = Math.max(e, R.z[i]); } o = { cx: (a + c) / 2, cz: (d + e) / 2, k: 1 / Math.max(c - a, e - d), w: c - a, h: e - d }; const p = new Path2D(); for (let i = 0; i < R.n; i += 2) { const px = -(R.x[i] - o.cx) * o.k, py = -(R.z[i] - o.cz) * o.k; i ? p.lineTo(px, py) : p.moveTo(px, py); } if (R.closed) p.closePath(); o.path = p; this.outlines.set(R, o); }
    const h = Math.max(o.h * o.k, 0.3) * S, w = Math.max(o.w * o.k, 0.3) * S, cx = x0 + w / 2 + 6 * s, cy = b - h / 2 - 6 * s; x.save(); x.translate(cx, cy); x.scale(S, S); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = 'rgba(8,9,11,.75)'; x.lineWidth = 11 * s / S; x.stroke(o.path); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 4 * s / S; x.stroke(o.path); x.restore();
    const at = (wx, wz) => [cx - (wx - o.cx) * o.k * S, cy - (wz - o.cz) * o.k * S], dot = (p, r, c) => { x.fillStyle = '#08090b'; x.beginPath(); x.arc(p[0], p[1], r + 2 * s, 0, TAU); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(p[0], p[1], r, 0, TAU); x.fill(); };
    { const p = at(R.x[0], R.z[0]), nx = -R.tz[0], nz = R.tx[0]; x.strokeStyle = '#fff'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(p[0] - nx * 9 * s, p[1] - nz * 9 * s); x.lineTo(p[0] + nx * 9 * s, p[1] + nz * 9 * s); x.stroke(); }
    for (const r of st.cars) if (!r.isPlayer) dot(at(r.car.pos.x, r.car.pos.z), 4 * s, r.color); dot(at(G.session.player.pos.x, G.session.player.pos.z), 6 * s, AM);
  }
  _race(st, W, H, s, m) {
    const x = this.x, r = W - m; let y = m + 58 * s;
    if (!st.solo) { this.tx(String(st.pos), m, y, 84 * s); this.tx('/' + st.total, m + this.wid(String(st.pos), 84 * s) + 4 * s, y, 30 * s, 'rgba(255,255,255,.75)'); y += 34 * s; } else y -= 22 * s;
    if (st.laps > 1) { this.tx(`Lap ${st.lap}/${st.laps}`, m, y, 26 * s); y += 30 * s; }
    // who is just ahead, who is just behind
    if (!st.done && !st.lights && st.time > 3) for (const [q, sg] of [[st.ahead, '-'], [st.behind, '+']]) if (q && q.gap < 60) { x.fillStyle = q.r.color; x.fillRect(m, y - 15 * s, 4 * s, 17 * s); this.tx(q.r.rival ? q.r.rival.short : 'You', m + 11 * s, y, 20 * s, '#fff'); this.tx(sg + q.gap.toFixed(1), m + 128 * s, y, 20 * s, 'rgba(255,255,255,.8)', 'right'); y += 25 * s; }
    this.tx(fmt(st.time), r, m + 34 * s, 46 * s, '#fff', 'right'); let z = m + 60 * s;
    if (st.laps > 1) { this.tx('Lap ' + fmt(st.lapTime), r, z, 22 * s, 'rgba(255,255,255,.85)', 'right'); z += 25 * s; } if (st.target) this.tx('Beat ' + fmt(st.target), r, z, 22 * s, AM, 'right'); else if (st.best) this.tx('Best ' + fmt(st.best), r, z, 22 * s, 'rgba(255,255,255,.7)', 'right'); z += 32 * s;
    if (st.sector) { const q = st.sector, w = 40 * s; for (let k = 0; k < 3; k++) { x.fillStyle = k === q.k ? (q.d === null || q.d < 0 ? AM : '#fff') : 'rgba(255,255,255,.25)'; x.fillRect(r - 3 * w + k * w + 4 * s, z - 14 * s, w - 4 * s, 5 * s); } this.tx(q.d === null ? q.t.toFixed(2) : (q.d < 0 ? '-' : '+') + Math.abs(q.d).toFixed(2), r, z + 14 * s, 24 * s, q.d !== null && q.d < 0 ? AM : '#fff', 'right'); }
    if (st.lights) { const R = 25 * s, g = 66 * s, cx = W / 2, cy = H * 0.1; this.box(cx - 2.5 * g - 8 * s, cy - R - 14 * s, 5 * g + 16 * s, 2 * R + 28 * s, 'rgba(8,9,11,.86)'); for (let k = 0; k < 5; k++) { x.fillStyle = k < st.lit ? '#ff2a1c' : '#26282d'; x.beginPath(); x.arc(cx + (k - 2) * g, cy, R, 0, TAU); x.fill(); } }
    else if (st.go > 0) { x.globalAlpha = Math.min(1, st.go * 2); this.tx('Go', W / 2, H * 0.29, 120 * s, '#fff', 'center'); x.globalAlpha = 1; }
    if (st.wrong) this._plate('Wrong way', W / 2, H * 0.2, s, AM, '#0a0b0d'); else if (st.missed) this._plate('Missed the corner. Turn back', W / 2, H * 0.2, s, AM, '#0a0b0d', G.input.lastDevice === 'pad' ? 'Back' : 'R'); else if (st.turn && !st.lights) this._turn(st.turn, W / 2, H * 0.17, s);
  }
  _plate(t, cx, cy, s, bg, fg, key) { const w = this.wid(t, 30 * s) + 40 * s, kw = key ? this.wid(key, 24 * s) + 34 * s : 0; this.box(cx - (w + kw) / 2, cy - 24 * s, w + kw, 46 * s, bg); this.tx(t, cx - (w + kw) / 2 + 20 * s, cy + 9 * s, 30 * s, fg, 'left', false); if (key) { this.box(cx + (w + kw) / 2 - kw + 2 * s, cy - 16 * s, kw - 16 * s, 30 * s, fg); this.tx(key, cx + (w + kw) / 2 - kw / 2 - 6 * s, cy + 7 * s, 24 * s, bg, 'center', false); } }
  /** chevrons like the boards on the outside of a bend */
  _turn(t, cx, cy, s) { const x = this.x, n = t.sharp ? 3 : 2, k = t.right ? 1 : -1, near = clamp(1.3 - t.d / 150, 0.35, 1), ph = (performance.now() / 420) % n; x.globalAlpha = near; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 40 * s * k; x.fillStyle = Math.floor(ph) === i ? '#fff' : AM; x.beginPath(); x.moveTo(cx + o - 16 * s * k, cy - 25 * s); x.lineTo(cx + o + 4 * s * k, cy - 25 * s); x.lineTo(cx + o + 22 * s * k, cy); x.lineTo(cx + o + 4 * s * k, cy + 25 * s); x.lineTo(cx + o - 16 * s * k, cy + 25 * s); x.lineTo(cx + o + 2 * s * k, cy); x.closePath(); x.fill(); } x.globalAlpha = 1; }
  _intro(st, W, H, s) { const k = clamp(st.intro * 2, 0, 1), y = H - 90 * s; this.x.globalAlpha = k; this.tx(st.name, 56 * s, y, 74 * s); this.tx(`${(st.route.L / 1000).toFixed(2)} km` + (st.laps > 1 ? `, ${st.laps} laps` : '') + (st.solo ? '' : `, ${st.total} cars`), 56 * s, y + 34 * s, 28 * s, AM); this.x.globalAlpha = 1; }
  // ---------- free drive ----------
  _cityMap(st, P, x0, b, s, dt) {
    const x = this.x, mm = this.mm, S = 178 * s, cx = x0 + S / 2, cy = b - S / 2, span = 190 + Math.min(90, P.speed * 1.3); this.span = this.span ? this.span + (span - this.span) * Math.min(1, dt * 1.2) : span; const sc = S / 2 / this.span / mm.scale, px = s / sc, cam = G.camera, e = cam.matrixWorld.elements, yaw = Math.atan2(-e[8], -e[10]);
    x.save(); x.beginPath(); x.rect(x0, b - S, S, S); x.clip(); x.fillStyle = '#0a0b0e'; x.fillRect(x0, b - S, S, S); x.translate(cx, cy + S * 0.16); x.rotate(Math.PI + yaw); x.scale(sc, sc); x.translate(-(P.pos.x - mm.minX) * mm.scale, -(P.pos.z - mm.minZ) * mm.scale); x.drawImage(mm.canvas, 0, 0);
    const X = (v) => (v - mm.minX) * mm.scale, Z = (v) => (v - mm.minZ) * mm.scale, dot = (a, c, r, col, ring) => { x.fillStyle = col; x.beginPath(); x.arc(X(a), Z(c), r * px, 0, TAU); x.fill(); if (ring) { x.strokeStyle = ring; x.lineWidth = 2 * px; x.stroke(); } };
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3 * px; for (const c of st.cuts) if (st.found[c.id]) { const mz = (c.z0 + c.z1) / 2, mx = (c.x0 + c.x1) / 2; x.beginPath(); if (c.alongX) { x.moveTo(X(c.x0), Z(mz)); x.lineTo(X(c.x1), Z(mz)); } else { x.moveTo(X(mx), Z(c.z0)); x.lineTo(X(mx), Z(c.z1)); } x.stroke(); }
    if (st.route) { x.strokeStyle = st.goalColor; x.lineWidth = 6 * px; x.lineJoin = 'round'; x.beginPath(); st.route.forEach(([a, c], i) => (i ? x.lineTo(X(a), Z(c)) : x.moveTo(X(a), Z(c)))); x.stroke(); }
    for (const p of st.parked) dot(p.x, p.z, p === st.goal ? 7 : 5, p.color, p === st.goal ? '#fff' : null); for (const r of st.racers) if (!r.isPlayer) dot(r.car.pos.x, r.car.pos.z, 4.5, r.color);
    for (const u of st.units) if (st.chase || u.car.pos.distanceTo(P.pos) < 170) dot(u.car.pos.x, u.car.pos.z, 5.5, st.chase ? (u.k > 0.5 ? '#ff3b30' : '#3d7bff') : '#7f93b5', '#fff'); if (st.heli) dot(st.heli.pos.x, st.heli.pos.z, 6, '#fff', '#3d7bff'); if (st.dare) dot(st.dare.x, st.dare.z, 8, st.goalColor, '#fff'); x.restore();
    x.fillStyle = AM; const ay = cy + S * 0.16; x.save(); x.translate(cx, ay); x.rotate(-(P.yaw - yaw)); x.beginPath(); x.moveTo(0, -11 * s); x.lineTo(7.5 * s, 8 * s); x.lineTo(0, 4 * s); x.lineTo(-7.5 * s, 8 * s); x.closePath(); x.fill(); x.restore();
    if (st.goal) { const dx = st.goal.x - P.pos.x, dz = st.goal.z - P.pos.z, d = Math.hypot(dx, dz); if (d > this.span * 0.9) { const a = Math.atan2(dx, dz) - yaw, ux = -Math.sin(a), uy = -Math.cos(a), k = Math.min(S / 2 / Math.max(0.001, Math.abs(ux)), (uy > 0 ? S * 0.34 : S * 0.66) / Math.max(0.001, Math.abs(uy))); x.fillStyle = st.goalColor; x.fillRect(cx + ux * k - 5 * s, ay + uy * k - 5 * s, 10 * s, 10 * s); } this.tx(d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m', x0 + S + 12 * s, b, 22 * s, st.goalColor); this.tx(st.dare ? 'First to the light' : 'Race ' + st.goal.name, x0 + S + 12 * s, b - 24 * s, 22 * s); }
    if (st.region !== this.region) { this.region = st.region; this.regionT = 3; } if (this.regionT > 0) { this.regionT -= dt; x.globalAlpha = Math.min(1, this.regionT * 1.6); this.tx(this.region, x0, b - S - 10 * s, 26 * s); x.globalAlpha = 1; }
  }
  _street(st, W, H, s, m) {
    const x = this.x, cx = W / 2;
    if (st.roll > 0) { this.tx('+' + st.roll, W - m, m + 34 * s, 46 * s, '#fff', 'right'); this.tx('rep', W - m, m + 58 * s, 22 * s, 'rgba(255,255,255,.75)', 'right'); }
    if (!st.chase) { if (st.patrol) { this.box(cx - 74 * s, m - 6 * s, 148 * s, 34 * s); x.fillStyle = '#7f93b5'; x.fillRect(cx - 62 * s, m + 5 * s, 12 * s, 12 * s); this.tx(`Patrol ${Math.round(st.patrol / 10) * 10} m`, cx - 42 * s, m + 19 * s, 23 * s); } return; }
    // wanted: five blocks, seen or searching, how far and which way
    const w = 330 * s, x0 = cx - w / 2, y = m - 8 * s, n = clamp(Math.floor(st.heat), 1, 5), fl = Math.floor(performance.now() / 430) % 2, col = st.seen ? (fl ? '#ff3b30' : '#3d7bff') : 'rgba(255,255,255,.75)'; this.box(x0, y, w, 74 * s, 'rgba(8,9,11,.8)');
    this.tx('Wanted', x0 + 14 * s, y + 28 * s, 25 * s); for (let i = 0; i < 5; i++) { x.fillStyle = i < n ? (st.seen ? ((i + fl) % 2 ? '#ff3b30' : '#3d7bff') : '#fff') : 'rgba(255,255,255,.18)'; x.fillRect(x0 + 92 * s + i * 25 * s, y + 11 * s, 20 * s, 18 * s); }
    { const ax = x0 + w - 98 * s, ay = y + 20 * s; if (st.bear !== undefined) { x.save(); x.translate(ax, ay); x.rotate(-st.bear); x.fillStyle = col; x.beginPath(); x.moveTo(0, -12 * s); x.lineTo(9 * s, 9 * s); x.lineTo(0, 4 * s); x.lineTo(-9 * s, 9 * s); x.closePath(); x.fill(); x.restore(); } this.tx(st.near < 900 ? Math.round(st.near / 5) * 5 + ' m' : '', x0 + w - 14 * s, y + 28 * s, 25 * s, '#fff', 'right'); }
    const lab = st.bust > 0.04 ? 'Boxed in. Move' : st.seen ? (st.heli && st.heli.lock > 0.5 ? 'In the light' : 'They see you') : st.dark ? 'Searching, lights off' : 'Searching'; this.tx(lab, x0 + 14 * s, y + 55 * s, 23 * s, st.bust > 0.04 ? '#ff6a60' : st.seen ? '#fff' : AM);
    const p = st.bust > 0.04 ? st.bust : st.hide; x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(x0 + 14 * s, y + 63 * s, w - 28 * s, 4 * s); x.fillStyle = st.bust > 0.04 ? '#ff3b30' : AM; x.fillRect(x0 + 14 * s, y + 63 * s, (w - 28 * s) * clamp(p, 0, 1), 4 * s); if (st.heli) { this.box(x0, y + 78 * s, 104 * s, 28 * s, 'rgba(8,9,11,.8)'); this.tx('Helicopter', x0 + 12 * s, y + 98 * s, 21 * s); }
  }
  /** red and blue light on the side of the picture they are coming from */
  _edges(st, dt, W, H, s) {
    const u = G.police.nearest, on = st.chase && st.near < 170 ? (1 - st.near / 170) ** 0.7 : st.arrest ? 0.6 : 0; this.glow += (on - this.glow) * Math.min(1, dt * 4); if (this.glow < 0.01) return; const x = this.x, b = st.bear || 0; this.gx = (this.gx || 0) + (-Math.sin(b) - (this.gx || 0)) * Math.min(1, dt * 5); this.gy = (this.gy || 0) + (-Math.cos(b) - (this.gy || 0)) * Math.min(1, dt * 5); const k = u ? u.k || 0 : 0.5, l = Math.hypot(this.gx, this.gy) || 1, ux = this.gx / l, uy = this.gy / l;
    const at = (o, c, a) => { const px = W / 2 + (ux - uy * o) * W * 0.62, py = H / 2 + (uy + ux * o) * H * 0.62, r = W * 0.36, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.4, `rgba(${c},${a * 0.35})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, 0, W, H); }; at(0.22, '255,40,30', this.glow * (0.2 + 0.75 * k)); at(-0.22, '40,100,255', this.glow * (0.2 + 0.75 * (1 - k)));
  }
  _arrest(st, W, H, s) { const A = st.arrest, x = this.x, k = clamp((A.t - 1.6) * 1.5, 0, 1); if (k <= 0) return; x.globalAlpha = k; const y = H - 150 * s; this.tx('Arrested', 56 * s, y, 96 * s); const m = Math.floor(A.run / 60), sec = Math.floor(A.run % 60); this.tx(`Wanted level ${A.heat}, ${m ? m + ' min ' : ''}${sec} s on the run` + (A.lost ? `, ${A.lost} rep lost` : ''), 56 * s, y + 38 * s, 28 * s, AM); x.globalAlpha = 1; }
  // ---------- words ----------
  _talk(dt, W, H, s, st) { const t = this.talk; if (!t) return; t.t += dt; if (t.t > t.dur + 0.4) { this.talk = null; const n = this.queue.shift(); if (n) this.say(...n); return; } const x = this.x; x.globalAlpha = clamp(Math.min(t.t * 6, (t.dur + 0.4 - t.t) * 3), 0, 1); const a = this.wid(t.name, 23 * s), b = this.wid(t.text, 23 * s), w = a + b + 42 * s, y = H * (st.intro ? 0.16 : 0.9); this.box(W / 2 - w / 2, y - 24 * s, w, 36 * s); x.fillStyle = t.color; x.fillRect(W / 2 - w / 2, y - 24 * s, 5 * s, 36 * s); this.tx(t.name, W / 2 - w / 2 + 17 * s, y + 2 * s, 23 * s, t.color, 'left', false); this.tx(t.text, W / 2 - w / 2 + 27 * s + a, y + 2 * s, 23 * s, '#fff', 'left', false); x.globalAlpha = 1; }
  _notes(st, P, dt, W, H, s) {
    const x = this.x, cx = W / 2; if (st.prompt) { const { key, text, sub } = st.prompt, y = H * 0.79, tw = this.wid(text, 30 * s), kw = key ? Math.max(34 * s, this.wid(key, 25 * s) + 20 * s) : 0, w = tw + (key ? kw + 12 * s : 0) + 32 * s; this.box(cx - w / 2, y - 28 * s, w, 50 * s, 'rgba(8,9,11,.8)'); let q = cx - w / 2 + 16 * s; if (key) { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(q, y - 19 * s, kw, 32 * s, 5 * s); x.fill(); this.tx(key, q + kw / 2, y + 6 * s, 25 * s, '#0a0b0d', 'center', false); q += kw + 12 * s; } this.tx(text, q, y + 7 * s, 30 * s, '#fff', 'left', false); if (sub) this.tx(sub, cx, y - 38 * s, 23 * s, 'rgba(255,255,255,.9)', 'center'); }
    else if (G.session.drift > 0.6) this.tx(`Slide ${G.session.drift.toFixed(1)}`, W - 30 * s, H - 152 * s, 28 * s, AM, 'right'); else if (P.draft > 0.4) this.tx('Slipstream', W - 30 * s, H - 152 * s, 26 * s, '#fff', 'right');
    if (this.bn) { const b = this.bn; b.t += dt; if (b.t > b.dur) this.bn = null; else { x.globalAlpha = Math.min(1, b.t * 6, (b.dur - b.t) * 3); this.tx(b.text, cx, H * 0.31, 74 * s, '#fff', 'center'); if (b.sub) this.tx(b.sub, cx, H * 0.31 + 36 * s, 29 * s, AM, 'center'); x.globalAlpha = 1; } }
    for (let i = this.pops.length - 1; i >= 0; i--) if ((this.pops[i].t += dt) > 1.7) this.pops.splice(i, 1);
    this.pops.forEach((p, i) => { x.globalAlpha = Math.min(1, p.t * 8) * (1 - Math.max(0, (p.t - 1.2) / 0.5)); const y = H * 0.43 + i * 34 * s - (this.calm ? 0 : p.t * 10 * s), a = this.wid(p.text, 30 * s), b = p.sub ? this.wid(p.sub, 26 * s) + 12 * s : 0, q = cx - (a + b) / 2; this.tx(p.text, q, y, 30 * s, p.color); if (p.sub) this.tx(p.sub, q + a + 12 * s, y, 26 * s, AM); x.globalAlpha = 1; });
  }
  _song(dt, W, H, s, m) { const q = this.song; if (!q) return; q.t += dt; if (q.t > 4.5) { this.song = null; return; } const x = this.x, y = H * 0.56; x.globalAlpha = Math.min(1, q.t * 4, (4.5 - q.t) * 2); for (let i = 0; i < 4; i++) { x.fillStyle = AM; const h = (6 + 14 * Math.abs(Math.sin(q.t * (3 + i) + i))) * s; x.fillRect(m + i * 6 * s, y - h, 4 * s, h); } this.tx(q.name, m + 34 * s, y, 25 * s); x.globalAlpha = 1; }
}
export { ORD };
