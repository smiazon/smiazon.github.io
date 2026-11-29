// ============================================================================
//  Fanal's studios: the little houses behind its games, every one named for something of Miko's (her red tuque, her nose, her coat,
//  her pigeon, her bark at the moon). Each has its own animated mark, drawn in the console's 384×216 picture (so it is sharp at any
//  size), about 3.4 s, with a short synthesized sting (sfx.js). The console plays a game's studio when it is launched, before its
//  title; Enter or Space skips it. A game names its studio in catalog.js (studio: 'tuque').
// ============================================================================
import { drawLogo, Lx, loadFonts } from './logo.js';
const TAU = Math.PI * 2;
const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), eo = k => 1 - Math.pow(1 - cl(k), 3), eb = k => { k = cl(k); const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; };
const back = k => { k = cl(k); const s = 1.7; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
const hs = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
function word(c, s, x, y, font, col, ls = 0, k = 1, al = 'center') { c.font = font; if (c.letterSpacing !== undefined) c.letterSpacing = ls + 'px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  let w = 0; for (const ch of s) w += c.measureText(ch).width + ls; w -= ls; let cx = al === 'center' ? x - w / 2 : x; c.fillStyle = col;
  for (let i = 0; i < s.length; i++) { const a = cl(k * (s.length + 2) - i - 1); if (a > 0) { c.globalAlpha = a * (c.__a ?? 1); c.fillText(s[i], cx, y + (1 - eo(a)) * 5); } cx += c.measureText(s[i]).width + ls; }
  c.globalAlpha = c.__a ?? 1; if (c.letterSpacing !== undefined) c.letterSpacing = '0px'; return w; }
function grad(c, a, b, W, H) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); }

// a small Miko head in profile, facing right (fawn, the drooping ear, the red tuque): centre x, y, size s
function mikoHead(c, x, y, s, flip = false) { c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
  c.fillStyle = '#c8703a'; c.beginPath(); c.ellipse(0, 0, 10, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(9, 3, 7, 5, .15, 0, TAU); c.fillStyle = '#f0d4b4'; c.fill();
  c.fillStyle = '#16100c'; c.beginPath(); c.ellipse(15.5, 1.5, 2.2, 1.8, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(4, -2.5, 1.4, 0, TAU); c.fill();
  c.fillStyle = '#7a3a1c'; c.beginPath(); c.ellipse(-4, 1, 3.5, 7, .3, 0, TAU); c.fill();
  c.fillStyle = '#d8343c'; c.beginPath(); c.ellipse(0, -6, 10.5, 7.5, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#f4efe6'; c.fillRect(-11, -7, 22, 3); c.beginPath(); c.arc(0, -15, 3, 0, TAU); c.fill(); c.restore(); }

export const STUDIOS = {
  // ---- Tuque Rouge: her red tuque drops in, bounces, and the name writes itself under it
  tuque: { name: 'Tuque Rouge', dur: 3.4, sting: 'tuque', draw(c, t, W, H) {
    const g = c.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, W * .7); g.addColorStop(0, '#3a0c14'); g.addColorStop(1, '#0c0306'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const k = cl(t / .95), y = -50 + eb(k) * 146, sq = t > .3 && t < .75 ? 1 - Math.sin(cl((t - .3) / .45) * Math.PI) * .12 : 1; c.save(); c.translate(W / 2, y); c.scale(1 + (1 - sq) * .6, sq);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 10, 40, 5, 0, 0, TAU); c.fill();
    c.fillStyle = Lx.rg(c, -12, -34, 4, 62, ['#f45a62', '#d8343c', '#8a1622']); c.beginPath(); c.moveTo(-34, 0); c.bezierCurveTo(-36, -40, -16, -52, 0, -52); c.bezierCurveTo(16, -52, 36, -40, 34, 0); c.closePath(); c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(120,10,24,.55)'; c.lineWidth = 1.6; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * 5.4, 0); c.quadraticCurveTo(i * 4, -30, i * 1.2, -54); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(-12, -32, 8, 14, -.4, 0, TAU); c.fill(); c.restore();
    c.fillStyle = Lx.lg(c, 0, -6, 0, 9, ['#ffffff', '#e8e0d2', '#c8bea8']); c.beginPath(); c.roundRect(-37, -6, 74, 15, 4); c.fill(); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1; for (let i = -34; i < 36; i += 4) { c.beginPath(); c.moveTo(i, -4); c.lineTo(i, 7); c.stroke(); }
    const pb = t > .9 ? Math.sin((t - .9) * 14) * Math.exp(-(t - .9) * 5) * 4 : 0; c.fillStyle = '#f4efe6'; c.beginPath(); c.arc(0, -58 - pb, 11, 0, TAU); c.fill();
    c.fillStyle = 'rgba(0,0,0,.08)'; c.beginPath(); c.arc(3, -55 - pb, 8, 0, TAU); c.fill(); c.restore();
    const pk = back((t - 1.0) / .55); if (pk > 0) { c.save(); c.translate(W / 2, 164); c.rotate((1 - pk) * -.08); c.scale(pk, pk); drawLogo(c, 's_tuque', 0, 0, 150, cl((t - 1.0) / .3)); c.restore(); } } },

  // ---- Studio Mikomori: a lantern of light in a night wood, leaves turning down through it, Miko sitting under the tree
  mikomori: { name: 'Studio Mikomori', dur: 3.6, sting: 'mikomori', draw(c, t, W, H) { grad(c, '#021014', '#0b2a2a', W, H);
    const gl = eo(t / 1.4), g = c.createRadialGradient(W / 2, 92, 4, W / 2, 92, 120 * gl + 10); g.addColorStop(0, `rgba(255,214,140,${.5 * gl})`); g.addColorStop(.4, `rgba(255,190,110,${.16 * gl})`); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#041816'; c.fillRect(W / 2 + 24, 60, 8, 80); for (const [x, y, r] of [[W / 2 + 28, 52, 26], [W / 2 + 6, 62, 18], [W / 2 + 50, 64, 20], [W / 2 + 30, 34, 16]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.fillRect(0, 138, W, H - 138); c.beginPath(); c.ellipse(W / 2, 140, 140, 8, 0, 0, TAU); c.fill();
    c.save(); c.translate(W / 2 - 8, 138); c.fillStyle = '#031210'; c.beginPath(); c.ellipse(0, -9, 8, 10, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(5, -21, 6, 5.5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(10, -19, 4, 2.6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(2, -19, 2, 4.5, .3, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-8, -2); c.quadraticCurveTo(-16, -2, -15, -9); c.lineWidth = 2; c.strokeStyle = '#031210'; c.stroke(); c.restore();
    for (let i = 0; i < 16; i++) { const p = (t * (.16 + hs(i) * .12) + hs(i * 7)) % 1, x = 40 + hs(i * 3) * (W - 80) + Math.sin(t * 1.4 + i) * 14, y = -10 + p * 160, a = Math.sin(p * Math.PI) * cl(t * 2);
      c.save(); c.translate(x, y); c.rotate(t * (1 + hs(i * 5)) * 2 + i); c.globalAlpha = a * .9; c.fillStyle = i % 3 ? '#e8b664' : '#c8603a'; c.beginPath(); c.ellipse(0, 0, 4, 1.8, 0, 0, TAU); c.fill(); c.restore(); } c.globalAlpha = 1;
    const mk = eo((t - 1.1) / 1.0); if (mk > 0) drawLogo(c, 's_mikomori', W / 2, 178 + (1 - mk) * 6, 150, mk);
    const sp = (t - 2.1) / .8; if (sp > 0 && sp < 1) { c.save(); c.globalCompositeOperation = 'lighter'; const x = W / 2 - 80 + sp * 160, q = c.createLinearGradient(x - 18, 0, x + 18, 0); q.addColorStop(0, 'rgba(255,220,150,0)'); q.addColorStop(.5, `rgba(255,220,150,${.25 * Math.sin(sp * Math.PI)})`); q.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = q; c.fillRect(x - 18, 168, 36, 22); c.restore(); } } },

  // ---- Miko & Pigeon: on paper, a pigeon bobs in, Miko pops up, and the ampersand lands between them
  pigeon: { name: 'Miko & Pigeon', dur: 3.4, sting: 'pigeon', draw(c, t, W, H) { c.fillStyle = '#f3ead8'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(28,39,76,.05)'; for (let i = 0; i < 60; i++) c.fillRect(hs(i) * W, hs(i * 9) * H, 1.2, 1.2);
    const px = W + 40 - eo(t / .9) * (W / 2 - 40 + 30), hop = Math.abs(Math.sin(t * 9)) * (t < .9 ? 5 : 0), bob = Math.sin(t * 6) * 2;
    c.save(); c.translate(px, 112 - hop); c.fillStyle = '#8a8ea0'; c.beginPath(); c.ellipse(0, 0, 17, 11, -.1, 0, TAU); c.fill(); c.fillStyle = '#6a6e82'; c.beginPath(); c.ellipse(5, -2, 11, 6, -.3, 0, TAU); c.fill();
    c.fillStyle = '#5a9a8a'; c.beginPath(); c.ellipse(-11, -8, 6, 6, 0, 0, TAU); c.fill(); c.fillStyle = '#7a6aa0'; c.beginPath(); c.ellipse(-12, -6, 4, 3.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#9aa0b2'; c.beginPath(); c.arc(-15 + bob, -15, 6, 0, TAU); c.fill(); c.fillStyle = '#e8a83a'; c.beginPath(); c.moveTo(-21 + bob, -15); c.lineTo(-26 + bob, -13.5); c.lineTo(-21 + bob, -12.5); c.fill();
    c.fillStyle = '#16100c'; c.beginPath(); c.arc(-17 + bob, -16.5, 1.2, 0, TAU); c.fill(); c.strokeStyle = '#c86a5a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-3, 10); c.lineTo(-5, 18); c.moveTo(4, 10); c.lineTo(5, 18); c.stroke();
    c.fillStyle = '#4a4e62'; c.beginPath(); c.moveTo(15, -2); c.lineTo(28, 2); c.lineTo(15, 5); c.fill(); c.restore();
    const my = 150 - back((t - .55) / .5) * 44; c.save(); c.beginPath(); c.rect(0, 0, W, 132); c.clip(); mikoHead(c, W / 2 - 66, my, 2.1); c.restore(); c.fillStyle = '#1c274c'; c.fillRect(W / 2 - 110, 131, 220, 1);
    const ak = back((t - 1.05) / .45); if (ak > 0) { c.save(); c.translate(W / 2 - 2, 104); c.scale(ak, ak); c.font = 'italic 600 46px Fraunces, Georgia, serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText('&', .6, 14.8); c.fillStyle = 'rgba(90,70,40,.3)'; c.fillText('&', -.4, 13.4); c.fillStyle = '#d8343c'; c.fillText('&', 0, 14); c.restore(); }
    const pp = cl((t - 1.5) / .35); if (pp > 0) { c.save(); c.translate(W / 2, 164); const sc = 1 + (1 - eo(pp)) * .08; c.scale(sc, sc); drawLogo(c, 's_pigeon', 0, 0, 170, pp); c.restore(); } } },

  // ---- Truffe (a dog's nose, in French): the nose sniffs twice and the scent curls up into the name
  truffe: { name: 'Truffe', dur: 3.3, sting: 'truffe', draw(c, t, W, H) { c.fillStyle = '#0d0c0e'; c.fillRect(0, 0, W, H);
    const s1 = Math.max(0, Math.sin(cl((t - .05) / .25) * Math.PI)), s2 = Math.max(0, Math.sin(cl((t - .3) / .25) * Math.PI)), s3 = Math.max(0, Math.sin(cl((t - .55) / .35) * Math.PI)), sn = (s1 + s2 + s3 * 1.2) * .06, k = eo(t / .4);
    c.save(); c.translate(W / 2, 86); c.scale((1 + sn) * k, (1 - sn * .6) * k);
    const g = c.createLinearGradient(0, -30, 0, 32); g.addColorStop(0, '#3a3438'); g.addColorStop(1, '#141015'); c.fillStyle = g;
    c.beginPath(); c.moveTo(0, -26); c.bezierCurveTo(30, -30, 48, -18, 46, 4); c.bezierCurveTo(44, 24, 22, 30, 0, 26); c.bezierCurveTo(-22, 30, -44, 24, -46, 4); c.bezierCurveTo(-48, -18, -30, -30, 0, -26); c.fill();
    c.save(); c.clip(); const pt = c.createPattern(Lx.tex('noise'), 'repeat'); pt.setTransform(new DOMMatrix().scale(.18)); c.globalCompositeOperation = 'overlay'; c.globalAlpha = .55; c.fillStyle = pt; c.fillRect(-50, -32, 100, 64); c.restore();
    c.fillStyle = '#050405'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 18, 6, 9 + s1 * 2, 6, s * -.45, 0, TAU); c.fill(); } c.fillRect(-1, 10, 2, 16);
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-12, -14, 14, 5, -.12, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-16, -15, 4, 1.6, -.12, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = '#e8b664'; c.lineWidth = 1.4; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const p = cl((t - .7 - i * .12) / 1.2); if (p <= 0) continue; c.globalAlpha = Math.sin(p * Math.PI) * .9; c.beginPath();
      for (let j = 0; j <= 20; j++) { const u = j / 20, y = 58 - u * 50 * p, x = W / 2 + (i - 1) * 22 + Math.sin(u * 7 + t * 4 + i) * 7 * u; if (j) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } c.globalAlpha = 1;
    const tk = back((t - 1.1) / .5); if (tk > 0) { c.save(); c.translate(W / 2, 162); c.scale(tk, tk); drawLogo(c, 's_truffe', 0, 0, 132, cl((t - 1.1) / .2)); c.restore(); } } },

  // ---- Moonbark: a moon comes up over the roofs, Miko barks at it, and every bark rings out across the stars
  moonbark: { name: 'Moonbark', dur: 3.6, sting: 'moonbark', draw(c, t, W, H) { grad(c, '#03050f', '#151d46', W, H);
    const ring = [.7, .96, 1.22, 1.48].filter(r => t > r); for (let i = 0; i < 70; i++) { const tw = .4 + .6 * Math.abs(Math.sin(t * 2 + i)), lift = ring.reduce((a, r) => a + Math.max(0, 1 - (t - r) * 1.5) * .6, 0); c.globalAlpha = cl(tw * .6 + lift); c.fillStyle = '#e8e6f4'; c.fillRect(hs(i * 3) * W, hs(i * 11) * 130, 1, 1); } c.globalAlpha = 1;
    const my = 150 - eo(t / 1.2) * 92, mg = c.createRadialGradient(270, my, 8, 270, my, 60); mg.addColorStop(0, 'rgba(244,240,220,.35)'); mg.addColorStop(1, 'rgba(244,240,220,0)'); c.fillStyle = mg; c.fillRect(170, my - 60, 200, 120);
    c.fillStyle = '#f4f0dc'; c.beginPath(); c.arc(270, my, 19, 0, TAU); c.fill(); c.fillStyle = 'rgba(180,176,150,.35)'; for (const [x, y, r] of [[263, -5, 4], [276, 6, 3], [275, -8, 2]]) { c.beginPath(); c.arc(x, my + y, r, 0, TAU); c.fill(); }
    c.fillStyle = '#060914'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 160); for (const [x, y] of [[40, 160], [52, 148], [96, 148], [108, 160], [150, 160], [150, 150], [176, 150], [176, 160], [230, 160], [240, 152], [300, 152], [310, 160], [W, 160]]) c.lineTo(x, y); c.lineTo(W, H); c.fill();
    c.save(); c.translate(164, 150); c.beginPath(); c.ellipse(0, -7, 6, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(3, -17, 5, 4.5, -.6, 0, TAU); c.fill(); c.beginPath(); c.ellipse(7, -20, 3.4, 2, -.8, 0, TAU); c.fill(); c.restore();
    c.lineWidth = 1.2; for (const r of ring) { const p = (t - r) / 1.3; if (p > 1) continue; c.strokeStyle = `rgba(232,182,100,${(1 - p) * .8})`; c.beginPath(); c.arc(172, 128, 6 + p * 120, -2.4, .2); c.stroke(); }
    const bk = eo((t - 1.6) / .7); if (bk > 0) drawLogo(c, 's_moonbark', W / 2, 190, 170 + (1 - bk) * 14, bk); } },

  // ---- Red Fawn Works: a low-poly fawn head of six facets flies together, a sheen runs over it, the name stamps in
  redfawn: { name: 'Red Fawn Works', dur: 3.3, sting: 'redfawn', draw(c, t, W, H) { c.fillStyle = '#121214'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.035)'; c.lineWidth = .5; for (let x = 0; x < W; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    const cx = W / 2, cy = 84, R = 36, COL = ['#c8703a', '#a85a2c', '#e09050', '#8a4a22', '#d27c42', '#b86434'], P = [];
    for (let i = 0; i < 6; i++) P.push([cx + Math.cos(i * TAU / 6 - Math.PI / 2) * R, cy + Math.sin(i * TAU / 6 - Math.PI / 2) * R]);
    const tri = (pts, col, i) => { const k = eo((t - i * .08) / .55); if (k <= 0) return; const a = hs(i * 13) * TAU, d = (1 - k) * 160, rot = (1 - k) * (hs(i) - .5) * 4, mx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, my = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
      c.save(); c.translate(mx + Math.cos(a) * d, my + Math.sin(a) * d); c.rotate(rot); c.globalAlpha = k; c.fillStyle = col; c.beginPath(); c.moveTo(pts[0][0] - mx, pts[0][1] - my); c.lineTo(pts[1][0] - mx, pts[1][1] - my); c.lineTo(pts[2][0] - mx, pts[2][1] - my); c.closePath(); c.fill();
      const lt = .5 + .5 * Math.cos(Math.atan2(my - cy, mx - cx) + 2.3); c.fillStyle = Lx.lg(c, pts[0][0] - mx, pts[0][1] - my, (pts[1][0] + pts[2][0]) / 2 - mx, (pts[1][1] + pts[2][1]) / 2 - my, [`rgba(255,230,200,${.35 * lt})`, 'rgba(0,0,0,.18)']); c.fill(); c.strokeStyle = `rgba(255,220,190,${.25 * lt})`; c.lineWidth = .4; c.stroke(); c.restore(); c.globalAlpha = 1; };
    for (let i = 0; i < 6; i++) tri([[cx, cy], P[i], P[(i + 1) % 6]], COL[i], i);
    tri([P[5], [P[5][0] - 8, P[5][1] - 26], [cx - 6, P[0][1]]], '#7a3a1c', 6); tri([P[1], [P[1][0] + 8, P[1][1] - 26], [cx + 6, P[0][1]]], '#7a3a1c', 7); tri([[cx - 7, cy + 18], [cx + 7, cy + 18], [cx, cy + 27]], '#16100c', 8);
    const sp = (t - 1.2) / .6; if (sp > 0 && sp < 1) { c.save(); c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < 6; i++) c.lineTo(P[i][0], P[i][1]); c.clip(); const x = cx - 60 + sp * 120, g = c.createLinearGradient(x - 14, 0, x + 14, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,240,220,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - 14, cy - 50, 28, 100); c.restore(); }
    const wk = cl((t - 1.4) / .3); if (wk > 0) { c.save(); c.translate(cx, 152); c.scale(1 + (1 - wk) * .3, 1 + (1 - wk) * .3); drawLogo(c, 's_redfawn', 0, 0, 190, wk); c.restore(); if (wk >= 1 && t < 1.85) { c.fillStyle = `rgba(255,255,255,${(1.85 - t) * .3})`; c.fillRect(0, 0, W, H); } }
    const lw = eo((t - 1.6) / .5) * 150; c.fillStyle = Lx.lg(c, cx - 75, 0, cx + 75, 0, ['rgba(200,112,58,0)', '#e8803a', 'rgba(200,112,58,0)']); c.fillRect(cx - lw / 2, 168, lw, 1.2); } },

  // ---- Miko 8: an arcade cabinet's screen: the blocks of the name rain down in stripes, scanlines over them
  miko8: { name: 'Miko 8', dur: 3.0, sting: 'miko8', draw(c, t, W, H) { c.fillStyle = '#04040a'; c.fillRect(0, 0, W, H);
    const F = { M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], I: ['111', '010', '010', '010', '010', '010', '111'], K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], 8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], ' ': ['00', '00', '00', '00', '00', '00', '00'] };
    const ST = ['#ff5a6a', '#ff9a3a', '#ffd84a', '#6ae07a', '#4ab8ff', '#8a7aff', '#e86ad8'], B = 6; let cols = 0; for (const ch of 'MIKO 8') cols += F[ch][0].length + 1; let x0 = W / 2 - (cols - 1) * B / 2, n = 0;
    for (const ch of 'MIKO 8') { const g = F[ch]; for (let cx = 0; cx < g[0].length; cx++) { for (let ry = 0; ry < 7; ry++) if (g[ry][cx] === '1') { const d = n * .035 + ry * .012, k = cl((t - d) / .3), y = 64 + ry * B - (1 - eb(k)) * 120;
            if (k > 0) { const X = x0 + cx * B, w = B - .6; c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(X + 1.2, y + 1.6, w, w); c.fillStyle = Lx.lg(c, X, y, X + w, y + w, ['#ffffff', ST[ry], ST[ry], 'rgba(0,0,0,.35)']); c.fillRect(X, y, w, w); c.fillStyle = ST[ry]; c.fillRect(X + .9, y + .9, w - 1.8, w - 1.8);
              c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(X, y, w, .6); c.fillRect(X, y, .6, w); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(X, y + w - .6, w, .6); c.fillRect(X + w - .6, y, .6, w); } } n++; } x0 += (g[0].length + 1) * B; }
    if (t > .9) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = cl((t - .9) / .6) * .35; const q = c.createRadialGradient(W / 2, 84, 4, W / 2, 84, 110); q.addColorStop(0, 'rgba(255,200,255,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); c.restore(); }
    if (t > 1.3) { const k = cl((t - 1.3) / .4); c.globalAlpha = k; for (let i = 0; i < 7; i++) { c.fillStyle = ST[i]; c.fillRect(W / 2 - 80 * k, 124 + i * 2, 160 * k, 1.4); } c.globalAlpha = 1; }
    if (t > 1.5) { const k = cl((t - 1.5) / .25), x = W / 2 - 15, y = 150 - (1 - eb(k)) * 30, b = (dx, dy, w, h) => c.fillRect(x + dx * 3, y + dy * 3, w * 3, h * 3); c.fillStyle = '#f3ead8'; b(2, 1, 6, 2); b(0, 0, 2, 2); b(0, 2, 2, 2); b(8, 0, 2, 2); b(8, 2, 2, 2); }/* a bone, in blocks */
    c.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < H; y += 2) c.fillRect(0, y, W, .8); const v = c.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 230); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = v; c.fillRect(0, 0, W, H); } },
};
const WM = { tuque: ['s_tuque', 150], mikomori: ['s_mikomori', 150], pigeon: ['s_pigeon', 170], truffe: ['s_truffe', 132], moonbark: ['s_moonbark', 170], redfawn: ['s_redfawn', 190] };
export const studioName = id => (STUDIOS[id] && STUDIOS[id].name) || '';
// draw a studio's intro at time t (seconds); returns true once it's over. Fades in from and out to black
export function drawIntro(c, id, t, W = 384, H = 216) { const s = STUDIOS[id]; if (!s) return true; loadFonts(); const wm = WM[id]; if (wm && t < 1) drawLogo(c, wm[0], -9999, -9999, wm[1], 0);/* (built ahead, so it is ready when it shows) */ c.save(); s.draw(c, t, W, H); c.restore();
  const a = Math.max(cl(1 - t / .25), cl((t - s.dur + .45) / .45)); if (a > 0) { c.globalAlpha = a; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } return t >= s.dur; }
