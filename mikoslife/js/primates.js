/* THE MONKEYS AND THE APES (2026-12-27, the owner: "add more monkey types, spider monkeys, silverback gorillas, albino monkeys and all sorts of monkeys,
   tall skinny small big strong"; drawn again the same day: "i perfer more sorta cute small cartoonish simple looking characters"). One drawing for all of them:
   a huge round head (beasts2d.js, headOf) with one pale mask, on a stubby trunk with four soft limbs solved to their hands and feet, no knees, no fingers,
   one curve of a tail. A build (SP) says how long, how thick, which head (HEAD). Drawn into the people's sheet by chars2d.js (registerPrimates), in its second pass.
   A type (TYPES) is a build with its colours and its size: a build may have several (a silverback, a young one, a white one).
   Colours: 0 coat, 1 pale part, 2 second colour (saddle, cap, mane; else the blush), 3 hands and feet, 4 face, 5 the light in the eyes and the peeled banana.
   Metres; y up, z the way it faces, x its side. */
import { tool, look, headOf, boxed, boxV, bend, lobes, puff, monkeyBy, ton, PINK } from './beasts2d.js';
const PI = Math.PI, TAU = PI * 2, sn = Math.sin, cs = Math.cos;

/* rh rc: hip and chest radius, tr: trunk; au af ar al hr: arm (upper, lower, their radii, hand); lu ll lr fr fl: leg and foot; hs: head; nk: neck;
   HL HA L: on all fours, height of hips and shoulders, and how far apart; tl tt: tail, its thickness; ppm: how finely it is drawn */
const small = { rh: 0.075, rc: 0.075, tr: 0.15, au: 0.13, af: 0.13, ar: 0.032, al: 0.027, hr: 0.024, lu: 0.13, ll: 0.13, lr: 0.036, fr: 0.017, fl: 0.045, hs: 0.088, nk: 0.03, HL: 0.22, HA: 0.21, L: 0.21, tl: 0.42, tt: 0.018, er: 0.3, fw: 0.7, fh: 0.62, mz: 0.2, mw: 0.36, ppm: 150 };
const SP0 = {
  /* strong: the silverback, high in the shoulders, a crest on the skull, the grey saddle */
  mkGorilla: { cl: 'idle walk lie beat', rh: 0.27, rc: 0.34, tr: 0.4, au: 0.45, af: 0.43, ar: 0.135, al: 0.115, hr: 0.09, lu: 0.25, ll: 0.24, lr: 0.125, fr: 0.06, fl: 0.13, hs: 0.2, nk: -0.03, HL: 0.5, HA: 0.8, L: 0.6, er: 0.17, eh: 0.05, fw: 0.72, fh: 0.66, mz: 0.2, mw: 0.44, nose: 'wide', brow: 1.7, crest: 1, saddle: 1, chest: 1, darkEye: 1, eyeK: 0.72, ppm: 78 },
  mkChimp: { cl: 'idle lie', rh: 0.15, rc: 0.17, tr: 0.27, au: 0.27, af: 0.27, ar: 0.062, al: 0.052, hr: 0.045, lu: 0.18, ll: 0.18, lr: 0.066, fr: 0.034, fl: 0.08, hs: 0.135, nk: 0.02, HL: 0.36, HA: 0.45, L: 0.38, er: 0.44, eh: 0.05, fw: 0.76, fh: 0.72, mz: 0.26, mw: 0.44, brow: 1.2, nose: 'flat', beard: 0.35, ppm: 104 },
  /* long red hair, a man's wide cheeks */
  mkOrang: { cl: 'lie hang', rh: 0.23, rc: 0.24, tr: 0.36, au: 0.42, af: 0.42, ar: 0.09, al: 0.082, hr: 0.058, lu: 0.2, ll: 0.2, lr: 0.088, fr: 0.045, fl: 0.1, hs: 0.17, nk: -0.01, HL: 0.4, HA: 0.62, L: 0.46, er: 0, fw: 0.66, fh: 0.7, mz: 0.24, mw: 0.46, nose: 'flat', pads: 1, beard: 0.7, hair: 1, belly: 1, ppm: 84 },
  /* tall and thin */
  mkSpider: { cl: 'idle hang swing dangle', rh: 0.085, rc: 0.09, tr: 0.27, au: 0.3, af: 0.31, ar: 0.03, al: 0.025, hr: 0.026, lu: 0.27, ll: 0.27, lr: 0.034, fr: 0.019, fl: 0.07, hs: 0.092, nk: 0.05, HL: 0.44, HA: 0.45, L: 0.3, tl: 0.86, tt: 0.021, tcurl: 1, er: 0.22, fw: 0.66, fh: 0.62, mz: 0.2, mw: 0.36, belly: 1, ppm: 118 },
  mkGibbon: { cl: 'hang swing', rh: 0.09, rc: 0.1, tr: 0.23, au: 0.33, af: 0.34, ar: 0.034, al: 0.03, hr: 0.03, lu: 0.18, ll: 0.18, lr: 0.042, fr: 0.021, fl: 0.055, hs: 0.1, nk: 0.02, HL: 0.33, HA: 0.42, L: 0.26, er: 0, fw: 0.62, fh: 0.58, ring: 1.3, mz: 0.12, mw: 0.34, darkEye: 1, ppm: 118 },
  /* on the ground: the long faces */
  mkMandrill: { cl: 'idle walk', rh: 0.145, rc: 0.17, tr: 0.25, au: 0.21, af: 0.2, ar: 0.062, al: 0.05, hr: 0.036, lu: 0.19, ll: 0.18, lr: 0.066, fr: 0.028, fl: 0.07, hs: 0.128, nk: 0.03, HL: 0.36, HA: 0.38, L: 0.36, tl: 0.08, tt: 0.025, er: 0.24, fw: 0.6, fh: 0.6, mz: 0.62, mw: 0.36, stripe: 1, beard: 0.75, ruff: 1, brow: 1.3, rump: 1, belly: 1, ppm: 104 },
  mkBaboon: { cl: 'idle walk', rh: 0.13, rc: 0.155, tr: 0.25, au: 0.22, af: 0.21, ar: 0.054, al: 0.042, hr: 0.034, lu: 0.2, ll: 0.19, lr: 0.056, fr: 0.026, fl: 0.07, hs: 0.118, nk: 0.035, HL: 0.37, HA: 0.4, L: 0.36, tl: 0.42, tt: 0.021, tup: 1, er: 0.26, fw: 0.62, fh: 0.6, mz: 0.66, mw: 0.33, mane: 1.75, brow: 1.3, rump: 1, ppm: 104 },
  /* the round ones: snow macaques, and every plain monkey */
  mkMacaque: { cl: 'idle walk lie dangle', ...small, rh: 0.108, rc: 0.11, tr: 0.19, au: 0.16, af: 0.15, ar: 0.045, al: 0.037, hr: 0.028, lu: 0.15, ll: 0.14, lr: 0.05, fr: 0.021, fl: 0.055, hs: 0.112, HL: 0.27, HA: 0.27, L: 0.27, tl: 0.1, tt: 0.028, er: 0.27, ruff: 1, fw: 0.68, fh: 0.68, mz: 0.22, mw: 0.38, belly: 1, ppm: 124 },
  mkCapuchin: { cl: 'idle dangle', ...small, headcap: 1, ring: 1.36, belly: 1, tcurl: 1 },
  mkHowler: { cl: 'howl', ...small, rh: 0.1, rc: 0.115, tr: 0.19, au: 0.18, af: 0.17, ar: 0.044, al: 0.036, lu: 0.15, ll: 0.15, lr: 0.045, hs: 0.104, HL: 0.27, HA: 0.29, L: 0.27, tl: 0.5, tt: 0.024, tcurl: 1, er: 0.2, beard: 0.95, mz: 0.26, mw: 0.4, darkEye: 1, ppm: 124 },
  /* black, with a white cape and a white plume of a tail */
  mkColobus: { cl: 'dangle', ...small, rh: 0.098, rc: 0.1, tr: 0.21, au: 0.17, af: 0.16, ar: 0.039, al: 0.032, lu: 0.17, ll: 0.16, lr: 0.044, hs: 0.1, HL: 0.29, HA: 0.29, L: 0.27, tl: 0.56, tt: 0.018, tuft: 0.062, er: 0.2, ring: 1.42, headcap: 1, cape: 1, darkEye: 1, ppm: 122 },
  /* the big nose and the round belly */
  mkProboscis: { cl: 'dangle', ...small, rh: 0.15, rc: 0.12, tr: 0.23, au: 0.2, af: 0.2, ar: 0.044, al: 0.037, hr: 0.03, lu: 0.18, ll: 0.18, lr: 0.05, fr: 0.022, fl: 0.065, hs: 0.115, HL: 0.33, HA: 0.35, L: 0.3, tl: 0.5, tt: 0.021, er: 0.2, headcap: 1, belly: 1.25, mz: 0.1, mw: 0.36, nose: 'long', beard: 0.35, ppm: 116 },
  /* gold, with a blue face and hardly a nose */
  mkSnub: { cl: 'dangle', ...small, rh: 0.115, rc: 0.12, tr: 0.2, au: 0.17, af: 0.16, ar: 0.052, al: 0.042, lu: 0.15, ll: 0.15, lr: 0.052, hs: 0.115, HL: 0.29, HA: 0.29, L: 0.27, tl: 0.42, tt: 0.03, er: 0, mane: 1.38, fw: 0.72, fh: 0.66, mz: 0.1, mw: 0.4, nose: 'snub', belly: 1, ppm: 120 },
  /* the tiny ones, no bigger than a squirrel */
  mkCotton: { cl: 'idle', ...small, rh: 0.05, rc: 0.048, tr: 0.1, au: 0.08, af: 0.08, ar: 0.02, al: 0.017, hr: 0.015, lu: 0.085, ll: 0.085, lr: 0.024, fr: 0.011, fl: 0.03, hs: 0.064, nk: 0.018, HL: 0.14, HA: 0.13, L: 0.14, tl: 0.3, tt: 0.013, er: 0.3, plume: 1, mz: 0.12, mw: 0.32, belly: 1, darkEye: 1, ppm: 200 },
  mkLion: { cl: 'dangle', ...small, rh: 0.05, rc: 0.05, tr: 0.1, au: 0.085, af: 0.08, ar: 0.021, al: 0.018, hr: 0.015, lu: 0.085, ll: 0.085, lr: 0.024, fr: 0.011, fl: 0.03, hs: 0.06, nk: 0.02, HL: 0.14, HA: 0.135, L: 0.14, tl: 0.3, tt: 0.015, er: 0, mane: 1.7, mz: 0.12, mw: 0.32, darkEye: 1, ppm: 200 },
  mkEmperor: { cl: 'idle', ...small, rh: 0.05, rc: 0.048, tr: 0.1, au: 0.08, af: 0.08, ar: 0.02, al: 0.017, hr: 0.015, lu: 0.085, ll: 0.085, lr: 0.024, fr: 0.011, fl: 0.03, hs: 0.06, nk: 0.018, HL: 0.14, HA: 0.13, L: 0.14, tl: 0.32, tt: 0.013, er: 0.26, stache: 1, mz: 0.12, mw: 0.32, darkEye: 1, ppm: 200 },
};

/* from the measured animal to the small round one: a head half as big again, a short trunk, short thick limbs. big: how much of its strength it keeps */
const cute = (p, k) => { const g = p.big || 0, o = { ...p }; o.hs *= p.hk || 1.62; o.tr *= 0.68 + 0.14 * g; o.rh *= 1.02; o.rc *= 0.93 + 0.04 * g; o.nk = -o.hs * (0.2 + 0.05 * g); o.HL *= 0.76 + 0.12 * g; o.HA *= 0.76 + 0.12 * g; o.L *= 0.86; o.lu = o.ll = Math.max(p.lu * 0.66, o.HL * 0.56); o.au *= 0.8; o.af *= 0.8; o.ar *= 1.42 - 0.4 * g; o.al *= 1.5 - 0.42 * g; o.lr *= 1.3 - 0.2 * g; o.hr = o.al * 1.04; o.fr = o.lr * 0.74; o.fl *= 0.62; if (p.tt) o.tt *= 1.45; if (p.tl) o.tl *= 0.92; if (p.slim) { o.L *= 1.22; o.ar *= 0.84; o.al *= 0.86; o.hr *= 0.9; o.lr *= 0.86; o.fr *= 0.86; o.tr *= 1.25; o.au *= 1.06; o.af *= 1.06; o.lu *= 1.25; o.ll *= 1.25; o.tt *= 0.85; } o.ppm = Math.round(p.ppm * 1.08); o.h = HEAD[k]; return o; };

/* the heads: u across, v up, 1: half the width */
const EARS = (r = 0.3, v = -0.06, x = 0.98) => ({ t: 'round', b: [x, v, -0.06], r: [r, r * 1.04, 0.13], c: 0, inn: 4 }), MUZ = (z = 0.7, w = 0.42) => [0, -0.36, z, w, 0.29, 0.3];
const FACE = lobes(0.24, 0.02, 0.76, 0.38), RING = lobes(0.42, 0.2, 0.94, 0.42), base = { mz: MUZ(), nw: 0.085, nv: -0.17, mv: -0.37, mw: 0.19, eu: 0.44, ev: -0.02, er: 0.14, blush: [0.58, -0.3, 0.14], bc: 2 };
/* a mane: a soft cloud behind the face, over the head from behind */
const mane = (r, n, c = 2, v = -0.02) => { const f = a => { const q = tool().NP(), k = 0.86 + 0.14 * Math.abs(a.cf); puff(q, a.pt([0, v, -0.32]), a.hs * r * k, n, a.hs * r * 0.94); tool().part(q, c, { sh: 1 }); }; return { pre: a => { if (a.cf > -0.3) f(a); }, post: a => { if (a.cf <= -0.3) f(a); } }; };
const tuft = (c, L, r) => a => { const { NP, part, cap, partX, circ } = tool(), q = NP(); for (const [u, v, u2, v2, k] of L) cap(q, a.pt([u, v, -0.05]), a.hs * r, a.pt([u2, v2, -0.12]), a.hs * r * (k || 0.5)); partX(q, c, { sh: 0.6 }, circ(NP(), a.pt([0, 0.4, 0]), a.hs * 0.42), a.qs); };
/* a beard under the chin, drawn before the head */
const beard = (c, l, w = 0.62) => a => { if (a.cf < -0.4 || a.J.prone) return; const q = tool().NP(); a.loft(q, [[0, -0.42, 0.34, w, 0.34, 0.34], [0, -0.62 - l * 0.5, 0.34, w * 0.72, 0.3, 0.28], [0, -0.8 - l, 0.32, w * 0.2, 0.12, 0.12]]); tool().part(q, c, { sh: 0.8 }); };
const HEAD = {
  mkGorilla: { ...base, shape: [[0, 0.42, -0.2, 0.62, 0.66, 0.6], [0, 0.1, -0.04, 0.88, 0.76, 0.82], [0, -0.16, 0, 1, 0.72, 0.86]], mz: MUZ(0.74, 0.5), ear: EARS(0.17, 0.02, 0.96), masks: [{ c: 4, p: lobes(0.2, 0.02, 0.8, 0.4) }], nw: 0.2, nh: 0.085, nv: -0.2, er: 0.125, blush: null },
  mkChimp: { ...base, ear: EARS(0.42, 0.04, 1.06), masks: [{ c: 4, p: FACE }, { c: 1, p: [[0, -0.6], [0.3, -0.58], [0.44, -0.72], [0.4, -1.1], [0, -1.15]] }], mz: MUZ(0.76, 0.46) },
  mkOrang: { ...base, shape: [[0, 0.16, -0.04, 0.84, 0.8, 0.8], [0, -0.1, 0.02, 1.06, 0.78, 0.8]], masks: [{ c: 2, p: [[0, 0.3], [0.4, 0.5], [0.8, 0.42], [1.2, 0], [1.1, -0.6], [0.5, -0.95], [0, -1]] }, { c: 4, p: lobes(0.26, 0.04, 0.64, 0.34) }], blush: null, pre: beard(1, 0.3, 0.56), post: tuft(0, [[-0.1, 0.72, -0.26, 1.1], [0.1, 0.72, 0.26, 1.1], [0, 0.76, 0, 1.2]], 0.17) },
  mkSpider: { ...base, ear: EARS(0.24), masks: [{ c: 4, p: lobes(0.24, 0.0, 0.68, 0.38) }], post: tuft(0, [[-0.08, 0.74, -0.12, 1.02], [0.08, 0.74, 0.16, 1.0]], 0.13) },
  mkGibbon: { ...base, masks: [{ c: 1, p: RING }, { c: 4, p: lobes(0.22, 0.04, 0.7, 0.38) }], pre: a => { const q = tool().NP(); puff(q, a.pt([0, 0.05, -0.12]), a.hs * 1.02, 9, a.hs * 0.94); tool().part(q, 0, { sh: 0.8 }); } },
  mkMandrill: { ...base, mz: MUZ(0.94, 0.42), ear: EARS(0.22, 0.04), masks: [{ c: 4, p: FACE }, { c: 2, on: 1, p: [[0, 0.24], [0.09, 0.18], [0.12, -0.06], [0.2, -0.2], [0.12, -0.32], [0, -0.33]] }], blush: null, nc: 2, nw: 0.13, pre: beard(1, 0.2, 0.7), cap: { c: 0, p: [[0, 1.2], [0.1, 1.2], [0, 1]] }, marks: a => { const g = tool().NP(); for (const e of [-1, 1]) { const p = a.F(e * 0.24, -0.1), b = a.F(e * 0.34, -0.3); if (b[2] < 0.05) continue; g.moveTo(p[0], p[1]); g.lineTo(b[0], b[1]); } tool().inkL(g, a.K * 0.5); } },
  mkBaboon: { ...base, mz: MUZ(0.92, 0.4), ear: EARS(0.22, 0.08), masks: [{ c: 4, p: FACE }], blush: null, nw: 0.11, ...mane(1.27, 10) },
  mkMacaque: { ...base, ear: EARS(0.3), masks: [{ c: 1, p: RING }, { c: 4, p: FACE }] },
  mkCapuchin: { ...base, ear: EARS(0.28), masks: [{ c: 1, p: RING }, { c: 4, p: lobes(0.2, 0.02, 0.66, 0.38) }], blush: null, cap: { c: 2, p: [[0, 0.3], [0.2, 0.5], [0.6, 0.62], [1.2, 0.36], [1.2, 1.3], [0, 1.4]] } },
  mkHowler: { ...base, ear: EARS(0.2), masks: [{ c: 4, p: FACE }], pre: beard(1, 0.42, 0.78), mz: MUZ(0.76, 0.44) },
  mkColobus: { ...base, masks: [{ c: 1, p: lobes(0.42, 0.28, 1.3, 0.5, 0.1) }, { c: 4, p: lobes(0.2, 0.04, 0.64, 0.36) }], blush: null, pre: a => { const q = tool().NP(); for (const e of [-1, 1]) a.loft(q, [[e * 0.74, -0.1, -0.04, 0.3, 0.4, 0.3], [e * 1.06, -0.56, -0.08, 0.15, 0.15, 0.15]]); tool().part(q, 1, { sh: 0.5 }); } },
  mkProboscis: { ...base, ear: EARS(0.22), masks: [{ c: 4, p: FACE }, { c: 1, p: [[0, -0.7], [0.36, -0.64], [0.7, -0.5], [0.66, -1.1], [0, -1.2]] }], blush: null, cap: { c: 2, p: [[0, 0.34], [0.3, 0.42], [0.7, 0.4], [1.2, 0.1], [1.2, 1.3], [0, 1.4]] }, nw: 0, mz: MUZ(0.6, 0.36), mv: -0.52, mouth: 0, post: a => { if (a.cf < -0.55) return; const { NP, part, inkF, circ } = tool(), q = NP(); a.loft(q, [[0, 0.0, 0.86, 0.12, 0.12, 0.12], [0, -0.3, 1.06, 0.21, 0.24, 0.2]]); part(q, 4, { sh: 0.8, ink: a.K * 0.8 }); const g = NP(); for (const e of [-1, 1]) { const p = a.pt([e * 0.2, -0.62, 0.9]); if (p[2] < 0) continue; const m = a.pt([0, -0.58, 0.95]); g.moveTo(m[0], m[1]); g.quadraticCurveTo((m[0] + p[0]) / 2, m[1] - a.hs * 0.09, p[0], p[1]); } tool().inkL(g, a.K * 0.7); } },
  mkSnub: { ...base, masks: [{ c: 1, p: RING }, { c: 4, p: FACE }], mz: MUZ(0.66, 0.44), mzc: 1, nw: 0.07, nv: -0.1, blush: null, ...mane(1.2, 9) },
  mkCotton: { ...base, ear: EARS(0.26), masks: [{ c: 4, p: FACE }], post: tuft(1, [[0, 0.5, -0.62, 1.12], [0, 0.55, 0.62, 1.12], [0, 0.6, -0.34, 1.42], [0, 0.6, 0.34, 1.42], [0, 0.6, 0, 1.55]], 0.24) },
  mkLion: { ...base, masks: [{ c: 4, p: lobes(0.24, 0.04, 0.7, 0.38) }], blush: null, ...mane(1.27, 11) },
  mkEmperor: { ...base, ear: EARS(0.28), masks: [{ c: 4, p: FACE }], mouth: 0, post: a => { if (a.cf < -0.3) return; const T = tool(), q = T.NP(), I = p => p; for (const e of [-1, 1]) if (a.sf < 0.5 || e * a.sf > 0 || a.cf > 0.4) bend(q, [[0, -0.3, 0.98], [e * 0.4, -0.36, 0.92], [e * 0.76, -0.66, 0.74], [e * 0.84, -1.12, 0.66]].map(p => a.pt(p)), [0.1, 0.13, 0.11, 0.045].map(r => r * a.hs), I); T.part(q, 1, { sh: 0.4, ink: a.K * 0.8 }); } },
};
const BIG = { mkGorilla: 1, mkOrang: 0.8, mkChimp: 0.4 }, HK = { mkGorilla: 1.42, mkOrang: 1.42, mkChimp: 1.5, mkCotton: 1.42, mkLion: 1.4, mkEmperor: 1.42 };
export const SP = Object.fromEntries(Object.entries(SP0).map(([k, p]) => [k, cute({ ...p, big: BIG[k], slim: k === 'mkSpider' || k === 'mkGibbon', hk: HK[k] }, k)]));

/* the types: [build, size, colours 0 to 5, what it is called] */
export const TYPES = {
  silverback: ['mkGorilla', 1.0, [0x2b2b31, 0x3b3a40, 0xaeb0b6, 0x222126, 0x958d95, 0xf4dfb8], 'Silverback gorilla'],
  gorilla: ['mkGorilla', 0.76, [0x35333a, 0x45434a, 0x35333a, 0x26252a, 0xa1989e, 0xf4dfb8], 'Gorilla'],
  whitegorilla: ['mkGorilla', 0.84, [0xf0ebe2, 0xf4cfc4, 0xffffff, 0xeeb6ac, 0xf2bfb4, 0xffd8d8], 'White gorilla'],
  chimp: ['mkChimp', 1.0, [0x2c2828, 0xcbbfae, 0x2c2828, 0x5a4840, 0xe0b898, 0xf6f4ee], 'Chimpanzee'],
  orang: ['mkOrang', 1.0, [0xbb5520, 0xda8038, 0x8a6254, 0x5c4038, 0xd2aa92, 0xf6f4ee], 'Orangutan'],
  spider: ['mkSpider', 1.0, [0x2a2628, 0x5c4c42, 0x2a2628, 0x1c1a1c, 0xc48a7c, 0xf6f4ee], 'Black spider monkey'],
  spiderred: ['mkSpider', 0.95, [0x9c5228, 0xe2bc88, 0x9c5228, 0x3a2620, 0xd49c88, 0xf6f4ee], 'Red spider monkey'],
  gibbon: ['mkGibbon', 1.0, [0xdcb47c, 0xfbf6ec, 0xdcb47c, 0x3a3230, 0x8d7c74, 0xf6ead0], 'White-handed gibbon'],
  gibbonblack: ['mkGibbon', 0.97, [0x2c282a, 0xf4efe6, 0x2c282a, 0xf4efe6, 0x8d7c74, 0xf6ead0], 'Black gibbon'],
  mandrill: ['mkMandrill', 1.0, [0x6a6440, 0xe6b63e, 0xe2503e, 0x3a3230, 0x5a92d8, 0xf6f4ee], 'Mandrill'],
  baboon: ['mkBaboon', 1.0, [0xa29a92, 0xc8c2ba, 0xd6d2cc, 0x5a4a44, 0xe29a92, 0xf6f4ee], 'Hamadryas baboon'],
  gelada: ['mkBaboon', 0.95, [0x7c5838, 0xb0845a, 0x5c3e28, 0x2e2422, 0xc88e80, 0xf6f4ee], 'Gelada'],
  snow: ['mkMacaque', 1.0, [0xb2a694, 0xe0d8ca, 0xb2a694, 0x7a5a50, 0xe2786c, 0xf6f4ee], 'Snow monkey'],
  albino: ['mkMacaque', 0.96, [0xfaf6f0, 0xffffff, 0xfaf6f0, 0xf4b8b0, 0xf8c4bc, 0xff9ab0], 'Albino macaque'],
  capuchin: ['mkCapuchin', 1.0, [0x8c6844, 0xf2e2c6, 0x3c2c24, 0x3a2c26, 0xecb99c, 0xf6f4ee], 'Capuchin'],
  squirrelmonkey: ['mkCapuchin', 0.72, [0xc0a040, 0xfbf6ea, 0x4c4a40, 0xeeac2e, 0xf2d0b4, 0xf6f4ee], 'Squirrel monkey'],
  albinocapuchin: ['mkCapuchin', 0.95, [0xfbf8f2, 0xffffff, 0xf2ece2, 0xf4b8b0, 0xf8c8c0, 0xff9ab0], 'Albino capuchin'],
  howler: ['mkHowler', 1.0, [0xa8481e, 0xcf7030, 0xa8481e, 0x2e2422, 0x9a7466, 0xf6ead0], 'Red howler'],
  colobus: ['mkColobus', 1.0, [0x26242a, 0xfaf8f4, 0x26242a, 0x1c1a1e, 0x8e8792, 0xf6ead0], 'Colobus'],
  proboscis: ['mkProboscis', 1.0, [0xcf9450, 0xf2e2c2, 0xa04c24, 0x8a7a70, 0xe8a888, 0xf6f4ee], 'Proboscis monkey'],
  snub: ['mkSnub', 1.0, [0xd88426, 0xf8d694, 0xeea032, 0x5c4a42, 0x8cbce4, 0xf6f4ee], 'Golden snub-nosed monkey'],
  cotton: ['mkCotton', 1.1, [0x8c6c4c, 0xfcfaf4, 0x8c6c4c, 0x4a3a32, 0x9c867c, 0xf6ead0], 'Cotton-top tamarin'],
  goldlion: ['mkLion', 1.1, [0xf0902a, 0xf8b050, 0xf27a1c, 0x6a4630, 0xc09a90, 0xf6ead0], 'Golden lion tamarin'],
  emperor: ['mkEmperor', 1.1, [0x84807c, 0xfcfaf4, 0x84807c, 0x3a3432, 0x978983, 0xf6ead0], 'Emperor tamarin'],
};
/* what a Body asks for (people.js): new Body(r, bodyOf('gibbon')) */
export const primate = (k, s = 1) => { const t = TYPES[k]; return { kit: t[0], scarf: false, s: t[1] * s, look: { a: [0, 0, t[2][0]], b: [0, 0, 0], pal: t[2] } }; };
/* how much room it takes sitting, and how tall it sits */
export const roomOf = k => { const t = TYPES[k], p = SP[t[0]]; return [(p.rc * 1.2 + p.fl) * t[1], (p.rh * 0.93 + p.tr + p.rc * 0.72 + p.nk + p.hs * 1.7) * t[1]]; };

/* ---------------------------------------------------------------- how it holds itself: everything a pose sets is in metres of its own build */
function poses(sp) { const R = sp, big = sp.big > 0.6, reach = R.au + R.af, sideH = R.rc * 0.82;
  const sit = (o = {}) => { const hip = [0, R.rh * 0.93, 0], ch = [0, hip[1] + R.tr + (o.br || 0), o.lean ?? 0.02], hy = R.rc * 0.72 + R.nk + R.hs * 0.8;
    return { hip, ch, hd: [0, ch[1] + hy, ch[2] + R.rc * 0.2 + (o.hz || 0)], foot: e => [e * (R.rh * 0.86 + 0.01), R.lr * 0.92, R.rh * 0.8 + R.lu * 0.42], kp: e => [e * 0.6, 0.7, 0.5],
      hand: e => big ? [e * (R.rc * 1.08), R.hr, R.rh * 0.62 + R.lu * 0.3] : [e * R.rh * 0.62, hip[1] + R.rh * 0.42, R.rh * 0.98 + R.lu * 0.1], ep: e => sp.slim ? [e * 0.35, -0.7, -0.6] : [e * 1, -0.25, -0.35], ...o }; };
  const all4 = (o = {}) => { const u = o.u, A = Math.min(R.HL, R.HA) * 0.34, W = f => { if (u === undefined) return [0, 0]; const p = (u + f) * TAU; return [A * sn(p), A * 0.42 * Math.max(0, cs(p))]; }, b = o.bob || 0, hip = [0, R.HL + b, -R.L / 2], ch = [0, R.HA + b, R.L / 2];
    const foot = e => { const [z, y] = W(e > 0 ? 0 : 0.5); return [e * R.rh * 0.55, R.lr * 0.9 + y, hip[2] + z]; }, hand = e => { const [z, y] = W(e > 0 ? 0.58 : 0.08); return [e * sideH * 0.85, R.hr * 0.9 + y, ch[2] + R.rc * 0.15 + z]; };
    return { q: 1, hip, ch, hd: [0, ch[1] + R.rc * 0.4 + R.hs * 0.42 + (o.up || 0), ch[2] + R.rc * 0.5 + R.hs * 0.5], foot, hand, kp: e => [e * 0.2, 0, 1], ep: e => [e * 0.35, 0, -1], ...o }; };
  /* from a bar over its head: the bar is at 0 */
  const hang = (a, o = {}) => { const rot = p => [p[0] * cs(a) - p[1] * sn(a), p[0] * sn(a) + p[1] * cs(a), p[2]], top = reach * 0.93, wx = Math.max(R.rc * 1.05, R.hs * 0.98), ch = rot([o.one ? sideH * 0.75 : 0, -top - R.rc * 0.25, 0]), hip = rot([o.one ? sideH * 0.5 : 0, -top - R.rc * 0.25 - R.tr, -0.02]);
    return { h: 1, hip, ch, hd: rot([o.one ? sideH * 0.8 : 0, -top - R.rc * 0.25 + R.rc * 0.62 + R.nk + R.hs * 0.72, R.rc * 0.25]), foot: e => rot([e * R.rh * 1.0 + (o.one ? 0.03 : 0), -top - R.rc * 0.25 - R.tr - (R.lu + R.ll) * (e > 0 ? 0.68 : 0.82), R.lu * 0.35]), kp: e => [e * 0.55, 0.1, 1],
      hand: e => o.one && e > 0 ? rot([sideH * 1.9, -top - R.rc * 0.8 - R.au * 0.5, R.af * 0.55]) : [o.one ? 0 : e * wx, -R.hr * 0.3, 0], ep: e => [e * 1, -0.3, 0.1], roll: a * 0.8, ...o }; };
  const c = {
    sit: { n: 2, dur: 3.4, f: u => sit(u < 0.5 ? {} : { br: 0.012 * R.tr / 0.2, ns: 1 }) },
    eat: { n: 2, dur: 1.3, f: u => { const J = sit({ lean: 0.03 }), h = J.hand, H = J.hd, d = u < 0.5 ? 0 : R.hs * 0.16, r = Math.max(0.013, R.hr * 0.46), m = [R.hs * 0.05, H[1] - R.hs * 0.42 - d - r * 1.6, H[2] + R.hs * 0.98]; return { ...J, hand: e => e > 0 ? [R.hs * 0.12, H[1] - R.hs * 0.62 - d - r * 2.4 - R.hr * 0.5, H[2] + R.hs * 0.78] : h(e), food: m, jaw: u < 0.5 ? 0.5 : 0, front: 1 }; } },
    groom: { n: 2, dur: 0.9, f: u => { const J = sit({ lean: 0.04, nod: 0.22 }); return { ...J, hd: add3(J.hd, [0, -R.hs * 0.04, R.hs * 0.06]), hand: e => [e * R.rh * 0.42, J.hip[1] + R.rh * (0.55 + (u < 0.5 ? e : -e) * 0.14), R.rh * 1.1] }; } },
    idle: { n: 1, f: () => all4() },
    walk: { n: 6, dur: 1, f: u => all4({ u, bob: 0.012 * R.HA * cs(u * TAU * 2), nod: 0.03 * sn(u * TAU * 2) }) },
    bark: { n: 2, dur: 0.6, f: u => all4({ jaw: u < 0.5 ? 1 : 0.15, up: u < 0.5 ? R.hs * 0.08 : 0 }) },
    lie: { n: 1, f: () => { const hip = [0, R.rh * 0.86, -R.tr * 0.7], ch = [0, R.rc * 0.88, R.tr * 0.42], hd = [0, R.hs * 0.74 + R.hr * 0.5, ch[2] + R.rc * 0.5 + R.hs * 0.42]; return { prone: 1, hip, ch, hd, nod: 0.05, roll: 0.09, foot: e => [e * R.rh * 0.9, R.lr * 0.9, hip[2] - R.rh * 0.5 - R.lu * 0.7], kp: e => [e, 0, 0], hand: e => [e * R.hs * 0.62, R.hr * 0.95, hd[2] + R.hs * 0.5], ep: e => [e * 1.4, 0, 0] }; } },
    dangle: { n: 2, dur: 1.6, f: u => { const J = sit({ lean: 0 }); return { ...J, dg: 1, foot: e => [e * R.rh * 0.62, -(R.lu + R.ll) * 0.5, R.rh * 0.85 + R.lu * 0.3 + (u < 0.5 ? e : -e) * R.ll * 0.22], kp: e => [e * 0.15, 0.6, 1] }; } } };
  { c.hang = { n: 4, dur: 2.4, f: u => hang(0.2 * sn(u * TAU), { nod: 0.05 }) }; c.swing = { n: 4, dur: 2.0, f: u => hang(0.42 * sn(u * TAU), { one: 1 }) }; }
  { /* up on its legs, both fists on the chest in turn */const up = (l, o) => { const hip = [0, R.lu + R.ll * 0.86, -0.02], ch = [0, hip[1] + R.tr * 1.02, 0.06]; return { hip, ch, hd: [0, ch[1] + R.rc * 0.72 + R.nk + R.hs * 0.8, ch[2] + R.rc * 0.25], foot: e => [e * R.rh * 0.8, R.lr * 0.92, 0], kp: e => [e * 0.6, 0, 1], hand: e => (e > 0) === l ? [e * R.rc * 0.4, ch[1] - R.rc * 0.3, ch[2] + R.rc * 1.0] : [e * R.rc * 1.45, ch[1] - R.rc * 0.05, ch[2] + R.rc * 0.9], ep: e => [e * 1.5, 0.35, 0], front: 1, beat: 1, jaw: 0.9, nod: -0.12, ...o }; };
    c.beat = { n: 2, dur: 0.24, f: u => up(u < 0.5) }; c.stand = { n: 1, f: () => ({ ...up(true), hand: e => [e * (R.rc * 1.25), R.lu + R.ll * 0.7, 0.12], front: 0, jaw: 0, ep: e => [e * 1.2, 0, -0.6] }) }; }
  c.howl = { n: 2, dur: 0.7, f: u => { const J = sit({ lean: 0.03 }); return { ...J, nod: -0.4, hd: add3(J.hd, [0, R.hs * 0.06, 0]), jaw: u < 0.5 ? 1.25 : 0.9 }; } };
  return c; }
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* the tail, ten points: trailing on the ground when it sits, up or out when it walks, hanging when it hangs */
function tailOf(J, sp) { const { hip, ch } = J; if (!J.h && !J.q) { /* sitting, lying: round its side and up; over an edge: down, with a hook */const B = J.prone ? [0, hip[1] + sp.rh * 0.35, hip[2] - sp.rh * 0.75] : [0, hip[1] - sp.rh * 0.35, hip[2] - sp.rh * 0.8], l = sp.tl, y = sp.tt, up = Math.max(y, B[1]); if (l < sp.rh * 1.4) return Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [B[0], B[1] + l * 0.55 * t * t, B[2] - l * 0.8 * t]; });
    const K = J.dg ? [B, [l * 0.03, up - l * 0.1, B[2] - l * 0.14], [l * 0.06, -l * 0.3, B[2] - l * 0.17], [l * 0.08, -l * 0.56, B[2] - l * 0.12], [l * 0.1, -l * 0.6, B[2] + l * 0.03]] : [B, [l * 0.13, y, B[2] - l * 0.19], [l * 0.37, y, B[2] - l * 0.2], [l * 0.52, y + l * 0.14, B[2] - l * 0.16], [l * 0.47, y + l * 0.31, B[2] - l * 0.14]], ix = [0, 2, 4, 6, 9]; return Array.from({ length: 10 }, (_, i) => { let k = 0; while (k < 3 && ix[k + 1] < i) k++; const f = (i - ix[k]) / (ix[k + 1] - ix[k]); return [0, 1, 2].map(a => K[k][a] + (K[k + 1][a] - K[k][a]) * f); }); }
  const d = [ch[0] - hip[0], ch[1] - hip[1], ch[2] - hip[2]], l = Math.hypot(...d) || 1, ax = d.map(v => v / l), dl = Math.hypot(ax[2], ax[1]) || 1, dor = [0, ax[2] / dl, -ax[1] / dl], b = [0, 1, 2].map(i => hip[i] - ax[i] * sp.rh * 0.45 + dor[i] * sp.rh * 0.6), t = [b], n = 9, w = J.h ? 0 : 1, seg = sp.tl / n; let a = J.h ? -1.2 : J.q ? (sp.tup ? 0.75 : 0.35) : -0.5, p = b;
  for (let i = 0; i < n; i++) { const u = i / n; if (J.h) a += 0.1; else if (J.q) a += sp.tcurl ? 0.1 + u * 0.62 : sp.tup ? -0.34 : -0.1; else a += b[1] + (p[1] - b[1]) < sp.tt * 2.2 ? (a < 0 ? 0.6 : 0.05) : 0; const side = J.q ? 0.05 : 0.45 + u * 1.1; p = add3(p, [seg * sn(side) * (J.q ? 0.3 : 0.8), seg * sn(a), -seg * cs(a) * (J.q ? 1 : cs(side) * w + (1 - w))]); if (!J.h && p[1] < sp.tt && !J.dg) p[1] = sp.tt; t.push(p); } return t; }

/* ---------------------------------------------------------------- the drawing */
export function drawPrimate(J, th, sp) { const T = tool(), { NP, cap, circ, ell, part, partX, sub, ik2 } = T; T.setInk(T.ink() * (sp.ppm > 150 ? 0.92 : 1)); const V = look(th), { P, Z, c, s, loft } = V, L = [], { hip, ch } = J, side = Math.abs(s) > 0.3, near = s > 0 ? 1 : -1;
  const d0 = [ch[0] - hip[0], ch[1] - hip[1], ch[2] - hip[2]], l0 = Math.hypot(...d0) || 1, ax = d0.map(v => v / l0), dl = Math.hypot(ax[2], ax[1]) || 1, dor = [0, ax[2] / dl, -ax[1] / dl], D = (p, k) => add3(p, dor.map(v => v * k)), back = Z(dor), mx = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
  const rh = sp.rh, rc = sp.rc, tum = sp.belly > 1 ? sp.belly : 1, B = [[D(hip, tum > 1 ? -rh * 0.16 : 0), [rh * tum * 0.96, rh * tum * 0.94, rh * tum * 0.94]], [ch, [rc, rc * 0.98, rc * 0.95]]], trunk = () => loft(NP(), B), bot = c < -0.2;
  /* the tail: from the spine, one clean curve */
  if (sp.tl) { const t = tailOf(J, sp), pts = [0, 2, 4, 6, 9].map(i => t[i]), f = sp.tuft; L.push([bot ? 0.5 * rh + 0.02 : side ? -rh : -2, () => { const r = sp.tt, q = bend(NP(), pts, f ? [r, r, r * 0.95, f * 0.8, f * 0.72] : [r, r, r, r * 0.95, r * 0.85], P); if (bot) partX(q, 0, { sh: 0.5 }, circ(NP(), P(pts[0]), r * 1.6), trunk()); else part(q, 0, { sh: 0.5 }); if (f) sub(cap(cap(NP(), P(mx(pts[2], pts[3], 0.6)), f * 1.2, P(pts[3]), f * 1.3), P(pts[3]), f * 1.3, P(pts[4]), f * 1.3), 1, q); }]); }
  for (const e of [1, -1]) { const isN = side && e === near;
    /* a leg: a soft stub and its foot, in one */
    { const at = add3(hip, [e * rh * 0.5, -rh * 0.16, 0]), [k, p] = ik2(at, J.foot(e), sp.lu, sp.ll, J.kp(e)), m = mx(k, mx(at, p, 0.5), J.q ? 0.72 : 0.24), dn = J.h ? [e * 0.1, -0.75, 0.6] : J.prone ? [e * 0.2, 0.1, -1] : [e * 0.22, J.q ? 0 : 0.45, 1], n = Math.hypot(...dn), tip = add3(p, dn.map(v => v / n * sp.fl));
      const z = J.q ? (side ? (isN ? 0.3 : -0.5) : c > 0 ? -0.4 : 0.3) : side ? (isN ? 0.4 : c > 0.3 && !J.prone ? 0.2 : -0.5) : c > 0 ? (J.prone ? -0.4 : 0.4) : J.prone ? 0.4 : -0.4;
      L.push([z, () => { const q = NP(), r = sp.lr; bend(q, [at, m, p], [r * 1.12, r * 1.04, r * 0.9], P); cap(q, P(p), r * 0.9, P(tip), r * 0.86); if (z > 0 && !(c > 0.2 && !isN && side)) partX(q, 0, { sh: 0.6 }, circ(NP(), P(at), r * 1.9), trunk()); else part(q, 0, { sh: z < 0 ? 1.8 : 0.6 }); sub(cap(NP(), P(add3(p, dn.map(v => v / n * sp.fl * 0.35))), r * 1.02, P(add3(tip, dn.map(v => v / n * sp.fl))), r * 1.2), 3, q); }]); }
    /* an arm and its mitten */
    { const at = add3(ch, [e * rc * 0.72, J.q ? -rc * 0.1 : rc * 0.16, 0]), [k, p] = ik2(at, J.hand(e), sp.au, sp.af, J.ep(e)), m = mx(k, mx(at, p, 0.5), J.q ? 0.72 : 0.22), hr = sp.hr, r = sp.ar, up = J.h && !(J.one && e > 0), tip = up ? add3(p, [0, hr * 0.5, 0]) : J.q ? add3(p, [0, -hr * 0.05, hr * 0.6]) : p;
      const over = J.front && c > -0.2 && (!side || isN || c > 0.3), z = over ? 3 : J.q || J.prone ? (side ? (isN ? 0.45 : -0.45) : c > 0 ? 0.35 : -0.4) : up ? (bot ? 0.3 : -0.3) : side ? (isN ? 0.6 : c > 0.3 ? 0.25 : -0.6) : c > 0 ? 0.5 : -0.5;
      L.push([z, () => { const q = NP(); bend(q, [at, m, p], [r * 1.1, r, sp.al], P); cap(q, P(p), sp.al, P(tip), hr); if (sp.hair) for (let i = 1; i < 5; i++) { const t = i / 5, w = t < 0.5 ? mx(at, m, t * 2) : mx(m, p, t * 2 - 1), o = P(w); circ(q, [o[0] + (up ? 0 : 0), o[1] - r * 0.42], r * 0.82); }
        if (z > 0 && !(over && !J.beat)) partX(q, 0, { sh: 0.6 }, circ(NP(), P(at), r * 1.85), trunk()); else part(q, 0, { sh: z < 0 ? 1.8 : 0.6 }); const g = Math.max(1e-4, Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2])); void g; sub(cap(NP(), P(p), hr * 1.25, P(add3(tip, [tip[0] - m[0], tip[1] - m[1], tip[2] - m[2]].map(v => v * 0.3))), hr * 1.4), 3, q); }]); } }
  // the trunk, its pale front, its saddle
  L.push([0, () => { const q = trunk(); part(q, 0, { sh: 1.4 });
    if (sp.saddle && back > -0.5) sub(loft(NP(), [[D(hip, rh * 0.72), [rh * 0.92, rh * 0.86, rh * 0.7]], [D(mx(hip, ch, 0.55), rc * 0.7), [rc * 0.72, rc * 0.5, rc * 0.5]]]), 2, q);
    if ((sp.belly || sp.chest) && back < 0.4) sub(sp.chest ? loft(NP(), [[D(mx(hip, ch, 0.75), -rc * 0.7), [rc * 0.62, rc * 0.62, rc * 0.5]]]) : loft(NP(), [[D(hip, -rh * tum * 0.72), [rh * tum * 0.68, rh * tum * 0.72, rh * 0.5]], [D(ch, -rc * 0.72), [rc * 0.6, rc * 0.7, rc * 0.46]]]), 1, q);
    if (sp.cape) for (const e of [-1, 1]) sub(loft(NP(), [[D(add3(ch, [e * rc * 0.95, 0, 0]), rc * 0.3), [rc * 0.3, rc * 0.4, rc * 0.3]], [D(add3(hip, [e * rh * 0.92, 0, 0]), rh * 0.3), [rh * 0.36, rh * 0.5, rh * 0.44]]]), 1, q);
    if (sp.rump && c < -0.3 && !J.front) for (const e of [-1, 1]) { const at = J.q ? add3(hip, [e * rh * 0.32, -rh * 0.05, -rh * 0.8]) : add3(hip, [e * rh * 0.34, -rh * 0.52, -rh * 0.7]); sub(ell(NP(), P(at), rh * 0.3, rh * 0.34, 0), 4, q); } }]);
  L.push([(J.q || J.prone) && bot ? -0.45 : 1, () => headOf(V, J, sp.h, sp.hs)]);
  if (J.food) L.push([2.9, () => { if (c < -0.3) return; const r = Math.max(0.013, sp.hr * 0.46), a = add3(J.food, [0, -r * 2.4, 0]), b = add3(J.food, [0, r * 1.6, 0]), q = NP(); cap(q, P(a), r, P(b), r * 0.8); part(q, 5, { sh: 0.3, ink: T.ink() * 0.8 }); }]);
  L.sort((a, b) => a[0] - b[0]); for (const e of L) e[1](); }

const EVERY = ['sit', 'eat', 'groom'], paint = sp => (J, th) => drawPrimate(J, th, sp);
/* a free second colour is the blush */
const lookPal = (T, k) => T.lookOf(L => { const p = (L.pal || TYPES.capuchin[2]).slice(); if (HEAD[k].blush !== null && HEAD[k].bc === 2) p[2] = ton(p[4], PINK, 0.6); return p; });
export function registerPrimates(T, only) { for (const k in SP) { if (only && !only.includes(k)) continue; const sp = SP[k], C = poses(sp), has = [...EVERY, ...(sp.cl || '').split(' ').filter(Boolean)], R = {}; if (has.includes('beat')) has.push('stand'); for (const n of has) R[n] = C[n]; const clips = boxed(R, paint(sp), sp.ppm);
    const al = (a, b) => { if (!clips[a]) clips[a] = { alias: clips[b] && !clips[b].alias ? b : 'sit' }; }; for (const [a, b] of [['idle', 'sit'], ['walk', 'idle'], ['run', 'walk'], ['trot', 'walk'], ['gallop', 'walk'], ['sniff', 'eat'], ['low', 'eat'], ['bark', 'idle'], ['greet', 'idle'], ['still', 'sit'], ['dangle', 'sit'], ['lie', 'sit'], ['hang', 'sit'], ['swing', 'hang'], ['howl', 'sit'], ['beat', 'sit'], ['stand', 'sit']]) al(a, b);
    T.aniKit(k, { clips, ppm: sp.ppm, meta: { ph: 1 }, boxV, draw: paint(sp), stride: 4 * Math.min(sp.HL, sp.HA) * 0.34, look: lookPal(T, k) }); } }
/* the plain monkey of the pier and the events: the snow monkey's build in its own browns */
monkeyBy(o => { const sp = { ...SP.mkMacaque, tl: 0.48, tt: 0.026, ppm: 128 }, C = poses(sp), R = {}, clips = {}; for (const k in o.clips) if (!o.clips[k].alias) { if (!C[k]) return null; R[k] = C[k]; } Object.assign(clips, boxed(R, paint(sp), sp.ppm)); for (const k in o.clips) if (o.clips[k].alias) clips[k] = o.clips[k];
  return { ...o, old: undefined, clips, ppm: sp.ppm, boxV, draw: paint(sp), look: b => { const q = o.look(b), p = q.pal.slice(); p[1] = ton(p[0], 0xf6e8d0, 0.55); p[3] = ton(p[0], 0x2a1a14, 0.45); p[4] = ton(p[4], 0xf6d8c0, 0.45); p[2] = ton(p[4], PINK, 0.6); return { ...q, pal: p }; } }; });
