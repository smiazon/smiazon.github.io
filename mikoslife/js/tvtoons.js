// ============================================================================
//  Three small cartoons of our own for the flat's TV (2026-12-29), on a copy of the game that holds no clips (the public one: media.json, home.js CH).
//  Every shape here is drawn by this file at twelve pictures a second, on 320 x 180: a bus that never quite gets there, a pigeon with a hat, and a
//  very slow talk between two lamps. Nobody in them comes from anywhere else.
// ============================================================================
const W = 320, H = 180, TAU = Math.PI * 2;
let cv = null, g = null, last = -1;
export function toonCanvas() { if (!cv) { cv = document.createElement('canvas'); cv.width = W; cv.height = H; g = cv.getContext('2d'); } return cv; }
const jit = (i, f) => { const s = Math.sin(i * 127.1 + f * 311.7) * 43758.5453; return (s - Math.floor(s) - 0.5) * 1.6; };
let F = 0;
/* a closed shape with the pen's small wander (three drawings in turn, as hand-made cartoons do) */
function sh(P, fill, line = '#1f1a1c', w = 3) { g.beginPath(); P.forEach(([x, y], i) => { const a = x + jit(i + x, F % 3), b = y + jit(i + y + 9, F % 3); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } }
const ov = (x, y, a, b, r = 0, n = 18) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU, c = Math.cos(t) * a, s = Math.sin(t) * b; return [x + c * Math.cos(r) - s * Math.sin(r), y + c * Math.sin(r) + s * Math.cos(r)]; });
const rc = (x, y, w, h) => [[x, y], [x + w / 2, y - 0.6], [x + w, y], [x + w + 0.6, y + h / 2], [x + w, y + h], [x + w / 2, y + h + 0.6], [x, y + h], [x - 0.6, y + h / 2]];
const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const ln = (P, c = '#1f1a1c', w = 3) => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x + jit(i, F % 3), y + jit(i + 5, F % 3)) : g.moveTo(x, y)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
const bg = (a, b, y) => { g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b; g.fillRect(0, y, W, H - y); };
const eye = (x, y, r, lx, shut) => { if (shut) return ln([[x - r, y], [x, y + r * 0.4], [x + r, y]], '#1f1a1c', 2.4); sh(ov(x, y, r, r), '#fffdf4', '#1f1a1c', 2.4); dot(x + lx * r * 0.42, y + 1, r * 0.42, '#1f1a1c'); };

/* 1: the bus goes over the hills with everybody's heads out of time */
function bus(t) { bg('#8fd3e8', '#7cc46a', 118); dot(262, 38, 19, '#ffe27a'); for (let i = 0; i < 4; i++) { const x = ((i * 110 - t * 12) % 440 + 440) % 440 - 60; for (const [a, b, r] of [[0, 0, 13], [14, -6, 16], [30, 0, 12]]) dot(x + a, 34 + (i % 2) * 18 + b, r, '#ffffff'); }
  for (let i = 0; i < 5; i++) { const x = ((i * 92 - t * 34) % 460 + 460) % 460 - 70; sh(ov(x, 124, 56, 30), i % 2 ? '#69b35a' : '#5ca650', null); } g.fillStyle = '#5b5560'; g.fillRect(0, 142, W, 38); for (let i = 0; i < 7; i++) { const x = ((i * 60 - t * 95) % 420 + 420) % 420 - 50; g.fillStyle = '#f3e6b0'; g.fillRect(x, 159, 28, 4); }
  const y = 74 + Math.sin(t * 9) * 2.2; for (let i = 0; i < 3; i++) { const h = Math.sin(t * 9 - i * 1.3) * 4, x = 104 + i * 34; sh(ov(x + 12, y - 1 - h, 10, 12), ['#ffb0a0', '#a9d86e', '#c9a2ea'][i]); eye(x + 9, y - 4 - h, 3.6, 1, (t + i) % 3.4 < 0.14); eye(x + 17, y - 4 - h, 3.6, 1, (t + i) % 3.4 < 0.14); }
  sh(rc(78, y + 6, 152, 56), '#f2603c'); for (let i = 0; i < 3; i++) sh(rc(96 + i * 34, y + 14, 26, 19), '#fff3cf'); sh(rc(202, y + 14, 22, 26), '#fff3cf'); ln([[82, y + 46], [226, y + 46]], '#ffd35a', 4);
  for (const x of [112, 198]) { sh(ov(x, y + 64, 13, 13), '#2c262b'); const a = t * 11; ln([[x - Math.cos(a) * 7, y + 64 - Math.sin(a) * 7], [x + Math.cos(a) * 7, y + 64 + Math.sin(a) * 7]], '#d8d2c8', 3); } }

/* 2: a pigeon on a wire, very proud of a hat; the wind thinks otherwise */
function pigeon(t) { bg('#f7b8a4', '#e58f8a', 128); for (let i = 0; i < 6; i++) sh(rc(i * 58 - 8, 96 + (i * 37) % 34, 48, 90), i % 2 ? '#c06a78' : '#a95a70', null); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i * 3 + j + (t * 0.6 | 0)) % 4) { g.fillStyle = '#ffe3a0'; g.fillRect(i * 58 + 4 + j * 18, 116 + (i * 37) % 34, 8, 10); }
  const sw = Math.sin(t * 1.7) * 4, q = t % 7, off = q > 4 && q < 5.8 ? Math.sin((q - 4) / 1.8 * Math.PI) : 0; ln([[0, 122], [80, 126 + sw], [160, 129 + sw], [240, 126 + sw], [320, 122]], '#33262e', 3); const y = 92 + sw, look = off > 0.1 ? -1 : Math.sin(t * 0.8) > 0 ? 1 : -1;
  sh([[196, y + 4], [236, y - 4], [240, y + 8], [200, y + 22]], '#6f7f9a'); sh(ov(168, y + 6, 40, 28, -0.12), '#8fa0bd'); sh(ov(174, y + 6, 24, 15, 0.2 + (off ? Math.sin(t * 22) * 0.35 : 0)), '#6f7f9a'); ln([[158, y + 32], [156, y + 37]], '#e8743c', 4); ln([[174, y + 33], [176, y + 37]], '#e8743c', 4);
  sh([[134, y - 6], [140, y - 34], [162, y - 32], [166, y - 2]], '#7fb59a'); sh(ov(148, y - 42, 21, 19), '#8fa0bd'); sh([[130, y - 43], [112, y - 36], [130, y - 34]], '#f4b04a'); eye(142, y - 46, 6.5, look, t % 4.2 < 0.16); eye(155, y - 46, 5.6, look, t % 4.2 < 0.16);
  const hx = 150 + off * 62, hy = y - 62 - off * 34, r = off * 0.9; g.save(); g.translate(hx, hy); g.rotate(r); sh(rc(-24, 0, 48, 6), '#2f2a3a'); sh(rc(-14, -21, 28, 21), '#2f2a3a'); g.fillStyle = '#f2603c'; g.fillRect(-13, -7, 26, 5); g.restore(); }

/* 3: two lamps on a side table, late, saying little; now and then one of them goes dim */
function lamps(t) { bg('#2c2f52', '#4a3550', 132); sh(rc(214, 20, 78, 62), '#1b1d3a', '#8a6a78', 4); dot(262, 42, 9, '#f6efcf'); for (let i = 0; i < 9; i++) dot(222 + (i * 29) % 64, 28 + (i * 17) % 46, 1.1, '#cfd2f2'); sh(rc(20, 132, 280, 14), '#7a4f42'); sh(rc(44, 146, 12, 40), '#5f3c34'); sh(rc(262, 146, 12, 40), '#5f3c34');
  const who = (t % 6) < 3 ? 0 : 1, sad = t % 18 > 13; [[92, '#f2a24e', 0], [206, '#7fc0b4', 1]].forEach(([x, c, k]) => { const say = who === k && !(sad && k) && Math.sin(t * 13) > -0.2, dim = sad && k ? 0.25 : 1, n = Math.sin(t * 1.3 + k * 2) * 2; const G = g.createRadialGradient(x, 84, 6, x, 84, 78); G.addColorStop(0, `rgba(255,226,150,${0.5 * dim})`); G.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = G; g.fillRect(x - 80, 4, 160, 128);
    sh(rc(x - 5, 88, 10, 38), '#d8c7a4'); sh(ov(x, 128, 22, 6), '#d8c7a4'); sh([[x - 20 + n, 44], [x + 20 + n, 44], [x + 36 + n, 92 + (sad && k ? 5 : 0)], [x - 36 + n, 92 + (sad && k ? 5 : 0)]], c); const d = k ? -1 : 1; eye(x - 9 + n, 66, 6, d, t % (3.7 + k) < 0.15); eye(x + 9 + n, 66, 6, d, t % (3.7 + k) < 0.15); say ? sh(ov(x + n, 81, 5, 4), '#5a2a2e', '#1f1a1c', 2) : ln([[x - 5 + n, 81], [x + n, sad && k ? 79 : 82], [x + 5 + n, 81]], '#1f1a1c', 2.4); }); }

const TOONS = [bus, pigeon, lamps];
/* the picture of cartoon k at this moment; true when it is a new one */
export function toon(k) { toonCanvas(); const t = performance.now() / 1000, f = Math.floor(t * 12); if (f * 4 + k === last) return false; last = f * 4 + k; F = f; g.setTransform(1, 0, 0, 1, 0, 0); TOONS[k % 3](f / 12 % 3600); return true; }
export const TOON_NAMES = ['THE BUS', 'PIGEON WITH A HAT', 'TWO LAMPS'];
