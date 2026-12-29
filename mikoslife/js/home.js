// ============================================================================
//  Home, interactive: X to use things in the flat (the TV, Miko's water and food, the record shelf). Either TV (the living room's, or
//  the bedroom's: each its own, on or off, on its own channel, its sound from its own speakers through the flat's walls) is watched up close with X, on or off:
//  then C turns it on and off, the arrows flip the channels (static between) and turn the sound up and down, F fills the whole window with the
//  picture (F back to the room), and X or walking off (W A S D, the stick) leaves, the set as it is. One channel is the Limitless Console
//  (limitless.js): Enter turns it on, inside it the keys are its own, Esc held turns it off. (2026-12-29, the owner: one shape for every thing in the
//  flat, "like gta 6": X goes in, the line at the foot says its keys, C is its one main action, X or walking away goes out.) The LED glow
//  behind the TV follows the picture, and Miko curls up on the chaise when he keeps still there. The keyboard and the drum kit are played
//  (homeplay.js: X sits her at them), and the tub's water rings round her when she's in it.
//  The episodes in assets/tv and the posters in assets/home are the user's own, for personal/local use only.
// ============================================================================
import { has as hasMedia } from './media.js';
import { S, THREE, camera, renderer, addLight, TERR, clamp, damp, NOFILT, groundAt, solidAt } from './core.js';
import { APT } from './world.js';
import { dog, spawn, moveToPose } from './actors.js';
import { AU, recPlay, flatRooms, occIn, updateOcc } from './audio.js';
import { padMove } from './controls.js';
import { createLimitless } from './limitless.js';
import { setHint } from './hintcaps.js';
import { buildWallMap, updateWallMap, openWallMap, wallMapOpen, wallMapSpot } from './wallmap.js';
import { furnish, FURN, onBed, inDogBed, inBedroom } from './homefurn.js';/* the bedroom and the studio, built the first time Miko is home */
import { PLAY, PLAY_HINT, startPlay, stopPlay, playKey, updatePlay } from './homeplay.js';/* the keyboard and the drum kit, played */
import { VB, startVibe, vibeKey, updateVibe, vibeHint, tableRadio } from './homevibe.js';import { radioOn } from './radio.js';import { tip, learn } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) *//* the balcony table: sit, smoke, look out */
import { choose, nextPick, PICK, actCands, showPick, updateActs, actBusy, ACT, goTo } from './flatact.js';/* choosing what X does; the small things to do (taps, toilets, laundry, bath bomb, paintings, lava lamp, book) */
import { updateLights } from './flatlights.js';/* the flat's lights: the tablet, the switches, the ceiling lights, scenes */
import { updatePC, PC } from './flatpc.js';/* the two computers on the desks: Emily's (Sheets, Zoomies, Makko Snacks), Mark's (Beats, Makko Snacks) */
import './flatplants.js';/* the plants: watered with X, growing over the days, drooping when forgotten */
import './kiddrawing.js';/* the kid's pencil drawing in a cahier on the dining table: X looks down at it */
import './flipbook.js';/* the flip book on the floor by her pink bed: X and the pages run (2026-12-28) */
import { toon, toonCanvas, TOON_NAMES } from './tvtoons.js';
import './chess.js';/* the chess board on the coffee table: X plays the house (chessai.js) */

const CH = [
  { src: 'assets/tv/ch1.mp4', name: 'SPONGEBOB · THE SECRET BOX' },
  { src: 'assets/tv/ch2.mp4', name: 'SPONGEBOB · BAND GEEKS' },
  { src: 'assets/tv/ch3.mp4', name: 'BOJACK · FREE CHURRO' },
  { src: 'assets/tv/ch4.mp4', name: 'BOJACK · THE SHOWSTOPPER' },
  { con: true, name: 'LIMITLESS' },/* the owner's own console (2026-12-25), its seven games and Miko's old ones in its Retro folder */
  { src: 'assets/tv/ch5.mp4', name: 'WORLD CUP 2026 · COLOMBIA vs PORTUGAL' },/* (the user's own recording, personal use only) */
];
{ const bare = /[?&]toons\b/.test(location.search); for (let i = CH.length - 1; i >= 0; i--) if (CH[i].src && (bare || !hasMedia(CH[i].src))) CH.splice(i, 1);/* (a clip not on this copy: its channel isn't there) */
  if (!CH.some(c => c.src)) { CH.unshift(...TOON_NAMES.map((name, i) => ({ draw: i, name }))); S.tvToons = true; } }/* (2026-12-29: no clip at all: three small cartoons of our own instead, tvtoons.js. ?toons shows them here) */
const H = { ready: false, on: false, ch: 0, staticT: 0, focus: 0, flow: false, zones: null, frame: 0, tv: 1, d2: 1.42, vol: 1, full: false, hd: false, fullEl: null, fullKey: '', hintT: 0 };const _c = new THREE.Color();
S.tvFocus = false; S.homeUI = false; S.recFocus = false;
/* the two sets (2026-12-01): each its own power, channel, static and wait; H.on / H.ch / H.staticT / H.waitT are the one at hand (H.tv: the one
   watched, or the one in the room Miko is in). Continue finds both off; a new game wakes with the bedroom's on (onboard.js tvSet) */
const TVS = [{ on: false, ch: 0, staticT: 0, waitT: 0 }, { on: false, ch: 0, staticT: 0, waitT: 0 }];
for (const k of ['on', 'ch', 'staticT', 'waitT']) Object.defineProperty(H, k, { get() { return TVS[H.tv === 2 ? 1 : 0][k]; }, set(v) { TVS[H.tv === 2 ? 1 : 0][k] = v; }, enumerable: true });
/* the flat's rooms for its sound (audio.js flatRooms: u0 u1 v0 v1, the flat's frame) and what joins them; 'out' the street */
const ROOMS_SND = [['ent', 2.22, 4.22, 0.25, 4.31], ['lau', 4.34, 6.34, 0.25, 1.6], ['kit', 4.22, 7.75, 1.6, 4.29], ['b1', 0.25, 1.97, 0.25, 3.45], ['bed', 0.25, 3.51, 4.43, 8.36],
  ['liv', 3.63, 7.08, 4.31, 10.12], ['b2', 7.88, 10.46, 1.6, 4.62], ['hal', 8.74, 9.66, 4.74, 5.72], ['stu', 7.2, 10.46, 5.91, 10.12], ['bal', 0, 3.32, 8.62, 10.9], ['out', 0, 0, 0, 0]];
const LINKS_SND = [['ent', 'b1', 'door'], ['ent', 'lau', 'door'], ['ent', 'kit', 'open'], ['ent', 'liv', 'open'], ['kit', 'liv', 'open'], ['bed', 'liv', 'door'], ['bed', 'bal', 'glass'],
  ['liv', 'bal', 'door'], ['liv', 'stu', 'door'], ['b2', 'hal', 'door'], ['hal', 'stu', 'door'], ['bal', 'out', 'open'], ['liv', 'out', 'glass'], ['stu', 'out', 'glass']];/* (the balcony's glass door stands open: a doorway) */

// ---------------------------------------------------------------- HUD bits: the X prompt, the TV hint, the toast
const css = document.createElement('style'); css.textContent = `
#homeprompt{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);font:500 13px/1 var(--mk-sans);color:var(--mk-cream);background:var(--mk-ink);backdrop-filter:var(--mk-blur);-webkit-backdrop-filter:var(--mk-blur);border:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);padding:8px 12px;letter-spacing:.02em;white-space:nowrap;max-width:calc(100vw - 32px);box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;z-index:6;pointer-events:none;opacity:0;transition:opacity .2s}
#homeprompt.on{opacity:.95}#homeprompt b{color:var(--mk-gold);font-weight:600}
#tvhint{position:fixed;left:0;right:0;bottom:64px;text-align:center;font:300 13px 'Helvetica Neue',Arial,sans-serif;color:rgba(255,255,255,.75);letter-spacing:.18em;text-transform:lowercase;z-index:6;pointer-events:none;opacity:0;transition:opacity .3s;text-shadow:0 0 4px #000}
#tvhint.on{opacity:1}
body.tvfocus #hud,body.tvfocus #street,body.tvfocus #itemchips,body.tvfocus #specschip,body.tvfocus #homeprompt,body.closeup :is(#homeprompt,#keycap,#tipline){visibility:hidden}
#tvfull{position:fixed;inset:0;z-index:8;display:none;align-items:center;justify-content:center;background:#000}
#tvfull.on{display:flex}
#tvfull .pic{position:relative;overflow:hidden;border-radius:5px;background:#000;box-shadow:0 0 90px rgba(120,150,255,.07)}
#tvfull .pic>canvas,#tvfull .pic>video{display:block;width:100%;height:100%;object-fit:fill}
#tvfull .pic>canvas.px{image-rendering:pixelated}
#tvfull .glass{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,transparent 64%,rgba(0,0,0,.26) 100%),repeating-linear-gradient(0deg,rgba(0,0,0,.045) 0 1px,transparent 1px 3px);box-shadow:inset 0 0 70px rgba(0,0,0,.3)}
body.tvset canvas,body.tvset #tvfull{cursor:none}
body.tvfull #tvhint,body.tvfull #mode{z-index:9}body.tvfull #tc{z-index:9}
body.tvfull #tvhint.on.rest{opacity:0}
body.tvhd #tvfull .pic{border-radius:0;box-shadow:none}body.tvhd #tvfull .glass{display:none}
#coverflow{position:fixed;inset:0;z-index:5;display:none;pointer-events:none;background:linear-gradient(transparent 38%,rgba(5,6,13,.55) 62%,rgba(5,6,13,.82));font-family:var(--mk-sans);color:var(--mk-cream);user-select:none}
#coverflow.on{display:block}
#coverflow .stage{position:absolute;left:0;right:0;top:50%;height:30%;perspective:900px;perspective-origin:50% 45%}
#coverflow .sleeve{position:absolute;left:50%;top:50%;pointer-events:auto;width:min(19vh,190px);height:min(19vh,190px);margin:calc(min(19vh,190px)/-2) 0 0 calc(min(19vh,190px)/-2);transition:transform .45s cubic-bezier(.2,.8,.2,1),filter .45s;-webkit-box-reflect:below 2px linear-gradient(transparent 55%,rgba(255,255,255,.28));cursor:pointer}
#coverflow .sleeve .face{position:absolute;inset:0;border-radius:2px;background:linear-gradient(135deg,#e9e6df,#cfcac0);box-shadow:0 0 0 1px rgba(255,255,255,.08) inset}
#coverflow .sleeve .face::before{content:'';position:absolute;left:50%;top:50%;width:62%;height:62%;transform:translate(-50%,-50%);border-radius:50%;border:1px dashed rgba(0,0,0,.18)}
#coverflow .sleeve .face::after{content:'empty';position:absolute;left:0;right:0;bottom:9%;text-align:center;font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:rgba(0,0,0,.32)}
#coverflow .title{position:absolute;left:0;right:0;top:80%;text-align:center}
#coverflow .note{position:absolute;left:50%;top:22%;transform:translateX(-50%) rotate(-2.2deg);padding:12px 20px 10px;background:#fbf6e4;color:#2a2620;font:400 24px/1.2 'Caveat Brush','Patrick Hand','Bradley Hand','Segoe Print','Comic Sans MS',cursive;box-shadow:0 6px 18px rgba(0,0,0,.35);white-space:nowrap}
#coverflow .note::before{content:'';position:absolute;left:50%;top:-9px;width:62px;height:18px;transform:translateX(-50%) rotate(3deg);background:rgba(236,226,190,.75)}
#coverflow .sleeve .face i{position:absolute;left:9%;top:7%;font:400 30px/1 'Caveat Brush','Patrick Hand','Bradley Hand','Comic Sans MS',cursive;font-style:normal;color:rgba(0,0,0,.55)}
#coverflow .title b{display:block;font-size:17px;font-weight:600;letter-spacing:.01em}
#coverflow .title span{display:block;margin-top:6px;font:600 10px/1 var(--mk-caps);letter-spacing:.24em;text-transform:uppercase;color:var(--mk-muted)}
`; document.head.appendChild(css);
const prompt = document.createElement('div'); prompt.id = 'homeprompt'; document.body.appendChild(prompt);
const hint = document.createElement('div'); hint.id = 'tvhint'; document.body.appendChild(hint);
const toast = t => { const m = document.getElementById('mode'); if (!m || !t.trim()) return; m.textContent = t; m.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => m.style.opacity = 0, 2000); };

const full = document.createElement('div'); full.id = 'tvfull'; full.innerHTML = '<div class="pic"><div class="glass"></div></div>'; document.body.appendChild(full);
// ---------------------------------------------------------------- the record shelf: a Cover Flow of (for now) empty sleeves, over the camera's close look at the shelf
const flow = document.createElement('div'); flow.id = 'coverflow';
flow.innerHTML = `<div class="stage"></div><div class="title"><b>No records yet</b><span></span></div>`;
document.body.appendChild(flow);
/* (2026-12-06, the owner: ten sleeves, Mark's top 10 albums of all time, counted down from 10 to 1, with his note over them) */
const NS = 10, sleeves = []; let fi = 0;
flow.insertAdjacentHTML('afterbegin', `<div class="note">Mark's top 10 favourite albums of all time</div>`);
for (let i = 0; i < NS; i++) { const s = document.createElement('div'); s.className = 'sleeve'; s.innerHTML = `<div class="face"><i>${NS - i}</i></div>`; s.onclick = () => flip(i - fi); flow.querySelector('.stage').appendChild(s); sleeves.push(s); }
function layoutFlow() {
  sleeves.forEach((s, i) => { const d = i - fi, a = Math.sign(d); s.style.transform = d === 0 ? 'translateZ(140px)' : `translateX(${a * 34 + d * 9}%) translateX(${a * 14}vh) rotateY(${-a * 72}deg)`; s.style.zIndex = 100 - Math.abs(d); s.style.filter = `brightness(${d === 0 ? 1 : 0.55})`; });
  flow.querySelector('.title b').textContent = `No. ${NS - fi}`; flow.querySelector('.title span').textContent = `${fi + 1} / ${NS}`; }
function flip(n) { const f2 = clamp(fi + n, 0, NS - 1); if (f2 === fi) return; fi = f2; layoutFlow(); blip(1800, 0.03, 0.05); }
function openFlow(v) { if (H.flow === v) return; H.flow = v; S.homeUI = v; S.recFocus = v; flow.classList.toggle('on', v); document.body.classList.toggle('tvfocus', v); if (v) { layoutFlow(); S.camOverride = recCam; blip(900, 0.05, 0.03); } else if (S.camOverride === recCam) S.camOverride = null; }
function recCam(cam, dt) { const r = APT.records, FY = APT.fy, k = 1 - Math.exp(-dt * 5); APT.group.localToWorld(_p.set(r[0] - 0.04, FY + 1.5, r[1] - 1.55)); APT.group.localToWorld(_t.set(r[0], FY + 0.58, r[1]));
  cam.position.lerp(_p, k); cam.lookAt(_t); cam.fov = damp(cam.fov, 44, 5, dt); cam.updateProjectionMatrix(); }
// the scroll has weight: deltas pile up and a sleeve only turns once enough has gathered, with a short pause between turns, so a
// trackpad's stream of small events doesn't send the whole stack flying
const WH = { acc: 0, last: 0, idle: 0 };
addEventListener('wheel', e => { if (!H.flow) return; e.preventDefault(); const now = performance.now(), d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 40 : 1);
  if (now - WH.idle > 220) WH.acc = 0; WH.idle = now; WH.acc += d;
  if (Math.abs(WH.acc) >= 140 && now - WH.last > 180) { flip(Math.sign(WH.acc)); WH.acc = 0; WH.last = now; } }, { passive: false });

// ---------------------------------------------------------------- little sounds
/* the flat's sounds are recordings when this copy has them (audio/free/sfx: an old switch, a swirl of water, a whoosh, a bite; CC0), made here otherwise */
function blip(f, d, g) { const c = AU.ctx; if (!c || !AU.on) return; if (recPlay('click', { vol: g * 1.6, rate: f > 1500 ? 1.2 : f < 400 ? 0.85 : 1, vary: 0.04 })) return; const t = c.currentTime, o = c.createOscillator(), gg = c.createGain(); o.type = 'triangle'; o.frequency.value = f; gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(gg); gg.connect(AU.master || c.destination); o.start(t); o.stop(t + d + 0.02); }
function noise(d, f, q, g, type = 'bandpass', t0 = 0) { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; const t = c.currentTime + t0, n = c.createBufferSource(); n.buffer = AU.noise; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gg = c.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(g, t + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, t + d); n.connect(fl); fl.connect(gg); gg.connect(AU.master || c.destination); n.start(t, Math.random() * 2); n.stop(t + d + 0.05); }
const staticSound = () => { if (recPlay('tvstatic', { vol: 0.18, vary: 0.05 })) return; noise(0.42, 3500, 0.4, 0.12, 'highpass'); noise(0.3, 900, 0.8, 0.05); blip(2400, 0.03, 0.04); };
/* up to the bowl first, so her nose is over it (2026-12-26): 38 cm off its middle on the side she came from, if there's floor there */
const toBowl = b => { const q = APT.group.worldToLocal(dog.pos.clone()), a = Math.atan2(q.x - b[0], q.z - b[1]); for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const u = b[0] + Math.sin(a + da) * 0.38, v = b[1] + Math.cos(a + da) * 0.38, w = APT.group.localToWorld(q.clone().set(u, APT.fy + 0.1, v)); if (!solidAt(w.x, w.z, w.y, 0.06)) { goTo([u, v], b); return; } } goTo(null, b); };
const lap = () => { if (recPlay('lap', { vol: 0.22, at: 0.3 })) { recPlay('lap', { vol: 0.2, at: 2.02 }); return; } if (recPlay('bowl', { vol: 0.16 })) return; for (let i = 0; i < 9; i++) { noise(0.06, 1100 + Math.random() * 500, 3, 0.12, 'bandpass', i * 0.22); noise(0.04, 2600, 2, 0.05, 'bandpass', i * 0.22 + 0.05); } };
const crunch = () => { if (recPlay('kibble', { vol: 0.16 })) { recPlay('kibble', { vol: 0.13, at: 1.35 }); recPlay('kibble', { vol: 0.12, at: 2.65 }); return; } for (let i = 0; i < 10; i++) noise(0.05, 1800 + Math.random() * 1600, 1.2, 0.16, 'bandpass', i * 0.19 + Math.random() * 0.06); };

// ---------------------------------------------------------------- the TV: screen, LED glow on the wall behind, its light
let screen, hudPlane, hud2, glowM, glowL, scrM, offM, stC, stX, stT, gameC, gameT, con, avgC, avgX;
const vids = [];
// strip zones: where each glow sits round the TV (dv along the wall, dy up), and the picture region it reads (x0..x1, y0..y1 of 16×9)
const ZONES = [
  { dv: 0.66, dy: -0.05, w: 0.75, h: 1.0, r: [0, 3, 2, 8], k: 1 }, { dv: 0.42, dy: 0.42, w: 0.8, h: 0.62, r: [0, 6, 0, 2], k: 2 }, { dv: 0, dy: 0.46, w: 0.8, h: 0.62, r: [5, 11, 0, 2], k: 3 },
  { dv: -0.42, dy: 0.42, w: 0.8, h: 0.62, r: [10, 16, 0, 2], k: 4 }, { dv: -0.66, dy: -0.05, w: 0.75, h: 1.0, r: [13, 16, 2, 8], k: 5 }];
function build() {
  const g = APT.group, tv = APT.tv, FY = APT.fy; if (!g || !tv) return; buildWallMap();/* the map on the wall above the dining table */
  offM = new THREE.MeshBasicMaterial({ color: 0x07080b });
  stC = document.createElement('canvas'); stC.width = 160; stC.height = 90; stX = stC.getContext('2d'); stT = new THREE.CanvasTexture(stC); stT.colorSpace = THREE.SRGBColorSpace;
  gameC = document.createElement('canvas'); gameC.width = 768; gameC.height = 432; gameT = new THREE.CanvasTexture(gameC); gameT.colorSpace = THREE.SRGBColorSpace; gameT.generateMipmaps = false; gameT.minFilter = THREE.LinearFilter; gameT.onUpdate = t => { t.userData.up = [t.image.width, t.image.height]; };/* the console's picture: 384×216, twice over */
  con = createLimitless(gameC, { rect: tvRect, left: () => { H.hintT = 6; } });/* (2026-12-29: turned off, she is still in front of the set) */
  scrM = new THREE.MeshBasicMaterial({ map: stT, toneMapped: false });
  screen = new THREE.Mesh(new THREE.PlaneGeometry(tv.w, tv.h), offM); screen.position.set(tv.u, FY + tv.y, tv.v); screen.rotation.y = PI2; g.add(screen);
  hudPlane = new THREE.Mesh(new THREE.PlaneGeometry(tv.w, tv.h), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })); hudPlane.position.set(tv.u + 0.002, FY + tv.y, tv.v); hudPlane.rotation.y = PI2; hudPlane.visible = false; g.add(hudPlane); NOFILT.add(screen); NOFILT.add(hudPlane);/* (never through the glasses: core.js) *//* the mini game's sharp menu text, over its pixel picture */
  // the LED strip behind the TV washing the wall: a soft additive glow on the wall, coloured by the picture
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d'); const gr = gx.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
  // the LED strip behind the set, like a Hue sync strip: zones round the left, top and right edges, each lit by the colour at that
  // edge of the picture (its left is +v, as you face the screen), washing the wall just outside the TV
  const gt = new THREE.CanvasTexture(gc); glowM = [];
  for (const z of ZONES) { const m = new THREE.MeshBasicMaterial({ map: gt, color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); glowM.push(m);
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(z.w, z.h), m); gm.position.set(3.645 + z.k * 0.0004, FY + tv.y + z.dy, tv.v + z.dv); gm.rotation.y = PI2; gm.renderOrder = 2; g.add(gm); }
  const p = g.localToWorld(new THREE.Vector3(tv.u + 0.5, FY + tv.y, tv.v)); TERR.anchor = 0; glowL = addLight(p.x, p.y, p.z, 0x000000, 0, 4.5); glowL.apt = true; TERR.anchor = null;
  avgC = document.createElement('canvas'); avgC.width = 16; avgC.height = 9; avgX = avgC.getContext('2d', { willReadFrequently: true });
  TVS[0].stC = stC; TVS[0].stX = stX; TVS[0].stT = stT; TVS[0].mat = scrM;
  { const c2 = document.createElement('canvas'); c2.width = 160; c2.height = 90; const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace; Object.assign(TVS[1], { stC: c2, stX: c2.getContext('2d'), stT: t2, mat: new THREE.MeshBasicMaterial({ map: t2, toneMapped: false }) }); }/* (the bedroom set's own picture) */
  flatRooms(ROOMS_SND, LINKS_SND, APT.toLocal);/* the walls the flat's sounds go through */
  window.__mikoTV = { H, CH, con, canvas: gameC, TVS, focus: setFocus };/* (for tests) */
  H.ready = true; }
const PI2 = Math.PI / 2;
/* where the set in use stands on the screen, in pixels (the console's picture grows out of it) */
function tvRect() { const m = H.tv === 2 && FURN.screen2 ? FURN.screen2 : screen; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; m.updateWorldMatrix(true, false); camera.updateMatrixWorld();
  for (const [x, y] of [[b.min.x, b.min.y], [b.max.x, b.min.y], [b.min.x, b.max.y], [b.max.x, b.max.y]]) { const p = new THREE.Vector3(x, y, 0).applyMatrix4(m.matrixWorld).project(camera), X = (p.x + 1) / 2 * innerWidth, Y = (1 - p.y) / 2 * innerHeight; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } return { x: x0, y: y0, w: Math.max(8, x1 - x0), h: Math.max(8, y1 - y0) }; }

function vid(i) {
  if (vids[i]) return vids[i]; const el = document.createElement('video'); el.muted = true;/* (silent till its sound goes through the game's mix: route) */ el.src = CH[i].src; el.loop = true; el.playsInline = true; el.preload = 'auto'; el.crossOrigin = 'anonymous';
  const tex = new THREE.VideoTexture(el); tex.colorSpace = THREE.SRGBColorSpace; const o = { el, tex, gain: null };
  { let n = 0; Object.defineProperty(tex, 'needsUpdate', { set(v) { if (v !== true) return; if (!S.noTvHalf && !S.tvFocus && !H.full && (n++ & 1)) return; tex.version++; tex.source.needsUpdate = true; } }); }/* (2026-12-05: a 1920x1080 frame sent to the GPU every other new video frame, the reveal's hitches; every frame while she watches it up close. S.noTvHalf: every one) */
  el.addEventListener('loadedmetadata', () => { try { el.currentTime = (Date.now() / 1000 + i * 977) % (el.duration || 600); } catch (e) {} });/* every channel is "live": it's been playing all along */
  return vids[i] = o; }
// the set's sound comes out of its own speakers: the soundbar's left and right ends (the picture's left is +v), the bass from the
// subwoofer on the floor; each a panner at its real place in the room, so it moves as Miko and the camera do
let spk = null, toonT = null, wetG = null;
/* the TV through a drowsy dog's ears (homecoming.js): its words go soft and far, more and more of the room in them. k 0 to 1 */
S.tvWet = k => { const c = AU.ctx; if (!c || !spk || !spk.wet) return; const t = c.currentTime; spk.wet.frequency.setTargetAtTime(k <= 0 ? 20000 : 20000 * Math.pow(0.024, k), t, 0.12); if (wetG) wetG.gain.setTargetAtTime(k * 0.8, t, 0.12); };
function tvOut() { const c = AU.ctx; if (!c || !APT.group || !APT.soundbar) return null; if (spk) return spk; const occ = occIn(APT.tv.u, APT.tv.v, AU.master);
  const input = c.createGain(); input.gain.value = H.vol; input.channelCount = 2; input.channelCountMode = 'explicit'; input.channelInterpretation = 'speakers';
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120; lp.Q.value = 0.8;
  const split = c.createChannelSplitter(2), wet = c.createBiquadFilter(); wet.type = 'lowpass'; wet.frequency.value = 20000; input.wet = wet; wet.connect(hp); wet.connect(lp); input.connect(wet); if (AU.rev) { wetG = c.createGain(); wetG.gain.value = 0; wet.connect(wetG); wetG.connect(AU.rev); } hp.connect(split);
  const mk = (u, y, v, ref) => { const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1; const w = APT.group.localToWorld(new THREE.Vector3(u, APT.fy + y, v)); p.positionX.value = w.x; p.positionY.value = w.y; p.positionZ.value = w.z; p.connect(occ); return p; };/* (through the living room's walls: audio.js) */
  const sb = APT.soundbar, L = mk(sb.u + 0.05, sb.y, sb.v + 0.36, 1.6), R = mk(sb.u + 0.05, sb.y, sb.v - 0.36, 1.6); split.connect(L, 0); split.connect(R, 1);
  const sub = mk(APT.sub[0] + 0.17, 0.2, APT.sub[1], 2.5), sg = c.createGain(); sg.gain.value = 1.7; lp.connect(sg); sg.connect(sub);
  return spk = input; }
/* the bedroom set's speakers: one, in the set itself, heard through the bedroom's walls */
let spk2 = null;
function tvOut2() { const c = AU.ctx; if (!c || !FURN.screen2) return null; if (spk2) return spk2; const input = c.createGain(); input.gain.value = H.vol; const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.4; p.rolloffFactor = 1;
  const w = FURN.screen2.getWorldPosition(new THREE.Vector3()); p.positionX.value = w.x; p.positionY.value = w.y; p.positionZ.value = w.z; input.connect(p); p.connect(occIn(FURN.tv2[0], FURN.tv2[1], AU.master)); return spk2 = input; }
/* a channel's sound: one source, a gain into each set (the living room's, the bedroom's), opened as that set shows it */
function route(o) { const c = AU.ctx; if (!c) return; if (!o.src) { const dst = tvOut(); if (!dst) return; try { o.src = c.createMediaElementSource(o.el); o.gain = c.createGain(); o.gain.gain.value = 0; o.src.connect(o.gain); o.gain.connect(dst); o.el.muted = false; } catch (e) { return; } }
  if (!o.gain2) { const d2 = tvOut2(); if (d2) { o.gain2 = c.createGain(); o.gain2.gain.value = 0; o.src.connect(o.gain2); o.gain2.connect(d2); } } }
function stopAll() { for (const o of vids) if (o && !o.el.paused) o.el.pause(); }
// the channel on screen and its two neighbours keep playing (silently) while the set is on, so flipping either way is instant —
// seeking into the long 1080p episodes takes seconds; the others pause where they are and pick up from there
function warm() { const live = new Set(); for (const T of TVS) if (T.on) for (const d of [0, 1, CH.length - 1]) live.add((T.ch + d) % CH.length);/* (each set's channel and its neighbours) */
  for (let i = 0; i < CH.length; i++) { if (!CH[i].src) continue; if (live.has(i) && (S.indoor || S.dreamOn)) { const o = vid(i); route(o); if (o.el.paused) o.el.play().catch(() => {}); } else if (vids[i] && !vids[i].el.paused) vids[i].el.pause(); } }
function tune(i, quiet) {
  H.ch = (i + CH.length) % CH.length; H.staticT = 0.55; H.waitT = 0; if (!quiet) staticSound(); warm();
  const c = CH[H.ch]; toast(`${H.ch + 1} · ${c.name}`); }
function volume(d) { const v = clamp(Math.round(H.vol * 10 + d), 0, 10); H.vol = v / 10; if (spk) spk.gain.value = H.vol; if (spk2) spk2.gain.value = H.vol; toast(`Volume ${v}`); blip(1200, 0.03, 0.03 * H.vol); }
/* the opening listens (onboard.js): she sat down in front of it, turned it on, off, left it */
const tell = k => window.dispatchEvent(new CustomEvent('miko-tv', { detail: { k, tv: H.tv } }));
function power(v, quiet) { H.on = v; if (v) { tune(H.ch, quiet); } else { warm(); if (H.tv === 2) { if (FURN.screen2) FURN.screen2.material = FURN.off; } else screen.material = offM; if (!quiet) blip(180, 0.12, 0.08); if (S.tvFocus && !quiet) setFull(false); if (con && !TVS.some(T => T.on && CH[T.ch].con)) con.sleep(); } H.hintT = 6; if (!quiet) tell(v ? 'on' : 'off'); }/* (2026-12-29: turned off, she stays in front of it: C turns it back on, X leaves) */
/* a set on or off from outside (the new game's waking, onboard.js): k 1 the living room's, 2 the bedroom's; ch its channel (0-based) */
export function tvSet(k, on, ch) { if (!H.ready && APT.group && APT.tv) build(); if (!H.ready) return; const was = H.tv; H.tv = k; if (ch !== undefined) TVS[k - 1].ch = clamp(ch, 0, CH.length - 1); if (H.on !== on) power(on, true); H.tv = was; }
export const tvOn = k => TVS[k - 1].on;
/* curled up in the big bed from outside (the waking): true puts her there, false lets her up */
export function bedNap(v) { H.bedNap = v; if (v) H.nap = false; else H.woke = true; }

// ---------------------------------------------------------------- focus: the camera goes to the TV, close
function setFocus(v, which) { v = !!v; const was = S.tvFocus; if (v && which) H.tv = which === 2 && FURN.screen2 ? 2 : 1; if (!v && !was) return;/* (not in front of it) */ S.tvFocus = v; document.body.classList.toggle('tvfocus', v); document.body.classList.toggle('tvset', v); S.camOverride = v ? focusCam : null; if (!v) setFull(false); H.hintT = 6;
  if (v !== was) tell(v ? 'focus' : 'leave'); if (v && document.pointerLockElement) document.exitPointerLock();/* (the mouse has nothing to do here, and Esc is the menu at the first press) */ if (!v && window.__mikoLock) window.__mikoLock();/* (back to looking round) */
  if (v && H.tv === 2) { const L = local(), camU = 3.4 - 1.42 * 0.955; H.d2 = L && onBed(L) && L.u > camU - 0.45 ? clamp((3.4 - L.u - 0.4) / 0.955, 0.95, 1.42) : 1.42; } }/* (the bedroom set: the camera sits over the bed, and comes in past Miko if she is at its foot) */
/* from outside (the opening): in front of a set, or away from it */
export function tvFocus(on, which = H.tv) { if (!H.ready && APT.group && APT.tv) build(); if (H.ready) setFocus(on, which); }
const _p = new THREE.Vector3(), _t = new THREE.Vector3();
function focusCam(cam, dt) { const tv = APT.tv, FY = APT.fy;
  if (H.tv === 2 && FURN.screen2) { const sc = FURN.screen2; sc.updateWorldMatrix(true, false); sc.localToWorld(_p.set(0, 0, H.d2)); sc.localToWorld(_t.set(0, 0, 0)); }
  else { APT.group.localToWorld(_p.set(tv.u + 1.55, FY + tv.y + 0.03, tv.v)); APT.group.localToWorld(_t.set(tv.u, FY + tv.y, tv.v)); }
  const k = 1 - Math.exp(-dt * 5); cam.position.lerp(_p, k); cam.lookAt(_t); cam.fov = damp(cam.fov, 44, 5, dt); cam.updateProjectionMatrix(); }

// ---------------------------------------------------------------- full screen (F while watching): the picture itself fills the window, letterboxed, at the window's full
// device resolution, with no glass, scanlines or vignette at all (2026-12-29: the one full screen; the one under glass had a key of its own)
// the console's canvas is redrawn at the window's own size (sharp, its 3D games rendered at that size too), a channel is its own <video>,
// static its small canvas
const pic = full.firstChild;
function setFull(v, hd = false) { hd = v && hd; if (H.full === v && H.hd === hd) return; H.full = v; H.hd = hd; document.body.classList.toggle('tvfull', v); document.body.classList.toggle('tvhd', hd); full.classList.toggle('on', v); H.hintT = 4; H.fullKey = '';
  if (!v) { if (H.fullEl) H.fullEl.remove(); H.fullEl = null; if (con) con.resize(2); H.reup = true; } blip(v ? (hd ? 1320 : 1100) : 700, 0.05, 0.03); }
/* the set's picture is a texture made once at the size it first went up at (three keeps that storage and writes a smaller canvas into its
   corner): when the console's canvas comes back from the window's size, its texture is made anew at the TV's own */
function fitTex(t, el) { const u = t.userData.up; if (u && (u[0] !== el.width || u[1] !== el.height)) { t.dispose(); t.userData.up = null; } }
function fullFrame(el, aspect, px) { if (el !== H.fullEl) { if (H.fullEl) H.fullEl.remove(); H.fullEl = el; pic.insertBefore(el, pic.firstChild); } el.classList.toggle('px', !!px);
  const W = innerWidth, Hh = innerHeight, w = Math.min(W, Hh * aspect), h = w / aspect, dpr = devicePixelRatio || 1, key = (w | 0) + 'x' + (h | 0) + (el === gameC ? 'c' : '') + (H.hd ? 'hd' + dpr : '');
  if (key !== H.fullKey) { H.fullKey = key; pic.style.width = Math.round(w) + 'px'; pic.style.height = Math.round(h) + 'px'; if (el === gameC) con.resize(H.hd ? Math.max(2, Math.min(14, Math.round(w * dpr) / 384)) : Math.min(6, Math.max(2, w * dpr / 384))); } }

// ---------------------------------------------------------------- the aquarium, up close: the camera at the glass, a little above the water line
function setTank(v) { H.tank = v; S.homeUI = v; document.body.classList.toggle('tvfocus', v); S.camOverride = v ? tankCam : null; hint.classList.toggle('on', v); if (v) { setHint(hint, 'x leave'); blip(900, 0.05, 0.03); } else if (window.__mikoLock) window.__mikoLock(); }
function tankCam(cam, dt) { const t = FURN.tank, FY = APT.fy, k = 1 - Math.exp(-dt * 4); APT.group.localToWorld(_p.set(t[0] + Math.sin(performance.now() / 6000) * 0.03, FY + t[2] + 0.02, t[1] + 0.42)); APT.group.localToWorld(_t.set(t[0], FY + t[2] - 0.01, t[1]));
  cam.position.lerp(_p, k); cam.lookAt(_t); cam.fov = damp(cam.fov, 38, 4, dt); cam.updateProjectionMatrix(); }
// the tub: rings on the water round Miko while she's in it (APT.tub: its inside, its floor, the water line), a soft splash getting in
let rip = null;
function tubRipples(dt, L) { const T = APT.tub; if (!T || !APT.group) return; const inT = !!L && S.indoor && L.u > T[0] && L.u < T[1] && L.v > T[2] && L.v < T[3] && L.y < T[5] + 0.08;
  if (!rip) { if (!inT) return; rip = { r: [], t: 0, in: false }; const geo = new THREE.RingGeometry(0.86, 1, 28).rotateX(-PI2);
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 3; APT.group.add(m); rip.r.push({ m, a: 9 }); } }
  if (inT && !rip.in) { rip.t = 0; if (!recPlay('tub', { vol: 0.14 })) { noise(0.3, 1300, 0.7, 0.07); noise(0.18, 600, 0.9, 0.05, 'bandpass', 0.06); }/* in she goes: a little splash of drops off the water */
    for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, r = 0.6 + Math.random() * 0.8; spawn({ type: 'splashp', x: dog.pos.x, y: APT.fy + T[5] + 0.01, z: dog.pos.z, vx: Math.cos(a) * r, vy: 0.9 + Math.random() * 0.9, vz: Math.sin(a) * r, life: 0.45, t: 0, g: APT.fy + T[5] }); } }
  rip.in = inT;
  if (inT) { rip.t -= dt * (dog.speed > 0.1 ? 3.5 : 1); if (rip.t <= 0) { rip.t = 1.5; const q = rip.r.reduce((a, b) => b.a > a.a ? b : a); q.a = 0; q.m.position.set(clamp(L.u, T[0] + 0.06, T[1] - 0.06), APT.fy + T[5] + 0.004, clamp(L.v, T[2] + 0.06, T[3] - 0.06)); } }
  for (const q of rip.r) { if (q.a > 1.4) { q.m.visible = false; continue; } q.a += dt; const k = q.a / 1.4, s = 0.07 + 0.2 * k; q.m.scale.set(s, 1, s); q.m.material.opacity = 0.55 * (1 - k); q.m.visible = true; } }
// a soft door: a low hush and a muffled knock (main.js plays it as the screen dips to black on the way in or out)
export function doorSound() { if (recPlay('door', { vol: 0.13, vary: 0.06 })) return; noise(0.9, 380, 0.7, 0.08, 'lowpass'); noise(0.12, 160, 1.2, 0.12, 'lowpass', 0.05); blip(220, 0.18, 0.025); }

// ---------------------------------------------------------------- where Miko is, in the flat's own frame
function local() { if (!APT.toLocal) return null; const [u, v] = APT.toLocal(dog.pos.x, dog.pos.z); return { u, v, y: dog.pos.y - APT.fy }; }
const inLiving = L => L && L.u > 3.6 && L.u < 7.1 && L.v > 4.3 && L.v < 10;
const onChaise = L => { const c = APT.chaise; return L && L.u > c[0] && L.u < c[1] && L.v > c[2] && L.v < c[3] && L.y > 0.3; };
const onCouch = L => { const c = APT.couch; return L && L.u > c[0] && L.u < c[1] && L.v > c[2] && L.v < c[3] && L.y > 0.3; };
// what X would do here: every thing in reach is a candidate (its point in the room, its reach, its size), and flatact.js's choose() picks
// one by nearness, facing, the view and height (Tab steps through them); flatact.js adds its own things (the taps, the toilets, the
// laundry, the bath bomb, the paintings, the lava lamp, the book) and anything other modules registered
function hot(L, dt = 0) {
  if (!L) return choose([], dt); const d = (u, v) => Math.hypot(L.u - u, L.v - v), C = [];
  const tryH = (k, dd, r, label, p, size = 0.4, hi, box) => { if (dd < r) C.push({ k, d: dd, r, label, p, size, hi, box }); };
  tryH('water', d(...APT.water), 0.95, 'X drink water', [APT.water[0], 0.1, APT.water[1]], 0.3); tryH('food', d(...APT.food), 0.95, 'X eat', [APT.food[0], 0.06, APT.food[1]], 0.28);
  tryH('records', d(APT.records[0], APT.records[1] - 0.45), 0.85, 'X pick a record', [APT.records[0] + 0.02, 1.06, APT.records[1]], 0.45, false, [APT.records[0] + 0.02, APT.records[1], 0.205, 0.175, 0.975, 1.17]);/* (its line round the turntable, the white box on top: world.js) */
  { const sp = wallMapSpot(); if (sp) tryH('map', d(sp[0], sp[1]), 1.05, 'X look at the map', [sp[0] + 0.5, 1.3, sp[1]], 1.0, false); }/* (big and right there: never needs looking up to) */
  const tvd = Math.hypot(L.u - (APT.tv.u + 0.75), (L.v - APT.tv.v) * 0.6), TVL = () => 'X watch TV';/* (true on or off: C is its switch, once in front of it) */ tryH('tv', onCouch(L) ? 0.5 : tvd, 1.25, TVL(0), [APT.tv.u, APT.tv.y, APT.tv.v], 0.8);
  if (FURN.built) { if (inBedroom(L)) tryH('tv2', onBed(L) ? 0.4 : d(...FURN.tv2), 1.1, TVL(1), [FURN.tv2[0] + 0.03, 1.61, FURN.tv2[1]], 0.8, false, [FURN.tv2[0] + 0.07, FURN.tv2[1], 0.1, 0.54, 1.28, 1.95]);/* the bedroom set: from the bed, or up close */
    if (!inDogBed(L) && L.y < 0.3) tryH('dogbed', d(FURN.dog[0], FURN.dog[1]) * 0.5, 0.375, 'X curl up in your bed', [FURN.dog[0], 0.1, FURN.dog[1]], 0.6);/* (same 0.75 m reach, but it wins over the wall map right beside it) */
    if (H.woke && !onBed(L)) H.woke = false;/* (just up from the waking: the bed again once she's been off it) */
    /* (2026-12-06, the owner: curling up in bed easier, and the same on the pink blanket on the chaise) both are offered from beside them too, not only from on top; Miko steps up and curls up */
    const rd = (r, u, v) => Math.hypot(Math.max(r[0] - u, 0, u - r[1]), Math.max(r[2] - v, 0, v - r[3]));
    if (!onBed(L) && inBedroom(L) && !H.bedNap) { const e = rd(FURN.bed, L.u, L.v); if (e < 0.95) { tryH('bed', 0.3 + e * 0.6, 0.9, 'X curl up in bed', [0.75, 0.55, (FURN.bed[2] + FURN.bed[3]) / 2], 0.7); const c = C[C.length - 1]; if (c && c.k === 'bed') c.disc = [0.75, (FURN.bed[2] + FURN.bed[3]) / 2, 0.6, 0.3]; } }
    if (!H.chaiseNap && L.v > 7.6) { const e = onChaise(L) ? 0 : rd(APT.chaise, L.u, L.v); if (e < 0.9) { tryH('blanket', 0.3 + e * 0.6, 0.9, 'X curl up on the blanket', [5.6, 0.56, 8.9], 0.6); const c = C[C.length - 1]; if (c && c.k === 'blanket') c.disc = [5.6, 8.9, 0.57, 0.36]; } }
    if (onBed(L) && !H.bedNap && !H.woke) { tryH('bed', 0.35, 0.6, 'X curl up in bed', [0.75, 0.55, (FURN.bed[2] + FURN.bed[3]) / 2], 0.7); const c = C[C.length - 1]; if (c && c.k === 'bed') c.disc = [0.75, (FURN.bed[2] + FURN.bed[3]) / 2, 0.6, 0.3]; }/* from on top of it: in, curled up; once in, X is the TV again */
    if (FURN.tank) tryH('tank', d(FURN.tank[0], FURN.tank[1] + 0.3), 0.95, 'X look at the fish', [FURN.tank[0], FURN.tank[2], FURN.tank[1]], 0.35, false, [FURN.tank[0], FURN.tank[1], 0.175, 0.1, 0.945, 1.3]);/* (the line: the tank, not the counter under it) */
    if (FURN.piano) { const s = FURN.piano.seat; tryH('piano', L.y > 0.4 ? d(s[0], s[1]) * 0.5 : Math.hypot(L.u - (s[0] - 0.4), (L.v - s[1]) * 0.7), 0.7, 'X play piano', [FURN.piano.bench[0], 0.45, FURN.piano.bench[1]], 0.7, false, [FURN.piano.bench[0], FURN.piano.bench[1], 0.18, 0.48, 0, 0.53]); }/* (its line round the bench) *//* from in front of the bench, or on it */
    if (FURN.drums) { const s = FURN.drums.seat; tryH('drums', d(s[0] - 0.25, s[1] - 0.3), 0.75, 'X play drums', [s[0], 0.42, s[1]], 0.45, false, [s[0], s[1], 0.21, 0, 0.56]); }/* (its line round the throne) */
    if (FURN.vibe && L.v > 8.5) { const V = FURN.vibe; tryH('vibe', Math.min(d(V.seat[0], V.seat[1]), d(V.table[0], V.table[1]) + 0.15), 0.95, 'X vibe', [V.seat[0], 0.5, V.seat[1]], 0.6, false, [V.seat[0], V.seat[1], 0.23, 0.23, 0, 0.95]);
      const R = FURN.radio; if (R) { const on = radioOn(); tryH('balradio', d(R.u, R.v) - (on ? 0.25 : -0.1), 0.95, on ? 'X turn off the radio' : 'X turn on the radio', [R.u, R.y, R.v], 0.2, false); } }/* the table radio, standing beside it (2026-12-06, the owner: "turn off the radio from the balcony without sitting on the chair"); while it plays it comes first */ }/* (its line round the whole chair) *//* (out on the balcony only: never through the bedroom window) */
  actCands(L, C); const sets = C.filter(c => c.k === 'tv' || c.k === 'tv2'); if (window.__mikoHome) window.__mikoHome.lockOut(C); for (const c of sets) if (!C.includes(c)) C.push(c);/* (a set Mark or Emily has on: she can watch along) *//* (2026-12-13, the owner: home life: what Mark or Emily is using isn't offered, js/homelife.js) */ return choose(C, dt); }
/* into place (2026-12-01): every thing here has Miko walk, turn, step up into its spot in 0.3-0.6 s (flatact.js goTo, actors.js moveToPose),
   never a jump and a snap; the thing works from the moment X is pressed. lie: lying or curled on the sofa or a bed, she only turns her head */
const lying = () => dog.lie > 0.3 || dog.curl > 0.3;
function settle(u, y, v, fu, fv) { const p = APT.group.localToWorld(new THREE.Vector3(u, APT.fy + y, v)), q = APT.group.localToWorld(new THREE.Vector3(fu, 0, fv));
  const gy = groundAt(p.x, p.z, p.y + 0.02, 0.07); moveToPose(p.x, Math.abs(gy - p.y) < 0.15 ? gy : p.y, p.z, Math.atan2(q.x - p.x, q.z - p.z)); }
function use(h) {
  if (h.use) { h.use(); return; }/* (flatact.js's things and registered ones carry their own) */
  if (h.k === 'tv' || h.k === 'tv2') { const w = h.k === 'tv2' ? 2 : 1; H.tv = w; if (!lying()) { if (w === 1) goTo(null, [APT.tv.u, APT.tv.v]); else if (!onBed(local())) goTo(null, FURN.tv2); } setFocus(true, w); return; }/* (in front of it, on or off) */
  if (h.k === 'water') { toBowl(APT.water); dog.eatT = 3.9; dog.eatKind = 'water'; lap(); toast(' '); return; }
  if (h.k === 'food') { toBowl(APT.food); dog.eatT = 4.1; dog.eatKind = 'food'; crunch(); toast(' '); return; }
  if (h.k === 'tank') { goTo(null, [FURN.tank[0], FURN.tank[1]]); setTank(true); return; }
  if (h.k === 'piano' || h.k === 'drums') { startPlay(h.k); blip(900, 0.05, 0.03); return; }
  if (h.k === 'vibe') { startVibe(); return; }
  if (h.k === 'balradio') { tableRadio(); return; }
  if (h.k === 'bed') { const b = FURN.bed; settle(b[0] + 0.55, 0.56, (b[2] + b[3]) / 2, b[1], (b[2] + b[3]) / 2); H.bedNap = true; return; }/* in, by the pillows, facing the TV */
  if (h.k === 'blanket') { settle(5.6, 0.55, 8.9, 4.4, 8.3); H.chaiseNap = true; return; }/* onto the pink throw, curled, facing the room */
  if (h.k === 'records') { goTo(null, APT.records); openFlow(true); }
  if (h.k === 'map') { const sp = wallMapSpot(); if (sp) goTo(null, [sp[0] + 0.5, sp[1]]); openWallMap(); }
  if (h.k === 'dogbed') { const [u, v] = FURN.dog; settle(u, 0.1, v, u - 1, v + 0.1); H.nap = true; } }/* in, turned round to face the room (the bed's against the map wall now), and down at once */

// ---------------------------------------------------------------- busy: Miko is in the middle of something (an instrument, the TV or the console, the balcony chair,
// curled up in a bed, in the bath, at the fish, the records, eating): the tools that would break it (the telescope, the camera, the glasses
// case, the radio, the map, the glasses, home) wait; only the moment's own keys and its way out work. One check, read by every tool's key.
export function busy() { return busyCore() || !!(S.indoor && (H.nap || H.bedNap || H.chaiseNap)); }
/* (2026-12-13, the owner: learn-by-doing tips) the same without the naps: curled up in a bed, Q (the radio), M (the map) and I (the glasses)
   still work, with nothing to break (music in bed is what a player wants). The other keys still wait */
export function busyCore() { if (!S.indoor) return false; return !!(S.tvFocus || H.flow || H.tank || PLAY.on || VB.on || (rip && rip.in) || dog.eatT > 0 || wallMapOpen() || actBusy()); }
/* (2026-12-29) the thing she is at, up close: '' for none. The pad's buttons (controls.js), the touch buttons (touch.js) and the stick below read it */
export function closeLook() { if (!S.indoor) return ''; const B = document.body.classList; return S.tvFocus ? 'tv' : H.flow ? 'records' : H.tank ? 'tank' : PLAY.on ? 'play' : VB.on ? 'chair' : ACT.on || (wallMapOpen() ? 'map' : B.contains('flipon') ? 'flip' : B.contains('noteon') ? 'note' : ''); }
window.__mikoClose = closeLook;
/* the stick walks away from it, as W A S D does: it has to have been let go since she sat down to it, or be held on a good while */
const ST = { at: '', arm: false, t: 0 };
function stickOff(dt) { const l = closeLook(); if (l !== ST.at) { ST.at = l; ST.arm = false; ST.t = 0; } if (!l || l === 'flip' || l === 'chair' || (l === 'pc' && PC.cur && PC.cur.win) || S.menuOpen || con.level) return;/* (the flip book's stick turns its pages; off the chair she walks by herself; an app on a computer has the letters) */
  const m = padMove(), d = m ? Math.hypot(m.x, m.y) : 0; if (d < 0.3) { ST.arm = true; ST.t = 0; return; } if (d < 0.6 || (ST.t += dt) < (ST.arm ? 0.12 : 0.8)) return; ST.t = 0;
  if (l === 'tv') setFocus(false); else if (l === 'records') openFlow(false); else if (l === 'tank') setTank(false); else if (l === 'play') stopPlay(); else for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { code: 'KeyW', key: 'w', bubbles: true, cancelable: true })); }
/* the same line as the touch buttons say it (touch.js): [key, word] for what works now; null where the page has its own way out */
window.__mikoCloseKeys = () => { const l = closeLook(), ch = [['ArrowLeft', 'Prev'], ['ArrowRight', 'Next']], out = ['KeyX', 'Leave']; if (l === 'tv') return con.level ? null : !H.on ? [['KeyC', 'Turn on'], out] : CH[H.ch].con ? [['Enter', 'Start'], ...ch, ['KeyC', 'TV off'], out] : [...ch, ['KeyC', 'Turn off'], ['KeyF', H.full ? 'Small' : 'Full'], out];
  if (l === 'records') return [...ch, out]; if (l === 'pc') return [['KeyX', PC.cur && PC.cur.win ? 'Close' : 'Leave']]; if (l === 'chair') return [['KeyC', 'Puff'], ['KeyR', 'Radio'], out]; if (l === 'look' && ACT.hint.startsWith('c again')) return [['KeyC', 'Again'], out]; return ['tank', 'play', 'look', 'lava'].includes(l) ? [out] : null; };
S.busy = busy; window.__mikoBusy = busy; S.busyCore = busyCore; window.__mikoBusyCore = busyCore;
/* (2026-12-13, the owner: sleep and the dream, dream.js) woken from a dream: out of the nap, so she doesn't curl straight back up */
export function napEnd() { H.nap = H.bedNap = H.chaiseNap = false; H.woke = true; }
// ---------------------------------------------------------------- keys (capture phase, before the game's own handlers)
addEventListener('keydown', e => {
  if (!S.indoor || !document.body.classList.contains('playing') || S.menuOpen || (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) return;/* (the ESC menu over a moment: its keys are the menu's) */
  const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (H.tank) { if (/^Key[WASD]$/.test(e.code)) { if (!e.repeat) setTank(false); return; } if (e.code === 'KeyX') { if (!e.repeat) setTank(false); eat(); } else if (e.code === 'KeyC') eat(); return; }/* (X, or walking off) */
  if (PLAY.on) { if (playKey(e, true)) eat(); return; }/* at the keyboard or the kit: the keys are the instrument */
  if (VB.on) { if (vibeKey(e)) eat(); return; }/* on the balcony chair: C puffs, X gets up, walking off walks */
  const k = e.code, MOVE = /^Key[WASD]$/.test(k), ARROW = /^Arrow/.test(k), GO = k === 'Space' || k === 'Enter'; if (S.tvFocus || H.flow) H.hintT = 6;
  if (H.flow) {/* at the records: the arrows turn the sleeves; X or walking off (the key still walks her) leaves */
    if (MOVE) { if (!e.repeat) { openFlow(false); if (window.__mikoLock) window.__mikoLock(); } return; }
    if (k === 'ArrowRight' || k === 'ArrowLeft') flip(k === 'ArrowRight' ? 1 : -1); else if (k === 'KeyX') { if (!e.repeat) { openFlow(false); if (window.__mikoLock) window.__mikoLock(); } } else if (k !== 'KeyC' && !ARROW && !GO) return;
    eat(); return; }
  if (!H.ready) return;
  /* (2026-12-29, the owner: "x to focus on the tv, then c to turn it on and off", "or simply walk away too") in front of a set: the same few keys whatever it shows */
  if (S.tvFocus) { const c = CH[H.ch], lim = H.on && !!c.con; if (con.level) { if (con.key(k, true)) eat(); return; }/* (the console is on: its keys are its own) */
    if (k === 'KeyX') { if (!e.repeat) setFocus(false); eat(); return; }
    if (k === 'KeyC') { if (!e.repeat) power(!H.on); eat(); return; }
    if (MOVE) { if (!e.repeat) setFocus(false); return; }/* she walks away: the same key walks her off */
    if (GO || k === 'NumpadEnter') { if (!e.repeat) { if (lim) { if (H.full) setFull(false); H.staticT = 0; con.key('Enter', true); } else if (!H.on) power(true); } eat(); return; }/* (Enter turns the console on; on a dark set, the set) */
    if (!H.on) { if (ARROW || k === 'KeyF') eat(); return; }
    if (k === 'KeyF') { if (!e.repeat && (H.full || !lim)) setFull(!H.full, true); eat(); return; }/* whatever's on, full and sharp (the console has the whole window once it is on) */
    if (k === 'ArrowLeft' || k === 'ArrowRight') { if (!e.repeat) tune(H.ch + (k === 'ArrowRight' ? 1 : -1)); eat(); return; }
    if (k === 'ArrowUp' || k === 'ArrowDown') { volume(k === 'ArrowUp' ? 1 : -1); eat(); }
    return; }
  if ((k === 'Tab' || k === 'KeyX') && closeLook()) return;/* (something is open already, the note, the map, the flip book, a painting: the key is that one's, X there means leave) */
  if (k === 'Tab' && !e.repeat && PICK.cur && PICK.list.length > 1 && prompt.classList.contains('on')) { nextPick(); eat(); return; }/* Tab: the next thing in reach */
  if (k === 'KeyX' && !e.repeat && !document.body.classList.contains('ob-near')) { const h = PICK.cur && prompt.classList.contains('on') ? PICK.cur : hot(local()); if (h) { use(h); eat(); } }/* (by the opening's glasses, X is theirs) *//* (X does what the prompt says: the chosen one) */
}, true);
addEventListener('keyup', e => { if (PLAY.on) playKey(e, false); if (!H.ready) return; con.key(e.code, false); }, true);
addEventListener('mousemove', e => { if ((S.tvFocus || H.flow) && (e.movementX || e.movementY)) H.hintT = Math.max(H.hintT, 3); }, true);/* (the line at the foot comes back with a move of the mouse) */

// ---------------------------------------------------------------- every frame
let THINGS = null; import('./homethings.js').then(m => { THINGS = m; }).catch(e => console.warn('[flat] things', e));/* what Miko has earned, each in its place */
let TOYS = null; import('./flattoys.js').then(m => { TOYS = m; }).catch(e => console.warn('[flat] toys', e));/* the ball, the frisbee */
export function updateHome(dt) {
  if (!H.ready) { if (APT.group && APT.tv) build(); else return; }
  const indoor = S.indoor, L = indoor ? local() : null;
  if (L && !S.tvFocus) { const w = inLiving(L) ? 1 : FURN.built && inBedroom(L) ? 2 : 0; if (w) H.tv = w; }/* (the set at hand: the one in her room) */
  updateOcc(dt, L ? L.u : 0, L ? L.v : 0, indoor);/* the flat's walls: what reaches her ears from each room (audio.js) */
  // Miko on the chaise, still: curls up
  if (indoor) { furnish(); for (const f of FURN.anim) f(dt); if (TOYS) TOYS.updateToys(dt); if (THINGS) THINGS.updateThings(); }/* the fish, the plants, the bubbles, the plasma ball */
  if (H.nap && !dog.mv && (dog.speed > 0.15 || !inDogBed(L))) H.nap = false;/* (not while she's still getting in) */
  if (H.bedNap && !dog.mv && (dog.speed > 0.15 || !onBed(L))) H.bedNap = false;
  H.bedT = H.bedNap && dog.curl > 0.3 ? (H.bedT || 0) + dt : 0; if (H.bedT > 2 && !TVS[1].on && !S.tvFocus) tip('tv-from-bed', 'From bed, {use} watches the TV', { ttl: 8, ok: () => H.bedNap && !TVS[1].on });/* (2026-12-13, the owner: learn-by-doing tips) */
  if (H.bedNap && S.tvFocus) learn('tv-from-bed');
  if (H.chaiseNap && !dog.mv && (dog.speed > 0.15 || !onChaise(L))) H.chaiseNap = false;
  updatePlay(dt, L, indoor); updateVibe(dt, L, indoor); tubRipples(dt, L); if (indoor) stickOff(dt);
  if (H.tank && (!indoor || (L && Math.hypot(L.u - FURN.tank[0], L.v - FURN.tank[1]) > 1.8))) setTank(false);/* she wandered off */
  // lying flat (lieWant) on the sofa, the chaise or on top of the bed once she's been still a moment; curled up (curlWant, which wins) in
  // her pink bed or once she's got into bed (X); miko.js reads both
  const still = (dog.idleT > 1.5) && !S.tvFocus;
  dog.curlWant = !!(indoor && ((inDogBed(L) && (dog.idleT > 1.8 || H.nap)) || (H.bedNap && onBed(L)) || (H.chaiseNap && onChaise(L))));/* (her pink bed: still for 1.8 s and she curls up in it; any step gets her up) */
  { const T = APT.tub; dog.tubWant = !!(indoor && T && L && L.u > T[0] && L.u < T[1] && L.v > T[2] && L.v < (T[6] || T[3]) && L.y < T[4] + 0.1 && dog.idleT > 0.3); }/* (down in the tub, still: she sits in the water, head and shoulders out) */
  dog.lieWant = !!(indoor && !dog.curlWant && still && (onChaise(L) || onCouch(L) || onBed(L)));
  dog.soft = !!(indoor && L && (onChaise(L) || onCouch(L) || onBed(L) || (inDogBed(L) && L.y > 0.04)));/* (soft underfoot: actors.js sinks her steps a little) */
  /* softY: where the cushion's top really is over the collider she stands on (miko.js sinks her into it lying or curled): the pink bed's
     cushion 0.095, the bed's mattress 0.51 by the pillows and the duvet 0.555 past them, the chaise's blanket 0.55, the sofa's seat 0.52 */
  { const top = !indoor || !L ? null : inDogBed(L) ? 0.095 : onBed(L) ? (L.y > 0.6 ? L.y - 0.03 : L.u < 0.95 ? 0.51 : 0.555) : onChaise(L) ? 0.55 : onCouch(L) ? 0.52 : null; dog.softY = top === null ? 0 : clamp(top - L.y, -0.1, 0.1); }
  /* (2026-12-05, the owner: her back half sank into the pillows) lying or curled on the big bed, her whole length stays clear of the pillows
     leaning on the headboard (their faces run from u 0.47 up top to 0.68 at the mattress): she eases forward along the bed till it does */
  if (indoor && L && !dog.mv && onBed(L) && L.y < 0.62 && (dog.lie > 0.3 || dog.curl > 0.3)) { const g = APT.group, fu = Math.sin(dog.yaw), fz = Math.cos(dog.yaw);
    _p.set(1, 0, 0).transformDirection(g.matrixWorld); const ex = Math.abs(fu * _p.x + fz * _p.z) * (dog.curl > 0.3 ? 0.2 : 0.34) + (dog.curl > 0.3 ? 0.03 : 0.05), need = 0.7 - (L.u - ex);
    if (need > 0.004) { const s = Math.min(need, dt * 0.8); dog.pos.x += _p.x * s; dog.pos.z += _p.z * s; } }
  if (FURN.screen2 && screen) {
    if (!hud2) { const sc = FURN.screen2; hud2 = new THREE.Mesh(sc.geometry, hudPlane.material); hud2.position.copy(sc.position); hud2.quaternion.copy(sc.quaternion); hud2.translateZ(0.002); hud2.visible = false; sc.parent.add(hud2); NOFILT.add(sc); NOFILT.add(hud2); } }
  // prompts
  updateWallMap(dt, indoor);
  updateActs(dt, L, indoor);
  try { updateLights(dt, L, indoor, TVS[0].on || TVS[1].on); } catch (e) { if (!H.lErr) { H.lErr = true; console.error(e); } }/* (the lights never stop the game) */
  try { updatePC(dt, L, indoor); } catch (e) { if (!H.pErr) { H.pErr = true; console.error(e); } }/* (nor the computers) */
  const h = indoor && !S.tvFocus && !H.flow && !H.tank && !PLAY.on && !VB.on && !ACT.on && !wallMapOpen() ? hot(L, dt) : (hot(null, dt), null); prompt.classList.toggle('on', !!h); if (h && prompt.dataset.t !== h.label) { prompt.dataset.t = h.label; prompt.innerHTML = h.label.replace(/^[XC](?= )/, '<b>$&</b>'); }
  { const alt = h && PICK.list.length > 1 ? 'Tab next' : ''; if ((prompt.dataset.alt || '') !== alt) { if (alt) prompt.dataset.alt = alt; else delete prompt.dataset.alt; } }/* (two or more in reach: Tab steps to the next) */
  showPick(h, !!h && window.__hudPrompt === prompt && !(dog.eatT > 0), dt);/* the paper corners round it, while its prompt holds the slot */
  const c = CH[H.ch], near = S.tvFocus || inLiving(L) || (FURN.built && inBedroom(L)), showHint = indoor && !H.tank && !PLAY.on && !VB.on && !ACT.on && (H.flow || (S.tvFocus && !con.level));
  document.body.classList.toggle('closeup', !!(PLAY.on || VB.on) && indoor);/* (an instrument, the balcony chair: the hud stays, but the line at the foot is theirs) */
  if (PLAY.on) { hint.classList.add('on'); setHint(hint, PLAY_HINT[PLAY.on]); }
  else if (VB.on && indoor) { const t = vibeHint(); hint.classList.add('on'); hint.classList.remove('rest'); setHint(hint, t); }/* on the balcony chair: the puff, the radio and the way out */
  else if (ACT.on && indoor) { hint.classList.toggle('on', !!ACT.hint); hint.classList.remove('rest'); if (ACT.hint) setHint(hint, ACT.hint); }/* (a close look: its way out) */
  else if (!H.tank) hint.classList.toggle('on', showHint);
  /* (2026-12-29) the line names what works now, nothing else (↑ ↓, the volume, still work: Controls has them) */
  if (showHint) { const f = H.full ? 'f small screen · ' : 'f full screen · ';
    const t = H.flow ? '← → turn the records · x leave' : !H.on ? 'c turn on · x leave' : c.con ? `enter turn on · ← → channel · c turn off TV · ${H.full ? f : ''}x leave` : `← → channel · c turn off · ${f}x leave`;
    if (setHint(hint, t)) H.hintT = 6; }
  hint.classList.toggle('rest', showHint && (H.flow || (H.on && !c.con)) && (H.hintT -= dt) < 0);/* a picture playing (and at the records): the line steps aside after a moment; any key or the mouse brings it back */
  if (!indoor && (S.tvFocus || H.flow)) { setFocus(false); openFlow(false); } if (!indoor || !TVS.some(T => T.on && CH[T.ch].con)) con.sleep(); else con.vol = AU.on ? H.vol * (con.level ? 1 : S.tvFocus ? 0.7 : near ? 0.3 : 0.06) : 0;/* (off its channel, or out of the flat, the console is let go) */
  // the sets: each its own picture and its own sound; the LED strip behind the living room's follows its picture
  hudPlane.visible = false; if (hud2) hud2.visible = false;
  if (!TVS[0].on && !TVS[1].on) { for (const o of vids) if (o) { if (o.gain) o.gain.gain.value = 0; if (o.gain2) o.gain2.gain.value = 0; } for (const m of glowM) m.color.setRGB(0, 0, 0); glowL.i = 0; if (H.full) setFull(false); return; }
  const tvIn = indoor || !!S.dreamOn;/* (2026-12-13, the owner: dream sound: a set left on at bedtime keeps playing through the dream) */
  if (!tvIn) { if (H.warmIn) { stopAll(); H.warmIn = false; } } else if (!H.warmIn || (H.wk = (H.wk || 0) + 1) % 60 === 0) { warm(); H.warmIn = true; }
  const fr = H.frame++, R = [null, null]; let conDone = false;
  for (let k = 0; k < 2; k++) { const T = TVS[k], mesh = k ? FURN.screen2 : screen; if (!mesh) continue; if (!T.on) { mesh.material = k ? FURN.off : offM; continue; }
    const c = CH[T.ch], ov = c.src ? vids[T.ch] : null, loading = !!ov && (ov.el.readyState < 3 || ov.el.seeking) && (T.waitT = (T.waitT || 0) + dt) < 12;/* static until the picture is really there */
    let col = null, fEl = null, fAsp = 16 / 9;
    if (T.staticT > 0 || loading) { T.staticT -= dt; const im = T.stX.createImageData(160, 90), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } T.stX.putImageData(im, 0, 0);
      T.stX.fillStyle = '#3aff6a'; T.stX.font = 'bold 14px monospace'; T.stX.fillText(`CH ${T.ch + 1}`, 118, 18); T.stT.needsUpdate = true; T.mat.map = T.stT; mesh.material = T.mat; col = ZONES.map(() => [0.25, 0.25, 0.27]); fEl = T.stC; }
    else if (c.con) { if (!conDone) { conDone = true; if ((con.update(dt, S.tvFocus) || H.reup) && !H.full) { H.reup = false; fitTex(gameT, gameC); gameT.needsUpdate = true; } } T.mat.map = gameT; mesh.material = T.mat; if ((fr & 31) === 0) col = avg(gameC)/* (the console's picture read back four times less often: each read waits on the GPU) */; fEl = gameC; }/* (one console: both sets on it show the same game) */
    else if (c.draw !== undefined) { const cv = toonCanvas(); if (!toonT) { toonT = new THREE.CanvasTexture(cv); toonT.colorSpace = THREE.SRGBColorSpace; toonT.generateMipmaps = false; toonT.minFilter = THREE.LinearFilter; } if (toon(c.draw)) toonT.needsUpdate = true; T.mat.map = toonT; mesh.material = T.mat; if (!k && (fr & 15) === 0) col = avg(cv); fEl = cv; }
    else { const o = vids[T.ch]; if (o && o.el.readyState >= 2) { T.mat.map = o.tex; mesh.material = T.mat; if (S.noTvHalf ? (fr & 5) === 0 : !k && (fr & 7) === 0) col = avg(o.el);/* (the LED strip's colours: the living room's set only, the bedroom's were read for nothing; each read pulls a whole video frame back off the GPU. S.noTvHalf: as before) */ fEl = o.el; if (o.el.videoWidth) fAsp = o.el.videoWidth / o.el.videoHeight; } }
    R[k] = { col, fEl, fAsp, px: fEl === T.stC }; }
  { const F = R[H.tv === 2 ? 1 : 0]; if (H.full && F && F.fEl) fullFrame(F.fEl, F.fAsp, F.px); }
  // the picture's sound: from each set showing it, through the flat's walls (audio.js), silent outside it
  for (let i = 0; i < vids.length; i++) { const o = vids[i]; if (!o) continue; const w = T => tvIn && AU.on && T.on && i === T.ch && T.staticT <= 0 && CH[i].src ? 0.85 : 0, w0 = w(TVS[0]), w1 = w(TVS[1]);
    if (o.gain) o.gain.gain.value = damp(o.gain.gain.value, w0, 6, dt); if (o.gain2) o.gain2.gain.value = damp(o.gain2.gain.value, w1, 6, dt); if (!o.gain) o.el.volume = clamp(Math.max(w0, w1) * H.vol, 0, 1); }
  // LED glow follows the living room's picture (dark with it off)
  const col = TVS[0].on ? R[0] && R[0].col : ZONES.map(() => [0, 0, 0]);
  if (col) H.zones = col; const zk = 1 - Math.exp(-dt * 6);
  if (H.zones) H.zones.forEach((z, i) => glowM[i] && glowM[i].color.lerp(_c.setRGB(z[0], z[1], z[2]), zk));
  glowL.color.setRGB(0, 0, 0); for (const m of glowM) glowL.color.add(m.color); glowL.color.multiplyScalar(0.45); glowL.i = 0.35 + 0.35 * Math.max(glowL.color.r, glowL.color.g, glowL.color.b);
}
const _h = {};
function avg(src) { try {
    avgX.drawImage(src, 0, 0, 16, 9); const d = avgX.getImageData(0, 0, 16, 9).data;
    return ZONES.map(z => { let r = 0, g = 0, b = 0, n = 0; for (let y = z.r[2]; y < z.r[3]; y++) for (let x = z.r[0]; x < z.r[1]; x++) { const i = (y * 16 + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return hue(r / n / 255, g / n / 255, b / n / 255); });
  } catch (e) { return null; } }
// what a smart strip does with a colour: keep its hue, push the saturation, keep it soft — darker scenes glow less
function hue(r, g, b) { _c.setRGB(r, g, b); _c.getHSL(_h); const lum = 0.3 * r + 0.59 * g + 0.11 * b; _c.setHSL(_h.h, Math.min(1, _h.s * 1.7 + 0.2), 0.5);
  const k = 0.12 + 0.55 * Math.min(1, lum * 1.6); return [_c.r * k, _c.g * k, _c.b * k]; }
