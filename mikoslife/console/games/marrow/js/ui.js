// MARROW SPRING: words and marks, printed with the same two drums as the world (red = bright ink, green = dark ink, black = bare paper).
import { ZONES, PX_PER_M, SUMMIT_H, HEART_H } from './level.js';
import { fmtTime, rng, clamp } from './util.js';

const A = '#f00', B = '#0f0', AB = '#ff0', P = '#000', HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';
export class UI {
  constructor(press) { this.p = press; this.key = ''; this.hit = []; this.mx = -1; this.my = -1; }
  get g() { return this.p.ui.getContext('2d'); }
  // everything is laid out on a sheet 720 high
  open() { const g = this.g, c = this.p.ui; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); this.s = Math.min(c.height / 720, c.width / 960); this.w = c.width / this.s; this.h = c.height / this.s; g.setTransform(this.s, 0, 0, this.s, 0, 0); this.hit.length = 0; this.p.uiDirty = true; }
  text(t, x, y, size, col, o = {}) { const g = this.g; g.font = `700 ${size}px ${HAND}`; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; try { g.letterSpacing = (o.space || 0) + 'px'; } catch (e) { /* old browser */ } g.fillStyle = g.strokeStyle = col; g.lineJoin = 'round'; g.fillText(t, x, y); if (o.fat !== 0) { g.lineWidth = o.fat ?? size * 0.035; g.strokeText(t, x, y); } const w = g.measureText(t).width; try { g.letterSpacing = '0px'; } catch (e) { /* same */ } return w; }
  measure(t, size, space = 0) { const g = this.g; g.font = `700 ${size}px ${HAND}`; return g.measureText(t).width + space * t.length; }
  torn(x, y, w, h, col, seed = 1, k = 3.5) { const g = this.g, R = rng(seed * 991), n = Math.max(4, Math.round(w / 26)), m = Math.max(2, Math.round(h / 26)); g.fillStyle = col; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(x + w * i / n, y + (R() - 0.5) * k); for (let i = 1; i <= m; i++) g.lineTo(x + w + (R() - 0.5) * k, y + h * i / m); for (let i = n - 1; i >= 0; i--) g.lineTo(x + w * i / n, y + h + (R() - 0.5) * k); for (let i = m - 1; i > 0; i--) g.lineTo(x + (R() - 0.5) * k, y + h * i / m); g.closePath(); g.fill(); }
  bone(x0, y0, x1, y1, r, col) { const g = this.g, l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * r, ny = (x1 - x0) / l * r; g.strokeStyle = g.fillStyle = col; g.lineWidth = r * 1.5; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); for (const [x, y] of [[x0, y0], [x1, y1]]) for (const s of [-1, 1]) { g.beginPath(); g.arc(x + nx * s * 0.8, y + ny * s * 0.8, r * 1.15, 0, 7); g.fill(); } }
  key_(t, x, y, size, dark) { const w = Math.max(size * 1.5, this.measure(t, size * 0.8) + size * 0.8), h = size * 1.42; this.torn(x, y - size * 1.05, w, h, dark ? P : B, t.length + 3, 2); this.text(t, x + w / 2, y - size * 0.06, size * 0.8, dark ? B : P, { align: 'center', fat: 0.4 }); return w; }

  draw(S, x) { // only when something on the sheet changed
    const q = S.mode + '|' + S.menu + '|' + (S.confirm ? S.confirm.sel : '') + '|' + this.p.W + '|' + this.p.H + '|' + this.mx + '|' + (S.mode === 'play' || S.mode === 'pause' ? [Math.max(0, Math.round((S.player.h - 77) / PX_PER_M)), S.charges, S.memory ? 1 + !!S.memory.used : 0, S.player.bone, Math.round((S.run ? S.run.bestH : 0) / 50), S.night].join() : '') + '|' + (S.banner ? S.banner.name + (S.banner.note || '') + Math.round(Math.min(1, S.banner.t * 5) * 6) + (S.banner.t > S.banner.dur - 0.25 ? 'o' : '') : '') + '|' + S.toasts.map((t) => t.text).join() + '|' + (S.ending ? S.ending.kind + S.ending.phase + (S.ending.photo ? Math.round(clamp(S.ending.pt || 0, 0, 1) * 30) : '') + (S.ending.t > 2.6) + (S.ending.t > 9) : '') + '|' + S.device + S.sound + S.pulse;
    if (q === this.key && !this.p.uiDirty) return; this.key = q; this.open();
    if (S.mode === 'title') this.title(S, x); else if (S.mode === 'pick' || S.mode === 'controls' || S.mode === 'pause') { if (S.back === 'title' && S.mode !== 'pause') this.sheet(S, x); else { this.hud(S); this.sheet(S, x); } } else if (S.mode === 'play') this.hud(S); else if (S.mode === 'ending') this.end(S, x);
    if (S.confirm) this.ask(S);
  }

  title(S, x) {
    const g = this.g, L = this.w * 0.055, y = this.h - 92, z = Math.min(172, this.w * 0.145); g.save(); g.translate(L, y); g.rotate(-0.022);
    this.text('marrow', 9, -7, z, AB, { fat: 9 }); this.text('marrow', 7, -5, z, A, { fat: 5 }); this.text('marrow', 0, 0, z, P, { fat: 5 }); const mw = this.measure('marrow', z); this.text('spring', mw - this.measure('spring', z * 0.3, 14) + 4, z * 0.36, z * 0.3, P, { space: 14, fat: 2 }); g.restore();
    this.list(x.items(), S.menu, this.w - Math.max(300, this.w * 0.25), this.h - 44 - x.items().length * 44, 32, true); if (S.stamps.length) this.text(`${S.stamps.length} of ${S.stampsAll} misprints found`, L + 6, this.h - 20, 17, P, { fat: 0.5 });
  }
  list(items, sel, x, y, size, dark, wide = 330) {
    const g = this.g; items.forEach((it, i) => { const yy = y + i * size * 1.38 + size, on = i === sel, w = this.measure(it.label, size); this.hit.push([x - 40, yy - size, wide, size * 1.34, i]); if (on) { this.torn(x - 16, yy - size * 0.86, w + 34, size * 1.24, A, i + 2, 4); this.bone(x - 62, yy - size * 0.28, x - 30, yy - size * 0.28, 5, dark ? P : B); } g.globalAlpha = 1; this.text(it.label, x, yy, size, it.dim ? (dark ? AB : A) : on ? (dark ? P : AB) : dark ? P : B, { fat: on ? 1.4 : 0.8 }); if (on && it.note) this.note = it.note; });
  }
  sheet(S, x) { // a torn sheet pinned over the picture
    const w = Math.min(640, this.w - 80), items = S.mode === 'controls' ? [] : x.items(), h = S.mode === 'controls' ? 436 : 150 + items.length * 50 + (S.mode === 'pick' ? 24 : 60), X = this.w / 2 - w / 2, Y = this.h / 2 - h / 2; this.torn(X + 9, Y + 9, w, h, A, 4, 6); this.torn(X, Y, w, h, P, 4, 6);
    const head = { pick: 'How do you climb?', pause: 'Paused', controls: 'Controls' }[S.mode]; this.text(head, X + 50, Y + 74, 50, A, { fat: 3 }); this.text(head, X + 46, Y + 71, 50, B, { fat: 2 });
    if (S.mode === 'controls') { const K = (k) => S.key(k), rows = [[K('coil'), 'Hold to coil, let go to jump'], [K('lean'), 'Lean. In the air, steer a little'], [K('echo'), 'Stand on your echo. Falling, it catches you'], [K('recall'), 'Back to the last bell'], [K('swap'), 'Change the old bone you wear'], [K('pause'), 'Pause']]; rows.forEach(([k, t], i) => { const y = Y + 128 + i * 47; const kw = this.key_(k, X + 48, y, 21); this.text(t, X + 48 + Math.max(150, kw + 18), y - 1, 22, B, { fat: 0.6 }); }); this.text('Back', X + w - 60, Y + h - 24, 26, B, { align: 'right' }); this.hit.push([X + w - 150, Y + h - 60, 130, 50, 'back']); return; }
    this.note = ''; this.list(items, S.menu, X + 88, Y + 98, 36, false, w - 90); if (this.note) this.text(this.note, X + 48, Y + h - 28, 21, B, { fat: 0.5 }); else if (S.mode === 'pause' && S.run) this.text(`${fmtTime(S.run.time).slice(0, -3)}, ${S.run.falls} ${S.run.falls === 1 ? 'fall' : 'falls'}, highest ${Math.max(0, Math.round((S.run.bestH - 77) / PX_PER_M))} m`, X + 48, Y + h - 28, 21, B, { fat: 0.5 });
  }
  ask(S) { const c = S.confirm, w = 520, X = this.w / 2 - w / 2, Y = this.h / 2 - 95; this.hit.length = 0; this.torn(X + 8, Y + 8, w, 190, AB, 9, 6); this.torn(X, Y, w, 190, P, 9, 6); this.text(c.text, this.w / 2, Y + 70, 30, B, { align: 'center' }); ['Yes', 'No'].forEach((t, i) => { const x = this.w / 2 + (i ? 80 : -80); if (c.sel === i) this.torn(x - 52, Y + 104, 104, 48, A, i + 5, 4); this.text(t, x, Y + 139, 32, c.sel === i ? AB : B, { align: 'center' }); this.hit.push([x - 60, Y + 98, 120, 60, i]); }); }

  hud(S) {
    const g = this.g, m = Math.max(0, Math.round((S.player.h - 77) / PX_PER_M)); this.torn(22, 20, 74 + String(m).length * 25, 58, P, 3, 4); const w = this.text(String(m), 38, 64, 44, B, { fat: 2 }); this.text('m', 42 + w, 64, 24, B, { fat: 1 });
    // echoes: three little yous. The bell when it can take you back
    const n = S.memory ? 4 : 3, X = this.w - 34 - n * 34; this.torn(X - 4, 20, n * 34 + 16, 52, P, 6, 4); for (let i = 0; i < 3; i++) this.mark(X + 18 + i * 33, 44, i < S.charges ? A : null); if (S.memory) this.bell(X + 18 + 3 * 34, 45, S.memory.used ? null : B);
    // how far: a line with a notch for every part
    const top = S.run && S.run.summited ? HEART_H : SUMMIT_H, y0 = this.h - 40, y1 = 110, xx = this.w - 26, at = (h) => y0 + (y1 - y0) * clamp(h / top, 0, 1); this.torn(xx - 11, y1 - 14, 22, y0 - y1 + 28, P, 12, 3); g.strokeStyle = B; g.lineWidth = 2; g.beginPath(); g.moveTo(xx, y0); g.lineTo(xx, y1); g.stroke(); for (const z of ZONES) if (z.h0 > 0 && z.h0 < top) { g.fillStyle = B; g.fillRect(xx - 5, at(z.h0) - 1, 10, 2); } if (S.run) { g.fillStyle = A; g.fillRect(xx - 7, at(S.run.bestH) - 1.5, 14, 3); } g.fillStyle = B; g.beginPath(); g.arc(xx, at(S.player.h), 7, 0, 7); g.fill();
    if (S.mode !== 'play') return; if (S.banner) this.banner(S.banner); S.toasts.forEach((t, i) => { const w = this.measure(t.text, 24) + 44, y = this.h - 58 - i * 46; this.torn(this.w / 2 - w / 2, y - 28, w, 42, P, t.text.length, 4); this.text(t.text, this.w / 2, y, 24, B, { align: 'center', fat: 0.8 }); });
  }
  mark(x, y, col) { const g = this.g; g.strokeStyle = B; g.fillStyle = col || P; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y - 2, 11, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.rect(x - 6, y + 6, 12, 7); g.fill(); g.stroke(); g.fillStyle = B; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 4.2, y - 2, 2.6, 0, 7); g.fill(); } }
  bell(x, y, col) { const g = this.g; g.strokeStyle = B; g.fillStyle = col || P; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 12, y + 8); g.quadraticCurveTo(x - 7, y + 2, x - 7, y - 4); g.arc(x, y - 4, 7, Math.PI, 0); g.quadraticCurveTo(x + 7, y + 2, x + 12, y + 8); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(x, y + 11, 3, 0, 7); g.stroke(); }
  banner(b) {
    const k = b.t > b.dur - 0.25 ? 0 : Math.min(1, b.t * 5); if (k <= 0) return; const z = 64, w = Math.max(this.measure(b.name, z), this.measure(b.sub || '', 27)) + 90, h = 118 + (b.sub2 ? 34 : 0) + (b.note ? 34 : 0), x = 24, y = 98, g = this.g; g.save(); g.beginPath(); g.rect(0, 0, (x + w + 30) * k, this.h); g.clip(); g.translate(x, y); g.rotate(-0.012); this.torn(0, 0, w, h, AB, b.name.length, 8); this.text(b.name, 40, 62, z, A, { fat: 3 }); this.text(b.name, 36, 65, z, P, { fat: 3 }); if (b.sub) this.text(b.sub, 40, 104, 27, P, { fat: 0.8 }); if (b.sub2) this.text(b.sub2, 40, 138, 24, A, { fat: 0.8 }); if (b.note) this.text(b.note, 40, 104 + (b.sub2 ? 68 : 34), 23, P, { fat: 0.6 }); g.restore();
  }

  end(S, x) {
    const E = S.ending, g = this.g; if (E.phase === 0) return;
    if (E.kind === 'heart') { if (E.t > 3) { const t = 'It was beating all along', w = this.measure(t, 54) + 80; this.torn(60, 90, w, 96, P, 5, 7); this.text(t, 100, 154, 54, B, { fat: 2 }); const q = `${fmtTime(E.time)}, ${E.falls} ${E.falls === 1 ? 'fall' : 'falls'}`; this.torn(60, 200, this.measure(q, 26) + 44, 46, P, 8, 4); this.text(q, 80, 231, 26, B, { fat: 0.8 }); } if (E.t > 9) { this.torn(60, 262, 212, 66, P, 9, 5); this.list(x.items(), 0, 142, 270, 34, false, 160); } return; }
    if (!E.photo) return; const k = clamp(E.pt || 0, 0, 1), e = 1 - (1 - k) ** 3; if (k <= 0) return;
    // the photograph: the live picture, seen through a window in a sheet of paper
    const W = this.w, H = this.h, pw = W + (Math.min(W * 0.6, H * 1.02) - W) * e, ph = H + (H * 0.68 - H) * e, cx = W / 2 + (W * 0.355 - W / 2) * e, cy = H / 2 + (H * 0.42 - H / 2) * e, r = -0.028 * e; g.fillStyle = P; g.fillRect(0, 0, W, H); g.save(); g.translate(cx, cy); g.rotate(r); g.fillStyle = AB; g.fillRect(-pw / 2 - 12, -ph / 2 - 12, pw + 36, ph + 100); g.fillStyle = P; g.fillRect(-pw / 2 - 22, -ph / 2 - 22, pw + 44, ph + 104); g.fillStyle = B; g.fillRect(-pw / 2 - 23, -ph / 2 - 22, 1.6, ph + 104); g.fillRect(-pw / 2 - 22, -ph / 2 - 23, pw + 44, 1.6); g.clearRect(-pw / 2, -ph / 2, pw, ph);
    if (e > 0.96) { this.text('At the top', -pw / 2 + 4, ph / 2 + 50, 42, B, { fat: 1.6 }); this.text(E.date, pw / 2 - 4, ph / 2 + 48, 24, B, { align: 'right', fat: 0.6 }); } g.restore();
    if (e > 0.96) { const X = W * 0.74; this.text(fmtTime(E.time), X, H * 0.24, 54, A, { fat: 3 }); this.text(fmtTime(E.time), X - 4, H * 0.24 - 3, 54, B, { fat: 2 }); const n = S.met.length, L = [E.isBest ? 'Your best climb' : `Best ${fmtTime(E.prev)}`, `${E.falls} ${E.falls === 1 ? 'fall' : 'falls'}`, `${n} of 8 neighbours met`]; L.forEach((t, i) => this.text(t, X, H * 0.24 + 46 + i * 36, 25, B, { fat: 0.7 })); if (E.t > 2.6) this.list(x.items(), S.menu, X, H * 0.62, 32, false, 330); }
  }
  hover(px, py) { const x = px * this.p.d / this.s, y = py * this.p.d / this.s; for (const h of this.hit) if (x > h[0] && x < h[0] + h[2] && y > h[1] && y < h[1] + h[3]) return h[4]; return null; }
}
