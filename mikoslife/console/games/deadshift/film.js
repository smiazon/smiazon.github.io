// DEAD SHIFT — the film itself: a silent reel drawn frame by frame. It runs on the theater screen, and again
// (longer, with cards) when someone finally clocks out.

const TAU = Math.PI * 2;
const ink = '#0b0a08';
let seed = 1;
const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function sky(x, w, h, top, bottom) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom); x.fillStyle = g; x.fillRect(0, 0, w, h); }
function person(x, px, py, s, { hat = 0, lamp = 0, step = 0, coat = 1, arm = 0, head = 'round' } = {}) {
  x.fillStyle = ink;
  const l = Math.sin(step) * s * 0.12;
  x.fillRect(px - s * 0.09 + l, py - s * 0.42, s * 0.075, s * 0.42); x.fillRect(px + s * 0.015 - l, py - s * 0.42, s * 0.075, s * 0.42);
  x.beginPath(); x.moveTo(px - s * 0.13, py - s * 0.8); x.lineTo(px + s * 0.13, py - s * 0.8); x.lineTo(px + s * (0.1 + coat * 0.08), py - s * 0.32); x.lineTo(px - s * (0.1 + coat * 0.08), py - s * 0.32); x.fill();
  if (head === 'projector') {
    x.fillRect(px - s * 0.13, py - s * 1.02, s * 0.26, s * 0.18);
    for (const k of [-1, 1]) { x.beginPath(); x.arc(px + k * s * 0.1, py - s * 1.1, s * 0.1, 0, TAU); x.fill(); }
  } else { x.beginPath(); x.arc(px, py - s * 0.89, s * 0.085, 0, TAU); x.fill(); }
  if (hat) x.fillRect(px - s * 0.07, py - s * 1.03, s * 0.14, s * 0.08);
  x.save(); x.translate(px + s * 0.12, py - s * 0.76); x.rotate(-arm); x.fillRect(0, 0, s * 0.06, s * 0.36);
  if (lamp) { x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(s * 0.03, s * 0.42, s * 0.06, 0, TAU); x.fill(); }
  x.restore();
}
function building(x, w, h, lit = 0) { // the picture palace, seen from the street
  x.fillStyle = '#1a1813'; x.fillRect(w * 0.24, h * 0.2, w * 0.52, h * 0.66); x.fillRect(w * 0.44, h * 0.06, w * 0.12, h * 0.2);
  x.fillStyle = '#35322a'; for (let i = 0; i < 6; i++) x.fillRect(w * (0.28 + i * 0.077), h * 0.28, w * 0.03, h * 0.2);
  x.fillStyle = lit ? '#fff4d0' : '#5a5546'; x.fillRect(w * 0.3, h * 0.56, w * 0.4, h * 0.08);
  x.fillStyle = ink; x.font = `900 ${h * 0.075}px Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ORPHEUM', w * 0.5, h * 0.603);
  x.fillStyle = lit ? '#e8dcb4' : '#0f0e0b'; x.fillRect(w * 0.42, h * 0.68, w * 0.16, h * 0.18);
}

// each scene: (ctx, w, h, t 0..1, seconds)
export const SCENES = {
  leader(x, w, h, f, t) {
    sky(x, w, h, '#b8b1a0', '#8f8878');
    const n = 5 - Math.floor(t % 5), a = (t % 1) * TAU, cx = w / 2, cy = h / 2, R = h * 0.4;
    x.fillStyle = 'rgba(40,36,28,0.45)'; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, w, -Math.PI / 2, -Math.PI / 2 + a); x.fill();
    x.strokeStyle = ink; x.lineWidth = Math.max(1, h * 0.012); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.moveTo(cx, cy); x.arc(cx, cy, R * 0.86, 0, TAU); x.moveTo(0, cy); x.lineTo(w, cy); x.moveTo(cx, 0); x.lineTo(cx, h); x.stroke();
    x.fillStyle = ink; x.font = `900 ${h * 0.55}px Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, cx, cy + h * 0.02);
  },
  street(x, w, h, f, t) {
    sky(x, w, h, '#6e6858', '#c2b999'); building(x, w, h, 1);
    x.fillStyle = '#4e4a3e'; x.fillRect(0, h * 0.86, w, h * 0.14);
    for (let i = 0; i < 9; i++) person(x, ((i * 0.13 + t * 0.03 * (i % 2 ? 1 : -1)) % 1.1 + 1.1) % 1.1 * w, h * (0.92 + (i % 3) * 0.02), h * 0.3, { hat: i % 2, step: t * 5 + i });
  },
  stairs(x, w, h, f, t) { // down under the stage
    sky(x, w, h, '#2b2820', '#0d0c09');
    for (let i = 0; i < 9; i++) { const v = 150 - i * 15; x.fillStyle = `rgb(${v},${v * 0.95 | 0},${v * 0.8 | 0})`; const k = i / 9; x.fillRect(w * (0.18 + k * 0.2), h * (0.2 + k * 0.62), w * (0.64 - k * 0.4), h * 0.075); }
    for (let i = 0; i < 4; i++) { const k = ((t * 0.09 + i * 0.25) % 1); person(x, w * (0.5 + Math.sin(i * 2) * 0.05), h * (0.3 + k * 0.62), h * (0.34 - k * 0.1), { step: t * 5 + i, coat: 1 }); }
  },
  chair(x, w, h, f, t) { // the test: one seat, one light
    sky(x, w, h, '#15130e', '#2c281e');
    x.fillStyle = `rgba(240,230,200,${0.5 + 0.12 * Math.sin(t * 9)})`; x.beginPath(); x.moveTo(w * 0.94, h * 0.2); x.lineTo(w * 0.32, h * 0.18); x.lineTo(w * 0.32, h * 0.95); x.fill();
    person(x, w * 0.36, h * 0.93, h * 0.52, { coat: 0 }); x.fillStyle = ink; x.fillRect(w * 0.27, h * 0.48, w * 0.035, h * 0.45); x.fillRect(w * 0.27, h * 0.7, w * 0.1, h * 0.05);
    person(x, w * 0.86, h * 0.95, h * 0.66, { head: 'round', arm: 1.3 }); x.fillStyle = ink; x.fillRect(w * 0.9, h * 0.12, w * 0.08, h * 0.16);
  },
  crowd(x, w, h, f, t) { // the audience gets up
    sky(x, w, h, '#8e8774', '#3a362b');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const up = Math.max(0, Math.min(1, f * 2.4 - (i * 7 + j * 3) % 9 * 0.1)); x.save(); x.translate((i + 0.5 + (j % 2) * 0.5) * w / 9, h * (0.86 + j * 0.13)); x.rotate(Math.sin(t * 2 + i) * 0.1 * up); person(x, 0, 0, h * (0.26 + up * 0.22 + j * 0.05), { arm: up * 1.5 }); x.restore(); }
  },
  man(x, w, h, f, t) { // he turns to face you
    sky(x, w, h, '#a59d87', '#2a261c'); const s = h * (0.7 + f * 0.35);
    person(x, w * 0.5, h * 0.98 + f * h * 0.2, s, { head: 'projector' });
    const a = Math.max(0, (f - 0.55) * 2.2), y = h * 0.98 + f * h * 0.2 - s * 0.93; const g = x.createRadialGradient(w * 0.5, y, 0, w * 0.5, y, h * (0.1 + a * 1.4)); g.addColorStop(0, `rgba(255,250,225,${Math.min(1, 0.4 + a)})`); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  },
  dawn(x, w, h, f, t) { // the street again, empty, morning
    sky(x, w, h, '#d8cfae', '#fff6da'); const g = x.createRadialGradient(w * 0.78, h * 0.72, 0, w * 0.78, h * 0.72, h * 0.8); g.addColorStop(0, 'rgba(255,255,245,0.95)'); g.addColorStop(1, 'rgba(255,250,230,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    building(x, w, h, 0); x.fillStyle = '#8c8672'; x.fillRect(0, h * 0.86, w, h * 0.14);
    person(x, w * (0.52 + f * 0.5), h * 0.95, h * 0.32, { step: t * 4.5, coat: 0.4 });
  },
  dog(x, w, h, f, t) { // the flat, the giant, and you on their back
    sky(x, w, h, '#8a7f64', '#d8cba4'); x.fillStyle = '#efe6c6'; x.fillRect(w * 0.62, h * 0.12, w * 0.24, h * 0.42); x.fillStyle = ink; for (const k of [0.69, 0.78]) x.fillRect(w * k, h * 0.12, w * 0.012, h * 0.42); x.fillRect(w * 0.62, h * 0.32, w * 0.24, h * 0.018);
    x.fillStyle = '#4a4434'; x.fillRect(0, h * 0.86, w, h * 0.14); const X = w * (0.2 + f * 0.5), Y = h * (0.86 + Math.abs(Math.sin(t * 5)) * -0.02), s = h * 0.36; x.fillStyle = ink;
    x.beginPath(); x.ellipse(X, Y - s * 0.62, s * 0.52, s * 0.24, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(X + s * 0.56, Y - s * 0.94, s * 0.21, 0, TAU); x.fill(); x.beginPath(); x.ellipse(X + s * 0.76, Y - s * 0.88, s * 0.14, s * 0.09, 0.2, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(X + s * 0.4, Y - s * 1.06); x.lineTo(X + s * 0.42, Y - s * 1.36); x.lineTo(X + s * 0.6, Y - s * 1.12); x.fill(); x.lineWidth = s * 0.11; x.lineCap = 'round'; x.strokeStyle = ink;
    for (const [k, o] of [[-0.36, 0], [-0.24, 3.1], [0.26, 1.6], [0.38, 4.7]]) { x.beginPath(); x.moveTo(X + k * s, Y - s * 0.5); x.lineTo(X + k * s + Math.sin(t * 9 + o) * s * 0.18, Y); x.stroke(); } x.lineWidth = s * 0.07; x.beginPath(); x.moveTo(X - s * 0.48, Y - s * 0.7); x.quadraticCurveTo(X - s * 0.8, Y - s * 0.9, X - s * 0.72, Y - s * (1.15 + Math.sin(t * 12) * 0.06)); x.stroke();
    person(x, X, Y - s * 0.74, s * 0.34, { coat: 0.3 });
  },
  wheel(x, w, h, f, t) { // the fair, turning for nobody
    sky(x, w, h, '#a9a898', '#ebe6d2'); const cx = w * 0.56, cy = h * 0.46, R = h * 0.36, a = t * 0.12; x.strokeStyle = ink; x.lineWidth = h * 0.012; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.moveTo(cx + R * 0.62, cy); x.arc(cx, cy, R * 0.62, 0, TAU); x.moveTo(cx - R * 0.6, h * 0.9); x.lineTo(cx, cy); x.lineTo(cx + R * 0.6, h * 0.9); x.stroke();
    x.lineWidth = h * 0.006; x.fillStyle = ink; for (let i = 0; i < 12; i++) { const b = a + i / 12 * TAU, px = cx + Math.cos(b) * R, py = cy + Math.sin(b) * R; x.beginPath(); x.moveTo(cx, cy); x.lineTo(px, py); x.stroke(); x.beginPath(); x.arc(px, py + h * 0.035, h * 0.03, 0, Math.PI); x.fill(); x.fillRect(px - h * 0.03, py + h * 0.005, h * 0.06, h * 0.008); }
    x.fillStyle = '#8f8c7c'; x.fillRect(0, h * 0.88, w, h * 0.12); x.fillStyle = 'rgba(255,255,248,0.9)'; for (let i = 0; i < 46; i++) x.fillRect(((i * 0.137 + t * 0.012 * (1 + i % 3)) % 1) * w, ((i * 0.291 + t * 0.06 * (1 + i % 4 * 0.3)) % 1) * h, h * 0.01, h * 0.01);
  },
  boat(x, w, h, f, t) { // the river, the silo behind, five letters or fewer
    sky(x, w, h, '#4a4438', '#cdbf9c'); x.fillStyle = '#1c1812'; x.fillRect(w * 0.04, h * 0.2, w * 0.5, h * 0.46); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#2c271d' : '#221e16'; x.fillRect(w * (0.05 + i * 0.04), h * 0.26, w * 0.03, h * 0.4); }
    x.fillStyle = '#fff2cc'; x.font = `900 ${h * 0.11}px Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('FARINE'.slice(0, 6 - Math.floor(f * 3.2)).padEnd(6, ' '), w * 0.29, h * 0.19);
    x.fillStyle = '#6a604a'; x.fillRect(0, h * 0.66, w, h * 0.34); x.fillStyle = 'rgba(255,246,220,0.35)'; for (let i = 0; i < 26; i++) x.fillRect(((i * 0.183 + t * 0.02) % 1) * w, h * (0.68 + (i * 0.077) % 0.3), w * 0.05, h * 0.006);
    const X = w * (0.5 + f * 0.4), Y = h * 0.82 + Math.sin(t * 1.6) * h * 0.012; x.fillStyle = ink; x.beginPath(); x.moveTo(X - w * 0.13, Y - h * 0.06); x.lineTo(X + w * 0.14, Y - h * 0.08); x.lineTo(X + w * 0.1, Y + h * 0.05); x.lineTo(X - w * 0.1, Y + h * 0.05); x.fill(); x.fillRect(X - w * 0.03, Y - h * 0.2, w * 0.08, h * 0.13); x.fillRect(X + w * 0.055, Y - h * 0.26, w * 0.018, h * 0.2); person(x, X - w * 0.075, Y - h * 0.055, h * 0.17, { coat: 0.6 });
    x.fillStyle = 'rgba(235,226,200,0.28)'; for (let i = 0; i < 4; i++) x.fillRect(0, h * (0.58 + i * 0.09 + Math.sin(t * 0.4 + i) * 0.01), w, h * 0.03);
  },
  kite(x, w, h, f, t) { // a paper kite with a lantern under it, and a town getting small
    sky(x, w, h, '#1c1a18', '#8a7c60'); x.fillStyle = 'rgba(255,246,214,0.8)'; for (let i = 0; i < 40; i++) x.fillRect((i * 0.173 % 1) * w, (i * 0.291 % 0.6) * h, 1 + i % 3, 1 + i % 3);
    const k = 1 - f * 0.45; x.fillStyle = ink; for (let i = 0; i < 16; i++) { const W = w * 0.075 * k, H = h * (0.1 + (i * 7 % 5) * 0.05) * k; x.fillRect(w / 2 + (i - 8) * W, h - H, W * 1.02, H); } x.fillStyle = '#ffe9ac'; for (let i = 0; i < 44; i++) x.fillRect(w / 2 + (i * 0.37 % 1 - 0.5) * w * 1.1 * k, h - (0.02 + (i * 0.23 % 1) * 0.12) * h * k, 3 * k, 4 * k);
    const X = w * (0.46 + Math.sin(t * 0.7) * 0.06), Y = h * (0.62 - f * 0.34), s = h * 0.24; x.save(); x.translate(X, Y); x.rotate(Math.sin(t * 1.1) * 0.12); const g = x.createRadialGradient(0, s * 0.7, 0, 0, s * 0.7, s * 1.4); g.addColorStop(0, 'rgba(255,240,190,0.7)'); g.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = g; x.fillRect(-s * 2, -s, s * 4, s * 3.4); x.fillStyle = '#d8cfb4'; x.beginPath(); x.moveTo(-s * 1.5, 0); x.lineTo(0, -s * 0.55); x.lineTo(s * 1.5, 0); x.lineTo(0, s * 0.6); x.fill(); x.fillStyle = '#6c6454'; x.beginPath(); x.moveTo(-s * 1.5, 0); x.lineTo(0, s * 0.12); x.lineTo(s * 1.5, 0); x.lineTo(0, s * 0.6); x.fill(); x.fillStyle = '#fff3cc'; x.fillRect(-s * 0.1, s * 0.62, s * 0.2, s * 0.22); person(x, -s * 0.3, -s * 0.02, s * 0.46, { coat: 0.5 }); x.restore();
    x.strokeStyle = ink; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X, Y + s * 0.8); x.quadraticCurveTo(X + Math.sin(t) * 30, h * 0.8, w / 2, h); x.stroke();
  },
  lanes(x, w, h, f, t) { // the walled town from outside. every window lit
    sky(x, w, h, '#4c4438', '#c4b48c'); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const W = w / 8, X = (i - 0.5 * (j % 2)) * W - f * w * 0.03 * (j + 1), H = h * (0.82 - j * 0.17 + ((i * 5 + j * 3) % 4) * 0.035); x.fillStyle = ['#38332a', '#26221b', '#13110d'][j]; x.fillRect(X, h - H, W * 1.01, H); for (let b = 0; b < 9; b++) for (let a = 0; a < 3; a++) { const q = (a * 7 + b * 5 + i * 3 + j) % 6; if (q < 4) { x.fillStyle = q === 0 && Math.sin(t * 3 + i + b) > 0.2 ? '#6a6048' : '#ffe6a4'; x.fillRect(X + W * (0.12 + a * 0.3), h - H + b * h * 0.085 + h * 0.03, W * 0.17, h * 0.04); } } }
    x.strokeStyle = ink; x.lineWidth = 1.4; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0, h * (0.3 + i * 0.12)); x.quadraticCurveTo(w / 2, h * (0.4 + i * 0.12), w, h * (0.28 + i * 0.12)); x.stroke(); }
    x.fillStyle = 'rgba(255,250,230,0.4)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(w * 0.7 + Math.sin(t + i) * 5, h * (0.86 - i * 0.05 - (t * 0.02) % 0.05), 5 + i * 4, 0, TAU); x.fill(); }
  },
  lasttrain(x, w, h, f, t) { // one car with its lights on, going home
    sky(x, w, h, '#1a1712', '#3a3428'); for (let i = 0; i < 10; i++) { const X = ((i * 0.14 - t * 0.34) % 1.4 + 1.4) % 1.4 * w - w * 0.2; x.fillStyle = '#4e4636'; x.fillRect(X, 0, w * 0.03, h); x.fillStyle = '#fff0c0'; x.fillRect(X + w * 0.05, h * 0.12, w * 0.02, h * 0.03); }
    x.fillStyle = '#171410'; x.fillRect(0, h * 0.8, w, h * 0.2); const X = w * (0.1 + f * 0.06), Y = h * 0.26 + Math.sin(t * 17) * 1.2; x.fillStyle = '#c8bc98'; x.beginPath(); x.roundRect(X, Y, w * 0.78, h * 0.52, h * 0.09); x.fill(); x.fillStyle = '#5c5442'; x.fillRect(X, Y + h * 0.35, w * 0.78, h * 0.1); for (let i = 0; i < 5; i++) { x.fillStyle = '#fff6d6'; x.fillRect(X + w * (0.05 + i * 0.145), Y + h * 0.08, w * 0.11, h * 0.24); if (i !== 2) person(x, X + w * (0.105 + i * 0.145), Y + h * 0.34, h * 0.22, { coat: 0.6, hat: i % 2 }); } person(x, X + w * 0.395, Y + h * 0.36, h * 0.25, { coat: 0.4, lamp: 1 });
    x.fillStyle = ink; for (const k of [0.1, 0.22, 0.56, 0.68]) { x.beginPath(); x.arc(X + w * k, Y + h * 0.53, h * 0.055, 0, TAU); x.fill(); }
  },
  rink(x, w, h, f, t) { // an empty rink, a lamp left on, and one of them learning to skate
    sky(x, w, h, '#0f0e0b', '#2c281e'); x.fillStyle = '#e4dcc4'; x.beginPath(); x.ellipse(w / 2, h * 0.76, w * 0.46, h * 0.2, 0, 0, TAU); x.fill(); x.strokeStyle = ink; x.lineWidth = 3; x.stroke(); x.fillStyle = '#4a4434'; for (let j = 0; j < 4; j++) for (let i = 0; i < 22; i++) { x.beginPath(); x.arc((i + 0.5 + (j % 2) * 0.5) * w / 22, h * (0.28 + j * 0.07), h * 0.02, 0, TAU); x.fill(); }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,248,220,0.55)'); g.addColorStop(1, 'rgba(255,248,220,0.05)'); x.fillStyle = g; x.beginPath(); x.moveTo(w * 0.48, 0); x.lineTo(w * 0.52, 0); x.lineTo(w * 0.74, h * 0.9); x.lineTo(w * 0.26, h * 0.9); x.fill();
    const a = t * 0.8; x.save(); x.translate(w * (0.5 + Math.cos(a) * 0.24), h * (0.8 + Math.sin(a) * 0.08)); x.rotate(Math.sin(a) * 0.2); person(x, 0, 0, h * 0.34, { arm: 1.5, step: Math.sin(t * 2) * 2, coat: 0.8 }); x.restore();
  },
  bucket(x, w, h, f, t) { // up the well in a bucket
    sky(x, w, h, '#100e0b', '#100e0b'); const cx = w / 2, cy = h * 0.4; for (let i = 9; i >= 0; i--) { const k = ((i + t * 0.5) % 10) / 10, R = h * (0.08 + k * k * 1.3); x.strokeStyle = `rgba(${150 - k * 110},${138 - k * 104},${112 - k * 86},1)`; x.lineWidth = h * 0.05 * (0.3 + k); x.setLineDash([R * 0.34, R * 0.06]); x.beginPath(); x.arc(cx, cy, R, i, i + TAU); x.stroke(); } x.setLineDash([]);
    const R = h * (0.09 + f * 0.16), g = x.createRadialGradient(cx, cy, 0, cx, cy, R * 3); g.addColorStop(0, '#fffbe8'); g.addColorStop(0.32, '#f8ecc4'); g.addColorStop(1, 'rgba(240,220,170,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = ink; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.sin(t) * 5, h * 0.64); x.stroke(); const X = cx + Math.sin(t) * 5; person(x, X, h * 0.9, h * 0.34, { arm: 2.8, coat: 0.5 }); x.fillStyle = ink; x.beginPath(); x.moveTo(X - h * 0.17, h * 0.74); x.lineTo(X + h * 0.17, h * 0.74); x.lineTo(X + h * 0.13, h); x.lineTo(X - h * 0.13, h); x.fill();
  },
  candles(x, w, h, f, t) { // they stay behind. they have the candles
    sky(x, w, h, '#0c0a08', '#1e1810'); for (let j = 0; j < 4; j++) for (let i = 0; i < 13; i++) { const X = (i + 0.5 + (j % 2) * 0.5) * w / 13, Y = h * (0.42 + j * 0.13), s = h * (0.035 + j * 0.008); x.fillStyle = ['#4a4232', '#6a5e46', '#8c7e5e', '#b0a07a'][j]; x.beginPath(); x.arc(X, Y, s, 0, TAU); x.fill(); x.fillRect(X - s * 0.6, Y + s * 0.5, s * 1.2, s * 0.8); x.fillStyle = '#0c0a08'; for (const e of [-1, 1]) { x.beginPath(); x.arc(X + e * s * 0.38, Y, s * 0.28, 0, TAU); x.fill(); } if ((i + j) % 3 === 0 && (i * 7 + j * 5) % 20 / 20 > f * 0.9) { x.fillStyle = '#d8ccaa'; x.fillRect(X - s * 0.18, Y - s * 2, s * 0.36, s); x.fillStyle = '#ffe89a'; x.beginPath(); x.ellipse(X + Math.sin(t * 9 + i) * 1.5, Y - s * 2.5, s * 0.2, s * 0.5, 0, 0, TAU); x.fill(); } }
  },
  empty(x, w, h) { sky(x, w, h, '#f4eed8', '#e8dfc2'); },
};

/** scratches, dust, gate weave, flicker: what makes it film. strength 0..1 */
export function age(x, w, h, t, strength = 1) {
  seed = 1 + Math.floor(t * 12) * 7919 % 2147483000;
  x.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.09 * strength})`; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(255,250,235,0.35)'; x.lineWidth = 1;
  for (let i = 0; i < 2 * strength; i++) if (r() < 0.5) { const px = Math.floor(r() * w); x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (r() - 0.5) * 3, h); x.stroke(); }
  for (let i = 0; i < 7 * strength; i++) { x.fillStyle = r() < 0.5 ? 'rgba(10,8,5,0.7)' : 'rgba(255,250,235,0.6)'; const s = 1 + r() * h * 0.02; x.fillRect(r() * w, r() * h, s, s); }
  const g = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
}

const LOOP = [['leader', 5], ['street', 6], ['stairs', 6], ['chair', 6], ['crowd', 6], ['man', 6]];
const LEN = LOOP.reduce((a, b) => a + b[1], 0);
/** the reel that runs on the theater screen */
export function reel(x, w, h, t) {
  let k = t % LEN;
  for (const [id, d] of LOOP) { if (k < d) { SCENES[id](x, w, h, k / d, k); break; } k -= d; }
  age(x, w, h, t);
}

/** the ending. cards: [{ scene, sec, text }]. resolves when it is over or skipped */
export function playEnding({ cards, audio, onFrame }) {
  return new Promise((done) => {
    const ov = document.createElement('div'); ov.id = 'ending';
    const c = document.createElement('canvas'); c.width = 480; c.height = 270;
    const cap = document.createElement('p'), skip = document.createElement('small'); skip.textContent = 'Any key to skip';
    ov.append(c, cap, skip); document.body.appendChild(ov);
    const x = c.getContext('2d'); let i = 0, t0 = performance.now(), start = t0, over = false;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const setCard = () => { cap.textContent = cards[i].text || ''; cap.style.animation = 'none'; void cap.offsetWidth; cap.style.animation = ''; audio?.projectorTick?.(cards[i].sec); };
    const finish = () => { if (over) return; over = true; removeEventListener('keydown', key, true); removeEventListener('pointerdown', key, true); ov.classList.add('out'); setTimeout(() => ov.remove(), 700); done(); };
    const key = (e) => { if (e.code === 'F1' || e.code === 'Home' || performance.now() - start < 1200) return; e.preventDefault(); e.stopPropagation(); finish(); };
    addEventListener('keydown', key, true); addEventListener('pointerdown', key, true);
    setCard();
    const frame = (now) => {
      if (over) return;
      const pad = [...(navigator.getGamepads?.() || [])].some((p) => p && (p.buttons[0]?.pressed || p.buttons[9]?.pressed));
      if (pad && now - start > 1200) return finish();
      let s = (now - t0) / 1000;
      if (s >= cards[i].sec) { if (++i >= cards.length) return finish(); t0 = now; s = 0; setCard(); }
      const q = Math.floor(s * 14) / 14; // hand-cranked
      SCENES[cards[i].scene](x, 480, 270, Math.min(1, s / cards[i].sec), q);
      age(x, 480, 270, q + i * 10, calm ? 0.3 : 1);
      const fade = Math.max(0, 1 - s * 2.2, 1 - (cards[i].sec - s) * 2.2); if (fade > 0) { x.fillStyle = `rgba(0,0,0,${fade})`; x.fillRect(0, 0, 480, 270); }
      onFrame?.(); requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
