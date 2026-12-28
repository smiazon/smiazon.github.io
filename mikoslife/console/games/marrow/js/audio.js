// MARROW SPRING: sound. Music comes as layers that stay in step: a lonely chord, then drums and bass, then the walls of guitar.
// Climb and it thickens. Fall and it thins to the chord. Everything you hear besides the music is a recording, cut and tuned by sfx/make_real.py into sfx/real.bin (all CC0, sfx/CREDITS.md).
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
    this.takes = {}; this.lastTake = {}; this._unpack();
    for (const k of ['bone_1', 'bone_2', 'bone_3', 'bone_4', 'stamp_1', 'page_1', 'page_3', 'splash_1', 'splash_2', 'shutter']) this._load('sfx/' + k + '.m4a', 0).then((b) => { this.S[k] = b; }).catch(() => {});
    fetch(url('music/own/list.json')).then((r) => (r.ok ? r.json() : [])).catch(() => []).then((L) => { if (L.length) this._ownSongs(L); else if (L.menu?.length) this._menuSongs(L.menu); this._go(); });
  }
  async _unpack() {
    try {
      const b = await (await fetch(url('sfx/real.bin'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let at = 4 + n;
      for (const [k, l] of list) { const s = k.replace(/_\d+$/, ''); this.takes[s] = (this.takes[s] || 0) + 1; this.ac.decodeAudioData(b.slice(at, at + l)).then((q) => { this.S[k] = q; if (['coil', 'wind', 'whistle', 'vent', 'rush'].includes(s)) this._bed(s, q, s === 'coil' ? this.sfx : s === 'whistle' ? this.verbIn : this.master); }, () => {}); at += l; }
    } catch { /* quiet, then */ }
  }
  // things that sound all the time, mostly at nothing: the coil, the wind and its whistle, the vents, the rush of a fall
  _bed(k, q, to) { const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = q; s.loop = true; s.loopStart = 0.06; s.loopEnd = q.duration - 0.06; g.gain.value = 0; s.connect(g).connect(to); s.start(0, 0.06 + R()); this[k] = { G: g.gain, r: s.playbackRate }; }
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
  beds(w, h, fall) {
    if (!this.ac) return; const t = this.t, high = clamp(h / 15000, 0, 1), set = (q, g, r, k = 0.35) => { if (!q) return; q.G.setTargetAtTime(g, t, k); if (r) q.r.setTargetAtTime(r, t, k); };
    set(this.wind, w ? 0.06 + w * 0.7 + high * 0.1 : h ? 0.06 + high * 0.1 : 0, 0.8 + w * 0.5); set(this.whistle, w > 0.25 ? (w - 0.25) * 0.7 : 0, 0.7 + w * 0.6 + R() * 0.06, 0.5); set(this.rush, fall * fall * 0.7, 0.8 + fall * 0.4, 0.12); if (!h) set(this.vent, 0, 0, 0.2);
  }
  wet(on) { if (!this.ac || this._w === on) return; this._w = on; this.under.frequency.setTargetAtTime(on ? 620 : 20000, this.t, on ? 0.06 : 0.2); }

  // ------------------------------------------------ makers
  // one take of a sound, never the same one twice in a row
  _one(stem, vol = 1, rate = 1, wet = 0, when = 0) { if (!this.ac) return; const n = this.takes[stem] || 0; if (!n) return; let i = (R() * n) | 0; if (n > 1 && i === this.lastTake[stem]) i = (i + 1) % n; this.lastTake[stem] = i; this._hit(`${stem}_${i + 1}`, vol, rate * (0.95 + R() * 0.1), wet, when); }
  // a note, from the nearest bell that was recorded
  _note(f, vol, when = 0, wet = 0.6) { const m = 69 + 12 * Math.log2(f / 440), q = [50, 62, 74, 86].reduce((a, x) => (Math.abs(x - m) < Math.abs(a - m) ? x : a)); this._hit('n_' + q, vol, 2 ** ((m - q) / 12), wet, when); }
  _hit(name, vol, rate = 1, wet = 0, when = 0) { const b = this.S[name]; if (!b) return; const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(this.sfx); if (wet) { const w = this.ac.createGain(); w.gain.value = wet; g.connect(w).connect(this.verbIn); } s.start(this.t + when); }
  _bone(vol, rate = 1, when = 0, wet = 0.15) { this._hit('bone_' + (1 + (R() * 4 | 0)), vol, rate * (0.92 + R() * 0.2), wet, when); }
  _ok(k, gap) { if (!this.ac) return false; const t = this.t; if (t - (this.last[k] ?? -9) < gap) return false; this.last[k] = t; return true; }
  chime(f, g = 0.15, when = 0) { if (this.ac) this._note(f, g * 5, when); }

  // ------------------------------------------------ the spring
  charge(c) {
    if (!this.ac) return; const t = this.t, on = c > 0.001; if (!on && !this._ch) return; this._ch = on; if (this.coil) { this.coil.G.setTargetAtTime(on ? 0.3 + c * 0.6 : 0, t, on ? 0.03 : 0.02); if (on) this.coil.r.setTargetAtTime(0.7 + c * 1.1, t, 0.04); }
    if (on) { const n = (c * 6) | 0; if (n > (this._cn || 0)) this._bone(0.12 + c * 0.1, 1.5 + c); this._cn = n; } else this._cn = 0;
  }
  boing(power, bounce, mat) { if (!this._ok('boing', 0.04)) return; this._one('boing', 0.55 + power * 0.6, (mat === 'mush' ? 0.78 : 0.88) + power * 0.34, 0.25); this._bone(0.12 + power * 0.14, 1.2); }
  hop(mat, quiet) { if (!this._ok('hop', 0.08)) return; const k = quiet ? 0.5 : 1; this._one('hop', 0.8 * k); this._bone(0.06 * k, 1.5 + R() * 0.3); }
  land(impact, mat) {
    if (!this._ok('land', 0.03)) return; const k = Math.min(1, impact / 1200); if (mat === 'mush') { this._one('mush', 0.7 + k * 0.4); return; } if (mat === 'cloud') { this._one('soft', 0.6 + k * 0.6); this._bone(0.1, 1.3); return; }
    if (mat === 'crystal') this.chime(1174.7, 0.10); if (mat === 'ice') this._one('ice', 0.5 + k * 0.6); this._one('ground', 0.25 + k * 0.85); const n = 1 + (k * 4 | 0); for (let i = 0; i < n; i++) this._bone((0.2 + k * 0.35) / (1 + i * 0.5), 1.15 - k * 0.2 + i * 0.06, i * (0.03 + R() * 0.03));
  }
  kick() { this._one('kick'); }

  // ------------------------------------------------ bones
  clack(k = 1) { if (this._ok('clack', 0.022)) this._bone(0.1 + 0.4 * k, 0.9 + R() * 0.5); }
  jaw() { if (!this._ok('jaw', 0.09)) return; this._bone(0.3, 1.7); this._bone(0.22, 1.9, 0.055); }
  knock(k, head) { if (!this._ok('knock', 0.05)) return; this._bone(0.25 + k * 0.4, head ? 0.75 : 0.95); if (head) { this._one('low', 0.4 + 0.5 * k, 1.5); this.jaw(); } }
  scrape(v) { if (this._ok('scrape', 0.09)) this._one('scrape', Math.min(1, v / 480)); }
  clatter() { if (!this.ac) return; for (let i = 0; i < 13; i++) this._bone(0.65 * (1 - i / 16), 0.75 + R() * 0.9, i * 0.038 + R() * 0.06, 0.4); this._one('ground', 0.9, 0.8); }
  gather() { this._one('gather', 0.8, 1, 0.4); }
  click(i = 0) { if (!this.ac) return; this._bone(0.4, 0.95 + i * 0.05, 0, 0.25); const f = 293.7 * [1, 1.125, 1.26, 1.5, 1.682, 2, 2.25, 2.52, 3, 3.364, 4][i % 11]; this._note(f * 2, 0.35, 0, 0.4); }
  bone() { if (!this.ac) return; this._bone(0.5, 0.8); this._bone(0.4, 1.1, 0.07); this._bone(0.4, 1.4, 0.14); this.chime(1174.7, 0.05, 0.12); }

  // ------------------------------------------------ the tower
  crack() { this._one('crack'); }
  crumble() { if (!this.ac) return; this._one('crumble'); for (let i = 0; i < 5; i++) this._bone(0.24, 0.5 + R() * 0.4, R() * 0.6); }
  mend() { if (this._ok('mend', 0.3)) { this._one('mend'); } }
  breath(W, p, t) { if (!this.ac) return; let g = 0; for (const v of W.vents) { const d = Math.hypot(p.x - v.x, Math.max(0, v.h0 - p.h, p.h - v.h1)); if (d < 900) g = Math.max(g, W.ventPower(v, t) * (1 - d / 900)); } if (g < 0.004 && !this._br) return; this._br = g > 0.004; if (!this.vent) return; this.vent.G.setTargetAtTime(g * 1.3, this.t, 0.12); this.vent.r.setTargetAtTime(0.8 + g * 0.5, this.t, 0.15); }
  stroke(p) { this._one('stroke', 0.7 + p * 0.3, 0.9 + p * 0.2); }
  splash(k, into) { if (this.ac) this._one('splash', 0.35 + k * 0.8, into ? 0.9 : 1.15, 0.2); }
  bell(first) { if (!this.ac) return; this._hit('bell_1', first ? 1 : 0.6, first ? 1 : 1.12, 0.5); this._bone(0.5, 0.8); }
  pulseNear(k, dt) { this._hb = (this._hb || 0) - dt; if (k > 0 && this._hb <= 0) { this._hb = 1.7 - k * 0.6; this.heart(0.12 + k * 0.4); } }
  heart(k) { this._one('heart', 1.5 * k); }
  // each neighbour talks on an instrument of its own
  voice(id) { if (this._ok('voice', 1.2)) this._one('say_' + id, 0.9, 1, 0.25); }

  // ------------------------------------------------ echoes, finds, paper
  echo(save) { if (!this.ac) return; this._one('gather', 0.7, 1.3, 0.3); [587.3, 880, 1174.7, 1480, 1760].forEach((n, i) => this._note(n, 0.3, i * 0.04)); if (save) this._note(293.7, 0.6, 0.05); }
  shatter() { this._one('shatter', 0.8, 1, 0.4); }
  recall() { if (!this.ac) return; this._one('gather', 0.9, 0.7, 0.6); [440, 587.3, 880].forEach((n, i) => this._note(n, 0.36, 0.25 + i * 0.12)); this._hit('page_3', 0.5, 1.1); }
  relic() { if (!this.ac) return; [440, 587.3, 740, 880, 1174.7].forEach((n, i) => this._note(n, 0.4, i * 0.12)); this.clatter(); }
  moss() { this.chime(1174.7, 0.06); this.chime(1480, 0.05, 0.08); this.chime(1760, 0.05, 0.16); }
  stamp() { if (!this.ac) return; this._hit('stamp_1', 0.9, 1, 0.2); this._one('low', 0.8, 0.7); this.chime(880, 0.07, 0.12); this.chime(1318.5, 0.06, 0.24); }
  sheet() { if (this.ac) this._hit('page_1', 0.7, 0.9, 0.25); }
  shutter() { if (this.ac) this._hit('shutter', 0.9); }
  denied() { if (this._ok('denied', 0.1)) { this._bone(0.3, 0.6); this._one('low', 0.6, 0.8); } }
  summit() { if (!this.ac) return; [146.8, 220, 293.7, 440, 554.4, 740].forEach((n, i) => this._note(n, 0.42, i * 0.16, 0.9)); this.bell(true); }
  ui(k) { if (!this.ac) return; if (k === 'move') this._bone(0.16, 1.5); else if (k === 'ok') { this._bone(0.35, 1); this._note(587.3, 0.3, 0, 0.3); this._hit('page_3', 0.18, 1.3); } else { this._bone(0.25, 0.8); this._one('low', 0.4); } }
}
