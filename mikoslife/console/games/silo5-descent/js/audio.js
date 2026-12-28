/* SILO 5: DESCENT. The complete audio engine.
 *
 * Every sound is a recording (sfx/real.bin, credits in sfx/CREDITS.md). real.js bends them into the
 * eleven people and lays the floors' beds. Only the echoes of the rooms are worked out here.
 *
 *   part 1  helpers
 *   part 2  rooms: impulse responses
 *   part 3  the worker: puts sounds together away from the picture
 *   part 4  the live engine: graph, rooms, spots, actors
 *   part 5  AU, the contract with the game
 *
 * The worker is this same file, loaded a second time. If a worker is not allowed, the page does the work.
 */
import * as REAL from './real.js';
const { WHO, UNDER, CANE, DOOR, SURFACES } = REAL;

/* ===================================================================== */
/* 1. helpers                                                            */
/* ===================================================================== */
const PI = Math.PI,
  TAU = PI * 2;
const num = (v, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, u) => a + (b - a) * u;
const sst = (a, b, v) => {
  const u = clamp((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};

// Seeded random, so a sound can be rebuilt exactly while it is being tuned.
function dice(seed) {
  let s = seed >>> 0 || 1;
  const R = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  R.r = (a, b) => a + (b - a) * R();
  R.i = (a, b) => Math.floor(a + (b - a + 1) * R());
  R.pick = (a) => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
  R.yes = (p) => R() < p;
  R.g = () => (R() + R() + R() + R() - 2) * 0.87; // roughly a bell curve
  return R;
}

const pole = (f, sr) => 1 - Math.exp((-TAU * Math.min(f, sr * 0.45)) / sr);
const IDS = Object.keys(WHO);
const lines = (id, what) => (REAL.takes(id, what) ? { length: REAL.takes(id, what) } : null);

/* ===================================================================== */
/* 2. rooms                                                              */
/* ===================================================================== */
/* dim = width, height, length in metres. refl = how much each wall gives back.
 * T = seconds to fade by 60 dB, for lows, mids, highs and air. g = level. */
const ROOM = {
  closet: {
    dim: [1.1, 2.1, 0.9],
    refl: 0.72,
    T: [0.16, 0.13, 0.1, 0.05],
    len: 0.3,
    late: 0.5,
    g: 0.9,
    modes: [
      [156, 0.2, 0.1],
      [231, 0.16, 0.08],
    ],
  },
  office: { dim: [4.6, 2.7, 3.7], refl: 0.6, T: [0.5, 0.36, 0.26, 0.14], len: 0.6, late: 0.6, g: 0.75 },
  corridor: {
    dim: [23, 2.7, 2.1],
    refl: 0.7,
    T: [0.95, 0.85, 0.55, 0.25],
    len: 1.1,
    late: 0.7,
    g: 0.8,
    flut: { p: 0.0123, g: 0.84, n: 40, a: 0.25 },
  },
  concrete: { dim: [9, 3.1, 7], refl: 0.84, T: [1.6, 1.5, 1, 0.42], len: 1.7, late: 0.9, g: 0.9 },
  wide: { dim: [27, 3.6, 17], refl: 0.82, T: [2.6, 2.2, 1.35, 0.5], len: 2.6, late: 0.85, g: 0.95 },
  // Tanks on both sides. They keep a few notes for themselves.
  steel: {
    dim: [15, 6.5, 11],
    refl: 0.9,
    T: [2.3, 3, 2.5, 1.1],
    len: 3.3,
    late: 1,
    g: 0.95,
    modes: [
      [87, 3, 0.02],
      [131, 3.6, 0.022],
      [212, 4, 0.02],
      [347, 3.2, 0.016],
      [561, 2.6, 0.012],
      [883, 2, 0.01],
      [1406, 1.5, 0.006],
    ],
  },
  gallery: {
    dim: [18, 2.8, 3.1],
    refl: 0.78,
    T: [1.1, 1.3, 1, 0.42],
    len: 1.5,
    late: 0.75,
    g: 0.85,
    flut: { p: 0.0181, g: 0.85, n: 60, a: 0.3 },
  },
  long: {
    dim: [74, 2.8, 3.1],
    refl: 0.86,
    T: [1.6, 2.1, 1.5, 0.55],
    len: 2.6,
    late: 0.8,
    g: 0.9,
    flut: { p: 0.0181, g: 0.88, n: 80, a: 0.25 },
    slap: { t: 0.29, g: 0.55, n: 4, a: 0.5 },
  },
  // Every sound also goes down the shafts, 25 m, and comes back late.
  shafts: {
    dim: [17, 4.5, 13],
    refl: 0.84,
    T: [2.3, 1.9, 1.1, 0.4],
    len: 3.2,
    late: 0.8,
    g: 0.95,
    slap: { t: 0.146, g: 0.7, n: 7, a: 0.9 },
    modes: [
      [68, 2.6, 0.012],
      [97, 2.2, 0.01],
    ],
  },
  dust: { dim: [12, 4.6, 8], refl: 0.6, T: [1.3, 0.95, 0.5, 0.16], len: 1.3, late: 0.7, g: 0.8 },
  mill: { dim: [24, 7, 15], refl: 0.7, T: [2.2, 1.6, 0.8, 0.25], len: 2.2, late: 0.8, g: 0.85 },
  // A concrete tube, 8 m across, 30 m high. Whatever you say goes round and round.
  bin: {
    dim: [8, 30, 8],
    refl: 0.93,
    T: [5.6, 5, 3.2, 1.1],
    len: 4.8,
    late: 0.65,
    g: 1,
    flut: { p: 0.0233, g: 0.955, n: 150, a: 0.55 },
    slap: { t: 0.175, g: 0.66, n: 8, a: 0.55 },
  },
  hopper: {
    dim: [21, 6, 14],
    refl: 0.88,
    T: [4, 3.6, 2.4, 0.95],
    len: 3.6,
    late: 0.95,
    g: 0.95,
    modes: [
      [62, 3.4, 0.02],
      [98, 3.2, 0.015],
    ],
  },
  cathedral: {
    dim: [57, 13, 33],
    refl: 0.88,
    T: [7, 6.4, 4, 1.4],
    len: 5.2,
    late: 1,
    g: 1,
    slap: { t: 0.33, g: 0.5, n: 3, a: 0.3 },
  },
  // Low and wet. A few notes stand still in the water.
  tunnel: {
    dim: [30, 2.4, 3],
    refl: 0.86,
    T: [3.2, 2.4, 1.3, 0.5],
    len: 2.7,
    late: 0.8,
    g: 0.9,
    flut: { p: 0.014, g: 0.88, n: 80, a: 0.35 },
    modes: [
      [71, 2.8, 0.016],
      [114, 2.4, 0.018],
      [143, 2.2, 0.016],
      [229, 1.7, 0.012],
      [343, 1.3, 0.008],
    ],
  },
  deep: {
    dim: [96, 2.4, 3],
    refl: 0.9,
    T: [4.6, 3.6, 1.7, 0.55],
    len: 4,
    late: 0.8,
    g: 0.95,
    flut: { p: 0.014, g: 0.9, n: 100, a: 0.25 },
    slap: { t: 0.37, g: 0.5, n: 4, a: 0.35 },
    modes: [
      [71, 3.8, 0.014],
      [114, 3, 0.016],
      [143, 2.6, 0.014],
      [229, 2, 0.008],
    ],
  },
  // Corrugated steel. Each ridge answers a little later, so a clap comes back as a chirp.
  shed: {
    dim: [36, 9.5, 21],
    refl: 0.88,
    T: [2.3, 3.4, 2.6, 1.1],
    len: 3.6,
    late: 0.9,
    g: 0.95,
    chirp: 1,
    modes: [
      [74, 2.6, 0.018],
      [119, 2.8, 0.014],
      [188, 2.4, 0.01],
    ],
  },
  // Outside. Almost nothing comes back, and what does is far away.
  air: {
    dim: [160, 60, 120],
    refl: 0.4,
    T: [1.7, 1.3, 0.7, 0.2],
    len: 2,
    late: 0.3,
    g: 0.55,
    slap: { t: 0.41, g: 0.35, n: 3, a: 0.6 },
  },
};
function* roomIR(s, sr, R) {
  const n = Math.floor(s.len * sr),
    out = [new Float32Array(n), new Float32Array(n)],
    [X, Y, Z] = s.dim;
  // Early reflections: mirror images of a source a few steps away from you.
  const me = [X * 0.42, 1.7, Z * 0.36],
    you = [clamp(X * 0.42 + 3.1, 0.3, X - 0.3), Math.min(Y - 0.3, 2.6), clamp(Z * 0.36 + 2.2, 0.3, Z - 0.3)];
  const d0 = Math.hypot(you[0] - me[0], you[1] - me[1], you[2] - me[2]),
    im = (k, L, p) => (k & 1 ? (k + 1) * L - p : k * L + p);
  const N = Math.min(X, Y, Z) < 4 ? 5 : 3;
  let late0 = 0.012 + 0.0012 * Math.cbrt(X * Y * Z);
  for (let a = -N; a <= N; a++)
    for (let b = -N; b <= N; b++)
      for (let c = -N; c <= N; c++) {
        const o = Math.abs(a) + Math.abs(b) + Math.abs(c);
        if (!o || o > N + 1) continue;
        const dx = im(a, X, you[0]) - me[0],
          dy = im(b, Y, you[1]) - me[1],
          dz = im(c, Z, you[2]) - me[2],
          d = Math.hypot(dx, dy, dz);
        const t = (d - d0) / 343 + R() * 0.0006;
        if (t < 0.0004 || t > s.len * 0.7) continue;
        const g = ((Math.pow(s.refl, o) * d0) / d) * 2.2 * (R.yes(0.5) ? 1 : -1),
          pan = dx / d,
          soft = 0.75 / (1 + 0.5 * o);
        for (let ch = 0; ch < 2; ch++) {
          const v = g * Math.sqrt(0.5 + 0.42 * (ch ? pan : -pan));
          let y = 0;
          const st = Math.floor((t + (ch ? -pan : pan) * 0.0003 + 0.0003) * sr);
          for (let i = 0; i < 40 && st + i < n; i++) {
            y += soft * ((i === 0 ? v : 0) - y);
            out[ch][st + i] += y;
          }
        }
      }
  yield;
  // The tail: noise in four bands. Each band dies at its own speed.
  for (let ch = 0; ch < 2; ch++) {
    const x = out[ch],
      c1 = pole(260, sr),
      c2 = pole(1300, sr),
      c3 = pole(5200, sr),
      k = s.T.map((T) => Math.exp(-6.9 / (T * sr))),
      e = [1, 1, 1, 1];
    let l1 = 0,
      l2 = 0,
      l3 = 0;
    const lv = s.late * 0.055;
    for (let i = 0; i < n; i++) {
      const w = R() * 2 - 1;
      l1 += c1 * (w - l1);
      l2 += c2 * (w - l2);
      l3 += c3 * (w - l3);
      for (let b = 0; b < 4; b++) e[b] *= k[b];
      const t = i / sr,
        up = 1 - Math.exp(-t / late0);
      x[i] += lv * up * up * (l1 * 3.2 * e[0] + (l2 - l1) * 1.7 * e[1] + (l3 - l2) * e[2] + (w - l3) * 0.7 * e[3]);
      if ((i & 16383) === 16383) yield;
    }
    const puff = (t, a, wd, lpf) => {
      const b = Math.floor(t * sr),
        m = Math.max(4, Math.floor(wd * sr)),
        c = pole(lpf, sr);
      let l = 0;
      const q = (a / Math.sqrt(m)) * 3;
      for (let i = 0; i < m * 3 && b + i < n; i++) {
        l += c * (R() * 2 - 1 - l);
        x[b + i] += q * l * Math.min(1, i / (m * 0.3)) * Math.exp(-i / m);
      }
    };
    // Flutter: two hard walls throwing one sound at each other.
    if (s.flut)
      for (let i = 1; i <= s.flut.n; i++)
        puff(
          i * s.flut.p * (1 + 0.002 * R.g()),
          s.flut.a * Math.pow(s.flut.g, i) * ((i + ch) & 1 ? 1 : 0.6),
          0.0005 + 0.00016 * i,
          9000 * Math.pow(0.975, i) + 500,
        );
    yield;
    // Slap: the far wall, or the bottom of a shaft.
    if (s.slap)
      for (let i = 1; i <= s.slap.n; i++)
        puff(
          i * s.slap.t * (1 + 0.01 * R.g()),
          s.slap.a * Math.pow(s.slap.g, i),
          0.006 + 0.008 * i,
          3200 * Math.pow(0.7, i) + 300,
        );
    if (s.chirp) {
      let p = 0;
      for (let i = 0; i < 0.085 * sr; i++) {
        const u = i / (0.085 * sr);
        p += (TAU * lerp(3400, 620, Math.sqrt(u))) / sr;
        const b = i + Math.floor(0.03 * sr);
        x[b] += 0.05 * Math.sin(p + ch) * Math.sin(PI * u);
      }
    }
    if (s.modes)
      for (const [f, T, a] of s.modes) {
        const w = (TAU * f) / sr,
          r = Math.exp(-6.9 / (T * sr)),
          p = R() * TAU;
        let c = Math.cos(p),
          q = Math.sin(p);
        const cw = Math.cos(w) * r,
          sw = Math.sin(w) * r;
        for (let i = 0; i < n; i++) {
          const t = c * cw - q * sw;
          q = q * cw + c * sw;
          c = t;
          x[i] += a * q * 0.6 * Math.min(1, i / 400);
        }
      }
    yield;
  }
  let en = 0;
  for (const x of out) {
    let h = 0,
      p = 0;
    const c = 1 - pole(30, sr),
      f = Math.floor(n * 0.75);
    for (let i = 0; i < n; i++) {
      h = c * (h + x[i] - p);
      p = x[i];
      x[i] = h * (i > f ? 0.5 + 0.5 * Math.cos((PI * (i - f)) / (n - f)) : 1);
      en += x[i] * x[i];
    }
  }
  const g = s.g / Math.sqrt(en / 2 + 1e-12);
  for (const x of out) for (let i = 0; i < n; i++) x[i] *= g;
  return { ch: out, sr };
}

/* ===================================================================== */
/* 3. the worker                                                         */
/* ===================================================================== */
// ir/<room> is worked out. Everything else is put together from recordings, and says which ones are missing.
function render(key, sr, seed, arg) {
  if (!key.startsWith('ir/')) return REAL.make(key, seed, arg);
  const g = roomIR(ROOM[key.slice(3)], sr, dice(seed));
  let r;
  do r = g.next();
  while (!r.done);
  return r.value;
}
const WORKER = 'silo5-audio';
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope && self.name === WORKER) {
  self.onmessage = (e) => {
    const { id, key, sr, seed, arg, list, clips } = e.data;
    if (list) return REAL.list(list, sr);
    if (clips) for (const [n, d] of clips) REAL.give(n, d);
    try {
      const r = render(key, sr, seed, arg);
      if (r.miss) self.postMessage({ id, miss: r.miss });
      else
        self.postMessage(
          { id, ch: r.ch, sr: r.sr },
          r.ch.map((c) => c.buffer),
        );
    } catch (err) {
      self.postMessage({ id, err: String((err && err.stack) || err) });
    }
  };
  self.postMessage({ hello: 1 });
}

/* ===================================================================== */
/* 4. the live engine                                                    */
/* ===================================================================== */
/*   voice ─ cloth ─ gain ┬─ occlusion ─ distance ─ HRTF ──────────┐
 *                        └─ dull ─ lean ─ small / middle / big ─ rooms ┤
 *   feet, stick, bones ── (the same, at floor height) ────────────┤
 *   bed (outside through the windows, inside) ─ hold ─────────────┴─ hidden ─┐
 *   you: steps, breath, heart, counter, radio ───────────────────────────────┴─ limiter ─ cut ─ volume
 */
/* The ten floors. r = rooms for tight, normal and wide places. th = where they blend,
 * in metres of open. out = heard through the windows, in = inside. sign = how much of the
 * neon gets here. ev = what the building does, how often. gap = seconds between them. */
const FLOOR = {
  0: {
    ids: [],
    r: ['air', 'air', 'air'],
    th: [1, 2, 4],
    out: { wind: 1, pane: 0.25, city: 1, quay: 1.1, sheet: 0.5 },
    in: { 'drone/0': 0.3 },
    sign: 0.8,
    win: 0.9,
    gap: [14, 30],
    ev: { horn: 3, train: 2, groan: 1 },
  },
  10: {
    ids: ['jaw'],
    r: ['closet', 'concrete', 'wide'],
    th: [1.2, 2.5, 7],
    out: { wind: 1, pane: 1, sheet: 1, city: 0.8, quay: 0.4 },
    in: { rumble: 0.5, 'drone/10': 0.4 },
    sign: 1,
    win: 0.25,
    gap: [11, 28],
    ev: { groan: 3, horn: 1.2, train: 1, glass: 0.8, drip: 1, maybe: 0.7, bang: 0.6 },
  },
  9: {
    ids: ['clock'],
    r: ['closet', 'concrete', 'steel'],
    th: [1.2, 2.2, 6],
    out: { wind: 0.8, pane: 0.5, sheet: 0.8, city: 0.4 },
    in: { rumble: 0.6, 'drone/9': 0.5 },
    sign: 0.5,
    win: 0.12,
    gap: [12, 30],
    ev: { groan: 4, bang: 1.2, knock: 0.8, maybe: 0.8, horn: 0.5, chain: 0.7 },
  },
  8: {
    ids: ['pilgrim'],
    r: ['closet', 'gallery', 'long'],
    th: [1, 1.7, 4.2],
    out: { wind: 1.35, pane: 1.1, sheet: 1.2, city: 0.7, quay: 0.6 },
    in: { rumble: 0.4, 'drone/8': 0.35 },
    sign: 0.8,
    win: 0.3,
    gap: [10, 26],
    ev: { groan: 4, horn: 1, train: 1, chain: 0.6, maybe: 0.5 },
  },
  7: {
    ids: ['veil'],
    r: ['closet', 'concrete', 'shafts'],
    th: [1.2, 2.2, 6],
    out: { wind: 0.5, pane: 0.25, sheet: 0.4, city: 0.2 },
    in: { rumble: 0.8, 'drone/7': 0.55 },
    sign: 0.3,
    win: 0.08,
    gap: [13, 34],
    ev: { drip: 2, groan: 2.5, grain: 1.5, maybe: 1.2, knock: 0.7 },
  },
  6: {
    ids: ['miller'],
    r: ['closet', 'dust', 'mill'],
    th: [1.2, 2.2, 6],
    out: { wind: 0.4, sheet: 0.5 },
    in: { rumble: 0.8, 'drone/6': 0.55, trickle: 1 },
    sign: 0.22,
    win: 0.06,
    gap: [11, 28],
    ev: { grain: 3.5, groan: 2, chain: 1, bang: 0.8, knock: 0.6 },
  },
  5: {
    ids: ['weeper'],
    r: ['closet', 'concrete', 'bin'],
    th: [1.1, 1.6, 3],
    out: { wind: 0.25 },
    in: { rumble: 0.7, 'drone/5': 0.5, trickle: 0.35 },
    sign: 0,
    win: 0.02,
    gap: [16, 40],
    ev: { drip: 2, grain: 1.5, groan: 1.5, knock: 1 },
  },
  4: {
    ids: ['still'],
    r: ['closet', 'office', 'corridor'],
    th: [1, 1.6, 3.6],
    out: { wind: 0.45, pane: 0.3, city: 0.2, sheet: 0.3 },
    in: { rumble: 0.45, 'drone/4': 0.4, tube: 0.7, elec: 0.6 },
    sign: 0.4,
    win: 0.1,
    gap: [18, 44],
    ev: { knock: 1.6, thud: 1, maybe: 1.6, groan: 0.8, switch: 1 },
  },
  3: {
    ids: ['laugher', 'crier'],
    r: ['closet', 'hopper', 'cathedral'],
    th: [1.3, 2.6, 7.5],
    out: { wind: 0.45, sheet: 0.5 },
    in: { rumble: 0.9, 'drone/3': 0.6, elec: 0.7 },
    sign: 0.15,
    win: 0.05,
    gap: [13, 32],
    ev: { groan: 4, bang: 1.5, chain: 1.2, drip: 1, grain: 0.8 },
  },
  2: {
    ids: ['source'],
    r: ['closet', 'tunnel', 'deep'],
    th: [1, 1.5, 3.6],
    out: { wind: 0.12 },
    in: { rumble: 1, 'drone/2': 0.7, slosh: 0.7, melt: 1, elec: 1.6 },
    sign: 0,
    win: 0,
    gap: [14, 34],
    ev: { drip: 3, groan: 2, maybe: 1, thud: 0.8 },
  },
  1: {
    ids: ['foreman'],
    r: ['closet', 'concrete', 'shed'],
    th: [1.3, 2.5, 7],
    out: { wind: 0.8, city: 0.5, quay: 0.6, sheet: 1.3 },
    in: { rumble: 0.5, 'drone/1': 0.55, boom: 0.9, melt: 0.8, elec: 0.5 },
    sign: 0.15,
    win: 0.15,
    gap: [11, 28],
    ev: { groan: 2.5, train: 1.5, bang: 1, chain: 1, drip: 1.5, horn: 0.6 },
  },
  end: {
    ids: [],
    r: ['air', 'air', 'air'],
    th: [1, 2, 4],
    out: { wind: 0.55, city: 1.1, quay: 1 },
    in: { 'drone/0': 0.55 },
    sign: 0.22,
    win: 1,
    gap: [16, 34],
    ev: { train: 2, horn: 3 },
  },
};
// How loud each layer is before anything else happens. The loops are at even levels.
const LAYER = {
  wind: 0.16,
  pane: 0.085,
  sheet: 0.55,
  city: 0.1,
  quay: 0.13,
  rumble: 0.13,
  drone: 0.11,
  tube: 0.13,
  elec: 0.32,
  trickle: 0.4,
  melt: 0.42,
  slosh: 0.2,
  boom: 0.16,
};
const EVENT = {
  groan: 0.34,
  drip: 0.16,
  bang: 0.42,
  chain: 0.24,
  whisper: 0.32,
  glass: 0.36,
  grain: 0.3,
  phone: 0.34,
  fall: 0.8,
  thud: 0.4,
  horn: 0.2,
  train: 0.16,
  maybe: 0.17,
  meet: 0.36,
  knock: 0.24,
  switch: 0.05,
};
const TAKES = {
  groan: 3,
  drip: 5,
  bang: 2,
  chain: 2,
  whisper: 3,
  glass: 2,
  grain: 2,
  phone: 1,
  fall: 1,
  thud: 2,
  horn: 1,
  train: 1,
  maybe: 3,
  meet: 1,
  knock: 2,
  relay: 3,
  heart: 2,
  tock: 4,
  geiger: 5,
  switch: 2,
};
const DOORG = {
  gate: 0.55,
  locker: 0.42,
  lever: 0.6,
  valve: 0.42,
  fuse: 0.45,
  chain: 0.42,
  crank: 0.42,
  bigdoor: 0.8,
  tick: 0.22,
};

// What each mood does with a mouth: weights, and the silence between phrases.
const MOOD = {
  roam: { w: { mumble: 3, hum: 1.6, laugh: 2, cry: 1.6, whimper: 1, call: 0.6 }, gap: [4, 12], g: 0.85, air: 0.8 },
  listen: { w: { whimper: 1, gasp: 0.6 }, gap: [6, 12], g: 0.5, air: 0.25 },
  stare: { w: { laugh: 1, whimper: 1.4, gasp: 0.6 }, gap: [3, 7], g: 0.6, air: 0.7 },
  chase: { w: { howl: 2, laugh: 1.3, cry: 1.5, gasp: 1 }, gap: [1, 3.2], g: 1.05, air: 1.2, pant: 1 },
  search: { w: { mumble: 3, call: 2, whimper: 1.4, cry: 1, laugh: 0.7 }, gap: [2.5, 7], g: 0.8, air: 0.9 },
  still: { w: { whimper: 1 }, gap: [14, 28], g: 0.4, air: 0.3 },
  gone: { w: {}, gap: [9, 9], g: 0, air: 0 },
};
const HABIT = {
  jaw: { roam: { w: { mumble: 4, cry: 1.6, laugh: 1.4, whimper: 1.6, gasp: 0.5 }, air: 1.1 } },
  clock: {
    roam: { w: { laugh: 3, mumble: 3.4, hum: 0.8, cry: 0.6 }, gap: [5, 12] },
    chase: { w: { laugh: 3, howl: 1.4, cry: 1 } },
  },
  // He never stops humming. Not even when he is coming for you.
  pilgrim: {
    roam: { w: { hum: 1 }, gap: [2.2, 6] },
    search: { w: { hum: 3, call: 1 }, gap: [2, 5] },
    chase: { w: { hum: 3, howl: 0.8 }, gap: [0.4, 1.4], pant: 0 },
    listen: { w: {}, gap: [6, 9] },
  },
  veil: {
    roam: { w: { sniff: 4, mumble: 2, whimper: 1, laugh: 0.8, cry: 0.6 }, gap: [2.5, 8] },
    listen: { w: { sniff: 1 }, gap: [1.6, 4], g: 0.75 },
    search: { w: { sniff: 4, mumble: 1.5, call: 1, whimper: 1 }, gap: [1.5, 4] },
  },
  miller: { roam: { w: { laugh: 3, mumble: 2.4, cry: 1, hum: 0.8 } } },
  still: {
    roam: { w: { mumble: 1.4, laugh: 1, whimper: 0.3 }, gap: [13, 28], air: 0.2 },
    stare: { w: {}, air: 0 },
    still: { w: {}, air: 0 },
    listen: { w: {}, air: 0 },
    search: { w: { mumble: 2, laugh: 1 }, gap: [9, 18], air: 0.2 },
  },
  laugher: {
    roam: { w: { laugh: 6, hum: 1, cry: 0.8 }, gap: [1.4, 5], g: 1.15 },
    search: { w: { laugh: 4, call: 1, hum: 1 }, gap: [1.5, 4], g: 1.1 },
    stare: { w: { laugh: 1 }, gap: [3, 6] },
    chase: { w: { laugh: 4, howl: 1 }, gap: [0.8, 2.4] },
  },
  crier: {
    roam: { w: { call: 3, cry: 2.4, hum: 3, whimper: 1, mumble: 1 }, gap: [2, 6.5] },
    search: { w: { call: 4, cry: 2, whimper: 1 }, gap: [1.6, 4.5] },
  },
  source: {
    roam: { w: { mumble: 3, cry: 2 }, gap: [2.5, 7], air: 1.2 },
    listen: { w: { mumble: 1 }, gap: [5, 9], g: 0.7, air: 1 },
    stare: { w: { mumble: 2, cry: 1 }, gap: [2, 5], air: 1.2 },
    chase: { w: { mumble: 2, cry: 2 }, gap: [1.5, 4], pant: 0 },
  },
  foreman: {
    roam: { w: { laugh: 2.4, mumble: 2.8, hum: 2, cry: 0.8, call: 0.4 }, gap: [5, 12] },
    search: { w: { mumble: 3, call: 1.6, laugh: 1.4 } },
  },
};
for (const id of IDS) for (const m in MOOD) (HABIT[id] ||= {})[m] = { ...MOOD[m], ...(HABIT[id][m] || {}) };
const COUNT = { breath: 3, pant: 4, laugh: 3, cry: 3, mumble: 3, hum: 2, gasp: 2, howl: 2, whimper: 2, call: 2 };
// Every key a monster needs, the urgent ones first.
function repertoire(id) {
  const o = [],
    v = (w, n, p) => {
      for (let i = 0; i < n; i++) o.push([`v/${id}/${w}/${i}`, p + i * 6]);
    },
    H = HABIT[id].roam.w;
  for (const b of [0, 1]) for (let k = 0; k < (b ? 3 : 4); k++) o.push([`step/${id}/${b}/${k}`, 8 + k]);
  if (CANE[id]) for (let k = 0; k < 4; k++) o.push([`cane/${id}/${k}`, 9]);
  o.push(
    [`found/${id}/1/0`, 12],
    [`hit/${id}/1`, 13],
    [`scream/${id}`, 14],
    [`found/${id}/0/0`, 15],
    [`hit/${id}/0`, 16],
  );
  if (id === 'weeper') v('weep', 5, 5);
  for (const w in COUNT)
    v(w, COUNT[w], id === 'weeper' ? 40 : w === 'breath' ? 9 : w === 'pant' ? 18 : 24 - 3 * Math.min(4, H[w] || 0));
  for (const w of REAL.own(id)) if (w !== 'weep') v(w, REAL.takes(id, w), 11);
  return o;
}
const SPKEY = { clock: ['strike'], veil: ['unveil'], miller: ['collapse', 'rise'], still: ['moved'] };
const LOOPS = {
  source: [
    ['bed/throb', 'feel', 0.75],
    ['bed/sizzle', 'mouth', 0.45],
  ],
  miller: [['bed/pour', 'mouth', 0.3]],
};

function makeEngine(opt = {}) {
  let ac = null,
    G = null,
    SR = 48000,
    worker = null,
    seedN = opt.seed || (Math.random() * 1e9) | 0,
    warned = 0;
  const bank = opt.bank || new Map(),
    queue = new Map(),
    flight = new Map(),
    live = new Set(),
    actors = new Map(),
    later = [];
  const D = dice(seedN ^ 0x5bd1),
    S = {
      floor: null,
      spec: FLOOR[0],
      x: 0,
      y: 1.7,
      z: 0,
      fx: 0,
      fz: -1,
      open: 6,
      win: 0,
      fear: 0,
      stam: 1,
      speed: 0,
      hidden: 0,
      crouch: 0,
      light: null,
      tick: 0,
      quiet: 0,
      quietAt: 30,
      evAt: 8,
      heartAt: 0,
      breathAt: 0,
      geiger: 0,
      gNext: 0,
      gT: -9,
      snow: 0,
      snowT: -9,
      sign: null,
      lockAt: -99,
      hitAt: -99,
      vol: 1,
      stepAt: -9,
      ghostAt: 60,
      ghosted: 1,
      ended: 0,
      upT: 0,
    };
  const now = () => ac.currentTime;
  const safe = (f) =>
    function (...a) {
      if (!ac) return undefined;
      try {
        return f.apply(this, a);
      } catch (e) {
        if (warned++ < 5) console.warn('[audio]', e);
        return undefined;
      }
    };

  /* -- small node helpers -- */
  const gain = (v, to) => {
    const g = ac.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  };
  const filt = (t, f, q, to) => {
    const b = ac.createBiquadFilter();
    b.type = t;
    b.frequency.value = f;
    b.Q.value = q;
    if (to) b.connect(to);
    return b;
  };
  // Move a parameter, but only when it really changed. Keeps the timelines short.
  const slide = (p, v, tc = 0.06, eps = 0.004) => {
    if (!isFinite(v)) return;
    const o = p._v;
    if (o !== undefined && Math.abs(v - o) <= eps * Math.max(1e-3, Math.abs(o)) + 1e-6) return;
    p._v = v;
    p.setTargetAtTime(v, now(), tc);
  };
  const after = (d, f) => later.push([now() + d, f]);

  /* -- making sounds in the background -- */
  const newSeed = () => (seedN = (seedN * 1103515245 + 12345) & 0x7fffffff);
  function want(key, prio = 30, arg = 0, again = false) {
    if (!again && bank.has(key)) return;
    const q = queue.get(key);
    if (q) {
      q.prio = Math.min(q.prio, prio);
      return;
    }
    if (flight.has(key) && !again) return;
    queue.set(key, { key, prio, arg, seed: newSeed() });
    pump();
  }
  const got = (key) => {
    const b = bank.get(key);
    if (!b) want(key, 1);
    return b || null;
  };
  function store(key, r) {
    const n = r.ch[0].length;
    if (!n) return;
    const b = ac.createBuffer(r.ch.length, n, r.sr);
    r.ch.forEach((c, i) => b.copyToChannel(c, i));
    bank.set(key, b);
    if (S.wait) S.wait();
  }
  let nextId = 1,
    bin = null; // the packed recordings: name -> [from, to]
  const byId = new Map(),
    where = new Map();
  // Echoes can be worked out at once. The rest waits until the recordings are in.
  const best = () => {
    let b = null;
    for (const q of queue.values()) if ((bin || q.key.startsWith('ir/')) && (!b || q.prio < b.prio)) b = q;
    return b;
  };
  const pieces = (names) =>
    Promise.all(names.map(async (n) => [n, (await ac.decodeAudioData(bin.slice(...where.get(n)))).getChannelData(0)]));
  const grumble = (key, e) => warned++ < 5 && console.warn('[audio] ' + key, e);
  function pump() {
    if (!ac) return;
    if (!worker) return void slice();
    while (flight.size < 2) {
      const q = best();
      if (!q) return;
      queue.delete(q.key);
      flight.set(q.key, q);
      q.id = nextId++;
      byId.set(q.id, q);
      worker.postMessage({ id: q.id, key: q.key, sr: SR, seed: q.seed, arg: q.arg });
    }
  }
  // No worker: one at a time, and the picture goes first.
  async function slice() {
    if (slice.on) return;
    slice.on = true;
    for (let q; (q = best()); ) {
      queue.delete(q.key);
      flight.set(q.key, q);
      try {
        let r;
        while ((r = render(q.key, SR, q.seed, q.arg)).miss) for (const [n, d] of await pieces(r.miss)) REAL.give(n, d);
        store(q.key, r);
      } catch (e) {
        grumble(q.key, e);
      }
      flight.delete(q.key);
      await new Promise((r) => setTimeout(r, 4));
    }
    slice.on = false;
  }
  function hire() {
    unpack();
    if (opt.noWorker || typeof Worker === 'undefined') return;
    try {
      const w = new Worker(import.meta.url, { type: 'module', name: WORKER });
      let hello = false;
      w.onmessage = async (e) => {
        hello = true;
        const { id, miss, err } = e.data,
          q = byId.get(id);
        if (!q) return;
        if (miss)
          try {
            const clips = await pieces(miss);
            if (worker === w) w.postMessage({ id, key: q.key, sr: SR, seed: q.seed, arg: q.arg, clips }, clips.map((c) => c[1].buffer));
            return;
          } catch (x) {
            grumble(q.key, x);
          }
        byId.delete(id);
        flight.delete(q.key);
        if (err) grumble(q.key, err);
        else if (!miss)
          try {
            store(q.key, e.data);
          } catch (x) {
            grumble(q.key, x);
          }
        pump();
      };
      w.onerror = () => {
        if (worker !== w) return;
        worker = null;
        try {
          w.terminate();
        } catch {}
        for (const q of flight.values()) queue.set(q.key, q);
        flight.clear();
        byId.clear();
        pump();
      };
      worker = w;
      // A worker that never says hello would leave the game mute. Then the page does the work.
      setTimeout(() => hello || w.onerror(), 6000);
    } catch {
      worker = null;
    }
  }
  /** one file: a list of [name, size, seconds round], then the recordings one after another */
  async function unpack() {
    try {
      const all = await (await fetch(new URL('../sfx/real.bin', import.meta.url))).arrayBuffer(),
        n = new DataView(all).getUint32(0, true),
        list = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, n)));
      let at = 4 + n;
      for (const [name, size] of list) where.set(name, [at, (at += size)]);
      REAL.list(list, SR);
      if (worker) worker.postMessage({ list, sr: SR });
      bin = all;
      pump();
    } catch (e) {
      grumble('real.bin', e);
    }
  }

  /* -- playing -- */
  // Plays a buffer once and cleans up after itself. Returns a handle that can stop it.
  function play(b, to, o = {}) {
    if (typeof b === 'string') b = got(b);
    if (!b || !ac || live.size > 90) return null;
    const t = Math.max(now(), num(o.at, now())),
      rate = num(o.rate, 1),
      g = gain(0),
      s = ac.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = num(o.g, 1);
    s.connect(g);
    for (const d of Array.isArray(to) ? to : [to]) g.connect(d);
    const h = {
      s,
      g,
      t,
      end: t + b.duration / rate,
      stop(f = 0.02) {
        if (h.dead) return;
        h.dead = 1;
        const n = now();
        try {
          g.gain.cancelScheduledValues(n);
          g.gain.setTargetAtTime(0, n, f / 4);
          s.stop(n + f * 1.6 + 0.005);
        } catch {}
        h.end = n + f;
      },
    };
    s.onended = () => {
      h.dead = 1;
      live.delete(h);
      try {
        s.disconnect();
        g.disconnect();
      } catch {}
    };
    live.add(h);
    s.start(t);
    if (o.stopAt) s.stop(o.stopAt);
    return h;
  }
  // One of several takes, never the same twice running.
  const last = new Map();
  function take(prefix, n) {
    const l = last.get(prefix);
    let c = -1,
      m = 0;
    for (let i = 0; i < n; i++) if ((i !== l || n === 1) && bank.has(prefix + '/' + i) && D() < 1 / ++m) c = i;
    if (c < 0) c = l !== undefined && bank.has(prefix + '/' + l) ? l : -1;
    if (c < 0) {
      want(prefix + '/0', 2);
      return null;
    }
    last.set(prefix, c);
    return prefix + '/' + c;
  }

  /* -- rooms -- */
  const wOf = (open, out) => {
    const [a, b, c] = S.spec.th,
      s = 1 - sst(a * 0.85, a * 1.6, open),
      w = sst(b, c, open) * (1 - s),
      m = Math.max(0, 1 - s - w);
    out[0] = Math.sqrt(s);
    out[1] = Math.sqrt(m);
    out[2] = Math.sqrt(w);
    return out;
  };
  const W1 = [0, 1, 0],
    W2 = [0, 1, 0];
  function roomsFor(names) {
    if (G.rooms && G.rooms.names.join() === names.join()) return;
    const old = G.rooms,
      out = gain(0, G.wet),
      R = (G.rooms = { names, out, conv: [null, null, null], n: 0 });
    names.forEach((nm, i) => {
      if (i && names.indexOf(nm) < i) return;
      want('ir/' + nm, 0);
    });
    R.old = old;
    R.t0 = now();
  }
  function buildRooms() {
    // one convolver per frame at most: each takes a few ms to prepare
    const R = G.rooms;
    if (!R || R.done) return;
    for (let i = 0; i < 3; i++) {
      if (R.conv[i]) continue;
      const j = R.names.indexOf(R.names[i]);
      if (j < i && R.conv[j]) {
        G.ins[i].connect(R.conv[j]);
        R.conv[i] = R.conv[j];
        continue;
      }
      const b = bank.get('ir/' + R.names[i]);
      if (!b) return;
      const c = ac.createConvolver();
      c.normalize = false;
      c.buffer = b;
      c.connect(R.out);
      G.ins[i].connect(c);
      R.conv[i] = c;
      return;
    }
    R.done = 1;
    const t = now(),
      o = R.old;
    R.old = null;
    R.out.gain.setValueAtTime(0, t);
    R.out.gain.linearRampToValueAtTime(1, t + (o ? 1.8 : 0.3));
    if (o) {
      o.out.gain.cancelScheduledValues(t);
      o.out.gain.setTargetAtTime(0, t, 0.6);
      o.conv.forEach((c, i) => {
        if (c)
          try {
            G.ins[i].disconnect(c);
          } catch {}
      });
      after(4, () => {
        o.out.disconnect();
        o.conv.forEach((c) => c && c.disconnect());
      });
    }
  }
  // A place in space: dry through walls and air to your ears, wet into the rooms.
  function chain(model = 'HRTF') {
    const c = { inp: gain(1), g: 1 };
    c.lp = filt('lowpass', 12000, 0.4);
    c.lp2 = filt('lowpass', 14000, 0.4);
    c.dry = gain(0);
    c.pan = ac.createPanner();
    c.pan.panningModel = model;
    c.pan.distanceModel = 'linear';
    c.pan.rolloffFactor = 0;
    c.inp.connect(c.lp).connect(c.lp2).connect(c.dry).connect(c.pan).connect(G.world);
    c.wlp = filt('lowpass', 8000, 0.4);
    c.lean = ac.createStereoPanner();
    c.inp.connect(c.wlp).connect(c.lean);
    c.w = G.ins.map((i) => {
      const g = gain(0, i);
      c.lean.connect(g);
      return g;
    });
    return c;
  }
  function aim(c, x, y, z, dist, occ, open, snap, wetK = 1) {
    const tc = snap ? 0.004 : 0.07,
      d = Math.max(0.3, dist),
      P = c.pan;
    if (snap) {
      if (P.positionX) {
        P.positionX.value = x;
        P.positionY.value = y;
        P.positionZ.value = z;
      } else P.setPosition(x, y, z);
    } else if (P.positionX) {
      slide(P.positionX, x, 0.03, 0.0005);
      slide(P.positionY, y, 0.03, 0.0005);
      slide(P.positionZ, z, 0.03, 0.0005);
    } else P.setPosition(x, y, z);
    const near = 1.8 / (1.8 + Math.max(0, d - 1.8)),
      air = 15000 * Math.exp(-d / 34);
    slide(c.dry.gain, near * (1 - 0.86 * occ), tc);
    const f = Math.exp(lerp(Math.log(air), Math.log(Math.min(air, 420)), occ));
    slide(c.lp.frequency, f, tc, 0.02);
    slide(c.lp2.frequency, Math.min(16000, f * 1.7), tc, 0.02);
    slide(c.wlp.frequency, lerp(9000, 1500, occ) * Math.exp(-d / 90), tc, 0.02);
    const wet = ((0.3 * (1 - Math.exp(-(d + 1.1) / 4))) / (1 + d * 0.042)) * (1 - 0.48 * occ) * wetK;
    wOf(open, W1);
    wOf(S.open, W2);
    for (let i = 0; i < 3; i++) slide(c.w[i].gain, wet * (0.74 * W1[i] + 0.4 * W2[i]), tc);
    const dx = x - S.x,
      dz = z - S.z,
      r = (dx * -S.fz + dz * S.fx) / Math.max(0.5, Math.hypot(dx, dz));
    slide(c.lean.pan, clamp(r * 0.55, -0.6, 0.6), tc);
  }

  /* -- the graph -- */
  function boot(ctx) {
    ac = ctx;
    SR = ac.sampleRate;
    const g = (G = {});
    g.vol = gain(S.vol, ac.destination);
    g.cut = gain(1, g.vol);
    // The ceiling. Straight line for quiet sounds, and nothing ever gets past 0.8.
    const N = 8193,
      cv = new Float32Array(N),
      K = 0.42,
      T = 0.795;
    for (let i = 0; i < N; i++) {
      const v = ((i / (N - 1)) * 2 - 1) * 4,
        a = Math.abs(v);
      cv[i] = Math.sign(v) * (a < K ? a : K + (T - K) * Math.tanh((a - K) / (T - K)));
    }
    g.clip = ac.createWaveShaper();
    g.clip.curve = cv;
    g.clip.connect(g.cut);
    g.pre = gain(0.25, g.clip);
    // Slow hands on the fader before that. trim undoes the makeup gain browsers add.
    g.comp = ac.createDynamicsCompressor();
    g.comp.threshold.value = -13;
    g.comp.knee.value = 8;
    g.comp.ratio.value = 5;
    g.comp.attack.value = 0.004;
    g.comp.release.value = 0.22;
    g.trim = gain(0.59, g.pre);
    g.comp.connect(g.trim);
    g.main = gain(1, g.comp);
    g.hide = filt('lowpass', 19000, 0.5, g.main);
    g.world = gain(1, g.hide);
    g.wet = gain(1);
    g.wet.connect(filt('highpass', 52, 0.6, g.world));
    g.me = gain(1, g.main);
    g.ins = [0, 1, 2].map(() => {
      const i = gain(1);
      i.channelCount = 2;
      i.channelCountMode = 'explicit';
      return i;
    });
    g.meW = g.ins.map((i) => {
      const w = gain(0, i);
      g.me.connect(w);
      return w;
    });
    g.meIn = gain(1, g.me);
    g.hold = gain(1, g.world);
    g.bed = gain(0.48, g.hold);
    g.outG = gain(0.4, g.bed);
    g.outLP = filt('lowpass', 700, 0.3, g.outG);
    g.outLP2 = filt('lowpass', 1200, 0.3, g.outLP);
    g.out = g.outLP2;
    g.neon = gain(0, g.out);
    g.fearLo = gain(0, g.main);
    g.fearHi = gain(0, g.main);
    g.snow = gain(0, g.main);
    g.click = gain(1, g.main);
    g.dry = gain(1, g.main);
    g.hot = gain(1, g.pre); // stings and screams: no walls between you and them, and no hand on the fader
    g.spots = [];
    g.spotN = 0;
    g.layers = new Map();
    g.hum = null;
    hire();
    // always needed, on every floor
    for (const s of SURFACES)
      for (const l of [0, 1]) for (let k = 0; k < 4; k++) want(`p/${s}/${l}/${k}`, s === 'concrete' ? 2 : 34);
    for (const b of ['neon', 'dread', 'shriek', 'snow']) want('bed/' + b, 20);
    for (const [k, n, p] of [
      ['heart', 2, 17],
      ['relay', 3, 21],
      ['geiger', 5, 22],
      ['switch', 2, 19],
      ['tock', 4, 30],
    ])
      for (let i = 0; i < n; i++) want(`fx/${k}/${i}`, p);
    for (const [k, p] of [
      ['calm', 32],
      ['hard', 24],
      ['panic', 25],
      ['held', 26],
    ])
      for (let i = 0; i < 3; i++) want(`me/${k}/${i}`, p + i);
    for (let i = 0; i < 5; i++) want('bone/' + i, 18);
    for (const s in UNDER) for (let i = 0; i < 3; i++) want(`under/${s}/${i}`, 33);
    for (const k of [
      'groan',
      'drip',
      'bang',
      'chain',
      'glass',
      'grain',
      'thud',
      'knock',
      'horn',
      'train',
      'phone',
      'fall',
      'meet',
    ])
      for (let i = 0; i < TAKES[k]; i++) want(`fx/${k}/${i}`, 36 + i * 4);
    for (const k in DOOR)
      for (let i = 0; i < (k === 'tick' || k === 'crank' ? 3 : 2); i++) want(`door/${k}/${i}`, 35 + i * 4);
    for (let b = 0; b < 4; b++) for (let i = 0; i < 4; i++) want(`gc/${b}/${i}`, 38);
    for (let i = 0; i < 3; i++) {
      want('maybe/' + i, 44);
      want('whisper/' + i, 41);
    }
    for (let i = 0; i < 2; i++) want('storm/' + i, 46);
  }

  /* -- the bed -- */
  function layer(name, dest, level, fade = 0.7) {
    let l = G.layers.get(name);
    if (!l) {
      if (level <= 0) return;
      l = { g: gain(0, dest), s: null, v: 0 };
      G.layers.set(name, l);
      want(name.includes('/') ? name : 'bed/' + name, 6);
    }
    l.v = level;
    l.fade = fade;
    l.dirty = 1;
    l.off = level <= 0 ? now() + 4 * fade + 0.5 : 0;
  }
  function tendLayers() {
    for (const [n, l] of G.layers) {
      if (!l.s && l.v > 0) {
        const b = bank.get(n.includes('/') ? n : 'bed/' + n);
        if (!b) continue;
        l.s = ac.createBufferSource();
        l.s.buffer = b;
        l.s.loop = true;
        l.s.connect(l.g);
        l.s.start(now(), D() * b.duration * 0.9);
      }
      if (l.dirty && (l.s || l.v <= 0)) {
        l.dirty = 0;
        l.g.gain.setTargetAtTime(l.v, now(), l.fade);
      }
      if (l.off && now() > l.off) {
        if (l.s) {
          try {
            l.s.stop();
            l.s.disconnect();
          } catch {}
        }
        l.g.disconnect();
        G.layers.delete(n);
      }
    }
  }
  function setBed(f, fade = 0.7) {
    const on = new Set();
    for (const n in f.out) {
      on.add(n);
      layer(n, G.out, f.out[n] * LAYER[n], fade);
    }
    for (const n in f.in) {
      on.add(n);
      layer(n, G.bed, f.in[n] * LAYER[n.split('/')[0]], fade);
    }
    for (const n of G.layers.keys()) if (!on.has(n) && !n.startsWith('bed/')) layer(n, null, 0, fade);
    signLevel(0.4);
  }
  const signLevel = (tc) => slide(G.neon.gain, S.sign === false ? 0 : 0.5 * S.spec.sign, tc);
  function spot(b, x, y, z, o = {}) {
    // a sound somewhere in the building
    if (typeof b === 'string') b = got(b);
    if (!b) return null;
    if (G.spots.length < 7) G.spots.push(chain(G.spots.length < 3 ? 'HRTF' : 'equalpower'));
    let c = null;
    for (const q of G.spots)
      if (!q.h || q.h.dead || q.h.end + 0.1 < now()) {
        c = q;
        break;
      }
    if (!c) {
      c = G.spots[G.spotN++ % G.spots.length];
      if (c.h) c.h.stop(0.03);
    }
    const d = Math.hypot(x - S.x, y - S.y, z - S.z);
    aim(c, x, y, z, d, clamp(num(o.occ, d > 9 ? 0.6 : 0.15)), num(o.open, S.open * 1.2), true, num(o.wet, 1.25));
    return (c.h = play(b, c.inp, { g: o.g, rate: o.rate, at: num(o.at, now()) + 0.012 }));
  }
  const around = (a, b) => {
    const r = D.r(a, b),
      w = D() * TAU;
    return [S.x + Math.cos(w) * r, S.y + D.r(-3, 5), S.z + Math.sin(w) * r];
  };
  const posOf = (p) => (p && isFinite(p.x) && isFinite(p.z) ? [p.x, num(p.y, S.y), p.z] : null);

  /* -- a monster -- */
  class Actor {
    constructor(id) {
      this.id = id;
      this.c = WHO[id] || WHO.jaw;
      this.x = 0;
      this.y = 0;
      this.z = 0;
      this.dist = 40;
      this.occ = 1;
      this.open = 6;
      this.mood = 'gone';
      this.t = -9;
      this.tk = -9;
      this.placed = 0;
      this.mouth = chain();
      this.foot = chain();
      this.vg = gain(1, this.mouth.inp);
      this.cloth = filt('lowpass', id === 'veil' ? 1500 : 18000, 0.5, this.vg);
      this.veiled = id === 'veil';
      this.feel = gain(0, G.world);
      this.cur = null;
      this.air = null;
      this.airAt = 0;
      this.sayAt = now() + D.r(1.5, 4);
      this.quiet = false;
      this.n = 0;
      this.loops = [];
      this.tickAt = 0;
      this.hush = this.rings = this.pours = 0;
      this.weepAt = 0;
      this.laughN = 0;
      for (const [k, p] of repertoire(this.id)) want(k, p);
      for (const s of SPKEY[id] || []) want('sp/' + s, 14);
      for (const [k] of LOOPS[id] || []) want(k, 10);
    }
    get out() {
      return this.cloth;
    }
    place(p) {
      p = p || {};
      const t = now();
      this.placed = t;
      this.x = num(p.x, this.x);
      this.y = num(p.y, this.y);
      this.z = num(p.z, this.z);
      // y may be its feet or its face. Below your eyes means feet.
      const feet = this.y < S.y - 0.5 ? this.y : S.y - 1.65,
        face = this.y < S.y - 0.5 ? this.y + 2.9 : this.y;
      this.dist = num(p.dist, Math.hypot(this.x - S.x, this.z - S.z));
      this.occ = clamp(num(p.occ, this.occ));
      this.open = Math.max(0.5, num(p.open, this.open));
      const m = MOOD[p.mood] ? p.mood : 'roam';
      if (m !== this.mood) this.turn(m, t);
      if (t - this.tk > 0.045) {
        const first = this.tk < 0;
        this.tk = t;
        aim(this.mouth, this.x, face, this.z, this.dist, this.occ, this.open, first);
        aim(this.foot, this.x, feet + 0.1, this.z, this.dist, this.occ, this.open, first, 1.15);
        // The laugher is loud across the hall. When you no longer hear him, he is beside you.
        if (this.id === 'laugher') {
          const u = sst(5, 12, this.dist);
          slide(this.vg.gain, u * 2.2, 0.12);
          slide(this.cloth.frequency, 500 + 17000 * u * u, 0.12, 0.02);
        }
        if (this.id === 'source')
          slide(this.feel.gain, this.mood === 'gone' ? 0 : 1 / (1 + Math.pow(this.dist / 7, 2)) + 0.03, 0.15);
      }
      this.think(t);
    }
    turn(m, t) {
      const was = this.mood;
      this.mood = m;
      if (m === 'gone') {
        if (!(t < this.pours)) this.hold(0.15);
        this.air && this.air.stop(0.1);
        for (const l of this.loops) this.endLoop(l);
        this.loops = [];
        return;
      }
      if (was === 'gone') {
        this.loop();
        this.airAt = t + 0.3;
      }
      const H = HABIT[this.id][m];
      this.sayAt =
        m === 'chase' ? t + D.r(0.5, 1.4) : m === 'stare' ? t + D.r(1.6, 3.4) : Math.min(this.sayAt, t + D.r(...H.gap));
      if (m === 'listen' || m === 'stare') {
        if (this.air && this.id !== 'weeper') this.air.stop(0.06);
        this.airAt = t + D.r(0.6, 1.4);
        if (m === 'listen' && this.id !== 'weeper') this.hold(0.03);
      }
    }
    loop() {
      for (const [k, to, g] of LOOPS[this.id] || []) {
        const b = got(k);
        if (!b) {
          this.loopLater = 1;
          continue;
        }
        const s = ac.createBufferSource(),
          v = gain(0, to === 'feel' ? this.feel : this[to].inp);
        s.buffer = b;
        s.loop = true;
        s.connect(v);
        v.gain.setTargetAtTime(g, now(), 0.8);
        s.start(now(), D() * b.duration);
        this.loops.push({ k, s, v });
      }
    }
    endLoop(l) {
      l.v.gain.cancelScheduledValues(now());
      l.v.gain.setTargetAtTime(0, now(), 0.3);
      try {
        l.s.stop(now() + 1.6);
      } catch {}
      l.s.onended = () => {
        l.s.disconnect();
        l.v.disconnect();
      };
    }
    hold(f = 0.02) {
      if (this.cur) {
        this.cur.stop(f);
        this.cur = null;
      }
      if (this.next) {
        this.next.stop(f);
        this.next = null;
      }
    }
    think(t) {
      const id = this.id,
        H = HABIT[id][this.mood];
      if (this.mood === 'gone') return;
      if (this.loopLater && (LOOPS[id] || []).every(([k]) => bank.has(k))) {
        this.loopLater = 0;
        for (const l of this.loops) this.endLoop(l);
        this.loops = [];
        this.loop();
      }
      if (id === 'clock') this.tick(t);
      if (this.quiet) return;
      if (id === 'weeper') return this.weep(t);
      if (this.cur && !this.cur.dead && t < this.cur.end) return;
      // breath, under everything else
      if (t > this.airAt && H.air > 0) {
        const pant = H.pant && this.mood === 'chase',
          k = take(`v/${id}/${pant ? 'pant' : 'breath'}`, pant ? 4 : 3),
          b = k && bank.get(k);
        if (b) {
          const r = D.r(0.94, 1.07) * (pant ? 1.06 : 1);
          this.air = play(b, this.out, { g: H.air * (pant ? 0.85 : 0.75), rate: r });
          this.airAt = t + b.duration / r + (pant ? D.r(0, 0.1) : D.r(0.3, 1.8));
        } else this.airAt = t + 0.4;
      }
      if (t > this.sayAt && t > this.hush) {
        const w = H.w;
        let s = 0;
        for (const n in w) s += w[n];
        let q = D() * s,
          c = null;
        for (const n in w) {
          q -= w[n];
          if (q <= 0) {
            c = n;
            break;
          }
        }
        this.sayAt = t + D.r(...H.gap);
        if (c && this.speak(c, H.g)) this.sayAt = this.cur.end + D.r(...H.gap);
      }
    }
    // He keeps perfect time. When you are near, the watch is faster than it should be.
    tick(t) {
      if (this.tickAt < t - 0.3) this.tickAt = t + 0.05;
      if (t < this.hush) {
        this.tickAt = this.hush;
        return;
      }
      while (this.tickAt < t + 0.12) {
        const k = this.n++;
        play('fx/tock/' + (k % 4), this.mouth.inp, { at: this.tickAt, g: this.mood === 'chase' ? 0.6 : 0.42 });
        this.tickAt += this.mood === 'chase' ? 0.25 : lerp(0.5, 1, sst(3, 14, this.dist));
      }
    }
    // The crying is laid end to end with overlaps. There is never a hole in it.
    weep(t) {
      if (this.cur && this.weepAt - t > 0.35) return;
      if (this.weepAt < t) this.weepAt = t;
      const k = take('v/weeper/weep', 5),
        b = k && bank.get(k);
      if (!b) {
        this.weepAt = t + 0.2;
        return;
      }
      const r = D.r(0.965, 1.04) * (this.mood === 'chase' ? 1.09 : 1),
        g = { roam: 0.85, listen: 0.7, stare: 0.9, chase: 1.2, search: 0.9, still: 0.6 }[this.mood] ?? 0.85;
      this.cur && (this.prev = this.cur);
      this.cur = play(b, this.out, { at: this.weepAt, rate: r, g });
      if (this.cur) {
        this.weepAt = this.cur.end - 0.1;
        this.fresh(k);
      } else this.weepAt = t + 0.3;
    }
    fresh(k, arg = 0) {
      if (worker && k.startsWith('v/'))
        after(1, () => {
          if (S.spec.ids.includes(this.id)) want(k, 60, arg, true);
        });
    } // a new take for next time: it never laughs the same way twice
    speak(what, g = 1, o = {}) {
      const L = lines(this.id, what);
      if (!L) return false;
      const k = take(`v/${this.id}/${what}`, L.length),
        b = k && bank.get(k);
      if (!b) return false;
      this.hold(0.05);
      if (this.air) this.air.stop(0.08);
      this.cur = play(b, this.out, { g, rate: D.r(0.97, 1.03), at: o.at });
      if (!this.cur) return false;
      this.airAt = this.cur.end + D.r(0.2, 0.9);
      if (what === 'hum' && this.id === 'pilgrim') {
        this.hums = (this.hums || 0) + 1;
        this.fresh(k, this.hums + 1);
      } else this.fresh(k);
      return true;
    }
    step(speed, bad, surface) {
      const v = 0.72 + 0.4 * sst(1, 3, num(speed, 1)),
        k = take(`step/${this.id}/${bad ? 1 : 0}`, bad ? 3 : 4);
      if (k) play(k, this.foot.inp, { g: v * (bad ? 0.8 : 1), rate: D.r(0.94, 1.05) });
      const wet = this.id === 'source' ? 'water' : surface;
      if (UNDER[wet]) {
        const u = take('under/' + wet, 3);
        if (u) play(u, this.foot.inp, { g: v * 0.5, rate: D.r(0.9, 1.08) });
      }
    }
    cane(speed) {
      const k = take(`cane/${CANE[this.id] ? this.id : 'clock'}`, 4);
      if (k) play(k, this.foot.inp, { g: 0.5 + 0.25 * sst(1, 3, num(speed, 1)), rate: D.r(0.97, 1.03) });
      else if (!CANE[this.id]) want('cane/clock/0', 5);
    }
    crack() {
      const k = take('bone', 5);
      if (k) play(k, this.mouth.inp, { g: 0.75, rate: D.r(0.75, 0.95) });
    }
    say(what) {
      if (what === 'cry' && this.id === 'weeper') {
        this.quiet = false;
        return;
      }
      const w = lines(this.id, what) ? what : 'mumble';
      if (this.speak(w, 1)) {
        this.sayAt = this.cur.end + D.r(2, 5);
        if (this.id === 'weeper') this.weepAt = this.cur.end - 0.08;
      }
    }
    silence(on) {
      if (on === undefined) on = true;
      if (!!on === this.quiet) return;
      this.quiet = !!on;
      const t = now();
      if (this.quiet) {
        this.hold(0.014);
        if (this.air) this.air.stop(0.014);
      } // mid-breath. Only the room still has it, for a moment
      else {
        this.sayAt = t + D.r(0.6, 1.8);
        this.airAt = t + 0.1;
        this.weepAt = t + 0.02;
      }
    }
    // The voice at the moment it finds you or has you. Nothing muffles that.
    bare(b, o) {
      const g = gain(1);
      g.connect(this.mouth.inp);
      const h = play(b, g, o);
      if (h) after(h.end - now() + 0.3, () => g.disconnect());
      else g.disconnect();
      return h;
    }
    special(name) {
      const t = now();
      if (name === 'strike' && this.id === 'clock') {
        if (t < this.rings) return; // one call rings all five, so a call per stroke must not pile them up
        this.rings = t + 3.6;
        this.hold(0.03);
        this.air && this.air.stop(0.05);
        this.hush = t + 4.4;
        this.sayAt = Math.max(this.sayAt, t + 5);
        this.airAt = t + 4.6;
        const b = got('sp/strike');
        if (b) {
          play(b, this.mouth.inp, { g: 1 });
          play(b, G.dry, { g: 0.16 });
        }
      } // the ticking stops, and he counts for you
      else if (name === 'unveil') {
        this.veiled = false;
        this.cloth.frequency.setTargetAtTime(17000, t + 0.5, 0.12);
        play('sp/unveil', this.mouth.inp, { g: 0.95 });
        if (lines(this.id, 'bare')) {
          this.speak('bare', 1.1);
          this.sayAt = t + 5;
        }
      } else if (name === 'veil') {
        this.veiled = true;
        this.cloth.frequency.setTargetAtTime(1500, t, 0.05);
      } else if (name === 'collapse') {
        this.pours = t + 3; // he may finish falling even if he is called gone at once
        this.hold(0.05);
        play('sp/collapse', this.foot.inp, { g: 1.1 });
        this.speak('fall', 0.8);
        this.sayAt = t + 6;
        this.airAt = t + 5;
      } else if (name === 'rise') {
        this.hold(0.05);
        play('sp/rise', this.foot.inp, { g: 1 });
        this.speak('rise', 0.9, { at: t + 1.3 });
        this.sayAt = t + 5;
      } else if (name === 'moved') {
        play('sp/moved', this.foot.inp, { g: 0.95, rate: D.r(0.9, 1.06) });
        if (this.speak('near', 0.9, { at: t + 0.7 })) this.sayAt = t + 9;
      } else if (lines(this.id, name)) this.say(name);
    }
    rest() {
      this.hold(0.1);
      if (this.air) this.air.stop(0.1);
      this.quiet = false;
      this.hush = this.rings = this.pours = 0;
      this.hums = 0;
      if (this.id === 'veil') {
        this.veiled = true;
        this.cloth.frequency.cancelScheduledValues(now());
        this.cloth.frequency.setTargetAtTime(1500, now(), 0.02);
      }
    }
  }
  const actorOf = (a) =>
    a instanceof Actor ? a : a && a._a instanceof Actor ? a._a : typeof a === 'string' && WHO[a] ? getActor(a) : null;
  function getActor(id) {
    id = WHO[id] ? id : 'jaw';
    let a = actors.get(id);
    if (!a) actors.set(id, (a = new Actor(id)));
    return a;
  }

  /* -- the moment -- */
  function lock(actor, near) {
    const a = actorOf(actor),
      t = now();
    if (!a) return;
    const id = a.id,
      n = near ? 1 : 0,
      again = t - S.lockAt < 14,
      soft = t - S.lockAt < 3;
    S.lockAt = t;
    a.hold(0.02);
    if (a.air) a.air.stop(0.02);
    a.hush = t + (near ? 1.5 : 2.4);
    // First the world stops. The wind, the building, everything.
    if (!soft) {
      const h = G.hold.gain;
      h.cancelScheduledValues(t);
      h.setTargetAtTime(0.015, t, near ? 0.018 : 0.16);
      h.setTargetAtTime(1, t + (near ? 1.7 : 2.6), 1.5);
    }
    if (near) {
      const b = take('bone', 5);
      if (b) a.bare(bank.get(b), { g: 0.8, rate: 0.85 });
    } // its neck
    const hit = got(`hit/${id}/${n}`);
    if (hit) play(hit, G.hot, { g: (near ? 0.95 : 0.7) * (soft ? 0.35 : again ? 0.7 : 1) });
    const f = got(`found/${id}/${n}/0`) || got(`found/${id}/${1 - n}/0`),
      at = t + (near ? 0.1 : 0.84);
    if (f) {
      const h = a.bare(f, { g: 1.35, at });
      if (h) {
        a.cur = h;
        a.airAt = h.end + 0.2;
        a.sayAt = h.end + D.r(0.8, 2);
        a.weepAt = h.end - 0.05;
        if (worker) after(4, () => S.spec.ids.includes(id) && want(`found/${id}/${n}/0`, 62, 0, true));
      }
    }
    S.quietAt = t + 30;
    S.quiet = 0;
    S.evAt = Math.max(S.evAt, t + 12);
    S.hitAt = t;
  }
  function scream(actor) {
    const a = actorOf(actor) || [...actors.values()][0],
      t = now();
    if (!a) return;
    a.hold(0.01);
    if (a.air) a.air.stop(0.01);
    a.hush = t + 4;
    a.sayAt = t + 6;
    a.airAt = t + 6;
    a.weepAt = t + 5;
    a.quiet = false;
    const h = G.hold.gain;
    h.cancelScheduledValues(t);
    h.setTargetAtTime(0, t, 0.02);
    h.setTargetAtTime(1, t + 2.2, 1);
    const b = got('scream/' + a.id) || got(`v/${a.id}/howl/0`);
    if (b) {
      S.screamH = play(b, [G.hot, G.meW[1]], { g: 1.05, stopAt: t + 1.97 });
    }
  }
  function cut() {
    const t = now(),
      g = G.cut.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0, t);
    g.setValueAtTime(0, t + 1.5);
    g.linearRampToValueAtTime(1, t + 3);
    for (const h of [...live]) h.stop(0.01);
    const w = G.wet.gain;
    w.cancelScheduledValues(t);
    w.setValueAtTime(0, t);
    w.setValueAtTime(0, t + 2.2);
    w.linearRampToValueAtTime(1, t + 4.4); // old echoes must not leak back
    for (const a of actors.values()) {
      a.cur = a.air = null;
      a.sayAt = Math.max(a.sayAt, t + 5);
      a.airAt = t + 3.5;
      a.weepAt = t + 2.6;
    }
    S.gNext = 0;
    S.breathAt = t + 2.5;
    S.heartAt = t + 2.5;
  }

  /* -- floors -- */
  function floor(n, spec) {
    n = Math.round(num(n, 0));
    const f = spec || FLOOR[n] || FLOOR[0];
    S.floor = n;
    S.spec = f;
    S.ended = spec ? 1 : 0;
    const t = now();
    S.evAt = t + D.r(7, 14);
    S.quietAt = t + D.r(30, 60);
    S.quiet = 0;
    const next = !spec && FLOOR[n - 1] && n > 1 ? FLOOR[n - 1].ids : [],
      keep = new Set([...f.ids, ...next]);
    // forget the voices of floors above. They are not coming down, probably.
    const own = (k) => {
      const p = k.split('/');
      return ['v', 'found', 'scream', 'hit', 'step', 'cane'].includes(p[0]) && WHO[p[1]] ? p[1] : null;
    };
    for (const k of [...bank.keys()]) {
      const o = own(k);
      if (o && !keep.has(o)) bank.delete(k);
    }
    for (const k of [...queue.keys()]) {
      const o = own(k);
      if (o && !keep.has(o)) queue.delete(k);
    }
    for (const [id, a] of actors) {
      a.rest();
      a.turn('gone', t);
      if (!f.ids.includes(id)) {
        actors.delete(id);
        after(3, () => {
          for (const c of [a.mouth, a.foot]) {
            c.inp.disconnect();
            c.pan.disconnect();
            c.w.forEach((w) => w.disconnect());
          }
          a.vg.disconnect();
          a.cloth.disconnect();
          a.feel.disconnect();
        });
      }
    }
    for (const id of f.ids) {
      for (const [k, p] of repertoire(id)) want(k, p);
      for (const s of SPKEY[id] || []) want('sp/' + s, 14);
      for (const [k] of LOOPS[id] || []) want(k, 10);
    }
    for (const id of next) for (const [k, p] of repertoire(id)) want(k, p + 70);
    if (next.length) FLOOR[n - 1].r.forEach((r) => want('ir/' + r, 58));
    roomsFor(f.r);
    setBed(f);
  }
  function ending() {
    floor(-1, FLOOR.end);
    setBed(FLOOR.end, 2.5);
    after(6, () => {
      if (S.ended && G.layers.has('wind')) layer('wind', G.out, 0.12 * LAYER.wind, 9);
    });
  }

  /* -- every frame -- */
  function update(dt, L) {
    L = L || {};
    const t = now(),
      ln = ac.listener;
    dt = clamp(num(dt, 0.016), 0, 0.2);
    S.upT = t;
    S.x = num(L.x, S.x);
    S.y = num(L.y, S.y);
    S.z = num(L.z, S.z);
    const fx = num(L.fx, S.fx),
      fz = num(L.fz, S.fz),
      m = Math.hypot(fx, fz);
    if (m > 1e-4) {
      S.fx = fx / m;
      S.fz = fz / m;
    }
    if (ln.positionX) {
      ln.positionX.value = S.x;
      ln.positionY.value = S.y;
      ln.positionZ.value = S.z;
      ln.forwardX.value = S.fx;
      ln.forwardY.value = 0;
      ln.forwardZ.value = S.fz;
      ln.upX.value = 0;
      ln.upY.value = 1;
      ln.upZ.value = 0;
    } else {
      ln.setPosition(S.x, S.y, S.z);
      ln.setOrientation(S.fx, 0, S.fz, 0, 1, 0);
    }
    const e = 1 - Math.exp(-dt * 5);
    S.open += (Math.max(0.5, num(L.open, 6)) - S.open) * e;
    S.win += (clamp(num(L.window, 0)) - S.win) * e;
    S.fear += (clamp(num(L.fear, 0)) - S.fear) * (1 - Math.exp(-dt * 3));
    S.stam = clamp(num(L.stamina, 1));
    S.speed = num(L.speed, 0);
    S.hidden = L.hidden ? 1 : 0;
    S.crouch = L.crouch ? 1 : 0;
    if (L.light !== undefined) {
      const on = !!L.light;
      if (S.light !== null && on !== S.light) play('fx/switch/' + (on ? 0 : 1), G.meIn, { g: 0.13 });
      S.light = on;
    }
    counter(t);
    if ((S.tick += dt) < 0.05) return;
    S.tick = 0;
    const f = S.spec;
    while (later.length && later.some((q) => q[0] <= t)) {
      const i = later.findIndex((q) => q[0] <= t),
        q = later.splice(i, 1)[0];
      try {
        q[1]();
      } catch {}
    }
    buildRooms();
    tendLayers();
    for (const a of actors.values()) if (a.mood !== 'gone' && t - a.placed > 0.6) a.turn('gone', t);
    // the outside comes in through the broken panes
    const w = clamp(Math.max(S.win, f.win));
    slide(G.outLP.frequency, 260 + 11000 * Math.pow(w, 1.7), 0.15, 0.02);
    slide(G.outLP2.frequency, 520 + 14000 * w, 0.15, 0.02);
    slide(G.outG.gain, 0.3 + 1.05 * w, 0.15);
    // long quiet stretches. Then the building remembers you
    if (t > S.quietAt) {
      S.quiet ^= 1;
      S.quietAt = t + (S.quiet ? D.r(14, 32) : D.r(28, 70));
      if (S.quiet) S.evAt = Math.max(S.evAt, S.quietAt - D.r(1, 4));
    }
    slide(G.bed.gain, S.quiet ? 0.17 : 0.48, S.quiet ? 3.5 : 6);
    if (t > S.evAt && f.ev) {
      S.evAt = t + D.r(...f.gap);
      let s = 0;
      for (const k in f.ev) s += f.ev[k];
      let q = D() * s;
      for (const k in f.ev)
        if ((q -= f.ev[k]) <= 0) {
          happen(k);
          break;
        }
    }
    // hidden: the world goes on, on the other side of a steel door
    slide(G.hide.frequency, S.hidden ? 1500 : 19000, 0.08, 0.02);
    wOf(S.hidden ? 0.8 : S.open, W2);
    for (let i = 0; i < 3; i++) slide(G.meW[i].gain, 0.3 * W2[i], 0.1);
    const F = S.fear,
      still = t - S.hitAt < 2.2 ? 0.4 : 1;
    tense('dread', G.fearLo, F * F * 0.4 * still);
    tense('shriek', G.fearHi, sst(0.5, 1, F) * 0.13 * still);
    body_(t);
    if (S.snowT > 0) {
      const v = t - S.snowT > 0.3 ? 0 : S.snow;
      tense('snow', G.snow, v * v * 0.55 + v * 0.05 * (v > 0.02), 0.03);
    }
    if (bank.has('bed/neon') && !G.neonOn) {
      G.neonOn = 1;
      layer('bed/neon', G.neon, 1);
    }
    // sometimes you stop, and one more step lands behind you
    if (
      S.floor > 1 &&
      !S.ghosted &&
      t - S.stepAt > 0.5 &&
      t - S.stepAt < 1 &&
      S.speed < 0.3 &&
      F < 0.25 &&
      t > S.ghostAt &&
      AUX.ghost
    ) {
      S.ghosted = 1;
      if (D.yes(0.4)) {
        S.ghostAt = t + D.r(80, 180);
        spot(`p/concrete/0/${D.i(0, 3)}`, S.x - S.fx * 7, S.y - 1.6, S.z - S.fz * 7, {
          g: 0.32,
          occ: 0.75,
          wet: 1.6,
          rate: 0.8,
        });
      }
    }
  }
  const AUX = { ghost: true };
  function tense(name, g, v, tc = 0.5) {
    if (v > 0.0005 && !G.layers.has('bed/' + name) && bank.has('bed/' + name)) layer('bed/' + name, g, 1, 0.05);
    slide(g.gain, v, tc);
  }
  // Your own body. It knows before you do.
  function body_(t) {
    const F = S.fear,
      ex = 1 - S.stam,
      h = Math.max(F, ex * 0.55, S.hidden * 0.35);
    if (h > 0.14 && t > S.heartAt) {
      const p = 60 / lerp(62, 152, Math.max(F, ex * 0.7));
      S.heartAt = t + p * D.r(0.96, 1.04);
      play('fx/heart/' + D.i(0, 1), G.me, { g: 0.05 + 0.5 * Math.pow(h, 1.5), rate: lerp(0.94, 1.2, F) });
    }
    if (t > S.breathAt) {
      const k = S.hidden ? 'held' : F > 0.68 ? 'panic' : ex > 0.42 || F > 0.45 ? 'hard' : 'calm',
        key = take('me/' + k, 3),
        b = key && bank.get(key);
      if (!b) {
        S.breathAt = t + 0.5;
        return;
      }
      const g =
          k === 'calm'
            ? 0.02 + 0.07 * F + 0.08 * ex
            : k === 'held'
              ? 0.06 + 0.07 * F
              : k === 'hard'
                ? 0.1 + 0.2 * Math.max(ex, F * 0.6)
                : 0.16 + 0.16 * F,
        r = D.r(0.94, 1.08) * (k === 'hard' ? lerp(0.9, 1.15, ex) : 1);
      if (!(S.breathH && !S.breathH.dead && t < S.breathH.end - 0.05)) {
        S.breathH = play(b, G.me, { g: g * (S.crouch ? 0.7 : 1), rate: r });
        S.breathAt = t + b.duration / r + (k === 'calm' ? D.r(0.6, 1.8) : k === 'held' ? D.r(0.4, 1.2) : 0.03);
      }
    }
  }
  function happen(k) {
    // the building, by itself
    const far = k === 'horn' || k === 'train',
      n = TAKES[k] || 1,
      key = take(k === 'maybe' ? 'maybe' : 'fx/' + k, n);
    if (!key) return;
    const g = (EVENT[k] || 0.2) * D.r(0.55, 1);
    if (far) {
      const h = play(key, G.out, { g: g * 2.6 });
      return h;
    }
    const p = around(k === 'drip' ? 4 : 14, k === 'drip' ? 13 : 38);
    spot(key, ...p, { g: g * 1.5, occ: k === 'drip' ? 0.1 : D.r(0.35, 0.8), rate: D.r(0.86, 1.08), wet: 1.7 });
  }
  // The counter. Slow is worse than fast, until it is fast.
  function counter(t) {
    if (t - S.gT > 0.35) S.geiger = 0;
    const r = S.geiger;
    if (r <= 0.01) {
      S.gNext = 0;
      return;
    }
    if (!S.gNext || S.gNext < t - 0.2) S.gNext = t - Math.log(1 - D() * 0.999) / r;
    let n = 0;
    while (S.gNext < t + 0.06 && n++ < 6) {
      if (r < 24) {
        play('fx/geiger/' + D.i(0, 4), G.click, { at: S.gNext, g: D.r(0.09, 0.15), rate: D.r(0.94, 1.06) });
        S.gNext += 0.004 - Math.log(1 - D() * 0.999) / r;
      } else {
        const b = r < 45 ? 0 : r < 76 ? 1 : r < 112 ? 2 : 3;
        play(`gc/${b}/${D.i(0, 3)}`, G.click, { at: S.gNext, g: 0.15 });
        S.gNext += 0.25;
      }
    }
  }

  const SURF = { concrete: 1, metal: 1, water: 1, grain: 1, wood: 1 };
  const api = {
    init() {
      try {
        if (ac) {
          if (ac.state === 'suspended' && ac.resume) {
            const p = ac.resume();
            p && p.catch && p.catch(() => {});
          }
          return;
        }
        const C = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!C) return;
        let c;
        try {
          c = new C({ sampleRate: 48000, latencyHint: 'interactive' });
        } catch {
          c = new C();
        }
        boot(c);
        if (c.state === 'suspended') {
          const p = c.resume();
          p && p.catch && p.catch(() => {});
        }
        const n = S.want;
        S.want = undefined;
        if (n !== undefined) floor(n);
      } catch (e) {
        console.warn('[audio] no sound', e);
        ac = null;
      }
    },
    suspend: safe(() => {
      const p = ac.suspend && ac.suspend();
      p && p.catch && p.catch(() => {});
    }),
    resume: safe(() => {
      const p = ac.resume && ac.resume();
      p && p.catch && p.catch(() => {});
    }),
    volume(v) {
      S.vol = clamp(num(v, 1));
      if (ac)
        try {
          G.vol.gain.setTargetAtTime(S.vol, now(), 0.03);
        } catch {}
    },
    floor(n) {
      if (!ac) {
        S.want = num(n, 0);
        return;
      }
      safe(floor)(n);
    },
    update: safe(update),
    step: safe((v, left, surface, speed) => {
      v = clamp(num(v, 0.5));
      const s = SURF[surface] ? surface : 'concrete',
        k = take(`p/${s}/${left ? 0 : 1}`, 4) || take(`p/concrete/${left ? 0 : 1}`, 4);
      S.stepAt = now();
      S.ghosted = 0;
      if (k)
        play(k, G.me, {
          g: 0.05 + 0.42 * v * v + 0.1 * v,
          rate: D.r(0.94, 1.06) * lerp(0.97, 1.05, clamp(num(speed, 2) / 5)),
        });
    }),
    actor(id) {
      const w = {};
      const via =
        (m, d) =>
        (...a) => {
          if (!ac) return undefined;
          return safe(() => getActor(id)[m](...a))() ?? d;
        };
      for (const m of ['place', 'step', 'cane', 'crack', 'say', 'silence', 'special']) w[m] = via(m);
      w.id = id;
      Object.defineProperty(w, '_a', { get: () => (ac ? getActor(id) : null) });
      return cache.get(id) || (cache.set(id, w), w);
    },
    lock: safe(lock),
    scream: safe(scream),
    cut: safe(cut),
    thunder: safe((p, d) => {
      const k = take('storm', 2);
      p = clamp(num(p, 0.5));
      if (k) {
        const at = now() + Math.max(0, num(d, 3)),
          g = 0.25 + 0.75 * p,
          r = D.r(0.85, 1.05);
        play(k, G.out, { g: g * 0.9, at, rate: r });
        play(k, G.world, { g: g * 0.16, at, rate: r });
      }
    }),
    sign: safe((on) => {
      on = !!on;
      if (on === S.sign) return;
      const first = S.sign === null;
      S.sign = on;
      signLevel(on ? 0.03 : 0.012);
      const k = take('fx/relay', 3);
      if (k && !first && S.spec.sign > 0.05)
        play(k, G.out, { g: 0.32 * S.spec.sign * (on ? 1 : 0.75), rate: on ? 1 : 0.88 });
    }),
    geiger: safe((r) => {
      S.geiger = clamp(num(r, 0), 0, 140);
      S.gT = now();
    }),
    static: safe((v) => {
      S.snow = clamp(num(v, 0));
      S.snowT = now();
    }),
    door: safe((kind, pos) => {
      const k = DOOR[kind] ? kind : 'locker',
        q = take('door/' + k, k === 'tick' || k === 'crank' ? 3 : 2),
        p = posOf(pos);
      if (!q) return;
      const o = { g: DOORG[k] * 1.25, rate: D.r(0.95, 1.05), occ: 0, wet: 1.3 };
      if (p) spot(q, ...p, o);
      else play(q, G.meIn, { g: DOORG[k], rate: o.rate });
    }),
    use(kind, pos) {
      api.door(kind, pos);
    },
    hum: safe((pos) => {
      const p = posOf(pos);
      if (!p) {
        if (G.hum) slide(G.hum.v.gain, 0, 0.05);
        return;
      }
      const b = got('bed/tube');
      if (!b) return;
      if (!G.hum) {
        const c = chain('equalpower'),
          v = gain(0, c.inp),
          s = ac.createBufferSource();
        s.buffer = b;
        s.loop = true;
        s.connect(v);
        s.start();
        G.hum = { c, v, s, t: -9 };
      }
      if (now() - G.hum.t < 0.06) return;
      G.hum.t = now();
      aim(G.hum.c, ...p, Math.hypot(p[0] - S.x, p[1] - S.y, p[2] - S.z), 0, S.open, false);
      slide(G.hum.v.gain, 0.45, 0.1);
    }),
    event: safe((name, pos) => {
      const n = TAKES[name] ? name : 'thud',
        k = take(n === 'whisper' ? 'whisper' : n === 'maybe' ? 'maybe' : 'fx/' + n, TAKES[n]);
      if (!k) return;
      const p = posOf(pos),
        g = EVENT[n] || 0.3;
      if (n === 'fall') {
        play(k, G.me, { g });
        return;
      }
      if (n === 'horn' || n === 'train') {
        play(k, G.out, { g: g * 2.6 });
        return;
      }
      const q = p || around(n === 'whisper' ? 1 : 8, n === 'whisper' ? 2 : 20);
      spot(k, ...q, {
        g: g * (p ? 1.5 : 1.3),
        occ: p ? 0.1 : n === 'whisper' ? 0 : 0.45,
        rate: D.r(0.93, 1.07),
        wet: 1.4,
      });
    }),
    ending: safe(ending),
  };
  const cache = new Map();
  api._ = {
    boot,
    close() {
      if (worker) worker.terminate();
      worker = null;
      queue.clear();
      flight.clear();
    },
    S,
    AUX,
    bank,
    queue,
    flight,
    live,
    actors,
    get G() {
      return G;
    },
    get ac() {
      return ac;
    },
    get worker() {
      return !!worker;
    },
    idle: (p = 1e9) =>
      new Promise((r) => {
        const f = () => {
          let b = false;
          for (const q of queue.values()) if (q.prio <= p) b = true;
          for (const q of flight.values()) if (q.prio <= p) b = true;
          if (b) setTimeout(f, 20);
          else r();
        };
        f();
      }),
  };
  return api;
}

/* ===================================================================== */
/* 5. the contract                                                      */
/* ===================================================================== */
export const AU = makeEngine();
