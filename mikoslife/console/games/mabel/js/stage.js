// The page and what happens on it: panels cut like comic frames, a script that runs as a generator (yield 2 waits two seconds, yield () => x waits
// until x), tweens, small marks, and the abrupt cut to weeks later that every chore ends on.
import { B, K, c, n, h, seed, line, dot, lerp, clamp, smooth, T, bleed, stepBleed, blob } from './brush.js';
import { text, measure } from './letter.js'; import { I } from './input.js'; import { Snd } from './audio.js';
export const W = 1600, H = 900;
export const E = { lin: (t) => t, out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t * t, io: smooth, back: (t) => { const q = t - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; }, soft: (t) => 1 - (1 - t) ** 2 };
export const S = { t: 0, dt: 0, panels: [], tw: [], run: [], marks: [], over: null, cursor: 0, pap: [.925, .9, .85], papTo: [.925, .9, .85], dry: 1, actors: [], shake: 0, sub: null, cap: null, tag: '' };

// a panel shows a scene through a hand cut frame. x,y,w,h on the page, cam in the scene (z zoom, x y the middle)
export class Panel {
  constructor(x, y, w, hh, draw, o = {}) { Object.assign(this, { x, y, w, h: hh, draw, cx: 0, cy: 0, z: 1, rot: 0, ox: 0, oy: 0, a: 1, dim: 0, sk: o.sk ?? 5, id: o.id ?? S.panels.length * 7 + 3, line: true, bg: null, gone: false }, o); this.o = { ...o }; }
  local() { return [(I.x - this.x - this.ox - this.w / 2) / this.z + this.cx, (I.y - this.y - this.oy - this.h / 2) / this.z + this.cy]; }
  page(x, y) { return [(x - this.cx) * this.z + this.x + this.ox + this.w / 2, (y - this.cy) * this.z + this.y + this.oy + this.h / 2]; }
  get over() { return I.x > this.x + this.ox && I.x < this.x + this.ox + this.w && I.y > this.y + this.oy && I.y < this.y + this.oy + this.h; }
  paint() {
    const g = B.g, { w, h: hh, sk, id } = this; if (this.a <= .01 || w < 3 || hh < 3) return; g.save(); g.translate(this.x + this.ox + w / 2, this.y + this.oy + hh / 2); if (this.rot) g.rotate(this.rot);
    const a = h(id) * sk, b = h(id + 1) * sk, d = h(id + 2) * sk, e = h(id + 3) * sk, P = [-w / 2 + a, -hh / 2 + b, w / 2 + d, -hh / 2 + e, w / 2 - a, hh / 2 - d, -w / 2 - b, hh / 2 + e]; g.save(); g.beginPath(); g.moveTo(P[0], P[1]); g.lineTo(P[2], P[3]); g.lineTo(P[4], P[5]); g.lineTo(P[6], P[7]); g.closePath(); g.clip();
    if (this.bg) { g.fillStyle = c(this.bg); g.fillRect(-w / 2 - 9, -hh / 2 - 9, w + 18, hh + 18); } g.scale(this.z, this.z); g.translate(-this.cx, -this.cy); B.sat = this.sat ?? T.base; this.draw(this); B.sat = this.sat ?? T.base; g.restore();
    if (this.dim > .01) { g.fillStyle = c(this.dimCol || '#2f3350', this.dim); g.beginPath(); g.moveTo(P[0], P[1]); g.lineTo(P[2], P[3]); g.lineTo(P[4], P[5]); g.lineTo(P[6], P[7]); g.fill(); }
    if (this.line) { seed(id); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; line([P[i * 2] + n(), P[i * 2 + 1] + n(), (P[i * 2] + P[j * 2]) / 2 + n() * 1.6, (P[i * 2 + 1] + P[j * 2 + 1]) / 2 + n() * 1.6, P[j * 2] + n() * 3, P[j * 2 + 1] + n() * 3], K.pencil, 1.9, .5); } } if (this.a < .995) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${1 - this.a})`; g.fillRect(-w / 2 - 14, -hh / 2 - 14, w + 28, hh + 28); } g.restore(); // it goes back into the paper, all of it at once
  }
}
export function panel(x, y, w, hh, draw, o = {}) { const p = new Panel(x, y, w, hh, draw, o); S.panels.push(p); if (o.from) { const [fx, fy] = { l: [-x - w - 60, 0], r: [W - x + 60, 0], u: [0, -y - hh - 60], d: [0, H - y + 60] }[o.from]; p.ox = fx; p.oy = fy; to(p, { ox: 0, oy: 0 }, o.in || .55, 'out'); Snd.play('page', .16, .9 + Math.random() * .2); } return p; }
export const drop = (p, dir, d = .45) => { p.gone = true; const e = dir ? { l: { ox: -p.x - p.w - 90 }, r: { ox: W - p.x + 90 }, u: { oy: -p.y - p.h - 90 }, d: { oy: H - p.y + 90 } }[dir] : { a: 0 }; return to(p, e, d, dir ? 'in' : 'lin', () => { S.panels = S.panels.filter((q) => q !== p); }); };

export function to(o, dst, d = .6, ease = 'io', end) { const t = { o, d: Math.max(.001, d), u: 0, e: E[ease] || E.io, k: Object.keys(dst), dst, src: null, end, done: false }; for (const q of S.tw) if (q.o === o) { q.k = q.k.filter((k) => !(k in dst)); if (!q.k.length) q.done = true; } S.tw.push(t); return t; }
const stepTw = (dt) => { for (const t of S.tw) { if (t.done) continue; if (!t.src) { t.src = {}; for (const k of t.k) t.src[k] = t.o[k] ?? 0; } t.u = Math.min(1, t.u + dt / t.d); const e = t.e(t.u); for (const k of t.k) t.o[k] = lerp(t.src[k], t.dst[k], e); if (t.u >= 1) { t.done = true; t.end?.(); } } if (S.tw.some((t) => t.done)) S.tw = S.tw.filter((t) => !t.done); };

// scripts: a stack of generators each
export function run(gen) { const r = { st: [gen], w: null, done: false }; S.run.push(r); return r; }
export const kill = (r) => { if (r) r.done = true; };
function stepRun(r, dt) {
  if (r.w === 'f') r.w = null;
  for (let guard = 0; guard < 60 && !r.done; guard++) {
    if (typeof r.w === 'number') { r.w -= dt; if (r.w > 0) return; r.w = null; dt = 0; } else if (typeof r.w === 'function') { if (!r.w(dt)) return; r.w = null; } else if (r.w) { if (!r.w.done && !r.w.still) return; r.w = null; }
    const v = r.st[r.st.length - 1].next(); if (v.done) { r.st.pop(); if (!r.st.length) r.done = true; } else if (v.value && typeof v.value.next === 'function') r.st.push(v.value); else { r.w = v.value ?? 'f'; if (r.w === 'f') return; }
  }
}
export function stepStage(dt) { S.dt = dt; S.t += dt; B.k = Math.floor(S.t * 8) % 24; stepTw(dt); stepBleed(dt); for (const r of S.run) if (!r.done) stepRun(r, dt); if (S.run.some((r) => r.done)) S.run = S.run.filter((r) => !r.done); for (const a of S.actors) a.update(dt); for (let i = 0; i < 3; i++) S.pap[i] += (S.papTo[i] - S.pap[i]) * Math.min(1, dt * 1.4); if (S.bubs) for (const b of S.bubs) { b.t += dt; if (b.t > b.hold) b.a -= dt * 3; } for (const m of S.marks) m.t += dt; if (S.marks.length && S.marks[0].t > S.marks[0].d) S.marks.shift(); }
export function drawStage() { for (const p of S.panels) p.paint(); B.sat = 1; for (const m of S.marks) m.f(m.t / m.d); drawBubs(); if (S.cap) { const q = S.cap; B.sat = 1; for (let i = 0; i < q.l.length; i++) text(q.l[i], q.x, q.y + i * q.s * 1.5, q.s, { align: q.al || 'c', show: clamp(q.u * 1.25 - i * .22), col: q.col, a: q.a }); } B.sat = 1; if (S.over) S.over(); B.sat = 1; }
// what people say: a few words or a small drawing in a balloon that hangs over the panels
export function say(p, x, y, what, o = {}) { const b = { p, x, y, what, u: 0, a: 1, dx: o.dx ?? 60, dy: o.dy ?? -90, s: o.s || 30, w: o.w || 0, h: o.h || 0, t: 0, col: o.col || '#fbf6ea', hold: o.hold ?? 1.8, seed: (x * 3 + y) | 0, shy: o.shy || 0 }; (S.bubs = S.bubs || []).push(b); Snd.play(o.snd || 'pop', .16, o.who === 't' ? .75 : 1.25); to(b, { u: 1 }, .28, 'back'); return b; }
// how long a line needs: long enough to be read by somebody who is not in a hurry
export const rd = (s) => typeof s === 'string' ? 1.15 + s.length * .068 : 2;
// a line hung on a person. a is an Actor, or {hx,hy,s,who} for a head that is not one. it stands on her own side, never on a face, never on another line,
// and it stays until it has been read. her next line takes the place of her last one
export function tell(p, a, what, o = {}) {
  S.bubs = S.bubs || []; for (const q of S.bubs) if (q.of === a || q.of && q.p === p && (q.of.sx ?? q.of.hx) > (a.sx ?? a.hx) + 20) q.hold = Math.min(q.hold, q.t); const M = a.who === 'm';
  const b = { p, of: a, what, u: 0, a: 1, s: o.s || 30, w: o.w || 120, h: o.h || 76, t: 0, col: M ? '#fdf3d6' : '#eef3f6', hold: o.hold ?? rd(what) * 1.35 + .7, seed: (what.length || 7) * 3 + (M ? 1 : 2), side: o.side || 0, up: o.up || 0, fresh: 1 }; S.bubs.push(b); Snd.play('pop', .13, M ? 1.25 : .75); to(b, { u: 1 }, .3, 'back'); if (typeof what === 'string' && a.talk !== undefined) { a.talk = Math.min(1.6, .25 + what.length * .05); if (what.length > 5) gesture(a, what); } return b;
}
// nobody talks with their arms straight down. if the hands have nothing to do, the line finds them something, and lets them drop again
const GEST = [{ bx: .36, by: -.62, tilt: .05 }, { ax: -.37, ay: -.3, lean: .02 }, { ax: -.6, ay: -.36, bx: .58, by: -.4 }, { bx: .12, by: -1.24, tilt: .07 }, { ax: -.22, ay: -.62, bx: .3, by: -.56 }, { bx: .56, by: -.3, lean: .05 }];
function gesture(a, s) { const d = a.dst; if (!d || !a.to || d.sit > .2 || d.ay < 8 || d.by < 2 || Math.abs(d.bx) > 60 || a.o.holdA || a.o.holdB || a.o.noHang || a.o.work || d.fay < (a.who === 'm' ? 140 : 190) || Math.abs(a.vx) > 20) return; let n0 = 0; for (const q of s) n0 = (n0 * 31 + q.charCodeAt(0)) % 9973; const k = a.who === 'm' ? 92 : 150, G = GEST[n0 % GEST.length], P = {}, back = {}; for (const q in G) { P[q] = /[ab][xy]/.test(q) ? G[q] * k : (d[q] || 0) + G[q]; back[q] = d[q]; }
  a.to(P, .42); run((function* () { yield Math.max(1.1, rd(s) * .8); const now = {}; for (const q in P) if (a.dst[q] === P[q]) now[q] = back[q]; a.to(now, .55); })()); }
// say it, let it be read, and leave a little room after it
export function* speak(p, a, what, o = {}) { tell(p, a, what, o); yield rd(what) + (o.beat ?? .5); }
const R0 = [0, 0, 0, 0], hit = (x, y, w, hh, q) => x - w / 2 < q[2] && x + w / 2 > q[0] && y - hh / 2 < q[3] && y + hh / 2 > q[1];
function place(b, w, hh) {
  const p = b.p, a = b.of, z = p.z * (a.s || 1), [px, py] = p.page(a.hx, a.hy), M = a.who === 'm', rw = (M ? 54 : 44) * z, rt = (M ? 66 : 64) * z; let side = b.side;
  if (!side) { let o = null; for (const q of S.actors) if (q !== a && Math.abs(q.hx - a.hx) < 900 && (!o || Math.abs(q.hx - a.hx) < Math.abs(o.hx - a.hx))) o = q; side = o ? (o.hx > a.hx ? -1 : 1) : px > 800 ? -1 : 1; b.side = side; }
  let x = px + side * (w * .32 + rw * .3), y = py - rt - 30 - hh / 2 - b.up; const L = Math.max(14, p.x + p.ox + 16), Rr = Math.min(W - 14, p.x + p.ox + p.w - 16);
  if (y - hh / 2 < Math.max(10, p.y + p.oy - 34)) { y = Math.max(Math.max(10, p.y + p.oy - 34) + hh / 2, py - rt * .5); x = px + side * (rw + 34 + w / 2); if (x + w / 2 > Rr || x - w / 2 < L) { side = -side; const x2 = px + side * (rw + 34 + w / 2); if (x2 + w / 2 <= Rr && x2 - w / 2 >= L) x = x2; else { x = px; y = Math.max(hh / 2 + 8, py - rt - 12 - hh / 2); b.side = side = -side; } } }
  if (w < Rr - L) x = clamp(x, L + w / 2, Rr - w / 2);
  for (let k = 0; k < 3; k++) for (const q of S.bubs) { if (q === b) break; if (q.of && q.of !== a && q.box && q.a > .3 && hit(x, y, w + 16, hh + 14, q.box)) { const up = q.box[1] - hh / 2 - 12; if (up - hh / 2 > 8) y = up; else { const l = q.box[0] - w / 2 - 12, r = q.box[2] + w / 2 + 12; x = side > 0 ? (r + w / 2 < W - 10 ? r : l) : (l - w / 2 > 10 ? l : r); } } }
  for (const q of S.actors) { if (q === a) continue; const [qx, qy] = p.page(q.hx, q.hy), qz = p.z * q.s, B0 = R0; B0[0] = qx - 48 * qz; B0[2] = qx + 48 * qz; B0[1] = qy - 62 * qz; B0[3] = qy + 50 * qz; if (hit(x, y, w, hh, B0)) { const up = B0[1] - hh / 2 - 12; if (up - hh / 2 > 8) y = up; else x = x > qx ? B0[2] + w / 2 + 10 : B0[0] - w / 2 - 10; } }
  if (b.fresh) { b.X = x; b.Y = y; b.fresh = 0; } else { b.X = lerp(b.X, x, .16); b.Y = lerp(b.Y, y, .16); } b.box = b.box || [0, 0, 0, 0]; b.box[0] = b.X - w / 2; b.box[1] = b.Y - hh / 2; b.box[2] = b.X + w / 2; b.box[3] = b.Y + hh / 2;
  // the tail points at the mouth and stops short of the skin
  const mx = px, my = py + 24 * z, dx = mx - b.X, dy = my - b.Y, d = Math.hypot(dx, dy) || 1, e = rw * .95 + 12; b.tx = dx - dx / d * e; b.ty = dy - dy / d * e;
}
const TP = [];
function drawTell(b, w, hh) {
  place(b, w, hh); const g = B.g, k = b.u, a = w / 2, e = hh / 2, r = Math.min(26, e * .8); g.save(); g.globalAlpha = Math.max(0, b.a); g.translate(b.X, b.Y); g.scale(k, k); seed(b.seed & 63); const { tx, ty } = b, out = Math.abs(tx) > a + 4 || Math.abs(ty) > e + 4;
  const path = () => { g.beginPath(); g.roundRect(-a, -e, a * 2, e * 2, r); }; g.fillStyle = c(b.col); g.strokeStyle = c(K.pencil); g.lineWidth = 2.4; g.lineJoin = 'round'; path(); g.stroke();
  if (out) { let bx, by, nx, ny; if (Math.abs(ty) > e + 2) { bx = clamp(tx * .5, -a + r + 10, a - r - 10); by = Math.sign(ty) * (e - 3); nx = 11; ny = 0; } else { bx = Math.sign(tx) * (a - 3); by = clamp(ty * .5, -e + r, e - r); nx = 0; ny = Math.min(9, e * .3); } const l = Math.min(1, 46 / (Math.hypot(tx - bx, ty - by) || 1)), ex = bx + (tx - bx) * l, ey = by + (ty - by) * l; g.beginPath(); g.moveTo(bx - nx, by - ny); g.quadraticCurveTo((bx + ex) / 2 - nx * .3, (by + ey) / 2 - ny * .3, ex, ey); g.quadraticCurveTo((bx + ex) / 2 + nx * .7, (by + ey) / 2 + ny * .7, bx + nx, by + ny); g.stroke(); g.fill(); }
  path(); g.fill(); if (typeof b.what === 'string') { let n0 = 0; for (let i = 0; i < b.l.length; i++) { const s = b.l[i]; text(s, 0, -e + b.s * 1.42 + i * b.s * 1.3, b.s, { align: 'c', show: clamp((b.t * 24 - n0) / Math.max(1, s.length)) }); n0 += s.length; } } else b.what(b); g.restore();
}
const drawBubs = () => { if (!S.bubs?.length) return; for (const b of S.bubs) { if (b.a <= 0 || !S.panels.includes(b.p)) { b.dead = true; continue; } const [px, py] = b.p.page(b.x, b.y), L = typeof b.what === 'string' ? (Array.isArray(b.l) ? b.l : (b.l = b.what.split('|'))) : null; let w = b.w, hh = b.h; if (L) { w = 0; for (const q of L) w = Math.max(w, measure(q, b.s)); w += b.s * 1.5; hh = L.length * b.s * 1.3 + b.s * .9; } if (b.of) { const o = B.sat; B.sat = 1; drawTell(b, w, hh); B.sat = o; continue; }
  const cx = Math.max(w / 2 + 12, Math.min(W - w / 2 - 12, px + b.dx)), cy = Math.max(hh / 2 + 12, py + b.dy - hh / 2), g = B.g, o = B.sat; B.sat = 1; g.save(); g.globalAlpha = Math.max(0, b.a); g.translate(cx, cy); const k = b.u; g.scale(k, k); seed(b.seed & 63); const tx = (px - cx) * .82, ty = (py - cy) * .82, a = w / 2, e = hh / 2; blob([tx * .55 - 10, e - 2, tx, ty, tx * .55 + 13, e - 2, a * .7, e, a + 3, e * .5, a + 3, -e * .5, a * .7, -e, -a * .7, -e, -a - 3, -e * .5, -a - 3, e * .5, -a * .7, e].map((v, i) => i < 2 ? (i ? e - 2 : Math.max(-a * .7, Math.min(a * .7 - 24, tx * .55 - 10))) : i > 3 && i < 6 ? (i === 5 ? e - 2 : Math.max(-a * .7 + 24, Math.min(a * .7, tx * .55 + 13))) : v), b.col, K.pencil, 1.9, .6);
  if (L) for (let i = 0; i < L.length; i++) text(L[i], 0, -hh / 2 + b.s * 1.45 + i * b.s * 1.3, b.s, { align: 'c', show: Math.min(1, b.t * 3.2 - i * .4) }); else b.what(b); g.restore(); B.sat = o; } S.bubs = S.bubs.filter((b) => !b.dead); };
export function mark(f, d = 1) { S.marks.push({ f, d, t: 0 }); }
export const wipe = () => { S.panels.length = 0; S.tw.length = 0; S.marks.length = 0; S.cap = null; S.actors.length = 0; S.over = null; if (S.bubs) S.bubs.length = 0; };

// words on the page itself
export function* caption(s, o = {}) { const L = Array.isArray(s) ? s : [s]; S.cap = { l: L, x: o.x ?? 800, y: o.y ?? 470 - (L.length - 1) * 30, s: o.s || 44, u: 0, a: 1, col: o.col, al: o.al }; Snd.play('pencil', .35); yield to(S.cap, { u: 1 }, o.in || .35 + L.join('').length * .035, 'lin'); yield o.hold ?? 1; if (!o.keep) { yield to(S.cap, { a: 0 }, .3, 'lin'); S.cap = null; } }
// the other way to leave: everybody stops talking, the picture goes slowly, and there is a little white paper before the next thing
// has everything on the page been read
export const read = () => !(S.bubs || []).some((b) => b.of && b.t < rd(b.what));
export function* rest(d = 1.3, gap = .8) { for (const b of S.bubs || []) b.hold = Math.min(b.hold, b.t); for (const p of S.panels) to(p, { a: 0 }, d, 'io'); yield d + .1; wipe(); Snd.cut(); yield gap; }
// the cut. Mid motion, mid sound, nothing on the page, then how long it has been
export function* cut(s, o = {}) { wipe(); Snd.cut(); yield o.gap ?? .55; if (s) yield* caption(s, { s: 38, hold: o.hold ?? .9, ...o }); }
export function* title(num, name) {
  wipe(); yield .5; const q = { u: 0, a: 1, l: 0 }; S.over = () => { B.sat = 1; const g = B.g; g.save(); g.globalAlpha = q.a; text(name, 800, 482, 78, { align: 'c', show: q.u, w: 6.5 }); const w = measure(name, 78); seed(4); if (q.l > .02) line([800 - w / 2, 520, 800 - w / 2 + w * q.l * .5, 526, 800 - w / 2 + w * q.l, 519], K.pencil, 2.4); if (num) text(String(num), 800, 330, 34, { align: 'c', show: q.u * 2, col: K.pencil }); g.restore(); };
  Snd.play('pencil', .5); yield to(q, { u: 1 }, .7 + name.length * .075, 'lin'); yield to(q, { l: 1 }, .6, 'out'); yield 2; yield to(q, { a: 0 }, .5, 'lin'); S.over = null; yield .25;
}

// ---- small help without words: a pencil ghost of the gesture, only when the hand has not found it ---------------------------------
export function ghost(p, u, a = .75) { // p: page points [x,y,...], u time in s
  const m = p.length / 2, t = (u % 2.2) / 1.5; if (t > 1) return; const e = smooth(t) * (m - 1), j = Math.min(m - 2, e | 0), f = e - j, x = lerp(p[j * 2], p[j * 2 + 2], f), y = lerp(p[j * 2 + 1], p[j * 2 + 3], f), g = B.g, o = B.sat; B.sat = 1; g.save(); g.globalAlpha = a * Math.min(1, t * 6, (1 - t) * 6); g.setLineDash([3, 11]); g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = c(K.ink); g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 1; i <= j; i++) g.lineTo(p[i * 2], p[i * 2 + 1]); g.lineTo(x, y); g.stroke(); g.setLineDash([]); g.lineWidth = 2.6; g.fillStyle = c('#ffffff', .55); g.beginPath(); g.arc(x, y, 17, 0, 6.3); g.fill(); g.stroke(); g.restore(); B.sat = o;
}
export function drawCursor(view) {
  if (I.touch && !I.down) return; const g = B.g, r = I.down ? 9 : 13 + 7 * S.cursor, o = B.sat; B.sat = 1; seed(9); g.save(); g.globalAlpha = I.idle > 5 ? Math.max(0, 1 - (I.idle - 5)) : 1; g.lineWidth = I.down ? 3.4 : 2.4; g.strokeStyle = c('#fffaf0', .85); g.beginPath(); g.arc(I.x, I.y, r + 2.2, 0, 6.3); g.stroke(); g.strokeStyle = c(K.ink, .92); g.beginPath(); g.ellipse(I.x + n() * .6, I.y + n() * .6, r + n() * .7, r + n() * .7, 0, .3, 6.2); g.stroke(); if (I.down) dot(I.x, I.y, 4.5, K.ink); g.restore(); B.sat = o; S.cursor *= .8;
}
export const hot = () => { S.cursor = Math.min(1, S.cursor + .35); };
export { bleed, T };
