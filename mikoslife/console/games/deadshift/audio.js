// DEAD SHIFT — sound. Guns, bodies and machines are made here with WebAudio; the title music (music/) and a few real
// recordings (sfx/, all CC0) are loaded when first needed. The sticks, card, buttons, tonics, music box and Miko are layered from recordings by
// sfx/make.py, each set to a loudness, and come out through one(). ?mute in the address keeps everything running in silence.
const HAND = ['u_move_1', 'u_move_2', 'u_move_3', 'u_ok', 'u_back', 'u_no', 'u_slide', 'u_tap', 'u_ready', 'u_pour_1', 'u_pour_2', 'u_pour_3', 'u_pour_4', 'u_buy', 'h_hit_1', 'h_hit_2', 'h_hit_3', 'h_head_1', 'h_head_2', 'r_start', 'r_dark', 'r_end', 'r_over',
  't_ironhide', 't_quickdraw', 't_twinfire', 't_stride', 't_secondwind', 't_drink', 'c_open', 'c_gone', 'c_find', 'm_sniff_1', 'm_sniff_2', 'm_sniff_3', 'm_pant_1', 'm_pant_2', 'm_crunch_1', 'm_crunch_2', 'm_crunch_3', 'm_stomp_1', 'm_stomp_2', 'm_stomp_3', 'm_bark_1', 'm_bark_2'];
export class Audio {
  constructor({ mute = false } = {}) {
    this.mute = mute; this.map = 'flat'; this.buf = {}; this.beds = []; this.wantMenu = false;
    this.ac = null;
    this.vol = 0.8;
    this.musicVol = 0.6;
    this.groans = 0;
  }
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ac = new AC();
    const ac = this.ac;
    this.comp = ac.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.ratio.value = 4;
    this.master = ac.createGain(); this.master.gain.value = this.mute ? 0 : this.vol;
    // a soft ceiling: nothing changes below 0.7, and however much goes off at once it never gets past 0.97
    const room = ac.createGain(), top = ac.createWaveShaper(), n = 4097, c = new Float32Array(n); room.gain.value = 0.25;
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 4, v = Math.abs(x); c[i] = v < 0.7 ? x : Math.sign(x) * (0.7 + 0.27 * Math.tanh((v - 0.7) / 0.27)); } top.curve = c;
    this.master.connect(this.comp).connect(room).connect(top).connect(ac.destination);
    this.sfx = ac.createGain(); this.sfx.connect(this.master);
    this.music = ac.createGain(); this.music.gain.value = this.musicVol; this.music.connect(this.master);
    // reverb (bunker)
    this.verb = ac.createConvolver();
    const len = ac.sampleRate * 1.6, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    this.verb.buffer = ir;
    this.verbIn = ac.createGain(); this.verbIn.gain.value = 0.28;
    this.verbIn.connect(this.verb).connect(this.master);
    this.noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.startAmbience(); this.place(this.map);
    for (const n of ['drip_1', 'drip_2', 'drip_3', 'buzz_1', 'vacuum_1', 'siren_1', 'kibble_1', 'crackle_1', 'crackle_2', 'thunder_1', 'radiostatic', 'rumble_1', ...HAND]) this.load(n);
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = this.mute ? 0 : v; }
  setMusic(v) { this.musicVol = v; if (this.music) this.music.gain.value = v; }

  // ------------------------------------------------------------ recordings
  async load(n, url = `sfx/${n}.m4a`) { if (this.buf[n]) return this.buf[n]; return this.buf[n] = (async () => { try { const b = await (await fetch(url)).arrayBuffer(); return this.buf[n] = await this.ac.decodeAudioData(b); } catch (e) { return this.buf[n] = null; } })(); }
  play(n, pos, { gain = 1, rate = 1, verb = 0.3, max = 9 } = {}) { const b = this.buf[n]; if (!this.ok() || !b || b.then) return; const s = this.ac.createBufferSource(), d = this.out(pos, verb), g = this.ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(d); s.start(); if (b.duration > max) { g.gain.setValueAtTime(gain, this.t + max - 0.8); g.gain.linearRampToValueAtTime(0, this.t + max); s.stop(this.t + max); } }
  /** one of the handmade sounds. n of them: never the same take twice in a row. returns how long it lasts */
  one(name, { n = 0, pos = null, gain = 1, rate = 1, verb = 0, bend = 0, music = false } = {}) {
    if (!this.ok()) return 0; this.took ||= {}; let k = name; if (n) { let i = 1 + Math.floor(Math.random() * n); if (i === this.took[name]) i = i % n + 1; this.took[name] = i; k = `${name}_${i}`; } const b = this.buf[k]; if (!b || b.then) return 0;
    const s = this.ac.createBufferSource(), g = this.ac.createGain(), r = rate * (1 + (Math.random() - 0.5) * 2 * bend); s.buffer = b; s.playbackRate.value = r; g.gain.value = gain; s.connect(g).connect(music ? this.music : this.out(pos, verb)); s.start(); return b.duration / r;
  }
  /** the title music: the owner's own songs if there are any in music/own, else ours */
  async menuMusic(on) {
    this.wantMenu = on; if (!this.ac) return; const t = this.t;
    if (this.ambGain) this.ambGain.gain.setTargetAtTime(on ? 0.12 : 1, t, 0.8);
    if (!on) { const m = this.menuSrc; this.menuSrc = null; if (m) { m.g.gain.setTargetAtTime(0, t, 0.5); try { m.s.onended = null; m.s.stop(t + 2.5); } catch (e) { /* */ } } return; }
    if (this.menuSrc || this.menuBusy) return; this.menuBusy = true;
    if (!this.songs) { let own = []; try { own = await (await fetch('music/own/list.json')).json(); } catch (e) { /* none */ } this.songs = own.length ? own.map((f) => 'music/own/' + encodeURIComponent(f)).sort(() => Math.random() - 0.5) : ['music/menu.m4a']; this.song = 0; }
    const url = this.songs[this.song % this.songs.length], b = await this.load(url, url); this.menuBusy = false; if (!b || !this.wantMenu || this.menuSrc) return;
    const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; g.gain.value = 0; g.gain.linearRampToValueAtTime(1, this.t + 1.2); s.connect(g).connect(this.music); if (this.songs.length === 1) s.loop = true; else s.onended = () => { this.menuSrc = null; this.song++; if (this.wantMenu) this.menuMusic(true); }; s.start(); this.menuSrc = { s, g };
  }
  /** what a place sounds like when nothing happens */
  place(id) {
    this.map = id; if (!this.ac) return; for (const b of this.beds) { b.g.gain.setTargetAtTime(0, this.t, 0.4); b.s.stop(this.t + 2); } this.beds = [];
    const bed = async (n, gain, rate = 1, lp = 20000) => { const b = await this.load(n); if (!b || this.map !== id) return; const s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; if (b.duration > 1) { s.loopStart = 0.06; s.loopEnd = b.duration - 0.06; } f.type = 'lowpass'; f.frequency.value = lp; g.gain.value = 0; g.gain.linearRampToValueAtTime(gain, this.t + 2); s.connect(f).connect(g).connect(this.ambGain); s.start(); this.beds.push({ s, g }); };
    if (id === 'flat') { bed('fridgehum_1', 0.5, 0.5); bed('wind', 0.12, 0.7, 700); } if (id === 'zone') bed('wind', 0.6, 0.8, 2600); if (id === 'metro') { bed('wind', 0.2, 0.5, 700); bed('fridgehum_1', 0.35, 0.4); } if (id === 'bones') { bed('wind', 0.34, 0.42, 500); bed('wind', 0.1, 0.9, 3000); }
  }
  drip(pos) { this.play('drip_' + (1 + Math.floor(Math.random() * 3)), pos, { gain: 0.9, rate: 0.55 + Math.random() * 0.1, verb: 0.9 }); }
  motor(pos) { this.play('vacuum_1', pos, { gain: 0.5, rate: 0.6, max: 1.2 }); if (this.ok()) this.tone(this.out(pos, 0.2), this.t, 0.55, { type: 'sawtooth', f0: 92, f1: 88, gain: 0.12, attack: 0.05 }); }
  crank(pos) { this.play('kibble_1', pos, { gain: 1, rate: 0.6 }); this.bolt(); }
  /** Miko: a wet nose at work, breath, supper */
  sniff(pos, g = 1) { if (g > 0.05) this.one('m_sniff', { n: 3, pos, gain: 2.4 * g, bend: 0.05, verb: 0.2 }); }
  pant(pos, g = 1) { if (g > 0.05) this.one('m_pant', { n: 2, pos, gain: 2.6 * g, bend: 0.05, verb: 0.2 }); }
  crunch(pos) { this.one('m_crunch', { n: 3, pos, gain: 2.2, bend: 0.07, verb: 0.25 }); }
  geiger(g = 0.3) { if (this.ok()) { const t = this.t; this.noise(this.out(null, 0.02), t, 0.012, { type: 'highpass', f0: 2600, f1: 1800, q: 3, gain: g }); this.tone(this.out(null, 0), t, 0.01, { type: 'square', f0: 1900, gain: g * 0.18 }); } }
  bark(pos) { this.one('m_bark', { n: 2, pos, gain: 2.4, bend: 0.03, verb: 0.5 }); }
  siren(pos, sec = 8) { if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.8), o = this.ac.createOscillator(), g = this.ac.createGain(), f = this.ac.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1100; o.frequency.setValueAtTime(110, t); o.frequency.linearRampToValueAtTime(430, t + sec * 0.35); o.frequency.setValueAtTime(430, t + sec * 0.6); o.frequency.linearRampToValueAtTime(90, t + sec); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.8); g.gain.setValueAtTime(0.22, t + sec * 0.7); g.gain.linearRampToValueAtTime(0, t + sec); o.connect(f).connect(g).connect(d); o.start(t); o.stop(t + sec); }
  horn(pos) { if (!this.ok()) return; const t = this.t, d = this.out(pos, 1); for (const f of [87, 110, 131]) this.tone(d, t, 3.4, { type: 'sawtooth', f0: f, f1: f * 0.985, gain: 0.12, attack: 0.25, release: 1 }); }
  buzz(pos, g = 0.5) { this.play('buzz_1', pos, { gain: g, rate: 0.9 + Math.random() * 0.2 }); }
  pour(pos) { if (this.ok()) this.noise(this.out(pos, 0.3), this.t, 2.6, { type: 'bandpass', f0: 1800, f1: 1200, q: 0.5, gain: 0.7, attack: 0.3 }); }
  get t() { return this.ac.currentTime; }
  ok() { return this.ac && this.ac.state === 'running'; }

  listener(pos, fwd) {
    if (!this.ac) return;
    const L = this.ac.listener;
    if (L.positionX) {
      const t = this.ac.currentTime;
      L.positionX.setTargetAtTime(pos.x, t, 0.02); L.positionY.setTargetAtTime(pos.y, t, 0.02); L.positionZ.setTargetAtTime(pos.z, t, 0.02);
      L.forwardX.setTargetAtTime(fwd.x, t, 0.02); L.forwardY.setTargetAtTime(fwd.y, t, 0.02); L.forwardZ.setTargetAtTime(fwd.z, t, 0.02);
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0); }
  }

  out(pos, verb = 0.3) { // destination node: spatial panner or direct
    const ac = this.ac;
    const g = ac.createGain();
    if (pos) {
      const p = ac.createPanner();
      p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2; p.maxDistance = 60; p.rolloffFactor = 1.3;
      p.positionX.value = pos.x; p.positionY.value = pos.y ?? 1.5; p.positionZ.value = pos.z;
      g.connect(p); p.connect(this.sfx);
      if (verb) { const v = ac.createGain(); v.gain.value = verb; p.connect(v); v.connect(this.verbIn); }
    } else {
      g.connect(this.sfx);
      if (verb) { const v = ac.createGain(); v.gain.value = verb; g.connect(v); v.connect(this.verbIn); }
    }
    return g;
  }

  noise(dst, t, dur, { type = 'lowpass', f0 = 2000, f1 = 200, q = 0.8, gain = 0.5, attack = 0.002, rate = 1 } = {}) {
    const ac = this.ac;
    const s = ac.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = rate;
    const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(dst);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  tone(dst, t, dur, { type = 'sine', f0 = 440, f1 = null, gain = 0.3, attack = 0.005, release = null } = {}) {
    const ac = this.ac;
    const o = ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (release ?? dur));
    o.connect(g).connect(dst); o.start(t); o.stop(t + (release ?? dur) + 0.05);
  }

  // ------------------------------------------------------------ weapons
  gun(def, upgraded) {
    if (!this.ok()) return;
    const t = this.t, s = def.sound, d = this.out(null, 0.5);
    const p = upgraded ? 0.85 : 1;
    if (s.toy) { if (s.toy !== 'none') this.toy(s.toy); if (s.toy !== 'key') return; }
    // crack
    this.noise(d, t, s.crack, { type: 'bandpass', f0: s.hi * p, f1: s.hi * 0.25, q: 0.7, gain: s.vol });
    // body
    this.noise(d, t, s.body, { type: 'lowpass', f0: s.lo * 4, f1: 60, q: 1.2, gain: s.vol * 0.9 });
    // thump
    this.tone(d, t, s.body * 0.8, { type: 'sine', f0: s.thump * p, f1: 30, gain: s.vol * 0.9 });
    if (s.mech) this.noise(d, t + 0.02, 0.03, { type: 'highpass', f0: 5000, f1: 3000, gain: 0.08 });
    if (upgraded) this.tone(d, t, 0.25, { type: 'sawtooth', f0: 900, f1: 120, gain: 0.05 });
    if (s.bell) for (const [f0, k] of [[523, 1], [1244, 0.6], [1870, 0.3]]) this.tone(d, t, 1.6, { type: 'sine', f0: f0 * p, f1: f0 * p * 0.985, gain: 0.3 * k });
    if (s.string) for (const [f0, k] of [[294, 1], [588, 0.4]]) this.tone(d, t, 0.5, { type: 'triangle', f0: f0 * p, f1: f0 * p * 0.97, gain: 0.26 * k });
    if (s.soft) for (let i = 0; i < 5; i++) this.noise(d, t + i * 0.045, 0.03, { type: 'bandpass', f0: 2600, f1: 1400, q: 2, gain: 0.09 });
    if (s.zap) {
      this.tone(d, t, 0.5, { type: 'sawtooth', f0: 1400, f1: 80, gain: 0.25 });
      this.tone(d, t, 0.4, { type: 'square', f0: 220, f1: 1800, gain: 0.08 });
      this.noise(d, t, 0.6, { type: 'bandpass', f0: 6000, f1: 800, q: 4, gain: 0.3 });
    }
  }
  /** the sounds of the toys: wood, springs, glass, a carriage bell. all low and short */
  toy(k, pos = null, x = 1) {
    if (!this.ok()) return; const t = this.t, d = this.out(pos, pos ? 0.35 : 0.12), T = (dur, o, at = 0) => this.tone(d, t + at, dur, o), N = (dur, o, at = 0) => this.noise(d, t + at, dur, o), r = 0.94 + Math.random() * 0.12;
    if (k === 'vac') { if (!this.vac) { const b = this.buf.vacuum_1; if (!b || b.then) return; const s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = b.duration * 0.25; s.loopEnd = b.duration * 0.75; s.playbackRate.value = 0.82; f.type = 'lowpass'; f.frequency.value = 2200; g.gain.value = 0; s.connect(f).connect(g).connect(this.out(null, 0.1)); s.start(); this.vac = g.gain; } const g = this.vac; g.cancelScheduledValues(t); g.setTargetAtTime(0.5, t, 0.06); g.setTargetAtTime(0, t + 0.16, 0.1); }
    else if (k === 'key') { N(0.018, { type: 'highpass', f0: 2600, f1: 1800, gain: 0.14 }); T(0.05, { f0: 210 * r, f1: 120, gain: 0.2 }); }
    else if (k === 'ding') { T(0.9, { f0: 1046, f1: 1042, gain: 0.13 }); T(0.5, { f0: 2093, f1: 2085, gain: 0.03 }); }
    else if (k === 'pop') { T(0.07, { f0: 240 * r, f1: 620 * r, gain: 0.32 }); N(0.02, { type: 'bandpass', f0: 1500, f1: 900, q: 1, gain: 0.12 }); }
    else if (k === 'tock') { T(0.06, { type: 'triangle', f0: 420 * r, f1: 250 * r, gain: 0.22 }); N(0.015, { type: 'bandpass', f0: 1800, f1: 1200, q: 1.5, gain: 0.12 }); }
    else if (k === 'thud') { T(0.16, { f0: 130 * r, f1: 48, gain: 0.55 * x }); N(0.07, { type: 'lowpass', f0: 900, f1: 200, gain: 0.4 * x }); }
    else if (k === 'whirr') { N(0.34, { type: 'bandpass', f0: 500, f1: 1500, q: 2.2, gain: 0.32, attack: 0.05 }); T(0.3, { type: 'triangle', f0: 196, f1: 294, gain: 0.08 }); }
    else if (k === 'catch') { T(0.07, { f0: 330, f1: 220, gain: 0.24 }); N(0.05, { type: 'lowpass', f0: 1400, f1: 400, gain: 0.25 }); }
    else if (k === 'crack') for (let i = 0; i < 4; i++) N(0.03, { type: 'bandpass', f0: 1900 - i * 260, f1: 900, q: 1.4, gain: 0.26 }, i * 0.026);
    else if (k === 'glass') { N(0.12, { type: 'highpass', f0: 2400, f1: 1700, gain: 0.16 * x }); for (let i = 0; i < 7; i++) T(0.1 + Math.random() * 0.16, { f0: 1300 + Math.random() * 1100, gain: 0.045 * x }, 0.02 + i * 0.035); N(0.9, { type: 'lowpass', f0: 700, f1: 300, gain: 0.16 * x, attack: 0.1 }); }
    else if (k === 'lob') { T(0.16, { type: 'triangle', f0: 150, f1: 290, gain: 0.24 }); N(0.05, { type: 'lowpass', f0: 900, f1: 300, gain: 0.3 }); }
    else if (k === 'spring') for (let i = 0; i < 5; i++) T(0.09, { type: 'triangle', f0: (i % 2 ? 210 : 290) * (1 - i * 0.07), f1: (i % 2 ? 280 : 200) * (1 - i * 0.07), gain: 0.24 * (1 - i * 0.17) }, i * 0.055);
    else if (k === 'gulp') { T(0.12, { f0: 190, f1: 420, gain: 0.3 }); T(0.1, { f0: 300, f1: 110, gain: 0.3 }, 0.1); }
    else if (k === 'spit') { T(0.24, { f0: 95, f1: 260, gain: 0.5 }); N(0.3, { type: 'lowpass', f0: 1600, f1: 300, gain: 0.5 }); }
    else if (k === 'box') { const m = [392, 494, 440, 587, 494, 659, 587, 440, 392, 494, 587, 740], n = Math.min(m.length, Math.floor((x - 0.35) / 0.25)); for (let i = 0; i < n; i++) { T(0.42, { f0: m[i] * 1.0, gain: 0.17 }, i * 0.25); T(0.16, { f0: m[i] * 2, gain: 0.045 }, i * 0.25); N(0.01, { type: 'bandpass', f0: 1600, f1: 1200, q: 2, gain: 0.07 }, i * 0.25 + 0.12); } }
  }
  /** somebody very close, saying nothing in particular */
  whisper(pos) { if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.9); for (let i = 0; i < 9; i++) { const a = t + i * 0.13 + Math.random() * 0.06, f = [900, 1500, 2300, 3100][(Math.random() * 4) | 0]; this.noise(d, a, 0.09 + Math.random() * 0.1, { type: 'bandpass', f0: f, f1: f * (0.7 + Math.random() * 0.6), q: 5, gain: 0.16 }); } }
  bell(pos) { if (!this.ok()) return; const t = this.t, d = this.out(pos, 1); for (const [f, g, l] of [[196, 0.22, 5], [233, 0.12, 4], [392, 0.1, 3], [589, 0.07, 2], [880, 0.04, 1.4]]) this.tone(d, t, l, { type: 'sine', f0: f, f1: f * 0.995, gain: g, attack: 0.004 }); this.noise(d, t, 0.05, { type: 'bandpass', f0: 1800, f1: 900, q: 1, gain: 0.2 }); }
  flutter() { if (!this.ok()) return; const t = this.t, d = this.out(null, 0.3); for (let i = 0; i < 22; i++) this.noise(d, t + i * 0.085, 0.05, { type: 'bandpass', f0: 1500 + (i % 2) * 700, f1: 700, q: 1.4, gain: 0.2 * (1 - i / 26) }); }
  dryFire() { if (!this.ok()) return; this.noise(this.out(null, 0), this.t, 0.04, { type: 'highpass', f0: 3000, f1: 2500, gain: 0.2 }); }
  click(gain = 0.25, f = 2500) { if (!this.ok()) return; this.noise(this.out(null, 0.1), this.t, 0.05, { type: 'bandpass', f0: f, f1: f * 0.6, q: 3, gain }); }
  magOut() { this.click(0.3, 1800); }
  magIn() { if (!this.ok()) return; const t = this.t, d = this.out(null, 0.1); this.noise(d, t, 0.06, { type: 'bandpass', f0: 1200, f1: 800, q: 2, gain: 0.35 }); this.noise(d, t + 0.05, 0.04, { type: 'bandpass', f0: 3000, f1: 2000, q: 3, gain: 0.3 }); }
  bolt() { if (!this.ok()) return; const t = this.t, d = this.out(null, 0.1); this.noise(d, t, 0.05, { type: 'bandpass', f0: 2500, f1: 1500, q: 2, gain: 0.3 }); this.noise(d, t + 0.09, 0.05, { type: 'bandpass', f0: 3500, f1: 2000, q: 2, gain: 0.35 }); }
  shell() { if (!this.ok()) return; this.noise(this.out(null, 0.1), this.t + 0.3 + Math.random() * 0.1, 0.05, { type: 'bandpass', f0: 6000, f1: 4000, q: 8, gain: 0.05 }); }
  swap() { this.click(0.2, 1400); }

  hitmarker(head) { this.one(head ? 'h_head' : 'h_hit', { n: head ? 2 : 3, gain: head ? 2.6 : 3, bend: 0.03 }); }
  flesh(pos, head) { if (!this.ok()) return; const d = this.out(pos, 0.1); this.noise(d, this.t, head ? 0.18 : 0.1, { type: 'lowpass', f0: head ? 1600 : 900, f1: 100, gain: head ? 0.6 : 0.35 }); }
  knife(hit) {
    if (!this.ok()) return; const t = this.t, d = this.out(null, 0.2);
    this.noise(d, t, 0.15, { type: 'bandpass', f0: 1500, f1: 5000, q: 1.5, gain: 0.25 });
    if (hit) { this.noise(d, t + 0.05, 0.12, { type: 'lowpass', f0: 800, f1: 80, gain: 0.8 }); this.tone(d, t + 0.05, 0.1, { f0: 120, f1: 50, gain: 0.5 }); }
  }
  explosion(pos) {
    if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.8);
    this.noise(d, t, 1.4, { type: 'lowpass', f0: 3000, f1: 40, gain: 1.4 });
    this.tone(d, t, 0.8, { f0: 90, f1: 25, gain: 1.0 });
    this.noise(d, t + 0.05, 0.6, { type: 'bandpass', f0: 800, f1: 100, gain: 0.5 });
  }
  pin() { this.click(0.3, 4000); }
  bounce(pos) { if (!this.ok()) return; this.noise(this.out(pos, 0.1), this.t, 0.05, { type: 'bandpass', f0: 2200, f1: 1500, q: 4, gain: 0.25 }); }
  footstep(sprint, zone = 'a') { // tile clicks, boards knock, plate rings
    if (!this.ok()) return; const d = this.out(null, 0.15), v = sprint ? 1.5 : 1;
    if (zone === 'c') this.tone(d, this.t, 0.07, { type: 'triangle', f0: 130 + Math.random() * 30, f1: 70, gain: 0.09 * v });
    if (zone === 'plate') zone = 'e'; if (zone === 'soft') { this.noise(d, this.t, 0.12, { type: 'lowpass', f0: 420, f1: 90, gain: 0.2 * v }); return; } if (zone === 'snow') { this.noise(d, this.t, 0.14, { type: 'bandpass', f0: 3000, f1: 900, q: 0.8, gain: 0.16 * v, attack: 0.02 }); return; } if (zone === 'grain') { this.noise(d, this.t, 0.26, { type: 'bandpass', f0: 4200, f1: 1600, q: 0.7, gain: 0.2 * v, attack: 0.03 }); return; }
    if (zone === 'e') { this.tone(d, this.t, 0.16, { type: 'triangle', f0: 420 + Math.random() * 90, f1: 380, gain: 0.018 * v }); this.noise(d, this.t, 0.05, { type: 'bandpass', f0: 2200, f1: 1400, q: 4, gain: 0.05 * v }); }
    if (zone === 'a') this.noise(d, this.t, 0.03, { type: 'bandpass', f0: 2600, f1: 1800, q: 2, gain: 0.05 * v });
    this.noise(d, this.t, sprint ? 0.09 : 0.07, { type: 'lowpass', f0: 600 + Math.random() * 300, f1: 80, gain: sprint ? 0.22 : 0.14, rate: 0.7 + Math.random() * 0.3 });
  }
  land() { if (!this.ok()) return; this.noise(this.out(null, 0.2), this.t, 0.14, { type: 'lowpass', f0: 500, f1: 60, gain: 0.4 }); }
  hurt(soft = false) {
    if (!this.ok()) return; const t = this.t, d = this.out(null, 0.2);
    if (soft) { this.sizzle(); return; }
    this.noise(d, t, 0.25, { type: 'lowpass', f0: 700, f1: 120, gain: 0.8 });
    this.tone(d, t, 0.3, { type: 'sawtooth', f0: 160, f1: 70, gain: 0.15 });
  }
  heartbeat() { if (!this.ok()) return; const t = this.t, d = this.out(null, 0); this.tone(d, t, 0.12, { f0: 60, f1: 40, gain: 0.6 }); this.tone(d, t + 0.18, 0.12, { f0: 55, f1: 38, gain: 0.45 }); }

  // ------------------------------------------------------------ zombies
  groan(pos, intensity = 0.5, type = 'walk', kind = 'dead') {
    if (!this.ok() || this.groans > 4) return;
    if (kind === 'chemist') { const d = this.out(pos, 0.35), t = this.t; for (let i = 0; i < 3; i++) this.noise(d, t + i * 0.22, 0.2, { type: 'bandpass', f0: 700 + i * 200, f1: 300, q: 5, gain: 0.3 }); return; } // a wet mask
    if (kind === 'soprano') { const d = this.out(pos, 0.9), t = this.t, f = [659, 622, 587][Math.floor(Math.random() * 3)]; this.tone(d, t, 1.5, { type: 'sine', f0: f, f1: f * 0.94, gain: 0.07, attack: 0.4 }); this.tone(d, t, 1.5, { type: 'triangle', f0: f * 1.5, f1: f * 1.41, gain: 0.02, attack: 0.5 }); return; }
    if (kind === 'stoker') { this.noise(this.out(pos, 0.3), this.t, 0.6, { type: 'highpass', f0: 2500, f1: 4500, gain: 0.12, attack: 0.05 }); }
    const ac = this.ac, t = this.t, d = this.out(pos, 0.35);
    this.groans++;
    const dur = type === 'scream' ? 0.7 : 0.8 + Math.random() * 0.9;
    const o = ac.createOscillator(); o.type = 'sawtooth';
    const low = kind === 'bruiser' ? 0.55 : 1;
    const base = low * (type === 'scream' ? 180 + Math.random() * 80 : 70 + Math.random() * 50);
    o.frequency.setValueAtTime(base, t);
    o.frequency.linearRampToValueAtTime(base * (type === 'scream' ? 1.8 : 0.7 + Math.random() * 0.5), t + dur);
    const lfo = ac.createOscillator(); lfo.frequency.value = 6 + Math.random() * 8;
    const lg = ac.createGain(); lg.gain.value = base * 0.12; lfo.connect(lg).connect(o.frequency);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25 * intensity, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // formants (vowel "aah/ooh")
    const sum = ac.createGain();
    for (const [f, q, a] of [[600 + Math.random() * 200, 6, 1], [1100 + Math.random() * 300, 8, 0.6], [2500, 10, 0.25]]) {
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const bg = ac.createGain(); bg.gain.value = a * 3;
      o.connect(bp).connect(bg).connect(sum);
    }
    sum.connect(g).connect(d);
    // breath noise
    this.noise(d, t, dur, { type: 'bandpass', f0: 900, f1: 500, q: 1.5, gain: 0.08 * intensity });
    o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
    setTimeout(() => this.groans--, dur * 1000);
  }
  swipe(pos) { if (!this.ok()) return; this.noise(this.out(pos, 0.2), this.t, 0.2, { type: 'bandpass', f0: 800, f1: 2500, q: 1, gain: 0.3 }); }
  plankRip(pos) {
    if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.4);
    this.noise(d, t, 0.25, { type: 'bandpass', f0: 900, f1: 300, q: 2, gain: 0.7 });
    this.noise(d, t + 0.03, 0.4, { type: 'lowpass', f0: 600, f1: 80, gain: 0.4 });
  }
  hammer(pos) {
    if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.3);
    for (let i = 0; i < 2; i++) { this.noise(d, t + i * 0.12, 0.06, { type: 'bandpass', f0: 1800, f1: 900, q: 3, gain: 0.5 }); this.tone(d, t + i * 0.12, 0.08, { f0: 300, f1: 120, gain: 0.25 }); }
  }
  gib(pos) { if (!this.ok()) return; const d = this.out(pos, 0.2); this.noise(d, this.t, 0.35, { type: 'lowpass', f0: 1400, f1: 60, gain: 0.8 }); this.noise(d, this.t + 0.02, 0.2, { type: 'bandpass', f0: 300, f1: 150, q: 2, gain: 0.5 }); }
  zap(pos) { if (!this.ok()) return; const d = this.out(pos, 0.2); this.noise(d, this.t, 0.3, { type: 'bandpass', f0: 5000, f1: 2000, q: 5, gain: 0.4 }); this.tone(d, this.t, 0.3, { type: 'square', f0: 60, gain: 0.12 }); }

  // ------------------------------------------------------------ the specials, the quest, the show
  cry(kind, pos = null) {
    if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.8);
    const roar = (f, dur, g, up = 1.5) => { this.tone(d, t, dur, { type: 'sawtooth', f0: f, f1: f * up, gain: g, attack: 0.08 }); this.tone(d, t, dur, { type: 'sawtooth', f0: f * 1.02, f1: f * up * 0.97, gain: g * 0.8, attack: 0.08 }); this.noise(d, t, dur, { type: 'bandpass', f0: f * 6, f1: f * 4, q: 1.2, gain: g * 1.6, attack: 0.05 }); };
    if (kind === 'bruiser') roar(62, 1.0, 0.3);
    if (kind === 'chemist') { for (let i = 0; i < 5; i++) this.noise(d, t + i * 0.1, 0.12, { type: 'bandpass', f0: 500 + i * 160, f1: 400, q: 5, gain: 0.4 }); }
    if (kind === 'inhale') this.noise(d, t, 1.1, { type: 'bandpass', f0: 500, f1: 2800, q: 2, gain: 0.35, attack: 0.9 });
    if (kind === 'soprano') { for (const [f, g] of [[1046, 0.22], [1318, 0.14], [1480, 0.1]]) { const o = this.ac.createOscillator(), l = this.ac.createOscillator(), lg = this.ac.createGain(), a = this.ac.createGain(); o.frequency.value = f; l.frequency.value = 6.5; lg.gain.value = f * 0.022; l.connect(lg).connect(o.frequency); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.08); a.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); o.connect(a).connect(d); o.start(t); l.start(t); o.stop(t + 1.6); l.stop(t + 1.6); } this.noise(d, t, 1.2, { type: 'highpass', f0: 3000, f1: 5000, gain: 0.12 }); }
    if (kind === 'fuse') { this.noise(d, t, 0.95, { type: 'highpass', f0: 2000, f1: 8000, gain: 0.35, attack: 0.05 }); this.tone(d, t, 0.95, { type: 'sawtooth', f0: 90, f1: 420, gain: 0.14, attack: 0.1 }); }
    if (kind === 'phone') { // a voice you cannot quite make out
      const h = this.ac.createBiquadFilter(); h.type = 'bandpass'; h.frequency.value = 1300; h.Q.value = 1.2; h.connect(d);
      for (let i = 0; i < 15; i++) { const s = t + i * 0.17 + (i % 5 === 4 ? 0.1 : 0), f = 95 + (i * 37 % 45); this.tone(h, s, 0.14, { type: 'sawtooth', f0: f, f1: f * (0.8 + (i * 13 % 5) * 0.09), gain: 0.5 }); this.noise(h, s, 0.05, { type: 'bandpass', f0: 2400, f1: 1600, q: 2, gain: 0.2 }); }
      this.noise(h, t, 2.8, { type: 'bandpass', f0: 1500, f1: 1400, q: 0.6, gain: 0.05, attack: 0.05 });
    }
    if (kind === 'boss') { roar(41, 2.0, 0.34, 0.8); this.tone(d, t, 1.8, { type: 'square', f0: 31, f1: 28, gain: 0.14, attack: 0.1 }); }
    if (kind === 'bossdie') { roar(70, 3.0, 0.3, 0.3); this.noise(d, t, 3, { type: 'bandpass', f0: 3000, f1: 200, q: 1.5, gain: 0.4, attack: 0.3 }); }
  }
  clang(pos, g = 1) { if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.5); for (const [f, k] of [[523, 0.12], [1187, 0.08], [1913, 0.05]]) this.tone(d, t, 0.35, { type: 'triangle', f0: f * (0.96 + Math.random() * 0.08), gain: k * g, attack: 0.001 }); this.noise(d, t, 0.05, { type: 'highpass', f0: 3000, f1: 2000, gain: 0.3 * g }); }
  stomp(pos) { this.one('m_stomp', { n: 3, pos, gain: 2.6, bend: 0.06, verb: 0.3 }); }
  thud(pos) { if (!this.ok()) return; this.noise(this.out(pos, 0.2), this.t, 0.16, { type: 'lowpass', f0: 380, f1: 60, gain: 0.45 }); }
  splash(pos) { if (!this.ok()) return; const d = this.out(pos, 0.2); this.noise(d, this.t, 0.3, { type: 'bandpass', f0: 1400, f1: 400, q: 1.5, gain: 0.45 }); this.noise(d, this.t + 0.05, 0.7, { type: 'highpass', f0: 5000, f1: 6500, gain: 0.07 }); }
  sizzle() { if (!this.ok()) return; this.noise(this.out(null, 0.1), this.t, 0.28, { type: 'highpass', f0: 3800, f1: 6000, gain: 0.16, attack: 0.02 }); }
  ring(pos) { if (!this.ok()) return; const d = this.out({ x: pos.x, y: 1.5, z: pos.z }, 0.6), t = this.t; for (let k = 0; k < 2; k++) for (let i = 0; i < 11; i++) { this.tone(d, t + k * 0.75 + i * 0.045, 0.06, { type: 'triangle', f0: i % 2 ? 1480 : 1244, gain: 0.3, attack: 0.001 }); } }
  tick(pos, g = 0.3) { if (!this.ok()) return; this._tk = !this._tk; this.noise(this.out(pos, 0.3), this.t, 0.025, { type: 'bandpass', f0: this._tk ? 3200 : 2500, f1: 2000, q: 6, gain: g * 1.6 }); }
  chime(n = 1) { if (!this.ok()) return; const d = this.out(null, 0.8), t = this.t; for (let i = 0; i < n; i++) { const f = [392, 440, 523, 587, 784][i]; this.tone(d, t + i * 0.16, 1.6, { type: 'sine', f0: f, gain: 0.13, attack: 0.002 }); this.tone(d, t + i * 0.16, 1.0, { type: 'sine', f0: f * 2.76, gain: 0.03, attack: 0.002 }); } }
  steam(pos) { if (!this.ok()) return; this.noise(this.out(pos, 0.4), this.t, 1.8, { type: 'highpass', f0: 1800, f1: 3500, gain: 0.35, attack: 0.05 }); }
  glass(pos) { if (!this.ok()) return; const d = this.out(pos, 0.5), t = this.t; this.noise(d, t, 0.3, { type: 'highpass', f0: 4000, f1: 6000, gain: 0.6 }); for (let i = 0; i < 9; i++) this.tone(d, t + Math.random() * 0.5, 0.12, { type: 'sine', f0: 2200 + Math.random() * 3600, gain: 0.05, attack: 0.001 }); this.noise(d, t + 0.05, 0.9, { type: 'lowpass', f0: 900, f1: 100, gain: 0.6 }); }
  projectorTick(sec = 3) { if (!this.ok()) return; const d = this.out(null, 0.2), t = this.t; for (let i = 0; i < sec * 12; i++) this.noise(d, t + i / 12, 0.022, { type: 'bandpass', f0: i % 2 ? 2600 : 1900, f1: 1500, q: 3, gain: 0.05 }); }
  reelStop() { if (!this.ok()) return; const d = this.out(null, 0.5), t = this.t; let s = 0; for (let i = 0; i < 16; i++) { this.noise(d, t + s, 0.03, { type: 'bandpass', f0: 2200 - i * 70, f1: 1200, q: 3, gain: 0.2 }); s += 0.035 + i * i * 0.0011; } }
  lampOn() { if (!this.ok()) return; const d = this.out(null, 0.5), t = this.t; this.noise(d, t, 0.08, { type: 'lowpass', f0: 1800, f1: 200, gain: 0.5 }); this.tone(d, t, 1.1, { type: 'sawtooth', f0: 90, f1: 240, gain: 0.07, attack: 0.6 }); }
  chord(notes, gap = 0.5, gain = 0.1) { if (!this.ok()) return; const d = this.music, t = this.t; notes.forEach((m, i) => { const f = 440 * Math.pow(2, (m - 69) / 12); this.tone(d, t + i * gap, 3, { type: 'triangle', f0: f, gain, attack: 0.02 }); this.tone(d, t + i * gap, 3, { type: 'sine', f0: f / 2, gain: gain * 0.7 }); }); }

  // the pulse under the action: how much is after you, and the show itself
  boss(on) { this.show = on; }
  pulse(dt, heat) {
    if (!this.ok()) return; this._heat = (this._heat || 0) + (heat - (this._heat || 0)) * Math.min(1, dt * 0.5); const h = this.show ? 1 : this._heat; if (h < 0.12) { this._next = 0; return; }
    const t = this.t, step = 60 / (this.show ? 132 : 96) / 2; if (!this._next || this._next < t - 0.5) { this._next = t + 0.05; this._beat = 0; }
    while (this._next < t + 0.12) {
      const b = this._beat++, s = this._next, d = this.music; this._next += step;
      if (b % 4 === 0) this.tone(d, s, 0.24, { f0: 74, f1: 36, gain: 0.34 * h }); if (this.show && b % 4 === 2) this.noise(d, s, 0.12, { type: 'bandpass', f0: 1800, f1: 900, q: 1, gain: 0.16 });
      if (h > 0.35) this.noise(d, s, 0.03, { type: 'highpass', f0: 7000, f1: 6000, gain: (b % 2 ? 0.035 : 0.018) * h });
      if (h > 0.55 || this.show) { const line = this.show ? [33, 33, 45, 33, 34, 34, 46, 40] : [33, null, 33, null, 33, null, 34, null], m = line[b % 8]; if (m) this.tone(d, s, step * 0.9, { type: 'sawtooth', f0: 440 * Math.pow(2, (m - 69) / 12), gain: 0.07 * h }); }
      if (this.show && b % 16 === 0) for (const m of b % 32 ? [57, 60, 64] : [58, 61, 65]) this.tone(d, s, step * 14, { type: 'sawtooth', f0: 440 * Math.pow(2, (m - 69) / 12), gain: 0.018, attack: 0.4 });
    }
  }

  // ------------------------------------------------------------ world / UI
  buy() { this.one('u_buy', { gain: 1.9, bend: 0.02 }); }
  deny() { this.one('u_no', { gain: 2 }); }
  doorOpen(pos) {
    if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.6);
    this.noise(d, t, 1.4, { type: 'lowpass', f0: 300, f1: 60, gain: 0.8, attack: 0.1 });
    this.tone(d, t, 1.2, { type: 'sawtooth', f0: 55, f1: 40, gain: 0.15, attack: 0.2 });
    this.noise(d, t + 1.1, 0.3, { type: 'lowpass', f0: 800, f1: 50, gain: 0.9 });
  }
  powerOn(pos) {
    if (!this.ok()) return; const t = this.t, d = this.out(null, 0.8);
    this.noise(d, t, 0.4, { type: 'lowpass', f0: 1200, f1: 50, gain: 1.2 });
    this.tone(d, t + 0.3, 3.5, { type: 'sawtooth', f0: 30, f1: 120, gain: 0.12, attack: 1.5 });
    this.tone(d, t + 0.3, 3.5, { type: 'sine', f0: 60, f1: 240, gain: 0.2, attack: 1.5 });
    for (let i = 0; i < 4; i++) this.noise(d, t + 1 + i * 0.4, 0.2, { type: 'lowpass', f0: 600, f1: 80, gain: 0.6 });
  }
  /** little melodies */
  melody(notes, { type = 'square', gain = 0.07, dst = null, tempo = 0.14, detune = 0 } = {}) {
    if (!this.ok()) return 0;
    const d = dst || this.out(null, 0.3);
    let t = this.t;
    for (const n of notes) {
      const [m, len] = Array.isArray(n) ? n : [n, 1];
      if (m !== null) {
        const f = 440 * Math.pow(2, (m - 69) / 12);
        this.tone(d, t, tempo * len * 0.95, { type, f0: f * (1 + detune), gain });
        this.tone(d, t, tempo * len * 0.9, { type: 'triangle', f0: f / 2, gain: gain * 0.8 });
      }
      t += tempo * len;
    }
    return t - this.t;
  }
  jingle(perk) { return this.one('t_' + perk, { gain: 1.3, verb: 0.15 }); }
  musicBox() { this.one('c_open', { gain: 1.6, verb: 0.2 }); }
  crateFind() { this.one('c_find', { gain: 1.6, verb: 0.2 }); }
  /** the spring runs down: the crate is about to move */
  dollLaugh() { this.one('c_gone', { gain: 1.7, verb: 0.3 }); }
  roundStart(dark = false) { this.one(dark ? 'r_dark' : 'r_start', { gain: 1.9, music: true }); }
  roundEnd() { this.one('r_end', { gain: 1.9, music: true }); }
  gameOver() { this.one('r_over', { gain: 1.9, music: true }); }
  powerupSpawn(pos) { if (!this.ok()) return; const d = this.out(pos, 0.4); this.tone(d, this.t, 0.6, { type: 'sine', f0: 600, f1: 1200, gain: 0.2 }); this.tone(d, this.t + 0.1, 0.6, { type: 'sine', f0: 900, f1: 1800, gain: 0.1 }); }
  powerupGrab() { if (!this.ok()) return; this.one('c_find', { gain: 2.1, rate: 1.12, verb: 0.3 }); this.tone(this.out(null, 0.3), this.t, 0.5, { f0: 110, f1: 55, gain: 0.22 }); }
  nuke() { if (!this.ok()) return; const t = this.t, d = this.out(null, 1); this.noise(d, t, 3, { type: 'lowpass', f0: 2000, f1: 30, gain: 1.6, attack: 0.05 }); this.tone(d, t, 2.5, { f0: 70, f1: 20, gain: 1.0 }); }
  drink() { this.one('t_drink', { gain: 2 }); }
  upgradeMachine() {
    if (!this.ok()) return; const t = this.t, d = this.out(null, 0.7);
    for (let i = 0; i < 8; i++) { this.noise(d, t + i * 0.45, 0.2, { type: 'lowpass', f0: 1200, f1: 80, gain: 0.5 }); this.tone(d, t + i * 0.45, 0.25, { type: 'square', f0: 80 + i * 10, gain: 0.06 }); }
    this.tone(d, t, 3.6, { type: 'sawtooth', f0: 60, f1: 180, gain: 0.08, attack: 0.5 });
    this.melody([[69, 1], [72, 1], [76, 1], [81, 3]], { type: 'triangle', gain: 0.07, tempo: 0.18 });
  }
  menuMove() { this.one('u_move', { n: 3, gain: 2.9, bend: 0.03 }); }
  menuOk() { this.one('u_ok', { gain: 1.9 }); }
  menuBack() { this.one('u_back', { gain: 1.9 }); }
  /** the points stall: the card over the counter, the tap, the buttons running into the dish, ready */
  cardSlide() { this.one('u_slide', { gain: 1.9 }); }
  cardTap() { this.one('u_tap', { gain: 1.9 }); }
  buttons(points) { this.one('u_pour_' + (points >= 6000 ? 4 : points >= 3000 ? 3 : points >= 1500 ? 2 : 1), { gain: 1.9 }); }
  ready() { this.one('u_ready', { gain: 1.9 }); }

  // ------------------------------------------------------------ ambience
  startAmbience() {
    const ac = this.ac, t = ac.currentTime;
    const g = ac.createGain(); g.gain.value = 0.0; g.gain.linearRampToValueAtTime(1, t + 3); g.connect(this.music);
    this.ambGain = g;
    for (const [f, gg] of [[41.2, 0.05], [41.7, 0.05], [61.7, 0.025]]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
      const og = ac.createGain(); og.gain.value = gg;
      o.connect(lp).connect(og).connect(g); o.start();
    }
    const n = ac.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 400; nf.Q.value = 0.6;
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.07; const lg = ac.createGain(); lg.gain.value = 250; lfo.connect(lg).connect(nf.frequency); lfo.start();
    const ng = ac.createGain(); ng.gain.value = 0.05;
    n.connect(nf).connect(ng).connect(g); n.start();
    this.humGain = ac.createGain(); this.humGain.gain.value = 0; this.humGain.connect(g);
    const hum = ac.createOscillator(); hum.type = 'square'; hum.frequency.value = 60; const hl = ac.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 300;
    hum.connect(hl).connect(this.humGain); hum.start();
  }
  setHum(on) { if (this.humGain) this.humGain.gain.setTargetAtTime(on ? 0.025 : 0, this.ac.currentTime, 1); }
  creak(pos) {
    if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.9);
    if (Math.random() < 0.5) { this.tone(d, t, 1.5, { type: 'sawtooth', f0: 80 + Math.random() * 60, f1: 50, gain: 0.04, attack: 0.3 }); }
    else { this.noise(d, t, 0.4, { type: 'bandpass', f0: 1500 + Math.random() * 2000, f1: 800, q: 6, gain: 0.12 }); this.noise(d, t + 0.3, 1.0, { type: 'lowpass', f0: 300, f1: 60, gain: 0.15 }); }
  }
}
