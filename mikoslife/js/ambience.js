// ============================================================================
//  Location ambience: long recorded beds (your audio files) crossfaded by where
//  Miko stands, using the sound map from world.js (soundProbe). Drop files into
//  audio/ambience/ named after a bed (e.g. park.mp3) — they're found on load.
//  Beds without a file fall back to the built-in synthesized layers.
// ============================================================================
import { list as listMedia } from './media.js';
import { AU, sfx } from './audio.js';
import { S } from './core.js';
import { soundProbe, SOUND_BEDS, nearestSeg, WATER, zoneAt } from './world.js';
import { emit as sigEmit } from './signals.js';/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") */

/* the loudness of the old town, after the acoustic survey the owner gave (Old Port & Cité du Multimédia sound map):
   arterial traffic on McGill, Saint-Antoine and Berri is the loudest (72–82 dBA), Rue de la Commune and Saint-Paul are busy corridors,
   Notre-Dame, Saint-Jacques and the Cité du Multimédia are moderate, the little streets and courtyards between are quiet, and the
   riverfront and the Clock Tower pier are calm. 0 = calm … 1 = extreme */
const LOUD_ROADS = [[/^(Rue McGill|Rue Saint-Antoine|Rue Berri|Boulevard Ville-Marie|Autoroute)/, 1, 85], [/^(Boulevard René-Lévesque|Boulevard Saint-Laurent|Avenue Viger|Boulevard Robert-Bourassa|Rue University)/, 0.85, 70, 1],/* (2026-11-30: the downtown arteries past the survey's edge, a little under McGill; downtown only: Saint-Laurent's last blocks in the old town stay quiet) */ [/^(Rue de la Commune|Rue Saint-Paul|Place Jacques-Cartier|Rue Bonsecours)/, 0.72, 50], [/^(Rue Notre-Dame|Rue Saint-Jacques|Rue Wellington|Rue Peel|Rue de la Montagne|Rue Duke)/, 0.5, 40]];
function segD(g, x, z) { const dx = g.bx - g.ax, dz = g.bz - g.az, L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / L2)); return Math.hypot(x - g.ax - dx * u, z - g.az - dz * u); }
export function loudAt(x, z, W) {
  let L = 0.22;/* a quiet street of the old town */
  for (const [re, lv, R, dn] of LOUD_ROADS) { const g = nearestSeg(x, z, r => !!r.n && re.test(r.n)); if (!g || (dn && zoneAt((g.ax + g.bx) / 2, (g.az + g.bz) / 2) !== 'down')) continue; const d = segD(g, x, z); if (d < R) L = Math.max(L, lv * (1 - Math.max(0, d - 8) / (R - 8))); }
  if (W) L *= 1 - 0.75 * Math.min(1, (W.water || 0) + (W.open || 0) * 1.2);/* by the river: calm */
  return Math.max(0, Math.min(1, L)); }
/* how each bed follows that loudness: traffic and the city hum swell by the arterials, voices and hooves along the busy corridors;
   water, wind and the park keep their own level */
const LOUD_BED = { city: [0.28, 1.15], traffic: [0.15, 1.5], highway: [0.4, 1.3], cobble: [0.42, 1.2], plaza: [0.6, 1.15], cafe: [0.5, 1.1] };/* (2026-11-30: the low ends down, so a little street off them is really quiet) */
/* the hour (2026-11-30, daytime.js): by day the streets, terraces and squares are busier, by night quieter; the river, the wind and the parks keep theirs */
const DAY_BED = { traffic: [0.6, 1.1], highway: [0.75, 1.05], cobble: [0.55, 1.1], plaza: [0.5, 1.15], cafe: [0.75, 1.0], fair: [0.85, 1.0], city: [1.0, 0.9] };
function todBed(id) { const d = DAY_BED[id]; if (!d) return 1; const k = AU.dayK ?? 0; return d[0] + (d[1] - d[0]) * k; }
/* the nearest point of the loudest roads (the arterials): where audio.js puts the sirens and the horns, never in a lane */
function artAt(x, z) { const g = nearestSeg(x, z, r => !!r.n && (LOUD_ROADS[0][0].test(r.n) || LOUD_ROADS[1][0].test(r.n))); if (!g || (!LOUD_ROADS[0][0].test(g.r.n) && zoneAt((g.ax + g.bx) / 2, (g.az + g.bz) / 2) !== 'down')) return null; const px = x - g.ax, pz = z - g.az, u = Math.max(0, Math.min(g.l, px * g.tx + pz * g.tz));
  return { x: g.ax + g.tx * u, z: g.az + g.tz * u, tx: g.tx, tz: g.tz, u, l: g.l, ax: g.ax, az: g.az, d: Math.hypot(px - g.tx * u, pz - g.tz * u), n: g.r.n }; }

export const BED_INFO = {
  city:      { label: 'City night hum',            col: '#5a5a7a', gain: 0.30 },
  highway:   { label: 'Highway / expressway',      col: '#ff5a3a', gain: 0.70 },
  traffic:   { label: 'Street traffic',            col: '#ffa040', gain: 0.55 },
  cobble:    { label: 'Cobblestones: steps & chatter', col: '#e8c070', gain: 0.75 },
  plaza:     { label: 'Squares: crowd & buskers',  col: '#ffe45a', gain: 0.75 },
  cafe:      { label: 'Café terraces',             col: '#ff7ac0', gain: 0.55 },
  park:      { label: 'Parks: birds, crickets, leaves', col: '#4fd070', gain: 0.75 },
  water:     { label: 'River lapping on the quays', col: '#3a86ff', gain: 0.80 },
  open:      { label: 'Open river & wind',         col: '#8ad2ff', gain: 0.70 },
  canal:     { label: 'Lachine Canal & locks',     col: '#22c2b0', gain: 0.75 },
  marina:    { label: 'Marina: rigging & hulls',   col: '#a07aff', gain: 0.75 },
  port:      { label: 'Cruise terminal',           col: '#f4f4f4', gain: 0.70 },
  fair:      { label: 'Old Port fair & Ferris wheel', col: '#ff3cf0', gain: 0.65 },
  underpass: { label: 'Under the overpass',        col: '#9a9a9a', gain: 0.80 },
};
const EXT = /\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i;
/* (2026-12-12, the mix: audio.js) each recording's own loudness (EBU R128, integrated, measured: scratchpad SOUND_MIX.md): they came in from -28 to -14 LUFS,
   so a bed's level said more about its file than its place. Each is brought to -22 (down as far as it needs, up 2 dB at most), then BED_INFO's gain
   and the map do the rest. A new file not listed here plays as it is */
const BED_LUFS = { 'audio/ambience/canal.mp3': -25.4, 'audio/ambience/city.mp3': -20.2, 'audio/ambience/cobble.mp3': -24.7, 'audio/ambience/open.mp3': -14.0, 'audio/ambience/park.mp3': -15.4,
  'audio/ambience/plaza.mp3': -27.7, 'audio/ambience/port.mp3': -23.1, 'audio/ambience/water.mp3': -25.4, 'audio/free/ambience/cafe.m4a': -22.1, 'audio/free/ambience/city.m4a': -21.1,
  'audio/free/ambience/fair.m4a': -22.1, 'audio/free/ambience/highway.m4a': -21.1, 'audio/free/ambience/marina.m4a': -22.5, 'audio/free/ambience/park.m4a': -24.0,
  'audio/free/ambience/traffic.m4a': -21.1, 'audio/free/ambience/underpass.m4a': -21.1, 'audio/free/ambience/plaza.m4a': -18.9 };
const bedTrim = path => { const L = BED_LUFS[path]; return L === undefined ? 1 : Math.max(0.3, Math.min(1.26, Math.pow(10, (-22 - L) / 20))); };
const beds = {};            // id -> { el, g, quiet }
const shots = {};           // one-shot id -> url
let found = false, probeT = 0, W = null, hornT = 40, LOUD = 0.3;
/* the owner's squares recording (plaza) has children's voices in it: it plays on 1 visit in 20, otherwise a real crowd stands in (2026-12-21: audio/free/ambience/plaza,
   a crowd of 50-60 people, BigSoundBank CC0; the synth crowd only if neither is there) */
const RARE = { plaza: 0.05 };
const SYN = { water: 0, traffic: 0, highway: 0, crowd: 0, crickets: 1 };

// what's in audio/ambience/ and audio/oneshots/ (data/media.json, media.js): only files that are here are asked for
async function listDir(dir) { return listMedia(dir).filter(f => EXT.test(f)); }
async function discover() {
  found = true;
  /* the owner's own beds first, then the free ones that ship with the game (audio/free/ambience, CC0 / CC BY: audio/free/CREDITS.md) */
  const files = [...(await listDir('audio/ambience')).map(f => ['audio/ambience/', f]), ...(await listDir('audio/free/ambience')).map(f => ['audio/free/ambience/', f])];
  const bed = (dir, f) => { const el = new Audio(dir + encodeURIComponent(f)); el.loop = true; el.preload = 'metadata'; el.crossOrigin = 'anonymous';
    const src = AU.ctx.createMediaElementSource(el), g = AU.ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(AU.amb); return { el, g, quiet: 99, trim: bedTrim(dir + f) }; };
  for (const [dir, f] of files) { const id = f.replace(EXT, '').toLowerCase(); if (!SOUND_BEDS.includes(id)) continue;
    if (beds[id]) { if (RARE[id] && dir === 'audio/free/ambience/' && !beds[id].alt) beds[id].alt = bed(dir, f); continue; }/* (the free one stands in on the visits the owner's rare one sits out) */
    beds[id] = bed(dir, f); }
  AU.bedRec = beds;/* (audio.js: the always-on synth hum gives way to a recorded city bed) */
  for (const f of await listDir('audio/oneshots')) shots[f.replace(EXT, '').toLowerCase()] = 'audio/oneshots/' + encodeURIComponent(f);
  const ids = Object.keys(beds); console.info('[ambience] recorded beds:', ids.length ? ids.join(', ') : 'none yet (using synthesized layers)', Object.keys(shots).length ? '· one-shots: ' + Object.keys(shots).join(', ') : '');
}
function oneShot(id, fallback, x, z, vol = 0.8) {
  if (!AU.on || AU.held) return;/* (a bare <audio>: past the gate, so it keeps the intro's hold itself) */
  if (shots[id]) { const a = new Audio(shots[id]); a.volume = vol; a.play().catch(() => {}); return; }
  sfx(fallback, x, z);
}

let bedT = 1;
export function updateAmbience(dt, x, z, y) {
  if (!AU.ctx) return;
  if (!found) discover();
  probeT -= dt; const mainCrickets = AU.crickets;
  if (probeT <= 0 || !W) {
    probeT = 0.25; W = soundProbe(x, z, y); LOUD = loudAt(x, z, W);
    // synthesized fallback layers follow the same map, muted wherever a recording covers that sound
    const has = id => !!beds[id] && (!beds[id].off || !!beds[id].alt), v = (...ids) => Math.max(0, ...ids.filter(i => !has(i)).map(i => W[i]));
    AU.water = v('water', 'open', 'canal', 'marina');
    AU.traffic = v('traffic') * 0.6 * (0.35 + 1.4 * LOUD); AU.loud = LOUD; AU.art = artAt(x, z); AU.W = W;
    AU.highway = v('highway');
    AU.crowd = Math.min(1, v('cobble', 'plaza', 'cafe'));
    SYN.crickets = has('park') ? 0 : 1;
    SYN.water = AU.water; SYN.traffic = AU.traffic; SYN.highway = AU.highway; SYN.crowd = AU.crowd;
  }
  /* main.js sets these every frame from its own districts; here, every frame after it, the synthesized layers are put back to the map's,
     so a sound with a recording is never doubled by its synth (the recorded bed wins) */
  AU.water = SYN.water; AU.traffic = SYN.traffic * todBed('traffic'); AU.highway = SYN.highway * todBed('highway'); AU.crowd = SYN.crowd * todBed('plaza'); AU.crickets = SYN.crickets ? mainCrickets : 0;
  // recorded beds: crossfade toward the map weights; keep the total sensible where several overlap
  if ((bedT += dt) >= 0.1) { const dt = bedT; bedT = 0;/* (2026-12-25, the owner: "minimum 60fps") ten times a second: every level eases over 0.8 s, and telling the sound engine sixty times a second cost 2 ms a frame */
  const t = AU.ctx.currentTime; let tot = 0;
  for (const id in beds) tot += W[id] * BED_INFO[id].gain;
  const norm = tot > 1.3 ? 1.3 / tot : 1;
  for (const id in beds) {
    const lb = LOUD_BED[id], b = beds[id]; let target = AU.on ? W[id] * BED_INFO[id].gain * b.trim * norm * (lb ? lb[0] + (lb[1] - lb[0]) * LOUD : 1) * todBed(id) : 0;
    if (id === 'park' && S.dreamOn) target = 0;/* (2026-12-13, the owner: the park's birds not in the dream: dream.js) */
    if (RARE[id] && b.el.src.includes('audio/ambience/')) { if (target > 0.004) { if (b.off === undefined) { b.off = Math.random() >= RARE[id]; probeT = 0; } b.away = 0; } else if ((b.away = (b.away || 0) + dt) > 20) b.off = undefined;/* (a new visit, a new roll) */
      const A = b.alt; if (A) { const at = b.off ? target * A.trim / b.trim : 0; A.g.gain.setTargetAtTime(at, t, 0.8); if (at > 0.004) { A.quiet = 0; if (A.el.paused) { if (isFinite(A.el.duration) && A.el.duration > 30) A.el.currentTime = Math.random() * (A.el.duration - 20); A.el.play().catch(() => {}); } } else if ((A.quiet += dt) > 8 && !A.el.paused) A.el.pause(); }
      if (b.off) target = 0; }
    b.g.gain.setTargetAtTime(target, t, 0.8);
    if (target > 0.004) { b.quiet = 0; if (b.el.paused) { if (isFinite(b.el.duration) && b.el.duration > 30) b.el.currentTime = Math.random() * (b.el.duration - 20); b.el.play().catch(() => {}); } }
    else if ((b.quiet += dt) > 8 && !b.el.paused) b.el.pause();      // silent for a while: stop streaming it
  } }
  // the cruise ship sounds its horn now and then when you're near the terminal
  hornT -= dt; if (W.port > 0.25 && hornT <= 0 && !AU.indoor) { hornT = 70 + Math.random() * 80; let sh = null, sd = 1e9; for (const q of WATER.ships || []) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < sd) { sd = d; sh = q; } }
    if (sh) { sfx('shiphorn', sh[0], sh[1], { range: 600 }); sigEmit('ship_horn', { x: sh[0], z: sh[1], loud: 1, src: 'cruise ship' }); } else oneShot('ship_horn', 'shiphorn', x, z, 0.9 * W.port + 0.1); }/* (Step 4 signals: the horn says so on the bus, from the ship) *//* (from the ship itself, heard across the basin) */
}

// the sound map for the M map: dominant bed per 10 m cell, built in slices so the game never stalls
let SM = null, smBusy = false;
export function soundMapCanvas(MW, MH, X0, Z0, onDone) {
  if (SM) return SM; if (smBusy) return null; smBusy = true;
  const C = 10, w = Math.ceil(MW / C), h = Math.ceil(MH / C), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  const rgb = {}; for (const id in BED_INFO) { const c = BED_INFO[id].col; rgb[id] = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  let j = 0;
  const slice = () => {
    const end = Math.min(h, j + 12);
    for (; j < end; j++) for (let i = 0; i < w; i++) {
      const Wc = soundProbe(X0 + i * C + C / 2, Z0 + j * C + C / 2);
      let best = 'city', bv = 0.22; for (const id of SOUND_BEDS) { if (id === 'city' || id === 'underpass') continue; if (Wc[id] > bv) { bv = Wc[id]; best = id; } }
      const o = (j * w + i) * 4, c = rgb[best]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = best === 'city' ? 40 : Math.round(90 + 140 * Math.min(1, bv));
    }
    g.putImageData(img, 0, 0);
    if (j < h) setTimeout(slice, 0); else { SM = cv; smBusy = false; onDone && onDone(cv); }
  };
  slice(); return null;
}
