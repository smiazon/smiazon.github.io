// LIMITLESS — everything the console itself sounds like, synthesized: drops of water for moving about, glass for choosing,
// one deep bell for waking, and a slow bed of air, water and far chords for the menus. No recordings.
export const sound = { on: true, bed: true }; // the player's choice, kept by console.js

let ac, master, hall;
export function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.55;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; master.connect(comp).connect(ac.destination);
    // one long, dark hall shared by everything
    const len = Math.floor(ac.sampleRate * 4), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.65 - 0.55 * t); d[i] = lp * Math.pow(1 - t, 2.8); } }
    const verb = ac.createConvolver(); verb.buffer = ir; hall = ac.createGain(); hall.gain.value = 0.9; hall.connect(verb).connect(master);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

/** One voice. f: hertz, or [from, to]. wet: how much of it goes to the hall. */
function voice(f, { at = 0, dur = 0.3, vol = 0.1, type = 'sine', attack = 0.006, wet = 0.5, pan = 0, bend = dur, cut = 0 } = {}) {
  if (!sound.on) return;
  const a = audio(), t = a.currentTime + at + 0.004, o = a.createOscillator(), g = a.createGain(), p = a.createStereoPanner();
  o.type = type; const [f0, f1] = Array.isArray(f) ? f : [f, f]; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + bend);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); p.pan.value = pan;
  let n = o; if (cut) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; n = o.connect(lp); }
  n.connect(g).connect(p).connect(master); if (wet) { const w = a.createGain(); w.gain.value = wet; p.connect(w).connect(hall); }
  o.start(t); o.stop(t + dur + 0.05);
}
/** A drop falling into still water: a quick upward chirp with a round body. */
const drop = (f, vol = 0.1, o = {}) => { voice([f * 0.62, f * 1.28], { dur: 0.13, bend: 0.075, vol, attack: 0.003, wet: 0.8, ...o }); voice(f * 0.5, { dur: 0.07, vol: vol * 0.35, wet: 0.2, ...o }); };
/** Glass: a tone with the slightly wrong overtones of something struck. */
const glass = (f, vol = 0.07, dur = 1.1, o = {}) => { voice(f, { dur, vol, wet: 0.7, ...o }); voice(f * 2.76, { dur: dur * 0.45, vol: vol * 0.22, wet: 0.7, ...o }); voice(f * 5.4, { dur: dur * 0.18, vol: vol * 0.08, wet: 0.6, ...o }); };

const SCALE = [293.7, 349.2, 392, 440, 523.3, 587.3, 698.5, 784, 880]; // a pentatonic: any order of moves sounds like a phrase
export const sfx = {
  /** Moving along the row plays a small scale, one drop per place. */
  step: (i = 0, n = 7) => drop(SCALE[Math.max(0, i) % SCALE.length] * 2, 0.075, { pan: n > 1 ? (i / (n - 1) - 0.5) * 0.7 : 0 }),
  move: () => drop(740, 0.05), letter: () => drop(1040, 0.035), far: () => drop(520 + Math.random() * 300, 0.03, { wet: 1.8 }),
  ok: () => { glass(440, 0.06, 0.9); glass(659.3, 0.045, 1.2, { at: 0.07 }); },
  back: () => { voice([620, 330], { dur: 0.22, bend: 0.16, vol: 0.06, wet: 0.7 }); voice(247, { dur: 0.35, vol: 0.035, at: 0.05 }); },
  no: () => { voice([210, 170], { dur: 0.28, vol: 0.08, type: 'triangle', cut: 700, wet: 0.3 }); },
  trophy: () => [587.3, 880, 1174.7].forEach((f, i) => glass(f, 0.045, 2.4, { at: i * 0.13 })),
  /** The case goes under, and the water closes over it. */
  dive: () => { voice([196, 49], { dur: 2.3, bend: 1.6, vol: 0.2, attack: 0.05, wet: 0.6 }); voice([392, 110], { dur: 1.5, bend: 1.2, vol: 0.05, type: 'triangle', cut: 900, wet: 0.8 }); for (let i = 0; i < 7; i++) drop(320 + Math.random() * 520, 0.028, { at: 0.5 + i * 0.09 + Math.random() * 0.06, pan: Math.random() - 0.5 }); },
  surface: () => { voice([82, 196], { dur: 1.3, bend: 0.8, vol: 0.10, attack: 0.08, wet: 0.7 }); for (let i = 0; i < 4; i++) drop(700 + i * 130, 0.028, { at: 0.35 + i * 0.13, pan: i / 4 - 0.4 }); },
  /** Waking: something falls for a second, touches the water, and one deep bell answers. late: the 3:33 version, lower and unsettled. */
  boot: (late) => {
    const k = late ? 0.749 : 1, hit = late ? 1.46 : 1.05;
    voice([late ? 300 : 1760, late ? 900 : 220], { dur: hit + 0.1, bend: hit, vol: 0.028, attack: 0.3, wet: 0.8 });
    drop(330 * k, 0.24, { at: hit });
    for (const [m, v, d] of [[1, 0.20, 7], [2.0, 0.085, 5.5], [2.4, 0.06, 4.4], [3, 0.04, 3.6], [4.5, 0.022, 2.4], [5.33, 0.014, 1.8]]) voice(73.4 * m * k * (late && m === 2.4 ? 0.97 : 1), { at: hit, dur: d, vol: v, attack: 0.02, wet: 0.8 });
    [146.8, 220, 293.7, 349.2, 440].forEach((f, i) => voice(f * k, { at: hit + 0.9 + i * 0.28, dur: 6.5, attack: 2.2, vol: 0.022, type: 'triangle', cut: 1100, wet: 0.9, pan: i / 4 - 0.5 }));
    [587.3, 880, 1174.7, 1396.9].forEach((f, i) => glass(f * k, 0.018, 2.8, { at: hit + 1.9 + i * 0.36, pan: 0.5 - i / 3 }));
  },
  hush: () => { if (ac) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(0.55, ac.currentTime, 0.1); } },
};

// ------------------------------------------------------------------ the bed under the menus
let bed = null;
function makeBed(a) {
  const st = { want: false, chord: 0, last: -99 }; st.out = a.createGain(); st.out.gain.value = 0; st.out.connect(master);
  const wet = a.createGain(); wet.gain.value = 0.8; const bus = a.createGain(); bus.gain.value = 0.55; bus.connect(st.out); st.out.connect(wet); wet.connect(hall);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 0.4; lp.connect(bus);
  const lfo = (freq, depth, to) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = freq; g.gain.value = depth; o.connect(g).connect(to); o.start(); };
  lfo(0.041, 260, lp.frequency);
  // water against a shore: soft noise that swells every few seconds, left and right out of step
  const nb = a.createBuffer(1, a.sampleRate * 5, a.sampleRate), nd = nb.getChannelData(0); let last = 0; for (let i = 0; i < nd.length; i++) { last = (last + 0.03 * (Math.random() * 2 - 1)) / 1.03; nd[i] = last * 3; }
  [[-0.5, 0.083, 420], [0.5, 0.061, 560]].forEach(([pan, rate, cut]) => { const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), p = a.createStereoPanner(); n.buffer = nb; n.loop = true; n.playbackRate.value = 1 + pan * 0.13; f.type = 'bandpass'; f.frequency.value = cut; f.Q.value = 0.6; g.gain.value = 0.085; p.pan.value = pan; lfo(rate, 0.07, g.gain); lfo(rate * 0.7, 170, f.frequency); n.connect(f).connect(g).connect(p).connect(bus); n.start(); });
  // four chords that never quite settle, eighteen seconds each, melting into one another
  const CHORDS = [[73.4, 146.8, 220, 349.2, 523.3], [58.3, 174.6, 220, 293.7, 440], [87.3, 174.6, 261.6, 329.6, 392], [65.4, 196, 246.9, 293.7, 440]];
  st.play = () => {
    clearTimeout(st.timer);
    if (st.want) { const t = a.currentTime, dur = 18; st.last = t;
      CHORDS[st.chord++ % CHORDS.length].forEach((f, i) => [-4, 5].forEach((det) => { const o = a.createOscillator(), g = a.createGain(), p = a.createStereoPanner(); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = det + Math.random() * 3; o.detune.linearRampToValueAtTime(det - 4 + Math.random() * 8, t + dur); p.pan.value = (i / 4 - 0.5) * (det < 0 ? 1.1 : -0.7); const v = (i === 0 ? 0.05 : 0.034) / (1 + i * 0.32); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 6.5); g.gain.setValueAtTime(v, t + dur - 7); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g).connect(p).connect(lp); o.start(t); o.stop(t + dur + 0.1); })); }
    st.timer = setTimeout(st.play, 11800);
  };
  // now and then a single far note, or one drop
  const far = () => { if (st.want && sound.on) { const f = SCALE[(Math.random() * SCALE.length) | 0]; if (Math.random() < 0.55) glass(f * (Math.random() < 0.3 ? 2 : 1), 0.012, 4.5, { attack: 0.03, wet: 1.4, pan: Math.random() - 0.5 }); else drop(f * 1.5, 0.012, { wet: 1.6, pan: Math.random() - 0.5 }); } setTimeout(far, 4200 + Math.random() * 7800); };
  setTimeout(far, 3000);
  return st;
}
/** The menus' slow bed: on while choosing, off while a game runs. */
export function ambient(on, level = 1) {
  const a = audio(); if (!bed) bed = makeBed(a);
  const was = bed.want; bed.want = on && sound.on && sound.bed;
  bed.out.gain.cancelScheduledValues(a.currentTime); bed.out.gain.setTargetAtTime(bed.want ? level : 0, a.currentTime, bed.want ? 1.6 : 0.4);
  if (bed.want && (!was || a.currentTime - bed.last > 13)) bed.play();
}
export const audioState = () => bed && { want: bed.want, gain: +bed.out.gain.value.toFixed(3), ctx: ac.state };
