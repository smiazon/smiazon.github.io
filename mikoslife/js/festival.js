// ============================================================================
//  The festival on the big parking lot between Rue Dupré and Rue Saint-Paul Ouest:
//  a ground-support truss stage (white pitched roof, a white neon lip, an upstage LED
//  wall with the album's artwork glowing in it, a neon-wire mandala hung behind the
//  band, portrait LED screens on side truss towers, hanging line arrays), a five-piece
//  band in paint-splattered neon on graffiti-painted gear and a rainbow-wrapped kit, a
//  fenced crowd whose light-up wristbands follow the show, and a full rig — moving
//  heads, lasers, floor washes, strobes, blinders — that runs one programmed sequence,
//  song after song, for the grounds and the streets round them (not the whole city).
//  Nothing in the city is removed: the lot was empty asphalt.
// ============================================================================
import { buildPlus, updatePlus, catLine, catDist, inAct, roam, CAT } from './festplus.js';/* (2026-12-25: the catwalk and the X, the crew, the guards, the rides and stalls) */
import { has as hasMedia } from './media.js';
import { THREE, S, scene, camera, PI, TAU, clamp, lerp, mat, Batch, BOX, BOXB, CYL, CYLB, CYL6, SPH, SPH0, CONEB, matProps, mkCanvas, glowTex, blobTex, PSys, addObb, TERR, addLight, VIBE, skinParts, Q, figFlat } from './core.js';
import { heightAt, maskAt, M, NO_BARRIER } from './world.js';
import { AU, recBuf } from './audio.js';
import { toOvl, psOvl } from './fireworks.js';/* (the show's lights over every look, in their own colours) */
import { Body, PEOPLE, seeded, PropSet, bake, M4, FLAT } from './people.js';
import { Wristbands } from './wristband.js';
import { Performer, seatAt } from './performers.js';
import { truckParts, truckSide, TRADES, TRUCK, truckStop } from './foodtruck.js';
import { skyDark } from './details.js';/* (2026-12-24, Step 2 nature: the beams wait for the dark) */
import { twin, pbrScan } from './pbr.js';/* (2026-12-23, Step 2 realism, the owner: "Materials: real roughness and normal maps": the band's lacquered gear in Human vision, pbr.js) */

// ---------------------------------------------------------------- the lot's frame
// forward (stage → crowd) runs down the lot along its Saint-Paul edge; local +x is the audience's right
const SP0 = [-222.1, 712.5], SP1 = [-138.0, 594.5];
const FZ = (() => { const dx = SP1[0] - SP0[0], dz = SP1[1] - SP0[1], l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();
const XA = [FZ[1], -FZ[0]];
const RY = Math.atan2(FZ[0], FZ[1]);
const O = [SP0[0] + XA[0] * 24.2 + FZ[0] * 26, SP0[1] + XA[1] * 24.2 + FZ[1] * 26];// the middle of the stage's front edge
const W = (lx, lz) => [O[0] + lx * XA[0] + lz * FZ[0], O[1] + lx * XA[1] + lz * FZ[1]];
const WD = (dx, dy, dz) => [dx * XA[0] + dz * FZ[0], dy, dx * XA[1] + dz * FZ[1]];
/* the whole parking lot, in stage coordinates (from the City's lot outline): the festival grounds are all of it */
const LOT = [[44.5, 44.3], [44.3, 90.6], [45.8, 141.3], [24.7, 142.2], [2.4, 142.4], [2.0, 120.4], [-1.5, 119.3], [-5.0, 119.5], [-24.2, 118.9], [-24.2, -26.0], [17.1, -26.7], [17.2, -18.9], [23.0, -19.1], [23.8, 44.6]];
function insetPoly(P, d) { let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; } const sg = A > 0 ? 1 : -1;
  const nrmE = (a, b) => { const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; return [-tz / l * sg, tx / l * sg]; };
  return P.map((p, i) => { const n1 = nrmE(P[(i - 1 + P.length) % P.length], p), n2 = nrmE(p, P[(i + 1) % P.length]); let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml; const k = d / Math.max(0.35, mx * n1[0] + mz * n1[1]); return [p[0] + mx * k, p[1] + mz * k]; }); }
function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
/* the food trucks along the Saint-Henri fence (their centres down the lot) and the standing tables in front, set between the trucks'
   queues so a table's eaters never stand in a line */
const TRUCK_Z = [95.4, 104.7, 114.0, 123.3, 132.6], TABLE_Z = [91.2, 100.0, 109.4, 118.7, 128.0];
const FENCE = insetPoly(LOT, 1.3), CROWD_IN = insetPoly(LOT, 2.6), GATES = [[47.9, 56.1], [96, 104]];
const MAIN_GATE = [25.0, 32.0], FLOOD = [], LBUL = [], CHILL = [];/* the main entrance on Rue Saint-Henri; floodlights and string bulbs drawn as glows each frame; the chill-out tables */
const toLocal = (x, z) => { const dx = x - O[0], dz = z - O[1]; return [dx * XA[0] + dz * XA[1], dx * FZ[0] + dz * FZ[1]]; };
function lotDist(x, z) {/* how far outside the festival fence a world point is (0 inside) */ const [lx, lz] = toLocal(x, z); if (inPoly(LOT, lx, lz)) return 0; let bd = 1e9;
  for (let i = 0, j = LOT.length - 1; i < LOT.length; j = i++) { const a = LOT[j], b = LOT[i], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((lx - a[0]) * ex + (lz - a[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1); bd = Math.min(bd, Math.hypot(lx - a[0] - ex * t, lz - a[1] - ez * t)); } return bd; }
NO_BARRIER.push(insetPoly(LOT, -1.2).map(([x, z]) => W(x, z)));/* the City's own fences inside the lot (a small fenced patch) give way to the festival's */
export const FEST = { O, RY, W, seek: t => { FA.live = t - Date.now() / 1000; if (FA.el && FA.ok) FA.el.currentTime = t; else FA.seekTo = t; },
  time: () => (FA.ok && FA.el && !FA.el.paused ? FA.el.currentTime : liveT()), dur: () => FA.dur || DUR0, cues: () => CUES, label: t => cueLabel(t),
  meter: () => { if (!FA.outAn) return null; const a = new Float32Array(FA.outAn.fftSize); FA.outAn.getFloatTimeDomainData(a); let r = 0; for (const v of a) r += v * v; const f = new Uint8Array(FA.outAn.frequencyBinCount); FA.outAn.getByteFrequencyData(f); let lo = 0, hi = 0; for (let i = 1; i < 6; i++) lo += f[i]; for (let i = 100; i < 300; i++) hi += f[i]; return { rmsDb: +(20 * Math.log10(Math.sqrt(r / a.length) + 1e-9)).toFixed(1), low: +(lo / 5).toFixed(0), high: +(hi / 200).toFixed(0) }; },
  fw: () => ({ q: FW.queue.length, live: FS.live, day: VIBE.day }), dbg: () => ({ ok: FA.ok, dur: FA.dur, t: FA.el ? FA.el.currentTime : null, paused: FA.el ? FA.el.paused : null, E: +FA.E.toFixed(2), kick: +FA.kick.toFixed(2), cue: FA.cue, drop: +(FA.dropT || 0).toFixed(2), fw: +(FA.fwFlash || 0).toFixed(2), Es: +(FA.Es || 0).toFixed(2), band: BANDON, refl: FA.refl.length, occl: +FA.occl.toFixed(2), ctx: AU.ctx ? AU.ctx.state : null, on: AU.on }) };

let seed = 90210; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const h21 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const V3 = THREE.Vector3;

/* the backdrop when the owner's picture isn't on this copy: bright paint strokes and spray on black, in the show's colours */
function paintedBackdrop() { const c = mkCanvas(1024, 512), g = c.getContext('2d'); let sd = 4242; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#07060a'; g.fillRect(0, 0, 1024, 512); const cols = ['#ff1e9a', '#8cff0d', '#1028ff', '#9419ff', '#ff0a08', '#ffffff', '#0de6ff', '#ff6b05', '#ffd21a'];
  g.lineCap = 'round'; for (let i = 0; i < 220; i++) { g.strokeStyle = cols[i % cols.length]; g.globalAlpha = 0.35 + r() * 0.55; g.lineWidth = 3 + r() * 16; g.beginPath(); let x = r() * 1024, y = r() * 512; g.moveTo(x, y);
    for (let k = 0; k < 3; k++) { const x2 = x + (r() - 0.5) * 260, y2 = y + (r() - 0.5) * 160; g.quadraticCurveTo((x + x2) / 2 + (r() - 0.5) * 80, (y + y2) / 2 + (r() - 0.5) * 80, x2, y2); x = x2; y = y2; } g.stroke(); }
  for (let i = 0; i < 2600; i++) { g.globalAlpha = r() * 0.8; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(r() * 1024, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  g.globalAlpha = 1; return new THREE.CanvasTexture(c); }
// ---------------------------------------------------------------- the concert: one live album, cued song by song
/* the user's cue sheet (times into the album): what the rig, the lasers and the wristbands do in each song; everything
   between songs is a blackout, the house lights come up at the end, and the whole concert loops */
const AUDIO_SRC = 'audio/festival/concert.mp3', DUR0 = 3998;
const ts = s => { const p = s.split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };
const C = { pink: [1, 0.08, 0.6], lime: [0.55, 1, 0.05], dblue: [0.06, 0.16, 1], purple: [0.58, 0.1, 1], red: [1, 0.04, 0.03], white: [1, 1, 1], cyan: [0.05, 0.9, 1], orange: [1, 0.42, 0.02], yellow: [1, 0.82, 0.1], amber: [1, 0.6, 0.14], dred: [0.62, 0.02, 0.03], blue: [0.08, 0.32, 1], ice: [0.55, 0.8, 1], warm: [1, 0.78, 0.5], rose: [1, 0.3, 0.62], magenta: [0.95, 0.02, 0.45], green: [0.05, 1, 0.12], violet: [0.4, 0.1, 0.95] };
const RAINBOW = [C.pink, C.lime, C.dblue, C.purple, C.red, C.white];
const CUES = [
  ['0:00', '0:15', { k: 'black' }],
  ['0:15', '5:13', { k: 'song', n: 1, bpm: 190, pal: [C.pink, C.lime, C.cyan, C.purple, C.orange, C.red, C.white], las: true, wb: 'beat', rig: 'full', rainbow: true }],
  ['5:13', '5:20', { k: 'black' }],
  ['5:20', '9:00', { k: 'song', n: 2, bpm: 72, pal: [C.blue, C.ice, C.dblue], las: false, wb: 'beat', rig: 'full', confetti: ['6:13', '7:19'] }],
  ['9:00', '9:08', { k: 'black' }],
  ['9:08', '12:35', { k: 'song', n: 3, bpm: 115, pal: [C.red, C.dred, C.orange], las: true, lasPal: [C.red, C.orange], wb: 'beat', rig: 'full' }],
  ['12:35', '12:50', { k: 'black' }],
  ['12:50', '15:25', { k: 'song', n: 4, bpm: 94, pal: [C.yellow, C.warm], las: false, wb: null, rig: 'stage', soft: true }],
  ['15:25', '19:34', { k: 'song', n: 4, bpm: 94, pal: [C.yellow, C.amber, C.warm], las: false, wb: 'beat', rig: 'full' }],
  ['19:34', '19:40', { k: 'black' }],
  ['19:40', '21:11', { k: 'song', n: 5, bpm: 138, pal: [C.purple, C.violet], las: false, wb: null, rig: 'stage', soft: true }],
  ['21:11', '24:42', { k: 'song', n: 5, bpm: 138, pal: [C.white, C.purple, C.blue, C.red], las: false, wb: 'beat', rig: 'full', strobe: true }],
  ['24:42', '25:04', { k: 'black' }],
  ['25:04', '28:33', { k: 'song', n: 6, bpm: 85, pal: [C.red, C.rose, C.magenta], las: false, wb: null, rig: 'full' }],
  ['28:33', '28:48', { k: 'black' }],
  ['28:48', '31:58', { k: 'song', n: 7, bpm: 114, pal: [C.warm, C.amber], las: false, wb: null, rig: 'piano', soft: true }],
  ['31:58', '32:36', { k: 'black' }],
  ['32:36', '36:32', { k: 'song', n: 8, bpm: 136, pal: [C.blue, C.purple, C.violet], las: false, wb: null, rig: 'full' }],
  ['36:32', '37:06', { k: 'black' }],
  ['37:06', '37:32', { k: 'wbonly', pal: RAINBOW, wb: 'solid' }],
  ['37:32', '41:47', { k: 'song', n: 9, bpm: 138, pal: RAINBOW, las: true, wb: 'heavy', rig: 'dim', rainbow: true }],
  ['41:47', '42:05', { k: 'black' }],
  ['42:05', '46:50', { k: 'song', n: 10, bpm: 140, pal: RAINBOW, las: false, wb: 'beat', rig: 'full', rainbow: true }],
  ['46:50', '47:22', { k: 'black' }],
  ['47:22', '51:30', { k: 'song', n: 11, bpm: 90, pal: [C.amber], las: false, wb: null, rig: 'spots3', soft: true }],
  ['51:30', '55:40', { k: 'song', n: 12, bpm: 130, pal: [C.red, C.green], las: true, lasPal: [C.red, C.green], wb: 'laser', rig: 'lasers' }],
  ['55:40', '59:15.5', { k: 'song', n: 13, bpm: 141, pal: [C.orange, C.dred, C.yellow], las: false, wb: 'beat', rig: 'full', rise: true }],
  ['59:15.5', '1:01:13', { k: 'song', n: 13, bpm: 141, pal: [C.orange, C.yellow, C.dred, C.white], las: false, wb: 'beat', rig: 'full', confetti: ['59:15.5', '1:00:37'], fireworks: ['59:15.5', '1:00:37'] }],
  ['1:01:13', '1:01:37.7', { k: 'black' }],
  ['1:01:37.7', '1:05:25', { k: 'song', n: 14, bpm: 118, pal: RAINBOW, las: true, wb: 'heavy', rig: 'full', rainbow: true, kick1: true, confetti: ['1:04:37', '1:05:25'], fireworks: ['1:04:37', '1:05:25'] }],
  ['1:05:25', '1:05:40', { k: 'black' }],
  ['1:05:40', '1:06:36', { k: 'house' }],
].map(([a, b, o]) => ({ t0: ts(a), t1: ts(b), ...o }));
const TRIG = []; for (const c of CUES) { for (const t of c.confetti || []) TRIG.push({ t: ts(t), k: 'confetti' }); for (const t of c.fireworks || []) TRIG.push({ t: ts(t), k: 'fireworks' }); }
const CONF_COL = [[1, 0.85, 0.3], [0.9, 0.92, 1], [1, 0.2, 0.6], [0.2, 0.6, 1], [0.6, 1, 0.2], [1, 0.45, 0.1], [0.75, 0.3, 1], [1, 1, 1]];
/* each song's video and its colour story: the LED wall's looks (cut every 8 bars), the tower screens', the word that flies across the wall.
   modes: 0 aurora 1 graffiti 2 orb 3 chevrons 4 bars 5 diamonds 6 warp 7 pixel rain 8 word 9 sunrise 10 stars */
const SONG = { 1: { w: [2, 5, 4, 8, 6], t: [4, 3], word: 'NEON' }, 2: { w: [0, 10, 2, 8], t: [0, 10], word: 'BLUE' }, 3: { w: [3, 1, 4, 8], t: [3, 4], word: 'FIRE' },
  4: { w: [9, 0, 8, 5], t: [0, 3], word: 'GOLD' }, 5: { w: [6, 5, 4, 8], t: [6, 4], word: 'ELECTRIC' }, 6: { w: [0, 2, 8, 10], t: [0, 10], word: 'LOVE' }, 7: { w: [10, 2], t: [10], word: 'STARS' },
  8: { w: [2, 6, 5, 8], t: [6, 0], word: 'SPHERES' }, 9: { w: [7, 4, 8], t: [7], word: 'FUN' }, 10: { w: [5, 2, 3, 8, 1], t: [3, 4], word: 'JOY' }, 11: { w: [10, 0], t: [10], word: 'HOME' },
  12: { w: [7, 4, 8], t: [7, 4], word: 'LASER' }, 13: { w: [9, 6, 2, 8], t: [9, 3], word: 'RISE' }, 14: { w: [2, 5, 6, 8, 4, 1], t: [3, 4, 6], word: 'FOREVER' } };

// ---------------------------------------------------------------- textures
function graffitiCanvas(W2 = 1024, H2 = 1024, dark = 0.06) {
  const c = mkCanvas(W2, H2), g = c.getContext('2d'); const bg = Math.round(dark * 255); g.fillStyle = `rgb(${bg},${bg},${bg + 4})`; g.fillRect(0, 0, W2, H2);
  const cols = ['#c8ff1a', '#ffe81a', '#ff3aa0', '#29e0ff', '#ff7a1a', '#9a5aff', '#ffffff', '#33ff88'];
  const words = ['NIGHT', 'MTL', 'LOVE', 'HELLO', 'SUMMER', 'LIVE', 'DREAM', 'STARS', 'PARADISE', 'COLOUR', 'SAINT-PAUL', 'LIGHT', 'ENCORE', 'JOY', 'SKY', 'FIRE', 'DANCE', '♥', '★', 'YES'];
  for (let i = 0; i < 260; i++) { g.strokeStyle = cols[i % cols.length]; g.globalAlpha = 0.35 + rnd() * 0.5; g.lineWidth = 2 + rnd() * 9; g.lineCap = 'round'; g.beginPath(); let x = rnd() * W2, y = rnd() * H2; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 180; y += (rnd() - 0.5) * 180; g.quadraticCurveTo(x + (rnd() - 0.5) * 90, y + (rnd() - 0.5) * 90, x, y); } g.stroke(); }
  for (let i = 0; i < 70; i++) { g.globalAlpha = 0.6 + rnd() * 0.4; g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.save(); g.translate(rnd() * W2, rnd() * H2); g.rotate((rnd() - 0.5) * 0.9); g.font = `${['bold ', '900 ', 'italic bold '][Math.floor(rnd() * 3)]}${Math.round(28 + rnd() * 96)}px "Arial Black","Impact",sans-serif`; const w = words[Math.floor(rnd() * words.length)]; g.fillText(w, 0, 0); g.strokeStyle = '#101010'; g.lineWidth = 2; g.strokeText(w, 0, 0); g.restore(); }
  for (let i = 0; i < 46; i++) { g.globalAlpha = 0.5 + rnd() * 0.4; g.strokeStyle = cols[Math.floor(rnd() * cols.length)]; g.lineWidth = 3 + rnd() * 6; g.beginPath(); g.arc(rnd() * W2, rnd() * H2, 12 + rnd() * 90, 0, TAU); g.stroke(); }
  for (let i = 0; i < 1800; i++) { g.globalAlpha = rnd() * 0.7; g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(rnd() * W2, rnd() * H2, 2 + rnd() * 3, 2 + rnd() * 3); }/* spray speckle */
  g.globalAlpha = 1; return c;
}
function swirlCanvas() {/* a gobo: the swirling spiral the floor washes throw on the stage */
  const c = mkCanvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = '#fff'; g.lineCap = 'round';
  for (let arm = 0; arm < 3; arm++) { g.beginPath(); for (let a = 0; a < 9; a += 0.05) { const r = 6 + a * 13, t = a + arm * TAU / 3; g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.lineWidth = 16; g.stroke(); }
  const gr = g.createRadialGradient(0, 0, 60, 0, 0, 128); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(-128, -128, 256, 256); return c;
}
function signCanvas(lines) { const c = mkCanvas(1024, 256), g = c.getContext('2d'); g.fillStyle = '#0c0c10'; g.fillRect(0, 0, 1024, 256); g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (px, wt, txt) => { let f = px; g.font = `${wt} ${f}px "Arial Black","Impact",sans-serif`; while (g.measureText(txt).width > 960 && f > 20) { f -= 4; g.font = `${wt} ${f}px "Arial Black","Impact",sans-serif`; } };/* shrink to fit the board */
  g.strokeStyle = '#c8b894'; g.lineWidth = 4; g.strokeRect(14, 14, 996, 228);/* a thin cream rule round the board */
  if (!lines[1]) { fit(140, 900, lines[0]); g.fillStyle = '#f4ecd8'; g.fillText(lines[0], 512, 136); return c; }/* (one line: larger, in the middle. It used to say "undefined" under the name) */
  fit(96, 900, lines[0]); g.fillStyle = '#f4ecd8'; g.fillText(lines[0], 512, 100);/* plain warm-white lettering */
  g.font = 'bold 44px "Arial",sans-serif'; { let f = 44; while (g.measureText(lines[1]).width > 940 && f > 16) { f -= 2; g.font = `bold ${f}px "Arial",sans-serif`; } } g.fillStyle = '#b8ad98'; g.fillText(lines[1], 512, 192); return c; }
/* (2026-12-25, the owner: "update the saintpaul festival too. even the graphics") the festival's own hand: cut paper in five inks, a sun, the river, hands up */
const INK = { night: '#241a5e', pink: '#ff4f8b', sun: '#ffc21a', orange: '#ff7a2a', sea: '#19b8c9', cream: '#fff3dc' };
function paperSun(g, x, y, r, n = 16) { g.save(); g.translate(x, y); g.fillStyle = INK.orange; for (let i = 0; i < n; i++) { g.rotate(TAU / n); g.beginPath(); g.moveTo(-r * 0.16, r * 1.12); g.lineTo(r * 0.16, r * 1.12); g.lineTo(0, r * (i % 2 ? 1.75 : 1.45)); g.fill(); } g.fillStyle = INK.sun; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.fillStyle = INK.night; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 0.34, -r * 0.08, r * 0.085, 0, TAU); g.fill(); } g.strokeStyle = INK.night; g.lineWidth = r * 0.08; g.lineCap = 'round'; g.beginPath(); g.arc(0, r * 0.08, r * 0.36, 0.25, PI - 0.25); g.stroke(); g.restore(); }
function paperWaves(g, w, y, h, cols) { cols.forEach((c, k) => { g.fillStyle = c; g.beginPath(); const yy = y + k * h; g.moveTo(0, yy); for (let x = 0; x <= w; x += 8) g.lineTo(x, yy + Math.sin(x / 34 + k * 1.7) * h * 0.38); g.lineTo(w, yy + 400); g.lineTo(0, yy + 400); g.fill(); }); }
function paperHands(g, w, y, n, c) { g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * w + Math.sin(i * 7.3) * 9, h = 34 + (i * 37 % 30), a = Math.sin(i * 3.1) * 0.25; g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 11; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, -h); g.stroke(); g.beginPath(); g.arc(0, -h, 9, 0, TAU); g.fill(); g.lineWidth = 4.5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(0, -h); g.lineTo(k * 5.5, -h - 17 + Math.abs(k) * 3); g.stroke(); } g.restore(); } }
const FONT_F = 'Fredoka,"Arial Rounded MT Bold","Arial Black",sans-serif';
function festBanner(lines) { const c = mkCanvas(1024, 256), g = c.getContext('2d'); g.fillStyle = INK.night; g.fillRect(0, 0, 1024, 256); paperWaves(g, 1024, 206, 17, [INK.sea, INK.pink, INK.orange]); for (const x of [92, 932]) paperSun(g, x, 104, 40, 14); g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (t, y, px, w, col) => { let f = px; g.font = `700 ${f}px ${FONT_F}`; while (g.measureText(t).width > w && f > 16) { f -= 3; g.font = `700 ${f}px ${FONT_F}`; } g.fillStyle = col; g.fillText(t, 512, y); };
  fit(lines[0], 82, 104, 690, INK.cream); fit(lines[1], 162, 42, 700, INK.sun); return c; }
let POSTN = 0;
function posterCanvas() {/* the poster, in three printings: the sun over the river, the night, the hands */
  const c = mkCanvas(512, 304), g = c.getContext('2d'), k = POSTN++ % 3, bg = [INK.cream, INK.night, INK.pink][k], tx = [INK.night, INK.cream, INK.cream][k]; g.fillStyle = bg; g.fillRect(0, 0, 512, 304);
  if (k === 1) for (let i = 0; i < 40; i++) { g.fillStyle = i % 3 ? INK.cream : INK.sun; g.beginPath(); g.arc((i * 97) % 512, (i * 53) % 190, 1.5 + i % 3, 0, TAU); g.fill(); }
  paperSun(g, 408, k === 2 ? 96 : 104, 44, 16); paperWaves(g, 512, 226, 20, k === 0 ? [INK.sea, INK.pink, INK.night] : [INK.sea, INK.orange, INK.night]); paperHands(g, 512, 292, 13, k === 0 ? INK.cream : INK.sun);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = tx; g.font = `700 62px ${FONT_F}`; g.fillText('FESTIVAL', 26, 58); g.fillStyle = k === 2 ? INK.night : INK.pink; g.font = `700 50px ${FONT_F}`; g.fillText('SAINT-PAUL', 27, 112);
  g.fillStyle = tx; g.font = `600 19px ${FONT_F}`; g.fillText('MUSIQUE · LUMIÈRE · SOCCER', 28, 154); g.fillText('TOUTE LA NUIT, VIEUX-MONTRÉAL', 28, 180);
  return c; }
function grilleTex(metal) {/* perforated steel (speaker grilles) or basket-weave grille cloth (the amps) */
  const c = mkCanvas(64, 64), g = c.getContext('2d');
  if (metal) { g.fillStyle = '#1c1d20'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#050506'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 8 + (y % 2 ? 4 : 0) + 2, y * 8 + 4, 2.4, 0, TAU); g.fill(); } }
  else { g.fillStyle = '#2a2520'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#4a4236' : '#1e1a16'; g.fillRect(x * 4, y * 4, (x + y) % 2 ? 4 : 2, (x + y) % 2 ? 2 : 4); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
function wbTex() {/* a wristband's LED: a solid round lens and its glow (tinted by the band's colour) */
  const c = mkCanvas(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.26, 'rgba(255,255,255,1)'); gr.addColorStop(0.31, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function dotTex() {/* the white-hot dot at the lens's centre */ const c = mkCanvas(64, 64), g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,1)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function hazeTex() {/* lit haze: a soft white falloff with no hot centre (blobTex is black: added, it drew nothing) */ const c = mkCanvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let i = 0; i <= 8; i++) { const r = i / 8; gr.addColorStop(r, `rgba(255,255,255,${(Math.exp(-r * r * 4.2) * (1 - r)).toFixed(3)})`); } g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; }
function wrapTex() {/* the drum shells' psychedelic wrap (the kit in the photos): hue bands warped into swirls, inked lines between them; seamless round the shell */
  const W2 = 512, H2 = 256, c = mkCanvas(W2, H2), g = c.getContext('2d'), im = g.createImageData(W2, H2), d = im.data;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const u = x / W2 * TAU, v = y / H2 * PI;
    const f = Math.sin(u * 2 + Math.sin(v * 3 + u) * 1.6) + 0.6 * Math.sin(v * 4 - u * 3 + Math.cos(u * 5) * 0.8), h = (((f * 0.32 + x / W2 * 2) % 1) + 1) % 1;
    const ln = Math.abs(Math.sin(f * 6.0)), l = ln < 0.1 ? 0.08 : 0.52 + 0.08 * Math.sin(f * 11), q = l < 0.5 ? 2 * l : 1, p = 2 * l - q, o = (y * W2 + x) * 4;/* (hsl, saturation 1) */
    for (let k = 0; k < 3; k++) { let t = h + (1 - k) / 3; t = t < 0 ? t + 1 : t > 1 ? t - 1 : t; const v2 = t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; d[o + k] = Math.min(255, v2 * 255); } d[o + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
/* the song's word for the LED wall: 512 × 128, white on black, redrawn only when the song changes */
const WORD = { c: null, tex: null, s: '' };
function drawWord(s) { if (!WORD.c || WORD.s === s) return; WORD.s = s; const g = WORD.c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  let f = 112; g.font = `900 ${f}px "Arial Black","Impact",sans-serif`; while (g.measureText(s).width > 488 && f > 30) { f -= 4; g.font = `900 ${f}px "Arial Black","Impact",sans-serif`; } g.fillText(s, 256, 68); WORD.tex.needsUpdate = true; }
/* a sign that glows from its own picture (the dark board stays dark, the letters shine) rather than washing white all over */
const litMat = o => { const m = new THREE.MeshLambertMaterial(o); if (o.map && o.emissive !== undefined) { m.emissiveMap = o.map; m.emissiveIntensity = Math.min(1.1, (o.emissiveIntensity ?? 1) * 1.7); } return m; };
const canvasTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

// ---------------------------------------------------------------- materials
function beamMat(fade, edge, k) {
  return new THREE.ShaderMaterial({ uniforms: { uK: { value: k }, uFade: { value: fade }, uEdge: { value: edge }, uT: { value: 0 } },
    vertexShader: `varying vec3 vC;varying float vT,vF,vD;
      void main(){vec3 rad=vec3(position.x,0.0,position.z);
      #ifdef USE_INSTANCING
        vec4 wp=instanceMatrix*vec4(position,1.0);vec3 wr=mat3(instanceMatrix)*rad;
      #else
        vec4 wp=vec4(position,1.0);vec3 wr=rad;
      #endif
      vC=vec3(1.0);
      #ifdef USE_INSTANCING_COLOR
        vC=instanceColor;
      #endif
      vT=uv.y;vec4 mv=modelViewMatrix*wp;gl_Position=projectionMatrix*mv;vec3 vr=normalize(normalMatrix*wr+vec3(1e-6));vF=abs(dot(vr,normalize(-mv.xyz)));vD=-mv.z;}`,
    /* a soft shaft with a hot core, and the haze it lights drifting through it (slow ripples along the beam): reads as volume, not a cone */
    fragmentShader: `uniform float uK,uFade,uEdge,uT;varying vec3 vC;varying float vT,vF,vD;
      void main(){float f=pow(vF,uEdge),core=pow(vF,uEdge*5.0),hz=0.72+0.28*sin(vT*21.0-uT*1.1+vD*0.04)*sin(vT*6.3+uT*0.6);
        float a=pow(clamp(1.0-vT,0.0,1.0),uFade)*(f*0.75+core*0.85)*hz*smoothstep(0.2,2.5,vD);gl_FragColor=vec4(vC*a*uK,1.0);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
}
/* every LED surface in one shader: the upstage wall (sid 1), the tower screens (4, 5: mirrored), the header over the front truss and the
   lip of the deck (6, 7): one film-grain gradient in the song's colours (the old looks, words, shapes and the artwork: retired 2026-11-30) */
function screenMat(tex, word, art) {
  return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uPh: { value: 0 }, uMode: { value: 0 }, uMode2: { value: 0 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uC3: { value: new THREE.Color() }, uBeat: { value: 0 }, uFlash: { value: 0 }, uLevel: { value: 1 }, uStrip: { value: 0 }, uTex: { value: tex }, uWord: { value: word }, uArt: { value: art }, uArtK: { value: 0.15 }, uArtA: { value: 1024 / 1011 } },
    vertexShader: `attribute float sid;attribute vec2 res;varying vec2 vU,vR;varying float vS;void main(){vU=uv;vS=sid;vR=res;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform float uT,uPh,uMode,uMode2,uBeat,uFlash,uLevel,uStrip,uArtK,uArtA;uniform vec3 uC1,uC2,uC3;uniform sampler2D uTex,uWord,uArt;varying vec2 vU,vR;varying float vS;
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
      /* the owner's look (2026-11-30): no words, no shapes, a soft gradient drifting between warm and cool in the song's colours,
         breathing a little with the kick, under film grain and a vignette */
      vec3 film(vec2 u,float asp,float t,float k){vec2 q=vec2(u.x*asp,u.y);float s=t*0.045;
        float a=n2(q*0.55+vec2(s,-s*0.7)),b=n2(q*0.9-vec2(s*0.6,s*0.3)+7.3);
        float w=smoothstep(0.15,0.85,a*0.65+b*0.35+0.25*sin(u.y*1.4+t*0.07));
        vec3 warm=mix(uC1,vec3(1.0,0.52,0.26),0.45),cool=mix(uC2,vec3(0.22,0.36,0.95),0.45),c=mix(cool,warm,w);
        c=mix(c,mix(uC3,vec3(0.95,0.38,0.55),0.4),smoothstep(0.55,1.0,b)*0.5);return c*(0.55+0.35*u.y+0.18*k);}
      /* (2026-12-25, the owner: "even the graphics") a picture for every song over that gradient, soft edges, the same grain: ribbons, a painted wall,
         the sun, chevrons, bars, paper diamonds, a warp, falling lights, flowers, a sunrise over the river, stars */
      mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
      vec3 art(vec3 c,vec2 u,float asp,float t,float k,float m){vec2 p=vec2((u.x-0.5)*asp,u.y-0.5);float r=length(p),a=atan(p.y,p.x);vec3 A=uC1*1.25+0.06,B=uC2*1.25+0.06,D=mix(uC3,vec3(1.0),0.35);
        if(m<0.5){for(int i=0;i<4;i++){float f=float(i),y=p.y+0.16*sin(p.x*(2.1+f*0.5)+t*(0.35+f*0.09)+f*1.9)+0.05*sin(p.x*7.0-t+f)-0.24+f*0.16;c=mix(c,i==1||i==3?B:A,0.85*smoothstep(0.055+0.03*k,0.0,abs(y)));}}
        else if(m<1.5){vec2 q=p*3.2;for(int i=0;i<3;i++){vec2 g=floor(q),f=fract(q)-0.5;float h=h21(g+float(i)*17.0);vec3 w=h<0.33?A:h<0.66?B:D;float d=length(f+0.11*vec2(sin(h*40.0+t*0.4),cos(h*31.0+t*0.5)));c=mix(c,w,0.8*step(0.35,h)*smoothstep(0.30+0.05*k,0.285+0.05*k,d+0.04*sin(atan(f.y,f.x)*5.0+h*20.0)));q=q*rt(0.7)*1.45+3.1;}}
        else if(m<2.5){float ry=0.5+0.5*sin(a*14.0+t*0.35);c=mix(c,A,0.75*smoothstep(0.35,0.65,ry)*smoothstep(0.24,0.27,r));for(int i=0;i<3;i++)c=mix(c,D,0.7*smoothstep(0.012,0.0,abs(r-0.31-float(i)*0.1-0.05*k)));c=mix(c,vec3(1.0,0.86,0.42),smoothstep(0.25+0.03*k,0.235+0.03*k,r));c=mix(c,A,smoothstep(0.165,0.155,r));}
        else if(m<3.5){float y=abs(p.x)*0.8+p.y-t*0.16,b=fract(y*3.0);float id=mod(floor(y*3.0),3.0);c=mix(c,id<0.5?A:id<1.5?B:D,0.85*smoothstep(0.02,0.05,b)*smoothstep(0.62,0.58,b));}
        else if(m<4.5){float n=floor(u.x*24.0),h=0.12+0.62*n2(vec2(n*0.7,t*1.7))*(0.55+0.6*k),x=fract(u.x*24.0);float s=step(0.12,fract(u.y*18.0));c=mix(c,mix(A,B,u.y*1.4),0.92*step(u.y,h)*step(0.14,x)*step(x,0.86)*s);}
        else if(m<5.5){vec2 q=rt(0.7854)*p*4.2;q+=vec2(t*0.12,0.0);vec2 g=floor(q),f=abs(fract(q)-0.5);float e=max(f.x,f.y),h=h21(g),z=0.42*(0.5+0.5*sin(t*0.9+h*6.3+k));c=mix(c,h<0.4?A:h<0.75?B:D,0.85*smoothstep(z+0.015,z,e));c=mix(c,vec3(0.02),0.8*smoothstep(z*0.5+0.015,z*0.5,e));}
        else if(m<6.5){float d=0.22/(r+0.05)+t*0.5,s=a*2.5465+sin(d*0.8)*0.6,ch=step(0.5,fract(d))*2.0-1.0;ch*=step(0.5,fract(s))*2.0-1.0;c=mix(c,ch>0.0?A:B,0.8*smoothstep(0.03,0.3,r));c+=D*0.5*exp(-r*7.0)*(0.5+k);}
        else if(m<7.5){vec2 q=vec2(u.x*asp*16.0,u.y*16.0);float n=floor(q.x),h=h21(vec2(n,3.0)),y=q.y+t*(2.0+5.0*h);float tr=fract(y/16.0+h);vec2 f=fract(vec2(q.x,y))-0.5;c=mix(c,h<0.4?A:h<0.7?B:D,smoothstep(0.42,0.36,length(f))*pow(1.0-tr,3.0));}
        else if(m<8.5){vec2 q=p*2.4+vec2(t*0.08,0.0);vec2 g=floor(q),f=fract(q)-0.5;float h=h21(g),fa=atan(f.y,f.x)+t*(h-0.5),fr=length(f);float pt=0.26+0.10*cos(fa*(h<0.5?5.0:7.0))+0.03*k;c=mix(c,h<0.4?A:h<0.75?B:D,0.95*smoothstep(pt+0.012,pt,fr));c=mix(c,vec3(1.0,0.82,0.25),smoothstep(0.10,0.09,fr));}
        else if(m<9.5){float sy=-0.12+0.05*sin(t*0.1);float d=length(p-vec2(0.0,sy));c=mix(c,vec3(1.0,0.74,0.28),smoothstep(0.29+0.02*k,0.28+0.02*k,d));for(int i=0;i<4;i++){float f=float(i),y=-0.16-f*0.1+0.03*sin(p.x*(5.0-f)+t*(0.5+f*0.2)+f*2.0);c=mix(c,(i==0?B:i==1?A:i==2?mix(B,vec3(0.05,0.04,0.2),0.5):vec3(0.06,0.04,0.2)),smoothstep(y+0.006,y,p.y));}}
        else{for(int i=0;i<3;i++){float f=float(i);vec2 q=p*(6.0+f*5.0)+vec2(t*(0.10+f*0.05),f*3.0);vec2 g=floor(q),w=fract(q)-0.5;float h=h21(g+f*9.0);float tw=0.5+0.5*sin(t*(1.0+h*3.0)+h*30.0);float st=smoothstep(0.16*tw+0.03,0.0,length(w))+smoothstep(0.012,0.0,min(abs(w.x),abs(w.y)))*smoothstep(0.34*tw,0.0,length(w));c+=(h<0.5?vec3(1.0):D)*st*step(0.62,h);}
          c=mix(c,vec3(1.0,0.95,0.8),smoothstep(0.17,0.165,length(p-vec2(asp*0.28,0.16)))*smoothstep(0.15,0.156,length(p-vec2(asp*0.28-0.07,0.2))));}
        return c;}
      void main(){vec2 u=vU;float asp=vR.x/vR.y,t=uT+vS*7.0,k=uBeat;vec3 c;
        if(vS>5.5){float dir=vS>6.5?-1.0:1.0;c=film(vec2(u.x*vR.x/900.0-uT*0.004*dir,0.6),1.0,t,k)*(0.3+0.35*k)*uStrip;}/* the header and the lip: the same gradient, slowly along */
        else{if(vS>4.5)u.x=1.0-u.x;c=film(u,asp,t,k);c=art(c,u,asp,vS>3.5?uT*0.9+3.0:uT,k,vS>3.5?uMode2:uMode)*(0.62+0.38*k)*uLevel;vec2 d=(u-0.5)*vec2(0.9,1.1);c*=clamp(1.0-dot(d,d)*1.7,0.0,1.0);}
        c+=vec3(uFlash)*0.5;
        float gr=h21(floor(gl_FragCoord.xy)+vec2(floor(uT*24.0)*7.13,floor(uT*24.0)*3.71))-0.5;c=max(c*(1.0+gr*0.24)+gr*0.03,0.0);/* the grain, a new frame of it 24 times a second */
        float e=min(min(vU.x,1.0-vU.x),min(vU.y,1.0-vU.y));c*=smoothstep(0.0,0.008,e);
        gl_FragColor=vec4(c,1.0);}` });
}

// ---------------------------------------------------------------- state
let ready = false, T = 0, vis = false;
let Y0 = 0, DECK = 0;
const FX = [];// moving heads: {p:[x,y,z], up, grp, i, n, w, len, lens}
let beams = null, lasers = null, heads = null, glows = null, wbPts = null, hazeP = null, bulbP = null;
const LZ = [], NL = 16;// laser projectors, beams each
let scr = null, scrMatI = null, goboMat = null, gobos = [], rings = [];
const LIGHTS = {};
const ROOF = { ridge: 0, eave: 0, half: 11, z0: -12.9, z1: 1.6 };
let WR = null, wbDot = null, wbB = null;
let confM = null, CF = null, fwP = null, puffP = null; const FW = { queue: [] }; const CANNONS = [-8.4, -6.7, -3.4, 3.4, 6.7, 8.4];
/* fireworks in flat arrays (no objects made per frame): shells in flight, and the stars of every burst */
const SHN = 64, SH = { p: new Float32Array(SHN * 3), v: new Float32Array(SHN * 3), c: new Float32Array(SHN * 3), fuse: new Float32Array(SHN), ty: new Uint8Array(SHN), on: new Uint8Array(SHN), n: 0 };
const FWN = 7000, FS = { p: new Float32Array(FWN * 3), v: new Float32Array(FWN * 3), c: new Float32Array(FWN * 3), life: new Float32Array(FWN), l0: new Float32Array(FWN), s: new Float32Array(FWN), k: new Uint8Array(FWN), head: 0, live: 0 };
let kin = null, washM = null, micM = null, hazeT = null; const KIN = [];/* the kinetic bars over the band; the light on the crowd's floor; the singer's mic */
const band = [], BAND = [];/* the drawn figures (a stand-in until the real people are baked) and the real players */
const crowd = []; let crowdBodies = [], armMesh = null;
let mandM = null, VK = 1, FK = 1, BK = 1;/* (2026-12-24, Step 2 nature, the owner: "perfect the nature vibe": BK: the beams, the lasers and the haze they light, VK by how dark the sky is. By day the show goes on: the screens, the band, the lamps' own lenses, the confetti) *//* the mandala's shader; how much of the light show reaches the camera (beams, lasers, haze, wristbands; fireworks) */
const MAND = { R: 3.15, y: 0, lz: -10.55, lip: [] };
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3(), _v = new V3(), _up = new V3(0, 1, 0), _c = new THREE.Color();

// ---------------------------------------------------------------- static build helpers
function build() {
  ready = true;
  // a flat pad: the stage stands level on the lot's median height under it
  { const hs = []; for (let lx = -16; lx <= 16; lx += 4) for (let lz = -14; lz <= 4; lz += 3) { const [x, z] = W(lx, lz); hs.push(heightAt(x, z)); } hs.sort((a, b) => a - b); Y0 = hs[hs.length >> 1]; }
  DECK = Y0 + 1.6;
  const SB = new Batch({ single: true }), FB = new Batch({ single: true }), GB = new Batch({ single: true }), PB = new Batch({ single: true, uv: true }), GRm = new Batch({ single: true, uv: true }), GRc = new Batch({ single: true, uv: true }), WB = new Batch({ single: true, uv: true }), CB = new Batch({ single: true });
  const put = (B, geo, lx, y, lz, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, k = 1) => { const [x, z] = W(lx, lz); B.add(geo, mat(x, y, z, rx, RY + ry, rz, sx, sy, sz), col, k); };
  const rod = (B, geo, a, b, r, col) => { const [ax, az] = W(a[0], a[2]), [bx, bz] = W(b[0], b[2]); const dx = bx - ax, dy = b[1] - a[1], dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-4) return; _v.set(dx / L, dy / L, dz / L); _q.setFromUnitVectors(_up, _v); B.add(geo, new THREE.Matrix4().compose(_p.set((ax + bx) / 2, (a[1] + b[1]) / 2, (az + bz) / 2), _q, _s.set(r, L, r)), col); };
  const gTex = canvasTex(graffitiCanvas());
  const paintBox = (lx, y, lz, w, h, d, ry = 0, rx = 0) => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); const uv = g.attributes.uv; const ou = rnd(), ov = rnd(), s = 0.25 + rnd() * 0.25; for (let i = 0; i < uv.count; i++) uv.setXY(i, ou + uv.getX(i) * s * (w > 1.2 ? 2 : 1), ov + uv.getY(i) * s); put(PB, g, lx, y, lz, w, h, d, 0xffffff, rx, ry); };
  const paintGeo = (w, h, d) => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); const uv = g.attributes.uv; const ou = rnd(), ov = rnd(), s = 0.22 + rnd() * 0.2; for (let i = 0; i < uv.count; i++) uv.setXY(i, ou + uv.getX(i) * s * Math.max(1, w), ov + uv.getY(i) * s * Math.max(1, h)); return g; };
  const gridGeo = (w, h, d, sc) => {/* a box whose texture keeps a real-world scale on every face (grille cloth, perforated steel) */ const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); const uv = g.attributes.uv; const F = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < uv.count; i++) { const f = F[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * f[0] / sc, uv.getY(i) * f[1] / sc); } return g; };
  /* an object frame on the stage: parts placed in the object's own axes (+z its front) */
  const OBJ = (ox, oy, oz, yaw = 0) => { const c = Math.cos(yaw), s2 = Math.sin(yaw); const L = (x, z) => [ox + x * c + z * s2, oz - x * s2 + z * c];
    return { L, add: (B, geo, x, y, z, sx, sy, sz, cl, rx = 0, ry = 0, rz = 0, k = 1) => { const [lx, lz] = L(x, z); put(B, geo, lx, oy + y, lz, sx, sy, sz, cl, rx, yaw + ry, rz, k); },
      rod: (B, geo, a, b, r, cl) => { const [ax, az] = L(a[0], a[2]), [bx, bz] = L(b[0], b[2]); rod(B, geo, [ax, oy + a[1], az], [bx, oy + b[1], bz], r, cl); } }; };
  const CYL24 = new THREE.CylinderGeometry(1, 1, 1, 24), CYLZ = new THREE.CylinderGeometry(1, 1, 1, 28).rotateX(PI / 2), TORG = new THREE.TorusGeometry(1, 0.045, 6, 32), CYMB = new THREE.CylinderGeometry(0.13, 1, 0.022, 28), DOME = new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, PI / 2);
  const CH = 0xd8dce2, HW = 0x2a2a2e, SHELL = 0x1c3c8a, HEAD = 0xeceae2, BRZ = 0xdcab3e, TOLEX = 0x141416;
  const tripod = (o, x, z, top, spread, cl = CH) => { const base = top * 0.3; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; o.rod(SB, CYL6, [x, base, z], [x + Math.cos(a) * spread, 0.01, z + Math.sin(a) * spread], 0.009, cl); o.add(SB, SPH0, x + Math.cos(a) * spread, 0.012, z + Math.sin(a) * spread, 0.016, 0.012, 0.016, 0x101012); } o.rod(SB, CYL6, [x, base, z], [x, top, z], 0.012, cl); o.add(SB, CYL6, x, base, z, 0.02, 0.05, 0.02, HW); };
  const cymbal = (o, x, y, z, r, rx = 0, rz = 0) => { o.add(CB, CYMB, x, y, z, r, 1, r, BRZ, rx, 0, rz); o.add(CB, DOME, x, y + 0.008, z, r * 0.17, 0.028, r * 0.17, 0xf0c860, rx, 0, rz); o.add(SB, CYL6, x, y + 0.03, z, 0.012, 0.03, 0.012, 0x3a3a3e, rx, 0, rz);
    if (Math.abs(rx) < 1) { const c = Math.cos(rx), s2 = Math.sin(rx), at = (u, w) => [x + u, y + 0.014 * c - w * s2 + 0.004, z + 0.014 * s2 + w * c]; o.add(SB, BOX, ...at(-r * 0.45, -r * 0.42), r * 0.035, 0.003, r * 0.2, 0x1a1408, rx, 0, rz); o.add(SB, BOX, ...at(-r * 0.41, -r * 0.42), r * 0.035, 0.003, r * 0.13, 0x1a1408, rx, 0.75, rz); o.add(SB, BOX, ...at(-r * 0.41, -r * 0.42), r * 0.035, 0.003, r * 0.13, 0x1a1408, rx, -0.75, rz); } };/* the K logo stamped near the edge */
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const TRUSS = 0x9ea2a8;
  const truss = (a, b, w = 0.4, col = TRUSS) => {// a box truss: four chords, zigzag lacing on every face, end frames
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), t = d.map(v => v / L);
    const c1 = nrm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), c2 = cross(t, c1), h = w / 2;
    const cr = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [c1[0] * i * h + c2[0] * j * h, c1[1] * i * h + c2[1] * j * h, c1[2] * i * h + c2[2] * j * h]);
    const at = (s, c) => [a[0] + t[0] * s + c[0], a[1] + t[1] * s + c[1], a[2] + t[2] * s + c[2]];
    for (const c of cr) rod(SB, CYL6, at(0, c), at(L, c), 0.026, col);
    const n = Math.max(1, Math.round(L / w)), st = L / n;
    for (let f = 0; f < 4; f++) { const p0 = cr[f], p1 = cr[(f + 1) % 4]; for (let i = 0; i < n; i++) rod(FB, CYL6, at(i * st, i % 2 ? p0 : p1), at((i + 1) * st, i % 2 ? p1 : p0), 0.012, col); }
    for (const s of [0, L]) for (let f = 0; f < 4; f++) rod(FB, CYL6, at(s, cr[f]), at(s, cr[(f + 1) % 4]), 0.016, col);
  };
  const col = (lx, lz, h, top = true) => { truss([lx, Y0, lz], [lx, Y0 + h, lz]); put(SB, BOXB, lx, Y0, lz, 1.1, 0.06, 1.1, 0x5a5c60); if (top) put(SB, BOXB, lx, Y0 + h, lz, 0.5, 0.08, 0.5, 0x8a8c90); };
  const obb = (lx, lz, hx, hz, top, bottom = -2, ry = 0) => { const [x, z] = W(lx, lz); addObb(x, z, hx, hz, RY + ry, top, bottom); };
  const ta = TERR.anchor; TERR.anchor = 0;

  // ---- the deck: 19.2 × 12 m at 1.6 m, black skirt, dark floor with tape marks, an LED edge strip
  put(SB, BOXB, 0, Y0, -6, 19.2, 1.6, 12, 0x141416);
  put(SB, BOXB, 0, DECK - 0.04, -6, 19.25, 0.05, 12.05, 0x26262a);
  for (let lx = -9; lx <= 9; lx += 1.2) put(SB, BOXB, lx, Y0, 0.02, 0.02, 1.5, 0.01, 0x0a0a0c);// skirt pleats
  for (const [lx, lz, w, d] of [[-4.8, -2.6, 0.5, 0.05], [5.2, -2.4, 0.5, 0.05], [0.3, -3.3, 0.05, 0.5], [-4.8, -2.6, 0.05, 0.5]]) put(SB, BOX, lx, DECK + 0.006, lz, w, 0.004, d, 0xd8d020);// spike tape
  obb(0, -6, 9.7, 6.1, DECK, Y0 - 1);
  /* the stage's edge: a crisp white neon tube along the whole lip and back down both sides (its soft glow drawn each frame from MAND.lip) */
  { const E = [[-9.63, 0.04], [9.63, 0.04]], ey = DECK + 0.012, NW = new THREE.Color(1.9, 1.9, 1.9);/* (over 1: the bloom gives it its halo; drawn with the other glowing bits, one draw) */
    rod(GB, CYL, [E[0][0], ey, E[0][1]], [E[1][0], ey, E[1][1]], 0.028, NW); for (const sd of [-1, 1]) rod(GB, CYL, [sd * 9.63, ey, 0.04], [sd * 9.63, ey, -12.03], 0.028, NW);
    for (let lx = -9.0; lx <= 9.01; lx += 1.5) { const [x, z] = W(lx, 0.06); MAND.lip.push(x, ey, z); } for (const sd of [-1, 1]) for (let lz = -1.2; lz > -11.5; lz -= 1.6) { const [x, z] = W(sd * 9.66, lz); MAND.lip.push(x, ey, z); }
  }
  // stairs at the back corners, a ramp for the gear
  for (const sd of [-1, 1]) { for (let i = 0; i < 6; i++) put(SB, BOXB, sd * 7.6, Y0, -12.2 - i * 0.3, 1.2, 1.6 - i * 0.27, 0.32, 0x2a2a2e); for (let i = 0; i < 6; i++) rod(SB, CYL, [sd * 8.25, DECK - i * 0.27 + 0.9, -12.2 - i * 0.3], [sd * 8.25, DECK - (i + 1) * 0.27 + 0.9, -12.2 - (i + 1) * 0.3], 0.025, 0x7a7c80); }
  // ---- the roof: four towers, a grid at 11 m, a white pitched roof over it, black scrims at the sides and back
  const RH = 11; ROOF.ridge = Y0 + RH + 2.7; ROOF.eave = Y0 + RH + 0.55;
  for (const lx of [-9.6, 9.6]) for (const lz of [0.4, -11.7]) col(lx, lz, RH + 0.6);
  for (const lz of [0.4, -5.6, -11.7]) truss([-10, Y0 + RH, lz], [10, Y0 + RH, lz]);
  for (const lx of [-9.6, 9.6]) truss([lx, Y0 + RH, 0.8], [lx, Y0 + RH, -12.1]);
  for (const lx of [-9.6, 9.6]) for (const lz of [0.4, -11.7]) { put(SB, BOXB, lx, Y0 + RH + 0.25, lz, 0.6, 0.45, 0.6, 0x2a2a2e); rod(SB, CYL, [lx, Y0 + RH + 0.7, lz], [lx, Y0 + RH + 1.3, lz], 0.02, 0x3a3a3e); }// chain hoists
  { const ridge = Y0 + RH + 2.7, eave = Y0 + RH + 0.55; const pos = [], idx = [];
    const v = (lx, y, lz) => { const [x, z] = W(lx, lz); pos.push(x, y, z); return pos.length / 3 - 1; };
    for (const sd of [-1, 1]) { const a = v(0, ridge, 1.6), b = v(sd * 11, eave, 1.6), c = v(sd * 11, eave, -12.9), d = v(0, ridge, -12.9); idx.push(a, b, c, a, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const top = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xe8e8ea, side: THREE.DoubleSide })); scene.add(top);
    for (const sd of [-1, 1]) { rod(SB, CYL, [0, ridge, 1.6], [sd * 11, eave, 1.6], 0.06, 0xd8d8da); rod(SB, CYL, [0, ridge, 1.6], [0, ridge, -12.9], 0.06, 0xd8d8da); for (const lz of [1.6, -5.6, -12.9]) rod(SB, CYL, [0, ridge, lz], [sd * 9.6, Y0 + RH + 0.2, lz], 0.05, TRUSS); }
    put(SB, BOXB, 0, Y0 + RH + 0.55, 1.62, 22, 0.55, 0.06, 0x101012);// the black valance across the front
  }
  for (const sd of [-1, 1]) put(SB, BOXB, sd * 9.9, DECK, -6, 0.05, RH - 1.4, 11.8, 0x0e0e10);// side scrims
  put(SB, BOXB, 0, DECK, -11.95, 19.4, RH - 1.4, 0.06, 0x0b0b0d);// back scrim
  // ---- the upstage wall: black, with two portrait LED panels and the diamond between them (one shader for every screen)
  const S = [];// [lx, y, lz, w, h, rot (in the wall plane), ry, resX, resY, sid]
  S.push([0, DECK + 0.45, -11.4, 17.8, 8.0, 0, 0, 178, 80, 1]);/* one wall of LED from wing to wing behind the band (10 cm pitch): the band in silhouette against the show */
  S.push([0, Y0 + RH + 0.6, 1.67, 21.6, 0.44, 0, 0, 432, 9, 6]);/* an LED header along the front valance */
  S.push([0, DECK - 0.42, 0.045, 19.0, 0.38, 0, 0, 380, 8, 7]);/* and an LED fascia along the lip of the deck */
  put(SB, BOXB, 0, DECK, -11.6, 18.6, 8.8, 0.3, 0x111114);
  // ---- the wings: two truss towers each side carrying a big portrait LED screen, a header and ballast
  for (const sd of [-1, 1]) {
    const x0 = sd * 12.9, x1 = sd * 18.9, lz = 1.4;
    for (const lx of [x0, x1]) { col(lx, lz, 13.2); put(SB, BOXB, lx, Y0, lz, 1.6, 0.5, 1.6, 0x4a4c50); obb(lx, lz, 0.8, 0.8, Y0 + 13.2, Y0 - 1); }
    truss([x0, Y0 + 13.2, lz], [x1, Y0 + 13.2, lz]); truss([x0, Y0 + 3.6, lz], [x1, Y0 + 3.6, lz]);
    put(SB, BOXB, (x0 + x1) / 2, Y0 + 3.9, lz - 0.32, 5.8, 8.8, 0.16, 0x0c0c0e);
    S.push([(x0 + x1) / 2, Y0 + 4.0, lz + 0.05, 5.6, 8.6, 0, 0, 84, 128, sd > 0 ? 4 : 5]);/* (well clear of its backing board: no z-fighting from the back of the crowd) */
    // the line array hangs between the roof and the screen tower: a bumper frame on two chain hoists, ten cabinets curving into a J —
    // steel grilles, rigging plates and pins down each side
    truss([sd * 9.6, Y0 + 12.4, 0.4], [x0, Y0 + 12.4, lz]);
    const ax = sd * 11.25, az = 0.85; put(SB, BOXB, ax, Y0 + 12.0, az, 1.36, 0.1, 0.86, 0x2a2a2e); for (const dx of [-0.5, 0.5]) { rod(SB, CYL, [ax + dx, Y0 + 12.1, az], [ax + dx, Y0 + 12.4, az], 0.015, 0x3a3a3e); put(SB, BOXB, ax + dx, Y0 + 12.22, az, 0.12, 0.16, 0.1, 0x1a1a1c); }
    { let y = Y0 + 11.98, tilt = 0.02, zz = az; const sub = (t, ly, lzz) => [ly * Math.cos(t) - lzz * Math.sin(t), ly * Math.sin(t) + lzz * Math.cos(t)];
      for (let i = 0; i < 10; i++) { const hg = 0.4, by = y - hg;
        put(SB, BOXB, ax, by, zz, 1.2, hg, 0.7, 0x1a1a1c, tilt);
        { const [oy, oz] = sub(tilt, 0.02, 0.352); put(GRm, gridGeo(1.14, hg - 0.04, 0.008, 0.045), ax, by + oy, zz + oz, 1.14, hg - 0.04, 0.008, 0xffffff, tilt); }
        for (const sx of [-1, 1]) { const [oy, oz] = sub(tilt, 0, 0); put(SB, BOXB, ax + sx * 0.61, by + oy, zz + oz, 0.025, hg, 0.72, 0x5a5c60, tilt); const [py, pz] = sub(tilt, hg * 0.5, -0.25); put(SB, CYL6, ax + sx * 0.63, by + py, zz + pz, 0.012, 0.03, 0.012, 0xc8c8cc, 0, 0, PI / 2); }
        y -= hg * Math.cos(tilt); zz += hg * Math.sin(tilt) * 0.6; tilt += 0.035 + i * 0.012; } }
    // sub stacks in the pit (two-high, grilles over the drivers, ports below), front fills on the lip
    for (const lx of [sd * 6.6, sd * 8.2]) { for (let k = 0; k < 2; k++) { const yb = Y0 + k * 0.625; put(SB, BOXB, lx, yb, 1.1, 1.3, 0.62, 1.0, 0x161618); put(GRm, gridGeo(1.22, 0.4, 0.01, 0.05), lx, yb + 0.18, 1.6, 1.22, 0.4, 0.012, 0xffffff);
        for (const px of [-0.32, 0.32]) put(SB, BOXB, lx + px, yb + 0.05, 1.601, 0.46, 0.08, 0.012, 0x050506); for (const sx of [-1, 1]) put(SB, BOXB, lx + sx * 0.655, yb + 0.28, 1.1, 0.02, 0.06, 0.3, 0x3a3a3e); }
      obb(lx, 1.1, 0.65, 0.5, Y0 + 1.25, Y0 - 1); }
    put(SB, BOXB, sd * 3.5, DECK, -0.5, 0.6, 0.32, 0.4, 0x141416, -0.3); put(GRm, gridGeo(0.54, 0.26, 0.008, 0.04), sd * 3.5, DECK + 0.03, -0.29, 0.54, 0.26, 0.008, 0xffffff, -0.3);
    // blinders (2-lite) on the screen towers
    for (const yy of [Y0 + 2.6, Y0 + 2.6]) { put(SB, BOXB, x0 - sd * 0.1, yy, lz + 0.35, 0.7, 0.36, 0.3, 0x1a1a1c); }
  }
  // ---- front-of-stage barricade (mojo): steel sections with angled feet, returns to the wing towers
  { const BAR = 0x8a8e94; const sec = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.2));
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, x0 = lerp(ax, bx, t0), z0 = lerp(az, bz, t0), x1 = lerp(ax, bx, t1), z1 = lerp(az, bz, t1), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ry = Math.atan2(x1 - x0, z1 - z0) - PI / 2, l = L / n;
        put(SB, BOXB, mx, Y0, mz, l - 0.04, 1.2, 0.05, BAR, 0, ry); put(SB, BOXB, mx, Y0 + 1.15, mz, l, 0.08, 0.12, 0xa8acb2, 0, ry); put(SB, BOXB, mx, Y0, mz + 0.0, l - 0.1, 0.03, 0.9, 0x6a6e74, 0, ry);
        for (const f of [-0.45, 0.45]) put(SB, BOXB, mx + Math.cos(ry) * 0 + f * (x1 - x0) / L * l, Y0, mz + f * (z1 - z0) / L * l, 0.05, 1.18, 0.05, 0x5a5e64, 0, ry);
        const [wx, wz] = W(mx, mz); addObb(wx, wz, l / 2 + 0.03, 0.08, RY + ry, Y0 + 1.25, Y0 - 1); } };
    { const L = catLine(CAT.off); sec(-12.4, 2.5, L[0][0], 2.5); for (let i = 0; i + 1 < L.length; i++) sec(...L[i], ...L[i + 1]); sec(L[L.length - 1][0], 2.5, 12.4, 2.5); } for (const sd of [-1, 1]) sec(sd * 12.4, 2.5, sd * 12.9, 1.9);
  }
  // ---- the band's gear, modelled piece by piece: a painted upright piano, a full drum kit, keys on X stands, pedalboards,
  //      painted amp stacks, wedges, mic stands, cables (the photos: graffiti on the piano, the amps, the cases and the riser)
  // the singer's piano bench (the piano itself is a real model, placed by loadGear)
  { const bn = OBJ(0.3, DECK, -3.75, 0); bn.add(SB, BOXB, 0, 0.44, 0, 0.92, 0.07, 0.36, 0x1a1214); bn.add(SB, BOXB, 0, 0.51, 0, 0.88, 0.035, 0.33, 0x2a1416); for (const [x, z] of [[-0.4, -0.14], [0.4, -0.14], [-0.4, 0.14], [0.4, 0.14]]) bn.add(SB, BOXB, x, 0, z, 0.045, 0.44, 0.045, 0x16100c); }
  // the drum riser (painted), its rug and the throne (the kit is built just below)
  paintBox(2.2, DECK, -7.8, 3.2, 0.5, 2.6);
  { const RZ = DECK + 0.5, kx = 2.2, kz = -7.0, dk = OBJ(kx, RZ, kz, 0);
    put(SB, BOXB, kx, RZ, -7.8, 3.0, 0.012, 2.45, 0x4a1418);/* (the rug kept inside the riser's edge: the garland hangs from it) */
    tripod(dk, 0, -0.78, 0.48, 0.25); dk.add(SB, CYL24, 0, 0.5, -0.78, 0.19, 0.09, 0.19, 0x1a1012); dk.add(SB, TORG, 0, 0.5, -0.78, 0.19, 0.19, 0.9, 0x2a1416, PI / 2);// throne
  }
  /* the kit (the owner's photos): white coated heads on psychedelic rainbow-wrapped shells — kick, rack tom, snare, two floor toms — gold
     K cymbals on chrome boom stands, a hi-hat, a black sample pad, flower garlands round the riser. Its frame: the throne at the origin, +z
     toward the crowd, +x the drummer's left (the clip's sticks land on the snare and the rack tom) */
  { const RZ = DECK + 0.5, o = OBJ(2.2, RZ, -7.78, 0), WRP = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true), HOOP = new THREE.TorusGeometry(1, 0.035, 5, 28).rotateX(PI / 2), KG = 0xd9a83a, WH = 0xf4f2ec;
    const drum = (x, y, z, r, d, rx = 0, kick = false) => { const ay = Math.cos(rx), az = Math.sin(rx), h = d / 2, sn = Math.sin(rx), cs = Math.cos(rx);
      o.add(WB, WRP, x, y, z, r, d, r, 0xffffff, rx);
      for (const sd of [1, -1]) { const hx = x, hy = y + ay * h * sd, hz = z + az * h * sd;
        if (kick && sd > 0) o.add(WB, CYL24, hx, hy, hz, r * 0.985, 0.01, r * 0.985, 0xffffff, rx);/* the front head carries the wrap's swirl too */
        else o.add(SB, CYL24, hx, hy, hz, r * 0.995, 0.008, r * 0.995, WH, rx);
        o.add(SB, HOOP, hx - 0, hy, hz, r * 1.02, r * 1.02 * (kick ? 1.4 : 0.9), r * 1.02, CH, rx); }
      const nl = r > 0.24 ? 10 : r > 0.17 ? 8 : 6; for (let i = 0; i < nl; i++) { const f = (i + 0.5) / nl * TAU, cx = Math.cos(f), sz = Math.sin(f); o.add(SB, BOX, x + cx * (r + 0.012), y - sz * sn * (r + 0.012), z + sz * cs * (r + 0.012), 0.016, d * 0.42, 0.022, CH, rx); } };/* chrome lugs round the shell */
    const boom = (bx, bz, cx, cy, cz, r, rx = -0.16, rz = 0) => { tripod(o, bx, bz, cy - 0.3, 0.28); o.rod(SB, CYL6, [bx, cy - 0.3, bz], [cx, cy - 0.06, cz], 0.011, CH); o.add(SB, CYL6, bx, cy - 0.3, bz, 0.022, 0.05, 0.022, HW);
      o.rod(SB, CYL6, [cx, cy - 0.07, cz], [cx, cy + 0.02, cz], 0.008, CH); cymbal(o, cx, cy, cz, r, rx, rz); };
    drum(0, 0.29, 0.98, 0.28, 0.42, PI / 2, true); o.add(SB, BOX, 0, 0.03, 0.7, 0.09, 0.04, 0.26, 0x2a2a2e); o.rod(SB, CYL6, [0, 0.05, 0.74], [0, 0.26, 0.77], 0.008, CH);/* the kick and its pedal and beater */
    for (const sd of [-1, 1]) o.rod(SB, CYL6, [sd * 0.24, 0.18, 0.86], [sd * 0.36, 0.0, 0.8], 0.01, CH);/* its spurs */
    drum(0.2, 0.6, 0.55, 0.178, 0.14, -0.14); tripod(o, 0.2, 0.55, 0.52, 0.24); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; o.rod(SB, CYL6, [0.2, 0.52, 0.55], [0.2 + Math.cos(a) * 0.15, 0.55, 0.55 + Math.sin(a) * 0.15], 0.006, CH); }/* the snare in its basket */
    drum(-0.06, 0.86, 0.84, 0.155, 0.22, -0.42); o.rod(SB, CYL6, [0, 0.58, 0.95], [-0.04, 0.78, 0.86], 0.013, CH);/* the rack tom on the kick */
    for (const [x, z, r, d] of [[-0.5, 0.52, 0.2, 0.38], [-0.7, 0.04, 0.18, 0.34]]) { const y = 0.6 - d / 2; drum(x, y, z, r, d); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.9; o.rod(SB, CYL6, [x + Math.cos(a) * (r + 0.02), y + 0.08, z + Math.sin(a) * (r + 0.02)], [x + Math.cos(a) * (r + 0.07), 0.0, z + Math.sin(a) * (r + 0.07)], 0.008, CH); } }/* two floor toms on their legs */
    tripod(o, 0.55, 0.4, 0.86, 0.25); o.add(SB, BOX, 0.55, 0.03, 0.3, 0.09, 0.04, 0.24, 0x2a2a2e); cymbal(o, 0.55, 0.86, 0.4, 0.18); cymbal(o, 0.55, 0.9, 0.4, 0.18, PI);/* the hi-hat */
    boom(0.8, 0.85, 0.48, 1.36, 1.0, 0.23, -0.2, -0.12); boom(-0.35, 1.38, -0.32, 1.42, 1.06, 0.24, -0.22, 0.1); boom(-1.12, 0.75, -0.84, 1.08, 0.5, 0.29, -0.1, 0.16); boom(0.25, 1.35, 0.16, 1.34, 1.2, 0.14, -0.25);/* crashes, the ride, a splash */
    // the sample pad on its own stand at the drummer's left: a black multi-pad, nine pads ringed in red light
    { const px = 0.86, py = 0.98, pz = 0.16, tl = -0.5, at = (x, y, z) => [px + x, py + y * Math.cos(tl) - z * Math.sin(tl), pz + y * Math.sin(tl) + z * Math.cos(tl)];
      tripod(o, px, pz + 0.05, py - 0.06, 0.24); o.add(SB, BOX, ...at(0, 0, 0), 0.38, 0.05, 0.3, 0x111113, tl);
      for (let i = 0; i < 9; i++) { const gx = ((i % 3) - 1) * 0.105, gz = (Math.floor(i / 3) - 1) * 0.07 + 0.02; o.add(SB, BOX, ...at(gx, 0.027, gz), 0.09, 0.008, 0.058, 0x2c2c30, tl); o.add(GB, BOX, ...at(gx, 0.026, gz), 0.096, 0.004, 0.064, 0xff2418, tl, 0, 0, 1.2); }
      o.add(GB, BOX, ...at(0, 0.026, -0.125), 0.08, 0.004, 0.022, 0x40c8ff, tl, 0, 0, 1.3); }
    // flower garlands swagging round the front and sides of the riser (marigolds, pinks, roses, white jasmine, leaves)
    { const FL = [0xff3a7a, 0xff8a14, 0xffd21a, 0xe8202a, 0xfaf6ee, 0xff6ab8, 0xffb020, 0xc81a8a], top = 0.0, sw = (pts) => { for (let k = 0; k + 1 < pts.length; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.055);
          for (let i = 0; i <= n; i++) { const t2 = i / n, x = lerp(ax, bx, t2), z = lerp(az, bz, t2), y = top - 0.02 - 0.17 * Math.sin(t2 * PI), r = 0.03 + 0.012 * h21(i, k); o.add(SB, SPH, x, y, z, r, r, r, FL[(i * 7 + k * 3) % FL.length]); if (i % 3 === 1) o.add(SB, SPH0, x + (h21(k, i) - 0.5) * 0.06, y - 0.03, z + 0.025, 0.03, 0.012, 0.02, 0x2a8a36, 0, h21(i, 9) * 3); } } };
      const fz = 1.29, xl = -1.61, xr = 1.61, bk = -1.33; sw([[xl, fz], [-0.8, fz], [0, fz], [0.8, fz], [xr, fz]]); sw([[xr, fz], [xr, 0.4], [xr, -0.45], [xr, bk]]); sw([[xl, fz], [xl, 0.4], [xl, -0.45], [xl, bk]]);
      for (const [x, z] of [[xl, fz], [-0.8, fz], [0, fz], [0.8, fz], [xr, fz], [xr, 0.4], [xr, -0.45], [xl, 0.4], [xl, -0.45]]) for (let q = 0; q < 3; q++) o.add(SB, SPH, x, -0.06 - q * 0.07, z, 0.034, 0.034, 0.034, FL[(q + 2) % FL.length]);/* tassels at the hangs */ }
  }
  // keyboards on X stands (61 keys, a lit screen, knobs)
  const keyboard = (lx, lz, yaw) => { const kb = OBJ(lx, DECK, lz, yaw);
    for (const sd of [-1, 1]) { kb.rod(SB, CYL6, [-0.32, 0, -0.22 * sd], [0.32, 0.82, 0.22 * sd], 0.016, HW); kb.rod(SB, CYL6, [0.32, 0, -0.22 * sd], [-0.32, 0.82, 0.22 * sd], 0.016, HW); }
    kb.add(SB, BOXB, 0, 0.82, 0, 1.04, 0.09, 0.33, 0x18181c);
    const kw = 0.86 / 36; for (let wk = 0; wk < 36; wk++) { const x = -0.43 + (wk + 0.5) * kw; kb.add(SB, BOXB, x, 0.905, 0.07, kw * 0.9, 0.018, 0.13, 0xf2f2ee); if (wk < 35 && 'CDFGA'.includes('CDEFGAB'[wk % 7])) kb.add(SB, BOXB, x + kw / 2, 0.922, 0.045, kw * 0.55, 0.016, 0.08, 0x0c0c0e); }
    kb.add(GB, BOXB, -0.12, 0.912, -0.1, 0.16, 0.004, 0.06, 0x4aa8ff, 0, 0, 0, 1.2); for (let i = 0; i < 8; i++) kb.add(SB, CYL6, 0.05 + i * 0.045, 0.912, -0.1, 0.009, 0.02, 0.009, 0x0c0c0e); kb.add(GB, BOXB, 0.44, 0.912, -0.11, 0.02, 0.003, 0.02, 0xff3020, 0, 0, 0, 1.5); };
  keyboard(-1.9, -4.6, 0.5 + PI);/* (2026-12-25: a band of four: one keyboard by the singer's piano) */
  // pedalboards: an aluminium board with real pedals — footswitches, knobs, LEDs, a tuner with its display, a wah, patch cables
  const pedalboard = (lx, lz, bass) => { const pb = OBJ(lx, DECK, lz, PI);
    pb.add(SB, BOXB, 0, 0.0, 0, 0.66, 0.05, 0.34, 0x8a8e94, 0.1); pb.add(SB, BOXB, 0, 0.0, -0.16, 0.6, 0.07, 0.03, 0x5a5e64);
    const P = bass ? [[0x18181c, 'tuner'], [0x2a6a3a, 0], [0x1a3a8a, 0], [0x8a1a1a, 0]] : [[0x18181c, 'tuner'], [0x2a8a3a, 0], [0xe86a10, 0], [0x1a5ad0, 0], [0xd8d8d0, 0], [0x7a1a8a, 0]];
    const n = P.length, w2 = 0.56 / n; P.forEach(([cl, kind], i) => { const x = -0.28 + (i + 0.5) * w2, y = 0.05 + 0.01 * (i % 2);
      pb.add(SB, BOXB, x, y, 0.02, w2 * 0.8, 0.035, 0.12, cl); pb.add(SB, CYL6, x, y + 0.035, 0.05, 0.012, 0.014, 0.012, CH);
      for (let k = 0; k < (kind ? 1 : 3); k++) pb.add(SB, CYL6, x - w2 * 0.25 + k * w2 * 0.25, y + 0.035, -0.02, 0.008, 0.012, 0.008, 0x0c0c0e);
      pb.add(GB, SPH0, x + w2 * 0.28, y + 0.037, -0.035, 0.005, 0.004, 0.005, kind ? 0x40ff70 : [0xff2020, 0x20ff40, 0x40a0ff][i % 3], 0, 0, 0, 2);
      if (kind) pb.add(GB, BOXB, x, y + 0.036, -0.02, w2 * 0.55, 0.002, 0.03, 0x40ff70, 0, 0, 0, 1.6);
      if (i > 0) pb.rod(SB, CYL6, [x - w2 * 0.5, y + 0.02, -0.05], [x - w2 * 0.5, y + 0.05, -0.07], 0.004, 0x0a0a0a); });
    if (!bass) { pb.add(SB, BOXB, 0.34, 0.0, 0.02, 0.11, 0.06, 0.25, 0x1a1a1c, 0.18); pb.add(SB, BOXB, 0.34, 0.045, 0.02, 0.1, 0.012, 0.24, 0x2a2a2e, 0.25); }/* the wah */
    pb.add(SB, BOXB, -0.2, 0.0, -0.1, 0.2, 0.04, 0.06, 0x2a2a2e); };
  pedalboard(-4.75, -2.05, false); pedalboard(5.25, -2.0, true);
  // amps: a painted 4x12 half stack (grille cloth, chrome corners, a head with its gold panel and knobs), a combo, the bass's 8x10 fridge
  const cab = (lx, y, lz, w, h, d) => { const o = OBJ(lx, y, lz, 0); o.add(PB, paintGeo(w, h, d), 0, 0, 0, w, h, d, 0xffffff); o.add(GRc, gridGeo(w - 0.08, h - 0.08, 0.01, 0.12), 0, 0.04, d / 2, w - 0.08, h - 0.08, 0.012, 0xffffff);
    for (const sx of [-1, 1]) for (const sy of [0, 1]) o.add(SB, BOXB, sx * (w / 2 - 0.02), sy * (h - 0.05), d / 2 - 0.02, 0.05, 0.05, 0.05, CH); o.add(SB, BOXB, 0, h, 0, 0.18, 0.025, 0.04, 0x0c0c0e); };
  const head = (lx, y, lz, w) => { const o = OBJ(lx, y, lz, 0); o.add(SB, BOXB, 0, 0, 0, w, 0.27, 0.28, TOLEX); o.add(SB, BOXB, 0, 0.06, 0.141, w - 0.06, 0.1, 0.004, 0xc8a048); for (let i = 0; i < 8; i++) o.add(SB, CYL6, -w / 2 + 0.1 + i * (w - 0.2) / 7, 0.11, 0.15, 0.012, 0.02, 0.012, 0x0c0c0e, PI / 2); o.add(GB, BOXB, -w / 2 + 0.06, 0.1, 0.145, 0.015, 0.015, 0.004, 0xff2a20, 0, 0, 0, 2); o.add(SB, BOXB, 0, 0.27, 0, 0.16, 0.025, 0.04, 0x0c0c0e); o.add(GB, BOXB, 0.0, 0.2, 0.142, 0.18, 0.035, 0.003, 0xe8e0d0, 0, 0, 0, 0.7); };
  cab(-4.6, DECK, -7.0, 0.76, 0.76, 0.36); cab(-4.6, DECK + 0.76, -7.0, 0.76, 0.76, 0.36); head(-4.6, DECK + 1.52, -7.0, 0.74);
  head(6.1, DECK + 1.25, -7.2, 0.66);/* (the combo and the bass cabinet under this head are real models, placed by loadGear) */
  for (let lx = -8.2; lx <= 8.2; lx += 1.6) if (Math.abs(lx - 2.2) > 2 && Math.abs(lx + 4.1) > 1.5 && Math.abs(lx - 6.1) > 0.8) paintBox(lx, DECK, -9.9, 1.2, 0.8 + rnd() * 0.5, 0.7);// road cases along the back
  // (the wedges are real models, placed by loadGear)
  // mic stands (tripod, tube, boom, clip, mic), the singer's boom over the piano
  const micStand = (lx, lz, h, boomTo) => { const o = OBJ(lx, DECK, lz, 0); tripod(o, 0, 0, h, 0.26, 0x1a1a1c); o.rod(SB, CYL6, [0, h, 0], boomTo, 0.008, 0x1a1a1c); o.rod(SB, CYL6, boomTo, [boomTo[0], boomTo[1] - 0.02, boomTo[2] - 0.13], 0.017, 0x101012); o.add(SB, SPH, boomTo[0], boomTo[1] - 0.03, boomTo[2] - 0.15, 0.024, 0.024, 0.03, 0x3a3a40); };
  micStand(-4.8, -1.95, 1.34, [0, 1.58, -0.25]); micStand(5.2, -1.85, 1.34, [0, 1.58, -0.25]); micStand(-0.45, -2.35, 1.0, [0.74, 1.3, -0.95]);
  { const o = OBJ(0, DECK, -0.8, 0); tripod(o, 0, 0, 1.36, 0.26, 0x1a1a1c); o.add(SB, CYL6, 0, 1.36, 0, 0.016, 0.06, 0.016, 0x2a2a2e); o.add(SB, BOXB, 0, 1.41, -0.02, 0.03, 0.04, 0.05, 0x101012, 0.4); }/* the singer's stand down front (the mic's in his hand) */
  for (const [a, b] of [[[-4.8, -2.1], [-4.6, -6.8]], [[5.2, -2.1], [6.1, -7.0]], [[0.3, -2.5], [2.2, -6.6]], [[-7.1, -1.6], [-4.6, -6.6]], [[-0.45, -2.35], [-0.2, -6.0]]]) rod(SB, CYL, [a[0], DECK + 0.012, a[1]], [b[0], DECK + 0.012, b[1]], 0.011, 0x0a0a0a);
  // ---- moving heads: fixture bases in the batch; heads, beams and lens glows animate
  const addFx = (grp, lx, y, lz, up, n, i, w = 0.035, len = 38) => { const [x, z] = W(lx, lz); FX.push({ grp, p: [x, y, z], up, i, n, w, len, lx, lz }); if (up > 0) put(SB, BOXB, lx, y - 0.32, lz, 0.42, 0.18, 0.36, 0x1a1a1c); else put(SB, BOXB, lx, y + 0.22, lz, 0.4, 0.14, 0.34, 0x1a1a1c); };
  for (let i = 0; i < 8; i++) addFx('floor', -8.4 + i * 2.4, DECK + 0.32, -10.4, 1, 8, i, 0.03, 46);
  for (let i = 0; i < 6; i++) addFx('front', -7.5 + i * 3, Y0 + RH - 0.6, 0.4, -1, 6, i, 0.04, 34);
  for (let i = 0; i < 6; i++) addFx('mid', -7.5 + i * 3, Y0 + RH - 0.6, -5.6, -1, 6, i, 0.04, 34);
  for (const sd of [-1, 1]) for (let j = 0; j < 2; j++) addFx('wing', sd * (j ? 18.9 : 12.9), Y0 + 9.6 + j * 0.0, 1.9, 1, 4, (sd > 0 ? 2 : 0) + j, 0.05, 42);
  for (let i = 0; i < 6; i++) addFx('wash', -8.4 + i * 3.36, DECK + 0.12, -0.35, 2, 6, i, 0.32, 7);
  { let i = 0; for (const lx of [-18.9, -12.9, 12.9, 18.9]) addFx('sky', lx, Y0 + 13.72, 1.4, 1, 4, i++, 0.012, 130); }/* sky beams on the screen-tower tops, clear of the roof */
  for (let i = 0; i < 8; i++) addFx('aer', -9.1 + i * 2.6, Y0 + 0.5, -14.2, 1, 8, i, 0.007, 150);/* aerials: a row of searchlights behind the back scrim, fanning up over the roof — the show's signature from across town */
  for (let i = 0; i < 4; i++) put(SB, BOXB, -6 + i * 4, Y0 + RH - 0.75, 0.75, 0.9, 0.22, 0.2, 0x1a1a1c);// strobes on the front truss
  { const hg = new THREE.Group(); const mk = (g, f) => { const B = new Batch({ single: true }); f(B); return B.geometry(); };
    const geo = mk(null, b => { b.add(BOX, mat(0, -0.02, 0, 0, 0, 0, 0.36, 0.06, 0.12), 0x1e1e22); for (const sd of [-1, 1]) b.add(BOX, mat(sd * 0.17, 0.1, 0, 0, 0, 0, 0.04, 0.26, 0.12), 0x1e1e22); b.add(CYL, mat(0, 0.16, 0, 0, 0, 0, 0.13, 0.34, 0.13), 0x26262a); b.add(CYL, mat(0, 0.335, 0, 0, 0, 0, 0.1, 0.01, 0.1), 0x8a8a90); });
    heads = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), FX.length); heads.frustumCulled = false; scene.add(heads); void hg; }
  { const bg = new THREE.CylinderGeometry(1, 0.03, 1, 20, 1, true).translate(0, 0.5, 0); beams = new THREE.InstancedMesh(bg, beamMat(1.5, 2.2, 0.95), FX.length); beams.frustumCulled = false; beams.renderOrder = 6; for (let i = 0; i < FX.length; i++) beams.setColorAt(i, _c.setRGB(0, 0, 0)); toOvl(beams); }
  // ---- lasers: three projectors, a dozen beams each
  for (const [lx, y, lz, sky] of [[0, Y0 + RH - 0.45, 0.9], [-15.9, Y0 + 10.2, 1.9], [15.9, Y0 + 10.2, 1.9], [-15.9, Y0 + 13.65, 1.4, 1], [15.9, Y0 + 13.65, 1.4, 1]]) { const [x, z] = W(lx, lz); LZ.push({ p: [x, y, z], lx, lz, sky: !!sky }); put(SB, BOXB, lx, y - 0.1, lz - 0.1, 0.45, 0.22, 0.35, 0x222226); }/* (two more on the tower headers, for the sky) */
/* and one in the butterfly at the mandala's heart */
  { /* laser beams are crisp lines (always a pixel wide, never broken into dashes far off), bright at the head, fading into the haze */
    const n = LZ.length * NL, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
    lasers = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); lasers.frustumCulled = false; lasers.renderOrder = 7; toOvl(lasers); }
  glows = psOvl(new PSys(640, glowTex, true, 8)); hazeT = hazeTex(); hazeP = psOvl(new PSys(260, hazeT, true, 5)); bulbP = new PSys(400, glowTex, true, 8);/* (the rig's glows and the haze it lights: over the look, toOvl; the grounds' string bulbs stay in it) */
  // confetti cannons on the lip of the stage (CO2 tubes, tilted out over the crowd), their paper, and the fireworks behind the stage
  for (const lx of CANNONS) { put(SB, BOXB, lx, DECK, -0.32, 0.42, 0.1, 0.42, 0x1a1a1c); put(SB, CYLB, lx, DECK + 0.08, -0.32, 0.11, 0.85, 0.11, 0x3a3c40, 0.5); put(SB, CYLB, lx, DECK + 0.08 + Math.cos(0.5) * 0.85, -0.32 + Math.sin(0.5) * 0.85, 0.125, 0.06, 0.125, 0x8a8c90, 0.5); }
  { const N = 3200; confM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.058), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), N); confM.frustumCulled = false; for (let i = 0; i < N; i++) confM.setColorAt(i, _c.setRGB(1, 1, 1)); confM.count = 0; toOvl(confM); confM.visible = false;
    CF = { N, next: 0, n: 0, p: new Float32Array(N * 3), v: new Float32Array(N * 3), r: new Float32Array(N * 3), col: new Float32Array(N * 3), s: new Uint8Array(N), life: new Float32Array(N), k: new Float32Array(N) }; }
  fwP = psOvl(new PSys(FWN + SHN * 2, glowTex, true, 9)); fwP.pts.material.uniforms.fogD = { value: 0 };/* (fireworks cut through the haze, as La Ronde's do: no fog on them) */ puffP = new PSys(240, blobTex, false, 6);
  // gobos: the swirls the washes throw on the stage floor (the photos' yellow spirals)
  { goboMat = new THREE.MeshBasicMaterial({ map: canvasTex(swirlCanvas()), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -4 });
    for (const [lx, lz, r] of [[-3.0, -4.6, 1.9], [3.8, -2.2, 1.7], [-0.6, -1.2, 1.5], [6.4, -5.4, 1.6]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), goboMat); const [x, z] = W(lx, lz); m.position.set(x, DECK + 0.012, z); m.rotation.x = -PI / 2; scene.add(m); gobos.push(m); } }
  /* the centrepiece (the owner's drawing): a circle of neon wire hung behind the band — cyan rings on a web of 32 cyan spokes, a magenta
     ring at the heart, a yellow one outside, a sharp red star and a soft pink wave round the rim, a white butterfly in the middle — in a
     black steel hoop on two cables. One mesh, one shader: every tube knows its radius and angle, so light can run out from the centre on
     the beat; the lasers fire from the butterfly */
  { const R = MAND.R, lz = MAND.lz; MAND.y = DECK + 5.0; const pos = [], col = [], ra = [], _mm = new THREE.Matrix4();
    const piece = (g, c, k = 1.6) => { const q = g.index ? g.toNonIndexed() : g, p2 = q.attributes.position.array; for (let i = 0; i < p2.length; i += 3) { pos.push(p2[i], p2[i + 1], p2[i + 2]); col.push(c[0] * k, c[1] * k, c[2] * k); ra.push(Math.hypot(p2[i], p2[i + 1]) / R, Math.atan2(p2[i + 1], p2[i]) / TAU + 0.5); } };
    const loop = (f, n, c, r = 0.03, k) => { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = f(a); pts.push(new V3(Math.cos(a) * rr, Math.sin(a) * rr, 0)); } piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), n * 2, r, 5, true), c, k); };
    const seg = (ax, ay, bx, by, c, r = 0.026, k) => { const L = Math.hypot(bx - ax, by - ay); _v.set((bx - ax) / L, (by - ay) / L, 0); _q.setFromUnitVectors(_up, _v); piece(new THREE.CylinderGeometry(r, r, L, 5, 1, true).applyMatrix4(_mm.compose(_p.set((ax + bx) / 2, (ay + by) / 2, 0), _q, _s.set(1, 1, 1))), c, k); };
    const CY = [0.1, 0.78, 1], MG = [1, 0.08, 0.82], YE = [1, 0.8, 0.08], PK = [1, 0.32, 0.62], RD = [1, 0.06, 0.05];
    for (const r of [0.82, 1.42, 1.74, 2.06]) loop(() => r, 72, CY); loop(() => 1.12, 64, MG, 0.034); loop(() => 2.4, 96, YE, 0.036);
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; seg(Math.cos(a) * 0.62, Math.sin(a) * 0.62, Math.cos(a) * 2.95, Math.sin(a) * 2.95, CY, 0.022, 1.25); }
    for (let i = 0; i < 32; i++) { const a0 = i / 32 * TAU, a1 = (i + 1) / 32 * TAU, r0 = i % 2 ? 2.08 : 2.8, r1 = i % 2 ? 2.8 : 2.08; seg(Math.cos(a0) * r0, Math.sin(a0) * r0, Math.cos(a1) * r1, Math.sin(a1) * r1, RD, 0.028, 1.5); }/* the red star: 16 sharp points */
    loop(a => 2.76 + 0.24 * Math.sin(a * 12 + PI / 2), 192, PK, 0.032, 1.7);/* the pink wave: 12 soft lobes */
    { const sh = new THREE.Shape(); sh.moveTo(0.02, 0.0); sh.bezierCurveTo(0.12, 0.34, 0.5, 0.52, 0.5, 0.26); sh.bezierCurveTo(0.5, 0.08, 0.26, 0.02, 0.04, -0.02); sh.bezierCurveTo(0.3, -0.04, 0.4, -0.3, 0.26, -0.4); sh.bezierCurveTo(0.14, -0.48, 0.04, -0.24, 0.02, 0.0);
      const wing = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.02);/* a wing pair, each side a little open toward the crowd */
      for (const sd of [1, -1]) piece(wing.clone().applyMatrix4(_mm.compose(_p.set(0, 0.02, 0.06), _q.setFromEuler(_e.set(0, sd * 0.35, 0)), _s.set(sd, 1, 1))), [1, 1, 1], 2.3);
      piece(new THREE.SphereGeometry(1, 8, 6).applyMatrix4(_mm.compose(_p.set(0, 0, 0.08), _q.identity(), _s.set(0.035, 0.24, 0.035))), [1, 1, 1], 2.3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aRA', new THREE.Float32BufferAttribute(ra, 2));
    mandM = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0.2 }, uW: { value: 0 }, uWv: { value: 0 }, uSp: { value: 0 }, uT: { value: 0 }, uBf: { value: 0.5 } },
      vertexShader: `attribute vec3 aCol;attribute vec2 aRA;varying vec3 vC;varying vec2 vRA;void main(){vC=aCol;vRA=aRA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      /* the base glow, a slow chase round the circle, and a ring of light running out from the butterfly on every beat */
      fragmentShader: `uniform float uK,uW,uWv,uSp,uT,uBf;varying vec3 vC;varying vec2 vRA;void main(){float r=vRA.x,a=vRA.y;
        float ch=0.5+0.5*sin(a*6.2832*4.0-uT*1.7+r*3.0),wv=exp(-pow((r-uW)*6.0,2.0));float k=uK*(1.0-uSp*0.55+uSp*0.55*ch*2.0)+uWv*wv*2.2;
        if(r<0.17)k=max(k,uBf);gl_FragColor=vec4(vC*k,1.0);}`, side: THREE.DoubleSide, toneMapped: false });
    const m = new THREE.Mesh(g, mandM); const [x, z] = W(0, lz); m.position.set(x, MAND.y, z); m.rotation.y = RY; MAND.mesh = m;/* (not hung: the owner wants the screens a plain film-grain gradient, no shapes) */
  }
  // ---- the screens (one geometry, one material)
  { const pos = [], uv = [], sid = [], res = [], idx = [];
    for (const [lx, y, lz, w, h, rot, , rx, ry2, id] of S) { const base = pos.length / 3; const c = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]];
      const cy = h / 2; for (const [u, v] of c) { let px = u * w, py = v * h - cy; if (rot) { const a = rot, qx = px * Math.cos(a) - py * Math.sin(a), qy = px * Math.sin(a) + py * Math.cos(a); px = qx; py = qy; } const [x, z] = W(lx + px, lz); pos.push(x, y + cy + py, z); uv.push(u + 0.5, v); sid.push(id); res.push(rx, ry2); }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('sid', new THREE.Float32BufferAttribute(sid, 1)); g.setAttribute('res', new THREE.Float32BufferAttribute(res, 2)); g.setIndex(idx);
    WORD.c = mkCanvas(512, 128); WORD.tex = new THREE.CanvasTexture(WORD.c); drawWord(' ');
    const art = hasMedia('assets/festival/backdrop_mx.jpg') ? new THREE.TextureLoader().load('assets/festival/backdrop_mx.jpg') : paintedBackdrop(); art.colorSpace = THREE.SRGBColorSpace; art.anisotropy = 4;/* (the owner's own picture, personal use) */
    scrMatI = screenMat(gTex, WORD.tex, art); scr = new THREE.Mesh(g, scrMatI); scr.frustumCulled = false; scene.add(scr); }
  // ---- kinetic bars: a row of LED battens on winches over the band, rising and falling in waves with the music (the back row made way for the mandala)
  { const n = 9; kin = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.055, 0.055), new THREE.MeshBasicMaterial({ toneMapped: false }), n); kin.frustumCulled = false; kin.renderOrder = 4;
    for (let i = 0; i < n; i++) { const row = i < 9 ? 0 : 1, lx = -8 + (i % 9) * 2, lz = row ? -8.4 : -3.8; const [x, z] = W(lx, lz); KIN.push({ x, z, lx, lz, row, i: i % 9 }); kin.setColorAt(i, _c.setRGB(0, 0, 0)); }
    scene.add(kin); }
  // ---- the light on the crowd: a sheet laid over the lot's floor (draped on the ground) where colour pools sweep and ripples run back from the stage
  washM = new THREE.ShaderMaterial({ uniforms: { uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uT: { value: 0 }, uPh: { value: 0 }, uK: { value: 0 }, uR: { value: 0 }, uBox: { value: new THREE.Vector4(10.5, 50, 67, 92) } },
    vertexShader: `varying vec2 vL;uniform vec4 uBox;void main(){vL=vec2(uBox.x+(uv.x-0.5)*uBox.z,uBox.y+(0.5-uv.y)*uBox.w);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform vec3 uC1,uC2;uniform float uT,uPh,uK,uR;varying vec2 vL;
      void main(){vec2 p=vL;float fall=exp(-max(0.0,p.y-4.0)/26.0);
        vec2 a=vec2(sin(uT*0.37)*16.0,14.0+sin(uT*0.23)*8.0),b=vec2(sin(uT*0.31+2.0)*16.0,22.0+cos(uT*0.27)*10.0),cc=vec2(cos(uT*0.19)*12.0,36.0+sin(uT*0.41)*12.0);
        float pa=exp(-dot(p-a,p-a)/70.0),pb=exp(-dot(p-b,p-b)/70.0),pc=exp(-dot(p-cc,p-cc)/120.0);
        float r=length(p-vec2(0.0,-2.0));float rip=exp(-pow(r-fract(uPh*0.5)*70.0,2.0)/10.0)*uR;
        vec3 c=uC1*(pa+pc*0.7)+uC2*pb+mix(uC1,uC2,0.5+0.5*sin(uPh*1.5708))*rip;gl_FragColor=vec4(c*uK*fall,1.0);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  // ---- FOH: the mix riser in the crowd, its tent, the desks glowing
  { const fz = 38; put(SB, BOXB, 0, Y0, fz, 5, 0.6, 4, 0x1a1a1c); for (const [a, b] of [[-2.4, -1.9], [2.4, -1.9], [-2.4, 1.9], [2.4, 1.9]]) rod(SB, CYL, [a, Y0 + 0.6, fz + b], [a, Y0 + 3.2, fz + b], 0.04, 0x2a2a2e);
    put(SB, BOXB, 0, Y0 + 3.2, fz, 5.2, 0.08, 4.2, 0x0e0e10); put(SB, BOXB, 0, Y0 + 3.28, fz, 3.6, 0.6, 2.6, 0x101012);
    for (const [lx, w] of [[-1.1, 1.8], [1.2, 1.4]]) { put(SB, BOXB, lx, Y0 + 0.6, fz - 0.9, w, 0.85, 0.8, 0x18181c); put(GB, BOX, lx, Y0 + 1.47, fz - 0.95, w - 0.1, 0.01, 0.65, 0x2a3a5a, -0.25, 0, 0, 0.9); for (let i = 0; i < 10; i++) put(GB, BOX, lx - w / 2 + 0.12 + i * (w - 0.2) / 9, Y0 + 1.48, fz - 0.8, 0.03, 0.01, 0.1, i % 3 ? 0x40ff60 : 0xff4020, -0.25, 0, 0, 1.3); put(GB, BOX, lx, Y0 + 1.75, fz - 0.6, 0.5, 0.32, 0.02, 0x4080ff, 0, 0, 0, 1.1); }
    const BAR = 0x8a8e94; for (const [ax, az, bx, bz] of [[-3.2, fz - 2.8, 3.2, fz - 2.8], [-3.2, fz + 2.8, 3.2, fz + 2.8], [-3.2, fz - 2.8, -3.2, fz + 2.8], [3.2, fz - 2.8, 3.2, fz + 2.8]]) { const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az) - PI / 2; put(SB, BOXB, (ax + bx) / 2, Y0, (az + bz) / 2, L, 1.1, 0.05, BAR, 0, ry); obb((ax + bx) / 2, (az + bz) / 2, L / 2, 0.08, Y0 + 1.2, Y0 - 1, ry); }
    obb(0, fz, 2.5, 2, Y0 + 0.6, Y0 - 1);
  }
  // ---- backstage: two white pagoda tents, flight cases, a generator
  for (const sd of [-1, 1]) { const lx = sd * 15.5, lz = -19; put(SB, BOXB, lx, Y0, lz, 5, 2.4, 5, 0xf0f0ee); const cg = new THREE.ConeGeometry(3.9, 2.6, 4).rotateY(PI / 4).translate(0, 1.3, 0); put(SB, cg, lx, Y0 + 2.4, lz, 1, 1, 1, 0xf6f6f4); put(SB, BOXB, lx, Y0 + 2.3, lz + 2.51, 5.05, 0.18, 0.02, 0x1a3aa0); obb(lx, lz, 2.5, 2.5, Y0 + 2.6, Y0 - 1); }
  for (let i = 0; i < 7; i++) { const lx = -6 + i * 2 + (rnd() - 0.5) * 0.6, lz = -15.2 - rnd() * 2; put(SB, BOXB, lx, Y0, lz, 1.2, 0.7 + rnd() * 0.4, 0.8, 0x18181c, 0, rnd() * 0.3); obb(lx, lz, 0.6, 0.4, Y0 + 1.1, Y0 - 1); }
  put(SB, BOXB, -20.5, Y0, -12, 2.2, 2.0, 4.6, 0xd8d0b8); put(SB, BOXB, -20.5, Y0 + 2, -13.2, 0.2, 0.9, 0.2, 0x3a3a3e); obb(-20.5, -12, 1.1, 2.3, Y0 + 2, Y0 - 1);
  // ---- the fence round the whole lot: black steel picket panels on feet, festival posters along it; the big entrance on Rue Saint-Henri,
  //      side gates on Saint-Paul
  const gy = (lx, lz) => { const [x, z] = W(lx, lz); return heightAt(x, z); };/* the lot isn't flat: everything round the grounds stands on its own patch of ground */
  const drapeAt = (cxL, czL, w, h, nx, nz, lift, m) => { const g = new THREE.PlaneGeometry(w, h, nx, nz).rotateX(-PI / 2); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, gy(cxL + pa.getX(i), czL + pa.getZ(i)) + lift); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); const [x, z] = W(cxL, czL); me.position.set(x, 0, z); me.rotation.y = RY; scene.add(me); return me; };
  { const FEN = 0x141416; const POST = [];
    const run = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.4));
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, x0 = lerp(ax, bx, t0), z0 = lerp(az, bz, t0), x1 = lerp(ax, bx, t1), z1 = lerp(az, bz, t1); const [wx0, wz0] = W(x0, z0), [wx1, wz1] = W(x1, z1); const gy0 = heightAt(wx0, wz0), gy1 = heightAt(wx1, wz1), gy = Math.min(gy0, gy1), l = L / n, ry = Math.atan2(x1 - x0, z1 - z0) - PI / 2, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        put(SB, BOXB, mx, gy + 1.12, mz, l, 0.05, 0.04, FEN, 0, ry); put(SB, BOXB, mx, gy + 0.12, mz, l, 0.05, 0.04, FEN, 0, ry);
        for (let k = 0; k < 15; k++) { const f = (k + 0.5) / 15 - 0.5; put(FB, BOXB, mx + (x1 - x0) * f, gy + 0.05, mz + (z1 - z0) * f, 0.022, 1.15, 0.022, FEN, 0, ry); }
        put(SB, BOXB, x0, gy, z0, 0.06, 1.2, 0.06, FEN, 0, ry); put(SB, BOXB, x0, gy, z0, 0.12, 0.05, 0.62, 0x1e1e20, 0, ry);
        if (i % 6 === 3 && l > 1.8) POST.push([mx, mz, gy, ry]);/* a festival poster every few panels */
        const [cx, cz] = W(mx, mz); addObb(cx, cz, l / 2 + 0.02, 0.06, RY + ry, gy + 1.25, gy - 1); } };
    const cut = (a, b, ax, gates) => {/* an edge running mostly along axis ax (0: x, 1: z), with the gate openings left out */
      const c0 = Math.min(a[ax], b[ax]), c1 = Math.max(a[ax], b[ax]), at = c => { const f = (c - a[ax]) / (b[ax] - a[ax] || 1); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
      let cc = c0; for (const [g0, g1] of gates) { if (g1 <= cc || g0 >= c1) continue; if (g0 > cc + 0.5) run(...at(cc), ...at(g0)); cc = g1; } if (c1 > cc + 0.5) run(...at(cc), ...at(c1)); };
    let gz = 140.9;
    for (let i = 0; i < FENCE.length; i++) { const a = FENCE[i], b = FENCE[(i + 1) % FENCE.length];
      if (Math.abs(a[0] + 22.9) < 1.2 && Math.abs(b[0] + 22.9) < 1.2) cut(a, b, 1, GATES);/* the Saint-Paul side: two side gates */
      else if (a[1] > 138 && b[1] > 138) { cut(a, b, 0, [MAIN_GATE]); const m = (MAIN_GATE[0] + MAIN_GATE[1]) / 2; if ((a[0] - m) * (b[0] - m) <= 0) gz = lerp(a[1], b[1], (m - a[0]) / (b[0] - a[0] || 1)); }/* the Rue Saint-Henri side: the main entrance */
      else run(a[0], a[1], b[0], b[1]); }
    for (const [g0, g1] of GATES) for (const lz of [g0, g1]) { const Y = gy(-22.9, lz); put(SB, CYLB, -22.9, Y - 0.1, lz, 0.14, 1.4, 0.14, 0x1a1a1c); put(GB, SPH0, -22.9, Y + 1.35, lz, 0.1, 0.1, 0.1, 0xffd080, 0, 0, 0, 1.5); }
    // the main entrance on Rue Saint-Henri: two tall truss towers, a header, the big banner both ways, ticket kiosks, crowd barriers funnelling in
    { const [g0, g1] = MAIN_GATE, YG = Math.max(gy(g0 - 0.6, gz), gy(g1 + 0.6, gz));
      for (const lx of [g0 - 0.6, g1 + 0.6]) { truss([lx, YG, gz], [lx, YG + 7.2, gz]); put(SB, BOXB, lx, YG - 0.5, gz, 1.4, 0.95, 1.4, 0x4a4c50); put(SB, BOXB, lx, YG + 7.2, gz, 0.5, 0.08, 0.5, 0x8a8c90); obb(lx, gz, 0.7, 0.7, YG + 7.2, YG - 1); }
      truss([g0 - 0.6, YG + 7.2, gz], [g1 + 0.6, YG + 7.2, gz]); truss([g0 - 0.6, YG + 5.0, gz], [g1 + 0.6, YG + 5.0, gz]);
      const bm = litMat({ map: canvasTex(festBanner(['SAINT-PAUL FESTIVAL', 'ENTRANCE · DUPRÉ STAGE · TONIGHT'])), emissive: 0xffffff, emissiveIntensity: 0.6 });
      for (const f of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(g1 - g0 + 1.0, 2.0), bm); const [x, z] = W((g0 + g1) / 2, gz + f * 0.25); m.position.set(x, YG + 6.1, z); m.rotation.y = RY + (f > 0 ? 0 : PI); scene.add(m); }
      for (const lx of [g0 - 0.6, g1 + 0.6]) for (const yy of [4.6, 7.6]) { const [x, z] = W(lx, gz + 0.3); FLOOD.push([x, YG + yy, z]); }
      for (const [lx, sd] of [[g0 - 2.0, 1], [g1 + 2.0, -1]]) {/* ticket & wristband kiosks either side, their windows on the line */ const Yk = gy(lx, gz - 2.4);
        put(SB, BOXB, lx, Yk - 0.3, gz - 2.4, 2.0, 2.8, 1.8, 0xe8e6e0); put(SB, BOXB, lx, Yk + 2.5, gz - 2.4, 2.3, 0.12, 2.1, 0xd02a5a);
        put(GB, BOX, lx + sd * 1.01, Yk + 1.55, gz - 2.4, 0.02, 0.7, 1.3, 0xffe8c0, 0, 0, 0, 1.1); put(SB, BOXB, lx + sd * 1.1, Yk + 1.0, gz - 2.4, 0.3, 0.06, 1.4, 0x8a8c90); obb(lx, gz - 2.4, 1.0, 0.9, Yk + 2.6, Yk - 1); }
      for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const lx = (sd < 0 ? g0 + 0.6 : g1 - 0.6), lz = gz - 2.5 - k * 2.2, Yb = gy(lx, lz); put(SB, BOXB, lx, Yb, lz, 0.05, 1.05, 2.1, 0x9a9ea4); put(SB, BOXB, lx, Yb + 1.0, lz, 0.08, 0.06, 2.15, 0xb8bcc2); const [x, z] = W(lx, lz); addObb(x, z, 0.06, 1.05, RY, Yb + 1.1, Yb - 1); }/* barriers funnelling the line in */
    }
    // posters on the fence (both faces): the festival's own poster
    { const pm = litMat({ map: canvasTex(posterCanvas()), emissive: 0xffffff, emissiveIntensity: 0.35 }); const pg = new THREE.PlaneGeometry(1.6, 0.95);
      const PBp = new THREE.InstancedMesh(pg, pm, POST.length * 2); let k = 0; for (const [mx, mz, gy, ry] of POST) for (const f of [1, -1]) { const [x, z] = W(mx, mz); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, RY + ry + (f > 0 ? 0 : PI), 0)); const off = new V3(0, 0, 0.05).applyQuaternion(q); _m.compose(_p.set(x + off.x, gy + 0.64, z + off.z), q, _s.set(1, 1, 1)); PBp.setMatrixAt(k++, _m); } PBp.count = k; scene.add(PBp); FEST.posterMat = pm; }
  }
  // ---- toilets: a long row of portable toilets against the brick building on Rue Saint-Maurice (accessible stalls at the ends), a second
  //      row along the Saint-Maurice fence, handwash stations, a lit sign, floodlights
  { const z0 = 46.7; let lx = 25.2; const T = (w, col) => { const Y = gy(lx + w / 2, z0) - 0.04; put(SB, BOXB, lx + w / 2, Y, z0, w - 0.06, 2.25, 1.2, col); put(SB, BOXB, lx + w / 2, Y + 2.25, z0, w, 0.1, 1.26, 0xe8e8e8); put(SB, BOXB, lx + w / 2, Y + 0.08, z0 + 0.61, w * 0.7, 2.0, 0.02, new THREE.Color(col).multiplyScalar(0.85).getHex()); put(GB, BOX, lx + w / 2, Y + 2.15, z0 + 0.62, 0.18, 0.06, 0.01, 0x40ff60, 0, 0, 0, 1.3); put(SB, BOXB, lx + w / 2 + w * 0.28, Y + 1.0, z0 + 0.63, 0.04, 0.12, 0.03, 0xd8d8d8); obb(lx + w / 2, z0, w / 2, 0.6, Y + 2.3, Y - 1); lx += w; };
    T(1.7, 0x2a6ad0); for (let i = 0; i < 11; i++) T(1.18, i % 6 === 5 ? 0x2a2c30 : 0x2ab0b8); T(1.7, 0x2a6ad0);
    for (let i = 0; i < 6; i++) { const tz = 49.6 + i * 1.18, tx = 42.4, Y = gy(tx, tz) - 0.04; put(SB, BOXB, tx, Y, tz, 1.2, 2.25, 1.12, 0x2ab0b8); put(SB, BOXB, tx, Y + 2.25, tz, 1.26, 0.1, 1.18, 0xe8e8e8); put(SB, BOXB, tx - 0.61, Y + 0.08, tz, 0.02, 2.0, 0.8, 0x23a0a8); put(GB, BOX, tx - 0.62, Y + 2.15, tz, 0.01, 0.06, 0.18, 0x40ff60, 0, 0, 0, 1.3); obb(tx, tz, 0.6, 0.56, Y + 2.3, Y - 1); }
    for (const [hx, hz] of [[24.4, z0 + 0.2], [lx + 0.6, z0 + 0.5]]) { const Y = gy(hx, hz) - 0.03; put(SB, BOXB, hx, Y, hz, 0.9, 1.0, 0.6, 0xe0e0e0); put(SB, BOXB, hx, Y + 1.0, hz, 0.9, 0.5, 0.06, 0x2a6ad0); put(SB, CYL6, hx, Y + 0.95, hz + 0.22, 0.1, 0.05, 0.1, 0xd8d8d8); obb(hx, hz, 0.45, 0.3, Y + 1.5, Y - 1); }/* handwash stations */
    { const Y = gy(33.5, z0 + 0.65), sgm = litMat({ map: canvasTex(festBanner(['TOILETTES', 'WC · ACCESSIBLE · LAVABOS'])), emissive: 0xffffff, emissiveIntensity: 0.6 }); const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), sgm); const [x, z] = W(33.5, z0 + 0.7); m.position.set(x, Y + 3.1, z); m.rotation.y = RY; scene.add(m); rod(SB, CYL, [31.5, Y + 2.3, z0 + 0.65], [31.5, Y + 3.6, z0 + 0.65], 0.03, 0x2a2c30); rod(SB, CYL, [35.5, Y + 2.3, z0 + 0.65], [35.5, Y + 3.6, z0 + 0.65], 0.03, 0x2a2c30); }
    for (const fx of [28, 39]) { const Y = gy(fx, z0 + 3.4); put(SB, CYLB, fx, Y, z0 + 3.4, 0.06, 4.2, 0.06, 0x2a2c30); put(SB, BOXB, fx, Y + 4.1, z0 + 3.3, 0.5, 0.25, 0.2, 0x2a2c30); const [x, z] = W(fx, z0 + 3.2); FLOOD.push([x, Y + 4.15, z]); obb(fx, z0 + 3.4, 0.08, 0.08, Y + 4.2, Y - 1); }
    { const [x, z] = W(33, z0 + 3); addLight(x, gy(33, z0 + 3) + 4, z, 0xfff0e0, 5, 14); }
  }
  // ---- food trucks at the corner of Rue Saint-Maurice and Rue Saint-Henri: five trucks, serving hatches lit, menus, awnings, string lights
  { const FT = [{ ...TRADES.poutine, name: 'POUTINE MTL' }, { ...TRADES.tacos, name: 'LATE NIGHT TACOS', col: 0x2a7ac8, cab: 0xf2ead8, acc: 0xf2ead8, ink: '#f8f2e2', edge: '#0e2a4a' },
      { ...TRADES.crepes, name: 'CREPES & COFFEE', col: 0xe8b020, awc: 0x8a3a2a, ink: '#3a1a10', edge: '#f8ecc8' }, { ...TRADES.bbq, name: 'SMOKED BBQ', col: 0x3a8a3a, cab: 0x2a4a2a, acc: 0xf2e6c8, ink: '#f8f2e2', edge: '#14300e' }, { ...TRADES.bao, name: 'BAO & RAMEN' }];/* the shared model (foodtruck.js) in the festival's own colours */
    const truck = (cx, cz, yaw, mi) => { const o0 = OBJ(cx, 0, cz, yaw); let Y = 0; for (const [wx, wz] of [[-1.7, -1], [-1.7, 1], [2.95, -1], [2.95, 1]]) Y += gy(...o0.L(wx, wz)) / 4; const o = OBJ(cx, Y, cz, yaw), T = FT[mi];/* +z: the serving side */
      truckParts((k, geo, x, y, z, sx, sy, sz, col, rx, rz, kk) => { if (k === 'b') { const [x2, z2] = W(...o.L(x, z)); LBUL.push([x2, Y + y, z2]); } else o.add(k === 'g' ? GB : SB, geo, x, y, z, sx, sy, sz, col, rx, 0, rz, kk); }, T);
      { const [x, z] = W(...o.L(0, 0)); scene.add(truckSide(T, x, Y, z, RY + yaw)); truckStop(T, x, Y, z, RY + yaw); }
      const [ox, oz] = W(...o.L((TRUCK.x0 + TRUCK.x1) / 2, 0)); addObb(ox, oz, (TRUCK.x1 - TRUCK.x0) / 2, TRUCK.hw, RY + yaw, Y + TRUCK.top, Y - 1); };
    for (let i = 0; i < 5; i++) truck(41.0, TRUCK_Z[i], -PI / 2, [2, 3, 0, 1, 4][i]);/* (7.15 m bumper to bumper, 9.3 m apart: a 2 m walk between each) */
    for (let i = 0; i < 5; i++) { const lz = TABLE_Z[i], Y = gy(34.2, lz) - 0.03; put(SB, BOXB, 34.2, Y, lz, 0.7, 1.1, 0.7, 0x5a3a2a); put(SB, CYLB, 34.2, Y + 1.1, lz, 0.4, 0.03, 0.4, 0x8a6a48); obb(34.2, lz, 0.4, 0.4, Y + 1.15, Y - 1); }/* standing tables by the trucks */
    for (const lz of [112, 126]) { const [x, z] = W(36, lz); addLight(x, gy(36, lz) + 3.5, z, 0xffc890, 5, 14); }
  }
  // ---- the chill-out space (where the small fenced patch was): a turf carpet, picnic tables, bean bags, parasols, planters with trees, string lights overhead
  { const cx0 = 3.6, cx1 = 21.4, cz0 = 120.8, cz1 = 139.2; drapeAt((cx0 + cx1) / 2, (cz0 + cz1) / 2, cx1 - cx0, cz1 - cz0, 12, 12, 0.035, new THREE.MeshLambertMaterial({ color: 0x2e6a2a }));
    const POLES = [[cx0 + 0.3, cz0 + 0.3], [cx1 - 0.3, cz0 + 0.3], [cx0 + 0.3, cz1 - 0.3], [cx1 - 0.3, cz1 - 0.3], [(cx0 + cx1) / 2, cz0 + 0.3], [(cx0 + cx1) / 2, cz1 - 0.3]];
    for (const [px, pz] of POLES) { const Y = gy(px, pz); put(SB, CYLB, px, Y - 0.1, pz, 0.07, 4.5, 0.07, 0x2a2a2e); obb(px, pz, 0.09, 0.09, Y + 4.4, Y - 1); }
    const fest = (a, b) => { const ya = gy(a[0], a[1]), yb = gy(b[0], b[1]); for (let i = 0; i <= 16; i++) { const t = i / 16, [x, z] = W(lerp(a[0], b[0], t), lerp(a[1], b[1], t)); LBUL.push([x, lerp(ya, yb, t) + 4.3 - Math.sin(t * PI) * 0.6, z]); } };
    fest(POLES[0], POLES[3]); fest(POLES[1], POLES[2]); fest(POLES[0], POLES[1]); fest(POLES[2], POLES[3]);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const tx = cx0 + 3.2 + c * 5.7, tz = cz0 + 4.5 + r * 7.5, Y = gy(tx, tz); put(SB, BOXB, tx, Y + 0.72, tz, 1.9, 0.06, 0.8, 0x8a6a48); for (const sd of [-1, 1]) { put(SB, BOXB, tx, Y + 0.42, tz + sd * 0.72, 1.9, 0.05, 0.3, 0x7a5a3a); for (const ex of [-0.75, 0.75]) put(SB, BOXB, tx + ex, Y - 0.1, tz + sd * 0.35, 0.06, 0.82, 0.06, 0x5a4030); } obb(tx, tz, 1.0, 0.9, Y + 0.75, Y - 1); CHILL.push([tx, tz]); }
    for (const [bx, bz, cl] of [[cx0 + 2.2, cz1 - 2.2, 0xd02a5a], [cx0 + 3.4, cz1 - 1.8, 0x2a8ad0], [cx1 - 2.5, cz1 - 2.0, 0xe8b020], [cx1 - 3.6, cz1 - 2.5, 0x3aa04a], [cx1 - 2.4, cz0 + 1.8, 0x8a3ad0]]) put(SB, SPH, bx, gy(bx, bz) + 0.25, bz, 0.5, 0.32, 0.5, cl);/* bean bags */
    for (const [ux, uz] of [[cx0 + 6.0, cz0 + 8.2], [cx1 - 6.0, cz1 - 7.6]]) { const Y = gy(ux, uz); put(SB, CYLB, ux, Y, uz, 0.03, 2.3, 0.03, 0x2a2a2e); put(SB, CONEB, ux, Y + 2.0, uz, 1.5, 0.45, 1.5, 0xe8e2d8); }
    for (const [tx, tz] of [[cx0 + 0.9, (cz0 + cz1) / 2], [cx1 - 0.9, (cz0 + cz1) / 2]]) { const Y = gy(tx, tz) - 0.05; put(SB, BOXB, tx, Y, tz, 1.1, 0.65, 1.1, 0x5a5e64); put(SB, CYLB, tx, Y + 0.65, tz, 0.07, 1.6, 0.07, 0x4a3424); put(SB, SPH, tx, Y + 2.45, tz, 1.0, 0.9, 1.0, 0x2e5a2a); obb(tx, tz, 0.55, 0.55, Y + 0.65, Y - 1); }
    { const Y = gy((cx0 + cx1) / 2, cz0 + 0.3), cm = litMat({ map: canvasTex(festBanner(['CHILL ZONE', 'TABLES · DECKCHAIRS · WATER'])), emissive: 0xffffff, emissiveIntensity: 0.55 }); for (const f of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.0), cm); const [x, z] = W((cx0 + cx1) / 2, cz0 + 0.3 - f * 0.03); m.position.set(x, Y + 3.4, z); m.rotation.y = RY + (f > 0 ? PI : 0); scene.add(m); } }
    { const [x, z] = W((cx0 + cx1) / 2, (cz0 + cz1) / 2); addLight(x, gy((cx0 + cx1) / 2, (cz0 + cz1) / 2) + 4, z, 0xffc070, 4, 16); }
  }
  // ---- across Rue Saint-Henri: the festival's soccer pitch
  buildSoccer(SB, GB, put, rod, obb);
  { const m = drapeAt(10.5, 50, 67, 92, 34, 46, 0.07, washM); m.renderOrder = 3; m.frustumCulled = false; }/* the crowd's floor, for the wash */
  TERR.anchor = ta;
  SB.build(matProps); FB.build(matProps, { cull: 160 }); GB.build(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  PB.build(new THREE.MeshLambertMaterial({ vertexColors: true, map: gTex, emissive: 0x161616, emissiveMap: gTex }));
  CB.build(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x5a4012, side: THREE.DoubleSide }));/* gold cymbals keep their glint in a dark show */
  { const wt = wrapTex(); WB.build(new THREE.MeshLambertMaterial({ vertexColors: true, map: wt, emissive: 0x6a6a6a, emissiveMap: wt })); }/* (the wraps glow a little: they read in a dark show) */
  GRm.build(new THREE.MeshLambertMaterial({ vertexColors: true, map: grilleTex(true) })); GRc.build(new THREE.MeshLambertMaterial({ vertexColors: true, map: grilleTex(false) }));
  // ---- dynamic lights the light pool picks up when Miko is near: two over the band, one over the front of the crowd, a strobe
  TERR.anchor = 0;
  { let [x, z] = W(-3, -4); LIGHTS.a = addLight(x, DECK + 7, z, 0xffaa40, 0, 22); [x, z] = W(3.5, -4); LIGHTS.b = addLight(x, DECK + 7, z, 0xff3020, 0, 22); [x, z] = W(0, 10); LIGHTS.c = addLight(x, Y0 + 7, z, 0xffaa40, 0, 26); [x, z] = W(0, 1); LIGHTS.s = addLight(x, Y0 + 9, z, 0xffffff, 0, 34);
    LIGHTS.h = [14, 32, 50].map(lz => { const [x2, z2] = W(0, lz); return addLight(x2, Y0 + 12, z2, 0xfff2e0, 0, 42); });/* house lights over the crowd */
    LIGHTS.w = [[-11, 12], [11, 12], [0, 30]].map(([lx, lz]) => { const [x2, z2] = W(lx, lz); return addLight(x2, Y0 + 8, z2, 0xffffff, 0, 24); });/* the colour washes over the crowd: three lamps the people themselves catch */
    LIGHTS.k = [[-4.8, -2.7], [0, -1.6], [2.2, -7.75], [5.2, -2.6], [7.7, -1.9]].map(([lx, lz], i) => { const [x2, z2] = W(lx, lz + 1.8); return addLight(x2, DECK + (i === 2 ? 3.8 : 3.2), z2, 0xffe0c0, 0, 7.5); });/* key lights: each musician in a warm front light (the singer's covers the piano too) */ }
  TERR.anchor = ta;
  buildBand(); buildCrowd(); loadGear();
  { const a = TERR.anchor; TERR.anchor = 0; try { buildPlus({ O, W, RY, Y0, DECK, obb, addLight, guitar, gy: (lx, lz) => { const [x, z] = W(lx, lz); return heightAt(x, z); } }); } catch (e) { FEST.perr = String(e && e.stack || e); console.error('[festplus] build', e); } TERR.anchor = a; }
  console.info('[festival] stage, rig', FX.length, 'fixtures,', LZ.length * 12, 'laser beams; band', band.length, '; crowd', crowd.length);
}

// ---------------------------------------------------------------- real models for the band's gear (CC BY 3.0, poly.pizza — credited in the
// attributions): the piano, the guitar and bass in the players' hands, the guitar combo, the bass cabinet, the wedges.
// Each one is measured, turned to face its way, scaled to its real size and set on its spot; materials become the game's Lambert.
async function loadGear() {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); const L = new GLTFLoader();
  const get = async n => { try { return (await L.loadAsync('assets/festival/' + n + '.glb')).scene; } catch (e) { console.warn('[festival] model failed:', n, e); return null; } };
  const lam = o => { o.traverse(m => { if (!m.isMesh) return; const one = s => { const L = new THREE.MeshLambertMaterial({ color: s.color ? s.color.clone() : 0xffffff, map: s.map || null, transparent: !!s.transparent, opacity: s.opacity ?? 1, side: s.side ?? THREE.FrontSide }); if (!L.transparent) twin(L, { rough: 0.35, metal: 0.05 }); return L; };/* (2026-12-23: lacquer and varnish, pbr.js) */ m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); }); return o; };
  const norm = (o, { yaw = 0, size, axis = 'max', pivotY = null }) => { const g = new THREE.Group(); o.rotation.y = yaw; g.add(lam(o)); let b = new THREE.Box3().setFromObject(g); const sz = b.getSize(new V3()); const d = axis === 'x' ? sz.x : axis === 'y' ? sz.y : axis === 'z' ? sz.z : Math.max(sz.x, sz.y, sz.z);
    o.scale.multiplyScalar(size / d); b = new THREE.Box3().setFromObject(g); const c = b.getCenter(new V3()); o.position.x -= c.x; o.position.z -= c.z; o.position.y -= pivotY !== null ? b.min.y + (b.max.y - b.min.y) * pivotY : b.min.y; return g; };
  const place = (g, lx, y, lz, yaw = 0) => { const [x, z] = W(lx, lz); g.position.set(x, y, z); g.rotation.y = RY + yaw; scene.add(g); pbrScan(g);/* (2026-12-23, Step 2 realism: the gear wears its twins in Human vision, pbr.js) */ return g; };
  const [piano, gtr, bass, amp, mon, bcab] = await Promise.all(['piano_google', 'guitar_google', 'bass_zsky', 'guitaramp_google', 'floormonitor_simcoe', 'bassspeakers_zsky'].map(get));
  if (piano) place(norm(piano, { size: 1.36, axis: 'x' }), 0.3, DECK, -2.75, PI);// keys toward the singer, its back to the crowd
  if (amp) place(norm(amp, { size: 0.72, axis: 'x' }), -3.45, DECK, -7.1);
  if (bcab) place(norm(bcab, { size: 1.25, axis: 'y' }), 6.1, DECK, -7.2);
  if (mon) { const w = norm(mon, { yaw: -PI / 2, size: 0.66, axis: 'x' }); for (const lx of [-4.8, 5.2, -7.1, 7.6, -2.6, 2.6]) place(w.clone(), lx, DECK, -0.62, PI); }/* each angled up at its musician */
  for (const [m, role, len] of [[gtr, 'gtr', 1.0], [bass, 'bass', 1.17]]) { const f = band.find(q => q.role === role); if (!m || !f || !f.inst) continue; const g = norm(m, { size: len, axis: 'y', pivotY: 0.22 }); g.position.copy(f.inst.position); g.rotation.copy(f.inst.rotation); f.torso.remove(f.inst); f.torso.add(g); f.inst = g; pbrScan(g);/* (2026-12-23, Step 2 realism: the gear wears its twins in Human vision, pbr.js) */ }
  console.info('[festival] real gear models placed');
}

// ---------------------------------------------------------------- the band
const bandMat = new THREE.MeshLambertMaterial({ vertexColors: true });
function geo(fn) { const b = new Batch({ single: true }); fn(b); return b.geometry(); }
const HEADG = new THREE.SphereGeometry(1, 14, 10), HANDG = new THREE.SphereGeometry(1, 8, 6);/* (smooth: the icosahedra read as carved) */
function figure(o) {
  const root = new THREE.Group(), M = bandMat, PARTS = [], mesh = fn => { const g = geo(fn), m = new THREE.Object3D(); m.userData.g = g; return m; };/* (each part is collected here and drawn as one skinned mesh below) */
  const hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  torso.add(mesh(b => { b.add(new THREE.CylinderGeometry(0.19, 0.165, 0.5, 10).translate(0, 0.25, 0), mat(0, 0, 0, 0, 0, 0, 1, 1, 0.62), o.shirt); b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10), mat(0, 0.02, 0, 0, 0, 0, 1, 1, 0.66), o.pants);
    for (const sd of [-1, 1]) b.add(HANDG, mat(sd * 0.19, 0.44, 0, 0, 0, 0, 0.075, 0.07, 0.075), o.shirt); b.add(CYL, mat(0, 0.53, 0.005, 0, 0, 0, 0.062, 0.07, 0.058), o.skin);
    if (o.print) b.add(BOX, mat(0, 0.3, 0.104, 0, 0, 0, 0.16, 0.14, 0.004), o.print); }));
  const head = new THREE.Group(); head.position.y = 0.58; torso.add(head);
  /* a soft head (smooth, not faceted), hair over the crown and down the back, small low-set eyes: calm, not staring */
  head.add(mesh(b => { b.add(HEADG, mat(0, 0.1, 0.01, 0, 0, 0, 0.098, 0.114, 0.106), o.skin); b.add(HEADG, mat(0, 0.145, -0.012, -0.15, 0, 0, 0.106, 0.08, 0.112), o.hair); b.add(HEADG, mat(0, 0.1, -0.04, 0, 0, 0, 0.1, 0.095, 0.085), o.hair);
    if (o.cap) { b.add(SPH, mat(0, 0.16, 0, 0, 0, 0, 0.113, 0.06, 0.118), o.cap); b.add(BOX, mat(0, 0.14, 0.11, -0.12, 0, 0, 0.17, 0.014, 0.11), o.cap); }
    if (o.beard) b.add(HEADG, mat(0, 0.045, 0.04, 0, 0, 0, 0.082, 0.064, 0.07), o.hair);
    /* a cute face: two small round eyes set low and wide, a tiny nose, a small smile; each sits on the head's surface */
    const fz = (x, y) => 0.01 + 0.106 * Math.sqrt(Math.max(0, 1 - (x / 0.098) ** 2 - ((y - 0.1) / 0.114) ** 2)), sk = new THREE.Color(o.skin);
    const nose = sk.clone().multiplyScalar(0.84).getHex();
    for (const sd of [-1, 1]) { b.add(HANDG, mat(sd * 0.036, 0.088, fz(0.036, 0.088) - 0.003, 0, 0, 0, 0.0085, 0.0095, 0.005), 0x241a16); b.add(HANDG, mat(sd * 0.099, 0.095, 0.0, 0, 0, 0, 0.014, 0.022, 0.01), o.skin);
      if (!o.beard) b.add(HANDG, mat(sd * 0.0065, 0.0525, fz(0.0065, 0.0525) - 0.0018, 0, 0, sd * 0.38, 0.0072, 0.0018, 0.003), 0x5a2c28); }
    b.add(HANDG, mat(0, 0.07, fz(0, 0.07) - 0.0018, 0, 0, 0, 0.0048, 0.0036, 0.0035), nose); }));
  const arm = sd => { const sh = new THREE.Group(); sh.position.set(sd * 0.2, 0.44, 0); torso.add(sh);
    sh.add(mesh(b => { b.add(new THREE.CylinderGeometry(0.05, 0.044, 0.29, 8).translate(0, -0.145, 0), mat(0, 0, 0), o.sleeve ?? o.skin); b.add(HANDG, mat(0, -0.02, 0, 0, 0, 0, 0.07, 0.07, 0.07), o.shirt); }));
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    el.add(mesh(b => { b.add(new THREE.CylinderGeometry(0.042, 0.035, 0.25, 8).translate(0, -0.125, 0), mat(0, 0, 0), o.skin); b.add(HANDG, mat(0, -0.275, 0.008, 0, 0, 0, 0.034, 0.048, 0.026), o.skin); }));/* (a small relaxed hand) */
    return { sh, el }; };
  const leg = sd => { const g = new THREE.Group(); g.position.set(sd * 0.09, 0, 0); hips.add(g);
    g.add(mesh(b => b.add(new THREE.CylinderGeometry(0.075, 0.06, 0.47, 8).translate(0, -0.235, 0), mat(0, 0, 0), o.pants)));
    const kn = new THREE.Group(); kn.position.y = -0.47; g.add(kn);
    kn.add(mesh(b => { b.add(new THREE.CylinderGeometry(0.058, 0.048, 0.42, 8).translate(0, -0.21, 0), mat(0, 0, 0), o.pants); b.add(BOX, mat(0, -0.45, 0.045, 0, 0, 0, 0.1, 0.07, 0.26), o.shoes); }));
    return { g, kn }; };
  const out = { root, hips, torso, head, L: arm(1), R: arm(-1), LL: leg(1), RL: leg(-1) };
  /* the ten parts (torso, head, upper and lower arms and legs) become one skinned mesh riding the same groups: one draw call a figure, not ten */
  root.traverse(o => { if (o.userData.g) PARTS.push([o.parent, o.userData.g]); }); for (const [b] of PARTS) for (const c of [...b.children]) if (c.userData.g) b.remove(c);
  out.skin = skinParts(root, PARTS, M, FIG_BS); figFlat(root);/* (Nuit claire: white all over, eyes and mouth ink) */ return out;
}
const FIG_BS = new THREE.Sphere(new THREE.Vector3(0, 1.0, 0), 1.45);
// ---------------------------------------------------------------- the festival's soccer pitch: across Rue Saint-Henri, on the small lot
// between Rue Saint-Paul Ouest and Rue de Longueuil — synthetic turf in a netted cage, floodlights, the festival's posters, a bleacher,
// and a 6-a-side game that plays itself (chase, dribble, pass, shoot, score, kick off again)
const SOC = { on: false, players: [], ball: null, bx: 8, bz: 171, bvx: 0, bvz: 0, hold: null, holdT: 0, lastKick: null, lastKickT: 0, goalT: 0, kickoffT: 1.5, score: [0, 0], Y: 0 };
const SOC_C = [8, 171], SOC_L = 42, SOC_W = 24, SOC_SPECT = [];
function soccerTurfCanvas() {/* 44 × 26 m: the 42 × 24 pitch with a metre of run-off, mowing stripes, white lines */
  const W2 = 1024, H2 = Math.round(1024 * 26 / 44), c = mkCanvas(W2, H2), g = c.getContext('2d'), px = W2 / 44, X = m => (m + 1) * px, Y = m => (m + 1) * px;
  for (let i = 0; i < 11; i++) { g.fillStyle = i % 2 ? '#2f7a34' : '#38893c'; g.fillRect(i * W2 / 11, 0, W2 / 11 + 1, H2); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(20,50,20,0.25)' : 'rgba(120,180,110,0.16)'; g.fillRect(Math.random() * W2, Math.random() * H2, 2, 2); }
  g.strokeStyle = '#f2f2ea'; g.fillStyle = '#f2f2ea'; g.lineWidth = Math.max(2, 0.12 * px);
  g.strokeRect(X(0), Y(0), 42 * px, 24 * px); g.beginPath(); g.moveTo(X(21), Y(0)); g.lineTo(X(21), Y(24)); g.stroke(); g.beginPath(); g.arc(X(21), Y(12), 3 * px, 0, TAU); g.stroke();
  g.beginPath(); g.arc(X(21), Y(12), 0.18 * px, 0, TAU); g.fill();
  for (const [e, s] of [[0, 1], [42, -1]]) { g.strokeRect(Math.min(X(e), X(e + s * 6)), Y(5.5), 6 * px, 13 * px); g.strokeRect(Math.min(X(e), X(e + s * 2)), Y(9), 2 * px, 6 * px); g.beginPath(); g.arc(X(e + s * 5), Y(12), 0.15 * px, 0, TAU); g.fill(); }
  return c; }
function netCanvas() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(30,32,36,1)'; g.lineWidth = 2; for (let i = 0; i <= 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const socY = (lx, lz) => { const [x, z] = W(lx, lz); return heightAt(x, z); };/* the pitch follows the lot's gentle slope */
function buildSoccer(SB, GB, put, rod, obb) {
  const [cx, cz] = SOC_C, x0 = cx - SOC_L / 2, x1 = cx + SOC_L / 2, z0 = cz - SOC_W / 2, z1 = cz + SOC_W / 2;
  SOC.Y = socY(cx, cz);
  const drape = (w, h, nx, nz, lift, m) => {/* a plane laid over the ground, centred on the pitch */ const g = new THREE.PlaneGeometry(w, h, nx, nz).rotateX(-PI / 2); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, socY(cx + pa.getX(i), cz + pa.getZ(i)) + lift); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); const [x, z] = W(cx, cz); me.position.set(x, 0, z); me.rotation.y = RY; scene.add(me); return me; };
  const quad = (ax, az, bx, bz, h, m) => {/* an upright panel from a to b, its foot on the ground at both ends */ const [wa, wza] = W(ax, az), [wb, wzb] = W(bx, bz), ya = socY(ax, az), yb = socY(bx, bz); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([wa, ya, wza, wb, yb, wzb, wb, yb + h, wzb, wa, ya + h, wza], 3)); const L = Math.hypot(bx - ax, bz - az); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L / 0.6, 0, L / 0.6, h / 0.6, 0, h / 0.6], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); scene.add(me); return me; };
  // the turf (lines painted in), a dark rubber-crumb surround
  drape(SOC_L + 7, SOC_W + 7, 24, 14, 0.025, new THREE.MeshLambertMaterial({ color: 0x24241f }));
  { const t = canvasTex(soccerTurfCanvas()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; drape(SOC_L + 2, SOC_W + 2, 44, 26, 0.05, new THREE.MeshLambertMaterial({ map: t })); }
  // goals: white posts and bar, nets
  const netT = netCanvas(); netT.repeat.set(4, 4); const netM = new THREE.MeshBasicMaterial({ map: netT, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xd8dade, opacity: 0.85 });
  for (const sd of [-1, 1]) { const gx = sd < 0 ? x0 : x1, Y = socY(gx, cz) + 0.03; for (const pz of [cz - 1.5, cz + 1.5]) rod(SB, CYL, [gx, Y, pz], [gx, Y + 2.0, pz], 0.05, 0xf4f4f0); rod(SB, CYL, [gx, Y + 2.0, cz - 1.55], [gx, Y + 2.0, cz + 1.55], 0.05, 0xf4f4f0);
    for (const pz of [cz - 1.5, cz + 1.5]) rod(SB, CYL, [gx, Y + 2.0, pz], [gx + sd * 1.0, Y, pz], 0.025, 0xd8d8d8);
    const nm = (w, h, lx, y, lz, ry, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), netM); const [x, z] = W(lx, lz); m.position.set(x, y, z); m.rotation.set(rx, RY + ry, 0, 'YXZ'); scene.add(m); };
    nm(3.0, 2.24, gx + sd * 0.5, Y + 1.0, cz, PI / 2, -sd * 0.46); for (const pz of [cz - 1.5, cz + 1.5]) nm(1.0, 2.0, gx + sd * 0.5, Y + 1.0, pz, 0); }
  // the cage: posts every 3 m, a 4 m net, a top rail, a gate on the Saint-Henri side; colliders
  { const cx0 = x0 - 1.6, cx1 = x1 + 1.6, cz0 = z0 - 1.6, cz1 = z1 + 1.6, H = 4.2, gate = [cx - 1.6, cx + 1.6];
    const cageM = new THREE.MeshBasicMaterial({ map: (() => { const t = netCanvas(); t.repeat.set(1, 1); return t; })(), transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0x8a8e94, opacity: 0.55 });
    const side = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3)); for (let i = 0; i <= n; i++) { const t = i / n, lx = lerp(ax, bx, t), lz = lerp(az, bz, t); put(SB, CYLB, lx, socY(lx, lz) - 0.2, lz, 0.055, H + 0.2, 0.055, 0x2a2c30); }
      const ya = socY(ax, az), yb = socY(bx, bz); rod(SB, CYL, [ax, ya + H, az], [bx, yb + H, bz], 0.04, 0x2a2c30); rod(SB, CYL, [ax, ya + 1.2, az], [bx, yb + 1.2, bz], 0.03, 0x2a2c30);
      quad(ax, az, bx, bz, H, cageM);
      const [ox, oz] = W((ax + bx) / 2, (az + bz) / 2); addObb(ox, oz, L / 2, 0.1, RY + Math.atan2(bx - ax, bz - az) - PI / 2, Math.max(ya, yb) + H, Math.min(ya, yb) - 1); };
    side(cx0, cz0, gate[0], cz0); side(gate[1], cz0, cx1, cz0); side(cx1, cz0, cx1, cz1); side(cx1, cz1, cx0, cz1); side(cx0, cz1, cx0, cz0);
    // floodlights on four masts
    for (const [mx, mz] of [[cx0, cz0], [cx1, cz0], [cx0, cz1], [cx1, cz1]]) { const Y = socY(mx, mz); put(SB, CYLB, mx, Y, mz, 0.12, 9, 0.12, 0x3a3c40); put(SB, BOXB, mx, Y + 9, mz, 1.4, 0.5, 0.3, 0x2a2c30); put(GB, BOX, mx, Y + 9.2, mz + (mz < cz ? 0.16 : -0.16), 1.2, 0.3, 0.02, 0xfffaf0, 0, 0, 0, 1.6); const [x, z] = W(mx, mz + (mz < cz ? 0.2 : -0.2)); FLOOD.push([x, Y + 9.25, z]); obb(mx, mz, 0.15, 0.15, Y + 9, Y - 1); }
    for (const lx of [cx - 10, cx + 10]) { const [x, z] = W(lx, cz); addLight(x, socY(lx, cz) + 8, z, 0xf4f0ff, 8, 30); }
    // the festival's posters along the street side, a tournament banner over the gate
    { const pm = FEST.posterMat || litMat({ map: canvasTex(posterCanvas()), emissive: 0xffffff, emissiveIntensity: 0.35 }); for (let i = 0; i < 6; i++) { const lx = cx0 + 3 + i * (cx1 - cx0 - 6) / 5; if (Math.abs(lx - cx) < 3) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.95), pm); const [x, z] = W(lx, cz0 - 0.12); m.position.set(x, socY(lx, cz0) + 1.7, z); m.rotation.y = RY + PI; scene.add(m); }
      const Y = socY(cx, cz0), bm = litMat({ map: canvasTex(festBanner(['SAINT-PAUL FESTIVAL', 'SOCCER TOURNAMENT · TONIGHT'])), emissive: 0xffffff, emissiveIntensity: 0.55 }); const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), bm); const [x, z] = W(cx, cz0 - 0.15); m.position.set(x, Y + 5.0, z); m.rotation.y = RY + PI; scene.add(m);
      for (const sd of [-1, 1]) put(SB, CYLB, cx + sd * 3.1, Y, cz0 - 0.15, 0.05, 5.8, 0.05, 0x2a2c30); }
    // two three-step bleachers along the street side (a way through to the gate between them), and where the spectators sit
    for (const [b0, b1] of [[cx - 15, cx - 2.6], [cx + 2.6, cx + 15]]) { let by = 1e9; for (let lx = b0; lx <= b1; lx += 2) by = Math.min(by, socY(lx, cz0 - 2.8)); by -= 0.05;
      for (let r = 0; r < 3; r++) { const bz = cz0 - 2.0 - r * 0.8; put(SB, BOXB, (b0 + b1) / 2, by - 0.4, bz, b1 - b0, 0.75 + r * 0.35, 0.8, 0x8a8c90); put(SB, BOXB, (b0 + b1) / 2, by + 0.35 + r * 0.35, bz, b1 - b0, 0.05, 0.85, 0x6a6c70); }
      obb((b0 + b1) / 2, cz0 - 2.8, (b1 - b0) / 2, 1.2, by + 1.1, by - 1);
      for (let i = 0; i < 13; i++) { const r = i % 3 === 1 ? 2 : 0, lx = b0 + 0.6 + i * (b1 - b0 - 1.2) / 12 + Math.sin(i * 7.3) * 0.25; if (h21(i, b0) < 0.25) continue; SOC_SPECT.push([lx, cz0 - 2.0 - r * 0.8, by + 0.35 + r * 0.35]); } }
    for (let i = 0; i < 5; i++) { const lx = cx0 - 1.2 - (i % 2) * 0.7, lz = cz - 6 + i * 2.6 + Math.sin(i * 3.1) * 0.5; SOC_SPECT.push([lx, lz, socY(lx, lz)]); }/* a few more standing at the cage's far end */
  }
  // the players: two sides of six (a keeper each), and the ball
  const KITS = [[0xc8202a, 0xf2f2f2, 0xe8c020], [0x1d5fe0, 0x141416, 0x30c060]];
  for (let team = 0; team < 2; team++) for (let k = 0; k < 6; k++) { const gk = k === 0, kit = KITS[team];
    const f = figure({ shirt: gk ? kit[2] : kit[0], pants: kit[1], skin: [0xe0b8a0, 0xc89a7a, 0x8a5a3a, 0xf0d0b8, 0xa87858, 0x6a4a38][(k + team * 3) % 6], hair: [0x1e140c, 0x2a1a10, 0x111111, 0x6a4a2a][(k + team) % 4], shoes: 0xf2f2f2 });
    const dir = team ? -1 : 1, home = gk ? [team ? x1 - 0.8 : x0 + 0.8, cz] : [cx - dir * [8, 8, 2, 2, -6][k - 1], cz + [-6, 6, -4, 4, 0][k - 1]];
    scene.add(f.root); const bd = new Body(seeded(5100 + team * 10 + k), { kit: k % 3 === 2 ? 'casual' : 'man', scarf: false, prop: null, set: 'ev', glove: gk }); bd.cap = 0; bd.hair = 0;/* the real player: the kit's shirt, shorts and socks; the keepers gloved */
    const sh = gk ? kit[2] : kit[0]; bd.look.a[2] = sh; bd.look.b[0] = (sh & ~24) | (gk ? 0 : 16); bd.look.b[1] = kit[1]; bd.look.b[2] = 0xf2f2f2;
    SOC.players.push({ f, bd, team, gk, home, x: home[0], z: home[1], vx: 0, vz: 0, ph: k, yaw: 0 }); }
  SOC.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), new THREE.MeshLambertMaterial({ color: 0xf4f4f0, flatShading: true })); scene.add(SOC.ball);
  SOC.bounds = [x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2]; SOC.on = true;
}
function updateSoccer(dt, near) {
  if (!SOC.on) return; for (const p of SOC.players) { p.f.root.visible = near && !p.bd.ready; if (!near) p.bd.hide(); } SOC.ball.visible = near; if (!near) return;
  const [bx0, bx1, bz0, bz1] = SOC.bounds, [cx, cz] = SOC_C, goalX = t => t === 0 ? bx1 + 0.2 : bx0 - 0.2;
  SOC.goalT = Math.max(0, SOC.goalT - dt); SOC.kickoffT = Math.max(0, SOC.kickoffT - dt); SOC.lastKickT += dt;
  // the ball: held, or rolling (friction, walls of the cage)
  if (SOC.hold) { const h = SOC.hold, s = Math.hypot(h.vx, h.vz) || 1; SOC.bx = h.x + h.vx / s * 0.45; SOC.bz = h.z + h.vz / s * 0.45; SOC.bvx = h.vx; SOC.bvz = h.vz; SOC.holdT -= dt;
    if (SOC.holdT <= 0) {/* pass or shoot */ const gx = goalX(h.team), dg = Math.abs(gx - h.x); let tx, tz, sp;
      if (dg < 13 || Math.random() < 0.15) { tx = gx; tz = cz + (Math.random() - 0.5) * 3.2; sp = 15 + Math.random() * 4; }
      else { const mates = SOC.players.filter(q => q.team === h.team && q !== h && !q.gk); const m = mates[Math.floor(Math.random() * mates.length)]; tx = m.x + (h.team ? -2 : 2); tz = m.z; sp = 8 + Math.random() * 3; }
      const dx = tx - h.x, dz = tz - h.z, l = Math.hypot(dx, dz) || 1; SOC.bvx = dx / l * sp; SOC.bvz = dz / l * sp; SOC.lastKick = h; SOC.lastKickT = 0; SOC.hold = null; } }
  else { SOC.bx += SOC.bvx * dt; SOC.bz += SOC.bvz * dt; const fr = Math.exp(-dt * 0.9); SOC.bvx *= fr; SOC.bvz *= fr;
    if (Math.abs(SOC.bz - cz) < 1.5 && (SOC.bx > bx1 + 0.2 || SOC.bx < bx0 - 0.2) && SOC.goalT <= 0) { SOC.score[SOC.bx > cx ? 0 : 1]++; SOC.goalT = 4; SOC.kickoffT = 2.5; }/* goal! */
    if (SOC.bx < bx0 - 1 || SOC.bx > bx1 + 1) { SOC.bvx *= -0.5; SOC.bx = clamp(SOC.bx, bx0 - 1, bx1 + 1); } if (SOC.bz < bz0 || SOC.bz > bz1) { SOC.bvz *= -0.6; SOC.bz = clamp(SOC.bz, bz0, bz1); }
    if (SOC.goalT > 0 && SOC.goalT < 1.6 && SOC.kickoffT <= 0.01) { SOC.bx = cx; SOC.bz = cz; SOC.bvx = SOC.bvz = 0; } }
  if (SOC.goalT > 0 && SOC.goalT < 1.5) { SOC.bx = cx; SOC.bz = cz; SOC.bvx = SOC.bvz = 0; SOC.hold = null; }
  // the players: the nearest outfield player of each side chases the ball, the rest hold their shape shifted toward it, keepers track it on their line
  const chaser = [null, null]; for (const t of [0, 1]) { let bd = 1e9; for (const p of SOC.players) { if (p.team !== t || p.gk) continue; const d = Math.hypot(p.x - SOC.bx, p.z - SOC.bz); if (d < bd) { bd = d; chaser[t] = p; } } }
  for (const p of SOC.players) { let tx, tz, vmax;
    if (p.gk) { tx = p.home[0]; tz = cz + clamp((SOC.bz - cz) * 0.5, -1.3, 1.3); vmax = 3; }
    else if (p === chaser[p.team] && SOC.goalT <= 0) { tx = SOC.bx; tz = SOC.bz; vmax = 5.6; if (p === SOC.hold) { tx = goalX(p.team); tz = cz + (p.drz || 0); vmax = 4.6; } }
    else { tx = p.home[0] + (SOC.bx - cx) * 0.45; tz = p.home[1] + (SOC.bz - cz) * 0.25; vmax = 3.4; }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), want = d > 0.3 ? Math.min(vmax, d * 2) : 0; const k = Math.min(1, dt * 4);
    p.vx += ((d > 0 ? dx / d : 0) * want - p.vx) * k; p.vz += ((d > 0 ? dz / d : 0) * want - p.vz) * k; p.x = clamp(p.x + p.vx * dt, bx0 - 0.8, bx1 + 0.8); p.z = clamp(p.z + p.vz * dt, bz0 - 0.5, bz1 + 0.5);
    const db = Math.hypot(p.x - SOC.bx, p.z - SOC.bz);
    if (!SOC.hold && SOC.goalT <= 0 && SOC.kickoffT <= 0 && db < 0.65 && !(SOC.lastKick === p && SOC.lastKickT < 0.6)) { SOC.hold = p; SOC.holdT = 0.8 + Math.random() * 1.6; p.drz = (Math.random() - 0.5) * 8; }
    else if (SOC.hold && SOC.hold.team !== p.team && !p.gk && db < 0.6 && Math.random() < dt * 1.3) { SOC.hold = p; SOC.holdT = 0.5 + Math.random() * 1.2; p.drz = (Math.random() - 0.5) * 8; }/* a tackle */
    if (p.gk && SOC.hold === p) SOC.holdT = Math.min(SOC.holdT, 0.6);
    // run cycle
    const sp = Math.hypot(p.vx, p.vz); p.ph += dt * (2 + sp * 2.1); const sw = Math.sin(p.ph) * Math.min(0.9, sp * 0.17);
    p.f.LL.g.rotation.x = sw; p.f.RL.g.rotation.x = -sw; p.f.LL.kn.rotation.x = Math.max(0, -sw) * 1.2 + 0.1; p.f.RL.kn.rotation.x = Math.max(0, sw) * 1.2 + 0.1;
    p.f.L.sh.rotation.set(-sw * 0.8, 0, 0.12); p.f.R.sh.rotation.set(sw * 0.8, 0, -0.12); p.f.L.el.rotation.x = -0.6; p.f.R.el.rotation.x = -0.6; p.f.torso.rotation.x = Math.min(0.25, sp * 0.04);
    if (SOC.goalT > 0 && p.team === (SOC.bx > cx ? 0 : 1)) { p.f.L.sh.rotation.set(-2.9, 0, 0.3); p.f.R.sh.rotation.set(-2.9, 0, -0.3); }/* the scorers celebrate */
    if (sp > 0.3) p.yaw += angDiffF(p.yaw, Math.atan2(p.vx, p.vz)) * Math.min(1, dt * 8);
    const [x, z] = W(p.x, p.z); p.f.root.position.set(x, socY(p.x, p.z) + 0.05 + Math.abs(Math.sin(p.ph)) * 0.04 * Math.min(1, sp / 3), z); p.f.root.rotation.y = RY + p.yaw;
    const bd = p.bd; if (bd.ready) { const K = PEOPLE.kits[bd.kit], cd = Math.hypot(x - camera.position.x, z - camera.position.z), c = SOC.goalT > 0 && p.team === (SOC.bx > cx ? 0 : 1) ? 'up' : sp > 2.2 ? 'run' : sp > 0.3 ? 'walk' : 'idle';/* the real player: running, jogging, the scorers' arms up */
      bd.play(c, dt, c === 'run' ? sp / (K.runStride || 2.5) : c === 'walk' ? sp / (K.stride || 1.3) : 1); if (cd > 170) bd.hide(); else bd.show(x, socY(p.x, p.z) + 0.05, z, RY + p.yaw, cd); } }
  const [x, z] = W(SOC.bx, SOC.bz); SOC.ball.position.set(x, socY(SOC.bx, SOC.bz) + 0.16, z); const bs = Math.hypot(SOC.bvx, SOC.bvz); SOC.ball.rotation.x += bs * dt * 4; SOC.ball.rotation.z += bs * dt * 2;
}
const angDiffF = (a, b) => { let d = b - a; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
function guitar(bass) {/* a double-cutaway solid body (a P-bass's offset for the bass): pickguard, pickups, bridge, knobs, a maple neck with a
     rosewood board, frets at their true spacing and dot inlays, a shaped headstock with its tuners, and strings — the neck toward the player's left hand */
  const k = bass ? 1.12 : 1, s = new THREE.Shape();
  s.moveTo(0, -0.22 * k);
  s.bezierCurveTo(0.12 * k, -0.225 * k, 0.165 * k, -0.17 * k, 0.162 * k, -0.1 * k); s.bezierCurveTo(0.16 * k, -0.04 * k, 0.118 * k, -0.01 * k, 0.12 * k, 0.04 * k);
  s.bezierCurveTo(0.122 * k, 0.09 * k, 0.15 * k, 0.12 * k, 0.13 * k, 0.17 * k); s.bezierCurveTo(0.12 * k, 0.2 * k, 0.09 * k, 0.19 * k, 0.08 * k, 0.16 * k);
  s.bezierCurveTo(0.065 * k, 0.12 * k, 0.04 * k, 0.11 * k, 0.03, 0.115 * k); s.lineTo(-0.03, 0.115 * k);
  s.bezierCurveTo(-0.04 * k, 0.13 * k, -0.055 * k, 0.2 * k, -0.085 * k, (bass ? 0.235 : 0.215) * k); s.bezierCurveTo(-0.11 * k, 0.225 * k, -0.13 * k, 0.2 * k, -0.125 * k, 0.17 * k);
  s.bezierCurveTo(-0.12 * k, 0.12 * k, -0.13 * k, 0.06 * k, -0.12 * k, 0.03 * k); s.bezierCurveTo(-0.11 * k, -0.01 * k, -0.165 * k, -0.05 * k, -0.165 * k, -0.11 * k);
  s.bezierCurveTo(-0.165 * k, -0.17 * k, -0.12 * k, -0.225 * k, 0, -0.22 * k);
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, -0.02);
  const guard = new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false, curveSegments: 12 });
  const hs = new THREE.Shape(); hs.moveTo(-0.021, 0); hs.lineTo(0.024, 0); hs.bezierCurveTo(0.04, 0.05, 0.05, 0.12, 0.034, 0.17); hs.bezierCurveTo(0.024, 0.2, 0.0, 0.19, -0.008, 0.17); hs.lineTo(-0.024, 0.06); hs.lineTo(-0.021, 0);
  const head = new THREE.ExtrudeGeometry(hs, { depth: 0.014, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.002);
  const scale = bass ? 0.864 : 0.648, N = bass ? 0.86 : 0.62, y0 = 0.115 * k, yNut = y0 + N, nStr = bass ? 4 : 6, nFret = bass ? 20 : 21;
  const BODY = bass ? 0x141416 : 0xb01a1a, GUARD = bass ? 0x5a2a14 : 0xeeeee8, MAPLE = 0xd8b070, ROSE = 0x3a2418, NICKEL = 0xd0d4da;
  return new THREE.Mesh(geo(b => {
    b.add(body, mat(0, 0, 0), BODY); b.add(guard, mat(0.004, 0.02 * k, 0.027, 0, 0, 0, 0.78, 0.7, 1), GUARD);
    const pk = bass ? [[0, -0.03, 0.05], [0.0, 0.0, 0.05]] : [[0, -0.07, 0.07], [0, -0.02, 0.07], [0, 0.03, 0.07]];
    pk.forEach(([x, y, w2], i) => b.add(BOX, mat(x + (bass ? (i ? 0.012 : -0.012) : 0), y * k, 0.032, 0, 0, bass ? 0 : (i === 0 ? 0.18 : 0), w2, 0.017, 0.006), bass ? 0x1a1a1a : 0xf2f2ec));
    b.add(BOX, mat(0, -0.115 * k, 0.03, 0, 0, 0, bass ? 0.07 : 0.075, 0.035, 0.008), NICKEL);
    for (let i = 0; i < nStr; i++) b.add(BOX, mat(-0.024 + i * 0.048 / (nStr - 1), -0.112 * k, 0.036, 0, 0, 0, 0.006, 0.012, 0.006), NICKEL);
    for (const [x, y] of bass ? [[-0.085, -0.12], [-0.1, -0.07]] : [[-0.075, -0.13], [-0.095, -0.09], [-0.11, -0.05]]) b.add(CYL6, mat(x * k, y * k, 0.034, PI / 2, 0, 0, 0.011, 0.012, 0.011), 0xf0f0ea);
    if (!bass) b.add(BOX, mat(-0.06, -0.05, 0.034, 0, 0, 0.6, 0.004, 0.02, 0.006), 0xf0f0ea);
    b.add(CYL6, mat(0.14 * k, -0.08 * k, 0, 0, 0, PI / 2, 0.009, 0.02, 0.009), NICKEL);// output jack
    b.add(BOX, mat(0, y0 + N / 2 - 0.02, 0.006, 0, 0, 0, bass ? 0.05 : 0.048, N + 0.04, 0.022), MAPLE);// neck
    b.add(BOX, mat(0, y0 + N / 2, 0.02, 0, 0, 0, bass ? 0.046 : 0.044, N, 0.006), ROSE);// fretboard
    for (let n = 1; n <= nFret; n++) { const d = scale * (1 - Math.pow(2, -n / 12)), y = yNut - d; if (y < y0 + 0.01) break; b.add(BOX, mat(0, y, 0.0235, 0, 0, 0, bass ? 0.046 : 0.044, 0.0018, 0.0016), 0xc8c8cc);
      if ([3, 5, 7, 9, 15, 17, 19, 21].includes(n) || n === 12) { const d2 = scale * (1 - Math.pow(2, -(n - 0.5) / 12)), yi = yNut - d2; for (const dx of n === 12 ? [-0.011, 0.011] : [0]) b.add(SPH0, mat(dx, yi, 0.0235, 0, 0, 0, 0.0035, 0.0035, 0.001), 0xf0f0e8); } }
    b.add(BOX, mat(0, yNut + 0.002, 0.024, 0, 0, 0, bass ? 0.046 : 0.044, 0.004, 0.004), 0xf0ece0);// nut
    b.add(head, mat(0, yNut + 0.004, 0.004, 0, 0, 0, bass ? 1.1 : 1, bass ? 1.3 : 1, 1), MAPLE);
    for (let i = 0; i < nStr; i++) { const y = yNut + 0.03 + i * (bass ? 0.045 : 0.025); b.add(CYL6, mat(-0.012, y, 0.016, PI / 2, 0, 0, bass ? 0.006 : 0.004, 0.02, bass ? 0.006 : 0.004), NICKEL); b.add(BOX, mat(-0.03, y, 0.004, 0, 0, 0, bass ? 0.022 : 0.016, bass ? 0.014 : 0.01, 0.006), NICKEL); }
    for (let i = 0; i < nStr; i++) { const x = -0.017 + i * 0.034 / (nStr - 1); b.add(BOX, mat(x, (yNut - 0.112 * k) / 2, 0.0265, 0, 0, 0, bass ? 0.0016 : 0.0011, yNut + 0.112 * k, bass ? 0.0016 : 0.0011), 0xd8d8d0); }
    for (const y of [-0.215 * k, 0.17 * k]) b.add(CYL6, mat(y > 0 ? 0.13 * k : 0, y, 0, PI / 2, 0, 0, 0.006, 0.05, 0.006), NICKEL);// strap buttons
  }), bandMat);
}
function strap(f, bass) {/* the strap: over the left shoulder, across the back and down to the strap button at the body's base */
  const m = new THREE.Mesh(geo(b => { b.add(BOX, mat(0.15, 0.37, 0.115, -0.15, 0, -0.1, 0.05, 0.22, 0.012), 0x1a1a1c); b.add(BOX, mat(0.18, 0.47, 0.0, 0, 0, 0, 0.06, 0.012, 0.24), 0x1a1a1c); b.add(BOX, mat(0.015, 0.24, -0.125, 0.12, 0, -0.64, 0.05, 0.56, 0.012), 0x1a1a1c); }), bandMat);
  f.torso.add(m); void bass; }
function buildBand() {
  const add = (o, lx, lz, y, role) => { const f = figure(o); const [x, z] = W(lx, lz); f.root.position.set(x, y, z); f.root.rotation.y = RY; scene.add(f.root); f.role = role; f.ph = rnd() * 10; band.push(f); return f; };
  // guitarist (audience-left, cap, blue tee), singer at the piano (red tee), drummer on the riser, bassist (audience-right, black tee)
  const g = add({ shirt: 0x1c2a4c, pants: 0x16d2f0, skin: 0xe0b8a0, hair: 0x3a2a1a, shoes: 0x1a1a1a, cap: 0x3a3a3e }, -4.8, -2.7, DECK, 'gtr');
  const gt = guitar(false); gt.position.set(-0.02, 0.06, 0.15); gt.rotation.set(0.12, 0, -1.05); g.torso.add(gt); g.inst = gt; strap(g, false);
  add({ shirt: 0xffd814, pants: 0x23283a, skin: 0xe8c0a8, hair: 0x4a3018, shoes: 0x2a2a2a }, 0.3, -3.6, DECK + 0.0, 'keys');
  add({ shirt: 0x2ee858, pants: 0x22242a, skin: 0xd0a080, hair: 0x2a1a10, shoes: 0x1a1a1a, beard: true }, 2.2, -7.75, DECK + 0.5, 'drums');
  const b = add({ shirt: 0xff2a8a, pants: 0x24262e, skin: 0xb88a68, hair: 0x101010, shoes: 0x2a2a2a, beard: true }, 5.2, -2.6, DECK, 'bass');
  const bs = guitar(true); bs.position.set(-0.02, 0.0, 0.15); bs.rotation.set(0.1, 0, -1.15); b.torso.add(bs); b.inst = bs; strap(b, true);
  for (const f of band) if (f.role === 'drums') { for (const sd of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.4, 5).translate(0, -0.2, 0), new THREE.MeshLambertMaterial({ color: 0xd8c8a0 })); st.position.set(0, -0.27, 0.02); st.rotation.x = -1.25; (sd > 0 ? f.L : f.R).el.add(st); } }
  /* the real band (people.js bodies with performers.js's playing poses; their guitars, bass and sticks drawn from their hands): the singer
     down front with a hand mic (at the piano for the ballad), guitar audience-left, bass audience-right, drums on the riser, keys at the
     right-hand keyboard. The figures above stand in until the bodies are baked */
  const mk = (role, kit, lx, lz, y, yaw, clip, inst, look, seed) => { const [x, z] = W(lx, lz); const rp = new Performer({ x, y, z, gy: DECK, yaw: RY + yaw, clip, inst, kit, look, seed, scarf: false, far: 500 });
    rp.ext = true; rp.role = role; if (rp.bd) { rp.bd.cap = 0; rp.bd.hatK = role === 'voc' ? 'cap' : 'n'; } rp.home = [x, y, z, RY + yaw]; rp.seatP = null; BAND.push(rp); return rp; };
  /* the Mylo Xyloto era: spray-painted, paint-splattered jackets and trousers in neon (pink, yellow, green, cyan), striped sweatbands, the
     singer's tousled mop (the paint, the bands and the hair are props drawn from their bones each frame: see dressBand) */
  mk('voc', 'man', 0, -1.4, DECK, 0, 'trumpet', null, { top: 0xffd814, layer: 0xff2a8a, bottoms: 0x23283a, shoes: 0xf4f2ec, hair: 0x4a3018 }, 7101).acc = { legs: 1, hair: 1 };
  mk('gtr', 'man', -4.8, -2.75, DECK, 0.12, 'gtr', 'egtr', { top: 0x1c2a4c, layer: 0x1c2a4c, bottoms: 0x16d2f0, shoes: 0x1a1a1a, hair: 0x2a1c12 }, 7102).acc = { legs: 1 };
  mk('bass', 'man', 5.2, -2.65, DECK, -0.12, 'bass', 'bass', { top: 0xff2a8a, layer: 0xff2a8a, bottoms: 0x24262e, shoes: 0xf0eee8, skin: 0x9c6848, hair: 0x101010 }, 7103).acc = { legs: 1 };
  mk('drums', 'man', 2.2, -7.78, DECK + 1.045, 0, 'drum', 'drum', { top: 0x2ee858, layer: 0x2ee858, bottoms: 0x22242a, shoes: 0x1a1a1a, hair: 0x2a1a10 }, 7104).acc = { legs: 0 };
  if (0) mk('keys', 'woman', 7.73, -1.78, DECK, -0.3, 'dj', null, { top: 0x14d0f4, layer: 0xfff0f6, bottoms: 0xff3a9a, shoes: 0xf4f2ec, hair: 0x1a1410 }, 7105).acc = { legs: 1 };
  micM = new THREE.Mesh(geo(b => { b.add(new THREE.CylinderGeometry(0.019, 0.013, 0.17, 10).translate(0, -0.085, 0), mat(0, 0, 0), 0x18181a); b.add(SPH, mat(0, 0.022, 0, 0, 0, 0, 0.027, 0.032, 0.027), 0x8a8a90); b.add(CYL, mat(0, -0.004, 0, 0, 0, 0, 0.022, 0.014, 0.022), 0x2a2a2e); }), bandMat);
  micM.matrixAutoUpdate = false; micM.visible = false; micM.frustumCulled = false; scene.add(micM);
}

// ---------------------------------------------------------------- the crowd
const SKINS = [0xf0d0b8, 0xe0b8a0, 0xc89a7a, 0xa87858, 0x8a5a3a, 0x5a3a28];
function buildCrowd() {
  const SHIRTS = [0x15151a, 0x1e1e24, 0xe8e8e4, 0x2a3a5a, 0x5a1e24, 0xc8202c, 0x1d5fe0, 0xe8c020, 0x2a8a4a, 0x6a2a8a, 0x3a3a40, 0xff5a9a, 0x1a1a1a, 0x8a8478, 0x2a6ab0, 0x40c0c0];
  const PANTS = [0x2a3a5a, 0x1a1c22, 0x3a4a6a, 0x15151a, 0x5a5a5a, 0x2a2622, 0x6a5a48];
  const HAIR = [0x111111, 0x1e140c, 0x2a1a10, 0x4a3020, 0x6a4a2a, 0x9a6a3a, 0xc8a060, 0xd8d0c0, 0x8a2a5a];
  const NV = 12, vars = [];
  for (let v = 0; v < NV; v++) { const sh = SHIRTS[v % SHIRTS.length], pa = PANTS[v % PANTS.length], ha = HAIR[(v * 5) % HAIR.length], hat = v % 4 === 1 ? 'cap' : v % 6 === 3 ? 'bucket' : v % 5 === 2 ? 'long' : 'none', sk = SKINS[(v * 7) % SKINS.length];
    vars.push(geo(b => { for (const sd of [-1, 1]) { b.add(new THREE.CylinderGeometry(0.07, 0.055, 0.86, 7).translate(0, -0.43, 0), mat(sd * 0.09, 0.92, 0, 0, 0, sd * 0.03), pa); b.add(BOX, mat(sd * 0.095, 0.04, 0.04, 0, 0, 0, 0.1, 0.08, 0.25), 0x1a1a1c); }
      b.add(new THREE.CylinderGeometry(0.185, 0.16, 0.52, 9).translate(0, 0.26, 0), mat(0, 0.9, 0, 0, 0, 0, 1, 1, 0.64), sh); for (const sd of [-1, 1]) b.add(SPH, mat(sd * 0.185, 1.37, 0, 0, 0, 0, 0.07, 0.065, 0.07), sh);
      b.add(CYL, mat(0, 1.46, 0, 0, 0, 0, 0.045, 0.09, 0.045), sk); b.add(HEADG, mat(0, 1.58, 0.01, 0, 0, 0, 0.098, 0.113, 0.105), sk); b.add(HEADG, mat(0, 1.623, -0.012, -0.15, 0, 0, 0.106, 0.08, 0.112), ha); b.add(HEADG, mat(0, 1.58, -0.04, 0, 0, 0, 0.1, 0.095, 0.085), ha);
      if (hat === 'cap') { const c = SHIRTS[(v * 3 + 5) % SHIRTS.length]; b.add(SPH, mat(0, 1.64, 0, 0, 0, 0, 0.112, 0.055, 0.116), c); b.add(BOX, mat(0, 1.62, 0.1, -0.1, 0, 0, 0.16, 0.012, 0.1), c); }
      if (hat === 'bucket') { const c = 0xe8e0c8; b.add(CYL, mat(0, 1.65, 0, 0, 0, 0, 0.11, 0.07, 0.11), c); b.add(CYL, mat(0, 1.62, 0, 0, 0, 0, 0.16, 0.012, 0.16), c); }
      if (hat === 'long') b.add(SPH, mat(0, 1.47, -0.07, 0, 0, 0, 0.1, 0.17, 0.05), ha); }));
  }
  const armG = geo(b => { b.add(new THREE.CylinderGeometry(0.036, 0.031, 0.27, 6).translate(0, -0.135, 0), mat(0, 0, 0), 0xffffff); b.add(SPH0, mat(0, -0.265, 0, 0, 0, 0, 0.031, 0.031, 0.031), 0xffffff); b.add(new THREE.CylinderGeometry(0.029, 0.024, 0.24, 6).translate(0, -0.12, 0), mat(0, -0.265, 0, -0.14, 0, 0), 0xffffff); b.add(HANDG, mat(0, -0.525, 0.035, 0, 0, 0, 0.03, 0.042, 0.022), 0xffffff); });/* slim, with an elbow, a small soft hand */
  // where people stand: dense against the barricade, thinning toward the back; clear round the FOH, the gate and the toilets
  const dens = (lx, lz) => { let d = lz < 26 ? 0.95 : Math.max(0.025, 0.95 * Math.exp(-(lz - 26) / 30)); const a = Math.abs(lx); if (lz < 45) d *= a < 12 ? 1 : a < 17 ? 0.86 : 0.72; if (lz < 4.2 && a > 12) d = 0; return d; };/* packed at the barricade, dying down to a scatter at the back of the lot */
  const P = [];
  for (let lz = 3.7; lz < 141; lz += 1.04) for (let lx = -21.6 + ((Math.round(lz * 10) % 2) ? 0.6 : 0); lx < 44; lx += 1.2) {
    const x = lx + (rnd() - 0.5) * 0.55, z = lz + (rnd() - 0.5) * 0.45; if (rnd() > dens(x, z)) continue;
    if (!inPoly(CROWD_IN, x, z) || catDist(x, z) < CAT.off + 0.42 || inAct(x, z)) continue; if (Math.abs(x) < 4.4 && z > 33.6 && z < 42.4) continue; if (x < -17 && ((z > 45 && z < 59) || (z > 93 && z < 107))) continue; if (x > 22.5 && z < 50.5) continue; if (x > 40.5 && z < 58.5) continue;/* the toilets */ if (x > 31.5 && z > 90.5) continue;/* the food trucks */ if (x > 2 && x < 23 && z > 118.5) continue;/* the chill-out space */ if (x > 21.5 && x < 35.5 && z > 133) continue;/* the entrance */ P.push([x, z]); }
  { const cap = Math.round(1450 * Q.people); while (P.length > cap) P.splice(Math.floor(rnd() * P.length), 1); }/* (low: half the crowd, quality.js) */
  // people doing something else: round the picnic tables and in little circles in the chill-out space, in line at the food trucks, watching the soccer
  const extra = (lx, lz, o) => P.push(Object.assign([lx, lz], o));
  for (const [tx, tz] of CHILL) for (const [ox, oz] of [[-1.35, 0.25], [1.35, -0.2], [-0.5, 1.25], [0.55, -1.25], [0.4, 1.3]]) if (rnd() < 0.62) extra(tx + ox, tz + oz, { calm: 1, face: [tx, tz] });
  for (const [gx, gz, n] of [[6.2, 136.4, 4], [18.6, 124.6, 3], [12.4, 137.2, 3]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(); extra(gx + Math.cos(a) * 0.75, gz + Math.sin(a) * 0.75, { calm: 1, face: [gx, gz] }); }
  for (const tz of TRUCK_Z.slice(1)) { const n = 1 + Math.floor(rnd() * 4); for (let i = 0; i < n; i++) extra(38.1 - i * 0.78, tz - 0.6 + (rnd() - 0.5) * 0.3, { calm: 1, face: [41, tz - 0.6] }); }/* (in line at each hatch) */
  for (let i = 0; i < 2; i++) extra(38.1 - i * 0.78, TRUCK_Z[0] - 0.6 + (rnd() - 0.5) * 0.3, { calm: 1, face: [41, TRUCK_Z[0] - 0.6] });
  for (let i = 0; i < 5; i++) { const lz = TABLE_Z[i]; extra(34.2 + (i % 2 ? 0.55 : -0.55), lz + 0.2, { calm: 1, face: [34.2, lz] }); }/* eating at the standing tables */
  for (const [lx, lz, yo] of SOC_SPECT) extra(lx, lz, { soc: 1, yo });
  const counts = new Array(NV).fill(0); for (const p of P) p.v = Math.floor(rnd() * NV), counts[p.v]++;
  crowdBodies = vars.map((g, v) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, counts[v])); m.count = counts[v]; m.frustumCulled = false; scene.add(m); return m; });
  armMesh = new THREE.InstancedMesh(armG, new THREE.MeshLambertMaterial({ vertexColors: true }), P.length * 2); armMesh.frustumCulled = false; scene.add(armMesh);
  const slot = new Array(NV).fill(0); const ta = TERR.anchor; TERR.anchor = 0;
  for (let i = 0; i < P.length; i++) { const [lx, lz] = P[i], [x, z] = W(lx, lz), Q = P[i], y = Q.soc ? Q.yo : heightAt(x, z);
    const tx = Q.face ? Q.face[0] - lx : Q.soc ? SOC_C[0] - lx : 0 - lx, tz = Q.face ? Q.face[1] - lz : Q.soc ? SOC_C[1] - lz : (lz < 30 ? lerp(-4, CAT.zc, clamp((lz - 5) / 12, 0, 1)) : 8) - lz + (Math.abs(lx) < 6 && lz > 5 && lz < 16 ? 1.5 : 0), yawL = Math.atan2(tx, tz) + (rnd() - 0.5) * (Q.face ? 0.2 : 0.5);/* everyone faces the stage, give or take (or their table, their truck, the pitch) */
    const sk = SKINS[Math.floor(rnd() * SKINS.length)];
    const p = { c0: Math.floor(rnd() * 6), lag: (rnd() - 0.5) * 0.08, lx, lz, x, z, y, yaw: RY + yawL, h: 0.9 + rnd() * 0.2, v: P[i].v, k: slot[P[i].v]++, ph: rnd() * TAU, en: 0.55 + rnd() * 0.65, jumper: rnd() < 0.45, phone: rnd() < 0.09, band2: rnd() < 0.35, modeL: 0, modeR: 0, i, calm: !!Q.calm, soc: !!Q.soc };
    _c.set(sk).multiplyScalar(0.85); armMesh.setColorAt(i * 2, _c); armMesh.setColorAt(i * 2 + 1, _c);
    crowd.push(p); addObb(x, z, 0.17, 0.17, 0, y + 1.75, y - 1); }
  TERR.anchor = ta;
  WR = new Float32Array(crowd.length * 6); wbB = new Wristbands(crowd.length * 2, 'fest_bands'); wbPts = psOvl(new PSys(crowd.length * 2 + 160, wbTex(), true, 8)); wbDot = psOvl(new PSys(crowd.length * 2 + 80, dotTex(), true, 9));
  updateCrowd(0, 0, showState(0), true);
}

// ---------------------------------------------------------------- the concert's sound: the album through the stage PA
/* the album plays from the PA as a live stream (everyone hears the same moment of the show — it runs on the wall clock):
   the left/right line arrays (HRTF, aimed at the crowd), the sub stacks on their own heavy path (boosted, compressed,
   punched on every kick, with harmonics an octave up so the thump carries on small speakers), early reflections off the
   real facades round the lot, and a long street reverb that takes over with distance and behind buildings — the direct
   sound dulls through walls while the bounce keeps coming down the side streets */
const FA = { el: null, ok: false, dur: DUR0, lastKick: 0, fluxAvg: 0, prevLow: 0, rmsRef: 0.14, E: 0.6, kick: 0, kick1: 0, phase: 0, cue: -2, occl: 0, refl: [], live: 0, lastB: -1, seekTo: null };
function liveT() { const D = FA.dur || DUR0; return (((Date.now() / 1000 + FA.live) % D) + D) % D; }
function irBuffer(ctx) {/* a street canyon: a dozen early slaps off the facades, then a 3 s tail that darkens as it decays */
  const sr = ctx.sampleRate, len = Math.floor(sr * 3.2), b = ctx.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0;
    for (let i = 0; i < len; i++) { const t = i / sr, n = Math.random() * 2 - 1, k = 0.2 + 0.78 * (1 - Math.exp(-t * 3)); lp += (n - lp) * (1 - k * 0.92); d[i] = lp * Math.exp(-t * 2.3) * 0.5; }
    for (let e = 0; e < 14; e++) { const t = 0.012 + Math.random() * 0.16 + e * 0.008, i = Math.floor(t * sr); if (i < len) d[i] += (Math.random() < 0.5 ? -1 : 1) * (0.9 - e * 0.05) * Math.exp(-t * 6); } }
  return b; }
function initSound() {
  const ctx = AU.ctx; if (!ctx || FA.el) return;
  const a = new Audio(); if (hasMedia(AUDIO_SRC)) a.src = AUDIO_SRC;/* (no album on this copy: the rig runs on its own beat clock) */ a.loop = true; a.preload = 'auto'; FA.el = a;
  a.addEventListener('loadedmetadata', () => { FA.dur = a.duration || DUR0; try { a.currentTime = FA.seekTo ?? liveT(); } catch (e) {} FA.seekTo = null; a.play().then(() => { FA.ok = true; }).catch(() => { FA.retry = true; }); });
  a.addEventListener('error', () => { FA.ok = false; console.warn('[festival] concert audio not found:', AUDIO_SRC); });
  const src = ctx.createMediaElementSource(a);
  const F = (type, f, q = 0.7, g = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = g; return n; };
  const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const chain = (...n) => { for (let i = 0; i + 1 < n.length; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; };
  const pan = (lx, y, lz, o = {}) => { const p = ctx.createPanner(); p.panningModel = o.hrtf ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = o.ref ?? 6; p.rolloffFactor = o.roll ?? 0.9; p.maxDistance = 4000;
    const [x, z] = W(lx, lz); p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z;
    if (o.cone) { const [dx, , dz] = WD(0, 0, 1); p.orientationX.value = dx; p.orientationY.value = -0.12; p.orientationZ.value = dz; p.coneInnerAngle = 110; p.coneOuterAngle = 250; p.coneOuterGain = 0.22; } return p; };
  // the analysis tap: the light show reads the kick and the loudness here, whatever the listener's distance
  const an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0; src.connect(an); const sink = G(0); an.connect(sink); sink.connect(ctx.destination); FA.an = an; FA.fbin = new Uint8Array(an.frequencyBinCount); FA.tbin = new Float32Array(an.fftSize);
  const bus = G(0), lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 2; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.12; bus.connect(lim); lim.connect(AU.outside || AU.master); FA.bus = bus; FA.outAn = ctx.createAnalyser(); FA.outAn.fftSize = 2048; lim.connect(FA.outAn);/* (a meter on the PA's output, for checking levels without sound) */
  // tops: the line arrays, true stereo, aimed at the crowd; one occlusion low-pass for walls in the way
  const tops = chain(src, F('highpass', 70, 0.7), F('peaking', 3200, 0.8, 2)); const occ = F('lowpass', 18000, 0.6); FA.occ = occ; const dir = G(1); FA.dir = dir; tops.connect(occ); occ.connect(dir);
  const sp = ctx.createChannelSplitter(2); dir.connect(sp);
  for (const [ch, sd] of [[0, -1], [1, 1]]) { const p = pan(sd * 11.25, Y0 + 9, 0.9, { hrtf: true, ref: 14, roll: 0.55, cone: true }); const g = G(0.85); sp.connect(g, ch); g.connect(p); p.connect(bus); }/* the album's left channel on the audience's left array */
  // the sub stacks: heavy and thumpy, punched on the kick
  const sub = chain(src, F('lowpass', 115, 0.8), F('lowpass', 115, 0.8), F('lowshelf', 58, 0.7, 9), F('peaking', 46, 1.0, 5));
  const sc = ctx.createDynamicsCompressor(); sc.threshold.value = -30; sc.knee.value = 6; sc.ratio.value = 4.5; sc.attack.value = 0.004; sc.release.value = 0.16; sub.connect(sc);
  const punch = G(1); FA.punch = punch; sc.connect(punch); const subG = G(2.4); punch.connect(subG);
  const sp2 = pan(0, Y0 + 0.8, 1.2, { ref: 16, roll: 0.45 }); subG.connect(sp2); sp2.connect(bus);
  { const ws = ctx.createWaveShaper(); const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 3.2); } ws.curve = cv; chain(punch, G(2.2), ws, F('bandpass', 105, 0.8), G(0.32), sp2); }
  // early reflections: the first facade in each of a ring of directions out from the stage
  for (let k = 0; k < 10; k++) { const an2 = k / 10 * TAU + 0.2; let hit = null; for (let d = 18; d < 160; d += 2) { const lx = Math.sin(an2) * d, lz = -4 + Math.cos(an2) * d, [x, z] = W(lx, lz); if (maskAt(x, z) === M.BLD) { hit = [lx, lz, d]; break; } } if (!hit) continue;
    const dl = ctx.createDelay(1.5); dl.delayTime.value = 0.02 + hit[2] * 1.6 / 343;/* fixed: a delay that followed the listener bent the pitch (the warble behind the stage) */ const p = pan(hit[0], Y0 + 7, hit[1], { ref: 10, roll: 0 }); const g0 = 0.6 * 7 / (hit[2] + 20), gv = G(g0), rl = F('lowpass', 3200, 0.6); chain(tops, dl, rl, F('highpass', 160, 0.6), gv, p); p.connect(bus);
    const [wx, wz] = W(hit[0], hit[1]); FA.refl.push({ dl, gv, rl, g0, x: wx, z: wz, d0: hit[2] }); }
  // street reverb: a send that grows with distance and behind buildings
  const cv = ctx.createConvolver(); cv.buffer = irBuffer(ctx); const rs = G(0); FA.rev = rs; chain(tops, F('highpass', 120, 0.6), F('lowpass', 4800, 0.6), rs, cv); const rsub = G(0); FA.revSub = rsub; chain(sc, rsub, cv); chain(cv, G(0.55), bus);/* (the canyon's tail: dark, and never louder than the sound that feeds it) */
  console.info('[festival] PA online:', FA.refl.length, 'facade reflections');
}
function updateSound(dt) {
  const ctx = AU.ctx; if (!ctx) return; if (!FA.el) initSound(); if (!FA.bus) return;
  if (FA.retry && ctx.state === 'running') { FA.retry = false; FA.el.play().then(() => { FA.ok = true; }).catch(() => { FA.retry = true; }); }
  if (ctx.state !== 'running') return;/* (a held context's clock stands still: every frame's ramps would pile up on its timeline, ~3 ms a frame after a few minutes) */
  const now = ctx.currentTime, cam = AU.dreamEar || camera.position, L = ctx.listener;/* (2026-12-13, the owner: dream sound: her ears stay in bed while she dreams, so the flat's TV and the street sound as they did at bedtime) */
  const fw = _v.set(0, 0, -1).applyQuaternion(camera.quaternion); if (!Number.isFinite(cam.x + cam.y + cam.z + fw.x + fw.y + fw.z)) return;/* (a camera caught mid-cut with no position yet: skip a frame rather than throw out of the whole frame) */
  if (L.positionX) { L.positionX.setTargetAtTime(cam.x, now, 0.03); L.positionY.setTargetAtTime(cam.y, now, 0.03); L.positionZ.setTargetAtTime(cam.z, now, 0.03); L.forwardX.setTargetAtTime(fw.x, now, 0.03); L.forwardY.setTargetAtTime(fw.y, now, 0.03); L.forwardZ.setTargetAtTime(fw.z, now, 0.03); L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
  else { L.setPosition(cam.x, cam.y, cam.z); L.setOrientation(fw.x, fw.y, fw.z, 0, 1, 0); }
  const d = Math.hypot(cam.x - O[0], cam.z - O[1]);
  FA.occT = (FA.occT || 0) - dt; if (FA.occT <= 0) { FA.occT = 0.2; let n = 0; const steps = Math.min(140, Math.ceil(d / 2.5)); const [sx, sz] = W(0, -2); for (let i = 1; i < steps; i++) { const f = i / steps; if (maskAt(lerp(cam.x, sx, f), lerp(cam.z, sz, f)) === M.BLD) n++; } FA.occTarget = clamp(n * 2.5 / 22, 0, 1);
    for (const r of FA.refl) { const dr = Math.hypot(r.x - cam.x, r.z - cam.z);
      let nb = 0; const st = Math.min(60, Math.ceil(dr / 3)); for (let i = 2; i < st - 1; i++) { const f = i / st; if (maskAt(lerp(cam.x, r.x, f), lerp(cam.z, r.z, f)) === M.BLD) nb++; } const vis = clamp(1 - nb * 3 / 18, 0, 1);/* a facade the listener can't see only bleeds through, dull */
      r.gv.gain.setTargetAtTime(1.25 * 0.6 * 7 / (r.d0 + dr + 4) * lerp(0.15, 1, vis), now, 0.3);/* (the echo's level follows its whole path, stage → wall → listener: never louder than the direct sound) */ r.rl.frequency.setTargetAtTime(lerp(700, 3200, vis), now, 0.3); } }
  FA.occl += ((FA.occTarget || 0) - FA.occl) * Math.min(1, dt * 2.5); const oc = FA.occl;
  /* by street: inside the fence it's the real thing; a street away the direct sound thins and the street's reverb takes over, two streets
     further it's mostly echo, past three it's a faint pulse between the buildings */
  const out = lotDist(cam.x, cam.z), fo = clamp(out / 200, 0, 1);
  const air = Math.min(lerp(18000, 9000, clamp(d / 140, 0, 1)), lerp(18000, 2600, fo));/* the air takes the top end off over distance */
  FA.occ.frequency.setTargetAtTime(Math.min(air, lerp(18000, 600, Math.pow(oc, 0.7)), lerp(18000, 620, Math.pow(S.homeHum || 0, 0.5))/* (the walk home: a warm hum, walkhome.js) */), now, 0.08); FA.dir.gain.setTargetAtTime(lerp(1, 0.3, oc) * lerp(1, 0.35, Math.pow(fo, 0.7)), now, 0.08);
  FA.rev.gain.setTargetAtTime(clamp(0.05 + d / 600 + fo * 0.75 + oc * 0.22, 0, 0.75), now, 0.2); FA.revSub.gain.setTargetAtTime(clamp(0.04 + fo * 0.4, 0, 0.35), now, 0.2);
  FA.bus.gain.setTargetAtTime(1.1 * Math.exp(-out / 75) * clamp((320 - out) / 60, 0, 1) * (1 - 0.55 * (S.homeHum || 0)), now, 0.25);/* ×0.65 a street off, ×0.3 two, ×0.13 three, gone ~320 m past the fence */
}
function analyse(dt) {/* the kick (low-band flux over an adaptive threshold) and the loudness (RMS against a slow reference) */
  FA.kick *= Math.exp(-dt * 7); FA.kick1 *= Math.exp(-dt * 5);
  if (!FA.an || !FA.ok || FA.el.paused) return false;
  FA.an.getByteFrequencyData(FA.fbin); FA.an.getFloatTimeDomainData(FA.tbin);
  let low = 0; for (let i = 1; i <= 3; i++) low += FA.fbin[i]; low /= 3 * 255;
  const flux = Math.max(0, low - FA.prevLow); FA.prevLow = low; FA.fluxAvg += (flux - FA.fluxAvg) * Math.min(1, dt * 1.5);
  let rms = 0; for (let i = 0; i < FA.tbin.length; i++) rms += FA.tbin[i] * FA.tbin[i]; rms = Math.sqrt(rms / FA.tbin.length);
  FA.rmsRef += (rms - FA.rmsRef) * Math.min(1, dt / 25); const e = clamp(rms / (FA.rmsRef * 1.45 + 1e-4), 0, 1); FA.E += (e - FA.E) * Math.min(1, dt * (e > FA.E ? 3 : 0.6));
  const tnow = performance.now() / 1000; if (flux > FA.fluxAvg * 2.2 + 0.03 && low > 0.33 && tnow - FA.lastKick > 0.17) { FA.lastKick = tnow; FA.kick = 1;
    const fr = FA.phase - Math.round(FA.phase); if (Math.abs(fr) < 0.3) FA.phase -= fr * 0.35;/* the beat clock locks onto the drummer */ if (((Math.round(FA.phase) % 4) + 4) % 4 === 0) FA.kick1 = 1;
    if (FA.punch) { const n = AU.ctx.currentTime; FA.punch.gain.cancelScheduledValues(n); FA.punch.gain.setValueAtTime(1.75, n); FA.punch.gain.setTargetAtTime(1, n + 0.02, 0.07); }
    return true; }
  return false;
}
function boom(x, y, z, k = 1) {/* a firework's report, out where it bursts */
  const ctx = AU.ctx; if (!ctx || !FA.bus || !AU.noise) return; const n = ctx.currentTime;
  const s = ctx.createBufferSource(), rb = recBuf(k < 1 ? 'confetti' : 'fwreport');/* (real ones when this copy has them: a town's fireworks, Christmas crackers for the cannons; audio/free/sfx, CC0) */
  if (rb) { s.buffer = rb; s.playbackRate.value = 0.94 + Math.random() * 0.12; const g = ctx.createGain(); g.gain.value = (k < 1 ? 0.9 : 0.75) * k; const p = ctx.createPanner(); p.distanceModel = 'inverse'; p.refDistance = 20; p.rolloffFactor = 0.6; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; s.connect(g); g.connect(p); p.connect(FA.bus); if (FA.rev) g.connect(FA.rev); s.start(n); return; }
  s.buffer = AU.noise; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = ctx.createGain(); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(1.4 * k, n + 0.01); g.gain.exponentialRampToValueAtTime(0.001, n + 1.6);
  const p = ctx.createPanner(); p.distanceModel = 'inverse'; p.refDistance = 20; p.rolloffFactor = 0.6; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; s.connect(f); f.connect(g); g.connect(p); p.connect(FA.bus); if (FA.rev) g.connect(FA.rev); s.start(n, Math.random() * 2, 1.8);
}

// ---------------------------------------------------------------- the show state at this moment of the concert
const DESC = { 1: 'rainbow neon · 190 bpm · lasers', 2: 'blue rock · 72 bpm · confetti', 3: 'red rock · 115 bpm · lasers', 4: 'yellow indie rock · 94 bpm', 5: 'white / purple / blue / red · 138 bpm · strobe', 6: 'red & pink R&B · 85 bpm', 7: 'piano ballad · gobos', 8: 'blue & purple anthem · 136 bpm', 9: 'FUN light show · 138 bpm · lasers', 10: 'pop anthem · 140 bpm', 11: 'acoustic · 3 spots', 12: 'art rock · red & green lasers', 13: 'the rise · 141 bpm', 14: 'FUN finale · 118 bpm · lasers · fireworks' };
function cueLabel(t) { const c = CUES[cueAt(t)]; if (!c) return 'blackout'; if (c.k === 'black') return 'blackout'; if (c.k === 'house') return 'house lights'; if (c.k === 'wbonly') return 'wristbands only · rainbow';
  return `song ${c.n}${c.rig === 'stage' ? ' (intro, soft)' : c.fireworks ? ' (finale · fireworks)' : ''} — ${DESC[c.n] || ''}`; }
function cueAt(t) { for (let i = 0; i < CUES.length; i++) if (t >= CUES[i].t0 && t < CUES[i].t1) return i; return -1; }
const pulse = (bp, k = 5) => Math.exp(-bp * k);
const BLACK = { k: 'black', t0: 0, t1: 1 }, PWHITE = [C.white];
for (const c of CUES) c.lp = c.lasPal || (c.rainbow ? c.pal : [c.pal ? c.pal[0] : C.green, C.white]);/* (each cue's laser colours, made once) */
/* one object, refilled every frame (nothing made per frame); drop: the big moments (an energy surge, every 16th bar of a loud stretch) get
   four beats of white strobe through the whole rig */
const S0 = { tc: 0, ci: -1, cue: BLACK, bpm: 100, beat: 0, bp: 0, bar: 0, tin: 0, prog: 0, E: 0, kick: 0, kick1: 0, pal: PWHITE, master: 0, rig: 'black', lasPal: PWHITE, song: false, drop: 0, flash: 0, strobe: 0, look: null };
function showState(dt) {
  const tc = FA.ok && FA.el && !FA.el.paused ? FA.el.currentTime : liveT();
  const ci = cueAt(tc), cue = ci >= 0 ? CUES[ci] : BLACK;
  if (ci !== FA.cue) { FA.cue = ci; FA.phase = (tc - cue.t0) * (cue.bpm || 100) / 60; FA.dropT = 0; }
  const bpm = cue.bpm || 100; FA.phase += dt * bpm / 60;
  if (!FA.ok) {/* no audio (sound not started yet): a clock kick on every beat */ const b = Math.floor(FA.phase); if (b !== FA.lastB) { FA.lastB = b; if (cue.k === 'song') { FA.kick = 1; if (b % 4 === 0) FA.kick1 = 1; } } FA.E += ((0.65 + 0.25 * Math.sin(tc * 0.05)) - FA.E) * Math.min(1, dt); }
  const beat = Math.floor(FA.phase), bp = FA.phase - beat, bar = Math.floor(beat / 4), tin = tc - cue.t0, prog = clamp(tin / Math.max(1, cue.t1 - cue.t0), 0, 1);
  let master = cue.k === 'song' ? 1 : 0; if (cue.rise) master = lerp(0.1, 1, Math.pow(prog, 1.3));
  if (cue.k === 'song') master *= clamp(tin / 1.2, 0, 1) * clamp((cue.t1 - tc) / 0.6, 0, 1);
  const song = cue.k === 'song', rig = song ? cue.rig : cue.k;
  FA.Es = FA.Es === undefined ? FA.E : FA.Es + (FA.E - FA.Es) * Math.min(1, dt / 5);
  FA.dropT = Math.max(0, (FA.dropT || 0) - dt); FA.dropCool = (FA.dropCool || 0) - dt;
  if (song && !cue.soft && (rig === 'full' || rig === 'dim') && FA.dropCool <= 0 && tin > 8 && ((FA.E > 0.8 && FA.E - FA.Es > 0.2) || (FA.E > 0.84 && bar !== FA.dBar && bar % 16 === 0))) { FA.dropT = 4 * 60 / bpm; FA.dropCool = 12; }
  FA.dBar = bar;
  const S = S0; S.tc = tc; S.ci = ci; S.cue = cue; S.bpm = bpm; S.beat = beat; S.bp = bp; S.bar = bar; S.tin = tin; S.prog = prog; S.E = FA.E; S.kick = FA.kick; S.kick1 = FA.kick1;
  S.pal = cue.pal || PWHITE; S.master = master; S.rig = rig; S.lasPal = cue.lp || PWHITE; S.song = song; S.drop = song ? FA.dropT * bpm / 240 : 0; S.look = SONG[cue.n] || null;
  const sf = Math.floor(tc * 14) % 2;/* (14 Hz: hard white, then black) */
  S.flash = song && (S.drop > 0 || (FA.fwFlash || 0) > 0.4) ? sf : 0;/* the whole rig, the screens, the wristbands: only for the big hits */
  S.strobe = S.flash || (song && cue.strobe && FA.E > 0.78 && bar % 4 >= 2 ? sf : 0);/* the strobe units alone (the cue sheet's strobe song) */
  return S;
}
/* where a beam meets the underside of the pitched roof (local coordinates; Infinity when it doesn't): beams and lasers stop there */
function roofHit(px, py, pz, dx, dy, dz) { let best = Infinity; const k = (ROOF.ridge - ROOF.eave) / ROOF.half;
  for (let q = 0; q < 2; q++) { const sd = q ? -1 : 1, den = dy + k * sd * dx; if (Math.abs(den) < 1e-6) continue; const t = (ROOF.ridge - py - k * sd * px) / den; if (t <= 0.05 || t >= best) continue; const x = px + dx * t, z = pz + dz * t; if (sd * x < -1e-3 || Math.abs(x) > ROOF.half || z < ROOF.z0 || z > ROOF.z1) continue; best = t; }
  return best; }
/* the rig's looks: symmetric (left mirrors right), timed to the song's bars and kicks, and never aimed into the audience's eyes —
   upstage fixtures fan out over the crowd, the trusses light the band, the floor and sweep washes across the crowd's heads, the towers
   reach up over the roof, the tower tops and the aerials behind the stage into the sky */
const LOOKS = { floor: { hi: ['fanPulse', 'mirrorSweep', 'crossX', 'waveTilt', 'stabV'], lo: ['fanV', 'mirrorSweep', 'roofFan', 'waveTilt'] },
  front: { hi: ['audSweep', 'floorCross', 'lipSweep', 'audSweep', 'downChase'], lo: ['stageWash', 'audSweep', 'floorCross'] }, mid: { hi: ['backlight', 'downChase', 'stageWash'], lo: ['stageWash', 'backlight'] },
  aer: { hi: ['aerSweep', 'aerCross', 'aerWave', 'aerBally', 'aerFan'], lo: ['aerFan', 'aerWave', 'aerSweep'] } };
function pickLook(S, grp) { const L = LOOKS[grp] || LOOKS.floor, set = S.E > 0.72 ? L.hi : L.lo, blk = Math.floor(S.bar / 8) + S.ci * 3 + (grp === 'front' ? 1 : grp === 'mid' ? 2 : grp === 'aer' ? 3 : 0); return set[((blk % set.length) + set.length) % set.length]; }
const SPOT_T = { gtr: [-4.8, -2.75], voc: [0, -1.4], keys: [0.3, -3.75], bass: [5.2, -2.65] };
const AIM = [0, 0, 0, 0, null], QUIET = new Set(['stage', 'piano', 'spots3']);
function aim(f, S, t) {/* this fixture's look right now: [tx, tz] tilts from vertical, a dimmer, a colour slot, or a spot target (into AIM) */
  const rig = S.rig, n = f.n, k = n > 1 ? f.i / (n - 1) * 2 - 1 : 0, sg = k < 0 ? -1 : 1, ak = Math.abs(k), B = S.beat;
  let mode = 'off';
  if (rig === 'full' || rig === 'dim') mode = f.grp === 'wash' ? 'wash' : f.grp === 'wing' ? (S.E > 0.6 ? (Math.floor(S.bar / 8) % 2 ? 'upSweep' : 'upOut') : 'off') : f.grp === 'sky' ? (S.E > 0.62 ? 'skySweep' : 'skyFan') : f.grp === 'aer' ? (rig === 'dim' ? 'aerPillar' : S.E > 0.5 ? pickLook(S, 'aer') : 'aerPillar') : pickLook(S, f.grp);
  else if (rig === 'stage') mode = f.grp === 'mid' ? 'stageWash' : f.grp === 'wash' ? 'washLow' : f.grp === 'aer' ? 'aerPillar' : 'off';
  else if (rig === 'piano') mode = f.grp === 'front' && f.i === 3 ? 'spot:keys' : f.grp === 'floor' ? 'pillar' : f.grp === 'wash' ? 'washLow' : f.grp === 'aer' && f.i % 2 ? 'aerPillar' : 'off';
  else if (rig === 'spots3') mode = f.grp === 'front' ? (f.i === 1 ? 'spot:gtr' : f.i === 3 ? 'spot:voc' : f.i === 4 ? 'spot:bass' : 'off') : 'off';
  else if (rig === 'lasers') mode = f.grp === 'wash' ? 'washLow' : f.grp === 'aer' ? 'aerPillar' : 'off';
  if (rig === 'dim' && f.grp === 'sky') mode = 'skyFan';
  let tx = 0, tz = 0, d = 1, c = 0, tgt = null;
  const w4 = TAU / (60 / S.bpm * 16), w2 = w4 * 2, open = 0.5 + 0.5 * S.kick;// one cycle every 4 bars / 2 bars; 'open' breathes with the kick
  switch (mode) {
    case 'off': d = 0; break;
    case 'washLow': d = 0.22; tx = k * 0.1; tz = 0.6; break;
    case 'wash': d = 0.45 + 0.55 * S.E; c = 1; tx = k * 0.1; tz = 0.6; break;
    case 'pillar': tx = k * 0.05; tz = 0.04; d = 0.13; break;
    case 'roofFan': tx = k * 0.6; tz = 0.12; d = 0.7; break;
    case 'fanV': tx = k * 0.62; tz = 0.25; d = 0.85; break;
    case 'fanPulse': tx = k * (0.3 + 0.38 * open); tz = 0.3; d = 0.6 + 0.4 * S.kick; break;
    case 'mirrorSweep': tx = k * 0.3 + sg * 0.32 * Math.sin(t * w4); tz = 0.28 + 0.1 * Math.sin(t * w2); d = 0.9; break;
    case 'crossX': tx = -k * 0.55 * (0.8 + 0.2 * Math.sin(t * w4)); tz = 0.3; d = 0.9; break;
    case 'waveTilt': tx = k * 0.5; tz = 0.22 + 0.3 * (0.5 + 0.5 * Math.sin(t * w2 - ak * 2.4)); d = 0.85; break;
    case 'stabV': { const wide = B % 2 === 0; tx = k * (wide ? 0.7 : 0.18); tz = wide ? 0.3 : 0.45; d = 0.45 + 0.55 * S.kick; c = (B >> 1) % 2; break; }
    case 'stageWash': tx = k * 0.2; tz = -0.25; d = rig === 'stage' ? 0.22 : 0.6; c = rig === 'stage' ? 0 : 1; break;
    case 'floorCross': tx = -k * 0.32; tz = 0.28; d = 0.7; c = 1; break;
    case 'lipSweep': tx = sg * (0.15 + 0.25 * (0.5 + 0.5 * Math.sin(t * w4))); tz = 0.18; d = 0.75; break;
    case 'audSweep': tx = k * 0.45 + 0.35 * Math.sin(t * w4); tz = 0.62 + 0.3 * (0.5 + 0.5 * Math.sin(t * w2 + ak * 1.7)); d = 0.75 + 0.25 * S.kick; c = f.i % 2; break;/* washing over the crowd's heads, never into their eyes */
    case 'downChase': tx = 0; tz = 0.05; d = ((B + (f.i < n / 2 ? f.i : n - 1 - f.i)) % 3 === 0) ? 1 : 0.12; break;
    case 'backlight': tx = k * 0.25 + sg * 0.12 * Math.sin(t * w4); tz = 0.38; d = 0.75; c = 2; break;
    case 'upOut': { const sd2 = f.lx < 0 ? 1 : -1; tx = sd2 * (0.25 + 0.08 * (f.i % 2)); tz = 0.95 + 0.12 * Math.sin(t * w4); d = 0.8; c = 1; break; }
    case 'upSweep': { const sd2 = f.lx < 0 ? 1 : -1; tx = sd2 * (0.25 + 0.25 * Math.sin(t * w4)); tz = 0.75; d = 0.85; c = 1; break; }
    case 'skyFan': { const sd2 = f.lx < 0 ? 1 : -1; tx = sd2 * (0.1 + 0.14 * (f.i % 2 ? 1 : 0)); tz = 0.2; d = 0.8; c = f.i % 2; break; }
    case 'skySweep': { const sd2 = f.lx < 0 ? 1 : -1; tx = sd2 * (0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * w4 + (f.i % 2) * 0.8))); tz = 0.22 + 0.12 * Math.sin(t * w2); d = 0.9 + 0.2 * S.kick; c = f.i % 2; break; }
    /* the aerials lean back, away from the roof: a fan, a sweep, scissors, a wave, a ballyhoo, still pillars for the quiet songs */
    case 'aerFan': tx = k * (0.42 + 0.12 * open); tz = -0.12; d = 0.85; c = f.i % 2; break;
    case 'aerSweep': tx = k * 0.25 + 0.42 * Math.sin(t * w4); tz = -0.1 - 0.08 * Math.sin(t * w2); d = 0.9; c = f.i % 2; break;
    case 'aerCross': tx = (f.i % 2 ? 1 : -1) * (0.15 + 0.45 * (0.5 + 0.5 * Math.sin(t * w4))); tz = -0.08; d = 0.9; c = f.i % 2; break;
    case 'aerWave': tx = k * 0.38; tz = -0.06 - 0.4 * (0.5 + 0.5 * Math.sin(t * w2 - ak * 3.0)); d = 0.85; c = (f.i >> 1) % 2; break;
    case 'aerBally': tx = (h21(f.i, S.bar) - 0.5) * 1.1 + 0.08 * Math.sin(t * 3 + f.i); tz = -0.05 - 0.3 * h21(f.i + 9, S.bar); d = 0.6 + 0.4 * S.kick; c = f.i; break;
    case 'aerPillar': tx = k * 0.04; tz = -0.03; d = rig === 'dim' ? 0.5 : 0.32; c = 0; break;
    default: if (mode.startsWith('spot:')) { tgt = SPOT_T[mode.slice(5)]; d = 0.9; }
  }
  if (f.grp === 'floor' && mode !== 'pillar' && mode !== 'roofFan' && mode !== 'off') tz = 0.88 + tz * 0.45;/* out under the front edge of the roof, over the crowd */
  if (rig === 'full' || rig === 'dim') { d *= (0.55 + 0.45 * S.E) * (0.82 + 0.35 * S.kick); if (rig === 'dim' && f.grp !== 'aer') d *= 0.32; if (S.cue.kick1) d *= 0.25 + 0.95 * S.kick1;/* the rig hits with the kick on the one */ }
  if (S.flash || (S.drop > 0 && !S.flash)) d = S.flash ? 1.15 : d * 0.12;/* the drop: the whole rig strobes white */
  const sym = n > 1 ? Math.round(Math.abs(f.i - (n - 1) / 2)) : 0;/* colours mirror about the centre */
  if (S.cue.rainbow) c = (S.bar >> 1) + (sym % 2) * 3 + (f.grp === 'front' ? 1 : f.grp === 'mid' ? 2 : f.grp === 'aer' ? 4 : 0);/* two colours at a time, never the whole rainbow at once: saturated, not grey */
  else c += Math.floor(S.bar / 4) + (f.grp === 'mid' ? 1 : 0);
  AIM[0] = tx; AIM[1] = tz; AIM[2] = d * S.master; AIM[3] = c; AIM[4] = tgt; return AIM;
}
function laserDirs(lz, j, M2, mode, t, out, open = 0) {/* one laser beam's direction for the look, in stage-local (x, y, z) */
  const k = j / (M2 - 1) * 2 - 1; let x = 0, y = 0, z = 1;
  if (lz.mand) { const a = j / M2 * TAU + t * 0.45, c = 0.07 + 0.2 * open + 0.03 * Math.sin(t * 0.9 + j * 1.7); x = Math.cos(a) * Math.sin(c); y = Math.sin(a) * Math.sin(c) * 0.8 + 0.03; z = Math.cos(c); }/* a starburst out of the butterfly, opening on the beat */
  else if (lz.sky || mode === 'skyFan') { const a = k * 0.55 + 0.18 * Math.sin(t * 0.7 + lz.lx * 0.03), el = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(t * 0.9 + j * 0.35)); x = Math.sin(a) * Math.cos(el); y = Math.sin(el); z = Math.cos(a) * Math.cos(el); }/* fans up into the night: seen across town */
  else if (mode === 'fanSweep') { const a = k * 0.42 + 0.25 * Math.sin(t * 0.9 + lz.lx * 0.05) - lz.lx * 0.014; const el = -0.1 + 0.05 * Math.sin(t * 1.7); x = Math.sin(a) * Math.cos(el); y = Math.sin(el); z = Math.cos(a) * Math.cos(el); }
  else if (mode === 'tunnel') { const a = j / M2 * TAU + t * 1.6, c = 0.16 + 0.05 * Math.sin(t * 0.7); x = Math.cos(a) * Math.sin(c) - lz.lx * 0.012; y = Math.sin(a) * Math.sin(c) + 0.08; z = Math.cos(c); }
  else if (mode === 'vertical') { const el = 0.12 + (j / (M2 - 1)) * 1.25, a = 0.25 * Math.sin(t * 0.5) - lz.lx * 0.015; x = Math.sin(a) * Math.cos(el); y = Math.sin(el); z = Math.cos(a) * Math.cos(el); }
  else if (mode === 'sheet') { const a = k * 0.55 - lz.lx * 0.012, el = 0.025 + 0.02 * Math.sin(t * 1.3); x = Math.sin(a) * Math.cos(el); y = Math.sin(el); z = Math.cos(a) * Math.cos(el); }/* a flat ceiling of light over the crowd */
  else if (mode === 'cross') { const a = (j % 2 ? 1 : -1) * (0.15 + 0.5 * Math.abs(k)) * Math.sin(t * 1.4) - lz.lx * 0.012, el = 0.04 + 0.22 * Math.abs(k); x = Math.sin(a) * Math.cos(el); y = Math.sin(el); z = Math.cos(a) * Math.cos(el); }
  else { const a = k * 0.7 * Math.sin(t * 2.2 + (j % 2) * PI) - lz.lx * 0.01, el = (j % 2 ? 0.25 : -0.06) + 0.1 * Math.sin(t * 3 + j); x = Math.sin(a) * Math.cos(el); y = Math.sin(el); z = Math.cos(a) * Math.cos(el); }
  out[0] = x; out[1] = y; out[2] = z; return out;
}
const _ld = [0, 0, 0], _tg = new V3(), _w2 = [0, 0], P3 = [C.white, C.white, C.white], LMODES = ['fanSweep', 'tunnel', 'sheet', 'scan', 'vertical', 'cross'];
const Wt = (lx, lz) => { _w2[0] = O[0] + lx * XA[0] + lz * FZ[0]; _w2[1] = O[1] + lx * XA[1] + lz * FZ[1]; return _w2; };/* W without a new array */
function updateRig(S, t, near) {
  const P = S.pal, e = S.E, song = S.song, flash = S.flash, cx = camera.position.x, cz = camera.position.z;
  const full = song && (S.rig === 'full' || S.rig === 'dim');
  beams.material.uniforms.uT.value = t;
  const farK = clamp(Math.hypot(cx - O[0], cz - O[1]) / 140, 1, 2.5);/* a few streets off a shaft would be thinner than a pixel: the far ones widen (past ~340 m the show isn't drawn at all) */
  beams.visible = lasers.visible = BK > 0.002;
  for (let i = 0; i < FX.length; i++) { const f = FX[i]; aim(f, S, t); const a = AIM[0], b = AIM[1], d = AIM[2], ci = AIM[3], tgt = AIM[4]; const C2 = flash ? C.white : P[((ci % P.length) + P.length) % P.length];
    let dx, dy, dz;
    if (tgt) { Wt(tgt[0], tgt[1]); _tg.set(_w2[0] - f.p[0], DECK - f.p[1], _w2[1] - f.p[2]); const l0 = _tg.length(); _v.copy(_tg).divideScalar(l0); }
    else { if (f.up === 2) { dx = a; dy = 0.35; dz = 1; }
      else { dx = Math.tan(clamp(a, -1.35, 1.35)); dy = f.up; dz = Math.tan(clamp(b, -1.35, 1.45)); }
      const wx = dx * XA[0] + dz * FZ[0], wz = dx * XA[1] + dz * FZ[1], l = Math.hypot(wx, dy, wz); _v.set(wx / l, dy / l, wz / l); }
    let len = tgt ? 30 : f.len; if (_v.y < -0.02) { const lzl = (_v.x * FZ[0] + _v.z * FZ[1]) / Math.max(1e-6, -_v.y), lxl = (_v.x * XA[0] + _v.z * XA[1]) / Math.max(1e-6, -_v.y); let tg = (f.p[1] - Y0) / -_v.y; const hz = f.lz + lzl * (f.p[1] - Y0), hx = f.lx + lxl * (f.p[1] - Y0); if (hz < 0.2 && Math.abs(hx) < 9.6) tg = (f.p[1] - DECK) / -_v.y;/* on the band: stop at the deck */ else if (hz > 2.5) tg = (f.p[1] - Y0 - 1.6) / -_v.y;/* over the crowd: the beam ends on their heads */ len = Math.min(len, tg); }
    let roofSpot = false; { const rl = roofHit(f.lx, f.p[1], f.lz, _v.x * XA[0] + _v.z * XA[1], _v.y, _v.x * FZ[0] + _v.z * FZ[1]); if (rl < len) { len = rl; roofSpot = true; } }
    _q.setFromUnitVectors(_up, _v);
    const big = f.grp === 'aer' || f.grp === 'sky', I = d * (f.grp === 'wash' ? 0.6 : big ? 0.85 : 1) * VK, IB = I * (VK > 0.001 ? BK / VK : 0), wf = tgt ? 0.06 : f.w * (big ? farK : 1 + (farK - 1) * 0.4);
    _m.compose(_p.set(f.p[0], f.p[1], f.p[2]), _q, _s.set(len * wf, len, len * wf)); beams.setMatrixAt(i, _m); beams.setColorAt(i, _c.setRGB(C2[0] * IB, C2[1] * IB, C2[2] * IB));
    _m.compose(_p, _q, _s.set(1, 1, 1)); heads.setMatrixAt(i, _m);
    if (I > 0.02) { glows.push(f.p[0] + _v.x * 0.36, f.p[1] + _v.y * 0.36, f.p[2] + _v.z * 0.36, f.grp === 'wash' ? 1.3 : f.grp === 'aer' ? 1.6 : 0.9, C2[0], C2[1], C2[2], Math.min(1, I * 1.2));
      if (roofSpot) glows.push(f.p[0] + _v.x * len, f.p[1] + _v.y * len - 0.06, f.p[2] + _v.z * len, Math.max(0.5, len * wf * 2.4), C2[0], C2[1], C2[2], IB * 0.7);/* the beam's spot on the roof */
      else if (_v.y < -0.02 && len < (tgt ? 30 : f.len) - 0.5 && f.grp !== 'wash') glows.push(f.p[0] + _v.x * len, f.p[1] + _v.y * len + 0.05, f.p[2] + _v.z * len, len * wf * 2.6, C2[0], C2[1], C2[2], IB * (tgt ? 0.9 : 0.6));
      if (near && IB > 0.2 && f.grp !== 'wash') {/* the haze the beam lights: two soft clouds along its shaft */ const s0 = big ? 0.12 : 0.32, s1 = big ? 0.3 : 0.62;
        for (let q = 0; q < 2; q++) { const L2 = Math.min(len, big ? 80 : len) * (q ? s1 : s0), hx = f.p[0] + _v.x * L2, hz2 = f.p[2] + _v.z * L2; if (Math.abs(hx - cx) + Math.abs(hz2 - cz) < 6) continue; hazeP.push(hx, f.p[1] + _v.y * L2, hz2, Math.max(2.2, L2 * wf * 3.2 + 1.5), C2[0], C2[1], C2[2], (q ? 0.04 : 0.06) * IB); } } } }
  beams.instanceMatrix.needsUpdate = true; beams.instanceColor.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
  // lasers: the stage projectors cut fans, tunnels, sheets over the crowd; the two on the tower headers throw fans into the sky
  const lon = song && S.cue.las, lmode = LMODES[((Math.floor(S.bar / (S.rig === 'lasers' ? 4 : 8)) + S.ci) % LMODES.length + LMODES.length) % LMODES.length];
  const pa = lasers.geometry.attributes.position.array, ca = lasers.geometry.attributes.color.array; let li = 0;
  const mon = song && (S.cue.las || full), mopen = pulse(S.bp, 4), mI = mon ? S.master * (S.cue.las ? 0.3 + 0.7 * mopen : mopen * (S.E > 0.6 ? 0.9 : 0.45)) * (1 - 0.6 * (FA.pyro || 0)) : 0;/* the mandala fires on every beat of the big songs */
  for (const L of LZ) for (let j = 0; j < NL; j++) { let I = 0; const lc = L.mand && !S.cue.las ? P[(j + (S.bar >> 1)) % P.length] : S.lasPal[((j + (S.rig === 'lasers' ? S.beat : S.bar)) % S.lasPal.length + S.lasPal.length) % S.lasPal.length];
    if (L.mand) { I = mI; if (I > 0) laserDirs(L, j, NL, lmode, t, _ld, mopen); else { _ld[0] = 0; _ld[1] = 1; _ld[2] = 0; } }
    else if (lon) { I = S.master * (0.6 + 0.4 * S.kick) * (S.rig === 'lasers' ? 1.15 : 1) * (L.sky ? (S.E > 0.55 ? 1 : 0.4) * (1 - 0.9 * (FA.pyro || 0)) : 1 - 0.6 * (FA.pyro || 0)); laserDirs(L, j, NL, lmode, t, _ld); } else { _ld[0] = 0; _ld[1] = 1; _ld[2] = 0; }
    I *= BK;
    const wx = _ld[0] * XA[0] + _ld[2] * FZ[0], wz = _ld[0] * XA[1] + _ld[2] * FZ[1], l = Math.hypot(wx, _ld[1], wz) || 1; _v.set(wx / l, _ld[1] / l, wz / l);
    let len = _v.y > 0.35 ? 150 : 60;/* (sky lasers reach 150 m up, not across the whole sky) */ if (_v.y < -0.01) len = Math.min(len, (L.p[1] - (Y0 + 3.2)) / -_v.y);/* never down into the crowd: each beam stops 3 m over their heads */
    len = Math.min(len, roofHit(L.lx, L.p[1], L.lz, _v.x * XA[0] + _v.z * XA[1], _v.y, _v.x * FZ[0] + _v.z * FZ[1]));/* nor through the roof */
    const o = li * 6; pa[o] = L.p[0]; pa[o + 1] = L.p[1]; pa[o + 2] = L.p[2]; pa[o + 3] = L.p[0] + _v.x * len; pa[o + 4] = L.p[1] + _v.y * len; pa[o + 5] = L.p[2] + _v.z * len;
    const k0 = I * 2.2, k1 = I * (len > 100 ? 0.3 : 0.16); ca[o] = lc[0] * k0; ca[o + 1] = lc[1] * k0; ca[o + 2] = lc[2] * k0; ca[o + 3] = lc[0] * k1; ca[o + 4] = lc[1] * k1; ca[o + 5] = lc[2] * k1; li++;
    if (I > 0.05 && j === 0) glows.push(L.p[0], L.p[1], L.p[2], L.mand ? 1.6 : 0.9, lc[0], lc[1], lc[2], Math.min(1, I)); }
  lasers.geometry.attributes.position.needsUpdate = true; lasers.geometry.attributes.color.needsUpdate = true;
  // strobes, blinders, house floods
  const blind = full && ((S.E > 0.85 && S.bar % 4 === 0) || S.drop > 0) ? Math.max(S.bar % 4 === 0 ? pulse(S.bp + (S.beat % 4), 1.6) : 0, Math.min(1, S.drop)) * S.master : 0;
  if (S.strobe) { for (let i = 0; i < 4; i++) { Wt(-6 + i * 4, 0.9); glows.push(_w2[0], Y0 + RH0 - 0.65, _w2[1], 3.6, 1, 1, 1, VK); } for (let q = 0; q < 2; q++) { Wt(q ? 15.9 : -15.9, 1.6); glows.push(_w2[0], Y0 + 13.4, _w2[1], 4.5, 1, 1, 1, VK); } }
  if (blind > 0.03) for (let q = 0; q < 4; q++) { const sd = q & 1 ? 1 : -1, dl = q & 2 ? 0.18 : -0.18; Wt(sd * 12.9 - sd * 0.1 + dl, 1.95); glows.push(_w2[0], Y0 + 2.78, _w2[1], 2.2, 1, 0.75, 0.4, blind * VK); }
  const house = S.rig === 'house';
  if (house) for (let q = 0; q < 2; q++) { Wt(q ? 15.9 : -15.9, 1.9); glows.push(_w2[0], Y0 + 12.8, _w2[1], 5, 1, 0.95, 0.85, 0.9 * VK); }
  // the screens: each song's video, its palette, cut on the bars; dark between songs
  const LK = S.look; drawWord(song && LK ? LK.word : ' ');
  const U = scrMatI.uniforms; U.uT.value = t; U.uPh.value = FA.phase;
  if (LK) { const blk = Math.floor(S.bar / 8); U.uMode.value = LK.w[((blk % LK.w.length) + LK.w.length) % LK.w.length]; U.uMode2.value = LK.t[(((blk + 1) % LK.t.length) + LK.t.length) % LK.t.length]; }
  else { U.uMode.value = 10; U.uMode2.value = 10; }
  P3[0] = P[0]; P3[1] = P[1 % P.length]; P3[2] = P[2 % P.length];
  if (S.cue.rainbow) { const o2 = Math.floor(S.bar / 2); for (let q = 0; q < 3; q++) P3[q] = P[(o2 + q * 2) % P.length]; }
  U.uC1.value.setRGB(P3[0][0], P3[0][1], P3[0][2]); U.uC2.value.setRGB(P3[1][0], P3[1][1], P3[1][2]); U.uC3.value.setRGB(P3[2][0], P3[2][1], P3[2][2]); U.uBeat.value = S.kick * e; U.uFlash.value = flash ? 0.45 : S.strobe ? 0.2 : blind * 0.25;
  const soft = song && (S.cue.soft || QUIET.has(S.rig));
  U.uLevel.value = !song ? (house ? 0.12 : 0) : (full ? (0.62 + 0.4 * e) * (S.rig === 'dim' ? 0.55 : 1) : S.rig === 'lasers' ? 0.5 : 0.36) * S.master * (S.drop > 0 && !flash ? 0.15 : 1);
  U.uArtK.value = flash ? 1.2 : !song ? (house ? 0.45 : 0.18) : (full ? 0.85 + 0.3 * e : S.rig === 'lasers' ? 0.6 : soft ? 0.55 : 0.7) * Math.max(0.35, S.master);/* the artwork: glowing all show, dim between songs */
  U.uStrip.value = !song ? 0 : (full ? 0.55 + 0.6 * e : soft ? 0.18 : 0.45) * S.master;
  const gk = S.rig === 'piano' ? 0.75 : S.rig === 'stage' ? 0.2 : full && e < 0.55 ? 0.35 * S.master : 0; const gc = P[0]; goboMat.color.setRGB(gc[0] * gk, gc[1] * gk, gc[2] * gk); for (let i = 0; i < gobos.length; i++) gobos[i].rotation.z = t * (0.25 + i * 0.07) * (i % 2 ? 1 : -1);
  const w4 = TAU / (60 / S.bpm * 16);
  for (let i = 0; i < rings.length; i++) { const r = rings[i], c = P[(i + (S.bar >> 2)) % P.length], k2 = full ? (0.6 + 1.1 * S.kick * e) * S.master : S.rig === 'piano' ? 0.2 : soft ? 0.12 : 0; r.material.color.setRGB(c[0] * k2, c[1] * k2, c[2] * k2);
    r.position.y = DECK + 4.6 + (full ? Math.sin(t * w4 + i * PI) * 0.7 : 0); r.rotation.set(full ? Math.sin(t * w4 * 0.5 + i) * 0.35 : 0, RY, 0, 'YXZ'); }/* the hoops ride their winches too */
  // the mandala: a glow in the song's mood, a slow chase round it, a ring of light running out from the butterfly on every beat
  { const u = mandM.uniforms, ph = S.bpm > 150 ? FA.phase / 2 : FA.phase; u.uT.value = t; u.uW.value = (ph - Math.floor(ph)) * 1.25;
    u.uK.value = flash ? 1.5 : !song ? (house ? 0.32 : 0.14) : full ? (0.7 + 0.4 * e) * S.master : S.rig === 'lasers' ? 0.55 * S.master : (soft ? 0.42 : 0.55) * Math.max(0.3, S.master);
    u.uWv.value = song ? (full ? 0.35 + 0.85 * e : soft ? 0.22 : 0.4) * S.master : 0; u.uSp.value = full ? 0.7 : 0.35; u.uBf.value = song ? 0.85 + 0.9 * pulse(S.bp, 4) * S.master : 0.45; }
  if (near) { const L = MAND.lip, k = flash ? 0.6 : 0.22; for (let i = 0; i < L.length; i += 3) glows.push(L[i], L[i + 1], L[i + 2], 1.4, 1, 1, 1, k); }/* the stage's white edge: always crisp, its glow flaring with the strobe */
  // the kinetic battens: waves, a V, a flat line pulsing, a tilt chase — in the song's colours, still and low for the quiet ones
  { const kmode = soft ? 0 : (Math.floor(S.bar / 8) + S.ci) % 4, lvl = !song ? 0 : full ? (1.1 + 1.6 * S.kick * e) * S.master : soft ? 0.35 * S.master : 0.6 * S.master;/* (LED battens: brighter than the wall behind them, or they read as black sticks) */
    for (let i = 0; i < KIN.length; i++) { const q = KIN[i], kk = q.i / 4 - 1; let h = 0.5, tilt = 0;
      if (kmode === 0) h = 0.55 + 0.35 * Math.sin(t * 0.35 + q.i * 0.5 + q.row);
      else if (kmode === 1) h = 0.5 + 0.5 * Math.sin(t * w4 * 2 - q.i * 0.7 + q.row * PI / 2);
      else if (kmode === 2) { h = 0.2 + 0.8 * Math.abs(kk); if (q.row) h = 1 - h; }
      else { h = 0.6 + 0.2 * S.kick; tilt = Math.sin(t * w4 * 2 + q.i * 0.6 + q.row) * 0.45; }
      const y = DECK + 4.0 + 4.4 * h; _q.setFromEuler(_e.set(0, RY, tilt, 'YXZ')); _m.compose(_p.set(q.x, y, q.z), _q, _s.set(1, 1, 1)); kin.setMatrixAt(i, _m);
      const c = flash ? C.white : P[((q.i >> (kmode === 2 ? 0 : 1)) + q.row + (S.bar >> 1)) % P.length], kb = flash ? 2 : lvl * (kmode === 3 ? 0.6 + 0.4 * Math.abs(Math.sin(t * w4 * 4 + q.i)) : 1);
      kin.setColorAt(i, _c.setRGB(c[0] * kb, c[1] * kb, c[2] * kb)); if (kb > 0.05 && near) glows.push(q.x, y, q.z, 1.8, c[0], c[1], c[2], Math.min(1, kb * 0.35)); }
    kin.instanceMatrix.needsUpdate = true; kin.instanceColor.needsUpdate = true; kin.visible = lvl > 0.01 || flash > 0; }
  // haze over the stage, and the coloured air over the crowd (each blob kept clear of the camera)
  if (near && VK > 0 && (full || S.rig === 'lasers' || soft)) { const hk = (soft ? 0.5 : 1) * VK;
    for (let i = 0; i < 18; i++) { const a = i * 2.39996, r = 2 + (i % 7) * 1.6; Wt(Math.cos(a + t * 0.03) * r * 1.3, -5 + Math.sin(a + t * 0.02) * r * 0.5 + 2); const c = P[i % P.length]; hazeP.push(_w2[0], DECK + 3 + (i % 5) * 1.4, _w2[1], 6 + (i % 4) * 2, c[0], c[1], c[2], 0.045 * (0.4 + e) * S.master * hk); }
    for (let i = 0; i < 9; i++) { Wt(((i % 3) - 1) * 13 + Math.sin(t * 0.11 + i) * 4, 9 + Math.floor(i / 3) * 13 + Math.cos(t * 0.09 + i) * 3); if (Math.abs(_w2[0] - cx) + Math.abs(_w2[1] - cz) < 22) continue;/* (a big soft sprite right at the camera costs a screenful of fill and shows nothing) */ const c = P[(i + (S.bar >> 2)) % P.length]; hazeP.push(_w2[0], Y0 + 6 + (i % 3) * 1.8, _w2[1], 18 + (i % 4) * 3, c[0], c[1], c[2], 0.03 * (0.5 + e) * S.master * hk); } }
  // the light on the crowd's floor
  { const u = washM.uniforms, A = P[(S.bar >> 2) % P.length], B = P[((S.bar >> 2) + 1) % P.length], wk = flash ? 0.9 : full ? (S.rig === 'dim' ? 0.3 : 0.85) * (0.5 + 0.5 * e) * S.master : soft ? 0.12 * S.master : S.rig === 'lasers' ? 0.12 : house ? 0.25 : 0;
    u.uC1.value.setRGB(A[0], A[1], A[2]); u.uC2.value.setRGB(B[0], B[1], B[2]); if (house || flash) { u.uC1.value.setRGB(1, 0.95, 0.88); u.uC2.value.setRGB(1, 0.95, 0.88); } u.uK.value = wk; u.uT.value = t; u.uPh.value = FA.phase; u.uR.value = full && e > 0.6 ? 1 : 0.25; }
  // the light pool's lamps: band washes, crowd washes, strobe, key lights, house lights
  const A = P[0], B2 = P[1 % P.length]; const ka = full ? (8 + 14 * e) * (0.75 + 0.25 * S.kick) * S.master : S.rig === 'stage' ? 2.2 : S.rig === 'lasers' ? 2.5 : 0;
  LIGHTS.a.color.setRGB(A[0], A[1], A[2]); LIGHTS.a.i = ka * 0.6; LIGHTS.b.color.setRGB(B2[0], B2[1], B2[2]); LIGHTS.b.i = ka * 0.45;/* (coloured, not burnt white: the real band reads in them) */ const AC = S.bar % 2 ? A : B2; LIGHTS.c.color.setRGB(AC[0], AC[1], AC[2]); LIGHTS.c.i = full ? (6 + 10 * e) * S.master : 0;
  for (let i = 0; i < LIGHTS.w.length; i++) { const L = LIGHTS.w[i], c = P[(i + (S.bar >> 1)) % P.length]; L.color.setRGB(c[0], c[1], c[2]); L.i = full ? (5 + 9 * e) * S.master * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * w4 * 2 + i * 2.1))) : soft ? 1.5 * S.master : 0; }
  LIGHTS.s.i = S.strobe ? (flash ? 24 : 16) : blind * 14 + (FA.fwFlash || 0) * 18;
  const kr = S.rig === 'spots3' ? KEYS.s3 : S.rig === 'piano' ? KEYS.pn : S.rig === 'stage' ? KEYS.st : full ? KEYS.full : KEYS.off;
  for (let i = 0; i < LIGHTS.k.length; i++) { const k = LIGHTS.k[i]; if (S.rig === 'spots3' || S.rig === 'piano') k.color.setRGB(1, 0.72, 0.42); else k.color.setRGB(1, 0.86, 0.72); k.i = kr[i] * (full ? 2 + 2 * e : 3) * (song ? Math.max(S.master, S.rig === 'stage' ? 1 : 0) : 0); }
  for (const h of LIGHTS.h) h.i = house ? 12 : 0;
}
const RH0 = 11, KEYS = { s3: [1, 1, 0, 1, 0], pn: [0, 1, 0, 0, 0], st: [0.4, 0.5, 0.3, 0.4, 0.4], full: [1, 1, 1, 1, 1], off: [0, 0, 0, 0, 0] };

// ---------------------------------------------------------------- confetti and fireworks
function fireConfetti() { if (!CF) return; FA.puff = 1.4; FA.fwFlash = Math.max(FA.fwFlash || 0, 0.8);/* the shot hits with a white flash through the rig */
  for (const lx of CANNONS) { const [x, z] = W(lx, -0.32 + Math.sin(0.5) * 0.9); for (let q = 0; q < 440; q++) { const i = CF.next; CF.next = (CF.next + 1) % CF.N; if (!CF.s[i]) CF.n++;
      const sp = 19 + Math.random() * 11, a = (Math.random() - 0.5) * 0.9 - lx * 0.025, el = 0.85 + Math.random() * 0.45; const [dx, , dz] = WD(Math.sin(a), 0, Math.cos(a));
      CF.p[i * 3] = x; CF.p[i * 3 + 1] = DECK + 0.85; CF.p[i * 3 + 2] = z; CF.v[i * 3] = dx * Math.cos(el) * sp; CF.v[i * 3 + 1] = Math.sin(el) * sp; CF.v[i * 3 + 2] = dz * Math.cos(el) * sp;
      CF.r[i * 3] = Math.random() * TAU; CF.r[i * 3 + 1] = Math.random() * TAU; CF.r[i * 3 + 2] = (Math.random() - 0.5) * 16; CF.s[i] = 1; CF.life[i] = 0; CF.k[i] = Math.random() * TAU;
      const col = CONF_COL[Math.floor(Math.random() * CONF_COL.length)]; CF.col[i * 3] = col[0]; CF.col[i * 3 + 1] = col[1]; CF.col[i * 3 + 2] = col[2]; } }
  boom(...(() => { const [x, z] = W(0, 0); return [x, DECK, z]; })(), 0.5); }
/* a salvo from behind the stage, high over it (130–150 m: over the rooftops, seen from the Old Port): peonies, chrysanthemums with gold
   tails, rings, palms, strobing glitter, in the song's colours; the last six go up together. Only at night */
const FWTY = [0, 2, 1, 0, 3, 2, 4];/* peony, ring, chrysanthemum, peony, palm, ring, glitter: mostly the song's colours, gold and white as accents */
function fireFireworks(pal, big) { if (VIBE.day) return; const n = big ? 26 : 18;
  for (let q = 0; q < n; q++) { const fin = q >= n - 6; FW.queue.push({ t: fin ? 6.4 + (q - n + 6) * 0.09 : q * 0.34 + Math.random() * 0.2, lx: fin ? (q - n + 3.5) * 9 : (Math.random() - 0.5) * 56, lz: -22 - Math.random() * 4,
    ty: fin ? (q % 2 ? 1 : 0) : FWTY[q % FWTY.length], col: pal[q % pal.length], col2: pal[(q + 1) % pal.length], ang: fin ? (q - n + 3.5) * 0.06 : (Math.random() - 0.5) * 0.3, fin }); } }
function star(x, y, z, vx, vy, vz, c, life, s, k) { const i = FS.head; FS.head = (FS.head + 1) % FWN; if (FS.life[i] <= 0) FS.live++; const o = i * 3;
  FS.p[o] = x; FS.p[o + 1] = y; FS.p[o + 2] = z; FS.v[o] = vx; FS.v[o + 1] = vy; FS.v[o + 2] = vz; FS.c[o] = c[0]; FS.c[o + 1] = c[1]; FS.c[o + 2] = c[2]; FS.life[i] = life; FS.l0[i] = life; FS.s[i] = s; FS.k[i] = k; }
const GOLD = [1, 0.72, 0.32], WHT = [1, 1, 1], _fc = [0, 0, 0];
function burst(j) { const o = j * 3, x = SH.p[o], y = SH.p[o + 1], z = SH.p[o + 2], ty = SH.ty[j], c = _fc; c[0] = SH.c[o]; c[1] = SH.c[o + 1]; c[2] = SH.c[o + 2];
  const sph = (n, sp, life, s, k, col) => { for (let q = 0; q < n; q++) { const u = Math.random() * 2 - 1, a = Math.random() * TAU, r = Math.sqrt(1 - u * u), v = sp * (0.88 + Math.random() * 0.24); star(x, y, z, r * Math.cos(a) * v, u * v, r * Math.sin(a) * v, Math.random() < 0.12 ? WHT : col, life * (0.85 + Math.random() * 0.3), s, k); } };
  if (ty === 0) sph(230, 24, 3.0, 3.0, 0, c);
  else if (ty === 1) sph(200, 25, 4.0, 2.6, 2, c);
  else if (ty === 2) { const ta = Math.random() * 1.2 - 0.6, tb = Math.random() * TAU, ct = Math.cos(ta), st = Math.sin(ta); for (let q = 0; q < 150; q++) { const a = q / 150 * TAU, rx = Math.cos(a), rz = Math.sin(a), v = 26 * (0.97 + Math.random() * 0.06);
      const yy = rz * st, zz = rz * ct; star(x, y, z, (rx * Math.cos(tb) - zz * Math.sin(tb)) * v, yy * v, (rx * Math.sin(tb) + zz * Math.cos(tb)) * v, c, 3.0, 3.2, 0); } sph(40, 6, 2.2, 2.4, 0, WHT); }
  else if (ty === 3) { for (let q = 0; q < 10; q++) { const a = q / 10 * TAU, v = 27; star(x, y, z, Math.cos(a) * v * 0.8, v * 0.55, Math.sin(a) * v * 0.8, GOLD, 3.3, 5.0, 3); } sph(60, 10, 2.0, 2.4, 0, c); }
  else sph(260, 21, 3.4, 2.2, 4, WHT);
  FA.fwFlash = Math.max(FA.fwFlash || 0, SH.on[j] === 2 ? 1 : 0.6); boom(x, y, z, 1); }
function updateEffects(dt, S, t) {
  // confetti: shot high, then fluttering down over the crowd, lying on the ground a while; it catches the rig's light as it turns
  if (CF && CF.n) { let shown = 0; const g0 = Y0, lit = 0.8 + 0.5 * S.kick * S.E + (S.flash ? 0.8 : 0);
    for (let i = 0; i < CF.N; i++) { const st = CF.s[i]; if (!st) continue; const o = i * 3;
      if (st === 1) { CF.v[o] *= Math.exp(-dt * 1.0); CF.v[o + 2] *= Math.exp(-dt * 1.0); CF.v[o + 1] -= 9.8 * dt; CF.v[o + 1] *= Math.exp(-dt * 0.8);
        if (CF.v[o + 1] < -1.15) { CF.v[o + 1] = -1.15 + 0.35 * Math.sin(t * 3 + CF.k[i]); CF.v[o] += Math.sin(t * 1.7 + CF.k[i]) * 0.9 * dt + FZ[0] * 0.25 * dt; CF.v[o + 2] += Math.cos(t * 1.3 + CF.k[i]) * 0.9 * dt + FZ[1] * 0.25 * dt; }
        CF.p[o] += CF.v[o] * dt; CF.p[o + 1] += CF.v[o + 1] * dt; CF.p[o + 2] += CF.v[o + 2] * dt; CF.r[o] += CF.r[o + 2] * dt; CF.r[o + 1] += CF.r[o + 2] * 0.7 * dt;
        if (CF.p[o + 1] < g0 + 0.02 && CF.v[o + 1] < 0) { CF.p[o + 1] = heightAt(CF.p[o], CF.p[o + 2]) + 0.012; CF.s[i] = 2; CF.r[o] = -PI / 2 + (Math.random() - 0.5) * 0.3; } }
      else { CF.life[i] += dt; if (CF.life[i] > 45) { CF.s[i] = 0; CF.n--; continue; } }
      const sc = st === 2 ? clamp((45 - CF.life[i]) / 6, 0, 1) : 1; _q.setFromEuler(_e.set(CF.r[o], CF.r[o + 1], 0, 'XYZ'));
      _m.compose(_p.set(CF.p[o], CF.p[o + 1], CF.p[o + 2]), _q, _s.set(sc, sc, sc)); confM.setMatrixAt(shown, _m);
      const tw = Math.abs(Math.cos(CF.r[o] * 1.3 + CF.r[o + 1])), gl = st === 1 ? (0.45 + 0.55 * tw + 0.9 * Math.pow(tw, 12)) * lit : 0.5 + 0.2 * tw;/* paper turning: a glint when it faces the light */ confM.setColorAt(shown, _c.setRGB(CF.col[o] * gl, CF.col[o + 1] * gl, CF.col[o + 2] * gl)); shown++; }
    confM.count = shown; confM.visible = shown > 0; confM.instanceMatrix.needsUpdate = true; if (confM.instanceColor) confM.instanceColor.needsUpdate = true; }
  if (FA.puff > 0) { FA.puff -= dt; const pc = S.pal[0]; for (const lx of CANNONS) for (let q = 0; q < 3; q++) { Wt(lx + (Math.random() - 0.5) * 0.5, 0.4 + Math.random() * 1.5); puffP.push(_w2[0], DECK + 1 + Math.random() * 4 * (1.4 - FA.puff), _w2[1], 1.8 + Math.random() * 2.6, 0.85 + pc[0] * 0.15, 0.87 + pc[1] * 0.13, 0.9 + pc[2] * 0.1, 0.3 * FA.puff); } }
  // fireworks: shells from behind the stage, bursting high over it (the sparks grow with distance, so they still read from across town)
  FA.fwFlash = Math.max(0, (FA.fwFlash || 0) - dt * 2.5);
  if (VIBE.day) { FW.queue.length = 0; return; }
  for (let i = FW.queue.length - 1; i >= 0; i--) { const q = FW.queue[i]; q.t -= dt; if (q.t > 0) continue; FW.queue.splice(i, 1); let j = 0; while (j < SHN && SH.on[j]) j++; if (j >= SHN) continue;
    const [x, z] = W(q.lx, q.lz), o = j * 3, [ax, , az] = WD(Math.sin(q.ang), 0, 0); SH.on[j] = q.fin ? 2 : 1; SH.ty[j] = q.ty; SH.p[o] = x; SH.p[o + 1] = Y0 + 1; SH.p[o + 2] = z;
    const vy = 66 + Math.random() * 6; SH.v[o] = ax * vy + (Math.random() - 0.5) * 2; SH.v[o + 1] = vy; SH.v[o + 2] = az * vy + (Math.random() - 0.5) * 2; SH.fuse[j] = 2.4 + Math.random() * 0.3; SH.c[o] = q.col[0]; SH.c[o + 1] = q.col[1]; SH.c[o + 2] = q.col[2]; }/* a quick, hard launch */
  const cd = Math.hypot(camera.position.x - O[0], camera.position.z - O[1]), dk = clamp(cd / 220, 1, 2.2);
  FA.pyro = (FA.pyro || 0) + ((FS.live > 120 ? 1 : 0) - (FA.pyro || 0)) * Math.min(1, dt * 2);/* (the lasers make way for the pyro) */
  for (let j = 0; j < SHN; j++) { if (!SH.on[j]) continue; const o = j * 3; SH.v[o + 1] -= 9.8 * dt; SH.p[o] += SH.v[o] * dt; SH.p[o + 1] += SH.v[o + 1] * dt; SH.p[o + 2] += SH.v[o + 2] * dt; SH.fuse[j] -= dt;
    if (FK > 0) fwP.push(SH.p[o], SH.p[o + 1], SH.p[o + 2], 1.4 * dk, 1.6, 1.2, 0.7, 0.95 * FK); if (Math.random() < 0.7) star(SH.p[o], SH.p[o + 1], SH.p[o + 2], 0, -1, 0, GOLD, 0.6, 0.8, 1);/* the rising tail */
    if (SH.fuse[j] <= 0) { burst(j); SH.on[j] = 0; } }
  if (FS.live > 0) for (let i = 0; i < FWN; i++) { if (FS.life[i] <= 0) continue; FS.life[i] -= dt; if (FS.life[i] <= 0) { FS.live--; continue; } const o = i * 3, k = FS.k[i];
    const dr = Math.exp(-dt * (k === 1 ? 1.3 : k === 3 ? 0.35 : 0.55)), gv = k === 1 ? 4.5 : k === 3 ? 6 : k === 2 ? 3.4 : 2.4; FS.v[o] *= dr; FS.v[o + 1] = FS.v[o + 1] * dr - gv * dt; FS.v[o + 2] *= dr;
    FS.p[o] += FS.v[o] * dt; FS.p[o + 1] += FS.v[o + 1] * dt; FS.p[o + 2] += FS.v[o + 2] * dt;
    const f = FS.life[i] / FS.l0[i]; let r = FS.c[o], g = FS.c[o + 1], b = FS.c[o + 2], a = Math.min(1, f * 1.6);
    if (k === 2) { const m = clamp(1.4 - f * 2, 0, 1); r = lerp(r, GOLD[0], m); g = lerp(g, GOLD[1], m); b = lerp(b, GOLD[2], m); if (Math.random() < 0.25) star(FS.p[o], FS.p[o + 1], FS.p[o + 2], 0, -0.5, 0, GOLD, 0.5, 1.0, 1); }/* chrysanthemum: going to gold, shedding tails */
    else if (k === 3 && Math.random() < 0.6) star(FS.p[o], FS.p[o + 1], FS.p[o + 2], FS.v[o] * 0.1, FS.v[o + 1] * 0.1, FS.v[o + 2] * 0.1, GOLD, 0.9, 1.4, 1);/* palm comets */
    else if (k === 4 && f < 0.75) a *= Math.random() < 0.45 ? 1.6 : 0.05;/* strobing glitter */
    else if (k === 0 && f < 0.35) a *= Math.random() < 0.5 ? 1.5 : 0.25;/* twinkling out */
    if (FK > 0) fwP.push(FS.p[o], FS.p[o + 1], FS.p[o + 2], FS.s[i] * (0.45 + 0.55 * f) * dk, r * 1.8, g * 1.8, b * 1.8, a * FK); }/* (over 1: the bloom catches them) */
}

// ---------------------------------------------------------------- crowd & band motion
function armPose(mode, sd, p, S, t, out) {
  const bp = S.bp; let rx = -0.08 + 0.04 * Math.sin(t * 0.9 + p.ph), rz = sd * 0.1;
  switch (mode) {
    case 1: rx = -2.92; rz = sd * (0.22 + 0.1 * Math.sin(bp * PI + p.ph)); break;// both hands in the air
    case 2: rx = -2.8; rz = sd * 0.22 + 0.45 * Math.sin(S.tc * PI * S.bpm / 120 + p.ph * 0.2); break;// waving overhead, in time
    case 3: rx = -1.95 - 0.95 * pulse(bp, 4); rz = sd * 0.2; break;// fist pump on the beat
    case 4: rx = -1.3; rz = -sd * (0.18 + 0.22 * Math.abs(Math.sin(S.song ? bp * PI : t * 7.5 + p.ph))); break;// clapping: on the beat in a song, applause between songs
    case 5: rx = -2.35; rz = -sd * 0.08; break;// phone (or lighter) up
    case 6: rx = -0.5 - 0.15 * Math.sin(t * 2 + p.ph); rz = sd * 0.25; break;// loose, dancing
    case 7: rx = -2.55; rz = sd * 0.15 + 0.3 * Math.sin(S.tc * 0.9 + p.ph * 0.1); break;// slow ballad sway, arms up
    case 8: rx = -2.75; rz = sd * 0.2 + 0.25 * Math.sin(t * 2.1 + p.ph); break;// a cheer between songs: hands up, waving in no particular time
  }
  out[0] = rx; out[1] = rz; return out;
}
const _ap = [0, 0], _sh = new V3(), _w = new V3();
function wbColor(p, S, t, out) {/* the wristbands: the whole crowd is one display, programmed with the show — every song in its own colour, on its beat */
  const P = S.pal, L = P.length, set = wset;
  const m = S.cue.wb || (S.song ? (S.cue.soft || QUIET.has(S.rig) ? 'breath' : 'wave') : null);/* (the songs the cue sheet left dark breathe or ripple in the song's colour) */
  if (!m || (!S.song && S.cue.k !== 'wbonly')) { out[0] = out[1] = out[2] = 0; return out; }
  const mk = S.master;
  if (S.flash && m !== 'solid') { out[0] = out[1] = out[2] = mk; return out; }/* the drop: the crowd strobes white with the rig */
  if (m === 'solid') set(out, RAINBOW[p.i % 6], 0.95 + 0.05 * Math.sin(t * 3 + p.ph));
  else if (m === 'breath') set(out, P[(p.c0 % 2) % L], (0.22 + 0.4 * (0.5 + 0.5 * Math.sin(FA.phase * PI / 4 - p.lz * 0.05))) * mk);/* slow, a bar to breathe in and out, rolling back through the crowd */
  else if (m === 'wave') { const ph = FA.phase - p.lz * 0.035, f = ph - Math.floor(ph); set(out, P[((Math.floor(ph / 4) % L) + L) % L], (0.15 + 0.85 * pulse(f, 4.5)) * (0.5 + 0.5 * S.E) * mk); }/* each beat a ripple runs from the stage to the back */
  else if (m === 'beat') { const c = S.cue.rainbow ? P[(p.c0 + S.bar) % L] : P[(S.bar >> 1) % L], f = FA.phase - p.lz * 0.02 - Math.floor(FA.phase - p.lz * 0.02); set(out, c, (0.15 + 0.85 * Math.max(S.kick, pulse(f, 5))) * (0.5 + 0.5 * S.E) * mk); }
  else if (m === 'laser') { const c = S.lasPal[((p.lx < 0 ? 0 : 1) + S.beat) % S.lasPal.length]; set(out, c, (0.25 + 0.75 * S.kick) * mk); }
  else if (m === 'heavy') { const sub = Math.floor(S.bar / 2) % 6;
    if (sub === 0) { const ph = p.lz * 0.2 - S.tc * 5; set(out, P[((Math.floor(ph / 2) % L) + L) % L], 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.cos(ph), 3)); }
    else if (sub === 1) set(out, P[Math.floor(h21(p.i, S.beat) * L)], 0.2 + 0.8 * S.kick);
    else if (sub === 2) set(out, (p.lx < 0) !== (S.beat % 2 === 0) ? P[S.bar % L] : P[(S.bar + 2) % L], 0.3 + 0.7 * S.kick);
    else if (sub === 3) { const on = h21(p.i, Math.floor(t * 8)) > 0.72; set(out, on ? P[p.c0 % L] : C.white, on ? 1 : 0.05); }
    else if (sub === 4) { const d = Math.hypot(p.lx, p.lz - 18); set(out, P[((Math.floor(d / 7) + S.bar) % L + L) % L], 0.08 + Math.pow(0.5 + 0.5 * Math.cos(d * 0.35 - S.tc * 4), 4)); }
    else set(out, P[((Math.floor((p.lx + 30) / 6) + S.beat) % L + L) % L], 0.4 + 0.6 * S.kick);
    if (S.E > 0.92 && S.kick > 0.85) set(out, C.white, 1);
    out[0] *= mk; out[1] *= mk; out[2] *= mk; }
  return out;
}
function wset(out, c, k) { out[0] = c[0] * k; out[1] = c[1] * k; out[2] = c[2] * k; }
const _wc = [0, 0, 0];
/* the real crowd (people.js): once the five Modular people are baked, every fan gets a body of their own (one of five models,
   their own clothes and height) and the arm modes become clips: hands up and swaying, a fist pump on the beat, clapping, a phone held
   up; the wristbands ride the real hands. Near the camera the full mesh, further back the clustered one: the same instances. */
const REAL = { on: false, kits: ['man', 'woman', 'casual', 'suit', 'dress'] };
function realOn() { if (REAL.on || !REAL.kits.every(k => PEOPLE.kits[k])) return REAL.on;
  for (const p of crowd) p.bd = new Body(seeded(p.i * 7 + 3), { ult: 0, scarf: false, s: p.h, prop: null, set: 'fest' });
  for (const m of crowdBodies) m.visible = false; armMesh.visible = false; REAL.on = true; console.info('[festival] real crowd', crowd.length); return true; }
const _hw = new V3();
function realPose(p, t, S, CS, dtt, dy, sway, dc) { const b = p.bd, m = p.modeL || p.modeR, song = S.song;
  let c = 'idle', tt = t * 0.9 + p.ph * 3;/* each fan's clips run on their own clock, the beat ones on the beat */
  if (m === 1 || m === 2 || m === 7 || m === 8) { c = 'up'; tt = (m === 2 ? S.tc * S.bpm / 120 : t * (m === 7 ? 0.5 : 0.8)) + p.ph; }
  else if (m === 3) { c = 'pump'; tt = CS.bp * 0.5; }
  else if (m === 4) { c = 'clap'; tt = song ? CS.bp * 0.42 + p.ph : t * 1.15 + p.ph; }/* (the clip claps about twice a beat at 120: on the beat in a song, loose applause between) */
  else if (m === 5) c = 'lift';
  else if (m === 6) { c = 'clap'; tt = t * 0.6 + p.ph; }
  if (b.rT > 0 && b.rc) { c = b.rc; tt = t * 0.9 + p.ph; }/* (talking to Miko, or bumped: npclife.js tickFans turns them to her) */
  if (c !== b.c) { b.pc = b.c; b.pt = b.t; b.w = 1; b.c = c; } b.t = tt; if (b.w > 0) { b.pt += dtt; b.w = Math.max(0, b.w - dtt / 0.3); }
  if (!b.show(p.x + (b.ox || 0), p.y + dy, p.z + (b.oz || 0), p.yaw, dc, 0, sway)) return; REAL.vis = true;
  if (b.far) { const o = p.i * 6; WR[o] = WR[o + 3] = p.x; WR[o + 1] = WR[o + 4] = p.y + dy + (c === 'up' ? 2.05 : 0.85) * p.h; WR[o + 2] = WR[o + 5] = p.z; for (let q = 0; q < 2; q++) if (!wbB.wrist(p.i * 2 + q, b, q)) wbB.at(p.i * 2 + q, p.x, WR[o + 1], p.z); return; }/* (far: the wrists where the arms are, near enough) */
  for (let q = 0; q < 2; q++) { if (!FLAT || (q && p.modeR === 5)) b.hand(q ? 1 : 0, _hw); else _hw.set(p.x, p.y + dy + 0.85 * p.h, p.z);/* (2026-12-25: the hand itself only for a held-up phone's light, the one thing that asks) */ if (!wbB.wrist(p.i * 2 + q, b, q) && !FLAT) wbB.at(p.i * 2 + q, _hw.x, _hw.y, _hw.z); const o = p.i * 6 + q * 3; WR[o] = _hw.x; WR[o + 1] = _hw.y; WR[o + 2] = _hw.z; } }
const CS0 = {};
function updateCrowd(dt, t, S, force = false) { realOn();
  const newBar = S.bar !== updateCrowd.lastBar || S.ci !== updateCrowd.lastCi; updateCrowd.lastBar = S.bar; updateCrowd.lastCi = S.ci;
  const song = S.song, soft = song && (S.cue.soft || (S.cue.rise && S.prog < 0.45)), eS = song ? S.E * (0.4 + 0.6 * S.master) : 0;
  /* the crowd moves on the music's own beat (half-time when it's very fast), locked to the beat clock that follows the drummer */
  const cbpm = S.bpm > 150 ? S.bpm / 2 : S.bpm, cph = FA.phase * cbpm / S.bpm, CS = Object.assign(CS0, S); CS.bp = cph - Math.floor(cph); CS.bpm = cbpm;/* (one object, reused) */
  updateCrowd.fr2 = ((updateCrowd.fr2 || 0) + 1) % 8; const cx = camera.position.x, cz = camera.position.z, ce = camera.matrixWorld.elements, cfx = -ce[8], cfz = -ce[10], dark = VK <= 0 && updateCrowd.dark; updateCrowd.dark = VK <= 0;/* (2026-12-27, list 20: fans behind the lens on the slowest turn, and no wristband worked out once the show has faded with distance) */
  for (const p of crowd) {
    if (newBar || force) {/* everyone picks what their arms do for the next bar: more hands up the bigger the moment */
      const r = h21(p.i * 1.3, S.bar + S.ci * 97), r2 = h21(p.i * 2.7, S.bar + 17 + S.ci * 31), ee = eS * p.en;
      const pickM = rr => S.rig === 'black' ? (rr < 0.4 ? 4 : rr < 0.55 ? 8 : 0) : S.rig === 'house' ? (rr < 0.15 ? 6 : 0) : S.rig === 'wbonly' ? (rr < 0.72 ? 1 : rr < 0.9 ? 8 : 5)
        : soft ? (rr < 0.22 ? 7 : rr < 0.3 ? 5 : 0) : ee > 0.78 ? (rr < 0.45 ? 1 : rr < 0.65 ? 2 : rr < 0.85 ? 3 : 6) : ee > 0.5 ? (rr < 0.25 ? 3 : rr < 0.4 ? 1 : rr < 0.6 ? 4 : 6) : ee > 0.3 ? (rr < 0.12 ? 1 : rr < 0.3 ? 6 : 0) : 0;
      p.modeL = pickM(r); p.modeR = (r2 < 0.65 || p.modeL === 1 || p.modeL === 2 || p.modeL === 4 || p.modeL === 7 || p.modeL === 8) ? (p.modeL === 3 ? 0 : p.modeL) : pickM(r2); if (p.phone && song && (soft || S.E > 0.85)) p.modeR = 5;
      if (p.calm) { p.modeL = song && ee > 0.7 && r < 0.18 ? 6 : 0; p.modeR = r2 < 0.2 ? 6 : 0; } else if (p.soc) { p.modeL = p.modeR = 0; }/* (chatting, eating, watching the game: the music's a backdrop) */
    }
    const dc = Math.hypot(p.x - cx, p.z - cz), tier = (p.x - cx) * cfx + (p.z - cz) * cfz < -2 ? 8 : dc < 28 ? 1 : dc < 70 ? 2 : dc < 130 ? 4 : 8;
    if (force || ((p.i + updateCrowd.fr2) % tier) === 0) {/* (the far crowd moves every 2nd, 4th or 8th frame: a fraction of the work, the same look) */
      const ee = eS * p.en, bp = CS.bp + p.lag;
      if (p.soc) { const g = SOC.goalT > 0; p.modeL = p.modeR = g ? (p.i % 3 ? 1 : 4) : 0; const by = Math.atan2(SOC.bx - p.lx, SOC.bz - p.lz); p.yaw += angDiffF(p.yaw, RY + by) * Math.min(1, dt * 3 * tier); }/* they follow the ball, and cheer a goal */
      const jump = p.soc ? (SOC.goalT > 2 && p.jumper ? Math.pow(Math.abs(Math.sin(t * 7 + p.ph)), 2) * 0.2 : 0) : p.calm ? 0 : song && p.jumper && ee > 0.78 && !soft ? Math.pow(Math.max(0, Math.sin(bp * PI)), 2) * 0.24 * ee : 0;/* jumping only to a song, never in the dark between songs */
      const bob = song && !p.soc ? Math.abs(Math.sin(bp * PI)) * 0.045 * (0.3 + ee) * (p.calm ? 0.3 : 1) : 0;
      const sway = song ? Math.sin(cph * PI / 2 + p.ph) * 0.05 * (0.3 + ee) + (soft ? Math.sin(S.tc * 0.8 + p.ph * 0.2) * 0.06 : 0) : Math.sin(t * 0.4 + p.ph) * 0.01;
      if (REAL.on) realPose(p, t, S, CS, dt * tier, jump + bob, sway, dc); else {
      _q.setFromEuler(_e.set(0, p.yaw, sway, 'YXZ'));
      _m.compose(_p.set(p.x, p.y + jump + bob, p.z), _q, _s.set(p.h, p.h, p.h)); crowdBodies[p.v].setMatrixAt(p.k, _m);
      for (const sd of [1, -1]) { armPose(sd > 0 ? p.modeL : p.modeR, sd, p, CS, t, _ap); _q2.setFromEuler(_e.set(_ap[0], 0, _ap[1], 'XYZ')); _m2.compose(_sh.set(sd * 0.2, 1.37, 0), _q2, _s.set(1, 1, 1)); _m2.premultiply(_m); armMesh.setMatrixAt(p.i * 2 + (sd > 0 ? 0 : 1), _m2);
        _w.set(0, -0.5, 0.04).applyMatrix4(_m2); const o = p.i * 6 + (sd > 0 ? 0 : 3); WR[o] = _w.x; WR[o + 1] = _w.y; WR[o + 2] = _w.z; wbB.at(p.i * 2 + (sd > 0 ? 0 : 1), _w.x, _w.y, _w.z); } } }
    if (dark) continue;
    // two wristbands each: a coloured lens with a white-hot centre and a glow, drawn every frame
    wbColor(p, S, t, _wc); _wc[0] *= VK; _wc[1] *= VK; _wc[2] *= VK; const lit = Math.max(_wc[0], _wc[1], _wc[2]);/* (they fade with the rest of the show past ~250 m) */
    { const g = lit > 0.02 ? (S.cue.wb === 'solid' ? 1.5 : 1.3) : 0; for (let q = 0; q < 2; q++) wbB.lit(p.i * 2 + q, _wc[0] * g, _wc[1] * g, _wc[2] * g); }/* (the strap itself: wristband.js) */
    if (p.modeR === 5 && song && VK > 0.5) wbPts.push(WR[p.i * 6 + 3], WR[p.i * 6 + 4] + 0.07, WR[p.i * 6 + 5], 0.24, soft ? 1 : 0.75, soft ? 0.8 : 0.85, soft ? 0.5 : 1, 0.9);/* a phone light — or a lighter in the ballads */
  }
  if (!REAL.on) for (const m of crowdBodies) m.instanceMatrix.needsUpdate = true; armMesh.instanceMatrix.needsUpdate = true; if (force) armMesh.instanceColor.needsUpdate = true;
}
function updateBand(dt, t, S) {
  const e = S.E * (0.5 + 0.5 * S.master), bp = S.bp, B = S.beat, beatF = S.beat + S.bp, song = S.song, rig = S.rig;
  for (const f of band) {
    const play = song && (f.role === 'keys' || (f.role === 'drums' ? !['stage', 'piano', 'spots3'].includes(rig) : rig !== 'piano'));
    const bob = Math.abs(Math.sin(bp * PI)) * (play ? 0.03 + 0.03 * e : 0.006);
    if (f.role === 'gtr' || f.role === 'bass') {
      const bass = f.role === 'bass', spd = (S.bpm > 150 ? 2 : 4) / (bass ? 2 : 1), str = play ? Math.sin(beatF * PI * spd) : 0;
      f.hips.position.y = 0.95 - bob - (play ? 0.02 * e : 0); f.LL.g.rotation.x = -bob * 2; f.LL.kn.rotation.x = bob * 4; f.RL.g.rotation.x = -bob * 1.5 + 0.08; f.RL.kn.rotation.x = bob * 3;
      f.torso.rotation.x = 0.08 + (play ? 0.06 * e * Math.abs(Math.sin(bp * PI)) : 0); f.torso.rotation.z = Math.sin(t * 0.7 + f.ph) * 0.05; f.head.rotation.x = play ? 0.15 * e * Math.abs(Math.sin(bp * PI)) : 0.05;
      f.L.sh.rotation.set(-0.82, 0, 0.62); f.L.el.rotation.set(-1.05, 0, 0.15 + (play ? 0.05 * Math.sin(beatF * PI / 2) : 0));
      f.R.sh.rotation.set(-0.4 - 0.08 * str, 0, -0.18); f.R.el.rotation.set(-1.25 + 0.32 * str * (bass ? 0.5 : 1), 0, 0.25);
      f.root.rotation.y = RY + Math.sin(t * 0.3 + f.ph) * (play ? 0.12 : 0.05);
    } else if (f.role === 'keys') {
      f.hips.position.y = 0.6; f.LL.g.rotation.x = -1.5; f.RL.g.rotation.x = -1.5; f.LL.kn.rotation.x = 1.45; f.RL.kn.rotation.x = 1.45;
      const k = play ? 1 : 0; f.torso.rotation.x = 0.18 + 0.05 * Math.sin(t * 0.8) + k * 0.05 * e * Math.abs(Math.sin(bp * PI)); f.torso.rotation.z = Math.sin(t * 0.6 + f.ph) * 0.07 * (0.4 + e);
      f.head.rotation.x = -0.05 + k * 0.12 * Math.abs(Math.sin(bp * PI)); f.head.rotation.y = Math.sin(t * 0.25) * 0.25;
      for (const [A2, sd] of [[f.L, 1], [f.R, -1]]) { const nn = k * Math.sin(beatF * PI * 2 + (sd > 0 ? 0 : 1.3)); A2.sh.rotation.set(-0.85 + 0.05 * nn, 0, -sd * 0.18 + 0.04 * nn); A2.el.rotation.set(-0.85 - 0.12 * nn, 0, 0); }
      if (rig === 'black' && S.tin > 2) { f.R.sh.rotation.set(-2.6, 0, -0.35 + 0.35 * Math.sin(t * 5)); f.R.el.rotation.set(-0.3, 0, 0); }/* a wave to the crowd between songs */
    } else if (f.role === 'drums') {
      f.hips.position.y = 0.58; f.LL.g.rotation.x = -1.45; f.RL.g.rotation.x = -1.45; f.LL.kn.rotation.x = 1.35; f.RL.kn.rotation.x = 1.35 - (play ? 0.25 * S.kick : 0);
      const hitR = play ? pulse((beatF * 2) % 1, 9) : 0, hitL = play && B % 2 === 1 ? pulse(bp, 7) : 0, crash = play && S.kick1 > 0.8 && e > 0.6 ? 1 : 0;
      f.torso.rotation.x = 0.12 + 0.06 * hitL; f.head.rotation.x = play ? 0.18 * Math.abs(Math.sin(bp * PI)) * (0.4 + e) : 0;
      f.R.sh.rotation.set(-0.75 - 0.25 * hitR - crash * 0.6, 0, -0.3 - crash * 0.3); f.R.el.rotation.set(-0.9 + 0.55 * hitR, 0, 0);
      f.L.sh.rotation.set(-0.7 - 0.2 * hitL, 0, 0.35); f.L.el.rotation.set(-0.85 + 0.6 * hitL, 0, 0);
    }
  }
}

/* the band's Mylo Xyloto look over their clothes' colours: spray paint splattered over jackets and trousers (fluorescent, as under the
   show's UV), neon-striped sweatbands on both wrists, the singer's tousled mop. Baked once into a few props (people.js's PropSet), each
   drawn per player from the body's tracked bones: the paint on a shell round the torso (hips → neck) and round each leg (hip → foot) */
const SPC = [0xff2a8a, 0xffe014, 0x2aff5a, 0x14d8ff, 0xff7a10, 0xa040ff, 0xfafafa, 0xff3030];
const ACC = { sets: null, end() { if (this.sets) for (const k in this.sets) this.sets[k].end(); } };
function accSets() {
  if (ACC.sets) return ACC.sets; let sd = 4242; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, BL = new THREE.SphereGeometry(1, 7, 5), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), n = new V3(), Z = new V3(0, 0, 1);
  /* a blob of paint lying on a surface (point, normal), rolled about the normal; sy stretches it along the limb (legs are drawn unit-long) */
  const blob = (P, x, y, z, nx, ny, nz, w, h, th, c, roll) => { n.set(nx, ny, nz).normalize(); q.setFromUnitVectors(Z, n); q2.setFromAxisAngle(n, roll); q.premultiply(q2); P.push([BL, new THREE.Matrix4().compose(new V3(x, y, z), q, new V3(w, h, th)), c]); };
  const paint = (P, N, at, ys = 1) => { for (let i = 0; i < N; i++) { const c = SPC[Math.floor(r() * SPC.length)], th = r() * TAU, h = r(), st = r() < 0.3;
      let p = at(th, h); blob(P, p[0], p[1], p[2], p[3], p[4], p[5], st ? 0.06 + r() * 0.04 : 0.016 + r() * 0.026, (st ? 0.01 : 0.014 + r() * 0.018) / ys, 0.024, c, r() * TAU);/* a splash, or a sprayed streak */
      for (let k = 0, m = st ? 0 : 2 + Math.floor(r() * 3); k < m; k++) { p = at(th + (r() - 0.5) * 0.5, h + (r() - 0.5) * 0.1); const w = 0.006 + r() * 0.01; blob(P, p[0], p[1], p[2], p[3], p[4], p[5], w, w / ys, 0.02, c, 0); } } };/* its drips and droplets */
  const torso = (th, h) => { th = th < PI ? (th - PI / 2) * 0.75 : (th - 1.5 * PI) * 0.75 + PI;/* front and back, clear of the arms */ const y = 0.12 + clamp(h, 0, 1) * 0.6, a = 0.19 - Math.max(0, y - 0.58) * 0.25, b = 0.147, s2 = Math.sin(th), c2 = Math.cos(th); return [a * s2, y, -0.055 + b * c2, s2 / a, 0, c2 / b]; };
  const leg = (th, h) => { th = (th - PI) * 0.4;/* the front of the leg, where it faces the crowd */ const y = 0.1 + clamp(h, 0, 1) * 0.66, rr = 0.09 - 0.048 * y, s2 = Math.sin(th), c2 = Math.cos(th); return [rr * s2, y, rr * c2, s2, 0, c2]; };
  const T = [], Lg = []; paint(T, 44, torso); paint(Lg, 14, leg, 0.82);
  const band = cols => bake(cols.map((c, i) => [new THREE.CylinderGeometry(0.043, 0.043, 0.022, 12), M4(0, (i - 1) * 0.022, 0), c]));
  const hair = []; for (let i = 0; i < 15; i++) { const a = r() * TAU, el = 0.35 + r() * 0.9, d = new V3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el) + 0.25).normalize(); q.setFromUnitVectors(_up, d);
    hair.push([BL, new THREE.Matrix4().compose(d.clone().multiplyScalar(0.07), q, new V3(0.034, 0.08 + r() * 0.03, 0.034)), r() < 0.3 ? 0x6a4626 : 0x4a3018]); }
  const UV = new THREE.MeshBasicMaterial({ vertexColors: true }), LMb = new THREE.MeshLambertMaterial({ vertexColors: true });
  return ACC.sets = { torso: new PropSet(bake(T), UV, 6), leg: new PropSet(bake(Lg), UV, 10), band: new PropSet(band([0xff2a8a, 0xffe014, 0x14d8ff]), UV, 12), hair: new PropSet(bake(hair), LMb, 2) }; }
const _ax = new V3(), _ay = new V3(), _az = new V3(), _ah = new V3(), _an = new V3(), _af = new V3(), _am = new THREE.Matrix4();
function dressBand(rp, b, seat) {
  const A = accSets(), o = rp.acc || {}, s = b.s, y = b.yaw; _ax.set(Math.cos(y), 0, -Math.sin(y));/* the body's left */
  b.hand(6, _ah); b.hand(5, _an); _ay.subVectors(_an, _ah); _ay.addScaledVector(_ax, -_ay.dot(_ax)).normalize(); _az.crossVectors(_ax, _ay);
  _am.makeBasis(_ax, _ay, _az).scale(_s.set(s, s, s)).setPosition(_ah); A.torso.addM(_am);
  if (o.legs && !seat) for (let k = 0; k < 2; k++) { b.hand(3 + k, _af); _p.copy(_ah).addScaledVector(_ax, (k ? -0.09 : 0.09) * s); _v.subVectors(_af, _p);/* hip joint → ankle */
    _am.set(-_ax.x * s, _v.x, _az.x * s, _p.x, -_ax.y * s, _v.y, _az.y * s, _p.y, -_ax.z * s, _v.z, _az.z * s, _p.z, 0, 0, 0, 1); A.leg.addM(_am); }/* (x flipped: the y axis runs down the leg, the frame stays right-handed) */
  const bs = A.band; for (let k = 0; k < 2; k++) { b.hand(k, _af); _p.copy(_an).addScaledVector(_ax, (k ? 0.16 : -0.16) * s).addScaledVector(_ay, -0.06 * s); _v.subVectors(_af, _p).normalize();/* shoulder → wrist */
    _q.setFromUnitVectors(_up, _v); _p.copy(_af).addScaledVector(_v, -0.045 * s); _am.compose(_p, _q, _s.set(s, s, s)); bs.addM(_am); }
  if (o.hair) { b.hand(2, _af); let pi = 0, ro = 0; _v.set(0, 1, 0); if (b.h.kit.tn > 8) { b.hand(7, _p); b.hand(8, _an); _v.subVectors(_p, _an).normalize(); const fx = Math.sin(y), fz = Math.cos(y); pi = Math.atan2(_v.x * fx + _v.z * fz, _v.y); ro = -Math.atan2(_v.x * fz - _v.z * fx, _v.y); }
    _af.addScaledVector(_v, 0.175 * s); A.hair.add(_af.x, _af.y, _af.z, y, pi, ro, s * 1.08); } }/* (his mop rides his head as it nods: off the head bone along its own up, tilted with it) */

/* the real band, locked to the beat clock: each clip's cycle runs over so many beats (strums on the eighths, the bass on the beat, the snare
   on 2 and 4); between songs the players hold their pose, the singer waves. The singer goes to the piano for the ballad (in the dark
   before it), his hand mic follows his hand to his mouth */
const _hp = new V3(), _hh = new V3();
/* four players, each their own cut and colours: a blue work jacket and purple trousers under a cap; a black jacket with a neon pattern; grey over maroon;
   rust over dark denim with orange laces */
const WEAR = { voc: { t: 0x2f86e8, a: 0x2f86e8, l: 0x7a3ad8, s: 0xf4f2ec, pat: 7 << 4, lay: 0xffd21a }, gtr: { t: 0x1c1c26, a: 0x1c1c26, l: 0x23252e, s: 0x3aff9a, pat: 3, lay: 0xff3a9a }, bass: { t: 0x9a9ca4, a: 0x9a9ca4, l: 0x8a1f3a, s: 0xf0eee8, pat: 0, lay: 0x3ad0ff }, drums: { t: 0xc8542a, a: 0xc8542a, l: 0x2a3550, s: 0xff8a1a, pat: 0, lay: 0xffd21a } };
let C2 = null; import('./chars2d.js').then(m => { C2 = m; }).catch(() => {});
function dressPlayer(rp, b) { if (rp.worn || !C2 || !b.ready) return; const w = WEAR[rp.role], fl = w && C2.flatLook(b, { lay: w.lay }); if (!fl) return; rp.worn = true; const p = fl.pal; fl.pat = w.pat; p[1] = p[3] = p[4] = w.t; p[2] = w.a; p[6] = p[7] = w.l; p[8] = w.s; b._pd = 0; }
let BANDON = false;
function updateRealBand(dt, S, d) {
  let ok = BAND.length > 0; for (let i = 0; i < BAND.length; i++) if (!BAND[i].ready) ok = false;
  if (!ok || d > 480) { if (BANDON) { for (const rp of BAND) rp.hide(); micM.visible = false; ACC.end(); } BANDON = false; return false; }
  BANDON = true; micM.visible = false;
  const song = S.song, rig = S.rig, ph = FA.phase, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, e = S.E, loud = song && !S.cue.soft && !QUIET.has(rig);
  for (let i = 0; i < BAND.length; i++) { const rp = BAND[i], b = rp.bd, K = PEOPLE.kits[b.kit]; let clip = rp.o.clip, play = song, per = 2, x = rp.home[0], y = rp.home[1], z = rp.home[2], yaw = rp.home[3], seat = 0, sway = 0;
    switch (rp.role) {
      case 'gtr': { const r = roam('gtr', S, dt); if (r) { Wt(r.x, r.z); x = _w2[0]; z = _w2[1]; yaw = RY + r.yaw; } } play = song && rig !== 'piano'; per = S.bpm > 150 ? 2 : 1; sway = 0.12; break;
      case 'bass': play = song && rig !== 'piano'; sway = 0.1; break;
      case 'drums': play = song && !QUIET.has(rig); seat = 1; break;
      case 'keys': sway = 0.06; break;
      case 'voc': sway = 0.15;
        if (song && rig === 'piano') { clip = 'piano'; seat = 2; Wt(0.3, -3.75); x = _w2[0]; z = _w2[1]; y = DECK + 0.545; yaw = RY; }
        else if (!song) { clip = (S.cue.k === 'black' && S.tin > 1.5) || S.cue.k === 'house' ? 'wave' : S.cue.k === 'wbonly' ? 'up' : 'trumpet'; per = 0; }
        else if (S.drop > 0) { clip = 'pump'; per = 1; }/* the drop: a fist pump with every beat */
        else if (loud && e > 0.8 && S.bar % 8 >= 6) { clip = 'up'; per = 4; }/* hands up, the mic too, at the top of a phrase */
        else if (loud && e > 0.5 && e < 0.78 && S.bar % 16 >= 13) { clip = 'clap'; per = 1; }/* getting the crowd to clap along */
        else clip = 'trumpet';/* (both hands on the mic at his mouth) */
        if (rig !== 'piano') { const r = roam('voc', S, dt); if (r) { Wt(r.x, r.z); x = _w2[0]; z = _w2[1]; yaw = RY + r.yaw; if (r.mv && clip !== 'up' && clip !== 'pump') { clip = r.x_ ? clip : 'walk'; if (!r.x_) per = 0; } SPOT_T.voc[0] = r.x; SPOT_T.voc[1] = r.z; } else { SPOT_T.voc[0] = 0; SPOT_T.voc[1] = -1.4; } }
        break;
    }
    if (!K || !K.clips[clip]) clip = rp.o.clip; const dur = K && K.clips[clip] ? K.clips[clip].dur : 1;
    dressPlayer(rp, b);
    b.play(clip, dt, per ? 0 : 1);
    if (per && play) b.t = (ph / per + (rp.role === 'drums' ? 0.5 : 0)) * (clip === 'clap' ? 0.42 : dur);/* beat-locked (not playing: the pose holds where it stopped) */
    if (seat) { if (rp.seatK !== seat) { rp.seatK = seat; rp.seatP = seatAt(b, seat === 1 ? 'drum' : 'piano', x, y, z, yaw, rp.seatP || [0, 0, 0]); } if (rp.seatP) { x = rp.seatP[0]; y = rp.seatP[1]; z = rp.seatP[2]; } } else rp.seatK = 0;
    const cd = Math.hypot(x - cx, y - cy, z - cz), bt = Math.abs(Math.sin(S.bp * PI)), sw = play ? Math.sin(S.tc * 0.5 + i * 1.7) * sway : 0, bob = play && !seat ? bt * 0.02 * e : 0;
    if (!b.show(x, y - bob, z, yaw + sw, Math.min(cd, 74), play && !seat ? 0.05 * e * bt : 0, 0)) continue;/* (cd held under 75 m: performers.js draws the instruments only that close) */
    if (cd < 150 && !FLAT) dressBand(rp, b, seat);/* (flat people: no 3D paint over the picture) */
    if (rp.role === 'voc' && !seat && cd < 160) { b.hand(0, _hp); b.hand(2, _hh); _hh.x += Math.sin(yaw) * 0.22; _hh.z += Math.cos(yaw) * 0.22; _hh.y -= 0.2;/* (2026-12-27: the new, rounder heads) */ _v.subVectors(_hh, _hp); const l = _v.length() || 1; _v.divideScalar(l);
      _q.setFromUnitVectors(_up, _v); _p.copy(_hp).addScaledVector(_v, 0.13); micM.matrix.compose(_p, _q, _s.set(1.35, 1.35, 1.35)); micM.matrixWorldNeedsUpdate = true; micM.visible = true; } }
  ACC.end(); return true;
}

// ---------------------------------------------------------------- per frame
let lastTc = -1;
export function updateFestival(dt) {
  if (!ready) { if (!camera) return; try { build(); } catch (e) { FEST.err = String(e && e.stack || e); console.error('[festival] build failed:', e); ready = 'failed'; } }
  if (ready === 'failed') return;
  const tA = performance.now();
  T += dt;
  updateSound(dt); analyse(dt);
  const d = Math.hypot(camera.position.x - O[0], camera.position.z - O[1]);
  const S = showState(dt);
  // the timed effects fire as the concert passes them (also when nobody's near: the show goes on)
  if (lastTc >= 0 && S.tc >= lastTc && S.tc - lastTc < 2) for (const g of TRIG) if (g.t > lastTc && g.t <= S.tc) { if (g.k === 'confetti') fireConfetti(); else fireFireworks(S.pal, g.t > 3900); }
  lastTc = S.tc;
  /* the light show is for the grounds and the streets round them: full to 250 m, gone by 340 (fireworks carry to ~500); past 620 m nothing of it runs */
  VK = clamp((340 - d) / 90, 0, 1); BK = VK * skyDark(); FK = clamp((560 - d) / 100, 0, 1);
  const on = d < 620; if (on !== vis) { vis = on; for (const o of [beams, lasers, heads, scr, kin, MAND.mesh]) if (o) o.visible = on; if (!on) { updateRealBand(dt, S, 1e9); glows.begin(); glows.end(); hazeP.begin(); hazeP.end(); wbB.pts.visible = false; wbPts.begin(); wbPts.end(); wbDot.begin(); wbDot.end(); fwP.begin(); fwP.end(); bulbP.begin(); bulbP.end(); puffP.begin(); puffP.end(); } }/* (leaving: nothing of the show stays drawn) */
  if (REAL.on && d >= 600 && REAL.vis) { REAL.vis = false; for (const p of crowd) p.bd.hide(); }/* (the real fans leave the herds when the lot is out of sight) */
  if (!on) { updatePlus(dt, T, S, d); const cv = d < 700; for (const m of crowdBodies) m.visible = cv && !REAL.on; if (armMesh) armMesh.visible = cv && !REAL.on; for (const f of band) f.root.visible = d < 500 && !BANDON; return; }/* (the crowd's own 700 m rule kept while the show sleeps: they were left as they were on the way out, so a visit to the grounds left 1 200 people, ~1.4 M triangles and 14 draws, drawn from anywhere in town) */
  const near = d < 260;
  glows.begin(); hazeP.begin(); wbPts.begin(); wbDot.begin(); fwP.begin(); puffP.begin();
  const PR = FEST.prof, t1 = PR ? performance.now() : 0; updateRig(S, S.tc, near);
  const t2 = PR ? performance.now() : 0; updateEffects(dt, S, T);
  const t3 = PR ? performance.now() : 0; let t4 = t3; if (d < 420) { if (!updateRealBand(dt, S, d)) updateBand(dt, T, S); t4 = PR ? performance.now() : 0; updateCrowd(dt, T, S); } else { updateRealBand(dt, S, d); t4 = PR ? performance.now() : 0; if (d < 600) updateCrowd(dt, T, S); }/* (2026-12-01: the fans are drawn all the way to 600 m, where they leave the herds: from 420 to 600 they were frozen on the way out and missing on the way in) */
  if (PR) { const t5 = performance.now(); PR.pre = (PR.pre || 0) + t1 - tA; PR.rig = (PR.rig || 0) + t2 - t1; PR.fx = (PR.fx || 0) + t3 - t2; PR.band = (PR.band || 0) + t4 - t3; PR.crowd = (PR.crowd || 0) + t5 - t4; PR.n = (PR.n || 0) + 1; }/* (FEST.prof = {}: where the show's frame goes) */
  updatePlus(dt, T, S, d);
  bulbP.begin(); if (near) { for (const b of LBUL) bulbP.push(b[0], b[1], b[2], 0.6, 1, 0.74, 0.4, 0.95); for (const f of FLOOD) bulbP.push(f[0], f[1], f[2], 1.5, 1, 0.97, 0.9, 0.8); } bulbP.end();/* string bulbs and floodlights round the grounds */
  { Wt(SOC_C[0], SOC_C[1]); updateSoccer(dt, Math.hypot(camera.position.x - _w2[0], camera.position.z - _w2[1]) < 200); }
  glows.end(); hazeP.end(); wbPts.end(); wbDot.end(); wbB.pts.visible = true; wbB.flush(); fwP.end(); puffP.end();
  FEST.ms = (FEST.ms || 0) * 0.95 + (performance.now() - tA) * 0.05;
  const cv = d < 700; for (const m of crowdBodies) m.visible = cv && !REAL.on; if (armMesh) armMesh.visible = cv && !REAL.on; for (const f of band) f.root.visible = d < 500 && !BANDON;
}
export { figure, signCanvas, posterCanvas, canvasTex, guitar, strap };/* (the events round town borrow the festival's people and signs) */
