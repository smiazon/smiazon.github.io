// ============================================================================
//  1611 (Fanal, flat 2D, painterly): Place Royale at dusk, the trading camp Champlain cleared by the river where Montréal would begin
//  (today Pointe-à-Callière). Miko, a fur trader's dog, follows the master's scent across the camp (SPACE sniffs: the trail shows for a
//  moment, fresher scent brighter) and talks to the people there by walking up to them. Find the right canoe before nightfall, when
//  the canoes push off. The picture: parallax layers painted once into canvases with thousands of brush strokes (at up to 3× the
//  console's picture in X HD), a live dusk sky that runs gold to night with the time bar, river shimmer and mist, campfires and smoke.
//  Everything per frame is pooled; exit() frees the painted layers.
// ============================================================================
const TAU = Math.PI * 2;
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cl8 = v => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
function mix(a, b, k) { const A = hex(a), B = hex(b); return `rgb(${cl8(A[0] + (B[0] - A[0]) * k)},${cl8(A[1] + (B[1] - A[1]) * k)},${cl8(A[2] + (B[2] - A[2]) * k)})`; }
function jit(h, amt, r) { const A = hex(h), d = (r() - .5) * amt; return `rgb(${cl8(A[0] + d + (r() - .5) * amt * .5)},${cl8(A[1] + d + (r() - .5) * amt * .5)},${cl8(A[2] + d + (r() - .5) * amt * .5)})`; }

// brush strokes over a box: n strokes of length len and width wid near angle ang, colours picked from cols and jittered
function strokes(g, r, x0, y0, w, h, cols, n, len, wid, ang = 0, a = .5) { g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h, an = ang + (r() - .5) * .7, l = len * (.5 + r()); g.globalAlpha = a * (.45 + r() * .55); g.strokeStyle = jit(cols[(r() * cols.length) | 0], 26, r); g.lineWidth = wid * (.6 + r() * .8);
    g.beginPath(); g.moveTo(x - Math.cos(an) * l / 2, y - Math.sin(an) * l / 2); g.quadraticCurveTo(x + (r() - .5) * l * .3, y + (r() - .5) * l * .3, x + Math.cos(an) * l / 2, y + Math.sin(an) * l / 2); g.stroke(); } g.globalAlpha = 1; }
// a painted shape: the path, a base fill, strokes clipped inside it, a soft darker rim
function shape(g, r, path, bb, base, cols, n, len, wid, ang = 0, rim = 'rgba(20,16,24,.25)') { g.save(); g.beginPath(); path(g); g.fillStyle = base; g.fill(); g.clip(); strokes(g, r, bb[0], bb[1], bb[2], bb[3], cols, n, len, wid, ang, .55); g.restore();
  if (rim) { g.save(); g.beginPath(); path(g); g.strokeStyle = rim; g.lineWidth = .8; g.globalAlpha = .7; g.stroke(); g.restore(); } }
function dab(g, x, y, rx, ry, col, a) { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }

export function traite(K) { const { c, LW, LH, R, clamp, lerp, glow, disc, SFX, burst, float } = K;
  const W = 2400, HZ = 114, SH = 150, Y0 = 156, Y1 = 206, TIME = 110, PF = .2, PM = .55;
  const CAN = [560, 1120, 1700, 2230];
  // the people of the camp: where, who, how they look, and what they say
  const PEOPLE = [
    { x: 300, y: 172, who: 'Wendat trader', look: 'wendat', line: 'Kwe. We came down the river with furs from the north.' },
    { x: 640, y: 186, who: 'Anishinaabe canoe maker', look: 'anish', line: 'Kwey. Birchbark, cedar and spruce gum. That is a canoe.' },
    { x: 905, y: 168, who: 'Young interpreter', look: 'interp', line: 'I wintered with the Wendat to learn their language.' },
    { x: 1242, y: 190, who: 'Wendat elder', look: 'elder', line: 'Upriver the rapids roar. Few dare to run them.' },
    { x: 1525, y: 170, who: 'Samuel de Champlain', look: 'champ', line: 'This clearing I name Place Royale.' },
    { x: 1868, y: 188, who: 'Anishinaabe boy', look: 'boy', line: 'My uncle carved this stick for the ball game.' },
    { x: 2105, y: 168, who: 'Sailor', look: 'sailor', line: 'Our shallop came up from Tadoussac in May.' },
  ];
  const ITEMS = ['His pipe', 'A pewter cup', 'His glove', 'A knife sheath', 'A twist of tobacco', 'A trade bead'];
  const FIRES = [[338, 180], [1262, 182], [1985, 178]];
  const WIN_LORE = ['In 1642, Ville-Marie was founded on this same point.', 'Today this point is Pointe-à-Callière, the museum of the city’s birth.', 'Champlain named the island across the water for his wife, Hélène.'];
  const LOSE_LORE = ['The little river here now runs under Place d’Youville.', 'Long before Champlain, the island was Tiohtià:ke.', 'The furs went down to Tadoussac, then over the sea to become hats.'];
  // pools
  const SMOKE = Array.from({ length: 48 }, () => ({ l: 0, x: 0, y: 0, vx: 0, r: 0 })), WISP = Array.from({ length: 90 }, () => ({ l: 0, s: 0, o: 0, sp: 0 })), SHIM = Array.from({ length: 46 }, (_, i) => ({ x: Math.random() * LW, y: HZ + 2 + Math.pow(Math.random(), 1.6) * (SH - HZ - 4), w: 4 + Math.random() * 14, p: Math.random() * TAU }));
  const FLY = Array.from({ length: 22 }, (_, i) => ({ x: Math.random() * W, y: 120 + Math.random() * 80, p: Math.random() * TAU }));
  const PADDLE = [{ x: 300, y: 124, v: 6, s: .5 }, { x: 900, y: 130, v: -4, s: .6 }, { x: 1300, y: 121, v: 5, s: .42 }];
  // the run
  let q = 0, far = null, mid = null, gnd = null, skyKey = -1, skyG = null, water = null, score = 0, tick = 0;
  let mx = -999, my = 180, mvx, mfl, ph, cam, time, sniff, sniffCd, talkI, talked, found, path = [], plen = [], tot, wp, owner, fin, finT, finWin, lore, ban, loon, crack, music, item, it3;
  const SONG = { bpm: 66, swing: .1, vol: .5, lp: 2600, chords: [[50, 62, 66, 69], [47, 59, 62, 66], [43, 55, 59, 62], [45, 57, 61, 64]], pad: .01, arp: 'x...x...x.x.....', arpV: .016, arpType: 'triangle', bass: 'x.......x.......', bassV: .045, lead: [-1, -1, -1, -1, -1, -1, 2, -1, 1, -1, -1, -1, 0, -1, -1, -1], leadV: .02 };

  // ---------------------------------------------------------------- the painted layers (built once per picture scale)
  function layer(w, h) { const o = K.off(Math.ceil(w * q), Math.ceil(h * q)), g = o.getContext('2d'); g.scale(q, q); return [o, g]; }
  function build() { q = Math.min(3, Math.max(2, K.SC)); free();
    // FAR: Mount Royal upriver (right), the south shore's round hills, Île Sainte-Hélène, clouds
    const FW = LW + (W - LW) * PF; let [o, g] = layer(FW, 140), r = rng(1611); far = o;
    for (let i = 0; i < 9; i++) { const x = r() * FW, y = 18 + r() * 50, w = 50 + r() * 90; for (let k = 0; k < 26; k++) dab(g, x + (r() - .5) * w, y + (r() - .5) * 8, 8 + r() * 16, 3 + r() * 5, k % 3 ? '#fff3e4' : '#f2c6b8', .08 + r() * .08); }
    const hill = (x0, w, h, base, cols, seed) => { const rr = rng(seed); shape(g, rr, gg => { gg.moveTo(x0 - 10, HZ + 2); for (let i = 0; i <= 24; i++) { const k = i / 24, y = HZ - h * Math.pow(Math.sin(k * Math.PI), .8) * (1 + (rr() - .5) * .06); gg.lineTo(x0 + k * w, y); } gg.lineTo(x0 + w + 10, HZ + 2); gg.closePath(); }, [x0, HZ - h - 2, w, h + 4], base, cols, w * h / 14, 6, 1.6, -.3, null); };
    hill(-20, 160, 10, '#7d8ea6', ['#8a9ab2', '#6d7f9a', '#9aa6ba'], 3); hill(110, 70, 16, '#728aa2', ['#8296ae', '#61768f', '#a2acc0'], 4); hill(200, 120, 9, '#8293aa', ['#90a0b6', '#7488a0'], 5);
    // Mount Royal: broad, three summits, deep summer forest
    { const x0 = FW - 330, w = 250; r = rng(42); shape(g, r, gg => { gg.moveTo(x0, HZ + 3); gg.bezierCurveTo(x0 + 40, HZ - 20, x0 + 60, HZ - 44, x0 + 100, HZ - 50); gg.bezierCurveTo(x0 + 130, HZ - 54, x0 + 150, HZ - 46, x0 + 168, HZ - 47); gg.bezierCurveTo(x0 + 195, HZ - 48, x0 + 220, HZ - 30, x0 + w, HZ + 3); gg.closePath(); },
        [x0, HZ - 56, w, 60], '#4c6a5c', ['#3d5a4c', '#5c7a62', '#6a8466', '#33503f', '#7a8a6e'], 900, 5, 1.5, -1.2, 'rgba(30,40,40,.3)');
      for (let i = 0; i < 240; i++) { const k = r(), x = x0 + 30 + k * (w - 60), top = HZ - 50 * Math.pow(Math.sin(k * Math.PI), .7) + 3; g.globalAlpha = .5; g.fillStyle = jit('#2f4a3c', 20, r); g.beginPath(); g.moveTo(x, top - 3 - r() * 3); g.lineTo(x - 1.4, top + 1); g.lineTo(x + 1.4, top + 1); g.fill(); } g.globalAlpha = 1;
      for (let k = 0; k < 30; k++) dab(g, x0 + 20 + r() * (w - 40), HZ - 4 + r() * 5, 14 + r() * 20, 2 + r() * 2, '#dfe4ee', .12); }
    // the far shore and Île Sainte-Hélène, low and wooded
    r = rng(7); shape(g, r, gg => { gg.moveTo(0, HZ + 1); for (let x = 0; x <= FW; x += 6) gg.lineTo(x, HZ - 1.5 - Math.sin(x * .07) * .8 - r() * 1.4); gg.lineTo(FW, HZ + 3); gg.lineTo(0, HZ + 3); gg.closePath(); }, [0, HZ - 5, FW, 9], '#3e4c58', ['#4a5866', '#34424e', '#56606a'], 900, 4, 1, 0, null);
    { const x0 = 250, w = 150; r = rng(9); shape(g, r, gg => { gg.moveTo(x0, HZ + 6); gg.bezierCurveTo(x0 + 20, HZ - 6, x0 + 50, HZ - 13, x0 + 80, HZ - 12); gg.bezierCurveTo(x0 + 110, HZ - 11, x0 + 135, HZ - 4, x0 + w, HZ + 6); gg.closePath(); }, [x0, HZ - 16, w, 24], '#334538', ['#2a3c30', '#3e5442', '#4a5e48'], 500, 4, 1.4, -1.3, 'rgba(10,20,20,.3)');
      for (let i = 0; i < 90; i++) { const x = x0 + 10 + r() * (w - 20), k = (x - x0) / w, top = HZ - 12 * Math.sin(k * Math.PI) + 2; g.fillStyle = jit('#24362a', 16, r); g.globalAlpha = .7; g.beginPath(); g.moveTo(x, top - 4 - r() * 4); g.lineTo(x - 1.6, top + 1); g.lineTo(x + 1.6, top + 1); g.fill(); } g.globalAlpha = 1; }
    // MID: the shallop at anchor, tree clumps on the near bank's ends, a spit of reeds
    const MW = LW + (W - LW) * PM; [o, g] = layer(MW, 160); mid = o; r = rng(77);
    const tree = (x, y, h, kind) => { if (kind === 'pine') { for (let k = 0; k < 7; k++) { const yy = y - h + k * h / 8, ww = 3 + k * h / 22; shape(g, r, gg => { gg.moveTo(x, yy - h / 9); gg.lineTo(x - ww, yy + h / 7); gg.lineTo(x + ww, yy + h / 7); gg.closePath(); }, [x - ww, yy - h / 9, ww * 2, h / 4], '#24402e', ['#2e4c36', '#1c3424', '#3a5a40'], 30, 3, 1, 0.4, null); } g.fillStyle = '#3a2a1c'; g.fillRect(x - .8, y - h / 8, 1.6, h / 8); }
      else { g.strokeStyle = '#e8e2d4'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - h / 2, x - 1, y - h * .8); g.stroke(); for (let k = 0; k < 4; k++) { g.fillStyle = '#2a2620'; g.fillRect(x - .6, y - h * .15 - k * h * .14, 1.4, .6); }
        for (let k = 0; k < 40; k++) dab(g, x + (r() - .5) * h * .5, y - h * .75 + (r() - .5) * h * .45, 2 + r() * 3, 1.5 + r() * 2.5, r() < .5 ? '#5e8a4a' : '#7a9e56', .5); } };
    for (let i = 0; i < 16; i++) tree(8 + i * 9 + r() * 6, 148, 40 + r() * 34, r() < .7 ? 'pine' : 'birch');
    for (let i = 0; i < 18; i++) tree(MW - 150 + i * 8.5 + r() * 6, 148, 44 + r() * 40, r() < .65 ? 'pine' : 'birch');
    { const x = 560, y = 132; shape(g, r, gg => { gg.moveTo(x - 30, y - 4); gg.quadraticCurveTo(x - 26, y + 6, x - 14, y + 7); gg.lineTo(x + 22, y + 7); gg.quadraticCurveTo(x + 32, y + 4, x + 36, y - 6); gg.lineTo(x - 30, y - 4); gg.closePath(); }, [x - 32, y - 8, 70, 16], '#4a3222', ['#5a3e2a', '#3a2418', '#6a4a30'], 140, 5, 1, 0);
      g.fillStyle = '#c8a26a'; g.fillRect(x - 28, y - 5, 62, 1); g.strokeStyle = '#2a1c14'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 2, y - 4); g.lineTo(x + 2, y - 58); g.moveTo(x + 2, y - 50); g.lineTo(x + 30, y - 6); g.moveTo(x + 2, y - 52); g.lineTo(x - 26, y - 5); g.stroke();
      g.lineWidth = .4; g.beginPath(); g.moveTo(x - 12, y - 44); g.lineTo(x + 16, y - 44); g.stroke(); shape(g, r, gg => { gg.moveTo(x - 10, y - 46); gg.quadraticCurveTo(x + 2, y - 40, x + 14, y - 46); gg.lineTo(x + 13, y - 42); gg.quadraticCurveTo(x + 2, y - 37, x - 9, y - 42); gg.closePath(); }, [x - 10, y - 48, 26, 10], '#e6dcc4', ['#f2ead6', '#cfc2a4'], 30, 3, 1, 0, null);
      shape(g, r, gg => { gg.moveTo(x + 2, y - 58); gg.lineTo(x + 14, y - 55); gg.lineTo(x + 2, y - 53); gg.closePath(); }, [x + 2, y - 58, 12, 5], '#f4f0e6', ['#fff', '#e6e0d0'], 8, 2, .6, 0, null);
      dab(g, x + 2, y + 9, 36, 2.4, 'rgba(10,14,24,1)', .25); }
    for (let i = 0; i < 70; i++) { const x = 140 + r() * 60, y = 146 - r() * 3; g.strokeStyle = jit('#6a6a3a', 30, r); g.lineWidth = .6; g.globalAlpha = .8; g.beginPath(); g.moveTo(x, y + 4); g.quadraticCurveTo(x + 1, y - 4, x + (r() - .5) * 4, y - 6 - r() * 8); g.stroke(); } g.globalAlpha = 1;
    // GROUND: the clearing, the shore, the camp's still life (wigwams, hoops of beaver pelts, bundles, upturned canoes, stumps)
    [o, g] = layer(W, LH); gnd = o; r = rng(1642);
    { const gr = g.createLinearGradient(0, SH - 4, 0, LH); gr.addColorStop(0, '#6a6a42'); gr.addColorStop(.25, '#7a7a4a'); gr.addColorStop(.6, '#6a6438'); gr.addColorStop(1, '#4a4428'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, SH); for (let x = 0; x <= W; x += 10) g.lineTo(x, SH - 1 + Math.sin(x * .013) * 2.2 + r() * 1.2); g.lineTo(W, LH); g.lineTo(0, LH); g.closePath(); g.fill();
      g.save(); g.clip(); strokes(g, r, 0, SH, W, LH - SH, ['#7c8048', '#5e6a36', '#8c8450', '#9a8a54', '#4e5a30', '#a89660'], 9000, 6, 1.5, 0, .5); strokes(g, r, 0, SH + 10, W, LH - SH - 10, ['#5a6a2e', '#86904a', '#3e4a26'], 4000, 4, .9, -1.4, .45);
      // the trodden path, lighter earth wandering along the camp
      for (let x = 0; x < W; x += 3) { const y = 178 + Math.sin(x * .006) * 9 + Math.sin(x * .021) * 3; for (let k = 0; k < 3; k++) dab(g, x + r() * 3, y + (r() - .5) * 10, 3 + r() * 4, 1.2 + r() * 1.5, r() < .5 ? '#a89268' : '#b8a07a', .16); } g.restore(); }
    // the shore: wet sand, pebbles, the lapping line
    for (let x = 0; x < W; x += 2) { const y = SH - 1 + Math.sin(x * .013) * 2.2; dab(g, x, y + 1.5, 2.5, 1.2, '#5a5040', .35); if (r() < .3) dab(g, x + r() * 2, y + 3 + r() * 4, .8 + r() * 1.2, .6 + r() * .6, jit('#8a8478', 40, r), .8); }
    // the little river at the west end of the point (the left edge)
    shape(g, r, gg => { gg.moveTo(0, SH); gg.quadraticCurveTo(46, 170, 30, LH); gg.lineTo(0, LH); gg.closePath(); }, [0, SH, 50, LH - SH], '#4a5e74', ['#5a7088', '#3a4e64', '#8aa0b4'], 300, 6, 1, 1.3, 'rgba(230,240,250,.4)');
    const stump = (x, y) => { shape(g, r, gg => { gg.ellipse(x, y, 4.5, 2, 0, 0, TAU); gg.rect(x - 4.5, y, 9, 4); }, [x - 5, y - 2, 10, 7], '#6a4a2e', ['#7a5a36', '#4a3220', '#8a6a44'], 20, 2, .7, 1.5, null); dab(g, x, y, 3.4, 1.4, '#c8a878', .9); dab(g, x, y, 1.6, .6, '#8a6a44', .8); };
    for (let i = 0; i < 26; i++) stump(80 + r() * (W - 160), 160 + r() * 46);
    const wig = (x, y, w, h) => { dab(g, x, y + 1, w * .62, 3, '#1a1610', .35); shape(g, r, gg => { gg.moveTo(x - w / 2, y); gg.bezierCurveTo(x - w / 2, y - h * 1.15, x + w / 2, y - h * 1.15, x + w / 2, y); gg.closePath(); }, [x - w / 2, y - h, w, h], '#c8b894', ['#e2d6ba', '#b8a27c', '#d4c4a0', '#a08a66'], w * h / 3, 4, 1.4, 0);
      g.strokeStyle = 'rgba(60,40,24,.6)'; g.lineWidth = .5; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y, w / 2, h * .86 * k / 4 + h * .1, 0, Math.PI, TAU); g.stroke(); } for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * w / 6, y); g.quadraticCurveTo(x + k * w / 9, y - h * .9, x, y - h * .86); g.stroke(); }
      shape(g, r, gg => { gg.moveTo(x - w * .1, y); gg.quadraticCurveTo(x, y - h * .5, x + w * .1, y); gg.closePath(); }, [x - w * .1, y - h * .5, w * .2, h * .5], '#2a1e16', ['#1a120c', '#3a2a1c'], 10, 2, 1, 1.5, null);
      for (let k = 0; k < 6; k++) { g.strokeStyle = '#3a2a1a'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 4 + k * 1.6, y - h * .86); g.lineTo(x - 6 + k * 2.4, y - h - 4); g.stroke(); } };
    const hoop = (x, y, rr) => { g.strokeStyle = '#5a3c22'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, rr, rr * 1.08, 0, 0, TAU); g.stroke(); shape(g, r, gg => gg.ellipse(x, y, rr * .86, rr * .94, 0, 0, TAU), [x - rr, y - rr, rr * 2, rr * 2], '#7a4a2a', ['#8a5a34', '#6a3c20', '#a06a3c', '#5a3218'], rr * 10, 2.5, .9, 1.6, null);
      g.strokeStyle = 'rgba(230,210,170,.5)'; g.lineWidth = .3; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * rr * .86, y + Math.sin(a) * rr * .94); g.lineTo(x + Math.cos(a) * rr * 1.04, y + Math.sin(a) * rr * 1.12); g.stroke(); } };
    const rack = (x, y) => { g.strokeStyle = '#4a3220'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x - 20, y - 34); g.moveTo(x + 22, y); g.lineTo(x + 20, y - 34); g.moveTo(x - 24, y - 32); g.lineTo(x + 24, y - 32); g.stroke(); hoop(x - 11, y - 20, 8); hoop(x + 10, y - 21, 8.5); g.strokeStyle = '#2a1e14'; g.lineWidth = .4; g.beginPath(); g.moveTo(x - 11, y - 32); g.lineTo(x - 11, y - 29); g.moveTo(x + 10, y - 32); g.lineTo(x + 10, y - 30); g.stroke(); };
    const bundle = (x, y) => { for (let k = 0; k < 4; k++) { const yy = y - 4 - k * 4.2, xx = x + (k % 2) * 2 - 1; shape(g, r, gg => { gg.ellipse(xx, yy, 11 - k, 2.8, 0, 0, TAU); }, [xx - 11, yy - 3, 22, 6], k % 2 ? '#5a3a22' : '#6a4428', ['#7a5232', '#4a2e1a', '#8a6038'], 40, 2.2, .8, .2, null); } g.strokeStyle = '#c8b088'; g.lineWidth = .5; g.beginPath(); g.moveTo(x - 2, y - 18); g.lineTo(x - 2, y - 2); g.moveTo(x + 4, y - 18); g.lineTo(x + 4, y - 2); g.stroke(); };
    const upturned = (x, y) => { shape(g, r, gg => { gg.moveTo(x - 26, y - 1); gg.quadraticCurveTo(x - 30, y - 9, x - 24, y - 9); gg.quadraticCurveTo(x, y - 12, x + 24, y - 9); gg.quadraticCurveTo(x + 30, y - 9, x + 26, y - 1); gg.closePath(); }, [x - 30, y - 12, 60, 12], '#d8c49a', ['#e8d8b4', '#c4ac80', '#b89a6c'], 120, 4, 1, 0); g.strokeStyle = 'rgba(60,36,20,.7)'; g.lineWidth = .5; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x + k * 7, y - 1); g.lineTo(x + k * 7, y - 10); g.stroke(); } };
    const kettle = (x, y) => { g.strokeStyle = '#2a1e16'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x, y - 22); g.lineTo(x + 9, y); g.moveTo(x, y - 22); g.lineTo(x + 1, y - 26); g.stroke(); g.lineWidth = .4; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x, y - 12); g.stroke();
      shape(g, r, gg => { gg.moveTo(x - 5, y - 12); gg.lineTo(x + 5, y - 12); gg.quadraticCurveTo(x + 6, y - 4, x, y - 4); gg.quadraticCurveTo(x - 6, y - 4, x - 5, y - 12); gg.closePath(); }, [x - 6, y - 12, 12, 8], '#b4622a', ['#d8843a', '#8a4420', '#e8a050'], 20, 2, .6, 0, null); };
    const wood = (x, y) => { for (let k = 0; k < 9; k++) { const yy = y - 2 - (k / 3 | 0) * 2.6, xx = x + (k % 3) * 3 + (k / 3 | 0) * 1.5; dab(g, xx, yy, 1.4, 1.3, '#c8a070', 1); g.strokeStyle = '#5a3a22'; g.lineWidth = .3; g.beginPath(); g.arc(xx, yy, 1.4, 0, TAU); g.stroke(); } };
    const garden = (x, y) => { for (let k = 0; k < 5; k++) { dab(g, x + k * 9, y, 4, 1.2, '#4a3620', .7); for (let j = 0; j < 4; j++) { g.strokeStyle = '#6a9a40'; g.lineWidth = .7; g.beginPath(); g.moveTo(x + k * 9 - 2 + j * 1.4, y); g.lineTo(x + k * 9 - 3 + j * 1.8, y - 4 - r() * 3); g.stroke(); } } };
    for (const [x, w, h] of [[200, 40, 30], [470, 46, 34], [760, 38, 28], [1060, 50, 36], [1400, 42, 30], [1640, 36, 26], [1980, 48, 34], [2310, 40, 30]]) wig(x, 158, w, h);
    for (const x of [380, 990, 1600, 2050]) rack(x, 160); for (const x of [258, 700, 1320, 1770, 2200]) bundle(x, 162); for (const x of [120, 860, 1450, 2140]) upturned(x, 165);
    for (const [x, y] of FIRES) { kettle(x + 16, y - 1); wood(x - 22, y + 2); dab(g, x, y + 1, 10, 3, '#2a2018', .6); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; dab(g, x + Math.cos(a) * 8, y + Math.sin(a) * 2.6, 1.8, 1.1, jit('#7a7468', 30, r), 1); } }
    garden(1560, 160);
    // the forest's edges, tall pines framing the camp
    for (let i = 0; i < 26; i++) { const left = i < 13, x = left ? 6 + (i % 13) * 7 + r() * 8 - 40 : W - 70 + (i % 13) * 7 + r() * 8 + 20, h = 90 + r() * 70, y = 158 + r() * 4;
      for (let k = 0; k < 10; k++) { const yy = y - h + k * h / 11, ww = 3 + k * h / 34; shape(g, r, gg => { gg.moveTo(x, yy - h / 12); gg.lineTo(x - ww, yy + h / 9); gg.lineTo(x + ww, yy + h / 9); gg.closePath(); }, [x - ww, yy - h / 12, ww * 2, h / 5], '#1e3a28', ['#2a4a32', '#14301e', '#365a3c'], 26, 3, 1.1, .3, null); } }
  }
  function free() { for (const o of [far, mid, gnd]) if (o) { o.width = o.height = 0; } far = mid = gnd = null; }

  // ---------------------------------------------------------------- figures, painted live (small, soft-edged, two tones lit from the setting sun)
  const LOOK = {
    wendat: { skin: '#a8724a', hair: '#1a1410', top: '#8a6040', top2: '#6a4428', leg: '#6a4a30', robe: '#4a3222', braid: 1 },
    anish: { skin: '#a06a44', hair: '#18120e', top: '#9a7448', top2: '#7a5432', leg: '#7a5432', dress: 1, braid: 2, beads: '#c8483a' },
    interp: { skin: '#e0b090', hair: '#5a3a1e', top: '#e6dcc6', top2: '#c4b498', leg: '#4a4a5a', sash: '#b83a2a', cap: '#8a2a24' },
    elder: { skin: '#9a6a46', hair: '#c8c4bc', top: '#6a4a30', top2: '#4a3220', robe: '#5a3c24', seated: 1, braid: 1 },
    champ: { skin: '#e2b494', hair: '#6a4a2a', top: '#3a3a4a', top2: '#2a2a36', leg: '#3a3036', hat: '#2a221c', beard: 1, collar: 1 },
    boy: { skin: '#a8724a', hair: '#16100c', top: '#9a7a50', top2: '#7a5a36', leg: '#8a6a44', small: 1, stick: 1 },
    sailor: { skin: '#d8a888', hair: '#3a2a1a', top: '#d8d0bc', top2: '#a89a80', leg: '#5a4e44', cap: '#3a4a6a', beard: 1 },
    padW: { skin: '#a46e48', hair: '#18120e', top: '#7a5a3a', top2: '#5a3e26', leg: '#6a4a30', braid: 1, paddle: 1 },
    padA: { skin: '#9e6a44', hair: '#16100c', top: '#8a6a42', top2: '#6a4a2c', leg: '#6a4a30', braid: 1, paddle: 1 },
    padF: { skin: '#dcac8a', hair: '#4a3018', top: '#d8ccb0', top2: '#b0a084', leg: '#4a4038', cap: '#b83a2a', sash: '#2a5a8a', paddle: 1 },
    owner: { skin: '#dcaa86', hair: '#5a3a1a', top: '#3a5a7a', top2: '#2a4460', leg: '#4a3a2e', cap: '#c8382c', sash: '#c8a040', paddle: 1, beard: 1 },
  };
  function fig(x, y, L, face, s = 1, wave = 0) { const t = K.t, b = Math.sin(t * 2 + x) * .35, h = (L.small ? 20 : 28) * s, f = face < 0 ? -1 : 1;
    c.globalAlpha = .35; c.fillStyle = '#14100c'; c.beginPath(); c.ellipse(x, y, 7 * s, 1.8 * s, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    if (L.seated) { c.fillStyle = L.robe; c.beginPath(); c.ellipse(x, y - 5 * s, 9 * s, 6 * s, 0, Math.PI, TAU); c.fill(); c.fillStyle = L.top2; c.beginPath(); c.moveTo(x - 6 * s, y - 5 * s); c.lineTo(x - 4 * s, y - 17 * s + b); c.lineTo(x + 4 * s, y - 17 * s + b); c.lineTo(x + 6 * s, y - 5 * s); c.fill();
      c.fillStyle = L.robe; c.beginPath(); c.moveTo(x - 7 * s, y - 6 * s); c.quadraticCurveTo(x - 8 * s, y - 16 * s, x - 3 * s, y - 18 * s + b); c.lineTo(x + 2 * s, y - 16 * s); c.lineTo(x - 1 * s, y - 6 * s); c.fill();
      head(x, y - 20 * s + b, s, L, f); if (wave) pipe(x + 5 * s * f, y - 19 * s + b); return; }
    const top = y - h + b, legW = 2 * s, step = 0; c.fillStyle = L.leg; c.fillRect(x - 3.2 * s, y - h * .4, legW, h * .4 - .5); c.fillRect(x + 1.2 * s, y - h * .4, legW, h * .4 - .5);
    c.fillStyle = '#3a2a1c'; c.fillRect(x - 3.6 * s, y - 1.2, 3 * s, 1.4); c.fillRect(x + .8 * s, y - 1.2, 3 * s, 1.4);
    c.fillStyle = L.top2; c.beginPath(); c.moveTo(x - 5 * s, y - h * (L.dress ? .08 : .36)); c.lineTo(x - 4 * s, top + 7 * s); c.lineTo(x + 4 * s, top + 7 * s); c.lineTo(x + 5 * s, y - h * (L.dress ? .08 : .36)); c.closePath(); c.fill();
    c.fillStyle = L.top; c.beginPath(); c.moveTo(x - 4.6 * s * f * 0 - (f > 0 ? 1 : 5) * s, y - h * (L.dress ? .08 : .36)); c.lineTo(x - (f > 0 ? 0 : 4) * s, top + 7 * s); c.lineTo(x + (f > 0 ? 4 : 0) * s, top + 7 * s); c.lineTo(x + (f > 0 ? 5 : 1) * s, y - h * (L.dress ? .08 : .36)); c.closePath(); c.fill();
    if (L.robe) { c.fillStyle = L.robe; c.beginPath(); c.moveTo(x - 5.4 * s, top + 7 * s); c.lineTo(x - 6 * s, y - h * .3); c.lineTo(x - 2 * s, y - h * .34); c.lineTo(x - 1 * s, top + 7 * s); c.fill(); }
    if (L.sash) { c.fillStyle = L.sash; c.fillRect(x - 4.6 * s, y - h * .44, 9.2 * s, 1.6 * s); }
    if (L.beads) { c.fillStyle = L.beads; for (let k = -2; k <= 2; k++) c.fillRect(x + k * 1.6 * s - .4, top + 8 * s, .9, .9); }
    if (L.collar) { c.fillStyle = '#efe6d4'; c.beginPath(); c.ellipse(x, top + 7 * s, 4.4 * s, 1.4 * s, 0, 0, TAU); c.fill(); }
    // arms: one hanging, one raised when talking
    c.strokeStyle = L.top2; c.lineWidth = 1.8 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 4 * s * f, top + 8 * s); c.lineTo(x - 5 * s * f, top + 15 * s); c.stroke();
    c.beginPath(); c.moveTo(x + 4 * s * f, top + 8 * s); if (wave) c.lineTo(x + 8 * s * f, top + 5 * s + Math.sin(t * 6) * 1.2); else c.lineTo(x + 5 * s * f, top + 15 * s); c.stroke();
    if (L.stick) { c.strokeStyle = '#8a6a3a'; c.lineWidth = .8; c.beginPath(); c.moveTo(x - 5 * s * f, top + 15 * s); c.lineTo(x - 9 * s * f, top - 2); c.stroke(); c.beginPath(); c.arc(x - 9.5 * s * f, top - 4, 2.2, 0, TAU); c.stroke(); }
    if (L.paddle) { c.strokeStyle = '#a07a48'; c.lineWidth = .9; c.beginPath(); c.moveTo(x - 6 * s * f, top + 1); c.lineTo(x - 7 * s * f, y - 3); c.stroke(); c.fillStyle = '#a07a48'; c.beginPath(); c.ellipse(x - 7.2 * s * f, y - 5, 1.6, 4, 0, 0, TAU); c.fill(); }
    head(x, top + 3 * s, s, L, f); }
  function head(x, y, s, L, f) { c.fillStyle = L.skin; c.beginPath(); c.arc(x, y, 3.2 * s, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,220,180,.25)'; c.beginPath(); c.arc(x + 1 * s * f, y - .6, 1.6 * s, 0, TAU); c.fill();
    c.fillStyle = L.hair; c.beginPath(); c.arc(x - .6 * f, y - .8 * s, 3.3 * s, Math.PI * .95, Math.PI * 2.05); c.fill(); c.fillRect(x - (f > 0 ? 3.3 : -1.6) * s, y - 1, 1.7 * s, 4 * s);
    if (L.braid) { c.fillRect(x - 3 * s * f - .7, y + 1, 1.4 * s, 6 * s * (L.braid === 2 ? 1.3 : 1)); if (L.braid === 2) c.fillRect(x + 2 * s * f - .7, y + 1, 1.4 * s, 7.5 * s); }
    if (L.beard) { c.fillStyle = L.hair; c.beginPath(); c.ellipse(x + 1 * f, y + 2.4 * s, 2.2 * s, 1.8 * s, 0, 0, Math.PI); c.fill(); }
    if (L.hat) { c.fillStyle = L.hat; c.beginPath(); c.ellipse(x, y - 2.4 * s, 6.5 * s, 1.5 * s, 0, 0, TAU); c.fill(); c.fillRect(x - 2.8 * s, y - 6 * s, 5.6 * s, 3.6 * s); c.fillStyle = '#e8e0d0'; c.beginPath(); c.moveTo(x + 2 * s, y - 5.5 * s); c.quadraticCurveTo(x + 7 * s, y - 10 * s, x + 4 * s, y - 4 * s); c.fill(); }
    if (L.cap) { c.fillStyle = L.cap; c.beginPath(); c.moveTo(x - 3.4 * s, y - 1.4 * s); c.quadraticCurveTo(x, y - 5 * s, x + 3.4 * s, y - 1.4 * s); c.quadraticCurveTo(x - 4 * f * s, y - 5 * s, x - 6 * f * s, y - .5 * s); c.closePath(); c.fill(); }
    c.fillStyle = '#1a100a'; c.fillRect(x + 1.4 * s * f - .35, y - .4, .8, .8); }
  function pipe(x, y) { c.strokeStyle = '#3a2418'; c.lineWidth = .7; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x + 2, y + 1); c.stroke(); disc(x + 2.4, y + .4, .9, '#5a3820'); }
  // Miko, a trader's dog of 1611: red fawn, a red wool cap, a leather collar; feet on y
  function dog(x, y, s, flip, ph, sit) { c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); const l = sit ? 0 : Math.sin(ph) * 3;
    c.globalAlpha = .35; c.fillStyle = '#100c08'; c.beginPath(); c.ellipse(2, 0, 12, 2, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#a85a2c'; for (const [lx, o] of [[-7, l], [-3, -l], [5, -l], [9, l]]) c.fillRect(lx + o * .3, -6, 2.4, 6);
    c.fillStyle = '#c8703a'; c.beginPath(); c.ellipse(1, -10, 11, 5.5, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,214,160,.35)'; c.beginPath(); c.ellipse(2, -13, 8, 2, 0, 0, TAU); c.fill(); c.fillStyle = '#f0d4b4'; c.beginPath(); c.ellipse(4, -6.5, 6, 1.6, 0, 0, TAU); c.fill();
    c.strokeStyle = '#c8703a'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, -11); c.quadraticCurveTo(-15, -16 + l * .5, -13, -19 + Math.sin(K.t * 9) * (sit ? 1.5 : .5)); c.stroke();
    c.fillStyle = '#c8703a'; c.beginPath(); c.ellipse(12, -16, 5.5, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(17, -14.5, 3.6, 2.6, 0, 0, TAU); c.fillStyle = '#f0d4b4'; c.fill();
    c.fillStyle = '#16100c'; c.beginPath(); c.arc(20.3, -15, 1, 0, TAU); c.fill(); c.beginPath(); c.arc(14, -17.5, .8, 0, TAU); c.fill(); c.fillStyle = '#7a3a1c'; c.beginPath(); c.ellipse(9, -15, 1.8, 3.6, .3, 0, TAU); c.fill();
    c.fillStyle = '#5a3a1c'; c.fillRect(7.5, -12.5, 4, 1.6); c.fillStyle = '#c8a040'; c.fillRect(9, -11.4, 1.2, 1.2);
    c.fillStyle = '#c8302c'; c.beginPath(); c.ellipse(12, -20, 5, 3.2, 0, Math.PI, TAU); c.fill(); c.beginPath(); c.moveTo(8, -21); c.quadraticCurveTo(7, -26, 3, -24); c.lineTo(9, -22); c.fill(); c.fillStyle = '#e8dcc4'; c.fillRect(7, -20.2, 10, 1.3); c.restore(); }
  function canoe(x, y, s, glide) { c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = .4; c.fillStyle = '#0a0c14'; c.beginPath(); c.ellipse(0, 2, 32, 2.6, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#cdb68a'; c.beginPath(); c.moveTo(-34, -8); c.quadraticCurveTo(-30, 2, -20, 2); c.lineTo(20, 2); c.quadraticCurveTo(30, 2, 34, -8); c.quadraticCurveTo(28, -3, 22, -3); c.lineTo(-22, -3); c.quadraticCurveTo(-28, -3, -34, -8); c.fill();
    c.fillStyle = '#a88a5c'; c.beginPath(); c.moveTo(-22, -3); c.lineTo(22, -3); c.lineTo(20, 0); c.lineTo(-20, 0); c.fill(); c.strokeStyle = '#5a3a22'; c.lineWidth = .7; c.beginPath(); c.moveTo(-34, -8); c.quadraticCurveTo(-28, -3, -22, -3); c.lineTo(22, -3); c.quadraticCurveTo(28, -3, 34, -8); c.stroke();
    c.strokeStyle = 'rgba(70,44,26,.6)'; c.lineWidth = .35; for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(k * 6, -3); c.lineTo(k * 6 + .5, 2); c.stroke(); } c.fillStyle = '#7a4a2a'; c.fillRect(-6, -6, 5, 3); c.fillRect(4, -5.5, 4, 2.5); c.restore(); }

  // ---------------------------------------------------------------- the round
  function plan() { const vis = [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - .5).slice(0, 3); owner = 1 + ((Math.random() * 3) | 0); if (Math.random() < .25) owner = 0;
    const cx = CAN[owner]; vis.sort((a, b) => Math.abs(PEOPLE[b].x - cx) - Math.abs(PEOPLE[a].x - cx));/* the farthest first: the trail wanders, then heads for the canoe */
    path.length = 0; path.push({ x: 130, y: 182, v: -1 }); const its = ITEMS.slice().sort(() => Math.random() - .5);
    for (let i = 0; i < vis.length; i++) { const p = PEOPLE[vis[i]]; path.push({ x: p.x + (Math.random() < .5 ? -18 : 18), y: clamp(p.y + R(-8, 10), Y0 + 4, Y1 - 2), v: vis[i], item: its[i], got: false }); }
    path.push({ x: cx, y: Y0 + 2, v: -2 }); plen.length = 0; tot = 0; for (let i = 0; i < path.length; i++) { if (i) tot += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y); plen.push(tot); } }
  function at(s, o) { s = clamp(s, 0, tot); let i = 1; while (i < path.length - 1 && plen[i] < s) i++; const a = path[i - 1], b = path[i], k = (s - plen[i - 1]) / Math.max(1, plen[i] - plen[i - 1]);
    o.x = a.x + (b.x - a.x) * k + Math.sin(s * .05) * 6; o.y = a.y + (b.y - a.y) * k + Math.sin(s * .031) * 3; return o; }
  const P0 = { x: 0, y: 0 }, P1 = { x: 0, y: 0 };
  function hint(i) { for (let k = 1; k < path.length - 1; k++) if (path[k].v === i) { const nx = path[k + 1].x; return Math.abs(nx - PEOPLE[i].x) < 30 ? 'Your master was here, then went down to the water.' : 'Your master was here, then went ' + (nx > PEOPLE[i].x ? 'upriver.' : 'downriver.'); } return 'I have not seen your master.'; }
  function finish(win) { fin = true; finT = 0; finWin = win; lore = (win ? WIN_LORE : LOSE_LORE)[(Math.random() * 3) | 0]; K.sfx.music.stop(); beds(null);
    if (win) { SFX.bark(); SFX.gold(); K.sfx.chordR('harp', [62, 66, 69, 74], { v: .035, at: .2, arp: .07, fb: () => K.sfx.chord([62, 66, 69, 74], 2.4, .03, .2, 'sine', .2) }); } else K.sfx.chordR('harp', [50, 53, 57], { v: .04, arp: .1, fb: () => K.sfx.chord([50, 53, 57], 2.6, .03, 0, 'sine', .4) }); }/* (a folk harp: VCSL, CC0) */
  // the recordings (CC0): the woods, the river, the campfires, a tavern tune for the camp; the synth stands in for any that isn't here
  function beds(on) { K.sfx.loop('traite/river', on ? { id: 'river', vol: .26, xf: 3, fb: { noise: true, filter: 420, vol: .02 } } : null); if (!on) K.sfx.loop('river', null);
    K.sfx.loop('traite/forest', on ? { vol: .4, xf: 3 } : null); if (!on) K.sfx.loop('traite/fire', null); }
  function reset() { mx = 130; my = 182; mvx = 0; mfl = false; ph = 0; cam = 0; time = TIME; sniff = 0; sniffCd = 0; talkI = -1; talked = 0; found = 0; fin = false; finT = 0; ban = 3; loon = 6; crack = 0; music = false; item = ''; it3 = 0;
    for (const s of SMOKE) s.l = 0; for (const w of WISP) w.l = 0; for (const p of PEOPLE) p.met = false; plan(); }
  const g = { overTitle: '', get score() { return score; },
    init() { if (!gnd || q !== Math.min(3, Math.max(2, K.SC))) build(); reset(); score = 0; K.sfx.preload(['traite/forest', 'traite/river', 'traite/fire', 'traite/step', 'traite/loon', 'traite/clock', 'shared/sniff', 'harp', 'psalt']); },
    exit() { beds(null); K.sfx.music.stop(); free(); },
    press(k) { if (fin) return; if (k === 'Space' && sniffCd <= 0) { sniff = 2.6; sniffCd = 3.4; K.sfx.play('shared/sniff', { vol: .25, fb: () => { K.sfx.noise(.18, 2200, .03, 0, 'bandpass', 2); K.sfx.noise(.18, 2600, .03, .22, 'bandpass', 2); K.sfx.noise(.25, 2000, .03, .44, 'bandpass', 2); } });
        let best = 0, bd = 1e9; for (let s = 0; s <= tot; s += 8) { at(s, P0); const d = Math.hypot(P0.x - mx, (P0.y - my) * 2); if (d < bd) { bd = d; best = s; } }
        let n = 0; for (const w of WISP) { if (n > 70) break; const s = best - 160 + n * 5.2; if (s < 0 || s > tot) { n++; continue; } w.l = 2.6; w.s = s; w.o = (Math.random() - .5) * 4; w.sp = 10 + Math.random() * 8; n++; } } },
    step(dt) { if (!gnd) build(); const T = time / TIME; ban -= dt;
      if (!fin) K.sfx.music.play('traite/music', { vol: .5, fb: SONG }); if (!music && !fin) { music = true; beds(true); }
      if (fin) { finT += dt; if (finWin) { const k = Math.min(1, finT / .7); mx = lerp(mx, CAN[owner] + 6, k * .2); my = lerp(my, SH + 1, k * .2); } if (!finWin && finT > .9 && finT - dt <= .9) SFX.bark(); if (finT > 4.2) { this.overTitle = finWin ? 'Aboard at dusk' : 'Left on the shore'; K.end(); } stepFx(dt); return; }
      time -= dt; if (time <= 0) { time = 0; finish(false); return; }
      const ax = K.hx(), ay = K.hy(); mvx = lerp(mvx, ax * 78, Math.min(1, dt * 10)); mx = clamp(mx + mvx * dt, 60, W - 60); my = clamp(my + ay * 46 * dt, Y0, Y1); if (ax) mfl = ax < 0; ph += (Math.abs(mvx) + Math.abs(ay) * 30) * dt * .16;
      if ((Math.abs(mvx) > 20 || ay) && ((ph * 1.6) | 0) !== it3) { it3 = (ph * 1.6) | 0; K.sfx.play('traite/step', { vol: .14, rate: K.R(1.05, 1.25), fb: () => K.sfx.step(.012, true) }); }/* (steps on twigs: BigSoundBank, CC0) */
      cam = lerp(cam, clamp(mx - LW * .45 + (mfl ? -40 : 40), 0, W - LW), Math.min(1, dt * 3)); sniff = Math.max(0, sniff - dt); sniffCd -= dt;
      // talk: the nearest person within reach
      let ti = -1, td = 1e9; for (let i = 0; i < PEOPLE.length; i++) { const p = PEOPLE[i], d = Math.hypot(p.x - mx, (p.y - my) * 1.6); if (d < 38 && d < td) { td = d; ti = i; } }
      for (let i = 0; i < 4; i++) { const d = Math.hypot(CAN[i] + 10 - mx, (SH + 8 - my) * 1.6); if (d < 36 && d < td) { td = d; ti = 10 + i; } }
      if (ti !== talkI) { talkI = ti; if (ti >= 0 && ti < 10) { const p = PEOPLE[ti]; if (!p.met) { p.met = true; talked++; score += 20; } K.sfx.chordR('psalt', [74, 79], { v: .03, arp: .08, fb: () => { K.sfx.pluck(74, .25, .03); K.sfx.pluck(79, .35, .025, .08); } }); } else if (ti >= 10 && ti - 10 !== owner) K.sfx.note('psalt', 62, { v: .03, fb: () => K.sfx.pluck(62, .3, .03) }); }/* (a plucked psaltery: VCSL, CC0) */
      if (ti - 10 === owner) { score += Math.ceil(time) * 10 + 500; finish(true); return; }
      for (let i = 1; i < path.length - 1; i++) { const w = path[i]; if (!w.got && Math.hypot(w.x - mx, (w.y - my) * 1.6) < 16) { w.got = true; found++; score += 100; SFX.bone(); burst(w.x - cam, w.y - 10, '#f4dca0', 10, 50); float(w.x - cam, w.y - 22, w.item); } }
      if ((loon -= dt) < 0) { loon = R(9, 16); const v = .018; K.sfx.play('traite/loon', { vol: .18, pan: R(-.6, .6), fb: () => { K.sfx.tone(620, .5, 'sine', v, 0, 880, .12); K.sfx.tone(880, .9, 'sine', v, .5, 700, .2); K.sfx.tone(700, .7, 'sine', v * .7, 1.45, 940, .2); } }); }/* (common loons on Yellowstone Lake: NPS, public domain) */
      { let nd = 1e9; for (const [fx] of FIRES) nd = Math.min(nd, Math.abs(fx - mx)); K.sfx.loop('traite/fire', nd < 170 ? { vol: .55 * (1 - nd / 170), xf: .8 } : null); }
      if (!K.sfx.has('traite/fire') && (crack -= dt) < 0) { crack = R(.08, .4); let nd = 1e9; for (const [fx] of FIRES) nd = Math.min(nd, Math.abs(fx - mx)); if (nd < 160) K.sfx.noise(.03, 3000 + Math.random() * 2000, .02 * (1 - nd / 160), 0, 'highpass', 1); }
      if (T < .2 && (tick -= dt) < 0) { tick = 3; K.sfx.play('traite/clock', { vol: .25, fb: () => { K.sfx.pluck(55, .9, .03, 0, 'sine'); K.sfx.pluck(62, .9, .02, .05, 'sine'); } }); K.sfx.play('traite/clock', { vol: .18, rate: .9, at: .5 }); }/* (a mechanical metronome: BigSoundBank, CC0) */
      stepFx(dt); },
    draw() { if (!gnd) build(); scene(time / TIME, cam); hudDraw(); },
    attract(dt) { this._attract0(dt); },
    _attract0(dt) { if (!gnd) build(); if (!this._a) { this._a = { cam: 300, t: 0 }; for (const p of PEOPLE) p.met = false; } const a = this._a; a.t += dt; a.cam = 200 + (Math.sin(a.t * .05 - 1.2) * .5 + .5) * (W - LW - 400); stepFx(dt);
      const om = mx; mx = -999; scene(.55, a.cam, true); mx = om; },
  };
  function stepFx(dt) { for (const [fx, fy] of FIRES) if (Math.random() < dt * 9) for (const s of SMOKE) if (s.l <= 0) { s.l = 3 + Math.random() * 2; s.x = fx + R(-2, 2); s.y = fy - 6; s.vx = R(3, 9); s.r = 2; break; }
    for (const s of SMOKE) if (s.l > 0) { s.l -= dt; s.y -= 12 * dt; s.x += s.vx * dt; s.r += 3 * dt; }
    for (const w of WISP) if (w.l > 0) { w.l -= dt; w.s += w.sp * dt; }
    for (const p of PADDLE) { p.x += p.v * dt; if (p.x > LW + (W - LW) * PM + 40) p.x = -40; if (p.x < -40) p.x = LW + (W - LW) * PM + 40; } }

  // the whole picture at a time of day (T: 1 the afternoon's gold, 0 nightfall) and camera cam
  const SK = [[0, '#0c1030', '#2a2850', '#5a3a62'], [.25, '#1a1e4a', '#4a3a6e', '#d0705a'], [.6, '#2e4272', '#7a6a98', '#f0a868'], [1, '#4a6a9c', '#9aa6c4', '#f4cc8a']];
  function skyCols(T, i) { let a = SK[0], b = SK[1]; for (let k = 1; k < SK.length; k++) if (T <= SK[k][0]) { a = SK[k - 1]; b = SK[k]; break; } else { a = SK[k - 1]; b = SK[k]; } const k = clamp((T - a[0]) / (b[0] - a[0] || 1), 0, 1); return mix(a[i], b[i], k); }
  function scene(T, cx, attract) { c.imageSmoothingEnabled = true; const key = (T * 120) | 0;
    if (key !== skyKey) { skyKey = key; skyG = c.createLinearGradient(0, 0, 0, HZ); skyG.addColorStop(0, skyCols(T, 1)); skyG.addColorStop(.62, skyCols(T, 2)); skyG.addColorStop(1, skyCols(T, 3));
      water = c.createLinearGradient(0, HZ, 0, SH + 4); water.addColorStop(0, skyCols(T, 3)); water.addColorStop(.3, skyCols(T, 2)); water.addColorStop(1, skyCols(T, 1)); }
    c.fillStyle = skyG; c.fillRect(0, 0, LW, HZ + 1);
    // stars as night comes
    if (T < .35) { const a = (.35 - T) / .35; for (let i = 0; i < 60; i++) { c.globalAlpha = a * (.4 + .6 * Math.abs(Math.sin(K.t * .7 + i))); disc(K.hash(i * 7 + 1) * LW, K.hash(i * 3 + 2) * 80, .5, '#f0eeff'); } c.globalAlpha = 1; }
    // the sun, sinking upriver behind the mountain's shoulder
    const sx = 300 - cx * .03, sy = lerp(HZ + 10, 34, T); glow(sx, sy, 70, .35 + (1 - T) * .2); glow(sx, sy, 26, .7); disc(sx, sy, 7, mix('#ff9a5a', '#fff2d0', T));
    c.fillStyle = water; c.fillRect(0, HZ, LW, SH + 6 - HZ);
    // the sun's road on the water, and the shimmer
    c.globalAlpha = .45; for (let y = HZ + 2; y < SH; y += 2.2) { const w = (y - HZ) * .9 + 4 + Math.sin(K.t * 2 + y) * 3; c.fillStyle = mix('#ffb070', '#fff0c8', T); c.fillRect(sx - w / 2 + Math.sin(K.t * 1.3 + y * .7) * 3, y, w * (.3 + .3 * Math.abs(Math.sin(y * 1.7 + K.t))), .7); } c.globalAlpha = 1;
    for (const s of SHIM) { const a = .18 + .18 * Math.sin(K.t * 1.4 + s.p); c.globalAlpha = a; c.fillStyle = '#f4ecdc'; c.fillRect((s.x - cx * PM * .3 + K.t * 3) % (LW + 20) - 10, s.y, s.w, .5); } c.globalAlpha = 1;
    const fx = -cx * PF; c.drawImage(far, fx, 0, far.width / q, far.height / q);
    // river mist, thicker as dusk comes
    const mist = .25 + (1 - T) * .45; for (let i = 0; i < 7; i++) { const x = ((i * 97 + K.t * (4 + i)) % (LW + 160)) - 80, y = HZ + 2 + i * 4.5; c.globalAlpha = mist * .5; glow(x, y, 60, .5, 1); glow(x + 50, y + 2, 44, .4, 1); } c.globalAlpha = 1;
    for (const p of PADDLE) { const x = p.x - cx * PM, y = p.y; if (x < -40 || x > LW + 40) continue; c.save(); c.translate(x, y); c.scale(p.s, p.s); c.fillStyle = '#1e1a1c'; c.beginPath(); c.moveTo(-26, -4); c.quadraticCurveTo(-22, 2, -14, 2); c.lineTo(14, 2); c.quadraticCurveTo(22, 2, 26, -4); c.quadraticCurveTo(10, -1, -26, -4); c.fill();
      for (const o of [-9, 0, 9]) { c.fillRect(o - 1.5, -10, 3, 7); c.beginPath(); c.arc(o, -11.5, 2, 0, TAU); c.fill(); const sw = Math.sin(K.t * 2.4 + o) * 4; c.strokeStyle = '#1e1a1c'; c.lineWidth = .8; c.beginPath(); c.moveTo(o + 1, -8); c.lineTo(o - sw - 2 * Math.sign(p.v), 4); c.stroke(); } c.restore(); }
    c.drawImage(mid, -cx * PM, 0, mid.width / q, mid.height / q);
    c.drawImage(gnd, -cx, 0, gnd.width / q, gnd.height / q);
    // the lapping line along the shore
    c.strokeStyle = 'rgba(240,236,226,.5)'; c.lineWidth = .6; c.beginPath(); for (let x = 0; x <= LW; x += 4) { const wx = x + cx, y = SH - 1.5 + Math.sin(wx * .013) * 2.2 + Math.sin(K.t * 1.6 + wx * .08) * .6; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
    // fires, smoke
    for (const s of SMOKE) if (s.l > 0) { const x = s.x - cx; if (x < -30 || x > LW + 30) continue; c.globalAlpha = Math.min(.22, s.l * .08); disc(x, s.y, s.r, mix('#8a8a96', '#4a4a5a', 1 - T)); } c.globalAlpha = 1;
    // the y-sorted cast: people, canoes with their paddlers, the keepsakes, Miko
    const ord = ORD; ord.length = 0; for (let i = 0; i < PEOPLE.length; i++) ord.push(i); for (let i = 0; i < 4; i++) ord.push(10 + i); for (let i = 0; i < FIRES.length; i++) ord.push(50 + i); ord.push(99); ord.sort((a, b) => ys(a) - ys(b));
    for (const o of ord) { if (o === 99) { if (mx > -900) drawMiko(cx); continue; } if (o >= 50) { fire(o - 50, cx); continue; }
      if (o >= 10) { const i = o - 10, gone = fin && (!finWin || i === owner), k = gone ? clamp((finT - (finWin ? .9 : 0)) / 3.2, 0, 1) : 0, x = CAN[i] - cx - k * 30, y = SH + 2 - k * 22, s = 1 - k * .5; if (x < -60 || x > LW + 60) continue;
        c.globalAlpha = 1 - k * .7; canoe(x, y, s); fig(x + 18 * s, y + (k ? -2 : 10) * (1 - k), LOOK[i === owner ? 'owner' : ['padW', 'padA', 'padF', 'padW'][i]], -1, (.9 - k * .2) * (k ? .7 : 1), talkI === o ? 1 : 0); if (finWin && i === owner && finT > .7) dog(x - 6 * s, y - 2 * s, .55 * s, true, 0, true); c.globalAlpha = 1; continue; }
      const p = PEOPLE[o], x = p.x - cx; if (x < -30 || x > LW + 30) continue; fig(x, p.y, LOOK[p.look], mx > p.x ? 1 : -1, 1, talkI === o ? 1 : 0); }
    for (let i = 1; i < path.length - 1; i++) { const w = path[i]; if (w.got || attract) continue; const x = w.x - cx; if (x < -10 || x > LW + 10) continue; const tw = .4 + .6 * Math.abs(Math.sin(K.t * 3 + i)); glow(x, w.y - 3, 7 + (sniff > 0 ? 6 : 0), (sniff > 0 ? .8 : .25) * tw); disc(x, w.y - 2, 1.4, '#3a2a1a'); disc(x - .4, w.y - 2.4, .5, '#fff2c0'); }
    // the scent: pale gold wisps along the trail, drifting the way the master walked; fresher scent is brighter
    for (const w of WISP) { if (w.l <= 0) continue; at(w.s, P1); const x = P1.x - cx, y = P1.y - 4 + w.o - Math.sin(K.t * 3 + w.s) * 1.5; if (x < -10 || x > LW + 10) continue; const fr = .4 + .6 * (w.s / tot), a = Math.min(1, w.l) * fr; glow(x, y, 10, a * .8); c.globalAlpha = a; disc(x, y, 1.4, '#fff4c8'); c.globalAlpha = a * .5; c.fillStyle = '#ffe6a0'; c.fillRect(x - 4, y + 3, 8, .6); } c.globalAlpha = 1;
    // foreground reeds and grasses, swaying
    for (let i = 0; i < 18; i++) { const x = ((i * 137 + 40) - cx * 1.35) % (LW + 120), xx = x < -60 ? x + LW + 120 : x, h = 18 + K.hash(i * 5) * 22; c.strokeStyle = '#1e2414'; c.lineWidth = 1.1; for (let k = 0; k < 6; k++) { const sw = Math.sin(K.t * 1.2 + i + k) * 2; c.beginPath(); c.moveTo(xx + k * 2.4, LH + 2); c.quadraticCurveTo(xx + k * 2.4 + sw * .5, LH - h * .5, xx + k * 2.4 + sw + (k - 3) * 1.2, LH - h * (.7 + K.hash(i * 9 + k) * .4)); c.stroke(); }
      if (i % 3 === 0) { c.fillStyle = '#3a2414'; c.beginPath(); c.ellipse(xx + 6 + Math.sin(K.t * 1.2 + i) * 2, LH - h - 3, 1.3, 4, 0, 0, TAU); c.fill(); } }
    // the hour: a warm-to-blue multiply over everything, then the lights that win as night falls
    c.globalCompositeOperation = 'multiply'; c.fillStyle = mix('#6a6cae', '#fff4e4', clamp(T * 1.25, 0, 1)); c.fillRect(0, 0, LW, LH); c.globalCompositeOperation = 'source-over';
    for (const [fxx, fy] of FIRES) { const x = fxx - cx; if (x < -80 || x > LW + 80) continue; const fl = .8 + Math.sin(K.t * 13) * .08 + Math.sin(K.t * 7.3) * .06; glow(x, fy - 5, 56 * fl, .25 + (1 - T) * .5); glow(x, fy - 5, 16, .9); }
    if (T < .5) { const a = (.5 - T) * 2; for (const f of FLY) { const x = (f.x - cx + Math.sin(K.t * .5 + f.p) * 20), y = f.y + Math.cos(K.t * .7 + f.p) * 6; if (x < -10 || x > LW + 10) continue; const b = a * Math.max(0, Math.sin(K.t * 1.6 + f.p * 3)); glow(x, y, 6, b * .7); c.globalAlpha = b; disc(x, y, .7, '#f8ffb0'); c.globalAlpha = 1; } }
    // low mist over the camp at dusk
    c.globalAlpha = (1 - T) * .35; for (let i = 0; i < 5; i++) glow(((i * 131 + K.t * 6) % (LW + 200)) - 100, 150 + i * 3, 80, .4, 1); c.globalAlpha = 1;
    // the vignette, a little paper warmth
    if (!vig) { vig = c.createRadialGradient(LW / 2, LH / 2, LH * .35, LW / 2, LH / 2, LW * .65); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(14,8,20,.55)'); } c.fillStyle = vig; c.fillRect(0, 0, LW, LH);
    c.imageSmoothingEnabled = false; }
  let vig = null; const ORD = [];
  const ys = o => o === 99 ? my : o >= 50 ? FIRES[o - 50][1] + 2 : o >= 10 ? SH + 2 : PEOPLE[o].y;
  function fire(i, cx) { const fxx = FIRES[i][0], fy = FIRES[i][1], x = fxx - cx; if (x < -40 || x > LW + 40) return; for (let k = 0; k < 5; k++) { const h = 6 + Math.sin(K.t * 11 + k * 2) * 2.5 + k % 2 * 2, w = 3 - k * .3; c.fillStyle = k < 2 ? '#e8582a' : k < 4 ? '#f4a040' : '#fff0b0'; c.beginPath(); c.moveTo(x - w + (k - 2) * 1.2, fy); c.quadraticCurveTo(x + (k - 2) * 1.6 + Math.sin(K.t * 7 + k) * 1.5, fy - h * 1.2, x + w + (k - 2) * 1.2, fy); c.fill(); } }
  function drawMiko(cx) { if (fin && finWin && finT > .7) return; const s = lerp(.62, .8, (my - Y0) / (Y1 - Y0)), sitting = Math.abs(mvx) < 8 && !K.hy();
    let x = mx - cx, y = my; if (fin && finWin) { const k = clamp(finT / .7, 0, 1); y -= Math.sin(k * Math.PI) * 14; }
    if (sniff > 0 && sitting) { c.globalAlpha = .6; disc(x + (mfl ? -14 : 14) * s, y - 11 * s - 2 + Math.sin(K.t * 20), .8, '#fff4c8'); c.globalAlpha = 1; }
    dog(x, y, s, mfl, ph, sitting); }
  function wrap(s, max) { c.font = 'italic 400 8px Fraunces, Georgia, serif'; const w = s.split(' '), out = []; let l = ''; for (const x of w) { const t = l ? l + ' ' + x : x; if (c.measureText(t).width > max && l) { out.push(l); l = x; } else l = t; } if (l) out.push(l); return out; }
  const WR = {};
  function card(who, line, sub) { const k = who + line + sub; if (!WR[k]) WR[k] = wrap(line, 236); const L = WR[k], h = 22 + L.length * 10 + (sub ? 10 : 0), x = 66, y = 22, w = 252;
    c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 8 * K.SC; c.fillStyle = 'rgba(240,228,200,.94)'; c.beginPath(); c.roundRect(x, y, w, h, 3); c.fill(); c.restore();
    c.strokeStyle = 'rgba(90,60,30,.35)'; c.lineWidth = .5; c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, h - 4, 2); c.stroke();
    K.caps(who, x + 10, y + 11, 5, '#8a5a2a', 0, 2); for (let i = 0; i < L.length; i++) K.serif(L[i], x + 10, y + 22 + i * 10, 8, '#2a1c10'); if (sub) K.serif(sub, x + 10, y + 22 + L.length * 10, 7, '#8a4a20'); }
  function hudDraw() { if (fin) { if (finT > 1.2) { const a = clamp((finT - 1.2) * 1.5, 0, 1); c.globalAlpha = a; c.fillStyle = 'rgba(10,8,18,.6)'; c.fillRect(0, 172, LW, 30); K.serif(lore, LW / 2, 190, 9, '#f3ead8', 1); c.globalAlpha = 1; } return; }
    K.hud(score, '', -1, K.hs.traite);
    // the sun's bar: gold to dusk to night; the sun rides it down
    const bx = LW / 2 - 50, bw = 100, T = time / TIME; for (let i = 0; i < 20; i++) { c.fillStyle = skyCols(1 - i / 20, 3); c.fillRect(bx + i * bw / 20, 6, bw / 20 + .3, 3); }
    const sx = bx + (1 - T) * bw; glow(sx, 7.5, 9, .8); disc(sx, 7.5, 2.4, T < .2 && K.blink(4) ? '#ff7a4a' : '#ffe2a0'); K.caps('Nightfall', bx + bw + 6, 9.5, 4.6, 'rgba(243,234,216,.55)', 0, 1);
    K.caps(found + ' / 3', LW - 10, 10.5, 5.5, '#e8b664', 2, 2); K.caps('Keepsakes', LW - 42, 10.5, 4.6, 'rgba(243,234,216,.45)', 2, 1);
    if (talkI >= 0 && talkI < 10) { const p = PEOPLE[talkI]; card(p.who, p.line, hint(talkI)); }
    else if (talkI >= 10) card('Paddler', ['Not my dog, little one.', 'Not this canoe. Try the others.', 'You look for someone? Not me.', 'Off you go, the light is going.'][talkI - 10], '');
    else if (ban > 0) K.banner('Place Royale, 1611', ban, 'FIND YOUR MASTER BEFORE NIGHTFALL');
    else if (T < .2) { c.globalAlpha = .6 + .4 * Math.sin(K.t * 4); K.caps('The canoes are loading', LW / 2, 30, 6, '#ffd8a0', 1, 2); c.globalAlpha = 1; } }
  return g; }
