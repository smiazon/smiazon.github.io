// ============================================================================
//  Makko Snacks: the art (js/tv/g_makko.js plays it). Everything is drawn in code, Flash-style: chunky dark outlines, soft gradients,
//  a white shine on top. The owner's MAKKO'S logo (assets/logos/makkos.jpg, personal use, only on their Mac) is used when this copy
//  has it, cut out of its white square once; otherwise a drawn badge stands in: a red disc, a cute bulldog, MAKKO'S in bold letters.
//  All in the console's 384×216 units on K.c.
// ============================================================================
import { loadFonts, fontGen } from './logo.js';
const TAU = Math.PI * 2, OL = '#3b1d14';
const LOGO_PATH = 'assets/logos/makkos.jpg', ROOT = new URL('../../', import.meta.url);

export function makkoArt(K) { const c = K.c;
  const FC = {}, font = (sz, w = 700) => FC[w * 1000 + sz * 8] || (FC[w * 1000 + sz * 8] = `${w} ${sz}px Fredoka, "Trebuchet MS", Arial, sans-serif`);
  // text: al 0 left, 1 centre, 2 right; ol a dark outline (the Flash title look)
  function say(s, x, y, sz, col, al = 1, ol = null, w = 700) { c.font = font(sz, w); if (c.letterSpacing !== undefined) c.letterSpacing = '0px'; c.textAlign = al === 0 ? 'left' : al === 2 ? 'right' : 'center'; c.textBaseline = 'middle';
    if (ol) { c.lineJoin = 'round'; c.lineWidth = Math.max(1, sz * .26); c.strokeStyle = ol; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); }
  const width = (s, sz, w = 700) => { c.font = font(sz, w); return c.measureText(s).width; };
  const lg = (x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i < st.length; i++) g.addColorStop(i / (st.length - 1), st[i]); return g; };
  const rg = (x, y, r0, r1, st, fx = x, fy = y) => { const g = c.createRadialGradient(fx, fy, r0, x, y, r1); for (let i = 0; i < st.length; i++) g.addColorStop(i / (st.length - 1), st[i]); return g; };
  const fs = (fill, lw = 1.3, ol = OL) => { c.fillStyle = fill; c.fill(); if (lw) { c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = lw; c.strokeStyle = ol; c.stroke(); } };
  const ell = (x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), a, 0, TAU); };
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const shine = (x, y, rx, ry, a = .35, rot = -.4) => { c.fillStyle = `rgba(255,255,255,${a})`; ell(x, y, rx, ry, rot); c.fill(); };
  const line = (x0, y0, x1, y1, w, col) => { c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };

  // ---------------------------------------------------------------- the logo: the owner's when it's here, the drawn badge otherwise
  let logoImg = null, logoAsked = false, fb = null, fbGen = -1;
  function askLogo() { if (logoAsked) return; logoAsked = true; loadFonts();
    const get = () => { const im = new Image(); im.onload = () => { try { logoImg = cutout(im); } catch (e) { logoImg = null; } }; im.onerror = () => { logoImg = null; }; im.src = new URL(LOGO_PATH, ROOT).href; };
    let m = null; try { m = window.__mikoMedia; } catch (e) { /* no page */ }
    if (m && m.MEDIA && m.MEDIA.count) { if (m.has(LOGO_PATH)) get(); return; }
    fetch(new URL('data/media.json', ROOT), { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (!j || !Array.isArray(j.files) || j.files.includes(LOGO_PATH)) get(); }).catch(get); }
  // the white square around the logo goes: a flood fill from the edges through near-white, so the bulldog's white face stays
  function cutout(im) { const N = 256, o = document.createElement('canvas'); o.width = o.height = N; const g = o.getContext('2d'); g.drawImage(im, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N), p = d.data, seen = new Uint8Array(N * N), q = new Int32Array(N * N); let h = 0, t = 0;
    const wh = i => p[i * 4] > 200 && p[i * 4 + 1] > 200 && p[i * 4 + 2] > 200;
    for (let i = 0; i < N; i++) for (const j of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (!seen[j] && wh(j)) { seen[j] = 1; q[t++] = j; }
    while (h < t) { const j = q[h++], x = j % N, y = (j / N) | 0; for (const k of [x > 0 ? j - 1 : -1, x < N - 1 ? j + 1 : -1, y > 0 ? j - N : -1, y < N - 1 ? j + N : -1]) if (k >= 0 && !seen[k] && wh(k)) { seen[k] = 1; q[t++] = k; } }
    for (let j = 0; j < N * N; j++) if (seen[j]) { const m = Math.min(p[j * 4], p[j * 4 + 1], p[j * 4 + 2]); p[j * 4 + 3] = Math.max(0, Math.min(255, (255 - m) * 4)); }
    g.putImageData(d, 0, 0); return o; }
  // the drawn badge, kept in a 320 px board (redrawn when a font arrives)
  function fallback() { const gen = fontGen(); if (fb && fbGen === gen) return fb; fbGen = gen; const N = 320; fb = fb || document.createElement('canvas'); fb.width = fb.height = N;
    const g = fb.getContext('2d'), s = N / 100; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N); g.setTransform(s, 0, 0, s, 0, 0); drawBadge(g); return fb; }
  function drawBadge(g) { const E = (x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); };
    const st = (fill, lw = 1.4, ol = '#1a0606') => { g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = ol; g.lineJoin = 'round'; g.stroke(); } };
    E(50, 54, 44, 44); g.fillStyle = 'rgba(0,0,0,.18)'; g.fill();
    E(50, 52, 44, 44); let gr = g.createRadialGradient(40, 36, 4, 50, 52, 46); gr.addColorStop(0, '#ff5a5a'); gr.addColorStop(.6, '#e3262e'); gr.addColorStop(1, '#a5121a'); st(gr, 2.4);
    E(50, 55, 27, 27); gr = g.createRadialGradient(44, 46, 2, 50, 55, 28); gr.addColorStop(0, '#fffdf6'); gr.addColorStop(1, '#f3e4cc'); st(gr, 1.8);
    // the bulldog: wide head, brown patches, folded ears, a black nose, jowls and a long pink tongue
    g.save(); E(50, 55, 26, 26); g.clip();
    E(36, 40, 7, 5, -.5); st('#7a3e1c', 1.2); E(64, 40, 7, 5, .5); st('#7a3e1c', 1.2);
    E(50, 53, 19, 16); st('#ffffff', 1.4); E(41, 47, 7.5, 7, .3); st('#b8692e', 0); E(60, 46, 6, 5.5, -.3); st('#b8692e', 0);
    g.strokeStyle = '#3b1d14'; g.lineWidth = .9; g.lineCap = 'round'; for (const k of [-1, 1]) { g.beginPath(); g.arc(50 + k * 7, 46, 3.4, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    E(43, 51, 2.2, 2.4); st('#1a0f0a', 0); E(57, 51, 2.2, 2.4); st('#1a0f0a', 0); E(42.4, 50.2, .8, .8); st('#fff', 0); E(56.4, 50.2, .8, .8); st('#fff', 0);
    E(50, 58, 4.6, 3.2); st('#1a0f0a', 1); E(48.6, 57, 1.3, .8); st('rgba(255,255,255,.6)', 0);
    g.beginPath(); g.moveTo(47.5, 64); g.quadraticCurveTo(46, 76, 51, 77); g.quadraticCurveTo(56, 76, 54, 64); g.closePath(); st('#ff7a9a', 1.2); g.strokeStyle = '#c83a5a'; g.lineWidth = .7; g.beginPath(); g.moveTo(50.8, 66); g.lineTo(50.8, 73); g.stroke();
    E(43, 63, 7.5, 4.5, .2); st('#ffffff', 1.2); E(57, 63, 7.5, 4.5, -.2); st('#ffffff', 1.2); g.restore();
    // MAKKO'S along the top, SNACK on the side
    g.font = `700 15px Bungee, Fredoka, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const word = "MAKKO'S"; let tw = 0; const ws = []; for (const ch of word) { const w = g.measureText(ch).width * .92; ws.push(w); tw += w; }
    const R = 37, a0 = -Math.PI / 2 - tw / R / 2; let a = a0;
    for (let i = 0; i < word.length; i++) { const am = a + ws[i] / R / 2; g.save(); g.translate(50 + Math.cos(am) * R, 52 + Math.sin(am) * R); g.rotate(am + Math.PI / 2); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#fff6ea'; g.strokeText(word[i], 0, 0); g.fillStyle = '#16100c'; g.fillText(word[i], 0, 0); g.restore(); a += ws[i] / R; }
    g.font = `700 6.5px Fredoka, "Arial Black", sans-serif`; const sn = 'SNACK'; let b = Math.PI * .79; for (const ch of sn) { g.save(); g.translate(50 + Math.cos(b) * 36, 52 + Math.sin(b) * 36); g.rotate(b - Math.PI / 2); g.fillStyle = '#fff6ea'; g.fillText(ch, 0, 0); g.restore(); b -= .12; }
    g.font = `700 4.6px Fredoka, Arial, sans-serif`; b = Math.PI * .36; for (const ch of 'NATURAL') { g.save(); g.translate(50 + Math.cos(b) * 37, 52 + Math.sin(b) * 37); g.rotate(b - Math.PI / 2); g.fillStyle = '#fff6ea'; g.fillText(ch, 0, 0); g.restore(); b -= .085; }
    g.beginPath(); g.ellipse(36, 26, 14, 6, -.5, 0, TAU); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill(); }
  // the logo centred on x, y, radius r
  function logo(x, y, r, a = 1) { askLogo(); const im = logoImg || fallback(); const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; const ga = c.globalAlpha; c.globalAlpha = ga * a;
    if (logoImg) { c.drawImage(im, x - r * 1.04, y - r * 1.06, r * 2.08, r * 2.08); } else c.drawImage(im, x - r * 1.136, y - r * 1.18, r * 2.27, r * 2.27);
    c.globalAlpha = ga; c.imageSmoothingEnabled = sm; }
  const hasLogo = () => !!logoImg;

  // ---------------------------------------------------------------- the dogs (head and shoulders, behind a counter): x, y the head's centre, s scale (1: ~20 units)
  const DOGS = {
    pug: { name: 'Biscuit', fur: '#e8c48e', fur2: '#c89a62', body: '#e2b880' }, corgi: { name: 'Gaston', fur: '#e8913a', fur2: '#c06a22', body: '#e8913a' },
    poodle: { name: 'Rosie', fur: '#fbe0ea', fur2: '#eebccd', body: '#fbe0ea' }, shiba: { name: 'Kumo', fur: '#e2843a', fur2: '#b8601e', body: '#e2843a' },
    miko: { name: 'Miko', fur: '#c8703a', fur2: '#9a5228', body: '#1c274c' } };
  function dog(kind, x, y, s, t, mood = 0, wag = 0) { const D = DOGS[kind]; c.save(); c.translate(x, y + Math.sin(t * 2.2) * .8); c.scale(s, s); const tilt = mood > 0 ? Math.sin(t * 6) * .06 : mood < 0 ? Math.sin(t * 20) * .02 : Math.sin(t * 1.3) * .03;
    // shoulders
    c.beginPath(); c.moveTo(-26, 46); c.quadraticCurveTo(-26, 14, 0, 12); c.quadraticCurveTo(26, 14, 26, 46); c.closePath(); fs(lg(0, 12, 0, 46, [D.body, kind === 'miko' ? '#101830' : D.fur2]), 1.5);
    if (kind === 'miko') { for (let i = -2; i <= 2; i++) line(i * 8, 26, i * 8, 44, 1.2, 'rgba(255,255,255,.08)'); c.beginPath(); c.moveTo(-15, 17); c.quadraticCurveTo(0, 24, 15, 17); c.lineWidth = 3.2; c.strokeStyle = '#2fc4b2'; c.stroke(); ell(0, 23, 2.4, 2.4); fs('#f0c040', 1); }
    else if (kind === 'corgi' || kind === 'shiba') { c.beginPath(); c.moveTo(-10, 46); c.quadraticCurveTo(0, 14, 10, 46); fs('#fff6ea', 0); }
    else if (kind === 'poodle') { for (let i = 0; i < 5; i++) { ell(-18 + i * 9, 20 + (i & 1) * 3, 7, 6); fs(D.fur, 1.2); } c.beginPath(); c.moveTo(-14, 19); c.quadraticCurveTo(0, 25, 14, 19); c.lineWidth = 2.6; c.strokeStyle = '#d8343c'; c.stroke(); }
    else { c.beginPath(); c.moveTo(-14, 18); c.quadraticCurveTo(0, 25, 14, 18); c.lineWidth = 2.8; c.strokeStyle = '#d8343c'; c.stroke(); ell(0, 23.5, 2.4, 2.4); fs('#f0c040', 1); }
    c.rotate(tilt);
    // ears behind the head
    if (kind === 'corgi') for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 7, -12); c.lineTo(k * 21, -38); c.quadraticCurveTo(k * 25, -18, k * 18, -6); c.closePath(); fs(D.fur, 1.5); c.beginPath(); c.moveTo(k * 10, -13); c.lineTo(k * 19.5, -32); c.quadraticCurveTo(k * 21, -18, k * 16, -9); c.closePath(); fs('#f4a8a8', 0); }
    if (kind === 'shiba') for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 6, -14); c.lineTo(k * 16, -32); c.lineTo(k * 20, -8); c.closePath(); fs(D.fur, 1.5); c.beginPath(); c.moveTo(k * 9, -14); c.lineTo(k * 15.5, -26); c.lineTo(k * 17, -11); c.closePath(); fs('#fff1dc', 0); }
    if (kind === 'poodle') for (const k of [-1, 1]) { for (let i = 0; i < 3; i++) { ell(k * 19, -2 + i * 7, 7.5, 6.5); fs(i & 1 ? D.fur2 : D.fur, 1.3); } }
    // the head
    if (kind === 'pug') { ell(0, 0, 21, 19); fs(rg(-6, -8, 2, 24, ['#fbe2b4', D.fur, D.fur2]), 1.6); }
    else if (kind === 'poodle') { ell(0, 0, 16, 18); fs(rg(-5, -8, 2, 22, ['#fff6f9', D.fur, D.fur2]), 1.6); for (let i = 0; i < 5; i++) { ell(-12 + i * 6, -17 - Math.sin(i / 4 * Math.PI) * 5, 6.5, 6); fs(i & 1 ? D.fur2 : D.fur, 1.3); } c.beginPath(); c.moveTo(4, -22); c.lineTo(12, -27); c.lineTo(12, -18); c.closePath(); c.moveTo(4, -22); c.lineTo(-4, -27); c.lineTo(-4, -18); c.closePath(); fs('#d8343c', 1); ell(4, -22, 2, 2); fs('#ff5a62', 1); }
    else { ell(0, 0, kind === 'miko' ? 18 : 19, 17); fs(rg(-6, -8, 2, 22, [kind === 'miko' ? '#dc8a52' : '#f2a560', D.fur, D.fur2]), 1.6); }
    // markings and muzzle
    if (kind === 'pug') { ell(0, 7, 12, 9); fs(rg(0, 4, 1, 13, ['#5a443a', '#2e221c']), 0); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 8, -19); c.quadraticCurveTo(k * 23, -20, k * 21, -6); c.quadraticCurveTo(k * 16, -11, k * 9, -13); c.closePath(); fs('#2e221c', 1.2); }
      c.strokeStyle = 'rgba(90,60,40,.5)'; c.lineWidth = .9; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-6, -10 + i * 2.6); c.quadraticCurveTo(0, -12 + i * 2.6, 6, -10 + i * 2.6); c.stroke(); } }
    if (kind === 'corgi') { c.beginPath(); c.moveTo(-2, -17); c.quadraticCurveTo(-5, -2, -13, 8); c.quadraticCurveTo(0, 18, 13, 8); c.quadraticCurveTo(5, -2, 2, -17); c.closePath(); fs('#fff6ea', 0); }
    if (kind === 'shiba') { for (const k of [-1, 1]) { ell(k * 9, 8, 9, 7, k * .3); fs('#fff1dc', 0); ell(k * 6, -8, 2.2, 1.4); fs('#fff1dc', 0); } }
    if (kind === 'miko') { c.beginPath(); c.moveTo(-15, -6); c.quadraticCurveTo(-25, 2, -21, 16); c.quadraticCurveTo(-15, 12, -13, 2); c.closePath(); fs('#7a3a1c', 1.3); c.beginPath(); c.moveTo(11, -12); c.quadraticCurveTo(22, -20, 22, -6); c.quadraticCurveTo(18, -4, 14, -4); c.closePath(); fs('#9a5228', 1.3); ell(0, 8, 10, 7.5); fs('#f0d4b4', 0); }
    if (kind === 'poodle') { ell(0, 8, 9, 7.5); fs('#fff4f7', 0); }
    if (kind === 'corgi' || kind === 'shiba') { ell(0, 8, 9, 7); fs(kind === 'shiba' ? '#fff1dc' : '#fff6ea', 0); }
    // eyes
    const blink = Math.sin(t * 1.7 + x) > .985;
    for (const k of [-1, 1]) { const ex = k * (kind === 'pug' ? 8.5 : 7.5), ey = kind === 'pug' ? -3 : -2;
      if (mood > 0 || blink) { c.beginPath(); c.arc(ex, ey + 1.5, 3, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 1.6; c.strokeStyle = '#1a0f0a'; c.lineCap = 'round'; c.stroke(); }
      else { ell(ex, ey, kind === 'pug' ? 4.4 : 3.4, kind === 'pug' ? 4.6 : 3.8); fs('#1a0f0a', kind === 'pug' ? 1.4 : 0, '#fff'); ell(ex - 1, ey - 1.4, 1.3, 1.3); fs('#ffffff', 0); ell(ex + 1.2, ey + 1.2, .6, .6); fs('rgba(255,255,255,.8)', 0);
        if (mood < 0) line(ex - k * 3.6, ey - 6, ex + k * 2.4, ey - 4.4, 1.4, '#3b1d14'); } }
    // blush, nose, mouth, tongue
    c.globalAlpha = .45; ell(-12, 6, 3.4, 2); fs('#ff7a8a', 0); ell(12, 6, 3.4, 2); fs('#ff7a8a', 0); c.globalAlpha = 1;
    ell(0, 4.5, 3.6, 2.6); fs('#1a0f0a', 0); ell(-1, 3.6, 1.2, .7); fs('rgba(255,255,255,.6)', 0);
    c.lineWidth = 1.2; c.strokeStyle = kind === 'pug' ? '#120c08' : '#3b1d14'; c.lineCap = 'round';
    if (mood > 0) { c.beginPath(); c.moveTo(-5, 8.5); c.quadraticCurveTo(0, 15, 5, 8.5); c.closePath(); fs('#6a1a22', 1.2, '#3b1d14'); c.beginPath(); c.moveTo(-2.6, 11); c.quadraticCurveTo(-3, 17 + Math.sin(t * 9), 0, 17.5 + Math.sin(t * 9)); c.quadraticCurveTo(3, 17 + Math.sin(t * 9), 2.6, 11); fs('#ff7a9a', 1, '#c83a5a'); }
    else if (mood < 0) { c.beginPath(); c.moveTo(-4, 11); c.quadraticCurveTo(0, 8.5, 4, 11); c.stroke(); }
    else { c.beginPath(); c.moveTo(0, 7); c.lineTo(0, 9); c.moveTo(-4, 9.5); c.quadraticCurveTo(-2, 11, 0, 9); c.quadraticCurveTo(2, 11, 4, 9.5); c.stroke(); }
    if (kind === 'miko') { c.beginPath(); c.moveTo(-17, -9); c.quadraticCurveTo(-18, -27, 0, -28); c.quadraticCurveTo(18, -27, 17, -9); c.closePath(); fs(lg(0, -28, 0, -9, ['#f05a62', '#d8343c', '#9a1a24']), 1.5); rr(-18.5, -12, 37, 6, 3); fs('#f4efe6', 1.3); ell(0, -30, 4.6, 4.6); fs('#f4efe6', 1.3); }
    shine(-7, -11, 6, 3, .22); c.restore();
    if (wag > 0) for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1, hx = x + Math.cos(a) * 26 * s, hy = y - 22 * s - ((t * 14 + i * 9) % 26); c.globalAlpha = Math.max(0, 1 - ((t * 14 + i * 9) % 26) / 26) * wag; heartShape(hx, hy, 3.4); fs('#ff5a72', 1); c.globalAlpha = 1; } }
  function heartShape(x, y, r) { c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .9, y - r * 1.3, x, y - r * .45); c.bezierCurveTo(x + r * .9, y - r * 1.3, x + r * 1.6, y - r * .1, x, y + r * .9); c.closePath(); }

  // ---------------------------------------------------------------- ingredients: x, y the centre, s scale (1: ~24 units tall)
  const ING = { flour: 'Flour', oats: 'Oats', pb: 'Peanut butter', pumpkin: 'Pumpkin', banana: 'Banana', beet: 'Beet', egg: 'Egg', honey: 'Honey' };
  const ING_COL = { flour: '#f6f0e2', oats: '#d8b27a', pb: '#a8642a', pumpkin: '#f08a2a', banana: '#f6d23a', beet: '#b02a5a', egg: '#fff4dc', honey: '#f0a820' };
  function ing(id, x, y, s = 1, t = 0) { c.save(); c.translate(x, y); c.scale(s, s);
    if (id === 'flour') { c.beginPath(); c.moveTo(-9, -6); c.quadraticCurveTo(-12, 10, -9, 12); c.lineTo(9, 12); c.quadraticCurveTo(12, 10, 9, -6); c.lineTo(5, -10); c.lineTo(-5, -10); c.closePath(); fs(lg(-9, 0, 9, 0, ['#ffffff', '#f2ead8', '#d8ccb2']), 1.3);
      c.beginPath(); c.moveTo(-6, -10); c.lineTo(-3, -13); c.lineTo(0, -10.5); c.lineTo(3, -13); c.lineTo(6, -10); fs('#f2ead8', 1.2); line(-6, -8, 6, -8, 1.6, '#d8343c');
      c.strokeStyle = '#c8a050'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 9); c.lineTo(0, -2); c.stroke(); for (let i = 0; i < 3; i++) { ell(-2, -1 + i * 3, 1.8, 1, -.6); c.fillStyle = '#d8b050'; c.fill(); ell(2, -1 + i * 3, 1.8, 1, .6); c.fill(); } }
    else if (id === 'oats') { rr(-9, -8, 18, 20, 4); fs(lg(-9, 0, 9, 0, ['rgba(220,240,255,.9)', 'rgba(200,225,240,.7)']), 1.3); for (let i = 0; i < 16; i++) { ell(-6 + (i % 4) * 4 + (i >> 2 & 1) * 2, -1 + (i >> 2) * 3.2, 1.8, 1.1, i); c.fillStyle = i % 3 ? '#e0c088' : '#c8a060'; c.fill(); }
      rr(-10, -12, 20, 5, 2); fs('#c8a060', 1.3); shine(-5, 2, 1.6, 6, .5, 0); }
    else if (id === 'pb') { rr(-9, -7, 18, 19, 4); fs(lg(-9, 0, 9, 0, ['#c88040', '#a8642a', '#7a4418']), 1.3); rr(-10, -12, 20, 6, 2); fs(lg(0, -12, 0, -6, ['#ff5a5a', '#c8202a']), 1.3);
      rr(-7, -2, 14, 9, 2); fs('#fff4e0', 1); ell(0, 2.5, 3.2, 2, .3); fs('#d8a060', .8); shine(-5, 0, 1.4, 5, .35, 0); }
    else if (id === 'pumpkin') { for (const [dx, rx] of [[-5, 7], [5, 7], [0, 7.5]]) { ell(dx, 2, rx, 9.5); fs(rg(dx - 2, -2, 1, 11, ['#ffb060', '#f08a2a', '#c05a10']), 1.3); } c.beginPath(); c.moveTo(-1, -6); c.quadraticCurveTo(0, -12, 3, -13); c.lineTo(3.5, -11); c.quadraticCurveTo(1.6, -10, 1.4, -6); fs('#5a8a2a', 1.1); shine(-6, -2, 1.6, 3, .35, 0); }
    else if (id === 'banana') { c.beginPath(); c.moveTo(-11, -7); c.quadraticCurveTo(-8, 12, 12, 8); c.quadraticCurveTo(10, 4, 8, 4); c.quadraticCurveTo(-4, 6, -7, -8); c.closePath(); fs(lg(-10, -6, 10, 8, ['#fff07a', '#f6d23a', '#d8a820']), 1.3); ell(-9, -8, 2, 1.4); fs('#5a3a1a', 1); ell(12, 7.5, 1.4, 1.2); fs('#3a2a1a', 0); shine(-5, 2, 1.2, 4, .4, -.6); }
    else if (id === 'beet') { for (const [a, l] of [[-.5, 1], [0, 1.15], [.5, 1]]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(-5, -12 * l, 0, -17 * l); c.quadraticCurveTo(5, -12 * l, 0, -5); fs('#4aa040', 1.1); line(0, -5, 0, -15 * l, .8, '#c02a5a'); c.restore(); }
      c.beginPath(); c.moveTo(0, -6); c.bezierCurveTo(12, -6, 11, 8, 0, 12); c.bezierCurveTo(-11, 8, -12, -6, 0, -6); fs(rg(-3, -1, 1, 12, ['#e04a82', '#b02a5a', '#6a1036']), 1.3); line(0, 12, 1, 16, 1, '#6a1036'); shine(-4, -1, 2, 3.4, .35, 0); }
    else if (id === 'egg') { c.beginPath(); c.moveTo(0, -12); c.bezierCurveTo(9, -12, 10, 11, 0, 11); c.bezierCurveTo(-10, 11, -9, -12, 0, -12); fs(rg(-3, -4, 1, 14, ['#ffffff', '#fff2d8', '#e8d2a8']), 1.3); shine(-3.5, -4, 2, 4, .6, .2); }
    else if (id === 'honey') { c.beginPath(); c.moveTo(-8, -6); c.quadraticCurveTo(-13, 4, -8, 11); c.lineTo(8, 11); c.quadraticCurveTo(13, 4, 8, -6); c.closePath(); fs(rg(-3, 0, 1, 14, ['#ffd860', '#f0a820', '#b8700a']), 1.3); rr(-9, -10, 18, 5, 2); fs('#c88a20', 1.2);
      c.beginPath(); c.moveTo(-8, -5); c.quadraticCurveTo(-6, 0, -4, -2); c.quadraticCurveTo(-3, 3, -1, -1); c.quadraticCurveTo(1, 1, 3, -3); c.lineTo(8, -5); c.fillStyle = '#ffe070'; c.fill(); line(4, -9, 9, -17, 1.6, '#8a5a2a'); ell(9.5, -17.5, 2.2, 1.6, -1); fs('#a06a30', 1); shine(-4, 2, 1.4, 4, .4, 0); }
    c.restore(); }

  // ---------------------------------------------------------------- the treats: shape (bone, round, paw, heart, big), x, y, size r, fill, stamp
  const shadeC = new Map();
  // the colour of a dough at doneness d (0 raw, .62 golden, .8 dark, 1 burnt): rgb base, cached
  function shade(base, d, key) { const q = Math.max(0, Math.min(40, Math.round(d * 40))), k = key * 64 + q; let s = shadeC.get(k); if (s) return s; const u = q / 40;
    const raw = base.map(v => v + (255 - v) * .28), gold = base, dark = base.map(v => v * .58), burnt = [48, 30, 22]; let a, b, f;
    if (u < .62) { a = raw; b = gold; f = u / .62; } else if (u < .8) { a = gold; b = dark; f = (u - .62) / .18; } else { a = dark; b = burnt; f = Math.min(1, (u - .8) / .14); }
    const m = i => Math.round(a[i] + (b[i] - a[i]) * f); s = [`rgb(${m(0)},${m(1)},${m(2)})`, `rgb(${Math.round(m(0) * .78)},${Math.round(m(1) * .74)},${Math.round(m(2) * .7)})`, `rgb(${Math.min(255, m(0) + 30)},${Math.min(255, m(1) + 26)},${Math.min(255, m(2) + 22)})`]; shadeC.set(k, s); return s; }
  function shapePath(sh, r) { c.beginPath();
    if (sh === 'bone') { c.roundRect(-r * 1.05, -r * .34, r * 2.1, r * .68, r * .2); for (const [x, y] of [[-1.05, -.34], [-1.05, .34], [1.05, -.34], [1.05, .34]]) { c.moveTo(x * r + r * .36, y * r); c.arc(x * r, y * r, r * .36, 0, TAU); } }
    else if (sh === 'paw') { c.ellipse(0, r * .22, r * .62, r * .52, 0, 0, TAU); for (const [x, y, q] of [[-.62, -.3, .25], [-.22, -.62, .25], [.22, -.62, .25], [.62, -.3, .25]]) { c.moveTo(x * r + q * r, y * r); c.arc(x * r, y * r, q * r, 0, TAU); } }
    else if (sh === 'heart') { c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.5, -r * .1, -r * .85, -r * 1.2, 0, -r * .42); c.bezierCurveTo(r * .85, -r * 1.2, r * 1.5, -r * .1, 0, r * .9); c.closePath(); }
    else c.arc(0, 0, r, 0, TAU); }
  // a treat: the outline under the fill (so a bone's parts read as one), a soft light, the stamp pressed in
  function treat(sh, x, y, r, col3, stamp = '', rot = 0, stamped = 1, crack = 0) { c.save(); c.translate(x, y); c.rotate(rot);
    c.save(); c.translate(r * .08, r * .12); shapePath(sh, r); c.fillStyle = 'rgba(60,20,10,.25)'; c.fill(); c.restore();
    shapePath(sh, r); c.lineJoin = 'round'; c.lineWidth = Math.max(1.4, r * .16); c.strokeStyle = OL; c.stroke(); c.fillStyle = rg(-r * .3, -r * .3, r * .1, r * 1.3, [col3[2], col3[0], col3[1]]); c.fill();
    if (crack) { c.save(); shapePath(sh, r); c.clip(); c.strokeStyle = 'rgba(80,40,20,.18)'; c.lineWidth = .5; for (let i = 0; i < 14; i++) { const a = i * 2.4, d = (i % 5) / 5 * r; c.beginPath(); c.moveTo(Math.cos(a) * d, Math.sin(a) * d); c.lineTo(Math.cos(a + .6) * (d + r * .2), Math.sin(a + .6) * (d + r * .2)); c.stroke(); } c.restore(); }
    if (stamp && stamped > 0) { c.globalAlpha = Math.min(1, stamped); imprint(stamp, r, col3, sh); c.globalAlpha = 1; }
    c.save(); shapePath(sh, r); c.clip(); shine(-r * .35, -r * .45, r * .5, r * .22, .22); c.restore(); c.restore(); }
  // a pressed mark: dark in the dough, a light rim below it
  function imprint(stamp, r, col3, sh) { const dk = col3[1], lt = col3[2];
    const press = (fn) => { c.save(); c.translate(0, r * .05); fn(lt); c.restore(); fn(dk); };
    if (stamp === 'makko') { const sz = sh === 'bone' ? r * .5 : r * .42; press(col => say("MAKKO'S", 0, 0, sz, col, 1, null, 700)); }
    else if (stamp === 'yum') { press(col => { c.lineWidth = r * .07; c.strokeStyle = col; c.beginPath(); c.arc(0, 0, r * .78, 0, TAU); c.stroke(); say('YUM!', 0, 0, r * .5, col, 1, null, 700); for (const a of [-2.3, -1.57, -.84, 2.3, 1.57, .84]) say('*', Math.cos(a) * r * .63, Math.sin(a) * r * .63 + r * .08, r * .22, col, 1); }); }
    else if (stamp === 'fork') { press(col => { c.lineWidth = r * .1; c.strokeStyle = col; c.lineCap = 'round'; for (let i = -2; i <= 2; i++) { const o = i * r * .3, w = Math.sqrt(Math.max(0, 1 - (o / r) ** 2)) * r * .72; c.beginPath(); c.moveTo(o - w * .2, -w); c.lineTo(o + w * .2, w); c.stroke(); } }); }
    else if (stamp === 'paw') { press(col => { c.fillStyle = col; ell(0, r * .15, r * .3, r * .24); c.fill(); for (const [x, y] of [[-.32, -.18], [-.11, -.38], [.11, -.38], [.32, -.18]]) { ell(x * r, y * r, r * .1, r * .12); c.fill(); } }); }
    else if (stamp === 'face') puppy(0, r * .05, r * .42, col3, 1); }
  // the birthday cookie's raised puppy: a lighter face in relief, ears, eyes, a nose and a red tongue
  function puppy(x, y, s, col3, a = 1) { c.save(); c.translate(x, y); c.globalAlpha *= a; const lt = col3[2], dk = col3[1];
    for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * s * .6, -s * .55); c.quadraticCurveTo(k * s * 1.25, -s * .7, k * s * 1.05, s * .35); c.quadraticCurveTo(k * s * .85, s * .1, k * s * .7, -s * .2); c.closePath(); fs(lt, s * .06, dk); }
    ell(0, 0, s * .82, s * .7); fs(lt, s * .06, dk); ell(0, s * .28, s * .45, s * .32); fs(lt, s * .05, dk);
    ell(-s * .3, -s * .12, s * .1, s * .12); fs('#1a0f0a', 0); ell(s * .3, -s * .12, s * .1, s * .12); fs('#1a0f0a', 0); ell(0, s * .12, s * .17, s * .12); fs('#1a0f0a', 0);
    c.beginPath(); c.moveTo(-s * .14, s * .38); c.quadraticCurveTo(-s * .16, s * .68, 0, s * .7); c.quadraticCurveTo(s * .16, s * .68, s * .14, s * .38); c.closePath(); fs('#e8343c', s * .03, '#8a1a1a'); c.restore(); }

  // ---------------------------------------------------------------- tools
  const CUT_COL = { bone: '#d8343c', round: '#2a9ad8', paw: '#f0a020', heart: '#e8508a', big: '#7a5ac8' };
  function cutter(sh, x, y, r, lift = 0) { c.save(); c.translate(x, y - lift); shapePath(sh === 'big' ? 'round' : sh, r); c.lineJoin = 'round'; c.lineWidth = r * .34 + 2.6; c.strokeStyle = OL; c.stroke(); c.lineWidth = r * .34; c.strokeStyle = CUT_COL[sh]; c.stroke();
    c.lineWidth = r * .1; c.strokeStyle = 'rgba(255,255,255,.45)'; c.save(); c.translate(-r * .04, -r * .06); shapePath(sh === 'big' ? 'round' : sh, r); c.stroke(); c.restore(); c.restore(); }
  // the stamp: a wooden handle and a face (MAKKO'S shows the logo)
  function stamper(kind, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s);
    rr(-4, -30, 8, 18, 4); fs(lg(-4, 0, 4, 0, ['#d89a5a', '#a8642a', '#7a4418']), 1.3); ell(0, -31, 6.5, 5); fs(rg(-2, -33, 1, 7, ['#e8b070', '#a8642a']), 1.3);
    rr(-14, -12, 28, 8, 3); fs(lg(0, -12, 0, -4, ['#ff5a5a', '#c8202a']), 1.3); rr(-13, -4, 26, 4, 1.5); fs('#3b2a22', 1);
    if (kind === 'makko') logo(0, -19.5, 6.2); else say(kind === 'yum' ? 'YUM!' : kind === 'fork' ? '|||' : kind === 'face' ? 'PUP' : '', 0, -8, 5, '#fff6ea', 1, null, 700);
    c.restore(); }
  function bowl(x, y, r, fill, mixK, t) { c.save(); c.translate(x, y);
    ell(0, r * .55, r * 1.05, r * .18); c.fillStyle = 'rgba(60,20,10,.25)'; c.fill();
    c.beginPath(); c.moveTo(-r, -r * .1); c.quadraticCurveTo(-r * .95, r * .62, 0, r * .62); c.quadraticCurveTo(r * .95, r * .62, r, -r * .1); c.closePath(); fs(lg(-r, 0, r, 0, ['#ff7070', '#e3262e', '#9a121a']), 1.6);
    for (let i = 0; i < 6; i++) { ell(-r * .62 + i * r * .25, r * .2 + Math.sin(i * 1.3) * r * .05, r * .05, r * .05); c.fillStyle = '#fff6ea'; c.fill(); }
    ell(0, -r * .1, r, r * .28); fs('#fff6ea', 1.6); ell(0, -r * .08, r * .86, r * .22); c.fillStyle = '#e8dcc8'; c.fill();
    if (fill) { ell(0, -r * .06, r * .8 * Math.min(1, .5 + fill * .5), r * .18 * Math.min(1, .5 + fill * .5)); c.fillStyle = fill.col || '#e8d0a0'; c.fill(); }
    c.restore(); }
  function rollingPin(x, y, w, spin) { c.save(); c.translate(x, y); rr(-w / 2 - 12, -2.5, 12, 5, 2.5); fs('#a8642a', 1.2); rr(w / 2, -2.5, 12, 5, 2.5); fs('#a8642a', 1.2);
    rr(-w / 2, -7, w, 14, 6); fs(lg(0, -7, 0, 7, ['#f4cc90', '#d89a5a', '#a8642a']), 1.5); c.strokeStyle = 'rgba(120,60,20,.35)'; c.lineWidth = .8; for (let i = 0; i < 6; i++) { const xx = -w / 2 + (((i / 6) + spin) % 1) * w; c.beginPath(); c.moveTo(xx, -6); c.lineTo(xx, 6); c.stroke(); }
    shine(0, -3.6, w * .4, 1.4, .4, 0); c.restore(); }
  // the red stand-up pouch: the logo, a window showing what's in it (n of the treats)
  function pouch(x, y, s, contents, sealed = 0) { c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath(); c.moveTo(-24, -34); c.lineTo(24, -34); c.lineTo(25, 30); c.quadraticCurveTo(0, 36, -25, 30); c.closePath(); fs(lg(-24, 0, 24, 0, ['#ff6a6a', '#e3262e', '#b8141c', '#e3262e']), 1.6);
    rr(-24, -34, 48, 6, 2); fs(sealed ? '#c8202a' : '#ff8080', 1.2); for (let i = 0; i < 9; i++) line(-20 + i * 5, -33, -20 + i * 5, -29, .6, 'rgba(80,0,0,.35)');
    logo(0, -12, 12); rr(-18, 6, 36, 16, 3); fs('rgba(255,244,228,.9)', 1.2);
    if (contents) { c.save(); rr(-18, 6, 36, 16, 3); c.clip(); contents(); c.restore(); } rr(-18, 6, 36, 16, 3); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(-20, -26); c.lineTo(-14, -26); c.lineTo(-17, 26); c.lineTo(-21, 26); c.closePath(); c.fill(); c.restore(); }
  function ribbon(x, y, r, k, t) { if (k <= 0) return; c.save(); c.translate(x, y); const dots = () => { c.save(); c.clip(); c.fillStyle = '#fff6ea'; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { ell(i * 4 + (j & 1) * 2, j * 4, .9, .9); c.fill(); } c.restore(); };
    const w = Math.min(1, k * 2) * r * 2.3; rr(-w / 2, r * .62, w, 7, 2); fs('#d8343c', 1.3); rr(-w / 2, r * .62, w, 7, 2); dots();
    if (k > .5) { const b = Math.min(1, (k - .5) * 2.4), wob = Math.sin(t * 5) * .05; c.save(); c.translate(0, r * .62 + 3.5); c.scale(b, b); c.rotate(wob);
      for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sx * 14, -12, sx * 16, -2); c.quadraticCurveTo(sx * 12, 6, 0, 0); fs('#e3262e', 1.3); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sx * 14, -12, sx * 16, -2); c.quadraticCurveTo(sx * 12, 6, 0, 0); dots();
        c.beginPath(); c.moveTo(0, 1); c.lineTo(sx * 6, 14); c.lineTo(sx * 9, 12); c.closePath(); fs('#d8343c', 1.2); }
      ell(0, 0, 3.6, 3.2); fs('#c8202a', 1.3); c.restore(); } c.restore(); }
  // sparkles: a four point star
  function star4(x, y, r, col = '#fff6c8') { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fillStyle = col; c.fill(); }
  function boneIcon(x, y, r, on) { treat('bone', x, y, r, on ? ['#f6e2b4', '#c8a060', '#fff6dc'] : ['rgba(90,50,40,.35)', 'rgba(90,50,40,.35)', 'rgba(90,50,40,.35)'], '', -.25); }
  // a key cap and its word, chunky; returns the width
  function keycap(k, wd, x, y, dark = false) { const kw = width(k, 6.4) + 8; rr(x, y - 6, kw, 11, 3); fs(lg(0, y - 6, 0, y + 5, ['#fffaf0', '#f0dcc0']), 1); rr(x, y + 3, kw, 2, 1); c.fillStyle = 'rgba(59,29,20,.25)'; c.fill();
    say(k, x + kw / 2, y - .5, 6.4, OL, 1); say(wd, x + kw + 4, y - .5, 7, dark ? OL : '#fff6ea', 0, null, 600); return kw + 6 + width(wd, 7, 600); }

  // ---------------------------------------------------------------- the kitchen, kept in a board at the canvas's own size
  let bg = null, bgW = 0, bgGen = -1;
  function kitchen() { const W = c.canvas.width, Hh = c.canvas.height, gen = fontGen(); if (bg && bgW === W && bg.height === Hh && bgGen === gen) return bg; bgW = W; bgGen = gen; bg = bg || document.createElement('canvas'); bg.width = W; bg.height = Hh;
    const g = bg.getContext('2d'), s = W / 384; g.setTransform(s, 0, 0, s, 0, 0); paintKitchen(g); return bg; }
  function paintKitchen(g) { const L = (x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach((v, i) => q.addColorStop(i / (st.length - 1), v)); return q; };
    // the wall: cream tiles, a red band, grout
    g.fillStyle = L(0, 0, 0, 150, ['#fff4e2', '#f8e2c6']); g.fillRect(0, 0, 384, 150);
    g.strokeStyle = 'rgba(200,150,110,.28)'; g.lineWidth = .5; for (let y = 18; y < 150; y += 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(384, y); g.stroke(); for (let x = ((y / 10) & 1) * 8; x < 384; x += 16) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 10); g.stroke(); } }
    for (let x = 0; x < 384; x += 16) { g.fillStyle = (x / 16) & 1 ? '#e3262e' : '#fff6ea'; g.fillRect(x, 108, 16, 6); } g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 114, 384, 1.5);
    // a window on the Old Port at golden hour (the Clock Tower, the river)
    const wx = 318, wy = 26, ww = 56, wh = 44; g.fillStyle = L(0, wy, 0, wy + wh, ['#7ab0e8', '#f8c890', '#f89a70']); g.fillRect(wx, wy, ww, wh);
    g.fillStyle = 'rgba(255,250,220,.9)'; g.beginPath(); g.arc(wx + 14, wy + 30, 5, 0, TAU); g.fill();
    g.fillStyle = '#6a7aa0'; g.fillRect(wx, wy + 34, ww, 10); g.fillStyle = 'rgba(255,220,170,.6)'; for (let i = 0; i < 6; i++) g.fillRect(wx + 4 + i * 9, wy + 37 + (i & 1), 5, .6);
    g.fillStyle = '#8a6a6a'; g.fillRect(wx + 34, wy + 12, 6, 22); g.beginPath(); g.moveTo(wx + 33, wy + 12); g.lineTo(wx + 37, wy + 4); g.lineTo(wx + 41, wy + 12); g.fill(); g.fillStyle = '#fff6ea'; g.beginPath(); g.arc(wx + 37, wy + 16, 1.8, 0, TAU); g.fill();
    g.fillStyle = '#a07a7a'; g.fillRect(wx + 44, wy + 24, 12, 10); g.fillRect(wx, wy + 26, 10, 8);
    g.strokeStyle = '#fff6ea'; g.lineWidth = 3; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 1.6; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke(); g.strokeStyle = OL; g.lineWidth = .8; g.strokeRect(wx - 1.5, wy - 1.5, ww + 3, wh + 3);
    for (let i = 0; i < 7; i++) { g.fillStyle = i & 1 ? '#fff6ea' : '#e3262e'; g.beginPath(); g.moveTo(wx - 4 + i * 9.4, wy - 4); g.lineTo(wx + 5.4 + i * 9.4, wy - 4); g.lineTo(wx + 5.4 + i * 9.4, wy + 2); g.arc(wx + .7 + i * 9.4, wy + 2, 4.7, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = .6; g.stroke(); }
    // the counter: a butcher block top, red cabinets with cream panels and brass knobs
    g.fillStyle = L(0, 146, 0, 158, ['#f0c890', '#d89a5a', '#a8642a']); g.fillRect(0, 146, 384, 12); g.strokeStyle = 'rgba(120,60,20,.3)'; g.lineWidth = .5; for (let x = 6; x < 384; x += 14) { g.beginPath(); g.moveTo(x, 146); g.lineTo(x, 158); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 146, 384, 1.2); g.fillStyle = OL; g.fillRect(0, 157.5, 384, 1.2);
    g.fillStyle = L(0, 158, 0, 200, ['#e3262e', '#b8141c']); g.fillRect(0, 158, 384, 42);
    for (let x = 112; x < 380; x += 54) { g.fillStyle = 'rgba(255,240,220,.15)'; g.beginPath(); g.roundRect(x, 163, 48, 32, 3); g.fill(); g.strokeStyle = '#fff6ea'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#f0c040'; g.beginPath(); g.arc(x + 24, 168, 1.8, 0, TAU); g.fill(); g.strokeStyle = OL; g.lineWidth = .5; g.stroke(); }
    // the pick-up window on the left: the street outside, a striped awning, the ledge
    g.fillStyle = L(0, 22, 0, 104, ['#9ac8f0', '#ffe0b8']); g.beginPath(); g.roundRect(4, 22, 100, 82, 6); g.fill();
    g.fillStyle = '#c8a088'; g.fillRect(4, 70, 30, 34); g.fillRect(78, 64, 26, 40); g.fillStyle = '#d8b8a0'; g.fillRect(30, 80, 50, 24); g.fillStyle = 'rgba(255,240,200,.8)'; for (const [x, y] of [[9, 76], [20, 76], [83, 70], [93, 70], [9, 88], [83, 84], [93, 84]]) g.fillRect(x, y, 5, 6);
    g.strokeStyle = OL; g.lineWidth = 1.2; g.beginPath(); g.roundRect(4, 22, 100, 82, 6); g.stroke();
    for (let i = 0; i < 9; i++) { g.fillStyle = i & 1 ? '#fff6ea' : '#e3262e'; g.beginPath(); g.moveTo(2 + i * 11.6, 18); g.lineTo(13.6 + i * 11.6, 18); g.lineTo(13.6 + i * 11.6, 26); g.arc(7.8 + i * 11.6, 26, 5.8, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = .7; g.stroke(); }
    g.fillStyle = L(0, 100, 0, 108, ['#f4cc90', '#a8642a']); g.beginPath(); g.roundRect(0, 100, 108, 7, 2); g.fill(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke();
    // the top bar and the bottom bar
    g.fillStyle = L(0, 0, 0, 16, ['#ff4a4a', '#c8141c']); g.fillRect(0, 0, 384, 16); for (let x = 0; x < 384; x += 8) { g.fillStyle = '#c8141c'; g.beginPath(); g.arc(x + 4, 16, 4, 0, Math.PI); g.fill(); } g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, 384, 1);
    g.fillStyle = L(0, 200, 0, 216, ['#5a1014', '#3a0a0c']); g.fillRect(0, 200, 384, 16); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 200, 384, .8); }

  return { say, width, lg, rg, fs, ell, rr, shine, line, logo, hasLogo, askLogo, DOGS, dog, heartShape, ING, ING_COL, ing, shade, shapePath, treat, puppy, cutter, CUT_COL, stamper, bowl, rollingPin, pouch, ribbon, star4, boneIcon, keycap, kitchen, OL, TAU, font };
}
