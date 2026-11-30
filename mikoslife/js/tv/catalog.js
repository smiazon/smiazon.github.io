// ============================================================================
//  Fanal's catalogue of the games that load on demand: name, line, keys, studio, look and a cover (drawn here, flat, in a 96×56 box, so
//  the home screen can show them before any game code is loaded); `mod` loads the game and `make` names its factory.
//
//  THE GAME CONTRACT (what a game is, for anyone adding one)
//  1. A module in js/tv/ (g_<id>.js) exports a factory, export function <make>(K) { ...; return game; }. It is called once, the first
//     time the game is opened, and the object it returns is merged into its catalogue entry. Build nothing at import time.
//  2. The game object: init() starts or restarts a round (build the scene the first time); step(dt) advances while playing (dt ≤ 0.05);
//     draw() paints the whole picture into K.c; press(code) (optional) a key went down; exit() (optional) frees everything when the
//     player leaves (S.free() for a 3D stage); score (a number), lives (optional, 0..3), overTitle (optional, the game-over title);
//     attract(dt) (optional) paints a live background behind its title screen; noScore: true for a game with no score.
//     End a round with K.end(): the console shows the card, keeps the best (K.hs[id]) and tells the home screen about a new best.
//  3. K, the console's kit, the same in the flat and in the harness: c (the 2D context, scaled: draw in 384×216 units), LW, LH, t, dt,
//     hd (true in X HD), cfg, hs; drawing rect, disc, txt (Inter), serif (Fraunces italic, names), caps (Josefin caps, labels), glow,
//     off(w, h), hud(score, mid, lives, best), banner(title, k, sub); juice spark, burst (the console draws them over the game, or where the game calls drawParts()), float, shake (K.shake = .3), blink(f);
//     input H(code), hx(), hy(); maths R, RI, clamp, lerp, hash; sprites miko(x, y, frame, flip, pose), bone, heart; sound SFX (the
//     console's blips: move ok back jump jump2 land bone gold hit level over bark stun plop reel snap heart), tone, hiss, and sfx, the
//     synth (js/tv/sfx.js: tone noise kick snare hat pluck chord step hit coin drone, sfx.music.play(song) / stop()); end().
//  4. The look: a 3D game makes its scene with stage({ look: 'modern' | 'retro', fog, light, ... }) from gfx.js (read its header) and
//     calls S.draw(K) in draw(); 'modern' is lit, smooth, shadowed and glowing, sharp in HD; 'retro' is the PS1 picture. A 'flat2d'
//     game just draws with K. Build with LP() (ps1.js), mikoMesh(S.mat({ vc: true })) for Miko, psTex(kind) for textures.
//  5. The entry, below: id, name, desc (a few plain words), keys ([['KEY', 'word'], ...]), mod, make, studio (a key of STUDIOS in
//     studios.js: tuque, mikomori, pigeon, truffe, moonbark, redfawn, miko8), look, cover() (96×56, K's helpers), tint (optional
//     ['#a', '#b'] for the home screen's background; otherwise it is taken from the cover). New ids show as "New game" on the home.
//  6. Test one alone, without the town: http://localhost:8765/tv/harness.html?game=<id> (&hd=1 full window, &intro=0, &mute=1).
//  Copy on screen: plain, a few words, no emoji, no em dashes. Pool everything a frame would allocate.
// ============================================================================
/* the Montréal games each keep their entry (cover included) in their own c_<id>.js, so their authors never edit this file */
import { entry as e_silo } from './c_silo.js';
import { entry as e_habitat } from './c_habitat.js';
import { entry as e_souterrain } from './c_souterrain.js';
import { entry as e_traite } from './c_traite.js';
import { entry as e_verglas } from './c_verglas.js';
import { entry as e_expo } from './c_expo.js';
import { entry as e_bells } from './c_bells.js';
import { entry as e_deadwinter } from './c_deadwinter.js';
import { entry as e_ruelle } from './c_ruelle.js';
import { entry as e_bigo } from './c_bigo.js';
import { coverFx, COVERFX, drawLogo } from './logo.js';
import { paintCover } from './covers.js';
const TAU = Math.PI * 2;
export function catalog(K, group) { const { c, rect, disc, hash } = K;
  const sky = (a, b, d) => { const g = c.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, 96, 56); if (d) for (let i = 0; i < 14; i++) rect(hash(i * 7) * 96, hash(i * 3) * 24, .8, .8, 'rgba(240,236,255,.7)'); };
  const poly = (col, ...p) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  const lamp = (x, y) => { K.glow(x, y, 9, .6); rect(x - .5, y, 1, 56 - y, '#141220'); disc(x, y, 1.6, '#ffe2a0'); };
  const PS = [
    { id: 'mini', name: "Miko's Life Mini", desc: 'The Old Port, small', keys: [['ARROWS', 'walk'], ['SHIFT', 'run'], ['T', 'time'], ['M', 'music']], mod: () => import('../tvworld.js'), make: 'mini', studio: 'tuque', look: 'modern', noScore: true, town: true,
      cover() { const g = c.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, '#1c1838'); g.addColorStop(.6, '#5a3a6a'); g.addColorStop(1, '#e8806a'); c.fillStyle = g; c.fillRect(0, 0, 96, 56); disc(70, 30, 4, '#ffb070');
        c.fillStyle = '#32323c'; c.beginPath(); c.moveTo(36, 56); c.lineTo(46, 34); c.lineTo(50, 34); c.lineTo(60, 56); c.fill(); for (const [x, w, h, col] of [[0, 20, 34, '#a86a5a'], [20, 18, 24, '#c4a888'], [58, 16, 26, '#8e929c'], [74, 22, 38, '#b8805c']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, 56); c.lineTo(x, 56 - h); c.lineTo(x + w, 56 - h + 3); c.lineTo(x + w, 56); c.fill(); for (let yy = 56 - h + 6; yy < 52; yy += 7) for (let xx = x + 3; xx < x + w - 3; xx += 6) rect(xx, yy, 2, 3, hash(xx * 7 + yy) < .4 ? '#ffd890' : '#232a3a'); }
        c.fillStyle = '#b07a4a'; c.beginPath(); c.moveTo(45, 50); c.lineTo(51, 47); c.lineTo(52, 43); c.lineTo(47, 44); c.fill(); rect(47, 42, 4, 1.5, '#d8343c'); } },
    { id: 'caleche', name: 'Calèche', desc: 'Fares through the old town', keys: [['ARROWS', 'drive']], mod: () => import('./g_caleche.js'), make: 'caleche', studio: 'mikomori', look: 'modern',
      cover() { sky('#0c1030', '#3a3466', 1); poly('#2a2a40', 0, 56, 0, 30, 18, 26, 30, 30, 44, 22, 60, 28, 76, 20, 96, 26, 96, 56); for (let i = 0; i < 12; i++) rect(6 + i * 7.5, 34 + (i % 3) * 4, 2, 3, '#ffd890');
        poly('#5a5662', 0, 56, 30, 40, 66, 40, 96, 56); lamp(22, 28); lamp(78, 26); poly('#3a2418', 40, 46, 58, 46, 60, 38, 42, 38); rect(44, 34, 12, 4, '#7a2a2a'); disc(44, 47, 4, '#1a1418'); disc(57, 47, 4, '#1a1418'); poly('#e8e0d0', 60, 46, 70, 46, 72, 38, 76, 34, 72, 33, 66, 38, 60, 40); } },
    { id: 'pigeons', name: 'Pigeon Square', desc: 'Herd the flock home', keys: [['ARROWS', 'run'], ['SPACE', 'bark']], mod: () => import('./g_pigeons.js'), make: 'pigeons', studio: 'pigeon', look: 'modern',
      cover() { sky('#2a3058', '#8a7a8a'); poly('#7a7480', 0, 56, 0, 34, 96, 34, 96, 56); for (let y = 36; y < 56; y += 5) rect(0, y, 96, .5, 'rgba(0,0,0,.15)');
        c.strokeStyle = '#e8b664'; c.lineWidth = 1; c.beginPath(); c.ellipse(70, 46, 14, 5, 0, 0, TAU); c.stroke();
        for (let i = 0; i < 9; i++) { const x = 12 + hash(i * 5) * 70, y = 38 + hash(i * 9) * 14; disc(x, y, 2.6, '#8a8ea0'); disc(x + 2, y - 2, 1.4, '#6a6e80'); rect(x + 3, y - 2, 1, .8, '#e8a83a'); }
        for (let i = 0; i < 4; i++) { const x = 20 + i * 18, y = 10 + hash(i) * 10; poly('#cfd2dc', x, y, x + 5, y - 3, x + 2, y, x + 5, y + 3); } poly('#c8703a', 14, 50, 26, 50, 28, 44, 16, 44); disc(28, 43, 3, '#c8703a'); rect(26, 39, 5, 2, '#d8343c'); } },
    { id: 'skate', name: 'Quai Skate', desc: 'Lines along the old quay', keys: [['SPACE', 'ollie'], ['ARROWS', 'tricks']], mod: () => import('./g_skate.js'), make: 'skate', studio: 'moonbark', look: 'modern',
      cover() { sky('#0a0c24', '#2a2a5a', 1); disc(76, 12, 5, '#f4f0dc'); poly('#1a2a4a', 0, 40, 96, 40, 96, 56, 0, 56); poly('#4a4658', 0, 44, 96, 40, 96, 56, 0, 56); poly('#6a6474', 30, 44, 60, 41, 60, 38, 30, 41);
        c.strokeStyle = '#c0c4cc'; c.lineWidth = .8; c.beginPath(); c.moveTo(62, 36); c.lineTo(94, 33); c.stroke(); poly('#2a2026', 38, 22, 52, 20, 52, 22, 38, 24); disc(40, 24.5, 1.2, '#e8e0d0'); disc(50, 22.5, 1.2, '#e8e0d0');
        poly('#c8703a', 40, 18, 50, 16, 50, 11, 40, 13); disc(51, 11, 3, '#c8703a'); rect(49, 7, 5, 2, '#d8343c'); for (let i = 0; i < 5; i++) rect(20 + i * 3, 30 - i, 6, .5, 'rgba(255,255,255,.35)'); } },
    { id: 'plow', name: 'Snow Plow', desc: 'Clear every street', keys: [['ARROWS', 'slide'], ['SPACE', 'retry']], mod: () => import('./g_plow.js'), make: 'plow', studio: 'redfawn', look: 'modern',
      cover() { sky('#1a2a4a', '#5a6a8a'); for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { const s = hash(x * 7 + y * 13); rect(4 + x * 10, 6 + y * 10, 9, 9, s < .2 ? '#3a3c4a' : s < .62 ? '#eef2fa' : '#5a5e6c'); }
        poly('#f0a020', 44, 30, 56, 30, 56, 40, 44, 40); poly('#c8c8d0', 42, 40, 58, 40, 59, 43, 41, 43); rect(47, 26, 6, 4, '#2a3a5a'); disc(50, 25, 1.5, '#ff8a2a'); for (let i = 0; i < 20; i++) disc(hash(i * 3) * 96, hash(i * 11) * 56, .6, '#fff'); } },
    { id: 'lighthouse', name: 'Lighthouse', desc: 'Light the boats home', keys: [['LEFT RIGHT', 'turn'], ['SPACE', 'flare']], mod: () => import('./g_lighthouse.js'), make: 'lighthouse', studio: 'mikomori', look: 'modern',
      cover() { sky('#05081a', '#162244', 1); poly('#0c1e3c', 0, 30, 96, 30, 96, 56, 0, 56); c.fillStyle = 'rgba(255,230,160,.22)'; c.beginPath(); c.moveTo(18, 18); c.lineTo(96, 8); c.lineTo(96, 34); c.closePath(); c.fill();
        poly('#d8d0c0', 14, 46, 22, 46, 20, 20, 16, 20); rect(14, 28, 8, 3, '#b83a3a'); rect(15, 37, 7, 3, '#b83a3a'); K.glow(18, 18, 10, .9); disc(18, 18, 2, '#fff2c0'); poly('#1a1a24', 0, 56, 0, 44, 28, 46, 34, 56);
        poly('#3a3040', 66, 30, 84, 30, 80, 34, 68, 34); rect(73, 24, 1, 6, '#3a3040'); disc(70, 31, .8, '#ffd890'); } },
    { id: 'bagel', name: 'Bagel Oven', desc: 'Bake to the beat', keys: [['ARROWS', 'bake']], mod: () => import('./g_bagel.js'), make: 'bagel', studio: 'truffe', look: 'retro',
      cover() { sky('#1a0e0a', '#3a1c10'); c.fillStyle = '#5a3020'; c.beginPath(); c.arc(48, 56, 40, Math.PI, TAU); c.fill(); c.fillStyle = '#140806'; c.beginPath(); c.arc(48, 56, 26, Math.PI, TAU); c.fill();
        K.glow(48, 50, 30, .8); for (let i = 0; i < 7; i++) disc(30 + i * 6, 52 - (i % 2) * 2, 1.4, '#ff8a2a'); for (const [x, y] of [[22, 20], [48, 12], [74, 20]]) { c.strokeStyle = '#d8a060'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.stroke(); c.strokeStyle = '#f0d8a0'; c.lineWidth = .8; c.beginPath(); c.arc(x - .5, y - .5, 4.5, 3.6, 5.2); c.stroke(); } } },
    { id: 'metro', name: 'Métro', desc: 'Find the way out', keys: [['UP', 'power'], ['DOWN', 'brake'], ['E', 'door'], ['ARROWS', 'walk'], ['M', 'map']], mod: () => import('./g_metro.js'), make: 'metro', studio: 'redfawn', look: 'modern',
      cover() { sky('#030305', '#0a0a10'); c.fillStyle = '#1a1820'; c.beginPath(); c.arc(48, 60, 50, Math.PI, TAU); c.fill(); c.fillStyle = '#040406'; c.beginPath(); c.arc(48, 60, 38, Math.PI, TAU); c.fill(); c.fillStyle = 'rgba(255,236,200,.16)'; c.beginPath(); c.moveTo(30, 56); c.lineTo(44, 30); c.lineTo(52, 30); c.lineTo(66, 56); c.fill();
        for (let i = 0; i < 4; i++) rect(16 + i * 21, 30 + Math.abs(i - 1.5) * 3, 2, 1.5, '#ff9a48'); rect(47, 30, 2, 7, '#020203'); disc(48, 29, 1.6, '#020203'); rect(47.2, 28.6, .5, .4, '#d8e0e8'); rect(48.3, 28.6, .5, .4, '#d8e0e8'); rect(0, 52, 96, 4, '#08080a'); } },
    { id: 'poutine', name: 'Poutine Tower', desc: 'Stack it high', keys: [['SPACE', 'drop']], mod: () => import('./g_poutine.js'), make: 'poutine', studio: 'truffe', look: 'retro',
      cover() { sky('#2a1a3a', '#c86a4a'); poly('#e8e4dc', 30, 56, 66, 56, 62, 46, 34, 46); const L = ['#e8c060', '#f4f0e0', '#7a4a20', '#e8c060', '#f4f0e0', '#7a4a20'];
        for (let i = 0; i < 6; i++) { const w = 30 - i * 2.4, x = 48 - w / 2 + (i % 2 ? 1.5 : -1); rect(x, 41 - i * 5, w, 5, L[i]); rect(x, 41 - i * 5, w, .8, 'rgba(255,255,255,.3)'); } rect(50, 6, 14, 5, '#e8c060'); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = .5; c.beginPath(); c.moveTo(57, 0); c.lineTo(57, 6); c.stroke(); } },
  ];
  const CL = [
    { id: 'dash', name: 'Banana Dash', desc: 'Catch what falls', keys: [['LEFT RIGHT', 'run'], ['SPACE', 'dash']], mod: () => import('./classics.js'), make: 'dash', studio: 'miko8', look: 'flat2d',
      cover() { sky('#070914', '#1c2550', 1); for (let i = 0; i < 5; i++) { const x = 12 + i * 18, y = 8 + hash(i * 7) * 22; c.strokeStyle = '#f4cf3a'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, 4, .4, 2.7); c.stroke(); }
        rect(0, 46, 96, 10, '#2c2a38'); poly('#c8703a', 38, 46, 56, 46, 58, 38, 40, 38); disc(59, 36, 4, '#c8703a'); poly('#1c274c', 42, 46, 50, 46, 51, 38, 43, 38); rect(56, 30, 7, 2.4, '#d8343c'); } },
    { id: 'snake', name: 'Monkey Snake', desc: 'Eat, grow, mind the tail', keys: [['ARROWS', 'turn']], mod: () => import('./classics.js'), make: 'snake', studio: 'miko8', look: 'flat2d',
      cover() { for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) rect(x * 14, y * 14, 14, 14, (x + y) & 1 ? '#10261c' : '#0e2219'); c.strokeStyle = '#8a5428'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(10, 40); c.lineTo(40, 40); c.lineTo(40, 22); c.lineTo(66, 22); c.stroke();
        disc(70, 22, 5, '#8a5428'); disc(72, 22, 3.2, '#e8b880'); c.strokeStyle = '#f4cf3a'; c.lineWidth = 2.4; c.beginPath(); c.arc(84, 40, 4, .4, 2.7); c.stroke(); } },
    { id: 'pong', name: 'Pong', desc: 'First to seven', keys: [['UP DOWN', 'paddle']], mod: () => import('./classics.js'), make: 'pong', studio: 'miko8', look: 'flat2d',
      cover() { rect(0, 0, 96, 56, '#0a0f24'); for (let y = 3; y < 56; y += 7) rect(47.5, y, 1, 4, 'rgba(243,234,216,.15)'); rect(8, 14, 3, 18, '#e8b664'); rect(85, 26, 3, 18, '#8bbcab'); K.glow(58, 24, 9, .6); disc(58, 24, 2, '#fff6e0'); c.globalAlpha = .3; disc(52, 26, 1.5, '#ffd27a'); c.globalAlpha = .15; disc(46, 28, 1.2, '#ffd27a'); c.globalAlpha = 1; } },
  ];
  for (const e of [e_silo, e_habitat, e_souterrain, e_traite, e_verglas, e_expo, e_bells, e_deadwinter, e_ruelle, e_bigo]) { const x = e(K, { sky, poly, lamp }); if (x) PS.push(x); }
  // every cover gets its finish (light, haze, texture, vignette) and its title logo; e.logo(x, y, w) draws the logo alone (for a title screen)
  for (const e of [...PS, ...CL]) { if (e._fx) continue; const f = e.cover; e._fx = true; e.cover = function () { if (!paintCover(c, e.id)) f.call(this); coverFx(c, e.id, COVERFX[e.id] || {}); }; e.logo = (x, y, w, a) => drawLogo(c, e.id, x, y, w, a); }
  return group === 'ps1' ? PS : CL; }
