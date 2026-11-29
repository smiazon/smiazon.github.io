// Miko Arcade: three tiny 8-bit games drawn into a 256x192 canvas. They live in the Luciole console now (tvconsole.js), which
// starts each one (launch), shows this picture in a frame, and comes home when a game goes back to the menu here.
export function createTVGames(canvas, audio) {
  const W = 256, H = 192, c = canvas.getContext('2d');
  const C = { k: '#000000', w: '#fcfcfc', l: '#bcbcbc', d: '#545454', r: '#e40058', o: '#f87858', O: '#fca044', y: '#f8d800',
    Y: '#fcf0a0', t: '#d89850', s: '#a86830', n: '#6c3c10', f: '#e8b880', g: '#00b800', b: '#3cbcfc', B: '#0c1838', p: '#4428bc' };
  const R = (a, b) => a + Math.random() * (b - a), RI = n => (Math.random() * n) | 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

  // 3x5 bitmap font: glyph char + 5 rows of 3-bit masks
  const FONT = {};
  ("A75755 B65656 C74447 D65556 E74647 F74644 G74557 H55755 I72227 J11157 K55655 L44447 M57755 N65555 O75557 P75744 " +
   "Q25563 R65655 S74717 T72222 U55557 V55552 W55775 X55255 Y55222 Z71247 075557 126227 271747 371317 455711 574717 " +
   "674757 771122 875757 975717 -00700 :02020 !22202 .00002 >42124 <12421 ?71302 /11244 +02720 *05772 '22000")
    .split(' ').forEach(e => (FONT[e[0]] = [...e.slice(1)].map(Number)));
  function txt(s, x, y, col, sc = 1, al = 0, sh) {
    s = String(s).toUpperCase();
    const w = s.length * 4 * sc - sc;
    x = (al === 1 ? x - w / 2 : al === 2 ? x - w : x) | 0;
    if (sh) txt(s, x + sc, y + sc, sh, sc);
    for (let i = 0; i < s.length; i++) {
      const g = FONT[s[i]];
      if (g) for (let r = 0; r < 5; r++) {
        c.fillStyle = Array.isArray(col) ? col[r] : col;
        for (let q = 0; q < 3; q++) if (g[r] & (4 >> q)) c.fillRect(x + (i * 4 + q) * sc, y + r * sc, sc, sc);
      }
    }
  }

  // audio: quiet square/triangle blips, never throws
  function tone(f, d, type = 'square', v = .06, at = 0, f2) {
    try {
      const a = audio && audio.ctx, out = audio && audio.out;
      if (!a || !out) return;
      const t0 = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t0);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
      g.gain.setValueAtTime(Math.min(v, .12), t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d);
      o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + .02);
    } catch (e) { /* no audio */ }
  }
  const SFX = {
    blip: () => tone(990, .03, 'square', .04),
    ok: () => { tone(523, .06); tone(784, .06, 'square', .06, .06); tone(1047, .1, 'square', .06, .12); },
    catch: () => { tone(1047, .04); tone(1568, .07, 'square', .06, .04); },
    eat: () => tone(660, .07, 'square', .06, 0, 1320),
    hit: () => tone(520, .04, 'square', .05),
    wall: () => tone(260, .04, 'triangle', .1),
    lose: () => tone(330, .25, 'square', .07, 0, 80),
    over: () => [523, 415, 349, 262, 196].forEach((f, i) => tone(f, i > 3 ? .4 : .14, 'triangle', .1, i * .14)),
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .12, 'square', .06, i * .1)),
  };

  const hs = { dash: 0, snake: 0, pong: 0, run: 0, maze: 0, fish: 0 };
  try { Object.assign(hs, JSON.parse(localStorage.getItem('miko.arcade')) || {}); } catch (e) { /* ignore */ }
  const saveHs = () => { try { localStorage.setItem('miko.arcade', JSON.stringify(hs)); } catch (e) { /* ignore */ } };

  // sprites: [dx, dy, w, h, colour]
  function spr(x, y, data, s = 1, flip = 0, w = 8) {
    for (const [dx, dy, ww, hh, col] of data) { c.fillStyle = col; c.fillRect(x + (flip ? w - dx - ww : dx) * s, y + dy * s, ww * s, hh * s); }
  }
  const BAN = [[6, 0, 1, 1, C.n], [5, 1, 2, 2, C.y], [4, 3, 2, 2, C.y], [1, 5, 4, 2, C.y], [0, 4, 1, 2, C.n], [5, 1, 1, 1, C.Y], [2, 5, 2, 1, C.Y]];
  const ROCK = [[1, 1, 6, 6, '#7c7c7c'], [0, 2, 8, 4, '#7c7c7c'], [2, 0, 4, 1, '#7c7c7c'], [2, 5, 5, 2, C.d], [2, 2, 2, 1, C.l]];
  const CONE = [[1, 1, 4, 6, C.s], [0, 2, 6, 3, C.s], [2, 0, 2, 1, C.g], [1, 2, 1, 1, C.n], [3, 2, 1, 1, C.n], [2, 4, 1, 1, C.n],
    [4, 4, 1, 1, C.n], [1, 6, 1, 1, C.n], [3, 6, 1, 1, C.n], [2, 7, 2, 1, C.n]];
  const MINI = [[0, 2, 8, 4, C.n], [1, 1, 6, 6, C.n], [2, 3, 4, 4, C.f], [2, 3, 1, 1, C.k], [5, 3, 1, 1, C.k]];
  const PADS = [[0, 1, 1, 6, C.O], [7, 1, 1, 6, C.b], [3, 3, 2, 2, C.w]];
  function dog(x, y, flip, fr) {
    const L = fr ? 1 : 0;
    spr(x | 0, y | 0, [[1, 4, 2, 2, C.t], [0, 2 + L, 2, 2, C.t], [2, 5, 10, 5, C.t], [4, 5, 5, 2, C.s],
      [3 + L, 10, 2, 2, C.n], [10 - L, 10, 2, 2, C.n], [11, 7, 2, 3, C.w], [9, 3, 2, 4, C.t], [10, 1, 5, 6, C.t],
      [10, 0, 2, 5, C.n], [14, 4, 2, 2, C.f], [15, 4, 1, 1, C.k], [12, 2, 3, 3, C.O], [13, 3, 1, 1, C.k], [15, 2, 1, 2, C.O]], 1, flip, 16);
  }

  // shared scenery (seeded so it never changes)
  let seed = 7;
  const srnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 44 }, () => ({ x: srnd() * W, y: srnd() * 110, v: 4 + srnd() * 14, p: srnd() * 9, c: srnd() < .3 ? C.b : C.l }));
  const blds = [], lit = [];
  for (let x = 0; x < W;) {
    const w = 10 + ((srnd() * 16) | 0), h = x < 70 ? 12 + srnd() * 18 : 24 + srnd() * 42, top = (172 - h) | 0;
    blds.push([x, top, w, 172 - top]);
    for (let wy = top + 4; wy < 166; wy += 6) for (let wx = x + 2; wx < x + w - 3; wx += 5) if (srnd() < .3) lit.push([wx, wy]);
    x += w + 1;
  }
  const bgBan = Array.from({ length: 7 }, () => ({ x: srnd() * W, y: srnd() * 220, v: 6 + srnd() * 10 }));

  let mode = 'menu', cur = null, sel = 0, t = 0, over = false, overT = 0, newHi = false, ready = 0, shake = 0;
  let held = {}, parts = [], sparks = [], sparkT = 0;
  const blink = f => ((t * f) | 0) % 2 === 0;
  const burst = (x, y, col, n = 8, sp = 60) => {
    for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(.3, 1) * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, l: R(.3, .7), c: col }); }
  };

  function city() {
    rect(0, 0, W, H, C.B); rect(0, 96, W, 40, '#142450'); rect(0, 136, W, 36, '#1c3060');
    for (const s of stars) if (((t * 2 + s.p) | 0) % 6) rect(s.x | 0, s.y | 0, 1, 1, s.c);
    rect(216, 16, 6, 10, C.Y); rect(214, 18, 10, 6, C.Y); rect(215, 17, 8, 8, C.Y); rect(217, 19, 2, 2, '#d8c880');
    const M = '#102838'; // Mount Royal and its lit cross
    rect(0, 122, 76, 50, M); rect(6, 114, 58, 8, M); rect(16, 108, 36, 6, M);
    rect(33, 92, 1, 16, C.w); rect(30, 96, 7, 1, C.w);
    for (const [x, y, w, h] of blds) rect(x, y, w, h, '#0a1430');
    for (const [x, y] of lit) rect(x, y, 2, 2, '#f8d878');
    rect(0, 172, W, 4, C.g); rect(0, 176, W, 16, C.n);
    for (let x = 0; x < W; x += 9) rect(x + (x % 4), 181 + (x % 3) * 3, 2, 1, C.s);
  }

  // ---- 1. BANANA DASH
  const GY = 172;
  const dash = {
    init() { Object.assign(this, { x: 120, dir: 1, lives: 3, score: 0, items: [], spawn: .6, inv: 0, run: 0, mv: 0 }); },
    step(dt) {
      const v = (held.ArrowRight || held.KeyD ? 1 : 0) - (held.ArrowLeft || held.KeyA ? 1 : 0), lv = Math.min(this.score, 60);
      this.mv = v; if (v) { this.dir = v; this.run += dt; }
      this.x = clamp(this.x + v * (125 + lv * 1.5) * dt, 0, W - 16);
      this.inv = Math.max(0, this.inv - dt);
      if ((this.spawn -= dt) <= 0) {
        this.spawn = Math.max(.28, .95 - lv * .012) * R(.6, 1.3);
        const r = Math.random(), k = r < .64 - lv * .004 ? 'b' : r < .84 ? 'r' : 'p';
        this.items.push({ x: R(2, W - 10), y: -10, vy: (48 + lv * 2.6) * R(.85, 1.3), k });
      }
      for (const it of this.items) {
        it.y += it.vy * dt;
        if (it.x + 8 > this.x + 2 && it.x < this.x + 15 && it.y + 8 > GY - 11 && it.y < GY) {
          if (it.k === 'b') { this.score++; SFX.catch(); burst(it.x + 4, it.y + 4, C.y, 8); it.dead = 1; }
          else if (!this.inv) {
            it.dead = 1; this.inv = 1.2; shake = .25; SFX.lose(); burst(it.x + 4, it.y + 4, C.l, 10, 80);
            if (--this.lives <= 0) return end();
          }
        }
        if (it.y > GY - 6 && !it.dead) { it.dead = 1; if (it.k !== 'b') burst(it.x + 4, GY - 1, C.d, 4, 30); }
      }
      this.items = this.items.filter(i => !i.dead);
    },
    draw() {
      city();
      for (const it of this.items) spr(it.x | 0, it.y | 0, it.k === 'b' ? BAN : it.k === 'r' ? ROCK : CONE);
      if (!(this.inv && blink(16))) dog(this.x, GY - 12 - (this.mv && blink(12) ? 1 : 0), this.dir < 0, this.mv ? ((this.run * 12) | 0) % 2 : 0);
      txt('SCORE ' + this.score, 4, 4, C.w, 2, 0, C.k);
      txt('HI ' + hs.dash, W / 2, 4, C.l, 2, 1, C.k);
      for (let i = 0; i < 3; i++) txt('*', W - 10 - i * 10, 4, i < this.lives ? C.r : C.d, 2, 0, C.k);
    },
  };

  // ---- 2. MONKEY SNAKE (16x12 grid of 16 px, wraps)
  const DIRS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  const snake = {
    init() { Object.assign(this, { body: [[5, 6], [4, 6], [3, 6]], dir: [1, 0], q: [], acc: 0, score: 0 }); this.place(); },
    place() { do this.food = [RI(16), RI(12)]; while (this.body.some(s => s[0] === this.food[0] && s[1] === this.food[1])); },
    press(code) {
      const d = DIRS[code], last = this.q[this.q.length - 1] || this.dir;
      if (d && this.q.length < 3 && d[0] !== -last[0] && d[1] !== -last[1] && (d[0] !== last[0] || d[1] !== last[1])) this.q.push(d);
    },
    step(dt) {
      this.acc += dt;
      const iv = Math.max(.07, .16 - this.score * .004);
      while (this.acc >= iv && !over) { this.acc -= iv; this.move(); }
    },
    move() {
      if (this.q.length) this.dir = this.q.shift();
      const h = this.body[0], n = [(h[0] + this.dir[0] + 16) % 16, (h[1] + this.dir[1] + 12) % 12];
      const eat = n[0] === this.food[0] && n[1] === this.food[1];
      if (!eat) this.body.pop();
      if (this.body.some(s => s[0] === n[0] && s[1] === n[1])) { SFX.lose(); shake = .3; return end(); }
      this.body.unshift(n);
      if (eat) {
        this.score++; SFX.eat(); burst(n[0] * 16 + 8, n[1] * 16 + 8, C.y, 10);
        if (this.body.length >= 190) return end();
        this.place();
      }
    },
    draw() {
      for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) rect(x * 16, y * 16, 16, 16, (x + y) & 1 ? '#0a3410' : '#0c3c14');
      spr(this.food[0] * 16 + 4, this.food[1] * 16 + 4 + (blink(3) ? 0 : -1), BAN);
      const dead = over && blink(8), b = this.body;
      for (let i = b.length - 1; i > 0; i--) {
        const x = b[i][0] * 16, y = b[i][1] * 16, m = dead ? C.r : i & 1 ? C.n : '#7c4c1c';
        if (i === b.length - 1) { rect(x + 4, y + 4, 8, 8, m); rect(x + 6, y + 6, 4, 4, C.s); continue; }
        rect(x + 3, y + 2, 10, 12, m); rect(x + 2, y + 3, 12, 10, m); rect(x + 5, y + 5, 6, 6, C.s);
      }
      const x = b[0][0] * 16, y = b[0][1] * 16, ex = this.dir[0], ey = this.dir[1];
      spr(x, y, [[0, 5, 3, 5, C.f], [13, 5, 3, 5, C.f], [1, 6, 1, 3, C.s], [14, 6, 1, 3, C.s], [3, 1, 10, 14, dead ? C.r : C.n],
        [2, 2, 12, 12, dead ? C.r : C.n], [6, 0, 4, 2, C.n], [4, 5, 8, 8, C.f], [5, 4, 2, 2, C.f], [9, 4, 2, 2, C.f],
        [5 + ex, 6 + ey, 2, 2, C.k], [9 + ex, 6 + ey, 2, 2, C.k], [5 + ex, 6 + ey, 1, 1, C.w], [9 + ex, 6 + ey, 1, 1, C.w],
        [7, 10, 1, 1, C.n], [8, 10, 1, 1, C.n], [6, 12, 4, 1, C.n]]);
      txt('SCORE ' + this.score, 4, 3, C.w, 2, 0, C.k);
      txt('HI ' + hs.snake, W - 4, 3, C.l, 2, 2, C.k);
    },
  };

  // ---- 3. PONG (first to 7)
  const PH = 28, FT = 10, FB = 186;
  const pong = {
    init() { Object.assign(this, { py: 84, cy: 84, ps: 0, cs: 0, serve: 1, sd: 1, bx: 126, by: 96, vx: 0, vy: 0, err: 0, tr: [] }); },
    step(dt) {
      const v = (held.ArrowDown || held.KeyS ? 1 : 0) - (held.ArrowUp || held.KeyW ? 1 : 0);
      this.py = clamp(this.py + v * 170 * dt, FT, FB - PH);
      const tgt = this.vx > 0 && this.bx > W * .35 ? this.by + 2 - PH / 2 + this.err : (FB + FT - PH) / 2;
      const cs = (88 + (this.ps + this.cs) * 4) * dt;
      this.cy = clamp(this.cy + clamp(tgt - this.cy, -cs, cs), FT, FB - PH);
      this.tr.push([this.bx, this.by]); if (this.tr.length > 5) this.tr.shift();
      if (this.serve > 0) {
        this.bx = 126; this.by = 96;
        if ((this.serve -= dt) <= 0) { const a = R(-.5, .5); this.vx = this.sd * 130 * Math.cos(a); this.vy = 130 * Math.sin(a); SFX.blip(); }
        return;
      }
      this.bx += this.vx * dt; this.by += this.vy * dt;
      if (this.by < FT) { this.by = FT; this.vy = Math.abs(this.vy); SFX.wall(); }
      if (this.by > FB - 4) { this.by = FB - 4; this.vy = -Math.abs(this.vy); SFX.wall(); }
      if (this.vx < 0 && this.bx <= 12 && this.bx >= 2 && this.by + 4 >= this.py && this.by <= this.py + PH) { this.bx = 12; this.hit(this.py, 1); }
      if (this.vx > 0 && this.bx + 4 >= 244 && this.bx <= 250 && this.by + 4 >= this.cy && this.by <= this.cy + PH) { this.bx = 240; this.hit(this.cy, -1); }
      if (this.bx < -8 || this.bx > W + 4) {
        const me = this.bx > W;
        if (me) { this.ps++; SFX.catch(); } else { this.cs++; SFX.lose(); shake = .2; }
        burst(me ? W - 2 : 2, this.by, me ? C.O : C.b, 12, 90);
        if (this.ps >= 7 || this.cs >= 7) return end();
        this.serve = .9; this.sd = me ? 1 : -1; this.vx = this.vy = 0;
      }
    },
    hit(p, s) {
      const off = clamp((this.by + 2 - (p + PH / 2)) / (PH / 2), -1, 1), sp = Math.min(Math.hypot(this.vx, this.vy) * 1.06 + 4, 270), a = off * .95;
      this.vx = s * sp * Math.cos(a); this.vy = sp * Math.sin(a); this.err = R(-14, 14);
      SFX.hit(); burst(this.bx + 2, this.by + 2, C.w, 5, 50);
    },
    draw() {
      rect(0, 0, W, H, C.k); rect(0, FT - 2, W, 2, C.d); rect(0, FB, W, 2, C.d);
      for (let y = FT + 2; y < FB; y += 8) rect(127, y, 2, 4, C.d);
      txt(this.ps, W / 2 - 14, 16, C.O, 3, 2); txt(this.cs, W / 2 + 14, 16, C.b, 3, 0);
      txt('MIKO', W / 2 - 14, 34, C.d, 1, 2); txt('CPU', W / 2 + 14, 34, C.d, 1, 0);
      rect(8, this.py | 0, 4, PH, C.O); rect(9, (this.py | 0) + 1, 1, PH - 2, C.Y);
      rect(244, this.cy | 0, 4, PH, C.b);
      if (this.serve <= 0) {
        this.tr.forEach(([x, y], i) => { c.globalAlpha = (i + 1) * .08; rect(x | 0, y | 0, 4, 4, C.w); });
        c.globalAlpha = 1; rect(this.bx | 0, this.by | 0, 4, 4, C.w);
      } else if (blink(6)) rect(126, 96, 4, 4, C.w);
    },
  };

  const LIST = [['dash', 'BANANA DASH', BAN], ['snake', 'MONKEY SNAKE', MINI], ['pong', 'PONG', PADS]];
  const GAMES = { dash, snake, pong };

  function start(m) { mode = m; cur = GAMES[m]; cur.init(); over = false; newHi = false; ready = 1; parts = []; SFX.ok(); }
  function toMenu() { mode = 'menu'; cur = null; over = false; parts = []; }
  function end() {
    over = true; overT = 0;
    if (mode === 'pong') {
      const win = cur.ps > cur.cs;
      if (win) { hs.pong++; saveHs(); }
      (win ? SFX.win : SFX.over)();
    } else {
      newHi = cur.score > (hs[mode] || 0);
      if (newHi) { hs[mode] = cur.score; saveHs(); }
      SFX.over();
    }
  }

  function drawMenu(focused) {
    rect(0, 0, W, H, C.k);
    for (const s of stars) if (((t * 2 + s.p) | 0) % 6) rect((((s.x - t * s.v) % W) + W) % W | 0, s.y | 0, 1, 1, s.c);
    c.globalAlpha = .25;
    for (const b of bgBan) spr(b.x | 0, (((b.y + t * b.v) % 220) - 20) | 0, BAN);
    c.globalAlpha = 1;
    const ty = 18 + Math.round(Math.sin(t * 2) * 2);
    txt('MIKO ARCADE', W / 2, ty, [C.Y, C.y, C.O, C.o, C.r], 4, 1, C.p);
    for (const s of sparks) {
      const k = s.l / s.L, a = Math.round((k > .5 ? 1 - k : k) * 5);
      rect(s.x - a, s.y, a * 2 + 1, 1, C.Y); rect(s.x, s.y - a, 1, a * 2 + 1, C.Y); rect(s.x, s.y, 1, 1, C.w);
    }
    txt('- MONTREAL EDITION -', W / 2, 48, C.b, 1, 1);
    const ds = focused ? sel : ((t / 1.6) | 0) % 3;
    LIST.forEach(([id, name, icon], i) => {
      const y = 70 + i * 22, on = i === ds;
      if (on) { rect(20, y - 4, 216, 18, '#141428'); txt('>', 24 + (blink(4) ? 0 : 2), y, C.y, 2); }
      spr(38, y + 1, icon);
      txt(name, 52, y, on ? C.y : C.l, 2, 0, on ? C.n : null);
      txt((id === 'pong' ? 'WINS ' : 'HI ') + (hs[id] || 0), W - 22, y + 3, on ? C.w : C.d, 1, 2);
    });
    if (focused) txt('UP/DOWN: CHOOSE   SPACE: PLAY', W / 2, 150, C.l, 1, 1);
    else if (blink(2)) txt('PRESS C TO PLAY', W / 2, 146, C.w, 2, 1, C.p);
    rect(0, 174, W, 2, C.g); rect(0, 176, W, 16, C.n);
    for (let x = 0; x < W; x += 9) rect(((x - t * 40) % W + W) % W | 0, 181 + (x % 3) * 3, 2, 1, C.s);
    dog(((t * 40) % (W + 40)) - 20, 162 - (blink(12) ? 1 : 0), 0, ((t * 10) | 0) % 2);
  }

  function drawOver() {
    rect(36, 50, 184, 98, 'rgba(0,0,0,.82)');
    rect(36, 50, 184, 2, C.O); rect(36, 146, 184, 2, C.O); rect(36, 50, 2, 98, C.O); rect(218, 50, 2, 98, C.O);
    if (mode === 'pong') {
      const win = cur.ps > cur.cs;
      txt(win ? 'YOU WIN!' : 'CPU WINS', W / 2, 60, win ? [C.Y, C.y, C.O, C.o, C.r] : C.r, 3, 1, C.p);
      txt(cur.ps + ' - ' + cur.cs, W / 2, 86, C.w, 2, 1);
      txt('WINS ' + hs.pong, W / 2, 104, C.l, 1, 1);
    } else {
      txt('GAME OVER', W / 2, 60, C.r, 3, 1, C.p);
      txt('SCORE ' + cur.score, W / 2, 86, C.w, 2, 1);
      txt(newHi ? 'NEW HI SCORE!' : 'HI ' + hs[mode], W / 2, 104, newHi ? (blink(6) ? C.y : C.O) : C.l, 1, 1);
    }
    if (overT > .5 && blink(3)) txt('PRESS SPACE', W / 2, 118, C.Y, 2, 1);
    txt('ESC: HOME', W / 2, 136, C.d, 1, 1);
  }

  function draw(focused) {
    c.imageSmoothingEnabled = false;
    c.save();
    if (shake > 0) c.translate(RI(3) - 1, RI(3) - 1);
    if (mode === 'menu') drawMenu(focused);
    else {
      cur.draw();
      for (const p of parts) rect(p.x | 0, p.y | 0, 2, 2, p.c);
      if (over) drawOver();
      else if (ready > 0) txt(ready > .35 ? 'READY?' : 'GO!', W / 2, 84, [C.Y, C.y, C.y, C.O, C.O], 3, 1, C.p);
    }
    c.restore();
    c.fillStyle = 'rgba(0,0,0,.18)';
    for (let y = 1; y < H; y += 2) c.fillRect(0, y, W, 1);
    for (let i = 0; i < 3; i++) {
      c.fillStyle = `rgba(0,0,0,${.5 - i * .15})`;
      c.fillRect(i, i, W - i * 2, 1); c.fillRect(i, H - 1 - i, W - i * 2, 1); c.fillRect(i, i, 1, H - i * 2); c.fillRect(W - 1 - i, i, 1, H - i * 2);
    }
  }

  const KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter', 'Escape', 'Backspace']);
  const isUp = k => k === 'ArrowUp' || k === 'KeyW', isDown = k => k === 'ArrowDown' || k === 'KeyS';
  const isGo = k => k === 'Space' || k === 'Enter', isBack = k => k === 'Escape' || k === 'Backspace';

  return {
    update(dt, focused) {
      dt = Math.min(Math.max(+dt || 0, 0), .05); t += dt;
      shake = Math.max(0, shake - dt);
      if (!focused) { if (mode !== 'menu') toMenu(); held = {}; }
      else if (mode !== 'menu') { if (over) overT += dt; else if (ready > 0) ready -= dt; else cur.step(dt); }
      for (const p of parts) { p.l -= dt; p.x += p.vx * dt; p.vy += 140 * dt; p.y += p.vy * dt; }
      parts = parts.filter(p => p.l > 0);
      if (mode === 'menu' && (sparkT -= dt) <= 0) { sparkT = R(.08, .2); sparks.push({ x: RI(170) + 43, y: RI(30) + 12, l: .6, L: .6 }); }
      for (const s of sparks) s.l -= dt;
      sparks = sparks.filter(s => s.l > 0);
      draw(focused);
    },
    key(code, down) {
      if (!KEYS.has(code)) return false;
      if (mode === 'menu' && isBack(code)) return false;
      held[code] = down;
      if (!down) return true;
      if (mode === 'menu') {
        if (isUp(code)) { sel = (sel + 2) % 3; SFX.blip(); }
        else if (isDown(code)) { sel = (sel + 1) % 3; SFX.blip(); }
        else if (isGo(code)) start(LIST[sel][0]);
        return true;
      }
      if (isBack(code)) { toMenu(); SFX.blip(); return true; }
      if (over) { if (isGo(code) && overT > .5) start(mode); return true; }
      if (cur.press) cur.press(code);
      return true;
    },
    reset() { toMenu(); held = {}; shake = 0; },
    launch(id) { held = {}; shake = 0; start(id); },
    get menu() { return mode === 'menu'; }, get over() { return over; }, canvas, hs, saveHs,
  };
}
