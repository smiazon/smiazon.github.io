// SILO 5: every sound that is not an echo. Recordings (sfx/real.bin, see sfx/CREDITS.md), and how eleven people are made out of them.
// make(key) answers one of the keys in audio.js: the pieces are bent, laid over each other and brought to one loudness.
let SR = 48000;
const C = new Map(), // name -> { turn, d }: d is there only while it is being used
  N = {}, // stem -> how many takes
  QUIET = new Float32Array(48000);
let miss = [];
/** what there is: [name, size, seconds round if it is a loop] */
export function list(all, sr) {
  SR = sr;
  for (const [name, , turn] of all) {
    const i = name.lastIndexOf('_'),
      stem = name.slice(0, i);
    N[stem] = Math.max(N[stem] || 0, +name.slice(i + 1));
    C.set(name, { turn, d: null });
  }
}
export function give(name, d) {
  const c = C.get(name);
  C.delete(name);
  C.set(name, { ...c, d }); // last in, so the oldest are the first to go
  let n = 0;
  for (const q of C.values()) if (q.d) n++;
  for (const q of C.values()) if (n > 70 && q.d) (q.d = null), n--;
}
const get = (name) => {
  const c = C.get(name);
  if (c.d) return c;
  miss.push(name);
  return { turn: c.turn, d: QUIET };
};
/** the sound for a key, or { miss } with the pieces it still needs. The same seed asks for the same pieces */
export function make(key, seed, arg) {
  miss = [];
  let r = build(key, seed, arg);
  if (miss.length) return { miss: [...new Set(miss)] };
  if (/^(bed|drone)/.test(key)) for (const [n, c] of C) if (/^(bed|bowl)/.test(n)) c.d = null; // long, and wanted once
  // what has nothing up high to lose is kept at half the size
  const [a, b] = key.split('/');
  if (a === 'bed' ? LOW.has(b) : /^(v|found)$/.test(a) && WHO[b].dull < 4000) r = { ch: r.ch.map(half), sr: r.sr / 2 };
  return r;
}
const LOW = new Set(['boom', 'rumble', 'dread', 'throb', 'quay', 'wind']);
function half(x) {
  const y = new Float32Array(x.length >> 1);
  for (let i = 0; i < y.length; i++) y[i] = (x[2 * i] + x[2 * i + 1]) / 2;
  return y;
}

/* ---- the people ---- */
// r: how far down the voice is bent. dull: where it stops being clear. wet, flour, crowd: what goes on underneath.
export const WHO = {
  jaw: { r: 0.8, dull: 5200, wet: 0.5 },
  clock: { r: 0.94, dull: 7000 },
  pilgrim: { r: 0.66, dull: 3200 },
  veil: { r: 0.9, dull: 3600 },
  miller: { r: 0.76, dull: 4600, flour: 0.5 },
  weeper: { r: 1, dull: 5200 },
  still: { r: 0.56, dull: 2800 },
  laugher: { r: 0.88, dull: 6800 },
  crier: { r: 0.8, dull: 4600 },
  source: { r: 0.5, dull: 2400, wet: 0.9, twice: 0.94 },
  foreman: { r: 0.62, dull: 3600 },
};
// How many takes each of them has of everything they do.
const ALL = { breath: 3, pant: 4, laugh: 3, cry: 3, mumble: 3, hum: 2, gasp: 2, howl: 2, whimper: 2, call: 2 };
const OWN = {
  veil: { sniff: 3, bare: 1 },
  weeper: { weep: 5 },
  still: { near: 2 },
  miller: { rise: 1, fall: 1 },
};
export const takes = (id, what) => (OWN[id] && OWN[id][what]) || ALL[what] || 0;
export const own = (id) => Object.keys(OWN[id] || {});
export const SURFACES = ['concrete', 'metal', 'water', 'grain', 'wood'];
export const UNDER = { metal: 1, water: 1, grain: 1, wood: 1 };
export const CANE = { clock: 1, pilgrim: 1 };
export const DOOR = { gate: 1, locker: 1, lever: 1, valve: 1, fuse: 1, chain: 1, crank: 1, bigdoor: 1, tick: 1 };

/* ---- tunes: [steps from the first note, how long] ---- */
const CLAIR = [[0, 1], [0, 1], [0, 1], [2, 1], [4, 2], [2, 2], [0, 1], [4, 1], [2, 1], [2, 1], [0, 3]];
const FRERE = [[0, 1], [2, 1], [3, 1], [0, 1], [0, 1], [2, 1], [3, 1], [0, 1.4], [3, 1], [5, 1], [7, 2.6]]; // in minor. It stops before the answer
const SEVEN = [[0, 1], [2, 1], [0, 1], [-3, 1], [-1, 1], [-3, 1], [-5, 2.4]];
const SKIP = [[7, 0.6], [8, 0.6], [7, 0.6], [5, 0.6], [3, 1.1], [0, 1.4]];
const SHIFT = [[0, 1.5], [-2, 1], [0, 1], [3, 2], [2, 1], [0, 1], [-5, 3]];
const semi = (n) => 2 ** (n / 12);
const HELD = 147; // the note hoo_1 to hoo_3 were straightened to

/* ---- pieces ---- */
function dice(seed) {
  let s = seed >>> 0 || 1;
  const R = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  R.r = (a, b) => a + (b - a) * R();
  R.i = (a, b) => Math.floor(R.r(a, b + 0.9999));
  R.pick = (a) => a[Math.floor(R() * a.length)];
  return R;
}
class Take {
  constructor(R) {
    this.R = R;
    this.t = 0;
    this.parts = [];
  }
  /** put a take of `stem` at the end (or at o.at). r speed, g strength, from and max in seconds, to the speed it ends at */
  add(stem, r = 1, g = 1, o = {}) {
    const n = N[stem];
    if (!n) return this;
    const c = get(`${stem}_${o.k ?? this.R.i(1, n)}`),
      at = o.at ?? this.t,
      from = (o.from || 0) * SR,
      r2 = o.to ?? r,
      len = Math.min(((c.d.length - from) / SR / ((r + r2) / 2)) * 0.995, o.max ?? 99);
    this.parts.push({ d: c.d, at, from, r, r2, g, len, a: o.a ?? 0.012, z: o.z ?? 0.05, turn: o.turn ? c.turn : 0 });
    if (o.at === undefined) this.t = at + len;
    this.end = Math.max(this.end || 0, at + len);
    return this;
  }
  rest(d) {
    this.t += d;
    return this;
  }
  /** a tune on a held voice */
  hum(notes, f, g, beat, sag = 0) {
    const k = this.R.i(1, N.hoo),
      turn = get('hoo_' + k).turn;
    let bend = 0;
    notes.forEach(([s, l], i) => {
      const d = beat * l * this.R.r(0.92, 1.12),
        r = (f * semi(s + (bend += sag * this.R.r(0.3, 1.6)))) / HELD,
        last = l >= 2 || i === notes.length - 1;
      this.parts.push({ d: get('hoo_' + k).d, at: this.t, from: 0.03 * SR, r: r * (i ? 1 : 0.95), r2: r * this.R.r(0.975, 1), g: g * this.R.r(0.8, 1), len: d * (last ? 0.95 : 1.06), a: 0.07, z: last ? d * 0.35 : 0.09, turn });
      this.t += d;
    });
    this.end = Math.max(this.end || 0, this.t);
    return this;
  }
  mix(sec) {
    const n = Math.ceil((sec ?? this.end ?? 0.1) * SR) + 8,
      x = new Float32Array(n);
    for (const p of this.parts) {
      const m = Math.floor(p.len * SR),
        o = Math.max(0, Math.round(p.at * SR)),
        dr = (p.r2 - p.r) / m,
        A = p.a * SR,
        Z = p.z * SR,
        T = p.turn * SR,
        lim = p.d.length - 2;
      let q = p.from,
        r = p.r;
      for (let i = 0; i < m && o + i < n; i++) {
        if (T && q > p.from + T) q -= T;
        const j = q | 0;
        if (j >= lim) break;
        const e = Math.min(1, i / A, (m - i) / Z);
        x[o + i] += p.g * e * (p.d[j] + (p.d[j + 1] - p.d[j]) * (q - j));
        q += r;
        r += dr;
      }
    }
    return x;
  }
}
function dull(x, f) {
  const k = 1 - Math.exp((-6.28318 * Math.min(f, SR * 0.45)) / SR);
  let a = 0,
    b = 0;
  for (let i = 0; i < x.length; i++) {
    a += k * (x[i] - a);
    b += k * (a - b);
    x[i] = b;
  }
  return x;
}
/** one loudness (measured where there is sound), a round ceiling, clean ends */
function finish(x, rms, o = {}) {
  const B = Math.floor(SR * 0.02),
    e = [];
  let mx = 1e-9,
    pk = 1e-9;
  for (let i = 0; i < x.length; i += B) {
    let s = 0;
    const q = Math.min(x.length, i + B);
    for (let j = i; j < q; j++) {
      s += x[j] * x[j];
      if (Math.abs(x[j]) > pk) pk = Math.abs(x[j]);
    }
    e.push(s / (q - i));
    if (s / (q - i) > mx) mx = s / (q - i);
  }
  let k = e.length,
    s = 0,
    c = 0;
  while (k > 1 && e[k - 1] < mx * 2e-6) k--;
  for (const v of e)
    if (v > mx * 0.004) {
      s += v;
      c++;
    }
  const g = o.peak ? o.peak / pk : rms / Math.sqrt(s / Math.max(1, c)),
    cl = o.ceil ?? 0.92,
    end = Math.min(x.length, (k + 1) * B),
    fo = Math.floor(SR * (o.fo ?? 0.025)),
    y = end < x.length ? x.slice(0, end) : x;
  for (let i = 0; i < end; i++) {
    let v = y[i] * g;
    const m = Math.abs(v);
    if (m > cl * 0.6) v = Math.sign(v) * (cl * 0.6 + cl * 0.4 * Math.tanh((m - cl * 0.6) / (cl * 0.4)));
    y[i] = v * (end - 1 - i < fo ? (end - 1 - i) / fo : 1);
  }
  return y;
}

/* ---- what they do. T a Take, W the person, R dice, k which take, arg how often he has started again ---- */
const SAY = {
  laugh: (T, W, R, k) => (k === 2 ? T.add('lau', W.r, 1, { max: 1.1 }).rest(0.5).add('lau', W.r * 0.94, 0.6, { max: 0.8 }) : T.add('lau', W.r * R.r(0.94, 1.04), 1, { max: 3.2, z: 0.3 })),
  cry: (T, W, R) => T.add('cry', W.r * R.r(0.6, 0.66), 1, { z: 0.2 }).add('sig', W.r, 0.35),
  mumble: (T, W, R) => { for (let i = R.i(2, 3); i > 0; i--) T.add(R() < 0.6 ? 'gru' : 'zom', W.r * R.r(0.9, 1.1), R.r(0.6, 1), { max: R.r(0.5, 1.2), z: 0.15 }).rest(R.r(0.08, 0.3)); return T; },
  hum: (T, W, R) => T.hum(R() < 0.6 ? CLAIR : CLAIR.slice(0, 7), 118 * W.r, 1, 0.52, -0.1),
  gasp: (T, W, R) => T.add('str', W.r * R.r(1, 1.15), 1, { max: 0.8, z: 0.2 }),
  howl: (T, W, R) => { const r = W.r * R.r(0.52, 0.6); return T.add('how', r, 1, { to: r * 0.85, z: 0.4 }).add('zom', W.r * 0.8, 0.5, { at: 0.05, z: 0.4 }); },
  whimper: (T, W, R) => T.add('cry', W.r * 0.7, 0.8, { max: 0.7, z: 0.3, from: 0.1 }).rest(0.2).add('sig', W.r * 0.9, 0.4, { max: 0.9 }),
  call: (T, W, R) => T.add('gho', W.r * R.r(0.95, 1.1), 1, { max: 1.6, a: 0.1, z: 0.5, from: 0.3 }).rest(0.35).add('gho', W.r * 0.9, 0.7, { max: 1.2, a: 0.1, z: 0.5, from: 0.5 }),
  breath: (T, W, R) => T.add(R() < 0.5 ? 'sno' : 'sig', W.r * R.r(0.9, 1.1), 1, { z: 0.3 }),
  pant: (T, W, R) => T.add('bre', W.r * R.r(1, 1.15), 1, { max: 1.3, z: 0.1 }),
};
const HIS = {
  jaw: {
    mumble: (T, W, R) => T.add('gar', R.r(0.8, 0.95), 0.8, { max: 1.2, z: 0.2 }).add('str', 0.85, 0.7, { max: 0.8 }).rest(0.15).add('gar', R.r(0.7, 0.8), 0.7, { max: 1, z: 0.3 }),
    cry: (T, W, R) => T.add('str', 0.75, 1, { z: 0.2 }).add('cry', 0.48, 0.7, { z: 0.3 }),
    laugh: (T, W, R) => T.add('lau', 0.7, 1, { max: 2.4, z: 0.4 }).add('gar', 0.9, 0.5, { at: 0.1, max: 2, z: 0.4 }),
  },
  clock: {
    laugh: (T, W, R, k) => { for (let i = 0, n = 3 + k; i < n; i++) T.add('lau', 0.95, 1 - i * 0.12, { k: 9, from: 0.02 + 0.33 * (i % 3), max: 0.3 }).rest(0.18); return T; }, // evenly, like everything he does
    mumble: (T, W, R) => { for (let i = 0; i < 5; i++) T.add('whi', 0.86, 1, { from: 0.1 + 0.2 * i, max: 0.34, k: 1 + (i % 3), z: 0.08 }).rest(0.24); return T; },
  },
  pilgrim: { hum: (T, W, R, k, arg) => T.hum(SEVEN, 92 * semi(-0.38 * Math.min(arg || 0, 22)), 1, 0.92, -0.05).rest(0.15).add('sig', 0.8, 0.35, { max: 0.9 }) },
  veil: {
    sniff: (T, W, R, k) => { for (let i = 0; i < 2 + k; i++) T.add('sni', R.r(0.85, 1.05), R.r(0.7, 1)).rest(R.r(0.05, 0.2)); return T.rest(0.2).add('sig', 0.85, 0.35, { max: 0.8, z: 0.4 }); },
    mumble: (T, W, R) => T.add('whi', 0.8, 1, { max: 1.6, z: 0.2 }).rest(0.2).add('whi', 0.74, 0.8, { max: 1.1, z: 0.3 }),
    bare: (T) => T.rest(0.5).add('str', 0.8, 0.8, { max: 0.8 }).add('how', 0.5, 1, { to: 0.72, z: 0.4 }).add('zom', 0.7, 0.6, { at: 1.3, z: 0.5 }),
  },
  miller: {
    laugh: (T, W, R) => T.add('lau', 0.72, 1, { max: 1.6 }).add('cou', 0.78, 0.9, { z: 0.15 }).rest(0.2).add('lau', 0.68, 0.6, { max: 0.9, z: 0.3 }),
    mumble: (T, W, R) => T.add('gru', 0.78, 1, { max: 1.1 }).rest(0.2).add('cou', 0.74, 0.7),
    rise: (T) => T.add('str', 0.7, 0.9, { max: 1.1 }).add('lau', 0.62, 1, { max: 1.6, z: 0.4 }),
    fall: (T) => T.add('gho', 0.85, 1, { to: 0.34, from: 0.5, max: 2, z: 0.8 }).add('sig', 0.7, 0.5),
  },
  weeper: {
    weep: (T, W, R, k) => T.add('cry', R.r(0.52, 0.58), 1, { k: 1 + (k % N.cry), z: 0.2 }).add('sni', 0.8, 0.5).add('cry', R.r(0.5, 0.56), 0.8, { max: 1.6, z: 0.25 }).add('bre', 0.95, 0.4, { max: 0.8, z: 0.2 }),
    laugh: (T, W, R) => T.add('lau', 0.95, 0.6, { max: 0.9, z: 0.3 }).add('cry', 0.55, 1, { max: 1.4, z: 0.3 }),
    breath: (T, W, R) => T.add('sni', 0.9, 0.6).rest(0.2).add('sig', 1, 0.7, { max: 1 }),
    mumble: (T, W, R) => T.add('whi', 0.95, 0.8, { max: 1.2, z: 0.2 }).add('cry', 0.54, 0.6, { max: 0.9, z: 0.3 }),
    howl: (T) => T.add('how', 0.62, 1, { to: 0.55, z: 0.4 }).add('cry', 0.5, 0.6, { at: 0.2, z: 0.4 }),
  },
  still: {
    laugh: (T, W, R) => T.add('lau', 0.46, 1, { max: 1.1, z: 0.6 }), // once, and slowly
    mumble: (T, W, R) => T.add('gru', 0.5, 1, { max: 1.6, z: 0.4 }).rest(0.3).add('whi', 0.55, 0.6, { max: 1.4, z: 0.4 }),
    near: (T) => T.add('sig', 0.62, 1, { max: 1.4, z: 0.3 }).add('gru', 0.52, 0.7, { max: 0.7, z: 0.3 }),
  },
  laugher: {
    laugh: (T, W, R, k) => T.add('lau', R.r(0.84, 0.98), 1, { z: 0.1 }).add(k === 1 ? 'str' : 'lau', 0.9, 0.9, { max: 1.4, z: 0.2 }).add('lau', R.r(0.8, 0.92), 0.8, { max: 2, z: 0.5 }),
    hum: (T) => T.hum(SKIP, 112, 1, 0.5, 0.1).add('lau', 0.9, 0.9, { max: 0.8, z: 0.3 }),
  },
  crier: {
    hum: (T, W, R, k) => (k ? T.hum(FRERE.slice(8), 116, 1, 0.6, -0.2).rest(0.6).add('cry', 0.5, 0.6, { max: 1, z: 0.4 }) : T.hum(FRERE, 116, 1, 0.5, -0.08).add('sni', 0.8, 0.5)), // the first half. His brother has the rest
    call: (T, W, R) => T.hum([[3, 1.4], [0, 1.8]], 130, 1, 0.7, 0).rest(0.5).add('sni', 0.8, 0.5),
  },
  source: {
    mumble: (T, W, R) => T.add('zom', 0.5, 1, { max: 2, z: 0.4 }).add('gar', 0.42, 0.8, { at: 0.2, max: 2.4, z: 0.5 }),
    cry: (T, W, R) => T.add('gho', 0.5, 1, { a: 0.3, max: 3, z: 0.8, from: 0.3 }).add('gar', 0.4, 0.6, { at: 0.4, max: 2, z: 0.6 }),
    howl: (T) => T.add('gho', 0.62, 1, { to: 0.44, a: 0.1, max: 2.6, z: 0.8, from: 0.4 }).add('zom', 0.45, 0.8, { at: 0.1, z: 0.4 }),
  },
  foreman: {
    mumble: (T, W, R) => { for (let i = 0; i < 3; i++) T.add('gru', R.r(0.6, 0.68), R.r(0.7, 1), { max: R.r(0.5, 0.9), z: 0.12 }).rest(R.r(0.1, 0.4)); return T; },
    laugh: (T, W, R) => T.add('lau', 0.6, 1, { max: 2.2, z: 0.4 }),
    hum: (T) => T.hum(SHIFT, 84, 1, 0.62, -0.15),
  },
};
/** the moment it finds you */
const FOUND = {
  clock: (T, n) => { for (let i = 0; i < (n ? 3 : 4); i++) T.add('lau', 0.86 - i * 0.05, 0.9, { k: 9, from: 0.03 + 0.33 * (i % 3), max: 0.26 }).rest(0.03); return T.add('zom', 0.8, 1, { z: 0.3 }); },
  pilgrim: (T) => T.hum([[0, 1], [2, 0.9]], 92, 1, 0.5), // he stops humming
  veil: (T, n) => { for (let i = 0; i < 3; i++) T.add('sni', 1.05, 1).rest(0.04); return T.add('str', 0.8, 0.9, { max: 1, z: 0.3 }); },
  weeper: (T, n) => T.add('cry', 0.56, 0.7, { max: 0.5, z: 0.04 }).rest(n ? 0.15 : 0.45).add('how', 0.6, 1, { to: 0.75, z: 0.3 }),
  still: (T, n) => T.add('sig', 0.6, 0.8, { max: 0.9 }).add('gru', 0.48, 1, { max: 1.2, z: 0.4 }),
  laugher: (T, n) => T.add('lau', 1.02, 1, { max: n ? 1 : 1.8 }).add('how', 0.62, 0.9, { z: 0.3 }),
};
const FOUND_ = (T, n, W) => T.add('str', W.r * 1.05, 0.9, { max: n ? 0.45 : 0.8, z: 0.05 }).add('zom', W.r, 1, { max: 1.6, z: 0.3 }).add('how', W.r * 0.62, 0.7, { at: n ? 0.45 : 0.8, to: W.r * 0.8, z: 0.3 });

function voice(T, id, rms, sec, fo) {
  const W = WHO[id],
    d = sec ?? T.end;
  if (W.twice) for (const p of [...T.parts]) T.parts.push({ ...p, at: p.at + 0.04, r: p.r * W.twice, r2: p.r2 * W.twice, g: p.g * 0.6, len: p.len });
  if (W.wet && !T.dry) T.add('gar', 0.7, W.wet * 0.35, { at: T.R.r(0, 0.4), max: Math.max(0.3, d - 0.4), z: 0.3, a: 0.2 });
  if (W.flour) T.add('under.grain', 1.2, W.flour * 0.5, { at: T.R.r(0, 0.3), max: d, z: 0.3 });
  return finish(dull(T.mix(), W.dull), rms, { fo: fo ?? 0.05 });
}
const LOUD = { laugh: 0.15, cry: 0.14, mumble: 0.12, hum: 0.11, gasp: 0.13, howl: 0.2, whimper: 0.075, call: 0.15, breath: 0.07, pant: 0.13, weep: 0.14, sniff: 0.1, bare: 0.15, near: 0.08 };
const BEDS = { wind: 0.1, pane: 0.05, sheet: 0.02, city: 0.06, quay: 0.05, boom: 0.1, melt: 0.018, slosh: 0.05, rumble: 0.1, tube: 0.04, elec: 0.01, trickle: 0.012, dread: 0.12, shriek: 0.05, neon: 0.07, snow: 0.12, throb: 0.2, sizzle: 0.05, pour: 0.05 };
const STEADY = { tube: 1, neon: 1, dread: 1, shriek: 1, throb: 1, snow: 1 }; // a hum keeps its note. The rest get a slower copy underneath, so they take twice as long to come round
const CHORD = { 0: [55, 1.5, 2.01], 1: [36.7, 1.06, 1.5, 2.12], 2: [32.7, 1.03, 2.05, 3.1], 3: [38.9, 1.19, 1.5, 2.38], 4: [48, 1.25, 2.5, 5.02], 5: [41.2, 1.335, 2, 2.67], 6: [43.65, 1.12, 1.41, 2.24], 7: [46.2, 1.41, 2, 2.83], 8: [51.9, 1.5, 1.587, 2.25], 9: [49, 1.189, 2.02, 2.4], 10: [55, 1.41, 2, 2.99] };
const FX = { strike: 0.17, unveil: 0.1, collapse: 0.14, rise: 0.13, moved: 0.14 };

const evenly = (chs, rms) => {
  let s = 0,
    n = 0;
  for (const c of chs) for (let i = 0; i < c.length; i += 3) (s += c[i] * c[i]), n++;
  const g = rms / Math.sqrt(s / n || 1);
  for (const c of chs) for (let i = 0; i < c.length; i++) c[i] = Math.max(-0.98, Math.min(0.98, c[i] * g));
  return chs;
};
/** goes round for ever, wide: the two ears are at different places in it */
function bed(name, R) {
  const c = get(`bed.${name}_1`),
    T = Math.floor((c.turn * SR) / 2) * 2,
    o = Math.floor(0.03 * SR),
    two = !STEADY[name],
    n = two ? T * 2 : T,
    at = [0, 0.43].map((u) => Math.floor((u + R() * 0.1) * T)),
    ch = [];
  for (const a of at) {
    const x = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      x[i] = c.d[o + ((i + a) % T)];
      if (two) {
        const q = (i * 0.5 + a * 1.7) % T,
          j = q | 0;
        x[i] += 0.75 * (c.d[o + j] + (c.d[o + j + 1] - c.d[o + j]) * (q - j));
      }
    }
    ch.push(x);
  }
  return evenly(ch, BEDS[name]);
}
/** the low note of each floor: one singing bowl, slowed to a chord. Lower down the notes get closer and meaner */
function drone(n, R) {
  const c = get('bowl_1'),
    T = c.turn * SR,
    sr = SR / 2,
    len = Math.floor(sr * 22),
    [f0, ...m] = CHORD[n] || CHORD[0],
    ch = [new Float32Array(len), new Float32Array(len)];
  [1, 1.006, ...m].forEach((k, i) => {
    const turns = Math.max(1, Math.round((len * 2 * ((f0 * 2 * k) / 292)) / T)), // whole rounds, so it closes
      r = (turns * T) / len,
      g = 1 / (1 + 0.55 * i),
      w = (6.28318 * R.i(1, 5)) / len,
      wp = R() * 6.283;
    for (let e = 0; e < 2; e++) {
      const x = ch[e],
        from = R() * T;
      for (let q = 0; q < len; q++) {
        const p = 0.03 * SR + ((from + q * r) % T),
          j = p | 0;
        x[q] += g * (0.55 + 0.45 * Math.sin(w * q + wp)) * (c.d[j] + (c.d[j + 1] - c.d[j]) * (p - j));
      }
    }
  });
  return { ch: evenly(ch, 0.08), sr };
}

function build(key, seed, arg) {
  const [a, b, c, d] = key.split('/'),
    R = dice(seed),
    k = parseInt(d ?? c ?? b, 10) || 0,
    T = new Take(R),
    one = (y) => ({ ch: [y], sr: SR }),
    raw = (stem, r = 0, i = k) => T.add(stem, 1 + (R() - 0.5) * r, 1, { k: 1 + (i % N[stem]), a: 0.0005, z: 0.01 }).mix();
  switch (a) {
    case 'v':
      ((HIS[b] && HIS[b][c]) || SAY[c])(T, WHO[b], R, k, arg);
      return one(voice(T, b, LOUD[c] || 0.12));
    case 'found':
      (FOUND[b] || FOUND_)(T, c === '1', WHO[b]);
      return one(voice(T, b, 0.19));
    case 'scream': {
      const W = WHO[b],
        hush = b === 'still' ? 0.32 : 0,
        r = Math.max(0.5, W.r) * 0.85;
      if (hush) T.add('sig', 0.8, 0.25, { max: 0.3, at: 0 });
      if (b === 'laugher') T.add('lau', 1.1, 0.8, { max: 0.5, at: 0 });
      const t = hush + (b === 'laugher' ? 0.46 : 0.012);
      T.add('how', r, 1, { at: t, to: r * 1.1, a: 0.004, z: 0.1 }).add('how', r * 1.13, 0.8, { at: t, to: r * 1.02, a: 0.004, z: 0.1 }).add('zom', 0.9, 0.9, { at: t, max: 1.9, a: 0.004 }).add('hit', 1, 0.9, { at: t, max: 2, a: 0.001 });
      if (b === 'clock') for (let i = 0; i < 4; i++) T.add('cane.pilgrim', 1.5, 0.6, { at: t + i * 0.42 });
      if (b === 'pilgrim') for (const q of [0.02, 0.5, 1]) T.add('cane.pilgrim', 0.8, 1, { at: q });
      if (W.wet) T.add('gar', 0.7, 0.7, { at: t, max: 1.8 });
      const n = t + 1.9,
        L = T.mix(n);
      for (const p of T.parts) (p.at += 0.009), (p.r *= 1.012), (p.r2 *= 1.012);
      return { ch: [L, T.mix(n)].map((x) => finish(x, 0.3, { ceil: 0.98, fo: 0.012 })), sr: SR };
    }
    // Near: a hole of 70 ms, then the blow. Far: the air is pulled out of the hall for almost a second, and the blow is low and slow.
    case 'hit': {
      const near = c === '1',
        r = Math.max(0.72, Math.min(1.3, 0.55 + WHO[b].r * 0.6)) * (near ? 1 : 0.7);
      if (!near) T.add('pull', 1, 0.7, { at: 0, max: 0.86, a: 0.2, z: 0.01 });
      T.add('hit', r, 1, { at: near ? 0.07 : 0.86, a: 0.001, z: 0.8 });
      const L = T.mix(near ? 3.6 : 4.4);
      for (const p of T.parts) p.r *= 0.985;
      return { ch: [L, T.mix(near ? 3.6 : 4.4)].map((x) => finish(near ? x : dull(x, 1400), 0.2, { ceil: 0.96, fo: 0.4 })), sr: SR };
    }
    case 'step':
      return one(finish(raw(`step.${b}.${c}`, 0.06), 0.17, { ceil: 0.95 }));
    case 'cane':
      return one(finish(raw('cane.' + b, 0.04), 0, { peak: 0.9 }));
    case 'bone':
      return one(finish(raw('bone', 0.1), 0, { peak: 0.9 }));
    case 'under':
      return one(finish(raw('under.' + b, 0.06), 0.12));
    case 'p':
      return one(finish(raw('p.' + b, 0.04, (c === '0' ? 0 : 4) + k), c === '0' ? 0.122 : 0.13, { ceil: 0.85 }));
    case 'door':
      return one(finish(raw('door.' + b, 0.03), 0.14));
    case 'fx':
      return one(finish(raw('fx.' + b, b === 'groan' ? 0.16 : 0.02), 0.14, /^(geiger|tock|drip|switch)$/.test(b) ? { peak: 0.9 } : { fo: 0.12 }));
    case 'sp':
      return one(finish(raw('sp.' + b), FX[b] || 0.14, { fo: 0.3 }));
    case 'me':
      return one(finish(raw('me.' + b, 0.06), 0.1));
    case 'gc':
      return one(finish(raw('gc.' + b).slice(0, Math.floor(0.27 * SR)), 0, { peak: 0.8, fo: 0.004 }));
    case 'maybe':
      return one(finish(raw(a, 0.1), 0.1, { fo: 0.4 }));
    case 'whisper':
      return one(finish(raw(a, 0.06), 0.09));
    case 'storm': {
      const x = raw(a, 0.1);
      return { ch: evenly([x, x.slice(Math.floor(0.021 * SR))].map((q) => q.slice(0, x.length - Math.floor(0.021 * SR))), 0.12), sr: SR };
    }
    case 'bed':
      return { ch: bed(b, R), sr: SR };
    case 'drone':
      return drone(b, R);
    default:
      throw new Error('unknown sound ' + key);
  }
}
