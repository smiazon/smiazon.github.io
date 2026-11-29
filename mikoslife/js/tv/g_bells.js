// ============================================================================
//  Les Cloches de Bonsecours (Fanal, flat 2D, ink and watercolour): Notre-Dame-de-Bon-Secours, the sailors' chapel on Rue Saint-Paul,
//  with the Virgin on its roof facing the river, arms open. Ring the four bells (D F J K, or the arrows) as the notes fall onto them,
//  on the beat, to guide three ships in through the fog: good rings clear it and the ship's lantern draws nearer, misses thicken it.
//  Each ship brought in becomes a model hung in the chapel, as sailors did to give thanks. Three short songs, a score and a grade.
//  The picture: a sheet of watercolour paper painted once (washes, pooled edges, wobbly ink) at up to 3× in X HD, fog drawn from one
//  soft sprite, the bells, notes, ship and gulls live in ink. Bells are synth partials (hum, prime, tierce, quint, nominal).
// ============================================================================
const TAU = Math.PI * 2;
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const INK = '#2a2230';
// songs: bpm, the four bells (midi), the chords under each bar, and the chart in eighth notes: '0'-'3' a bell, q w e r two at once
const PAIR = { q: [0, 3], w: [1, 2], e: [0, 2], r: [1, 3] };
const SONGS = [
  { name: 'Le Quai', bpm: 84, bells: [67, 71, 74, 79], chords: [[43, 55, 59, 62], [40, 52, 55, 59], [36, 48, 52, 55], [38, 50, 54, 57]],
    chart: '0.1.2.3.3.2.1.0.0.2.1.3.2...3...0.1.2.3.3.2.1.0.1.3.2.0.0.......0.0.1.2.3...2...1.2.3.2.q.......' },
  { name: 'La Brume', bpm: 96, bells: [64, 67, 71, 76], chords: [[40, 52, 55, 59], [36, 48, 52, 55], [43, 55, 59, 62], [38, 50, 54, 57]],
    chart: '0.12.3..2.10.1..0.12.3.21...0...3.2.1.0.1.2.3...0.12.3.2w.......0123.3..3210.0..0.2.1.3.2.1.0...e.r.e.r.q.......' },
  { name: 'Étoile de la mer', bpm: 108, bells: [62, 66, 69, 74], chords: [[38, 50, 54, 57], [35, 47, 50, 54], [43, 55, 59, 62], [45, 57, 61, 64]],
    chart: '0.1.2.3.2.3.1.2.0123.2..1.0.....3.2.3.1.2.0.1...0123.3.21...w...01.12.233...2...32.21.100...q...0.2.1.3.0.3.1.2.0123.321q.......' },
];
const LORE = ['Sailors hung ship models from the vault, thanks for a safe crossing.', 'The Virgin on the roof faces the harbour, arms open to the ships.'];
const WIN_LORE = ['Marguerite Bourgeoys began the chapel in 1655.', 'Today’s stone chapel was built in 1771, after a fire.', 'Marguerite Bourgeoys rests in the chapel today.'];
const LOSE_LORE = ['Before sailing, crews climbed to the chapel to pray.', 'Sailors called it the chapel of the sailors.'];
const LANES = [192, 226, 260, 294], HIT = 172, TOP = 26, APP = 1.7, COLS = ['#d8a04a', '#c8706a', '#5a86b0', '#6a9a6a'], KEYS = ['D', 'F', 'J', 'K'];

export function bells(K) { const { c, LW, LH, clamp, lerp, glow, disc, SFX, burst, float } = K;
  let q = 0, bg = null, fogS = null, NOTES = null, vig = null, veil = null;
  const RING = Array.from({ length: 24 }, () => ({ l: 0, x: 0, y: 0, col: '' })), SW = [0, 0, 0, 0], SV = [0, 0, 0, 0], FLASH = [0, 0, 0, 0];
  const GULL = Array.from({ length: 5 }, (_, i) => ({ x: Math.random() * LW, y: 20 + Math.random() * 50, v: 8 + Math.random() * 8, p: Math.random() * TAU }));
  const BOAT = [{ x: 108, y: 176 }, { x: 76, y: 184 }];
  let si, st, fog, score, combo, maxc, nP, nG, nM, nT, mode, modeT, lore, jud, judT, judL, lastBeat, ban, saved, horn, endWin;

  // ---------------------------------------------------------------- the paper and the painted harbour (once per picture scale)
  function wobble(g, r, pts, w, col = INK, a = .85) { g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; for (let pass = 0; pass < 2; pass++) { g.globalAlpha = a * (pass ? .35 : 1); g.lineWidth = w * (pass ? 1.8 : 1); g.beginPath();
      for (let i = 0; i < pts.length; i += 2) { const x = pts[i] + (r() - .5) * .5, y = pts[i + 1] + (r() - .5) * .5; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
  function wash(g, r, path, col, a = .55, edge = true) { for (let k = 0; k < 3; k++) { g.save(); g.translate((r() - .5) * 1.4, (r() - .5) * 1.4); g.beginPath(); path(g); g.globalAlpha = a * .45; g.fillStyle = col; g.fill(); if (edge && k === 0) { g.globalAlpha = a * .5; g.strokeStyle = col; g.lineWidth = 1.1; g.stroke(); } g.restore(); } g.globalAlpha = 1; }
  function bloom(g, r, x, y, w, h, col, n, a = .08) { for (let i = 0; i < n; i++) { g.globalAlpha = a * (.5 + r()); g.fillStyle = col; g.beginPath(); g.ellipse(x + r() * w, y + r() * h, 2 + r() * 8, 1.5 + r() * 5, r() * 3, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  function build() { q = Math.min(3, Math.max(2, K.SC)); free(); bg = K.off(Math.ceil(LW * q), Math.ceil(LH * q)); const g = bg.getContext('2d'); g.scale(q, q); const r = rng(1655);
    // paper
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, LW, LH); for (let i = 0; i < 9000; i++) { g.globalAlpha = .05 + r() * .05; g.fillStyle = r() < .5 ? '#8a7a60' : '#ffffff'; g.fillRect(r() * LW, r() * LH, .4 + r() * .5, .4 + r() * .5); }
    g.strokeStyle = '#9a8a70'; g.lineWidth = .2; for (let i = 0; i < 400; i++) { g.globalAlpha = .08; const x = r() * LW, y = r() * LH, a = r() * TAU, l = 2 + r() * 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 1) * l, y + Math.sin(a + 1) * l, x + Math.cos(a) * l * 1.6, y + Math.sin(a) * l * 1.6); g.stroke(); } g.globalAlpha = 1;
    // sky wash, warm low by the horizon; the river below
    for (let i = 0; i < 26; i++) { const y = i * 4.4; g.globalAlpha = .16; g.fillStyle = i < 14 ? '#7f98b4' : i < 21 ? '#a6a6b4' : '#d8b494'; g.beginPath(); g.moveTo(-5, y + (r() - .5) * 3); for (let x = 0; x <= LW + 10; x += 24) g.lineTo(x, y + (r() - .5) * 4); g.lineTo(LW + 10, y + 9); g.lineTo(-5, y + 9); g.fill(); } g.globalAlpha = 1;
    bloom(g, r, 0, 0, LW, 80, '#8aa0bc', 30, .03); bloom(g, r, 150, 70, 234, 40, '#e8c09a', 30, .04);
    wash(g, r, gg => { gg.moveTo(140, 112); gg.lineTo(LW, 112); gg.lineTo(LW, LH); gg.lineTo(140, LH); gg.closePath(); }, '#6a8aa0', .7); bloom(g, r, 150, 114, 234, 100, '#4a6a88', 90, .07);
    g.strokeStyle = '#3a5a78'; g.lineWidth = .4; for (let i = 0; i < 120; i++) { const y = 116 + Math.pow(r(), 1.4) * 98, x = 150 + r() * 234, l = 3 + (y - 112) * .12 * (1 + r()); g.globalAlpha = .25 + r() * .2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - .6, x + l, y); g.stroke(); } g.globalAlpha = 1;
    // the far shore, a pale line of trees and roofs
    wash(g, r, gg => { gg.moveTo(140, 113); for (let x = 140; x <= LW; x += 5) gg.lineTo(x, 110 - Math.abs(Math.sin(x * .09)) * 2.4 - r() * 1.5); gg.lineTo(LW, 114); gg.closePath(); }, '#7a8a8a', .5, false);
    wobble(g, r, [140, 112.5, 220, 112, 300, 112.6, 384, 112], .35, '#4a5a6a', .5);
    // the quay: cut stone, the river wall, the bank the chapel stands on
    wash(g, r, gg => { gg.moveTo(0, 150); gg.lineTo(150, 150); gg.lineTo(146, 168); gg.lineTo(0, 168); gg.closePath(); }, '#a89a86', .8); for (let y = 153; y < 168; y += 4) for (let x = (y / 4 % 2) * 6; x < 146; x += 12) wobble(g, r, [x, y, x + 11, y], .25, '#5a4a3a', .45);
    wobble(g, r, [0, 150, 150, 150, 146, 168, 0, 168], .5);
    wash(g, r, gg => { gg.moveTo(0, 168); gg.lineTo(146, 168); gg.lineTo(150, LH); gg.lineTo(0, LH); gg.closePath(); }, '#5a7a94', .7); bloom(g, r, 0, 170, 150, 46, '#3a5a78', 30, .07);
    wash(g, r, gg => { gg.moveTo(0, 142); gg.lineTo(158, 142); gg.lineTo(150, 150); gg.lineTo(0, 150); gg.closePath(); }, '#8a7a66', .7);
    // the chapel: stone body, steeple with its copper spire, the apse toward the river carrying the Virgin with open arms
    const stone = '#b9a98f';
    wash(g, r, gg => gg.rect(24, 80, 112, 62), stone, .9); bloom(g, r, 24, 80, 112, 62, '#8a7a62', 24, .05); for (let y = 84; y < 142; y += 5) for (let x = 26 + (y % 10 ? 0 : 5); x < 134; x += 10) wobble(g, r, [x, y, x + 8, y], .2, '#6a5a48', .35);
    wash(g, r, gg => { gg.moveTo(20, 81); gg.lineTo(36, 60); gg.lineTo(126, 60); gg.lineTo(140, 81); gg.closePath(); }, '#6a7378', .9); bloom(g, r, 30, 60, 100, 20, '#4a5258', 20, .1);
    wobble(g, r, [20, 81, 36, 60, 126, 60, 140, 81, 20, 81], .6); wobble(g, r, [24, 81, 24, 142, 136, 142, 136, 81], .55);
    for (const x of [68, 88, 108]) { wash(g, r, gg => { gg.moveTo(x, 132); gg.lineTo(x, 104); gg.arc(x + 5, 104, 5, Math.PI, TAU); gg.lineTo(x + 10, 132); gg.closePath(); }, '#3a3040', .8); wobble(g, r, [x, 132, x, 104], .4); g.beginPath(); g.arc(x + 5, 104, 5, Math.PI, TAU); g.strokeStyle = INK; g.lineWidth = .4; g.stroke(); wobble(g, r, [x + 10, 104, x + 10, 132], .4); }
    // steeple
    wash(g, r, gg => gg.rect(30, 34, 26, 48), '#c4b49a', .9); bloom(g, r, 30, 34, 26, 48, '#8a7a62', 14, .1); wobble(g, r, [30, 82, 30, 34, 56, 34, 56, 82], .55);
    for (const x of [35, 45]) { wash(g, r, gg => { gg.moveTo(x, 54); gg.lineTo(x, 44); gg.arc(x + 3, 44, 3, Math.PI, TAU); gg.lineTo(x + 6, 54); gg.closePath(); }, '#2a2430', .9); }
    wash(g, r, gg => { gg.moveTo(28, 35); gg.lineTo(43, 4); gg.lineTo(58, 35); gg.closePath(); }, '#6aa092', .9); bloom(g, r, 32, 6, 22, 28, '#4a8070', 18, .12); wobble(g, r, [28, 35, 43, 4, 58, 35, 28, 35], .55);
    wobble(g, r, [43, 4, 43, -4], .5); wobble(g, r, [40, -1, 46, -1], .5);
    // the apse and the aerial chapel, the statue above
    wash(g, r, gg => { gg.moveTo(136, 142); gg.lineTo(136, 70); gg.quadraticCurveTo(150, 62, 164, 70); gg.lineTo(164, 142); gg.closePath(); }, '#c0b096', .9); bloom(g, r, 136, 66, 28, 76, '#8a7a62', 10, .05);
    wobble(g, r, [136, 142, 136, 70], .55); g.beginPath(); g.moveTo(136, 70); g.quadraticCurveTo(150, 62, 164, 70); g.strokeStyle = INK; g.lineWidth = .55; g.stroke(); wobble(g, r, [164, 70, 164, 142], .55);
    wash(g, r, gg => { gg.moveTo(140, 66); gg.lineTo(140, 54); gg.lineTo(160, 54); gg.lineTo(160, 66); gg.closePath(); }, '#aa9a80', .9); wobble(g, r, [138, 54, 162, 54], .5); for (let x = 141; x < 160; x += 4) wobble(g, r, [x, 54, x, 64], .3);
    for (const x of [143, 153]) wash(g, r, gg => { gg.moveTo(x, 132); gg.lineTo(x, 96); gg.arc(x + 2.5, 96, 2.5, Math.PI, TAU); gg.lineTo(x + 5, 132); gg.closePath(); }, '#3a3040', .8);
    // the Virgin, arms open toward the river, and her two angels
    const vx = 150, vy = 53; wash(g, r, gg => { gg.moveTo(vx - 4, vy); gg.lineTo(vx - 2.4, vy - 16); gg.lineTo(vx + 2.4, vy - 16); gg.lineTo(vx + 4, vy); gg.closePath(); }, '#8ab0a8', .95);
    wobble(g, r, [vx - 4, vy, vx - 2.4, vy - 16, vx + 2.4, vy - 16, vx + 4, vy], .4); g.beginPath(); g.arc(vx, vy - 18, 2.2, 0, TAU); g.fillStyle = '#9ac0b6'; g.fill(); g.strokeStyle = INK; g.lineWidth = .4; g.stroke();
    wobble(g, r, [vx - 2, vy - 14, vx - 7, vy - 17, vx - 9, vy - 21], .7, '#5a8a80', .9); wobble(g, r, [vx + 2, vy - 14, vx + 7, vy - 17, vx + 9, vy - 21], .7, '#5a8a80', .9);
    g.strokeStyle = '#c89a3a'; g.lineWidth = .4; g.beginPath(); g.arc(vx, vy - 18, 4, 0, TAU); g.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; disc2(g, vx + Math.cos(a) * 5, vy - 18 + Math.sin(a) * 5, .35, '#c89a3a'); }
    for (const s of [-1, 1]) { const ax = vx + s * 8.5, ay = vy; wash(g, r, gg => { gg.ellipse(ax, ay - 4, 1.6, 4, 0, 0, TAU); }, '#8ab0a8', .9); g.beginPath(); g.arc(ax, ay - 9, 1.2, 0, TAU); g.fillStyle = '#9ac0b6'; g.fill(); wobble(g, r, [ax, ay - 6, ax + s * 3, ay - 10, ax + s * 2, ay - 5], .3, '#5a8a80', .9); }
    // lamps on the quay, mooring posts, the bank's grass
    for (const x of [14, 120]) { wobble(g, r, [x, 150, x, 128], .6); wobble(g, r, [x - 2.5, 128, x + 2.5, 128, x + 2, 123, x - 2, 123, x - 2.5, 128], .4); }
    for (const x of [40, 80, 132]) { wash(g, r, gg => gg.rect(x - 1.5, 146, 3, 5), '#3a3036', .9); }
    bloom(g, r, 0, 138, 160, 6, '#7a8a5a', 30, .1);
    // edges pooled darker, like a sheet that was soaked
    const v = g.createRadialGradient(LW / 2, LH / 2, LH * .45, LW / 2, LH / 2, LW * .62); v.addColorStop(0, 'rgba(120,96,70,0)'); v.addColorStop(1, 'rgba(120,96,70,.28)'); g.fillStyle = v; g.fillRect(0, 0, LW, LH);
    // the fog: one soft watercolour sprite, reused
    fogS = K.off(160, 80); const f = fogS.getContext('2d'); for (let i = 0; i < 40; i++) { const x = 30 + r() * 100, y = 22 + r() * 36, rr = 10 + r() * 22, gr = f.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(244,240,232,.22)'); gr.addColorStop(1, 'rgba(244,240,232,0)'); f.fillStyle = gr; f.fillRect(0, 0, 160, 80); } }
  function disc2(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function free() { if (bg) bg.width = bg.height = 0; if (fogS) fogS.width = fogS.height = 0; bg = fogS = null; }
  function chart() { NOTES = SONGS.map(s => { const L = [], e = 30 / s.bpm; for (let i = 0; i < s.chart.length; i++) { const ch = s.chart[i]; if (ch === '.') continue; const ls = PAIR[ch] || [+ch]; for (const l of ls) L.push({ t: i * e, l, j: 0 }); } s.len = s.chart.length * e; return L; }); }

  // ---------------------------------------------------------------- sound: a church bell from five partials, the organ under it, the foghorn
  // a recorded bell (CC0, audio/tv/bells), pitched to the note: its nominal rings near midi 75 (about 627 Hz); the partials stand in without it
  const BELL0 = 75;
  function bell(m, v = .05, at = 0) { K.sfx.play(v < .02 ? 'bells/bell_hi' : m % 2 ? 'bells/bell_2' : 'bells/bell_1', { vol: v * 8, rate: Math.pow(2, (m - BELL0) / 12), at, fb: () => partials(m, v, at) }); }
  function partials(m, v, at) { const f = K.sfx.hz(m); for (const [p, a, d] of [[.5, .5, 2.4], [1, 1, 1.8], [1.2, .45, 1.2], [1.5, .3, 1], [2, .55, .9], [2.74, .2, .5], [4.1, .1, .3]]) K.sfx.tone(f * p, d, 'sine', v * a, at, 0, .003); }
  /* the chords on a real pipe organ (VCSL, CC0) once it's decoded, the notes held d s */
  function organ(ch, d) { if (K.sfx.instReady('organ')) { for (const n of ch) { const h = K.sfx.note('organ', n, { v: n === ch[0] ? .025 : .012 }); if (h && d < 2.6) setTimeout(() => h.stop(.3), d * 1000); } return; }
    for (const n of ch.slice(1)) { K.sfx.tone(K.sfx.hz(n), d, 'triangle', .012, 0, 0, .3); K.sfx.tone(K.sfx.hz(n) * 2.002, d, 'sine', .005, 0, 0, .3); } K.sfx.tone(K.sfx.hz(ch[0]), d, 'sine', .03, 0, 0, .2); }

  // ---------------------------------------------------------------- the run: 'lead' (count-in), 'song', 'port' (the ship docks, a model is hung), 'out' (the end)
  function startSong(i) { K.sfx.music.stop(2.2); si = i; const s = SONGS[i]; for (const n of NOTES[i]) n.j = 0; st = -4 * 60 / s.bpm - .3; fog = i ? .55 : .5; mode = 'song'; modeT = 0; lastBeat = -99; ban = 2.6; horn = 3; }
  function judge(n, d) { const a = Math.abs(d); n.j = a < .06 ? 1 : 2; if (n.j === 1) { nP++; score += 100 + combo * 2; fog -= .04; } else { nG++; score += 50 + combo; fog -= .022; } combo++; maxc = Math.max(maxc, combo); fog = Math.max(0, fog);
    jud = n.j === 1 ? 'Perfect' : d < 0 ? 'Early' : 'Late'; judT = .5; judL = n.l; }
  function miss(n) { n.j = 3; nM++; combo = 0; fog = Math.min(1, fog + .07); jud = 'Miss'; judT = .5; judL = n.l; K.sfx.play('shared/bdrum', { vol: .22, rate: 1.2, fb: () => K.sfx.noise(.1, 380, .03, 0, 'lowpass') }); }
  function ringFx(l, col) { SV[l] += (l % 2 ? -1 : 1) * 2.6; FLASH[l] = .25; for (const r of RING) if (r.l <= 0) { r.l = 1; r.x = LANES[l]; r.y = HIT + 14; r.col = col; break; } }
  function grade() { const a = nT ? (nP + nG * .6) / nT : 0; return a >= .95 ? 'S' : a >= .85 ? 'A' : a >= .7 ? 'B' : a >= .5 ? 'C' : 'D'; }
  const g = { overTitle: '', get score() { return score; },
    init() { if (!bg || q !== Math.min(3, Math.max(2, K.SC))) build(); if (!NOTES) chart(); score = 0; combo = 0; maxc = 0; nP = nG = nM = 0; nT = 0; for (const L of NOTES) nT += L.length; saved = 0; jud = ''; judT = 0; lore = ''; endWin = false;
      for (const r of RING) r.l = 0; for (let i = 0; i < 4; i++) SW[i] = SV[i] = FLASH[i] = 0; K.sfx.preload(['bells/bell_1', 'bells/bell_2', 'bells/bell_hi', 'traite/river', 'organ', 'bells/tick', 'bells/foghorn', 'shared/bdrum']); startSong(0); K.sfx.loop('traite/river', { id: 'sea', vol: .16, xf: 3, fb: { noise: true, filter: 380, vol: .018 } }); },
    exit() { K.sfx.loop('sea', null); K.sfx.music.stop(); free(); },
    press(k) { const l = k === 'KeyD' || k === 'ArrowLeft' ? 0 : k === 'KeyF' || k === 'ArrowDown' ? 1 : k === 'KeyJ' || k === 'ArrowUp' ? 2 : k === 'KeyK' || k === 'ArrowRight' ? 3 : -1; if (l < 0 || mode === 'out') return;
      const s = SONGS[si]; bell(s.bells[l], .045); ringFx(l, COLS[l]); if (mode !== 'song') return;
      let best = null, bd = 1; for (const n of NOTES[si]) if (!n.j && n.l === l) { const d = st - n.t; if (Math.abs(d) < .16 && Math.abs(d) < bd) { bd = Math.abs(d); best = n; } else if (n.t > st + .2) break; }
      if (best) { judge(best, st - best.t); burst(LANES[l], HIT, INK, best.j === 1 ? 10 : 6, 60, 80, 1.4); burst(LANES[l], HIT, COLS[l], 8, 50, 60, 2); } },
    step(dt) { if (!bg) build(); modeT += dt; ban -= dt; judT -= dt; for (const r of RING) if (r.l > 0) r.l -= dt * .9;
      for (let i = 0; i < 4; i++) { SV[i] += (-SW[i] * 60 - SV[i] * 3.2) * dt; SW[i] += SV[i] * dt; FLASH[i] = Math.max(0, FLASH[i] - dt); }
      for (const b of GULL) { b.x += b.v * dt; b.p += dt * 5; if (b.x > LW + 20) { b.x = -20; b.y = 20 + Math.random() * 50; } }
      const s = SONGS[si];
      if (mode === 'song') { st += dt; const beat = Math.floor(st / (60 / s.bpm));
        if (beat !== lastBeat) { lastBeat = beat; if (beat < 0) K.sfx.play('bells/tick', { vol: .18, fb: () => K.sfx.tone(1800, .03, 'triangle', .02) }); else if (st < s.len - 1) { if (beat % 4 === 0) { const ch = s.chords[(beat / 4 | 0) % s.chords.length]; organ(ch, 4 * 60 / s.bpm); bell(ch[0] + 12, .012); } } }
        for (const n of NOTES[si]) { if (n.j) continue; if (st - n.t > .16) miss(n); else break; }
        if (fog >= 1) { mode = 'out'; modeT = 0; endWin = false; lore = LOSE_LORE[(Math.random() * LOSE_LORE.length) | 0]; K.sfx.play('bells/foghorn', { vol: .4, rate: .9, fb: () => { K.sfx.tone(73, 2.4, 'sawtooth', .03, 0, 70, .3); K.sfx.tone(110, 2.4, 'sawtooth', .015, 0, 104, .3); } }); g._t = 'Lost in the fog'; }
        if ((horn -= dt) < 0) { horn = 9 + Math.random() * 6; if (fog > .45) K.sfx.play('bells/foghorn', { vol: .3 * fog, pan: Math.random() - .5, fb: () => { K.sfx.tone(82, 1.6, 'sawtooth', .012 * fog, 0, 80, .25); K.sfx.tone(123, 1.6, 'sawtooth', .006 * fog, 0, 120, .25); } }); }/* (a real diaphone foghorn: East Brother Island, Elwood P. Dowd, CC0) */
        if (st > s.len + .8) { mode = 'port'; modeT = 0; saved++; score += Math.round((1 - fog) * 500); SFX.level(); lore = si < 2 ? LORE[si] : WIN_LORE[(Math.random() * WIN_LORE.length) | 0]; [0, 1, 2, 3, 2, 3].forEach((l, i) => bell(s.bells[l], .03, i * .18)); } }
      else if (mode === 'port') { fog = Math.max(0, fog - dt * .3); if (modeT > .3) K.sfx.music.play('bells/bed', { vol: .4 });/* (a calm bed while the ship docks, fading out over the next count-in: never under a chart) */ if (modeT > 4.2) { if (si < 2) startSong(si + 1); else { mode = 'out'; modeT = 0; endWin = true; g._t = 'Grade ' + grade(); } } }
      else if (mode === 'out') { if (modeT > (endWin ? 1.2 : 2.6)) { this.overTitle = g._t; K.sfx.loop('sea', null); K.end(); } } },
    draw() { if (!bg) build(); scene(false); hud(); },
    attract(dt) { this._attract0(dt); },
    _attract0(dt) { if (!bg) build(); if (fog === undefined) { fog = .6; si = 0; st = 6; mode = 'song'; } for (let i = 0; i < 4; i++) { SV[i] += (-SW[i] * 60 - SV[i] * 3.2) * dt; SW[i] += SV[i] * dt; } if (Math.random() < dt * 1.4) SV[(Math.random() * 4) | 0] += 2;
      for (const b of GULL) { b.x += b.v * dt; b.p += dt * 5; if (b.x > LW + 20) b.x = -20; } scene(true); },
  };
  // ship progress: 0 far in the fog, 1 at the quay
  function shipP() { if (mode === 'port' || (mode === 'out' && endWin)) return 1; const s = SONGS[si]; return clamp(st / s.len, 0, 1); }
  function ship(p, a) { const x = lerp(356, 252, p), y = lerp(116, 152, p * p * .6 + p * .4), s = lerp(.22, .88, p), bob = Math.sin(K.t * 1.3) * .8 * s;
    c.save(); c.translate(x, y + bob); c.scale(s, s); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round';
    c.fillStyle = 'rgba(42,34,48,.18)'; c.beginPath(); c.ellipse(0, 3, 34, 3, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(92,60,44,.75)'; c.beginPath(); c.moveTo(-30, -6); c.lineTo(28, -6); c.quadraticCurveTo(36, -9, 38, -13); c.lineTo(30, 2); c.lineTo(-24, 2); c.quadraticCurveTo(-30, -1, -30, -6); c.fill();
    c.strokeStyle = INK; c.lineWidth = .7; c.stroke(); c.lineWidth = .35; c.beginPath(); c.moveTo(-28, -3); c.lineTo(32, -3); c.stroke();
    for (let k = -3; k <= 3; k++) { c.fillStyle = 'rgba(240,200,120,.8)'; c.fillRect(k * 7 - 1, -5.4, 1.6, 1.4); }
    for (const [mx, h] of [[-12, 44], [10, 50]]) { c.strokeStyle = INK; c.lineWidth = .8; c.beginPath(); c.moveTo(mx, -6); c.lineTo(mx, -6 - h); c.stroke();
      for (let k = 0; k < 3; k++) { const y0 = -6 - h + 6 + k * 13, w = 13 - k * 2 + 4; c.fillStyle = 'rgba(244,236,214,.85)'; c.beginPath(); c.moveTo(mx - w, y0); c.quadraticCurveTo(mx, y0 - 2, mx + w, y0); c.quadraticCurveTo(mx + w + 2, y0 + 6, mx + w, y0 + 11); c.lineTo(mx - w, y0 + 11); c.quadraticCurveTo(mx - w + 2, y0 + 6, mx - w, y0); c.fill(); c.lineWidth = .35; c.stroke(); } }
    c.lineWidth = .3; c.beginPath(); c.moveTo(-30, -6); c.lineTo(-12, -50); c.lineTo(10, -56); c.lineTo(38, -13); c.stroke(); c.fillStyle = '#c84a3a'; c.beginPath(); c.moveTo(10, -56); c.lineTo(18, -54); c.lineTo(10, -52); c.fill();
    c.restore(); c.globalAlpha = 1; return [x + 36 * s, y - 14 * s + bob]; }
  function bellShape(x, y, l, sw) { c.save(); c.translate(x, y); c.rotate(sw * .3); const cl = COLS[l], f = FLASH[l];
    c.fillStyle = 'rgba(42,34,48,.85)'; c.fillRect(-1.5, -6, 3, 5); c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(-6, -4, 0, -4.5); c.quadraticCurveTo(6, -4, 5, 0); c.fill();
    c.fillStyle = f > 0 ? '#e8c070' : '#b0844a'; c.globalAlpha = .9; c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(-8, 10, -10, 18); c.quadraticCurveTo(-12, 22, -14, 23); c.lineTo(14, 23); c.quadraticCurveTo(12, 22, 10, 18); c.quadraticCurveTo(8, 10, 5, 0); c.quadraticCurveTo(0, -3, -5, 0); c.fill();
    c.globalAlpha = .45; c.fillStyle = cl; c.beginPath(); c.ellipse(-3, 12, 4, 8, .1, 0, TAU); c.fill(); c.globalAlpha = .35; c.fillStyle = '#fff4d8'; c.beginPath(); c.ellipse(-5, 8, 1.4, 6, .15, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = INK; c.lineWidth = .6; c.stroke(); c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(-8, 10, -10, 18); c.quadraticCurveTo(-12, 22, -14, 23); c.lineTo(14, 23); c.quadraticCurveTo(12, 22, 10, 18); c.quadraticCurveTo(8, 10, 5, 0); c.quadraticCurveTo(0, -3, -5, 0); c.stroke();
    c.lineWidth = .35; c.beginPath(); c.moveTo(-11.5, 19.5); c.quadraticCurveTo(0, 21, 11.5, 19.5); c.stroke(); c.beginPath(); c.moveTo(-7, 6); c.quadraticCurveTo(0, 7, 7, 6); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(-sw * 10, 24, 2, 0, TAU); c.fill(); c.restore(); K.caps(KEYS[l], x, y + 17, 5.5, 'rgba(42,34,48,.75)', 1, 0); }
  function scene(attract) { c.imageSmoothingEnabled = true; c.drawImage(bg, 0, 0, LW, LH);
    // windows lit by candles, the statue's soft halo
    for (const [x, y] of [[73, 116], [93, 116], [113, 116], [145.5, 112], [155.5, 112]]) glow(x, y, 9, .35 + Math.sin(K.t * 3 + x) * .05);
    glow(150, 36, 16, .3);
    // gulls, small ink ticks
    c.strokeStyle = INK; c.lineWidth = .5; for (const b of GULL) { const w = Math.sin(b.p) * 2; c.beginPath(); c.moveTo(b.x - 4, b.y + w); c.quadraticCurveTo(b.x - 2, b.y - 1, b.x, b.y + .5); c.quadraticCurveTo(b.x + 2, b.y - 1, b.x + 4, b.y + w); c.stroke(); }
    // the moored boats at the quay foot
    for (const b of BOAT) { const y = b.y + Math.sin(K.t * 1.4 + b.x) * .8; c.fillStyle = 'rgba(110,70,50,.7)'; c.beginPath(); c.moveTo(b.x - 10, y - 2); c.quadraticCurveTo(b.x, y + 4, b.x + 10, y - 2); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = .4; c.stroke(); c.beginPath(); c.moveTo(b.x - 10, y - 2); c.lineTo(b.x - 22, 168); c.lineWidth = .25; c.stroke(); }
    // the ship and its lantern, through the fog
    const p = shipP(), f = fog === undefined ? .6 : fog; const [lx, ly] = ship(p, clamp(1 - f * .9, .08, 1) * (mode === 'out' && !endWin ? clamp(1 - modeT, 0, 1) : 1));
    // fog: veils over the river, drifting; their weight is the fog
    c.globalAlpha = 1; for (let i = 0; i < 9; i++) { const x = ((i * 61 + K.t * (3 + i % 3 * 2)) % (LW + 160)) - 20, y = 84 + (i % 4) * 22; c.globalAlpha = clamp(f * 1.6 - .1, 0, 1); c.drawImage(fogS, x - 80, y - 40, 220, 100); }
    if (!veil) { veil = c.createLinearGradient(110, 0, 210, 0); veil.addColorStop(0, 'rgba(242,237,226,0)'); veil.addColorStop(1, 'rgba(242,237,226,1)'); } c.globalAlpha = f * .55; c.fillStyle = veil; c.fillRect(110, 50, LW - 110, 166); c.globalAlpha = 1;
    const la = clamp(1.15 - f, .15, 1) * (mode === 'out' && !endWin ? clamp(1 - modeT * .7, 0, 1) : 1); glow(lx, ly, 26 * (.5 + p), la * .9); glow(lx, ly, 6, la); disc(lx, ly, 1 + p, '#fff2c0');
    // the ship models already hung, thanks for safe crossings
    for (let i = 0; i < (attract ? 0 : saved); i++) { const x = 312 + i * 24, sw = Math.sin(K.t * 1.1 + i) * .08; c.strokeStyle = INK; c.lineWidth = .3; c.beginPath(); c.moveTo(x, 15); c.lineTo(x + Math.sin(sw) * 16, 31); c.stroke(); c.save(); c.translate(x + Math.sin(sw) * 16, 32); c.rotate(-sw); c.scale(.22, .22); shipModel(); c.restore(); }
    // lanes, the yoke, the bells, the notes
    if (!attract) { c.strokeStyle = 'rgba(42,34,48,.22)'; c.lineWidth = .4; c.setLineDash([2, 3]); for (const x of LANES) { c.beginPath(); c.moveTo(x, TOP - 6); c.lineTo(x, HIT); c.stroke(); } c.setLineDash([]);
      c.strokeStyle = 'rgba(42,34,48,.5)'; c.lineWidth = .5; c.beginPath(); c.moveTo(LANES[0] - 18, HIT); c.lineTo(LANES[3] + 18, HIT); c.stroke(); }
    c.fillStyle = 'rgba(90,60,40,.85)'; c.beginPath(); c.moveTo(LANES[0] - 22, HIT + 2); c.lineTo(LANES[3] + 22, HIT + 2); c.lineTo(LANES[3] + 20, HIT + 6); c.lineTo(LANES[0] - 20, HIT + 6); c.fill(); c.strokeStyle = INK; c.lineWidth = .5; c.stroke();
    for (let l = 0; l < 4; l++) bellShape(LANES[l], HIT + 8, l, SW[l]);
    for (const r of RING) if (r.l > 0) { const k = 1 - r.l; c.globalAlpha = r.l * .7; c.strokeStyle = r.col; c.lineWidth = 1.2 * r.l; c.beginPath(); c.ellipse(r.x, r.y, 8 + k * 40, 3 + k * 14, 0, 0, TAU); c.stroke(); c.strokeStyle = INK; c.lineWidth = .3; c.beginPath(); c.ellipse(r.x, r.y, 6 + k * 46, 2 + k * 16, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    if (!attract && mode === 'song') { const L = NOTES[si]; for (const n of L) { if (n.j === 1 || n.j === 2) continue; const dt = n.t - st; if (dt > APP) break; if (dt < -.4) continue; const y = HIT - dt / APP * (HIT - TOP), x = LANES[n.l], a = n.j === 3 ? clamp(.6 + dt * 2, 0, .6) : clamp((APP - dt) * 3, 0, 1);
        c.globalAlpha = a * .7; c.fillStyle = COLS[n.l]; c.beginPath(); c.ellipse(x + .6, y + .4, 6, 5, .2, 0, TAU); c.fill(); c.globalAlpha = a; c.strokeStyle = INK; c.lineWidth = .7; c.beginPath(); c.ellipse(x, y, 6, 5, .2, 0, TAU); c.stroke();
        c.lineWidth = .6; c.beginPath(); c.moveTo(x + 5.6, y - 1); c.lineTo(x + 5.6, y - 14); c.quadraticCurveTo(x + 9, y - 11, x + 10, y - 8); c.stroke(); if (n.j === 3) { c.beginPath(); c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.stroke(); } } c.globalAlpha = 1; }
    if (!vig) { vig = c.createRadialGradient(LW / 2, LH / 2, LH * .4, LW / 2, LH / 2, LW * .66); vig.addColorStop(0, 'rgba(60,40,30,0)'); vig.addColorStop(1, 'rgba(60,40,30,.22)'); } c.fillStyle = vig; c.fillRect(0, 0, LW, LH);
    c.imageSmoothingEnabled = false; }
  function shipModel() { c.fillStyle = 'rgba(92,60,44,.9)'; c.beginPath(); c.moveTo(-30, -6); c.lineTo(28, -6); c.quadraticCurveTo(36, -9, 38, -13); c.lineTo(30, 2); c.lineTo(-24, 2); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    for (const [mx, h] of [[-12, 40], [10, 46]]) { c.beginPath(); c.moveTo(mx, -6); c.lineTo(mx, -6 - h); c.stroke(); c.fillStyle = 'rgba(244,236,214,.95)'; for (let k = 0; k < 3; k++) c.fillRect(mx - 12 + k * 2, -6 - h + 5 + k * 12, 24 - k * 4, 9); } }
  const WR = {};
  function wrapW(s, size, max) { const k = s + size; if (WR[k]) return WR[k]; c.font = 'italic 400 ' + size + 'px Fraunces, Georgia, serif'; const out = []; let l = ''; for (const x of s.split(' ')) { const t = l ? l + ' ' + x : x; if (c.measureText(t).width > max && l) { out.push(l); l = x; } else l = t; } if (l) out.push(l); return WR[k] = out; }
  function hud() { const s = SONGS[si]; K.hud(score, s.name.toUpperCase(), -1, K.hs.bells);
    if (combo >= 4 && mode === 'song') { K.serif(combo + '', 352, 196, 14, 'rgba(42,34,48,.75)', 1); K.caps('Combo', 352, 205, 4.6, 'rgba(42,34,48,.6)', 1, 1); }
    if (judT > 0 && jud) { c.globalAlpha = clamp(judT * 3, 0, 1); K.serif(jud, LANES[judL], HIT - 14 - (.5 - judT) * 14, 8, jud === 'Miss' ? '#a03a30' : jud === 'Perfect' ? '#2a2230' : '#5a4a5a', 1); c.globalAlpha = 1; }
    // fog gauge: a little lantern that brightens as the fog clears
    const f = fog; K.caps('Fog', 8, 30, 4.6, 'rgba(42,34,48,.6)', 0, 1); c.fillStyle = 'rgba(42,34,48,.15)'; c.fillRect(24, 27, 50, 2.4); c.fillStyle = f > .8 && K.blink(5) ? '#a03a30' : 'rgba(42,34,48,.55)'; c.fillRect(24, 27, 50 * f, 2.4);
    for (let i = 0; i < 3; i++) { const x = 312 + i * 24; if (i >= saved) { c.globalAlpha = .25; c.strokeStyle = INK; c.lineWidth = .3; c.beginPath(); c.moveTo(x, 15); c.lineTo(x, 22); c.stroke(); c.globalAlpha = 1; } }
    if (mode === 'song' && ban > 0) K.banner(s.name, ban, 'SHIP ' + (si + 1) + ' OF 3');
    if (mode === 'port' || mode === 'out') { const a = clamp(modeT * 2, 0, 1) * (mode === 'port' ? clamp((4.2 - modeT) * 2, 0, 1) : 1); if (lore) { const L = wrapW(lore, 9, 300); c.globalAlpha = a; c.fillStyle = 'rgba(239,230,210,.92)'; c.fillRect(0, mode === 'out' ? 170 : 40, LW, 14 + L.length * 11);
        if (mode === 'port') K.caps(si < 2 ? 'Safe in port' : 'The last ship is in', LW / 2, 50, 5.5, '#8a5a2a', 1, 2); for (let i = 0; i < L.length; i++) K.serif(L[i], LW / 2, (mode === 'out' ? 182 : 63) + i * 11, 9, INK, 1); c.globalAlpha = 1; } } }
  return g; }
