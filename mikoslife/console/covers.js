// LIMITLESS — box art, painted in code (SILO 5 is lettered over a picture taken in the game). Each cover follows the look of its game: KILLCAM's brushstroke sky, the DEAD SHIFT
// bunker, NIGHTLINE's wet street, the BANQUITAS cage at night, MARROW SPRING's violet cavern, a frame from SILO 5,
// and HEARTHMOOR's flat-shaded village.
// paintCase(game) → a 668×840 canvas: the front (600 wide), a 4 px gap, then the spine (64 wide).

import { NEW, NEWSPINE } from './covers2.js';
export const FRONT = { w: 600, h: 840 };
const W = FRONT.w, H = FRONT.h, TAU = Math.PI * 2;

// ------------------------------------------------------------------ helpers
export function hash(s) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
export function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function lin(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function rad(g, x, y, r, stops, r0 = 0) { const gr = g.createRadialGradient(x, y, r0, x, y, r); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function glow(g, x, y, r, c, a = 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rad(g, x, y, r, [[0, rgb(c, a)], [0.25, rgb(c, a * 0.42)], [0.6, rgb(c, a * 0.1)], [1, rgb(c, 0)]]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
function poly(g, pts, fill) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } }
/** A limb: a chain of joints with a thickness at each. */
function limb(g, pts, fill) {
  g.fillStyle = fill;
  for (let i = 0; i < pts.length; i++) {
    const [x, y, r] = pts[i]; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (i) { const [px, py, pr] = pts[i - 1], a = Math.atan2(y - py, x - px) + Math.PI / 2, c = Math.cos(a), s = Math.sin(a); poly(g, [[px + c * pr, py + s * pr], [x + c * r, y + s * r], [x - c * r, y - s * r], [px - c * pr, py - s * pr]], fill); }
  }
}
function grain(g, rnd, amt, w = W, h = H) {
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
}
/** Lettering stretched to an exact width, with slant. draw(text, x, y) is called in a space where the text is `width` wide. */
function letter(g, text, { x, y, width, size, font, slant = 0, squeeze = 0, track = 0 }, draw) {
  g.save(); g.font = font.replace('$', size); if ('letterSpacing' in g) g.letterSpacing = `${track}px`;
  const m = Math.max(1, g.measureText(text).width - track);
  g.translate(x, y); g.transform(1, 0, slant, 1, 0, 0); g.scale(squeeze || width / m, 1);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; draw(text); g.restore();
}
const SANS = '"Helvetica Neue", Inter, Arial, sans-serif', COND = 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif', SERIF = 'Baskerville, "Palatino Linotype", Georgia, serif', FINE = 'Didot, "Bodoni 72", "Times New Roman", serif';

// ------------------------------------------------------------------ KILLCAM: a painted night, and somebody upside down in it
function killcam(g, rnd) {
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, '#0a1a4f'], [0.5, '#1c4a9a'], [0.78, '#2f6fae'], [1, '#0a1233']]); g.fillRect(0, 0, W, H);
  const stars = [[92, 96, 44], [262, 62, 30], [420, 250, 34], [66, 330, 36], [545, 356, 28], [330, 420, 24], [180, 470, 20]], moon = [500, 118, 58];
  const eddies = [[250, 230, 120, 1], [388, 300, 82, -1], [90, 210, 70, -1], [520, 420, 80, 1]];
  const flow = (x, y) => {
    let vx = 1, vy = 0.32 * Math.sin(x * 0.011 + y * 0.006);
    for (const [ex, ey, r, s] of eddies) { const dx = x - ex, dy = y - ey, d = Math.hypot(dx, dy), k = 3.4 * Math.exp(-(d * d) / (r * r)); vx += (-dy / (d + 8)) * s * k + (-dx / (d + 8)) * k * 0.25; vy += (dx / (d + 8)) * s * k - (dy / (d + 8)) * k * 0.25; }
    for (const [sx, sy, r] of [...stars, moon]) { const dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy), k = 5 * Math.exp(-Math.pow(d / (r * 1.7), 2)); vx += (-dy / (d + 4)) * k; vy += (dx / (d + 4)) * k; }
    return Math.atan2(vy, vx);
  };
  const light = (x, y) => { let l = 0; for (const [sx, sy, r] of stars) l += Math.exp(-Math.pow(Math.hypot(x - sx, y - sy) / (r * 1.05), 2)); l += 1.2 * Math.exp(-Math.pow(Math.hypot(x - moon[0], y - moon[1]) / (moon[2] * 1.2), 2)); return clamp(l); };
  const cool = [[12, 32, 92], [24, 62, 150], [44, 104, 188], [92, 156, 214], [150, 196, 226], [28, 84, 128]], warm = [[255, 214, 92], [255, 238, 170], [242, 178, 62], [255, 250, 226]];
  g.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 3800; i++) {
    const x0 = rnd() * W, y0 = rnd() * 700 - 10, l = light(x0, y0), band = 0.5 + 0.5 * Math.sin(y0 * 0.045 + Math.sin(x0 * 0.012) * 2.4);
    let c = cool[clamp(Math.floor(rnd() * 3 + band * 2.2 - (y0 < 120 ? 1 : 0)), 0, 5)];
    if (rnd() < l * 1.25) c = warm[(rnd() * 4) | 0]; else if (l > 0.12 && rnd() < 0.5) c = mixc(c, [196, 220, 190], 0.5);
    let x = x0, y = y0; g.strokeStyle = rgb(c, 0.86); g.lineWidth = (pass ? 2.4 : 4.4) + rnd() * 2.4; g.beginPath(); g.moveTo(x, y);
    const n = 3 + ((rnd() * 4) | 0); for (let k = 0; k < n; k++) { const a = flow(x, y); x += Math.cos(a) * 6; y += Math.sin(a) * 6; g.lineTo(x, y); } g.stroke();
  }
  for (const [sx, sy, r] of stars) { glow(g, sx, sy, r * 2.4, [255, 210, 110], 0.55); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(sx, sy, r * 0.24, 0, TAU); g.fill(); }
  glow(g, moon[0], moon[1], 150, [255, 216, 120], 0.55); g.fillStyle = '#ffe9a4'; g.beginPath(); g.arc(moon[0], moon[1], 34, 0, TAU); g.fill(); g.fillStyle = '#f0b04a'; g.beginPath(); g.arc(moon[0] + 14, moon[1] - 8, 30, 0, TAU); g.fill(); g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(moon[0] + 20, moon[1] - 11, 27, 0, TAU); g.fill();
  // the yard: a box arena in the dark, one lit doorway
  poly(g, [[0, 700], [0, 600], [96, 580], [96, 628], [190, 612], [190, 660], [320, 640], [430, 652], [430, 588], [522, 566], [600, 590], [600, 840], [0, 840]], '#070b1e');
  poly(g, [[430, 588], [522, 566], [522, 640], [430, 652]], '#0d1531'); poly(g, [[0, 600], [96, 580], [96, 628], [0, 646]], '#0d1531');
  poly(g, [[462, 646], [462, 604], [486, 599], [486, 642]], '#ffcf6b'); glow(g, 474, 622, 70, [255, 190, 90], 0.5);
  g.strokeStyle = 'rgba(120,170,235,.5)'; g.lineWidth = 2.5; for (const s of [[[0, 600], [96, 580], [96, 628]], [[430, 588], [522, 566], [600, 590]], [[190, 612], [96, 628]]]) { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  g.fillStyle = lin(g, 0, 640, 0, H, [[0, 'rgba(5,8,24,0)'], [0.5, 'rgba(5,8,24,.95)'], [1, '#050818']]); g.fillRect(0, 640, W, 200);
  // the trickshot: upside down over the board, scope already up
  g.save(); g.translate(306, 372); g.rotate(-0.16);
  const ink = '#060a1c', rim = (f) => { g.save(); g.translate(5, -5); f('#ffd98a'); g.restore(); f(ink); };
  rim((c) => {
    limb(g, [[-6, -6, 25], [6, 62, 29]], c);                                             // hips up, chest down
    limb(g, [[-14, -14, 20], [-74, -66, 15], [-34, -128, 10.5]], c); limb(g, [[-34, -128, 10], [-4, -140, 8]], c); // back leg
    limb(g, [[8, -16, 20], [66, -76, 15], [112, -24, 10.5]], c); limb(g, [[112, -24, 10], [130, -2, 8]], c);          // front leg
    g.fillStyle = c; g.beginPath(); g.ellipse(14, 116, 21, 24, 0.2, 0, TAU); g.fill();                            // head
    limb(g, [[-14, 66, 13], [-48, 104, 10], [-92, 96, 8]], c); limb(g, [[28, 62, 13], [44, 106, 10], [2, 112, 8]], c); // arms to the rifle
  });
  g.save(); g.translate(-48, 106); g.rotate(0.13); // rifle
  for (const [c, o] of [['#ffd98a', -3], [ink, 0]]) { g.fillStyle = c; g.fillRect(-196 + o, -5 + o, 168, 6); g.fillRect(-60 + o, -9 + o, 104, 15); poly(g, [[36 + o, -8 + o], [96 + o, -4 + o], [98 + o, 22 + o], [74 + o, 20 + o], [40 + o, 7 + o]], c); g.fillRect(-52 + o, 9 + o, 70, 12); g.fillRect(-24 + o, -26 + o, 12, 20); }
  glow(g, -56, 15, 46, [170, 225, 255], 0.95); g.fillStyle = '#f2fbff'; g.beginPath(); g.arc(-54, 15, 4.5, 0, TAU); g.fill();
  g.restore();
  g.restore();
  g.save(); g.translate(452, 520); g.rotate(-0.72); // the board, kicked away
  for (const [c, o] of [['#ffd98a', -4], ['#0a0f26', 0]]) { g.strokeStyle = c; g.lineWidth = 13; g.beginPath(); g.moveTo(-72, -12 + o); g.quadraticCurveTo(-58, o, -44, o); g.lineTo(44, o); g.quadraticCurveTo(58, o, 72, -12 + o); g.stroke(); }
  for (const wx of [-40, 40]) { g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(wx, 15, 9, 0, TAU); g.fill(); g.fillStyle = '#d8862c'; g.beginPath(); g.arc(wx, 15, 4, 0, TAU); g.fill(); }
  g.restore();
  // the camera that is always watching
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; const b = 34, L = 34;
  for (const [cx, cy, sx, sy] of [[b, b, 1, 1], [W - b, b, -1, 1], [b, H - b, 1, -1], [W - b, H - b, -1, -1]]) { g.beginPath(); g.moveTo(cx + L * sx, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + L * sy); g.stroke(); }
  letter(g, 'KILLCAM', { x: 62, y: 772, width: 490, size: 128, font: `900 italic $px ${SANS}`, track: -5 }, (t) => { g.fillStyle = 'rgba(3,6,20,.8)'; g.fillText(t, 5, 6); g.fillStyle = '#f7f8ff'; g.fillText(t, 0, 0); });
}

// ------------------------------------------------------------------ DEAD SHIFT: the bunker lobby, one lamp, and them
function deadshift(g, rnd) {
  g.fillStyle = '#060504'; g.fillRect(0, 0, W, H);
  const vx = 318, vy = 330, F = 560, P = (x, y, z) => [vx + (x * F) / z, vy + (y * F) / z]; // a one-point perspective room
  const lamp = [-0.75, -0.62, 3.2], red = [1.5, -0.6, 7.4];
  const shade = (x, y, z, base, k = 1) => { const d = Math.hypot(x - lamp[0], y - lamp[1], z - lamp[2]), r = Math.hypot(x - red[0], y - red[1], z - red[2]), l = 1.5 / (0.6 + d * d * 0.55), q = 1.7 / (0.7 + r * r * 0.34); return rgb([base[0] * (l * 1.25 + 0.05) * k + 170 * q * 0.62 * k, base[1] * (l + 0.045) * k + 14 * q * k, base[2] * (l * 0.72 + 0.04) * k + 10 * q * k]); };
  for (let zi = 16; zi >= 0; zi--) { // back to front
    const z0 = 1.05 + zi * 0.55, z1 = z0 + 0.57;
    for (let xi = -5; xi < 5; xi++) { const x0 = xi * 0.55, x1 = x0 + 0.56, on = (xi + zi) & 1, wear = 0.8 + rnd() * 0.35; poly(g, [P(x0, 1, z0), P(x1, 1, z0), P(x1, 1, z1), P(x0, 1, z1)], shade(x0, 1, z0, on ? [176, 168, 138] : [44, 62, 50], wear)); } // floor
    for (let xi = -5; xi < 5; xi++) { const x0 = xi * 0.55; poly(g, [P(x0, -1.05, z0), P(x0 + 0.56, -1.05, z0), P(x0 + 0.56, -1.05, z1), P(x0, -1.05, z1)], shade(x0, -1.05, z0, [84, 74, 56], (zi % 3 ? 0.9 : 0.45) * (0.85 + rnd() * 0.25))); } // ceiling
    for (const sx of [-1, 1]) for (let yi = 0; yi < 6; yi++) { const y0 = -1.05 + yi * 0.342, x = sx * 2.75, tile = yi > 2; poly(g, [P(x, y0, z0), P(x, y0 + 0.35, z0), P(x, y0 + 0.35, z1), P(x, y0, z1)], shade(x, y0, z0, tile ? [70, 96, 78] : [122, 112, 86], 0.82 + rnd() * 0.3)); }
  }
  const zb = 10.4; poly(g, [P(-2.75, -1.05, zb), P(2.75, -1.05, zb), P(2.75, 1, zb), P(-2.75, 1, zb)], '#2a0d0a'); const [dx0, dy0] = P(-0.7, -0.62, zb), [dx1, dy1] = P(0.7, 1, zb); g.fillStyle = '#0c0504'; g.fillRect(dx0, dy0, dx1 - dx0, dy1 - dy0); g.fillStyle = 'rgba(255,60,36,.5)'; g.fillRect(dx0, dy0 - 5, dx1 - dx0, 3);
  glow(g, ...P(...red), 330, [235, 40, 24], 0.72);
  // lamp and its cone
  const [lx, ly] = P(...lamp); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lin(g, 0, ly, 0, 640, [[0, 'rgba(255,214,140,.40)'], [0.5, 'rgba(255,196,110,.12)'], [1, 'rgba(255,190,100,0)']]); poly(g, [[lx - 26, ly + 8], [lx + 26, ly + 8], [lx + 190, 660], [lx - 200, 660]]); g.fill(); g.restore();
  g.strokeStyle = '#0c0a08'; g.lineWidth = 3; g.beginPath(); g.moveTo(lx, -5); g.lineTo(lx, ly - 24); g.stroke(); poly(g, [[lx - 9, ly - 26], [lx + 9, ly - 26], [lx + 44, ly + 8], [lx - 44, ly + 8]], '#1c1711'); glow(g, lx, ly + 12, 150, [255, 214, 140], 0.95); g.fillStyle = '#fff3d0'; g.beginPath(); g.ellipse(lx, ly + 10, 20, 7, 0, 0, TAU); g.fill();
  // the crowd. Each one is a dark shape with red light on one side of it
  const body = (x, y, s, lean, reach, face, eyes) => {
    g.save(); g.translate(x, y); g.scale(s * face, s);
    const draw = (c) => {
      limb(g, [[-16, 0, 13], [-20, 74, 12], [-24, 150, 9]], c); limb(g, [[14, 0, 13], [24, 72, 12], [16, 150, 9]], c); limb(g, [[-26, 152, 8], [-6, 154, 6]], c); limb(g, [[14, 152, 8], [36, 154, 6]], c);
      poly(g, [[-30, 8], [30, 10], [44 + lean, -96], [22 + lean, -116], [-22 + lean, -116], [-46 + lean, -92]], c);
      limb(g, [[-36 + lean, -92, 14], [-54 + lean, -34, 10], [-46 + lean + reach * 12, 24, 8]], c);
      limb(g, [[38 + lean, -94, 14], [70 + lean + reach * 26, -78 + (1 - reach) * 56, 10], [122 + lean * 1.2 + reach * 26, -88 + (1 - reach) * 110, 7.5]], c);
      for (let i = 0; i < 4; i++) limb(g, [[122 + lean * 1.2 + reach * 26, -88 + (1 - reach) * 110, 5], [146 + lean * 1.2 + reach * 26 - i * 3, -100 + i * 9 + (1 - reach) * 118, 2.4]], c);
      limb(g, [[lean, -112, 11], [lean * 1.5 + 5, -132, 11]], c); g.fillStyle = c; g.beginPath(); g.ellipse(lean * 1.7 + 8, -152, 22, 27, 0.28, 0, TAU); g.fill(); poly(g, [[lean * 1.7 - 4, -140], [lean * 1.7 + 28, -140], [lean * 1.7 + 22, -116], [lean * 1.7 + 4, -118]], c);
    };
    g.save(); g.translate(5 / face, -1); draw(s > 1 ? '#a8261a' : '#8a1a12'); g.restore(); g.save(); g.translate(-3 / face, -2); draw(s > 1 ? '#5d4a2c' : '#3a2d1c'); g.restore(); draw('#070504');
    if (eyes) for (const ex of [0, 14]) { g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(lean * 1.7 + 6 + ex, -154, 2.6, 0, TAU); g.fill(); glow(g, lean * 1.7 + 6 + ex, -154, 15, [255, 140, 60], 0.75); }
    g.restore();
  };
  body(392, 398, 0.36, 4, 0.3, -1, 0); body(268, 402, 0.38, -6, 0.6, 1, 0); body(452, 416, 0.50, 5, 0.8, -1, 1); body(196, 424, 0.56, 6, 0.5, 1, 1); body(520, 452, 0.76, 8, 0.6, -1, 1); body(352, 474, 0.98, 10, 1, -1, 1); body(120, 520, 1.28, 12, 0.9, 1, 1);
  g.fillStyle = lin(g, 0, 470, 0, H, [[0, 'rgba(4,3,2,0)'], [0.5, 'rgba(4,3,2,.86)'], [1, '#040302']]); g.fillRect(0, 470, W, 370);
  g.fillStyle = rad(g, 300, 340, 560, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(0,0,0,.12)'], [1, 'rgba(0,0,0,.8)']]); g.fillRect(0, 0, W, H);
  letter(g, 'DEAD', { x: 40, y: 698, width: 330, size: 176, font: `$px ${COND}` }, (t) => { g.fillStyle = '#e9dfc6'; g.fillText(t, 0, 0); });
  letter(g, 'SHIFT', { x: 44, y: 806, width: 430, size: 150, font: `$px ${COND}`, slant: -0.16 }, (t) => { g.fillStyle = '#c41a16'; g.fillText(t, 0, 0); });
  g.globalCompositeOperation = 'destination-out'; g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(4,3,2,${0.3 + rnd() * 0.6})`; const x = 30 + rnd() * 480, y = 560 + rnd() * 260; g.fillRect(x, y, 1 + rnd() * 5, 1 + rnd() * 2.4); } // worn lettering
  g.font = '700 15px "Courier New", monospace'; g.fillStyle = '#7ddc6a'; if ('letterSpacing' in g) g.letterSpacing = '4px'; g.fillText('ORPHEUM-6', 396, 632); if ('letterSpacing' in g) g.letterSpacing = '0px';
  grain(g, rnd, 20);
}

// ------------------------------------------------------------------ NIGHTLINE: tail lights and wet asphalt
function nightline(g, rnd) {
  const hy = 356, vx = 300;
  g.fillStyle = lin(g, 0, 0, 0, hy, [[0, '#070618'], [0.6, '#1b1440'], [1, '#5a2a70']]); g.fillRect(0, 0, W, hy + 2); glow(g, vx, hy, 330, [255, 90, 190], 0.5);
  // far towers, then the street walls in perspective
  for (let i = 0; i < 34; i++) { const bw = 12 + rnd() * 26, bh = 40 + rnd() * 190 * (1 - Math.abs(i - 17) / 26), x = 90 + i * 12.6; g.fillStyle = `rgb(${12 + rnd() * 10},${10 + rnd() * 8},${32 + rnd() * 16})`; g.fillRect(x, hy - bh, bw, bh); for (let k = 0; k < bh / 7; k++) if (rnd() < 0.5) { g.fillStyle = pick(rnd, ['#ffd48a', '#7fd8ff', '#ff8ad2', '#fff2cf']); g.globalAlpha = 0.35 + rnd() * 0.5; g.fillRect(x + 2 + rnd() * (bw - 5), hy - bh + 4 + k * 7, 2, 2.6); g.globalAlpha = 1; } }
  const Q = (sx, y, z) => [vx + (sx * 330) / z, hy + (y * 330) / z];
  for (const sx of [-1, 1]) for (let b = 7; b >= 0; b--) {
    const zAt = (n) => 0.5 + n * 0.62 + n * n * 0.05, z0 = zAt(b), z1 = zAt(b + 1), h = -(1.3 + rnd() * 1.5 + b * 0.22), base = 14 + rnd() * 16;
    poly(g, [Q(sx * 0.98, 0.42, z0), Q(sx * 0.98, h, z0), Q(sx * 0.98, h, z1), Q(sx * 0.98, 0.42, z1)], rgb([base, base * 0.82, base * 2.0]));
    for (let wy = h + 0.1; wy < -0.12; wy += 0.17) for (let wz = z0 + 0.06; wz < z1 - 0.06; wz += 0.13) if (rnd() < 0.42) { const c = pick(rnd, [[255, 208, 130], [255, 224, 170], [120, 205, 255], [255, 150, 210]]); poly(g, [Q(sx * 0.98, wy, wz), Q(sx * 0.98, wy + 0.09, wz), Q(sx * 0.98, wy + 0.09, wz + 0.07), Q(sx * 0.98, wy, wz + 0.07)], rgb(c, (0.25 + rnd() * 0.65))); }
    if (b < 6) { const c = pick(rnd, [[255, 60, 170], [50, 220, 255], [255, 190, 70], [150, 90, 255]]), yy = -0.24 - rnd() * 0.55; const a = Q(sx * 0.80, yy - 0.13, z0 + 0.1), d = Q(sx * 0.98, yy + 0.13, z0 + 0.1); g.fillStyle = rgb([14, 8, 26]); g.fillRect(Math.min(a[0], d[0]), a[1], Math.abs(d[0] - a[0]), d[1] - a[1]); g.strokeStyle = rgb(mixc(c, [255, 255, 255], 0.35)); g.lineWidth = Math.max(1.5, 5 / z0); g.strokeRect(Math.min(a[0], d[0]) + 3 / z0, a[1] + 3 / z0, Math.abs(d[0] - a[0]) - 6 / z0, d[1] - a[1] - 6 / z0); glow(g, (a[0] + d[0]) / 2, (a[1] + d[1]) / 2, 150 / z0 + 20, c, 0.55); }
    const sp = Q(sx * 0.82, -0.62, z1); glow(g, sp[0], sp[1], 60 / z0 + 10, [255, 220, 160], 0.75);
  }
  // the road is wet: whatever is above it runs down it in streaks
  const road = canvas(W, H - hy), r = road.getContext('2d'); r.save(); r.translate(0, hy); r.scale(1, -1.25); r.drawImage(g.canvas, 0, 0, W, hy, 0, 0, W, hy); r.restore();
  const ground = [[vx, hy], ...[40, 0.3, 0.2].map((z) => Q(0.98, 0.42, z)), ...[0.2, 0.3, 40].map((z) => Q(-0.98, 0.42, z))]; poly(g, ground, '#0a0816');
  g.save(); poly(g, ground); g.clip();
  g.globalAlpha = 0.62; for (let y = 0; y < H - hy; y += 2) { const j = Math.sin(y * 0.55) * 2 + (rnd() - 0.5) * (2 + y * 0.018); g.drawImage(road, 0, y, W, 2, j, hy + y, W, 2); } g.globalAlpha = 1;
  g.fillStyle = lin(g, 0, hy, 0, H, [[0, 'rgba(6,5,14,.15)'], [1, 'rgba(6,5,14,.78)']]); g.fillRect(0, hy, W, H - hy);
  g.fillStyle = rad(g, vx, hy + 4, 60, [[0, 'rgba(20,12,36,.95)'], [0.6, 'rgba(20,12,36,.7)'], [1, 'rgba(20,12,36,0)']]); g.fillRect(vx - 60, hy - 6, 120, 60);
  for (const sx of [-1, 1]) { poly(g, [Q(sx * 0.72, 0.42, 0.2), Q(sx * 0.98, 0.42, 0.2), Q(sx * 0.98, 0.42, 9), Q(sx * 0.72, 0.42, 9)], 'rgba(58,46,92,.5)'); g.strokeStyle = 'rgba(190,170,240,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(...Q(sx * 0.72, 0.42, 0.2)); g.lineTo(...Q(sx * 0.72, 0.42, 9)); g.stroke(); }
  for (const o of [-0.022, 0.022]) { g.strokeStyle = 'rgba(255,196,70,.8)'; for (let z = 0.45; z < 6; z *= 1.02) { const a = Q(o * 1.6, 0.42, z), c = Q(o * 1.6, 0.42, z * 1.03); g.lineWidth = Math.max(0.6, 3.6 / z); g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke(); } }
  for (const o of [-0.58, 0.58]) for (let k = 0; k < 9; k++) { const z = 0.42 * Math.pow(1.42, k), a = Q(o, 0.42, z), c = Q(o, 0.42, z * 1.18); g.strokeStyle = 'rgba(235,235,255,.65)'; g.lineWidth = Math.max(0.6, 4 / z); g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke(); }
  g.restore();
  // light trails of everyone who already went past
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const left = i % 2, o = (left ? -1 : 1) * (0.28 + rnd() * 0.5), y = 0.10 + rnd() * 0.24, c = left ? [255, 236, 200] : [255, 40, 60]; for (let z = 0.34; z < 7; z *= 1.12) { const a = Q(o, y, z), d = Q(o, y, z * 1.13); g.strokeStyle = rgb(c, 0.20 * clamp(z / 1.4)); g.lineWidth = Math.max(0.5, 3 / z); g.beginPath(); g.moveTo(...a); g.lineTo(...d); g.stroke(); } } g.restore();
  // the car
  g.save(); g.translate(300, 566); g.scale(1.18, 1.18);
  g.fillStyle = rad(g, 0, 66, 190, [[0, 'rgba(30,70,255,.75)'], [0.6, 'rgba(30,60,255,.22)'], [1, 'rgba(30,60,255,0)']]); g.beginPath(); g.ellipse(0, 72, 190, 40, 0, 0, TAU); g.fill();
  g.fillStyle = '#05050c'; g.fillRect(-118, 34, 36, 42); g.fillRect(82, 34, 36, 42);
  poly(g, [[-82, -58], [82, -58], [108, -6], [-108, -6]], '#10142c'); poly(g, [[-72, -51], [72, -51], [92, -10], [-92, -10]], lin(g, -92, -51, 92, -10, [[0, '#5a4a9c'], [0.45, '#151a38'], [0.55, '#2b2f66'], [1, '#0c1024']])); // cabin, rear glass
  poly(g, [[-86, -62], [86, -62], [82, -56], [-82, -56]], '#3d62ff');
  poly(g, [[-128, -4], [128, -4], [134, 16], [130, 58], [-130, 58], [-134, 16]], lin(g, 0, -4, 0, 58, [[0, '#4d74ff'], [0.16, '#2342e6'], [0.6, '#1224a4'], [1, '#080e44']]));
  poly(g, [[-122, -4], [122, -4], [118, -14], [-118, -14]], '#3a5dff'); g.fillStyle = 'rgba(190,215,255,.75)'; g.fillRect(-118, -14, 236, 2);
  poly(g, [[-124, -26], [124, -26], [126, -20], [-126, -20]], '#2b49ea'); g.fillStyle = '#1a2fae'; g.fillRect(-92, -21, 6, 9); g.fillRect(86, -21, 6, 9); // wing
  g.fillStyle = '#0a0d26'; g.fillRect(-120, 10, 240, 23); for (const s of [-1, 1]) { g.fillStyle = '#ff2b38'; g.fillRect(s > 0 ? 44 : -114, 13, 70, 17); g.fillStyle = '#ffb4a8'; g.fillRect(s > 0 ? 48 : -110, 17, 62, 6); glow(g, s * 79, 21, 112, [255, 34, 50], 0.8); }
  g.fillStyle = '#dfe6ff'; g.fillRect(-23, 14, 46, 15); g.fillStyle = '#1b2450'; g.font = '700 11px Arial'; g.textAlign = 'center'; g.fillText('N1 GHT', 0, 26); g.textAlign = 'left';
  g.fillStyle = '#05060f'; g.fillRect(-126, 45, 252, 13); for (const s of [-70, -52, 52, 70]) { g.fillStyle = '#8f98b8'; g.beginPath(); g.arc(s, 53, 6.4, 0, TAU); g.fill(); g.fillStyle = '#05060f'; g.beginPath(); g.arc(s, 53, 4, 0, TAU); g.fill(); }
  g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const y = 650 + i * 7, w = 58 + rnd() * 30; g.fillStyle = `rgba(255,30,50,${0.30 * (1 - i / 26)})`; g.fillRect(300 + s * 93 - w / 2 + (rnd() - 0.5) * 14, y, w, 4); } g.restore();
  g.fillStyle = lin(g, 0, 640, 0, H, [[0, 'rgba(5,4,14,0)'], [0.6, 'rgba(5,4,14,.82)'], [1, 'rgba(5,4,14,.96)']]); g.fillRect(0, 640, W, 200);
  letter(g, 'NIGHTLINE', { x: 40, y: 780, width: 510, size: 118, font: `900 $px "Arial Black", ${SANS}`, slant: -0.24, track: -2 }, (t) => {
    g.shadowColor = '#1fb6ff'; g.shadowBlur = 30; g.fillStyle = '#ff2d95'; g.fillText(t, 7, 6); g.shadowBlur = 0; g.fillStyle = lin(g, 0, -86, 0, 4, [[0, '#d9fbff'], [0.42, '#46d2ff'], [0.52, '#0f7ff0'], [1, '#2cc6ff']]); g.fillText(t, 0, 0); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.4; g.strokeText(t, 0, 0); });
  grain(g, rnd, 12);
}
const pick = (rnd, a) => a[(rnd() * a.length) | 0];

// ------------------------------------------------------------------ BANQUITAS: the cage, magenta one end, cyan the other
function banquitas(g, rnd) {
  g.fillStyle = lin(g, 0, 0, 0, 520, [[0, '#06041a'], [1, '#1a0f38']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { const x = i * 70 - 14, h = 200 + rnd() * 170; g.fillStyle = `rgb(${15 + rnd() * 8},${10 + rnd() * 6},${34 + rnd() * 12})`; g.fillRect(x, 430 - h, 66, h); for (let yy = 440 - h; yy < 400; yy += 25) for (let xx = x + 7; xx < x + 56; xx += 17) if (rnd() < 0.5) { g.fillStyle = pick(rnd, ['#f3b76a', '#ffd9a0', '#d88a52', '#86c8ff']); g.globalAlpha = 0.3 + rnd() * 0.5; g.fillRect(xx, yy, 9, 13); g.globalAlpha = 1; } }
  // wall and wire
  g.fillStyle = '#3a1226'; g.fillRect(0, 418, W, 86); for (let y = 0; y < 7; y++) for (let x = -1; x < 17; x++) { g.fillStyle = `rgba(${120 + rnd() * 60},${36 + rnd() * 18},${62 + rnd() * 20},${0.35 + rnd() * 0.3})`; g.fillRect(x * 38 + (y % 2) * 19 + 1, 419 + y * 12, 36, 10); }
  g.strokeStyle = 'rgba(190,190,230,.20)'; g.lineWidth = 1.2; for (let i = -40; i < 60; i++) { g.beginPath(); g.moveTo(i * 15, 190); g.lineTo(i * 15 + 228, 418); g.moveTo(i * 15 + 228, 190); g.lineTo(i * 15, 418); g.stroke(); }
  g.fillStyle = '#17142c'; for (const x of [70, 300, 530]) g.fillRect(x - 4, 180, 8, 240); g.fillRect(0, 184, W, 6);
  // court
  g.fillStyle = lin(g, 0, 500, 0, H, [[0, '#2a1650'], [0.4, '#1a1038'], [1, '#080514']]); g.fillRect(0, 500, W, H - 500);
  g.fillStyle = rad(g, 80, 600, 380, [[0, 'rgba(255,40,190,.85)'], [0.5, 'rgba(255,40,190,.28)'], [1, 'rgba(255,40,190,0)']]); g.fillRect(0, 500, W, 340); g.fillStyle = rad(g, 545, 590, 380, [[0, 'rgba(30,200,255,.85)'], [0.5, 'rgba(30,190,255,.26)'], [1, 'rgba(30,190,255,0)']]); g.fillRect(0, 500, W, 340);
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; g.beginPath(); g.ellipse(300, 640, 230, 62, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-20, 640); g.lineTo(620, 640); g.stroke();
  // floodlights and their beams
  for (const [x, c, tx] of [[70, [255, 60, 200], 190], [530, [50, 210, 255], 410]]) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lin(g, x, 170, tx, 640, [[0, rgb(c, 0.55)], [0.5, rgb(c, 0.16)], [1, rgb(c, 0)]]); poly(g, [[x - 20, 168], [x + 20, 168], [tx + 170, 680], [tx - 170, 680]]); g.fill(); g.restore(); g.fillStyle = '#0c0a1a'; g.fillRect(x - 34, 146, 68, 30); for (let i = 0; i < 3; i++) { g.fillStyle = '#fff'; g.fillRect(x - 29 + i * 20, 151, 17, 20); } glow(g, x, 162, 170, c, 1); }
  // the volley: hips turned, standing on one toe, everything behind the ball
  const px = 268, py = 0; g.save(); g.translate(px, py);
  g.fillStyle = 'rgba(4,2,14,.6)'; g.beginPath(); g.ellipse(18, 700, 120, 20, 0, 0, TAU); g.fill();
  const skin = '#8a5236', skinL = '#c47f55', kit = '#f03048', kitD = '#9a1433', sh = '#f6f2ff', shD = '#a7a0cc', M = '#ff5ad0', C = '#58e0ff';
  const figure = (off, col) => {
    const k = (c) => col || c; g.save(); g.translate(off[0], off[1]);
    limb(g, [[-58, 330, 17], [-122, 366, 13], [-166, 324, 9.5]], k(skin)); limb(g, [[-166, 324, 9.5], [-184, 308, 8]], k(skinL));           // far arm, back for balance
    limb(g, [[-14, 492, 30], [-34, 590, 21], [-26, 676, 13]], k(skin)); limb(g, [[-31, 622, 16], [-26, 672, 14]], k(kit)); limb(g, [[-30, 690, 13], [10, 700, 8]], k('#fff'));                // standing leg
    poly(g, [[-70, 322], [22, 296], [44, 340], [40, 470], [-44, 486], [-62, 430]], k(kit)); if (!col) { poly(g, [[-70, 322], [-40, 314], [-22, 482], [-44, 486], [-62, 430]], kitD); g.fillStyle = '#fff'; g.font = `$64px ${COND}`.replace('$', ''); g.save(); g.transform(1, -0.16, 0.02, 1, -18, 420); g.fillText('9', 0, 0); g.restore(); }
    poly(g, [[-50, 466], [42, 452], [78, 510], [30, 548], [-48, 542]], k(sh)); if (!col) poly(g, [[-50, 466], [-26, 462], [-22, 545], [-48, 542]], shD);
    limb(g, [[36, 490, 29], [142, 470, 21], [206, 414, 13]], k(skinL)); limb(g, [[166, 448, 17], [204, 416, 13.5]], k(kit)); limb(g, [[210, 406, 13], [236, 378, 8]], k('#fff'));     // the kicking leg
    limb(g, [[18, 318, 17], [76, 356, 13], [120, 322, 9.5]], k(skinL)); limb(g, [[120, 322, 9.5], [134, 304, 8]], k(skinL));
    limb(g, [[-22, 306, 13], [-10, 284, 13]], k(skin)); g.fillStyle = k(skinL); g.beginPath(); g.ellipse(-4, 254, 25, 30, 0.2, 0, TAU); g.fill(); g.fillStyle = k('#1a0f18'); g.beginPath(); g.ellipse(-12, 240, 29, 24, -0.2, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-24, 256, 15, 21, 0, 0, TAU); g.fill();
    g.restore();
  };
  g.globalAlpha = 0.9; figure([-6, -2], M); figure([6, -3], C); g.globalAlpha = 1; figure([0, 0]); g.restore();
  // ball and its smear of light
  const bx = 516, by = 330; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const t = i / 26; g.fillStyle = `rgba(255,${210 - t * 120},${120 + t * 100},${0.13 * (1 - t)})`; g.beginPath(); g.arc(bx - t * 92, by + t * 62, 36 * (1 - t * 0.55), 0, TAU); g.fill(); } g.restore();
  glow(g, bx, by, 130, [255, 240, 220], 0.75); g.fillStyle = rad(g, bx - 10, by - 12, 48, [[0, '#ffffff'], [0.7, '#dfe3f5'], [1, '#8f93bd']]); g.beginPath(); g.arc(bx, by, 36, 0, TAU); g.fill(); g.save(); g.beginPath(); g.arc(bx, by, 36, 0, TAU); g.clip(); g.fillStyle = '#1b1836'; const pent = (x, y, r, a) => poly(g, Array.from({ length: 5 }, (_, i) => [x + Math.cos(a + (i * TAU) / 5) * r, y + Math.sin(a + (i * TAU) / 5) * r]), '#1b1836'); pent(bx + 2, by + 1, 13, 0.3); for (let i = 0; i < 5; i++) { const a = 0.3 + (i * TAU) / 5; pent(bx + 2 + Math.cos(a) * 34, by + 1 + Math.sin(a) * 34, 12, a); g.strokeStyle = '#8a8db4'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 2 + Math.cos(a) * 13, by + 1 + Math.sin(a) * 13); g.lineTo(bx + 2 + Math.cos(a) * 23, by + 1 + Math.sin(a) * 23); g.stroke(); } g.restore();
  // rain
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 240; i++) { const x = rnd() * (W + 80) - 40, y = rnd() * H, l = 14 + rnd() * 34, c = x < 300 ? '255,170,235' : '170,235,255'; g.strokeStyle = `rgba(${c},${0.10 + rnd() * 0.30})`; g.lineWidth = 1 + rnd() * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.16, y + l); g.stroke(); } for (let i = 0; i < 70; i++) { const x = rnd() * W, y = 560 + rnd() * 190; g.strokeStyle = 'rgba(220,220,255,.28)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 4 + rnd() * 7, 1.6 + rnd() * 2, 0, 0, TAU); g.stroke(); } g.restore();
  g.fillStyle = lin(g, 0, 640, 0, H, [[0, 'rgba(8,4,22,0)'], [0.62, 'rgba(8,4,22,.82)'], [1, 'rgba(8,4,22,.95)']]); g.fillRect(0, 640, W, 200);
  letter(g, 'BANQUITAS', { x: 34, y: 792, width: 520, size: 132, font: `$px ${COND}`, slant: -0.18 }, (t) => { g.fillStyle = '#ff2f4a'; g.fillText(t, 8, 7); g.fillStyle = '#ffffff'; g.fillText(t, 0, 0); });
  grain(g, rnd, 12);
}

// ------------------------------------------------------------------ MARROW SPRING: bones, a pogo stick, and a long way down
function marrow(g, rnd) {
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, '#2a2148'], [0.42, '#6b4a72'], [0.72, '#8d6480'], [1, '#2a1a30']]); g.fillRect(0, 0, W, H);
  glow(g, 408, 190, 420, [255, 214, 200], 0.5);
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const a = 1.75 + i * 0.13 + rnd() * 0.05; g.fillStyle = lin(g, 408, 190, 408 + Math.cos(a) * 640, 190 + Math.sin(a) * 640, [[0, 'rgba(255,220,205,.17)'], [1, 'rgba(255,220,205,0)']]); poly(g, [[408, 190], [408 + Math.cos(a) * 760, 190 + Math.sin(a) * 760], [408 + Math.cos(a + 0.055) * 760, 190 + Math.sin(a + 0.055) * 760]]); g.fill(); } g.restore();
  g.fillStyle = '#fff1e2'; g.beginPath(); g.arc(408, 190, 76, 0, TAU); g.fill(); g.fillStyle = 'rgba(206,164,160,.35)'; for (const [x, y, r] of [[382, 170, 16], [430, 214, 21], [424, 158, 9], [388, 222, 8]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  // layer on layer of cavern, each a little darker
  for (let L = 0; L < 5; L++) {
    const t = L / 4, c = mixc([126, 88, 124], [16, 9, 24], Math.pow(t, 0.8)), k = 70 + L * 34;
    g.fillStyle = rgb(c); g.beginPath(); g.moveTo(-10, -10); for (let y = 0; y <= H; y += 12) g.lineTo(Math.max(0, 128 - L * 30) + Math.sin(y * 0.013 + L * 2.1) * 26 + Math.sin(y * 0.041 + L) * 12 + (y / H) * -20, y); g.lineTo(-10, H); g.fill();
    g.beginPath(); g.moveTo(W + 10, -10); for (let y = 0; y <= H; y += 12) g.lineTo(W - Math.max(0, 100 - L * 25) + Math.sin(y * 0.012 + L * 1.3 + 2) * 24 + Math.sin(y * 0.037 + L) * 11, y); g.lineTo(W + 10, H); g.fill();
    if (L < 4) for (let i = 0; i < 4; i++) { const x = 60 + rnd() * 480, w = 12 + rnd() * 24 + L * 5, top = 420 + rnd() * 170 + L * 34; g.fillStyle = lin(g, x, 0, x + w, 0, [[0, rgb(mixc(c, [255, 215, 200], 0.24))], [0.3, rgb(c)], [1, rgb(mixc(c, [0, 0, 0], 0.3))]]); g.beginPath(); g.moveTo(x, H); g.lineTo(x, top + rnd() * 18); g.lineTo(x + w * 0.35, top - 10 - rnd() * 16); g.lineTo(x + w * 0.6, top + 6); g.lineTo(x + w, top - rnd() * 12); g.lineTo(x + w, H); g.fill(); }
    if (L === 2) { g.strokeStyle = rgb(c); g.lineWidth = 30; g.beginPath(); g.arc(300, 640, 200, Math.PI * 1.04, Math.PI * 1.96); g.stroke(); }
    g.fillStyle = `rgba(190,130,150,${0.10 * (1 - t)})`; g.fillRect(0, 380 + k, W, H);
  }
  // islands
  const island = (x, y, w, moss) => { g.fillStyle = '#e2cdbd'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.72, y + w * 0.34); g.lineTo(x + w * 0.2, y + w * 0.62); g.lineTo(x - w * 0.34, y + w * 0.44); g.lineTo(x - w * 0.8, y + w * 0.24); g.closePath(); g.fillStyle = lin(g, x, y, x, y + w * 0.6, [[0, '#a58b93'], [0.35, '#5d4660'], [1, '#2b1d36']]); g.fill(); g.fillStyle = '#efdccb'; g.fillRect(x - w, y - 4, w * 2, 7); if (moss) for (let i = 0; i < w / 3; i++) { const gx = x - w + rnd() * w * 2, hh = 6 + rnd() * 15; g.strokeStyle = pick(rnd, ['#74e0c8', '#4fb8a8', '#a4f2dc']); g.lineWidth = 2; g.beginPath(); g.moveTo(gx, y - 3); g.quadraticCurveTo(gx + 2, y - hh * 0.6, gx + (rnd() - 0.5) * 9, y - 3 - hh); g.stroke(); } };
  island(120, 596, 82, true); glow(g, 120, 584, 110, [100, 230, 205], 0.35); island(494, 470, 58, false); island(470, 690, 96, true); glow(g, 470, 680, 120, [100, 230, 205], 0.3); island(92, 330, 44, false);
  // the echo: where you were a moment ago, turned to crystal
  g.save(); g.translate(182, 512); g.rotate(0.5); g.globalAlpha = 0.65; skeleton(g, '#8feaff', '#3aa8d8', true); g.restore(); glow(g, 190, 500, 150, [90, 210, 255], 0.35);
  g.setLineDash([3, 13]); g.lineCap = 'round'; g.strokeStyle = 'rgba(230,245,255,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(196, 470); g.quadraticCurveTo(236, 330, 300, 316); g.stroke(); g.setLineDash([]);
  g.save(); g.translate(322, 356); g.rotate(-0.24); g.scale(1.42, 1.42); g.shadowColor = 'rgba(20,8,30,.6)'; g.shadowBlur = 16; g.shadowOffsetX = -7; g.shadowOffsetY = 9; skeleton(g, '#fff6e4', '#c8a88e'); g.restore();
  g.fillStyle = 'rgba(255,238,220,.75)'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.15 + rnd() * 0.6; g.beginPath(); g.arc(rnd() * W, rnd() * 640, 0.7 + rnd() * 1.7, 0, TAU); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = lin(g, 0, 590, 0, H, [[0, 'rgba(18,9,28,0)'], [0.55, 'rgba(18,9,28,.86)'], [1, 'rgba(18,9,28,.97)']]); g.fillRect(0, 590, W, 250);
  letter(g, 'MARROW', { x: 52, y: 748, width: 496, size: 92, font: `$px ${SERIF}`, track: 14 }, (t) => { g.fillStyle = '#f7ecdc'; g.fillText(t, 0, 0); });
  g.font = `italic 50px ${SERIF}`; if ('letterSpacing' in g) g.letterSpacing = '9px'; g.textAlign = 'center'; g.fillStyle = '#f2c777'; g.fillText('Spring', W / 2 + 4, 802); g.textAlign = 'left'; if ('letterSpacing' in g) g.letterSpacing = '0px';
  grain(g, rnd, 9);
}
function skeleton(g, bone, shade, ghost) { // on a pogo stick, knees up, jaw open. Origin at the hips
  const B = (pts, w) => { g.lineCap = 'round'; g.lineJoin = 'round'; for (const [c, k, o] of ghost ? [[bone, 1, 0]] : [[shade, 1.25, 1.2], [bone, 0.86, 0]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + o, y + o) : g.moveTo(x + o, y + o))); g.stroke(); g.fillStyle = c; for (const [x, y] of pts) { g.beginPath(); g.arc(x + o, y + o, w * k * 0.74, 0, TAU); g.fill(); } } };
  g.lineCap = 'round'; g.strokeStyle = ghost ? shade : '#3a2a38'; g.lineWidth = 7; g.beginPath(); g.moveTo(8, -58); g.lineTo(8, 104); g.stroke(); g.strokeStyle = ghost ? bone : '#c98f4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, -58); g.lineTo(8, 104); g.stroke(); // stick
  g.strokeStyle = ghost ? bone : '#e2a85c'; g.lineWidth = 5; g.beginPath(); g.moveTo(-14, -58); g.lineTo(30, -58); g.moveTo(-14, 62); g.lineTo(30, 62); g.stroke();
  g.strokeStyle = ghost ? bone : '#f0cf90'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 28; i++) { const y = 66 + i * 1.3, x = 8 + Math.sin(i * 1.55) * 9; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); // spring
  B([[-6, 0], [30, 22], [20, 58]], 6); B([[-8, 0], [-30, 26], [-4, 58]], 6);          // legs
  B([[-7, 2], [-10, -22], [-14, -46], [-13, -64]], 4.6);                                // spine
  g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const y = -58 + i * 9, w = 19 - Math.abs(i - 1) * 3; for (const [c, lw, o] of ghost ? [[bone, 3, 0]] : [[shade, 4.4, 1], [bone, 3, 0]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.ellipse(-12 + o, y + o, w, 6.4, -0.1, 0.15, Math.PI - 0.15); g.stroke(); } }
  B([[-13, -62], [14, -46], [24, -58]], 4.6); B([[-13, -62], [-34, -40], [-13, -57]], 4.6); // arms to the bar
  g.save(); g.translate(-10, -88); g.rotate(0.16); // skull
  if (!ghost) { g.fillStyle = shade; g.beginPath(); g.ellipse(1.5, 1.5, 21, 20, 0, 0, TAU); g.fill(); } g.fillStyle = bone; g.beginPath(); g.ellipse(0, 0, 20, 19, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-9, 10); g.lineTo(13, 10); g.lineTo(11, 21); g.lineTo(-6, 21); g.fill();
  g.save(); g.translate(3, 27); g.rotate(0.24); g.beginPath(); g.moveTo(-10, -2); g.lineTo(11, -2); g.lineTo(8, 7); g.lineTo(-6, 7); g.closePath(); g.fill(); g.restore();
  const dark = ghost ? '#1f6c94' : '#2a1628'; g.fillStyle = dark; g.beginPath(); g.ellipse(-3, 1, 5.4, 6.4, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(11, 1, 4.8, 6.2, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(4, 8); g.lineTo(7, 13); g.lineTo(2, 13); g.fill(); g.strokeStyle = dark; g.lineWidth = 1.2; for (let i = -2; i <= 3; i++) { g.beginPath(); g.moveTo(i * 3.2 + 2, 16.5); g.lineTo(i * 3.2 + 2, 21); g.stroke(); }
  g.restore();
}

// ------------------------------------------------------------------ SILO 5: a frame from the game itself, the moment the Jaw has you
const siloShot = await new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); setTimeout(() => done(null), 2500); i.src = new URL('./games/silo5-descent/cover.png', import.meta.url).href; });
function silo5(g, rnd) {
  if (!siloShot) return silo5Print(g, rnd);
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(siloShot, 0, 0, W, H); g.restore();
  // the title stands on solid ink, and the ink runs up into the picture in the same dots the game is printed with
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], d = 2; g.fillStyle = '#060603'; g.fillRect(0, 654, W, H - 654);
  for (let y = 560; y < 654; y += d) for (let x = 0; x < W; x += d) if ((B[(x / d & 3) + (y / d & 3) * 4] + 0.5) / 16 < ((y - 560) / 94) ** 1.5) g.fillRect(x, y, d, d);
  const F = `400 $px "Didot", "Bodoni 72", "Baskerville", "Big Caslon", Georgia, "Times New Roman", serif`;
  g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = F.replace('$', 220); const a = g.measureText('Silo').width, b = g.measureText('5').width, gap = 44, k = Math.min(1.1, 520 / (a + b + gap)); g.translate((W - (a + b + gap) * k) / 2, 802); g.scale(k, k);
  g.fillStyle = '#caffef'; g.fillText('Silo', 0, 0); g.fillStyle = '#ff1008'; g.fillText('5', a + gap, 0); g.restore();
}
/** The first game's cover, painted in grey and printed with two inks and one red. Used if the picture cannot be read. */
function silo5Print(g, rnd) {
  const S = 2, w = W / S, h = H / S, c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }), r = canvas(w, h), q = r.getContext('2d', { willReadFrequently: true });
  const G = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h); q.fillStyle = '#000'; q.fillRect(0, 0, w, h);
  const mx = 62, my = 118; x.fillStyle = lin(x, 0, 0, 0, 260, [[0, G(12)], [1, G(46)]]); x.fillRect(0, 0, w, 262);
  x.fillStyle = rad(x, mx, my, 190, [[0, G(210)], [0.1, G(150)], [0.4, G(96)], [1, G(24, 0)]]); x.fillRect(0, 0, w, 262); x.fillStyle = rad(x, 215, 190, 150, [[0, G(120, 0.75)], [1, G(60, 0)]]); x.fillRect(0, 0, w, 262);
  for (let i = 0; i < 46; i++) { const cx = rnd() * w, cy = 60 + rnd() * 170; x.fillStyle = rad(x, cx, cy, 40 + rnd() * 40, [[0, G(rnd() < 0.5 ? 0 : 120, 0.18)], [1, G(0, 0)]]); x.fillRect(0, 0, w, 262); }
  x.fillStyle = '#fff'; x.beginPath(); x.arc(mx, my, 19, 0, TAU); x.fill();
  // the elevator: a row of concrete cylinders, a headhouse, a conveyor gallery
  const wl = 268; for (let i = 0; i < 7; i++) { const sx = 112 + i * 25; x.fillStyle = lin(x, sx, 0, sx + 25, 0, [[0, G(206)], [0.16, G(150)], [0.5, G(44)], [0.78, G(10)], [1, G(2)]]); x.fillRect(sx, 172, 25, wl - 172); x.fillStyle = G(0, 0.5); x.fillRect(sx + 24, 172, 1, wl - 172); }
  x.fillStyle = G(8); x.fillRect(108, 160, 184, 13); x.fillStyle = lin(x, 196, 0, 262, 0, [[0, G(170)], [0.14, G(70)], [0.4, G(14)], [1, G(4)]]); x.fillRect(196, 104, 66, 58); x.fillStyle = G(4); x.fillRect(206, 92, 40, 13);
  for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 5; xx++) { x.fillStyle = (xx + yy * 3) % 7 ? G(2) : G(200); x.fillRect(202 + xx * 12, 111 + yy * 12, 5, 7); }
  x.strokeStyle = G(120); x.lineWidth = 1.4; x.beginPath(); x.moveTo(20, 252); x.lineTo(112, 176); x.moveTo(26, 262); x.lineTo(116, 188); x.stroke(); for (let i = 0; i < 9; i++) { const t = i / 9; x.beginPath(); x.moveTo(20 + t * 92, 252 - t * 76); x.lineTo(30 + t * 92, 254 - t * 75); x.stroke(); } x.fillStyle = G(3); x.fillRect(0, 246, 60, 24);
  // the red sign on the roof: unlit letters you can no longer read
  q.fillStyle = rad(q, 158, 143, 74, [[0, G(150)], [0.45, G(50)], [1, G(0, 0)]]); q.fillRect(0, 0, w, wl); const bits = [[122, 9], [134, 7], [144, 10], [157, 6], [166, 11], [180, 8], [132, 12, 1], [150, 8, 1], [162, 11, 1], [176, 7, 1]]; for (const [bx, bw, row] of bits) { q.fillStyle = '#fff'; q.fillRect(bx, row ? 145 : 129, bw, 12); q.fillStyle = '#000'; q.fillRect(bx + 2, (row ? 145 : 129) + 3 + (bx % 3) * 2, Math.max(1, bw - 4), 3); x.fillStyle = '#000'; x.fillRect(bx, row ? 145 : 129, bw, 12); } x.strokeStyle = G(70); x.lineWidth = 1; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(124 + i * 12, 160); x.lineTo(124 + i * 12, 126); x.stroke(); }
  // canal: both lights run down it
  for (let y = wl; y < h; y++) { const t = (y - wl) / (h - wl), ww = 10 + t * 46; for (let k = 0; k < 7; k++) { const j = (rnd() - 0.5) * 2, a = Math.pow(1 - Math.abs(j), 1.6) * (1 - t * 0.55); if (rnd() < 0.72) { x.fillStyle = G(230, a * 0.85); x.fillRect(mx + j * ww, y, 2 + rnd() * 9, 1); } if (rnd() < 0.7) { q.fillStyle = G(255, a * 0.85); q.fillRect(160 + j * ww * 1.2, y, 2 + rnd() * 10, 1); } } }
  // you, on the quay, with the only light you own
  x.fillStyle = '#000'; q.fillStyle = '#000'; const quay = [[0, 372], [126, 356], [300, 376], [300, 420], [0, 420]]; poly(x, quay, '#000'); poly(q, quay, '#000');
  for (const t of [x, q]) { t.save(); t.translate(150, 372); t.scale(1.62, 1.62); t.translate(-160, -372); }
  x.fillStyle = lin(x, 178, 306, 262, 290, [[0, G(255, 0.95)], [0.5, G(190, 0.5)], [1, G(120, 0)]]); poly(x, [[179, 305], [262, 272], [262, 322]]); x.fill();
  const man = (t, c, o) => { limb(t, [[158 + o, 330, 7.5], [155 + o, 348, 5.5], [153 + o, 368, 4]], c); limb(t, [[164 + o, 330, 7], [169 + o, 349, 5.5], [170 + o, 369, 4]], c); poly(t, [[149 + o, 338], [172 + o, 338], [170 + o, 300], [165 + o, 295], [155 + o, 295], [150 + o, 301]], c); limb(t, [[165 + o, 301, 4.6], [171 + o, 310, 3.6], [179 + o, 306, 3]], c); t.beginPath(); t.ellipse(160.5 + o, 287, 6, 7.4, 0, 0, TAU); t.fill(); poly(t, [[150 + o, 300], [152 + o, 286], [160 + o, 278], [168 + o, 285], [169 + o, 299]], c); };
  man(x, '#fff', -1.3); man(x, '#000', 0.3); man(q, '#000', -1); man(q, '#000', 0.3); x.restore(); q.restore();
  x.strokeStyle = G(200); x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 372); x.lineTo(126, 356); x.lineTo(300, 376); x.stroke();
  // print: a 4×4 ordered screen, one ink over the paper, red wherever the sign is stronger than the moon
  const A = x.getImageData(0, 0, w, h).data, R = q.getImageData(0, 0, w, h).data, bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], out = g.createImageData(W, H), d = out.data;
  const rain = new Uint8Array(w * h); for (let i = 0; i < 230; i++) { let rx = rnd() * w, ry = rnd() * h * 0.92; const l = 4 + rnd() * 13, red = rnd() < 0.24 ? 2 : 1; for (let k = 0; k < l; k++) { const p = (ry | 0) * w + (rx | 0); if (p >= 0 && p < rain.length && rx < w) rain[p] = red; ry += 1; rx -= 0.22; } }
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    const i = y * w + xx, th = (bayer[(y % 4) * 4 + (xx % 4)] + 0.5) / 16, l = Math.pow(A[i * 4] / 255, 0.92), e = Math.pow(R[i * 4] / 255, 0.95), v = rain[i];
    const col = v === 2 || e > th ? [226, 28, 30] : v === 1 || l > th ? [230, 255, 248] : [11, 12, 9];
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) { const o = ((y * S + sy) * W + xx * S + sx) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; }
  }
  g.putImageData(out, 0, 0);
  g.fillStyle = '#0b0c09'; g.fillRect(0, 724, W, 116); poly(g, [[0, 728], [110, 716], [250, 724], [420, 714], [600, 726], [600, 740], [0, 740]], '#0b0c09');
  g.fillStyle = '#e6fff8'; const big = (t, px, sz, it) => { g.font = `${it ? 'italic ' : ''}${sz}px ${FINE}`; g.fillText(t, px, 800); return g.measureText(t).width; };
  let px = 122; for (const [t, sz, gap, it] of [['S', 104, 12], ['I', 78, 12], ['L', 78, 10], ['O', 78, 40], ['5', 106, 0, true]]) px += big(t, px, sz, it) + gap;
  g.fillRect(60, 40, 210, 2); g.fillRect(330, 40, 210, 2); poly(g, [[300, 31], [310, 41], [300, 51], [290, 41]], '#e2201e');
}

// ------------------------------------------------------------------ HEARTHMOOR: the village at the end of the afternoon
function hearthmoor(g, rnd) {
  g.fillStyle = lin(g, 0, 0, 0, 420, [[0, '#6fa3b8'], [0.5, '#c9cfae'], [1, '#f4d79a']]); g.fillRect(0, 0, W, H); glow(g, 430, 214, 360, [255, 226, 150], 0.75); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(430, 214, 30, 0, TAU); g.fill();
  for (const [cx, cy, s] of [[120, 96, 1], [330, 60, 0.7], [520, 118, 0.8]]) for (let i = 0; i < 6; i++) { const a = [[-46, 8], [-20, -8], [8, -13], [34, -2], [54, 8], [6, 9]][i]; poly(g, Array.from({ length: 7 }, (_, k) => [cx + (a[0] + Math.cos((k / 7) * TAU + i) * 25) * s, cy + (a[1] + Math.sin((k / 7) * TAU + i) * 12) * s]), i % 2 ? '#e9e3cb' : '#f7efd8'); }
  // flat-shaded land: a grid of triangles lit from the right, hazier with distance
  const sun = [0.72, 0.55, 0.42], land = (y0, y1, rows, amp, near, far, haze) => {
    const cols = 18, hgt = [], Z = (r) => r / rows;
    for (let r = 0; r <= rows; r++) { hgt.push([]); for (let c = 0; c <= cols; c++) hgt[r].push((Math.sin(c * 0.75 + r * 0.4 + y0) + Math.sin(c * 0.31 + y0 * 2)) * amp * (1 - Z(r) * 0.55) + (rnd() - 0.5) * amp * 0.7); }
    const V = (r, c) => { const z = Z(r); return [((c + (r % 2) * 0.5) / cols) * 760 - 90, mix(y0, y1, Math.pow(z, 1.35)) - hgt[r][c]]; };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (const t of [[[r, c], [r, c + 1], [r + 1, c]], [[r, c + 1], [r + 1, c + 1], [r + 1, c]]]) {
      const p = t.map(([a, b]) => V(a, b)), hh = t.map(([a, b]) => hgt[a][b]), l = clamp(0.72 + (hh[1] - hh[0]) * -0.028 * sun[0] + (hh[2] - hh[0]) * 0.02 + (rnd() - 0.5) * 0.12, 0.45, 1.15), base = mixc(far, near, Z(r)); poly(g, p, rgb(mixc([base[0] * l * 1.04, base[1] * l, base[2] * l * 0.9], [232, 214, 166], haze * (1 - Z(r) * 0.6))));
    }
  };
  land(316, 420, 5, 26, [122, 150, 98], [150, 168, 122], 0.62);
  const pine = (x, y, s, k = 0) => { poly(g, [[x - 3 * s, y], [x + 3 * s, y], [x + 3 * s, y - 13 * s], [x - 3 * s, y - 13 * s]], '#4b3423'); for (let i = 0; i < 3; i++) { const w = (21 - i * 5) * s, yy = y - (9 + i * 15) * s, a = mixc([42, 74, 44], [214, 206, 156], k), b = mixc([82, 118, 58], [226, 214, 160], k); poly(g, [[x - w, yy], [x, yy - 25 * s], [x, yy + 4 * s]], rgb(a)); poly(g, [[x + w, yy], [x, yy - 25 * s], [x, yy + 4 * s]], rgb(b)); } };
  for (let i = 0; i < 34; i++) pine(rnd() * W, 352 + rnd() * 36, 0.55 + rnd() * 0.35, 0.42);
  land(386, 860, 11, 16, [92, 132, 58], [128, 156, 88], 0.2);
  // path, pond
  poly(g, [[300, 418], [326, 418], [372, 520], [470, 660], [560, 840], [130, 840], [246, 640], [286, 520]], '#a3814f'); poly(g, [[300, 418], [310, 418], [330, 520], [330, 660], [240, 840], [130, 840], [246, 640], [286, 520]], '#8a6a40'); for (let i = 0; i < 90; i++) { const t = Math.pow(rnd(), 0.6), y = 440 + t * 380, w = 16 + t * 160, x = 316 + (rnd() - 0.5) * w + t * 18; g.fillStyle = rnd() < 0.5 ? 'rgba(205,172,120,.5)' : 'rgba(92,66,38,.4)'; g.beginPath(); g.ellipse(x, y, 2 + t * 8, 1 + t * 3, 0, 0, TAU); g.fill(); }
  // houses: a gable end in shade, a long side in the sun
  const house = (x, y, s, roof, lit = 1) => {
    const w = 58 * s, d = 88 * s, hh = 44 * s, rh = 42 * s, dx = 0.92, dy = 0.24; const A = [x, y], B2 = [x + w, y + 12 * s], C2 = [x + w + d * dx, y + 12 * s - d * dy], up = (p, k) => [p[0], p[1] - k];
    g.fillStyle = 'rgba(38,46,24,.42)'; poly(g, [A, [x - 58 * s, y + 6 * s], [x - 34 * s, y + 26 * s], B2]); g.fill();
    poly(g, [A, B2, up(B2, hh), [x + w / 2, y + 6 * s - hh - rh], up(A, hh)], '#a08a6c'); poly(g, [B2, C2, up(C2, hh), up(B2, hh)], lit ? '#f1e2bd' : '#cdbd99');
    g.strokeStyle = '#5a3b22'; g.lineWidth = 4 * s; const ln = (...p) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); }; ln(A, up(A, hh)); ln(B2, up(B2, hh)); ln(C2, up(C2, hh)); ln(up(A, hh), up(B2, hh), up(C2, hh)); ln(A, up(B2, hh)); ln([x + w + d * dx * 0.5, y + 12 * s - d * dy * 0.5], [x + w + d * dx * 0.5, y + 12 * s - d * dy * 0.5 - hh]);
    const wx = x + w + d * dx * 0.2, wy = y + 12 * s - d * dy * 0.2; g.fillStyle = '#ffcf6a'; poly(g, [[wx, wy - 14 * s], [wx + 17 * s, wy - 18.5 * s], [wx + 17 * s, wy - 33 * s], [wx, wy - 29 * s]]); g.fill(); glow(g, wx + 8 * s, wy - 23 * s, 34 * s, [255, 190, 90], 0.45);
    const r0 = [x + w / 2, y + 6 * s - hh - rh - 5 * s], r1 = [r0[0] + d * dx, r0[1] - d * dy], eL = [x - 7 * s, y - hh + 7 * s], eR = [x + w + 8 * s, y + 12 * s - hh + 9 * s], eR2 = [eR[0] + d * dx, eR[1] - d * dy]; poly(g, [r0, r1, eR2, eR], rgb(roof)); poly(g, [r0, eR, [eR[0] - 4 * s, eR[1] + 5 * s], [r0[0], r0[1] + 11 * s], [eL[0] + 4 * s, eL[1] + 5 * s], eL], rgb(mixc(roof, [30, 16, 8], 0.5)));
    for (let i = 1; i < 4; i++) { const t = i / 4; g.strokeStyle = rgb(mixc(roof, [20, 10, 4], 0.35), 0.6); g.lineWidth = 1.6 * s; ln([mix(r0[0], eR[0], t), mix(r0[1], eR[1], t)], [mix(r1[0], eR2[0], t), mix(r1[1], eR2[1], t)]); }
    const kx = r0[0] + d * dx * 0.7, ky = r0[1] - d * dy * 0.7; g.fillStyle = '#8c8378'; g.fillRect(kx, ky - 22 * s, 13 * s, 32 * s); g.fillStyle = '#5d564e'; g.fillRect(kx, ky - 22 * s, 5 * s, 32 * s); for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(250,240,220,${0.26 - i * 0.032})`; g.beginPath(); g.arc(kx + 6 * s + Math.sin(i * 0.9) * 6 * s + i * 3 * s, ky - 30 * s - i * 14 * s, (5 + i * 3.2) * s, 0, TAU); g.fill(); }
  };
  // chapel on the rise
  g.save(); g.translate(150, 404); poly(g, [[-10, 0], [16, 5], [16, -58], [-10, -58]], '#8f897c'); poly(g, [[16, 5], [40, -2], [40, -62], [16, -58]], '#d8ceb4'); poly(g, [[-14, -57], [16, -52], [14, -134]], '#3c4758'); poly(g, [[16, -52], [44, -60], [14, -134]], '#6a7a92'); g.strokeStyle = '#e8c25a'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, -134); g.lineTo(14, -152); g.moveTo(8, -146); g.lineTo(20, -146); g.stroke(); g.fillStyle = '#ffcf6a'; g.fillRect(24, -40, 8, 16); g.restore();
  house(352, 436, 0.78, [170, 62, 46]); house(56, 474, 0.98, [204, 158, 62]); house(402, 540, 1.32, [66, 82, 120]);
  // well, lantern, trees and the hero of the story, seen from behind
  g.save(); g.translate(262, 520); g.fillStyle = 'rgba(38,46,24,.4)'; g.beginPath(); g.ellipse(-10, 15, 40, 11, 0, 0, TAU); g.fill(); poly(g, [[-22, 12], [22, 12], [22, -10], [-22, -10]], lin(g, -22, 0, 22, 0, [[0, '#6d675e'], [1, '#c2b9a6']])); g.fillStyle = '#2f3a44'; g.beginPath(); g.ellipse(0, -10, 22, 7, 0, 0, TAU); g.fill(); g.fillStyle = '#5a3b22'; g.fillRect(-20, -46, 4, 40); g.fillRect(16, -46, 4, 40); poly(g, [[-32, -42], [0, -68], [0, -46]], '#8a3a28'); poly(g, [[32, -42], [0, -68], [0, -46]], '#c4563c'); g.restore();
  pine(24, 560, 1.7); pine(574, 640, 2.2); pine(70, 690, 2.5);
  const round = (x, y, s) => { g.fillStyle = 'rgba(38,46,24,.4)'; g.beginPath(); g.ellipse(x - 16 * s, y + 2 * s, 30 * s, 8 * s, 0, 0, TAU); g.fill(); g.fillStyle = '#e8e0cc'; g.fillRect(x - 4 * s, y - 34 * s, 8 * s, 36 * s); g.fillStyle = '#4a4038'; for (let i = 0; i < 3; i++) g.fillRect(x - 4 * s + i, y - 28 * s + i * 10 * s, 5 * s, 2 * s); const pts = Array.from({ length: 8 }, (_, i) => [x + Math.cos((i / 8) * TAU) * 27 * s, y - 56 * s + Math.sin((i / 8) * TAU) * 29 * s]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, l = 0.72 + 0.4 * (Math.cos(a) * 0.7 - Math.sin(a) * 0.6); poly(g, [[x + 5 * s, y - 62 * s], pts[i], pts[(i + 1) % 8]], rgb([158 * l, 172 * l, 58 * l])); } };
  round(560, 742, 1.15); round(206, 452, 0.62); round(20, 446, 0.8);
  g.save(); g.translate(322, 704); g.scale(1.18, 1.18); g.fillStyle = 'rgba(38,30,16,.5)'; g.beginPath(); g.ellipse(-26, 4, 46, 9, 0.05, 0, TAU); g.fill();
  const q = (a, b, c2, d2, c) => poly(g, [[a, b], [a + c2, b], [a + c2, b + d2], [a, b + d2]], c); q(-17, -40, 14, 42, '#4a3a2c'); q(3, -40, 14, 42, '#5f4b38'); q(-19, -6, 17, 9, '#2c2018'); q(2, -6, 17, 9, '#3a2a1e');
  poly(g, [[-25, -92], [25, -92], [29, -26], [-28, -26]], '#2f5a86'); poly(g, [[6, -92], [25, -92], [29, -26], [10, -26]], '#4a80b4'); q(-27, -42, 55, 7, '#3a2618'); poly(g, [[-15, -86], [14, -86], [17, -48], [-17, -48]], '#7a5230'); poly(g, [[3, -86], [14, -86], [17, -48], [5, -48]], '#9c6d42'); q(-17, -70, 33, 4, '#50341e');
  poly(g, [[-25, -90], [-37, -84], [-41, -44], [-31, -42]], '#28496c'); poly(g, [[25, -90], [37, -86], [44, -60], [35, -52]], '#5a90c4'); q(-40, -45, 9, 9, '#c68e63'); q(36, -61, 9, 9, '#e0a878'); q(-13, -120, 26, 27, '#d09a6c'); poly(g, [[-16, -126], [16, -126], [17, -101], [-16, -98]], '#4e2f1a'); poly(g, [[4, -126], [16, -126], [17, -101], [6, -100]], '#6e4526');
  g.save(); g.translate(41, -58); g.rotate(0.42); g.fillStyle = '#6b4a28'; g.fillRect(-3, -66, 6, 80); poly(g, [[2, -66], [26, -76], [29, -46], [2, -50]], '#dfe4ea'); poly(g, [[2, -66], [26, -76], [27, -66], [2, -58]], '#ffffff'); g.restore(); g.restore();
  g.fillStyle = 'rgba(255,214,130,.10)'; g.fillRect(0, 0, W, H); g.fillStyle = lin(g, 0, 640, 0, H, [[0, 'rgba(30,20,8,0)'], [0.55, 'rgba(30,20,8,.72)'], [1, 'rgba(24,15,6,.92)']]); g.fillRect(0, 640, W, 200);
  letter(g, 'HEARTHMOOR', { x: 36, y: 790, width: 528, size: 84, font: `700 $px ${SERIF}`, track: 2 }, (t) => { g.lineJoin = 'round'; g.strokeStyle = '#2a1606'; g.lineWidth = 11; g.strokeText(t, 0, 2); g.fillStyle = lin(g, 0, -60, 0, 4, [[0, '#fff0b8'], [0.45, '#f3c65a'], [0.55, '#d8932c'], [1, '#f0c060']]); g.fillText(t, 0, 0); });
}

const PAINT = { killcam, deadshift, nightline, banquitas, marrow, silo5, hearthmoor, ...NEW };
// spine: two colours, lettering colour and face
const SPINE = {
  killcam: ['#123a86', '#071034', '#f7f8ff', `900 italic $px ${SANS}`], deadshift: ['#3a0d0a', '#0a0605', '#e9dfc6', `$px ${COND}`], nightline: ['#2a1a6a', '#060616', '#6fe0ff', `900 italic $px ${SANS}`],
  banquitas: ['#c01c6a', '#180a34', '#ffffff', `$px ${COND}`], marrow: ['#7a5478', '#1c1028', '#f7ecdc', `$px ${SERIF}`], silo5: ['#e80e07', '#b00a05', '#caffef', `$px "Didot", "Bodoni 72", "Baskerville", Georgia, serif`], hearthmoor: ['#8a6a34', '#33230f', '#ffe3a0', `700 $px ${SERIF}`],
};

export function paintCase(game) {
  const c = canvas(W + 68, H), g = c.getContext('2d', { willReadFrequently: false }), rnd = mulberry(hash(game.id));
  const front = canvas(W, H), f = front.getContext('2d', { willReadFrequently: true });
  if (PAINT[game.id]) PAINT[game.id](f, rnd); else if (game.paint) game.paint(f, rnd); else { f.fillStyle = lin(f, 0, 0, 0, H, [[0, '#2a3038'], [1, '#0c0f13']]); f.fillRect(0, 0, W, H); f.fillStyle = '#f1ece2'; f.textAlign = 'center'; f.font = `56px ${SERIF}`; f.fillText(game.title, W / 2, H / 2); }
  g.drawImage(front, 0, 0); g.fillStyle = '#000'; g.fillRect(W, 0, 4, H);
  const [a, b, ink, font] = NEWSPINE[game.id] || SPINE[game.id] || game.spine || ['#2a3038', '#0c0f13', '#f1ece2', `$px ${SERIF}`];
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, a], [1, b]]); g.fillRect(W + 4, 0, 64, H);
  g.save(); g.translate(W + 4 + 32, 44); g.rotate(Math.PI / 2); g.font = font.replace('$', 38); g.textBaseline = 'middle'; g.fillStyle = ink; const m = g.measureText(game.title).width; if (m > 600) g.scale(600 / m, 1); g.fillText(game.title, 0, 2); g.restore();
  g.save(); g.translate(W + 4 + 32, H - 52); g.strokeStyle = ink; g.globalAlpha = 0.8; g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, 0, 19, 15, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(0, 3, 10, 7, 0, 0, TAU); g.stroke(); g.restore(); // the band
  return c;
}
