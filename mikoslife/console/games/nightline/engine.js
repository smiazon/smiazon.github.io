// NIGHTLINE: engines, made as recordings are: short loops at a few speeds, with the foot down and off it, crossfaded by revs and load.
const RATE = 32000, ANCH = [1300, 2700, 4600, 7000]; // rpm each loop was "recorded" at
/** what makes them different: uneven firing, the size of the pipe (two resonances), how hard it rasps, a whine on top */
const VOICE = { 4: { f1: 175, f2: 760, rasp: 0.9, even: 0.94, sub: 0.25, whine: 0.1, turbo: 1 }, 6: { f1: 150, f2: 620, rasp: 0.6, even: 0.97, sub: 0.35, whine: 0.12, turbo: 0.6 }, 8: { f1: 82, f2: 330, rasp: 0.75, even: 0.55, sub: 0.9, whine: 0, turbo: 0 }, 10: { f1: 190, f2: 980, rasp: 0.7, even: 0.8, sub: 0.2, whine: 0.2, turbo: 0 }, 12: { f1: 230, f2: 1250, rasp: 0.4, even: 0.98, sub: 0.15, whine: 0.3, turbo: 0 } };
export const voiceOf = (cyl) => VOICE[cyl] || VOICE[6];
const cache = new Map();
function loop(ctx, cyl, rpm, on) {
  const v = voiceOf(cyl), cycles = Math.max(6, Math.round(rpm / 120 * 0.9)), len = Math.round(cycles * 120 / rpm * RATE), n = cycles * cyl, d = new Float32Array(len), per = len / n, tail = Math.min(len, Math.round(RATE * (on ? 0.045 : 0.03))), T = 6.28318 / RATE; let seed = cyl * 977 + rpm; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // one bang per cylinder. A V8 with a cross plane fires in a limp, which is the burble
  const amp = [], off = []; for (let c = 0; c < cyl; c++) { amp.push(1 - (1 - v.even) * (c % 2 ? 1 : 0.15) * (0.6 + rnd() * 0.5)); off.push((1 - v.even) * (c % 4 === 1 ? 0.32 : c % 4 === 2 ? -0.2 : 0)); }
  const pulse = new Float32Array(tail); let lp = 0; for (let i = 0; i < tail; i++) { const e = Math.exp(-i / RATE * (on ? 70 : 95)), q = i * T, nz = rnd() * 2 - 1; lp += (nz - lp) * 0.35; pulse[i] = e * (Math.sin(q * v.f1) + (on ? 0.75 : 0.35) * Math.sin(q * v.f2 + 0.6) * Math.exp(-i / RATE * 60) + lp * v.rasp * (on ? 0.9 : 0.35) * Math.exp(-i / RATE * 120)) * Math.min(1, i / 8); }
  for (let k = 0; k < n; k++) { const c = k % cyl, a = amp[c] * (0.93 + rnd() * 0.14), s = Math.round((k + off[c]) * per); for (let i = 0; i < tail; i++) { let j = (s + i) % len; if (j < 0) j += len; d[j] += pulse[i] * a; } }
  // the crank underneath and the gears on top: whole numbers of turns, so the loop has no seam
  for (let i = 0; i < len; i++) { const p = 6.28318 * i / len; d[i] += v.sub * 0.8 * Math.sin(p * cycles * cyl / 2) + v.sub * 0.4 * Math.sin(p * cycles * 2) + v.whine * 0.3 * Math.sin(p * cycles * 2 * 9 + Math.sin(p * cycles) * 0.5); }
  let m = 0, avg = 0; for (let i = 0; i < len; i++) avg += d[i] / len; const g = on ? 1.5 : 0.9; for (let i = 0; i < len; i++) { d[i] = Math.tanh((d[i] - avg) * g * 0.7); m += d[i] * d[i]; } m = 0.2 / Math.sqrt(m / len); for (let i = 0; i < len; i++) d[i] *= m; const b = ctx.createBuffer(1, len, RATE); b.copyToChannel(d, 0); return b;
}
export function loops(ctx, cyl) { let L = cache.get(cyl); if (!L) cache.set(cyl, (L = ANCH.map((r) => [loop(ctx, cyl, r, true), loop(ctx, cyl, r, false)]))); return L; }
export class Engine {
  /** full = every loop (your own car). Otherwise three loops, enough for a car across the road */
  constructor(ctx, out, full) { this.ctx = ctx; this.out = out; this.full = full; this.nodes = []; this.cyl = 0; }
  set(cyl) { if (this.cyl === cyl) return; this.stop(); this.cyl = cyl; const L = loops(this.ctx, cyl); L.forEach((p, i) => { if (!this.full && i === 0) return; for (let k = 0; k < (this.full ? 2 : 1); k++) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = p[k]; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.out); s.start(0, Math.random() * p[k].duration * 0.9); this.nodes.push({ s, g, r: ANCH[i], i, k }); } }); }
  stop() { for (const n of this.nodes) { n.s.stop(); n.s.disconnect(); n.g.disconnect(); } this.nodes = []; this.cyl = 0; }
  update(rpm, load, vol, dop = 1) {
    const t = this.ctx.currentTime, lo = this.full ? 0 : 1; let a = lo; while (a < 2 && rpm > ANCH[a + 1]) a++; const f = Math.max(0, Math.min(1, (rpm - ANCH[a]) / (ANCH[a + 1] - ANCH[a])));
    for (const n of this.nodes) { const w = n.i === a ? Math.cos(f * 1.5708) : n.i === a + 1 ? Math.sin(f * 1.5708) : 0, l = this.full ? (n.k ? Math.sqrt(1 - load) : Math.sqrt(load)) : 1; n.g.gain.setTargetAtTime(w * l * vol, t, 0.025); n.s.playbackRate.setTargetAtTime(Math.max(0.3, Math.min(3, rpm / n.r * dop)), t, 0.02); }
  }
}
