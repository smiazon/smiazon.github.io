// UNSHOT, the side game. The last minute of somebody's killcam, played backwards. Glass leaps up off the floor and becomes a lens,
// a bullet backs out of it, comes off the brass, and wants its barrel. Stand where the shot was taken from and point the gun
// back up the line, and it never happened. Miss three and the tape jams.
import { audio } from './audio.js';
import { canvas as sheet, brushOver, rand } from './art.js';
import { store } from './store.js';
import { pad } from './pad.js';

const W = 1280, H = 720, FLOOR = 610, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), D = Math.PI / 180;
const LEDGES = [[0, FLOOR, W, 200], [96, 478, 250, 22], [934, 478, 250, 22], [505, 392, 270, 22]];
const FONT = '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
// the day comes back: dusk, then late afternoon, then noon
const SKY = [['#1c1f4e', '#6b3f78', '#e2725b', '#ffc27a'], ['#3b6fb0', '#8fb6cf', '#f3c98b', '#ffe3ae'], ['#1f7fc4', '#58aee0', '#a9dbe8', '#e8f4e4']], WALLS = [['#241f3d', '#3a2d52', '#17152b'], ['#6a5470', '#8a6d78', '#4a3c58'], ['#8d8fa8', '#b9b3b8', '#6a6d8c']];

function paintScene(n) {
  const c = sheet(W, H), x = c.getContext('2d', { willReadFrequently: true }), S = SKY[n], w = WALLS[n], g = x.createLinearGradient(0, 0, 0, 470), r = rand(n + 5); S.forEach((q, i) => g.addColorStop(i / 3, q)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const sun = [[300, 430, 70], [820, 250, 56], [640, 100, 48]][n]; for (const [k, a] of [[3.4, 0.16], [2.2, 0.25], [1, 1]]) { x.globalAlpha = a; x.fillStyle = n ? '#fff3c4' : '#ffd08a'; x.beginPath(); x.arc(sun[0], sun[1], sun[2] * k, 0, TAU); x.fill(); } x.globalAlpha = 1;
  for (let i = 0; i < 7; i++) { x.fillStyle = `rgba(255,${n ? 250 : 170},${n ? 240 : 140},.5)`; x.beginPath(); x.ellipse(r() * W, 60 + r() * 260, 90 + r() * 130, 10 + r() * 16, 0, 0, TAU); x.fill(); }
  // the city, far and near
  let bx = -20; x.fillStyle = w[1]; x.globalAlpha = 0.75; while (bx < W) { const q = 50 + r() * 80, h = 90 + r() * 170; x.fillRect(bx, FLOOR - h, q, h); bx += q + r() * 14; } x.globalAlpha = 1; bx = -40; while (bx < W) { const q = 80 + r() * 120, h = 30 + r() * 110; x.fillStyle = w[0]; x.fillRect(bx, FLOOR - h, q, h); if (r() < 0.4) { x.fillRect(bx + q * 0.4, FLOOR - h - 34, 26, 34); } x.fillStyle = n ? 'rgba(255,255,255,.18)' : 'rgba(255,205,120,.8)'; for (let i = 0; i < 5; i++) if (r() < 0.6) x.fillRect(bx + 10 + r() * (q - 24), FLOOR - h + 10 + r() * (h - 20), 6, 9); bx += q + 4; }
  brushOver(x, W, H, { seed: 20 + n, jitter: 17, flow: (u, v) => (v < 0.6 ? Math.sin(u * 5 + v * 7 + n) * 0.35 : Math.PI / 2 + Math.sin(u * 30) * 0.08), passes: [{ n: 2600, len: 60, wid: 13, a: 0.75 }, { n: 5200, len: 32, wid: 5.5, a: 0.8 }] });
  // the roof you stand on
  const q = x.createLinearGradient(0, FLOOR, 0, H); q.addColorStop(0, w[1]); q.addColorStop(1, w[2]); x.fillStyle = q; x.fillRect(0, FLOOR, W, H); x.fillStyle = 'rgba(255,240,214,.5)'; x.fillRect(0, FLOOR, W, 4);
  for (let i = 1; i < 4; i++) { const [lx, ly, lw, lh] = LEDGES[i]; x.fillStyle = w[2]; x.fillRect(lx + 18, ly + lh, 9, FLOOR - ly - lh); x.fillRect(lx + lw - 27, ly + lh, 9, FLOOR - ly - lh); x.fillStyle = w[1]; x.fillRect(lx, ly, lw, lh); x.fillStyle = 'rgba(255,240,214,.6)'; x.fillRect(lx, ly, lw, 3); }
  brushOver(x, W, H, { seed: 40 + n, jitter: 9, flow: () => 0.02, passes: [{ n: 700, len: 40, wid: 3, a: 0.35 }] }); return c;
}

export function createUnshot({ canvas, onEnd, onPause }) {
  const x = canvas.getContext('2d'), cv = canvas; let scenes = null, live = false, paused = false, T, you, cams, plates, tapes, bits, marks, score, chain, best, miss, caught, bestChain, clean, scene, spawnT, shake, flash, hue, seen;
  const keys = {}, mouse = { x: 900, y: 300 };
  const reflect = (p, s) => { const nx = -s.uy, ny = s.ux, d = (p[0] - s.x) * nx + (p[1] - s.y) * ny; return [p[0] - 2 * d * nx, p[1] - 2 * d * ny]; };
  // where a to b crosses a plate, if it does
  const cross = (a, b, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], de = dx * s.uy - dy * s.ux; if (Math.abs(de) < 1e-6) return null; const t = ((s.x - a[0]) * s.uy - (s.y - a[1]) * s.ux) / de, u = ((s.x - a[0]) * dy - (s.y - a[1]) * dx) / de; return t > 0.02 && t < 0.98 && Math.abs(u) < s.r - 4 ? [a[0] + dx * t, a[1] + dy * t] : null; };
  const clear = (a, b, skip) => { for (const s of plates) if (!skip.includes(s) && cross(a, b, s)) return false; for (const l of LEDGES) { for (let i = 1; i < 26; i++) { const u = i / 26, px = a[0] + (b[0] - a[0]) * u, py = a[1] + (b[1] - a[1]) * u; if (px > l[0] - 4 && px < l[0] + l[2] + 4 && py > l[1] - 2 && py < l[1] + l[3] + 4) return false; } } return true; };
  function route(c, p, n) { // from the lens to the barrel by way of n plates
    const C = [c.x, c.y]; if (!n) return clear(C, p, []) ? [C, p] : null;
    for (const s of [...plates].sort(() => Math.random() - 0.5)) { const I = reflect(C, s); if (n === 1) { const h = cross(I, p, s); if (h && (h[0] - C[0]) ** 2 + (h[1] - C[1]) ** 2 > 3000 && side(C, s) === side(p, s) && clear(C, h, [s]) && clear(h, p, [s])) return [C, h, p]; } else for (const q of plates) { if (q === s) continue; const J = reflect(I, q), h2 = cross(J, p, q); if (!h2) continue; const h1 = cross(I, h2, s); if (h1 && side(C, s) === side(h2, s) && side(h1, q) === side(p, q) && clear(C, h1, [s]) && clear(h1, h2, [s, q]) && clear(h2, p, [q])) return [C, h1, h2, p]; } }
    return null;
  }
  const side = (p, s) => Math.sign((p[0] - s.x) * -s.uy + (p[1] - s.y) * s.ux);
  function stage(n) { scene = n; plates = []; const set = [[[640, 86, 4, 120], [58, 300, 82, 70], [1222, 300, 98, 70], [380, 214, -34, 60]], [[330, 92, 10, 100], [950, 92, -10, 100], [640, 226, 0, 78], [1226, 250, 90, 80]], [[640, 150, 90, 74], [176, 120, 38, 70], [1104, 120, -38, 70], [420, 330, 14, 52], [860, 330, -14, 52]]][n]; for (const [px, py, a, r] of set) plates.push({ x: px, y: py, a: a * D, ux: Math.cos(a * D), uy: Math.sin(a * D), r, hit: 0 });
    const spots = [[[210, 250], [520, 170], [800, 250], [1080, 190], [940, 330]], [[150, 220], [470, 260], [810, 300], [1090, 210], [640, 110]], [[300, 230], [520, 90], [760, 90], [980, 230], [640, 300]]][n]; cams = spots.map(([cx, cy], i) => ({ x: cx, y: cy, broken: i % 5 !== 9, k: 0, a: Math.random() * TAU, look: 0, busy: false })); }
  const secs = () => 60 - T;
  function send() {
    const free = cams.filter((c) => !c.busy); if (!free.length) return; const t = secs(), n = t < 10 ? 0 : t < 24 ? (Math.random() < 0.6 ? 1 : 0) : t < 40 ? 1 : Math.random() < 0.55 ? 2 : 1;
    for (let tr = 0; tr < 60; tr++) { const c = free[Math.floor(Math.random() * free.length)], l = Math.random() < 0.62 ? LEDGES[0] : LEDGES[1 + Math.floor(Math.random() * 3)], px = l === LEDGES[0] ? 90 + Math.random() * (W - 180) : l[0] + 20 + Math.random() * (l[2] - 40), p = [px, l[1] - 54 - (Math.random() < 0.28 ? 50 + Math.random() * 50 : 0)], far = Math.abs(px - you.x); if (far > 420 + t * 4 || far < 40) continue; const pts = route(c, p, tr > 40 ? Math.max(0, n - 1) : n); if (!pts || Math.hypot(pts.at(-1)[0] - pts.at(-2)[0], pts.at(-1)[1] - pts.at(-2)[1]) < 150) continue;
      c.busy = true; let L = 0; const seg = pts.slice(1).map((q, i) => { const l2 = Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]); L += l2; return l2; }), a = pts.at(-2), b = pts.at(-1), l2 = seg.at(-1), d = [(b[0] - a[0]) / l2, (b[1] - a[1]) / l2]; pts.push([b[0] + d[0] * 1500, b[1] + d[1] * 1500]); seg.push(1500);
      const sp = (250 + t * 3.4) * (L > 900 ? 1.25 : 1); tapes.push({ c, pts, seg, L, d, at: -1.15 + t * 0.006, s: 0, sp, show: t < 14 ? 1 : t < 34 ? 0.62 : 0.34, tr: [], n: pts.length - 3 }); audio.play('rewind'); return; }
  }
  const at = (b, s) => { let i = 0; while (i < b.seg.length - 1 && s > b.seg[i]) s -= b.seg[i++]; const u = s / b.seg[i], p = b.pts[i], q = b.pts[i + 1]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, i]; };
  function shards(c, n = 12) { for (let i = 0; i < n; i++) { const fx = c.x + (Math.random() - 0.5) * 210; bits.push({ k: 'glass', t: -Math.random() * 0.25, d: 1.0, fx, fy: FLOOR - 3, x: c.x + (Math.random() - 0.5) * 22, y: c.y + (Math.random() - 0.5) * 22, h: 40 + Math.random() * 90, r: Math.random() * TAU, s: 4 + Math.random() * 6 }); } }
  const muzzle = () => [you.x + Math.cos(you.aim) * 44, you.y - 54 + Math.sin(you.aim) * 44], hand = () => [you.x, you.y - 54];
  function jump() { if (!live || paused) return; if (you.ground || you.co > 0) { you.vy = -640; you.ground = false; you.co = 0; audio.play('jump'); } else if (you.two) { you.two = false; you.vy = -560; audio.play('double'); } }
  function say(t, px, py, big) { marks.push({ t, x: clamp(px, 90, W - 90), y: py, a: 0, big }); }
  function reset() { T = 60; you = { x: 640, y: FLOOR, vx: 0, vy: 0, ground: true, two: true, aim: -0.6, ph: 0, kick: 0, co: 0, face: 1 }; tapes = []; bits = []; marks = []; score = 0; chain = 0; miss = 0; caught = 0; bestChain = 0; clean = 0; spawnT = 0.7; shake = 0; flash = 0; hue = 0; seen = 0; best = store.get('unshot', 0) || 0; stage(0); }
  function end(jam) { live = false; const b = score > best; if (b) store.set('unshot', score); audio.play(jam ? 'jam' : 'done'); onEnd({ unshot: true, jam, score, best: Math.max(best, score), isBest: b, caught, chain: bestChain, clean, left: Math.ceil(T) }); }

  function step(dt) {
    T -= dt; const t = secs(), n = t < 20 ? 0 : t < 40 ? 1 : 2; if (n !== scene && !tapes.length) { stage(n); flash = 0.6; audio.play('whoosh'); } const hold = n !== scene;
    if (T <= 0) { if (tapes.length) T = 0.001; else { T = 0; end(false); return; } }
    spawnT -= dt; const most = t < 26 ? 1 : t < 48 ? 2 : 3; if (!hold && T > 2.5 && spawnT <= 0 && tapes.length < most) { send(); spawnT = t < 26 ? 0.55 : 1.5 - t * 0.012; }
    // you
    const mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) || pad.mx; you.vx = damp(you.vx, mx * 390, you.ground ? 16 : 8, dt); you.x = clamp(you.x + you.vx * dt, 26, W - 26); you.vy += 1650 * dt * (you.vy > 0 ? 1.15 : 1); const py = you.y; you.y += you.vy * dt; const was = you.ground; you.ground = false; you.co -= dt;
    for (const l of LEDGES) if (you.vy >= 0 && py <= l[1] + 1 && you.y >= l[1] && you.x > l[0] - 8 && you.x < l[0] + l[2] + 8 && !(keys.KeyS && l !== LEDGES[0])) { you.y = l[1]; if (!was && you.vy > 200) audio.play('land'); you.vy = 0; you.ground = true; you.two = true; you.co = 0.09; } if (was && !you.ground && you.vy >= 0) you.co = 0.09;
    const h = hand(); if (pad.active) { if (Math.hypot(pad.lx, pad.ly) > 0.3) you.aim += ang(you.aim, Math.atan2(-pad.ly, pad.lx)) * (1 - Math.exp(-16 * dt)); } else you.aim = Math.atan2(mouse.y - h[1], mouse.x - h[0]); you.face = Math.cos(you.aim) < 0 ? -1 : 1; you.ph -= Math.abs(you.vx) * dt * 0.034 * Math.sign(you.vx * you.face || 1); you.kick = damp(you.kick, 0, 9, dt);
    // the shots, coming home
    for (let i = tapes.length - 1; i >= 0; i--) {
      const b = tapes[i]; b.at += dt; const c = b.c; if (b.at < 0) { if (!b.gl && b.at > -1.05) { b.gl = true; shards(c); } c.k = clamp(1 + b.at / 1.05, 0, 1); if (b.at > -0.34 && !b.sw) { b.sw = true; audio.play('unshot', { v: 0.8 }); } continue; }
      if (!b.go) { b.go = true; c.k = 1; c.broken = false; shake = 0.3; audio.play('uncrack', { k: chain }); }
      const s0 = b.s; b.s += b.sp * dt; const p = at(b, b.s); if (p[2] !== b.i && b.i !== undefined && p[2] <= b.n) { audio.play('gong'); const s = plates.reduce((m, q) => (Math.hypot(q.x - b.pts[p[2]][0], q.y - b.pts[p[2]][1]) < Math.hypot(m.x - b.pts[p[2]][0], m.y - b.pts[p[2]][1]) ? q : m)); s.hit = 1; } b.i = p[2]; b.tr.push([p[0], p[1]]); if (b.tr.length > 26) b.tr.shift(); void s0;
      const m = muzzle(), dm = Math.hypot(p[0] - m[0], p[1] - m[1]), dh = Math.hypot(p[0] - h[0], p[1] - h[1]);
      if (p[2] >= b.n && (dm < 27 || dh < 34)) { const off = Math.abs(ang(you.aim, Math.atan2(-b.d[1], -b.d[0]))) / D; if (off < 24) { const cl = off < 6; chain++; caught++; if (cl) clean++; bestChain = Math.max(bestChain, chain); const pts = Math.round((100 + b.n * 75 + (cl ? 100 : 0) + (you.ground ? 0 : 60)) * (1 + Math.min(9, chain - 1) * 0.2)); score += pts; say(cl ? 'Clean' : off < 14 ? 'Unshot' : 'Just', p[0], p[1] - 46, cl); say(`+${pts}`, p[0], p[1] - 20); you.kick = 1; shake = 0.7; flash = cl ? 0.35 : 0.15; audio.play('sniper'); audio.play('bank', { k: Math.min(5, chain >> 1) }); for (let k = 0; k < 16; k++) { const a = Math.random() * TAU, r = 60 + Math.random() * 70; bits.push({ k: 'in', t: 0, d: 0.24 + Math.random() * 0.12, x: m[0], y: m[1], a, r }); } bits.push({ k: 'case', t: 0, d: 0.42, x: you.x, y: h[1], fx: you.x - you.face * 60, fy: you.y - 3 }); c.busy = false; tapes.splice(i, 1); setTimeout(() => { c.broken = true; }, 1200); continue; } }
      if (p[0] < -30 || p[0] > W + 30 || p[1] < -40 || p[1] > FLOOR || (p[2] >= b.n && LEDGES.slice(1).some((l) => b.s > b.L + 30 && p[0] > l[0] && p[0] < l[0] + l[2] && p[1] > l[1] && p[1] < l[1] + l[3]))) { miss++; chain = 0; seen = 1; shake = 1; audio.play('jam'); say('Jam', clamp(p[0], 100, W - 100), clamp(p[1], 100, FLOOR - 40), true); c.busy = false; c.broken = true; tapes.splice(i, 1); if (miss >= 3) { end(true); return; } }
    }
    for (let i = bits.length - 1; i >= 0; i--) { bits[i].t += dt; if (bits[i].t > bits[i].d) bits.splice(i, 1); } for (let i = marks.length - 1; i >= 0; i--) { marks[i].a += dt; if (marks[i].a > 0.9) marks.splice(i, 1); } for (const s of plates) s.hit = damp(s.hit, 0, 5, dt); for (const c of cams) if (c.broken && !c.busy) c.k = damp(c.k, 0, 8, dt);
    shake = damp(shake, 0, 7, dt); flash = damp(flash, 0, 6, dt); seen = damp(seen, 0, 2.2, dt); hue += dt;
  }

  const INK = '#14122a', PAPER = '#fff3da', HOT = '#ff5a3c', GOLD = '#ffcf5a';
  function bird(c) { // a camera on its pole, whole or in bits
    const k = c.k, w = 1 - k; x.save(); x.translate(c.x, c.y); const n = c.busy ? tapes.find((b) => b.c === c) : null, a = n ? Math.atan2(n.pts[1][1] - c.y, n.pts[1][0] - c.x) : Math.sin(hue * 0.7 + c.a) * 0.4 + 1.2; c.look += ang(c.look, a) * 0.12; const f = Math.cos(c.look) < 0 ? -1 : 1; x.scale(f, 1); x.rotate(f > 0 ? c.look * k + 0.7 * w : (Math.PI - c.look) * k + 0.7 * w);
    x.fillStyle = '#1b2c66'; x.save(); x.translate(-8, -15); x.rotate(-0.5 + w * 0.8); x.fillRect(-30, -4, 34, 7); x.strokeStyle = '#7fa4ef'; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-28 + i * 9, -4); x.lineTo(-28 + i * 9, 3); x.stroke(); } x.restore();
    x.fillStyle = PAPER; x.beginPath(); x.roundRect(-26, -14, 44, 28, 12); x.fill(); x.fillStyle = HOT; x.beginPath(); x.roundRect(-18, -18, 40, 9, 4); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(18, 0, 14, 0, TAU); x.fill(); x.fillStyle = k > 0.96 ? '#9fe6ff' : '#2a2850'; x.beginPath(); x.arc(20, 0, 9, 0, TAU); x.fill(); if (k > 0.96) { x.fillStyle = '#fff'; x.beginPath(); x.arc(23, -3, 3, 0, TAU); x.fill(); } else { x.strokeStyle = `rgba(255,255,255,${0.7 * w + 0.2})`; x.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const q = i * 1.26 + 0.4; x.beginPath(); x.moveTo(20, 0); x.lineTo(20 + Math.cos(q) * 9, Math.sin(q) * 9); x.stroke(); } } x.restore();
  }
  function person() {
    const u = you, run = Math.min(1, Math.abs(u.vx) / 300), s = Math.sin(u.ph), c = Math.cos(u.ph), y = u.y, f = u.face; x.save(); x.translate(u.x, y); x.lineCap = 'round'; x.lineJoin = 'round'; const leg = (k, col) => { const a = (u.ground ? k * s * run * 0.8 : k * 0.5), b = u.ground ? Math.max(0, k * c) * run * 0.9 : 0.7, kx = Math.sin(a) * 17, ky = -38 + Math.cos(a) * 17, q = a - b * f; x.strokeStyle = col; x.lineWidth = 9; x.beginPath(); x.moveTo(0, -38); x.lineTo(kx, ky); x.lineTo(kx + Math.sin(q) * 17, Math.min(-3, ky + Math.cos(q) * 18)); x.stroke(); x.strokeStyle = PAPER; x.lineWidth = 7; const ex = kx + Math.sin(q) * 17, ey = Math.min(-3, ky + Math.cos(q) * 18); x.beginPath(); x.moveTo(ex - 2 * f, ey); x.lineTo(ex + 7 * f, ey); x.stroke(); };
    leg(-1, '#221f44'); leg(1, '#2f2b5c'); const lean = clamp(u.vx / 390, -1, 1) * 4; x.strokeStyle = HOT; x.lineWidth = 19; x.beginPath(); x.moveTo(0, -42); x.lineTo(lean, -62); x.stroke(); x.fillStyle = '#c98a63'; x.beginPath(); x.arc(lean + f * 2, -80, 10, 0, TAU); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(lean + f * 1, -83, 11, Math.PI, TAU); x.fill(); x.fillRect(lean + (f > 0 ? 4 : -18), -85, 14, 4); x.restore();
    const [hx, hy] = hand(), bk = u.kick * 10; x.save(); x.translate(hx, hy); x.rotate(u.aim); x.scale(1, f); x.translate(bk, 0); x.strokeStyle = '#c98a63'; x.lineWidth = 6; x.beginPath(); x.moveTo(-2, 6); x.lineTo(10, 7); x.moveTo(4, 9); x.lineTo(24, 5); x.stroke(); x.fillStyle = INK; x.beginPath(); x.roundRect(-18, -3, 32, 9, 3); x.fill(); x.fillRect(10, -2, 40, 5); x.fillStyle = GOLD; x.fillRect(46, -3, 6, 7); x.fillStyle = INK; x.fillRect(2, -11, 20, 6); x.restore();
  }
  function draw() {
    const dw = cv.width, dh = cv.height, k = Math.max(dw / W, dh / H), kk = Math.min(dw / W, dh / H), s = kk; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0b0c12'; x.fillRect(0, 0, dw, dh); void k; const ox = (dw - W * s) / 2 + (Math.random() - 0.5) * shake * 9 * s, oy = (dh - H * s) / 2 + (Math.random() - 0.5) * shake * 9 * s; x.setTransform(s, 0, 0, s, ox, oy); x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
    x.drawImage(scenes[scene], 0, 0); x.fillStyle = 'rgba(12,10,30,.16)'; x.fillRect(0, 0, W, H);
    // street poles, down to whatever is under them, and the wires the brass hangs on
    for (const c of cams) { let f = FLOOR; for (const l of LEDGES) if (l[1] > c.y + 30 && c.x > l[0] && c.x < l[0] + l[2]) f = Math.min(f, l[1]); x.fillStyle = INK; x.fillRect(c.x - 3, c.y + 8, 6, f - c.y - 8); x.fillRect(c.x - 5, f - 46, 10, 46); x.fillRect(c.x - 13, f - 6, 26, 6); }
    x.strokeStyle = 'rgba(20,18,42,.6)'; x.lineWidth = 2; x.beginPath(); for (const p of plates) for (const q of Math.abs(p.ux) > 0.5 ? [-0.8, 0.8] : [p.uy < 0 ? 1 : -1]) { const px = p.x + p.ux * p.r * q, py = p.y + p.uy * p.r * q; x.moveTo(px, py); x.lineTo(px, 0); } x.stroke();
    for (const p of plates) { x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = INK; x.beginPath(); x.roundRect(-p.r - 5, -9, p.r * 2 + 10, 18, 5); x.fill(); x.fillStyle = p.hit > 0.1 ? '#fff3b8' : GOLD; x.beginPath(); x.roundRect(-p.r, -5, p.r * 2, 10, 3); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(-p.r + 5, -4, p.r * 1.2, 2.5); x.restore(); }
    // the line it will take, as much of it as the tape gives away
    for (const b of tapes) { const show = b.L * b.show; let d = 0; x.strokeStyle = PAPER; x.lineWidth = 2.5; x.setLineDash([3, 11]); x.lineDashOffset = hue * 40; x.lineCap = 'round'; x.globalAlpha = clamp((b.at + 1) * 2, 0, 0.9); x.beginPath(); x.moveTo(...b.pts[0]); for (let i = 0; i < b.seg.length && d < show; i++) { const l = Math.min(b.seg[i], show - d), u = l / b.seg[i]; x.lineTo(b.pts[i][0] + (b.pts[i + 1][0] - b.pts[i][0]) * u, b.pts[i][1] + (b.pts[i + 1][1] - b.pts[i][1]) * u); d += l; } x.stroke(); x.setLineDash([]); x.globalAlpha = 1; }
    cams.forEach(bird);
    for (const b of bits) { const u = clamp(b.t / b.d, 0, 1); if (b.t < 0) { if (b.k === 'glass') { x.fillStyle = '#d8f4ff'; x.fillRect(b.fx - 3, b.fy - 2, 6, 3); } continue; } if (b.k === 'glass') { const e = u * u, gx = b.fx + (b.x - b.fx) * e, gy = b.fy + (b.y - b.fy) * e - Math.sin(u * Math.PI) * b.h * 0.4; x.save(); x.translate(gx, gy); x.rotate(b.r + (1 - u) * 9); x.fillStyle = 'rgba(214,244,255,.92)'; x.beginPath(); x.moveTo(-b.s, 0); x.lineTo(b.s, -b.s * 0.7); x.lineTo(b.s * 0.3, b.s); x.fill(); x.restore(); } else if (b.k === 'in') { const r = b.r * (1 - u) ** 2; x.strokeStyle = u < 0.5 ? '#fff' : GOLD; x.lineWidth = 3 * (1 - u) + 0.6; x.beginPath(); x.moveTo(b.x + Math.cos(b.a) * r, b.y + Math.sin(b.a) * r); x.lineTo(b.x + Math.cos(b.a) * (r + 16 * (1 - u)), b.y + Math.sin(b.a) * (r + 16 * (1 - u))); x.stroke(); } else { x.save(); x.translate(b.fx + (b.x - b.fx) * u, b.fy + (b.y - b.fy) * u - Math.sin(u * Math.PI) * 34); x.rotate((1 - u) * 14); x.fillStyle = GOLD; x.fillRect(-6, -2.5, 12, 5); x.restore(); } }
    person();
    for (const b of tapes) if (b.go) { const p = b.tr.at(-1); if (!p) continue; for (let i = 1; i < b.tr.length; i++) { const u = i / b.tr.length; x.strokeStyle = `rgba(255,${120 + u * 110 | 0},${60 + u * 100 | 0},${u})`; x.lineWidth = 1 + u * 6; x.beginPath(); x.moveTo(...b.tr[i - 1]); x.lineTo(...b.tr[i]); x.stroke(); } const q = b.pts[b.i + 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]); x.save(); x.translate(...p); x.rotate(a + Math.PI); x.fillStyle = '#fff'; x.shadowColor = HOT; x.shadowBlur = 16; x.beginPath(); x.ellipse(0, 0, 12, 5, 0, 0, TAU); x.fill(); x.restore(); }
    if (!pad.active) { const m = mouse; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(m.x, m.y, 9, 0, TAU); x.moveTo(m.x - 15, m.y); x.lineTo(m.x - 5, m.y); x.moveTo(m.x + 5, m.y); x.lineTo(m.x + 15, m.y); x.stroke(); }
    // it is a tape: a line or two of dropout rolling the wrong way, and it tears when it jams
    const ry = H - ((hue * 210) % (H + 120)); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(0, ry, W, 46); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(0, ry + 46, W, 2); if (seen > 0.06) for (let i = 0; i < 9; i++) { const yy = Math.random() * H, hh = 6 + Math.random() * 26; x.globalAlpha = seen; x.drawImage(cv, 0, clamp(oy + yy * s, 0, dh - 1), dw, Math.max(1, hh * s), (Math.random() - 0.5) * 130 * seen, yy, W, hh); x.globalAlpha = 1; }
    if (flash > 0.01) { x.fillStyle = `rgba(255,243,218,${flash})`; x.fillRect(0, 0, W, H); }
    // the glass
    const txt = (t, px, py, sz, col, al = 'left', w = 900, it = 'normal') => { x.font = `${it} ${w} ${sz}px ${FONT}`; x.textAlign = al; x.lineWidth = sz * 0.16; x.strokeStyle = 'rgba(16,13,36,.85)'; x.lineJoin = 'round'; x.strokeText(t, px, py); x.fillStyle = col; x.fillText(t, px, py); };
    const sec = Math.max(0, T), mm = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}.${Math.floor((sec % 1) * 10)}`; x.fillStyle = PAPER; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(62 + i * 17, 34); x.lineTo(44 + i * 17, 46); x.lineTo(62 + i * 17, 58); x.fill(); } txt(mm, 92, 60, 38, T < 10 ? HOT : PAPER); txt(score.toLocaleString('en-US'), W - 40, 60, 38, PAPER, 'right'); if (chain > 1) txt(`×${(1 + Math.min(9, chain - 1) * 0.2).toFixed(1)}`, W - 40, 94, 24, GOLD, 'right');
    for (let i = 0; i < 3; i++) { x.save(); x.translate(W / 2 - 34 + i * 34, 46); x.globalAlpha = i < 3 - miss ? 1 : 0.3; x.fillStyle = i < 3 - miss ? PAPER : HOT; x.beginPath(); x.roundRect(-13, -9, 26, 18, 4); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(-5, 1, 3.4, 0, TAU); x.arc(5, 1, 3.4, 0, TAU); x.fill(); x.restore(); }
    for (const m of marks) { x.globalAlpha = clamp((0.9 - m.a) * 4, 0, 1); txt(m.t, m.x, m.y - m.a * 34, m.big ? 40 : 26, m.t === 'Jam' ? HOT : m.big ? GOLD : PAPER, 'center'); x.globalAlpha = 1; }
    if (secs() < 7 && !caught) txt(secs() < 3.4 ? 'The tape runs backwards' : 'Meet the bullet, barrel first', W / 2, 150, 34, PAPER, 'center'); x.restore();
  }
  const loc = (e) => { const r = cv.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H); mouse.x = (e.clientX - r.left - (r.width - W * s) / 2) / s; mouse.y = (e.clientY - r.top - (r.height - H * s) / 2) / s; };
  window.addEventListener('mousemove', (e) => { if (live && !paused) loc(e); });
  window.addEventListener('keydown', (e) => { if (!live || paused) return; const k = e.code; if (k === 'Escape' || k === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); api.pause(); return; } if (['Space', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(k)) e.preventDefault(); if (e.repeat) return; pad.active = false; keys[k] = true; if (k === 'Space' || k === 'KeyW' || k === 'ArrowUp') jump(); }, true);
  window.addEventListener('keyup', (e) => { keys[e.code] = false; }); window.addEventListener('blur', () => { if (live && !paused) api.pause(); });
  const api = {
    get live() { return live; }, get paused() { return paused; },
    start() { scenes ||= [0, 1, 2].map(paintScene); reset(); live = true; paused = false; for (const k in keys) keys[k] = false; audio.setMode('unshot'); audio.play('rewind'); api.size(); },
    size() { const r = cv.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); const w = Math.max(2, r.width * d | 0), h = Math.max(2, r.height * d | 0); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } },
    pause() { if (!live || paused) return; paused = true; for (const k in keys) keys[k] = false; audio.setMode('pause'); onPause(); }, resume() { paused = false; audio.setMode('unshot'); }, stop() { live = false; paused = false; },
    frame(dt) { if (!live) return; if (!paused) { if (pad.hit.start) { api.pause(); return; } if (pad.hit.a) jump(); step(dt); } if (live) { api.size(); draw(); } },
    // for the test hook
    dbg: { get you() { return you; }, get tapes() { return tapes; }, get T() { return T; }, set T(v) { T = v; }, get score() { return score; }, get miss() { return miss; }, get caught() { return caught; }, keys, mouse, jump, step, draw },
  };
  return api;
}
