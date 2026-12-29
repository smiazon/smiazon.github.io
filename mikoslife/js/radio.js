// ============================================================================
//  Miko's radio — a pocket radio held in Miko's paws (like checking a phone).
//  Stations are 1-hour loops that play "live": tuning in joins the loop where
//  the real clock says it is, as if it had been broadcasting all along.
//  Drop audio files in /audio: station1.mp3, station2.mp3, station3.mp3 (.ogg/.m4a/.wav also work).
// ============================================================================
import { has as hasMedia } from './media.js';
import { CLK, fmtClock } from './daytime.js';
import { tip } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */
export const STATIONS = [
  { n: 1, name: 'STATION 1', freq: '88.1', tag: 'Luiz Bonfá · Introspection', hue: '#ff9a3c' },
  { n: 2, name: "MARK'S RADIO SHOW", freq: '94.7', tag: 'Mark, live from Old Montréal', hue: '#8fd0ff' },
  { n: 3, name: 'STATION 3', freq: '101.9', tag: 'Cité du Havre',     hue: '#ffd36b' },
  /* (2026-12-25, the owner's story: "a surprise new radio station") from the crooked aerial on a roof (aerial.js): not on the set at all until it stands straight */
  { n: 4, name: 'PISTACHE FM', freq: '106.3', tag: 'From a roof, at night', hue: '#ff9ab8', secret: true },
];
const EXT = ['mp3', 'ogg', 'm4a', 'wav'];
const LOOP_S = 3600;

const R = { open: false, st: 0, vol: 0.8, audio: null, ctx: null, staticG: null, ok: {}, tuneT: 0 };
try { const s = JSON.parse(localStorage.getItem('miko.radio') || '{}'); if (s.st >= 0 && s.st <= 4) R.st = s.st; if (s.vol >= 0) R.vol = s.vol; } catch (e) {}
const save = () => { try { localStorage.setItem('miko.radio', JSON.stringify({ st: R.st, vol: R.vol, uns: [...R.uns] })); } catch (e) {} };
// stations are earned: Station 1 and Mark's show are in Miko's paws from the start (2026-12-01, the owner: Station 1 too, and the default), the third with all 15
const UNLOCK_AT = { 1: 0, 2: 0, 3: 15 };
R.uns = new Set([1, 2]); R.fresh = false;
export function resetRadio() { R.uns = new Set([1, 2]); R.fresh = false; R.gift = false; R.st = 0; if (R.audio) loadStation(0); }/* a new game: Mark's show only, off until the opening hands the radio over */
try { const s = JSON.parse(localStorage.getItem('miko.radio') || '{}'); if (Array.isArray(s.uns)) for (const n of s.uns) R.uns.add(n); } catch (e) {}
const has = n => (window.__mikoDev && window.__mikoDev.radio) || R.uns.has(n);
if (R.st && !has(R.st)) R.st = 0;

// ---------------------------------------------------------------- markup: a walnut and brass table set, the kind RCA Victor built in Saint-Henri
// a leather strap and a chrome aerial on top; a brass grille, a slide-rule dial with a red needle; three ivory preset keys; stop and a brass volume rail
const DIAL = [88, 92, 96, 100, 104, 108], dialAt = f => ((parseFloat(f) - 88) / 20 * 100).toFixed(2) + '%';
const el = document.createElement('div'); el.id = 'radio'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', "Miko's radio");
el.innerHTML = `<i class="handle"></i><i class="ant"><b></b></i>
<div class="face"><div class="spk" aria-hidden="true"><i></i></div>
  <div class="scr"><div class="sr"><span class="rt">FM</span><span class="clock">--:--</span></div>
    <div class="dial" aria-hidden="true">${DIAL.map(f => `<span style="left:${dialAt(f)}">${f}</span>`).join('')}<i class="needle"></i></div>
    <div class="now"><b class="nfq"></b><span class="nnm"></span></div><div class="ntg"></div><div class="bar"><b></b></div></div>
  <button class="x" title="close (Q)" aria-label="close radio">×</button></div>
<div class="list">${STATIONS.map(s => `<button class="st" data-s="${s.n}"${s.secret ? ' hidden' : ''}>
  <span class="num">${s.n}</span><span class="fq">${s.freq}</span><span class="tx"><b>${s.name}</b><small></small></span><span class="eq"></span></button>`).join('')}</div>
<div class="ctl"><button class="stop" aria-label="stop">Stop</button><input class="vol" type="range" min="0" max="1" step="0.02" aria-label="volume"></div>
<div class="hint"><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd class="k4" hidden>4</kbd> tune <kbd>0</kbd> stop</div>`;
document.body.appendChild(el);
const chip = document.createElement('div'); chip.id = 'radiochip'; chip.className = 'mk-chip'; (document.getElementById('hudstack') || document.body).appendChild(chip);

const css = document.createElement('style'); css.textContent = `
#radio{--ink:#2a1d14;--ivory:#f1e8d3;--ivory2:#dccfb1;--brass:#c9a35a;--brass2:#7c5f2a;--edge:#140b06;
  position:fixed;left:50%;bottom:22px;width:min(460px,calc(100vw - 24px));box-sizing:border-box;transform:translate(-50%,calc(100% + 120px));transition:transform .45s var(--mk-ease);z-index:30;pointer-events:none;
  font-family:var(--mk-serif);color:var(--mk-cream);border-radius:14px 14px 10px 10px;padding:16px 16px 12px;
  background:var(--mk-grain),repeating-linear-gradient(91deg,rgba(0,0,0,0) 0 6px,rgba(0,0,0,.09) 6px 7px,rgba(0,0,0,0) 7px 15px,rgba(255,214,160,.035) 15px 17px),repeating-linear-gradient(89.4deg,rgba(0,0,0,0) 0 23px,rgba(0,0,0,.12) 23px 24px),linear-gradient(180deg,#4b2f1f,#2c1a10);
  box-shadow:inset 0 1px 0 rgba(255,220,170,.2),inset 0 -2px 0 rgba(0,0,0,.4),0 0 0 1px var(--edge),0 22px 50px rgba(0,0,0,.55)}
#radio.open{transform:translate(-50%,0);pointer-events:auto}
/* the leather strap and the chrome aerial */
#radio .handle{position:absolute;left:50%;top:-22px;width:42%;height:22px;transform:translateX(-50%);box-sizing:border-box;border:5px solid #24140b;border-bottom:0;border-radius:16px 16px 0 0;box-shadow:inset 0 1px 0 rgba(255,220,170,.12)}
#radio .ant{position:absolute;right:46px;top:-62px;width:3px;height:64px;background:linear-gradient(90deg,#77756f,#e9e5db 45%,#8d8a83);border-radius:2px;transform:rotate(14deg);transform-origin:50% 100%;transition:transform .3s}
#radio .ant b{position:absolute;left:50%;top:-5px;width:7px;height:7px;margin-left:-3.5px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#9a978f)}
#radio.tuning .ant{animation:rant .42s ease-in-out}@keyframes rant{30%{transform:rotate(9deg)}70%{transform:rotate(18deg)}}
#radio button{font:inherit;color:inherit;cursor:pointer}
/* the face: a brass inlay line round the grille and the dial */
#radio .face{position:relative;display:flex;align-items:stretch;gap:12px;padding:10px;border-radius:7px;background:rgba(0,0,0,.24);box-shadow:inset 0 0 0 1px rgba(201,163,90,.55),inset 0 0 0 4px rgba(0,0,0,.2)}
#radio .spk{flex:0 0 auto;width:86px;border-radius:4px;background:repeating-linear-gradient(180deg,#1c120b 0 3px,#a8864a 3px 4px,#d2b06a 4px 5px);box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),inset 0 0 14px rgba(0,0,0,.55)}
#radio .spk i{display:none}
/* the dial: backlit ivory glass, a printed scale, a red needle */
#radio .scr{flex:1;min-width:0;border-radius:3px;padding:8px 12px 10px;color:var(--ink);background:linear-gradient(180deg,#efe3c6,#e0cfa8);box-shadow:inset 0 0 0 1px rgba(0,0,0,.35),inset 0 6px 14px rgba(60,35,10,.22);transition:background .6s}
#radio.playing .scr{background:linear-gradient(180deg,#f6e7bd,#ead2a0)}
#radio .sr{display:flex;justify-content:space-between;gap:8px;font:600 9px/1 var(--mk-caps);letter-spacing:.24em;color:rgba(42,29,20,.6);text-transform:uppercase}
#radio .clock{font-variant-numeric:tabular-nums}
#radio .dial{position:relative;height:24px;margin:7px 8px 0;border-bottom:1px solid rgba(42,29,20,.55);background:repeating-linear-gradient(90deg,rgba(42,29,20,.6) 0 1px,transparent 1px 10%) 0 100%/calc(100% + 1px) 7px no-repeat,repeating-linear-gradient(90deg,rgba(42,29,20,.35) 0 1px,transparent 1px 2.5%) 0 100%/calc(100% + 1px) 4px no-repeat}
#radio .dial span{position:absolute;top:0;transform:translateX(-50%);font:600 8.5px/1 var(--mk-caps);letter-spacing:.06em;color:rgba(42,29,20,.7);font-variant-numeric:lining-nums}
#radio .needle{position:absolute;top:-4px;bottom:-4px;left:0;width:2px;margin-left:-1px;background:#a8321f;opacity:.35;transition:left .6s var(--mk-ease),opacity .3s}
#radio.playing .needle,#radio .needle.set{opacity:1}
#radio .now{display:flex;align-items:baseline;gap:10px;margin-top:9px;min-width:0}
#radio .nfq{font:italic 500 25px/1 var(--mk-serif);color:var(--ink);font-variant-numeric:lining-nums}
#radio .nnm{font:600 9.5px/1.2 var(--mk-caps);letter-spacing:.2em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;color:rgba(42,29,20,.82)}
#radio .ntg{font:italic 400 13px/1.3 var(--mk-serif);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:rgba(42,29,20,.68)}
#radio .bar{height:1px;margin-top:8px;background:rgba(42,29,20,.2)}
#radio .bar b{display:block;height:100%;width:0;background:rgba(42,29,20,.7)}
#radio .x{position:absolute;right:-24px;top:-24px;width:26px;height:26px;padding:0;border-radius:50%;color:var(--ink);background:radial-gradient(circle at 35% 30%,#f2d99b,#b38c45 60%,#6e521f);border:1px solid #3b2a12;box-shadow:0 2px 4px rgba(0,0,0,.4);font:300 18px/1 var(--mk-serif)!important;transition:transform .15s}
#radio .x:hover,#radio .x:focus-visible{transform:scale(1.08);outline:none}
/* the presets: three ivory keys, the one on pressed in with its pilot lamp lit */
#radio .list{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
#radio .st[hidden],#radio kbd[hidden]{display:none}#radio.four .list{grid-template-columns:repeat(4,1fr);gap:6px}#radio.four .st{padding:8px 8px 10px}
#radio .st{position:relative;display:flex;flex-direction:column;align-items:flex-start;text-align:left;min-width:0;padding:8px 10px 10px;color:var(--ink);background:linear-gradient(180deg,var(--ivory),var(--ivory2));border:1px solid var(--edge);border-radius:3px 3px 5px 5px;box-shadow:0 4px 0 var(--edge),inset 0 1px 0 rgba(255,255,255,.7);transition:transform .12s,box-shadow .12s,background .15s}
#radio .st:hover,#radio .st:focus-visible{background:linear-gradient(180deg,#f7f0de,#e4d8bc);outline:none}
#radio .st .num{position:absolute;right:8px;top:8px;font:600 9px/1 var(--mk-caps);letter-spacing:.1em;color:rgba(42,29,20,.4)}
#radio .st .fq{font:italic 500 19px/1 var(--mk-serif);font-variant-numeric:lining-nums}
#radio .st .tx{display:flex;flex-direction:column;min-width:0;width:100%;margin-top:5px}
#radio .st b{font:600 8.5px/1.35 var(--mk-caps);letter-spacing:.14em;text-transform:uppercase;color:rgba(42,29,20,.82);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#radio .st small{font:italic 400 11.5px/1.25 var(--mk-serif);color:rgba(42,29,20,.62);margin-top:3px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#radio .st .eq{position:absolute;right:8px;bottom:9px;width:6px;height:6px;border-radius:50%;background:#5e4630;box-shadow:inset 0 1px 1px rgba(0,0,0,.5)}
#radio .st.on{transform:translateY(3px);box-shadow:0 1px 0 var(--edge),inset 0 2px 5px rgba(60,35,10,.22);background:linear-gradient(180deg,#e6dbc0,#d6c7a4)}
#radio .st.on .eq{background:#f2b04a;box-shadow:0 0 5px rgba(242,176,74,.85)}
#radio .st.locked{cursor:default;opacity:.5;background:linear-gradient(180deg,#cdbf9f,#bcae8d)}
#radio .st.locked:hover{background:linear-gradient(180deg,#cdbf9f,#bcae8d)}
/* stop, and the volume on a brass rail with a knurled knob */
#radio .ctl{display:flex;align-items:center;gap:14px;margin-top:16px}
#radio .stop{flex:0 0 auto;padding:8px 14px 6px;color:var(--ink);background:linear-gradient(180deg,var(--ivory),var(--ivory2));border:1px solid var(--edge);border-radius:3px;box-shadow:0 3px 0 var(--edge);font:600 9.5px/1 var(--mk-caps);letter-spacing:.22em;text-transform:uppercase;transition:transform .12s,box-shadow .12s}
#radio .stop:hover,#radio .stop:focus-visible{background:linear-gradient(180deg,#f7f0de,#e4d8bc);outline:none}
#radio .stop:active{transform:translateY(2px);box-shadow:0 1px 0 var(--edge)}
#radio .vol{flex:1;min-width:0;-webkit-appearance:none;appearance:none;height:3px;margin:0 4px;background:linear-gradient(180deg,#e2c27e,#7c5f2a);border-radius:2px;box-shadow:0 1px 0 rgba(0,0,0,.5);cursor:pointer}
#radio .vol::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(0,0,0,.18) 0 6deg,rgba(255,255,255,0) 6deg 12deg),radial-gradient(circle at 35% 30%,#f2d99b,#a8823e 65%,#5e4419);border:1px solid #2e1f0c;box-shadow:0 2px 3px rgba(0,0,0,.5)}
#radio .vol::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f2d99b,#a8823e 65%,#5e4419);border:1px solid #2e1f0c}
#radio .vol:focus-visible{outline:1px solid var(--mk-gold);outline-offset:6px}
#radio .hint{font:600 9px/1.6 var(--mk-caps);letter-spacing:.18em;text-transform:uppercase;color:rgba(241,232,211,.5);text-align:center;margin-top:12px}
#radio.tuning .scr{animation:rflick .12s steps(2) 3}
@keyframes rflick{50%{filter:brightness(1.08) saturate(.8)}}
@media (max-width:440px){#radio .spk{width:52px}#radio .nfq{font-size:21px}#radio .list{gap:6px}#radio .st{padding:7px 8px 9px}#radio .st .fq{font-size:16px}#radio .st small{display:none}#radio .x{right:-8px}}
/* the HUD chip stays in the HUD's style (it sits in the top-left stack) */
#radiochip{order:2;opacity:0;transition:opacity .4s;pointer-events:none;position:relative}
#radiochip:not(.on):not(.new){display:none}
#radiochip.on{opacity:.95}
`; document.head.appendChild(css);

const $ = s => el.querySelector(s);

// ---------------------------------------------------------------- audio
function ctx() { if (!R.ctx) { const C = window.AudioContext || window.webkitAudioContext; R.ctx = new C(); } if (R.ctx.state === 'suspended') R.ctx.resume(); return R.ctx; }
function ensureStatic() {
  if (R.staticG) return;
  const c = ctx(), len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  let b = 0; for (let i = 0; i < len; i++) { b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); d[i] = (Math.random() * 2 - 1) * 0.25 + b * 1.4; }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.6;
  R.staticG = c.createGain(); R.staticG.gain.value = 0; src.connect(bp); bp.connect(R.staticG); R.staticG.connect(R.outG = c.createGain()); R.outG.gain.value = R.muted ? 0 : 1; R.outG.connect(c.destination); src.start();
  /* a real tuner sweeping between stations (audio/free/sfx/radiostatic.m4a, BigSoundBank, CC0) takes over once it's decoded */
  if (hasMedia('audio/free/sfx/radiostatic.m4a')) fetch('audio/free/sfx/radiostatic.m4a').then(r => r.ok ? r.arrayBuffer() : null).then(a => a && c.decodeAudioData(a)).then(b => { if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = Math.min(b.duration, 5.5);/* (cut to loop at 5.5 s) */ g.gain.value = 0.45; s.connect(g); g.connect(R.staticG); s.start(0, Math.random() * b.duration); try { src.stop(); } catch (e) {} }).catch(() => {});
}
function staticTo(v, t = 0.25) { ensureStatic(); const g = R.staticG.gain, now = R.ctx.currentTime; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(v * R.vol * mixK(), now + t); }
const liveOffset = dur => ((Date.now() / 1000) % (dur || LOOP_S));
function loadStation(n) {
  if (R.audio) { R.audio.pause(); R.audio.src = ''; R.audio = null; }
  if (!n) { staticTo(0, 0.15); return; }
  const a = new Audio(); a.loop = true; a.preload = 'auto'; a.volume = rVol(); a.muted = !!R.muted; R.audio = a; let i = 0;
  const tryNext = () => { while (i < EXT.length && !hasMedia(`audio/station${n}.${EXT[i]}`)) i++;/* (only files on this copy are asked for) */ if (i >= EXT.length) { R.ok[n] = false; paint(); staticTo(0.05, 0.6); return; } a.src = `audio/station${n}.${EXT[i++]}`; a.load(); };
  a.addEventListener('error', () => { if (R.audio === a) tryNext(); });
  a.addEventListener('loadedmetadata', () => { if (R.audio !== a) return; R.ok[n] = true; try { a.currentTime = liveOffset(a.duration); } catch (e) {} a.play().catch(() => {}); staticTo(0, 0.5); paint(); });
  tryNext();
}
export function tune(n) {
  n = Math.max(0, Math.min(4, n | 0)); if (n && !has(n)) return; R.live = !!n; if (n === R.st && R.audio) return;
  R.st = n; save(); ctx(); dispatchEvent(new Event('miko-tune')); R.tuneT = 0.5; staticTo(n ? 0.35 : 0.2, 0.05); setTimeout(() => { if (R.st === n) loadStation(n); }, 380);
  el.classList.add('tuning'); setTimeout(() => el.classList.remove('tuning'), 420); paint();
}
function setVol(v) { R.vol = Math.max(0, Math.min(1, v)); if (R.audio) R.audio.volume = rVol(); save(); paint(); }
/* (2026-12-12, the mix: audio.js) the stations come in near -14 LUFS, louder than the whole game: trimmed to sit with it (~-21 at the default
   volume), then the player's Master and Music levels (AU.mixRadio), and the dips under a reward or a memory (R.dip: audio.js duck) */
const TRIM = 0.8,/* (2026-12-12, the owner: a little louder, +3 dB) */ mixK = () => { const m = window.__mikoMix; return m && m.mixRadio !== undefined ? m.mixRadio : 1; };
const rVol = () => Math.max(0, Math.min(1, R.vol * (R.duck ?? 1) * (R.room ?? 1) * (R.dip ?? 1) * mixK() * TRIM));
window.__mikoRadioVol = () => { if (R.audio && !R.ducking) R.audio.volume = rVol(); };
window.__mikoRadioDip = (k, ms) => { const d0 = R.dip ?? 1, t0 = performance.now(), id = R.dipId = (R.dipId || 0) + 1; const f = () => { if (R.dipId !== id) return; const u = Math.min(1, (performance.now() - t0) / ms); R.dip = d0 + (k - d0) * u * u * (3 - 2 * u); if (R.audio && !R.ducking) R.audio.volume = rVol(); if (u < 1) requestAnimationFrame(f); }; f(); };
/* duck the radio (its stream can't go through the muffle filter, so it just gets quieter for a quiet moment) */
export function setRadioDuck(k) { R.duck = k; const a = R.audio; if (!a) return; const v0 = a.volume, v1 = rVol(), t0 = performance.now(); R.ducking = true; const f = () => { const u = Math.min(1, (performance.now() - t0) / 800); if (R.audio === a) a.volume = v0 + (v1 - v0) * u; if (u < 1) requestAnimationFrame(f); else R.ducking = false; }; f(); }
/* the radio left playing on the balcony table, heard through the flat's walls (homevibe.js, audio.js occAt): its share of the volume */
export function setRadioRoom(k) { if (Math.abs((R.room ?? 1) - k) < 0.004) return; R.room = k; if (R.audio && !R.ducking) R.audio.volume = rVol(); }

// ---------------------------------------------------------------- UI state
function paint() {
  const s = STATIONS[R.st - 1];
  { const f4 = has(4); el.classList.toggle('four', f4); el.querySelector('.st[data-s="4"]').hidden = !f4; el.querySelector('.k4').hidden = !f4; }
  el.querySelectorAll('.st').forEach(b => { const n = +b.dataset.s, lk = !has(n); b.classList.toggle('on', n === R.st); b.classList.toggle('locked', lk);
    b.querySelector('small').textContent = lk || R.ok[n] === false ? '' : STATIONS[n - 1].tag;/* (a station not earned yet is only dimmed) */ });
  const v = $('.vol'); if (document.activeElement !== v) v.value = R.vol;
  chip.innerHTML = s ? `${s.name} · ${s.freq}` : (R.fresh ? (R.gift ? 'Radio' : 'New station') : ''); chip.classList.toggle('on', (!!s || R.fresh) && !R.open); chip.classList.toggle('new', R.fresh);
  $('.nfq').textContent = s ? s.freq : '--.-'; { const nd = $('.needle'); nd.style.left = s ? dialAt(s.freq) : '0%'; nd.classList.toggle('set', !!s); } $('.nnm').textContent = s ? s.name : 'off'; $('.ntg').textContent = s ? (R.ok[R.st] === false ? `no audio yet: audio/station${R.st}.mp3` : s.tag) : '';
  el.classList.toggle('playing', !!s && R.ok[R.st] !== false);
}
/* peek: shown for that many ms and gone again, the mouse left where it was (a key 0 to 4 or the pointer on it keeps it a little longer) */
let peekT = 0; const peekOn = ms => { clearTimeout(peekT); peekT = setTimeout(() => { if (el.matches(':hover')) return peekOn(1500); peekT = 0; toggleRadio(false); }, ms); };
export function toggleRadio(v, peek = 0) {
  clearTimeout(peekT); peekT = 0; if (peek) peekOn(peek);
  const was = R.open; R.open = v === undefined ? !R.open : v; el.classList.toggle('open', R.open);
  if (R.open) { R.fresh = false; R.gift = false; if (!peek) try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} ctx(); if (R.st && !R.audio) loadStation(R.st); R.live = !!R.st;
    if (!was && R.st) { const mx = window.__mikoMix;/* (2026-12-13, the owner: learn-by-doing tips) the dial turns and nothing plays: say why */
      if (R.muted) tip('sound-off-radio', 'Sound is off. {sound} turns it on', { touch: 'Sound is off. Turn it on in Settings', ok: () => R.muted && R.open });
      else if (mx && mx.mixRadio === 0) tip('sound-off-radio', 'Music is at zero in Settings', { ok: () => R.open }); } }
  else if (was && window.__mikoLock) window.__mikoLock();/* (2026-12-13, the owner: learn-by-doing tips) Q again: the mouse back to looking round (main.js) */
  paint(); return R.open;
}
export const radioOpen = () => R.open;
export const radioRefresh = () => paint();
export const radioStation = () => R.st;
export const radioEl = () => R.audio;/* (2026-12-13, the owner: dream sound: dreamsound.js hears the station through the dream) */
export const radioOn = () => !!R.live && R.st > 0;/* (playing: a station tuned this session, not only the one remembered: the balcony radio's dial, homevibe.js) */
/* the opening hands Miko her radio: its chip shows, with the new dot, until she opens it */
export function giveRadio() { R.fresh = true; R.gift = true; paint(); }
export function unlockStation(n) { if (R.uns.has(n)) return false; R.uns.add(n); R.fresh = true; save(); paint(); return true; }
export const stationUnlocked = n => has(n);
export const stationName = n => STATIONS[n - 1] ? STATIONS[n - 1].name + ' · ' + STATIONS[n - 1].freq : '';
// global mute (N): silences the station and its static too
export function setRadioMute(m) { R.muted = m; if (R.audio) R.audio.muted = m; if (R.outG) R.outG.gain.value = m ? 0 : 1; }
function tick() {
  const s = STATIONS[R.st - 1];
  const t = R.audio && R.ok[R.st] ? R.audio.currentTime : liveOffset(LOOP_S);
  $('.clock').textContent = s ? fmtClock(CLK.h) + ' · LIVE' : '--:--';
  $('.bar b').style.width = s ? (t / ((R.audio && R.audio.duration) || LOOP_S) * 100).toFixed(2) + '%' : '0';
}
setInterval(tick, 250);
/* (2026-12-29, the owner: "have the ui clean") she walks off with it: a second and a half later the dial folds away by itself and the music stays, unless the mouse is busy on it */
let walkT = 0, handAt = -1e9; el.addEventListener('pointermove', () => { handAt = performance.now(); }); el.addEventListener('wheel', () => { handAt = performance.now(); }, { passive: true });
setInterval(() => { if (!R.open) { walkT = 0; return; } const d = window.__miko && window.__miko.A && window.__miko.A.dog; if (!d || document.body.classList.contains('pausemenu')) return;
  walkT = d.speed > 0.35 ? walkT + 0.25 : Math.max(0, walkT - 0.1); if (walkT >= 1.5 && performance.now() - handAt > 1500) { walkT = 0; toggleRadio(false); } }, 250);

// ---------------------------------------------------------------- input: Q opens, 1/2/3 tune, 0 off, scroll = volume
/* not over the loading screen, the main menu or the ESC menu (Q used to slip through and start a station behind them) */
const uiBlocked = () => { const c = document.body.classList; return !R.open && (!c.contains('playing') || c.contains('menuon') || c.contains('pausemenu')); };
el.querySelectorAll('.st').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); tune(+b.dataset.s); }));
$('.stop').addEventListener('click', e => { e.stopPropagation(); tune(0); });
$('.x').addEventListener('click', e => { e.stopPropagation(); toggleRadio(false); });
$('.vol').addEventListener('input', e => setVol(+e.target.value));
el.addEventListener('wheel', e => { e.preventDefault(); setVol(R.vol - Math.sign(e.deltaY) * 0.06); }, { passive: false });
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (e.code === 'KeyQ' && !window.__mikoFly && !uiBlocked() && !(window.__mikoBusyCore ? window.__mikoBusyCore() : window.__mikoBusy && window.__mikoBusy())) { if (!R.open && !radioOn()) tune([1, 2, 3, 4].includes(R.st) && has(R.st) ? R.st : 1); toggleRadio(); return; }/* (2026-12-26: R alone is the radio: it plays, its dial is there; R again, the dial goes and the music stays; 0 turns it off) *//* (2026-12-13, the owner: learn-by-doing tips) (curled up for a nap: music in bed works, home.js busyCore) *//* (busy at home: home.js) */
  if (!R.open) return;
  if (e.code === 'Escape') { toggleRadio(false); e.stopImmediatePropagation(); }
  else if (/^Digit[0-4]$/.test(e.code)) { tune(+e.code.slice(5)); if (peekT) peekOn(3500); }
  else if (e.code === 'Equal' || e.code === 'NumpadAdd') setVol(R.vol + 0.08);
  else if (e.code === 'Minus' || e.code === 'NumpadSubtract') setVol(R.vol - 0.08);
});
paint();
