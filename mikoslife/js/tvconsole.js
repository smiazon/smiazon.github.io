// ============================================================================
//  The Dogbox 360 (2026-12-14, the owner: "change the xbox360 to dogbox360": its own name, an amber look and Miko's face as its mark,
//  no Microsoft art or sounds): the game console under the flat's TV (home.js puts it on a channel of both sets). It boots as the old one did (ribbons of
//  green light, a flash, the white room, the orb) and its home is the old blades dashboard: sections stacked on the left (Welcome, Games,
//  Arcade, Media: the set's other channels, My Dogbox: the settings), each one a row of tiles going back in perspective, the focused tile big
//  in front, Miko standing as the avatar, the profile and its score top right, the keys bottom left, the mark (Miko's face) bottom right,
//  news dropping in at the top. Its moves, selects and backs are its own WebAudio sounds (dsnd). A game
//  opens with its studio's intro (js/tv/studios.js), then its title, then play. It plays Night Run, Bone Alley and Deep Quay (here),
//  the classics (js/tv/classics.js), the 3D games (js/tv/g_*.js on js/tv/gfx.js) and the Mini (tvworld.js), each loaded the first
//  time it's opened; js/tv/catalog.js holds the list and the game contract. Everything is drawn in a 384×216 picture scaled
//  by `scale` (2 on the TV; the window's own pixels full screen), so text stays sharp at any size. Nothing is allocated per frame:
//  particles, fish, bones and the rest are pools. The games' sounds are small blips into the TV's own speakers (audio.out is null when the
//  sound is off), short CC0 recordings (js/tv/sfx.js) when this copy has them. Bests, the recent list and the settings live in localStorage 'miko.arcade'.
// ============================================================================
import { catalog } from './tv/catalog.js';
import { STUDIOS, studioName, drawIntro } from './tv/studios.js';
import { createSynth } from './tv/sfx.js';
import { paintCover } from './tv/covers.js';
import { titleSong } from './tv/titles.js';
let wasTT = false;
export function createConsole(canvas, audio, host = {}) {
  const LW = 384, LH = 216, c = canvas.getContext('2d'); let SC = 2;
  const R = (a, b) => a + Math.random() * (b - a), RI = n => (Math.random() * n) | 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k;
  const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const disc = (x, y, r, col) => { if (r <= 0) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
  const FONTS = {}, LSP = ['0px', '1px', '2px', '3px', '4px'], AL = ['left', 'center', 'right'];
  function txt(s, x, y, size, col, al = 0, w = 600, ls = 0) { c.font = FONTS[w * 64 + size * 2] || (FONTS[w * 64 + size * 2] = `${w} ${size}px Inter, "Helvetica Neue", Arial, sans-serif`);
    if (c.letterSpacing !== undefined) c.letterSpacing = LSP[ls]; c.textAlign = AL[al]; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s, x, y); }
  // the Carnet's two faces: Fraunces italic for names and numbers, Josefin Sans caps for small labels
  function serif(s, x, y, size, col, al = 0, w = 400) { c.font = FONTS['s' + w + size] || (FONTS['s' + w + size] = `italic ${w} ${size}px Fraunces, Georgia, serif`); if (c.letterSpacing !== undefined) c.letterSpacing = LSP[0]; c.textAlign = AL[al]; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s, x, y); }
  function caps(s, x, y, size, col, al = 0, ls = 2) { c.font = FONTS['c' + size] || (FONTS['c' + size] = `600 ${size}px "Josefin Sans", "Gill Sans", sans-serif`); if (c.letterSpacing !== undefined) c.letterSpacing = LSP[ls]; c.textAlign = AL[al]; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s.toUpperCase(), x, y); }
  try { for (const w of [300, 500, 600, 700]) document.fonts.load(`${w} 12px Inter`); document.fonts.load('italic 300 12px Fraunces'); document.fonts.load('italic 400 12px Fraunces'); document.fonts.load('600 12px "Josefin Sans"'); document.fonts.load('400 12px "Josefin Sans"'); document.fonts.load('800 12px Inter'); document.fonts.load('600 12px Fredoka'); document.fonts.load('12px VT323'); } catch (e) { /* the fallback face will do */ }
  const INK = '#0a0d1c', CREAM = '#f3ead8', GOLD = '#e8b664', MUTED = 'rgba(243,234,216,.6)', FAINT = 'rgba(243,234,216,.32)';
  const hs = { dash: 0, snake: 0, pong: 0, run: 0, maze: 0, fish: 0 }; try { Object.assign(hs, JSON.parse(localStorage.getItem('miko.arcade')) || {}); } catch (e) { /* none yet */ }
  const saveHs = () => { try { localStorage.setItem('miko.arcade', JSON.stringify(hs)); } catch (e) { /* private window */ } };
  const cfg = hs.cfg = Object.assign({ snd: 1, shake: 1, dither: 1 }, hs.cfg && typeof hs.cfg === 'object' ? hs.cfg : {}); hs.recent = Array.isArray(hs.recent) ? hs.recent.slice(0, 6) : [];

  // ---------------------------------------------------------------- sounds: quiet blips, never throwing
  function tone(f, d, type = 'square', v = .05, at = 0, f2) { try { const a = audio && audio.ctx, out = audio && audio.out; if (!a || !out || !cfg.snd) return;
      const t0 = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
      g.gain.setValueAtTime(Math.min(v, .12), t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + .02); } catch (e) { /* no audio */ } }
  function hiss(d, f, v = .06, at = 0) { try { const a = audio && audio.ctx, out = audio && audio.out, nb = audio && audio.noise; if (!a || !out || !nb || !cfg.snd) return;
      const t0 = a.currentTime + at, n = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); n.buffer = nb; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = .8;
      g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d); n.connect(fl); fl.connect(g); g.connect(out); n.start(t0, Math.random()); n.stop(t0 + d + .03); } catch (e) { /* no audio */ } }
  let REC = null;/* (the synth, once it's made: the console's clicks are recordings when this copy has them, the blips otherwise) */
  const rec = (n, v, fb, o) => { if (REC) REC.play(n, Object.assign({ vol: v, fb }, o)); else fb(); };
  /* the blips are real when this copy has them: a woodblock, a kalimba, a cajon, a glockenspiel, a coin in a cup, a punch, a Spitz, a flexatone, a stone in water,
     a fishing reel, twigs, hand chimes, a marimba falling, a vibraphone for the boot (CC0, audio/tv/CREDITS.md) */
  const notes = (i, ns, v, gap, fb) => { if (REC && REC.instReady(i)) ns.forEach((n, k) => REC.note(i, n, { v, at: k * gap })); else { if (REC) REC.preload([i]); fb(); } };
  const SFX = {
    move: () => rec('shared/ui_move', .3, () => tone(880, .03, 'triangle', .05)), ok: () => rec('shared/ui_ok', .3, () => { tone(660, .06, 'triangle', .07); tone(990, .1, 'triangle', .07, .06); }),
    back: () => rec('shared/ui_back', .3, () => tone(440, .07, 'triangle', .06, 0, 300)),
    boot: () => { if (REC && REC.instReady('vibes')) [67, 74, 79].forEach((n, i) => REC.note('vibes', n, { v: .045, at: .55 + i * .45 })); else { if (REC) REC.preload(['vibes', 'marimba', 'glock']); tone(784, .5, 'sine', .05, .55); tone(1175, .6, 'sine', .05, 1.0); tone(1568, .9, 'sine', .045, 1.45); } },
    jump: () => rec('shared/wood', .22, () => tone(420, .12, 'square', .04, 0, 760), { rate: 1.2 }), jump2: () => rec('shared/kalimba_b4', .2, () => tone(620, .12, 'square', .04, 0, 1100)), land: () => rec('shared/cajon', .3, () => hiss(.06, 500, .04)),
    bone: () => rec('shared/glock_g6', .14, () => { tone(1320, .05, 'square', .04); tone(1760, .07, 'square', .04, .05); }), gold: () => rec('shared/gold', .3, () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, .09, 'square', .05, i * .06))),
    hit: () => rec('shared/punch', .35, () => { tone(200, .22, 'sawtooth', .07, 0, 70); hiss(.18, 900, .09); }), level: () => notes('glock', [72, 76, 79, 84], .06, .09, () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, 'triangle', .07, i * .09))),
    over: () => notes('marimba', [72, 68, 65, 60, 55], .07, .14, () => [523, 415, 349, 262, 196].forEach((f, i) => tone(f, i > 3 ? .4 : .14, 'triangle', .08, i * .14))), bark: () => rec('shared/bark', .3, () => { tone(330, .07, 'square', .08, 0, 180); tone(300, .09, 'square', .08, .1, 150); }),
    stun: () => rec('shared/flex', .3, () => tone(900, .2, 'triangle', .05, 0, 300)), plop: () => rec('shared/plop', .35, () => { tone(300, .1, 'sine', .08, 0, 120); hiss(.12, 1400, .04); }), reel: () => rec('shared/reel', .12, () => tone(1500, .015, 'square', .02), { rate: .9 + Math.random() * .2 }),
    snap: () => rec('shared/snap', .3, () => { tone(900, .08, 'sawtooth', .07, 0, 200); hiss(.2, 2500, .08); }), heart: () => rec('shared/chime_e5', .22, () => { tone(784, .1, 'triangle', .07); tone(1175, .16, 'triangle', .07, .1); }),
  };

  // ---------------------------------------------------------------- juice: particles, floating numbers, shake (all pooled)
  const PN = 160, P = Array.from({ length: PN }, () => ({ l: 0, L: 1, x: 0, y: 0, vx: 0, vy: 0, g: 0, s: 2, c: '' }));
  function spark(x, y, vx, vy, col, life = .5, g = 140, s = 2) { for (let i = 0; i < PN; i++) { const p = P[i]; if (p.l > 0) continue; p.l = p.L = life; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.g = g; p.s = s; p.c = col; return; } }
  function burst(x, y, col, n = 8, sp = 60, g = 140, s = 2) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(.3, 1) * sp; spark(x, y, Math.cos(a) * v, Math.sin(a) * v - sp * .3, col, R(.3, .7), g, s); } }
  function stepParts(dt) { for (let i = 0; i < PN; i++) { const p = P[i]; if (p.l <= 0) continue; p.l -= dt; p.x += p.vx * dt; p.vy += p.g * dt; p.y += p.vy * dt; } }
  let pDrew = false;/* a game drew the particle layer itself this frame (the built-in ones do); otherwise the console draws it over the game */
  function drawParts(oy = 0) { pDrew = true; for (let i = 0; i < PN; i++) { const p = P[i]; if (p.l <= 0) continue; c.globalAlpha = Math.min(1, p.l / p.L * 2); c.fillStyle = p.c; c.fillRect(p.x, p.y - oy, p.s, p.s); } c.globalAlpha = 1; }
  const clearParts = () => { for (let i = 0; i < PN; i++) P[i].l = 0; for (const f of FL) f.l = 0; };
  const FL = Array.from({ length: 8 }, () => ({ l: 0, x: 0, y: 0, s: '', c: '' }));
  function float(x, y, s, col = GOLD) { for (const f of FL) if (f.l <= 0) { f.l = .9; f.x = x; f.y = y; f.s = s; f.c = col; return; } }
  function drawFloats(dt, oy = 0) { for (const f of FL) { if (f.l <= 0) continue; f.l -= dt; f.y -= 22 * dt; c.globalAlpha = Math.min(1, f.l * 2.5); txt(f.s, f.x, f.y - oy, 8, f.c, 1, 700); } c.globalAlpha = 1; }
  let t = 0, shake = 0; const held = {};
  const H = k => !!held[k], hx = () => (H('ArrowRight') || H('KeyD') ? 1 : 0) - (H('ArrowLeft') || H('KeyA') ? 1 : 0), hy = () => (H('ArrowDown') || H('KeyS') ? 1 : 0) - (H('ArrowUp') || H('KeyW') ? 1 : 0);
  const blink = f => ((t * f) | 0) % 2 === 0;

  // ---------------------------------------------------------------- Miko, small (red fawn, navy sweater, red tuque, teal collar): 22×16, feet on y+16
  const MK = { f: '#c8703a', F: '#a85a2c', b: '#f0d4b4', n: '#1c274c', N: '#31406f', r: '#d8343c', w: '#f4efe6', t: '#2fc4b2', e: '#7a3a1c', k: '#16100c' };
  let mx = 0, my = 0, mfl = false;
  const mp = (dx, dy, w, h, col) => { c.fillStyle = col; c.fillRect(mfl ? mx + 22 - dx - w : mx + dx, my + dy, w, h); };
  function miko(x, y, fr, flip, pose = 0) { mx = Math.round(x); my = Math.round(y); mfl = flip; const a = fr & 1;
    if (pose === 2) { my += 6; mp(1, 8, 4, 2, MK.F); mp(14, 8, 5, 2, MK.F); }/* ducking: flat, paws out */
    else if (pose === 1) { mp(1, 10, 4, 2, MK.F); mp(2, 11, 2, 3, MK.f); mp(15, 11, 4, 2, MK.f); mp(13, 10, 3, 2, MK.F); }/* in the air: legs tucked */
    else { mp(a ? 5 : 3, 12, 2, a ? 3 : 4, MK.F); mp(a ? 11 : 13, 12, 2, a ? 3 : 4, MK.F); mp(a ? 3 : 5, 12, 2, a ? 4 : 3, MK.f); mp(a ? 14 : 12, 12, 2, a ? 4 : 3, MK.f); }
    mp(0, 4 + a, 2, 2, MK.f); mp(1, 6, 3, 2, MK.f);/* tail */
    mp(3, 6, 12, 6, MK.f); mp(4, 11, 9, 1, MK.b); mp(6, 6, 8, 6, MK.n); mp(6, 8, 8, 1, MK.N); mp(13, 5, 3, 3, MK.t);
    mp(14, 1, 7, 6, MK.f); mp(19, 4, 3, 3, MK.b); mp(21, 4, 1, 1, MK.k); mp(18, 3, 1, 1, MK.k); mp(14, 2, 2, 3, MK.e);
    mp(14, -2, 6, 3, MK.r); mp(14, 0, 6, 1, MK.w); mp(13, -4, 2, 2, MK.w); }
  // a bone, 9×5 round (x, y)
  function bone(x, y, col = '#f1ead6') { rect(x - 3, y - 1, 6, 2, col); rect(x - 5, y - 2, 2, 2, col); rect(x - 5, y, 2, 2, col); rect(x + 3, y - 2, 2, 2, col); rect(x + 3, y, 2, 2, col); }
  function heart(x, y, col) { rect(x, y + 1, 7, 3, col); rect(x + 1, y, 2, 1, col); rect(x + 4, y, 2, 1, col); rect(x + 1, y + 4, 5, 1, col); rect(x + 2, y + 5, 3, 1, col); rect(x + 3, y + 6, 1, 1, col); }
  function hud(score, mid, lives, best) { c.fillStyle = 'rgba(8,10,22,.55)'; c.fillRect(0, 0, LW, 15);
    caps('SCORE', 8, 10.5, 5.5, MUTED, 0, 2); txt(score, 40, 10.5, 8, CREAM, 0, 700); if (best) { caps('BEST', 84, 10.5, 5.5, FAINT, 0, 2); txt(best, 106, 10.5, 7, MUTED, 0, 600); }
    if (mid) caps(mid, LW / 2, 10.5, 6, CREAM, 1, 2); if (lives >= 0) for (let i = 0; i < 3; i++) heart(LW - 16 - i * 11, 4, i < lives ? '#e8455a' : 'rgba(241,240,236,.18)'); }
  function banner(s, k, sub) { if (k <= 0) return; const a = Math.min(1, k * 2, (2.6 - k) * 3); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = 'rgba(8,10,22,.6)'; c.fillRect(0, 78, LW, sub ? 42 : 32);
    serif(s, LW / 2, 100, 17, CREAM, 1); if (sub) caps(sub, LW / 2, 113, 6.5, GOLD, 1, 2); c.globalAlpha = 1; }
  const off = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };
  // a soft light (gold, white, or the dashboard's green: 2): one small radial sprite each, drawn at any size
  const GLOW = ['255,214,130', '236,240,255', '255,172,80'].map(rgb => { const o = off(64, 64), g = o.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.25, `rgba(${rgb},.5)`); gr.addColorStop(.6, `rgba(${rgb},.14)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return o; });
  function glow(x, y, r, a = 1, white = 0) { const ga = c.globalAlpha; c.globalAlpha = a * ga; c.imageSmoothingEnabled = true; c.drawImage(GLOW[white], x - r, y - r, r * 2, r * 2); c.imageSmoothingEnabled = false; c.globalAlpha = ga; }

  // ================================================================ 1. NIGHT RUN
  const GY = 178, PX = 64, STREETS = ['Rue Saint-Paul', 'Place Jacques-Cartier', 'Rue de la Commune', "Quai de l'Horloge", 'Champ-de-Mars'];
  const SKY = [['#070a1c', '#14204a', '#2a3a72'], ['#0c0a24', '#2a1c52', '#6a3a78'], ['#1a1438', '#6a3a6a', '#f08a5a']];
  const OBT = [[10, 12], [16, 16], [16, 28], [30, 11], [14, 8]];/* cone, crate, two crates, bench, pigeon: w, h */
  let farC = null, midC = null; const skyG = [];
  function runScenery() { if (farC) return; let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    // far: the skyline of the port, 512 wide (the big wheel, the Clock Tower, the basilica's two towers, the market's dome)
    farC = off(512, 110); let g = farC.getContext('2d'); const F = '#101a3c', F2 = '#182450', fr = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    for (let x = 0; x < 512;) { const w = 14 + ((rn() * 22) | 0), h = 18 + rn() * 34; fr(x, 110 - h, w, h, rn() < .5 ? F : F2); for (let wy = 110 - h + 4; wy < 106; wy += 6) for (let wx = x + 2; wx < x + w - 3; wx += 5) if (rn() < .16) fr(wx, wy, 2, 2, '#e8c070'); x += w; }
    g.strokeStyle = '#3a4a8a'; g.lineWidth = 1.5; g.beginPath(); g.arc(92, 62, 30, 0, 6.2832); g.stroke(); g.lineWidth = .6; for (let k = 0; k < 12; k++) { const a = k * .5236; g.beginPath(); g.moveTo(92, 62); g.lineTo(92 + Math.cos(a) * 30, 62 + Math.sin(a) * 30); g.stroke(); fr(91 + Math.cos(a) * 30, 61 + Math.sin(a) * 30, 3, 3, k % 3 ? '#9ab0ff' : '#ffd27a'); }
    fr(86, 62, 3, 48, '#2a3870'); fr(96, 62, 3, 48, '#2a3870');
    fr(226, 34, 14, 76, '#2c3868'); fr(223, 30, 20, 5, '#3a4880'); fr(229, 18, 8, 12, '#2c3868'); fr(232, 10, 2, 8, '#2c3868'); g.fillStyle = '#f4e6b0'; g.beginPath(); g.arc(233, 46, 4, 0, 6.2832); g.fill(); fr(232.5, 43, 1, 3, '#2a2a3a');
    for (const x of [330, 352]) { fr(x, 40, 12, 70, '#1e2a58'); fr(x + 1, 36, 10, 4, '#2a3870'); fr(x + 2, 30, 2, 6, '#2a3870'); fr(x + 8, 30, 2, 6, '#2a3870'); fr(x + 4, 52, 4, 9, '#e8c070'); } fr(342, 62, 10, 48, '#1e2a58'); fr(345, 70, 4, 8, '#9ab0ff');
    fr(424, 78, 60, 32, '#1e2a58'); g.fillStyle = '#56648e'; g.beginPath(); g.arc(454, 78, 13, 3.1416, 0); g.fill(); fr(453, 58, 2, 8, '#56648e'); for (let k = 0; k < 9; k++) fr(428 + k * 6, 86, 2, 6, '#e8c070');
    // mid: a row of greystones, 640 wide: mansards and dormers, lit and dark windows, awnings over the shop fronts
    midC = off(640, 124); g = midC.getContext('2d'); const BODY = ['#3a3d54', '#46405c', '#4c4552', '#3b4662', '#54404a', '#40445a'], AWN = ['#b83a3a', '#2f7a5a', '#3a5a9a', '#c08a2a', '#7a3a6a'];
    for (let x = 0; x < 640;) { if (x > 60 && x < 560 && rn() < .3) { x += 26; continue; }/* a side street: the port shows through */ const w = Math.min(640 - x, 52 + ((rn() * 5) | 0) * 8), h = 46 + ((rn() * 5) | 0) * 8, top = 124 - h, col = BODY[(rn() * BODY.length) | 0];
      fr(x, top, w, h, col); fr(x, top, w, 1, 'rgba(255,255,255,.14)'); fr(x + w - 1, top, 1, h, 'rgba(0,0,0,.35)'); fr(x, top - 9, w, 9, '#23263a'); fr(x + 1, top - 10, w - 2, 1, '#34384e');/* mansard */
      for (let dx = x + 7; dx < x + w - 9; dx += 16) { fr(dx, top - 8, 7, 7, '#2e3248'); fr(dx + 1, top - 6, 5, 4, rn() < .4 ? '#f6c96a' : '#151a2c'); }
      if (rn() < .6) { fr(x + w - 12, top - 17, 5, 8, '#2a2632'); fr(x + w - 13, top - 18, 7, 1, '#3a3642'); }/* chimney */
      for (let wy = top + 7; wy < 124 - 34; wy += 15) for (let wx = x + 6; wx < x + w - 10; wx += 12) { const lit = rn() < .36; if (lit) { g.globalAlpha = .18; fr(wx - 2, wy - 2, 10, 14, '#ffc860'); g.globalAlpha = 1; }
        fr(wx - 1, wy - 1, 8, 12, 'rgba(0,0,0,.3)'); fr(wx, wy, 6, 10, lit ? '#f6c96a' : '#1a2036'); fr(wx + 2.5, wy, 1, 10, lit ? '#c08a3a' : '#0e1222'); fr(wx, wy + 4.5, 6, 1, lit ? '#c08a3a' : '#0e1222'); fr(wx - 1, wy + 10, 8, 1, 'rgba(255,255,255,.18)'); if (lit && rn() < .3) fr(wx + 1, wy + 5, 2, 5, '#3a2a2a'); }
      const a = AWN[(rn() * AWN.length) | 0], dw = 9, dx0 = x + 6 + ((rn() * 2) | 0) * (w - 22);/* the shop: a lit window, a door, a striped awning */
      fr(x + 3, 124 - 27, w - 6, 27, 'rgba(0,0,0,.28)'); g.globalAlpha = .85; fr(x + 5, 124 - 23, w - 10, 17, '#e8b868'); g.globalAlpha = 1; for (let k = x + 5; k < x + w - 6; k += 9) fr(k, 124 - 23, 1, 17, '#3a2c22'); fr(x + 5, 124 - 14, w - 10, 1, '#3a2c22');
      fr(dx0, 124 - 23, dw, 23, '#2a1e1c'); fr(dx0 + 1, 124 - 21, dw - 2, 9, '#c89a50'); fr(dx0 + dw - 3, 124 - 11, 1, 2, '#e8c070');
      for (let k = 0; k < w - 4; k += 4) fr(x + 2 + k, 124 - 31, 4, 6, (k / 4) & 1 ? a : '#eee6d8'); fr(x + 2, 124 - 25, w - 4, 1, 'rgba(0,0,0,.4)'); x += w; } }
  const OB = Array.from({ length: 8 }, () => ({ on: false, k: 0, wx: 0, y: 0, w: 0, h: 0, hit: false })), BN = Array.from({ length: 18 }, () => ({ on: false, k: 0, wx: 0, y: 0 }));
  const STARS = Array.from({ length: 46 }, (_, i) => [hash(i * 7 + 1) * LW, hash(i * 13 + 5) * 96, hash(i * 3) * 9]);
  const run = { id: 'run', name: 'Night Run', desc: 'Old streets, till sunrise', keys: [['SPACE', 'jump'], ['DOWN', 'duck']],
    init() { runScenery(); Object.assign(this, { sx: 0, v: 120, y: 0, vy: 0, jumps: 0, duck: false, lives: 3, score: 0, bonus: 0, level: 1, inv: 0, next: 420, ban: 2.6, an: 0, dust: 0 }); for (const o of OB) o.on = false; for (const b of BN) b.on = false; },
    addBone(wx, y, k = 0) { for (const b of BN) if (!b.on) { b.on = true; b.wx = wx; b.y = y; b.k = k; return; } },
    spawn() { const lv = this.level, r = Math.random(), k = r < .22 ? 0 : r < .42 ? 1 : r < (lv > 1 ? .58 : .42) ? 2 : r < .78 ? 3 : lv > 1 || this.sx > 900 ? 4 : 0;
      for (const o of OB) if (!o.on) { o.on = true; o.k = k; o.wx = this.next; o.w = OBT[k][0]; o.h = OBT[k][1]; o.y = k === 4 ? (Math.random() < .25 ? 46 : 21) : o.h; o.hit = false; break; }
      const w = OBT[k][0], x = this.next;
      if (k === 4) { for (let i = 0; i < 3; i++) this.addBone(x - 12 + i * 14, 5); } else if (Math.random() < .8) for (let i = 0; i < 3; i++) this.addBone(x + w / 2 + (i - 1) * 16, OBT[k][1] + 22 + (i === 1 ? 10 : 0));
      const gap = this.v * R(.85, 1.5) + 46; if (Math.random() < .5) for (let i = 0; i < 3; i++) this.addBone(x + gap * .5 + (i - 1) * 14, 8);
      if (Math.random() < .1) this.addBone(x + gap * .5, 74, 1); else if (this.lives < 3 && Math.random() < .12) this.addBone(x + gap * .45, 40, 2);
      this.next += gap; },
    press(k) { if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') { if (this.jumps < 2) { this.vy = this.jumps ? 290 : 330; this.jumps++; (this.jumps > 1 ? SFX.jump2 : SFX.jump)(); for (let i = 0; i < 4; i++) spark(PX + 8 + R(-4, 4), GY - this.y - 1, R(-40, 10), R(-30, 0), 'rgba(241,240,236,.6)', .35, 60, 2); } } },
    step(dt) { this.v = Math.min(300, 120 + this.sx * .0125); this.sx += this.v * dt; this.an += dt * this.v * .09; this.inv = Math.max(0, this.inv - dt); this.ban -= dt;
      const lv = 1 + ((this.sx / 3200) | 0); if (lv !== this.level) { this.level = lv; this.ban = 2.6; SFX.level(); }
      const air = this.y > 0 || this.vy > 0; if (air) { this.vy -= (H('Space') || H('ArrowUp') || H('KeyW') ? 820 : 1250) * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; this.jumps = 0; SFX.land(); for (let i = 0; i < 5; i++) spark(PX + 10 + R(-6, 6), GY - 1, R(-60, 20), R(-40, -5), 'rgba(200,190,180,.6)', .3, 80, 2); } }
      this.duck = !air && hy() > 0; if (!air && (this.dust -= dt) < 0) { this.dust = .09; spark(PX + 2, GY - 1, R(-50, -20), R(-25, -5), 'rgba(200,190,180,.4)', .28, 40, 1.5); }
      while (this.next < this.sx + LW + 40) this.spawn();
      const top = GY - this.y - (this.duck ? 9 : 16), bot = GY - this.y, x0 = PX + 4, x1 = PX + 19;
      for (const o of OB) { if (!o.on) continue; if (o.k === 4) o.wx -= 42 * dt; const ox = o.wx - this.sx + PX; if (ox < -40) { o.on = false; continue; }
        if (!o.hit && this.inv <= 0 && ox + 2 < x1 && ox + o.w - 2 > x0 && GY - o.y + 2 < bot && GY - o.y + o.h - (o.k === 4 ? 1 : 0) > top) { o.hit = true; this.inv = 1.6; shake = .35; SFX.hit(); burst(PX + 12, top + 6, '#f1f0ec', 12, 110); if (--this.lives <= 0) return end(); } }
      for (const b of BN) { if (!b.on) continue; const bx = b.wx - this.sx + PX, by = GY - b.y; if (bx < -12) { b.on = false; continue; }
        if (bx > x0 - 6 && bx < x1 + 6 && by > top - 5 && by < bot + 4) { b.on = false; if (b.k === 2) { this.lives = Math.min(3, this.lives + 1); SFX.heart(); burst(bx, by, '#e8455a', 10, 70); } else { const p = b.k ? 50 : 10; this.bonus += p; (b.k ? SFX.gold : SFX.bone)(); burst(bx, by, b.k ? GOLD : '#f1ead6', b.k ? 14 : 6, 70); float(bx, by - 6, '+' + p); } } }
      this.score = ((this.sx / 12) | 0) + this.bonus; },
    draw() { const sx = this.sx, k = (this.level - 1) % 3, S = SKY[k];
      if (!skyG[k]) { const g = c.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, S[0]); g.addColorStop(.6, S[1]); g.addColorStop(1, S[2]); skyG[k] = g; } c.fillStyle = skyG[k]; c.fillRect(0, 0, LW, GY);
      if (k < 2) for (const s of STARS) if (((t * 2 + s[2]) | 0) % 5) rect(s[0], s[1], 1, 1, s[2] > 6 ? '#9ab0ff' : '#e8e6f4');
      if (k === 2) { c.globalAlpha = .35; disc(300, 150, 60, '#ffb070'); c.globalAlpha = .6; disc(300, 150, 34, '#ffd08a'); c.globalAlpha = 1; } else { glow(312, 34, 34, .4, 1); disc(312, 34, 10, '#f4f0dc'); disc(309, 32, 2, '#d8d2b8'); disc(315, 38, 1.4, '#d8d2b8'); }
      const mxo = -((sx * .03) % 1); rect(0, 118, LW, 60, '#0c1430'); c.fillStyle = '#0c1430'; c.beginPath(); c.moveTo(-30 + mxo, 130); c.quadraticCurveTo(70 + mxo, 34, 190 + mxo, 130); c.fill(); rect(78.5 + mxo, 68, 1, 14, '#f4f0dc'); rect(75.5 + mxo, 72, 7, 1, '#f4f0dc');
      let o = -((sx * .12) % 512); c.drawImage(farC, o, 50); c.drawImage(farC, o + 512, 50);
      c.fillStyle = 'rgba(40,50,110,.22)'; c.fillRect(0, 140, LW, 38);
      o = -((sx * .45) % 640); c.drawImage(midC, o, GY - 124); c.drawImage(midC, o + 640, GY - 124);
      for (let i = 0; i < 4; i++) { const lx = 150 * i - ((sx * .8) % 150) + 30; rect(lx, GY - 46, 2, 46, '#15131c'); rect(lx - 3, GY - 49, 8, 2, '#15131c'); rect(lx - 2, GY - 55, 6, 6, '#ffe2a0'); rect(lx - 3, GY - 57, 8, 2, '#15131c'); glow(lx + 1, GY - 52, 30, .5); c.globalAlpha = .08; c.fillStyle = '#ffd27a'; c.fillRect(lx - 20, GY, 42, 5); c.globalAlpha = 1; }
      rect(0, GY, LW, LH - GY, '#262330'); rect(0, GY, LW, 1.5, '#5c5566'); rect(0, GY + 1.5, LW, 2, '#36323f');
      for (let r = 0; r < 4; r++) { const w = 13 + r * 3, y = GY + 6 + r * 8.5, of = -((sx * (1 + r * .1) + r * 7) % w); for (let x = of; x < LW; x += w) { rect(x, y, w - 2, 6 + r * .6, r & 1 ? '#322e3c' : '#2e2a38'); rect(x, y, w - 2, 1, '#443f50'); } }
      for (const b of BN) { if (!b.on) continue; const bx = b.wx - sx + PX, by = GY - b.y + Math.sin(t * 5 + b.wx * .05) * 1.5; if (bx > LW + 12) continue;
        if (b.k === 1) { glow(bx, by, 14, .7); disc(bx, by, 5, '#e8a83a'); disc(bx, by, 2, S[1]); rect(bx - 3, by - 4, 2, 1, '#fff2c0'); } else if (b.k === 2) heart(bx - 3.5, by - 3, '#e8455a'); else bone(bx, by); }
      for (const ob of OB) { if (!ob.on) continue; const x = Math.round(ob.wx - sx + PX), y = GY - ob.y; if (x > LW + 10) continue;
        if (ob.k === 0) { rect(x + 3, y, 4, 3, '#f08a2a'); rect(x + 2, y + 3, 6, 4, '#f4efe6'); rect(x + 1, y + 7, 8, 3, '#f08a2a'); rect(x, y + 10, 10, 2, '#c8601a'); }
        else if (ob.k === 1 || ob.k === 2) for (let j = 0; j < ob.h; j += 16) { const h = Math.min(16, ob.h - j), yy = y + ob.h - j - h; rect(x, yy, 16, h, '#8a6238'); rect(x, yy, 16, 1, '#b08450'); rect(x, yy + h - 1, 16, 1, '#5a3e22'); rect(x, yy, 1, h, '#5a3e22'); rect(x + 15, yy, 1, h, '#5a3e22'); rect(x + 3, yy + 3, 10, 1, '#6e4c2a'); rect(x + 3, yy + h - 5, 10, 1, '#6e4c2a'); }
        else if (ob.k === 3) { rect(x, y, 30, 3, '#3f6a4a'); rect(x, y + 4, 30, 2, '#345a3e'); rect(x + 2, y + 6, 2, 5, '#1c1a22'); rect(x + 26, y + 6, 2, 5, '#1c1a22'); rect(x, y, 30, 1, '#5a8a66'); }
        else { const f = blink(9); rect(x + 3, y + 3, 9, 4, '#8a8e9a'); rect(x, y + 3, 4, 3, '#6a6e7a'); rect(x - 1, y + 4, 1, 1, '#e8a83a'); rect(x + 1, y + 3, 1, 1, '#16100c'); rect(x + 11, y + 4, 3, 2, '#5a5e6a'); rect(x + 5, f ? y : y + 6, 6, 3, '#b0b4c0'); } }
      if (!(this.inv > 0 && blink(18))) { c.globalAlpha = .3; c.fillStyle = '#000'; c.fillRect(PX + 3, GY, 16 - Math.min(8, this.y * .12), 2); c.globalAlpha = 1; const air = this.y > 0; miko(PX, GY - 16 - this.y, (this.an | 0), false, air ? 1 : this.duck ? 2 : 0); }
      if (this.v > 210) { c.globalAlpha = (this.v - 210) / 300; for (let i = 0; i < 5; i++) { const y = 30 + hash(i + ((t * 12) | 0) * 7) * 130, x = hash(i * 9 + ((t * 12) | 0)) * LW; rect(x, y, 22, .5, '#fff'); } c.globalAlpha = 1; }
      drawParts(); hud(this.score, STREETS[(this.level - 1) % STREETS.length].toUpperCase(), this.lives, hs.run); banner(STREETS[(this.level - 1) % STREETS.length], this.ban, this.level > 1 ? 'FASTER' : ''); },
    cover() { const g = c.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, '#0a1030'); g.addColorStop(1, '#3a3a7a'); c.fillStyle = g; c.fillRect(0, 0, 96, 56); disc(76, 13, 6, '#f4f0dc'); for (let i = 0; i < 12; i++) rect(hash(i) * 96, hash(i * 5) * 26, 1, 1, '#cfd4ff');
      for (let i = 0; i < 6; i++) { const h = 14 + hash(i * 3 + 2) * 14; rect(i * 17 - 2, 44 - h, 16, h, i & 1 ? '#232a52' : '#1a2046'); for (let k = 0; k < 3; k++) if (hash(i * 7 + k) < .6) rect(i * 17 + 1 + k * 4, 44 - h + 4, 2, 3, '#f6c96a'); }
      rect(0, 44, 96, 12, '#262330'); rect(0, 44, 96, 1, '#5c5566'); miko(34, 22, 0, false, 1); bone(66, 26); bone(78, 20); rect(14, 34, 8, 10, '#8a6238'); rect(14, 34, 8, 1, '#b08450'); },
  };

  // ================================================================ 2. BONE ALLEY
  const CO = 23, RO = 11, TS = 16, OX = 8, OY = 30, grid = new Uint8Array(CO * RO), dots = new Uint8Array(CO * RO), stk = new Int16Array(CO * RO);
  let mazeC = null, mg = null, lightC = null; const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  const wall = (x, y) => x < 0 || y < 0 || x >= CO || y >= RO || grid[y * CO + x] === 1;
  const mkEnt = () => ({ x: 0, y: 0, tx: 0, ty: 0, dx: 0, dy: 0, wx: 0, wy: 0, st: 0, hx: 0, hy: 0, on: false, f: 1, k: 0 });
  const RC = Array.from({ length: 5 }, mkEnt), ME = mkEnt();
  function paintTile(x, y) { const g = mg, px = x * TS, py = y * TS, h = hash(x * 92821 + y * 68917 + 5), fr = (a, b, w, hh, col) => { g.fillStyle = col; g.fillRect(px + a, py + b, w, hh); };
    if (grid[y * CO + x]) { const cols = ['#3d3550', '#443a56', '#3a3a58', '#4a3e52'], col = cols[(h * 4) | 0]; fr(0, 0, 16, 16, col); fr(0, 0, 16, 1, 'rgba(255,255,255,.16)'); fr(0, 0, 1, 16, 'rgba(255,255,255,.07)');
      for (let r = 0; r < 4; r++) { fr(0, r * 4 + 3, 16, 1, 'rgba(0,0,0,.22)'); for (let k = (r & 1) * 4; k < 16; k += 8) fr(k, r * 4, 1, 3, 'rgba(0,0,0,.18)'); }
      if (!wall(x, y + 1)) { fr(0, 11, 16, 5, 'rgba(0,0,0,.42)'); if (h < .3) { fr(5, 3, 6, 6, '#f2c060'); fr(7.5, 3, 1, 6, '#7a5a2a'); fr(5, 5.5, 6, 1, '#7a5a2a'); } else if (h < .42) { fr(4, 4, 8, 12, '#2a1e24'); fr(5, 5, 6, 5, '#6a4a3a'); fr(10, 11, 1, 1, '#e8c070'); } else if (h < .5) { fr(3, 5, 10, 4, '#b83a3a'); fr(3, 9, 10, 1, '#7a2020'); } } }
    else { fr(0, 0, 16, 16, '#17151f'); for (let k = 0; k < 5; k++) { const a = hash(x * 31 + y * 17 + k * 7) * 13, b = hash(x * 13 + y * 41 + k * 11) * 13; fr(a | 0, b | 0, 3, 2, k & 1 ? '#201d2a' : '#1c1a25'); }
      if (wall(x, y - 1)) fr(0, 0, 16, 3, 'rgba(0,0,0,.35)'); if (h > .93) { fr(4, 9, 8, 3, '#1e2a44'); fr(6, 10, 3, 1, '#3a4a70'); }
      if (dots[y * CO + x] === 1) { g.fillStyle = '#efe6d0'; g.fillRect(px + 5, py + 7, 6, 2); g.fillRect(px + 4, py + 6, 2, 2); g.fillRect(px + 4, py + 8, 2, 2); g.fillRect(px + 10, py + 6, 2, 2); g.fillRect(px + 10, py + 8, 2, 2); } } }
  function racc(x, y, fl, stun, fr) { mx = Math.round(x); my = Math.round(y); mfl = fl; const b = stun ? '#6a7088' : '#8a8a94';
    mp(0, 5, 5, 3, b); mp(0, 5, 1, 3, '#2a2a30'); mp(2, 5, 1, 3, '#2a2a30'); mp(4, 4, 9, 6, b); mp(5, 9, 7, 1, '#b8b8c0'); mp(5 + (fr & 1), 10, 2, 2, '#4a4a54'); mp(10 - (fr & 1), 10, 2, 2, '#4a4a54');
    mp(11, 1, 7, 6, b); mp(11, 0, 2, 2, '#4a4a54'); mp(16, 0, 2, 2, '#4a4a54'); mp(12, 3, 6, 2, '#1c1c22'); mp(16, 5, 3, 2, '#d8d8e0'); mp(18, 5, 1, 1, '#16100c'); mp(14, 3, 1, 1, stun ? '#9ab0ff' : '#ffe070'); mp(16, 3, 1, 1, stun ? '#9ab0ff' : '#ffe070'); }
  const alley = { id: 'maze', name: 'Bone Alley', desc: 'Every bone, mind the raccoons', keys: [['ARROWS', 'run'], ['SPACE', 'bark']],
    init() { Object.assign(this, { lives: 3, score: 0, level: 1, ban: 0, ring: 0, dead: 0, clear: 0 }); if (!mazeC) { mazeC = off(CO * TS, RO * TS); mg = mazeC.getContext('2d');
        lightC = off(256, 128); const g = lightC.getContext('2d'), gr = g.createRadialGradient(128, 64, 8, 128, 64, 120); gr.addColorStop(0, 'rgba(6,6,16,0)'); gr.addColorStop(.3, 'rgba(6,6,16,.12)'); gr.addColorStop(1, 'rgba(6,6,16,.72)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); }
      this.build(); },
    build() { grid.fill(1); dots.fill(0); let n = 0; const cell = (x, y) => { grid[y * CO + x] = 0; }; cell(1, 1); stk[n++] = 1 + CO;
      while (n) { const cur = stk[n - 1], x = cur % CO, y = (cur / CO) | 0; let opt = 0, pick = -1; for (let d = 0; d < 4; d++) { const nx = x + DX[d] * 2, ny = y + DY[d] * 2; if (nx > 0 && ny > 0 && nx < CO - 1 && ny < RO - 1 && grid[ny * CO + nx] && Math.random() < 1 / ++opt) pick = d; }
        if (pick < 0) { n--; continue; } cell(x + DX[pick], y + DY[pick]); cell(x + DX[pick] * 2, y + DY[pick] * 2); stk[n++] = (y + DY[pick] * 2) * CO + x + DX[pick] * 2; }
      for (let y = 1; y < RO - 1; y += 2) for (let x = 1; x < CO - 1; x += 2) { let ex = 0; for (let d = 0; d < 4; d++) if (!wall(x + DX[d], y + DY[d])) ex++;/* no dead ends: the alleys loop */
        for (let tries = 0; ex < 2 && tries < 12; tries++) { const d = RI(4), nx = x + DX[d] * 2, ny = y + DY[d] * 2; if (nx > 0 && ny > 0 && nx < CO - 1 && ny < RO - 1 && wall(x + DX[d], y + DY[d])) { cell(x + DX[d], y + DY[d]); ex++; } } }
      for (let k = 0; k < 10; k++) { const x = 2 + RI(CO - 4), y = 1 + RI(RO - 2); if ((x & 1) !== (y & 1) && wall(x, y) && ((x & 1) === 0 ? !wall(x - 1, y) && !wall(x + 1, y) : !wall(x, y - 1) && !wall(x, y + 1))) cell(x, y); }
      this.left = 0; for (let i = 0; i < CO * RO; i++) if (!grid[i]) { const x = i % CO, y = (i / CO) | 0; if (Math.abs(x - 11) + Math.abs(y - 5) > 1) { dots[i] = 1; this.left++; } }
      for (const [x, y] of [[5, 1], [17, 9], [5, 9], [17, 1]]) { if (dots[y * CO + x] === 1) this.left--; dots[y * CO + x] = 2; }
      for (let y = 0; y < RO; y++) for (let x = 0; x < CO; x++) paintTile(x, y);
      this.barks = 2; this.place(); this.ban = 2.6; },
    place() { const put = (e, x, y) => { e.x = e.tx = x; e.y = e.ty = y; e.dx = e.dy = 0; e.wx = e.wy = 0; e.st = 0; e.hx = x; e.hy = y; }; put(ME, 11, 5); ME.f = 1;
      const C4 = [[1, 1], [21, 9], [21, 1], [1, 9], [11, 1]], n = Math.min(5, 1 + this.level); RC.forEach((r, i) => { r.on = i < n; r.k = i; if (r.on) put(r, C4[i][0], C4[i][1]); }); this.ready = 1.2; },
    press(k) { if (k === 'Space' && this.barks > 0 && this.ring <= 0 && this.dead <= 0) { this.barks--; this.ring = .5; SFX.bark(); let n = 0; for (const r of RC) if (r.on && Math.hypot(r.x - ME.x, r.y - ME.y) < 3.8) { r.st = 3.2; n++; } if (n) SFX.stun(); } },
    go(e, sp, dt, ai) { let rem = sp * dt, guard = 0;
      while (rem > 0 && guard++ < 6) { if (!e.dx && !e.dy) { ai(e); if (!e.dx && !e.dy) return; }
        const nx = e.tx + e.dx, ny = e.ty + e.dy, d = Math.abs(nx - e.x) + Math.abs(ny - e.y);
        if (rem >= d) { e.x = e.tx = nx; e.y = e.ty = ny; rem -= d; if (e === ME) this.eat(); ai(e); } else { e.x += e.dx * rem; e.y += e.dy * rem; rem = 0; } } },
    eat() { const i = ME.ty * CO + ME.tx, d = dots[i]; if (!d) return; dots[i] = 0; const px = OX + ME.tx * TS + 8, py = OY + ME.ty * TS + 8;
      if (d === 1) { this.score += 10; this.left--; paintTile(ME.tx, ME.ty); SFX.bone(); spark(px, py, R(-20, 20), -40, '#efe6d0', .3, 120, 2); if (this.left <= 0) { this.clear = 2.2; this.score += 250; SFX.level(); float(LW / 2, 60, '+250'); } }
      else { this.score += 50; this.barks = Math.min(3, this.barks + 1); SFX.gold(); burst(px, py, '#d8f060', 12, 70); float(px, py - 8, 'BARK +1', '#d8f060'); } },
    aiMe(e) { const wx = e.wx, wy = e.wy; if ((wx || wy) && !wall(e.tx + wx, e.ty + wy)) { e.dx = wx; e.dy = wy; } else if (wall(e.tx + e.dx, e.ty + e.dy)) e.dx = e.dy = 0; },
    aiRc(e) { const self = alley; let tx = ME.x, ty = ME.y; if (e.k === 1) { tx += ME.dx * 3; ty += ME.dy * 3; } const rnd = Math.random() < (e.k === 2 ? .45 : .14); let best = -1, bv = 1e9, n = 0;
      for (let d = 0; d < 4; d++) { if (wall(e.tx + DX[d], e.ty + DY[d]) || (DX[d] === -e.dx && DY[d] === -e.dy && (e.dx || e.dy))) continue; n++; const v = rnd ? Math.random() : Math.hypot(e.tx + DX[d] - tx, e.ty + DY[d] - ty) + Math.random() * .3 + (self.level < 2 ? Math.random() * 2 : 0); if (v < bv) { bv = v; best = d; } }
      if (best < 0) { e.dx = -e.dx; e.dy = -e.dy; if (!e.dx && !e.dy) for (let d = 0; d < 4; d++) if (!wall(e.tx + DX[d], e.ty + DY[d])) { e.dx = DX[d]; e.dy = DY[d]; break; } } else { e.dx = DX[best]; e.dy = DY[best]; } },
    step(dt) { this.ban -= dt; this.ring = Math.max(0, this.ring - dt);
      if (this.clear > 0) { if ((this.clear -= dt) <= 0) { this.level++; this.build(); } return; }
      if (this.dead > 0) { if ((this.dead -= dt) <= 0) { if (this.lives <= 0) return end(); this.place(); } return; }
      if (this.ready > 0) { this.ready -= dt; return; }
      const wx = hx(), wy = wx ? 0 : hy(); if (wx || wy) { ME.wx = wx; ME.wy = wy; if (wx) ME.f = wx; if ((ME.dx || ME.dy) && wx === -ME.dx && wy === -ME.dy) { ME.tx += ME.dx; ME.ty += ME.dy; ME.dx = wx; ME.dy = wy; } } else { ME.wx = ME.wy = 0; if (Math.abs(ME.x - ME.tx) + Math.abs(ME.y - ME.ty) < .02) ME.dx = ME.dy = 0; }
      this.go(ME, 6.2, dt, this.aiMe); if (this.clear > 0) return;
      const rs = Math.min(5.5, 3.5 + this.level * .3);
      for (const r of RC) { if (!r.on) continue; if (r.st > 0) r.st -= dt; else this.go(r, rs * (r.k === 2 ? .9 : 1), dt, this.aiRc); if (r.dx) r.f = r.dx;
        if (Math.abs(r.x - ME.x) + Math.abs(r.y - ME.y) < .62) { const px = OX + r.x * TS + 8, py = OY + r.y * TS + 8;
          if (r.st > 0) { this.score += 200; float(px, py - 8, '+200'); burst(px, py, '#9ab0ff', 14, 90); SFX.gold(); shake = .15; r.x = r.tx = r.hx; r.y = r.ty = r.hy; r.dx = r.dy = 0; r.st = 1.5; }
          else { this.lives--; this.dead = 1.3; shake = .4; SFX.hit(); burst(px, py, '#f1f0ec', 16, 110); if (this.lives <= 0) SFX.over(); return; } } } },
    draw() { rect(0, 0, LW, LH, '#0c0b14'); c.drawImage(mazeC, OX, OY);
      for (let i = 0; i < CO * RO; i++) if (dots[i] === 2) { const x = OX + (i % CO) * TS + 8, y = OY + ((i / CO) | 0) * TS + 8, r = 3.4 + Math.sin(t * 5) * .6; glow(x, y, r + 8, .5); disc(x, y, r, '#c8e04a'); rect(x - 1.5, y - 2, 1.5, 1, '#f4ffc0'); }
      const px = OX + ME.x * TS + 8, py = OY + ME.y * TS + 8;
      c.save(); c.beginPath(); c.rect(OX, OY, CO * TS, RO * TS); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(lightC, px - 300, py - 150, 600, 300); c.fillStyle = 'rgba(6,6,16,.72)'; c.fillRect(OX, OY, px - 300 - OX, RO * TS); c.fillRect(px + 300, OY, LW, RO * TS); c.imageSmoothingEnabled = false; c.restore();
      if (this.ring > 0) { const k = 1 - this.ring / .5; c.strokeStyle = `rgba(255,210,122,${1 - k})`; c.lineWidth = 2; c.beginPath(); c.arc(px, py, k * 3.8 * TS, 0, 6.2832); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(px, py, k * 2.6 * TS, 0, 6.2832); c.stroke(); }
      for (const r of RC) { if (!r.on) continue; const x = OX + r.x * TS + 8, y = OY + r.y * TS + 8; c.save(); c.translate(x, y); c.scale(.85, .85); racc(-10, -7, r.f < 0, r.st > 0, (t * 8) | 0); c.restore(); if (r.st > 0 && (r.st > .8 || blink(10))) for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.09; rect(x + Math.cos(a) * 7 - .5, y - 9 + Math.sin(a) * 2, 1.5, 1.5, '#ffe070'); } }
      if (!(this.dead > 0 && blink(14))) { c.save(); c.translate(px, py); c.scale(.85, .85); miko(-11, -9, (ME.dx || ME.dy) ? (t * 12) | 0 : 0, ME.f < 0, 0); c.restore(); }
      drawParts(); hud(this.score, 'ALLEY ' + this.level, this.lives, hs.maze);
      txt('BARK', 150, 24.5, 6, MUTED, 2, 600, 1); for (let i = 0; i < 3; i++) disc(158 + i * 9, 22.5, 2.6, i < this.barks ? '#c8e04a' : 'rgba(241,240,236,.16)'); txt(this.left + ' BONES', 234, 24.5, 6, MUTED, 2, 600, 1);
      if (this.clear > 0) banner('Alley clear', 1.3); else banner('Alley ' + this.level, this.ban, this.level > 1 ? 'MORE RACCOONS' : ''); },
    cover() { rect(0, 0, 96, 56, '#17151f'); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) if ((x + y * 2) % 3 === 0 || y === 0) { rect(x * 16, y * 14, 16, 14, '#3d3550'); rect(x * 16, y * 14, 16, 1, '#5a4d6e'); rect(x * 16, y * 14 + 10, 16, 4, '#2a2238'); } else bone(x * 16 + 8, y * 14 + 7);
      rect(21, 3, 6, 6, '#f2c060'); miko(34, 24, 0, false, 0); racc(66, 32, true, false, 0); disc(88, 49, 4, '#c8e04a'); },
  };

  // ================================================================ 3. DEEP QUAY
  const SURF = 58, FT = [{ w: 12, h: 6, pts: 10, sp: 34, a: '#b8c84a', b: '#e8e08a', d0: 84, d1: 210 }, { w: 17, h: 8, pts: 25, sp: 26, a: '#4a8a6a', b: '#a8d8b0', d0: 180, d1: 330 },
    { w: 30, h: 8, pts: 60, sp: 15, a: '#6a7088', b: '#c0c4d0', d0: 310, d1: 9999 }, { w: 14, h: 8, pts: 150, sp: 46, a: '#f0a830', b: '#fff0a0', d0: 260, d1: 9999 }];
  const FS = Array.from({ length: 16 }, () => ({ on: false, k: 0, x: 0, y: 0, vx: 0, ph: 0 })), JK = Array.from({ length: 8 }, () => ({ on: false, k: 0, x: 0, y: 0, vx: 0, ph: 0 })), BB = Array.from({ length: 22 }, (_, i) => ({ x: hash(i * 3) * LW, y: hash(i * 7) * 500, v: 10 + hash(i) * 18, s: 1 + (i % 3) * .5 }));
  let waterC = null;
  function fishSpr(x, y, k, dir, wig) { const f = FT[k], w = f.w, h = f.h; mx = Math.round(x - w / 2); my = Math.round(y - h / 2); mfl = dir < 0; const o = mfl ? 22 - w : 0;/* (mp flips in a 22 box: shift so it flips in its own width) */ mx -= o;
    const q = (dx, dy, ww, hh, col) => mp(dx, dy, ww, hh, col); q(3, 0, w - 6, h, f.a); q(2, 1, w - 3, h - 2, f.a); q(4, h - 3, w - 8, 2, f.b); q(0, wig ? 0 : 1, 2, h - (wig ? 0 : 2), f.a); q(w - 4, 2, 1, 1, '#0c0c14'); q(w - 1, 2, 1, h - 4, f.a);
    if (k === 2) { for (let i = 6; i < w - 6; i += 4) q(i, 0, 2, 1, f.b); q(w - 1, h - 3, 2, 1, f.b); } if (k === 1) q(6, -1, 5, 1, f.a); if (k === 3) { q(5, 2, 2, 2, '#fff8d0'); } }
  const quay = { id: 'fish', name: 'Deep Quay', desc: 'Fishing off the Clock Tower pier', keys: [['ARROWS', 'steer'], ['UP', 'reel']],
    init() { Object.assign(this, { lives: 3, score: 0, level: 1, D: 430, hxp: 190, hyp: SURF + 20, cam: 0, carry: -1, time: 60, got: 0, quota: 60, ban: 2.6, inv: 0, tick: 0, pkx: -80, pky: 240, pkv: 0, happy: 0 });
      if (!waterC) { waterC = off(2, 256); const g = waterC.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#1c4a7a'); gr.addColorStop(.25, '#14365e'); gr.addColorStop(.6, '#0b1e3c'); gr.addColorStop(1, '#050a18'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); }
      for (const f of FS) f.on = false; for (const j of JK) j.on = false; this.stock(); },
    stock() { const want = [5, 4, 2 + Math.min(2, this.level - 1), Math.random() < .5 ? 1 : 0], have = [0, 0, 0, 0]; for (const f of FS) if (f.on) have[f.k]++;
      for (let k = 0; k < 4; k++) for (let n = have[k]; n < want[k]; n++) for (const f of FS) if (!f.on) { const T = FT[k], d = Math.random() < .5 ? 1 : -1; f.on = true; f.k = k; f.y = R(T.d0, Math.min(T.d1, this.D - 26)); f.x = this.fresh ? (d > 0 ? -30 : LW + 30) : R(10, LW - 10); f.vx = d * T.sp * R(.8, 1.25) * (1 + this.level * .06); f.ph = R(0, 6); break; }
      let nj = 0; for (const j of JK) if (j.on) nj++; const wj = Math.min(8, 2 + this.level);
      for (; nj < wj; nj++) for (const j of JK) if (!j.on) { j.on = true; j.k = RI(3); j.x = R(30, LW - 30); j.y = R(120, this.D - 40); j.vx = R(-9, 9); j.ph = R(0, 6); if (Math.abs(j.x - this.hxp) < 40 && Math.abs(j.y - this.hyp) < 60) j.x = (j.x + 150) % LW; break; }
      this.fresh = true; },
    lose(msg) { this.lives--; this.inv = 1.5; shake = .35; SFX.snap(); burst(this.hxp, this.hyp, '#f1f0ec', 12, 90, 40); float(this.hxp, this.hyp - 10, msg, '#e8455a'); if (this.carry >= 0) { FS[this.carry].on = true; this.carry = -1; } this.hyp = SURF + 16; if (this.lives <= 0) end(); },
    step(dt) { this.ban -= dt; this.inv = Math.max(0, this.inv - dt); this.happy = Math.max(0, this.happy - dt); const c0 = this.carry >= 0 ? FT[FS[this.carry].k] : null, vy = hy();
      this.hxp = clamp(this.hxp + hx() * 95 * dt, 20, LW - 14); this.hyp = clamp(this.hyp + (vy > 0 ? 100 : vy < 0 ? -(c0 ? 170 - c0.w * 3 : 120) : c0 ? -6 : 0) * dt, SURF + 4, this.D - 12);
      if (vy < 0 && (this.tick -= dt) < 0) { this.tick = .07; SFX.reel(); }
      this.cam = lerp(this.cam, clamp(this.hyp - 112, 0, this.D - LH), Math.min(1, dt * 5));
      if ((this.time -= dt) <= 0) { this.time = 30; this.lose('TIME'); if (this.lives <= 0) return; }
      for (let i = 0; i < FS.length; i++) { const f = FS[i]; if (!f.on) continue; const T = FT[f.k];
        if (i === this.carry) { f.x = this.hxp; f.y = this.hyp + 5; continue; }
        f.x += f.vx * dt; f.ph += dt * 3; if ((f.vx > 0 && f.x > LW + 34) || (f.vx < 0 && f.x < -34)) f.vx = -f.vx;
        if (this.carry < 0 && this.inv <= 0 && Math.abs(f.x - this.hxp) < T.w * .5 + 4 && Math.abs(f.y + Math.sin(f.ph) * 2 - this.hyp) < T.h * .5 + 5) { this.carry = i; SFX.bone(); burst(f.x, f.y, T.b, 8, 50, 20); shake = .08; } }
      if (this.carry >= 0 && this.hyp <= SURF + 5) { const f = FS[this.carry], T = FT[f.k]; f.on = false; this.carry = -1; this.score += T.pts; this.got += T.pts; this.happy = 1; (T.pts >= 60 ? SFX.gold : SFX.heart)(); SFX.plop(); float(this.hxp, SURF - 8, '+' + T.pts); for (let i = 0; i < 12; i++) spark(this.hxp + R(-6, 6), SURF, R(-40, 40), R(-90, -30), '#bfe0ff', .5, 220, 2); this.stock();
        if (this.got >= this.quota) { this.level++; this.got = 0; this.quota = 60 + (this.level - 1) * 30; this.time = 60; this.D = Math.min(700, this.D + 60); this.ban = 2.6; SFX.level(); this.stock(); } }
      for (const j of JK) { if (!j.on) continue; j.x += j.vx * dt; j.ph += dt; if (j.x < 16 || j.x > LW - 16) j.vx = -j.vx; if (this.inv <= 0 && Math.abs(j.x - this.hxp) < 8 && Math.abs(j.y + Math.sin(j.ph) * 3 - this.hyp) < 8) { this.lose('SNAGGED'); if (this.lives <= 0) return; } }
      if (this.level > 1) { if (!this.pkv) { this.pkv = (70 + this.level * 8) * (Math.random() < .5 ? 1 : -1); this.pkx = this.pkv > 0 ? -60 : LW + 60; this.pky = R(150, this.D - 60); } this.pkx += this.pkv * dt; if (this.pkx < -200 || this.pkx > LW + 200) this.pkv = 0;
        if (this.carry >= 0 && this.inv <= 0 && Math.abs(this.pkx - this.hxp) < 20 && Math.abs(this.pky - this.hyp - 5) < 9) { const f = FS[this.carry]; f.on = false; this.carry = -1; this.inv = .8; SFX.hit(); shake = .25; float(this.hxp, this.hyp - 10, 'STOLEN', '#e8455a'); burst(this.hxp, this.hyp + 5, '#bfe0ff', 10, 70, 20); this.stock(); } }
      for (const b of BB) { b.y -= b.v * dt; if (b.y < SURF) { b.y = this.D; b.x = R(0, LW); } } },
    draw() { const cam = this.cam, D = this.D;
      if (cam < SURF + 4) { const g = skyG[9] || (skyG[9] = (() => { const g2 = c.createLinearGradient(0, 0, 0, SURF); g2.addColorStop(0, '#070a1c'); g2.addColorStop(1, '#22306a'); return g2; })()); c.save(); c.translate(0, -cam); c.fillStyle = g; c.fillRect(0, 0, LW, SURF);
        for (const s of STARS) if (s[1] < 50 && ((t * 2 + s[2]) | 0) % 5) rect(s[0], s[1] * .5, 1, 1, '#e8e6f4'); disc(330, 16, 7, '#f4f0dc');
        rect(258, 14, 12, 44, '#18224c'); rect(256, 11, 16, 4, '#22306a'); rect(261, 3, 6, 8, '#18224c'); disc(264, 24, 3.4, '#f4e6b0'); for (let i = 0; i < 9; i++) rect(200 + i * 22, 50 - (i % 3) * 4, 14, 8 + (i % 3) * 4, '#111a3e');
        rect(0, 44, 132, 5, '#6a4a2e'); rect(0, 44, 132, 1, '#8a6842'); for (let x = 6; x < 132; x += 30) rect(x, 49, 4, 30, '#4a321e'); for (let i = 0; i < 6; i++) { rect(8 + i * 24, 30, 1, 14, '#2a2a3a'); glow(8.5 + i * 24, 29.5, 9, .6); rect(7 + i * 24, 28, 3, 3, '#ffe2a0'); }
        miko(92, 28 - (this.happy > 0 && blink(10) ? 2 : 0), 0, false, this.happy > 0 ? 1 : 0); c.strokeStyle = '#c8a070'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(110, 36); c.lineTo(150, 18); c.stroke(); c.restore(); }
      c.imageSmoothingEnabled = true; const w0 = Math.max(SURF, cam), w1 = cam + LH; c.drawImage(waterC, 0, (w0 - SURF) / (D - SURF) * 256, 2, Math.max(1, (w1 - w0) / (D - SURF) * 256), 0, w0 - cam, LW, w1 - w0); c.imageSmoothingEnabled = false;
      c.save(); c.translate(0, -cam);
      if (cam < 240) { c.fillStyle = skyG[8] || (skyG[8] = (() => { const g2 = c.createLinearGradient(0, SURF, 0, SURF + 230); g2.addColorStop(0, 'rgba(190,225,255,.13)'); g2.addColorStop(1, 'rgba(190,225,255,0)'); return g2; })()); for (let i = 0; i < 5; i++) { const x = 40 + i * 78 + Math.sin(t * .5 + i) * 14; c.beginPath(); c.moveTo(x, SURF); c.lineTo(x + 22, SURF); c.lineTo(x + 70, SURF + 230); c.lineTo(x + 10, SURF + 230); c.fill(); } }
      if (w1 > D - 80) { rect(0, D - 10, LW, 40, '#1c1c2c'); for (let i = 0; i < 14; i++) { const x = hash(i * 5 + 1) * LW, h = 16 + hash(i * 3) * 34; for (let s = 0; s < h; s += 4) rect(x + Math.sin(t * 1.5 + i + s * .12) * (s * .09), D - 10 - s - 4, 2, 4, i & 1 ? '#2a6a4a' : '#1e5640'); } for (let i = 0; i < 8; i++) { const x = hash(i * 11) * LW; rect(x, D - 14, 12 + hash(i) * 12, 6, '#2a2a3e'); rect(x + 2, D - 16, 8, 2, '#34344a'); }
        rect(290, D - 24, 22, 14, '#5a3e22'); rect(290, D - 24, 22, 3, '#8a6238'); rect(299, D - 19, 4, 4, GOLD); if (blink(2)) rect(304, D - 28, 1, 3, '#fff2c0'); c.strokeStyle = '#3a3a4e'; c.lineWidth = 1.5; c.beginPath(); c.arc(70, D - 18, 8, 0, 6.2832); c.arc(92, D - 18, 8, 0, 6.2832); c.moveTo(70, D - 18); c.lineTo(80, D - 28); c.lineTo(92, D - 18); c.stroke(); }
      for (const b of BB) if (b.y > cam - 4 && b.y < w1 + 4) { c.globalAlpha = .35; rect(b.x + Math.sin(t * 2 + b.v) * 2, b.y, b.s, b.s, '#bfe0ff'); } c.globalAlpha = 1;
      for (const j of JK) { if (!j.on) continue; const y = j.y + Math.sin(j.ph) * 3, x = Math.round(j.x); if (y < cam - 12 || y > w1 + 12) continue;
        if (j.k === 0) { rect(x - 3, y - 6, 5, 9, '#5a4030'); rect(x - 3, y + 3, 9, 3, '#5a4030'); rect(x - 3, y - 6, 5, 1, '#7a5a44'); rect(x - 3, y + 5, 9, 1, '#2a1e16'); } else if (j.k === 1) { disc(x, y, 6.5, '#22222a'); disc(x, y, 3, '#0b1e3c'); c.strokeStyle = '#3a3a46'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 5, 0, 6.2832); c.stroke(); } else { rect(x - 3, y - 5, 6, 10, '#9aa0aa'); rect(x - 3, y - 2, 6, 4, '#b83a3a'); rect(x - 3, y - 5, 6, 1, '#d0d4dc'); } }
      for (let i = 0; i < FS.length; i++) { const f = FS[i]; if (!f.on) continue; const y = i === this.carry ? f.y : f.y + Math.sin(f.ph) * 2; if (y < cam - 14 || y > w1 + 14) continue; fishSpr(f.x, y, f.k, i === this.carry ? (blink(12) ? 1 : -1) : f.vx, ((f.ph * 2) | 0) & 1); }
      if (this.level > 1 && this.pkv) { const d = this.pkv > 0 ? 1 : -1, x = Math.round(this.pkx), y = this.pky; for (let s = 0; s < 34; s += 2) rect(x - d * s - 1, y - 3 + Math.sin(t * 9 + s * .3) * (s * .04), 2, s < 26 ? 6 : 3, s % 8 < 4 ? '#3a6a4a' : '#4a7a54'); rect(x + d * 1 - 1, y - 2, 6 * d, 4, '#4a7a54'); rect(x + d * 4, y - 2, 1, 1, '#ffe070'); rect(x + d * 5, y + 1, 2 * d, 1, '#f1f0ec'); }
      if (!(this.inv > 0 && blink(16))) { c.strokeStyle = 'rgba(241,240,236,.7)'; c.lineWidth = .7; c.beginPath(); c.moveTo(150, 18); c.quadraticCurveTo((150 + this.hxp) / 2, SURF, this.hxp, this.hyp - 4); c.stroke(); glow(this.hxp, this.hyp - 3, 9, .35, 1); rect(this.hxp - 1.5, this.hyp - 8, 3, 2, '#f1f0ec'); rect(this.hxp - 1.5, this.hyp - 6, 3, 2, '#e8455a'); rect(this.hxp - .5, this.hyp - 4, 1, 5, '#e4e8f0'); rect(this.hxp - 2.5, this.hyp, 2, 1, '#e4e8f0'); rect(this.hxp - 2.5, this.hyp - 2, 1, 2, '#e4e8f0'); }
      for (let x = 0; x < LW; x += 8) rect(x, SURF + Math.sin(t * 2 + x * .09) * 1.2, 8, 1.2, 'rgba(190,225,255,.55)'); c.globalAlpha = .18; for (let i = 0; i < 6; i++) rect(322 + Math.sin(t + i) * 4, SURF + 3 + i * 3, 16 - i * 2, 1, '#f4f0dc'); c.globalAlpha = 1;
      drawParts(); c.restore();
      hud(this.score, 'DEPTH ' + (((this.hyp - SURF) / 9) | 0) + ' M', this.lives, hs.fish);
      rect(8, LH - 9, 90, 3, 'rgba(241,240,236,.16)'); rect(8, LH - 9, 90 * clamp(this.got / this.quota, 0, 1), 3, GOLD); txt('CATCH ' + this.got + ' / ' + this.quota, 8, LH - 13, 6, MUTED, 0, 600, 1);
      rect(LW - 98, LH - 9, 90, 3, 'rgba(241,240,236,.16)'); rect(LW - 98, LH - 9, 90 * clamp(this.time / 60, 0, 1), 3, this.time < 10 && blink(6) ? '#e8455a' : '#9ad0ff'); txt('TIME ' + Math.ceil(this.time), LW - 8, LH - 13, 6, MUTED, 2, 600, 1);
      banner(this.level > 1 ? 'Deeper water' : 'Clock Tower pier', this.ban, this.level > 1 ? 'A PIKE ABOUT' : ''); },
    cover() { const g = c.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, '#22306a'); g.addColorStop(.3, '#1c4a7a'); g.addColorStop(1, '#07122a'); c.fillStyle = g; c.fillRect(0, 0, 96, 56); rect(0, 15, 96, 1, 'rgba(190,225,255,.6)'); rect(0, 0, 96, 15, '#0c1230'); disc(80, 6, 3, '#f4f0dc'); rect(0, 11, 30, 3, '#6a4a2e');
      c.strokeStyle = 'rgba(241,240,236,.7)'; c.lineWidth = .7; c.beginPath(); c.moveTo(28, 8); c.lineTo(52, 40); c.stroke(); fishSpr(52, 43, 3, 1, 0); fishSpr(22, 30, 0, 1, 0); fishSpr(76, 26, 1, -1, 0); fishSpr(30, 48, 2, 1, 1); rect(70, 46, 5, 8, '#5a4030'); },
  };

  // ---------------------------------------------------------------- the catalogue: the 3D games (js/tv: their code loads the first time one is opened, the Mini among
  // them), the three above, the classics. host: what the console can reach outside itself (home.js: the TV's channels; the harness: no town)
  run.studio = 'moonbark'; alley.studio = 'miko8'; quay.studio = 'mikomori'; for (const e of [run, alley, quay]) { e.look = 'flat2d'; const f = e.cover; e.cover = function () { if (!paintCover(c, e.id)) f.call(this); }; }/* (their painted covers: tv/covers.js) */
  const synth = createSynth(audio, cfg); REC = synth; synth.preload(['shared/ui_move', 'shared/ui_ok', 'shared/ui_back', 'shared/best', 'vibes', 'shared/wood', 'shared/kalimba_b4', 'shared/cajon', 'shared/glock_g6', 'shared/gold', 'shared/punch', 'shared/bark', 'shared/flex', 'shared/plop', 'shared/reel', 'shared/snap', 'shared/chime_e5', 'shared/key', 'free/swoosh', 'mbox']);
  const KIT = { c, LW, LH, R, RI, clamp, lerp, hash, rect, disc, txt, serif, caps, glow, SFX, tone, hiss, spark, burst, drawParts, float, H, hx, hy, blink, miko, bone, heart, off, hud, banner, hs, cfg,
    GOLD, CREAM, MUTED, FAINT, INK, sfx: synth, get t() { return t; }, get shake() { return shake; }, set shake(v) { shake = v; }, end: () => end(), get dt() { return lastDt; }, get hd() { return SC > 2.6; }, get SC() { return SC; } };
  const LIST = [...catalog(KIT, 'ps1'), run, alley, quay, ...catalog(KIT, 'classic')].filter(e => !(e.town && host.noTown)), BYID = {}; for (const e of LIST) BYID[e.id] = e;
  const best = e => hs[e.id] || 0;
  const SET = [{ id: 'snd', name: 'Sounds', desc: 'Game sounds' }, { id: 'intro', name: 'Intros', desc: 'Studio intros' }, { id: 'shake', name: 'Shake', desc: 'Screen shake' }, { id: 'dither', name: 'Grain', desc: 'Retro games' }, { id: 'theme', name: 'Theme', desc: 'Colours' }];
  for (const s of SET) { s.set = true; if (cfg[s.id] === undefined) cfg[s.id] = 1; }
  // the themes (My Dogbox): the wallpaper and the tiles' green turned to another hue, cached with them (cfg.theme 1..4)
  const THEMES = [null, { n: 'Biscuit', hue: '#d9822b' }, { n: 'Ocean', hue: '#1f86d8' }, { n: 'Berry', hue: '#d02a7c' }, { n: 'Night', hue: '#3156b8', dim: 'rgba(14,18,40,.62)' }];
  const thm = () => THEMES[cfg.theme] || THEMES[1];
  function tintTheme(g, x, y, w, h) { const T = thm(); if (!T.hue) return; g.save(); g.globalCompositeOperation = 'hue'; g.fillStyle = T.hue; g.fillRect(x, y, w, h);
    if (T.dim) { g.globalCompositeOperation = 'multiply'; g.fillStyle = T.dim; g.fillRect(x, y, w, h); } g.restore(); }
  function load(e) { if (e.init || e.loading || !e.mod) return; e.loading = e.mod().then(m => { Object.defineProperties(e, Object.getOwnPropertyDescriptors(m[e.make](KIT))); redraw = true; })/* (getters stay getters) */.catch(err => { e.loading = null; console.warn('dogbox: ' + e.id, err); }); }
  // what's new: a game the console hasn't seen before (the very first run sees them all), a new best
  const NQ = []; let note = null; { const ids = LIST.map(e => e.id); if (!Array.isArray(hs.seen)) { hs.seen = ids; } else { for (const id of ids) if (!hs.seen.includes(id)) { NQ.push({ k: 'New game', e: BYID[id] }); hs.seen.push(id); } } if (NQ.length) saveHs(); }

  // ---------------------------------------------------------------- the console itself: standby, boot, home, a game (its studio, its title, play)
  let state = 'standby', bootT = 0, homeT = 0, cur = null, mode = 'title', overT = 0, newHi = false, ext = null, redraw = true, focusedNow = false, frame = 0, titleT = 0, introT = 0;
  // the home is the old blades dashboard: sections stacked on the left (up, down), each one a row of tiles going back to the right (left, right).
  // Welcome: the last played (topped up from the list); Games: the 3D ones; Arcade: the flat ones; Media: the set's other channels; My Dogbox: the settings.
  // A game catalog.js adds lands in Games or Arcade by its look.
  const tcase = s => s.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase());
  const MEDIA = host.channels ? host.channels().map(ch => { const n = tcase(ch.name), p = n.split(' · '); return { id: 'ch' + ch.i, ch: ch.i, name: n, top: p[0], sub: p[1] || '', desc: 'Channel ' + (ch.i + 1), media: true, thumb: ch.src ? 'assets/tv/thumbs_media/' + ch.src.split('/').pop().replace(/\.\w+$/, '.jpg') : '' }; }) : [];/* (a channel's still: the owner's own, personal use, never shipped; without it the icon tile) */
  const WEL = [], GAMES = LIST.filter(e => e.look !== 'flat2d'), ARC = LIST.filter(e => e.look === 'flat2d');
  // the user tile (Welcome's second): Miko's picture, name and gamerscore, her avatar standing in it; Enter opens her profile
  const USER = { id: 'user', user: true, name: 'Miko' };
  // her friends from the town (the flat's two, the Makko Snacks dogs), as the old list had them: online, playing something, away
  const FRIENDS = [['Emily', 'Online', 'Sheets', 'Dinner at seven', '#e9b994', 1], ['Mark', 'Online', 'Beats', 'New beat soon', '#9c6a48', 1], ['Biscuit', 'Online', 'Playing Makko Snacks', 'Snack race later?', '#e8c48e'],
    ['Kumo', 'Online', 'Playing The Deep End', 'Found the exit yet?', '#e2843a'], ['Gaston', 'Away', 'Napping', 'Zzz', '#e8913a'], ['Rosie', 'Offline', 'Last seen 3 hours ago', 'Back later', '#fbe0ea']]
    .map(([name, st, doing, say, col, hum]) => ({ id: 'f_' + name.toLowerCase(), friend: true, name, st, doing, say, col, hum: !!hum }));
  // the Marketplace: a few silly avatar items, free, that unlock in the avatar editor
  const MARKET = [['Banana suit', 'banana'], ['Monkey suit', 'monkey'], ['Party hat', 'party'], ['Star glasses', 'stars'], ['Rain boots', 'boots'], ['Hot dog suit', 'hotdog']]/* (the editor's own item ids) */
    .map(([name, av]) => ({ id: 'm_' + av, mk: true, name, av }));
  hs.owned = Array.isArray(hs.owned) ? hs.owned : []; const owned = e => hs.owned.includes(e.av);
  // the 3D avatar (js/tv/avatar3d.js, its own module): it stands in the user tile, its editor opens from it, its snapshot can be the profile picture
  let AV = null, avLive = false; const avFree = () => { if (AV && avLive && AV.freeOk) { avLive = false; try { AV.free(); } catch (err) { /* gone already */ } } };/* (2026-12-12: its free() loses the context for good, the canvas stays blank after: only when it says it can come back) */
  import('./tv/avatar3d.js').then(m => { try { AV = m.createAvatar({ w: 192, h: 240, locked: MARKET.filter(e => !owned(e)).map(e => e.av),
    onPic() { if (AV && AV.editing) { cfg.pic = 2; saveHs(); } userV++; redraw = true; }, onClose() { ov = null; userV++; redraw = true; } }); userV++; redraw = true; } catch (err) { console.warn('dogbox: avatar', err); } }).catch(() => { /* not in this copy: the drawn Miko */ });
  const SECT = [['Welcome', WEL], ['Games', GAMES], ['Arcade', ARC], ['Media', MEDIA], ['Friends', FRIENDS], ['Marketplace', MARKET], ['My Dogbox', SET]].filter(s => s[1] === WEL || s[1].length).map(([name, L]) => ({ name, L }));
  function welcome() { WEL.length = 0; for (const id of hs.recent) if (BYID[id] && WEL.length < 5) WEL.push(BYID[id]); for (const e of LIST) { if (WEL.length >= 4) break; if (!WEL.includes(e)) WEL.push(e); } WEL.splice(1, 0, USER); }
  // achievements: each game's first play and first best, getting out of The Deep End, a few for the console itself; the gamerscore adds them up
  const ACH = [], AB = {}, addA = (id, name, desc, g, e) => { const a = { id, name, desc, g, e }; ACH.push(a); AB[id] = a; };
  for (const e of LIST) { addA(e.id + '.play', 'First play', 'Play ' + e.name, 5, e); if (!e.noScore) addA(e.id + '.best', 'On the board', 'Set a best in ' + e.name, 10, e); }
  if (BYID.pool) addA('pool.out', 'Out of the deep end', 'Find the way out of The Deep End', 50, BYID.pool);
  addA('five', 'Regular', 'Play five games', 20); addA('friend', 'Good friend', 'Say hi to a friend', 5); addA('shop', 'Window shopper', 'Get an item', 5); addA('theme', 'New look', 'Change the theme', 5); addA('guide', 'Guide dog', 'Open the guide', 5);
  hs.ach = hs.ach && typeof hs.ach === 'object' ? hs.ach : {};
  for (const e of LIST) { if (hs.recent.includes(e.id) || best(e) > 0) hs.ach[e.id + '.play'] = hs.ach[e.id + '.play'] || 1; if (AB[e.id + '.best'] && best(e) > 0) hs.ach[e.id + '.best'] = hs.ach[e.id + '.best'] || 1; }/* (earned before they existed: given quietly) */
  let GS = 0, userV = 0; const gscore = () => { let n = 0; for (const a of ACH) if (hs.ach[a.id]) n += a.g; if (n !== GS) { GS = n; userV++; } };
  const TQ = []; let toast = null;
  function unlock(id) { const a = AB[id]; if (!a || hs.ach[a.id]) return; hs.ach[a.id] = Date.now(); TQ.push(a);
    if (id.endsWith('.play') && LIST.filter(e => hs.ach[e.id + '.play']).length >= 5 && !hs.ach.five) { hs.ach.five = Date.now(); TQ.push(AB.five); } saveHs(); gscore(); redraw = true; }
  welcome(); gscore();
  let si = Math.max(0, SECT.findIndex(s => s.name === 'Welcome')), secP = si; const sel = SECT.map(() => 0), pos = SECT.map(() => 0);
  const FF = Array.from({ length: 16 }, (_, i) => ({ x: hash(i * 5 + 2) * LW, y: hash(i * 9 + 4) * LH, p: hash(i) * 6.28, v: 4 + hash(i * 3) * 8 }));
  // the night behind every screen: ink to navy, a far skyline of the port (the basilica's towers, the Clock Tower, the wheel), fireflies
  let skyC = null, skyS = 0;
  function skyline(a = 1) { if (!skyC || skyS !== SC) { skyS = SC; skyC = off(Math.round(LW * SC), Math.round(60 * SC)); const g = skyC.getContext('2d'); g.scale(SC, SC); g.fillStyle = 'rgba(30,40,78,.55)';
      const bx = (x, y, w, h) => g.fillRect(x, y, w, h); for (let x = 0; x < LW; x += 9) { const h = 10 + hash(x * 3) * 14; bx(x, 60 - h, 9.5, h); }
      bx(60, 22, 8, 38); bx(76, 22, 8, 38); bx(61, 16, 2, 6); bx(66, 16, 2, 6); bx(77, 16, 2, 6); bx(82, 16, 2, 6); bx(68, 32, 8, 28); bx(286, 14, 9, 46); bx(288, 8, 5, 6); bx(290, 3, 1, 5);
      g.strokeStyle = 'rgba(40,52,96,.7)'; g.lineWidth = 1; g.beginPath(); g.arc(214, 30, 22, 0, 6.2832); for (let k = 0; k < 10; k++) { g.moveTo(214, 30); g.lineTo(214 + Math.cos(k * .628) * 22, 30 + Math.sin(k * .628) * 22); } g.stroke(); bx(212, 30, 4, 30);
      g.fillStyle = 'rgba(255,210,122,.5)'; for (let i = 0; i < 40; i++) g.fillRect(hash(i * 11) * LW, 44 + hash(i * 17) * 14, 1, 1); }
    c.globalAlpha = a; c.imageSmoothingEnabled = true; c.drawImage(skyC, 0, LH - 60, LW, 60); c.imageSmoothingEnabled = false; c.globalAlpha = 1; }
  function flies(a = 1) { for (const f of FF) { const x = (f.x + Math.sin(t * .3 + f.p) * 14 + t * f.v * .3) % LW, y = f.y + Math.cos(t * .4 + f.p * 2) * 8, b = (.35 + .65 * Math.max(0, Math.sin(t * 1.3 + f.p))) * a; c.globalAlpha = 1; glow(x, y, 6, b * .45); c.globalAlpha = b * .8; disc(x, y, .7, '#fff2c0'); } c.globalAlpha = 1; }
  // ---- the dashboard's own pictures, made once: the green room (at most 3× the picture: a gradient scales well), the tile faces, the orb, Miko standing
  // the row, measured on the 2008 dashboard (in the 384×216 picture): the focused tile 135×102 at 4.5% in, its top 34% down; each one behind it
  // narrower and shorter toward a point right of centre, overlapping the one behind a little, the far ones a sliver at the right edge
  const X0 = 17, W0 = 135, H0 = 102, CY = 125.5, GG = [0, 0, 0, 0];
  const TX = [17, 148, 245, 303, 341, 368, 385, 395], TW = [135, 100, 60, 40, 28, 18, 11, 6], TH = [102, 77, 61, 51, 44, 39, 35, 32], TC = [125.5, 123, 121.5, 120.5, 120, 119.5, 119, 119];
  let roomC = null, roomS = 0, FACE = null, ORB = null, AVF = null;
  /* the dashboard's art as images (assets/xui: the room, the tile's face, the orb, rendered by us; the games' screenshots in xui/thumbs), each loaded the first
     time it's wanted; a file this copy doesn't list is never asked for, and until one is here the drawn version stands in */
  const PICS = {}, PUSE = {}, ROOT = new URL('../', import.meta.url).href;
  function pic(path) { if (!path) return null; let p = PICS[path]; if (p !== undefined) return p && p.complete && p.naturalWidth ? p : null;
    const md = window.__mikoMedia; if (md && !md.has(path)) return PICS[path] = null;
    p = PICS[path] = new Image(); p.onload = () => { if (/tile\.jpg|panel\.png/.test(path)) FACE = null; const id = PUSE[path]; if (id) { for (const k of TCACHE.keys()) if (k.startsWith(id + '+') || k.startsWith(id + '-')) TCACHE.delete(k); } else if (path !== WALL && path !== ROOMJ) TCACHE.clear(); else bgK = ''; redraw = true; }; p.onerror = () => { PICS[path] = null; }; p.src = ROOT + path; return null; }
  function roomDrawn() { const s = 3; if (!roomC || roomS !== s) { roomS = s; roomC = off(Math.round(LW * s), Math.round(LH * s)); const g = roomC.getContext('2d'); g.scale(s, s);
      let gr = g.createLinearGradient(0, 0, 0, 140); gr.addColorStop(0, '#6c962a'); gr.addColorStop(.3, '#86ae3e'); gr.addColorStop(.55, '#a9c287'); gr.addColorStop(.8, '#cdd5c8'); gr.addColorStop(1, '#dfe3dc'); g.fillStyle = gr; g.fillRect(0, 0, LW, LH);
      gr = g.createRadialGradient(30, 0, 0, 30, 0, 230); gr.addColorStop(0, 'rgba(176,214,70,.32)'); gr.addColorStop(1, 'rgba(176,214,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, LW, 150);/* (yellower top left) */
      g.save(); g.translate(310, 50); g.scale(1.8, .8); gr = g.createRadialGradient(0, 0, 0, 0, 0, 130); gr.addColorStop(0, 'rgba(200,210,198,.5)'); gr.addColorStop(1, 'rgba(214,220,214,0)'); g.fillStyle = gr; g.fillRect(-140, -140, 280, 280); g.restore();/* (a grey-white haze on the right) */
      // soft rings of light in the green
      g.save(); g.shadowColor = 'rgba(255,255,255,.55)'; g.shadowBlur = 5 * s; g.lineWidth = 1.2;
      for (const [x, y, r, a] of [[318, 64, 26, .16], [318, 64, 15, .12], [244, 46, 10, .12], [352, 100, 13, .14], [112, 20, 11, .1], [196, 80, 7, .1], [40, 96, 9, .08], [270, 108, 6, .12]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke(); }
      g.shadowBlur = 0; for (const [x, y, r] of [[300, 84, 9], [222, 66, 5], [160, 98, 6], [366, 50, 7], [86, 58, 4]]) { gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } g.restore();
      // the floor: a pale band under a gentle curve, greying toward the front
      g.save(); g.beginPath(); g.ellipse(205, 128 + 700, 1150, 700, 0, 0, 6.2832); gr = g.createLinearGradient(0, 126, 0, LH); gr.addColorStop(0, '#d9dcd8'); gr.addColorStop(.1, '#a8aba9'); gr.addColorStop(.45, '#868987'); gr.addColorStop(1, '#5f6261'); g.fillStyle = gr; g.fill();
      g.shadowColor = '#ffffff'; g.shadowBlur = 8 * s; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.4; g.stroke(); g.restore();
      g.save(); g.translate(30, 136); g.scale(1, .3); gr = g.createRadialGradient(0, 0, 0, 0, 0, 170); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-170, -170, 340, 340); g.restore();/* (the bright streak at the left of the horizon) */
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = .6; for (let i = 1; i < 6; i++) { g.beginPath(); g.ellipse(358, 199, i * 7.5, i * 2.2, 0, 0, 6.2832); g.stroke(); }/* (ripples on the floor round the orb) */ }
    return roomC; }
  /* the background, made once at the picture's size (up to 6x) in the theme's colours: our room (assets/xui), else the drawn one; every frame it is one copy */
  let bgC = null, bgK = ''; const WALL = '',/* (2026-12-14, the owner: the Dogbox 360, its own look: no Microsoft wallpaper, panel or sounds any more) */ ROOMJ = 'assets/xui/room.jpg'; pic(WALL); pic(ROOMJ);
  function bgLayer() { const src = pic(WALL) || pic(ROOMJ), BS = Math.min(SC, 6), w = Math.round(LW * BS), h = Math.round(LH * BS), k = w + '|' + cfg.theme + '|' + (src ? src.src : '-');
    if (bgK !== k) { bgK = k; if (!bgC || bgC.width !== w || bgC.height !== h) bgC = off(w, h); const g = bgC.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(src || roomDrawn(), 0, 0, w, h); tintTheme(g, 0, 0, w, h); } return bgC; }
  function room() { const B = bgLayer(); c.imageSmoothingEnabled = true; if (B.width === canvas.width && B.height === canvas.height) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(B, 0, 0); c.restore(); } else c.drawImage(B, 0, 0, LW, LH); c.imageSmoothingEnabled = false; }
  // a tile's face (lime to green, a lighter top, a glossy sheen, faint rings), its reflection on the floor, its soft shadow, and a dark soft disc for Miko's
  function faces() { if (FACE) return; const S = 3, o = off(W0 * S, H0 * S), g = o.getContext('2d'); g.scale(S, S); const TI = pic('assets/xui/tile.jpg');
    let gr; if (TI) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(TI, 0, 0, W0, H0); } else { gr = g.createLinearGradient(0, 0, 0, H0); gr.addColorStop(0, '#dcf04e'); gr.addColorStop(.25, '#c2e43c'); gr.addColorStop(.65, '#92c42a'); gr.addColorStop(.9, '#5e9c16'); gr.addColorStop(1, '#4a8410'); g.fillStyle = gr; g.fillRect(0, 0, W0, H0);
    g.lineWidth = 1.1; for (const [x, y, r, a] of [[22, 86, 20, .14], [22, 86, 12, .12], [22, 86, 5, .1], [118, 26, 16, .1], [118, 26, 8, .1], [70, 98, 9, .08], [104, 70, 5, .1], [34, 30, 6, .08]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke(); }
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W0, 0); g.lineTo(W0, H0 * .3); g.quadraticCurveTo(W0 * .5, H0 * .52, 0, H0 * .42); g.closePath(); gr = g.createLinearGradient(0, 0, 0, H0 * .5); gr.addColorStop(0, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,.06)'); g.fillStyle = gr; g.fill();/* (the sheen) */
    gr = g.createLinearGradient(0, H0 * .8, 0, H0); gr.addColorStop(0, 'rgba(60,30,0,0)'); gr.addColorStop(1, 'rgba(60,30,0,.22)'); g.fillStyle = gr; g.fillRect(0, H0 * .8, W0, H0 * .2); }
    const RH2 = Math.round(H0 * .42), rf = off(W0 * S, RH2 * S), q = rf.getContext('2d'); q.save(); q.translate(0, H0 * S); q.scale(1, -1); q.drawImage(o, 0, 0); q.restore();
    q.globalCompositeOperation = 'destination-in'; gr = q.createLinearGradient(0, 0, 0, RH2 * S); gr.addColorStop(0, 'rgba(0,0,0,.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, W0 * S, RH2 * S);
    const sh = off(180, 140), h = sh.getContext('2d'); h.shadowColor = 'rgba(16,36,6,.5)'; h.shadowBlur = 14; h.shadowOffsetY = 4; h.fillStyle = 'rgba(16,36,6,.4)'; h.beginPath(); h.roundRect(20, 20, 140, 100, 6); h.fill();
    const dk = off(64, 64), d = dk.getContext('2d'); gr = d.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(20,26,22,.55)'); gr.addColorStop(.5, 'rgba(20,26,22,.25)'); gr.addColorStop(1, 'rgba(20,26,22,0)'); d.fillStyle = gr; d.fillRect(0, 0, 64, 64);
    const sd = off(4, 64), e2 = sd.getContext('2d'); gr = e2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,.78)'); e2.fillStyle = gr; e2.fillRect(0, 0, 4, 64);/* (under a screenshot's name) */
    const gl = off(4, 64), e3 = gl.getContext('2d'); gr = e3.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); e3.fillStyle = gr; e3.fillRect(0, 0, 4, 64);/* (a glossy top) */
    FACE = { lime: o, refl: rf, rh: RH2 / H0, sh, dk, shade: sd, gloss: gl }; }
  // the Dogbox mark (2026-12-14, the owner: "change the xbox360 to dogbox360"): Miko's face, our own: a round amber head, floppy brown ears,
  // a cream muzzle, a dark nose and two bright eyes, a red tuque's band across the brow
  function orbC() { if (ORB) return ORB; const o = off(128, 128), g = o.getContext('2d'); g.translate(64, 66);
    g.fillStyle = '#8a4a24'; for (const s of [-1, 1]) { g.save(); g.translate(s * 44, -10); g.rotate(s * 0.28); g.beginPath(); g.ellipse(0, 16, 13, 28, 0, 0, 6.2832); g.fill(); g.restore(); }/* (her floppy ears, out past the head) */
    let gr = g.createRadialGradient(-14, -22, 6, 0, 0, 52); gr.addColorStop(0, '#ffc477'); gr.addColorStop(.6, '#e08a3a'); gr.addColorStop(1, '#a85a22'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 38, 44, 0, 0, 6.2832); g.fill();
    g.fillStyle = '#d8343c'; g.beginPath(); g.ellipse(0, -36, 36, 14, 0, Math.PI, 6.2832); g.closePath(); g.fill(); g.fillStyle = '#f4efe4'; g.fillRect(-36, -38, 72, 7);
    g.fillStyle = '#f6e6cc'; g.beginPath(); g.ellipse(0, 22, 24, 18, 0, 0, 6.2832); g.fill();
    g.fillStyle = '#20140e'; g.beginPath(); g.ellipse(0, 12, 9, 6.5, 0, 0, 6.2832); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 17, -8, 5.5, 0, 6.2832); g.fill(); }
    g.fillStyle = '#ffffff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 17 + 2, -10, 1.8, 0, 6.2832); g.fill(); } g.beginPath(); g.arc(-2.5, 10, 2, 0, 6.2832); g.fill();
    g.strokeStyle = '#20140e'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 18); g.lineTo(0, 26); g.moveTo(-9, 30); g.quadraticCurveTo(0, 36, 9, 30); g.stroke(); return ORB = o; }
  function orb(x, y, r, a = 1) { const ga = c.globalAlpha; c.globalAlpha = ga * a; c.imageSmoothingEnabled = true; c.drawImage(orbC(), x - r, y - r, r * 2, r * 2); c.imageSmoothingEnabled = false; c.globalAlpha = ga; }
  // Miko as the dashboard's avatar: sitting up, white as the old avatars were, her red tuque and teal collar (60×86, feet at the bottom)
  function avFig() { if (AVF) return AVF; const S = 4, o = off(60 * S, 86 * S), g = o.getContext('2d'); g.scale(S, S);
    const B = g.createLinearGradient(6, 0, 54, 86); B.addColorStop(0, '#ffffff'); B.addColorStop(.6, '#e2e6e3'); B.addColorStop(1, '#b6bdb8');
    const E = (x, y, rx, ry, rot, col, st = 1) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 6.2832); g.fill(); if (st) g.stroke(); };
    const RR = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.stroke(); };
    g.strokeStyle = 'rgba(70,82,76,.3)'; g.lineWidth = .6;
    E(18, 68, 11, 13, .15, B); E(42, 68, 11, 13, -.15, B); E(13, 82, 7, 3, 0, B); E(47, 82, 7, 3, 0, B); E(30, 57, 14, 22, 0, B);
    RR(22.5, 58, 6, 25, 3, B); RR(31.5, 58, 6, 25, 3, B); E(25.5, 83, 4.8, 2.4, 0, B); E(34.5, 83, 4.8, 2.4, 0, B); RR(20.5, 37, 19, 3.4, 1.7, '#2fc4b2');
    E(17, 29, 4.6, 9.5, .35, '#cdd3cf'); E(43, 29, 4.6, 9.5, -.35, '#cdd3cf'); E(30, 26, 13, 12, 0, B); E(30, 32.5, 7, 5, 0, '#ffffff');
    E(30, 29.8, 2.4, 1.7, 0, '#3a403d', 0); E(25, 23.5, 1.3, 1.5, 0, '#3a403d', 0); E(35, 23.5, 1.3, 1.5, 0, '#3a403d', 0);
    const T = g.createLinearGradient(0, 8, 0, 20); T.addColorStop(0, '#ee4c50'); T.addColorStop(1, '#b8262e'); g.fillStyle = T; g.beginPath(); g.ellipse(30, 19, 13.5, 11, 0, Math.PI, 6.2832); g.closePath(); g.fill(); g.stroke();
    RR(16, 16.5, 28, 4.4, 2.2, '#f4f1ea'); E(30, 7, 3.6, 3.6, 0, '#f4f1ea'); return AVF = o; }
  function mikoStand(x, y, a, sc = 1) { const w = Math.sin(t * 5) * 3, b = Math.sin(t * 1.6) * .5; faces(); c.globalAlpha = a; c.imageSmoothingEnabled = true; c.drawImage(FACE.dk, x - 30 * sc, y - 5 * sc, 60 * sc, 10 * sc);/* (her soft shadow) */
    c.strokeStyle = '#d3d8d4'; c.lineWidth = 3.4 * sc; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 10 * sc, y - 8 * sc); c.quadraticCurveTo(x + 24 * sc, y - 10 * sc, x + (24 + w) * sc, y - 22 * sc); c.stroke(); c.lineCap = 'butt';/* (her tail, wagging) */
    c.drawImage(avFig(), x - 30 * sc, y - (86 - b) * sc, 60 * sc, (86 - b) * sc); c.imageSmoothingEnabled = false; c.globalAlpha = 1; }
  // "DOGBOX 360", plain light type (our own lettering)
  const word = (x, y, size, col, al = 1) => txt('DOGBOX 360', x, y, size, col, al, 300, size > 12 ? 4 : 3);
  // a button as the pad shows it: a round key in its colour, then one word
  function pad(k, wd, x, y, col, al = 0) { const kw = Math.max(9, mw('700 5.2px Inter, "Helvetica Neue", Arial, sans-serif', k) + 6), tot = kw + 4 + mw('500 7px Inter, "Helvetica Neue", Arial, sans-serif', wd), x0 = al ? x - tot / 2 : x;
    rr(x0, y - 7.8, kw, 9, 4.5); c.fillStyle = col; c.fill(); c.save(); rr(x0, y - 7.8, kw, 9, 4.5); c.clip(); c.fillStyle = 'rgba(255,255,255,.32)'; c.beginPath(); c.ellipse(x0 + kw / 2, y - 7.8, kw * .55, 4.2, 0, 0, 6.2832); c.fill(); c.restore();/* (glossy, as the pad's buttons) */
    rr(x0, y - 7.8, kw, 9, 4.5); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .5; c.stroke(); txt(k, x0 + kw / 2, y - 1.4, 5.2, '#ffffff', 1, 700); lab(wd, x0 + kw + 4, y, 7, 80, 0, 500); return tot; }
  // the ring of light round the power button: four green quarters (made once), the first lit for player one
  let RING = null;
  function ringQ() { if (RING) return RING; RING = [0, 1, 2, 3].map(q => { const o = off(128, 128), g = o.getContext('2d'), a = (-150 + q * 40) * Math.PI / 180; g.translate(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); g.rotate(a + Math.PI / 2);/* (2026-12-14: the Dogbox's light is four toe pads over Miko's face, a paw; the first lit for player one) */
      g.shadowColor = 'rgba(255,160,60,.9)'; g.shadowBlur = 10; g.fillStyle = '#ffc066'; g.beginPath(); g.ellipse(0, 0, 8, 10.5, 0, 0, 6.2832); g.fill(); g.shadowBlur = 0; g.fillStyle = 'rgba(255,244,225,.85)'; g.beginPath(); g.ellipse(-1.5, -3, 3, 4, 0, 0, 6.2832); g.fill(); return o; }); return RING; }
  function ring(x, y, r, lit, a = 1) { const R4 = ringQ(), ga = c.globalAlpha; c.imageSmoothingEnabled = true; for (let q = 0; q < 4; q++) { c.globalAlpha = ga * a * (lit[q] || 0); if (c.globalAlpha > .01) c.drawImage(R4[q], x - r * 64 / 44, y - r * 64 / 44, r * 128 / 44, r * 128 / 44); } c.globalAlpha = ga; c.imageSmoothingEnabled = false; }
  function drawStandby(focused) { avFree(); rect(0, 0, LW, LH, '#0a0b0a'); const p = .7 + .3 * Math.sin(t * 2.2); glow(LW / 2, 94, 120, .12, 2); glow(LW / 2, 94, 36, .55 * p, 2); ring(LW / 2, 94, 27, [.85 * p + .15, .16, .16, .16]); orb(LW / 2, 94, 19); word(LW / 2, 140, 12, '#c6ccc7');
    if (focused) { c.globalAlpha = .55 + .45 * Math.sin(t * 3); pad('ENTER', 'Start', LW / 2, 172, '#d9822b', 1); c.globalAlpha = 1; } }
  // the boot: three ribbons of green light wind in, a flash, the white room with the orb and the name, then the dashboard
  const BOOT = 3.6;
  const RL = [0, 0, 0, 0];
  function drawBoot() { const k = bootT, cx = LW / 2, cy = 100; rect(0, 0, LW, LH, '#050605');
    if (k < 1.9) { for (let q = 0; q < 4; q++) { const sp = clamp(1 - Math.abs(((k * 2.6 - q / 4) % 1 + 1) % 1 - .1) * 3, 0, 1); RL[q] = k < 1.1 ? sp : clamp((k - 1.1) * 3, 0, 1); } const fa = clamp((1.9 - k) / .3, 0, 1);
      glow(cx - 64, cy, 46, .35 * fa * (k < 1.1 ? .6 : 1), 2); ring(cx - 64, cy, 30, RL, fa); }
    if (k < 2.2) { const fa = k < 1.8 ? 1 : clamp((2.2 - k) / .4, 0, 1); for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) { const u = clamp((k - .15 - i * .022) / 1.6, 0, 1); if (u <= 0) continue;
        const e = 1 - Math.pow(1 - u, 2), an = j * 2.094 + e * 5.2, rd = (1 - e) * 220 + 3; glow(cx - 64 + Math.cos(an) * rd, cy + Math.sin(an) * rd * .55, (i ? 5 : 12) * (1 - e * .4), (1 - i / 14) * fa, 2); } }
    if (k > 1.6) { const f = clamp((k - 1.6) / .45, 0, 1); c.globalAlpha = f; rect(0, 0, LW, LH, '#eceeec'); glow(cx - 64, cy, 200, .7, 1); c.globalAlpha = 1; }
    if (k > 1.75) { const u = eo((k - 1.75) / .55); orb(cx - 64, cy, 18 * (.55 + .45 * u), u); c.globalAlpha = clamp((k - 2.05) / .5, 0, 1); word(cx - 38, cy + 7, 20, '#59605b', 0); c.globalAlpha = 1; }
    if (k > BOOT - .5) { c.globalAlpha = clamp((k - (BOOT - .5)) / .5, 0, 1); room(); c.globalAlpha = 1; } }
  // the dashboard's sounds (2026-12-21, the owner: real ones; the boot stays our music): a typewriter key for a tile, a swoosh for a section and the guide,
  // a soft wood knock at a row's end, two music-box notes up for select and down for back, three for an achievement (BigSoundBank, CC0: audio/tv/CREDITS.md,
  // audio/free/CREDITS.md). The made ones below play while those load, and on a copy without them.
  const XB = {};/* (the notification's old recorded sound: gone, 2026-12-14) */
  const rnd = (a, b) => a + Math.random() * (b - a);
  function dsnd(k) { if (k !== 'boot' && REC && cfg.snd) { const fb = () => dsyn(k);
      if (k === 'move') return rec('shared/key', .1, fb, { rate: rnd(.95, 1.07) });
      if (k === 'row') return rec('free/swoosh', .1, fb, { rate: rnd(1.05, 1.15) });
      if (k === 'edge') return rec('shared/wood', .07, fb, { rate: .7 });
      if (k === 'ok') return notes('mbox', [75, 79], .04, .07, fb);
      if (k === 'back') return notes('mbox', [77, 72], .035, .08, fb);
      if (k === 'ach') return notes('mbox', [72, 75, 79], .04, .09, fb);
      if (k === 'gopen') return rec('free/swoosh', .09, fb, { rate: .95 });
      if (k === 'gclose') return rec('free/swoosh', .08, fb, { rate: .8 }); }
    dsyn(k); }
  function dsyn(k) {
    try { const a = audio && audio.ctx, out = audio && audio.out; if (!a || !out || !cfg.snd) return; const t0 = a.currentTime + .005;
      const os = (f, f2, d, v, ty = 'sine', at = 0) => { const o = a.createOscillator(), g = a.createGain(), s = t0 + at; o.type = ty; o.frequency.setValueAtTime(f, s); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, s + d);
        g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(v, s + .006); g.gain.exponentialRampToValueAtTime(.0005, s + d); o.connect(g); g.connect(out); o.start(s); o.stop(s + d + .03); };
      const air = (d, f, f2, v, at = 0, q = 1.4) => { const nb = audio.noise; if (!nb) return; const n = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), s = t0 + at; n.buffer = nb; fl.type = 'bandpass'; fl.Q.value = q;
        fl.frequency.setValueAtTime(f, s); fl.frequency.exponentialRampToValueAtTime(f2, s + d); g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(v, s + d * .35); g.gain.exponentialRampToValueAtTime(.0005, s + d); n.connect(fl); fl.connect(g); g.connect(out); n.start(s, Math.random()); n.stop(s + d + .03); };
      if (k === 'move') { air(.09, 1800, 4200, .045); os(2350, 2100, .045, .018); }
      else if (k === 'row') { air(.2, 600, 3200, .07, 0, 1); os(660, 990, .14, .016, 'triangle'); }
      else if (k === 'edge') { os(180, 150, .08, .05, 'triangle'); air(.05, 400, 300, .03); }
      else if (k === 'ok') { os(1318, 1318, .22, .045); os(1976, 1976, .28, .035, 'sine', .035); air(.12, 4000, 8000, .02); }
      else if (k === 'back') { os(988, 659, .16, .04, 'triangle'); air(.12, 3600, 1200, .03); }
      else if (k === 'ach') { os(1046, 1046, .3, .03); os(1568, 1568, .4, .03, 'sine', .09); os(2093, 2093, .5, .022, 'sine', .18); }
      else if (k === 'gopen') { air(.22, 500, 3600, .06, 0, 1); os(880, 1320, .12, .014, 'triangle'); }
      else if (k === 'gclose') { air(.18, 3200, 600, .05, 0, 1); }
      else if (k === 'boot') { air(1.7, 200, 3000, .06, .1, .8); for (const [f, at] of [[330, 0], [494, .12], [659, .24], [988, .4]]) os(f, f, 2.4, .03, 'sine', 1.6 + at); os(1976, 1976, 1.4, .012, 'sine', 1.9); air(.5, 6000, 9000, .025, 1.65); }
    } catch (e) { /* no audio */ } }
  // a key, as a little enamel tile: a hairline box, the key in caps; returns its width (al 1: centred on x)
  function chip(k, x, y, al = 0) { c.font = FONTS.chip || (FONTS.chip = '600 6px "Josefin Sans", "Gill Sans", sans-serif'); if (c.letterSpacing !== undefined) c.letterSpacing = LSP[1]; const w = c.measureText(k).width + 8, x0 = al ? x - w / 2 : x;
    c.fillStyle = 'rgba(243,234,216,.07)'; c.beginPath(); c.roundRect(x0, y - 7.5, w, 10.5, 2.5); c.fill(); c.strokeStyle = 'rgba(232,182,100,.55)'; c.lineWidth = .5; c.stroke(); caps(k, x0 + w / 2, y, 6, CREAM, 1, 1); return w; }
  function keyLine(k, word, x, y, col = CREAM) { const w = chip(k, x, y); caps(word, x + w + 5, y, 6, col, 0, 1); return w + 9 + mw(FONTS.c6 || (FONTS.c6 = '600 6px "Josefin Sans", "Gill Sans", sans-serif'), word.toUpperCase(), 1); }
  const mw = (font, s, ls = 0) => { c.font = font; if (c.letterSpacing !== undefined) c.letterSpacing = LSP[ls]; return c.measureText(s).width; };
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  // a serif line shrunk to fit a width
  function fitSerif(s, x, y, size, col, maxW, al = 0, w = 400) { const m = mw(`italic ${w} ${size}px Fraunces, Georgia, serif`, s); serif(s, x, y, m > maxW ? size * maxW / m : size, col, al, w); }
  // a pill: filled (on) or a hairline; ring: the keyboard's focus, in gilt
  function pill(s, x, y, w, h, on, ring, al = 1) { rr(x, y, w, h, h / 2); c.fillStyle = on ? CREAM : 'rgba(243,234,216,.08)'; c.fill(); if (!on) { c.strokeStyle = 'rgba(243,234,216,.22)'; c.lineWidth = .5; c.stroke(); }
    if (ring) { rr(x - 1.6, y - 1.6, w + 3.2, h + 3.2, h / 2 + 1.6); c.strokeStyle = GOLD; c.lineWidth = .9; c.stroke(); } caps(s, al ? x + w / 2 : x + 6, y + h / 2 + 2.1, 5.6, on ? INK : CREAM, al, 1); }

  // ---- covers: a game's own, a setting's, a channel's (all in the 96×56 box), drawn cropped into any rounded box
  function setCover(e) { const g = c.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, '#1c2448'); g.addColorStop(1, '#0b0f22'); c.fillStyle = g; c.fillRect(0, 0, 96, 56); const v = !!cfg[e.id];
    c.strokeStyle = v ? GOLD : 'rgba(243,234,216,.35)'; c.lineWidth = 1.6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); const x = 48, y = 28;
    if (e.id === 'snd') { c.moveTo(x - 14, y - 4); c.lineTo(x - 9, y - 4); c.lineTo(x - 2, y - 10); c.lineTo(x - 2, y + 10); c.lineTo(x - 9, y + 4); c.lineTo(x - 14, y + 4); c.closePath(); if (v) { c.moveTo(x + 4, y - 5); c.quadraticCurveTo(x + 9, y, x + 4, y + 5); c.moveTo(x + 8, y - 9); c.quadraticCurveTo(x + 16, y, x + 8, y + 9); } }
    else if (e.id === 'shake') { for (let i = 0; i < 3; i++) { c.rect(x - 16 + i * 3, y - 9 + i * 2, 26, 14); if (!v) break; } }
    else if (e.id === 'intro') { c.moveTo(x - 10, y - 10); c.lineTo(x + 12, y); c.lineTo(x - 10, y + 10); c.closePath(); if (!v) { c.moveTo(x - 16, y + 14); c.lineTo(x + 16, y - 14); } }
    else { for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 6; xx++) if (!v || (xx + yy) & 1) c.rect(x - 15 + xx * 5, y - 10 + yy * 5, 3, 3); } c.stroke(); c.lineCap = c.lineJoin = 'miter'; }
  function chCover(e) { const g = c.createLinearGradient(0, 0, 96, 56); g.addColorStop(0, '#2a1c48'); g.addColorStop(1, '#0c1028'); c.fillStyle = g; c.fillRect(0, 0, 96, 56);
    rr(22, 10, 52, 32, 3); c.strokeStyle = 'rgba(243,234,216,.45)'; c.lineWidth = 1; c.stroke(); c.fillStyle = 'rgba(243,234,216,.06)'; c.fill(); rect(44, 44, 8, 2, 'rgba(243,234,216,.4)'); serif(String(e.ch + 1), 48, 33, 18, CREAM, 1); }
  const paint = e => e.set ? setCover(e) : e.media ? chCover(e) : e.cover();
  function art(e, x, y, w, h, r) { c.save(); rr(x, y, w, h, r); c.clip(); const s = Math.max(w / 96, h / 56); c.translate(x + (w - 96 * s) / 2, y + (h - 56 * s) / 2); c.scale(s, s); paint(e); c.restore(); }
  // ---- the tint of the home screen: two colours from the focused game's cover (or its own tint), eased
  const tA = [20, 24, 60], tB = [12, 14, 34];
  function tone2(r, g, b, L) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let s = mx === mn ? 0 : l > .5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn), h = 0;
    if (mx !== mn) { const d = mx - mn; h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } s = Math.min(1, s * 1.3 + .12);
    const q = L < .5 ? L * (1 + s) : L + s - L * s, p = 2 * L - q, f = tt => { tt = (tt + 1) % 1; return tt < 1 / 6 ? p + (q - p) * 6 * tt : tt < .5 ? q : tt < 2 / 3 ? p + (q - p) * (2 / 3 - tt) * 6 : p; };
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; }
  let tintRd = null;
  function tintOf(e) { if (e._tint) return e._tint; const hx2 = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    if (e.tint) return e._tint = e.tint.map(hx2); if (e.set) return e._tint = [[34, 42, 84], [16, 20, 44]]; if (e.media) return e._tint = [[58, 36, 96], [20, 16, 46]];
    try { c.save(); c.setTransform(.5, 0, 0, .5, 0, 0); e.cover(); c.restore(); if (!tintRd) tintRd = off(48, 28).getContext('2d', { willReadFrequently: true }); tintRd.clearRect(0, 0, 48, 28); tintRd.drawImage(canvas, 0, 0, 48, 28, 0, 0, 48, 28);/* (read through a small canvas of its own: the console's is never read back) */
      const d = tintRd.getImageData(0, 0, 48, 28).data, A = [0, 0, 0], B = [0, 0, 0];
      for (let y = 0; y < 28; y++) for (let x = 0; x < 48; x++) { const i = (y * 48 + x) * 4, T = y < 14 ? A : B; T[0] += d[i]; T[1] += d[i + 1]; T[2] += d[i + 2]; } const n = 48 * 14;
      return e._tint = [tone2(A[0] / n / 255, A[1] / n / 255, A[2] / n / 255, .3), tone2(B[0] / n / 255, B[1] / n / 255, B[2] / n / 255, .2)]; } catch (err) { return e._tint = [[34, 42, 84], [16, 20, 44]]; } }
  // (made into its own canvas only when the colours move, at most 3x: gradients scale well)
  let tinC = null, tinK = '';
  function tinted(k = 1) { const TS = Math.min(SC, 3), key = (tA[0] | 0) + ',' + (tA[1] | 0) + ',' + (tA[2] | 0) + ',' + (tB[0] | 0) + ',' + (tB[1] | 0) + ',' + (tB[2] | 0) + ',' + k + ',' + TS;
    if (key !== tinK) { tinK = key; if (!tinC || tinC.width !== Math.round(LW * TS)) tinC = off(Math.round(LW * TS), Math.round(LH * TS)); const g = tinC.getContext('2d'); g.setTransform(TS, 0, 0, TS, 0, 0); g.fillStyle = '#05060e'; g.fillRect(0, 0, LW, LH);
      const ga = (x, y, r, T, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${T[0] | 0},${T[1] | 0},${T[2] | 0},${a})`); gr.addColorStop(1, `rgba(${T[0] | 0},${T[1] | 0},${T[2] | 0},0)`); g.fillStyle = gr; g.fillRect(0, 0, LW, LH); };
      ga(96, 70, 300, tA, .85 * k); ga(340, 220, 240, tB, .9 * k); const v = g.createLinearGradient(0, 0, 0, LH); v.addColorStop(0, 'rgba(4,5,12,.55)'); v.addColorStop(.3, 'rgba(4,5,12,0)'); v.addColorStop(.75, 'rgba(4,5,12,.1)'); v.addColorStop(1, 'rgba(4,5,12,.6)'); g.fillStyle = v; g.fillRect(0, 0, LW, LH); }
    c.imageSmoothingEnabled = true; c.drawImage(tinC, 0, 0, LW, LH); c.imageSmoothingEnabled = false; }
  // a soft shadow under a box, from the one sprite (no blur per frame)
  function shadowSpr(x, y, w, h, a = 1) { faces(); const sx = w / 140, sy = h / 100, ga = c.globalAlpha; c.globalAlpha = ga * a; c.imageSmoothingEnabled = true; c.drawImage(FACE.sh, x - 20 * sx, y - 20 * sy + 3, 180 * sx, 140 * sy); c.imageSmoothingEnabled = false; c.globalAlpha = ga; }
  function easeTint(e, dt) { const T = tintOf(e), k = Math.min(1, dt * 5 || 1); for (let i = 0; i < 3; i++) { tA[i] += (T[0][i] - tA[i]) * k; tB[i] += (T[1][i] - tB[i]) * k; } }

  // ---- Miko's avatar: the owner's photo of her (assets/home, private: only where the file is, the town's media list says so), cropped to
  // her face and made once into a small round-ready square; without it, the drawn portrait (fawn face, drooping ears, the red tuque)
  let AVC = null;
  try { const md = window.__mikoMedia, src = 'assets/home/miko_avatar.jpg'; if (md && md.has(src)) { const im = new Image(); im.onload = () => { const o = document.createElement('canvas'); o.width = o.height = 256; const g = o.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    const s = Math.min(im.naturalWidth, im.naturalHeight) * 0.4, cx = im.naturalWidth * 0.49, cy = im.naturalHeight * 0.4725; g.drawImage(im, cx - s / 2, cy - s / 2, s, s, 0, 0, 256, 256); AVC = o; userV++; redraw = true; }; im.src = src; } } catch (e) { /* the drawn one */ }
  const avP = (x, y, r, sq) => { c.beginPath(); if (sq) c.roundRect(x - r, y - r, r * 2, r * 2, r * .22); else c.arc(x, y, r, 0, 6.2832); };
  /* the profile picture: her photo (cfg.pic 1), the 3D avatar's snapshot (2), the drawn one (3) */
  if (cfg.pic === undefined) cfg.pic = 1; let ppC = null, ppV = -1;
  function ppic() { if (cfg.pic === 2 && AV && AV.profilePic) { if (ppV !== userV) { ppV = userV; try { ppC = AV.profilePic(); } catch (e) { ppC = null; } } if (ppC) return ppC; } return cfg.pic === 3 ? null : AVC; }
  function avatar(x, y, r, sq) { const P = ppic(); if (P) { c.save(); avP(x, y, r, sq); c.clip(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(P, x - r, y - r, r * 2, r * 2); c.restore();
      c.save(); avP(x, y, r, sq); c.strokeStyle = 'rgba(243,234,216,.55)'; c.lineWidth = .5; c.stroke(); c.restore(); return; }
    c.save(); avP(x, y, r, sq); c.clip(); const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#2a3a6e'); g.addColorStop(1, '#141c3a'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    const s = r / 10; c.translate(x, y + s * 1.5); c.scale(s, s); c.fillStyle = '#1c274c'; c.beginPath(); c.ellipse(0, 11, 9, 4, 0, 0, 6.2832); c.fill(); c.fillStyle = '#2fc4b2'; c.fillRect(-5, 6.5, 10, 1.6);
    c.fillStyle = '#7a3a1c'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 6.2, 0, 2.4, 5, sx * -.25, 0, 6.2832); c.fill(); } c.fillStyle = '#c8703a'; c.beginPath(); c.ellipse(0, -.5, 5.6, 6, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#f0d4b4'; c.beginPath(); c.ellipse(0, 2.6, 3.2, 2.6, 0, 0, 6.2832); c.fill(); c.fillStyle = '#16100c'; c.beginPath(); c.ellipse(0, 1.4, 1.3, .9, 0, 0, 6.2832); c.fill(); c.beginPath(); c.arc(-2.2, -1.4, .75, 0, 6.2832); c.arc(2.2, -1.4, .75, 0, 6.2832); c.fill();
    c.fillStyle = '#d8343c'; c.beginPath(); c.ellipse(0, -4.5, 5.8, 4.4, 0, Math.PI, 6.2832); c.fill(); c.fillStyle = '#f4efe6'; c.beginPath(); c.roundRect(-6, -5.4, 12, 2, 1); c.fill(); c.beginPath(); c.arc(0, -9.6, 1.7, 0, 6.2832); c.fill(); c.restore(); }

  // ---- the home: the green room, the row of tiles (the focused one big in front, the rest going back), Miko, the sections, the profile, the keys, the orb
  const li = (A, i, f) => A[i] + (A[i + 1] - A[i]) * f;
  function geo(p) { if (p < 0) { GG[0] = X0 + p * (W0 + 6); GG[1] = CY - H0 / 2; GG[2] = W0; GG[3] = H0; return GG; }
    const i = Math.min(6, p | 0), f = p - i, h = li(TH, i, f); GG[0] = li(TX, i, f); GG[2] = li(TW, i, f); GG[3] = h; GG[1] = li(TC, i, f) - h / 2; return GG; }
  const fitTxt = (s, x, y, size, col, maxW, w = 500) => { const m = mw(`${w} ${size}px Inter, "Helvetica Neue", Arial, sans-serif`, s); txt(s, x, y, m > maxW ? size * maxW / m : size, col, 0, w); };
  // white words with a soft green shadow, shrunk to fit (al 2: right-aligned)
  function lab(s, x, y, size, maxW, al = 0, w = 500) { const m = mw(`${w} ${size}px Inter, "Helvetica Neue", Arial, sans-serif`, s), z = m > maxW ? size * maxW / m : size, ga = c.globalAlpha;
    c.globalAlpha = ga * .3; txt(s, x + .5, y + .8, z, '#4a2406', al, w); c.globalAlpha = ga; txt(s, x, y, z, '#ffffff', al, w); }
  // a setting's or a channel's icon, in strokes (centre x, y; s 1: about 30 wide)
  function sysIcon(e, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = col; c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); const v = !!cfg[e.id];
    if (e.media) { c.roundRect(-15, -11, 30, 20, 3); c.moveTo(-6, 13); c.lineTo(6, 13); c.stroke(); txt(String(e.ch + 1), 0, 4.5, 12, col, 1, 600); c.restore(); return; }
    if (e.id === 'snd') { c.moveTo(-14, -4); c.lineTo(-9, -4); c.lineTo(-2, -10); c.lineTo(-2, 10); c.lineTo(-9, 4); c.lineTo(-14, 4); c.closePath(); if (v) { c.moveTo(4, -5); c.quadraticCurveTo(9, 0, 4, 5); c.moveTo(8, -9); c.quadraticCurveTo(16, 0, 8, 9); } }
    else if (e.id === 'shake') { for (let i = 0; i < 3; i++) { c.rect(-16 + i * 3, -9 + i * 2, 26, 14); if (!v) break; } }
    else if (e.id === 'theme') { c.arc(0, 0, 13, 0, 6.2832); c.moveTo(-1.6, -6); c.arc(-4, -6, 2.4, 0, 6.2832); c.moveTo(8.4, -2); c.arc(6, -2, 2.4, 0, 6.2832); c.moveTo(1.4, 6); c.arc(-1, 6, 2.4, 0, 6.2832); }
    else if (e.id === 'intro') { c.moveTo(-10, -10); c.lineTo(12, 0); c.lineTo(-10, 10); c.closePath(); if (!v) { c.moveTo(-16, 14); c.lineTo(16, -14); } }
    else { for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 6; xx++) if (!v || (xx + yy) & 1) c.rect(-15 + xx * 5, -10 + yy * 5, 3, 3); } c.stroke(); c.restore(); }
  // a tile: its soft shadow and its reflection on the floor, the green face; a setting or a channel wears a big glossy white icon, a game its cover set in
  // the face; the name bottom left
  const thumbOf = e => { const p = e.media ? e.thumb : 'assets/xui/thumbs/' + e.id + '.jpg'; if (p) PUSE[p] = e.id; return p; };
  function face(e, X, Y, w, h, on) { faces(); const r = Math.max(1.5, w * .045), k = w / W0;
    c.save(); rr(X, Y, w, h, r); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(FACE.lime, X, Y, w, h); tintTheme(c, X, Y, w, h); c.restore(); c.imageSmoothingEnabled = false;
    const lx = X + (on ? 7 : 11) * k, al = 0, ly = Y + h - 8 * k, big = w > 40, th = e.set || e.user || e.friend || e.mk ? null : pic(thumbOf(e));
    if (e.user) userFace(X, Y, w, h, k, on); else if (e.friend) friendFace(e, X, Y, w, h, k, on); else if (e.mk) mkFace(e, X, Y, w, h, k, on);
    else if (th) { c.save(); rr(X, Y, w, h, r); c.clip(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const s = Math.max(w / th.naturalWidth, h / th.naturalHeight), iw = th.naturalWidth * s, ih = th.naturalHeight * s;
      c.drawImage(th, X + (w - iw) / 2, Y + (h - ih) / 2, iw, ih); c.drawImage(FACE.shade, X, Y + h * .42, w, h * .58); c.drawImage(FACE.gloss, X, Y, w, h * .45); c.restore(); c.imageSmoothingEnabled = false;/* (the game in play, or the channel's still, its name over it) */
      if (big) { if (e.media) { lab(e.top, lx, on && e.sub ? ly - 9 * k : ly, 10.5 * k, w * .85, al); if (on && e.sub) lab(e.sub, lx, ly, 7 * k, w * .85, al, 400); } else lab(e.name, lx, ly, 10.5 * k, w * .85, al, 600); } }
    else if (e.set || e.media) { const off2 = e.set && !cfg[e.id]; sysIcon(e, X + w * .5 + .9 * k, Y + h * .43 + 1.3 * k, k * 1.75, 'rgba(76,40,4,.32)'); sysIcon(e, X + w * .5, Y + h * .43, k * 1.75, off2 ? 'rgba(255,255,255,.55)' : '#ffffff');
      if (big) { lab(e.media ? e.top : e.name, lx, on && e.media && e.sub ? ly - 9 * k : ly, 10.5 * k, w * .8, al); if (on && e.media && e.sub) lab(e.sub, lx, ly, 7 * k, w * .8, al, 400); if (on && e.set) lab(e.id === 'theme' ? thm().n : off2 ? 'Off' : 'On', X + 7 * k, Y + 14 * k, 7.5 * k, w * .5, 0, 600); } }
    else { const ix = X + w * .055, iy = Y + h * .065, iw = w * .89, ih = h * .7; art(e, ix, iy, iw, ih, r * .6); rr(ix, iy, iw, ih, r * .6); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .5; c.stroke();
      if (big) lab(e.name, lx, ly + 1.5 * k, 9.5 * k, w * .8, al); }
    rr(X, Y, w, h, r); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = .5; c.stroke(); c.globalAlpha = 1; }
  /* every tile is made once at the size of the focused one (in the picture's pixels, up to 6x), with its reflection, then only copied: on the main canvas's
     top left before the frame is drawn (the games' covers draw on it), into its own canvas; a frame only builds what it is about to show */
  const TCACHE = new Map(); let tPend = false;
  const tKey = (e, on) => e.id + (on ? '+' : '-') + (e.set ? cfg[e.id] : '') + (e.user ? GS + '.' + userV + '.' + cfg.pic : '') + (e.mk && owned(e) ? 'o' : '') + (e.loading && !e.init ? 'l' : '');
  function tcGet(e, on) { const TS = Math.min(SC, 6), key = tKey(e, on); let T = TCACHE.get(key); if (T && T.ts === TS) return T; if (TCACHE.size > 64) TCACHE.clear();
    const w = Math.ceil(W0 * TS), h = Math.ceil(H0 * TS); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w + 2, h + 2); c.setTransform(TS, 0, 0, TS, 0, 0); face(e, 0, 0, W0, H0, on); c.restore();
    const o = off(w, h); o.getContext('2d').drawImage(canvas, 0, 0, w, h, 0, 0, w, h);
    const rh = Math.round(h * .42), rf = off(w, rh), q = rf.getContext('2d'); q.translate(0, h); q.scale(1, -1); q.drawImage(o, 0, 0); q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = 'destination-in'; const gr = q.createLinearGradient(0, 0, 0, rh); gr.addColorStop(0, 'rgba(0,0,0,.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, w, rh);
    TCACHE.set(key, T = { c: o, r: rf, ts: TS }); return T; }
  function tile(e, X, Y, w, h, a, on) { if (X > LW || X + w < 0 || a <= .01) return; const T = TCACHE.get(tKey(e, on)); if (!T || T.ts !== Math.min(SC, 6)) { tPend = true; return; }
    const k = w / W0, sx = w / 140, sy = h / 100; faces(); c.globalAlpha = a; c.imageSmoothingEnabled = true; c.drawImage(FACE.sh, X - 20 * sx + 1.5 * k, Y - 20 * sy + 2 * k, 180 * sx, 140 * sy);
    c.drawImage(T.r, X, Y + h + 1.5 * k, w, h * .42); c.drawImage(T.c, X, Y, w, h); c.imageSmoothingEnabled = false; c.globalAlpha = 1; }
  // the user tile: her picture, her name, her gamerscore; she stands in its lower part (drawn over it, every frame)
  function gcoin(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = r * .2; c.stroke(); txt('G', x, y + r * .54, r * 1.3, '#ffffff', 1, 700); }
  function userFace(X, Y, w, h, k, on) { const ps = 34 * k; c.save(); c.shadowColor = 'rgba(16,40,4,.35)'; c.shadowBlur = 3 * k * SC; c.shadowOffsetY = 1 * k * SC; avatar(X + 8 * k + ps / 2, Y + 8 * k + ps / 2, ps / 2, true); c.restore();
    lab('Miko', X + 48 * k, Y + 22 * k, 13 * k, w * .5, 0, 600); gcoin(X + 52 * k, Y + 34.5 * k, 3.8 * k); lab(String(GS), X + 58.5 * k, Y + 37.5 * k, 9 * k, w * .4, 0, 500);
    disc(X + 50.5 * k, Y + 47 * k, 1.8 * k, '#ffc27a'); lab('Online', X + 55 * k, Y + 49.2 * k, 6.5 * k, w * .4, 0, 500); lab(on ? 'Edit profile' : 'Profile', X + (on ? 7 : 11) * k, Y + h - 8 * k, 10.5 * k, w * .5, 0, 600); }
  // a friend's picture: a dog's head in its coat, or a person's, on a dark square
  function friendPic(e, x, y, s) { c.save(); rr(x, y, s, s, s * .14); c.fillStyle = 'rgba(20,34,12,.55)'; c.fill(); c.clip(); const k = s / 40, cx = x + s / 2, cy = y + s * .56;
    if (e.hum) { disc(cx, y + s * 1.02, 15 * k, e.name === 'Mark' ? '#4a6a8a' : '#c8566a'); disc(cx, cy - 4 * k, 8.5 * k, e.col); c.fillStyle = e.name === 'Mark' ? '#3a2a1e' : '#6a3a1e'; c.beginPath(); c.ellipse(cx, cy - 9 * k, 9 * k, e.name === 'Mark' ? 4.5 * k : 6 * k, 0, Math.PI, 6.2832); c.fill(); if (e.name === 'Emily') { c.fillRect(cx - 9 * k, cy - 9 * k, 3 * k, 13 * k); c.fillRect(cx + 6 * k, cy - 9 * k, 3 * k, 13 * k); } }
    else { const dk = 'rgba(0,0,0,.25)'; for (const sx of [-1, 1]) { c.fillStyle = e.col; c.beginPath(); c.ellipse(cx + sx * 8.5 * k, cy - 7 * k, 3.6 * k, 7 * k, sx * .4, 0, 6.2832); c.fill(); c.fillStyle = dk; c.fill(); }
      disc(cx, cy, 10 * k, e.col); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(cx, cy + 4.5 * k, 5.5 * k, 4 * k, 0, 0, 6.2832); c.fill();
      disc(cx - 3.8 * k, cy - 2 * k, 1.4 * k, '#20160f'); disc(cx + 3.8 * k, cy - 2 * k, 1.4 * k, '#20160f'); disc(cx, cy + 2.6 * k, 1.6 * k, '#20160f'); }
    c.restore(); }
  const STC = { Online: '#ffc27a', Away: '#f2c94c', Offline: 'rgba(255,255,255,.45)' };
  function friendFace(e, X, Y, w, h, k, on) { const ps = 46 * k; friendPic(e, X + w / 2 - ps / 2, Y + 9 * k, ps); const lx = X + (on ? 7 : 11) * k, ly = Y + h - 8 * k;
    lab(e.name, lx, ly - 10 * k, 10.5 * k, w * .85, 0, 600); disc(lx + 2 * k, ly - 2.6 * k, 1.8 * k, STC[e.st]); lab(on ? e.doing : e.st, lx + 6.5 * k, ly, 6.8 * k, w * .8, 0, 500); }
  // a Marketplace item: its little picture in white, its name, Free or Owned
  function mkIcon(av, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#ffffff'; c.strokeStyle = '#ffffff'; c.lineWidth = 2.4; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    if (av === 'banana') { c.moveTo(-14, -6); c.quadraticCurveTo(-6, 14, 14, 4); c.quadraticCurveTo(-2, 8, -10, -8); c.closePath(); c.fill(); c.fillRect(-15, -10, 3, 4); }
    else if (av === 'monkey') { c.arc(0, 0, 11, 0, 6.2832); c.moveTo(-11, 0); c.arc(-13, 0, 4.5, 0, 6.2832); c.moveTo(17.5, 0); c.arc(13, 0, 4.5, 0, 6.2832); c.fill(); c.fillStyle = 'rgba(120,70,20,.55)'; c.beginPath(); c.ellipse(0, 3.5, 6.5, 5, 0, 0, 6.2832); c.fill(); c.beginPath(); c.arc(-3.5, -3, 1.6, 0, 6.2832); c.arc(3.5, -3, 1.6, 0, 6.2832); c.fill(); }
    else if (av === 'party') { c.moveTo(0, -14); c.lineTo(10, 10); c.lineTo(-10, 10); c.closePath(); c.fill(); c.beginPath(); c.arc(0, -15, 3, 0, 6.2832); c.fill(); c.strokeStyle = 'rgba(120,70,20,.5)'; c.beginPath(); c.moveTo(-5, -2); c.lineTo(6, 2); c.moveTo(-8, 6); c.lineTo(8, 9); c.stroke(); }
    else if (av === 'stars') { const st = (cx) => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i & 1 ? 3.6 : 8; c.lineTo(cx + Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }; st(-9); c.moveTo(18, 0); st(9); c.fill(); c.beginPath(); c.moveTo(-2, -1); c.lineTo(2, -1); c.stroke(); }
    else if (av === 'boots') { for (const ox of [-8, 6]) { c.moveTo(ox - 4, -12); c.lineTo(ox + 3, -12); c.lineTo(ox + 3, 4); c.lineTo(ox + 8, 6); c.lineTo(ox + 8, 11); c.lineTo(ox - 4, 11); c.closePath(); } c.fill(); }
    else { c.ellipse(0, 0, 16, 6.5, 0, 0, 6.2832); c.fill(); c.fillStyle = 'rgba(120,70,20,.55)'; c.beginPath(); c.ellipse(0, -1, 13, 3.2, 0, 0, 6.2832); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-10, -1); for (let i = -10; i <= 10; i += 4) c.lineTo(i + 2, i % 8 ? -3 : 1); c.stroke(); }
    c.restore(); }
  function mkFace(e, X, Y, w, h, k, on) { mkIcon(e.av, X + w / 2, Y + h * .42, k * 1.9);
    const lx = X + (on ? 7 : 11) * k, ly = Y + h - 8 * k, own = owned(e); lab(e.name, lx, ly, 10.5 * k, w * .7, 0, 600);
    rr(X + w - 33 * k, Y + 7 * k, 26 * k, 10 * k, 5 * k); c.fillStyle = own ? 'rgba(50,28,6,.45)' : 'rgba(255,255,255,.88)'; c.fill(); txt(own ? 'Owned' : 'Free', X + w - 20 * k, Y + 14.2 * k, 6 * k, own ? '#ffffff' : '#8a4a12', 1, 700); }
  // the sections: the one at hand big and white with its square, the ones above it smaller and fading (the one below shows only as it comes up)
  const SY = [65, 50, 38, 28.5, 20], SZ = [12.2, 9.6, 7.8, 6.6, 6], SA = [1, .8, .55, .34, .16];
  function drawSections(ap) { for (let i = 0; i < SECT.length; i++) { const d = secP - i; if (d < -.6 || d > 3.95) continue; let y, z, a;
      if (d < 0) { y = SY[0] - d * 16; z = SZ[0]; a = clamp(1 + d * 1.8, 0, 1); } else { const j = Math.min(3, d | 0), f = d - j; y = li(SY, j, f); z = li(SZ, j, f); a = li(SA, j, f); } a *= ap; const n = SECT[i].name;
      c.globalAlpha = a * .14; txt(n, 18.3, y + 1.6, z, '#4a2406', 0, 400); c.globalAlpha = a * .22; txt(n, 17.7, y + .8, z, '#4a2406', 0, 400); c.globalAlpha = a; txt(n, 17.3, y, z, '#ffffff', 0, 400);
      const m = clamp(1 - Math.abs(d) * 1.5, 0, 1); if (m > 0) { c.globalAlpha = a * m; rect(12.6, y - z * .5, 2.4, 2.4, '#ffffff'); txt(String(SECT[i].L.length), 17.3 + mw(`400 ${z}px Inter, "Helvetica Neue", Arial, sans-serif`, n) + 4, y, z * .55, 'rgba(255,255,255,.72)', 0, 500); } } c.globalAlpha = 1; }
  function drawProfile(ap) { c.globalAlpha = ap; avatar(355.5, 26, 9.8, true); lab('Miko', 342.5, 22.8, 9.5, 80, 2); lab(String(GS), 334, 32.6, 8, 40, 2);
    c.beginPath(); c.arc(339.6, 29.9, 3.5, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = .7; c.stroke(); txt('G', 339.6, 31.8, 4.6, '#ffffff', 1, 700); c.globalAlpha = 1; }
  // news (a new game, a new best): a dark slip that drops in at the top, the orb on it
  function drawNote(dt) { if (!note && NQ.length && homeT > .8) { note = NQ.shift(); note.t = 0; if (XB.note) dsnd('note'); } if (!note) return; note.t += dt; const k = note.t; if (k > 5.2) { note = null; return; }
    const sl = Math.min(eo(k / .4), eo((5.2 - k) / .4)), w = 150, h = 22, x = (LW - w) / 2, y = -h - 2 + sl * (h + 10); c.globalAlpha = .94; rr(x, y, w, h, 11); c.fillStyle = '#26292a'; c.fill(); c.globalAlpha = 1; c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = .5; c.stroke();
    orb(x + 11, y + 11, 7); txt(note.k, x + 22, y + 9, 5.5, '#ffc27a', 0, 600); fitTxt(note.line || (note.e ? note.e.name : '') + (note.s !== undefined ? '  ' + note.s : ''), x + 22, y + 17.5, 7.5, '#ffffff', w - 30); }
  const eo = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  // the home, drawn in full only while something moves; once it's still, its picture is kept and copied, and only the live bits drawn over it
  let layer = null, layerOK = false, dl = null;
  function drawHome() { const ap = clamp(homeT * 2.5, 0, 1), L = SECT[si].L; sel[si] = clamp(sel[si], 0, L.length - 1); const s = sel[si], e = L[s], dk = Math.min(1, lastDt * 10 || 1);
    secP = lerp(secP, si, dk); if (Math.abs(secP - si) < .002) secP = si; pos[si] = lerp(pos[si], s, Math.min(1, lastDt * 12 || 1)); if (Math.abs(pos[si] - s) < .002) pos[si] = s;
    const dv = si - secP, oy = dv * 46, ra = ap * clamp(1 - Math.abs(dv) * 1.6, 0, 1), sx = (1 - eo(homeT * 1.6)) * 60;
    const settled = homeT > 1 && secP === si && pos[si] === s && !dl && SC <= 6;
    if (settled && layerOK) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(layer, 0, 0); c.restore(); }
    else { for (let i = L.length - 1; i >= 0; i--) { const p = i - pos[si]; if (p <= 7 && p > -1.3) tcGet(L[i], i === s); }/* (made before the frame: they're drawn on its top left) */
      tPend = false; room();
      for (let i = L.length - 1; i >= 0; i--) { const p = i - pos[si]; if (p > 7) continue; const G = geo(p); tile(L[i], G[0] + sx * (1 + Math.max(0, p)), G[1] + oy, G[2], G[3], ra * clamp(1 + p * .7, 0, 1) * clamp((7 - p) / 1.5, 0, 1), i === s); }
      if (e) { const by = 184 + oy; c.globalAlpha = ra * .9; lab((s + 1) + ' of ' + L.length, X0 + .5, by, 7, 60, 0, 600);
        if (!e.set && !e.media && !e.user && !e.friend && !e.mk && !e.noScore && best(e)) lab('Best ' + best(e), X0 + W0, by, 7, 60, 2, 600); c.globalAlpha = 1; }
      drawSections(ap); drawProfile(ap);
      c.globalAlpha = ap; const pw = pad('ENTER', 'Select', 17.5, 206.5, '#d9822b'), pw2 = pad('C', 'Back', 17.5 + pw + 12, 206.5, '#c8362e'); pad('G', 'Guide', 17.5 + pw + pw2 + 24, 206.5, '#3a3d3b'); orb(357.6, 198, 8.6); c.globalAlpha = 1;
      if (settled && !tPend) { if (!layer || layer.width !== canvas.width || layer.height !== canvas.height) layer = off(canvas.width, canvas.height); const g = layer.getContext('2d'); g.clearRect(0, 0, layer.width, layer.height); g.drawImage(canvas, 0, 0); layerOK = true; } }
    // live: Miko standing in the user tile (Welcome only, moving with it), a download's bar, the clock, the news
    if (L === WEL) { const ui = WEL.indexOf(USER), p = ui - pos[si]; if (ui >= 0 && p > -1.4 && p < 6) { const G = geo(p), k = G[2] / W0, a = ra * clamp(1 + p * .7, 0, 1) * clamp((6 - p) / 1.5, 0, 1);
      if (a > .01) userStand(G[0] + sx * (1 + Math.max(0, p)) + G[2] * .74, G[1] + oy + G[3] + 7 * k, a, k); } }
    if (dl) { dl.t += lastDt; const i = L.indexOf(dl.e); if (i >= 0) { const G = geo(i - pos[si]), k = G[2] / W0, X = G[0] + 8 * k, Y = G[1] + oy + G[3] - 27 * k, w = G[2] - 16 * k, f = clamp(dl.t / 1.6, 0, 1);
        rr(X, Y, w, 5 * k, 2.5 * k); c.fillStyle = 'rgba(16,40,4,.55)'; c.fill(); rr(X, Y, Math.max(5 * k, w * f), 5 * k, 2.5 * k); c.fillStyle = '#ffffff'; c.fill(); lab('Downloading', X, Y - 3 * k, 6.5 * k, w, 0, 500); }
      if (dl.t > 1.6) { const it = dl.e; dl = null; if (!owned(it)) hs.owned.push(it.av); saveHs(); try { if (AV && AV.unlock) AV.unlock(it.av); } catch (err) { /* the editor shows it anyway */ } NQ.push({ k: 'Item unlocked', line: it.name }); unlock('shop'); redraw = true; } }
    c.globalAlpha = ap; lab(clk(), 345.5, 201, 7, 40, 2, 500); c.globalAlpha = 1; drawNote(lastDt); }
  // her avatar in the user tile: the 3D one (js/tv/avatar3d.js) where it has come, else the drawn Miko
  function userStand(x, y, a, k) { if (AV && AV.canvas) { const AS = Math.min(SC, 3); avLive = true; try { AV.setSize(Math.round(94 * AS), Math.round(118 * AS)); AV.update(lastDt); } catch (err) { /* keep the last picture */ } const cv = AV.canvas, h = 118 * k, w = h * .8; faces();/* (one size, the focused tile's: drawn smaller as it goes back; her feet at 90%) */
      c.globalAlpha = a; c.imageSmoothingEnabled = true; c.drawImage(FACE.dk, x - 30 * k, y - 5 * k, 60 * k, 10 * k); c.drawImage(cv, x - w / 2, y - h * .9, w, h); c.imageSmoothingEnabled = false; c.globalAlpha = 1; return; }
    mikoStand(x, y, a, k * .98); }
  // the clock: the town's hour (daytime.js) where there's a town, else the real one
  let DTM = null; import('./daytime.js').then(m => { DTM = m; }).catch(() => {});
  const clk = () => { try { if (DTM && !host.noTown) return DTM.fmtClock(DTM.CLK.h); } catch (e) { /* the real one */ } const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  // ---- a game's title: its studio, name, line, keys and best, over its cover (or its own live picture, attract)
  function drawTitle() { const e = cur, k = eo(titleT * 3); easeTint(e, lastDt);
    const live = e.attract && e.init; if (live) { c.save(); e.attract(lastDt); c.restore(); const g = c.createLinearGradient(0, 0, LW * .75, 0); g.addColorStop(0, 'rgba(4,5,14,.86)'); g.addColorStop(.6, 'rgba(4,5,14,.35)'); g.addColorStop(1, 'rgba(4,5,14,0)'); c.fillStyle = g; c.fillRect(0, 0, LW, LH); }
    else { tinted(1); skyline(.3); flies(.6); const x = 22, y = 46 + (1 - k) * 8, w = 172, h = 100; c.globalAlpha = k; shadowSpr(x, y, w, h, 1.6); art(e, x, y, w, h, 10); rr(x, y, w, h, 10); c.strokeStyle = 'rgba(243,234,216,.16)'; c.lineWidth = .5; c.stroke(); }
    const tx = live ? 24 : 210, mx = live ? 200 : LW - tx - 14; c.globalAlpha = k;
    caps(studioName(e.studio) || 'DOGBOX 360', tx, 58, 5.4, GOLD, 0, 2); { const h0 = e.logo ? e.logo(-999, -999, 100, 0) : 0; if (h0) { const lw = Math.min(mx, 150, 26 * 100 / h0); e.logo(tx + lw / 2, 74, lw, 1); } else fitSerif(e.name, tx, 80, live ? 24 : 20, CREAM, mx); }/* (the game's own logo stands for its name) */ txt(e.desc, tx, 93, 6.8, MUTED, 0, 400);
    let yy = 114; for (const [kk, w] of e.keys) { keyLine(kk, w, tx, yy); yy += 13; } if (!e.noScore) { caps('BEST', tx, yy + 8, 5, FAINT, 0, 2); serif(String(best(e)), tx, yy + 23, 15, best(e) ? GOLD : MUTED); }
    c.globalAlpha = k * (e.init ? .75 + .25 * Math.sin(t * 3) : .35); pill('ENTER  PLAY', LW - 18 - 56, 180, 56, 12, true, false); c.globalAlpha = 1; }
  function panel(title, a, b, keys) { c.fillStyle = 'rgba(4,5,12,.6)'; c.fillRect(0, 0, LW, LH); const x = 94, y = 54, w = 196, h = 108; shadowSpr(x, y, w, h, 1.4); rr(x, y, w, h, 10); c.fillStyle = 'rgba(16,20,40,.95)'; c.fill();
    rr(x, y, w, h, 10); c.strokeStyle = 'rgba(243,234,216,.14)'; c.lineWidth = .5; c.stroke();
    serif(title, LW / 2, y + 30, 18, CREAM, 1); if (a) serif(a, LW / 2, y + 52, 14, CREAM, 1); if (b) caps(b, LW / 2, y + 66, 6, newHi ? GOLD : MUTED, 1, 2);
    if (keys) { let tw = 0; for (let i = 0; i < keys.length; i += 2) tw += mw(FONTS.chip || '600 6px "Josefin Sans"', keys[i], 1) + 8 + 5 + mw('600 6px "Josefin Sans", "Gill Sans", sans-serif', keys[i + 1].toUpperCase(), 1) + 14; let kx = LW / 2 - tw / 2 + 7;
      for (let i = 0; i < keys.length; i += 2) kx += keyLine(keys[i], keys[i + 1], kx, y + 90, MUTED) + 5; } }
  function draw(focused) { if (redraw) layerOK = false; c.setTransform(SC, 0, 0, SC, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1;
    if (state === 'standby') drawStandby(focused); else if (state === 'boot') drawBoot(); else if (state === 'home') { if (ov !== 'editor') drawHome(); }/* (the editor covers it, and sizes the avatar its own way) */
    else if (mode === 'intro') { if (drawIntro(c, cur.studio, introT)) { mode = 'title'; titleT = 0; c.fillStyle = '#000'; c.fillRect(0, 0, LW, LH); } }
    else if (mode === 'title') drawTitle();
    else { c.save(); if (shake > 0 && cfg.shake) c.translate(R(-2, 2) * Math.min(1, shake * 4), R(-2, 2) * Math.min(1, shake * 4)); pDrew = false; cur.draw(); if (!pDrew) drawParts(); drawFloats(lastDt, cur === quay ? quay.cam : 0); c.restore();
      if (mode === 'pause') panel('Paused', '', '', focused && !GD.on && !ov ? ['P', 'resume', 'C', 'home'] : null); else if (mode === 'over') panel(cur.overTitle || 'Game over', String(cur.score), newHi ? 'NEW BEST' : 'BEST ' + best(cur), overT > .6 ? ['ENTER', 'again', 'C', 'home'] : null); }
    if (state === 'home' || state === 'game') { drawOv(); drawGuide(lastDt); } drawToast(lastDt); }
  let lastDt = 0;
  // ---- achievements as the old toast: a dark capsule rising at the bottom, the orb, what was earned and its score
  function drawToast(dt) { if (!toast && TQ.length && (state === 'home' || state === 'game')) { toast = { a: TQ.shift(), t: 0 }; dsnd('ach'); } if (!toast) return; toast.t += dt; const k = toast.t; if (k > 4.6) { toast = null; return; }
    const sl = Math.min(eo(k / .35), eo((4.6 - k) / .35)), w = 172, h = 26, x = (LW - w) / 2, y = LH - 6 - h * sl; c.globalAlpha = .95 * clamp(sl * 3, 0, 1); rr(x, y, w, h, h / 2); c.fillStyle = '#1f2221'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = .5; c.stroke(); orb(x + 13, y + 13, 8.5); txt('Achievement unlocked', x + 27, y + 10.5, 5.8, '#ffc27a', 0, 600); fitTxt(toast.a.g + 'G  ' + toast.a.name, x + 27, y + 20, 7.6, '#ffffff', w - 36); c.globalAlpha = 1; }
  // ---- the guide (G): a blade from the left over whatever's on, her picture, the clock, a short menu
  const GD = { on: false, t: 0, sel: 0 }, GIT = ['Home', 'Achievements', 'Friends', 'Marketplace', 'Profile', 'Turn off'];
  let ov = null, ovS = 0, ovL = [], bladeC = null, bladeS = 0;
  function blade() { const BS = Math.min(SC, 6); if (bladeC && bladeS === BS) return bladeC; bladeS = BS; const w = 128, o = off(Math.ceil(140 * BS), Math.ceil(LH * BS)), g = o.getContext('2d'); g.scale(BS, BS);
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8 * BS; g.shadowOffsetX = 2 * BS; const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#3c403e'); gr.addColorStop(1, '#2a2d2c'); g.fillStyle = gr; g.fillRect(0, 0, w, LH); g.restore();
    const hd = g.createLinearGradient(0, 0, 0, 46); hd.addColorStop(0, '#e08a2a'); hd.addColorStop(1, '#9a5212'); g.fillStyle = hd; g.fillRect(0, 0, w, 46); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, 46, w, .6); g.fillRect(w - .6, 0, .6, LH); return bladeC = o; }
  function drawGuide(dt) { GD.t = clamp(GD.t + (GD.on ? dt : -dt) * 7, 0, 1); if (GD.t <= 0) return; const k = eo(GD.t), x0 = -140 * (1 - k);
    c.globalAlpha = .4 * k; rect(0, 0, LW, LH, '#000'); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.drawImage(blade(), x0, 0, 140, LH); c.imageSmoothingEnabled = false;
    avatar(x0 + 21, 23, 12, true); lab('Miko', x0 + 39, 21.5, 9.5, 54, 0, 600); gcoin(x0 + 42, 30.6, 2.8); lab(String(GS), x0 + 47, 33.2, 7, 40, 0, 500); lab(clk(), x0 + 121, 13, 6.5, 30, 2, 500);
    for (let i = 0; i < GIT.length; i++) { const y = 68 + i * 17, on = i === GD.sel; if (on) { rr(x0 + 6, y - 11, 116, 15, 3); c.fillStyle = '#d9822b'; c.fill(); } txt(GIT[i], x0 + 14, y, 8.5, on ? '#ffffff' : '#dfe3df', 0, on ? 600 : 500); }
    const pw = pad('ENTER', 'Select', x0 + 10, 206.5, '#d9822b'); pad('G', 'Close', x0 + 10 + pw + 10, 206.5, '#5c605e'); }
  function guide(on) { if (on === GD.on) return; GD.on = on; redraw = true; if (on) { GD.sel = 0; if (state === 'game' && mode === 'play') { mode = 'pause'; for (const k in held) held[k] = false; } unlock('guide'); dsnd('gopen'); } else dsnd('gclose'); }
  function goSect(n) { const i = SECT.findIndex(x => x.name === n); if (i < 0) return; if (state === 'game') goHome(); si = i; pos[si] = sel[si]; }
  function guideKey(code) { const UP = code === 'ArrowUp' || code === 'KeyW', DN = code === 'ArrowDown' || code === 'KeyS';
    if (UP || DN) { const n = clamp(GD.sel + (DN ? 1 : -1), 0, GIT.length - 1); dsnd(n === GD.sel ? 'edge' : 'move'); GD.sel = n; return; }
    if (code === 'Backspace' || code === 'KeyG') { guide(false); return; }
    if (!isGo(code)) return; const it = GIT[GD.sel]; GD.on = false; dsnd('ok');
    if (it === 'Home') goSect('Welcome'); else if (it === 'Friends') goSect('Friends'); else if (it === 'Marketplace') goSect('Marketplace');
    else if (it === 'Achievements') openOv('ach'); else if (it === 'Profile') openProfile(); else if (it === 'Turn off') { if (state === 'game') goHome(); state = 'standby'; } }
  // ---- the sheets over the dashboard: the achievements, the profile picture; the avatar editor (avatar3d.js) draws its own
  function openOv(k) { ov = k; ovS = 0; redraw = true; if (k === 'ach') ovL = ACH.slice().sort((a, b) => (+hs.ach[b.id] || 0) - (+hs.ach[a.id] || 0)); }
  const PICS3 = () => [1, 2, 3].filter(v => (v !== 1 || AVC) && (v !== 2 || (AV && AV.profilePic))), PNAME = { 1: 'Photo', 2: 'Avatar', 3: 'Drawn' };
  function openProfile() { if (AV && AV.openEditor) { try { AV.openEditor(); ov = 'editor'; GD.on = false; redraw = true; return; } catch (e) { /* the small one */ } } openOv('prof'); ovS = Math.max(0, PICS3().indexOf(cfg.pic)); }
  function closeOv() { if (ov === 'editor') { try { AV.closeEditor(); } catch (e) { /* closed */ } userV++; } ov = null; dsnd('back'); redraw = true; }
  function ovKey(code) { const LFT = code === 'ArrowLeft' || code === 'KeyA', RGT = code === 'ArrowRight' || code === 'KeyD', UP = code === 'ArrowUp' || code === 'KeyW', DN = code === 'ArrowDown' || code === 'KeyS';
    if (ov === 'editor') { let r; try { r = AV.editorKey(code); } catch (e) { r = 'close'; } if (r === 'close') { ov = null; userV++; dsnd('back'); } else if (r) dsnd(code === 'Enter' || code === 'Space' ? 'ok' : 'move'); return; }
    if (code === 'Backspace') { closeOv(); return; }
    if (ov === 'ach') { if (UP || DN) { const n = clamp(ovS + (DN ? 1 : -1), 0, Math.max(0, ovL.length - 8)); dsnd(n === ovS ? 'edge' : 'move'); ovS = n; } else if (isGo(code)) closeOv(); return; }
    if (ov === 'prof') { const P = PICS3(); if (LFT || RGT) { const n = clamp(ovS + (RGT ? 1 : -1), 0, P.length - 1); dsnd(n === ovS ? 'edge' : 'move'); ovS = n; } else if (isGo(code)) { cfg.pic = P[ovS]; saveHs(); userV++; dsnd('ok'); ov = null; redraw = true; } } }
  function sheet(x, y, w, h) { rr(x, y, w, h, 6); c.fillStyle = '#2a2d2c'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = .5; c.stroke(); c.save(); rr(x, y, w, h, 6); c.clip(); rect(x, y, w, 27, '#3a3e3c'); rect(x, y + 27, w, .6, '#d9822b'); c.restore(); }
  function drawOv() { if (!ov) return; if (ov !== 'editor') { c.globalAlpha = .55; rect(0, 0, LW, LH, '#000'); c.globalAlpha = 1; }
    if (ov === 'editor') { try { AV.update(lastDt); AV.drawEditor(c, LW, LH, SC); } catch (e) { /* nothing to show */ } return; }
    const x = 54, y = 16, w = 276, h = 184; sheet(x, y, w, h);
    if (ov === 'ach') { txt('Achievements', x + 12, y + 18, 10, '#ffffff', 0, 600); const got = ACH.filter(a => hs.ach[a.id]).length; gcoin(x + w - 44, y + 14.6, 3.4); txt(String(GS), x + w - 38.5, y + 17.4, 7.5, '#ffffff', 0, 600); txt(got + ' of ' + ACH.length, x + w - 52, y + 17.4, 6.5, '#b8beb9', 2, 500);
      for (let i = 0; i < 8; i++) { const a = ovL[ovS + i]; if (!a) break; const yy = y + 32 + i * 17, on = !!hs.ach[a.id]; rr(x + 8, yy, w - 18, 15, 2); c.fillStyle = on ? 'rgba(217,130,43,.2)' : 'rgba(255,255,255,.04)'; c.fill();
        if (on) orb(x + 17, yy + 7.5, 5.2); else { rr(x + 12.2, yy + 2.7, 9.6, 9.6, 2); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = .6; c.stroke(); }
        txt(a.name, x + 27, yy + 6.6, 6.6, on ? '#ffffff' : '#9aa09b', 0, 600); fitTxt(a.desc, x + 27, yy + 12.8, 5.3, on ? '#cfd6cf' : '#7d837e', w - 76); txt(a.g + 'G', x + w - 16, yy + 9.8, 7, on ? '#ffffff' : '#7d837e', 2, 600); }
      if (ovL.length > 8) rect(x + w - 6, y + 32 + (ovS / (ovL.length - 8)) * 120, 1.6, 16, 'rgba(255,255,255,.4)');
      pad('C', 'Back', x + 10, y + h + 0, '#c8362e'); return; }
    txt('Profile picture', x + 12, y + 18, 10, '#ffffff', 0, 600); const P = PICS3(), n = P.length, sz = 54, gap = 20, x1 = x + w / 2 - (n * sz + (n - 1) * gap) / 2, keep = cfg.pic;
    for (let i = 0; i < n; i++) { const xx = x1 + i * (sz + gap), yy = y + 50; cfg.pic = P[i]; avatar(xx + sz / 2, yy + sz / 2, sz / 2, true); cfg.pic = keep;
      if (i === ovS) { rr(xx - 3, yy - 3, sz + 6, sz + 6, 8); c.strokeStyle = '#ffc27a'; c.lineWidth = 1.4; c.stroke(); } txt(PNAME[P[i]], xx + sz / 2, yy + sz + 15, 7.5, i === ovS ? '#ffffff' : '#b8beb9', 1, 600); }
    const pw = pad('ENTER', 'Choose', x + 10, y + h - 8, '#d9822b'); pad('C', 'Back', x + 10 + pw + 12, y + h - 8, '#c8362e'); }
  function end() { if (mode !== 'play') return; mode = 'over'; overT = 0; newHi = !cur.noScore && cur.score > best(cur); if (newHi) { hs[cur.id] = cur.score; saveHs(); NQ.push({ k: 'New best', e: cur, s: cur.score }); } if (newHi) rec('shared/best', .45, SFX.over); else SFX.over(); synth.music.stop(); for (const k in held) held[k] = false; if (newHi) unlock(cur.id + '.best'); if (cur.id === 'pool' && /got out/i.test(cur.overTitle || '')) unlock('pool.out'); }
  function play() { if (!cur.init) return; for (const k in held) held[k] = false; clearParts(); shake = 0; cur.overTitle = ''; cur.init(); mode = 'play'; SFX.ok(); const r = hs.recent, i = r.indexOf(cur.id); if (i >= 0) r.splice(i, 1); r.unshift(cur.id); r.length = Math.min(r.length, 6); saveHs(); unlock(cur.id + '.play'); }
  function launch(e) { if (e.set) { if (e.id === 'theme') { cfg.theme = cfg.theme % 4 + 1; unlock('theme'); } else cfg[e.id] = cfg[e.id] ? 0 : 1; saveHs(); dsnd('ok'); return; }
    if (e.user) { dsnd('ok'); openProfile(); return; }
    if (e.friend) { dsnd('ok'); NQ.push({ k: e.name, line: e.say }); unlock('friend'); return; }
    if (e.mk) { if (owned(e)) { dsnd('ok'); openProfile(); } else if (!dl) { dl = { e, t: 0 }; dsnd('ok'); } return; }
    if (e.media) { dsnd('ok'); if (host.tune) host.tune(e.ch); return; }
    avFree(); cur = e; state = 'game'; load(e); dsnd('ok'); if (cfg.intro && e.studio && STUDIOS[e.studio]) { mode = 'intro'; introT = 0; synth.sting(STUDIOS[e.studio].sting); } else { mode = 'title'; titleT = 0; } }
  let thumbsAsked = false; const askThumbs = () => { if (thumbsAsked) return; thumbsAsked = true; for (const e of [...LIST, ...MEDIA]) pic(thumbOf(e)); };
  function goHome() { if (cur && cur.exit && cur.init) cur.exit(); synth.stopAll(); state = 'home'; ext = null; cur = null; homeT = 1; welcome(); gscore(); redraw = true; for (const k in held) held[k] = false; }
  const NAV = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter', 'Backspace', 'KeyP', 'ShiftLeft', 'ShiftRight', 'KeyZ']);
  const isGo = k => k === 'Enter' || k === 'Space';
  function homeKey(code) { const L = SECT[si].L, n = L.length, s0 = sel[si], t0 = si, LFT = code === 'ArrowLeft' || code === 'KeyA', RGT = code === 'ArrowRight' || code === 'KeyD', UP = code === 'ArrowUp' || code === 'KeyW', DN = code === 'ArrowDown' || code === 'KeyS';
    if (LFT || RGT) { sel[si] = clamp(sel[si] + (RGT ? 1 : -1), 0, n - 1); if (sel[si] === s0) dsnd('edge'); }
    else if (UP || DN) { si = clamp(si + (DN ? 1 : -1), 0, SECT.length - 1); if (si === t0) dsnd('edge'); else { dsnd('row'); pos[si] = sel[si]; } }
    else if (isGo(code)) { if (L[sel[si]]) launch(L[sel[si]]); return; }
    else if (code === 'Backspace') { state = 'standby'; dsnd('back'); return; }
    if (sel[si] !== s0 && si === t0) dsnd('move');
    if (si !== t0 || sel[si] !== s0) { const f = SECT[si].L[sel[si]]; if (f && f.studio && STUDIOS[f.studio]) synth.stingLoad(STUDIOS[f.studio].sting); } }/* (the focused game's studio instrument decoded before its intro) */

  return {
    names: LIST.map(e => e.name), ids: LIST.map(e => e.id), list: LIST, kit: KIT,
    get level() { return state === 'standby' ? 0 : state === 'game' ? 2 : 1; }, get ext() { return ext; }, get state() { return state + (state === 'home' ? ':' + SECT[si].name + ':' + sel[si] : state === 'game' ? ':' + cur.id + ':' + mode : ''); },
    get playing() { return state === 'game' && mode === 'play'; }, get dither() { return !!cfg.dither; },
    resize(s) { const w = Math.round(LW * s), h = Math.round(LH * s); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; skyC = null; } SC = w / LW; redraw = true; },
    // true: the picture changed (home.js uploads the texture only then)
    update(dt, focused) { dt = clamp(+dt || 0, 0, .05); lastDt = dt; frame++; synth.tick(); if (focused !== focusedNow) { focusedNow = focused; redraw = true; }
      /* (2026-12-26, the owner: music for the main menu of every game) the title, the pause and the last score have the game's own title loop (tv/titles.js); the play has its own */
      const tt = state === 'game' && focused && (mode === 'title' && titleT > .25 || mode === 'pause' || mode === 'over' && overT > 1.4);
      if (tt) synth.music.play(titleSong(cur.id)); else if (synth.music.on && (!(state === 'game' && mode === 'play' && focused) || wasTT)) synth.music.stop(); wasTT = tt;
      if (state === 'game' && !focused && mode === 'play') { mode = 'pause'; redraw = true; for (const k in held) held[k] = false; }
      const frozen = state === 'game' && (mode === 'pause' || (!focused && mode !== 'title' && mode !== 'intro'));
      const live = GD.on || GD.t > 0 || ov || toast || TQ.length; if (frozen && !live) { if (!redraw) return false; lastDt = 0; draw(focused); redraw = false; return true; }
      if (frozen) { lastDt = dt; t += dt; draw(focused); redraw = false; return true; }
      if (!focused && (frame & 1) && !redraw) return false;/* idling in the room: half rate */
      if (!focused) dt *= 2; lastDt = dt; t += dt; shake = Math.max(0, shake - dt);
      if (state === 'boot') { askThumbs(); bootT += dt; if (bootT > BOOT) { state = 'home'; homeT = 0; } } else if (state === 'home') homeT += dt;
      else if (state === 'game') { if (mode === 'play') { cur.step(dt); stepParts(dt); } else if (mode === 'over') { overT += dt; stepParts(dt); } else if (mode === 'title') titleT += dt; else if (mode === 'intro') introT += dt; }
      draw(focused); redraw = false; return true; },
    key(code, down) { if (ext) return false;
      if (state === 'standby') { if (down && isGo(code)) { state = 'boot'; bootT = 0; dsnd('boot'); return true; } return false; }
      if ((state === 'home' || state === 'game') && (code === 'KeyG' || GD.on || ov)) { if (!down) return true; redraw = true;/* (the guide, and the sheets over the dashboard: theirs, every key) */
        if (GD.on) guideKey(code); else if (ov) { if (code === 'KeyG' && ov !== 'editor') { ov = null; guide(true); } else ovKey(code); } else guide(true); return true; }
      const playing = state === 'game' && mode === 'play'; if (!playing && !NAV.has(code)) return false; if (!down) { held[code] = false; return true; } redraw = true;
      if (state === 'boot') { if (isGo(code) && bootT > .3) { state = 'home'; homeT = 0; } return true; }
      if (state === 'home') { homeKey(code); return true; }
      if (code === 'Backspace') { dsnd('back'); goHome(); return true; }
      if (mode === 'intro') { if (isGo(code) && introT > .15) { mode = 'title'; titleT = 0; } return true; }
      if (mode === 'title') { if (isGo(code)) play(); return true; }
      if (mode === 'pause') { if (isGo(code) || code === 'KeyP') { mode = 'play'; SFX.move(); } return true; }
      if (mode === 'over') { if (isGo(code) && overT > .6) play(); return true; }
      if (code === 'KeyP' || code === 'Enter') { mode = 'pause'; SFX.move(); for (const k in held) held[k] = false; return true; }
      held[code] = true; if (cur.press) cur.press(code); return true; },
    // one step out: a game → the dashboard → standby; false when there is nothing left to step out of
    back() { redraw = true; if (ov === 'editor') { ovKey('KeyC'); return true; } if (ov) { closeOv(); return true; } if (GD.on) { guide(false); return true; } if (state === 'game') { dsnd('back'); goHome(); return true; }
      if (state === 'home' || state === 'boot') { state = 'standby'; dsnd('back'); return true; } return false; },
    // the set went off, or Miko left the flat: a game in progress is let go (its 3D picture and scene with it)
    sleep() { if (state === 'game') goHome(); synth.stopAll(); },
    exitExt() { if (ext) goHome(); },
    get cur() { return cur; },
    open(id, o = {}) { const e = BYID[id]; if (e) { state = 'home'; for (let i = 0; i < SECT.length; i++) { const j = SECT[i].L.indexOf(e); if (j >= 0 && SECT[i].L !== WEL) { si = secP = i; sel[i] = pos[i] = j; break; } } const ci = cfg.intro; if (o.intro === false) cfg.intro = 0; launch(e); cfg.intro = ci; redraw = true; } return e ? (e.loading || Promise.resolve()) : null; },/* (for tests and the harness) */
  };
}
