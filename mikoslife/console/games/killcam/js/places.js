// The eight newer places: their colours and hour, their skies, what is painted on the ground, and everything around them you cannot reach.
import * as THREE from 'three';
import { KIND } from './surf.js';

const TAU = Math.PI * 2, C = (c) => new THREE.Color(c);

// turn: how far round the sun sits. drop: how far down the city is (a roof has no ground beyond it). wallH: height of the wall at the edge
export const LOOKS = {
  tide: { pal: ['#d8b7ab', '#2f6580', '#e27b5c', '#f0c987', '#bb8c68', '#ffcf72'], pal2: ['#94829c', '#1f4760', '#b04f41', '#cf9654', '#8a5f4a', '#d98c2c'], wall: ['#9b849a', '#7b6a86'], ground: '#4b4260', fog: '#f0b9a8', fogNear: 44, fogFar: 270, sun: '#ffd0a4', sunI: 3.4, sunDir: [0.62, 0.42, 0.66], turn: 2.1, sky: '#e8c3cf', earth: '#7d6a80', hemi: 0.95, env: 0.75, exposure: 0.98, tint: [1.04, 0.99, 1], bloom: 0.6, wet: 1, tile: 4, motes: { col: '#ffe3c8', big: 22 }, flags: [[-31.4, 8, -20], [1, 9.6, 3], [28, 8.4, -30]] },
  snow: { pal: ['#e6ecff', '#b2463d', '#3f6276', '#dca548', '#7d5848', '#ffcf72'], pal2: ['#a9b8ec', '#83302f', '#2c4a60', '#b87a32', '#5a3d38', '#d98c2c'], wall: ['#7f8cc0', '#69769f'], ground: '#8a96c6', fog: '#93a2d8', fogNear: 40, fogFar: 260, sun: '#c6d0ff', sunI: 1.9, sunDir: [0.6, 0.72, 0.5], turn: 0, sky: '#b4c2f4', earth: '#7f88b4', hemi: 1.15, env: 0.75, exposure: 1.0, tint: [0.98, 0.99, 1.06], bloom: 0.8, wet: 0, tile: 60, snowy: true, motes: { col: '#ffffff', big: 46, fall: 1 }, flags: [[-26, 9.6, -26], [29.5, 8.4, -24]] },
  wash: { pal: ['#f6ead4', '#dc8a62', '#cfa56b', '#82bdb0', '#b98f63', '#ffcf72'], pal2: ['#dfc6a0', '#b7603d', '#a87c46', '#55918b', '#8d6644', '#d98c2c'], wall: ['#e4cfae', '#c9a97f'], wallH: 1.15, drop: 34, ground: '#8f8672', fog: '#ffe4bd', fogNear: 60, fogFar: 330, sun: '#ffdda6', sunI: 4.3, sunDir: [0.66, 0.55, 0.5], turn: 0.7, sky: '#cfe7ee', earth: '#a58d6c', hemi: 1, env: 0.75, exposure: 0.7, tint: [1.03, 1, 0.96], bloom: 0.45, wet: 0.15, tile: 1.2, motes: { col: '#fff1d0', big: 16 }, flags: [[-26.4, 8.6, 21], [27, 9.6, -20.6]] },
  lock: { pal: ['#959d80', '#ab5b3d', '#437069', '#bd9550', '#85714f', '#ffcf72'], pal2: ['#5b6852', '#7a3b2c', '#2d5350', '#96703a', '#5d4d38', '#d98c2c'], wall: ['#6d7862', '#566250'], ground: '#39463d', fog: '#c4cf9f', fogNear: 34, fogFar: 215, sun: '#f7f0b2', sunI: 2.9, sunDir: [0.5, 0.5, 0.75], turn: -1.2, sky: '#b9cbb0', earth: '#5c6650', hemi: 1, env: 0.72, exposure: 0.98, tint: [1, 1.02, 0.94], bloom: 0.5, wet: 1.1, tile: 3, motes: { col: '#e9f0b0', big: 15 }, flags: [[-20, 11, -2], [20, 11, 9]] },
  depot: { pal: ['#7f929c', '#2f8380', '#c5523d', '#41525f', '#a27248', '#ffcf72'], pal2: ['#52636f', '#1d5a5f', '#8e3530', '#2b3843', '#724c34', '#d98c2c'], wall: ['#33505a', '#264049'], ground: '#17282e', fog: '#1d434d', fogNear: 30, fogFar: 210, sun: '#a9dbe2', sunI: 1.5, sunDir: [0.45, 0.85, 0.5], turn: 0.4, sky: '#6fa7b0', earth: '#33434a', hemi: 0.95, env: 0.6, exposure: 1.2, tint: [0.98, 1.02, 1], bloom: 0.95, wet: 0.8, tile: 4, motes: { col: '#ffb765', big: 15 }, flags: [] },
  pool: { pal: ['#f0cba6', '#f68ea2', '#8fe2c9', '#ffe07a', '#eabb8c', '#33c6d2'], pal2: ['#e0ab86', '#e2678a', '#56c0ac', '#f2b94e', '#cc9263', '#1496ad'], wall: ['#ff9d86', '#f07f74'], wallH: 5.4, ground: '#2fb7c4', fog: '#cdeaf2', fogNear: 60, fogFar: 320, sun: '#fff0d2', sunI: 4.3, sunDir: [0.5, 0.95, 0.4], turn: 1.1, sky: '#bfe6fb', earth: '#c99c80', hemi: 1.05, env: 0.72, exposure: 0.66, tint: [1.03, 1, 0.98], bloom: 0.4, wet: 0.5, tile: 0.3, motes: { col: '#fff7e0', big: 12 }, flags: [[11, 10.4, -31.4]] },
  ring: { pal: ['#9188b0', '#ff5a9e', '#49e2d2', '#3c3766', '#cf5fa2', '#dcff62'], pal2: ['#5d5684', '#c5317a', '#279c9c', '#2a2650', '#8f3b84', '#a5cf30'], wall: ['#544c82', '#423b6b'], ground: '#2a2450', fog: '#5c4ba0', fogNear: 34, fogFar: 230, sun: '#a5aeff', sunI: 1.7, sunDir: [0.75, 0.5, 0.4], turn: -0.5, sky: '#8f86e0', earth: '#4b3d70', hemi: 1.0, env: 0.7, exposure: 1.14, tint: [1.01, 0.98, 1.05], bloom: 1, wet: 0.9, tile: 5, motes: { col: '#ff9ad0', big: 15 }, flags: [] },
  plaza: { pal: ['#d8d1c9', '#96332d', '#df7a30', '#6d909c', '#cd8f54', '#ffcf72'], pal2: ['#aaa29f', '#6e2324', '#b9541f', '#4b6d7b', '#9d6638', '#d98c2c'], wall: ['#b4a9a2', '#978c88'], ground: '#a49a92', fog: '#d9e2ea', fogNear: 55, fogFar: 290, sun: '#ffdcae', sunI: 3.8, sunDir: [0.7, 0.55, 0.45], turn: 0.2, sky: '#c3d6ea', earth: '#94775e', hemi: 0.95, env: 0.72, exposure: 0.74, tint: [1.02, 1, 0.98], bloom: 0.45, wet: 0.3, tile: 1.7, motes: { col: '#d8451f', big: 62, petal: 1 }, flags: [[-31.4, 11, -30], [10, 11.6, -31.6]] },
};

// ---- skies: colour bands, a sun or a moon, clouds of one sort, and which way the brush goes
export const band = (n, hi, lo, y0, y1, w0 = 160, w1 = 420, th = 26) => ({ n, hi, lo, y0, y1, w0, w1, th });
export const SKIES = {
  tide: { grad: [[0, '#3b4a86'], [0.38, '#8580b8'], [0.62, '#d692ac'], [0.84, '#ffbf9c'], [1, '#ffe6bd']], sun: [0.36, 0.88, 340, '#fffbe4', 'rgba(255,205,150,.7)'], bands: band(54, '255,206,184', '112,92,150', 0.3, 0.84), flow: (x, y) => Math.sin(x * TAU * 4 + y * 6) * 0.16 },
  snow: { grad: [[0, '#1b2358'], [0.45, '#3c4d99'], [0.74, '#7587cf'], [0.9, '#c4b3da'], [1, '#ffc9a2']], sun: [0.36, 0.4, 130, '#f4f6ff', 'rgba(190,205,255,.5)'], stars: 70, bands: band(34, '170,184,236', '60,72,140', 0.5, 0.86, 260, 640, 40), flow: (x, y) => Math.sin(x * TAU * 3 + y * 3) * 0.3 + 0.2 },
  wash: { grad: [[0, '#4f9fc4'], [0.5, '#9fd2dc'], [0.8, '#ffe9bd'], [1, '#ffd394']], sun: [0.36, 0.72, 300, '#ffffff', 'rgba(255,232,170,.7)'], puffs: 16, bands: band(22, '255,246,226', '190,214,214', 0.36, 0.7, 120, 340, 14), flow: (x, y) => Math.sin(x * TAU * 4 + y * 5) * 0.3 },
  lock: { grad: [[0, '#2f3f44'], [0.42, '#5c7268'], [0.7, '#93a57e'], [0.88, '#d8d796'], [1, '#f6eeb0']], sun: [0.36, 0.86, 260, '#fdfbe0', 'rgba(240,236,160,.5)'], bands: band(90, '150,166,138', '48,62,62', 0.1, 0.78, 240, 700, 54), flow: (x, y) => 0.5 + Math.sin(x * TAU * 5 + y * 9) * 0.4, rain: 90 },
  depot: { grad: [[0, '#04141c'], [0.5, '#0b2f3a'], [0.8, '#1d5a60'], [0.94, '#3d8a80'], [1, '#c59a5c']], sun: [0.36, 0.34, 90, '#eafcff', 'rgba(150,220,225,.45)'], stars: 60, bands: band(46, '46,104,112', '6,26,34', 0.3, 0.88, 220, 620, 34), flow: (x, y) => Math.sin(x * TAU * 3 + y * 8) * 0.22 },
  pool: { grad: [[0, '#1f86c9'], [0.5, '#62bfe8'], [0.84, '#c2ecf3'], [1, '#fff0d6']], sun: [0.36, 0.3, 250, '#ffffff', 'rgba(255,246,200,.7)'], puffs: 12, flow: (x, y) => Math.sin(x * TAU * 2 + y * 3) * 0.4 },
  ring: { grad: [[0, '#17124a'], [0.42, '#3c2a8c'], [0.7, '#8a3fa8'], [0.88, '#f0628c'], [1, '#ffb45e']], sun: [0.36, 0.96, 300, '#ffe9b0', 'rgba(255,150,120,.6)'], stars: 26, bands: band(60, '228,104,164', '52,34,120', 0.36, 0.86), flow: (x, y) => Math.sin(x * TAU * 6 + y * 6) * 0.2 },
  plaza: { grad: [[0, '#3f78b4'], [0.5, '#86b1d6'], [0.84, '#dbe7ea'], [1, '#fbe2bd']], sun: [0.36, 0.66, 260, '#ffffff', 'rgba(255,236,200,.7)'], bands: band(60, '252,250,246', '170,190,210', 0.16, 0.76, 200, 760, 16), flow: (x, y) => -0.35 + Math.sin(x * TAU * 2 + y * 5) * 0.12 },
};
export function paintBands(ctx, w, h, r, k, glow) {
  const g = ctx.createLinearGradient(0, 0, 0, h); k.grad.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (k.stars) for (let i = 0; i < k.stars; i++) { const s = 7 + r() * 15; glow(ctx, r() * w, r() * h * 0.7, s, [[0, '#ffffff'], [0.3, 'rgba(230,240,255,.8)'], [1, 'rgba(200,220,255,0)']]); }
  const [sx, sy, sr, c0, c1] = k.sun; glow(ctx, sx * w, sy * h, sr, [[0, c0], [0.15, c0], [0.3, c1], [1, 'rgba(255,255,255,0)']]);
  if (k.bands) { const b = k.bands; for (let i = 0; i < b.n; i++) { const cx = r() * w, cy = h * (b.y0 + r() * (b.y1 - b.y0)), cw = b.w0 + r() * (b.w1 - b.w0), ch = 8 + r() * b.th; for (const ox of [-w, 0, w]) { ctx.fillStyle = `rgba(${b.lo},.24)`; ctx.beginPath(); ctx.ellipse(cx + ox, cy + ch * 0.8, cw * 0.55, ch * 0.7, 0, 0, TAU); ctx.fill(); for (let q = 0; q < 5; q++) { ctx.fillStyle = `rgba(${b.hi},.2)`; ctx.beginPath(); ctx.ellipse(cx + ox + (q - 2) * cw * 0.13, cy + ((q * 37) % 5 - 2) * ch * 0.2, cw * 0.44, ch * 0.8, 0, 0, TAU); ctx.fill(); } } } }
  for (let i = 0; i < (k.puffs || 0); i++) { const cx = r() * w, cy = h * (0.44 + r() * 0.36), s = 34 + r() * 62; for (let q = 0; q < 10; q++) { ctx.fillStyle = 'rgba(208,224,234,.35)'; ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * s * 5, cy + 14 + r() * 10, s, s * 0.28, 0, 0, TAU); ctx.fill(); } for (let q = 0; q < 14; q++) { ctx.fillStyle = 'rgba(255,253,248,.5)'; ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * s * 4, cy - r() * s * 0.75, s * (0.4 + r() * 0.5), s * (0.3 + r() * 0.3), 0, 0, TAU); ctx.fill(); } }
}

// ---- what is on the ground. P turns metres into pixels, k is pixels a metre
export const line = (x, P, a, b, c, d, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(P(a), P(b)); x.lineTo(P(c), P(d)); x.stroke(); };
export const FLOORS = {
  tide(x, { P, k, N, r, text }) {
    x.fillStyle = '#8d7f92'; x.fillRect(0, 0, N, N); x.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const y0 = -20 + i * 1.15; x.strokeStyle = i % 3 ? 'rgba(66,54,92,.2)' : 'rgba(255,214,190,.2)'; x.lineWidth = k * (0.08 + r() * 0.22); x.beginPath(); for (let q = -32; q <= 32; q += 1) x.lineTo(P(q), P(y0 + Math.sin(q * 0.23 + i * 0.5) * 1.1 + Math.sin(q * 0.07 + i) * 1.6)); x.stroke(); } // where the water went out
    for (let i = 0; i < 9; i++) { const a = r() * 40 - 16, b = r() * 44 - 18; x.fillStyle = 'rgba(196,212,240,.26)'; x.beginPath(); x.ellipse(P(a), P(b), k * (1.5 + r() * 4), k * (0.6 + r() * 1.5), r() * 0.6 - 0.3, 0, TAU); x.fill(); }
    text('LOW WATER', 15, 20.3, 1.5, 'rgba(255,236,214,.4)');
  },
  snow(x, { P, k, N, r }) {
    x.fillStyle = '#e4eafc'; x.fillRect(0, 0, N, N); x.lineCap = 'round';
    x.fillStyle = 'rgba(120,160,214,.75)'; x.beginPath(); x.ellipse(P(-6), P(22.6), 7.4 * k, 4.6 * k, 0.1, 0, TAU); x.fill(); for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(240,248,255,.5)'; x.lineWidth = k * 0.05; x.beginPath(); const a = -6 + (r() - 0.5) * 9, b = 22.6 + (r() - 0.5) * 5; x.arc(P(a), P(b), k * (0.5 + r() * 2), r() * 6, r() * 6 + 1.6); x.stroke(); }
    for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(128,144,206,.3)'; x.lineWidth = k * 0.1; const a = 15 + r() * 8; x.beginPath(); x.moveTo(P(a), P(-20)); x.quadraticCurveTo(P(a + (r() - 0.5) * 5), P(0), P(15 + r() * 8), P(20)); x.stroke(); }
    for (let i = 0; i < 90; i++) { const t = i / 90; x.fillStyle = 'rgba(112,126,190,.45)'; x.beginPath(); x.ellipse(P(-4 + Math.sin(t * 9) * 4 - t * 12 + (i % 2) * 0.5), P(20 - t * 34), k * 0.16, k * 0.24, 0, 0, TAU); x.fill(); }
  },
  wash(x, { P, k, N, r, text }) {
    x.fillStyle = '#b8ac90'; x.fillRect(0, 0, N, N); for (let i = 0; i < 40; i++) { x.fillStyle = r() > 0.5 ? 'rgba(110,98,80,.16)' : 'rgba(255,246,224,.16)'; x.fillRect(P(r() * 60 - 32), P(r() * 60 - 32), k * (2 + r() * 8), k * (2 + r() * 8)); }
    for (let i = -14; i <= 12; i += 4.3) line(x, P, i, -32, i + 0.4, 32, k * 0.12, 'rgba(70,60,50,.35)'); text('MIND THE EDGE', -1, -23.4, 1.1, 'rgba(170,70,40,.45)');
  },
  lock(x, { P, k, N, r }) {
    x.fillStyle = '#58645a'; x.fillRect(0, 0, N, N); x.fillStyle = '#6f755e'; x.fillRect(P(-7), 0, 14 * k, N); x.lineCap = 'round';
    for (let i = 0; i < 60; i++) { x.strokeStyle = r() > 0.4 ? 'rgba(40,52,42,.3)' : 'rgba(168,182,120,.24)'; x.lineWidth = k * (0.1 + r() * 0.5); const a = r() * 12 - 6, b = r() * 60 - 30; x.beginPath(); x.moveTo(P(a), P(b)); x.quadraticCurveTo(P(a + r() - 0.5), P(b + 3), P(a + (r() - 0.5) * 2), P(b + 6)); x.stroke(); }
    x.fillStyle = 'rgba(150,176,170,.4)'; for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(P(r() * 9 - 4.5), P(-26 + i * 8), k * (1 + r() * 1.6), k * (1 + r() * 2.4), 0, 0, TAU); x.fill(); }
  },
  depot(x, { P, k, N, r, text }) {
    x.fillStyle = '#5b6264'; x.fillRect(0, 0, N, N); for (let i = 0; i < 2600; i++) { x.fillStyle = r() > 0.5 ? 'rgba(20,28,32,.3)' : 'rgba(180,190,186,.16)'; x.fillRect(r() * N, r() * N, k * 0.18, k * 0.18); }
    for (const t of [-7, 0, 6]) { for (let z = -32; z < 32; z += 0.75) { x.fillStyle = 'rgba(62,42,30,.8)'; x.fillRect(P(t - 1.25), P(z), 2.5 * k, 0.3 * k); } for (const s of [-0.75, 0.72]) { x.fillStyle = '#c9b49a'; x.fillRect(P(t + s), 0, 0.09 * k, N); } }
    x.fillStyle = 'rgba(240,176,70,.8)'; x.fillRect(P(-11.6), 0, 0.18 * k, N); x.fillRect(P(11.8), 0, 0.18 * k, N); text('KEEP BACK', 13, 24, 1, 'rgba(240,186,90,.5)', Math.PI / 2);
  },
  pool(x, { P, k, N, r, text }) {
    x.fillStyle = '#7fdde2'; x.fillRect(0, 0, N, N); for (const a of [-10, -5, 0]) { x.fillStyle = 'rgba(16,92,132,.75)'; x.fillRect(P(a - 0.16), P(-11), 0.32 * k, 12 * k); } text('DEEP', -5, -8, 1.5, 'rgba(16,92,132,.55)'); text('NO DIVING', -8, 0.2, 0.9, 'rgba(16,92,132,.5)');
    x.strokeStyle = 'rgba(16,92,132,.6)'; x.lineWidth = 0.3 * k; for (const q of [1.2, 2.2, 3]) { x.beginPath(); x.arc(P(18), P(14), q * k, 0, TAU); x.stroke(); } x.fillStyle = 'rgba(240,250,255,.35)'; for (let i = 0; i < 20; i++) { x.beginPath(); x.ellipse(P(r() * 20 - 18), P(r() * 14 - 12), k * r() * 1.4, k * r() * 0.7, r() * 3, 0, TAU); x.fill(); }
  },
  ring(x, { P, k, N, r, text }) {
    x.fillStyle = '#6a6390'; x.fillRect(0, 0, N, N); x.fillStyle = 'rgba(30,24,64,.3)'; x.fillRect(P(-8.5), 0, 17 * k, N); x.lineCap = 'round';
    for (const [a, c] of [[-11, '#ff5a9e'], [-10.4, '#dcff62'], [11.6, '#49e2d2']]) line(x, P, a, -27, a, 27, k * 0.22, c); x.setLineDash([k * 1.4, k * 1.1]); line(x, P, 26.5, -14, 26.5, 26, k * 0.16, 'rgba(255,255,255,.5)'); x.setLineDash([]);
    text('STILL ROLLING', -23.6, 2, 1.9, 'rgba(220,255,98,.55)', Math.PI / 2); for (let i = 0; i < 24; i++) { x.strokeStyle = 'rgba(20,14,46,.28)'; x.lineWidth = k * 0.12; const a = r() * 50 - 25, b = r() * 50 - 25; x.beginPath(); x.arc(P(a), P(b), k * (3 + r() * 8), r() * 6, r() * 6 + 0.9); x.stroke(); }
  },
  plaza(x, { P, k, N, r }) {
    x.fillStyle = '#c3bab2'; x.fillRect(0, 0, N, N); x.strokeStyle = 'rgba(120,86,76,.5)'; x.lineWidth = k * 0.5; for (const q of [12, 13.4]) { x.beginPath(); x.arc(P(0), P(16), q * k, 0, TAU); x.stroke(); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; line(x, P, Math.cos(a) * 14, 16 + Math.sin(a) * 14, Math.cos(a) * 40, 16 + Math.sin(a) * 40, k * 0.14, 'rgba(120,96,86,.4)'); }
    for (let i = 0; i < 1500; i++) { const c = r() * 3 | 0, a = r() * 64 - 32, b = r() * 64 - 32; x.fillStyle = ['#c2401f', '#e0812c', '#a02a22'][c]; x.globalAlpha = 0.85; x.beginPath(); x.ellipse(P(a), P(b), k * 0.14, k * 0.09, r() * 3, 0, TAU); x.fill(); } x.globalAlpha = 1;
  },
  lot(x, { P, k, N, r }) {
    x.fillStyle = '#9a98a4'; x.fillRect(0, 0, N, N); x.strokeStyle = 'rgba(40,40,60,.16)'; x.lineWidth = k * 0.06; for (let i = -32; i <= 32; i += 4) { line(x, P, i, -32, i, 32, k * 0.06, 'rgba(40,40,60,.2)'); line(x, P, -32, i, 32, i, k * 0.06, 'rgba(40,40,60,.2)'); }
    for (let i = 0; i < 16; i++) { x.strokeStyle = 'rgba(30,26,44,.22)'; x.lineWidth = k * 0.12; const a = r() * 50 - 25, b = r() * 50 - 25; x.beginPath(); x.arc(P(a), P(b), k * (3 + r() * 8), r() * 6, r() * 6 + 0.9); x.stroke(); }
  },
};

// ---- the things that stand around. far(o) is past the edge, near(o) is dressing inside it; nothing here has to be bumped into
export const tree = (o, B, x, z, h, s, c1, c2, trunk = '#5a4034') => {
  const g = new THREE.CylinderGeometry(0.07 * s, 0.16 * s, h, 6); B.geo(g, o.place(x, h / 2, z), [1, 1, 1], C(trunk), C(trunk).multiplyScalar(0.7), KIND.leaf, o.r()); g.dispose();
  for (let i = 0; i < 7; i++) { const q = o.r() * TAU, d = i ? s * (0.5 + o.r() * 0.7) : 0, k = s * (0.75 + o.r() * 0.5), b = new THREE.IcosahedronGeometry(1, 1); B.geo(b, o.place(x + Math.cos(q) * d, h + (o.r() - 0.2) * s * 0.9, z + Math.sin(q) * d, o.r() * 3, o.r() * 3, 0, k, k * 0.82, k), [1, 1, 1], C(c1), C(c2), KIND.leaf, o.r() * 5); b.dispose(); }
};
export const fir = (o, B, x, z, h, snow) => { for (let k = 0; k < 4; k++) { const g = new THREE.ConeGeometry((1.8 - k * 0.36) * h / 12, h * 0.42, 8, 2); B.geo(g, o.place(x, h * (0.26 + k * 0.19), z, 0, o.r() * 6, 0), [1, 1, 1], C(snow ? '#d5ddf8' : '#1f4a4a'), C('#28505c'), KIND.leaf, o.r() * 5); g.dispose(); } };
export const hills = (o, n, d0, d1, s0, s1, h0, h1, a, b, y = -3) => { for (let i = 0; i < n; i++) { const q = i / n * TAU + o.r() * 0.3, d = d0 + o.r() * (d1 - d0), s = s0 + o.r() * (s1 - s0), g = new THREE.SphereGeometry(1, 18, 9, 0, TAU, 0, Math.PI / 2); o.farB.geo(g, o.place(Math.cos(q) * d, y, Math.sin(q) * d, 0, o.r() * 3, 0, s, h0 + o.r() * (h1 - h0), s), [1, 1, 1], C(a), C(b), KIND.leaf, i * 0.7); g.dispose(); } };
export const town = (o, n, d0, d1, w0, w1, h0, h1, cols, kind, y = -1) => { for (let i = 0; i < n; i++) { const a = o.r() * TAU, d = d0 + o.r() * (d1 - d0), w = w0 + o.r() * (w1 - w0), h = h0 + o.r() * (h1 - h0), c = C(cols[i % cols.length]); o.farB.box(Math.cos(a) * d, y + h / 2, Math.sin(a) * d, w, h, w * (0.7 + o.r() * 0.6), c, c.clone().multiplyScalar(0.72).lerp(C('#fff'), 0.1), kind, o.r() * 9, o.r() * 3); } };
export const pole = (o, x, z, h, top = 0, c = '#26283a') => { o.near.box(x, h / 2, z, 0.16, h, 0.16, C(c), C(c), KIND.leaf, 2); if (top) o.near.box(x + top * 0.7, h, z, 1.6, 0.1, 0.24, C(c), C(c), KIND.leaf, 2); };
export const cyl = (o, B, x, y, z, r0, r1, h, c1, c2, seg = 18, kind = KIND.leaf, rx = 0, rz = 0) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); B.geo(g, o.place(x, y, z, rx, 0, rz), [r1, h / 2, r1], C(c1), C(c2), kind, o.r() * 3); g.dispose(); };
export const gable = (o, x, y, z, w, d, h, c1, c2, alongX = true) => { const g = new THREE.CylinderGeometry(1, 1, alongX ? w : d, 3, 1).rotateZ(Math.PI / 2); g.rotateX(Math.PI / 2); if (!alongX) g.rotateY(Math.PI / 2); g.computeBoundingBox(); const b = g.boundingBox, sy = h / (b.max.y - b.min.y), sq = (alongX ? d : w) / (alongX ? b.max.z - b.min.z : b.max.x - b.min.x); o.near.geo(g, o.place(x, y - b.min.y * sy, z, 0, 0, 0, alongX ? 1 : sq, sy, alongX ? sq : 1), [1, 1, 1], C(c1), C(c2), KIND.leaf, 1); g.dispose(); };
// a lit pane
export const pane = (o, x, y, z, w, h, ry, col, k = 1.5) => { (o.panes[col + k] || (o.panes[col + k] = [])).push(o.place(x, y, z, 0, ry, 0, w, h, 1)); };

export const DRESS = {
  tide: {
    far(o) {
      hills(o, 13, 170, 240, 60, 110, 8, 20, '#b98a9c', '#d9a6a4'); town(o, 40, 60, 130, 5, 11, 4, 9, ['#c98d86', '#8f7f9f', '#e5b59a'], KIND.house);
      for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.86, d = 74 + o.r() * 40, x = Math.cos(a) * d, z = Math.sin(a) * d; for (const s of [-3, 3]) o.farB.box(x + s, 14, z, 0.8, 30, 0.8, C('#c5554a'), C('#8f3b42'), KIND.leaf, i); o.farB.box(x, 27, z, 26, 1.2, 1.4, C('#c5554a'), C('#8f3b42'), KIND.leaf, i, a); o.farB.box(x, 10, z, 8, 1, 1, C('#c5554a'), C('#8f3b42'), KIND.leaf, i); }
      for (let i = 0; i < 16; i++) { const a = o.r() * TAU, d = 42 + o.r() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 11 + o.r() * 8; cyl(o, o.farB, x, h / 2, z, 0.08, 0.16, h, '#4a3c5a', '#6d5670', 5, KIND.leaf, 0, (o.r() - 0.5) * 0.3); o.farB.box(x, 0.4, z, 2, 1.6, 7, C(['#e9d7c4', '#3a6a86', '#c65a46'][i % 3]), C('#5a4660'), KIND.leaf, i, o.r() * 3); }
    },
    near(o) {
      // the boat: a prow, a stern, a rubbing strake, a mast with a string of bulbs
      const prow = (z, s) => { const g = new THREE.CylinderGeometry(2.5, 1.7, 2, 3, 1).rotateY(s > 0 ? 0 : Math.PI); o.near.geo(g, o.place(1, 1, z, 0, 0, 0, 1.15, 1, 1.1), [1, 1, 1], o.pal[1], o.pal2[1], KIND.leaf, 2); g.dispose(); };
      prow(-7.8, -1); for (const s of [-1, 1]) { o.near.box(1 + s * 2.54, 1.7, 1, 0.12, 0.3, 15, C('#f4e6d0'), C('#d7b9a0'), KIND.leaf, 2); o.near.box(1 + s * 2.52, 0.35, 1, 0.1, 0.7, 15, C('#b5473c'), C('#7d2f33'), KIND.leaf, 2); }
      cyl(o, o.near, 1, 7, 3, 0.09, 0.14, 10, '#8a5f4a', '#6b4838', 8); for (const [y, z] of [[3.1, -4.86]]) for (const x of [0, 2]) pane(o, x, y, z, 0.8, 0.8, Math.PI, '#ffd79a'); for (const s of [-1, 1]) for (const z of [-3.6, -1.6]) pane(o, 1 + s * 1.62, 3.3, z, 0.8, 0.8, s * Math.PI / 2, '#ffd79a');
      o.string([1, 11.6, 3], [1, 4.4, -4.6], 0.6, 9); o.string([1, 11.6, 3], [-18, 6.6, 20], 2, 16); o.string([1, 11.6, 3], [22, 6.4, -20], 2, 16); pole(o, -22.6, 23, 6.6); pole(o, 24, -22.6, 6.6);
      for (let x = -17; x < 18; x += 5) { cyl(o, o.near, x, 2.7, -22.8, 0.2, 0.26, 0.6, '#2f2a3c', '#4a4054', 10); } for (let z = -16; z < 15; z += 5) cyl(o, o.near, -22.8, 2.7, z, 0.2, 0.26, 0.6, '#2f2a3c', '#4a4054', 10);
      for (const [x, z, c] of [[-7, -15, '#e2683f'], [26, 5, '#e2683f'], [-16, 18, '#f0c987'], [10, -17, '#f0c987']]) { const g = new THREE.SphereGeometry(0.5, 14, 10); o.near.geo(g, o.place(x, 0.42, z, 0.4, 0, 0.3), [1, 1, 1], C(c), C(c).multiplyScalar(0.7), KIND.leaf, 1); g.dispose(); }
      for (const x of [12.6, 17, 22, 27, 29.4]) cyl(o, o.near, x, 1.4, 29.7, 0.16, 0.18, 2.8, '#6b4838', '#8a5f4a', 8);
      o.tag('LOW TIDE', 10, 12, 10, 4.6, -31.96, 0, 12); o.tag('GONE FISHING', 190, 11, 31.96, 3.6, -20, -Math.PI / 2, 13); o.tag('SIDE D', 330, 7, -10, 1.3, 23.05, Math.PI, 14); o.lampAt(-22, 5.4, 22, '#ffc48a', 24, 16); o.lampAt(1, 4.6, 6, '#ffc48a', 16, 13);
    },
  },
  snow: {
    far(o) {
      for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + o.r() * 0.3, d = 170 + o.r() * 70, h = 60 + o.r() * 70, g = new THREE.ConeGeometry(44 + o.r() * 30, h, 7, 5); const p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < h * 0.4) { p.setX(k, p.getX(k) * (0.9 + o.r() * 0.25)); p.setZ(k, p.getZ(k) * (0.9 + o.r() * 0.25)); } g.computeVertexNormals(); o.farB.geo(g, o.place(Math.cos(a) * d, h / 2 - 8, Math.sin(a) * d, 0, o.r() * 5, 0), [1, 1, 1], C('#c2cdf6'), C('#5f70b4'), KIND.leaf, i); g.dispose(); }
      town(o, 26, 48, 96, 6, 10, 4, 7, ['#8a4a48', '#58688f', '#a8703f'], KIND.house); for (let i = 0; i < 90; i++) { const a = o.r() * TAU, d = 38 + o.r() * 70; fir(o, o.farB, Math.cos(a) * d, Math.sin(a) * d, 8 + o.r() * 11, i % 3); }
      const chairs = []; for (let i = 0; i < 5; i++) { const z = 54 - i * 34, h = 13 + i * 6; o.farB.box(48, h / 2, z, 0.8, h, 0.8, C('#3a4674'), C('#59669a'), KIND.leaf, i); o.farB.box(48, h, z, 7, 0.4, 0.6, C('#3a4674'), C('#59669a'), KIND.leaf, i); }
      const g = new THREE.BoxGeometry(1.6, 0.9, 0.7), im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#d2503f', roughness: 0.6 }), 14), m = new THREE.Matrix4(); o.group.add(im); void chairs; o.anim.push((t) => { for (let i = 0; i < 14; i++) { const u = ((i / 14 + t * 0.012) % 1), s = i % 2 ? u : 1 - u; m.makeTranslation(48 + (i % 2 ? 3 : -3), 11 + s * 24, 54 - s * 136); im.setMatrixAt(i, m); } im.instanceMatrix.needsUpdate = true; });
    },
    near(o) {
      fir(o, o.near, -3, 12, 11, 1); for (const [x, z, h] of [[-30.6, -29, 9], [-29.6, 27, 8], [3, -28.6, 9], [-12.4, -29.8, 7], [-30, 8.4, 6.6], [27.6, 29.6, 8]]) fir(o, o.near, x, z, h, 1);
      gable(o, -20, 3.86, -20, 11.6, 10.6, 0.01, '#e6ecff', '#a9b8ec'); for (const x of [-23, -20, -17]) pane(o, x, 1.9, -15.46, 1.2, 1.4, 0, '#ffb95e', 2); for (const z of [-22, -18.4]) pane(o, -14.96, 1.9, z, 1.2, 1.4, Math.PI / 2, '#ffb95e', 2);
      for (const z of [12.4]) pane(o, -17.46, 1.6, z, 1, 1.2, Math.PI / 2, '#ffb95e', 2); for (const x of [-24.4, -20.4]) { pane(o, x, 1.6, 10.46, 1.1, 1.2, Math.PI, '#ffb95e', 2); pane(o, x, 1.6, 19.54, 1.1, 1.2, 0, '#ffb95e', 2); } for (const x of [3.6, 6, 8.4]) pane(o, x, 1.3, 21.96, 0.9, 0.8, Math.PI, '#ffd27a', 2);
      o.string([-15, 5.4, -15.6], [-3, 9.6, 12], 2.2, 18); o.string([-3, 9.6, 12], [9.2, 5.4, 15.6], 1.2, 9); o.string([-3, 9.6, 12], [-17, 5, 11], 1.4, 10); pole(o, 9.4, 15.6, 5.4); pole(o, 9.4, -19.6, 5.4); pole(o, 28, 15.6, 6); pole(o, 28, -19.6, 6); o.string([9.4, 5.4, 15.6], [28, 6, 15.6], 0.9, 12); o.string([9.4, 5.4, -19.6], [28, 6, -19.6], 0.9, 12); o.string([9.4, 5.4, 15.6], [9.4, 5.4, -19.6], 1.2, 18);
      const man = (x, z, y = 0) => { for (const [h, s] of [[0.4, 0.55], [1.1, 0.4], [1.62, 0.27]]) { const g = new THREE.SphereGeometry(s, 12, 9); o.near.geo(g, o.place(x, y + h, z), [1, 1, 1], o.pal[0], o.pal2[0], KIND.leaf, 1); g.dispose(); } cyl(o, o.near, x, y + 1.95, z, 0.17, 0.17, 0.3, '#23253a', '#23253a', 12); }; man(-9, 17.4); man(1.6, -26.4); man(25, 24, 1.3);
      o.tag('SNOW DAY', 200, 11, -4, 4.4, -31.96, 0, 21); o.tag('SIDE E', 20, 7, -31.96, 4, 17, Math.PI / 2, 22); o.tag('NO SCHOOL', 330, 10, 31.96, 5.4, -8, -Math.PI / 2, 23); o.lampAt(-20, 2.2, -13.6, '#ffae58', 26, 14); o.lampAt(-3, 5, 12, '#ffc07a', 34, 18); o.lampAt(18.5, 4.8, 15, '#ffc07a', 26, 17);
    },
  },
  wash: {
    far(o) {
      town(o, 120, 48, 190, 9, 18, 26, 46, ['#e8b48c', '#f0d3a6', '#d08a68', '#c9c0a2', '#e7a58a'], KIND.tower, -34); hills(o, 12, 210, 260, 60, 100, 30, 60, '#b8c9b4', '#e6d9b0', -34);
      cyl(o, o.farB, 74, 6, -70, 9, 9, 40, '#f2dcb4', '#dcb98a', 20); { const g = new THREE.SphereGeometry(10, 22, 12, 0, TAU, 0, Math.PI / 2); o.farB.geo(g, o.place(74, 26, -70, 0, 0, 0, 1, 1.25, 1), [1, 1, 1], C('#5fa89a'), C('#3f8078'), KIND.leaf, 1); g.dispose(); cyl(o, o.farB, 74, 42, -70, 0.5, 1.6, 8, '#f2dcb4', '#dcb98a', 8); }
      for (let i = 0; i < 16; i++) { const a = o.r() * TAU, d = 44 + o.r() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 2 + o.r() * 8; cyl(o, o.farB, x, y, z, 2, 2, 4, '#a8774c', '#7d5236', 12); const g = new THREE.ConeGeometry(2.4, 1.6, 12); o.farB.geo(g, o.place(x, y + 2.8, z), [1, 1, 1], C('#6e4a36'), C('#4f3428'), KIND.leaf, 1); g.dispose(); cyl(o, o.farB, x, y - 14, z, 1.6, 1.6, 24, '#5a4a44', '#5a4a44', 4); }
    },
    near(o) {
      const line2 = (a, b) => { const g = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8 - Math.sin(i / 8 * Math.PI) * 0.12, a[2] + (b[2] - a[2]) * i / 8))); o.group.add(new THREE.Line(g, o.wire)); };
      for (const [x0, z0, x1, z1, y] of [[-9.4, 7.6, -3.4, 7.6, 2.72], [1.4, 8.6, 6.6, 8.6, 2.72], [-9.6, 0.2, -9.6, 5, 2.72], [6.2, -7.6, 11, -7.6, 2.72], [-8.6, -8.6, -3.4, -8.6, 2.72], [-0.4, 18, 6.4, 18, 2.72], [-22.6, 3, -17.4, 3, 5.82], [17.6, -1.6, 23.2, -1.6, 7.02], [-22.8, -10.6, -18.2, -10.6, 5.82]]) { line2([x0, y, z0], [x1, y, z1]); const base = y > 6 ? 4.4 : y > 5 ? 3.2 : 0; for (const [x, z] of [[x0, z0], [x1, z1]]) { cyl(o, o.near, x, base + (y - base) / 2, z, 0.045, 0.06, y - base, '#8d6644', '#6d4b34', 6); o.near.box(x, y, z, x0 === x1 ? 0.7 : 0.08, 0.08, x0 === x1 ? 0.08 : 0.7, C('#8d6644'), C('#6d4b34'), KIND.leaf, 1); } }
      // water tanks, chimney pots, aerials, a skylight that is on
      for (const [x, z, y] of [[24, -15.4, 6.6]]) { cyl(o, o.near, x, y + 1.6, z, 1.7, 1.7, 3, '#b98f63', '#8d6644', 20); for (let i = 0; i < 4; i++) cyl(o, o.near, x, y + 0.5 + i * 0.75, z, 1.74, 1.74, 0.07, '#3b3a44', '#3b3a44', 20); const g = new THREE.ConeGeometry(2, 1.3, 20); o.near.geo(g, o.place(x, y + 3.7, z), [1, 1, 1], C('#55918b'), C('#3f7570'), KIND.leaf, 1); g.dispose(); }
      for (const [x, z, y] of [[4, -9.6, 4.8], [-9, 11.6, 5.4]]) for (const s of [-0.4, 0.4]) cyl(o, o.near, x + s, y + 0.35, z, 0.22, 0.28, 0.7, '#c56a45', '#9a4a30', 10);
      for (const [x, z, y] of [[-27, -14, 3.2], [-26.4, 9, 3.2], [27, 2, 2.2], [26, -19, 4.4]]) { cyl(o, o.near, x, y + 1.9, z, 0.025, 0.035, 3.8, '#4a4650', '#4a4650', 5); for (let i = 0; i < 4; i++) o.near.box(x, y + 2.4 + i * 0.36, z, 1.3 - i * 0.2, 0.03, 0.03, C('#4a4650'), C('#4a4650'), KIND.leaf, 1); }
      for (const [x, z, y] of [[-15.6, -20, 3.2], [13.6, 9.6, 2.2], [-1, 3.4, 0], [2.6, 23.2, 0], [-11, 20, 0], [12.6, 4, 0]]) { o.near.box(x, y + 0.25, z, 0.9, 0.5, 0.9, o.pal[1], o.pal2[1], KIND.leaf, 1); tree(o, o.near, x, z, y ? y + 1.1 : 1.1, 0.42, '#5f9a5a', '#3f7a52'); }
      o.tag('CLEAN SHEETS', 190, 9, -27.9 + 11.68, 1.6, -9, Math.PI / 2, 31); o.tag('EARLY', 20, 6, 13.97, 2.2, -12, -Math.PI / 2, 32); for (const [x, z] of [[-2.4, 23.36], [2.2, 23.36]]) void x, void z; pane(o, -22.4, 4.9, -20.6, 1, 0.8, Math.PI, '#ffd79a');
    },
  },
  lock: {
    far(o) {
      hills(o, 15, 110, 200, 50, 90, 12, 32, '#6f8a62', '#a3b077'); for (let i = 0; i < 70; i++) { const a = o.r() * TAU, d = 40 + o.r() * 46; tree(o, o.farB, Math.cos(a) * d, Math.sin(a) * d, 5 + o.r() * 4, 2.2 + o.r() * 1.8, ['#4f7050', '#7f8f4a', '#3d5f50'][i % 3], '#2f4a40'); }
      for (let i = 0; i < 9; i++) { const x = -92 + i * 23; o.farB.box(x, 9, -92, 5, 26, 7, C('#9a7f5e'), C('#6f6a50'), KIND.brick, i); } o.farB.box(0, 23, -92, 230, 3, 8, C('#9a7f5e'), C('#6f6a50'), KIND.brick, 3);
      const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(12, 3.4, 3.4), new THREE.MeshStandardMaterial({ color: '#a5573b', roughness: 0.8 }), 7), m = new THREE.Matrix4(); o.group.add(cars); o.anim.push((t) => { const x = ((t * 11) % 420) - 210; for (let i = 0; i < 7; i++) { m.makeTranslation(x - i * 13, 26.6, -92); cars.setMatrixAt(i, m); } cars.instanceMatrix.needsUpdate = true; });
      o.farB.box(74, 12, 36, 18, 26, 14, C('#a5573b'), C('#7b3d2d'), KIND.tower, 4); cyl(o, o.farB, 84, 22, 32, 1.4, 2.2, 46, '#a5573b', '#7b3d2d', 12);
    },
    near(o) {
      // balance beams on the gates, iron rungs, reeds in the cut, lamps on the towpath
      for (const [x, z, ry] of [[-10.6, -14.6, 0.16], [10.6, 14.6, 0.16]]) { const g = new THREE.BoxGeometry(8, 0.5, 0.5); o.near.geo(g, o.place(x, 4.5, z, 0, ry, 0), [4, 0.25, 0.25], C('#f4f0e0'), C('#c9c7ae'), KIND.leaf, 1); g.dispose(); }
      for (const [x, z] of [[-6.93, -8], [6.93, 10], [-6.93, 17], [6.93, -20]]) for (let i = 0; i < 9; i++) o.near.box(x, 0.4 + i * 0.4, z, 0.1, 0.06, 0.5, C('#7b3d2d'), C('#4d2a22'), KIND.leaf, 1);
      const reed = new THREE.ConeGeometry(0.05, 1, 4); for (let i = 0; i < 190; i++) { const s = o.r() > 0.5 ? 1 : -1, x = s * (5.4 + o.r() * 1.3), z = o.r() * 58 - 29; if (Math.abs(Math.abs(z) - 14) < 1.5) continue; o.near.geo(reed, o.place(x, 0.45, z, (o.r() - 0.5) * 0.4, 0, (o.r() - 0.5) * 0.4, 1, 0.7 + o.r() * 1.1, 1), [1, 1, 1], C('#8fa048'), C('#4e6a3c'), KIND.leaf, o.r()); } reed.dispose();
      for (const [x, z, t] of [[-8.6, -8, 1], [-8.6, 12, 1], [8.6, -8, -1], [8.6, 20, -1], [-15, -24, 1], [28, 14, -1]]) { o.near.box(x, 3.6 + 2, z, 0.14, 4, 0.14, C('#2f3f3a'), C('#2f3f3a'), KIND.leaf, 1); o.near.box(x + t * 0.5, 7.55, z, 1.1, 0.1, 0.2, C('#2f3f3a'), C('#2f3f3a'), KIND.leaf, 1); o.bulbs.push([x + t * 0.9, 7.42, z]); }
      cyl(o, o.near, -23, 8, -7, 0.4, 0.4, 2, '#ab5b3d', '#7a3b2c', 8); for (const z of [-7, -3]) pane(o, -14.97, 5.2, z, 0.01, 0.01, Math.PI / 2, '#ffe7a0');
      for (const [x, z] of [[-29, 26], [-29.4, -28], [29, 28], [29.6, -28.6], [-28.6, 12]]) { const g = new THREE.CylinderGeometry(0.16, 0.3, 5, 7); o.near.geo(g, o.place(x, 6, z), [1, 1, 1], C('#5d4d38'), C('#3d3428'), KIND.leaf, 1); g.dispose(); for (let i = 0; i < 26; i++) { const a = o.r() * TAU, d = 0.6 + o.r() * 1.7, h = 2.4 + o.r() * 2.2, q = new THREE.ConeGeometry(0.16, h, 4); o.near.geo(q, o.place(x + Math.cos(a) * d, 9 - h / 2 + 0.3 - d * 0.2, z + Math.sin(a) * d, Math.PI, 0, 0), [1, 1, 1], C('#a3ad52'), C('#6a8048'), KIND.leaf, o.r()); q.dispose(); } }
      o.tag('LOCK 9', 60, 7, -6.97, 2, 24, Math.PI / 2, 41); o.tag('NO SWIMMING', 160, 9, 6.97, 1.9, -23, -Math.PI / 2, 42); o.lampAt(13.5, 2.2, 0, '#ffd98a', 14, 11); o.lampAt(-19, 5.8, -5, '#ffd98a', 14, 11); o.lampAt(20, 5.8, 7, '#ffd98a', 14, 11); o.bulbs.push([13.5, 2.45, -9], [13.5, 2.45, 0], [13.5, 2.45, 9]);
    },
  },
  depot: {
    far(o) {
      town(o, 80, 54, 170, 9, 20, 9, 38, ['#1f4a54', '#16343e', '#2b5a5e', '#3b4a4e'], KIND.tower); hills(o, 10, 190, 240, 60, 100, 12, 30, '#0c2a34', '#15424a');
      for (const [x, z] of [[-14, -58], [10, -70], [20, 60], [-24, 66]]) { for (const s of [-5, 5]) o.farB.box(x + s, 5, z, 0.4, 12, 0.4, C('#22343c'), C('#2f4650'), KIND.leaf, 1); o.farB.box(x, 11, z, 11, 0.6, 0.6, C('#22343c'), C('#2f4650'), KIND.leaf, 1); for (let i = 0; i < 3; i++) pane(o, x - 3 + i * 3, 11.8, z + (z < 0 ? 0.5 : -0.5), 0.7, 0.7, z < 0 ? 0 : Math.PI, i === 1 ? '#ff4a36' : '#4dffa0', 2.6); }
      const m = new THREE.Matrix4(), g = new THREE.BoxGeometry(0.2, 1.3, 2), im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: C('#ffd08a').multiplyScalar(2), fog: true }), 36); o.group.add(im); o.anim.push((t) => { const z = ((t * 17) % 300) - 150; for (let i = 0; i < 36; i++) { m.makeTranslation(-46, 6, z - i * 2.9 - (i / 6 | 0) * 1.6); im.setMatrixAt(i, m); } im.instanceMatrix.needsUpdate = true; }); o.farB.box(-47, 2, 0, 3, 4, 320, C('#22343c'), C('#2f4650'), KIND.leaf, 2);
    },
    near(o) {
      // steel portals, half a roof, and what light is left
      for (let z = -28; z <= 28; z += 14) { for (const x of [-31.6, 31.6]) o.near.box(x, 5.5, z, 0.5, 11, 0.7, C('#2b3f48'), C('#3a5560'), KIND.leaf, 1); o.near.box(0, 11.2, z, 63.4, 0.5, 0.5, C('#2b3f48'), C('#3a5560'), KIND.leaf, 1); for (let i = -7; i <= 7; i++) { const g = new THREE.BoxGeometry(0.12, 2.6, 0.12); o.near.geo(g, o.place(i * 4.2, 12.1, z, 0, 0, i % 2 ? 0.95 : -0.95), [1, 1, 1], C('#2b3f48'), C('#3a5560'), KIND.leaf, 1); g.dispose(); } o.near.box(0, 13, z, 63.4, 0.3, 0.4, C('#2b3f48'), C('#3a5560'), KIND.leaf, 1); }
      for (const [x, w] of [[-26, 11], [-9, 9], [26, 11]]) o.near.box(x, 13.3, 0, w, 0.18, 62, C('#234049'), C('#31535c'), KIND.leaf, 1);
      const glow = (x, z, h, w, ry, y) => pane(o, x, y, z, w, h, ry, '#ffd08a', 1.5); for (const z of [-20, -17.4, -14.8, -12.2, -9.6, -7]) for (const s of [-1, 1]) glow(6 + s * 1.72, z, 0.9, 1.5, s * Math.PI / 2, 2.5); for (const z of [10, 12.6, 15.2, 17.8, 20.4]) for (const s of [-1, 1]) glow(6 + s * 1.72, z, 0.9, 1.5, s * Math.PI / 2, 2.5);
      for (const [x, z] of [[-7, -21.12], [6, -23.12], [6, 22.12], [-7, 13.12]]) for (const s of [-0.9, 0.9]) pane(o, x + s, 1.2, z, 0.34, 0.34, z < 0 ? Math.PI : 0, z < 0 ? '#ff4a36' : '#fff2cf', 3);
      for (const s of [-1, 1]) { o.near.box(6 + s * 1.71, 1.3, -14, 0.03, 0.3, 18, o.pal[3], C('#f4e6c8'), KIND.leaf, 1); o.near.box(6 + s * 1.71, 1.3, 15, 0.03, 0.3, 14, o.pal[3], C('#f4e6c8'), KIND.leaf, 1); o.near.box(-7 + s * 1.71, 3.4, -4, 0.03, 0.34, 34, C('#f4e6c8'), C('#d9c49a'), KIND.leaf, 1); }
      for (const [x, z] of [[-15.6, -20], [-15.6, 0], [-15.6, 22], [16.4, -20], [16.4, 6], [0, -28], [0, 14], [-26, 26], [26, 26]]) { o.near.box(x, 9.6, z, 0.06, 3.2, 0.06, C('#182a32'), C('#182a32'), KIND.leaf, 1); const g = new THREE.ConeGeometry(0.6, 0.45, 14, 1, true); o.near.geo(g, o.place(x, 8.1, z), [1, 1, 1], C('#182a32'), C('#2b3f48'), KIND.leaf, 1); g.dispose(); o.bulbs.push([x, 7.95, z]); }
      o.lampAt(-15.6, 7, -8, '#ff9f45', 60, 22); o.lampAt(16.4, 7, -2, '#ff9f45', 60, 22); o.lampAt(0, 6.4, 20, '#ff9f45', 44, 20); o.lampAt(-26, 2.8, 8, '#ffd9a0', 20, 11);
      o.sign('LAST TRAIN', '#ff9f45', 6, 1.2, -15.6, 5.2, 8, Math.PI / 2); o.sign('LAST TRAIN', '#ff9f45', 6, 1.2, -15.66, 5.2, 8, -Math.PI / 2); o.sign('PLATFORM 2', '#5af0dc', 5, 1, 16.4, 5, -14, -Math.PI / 2); o.tag('NOT IN SERVICE', 20, 10, -5.27 + 13, 1.9, -14, Math.PI / 2, 51); o.tag('ALL CHANGE', 170, 10, 0, 4, 31.96, Math.PI, 52);
    },
  },
  pool: {
    far(o) {
      hills(o, 15, 120, 210, 50, 95, 12, 34, '#c9b06a', '#8fae6e'); town(o, 34, 48, 110, 9, 15, 4, 7, ['#ffd9c0', '#f7a8a0', '#fff0d8', '#a5dcd0'], KIND.house); for (let i = 0; i < 46; i++) { const a = o.r() * TAU, d = 37 + o.r() * 60; palm(o, o.farB, Math.cos(a) * d, 0, Math.sin(a) * d, 9 + o.r() * 8); }
    },
    near(o) {
      for (const [x, z, h] of [[-30, -30, 9], [-23.4, 30.4, 8], [30.2, -12, 9], [30, 30, 10], [-30.2, 4, 8.4]]) palm(o, o.near, x, 2.6, z, h);
      for (const [x, y] of [[15, 4.3], [18.6, 4.3], [22.2, 4.3], [25.8, 4.3]]) pane(o, x, y, -18.96, 2.4, 2, 0, '#7fd4ea', 0.8); for (const z of [-29, -25.4, -21.8]) void z;
      const sun = (x, z, c) => { cyl(o, o.near, x, 3.9, z, 0.05, 0.05, 2.6, '#f4efe2', '#d9cfba', 6); const g = new THREE.ConeGeometry(1.7, 0.7, 10, 1, true); o.near.geo(g, o.place(x, 5.3, z), [1, 1, 1], C(c), C('#fff4e0'), KIND.leaf, 1); g.dispose(); const g2 = new THREE.ConeGeometry(1.68, 0.66, 10, 1, true).scale(-1, 1, 1); o.near.geo(g2, o.place(x, 5.27, z), [1, 1, 1], C(c).multiplyScalar(0.7), C(c).multiplyScalar(0.7), KIND.leaf, 1); g2.dispose(); };
      sun(-29.6, -11, '#ff7d5c'); sun(29.4, 23, '#ffcf4e'); sun(29.6, 11.4, '#ff7d5c'); sun(9.4, 29.8, '#33c6d2');
      for (const [x, z] of [[29.4, 20.6], [29.6, 8.6]]) { o.near.box(x, 2.9, z, 0.8, 0.12, 2, C('#fff4e0'), C('#f2cda8'), KIND.leaf, 1); }
      const ring = (x, y, z, c) => { const g = new THREE.TorusGeometry(0.62, 0.22, 10, 22).rotateX(Math.PI / 2); o.near.geo(g, o.place(x, y, z, 0.05, 0, 0.1), [1, 1, 1], C(c), C('#fff4e0'), KIND.leaf, 2); g.dispose(); }; ring(-13.4, 0.22, 0, '#ff5f7c'); ring(19.4, 0.22, 15.6, '#ffcf4e');
      for (const s of [-0.35, 0.35]) { cyl(o, o.near, -2 + s, 2.9, 4.3, 0.04, 0.04, 1.3, '#e9eef4', '#aab4c2', 6); } o.tag('CLOSED FOR SEASON', 190, 12, -14, 5, 31.96, Math.PI, 61); o.tag('DRY', 330, 7, 31.96, 5.2, 2, -Math.PI / 2, 62); o.sign('POOL', '#ff5f9a', 4.4, 1.3, 26, 7, -18.8, 0);
    },
  },
  ring: {
    far(o) {
      town(o, 100, 50, 180, 9, 20, 12, 50, ['#3a2f78', '#5a3a90', '#2a2560', '#7a3f8c'], KIND.tower); hills(o, 8, 200, 240, 70, 110, 12, 24, '#241c58', '#3a2a78');
      if (o.lot) return; // an empty lot has no motorway over it
      for (const s of [-1, 1]) { o.farB.box(0, 10.2, s * 92, 17, 1.6, 120, C('#6d6694'), C('#4c4678'), KIND.leaf, 2); for (let i = 0; i < 5; i++) for (const q of [-6, 6]) o.farB.box(q, 5, s * (42 + i * 22), 1.8, 10, 1.8, C('#6d6694'), C('#4c4678'), KIND.leaf, 2); }
      const m = new THREE.Matrix4(), g = new THREE.BoxGeometry(0.34, 0.24, 1.2), mk = (c) => { const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(3) }), 44); im.frustumCulled = false; o.group.add(im); return im; }, a = mk('#fff0c8'), b = mk('#ff3a4a'); o.anim.push((t) => { for (let i = 0; i < 44; i++) { const q = i >> 1, s = (i % 2 - 0.5) * 1.4, u = ((q * 61.7) % 300 + t * (24 + (q % 5) * 3)) % 300; m.makeTranslation(3.6 + (q % 2) * 2.6 + s, 11.7, u - 150); a.setMatrixAt(i, m); m.makeTranslation(-3.6 - (q % 2) * 2.6 + s, 11.7, 150 - u); b.setMatrixAt(i, m); } a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; });
    },
    near(o) {
      for (const s of [-1, 1]) { o.near.box(s * 8.7, 11.4, 0, 0.3, 1, 64, C('#5d5684'), C('#3c3766'), KIND.leaf, 1); for (let z = -30; z <= 30; z += 3) o.bulbs.push([s * 8.2, 9.42, z]); } for (const z of [-24, -8.5, 8.5, 24]) { o.near.box(0, 9.1, z, 17, 0.8, 1.8, o.pal[3], o.pal2[3], KIND.leaf, 1); for (const s of [-7, 7]) for (let i = 0; i < 3; i++) o.near.box(s, 1.2 + i * 0.5, z, 1.86, 0.22, 1.86, C(['#ff5a9e', '#dcff62', '#49e2d2'][i]), C(['#c5317a', '#a5cf30', '#279c9c'][i]), KIND.leaf, 1); }
      o.sign('OPEN ALL NIGHT', '#ff5a9e', 8, 1.5, -31.9, 5, 0, Math.PI / 2); o.sign('RAMEN', '#dcff62', 4.6, 1.5, 12, 5, -31.9, 0); o.sign('KARAOKE', '#49e2d2', 6, 1.5, -13, 5.2, 31.9, Math.PI); o.sign('24 H', '#ff9f45', 3, 1.4, 31.9, 5.4, -14, -Math.PI / 2);
      o.tag('UNDER THE RING', 300, 13, 0, 5, -31.96, 0, 71); o.tag('LOUD', 70, 6, 31.95, 5, 9, -Math.PI / 2, 72); o.tag('KEEP LEFT', 170, 8, -31.96, 4.8, -18, Math.PI / 2, 73);
      o.lampAt(0, 8.4, -14, '#ff8ac0', 60, 20); o.lampAt(0, 8.4, 14, '#c8ff7a', 50, 20); o.lampAt(-24, 5, 0, '#ff5a9e', 40, 18); o.lampAt(26, 5.4, -14, '#6af0e0', 40, 18);
    },
  },
  plaza: {
    far(o) {
      town(o, 60, 56, 150, 11, 20, 10, 24, ['#b98a72', '#d0c2b4', '#9a7a70', '#8b9aa4'], KIND.tower); hills(o, 14, 170, 230, 60, 100, 14, 34, '#b9562e', '#d08a3c'); for (let i = 0; i < 60; i++) { const a = o.r() * TAU, d = 40 + o.r() * 34; tree(o, o.farB, Math.cos(a) * d, Math.sin(a) * d, 5 + o.r() * 3, 2.4 + o.r() * 1.6, ['#c2401f', '#e0812c', '#a02a22', '#d9a23a'][i % 4], '#7a2420'); }
      o.farB.box(-52, 16, -58, 8, 34, 8, C('#d8d1c9'), C('#aaa29f'), KIND.stone, 1); { const g = new THREE.ConeGeometry(6.4, 10, 4).rotateY(Math.PI / 4); o.farB.geo(g, o.place(-52, 38, -58), [1, 1, 1], C('#4f7f78'), C('#3a625e'), KIND.leaf, 1); g.dispose(); const f = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), new THREE.MeshStandardMaterial({ color: '#fbf3df', emissive: '#fbf3df', emissiveIntensity: 0.3 })); f.position.set(-47.9, 27, -53.9); f.rotation.y = Math.PI / 4; o.group.add(f); }
    },
    near(o) {
      // the courthouse along the north wall
      o.near.box(8, 10.4, -32.6, 46, 1.4, 2.4, o.pal[0], o.pal2[0], KIND.stone, 1); for (let i = 0; i < 9; i++) cyl(o, o.near, -11 + i * 4.8, 6.4, -31.7, 0.62, 0.72, 7, '#e2dbd2', '#b9b1ab', 14); { const g = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(Math.PI / 2); o.near.geo(g, o.place(8, 12.4, -32.6, 0, 0, 0, 24, 3, 2), [1, 1, 1], C('#d8d1c9'), C('#aaa29f'), KIND.leaf, 1); g.dispose(); }
      for (const [x, z, y, s] of [[-24, -20, 2.5, 2.1], [2, -22, 2.5, 2.1], [-26, 27, 0.7, 2.2], [23, 26, 0.7, 2.2]]) { tree(o, o.near, x, z, y + 4, s, '#c2401f', '#8a221e'); }
      for (const [x, z] of [[-10, -6.4], [10, -6.4], [-29, -6.4], [30, -9]]) { o.near.box(x, 1.8 + 2.2, z, 0.14, 4.4, 0.14, C('#26303a'), C('#26303a'), KIND.leaf, 1); const g = new THREE.SphereGeometry(0.28, 12, 9); o.near.geo(g, o.place(x, 6.4, z), [1, 1, 1], C('#fff3dc'), C('#f2dcb0'), KIND.leaf, 1); g.dispose(); }
      const leaf = new THREE.CircleGeometry(0.13, 5).rotateX(-Math.PI / 2); for (let i = 0; i < 260; i++) { const up = o.r() > 0.55, x = o.r() * 60 - 30, z = up ? -30 + o.r() * 25 : 1 + o.r() * 30, y = up ? (x > 12 && z < -16 ? 3.62 : 1.82) : 0.02; if (!up && Math.abs(x) < 14 && z > 5 && z < 27) continue; o.near.geo(leaf, o.place(x, y, z, 0, o.r() * 6, 0), [1, 1, 1], C(['#c2401f', '#e0812c', '#a02a22'][i % 3]), C('#7a2420'), KIND.leaf, 1); } leaf.dispose();
      o.tag('NO SKATING', 20, 8, 31.96, 5.2, -2, -Math.PI / 2, 81); o.tag('GUILTY', 340, 8, -31.96, 4, 14, Math.PI / 2, 82);
    },
  },
  lot: { far(o) { const f = DRESS[o.theme]; o.lot = true; if (f) f.far(o); }, near() {} },
};
function palm(o, B, x, y, z, h) {
  // one bent trunk, thick at the foot (a tube has one radius, so each ring is scaled)
  const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, h * 0.35, 0), new THREE.Vector3(0.3, h * 0.7, 0), new THREE.Vector3(0.55, h, 0)]), g0 = new THREE.TubeGeometry(c, 10, 0.2, 7), tp = g0.attributes.position, m = new THREE.Vector3();
  for (let i = 0; i <= 10; i++) { c.getPointAt(i / 10, m); const k = 1.15 - i * 0.05 + (i % 2) * 0.07; for (let n = 0; n <= 7; n++) { const q = i * 8 + n; tp.setXYZ(q, m.x + (tp.getX(q) - m.x) * k, m.y + (tp.getY(q) - m.y) * k, m.z + (tp.getZ(q) - m.z) * k); } }
  B.geo(g0, o.place(x, y, z), [1, 1, 1], C('#b98a62'), C('#8a6044'), KIND.leaf, o.r()); g0.dispose();
  const tx = x + 0.55; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + o.r() * 0.3, g = new THREE.BoxGeometry(0.5, 0.05, 3.2, 1, 1, 5).translate(0, 0, 1.6), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const q = p.getZ(k) / 3.2; p.setY(k, p.getY(k) + Math.sin(q * 2.2) * 0.8 - q * q * 1.6); p.setX(k, p.getX(k) * (1 - q * q * 0.9)); } g.computeVertexNormals(); B.geo(g, o.place(tx, y + h, z, 0, a, 0), [1, 1, 1], C('#4f9a5a'), C('#2f7a56'), KIND.leaf, o.r()); g.dispose(); }
}
