// DEAD SHIFT — procedural low-res textures (PS2 style: tiny, nearest-filtered, noisy)
import * as THREE from 'three';

let seed = 1337;
// the same as (seed * 16807) % 2147483647, without the slow division
export function rnd() { const p = seed * 16807, hi = Math.floor(p / 2147483648); seed = p - hi * 2147483648 + hi; if (seed >= 2147483647) seed -= 2147483647; return (seed - 1) / 2147483646; }

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
// every texture is read back once for its grain, so it is drawn in memory: asking the graphics card for it each time cost about 100 ms at the start
export const pen = (c) => c.getContext('2d', { willReadFrequently: true });

function toTex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  t.generateMipmaps = true;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

function noise(ctx, w, h, amt, alpha = 1) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data; // it clamps to 0..255 by itself
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; if (alpha !== 1) d[i + 3] *= alpha; }
  ctx.putImageData(img, 0, 0);
}

function stains(ctx, w, h, n, color, rmax) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.08 + rnd() * 0.18;
    ctx.beginPath();
    ctx.ellipse(rnd() * w, rnd() * h, 2 + rnd() * rmax, 2 + rnd() * rmax * 1.6, rnd() * 3, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function cracks(ctx, w, h, n, color = 'rgba(0,0,0,0.5)') {
  ctx.strokeStyle = color; ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    let x = rnd() * w, y = rnd() * h;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 10; y += rnd() * 8; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}

function drips(ctx, w, h, n, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rnd() * w), len = 4 + rnd() * h * 0.6, y0 = rnd() * h * 0.3;
    ctx.globalAlpha = 0.15 + rnd() * 0.25;
    ctx.fillRect(x, y0, 1, len);
  }
  ctx.globalAlpha = 1;
}

// The big surfaces are 256 px for 4 m of wall or floor, so nothing repeats at arm's length.
// (y runs down the canvas; walls put y = 0 m at the bottom edge)
const BIG = 256, PM = 64; // pixels per metre
export const UVS = 0.25;  // metres to texture units

function speck(ctx, w, h, n, colors, smin = 1, smax = 3, a0 = 0.3, a1 = 0.8) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)]; ctx.globalAlpha = a0 + rnd() * (a1 - a0);
    ctx.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), Math.round(smin + rnd() * (smax - smin)), Math.round(smin + rnd() * (smax - smin)));
  }
  ctx.globalAlpha = 1;
}
/** torn-off patches with a lit rim: shows `inside` through the surface */
function peel(ctx, w, h, n, rmin, rmax, inside, rim = 'rgba(255,245,215,0.35)', y0 = 0, y1 = 1) {
  for (let i = 0; i < n; i++) {
    const cx = rmax + rnd() * (w - rmax * 2), cy = h * y0 + rnd() * h * (y1 - y0), r = rmin + rnd() * (rmax - rmin);
    const pts = []; const k = 9;
    for (let j = 0; j < k; j++) { const a = j / k * 6.283, rr = r * (0.55 + rnd() * 0.6); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8]); }
    const path = (dx, dy) => { ctx.beginPath(); pts.forEach((p, j) => j ? ctx.lineTo(p[0] + dx, p[1] + dy) : ctx.moveTo(p[0] + dx, p[1] + dy)); ctx.closePath(); };
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; path(-1, -2); ctx.fill();
    ctx.fillStyle = rim; path(1, 2); ctx.fill();
    ctx.save(); path(0, 0); ctx.clip(); inside(ctx, cx, cy, r); ctx.restore();
  }
}
function bricks(ctx, x0, y0, w, h, base, mortar) {
  ctx.fillStyle = mortar; ctx.fillRect(x0, y0, w, h);
  const bw = 16, bh = 8;
  for (let y = Math.floor(y0 / bh) * bh, r = Math.floor(y0 / bh); y < y0 + h; y += bh, r++) for (let x = Math.floor(x0 / bw) * bw - bw; x < x0 + w; x += bw) {
    const v = 0.72 + rnd() * 0.5;
    ctx.fillStyle = `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`;
    ctx.fillRect(x + (r % 2 ? 8 : 0) + 1, y + 1, bw - 1.5, bh - 1.5);
    ctx.fillStyle = 'rgba(255,230,200,0.10)'; ctx.fillRect(x + (r % 2 ? 8 : 0) + 1, y + 1, bw - 1.5, 1);
  }
}
function big(draw, repeat = true) { const c = canvas(BIG, BIG), x = pen(c); draw(x, BIG); return toTex(c, repeat); }

export function makeTextures() {
  const T = {};
  const S = 64;

  // lobby floor: 50 cm checker in marble, worn along the seams, some tiles split or gone
  T.tile = big((x, N) => {
    const q = 32;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const lite = (i + j) % 2, v = 0.86 + rnd() * 0.24;
      const c = lite ? [128, 121, 101] : [46, 60, 51];
      x.fillStyle = `rgb(${c[0] * v | 0},${c[1] * v | 0},${c[2] * v | 0})`; x.fillRect(i * q, j * q, q, q);
      x.save(); x.beginPath(); x.rect(i * q, j * q, q, q); x.clip();
      x.strokeStyle = lite ? 'rgba(70,62,46,0.35)' : 'rgba(150,170,150,0.16)'; x.lineWidth = 1;
      for (let k = 0; k < 3; k++) { let px = i * q + rnd() * q, py = j * q; x.beginPath(); x.moveTo(px, py); for (let m = 0; m < 5; m++) { px += (rnd() - 0.5) * 14; py += 8; x.lineTo(px, py); } x.stroke(); }
      const roll = rnd();
      if (roll < 0.09) { x.fillStyle = '#1b1912'; x.fillRect(i * q + 1, j * q + 1, q - 2, q - 2); speck(x, 0, 0, 0, ['#000']); for (let k = 0; k < 12; k++) { x.fillStyle = k % 2 ? '#2c281d' : '#3a3527'; x.fillRect(i * q + rnd() * q, j * q + rnd() * q, 3, 2); } }
      else if (roll < 0.26) { x.strokeStyle = 'rgba(8,8,6,0.85)'; x.beginPath(); x.moveTo(i * q + rnd() * q, j * q); x.lineTo(i * q + q / 2, j * q + q * (0.3 + rnd() * 0.4)); x.lineTo(i * q + rnd() * q, j * q + q); x.moveTo(i * q + q / 2, j * q + q * 0.5); x.lineTo(i * q + q, j * q + rnd() * q); x.stroke(); }
      x.restore();
      x.fillStyle = 'rgba(255,250,225,0.13)'; x.fillRect(i * q + 1, j * q + 1, q - 2, 1); x.fillRect(i * q + 1, j * q + 1, 1, q - 2);
    }
    x.fillStyle = 'rgba(12,11,7,0.85)'; for (let i = 0; i < 8; i++) { x.fillRect(i * q, 0, 1, N); x.fillRect(0, i * q, N, 1); }
    noise(x, N, N, 16);
  });

  // poured concrete in 2 m slabs
  T.concrete = big((x, N) => {
    x.fillStyle = '#5a5850'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,245,220'},${0.03 + rnd() * 0.05})`; x.fillRect(i * 128, j * 128, 128, 128); }
    speck(x, N, N, 900, ['#3f3d36', '#77746a', '#4a4840'], 1, 4, 0.12, 0.4);
    stains(x, N, N, 26, '#26241d', 26); cracks(x, N, N, 6, 'rgba(10,9,6,0.7)'); cracks(x, N, N, 6, 'rgba(120,115,100,0.18)');
    x.fillStyle = 'rgba(8,8,6,0.75)'; x.fillRect(0, 0, N, 2); x.fillRect(0, 128, N, 2); x.fillRect(0, 0, 2, N); x.fillRect(128, 0, 2, N);
    x.fillStyle = 'rgba(255,245,220,0.10)'; x.fillRect(0, 2, N, 1); x.fillRect(0, 130, N, 1);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (const [a, b] of [[20, 20], [106, 20], [20, 106], [106, 106]]) { x.fillStyle = 'rgba(10,9,7,0.6)'; x.fillRect(i * 128 + a, j * 128 + b, 3, 3); }
    noise(x, N, N, 20);
  });

  // earth outside the windows
  T.dirt = big((x, N) => {
    x.fillStyle = '#2e2c24'; x.fillRect(0, 0, N, N);
    stains(x, N, N, 60, '#15140e', 20); stains(x, N, N, 30, '#48432f', 9);
    speck(x, N, N, 500, ['#57523d', '#1c1a13', '#3c3828', '#6a6450'], 1, 4, 0.3, 0.9); noise(x, N, N, 26);
  });

  // theater floor: long boards, staggered ends, nail heads
  T.boards = big((x, N) => {
    for (let i = 0; i < 16; i++) {
      let px = -rnd() * 120;
      while (px < N) {
        const len = 70 + rnd() * 110, v = 0.7 + rnd() * 0.5;
        x.fillStyle = `rgb(${96 * v | 0},${58 * v | 0},${36 * v | 0})`; x.fillRect(px, i * 16, len, 16);
        x.fillStyle = 'rgba(20,9,4,0.35)'; for (let k = 0; k < 4; k++) x.fillRect(px + rnd() * len * 0.5, i * 16 + 2 + rnd() * 12, 12 + rnd() * len * 0.5, 1);
        x.fillStyle = 'rgba(0,0,0,0.75)'; x.fillRect(px, i * 16, 1, 16); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(px + 3, i * 16 + 4, 1, 1); x.fillRect(px + 3, i * 16 + 11, 1, 1);
        px += len;
      }
      x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(0, i * 16 + 15, N, 1); x.fillStyle = 'rgba(255,210,160,0.09)'; x.fillRect(0, i * 16, N, 1);
    }
    stains(x, N, N, 20, '#150a05', 24); noise(x, N, N, 14);
  });

  // plaster that has let go of the wall in places
  const plaster = (base, tint) => (x, N) => {
    x.fillStyle = base; x.fillRect(0, 0, N, N);
    speck(x, N, N, 500, ['#a29b7e', '#6e6850', '#8a8468'], 2, 6, 0.06, 0.22);
    stains(x, N, N, 26, '#463f2a', 30); drips(x, N, N, 40, '#2f2817');
    peel(x, N, N, 2, 10, 24, (c, cx, cy, r) => bricks(c, cx - r * 1.2, cy - r * 1.2, r * 2.6, r * 2.6, [104, 58, 42], '#3b352b'), 'rgba(235,225,190,0.4)', 0.1, 0.62);
    peel(x, N, N, 6, 3, 9, (c, cx, cy, r) => { c.fillStyle = tint; c.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); });
    cracks(x, N, N, 7, 'rgba(24,19,10,0.7)');
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 0, N, 3);
    noise(x, N, N, 14);
  };
  T.plaster = big(plaster('#8c866c', '#6b6650'));
  T.plasterLab = big(plaster('#828a7a', '#5c6456'));

  // painted wainscot with a chair rail at 1.2 m
  T.green = big((x, N) => {
    x.fillStyle = '#2f4a3b'; x.fillRect(0, 0, N, N);
    const top = N - 1.2 * PM;
    for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(i * 32, top, 1, N - top); x.fillStyle = 'rgba(180,220,190,0.10)'; x.fillRect(i * 32 + 1, top, 1, N - top); }
    peel(x, N, N, 14, 3, 11, (c, cx, cy, r) => { c.fillStyle = '#77735c'; c.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); }, 'rgba(120,170,140,0.5)', 0.72, 1);
    stains(x, N, N, 24, '#0d140f', 20);
    x.fillStyle = '#4a3420'; x.fillRect(0, top - 1, N, 7); x.fillStyle = '#7a5a36'; x.fillRect(0, top, N, 2); x.fillStyle = '#1a1108'; x.fillRect(0, top + 6, N, 2);
    x.fillStyle = '#171a16'; x.fillRect(0, N - 11, N, 11); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, N - 11, N, 1);
    noise(x, N, N, 14);
  });

  // theater drapes: real folds, a gold hem, moth holes
  T.fabric = big((x, N) => {
    for (let i = 0; i < N; i++) { const v = 0.5 + 0.34 * Math.sin(i * Math.PI / 8 + Math.sin(i * 0.05) * 0.8) + 0.12 * Math.sin(i * 0.9); x.fillStyle = `rgb(${118 * v | 0},${15 * v | 0},${19 * v | 0})`; x.fillRect(i, 0, 1, N); }
    x.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 5; i++) x.fillRect(0, 20 + i * 44 + rnd() * 10, N, 2);
    stains(x, N, N, 26, '#0c0202', 26); speck(x, N, N, 26, ['#0a0202'], 2, 5, 0.8, 1);
    noise(x, N, N, 12);
  });
  T.woodPanel = big((x, N) => {
    x.fillStyle = '#452a17'; x.fillRect(0, 0, N, N);
    const top = N - 1.2 * PM;
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '20,9,3' : '120,74,40'},0.14)`; x.fillRect(rnd() * N, top + rnd() * 80, 1, 10 + rnd() * 30); }
    for (let i = 0; i < 4; i++) { const px = i * 64 + 8; x.fillStyle = 'rgba(10,4,1,0.75)'; x.fillRect(px, top + 14, 48, 2); x.fillRect(px, top + 14, 2, 48); x.fillStyle = 'rgba(190,130,80,0.28)'; x.fillRect(px, top + 60, 48, 2); x.fillRect(px + 46, top + 14, 2, 48); }
    x.fillStyle = '#b08a3a'; x.fillRect(0, top + 1, N, 2); x.fillStyle = '#1a0d05'; x.fillRect(0, top + 3, N, 3); x.fillRect(0, N - 10, N, 10);
    stains(x, N, N, 14, '#0e0602', 20); noise(x, N, N, 12);
  });

  // lab wall tiles: 25 cm, stained, a few fallen
  T.labTile = big((x, N) => {
    x.fillStyle = '#4e544c'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      if (rnd() < 0.045) { x.fillStyle = '#2c2b24'; x.fillRect(i * 16, j * 16, 16, 16); continue; }
      const v = 0.88 + rnd() * 0.18; x.fillStyle = `rgb(${158 * v | 0},${170 * v | 0},${156 * v | 0})`; x.fillRect(i * 16 + 1, j * 16 + 1, 15, 15);
      x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(i * 16 + 1, j * 16 + 1, 15, 1);
    }
    stains(x, N, N, 20, '#33351f', 22); drips(x, N, N, 34, '#4a1a10'); drips(x, N, N, 20, '#2c3a22'); noise(x, N, N, 12);
  });

  // ceiling panels: 1 m, a few missing with wiring in the dark, water rings
  T.ceiling = big((x, N) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const v = 0.85 + rnd() * 0.25; x.fillStyle = `rgb(${98 * v | 0},${95 * v | 0},${84 * v | 0})`; x.fillRect(i * 64, j * 64, 64, 64);
      if (rnd() < 0.16) { x.fillStyle = '#070706'; x.fillRect(i * 64, j * 64, 64, 64); x.strokeStyle = '#1d1a14'; x.lineWidth = 2; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(i * 64, j * 64 + rnd() * 64); x.quadraticCurveTo(i * 64 + 32, j * 64 + rnd() * 64, i * 64 + 64, j * 64 + rnd() * 64); x.stroke(); } }
      else {
        for (let k = 0; k < 46; k++) { x.fillStyle = 'rgba(0,0,0,0.34)'; x.fillRect(i * 64 + 3 + Math.floor(rnd() * 29) * 2, j * 64 + 3 + Math.floor(rnd() * 29) * 2, 1, 1); }
        if (rnd() < 0.4) { const cx = i * 64 + 14 + rnd() * 36, cy = j * 64 + 14 + rnd() * 36, r = 8 + rnd() * 16; for (const [k, a] of [[1, 0.22], [0.8, 0.16], [0.5, 0.12]]) { x.fillStyle = `rgba(74,48,20,${a})`; x.beginPath(); x.ellipse(cx, cy, r * k, r * k * 0.8, 0, 0, 7); x.fill(); } }
      }
    }
    x.fillStyle = '#24221d'; for (let i = 0; i < 4; i++) { x.fillRect(i * 64 - 1, 0, 3, N); x.fillRect(0, i * 64 - 1, N, 3); } x.fillRect(N - 1, 0, 1, N); x.fillRect(0, N - 1, N, 1);
    noise(x, N, N, 12);
  });

  // boiler hall: sooty brick and riveted plate
  T.brick = big((x, N) => {
    bricks(x, 0, 0, N, N, [92, 50, 36], '#2a241d');
    stains(x, N, N, 30, '#0c0806', 34); drips(x, N, N, 46, '#080604');
    for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(200,190,165,0.10)'; x.fillRect(rnd() * N, rnd() * N, 10 + rnd() * 26, 5 + rnd() * 20); }
    noise(x, N, N, 14);
  });
  T.plate = big((x, N) => {
    x.fillStyle = '#4b4a45'; x.fillRect(0, 0, N, N);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { x.fillStyle = 'rgba(255,240,215,0.13)'; if ((i + j) % 2) x.fillRect(i * 8 + 1, j * 8 + 3, 5, 2); else x.fillRect(i * 8 + 3, j * 8 + 1, 2, 5); }
    x.fillStyle = 'rgba(5,4,3,0.85)'; for (let i = 0; i < 2; i++) { x.fillRect(i * 128, 0, 2, N); x.fillRect(0, i * 128, N, 2); }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) { x.fillStyle = '#8a857a'; x.fillRect(i * 128 + 8 + k * 36, j * 128 + 6, 3, 3); x.fillRect(i * 128 + 8 + k * 36, j * 128 + 118, 3, 3); }
    stains(x, N, N, 34, '#3a1c0a', 20); stains(x, N, N, 18, '#0b0907', 26); noise(x, N, N, 16);
  });

  // blast door: ribs, hazard band, stencil number, rust
  { const N = 256, c = canvas(N, 128), x = pen(c);
    x.fillStyle = '#4d5349'; x.fillRect(0, 0, N, 128);
    for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(255,255,240,0.10)'; x.fillRect(i * 32, 0, 2, 92); x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(i * 32 + 28, 0, 3, 92); }
    x.fillStyle = '#c09a24'; x.fillRect(0, 92, N, 22); x.fillStyle = '#17160f';
    for (let i = -2; i < 18; i++) { x.beginPath(); x.moveTo(i * 16, 114); x.lineTo(i * 16 + 8, 114); x.lineTo(i * 16 + 22, 92); x.lineTo(i * 16 + 14, 92); x.fill(); }
    x.fillStyle = '#101010'; x.fillRect(0, 90, N, 2); x.fillRect(0, 114, N, 2); x.fillRect(126, 0, 4, 128);
    x.font = '900 40px Impact, sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(214,205,170,0.55)'; x.fillText('6', 64, 60); x.fillText('6', 192, 60);
    for (let i = 0; i < 16; i++) { x.fillStyle = '#7c7f70'; x.fillRect(8 + i * 16, 5, 3, 3); x.fillRect(8 + i * 16, 82, 3, 3); x.fillRect(8 + i * 16, 120, 3, 3); }
    stains(x, N, 128, 26, '#3e1c08', 14); drips(x, N, 128, 26, '#2a1206'); noise(x, N, 128, 16);
    T.door = toTex(c, false); }

  // metal (machines, frames)
  { const c = canvas(64, 64), x = pen(c);
    x.fillStyle = '#565a56'; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 64; i++) { x.fillStyle = `rgba(${i % 3 ? '0,0,0' : '255,255,245'},${rnd() * 0.08})`; x.fillRect(0, i, 64, 1); }
    stains(x, 64, 64, 9, '#331a0c', 8); speck(x, 64, 64, 40, ['#2a1508', '#8a8c84'], 1, 2, 0.2, 0.6); noise(x, 64, 64, 10);
    T.metal = toTex(c); }

  // plank
  { const c = canvas(64, 16), x = pen(c);
    x.fillStyle = '#7a5631'; x.fillRect(0, 0, 64, 16);
    for (let i = 0; i < 22; i++) { x.fillStyle = `rgba(${rnd() < 0.6 ? '34,18,6' : '176,130,80'},0.35)`; x.fillRect(rnd() * 50, 1 + rnd() * 13, 8 + rnd() * 26, 1); }
    x.fillStyle = '#2c1b0c'; x.fillRect(0, 15, 64, 1); x.fillStyle = 'rgba(255,220,170,0.3)'; x.fillRect(0, 0, 64, 1);
    x.fillStyle = '#15120e'; x.fillRect(4, 6, 2, 2); x.fillRect(58, 6, 2, 2); noise(x, 64, 16, 18);
    T.plank = toTex(c); }

  // crate wood
  { const c = canvas(64, 64), x = pen(c);
    x.fillStyle = '#54391b'; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${rnd() < 0.6 ? '25,13,4' : '150,105,58'},0.25)`; x.fillRect(rnd() * 40, rnd() * 64, 10 + rnd() * 24, 1); }
    x.fillStyle = '#1e1206'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 16 + 15, 64, 1);
    x.fillStyle = '#7a5528'; x.fillRect(0, 0, 64, 6); x.fillRect(0, 58, 64, 6); x.fillRect(0, 0, 6, 64); x.fillRect(58, 0, 6, 64);
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(6, 6, 52, 1); x.fillRect(6, 6, 1, 52); x.fillStyle = '#c0a058'; for (const [a, b] of [[2, 2], [60, 2], [2, 60], [60, 60]]) x.fillRect(a, b, 2, 2);
    noise(x, 64, 64, 14); T.crate = toTex(c, false); }

  // shared skin-and-cloth grime: near white, tinted by each body's vertex colours
  { const c = canvas(32, 32), x = pen(c);
    x.fillStyle = '#d2cec2'; x.fillRect(0, 0, 32, 32);
    speck(x, 32, 32, 60, ['#8f897a', '#f0ecdf', '#a59d8a'], 1, 3, 0.25, 0.7); stains(x, 32, 32, 8, '#4a1410', 4); stains(x, 32, 32, 8, '#5a5038', 5); noise(x, 32, 32, 26);
    T.grime = toTex(c); }

  // neutral wear for props (tinted by vertex colours)
  { const c = canvas(64, 64), x = pen(c);
    x.fillStyle = '#cfccc4'; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 64; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * 0.07})`; x.fillRect(0, i, 64, 1); }
    stains(x, 64, 64, 12, '#3a3024', 9); speck(x, 64, 64, 50, ['#8a8478', '#f4f1e8'], 1, 3, 0.2, 0.6); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, 0, 64, 1); x.fillRect(0, 0, 1, 64); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 63, 64, 1); x.fillRect(63, 0, 1, 64);
    noise(x, 64, 64, 14); T.neutral = toTex(c); }

  return T;
}

/** free-form canvas texture, pixelated like everything else */
export function paint(w, h, draw, grain = 12) { const c = canvas(w, h), x = pen(c); draw(x, w, h, rnd); if (grain) noise(x, w, h, grain); return toTex(c, false); }

// big text panel textures (perk fronts, signs)
export function signTexture(lines, opts = {}) {
  const w = opts.w ?? 128, h = opts.h ?? 64;
  const c = canvas(w, h), x = pen(c);
  x.fillStyle = opts.bg ?? '#111'; x.fillRect(0, 0, w, h);
  if (opts.border) { x.strokeStyle = opts.border; x.lineWidth = 3; x.strokeRect(2, 2, w - 4, h - 4); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => {
    x.font = `${l.weight ?? 900} ${l.size ?? 16}px ${l.font ?? 'Impact, "Arial Black", sans-serif'}`;
    x.fillStyle = l.color ?? '#fff';
    const tw = x.measureText(l.text).width, max = w - (opts.pad ?? 12); if (tw > max) x.font = x.font.replace(/[\d.]+px/, `${Math.floor((l.size ?? 16) * max / tw)}px`); // always fits its plate
    x.fillText(l.text, w / 2, l.y ?? (h / (lines.length + 1)) * (i + 1));
  });
  if (opts.noise !== false) noise(x, w, h, opts.noise ?? 18);
  if (opts.draw) opts.draw(x, w, h);
  return toTex(c, false);
}

// chalk outline of a weapon silhouette for wall-buys
export function chalkTexture(shape, label) {
  const w = 256, h = 160;
  const c = canvas(w, h), x = pen(c);
  x.clearRect(0, 0, w, h); x.save(); x.scale(2, 2); x.translate(0, -8);
  x.strokeStyle = 'rgba(235,232,215,0.9)'; x.lineWidth = 1.7; x.lineCap = 'round'; x.lineJoin = 'round';
  const jit = () => (rnd() - 0.5) * 1.6;
  const poly = (pts) => {
    for (let pass = 0; pass < 2; pass++) {
      x.beginPath();
      pts.forEach((p, i) => { const px = p[0] + jit(), py = p[1] + jit(); i ? x.lineTo(px, py) : x.moveTo(px, py); });
      x.closePath(); x.stroke();
    }
  };
  for (const p of shape) poly(p);
  x.restore();
  x.font = '700 25px "Chalkboard", "Comic Sans MS", "Avenir Next Condensed", sans-serif'; x.fillStyle = 'rgba(240,236,220,0.92)'; x.textAlign = 'center';
  x.fillText(label, w / 2, h - 14);
  // smudge
  const img = x.getImageData(0, 0, w, h); const d = img.data;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 0 && rnd() < 0.25) d[i] *= 0.4;
  x.putImageData(img, 0, 0);
  const t = toTex(c, false); return t;
}

// glyph sprite (power-ups)
export function glyphTexture(draw, size = 64) {
  const c = canvas(size, size), x = pen(c);
  draw(x, size);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
