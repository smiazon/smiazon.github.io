// All sound: the pitch, the crowd in layers, the jukebox of the menus and the two voices of the commentary booth.
import { S } from './save.js';
let ac = null, bus = {}, need = new Map(), buf = {}; const now = () => ac.currentTime;
const V = () => S.settings || {};
export function wake() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); const m = bus.master = ac.createGain(), c = ac.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 5; c.attack.value = 0.004; c.release.value = 0.2; m.connect(c).connect(ac.destination);
    for (const k of ['music', 'fx', 'ui', 'crowd', 'booth']) { bus[k] = ac.createGain(); bus[k].connect(m); } bus.duck = ac.createGain(); bus.crowd.disconnect(); bus.crowd.connect(bus.duck).connect(m); bus.air = ac.createConvolver(); bus.wet = ac.createGain(); bus.wet.gain.value = 0; bus.fx.connect(bus.air); bus.air.connect(bus.wet).connect(m); bus.cwet = ac.createGain(); bus.cwet.gain.value = 0; bus.crowd.connect(bus.cwet).connect(bus.air); volumes();
  }
  if (ac.state === 'suspended') ac.resume(); return ac;
}
export function volumes() { if (!ac) return; const v = V(), t = now(); bus.master.gain.value = 0.95 * (v.volume ?? 0.8); bus.music.gain.setTargetAtTime(0.62 * (v.music ?? 0.7), t, 0.05); bus.fx.gain.value = 0.9; bus.ui.gain.value = 0.7; bus.crowd.gain.setTargetAtTime(0.9 * (v.crowd ?? 0.8), t, 0.05); bus.booth.gain.setTargetAtTime(1.7 * (v.voice ?? 0.9), t, 0.05); }
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { const first = !ac; wake(); if (first) { loadFx(); juke.go(); } }, { capture: true });
const at = (p) => new URL('../../' + p, import.meta.url).href;
function load(p) { if (buf[p]) return Promise.resolve(buf[p]); if (!need.has(p)) need.set(p, fetch(at(p)).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => wake().decodeAudioData(b)).then((b) => (buf[p] = b)).catch(() => null)); return need.get(p); }

// ---- the pitch and the menus
// sfx/real.bin holds every take in one file (sfx/make_real.py): recordings only. Any sound has a few takes and never plays the same one twice running
const bank = {}, last = {}, OLD = { whistle2: 'half', whistle3: 'full' };
let realP = null; export const loadFx = () => (realP ||= fetch(at('sfx/real.bin')).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(async (b) => {
  const n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const w = wake();
  await Promise.all(head.map(([name, len, loop]) => { const cut = b.slice(o, o + len); o += len; return w.decodeAudioData(cut).then((q) => { q.round = loop; const k = name.replace(/_\d+$/, ''); (bank[k] ||= [])[+name.slice(k.length + 1) - 1] = q; }).catch(() => {}); }));
  for (const k in bank) bank[k] = bank[k].filter(Boolean); return true;
}).catch(() => { realP = null; return false; }));
const take = (n) => { const k = bank[n] ? n : OLD[n] || n.replace(/\d+$/, ''), L = bank[k]; if (!L || !L.length) return null; let i = Math.random() * L.length | 0; if (i === last[k]) i = (i + 1) % L.length; last[k] = i; return L[i]; };
/** the air of the place: a short burst of noise that dies away, the walls answer with it. sec how long, wet how much, dull how soft */
function air(sec, wet, dull, gap = 0) { if (!ac) return; const k = sec + '|' + dull, n = Math.round((sec + gap) * ac.sampleRate), g0 = Math.round(gap * ac.sampleRate); if (air.k !== k) { air.k = k; const b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = g0; i < n; i++) { y += (Math.random() * 2 - 1 - y) * dull; d[i] = y * Math.exp(-6.2 * (i - g0) / (n - g0)); } } bus.air.buffer = b; } bus.wet.gain.setTargetAtTime(wet, now(), 0.05); }
export function fx(n, g = 1, rate = 1, p = null, low = 0) { if (!ac) return; const b = take(n); if (!b) return; const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; a.gain.value = g; let o = s.connect(a); if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; f.Q.value = 0.4; o = o.connect(f); } if (p !== null) { const q = ac.createStereoPanner(); q.pan.value = Math.max(-0.8, Math.min(0.8, p)); o = o.connect(q); } o.connect(n.startsWith('ui_') || n === 'swipe' || n === 'wipe' || n === 'card' || n === 'flip' ? bus.ui : bus.fx); s.start(); return s; }
export const SFX = {
  /** a move: a swish, higher with its stars and with every one that follows */
  skill: (s, n, p) => { fx('swipe', 0.3 + s * 0.05, 0.86 + s * 0.07 + Math.min(5, (n || 1) - 1) * 0.09, p); if (s > 5) fx('reveal', 0.3, 1.25, p); }, beat: (s, p) => { fx('step', 0.8, 0.8, p); fx('good', 0.22 + s * 0.05, 0.9 + s * 0.06, p); },
  move: () => fx('ui_move', 1.35, 0.98 + Math.random() * 0.05), tab: () => fx('ui_tab', 1.25), pop: () => fx('ui_pop', 0.7), card: () => fx('card', 0.5, 0.97 + Math.random() * 0.06), flip: () => fx('flip', 0.8), wipe: () => fx('wipe', 0.46), ok: () => fx('ui_ok', 0.58), back: () => fx('ui_back', 1.15), no: () => fx('ui_no', 0.8), swipe: () => fx('swipe', 0.5),
  /** a boot on a ball: a soft kick is dull and short, a hard one has the crack of the leather, and everything he has is a sound of its own */
  kick(pw, p) { const r = Math.random() * 0.06; if (pw > 0.72) fx('blast', 0.62 + (pw - 0.72) * 1.4, 0.95 + r, p); else fx('kick', 0.42 + pw * 0.85, 0.92 + pw * 0.1 + r, p, 2400 + pw * 12000); },
  /** a pass is a small kick: a tap for five metres, a thump for thirty */
  pass(p, k = 0.4) { const r = Math.random() * 0.08; fx('pass', 0.7 + k * 0.75, 0.92 + k * 0.08 + r, p, 3600 + k * 10000); if (k > 0.55) fx('kick', (k - 0.4) * 0.7, 0.88 + r, p, 2200); },
  touch: (p) => fx('touch', 1.1, 0.9 + Math.random() * 0.2, p), bounce: (g, p) => fx('bounce', g * 2, 0.95, p), net: (k = 0.8) => fx('net', 0.2 + k * 0.5, 1.12 - k * 0.2), post: () => fx('post', 1.1), glove: () => fx('glove', 0.9), tackle: (p) => fx('tackle', 0.8, 0.95 + Math.random() * 0.1, p), slide: (p) => fx('slide', 0.8, 1, p), fall: (p) => setTimeout(() => fx('fall', 0.7, 0.95 + Math.random() * 0.1, p), 340), step: (p) => fx('step', 0.1, 1 + Math.random() * 0.15, p), whistle: (n = 1) => fx(['whistle', 'whistle', 'whistle2', 'whistle3'][n], 0.55),
};

// ---- the crowd: the owner's recording of a real full stadium runs under everything, opening up near goal, with everybody at once on top.
// It is fifteen minutes long, so it is streamed, never decoded whole, and starts somewhere else every time.
// Without that recording (the public copy) a murmur made of free recordings takes its place. The shouts come from sfx/real.bin in both.
export const crowd = {
  on: false, heat: 0, up: 0, home: 0, size: 1, low: 0,
  /** how many there are and what is around them: a full stadium, thirty on a roof, a church hall with its echo */
  room(size, inside) { this.size = size; if (inside) air(size > 0.4 ? 1.5 : 1.15, 0.42, 0.34, 0.012); else if (size > 0.6) air(1.5, 0.2, 0.12, 0.09); else air(0.35, 0.12, 0.3, 0.02); if (bus.cwet) bus.cwet.gain.value = inside ? 0.6 : 0; },
  /** the visitors have scored: it all falls away */
  drop() { this.up = 0; this.heat = 0; this.low = 6.5; this.theirs = now() + 11; },
  load() { if (ac && !this.bed) { const e = this.bed = new Audio(at('audio/crowd/stadium.m4a')); e.preload = 'auto'; e.loop = true; e.addEventListener('error', () => { this.free = true; if (this.on) this.hum(); }); this.lp = ac.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 6000; this.lp.Q.value = 0.3; this.bg = ac.createGain(); this.bg.gain.value = 0; ac.createMediaElementSource(e).connect(this.lp).connect(this.bg).connect(bus.crowd); } return loadFx(); },
  /** the free murmur, round and round */
  hum() { loadFx().then(() => { const b = bank.bed?.[0]; if (!b || !this.on || this.src) return; const s = this.src = ac.createBufferSource(), w = 0.25; s.buffer = b; s.loop = true; s.loopStart = w; s.loopEnd = w + (b.round || b.duration - 2 * w); s.connect(this.lp); s.start(0, w + Math.random() * 20); }); },
  hush() { if (this.src) { try { this.src.stop(); } catch (x) { /* over */ } this.src.disconnect(); this.src = null; } },
  start(home = 0) { if (!ac || this.on) return; this.on = true; this.home = home; const e = this.bed; if (!e) return; clearTimeout(this.off); if (this.free) { this.hum(); return; } try { e.currentTime = Math.random() * Math.max(1, (e.duration || 900) - 60); } catch (x) { /* not there yet: from the start */ } e.play().catch(() => {}); },
  stop(sec = 0.8) { if (!this.on) return; this.on = false; this.heat = 0; if (this.bed) { this.bg.gain.setTargetAtTime(0, now(), sec / 3); this.off = setTimeout(() => { if (!this.on) { this.hush(); if (!this.free) this.bed.pause(); } }, sec * 2500); } },
  /** everybody up: a goal, a save, a post */
  lift(v = 1) { this.up = Math.max(this.up, v); },
  shot(n, g = 1, rate = 1) { const T = ac ? now() : 0; if (T < (this.theirs || 0) && n !== 'aww' && n !== 'boo') { g *= 0.3; rate *= 1.03; } /* (their goal, their dance: only the corner with their people makes a noise) */ if (T - (this.said?.[n] ?? -9) < 0.4) return; (this.said ||= {})[n] = T; this.lift(({ roar: 1, ooh: 0.6, cheer: 0.5, aww: 0.35 }[n] || 0) * Math.min(1, g)); if (!ac || !this.on) return; const b = take(n); if (!b) return; const a = ac.createGain(); a.gain.value = g * (0.3 + 0.7 * this.size); a.connect(bus.crowd); let s;
    for (const [side, late, r] of [[-0.75, 0, 1], [0.75, 0.031, 0.993]]) { s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * r; const q = ac.createStereoPanner(); q.pan.value = side; s.connect(q).connect(a); s.start(now() + late); } /* (all round you: the same people from two sides, a moment apart) */ return { s, g: a }; },
  /** want 0..1: how close something is to happening. It swells faster than it settles, and it can go nearly quiet */
  tick(dt, want, sad) { if (!this.on || !this.bed) return; this.heat += (want - this.heat) * Math.min(1, dt * (want > this.heat ? 1.9 : want < 0.05 ? 1.6 : 0.5)); this.up *= Math.exp(-dt * 0.3); this.low = Math.max(0, this.low - dt); const h = Math.min(1, this.heat + this.up * 0.6), t = now(), q = sad || this.low > 0 ? 0.32 : 1; this.bg.gain.setTargetAtTime((0.13 + h * h * 0.3 + h * 0.2 + this.up * 0.22) * q * (0.14 + 0.86 * this.size) * (this.far ? 0.4 : 1), t, q < 1 ? 0.5 : 0.22); this.lp.frequency.setTargetAtTime(this.far ? 900 : q < 1 ? 2200 : 2600 + h * 12000, t, 0.25); },
};

// ---- the jukebox: the owner's songs first (music/own), then ours
const OURS = [['night_ferries', 'Night Ferries', 'The Low Tide Club'], ['glass_elevator', 'Glass Elevator', 'Mirabelle Machine'], ['cumbia_del_canal', 'Cumbia del Canal', 'Orquesta Lachine'], ['mango_parade', 'Mango Parade', 'Balafon Station'], ['slow_motion_disco', 'Slow Motion Disco', 'Velvet Penalty'], ['golden_boots', 'Golden Boots', 'Tin Roof Choir']];
const mixUp = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const juke = {
  list: null, i: -1, el: null, on: false, song: null, listeners: new Set(), level: 1,
  async ready() { if (this.list) return this.list; let own = []; try { const r = await fetch(at('music/own/list.json')); if (r.ok) own = await r.json(); } catch (e) { /* none dropped yet */ } let nm = {}; try { const r = await fetch(at('music/own/names.json')); if (r.ok) nm = await r.json(); } catch (e) { /* names from the files, then */ } this.all = [...own.map((f) => ({ file: 'music/own/' + encodeURIComponent(f), title: nm[f]?.[0] || f.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' '), band: nm[f]?.[1] || 'Your songs', gain: nm[f]?.[2] || 0.5, own: true })), ...OURS.map(([f, t, b]) => ({ file: `music/${f}.m4a`, title: t, band: b }))]; const off = S.settings?.skip || []; const L = this.all.filter((s) => !off.includes(s.file)); const pick = L.length ? L : this.all; const mine = pick.filter((s) => s.own); return (this.list = mixUp(mine.length > 3 ? mine : pick));/* enough of the owner's songs: only those, in any order */ },
  want(on, level = 1) { this.on = on; this.level = level; this.go(); },
  async go() { if (!ac) return; if (!this.on) { if (this.el && !this.el.paused) { this.g.gain.setTargetAtTime(0, now(), 0.25); clearTimeout(this.pt); this.pt = setTimeout(() => { if (!this.on) this.el.pause(); }, 900); } return; } clearTimeout(this.pt); await this.ready(); if (!this.el) { this.el = new Audio(); this.el.preload = 'auto'; this.g = ac.createGain(); this.g.gain.value = 0; ac.createMediaElementSource(this.el).connect(this.g).connect(bus.music); this.el.addEventListener('ended', () => this.next()); this.el.addEventListener('error', () => { if ((this.bad = (this.bad || 0) + 1) < 12) this.next(); }); return this.next(); } if (this.el.paused) this.el.play().catch(() => {}); this.g.gain.setTargetAtTime(this.vol(), now(), 0.3); },
  vol() { return this.level * (this.song?.gain ?? 1); },
  next(step = 1) { if (!this.list || !this.el) return; this.i = (this.i + step + this.list.length) % this.list.length; this.play(this.list[this.i]); },
  play(s) { this.song = s; const k = this.list.indexOf(s); if (k >= 0) this.i = k; this.el.src = at(s.file); this.el.play().then(() => { this.bad = 0; }).catch(() => {}); this.g.gain.cancelScheduledValues(now()); this.g.gain.value = 0; this.g.gain.setTargetAtTime(this.vol(), now(), 0.12); for (const f of this.listeners) f(s); },
  reshuffle() { this.list = null; this.ready(); },
};

// ---- the booth: picks a line, never the one it just used, never over itself
let T = null;
export const booth = {
  used: {}, busy: 0, cur: [], last: 0, quiet: 0, log: [],
  async load() { try { T = await (await fetch(at('audio/booth/booth.json'))).json(); } catch (e) { T = null; } await Promise.all(['a0', 'a1', 'a2', 'b0', 'b1', 'n0', 'n2'].map((k) => load(`audio/booth/${k}.m4a`))); },
  pick(k, i) { const L = T?.[k]; if (!L) return null; if (i !== undefined) return L[i] || null; const u = this.used[k] || (this.used[k] = L.map(() => 0)); let best = -1, bs = 1e9; for (let j = 0; j < L.length; j++) { const v = u[j] + Math.random() * Math.min(3, L.length * 0.6); if (v < bs) { bs = v; best = j; } } u[best] = Math.max(...u) + 1; this.pickI = best; return L[best]; },
  get talking() { return ac ? now() < this.busy : performance.now() / 1000 < (this.fake || 0); },
  /** parts: 'goal' | ['name', 12] | ['score', 3] ... said one after the other. prio: 3 cuts in, 2 waits its turn, 1 only when it is quiet */
  say(parts, prio = 1, gap = 0) {
    this.log.push(parts.map((p) => (Array.isArray(p) ? p.join(':') : p)).join(' ')); if (this.log.length > 60) this.log.shift(); if (!ac || !T || (S.settings?.voice ?? 1) <= 0) return false; let t = now() + 0.03;
    if (this.talking) { if (prio >= 3) { for (const c of this.cur) { c.g.gain.setTargetAtTime(0, now(), 0.03); try { c.s.stop(now() + 0.15); } catch (e) { /* already over */ } } this.cur = []; t = now() + 0.16; } else if (prio === 2 && this.busy - now() < 1.6) t = this.busy + 0.14; else return false; } else if (prio === 1 && now() - this.busy < 1.1) return false; t += gap;
    for (const p of parts) { if (typeof p === 'number') { t += p; continue; } const k = Array.isArray(p) ? p[0] : p, c = this.pick(k, Array.isArray(p) ? p[1] : undefined); if (!c) continue; const b = buf[`audio/booth/${c[0]}.m4a`]; if (!b) continue; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = 1; s.connect(g).connect(bus.booth); s.start(t, c[1], c[2]); this.cur.push({ s, g }); t += c[2] - (/^(here|goalBy|its|versus|subOn|subOff|teamCalm|name)$/i.test(k) ? 0.17 : 0.06); }
    if (this.cur.length > 12) this.cur.splice(0, this.cur.length - 12); this.busy = t; bus.duck.gain.cancelScheduledValues(now()); bus.duck.gain.setTargetAtTime(prio >= 3 ? 0.72 : 0.6, now(), 0.08); bus.duck.gain.setTargetAtTime(1, t, 0.35); return true;
  },
  hush() { for (const c of this.cur) { try { c.g.gain.setTargetAtTime(0, now(), 0.05); c.s.stop(now() + 0.2); } catch (e) { /* over */ } } this.cur = []; this.busy = ac ? now() : 0; },
};
export const peek = () => ({ state: ac?.state, loaded: Object.keys(buf).length, song: juke.song?.title, songTime: juke.el?.currentTime, heat: crowd.heat, boothBusy: booth.busy, t: ac?.currentTime });
