// ============================================================================
//  Fanal's synth: every sound a game makes, made here from WebAudio oscillators and noise (no files). One per console, on K.sfx.
//  Everything goes into the TV's own audio path (audio.out: the set's speakers in the flat, the page's output in the harness) and is
//  silent when that is null (the game's sound off) or the console's Sounds setting is off. Nothing throws: no audio, no sound.
//   - one-shots: tone, noise, kick, snare, hat, pluck, chord, sting(name) (the studio intros' marks), step (a footfall), hit, coin
//   - drones: drone(name, {note, type, vol, filter}) starts a held pad or noise bed, drone(name, null) lets it go
//   - music: music.play(song), music.stop(); song = { bpm, swing, chords: [[root, n1, n2, ...] per bar], bass, arp, pad, lead,
//     drums: { k, s, h } } where bass/arp/k/s/h are 16-step strings ('x' on, '.' off) and lead is 16 step degrees (-1 rest)
//  The console calls tick() every frame (it keeps the sequencer a little ahead of the clock).
//  Recordings (CC0, audio/tv/<game or shared>/<name>.m4a, credits in audio/tv/CREDITS.md), through the same path and rules:
//   - play(name, { vol, rate, pan, at, gap, fb }) a one-shot (a random take when the name has several; none within gap s of the last); fb() is the synth sound played
//     instead when the file isn't on this copy or isn't decoded yet; returns a handle ({ stop(fade) }) or null
//   - loop(name, { vol, rate, pan, xf, id, fb }) a held bed, kept going until loop(name, null); called again it only moves vol/rate/pan;
//     xf > 0 crossfades each pass into the next (for beds that weren't cut to loop), fb is a drone() to use when the file is missing;
//     a loop that is wanted comes back by itself when the sound does (the TV unmuted)
//   - music.play('<game>/music', { vol, fb: SONG }) plays a recording as the game's music (fb, the synth song, when it's missing);
//     a long one streams from an <audio> element instead of being decoded; music.stop() fades it and it resumes where it was
//   - note(inst, midi, { v, at, rate, pan, fb }) / chordR(inst, [midi], { v, at, arp, fb }) play a sampled instrument (INST: glock, chime, vibes, marimba, harp, kalimba,
//     piano, tbell, vbow, organ, pizz, psalt, mbox), the nearest sample at another rate; v is the level a synth pluck would have; the stings and the synth songs use them too
//   - buf(name): a decoded take (an AudioBuffer) for a game that plays it through its own graph (g_pool_snd.js), or null (and it starts loading)
//   - preload([names]) decodes ahead (a game's init()); decoding is lazy otherwise. An instrument's name preloads all its notes. Buffers are cached; a game's are let go on stopAll().
// ============================================================================
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
// the recordings: name → number of takes (name_1.m4a … name_n.m4a), 1 for a single name.m4a
const LIB = {
  'shared/ui_move': 1, 'shared/ui_ok': 1, 'shared/ui_back': 1, 'shared/best': 1, 'shared/snow': 4, 'shared/ice': 4, 'shared/wind': 1, 'shared/coin': 1, 'shared/switch': 1,
  'silo/music': 1, 'silo/drone': 1, 'silo/breath': 1, 'silo/heart_slow': 1, 'silo/heart_fast': 1, 'silo/stinger': 1, 'silo/door_open': 1, 'silo/door_close': 1, 'silo/step': 6, 'silo/creak': 2, 'silo/thud': 2,
  'souterrain/music': 1, 'souterrain/step': 2, 'souterrain/alarm': 1, 'souterrain/hum': 1,
  'habitat/music': 1, 'habitat/place': 3,
  'expo/music': 1, 'expo/whoosh': 1, 'expo/stamp': 1, 'expo/engine': 1, 'expo/crash': 1,
  'bigo/music': 1, 'bigo/swish': 4, 'bigo/scrape': 3,
  'traite/forest': 1, 'traite/river': 1, 'traite/fire': 1, 'traite/music': 1,
  'bells/bell_1': 1, 'bells/bell_2': 1, 'bells/bell_hi': 1, 'bells/bed': 1,
  'ruelle/music': 1, 'ruelle/jump': 1,
  'verglas/music': 1, 'verglas/shatter': 3, 'verglas/chop': 1, 'verglas/thud': 1, 'verglas/gen': 1,
  'deadwinter/music': 1, 'deadwinter/page': 3,
  // real recordings in place of the blips (BigSoundBank, Versilian Studios' VCSL / VSCO 2 CE / Virtuosity Drums, Wikimedia Commons: audio/tv/CREDITS.md)
  'shared/wood': 1, 'shared/cajon': 1, 'shared/flex': 1, 'shared/gold': 1, 'shared/punch': 1, 'shared/bark': 1, 'shared/plop': 1, 'shared/reel': 1, 'shared/snap': 3, 'shared/claves': 1, 'shared/bdrum': 1,
  'shared/crack': 1, 'shared/thunder': 1, 'shared/truck': 1, 'shared/sniff': 3, 'shared/shoe': 4, 'shared/hoof': 4,
  'shared/kit_kick': 1, 'shared/kit_snare': 1, 'shared/kit_hat': 1, 'shared/kit_open': 1, 'shared/kit_crash': 1, 'shared/kit_ride': 1, 'shared/kit_htom': 1, 'shared/kit_ltom': 1,
  'metro/hum': 1, 'metro/depart': 1, 'silo/blower': 1, 'silo/match': 2, 'silo/whisper': 3, 'silo/whoosh': 1, 'silo/bowed': 1, 'silo/glass': 1,
  'souterrain/air': 1, 'souterrain/brake': 1, 'souterrain/rumble': 1, 'habitat/ratchet': 1, 'expo/screech': 1, 'expo/clack': 5, 'bigo/cymbal': 1, 'bigo/chain': 1,
  'bells/tick': 1, 'bells/foghorn': 1, 'deadwinter/song': 1, 'ruelle/beep': 1, 'ruelle/meow': 1, 'traite/clock': 1, 'traite/loon': 3, 'traite/step': 4,
  'verglas/skid': 1, 'verglas/tink': 1, 'verglas/arc': 2,
  // (2026-12-21, the owner: real sounds for the last made ones: BigSoundBank CC0, Wikimedia Commons public domain; audio/tv/CREDITS.md)
  'makko/ding': 2, 'makko/timer': 1, 'makko/tick': 3, 'makko/cut': 3, 'makko/sizzle': 1, 'makko/pipe': 2, 'makko/squish': 4, 'makko/pop': 2, 'makko/zip': 2, 'makko/ovenopen': 1,
  'metro/squelch': 3, 'metro/knock': 1, 'metro/groan': 2, 'metro/door_out': 1, 'metro/door_board': 1, 'metro/rubble': 2, 'metro/bigsplash': 1, 'metro/water': 1,
  'pool/ball': 1, 'pool/exit': 1, 'pool/wet': 2, 'pool/swim': 3, 'pool/wade': 3, 'pool/snarl': 2, 'pool/whimper': 1, 'pool/breath': 2, 'pool/crack': 3, 'pool/howl': 1,
  'shared/key': 1, 'shared/boom': 1, 'shared/breaker': 3, 'shared/flicker': 1, 'shared/pant': 2, 'silo/chair': 1,
  // a few of the flat's own free recordings, as free/<name> (audio/free/sfx, credits in audio/free/CREDITS.md): swooshes, the light's buzz, a drip, the radio's and the TV's static
  'free/swoosh': 2, 'free/swish': 4, 'free/buzz': 3, 'free/drip': 4, 'free/radiostatic': 1, 'free/tvstatic_1': 1,
};
// the sampled instruments: one file a note (<dir>/<inst>_<note>.m4a), the notes between played from the nearest by playbackRate; k: its level against the synth's v
const INST = {
  glock: { dir: 'shared', k: 1.6, n: { c5: 72, g5: 79, c6: 84, g6: 91 } }, chime: { dir: 'shared', k: 1.8, n: { d5: 74, e5: 76 } },
  vibes: { dir: 'shared', k: 2, n: { g3: 55, a4: 69, c5: 72, e5: 76 } }, marimba: { dir: 'shared', k: 2, n: { f1: 29, f3: 53, c4: 60, g4: 67, b4: 71, f5: 77, c6: 84 } },
  harp: { dir: 'shared', k: 2, n: { fs3: 54, c4: 60, e4: 64 } }, kalimba: { dir: 'shared', k: 1.8, n: { gs3: 56, cs4: 61, ds4: 63, fs4: 66, a4: 69, b4: 71 } },
  piano: { dir: 'shared', k: 1.8, n: { c4: 60 } }, tbell: { dir: 'shared', k: 1.4, n: { c4: 60, e4: 64 } }, vbow: { dir: 'shared', k: 2, n: { a2: 45, e3: 52 } },
  organ: { dir: 'bells', k: 1.6, n: { c3: 48, ds3: 51, fs3: 54, a3: 57, c4: 60 } }, pizz: { dir: 'deadwinter', k: 2, n: { a3: 57, a4: 69, a5: 81 } },
  psalt: { dir: 'traite', k: 2, n: { c4: 60, d4: 62, fs4: 66, c5: 72, d5: 74 } },
  mbox: { dir: 'free', k: 2, n: { gs: 68, as: 70, c: 72, ds: 75, f: 77, g: 79 } } };/* (a music box's notes, BigSoundBank CC0: audio/free/sfx/mbox_*) */
const INAMES = {}; for (const i in INST) { INAMES[i] = []; for (const k in INST[i].n) { const nm = `${INST[i].dir}/${i}_${k}`; LIB[nm] = 1; INAMES[i].push([nm, INST[i].n[k]]); } }
// what loops: its exact length in samples at 44.1 kHz (the AAC file is padded to a whole frame, so a pass ends here, not at the padding)
const LEN = { 'shared/wind': 262805, 'silo/drone': 363117, 'silo/breath': 275796, 'souterrain/music': 1116360, 'souterrain/hum': 250149, 'habitat/music': 2048517,
  'expo/music': 2474182, 'expo/engine': 220500, 'traite/forest': 1972857, 'traite/river': 1764000, 'traite/fire': 158336, 'ruelle/music': 1814401, 'verglas/music': 2182950, 'verglas/gen': 199570,
  'metro/hum': 1058400, 'souterrain/air': 882000, 'silo/blower': 882000, 'shared/truck': 882000 };
const span = (name, b) => LEN[name] ? Math.min(b.duration, LEN[name] / 44100) : b.duration;
// long music streams from an <audio> element (a few MB of PCM each if decoded)
const STREAM = new Set(['silo/music', 'bigo/music', 'traite/music', 'deadwinter/music', 'bells/bed', 'deadwinter/song']);
const ROOT = new URL('../../', import.meta.url);
const path = f => f.startsWith('free/') ? 'audio/free/sfx/' + f.slice(5) : 'audio/tv/' + f;/* (free/<name>: the flat's recordings) */
const files = name => { const n = LIB[name] || 0; return n === 1 ? [name + '.m4a'] : Array.from({ length: n }, (_, i) => `${name}_${i + 1}.m4a`); };
// which files this copy has (data/media.json, as media.js reads it; the page may be the flat or the bench in tv/)
let MAN, MANP = null, MOK = false;
function manifest() { if (MANP) return MANP;
  try { const m = window.__mikoMedia; if (m && m.MEDIA && m.MEDIA.count) { MAN = m.has; MOK = true; return MANP = Promise.resolve(); } } catch (e) { /* no page */ }
  return MANP = fetch(new URL('data/media.json', ROOT), { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (j && Array.isArray(j.files)) { const s = new Set(j.files); MAN = p => s.has(p); } }).catch(() => { /* unknown: ask for them */ }).then(() => { MOK = true; }); }
const here = f => !MAN || MAN(path(f));
let OFF = null;/* (decoding before the TV's audio exists: an offline context, the buffers play in any context) */
export function createSynth(audio, cfg) {
  let nz = null, bus = null, busOut = null; const DR = {};
  const live = () => { try { const a = audio && audio.ctx, o = audio && audio.out; return a && o && (!cfg || cfg.snd) && a.state !== 'closed' ? a : null; } catch (e) { return null; } };
  // one bus per output (the TV's speakers can be rebuilt): a soft limiter so stacked hits never clip
  function out(a) { const o = audio.out; if (bus && busOut === o) return bus; try { if (bus) bus.disconnect(); } catch (e) { /* gone */ }
    const g = a.createGain(), comp = a.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2; g.connect(comp); comp.connect(o); bus = g; busOut = o; return g; }
  function noiseBuf(a) { if (nz && nz.sampleRate === a.sampleRate) return nz; if (audio.noise && audio.noise.sampleRate === a.sampleRate) return nz = audio.noise;
    const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nz = b; }
  // a note: f in Hz (or a midi note when n is set), d seconds, type, v volume, at seconds from now, f2 a glide target, atk attack
  function tone(f, d = .1, type = 'square', v = .05, at = 0, f2 = 0, atk = .004, dst) { const a = live(); if (!a) return; try {
      const t0 = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(Math.min(v, .3), t0 + atk); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g); g.connect(dst || out(a)); o.start(t0); o.stop(t0 + d + .03); } catch (e) { /* no audio */ } }
  function noise(d = .1, f = 1000, v = .05, at = 0, type = 'bandpass', q = .8, f2 = 0, dst) { const a = live(); if (!a) return; try {
      const t0 = a.currentTime + at, n = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); n.buffer = noiseBuf(a); fl.type = type; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + d); fl.Q.value = q;
      g.gain.setValueAtTime(Math.min(v, .3), t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); n.connect(fl); fl.connect(g); g.connect(dst || out(a)); n.start(t0, Math.random()); n.stop(t0 + d + .03); } catch (e) { /* no audio */ } }
  const kick = (at = 0, v = .3, dst) => { tone(150, .22, 'sine', v, at, 42, .003, dst); noise(.02, 3000, v * .25, at, 'highpass', .7, 0, dst); };
  const snare = (at = 0, v = .12, dst) => { noise(.16, 1800, v, at, 'bandpass', .6, 0, dst); tone(220, .08, 'triangle', v * .6, at, 160, .003, dst); };
  const hat = (at = 0, v = .04, open = false, dst) => noise(open ? .2 : .035, 8000, v, at, 'highpass', .7, 0, dst);
  const pluck = (n, d = .3, v = .06, at = 0, type = 'triangle', dst) => tone(hz(n), d, type, v, at, 0, .004, dst);
  const chord = (ns, d = 1.2, v = .04, at = 0, type = 'sine', atk = .08, dst) => { for (const n of ns) tone(hz(n), d, type, v, at, 0, atk, dst); };
  // the studio intros' marks
  const STING = {
    tuque: () => { kick(0, .22); noise(.25, 500, .05, 0, 'lowpass'); chord([55, 62, 67, 71], 1.8, .035, .12, 'triangle', .02); pluck(79, .5, .05, .5); pluck(83, .7, .045, .62); },
    mikomori: () => { chord([50, 57, 62, 66], 3, .03, 0, 'sine', .9); [74, 76, 79, 81, 86, 83].forEach((n, i) => pluck(n, 1.2, .035, .35 + i * .19, 'sine')); },
    pigeon: () => { tone(560, .18, 'sine', .05, 0, 470); tone(520, .22, 'sine', .05, .24, 430); tone(330, .07, 'square', .06, .75, 180); tone(300, .09, 'square', .06, .86, 150); chord([72, 76, 79], .6, .03, 1.05, 'triangle', .01); },
    truffe: () => { noise(.16, 2400, .07, 0, 'bandpass', 1.4, 900); noise(.16, 2400, .07, .24, 'bandpass', 1.4, 900); noise(.3, 2000, .06, .5, 'bandpass', 1.2, 700); pluck(67, .4, .06, .95); pluck(74, .6, .06, 1.08); },
    moonbark: () => { chord([38, 45, 50], 3, .05, 0, 'sine', .6); for (let i = 0; i < 4; i++) { tone(330, .09, 'square', .07 * Math.pow(.55, i), .7 + i * .26, 170); } pluck(86, 1.4, .02, 1.6, 'sine'); },
    redfawn: () => { kick(0, .3); noise(.5, 5200, .06, .02, 'highpass', .6); tone(98, .7, 'sawtooth', .04, 0, 92); tone(147, .6, 'square', .02, .02, 140); chord([43, 50, 55], 1.6, .03, .6, 'triangle', .02); },
    miko8: () => [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => pluck(n, i === 6 ? .5 : .09, .05, i * .085, 'square')),
  };
  /* the same marks on one real instrument a studio (harp, glockenspiel, vibraphone, kalimba, tubular bells, hand chimes, upright piano) once it's decoded */
  const SI = { tuque: 'harp', mikomori: 'glock', pigeon: 'vibes', truffe: 'kalimba', moonbark: 'tbell', redfawn: 'chime', miko8: 'piano' };
  const RSTING = {
    tuque: () => { chordR('harp', [55, 62, 67, 71], { v: .03, arp: .04, at: .12 }); note('harp', 79, { v: .05, at: .5 }); note('harp', 83, { v: .045, at: .62 }); },
    mikomori: () => [74, 76, 79, 81, 86, 83].forEach((n, i) => note('glock', n, { v: .03, at: .35 + i * .19 })),
    pigeon: () => { chordR('vibes', [72, 76, 79], { v: .035, at: 1.05 }); note('vibes', 76, { v: .03, at: 0 }); note('vibes', 72, { v: .03, at: .24 }); },
    truffe: () => { [67, 74].forEach((n, i) => note('kalimba', n, { v: .06, at: .95 + i * .13 })); note('kalimba', 62, { v: .04, at: .3 }); },
    moonbark: () => { note('tbell', 50, { v: .04 }); note('tbell', 57, { v: .03, at: .7 }); note('tbell', 62, { v: .025, at: 1.6 }); },
    redfawn: () => { chordR('chime', [74, 79, 83], { v: .03, arp: .08, at: .1 }); note('chime', 86, { v: .03, at: .7 }); },
    miko8: () => [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => note('piano', n, { v: .045, at: i * .085 })) };
  const sting = name => { const i = SI[name]; if (i && instReady(i)) { RSTING[name](); return; } if (i) instLoad(i); if (STING[name]) STING[name](); };
  // a sampled note: the nearest sample of inst, its rate moved to midi n (o.v: the level a synth pluck would have, o.at, o.rate, o.pan); null (and o.fb()) when not decoded
  const near = (i, n) => { let b = null; for (const q of INAMES[i] || []) if (!b || Math.abs(q[1] - n) < Math.abs(b[1] - n)) b = q; return b; };
  function note(i, n, o = {}) { const q = near(i, n); if (!q) { if (o.fb) o.fb(); return null; } return play(q[0], { vol: (o.v ?? .05) * INST[i].k, rate: Math.pow(2, (n - q[1]) / 12) * (o.rate || 1), at: o.at, pan: o.pan, fb: o.fb }); }
  const instReady = i => (INAMES[i] || []).every(q => ready(q[0]) || missing(q[0])) && (INAMES[i] || []).some(q => ready(q[0]));
  function instLoad(i) { manifest(); for (const q of INAMES[i] || []) if (!SB[q[0]]) load(q[0]); }
  // a chord (arp: seconds between the notes): the whole of it sampled, or o.fb() once (the synth chord) while the instrument loads
  function chordR(i, ns, o = {}) { if (!instReady(i)) { instLoad(i); if (o.fb) o.fb(); return; } ns.forEach((n, k) => note(i, n, { v: o.v, at: (o.at || 0) + k * (o.arp || 0), rate: o.rate, pan: o.pan })); }
  // the sounds most games want
  const step = (v = .03, soft = false) => noise(.05, soft ? 500 : 900 + Math.random() * 500, v, 0, 'bandpass', 1.1);
  const hit = (v = .08) => { tone(200, .22, 'sawtooth', v, 0, 70); noise(.18, 900, v, 0); };
  const coin = (v = .05) => { tone(1320, .05, 'square', v); tone(1760, .08, 'square', v, .05); };
  // a held drone (a pad or a noise bed) that keeps going until it's let go
  function drone(name, o) { const a = live(), cur = DR[name];
    if (cur && (!o || !a)) { try { const t = cur.a.currentTime; cur.g.gain.setTargetAtTime(.0001, t, .3); for (const s of cur.src) s.stop(t + 1.5); } catch (e) { /* gone */ } delete DR[name]; }
    if (!o || !a || DR[name]) return; try { const g = a.createGain(), f = a.createBiquadFilter(), src = []; f.type = 'lowpass'; f.frequency.value = o.filter || 900; g.gain.value = .0001; f.connect(g); g.connect(out(a));
      if (o.noise) { const n = a.createBufferSource(); n.buffer = noiseBuf(a); n.loop = true; n.connect(f); n.start(); src.push(n); }
      else for (const k of [0, 7, 12]) { const os = a.createOscillator(); os.type = o.type || 'sawtooth'; os.frequency.value = hz((o.note || 45) + k); os.detune.value = (Math.random() - .5) * 14; os.connect(f); os.start(); src.push(os); }
      g.gain.setTargetAtTime(o.vol || .03, a.currentTime, .6); DR[name] = { a, g, src }; } catch (e) { /* no audio */ } }
  // the sequencer: sixteenth steps scheduled a little ahead of the clock
  const M = { song: null, rec: null, next: 0, step: 0, g: null, gOut: null };
  const hush = () => { if (M.g) try { M.g.gain.setTargetAtTime(.0001, M.g.context.currentTime, .15); } catch (e) { /* gone */ } };
  const music = {
    // a synth song, or a recording by name (o.fb the synth song to play when the recording isn't here, o.vol its level)
    play(song, o) { if (typeof song === 'string') { if (M.rec === song) return; M.rec = song; if (M.song) hush(); M.song = null; const fb = o && o.fb;
        loop(song, { id: 'music', vol: o && o.vol != null ? o.vol : 1, fade: o && o.fade || .8, miss: () => { if (M.rec === song && fb) { M.song = fb; M.step = 0; M.next = 0; } } }); return; }
      if (M.song === song) return; if (M.rec) { M.rec = null; unloop('music', .6); } M.song = song; M.step = 0; M.next = 0; if (song.rec !== false) seqLoad(); },
    stop(f) { M.song = null; hush(); if (M.rec) { M.rec = null; unloop('music', f || .7); } },
    get on() { return !!(M.song || M.rec); } };
  // ---------------------------------------------------------------- recordings
  const SB = {}, LP = {}, RES = {}, EL = {}, log = []; let sg = null, sgBus = null, last = {};
  function decoder() { try { const a = audio && audio.ctx; if (a && a.state !== 'closed') return a; } catch (e) { /* none */ }
    try { return OFF || (OFF = new OfflineAudioContext(1, 1, 44100)); } catch (e) { return null; } }
  function load(name) { let s = SB[name]; if (s) return s.p; s = SB[name] = { st: 1, bufs: null };
    s.p = (async () => { await manifest(); const fs = files(name).filter(here), dc = decoder(); if (!fs.length || !dc) { s.st = 3; return null; }
      const bufs = (await Promise.all(fs.map(async f => { try { const r = await fetch(new URL(path(f), ROOT)); if (!r.ok) return null; return await dc.decodeAudioData(await r.arrayBuffer()); } catch (e) { return null; } }))).filter(Boolean);
      s.bufs = bufs; s.st = bufs.length ? 2 : 3; return s.st === 2 ? bufs : null; })(); return s.p; }
  const ready = name => SB[name] && SB[name].st === 2;
  const missing = name => !LIB[name] || (SB[name] && SB[name].st === 3) || (MAN && !files(name).some(here));
  function preload(names) { manifest(); for (const n of names) { if (INST[n]) instLoad(n); else if (LIB[n] && !STREAM.has(n)) load(n); } }/* (an instrument's name loads all its notes) */
  function take(name) { const b = SB[name].bufs; if (b.length < 2) return b[0]; let i = (Math.random() * b.length) | 0; if (i === last[name]) i = (i + 1) % b.length; last[name] = i; return b[i]; }
  // all recordings go through one gain into the synth's bus (so the limiter, the TV's speakers and its mute hold for them too)
  function sOut(a) { const b = out(a); if (sg && sg.context === a && sgBus === b) return sg; try { if (sg && sg.context === a) sg.disconnect(); else { sg = a.createGain(); sg.gain.value = .55; } sg.connect(b); sgBus = b; } catch (e) { /* gone */ } return sg; }
  function chain(a, o) { const g = a.createGain(); g.gain.value = o.vol ?? 1; let n = g; if (o.pan) { try { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); n = p; } catch (e) { /* no panner */ } } n.connect(sOut(a)); return g; }
  const gapT = {};
  function play(name, o = {}) { const a = live(); log.push([name, a ? +a.currentTime.toFixed(2) : 0]); if (log.length > 60) log.shift();
    if (!a) return null; if (o.gap) { const now = performance.now() / 1000; if (now - (gapT[name] || -9) < o.gap) return null; gapT[name] = now; }/* (steps that come faster than a take lasts: every other one) */ if (!ready(name)) { if (!missing(name)) load(name); if (o.fb) o.fb(); return null; }
    try { const s = a.createBufferSource(), g = chain(a, o), t = a.currentTime + (o.at || 0); s.buffer = take(name); s.playbackRate.value = o.rate || 1; s.connect(g); s.start(t);
      return { s, g, stop(f = .1) { try { g.gain.setTargetAtTime(0, a.currentTime, f / 3); s.stop(a.currentTime + f); } catch (e) { /* done */ } } }; } catch (e) { return null; } }
  // a held recording: one looping source (cut to loop), copies crossfaded one into the next (xf), or a stream
  function startLoop(L, a) { const o = L.o, g = chain(a, Object.assign({}, o, { vol: 0 })), t = a.currentTime + .02, fade = o.fade ?? .4; const h = L.h = { a, g, srcs: [], t0: t };
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol ?? 1, t + Math.max(.02, fade));
    if (STREAM.has(L.name)) { let e = EL[L.name]; if (!e || e.a !== a) { if (e) dropEl(L.name); try { const el = new Audio(); el.src = new URL('audio/tv/' + L.name + '.m4a', ROOT).href; el.loop = true; el.preload = 'auto'; e = EL[L.name] = { el, a, src: a.createMediaElementSource(el), pause: 0 }; } catch (er) { return; } }
      clearTimeout(e.pause); try { e.src.disconnect(); } catch (er) { /* fresh */ } e.src.connect(g); h.el = e; const p = e.el.play(); if (p && p.catch) p.catch(() => { /* not allowed yet */ }); return; }
    const b = take(L.name), r = o.rate || 1;
    if (!o.xf) { const s = a.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0; s.loopEnd = span(L.name, b); s.playbackRate.value = r; s.connect(g);
      h.off = (RES[L.name] || 0) % s.loopEnd; s.start(t, h.off); delete RES[L.name]; h.len = s.loopEnd; h.srcs.push(s); return; }
    h.b = b; h.span = span(L.name, b); h.next = t; xfFill(L); }
  // the crossfaded copies: equal-power ramps, each pass starting xf before the last one ends
  const CI = new Float32Array(32), CO = new Float32Array(32); for (let i = 0; i < 32; i++) { CI[i] = Math.sin(i / 31 * Math.PI / 2); CO[i] = Math.cos(i / 31 * Math.PI / 2); }
  function xfFill(L) { const h = L.h, a = h.a, r = L.o.rate || 1, dur = h.span / r, xf = Math.min(L.o.xf, dur / 3);
    if (h.next < a.currentTime - .1) h.next = a.currentTime + .02;/* (after a hidden tab: carry on from now, no pile of missed passes) */
    while (h.next < a.currentTime + 1.5) { try { const s = a.createBufferSource(), e = a.createGain(), t = h.next; s.buffer = h.b; s.playbackRate.value = r; s.connect(e); e.connect(h.g);
        e.gain.setValueCurveAtTime(CI, t, xf); e.gain.setValueCurveAtTime(CO, t + dur - xf, xf); s.start(t); s.stop(t + dur + .02);
        h.srcs.push(s); s.onended = () => { const i = h.srcs.indexOf(s); if (i >= 0) h.srcs.splice(i, 1); }; h.next = t + dur - xf; } catch (e) { return; } } }
  function stopNode(L, f) { const h = L.h; if (!h) return; L.h = null; const a = h.a; try { const t = a.currentTime;
      if (h.len) RES[L.name] = (h.off + Math.max(0, t - h.t0) * (L.o.rate || 1)) % h.len;/* (music picks up where it was) */
      h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.linearRampToValueAtTime(0, t + Math.max(.01, f));
      for (const s of h.srcs) s.stop(t + f + .05); if (h.el) { const e = h.el; clearTimeout(e.pause); e.pause = setTimeout(() => { try { e.el.pause(); } catch (er) { /* gone */ } }, (f + .1) * 1000); }
      setTimeout(() => { try { h.g.disconnect(); } catch (er) { /* gone */ } }, (f + .3) * 1000); } catch (e) { /* gone */ } }
  function dropEl(name) { const e = EL[name]; if (!e) return; delete EL[name]; clearTimeout(e.pause); try { e.el.pause(); e.el.removeAttribute('src'); e.el.load(); e.src.disconnect(); } catch (er) { /* gone */ } }
  function unloop(id, f) { const L = LP[id]; if (L) { stopNode(L, f ?? L.o.fade ?? .6); delete LP[id]; } drone(id, null); }
  function loop(name, o) { const id = (o && o.id) || name, L = LP[id];
    if (!o) return unloop(id);
    if (L && L.name === name) { const h = L.h; if (h && o.vol != null && Math.abs((L.o.vol ?? 1) - o.vol) > .005) { try { h.g.gain.setTargetAtTime(o.vol, h.a.currentTime, .15); } catch (e) { /* gone */ } }
      if (h && o.rate && Math.abs((L.o.rate || 1) - o.rate) > .005 && !L.o.xf) { for (const s of h.srcs) try { s.playbackRate.setTargetAtTime(o.rate, h.a.currentTime, .1); } catch (e) { /* gone */ } }
      if (o.vol != null) L.o.vol = o.vol; if (o.rate && !L.o.xf) L.o.rate = o.rate; return; }
    if (L) { stopNode(L, o.fade ?? .8); drone(id, null); }
    const N = LP[id] = { name, o: Object.assign({}, o), id }; const a = live(); log.push([name, a ? +a.currentTime.toFixed(2) : 0]);
    if (STREAM.has(name)) { manifest().then(() => { if (LP[id] !== N) return; if (missing(name)) { N.gone = 1; if (o.fb) drone(id, o.fb); if (o.miss) o.miss(); } }); return; }
    if (!ready(name)) { if (o.fb) drone(id, o.fb); load(name).then(bufs => { if (LP[id] !== N) return; if (!bufs) { N.gone = 1; if (o.miss) o.miss(); return; } drone(id, null); }); } }
  // every frame: start what's wanted and ready, refill the crossfades, follow the TV's sound going off and on
  function tickRec() { const a = live();
    for (const id in LP) { const L = LP[id]; if (L.gone) continue;
      if (!a) { if (L.h) stopNode(L, .05); continue; }
      if (L.h && L.h.a !== a) stopNode(L, .05); if (L.h && sgBus !== out(a)) { stopNode(L, .05); }
      if (!L.h) { if (STREAM.has(L.name) ? MOK && !missing(L.name) : ready(L.name)) startLoop(L, a); continue; }
      if (L.h.b) xfFill(L); } }
  function release() { for (const id in LP) unloop(id, .4); for (const n in EL) setTimeout(() => dropEl(n), 1200); for (const n in SB) if (!n.startsWith('shared/') && !n.startsWith('free/') && SB[n].st !== 1) delete SB[n]; for (const n in RES) delete RES[n]; }
  /* a synth song played on real instruments once they're decoded (s.rec false keeps it synthesized): the drums from the Virtuosity kit, the bass on
     marimba, the arpeggio and the lead on kalimba, the pad struck on vibraphone */
  const KIT = ['shared/kit_kick', 'shared/kit_snare', 'shared/kit_hat'];
  function seqLoad() { manifest(); for (const n of KIT) if (!SB[n]) load(n); for (const i of ['marimba', 'kalimba', 'vibes']) instLoad(i); }
  const seqReady = () => KIT.every(ready) && instReady('marimba') && instReady('kalimba') && instReady('vibes');
  function tick() { tickRec(); const a = live(), s = M.song; if (!a || !s) { if (!a && M.g) M.next = 0; return; }
    if (!M.g || M.gOut !== bus || M.g.context !== a) { M.g = a.createGain(); const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = s.lp || 4200; M.g.connect(lp); lp.connect(out(a)); M.gOut = bus; }
    M.g.gain.setTargetAtTime(s.vol || .7, a.currentTime, .2); if (M.next < a.currentTime) M.next = a.currentTime + .05;
    const st = 60 / (s.bpm || 96) / 4, on = (p, i) => p && p[i % p.length] === 'x', G = M.g;
    const RS = s.rec !== false && seqReady(), sv = (s.vol || .7) / .7;
    while (M.next < a.currentTime + .18) { const i = M.step % 16, bar = (M.step / 16 | 0) % s.chords.length, ch = s.chords[bar], at = M.next - a.currentTime + (i % 2 ? st * (s.swing || 0) : 0);
      if (RS) { if (s.pad && i === 0) ch.slice(1).forEach(n => note('vibes', n, { v: s.pad * .7 * sv, at }));
        if (on(s.bass, i)) note('marimba', ch[0] - 12 * (s.bassOct || 0), { v: (s.bassV || .12) * .55 * sv, at });
        if (on(s.arp, i)) note('kalimba', ch[1 + (i / 2 | 0) % (ch.length - 1)] + 12, { v: (s.arpV || .03) * sv, at });
        if (s.lead && s.lead[i] >= 0) note('kalimba', ch[1 + s.lead[i] % (ch.length - 1)] + 24, { v: (s.leadV || .045) * sv, at });
        if (s.drums) { if (on(s.drums.k, i)) play('shared/kit_kick', { vol: .38 * sv, at }); if (on(s.drums.s, i)) play('shared/kit_snare', { vol: .22 * sv, at }); if (on(s.drums.h, i)) play('shared/kit_hat', { vol: .12 * sv, at, rate: 1 + (Math.random() - .5) * .04 }); }
        M.next += st; M.step++; continue; }
      if (s.pad && i === 0) chord(ch.slice(1).map(n => n), st * 16, s.pad, at, 'sawtooth', st * 4, G);
      if (on(s.bass, i)) pluck(ch[0] - 12 * (s.bassOct || 0), st * 3, s.bassV || .12, at, 'triangle', G);
      if (on(s.arp, i)) pluck(ch[1 + (i / 2 | 0) % (ch.length - 1)] + 12, st * 1.8, s.arpV || .03, at, s.arpType || 'square', G);
      if (s.lead && s.lead[i] >= 0) pluck(ch[1 + s.lead[i] % (ch.length - 1)] + 24, st * 2.6, s.leadV || .045, at, 'triangle', G);
      if (s.drums) { if (on(s.drums.k, i)) kick(at, .22, G); if (on(s.drums.s, i)) snare(at, .08, G); if (on(s.drums.h, i)) hat(at, .025, false, G); }
      M.next += st; M.step++; } }
  // raw(): the live context, the TV's output and the noise buffer, for a game that builds its own graph (null when the sound is off)
  const raw = () => { const a = live(); return a ? { a, dest: audio.out, noise: noiseBuf(a) } : null; };
  const api = { raw, note, chordR, instReady, stingLoad: n => { if (SI[n]) instLoad(SI[n]); }, hz, tone, noise, kick, snare, hat, pluck, chord, sting, step, hit, coin, drone, music, tick, play, loop, preload, log,
    has: name => !missing(name), buf: name => { if (ready(name)) return take(name); if (!missing(name)) load(name); return null; },/* (a decoded take for a game's own graph, or null while it loads) */ get loops() { return Object.keys(LP).map(id => id + ':' + LP[id].name + (LP[id].h ? ' on' : LP[id].gone ? ' missing' : ' waiting')); }, stopAll() { music.stop(); for (const k in DR) drone(k, null); release(); } };
  try { window.__fanalSfx = api; } catch (e) { /* no page */ }/* (for tests: log holds the last recordings asked for) */
  return api;
}
