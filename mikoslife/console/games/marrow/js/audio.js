// MARROW SPRING: sound. Music comes as layers that stay in step: a lonely chord, then drums and bass, then the walls of guitar.
// Climb and it thickens. Fall and it thins to the chord. Bones, page and stamp are recordings (CC0), the spring and the rest is made here.
import { clamp, smooth } from './util.js';

const PAD = 0.25, HZ = 32000; // every file has a quarter second of itself on both ends, the loop runs inside it
const PIECE = { menu: { f: ['menu'], len: 32 * 4 * 60 / 76 }, climb1: { f: ['climb1_a', 'climb1_b', 'climb1_c'], len: 32 * 4 * 60 / 88 }, climb2: { f: ['climb2_a', 'climb2_b', 'climb2_c'], len: 24 * 4 * 60 / 70 }, top: { f: ['top'], len: 16 * 4 * 60 / 63 } };
const url = (p) => new URL('../' + p, import.meta.url).href, R = Math.random;

export class Sound {
  constructor() { this.ac = null; this.enabled = true; this.volume = 0.85; this.want = 'menu'; this.sceneName = 'menu'; this.play = null; this.thin = 0; this.h = 0; this.last = {}; this.S = {}; this.own = null; }
  setEnabled(on) { this.enabled = on; this._vol(0.05); if (on) this.unlock(); }
  hush(on) { this.hushed = on; this._vol(on ? 0.08 : 0.3); }
  _vol(t) { if (this.ac) this.master.gain.setTargetAtTime(this.enabled && !this.hushed ? this.volume : 0, this.t, t); }
  get t() { return this.ac.currentTime; }

  unlock() {
    if (!this.enabled) return; if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const ac = (this.ac = new AC());
    this.master = ac.createGain(); this.master.gain.value = this.hushed ? 0 : this.volume; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2; this.under = ac.createBiquadFilter(); this.under.type = 'lowpass'; this.under.frequency.value = 20000; this.under.Q.value = 0.4; this.master.connect(this.under).connect(comp).connect(ac.destination);
    this.sfx = ac.createGain(); this.sfx.gain.value = 0.85; this.sfx.connect(this.master); this.mus = ac.createGain(); this.mus.gain.value = 0.62; this.musF = ac.createBiquadFilter(); this.musF.type = 'lowpass'; this.musF.frequency.value = 20000; this.musF.Q.value = 0.3; this.mus.connect(this.musF).connect(this.master);
    // the same long room the guitars stand in
    this.verb = ac.createConvolver(); const n = ac.sampleRate * 3.4 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const u = i / n; l += (R() * 2 - 1 - l) * (0.75 - 0.6 * u); d[i] = l * Math.pow(1 - u, 2.8); } } this.verb.buffer = ir; this.verbIn = ac.createGain(); this.verbIn.gain.value = 0.55; this.verbIn.connect(this.verb).connect(this.master);
    const nb = (this.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = R() * 2 - 1;
    // things that sound all the time, mostly at nothing: the coil, the wind, the vents
    const osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; }, bed = (type, f, q, to) => { const s = ac.createBufferSource(), F = ac.createBiquadFilter(), G = ac.createGain(); s.buffer = nb; s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = q; G.gain.value = 0; s.connect(F).connect(G).connect(to); s.start(0, R()); return { F, G }; };
    this.chG = ac.createGain(); this.chG.gain.value = 0; this.chF = ac.createBiquadFilter(); this.chF.type = 'lowpass'; this.chF.frequency.value = 400; this.chF.Q.value = 7; this.chF.connect(this.chG).connect(this.sfx); this.chO = osc('triangle', 90, this.chF); this.chO2 = osc('sawtooth', 45, this.chF);
    this.wind = bed('bandpass', 500, 0.8, this.master); this.whis = bed('bandpass', 1400, 9, this.verbIn); this.vent = bed('bandpass', 240, 1.1, this.master); this.rush = bed('highpass', 900, 0.5, this.master);
    for (const k of ['bone_1', 'bone_2', 'bone_3', 'bone_4', 'stamp_1', 'page_1', 'page_3', 'splash_1', 'splash_2', 'shutter']) this._load('sfx/' + k + '.m4a', 0).then((b) => { this.S[k] = b; }).catch(() => {});
    fetch(url('music/own/list.json')).then((r) => (r.ok ? r.json() : [])).catch(() => []).then((L) => { if (L.length) this._ownSongs(L); else if (L.menu?.length) this._menuSongs(L.menu); this._go(); });
  }
  async _load(p, hz = HZ) { const a = await (await fetch(url(p))).arrayBuffer(); if (!hz) return this.ac.decodeAudioData(a); const o = new OfflineAudioContext(2, 1, hz); return o.decodeAudioData(a); }

  // ------------------------------------------------ music
  _ownSongs(L) { const a = L.map((v) => [R(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]), el = new Audio(); let i = 0; const next = () => { el.src = url('music/own/' + encodeURIComponent(a[i++ % a.length])); el.play().catch(() => {}); }; el.addEventListener('ended', next); this.own = { el, next, on: false }; this.ac.createMediaElementSource(el).connect(this.mus); }
  // the owner's own songs for the first page only: they fade out when the climb begins and go on where they stopped
  _menuSongs(L) {
    const el = new Audio(), g = this.ac.createGain(), K = 'marrow.song'; let at = {}; try { at = JSON.parse(localStorage.getItem(K)) || {}; } catch {} let i = Math.max(0, L.indexOf(at.f)); g.gain.value = 0; this.ac.createMediaElementSource(el).connect(g).connect(this.mus);
    const load = (s) => { el.src = url('music/own/' + encodeURIComponent(L[i])); if (s) el.addEventListener('loadedmetadata', () => { el.currentTime = Math.min(s, el.duration - 5); }, { once: true }); }, keep = () => { try { localStorage.setItem(K, JSON.stringify({ f: L[i], s: Math.round(el.currentTime) })); } catch {} };
    load(at.s); el.addEventListener('ended', () => { i = (i + 1) % L.length; load(0); if (this.menu.on) el.play().catch(() => {}); }); el.addEventListener('error', () => { this.menu = null; this._go(); }, { once: true }); addEventListener('pagehide', keep);
    this.menu = { el, g, on: false, set: (on) => { if (on === this.menu.on) return; this.menu.on = on; clearTimeout(this.menu.t); g.gain.cancelScheduledValues(this.t); g.gain.setTargetAtTime(on ? 1.15 : 0, this.t, on ? 0.8 : 0.5); if (on) el.play().catch(() => {}); else { keep(); this.menu.t = setTimeout(() => el.pause(), 2600); } } };
  }
  scene(name) { this.sceneName = name; if (name === 'menu') this.want = 'menu'; else if (name === 'photo') this.want = 'top'; else if (name === 'climb' && (this.want === 'menu' || this.want === 'top')) this.want = this.h > 7500 ? 'climb2' : 'climb1'; if (name !== 'climb') this.beds(0, 0, 0); if (this.ac) { this.musF.frequency.setTargetAtTime(name === 'pause' ? 700 : 20000, this.t, 0.25); this.mus.gain.setTargetAtTime(name === 'pause' ? 0.4 : 0.62, this.t, 0.3); this._go(); } }
  async _go() { // bring the wanted piece in and let the old one ring out
    if (!this.ac) return; if (this.own) { if (!this.own.on) { this.own.on = true; this.own.next(); } return; } if (this.menu) { const m = this.want === 'menu'; this.menu.set(m); if (m) { const o = this.play; if (o) { for (const v of o.v) { v.g.gain.setTargetAtTime(0, this.t, 0.9); v.s.stop(this.t + 5); } this.play = null; } return; } } if (this.loading || (this.play && this.play.name === this.want)) return; const name = (this.loading = this.want), P = PIECE[name]; let bufs; try { bufs = await Promise.all(P.f.map((f) => this._load('music/' + f + '.m4a'))); } catch { this.loading = null; return; } this.loading = null; if (name !== this.want || (this.menu && name === 'menu')) return this._go();
    const t = this.t + 0.06, old = this.play; if (old) { for (const v of old.v) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.9); v.s.stop(t + 5); } }
    this.play = { name, v: bufs.map((b, i) => { const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + P.len; g.gain.value = 0; s.connect(g).connect(this.mus); s.start(t, PAD); return { s, g, at: -1, i }; }) }; this._mix(old ? 1.2 : 0.35);
  }
  _mix(tc) { // how thick it is now
    const P = this.play; if (!P) return; const h = this.h, one = P.name === 'climb1', u = one ? h / 7400 : clamp((h - 7300) / 7400, 0, 1), k = 1 - this.thin;
    for (const v of P.v) { let g = 1; if (P.v.length > 1) g = v.i === 0 ? 1 + 0.35 * Math.max(this.thin, clamp(1 - h / 1200, 0, 1) * (one ? 1 : 0)) : v.i === 1 ? k * smooth(clamp(one ? (h - 500) / 900 : u * 6 + 0.35, 0, 1)) : k * k * (one ? smooth(clamp((h - 1600) / 4200, 0, 1)) : 0.35 + 0.65 * smooth(clamp(u * 1.3, 0, 1))); if (P.v.length > 1 && h > 17300) g *= v.i ? 1 - smooth(clamp((h - 17300) / 1200, 0, 1)) : 1; if (Math.abs(g - v.at) > 0.012) { v.at = g; v.g.gain.setTargetAtTime(g, this.t, tc); } }
  }
  climb(h, p, wind, dt) { // every frame of play
    this.h = h; const falling = p.vy > 820 && p.state === 'air' || p.crumpled; this.thin = clamp(this.thin + (falling ? 3.2 : -0.16) * dt, 0, 1); if (this.want === 'climb1' && h > 7700) { this.want = 'climb2'; this._go(); } else if (this.want === 'climb2' && h < 6300) { this.want = 'climb1'; this._go(); }
    if (!this.ac) return; this.mt = (this.mt || 0) - dt; if (this.mt <= 0) { this.mt = 0.12; this._mix(falling ? 0.18 : 0.9); this.beds(Math.abs(wind) / 520, h, p.state === 'air' ? clamp((p.vy - 300) / 1300, 0, 1) : 0); }
  }
  beds(w, h, fall) { if (!this.ac) return; const t = this.t; this.wind.G.gain.setTargetAtTime(w ? 0.012 + w * 0.13 + clamp(h / 15000, 0, 1) * 0.02 : h ? 0.012 + clamp(h / 15000, 0, 1) * 0.02 : 0, t, 0.35); this.wind.F.frequency.setTargetAtTime(330 + w * 900, t, 0.4); this.whis.G.gain.setTargetAtTime(w > 0.25 ? (w - 0.25) * 0.10 : 0, t, 0.5); this.whis.F.frequency.setTargetAtTime(700 + w * 1100 + R() * 120, t, 0.6); this.rush.G.gain.setTargetAtTime(fall * fall * 0.10, t, 0.12); if (!h) this.vent.G.gain.setTargetAtTime(0, t, 0.2); }
  wet(on) { if (!this.ac || this._w === on) return; this._w = on; this.under.frequency.setTargetAtTime(on ? 620 : 20000, this.t, on ? 0.06 : 0.2); }

  // ------------------------------------------------ makers
  _env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  _noise(t, dur, type, freq, q, peak, dest = this.sfx, a = 0.002, to = 0) { const ac = this.ac, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = this.noise; n.playbackRate.value = 0.8 + R() * 0.4; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + a + dur); f.Q.value = q; this._env(g, t, a, peak, dur); n.connect(f).connect(g).connect(dest); n.start(t, R() * 1.5); n.stop(t + a + dur + 0.05); }
  _tone(t, type, f0, f1, dur, peak, dest = this.sfx, a = 0.004) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur); this._env(g, t, a, peak, dur); o.connect(g).connect(dest); o.start(t); o.stop(t + a + dur + 0.05); }
  _hit(name, vol, rate = 1, wet = 0, when = 0) { const b = this.S[name]; if (!b) return; const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(this.sfx); if (wet) { const w = this.ac.createGain(); w.gain.value = wet; g.connect(w).connect(this.verbIn); } s.start(this.t + when); }
  _bone(vol, rate = 1, when = 0, wet = 0.15) { this._hit('bone_' + (1 + (R() * 4 | 0)), vol, rate * (0.92 + R() * 0.2), wet, when); }
  _ok(k, gap) { if (!this.ac) return false; const t = this.t; if (t - (this.last[k] ?? -9) < gap) return false; this.last[k] = t; return true; }
  chime(f, g = 0.15, when = 0) { if (!this.ac) return; const t = this.t + when; [1, 2.76, 5.4].forEach((p, i) => { this._tone(t, 'sine', f * p, f * p, 1.8 / (i + 1), g / (i + 1), this.verbIn, 0.003); this._tone(t, 'sine', f * p, f * p, 0.5 / (i + 1), g * 0.4 / (i + 1), this.sfx, 0.003); }); }

  // ------------------------------------------------ the spring
  charge(c) { if (!this.ac) return; const t = this.t, on = c > 0.001; if (!on && !this._ch) return; this._ch = on; this.chG.gain.setTargetAtTime(on ? 0.02 + c * 0.045 : 0, t, on ? 0.03 : 0.02); if (on) { this.chO.frequency.setTargetAtTime(80 + c * 260, t, 0.03); this.chO2.frequency.setTargetAtTime(40 + c * 130 + R() * 6, t, 0.03); this.chF.frequency.setTargetAtTime(300 + c * 1600, t, 0.05); const n = (c * 6) | 0; if (n > (this._cn || 0)) this._bone(0.12 + c * 0.1, 1.5 + c); this._cn = n; } else this._cn = 0; }
  boing(power, bounce, mat) {
    if (!this._ok('boing', 0.04)) return; const t = this.t, ac = this.ac, base = (mat === 'mush' ? 110 : 150) + power * 250, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(base * 2.2, t); o.frequency.exponentialRampToValueAtTime(base * 0.7, t + 0.08); o.frequency.exponentialRampToValueAtTime(base * 1.6, t + 0.34); l.frequency.value = 24 + power * 14; lg.gain.setValueAtTime(base * 0.28, t); lg.gain.exponentialRampToValueAtTime(1, t + 0.45); l.connect(lg).connect(o.frequency); this._env(g, t, 0.003, 0.14 + power * 0.16, 0.45); o.connect(g); g.connect(this.sfx); g.connect(this.verbIn); o.start(t); l.start(t); o.stop(t + 0.55); l.stop(t + 0.55);
    this._tone(t, 'square', base * 4.1, base * 3.2, 0.10, 0.018); this._noise(t, 0.05, 'bandpass', 1800, 2, 0.08); if (power > 0.6) this._noise(t, 0.3, 'bandpass', 500, 0.8, 0.06, this.sfx, 0.02, 2200); this._bone(0.12 + power * 0.14, 1.2);
  }
  hop(mat, quiet) { if (!this._ok('hop', 0.08)) return; const t = this.t, f = 190 + R() * 30, k = quiet ? 0.5 : 1; this._tone(t, 'sine', f * 1.5, f * 0.9, 0.09, 0.05 * k); this._bone(0.06 * k, 1.5 + R() * 0.3); }
  land(impact, mat) {
    if (!this._ok('land', 0.03)) return; const t = this.t, k = Math.min(1, impact / 1200); if (mat === 'mush') { this._tone(t, 'sine', 90, 270, 0.25, 0.3); this._noise(t, 0.12, 'lowpass', 500, 1, 0.2); return; } if (mat === 'cloud') { this._noise(t, 0.3, 'lowpass', 700, 0.7, 0.13 + k * 0.13); this._bone(0.1, 1.3); return; }
    if (mat === 'crystal') { this.chime(1174.7, 0.10); this._tone(t, 'sine', 1760, 1760, 0.4, 0.05, this.verbIn); } if (mat === 'ice') this._noise(t, 0.08 + k * 0.1, 'highpass', 4000, 1, 0.08 + k * 0.08); this._tone(t, 'sine', 110 + k * 30, 42, 0.12 + k * 0.15, 0.12 + k * 0.3); this._noise(t, 0.04 + k * 0.08, 'bandpass', 900 + R() * 400, 1.5, 0.06 + k * 0.18); const n = 1 + (k * 4 | 0); for (let i = 0; i < n; i++) this._bone((0.2 + k * 0.35) / (1 + i * 0.5), 1.15 - k * 0.2 + i * 0.06, i * (0.03 + R() * 0.03));
  }
  kick() { if (!this.ac) return; const t = this.t; this._tone(t, 'triangle', 330, 880, 0.12, 0.14); this._noise(t, 0.14, 'bandpass', 2600, 2, 0.12); this._bone(0.5, 1.2); }

  // ------------------------------------------------ bones
  clack(k = 1) { if (this._ok('clack', 0.022)) this._bone(0.1 + 0.4 * k, 0.9 + R() * 0.5); }
  jaw() { if (!this._ok('jaw', 0.09)) return; this._bone(0.3, 1.7); this._bone(0.22, 1.9, 0.055); }
  knock(k, head) { if (!this._ok('knock', 0.05)) return; this._bone(0.25 + k * 0.4, head ? 0.75 : 0.95); if (head) { this._tone(this.t, 'sine', 420, 360, 0.16, 0.10 * k + 0.03); this.jaw(); } }
  scrape(v) { if (this._ok('scrape', 0.09)) this._noise(this.t, 0.12, 'bandpass', 1200, 3, Math.min(0.12, v / 4000)); }
  clatter() { if (!this.ac) return; for (let i = 0; i < 13; i++) this._bone(0.65 * (1 - i / 16), 0.75 + R() * 0.9, i * 0.038 + R() * 0.06, 0.4); this._tone(this.t, 'sine', 140, 38, 0.35, 0.4); this._noise(this.t, 0.3, 'lowpass', 600, 0.8, 0.25); }
  gather() { if (this.ac) this._noise(this.t, 0.5, 'bandpass', 500, 2, 0.05, this.verbIn, 0.3, 1800); }
  click(i = 0) { if (!this.ac) return; this._bone(0.4, 0.95 + i * 0.05, 0, 0.25); const f = 293.7 * [1, 1.125, 1.26, 1.5, 1.682, 2, 2.25, 2.52, 3, 3.364, 4][i % 11]; this._tone(this.t, 'triangle', f, f, 0.16, 0.05, this.sfx); this._tone(this.t, 'sine', f, f, 0.5, 0.035, this.verbIn); }
  bone() { if (!this.ac) return; this._bone(0.5, 0.8); this._bone(0.4, 1.1, 0.07); this._bone(0.4, 1.4, 0.14); this.chime(1174.7, 0.05, 0.12); }

  // ------------------------------------------------ the tower
  crack() { if (!this.ac) return; const t = this.t; for (let i = 0; i < 5; i++) this._noise(t + i * 0.05 + R() * 0.04, 0.03, 'bandpass', 1400 + R() * 2200, 3, 0.18); this._tone(t, 'sine', 90, 60, 0.3, 0.15); }
  crumble() { if (!this.ac) return; const t = this.t; this._noise(t, 0.9, 'lowpass', 900, 0.7, 0.35, this.sfx, 0.02, 120); for (let i = 0; i < 9; i++) this._bone(0.3, 0.5 + R() * 0.4, R() * 0.6); this._tone(t, 'sine', 70, 34, 0.6, 0.3); }
  mend() { if (this._ok('mend', 0.3)) { this._bone(0.2, 0.7); this._noise(this.t, 0.3, 'lowpass', 500, 1, 0.07, this.sfx, 0.12); } }
  breath(W, p, t) { if (!this.ac) return; let g = 0; for (const v of W.vents) { const d = Math.hypot(p.x - v.x, Math.max(0, v.h0 - p.h, p.h - v.h1)); if (d < 900) g = Math.max(g, W.ventPower(v, t) * (1 - d / 900)); } if (g < 0.004 && !this._br) return; this._br = g > 0.004; this.vent.G.gain.setTargetAtTime(g * 0.42, this.t, 0.12); this.vent.F.frequency.setTargetAtTime(180 + g * 420, this.t, 0.15); }
  stroke(p) { if (!this.ac) return; const t = this.t; this._tone(t, 'sine', 120 + p * 60, 320 + p * 140, 0.22, 0.25); this._noise(t, 0.35, 'lowpass', 700, 1, 0.25); for (let i = 0; i < 5; i++) { const f = 500 + R() * 900; this._tone(t + 0.05 + i * 0.05, 'sine', f, f * 1.7, 0.07, 0.04); } }
  splash(k, into) { if (!this.ac) return; this._hit(into ? 'splash_1' : 'splash_2', 0.3 + k * 0.6, into ? 0.9 : 1.1, 0.2); this._noise(this.t, 0.35 + k * 0.4, 'bandpass', into ? 1500 : 2400, 0.7, 0.06 + k * 0.2, this.sfx, 0.002, into ? 260 : 900); this._tone(this.t, 'sine', 170, 55, 0.25, 0.1 + k * 0.2); }
  bell(first) { if (!this.ac) return; const t = this.t; [0.5, 1, 1.19, 1.56, 2, 2.51, 3.01, 4.1].forEach((p, i) => { const d = (first ? 5 : 2.5) / (1 + i * 0.5), f = 220.5 * p; this._tone(t, 'sine', f, f * 0.999, d, 0.11 / (1 + i * 0.4), this.verbIn, 0.002); this._tone(t, 'sine', f * 1.002, f, d * 0.6, 0.06 / (1 + i * 0.4), this.sfx, 0.002); }); this._bone(0.5, 0.8); }
  pulseNear(k, dt) { this._hb = (this._hb || 0) - dt; if (k > 0 && this._hb <= 0) { this._hb = 1.7 - k * 0.6; this.heart(0.12 + k * 0.4); } }
  heart(k) { if (!this.ac) return; const t = this.t; this._tone(t, 'sine', 74, 36, 0.24, 0.6 * k); this._tone(t + 0.24, 'sine', 62, 32, 0.3, 0.42 * k); this._noise(t, 0.06, 'lowpass', 220, 1, 0.3 * k); }
  // each neighbour talks in its own few notes
  voice(id) { if (!this._ok('voice', 1.2)) return; const V = { snail: [150, 'triangle', 0.17, 1.5], thread: [520, 'sine', 0.08, 1.2], aunt: [330, 'triangle', 0.09, 1.35], mole: [120, 'sawtooth', 0.1, 1.15], sheep: [280, 'sawtooth', 0.11, 1.06], fisher: [430, 'square', 0.07, 1.6], tooth: [880, 'sine', 0.13, 1.12], porter: [98, 'triangle', 0.22, 1.1] }[id]; if (!V) return; const ac = this.ac, f = ac.createBiquadFilter(), n = 6 + (R() * 3 | 0); f.type = 'bandpass'; f.frequency.value = Math.min(1500, V[0] * 3); f.Q.value = 1.4; f.connect(this.sfx); f.connect(this.verbIn); let t = this.t + 0.05; for (let i = 0; i < n; i++) { const p = V[0] * (1 + (R() - 0.4) * (V[3] - 1)); this._tone(t, V[1], p, p * (i === n - 1 ? 0.75 : 0.95 + R() * 0.12), V[2], 0.16, f, 0.012); t += V[2] * (0.9 + R() * 0.5); } }

  // ------------------------------------------------ echoes, finds, paper
  echo(save) { if (!this.ac) return; const t = this.t; this._noise(t, 0.12, 'bandpass', 900, 2, 0.10, this.verbIn, 0.25, 5000); [587.3, 880, 1174.7, 1480, 1760].forEach((n, i) => { this._tone(t + i * 0.04, 'sine', n, n * 0.997, 1.3, 0.075, this.verbIn); this._tone(t + i * 0.04, 'triangle', n * 1.005, n, 0.22, 0.035); }); if (save) this._tone(t, 'sine', 293.7, 587.3, 0.35, 0.16, this.verbIn); }
  shatter() { if (!this.ac) return; const t = this.t; this._noise(t, 0.3, 'highpass', 5000, 0.8, 0.10); for (let i = 0; i < 8; i++) { const f = 2300 + R() * 4600; this._tone(t + R() * 0.25, 'sine', f, f * 0.98, 0.25, 0.03, this.verbIn); } }
  recall() { if (!this.ac) return; const t = this.t; this._noise(t, 0.8, 'bandpass', 300, 4, 0.2, this.verbIn, 0.3, 4000); [440, 587.3, 880].forEach((n, i) => this._tone(t + 0.25 + i * 0.12, 'sine', n, n, 1.4, 0.08, this.verbIn)); this._hit('page_3', 0.5, 1.1); }
  relic() { if (!this.ac) return; const t = this.t; [440, 587.3, 740, 880, 1174.7].forEach((n, i) => { this._tone(t + i * 0.12, 'sine', n, n, 2.2, 0.08, this.verbIn, 0.01); this._tone(t + i * 0.12, 'triangle', n / 2, n / 2, 0.7, 0.05); }); this.clatter(); }
  moss() { this.chime(1174.7, 0.06); this.chime(1480, 0.05, 0.08); this.chime(1760, 0.05, 0.16); }
  stamp() { if (!this.ac) return; this._hit('stamp_1', 0.9, 1, 0.2); this._tone(this.t, 'sine', 120, 50, 0.15, 0.3); this.chime(880, 0.07, 0.12); this.chime(1318.5, 0.06, 0.24); }
  sheet() { if (this.ac) this._hit('page_1', 0.7, 0.9, 0.25); }
  shutter() { if (this.ac) this._hit('shutter', 0.9); }
  denied() { if (this._ok('denied', 0.1)) { this._bone(0.3, 0.6); this._tone(this.t, 'triangle', 140, 105, 0.12, 0.08); } }
  summit() { if (!this.ac) return; const t = this.t; [146.8, 220, 293.7, 440, 554.4, 740].forEach((n, i) => { this._tone(t + i * 0.16, 'sine', n, n, 5, 0.06, this.verbIn, 0.4); this._tone(t + i * 0.16, 'triangle', n, n, 3, 0.02, this.sfx, 0.6); }); this.bell(true); }
  ui(k) { if (!this.ac) return; if (k === 'move') this._bone(0.16, 1.5); else if (k === 'ok') { this._bone(0.35, 1); this._tone(this.t, 'sine', 293.7, 590, 0.16, 0.09); this._hit('page_3', 0.18, 1.3); } else { this._bone(0.25, 0.8); this._tone(this.t, 'sine', 440, 280, 0.12, 0.05); } }
}
