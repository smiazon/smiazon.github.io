// DEAD SHIFT — sound. Guns, reloads, steps, the dead, wood, glass and machines are recordings, cut and layered by sfx/make_real.py and packed in
// sfx/real.bin (all CC0, sfx/CREDITS.md). What is still made here with WebAudio is music and tone: the pulse, the drones, chords, the soprano. The sticks, card, buttons, tonics, music box and Miko are layered from recordings by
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
    this.startAmbience(); this.place(this.map); this.unpack();
    for (const n of ['drip_1', 'drip_2', 'drip_3', 'buzz_1', 'vacuum_1', 'siren_1', 'kibble_1', 'crackle_1', 'crackle_2', 'thunder_1', 'radiostatic', 'rumble_1', ...HAND]) this.load(n);
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = this.mute ? 0 : v; }
  setMusic(v) { this.musicVol = v; if (this.music) this.music.gain.value = v; }

  // ------------------------------------------------------------ recordings
  /** every sound of sfx/make_real.py, from one file. takes: how many there are of each */
  async unpack() { try { const b = await (await fetch('sfx/real.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let at = 4 + n; this.takes = {}; for (const [k, l] of list) { const s = k.replace(/_\d+$/, ''); this.takes[s] = (this.takes[s] || 0) + 1; this.ac.decodeAudioData(b.slice(at, at + l)).then((q) => { this.buf[k] = q; }, () => {}); at += l; } } catch (e) { /* quiet, then */ } }
  /** one of them, never the same take twice in a row */
  real(k, pos = null, o = {}) { const n = this.takes?.[k]; return n ? this.one(n > 1 ? k : k + '_1', { n: n > 1 ? n : 0, pos, bend: 0.04, verb: 0.25, ...o }) : 0; }
  async load(n, url = `sfx/${n}.m4a`) { if (this.buf[n]) return this.buf[n]; return this.buf[n] = (async () => { try { const b = await (await fetch(url)).arrayBuffer(); return this.buf[n] = await this.ac.decodeAudioData(b); } catch (e) { return this.buf[n] = null; } })(); }
  play(n, pos, { gain = 1, rate = 1, verb = 0.3, max = 9 } = {}) { const b = this.buf[n]; if (!this.ok() || !b || b.then) return; const s = this.ac.createBufferSource(), d = this.out(pos, verb), g = this.ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(d); s.start(); if (b.duration > max) { g.gain.setValueAtTime(gain, this.t + max - 0.8); g.gain.linearRampToValueAtTime(0, this.t + max); s.stop(this.t + max); } }
  /** one of the handmade sounds. n of them: never the same take twice in a row. returns how long it lasts */
  one(name, { n = 0, pos = null, gain = 1, rate = 1, verb = 0, bend = 0, music = false, secs = 0 } = {}) {
    if (!this.ok()) return 0; this.took ||= {}; let k = name; if (n) { let i = 1 + Math.floor(Math.random() * n); if (i === this.took[name]) i = i % n + 1; this.took[name] = i; k = `${name}_${i}`; } const b = this.buf[k]; if (!b || b.then) return 0;
    const s = this.ac.createBufferSource(), g = this.ac.createGain(), r = rate * (1 + (Math.random() - 0.5) * 2 * bend); s.buffer = b; s.playbackRate.value = r; g.gain.value = gain; s.connect(g).connect(music ? this.music : this.out(pos, verb)); s.start(); if (secs && secs < b.duration / r) { g.gain.setValueAtTime(gain, this.t + secs - 0.05); g.gain.linearRampToValueAtTime(0, this.t + secs); s.stop(this.t + secs + 0.02); } return b.duration / r;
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
  siren(pos, sec = 8) { this.real('d_siren', pos, { secs: sec, bend: 0, verb: 0.8, gain: 1.4 }); }
  horn(pos) { this.real('d_horn', pos, { verb: 1, bend: 0.01, gain: 1.5 }); }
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
    const s = def.sound; if (s.toy === 'none') return;
    if (s.toy && s.toy !== 'key') return this.toy(s.toy);
    this.real('g_' + def.id, null, { rate: upgraded ? 0.88 : 1, bend: 0.025, verb: 0.4, gain: 1.15 });
  }
  /** the sounds of the toys: wood, springs, glass, a carriage bell. all low and short */
  toy(k, pos = null, x = 1) {
    if (!this.ok()) return;
    if (k === 'vac') { const t = this.t; if (!this.vac) { const b = this.buf.vacuum_1; if (!b || b.then) return; const s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = b.duration * 0.25; s.loopEnd = b.duration * 0.75; s.playbackRate.value = 0.82; f.type = 'lowpass'; f.frequency.value = 2200; g.gain.value = 0; s.connect(f).connect(g).connect(this.out(null, 0.1)); s.start(); this.vac = g.gain; } const g = this.vac; g.cancelScheduledValues(t); g.setTargetAtTime(0.5, t, 0.06); g.setTargetAtTime(0, this.t + 0.16, 0.1); }
    if (k === 'key') this.real('g_typist'); else this.real('t_' + k, pos, { verb: pos ? 0.35 : 0.12, gain: k === 'thud' || k === 'glass' ? x : 1, secs: k === 'box' ? x : 0 });
  }
  /** a comb and a pin: notes counted in half steps from middle C */
  plink(notes, pos = null, gap = 0.18) { if (!this.ok()) return; const t = this.t, d = this.out(pos, 0.5); notes.forEach((n, i) => { const f = 523 * 2 ** (n / 12); this.tone(d, t + i * gap, 0.9, { f0: f, gain: 0.2 }); this.tone(d, t + i * gap, 0.3, { f0: f * 3, gain: 0.04 }); this.noise(d, t + i * gap, 0.012, { type: 'bandpass', f0: 2400, f1: 1600, q: 2, gain: 0.1 }); }); }
  /** the tune in the big music box: three beats in a bar, slower and slower as the spring runs down. ours, nobody else's */
  waltz(pos, sec = 12, gain = 1) {
    if (!this.ok()) return; const d = this.out(pos, 0.6), T = this.t, M = [7, null, 4, 5, null, 2, 4, 5, 7, 12, null, null, 11, null, 7, 9, null, 5, 7, 5, 4, 2, null, null], B = [0, 5, 0, 7, 0, 5, 7, 0]; let t = 0.05, i = 0;
    while (t < sec - 0.3) { const beat = 0.23 + 0.16 * Math.max(0, (t - sec + 4) / 4) ** 2, n = M[i % M.length], bar = B[(i / 3 | 0) % B.length]; if (n !== null) { const f = 523 * 2 ** (n / 12); this.tone(d, T + t, 0.8, { f0: f, gain: 0.2 * gain }); this.tone(d, T + t, 0.22, { f0: f * 3, gain: 0.035 * gain }); } const l = 131 * 2 ** ((i % 3 ? bar + (i % 3 === 1 ? 4 : 7) : bar) / 12); this.tone(d, T + t, i % 3 ? 0.18 : 0.4, { type: 'triangle', f0: l * (i % 3 ? 2 : 1), gain: (i % 3 ? 0.07 : 0.16) * gain }); t += beat; i++; }
  }
  /** somebody very close, saying nothing in particular */
  whisper(pos) { this.real('d_whisper', pos, { verb: 0.9, gain: 1.6 }); }
  bell(pos) { this.real('d_bell', pos, { verb: 1 }); }
  flutter() { this.real('d_flutter'); }
  dryFire() { this.real('w_dry'); }
  click(gain = 0.25, f = 2500) { if (!this.ok()) return; this.noise(this.out(null, 0.1), this.t, 0.05, { type: 'bandpass', f0: f, f1: f * 0.6, q: 3, gain }); }
  magOut() { this.real('w_out'); }
  magIn() { this.real('w_in'); }
  bolt() { this.real('w_bolt'); }
  pump() { this.real('w_pump'); }
  shell(hull = false) { if (this.ok()) setTimeout(() => this.real(hull ? 'w_hull' : 'w_shell', null, { bend: 0.08 }), 420 + Math.random() * 120); }
  swap() { this.real('w_swap'); }

  hitmarker(head) { this.one(head ? 'h_head' : 'h_hit', { n: head ? 2 : 3, gain: head ? 2.6 : 3, bend: 0.03 }); }
  flesh(pos, head) { this.real('x_flesh', pos, { gain: head ? 1.3 : 1, bend: 0.08, verb: 0.1 }); }
  knife(hit) { this.real('x_swing'); if (hit) this.real('x_cut'); }
  explosion(pos) { this.real('x_boom', pos, { gain: 1.5, verb: 0.8 }); }
  pin() { this.real('w_pin'); }
  bounce(pos) { this.real('w_bounce', pos); }
  footstep(sprint, zone = 'a') { this.real({ c: 's_wood', wood: 's_wood', d: 's_stone', e: 's_plate', plate: 's_plate', soft: 's_soft', snow: 's_snow', grain: 's_grain' }[zone] || 's_stone', null, { gain: sprint ? 1.5 : 1, bend: 0.07, verb: 0.15 }); }
  land() { this.real('x_land'); }
  hurt(soft = false) { this.real(soft ? 'x_sizzle' : 'x_hurt'); }
  heartbeat() { this.real('x_heart', null, { verb: 0, bend: 0 }); }

  // ------------------------------------------------------------ zombies
  groan(pos, intensity = 0.5, type = 'walk', kind = 'dead') {
    if (!this.ok() || this.groans > 4) return;
    if (kind === 'soprano') { const d = this.out(pos, 0.9), t = this.t, f = [659, 622, 587][Math.floor(Math.random() * 3)]; this.tone(d, t, 1.5, { type: 'sine', f0: f, f1: f * 0.94, gain: 0.07, attack: 0.4 }); this.tone(d, t, 1.5, { type: 'triangle', f0: f * 1.5, f1: f * 1.41, gain: 0.02, attack: 0.5 }); return; }
    if (kind === 'stoker') this.real('d_steam', pos, { gain: 0.35, secs: 0.7, rate: 1.2 });
    const dur = this.real(kind === 'chemist' ? 'z_mask' : kind === 'bruiser' ? 'z_big' : type === 'scream' ? 'z_run' : 'z_walk', pos, { gain: 0.6 + intensity * 0.9, bend: 0.1, verb: 0.35 }); if (!dur) return;
    this.groans++; setTimeout(() => this.groans--, dur * 1000);
  }
  swipe(pos) { this.real('x_swipe', pos); }
  plankRip(pos) { this.real('x_rip', pos, { verb: 0.4 }); }
  hammer(pos) { this.real('x_hammer', pos); }
  gib(pos) { this.real('x_gib', pos); }
  zap(pos) { this.real('x_zap', pos); }

  // ------------------------------------------------------------ the specials, the quest, the show
  cry(kind, pos = null) {
    if (!this.ok()) return; if (kind !== 'soprano') { if (kind === 'chemist') { this.real('z_mask', pos, { gain: 1.6, rate: 1.1 }); this.real('t_blub', pos); } else this.real('c_' + kind, pos, { verb: 0.8, gain: 1.3 }); return; }
    const t = this.t, d = this.out(pos, 0.8);
    for (const [f, g] of [[1046, 0.22], [1318, 0.14], [1480, 0.1]]) { const o = this.ac.createOscillator(), l = this.ac.createOscillator(), lg = this.ac.createGain(), a = this.ac.createGain(); o.frequency.value = f; l.frequency.value = 6.5; lg.gain.value = f * 0.022; l.connect(lg).connect(o.frequency); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.08); a.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); o.connect(a).connect(d); o.start(t); l.start(t); o.stop(t + 1.6); l.stop(t + 1.6); } this.noise(d, t, 1.2, { type: 'highpass', f0: 3000, f1: 5000, gain: 0.12 });
  }
  clang(pos, g = 1) { this.real('x_clang', pos, { gain: g, verb: 0.5 }); }
  stomp(pos) { this.one('m_stomp', { n: 3, pos, gain: 2.6, bend: 0.06, verb: 0.3 }); }
  thud(pos) { this.real('x_thud', pos); }
  splash(pos) { this.real('x_splash', pos); }
  sizzle() { this.real('x_sizzle'); }
  ring(pos) { this.real('d_ring', { x: pos.x, y: 1.5, z: pos.z }, { verb: 0.6, bend: 0 }); }
  tick(pos, g = 0.3) { this.real('d_tick', pos, { gain: g * 3 }); }
  chime(n = 1) { for (let i = 0; i < n; i++) setTimeout(() => this.one(`d_chime_${i + 1}`, { verb: 0.8, gain: 1.4 }), i * 160); }
  steam(pos) { this.real('d_steam', pos); }
  glass(pos) { this.real('x_smash', pos, { verb: 0.5 }); }
  projectorTick(sec = 3) { this.real('d_reel', null, { secs: sec, bend: 0 }); }
  reelStop() { this.real('d_reelstop'); }
  lampOn() { this.real('d_lamp'); }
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
  doorOpen(pos) { this.real('d_open', pos, { verb: 0.6, gain: 1.3 }); }
  powerOn() { this.real('d_power', null, { verb: 0.6, bend: 0 }); }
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
  powerupSpawn(pos) { this.real('d_wake', pos, { gain: 1.5 }); }
  powerupGrab() { if (!this.ok()) return; this.one('c_find', { gain: 2.1, rate: 1.12, verb: 0.3 }); this.tone(this.out(null, 0.3), this.t, 0.5, { f0: 110, f1: 55, gain: 0.22 }); }
  nuke() { this.real('d_nuke', null, { verb: 0.9 }); }
  drink() { this.one('t_drink', { gain: 2 }); }
  upgradeMachine() { this.real('d_works', null, { bend: 0, verb: 0.5 }); }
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
  creak(pos) { this.real('d_creak', pos, { verb: 0.9, gain: 1.4 }); }
}
