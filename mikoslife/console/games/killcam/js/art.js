// Everything painted: the arena paintings, the skies, the brush texture, the wall lettering and the splats.
// A rough underpainting is laid down first, then thousands of strokes repaint it along a flow field.

export function rand(seed) {
  let s = (seed * 2654435761 + 1013904223) >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
const TAU = Math.PI * 2;

// repaint whatever is on the canvas with strokes that follow flow(x, y) -> angle (x and y are 0..1)
export function brushOver(ctx, w, h, { flow, passes, seed = 1, jitter = 16, wrapX = false }) {
  const src = ctx.getImageData(0, 0, w, h).data;
  const r = rand(seed);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of passes) {
    for (let i = 0; i < p.n; i++) {
      let x = r() * w, y = r() * h;
      const k = ((y | 0) * w + (x | 0)) * 4;
      const j = (r() - 0.5) * 2 * jitter * (p.jit ?? 1);
      const warm = (r() - 0.5) * jitter * 0.7;
      const col = `rgba(${(src[k] + j + warm) | 0},${(src[k + 1] + j) | 0},${(src[k + 2] + j - warm) | 0},${p.a ?? 0.85})`;
      const len = p.len * (0.5 + r()), wid = p.wid * (0.5 + r() * 0.8);
      ctx.strokeStyle = col; ctx.lineWidth = wid;
      const pts = [[x, y]];
      let a = flow(x / w, y / h) + (r() - 0.5) * 0.35;
      for (let s = 0; s < 3; s++) {
        x += Math.cos(a) * len / 3; y += Math.sin(a) * len / 3;
        pts.push([x, y]);
        a = flow((((x / w) % 1) + 1) % 1, y / h) + (r() - 0.5) * 0.15;
      }
      const draw = (ox) => {
        ctx.beginPath(); ctx.moveTo(pts[0][0] + ox, pts[0][1]);
        for (let s = 1; s < 4; s++) ctx.lineTo(pts[s][0] + ox, pts[s][1]);
        ctx.stroke();
      };
      draw(0);
      if (wrapX) { if (pts[3][0] > w - wid || pts[0][0] > w - wid) draw(-w); if (pts[3][0] < wid || pts[0][0] < wid) draw(w); }
    }
  }
}

// spinning eddies on a base wind
function eddies(list, base = 0) {
  return (x, y) => {
    let vx = Math.cos(base + Math.sin(x * 9) * 0.25), vy = Math.sin(base + Math.sin(x * 9) * 0.25);
    for (const [cx, cy, rad, dir, asp = 1] of list) {
      let dx = x - cx; if (dx > 0.5) dx -= 1; if (dx < -0.5) dx += 1;
      dx *= asp; const dy = y - cy;
      const d = Math.hypot(dx, dy) + 1e-4;
      const k = Math.exp(-(d * d) / (rad * rad)) * 3.2 * dir;
      vx += (-dy / d) * k; vy += (dx / d) * k;
    }
    return Math.atan2(vy, vx);
  };
}
const grad = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
export function glow(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

// ---- the three paintings ----------------------------------------------------
export function paintStarry(ctx, w, h) {
  const r = rand(11);
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, [[0, '#0a1648'], [0.5, '#2747a6'], [0.78, '#5f86d8'], [1, '#141c40']]);
  ctx.fillRect(0, 0, w, h);
  // the wind gathers round a low moon and rolls off over the roofs
  const ed = [[0.7, 0.3, 0.17, 1, 1.7], [0.33, 0.42, 0.14, -1, 1.7], [0.1, 0.16, 0.1, 1, 1.7], [0.95, 0.55, 0.1, -1, 1.7]];
  for (const [cx, cy, rad] of ed) glow(ctx, cx * w, cy * h, rad * w * 0.8, [[0, 'rgba(190,212,255,.6)'], [1, 'rgba(120,160,240,0)']]);
  glow(ctx, w * 0.7, h * 0.3, h * 0.26, [[0, '#fff4bf'], [0.3, '#f6d667'], [0.45, 'rgba(240,200,90,.55)'], [1, 'rgba(240,200,90,0)']]);
  for (let i = 0; i < 9; i++) glow(ctx, r() * w, r() * h * 0.5, h * (0.03 + r() * 0.045), [[0, '#fffbe0'], [0.35, '#f4da7a'], [1, 'rgba(240,210,110,0)']]);
  brushOver(ctx, w, h, { seed: 3, jitter: 22, flow: eddies(ed, 0.12), passes: [{ n: 2600, len: w * 0.05, wid: w * 0.009 }, { n: 5200, len: w * 0.03, wid: w * 0.0045 }] });
  // the yard: water tower, flat roofs, a string of bulbs, a rider off the ramp
  ctx.fillStyle = '#0b1026';
  let x = 0;
  while (x < w) { const bw = w * (0.05 + r() * 0.07), bh = h * (0.1 + r() * 0.13); ctx.fillRect(x, h - bh, bw + 1, bh); if (r() > 0.4) { ctx.fillStyle = '#f4c95a'; for (let k = 0; k < 5; k++) if (r() > 0.4) ctx.fillRect(x + bw * (0.15 + r() * 0.6), h - bh * (0.25 + r() * 0.6), w * 0.006, h * 0.016); ctx.fillStyle = '#0b1026'; } x += bw; }
  ctx.fillRect(w * 0.13, h * 0.56, w * 0.1, h * 0.16); ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.56); ctx.lineTo(w * 0.18, h * 0.48); ctx.lineTo(w * 0.24, h * 0.56); ctx.fill();
  ctx.strokeStyle = '#0b1026'; ctx.lineWidth = w * 0.006;
  for (const lx of [0.14, 0.18, 0.22]) { ctx.beginPath(); ctx.moveTo(w * lx, h * 0.7); ctx.lineTo(w * (0.18 + (lx - 0.18) * 1.7), h); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(w * 0.5, h); ctx.quadraticCurveTo(w * 0.62, h * 0.97, w * 0.66, h * 0.74); ctx.lineTo(w * 0.74, h * 0.74); ctx.lineTo(w * 0.74, h); ctx.fill();
  rider(ctx, w * 0.585, h * 0.55, h * 0.2, '#080c1c', -0.35);
  ctx.strokeStyle = 'rgba(10,14,34,.9)'; ctx.lineWidth = w * 0.002;
  ctx.beginPath(); ctx.moveTo(w * 0.24, h * 0.58); ctx.quadraticCurveTo(w * 0.42, h * 0.78, w * 0.66, h * 0.74); ctx.stroke();
  for (let i = 1; i < 10; i++) { const t = i / 10, q = 1 - t; glow(ctx, q * q * w * 0.24 + 2 * q * t * w * 0.42 + t * t * w * 0.66, q * q * h * 0.58 + 2 * q * t * h * 0.78 + t * t * h * 0.74, h * 0.02, [[0, '#fff3c0'], [0.4, '#f6c454'], [1, 'rgba(246,196,84,0)']]); }
}

// a small figure in the air above a board
function rider(ctx, x, y, s, col, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.arc(0.02, -0.5, 0.085, 0, TAU); ctx.fill();
  ctx.lineWidth = 0.17; ctx.beginPath(); ctx.moveTo(0, -0.34); ctx.lineTo(-0.05, -0.08); ctx.stroke();
  ctx.lineWidth = 0.085;
  ctx.beginPath(); ctx.moveTo(-0.05, -0.05); ctx.lineTo(-0.22, 0.08); ctx.lineTo(-0.2, 0.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-0.03, -0.05); ctx.lineTo(0.17, 0.06); ctx.lineTo(0.2, 0.3); ctx.stroke();
  ctx.lineWidth = 0.065;
  ctx.beginPath(); ctx.moveTo(0, -0.36); ctx.lineTo(0.25, -0.44); ctx.lineTo(0.4, -0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -0.36); ctx.lineTo(-0.25, -0.28); ctx.lineTo(-0.43, -0.42); ctx.stroke();
  ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(-0.38, 0.37); ctx.lineTo(0.38, 0.4); ctx.stroke();
  for (const wx of [-0.25, 0.25]) { ctx.beginPath(); ctx.arc(wx, 0.45, 0.04, 0, TAU); ctx.fill(); }
  ctx.restore();
}

export function paintCrosswalk(ctx, w, h) {
  const r = rand(23);
  ctx.fillStyle = grad(ctx, 0, 0, 0, h * 0.6, [[0, '#4a2350'], [0.45, '#d2607f'], [0.85, '#ffb980'], [1, '#ffe2a8']]);
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * 0.5, h * 0.52, h * 0.34, [[0, '#fff6d4'], [0.3, '#ffd28a'], [1, 'rgba(255,190,120,0)']]);
  // the street, buildings falling away on both sides to one low sun
  const vx = w * 0.5, vy = h * 0.53;
  for (const side of [-1, 1]) {
    for (let i = 5; i >= 0; i--) {
      const near = 0.12 + i * 0.17, far = near * 0.72;
      const xn = vx + side * w * (0.1 + (0.16 + near) * 0.7), xf = vx + side * w * (0.09 + (0.12 + far) * 0.5);
      const topN = vy - h * (0.12 + near * 0.72) * (0.85 + r() * 0.4), topF = vy - (vy - topN) * 0.72;
      const c = ['#7a3a62', '#93466a', '#5c2f58', '#a85570', '#48264c'][i % 5];
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(xf, topF); ctx.lineTo(xn, topN); ctx.lineTo(xn + side * w * 0.3, topN); ctx.lineTo(xn + side * w * 0.3, h); ctx.lineTo(xn, vy + h * near * 0.6); ctx.lineTo(xf, vy + h * far * 0.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,140,.85)';
      for (let k = 0; k < 10; k++) if (r() > 0.45) ctx.fillRect(xn + side * w * (0.01 + r() * 0.12) - (side < 0 ? 5 : 0), topN + h * (0.03 + r() * 0.2), w * 0.007, h * 0.02);
    }
  }
  ctx.fillStyle = grad(ctx, 0, vy, 0, h, [[0, '#c0707a'], [0.25, '#5b3a5c'], [1, '#231a30']]);
  ctx.beginPath(); ctx.moveTo(vx - w * 0.03, vy); ctx.lineTo(vx + w * 0.03, vy); ctx.lineTo(w * 1.05, h); ctx.lineTo(-w * 0.05, h); ctx.fill();
  brushOver(ctx, w, h, { seed: 5, jitter: 20, flow: (x, y) => (y < 0.5 ? Math.sin(x * 6 + y * 5) * 0.35 : Math.atan2(y - 0.53, x - 0.5)), passes: [{ n: 2400, len: w * 0.04, wid: w * 0.009 }, { n: 4600, len: w * 0.024, wid: w * 0.0045 }] });
  // the stripes, and one rider taking all of them at once
  for (let i = 0; i < 9; i++) {
    const t = i / 8 - 0.5, y0 = h * 0.8, y1 = h * 0.95;
    ctx.fillStyle = i % 2 ? '#f7ead2' : '#fff6e4';
    ctx.beginPath(); ctx.moveTo(vx + t * w * 0.86 - w * 0.028, y0); ctx.lineTo(vx + t * w * 0.86 + w * 0.028, y0); ctx.lineTo(vx + t * w * 1.16 + w * 0.04, y1); ctx.lineTo(vx + t * w * 1.16 - w * 0.04, y1); ctx.fill();
  }
  ctx.fillStyle = 'rgba(30,18,40,.55)'; ctx.beginPath(); ctx.ellipse(w * 0.56, h * 0.88, w * 0.1, h * 0.018, 0, 0, TAU); ctx.fill();
  rider(ctx, w * 0.54, h * 0.6, h * 0.36, '#1c1024', 0.22);
}

export function paintSunflower(ctx, w, h) {
  const r = rand(31);
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, [[0, '#2f7fc4'], [0.5, '#8cc9ea'], [0.8, '#f6e3a0'], [1, '#7a9a3a']]);
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * 0.24, h * 0.2, h * 0.32, [[0, '#fffbe0'], [0.35, '#ffe58a'], [1, 'rgba(255,230,140,0)']]);
  for (let i = 0; i < 5; i++) { const cx = r() * w, cy = h * (0.12 + r() * 0.3); for (let k = 0; k < 7; k++) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * w * 0.14, cy + (r() - 0.5) * h * 0.05, w * 0.05, h * 0.035, 0, 0, TAU); ctx.fill(); } }
  brushOver(ctx, w, h, { seed: 8, jitter: 16, flow: (x, y) => Math.atan2(y - 0.2, x - 0.24) + 1.5, passes: [{ n: 2200, len: w * 0.05, wid: w * 0.011 }, { n: 3600, len: w * 0.03, wid: w * 0.005 }] });
  // looking up from the bottom of the pit: the flowers lean in over the edge
  const flower = (x, y, s, a) => {
    ctx.strokeStyle = '#3c6b26'; ctx.lineWidth = s * 0.24; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * s * 5, h + s); ctx.quadraticCurveTo(x + Math.cos(a) * s * 3.5, y + s * 3, x, y); ctx.stroke();
    for (const [lx, ly, la] of [[1.5, 3.4, 0.5], [2.4, 4.6, 2.5]]) { ctx.fillStyle = '#548a34'; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * s * lx, y + s * ly, s * 1.1, s * 0.42, la, 0, TAU); ctx.fill(); }
    for (let ring = 0; ring < 2; ring++) for (let p = 0; p < 17; p++) {
      const pa = (p / 17) * TAU + ring * 0.18, k = 1.12 - ring * 0.2;
      ctx.fillStyle = [['#e8931a', '#d97b12'], ['#ffcf35', '#f7b81e']][ring][p % 2];
      ctx.beginPath(); ctx.ellipse(x + Math.cos(pa) * s * k, y + Math.sin(pa) * s * k * 0.92, s * 0.62, s * 0.22, pa, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#4b2710'; ctx.beginPath(); ctx.ellipse(x, y, s * 0.72, s * 0.66, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 90; i++) { const d = Math.sqrt(i / 90) * s * 0.66, q = i * 2.39996; ctx.fillStyle = i % 3 ? '#7a4418' : '#2e1608'; ctx.beginPath(); ctx.arc(x + Math.cos(q) * d, y + Math.sin(q) * d * 0.92, s * 0.045, 0, TAU); ctx.fill(); }
  };
  const L = [[0.05, 0.42, 0.06], [0.95, 0.5, 0.065], [0.18, 0.62, 0.075], [0.84, 0.3, 0.05], [0.36, 0.74, 0.07], [0.7, 0.68, 0.085], [0.52, 0.85, 0.06]];
  for (const [x, y, s] of L) flower(x * w, y * h, s * h * 1.7, x < 0.5 ? 2.4 : 0.7);
  rider(ctx, w * 0.5, h * 0.36, h * 0.26, '#23180e', -0.15);
}

export const PAINTERS = { starry: paintStarry, crosswalk: paintCrosswalk, sunflower: paintSunflower };
const paintCache = {};
// the newer places were painted from the game itself (tools: __t.paint) and are kept as files
const COVERS = {};
export const loadCovers = (ids) => Promise.all(ids.map((id) => new Promise((ok) => { const i = new Image(); i.onload = () => { COVERS[id] = i; ok(); }; i.onerror = ok; i.src = `art/${id}.jpg`; })));
export function painting(id, w = 1024, h = 576) {
  const k = `${id}${w}`;
  if (!paintCache[k]) { const c = canvas(w, h); if (!PAINTERS[id]) { const x = c.getContext('2d'); x.fillStyle = '#23253a'; x.fillRect(0, 0, w, h); if (COVERS[id]) x.drawImage(COVERS[id], 0, 0, w, h); return COVERS[id] ? (paintCache[k] = c) : c; } PAINTERS[id](c.getContext('2d', { willReadFrequently: true }), w, h); paintCache[k] = c; }
  return paintCache[k];
}

// ---- skies: a band of painted canvas from the horizon to the top of the dome ----
const skyCache = {};
export function paintSky(id, spec, bands) {
  if (skyCache[id]) return skyCache[id];
  const w = 4096, h = 1024, c = canvas(w, h), ctx = c.getContext('2d', { willReadFrequently: true }), r = rand(id.length * 7 + 3);
  // y = h is just below the horizon, y = 0 is straight up
  let flow;
  if (spec) { bands(ctx, w, h, r, spec, glow); flow = spec.flow; }
  else if (id === 'starry') {
    ctx.fillStyle = grad(ctx, 0, 0, 0, h, [[0, '#0a1344'], [0.45, '#1b3488'], [0.72, '#3f66c4'], [0.88, '#8ba6df'], [1, '#d6c48e']]);
    ctx.fillRect(0, 0, w, h);
    const ed = [];
    for (let i = 0; i < 13; i++) ed.push([(i + r() * 0.7) / 13, 0.34 + r() * 0.42, 0.045 + r() * 0.05, r() > 0.5 ? 1 : -1, 4]);
    for (const [cx, cy, rad] of ed) glow(ctx, cx * w, cy * h, rad * w * 0.32, [[0, 'rgba(176,204,255,.55)'], [1, 'rgba(110,150,235,0)']]);
    const mx = 0.36 * w, my = 0.5 * h;
    glow(ctx, mx, my, 210, [[0, '#fff8d6'], [0.24, '#fbe38c'], [0.3, 'rgba(244,208,110,.6)'], [1, 'rgba(244,208,110,0)']]);
    ed.push([0.36, 0.5, 0.09, 1, 4]);
    for (let i = 0; i < 46; i++) { const s = 14 + r() * 34; glow(ctx, r() * w, r() * h * 0.78, s, [[0, '#fffdf0'], [0.22, '#fae79a'], [0.5, 'rgba(240,210,120,.35)'], [1, 'rgba(240,210,120,0)']]); }
    flow = eddies(ed, 0.06);
  } else if (id === 'crosswalk') {
    ctx.fillStyle = grad(ctx, 0, 0, 0, h, [[0, '#3a1f55'], [0.4, '#7c3a78'], [0.66, '#d0607e'], [0.86, '#ff9f73'], [1, '#ffdca0']]);
    ctx.fillRect(0, 0, w, h);
    glow(ctx, 0.36 * w, 0.93 * h, 420, [[0, '#fffbe2'], [0.12, '#ffeeb0'], [0.3, 'rgba(255,200,120,.65)'], [1, 'rgba(255,170,110,0)']]);
    for (let i = 0; i < 60; i++) {
      const cx = r() * w, cy = h * (0.3 + r() * 0.56), cw = 160 + r() * 420, ch = 10 + r() * 26, lit = cy / h;
      for (let k = 0; k < 6; k++) { ctx.fillStyle = `rgba(${lit > 0.6 ? '255,196,150' : '190,96,140'},.22)`; ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * cw * 0.6, cy + (r() - 0.5) * ch, cw * 0.5, ch, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(86,40,96,.22)'; ctx.beginPath(); ctx.ellipse(cx, cy + ch, cw * 0.5, ch * 0.6, 0, 0, TAU); ctx.fill();
    }
    flow = (x, y) => Math.sin(x * TAU * 5 + y * 7) * 0.22 + Math.sin(x * TAU * 2) * 0.1;
  } else {
    ctx.fillStyle = grad(ctx, 0, 0, 0, h, [[0, '#1762ac'], [0.5, '#4fa3dc'], [0.82, '#a9daf0'], [1, '#fbeeb4']]);
    ctx.fillRect(0, 0, w, h);
    glow(ctx, 0.36 * w, 0.42 * h, 330, [[0, '#ffffff'], [0.16, '#fff6c4'], [0.3, 'rgba(255,236,150,.6)'], [1, 'rgba(255,236,150,0)']]);
    for (let i = 0; i < 26; i++) {
      const cx = r() * w, cy = h * (0.42 + r() * 0.42), s = 40 + r() * 70;
      for (let k = 0; k < 12; k++) { ctx.fillStyle = 'rgba(214,226,238,.35)'; ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * s * 5, cy + 16 + r() * 10, s, s * 0.3, 0, 0, TAU); ctx.fill(); }
      for (let k = 0; k < 14; k++) { ctx.fillStyle = 'rgba(255,253,246,.5)'; ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * s * 4, cy - r() * s * 0.7, s * (0.4 + r() * 0.5), s * (0.3 + r() * 0.3), 0, 0, TAU); ctx.fill(); }
    }
    flow = (x, y) => Math.sin(x * TAU * 3 + y * 4) * 0.5 + (y < 0.3 ? 0.4 : 0);
  }
  brushOver(ctx, w, h, { seed: 9, jitter: 13, flow, wrapX: true, passes: [{ n: 5200, len: 120, wid: 24, a: 0.7 }, { n: 9000, len: 74, wid: 10, a: 0.7 }] });
  skyCache[id] = c;
  return c;
}

// ---- the brush texture every surface samples ----
// R: pigment tone, G: bristle height, B: slow blotches. It tiles; the shader mixes scales so you never see it.
let brushData = null;
export function brushPixels(size = 512) {
  if (brushData) return brushData;
  const c = canvas(size, size), ctx = c.getContext('2d', { willReadFrequently: true }), r = rand(77);
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, size, size);
  ctx.lineCap = 'butt';
  for (let i = 0; i < 2300; i++) {
    const x = r() * size, y = r() * size, big = i < 700;
    const len = big ? 50 + r() * 80 : 18 + r() * 46, wid = big ? 14 + r() * 16 : 4 + r() * 9;
    const a = 0.35 + Math.sin(x / size * TAU) * 0.5 + Math.cos(y / size * TAU) * 0.5 + (r() - 0.5) * 0.7, tone = 70 + r() * 120;
    const dx = Math.cos(a) * len, dy = Math.sin(a) * len, nx = -Math.sin(a), ny = Math.cos(a), n = Math.max(3, wid / 2 | 0);
    for (let b = 0; b < n; b++) {
      const o = (b / (n - 1) - 0.5) * wid, t = (tone + (r() - 0.5) * 56) | 0, s0 = r() * 0.16, s1 = 1 - r() * 0.22;
      ctx.strokeStyle = `rgba(${t},${t},${t},.62)`; ctx.lineWidth = wid / n + 0.7;
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        const X = x + ox, Y = y + oy;
        if (X < -140 || X > size + 140 || Y < -140 || Y > size + 140) continue;
        ctx.beginPath(); ctx.moveTo(X + nx * o + dx * s0, Y + ny * o + dy * s0); ctx.lineTo(X + nx * o + dx * s1, Y + ny * o + dy * s1); ctx.stroke();
      }
    }
  }
  const img = ctx.getImageData(0, 0, size, size).data, out = new Uint8Array(size * size * 4);
  // slow blotches: a few octaves of tiling value noise
  const g = (n, sd) => { const q = rand(sd), a = Array.from({ length: n * n }, () => q()); return (u, v) => { u *= n; v *= n; const i = u | 0, j = v | 0; let f = u - i, k = v - j; f = f * f * (3 - 2 * f); k = k * k * (3 - 2 * k); const at = (x, y) => a[(y % n) * n + (x % n)]; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - k) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * k; }; };
  const n1 = g(4, 5), n2 = g(9, 6), n3 = g(23, 7);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, u = x / size, v = y / size, t = img[i];
    out[i] = t;
    out[i + 1] = (img[(y * size + ((x + 2) % size)) * 4] + t) / 2;
    out[i + 2] = (n1(u, v) * 0.55 + n2(u, v) * 0.3 + n3(u, v) * 0.15) * 255;
    out[i + 3] = 255;
  }
  brushData = { data: out, size };
  return brushData;
}

// ---- lettering for the walls ----
export function graffitiTexture(text, hue, w = 1024, h = 512, seed = 1) {
  const c = canvas(w, h), ctx = c.getContext('2d'), r = rand(seed + text.length * 13);
  ctx.save();
  ctx.translate(w / 2, h / 2); ctx.rotate(-0.05);
  let fs = h * 0.5;
  const font = () => { ctx.font = `900 italic ${fs}px "SF Pro Display", -apple-system, "Helvetica Neue", sans-serif`; };
  font(); const tw = ctx.measureText(text).width; if (tw > w * 0.84) { fs *= (w * 0.84) / tw; font(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  // overspray, a block shadow, then the fill with a cut of light along the top
  ctx.globalAlpha = 0.5; ctx.shadowColor = `hsl(${hue + 30},85%,60%)`; ctx.shadowBlur = h * 0.12; ctx.fillStyle = `hsl(${hue + 30},80%,55%)`; ctx.fillText(text, 0, 0);
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  for (let i = 14; i > 0; i--) { ctx.fillStyle = `hsl(${hue + 180},45%,${14 + i * 0.4}%)`; ctx.fillText(text, i * h * 0.0052, i * h * 0.0062); }
  ctx.lineWidth = h * 0.05; ctx.strokeStyle = '#0d0d16'; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = grad(ctx, 0, -fs * 0.45, 0, fs * 0.45, [[0, `hsl(${hue + 50},95%,82%)`], [0.48, `hsl(${hue + 20},85%,66%)`], [0.5, `hsl(${hue},85%,56%)`], [1, `hsl(${hue - 25},80%,48%)`]]);
  ctx.fillText(text, 0, 0);
  ctx.lineWidth = h * 0.009; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeText(text, -h * 0.004, -h * 0.005);
  ctx.restore();
  for (let i = 0; i < 16; i++) {
    const x = w * (0.12 + r() * 0.76), y = h * (0.6 + r() * 0.08), l = h * (0.05 + r() * 0.2);
    ctx.strokeStyle = `hsl(${hue + (r() - 0.5) * 40},80%,58%)`; ctx.lineWidth = 3 + r() * 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + l); ctx.stroke();
  }
  for (let i = 0; i < 240; i++) { ctx.fillStyle = `hsla(${hue + r() * 60},85%,68%,${r() * 0.6})`; ctx.beginPath(); ctx.arc(w * r(), h * (0.15 + r() * 0.7), r() * 3.2, 0, TAU); ctx.fill(); }
  return c;
}

// ---- paint splats: a 2 by 2 sheet, white on clear ----
export function splatSheet(size = 512) {
  const c = canvas(size, size), ctx = c.getContext('2d'), q = size / 2;
  ctx.fillStyle = '#fff';
  for (let k = 0; k < 4; k++) {
    const r = rand(90 + k), cx = (k % 2) * q + q / 2, cy = (k >> 1) * q + q / 2;
    ctx.save(); ctx.beginPath(); ctx.rect((k % 2) * q + 2, (k >> 1) * q + 2, q - 4, q - 4); ctx.clip();
    ctx.beginPath();
    const n = 26, lobes = Array.from({ length: n }, () => 0.17 + r() * 0.1 + (r() > 0.72 ? 0.12 : 0));
    for (let i = 0; i <= n * 6; i++) { const a = (i / (n * 6)) * TAU, f = (i / 6) % n, i0 = f | 0, t = f - i0, s = t * t * (3 - 2 * t); const rr = (lobes[i0] * (1 - s) + lobes[(i0 + 1) % n] * s) * q; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    ctx.fill();
    for (let i = 0; i < 34; i++) { const a = r() * TAU, d = q * (0.24 + r() * 0.22), s = q * (0.006 + r() * r() * 0.034); ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s * (1 + r() * 1.6), s, a, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 4; i++) { const x = cx + (r() - 0.5) * q * 0.3, l = q * (0.12 + r() * 0.2), t = q * (0.012 + r() * 0.012); ctx.fillRect(x - t / 2, cy, t, q * 0.12 + l); ctx.beginPath(); ctx.arc(x, cy + q * 0.12 + l, t * 0.9, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  return c;
}
