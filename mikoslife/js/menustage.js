// ============================================================================
//  The main menu's own stage (2026-12-14, the owner: the menu its own scene, not the game showing through). The flat at dusk,
//  painted on one small 2D canvas: Miko asleep, curled on the window seat, breathing; rain on the glass, drops running down;
//  the city out there soft and out of focus, a car's lights passing below; the lamp's warm glow, a string of little lights.
//  (2026-12-14, the owner: "bring back the loading screen with the music ... then the main menu, full screen") the film and the
//  intro song are the loading screen again; the first key brings the menu, and this scene fades up over the film (inside
//  #loading) while the guitar takes over from the song. The game loop idles while it shows (main.js tick: __mstageIdle). It fades
//  out with #loading as the game starts and lets go of everything. From inside the game (ESC menu → Main menu) it comes up on
//  its own layer over the town. Its music: js/menumusic.js.
// ============================================================================
import { startMenuMusic, stopMenuMusic } from './menumusic.js';

const OFF = /[?&]record\b/.test(location.search);
const VW = 1600, VH = 900;/* (the painting's own size: it covers the screen, kept on the window) */
const PANES = [[792, 152, 316, 466], [1132, 152, 316, 466]];/* x, y, w, h: the two panes */
const WIN = [760, 120, 720, 520];
const INK = '#07070f';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = document.createElement('style'); css.textContent = `
#mstage{position:absolute;inset:0;width:100%;height:100%;z-index:0;display:block;transform:scale(1.035) translate(var(--px,0),var(--py,0));transition:transform 1.2s cubic-bezier(.2,.7,.2,1)}
#mstagewrap{position:fixed;inset:0;z-index:59;background:#0b0c18;opacity:0;transition:opacity .6s ease;pointer-events:none}
#mstagewrap.on{opacity:1}#mstagewrap.out{opacity:0;transition:opacity 1.2s ease}
#mstagewrap:not(.boot) #mstage{transform:none}
#mstagewrap.boot{position:absolute;z-index:3;transition:opacity 1.6s ease}/* (over the film and its bars, under the title as it fades) */
body.mstageon #achtoast,body.mstageon #toast{visibility:hidden!important}
@media (prefers-reduced-motion:reduce){#mstage{transform:none;transition:none}}`;
document.head.appendChild(css);

const ST = { cv: null, g: null, raf: 0, mode: '', wrap: null, L: null, t0: 0, last: 0, w: 0, h: 0, s: 1, ox: 0, oy: 0, idle: false, ending: false, musicOut: false };
let rnd = Math.random;
const R = (a, b) => a + (b - a) * rnd();

// ------------------------------------------------------------------ the static layers (made once per size)
function layer(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
function inked(g, path, fill, lw = 2.6) { g.fillStyle = fill; g.fill(path); g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(path); }
function rr(x, y, w, h, r) { const p = new Path2D(); p.roundRect ? p.roundRect(x, y, w, h, r) : p.rect(x, y, w, h); return p; }

/* outside: the sky going dark, the mountain and its cross, the roofs, a thousand windows, all of it out of focus through wet glass */
function paintOutside(g) {
  const sky = g.createLinearGradient(0, 140, 0, 640);
  sky.addColorStop(0, '#11143a'); sky.addColorStop(0.42, '#262757'); sky.addColorStop(0.7, '#4c3c66'); sky.addColorStop(0.86, '#8a5a62'); sky.addColorStop(1, '#b8775e');
  g.fillStyle = sky; g.fillRect(760, 120, 720, 520);
  rnd = mulberry(7);
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(190,150,170,${R(0.03, 0.07)})`; g.beginPath(); g.ellipse(R(780, 1460), R(180, 360), R(80, 200), R(10, 26), 0, 0, 7); g.fill(); }/* (clouds, lit from under by the town) */
  g.fillStyle = '#272648'; g.beginPath(); g.moveTo(780, 520); g.bezierCurveTo(880, 470, 960, 432, 1040, 430); g.bezierCurveTo(1130, 428, 1210, 470, 1300, 520); g.closePath(); g.fill();/* (the mountain) */
  for (let x = 770; x < 1480;) { const w = R(22, 64), top = R(400, 512), tall = rnd() < 0.12; const y = tall ? top - R(40, 90) : top;
    g.fillStyle = rnd() < 0.5 ? '#1d1c3b' : '#211f40'; g.fillRect(x, y, w, 640 - y);
    for (let wy = y + 6; wy < 600; wy += 9) for (let wx = x + 4; wx < x + w - 4; wx += 7) if (rnd() < 0.16) { g.fillStyle = rnd() < 0.8 ? `rgba(240,190,110,${R(0.35, 0.8)})` : `rgba(170,200,240,${R(0.3, 0.6)})`; g.fillRect(wx, wy, 3, 4); }
    x += w + R(-4, 6); }
  for (let x = 770; x < 1480;) { const w = R(60, 140), y = R(548, 590); g.fillStyle = '#121229'; g.fillRect(x, y, w, 640 - y);
    if (rnd() < 0.4) { g.fillRect(x + w * 0.3, y - 14, 10, 14); }
    if (rnd() < 0.18) { g.fillRect(x + w * 0.6, y - 34, 22, 20); g.fillRect(x + w * 0.6 + 4, y - 14, 3, 14); g.fillRect(x + w * 0.6 + 15, y - 14, 3, 14); }/* (a water tower) */
    for (let i = 0; i < 3; i++) if (rnd() < 0.6) { g.fillStyle = `rgba(245,185,100,${R(0.4, 0.85)})`; g.fillRect(x + R(6, w - 16), y + R(10, 40), 9, 11); g.fillStyle = '#121229'; }
    x += w; }
}
/* the room: the wall, the window's frame, the seat, the lamp, the plant, the mug (the panes cut out: the outside shows through) */
function paintRoom(g) {
  const wall = g.createLinearGradient(0, 0, VW, 0); wall.addColorStop(0, '#0c0d1d'); wall.addColorStop(0.45, '#15152c'); wall.addColorStop(1, '#1a1a33');
  g.fillStyle = wall; g.fillRect(0, 0, VW, VH);
  let rg = g.createRadialGradient(620, 420, 10, 620, 420, 620); rg.addColorStop(0, 'rgba(240,170,90,.26)'); rg.addColorStop(0.5, 'rgba(200,120,70,.08)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, VW, VH);
  rg = g.createRadialGradient(1120, 420, 100, 1120, 420, 640); rg.addColorStop(0, 'rgba(110,120,200,.10)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, VW, VH);
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; for (let x = 20; x < VW; x += 46) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 760); g.stroke(); }/* (old wallpaper stripes, barely) */
  g.fillStyle = '#0a0b16'; g.fillRect(0, 760, VW, VH - 760);
  g.fillStyle = 'rgba(232,170,90,.06)'; g.beginPath(); g.ellipse(620, 800, 360, 40, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.5; for (let y = 790; y < 900; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(VW, y); g.stroke(); }/* (the floorboards) */
  /* a picture on the wall: a little gold greyhound drawn in one line, like the title's */
  inked(g, rr(300, 250, 150, 112, 3), '#221d33', 3); g.fillStyle = '#e9e0cc'; g.globalAlpha = 0.14; g.fillRect(312, 262, 126, 88); g.globalAlpha = 1;
  g.save(); g.translate(318, 278); g.scale(0.74, 0.74); g.strokeStyle = 'rgba(232,182,100,.6)'; g.lineWidth = 2; g.stroke(new Path2D(HOUND)); g.restore();
  /* the window: the panes cut out, then the frame */
  g.save(); g.globalCompositeOperation = 'destination-out'; PANES.forEach(([x, y, w, h]) => g.fillRect(x, y, w, h)); g.restore();
  const fr = new Path2D(); fr.rect(WIN[0], WIN[1], WIN[2], WIN[3]); PANES.forEach(([x, y, w, h]) => fr.rect(x, y, w, h));
  const fg = g.createLinearGradient(760, 0, 1480, 0); fg.addColorStop(0, '#4a3c44'); fg.addColorStop(0.25, '#2e2a46'); fg.addColorStop(1, '#25223d');
  g.fillStyle = fg; g.fill(fr, 'evenodd'); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(fr);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; PANES.forEach(([x, y, w, h]) => { g.beginPath(); g.moveTo(x, y + h * 0.42); g.lineTo(x + w, y + h * 0.42); g.stroke(); });/* (the old sash rails) */
  g.fillStyle = 'rgba(245,190,120,.22)'; g.fillRect(762, 122, 4, 516);
  /* the string of little lights over the window (lit each frame) */
  g.strokeStyle = 'rgba(10,10,20,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(720, 108); for (let i = 0; i <= 14; i++) { const x = 720 + i * 57.1, y = 108 + Math.sin(i / 14 * Math.PI) * 26 + (i % 2) * 8; g.lineTo(x, y); } g.stroke();
  /* the seat under the window: its top, its face, a cushion, the blanket where she sleeps */
  inked(g, new Path2D('M730 640 L1510 640 L1500 670 L740 670 Z'), '#3b3352');
  inked(g, new Path2D('M740 670 L1500 670 L1500 762 L740 762 Z'), '#1e1b33');
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(740, 670, 760, 10);
  inked(g, rr(772, 606, 690, 40, 16), '#2b4458');
  g.fillStyle = 'rgba(160,190,230,.12)'; g.fillRect(790, 610, 650, 6);
  inked(g, new Path2D('M980 640 C990 612 1030 598 1100 600 C1180 596 1260 600 1320 612 C1350 620 1356 636 1344 644 L990 646 Z'), '#8c6a3e');
  g.strokeStyle = 'rgba(40,25,10,.35)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(1010 + i * 46, 642); g.quadraticCurveTo(1020 + i * 46, 620, 1040 + i * 46, 606); g.stroke(); }/* (the knit) */
  /* the plant, the books and the mug */
  inked(g, new Path2D('M806 566 L860 566 L852 612 L814 612 Z'), '#7d4632');
  [[830, 560, -0.9, 46], [836, 556, -0.3, 54], [842, 560, 0.4, 50], [826, 566, -1.4, 40], [848, 566, 1.0, 44]].forEach(([x, y, a, l]) => { const p = new Path2D(); g.save(); g.translate(x, y); g.rotate(a); p.ellipse(0, -l / 2, l * 0.26, l / 2, 0, 0, 7); inked(g, p, '#23443a', 2); g.strokeStyle = 'rgba(120,170,140,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -l + 6); g.stroke(); g.restore(); });
  inked(g, rr(1356, 590, 70, 14, 2), '#5a3242', 2); inked(g, rr(1362, 576, 60, 14, 2), '#2e4a62', 2);
  inked(g, rr(1386, 540, 30, 36, 5), '#d8cbb0', 2.2); g.lineWidth = 2.2; g.strokeStyle = INK; g.beginPath(); g.arc(1418, 558, 9, -1.2, 1.2); g.stroke();
  /* the lamp on its stool: the shade glows (each frame), the base and the cord */
  inked(g, new Path2D('M560 560 L680 560 L672 590 L568 590 Z'), '#2a2438'); inked(g, new Path2D('M578 590 L662 590 L660 760 L580 760 Z'), '#17152a');
  inked(g, new Path2D('M606 474 L634 474 L640 560 L600 560 Z'), '#3a3046');
  const sh = new Path2D('M562 384 L678 384 L700 476 L540 476 Z'); const sg = g.createLinearGradient(540, 380, 700, 476); sg.addColorStop(0, '#f6d08e'); sg.addColorStop(0.6, '#e8b664'); sg.addColorStop(1, '#c98a4e'); inked(g, sh, sg, 3);
  g.strokeStyle = 'rgba(10,10,20,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(620, 760); g.bezierCurveTo(600, 800, 520, 790, 470, 830); g.stroke();
}
const HOUND = 'M10 40 C20 44 26 40 34 34 C50 26 74 26 90 30 C98 28 104 22 108 16 L114 14 C118 14 126 16 140 20 L138 23 C128 24 120 24 114 26 C110 32 106 38 102 44 C108 52 116 60 126 70 L124 73 C112 64 104 56 96 48 C88 52 76 52 64 46 C58 52 48 58 34 64 L33 61 C44 54 52 48 56 42 M110 16 L104 12 L108 18';

/* a soft round light, one per colour, drawn small and scaled */
function sprite(col) { const c = layer(64, 64), g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, col.replace('A', '1')); rg.addColorStop(0.35, col.replace('A', '.55')); rg.addColorStop(1, col.replace('A', '0')); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); return c; }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function build() {
  const cv = ST.cv, w = ST.w, h = ST.h, s = ST.s = Math.max(w / VW, h / VH) * 1.08, wide = w / h > 1.1;/* (the menu is full screen: on a wide screen it sits on the wall, left; the window keeps the right half. On a tall one Miko is centred under it) */
  ST.ox = Math.min(0, Math.max(w - VW * s, wide ? w * 0.52 - 760 * s : w * 0.5 - 1150 * s)); ST.oy = Math.min(0, Math.max(h - VH * s, h * 0.56 - 500 * s));
  cv.width = w; cv.height = h; const L = ST.L || (ST.L = {});
  const set = g => g.setTransform(s, 0, 0, s, ST.ox, ST.oy);
  /* outside: painted sharp, then laid down through a blur (the focus is on the room) */
  const raw = layer(w, h), rg = raw.getContext('2d'); set(rg); paintOutside(rg);
  L.out = layer(w, h); const og = L.out.getContext('2d'); og.filter = `blur(${Math.max(1.5, 5 * s).toFixed(1)}px)`; og.drawImage(raw, 0, 0); og.filter = 'none'; raw.width = raw.height = 0;
  L.room = layer(w, h); const g = L.room.getContext('2d'); set(g); paintRoom(g);
  /* the glass: its drops live on their own layer (the runners wipe paths through them) */
  L.glass = layer(w, h); L.gg = L.glass.getContext('2d'); set(L.gg);
  rnd = Math.random; for (let i = 0; i < 360; i++) dropOn(L.gg);
  if (!L.spr) L.spr = { gold: sprite('rgba(246,196,120,A)'), warm: sprite('rgba(255,150,90,A)'), cool: sprite('rgba(170,200,255,A)'), pink: sprite('rgba(240,120,170,A)'), teal: sprite('rgba(90,210,200,A)'), white: sprite('rgba(255,240,220,A)'), red: sprite('rgba(255,60,50,A)') };
  if (!L.bokeh) { rnd = mulberry(11); const K = ['gold', 'gold', 'gold', 'warm', 'cool', 'white', 'pink', 'teal']; L.bokeh = [];
    for (let i = 0; i < 52; i++) { const p = PANES[i % 2]; L.bokeh.push({ x: R(p[0] - 10, p[0] + p[2] + 10), y: R(400, 640), r: R(5, 20), k: K[Math.floor(rnd() * K.length)], a: R(0.15, 0.5), ph: R(0, 7), sp: R(0.2, 1.1) }); }
    L.streaks = []; for (let i = 0; i < 80; i++) L.streaks.push({ x: R(780, 1470), y: R(140, 640), l: R(14, 30), v: R(700, 1000) });
    L.dust = []; for (let i = 0; i < 14; i++) L.dust.push({ x: R(470, 780), y: R(300, 700), ph: R(0, 7), sp: R(0.05, 0.16) });
    L.run = []; L.nextRun = 0; L.car = { t: -1, next: 4 }; L.twitch = 9; rnd = Math.random; }
}
/* a drop sitting on the glass: a dark rim under, the lit body, a bright point */
function dropOn(g, x, y, r) {
  const p = PANES[rnd() < 0.5 ? 0 : 1]; x = x ?? R(p[0] + 3, p[0] + p[2] - 3); y = y ?? R(p[1] + 3, p[1] + p[3] - 3); r = r ?? (rnd() < 0.85 ? R(0.8, 2.2) : R(2.2, 3.6));
  g.fillStyle = 'rgba(8,8,24,.32)'; g.beginPath(); g.ellipse(x, y + r * 0.25, r, r * 0.95, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(236,214,186,.17)'; g.beginPath(); g.ellipse(x, y, r * 0.92, r * 0.86, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,240,214,.6)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, Math.max(0.35, r * 0.26), 0, 7); g.fill();
}
const inPane = (x, y) => PANES.some(([px, py, w, h]) => x > px && x < px + w && y > py && y < py + h);

// ------------------------------------------------------------------ each frame
function frame(now) {
  if (!ST.cv) return; ST.raf = requestAnimationFrame(frame);
  if (ST.mode === 'boot') { const ld = document.getElementById('loading'); if (document.body.classList.contains('playing') && !ST.musicOut) { ST.musicOut = true; stopMenuMusic(2.4); } if (!ld || ld.style.display === 'none') return dispose(); }
  if (now - ST.last < 31) return;/* (thirty a second is plenty for rain and breathing) */
  const dt = Math.min(0.1, (now - (ST.last || now)) / 1000), t = (now - ST.t0) / 1000; ST.last = now;
  const cv = ST.cv; if (cv.clientWidth && (Math.abs(target(cv.clientWidth) - ST.w) > 2 || Math.abs(target(cv.clientHeight, 1) - ST.h) > 2)) { ST.w = target(cv.clientWidth); ST.h = target(cv.clientHeight, 1); build(); }
  const g = ST.g, L = ST.L, s = ST.s; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.drawImage(L.out, 0, 0);
  g.setTransform(s, 0, 0, s, ST.ox, ST.oy);
  /* the town's lights, breathing a little; a car's lights passing below now and then; a red light on a far mast */
  g.globalCompositeOperation = 'lighter';
  for (const b of L.bokeh) { g.globalAlpha = b.a * (0.72 + 0.28 * Math.sin(t * b.sp + b.ph)); g.drawImage(L.spr[b.k], b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); }
  const car = L.car; if (car.t < 0 && t > car.next) { car.t = 0; car.dir = rnd() < 0.5 ? 1 : -1; car.y = R(600, 626); car.dur = R(5, 8); }
  if (car.t >= 0) { car.t += dt; const u = car.t / car.dur, x = car.dir > 0 ? 740 + u * 780 : 1520 - u * 780, fade = Math.sin(Math.PI * Math.min(1, u));
    g.globalAlpha = 0.55 * fade; g.drawImage(L.spr.white, x - 18, car.y - 18, 36, 36); g.drawImage(L.spr.white, x + 22 * car.dir - 18, car.y - 18, 36, 36);
    g.globalAlpha = 0.18 * fade; g.drawImage(L.spr.gold, x - 90, car.y - 40, 200, 80);/* (the wet street lit under them) */
    if (u >= 1) { car.t = -1; car.next = t + R(9, 17); } }
  g.globalAlpha = 0.35 + 0.35 * (Math.sin(t * 2.2) > 0.6 ? 1 : 0); g.drawImage(L.spr.red, 1236, 384, 12, 12);
  g.globalAlpha = 0.75; g.drawImage(L.spr.gold, 1002, 404, 14, 14); g.globalAlpha = 0.18; g.drawImage(L.spr.gold, 988, 390, 42, 42);/* (the cross on the mountain) */
  g.globalCompositeOperation = 'source-over';
  /* rain falling outside, past the glass */
  g.globalAlpha = 0.09; g.strokeStyle = '#dcd6f0'; g.lineWidth = 1; g.beginPath();
  for (const r of L.streaks) { r.y += r.v * dt; if (r.y > 650) { r.y = 130 + R(0, 20); r.x = R(780, 1470); } g.moveTo(r.x, r.y); g.lineTo(r.x - r.l * 0.12, r.y + r.l); }
  g.stroke(); g.globalAlpha = 1;
  /* the glass: new drops landing, the runners sliding down and wiping their path */
  const gg = L.gg; if (!RM || rnd() < 0.3) { let n = dt * 14; while (n > 0) { if (rnd() < n) dropOn(gg); n -= 1; } }
  if (t > L.nextRun && L.run.length < (RM ? 2 : 7)) { const p = PANES[rnd() < 0.5 ? 0 : 1]; L.run.push({ x: R(p[0] + 8, p[0] + p[2] - 8), y: R(p[1] + 4, p[1] + p[3] * 0.5), r: R(2.4, 4.2), v: 0, hold: R(0, 1.2), drift: R(-1, 1) }); L.nextRun = t + R(0.8, 2.6); }
  for (let i = L.run.length - 1; i >= 0; i--) { const d = L.run[i];
    if (d.hold > 0) d.hold -= dt; else { d.v = Math.min(140, d.v + R(60, 260) * dt); if (rnd() < dt * 0.6) { d.hold = R(0.1, 0.8); d.v = 0; } }
    const dy = d.v * dt; if (dy > 0) { d.x += d.drift * dy * 0.06 + R(-0.4, 0.4) * Math.min(1, dy); d.y += dy;
      gg.save(); gg.globalCompositeOperation = 'destination-out'; gg.beginPath(); gg.ellipse(d.x, d.y, d.r * 1.15, d.r * 1.6, 0, 0, 7); gg.fill(); gg.restore();
      if (rnd() < dy * 0.08) dropOn(gg, d.x + R(-0.6, 0.6), d.y - d.r * 2.2, R(0.5, 1.1)); }
    if (!inPane(d.x, d.y)) L.run.splice(i, 1); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(L.glass, 0, 0); g.setTransform(s, 0, 0, s, ST.ox, ST.oy);
  for (const d of L.run) { g.fillStyle = 'rgba(8,8,24,.38)'; g.beginPath(); g.ellipse(d.x, d.y + d.r * 0.3, d.r, d.r * 1.3, 0, 0, 7); g.fill();
    const lg = g.createRadialGradient(d.x, d.y + d.r * 0.4, 0, d.x, d.y, d.r * 1.2); lg.addColorStop(0, 'rgba(246,200,140,.55)'); lg.addColorStop(1, 'rgba(200,190,220,.12)'); g.fillStyle = lg; g.beginPath(); g.ellipse(d.x, d.y, d.r * 0.92, d.r * 1.2, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,245,225,.8)'; g.beginPath(); g.arc(d.x - d.r * 0.32, d.y - d.r * 0.5, d.r * 0.24, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(150,160,210,.035)'; PANES.forEach(([x, y, w, h]) => g.fillRect(x, y, w, h));/* (the glass itself) */
  /* the room, then Miko, then the lamp's light over it all */
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(L.room, 0, 0); g.setTransform(s, 0, 0, s, ST.ox, ST.oy);
  drawMiko(g, t, dt);
  /* the rain's shadows running down the cushion and her back (the window's light through the wet glass) */
  g.save(); g.beginPath(); g.rect(776, 560, 688, 88); g.clip(); g.fillStyle = 'rgba(10,12,40,.10)';
  for (const d of L.run) { const y = 560 + (d.y - 152) * 0.19; g.beginPath(); g.ellipse(d.x + 10, y, d.r * 1.6, d.r * 2.4, 0, 0, 7); g.fill(); g.fillRect(d.x + 9, y - 20, 2.5, 20); }
  g.restore();
  const fl = 1 + 0.025 * Math.sin(t * 7.3) * Math.sin(t * 2.1);/* (the bulb's own small life) */
  g.globalCompositeOperation = 'lighter';
  let lg = g.createRadialGradient(620, 430, 20, 620, 430, 420 * fl); lg.addColorStop(0, 'rgba(255,190,110,.20)'); lg.addColorStop(0.4, 'rgba(240,150,80,.07)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(180, 0, 900, 900);
  g.globalAlpha = 0.5 * fl; g.drawImage(L.spr.gold, 560, 400, 120, 80); g.globalAlpha = 1;
  for (let i = 0; i <= 14; i++) { const x = 720 + i * 57.1, y = 108 + Math.sin(i / 14 * Math.PI) * 26 + (i % 2) * 8 + 4, k = 0.75 + 0.25 * Math.sin(t * 0.9 + i * 1.7);
    g.globalAlpha = 0.9 * k; g.drawImage(L.spr.gold, x - 5, y - 5, 10, 10); g.globalAlpha = 0.22 * k; g.drawImage(L.spr.warm, x - 22, y - 22, 44, 44); }
  g.globalAlpha = 1;
  for (const d of L.dust) { const x = d.x + Math.sin(t * d.sp + d.ph) * 30, y = d.y - ((t * d.sp * 40) % 360) + 120; g.globalAlpha = 0.25 * Math.max(0, Math.sin(t * d.sp * 3 + d.ph)); g.drawImage(L.spr.white, x - 2, y - 2, 4, 4); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
const target = (v, isH) => Math.round(Math.min(v, isH ? 1000 : 1600) * (innerWidth < 900 ? 0.75 : 1));

/* Miko, curled up asleep the way greyhounds do: the back a round hill, the hind leg folded at the end of it, the head laid along
   the front with the nose toward the tail, the tail round under the nose, the teal collar; the back rises with each breath */
function drawMiko(g, t, dt) {
  const L = ST.L, br = Math.sin(t * Math.PI * 2 / 4.6), b = 0.5 + 0.5 * br;/* (a slow breath, ~13 a minute) */
  L.twitch -= dt; let ear = 0; if (L.twitch < 0) { if (L.twitch < -0.5) L.twitch = R(14, 30); else ear = Math.sin((L.twitch + 0.5) / 0.5 * Math.PI) * 0.22; }
  g.save(); g.translate(1150, 634); g.scale(1.22, 1.22); g.lineJoin = 'round'; g.lineCap = 'round';
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(4, 1, 138, 10, 0, 0, 7); g.fill();
  /* the back and the folded hind leg (breathing lifts them) */
  g.save(); g.scale(1, 1 + 0.04 * b);
  const body = new Path2D('M-116 0 C-122 -30 -100 -62 -56 -78 C-14 -92 50 -90 90 -66 C122 -46 128 -14 116 0 Z');
  const bg = g.createLinearGradient(0, -92, 0, 0); bg.addColorStop(0, '#dc9d6a'); bg.addColorStop(0.55, '#c07c50'); bg.addColorStop(1, '#94583a'); inked(g, body, bg, 3);
  g.strokeStyle = 'rgba(7,7,15,.6)'; g.lineWidth = 2; g.stroke(new Path2D('M40 -2 C30 -34 48 -66 86 -64'));/* (the thigh's line) */
  g.fillStyle = 'rgba(236,176,124,.32)'; g.beginPath(); g.ellipse(80, -36, 34, 26, -0.3, 0, 7); g.fill();
  g.strokeStyle = 'rgba(170,190,240,.42)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-90, -60); g.bezierCurveTo(-40, -92, 40, -92, 96, -62); g.stroke();/* (the window's cool light along her back) */
  g.strokeStyle = 'rgba(80,40,25,.32)'; g.lineWidth = 1.4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-26 + i * 15, -76); g.quadraticCurveTo(-18 + i * 15, -60, -26 + i * 15, -46); g.stroke(); }/* (her ribs, a greyhound's) */
  g.restore();
  /* the hind paw, tucked along the bottom */
  let p = new Path2D('M112 -6 C96 -2 76 -2 58 -4'); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(p); g.strokeStyle = '#c9895c'; g.lineWidth = 8; g.stroke(p);
  /* the tail, round the front and under her nose */
  p = new Path2D('M118 -2 C110 8 70 10 30 8 C0 7 -10 4 -16 -2'); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(p); g.strokeStyle = '#b8764c'; g.lineWidth = 5; g.stroke(p);
  /* a front paw peeking out under the head */
  p = new Path2D('M-84 -6 C-60 -4 -40 -3 -26 -4'); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(p); g.strokeStyle = '#cf9062'; g.lineWidth = 7; g.stroke(p);
  /* the neck and collar, then the head along the front, the nose toward her tail; it rises a hair with each breath */
  g.save(); g.translate(0, -1.8 * b);
  const neck = new Path2D('M-112 -8 C-118 -34 -100 -52 -80 -54 C-70 -40 -68 -22 -72 -6 Z'); inked(g, neck, '#b67448', 3);
  g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(-104, -46); g.quadraticCurveTo(-90, -30, -96, -10); g.stroke();
  g.strokeStyle = '#2fa39a'; g.lineWidth = 6.5; g.beginPath(); g.moveTo(-104, -46); g.quadraticCurveTo(-90, -30, -96, -10); g.stroke();
  g.fillStyle = '#e8b664'; g.beginPath(); g.arc(-93, -12, 3.4, 0, 7); g.fill(); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke();/* (the collar and its little tag) */
  g.save(); g.rotate(0.015 * br);
  const head = new Path2D('M-92 -30 C-94 -50 -70 -58 -48 -54 C-30 -50 -14 -38 4 -26 C14 -20 16 -12 8 -10 C-14 -6 -50 -6 -76 -10 C-88 -12 -92 -20 -92 -30 Z');
  const hg = g.createLinearGradient(0, -58, 0, -6); hg.addColorStop(0, '#e2a472'); hg.addColorStop(1, '#a9693f'); inked(g, head, hg, 3);
  g.fillStyle = INK; g.beginPath(); g.ellipse(8, -16, 5.2, 4.2, 0.4, 0, 7); g.fill();/* (the nose) */
  g.strokeStyle = 'rgba(7,7,15,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-4, -12); g.quadraticCurveTo(-14, -9, -26, -10); g.stroke();/* (the mouth) */
  g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-42, -38); g.quadraticCurveTo(-35, -33, -27, -36); g.stroke();/* (the eye, shut) */
  g.save(); g.translate(-70, -48); g.rotate(0.15 - ear); inked(g, new Path2D('M0 0 C-10 -10 -26 -12 -38 -4 C-26 -2 -14 2 -8 8 Z'), '#8a5236', 2.2); g.restore();/* (a rose ear, folded back; it twitches now and then) */
  g.strokeStyle = 'rgba(255,220,170,.38)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-60, -52); g.quadraticCurveTo(-36, -50, -14, -36); g.stroke();
  g.restore(); g.restore();
  g.restore();
}

// ------------------------------------------------------------------ up and down
function begin(parent, mode) {
  ST.cv = document.createElement('canvas'); ST.cv.id = 'mstage'; ST.cv.setAttribute('aria-hidden', 'true'); parent.prepend(ST.cv);
  ST.g = ST.cv.getContext('2d', { alpha: false }); ST.mode = mode; ST.t0 = performance.now(); ST.last = 0; ST.w = target(parent.clientWidth || innerWidth); ST.h = target(parent.clientHeight || innerHeight, 1); ST.musicOut = false;
  build(); document.body.classList.add('mstageon'); cancelAnimationFrame(ST.raf); ST.raf = requestAnimationFrame(frame);
}
function dispose() {
  cancelAnimationFrame(ST.raf); ST.raf = 0; const L = ST.L;
  if (L) { ['out', 'room', 'glass'].forEach(k => { if (L[k]) { L[k].width = L[k].height = 0; } }); if (L.spr) Object.values(L.spr).forEach(c => { c.width = c.height = 0; }); }
  ST.L = null; if (ST.cv) { ST.cv.width = ST.cv.height = 0; ST.cv.remove(); } ST.cv = null; ST.g = null; ST.mode = ''; ST.idle = false;
  if (ST.wrap) { ST.wrap.remove(); ST.wrap = null; } document.body.classList.remove('mstageon');
}
/* (from inside the game: ESC menu → Main menu) its own layer over the town, the game held still under it */
export function showStage(mode = 'game') {
  if (OFF) return; if (mode === 'boot') return bootStage(); if (ST.wrap && ST.mode === 'boot') return; if (ST.wrap) { ST.wrap.classList.remove('out'); ST.wrap.classList.add('on'); ST.idle = true; startMenuMusic(); return; }
  if (ST.mode) return;
  const w = ST.wrap = document.createElement('div'); w.id = 'mstagewrap'; document.body.appendChild(w); begin(w, 'game');
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('on'))); setTimeout(() => { if (ST.wrap === w && !w.classList.contains('out')) ST.idle = true; }, 650);
  startMenuMusic(); duckGame(true);
}
export function hideStage() {
  const w = ST.wrap; if (!w || ST.mode === 'boot' || w.classList.contains('out')) return; ST.idle = false;/* (the start's scene goes with #loading) */ w.classList.add('out'); stopMenuMusic(1.2); duckGame(false);
  setTimeout(() => { if (ST.wrap === w && w.classList.contains('out')) dispose(); }, 1300);
}
/* the game's own sound steps back under the menu's song, and comes back after */
function duckGame(on) { import('./audio.js').then(({ AU }) => { const c = AU.ctx, g = AU.gate; if (!c || !g || AU.held) return; const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(on ? 0 : 1, t + (on ? 0.6 : 1.2)); }).catch(() => {}); }
export const stageUp = () => !!ST.mode;
/* main.js tick: nothing to update or draw while the stage hides the town (before the start; or fully up over a held game) */
export function stageIdle(started) { return ST.mode === 'boot' ? !started : ST.mode === 'game' ? ST.idle : false; }
window.__mstageIdle = stageIdle;
window.__mstage = { stageUp, showStage, hideStage, state: () => ({ mode: ST.mode, idle: ST.idle, w: ST.w, h: ST.h, runners: ST.L ? ST.L.run.length : 0 }) };

/* the menu at the start (the first key): the scene fades up over the film, inside #loading (so it fades with it into the game), and the
   guitar comes in as the intro song bows out (the song let go for good: no key or switch can start it again under the menu) */
function bootStage() {
  const ld = document.getElementById('loading'); if (ST.mode || !ld || ld.style.display === 'none' || document.body.classList.contains('playing')) return;
  const w = ST.wrap = document.createElement('div'); w.id = 'mstagewrap'; w.className = 'boot'; ld.appendChild(w); begin(w, 'boot');
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('on')));
  const v = document.getElementById('introVid'); setTimeout(() => { if (ST.wrap === w && v && !document.body.classList.contains('playing')) v.pause(); }, 1900);/* (the film under a covered scene: no need to decode it) */
  startMenuMusic(); songOut(2.6);
}
function songOut(sec) {
  const a = document.getElementById('introMusic'); if (!a) return; window.__introOver = true;/* (a late media.json answer won't set it again: index.html) */
  const bye = () => { a.pause(); a.removeAttribute('src'); try { a.load(); } catch (e) {} };
  if (a.paused || !a.currentSrc) return bye(); const v0 = a.volume, t0 = performance.now();
  const iv = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / (sec * 1000)); a.volume = Math.max(0, v0 * Math.cos(u * Math.PI / 2)); if (u >= 1) { clearInterval(iv); bye(); a.volume = v0; } }, 40);
}
