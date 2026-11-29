// ============================================================================
//  La Ruelle (Fanal, flat 2D, crisp vector): a Montréal back alley on a winter night. Miko crosses one block's balconies, outside
//  staircases, laundry lines and flat roofs to get home before the snow-clearing convoy (plows, blowers, trucks, orange beacons) comes
//  up the alley and blocks it. The alley floor is deep snow and slow; up top is fast. Jump, jump again in the air; landing on a railing
//  or a line gives the jumps back, a laundry line bounces. Lost mittens are the score. The picture is drawn as vectors every frame
//  (crisp at any size), culled to the view; everything per frame is pooled.
// ============================================================================
const TAU = Math.PI * 2;
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const G = 196, ST = 36, TIME = 60, HOME = 3260, LEN = HOME + 120;
const BRICK = ['#7a3a32', '#6e4038', '#84503e', '#5e3a3e', '#8a5a48', '#6a4a52'], WOOD = ['#5a6e82', '#6a5a48', '#4e6a5a', '#7a6a5a', '#5a5a6e'];
const WIN_LORE = ['Outside stairs left more room, and more heat, inside the plexes.', 'The ruelles were made for deliveries: coal, ice and milk.', 'Montréal has thousands of outside staircases, each one to sweep.'];
const LOSE_LORE = ['After each storm the city loads its snow into trucks, mostly at night.', 'First the orange signs, then the tow trucks’ sirens, then the plows.', 'Much of the snow goes to the old Saint-Michel quarry.'];

export function ruelle(K) { const { c, LW, LH, clamp, lerp, glow, disc, rect, SFX, burst, float } = K;
  // the block, built once: buildings, platforms (one-way segments), lines, mittens, decor
  let B = null, PL = null, LINES = null, MIT = null, SLAB = null, SHED = null, FENCE = null, BANK = null, BIN = null;
  const SNOW = Array.from({ length: 140 }, (_, i) => ({ x: Math.random() * LW, y: Math.random() * LH, z: .3 + (i % 3) * .35, p: Math.random() * TAU })), PUFF = Array.from({ length: 30 }, () => ({ l: 0, x: 0, y: 0, vx: 0, vy: 0 }));
  const SKY = []; for (let i = 0; i < 70; i++) SKY.push({ x: Math.random() * 600, y: Math.random() * 90, a: Math.random() });
  let lastGp = null, airTop = 124, mx, my, vx, vy, gp, jumps, fl, ph, cam, camY, time, score, mits, stun, fin, finT, finWin, lore, ban, cat, beep, rumbleOn, coyote, lastSlab, py0;
  function build() { const r = rng(1701); B = []; PL = []; LINES = []; MIT = []; SLAB = []; SHED = []; FENCE = []; BANK = []; BIN = [];
    PL.push({ x0: -50, y0: G, x1: LEN + 200, y1: G, k: 'ground' });
    let x = 60, i = 0;
    while (x < HOME - 390) { const n = i === 0 ? 2 : 2 + ((r() * 2) | 0), w = 150 + ((r() * 60) | 0), top = G - n * ST - 4, b = { x, w, n, top, col: BRICK[i % BRICK.length], wood: WOOD[(i * 3) % WOOD.length], win: [], i, cornice: r() < .5 };
      for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) { const wx = x + 14 + j * (w - 28) / 4, wy = G - (k + 1) * ST + 8, lit = r(); b.win.push({ x: wx, y: wy, lit: lit < .55 ? 1 : lit < .7 ? 2 : 0, kind: (r() * 5) | 0, door: j === (i % 2 ? 3 : 0) && k < n - 1 }); }
      PL.push({ x0: x - 2, y0: top, x1: x + w + 2, y1: top, k: 'roof' }); b.chim = x + 20 + r() * (w - 50);
      // balconies on each storey above the ground, alternate sides; stairs up to them (the escaliers)
      const left = i % 2 === 0, bw = w * .62, bx = left ? x : x + w - bw; b.bal = [];
      for (let k = 1; k < n; k++) { const by = G - k * ST + 2; b.bal.push({ x: bx, y: by, w: bw }); PL.push({ x0: bx, y0: by, x1: bx + bw, y1: by, k: 'bal' }); PL.push({ x0: bx + 2, y0: by - 10, x1: bx + bw - 2, y1: by - 10, k: 'rail' }); }
      // stairs: from the ground (or a lower balcony) to each balcony, at the balcony's outer end, curving
      b.st = []; for (let k = 1; k < n; k++) { const by = G - k * ST + 2, fy = k === 1 ? G : G - (k - 1) * ST + 2, out = left ? bx + bw : bx, dir = left ? 1 : -1, sx0 = k === 1 ? out + dir * 34 : out - dir * 40, sx1 = out;
        b.st.push({ x0: sx0, y0: fy, x1: sx1, y1: by, dir: k === 1 ? dir : -dir, spiral: k === 1 && r() < .6 }); PL.push(sx0 < sx1 ? { x0: sx0, y0: fy, x1: sx1, y1: by, k: 'stair' } : { x0: sx1, y0: by, x1: sx0, y1: fy, k: 'stair' }); }
      // a laundry line from the top balcony out across the yard to a pole
      if (n >= 2) { const by = G - (n - 1) * ST + 2 - 18, ax = left ? bx + bw - 6 : bx + 6, px = left ? x + w + 30 : x - 30; const L = { x0: Math.min(ax, px), x1: Math.max(ax, px), y: by, pole: px, sag: 7, bob: 0, cl: [] };
        for (let k = 0; k < 4; k++) L.cl.push({ t: .15 + k * .2 + r() * .05, kind: (r() * 4) | 0, col: ['#e8e0d0', '#c84a4a', '#4a7ab0', '#e8c04a', '#6aa07a'][(r() * 5) | 0] }); LINES.push(L); }
      B.push(b); const gap = 26 + ((r() * 22) | 0);
      // in the gap: a fence (the cat's), sometimes a shed in the yard, a snowbank, bins
      FENCE.push({ x: x + w + 2, w: gap - 4, h: 24 }); PL.push({ x0: x + w + 2, y0: G - 24, x1: x + w + gap - 2, y1: G - 24, k: 'fence' });
      if (i % 2 === 1) { const sx = x + 20 + r() * (w - 70); SHED.push({ x: sx, w: 40, h: 30, col: WOOD[(i + 2) % WOOD.length] }); PL.push({ x0: sx - 2, y0: G - 30, x1: sx + 42, y1: G - 30, k: 'shed' }); }
      BANK.push({ x: x + w * .45 + r() * 40, w: 30 + r() * 20, h: 10 + r() * 8 }); BIN.push({ x: x + 10 + r() * (w - 30), col: r() < .5 ? '#2a6a4a' : '#2a3a5a' });
      if (r() < .7) SLAB.push({ x: x + 30 + r() * (w - 60), y: top, s: 0, t: 0, fy: top, done: false });
      x += w + gap; i++; }
    SHED.push({ x: x + 30, w: 40, h: 30, col: WOOD[1] }); PL.push({ x0: x + 28, y0: G - 30, x1: x + 72, y1: G - 30, k: 'shed' }); FENCE.push({ x: x + 100, w: 30, h: 24 }); PL.push({ x0: x + 100, y0: G - 24, x1: x + 130, y1: G - 24, k: 'fence' }); MIT.push({ x: x + 115, y: G - 60 });
    // home: the last plex, a warm door on the second-storey balcony, a wreath
    const hb = { x: HOME - 120, w: 190, n: 3, top: G - 3 * ST - 4, col: '#8a4a3a', wood: '#3e6a5e', win: [], i: 99, home: true, cornice: true, chim: HOME - 60 };
    for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) { const wx = hb.x + 14 + j * (hb.w - 28) / 4; if (k === 1 && Math.abs(wx + 6 - (HOME + 21)) < 22) continue; hb.win.push({ x: wx, y: G - (k + 1) * ST + 8, lit: 1, kind: (j + k) % 5, door: false }); }
    hb.bal = [{ x: hb.x + 60, y: G - ST + 2, w: 130 }]; hb.st = [{ x0: hb.x + 26, y0: G, x1: hb.x + 60, y1: G - ST + 2, dir: -1, spiral: true }]; B.push(hb);
    PL.push({ x0: hb.x + 60, y0: G - ST + 2, x1: hb.x + 190, y1: G - ST + 2, k: 'bal' }, { x0: hb.x + 26, y0: G, x1: hb.x + 60, y1: G - ST + 2, k: 'stair' }, { x0: hb.x - 2, y0: hb.top, x1: hb.x + hb.w + 2, y1: hb.top, k: 'roof' });
    // mittens: on lines, railings, roofs, shed tops, and in the air over the gaps
    for (const L of LINES) MIT.push({ x: lerp(L.x0, L.x1, .5), y: L.y + 2, line: L });
    for (const b of B) { if (b.home) continue; if (b.i % 2) MIT.push({ x: b.x + b.w * .5, y: b.top - 10 }); else if (b.bal.length) { const bl = b.bal[b.bal.length - 1]; MIT.push({ x: bl.x + bl.w * .5, y: bl.y - 20 }); } }
    for (let k = 0; k < FENCE.length; k += 2) { const f = FENCE[k]; MIT.push({ x: f.x + f.w / 2, y: G - 70 - (k % 3) * 10 }); }
    for (const s of SHED) MIT.push({ x: s.x + 20, y: G - 40 });
    for (const m of MIT) { m.got = false; m.col = ['#c8302c', '#2a7ab0', '#e8a83a', '#3a9a6a', '#a84aa0'][(m.x * 7 | 0) % 5]; } }

  function reset() { mx = 40; my = G; vx = 0; vy = 0; gp = PL[0]; jumps = 0; fl = false; ph = 0; cam = 0; camY = 0; time = TIME; score = 0; mits = 0; stun = 0; fin = false; finT = 0; ban = 3; beep = 2; rumbleOn = false; coyote = 0;
    for (const m of MIT) m.got = false; for (const s of SLAB) { s.s = 0; s.t = 0; s.fy = s.y; } for (const p of PUFF) p.l = 0; for (const L of LINES) L.bob = 0; cat = { i: 0, x: FENCE[0].x + 10, y: G - 24, jump: 0, fx: 0, fy: 0, tx: 0, ty: 0 }; }
  const yAt = (p, x) => p.y0 + (p.y1 - p.y0) * clamp((x - p.x0) / (p.x1 - p.x0 || 1), 0, 1);
  function lineY(L, x) { const k = (x - L.x0) / (L.x1 - L.x0); return L.y + Math.sin(k * Math.PI) * (L.sag + L.bob); }
  function puff(x, y, n, col) { for (let k = 0; k < n; k++) for (const p of PUFF) if (p.l <= 0) { p.l = .5 + Math.random() * .4; p.x = x; p.y = y; p.vx = (Math.random() - .5) * 60; p.vy = -Math.random() * 40; p.c = col; break; } }
  function finish(win) { fin = true; finT = 0; finWin = win; lore = (win ? WIN_LORE : LOSE_LORE)[(Math.random() * 3) | 0]; K.sfx.loop('convoy', null); K.sfx.music.stop();
    if (win) { score += 1000 + Math.ceil(time) * 20; SFX.gold(); K.sfx.chordR('vibes', [67, 71, 74, 79], { v: .03, at: .15, arp: .03, fb: () => K.sfx.chord([67, 71, 74, 79], 2, .03, .15, 'triangle', .05) }); } else K.sfx.chordR('vibes', [52, 55, 59], { v: .05, fb: () => { K.sfx.tone(160, 1.4, 'sawtooth', .05, 0, 150); K.sfx.tone(240, 1.4, 'sawtooth', .03, 0, 225); } }); }
  const SONG = { bpm: 92, swing: .12, vol: .45, lp: 3000, chords: [[45, 57, 60, 64], [41, 53, 57, 60], [48, 60, 64, 67], [43, 55, 59, 62]], bass: 'x...x...x...x.x.', bassV: .07, arp: 'x.x.x.x.x.x.x.x.', arpV: .014, arpType: 'triangle', lead: [0, -1, 2, -1, 1, -1, -1, 3, -1, 2, -1, 1, -1, -1, 0, -1], leadV: .02, drums: { k: 'x.......x.......', h: '..x...x...x...x.' } };
  const g = { overTitle: '', get score() { return score; },
    init() { if (!B) build(); reset(); K.sfx.preload(['ruelle/music', 'ruelle/jump', 'shared/snow', 'shared/coin', 'shared/truck', 'ruelle/beep', 'ruelle/meow', 'shared/crack', 'shared/wood', 'vibes']); },/* (CC0: a chiptune loop, a jump, steps in the snow, a pickup) */
    exit() { K.sfx.loop('convoy', null); K.sfx.music.stop(); },
    press(k) { if (fin || stun > 0) return; if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') { if (gp || coyote > 0) { const snow = (gp || lastGp) && (gp || lastGp).k === 'ground'; vy = snow ? -222 : -268; airTop = snow ? 58 : 124; jumps = 1; gp = null; coyote = 0; K.sfx.play('ruelle/jump', { vol: .3, fb: SFX.jump }); puff(mx, my, 4, '#e8eef8'); } else if (jumps < 2) { vy = -248; jumps = 2; K.sfx.play('ruelle/jump', { vol: .26, rate: 1.3, fb: SFX.jump2 }); puff(mx, my, 3, '#e8eef8'); } }
      if ((k === 'ArrowDown' || k === 'KeyS') && gp && gp.k !== 'ground') { gp = null; my += 2; vy = 30; } },
    step(dt) { if (!B) build(); ban -= dt;
      if (!fin) K.sfx.music.play('ruelle/music', { vol: .45, fb: SONG }); if (!rumbleOn && !fin) { rumbleOn = true; K.sfx.loop('shared/truck', { id: 'convoy', vol: .12, rate: .8, fb: { note: 31, type: 'sawtooth', vol: .008, filter: 160 } }); }/* (a truck's engine, far: BigSoundBank, CC0) */
      stepFx(dt); if (fin) { finT += dt; if (finWin && finT < 1.2) { mx = lerp(mx, HOME + 30, dt * 3); } if (finT > (finWin ? 2.6 : 3)) { this.overTitle = finWin ? 'Home' : 'The plows came first'; K.end(); } return; }
      time -= dt; if (time <= 0) { time = 0; finish(false); return; }
      if ((beep -= dt) < 0) { const k = 1 - time / TIME; beep = lerp(3.2, .9, k); K.sfx.play('ruelle/beep', { vol: .03 + k * .1, fb: () => { K.sfx.tone(1050, .14, 'square', .006 + k * .02); K.sfx.tone(1050, .14, 'square', .006 + k * .02, .3); } });/* (a truck backing up: BigSoundBank, CC0) */ if (k > .5 && Math.random() < .3) { K.sfx.tone(320, .5, 'sawtooth', .01 + k * .015, .6, 300); } }
      // run: slow in the alley's deep snow, quick on wood, iron and tar
      const deep = gp && gp.k === 'ground', top = deep ? 40 : gp ? 124 : airTop, ax = stun > 0 ? 0 : K.hx();
      vx += (ax * top - vx) * Math.min(1, dt * (gp ? 12 : 5)); if (ax) fl = ax < 0; stun = Math.max(0, stun - dt);
      const ox = mx, oy = my; mx = clamp(mx + vx * dt, 10, LEN - 10);
      if (gp) { if (mx < gp.x0 - 2 || mx > gp.x1 + 2) { lastGp = gp; airTop = 124; gp = null; coyote = .09; } else my = yAt(gp, mx); ph += Math.abs(vx) * dt * (deep ? .22 : .12); if (Math.abs(vx) > 30 && ((ph * 1.3) | 0) !== ((ph * 1.3 - Math.abs(vx) * dt * .16) | 0)) { if (deep) K.sfx.play('shared/snow', { vol: .14, rate: K.R(.95, 1.15), gap: .2, fb: () => K.sfx.step(.01, true) }); else K.sfx.step(.016, false); } }
      if (!gp) { coyote -= dt; vy = Math.min(430, vy + 780 * dt); my += vy * dt;
        if (vy >= 0) { for (const p of PL) { if (mx < p.x0 || mx > p.x1) continue; const y1 = yAt(p, mx), y0 = yAt(p, ox); if (oy <= y0 + 2 && my >= y1) { my = y1; if (vy > 140) { if (p.k === 'ground') K.sfx.play('shared/snow', { vol: .3, rate: .8 }); else K.sfx.play('shared/snow', { vol: .2, rate: 1.4, fb: SFX.land }); } vy = 0; gp = p; jumps = 0; puff(mx, my, p.k === 'ground' ? 6 : 2, '#e8eef8'); break; } }
          if (!gp) for (const L of LINES) { if (mx < L.x0 + 4 || mx > L.x1 - 4) continue; const y1 = lineY(L, mx); if (oy <= y1 + 2 && my >= y1) { my = y1; vy = -360; jumps = 1; L.bob = 6; K.sfx.play('shared/wood', { vol: .2, rate: 1.4, fb: () => K.sfx.tone(300, .18, 'triangle', .04, 0, 620) }); break; } } } }
      // slabs of snow slide off the roofs when Miko passes under
      for (const s of SLAB) { if (s.s === 0 && Math.abs(mx - s.x) < 34 && my > s.y + 10) { s.s = 1; s.t = .45; K.sfx.play('shared/crack', { vol: .12, rate: 1.2, fb: () => K.sfx.noise(.4, 1200, .02, 0, 'bandpass', 1) }); } else if (s.s === 1) { s.t -= dt; if (s.t <= 0) { s.s = 2; s.v = 0; } } else if (s.s === 2) { s.v += 600 * dt; s.fy += s.v * dt;
          if (Math.abs(mx - s.x) < 12 && s.fy > my - 18 && s.fy < my + 2 && stun <= 0) { stun = .9; vx = 0; K.shake = .25; SFX.hit(); puff(mx, my - 10, 10, '#f4f8ff'); s.s = 3; }
          let land = G; for (const p of PL) if (s.x >= p.x0 && s.x <= p.x1 && p.k !== 'rail') { const y = yAt(p, s.x); if (y > s.y + 4 && y < land) land = y; } if (s.fy >= land) { s.s = 3; puff(s.x, land, 8, '#f4f8ff'); K.sfx.play('shared/crack', { vol: .2, rate: .7, fb: () => K.sfx.noise(.2, 500, .03, 0, 'lowpass') }); } } }
      // mittens
      for (const m of MIT) { if (m.got) continue; const yy = m.line ? lineY(m.line, m.x) + 6 : m.y; if (Math.abs(m.x - mx) < 10 && Math.abs(yy - (my - 8)) < 16) { m.got = true; mits++; score += 50; K.sfx.play('shared/coin', { vol: .22, fb: SFX.bone }); burst(m.x - cam, yy - camY, m.col, 8, 50); float(m.x - cam, yy - camY - 10, '+50'); } }
      // the cat: waits on a fence, arches, then leaps on ahead to the next one
      if (cat.jump > 0) { cat.jump -= dt * 1.4; const k = 1 - Math.max(0, cat.jump); cat.x = lerp(cat.fx, cat.tx, k); cat.y = lerp(cat.fy, cat.ty, k) - Math.sin(k * Math.PI) * 40; }
      else if (Math.abs(mx - cat.x) < 46 && Math.abs(my - cat.y) < 50 && cat.i < FENCE.length - 1) { cat.i++; cat.fx = cat.x; cat.fy = cat.y; cat.tx = FENCE[cat.i].x + 10; cat.ty = G - 24; cat.jump = 1; K.sfx.play('ruelle/meow', { vol: .14, rate: K.R(.95, 1.1), gap: 2, fb: () => { K.sfx.noise(.25, 3000, .02, 0, 'highpass', 1); K.sfx.tone(700, .2, 'triangle', .02, .05, 500); } }); }
      if (Math.abs(mx - (HOME + 21)) < 15 && my > G - ST - 24 && my < G - ST + 5) { finish(true); return; }
      cam = lerp(cam, clamp(mx - LW * .4 + (fl ? -30 : 30), 0, LEN - LW), Math.min(1, dt * 5)); camY = lerp(camY, clamp(my - 60, -40, 0), Math.min(1, dt * 4)); },
    draw() { if (!B) build(); scene(cam, camY, false); hud(); },
    attract(dt) { this._attract0(dt); },
    _attract0(dt) { if (!B) { build(); reset(); } stepFx(dt); const a = this._a || (this._a = { t: 0 }); a.t += dt; const cx = 200 + (Math.sin(a.t * .06 - 1.3) * .5 + .5) * 1800; scene(cx, 0, true); },
  };
  function stepFx(dt) { for (const s of SNOW) { s.y += (14 + s.z * 22) * dt; s.x += Math.sin(K.t * .7 + s.p) * 8 * dt * s.z - 4 * dt; if (s.y > LH + 4) { s.y = -4; s.x = Math.random() * LW; } if (s.x < -4) s.x += LW + 8; }
    for (const p of PUFF) if (p.l > 0) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; } for (const L of LINES) L.bob *= Math.max(0, 1 - dt * 3); }

  // ---------------------------------------------------------------- drawing (all vectors)
  let skyG = null, groundG = null;
  function scene(cx, cy, attract) { const T = attract ? .3 : 1 - time / TIME;
    if (!skyG) { skyG = c.createLinearGradient(0, 0, 0, LH); skyG.addColorStop(0, '#0a0f26'); skyG.addColorStop(.55, '#1c2450'); skyG.addColorStop(1, '#3a3462'); } c.fillStyle = skyG; c.fillRect(0, 0, LW, LH);
    for (const s of SKY) { c.globalAlpha = .3 + .5 * Math.abs(Math.sin(K.t * .8 + s.a * 9)); disc(((s.x - cx * .05) % 600 + 600) % 600 - 100, s.y + cy * .1, .55, '#e8ecff'); } c.globalAlpha = 1;
    const moX = 300 - cx * .04, moY = 34 + cy * .1; glow(moX, moY, 40, .35, 1); disc(moX, moY, 9, '#f4f0dc'); disc(moX - 3, moY - 2, 2, '#e2dcc4'); disc(moX + 3, moY + 3, 1.4, '#e2dcc4');
    // the mountain far off, its lit cross; a downtown of a few towers
    const fx = -cx * .1, fy = cy * .2; c.fillStyle = '#18203e'; c.beginPath(); c.moveTo(fx - 20, 150 + fy); c.bezierCurveTo(fx + 60, 120 + fy, fx + 120, 96 + fy, fx + 200, 98 + fy); c.bezierCurveTo(fx + 260, 100 + fy, fx + 320, 118 + fy, fx + 420, 150 + fy); c.fill();
    const crx = fx + 200, cry = 92 + fy; glow(crx, cry - 5, 16, .5, 1); c.fillStyle = '#e8f0ff'; c.fillRect(crx - .5, cry - 12, 1.2, 13); c.fillRect(crx - 3.5, cry - 8.5, 7.2, 1.1);
    for (let i = 0; i < 9; i++) { const x = fx + 360 + i * 22 + (i % 3) * 6, h = 40 + ((i * 37) % 30); c.fillStyle = '#1a2246'; c.fillRect(x, 150 + fy - h, 16, h); for (let k = 0; k < h / 6 - 1; k++) for (let j = 0; j < 3; j++) if (((i * 13 + k * 7 + j * 3) % 5) < 2) { c.fillStyle = 'rgba(255,214,140,.5)'; c.fillRect(x + 2 + j * 5, 150 + fy - h + 3 + k * 6, 2, 2); } }
    // the next block over, a dark row of flat roofs with lit windows
    const mxo = -cx * .45, myo = cy * .5; for (let i = 0; i < 40; i++) { const x = ((mxo + i * 46) % (40 * 46) + 40 * 46) % (40 * 46) - 80; if (x > LW + 10) continue; const h = 60 + ((i * 29) % 3) * 18; c.fillStyle = '#20284c'; c.fillRect(x, G - h + myo - 10, 44, h + 10);
      c.fillStyle = '#2a3258'; c.fillRect(x - 1, G - h + myo - 12, 46, 3); for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) if (((i * 7 + k * 5 + j) % 4) === 0) { c.fillStyle = 'rgba(255,196,120,.55)'; c.fillRect(x + 6 + j * 13, G - h + myo + k * 18, 6, 8); } }
    c.save(); c.translate(-Math.round(cx * 4) / 4, -Math.round(cy * 4) / 4);
    for (const b of B) { if (b.x > cx + LW + 60 || b.x + b.w < cx - 60) continue; building(b); }
    for (const s of SHED) if (s.x < cx + LW && s.x + s.w > cx) shed(s);
    // the alley floor: snow, ruts, banks
    if (!groundG) { groundG = c.createLinearGradient(0, G - 4, 0, G + 30); groundG.addColorStop(0, '#dfe6f4'); groundG.addColorStop(1, '#9aa6c4'); } c.fillStyle = groundG; c.fillRect(cx - 4, G - 3, LW + 8, LH - G + 90);
    c.fillStyle = 'rgba(120,134,170,.35)'; c.fillRect(cx - 4, G + 8, LW + 8, 2); c.fillRect(cx - 4, G + 14, LW + 8, 1.5);
    for (const k of BANK) if (k.x < cx + LW + 30 && k.x + k.w > cx - 30) { c.fillStyle = '#e8eef8'; c.beginPath(); c.moveTo(k.x, G + 1); c.quadraticCurveTo(k.x + k.w * .3, G - k.h * 1.4, k.x + k.w * .55, G - k.h); c.quadraticCurveTo(k.x + k.w * .8, G - k.h * .8, k.x + k.w, G + 1); c.fill(); c.fillStyle = 'rgba(150,164,200,.5)'; c.beginPath(); c.moveTo(k.x + k.w * .55, G - k.h); c.quadraticCurveTo(k.x + k.w * .8, G - k.h * .8, k.x + k.w, G + 1); c.lineTo(k.x + k.w * .6, G + 1); c.fill(); }
    for (const bn of BIN) if (bn.x < cx + LW && bn.x > cx - 20) { c.fillStyle = bn.col; c.fillRect(bn.x, G - 14, 10, 14); c.fillStyle = '#e8eef8'; c.beginPath(); c.ellipse(bn.x + 5, G - 14, 6.5, 2.4, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(bn.x + 7, G - 13, 3, 13); }
    for (const f of FENCE) if (f.x < cx + LW && f.x + f.w > cx) fence(f);
    for (const L of LINES) if (L.x1 > cx - 20 && L.x0 < cx + LW + 20) line(L);
    for (const m of MIT) { if (m.got || m.x < cx - 10 || m.x > cx + LW + 10) continue; const yy = m.line ? lineY(m.line, m.x) + 6 : m.y + Math.sin(K.t * 3 + m.x) * 1.5; mitten(m.x, yy, m.col, !!m.line); }
    if (!attract || true) catDraw();
    for (const s of SLAB) { if (s.s === 0 || s.s === 3) { if (s.s === 0) { c.fillStyle = '#f4f8ff'; c.beginPath(); c.ellipse(s.x, s.y - 1, 9, 3.4, 0, Math.PI, TAU); c.fill(); } continue; } const y = s.s === 1 ? s.y - 1 + Math.sin(K.t * 40) * .5 : s.fy; c.fillStyle = '#f4f8ff'; c.beginPath(); c.ellipse(s.x, y, 8, 4, 0, 0, TAU); c.fill(); if (s.s === 1) for (let k = 0; k < 3; k++) disc(s.x + (k - 1) * 4, s.y + 3 + ((K.t * 30 + k * 7) % 14), .8, '#f4f8ff'); }
    // the convoy, up at the alley's end: plow, blower throwing snow into a truck, orange beacons
    convoy(T);
    if (!attract) miko();
    for (const p of PUFF) if (p.l > 0) { c.globalAlpha = Math.min(1, p.l * 2); disc(p.x, p.y, 1.6, p.c); } c.globalAlpha = 1;
    c.restore();
    // falling snow, three depths
    for (const s of SNOW) { c.globalAlpha = .4 + s.z * .4; disc(s.x, s.y, .5 + s.z * .7, '#f4f8ff'); } c.globalAlpha = 1;
    // the convoy's beacons, washing the right of the picture orange as it comes
    const cw = attract ? .2 : clamp(T * 1.2, 0, 1), sweep = Math.sin(K.t * 5) * .5 + .5; c.globalCompositeOperation = 'lighter'; const og = beam || (beam = (() => { const q = c.createLinearGradient(LW, 0, LW - 180, 0); q.addColorStop(0, 'rgba(255,130,30,.55)'); q.addColorStop(1, 'rgba(255,130,30,0)'); return q; })());
    c.globalAlpha = cw * (.25 + sweep * .5); c.fillStyle = og; c.fillRect(LW - 180, 0, 180, LH); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  let beam = null;
  function building(b) { const { x, w, top } = b; c.fillStyle = b.col; c.fillRect(x, top, w, G - top);
    // brick courses, crisp and light
    c.fillStyle = 'rgba(0,0,0,.1)'; for (let y = top + 6; y < G; y += 6) c.fillRect(x, y, w, .5); c.fillStyle = 'rgba(255,255,255,.04)'; c.fillRect(x, top, 3, G - top); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + w - 4, top, 4, G - top);
    // roof: tar edge, snow cap, a chimney with breath
    c.fillStyle = b.cornice ? '#3a3046' : '#2a2a3a'; c.fillRect(x - 3, top - 3, w + 6, 5); c.fillStyle = '#eef3fc'; c.beginPath(); c.moveTo(x - 4, top - 2); for (let k = 0; k <= 10; k++) c.lineTo(x - 4 + k * (w + 8) / 10, top - 5 - Math.sin(k * 1.7 + b.i) * 1.5); c.lineTo(x + w + 4, top - 2); c.fill();
    c.fillStyle = '#5a3a36'; c.fillRect(b.chim, top - 16, 10, 13); c.fillStyle = '#eef3fc'; c.fillRect(b.chim - 1, top - 17, 12, 3); for (let k = 0; k < 4; k++) { const ph = (K.t * .4 + k * .25 + b.i * .13) % 1; c.globalAlpha = (1 - ph) * .25; disc(b.chim + 5 + ph * 14, top - 18 - ph * 26, 2 + ph * 5, '#c8d0e8'); } c.globalAlpha = 1;
    // windows: warm rooms with a lamp, a plant, a figure; some blue with a television; some dark
    for (const wd of b.win) { const ww = 13, wh = 17; c.fillStyle = '#e8e2d4'; c.fillRect(wd.x - 1.5, wd.y - 1.5, ww + 3, wh + 3);
      if (wd.door) { c.fillStyle = '#3a2a28'; c.fillRect(wd.x + 1, wd.y - 2, ww - 2, wh + 8); c.fillStyle = wd.lit ? '#ffd27a' : '#2a3050'; c.fillRect(wd.x + 3, wd.y + 1, ww - 6, 7); continue; }
      c.fillStyle = wd.lit === 1 ? '#ffc864' : wd.lit === 2 ? '#5a7ac8' : '#1a2140'; c.fillRect(wd.x, wd.y, ww, wh);
      if (wd.lit === 1) { c.fillStyle = '#ffe2a0'; c.fillRect(wd.x + 2, wd.y + 2, ww - 4, wh - 8);
        if (wd.kind === 0) { c.fillStyle = '#7a3a2a'; c.fillRect(wd.x + 3, wd.y + wh - 6, 2, 5); c.fillStyle = '#3a6a3a'; c.beginPath(); c.arc(wd.x + 4, wd.y + wh - 7, 3, 0, TAU); c.fill(); }
        else if (wd.kind === 1) { c.fillStyle = '#c86a3a'; c.beginPath(); c.moveTo(wd.x + 7, wd.y + 3); c.lineTo(wd.x + 4, wd.y + 7); c.lineTo(wd.x + 10, wd.y + 7); c.fill(); c.fillStyle = '#5a3a2a'; c.fillRect(wd.x + 6.5, wd.y + 7, 1, 6); }
        else if (wd.kind === 2) { const sx = wd.x + 4 + Math.sin(K.t * .3 + wd.x) * 2; c.fillStyle = '#5a3a3a'; c.beginPath(); c.arc(sx + 2, wd.y + 7, 2.2, 0, TAU); c.fill(); c.fillRect(sx, wd.y + 9, 4.4, 8); }
        else if (wd.kind === 3) { c.fillStyle = '#c84a4a'; for (let k = 0; k < 4; k++) disc(wd.x + 2 + k * 3, wd.y + 2 + (k % 2), .8, ['#ff5a4a', '#5aff7a', '#ffd84a', '#5a9aff'][k]); }
        c.fillStyle = 'rgba(160,60,50,.55)'; c.fillRect(wd.x, wd.y, 3, wh); c.fillRect(wd.x + ww - 3, wd.y, 3, wh); }
      else if (wd.lit === 2) { c.globalAlpha = .4 + .3 * Math.sin(K.t * 9 + wd.x) * Math.sin(K.t * 3.1); c.fillStyle = '#a8c8ff'; c.fillRect(wd.x + 1, wd.y + 1, ww - 2, wh - 2); c.globalAlpha = 1; }
      c.fillStyle = '#e8e2d4'; c.fillRect(wd.x + ww / 2 - .5, wd.y, 1, wh); c.fillRect(wd.x, wd.y + wh * .45, ww, 1); c.fillStyle = '#eef3fc'; c.fillRect(wd.x - 2, wd.y + wh + 1, ww + 4, 2.2);
      if (wd.lit === 1) glow(wd.x + ww / 2, wd.y + wh / 2, 14, .22); }
    // balconies: painted floors, iron railings, Christmas lights on some
    for (const bl of b.bal) { c.fillStyle = b.wood; c.fillRect(bl.x, bl.y, bl.w, 4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(bl.x, bl.y + 3, bl.w, 1); c.fillStyle = '#eef3fc'; c.fillRect(bl.x, bl.y - 1.6, bl.w, 2);
      c.fillStyle = '#16141e'; c.fillRect(bl.x + 1, bl.y - 11, bl.w - 2, 1.4); for (let px = bl.x + 3; px < bl.x + bl.w - 2; px += 4) c.fillRect(px, bl.y - 10, .8, 9); c.fillStyle = '#eef3fc'; c.fillRect(bl.x + 1, bl.y - 12.2, bl.w - 2, 1.2);
      c.fillStyle = '#16141e'; for (const px of [bl.x + 2, bl.x + bl.w - 3]) c.fillRect(px, bl.y + 4, 2, G - bl.y - 4);
      if ((b.i + (bl.y | 0)) % 3 === 0) for (let px = bl.x + 4, k = 0; px < bl.x + bl.w - 3; px += 6, k++) { const on = ((K.t * 2 + k) | 0) % 3 !== 0, col = ['#ff5a4a', '#5aff7a', '#ffd84a', '#5a9aff'][k % 4]; disc(px, bl.y - 9 + Math.sin(k) * 1.2, .9, on ? col : '#2a2a3a'); if (on) glow(px, bl.y - 9, 5, .35); } }
    // the escaliers: iron stringers, treads, a curving rail
    for (const s of b.st) { const n = 9; c.strokeStyle = '#16141e'; c.lineWidth = 1.4; c.beginPath(); for (let k = 0; k <= 12; k++) { const t = k / 12, x = lerp(s.x0, s.x1, t) + (s.spiral ? Math.sin(t * Math.PI) * 8 * s.dir : 0), y = lerp(s.y0, s.y1, t); if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(s.x0, s.x1, t) + (s.spiral ? Math.sin(t * Math.PI) * 8 * s.dir : 0), y = lerp(s.y0, s.y1, t); c.fillStyle = b.wood; c.fillRect(x - 3.5, y - .5, 7, 2); c.fillStyle = '#eef3fc'; c.fillRect(x - 3.5, y - 1.3, 7, .9); }
      c.lineWidth = .8; c.beginPath(); for (let k = 0; k <= 12; k++) { const t = k / 12, x = lerp(s.x0, s.x1, t) + (s.spiral ? Math.sin(t * Math.PI) * 8 * s.dir : 0) + 3 * s.dir, y = lerp(s.y0, s.y1, t) - 10; if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
      c.lineWidth = .5; for (let k = 0; k <= 6; k++) { const t = k / 6, x = lerp(s.x0, s.x1, t) + (s.spiral ? Math.sin(t * Math.PI) * 8 * s.dir : 0) + 3 * s.dir, y = lerp(s.y0, s.y1, t); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 10); c.stroke(); } }
    if (b.home) { const dx = HOME + 14, dy = G - ST + 2; c.fillStyle = '#2a1e1a'; c.fillRect(dx, dy - 24, 14, 24); const op = fin && finWin ? clamp(finT * 2, 0, 1) : 0; c.fillStyle = '#ffd27a'; c.fillRect(dx + 1, dy - 23, 12 * op, 23); c.fillStyle = '#7a3a2a'; c.fillRect(dx + 1 + 12 * op, dy - 23, 12 * (1 - op), 23);
      glow(dx + 7, dy - 12, 30 + op * 20, .45 + op * .4); c.strokeStyle = '#2a6a3a'; c.lineWidth = 2; c.beginPath(); c.arc(dx + 7, dy - 15, 3.2, 0, TAU); c.stroke(); disc(dx + 7, dy - 11.5, 1, '#c8302c');
      if (op > .5) { c.fillStyle = '#3a2a2a'; c.beginPath(); c.arc(dx + 5, dy - 18, 2.6, 0, TAU); c.fill(); c.fillRect(dx + 2.5, dy - 15.5, 5, 13); }
      if (!fin) { c.globalAlpha = .6 + .4 * Math.sin(K.t * 3); K.caps('Home', dx + 7, dy - 30, 5, '#ffe2a0', 1, 2); c.globalAlpha = 1; } } }
  function shed(s) { c.fillStyle = s.col; c.fillRect(s.x, G - s.h, s.w, s.h); c.fillStyle = 'rgba(0,0,0,.15)'; for (let x = s.x + 4; x < s.x + s.w; x += 5) c.fillRect(x, G - s.h, .6, s.h); c.fillStyle = '#2a2a3a'; c.fillRect(s.x - 2, G - s.h - 2, s.w + 4, 3); c.fillStyle = '#eef3fc'; c.fillRect(s.x - 3, G - s.h - 5, s.w + 6, 3.5); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(s.x + s.w / 2 - 6, G - s.h + 8, 12, s.h - 8); disc(s.x + s.w / 2 + 3, G - s.h / 2 + 2, .8, '#c8c0a0'); }
  function fence(f) { c.fillStyle = '#4a3e3a'; for (let x = f.x; x < f.x + f.w; x += 4) c.fillRect(x, G - f.h + (x % 8 ? 1 : 0), 3.2, f.h); c.fillStyle = '#3a302c'; c.fillRect(f.x, G - f.h + 5, f.w, 1.5); c.fillRect(f.x, G - 7, f.w, 1.5); c.fillStyle = '#eef3fc'; c.fillRect(f.x - 1, G - f.h - 1.5, f.w + 2, 2); }
  function line(L) { c.strokeStyle = '#d8d8e0'; c.lineWidth = .5; c.beginPath(); for (let k = 0; k <= 16; k++) { const x = lerp(L.x0, L.x1, k / 16), y = lineY(L, x); if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
    c.fillStyle = '#16141e'; c.fillRect(L.pole - 1, L.y - 4, 2, G - L.y + 4); disc(L.pole, L.y - 2, 1.6, '#16141e');
    for (const cl of L.cl) { const x = lerp(L.x0, L.x1, cl.t), y = lineY(L, x), sw = Math.sin(K.t * 2 + x) * 1.2; c.fillStyle = cl.col; c.save(); c.translate(x, y); c.rotate(sw * .05);
      if (cl.kind === 0) { c.fillRect(-4, 0, 8, 9); c.fillRect(-6, 0, 3, 4); c.fillRect(3, 0, 3, 4); } else if (cl.kind === 1) { c.fillRect(-1.5, 0, 3, 7); c.fillRect(-1.5, 5.5, 5, 2); } else if (cl.kind === 2) { c.fillRect(-5, 0, 10, 4); c.fillRect(-5, 4, 4, 9); c.fillRect(1, 4, 4, 9); } else { c.fillRect(-5, 0, 10, 12); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-5, 3, 10, 1); }
      c.fillStyle = '#eef3fc'; c.fillRect(-2, -1, 1.2, 2); c.restore(); } }
  function mitten(x, y, col, hung) { c.save(); c.translate(x, y); if (!hung) { glow(0, 0, 10, .3); } c.fillStyle = col; c.beginPath(); c.moveTo(-3, 5); c.lineTo(-3, -1); c.quadraticCurveTo(-3, -5, 0, -5); c.quadraticCurveTo(3, -5, 3, -1); c.lineTo(3, 5); c.closePath(); c.fill(); c.beginPath(); c.ellipse(-3.6, 0, 1.4, 2.4, -.4, 0, TAU); c.fill();
    c.fillStyle = '#f4efe6'; c.fillRect(-3.4, 4, 6.8, 2.2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-1.8, -3, 1, 6); c.restore(); }
  function catDraw() { const x = cat.x, y = cat.y, arch = Math.abs(mx - x) < 70 && cat.jump <= 0 ? 1 : 0, t = K.t; c.fillStyle = '#121018';
    c.beginPath(); c.ellipse(x, y - 4 - arch * 1.5, 5, 3 + arch, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 4.5, y - 7 - arch, 2.6, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x + 3, y - 9 - arch); c.lineTo(x + 3.4, y - 12 - arch); c.lineTo(x + 4.6, y - 9.6 - arch); c.moveTo(x + 5.4, y - 9.6 - arch); c.lineTo(x + 6.6, y - 12 - arch); c.lineTo(x + 7, y - 9 - arch); c.fill();
    c.strokeStyle = '#121018'; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 4.5, y - 4); c.quadraticCurveTo(x - 9, y - 6 + Math.sin(t * 2) * 2, x - 8, y - 12 + Math.sin(t * 1.3) * 2 - arch * 2); c.stroke(); disc(x + 5.6, y - 7.4 - arch, .6, '#d8f060'); }
  function convoy(T) { const cxv = lerp(LEN + 340, HOME + 90, clamp(T, 0, 1)) + (fin && !finWin ? -finT * 50 : 0); if (cxv > cam + LW + 120) return;
    const y = G, bl = ((K.t * 4) | 0) % 2;
    // dump truck
    c.fillStyle = '#c8c8cc'; c.fillRect(cxv + 40, y - 30, 70, 22); c.fillStyle = '#8a8a90'; c.fillRect(cxv + 40, y - 30, 70, 3); c.fillStyle = '#e8eef8'; c.beginPath(); c.ellipse(cxv + 75, y - 31, 32, 7, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#e8a020'; c.fillRect(cxv + 110, y - 28, 22, 20); c.fillStyle = '#2a3a5a'; c.fillRect(cxv + 114, y - 25, 12, 7); disc(cxv + 54, y - 6, 6, '#16141e'); disc(cxv + 96, y - 6, 6, '#16141e'); disc(cxv + 122, y - 6, 6, '#16141e');
    // the snowblower, its chute arcing snow into the truck
    c.fillStyle = '#e8a020'; c.fillRect(cxv - 4, y - 26, 34, 20); c.fillStyle = '#2a3a5a'; c.fillRect(cxv + 4, y - 23, 12, 7); c.fillStyle = '#9a9aa0'; c.fillRect(cxv - 20, y - 12, 18, 12); c.fillStyle = '#16141e'; disc(cxv + 6, y - 5, 5, '#16141e'); disc(cxv + 24, y - 5, 5, '#16141e');
    c.strokeStyle = '#e8a020'; c.lineWidth = 3; c.beginPath(); c.moveTo(cxv - 8, y - 12); c.quadraticCurveTo(cxv - 4, y - 46, cxv + 26, y - 44); c.stroke();
    for (let k = 0; k < 14; k++) { const ph = (K.t * 1.6 + k / 14) % 1, x = lerp(cxv + 28, cxv + 70, ph), yy = y - 44 - Math.sin(ph * Math.PI) * 14 + ph * 12; c.globalAlpha = .7; disc(x + Math.sin(k) * 2, yy, 1.4, '#f4f8ff'); } c.globalAlpha = 1;
    // a sidewalk plow out front, and the beacons
    c.fillStyle = '#e8a020'; c.fillRect(cxv - 70, y - 18, 22, 14); c.fillStyle = '#2a3a5a'; c.fillRect(cxv - 66, y - 16, 10, 6); c.fillStyle = '#c8c8cc'; c.beginPath(); c.moveTo(cxv - 84, y); c.lineTo(cxv - 74, y - 14); c.lineTo(cxv - 70, y - 14); c.lineTo(cxv - 70, y); c.fill(); disc(cxv - 62, y - 3, 3.5, '#16141e'); disc(cxv - 52, y - 3, 3.5, '#16141e');
    for (const [bx, by, o] of [[cxv + 8, y - 28, 0], [cxv + 118, y - 30, 1], [cxv - 61, y - 20, 0]]) { const on = (bl + o) % 2 === 0; disc(bx, by, 2, on ? '#ffb040' : '#8a4a10'); if (on) { glow(bx, by, 40, .7); glow(bx, by, 10, 1); } }
    glow(cxv - 88, y - 8, 40, .4, 1); }
  function miko() { const x = mx, y = my, air = !gp, st = stun > 0; c.save(); c.translate(x, y); c.scale(fl ? -.82 : .82, .82); const l = air || st ? 0 : Math.sin(ph) * 3, sink = gp && gp.k === 'ground' ? 3 : 0; if (st) c.rotate(Math.sin(K.t * 30) * .08);
    c.globalAlpha = .3; c.fillStyle = '#0a0c20'; c.beginPath(); c.ellipse(2, 0, 11, 1.8, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#a85a2c'; if (air) { c.fillRect(-8, -8, 4, 3); c.fillRect(6, -8, 4, 3); } else for (const [lx, o] of [[-7, l], [-3, -l], [5, -l], [9, l]]) c.fillRect(lx + o * .3, -6 + sink, 2.4, 6 - sink);
    c.fillStyle = '#c8703a'; c.beginPath(); c.ellipse(1, -10, 11, 5.5, 0, 0, TAU); c.fill(); c.fillStyle = '#1c274c'; c.beginPath(); c.ellipse(1, -10.5, 6.5, 5.6, 0, 0, TAU); c.fill(); c.fillStyle = '#31406f'; c.fillRect(-5, -10, 12, 1.2);
    c.strokeStyle = '#c8703a'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, -11); c.quadraticCurveTo(-15, -16 + l * .5, -13, -19 + Math.sin(K.t * 8) * .8); c.stroke();
    c.fillStyle = '#c8703a'; c.beginPath(); c.ellipse(12, -16, 5.5, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(17, -14.5, 3.6, 2.6, 0, 0, TAU); c.fillStyle = '#f0d4b4'; c.fill();
    c.fillStyle = '#16100c'; c.beginPath(); c.arc(20.3, -15, 1, 0, TAU); c.fill(); if (st) { c.fillRect(13, -18.5, 2, .7); } else { c.beginPath(); c.arc(14, -17.5, .8, 0, TAU); c.fill(); } c.fillStyle = '#7a3a1c'; c.beginPath(); c.ellipse(9, -15, 1.8, 3.6, .3, 0, TAU); c.fill();
    c.fillStyle = '#2fc4b2'; c.fillRect(8, -12.5, 4, 1.8); c.fillStyle = '#d8343c'; c.beginPath(); c.ellipse(12, -20, 5, 3.2, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#f4efe6'; c.fillRect(7, -20.2, 10, 1.4); c.beginPath(); c.arc(11, -24, 1.6, 0, TAU); c.fill();
    if (st) { c.fillStyle = '#f4f8ff'; c.beginPath(); c.ellipse(12, -22, 6, 2.6, 0, Math.PI, TAU); c.fill(); } c.restore(); }
  function hud() { if (fin) { if (finT > .8) { c.globalAlpha = clamp((finT - .8) * 1.5, 0, 1); c.fillStyle = 'rgba(8,10,26,.7)'; c.fillRect(0, 172, LW, 30); K.serif(lore, LW / 2, 190, 9, '#f3ead8', 1); c.globalAlpha = 1; } return; }
    K.hud(score, '', -1, K.hs.ruelle);
    // the convoy's bar: Miko and the convoy racing for the door
    const bx = LW / 2 - 60, bw = 120, T = 1 - time / TIME; c.fillStyle = 'rgba(243,234,216,.16)'; c.fillRect(bx, 6.5, bw, 2); const mk = clamp(mx / HOME, 0, 1), ck = clamp(1 - T, 0, 1);
    c.fillStyle = '#c8703a'; c.fillRect(bx, 6.5, bw * mk, 2); disc(bx + bw * mk, 7.5, 2.4, '#c8703a'); disc(bx + bw, 7.5, 2.2, '#ffd27a'); const cxp = bx + bw + 30 * ck; c.fillStyle = K.blink(4) ? '#ffb040' : '#c86a10'; c.fillRect(Math.min(cxp, bx + bw + 30) - 3, 5.5, 6, 4);
    K.caps(Math.ceil(time) + '', bx - 6, 10.5, 6, time < 15 && K.blink(4) ? '#ffb040' : '#f3ead8', 2, 1);
    K.caps(mits + ' / ' + MIT.length, LW - 10, 10.5, 5.5, '#e8b664', 2, 2); K.caps('Mittens', LW - 44, 10.5, 4.6, 'rgba(243,234,216,.45)', 2, 1);
    if (ban > 0) K.banner('La Ruelle', ban, 'HOME BEFORE THE CONVOY'); }
  return g; }
