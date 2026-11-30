// ============================================================================
//  Fanal's lettering: the games' title logos and the kit the studio marks are drawn with. Every logo is real type (Google fonts, loaded
//  here once on first use) worked like a material: stencil sprayed on concrete, neon tube, frosted ice, chrome, carved wood, enamel,
//  letterpress, an ink stamp, an embroidered patch, gold leaf, brushed brass, board-formed concrete, a 1967 print. Each is painted once
//  into an offscreen canvas at the resolution it is shown at (px per unit, rounded up to a power of two) and kept, so a frame only
//  blits it; the cache is redrawn when a font arrives.
//  drawLogo(c, id, x, y, w): a game's logo centred on x, y, w units wide (its height follows). coverFx(c, id, o): light, haze, grain and a
//  vignette over a 96×56 cover, then its logo. Studio marks use the same kit (Lx below) from studios.js.
// ============================================================================
const TAU = Math.PI * 2;
// ---------------------------------------------------------------- fonts
const FAM = ['Stardos+Stencil:wght@400;700', 'Big+Shoulders+Stencil+Display:wght@800;900', 'Tilt+Neon', 'Monoton', 'Rye', 'Abril+Fatface', 'Bebas+Neue', 'Yellowtail', 'Cinzel:wght@600;900',
  'Kaushan+Script', 'Righteous', 'Playfair+Display:ital,wght@0,900;1,700;1,900', 'Bungee', 'Pirata+One', 'Lobster', 'Orbitron:wght@700;900', 'Permanent+Marker', 'Black+Ops+One', 'Shrikhand',
  'Syne:wght@700;800', 'Sacramento', 'Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900;1,9..144,600', 'Josefin+Sans:wght@100;300;600;700', 'Inter:wght@800;900', 'Fredoka:wght@600;700', 'VT323'];
let fontsAsked = false, GEN = 0;
export function loadFonts() { if (fontsAsked || typeof document === 'undefined') return; fontsAsked = true;
  try { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + FAM.map(f => 'family=' + f).join('&') + '&display=block'; document.head.appendChild(l);
    if (document.fonts) { document.fonts.addEventListener('loadingdone', () => { GEN++; }); l.onload = () => { GEN++; const S = ['700 20px "Stardos Stencil"', '900 20px "Big Shoulders Stencil Display"', '20px "Tilt Neon"', '20px Monoton', '20px Rye', '20px "Abril Fatface"', '20px "Bebas Neue"', '20px Yellowtail', '900 20px Cinzel', '600 20px Cinzel',
      '20px "Kaushan Script"', '20px Righteous', 'italic 900 20px "Playfair Display"', '20px Bungee', '20px "Pirata One"', '20px Lobster', '900 20px Orbitron', '20px "Permanent Marker"', '20px "Black Ops One"', '20px Shrikhand', '800 20px Syne', '20px Sacramento', '900 20px Fraunces', '100 20px "Josefin Sans"', '300 20px "Josefin Sans"', '900 20px Inter', '700 20px Fredoka', '20px VT323'];
      for (const f of S) document.fonts.load(f).then(() => { GEN++; }, () => {}); }; } } catch (e) { /* offline: the fallbacks draw */ } }
export const fontGen = () => GEN;

// ---------------------------------------------------------------- small maths
const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const hs = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const canvas = (w, h) => { const o = document.createElement('canvas'); o.width = Math.max(1, Math.ceil(w)); o.height = Math.max(1, Math.ceil(h)); return o; };

// ---------------------------------------------------------------- textures (pixel space, cached): grain, wood, concrete, paper, brushed metal, brick, frost
const TX = {};
export function tex(kind, n = 256) { const k = kind + n; if (TX[k]) return TX[k]; const o = canvas(n, n), g = o.getContext('2d'), r = rng(kind.length * 31 + n), im = g.createImageData(n, n), d = im.data;
  const px = (fn) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, v = fn(x, y); d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = v[3] ?? 255; } g.putImageData(im, 0, 0); };
  const vn = (() => { const G = new Float32Array(65 * 65); for (let i = 0; i < G.length; i++) G[i] = r(); return (x, y, f) => { x = x / n * f; y = y / n * f; const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, a = (X, Y) => G[((Y % f + f) % f) * 65 + ((X % f + f) % f)], s = t => t * t * (3 - 2 * t);
    return a(xi, yi) * (1 - s(xf)) * (1 - s(yf)) + a(xi + 1, yi) * s(xf) * (1 - s(yf)) + a(xi, yi + 1) * (1 - s(xf)) * s(yf) + a(xi + 1, yi + 1) * s(xf) * s(yf); }; })();
  const fbm = (x, y) => vn(x, y, 4) * .5 + vn(x, y, 8) * .25 + vn(x, y, 16) * .15 + vn(x, y, 32) * .1;
  if (kind === 'grain') px(() => { const v = r() * 255 | 0; return [v, v, v, 255]; });
  else if (kind === 'noise') px((x, y) => { const v = fbm(x, y) * 255 | 0; return [v, v, v, 255]; });
  else if (kind === 'wood') px((x, y) => { const w = fbm(x, y * .25), ring = Math.sin((y / n * 22 + w * 6) * Math.PI) * .5 + .5, f = .55 + ring * .25 + (r() - .5) * .08 + fbm(x * 4, y) * .15; return [150 * f + 20, 92 * f + 8, 52 * f, 255]; });
  else if (kind === 'concrete') px((x, y) => { const b = Math.floor(y / (n / 6)), pl = .9 + hs(b * 7) * .12, seam = (y % (n / 6)) < 1.5 ? .78 : 1, v = (150 + fbm(x, y) * 70 + (r() - .5) * 26) * pl * seam; return [v, v * .985, v * .95, 255]; });
  else if (kind === 'paper') px((x, y) => { const v = 236 + (fbm(x, y) - .5) * 22 + (r() - .5) * 10; return [v, v - 6, v - 20, 255]; });
  else if (kind === 'kraft') px((x, y) => { const v = (fbm(x, y) - .5) * 30 + (r() - .5) * 14; return [178 + v, 136 + v, 92 + v * .8, 255]; });
  else if (kind === 'brushed') { const row = new Float32Array(n); for (let y = 0; y < n; y++) row[y] = r(); px((x, y) => { const v = 150 + row[y] * 60 + (r() - .5) * 30 + Math.sin(x / n * TAU) * 6; return [v, v, v, 255]; }); }
  else if (kind === 'frost') px((x, y) => { const v = fbm(x * 2, y * 2), s = r() < .02 ? 1 : 0; return [255, 255, 255, (v * 140 + s * 200) | 0]; });
  else if (kind === 'rust') px((x, y) => { const v = fbm(x, y), s = (r() - .5) * 30; return v > .55 ? [120 + s, 52 + s / 2, 24, 255] : [170 + v * 40 + s, 160 + v * 30 + s, 150 + s, 255]; });
  else if (kind === 'felt') px((x, y) => { const v = (r() - .5) * 40 + (fbm(x * 3, y * 3) - .5) * 30; return [128 + v, 128 + v, 128 + v, 255]; });
  return TX[k] = o; }
// fill the canvas (pixel space) with a texture as a pattern, at a scale
function fillTex(g, kind, alpha = 1, comp = 'source-over', sc = 1, n = 256) { g.save(); g.setTransform(sc, 0, 0, sc, 0, 0); g.globalAlpha = alpha; g.globalCompositeOperation = comp; g.fillStyle = g.createPattern(tex(kind, n), 'repeat'); g.fillRect(0, 0, g.canvas.width / sc + 1, g.canvas.height / sc + 1); g.restore(); }

// ---------------------------------------------------------------- the logo kit: a board W×H units at r px per unit, with layers of the same size
export function board(W, H, r) { const o = canvas(W * r, H * r), g = o.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0);
  const L = { W, H, r, o, g,
    layer() { const c = canvas(o.width, o.height), x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return { o: c, g: x }; },
    // white type (or shapes) in a layer: fn(g) draws with fill white
    mask(fn) { const l = L.layer(); l.g.fillStyle = '#fff'; l.g.strokeStyle = '#fff'; fn(l.g); return l; },
    text(s, x, y, font, size, o2 = {}) { return L.mask(g2 => setText(g2, s, x, y, font, size, o2)); },
    // paint inside a mask: fn(g) draws anything, only where the mask is
    paint(m, fn) { const l = L.layer(); l.g.save(); fn(l.g, l); l.g.restore(); l.g.save(); l.g.setTransform(1, 0, 0, 1, 0, 0); l.g.globalCompositeOperation = 'destination-in'; l.g.drawImage(m.o, 0, 0); l.g.restore(); return l; },
    texOn(l, m, kind, alpha, op, sc) { fillTex(l.g, kind, alpha, op, sc); l.g.save(); l.g.setTransform(1, 0, 0, 1, 0, 0); l.g.globalCompositeOperation = 'destination-in'; l.g.drawImage(m.o, 0, 0); l.g.restore(); return l; },
    tint(m, col) { return L.paint(m, g2 => { g2.fillStyle = col; g2.fillRect(0, 0, W, H); }); },
    texIn(m, kind, alpha, comp, sc) { const l = L.layer(); fillTex(l.g, kind, alpha, 'source-over', sc); l.g.save(); l.g.setTransform(1, 0, 0, 1, 0, 0); l.g.globalCompositeOperation = 'destination-in'; l.g.drawImage(m.o, 0, 0); l.g.restore(); return l; },
    // an inner shadow/light: colour where the mask, moved by dx, dy (and blurred), does not reach, inside the mask
    inner(m, dx, dy, blur, col) { const l = L.layer(), x = l.g; x.fillStyle = col; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out'; if (blur) x.filter = `blur(${blur * r}px)`; x.drawImage(m.o, dx, dy, W, H); x.filter = 'none';
      x.globalCompositeOperation = 'destination-in'; x.drawImage(m.o, 0, 0, W, H); x.globalCompositeOperation = 'source-over'; return l; },
    // grow a mask by d units (an outline, a sticker edge)
    grow(m, d, col = '#fff', steps = 16) { const l = L.layer(); for (let i = 0; i < steps; i++) { const a = i / steps * TAU; l.g.drawImage(m.o, Math.cos(a) * d, Math.sin(a) * d, W, H); } if (col !== '#fff') { l.g.globalCompositeOperation = 'source-in'; l.g.fillStyle = col; l.g.fillRect(0, 0, W, H); l.g.globalCompositeOperation = 'source-over'; } return l; },
    // put a layer on the board: alpha, blur, a composite op, an offset
    put(l, o2 = {}) { g.save(); g.globalAlpha = o2.a ?? 1; if (o2.op) g.globalCompositeOperation = o2.op; if (o2.blur) g.filter = `blur(${o2.blur * r}px)`; g.drawImage(l.o, o2.x || 0, o2.y || 0, W, H); g.restore(); return L; },
    // knock holes into a layer with grain (worn paint, ink that missed)
    wear(l, amt, kind = 'noise', sc = 1) { const x = l.g; x.save(); x.setTransform(sc, 0, 0, sc, 0, 0); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; const p = tex(kind), q = canvas(p.width, p.height), qg = q.getContext('2d'), id = p.getContext('2d').getImageData(0, 0, p.width, p.height), dd = id.data;
      for (let i = 0; i < dd.length; i += 4) { const v = dd[i] / 255; dd[i + 3] = v < amt ? 255 * cl((amt - v) / .06) : 0; } qg.putImageData(id, 0, 0); x.fillStyle = x.createPattern(q, 'repeat'); x.fillRect(0, 0, l.o.width / sc + 1, l.o.height / sc + 1); x.restore(); return l; },
    // a soft glow of a mask: drawn blurred, n times
    glow(m, col, blur, n = 1, a = 1) { const t = L.tint(m, col); for (let i = 0; i < n; i++) L.put(t, { blur: blur * (1 + i), a }); return L; },
    // fake depth: the mask stacked dx, dy per step, n steps, its colour from a to b
    depth(m, n, dx, dy, a, b) { for (let i = n; i >= 1; i--) { const t = L.tint(m, mix(a, b, i / n)); L.put(t, { x: dx * i, y: dy * i }); } return L; } };
  return L; }
function setText(g, s, x, y, font, size, o = {}) { g.font = font.replace('%', size); if (g.letterSpacing !== undefined) g.letterSpacing = (o.ls || 0) * size + 'px'; g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'alphabetic';
  if (o.max) { const w = g.measureText(s).width; if (w > o.max) { size *= o.max / w; g.font = font.replace('%', size); if (g.letterSpacing !== undefined) g.letterSpacing = (o.ls || 0) * size + 'px'; } }
  if (o.skew) { g.save(); g.translate(x, y); g.transform(1, 0, o.skew, 1, 0, 0); x = 0; y = 0; }
  if (o.stroke) { g.lineWidth = o.stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); } if (!o.noFill) g.fillText(s, x, y); if (o.skew) g.restore(); if (g.letterSpacing !== undefined) g.letterSpacing = '0px'; return size; }
export function mix(a, b, k) { const p = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)], A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; }
const lg = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => q.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s)); return q; };
const rg = (g, x, y, r0, r1, stops) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((s, i) => q.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s)); return q; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export const Lx = { board, setText, mix, lg, rg, rr, tex, fillTex, hs, rng };

// ---------------------------------------------------------------- the styles: each draws its logo on a board, in units (the board is its size)
// a bevelled, lit face: a gradient fill, a light inner edge from the top left, a dark one from the bottom right, and a specular streak
function bevelFace(L, m, fill, o = {}) { const f = L.paint(m, g => { g.fillStyle = typeof fill === 'function' ? fill(g) : fill; g.fillRect(0, 0, L.W, L.H); }); L.put(f);
  const k = o.bev ?? .5; L.put(L.inner(m, k, k, k * .6, o.hi || 'rgba(255,255,255,.7)'), { a: o.hiA ?? .8 }); L.put(L.inner(m, -k, -k, k * .6, o.lo || 'rgba(0,0,0,.6)'), { a: o.loA ?? .7 });
  if (o.spec) { const s = L.paint(m, g => { g.fillStyle = lg(g, 0, 0, L.W, L.H * .6, [[0, 'rgba(255,255,255,0)'], [o.spec - .06, 'rgba(255,255,255,0)'], [o.spec, 'rgba(255,255,255,.75)'], [o.spec + .06, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, L.W, L.H); }); L.put(s, { op: 'screen' }); } }
function shadowOf(L, m, dx, dy, blur, a, col = '#000') { L.put(L.tint(m, col), { x: dx, y: dy, blur, a }); }

const ST = {
  // Silo No. 5: SILO sprayed through a stencil onto a weathered concrete band, rust running down; No. 5 in a red neon tube beside it
  silo(L) { const { W, H, g } = L; const band = L.mask(x => { x.fillRect(1, H * .14, W * .66, H * .72); });
    const cb = L.paint(band, x => { x.fillStyle = '#8a8580'; x.fillRect(0, 0, W, H); }); L.texOn(cb, band, 'concrete', .9, 'multiply', L.r / 6); L.texOn(cb, band, 'rust', .35, 'multiply', L.r / 4); L.wear(cb, .18, 'noise', L.r / 3); shadowOf(L, band, .4, .8, 1, .5); L.put(cb);
    for (let i = 0; i < 7; i++) { const x = 4 + hs(i * 7) * W * .6; g.fillStyle = `rgba(110,48,20,${.25 + hs(i) * .25})`; g.fillRect(x, H * .7, .5 + hs(i * 3), H * (.12 + hs(i * 5) * .14)); }
    const t = L.text('SILO', W * .34, H * .76, '900 %px "Big Shoulders Stencil Display", "Stardos Stencil", Impact, sans-serif', H * .66, { ls: .06, max: W * .6 });
    const sp = L.tint(t, '#f0e6d2'); L.wear(sp, .26, 'grain', 1); L.put(L.tint(t, 'rgba(240,230,210,.4)'), { blur: .5 }); L.put(sp); L.put(L.inner(t, .3, .3, .2, 'rgba(0,0,0,.35)'));
    const n = L.text('No.5', W * .84, H * .72, '%px "Tilt Neon", "Josefin Sans", sans-serif', H * .5, { max: W * .3 }); L.glow(n, '#ff2a20', 1.6, 2, .9); L.glow(n, '#ff5a40', .5, 1); const core = L.tint(n, '#ffd6c8'); L.put(core);
    const tube = L.text('No.5', W * .84, H * .72, '%px "Tilt Neon", "Josefin Sans", sans-serif', H * .5, { max: W * .3, stroke: .25, noFill: true }); L.put(L.tint(tube, 'rgba(255,255,255,.8)'), { a: .5 }); },
  // Verglas 98: letters of clear ice, frosted, a blue depth inside, a hard white rim, icicles hanging where the letters sit on the line
  verglas(L) { const { W, H, g } = L; const font = '900 %px Fraunces, Georgia, serif', y = H * .62; const t = L.text('Verglas', W * .4, y, font, H * .6, { max: W * .7 });
    L.glow(t, '#8ad8ff', 1.4, 1, .5); shadowOf(L, t, .3, .6, .6, .5, '#06142a');
    bevelFace(L, t, x => lg(x, 0, H * .1, 0, H * .7, ['#ffffff', '#cfefff', '#6ab4e8', '#2a5a9a']), { bev: .45, hi: 'rgba(255,255,255,.95)', lo: 'rgba(10,40,90,.7)', spec: .42 });
    L.put(L.texIn(t, 'frost', 1, 'source-in', L.r / 3), { a: .8 });
    const d = t.g.getImageData(0, Math.floor((y - .3) * L.r), t.o.width, 1).data; g.fillStyle = lg(g, 0, y, 0, y + H * .3, ['rgba(230,248,255,.95)', 'rgba(140,200,255,.3)']);
    let last = -9; for (let px = 0; px < t.o.width; px += 2) if (d[px * 4 + 3] > 200 && px - last > L.r * 1.1 && hs(px) < .55) { last = px; const x = px / L.r, l = H * (.08 + hs(px * 3) * .22), w = .5 + hs(px * 7) * .7; g.beginPath(); g.moveTo(x - w, y - .4); g.lineTo(x + w, y - .4); g.lineTo(x + .05, y + l); g.closePath(); g.fill(); }
    const n = L.text('98', W * .86, H * .5, 'italic 600 %px Fraunces, Georgia, serif', H * .34); L.glow(n, '#bfe8ff', .8, 1, .6); bevelFace(L, n, '#e8f6ff', { bev: .25, lo: 'rgba(30,80,140,.6)' }); },
  // Dead of Winter: a black-letter-heavy noir serif in hard white, a red slash under it, film grain over all
  deadwinter(L) { const { W, H, g } = L; const a = L.text('Dead', W * .3, H * .5, 'italic 900 %px "Playfair Display", "Abril Fatface", Georgia, serif', H * .5);
    const b = L.text('of Winter', W * .58, H * .9, 'italic 700 %px "Playfair Display", Georgia, serif', H * .3); shadowOf(L, a, .8, .8, .8, .7); shadowOf(L, b, .6, .6, .6, .7);
    g.fillStyle = '#c8141e'; g.beginPath(); g.moveTo(W * .05, H * .6); g.lineTo(W * .95, H * .52); g.lineTo(W * .95, H * .6); g.lineTo(W * .05, H * .66); g.fill(); g.fillStyle = 'rgba(255,90,80,.5)'; g.fillRect(W * .05, H * .6, W * .9, .15);
    const fa = L.paint(a, x => { x.fillStyle = lg(x, 0, 0, 0, H * .5, ['#ffffff', '#d8d4cc']); x.fillRect(0, 0, W, H); }); L.put(fa); L.put(L.tint(b, '#e8e4dc'));
    for (const m of [a, b]) L.put(L.texIn(m, 'grain', 1, 0, 1), { op: 'multiply', a: .3 }); },
  // Expo 67: the 1967 print: the emblem (eight pairs of figures in a ring) and the lowercase name in a geometric face, two inks slightly off register on paper
  expo(L) { const { W, H, g } = L; const P = L.layer(); P.g.fillStyle = '#efe6d2'; rr(P.g, 0, 0, W, H, 1.5); P.g.fill(); fillTex(P.g, 'paper', .9, 'multiply'); L.put(P);
    const em = L.mask(x => { const cx = W * .17, cy = H * .5, R = H * .34; x.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.save(); x.translate(cx, cy); x.rotate(a); x.lineWidth = H * .03;
      x.beginPath(); x.moveTo(-R * .18, -R * .3); x.lineTo(0, -R * .95); x.lineTo(R * .18, -R * .3); x.stroke(); x.beginPath(); x.moveTo(-R * .34, -R * .72); x.lineTo(0, -R * .5); x.lineTo(R * .34, -R * .72); x.stroke(); x.restore(); } });
    const tx = L.text('expo67', W * .6, H * .72, '300 %px "Josefin Sans", "Gill Sans", sans-serif', H * .62, { ls: -.02, max: W * .74 });
    L.put(L.tint(em, '#2a8ad0'), { x: .25, y: .15, a: .9 }); L.put(L.tint(tx, '#2a8ad0'), { x: .25, y: .15, a: .9 }); const k1 = L.tint(em, '#1a1a1e'), k2 = L.tint(tx, '#1a1a1e'); L.wear(k1, .1, 'grain'); L.wear(k2, .1, 'grain'); L.put(k1, { op: 'multiply' }); L.put(k2, { op: 'multiply' });
    g.fillStyle = '#d8343c'; g.fillRect(W * .29, H * .82, W * .64, H * .045); },
  // Les Cloches: hand-lettered in ink with a brush, a little splatter, a bell-rope flourish
  bells(L) { const { W, H, g } = L; const ink = '#1e1820'; const t = L.text('Les Cloches', W * .5, H * .58, '%px "Kaushan Script", Lobster, cursive', H * .5, { max: W * .92 });
    const s = L.text('de Bonsecours', W * .62, H * .92, 'italic 600 %px Fraunces, Georgia, serif', H * .22, { ls: .04 });
    const tt = L.tint(t, ink); L.wear(tt, .07, 'grain'); L.put(L.tint(t, 'rgba(30,24,32,.3)'), { x: .2, y: .1, blur: .15 }); L.put(tt); L.put(L.inner(t, .3, .3, .25, 'rgba(120,100,120,.35)'));
    L.put(L.tint(s, '#8a2a2a'));
    const r = rng(11); g.fillStyle = ink; for (let i = 0; i < 26; i++) { const x = W * (.1 + r() * .8), y = H * (.1 + r() * .3), q = r() * .35 + .05; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }
    g.strokeStyle = ink; g.lineWidth = .35; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * .06, H * .7); g.bezierCurveTo(W * .2, H * .98, W * .4, H * .64, W * .5, H * .74); g.stroke(); },
  // La Ruelle: a pink-and-cyan neon tube script on a dark board with its clips and a wire
  ruelle(L) { const { W, H, g } = L; g.fillStyle = 'rgba(10,8,16,.55)'; rr(g, 1, H * .1, W - 2, H * .8, 2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = .2; g.stroke();
    const f = '%px Yellowtail, Lobster, cursive', t = L.text('La Ruelle', W * .5, H * .7, f, H * .58, { max: W * .86 }); const tube = L.text('La Ruelle', W * .5, H * .7, f, H * .58, { max: W * .86, stroke: H * .035, noFill: true });
    L.put(L.tint(tube, '#100810'), { x: .5, y: .7, blur: .3, a: .7 }); L.glow(tube, '#ff3aa8', 1.6, 2, .85); L.glow(tube, '#ff7ad0', .5, 1, .9); L.put(L.tint(tube, '#ffe6f6'));
    const u = L.mask(x => { x.lineWidth = H * .035; x.lineCap = 'round'; x.beginPath(); x.moveTo(W * .2, H * .82); x.lineTo(W * .82, H * .82); x.stroke(); }); L.glow(u, '#3ae8ff', 1.2, 2, .8); L.put(L.tint(u, '#e0fcff'));
    g.fillStyle = '#4a4a52'; for (const x of [.15, .5, .85]) g.fillRect(W * x - .3, H * .12, .6, H * .12); },
  // 1611: the year carved into a dark oak board: grain, deep V cuts lit from the top left, a wax-gold fill in the cuts
  traite(L) { const { W, H, g } = L; const B = L.mask(x => { rr(x, .5, .5, W - 1, H - 1, 1.2); x.fill(); }); const wb = L.paint(B, x => { x.fillStyle = '#6a4228'; x.fillRect(0, 0, W, H); }); fillTex(wb.g, 'wood', 1, 'source-atop', L.r / 5); wb.g.save(); wb.g.globalCompositeOperation = 'source-atop'; wb.g.fillStyle = 'rgba(40,20,8,.45)'; wb.g.fillRect(0, 0, W, H); wb.g.restore(); L.put(wb);
    L.put(L.inner(B, .5, .5, .4, 'rgba(255,220,170,.35)')); L.put(L.inner(B, -.6, -.6, .5, 'rgba(0,0,0,.6)'));
    const t = L.text('1611', W * .5, H * .78, '%px Rye, "Pirata One", Georgia, serif', H * .76, { ls: .04, max: W * .86 });
    L.put(L.tint(t, '#24140a')); L.put(L.inner(t, .6, .6, .4, 'rgba(0,0,0,.85)')); L.put(L.inner(t, -.5, -.5, .35, 'rgba(255,210,150,.45)'));
    const gold = L.paint(t, x => { x.fillStyle = lg(x, 0, H * .2, 0, H * .8, ['rgba(232,182,100,0)', 'rgba(232,182,100,.35)']); x.fillRect(0, 0, W, H); }); L.put(gold); },
  // Habitat: the letters are cast concrete blocks, board-formed, stacked and offset like the modules, deep shadows under each
  habitat(L) { const { W, H, g } = L; const t = L.text('HABITAT', W * .5, H * .78, '800 %px Syne, "Bebas Neue", Inter, sans-serif', H * .66, { ls: .03, max: W * .94 });
    L.depth(t, 7, .18, .2, '#24221e', '#4a4640'); shadowOf(L, t, 1.3, 1.6, 1, .5);
    const f = L.paint(t, x => { x.fillStyle = lg(x, 0, H * .2, 0, H * .8, ['#d8d0c2', '#a49c90']); x.fillRect(0, 0, W, H); }); L.texOn(f, t, 'concrete', 1, 'multiply', L.r / 8); L.put(f);
    L.put(L.inner(t, .35, .35, .2, 'rgba(255,250,240,.6)')); L.put(L.inner(t, -.4, -.4, .3, 'rgba(0,0,0,.5)'));
    g.fillStyle = 'rgba(40,36,30,.6)'; g.font = `600 ${H * .14}px "Josefin Sans", sans-serif`; g.textAlign = 'right'; if (g.letterSpacing !== undefined) g.letterSpacing = H * .08 + 'px'; g.fillText('67', W * .98, H * .16); if (g.letterSpacing !== undefined) g.letterSpacing = '0px'; },
  // The Big O: chrome, a sky-to-horizon reflection in the letters, a white rim, a light streak and a flare on the O
  bigo(L) { const { W, H, g } = L; const t = L.text('THE BIG O', W * .5, H * .76, '900 %px Orbitron, Bungee, Inter, sans-serif', H * .5, { ls: .04, max: W * .94, skew: -.12 });
    L.depth(t, 5, .12, .2, '#1a1430', '#4a3a7a'); L.put(L.grow(t, .25, '#f4f0ff'));
    L.put(L.paint(t, x => { x.fillStyle = lg(x, 0, H * .28, 0, H * .78, [[0, '#2a5aa8'], [.38, '#cfe6ff'], [.5, '#ffffff'], [.52, '#3a2a40'], [.7, '#c86a8a'], [1, '#ffe0c0']]); x.fillRect(0, 0, W, H); }));
    L.put(L.inner(t, .2, .2, .1, 'rgba(255,255,255,.7)'));
    const fx = W * .86, fy = H * .32; g.fillStyle = rg(g, fx, fy, 0, H * .45, ['rgba(255,255,255,.95)', 'rgba(180,210,255,.3)', 'rgba(180,210,255,0)']); g.fillRect(fx - H, fy - H, H * 2, H * 2);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(fx - H * .7, fy); g.lineTo(fx, fy - .2); g.lineTo(fx + H * .7, fy); g.lineTo(fx, fy + .2); g.fill(); g.beginPath(); g.moveTo(fx, fy - H * .35); g.lineTo(fx + .15, fy); g.lineTo(fx, fy + H * .35); g.lineTo(fx - .15, fy); g.fill(); },
  // La Ville Souterraine: a vitreous enamel sign: navy plate, cream border, white letters, the métro arrow, gloss and a few chips
  souterrain(L) { const { W, H, g } = L; const P = L.mask(x => { rr(x, .6, .6, W - 1.2, H - 1.2, H * .22); x.fill(); }); shadowOf(L, P, .5, .8, .6, .55);
    L.put(L.paint(P, x => { x.fillStyle = lg(x, 0, 0, 0, H, ['#2a3e8a', '#1a2a66']); x.fillRect(0, 0, W, H); }));
    g.strokeStyle = '#efe6d0'; g.lineWidth = H * .07; rr(g, H * .14, H * .14, W - H * .28, H - H * .28, H * .14); g.stroke();
    g.fillStyle = '#efe6d0'; g.beginPath(); g.arc(H * .5, H * .5, H * .25, 0, TAU); g.fill(); g.fillStyle = '#1a2a66'; g.beginPath(); g.moveTo(H * .36, H * .58); g.lineTo(H * .5, H * .36); g.lineTo(H * .64, H * .58); g.lineTo(H * .56, H * .58); g.lineTo(H * .5, H * .48); g.lineTo(H * .44, H * .58); g.fill();
    const a = L.text('LA VILLE', W * .6, H * .43, '700 %px "Josefin Sans", sans-serif', H * .2, { ls: .3 }), b = L.text('SOUTERRAINE', W * .6, H * .74, '700 %px "Josefin Sans", sans-serif', H * .3, { ls: .08, max: W * .6 });
    for (const m of [a, b]) { L.put(L.tint(m, 'rgba(0,0,0,.4)'), { x: .1, y: .15 }); L.put(L.tint(m, '#f6f0e0')); }
    L.put(L.paint(P, x => { x.fillStyle = lg(x, 0, 0, W * .4, H, ['rgba(255,255,255,.35)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)']); x.fillRect(0, 0, W, H * .5); }));
    const r = rng(5); for (let i = 0; i < 7; i++) { const x = r() < .5 ? r() * W : (r() < .5 ? 1.2 : W - 1.2), y = x > 1.5 && x < W - 1.5 ? (r() < .5 ? 1 : H - 1) : r() * H; g.fillStyle = '#2a2a2e'; g.beginPath(); g.ellipse(x, y, .3 + r() * .5, .25 + r() * .4, r() * 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(160,90,50,.6)'; g.beginPath(); g.arc(x + .1, y + .1, .18, 0, TAU); g.fill(); }
    g.fillStyle = '#c8c4bc'; for (const [x, y] of [[1.6, 1.6], [W - 1.6, 1.6], [1.6, H - 1.6], [W - 1.6, H - 1.6]]) { g.beginPath(); g.arc(x, y, .45, 0, TAU); g.fill(); } },
  // Calèche: gilded serif capitals on black lacquer, a gold pinstripe, the gold leaf catching light
  caleche(L) { const { W, H, g } = L; const P = L.mask(x => { rr(x, .5, H * .08, W - 1, H * .84, H * .12); x.fill(); }); shadowOf(L, P, .4, .6, .6, .5);
    L.put(L.paint(P, x => { x.fillStyle = lg(x, 0, 0, 0, H, ['#2a2026', '#0c080a']); x.fillRect(0, 0, W, H); })); L.put(L.paint(P, x => { x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, 0, W, H * .3); }));
    g.strokeStyle = '#c8963a'; g.lineWidth = .22; rr(g, 1.6, H * .2, W - 3.2, H * .6, H * .06); g.stroke();
    const t = L.text('CALÈCHE', W * .5, H * .66, '900 %px Cinzel, "Playfair Display", Georgia, serif', H * .4, { ls: .08, max: W * .8 }); shadowOf(L, t, .25, .35, .2, .8);
    bevelFace(L, t, x => lg(x, 0, H * .3, 0, H * .7, ['#fff2c0', '#e8b450', '#a8681e', '#f0c870']), { bev: .2, hi: 'rgba(255,250,220,.9)', lo: 'rgba(80,40,0,.7)', spec: .5 }); },
  // Pigeon Square: an embroidered patch: a felt oval, satin-stitched letters, a merrowed rim
  pigeons(L) { const { W, H, g } = L; const P = L.mask(x => { x.beginPath(); x.ellipse(W / 2, H / 2, W / 2 - .8, H / 2 - .8, 0, 0, TAU); x.fill(); }); shadowOf(L, P, .3, .6, .5, .5);
    const f = L.paint(P, x => { x.fillStyle = '#3a4a6a'; x.fillRect(0, 0, W, H); }); L.texOn(f, P, 'felt', .5, 'overlay', 1); L.put(f);
    const rim = L.mask(x => { x.lineWidth = H * .09; x.beginPath(); x.ellipse(W / 2, H / 2, W / 2 - 1.4, H / 2 - 1.4, 0, 0, TAU); x.stroke(); });
    L.put(L.paint(rim, x => { x.fillStyle = '#e8b664'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(90,60,20,.55)'; x.lineWidth = .12; for (let a = 0; a < W * 2; a += .45) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a - H * .6, H); x.stroke(); } }));
    const t = L.text('Pigeon Square', W * .5, H * .64, '%px Lobster, "Kaushan Script", cursive', H * .36, { max: W * .78 });
    const sat = L.paint(t, x => { x.fillStyle = '#f3ead8'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(120,100,80,.45)'; x.lineWidth = .1; for (let a = -H; a < W + H; a += .32) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a + H * .5, H); x.stroke(); } });
    L.put(L.tint(t, 'rgba(0,0,0,.45)'), { x: .2, y: .3, blur: .2 }); L.put(sat); L.put(L.inner(t, -.2, -.2, .15, 'rgba(0,0,0,.35)'));
    g.setLineDash([.4, .35]); g.strokeStyle = 'rgba(243,234,216,.7)'; g.lineWidth = .14; g.beginPath(); g.ellipse(W / 2, H / 2, W / 2 - 2.6, H / 2 - 2.6, 0, 0, TAU); g.stroke(); g.setLineDash([]); },
  // Quai Skate: a spray-paint tag on brick, a white outline sticker edge, drips
  skate(L) { const { W, H, g } = L; const t = L.text('Quai Skate', W * .5, H * .7, '%px "Permanent Marker", "Kaushan Script", cursive', H * .52, { max: W * .9, skew: -.08 });
    L.put(L.grow(t, .9, '#14121a')); L.put(L.grow(t, .55, '#f4f0e8'));
    const f = L.paint(t, x => { x.fillStyle = lg(x, 0, H * .25, 0, H * .75, ['#ffd84a', '#ff7a3a', '#e83a6a']); x.fillRect(0, 0, W, H); }); L.wear(f, .06, 'grain'); L.put(f);
    L.put(L.paint(t, x => { x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, H * .3, W, H * .06); }));
    const d = t.g.getImageData(0, Math.floor(H * .66 * L.r), t.o.width, 1).data; g.fillStyle = '#e83a6a'; for (let px = 0; px < t.o.width; px += Math.ceil(L.r * 2.5)) if (d[px * 4 + 3] > 200 && hs(px) < .4) { const x = px / L.r; g.fillRect(x, H * .66, .3, H * (.1 + hs(px * 5) * .2)); g.beginPath(); g.arc(x + .15, H * (.76 + hs(px * 5) * .2), .3, 0, TAU); g.fill(); } },
  // Snow Plow: municipal stencil on an orange steel plate, black and yellow chevrons, reflective rivets
  plow(L) { const { W, H, g } = L; const P = L.mask(x => { rr(x, .5, .5, W - 1, H - 1, .8); x.fill(); }); shadowOf(L, P, .4, .7, .5, .5);
    const pl = L.paint(P, x => { x.fillStyle = lg(x, 0, 0, 0, H, ['#ffa030', '#e07010']); x.fillRect(0, 0, W, H); }); L.texOn(pl, P, 'brushed', .25, 'overlay', L.r / 6); L.put(pl);
    g.save(); g.beginPath(); g.rect(.5, H * .78, W - 1, H * .22 - .5); g.clip(); for (let x = -H; x < W + H; x += H * .4) { g.fillStyle = '#16141a'; g.beginPath(); g.moveTo(x, H); g.lineTo(x + H * .2, H * .78); g.lineTo(x + H * .4, H * .78); g.lineTo(x + H * .2, H); g.fill(); } g.restore(); g.fillStyle = '#ffd820'; g.fillRect(.5, H * .76, W - 1, H * .03);
    const t = L.text('SNOW PLOW', W * .5, H * .64, '%px "Black Ops One", "Stardos Stencil", Impact, sans-serif', H * .44, { ls: .04, max: W * .86 });
    const ink = L.tint(t, '#16141a'); L.wear(ink, .12, 'noise', L.r / 2); L.put(L.tint(t, 'rgba(20,18,26,.35)'), { blur: .25 }); L.put(ink);
    for (const [x, y] of [[1.6, 1.6], [W - 1.6, 1.6], [1.6, H * .7], [W - 1.6, H * .7]]) { g.fillStyle = rg(g, x - .15, y - .15, 0, .5, ['#ffffff', '#c0c0c8', '#5a5a62']); g.beginPath(); g.arc(x, y, .45, 0, TAU); g.fill(); } },
  // Lighthouse: an engraved brass plate: brushed, bevelled, the name cut in and filled black, a star of rays
  lighthouse(L) { const { W, H, g } = L; const P = L.mask(x => { rr(x, .5, .5, W - 1, H - 1, H * .3); x.fill(); }); shadowOf(L, P, .4, .7, .5, .5);
    const b = L.paint(P, x => { x.fillStyle = lg(x, 0, 0, W, H, ['#f0d088', '#b8862e', '#e8c070', '#8a5c1a']); x.fillRect(0, 0, W, H); }); L.texOn(b, P, 'brushed', .45, 'overlay', L.r / 5); L.put(b);
    L.put(L.inner(P, .5, .5, .3, 'rgba(255,245,210,.8)')); L.put(L.inner(P, -.5, -.5, .3, 'rgba(60,30,0,.7)'));
    g.strokeStyle = 'rgba(70,40,0,.6)'; g.lineWidth = .15; rr(g, 1.4, 1.4, W - 2.8, H - 2.8, H * .22); g.stroke();
    const t = L.text('LIGHTHOUSE', W * .6, H * .64, '600 %px Cinzel, Georgia, serif', H * .36, { ls: .12, max: W * .64 });
    L.put(L.tint(t, '#2a1a08')); L.put(L.inner(t, .25, .25, .12, 'rgba(0,0,0,.8)')); L.put(L.inner(t, -.2, -.2, .1, 'rgba(255,240,200,.6)'), { a: .8 });
    const cx = H * .55, cy = H * .5; g.strokeStyle = '#3a2408'; g.lineWidth = .2; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r0 = H * .1, r1 = H * (i % 2 ? .22 : .32); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
    g.fillStyle = '#3a2408'; g.beginPath(); g.arc(cx, cy, H * .07, 0, TAU); g.fill(); },
  // Bagel Oven: a bakery ink stamp on kraft paper: a double ring, a slab serif, the ink thinned by the paper
  bagel(L) { const { W, H, g } = L; const P = L.layer(); P.g.fillStyle = '#b88a5c'; P.g.fillRect(0, 0, W, H); fillTex(P.g, 'kraft', 1, 'source-over'); P.g.globalCompositeOperation = 'destination-in'; rr(P.g, 0, 0, W, H, 1); P.g.fill(); L.put(P);
    const st = L.mask(x => { x.translate(W / 2, H / 2); x.rotate(-.05); x.translate(-W / 2, -H / 2); x.lineWidth = .5; rr(x, 2, H * .12, W - 4, H * .76, H * .38); x.stroke(); x.lineWidth = .2; rr(x, 3, H * .2, W - 6, H * .6, H * .3); x.stroke();
      setText(x, 'BAGEL OVEN', W / 2, H * .62, '%px Rye, "Abril Fatface", Georgia, serif', H * .34, { ls: .06, max: W * .76 }); setText(x, 'MAPLE  WOOD  FIRED', W / 2, H * .8, '600 %px "Josefin Sans", sans-serif', H * .09, { ls: .3 }); });
    const ink = L.tint(st, '#7a1e1a'); L.wear(ink, .22, 'noise', L.r / 2); L.wear(ink, .12, 'grain'); L.put(ink, { op: 'multiply', a: .95 }); },
  // Métro: the backlit box sign: white type on blue light, the arrow glowing, a steel frame
  metro(L) { const { W, H, g } = L; g.fillStyle = '#121318'; rr(g, .3, .3, W - .6, H - .6, .8); g.fill(); const P = L.mask(x => { rr(x, 1.1, 1.1, W - 2.2, H - 2.2, .4); x.fill(); });/* the station sign at 3 a.m.: its blue gone dark, grimed, a red glow on it */
    L.glow(P, '#c81e1e', 1.2, 1, .3); L.put(L.paint(P, x => { x.fillStyle = rg(x, W * .3, H * .3, 0, W * .7, ['#1c2c58', '#0a1026']); x.fillRect(0, 0, W, H); })); L.put(L.wear(L.texIn(P, 'grain', .5, 'source-over', 1), .25), { op: 'multiply', a: .6 });
    const ar = L.mask(x => { const cx = H * .5, cy = H * .5, R = H * .28; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(cx, cy, R * .78, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over';
      x.beginPath(); x.moveTo(cx - R * .55, cy + R * .3); x.lineTo(cx, cy - R * .5); x.lineTo(cx + R * .55, cy + R * .3); x.lineTo(cx + R * .25, cy + R * .3); x.lineTo(cx, cy - R * .05); x.lineTo(cx - R * .25, cy + R * .3); x.fill(); });
    const t = L.text('MÉTRO', W * .63, H * .72, '900 %px Inter, "Helvetica Neue", Arial, sans-serif', H * .56, { ls: .06, max: W * .54 }); for (const m of [ar, t]) { L.glow(m, '#ff3a2a', .6, 1, .35); L.put(L.wear(L.tint(m, '#d8d4cc'), .18)); }
    L.put(L.paint(P, x => { x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(0, 0, W, H * .45); })); },
  // Poutine Tower: fat glossy cheese-curd letters, extruded, with gravy running off the top
  poutine(L) { const { W, H, g } = L; const t = L.text('POUTINE', W * .5, H * .64, '%px Shrikhand, Bungee, "Fredoka", sans-serif', H * .52, { max: W * .92 });
    L.depth(t, 6, .1, .22, '#5a2a0a', '#a8601a'); shadowOf(L, t, .4, 1.6, .6, .5);
    bevelFace(L, t, x => lg(x, 0, H * .2, 0, H * .7, ['#fff6c8', '#f4cc50', '#e09a20']), { bev: .5, hi: 'rgba(255,255,240,.95)', lo: 'rgba(120,60,0,.6)', spec: .36 });
    const gv = L.mask(x => { x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, H * .3); for (let i = 20; i >= 0; i--) { const xx = i / 20 * W, dr = hs(i * 13) < .3 ? H * (.16 + hs(i) * .14) : H * .02 * hs(i * 3); x.lineTo(xx, H * .3 + dr); } x.closePath(); x.fill(); });
    const gm = L.layer(); gm.g.drawImage(t.o, 0, 0, W, H); gm.g.globalCompositeOperation = 'destination-in'; gm.g.drawImage(gv.o, 0, 0, W, H); gm.g.globalCompositeOperation = 'source-over';
    const gravy = L.paint(gm, x => { x.fillStyle = lg(x, 0, 0, 0, H * .5, ['#7a3a10', '#4a1e06']); x.fillRect(0, 0, W, H); }); L.put(gravy); L.put(L.inner(gm, .25, .25, .2, 'rgba(255,200,150,.6)'));
    const s = L.text('TOWER', W * .5, H * .95, '700 %px Fredoka, sans-serif', H * .2, { ls: .4 }); L.put(L.tint(s, '#fff2d8')); },
  // Miko's Life Mini: sign-writer's gold leaf script with a shadow line, MINI in a small enamel lozenge
  mini(L) { const { W, H, g } = L; const t = L.text("Miko's Life", W * .5, H * .66, '%px Lobster, Yellowtail, cursive', H * .6, { max: W * .9 });
    L.put(L.grow(t, .35, '#2a1408')); shadowOf(L, t, .7, .8, .1, .9, '#1a0c06');
    bevelFace(L, t, x => lg(x, 0, H * .2, 0, H * .7, ['#fff4c8', '#f0c060', '#b87820', '#f8d888']), { bev: .2, hi: 'rgba(255,255,230,.9)', lo: 'rgba(90,50,0,.6)', spec: .45 });
    g.fillStyle = '#d8343c'; rr(g, W * .62, H * .74, W * .26, H * .2, H * .1); g.fill(); g.fillStyle = '#f4efe6'; setText(g, 'MINI', W * .75, H * .9, '700 %px "Josefin Sans", sans-serif', H * .14, { ls: .3 }); },
  // the arcade classics: bevelled pixel type with a phosphor glow
  dash(L) { arcade(L, 'BANANA DASH', ['#fff7a0', '#ffd84a', '#e8a020']); }, snake(L) { arcade(L, 'MONKEY SNAKE', ['#d8ffb0', '#6ae07a', '#2a9a4a']); }, pong(L) { arcade(L, 'PONG', ['#ffffff', '#cfe4ff', '#8ab8ff']); },
};
// ---- the studios' wordmarks (studios.js animates them)
Object.assign(ST, {
  // Tuque Rouge: a red felt band, the name satin-stitched in cream, a running stitch round the edge
  s_tuque(L) { const { W, H, g } = L; const P = L.mask(x => { rr(x, .6, .8, W - 1.2, H - 1.6, H * .5); x.fill(); }); shadowOf(L, P, .3, .7, .6, .55);
    const f = L.paint(P, x => { x.fillStyle = lg(x, 0, 0, 0, H, ['#e0404a', '#a8202c']); x.fillRect(0, 0, W, H); }); L.texOn(f, P, 'felt', .55, 'overlay', 1); L.put(f); L.put(L.inner(P, .3, .3, .3, 'rgba(255,200,200,.35)')); L.put(L.inner(P, -.4, -.4, .4, 'rgba(60,0,10,.5)'));
    g.setLineDash([.6, .45]); g.strokeStyle = 'rgba(244,239,230,.85)'; g.lineWidth = .16; rr(g, 1.6, 1.8, W - 3.2, H - 3.6, H * .4); g.stroke(); g.setLineDash([]);
    const t = L.text('Tuque Rouge', W / 2, H * .68, 'italic 600 %px Fraunces, Georgia, serif', H * .52, { max: W * .82 });
    L.put(L.tint(t, 'rgba(60,0,10,.6)'), { x: .15, y: .25, blur: .15 }); L.put(L.paint(t, x => { x.fillStyle = '#f6efe2'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(150,120,100,.5)'; x.lineWidth = .09; for (let a = -H; a < W + H; a += .26) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a + H * .4, H); x.stroke(); } })); L.put(L.inner(t, -.15, -.15, .1, 'rgba(0,0,0,.3)')); },
  // Studio Mikomori: gold leaf on lacquer-dark, the light of a lantern caught in it
  s_mikomori(L) { const { W, H, g } = L; const s = L.text('STUDIO', W / 2, H * .3, '600 %px "Josefin Sans", sans-serif', H * .16, { ls: .5 });
    L.put(L.tint(s, '#e8b664')); const t = L.text('Mikomori', W / 2, H * .86, 'italic 600 %px Fraunces, Georgia, serif', H * .62, { max: W * .94 });
    L.glow(t, 'rgba(255,190,110,.6)', 1.2, 1, .5); shadowOf(L, t, .2, .4, .3, .7);
    bevelFace(L, t, x => lg(x, 0, H * .4, 0, H * .9, ['#fff4cc', '#f0c060', '#9a6418', '#f6d890']), { bev: .22, hi: 'rgba(255,250,220,.95)', lo: 'rgba(70,35,0,.7)', spec: .5 }); },
  // Miko & Pigeon: letterpress: the names pressed into thick cream paper in navy, the ampersand in red, a hair off register
  s_pigeon(L) { const { W, H, g } = L; const a = L.text('Miko', W * .22, H * .74, 'italic 600 %px Fraunces, Georgia, serif', H * .56), b = L.text('Pigeon', W * .75, H * .74, 'italic 600 %px Fraunces, Georgia, serif', H * .56), am = L.text('&', W * .465, H * .76, 'italic 600 %px Fraunces, Georgia, serif', H * .62);
    for (const m of [a, b, am]) { L.put(L.tint(m, 'rgba(255,255,255,.8)'), { x: .12, y: .18 }); L.put(L.tint(m, 'rgba(90,70,40,.35)'), { x: -.08, y: -.12 }); }
    for (const [m, col] of [[a, '#1c274c'], [b, '#1c274c'], [am, '#d8343c']]) { const k = L.tint(m, col); L.wear(k, .08, 'grain'); L.put(k, { x: m === am ? .15 : 0 }); L.put(L.inner(m, -.12, -.12, .08, 'rgba(0,0,0,.35)')); } },
  // Truffe: fat glossy black letters, like the wet leather of a nose: extruded, a cold highlight running along the top
  s_truffe(L) { const { W, H, g } = L; const t = L.text('truffe', W / 2, H * .74, '700 %px Fredoka, "Trebuchet MS", sans-serif', H * .76, { ls: .02 });
    L.depth(t, 6, .08, .2, '#050405', '#2a2428'); shadowOf(L, t, .3, 1.4, .6, .6); L.glow(t, 'rgba(232,182,100,.35)', 1.2, 1, .6);
    bevelFace(L, t, x => lg(x, 0, H * .15, 0, H * .8, ['#7a7078', '#3a3238', '#141014']), { bev: .45, hi: 'rgba(255,255,255,.75)', lo: 'rgba(0,0,0,.8)', spec: .5 });
    L.put(L.texIn(t, 'noise', .25, 'source-in', L.r / 2), { op: 'overlay', a: .5 }); L.put(L.paint(t, x => { x.fillStyle = lg(x, 0, H * .18, 0, H * .36, ['rgba(255,255,255,0)', 'rgba(232,240,255,.55)', 'rgba(255,255,255,0)']); x.fillRect(0, 0, W, H); })); },
  // Moonbark: brushed silver capitals, a cool bevel, the moon's sheen across them
  s_moonbark(L) { const { W, H } = L; const t = L.text('MOONBARK', W / 2, H * .78, '600 %px "Josefin Sans", "Gill Sans", sans-serif', H * .7, { ls: .28, max: W * .96 });
    L.glow(t, 'rgba(170,190,255,.5)', 1, 1, .5); shadowOf(L, t, .2, .4, .2, .8);
    const f = L.paint(t, x => { x.fillStyle = lg(x, 0, H * .2, 0, H * .8, ['#ffffff', '#b8bcc8', '#6a6e7a', '#d8dce8']); x.fillRect(0, 0, W, H); }); L.texOn(f, t, 'brushed', .5, 'overlay', L.r / 6); L.put(f);
    L.put(L.inner(t, .18, .18, .1, 'rgba(255,255,255,.9)')); L.put(L.inner(t, -.18, -.18, .1, 'rgba(10,14,40,.7)')); },
  // Red Fawn Works: heavy block capitals, extruded in dark steel, a red enamel face, lit from the top left
  s_redfawn(L) { const { W, H } = L; const t = L.text('RED FAWN WORKS', W / 2, H * .72, '%px "Bebas Neue", "Black Ops One", Impact, sans-serif', H * .7, { ls: .1, max: W * .94 });
    L.depth(t, 7, .14, .2, '#141416', '#3a3a40'); shadowOf(L, t, .5, 1.6, .7, .6);
    bevelFace(L, t, x => lg(x, 0, H * .2, 0, H * .75, ['#f06a50', '#c8402a', '#8a2416']), { bev: .3, hi: 'rgba(255,220,200,.9)', lo: 'rgba(40,0,0,.7)', spec: .4 }); },
});
function arcade(L, s, cols) { const { W, H } = L; const t = L.text(s, W * .5, H * .74, '%px VT323, monospace', H * .8, { ls: .05, max: W * .94 }); L.depth(t, 4, 0, .22, '#140a20', '#3a1a5a'); L.glow(t, cols[1], 1, 1, .6);
  bevelFace(L, t, x => lg(x, 0, H * .2, 0, H * .8, cols), { bev: .2 }); }
export const LOGO = { silo: [64, 22], verglas: [64, 22], deadwinter: [60, 24], expo: [64, 20], bells: [64, 24], ruelle: [60, 22], traite: [50, 22], habitat: [70, 18], bigo: [70, 18], souterrain: [72, 22],
  caleche: [64, 18], pigeons: [62, 22], skate: [64, 22], plow: [64, 20], lighthouse: [66, 18], bagel: [64, 22], metro: [52, 20], poutine: [64, 24], mini: [64, 22], dash: [70, 16], snake: [70, 16], pong: [44, 16],
  s_tuque: [74, 18], s_mikomori: [76, 26], s_pigeon: [96, 26], s_truffe: [64, 22], s_moonbark: [110, 18], s_redfawn: [110, 20] };

// ---------------------------------------------------------------- the cache: a logo at a resolution, redrawn when a font arrives
const CACHE = new Map();
const bucket = px => Math.min(12, Math.max(2, Math.pow(2, Math.ceil(Math.log2(Math.max(1, px))))));
let win = 0, spent = 0;/* building logos costs: at most ~18 ms of it in any 50 ms, the rest waits (an older or smaller copy shows meanwhile) */
export function logoCanvas(id, r) { const sz = LOGO[id]; if (!sz || !ST[id]) return null; loadFonts(); const k = id + ':' + r, e = CACHE.get(k); if (e && e.gen === GEN) return e.o;
  const now = performance.now(); if (now - win > 50) { win = now; spent = 0; }
  let stale = e && e.o; if (!stale) for (const q of [12, 8, 4, 2]) { const f = q !== r && CACHE.get(id + ':' + q); if (f) { stale = f.o; break; } }
  if (stale && ((e && now - e.at < 400) || spent > 18)) return stale;/* (fonts trickle in: redraw at most every 0.4 s) */
  if (!stale && spent > 30) return null;
  const L = board(sz[0], sz[1], r); try { ST[id](L); } catch (err) { /* a canvas feature missing: the plain name is better than nothing */ L.g.fillStyle = '#f3ead8'; setText(L.g, id, sz[0] / 2, sz[1] * .7, '%px Fraunces, serif', sz[1] * .5); }
  spent += performance.now() - now; CACHE.set(k, { o: L.o, gen: GEN, at: performance.now() }); return L.o; }
// draw a game's logo centred on x, y, w units wide; returns its height
export function drawLogo(c, id, x, y, w, a = 1) { const sz = LOGO[id]; if (!sz) return 0; const h = w * sz[1] / sz[0], m = c.getTransform(), px = Math.hypot(m.a, m.b) * w / sz[0], o = logoCanvas(id, bucket(px));
  if (o) { c.save(); c.globalAlpha *= a; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(o, x - w / 2, y - h / 2, w, h); c.restore(); } return h; }

// ---------------------------------------------------------------- cover finish: over a 96×56 cover, a light, a haze, grain, a vignette, then the logo
const FX = new Map();
function fxCanvas(o, r) { const k = JSON.stringify(o) + r, e = FX.get(k); if (e) return e; const L = board(96, 56, r), g = L.g;
  for (const [x, y, rad, col] of o.lights || []) { g.globalCompositeOperation = 'screen'; g.fillStyle = rg(g, x, y, 0, rad, [col, 'rgba(0,0,0,0)']); g.fillRect(0, 0, 96, 56); g.globalCompositeOperation = 'source-over'; }
  if (o.sheen) { g.globalCompositeOperation = 'soft-light'; g.fillStyle = lg(g, 0, 0, 96, 56, ['rgba(255,240,220,.35)', 'rgba(128,128,128,0)', 'rgba(0,0,30,.35)']); g.fillRect(0, 0, 96, 56); g.globalCompositeOperation = 'source-over'; }
  if (o.rays) { const [x, y, col] = o.rays; g.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (hs(i * 7) - .5) * 2.4, w = .03 + hs(i) * .05; g.fillStyle = lg(g, x, y, x + Math.cos(a) * 70, y + Math.sin(a) * 70, [col, 'rgba(0,0,0,0)']); g.beginPath(); g.moveTo(x, y); g.arc(x, y, 80, a - w, a + w); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  if (o.haze) { g.fillStyle = lg(g, 0, 56 * o.haze[0], 0, 56, ['rgba(0,0,0,0)', o.haze[1]]); g.fillRect(0, 0, 96, 56); }
  g.fillStyle = lg(g, 0, 0, 0, 22, ['rgba(0,0,0,.45)', 'rgba(0,0,0,0)']); g.fillRect(0, 0, 96, 22);/* a dark top, for the logo */
  g.fillStyle = rg(g, 48, 30, 20, 62, ['rgba(0,0,0,0)', `rgba(0,0,0,${o.vig ?? .55})`]); g.fillRect(0, 0, 96, 56);
  const gr = L.layer(), tk = o.tex || 'grain'; fillTex(gr.g, tk, 1, 'source-over', tk === 'grain' ? Math.max(1, r / 3) : Math.max(1, r / 6)); L.put(gr, { op: 'overlay', a: (o.texA ?? .16) * (tk === 'grain' ? .5 : .8) });
  FX.set(k, L.o); return L.o; }
export function coverFx(c, id, o = {}) { const m = c.getTransform(), px = Math.hypot(m.a, m.b), r = Math.min(8, bucket(px)); c.save(); c.imageSmoothingEnabled = true; c.drawImage(fxCanvas(o, r), 0, 0, 96, 56);
  const sz = LOGO[id]; if (o.logo !== false && sz) { const w = Math.min(o.lw ?? 52, 15 * sz[0] / sz[1]); drawLogo(c, id, o.lx ?? 48, o.ly ?? 3 + w * sz[1] / sz[0] / 2, w); } c.restore(); }

// each game's cover finish: its lights (x, y, radius, colour) screened over the art, rays, a haze rising from the ground, the vignette, the texture
export const COVERFX = {
  mini: { lights: [[70, 30, 26, 'rgba(255,170,110,.55)'], [48, 56, 40, 'rgba(232,128,106,.25)']], haze: [.55, 'rgba(232,128,106,.22)'], sheen: 1 },
  caleche: { lights: [[22, 28, 16, 'rgba(255,214,140,.55)'], [78, 26, 16, 'rgba(255,214,140,.55)']], haze: [.6, 'rgba(60,52,100,.35)'], tex: 'noise', texA: .2 },
  pigeons: { lights: [[70, 46, 22, 'rgba(232,182,100,.3)']], haze: [.5, 'rgba(160,140,160,.2)'], sheen: 1, tex: 'paper', texA: .2 },
  skate: { lights: [[76, 12, 22, 'rgba(244,240,220,.4)']], haze: [.6, 'rgba(40,50,110,.35)'] },
  plow: { lights: [[50, 25, 18, 'rgba(255,138,42,.6)']], haze: [.4, 'rgba(220,230,250,.18)'], tex: 'noise', texA: .22 },
  lighthouse: { lights: [[18, 18, 26, 'rgba(255,230,160,.6)']], rays: [18, 18, 'rgba(255,230,160,.18)'], haze: [.5, 'rgba(20,40,80,.3)'] },
  bagel: { lights: [[48, 50, 34, 'rgba(255,130,40,.55)']], rays: [48, 52, 'rgba(255,140,60,.12)'], tex: 'kraft', texA: .18 },
  metro: { lights: [[50, 36, 14, 'rgba(210,220,255,.3)'], [14, 22, 12, 'rgba(255,40,30,.4)']], haze: [.7, 'rgba(4,4,8,.5)'], tex: 'noise', texA: .28, vig: .75 },
  poutine: { lights: [[48, 30, 36, 'rgba(255,190,120,.35)']], sheen: 1, tex: 'paper', texA: .18 },
  silo: { lx: 38, lw: 42, lights: [[54, 30, 26, 'rgba(255,240,210,.3)'], [18, 42, 16, 'rgba(90,255,120,.3)'], [81, 11, 10, 'rgba(255,60,40,.35)']], haze: [.7, 'rgba(30,30,20,.3)'], tex: 'noise', texA: .3, vig: .75 },
  habitat: { lights: [[70, 14, 40, 'rgba(255,210,160,.3)']], sheen: 1, tex: 'concrete', texA: .2 },
  souterrain: { lights: [[48, 40, 30, 'rgba(255,210,140,.35)']], haze: [.7, 'rgba(20,20,40,.35)'] },
  traite: { lights: [[60, 20, 30, 'rgba(255,200,130,.35)']], tex: 'wood', texA: .14, sheen: 1 },
  verglas: { lights: [[64, 44, 14, 'rgba(255,176,96,.55)'], [18, 40, 8, 'rgba(255,240,192,.5)']], haze: [.6, 'rgba(180,210,255,.18)'], tex: 'frost', texA: .25 },
  expo: { lights: [[70, 14, 40, 'rgba(255,240,200,.35)']], sheen: 1, tex: 'paper', texA: .22 },
  bells: { lights: [[48, 20, 40, 'rgba(255,230,190,.3)']], tex: 'paper', texA: .28, sheen: 1 },
  deadwinter: { lights: [[48, 22, 34, 'rgba(255,255,255,.18)']], tex: 'grain', texA: .3, vig: .75 },
  ruelle: { lights: [[30, 30, 30, 'rgba(255,58,168,.3)'], [70, 30, 30, 'rgba(58,232,255,.22)']], haze: [.6, 'rgba(40,10,60,.3)'] },
  bigo: { lights: [[70, 16, 30, 'rgba(160,200,255,.4)']], rays: [70, 16, 'rgba(200,220,255,.12)'], haze: [.6, 'rgba(200,220,255,.15)'] },
  dash: { lights: [[48, 40, 30, 'rgba(244,207,58,.25)']] }, snake: { lights: [[70, 22, 24, 'rgba(232,184,128,.25)']] }, pong: { lights: [[58, 24, 20, 'rgba(255,210,122,.35)']] },
};

// a game's logo on its live title screen (attract): top right, clear of the console's own lines on the left
export function titleLogo(K, id) { const sz = LOGO[id]; if (!sz) return; const w = Math.min(150, 46 * sz[0] / sz[1]), h = w * sz[1] / sz[0], c = K.c; c.save(); c.globalAlpha = 1;
  const g = c.createRadialGradient(K.LW - 92, 14 + h / 2, 4, K.LW - 92, 14 + h / 2, w * .7); g.addColorStop(0, 'rgba(4,5,14,.45)'); g.addColorStop(1, 'rgba(4,5,14,0)'); c.fillStyle = g; c.fillRect(K.LW - 92 - w, 14 + h / 2 - w, w * 2, w * 2);
  drawLogo(c, id, K.LW - 92, 14 + h / 2, w); c.restore(); }
