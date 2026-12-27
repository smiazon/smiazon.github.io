/* SILO 5: DESCENT. The complete audio engine.
 *
 * Everything you hear is computed here. There are no audio files.
 *
 *   part 1  helpers
 *   part 2  the throat: a glottis and a vocal tract, simulated sample by sample
 *   part 3  phrases: how a broken mind laughs, cries, mumbles and hums
 *   part 4  who they are: one character per monster
 *   part 5  foley: feet, bones, steel, grain, water
 *   part 6  rooms: impulse responses
 *   part 7  beds: a clear cold night, wind, city, quay, drones, the sign
 *   part 8  the render table, and the worker that runs it
 *   part 9  the live engine: graph, rooms, spots, actors
 *   part 10 AU, the contract with the game
 *
 * Voices are rendered in a worker (this same file, loaded a second time). If a
 * worker is not allowed, the same generators run in 5 ms slices on the page.
 */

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

/* ===================================================================== */
/* 2. the throat                                                         */
/* ===================================================================== */
/* A body of 3 to 4 m has a throat of about 30 cm, near twice ours. The tract is a
 * chain of short tubes. A pressure wave runs up from the vocal folds and part of it
 * bounces back wherever the tube changes width. The formants come out of that by
 * themselves, and they move when the tongue, jaw and lips move. The nose is a second
 * chain that opens at the velum. That is what makes sobbing sound full of snot.
 *
 * What can be moved over time:
 *  f0 amp   pitch and strength of the folds       asp   breath noise at the folds
 *  ten      0 slack and airy .. 1 pressed hard    jit   how unsteady each cycle is
 *  sub      every second cycle weaker: a rattle one octave down
 *  gro      the false folds join in: growl        trm   sobbing tremor, about 6 Hz
 *  gur      phlegm that bubbles, about 25 Hz      tp th tongue place and height
 *  lip jaw pha   lips, jaw, width of the pharynx  nas   velum: opens the nose
 *  con cpos fri  a consonant closing, where, and its hiss    drv  overdrive
 */
const REST = {
  f0: 70,
  amp: 0,
  asp: 0,
  ten: 0.5,
  sub: 0,
  gro: 0,
  jit: 0.02,
  trm: 0,
  gur: 0,
  tp: 0.5,
  th: 0.2,
  lip: 0.7,
  jaw: 0.5,
  pha: 1,
  nas: 0,
  con: 0,
  cpos: 0.7,
  fri: 0,
  drv: 1,
};
const KEYS = Object.keys(REST);

// A score is a list of times and values for every muscle. go() holds the last value
// until t, then glides to the new one in g seconds.
class Score {
  constructor(base) {
    this.k = {};
    this.end = 0;
    for (const n of KEYS) this.k[n] = [0, num(base[n], REST[n])];
  }
  go(t, o, g = 0.03) {
    for (const n in o) {
      const a = this.k[n];
      if (!a) continue;
      const lt = a[a.length - 2],
        lv = a[a.length - 1];
      if (t > lt) a.push(t, lv);
      a.push(Math.max(t + g, lt + 0.002), num(o[n], lv));
    }
    if (t + g > this.end) this.end = t + g;
    return this;
  }
}

const CTRL = 32; // muscles move once every 32 samples
// Lookup tables keep the inner loop fast: half a sine, and the squeeze of the false folds.
const HS = new Float64Array(1026),
  GS = new Float64Array(1026);
for (let i = 0; i < 1026; i++) {
  HS[i] = Math.sin((PI * i) / 1024);
  GS[i] = Math.pow(0.5 - 0.5 * Math.cos((TAU * i) / 1024), 1.5);
}

class Throat {
  constructor(sr, R, tubes) {
    const n = (this.n = Math.max(10, Math.round((tubes * sr) / 48000)));
    const m = (this.m = Math.round(n * 0.62));
    this.sr = sr;
    this.R = R;
    this.ns = Math.round(n * 0.44); // where the nose joins
    this.r = new Float64Array(n + 1);
    this.l = new Float64Array(n + 1);
    this.jr = new Float64Array(n + 1);
    this.jl = new Float64Array(n + 1);
    this.nr = new Float64Array(m + 1);
    this.nl = new Float64Array(m + 1);
    this.njr = new Float64Array(m + 1);
    this.njl = new Float64Array(m + 1);
    this.A = new Float64Array(n);
    this.k = new Float64Array(n + 1);
    this.nk = new Float64Array(m + 1);
    const NA = (this.NA = new Float64Array(m));
    for (let i = 0; i < m; i++) {
      const x = i / (m - 1);
      const d = x < 0.45 ? 0.5 + 1.25 * Math.sin(((x / 0.45) * PI) / 2) : 1.75 - 1.2 * Math.pow((x - 0.45) / 0.55, 1.4);
      NA[i] = d * d;
    }
    for (let i = 1; i < m; i++) this.nk[i] = (NA[i - 1] - NA[i]) / (NA[i - 1] + NA[i]);
    this.ph = 0;
    this.per = 0;
    this.pm = 1;
    this.am = 1;
    this.gn = 2;
    this.gd = 1;
    this.hp = 0;
    this.lipLP = 0;
    this.nosLP = 0;
    this.ch1 = 0;
    this.ch2 = 0;
    this.trp = R() * 6;
    this.trf = 6;
    this.gup = 0;
    this.guf = 25;
    this.wob = 0;
    this.wobT = 0;
    this.wobG = 0;
    this.nose = 0;
    this.dx = 0;
    this.dy = 0;
    this.asl = 0;
    this.gl = 0;
    this.air = 0;
    this.air2 = 0;
    this.frl = 0;
    this.ac = 1 - Math.exp((-TAU * 3300 * Math.pow(24 / tubes, 0.8)) / sr);
    /* a big throat breathes darker */ this.z = (R() * 4e9) | 1;
    this.fl = [0, 0, 0, 0];
    this.flT = 0;
    this.flG = [0, 0, 0, 0];
  }
  // From muscles to tube widths, then to reflections.
  shape(p) {
    const { n, A, k, ns, NA, fl, flG, R } = this;
    // the flesh is never quite still, so the formants never freeze
    if (--this.flT < 0) {
      this.flT = R.i(50, 160);
      for (let i = 0; i < 4; i++) flG[i] = R.g();
    }
    for (let i = 0; i < 4; i++) fl[i] += (flG[i] - fl[i]) * 0.012;
    const front = (1.05 + 0.75 * p.jaw) * (1 + 0.12 * fl[0]),
      back = 1.2 * p.pha * (1 + 0.14 * fl[1]),
      lipD = 0.03 + 1.25 * p.lip;
    const cp = p.cpos,
      con = clamp(p.con),
      th = clamp(p.th + 0.1 * fl[2], 0, 1),
      tpp = p.tp + 0.04 * fl[3];
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1);
      let d = x < 0.1 ? 0.6 : x < 0.24 ? lerp(0.6, back, sst(0.1, 0.24, x)) : lerp(back, front, sst(0.28, 0.62, x));
      const u = (x - tpp) / 0.3;
      if (u > -1 && u < 1) d -= (d - 0.24) * th * (0.5 + 0.5 * Math.cos(PI * u));
      if (con > 0) {
        const c = (x - cp) / 0.07;
        if (c > -1 && c < 1) d *= 1 - con * (0.5 + 0.5 * Math.cos(PI * c));
      }
      if (x > 0.88) d = lerp(d, Math.min(d * 1.2, lipD), sst(0.88, 0.96, x));
      A[i] = d < 0.02 ? 0.0004 : d * d;
    }
    for (let i = 1; i < n; i++) k[i] = (A[i - 1] - A[i]) / (A[i - 1] + A[i]);
    const vel = 0.0005 + 1.1 * p.nas * p.nas,
      a = A[ns - 1],
      b = A[ns],
      s = a + b + vel;
    this.kl = (2 * a - s) / s;
    this.kr = (2 * b - s) / s;
    this.kn = (2 * vel - s) / s;
    NA[0] = vel;
    this.nk[1] = (vel - NA[1]) / (vel + NA[1]);
  }
  // Run the folds and the tract from sample b to sample e.
  block(out, b, e, p) {
    const { r, l, jr, jl, nr, nl, njr, njl, k, nk, n, m, ns, sr, R, kl, kr, kn } = this;
    let { ph, pm, am, hp, lipLP, nosLP, ch1, ch2, gup, asl, dx, dy, gl, air, air2, frl, z, gn } = this;
    // sobbing tremor and slow drift: no living throat holds still
    const dt = (e - b) / sr;
    this.trp += dt * this.trf * TAU;
    if (this.trp > TAU) {
      this.trp -= TAU;
      this.trf = R.r(4.6, 7.6);
    }
    this.wobT -= dt;
    if (this.wobT < 0) {
      this.wobT = R.r(0.08, 0.3);
      this.wobG = R.g();
    }
    this.wob += (this.wobG - this.wob) * dt * 7;
    const tr = Math.sin(this.trp),
      f = Math.max(12, p.f0) * (1 + p.trm * 0.07 * tr + this.wob * (0.015 + p.jit * 0.5));
    const amp = p.amp * (1 - p.trm * 0.42 * (0.5 - 0.5 * tr)),
      ten = clamp(p.ten);
    const te = 0.82 - 0.4 * ten,
      tp = te * (0.7 + 0.08 * ten),
      ta = 0.05 * Math.pow(1 - ten, 1.7) + 0.003;
    const kk = (2 * tp) / PI / ((2 * (te - tp)) / PI + ta);
    const open = 1 - clamp(amp * 3),
      gref = 0.8 - 0.3 * open * clamp(p.asp * 2),
      aspN = p.asp * 1.5,
      ac = this.ac;
    const fri = p.fri * 0.4,
      fi = clamp(Math.round(p.cpos * n), 3, n - 2),
      gro = clamp(p.gro),
      gur = clamp(p.gur);
    const drv = 0.55 * p.drv,
      ixp = (512 / tp) * 2,
      ixq = 512 / (te - tp),
      useNose = p.nas > 0.01 || this.nose > 1e-5,
      step = f / sr;
    const dec = Math.exp(-step / ta);
    let ne = 0,
      tail = this.tail || 0;
    for (let i = b; i < e; i++) {
      ph += step * pm;
      if (ph >= 1) {
        ph -= 1;
        const q = ++this.per;
        pm = 1 + p.jit * R.g() * 1.6;
        am = 1 - (0.05 + p.jit * 1.8) * R();
        if (p.sub > 0) {
          if (q & 1) {
            am *= 1 - 0.62 * p.sub;
            pm *= 1 + 0.13 * p.sub;
          } else pm *= 1 - 0.13 * p.sub;
        }
        if (q % gn === 0) {
          this.gd = R.r(0.7, 1);
          if (R() < 0.04) gn = R.i(2, 4);
        }
        if (p.jit > 0.07 && R() < p.jit * 0.5) am *= 0.25; // a cycle that fails
        pm = clamp(pm, 0.4, 1.8);
      }
      let s = 0,
        o = 1;
      if (amp > 1e-4) {
        if (ph < tp) {
          const u = ph * ixp,
            j = u | 0;
          s = HS[j] + (HS[j + 1] - HS[j]) * (u - j);
          tail = 1;
        } else if (ph < te) {
          const u = (ph - tp) * ixq,
            j = u | 0;
          s = -kk * (HS[j] + (HS[j + 1] - HS[j]) * (u - j));
          tail = 1;
        } else {
          tail *= dec;
          s = -kk * tail;
        }
        o = ph < te ? 0.25 + 0.75 * HS[((ph / te) * 1024) | 0] : 0.25;
        o = o * (1 - open) + open;
        let g = am;
        if (gro > 0) g *= 1 - gro * this.gd * GS[((((this.per % gn) + ph) / gn) * 1024) | 0];
        s *= amp * g;
        asl = g;
      } else asl = 1;
      z ^= z << 13;
      z ^= z >>> 17;
      z ^= z << 5;
      const w = z * 4.6566e-10;
      hp += 0.05 * (w - hp);
      air += ac * (w - hp - air);
      air2 += ac * (air - air2);
      let x = s + air2 * aspN * o * (0.5 + 0.5 * asl);
      if (gur > 0) {
        gup += this.guf / sr;
        if (gup > 1) {
          gup -= 1;
          this.guf = R.r(15, 38);
        }
        const c = HS[(gup * 1024) | 0];
        x *= 1 - gur * c * c;
      }
      // up the tract
      gl += 0.6 * (l[0] - gl);
      jr[0] = gl * gref + x; // soft walls eat the high end
      for (let j = 1; j < ns; j++) {
        const q = k[j] * (r[j - 1] + l[j]);
        jr[j] = r[j - 1] - q;
        jl[j] = l[j] + q;
      }
      for (let j = ns + 1; j < n; j++) {
        const q = k[j] * (r[j - 1] + l[j]);
        jr[j] = r[j - 1] - q;
        jl[j] = l[j] + q;
      }
      const R0 = r[ns - 1],
        L0 = l[ns],
        N0 = useNose ? nl[0] : 0;
      jl[ns] = kl * R0 + (1 + kl) * (N0 + L0);
      jr[ns] = kr * L0 + (1 + kr) * (R0 + N0);
      if (fri > 0) {
        z ^= z << 13;
        z ^= z >>> 17;
        z ^= z << 5;
        frl += ac * 1.3 * (z * 4.6566e-10 - frl);
        const q = frl * 1.6 * fri;
        jr[fi] += q;
        jl[fi] += q;
      }
      const lo = r[n - 1];
      lipLP += 0.6 * (lo - lipLP);
      jl[n] = -0.9 * lipLP;
      for (let j = 0; j < n; j++) {
        r[j] = jr[j] * 0.9992;
        l[j] = jl[j + 1] * 0.9992;
      }
      let y = lo;
      if (useNose) {
        njr[0] = kn * N0 + (1 + kn) * (L0 + R0);
        for (let j = 1; j < m; j++) {
          const q = nk[j] * (nr[j - 1] + nl[j]);
          njr[j] = nr[j - 1] - q;
          njl[j] = nl[j] + q;
        }
        const no = nr[m - 1];
        nosLP += 0.6 * (no - nosLP);
        njl[m] = -0.88 * nosLP;
        for (let j = 0; j < m; j++) {
          nr[j] = njr[j] * 0.997;
          nl[j] = njl[j + 1] * 0.997;
        }
        y += no * 0.9;
        ne += no * no;
      }
      // the chest wall moves too: this is where the size is
      ch1 += 0.024 * (s - ch1);
      ch2 += 0.024 * (ch1 - ch2);
      y = (y + ch2 * 0.7) * drv;
      y = y > 3 ? 1 : y < -3 ? -1 : (y * (27 + y * y)) / (27 + 9 * y * y);
      const d = y - dx + 0.9965 * dy;
      dx = y;
      dy = d;
      out[i] += d;
    }
    this.nose = ne;
    this.ph = ph;
    this.pm = pm;
    this.am = am;
    this.hp = hp;
    this.lipLP = lipLP;
    this.nosLP = nosLP;
    this.ch1 = ch1;
    this.ch2 = ch2;
    this.gup = gup;
    this.asl = asl;
    this.dx = dx;
    this.dy = dy;
    this.gl = gl;
    this.air = air;
    this.air2 = air2;
    this.frl = frl;
    this.z = z;
    this.gn = gn;
    this.tail = tail;
  }
}

// Perform a score. Yields often, so it can also run in slices on the page.
function* sing(sc, sr, R, o = {}) {
  const T = new Throat(sr, R, o.n || 44),
    len = Math.ceil((o.dur || sc.end + 0.15) * sr);
  const out = new Float32Array(len),
    p = {},
    ix = {},
    fk = o.f || 1,
    air = clamp(num(o.air));
  let idle = 0;
  for (const n of KEYS) {
    p[n] = sc.k[n][1];
    ix[n] = 0;
  }
  for (let b = 0; b < len; b += CTRL) {
    const t = b / sr;
    for (const n of KEYS) {
      const a = sc.k[n];
      let i = ix[n];
      while (i + 2 < a.length && a[i + 2] <= t) i += 2;
      ix[n] = i;
      if (i + 2 < a.length) {
        const u = (t - a[i]) / (a[i + 2] - a[i]);
        p[n] = a[i + 1] + (a[i + 3] - a[i + 1]) * u * u * (3 - 2 * u);
      } else p[n] = a[i + 1];
    }
    p.f0 *= fk;
    if (air) {
      p.asp += p.amp * air * 0.75;
      p.amp *= 1 - air;
    } // whispering
    // between phrases the tract rings out, then there is nothing to compute
    if (p.amp < 1e-4 && p.asp < 2e-3 && p.fri < 2e-3) {
      if (idle > 60) {
        if ((b & 16383) === 0) yield;
        continue;
      }
      idle++;
    } else idle = 0;
    T.shape(p);
    T.block(out, b, Math.min(len, b + CTRL), p);
    if ((b & 2047) === 0) yield;
  }
  return out;
}

/* ===================================================================== */
/* 3. phrases                                                            */
/* ===================================================================== */
// Mouth shapes. x is the slack mouth between words, m is a closed mouth.
const VOW = {
  a: { tp: 0.36, th: 0.6, lip: 1.15, jaw: 1, pha: 0.8 },
  o: { tp: 0.4, th: 0.66, lip: 0.42, jaw: 0.6, pha: 1 },
  u: { tp: 0.48, th: 0.78, lip: 0.2, jaw: 0.3, pha: 1.2 },
  e: { tp: 0.67, th: 0.5, lip: 0.95, jaw: 0.6, pha: 1.2 },
  i: { tp: 0.72, th: 0.86, lip: 0.75, jaw: 0.25, pha: 1.35 },
  x: { tp: 0.5, th: 0.25, lip: 0.7, jaw: 0.5, pha: 1 },
  m: { tp: 0.5, th: 0.35, lip: 0, jaw: 0.35, pha: 1.1 },
};
const semi = (s) => Math.pow(2, s / 12);

class Phrase {
  constructor(c, R) {
    this.c = c;
    this.R = R;
    this.t = 0.03;
    this.s = new Score({
      ...this.mouth('x'),
      f0: c.f,
      ten: c.ten,
      jit: c.jit,
      sub: c.sub,
      gro: c.gro,
      gur: c.gur,
      drv: c.drv,
      nas: c.nas,
    });
  }
  // The mouth this character makes when it tries a vowel. A slack one never gets there.
  mouth(v) {
    const c = this.c,
      a = VOW[v] || VOW.x,
      k = c.slack || 0,
      s = c.rest || VOW.x,
      o = {};
    for (const n in a) o[n] = lerp(a[n], s[n], k);
    if (v === 'm' && k < 0.6) o.lip = 0;
    return o;
  }
  go(t, o, g) {
    this.s.go(t, o, g);
    return this;
  }
  rest(d) {
    this.go(this.t, { amp: 0, asp: 0, fri: 0 }, 0.04);
    this.t += d;
    return this;
  }
  // Air going in. Fast ones catch in the throat, voiced ones squeak.
  inhale(d = 0.6, a = 0.5, voiced = 0, f = 0) {
    const { R, c } = this,
      t = this.t;
    this.go(t, { f0: f || c.f * R.r(1.8, 2.4), ten: 0.25, trm: 0, con: 0 }, 0.02);
    this.go(
      t,
      {
        asp: a * 0.35,
        fri: a * 0.12,
        cpos: 0.3,
        tp: 0.34,
        th: 0.45,
        pha: 0.75,
        lip: 0.6,
        jaw: 0.55,
        nas: Math.max(0.2, c.nas),
      },
      d * 0.3,
    );
    this.go(
      t + d * 0.3,
      { asp: a, fri: a * 0.3, tp: 0.45, th: 0.62, pha: 0.7, amp: voiced * 0.3, jit: 0.07 },
      d * 0.42,
    );
    this.go(t + d * 0.78, { asp: 0, fri: 0, amp: 0 }, d * 0.2);
    this.go(t + d, { jit: c.jit, ten: c.ten, nas: c.nas }, 0.01);
    this.t = t + d;
    return this;
  }
  // Sobbing breath: the chest jerks two to four times before it fills.
  jerks(n = 3, a = 0.5, v = 0.25) {
    const { R, c } = this;
    for (let i = 0; i < n; i++) {
      const d = R.r(0.09, 0.16),
        t = this.t,
        q = a * lerp(0.6, 1, i / n) * R.r(0.8, 1.1);
      this.go(
        t,
        {
          f0: c.f * semi(R.r(9, 16)),
          jit: 0.05,
          asp: q,
          amp: v * R.r(0.4, 1) * 0.5,
          ten: 0.35,
          fri: q * 0.25,
          cpos: 0.32,
          tp: 0.45,
          th: 0.5,
          lip: 0.7,
          jaw: 0.5,
          nas: 0.35,
        },
        d * 0.3,
      );
      this.go(t + d * 0.55, { asp: 0.02, amp: 0, fri: 0 }, d * 0.4);
      this.t = t + d + R.r(0.03, 0.09);
    }
    this.go(this.t, { jit: c.jit, ten: c.ten }, 0.01);
    return this;
  }
  exhale(d = 0.8, a = 0.45, voiced = 0, v = 'x', shake = 0) {
    const { c } = this,
      t = this.t,
      m = this.mouth(v);
    this.go(t, { ...m, nas: c.nas, f0: c.f * 1.05, ten: 0.2, asp: a, amp: voiced * 0.5, trm: shake }, d * 0.16);
    this.go(t + d * 0.25, { asp: a * 0.12, amp: 0, f0: c.f * 0.72, th: m.th * 0.6, jaw: m.jaw * 0.7 }, d * 0.7);
    this.t = t + d;
    this.go(this.t, { asp: 0, ten: c.ten, trm: 0 }, 0.02);
    return this;
  }
  // One beat of a laugh: air first, then the folds slam shut, then it falls away.
  ha(d, f, a, v = 'a', o = {}) {
    const { R, c } = this,
      t = this.t,
      m = this.mouth(v),
      h = Math.min(0.075, d * 0.28),
      air = o.air ?? 0.3 + c.asp;
    this.go(t, { ...m, jaw: m.jaw * R.r(0.75, 1.1), nas: c.nas, asp: air * a, f0: f * 1.02, trm: o.trm || 0 }, h * 0.7);
    this.go(t + h, { amp: a, asp: air * a * 0.45, f0: f * R.r(1.06, 1.2), ten: Math.min(1, c.ten + 0.15) }, 0.028);
    this.go(
      t + h + 0.04,
      { f0: f * R.r(0.82, 0.93), amp: a * 0.62, th: Math.min(1, m.th + 0.12), jaw: m.jaw * 0.7 },
      d * 0.36,
    );
    this.go(t + d * 0.64, { amp: 0, asp: a * air * 0.22, ten: c.ten }, d * 0.22);
    this.t = t + d;
    return this;
  }
  // A run of them. The timing limps on purpose. Three to five beats a second.
  bout(n, f, a, v = 'a', rate = 3.8, o = {}) {
    const { R } = this;
    for (let i = 0; i < n; i++) {
      let d = R.r(0.74, 1.3) / rate;
      if (i > 1 && R.yes(0.14)) d *= 1.6;
      const u = i / Math.max(1, n - 1);
      const g = f * (1 + (o.lift ?? 0.32) * Math.exp(-i / 1.6)) * (1 - 0.16 * u) * R.r(0.95, 1.05);
      this.ha(d, g, a * (i ? 1 : 0.82) * (1 - 0.5 * u) * R.r(0.78, 1), R.yes(0.2) ? R.pick(['x', 'o', 'e']) : v, o);
    }
    return this;
  }
  // The laugh trips and turns into crying. It is the same breath.
  tears(f, a, d = 0.9) {
    const { R, c } = this,
      t = this.t;
    this.go(t, { ...this.mouth('a'), asp: 0.25 * a, amp: a * 0.8, f0: f, nas: 0.3, trm: 0.2 }, 0.06);
    this.go(t + 0.08, { f0: f * semi(R.r(8, 12)), trm: 0.9, ten: 0.35, nas: 0.45 }, d * 0.35);
    this.go(t + d * 0.45, { ...this.mouth('o'), f0: f * semi(R.r(3, 6)), amp: a * 0.45 }, d * 0.4);
    this.go(t + d * 0.86, { amp: 0, asp: 0.08 }, d * 0.14);
    this.t = t + d;
    this.go(this.t, { trm: 0, ten: c.ten, nas: c.nas }, 0.02);
    return this;
  }
  // A long cry. The voice breaks upward once, sinks, and shakes the whole way down.
  wail(d, f1, f2, a = 0.9, v = 'a', w = 'o', o = {}) {
    const { R, c } = this,
      t = this.t,
      A = this.mouth(v),
      B = this.mouth(w),
      br = t + d * R.r(0.22, 0.42);
    this.go(
      t,
      {
        ...A,
        f0: f1 * 0.82,
        amp: a * 0.35,
        asp: 0.22 * a,
        ten: 0.34,
        nas: o.nas ?? 0.4,
        trm: 0.35,
        jit: c.jit + 0.012,
        sub: c.sub * 0.4,
        gro: c.gro * 0.3,
      },
      0.05,
    );
    this.go(t + 0.05, { f0: f1, amp: a, trm: o.trm ?? 0.75 }, d * 0.16);
    if (R.yes(o.brk ?? 0.7)) {
      // register break
      this.go(br, { f0: f1 * semi(R.r(4, 8)), amp: a * 0.6, ten: 0.2 }, 0.025);
      this.go(br + R.r(0.07, 0.16), { f0: f1 * 0.96, amp: a * 0.95, ten: 0.36 }, 0.03);
    }
    this.go(t + d * 0.5, { ...B, f0: lerp(f1, f2, 0.6), amp: a * 0.7, trm: 1 }, d * 0.22);
    this.go(t + d * 0.74, { f0: f2, amp: a * 0.3, asp: 0.16 * a, sub: 0.5 }, d * 0.2);
    this.go(t + d * 0.95, { amp: 0, asp: 0.05 * a }, d * 0.05);
    this.t = t + d;
    this.go(this.t, { trm: 0, sub: c.sub, gro: c.gro, jit: c.jit, ten: c.ten, nas: c.nas }, 0.02);
    return this;
  }
  // Small high sounds through a closed mouth. It is frightened of itself.
  whine(d, f1, f2, a = 0.45) {
    const { R, c } = this,
      t = this.t;
    this.go(
      t,
      {
        ...this.mouth(c.slack > 0.6 ? 'x' : 'm'),
        nas: 0.9,
        f0: f1,
        ten: 0.2,
        trm: 0.5,
        jit: 0.03,
        sub: 0,
        gro: 0,
        asp: 0.1,
      },
      0.03,
    );
    this.go(t, { amp: a }, d * 0.3);
    this.go(t + d * 0.3, { f0: lerp(f1, f2, 0.4) * R.r(1.02, 1.14) }, d * 0.25);
    this.go(t + d * 0.55, { f0: f2, amp: 0, asp: 0.03 }, d * 0.42);
    this.t = t + d;
    this.go(this.t, { nas: c.nas, ten: c.ten, trm: 0, jit: c.jit, sub: c.sub, gro: c.gro }, 0.02);
    return this;
  }
  // One syllable of no language. on = the consonant that starts it.
  syl(d, f, a, v, on = '', f2 = 0) {
    const { R, c } = this,
      t = this.t,
      m = this.mouth(v),
      h = Math.min(0.09, d * 0.36),
      asp = 0.1 + c.asp * 0.5;
    if (on === 'm')
      this.go(t, { lip: c.slack > 0.6 ? 0.25 : 0, nas: 0.9, amp: a * 0.5, f0: f, asp: 0.05, con: 0 }, 0.035);
    else if (on === 'n') this.go(t, { con: 1, cpos: 0.8, nas: 0.9, amp: a * 0.5, f0: f, asp: 0.05 }, 0.035);
    else if (on === 'g')
      this.go(t, { con: 0.97, cpos: 0.52, amp: a * 0.12, f0: f * 0.94, asp: 0.05, fri: 0.05 }, 0.035);
    else if (on === 'b')
      this.go(t, { lip: c.slack > 0.6 ? 0.2 : 0, amp: a * 0.14, f0: f * 0.94, asp: 0.03, con: 0 }, 0.035);
    else if (on === 'w') this.go(t, { lip: 0.12, tp: 0.42, th: 0.7, amp: a * 0.55, f0: f, asp: 0.06, con: 0 }, 0.045);
    else if (on === 'h') this.go(t, { ...m, amp: 0, asp: 0.45 * a, fri: 0.1 * a, cpos: 0.35, f0: f, con: 0 }, 0.04);
    else this.go(t, { con: 0, f0: f }, 0.03);
    this.go(
      t + h * 0.7,
      {
        ...m,
        amp: a,
        asp,
        fri: 0,
        con: 0,
        nas: Math.max(c.nas, on === 'm' || on === 'n' ? 0.35 : 0.08),
        f0: f * R.r(0.99, 1.06),
      },
      0.045,
    );
    this.go(t + h + d * 0.18, { f0: f2 || f * R.r(0.86, 0.96), amp: a * 0.72, th: m.th * R.r(0.75, 1.1) }, d * 0.45);
    this.go(t + d * 0.8, { amp: a * (R.yes(0.5) ? 0.3 : 0.06), asp: 0.05 }, d * 0.18);
    this.t = t + d;
    return this;
  }
  // It tries a word, gets it wrong, and tries the same word again. Then it asks.
  word(n) {
    const { R } = this,
      w = [];
    for (let i = 0; i < n; i++)
      w.push([R.pick('mbwngh'.split('')), R.pick('aaoouuexx'.split('')), R.r(0.8, 1.25), R.r(-2, 2)]);
    return w;
  }
  speak(w, f, a, ask = 0, rate = 4) {
    const { R } = this,
      n = w.length;
    for (let i = 0; i < n; i++) {
      const [on, v, k, s] = w[i],
        last = i === n - 1,
        d = (k / rate) * (last ? 1.7 : 1) * R.r(0.85, 1.2);
      const g = f * semi(s - (2.2 * i) / n);
      this.syl(d, last && ask ? g * 0.96 : g, a * R.r(0.75, 1), v, on, last ? (ask ? g * semi(ask) : g * 0.78) : 0);
    }
    this.go(this.t, { amp: 0, asp: 0.02 }, 0.07);
    this.t += 0.08;
    return this;
  }
  // Humming with the mouth shut. Each note leans on the last one and sags.
  hum(notes, f, a = 0.6, beat = 0.55, sag = 0, open = 0) {
    const { R, c } = this;
    let bend = 0;
    this.go(
      this.t,
      {
        ...this.mouth(open || c.slack > 0.6 ? 'u' : 'm'),
        nas: 0.95,
        ten: 0.42,
        asp: 0.07,
        jit: 0.012,
        sub: c.sub * 0.35,
        gro: c.gro * 0.15,
        f0: f * semi(notes[0][0]) * 0.94,
      },
      0.05,
    );
    notes.forEach(([s, len], i) => {
      const d = beat * len * R.r(0.9, 1.14),
        t = this.t;
      bend += sag * R.r(0.3, 1.6);
      const g = f * semi(s + bend) * R.r(0.992, 1.008);
      this.go(
        t,
        { f0: g, amp: a * R.r(0.8, 1), tp: 0.5 + 0.12 * Math.sin(i * 1.7), th: 0.3 + 0.2 * R() },
        Math.min(0.13, d * 0.3),
      );
      this.go(t + d * 0.45, { f0: g * R.r(0.965, 0.992), trm: R.r(0.05, 0.3) }, d * 0.3);
      if (len >= 2 || i === notes.length - 1) {
        this.go(t + d * 0.72, { amp: 0.02, asp: 0.03 }, d * 0.26);
        this.go(t + d, { asp: 0.07 }, 0.03);
      } else this.go(t + d * 0.82, { amp: a * 0.42 }, d * 0.16);
      this.t = t + d;
    });
    this.go(this.t, { amp: 0, asp: 0, trm: 0, jit: c.jit, sub: c.sub, gro: c.gro, ten: c.ten, nas: c.nas }, 0.05);
    this.t += 0.06;
    return this;
  }
  // From the bottom of the chest up to something that is not a word.
  roar(d, f1, f2, a = 1, o = {}) {
    const { R, c } = this,
      t = this.t;
    this.go(
      t,
      {
        ...this.mouth('o'),
        f0: f1,
        amp: a * 0.7,
        asp: 0.35,
        gro: 0.85,
        sub: 0.5,
        jit: 0.05,
        ten: 0.6,
        drv: c.drv * 1.6,
        nas: 0.1,
      },
      o.atk ?? 0.05,
    );
    this.go(
      t + d * 0.12,
      { ...this.mouth('a'), jaw: 1.5, lip: 1.4, f0: f2, amp: a, asp: 0.55, drv: c.drv * 3.2, ten: 0.8 },
      d * 0.25,
    );
    this.go(t + d * 0.45, { ...this.mouth('e'), jaw: 1.3, f0: f2 * R.r(0.86, 1.12), trm: 0.35, jit: 0.08 }, d * 0.2);
    this.go(t + d * 0.7, { ...this.mouth('o'), f0: f1 * 0.9, amp: a * 0.35, gro: 1, asp: 0.4 }, d * 0.2);
    this.go(t + d * 0.92, { amp: 0, asp: 0.05 }, d * 0.08);
    this.t = t + d;
    this.go(t + d, { gro: c.gro, sub: c.sub, jit: c.jit, ten: c.ten, drv: c.drv, trm: 0, nas: c.nas, asp: 0 }, 0.03);
    return this;
  }
}

/* ===================================================================== */
/* 4. who they are                                                       */
/* ===================================================================== */
/* n = length of the throat in tubes (24 would be one of us), f = resting pitch.
 * slack = how far the mouth fails to reach the vowel it wants. */
const WHO = {
  jaw: {
    seed: 101,
    n: 42,
    f: 78,
    ten: 0.42,
    jit: 0.035,
    sub: 0.35,
    gro: 0.25,
    gur: 0.28,
    nas: 0.25,
    drv: 1.1,
    asp: 0.32,
    slack: 0.8,
    wet: 1,
    rest: { tp: 0.33, th: 0.34, lip: 1.25, jaw: 1.5, pha: 0.8 },
  },
  clock: {
    seed: 102,
    n: 40,
    f: 88,
    ten: 0.62,
    jit: 0.012,
    sub: 0.08,
    gro: 0.05,
    gur: 0,
    nas: 0.15,
    drv: 1,
    asp: 0.08,
    slack: 0,
    wet: 0.15,
  },
  pilgrim: {
    seed: 103,
    n: 52,
    f: 66,
    ten: 0.5,
    jit: 0.02,
    sub: 0.2,
    gro: 0.15,
    gur: 0,
    nas: 0.35,
    drv: 1,
    asp: 0.15,
    slack: 0.15,
    wet: 0.2,
  },
  veil: {
    seed: 104,
    n: 42,
    f: 92,
    ten: 0.22,
    jit: 0.03,
    sub: 0.1,
    gro: 0,
    gur: 0,
    nas: 0.2,
    drv: 0.9,
    asp: 0.7,
    slack: 0.25,
    wet: 0.2,
  },
  miller: {
    seed: 105,
    n: 43,
    f: 82,
    ten: 0.6,
    jit: 0.06,
    sub: 0.5,
    gro: 0.45,
    gur: 0,
    nas: 0.1,
    drv: 1.5,
    asp: 0.5,
    slack: 0.2,
    wet: 0,
    grain: 1,
  },
  weeper: {
    seed: 106,
    n: 41,
    f: 118,
    ten: 0.36,
    jit: 0.018,
    sub: 0.12,
    gro: 0.05,
    gur: 0.05,
    nas: 0.42,
    drv: 1,
    asp: 0.25,
    slack: 0.15,
    wet: 0.8,
  },
  still: {
    seed: 107,
    n: 46,
    f: 58,
    ten: 0.28,
    jit: 0.06,
    sub: 0.45,
    gro: 0.2,
    gur: 0,
    nas: 0.25,
    drv: 1,
    asp: 0.5,
    slack: 0.3,
    wet: 0.3,
  },
  laugher: {
    seed: 108,
    n: 44,
    f: 90,
    ten: 0.74,
    jit: 0.022,
    sub: 0.2,
    gro: 0.35,
    gur: 0,
    nas: 0.1,
    drv: 1.8,
    asp: 0.2,
    slack: 0,
    wet: 0.4,
  },
  crier: {
    seed: 109,
    n: 41,
    f: 112,
    ten: 0.36,
    jit: 0.022,
    sub: 0.15,
    gro: 0.05,
    gur: 0.05,
    nas: 0.42,
    drv: 1,
    asp: 0.3,
    slack: 0.1,
    wet: 0.7,
  },
  source: {
    seed: 110,
    n: 58,
    f: 54,
    ten: 0.3,
    jit: 0.055,
    sub: 0.5,
    gro: 0.4,
    gur: 0.5,
    nas: 0.25,
    drv: 1.3,
    asp: 0.35,
    slack: 0.45,
    wet: 0.6,
    burn: 1,
  },
  foreman: {
    seed: 111,
    n: 58,
    f: 60,
    ten: 0.6,
    jit: 0.018,
    sub: 0.2,
    gro: 0.3,
    gur: 0,
    nas: 0.12,
    drv: 1.4,
    asp: 0.2,
    slack: 0,
    wet: 0.2,
  },
};
const IDS = Object.keys(WHO);

// Two old French nursery songs. Children here grew up with them.
const CLAIR = [
  [0, 1],
  [0, 1],
  [0, 1],
  [2, 1],
  [4, 2],
  [2, 2],
  [0, 1],
  [4, 1],
  [2, 1],
  [2, 1],
  [0, 3],
];
// "Brother, are you asleep?", in minor. The song stops before the answer.
const FRERE = [
  [0, 1],
  [2, 1],
  [3, 1],
  [0, 1],
  [0, 1],
  [2, 1],
  [3, 1],
  [0, 1.4],
  [3, 1],
  [5, 1],
  [7, 2.6],
];
const SEVEN = [
  [0, 1],
  [2, 1],
  [0, 1],
  [-3, 1],
  [-1, 1],
  [-3, 1],
  [-5, 2.4],
];

// Each monster owns one word. It is always the same word, and it never gets an answer.
const own = (P, n) => new Phrase(P.c, dice(P.c.seed * 77)).word(n);
const lf = (P) => P.c.f * 0.82; // where its laugh sits: 45 to 110 Hz

const SAY = {
  laugh: [
    // It finds something funny. Then it forgets what.
    (P) =>
      P.inhale(0.55, 0.4, 0.1)
        .bout(P.R.i(5, 8), lf(P), 1, 'a', 3.7)
        .rest(P.R.r(0.5, 0.9))
        .bout(P.R.i(2, 3), lf(P) * 0.9, 0.55, 'o', 3.2)
        .exhale(0.9, 0.35, 0.3, 'o'),
    // The laugh trips over itself and becomes crying.
    (P) =>
      P.bout(P.R.i(4, 6), lf(P), 1, 'a', 4)
        .tears(P.c.f * 1.1, 0.95, 1)
        .jerks(P.R.i(2, 4), 0.5)
        .wail(1.5, P.c.f * 2.2, P.c.f * 1.25, 0.7)
        .jerks(2, 0.3)
        .whine(0.7, P.c.f * 2.4, P.c.f * 1.9),
    // "Hm?" A long nothing. The laugh arrives after the joke has left, and scares it.
    (P) =>
      P.syl(0.34, P.c.f * 1.1, 0.4, 'm', 'm', P.c.f * 1.55)
        .rest(P.R.r(1, 1.5))
        .bout(2, lf(P) * 1.05, 1, 'a', 4.4)
        .rest(P.R.r(0.45, 0.8))
        .ha(0.34, lf(P) * 1.05, 0.7)
        .rest(0.25)
        .inhale(0.35, 0.7, 0.6)
        .whine(0.6, P.c.f * 2.3, P.c.f * 1.8),
  ],
  cry: [
    // Plain grief.
    (P) =>
      P.jerks(3, 0.5)
        .wail(1.7, P.c.f * 2.1, P.c.f * 1.2)
        .jerks(P.R.i(2, 3), 0.45)
        .wail(1.2, P.c.f * 1.8, P.c.f * 1.1, 0.6, 'o', 'u')
        .exhale(0.7, 0.3, 0.2, 'x', 0.8),
    // It cries, then tries to laugh about it.
    (P) =>
      P.wail(1.5, P.c.f * 1.7, P.c.f, 0.9)
        .inhale(0.4, 0.6, 0.5)
        .bout(3, lf(P), 0.6, 'a', 4.2, { trm: 0.6 })
        .tears(P.c.f * 1.2, 0.8, 0.9),
    // A low moan that will not stop falling.
    (P) =>
      P.inhale(0.6, 0.45, 0.3)
        .wail(2.3, P.c.f * 1.35, P.c.f * 0.7, 0.8, 'o', 'u', { brk: 0.3 })
        .jerks(3, 0.4),
  ],
  mumble: [
    // The word. The word again. Then the question.
    (P) => {
      const w = own(P, 3);
      P.speak(w, P.c.f, 0.75)
        .rest(P.R.r(0.35, 0.7))
        .speak(w, P.c.f * 1.04, 0.8, 7)
        .rest(P.R.r(0.5, 0.9))
        .syl(0.4, P.c.f * 1.1, 0.4, 'm', 'm', P.c.f * 1.6);
    },
    // It argues with someone very fast. It stops in the middle of a word.
    (P) => {
      P.speak(P.word(P.R.i(4, 6)), P.c.f * 1.05, 0.7, 0, 4.8).speak(P.word(3), P.c.f * 0.95, 0.6, 0, 5);
      P.rest(0.7).inhale(0.4, 0.6, 0.4);
    },
    // It asks slowly, then answers itself lower.
    (P) => {
      const w = own(P, 3);
      P.speak(w, P.c.f * 0.95, 0.7, 9, 3.2)
        .rest(P.R.r(0.6, 1))
        .speak(w.slice(0, 2), P.c.f * 0.8, 0.55, 0, 3)
        .exhale(0.8, 0.3, 0.3, 'o');
    },
  ],
  hum: [
    (P) => P.hum(CLAIR, P.c.f * 1.25, 0.6, 0.5, -0.12),
    (P) =>
      P.hum(CLAIR.slice(0, 7), P.c.f * 1.2, 0.55, 0.56, 0.16)
        .rest(0.5)
        .inhale(0.4, 0.5, 0.5),
  ],
  gasp: [
    (P) => P.inhale(0.42, 1, 0.9).rest(0.12).exhale(0.5, 0.35, 0.2, 'x', 0.8),
    (P) => P.jerks(2, 0.9, 0.7).inhale(0.5, 0.9, 0.5),
  ],
  howl: [
    (P) => P.roar(2.1, P.c.f, P.c.f * 2.5),
    (P) =>
      P.inhale(0.25, 0.8, 0.4)
        .roar(1.7, P.c.f * 1.1, P.c.f * 3)
        .tears(P.c.f * 1.5, 0.7, 0.7),
  ],
  whimper: [
    (P) =>
      P.whine(0.6, P.c.f * 2.6, P.c.f * 2.1)
        .rest(0.1)
        .whine(0.9, P.c.f * 2.9, P.c.f * 1.8),
    (P) => P.jerks(3, 0.35).whine(1, P.c.f * 2.4, P.c.f * 2),
  ],
  // Two notes going down, the way every mother calls a child in for the night.
  call: [
    (P) =>
      P.syl(0.55, P.c.f * 1.9, 0.85, 'u', 'h')
        .syl(0.95, P.c.f * 1.6, 0.8, 'o', 'w', P.c.f * 1.52)
        .exhale(0.5, 0.2),
    (P) =>
      P.syl(0.5, P.c.f * 1.9, 0.9, 'a', '')
        .syl(1.2, P.c.f * 1.6, 0.85, 'a', 'w', P.c.f * 1.9)
        .rest(0.4)
        .whine(0.7, P.c.f * 2, P.c.f * 1.6),
  ],
  breath: [
    (P) =>
      P.inhale(P.R.r(1, 1.4), 0.5)
        .rest(P.R.r(0.1, 0.35))
        .exhale(P.R.r(1.3, 1.9), 0.42, P.R.yes(0.4) ? 0.25 : 0),
    (P) => P.inhale(0.8, 0.55).exhale(1.5, 0.45, 0.35, 'o', 0.5),
    (P) => P.jerks(2, 0.4, 0).inhale(0.7, 0.5).rest(0.4).exhale(1.6, 0.4, 0.15),
  ],
  pant: [
    (P) => P.inhale(0.34, 0.85, 0.15).exhale(0.42, 0.8, 0.8, 'a'),
    (P) => P.inhale(0.38, 0.9, 0.5).exhale(0.5, 0.9, 0.5, 'o', 0.7),
    (P) => P.inhale(0.3, 0.8, 0).ha(0.4, P.c.f * 1.1, 0.8),
    (P) =>
      P.inhale(0.36, 0.9, 0.3)
        .ha(0.2, P.c.f * 1.2, 0.7)
        .exhale(0.36, 0.7, 0.4, 'e', 0.8),
  ],
};

// What only one of them does.
const MINE = {
  jaw: {
    // He wants to ask you something. He cannot close his mouth around it.
    mumble: [
      (P) => {
        const w = [
          ['h', 'a', 1, 0],
          ['', 'o', 1.1, -1],
          ['', 'a', 1.2, 1],
        ];
        P.speak(w, P.c.f, 0.8, 7, 2.9)
          .rest(0.5)
          .speak(w, P.c.f * 1.06, 0.9, 9, 2.6)
          .rest(0.35)
          .whine(0.8, P.c.f * 2, P.c.f * 1.6);
      },
      (P) => {
        const w = [
          ['h', 'a', 1, 0],
          ['', 'o', 1.1, -1],
          ['', 'a', 1.2, 1],
        ];
        P.speak(w.slice(0, 2), P.c.f, 0.8, 5, 2.8)
          .rest(0.25)
          .speak(w.slice(0, 2), P.c.f * 1.1, 0.85, 6, 3)
          .rest(0.2)
          .tears(P.c.f * 1.2, 0.8, 0.8)
          .jerks(2, 0.5);
      },
      (P) =>
        P.exhale(0.9, 0.5, 0.7, 'a')
          .rest(0.3)
          .syl(0.9, P.c.f * 0.95, 0.7, 'a', 'h', P.c.f * 1.6)
          .rest(0.5)
          .inhale(0.5, 0.6, 0.3),
    ],
  },
  clock: {
    // A polite chuckle with the mouth shut, as if you were late for dinner. Then one beat fails.
    laugh: [
      (P) => {
        for (let i = 0; i < 4; i++) P.syl(0.25, lf(P) * (1.1 - i * 0.05), 0.7, 'm', 'h');
        P.rest(0.4).bout(3, lf(P), 0.8, 'o', 4, { lift: 0.15 }).exhale(0.6, 0.25);
      },
      (P) => {
        for (let i = 0; i < 3; i++) P.syl(0.26, lf(P) * 1.05, 0.7, 'm', 'h');
        P.bout(5, lf(P), 1, 'a', 4)
          .tears(P.c.f * 1.1, 0.8, 0.8)
          .rest(0.3)
          .syl(0.3, lf(P), 0.5, 'm', 'h');
      },
      SAY.laugh[2],
    ],
    // He counts under his breath, one beat of the clock each. He never dares to say five.
    mumble: [0, 1, 2].map((j) => (P) => {
      const w = [
        ['w', 'a', 1, 0],
        ['m', 'u', 1, 1],
        ['b', 'a', 1, 2],
        ['g', 'o', 1, 3],
      ];
      for (const s of w) {
        P.syl(0.36, P.c.f * semi(s[3]) * 0.92, 0.6 + 0.08 * s[3], s[1], s[0]);
        P.rest(0.2);
      }
      if (j) P.rest(0.4).inhale(0.4, 0.7, 0.5);
      else P.rest(0.6).syl(0.5, P.c.f, 0.5, 'm', 'm', P.c.f * 1.6);
    }),
  },
  pilgrim: {
    // Seven notes, a little flatter each time. k counts how often he has started again.
    hum: [0, 1].map(
      () => (P, k) =>
        P.hum(SEVEN, 92 * semi(-0.38 * Math.min(k, 22)), 0.7, 0.92, -0.05 - 0.004 * k)
          .rest(0.15)
          .inhale(0.9, 0.4),
    ),
  },
  veil: {
    // He smells for you. In twos and threes, through the cloth.
    sniff: [0, 1, 2].map((j) => (P) => {
      for (let i = 0; i < 2 + j; i++) {
        P.go(P.t, { lip: 0, nas: 1, fri: 0 }, 0.01);
        const t = P.t,
          d = P.R.r(0.1, 0.18);
        P.go(t, { asp: 1, tp: 0.6, th: 0.5 }, d * 0.6);
        P.go(t + d * 0.6, { asp: 0 }, d * 0.4);
        P.t += d + P.R.r(0.05, 0.14);
      }
      P.rest(0.35).exhale(0.9, 0.35);
    }),
    laugh: [
      (P) => {
        for (let i = 0; i < 5; i++) P.ha(0.27 * P.R.r(0.8, 1.3), lf(P), 0.35, 'x', { air: 1.6 });
        P.rest(0.5).inhale(0.5, 0.6, 0.4);
      },
      SAY.laugh[1],
      SAY.laugh[2],
    ],
  },
  miller: {
    // A mouth full of flour. Every laugh ends in a cough.
    laugh: [
      (P) => {
        P.bout(4, lf(P), 1, 'a', 4);
        for (let i = 0; i < 3; i++) P.ha(0.24, P.c.f * 1.5, 0.95, 'x', { air: 1.5 });
        P.inhale(0.6, 0.9, 0.2).bout(2, lf(P) * 0.9, 0.6, 'o', 3.4);
      },
      SAY.laugh[1],
      SAY.laugh[2],
    ],
  },
  weeper: {
    // One long cry with no holes in it, so that its end is an event.
    weep: [0, 1, 2, 3, 4].map((j) => (P) => {
      const f = P.c.f,
        W = (d, a, b, g, v, w) => P.wail(d, f * a, f * b, g, v, w, { trm: 0.85, nas: 0.42 });
      if (j === 0)
        (W(1.9, 1.9, 1.25, 0.9, 'a', 'o').jerks(3, 0.55, 0.5),
          W(1.5, 2.1, 1.3, 0.8, 'e', 'o').inhale(0.4, 0.6, 0.5),
          W(1.7, 1.7, 1.1, 0.7, 'o', 'u'));
      if (j === 1)
        (W(1.1, 1.6, 1.4, 0.6, 'x', 'o').jerks(2, 0.5, 0.6),
          W(2.3, 2.3, 1.2, 1, 'a', 'o')
            .jerks(4, 0.5, 0.5)
            .whine(0.8, f * 2.2, f * 1.8, 0.5),
          W(1.2, 1.8, 1.3, 0.6, 'o', 'u'));
      if (j === 2) {
        W(1.4, 1.8, 1.3, 0.7, 'a', 'o').inhale(0.35, 0.7, 0.7);
        for (let i = 0; i < 4; i++) W(P.R.r(0.42, 0.6), 1.9 - i * 0.1, 1.5 - i * 0.08, 0.7, 'a', 'o');
        P.jerks(3, 0.6, 0.5);
        W(1.8, 1.9, 1.1, 0.8, 'a', 'u');
      }
      // This time the crying almost sounds like laughing. It is not.
      if (j === 3) {
        W(1.3, 1.7, 1.4, 0.8, 'a', 'a');
        for (let i = 0; i < 5; i++) P.ha(P.R.r(0.2, 0.28), f * (1.7 - i * 0.07), 0.75, 'a', { trm: 0.8, air: 0.6 });
        P.inhale(0.4, 0.7, 0.8);
        W(2.1, 2.1, 1.2, 0.9, 'a', 'o').jerks(2, 0.5, 0.5);
        W(0.9, 1.5, 1.2, 0.5, 'o', 'u');
      }
      // It calls for its mother in the middle of it.
      if (j === 4) {
        W(1.2, 1.7, 1.3, 0.7, 'o', 'u')
          .jerks(2, 0.5, 0.5)
          .syl(0.4, f * 1.7, 0.8, 'a', 'm')
          .syl(0.8, f * 1.45, 0.8, 'a', 'm', f * 1.3);
        P.inhale(0.32, 0.6, 0.6);
        W(2, 2, 1.15, 0.9, 'a', 'o').jerks(3, 0.5, 0.5);
        W(1, 1.6, 1.2, 0.5, 'o', 'u');
      }
    }),
    breath: [(P) => P.jerks(2, 0.3, 0).rest(0.2).exhale(0.8, 0.2)],
  },
  still: {
    // Almost nothing. One breath through the nose, and it is amused.
    laugh: [0, 1].map(() => (P) => {
      P.inhale(0.7, 0.25);
      for (let i = 0; i < 2; i++) P.syl(0.3, lf(P) * (1.05 - i * 0.12), 0.45, 'm', 'h');
      P.exhale(1.1, 0.4, 0.25, 'm');
    }),
    mumble: [0, 1].map(() => (P) => {
      P.go(0, { drv: 0.7 }, 0.01);
      for (const s of P.word(5)) P.syl(0.22 * s[2], P.c.f, 0.06, s[1], 'h');
      P.exhale(0.8, 0.4);
    }),
  },
  laugher: {
    // You hear him from the far end of the hall. The silence is him, close.
    laugh: [
      (P) =>
        P.inhale(0.5, 0.6, 0.3)
          .bout(P.R.i(8, 11), lf(P), 1, 'a', 4.4, { lift: 0.4 })
          .inhale(0.45, 0.8, 0.9)
          .bout(P.R.i(5, 7), lf(P) * 0.92, 0.9, 'a', 4)
          .exhale(0.8, 0.4, 0.5),
      (P) =>
        P.bout(4, lf(P) * 0.95, 0.7, 'o', 3.2)
          .bout(7, lf(P) * 1.08, 1, 'a', 4.8)
          .tears(P.c.f * 1.2, 1, 1.1)
          .jerks(3, 0.6)
          .bout(3, lf(P), 0.8, 'a', 4),
      (P) =>
        P.bout(1, lf(P) * 1.15, 1, 'a', 3)
          .rest(1.1)
          .bout(1, lf(P) * 1.15, 1, 'a', 3)
          .rest(0.6)
          .bout(9, lf(P), 1, 'a', 4.6)
          .inhale(0.4, 0.8, 0.8),
    ],
    hum: [0, 1].map(
      () => (P) =>
        P.hum(
          [
            [7, 0.6],
            [8, 0.6],
            [7, 0.6],
            [5, 0.6],
            [3, 1.1],
            [0, 1.4],
          ],
          P.c.f * 0.9,
          0.8,
          0.5,
          0.1,
        ).bout(2, lf(P), 0.7),
    ),
  },
  crier: {
    // He sings the first half of the song and waits for his brother to sing the rest.
    hum: [
      (P) => P.hum(FRERE, P.c.f * 1.1, 0.6, 0.5, -0.08).jerks(2, 0.4),
      (P) =>
        P.hum(FRERE.slice(8), P.c.f * 1.1, 0.6, 0.6, -0.2)
          .rest(0.6)
          .jerks(2, 0.4)
          .whine(0.8, P.c.f * 2, P.c.f * 1.6),
    ],
  },
  source: {
    // He is sorry. He says so with what is left of a mouth.
    mumble: [0, 1, 2].map((j) => (P) => {
      P.exhale(0.6, 0.5, 0.6, 'o');
      for (let i = 0; i < 2 + (j & 1); i++)
        P.syl(0.6, P.c.f * 1.25, 0.8, 'o', 'h')
          .syl(1.1, P.c.f * 1.05, 0.7, 'u', 'm', P.c.f * 0.78)
          .rest(P.R.r(0.4, 0.8));
      P.inhale(0.8, 0.5, 0.2);
    }),
    cry: [0, 1].map(
      () => (P) =>
        P.inhale(0.9, 0.5, 0.2)
          .wail(2.8, P.c.f * 1.5, P.c.f * 0.7, 0.9, 'o', 'u', { brk: 0.3, trm: 0.5 })
          .exhale(1, 0.4, 0.4, 'u'),
    ),
  },
  foreman: {
    // Slow and pleased. Then he remembers something, and it takes him apart.
    laugh: [
      (P) =>
        P.inhale(0.7, 0.4)
          .bout(5, lf(P), 1, 'o', 3.1, { lift: 0.2 })
          .rest(0.5)
          .bout(4, lf(P) * 0.94, 0.9, 'a', 3)
          .tears(P.c.f * 1.3, 0.95, 1.2)
          .jerks(3, 0.5, 0.4)
          .wail(1.8, P.c.f * 2.1, P.c.f, 0.8),
      (P) =>
        P.bout(6, lf(P), 1, 'o', 3, { lift: 0.15 })
          .rest(0.7)
          .bout(2, lf(P) * 0.92, 0.7, 'o', 2.8)
          .exhale(1.2, 0.4, 0.5, 'o'),
      SAY.laugh[2],
    ],
    // Orders for a shift that ended long ago. Nobody answers, so he asks where they went.
    mumble: [0, 1, 2].map(() => (P) => {
      const w = own(P, 2);
      P.speak(w, P.c.f * 1.35, 1, 0, 3.4)
        .rest(0.55)
        .speak(w, P.c.f * 1.45, 1, 0, 3.4)
        .rest(0.9)
        .speak(w, P.c.f * 1.1, 0.55, 8, 2.8);
    }),
    hum: [0, 1].map(
      () => (P) =>
        P.hum(
          [
            [0, 1.5],
            [-2, 1],
            [0, 1],
            [3, 2],
            [2, 1],
            [0, 1],
            [-5, 3],
          ],
          P.c.f * 1.15,
          0.7,
          0.62,
          -0.15,
        ),
    ),
  },
};

// The sound it makes at the instant it finds you. n is true when it is close.
const FOUND = {
  jaw: (P, n) =>
    P.inhale(n ? 0.35 : 0.5, 1, 0.7)
      .rest(n ? 0.1 : 0.3)
      .syl(0.5, P.c.f, 0.9, 'a', 'h')
      .syl(0.9, P.c.f * 1.1, 1, 'a', '', P.c.f * 2.1)
      .jerks(2, 0.6),
  clock: (P, n) => {
    P.rest(0.25);
    for (let i = 0; i < (n ? 3 : 4); i++) P.syl(0.27, lf(P) * (1.1 - i * 0.06), 0.8, 'm', 'h');
    P.rest(0.3).syl(0.7, P.c.f, 0.7, 'a', 'w', P.c.f * 0.7);
  },
  pilgrim: (P) =>
    P.hum(
      [
        [0, 1],
        [2, 0.9],
      ],
      92,
      0.8,
      0.5,
      0,
    )
      .go(P.t - 0.1, { amp: 0.8, f0: 118, trm: 0.6 }, 0.2)
      .go(P.t + 0.2, { f0: 196, gro: 0.6, amp: 1, lip: 0.9, jaw: 1.2, drv: 2.4 }, 1.1)
      .go(P.t + 1.35, { amp: 0, asp: 0 }, 0.12),
  veil: (P, n) => {
    P.t += 0.02;
    for (let i = 0; i < 3; i++) {
      P.go(P.t, { lip: 0, nas: 1, asp: 1 }, 0.07);
      P.go(P.t + 0.07, { asp: 0 }, 0.05);
      P.t += 0.17;
    }
    P.inhale(n ? 0.5 : 0.8, 1, 0.8)
      .rest(0.2)
      .exhale(1, 0.9, 0.5, 'a', 0.6);
  },
  miller: (P) => {
    P.ha(0.22, P.c.f * 1.6, 1, 'x', { air: 1.6 }).ha(0.2, P.c.f * 1.5, 0.9, 'x', { air: 1.6 });
    P.inhale(0.45, 1, 0.3).bout(4, lf(P), 1, 'a', 4.4);
  },
  weeper: (P) =>
    P.rest(0.5)
      .syl(0.28, P.c.f * 1.9, 0.6, 'o', 'h', P.c.f * 2.3)
      .rest(0.55)
      .wail(1.5, P.c.f * 2.6, P.c.f * 1.8, 1, 'a', 'e', { trm: 0.4 }),
  still: (P) =>
    P.exhale(1, 0.75, 0.25, 'm')
      .rest(0.15)
      .syl(0.32, lf(P), 0.6, 'm', 'h')
      .syl(0.6, lf(P) * 0.85, 0.6, 'm', 'h'),
  laugher: (P) =>
    P.ha(0.42, lf(P) * 1.2, 1, 'a')
      .rest(1.2)
      .inhale(0.4, 0.9, 0.5),
  // He thinks you are his brother. He is so happy.
  crier: (P) =>
    P.inhale(0.4, 0.9, 0.9)
      .rest(0.15)
      .syl(0.45, P.c.f * 1.9, 1, 'e', 'h')
      .syl(0.9, P.c.f * 1.6, 1, 'e', 'w', P.c.f * 2.3)
      .bout(3, P.c.f, 0.7, 'a', 4.6, { trm: 0.6 }),
  source: (P) =>
    P.go(0.02, { gur: 0.75 }, 0.05)
      .exhale(0.6, 0.9, 0.8, 'o')
      .syl(1, P.c.f * 1.5, 1, 'o', '')
      .syl(1.4, P.c.f * 1.2, 0.9, 'u', 'm', P.c.f * 0.7),
  foreman: (P, n) =>
    P.syl(0.5, P.c.f * 1.3, 1, 'a', 'h', P.c.f * 0.9)
      .rest(n ? 0.2 : 0.45)
      .bout(4, lf(P), 1, 'o', 3, { lift: 0.1 }),
};
// Face to face. f = how high it goes, g = growl, v = the mouth, lead = the first instant.
const SCREAM = {
  jaw: { f: 3.3, g: 0.7, v: 'a' },
  clock: { f: 3.6, g: 0.55, v: 'e', bell: 1 },
  pilgrim: { f: 3.2, g: 0.8, v: 'o', clang: 1 },
  veil: { f: 4, g: 0.35, v: 'a' },
  miller: { f: 3, g: 0.8, v: 'a' },
  weeper: { f: 3.6, g: 0.3, v: 'a' },
  still: { f: 2.6, g: 0.9, v: 'x', hush: 0.32 },
  laugher: { f: 3.2, g: 0.6, v: 'a', laugh: 1 },
  crier: { f: 3.4, g: 0.4, v: 'e' },
  source: { f: 3, g: 0.95, v: 'o' },
  foreman: { f: 3.4, g: 0.85, v: 'a' },
};

/* ===================================================================== */
/* 5. foley                                                              */
/* ===================================================================== */
const buf = (sr, d) => new Float32Array(Math.ceil(sr * d));
const pole = (f, sr) => 1 - Math.exp((-TAU * Math.min(f, sr * 0.45)) / sr);

// A weight landing. The pitch falls as the energy leaves.
function thud(x, sr, t, f0, f1, a, d, atk = 0.004) {
  const b = Math.max(0, Math.floor(t * sr)),
    n = Math.min(x.length - b, Math.floor(d * 1.1 * sr)),
    k = (v) => Math.exp(-1 / (v * sr));
  const kf = k(d * 0.16),
    ke = k(d * 0.155),
    k1 = k(d * 0.09),
    k2 = k(d * 0.05),
    ka = k(atk),
    tail = Math.floor(d * 0.85 * sr);
  let ph = 0,
    ef = 1,
    e = 1,
    e1 = 0.62,
    e2 = 0.4,
    ea = 1;
  for (let i = 0; i < n; i++) {
    ph += (TAU * (f1 + (f0 - f1) * ef)) / sr;
    ef *= kf;
    e *= ke;
    ea *= ka;
    // the low part dies fast, and a knock above it carries the hit on small speakers
    let v = 0.72 * Math.sin(ph);
    if (e1 > 1e-3) {
      e1 *= k1;
      e2 *= k2;
      v += e1 * Math.sin(2.37 * ph);
      if (e2 > 1e-3) v += e2 * Math.sin(4.1 * ph + 0.5);
    }
    v *= 1.6;
    v = (v * (27 + v * v)) / (27 + 9 * v * v);
    x[b + i] += a * v * (1 - ea) * e * (i > tail ? 1 - (i - tail) / (n - tail) : 1);
  }
}
// Air, cloth, dust. Noise between two frequencies. o.sus holds it, else it decays.
function hiss(x, sr, R, t, d, a, f1, f2, o = {}) {
  const b = Math.floor(t * sr),
    n = Math.min(x.length - b, Math.floor(d * sr)),
    at = o.atk ?? 0.002,
    g1 = o.f1b || f1,
    g2 = o.f2b || f2;
  let h1 = 0,
    h2 = 0,
    l1 = 0,
    l2 = 0,
    c1 = 0,
    c2 = 0;
  for (let i = 0; i < n; i++) {
    const s = i / sr,
      u = s / d;
    if ((i & 63) === 0) {
      c1 = pole(lerp(f1, g1, u), sr);
      c2 = pole(lerp(f2, g2, u), sr);
    }
    const w = R() * 2 - 1;
    h1 += c1 * (w - h1);
    const y = w - h1;
    h2 += c1 * (y - h2);
    l1 += c2 * (y - h2 - l1);
    l2 += c2 * (l1 - l2);
    const e = o.sus ? sst(0, at, s) * sst(d, d - (o.rel ?? d * 0.4), s) : Math.min(1, s / at) * Math.exp(-6.2 * u);
    if (b + i >= 0) x[b + i] += a * 2.3 * l2 * e;
  }
}
// Noise with a pitch: a whistle, a scrape, a squeak of rubber.
function band(x, sr, R, t, d, a, f, q, o = {}) {
  const b = Math.floor(t * sr),
    n = Math.min(x.length - b, Math.floor(d * sr)),
    at = o.atk ?? 0.002,
    fb = o.f2 || f,
    k = 1 / q;
  let s1 = 0,
    s2 = 0,
    g = 0,
    a1 = 0,
    a2 = 0;
  for (let i = 0; i < n; i++) {
    const s = i / sr,
      u = s / d;
    if ((i & 63) === 0) {
      g = Math.tan(PI * Math.min(0.45, lerp(f, fb, u) / sr));
      a1 = 1 / (1 + g * (g + k));
      a2 = g * a1;
    }
    const v3 = R() * 2 - 1 - s2,
      v1 = a1 * s1 + a2 * v3,
      v2 = s2 + a2 * s1 + g * a2 * v3;
    s1 = 2 * v1 - s1;
    s2 = 2 * v2 - s2;
    const e = o.sus ? sst(0, at, s) * sst(d, d - (o.rel ?? d * 0.4), s) : Math.min(1, s / at) * Math.exp(-6.2 * u);
    if (b + i >= 0) x[b + i] += a * v1 * k * e * Math.sqrt(q) * 1.6;
  }
}
// Struck things ring. m = [frequency, level, seconds to fade by 60 dB].
function modes(x, sr, R, t, a, m, loose = 0.015) {
  const b = Math.floor(t * sr);
  for (const [f0, g, d] of m) {
    const f = f0 * (1 + loose * R.g());
    if (f > sr * 0.45) continue;
    const n = Math.min(x.length - b, Math.floor(d * sr)),
      r = Math.exp(-6.9 / (d * sr)),
      w = (TAU * f) / sr,
      c = 2 * r * Math.cos(w),
      rr = r * r;
    let y1 = 0,
      y2 = -Math.sin(w) * a * g * R.r(0.7, 1.1);
    for (let i = 0; i < n; i++) {
      const y = c * y1 - rr * y2;
      y2 = y1;
      y1 = y;
      if (b + i >= 0) x[b + i] += y;
    }
  }
}
// Small hard things: gravel, flour, glass dust, rust.
function grit(x, sr, R, t, d, rate, a, f1, f2, o = {}) {
  let s = t;
  const e = t + d;
  while ((s += -Math.log(1 - R() * 0.999) / rate) < e) {
    const u = (s - t) / d,
      g = a * Math.pow(R(), 2.5) * (o.sus ? 1 : Math.exp(-3 * u)) * (o.env ? o.env(u) : 1);
    const f = f1 * Math.pow(f2 / f1, R()),
      n = Math.floor(sr * R.r(0.0008, o.len || 0.004)),
      b = Math.floor(s * sr),
      w = (TAU * f) / sr;
    for (let i = 0; i < n && b + i < x.length; i++)
      if (b + i >= 0) x[b + i] += g * Math.sin(w * i) * Math.exp((-5 * i) / n);
  }
}
// One bubble. Its pitch rises as it closes. Wet things are made of these.
function bub(x, sr, t, f, a, d, rise = 0.6) {
  const b = Math.floor(t * sr),
    n = Math.min(x.length - b, Math.floor(d * sr));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    ph += (TAU * f * (1 + rise * u)) / sr;
    if (b + i >= 0) x[b + i] += a * Math.sin(ph) * Math.exp(-5 * u) * Math.min(1, i / 24) * (1 - u);
  }
}
const wetness = (x, sr, R, t, d, n, a, f1 = 300, f2 = 1600) => {
  for (let i = 0; i < n; i++)
    bub(x, sr, t + R() * d, f1 * Math.pow(f2 / f1, R()), a * R.r(0.3, 1), R.r(0.012, 0.05), R.r(0.1, 0.7));
};
// Stick and slip: rust on rust. This drives hinges, groans and bowed steel.
function slip(ex, sr, R, t, d, r1, r2, a, o = {}) {
  let s = t;
  const e = t + d;
  while (s < e) {
    const u = (s - t) / d,
      rt = r1 * Math.pow(r2 / r1, u),
      g = a * (o.env ? o.env(u) : Math.sin(PI * u)) * R.r(0.5, 1),
      b = Math.floor(s * sr),
      n = Math.floor(sr * 0.0007);
    for (let i = 0; i < n && b + i < ex.length; i++) ex[b + i] += g * (1 - i / n) * (0.6 + 0.8 * R());
    s += (1 / rt) * (1 + (o.jit ?? 0.35) * R.g());
  }
}
// Let an excitation ring through a body. Same mode list as above.
function body(x, ex, sr, m) {
  for (const [f, g, d] of m) {
    const r = Math.exp(-6.9 / (d * sr)),
      w = (TAU * f) / sr,
      c = 2 * r * Math.cos(w),
      rr = r * r,
      k = g * Math.sin(w) * 2.2;
    let y1 = 0,
      y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const y = ex[i] * k + c * y1 - rr * y2;
      y2 = y1;
      y1 = y;
      x[i] += y;
    }
  }
}
const steel = (f, n, d, R, br = 0.8) => {
  const m = [];
  for (let i = 0; i < n; i++)
    m.push([f * Math.pow(i + 1, 1.32) * R.r(0.93, 1.08), Math.pow(br, i), d * Math.pow(0.86, i) * R.r(0.7, 1.2)]);
  return m;
};

/* Last step for every one-shot: rumble and DC out, a little presence so that small
 * speakers still carry the voice, even loudness, a soft ceiling, clean ends. */
function finish(x, sr, o = {}) {
  const hp = 1 - pole(o.hp ?? 32, sr),
    lc = pole(700, sr),
    pr = o.pres ?? 0,
    n = x.length;
  let px = 0,
    h = 0,
    l = 0;
  for (let i = 0; i < n; i++) {
    const v = x[i] === x[i] ? x[i] : 0;
    h = hp * (h + v - px);
    px = v;
    l += lc * (h - l);
    x[i] = h + pr * (h - l);
  }
  let end = n;
  const B = Math.floor(sr * 0.02),
    e = [];
  let mx = 1e-9;
  for (let i = 0; i < n; i += B) {
    let s = 0;
    const q = Math.min(n, i + B);
    for (let j = i; j < q; j++) s += x[j] * x[j];
    e.push(s / (q - i));
    if (s / (q - i) > mx) mx = s / (q - i);
  }
  let k = e.length;
  while (k > 1 && e[k - 1] < mx * 2e-6) k--;
  end = Math.min(n, (k + 1) * B);
  const y = end < n ? x.slice(0, end) : x;
  let g = 1;
  if (o.rms) {
    let s = 0,
      c = 0;
    for (const v of e)
      if (v > mx * 0.004) {
        s += v;
        c++;
      }
    g = o.rms / Math.sqrt(s / Math.max(1, c));
  } else {
    let p = 1e-9;
    for (let i = 0; i < end; i++) p = Math.max(p, Math.abs(y[i]));
    g = (o.peak ?? 0.9) / p;
  }
  const cl = o.ceil ?? 0.92,
    fi = Math.floor(sr * (o.fi ?? 0.002)),
    fo = Math.floor(sr * (o.fo ?? 0.025));
  for (let i = 0; i < end; i++) {
    let v = y[i] * g;
    const m = Math.abs(v);
    if (m > cl * 0.6) v = Math.sign(v) * (cl * 0.6 + cl * 0.4 * Math.tanh((m - cl * 0.6) / (cl * 0.4)));
    y[i] = v * (i < fi ? i / fi : 1) * (end - 1 - i < fo ? (end - 1 - i) / fo : 1);
  }
  return y;
}

// What the throat is made of: spit, flour, or burned skin.
function flesh(x, sr, R, c) {
  const n = x.length,
    w = Math.floor(sr * 0.01),
    sc = 0.35;
  let e = 0,
    was = 0;
  for (let i = 0; i + w < n; i += w) {
    let s = 0;
    for (let j = 0; j < w; j++) s = Math.max(s, Math.abs(x[i + j]));
    e += 0.4 * (s - e);
    if (c.wet && e > 0.03 && (was <= 0.03 || R.yes(0.035 * c.wet)))
      wetness(x, sr, R, i / sr, 0.05, R.i(1, 3), 0.07 * c.wet * Math.min(1, e * 4), 500, 2300);
    if (c.burn && R.yes(0.35)) grit(x, sr, R, i / sr, 0.01, 200, 0.16 * (0.25 + e), 900, 6500, { sus: 1, len: 0.003 });
    was = e;
  }
  if (c.grain) {
    // his voice is poured, not spoken
    let g = 0,
      tg = 1,
      h = 0,
      a = 0;
    const ca = pole(30, sr);
    for (let i = 0; i < n; i++) {
      if ((i & 255) === 0) tg = R.yes(0.25) ? R.r(0.15, 0.5) : 1;
      g += 0.02 * (tg - g);
      a += ca * (Math.abs(x[i]) - a);
      const v = R() * 2 - 1;
      h += 0.35 * (v - h);
      x[i] = x[i] * g + (v - h) * a * sc * (R() < 0.3 ? 1.6 : 0.3);
    }
  }
}

/* ---- feet ---- */
/* Each step is weight first, then skin, leather or iron, then what it leaves behind. */
const STEP = {
  // Bare and wet. The heel slaps, the sole peels off the floor. The bad leg is dragged.
  jaw(x, sr, R, bad) {
    if (bad) {
      hiss(x, sr, R, 0, 0.42, 0.55, 180, 1500, { sus: 1, atk: 0.12, f2b: 700 });
      wetness(x, sr, R, 0.05, 0.36, 16, 0.12);
      thud(x, sr, 0.4, 66, 38, 0.5, 0.2);
      hiss(x, sr, R, 0.4, 0.1, 0.5, 150, 1200);
      return;
    }
    thud(x, sr, 0, 88, 34, 0.9, 0.3);
    hiss(x, sr, R, 0, 0.09, 1.3, 300, 2600);
    hiss(x, sr, R, 0.05, 0.07, 0.6, 500, 3200);
    wetness(x, sr, R, 0.02, 0.1, 7, 0.22);
    wetness(x, sr, R, 0.24, 0.13, 6, 0.12, 700, 2200); // the peel
  },
  // Leather soles, well kept. Heel, then toe, perfectly even.
  clock(x, sr, R, bad) {
    const g = bad ? 0.7 : 1;
    thud(x, sr, 0, 120, 44, 0.75 * g, 0.24);
    modes(x, sr, R, 0, 0.5 * g, [
      [640, 1, 0.05],
      [1180, 0.8, 0.04],
      [2250, 0.5, 0.025],
    ]);
    hiss(x, sr, R, 0, 0.03, 0.7 * g, 800, 6000);
    hiss(x, sr, R, 0.1, 0.05, 0.4 * g, 300, 2500);
    modes(x, sr, R, 0.1, 0.22 * g, [
      [480, 1, 0.05],
      [900, 0.6, 0.03],
    ]);
    const ex = buf(sr, 0.7);
    slip(ex, sr, R, 0.14, 0.22, 60, 130, 0.35);
    body(x, ex, sr, [
      [720, 0.05, 0.03],
      [1500, 0.05, 0.02],
    ]); // the shoe creaks
  },
  // Weight hung on iron. Straps and rust.
  pilgrim(x, sr, R, bad) {
    thud(x, sr, 0, 74, 30, bad ? 0.7 : 1, 0.36);
    hiss(x, sr, R, 0, 0.12, 0.9, 120, 1100);
    modes(x, sr, R, 0.02, 0.12, steel(410, 5, 0.35, R));
    grit(x, sr, R, 0.05, 0.25, 120, 0.25, 700, 5000);
    if (bad) {
      const ex = buf(sr, 1);
      slip(ex, sr, R, 0.05, 0.5, 38, 90, 0.5);
      body(x, ex, sr, [
        [520, 0.06, 0.1],
        [940, 0.05, 0.08],
        [1710, 0.03, 0.05],
      ]);
    }
  },
  // He puts the toes down first, and waits, and then the rest. Cloth follows.
  veil(x, sr, R, bad) {
    hiss(x, sr, R, 0, 0.1, 0.22, 400, 2400, { sus: 1, atk: 0.04 });
    thud(x, sr, 0.12, 70, 36, 0.75, 0.3);
    hiss(x, sr, R, 0.12, 0.1, 0.55, 120, 900);
    hiss(x, sr, R, 0.16, bad ? 0.55 : 0.36, 0.3, 700, 4200, { sus: 1, atk: 0.12, f2b: 1800 });
  },
  // A foot that holds together only just. It sheds.
  miller(x, sr, R, bad) {
    thud(x, sr, 0, 80, 34, 0.7, 0.26);
    grit(x, sr, R, 0, 0.16, 1600, 0.6, 1500, 8000);
    hiss(x, sr, R, 0, 0.16, 0.7, 700, 5000);
    grit(x, sr, R, 0.12, bad ? 0.8 : 0.5, 420, 0.32, 2200, 9000);
    hiss(x, sr, R, 0.1, bad ? 0.8 : 0.5, 0.2, 2500, 9000, { atk: 0.05 });
  },
  // Bare feet that do not want to go. Two soft contacts, like a child on a cold floor.
  weeper(x, sr, R, bad) {
    thud(x, sr, 0, 76, 40, 0.55, 0.24);
    hiss(x, sr, R, 0, 0.07, 0.6, 250, 1900);
    thud(x, sr, 0.13, 70, 38, 0.4, 0.2);
    hiss(x, sr, R, 0.13, 0.06, 0.4, 250, 1700);
    wetness(x, sr, R, 0.02, 0.2, 6, 0.16, 400, 1500);
    if (bad) hiss(x, sr, R, 0.2, 0.3, 0.25, 200, 1300, { sus: 1, atk: 0.1 });
  },
  // Not a step. A heavy object moved by someone who hoped you would not hear.
  still(x, sr, R, bad) {
    const ex = buf(sr, 1);
    slip(ex, sr, R, 0, 0.3, 70, 160, 0.7);
    body(x, ex, sr, [
      [190, 0.1, 0.06],
      [430, 0.08, 0.05],
      [1130, 0.05, 0.03],
    ]);
    hiss(x, sr, R, 0, 0.3, 0.5, 200, 1700, { sus: 1, atk: 0.05 });
    thud(x, sr, 0.28, 62, 32, bad ? 0.5 : 0.85, 0.32);
    grit(x, sr, R, 0.28, 0.2, 160, 0.3, 900, 5000);
  },
  // Big loose shoes. He nearly skips.
  laugher(x, sr, R, bad) {
    thud(x, sr, 0, 96, 38, 0.9, 0.24);
    hiss(x, sr, R, 0, 0.06, 1.2, 350, 3800);
    hiss(x, sr, R, 0.07, 0.05, 0.9, 500, 4500);
    modes(x, sr, R, 0.07, 0.25, [
      [330, 1, 0.07],
      [610, 0.7, 0.05],
    ]);
    if (bad) {
      hiss(x, sr, R, 0.16, 0.08, 0.6, 400, 3000);
      thud(x, sr, 0.16, 90, 44, 0.4, 0.16);
    }
  },
  // He shuffles. The feet never leave the ground.
  crier(x, sr, R, bad) {
    hiss(x, sr, R, 0, bad ? 0.6 : 0.4, 0.55, 250, 2100, { sus: 1, atk: 0.1, f2b: 900 });
    grit(x, sr, R, 0.03, 0.34, 220, 0.3, 700, 4500, { sus: 1 });
    thud(x, sr, 0.34, 64, 36, 0.7, 0.28);
    hiss(x, sr, R, 0.34, 0.08, 0.4, 150, 1100);
  },
  // Under water, slow, and the water boils where he stood.
  source(x, sr, R) {
    thud(x, sr, 0, 58, 26, 1, 0.5, 0.012);
    hiss(x, sr, R, 0, 0.5, 0.7, 150, 1500, { sus: 1, atk: 0.09, f2b: 500 });
    wetness(x, sr, R, 0.05, 0.55, 34, 0.2, 160, 900);
    hiss(x, sr, R, 0.3, 0.7, 0.16, 3500, 10000, { sus: 1, atk: 0.1 });
    grit(x, sr, R, 0.25, 0.8, 90, 0.35, 1200, 7000);
  },
  // Your own step, but four metres tall. Steel toe, then the keys.
  foreman(x, sr, R, bad) {
    thud(x, sr, 0, 72, 27, 1, 0.46);
    thud(x, sr, 0.004, 150, 60, 0.4, 0.12);
    hiss(x, sr, R, 0, 0.11, 1.1, 130, 1900);
    thud(x, sr, 0.17, 80, 34, 0.55, 0.3);
    hiss(x, sr, R, 0.17, 0.09, 0.6, 200, 2100);
    grit(x, sr, R, 0.02, 0.34, 170, 0.4, 700, 5200);
    const n = bad ? 3 : R.i(1, 2);
    for (let i = 0; i < n; i++)
      modes(x, sr, R, 0.2 + R() * 0.22, 0.07, [
        [3100 * R.r(0.8, 1.2), 1, 0.22],
        [4700 * R.r(0.9, 1.1), 0.8, 0.18],
        [6900, 0.5, 0.12],
      ]);
  },
};
// The stick that carries it.
const CANE = {
  clock(x, sr, R) {
    thud(x, sr, 0, 310, 180, 0.5, 0.07);
    modes(x, sr, R, 0, 0.9, [
      [1130, 1, 0.06],
      [1790, 0.7, 0.045],
      [3320, 0.5, 0.05],
      [5200, 0.3, 0.04],
    ]);
    hiss(x, sr, R, 0, 0.012, 0.8, 1500, 9000);
  },
  // Two iron crutches on concrete. They ring after he has moved on.
  pilgrim(x, sr, R) {
    thud(x, sr, 0, 160, 66, 0.7, 0.13);
    modes(x, sr, R, 0, 0.6, [
      [523, 0.5, 0.5],
      [1613, 1, 0.42],
      [2275, 0.5, 0.3],
      [3427, 0.7, 0.5],
      [5130, 0.4, 0.3],
      [7010, 0.2, 0.2],
    ]);
    hiss(x, sr, R, 0, 0.02, 0.8, 1200, 8000);
    if (R.yes(0.5)) band(x, sr, R, 0.05, 0.18, 0.25, 2600, 9, { sus: 1, atk: 0.03, f2: 2900 });
  },
};
// A joint that should not turn that far.
function bone(x, sr, R, t = 0, n = 4) {
  for (let i = 0; i < n; i++) {
    const a = R.r(0.4, 1);
    modes(x, sr, R, t, a * 0.8, [
      [R.r(900, 1500), 1, 0.018],
      [R.r(1900, 2900), 0.8, 0.012],
      [R.r(280, 420), 0.7, 0.03],
    ]);
    hiss(x, sr, R, t, 0.008, a, 1200, 8000);
    t += R.r(0.016, 0.085);
  }
  wetness(x, sr, R, t * 0.3, 0.1, 3, 0.15, 400, 900);
}

/* Your own feet. You are alone up here, and every step says where you are. */
const PSTEP = {
  concrete(x, sr, R) {
    grit(x, sr, R, 0.005, 0.16, 330, 0.4, 900, 7000);
    if (R.yes(0.35)) grit(x, sr, R, 0.12, 0.3, 26, 0.5, 1800, 5200, { len: 0.012 });
  },
  // Grating. It rings longer than you would like.
  metal(x, sr, R) {
    modes(
      x,
      sr,
      R,
      0,
      0.32,
      [
        [212, 1, 0.5],
        [347, 0.8, 0.6],
        [589, 0.7, 0.55],
        [913, 0.5, 0.4],
        [1490, 0.35, 0.3],
        [2380, 0.2, 0.2],
      ],
      0.03,
    );
    modes(
      x,
      sr,
      R,
      R.r(0.05, 0.09),
      0.14,
      [
        [430, 1, 0.3],
        [1120, 0.7, 0.2],
      ],
      0.05,
    );
  },
  water(x, sr, R) {
    hiss(x, sr, R, 0, 0.3, 0.8, 350, 3600, { atk: 0.02, f2b: 1300 });
    wetness(x, sr, R, 0.02, 0.32, 16, 0.24, 380, 1700);
    for (let i = 0; i < 3; i++) bub(x, sr, R.r(0.35, 0.6), R.r(900, 1900), 0.1, 0.03, 1.2);
  },
  grain(x, sr, R) {
    grit(x, sr, R, 0, 0.2, 2200, 0.55, 1700, 8000);
    hiss(x, sr, R, 0, 0.18, 0.55, 900, 6000);
    grit(x, sr, R, 0.2, 0.32, 240, 0.25, 2500, 8000);
  },
  wood(x, sr, R) {
    modes(
      x,
      sr,
      R,
      0,
      0.6,
      [
        [138, 1, 0.13],
        [262, 0.8, 0.1],
        [417, 0.5, 0.07],
      ],
      0.05,
    );
    if (R.yes(0.6)) {
      const ex = buf(sr, 0.7);
      slip(ex, sr, R, 0.09, 0.32, 35, 80, 0.5);
      body(x, ex, sr, [
        [560, 0.05, 0.06],
        [980, 0.05, 0.04],
        [1660, 0.03, 0.03],
      ]);
    }
  },
};
function pstep(surf, left, R, sr) {
  const x = buf(sr, 0.75),
    g = left ? 1 : 0.94;
  thud(x, sr, 0, left ? 112 : 104, 47, 0.62 * g, 0.13);
  hiss(x, sr, R, 0, 0.05, 0.85 * g, 160, surf === 'grain' ? 900 : 1700); // heel
  const t = R.r(0.055, 0.085);
  hiss(x, sr, R, t, 0.05, 0.42 * g, 260, 2300);
  thud(x, sr, t, 92, 50, 0.24, 0.09); // sole
  hiss(x, sr, R, R.r(0.08, 0.13), 0.16, 0.05, 1800, 7000, { sus: 1, atk: 0.06 }); // jacket and straps
  (PSTEP[surf] || PSTEP.concrete)(x, sr, R);
  return finish(x, sr, { rms: 0.13, ceil: 0.85 });
}
// Whatever is under a giant's foot, on top of the foot itself.
const UNDER = {
  metal(x, sr, R) {
    modes(x, sr, R, 0, 0.5, steel(84, 9, 1.5, R, 0.86));
    modes(x, sr, R, R.r(0.05, 0.1), 0.2, steel(230, 6, 0.6, R));
  },
  water(x, sr, R) {
    hiss(x, sr, R, 0, 0.75, 1, 180, 2600, { atk: 0.05, f2b: 700 });
    wetness(x, sr, R, 0.05, 0.7, 40, 0.26, 200, 1200);
    for (let i = 0; i < 9; i++) bub(x, sr, R.r(0.4, 1.1), R.r(600, 1800), 0.12, 0.04, 1);
  },
  grain(x, sr, R) {
    grit(x, sr, R, 0, 0.3, 2600, 0.6, 1400, 7500);
    hiss(x, sr, R, 0, 0.3, 0.7, 600, 5200);
    grit(x, sr, R, 0.25, 0.7, 260, 0.3, 2500, 8500);
  },
  wood(x, sr, R) {
    modes(x, sr, R, 0, 0.7, [
      [72, 1, 0.24],
      [128, 0.8, 0.18],
      [215, 0.5, 0.12],
    ]);
    const ex = buf(sr, 1.3);
    slip(ex, sr, R, 0.1, 0.6, 24, 60, 0.7);
    body(x, ex, sr, [
      [310, 0.07, 0.09],
      [640, 0.05, 0.06],
      [1100, 0.03, 0.04],
    ]);
  },
};

/* ---- things you touch ---- */
const DOOR = {
  // A steel lattice gate. It rattles all the way and then the whole frame answers.
  gate(x, sr, R) {
    const ex = buf(sr, 2.4);
    slip(ex, sr, R, 0.05, 1.1, 26, 70, 0.8, { env: () => 0.8 });
    body(x, ex, sr, steel(180, 6, 0.3, R));
    for (let i = 0; i < 9; i++) modes(x, sr, R, 0.1 + i * 0.115 + R() * 0.03, 0.12, steel(620, 4, 0.18, R));
    thud(x, sr, 1.25, 105, 42, 0.9, 0.4);
    modes(x, sr, R, 1.25, 0.5, steel(96, 8, 1, R));
  },
  // Thin sheet steel. The hinge is louder than you hoped. The latch is worse.
  locker(x, sr, R) {
    const ex = buf(sr, 1.3);
    slip(ex, sr, R, 0.03, 0.5, 55, 160, 0.8);
    body(x, ex, sr, [
      [610, 0.06, 0.09],
      [1190, 0.05, 0.07],
      [2060, 0.04, 0.05],
    ]);
    thud(x, sr, 0.6, 170, 80, 0.55, 0.16);
    modes(x, sr, R, 0.6, 0.35, [
      [143, 1, 0.35],
      [231, 0.9, 0.3],
      [388, 0.6, 0.22],
      [702, 0.4, 0.15],
    ]);
    modes(x, sr, R, 0.68, 0.3, [
      [2300, 1, 0.04],
      [3700, 0.7, 0.03],
    ]);
  },
  // A knife switch. Something far below wakes up.
  lever(x, sr, R) {
    modes(x, sr, R, 0, 0.3, [
      [900, 1, 0.05],
      [1720, 0.6, 0.04],
    ]);
    band(x, sr, R, 0.03, 0.24, 0.3, 480, 5, { sus: 1, atk: 0.05, f2: 700 });
    thud(x, sr, 0.28, 130, 48, 1, 0.32);
    modes(x, sr, R, 0.28, 0.6, steel(210, 7, 0.5, R));
    hiss(x, sr, R, 0.28, 0.03, 0.9, 800, 8000);
    for (let i = 0; i < 5; i++) grit(x, sr, R, 0.34 + i * 0.03, 0.02, 700, 0.35, 2500, 9000);
  },
  // A wheel nobody has turned in thirty years.
  valve(x, sr, R) {
    const ex = buf(sr, 1.6);
    slip(ex, sr, R, 0, 1.05, 85, 190, 0.7, { env: (u) => 0.4 + 0.6 * Math.abs(Math.sin(u * 7)) });
    body(x, ex, sr, [
      [470, 0.05, 0.12],
      [1010, 0.06, 0.1],
      [1575, 0.05, 0.08],
      [2620, 0.03, 0.05],
    ]);
    hiss(x, sr, R, 0, 1.05, 0.16, 700, 5000, { sus: 1, atk: 0.1 });
    thud(x, sr, 1.02, 140, 70, 0.4, 0.14);
  },
  // The fuse bites. The board hums, and so does something else.
  fuse(x, sr, R) {
    modes(x, sr, R, 0, 0.5, [
      [1340, 1, 0.05],
      [2710, 0.7, 0.04],
    ]);
    thud(x, sr, 0.02, 210, 100, 0.5, 0.08);
    grit(x, sr, R, 0.03, 0.18, 900, 0.7, 1800, 11000);
    const n = Math.floor(sr * 1.3);
    let p = 0;
    for (let i = 0; i < n; i++) {
      const s = i / sr;
      p += 120 / sr;
      p -= Math.floor(p);
      const e = sst(0.04, 0.3, s) * sst(1.3, 0.5, s) * 0.16;
      x[i + Math.floor(sr * 0.05)] +=
        e * (Math.sin(TAU * p) + 0.5 * Math.sin(TAU * p * 2) + 0.35 * Math.sin(TAU * p * 5));
    }
  },
  chain(x, sr, R) {
    let t = 0;
    while (t < 1.25) {
      modes(x, sr, R, t, R.r(0.15, 0.6), [
        [R.r(1700, 2500), 1, 0.07],
        [R.r(2900, 4300), 0.8, 0.06],
        [R.r(5200, 7600), 0.4, 0.04],
      ]);
      t += R.r(0.018, 0.07);
    }
    thud(x, sr, 1.28, 150, 60, 0.6, 0.2);
    modes(x, sr, R, 1.28, 0.3, steel(330, 5, 0.3, R));
  },
  // One turn. Pawl on ratchet, and the load groans.
  crank(x, sr, R) {
    for (let i = 0; i < 6; i++) {
      modes(x, sr, R, i * 0.105 + R() * 0.02, R.r(0.35, 0.6), [
        [760, 1, 0.05],
        [1490, 0.8, 0.04],
        [2960, 0.5, 0.03],
      ]);
      thud(x, sr, i * 0.105, 160, 90, 0.2, 0.05);
    }
    const ex = buf(sr, 1.1);
    slip(ex, sr, R, 0, 0.7, 30, 48, 0.6);
    body(x, ex, sr, [
      [205, 0.07, 0.15],
      [390, 0.05, 0.12],
    ]);
  },
  // Four tonnes on rollers. Everything in the building hears it.
  *bigdoor(x, sr, R) {
    const n = Math.floor(sr * 3.1);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const s = i / sr,
        e = sst(0, 0.5, s) * sst(3.1, 2.8, s);
      l += 0.012 * (R() * 2 - 1 - l);
      x[i] += l * 5 * e * (0.7 + 0.3 * Math.sin(TAU * 7.3 * s));
      if ((i & 32767) === 32767) yield;
    }
    yield;
    const ex = buf(sr, 4.6);
    slip(ex, sr, R, 0.1, 2.9, 17, 34, 0.9, { env: (u) => 0.5 + 0.5 * Math.abs(Math.sin(u * 11)) });
    for (const m of steel(64, 8, 0.6, R)) {
      body(x, ex, sr, [m]);
      yield;
    }
    thud(x, sr, 3.1, 64, 24, 1.6, 0.9);
    modes(x, sr, R, 3.1, 0.9, steel(58, 10, 1.6, R, 0.85));
  },
  tick(x, sr, R) {
    modes(x, sr, R, 0, 0.6, [
      [1900, 1, 0.025],
      [3300, 0.6, 0.02],
      [620, 0.5, 0.03],
    ]);
  },
};
const DOORLEN = {
  gate: 2.4,
  locker: 1.3,
  lever: 1,
  valve: 1.6,
  fuse: 1.5,
  chain: 1.7,
  crank: 1.1,
  bigdoor: 4.8,
  tick: 0.12,
};

/* ---- the building, talking to itself ---- */
const FX = {
  // The steel gets colder and shrinks. It sounds like an animal under the floor.
  groan: {
    d: 5.2,
    *f(x, sr, R) {
      const d = R.r(2.4, 4.2),
        ex = buf(sr, 5.2),
        f = R.r(58, 104);
      slip(ex, sr, R, 0.05, d, R.r(16, 26), R.r(34, 62), 1, {
        jit: 0.2,
        env: (u) => Math.pow(Math.sin(PI * u), 1.4) * (0.7 + 0.3 * Math.sin(u * 17)),
      });
      yield;
      body(x, ex, sr, [
        [f, 0.12, 0.7],
        [f * 1.52, 0.1, 0.6],
        [f * 2.21, 0.08, 0.5],
        [f * 3.13, 0.08, 0.35],
        [f * 4.7, 0.06, 0.22],
        [f * 7.1, 0.045, 0.15],
        [f * 11.3, 0.03, 0.1],
      ]);
    },
  },
  drip: {
    d: 0.4,
    f(x, sr, R) {
      const f = R.r(620, 1500);
      modes(x, sr, R, 0, 0.1, [[f * 2.3, 1, 0.012]]);
      bub(x, sr, 0.012, f, 0.7, R.r(0.03, 0.07), R.r(0.3, 0.9));
      if (R.yes(0.5)) bub(x, sr, R.r(0.07, 0.14), f * R.r(1.2, 1.7), 0.25, 0.03, 0.8);
    },
  },
  // A door that should have been locked.
  bang: {
    d: 2.4,
    f(x, sr, R) {
      thud(x, sr, 0, 92, 31, 1, 0.6);
      modes(x, sr, R, 0, 0.8, steel(R.r(72, 96), 10, 1.5, R, 0.84));
      hiss(x, sr, R, 0, 0.06, 1, 200, 4000);
      modes(x, sr, R, R.r(0.13, 0.2), 0.25, steel(150, 6, 0.6, R));
    },
  },
  chain: {
    d: 3.2,
    f(x, sr, R) {
      let t = 0.02;
      while (t < 2.4) {
        modes(x, sr, R, t, R.r(0.1, 0.5) * (1 - t / 3), [
          [R.r(1500, 2300), 1, 0.12],
          [R.r(2700, 4100), 0.8, 0.1],
          [R.r(5000, 7300), 0.35, 0.06],
        ]);
        t += R.r(0.04, 0.12) + 0.5 * t * R() * R();
      }
    },
  },
  // Shards, then the small ones, still turning.
  glass: {
    d: 2,
    f(x, sr, R) {
      hiss(x, sr, R, 0, 0.05, 0.7, 2500, 12000);
      for (let i = 0; i < 26; i++) {
        const t = i < 9 ? R() * 0.05 : Math.pow(R(), 1.8) * 1.5,
          f = R.r(2100, 8800);
        modes(x, sr, R, t, R.r(0.1, 0.5) * Math.exp(-t * 1.6), [
          [f, 1, R.r(0.04, 0.22)],
          [f * 1.47, 0.6, 0.09],
          [f * 2.09, 0.3, 0.05],
        ]);
      }
      grit(x, sr, R, 0.05, 1, 90, 0.4, 3000, 11000);
    },
  },
  // Grain running somewhere in the walls. Nobody opened anything.
  grain: {
    d: 4.4,
    *f(x, sr, R) {
      const env = (u) => sst(0, 0.12, u) * sst(1, 0.45, u);
      for (let k = 0; k < 7; k++) {
        grit(x, sr, R, k * 0.6, 0.6, 1500, 0.5, 1800, 8500, { sus: 1, env: (u) => env((k + u) / 7) });
        yield;
      }
      hiss(x, sr, R, 0, 4.2, 0.35, 900, 6000, { sus: 1, atk: 0.5, rel: 2.4, f2b: 3500 });
      yield;
      hiss(x, sr, R, 0, 4, 0.5, 60, 260, { sus: 1, atk: 0.6, rel: 2.5 });
    },
  },
  // An old bell phone. The line was cut in 1996. The bell is running down.
  phone: {
    d: 4.6,
    *f(x, sr, R) {
      for (const t0 of [0, 2.35]) {
        let t = t0,
          k = 0;
        const sl = t0 ? 1.35 : 1;
        while (t < t0 + 1.7) {
          if (k % 9 === 8) yield;
          const h = k++ & 1;
          modes(
            x,
            sr,
            R,
            t,
            0.4 * R.r(0.7, 1),
            [
              [h ? 1290 : 1085, 1, 0.5],
              [h ? 2710 : 2280, 0.6, 0.32],
              [h ? 4480 : 3790, 0.35, 0.2],
              [h ? 6400 : 5500, 0.15, 0.1],
            ],
            0.002,
          );
          t += 0.026 * sl * (1 + 0.25 * ((t - t0) / 1.7));
        }
      }
    },
  },
  // You fall. Air, your own jacket, the wall. Then the bottom.
  fall: {
    d: 4,
    *f(x, sr, R) {
      const T = 1.5;
      hiss(x, sr, R, 0, T, 0.8, 90, 500, { sus: 1, atk: 1.2, rel: 0.02, f1b: 260, f2b: 3600 });
      band(x, sr, R, 0.1, T - 0.1, 0.35, 280, 6, { sus: 1, atk: 1, rel: 0.02, f2: 900 });
      for (let i = 0; i < 16; i++) hiss(x, sr, R, 0.2 + i * 0.08, 0.06, 0.12 + 0.02 * i, 500, 4000);
      yield;
      hiss(x, sr, R, 0.62, 0.22, 0.8, 300, 3000, { sus: 1, atk: 0.03 });
      thud(x, sr, T, 88, 25, 1.9, 0.9);
      thud(x, sr, T + 0.01, 190, 60, 0.8, 0.12);
      hiss(x, sr, R, T, 0.16, 1.4, 90, 2200);
      bone(x, sr, R, T + 0.02, 3);
      yield;
      grit(x, sr, R, T + 0.05, 1.7, 700, 0.35, 1800, 8000);
    },
  },
  thud: {
    d: 1.2,
    f(x, sr, R) {
      thud(x, sr, 0, 78, 30, 1, 0.5);
      hiss(x, sr, R, 0, 0.14, 0.8, 90, 900);
      thud(x, sr, 0.16, 66, 32, 0.35, 0.3);
      grit(x, sr, R, 0.05, 0.5, 90, 0.25, 900, 5000);
    },
  },
  // The brothers find each other. Two heavy bodies in old cloth, then one low note that finds its pair.
  meet: {
    d: 4.2,
    *f(x, sr, R) {
      hiss(x, sr, R, 0, 0.9, 0.35, 260, 1900, { sus: 0.6, atk: 0.3 });
      thud(x, sr, 0.62, 92, 48, 0.45, 0.4, 0.02);
      hiss(x, sr, R, 0.6, 0.5, 0.5, 200, 1500, { sus: 0.4, atk: 0.06 });
      yield;
      // A falling third closes until both sing the same note. It is nearly kind.
      let p = 0,
        q = 0;
      for (let i = Math.floor(0.8 * sr); i < x.length; i++) {
        const t = i / sr - 0.8,
          e = Math.min(1, t / 0.7) * Math.min(1, Math.max(0, (3.3 - t) / 1.2)),
          k = Math.min(1, Math.max(0, (t - 0.5) / 1.4)),
          w = 1 + 0.006 * Math.sin(TAU * 4.3 * t);
        p += (TAU * 98 * w) / sr;
        q += (TAU * (116.5 - 18.2 * k * k * (3 - 2 * k)) * (2 - w)) / sr;
        const a = Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.2 * Math.sin(3 * p),
          b = Math.sin(q) + 0.45 * Math.sin(2 * q) + 0.24 * Math.sin(3 * q);
        x[i] += e * 0.16 * (a + 0.85 * b);
        if ((i & 32767) === 32767) yield;
      }
    },
  },
  // Three soft knocks from inside a wall.
  knock: {
    d: 1.5,
    f(x, sr, R) {
      let t = 0;
      for (let i = 0; i < 3; i++) {
        thud(x, sr, t, 170, 96, 0.8 - i * 0.15, 0.12);
        modes(x, sr, R, t, 0.3, [
          [310, 1, 0.08],
          [540, 0.5, 0.06],
        ]);
        t += R.r(0.3, 0.42);
      }
    },
  },
  // A ship on the river, going somewhere else.
  horn: {
    d: 6.5,
    *f(x, sr, R) {
      yield* reeds(
        x,
        sr,
        R,
        [
          [73.4, 1],
          [110.3, 0.5],
          [147.1, 0.22],
        ],
        [[0.1, 4.6]],
        420,
        0.6,
      );
    },
  },
  // A freight train on the far bank. Long, long, short, long.
  train: {
    d: 9,
    *f(x, sr, R) {
      yield* reeds(
        x,
        sr,
        R,
        [
          [277, 0.8],
          [330, 0.7],
          [392, 0.8],
          [440, 0.6],
          [554, 0.4],
        ],
        [
          [0.2, 1.7],
          [2.4, 1.7],
          [4.6, 0.6],
          [5.7, 2.4],
        ],
        900,
        0.16,
      );
      let l = 0;
      for (let i = 0; i < x.length; i++) {
        if ((i & 32767) === 32767) yield;
        const s = i / sr,
          u = (s * 1.45) % 1;
        l += 0.018 * (R() * 2 - 1 - l);
        x[i] +=
          l * 1.1 * Math.sin((PI * s) / 9) * (0.5 + 0.7 * Math.exp(-u * 14) + 0.7 * Math.exp(-Math.abs(u - 0.16) * 30));
      }
    },
  },
  switch: {
    d: 0.1,
    f(x, sr, R) {
      modes(x, sr, R, 0, 0.5, [
        [2700, 1, 0.014],
        [4100, 0.7, 0.01],
        [900, 0.4, 0.02],
      ]);
      modes(x, sr, R, 0.022, 0.25, [[3300, 1, 0.01]]);
    },
  },
  // The relay under the sign. The contacts are burned.
  relay: {
    d: 0.5,
    f(x, sr, R) {
      thud(x, sr, 0, 140, 70, 0.8, 0.1);
      modes(x, sr, R, 0, 0.5, [
        [420, 1, 0.09],
        [980, 0.8, 0.06],
        [2100, 0.5, 0.03],
      ]);
      modes(x, sr, R, R.r(0.012, 0.03), 0.25, [[1500, 1, 0.03]]);
      grit(x, sr, R, 0.004, 0.09, 500, 0.4, 2000, 9000);
    },
  },
  heart: {
    d: 0.62,
    f(x, sr, R) {
      thud(x, sr, 0, 74, 41, 1, 0.17, 0.012);
      hiss(x, sr, R, 0, 0.09, 0.3, 60, 240, { atk: 0.01 });
      thud(x, sr, 0.25, 92, 52, 0.6, 0.13, 0.01);
      hiss(x, sr, R, 0.25, 0.07, 0.2, 70, 300, { atk: 0.01 });
    },
  },
  tock: {
    d: 0.12,
    f(x, sr, R, k) {
      const f = k & 1 ? 2350 : 2950;
      modes(
        x,
        sr,
        R,
        0,
        0.8,
        [
          [f, 1, 0.03],
          [f * 1.83, 0.6, 0.02],
          [f * 0.41, 0.5, 0.035],
        ],
        0.004,
      );
      modes(
        x,
        sr,
        R,
        0.011,
        0.35,
        [
          [f * 1.4, 1, 0.015],
          [7300, 0.4, 0.01],
        ],
        0.004,
      );
    },
  },
  geiger: {
    d: 0.02,
    f(x, sr, R) {
      modes(x, sr, R, 0.0003, 0.9, [
        [R.r(1900, 2300), 1, 0.006],
        [R.r(3300, 4200), 0.8, 0.004],
      ]);
      x[16] += 0.5;
    },
  },
};
// Air horns: a stack of soft saws with a slow, leaking attack.
function* reeds(x, sr, R, notes, blows, lp, atk) {
  const y = new Float32Array(x.length),
    c = pole(lp, sr);
  let l1 = 0,
    l2 = 0;
  for (const [f, a] of notes) {
    let p = R(),
      w = 0,
      wt = 0;
    for (let i = 0; i < y.length; i++) {
      if ((i & 1023) === 0) wt = R.g() * 0.002;
      w += 0.001 * (wt - w);
      p += (f * (1 + w)) / sr;
      p -= Math.floor(p);
      const s = 2 * p - 1;
      y[i] += a * (s - s * s * s) * 1.6;
    }
    yield;
  }
  for (let i = 0; i < y.length; i++) {
    if ((i & 32767) === 32767) yield;
    const t = i / sr;
    let e = 0;
    for (const [b, d] of blows) e = Math.max(e, sst(b, b + atk, t) * sst(b + d + atk * 0.7, b + d, t));
    l1 += c * (y[i] - l1);
    l2 += c * (l1 - l2);
    x[i] += l2 * e;
  }
}
function bell(x, sr, R, t, a) {
  // cracked: two close partials beat, and the crack buzzes
  modes(
    x,
    sr,
    R,
    t,
    a,
    [
      [73.5, 0.7, 3.2],
      [147, 1, 2.8],
      [149.6, 0.75, 2.4],
      [174.9, 0.6, 2],
      [220.5, 0.4, 1.7],
      [294, 0.55, 1.5],
      [297.8, 0.4, 1.3],
      [402.8, 0.35, 1],
      [552.7, 0.25, 0.7],
      [811, 0.18, 0.45],
      [1210, 0.12, 0.3],
    ],
    0.001,
  );
  hiss(x, sr, R, t, 0.03, a * 0.8, 900, 7000);
  band(x, sr, R, t + 0.01, 0.5, a * 0.35, 1450, 12);
  grit(x, sr, R, t + 0.02, 0.35, 260, a * 0.35, 1300, 4600);
  thud(x, sr, t, 120, 60, a * 0.6, 0.16);
}

/* ===================================================================== */
/* 6. rooms                                                              */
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
/* 7. beds                                                               */
/* ===================================================================== */
/* A clear, cold night with little wind at the ground. Up here the building moves. Each layer is a
 * long loop with its own length, so the mix never repeats. */
// Slow waves that fit the loop exactly, so gusts cross the seam unbroken. 0..1
function swell(R, T, n = 5) {
  const w = [];
  for (let i = 1; i <= n; i++) w.push([(TAU * i) / T, R() * TAU, 1 / Math.sqrt(i)]);
  const s = w.reduce((a, b) => a + b[2], 0) * 0.62;
  return (t) => {
    let v = 0;
    for (const [a, p, g] of w) v += g * Math.sin(a * t + p);
    return clamp(0.5 + (0.5 * v) / s);
  };
}
function loopify(x, len, xf) {
  // equal-power seam
  const y = x.slice(0, len);
  for (let i = 0; i < xf; i++) {
    const u = ((i / xf) * PI) / 2;
    y[i] = x[i] * Math.sin(u) + (x[len + i] || 0) * Math.cos(u);
  }
  return y;
}
function level(chs, rms) {
  let s = 0,
    n = 0;
  for (const x of chs) {
    for (let i = 0; i < x.length; i++) s += x[i] * x[i];
    n += x.length;
  }
  const g = rms / Math.sqrt(s / n + 1e-14);
  for (const x of chs)
    for (let i = 0; i < x.length; i++) {
      const v = x[i] * g,
        m = v < 0 ? -v : v;
      x[i] = m < 0.5 ? v : (v < 0 ? -1 : 1) * (0.5 + 0.45 * Math.tanh((m - 0.5) / 0.45));
    }
  return chs;
}
// Long, even noise and long, even grit, made in pieces so the page can breathe.
function* air_(x, sr, R, a, f1, f2) {
  const c1 = pole(f1, sr),
    c2 = pole(f2, sr);
  let h1 = 0,
    h2 = 0,
    l1 = 0,
    l2 = 0;
  for (let i = 0; i < x.length; i++) {
    const w = R() * 2 - 1;
    h1 += c1 * (w - h1);
    const y = w - h1;
    h2 += c1 * (y - h2);
    l1 += c2 * (y - h2 - l1);
    l2 += c2 * (l1 - l2);
    x[i] += a * l2;
    if ((i & 32767) === 32767) yield;
  }
}
function* grits(x, sr, R, rate, a, f1, f2, o = {}) {
  const T = x.length / sr;
  for (let t = 0; t < T; t += 0.8) {
    grit(x, sr, R, t, Math.min(0.8, T - t), rate, a, f1, f2, { sus: 1, ...o });
    yield;
  }
}
// make(ch, x, len) fills a channel that is a little too long, then the seam is closed.
function* loop(sr, T, rms, make, stereo = 2) {
  const len = Math.floor(sr * T),
    xf = Math.floor(sr * 0.5),
    out = [];
  for (let c = 0; c < stereo; c++) {
    const x = new Float32Array(len + xf);
    yield* make(c, x, len);
    yield;
    out.push(loopify(x, len, xf));
    yield;
  }
  level(out, rms);
  yield;
  return { ch: out, sr };
}
const LO = 12000; // the lowest layers need no more than this
const BED = {
  // Wind around a tall building. It leans on the walls and lets go again.
  *wind(sr, R) {
    const T = 19.3,
      g = swell(R, T);
    return yield* loop(sr, T, 0.1, function* (c, x) {
      let a = 0,
        b = 0,
        d = 0;
      for (let i = 0; i < x.length; i++) {
        const t = i / sr,
          k =
            i & 63
              ? x.k
              : ((x.k = [g(t + c * 0.35), 0, 0]),
                (x.k[1] = pole(130 + 700 * x.k[0] * x.k[0], sr)),
                (x.k[2] = Math.pow(1 + 5.4 * x.k[0] * x.k[0], -0.5)),
                x.k);
        const w = R() * 2 - 1;
        a += k[1] * (w - a);
        b += k[1] * (a - b);
        d += 0.004 * (b - d);
        x[i] = (b - d) * (0.14 + 0.86 * k[0] * k[0]) * k[2];
        if ((i & 32767) === 32767) yield;
      }
    });
  },
  // Broken panes. The gust finds the edge of the glass and holds a note, nearly.
  *pane(sr, R) {
    const T = 23.7,
      g = swell(R, T, 7),
      v = [
        [412, 34, 0.55, 0],
        [623, 46, 0.62, 1],
        [951, 60, 0.7, 0.4],
      ];
    return yield* loop(sr, T, 0.05, function* (c, x) {
      for (const [f, q, th, pan] of v) {
        let s1 = 0,
          s2 = 0,
          a1 = 0,
          a2 = 0,
          k = 1 / q,
          gg = 0,
          e = 0,
          wob = 0;
        const lr = 0.35 + 0.65 * (c ? pan : 1 - pan),
          h = swell(R, T, 9);
        for (let i = 0; i < x.length; i++) {
          if ((i & 127) === 0) {
            const t = i / sr,
              u = g(t + pan * 0.6);
            e = sst(th - 0.12, th + 0.3, u) * lr;
            wob = f * (0.92 + 0.24 * u + 0.03 * h(t));
            gg = Math.tan((PI * wob) / sr);
            a1 = 1 / (1 + gg * (gg + k));
            a2 = gg * a1;
          }
          const v3 = R() * 2 - 1 - s2,
            v1 = a1 * s1 + a2 * v3,
            v2 = s2 + a2 * s1 + gg * a2 * v3;
          s1 = 2 * v1 - s1;
          s2 = 2 * v2 - s2;
          x[i] += v1 * e * k * 6;
          if ((i & 32767) === 32767) yield;
        }
      }
    });
  },
  // A loose sheet of metal somewhere on the outside. It ticks when it thinks of it.
  *sheet(sr, R) {
    const T = 29.1,
      ev = [];
    let t = 0.8;
    while (t < T - 1.5) {
      const n = R.i(1, 7);
      for (let i = 0; i < n; i++) {
        ev.push([t, R.r(0.15, 1) * (i ? 0.7 : 1), R() * 1e9, R.r(0.2, 0.8)]);
        t += R.r(0.05, 0.34);
      }
      t += R.r(1.5, 6.5);
    }
    return yield* loop(sr, T, 0.012, function* (c, x) {
      for (const [s, a, sd, p] of ev) {
        const Q = dice(sd),
          g = a * Math.sqrt(c ? p : 1 - p);
        modes(
          x,
          sr,
          Q,
          s,
          g * 0.5,
          [
            [340, 0.7, 0.12],
            [905, 1, 0.09],
            [1630, 0.8, 0.07],
            [2900, 0.5, 0.05],
            [4700, 0.3, 0.03],
          ],
          0.05,
        );
        if (a > 0.7) thud(x, sr, s, 130, 70, g * 0.4, 0.12);
        yield;
      }
    });
  },
  // Montreal, two kilometres away, asleep with its lights on.
  *city(sr, R) {
    const T = 13.9,
      g = swell(R, T);
    return yield* loop(LO, T, 0.06, function* (c, x) {
      let a = 0,
        b = 0,
        h = 0,
        p = R();
      const k = pole(210, LO);
      for (let i = 0; i < x.length; i++) {
        const w = R() * 2 - 1;
        if ((i & 32767) === 32767) yield;
        a += k * (w - a);
        b += k * (a - b);
        h += 0.02 * (b - h);
        p += 60 / LO;
        p -= Math.floor(p);
        x[i] = (b - h) * (0.7 + 0.3 * g(i / LO)) + 0.0016 * Math.sin(TAU * p);
      }
      yield;
    });
  },
  // Water against the quay, forty metres below. It is in no hurry.
  *quay(sr, R) {
    const T = 26.3,
      ev = [];
    let t = 0.4;
    while (t < T - 1.6) {
      ev.push([t, R.r(0.35, 1), R() * 1e9, R.r(0.25, 0.75)]);
      t += R.r(0.9, 3.6);
    }
    return yield* loop(sr, T, 0.05, function* (c, x) {
      yield* air_(x, sr, R, 0.035, 120, 700);
      for (const [s, a, sd, p] of ev) {
        const Q = dice(sd),
          g = a * Math.sqrt(c ? p : 1 - p);
        hiss(x, sr, Q, s, 0.9, g * 0.5, 140, 1100, { sus: 1, atk: 0.18, rel: 0.6, f2b: 420 });
        wetness(x, sr, Q, s + 0.1, 0.8, 9, g * 0.14, 190, 720);
        yield;
      }
    });
  },
  // Wind on a corrugated roof the size of a field. It booms, and the sheets answer.
  *boom(sr, R) {
    const T = 21.1,
      g = swell(R, T, 6),
      ev = [];
    let t = 0.5;
    while (t < T - 2) {
      ev.push([t, R.r(0.3, 1), R() * 1e9]);
      t += R.r(0.8, 4.2);
    }
    return yield* loop(sr, T, 0.1, function* (c, x) {
      let a = 0,
        b = 0;
      const k = pole(75, sr);
      for (let i = 0; i < x.length; i++) {
        a += k * (R() * 2 - 1 - a);
        b += k * (a - b);
        if ((i & 63) === 0) x.g = g(i / sr + c * 0.2);
        x[i] = b * 6 * (0.15 + x.g * x.g);
        if ((i & 32767) === 32767) yield;
      }
      for (const [s, v, sd] of ev) {
        const Q = dice(sd);
        thud(x, sr, s, 58, 33, v * 0.5, 0.9, 0.05);
        const ex = buf(sr, 1.4);
        slip(ex, sr, Q, 0.02, Q.r(0.3, 1), 22, 13, 0.25 * v);
        const y = buf(sr, 1.4);
        body(y, ex, sr, [
          [148, 0.06, 0.25],
          [236, 0.05, 0.2],
          [391, 0.035, 0.15],
          [770, 0.02, 0.09],
        ]);
        const o = Math.floor(s * sr);
        for (let i = 0; i < y.length && o + i < x.length; i++) x[o + i] += y[i];
        yield;
      }
    });
  },
  // Old meltwater finding its way down. Two leaks keep time, and never quite agree.
  *melt(sr, R) {
    const T = 24.2,
      ev = [];
    for (const [p, f] of [
      [1.71, 740],
      [2.23, 1130],
    ])
      for (let t = p * R(); t < T; t += p * R.r(0.97, 1.03)) ev.push([t % T, 0.8, f, f < 900 ? 0.3 : 0.72]);
    for (let i = 0; i < 26; i++) ev.push([R() * (T - 0.3), R.r(0.15, 0.7), R.r(520, 2100), R.r(0.1, 0.9)]);
    return yield* loop(sr, T, 0.014, function* (c, x) {
      for (const [t, a, f, p] of ev) {
        const g = a * Math.sqrt(c ? p : 1 - p),
          q = f * R.r(0.98, 1.02);
        bub(x, sr, t + 0.01, q, g * 0.6, 0.05, 0.5);
        modes(x, sr, R, t, g * 0.1, [[q * 2.4, 1, 0.012]]);
      }
      yield;
    });
  },
  // Black water, 25 cm deep, never quite flat.
  *slosh(sr, R) {
    const T = 17.9,
      g = swell(R, T, 6);
    return yield* loop(sr, T, 0.05, function* (c, x) {
      let a = 0,
        b = 0,
        d = 0;
      const k = pole(420, sr);
      for (let i = 0; i < x.length; i++) {
        a += k * (R() * 2 - 1 - a);
        b += k * (a - b);
        d += 0.012 * (b - d);
        if ((i & 63) === 0) x.g = g(i / sr + c * 0.5);
        x[i] = (b - d) * (0.1 + 0.9 * x.g * x.g * x.g);
        if ((i & 32767) === 32767) yield;
      }
      wetness(x, sr, R, 0, T, 60, 0.03, 220, 900);
    });
  },
  // The mass of the place. It swells and sinks about as fast as someone sleeping.
  *rumble(sr, R) {
    const T = 20;
    return yield* loop(LO, T, 0.1, function* (c, x) {
      let a = 0,
        b = 0,
        d = 0;
      const k = pole(62, LO);
      for (let i = 0; i < x.length; i++) {
        a += k * (R() * 2 - 1 - a);
        b += k * (a - b);
        d += 0.012 * (b - d);
        const u = (i / LO / 5) % 1,
          br = u < 0.42 ? sst(0, 0.42, u) : sst(1, 0.5, u);
        x[i] = (b - d) * (0.35 + 0.65 * br);
      }
      yield;
    });
  },
  // Tube lights that nobody pays for.
  *tube(sr, R) {
    const T = 8;
    return yield* loop(
      sr,
      T,
      0.04,
      function* (c, x, len) {
        const h = [
          [120, 1],
          [240, 0.7],
          [360, 0.5],
          [480, 0.55],
          [600, 0.3],
          [840, 0.35],
          [1080, 0.25],
          [1560, 0.2],
          [2280, 0.16],
          [3000, 0.1],
          [4200, 0.06],
        ];
        const g = swell(R, T, 24);
        for (const [f, a] of h) {
          const w = (TAU * f) / sr,
            p = R() * TAU;
          for (let i = 0; i < x.length; i++) {
            if ((i & 131071) === 131071) yield;
            x[i] += a * Math.sin(w * i + p) * (0.75 + 0.25 * Math.sin(((TAU * i) / len) * ((f / 120) | 0)));
          }
          yield;
        }
        yield;
        for (let i = 0; i < x.length; i++) {
          if ((i & 32767) === 32767) yield;
          if ((i & 63) === 0) {
            const v = g((i % len) / sr);
            x.g = v < 0.22 ? 0.15 : 0.8 + 0.2 * v;
            x.s = (x.s ?? x.g) + 0.2 * (x.g - (x.s ?? x.g));
          }
          x[i] *= x.s;
        }
        grit(x, sr, R, 0, T, 5, 1.6, 2500, 8000, { sus: 1 });
      },
      1,
    );
  },
  // Radiation makes no sound. This is what your skin thinks it hears.
  *elec(sr, R) {
    const T = 15.7,
      g = swell(R, T, 9);
    return yield* loop(sr, T, 0.01, function* (c, x) {
      yield* grits(x, sr, R, 34, 0.7, 2600, 9500, { len: 0.002 });
      for (const f of [5130, 5151, 6890]) {
        const w = (TAU * f) / sr;
        for (let i = 0; i < x.length; i++) {
          if ((i & 32767) === 32767) yield;
          if ((i & 63) === 0) x.g = Math.pow(g(i / sr + c * 0.8 + f * 0.001), 4) * 0.02;
          x[i] += x.g * Math.sin(w * i);
        }
        yield;
      }
    });
  },
  // Dust falling from beams. Grain that has been settling since the mill closed.
  *trickle(sr, R) {
    const T = 18.3;
    return yield* loop(sr, T, 0.012, function* (c, x) {
      for (let t = 0.2; t < T - 3; t += R.r(1.2, 4.5)) {
        const d = R.r(0.5, 2.4);
        grit(x, sr, R, t, d, R.r(120, 700), R.r(0.2, 0.7), 2300, 9500, { sus: 1, env: (u) => Math.sin(PI * u) });
        yield;
      }
      grit(x, sr, R, 0, T, 14, 0.4, 2500, 9000, { sus: 1 });
    });
  },
  // Fear, low. Three notes that should not touch each other.
  *dread(sr, R) {
    const T = 16;
    return yield* loop(LO, T, 0.12, function* (c, x) {
      const q = (f) => Math.round(f * T) / T;
      for (const [f, a] of [
        [41, 1],
        [43.65, 0.9],
        [61.7, 0.5],
        [82.4, 0.42],
        [87.3, 0.4],
        [92.5, 0.3],
        [130.8, 0.2],
        [138.6, 0.18],
        [185, 0.09],
      ]) {
        const w = (TAU * q(f)) / LO,
          p = R() * TAU,
          m = (TAU * R.i(1, 6)) / T,
          mp = R() * TAU;
        for (let i = 0; i < x.length; i++)
          x[i] += a * Math.sin(w * i + p + (c ? 0.6 : 0)) * (0.6 + 0.4 * Math.sin((m * i) / LO + mp));
        yield;
      }
      for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 0.9);
    });
  },
  // Fear, high. Bowed steel, so faint that you doubt it.
  *shriek(sr, R) {
    const T = 12;
    return yield* loop(sr, T, 0.05, function* (c, x) {
      const q = (f) => Math.round(f * T) / T;
      for (const f of [1108, 1171, 1244, 1567, 1660, 2217, 2349]) {
        const w = (TAU * q(f)) / sr,
          p = R() * TAU,
          m = R.i(1, 4),
          mp = R() * TAU,
          tr = R.i(60, 110),
          v = R.i(40, 70);
        for (let i = 0; i < x.length; i++) {
          if ((i & 32767) === 32767) yield;
          if ((i & 31) === 0) {
            const s = i / sr / T;
            x.g = Math.pow(0.5 + 0.5 * Math.sin(TAU * m * s + mp), 2) * (0.65 + 0.35 * Math.sin(TAU * tr * s));
            x.p = 1.6 * Math.sin(TAU * v * s);
          }
          x[i] += x.g * Math.sin(w * i + p + x.p);
        }
        yield;
      }
    });
  },
  // The sign outside: transformer, tubes, and the red gas buzzing in the cold.
  *neon(sr, R) {
    const T = 4;
    return yield* loop(
      sr,
      T,
      0.07,
      function* (c, x, len) {
        for (let k = 1; k <= 26; k++) {
          const f = 60 * k,
            a = ((k & 1 ? 0.35 : 1) / Math.pow(k, 0.72)) * R.r(0.5, 1),
            w = (TAU * f) / sr,
            p = R() * TAU,
            m = R.i(1, 9),
            mp = R() * TAU;
          for (let i = 0; i < x.length; i++)
            x[i] += a * Math.sin(w * i + p) * (0.85 + 0.15 * Math.sin((TAU * m * i) / len + mp));
          yield;
        }
        for (let i = 0; i < x.length; i++) {
          const z = ((i * 120) / sr) % 1;
          x[i] += (R() * 2 - 1) * 0.9 * Math.exp(-z * 9);
        }
      },
      1,
    );
  },
  // The camera's radio link, falling apart.
  *snow(sr, R) {
    const T = 5.3;
    return yield* loop(
      sr,
      T,
      0.12,
      function* (c, x) {
        let g = 0,
          tg = 1,
          l = 0,
          f = 1800,
          p = 0,
          m = 0;
        for (let i = 0; i < x.length; i++) {
          if ((i & 255) === 0) {
            if (R.yes(0.12)) {
              tg = R.yes(0.3) ? 0 : R.r(0.2, 1);
              m = R.yes(0.18) ? 1 : 0;
              f = R.r(700, 4200);
            }
          }
          g += 0.05 * (tg - g);
          const w = R() * 2 - 1;
          l += 0.45 * (w - l);
          p += f / sr;
          p -= Math.floor(p);
          x[i] = g * (l - 0.3 * w + m * 0.35 * (p < 0.5 ? 1 : -1));
        }
        yield;
      },
      1,
    );
  },
  // What the last one feels like through your feet. A slow pump with no pump.
  *throb(sr, R) {
    const T = 14;
    return yield* loop(
      LO,
      T,
      0.2,
      function* (c, x) {
        const q = (f) => Math.round(f * T) / T;
        let a = 0;
        for (let i = 0; i < x.length; i++) {
          if ((i & 16383) === 16383) yield;
          const t = i / LO,
            u = ((t * 16) / T) % 1,
            e = 0.14 + 0.86 * sst(0, 0.18, u) * Math.exp(-2.6 * Math.max(0, u - 0.18));
          a += 0.05 * (R() * 2 - 1 - a);
          x[i] =
            Math.tanh(
              1.5 *
                e *
                (Math.sin(TAU * q(33) * t) +
                  0.6 * Math.sin(TAU * q(35.1) * t) +
                  0.35 * Math.sin(TAU * q(66.4) * t) +
                  0.2 * Math.sin(TAU * q(99.5) * t)),
            ) +
            a * 0.25 * e;
        }
        yield;
      },
      1,
    );
  },
  // Skin that is still burning.
  *sizzle(sr, R) {
    const T = 9.1,
      g = swell(R, T, 8);
    return yield* loop(
      sr,
      T,
      0.05,
      function* (c, x) {
        yield* grits(x, sr, R, 190, 1, 1100, 8500, { len: 0.005 });
        yield* air_(x, sr, R, 0.08, 3200, 10000);
        wetness(x, sr, R, 0, T, 90, 0.12, 140, 620);
        for (let i = 0; i < x.length; i++) {
          if ((i & 63) === 0) x.g = 0.35 + 0.65 * g(i / sr);
          x[i] *= x.g;
        }
      },
      1,
    );
  },
  // Grain sliding off him as he moves.
  *pour(sr, R) {
    const T = 7.7,
      g = swell(R, T, 8);
    return yield* loop(
      sr,
      T,
      0.05,
      function* (c, x) {
        yield* grits(x, sr, R, 900, 0.7, 2000, 9000);
        yield* air_(x, sr, R, 0.2, 1800, 8000);
        yield;
        for (let i = 0; i < x.length; i++) {
          if ((i & 63) === 0) x.g = 0.15 + 0.85 * g(i / sr);
          x[i] *= x.g;
        }
      },
      1,
    );
  },
};
// The low note of each floor. Lower down, the partials get closer and meaner.
const DRONE = {
  0: [55, 1.5, 2.01],
  1: [36.7, 1.06, 1.5, 2.12],
  2: [32.7, 1.03, 2.05, 3.1],
  3: [38.9, 1.19, 1.5, 2.38],
  4: [48, 1.25, 2.5, 5.02],
  5: [41.2, 1.335, 2, 2.67],
  6: [43.65, 1.12, 1.41, 2.24],
  7: [46.2, 1.41, 2, 2.83],
  8: [51.9, 1.5, 1.587, 2.25],
  9: [49, 1.189, 2.02, 2.4],
  10: [55, 1.41, 2, 2.99],
};
function* drone(n, sr, R) {
  const T = 22,
    [f0, ...m] = DRONE[n] || DRONE[0];
  return yield* loop(LO, T, 0.08, function* (c, x) {
    const q = (f) => Math.round(f * T) / T;
    let j = 0;
    for (const k of [1, 1.006, ...m]) {
      const w = (TAU * q(f0 * k)) / LO,
        p = R() * TAU,
        a = 1 / (1 + 0.55 * j++),
        v = (TAU * R.i(1, 5)) / T,
        vp = R() * TAU;
      for (let i = 0; i < x.length; i++) {
        if ((i & 131071) === 131071) yield;
        x[i] += a * Math.sin(w * i + p + c * 0.7) * (0.55 + 0.45 * Math.sin((v * i) / LO + vp));
      }
      yield;
    }
    for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 0.7);
  });
}
// Heat thunder, below the horizon. No crack. Something rolls over in its sleep.
function* thunderer(sr, R) {
  const d = 9,
    out = [];
  const hits = [];
  for (let i = 0; i < 9; i++) hits.push([R.r(0.2, 5.2), R.r(0.3, 1), R.r(0.5, 1.8)]);
  for (let c = 0; c < 2; c++) {
    const n = Math.floor(LO * d),
      x = new Float32Array(n),
      k1 = pole(95, LO),
      k2 = pole(170, LO);
    let a = 0,
      b = 0,
      h = 0;
    for (let i = 0; i < n; i++) {
      if ((i & 8191) === 8191) yield;
      const t = i / LO;
      let e = 0;
      for (const [s, g, w] of hits) {
        const u = t - s - c * 0.02;
        if (u > 0) e += g * (1 - Math.exp(-u / 0.22)) * Math.exp(-u / w);
      }
      a += k1 * (R() * 2 - 1 - a);
      b += k2 * (a - b);
      h += 0.008 * (b - h);
      x[i] = (b - h) * e * sst(d, d - 2.5, t);
    }
    out.push(x);
    yield;
  }
  return { ch: level(out, 0.12), sr: LO };
}

/* ===================================================================== */
/* 8. the render table                                                   */
/* ===================================================================== */
/* Every sound has a key such as v/weeper/weep/2 or ir/bin. render(key) returns a
 * generator that makes it. The same key with another seed is another take. */
const LOUD = {
  laugh: 0.15,
  cry: 0.14,
  mumble: 0.12,
  hum: 0.11,
  gasp: 0.13,
  howl: 0.2,
  whimper: 0.075,
  call: 0.15,
  breath: 0.07,
  pant: 0.13,
  weep: 0.14,
  sniff: 0.1,
  bare: 0.15,
  near: 0.08,
};
MINE.veil.bare = [
  (P) =>
    P.rest(0.6)
      .inhale(0.7, 1, 0.4)
      .syl(1.3, P.c.f * 1.25, 1, 'a', 'h', P.c.f * 2)
      .jerks(2, 0.6),
]; // the cloth is off. It sees
MINE.still.near = [0, 1].map(() => (P) => P.exhale(0.9, 0.7, 0.2, 'm').syl(0.34, lf(P) * 0.95, 0.4, 'm', 'h')); // he is nearer now, and pleased
MINE.miller.rise = [(P) => P.inhale(1, 0.9, 0.2).bout(3, lf(P) * 0.9, 0.9, 'o', 3.4)];
MINE.miller.fall = [(P) => P.syl(1.4, P.c.f * 1.3, 1, 'o', '', P.c.f * 0.45).exhale(0.6, 0.7)];
const lines = (id, what) => (MINE[id] && MINE[id][what]) || SAY[what] || null;

// Someone our size: you. Only breath, and what fear does to it.
const ME = {
  seed: 7,
  n: 24,
  f: 128,
  ten: 0.25,
  jit: 0.03,
  sub: 0,
  gro: 0,
  gur: 0,
  nas: 0.2,
  drv: 1,
  asp: 0.4,
  slack: 0.3,
  wet: 0.15,
};
const MYBREATH = {
  calm: (P) => P.inhale(P.R.r(1, 1.3), 0.4).rest(0.15).exhale(P.R.r(1.2, 1.6), 0.34),
  hard: (P) => P.inhale(P.R.r(0.42, 0.55), 0.85).exhale(P.R.r(0.5, 0.65), 0.8, P.R.yes(0.3) ? 0.12 : 0, 'e'),
  panic: (P) => P.jerks(P.R.i(1, 2), 0.7, 0.1).inhale(0.3, 0.9, 0.12).exhale(0.45, 0.75, 0.22, 'x', 0.9),
  held: (P) =>
    P.go(0, { nas: 0.9, lip: 0.02 }, 0.01).jerks(1, 0.25, 0).rest(P.R.r(0.8, 1.5)).exhale(0.9, 0.2, 0, 'm', 0.7), // through the nose, in the dark
};

function* perform(c, R, sr, act, o = {}) {
  const P = new Phrase(c, R);
  act(P, num(o.arg));
  const x = yield* sing(P.s, sr, R, { n: c.n, air: o.air ?? c.air });
  if (o.under) {
    // a second, larger throat inside the first one
    const y = yield* sing(P.s, sr, R, { n: Math.round(c.n * 1.28), f: 0.5, dur: x.length / sr });
    const q = Math.floor(sr * 0.007);
    for (let i = q; i < x.length; i++) x[i] += y[i - q] * o.under;
  }
  flesh(x, sr, R, c);
  yield;
  return x;
}
WHO.veil.air = 0.65;
WHO.still.air = 0.6;

// It has you. One face, two throats, and nothing else in the world.
function* screamOf(id, sr, R) {
  const c = WHO[id],
    S = SCREAM[id],
    P = new Phrase(c, R),
    F = c.f * S.f;
  let t = 0.012 + (S.hush || 0);
  if (S.hush) P.go(0.01, { asp: 0.7, nas: 0.6 }, S.hush * 0.8); // a breath in your ear first
  if (S.laugh) {
    P.t = 0.01;
    P.ha(0.17, c.f * 1.3, 1)
      .ha(0.15, c.f * 1.7, 1)
      .ha(0.14, c.f * 2.2, 1);
    t = P.t;
  }
  P.go(
    t,
    {
      ...P.mouth(S.v),
      jaw: 1.6,
      lip: 1.4,
      f0: c.f * 1.5,
      amp: 1,
      asp: 0.24,
      gro: S.g * 0.5,
      sub: 0.25,
      jit: 0.028,
      ten: 0.93,
      drv: c.drv * 2.1,
      nas: 0.08,
      gur: c.gur * 0.6,
    },
    0.016,
  );
  P.go(t + 0.02, { f0: F * 1.08 }, 0.14); // a clean, high edge first. Then it tears
  P.go(t + 0.34, { gro: S.g, sub: 0.5, jit: 0.05 }, 0.3);
  for (let s = t + 0.3; s < 1.6; s += R.r(0.12, 0.22))
    P.go(
      s,
      {
        f0: F * R.r(0.8, 1.2),
        jaw: R.r(1.2, 1.9),
        tp: R.r(0.32, 0.66),
        th: R.r(0.35, 0.65),
        gro: clamp(S.g + R.r(-0.45, 0.2)),
      },
      0.08,
    );
  P.go(1.62, { f0: c.f * 1.1, gro: 1 }, 0.3);
  P.go(1.88, { amp: 0, asp: 0 }, 0.07);
  const a = yield* sing(P.s, sr, R, { n: c.n, dur: 1.97 }),
    b = yield* sing(P.s, sr, R, { n: Math.round(c.n * 1.3), f: 0.5, dur: 1.97 });
  yield;
  flesh(a, sr, R, c);
  yield;
  const n = a.length,
    hit = new Float32Array(n),
    out = [new Float32Array(n), new Float32Array(n)];
  thud(hit, sr, t, 82, 25, 1, 1.3);
  hiss(hit, sr, R, t, 0.5, 0.4, 300, 5000);
  bone(hit, sr, R, t, 3);
  if (S.bell)
    for (const q of [0, 0.4, 0.8, 1.2]) {
      bell(hit, sr, R, q, 0.4);
      yield;
    }
  if (S.clang) for (const q of [0.02, 0.5, 1]) modes(hit, sr, R, q, 0.5, steel(380, 7, 0.8, R));
  if (S.g > 0.9) wetness(hit, sr, R, 0, 1.9, 90, 0.3, 120, 700);
  for (let ch = 0; ch < 2; ch++) {
    const d = Math.floor(sr * (ch ? 0.013 : 0.009)),
      rg = 62 + ch * 7;
    for (let i = 0; i < n; i++) {
      const rough = 1 - 0.32 * (0.5 + 0.5 * Math.sin((TAU * rg * i) / sr));
      out[ch][i] = a[i] * rough + (i >= d ? b[i - d] * 0.5 : 0) + hit[i] * 0.6;
    }
    out[ch] = finish(out[ch], sr, { rms: 0.3, ceil: 0.98, pres: 1.5, fo: 0.012 });
    yield;
  }
  return { ch: out, sr };
}

/* The moment. The room goes away for a blink, and then it knows.
 * Near: a hole of 70 ms, then the blow. Far: the air is pulled backwards out of the
 * hall for almost a second, and the blow is low and slow. */
function* hitOf(id, near, sr, R) {
  const k = clamp(WHO[id].f / 78, 0.72, 1.4),
    D = near ? 3.6 : 4.4,
    out = [];
  for (let ch = 0; ch < 2; ch++) {
    const x = buf(sr, D),
      y = buf(sr, D),
      t0 = near ? 0.07 : 0.86;
    yield;
    thud(x, sr, t0, 76 * k, 24, near ? 1.1 : 0.85, near ? 1.5 : 2, near ? 0.003 : 0.02);
    hiss(x, sr, R, t0, near ? 0.4 : 0.8, near ? 0.8 : 0.25, 90, near ? 3800 : 700);
    yield;
    for (const m of steel(57 * k, 13, 2.6, R, 0.9)) {
      modes(x, sr, R, t0, near ? 0.3 : 0.16, [m], 0.03);
      yield;
    }
    // bowed steel, five notes that hate each other, sliding up
    const cl = near ? [823, 877, 1236, 1311, 1868, 2794] : [411, 436, 617, 655];
    const rough = 74 + 9 * ch;
    for (const f of cl) {
      let p = R() * TAU,
        m = R() * 6;
      const v = R.r(5, 9);
      for (let i = Math.floor(t0 * sr); i < x.length; i++) {
        if ((i & 32767) === 32767) yield;
        const s = i / sr - t0,
          e = (1 - Math.exp(-s / (near ? 0.03 : 0.25))) * Math.exp(-s / (near ? 0.55 : 0.8));
        if (e < 1e-4 && s > 0.5) break;
        p += (TAU * f * k * (1 + 0.05 * Math.min(1, s) + 0.012 * Math.sin(v * s * TAU * 0.5 + m))) / sr;
        y[i] +=
          e * (Math.sin(p) + 0.4 * Math.sin(2 * p) + 0.25 * Math.sin(3 * p)) * (0.6 + 0.4 * Math.sin(TAU * rough * s));
      }
      yield;
    }
    for (let i = 0; i < x.length; i++) x[i] += Math.tanh(y[i] * 0.6) * (near ? 0.5 : 0.2);
    yield;
    if (!near) {
      // air drawn backwards
      let l = 0,
        h = 0;
      const n = Math.floor(0.84 * sr);
      for (let i = 0; i < n; i++) {
        const u = i / n,
          g = Math.pow(u, 3.2);
        l += pole(180 + 2600 * u * u, sr) * (R() * 2 - 1 - l);
        h += 0.01 * (l - h);
        x[i] += (l - h) * g * 1.1 + 0.16 * g * Math.sin(TAU * (46 * k * u * 0.84 + 30 * u * u));
      }
      yield;
      const w = [58.3 * k, 61.8 * k, 87.3 * k];
      let c1 = 0,
        c2 = 0;
      for (let i = n; i < x.length; i++) {
        const s = (i - n) / sr,
          e = sst(0, 0.35, s) * Math.exp(-s / 0.9);
        let q = 0;
        for (const f of w) {
          const z = (f * (1 + ch * 0.003) * s) % 1;
          q += 2 * z - 1;
        }
        c1 += 0.035 * (q - c1);
        c2 += 0.035 * (c1 - c2);
        x[i] += c2 * e * 0.3;
      }
    }
    yield; // your ears ring after it
    for (let i = Math.floor((t0 + 0.2) * sr); i < x.length; i++) {
      const s = i / sr - t0 - 0.2;
      x[i] += (near ? 0.011 : 0.004) * sst(0, 0.3, s) * sst(D - t0 - 0.2, 0.4, s) * Math.sin(TAU * (3520 + ch * 3) * s);
    }
    out.push(x);
    yield;
  }
  let pk = 1e-6;
  for (const x of out) {
    for (let i = 0; i < x.length; i++) {
      const v = Math.abs(x[i]);
      if (v > pk) pk = v;
    }
    yield;
  }
  for (const x of out) {
    yield;
    const e = Math.floor(sr * 0.05);
    for (let i = 0; i < x.length; i++) x[i] = (x[i] / pk) * 0.95 * Math.min(1, (x.length - 1 - i) / e, i / 48);
  }
  return { ch: out, sr };
}

const SPECIAL = {
  *strike(sr, R) {
    const x = buf(sr, 5.6);
    for (let i = 0; i < 5; i++) {
      modes(x, sr, R, i * 0.56, 0.12, [
        [1800, 1, 0.03],
        [3100, 0.6, 0.02],
      ]);
      bell(x, sr, R, 0.02 + i * 0.56, i === 4 ? 0.62 : 0.36 + 0.035 * i);
      yield;
    }
    return finish(x, sr, { rms: 0.17, fo: 0.3, pres: 0.4 });
  },
  *unveil(sr, R) {
    const x = buf(sr, 1.6);
    for (let i = 0; i < 9; i++)
      hiss(x, sr, R, 0.02 + i * 0.055 * R.r(0.8, 1.2), 0.09, R.r(0.3, 0.9), 500, 5200, { atk: 0.02 });
    hiss(x, sr, R, 0, 0.7, 0.5, 700, 6500, { sus: 1, atk: 0.12, f2b: 2500 });
    yield;
    hiss(x, sr, R, 0.85, 0.16, 0.4, 150, 1500);
    thud(x, sr, 0.86, 90, 55, 0.2, 0.12);
    return finish(x, sr, { rms: 0.1 });
  },
  *collapse(sr, R) {
    const x = buf(sr, 3.6);
    for (let k = 0; k < 7; k++) {
      grit(x, sr, R, k * 0.4, 0.4, 2600, 0.8, 1600, 8500, {
        sus: 1,
        env: (u) => 1.6 * sst(0, 0.05, (k + u) / 7) * Math.exp((-3 * (k + u)) / 7),
      });
      yield;
    }
    hiss(x, sr, R, 0, 2.4, 1, 500, 7000, { sus: 1, atk: 0.04, rel: 1.9, f2b: 3500 });
    hiss(x, sr, R, 0.05, 1.4, 1.2, 60, 340, { sus: 1, atk: 0.1, rel: 1 });
    thud(x, sr, 0.28, 74, 32, 0.9, 0.5);
    yield;
    grit(x, sr, R, 1.6, 1.8, 130, 0.5, 2200, 8000);
    return finish(x, sr, { rms: 0.14 });
  },
  *rise(sr, R) {
    const x = yield* SPECIAL.collapse(sr, R);
    x.reverse();
    hiss(x, sr, R, Math.max(0, x.length / sr - 1.6), 1.5, 0.3, 70, 420, { sus: 1, atk: 1.2, rel: 0.2 });
    return finish(x, sr, { rms: 0.13 });
  },
  *moved(sr, R) {
    const x = buf(sr, 1.4),
      ex = buf(sr, 1.4);
    slip(ex, sr, R, 0, 0.62, 55, 120, 0.9);
    body(x, ex, sr, [
      [168, 0.1, 0.08],
      [390, 0.09, 0.06],
      [980, 0.06, 0.04],
      [1900, 0.03, 0.02],
    ]);
    hiss(x, sr, R, 0, 0.62, 0.6, 160, 1900, { sus: 1, atk: 0.06, rel: 0.1 });
    yield;
    thud(x, sr, 0.62, 66, 30, 1, 0.4);
    grit(x, sr, R, 0.6, 0.5, 110, 0.35, 900, 5200);
    return finish(x, sr, { rms: 0.14 });
  },
};

function* render(key, sr, seed, arg) {
  const [a, b, c, d] = key.split('/'),
    R = dice(seed),
    k = parseInt(d ?? c ?? 0, 10) || 0;
  let x;
  const one = (y) => ({ ch: [y], sr });
  switch (a) {
    case 'v': {
      const L = lines(b, c);
      return one(
        finish(
          yield* perform(WHO[b], R, sr, L[k % L.length], { arg, under: c === 'howl' ? 0.7 : c === 'pant' ? 0 : 0 }),
          sr,
          { rms: LOUD[c] || 0.12, pres: 0.9, hp: 38, fi: c === 'weep' ? 0.03 : 0.004, fo: c === 'weep' ? 0.05 : 0.025 },
        ),
      );
    }
    case 'found':
      return one(
        finish(
          yield* perform(WHO[b], R, sr, (P) => FOUND[b](P, c === '1'), {
            under: b === 'still' || b === 'veil' ? 0 : 0.45,
            air: b === 'veil' ? 0.3 : 0,
          }),
          sr,
          { rms: 0.19, pres: 0.9 },
        ),
      );
    case 'scream':
      return yield* screamOf(b, sr, R);
    case 'hit':
      return yield* hitOf(b, c === '1', sr, R);
    case 'step':
      x = buf(sr, 1.3);
      STEP[b](x, sr, R, c === '1');
      return one(finish(x, sr, { rms: 0.17, ceil: 0.95 }));
    case 'cane':
      x = buf(sr, 0.7);
      (CANE[b] || CANE.clock)(x, sr, R);
      return one(finish(x, sr, { peak: 0.9 }));
    case 'bone':
      x = buf(sr, 0.7);
      bone(x, sr, R, 0.002, 3 + R.i(0, 3));
      return one(finish(x, sr, { peak: 0.9 }));
    case 'under':
      x = buf(sr, 1.7);
      UNDER[b](x, sr, R);
      return one(finish(x, sr, { rms: 0.12 }));
    case 'p':
      return one(pstep(b, c === '0', R, sr));
    case 'door':
      x = buf(sr, DOORLEN[b]);
      {
        const g = DOOR[b](x, sr, R);
        if (g) yield* g;
      }
      return one(finish(x, sr, { rms: 0.14 }));
    case 'fx':
      x = buf(sr, FX[b].d);
      {
        const g = FX[b].f(x, sr, R, k);
        if (g) yield* g;
      }
      yield;
      return one(
        finish(
          x,
          sr,
          b === 'geiger' || b === 'tock' || b === 'drip' || b === 'switch'
            ? { peak: 0.9, fi: 0.0002 }
            : { rms: 0.14, fo: 0.12 },
        ),
      );
    case 'sp':
      return one(yield* SPECIAL[b](sr, R));
    case 'me': {
      const P = new Phrase(ME, R);
      MYBREATH[b](P);
      return one(finish(yield* sing(P.s, sr, R, { n: 24 }), sr, { rms: 0.1, pres: 0.4, hp: 90 }));
    }
    // Something in the pipes that could be words.
    case 'maybe': {
      const P = new Phrase({ ...WHO.pilgrim, n: 46, seed: seed }, R);
      P.speak(P.word(R.i(3, 5)), 84, 0.8, R.yes(0.5) ? 5 : 0, 3);
      const v = yield* sing(P.s, sr, R, { n: 46, air: 0.3 });
      x = buf(sr, v.length / sr + 1);
      x.set(v.map((q) => q * 0.25));
      const ex = x.slice();
      for (let i = 0; i < ex.length; i++) ex[i] *= 0.05;
      body(x, ex, sr, [
        [196, 0.5, 0.5],
        [311, 0.4, 0.5],
        [507, 0.3, 0.3],
      ]);
      let l = 0,
        m = 0;
      const q = pole(520, sr);
      for (let i = 0; i < x.length; i++) {
        l += q * (x[i] - l);
        m += q * (l - m);
        x[i] = m;
      }
      return one(finish(x, sr, { rms: 0.1, fo: 0.4 }));
    }
    case 'whisper': {
      const P = new Phrase({ ...WHO.veil, n: 34, gur: 0 }, R),
        w = P.word(3);
      P.speak(w, 90, 0.9, 0, 4.6).rest(0.3).speak(w, 90, 1, 0, 4.2);
      return one(finish(yield* sing(P.s, sr, R, { n: 34, air: 1 }), sr, { rms: 0.09, hp: 200 }));
    }
    case 'gc': {
      const T = 0.25,
        rate = [32, 60, 95, 135][+b];
      x = buf(sr, T + 0.02);
      const y = [0, 1, 2].map(() => {
        const z = buf(sr, 0.02);
        FX.geiger.f(z, sr, R);
        return z;
      });
      let t = 0;
      while ((t += -Math.log(1 - R() * 0.9999) / rate) < T) {
        const z = R.pick(y),
          o = Math.floor(t * sr),
          g = R.r(0.45, 0.8) * (rate > 90 ? 0.85 : 1);
        for (let i = 0; i < z.length && o + i < x.length; i++) x[o + i] += z[i] * g;
      }
      if (rate > 80) grit(x, sr, R, 0, T, rate * 3, 0.16, 2000, 6500, { sus: 1, len: 0.002 });
      for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i]) * Math.min(1, (x.length - 1 - i) / 200);
      return one(x);
    }
    case 'storm':
      return yield* thunderer(sr, R);
    case 'ir':
      return yield* roomIR(ROOM[b], sr, R);
    case 'bed':
      return yield* BED[b](sr, R);
    case 'drone':
      return yield* drone(b, sr, R);
    default:
      throw new Error('unknown sound ' + key);
  }
}
const finishAll = (g) => {
  let r;
  do r = g.next();
  while (!r.done);
  return r.value;
};

const WORKER = 'silo5-audio';
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope && self.name === WORKER) {
  self.onmessage = (e) => {
    const { id, key, sr, seed, arg } = e.data;
    try {
      const r = finishAll(render(key, sr, seed, arg));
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
/* 9. the live engine                                                    */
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
  for (const w in MINE[id] || {}) if (!COUNT[w] && w !== 'weep') v(w, MINE[id][w].length, 11);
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
  const best = () => {
    let b = null;
    for (const q of queue.values()) if (!b || q.prio < b.prio) b = q;
    return b;
  };
  let nextId = 1;
  const byId = new Map();
  function pump() {
    if (!ac) return;
    if (worker) {
      while (flight.size < 2) {
        const q = best();
        if (!q) return;
        queue.delete(q.key);
        flight.set(q.key, q);
        q.id = nextId++;
        byId.set(q.id, q);
        worker.postMessage({ id: q.id, key: q.key, sr: SR, seed: q.seed, arg: q.arg });
      }
    } else if (!slice.on) {
      slice.on = true;
      setTimeout(slice, 0);
    }
  }
  // No worker: 5 ms at a time, between frames.
  function slice() {
    const t = performance.now();
    while (performance.now() - t < 5) {
      if (!slice.g) {
        const q = best();
        if (!q) {
          slice.on = false;
          return;
        }
        queue.delete(q.key);
        flight.set(q.key, q);
        slice.q = q;
        slice.g = render(q.key, SR, q.seed, q.arg);
      }
      let r;
      try {
        r = slice.g.next();
      } catch (e) {
        flight.delete(slice.q.key);
        slice.g = null;
        if (warned++ < 5) console.warn('[audio] ' + slice.q.key, e);
        continue;
      }
      if (r.done) {
        flight.delete(slice.q.key);
        slice.g = null;
        store(slice.q.key, r.value);
      }
    }
    setTimeout(slice, 6);
  }
  function hire() {
    if (opt.noWorker || typeof Worker === 'undefined') return;
    try {
      const w = new Worker(import.meta.url, { type: 'module', name: WORKER });
      let hello = false;
      w.onmessage = (e) => {
        hello = true;
        const q = byId.get(e.data.id);
        if (!q) return;
        byId.delete(e.data.id);
        flight.delete(q.key);
        if (e.data.err) {
          if (warned++ < 5) console.warn('[audio] ' + q.key, e.data.err);
        } else {
          try {
            store(q.key, e.data);
          } catch (x) {
            if (warned++ < 5) console.warn('[audio]', x);
          }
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
    for (const s of Object.keys(PSTEP))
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
/* 10. the contract                                                      */
/* ===================================================================== */
export const AU = makeEngine();
// For audio-test.html only.
export const LAB = {
  makeEngine,
  render,
  finishAll,
  dice,
  WHO,
  IDS,
  SAY,
  MINE,
  lines,
  ROOM,
  BED,
  FX,
  DOOR,
  FLOOR,
  STEP,
  PSTEP,
  UNDER,
  repertoire,
  SPKEY,
  Throat,
  REST,
  VOW,
};
