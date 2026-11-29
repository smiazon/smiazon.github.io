// ============================================================================
//  Dead of Winter (Fanal, flat 2D noir): Christmas Eve on Rue Saint-Paul, in black and white with one colour, red. Someone took the
//  lights off the old storefronts. Miko walks the street (LEFT RIGHT), follows the boot and paw prints in the fresh snow, sniffs out
//  three clues (SPACE: a glove, a bulb, a ticket) and questions three suspects (SPACE near one; UP DOWN to choose a line): the
//  shopkeeper, the busker, the calèche driver. With the three clues she can name the thief; a wrong name costs a life. The right one
//  turns the story warm (the lights were borrowed for the refuge's window) and the whole street lights up again, in colour.
//  Montréal: the old customs house (1836), a Saint-Paul bistro, Marché Bonsecours and its silver dome, the calèches, the street of 1672.
//  Everything is drawn with K's canvas helpers each frame (only what is on screen); the grain, snow and prints are pools.
// ============================================================================
const TAU = Math.PI * 2, WX = 1560, FY = 182;
// the colours, named: drawn desaturated (high contrast) until the ending brings them back; RED stays red throughout
const PAL = { sky0: [6, 8, 16], sky1: [26, 30, 46], far: [18, 20, 30], stone: [118, 108, 94], stone2: [96, 88, 80], stoneL: [160, 150, 132], brick: [120, 64, 50], dark: [14, 14, 18],
  glass: [20, 24, 32], lit: [255, 206, 128], wood: [74, 46, 30], green: [30, 70, 50], navy: [28, 39, 76], snow: [232, 236, 244], snowS: [170, 176, 196], street: [40, 40, 48],
  fur: [200, 112, 58], furD: [168, 90, 44], muzzle: [240, 212, 180], ink: [10, 10, 12], skin: [226, 186, 150], coat: [54, 48, 60], coat2: [80, 60, 44], apron: [210, 204, 190],
  horse: [120, 84, 56], dome: [190, 196, 206], gold: [232, 182, 100], blue: [70, 110, 200], copper: [96, 140, 120], awning: [120, 30, 40], awning2: [30, 60, 90] };
const RED = '#d8283a', REDG = 'rgba(216,40,58,';
const SUS = [
  { id: 'dufresne', name: 'M. Dufresne', role: 'SHOPKEEPER', x: 478, intro: 'Forty years on Saint-Paul. Never seen a Christmas like this one.',
    q: [{ q: 'What happened here?', a: ['Every light on the street, gone by nine.', 'Not mine, mind you. I never put any up.'] },
      { q: 'You do not like the lights?', a: ['They hum. They blink. They bring tourists.', 'I like it dark. That is not a crime.'] },
      { q: 'Do you know this ticket?', need: 'ticket', a: ['Supper tickets. Red ones. The refuge hands them out.', 'For the people who sleep there.'] }],
    wrong: ['Me? Get out of my doorway, dog.', '~Wrong door. The snow kept falling.'] },
  { id: 'mireille', name: 'Mireille', role: 'BUSKER', x: 690, intro: 'Minuit, chrétiens. Forty times tonight. Want forty-one?',
    q: [{ q: 'Did you see anything?', a: ['Snow. Tourists. My own breath.', 'I watch my strings, little dog.'] },
      { q: 'Where do you sleep?', a: ['Here and there.', '~Her dog looked east when she said it.'] },
      { q: 'Is this your glove?', need: 'glove', a: ['Lots of people lose gloves in December.', '~One red glove on her bow hand. The other hand, bare.'] }],
    guilty: true },
  { id: 'gaston', name: 'Gaston', role: 'CALÈCHE DRIVER', x: 1000, intro: 'Bijou and I do the loop. Saint-Paul, the market, back. Twelve years.',
    q: [{ q: 'Where were you tonight?', a: ['Eight runs since six. Bijou did the work.', 'Ask any tourist with a photo.'] },
      { q: 'See anyone carrying lights?', a: ['A woman with a fiddle case, going east.', 'Case looked heavy for a fiddle.'] },
      { q: 'This bulb was by your stand.', need: 'bulb', a: ['Not mine. Bijou wears bells, not bulbs.', 'Sheet music around it? I cannot read a note.'] }],
    wrong: ['Me? Bijou would never let me.', '~Wrong door. The snow kept falling.'] }];
const CLUES = [{ id: 'glove', x: 300, name: 'A wool glove', line: 'Red, fingers cut off. It smells of rosin.' },
  { id: 'bulb', x: 912, name: 'An old bulb', line: 'Red glass, wrapped in a page of sheet music.' },
  { id: 'ticket', x: 1268, name: 'A red ticket', line: 'Marché Bonsecours. Réveillon. One supper.' }];
const SPOTS = [[60, 'The old customs house. 1836. Tonight it collected nothing.'], [250, 'A bistro. Onion soup and butter. Focus, Miko.'], [560, 'Rue Saint-Paul. The oldest street in the city, laid out in 1672.'],
  [930, 'The calèches still run at night. Horses do not care about Christmas.'], [1150, 'Marché Bonsecours. The silver dome. Once, it was City Hall.']];
const SONG = { bpm: 66, swing: .22, vol: .5, lp: 2200, pad: .006, chords: [[38, 53, 57, 60, 64], [43, 53, 58, 62, 65], [36, 52, 55, 58, 62], [45, 52, 55, 61, 64]],
  bass: 'x...x...x...x.x.', bassV: .08, arp: '..x.....x..x....', arpV: .012, arpType: 'triangle', drums: { h: '..x...x...x...xx' } };
const WARM = { bpm: 84, swing: .1, vol: .5, lp: 3200, pad: .01, chords: [[48, 60, 64, 67, 72], [53, 60, 65, 69, 72], [55, 59, 62, 67, 71], [48, 60, 64, 67, 72]],
  bass: 'x.......x.......', bassV: .07, arp: 'x.x.x.x.x.x.x.x.', arpV: .016, arpType: 'sine', lead: [0, -1, 2, -1, 4, -1, 2, -1, 3, -1, 2, -1, 1, -1, 0, -1] };

export function deadwinter(K) { const { c, LW, LH, clamp, lerp, R, SFX, hash, glow } = K;
  const st = { score: 0, title: '', lives: 3, mode: 'intro', x: 80, v: 0, flip: false, ph: 0, cam: 0, t: 0, found: [], asked: {}, narr: [], nt: 0, amb: '', ambT: 0, seen: {},
    talk: null, card: null, sel: 0, sniff: 0, solved: false, rev: 0, sat: 0, lit: 0, end: 0, cue: 0, fid: 0, step: 0, bark: 0 };
  const FL = Array.from({ length: 150 }, (_, i) => ({ x: hash(i * 3 + 1) * LW, y: hash(i * 7 + 2) * LH, z: .3 + hash(i * 11 + 5) * 1.3, p: hash(i) * 6.28 }));
  const MP = Array.from({ length: 36 }, () => ({ x: 0, l: 0, k: 0 }));/* Miko's own prints */
  const WISP = Array.from({ length: 30 }, () => ({ l: 0, x: 0, y: 0, vx: 0, vy: 0 }));
  const PR = []; { let x = 480; while (x < 1452) { PR.push([x, 0]); x += 9 + hash(x | 0) * 3; } for (let x2 = 484; x2 < 1450; x2 += 7 + hash(x2 * 3 | 0) * 4) PR.push([x2, 1]); }/* the thief's boots (k 0) and a small dog's paws (k 1) */
  let grain = null, vig = null, skyG = null, palC = [], wrapC = new Map();
  const pal = () => { const lv = Math.round(st.sat * 20); if (palC[lv]) return palC[lv]; const k = lv / 20, o = {};
    for (const n in PAL) { const [r, g, b] = PAL[n], l = .3 * r + .59 * g + .11 * b, L = clamp((l - 110) * 1.35 + 110, 0, 255), m = q => Math.round(lerp(L, q, k)); o[n] = `rgb(${m(r)},${m(g)},${m(b)})`; } return palC[lv] = o; };
  function setup() { if (grain) return; grain = [0, 1, 2, 3].map(s => { const o = K.off(384, 216), g = o.getContext('2d'), im = g.createImageData(384, 216), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const v = hash(i * 13 + s * 7777) < .5 ? 0 : 255, a = hash(i * 7 + s * 31) * 70; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = a; } g.putImageData(im, 0, 0); return o; });
    vig = c.createRadialGradient(LW / 2, LH / 2, LH * .3, LW / 2, LH / 2, LW * .62); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.72)'); }
  function reset() { Object.assign(st, { score: 0, title: '', lives: 3, mode: 'intro', x: 80, v: 0, flip: false, ph: 0, cam: 0, t: 0, found: [], asked: {}, nt: 0, amb: '', ambT: 0, seen: {}, talk: null, card: null, sel: 0, sniff: 0, solved: false, rev: 0, sat: 0, lit: 0, end: 0, cue: 0, fid: 0 });
    st.narr = ['Christmas Eve. Rue Saint-Paul. The snow came down like it had somewhere to be.', 'Somebody took the lights off every storefront on the street.', 'Three clues. Three faces. One name.', 'I am Miko. I work with my nose.'];
    for (const p of MP) p.l = 0; for (const w of WISP) w.l = 0; }
  const sfx = K.sfx, say = s => { st.amb = s; st.ambT = 5; };
  const near = () => { for (const p of SUS) if (Math.abs(st.x - (p.x - 22)) < 30) return p; return null; };

  // ---------------------------------------------------------------- talking
  function openTalk(p) { st.talk = { p, lines: st.asked[p.id + 'hi'] ? [] : [[p.name, p.intro]], sel: 0 }; st.asked[p.id + 'hi'] = 1; st.mode = 'talk'; st.nt = 0; SFX.move(); }
  function choices(p) { const o = []; p.q.forEach((q, i) => { if (!q.need || st.found.includes(q.need)) o.push({ s: q.q, i, done: !!st.asked[p.id + i] }); });
    if (st.found.length >= 3) o.push({ s: 'You took the lights.', acc: true }); o.push({ s: 'Goodbye.', bye: true }); return o; }
  function choose() { const T = st.talk, p = T.p, ch = choices(p)[T.sel]; if (!ch) return; SFX.move();
    if (ch.bye) { st.talk = null; st.mode = 'walk'; return; }
    if (ch.acc) { if (p.guilty) { st.solved = true; T.lines.push([p.name, 'All right. I borrowed them.'], [p.name, 'The refuge down the street has one window on Saint-Paul. It was dark.'], [p.name, 'The kids there wanted a Christmas. I was going to bring them back.'], ['', '~Not a thief, then. A neighbour.']); T.after = 'reveal'; sfx.chordR('vbow', [45, 48, 52, 57], { v: .03, fb: () => sfx.chord([57, 60, 64, 69], 2.4, .03, 0, 'sine', .3) }); }/* (a bowed vibraphone: VCSL, CC0) */
      else { T.lines.push([p.name, p.wrong[0]], ['', p.wrong[1]]); st.lives--; K.shake = .3; SFX.hit(); if (st.lives <= 0) T.after = 'lose'; } st.nt = 0; return; }
    st.asked[p.id + ch.i] = 1; for (const a of p.q[ch.i].a) T.lines.push(a[0] === '~' ? ['', a] : [p.name, a]); st.nt = 0; }
  function advance() { const T = st.talk; if (T && T.lines.length) { const full = T.lines[0][1].length; if (st.nt * 50 < full) { st.nt = 99; return; } T.lines.shift(); st.nt = 0; SFX.move();
      if (!T.lines.length && T.after) { const a = T.after; st.talk = null; if (a === 'reveal') { st.mode = 'reveal'; st.rev = 0; sfx.music.stop(); } else lose(); } } }
  function lose() { st.mode = 'end'; st.end = 3.5; st.score = st.found.length * 50; st.title = 'Case cold'; st.narr = ['The trail went cold. Somewhere east, a window glowed anyway.']; sfx.music.stop(); }
  function sniff() { st.sniff = 2.2; SFX.bark(); sfx.play('shared/sniff', { vol: .3, at: .15, fb: () => { sfx.noise(.12, 1800, .05, 0, 'bandpass', 2); sfx.noise(.12, 1800, .05, .16, 'bandpass', 2); } });/* (two dogs breathing, close: BigSoundBank, CC0) */
    for (const cl of CLUES) { if (st.found.includes(cl.id)) continue; const d = cl.x - st.x;
      if (Math.abs(d) < 42) { st.found.push(cl.id); st.card = cl; st.mode = 'card'; st.nt = 0; sfx.play('shared/chime_d5', { vol: .2, fb: SFX.gold }); page(.3); return; }
      if (Math.abs(d) < 300) { let n = 10; for (const w of WISP) if (w.l <= 0 && n-- > 0) { w.l = R(.8, 1.6); w.x = st.x + R(-4, 4); w.y = FY - 8 + R(-4, 4); w.vx = Math.sign(d) * R(30, 70); w.vy = R(-12, 4); } } }
    if (PR.some(p => Math.abs(p[0] - st.x) < 40) && !st.seen.prints) { st.seen.prints = 1; say('Boot prints, small. And beside them, paws.'); } }

  // the recordings (CC0): a noir sax loop, steps in fresh snow, the wind, the pages of the case
  const page = (v, r) => sfx.play('deadwinter/page', { vol: v, rate: r || R(.95, 1.08) });
  const game = { get score() { return st.score; }, set score(v) { st.score = v; }, get lives() { return st.lives; }, set lives(v) { }, get overTitle() { return st.title; }, set overTitle(v) { st.title = v; },
    init() { setup(); reset(); sfx.preload(['deadwinter/music', 'deadwinter/page', 'shared/snow', 'shared/wind', 'shared/sniff', 'shared/chime_d5', 'vbow', 'vibes', 'pizz']); sfx.loop('shared/wind', { id: 'dwwind', vol: .22, xf: 1.2, fb: { noise: true, filter: 300, vol: .02 } }); },
    press(k) { const up = k === 'ArrowUp' || k === 'KeyW', dn = k === 'ArrowDown' || k === 'KeyS', go = k === 'Space';
      if (st.mode === 'intro') { if (go) { const full = st.narr[0].length; if (st.nt * 50 < full) st.nt = 99; else { st.narr.shift(); st.nt = 0; page(.28); if (!st.narr.length) st.mode = 'walk'; } } return; }
      if (st.mode === 'card') { if (go && st.nt > .4) { page(.22, 1.15); st.card = null; st.mode = 'walk'; if (st.found.length === 3) say('Three clues. Time to name a name.'); } return; }
      if (st.mode === 'talk') { const T = st.talk; if (T.lines.length) { if (go) advance(); return; } const n = choices(T.p).length; if (up) { T.sel = (T.sel + n - 1) % n; SFX.move(); } if (dn) { T.sel = (T.sel + 1) % n; SFX.move(); } if (go) choose(); return; }
      if (st.mode === 'walk' && go) { const p = near(); if (p) openTalk(p); else sniff(); } },
    step(dt) { if (st.mode === 'intro' || st.mode === 'walk' || st.mode === 'talk' || st.mode === 'card') sfx.music.play('deadwinter/music', { vol: .55, fb: SONG }); st.t += dt; st.nt += dt; st.ambT -= dt; st.sniff = Math.max(0, st.sniff - dt); snowStep(dt);
      for (const w of WISP) if (w.l > 0) { w.l -= dt; w.x += w.vx * dt; w.y += w.vy * dt + Math.sin(st.t * 6 + w.x) * .3; }
      if (st.mode === 'walk') { const ax = K.hx(); if (ax) st.flip = ax < 0; st.v += (ax * 62 - st.v) * Math.min(1, dt * 8); st.x = clamp(st.x + st.v * dt, 24, st.solved ? WX - 40 : 1446); st.ph += Math.abs(st.v) * dt * .2;
        if (Math.abs(st.v) > 8) { st.step += Math.abs(st.v) * dt; if (st.step > 11) { st.step = 0; sfx.play('shared/snow', { vol: .12, rate: R(.9, 1.1), gap: .2, fb: () => sfx.noise(.07, 500 + Math.random() * 300, .02, 0, 'lowpass', .8) }); for (const p of MP) if (p.l <= 0) { p.x = st.x + (st.flip ? 4 : -4); p.l = 14; p.k = (p.k + 1) & 1; break; } } }
        for (const [x, s] of SPOTS) if (!st.seen[x] && Math.abs(st.x - x) < 40) { st.seen[x] = 1; say(s); }
        if (Math.abs(st.x - 690) < 140) { if ((st.fid -= dt) <= 0) { const M = [76, 76, 76, 72, 74, 76, 79, 77, 74, 72], i = (st.t * 2.2 | 0) % M.length; st.fid = .46; const v = .02 * (1 - Math.abs(st.x - 690) / 140); sfx.note('pizz', M[i], { v: v * 1.3, fb: () => sfx.pluck(M[i], .5, v, 0, 'sawtooth') }); }/* (a solo violin, plucked: VSCO 2 CE, CC0) */ } }
      else st.v = 0;
      for (const p of MP) p.l -= dt;
      if (st.mode === 'reveal') { st.rev += dt; const tgt = st.rev < 3 ? 1380 : 1462; st.x = lerp(st.x, tgt, Math.min(1, dt * .8)); st.flip = false; st.ph += dt * 3;
        if (st.rev > 4.2 && st.lit === 0) { st.lit = .001; sfx.chordR('vibes', [60, 64, 67, 72], { v: .035, fb: () => sfx.chord([60, 64, 67, 72], 3, .035, 0, 'sine', .2) }); sfx.music.play('deadwinter/song', { vol: .45, fb: WARM }); }/* (the ending: Isidore Soucy's fiddle, Quadrille "Laurier", c. 1927, public domain) */
        if (st.lit > 0) st.lit = Math.min(1, st.lit + dt * .18); if (st.rev > 6.5) st.sat = Math.min(1, st.sat + dt * .3);
        if (st.rev > 6 && !st.rnarr) { st.rnarr = 1; st.narr = ['M. Dufresne came out in his slippers. "Keep them," he said. "I have boxes more in the back."', 'Christmas Eve on Saint-Paul. The lights came back on.', 'Some of them had only gone where they were needed.']; st.nt = 0; }
        if (st.narr.length && st.rev > 6) { if (st.nt * 50 > st.narr[0].length + 110) { st.narr.shift(); st.nt = 0; } }
        else if (st.rev > 6 && !st.narr.length && st.lit >= 1) { st.mode = 'end'; st.end = 2.6; st.title = 'Case closed'; st.score = 200 + st.lives * 300 + Math.max(0, 600 - (st.t | 0) * 2); SFX.level(); } }
      if (st.mode === 'end') { if (st.narr.length && st.nt * 50 > st.narr[0].length + 160) st.narr.shift(); if ((st.end -= dt) <= 0) { sfx.loop('dwwind', null); return K.end(); } }
      st.cam = lerp(st.cam, clamp(st.x - LW * .42 - (st.mode !== 'walk' && st.rev > 8 ? (st.rev - 8) * 95 : 0), 0, WX - LW), Math.min(1, dt * (st.rev > 8 ? 1.5 : 4))); },
    draw() { setup(); scene(); ui(); },
    attract(dt) { this._attract0(dt); },
    _attract0(dt) { setup(); snowStep(dt); st.cam = (K.t * 14) % (WX - LW); st.x = st.cam + LW * .55; st.ph = K.t * 3; st.flip = false; st.v = 40; st.mode = 'attract'; scene(); film(); st.mode = 'intro'; },
    exit() { sfx.loop('dwwind', null); sfx.music.stop(); } };

  // ---------------------------------------------------------------- the picture
  function snowStep(dt) { for (const f of FL) { f.y += (10 + f.z * 22) * dt; f.x += (Math.sin(st.t * .7 + f.p) * 6 - 4) * dt * f.z; if (f.y > LH + 4) { f.y = -4; f.x = Math.random() * LW; } } }
  function scene() { const C = pal(), cam = st.cam, t = K.t;
    if (!skyG || skyG.k !== C) { skyG = c.createLinearGradient(0, 0, 0, FY); skyG.addColorStop(0, C.sky0); skyG.addColorStop(1, C.sky1); skyG.k = C; } c.fillStyle = skyG; c.fillRect(0, 0, LW, FY);
    glow(300 - cam * .05, 30, 40, .25, 1); K.disc(300 - cam * .05, 30, 7, 'rgba(230,232,240,.5)');
    // far roofs and the chapel's tower (Notre-Dame-de-Bon-Secours), slow
    c.fillStyle = C.far; const fo = cam * .35; for (let i = 0; i < 26; i++) { const x = i * 40 - fo % 40 - 40, h = 50 + hash(i + ((fo / 40) | 0)) * 40; c.fillRect(x, FY - 40 - h, 41, h); }
    { const x = 1320 * .35 - fo + 200; c.fillRect(x, 40, 14, 100); c.beginPath(); c.moveTo(x - 2, 40); c.lineTo(x + 7, 14); c.lineTo(x + 16, 40); c.fill(); }
    // the street's buildings
    for (const b of BLD) if (b[0] + b[1] > cam - 10 && b[0] < cam + LW + 10) b[2](b[0] - cam, b[1], C, b);
    // lamps
    for (let lx = 140; lx < WX; lx += 230) { const x = lx - cam; if (x < -60 || x > LW + 60) continue; lamp(x, C); }
    // the sidewalk and the street, in snow; prints
    c.fillStyle = C.snow; c.fillRect(0, FY - 10, LW, 18); c.fillStyle = C.snowS; c.fillRect(0, FY + 8, LW, 2); c.fillStyle = C.street; c.fillRect(0, FY + 10, LW, LH - FY - 10);
    c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 3; i++) c.fillRect(0, FY + 18 + i * 9, LW, 1.4);
    for (let lx = 140; lx < WX; lx += 230) { const x = lx - cam; if (x > -60 && x < LW + 60) { c.globalAlpha = .18; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, FY, 46, 7, 0, 0, TAU); c.fill(); c.globalAlpha = 1; } }
    const hot = st.sniff > 0; for (const [px, k] of PR) { const x = px - cam; if (x < -6 || x > LW + 6) continue; const y = FY - 2 + (k ? 5 : (((px / 10) | 0) & 1) * 3), d = Math.abs(px - st.x);
      c.fillStyle = hot && d < 160 ? REDG + (.85 * Math.min(1, st.sniff)) + ')' : 'rgba(60,64,80,.55)';
      if (k) { for (const [ox, oy] of [[0, 0], [1.4, -1], [-1.4, -1], [0, -1.8]]) { c.beginPath(); c.arc(x + ox, y + oy, ox || oy === -1.8 ? .55 : .9, 0, TAU); c.fill(); } } else { c.beginPath(); c.ellipse(x, y, 3, 1.3, 0, 0, TAU); c.fill(); } }
    for (const p of MP) if (p.l > 0) { const x = p.x - cam; c.fillStyle = `rgba(60,64,80,${Math.min(.5, p.l * .05)})`; c.beginPath(); c.arc(x, FY + 1 + p.k * 3, 1.1, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 2, FY + p.k * 3, .7, 0, TAU); c.fill(); }
    // clues in the snow (a mound, a red glint when near), suspects, Miko
    for (const cl of CLUES) { const x = cl.x - cam; if (x < -20 || x > LW + 20) continue; if (st.found.includes(cl.id)) continue;
      c.fillStyle = C.snow; c.beginPath(); c.ellipse(x, FY - 1, 8, 4, 0, Math.PI, TAU); c.fill(); if (Math.abs(cl.x - st.x) < 70 && K.blink(2)) { K.rect(x + 2, FY - 3, 1.2, 1.2, RED); } }
    gaston(1000 - cam, C, t); dufresne(478 - cam, C, t); mireille(690 - cam, C, t); shelter(C, t);
    mikoDraw(st.x - cam, FY + 2, C);
    for (const w of WISP) if (w.l > 0) { c.globalAlpha = Math.min(1, w.l) * .8; K.disc(w.x - cam, w.y, 1.4, RED); c.globalAlpha = Math.min(1, w.l) * .3; K.disc(w.x - cam - w.vx * .05, w.y, 2.6, RED); } c.globalAlpha = 1;
    if (st.mode === 'walk' || st.mode === 'attract') { const p = near(); if (p && st.mode === 'walk') K.caps('SPACE  TALK', p.x - cam, FY + 22, 5, '#f3ead8', 1, 2); }
    // falling snow, in front
    for (const f of FL) { const x = ((f.x - cam * f.z * .5) % LW + LW) % LW; c.globalAlpha = .35 + f.z * .4; K.disc(x, f.y, .35 + f.z * .7, '#f4f6ff'); } c.globalAlpha = 1; }
  function film() { const t = K.t; c.fillStyle = vig; c.fillRect(0, 0, LW, LH); const g = grain[(t * 24 | 0) & 3]; c.globalAlpha = .4 - st.sat * .2; c.imageSmoothingEnabled = false; c.drawImage(g, -((t * 97) % 20), -((t * 53) % 12), LW + 24, LH + 14); c.globalAlpha = 1;
    if (hash((t * 24) | 0) < .12) { const x = hash((t * 24 | 0) + 7) * LW; K.rect(x, 0, .5, LH, 'rgba(255,255,255,.12)'); }
    c.fillStyle = `rgba(0,0,0,${(hash((t * 24) | 0) * .05).toFixed(3)})`; c.fillRect(0, 0, LW, LH); }

  // a storefront facade (generic): stone, windows above (some lit), a shop below with its sign and the empty hooks (or the lights, at the end)
  function facade(x, w, C, b) { const top = b[3] || 52, col = C[b[4] || 'stone'], name = b[5];
    c.fillStyle = col; c.fillRect(x, top, w, FY - 10 - top); c.fillStyle = C.stoneL; c.fillRect(x - 2, top - 4, w + 4, 5); c.fillStyle = C.snow; c.fillRect(x - 2, top - 6, w + 4, 2.2);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, top + 1, w, 2); for (let yy = top + 10; yy < FY - 70; yy += 7) c.fillRect(x, yy, w, .4);
    for (let wy = top + 12; wy < FY - 72; wy += 30) for (let wx = x + 9; wx < x + w - 16; wx += 22) { const on = hash((wx + st.cam | 0) * 3 + wy) < .22;
      c.fillStyle = C.stoneL; c.fillRect(wx - 2, wy - 2, 16, 3); c.fillRect(wx - 1.5, wy + 19, 15, 2); c.fillStyle = on ? C.lit : C.glass; c.fillRect(wx, wy, 12, 18);
      if (on) { glow(wx + 6, wy + 9, 14, .35, st.sat < .5 ? 1 : 0); } c.fillStyle = C.dark; c.fillRect(wx + 5.5, wy, 1, 18); c.fillRect(wx, wy + 7, 12, 1); c.fillStyle = C.snow; c.fillRect(wx - 1.5, wy + 18.4, 15, 1.2); }
    // the shop: fascia, window, door
    const sy = FY - 66; c.fillStyle = C[b[6] || 'green']; c.fillRect(x + 4, sy, w - 8, 14); c.fillStyle = C.snow; c.fillRect(x + 4, sy - 1.5, w - 8, 1.6);
    if (name) { c.save(); c.beginPath(); c.rect(x + 4, sy, w - 8, 14); c.clip(); K.serif(name, x + w / 2, sy + 10.5, 9, st.sat > .3 ? C.gold : C.apron, 1); c.restore(); }
    c.fillStyle = C.dark; c.fillRect(x + 8, sy + 18, w - 40, 46); c.fillStyle = C.glass; c.fillRect(x + 10, sy + 20, w - 44, 42); c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(x + 14, sy + 60); c.lineTo(x + 30, sy + 20); c.lineTo(x + 38, sy + 20); c.lineTo(x + 22, sy + 60); c.fill();
    c.fillStyle = C.wood; c.fillRect(x + w - 28, sy + 16, 20, 50); c.fillStyle = C.dark; c.fillRect(x + w - 26, sy + 18, 16, 46); K.disc(x + w - 13, sy + 42, .9, C.gold);
    strand(x + 4, x + w - 4, sy - 3, C); }
  // the hooks along a fascia: empty (a slack dark wire) until the ending lights them, from east to west
  function strand(x0, x1, y, C) { const n = Math.max(3, ((x1 - x0) / 9) | 0), on = st.lit > 0 ? clamp((st.lit * (WX + 200) - (WX - (x0 + st.cam))) / 120, 0, 1) : 0;
    c.strokeStyle = 'rgba(20,20,24,.9)'; c.lineWidth = .5; c.beginPath(); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), yy = y + Math.sin(i / n * Math.PI) * 3 + (on ? 0 : Math.sin(i * 1.7) * .8); i ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke();
    const LC = ['#ff3a3a', '#3aff7a', '#ffd23a', '#4a8aff', '#ff7a2a'];
    for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), yy = y + Math.sin(i / n * Math.PI) * 3 + 1.6; if (on > i / n * .7) { const col = LC[i % 5], tw = .8 + .2 * Math.sin(K.t * 3 + i);
        c.globalAlpha = .5 * tw; K.disc(x, yy, 3.4, col); c.globalAlpha = 1; K.disc(x, yy, 1.2, col); K.disc(x - .3, yy - .4, .4, '#fff'); } else K.disc(x, yy - 1, .6, '#2a2a30'); } c.globalAlpha = 1; }
  function douane(x, w, C) { const top = 58; c.fillStyle = C.stoneL; c.fillRect(x, top, w, FY - 10 - top); c.fillStyle = C.stone; for (let i = 0; i < 5; i++) c.fillRect(x + 12 + i * (w - 30) / 4, top + 22, 7, FY - 10 - top - 22);
    c.fillStyle = C.stoneL; c.beginPath(); c.moveTo(x - 4, top + 2); c.lineTo(x + w / 2, top - 26); c.lineTo(x + w + 4, top + 2); c.fill(); c.fillStyle = C.snow; c.beginPath(); c.moveTo(x - 5, top + 1); c.lineTo(x + w / 2, top - 28); c.lineTo(x + w + 5, top + 1); c.lineTo(x + w / 2, top - 25); c.fill();
    c.fillStyle = C.stone2; c.fillRect(x - 2, top + 2, w + 4, 6); K.caps('DOUANE', x + w / 2, top + 17, 6, C.dark, 1, 4);
    for (let i = 0; i < 4; i++) { const wx = x + 22 + i * (w - 30) / 4; c.fillStyle = C.glass; c.fillRect(wx, top + 34, 14, 28); c.beginPath(); c.arc(wx + 7, top + 34, 7, Math.PI, TAU); c.fill(); c.fillRect(wx, FY - 64, 14, 36); c.beginPath(); c.arc(wx + 7, FY - 64, 7, Math.PI, TAU); c.fill(); c.fillStyle = C.snow; c.fillRect(wx - 1, top + 62, 16, 1.4); }
    c.fillStyle = C.stone2; c.fillRect(x - 4, FY - 16, w + 8, 6); }
  function market(x, w, C) { const top = 70; c.fillStyle = C.stoneL; c.fillRect(x, top, w, FY - 10 - top); c.fillStyle = C.snow; c.fillRect(x - 2, top - 3, w + 4, 2.6);
    for (let wx = x + 10; wx < x + w - 10; wx += 18) { c.fillStyle = C.glass; c.fillRect(wx, top + 12, 10, 26); c.fillRect(wx, top + 50, 10, 34); c.fillStyle = C.snow; c.fillRect(wx - 1, top + 38, 12, 1.2); }
    // the portico: six columns and a pediment
    const px = x + w / 2 - 44; c.fillStyle = C.dark; c.fillRect(px, top + 18, 88, FY - 10 - top - 18); c.fillStyle = C.stoneL; for (let i = 0; i < 6; i++) { c.fillRect(px + 4 + i * 16, top + 22, 7, FY - 10 - top - 22); c.fillRect(px + 2 + i * 16, top + 20, 11, 3); }
    c.beginPath(); c.moveTo(px - 4, top + 20); c.lineTo(px + 44, top - 2); c.lineTo(px + 92, top + 20); c.fill(); c.fillStyle = C.snow; c.beginPath(); c.moveTo(px - 5, top + 19); c.lineTo(px + 44, top - 4); c.lineTo(px + 93, top + 19); c.lineTo(px + 44, top - 1); c.fill();
    // the drum and the silver dome, the lantern
    const dx = x + w / 2; c.fillStyle = C.stone; c.fillRect(dx - 26, top - 30, 52, 30); for (let i = 0; i < 5; i++) { c.fillStyle = C.glass; c.fillRect(dx - 22 + i * 10, top - 25, 5, 18); }
    const g = c.createLinearGradient(dx - 30, 0, dx + 30, 0); g.addColorStop(0, C.stone2); g.addColorStop(.35, C.dome); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, C.far); c.fillStyle = g; c.beginPath(); c.ellipse(dx, top - 30, 30, 34, 0, Math.PI, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(dx, top - 30, Math.abs(i) * 7 + .1, 34, 0, Math.PI, TAU); c.stroke(); }
    c.fillStyle = C.dome; c.fillRect(dx - 4, top - 74, 8, 10); c.beginPath(); c.arc(dx, top - 74, 4, Math.PI, TAU); c.fill(); K.rect(dx - .5, top - 84, 1, 7, C.dome); glow(dx + 6, top - 50, 22, .18, 1);
    K.caps('MARCHÉ BONSECOURS', dx, top + 30, 4, C.stoneL, 1, 2); strand(x + 4, px - 6, top + 3, C); strand(px + 94, x + w - 4, top + 3, C); strand(dx - 26, dx + 26, top - 31, C); }
  function bistro(x, w, C, b) { facade(x, w, C, b); const sy = FY - 66; c.fillStyle = C.lit; c.fillRect(x + 10, sy + 20, w - 44, 42); glow(x + w / 2 - 12, sy + 40, 40, .5, st.sat < .5 ? 1 : 0);
    c.fillStyle = 'rgba(0,0,0,.6)'; for (let i = 0; i < 3; i++) { const px = x + 18 + i * 20; c.beginPath(); c.arc(px, sy + 44, 4, 0, TAU); c.fill(); c.fillRect(px - 5, sy + 48, 10, 14); } c.fillRect(x + 12, sy + 50, w - 48, 2);
    c.fillStyle = C[b[6]]; c.beginPath(); c.moveTo(x + 4, sy + 14); c.lineTo(x + w - 4, sy + 14); c.lineTo(x + w + 2, sy + 24); c.lineTo(x - 2, sy + 24); c.fill(); c.fillStyle = C.snow; c.fillRect(x - 2, sy + 12.5, w + 4, 2);
    c.fillStyle = C.dark; c.fillRect(x + w - 6, FY - 26, 14, 18); K.caps('SOUPE', x + w + 1, FY - 19, 3.4, C.snow, 1, 1); }
  function boutique(x, w, C, b) { facade(x, w, C, b); const sy = FY - 66; for (let i = 0; i < 5; i++) { const tx = x + 16 + i * 14; c.fillStyle = C.stone2; c.fillRect(tx, sy + 48, 9, 12); K.disc(tx + 4.5, sy + 46, 4, C.stoneL); }/* toys in the dark window */ }
  function shelter(C, t) { const x = 1430 - st.cam, w = 130; if (x > LW + 10 || x + w < -10) return; c.fillStyle = C.brick; c.fillRect(x, 64, w, FY - 74); c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 68; y < FY - 10; y += 4) c.fillRect(x, y, w, .5);
    c.fillStyle = C.snow; c.fillRect(x - 2, 60, w + 4, 3); K.caps('REFUGE', x + w / 2, 80, 6, C.snow, 1, 4);
    const wx = x + 30, wy = 96, ww = 60, wh = 46, on = st.lit > 0; c.fillStyle = C.dark; c.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
    if (!on) { c.fillStyle = C.coat2; c.fillRect(wx, wy, ww, wh); c.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 6; i++) c.fillRect(wx + i * 10 + 4, wy, 1.5, wh); K.rect(wx + ww * .5 - .5, wy + 4, 1.2, wh - 8, REDG + (.35 + .25 * Math.sin(t * 2)) + ')'); glow(wx + ww / 2, wy + wh / 2, 10, .12); }
    else { c.fillStyle = '#2a1a14'; c.fillRect(wx, wy, ww, wh); glow(wx + ww / 2, wy + wh / 2, 50, .9); c.fillStyle = 'rgba(255,200,120,.5)'; c.fillRect(wx, wy, ww, wh);
      for (let i = 0; i < 3; i++) { const kx = wx + 12 + i * 18, kh = 10 + i % 2 * 4; c.fillStyle = 'rgba(30,18,12,.8)'; c.beginPath(); c.arc(kx, wy + wh - kh - 5, 4, 0, TAU); c.fill(); c.fillRect(kx - 4, wy + wh - kh - 2, 8, kh + 2); }
      c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) K.disc(wx + 8 + i * 15, wy + 8 + (i & 1) * 5, 1.6, '#fff');
      const LC = ['#ff3a3a', '#3aff7a', '#ffd23a', '#4a8aff', '#ff7a2a']; for (let i = 0; i <= 12; i++) { const bx = wx + i * 5, by = wy + 3 + Math.sin(i / 12 * Math.PI) * 5; c.globalAlpha = .5; K.disc(bx, by, 3, LC[i % 5]); c.globalAlpha = 1; K.disc(bx, by, 1.1, LC[i % 5]); } }
    c.fillStyle = C.wood; c.fillRect(x + w - 30, FY - 52, 20, 42); c.fillStyle = C.snow; c.fillRect(x - 4, FY - 14, w + 8, 4); }
  function lamp(x, C) { K.rect(x - 1, FY - 76, 2, 70, C.dark); K.rect(x - 3, FY - 12, 6, 4, C.dark); K.rect(x - 4, FY - 86, 8, 2, C.dark); c.fillStyle = C.lit; c.fillRect(x - 3, FY - 84, 6, 7); K.rect(x - 4, FY - 77, 8, 1.5, C.dark); K.rect(x - 1, FY - 91, 2, 5, C.dark);
    K.rect(x - 4.5, FY - 88, 9, 1.4, C.snow); glow(x, FY - 80, 26, .55, st.sat < .5 ? 1 : 0); c.fillStyle = 'rgba(255,250,235,.05)'; c.beginPath(); c.moveTo(x - 3, FY - 78); c.lineTo(x + 3, FY - 78); c.lineTo(x + 40, FY + 4); c.lineTo(x - 40, FY + 4); c.fill(); }
  const BLD = [[0, 170, douane], [176, 126, bistro, 54, 'stone', 'Bistro Saint-Paul', 'awning'], [308, 186, boutique, 46, 'stone2', 'Boutique de Noël', 'green'], [500, 120, facade, 60, 'brick', 'Galerie', 'awning2'],
    [626, 30, () => {}], [662, 140, facade, 50, 'stone', 'Chocolats', 'awning'], [808, 116, facade, 58, 'stone2', 'Antiquités', 'green'], [930, 150, facade, 56, 'brick', 'Calèches', 'awning2'], [1086, 340, market]];

  // ---------------------------------------------------------------- the people (and Miko), in shapes
  function mikoDraw(x, y, C) { const s = 1.35, fl = st.flip, sn = (st.sniff > 1.2 || st.mode === 'card') ? 1 : 0; c.save(); c.translate(x, y); c.scale(fl ? -s : s, s); const l = Math.sin(st.ph) * 3 * (Math.abs(st.v) > 5 ? 1 : 0);
    c.fillStyle = C.furD; for (const [lx, o] of [[-7, l], [-3, -l], [5, -l], [9, l]]) c.fillRect(lx + o * .3, -6, 2.4, 6);
    c.fillStyle = C.fur; c.beginPath(); c.ellipse(1, -10, 11, 5.5, 0, 0, TAU); c.fill(); c.fillStyle = C.navy; c.beginPath(); c.ellipse(1, -10.5, 6.5, 5.6, 0, 0, TAU); c.fill();
    c.strokeStyle = C.fur; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, -11); c.quadraticCurveTo(-15, -16 + l * .5 + Math.sin(K.t * 8) * 1.5, -13, -19); c.stroke();
    c.translate(0, sn * 5); c.rotate(sn * .25); c.fillStyle = C.fur; c.beginPath(); c.ellipse(12, -16, 5.5, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(17, -14.5, 3.6, 2.6, 0, 0, TAU); c.fillStyle = C.muzzle; c.fill();
    c.fillStyle = C.ink; c.beginPath(); c.arc(20.3, -15, 1, 0, TAU); c.fill(); c.beginPath(); c.arc(14, -17.5, .8, 0, TAU); c.fill(); c.fillStyle = C.furD; c.beginPath(); c.ellipse(9, -15, 1.8, 3.6, .3, 0, TAU); c.fill();
    c.fillStyle = RED; c.beginPath(); c.ellipse(12, -20, 5, 3.2, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#f4efe6'; c.fillRect(7, -20.2, 10, 1.4); c.beginPath(); c.arc(11, -24, 1.6, 0, TAU); c.fill(); c.restore();
    if (st.sniff > 0 && K.blink(6)) { K.caps('SNF', x + (fl ? -26 : 26), y - 24, 4, REDG + '.8)', 1, 1); } }
  function person(x, C, o) { const y = FY; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y + 1, 12, 2.2, 0, 0, TAU); c.fill();
    c.fillStyle = C.dark; c.fillRect(x - 6, y - 14, 4, 14); c.fillRect(x + 2, y - 14, 4, 14); c.fillStyle = C[o.coat]; c.beginPath(); c.moveTo(x - 11, y - 10); c.lineTo(x - 8, y - 42); c.lineTo(x + 8, y - 42); c.lineTo(x + 11, y - 10); c.fill();
    c.fillStyle = C.skin; c.beginPath(); c.arc(x, y - 48, 6, 0, TAU); c.fill(); }
  function dufresne(x, C, t) { if (x < -40 || x > LW + 40) return; const y = FY; person(x, C, { coat: 'coat' }); c.fillStyle = C.apron; c.fillRect(x - 7, y - 36, 14, 26);
    c.fillStyle = C.coat; c.fillRect(x - 10, y - 34, 20, 4);/* arms crossed */ c.fillStyle = C.stoneL; c.beginPath(); c.arc(x, y - 52, 6, Math.PI, TAU); c.fill(); c.fillStyle = C.skin; c.beginPath(); c.arc(x, y - 52, 5.2, Math.PI * 1.15, Math.PI * 1.85); c.fill();
    c.strokeStyle = C.ink; c.lineWidth = .6; c.beginPath(); c.arc(x + 2, y - 48, 1.8, 0, TAU); c.moveTo(x + 6.8, y - 48); c.arc(x + 5, y - 48, 1.8, 0, TAU); c.stroke(); if (((t * .7) % 3) < .15) glow(x + 3, y - 49, 5, .8, 1);
    c.fillStyle = C.ink; c.fillRect(x + 1, y - 44.5, 4, .8); }
  function mireille(x, C, t) { if (x < -50 || x > LW + 50) return; const y = FY; person(x, C, { coat: 'coat2' }); c.fillStyle = C.stoneL; c.fillRect(x - 8, y - 42, 16, 5);/* scarf */
    c.fillStyle = C.ink; c.beginPath(); c.ellipse(x - 1, y - 54, 7, 2.6, -.1, 0, TAU); c.fill(); c.fillRect(x - 6, y - 52, 3, 9);/* beret, hair */
    const bw = Math.sin(t * 4.4) * 7; c.fillStyle = C.wood; c.beginPath(); c.ellipse(x + 8, y - 40, 7, 3, -.5, 0, TAU); c.fill(); K.rect(x + 13, y - 46, 8, 1, C.ink);/* fiddle, its neck */
    c.strokeStyle = C.apron; c.lineWidth = .5; c.beginPath(); c.moveTo(x + 2 + bw, y - 30); c.lineTo(x + 18 + bw, y - 44); c.stroke(); K.disc(x + 2 + bw, y - 30, 1.6, RED);/* the bow hand, its red glove */
    c.fillStyle = C.wood; c.fillRect(x - 30, y - 4, 18, 5); c.fillStyle = C.green; c.fillRect(x - 29, y - 3.5, 16, 3); for (let i = 0; i < 4; i++) K.disc(x - 26 + i * 3.5, y - 2.5, .8, C.gold);
    // Pépin, her little dog
    const px = x - 40, wag = Math.sin(t * 9) * 2; c.fillStyle = C.stone2; c.beginPath(); c.ellipse(px, y - 6, 6, 3.5, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(px + 6, y - 10, 3.2, 0, TAU); c.fill(); c.fillRect(px - 5, y - 4, 1.6, 4); c.fillRect(px + 3, y - 4, 1.6, 4);
    c.strokeStyle = C.stone2; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px - 6, y - 7); c.lineTo(px - 9, y - 11 + wag); c.stroke(); K.disc(px + 8.6, y - 10, .7, C.ink); c.fillStyle = C.furD; c.beginPath(); c.ellipse(px + 4.6, y - 11, 1.2, 2.4, .4, 0, TAU); c.fill(); }
  function gaston(x, C, t) { if (x < -120 || x > LW + 120) return; const y = FY, bob = Math.sin(t * 1.3) * 1;
    // the carriage
    c.fillStyle = C.ink; c.beginPath(); c.moveTo(x - 46, y - 24); c.lineTo(x - 8, y - 24); c.lineTo(x - 4, y - 40); c.lineTo(x - 50, y - 46); c.fill(); c.fillStyle = C.coat; c.fillRect(x - 44, y - 44, 30, 6);
    for (const [wx, r] of [[-38, 13], [-6, 9]]) { c.strokeStyle = C.wood; c.lineWidth = 1.6; c.beginPath(); c.arc(x + wx, y - r, r, 0, TAU); c.stroke(); c.lineWidth = .5; for (let k = 0; k < 8; k++) { const a = k * .785 + t * 0; c.beginPath(); c.moveTo(x + wx, y - r); c.lineTo(x + wx + Math.cos(a) * r, y - r + Math.sin(a) * r); c.stroke(); } }
    K.rect(x - 3, y - 44, 2, 8, C.dark); c.fillStyle = C.lit; c.fillRect(x - 4, y - 50, 4, 5); glow(x - 2, y - 48, 12, .5, st.sat < .5 ? 1 : 0);
    // Gaston, his top hat and cape, the reins
    c.fillStyle = C.coat; c.beginPath(); c.moveTo(x - 30, y - 44); c.lineTo(x - 26, y - 64); c.lineTo(x - 14, y - 64); c.lineTo(x - 10, y - 44); c.fill(); c.fillStyle = C.skin; c.beginPath(); c.arc(x - 20, y - 69, 5, 0, TAU); c.fill();
    c.fillStyle = C.ink; c.fillRect(x - 25.5, y - 74, 11, 2); c.fillRect(x - 23.5, y - 84, 7, 10); c.fillStyle = C.stoneL; c.fillRect(x - 23, y - 76, 6, 1.2); c.fillStyle = C.snow; c.fillRect(x - 23.5, y - 85, 7, 1.4);
    c.strokeStyle = C.dark; c.lineWidth = .5; c.beginPath(); c.moveTo(x - 14, y - 56); c.quadraticCurveTo(x + 10, y - 44, x + 40, y - 52 + bob); c.stroke();
    // Bijou
    const hx = x + 14; c.fillStyle = C.horse; c.beginPath(); c.ellipse(hx + 18, y - 34, 18, 9, 0, 0, TAU); c.fill(); const lg = Math.sin(t * .8) * 1.5;
    for (const lx of [4, 9, 26, 31]) c.fillRect(hx + lx, y - 28, 3, 28 + (lx > 20 ? lg : 0) - (lx > 20 ? lg : 0)); c.fillStyle = C.ink; for (const lx of [4, 9, 26, 31]) c.fillRect(hx + lx - .3, y - 3, 3.6, 3);
    c.fillStyle = C.horse; c.beginPath(); c.moveTo(hx + 30, y - 38); c.lineTo(hx + 38, y - 56 + bob); c.lineTo(hx + 44, y - 54 + bob); c.lineTo(hx + 37, y - 34); c.fill(); c.beginPath(); c.ellipse(hx + 44, y - 53 + bob, 7, 3.6, .5, 0, TAU); c.fill();
    c.fillStyle = C.ink; c.beginPath(); c.moveTo(hx + 31, y - 40); c.lineTo(hx + 37, y - 57 + bob); c.lineTo(hx + 35, y - 56 + bob); c.lineTo(hx + 29, y - 40); c.fill(); K.disc(hx + 45, y - 55 + bob, .7, C.ink);
    c.fillStyle = C.navy; c.fillRect(hx + 6, y - 42, 22, 12); c.fillStyle = C.gold; for (let i = 0; i < 4; i++) K.disc(hx + 9 + i * 6, y - 30, .9, C.gold);/* blanket, bells */
    c.strokeStyle = C.ink; c.lineWidth = 1.4; c.beginPath(); c.moveTo(hx + 1, y - 36); c.quadraticCurveTo(hx - 5, y - 30, hx - 3, y - 20 + Math.sin(t * 2) * 2); c.stroke();
    const br = (t * .5) % 1; c.globalAlpha = (1 - br) * .3; K.disc(hx + 52 + br * 10, y - 52 - br * 6, 2 + br * 5, '#fff'); c.globalAlpha = 1; }

  // ---------------------------------------------------------------- words on screen
  const SF = (sz, w = 400) => `italic ${w} ${sz}px Fraunces, Georgia, serif`;
  function wrap(s, size, maxW) { const key = size + '|' + maxW + '|' + s; let r = wrapC.get(key); if (r) return r; c.font = SF(size); if (c.letterSpacing !== undefined) c.letterSpacing = '0px'; const words = s.split(' '); r = []; let cur = '';
    for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (c.measureText(tst).width > maxW && cur) { r.push(cur); cur = w; } else cur = tst; } if (cur) r.push(cur); wrapC.set(key, r); return r; }
  function typed(s, x, y, size, maxW, col, chars, al = 0) { const L = wrap(s, size, maxW); let n = chars; for (let i = 0; i < L.length; i++) { if (n <= 0) break; const ln = L[i].slice(0, n); n -= L[i].length + 1; K.serif(ln, x, y + i * size * 1.3, size, col, al); } return L.length; }
  function box(x, y, w, h) { c.fillStyle = 'rgba(6,6,10,.86)'; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.strokeStyle = 'rgba(243,234,216,.22)'; c.lineWidth = .5; c.stroke(); }
  function ui() { film(); const ch = (st.nt * 50) | 0;
    if (st.mode !== 'intro' && st.mode !== 'reveal' && st.mode !== 'end') { c.fillStyle = 'rgba(4,4,8,.55)'; c.fillRect(0, 0, LW, 15); K.caps('CLUES', 8, 10.5, 5.5, 'rgba(243,234,216,.6)', 0, 2);
      for (let i = 0; i < 3; i++) K.rect(40 + i * 8, 5.5, 5, 5, i < st.found.length ? RED : 'rgba(243,234,216,.18)'); K.caps('RUE SAINT-PAUL', LW / 2, 10.5, 5.5, 'rgba(243,234,216,.8)', 1, 3);
      for (let i = 0; i < 3; i++) K.heart(LW - 16 - i * 11, 4, i < st.lives ? RED : 'rgba(241,240,236,.18)'); }
    // narration (intro and ending): a band at the top, typed
    if ((st.mode === 'intro' || st.mode === 'reveal' || st.mode === 'end') && st.narr.length) { box(30, 12, LW - 60, 38); typed(st.narr[0], LW / 2, 26, 9.5, LW - 90, '#f3ead8', ch, 1); if (st.mode === 'intro' && ch > st.narr[0].length) K.caps('SPACE', LW - 40, 46, 4.5, 'rgba(243,234,216,.5)', 2, 2); }
    if (st.mode === 'walk' && st.ambT > 0) { c.globalAlpha = clamp(st.ambT, 0, 1); typed(st.amb, LW / 2, 32, 8.5, LW - 80, 'rgba(243,234,216,.85)', 999, 1); c.globalAlpha = 1; }
    // a clue, close up
    if (st.mode === 'card' && st.card) { const cl = st.card; c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, LW, LH); box(92, 46, 200, 118); clueArt(cl.id, 192, 88); K.serif(cl.name, 192, 128, 13, '#f3ead8', 1); typed(cl.line, 192, 142, 7.5, 180, 'rgba(243,234,216,.75)', 999, 1);
      K.caps(st.found.length + ' / 3', 192, 157, 4.8, RED, 1, 2); }
    // talking: the name, the line (typed), or the choices
    if (st.mode === 'talk' && st.talk) { const T = st.talk, p = T.p; box(20, 124, LW - 40, 88); portrait(p, 52, 204);
      if (T.lines.length) { const [who, s] = T.lines[0], nar = s[0] === '~', txt = nar ? s.slice(1) : s; if (!nar) { K.caps(p.role, 92, 139, 4.6, 'rgba(232,182,100,.8)', 0, 2); K.serif(who, 92, 152, 11, '#f3ead8', 0); }
        typed(nar ? txt : '“' + txt + '”', 92, nar ? 152 : 170, nar ? 9 : 9, LW - 130, nar ? 'rgba(243,234,216,.7)' : '#f3ead8', ch, 0); if (ch > txt.length) K.caps('SPACE', LW - 30, 202, 4.5, 'rgba(243,234,216,.5)', 2, 2); }
      else { K.caps(p.role, 92, 139, 4.6, 'rgba(232,182,100,.8)', 0, 2); K.serif(p.name, 92, 152, 11, '#f3ead8', 0); const C2 = choices(p); C2.forEach((o, i) => { const y = 165 + i * 9, sel = i === T.sel;
          if (sel) K.rect(88, y - 6.8, LW - 130, 9, 'rgba(243,234,216,.08)'); K.txt((sel ? '> ' : '  ') + o.s, 92, y, 7, o.acc ? RED : sel ? '#f3ead8' : o.done ? 'rgba(243,234,216,.35)' : 'rgba(243,234,216,.7)', 0, sel ? 600 : 400); }); } }
    if (st.mode === 'end' && st.title === 'Case cold' && st.end > 0) { c.globalAlpha = .6; K.rect(0, 0, LW, LH, '#000'); c.globalAlpha = 1; } }
  function portrait(p, x, y) { c.save(); c.beginPath(); c.roundRect(x - 26, y - 70, 52, 64, 5); c.clip(); c.fillStyle = '#16161c'; c.fillRect(x - 26, y - 70, 52, 64); glow(x, y - 50, 40, .25, 1);
    c.translate(x, y + (p.id === 'gaston' ? 64 : 26)); c.scale(1.5, 1.5); c.translate(-x, -FY); const C = pal(); if (p.id === 'dufresne') dufresne(x, C, K.t); else if (p.id === 'mireille') mireille(x, C, K.t); else gaston(x + 20, C, K.t); c.restore(); }
  function clueArt(id, x, y) { c.save(); c.translate(x, y); glow(0, 0, 34, .3, 1);
    if (id === 'glove') { c.fillStyle = RED; c.beginPath(); c.roundRect(-12, -6, 20, 16, 4); c.fill(); for (let i = 0; i < 4; i++) c.fillRect(-11 + i * 5, -12, 4, 7); c.fillRect(6, 0, 8, 4); c.fillStyle = '#e8d8c0'; for (let i = 0; i < 4; i++) c.fillRect(-11 + i * 5, -15, 4, 3);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .5; for (let k = -4; k < 10; k += 2) { c.beginPath(); c.moveTo(-12, k); c.lineTo(8, k); c.stroke(); } }
    else if (id === 'bulb') { c.fillStyle = '#f0ece0'; c.beginPath(); c.moveTo(-16, 14); c.lineTo(12, 18); c.lineTo(16, -14); c.lineTo(-12, -16); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = .4; for (let k = -10; k < 14; k += 4) { c.beginPath(); c.moveTo(-14, k); c.lineTo(14, k + 2); c.stroke(); }
      for (let i = 0; i < 6; i++) K.disc(-8 + i * 4, -6 + (i % 3) * 4, .9, '#111'); c.fillStyle = RED; c.beginPath(); c.ellipse(2, -2, 6, 9, .3, 0, TAU); c.fill(); c.fillStyle = '#888'; c.save(); c.rotate(.3); c.fillRect(-2.5, 7, 6, 5); c.restore(); K.disc(0, -6, 1.4, 'rgba(255,255,255,.7)'); }
    else { c.rotate(-.12); c.fillStyle = RED; c.fillRect(-24, -12, 48, 24); c.fillStyle = '#f3ead8'; c.fillRect(-24, -12, 48, 1.2); c.setLineDash([1.5, 1.5]); c.strokeStyle = '#f3ead8'; c.lineWidth = .5; c.beginPath(); c.moveTo(12, -12); c.lineTo(12, 12); c.stroke(); c.setLineDash([]);
      K.caps('BONSECOURS', -6, -3, 4, '#f3ead8', 1, 1); K.caps('RÉVEILLON', -6, 4, 3.6, '#f3ead8', 1, 1); K.caps('1', 18, 2, 7, '#f3ead8', 1, 0); }
    c.restore(); }
  return game; }
