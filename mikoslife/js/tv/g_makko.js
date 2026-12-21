// ============================================================================
//  Makko Snacks (Fanal, flat 2D): an old Flash-style cooking game of dog treats in a red-and-cream kitchen on the Old Port. Dogs come
//  to the pick-up window with an order (a pug, a corgi, a poodle, a shiba, and Miko last, for a birthday cookie for Truffle); each
//  order is made step by step: pick the ingredients on the recipe card, mix (tap SPACE), roll (hold SPACE, let go in the band), choose
//  the cutter and cut on the marks, press the stamp as the ring closes, bake and open the oven in the golden zone, ice the letters
//  on the birthday cookie (hold SPACE on each letter), pack into the red MAKKO'S pouch and hand it over. Speed, neatness and the bake
//  make one to three bones and a tip; five orders make a day, then its summary.
//  Keys only: ARROWS choose, SPACE act (held for roll and icing). Art in g_makko_art.js; sound is K.sfx's synth only.
// ============================================================================
import { makkoArt } from './g_makko_art.js';

export function makko(K) { const { c, LW, LH, clamp, lerp, R, RI } = K; let A = null;
  const REC = {
    pb: { name: 'Peanut butter bones', say: 'peanut butter bones', ing: ['flour', 'oats', 'pb', 'egg'], cut: 'bone', stamp: 'makko', dough: [222, 172, 108], n: 6, r: 14, par: 42, T: 5.6 },
    yum: { name: 'YUM! cookies', say: 'YUM! cookies', ing: ['flour', 'pumpkin', 'honey', 'egg'], cut: 'round', stamp: 'yum', dough: [230, 158, 84], n: 4, r: 15, par: 38, T: 5.2 },
    stripe: { name: 'Striped cookies', say: 'striped cookies', ing: ['oats', 'pb', 'banana'], cut: 'round', stamp: 'fork', dough: [210, 150, 90], n: 6, r: 13, par: 40, T: 5.0 },
    beet: { name: 'Pink beet bones', say: 'pink beet bones', ing: ['flour', 'beet', 'egg', 'honey'], cut: 'bone', stamp: 'makko', dough: [206, 98, 126], n: 5, r: 14, par: 40, T: 5.4 },
    bday: { name: 'Birthday cookie', say: 'A birthday cookie for Truffle', ing: ['flour', 'oats', 'pb', 'egg', 'honey'], cut: 'big', stamp: 'face', dough: [226, 196, 146], n: 1, r: 38, par: 60, T: 6.2, deco: true } };
  const RK = ['pb', 'yum', 'stripe', 'beet', 'bday'];
  const CUTS = ['bone', 'round', 'paw', 'heart', 'big'], SHELF = ['flour', 'oats', 'pb', 'egg', 'pumpkin', 'banana', 'beet', 'honey'];
  const WORD = { pick: 'Pick', mix: 'Mix', roll: 'Roll', cut: 'Cut', press: 'Stamp', bake: 'Bake', deco: 'Ice', pack: 'Pack' };
  const SONG = { bpm: 124, swing: .14, rec: false, vol: .38, lp: 3600, chords: [[48, 60, 64, 67], [45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62], [48, 60, 64, 67], [45, 57, 60, 64], [50, 57, 62, 65], [43, 55, 59, 62]],
    bass: 'x..x..x.x..x..x.', bassV: .1, arp: 'x.x.x.x.x.x.x.x.', arpV: .016, arpType: 'triangle', lead: [0, -1, 1, -1, 2, -1, 1, 2, 3, -1, 2, -1, 1, -1, -1, -1], leadV: .022,
    drums: { k: 'x.....x.x.......', s: '....x.......x...', h: '..x...x...x...x.' } };
  const GOLD0 = .56, GOLD1 = .71, BURN = .82;
  // ---- sound: real recordings (2026-12-21: BigSoundBank CC0, audio/tv/CREDITS.md), the synth while they load or on a copy without them; the rolling pin stays made (no recording)
  const S = () => K.sfx, RV = (a, b) => ({ rate: R(a, b) });
  const P1 = (n, v, fb, o) => S().play(n, Object.assign({ vol: v, fb }, o || {}));
  const SND = { pop: () => P1('makko/pop', .2, () => S().tone(520, .08, 'sine', .07, 0, 1150), RV(.95, 1.1)), ding: () => P1('makko/ding', .2, () => { S().pluck(88, .5, .05, 0, 'sine'); S().pluck(95, .7, .04, .08, 'sine'); }),
    bonk: () => P1('shared/wood', .2, () => S().tone(210, .16, 'square', .05, 0, 110), { rate: .55 }),
    squish: () => P1('makko/squish', .2, () => S().noise(.09, 500 + R(0, 700), .07, 0, 'bandpass', 2.5, 250), { rate: R(.9, 1.12), gap: .09 }), roll: () => S().noise(.16, 260, .06, 0, 'lowpass', .7),
    cut: () => P1('makko/cut', .26, () => { S().tone(1500, .04, 'square', .03, 0, 500); S().noise(.05, 4200, .04, 0, 'highpass'); }, RV(.95, 1.06)),
    thump: () => P1('expo/stamp', .32, () => { S().kick(0, .2); S().noise(.06, 900, .05); }, RV(.92, 1.05)), tick: () => P1('makko/tick', .12, () => S().tone(2400, .015, 'square', .02)),
    open: () => P1('makko/ovenopen', .3, () => { S().noise(.4, 1400, .05, 0, 'bandpass', 1, 300); S().tone(180, .2, 'triangle', .04, 0, 120); }),
    sizzle: () => P1('makko/sizzle', .14, () => S().noise(.3, 5200, .025, 0, 'highpass')), bark: () => P1('shared/bark', .3, () => { S().tone(560, .08, 'square', .07, 0, 320); S().tone(610, .1, 'square', .07, .14, 340); }),
    coin: () => P1('shared/coin', .25, () => S().coin(.05)),
    fan: () => S().chordR('glock', [72, 76, 79, 84], { v: .05, arp: .09, fb: () => [72, 76, 79, 84].forEach((n, i) => S().pluck(n, .22, .05, i * .09, 'triangle')) }),
    sad: () => S().chordR('marimba', [67, 63, 60], { v: .045, arp: .12, fb: () => [67, 63, 60].forEach((n, i) => S().pluck(n, .25, .045, i * .12, 'triangle')) }),
    zip: () => P1('makko/zip', .22, () => S().noise(.25, 3000, .04, 0, 'bandpass', 2, 6000)), pipe: () => P1('makko/pipe', .1, () => S().noise(.06, 1800, .02, 0, 'bandpass', 3), { gap: .5, rate: R(.95, 1.08) }),
    timer: () => P1('makko/timer', .2, () => { for (let i = 0; i < 3; i++) S().tone(1760, .06, 'square', .04, i * .12); }),
    tally: i => S().note('glock', 76 + i * 4, { v: .05, fb: () => S().pluck(76 + i * 4, .25, .05, 0, 'triangle') }) };
  const SREC = ['shared/ui_move', 'makko/pop', 'makko/ding', 'makko/squish', 'makko/cut', 'makko/tick', 'makko/ovenopen', 'makko/sizzle', 'makko/zip', 'makko/pipe', 'makko/timer', 'expo/stamp', 'shared/wood', 'shared/bark', 'shared/coin', 'glock', 'marimba'];

  // ---- state (the pools are made once)
  const st = { ph: 'order', pt: 0, wait: 0, di: 0, score: 0, tips: 0, bones: 0, spDown: false, hold: 0, msg: '', msgT: 0 };
  let day = [], o = null;
  const P = { cur: 0, got: {}, wrong: 0, mix: 0, thick: 1, rolling: false, rollT: 0, rollSnd: 0, chose: false, sel: 0, wrongCut: 0, cx: 0, dir: 1, cuts: [], lift: 0, idx: 0, ring: 0, presses: [], slam: 0,
    u: 0, open: 0, ticked: 0, inGold: false, tau: 0, blobs: 0, blobT: 0, pk: 0, pkT: 0, seal: 0, tie: 0, res: null };
  const SLOT = Array.from({ length: 8 }, () => ({ x: 0, y: 0, row: 0, used: false, tx: 0, ty: 0, rot: 0, stamped: 0, p: 0 }));
  const FLY = Array.from({ length: 8 }, () => ({ on: false, id: '', t: 0, x0: 0, y0: 0 }));
  const SPK = Array.from({ length: 40 }, () => ({ l: 0, L: 1, x: 0, y: 0, r: 0, vy: 0 }));
  const BLOB = Array.from({ length: 48 }, () => ({ on: false, x: 0, y: 0, r: 0 }));
  const LET = []; { const top = 'happy', bot = 'birthday'; for (let i = 0; i < top.length; i++) LET.push({ ch: top[i], a: -2.36 + i * (1.57 / (top.length - 1)), bot: false, t0: 0, t1: 0, ice: 0 });
    for (let i = 0; i < bot.length; i++) LET.push({ ch: bot[i], a: 2.55 - i * (1.95 / (bot.length - 1)), bot: true, t0: 0, t1: 0, ice: 0 });
    let t = .9; for (let i = 0; i < LET.length; i++) { if (i === top.length) t += .5; LET[i].t0 = t; LET[i].t1 = t + .4; t += .64; } }
  const DECO_END = LET[LET.length - 1].t1 + .7, CK = { x: 245, y: 108, r: 62 };

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = RI(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function newDay() { const cs = shuffle(['pug', 'corgi', 'poodle', 'shiba']), rs = shuffle(['pb', 'yum', 'stripe', 'beet']); day = rs.map((r, i) => order(cs[i], r)); day.push(order('miko', 'bday')); st.di = 0; o = day[0]; }
  function order(cust, rk) { const Rc = REC[rk]; return { cust, rk, Rc, t: 0, si: -1, steps: ['pick', 'mix', 'roll', 'cut', 'press', 'bake', ...(Rc.deco ? ['deco'] : []), 'pack'], sc: { pick: 1, roll: 1, cut: 1, press: 1, deco: 1 }, d: 0, res: null }; }
  function sparkle(x, y, n = 6, sp = 30) { for (let k = 0; k < n; k++) for (const s of SPK) if (s.l <= 0) { s.l = s.L = R(.4, .9); s.x = x + R(-sp, sp) * .5; s.y = y + R(-sp, sp) * .5; s.r = R(1.6, 3.6); s.vy = R(-20, -6); break; } }
  function label(s, col = '#fff6ea') { st.msg = s; st.msgT = .9; st.msgC = col; }
  // the slots on the board for this order (rows of three, or one row of four, or the big one)
  function layout() { const Rc = o.Rc, n = Rc.n; for (const s of SLOT) { s.used = false; s.stamped = 0; s.p = 0; s.rot = 0; }
    if (Rc.deco) { Object.assign(SLOT[0], { x: 240, y: 116, row: 0 }); return; }
    if (n === 4) for (let i = 0; i < 4; i++) Object.assign(SLOT[i], { x: 183 + i * 38, y: 116, row: 0 });
    else for (let i = 0; i < n; i++) { const row = i < 3 ? 0 : 1, k = row ? i - 3 : i, m = row ? n - 3 : 3; Object.assign(SLOT[i], { x: 240 + (k - (m - 1) / 2) * 50, y: row ? 140 : 96, row }); } }
  function go(ph) { st.ph = ph; st.pt = 0; st.wait = 0; st.hold = 0;
    if (ph === 'pick') { P.cur = 0; P.got = {}; P.wrong = 0; for (const f of FLY) f.on = false; }
    else if (ph === 'mix') P.mix = 0;
    else if (ph === 'roll') { P.thick = 1; P.rolling = false; P.rollT = 0; }
    else if (ph === 'cut') { P.chose = false; P.sel = 0; P.wrongCut = 0; P.cuts = []; P.lift = 0; layout(); P.cx = 170; P.dir = 1; }
    else if (ph === 'press') { P.idx = 0; P.ring = -.3; P.presses = []; P.slam = 0; }
    else if (ph === 'bake') { P.u = 0; P.open = 0; P.ticked = 0; P.inGold = false; }
    else if (ph === 'deco') { P.tau = 0; P.blobs = 0; P.blobT = 0; for (const l of LET) l.ice = 0; for (const b of BLOB) b.on = false; }
    else if (ph === 'pack') { P.pk = 0; P.pkT = -1; P.seal = 0; P.tie = 0; }
    else if (ph === 'serve') { result(); }
  }
  function next() { o.si++; if (o.si < o.steps.length) go(o.steps[o.si]); else go('serve'); }
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 1;
  const bakeScore = d => d < .4 || d > BURN ? 0 : 1 - clamp((Math.abs(d - (GOLD0 + GOLD1) / 2) - (GOLD1 - GOLD0) / 2) / .12, 0, 1);
  function result() { const Rc = o.Rc, sp = clamp(1 - (o.t - Rc.par) / Rc.par, 0, 1), acc = clamp(mean([o.sc.pick, o.sc.roll, o.sc.cut, o.sc.press, ...(Rc.deco ? [o.sc.deco] : [])]), 0, 1), bk = bakeScore(o.d);
    const q = .25 * sp + .4 * acc + .35 * bk; let bones = q >= .8 ? 3 : q >= .62 ? 2 : 1; if (bk === 0) bones = 1; const tip = [1, 3, 6][bones - 1] + (sp > .75 ? 2 : 0), pts = Math.round(q * 100) + tip * 10;
    o.res = { sp, acc, bk, q, bones, tip, pts }; st.score += pts; st.tips += tip; st.bones += bones; self.score = st.score; if (bones > 1) SND.bark(); else SND.sad(); }

  // ---------------------------------------------------------------- input
  function act() { const ph = st.ph; if (st.wait > 0) return;
    if (ph === 'order') { if (st.pt > .6) { SND.pop(); next(); } return; }
    if (ph === 'serve') { if (st.pt > 1.2) { st.di++; if (st.di < day.length) { o = day[st.di]; go('order'); } else { go('summary'); SND.fan(); } } return; }
    if (ph === 'summary') { if (st.pt > 1.2) { self.overTitle = st.bones >= 13 ? 'Great day' : st.bones >= 9 ? 'Good day' : 'Long day'; K.end(); } return; }
    if (st.pt < .25) return;
    if (ph === 'pick') { const id = SHELF[P.cur], x = 140 + (P.cur % 4) * 44, y = P.cur < 4 ? 50 : 96;
      if (o.Rc.ing.includes(id)) { if (P.got[id]) { label('Got it'); return; } P.got[id] = true; for (const f of FLY) if (!f.on) { f.on = true; f.id = id; f.t = 0; f.x0 = x; f.y0 = y; break; } SND.pop(); sparkle(x, y, 4, 16);
        if (o.Rc.ing.every(i => P.got[i])) { st.wait = .75; o.sc.pick = clamp(1 - P.wrong * .25, 0, 1); label('All in', '#fff2a0'); } }
      else { P.wrong++; SND.bonk(); K.shake = .2; label('Not that', '#ffb0a0'); } return; }
    if (ph === 'mix') { P.mix = Math.min(1, P.mix + .09); SND.squish(); K.burst(245 + R(-20, 20), 112, '#f6e2b4', 3, 40); if (P.mix >= 1) { st.wait = .6; SND.ding(); label('Smooth', '#fff2a0'); } return; }
    if (ph === 'cut') { if (!P.chose) { if (CUTS[P.sel] === o.Rc.cut) { P.chose = true; SND.ding(); const row = SLOT.filter(s => s.row === 0); P.cx = Math.min(...row.map(s => s.x)) - 30; P.dir = 1; }
        else { P.wrongCut++; SND.bonk(); K.shake = .2; label('Not that one', '#ffb0a0'); } return; }
      if (P.lift > 0) return; doCut(); return; }
    if (ph === 'press') { if (P.ring < 0 || P.idx >= o.Rc.n) return; doPress(false); return; }
    if (ph === 'bake') { if (!P.open) openOven(); return; }
    if (ph === 'pack') { if (o.Rc.deco) { if (P.tie === 0) { P.tie = .001; SND.zip(); } return; } if (P.pkT >= 0 || P.pk >= o.Rc.n) return; P.pkT = 0; SND.pop(); return; } }
  function doCut() { const Rc = o.Rc, row = firstRow(), cand = SLOT.slice(0, Rc.n).filter(s => !s.used && s.row === row); let best = cand[0], bd = 1e9; for (const s of cand) { const d = Math.abs(P.cx - s.x); if (d < bd) { bd = d; best = s; } }
    const tol = Rc.deco ? 40 : 22, dx = P.cx - best.x, p = clamp(1 - Math.abs(dx) / tol, 0, 1); best.used = true; best.tx = best.x + clamp(dx, -14, 14); best.ty = best.y; best.rot = Rc.deco ? 0 : clamp(dx / 60, -.25, .25); best.p = p; P.cuts.push(p); P.lift = .22;
    SND.cut(); K.burst(best.tx, best.ty, '#fff6ea', 5, 50); label(p > .85 ? 'Perfect' : p > .5 ? 'Good' : 'Off', p > .85 ? '#fff2a0' : p > .5 ? '#fff6ea' : '#ffb0a0'); if (p > .85) sparkle(best.tx, best.ty, 4, 20);
    if (P.cuts.length >= Rc.n) { st.wait = .7; o.sc.cut = clamp(mean(P.cuts) - P.wrongCut * .2, 0, 1); } else { const r2 = firstRow(); if (r2 !== row) { const rr = SLOT.slice(0, Rc.n).filter(s => s.row === r2); P.cx = Math.min(...rr.map(s => s.x)) - 30; P.dir = 1; } } }
  function firstRow() { for (let i = 0; i < o.Rc.n; i++) if (!SLOT[i].used) return SLOT[i].row; return 0; }
  const ringR = () => { const r = o.Rc.r; return r * 3.2 * (1 - P.ring / 1.25); };
  function doPress(late) { const r = o.Rc.r, s = SLOT[P.idx], p = late ? 0 : clamp(1 - Math.abs(ringR() - r * 1.2) / (r * 1.1), 0, 1); s.stamped = .01; s.p2 = p; P.presses.push(p); P.slam = .25; SND.thump(); K.shake = .08;
    label(late ? 'Late' : p > .85 ? 'Perfect' : p > .5 ? 'Good' : 'Off', p > .85 ? '#fff2a0' : p > .5 ? '#fff6ea' : '#ffb0a0'); if (p > .85) sparkle(s.tx, s.ty, 5, 24);
    P.idx++; P.ring = -.35; if (P.idx >= o.Rc.n) { st.wait = .8; o.sc.press = mean(P.presses); } }
  function openOven() { P.open = .001; o.d = P.u; SND.open(); const b = bakeScore(P.u); label(P.u > BURN ? 'Burnt' : P.u < GOLD0 - .06 ? 'Pale' : P.u > GOLD1 + .03 ? 'Dark' : 'Golden', b > .8 ? '#fff2a0' : '#ffb0a0'); if (b > .8) { SND.ding(); sparkle(245, 116, 10, 60); } else if (P.u > BURN) { SND.sizzle(); K.shake = .25; } st.wait = 1.4; }

  // ---------------------------------------------------------------- step
  function step(dt) { st.pt += dt; st.msgT -= dt; K.sfx.music.play(SONG); const sp = K.H('Space'); if (!sp) st.spDown = false; st.hold = sp ? st.hold + dt : 0;
    for (const s of SPK) if (s.l > 0) { s.l -= dt; s.y += s.vy * dt; }
    const ph = st.ph; if (ph !== 'order' && ph !== 'serve' && ph !== 'summary') o.t += dt;
    if (st.wait > 0) { st.wait -= dt; if (st.wait <= 0) { st.wait = 0; if (ph === 'pack') go('serve'); else next(); return; } }
    for (const f of FLY) if (f.on) { f.t += dt * 2.6; if (f.t >= 1) { f.on = false; K.burst(340, 134, A.ING_COL[f.id], 6, 50); SND.squish(); } }
    if (ph === 'mix' && st.hold > .3 && st.wait === 0 && st.pt > .25) { P.mix = Math.min(1, P.mix + dt * .32); if (Math.random() < dt * 8) SND.squish(); if (P.mix >= 1) { st.wait = .6; SND.ding(); label('Smooth', '#fff2a0'); } }
    if (ph === 'roll' && st.wait === 0) { const rolling = sp && st.pt > .25; if (rolling) { P.thick -= dt * .36; P.rollT += dt; P.rollSnd -= dt; if (P.rollSnd <= 0) { P.rollSnd = .2; SND.roll(); } }
      if ((P.rolling && !rolling && P.thick < .8) || P.thick <= 0) { P.thick = Math.max(0, P.thick); const lo = .27, hi = .41, d = P.thick < lo ? lo - P.thick : P.thick > hi ? P.thick - hi : 0; o.sc.roll = clamp(1 - d / .22, 0, 1);
        label(d === 0 ? 'Just right' : P.thick < lo ? 'Too thin' : 'Too thick', d === 0 ? '#fff2a0' : '#ffb0a0'); if (d === 0) { SND.ding(); sparkle(240, 116, 6, 60); } else SND.bonk(); st.wait = .8; }
      P.rolling = rolling; }
    if (ph === 'cut') { if (P.lift > 0) P.lift -= dt; if (P.chose && st.wait === 0) { const row = firstRow(), rs = SLOT.slice(0, o.Rc.n).filter(s => s.row === row), x0 = Math.min(...rs.map(s => s.x)) - 30, x1 = Math.max(...rs.map(s => s.x)) + 30, v = o.Rc.deco ? 70 : 105;
        P.cx += P.dir * v * dt; if (P.cx > x1) { P.cx = x1; P.dir = -1; } if (P.cx < x0) { P.cx = x0; P.dir = 1; } } }
    if (ph === 'press') { if (P.slam > 0) P.slam -= dt; for (const s of SLOT) if (s.stamped > 0 && s.stamped < 1) s.stamped = Math.min(1, s.stamped + dt * 6);
      if (P.idx < o.Rc.n && st.wait === 0) { P.ring += dt; if (P.ring > 1.25) doPress(true); } }
    if (ph === 'bake') { if (!P.open) { const T = o.Rc.T; P.u += dt / T * (.75 + .55 * P.u); P.ticked -= dt; if (P.ticked <= 0) { P.ticked = .5; SND.tick(); }
        const g = P.u >= GOLD0 && P.u <= GOLD1; if (g && !P.inGold) SND.timer(); P.inGold = g; if (P.u > BURN && Math.random() < dt * 10) K.spark(R(200, 290), R(80, 100), R(-8, 8), R(-30, -14), 'rgba(80,70,70,.7)', 1, -10, 3);
        if (P.u >= 1) { P.u = 1; openOven(); } } else P.open = Math.min(1, P.open + dt * 2.4); }
    if (ph === 'deco' && st.wait === 0) { P.tau += dt; const pos = bagPos(P.tau), on = sp && st.pt > .2; let inL = null; for (const l of LET) if (P.tau >= l.t0 && P.tau <= l.t1) inL = l;
      if (on) { if (inL) { inL.ice = Math.min(1, inL.ice + dt / (inL.t1 - inL.t0) * 1.15); if (Math.random() < dt * 9) SND.pipe(); if (Math.random() < dt * 12) sparkle(pos.x, pos.y, 1, 6); }
        else if (P.tau > LET[0].t0 - .1) { P.blobT -= dt; if (P.blobT <= 0) { P.blobT = .08; P.blobs++; for (const b of BLOB) if (!b.on) { b.on = true; b.x = pos.x + R(-1.5, 1.5); b.y = pos.y + R(-1.5, 1.5); b.r = R(1.6, 2.6); break; } } } }
      if (P.tau >= DECO_END) { const iced = mean(LET.map(l => l.ice > .7 ? 1 : l.ice / .7)); o.sc.deco = clamp(iced - P.blobs * .025, 0, 1); label(o.sc.deco > .85 ? 'Lovely' : o.sc.deco > .5 ? 'Nice' : 'Messy', o.sc.deco > .85 ? '#fff2a0' : '#fff6ea'); if (o.sc.deco > .85) { SND.fan(); sparkle(CK.x, CK.y, 14, 110); } else SND.ding(); st.wait = .9; } }
    if (ph === 'pack' && st.wait === 0) { if (o.Rc.deco) { if (P.tie > 0) { P.tie = Math.min(1, P.tie + dt * 1.3); if (P.tie >= 1) { SND.ding(); sparkle(222, 150, 10, 60); st.wait = .9; } } }
      else { if (P.pkT >= 0) { P.pkT += dt * 3; if (P.pkT >= 1) { P.pkT = -1; P.pk++; SND.squish(); K.burst(318, 118, '#fff6ea', 4, 40); if (P.pk >= o.Rc.n) { P.seal = .001; SND.zip(); } } } if (P.seal > 0) { P.seal = Math.min(1, P.seal + dt * 2); if (P.seal >= 1) { sparkle(318, 100, 10, 50); SND.ding(); st.wait = .6; } } } }
    if (ph === 'serve') { for (let i = 0; i < 3; i++) { const t0 = .8 + i * .28; if (i < o.res.bones && st.pt >= t0 && st.pt - dt < t0) { SND.tally(i); sparkle(190 + i * 30, 92, 4, 16); } } if (st.pt >= 1.8 && st.pt - dt < 1.8) SND.coin(); } }
  // the piping bag's place on the cookie at time tau: along the arcs, from letter to letter
  const BP = { x: 0, y: 0 };
  function letPos(l) { const rr = CK.r * .76; return [CK.x + Math.cos(l.a) * rr, CK.y + Math.sin(l.a) * rr]; }
  function bagPos(tau) { const L = LET; if (tau <= L[0].t0) { const [x, y] = letPos(L[0]), k = clamp(tau / L[0].t0, 0, 1); BP.x = lerp(x - 40, x, k); BP.y = lerp(y - 30, y, k); return BP; }
    for (let i = 0; i < L.length; i++) { const l = L[i]; if (tau <= l.t1) { const [x, y] = letPos(l); BP.x = x; BP.y = y; const k = (tau - l.t0) / (l.t1 - l.t0); BP.x += (k - .5) * 5; return BP; }
      const n = L[i + 1]; if (n && tau < n.t0) { const [x0, y0] = letPos(l), [x1, y1] = letPos(n), k = (tau - l.t1) / (n.t0 - l.t1); BP.x = lerp(x0, x1, k); BP.y = lerp(y0, y1, k) - Math.sin(k * Math.PI) * (n.bot !== l.bot ? 0 : 4); return BP; } }
    const [x, y] = letPos(L[L.length - 1]); BP.x = x + (tau - L[L.length - 1].t1) * 50; BP.y = y; return BP; }

  // ---------------------------------------------------------------- draw
  const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), back = k => { k = clamp(k, 0, 1); const s = 1.7; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
  function draw() { const t = K.t; c.imageSmoothingEnabled = true; c.drawImage(A.kitchen(), 0, 0, LW, LH); const ph = st.ph;
    drawCustomer(t); if (ph !== 'summary') card();
    if (ph === 'order') drawOrder(t); else if (ph === 'pick') drawPick(t); else if (ph === 'mix') drawMix(t); else if (ph === 'roll') drawRoll(t); else if (ph === 'cut') drawCut(t);
    else if (ph === 'press') drawPress(t); else if (ph === 'bake') drawBake(t); else if (ph === 'deco') drawDeco(t); else if (ph === 'pack') drawPack(t); else if (ph === 'serve') drawServe(t); else if (ph === 'summary') drawSummary(t);
    for (const s of SPK) if (s.l > 0) { const k = s.l / s.L; c.globalAlpha = Math.min(1, k * 2); A.star4(s.x, s.y, s.r * (.4 + Math.sin(k * Math.PI) * .8)); } c.globalAlpha = 1;
    K.drawParts(); hud(t); hints();
    if (st.msgT > 0 && ph !== 'serve' && ph !== 'summary') { const k = 1 - st.msgT / .9, s = back(k * 4) * (1 + k * .08); c.save(); c.globalAlpha = clamp(st.msgT * 3, 0, 1); c.translate(245, 186 - k * 6); c.scale(s, s); A.say(st.msg, 0, 0, 13, st.msgC || '#fff6ea', 1, A.OL); c.restore(); }
    c.imageSmoothingEnabled = false; }
  function hud(t) { const { say } = A; say('ORDER', 8, 8, 6.4, '#ffe0d0', 0, null, 600); say((Math.min(st.di, 4) + 1) + ' / 5', 34, 8, 8, '#fff6ea', 0, A.OL);
    if (o && st.ph !== 'order' && st.ph !== 'summary' && st.ph !== 'serve') { let x = 112; for (let i = 0; i < o.steps.length; i++) { const w = WORD[o.steps[i]], on = i === o.si, done = i < o.si, ww = A.width(w, 6, 600) + 8;
        A.rr(x, 3, ww, 10, 5); A.fs(on ? '#fff6ea' : done ? 'rgba(255,246,234,.45)' : 'rgba(80,0,0,.35)', on ? 1 : 0); say(w, x + ww / 2, 8.2, 6, on ? '#c8141c' : done ? '#7a1a1a' : 'rgba(255,230,220,.7)', 1, null, 600); x += ww + 3; } }
    A.boneIcon(316, 8, 5, true); say(String(st.score), 326, 8, 8, '#fff6ea', 0, A.OL); A.ell(362, 8, 4, 4); A.fs('#f0c040', .8); say('$', 362, 8.3, 5.5, '#8a5a10', 1); say(String(st.tips), 368, 8, 8, '#fff6ea', 0, A.OL); }
  function hints() { const ph = st.ph; let x = 8; const k = (a, b) => { x += A.keycap(a, b, x, 208) + 8; };
    if (ph === 'order') k('SPACE', 'start'); else if (ph === 'pick') { k('ARROWS', 'choose'); k('SPACE', 'add'); } else if (ph === 'mix') k('SPACE', 'mix');
    else if (ph === 'roll') k('HOLD SPACE', 'roll'); else if (ph === 'cut') { if (!P.chose) { k('LEFT RIGHT', 'cutter'); k('SPACE', 'take'); } else k('SPACE', 'cut'); }
    else if (ph === 'press') k('SPACE', 'stamp'); else if (ph === 'bake') k('SPACE', 'open'); else if (ph === 'deco') k('HOLD SPACE', 'ice'); else if (ph === 'pack') k('SPACE', o.Rc.deco ? 'tie' : 'pack');
    else if (ph === 'serve') { if (st.pt > 1.2) k('SPACE', 'next'); } else if (ph === 'summary') { if (st.pt > 1.2) k('SPACE', 'done'); }
    A.keycap('P', 'pause', 340, 208); }
  // the customer at the pick-up window, and the patience bar
  function drawCustomer(t) { if (!o) return; const ph = st.ph; let x = 54, y = 70, mood = 0, wag = 0;
    if (ph === 'order') x = lerp(-40, 54, ease(st.pt * 2.2)); if (ph === 'summary') return;
    if (ph === 'serve') { mood = o.res.bones > 1 ? 1 : -1; wag = o.res.bones > 1 ? 1 : 0; } else if (o.t > o.Rc.par) mood = -1;
    c.save(); A.rr(4, 22, 100, 82, 6); c.clip(); A.dog(o.cust, x, y, 1.05, t, mood, wag); c.restore();
    if (ph !== 'order' && ph !== 'serve') { const k = clamp(1 - o.t / (o.Rc.par * 1.6), 0, 1); A.rr(10, 94, 88, 5, 2.5); A.fs('rgba(255,255,255,.7)', 1); A.rr(10, 94, 88 * k, 5, 2.5); c.fillStyle = k > .5 ? '#5ac85a' : k > .25 ? '#f0c040' : '#e8455a'; c.fill(); }
    // the pouch on the ledge after the hand-off
    if (ph === 'serve') { const k = ease(st.pt * 1.6); if (o.Rc.deco) { const cx = lerp(222, 84, k), cy = lerp(118, 90, k), r = lerp(40, 12, k); bdayCookie(cx, cy, r, 1, t, 1); A.ribbon(cx, cy, r, 1, t); }
      else A.pouch(lerp(318, 74, k), lerp(116, 84, k), lerp(1.2, .38, k), null, 1); } }
  // the recipe card: name, ingredients (ticked as they go in), cutter and count
  function card() { if (!o) return; const Rc = o.Rc, { say } = A; c.save(); c.translate(4, 110); c.rotate(-.015);
    A.rr(0, 0, 100, 86, 4); A.fs('#fffaf0', 1.2); A.rr(0, 0, 100, 13, [4, 4, 0, 0]); A.fs('#e3262e', 1.2); for (let y = 22; y < 84; y += 8) A.line(4, y, 96, y, .4, 'rgba(120,170,220,.35)');
    const nm = Rc.name; let sz = 7.4; while (A.width(nm, sz) > 92 && sz > 5) sz -= .2; say(nm, 50, 7, sz, '#fff6ea', 1);
    Rc.ing.forEach((id, i) => { const x = 16 + (i % 3) * 32, y = 27 + ((i / 3) | 0) * 22, got = st.ph === 'pick' ? !!P.got[id] : o.si > 0;
      A.ing(id, x, y, .42, 0); say(A.ING[id].split(' ')[0], x, y + 9.5, 4.6, '#7a4a30', 1, null, 600); if (got) { c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 2.2; c.strokeStyle = '#3aa84a'; c.beginPath(); c.moveTo(x + 6, y - 2); c.lineTo(x + 9, y + 1); c.lineTo(x + 14, y - 6); c.stroke(); } });
    const cy = 75; A.cutter(Rc.cut, 16, cy, Rc.cut === 'big' ? 6 : 5); say((Rc.cut === 'big' ? '1 big' : 'x ' + Rc.n), 27, cy, 7, '#3b1d14', 0); A.treat(Rc.cut === 'big' ? 'round' : Rc.cut, 80, cy - 1, Rc.cut === 'bone' ? 7 : 8, A.shade(Rc.dough, .62, RK.indexOf(o.rk)), Rc.stamp, -.1, 1, Rc.deco);
    c.restore(); }
  function drawOrder(t) { const k = back((st.pt - .35) * 3); if (k <= 0) return; const Rc = o.Rc; c.save(); c.translate(240, 66); c.scale(k, k);
    A.rr(-128, -38, 256, 76, 14); A.fs('#fffaf0', 1.6); c.beginPath(); c.moveTo(-128, -2); c.lineTo(-150, 8); c.lineTo(-126, 12); c.closePath(); c.fillStyle = '#fffaf0'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = A.OL; c.beginPath(); c.moveTo(-127.5, -2); c.lineTo(-150, 8); c.lineTo(-127.5, 12); c.stroke();
    A.say(A.DOGS[o.cust].name.toUpperCase(), -112, -24, 6.5, '#e3262e', 0, null, 600);
    const line = Rc.deco ? Rc.say : Rc.n + ' ' + Rc.say; let sz = 15; while (A.width(line, sz) > 160 && sz > 9) sz -= .5;
    if (A.width(line, sz) > 160) { const w = line.split(' '), h = Math.ceil(w.length / 2); A.say(w.slice(0, h).join(' '), -112, -5, sz, A.OL, 0); A.say(w.slice(h).join(' '), -112, 13, sz, A.OL, 0); } else A.say(line, -112, 4, sz, A.OL, 0);
    const bob = Math.sin(t * 3) * 2; if (Rc.deco) { bdayCookie(84, bob, 28, .62, t, 0); A.ribbon(84, bob, 28, 1, t); } else for (let i = 0; i < Math.min(3, Rc.n); i++) A.treat(Rc.cut, 70 + i * 16, bob - 6 + (i & 1) * 12, Rc.r * .62, A.shade(Rc.dough, .62, RK.indexOf(o.rk)), Rc.stamp, -.3 + i * .25);
    c.restore(); }
  // ---- pick: two shelves of jars, a cursor, the bowl on the counter
  function drawPick(t) { for (const y of [62, 108]) { A.rr(124, y, 180, 7, 2); A.fs(A.lg(0, y, 0, y + 6, ['#f4cc90', '#a8642a']), 1.2); for (const x of [134, 294]) { A.rr(x - 2, y + 6, 4, 6, 1); A.fs('#a8642a', 1); } }
    for (let i = 0; i < 8; i++) { const id = SHELF[i], x = 140 + (i % 4) * 44, y = i < 4 ? 50 : 96, sel = i === P.cur, used = P.got[id], j = sel ? Math.sin(t * 9) * .06 : 0;
      if (sel) { K.glow(x, y, 26, .55); A.ell(x, y, 19, 17); c.lineWidth = 2; c.strokeStyle = '#fff6ea'; c.setLineDash([3, 3]); c.lineDashOffset = -t * 12; c.stroke(); c.setLineDash([]); }
      c.save(); c.translate(x, y); c.rotate(j); c.globalAlpha = used ? .35 : 1; A.ing(id, 0, 0, sel ? 1.12 : 1, t); c.restore(); c.globalAlpha = 1;
      A.say(A.ING[id], x, y + 15.6, 5, '#fff6ea', 1, '#7a3a20', 600);
      if (sel) { const by = y - 26 + Math.sin(t * 7) * 2; c.beginPath(); c.moveTo(x - 5, by - 4); c.lineTo(x + 5, by - 4); c.lineTo(x, by + 2); c.closePath(); A.fs('#e3262e', 1.2); } }
    A.bowl(340, 136, 24, { col: mixCol() }, 0, t); const n = o.Rc.ing.filter(i => P.got[i]).length; A.say(n + ' / ' + o.Rc.ing.length, 340, 168, 8, '#fff6ea', 1, A.OL);
    for (const f of FLY) if (f.on) { const k = f.t, x = lerp(f.x0, 340, k), y = lerp(f.y0, 126, k) - Math.sin(k * Math.PI) * 40; c.save(); c.translate(x, y); c.rotate(k * 5); A.ing(f.id, 0, 0, 1 - k * .5, t); c.restore(); } }
  function mixCol() { const Rc = o.Rc, n = Rc.ing.filter(i => P.got[i]).length; return n ? A.shade(Rc.dough, 0, RK.indexOf(o.rk))[0] : null; }
  // ---- mix: the big bowl, the colours turning into a dough, the spoon, a meter
  function drawMix(t) { const Rc = o.Rc, m = P.mix, x = 238, y = 128; A.bowl(x, y, 58, null, 0, t);
    c.save(); A.ell(x, y - 6, 49, 12.5); c.clip(); const dc = A.shade(Rc.dough, 0, RK.indexOf(o.rk));
    A.ell(x, y - 6, 50, 14); c.fillStyle = dc[0]; c.fill();
    Rc.ing.forEach((id, i) => { const a = i / Rc.ing.length * A.TAU + m * 14 + t * .4, rr = 30 * (1 - m * .85); c.globalAlpha = 1 - m * .9; A.ell(x + Math.cos(a) * rr, y - 6 + Math.sin(a) * rr * .26, 16 * (1 - m * .6), 5 * (1 - m * .6), a); c.fillStyle = A.ING_COL[id]; c.fill(); });
    c.globalAlpha = .5; c.strokeStyle = dc[1]; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(x, y - 6, 12 + i * 11, 3 + i * 2.8, 0, m * 20 + i, m * 20 + i + 2.4); c.stroke(); } c.globalAlpha = 1; c.restore();
    const a = m * 30 + (st.hold > .3 ? t * 10 : 0), sx = x + Math.cos(a) * 22, sy = y - 8 + Math.sin(a) * 5; A.line(sx, sy, sx + 26, sy - 58, 5, A.OL); A.line(sx, sy, sx + 26, sy - 58, 3, '#d89a5a'); A.ell(sx, sy, 6, 3.4, -.9); A.fs('#d89a5a', 1.2);
    meter(330, 44, m, '#5ac85a'); }
  function meter(x, y, k, col, band) { A.rr(x - 6, y, 12, 90, 6); A.fs('rgba(255,250,240,.9)', 1.3); if (band) { const [lo, hi] = band; c.fillStyle = 'rgba(90,200,90,.45)'; c.fillRect(x - 5, y + 2 + (1 - hi) * 86, 10, (hi - lo) * 86); }
    if (!band) { A.rr(x - 4, y + 2 + (1 - k) * 86, 8, k * 86, 4); c.fillStyle = col; c.fill(); } }
  // ---- roll: the dough on the board grows thin under the pin; a gauge with the band
  function board(x0, y0, x1, y1) { A.rr(x0 + 3, y0 + 4, x1 - x0, y1 - y0, 8); c.fillStyle = 'rgba(60,20,10,.25)'; c.fill(); A.rr(x0, y0, x1 - x0, y1 - y0, 8); A.fs(A.lg(x0, y0, x1, y1, ['#f4cc90', '#e0aa6a', '#c88a4a']), 1.6);
    c.strokeStyle = 'rgba(140,80,30,.25)'; c.lineWidth = .6; for (let y = y0 + 8; y < y1 - 4; y += 9) { c.beginPath(); c.moveTo(x0 + 6, y); c.bezierCurveTo(x0 + 60, y + 2, x1 - 60, y - 2, x1 - 6, y); c.stroke(); } A.ell(x1 - 10, y0 + 10, 3, 3); A.fs('#a8642a', 1); }
  function sheet(w, h, dc) { const x = 240, y = 116; A.rr(x - w / 2, y - h / 2, w, h, Math.min(h / 2, 16)); A.fs(A.rg(x - w * .2, y - h * .3, 2, Math.max(w, h), [dc[2], dc[0], dc[1]]), 1.4);
    c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 18; i++) { const hx = ((i * 37) % 100) / 100, hy = ((i * 61) % 100) / 100; c.fillRect(x - w / 2 + 4 + hx * (w - 8), y - h / 2 + 3 + hy * (h - 6), .8, .8); } }
  function drawRoll(t) { const Rc = o.Rc, k = 1 - P.thick, dc = A.shade(Rc.dough, 0, RK.indexOf(o.rk)); board(148, 58, 332, 174); const w = lerp(70, 168, k), h = lerp(44, 98, Math.min(1, k * 1.2)); sheet(w, h, dc);
    A.shine(240, 116 - h * .32, w * .3, 3 + P.thick * 4, .25, 0); const py = 116 + Math.sin(P.rollT * 7) * h * .32; A.rollingPin(240, py, 110, P.rollT * 2);
    const gx = 352, gy = 76, gh = 80; A.rr(gx - 6, gy, 12, gh, 6); A.fs('rgba(255,250,240,.92)', 1.3); c.fillStyle = 'rgba(90,200,90,.55)'; c.fillRect(gx - 5, gy + (1 - .41) * gh, 10, .14 * gh);
    const my = gy + (1 - P.thick) * gh; c.beginPath(); c.moveTo(gx - 11, my - 4); c.lineTo(gx - 5, my); c.lineTo(gx - 11, my + 4); c.closePath(); A.fs('#e3262e', 1.1); A.rr(gx - 6, my - 1, 12, 2, 1); c.fillStyle = A.OL; c.fill(); }
  // ---- cut: the cutters, the rolled sheet with its marks, the cutter sweeping
  function drawCut(t) { const Rc = o.Rc, dc = A.shade(Rc.dough, 0, RK.indexOf(o.rk)); board(148, 58, 332, 174); sheet(168, 98, dc);
    for (let i = 0; i < Rc.n; i++) { const s = SLOT[i]; if (s.used) continue; c.save(); c.translate(s.x, s.y); A.shapePath(Rc.cut === 'big' ? 'round' : Rc.cut, Rc.r); c.setLineDash([2.5, 2.5]); c.lineWidth = 1; c.strokeStyle = 'rgba(80,30,10,.5)'; c.stroke(); c.setLineDash([]); c.restore(); }
    for (let i = 0; i < Rc.n; i++) { const s = SLOT[i]; if (s.used) A.treat(Rc.cut === 'big' ? 'round' : Rc.cut, s.tx, s.ty, Rc.r, dc, '', s.rot, 0, Rc.deco); }
    // the tray of cutters
    A.rr(150, 26, 180, 26, 8); A.fs('rgba(255,250,240,.92)', 1.3);
    for (let i = 0; i < CUTS.length; i++) { const x = 168 + i * 36, sel = !P.chose && i === P.sel, chosen = P.chose && CUTS[i] === Rc.cut; if (chosen) continue;
      const lift = sel ? 3 + Math.sin(t * 8) * 1.5 : 0; if (sel) K.glow(x, 39, 18, .5); A.cutter(CUTS[i], x, 39, CUTS[i] === 'big' ? 9 : 7, lift); }
    if (!P.chose) { const x = 168 + P.sel * 36; c.beginPath(); c.moveTo(x - 5, 60); c.lineTo(x + 5, 60); c.lineTo(x, 54); c.closePath(); A.fs('#e3262e', 1.2); }
    else { const s = firstRow(), ry = SLOT.slice(0, Rc.n).find(q => q.row === s && !q.used); const y = ry ? ry.y : 116, down = P.lift > 0 ? Math.sin(P.lift / .22 * Math.PI) * 6 : 0;
      c.globalAlpha = .25; c.save(); c.translate(P.cx + 3, y + 4); A.shapePath(Rc.cut === 'big' ? 'round' : Rc.cut, Rc.r); c.fillStyle = '#3b1d14'; c.fill(); c.restore(); c.globalAlpha = 1;
      A.cutter(Rc.cut, P.cx, y, Rc.r, 8 - down); } }
  // ---- press: the cut treats; the stamp over the next one; the ring closing on it
  function drawPress(t) { const Rc = o.Rc, dc = A.shade(Rc.dough, 0, RK.indexOf(o.rk)); board(148, 58, 332, 174);
    for (let i = 0; i < Rc.n; i++) { const s = SLOT[i]; A.treat(Rc.cut === 'big' ? 'round' : Rc.cut, s.tx, s.ty, Rc.r, dc, Rc.stamp, s.rot, s.stamped, Rc.deco); }
    if (P.idx < Rc.n) { const s = SLOT[P.idx]; if (P.ring >= 0) { const rr = ringR(), good = Math.abs(rr - Rc.r * 1.2) < Rc.r * .25; c.save(); c.translate(s.tx, s.ty); c.lineWidth = 2.4; c.strokeStyle = good ? '#5ac85a' : '#fff6ea'; c.beginPath(); c.arc(0, 0, Math.max(.1, rr), 0, A.TAU); c.stroke();
        c.lineWidth = 1; c.setLineDash([2, 2]); c.strokeStyle = 'rgba(255,246,234,.8)'; c.beginPath(); c.arc(0, 0, Rc.r * 1.2, 0, A.TAU); c.stroke(); c.setLineDash([]); c.restore(); }
      A.stamper(Rc.stamp, s.tx, s.ty - Rc.r - 8 - Math.sin(t * 4) * 2, Rc.deco ? 1.3 : 1); }
    if (P.slam > 0) { const s = SLOT[Math.max(0, P.idx - 1)]; A.stamper(Rc.stamp, s.tx, s.ty + 6 - P.slam * 30, Rc.deco ? 1.3 : 1); } }
  // ---- bake: the red range, its dial with the golden zone, the window, the tray coming out
  function drawBake(t) { const Rc = o.Rc, x0 = 168, x1 = 322, cx = 245, dc = A.shade(Rc.dough, P.u, RK.indexOf(o.rk)), op = ease(P.open);
    A.rr(x0 + 4, 30, x1 - x0, 168, 10); c.fillStyle = 'rgba(60,20,10,.3)'; c.fill(); A.rr(x0, 26, x1 - x0, 170, 10); A.fs(A.lg(x0, 0, x1, 0, ['#ff5a5a', '#e3262e', '#a5121a']), 1.8);
    A.rr(x0 + 6, 30, x1 - x0 - 12, 38, 6); A.fs(A.lg(0, 30, 0, 68, ['#fff8ec', '#f0dcc0']), 1.3); A.logo(x0 + 24, 49, 13);
    // the dial
    const gx = cx + 8, gy = 63, gr = 28; const arc = (a0, a1, col) => { c.beginPath(); c.arc(gx, gy, gr - 4, Math.PI + a0 * Math.PI, Math.PI + a1 * Math.PI); c.lineWidth = 7; c.strokeStyle = col; c.stroke(); };
    arc(0, GOLD0, '#f6e6c8'); arc(GOLD0, GOLD1, '#f0b830'); arc(GOLD1, BURN, '#a8642a'); arc(BURN, 1, '#3a2620'); c.beginPath(); c.arc(gx, gy, gr, Math.PI, A.TAU); c.lineWidth = 1.3; c.strokeStyle = A.OL; c.stroke();
    const na = Math.PI + P.u * Math.PI; A.line(gx, gy, gx + Math.cos(na) * (gr - 2), gy + Math.sin(na) * (gr - 2), 2.2, A.OL); A.ell(gx, gy, 3, 3); A.fs('#e3262e', 1);
    if (P.inGold && !P.open) { K.glow(gx, gy - 14, 22, .35 + Math.sin(t * 12) * .15); }
    for (const kx of [x1 - 22]) { A.ell(kx, 49, 8, 8); A.fs(A.rg(kx - 2, 46, 1, 9, ['#ffffff', '#c8c0b8']), 1.3); A.line(kx, 49, kx + Math.cos(t * 2) * 6, 49 + Math.sin(t * 2) * 6, 1.6, A.OL); }
    // the door: closed, it shows the window; open, it drops down and the tray slides out over it
    const dy0 = 74, dh = 114; if (op < 1) { c.save(); c.translate(0, dy0 + dh); c.scale(1, 1 - op * .85); c.translate(0, -(dy0 + dh));
      A.rr(x0 + 8, dy0, x1 - x0 - 16, dh, 8); A.fs(A.lg(0, dy0, 0, dy0 + dh, ['#f05050', '#c8202a']), 1.4); A.rr(x0 + 22, dy0 + 6, x1 - x0 - 44, 7, 3.5); A.fs(A.lg(0, dy0 + 6, 0, dy0 + 13, ['#ffffff', '#b8b0a8']), 1.2);
      A.rr(x0 + 22, dy0 + 20, x1 - x0 - 44, 70, 6); c.save(); c.clip(); c.fillStyle = A.rg(cx, dy0 + 56, 4, 80, ['#ffcf70', '#f08a2a', '#7a2a10']); c.fillRect(x0, dy0 + 18, x1 - x0, 74);
      A.rr(x0 + 30, dy0 + 66, x1 - x0 - 60, 6, 2); A.fs('#7a7470', 1); trayTreats(cx, dy0 + 60, .62, dc, t); c.fillStyle = 'rgba(255,190,90,.18)'; c.fillRect(x0, dy0 + 18, x1 - x0, 74);
      if (P.u > BURN) { c.fillStyle = `rgba(40,30,30,${(P.u - BURN) * 3})`; c.fillRect(x0, dy0 + 18, x1 - x0, 74); } c.restore();
      A.rr(x0 + 22, dy0 + 20, x1 - x0 - 44, 70, 6); c.lineWidth = 1.4; c.strokeStyle = A.OL; c.stroke(); A.shine(x0 + 52, dy0 + 32, 20, 4, .35, -.3); c.restore(); }
    else { A.rr(x0 + 8, 180, x1 - x0 - 16, 14, 4); A.fs('#c8202a', 1.3); }
    if (op > 0) { const ty = lerp(dy0 + 60, 140, op); c.fillStyle = `rgba(20,10,8,${op * .8})`; c.fillRect(x0 + 10, dy0 + 2, x1 - x0 - 20, 100); A.rr(cx - 70, ty + 6, 140, 8, 3); A.fs(A.lg(0, ty + 6, 0, ty + 14, ['#e8e4e0', '#8a8480']), 1.3); trayTreats(cx, ty, .9, dc, t);
      if (bakeScore(o.d) > .8) for (let i = 0; i < 3; i++) { c.globalAlpha = .5 * (1 - ((t * .8 + i / 3) % 1)); A.line(cx - 30 + i * 30, ty - 10 - ((t * 20 + i * 8) % 20), cx - 26 + i * 30, ty - 20 - ((t * 20 + i * 8) % 20), 2, '#ffffff'); } c.globalAlpha = 1; } }
  function trayTreats(cx, cy, s, dc, t) { const Rc = o.Rc; if (Rc.deco) { bdayCookie(cx, cy - 4, 30 * s, 1, t, 0, dc); return; }
    for (let i = 0; i < Rc.n; i++) { const row = Rc.n > 4 ? (i < 3 ? 0 : 1) : 0, k = row ? i - 3 : i, m = Rc.n > 4 ? (row ? Rc.n - 3 : 3) : Rc.n; A.treat(Rc.cut, cx + (k - (m - 1) / 2) * 34 * s, cy - 8 * s + row * 18 * s - (Rc.n > 4 ? 6 * s : 0), Rc.r * .62 * s, dc, Rc.stamp, SLOT[i].rot); } }
  // the birthday cookie at x, y, radius r: cracked dough, the puppy, the raised letters (iced as they are done)
  function bdayCookie(x, y, r, sc, t, iced = 0, dcIn) { const Rc = REC.bday, dc = dcIn || A.shade(Rc.dough, o && o.rk === 'bday' ? o.d || .62 : .62, 4);
    A.treat('round', x, y, r, dc, '', 0, 0, 1); A.puppy(x, y + r * .02, r * .34, dc); if (r < 20) return;
    for (const l of LET) { const rr = r * .76, lx = x + Math.cos(l.a) * rr, ly = y + Math.sin(l.a) * rr, rot = l.bot ? l.a - Math.PI / 2 : l.a + Math.PI / 2, sz = r * .21;
      c.save(); c.translate(lx, ly); c.rotate(rot); A.say(l.ch, .6, .9, sz, dc[1], 1); A.say(l.ch, 0, 0, sz, dc[2], 1, dc[1]);
      const ice = iced ? 1 : l.ice; if (ice > 0) { c.globalAlpha = Math.min(1, ice * 1.2); const k = .7 + .3 * Math.min(1, ice); c.scale(k, k); A.say(l.ch, 0, -.4, sz, '#fffaf6', 1, '#ff7a9a'); c.globalAlpha = 1; } c.restore(); } }
  // ---- deco: the big cookie, the piping bag along the letters
  function drawDeco(t) { bdayCookie(CK.x, CK.y, CK.r, 1, t, 0, A.shade(REC.bday.dough, o.d, 4));
    for (const b of BLOB) if (b.on) { A.ell(b.x, b.y, b.r, b.r * .85); A.fs('#fffaf6', .8, '#ff7a9a'); }
    const p = bagPos(P.tau), on = K.H('Space') && st.pt > .2; c.save(); c.translate(p.x, p.y); c.rotate(-.5);
    if (on) { A.line(0, 0, 0, -6, 2.4, '#fffaf6'); }
    c.beginPath(); c.moveTo(-1.4, -6); c.lineTo(1.4, -6); c.lineTo(9, -34); c.quadraticCurveTo(0, -38, -9, -34); c.closePath(); A.fs(A.lg(-9, 0, 9, 0, ['#ffffff', '#f4e8f0', '#d8c0d0']), 1.3);
    c.beginPath(); c.moveTo(-1.6, -6); c.lineTo(1.6, -6); c.lineTo(2.6, -11); c.lineTo(-2.6, -11); c.closePath(); A.fs('#c8c8d0', 1); A.ell(0, -36, 6, 3); A.fs('#ff9ab8', 1.2); c.restore();
    const next = LET.find(l => P.tau < l.t1); if (next && P.tau >= next.t0 - .25) { const [lx, ly] = letPos(next); K.glow(lx, ly, 12, .35); } }
  // ---- pack: the cooling rack, the pouch, each treat hopping in
  function drawPack(t) { const Rc = o.Rc, dc = A.shade(Rc.dough, o.d, RK.indexOf(o.rk));
    if (Rc.deco) { A.rr(150, 128, 144, 10, 4); A.fs(A.lg(0, 128, 0, 138, ['#fffaf0', '#e8d8c0']), 1.3); bdayCookie(222, 108, 40, 1, t, 1, dc); A.ribbon(222, 108, 40, P.tie, t);
      if (P.tie >= 1) { c.save(); c.translate(262, 140); c.rotate(Math.sin(t * 2) * .08); A.line(0, -8, 0, 0, .8, A.OL); A.rr(-14, 0, 28, 11, 3); A.fs('#fffaf0', 1.1); A.say('Truffle', 0, 5.5, 6.4, '#e3262e', 1); c.restore(); } return; }
    // the rack
    A.rr(138, 64, 124, 76, 6); A.fs('rgba(230,226,222,.55)', 1.4); for (let i = 1; i < 10; i++) A.line(138 + i * 12.4, 66, 138 + i * 12.4, 138, .8, '#9a948e'); for (let j = 1; j < 6; j++) A.line(140, 64 + j * 12.6, 260, 64 + j * 12.6, .8, '#9a948e');
    for (let i = P.pk + (P.pkT >= 0 ? 1 : 0); i < Rc.n; i++) A.treat(Rc.cut, 160 + (i % 3) * 40, 84 + (i >= 3 ? 36 : 0), Rc.r * .78, dc, Rc.stamp, SLOT[i].rot);
    const sx = 318, sy = 118; A.pouch(sx, sy, 1.25, () => { for (let i = 0; i < P.pk; i++) A.treat(Rc.cut, -12 + (i % 3) * 12, 16 - (i >= 3 ? 5 : 0), Rc.r * .35, dc, '', i * .7); }, P.seal > 0);
    A.say(P.pk + ' / ' + Rc.n, sx, 168, 8, '#fff6ea', 1, A.OL);
    if (P.pkT >= 0) { const i = P.pk, k = ease(P.pkT), x0 = 160 + (i % 3) * 40, y0 = 84 + (i >= 3 ? 36 : 0), x = lerp(x0, sx, k), y = lerp(y0, sy - 40, k) - Math.sin(k * Math.PI) * 40; A.treat(Rc.cut, x, y, Rc.r * .78 * (1 - k * .4), dc, Rc.stamp, k * 6); } }
  // ---- serve: the result card
  function drawServe(t) { const r = o.res, k = back((st.pt - .3) * 2.6); if (k <= 0) return; c.save(); c.translate(244, 92); c.scale(k, k);
    A.rr(-104, -62, 208, 124, 12); A.fs('#fffaf0', 1.8); A.rr(-104, -62, 208, 20, [12, 12, 0, 0]); A.fs('#e3262e', 1.8);
    A.say(A.DOGS[o.cust].name + ' says thanks', 0, -52, 9, '#fff6ea', 1); A.say(o.Rc.name, 0, -32, 7, '#7a3a20', 1, null, 600);
    for (let i = 0; i < 3; i++) { const t0 = .8 + i * .28, kk = back((st.pt - t0) * 4), on = i < r.bones && st.pt >= t0; c.save(); c.translate(-46 + i * 46, -12); c.scale(on ? Math.max(.01, kk) * 1.0 : 1, on ? Math.max(.01, kk) : 1); A.boneIcon(0, 0, 13, on); c.restore(); }
    const rows = [['Speed', r.sp], ['Neat', r.acc], ['Bake', r.bk]]; rows.forEach(([w, v], i) => { const y = 14 + i * 11; A.say(w, -88, y, 6.6, '#7a3a20', 0, null, 600); A.rr(-50, y - 3, 90, 6, 3); A.fs('rgba(200,170,140,.35)', 0); const kk = clamp((st.pt - 1.1 - i * .12) * 3, 0, 1);
      A.rr(-50, y - 3, Math.max(1, 90 * v * kk), 6, 3); c.fillStyle = v > .75 ? '#5ac85a' : v > .45 ? '#f0c040' : '#e8455a'; c.fill(); });
    if (st.pt > 1.8) { const kk = back((st.pt - 1.8) * 4); c.save(); c.translate(76, 26); c.scale(kk, kk); A.ell(0, 0, 15, 15); A.fs(A.rg(-4, -4, 1, 16, ['#ffe680', '#f0c040', '#c8901a']), 1.5); A.say('+' + r.tip, 0, -2, 10, '#7a4a10', 1); A.say('TIP', 0, 7, 4.8, '#7a4a10', 1, null, 600); c.restore(); }
    c.restore(); }
  function drawSummary(t) { const k = back(st.pt * 2.4); c.save(); c.translate(LW / 2, 106); c.scale(k, k);
    A.rr(-150, -84, 300, 172, 14); A.fs('#fffaf0', 2); A.rr(-150, -84, 300, 26, [14, 14, 0, 0]); A.fs('#e3262e', 2); A.logo(-128, -72, 17);
    A.say('Day done', 0, -71, 13, '#fff6ea', 1, A.OL);
    day.forEach((d, i) => { const y = -42 + i * 20, r = d.res; if (!r) return; A.rr(-140, y - 8, 280, 17, 6); A.fs(i & 1 ? 'rgba(240,220,200,.4)' : 'rgba(255,255,255,0)', 0);
      c.save(); c.beginPath(); c.rect(-140, y - 9, 30, 19); c.clip(); A.dog(d.cust, -124, y + 6, .38, t, r.bones > 1 ? 1 : 0); c.restore();
      A.say(A.DOGS[d.cust].name, -106, y, 7.4, A.OL, 0); A.say(d.Rc.name, -54, y, 6.6, '#7a3a20', 0, null, 600); for (let b = 0; b < 3; b++) A.boneIcon(56 + b * 15, y, 5.4, b < r.bones); A.say('$' + r.tip, 126, y, 7, '#8a5a10', 2); });
    A.line(-140, 60, 140, 60, .8, 'rgba(120,60,30,.4)'); A.boneIcon(-124, 72, 6, true); A.say(st.bones + ' / 15', -112, 72, 9, A.OL, 0); A.say('Tips $' + st.tips, 0, 72, 9, '#8a5a10', 1); A.say(String(st.score), 136, 72, 11, '#e3262e', 2, null, 700);
    c.restore(); }

  // ---------------------------------------------------------------- the title's live picture: the kitchen, treats on the counter, the logo
  const AT = { t: 0 };
  function attract(dt) { if (!A) A = makkoArt(K); A.askLogo(); AT.t += dt; const t = AT.t; c.imageSmoothingEnabled = true; c.drawImage(A.kitchen(), 0, 0, LW, LH);
    A.dog('miko', 54, 66 + Math.sin(t * 1.4) * 2, 1.05, t, Math.sin(t * .7) > .3 ? 1 : 0, 0);
    const T3 = [['bone', [222, 172, 108], 'makko'], ['round', [230, 158, 84], 'yum'], ['round', [210, 150, 90], 'fork'], ['bone', [206, 98, 126], 'makko'], ['heart', [222, 172, 108], 'paw']];
    for (let i = 0; i < 5; i++) { const x = 222 + i * 26, hop = Math.max(0, Math.sin(t * 3 - i * .8)) * 6; A.treat(T3[i][0], x, 140 - hop, 11, A.shade(T3[i][1], .62, 10 + i), T3[i][2], -.2 + i * .1); }
    A.pouch(362, 120, .55, null, 1);
    const s = 1 + Math.sin(t * 2.4) * .03; c.save(); c.translate(300, 74); c.rotate(Math.sin(t * 1.2) * .05); c.scale(s, s); K.glow(0, 0, 70, .5); A.logo(0, 0, 50); c.restore();
    for (let i = 0; i < 6; i++) { const a = t * .8 + i * 1.05, k = (Math.sin(t * 3 + i * 2) + 1) / 2; A.star4(300 + Math.cos(a) * 62, 74 + Math.sin(a) * 56, 1.5 + k * 2.5); }
    c.imageSmoothingEnabled = false; }

  let self = null;/* (the catalogue entry this game is merged into: the console reads score and overTitle there) */
  const game = { score: 0, overTitle: '',
    init() { self = this; S().preload(SREC); if (!A) A = makkoArt(K); A.askLogo(); st.score = st.tips = st.bones = 0; st.msgT = 0; this.score = 0; for (const s of SPK) s.l = 0; newDay(); go('order'); },
    press(code) { if (!o) return; if (code === 'Space') { if (st.spDown) return; st.spDown = true; act(); return; }
      if (st.ph === 'pick' && st.wait === 0) { const col = P.cur % 4, row = P.cur >> 2; if (code === 'ArrowLeft' || code === 'KeyA') P.cur = row * 4 + (col + 3) % 4; else if (code === 'ArrowRight' || code === 'KeyD') P.cur = row * 4 + (col + 1) % 4;
        else if (code === 'ArrowUp' || code === 'KeyW' || code === 'ArrowDown' || code === 'KeyS') P.cur = (1 - row) * 4 + col; else return; P1('shared/ui_move', .25, () => S().tone(880, .03, 'triangle', .04)); }
      else if (st.ph === 'cut' && !P.chose) { if (code === 'ArrowLeft' || code === 'KeyA') P.sel = (P.sel + CUTS.length - 1) % CUTS.length; else if (code === 'ArrowRight' || code === 'KeyD') P.sel = (P.sel + 1) % CUTS.length; else return; P1('shared/ui_move', .25, () => S().tone(880, .03, 'triangle', .04)); } },
    step, draw, attract, dbg: () => ({ st, P, o, SLOT, LET, SHELF, CUTS, ringR, bagPos }),/* (for tests) */
    exit() { K.sfx.music.stop(); } };
  return game; }
