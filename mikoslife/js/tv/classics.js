// ============================================================================
//  Fanal's classics, redrawn: the old Miko Arcade's three (Banana Dash, Monkey Snake, Pong) as smooth, vector games in the console's
//  own 384×216 picture, with its title, pause and game-over screens. Loaded the first time one is opened (tvconsole.js `load`).
//  K is the console's kit (drawing, sounds, particles, keys). Nothing is allocated per frame: items, trails and the snake are pools.
// ============================================================================
const TAU = Math.PI * 2;
function vdog(c, x, y, s, flip, ph, col = '#c8703a') {/* Miko, in shapes: red fawn, navy sweater, red tuque; feet on y */
  c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); const l = Math.sin(ph) * 3;
  c.fillStyle = '#a85a2c'; for (const [lx, o] of [[-7, l], [-3, -l], [5, -l], [9, l]]) { c.fillRect(lx + o * .3, -6, 2.4, 6); }
  c.fillStyle = col; c.beginPath(); c.ellipse(1, -10, 11, 5.5, 0, 0, TAU); c.fill(); c.fillStyle = '#1c274c'; c.beginPath(); c.ellipse(1, -10.5, 6.5, 5.6, 0, 0, TAU); c.fill();
  c.strokeStyle = col; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, -11); c.quadraticCurveTo(-15, -16 + l * .5, -13, -19); c.stroke();
  c.fillStyle = col; c.beginPath(); c.ellipse(12, -16, 5.5, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(17, -14.5, 3.6, 2.6, 0, 0, TAU); c.fillStyle = '#f0d4b4'; c.fill();
  c.fillStyle = '#16100c'; c.beginPath(); c.arc(20.3, -15, 1, 0, TAU); c.fill(); c.beginPath(); c.arc(14, -17.5, .8, 0, TAU); c.fill(); c.fillStyle = '#7a3a1c'; c.beginPath(); c.ellipse(9, -15, 1.8, 3.6, .3, 0, TAU); c.fill();
  c.fillStyle = '#d8343c'; c.beginPath(); c.ellipse(12, -20, 5, 3.2, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#f4efe6'; c.fillRect(7, -20.2, 10, 1.4); c.beginPath(); c.arc(11, -24, 1.6, 0, TAU); c.fill(); c.restore(); }
function banana(c, x, y, r, col = '#f4cf3a', rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.strokeStyle = col; c.lineWidth = r * .55; c.lineCap = 'round'; c.beginPath(); c.arc(0, -r * .5, r, .35, Math.PI - .35); c.stroke();
  c.strokeStyle = '#6a4a1c'; c.lineWidth = r * .25; c.beginPath(); c.moveTo(-r * .92, -r * .1); c.lineTo(-r * 1.05, -r * .35); c.stroke(); c.restore(); }
function night(K, g, top = '#070914', bot = '#1c2550') { const { c, LW, LH } = K; if (!g.sky) { g.sky = c.createLinearGradient(0, 0, 0, LH); g.sky.addColorStop(0, top); g.sky.addColorStop(1, bot); } c.fillStyle = g.sky; c.fillRect(0, 0, LW, LH); }

// ================================================================ BANANA DASH: catch what falls, dodge the cobbles, dash for the far ones
export function dash(K) { const { c, LW, LH, R, clamp, SFX, burst, float, glow, disc, hash } = K; const GY = 190, IT = Array.from({ length: 24 }, () => ({ on: false, k: 0, x: 0, y: 0, v: 0, r: 0, w: 0 })), TR = Array.from({ length: 10 }, () => ({ x: 0, l: 0 })), g = {};
  const KIND = [{ p: 10, good: 1 }, { p: 15, good: 1 }, { p: 60, good: 1 }, { p: 0, good: 0 }, { p: 0, good: 2 }];/* banana, bone, gold banana, cobble, heart */
  let x, v, fl, ph, dashT, dashCd, spawnT, el, combo, lv, ban, inv, tr;
  return { overTitle: '',
    init() { x = LW / 2; v = 0; fl = false; ph = 0; dashT = 0; dashCd = 0; spawnT = .6; el = 0; combo = 0; lv = 1; ban = 2.6; inv = 0; tr = 0; this.score = 0; this.lives = 3; for (const i of IT) i.on = false; for (const t of TR) t.l = 0; },
    press(k) { if (k === 'Space' && dashCd <= 0) { dashT = .2; dashCd = .9; SFX.jump(); } },
    step(dt) { el += dt; ban -= dt; inv = Math.max(0, inv - dt); dashCd -= dt; const nl = 1 + (el / 25 | 0); if (nl !== lv) { lv = nl; ban = 2.6; SFX.level(); }
      const ax = K.hx(); if (ax) fl = ax < 0; const top = dashT > 0 ? 420 : 190; if (dashT > 0) { dashT -= dt; v = (fl ? -1 : 1) * top; if ((tr += dt) > .02) { tr = 0; for (const t of TR) if (t.l <= 0) { t.x = x; t.l = .25; break; } } }
      else v += (ax * top - v) * Math.min(1, dt * (ax ? 9 : 7)); x = clamp(x + v * dt, 16, LW - 16); ph += Math.abs(v) * dt * .09; for (const t of TR) t.l -= dt;
      if ((spawnT -= dt) <= 0) { spawnT = Math.max(.22, .75 - lv * .07) * R(.7, 1.2); const r = Math.random(), k = r < .08 * Math.min(3, lv) + .1 ? 3 : r < .5 ? 0 : r < .8 ? 1 : r < .95 ? 2 : (this.lives < 3 ? 4 : 0);
        for (const i of IT) if (!i.on) { i.on = true; i.k = k; i.x = R(20, LW - 20); i.y = -10; i.v = R(55, 80) + lv * 14 + (k === 3 ? 20 : 0); i.r = R(0, TAU); i.w = R(-3, 3); break; } }
      for (const i of IT) { if (!i.on) continue; i.y += i.v * dt; i.r += i.w * dt; const hit = Math.abs(i.x - (x + (fl ? -4 : 4))) < 16 && i.y > GY - 28 && i.y < GY - 2;
        if (hit) { i.on = false; const K2 = KIND[i.k]; if (K2.good === 0) { if (inv > 0) continue; this.lives--; inv = 1.4; K.shake = .35; combo = 0; SFX.hit(); burst(i.x, i.y, '#a8a4b0', 12, 90); if (this.lives <= 0) return K.end(); }
          else if (K2.good === 2) { this.lives = Math.min(3, this.lives + 1); SFX.heart(); burst(i.x, i.y, '#e8455a', 12, 80); }
          else { combo++; const m = Math.min(5, 1 + (combo / 5 | 0)), p = K2.p * m; this.score += p; (i.k === 2 ? SFX.gold : SFX.bone)(); burst(i.x, i.y, i.k === 2 ? '#ffd27a' : '#f4e6a0', i.k === 2 ? 14 : 7, 70); float(i.x, i.y - 10, m > 1 ? '+' + p + ' x' + m : '+' + p); } continue; }
        if (i.y > GY + 4) { i.on = false; if (KIND[i.k].good === 1) { combo = 0; burst(i.x, GY, 'rgba(244,207,58,.6)', 4, 30); } else if (i.k === 3) { burst(i.x, GY, '#8a8698', 5, 50); SFX.land(); } } } },
    draw() { night(K, g); for (let i = 0; i < 50; i++) { const a = .3 + .7 * Math.abs(Math.sin(K.t * .8 + i)); c.globalAlpha = a; disc(hash(i * 7) * LW, hash(i * 3) * 120, .6, '#e8e6f4'); } c.globalAlpha = 1;
      glow(320, 40, 40, .35, 1); disc(320, 40, 9, '#f4f0dc');
      c.fillStyle = '#121a3a'; for (let i = 0; i < 16; i++) { const h = 30 + hash(i * 5) * 50; c.fillRect(i * 25, GY - h, 26, h); } c.fillStyle = 'rgba(255,214,130,.55)'; for (let i = 0; i < 60; i++) { const bx = hash(i * 13) * LW, by = GY - 6 - hash(i * 31) * 60; if (by > GY - (30 + hash((bx / 25 | 0) * 5) * 50) + 4) c.fillRect(bx, by, 2, 2.6); }
      const gg = g.gnd || (g.gnd = (() => { const q = c.createLinearGradient(0, GY, 0, LH); q.addColorStop(0, '#2c2a38'); q.addColorStop(1, '#16151e'); return q; })()); c.fillStyle = gg; c.fillRect(0, GY, LW, LH - GY); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, GY, LW, 1);
      for (const t of TR) if (t.l > 0) { c.globalAlpha = t.l * 1.6; vdog(c, t.x, GY, .95, fl, ph, '#e8a070'); } c.globalAlpha = 1;
      for (const i of IT) { if (!i.on) continue; c.globalAlpha = .25; disc(i.x, GY + 1, 4 * Math.min(1, i.y / GY), '#000'); c.globalAlpha = 1;
        if (i.k === 0) banana(c, i.x, i.y, 6, '#f4cf3a', i.r); else if (i.k === 2) { glow(i.x, i.y - 3, 16, .7); banana(c, i.x, i.y, 6.5, '#ffb52a', i.r); }
        else if (i.k === 1) { c.save(); c.translate(i.x, i.y); c.rotate(i.r); c.fillStyle = '#f1ead6'; c.fillRect(-5, -1.3, 10, 2.6); for (const sx of [-5, 5]) for (const sy of [-1.6, 1.6]) { c.beginPath(); c.arc(sx, sy, 1.9, 0, TAU); c.fill(); } c.restore(); }
        else if (i.k === 3) { c.save(); c.translate(i.x, i.y); c.rotate(i.r); c.fillStyle = '#7a7686'; c.beginPath(); c.moveTo(-6, -3); c.lineTo(-2, -6); c.lineTo(5, -5); c.lineTo(7, 1); c.lineTo(3, 5); c.lineTo(-5, 4); c.closePath(); c.fill(); c.fillStyle = '#9a96a6'; c.fillRect(-3, -4, 5, 2); c.restore(); }
        else { c.fillStyle = '#e8455a'; c.beginPath(); c.arc(i.x - 2.5, i.y - 1, 3, 0, TAU); c.arc(i.x + 2.5, i.y - 1, 3, 0, TAU); c.moveTo(i.x - 5.5, i.y); c.lineTo(i.x, i.y + 6); c.lineTo(i.x + 5.5, i.y); c.fill(); } }
      if (!(inv > 0 && K.blink(16))) { c.globalAlpha = .3; disc(x, GY + 1, 10, '#000'); c.globalAlpha = 1; vdog(c, x, GY, 1, fl, ph); }
      K.hud(this.score, combo >= 5 ? 'COMBO X' + Math.min(5, 1 + (combo / 5 | 0)) : 'LEVEL ' + lv, this.lives, K.hs.dash); c.fillStyle = 'rgba(243,234,216,.16)'; c.fillRect(LW - 46, 18, 30, 2); c.fillStyle = dashCd <= 0 ? '#e8b664' : 'rgba(232,182,100,.5)'; c.fillRect(LW - 46, 18, 30 * clamp(1 - dashCd / .9, 0, 1), 2);
      K.banner(lv > 1 ? 'Level ' + lv : 'Banana Dash', ban, lv > 1 ? 'FASTER' : ''); } }; }

// ================================================================ MONKEY SNAKE: a smooth snake on a grid; bananas grow it, rocks come with the levels
export function snake(K) { const { c, LW, LH, R, RI, SFX, burst, float, glow, disc } = K; const CW = 25, CH = 13, TS = 14, OX = (LW - CW * TS) / 2, OY = 22, MAX = CW * CH;
  const SX = new Int16Array(MAX), SY = new Int16Array(MAX), PX = new Int16Array(MAX), PY = new Int16Array(MAX), ROCK = new Uint8Array(MAX), Q = [];
  let n, dx, dy, acc, stepT, fx, fy, gx, gy, gT, eaten, lv, ban, grow, dead;
  const free = (x, y) => { if (ROCK[y * CW + x]) return false; for (let i = 0; i < n; i++) if (SX[i] === x && SY[i] === y) return false; return true; };
  const place = () => { for (let k = 0; k < 400; k++) { const x = RI(CW), y = RI(CH); if (free(x, y) && !(x === gx && y === gy) && !(x === fx && y === fy)) return [x, y]; } return [0, 0]; };
  return { overTitle: '',
    init() { n = 4; for (let i = 0; i < n; i++) { SX[i] = PX[i] = 8 - i; SY[i] = PY[i] = 6; } dx = 1; dy = 0; acc = 0; stepT = .14; Q.length = 0; ROCK.fill(0); fx = fy = gx = gy = -1; [fx, fy] = place(); gT = 0; eaten = 0; lv = 1; ban = 2.6; grow = 0; dead = 0; this.score = 0; },
    press(k) { const d = k === 'ArrowUp' || k === 'KeyW' ? [0, -1] : k === 'ArrowDown' || k === 'KeyS' ? [0, 1] : k === 'ArrowLeft' || k === 'KeyA' ? [-1, 0] : k === 'ArrowRight' || k === 'KeyD' ? [1, 0] : null;
      if (!d || Q.length > 1) return; const last = Q.length ? Q[Q.length - 1] : [dx, dy]; if (d[0] === -last[0] && d[1] === -last[1]) return; if (d[0] === last[0] && d[1] === last[1]) return; Q.push(d); SFX.move(); },
    step(dt) { ban -= dt; if (dead > 0) { if ((dead -= dt) <= 0) K.end(); return; } if (gx >= 0 && (gT -= dt) <= 0) gx = gy = -1;
      acc += dt; while (acc >= stepT) { acc -= stepT; if (Q.length) { [dx, dy] = Q.shift(); }
        for (let i = 0; i < n; i++) { PX[i] = SX[i]; PY[i] = SY[i]; } const hx = SX[0] + dx, hy = SY[0] + dy;
        if (hx < 0 || hy < 0 || hx >= CW || hy >= CH || ROCK[hy * CW + hx] || (() => { for (let i = 0; i < n - (grow ? 0 : 1); i++) if (SX[i] === hx && SY[i] === hy) return true; return false; })()) { dead = 1.1; K.shake = .4; SFX.hit(); burst(OX + SX[0] * TS + 7, OY + SY[0] * TS + 7, '#f4cf3a', 18, 100); acc = 0; return; }
        if (grow) { SX[n] = PX[n] = SX[n - 1]; SY[n] = PY[n] = SY[n - 1]; n++; grow--; }
        for (let i = n - 1; i > 0; i--) { SX[i] = SX[i - 1]; SY[i] = SY[i - 1]; } SX[0] = hx; SY[0] = hy;
        if (hx === fx && hy === fy) { eaten++; this.score += 10 * lv; grow += 2; SFX.bone(); burst(OX + fx * TS + 7, OY + fy * TS + 7, '#f4cf3a', 8, 60); float(OX + fx * TS + 7, OY + fy * TS, '+' + 10 * lv); [fx, fy] = place(); if (gx < 0 && Math.random() < .22) { [gx, gy] = place(); gT = 6; }
          if (eaten % 8 === 0) { lv++; ban = 2.6; stepT = Math.max(.065, stepT * .88); SFX.level(); for (let r = 0; r < 3; r++) { const [x, y] = place(); if (Math.abs(x - SX[0]) + Math.abs(y - SY[0]) > 4) ROCK[y * CW + x] = 1; } } }
        if (hx === gx && hy === gy) { this.score += 50 * lv; grow += 3; SFX.gold(); burst(OX + gx * TS + 7, OY + gy * TS + 7, '#ffb52a', 14, 80); float(OX + gx * TS + 7, OY + gy * TS, '+' + 50 * lv); gx = gy = -1; } } },
    draw() { c.fillStyle = '#0b1a14'; c.fillRect(0, 0, LW, LH); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { c.fillStyle = (x + y) & 1 ? '#10261c' : '#0e2219'; c.fillRect(OX + x * TS, OY + y * TS, TS, TS); }
      c.strokeStyle = 'rgba(232,182,100,.35)'; c.lineWidth = .6; c.strokeRect(OX - 1, OY - 1, CW * TS + 2, CH * TS + 2);
      for (let i = 0; i < MAX; i++) if (ROCK[i]) { const x = OX + (i % CW) * TS + 7, y = OY + (i / CW | 0) * TS + 7; c.fillStyle = '#5a5866'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); c.fillStyle = '#76748a'; c.beginPath(); c.arc(x - 1.5, y - 1.5, 3, 0, TAU); c.fill(); }
      const bob = Math.sin(K.t * 5) * 1; banana(c, OX + fx * TS + 7, OY + fy * TS + 9 + bob, 5); if (gx >= 0 && (gT > 1.5 || K.blink(8))) { glow(OX + gx * TS + 7, OY + gy * TS + 7, 14, .7); banana(c, OX + gx * TS + 7, OY + gy * TS + 9 + bob, 5.5, '#ffb52a'); }
      const k = dead > 0 ? 1 : Math.min(1, acc / stepT), qx = i => OX + (PX[i] + (SX[i] - PX[i]) * k) * TS + 7, qy = i => OY + (PY[i] + (SY[i] - PY[i]) * k) * TS + 7;
      c.lineCap = c.lineJoin = 'round'; for (let pass = 0; pass < 2; pass++) { c.strokeStyle = pass ? '#8a5428' : '#5a3412'; c.lineWidth = pass ? 8.5 : 11; c.beginPath(); for (let i = 0; i < n; i++) { if (i) c.lineTo(qx(i), qy(i)); else c.moveTo(qx(i), qy(i)); } c.stroke(); }
      const hx = qx(0), hy = qy(0); c.fillStyle = '#8a5428'; c.beginPath(); c.arc(hx, hy, 6.5, 0, TAU); c.fill(); c.fillStyle = '#e8b880'; c.beginPath(); c.ellipse(hx + dx * 2, hy + dy * 2, 4.2, 3.6, 0, 0, TAU); c.fill();
      c.fillStyle = '#16100c'; for (const s of [-1, 1]) { c.beginPath(); c.arc(hx + dx * 2.5 - dy * s * 2.2, hy + dy * 2.5 + dx * s * 2.2, 1, 0, TAU); c.fill(); }
      K.hud(this.score, 'LEVEL ' + lv, -1, K.hs.snake); K.banner(lv > 1 ? 'Level ' + lv : 'Monkey Snake', ban, lv > 1 ? 'ROCKS' : ''); } }; }

// ================================================================ PONG: first to seven against the night watchman; the paddle's motion puts spin on the ball
export function pong(K) { const { c, LW, LH, R, clamp, SFX, burst, glow, disc } = K; const T0 = 22, T1 = LH - 8, PH = 32, TRN = 14, TX = new Float32Array(TRN), TY = new Float32Array(TRN);
  let py, pv, cy, bx, by, vx, vy, me, cpu, rally, long, serveT, ti, flash;
  const serve = d => { bx = LW / 2; by = (T0 + T1) / 2; const a = R(-.5, .5), s = 150; vx = Math.cos(a) * s * d; vy = Math.sin(a) * s; serveT = .9; rally = 0; for (let i = 0; i < TRN; i++) { TX[i] = bx; TY[i] = by; } };
  const hit = (x, y, d) => { if ((d < 0 ? bx < x + 4 && bx > x - 6 : bx > x - 4 && bx < x + 6) && Math.abs(by - y) < PH / 2 + 3 && Math.sign(vx) === d) { const o = (by - y) / (PH / 2), s = Math.min(380, Math.hypot(vx, vy) * 1.06);
          const a = o * .9 + (d < 0 ? pv : 0) * .0015; vx = -d * Math.cos(a) * s; vy = Math.sin(a) * s; rally++; long = Math.max(long, rally); SFX.bone(); burst(bx, by, '#f3ead8', 6, 60, 0); flash = .08; } };
  return { overTitle: '',
    init() { py = cy = (T0 + T1) / 2; pv = 0; me = cpu = 0; long = 0; ti = 0; flash = 0; this.score = 0; serve(Math.random() < .5 ? 1 : -1); },
    step(dt) { flash = Math.max(0, flash - dt); const ay = K.hy(); pv += (ay * 260 - pv) * Math.min(1, dt * 12); py = clamp(py + pv * dt, T0 + PH / 2, T1 - PH / 2);
      const tgt = vx > 0 ? by + vy * .08 : (T0 + T1) / 2, cs = 120 + me * 14 + cpu * 4; cy += clamp(tgt - cy, -cs * dt, cs * dt); cy = clamp(cy, T0 + PH / 2, T1 - PH / 2);
      if ((ti += dt) > .016) { ti = 0; for (let i = TRN - 1; i > 0; i--) { TX[i] = TX[i - 1]; TY[i] = TY[i - 1]; } TX[0] = bx; TY[0] = by; }
      if (serveT > 0) { serveT -= dt; return; } bx += vx * dt; by += vy * dt;
      if (by < T0 + 3 && vy < 0 || by > T1 - 3 && vy > 0) { vy = -vy; SFX.land(); }
      hit(18, py, -1); hit(LW - 18, cy, 1);
      if (bx < -8 || bx > LW + 8) { const mine = bx > LW; if (mine) { me++; SFX.gold(); } else { cpu++; SFX.hit(); K.shake = .3; } burst(mine ? LW - 4 : 4, by, mine ? '#e8b664' : '#e8455a', 16, 110);
        this.score = me * 100 + long * 10; if (me >= 7 || cpu >= 7) { if (me >= 7) { this.score += 500; this.overTitle = 'You win'; } return K.end(); } serve(mine ? -1 : 1); } },
    draw() { c.fillStyle = '#0a0f24'; c.fillRect(0, 0, LW, LH); c.fillStyle = 'rgba(243,234,216,.08)'; for (let y = T0 + 4; y < T1; y += 10) c.fillRect(LW / 2 - .5, y, 1, 5);
      c.strokeStyle = 'rgba(232,182,100,.3)'; c.lineWidth = .6; c.strokeRect(6, T0, LW - 12, T1 - T0);
      K.serif(String(me), LW / 2 - 26, 62, 30, 'rgba(243,234,216,.18)', 2); K.serif(String(cpu), LW / 2 + 26, 62, 30, 'rgba(243,234,216,.18)', 0);
      for (let i = TRN - 1; i > 0; i--) { c.globalAlpha = (1 - i / TRN) * .35; disc(TX[i], TY[i], 3 * (1 - i / TRN) + .5, '#ffd27a'); } c.globalAlpha = 1;
      glow(bx, by, 14, .55); disc(bx, by, 3, '#fff6e0');
      for (const [x, y, col] of [[15, py, '#e8b664'], [LW - 19, cy, '#8bbcab']]) { glow(x + 2, y, 26, .18); c.fillStyle = col; c.fillRect(x, y - PH / 2, 4, PH); }
      if (flash > 0) { c.globalAlpha = flash * 3; c.fillStyle = '#fff'; c.fillRect(0, 0, LW, LH); c.globalAlpha = 1; }
      K.hud(this.score, 'RALLY ' + rally, -1, K.hs.pong); if (serveT > 0) K.caps(me + cpu ? 'Serve' : 'First to seven', LW / 2, LH / 2 + 30, 6.5, 'rgba(243,234,216,.6)', 1, 2); } }; }
