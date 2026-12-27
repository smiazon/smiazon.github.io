// MARROW SPRING: a climb written down: position and lean, five times a second, thinned out when it gets long.
import { wrapAngle, lerp } from './util.js';

const MAX = 9000; // samples kept (54 KB); past that every second one is dropped and the pace halves

export class Trace {
  constructor() { this.buf = new Int16Array(MAX * 3); this.clear(); }
  clear() { this.n = 0; this.step = 0.2; }

  push(t, x, h, th) {
    // one sample per step; a run continued from a save may have a gap, which is filled with the last place
    let i = Math.floor(t / this.step);
    if (i < this.n) return;
    if (i >= MAX) {
      for (let k = 0; k * 2 < this.n; k++) for (let j = 0; j < 3; j++) this.buf[k * 3 + j] = this.buf[k * 6 + j];
      this.n = Math.ceil(this.n / 2); this.step *= 2;
      i = Math.floor(t / this.step);
      if (i < this.n || i >= MAX) return;
    }
    const b = this.buf, c = (v) => Math.max(-32767, Math.min(32767, Math.round(v)));
    for (let k = this.n; k <= i; k++) { b[k * 3] = c(x); b[k * 3 + 1] = c(h); b[k * 3 + 2] = c(wrapAngle(th) * 10000); }
    this.n = i + 1;
  }

  get length() { return this.n * this.step; }

  // Smooth position at a moment, or null once the climb is over.
  at(t, out) {
    const f = t / this.step, i = Math.floor(f), k = f - i, b = this.buf, n = this.n;
    if (i < 0 || i + 1 >= n) return null;
    const g = (q, j) => b[Math.max(0, Math.min(n - 1, q)) * 3 + j];
    const cr = (j) => {
      const p0 = g(i - 1, j), p1 = g(i, j), p2 = g(i + 1, j), p3 = g(i + 2, j);
      if (Math.abs(p2 - p1) > 900) return k < 0.5 ? p1 : p2; // a bell took you back: jump, do not glide
      return p1 + 0.5 * k * (p2 - p0 + k * (2 * p0 - 5 * p1 + 4 * p2 - p3 + k * (3 * (p1 - p2) + p3 - p0)));
    };
    out.x = cr(0); out.y = -cr(1);
    const a = g(i, 2) / 10000, c = g(i + 1, 2) / 10000;
    out.th = a + wrapAngle(c - a) * k;
    out.vx = (g(i + 1, 0) - g(i, 0)) / this.step;
    out.face = lerp(a, c, k) < 0.06 ? 1 : -1;
    return out;
  }

  save() {
    const u = new Uint8Array(this.buf.buffer, 0, this.n * 6);
    let s = '';
    for (let i = 0; i < u.length; i += 8190) s += String.fromCharCode(...u.subarray(i, i + 8190));
    return { step: this.step, n: this.n, d: btoa(s) };
  }
  static load(o) {
    try {
      if (!o || !o.d || !(o.n > 0) || o.n > MAX) return null;
      const s = atob(o.d), t = new Trace(), u = new Uint8Array(t.buf.buffer);
      if (s.length !== o.n * 6) return null;
      for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      t.n = o.n; t.step = o.step || 0.2;
      return t;
    } catch { return null; }
  }
}
