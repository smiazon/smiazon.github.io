// ============================================================================
//  The menu (ESC): a slim side panel over the paused town — resume, the map, places found, the six achievements and their
//  badges, the collectibles shelf, the photo album, settings, the keys, the main menu. Every section is a "view" exported
//  from here so the main menu (js/mainmenu.js) shows the very same pages in its own, wider card.
//  And the end credits that play when the 15th place is found: a recap through every pair of glasses, Miko's numbers,
//  his photos, the credits roll, a personal message, then "explore more" or "exit to menu".
// ============================================================================
import { PEOPLE_SETTING } from './chars2d.js';
import { has as hasMedia, list as listMedia } from './media.js';
import { startMenuMusic, stopMenuMusic } from './menumusic.js';/* (2026-12-14, the owner: the ending's guitar, the menu's own) */
import { S, setStyle, compMat, STYLES, RES, setRes, renderFrame } from './core.js';
import { AU, SND_SETTINGS, sfx, tight } from './audio.js';
import { setRadioMute } from './radio.js';
import { heightAt } from './world.js';
import { PLACES, exploreProgress, isFound } from './explore.js';
import { polaroid } from './polaroids.js'; import { mapScrap } from './mapart.js';
import { loreText } from './discovery.js';/* (a found place's story, the same lines as its film) */
import { glassesTitle, wear } from './glasses.js';
import { STATS, ACH, achieved, drawBadge, COLLECTIBLES, collected, ALBUM, deletePhoto } from './progress.js';
import { STORY_VIEW } from './story.js';/* (2026-12-12: the Story page, chapters and what done means) */
import { FPS_SETTING, LOOK_SETTING } from './feel.js'; import { CTL_SETTINGS, bindHTML, bindInit, bindSide, shownKey, flyCaps, padOn, padLabel } from './controls.js';/* (2026-12-12: look speed, invert, run, subtitles, motion, contrast; the keys and the pad's buttons) */
import { GFX_SETTING } from './graphics.js';
import { ALIVE_SETTING } from './signals.js';/* (2026-12-23, Step 4 signals, the owner: "Put invented additions on a separate "Alive" layer I can switch off.") */import { tipsOn, setTipsOn } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) *//* (2026-12-12: High, Balanced, Light) */

// the message at the very end — edit freely
export const CREDITS_MESSAGE = [
  'Hey you.',
  '',
  'Thank you for walking every street of this little city with me,',
  'for the barks, the sniffs, the detours,',
  'and the nights we just sat by the water.',
  '',
  'Montréal is a lot of stone and light.',
  'I will mostly remember who was walking next to me.',
  '',
  "Wherever you go next, I’ll be right beside you, tail going.",
  '',
  'Love,',
  'Miko',
];
// the credits, once: the end roll and the Credits page both read this
export const CREDITS_ROLL = () => [
  ['Starring', ['Miko, an Italian greyhound, as himself']],
  ['Places', PLACES.map(p => p.name)],
  ['On stage tonight', ['Coldplay · Scène Dupré', 'King Krule · Place d\'Armes', 'John Mayer · Rue Saint-Amable', 'Domo · the DIY stage on Rue Bonsecours']],
  ['The city', ['map © OpenStreetMap contributors (ODbL)', 'terrain, shorelines, streets, sidewalks, rail, 3D buildings, heights & tree canopy © Ville de Montréal (CC BY 4.0)', 'aerial photos © Gouvernement du Québec, MRNF Orthomosaïque 2018 (CC BY 4.0)', 'street photos & detections © Mapillary contributors (CC BY-SA 4.0)', 'shops & cafés: Ville de Montréal commercial survey 2025 (CC BY 4.0), Overture Maps Foundation (CDLA Permissive 2.0), Foursquare OS Places (Apache 2.0)', 'public trees, hydrants, parking signs, heritage buildings & murals © Ville de Montréal (CC BY 4.0)', 'BIXI stations © BIXI Montréal open data', 'mural on the Mission Old Brewery by Artducommun (2007), photo © Ville de Montréal, murales (CC BY 4.0)']],
  ['Models and sound', ['tree & prop models: Poly Haven & Quaternius (CC0)', 'cars, boats & sound effects by Kenney (CC0)', '“Bicycle” by jeremy, “Parasol”, “Bass Guitar” & “Bass Speakers” by Zsky', '“Full Drum Kit” by Batoski · “Electric guitar”, “Piano” & “Guitar Amp” by Poly by Google', '“Floor Monitor” by Peter Simcoe (poly.pizza, CC BY 3.0)', 'people, pigeons, a Shiba, a rat & a raccoon by Quaternius (CC0)', '“Seagull”, “Flying seagull”, “Squirrel” & “Duck” by Poly by Google (poly.pizza, CC BY 3.0)']],
  ['Walls and posters', ['the Starry night sky: “Wheat Field with Cypresses”, Vincent van Gogh, 1889 · The Metropolitan Museum of Art (Wikimedia Commons, public domain)', '“Galga” mural by Ducen, València 2018 · photo Joanbanjo (Wikimedia Commons, CC BY-SA 4.0)', 'gig posters on the Rue Bonsecours wall, via Wikimedia Commons: Bistro de Paris punk night (CC BY-SA) · Vision Éternel & Kailash flyers by Alexander Julien (CC BY 2.0) · Big Black at the Jockey Club by Steve Albini (public domain) · ABC No Rio, Hüsker Dü at Goofy’s (CC BY-SA 4.0) · Radiohead silkscreen by Bainbridgeone (CC BY-SA 4.0) · Arctic Monkeys by Todd Slater (CC BY-SA 3.0) · Federal Music Project by Anthony Velonis, WPA (public domain) · Jardin Guilbault, Montréal 1863 (BAnQ, public domain)']],
  ['Field recordings', ['city, river, harbour, bells, horses, birds & Miko’s bark: BBC Sound Effects (bbc.co.uk, RemArc licence)', '“Parisian” Kevin MacLeod (incompetech.com), CC BY 4.0', 'Great Horned Owl XC450919 by Michael & Katie LaTour (xeno-canto, CC BY-SA 4.0)', 'Siamese cat meow by freemaster2 (Wikimedia Commons, CC0)', '“MR-73 depart Metro de Montreal” by Calvin411 (Wikimedia Commons, CC BY-SA 4.0)', 'Grey squirrel, British Library wildlife recording (Wikimedia Commons, CC BY-SA 4.0)', '“Wurstelprater Wien 2024 Sombrero Karusell” by DrTrumpet (Wikimedia Commons, CC BY-SA 4.0)', 'level crossing bell (“Il segnale acustico di un passaggio a livello automatico”) by VincentLR (Wikimedia Commons, CC BY-SA 4.0)', '“Baby Raccoon Chatter” by jnargus (Wikimedia Commons, CC BY 3.0)', '“Pig grunt” by erdie (Wikimedia Commons, CC BY 3.0)', 'motorboat Tähti (1922) by Work With Sounds / Werstas (Wikimedia Commons, CC BY 4.0)', 'Quadrille “Laurier”, 6e partie (c. 1927), Isidore Soucy, fiddle (Wikimedia Commons, public domain)', 'common loons, Yellowstone sound library, NPS (public domain) · police siren by lezer (public domain) · an old dog’s sigh by soerena (pdsounds.org, public domain) · a wolf’s howl, US Fish and Wildlife Service (public domain) · jet airliner overhead by Jud McCranie (Wikimedia Commons, CC BY-SA 4.0)', 'more recordings by Joseph Sardin (BigSoundBank, CC0) and Kenney (CC0) · instruments from VCSL, VSCO 2 CE & Virtuosity Drums by Versilian Studios & Karoryfer Samples (CC0)']],
  ['Made with', ['three.js · a lot of walking · a lot of love']],
];

const M = { open: false, view: null, fly: null, onOpen: null };
S.menuOpen = false;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtDate = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const fmtDur = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : `${m} min`; };
const LS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const playing = () => document.body.classList.contains('playing');

// ---------------------------------------------------------------- settings: the same switches as the keys (N R G U H), as rows
/* weather and grain are read from storage on the first frame (main.js); if the menu gets there first, it does the same read */
function wxReady() { if (S.weather !== undefined) return; try { S.weather = 'clear'; S.grain = localStorage.getItem('miko.grain') === '1'; } catch (e) { S.weather = 'clear'; } compMat.uniforms.grain.value = S.grain ? 1 : 0; S.rainAmt = 0; }
const intro = () => document.getElementById('introMusic');
/* before the game starts, "sound" is the intro film's music; after, the whole mix. Turning it on in the main menu carries into the game */
const soundOn = () => { const im = intro(); return playing() || !im ? !!AU.on : !im.muted; };
function setSound(on) { AU.on = on; if (AU.master) AU.master.gain.value = on ? 0.9 : 0; setRadioMute(!on);
  const im = intro(); if (im) { im.muted = !on; if (on && im.paused && !playing()) im.play().catch(() => {}); } LS('miko.introSound', on ? '1' : '0'); LS('miko.sound', on ? '1' : '0'); }
export const SETTINGS = [
  { id: 'sound', name: 'Sound', key: 'N', vals: [false, true], lab: v => v ? 'On' : 'Off', get: soundOn, set: setSound },
  ...SND_SETTINGS,/* (2026-12-12: Master, Music and radio, Effects, Ambience: audio.js, kept in miko.mix) */
  GFX_SETTING,/* (2026-12-22: in three groups, Sound, Picture and Play; each h heads the rows after it) */
  { id: 'picture', name: 'Sharpness', key: '', vals: ['quality', 'balanced', 'fps'], lab: v => v === 'quality' ? 'Full' : v === 'fps' ? 'Low, smoother' : 'Medium'/* (never the Graphics row's Balanced) */, get: () => RES.key, set: v => { setRes(v); LS('miko.picture', v); } },
  FPS_SETTING,/* (2026-12-29, the owner: "start at 30fps but have a switch to 60fps in settings": feel.js) */
  { id: 'grain', name: 'Film grain', key: 'G', vals: [false, true], lab: v => v ? 'On' : 'Off', get: () => { wxReady(); return !!S.grain; }, set: v => { wxReady(); S.grain = v; compMat.uniforms.grain.value = v ? 1 : 0; LS('miko.grain', v ? '1' : '0'); } },
  PEOPLE_SETTING,/* (2026-12-28, the owner: "can we have two versions? one with the current character npc, another one with more 16-32 and 64 bit looking bit character style": chars2d.js, pixel2d.js) */
  { id: 'fpv', name: 'Camera', key: 'U', vals: [false, true], lab: v => v ? "Miko's eyes" : 'Behind Miko', get: () => !!S.fpv, set: v => { S.fpv = v; LS('miko.fpv', v ? '1' : '0'); } },
  { id: 'hud', name: 'HUD', key: 'H', vals: ['auto', 'all', 'off'], lab: v => ({ auto: 'When needed', all: 'Always', off: 'Hidden' })[v], get: () => S.hud === false ? 'off' : S.hudAll ? 'all' : 'auto', set: v => { S.hud = v !== 'off'; if (S.hud) { S.hudAll = v === 'all'; LS('miko.hudAll', S.hudAll ? '1' : '0'); } document.body.classList.toggle('nohud', !S.hud); } },/* (2026-12-22: the mini map, the street's name and the quest's note come when they matter and rest while she walks: hud.js) */
  { id: 'tips', name: 'Tips', key: '', vals: [true, false], lab: v => v ? 'On' : 'Off', get: tipsOn, set: setTipsOn },/* (2026-12-13, the owner: learn-by-doing tips) a setting: kept by New game */
  ALIVE_SETTING,/* (Step 4 signals: the Alive layer, on or off, kept in miko.alive: a setting) */
  ...CTL_SETTINGS.map(s => s.id === 'look' ? LOOK_SETTING : s),/* (2026-12-29, the owner: "have sensitivity bar control": feel.js) */
];
const HEADS = { sound: 'Sound', graphics: 'Picture', fpv: 'Play' };
export function stepSetting(id, d = 1) { const s = SETTINGS.find(q => q.id === id); if (!s) return; const n = s.vals.length, i = Math.max(0, s.vals.indexOf(s.get())); s.set(s.vals[s.stop ? Math.max(0, Math.min(n - 1, i + d)) : (i + d + n) % n]); }/* (stop: a level stops at its ends, no wrap from loud to silent) */
/* (2026-12-29, the owner: "have sensitivity bar control") a bar can be taken by the mouse or a finger and slid: the levels and the sensitivity (their line: mainmenu.js inkSlide) */
function slideBars(body) { if (body._slides) return; body._slides = true; let cur = null;
  const to = e => { const r = cur.el.getBoundingClientRect(), V = cur.s.vals, k = Math.max(0, Math.min(1, ((e.clientX - r.left) / Math.max(1, r.width) - 0.04) / 0.92)), v = V[Math.round(k * (V.length - 1))]; if (v !== cur.s.get()) { cur.s.set(v); uiSnd('move'); paintSettings(body); } };
  body.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('.islide'), row = el && el.closest('.set'), s = row && SETTINGS.find(q => q.id === row.dataset.set); if (!s) return; e.preventDefault(); cur = { el, s }; to(e); });
  addEventListener('pointermove', e => { if (cur) to(e); }); for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => { cur = null; }); }
function paintSettings(body) { body.querySelectorAll('.set').forEach(b => { const s = SETTINGS.find(q => q.id === b.dataset.set), v = s.get();
  b.querySelector('.val b').textContent = s.lab(v); const sw = b.querySelector('.sw'); if (sw) sw.classList.toggle('on', !!v); b.setAttribute('aria-label', `${s.name}: ${s.lab(v)}`); }); }

// ---------------------------------------------------------------- the views (each one: a title, a line under it, a body)
/* Controls: every key as it is, by where it works (2026-11-28 audit). One key, one meaning where it can: X does the thing in front
   of Miko and, in the flat, leaves it again (C is its main action there: the TV on and off), Enter confirms in a list, C leaves a moment out in town (a ride, the telescope), Esc is the menu and backs out of a page */
/* (2026-12-22: the rows above it already list walk, run, use, bark, the bag... each with its key; this list only holds what they don't) */
/* (under a thumb: the gestures first, no button names it already shows) */
const TOUCH_KEYS = `<div class="keys tk">${[['Left side', 'walk, push further to run'], ['Right side', 'look around'], ['Pinch', 'camera nearer, further'], ['Mini map', 'open the map'], ['More', 'glasses, radio, home, tool in hand']].map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join('')}</div>`;
const KEYS = [
  ['Also', [['↑ ↓ ← →', 'walk'], ['+ · −', 'camera nearer · further'], ['L', 'telescope'], ['N', 'sound'], ['G', 'film grain, hands empty'], ['H', 'hide HUD'], ['.', 'drawn or pixel characters'], ['ESC', 'menu · back'], ['SIT', 'hold to fly', () => S.canFly || S.dev]]],
  ['Tools', [['SPACE + A … K', 'recorder'], ['A … K', 'pocket synth']]],/* (2026-12-13, the owner: inventory.js) */
  ['Glasses and radio', [['← → · ENTER', 'choose a pair'], ['P', 'next pair'], ['SHIFT + P', 'flip a look'], ['R', 'radio'], ['1 · 2 · 3', 'stations'], ['0', 'radio off'], ['+ · −', 'radio volume']]],
  ['At home', [['X', 'watch TV · leave'], ['C', 'TV on · off'], ['← →', 'channel'], ['↑ ↓', 'TV volume'], ['F', 'full screen'], ['ENTER', 'turn on Limitless'], ['O', 'menu, in its games'], ['ESC', 'hold to turn it off']]],
  ['Map', [['ENTER', 'waypoint'], ['+ · −', 'zoom'], ['0', 'Miko'], ['B', 'sound map']]],
];
const chips = k => k.split(' · ').map(x => `<span>${x.split(' + ').map(y => `<kbd data-k="${y}">${shownKey(y)}</kbd>`).join('')}</span>`).join('');/* (a key you changed shows as yours) *//* (' · ' between choices, ' + ' held together) */
const gifts = () => (STATS.gifts || []).map(g => ({ smoke: 'a smoke bomb', crane: 'a paper crane', flies: 'a jar of fireflies', map: 'a secret map', spark: 'a shuriken sparkler', fortune: 'a fortune scroll', boom: 'pocket fireworks' }[g] || g));
const achN = () => ACH.filter(a => achieved(a.id)).length;
export const VIEWS = {
  places: { title: 'Places', sub: () => '',
    html: () => `<div class="plist">${PLACES.map((p, i) => { const f = isFound(p.id);
      return `<div class="pl ${f ? 'f' : ''}"><div>${f ? `<div class="nm">${esc(p.name)}</div><div class="ds">${esc(p.sub)}</div>${glassesTitle(p.g) ? `<div class="gl">${esc(glassesTitle(p.g))}</div>` : ''}${loreText(p.id) ? `<div class="lo">${esc(loreText(p.id))}</div>` : ''}` : `<div class="ds"><i>${esc(p.teaser)}</i></div>`}</div></div>`; }).join('')}</div>` },
  ach: { title: 'Achievements', sub: () => '',
    html: () => { const pr = exploreProgress(), st = [[`${pr.found}<small>/${pr.total}</small>`, 'places'], [`${achN()}<small>/${ACH.length}</small>`, 'pins'], [(STATS.dist / 1000).toFixed(1) + '<small>km</small>', 'walked'], [fmtDur(STATS.time || 0).replace(/ (h|min)/g, '<small>$1</small>'), 'time'], [`${STATS.barks || 0}`, 'barks'], [`${ALBUM.length}`, 'photos']];
      return `<div class="stats">${st.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div><div class="achs">${ACH.map(a => `<div class="ach ${achieved(a.id) ? 'on' : ''}" data-a="${a.id}"><canvas width="176" height="176"></canvas><div class="nm">${esc(a.name)}</div><div class="ds">${esc(a.desc)}</div><div class="dt">${achieved(a.id) ? fmtDate(STATS.ach[a.id]) : ''}</div></div>`).join('')}</div>`; },
    init: body => body.querySelectorAll('.ach').forEach(d => { const a = ACH.find(q => q.id === d.dataset.a); drawBadge(d.querySelector('canvas'), a, achieved(a.id)); }) },
  col: { title: 'Collectibles', sub: () => 'six little things hidden around town',
    html: () => `<div class="cols">${COLLECTIBLES.map(c => `<div class="colb ${collected(c.id) ? 'on' : ''}">${collected(c.id) ? `<b>★</b><span>${esc(c.name)}</span>` : `<b>?</b><span>${esc(c.hint)}</span>`}</div>`).join('')}</div>`
      + (gifts().length ? `<h3>Gifts from the ninja</h3><div class="note">${gifts().map(esc).join(' · ')}</div>` : '') },/* (no hint at the alley: it is walled up, 2026-12-12) */
  /* (2026-12-26, the owner's story brief: "an optional Map Scrapbook") the places as Miko's book of them: the polaroid of the three of them, a scrap of the map with the
     cardboard arrow, and what the place really is. The ones not found: four empty photo corners and their whisper */
  scrap: { title: 'Scrapbook', sub: () => '',
    html: () => { const all = !!(window.__mikoDev && window.__mikoDev.places), L = [...STATS.found.map(f => PLACES.find(p => p.id === f.id)).filter(p => p && isFound(p.id)), ...PLACES.filter(p => isFound(p.id) && !STATS.found.some(f => f.id === p.id))], rest = PLACES.filter(p => !isFound(p.id)), F = all ? PLACES : L;
      const page = (p, i) => { const fd = STATS.found.find(q => q.id === p.id); return `<article class="sb ${i % 2 ? 'r' : ''}" data-nav tabindex="-1" data-p="${p.id}" style="--t:${((i * 37) % 7) - 3}deg;--u:${((i * 53) % 9) - 4}deg"><div class="pics"><canvas class="scr" width="420" height="380"></canvas><figure class="pola"><img src="${polaroid(p.id)}" alt=""><figcaption>${fd ? fmtDate(fd.t) : ''}</figcaption><i class="tape"></i></figure></div><div class="tx"><h4>${esc(p.name)}</h4><p>${esc(loreText(p.id))}</p></div></article>`; };
      return `<div class="sbook">${F.map(page).join('')}${all ? '' : `<div class="empties">${rest.map(p => `<div class="em"><b></b><span>${esc(p.teaser)}</span></div>`).join('')}</div>`}</div>`; },
    init: body => { body.querySelectorAll('.sb').forEach(a => { const p = PLACES.find(q => q.id === a.dataset.p), c = a.querySelector('.scr'), im = a.querySelector('img'); im.onerror = () => { im.style.visibility = 'hidden'; }; if (p) mapScrap(c, p.x, p.z, 230, () => c.classList.add('on')); }); } },
  album: { title: 'Photo album', sub: () => '',
    html: () => ALBUM.length ? `<div class="album">${ALBUM.map((p, i) => `<figure data-nav data-i="${i}" tabindex="-1"><img src="${p.img}" alt=""><figcaption>${p.where ? esc(p.where) + ' · ' : ''}${fmtDate(p.t)}</figcaption></figure>`).join('')}</div>` : `<div class="empty">No photos yet</div>`,
    init: body => { body.querySelectorAll('figure').forEach(f => f.onclick = () => openPhoto(+f.dataset.i, () => refill(body))); } },
  settings: { title: 'Settings', sub: () => '',
    html: () => `<div class="sets">${SETTINGS.filter(s => !s.when || s.when()).map(s => `${HEADS[s.id] ? `<h3>${HEADS[s.id]}</h3>` : ''}<button class="set" data-nav data-set="${s.id}"><span class="nm">${s.name}</span><span class="val">${s.vals.length === 2 ? '<span class="sw"></span>' : '<i class="ar">‹</i>'}<b></b>${s.vals.length === 2 ? '' : '<i class="ar">›</i>'}</span></button>`).join('')}</div>`,
    init: body => { body.querySelectorAll('.set').forEach(b => b.onclick = e => { if (e && e.target.closest && e.target.closest('.islide')) return; const ar = e && e.target.closest && e.target.closest('.ar'); stepSetting(b.dataset.set, ar && ar.textContent === '‹' ? -1 : 1); paintSettings(body); });/* (the ‹ arrow by mouse: one step down) */ paintSettings(body); slideBars(body); },
    side: (body, item, d) => { if (item && item.dataset.set) { stepSetting(item.dataset.set, d); paintSettings(body); return true; } return false; } },
  keys: { title: 'Controls', sub: () => '',/* (first the actions, each with its key and its pad button: Enter or a click to change one, left and right for which) */
    init: bindInit, side: bindSide,
    html: () => (document.documentElement.classList.contains('touch') ? TOUCH_KEYS + '<h3>Keyboard and pad</h3>' : '') + bindHTML() + KEYS.map(([h, L]) => `<h3>${h}</h3><div class="keys">${L.filter(r => !r[2] || r[2]()).map(([k, v]) => `<b>${chips(k)}</b><span>${v}</span>`).join('')}</div>`).join('') },
  credits: { title: 'Credits', sub: () => '',
    html: () => `<div class="cred">${CREDITS_ROLL().map(([h, l]) => `<h3>${esc(h)}</h3>${l.map(x => `<p>${esc(x)}</p>`).join('')}`).join('')}<h3>Thank you</h3></div>` },
};
/* fill a container with a view; the container remembers which, so the album can redraw itself after a delete */
export function fillView(name, body) { const v = VIEWS[name]; if (!v) return null; body.dataset.view = name; body.classList.add('mkv'); body.innerHTML = v.html(); if (v.init) v.init(body); body.scrollTop = 0; return v; }
function refill(body) { if (body.dataset.view) fillView(body.dataset.view, body); }
/* ←/→ inside a view: settings change their value; anything else says no and the caller decides (back / switch tab) */
export const viewSide = (body, item, d) => { const v = VIEWS[body.dataset.view]; return !!(v && v.side && v.side(body, item, d)); };

// ---------------------------------------------------------------- keyboard: one tiny "selection over [data-nav] items" helper, shared
/* (not scrollIntoView: on a panel still sliding in from off-screen it would scroll the page itself sideways) */
function reveal(b) { for (let p = b.parentElement; p && p !== document.body; p = p.parentElement) { if (p.scrollHeight <= p.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(p).overflowY)) continue;
  const r = b.getBoundingClientRect(), q = p.getBoundingClientRect(); if (r.top < q.top) p.scrollTop -= q.top - r.top + 8; else if (r.bottom > q.bottom) p.scrollTop += r.bottom - q.bottom + 8; return; } }
export function makeNav(rootFn, o = {}) {
  const N = { i: 0 };
  N.items = () => { const r = rootFn(); return r ? [...r.querySelectorAll('[data-nav]')].filter(b => !b.hidden && b.offsetParent !== null) : []; };
  N.paint = scroll => { const it = N.items(); N.i = Math.max(0, Math.min(it.length - 1, N.i)); it.forEach((b, k) => b.classList.toggle('sel', k === N.i)); if (scroll && it[N.i]) reveal(it[N.i]); if (o.mark) placeMark(it[N.i]); };
  N.move = d => { const n = N.items().length; if (!n) return false; N.i = (N.i + d + n) % n; N.paint(true); uiSnd('move'); return true; };
  N.cur = () => N.items()[N.i];
  N.hover = root => root.addEventListener('mousemove', e => { const b = e.target.closest && e.target.closest('[data-nav]'); if (!b) return; const k = N.items().indexOf(b); if (k >= 0 && k !== N.i) { N.i = k; N.paint(); } });
  return N;
}

/* the chosen line's marker (2026-12-12): one inked swash under the words, in the pair's ink. It slides to the next line and is drawn again
   there (a quick wipe from the left). It lives in the list itself, so it scrolls with it; its look is index.html <style id="aaa"> */
const MARK = '<svg viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 7.6C14 5.4 30 4.6 48 5.1C66 5.5 86 4.2 104 4.6C110 4.7 115 5.3 118 6.2C116 7.5 111 8.1 104 8.3C86 8.7 68 9.2 50 8.9C32 8.6 16 9.4 4 9.8C2.4 9.6 1.6 8.6 2 7.6Z"/></svg>';
function labelBox(b) {/* the words of a line (its first text), relative to the line's list */
  const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() && !n.parentElement.closest('small,em,kbd,.mkmark') ? 1 : 3 }), t = w.nextNode(); if (!t) return null;
  const r = document.createRange(); r.selectNodeContents(t); const q = r.getBoundingClientRect(), p = b.parentElement.getBoundingClientRect(); return { x: q.left - p.left + b.parentElement.scrollLeft, y: q.bottom - p.top + b.parentElement.scrollTop, w: q.width };
}
function placeMark(b) {
  if (!b || !b.parentElement) return; const host = b.parentElement; let m = host.querySelector(':scope>.mkmark'); if (!m) { m = document.createElement('i'); m.className = 'mkmark'; m.innerHTML = MARK; host.appendChild(m); }
  const L = labelBox(b); if (!L || !L.w) return; const x = Math.round(L.x - 3), y = Math.round(L.y - 5), w = Math.round(L.w + 6);
  if (m._k === x + ',' + y + ',' + w) return; const first = m._k === undefined; m._k = x + ',' + y + ',' + w;
  m.style.width = w + 'px'; m.style.transform = `translate(${x}px,${y}px)`; if (first) return; m.classList.remove('draw'); void m.offsetWidth; m.classList.add('draw');
}
/* the UI's own sounds (2026-12-12): paper and pencil, made here (no files), quiet, and only when the sound is on */
let UA = null, UN = null;
/* (2026-12-21: real paper and pencil now, the free takes, BigSoundBank CC0: a page's edge flicked, a pencil tick, a sheet let go, a page turned. Decoded in the
   menus' own context, so they work before the game's sound starts; the made strokes below while they load, or if they aren't here) */
const UI_REC = { move: ['flick', 0.06], ok: ['pencil', 0.1], back: ['paper', 0.05], open: ['page', 0.06] }, UB = {};
function uiBuf(n) { if (UB[n]) return UB[n].b; UB[n] = { b: null }; const L = listMedia('audio/free/sfx').filter(f => f.replace(/\.\w+$/, '').replace(/[_-]\d+$/, '') === n); if (!L.length) return null;
  Promise.all(L.map(f => fetch('audio/free/sfx/' + encodeURIComponent(f)).then(r => r.ok ? r.arrayBuffer() : null).then(a => a && UA.decodeAudioData(a)).then(b => b && tight(b, UA)).catch(() => null))).then(B => { B = B.filter(Boolean); if (B.length) UB[n].b = B; }); return null; }
export function uiSnd(k) {
  try { if (!soundOn()) return; if (!UA) { UA = new (window.AudioContext || window.webkitAudioContext)(); const n = UA.sampleRate * 0.4 | 0, b = UA.createBuffer(1, n, UA.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; UN = b; }
    if (UA.state === 'suspended') UA.resume(); const t = UA.currentTime + 0.005;
    for (const q in UI_REC) uiBuf(UI_REC[q][0]); const R = UI_REC[k], B = R && uiBuf(R[0]);
    if (B) { const s = UA.createBufferSource(), a = UA.createGain(); s.buffer = B[Math.random() * B.length | 0]; s.playbackRate.value = 1 + (Math.random() - 0.5) * 0.06; a.gain.value = R[1] * (AU.uiK ?? 1); s.connect(a).connect(UA.destination); s.start(t); return; }
    const stroke = (at, dur, f0, f1, g, q = 1.4) => { const s = UA.createBufferSource(), f = UA.createBiquadFilter(), a = UA.createGain(); s.buffer = UN; f.type = 'bandpass'; f.Q.value = q;
      f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + dur); a.gain.setValueAtTime(0.0001, at); a.gain.exponentialRampToValueAtTime(Math.max(1e-4, g * (AU.uiK ?? 1)), at + Math.min(0.012, dur / 3));/* (AU.uiK: the Master and Effects levels, audio.js) */ a.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      s.connect(f).connect(a).connect(UA.destination); s.start(at, Math.random() * 0.3); s.stop(at + dur + 0.02); };
    if (k === 'move') stroke(t, 0.045, 3400, 2600, 0.035, 2.2);/* a page edge under the thumb */
    else if (k === 'ok') { stroke(t, 0.07, 1900, 3200, 0.05); stroke(t + 0.075, 0.11, 2600, 1500, 0.04); }/* a quick pencil tick */
    else if (k === 'back') stroke(t, 0.12, 2400, 900, 0.035, 1.1);/* a page let go */
    else if (k === 'open') { stroke(t, 0.22, 700, 2200, 0.03, 0.8); }/* a page turned */
  } catch (e) {}
}

// ---------------------------------------------------------------- the photo lightbox (its own layer: both menus open it)
const lb = document.createElement('div'); lb.id = 'mkphoto'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Photo');
lb.innerHTML = `<img alt=""><div class="cap"></div><div class="lbb"><button class="prev mk-btn" aria-label="previous photo">←</button><a class="dl mk-btn" download="miko-photo.jpg">Save</a><button class="del mk-btn">Delete</button><button class="cl mk-btn">Close</button><button class="next mk-btn" aria-label="next photo">→</button></div>`;
document.body.appendChild(lb);
const LB = { i: -1, after: null, armed: false };
export function openPhoto(i, after) { const p = ALBUM[i]; if (!p) return closePhoto(); LB.i = i; if (after) LB.after = after; LB.armed = false; lb.querySelector('img').src = p.img; lb.querySelector('.dl').href = p.img;
  lb.querySelector('.cap').textContent = `${p.where ? p.where + ' · ' : ''}${fmtDate(p.t)} · ${i + 1} / ${ALBUM.length}`; lb.querySelector('.del').textContent = 'Delete'; lb.classList.add('on'); }
export function closePhoto() { lb.classList.remove('on'); LB.i = -1; }
export const photoOpen = () => lb.classList.contains('on');
export function photoKey(e) {/* the lightbox's keys, whichever menu is underneath */
  if (e.code === 'Escape' || e.code === 'Backspace') closePhoto(); else if (e.code === 'ArrowLeft' || e.code === 'KeyA') openPhoto(Math.max(0, LB.i - 1)); else if (e.code === 'ArrowRight' || e.code === 'KeyD') openPhoto(Math.min(ALBUM.length - 1, LB.i + 1)); }
lb.querySelector('.cl').onclick = closePhoto;
lb.querySelector('.prev').onclick = () => openPhoto(Math.max(0, LB.i - 1));
lb.querySelector('.next').onclick = () => openPhoto(Math.min(ALBUM.length - 1, LB.i + 1));
lb.querySelector('.del').onclick = () => { if (LB.i < 0) return; if (!LB.armed) { LB.armed = true; lb.querySelector('.del').textContent = 'Confirm delete'; return; }/* (a photo is gone for good: one more click) */
  deletePhoto(LB.i); closePhoto(); if (LB.after) LB.after(); };
lb.addEventListener('click', e => { if (e.target === lb) closePhoto(); });

// ---------------------------------------------------------------- the side panel
const ROOT = [['resume', 'Resume'], ['map', 'Map', 'M'], ['-'], ['story', 'Story'], ['carnet', 'Carnet'], ['-'], ['settings', 'Settings'], ['keys', 'Controls'], ['-'], ['stuck', 'Get unstuck'], ['title', 'Main menu']];
/* (2026-12-22: play, then her story, then the settings, then the ways out. Places, Achievements and Album are the Carnet's three pages, as in the main menu; the credits are the main menu's) */
const CARNET = [['places', 'Places'], ['scrap', 'Scrapbook'], ['ach', 'Achievements'], ['album', 'Album']], inCarnet = t => CARNET.some(q => q[0] === t);
const el = document.createElement('div'); el.id = 'menu';
el.innerHTML = `<div class="scrim"></div><aside class="side" role="dialog" aria-modal="true" aria-label="Menu">
  <header class="hd"><div class="logo">Miko's Life</div><div class="pr"></div></header>
  <div class="vw root"><nav>${ROOT.map(([t, n, k]) => t === '-' ? '<i class="sep"></i>' : `<button class="mk-item" data-nav data-t="${t}"><span>${n}</span>${k ? `<kbd>${k}</kbd>` : '<small></small>'}</button>`).join('')}</nav></div>
  <div class="vw sub"><div class="sh"><button class="back" aria-label="back">←</button><h2></h2></div><div class="tabs" role="tablist"></div><div class="ssub"></div><div class="body"></div></div>
</aside>`;
document.body.appendChild(el);
/* the paused town behind the page: one frame, copied small and softened once (a still, not a live blur over the 3D every frame) */
const stillC = document.createElement('canvas'); stillC.className = 'still'; stillC.width = 320; stillC.height = 180; el.prepend(stillC);
function still() { try { const c = document.getElementById('c') || document.querySelector('canvas'); if (!c || !c.width) return; renderFrame(); const g = stillC.getContext('2d'); stillC.height = Math.round(320 * c.height / c.width) || 180; g.drawImage(c, 0, 0, stillC.width, stillC.height);
  const px = g.getImageData(stillC.width >> 1, stillC.height >> 1, 1, 1).data; el.classList.toggle('hasstill', px[0] + px[1] + px[2] > 6); } catch (e) { el.classList.remove('hasstill'); } }
const $ = s => el.querySelector(s), body = $('.vw.sub .body');
const RN = makeNav(() => $('.vw.root'), { mark: true }), SN = makeNav(() => body);
RN.hover($('.vw.root')); SN.hover(body);

const css = document.createElement('style'); css.textContent = `
#menu{position:fixed;inset:0;z-index:50;pointer-events:none;color:var(--mk-cream);font-family:var(--mk-sans)}
#menu .scrim{position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,6,10,.7) 0,rgba(5,6,10,.35) 420px,rgba(5,6,10,.18));opacity:0;transition:opacity .3s}
#menu.open{pointer-events:auto}#menu.open .scrim{opacity:1}
#menu .side{position:absolute;left:0;top:0;bottom:0;width:min(372px,100vw);box-sizing:border-box;display:flex;flex-direction:column;background:var(--mk-ink-solid);backdrop-filter:var(--mk-blur);-webkit-backdrop-filter:var(--mk-blur);border-right:1px solid var(--mk-hair);box-shadow:24px 0 60px rgba(0,0,0,.35);transform:translateX(-102%);transition:transform .32s var(--mk-ease)}
#menu.open .side{transform:none}
#menu .hd{padding:22px 22px 16px;border-bottom:1px solid var(--mk-hair);flex:0 0 auto}
#menu .hd .k{font:600 10px var(--mk-sans);letter-spacing:.26em;text-transform:uppercase;color:var(--mk-gold)}
#menu .logo{font:italic 400 30px/1 var(--mk-serif);letter-spacing:0;margin-top:8px}
#menu .pr{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}
#menu .pr div{font:600 10px var(--mk-sans);letter-spacing:.16em;text-transform:uppercase;color:var(--mk-muted)}
#menu .pr b{display:block;font:700 15px var(--mk-sans);letter-spacing:-.01em;color:var(--mk-cream);text-transform:none;margin-bottom:6px;font-variant-numeric:tabular-nums}
#menu .pr i{display:block;height:2px;background:var(--mk-hair);margin-bottom:6px}#menu .pr i u{display:block;height:100%;background:var(--mk-gold);text-decoration:none}
#menu .vw{flex:1 1 auto;min-height:0}
#menu .vw.root{overflow:auto;padding:8px 0}
#menu .vw.sub{display:none;flex-direction:column}
#menu.insub .vw.root{display:none}#menu.insub .vw.sub{display:flex}
#menu nav{display:flex;flex-direction:column}
#menu nav .mk-item{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:11px 20px}
#menu nav .mk-item small{font:500 11px var(--mk-mono);color:var(--mk-muted);font-variant-numeric:tabular-nums}
#menu nav .mk-item.sel small{color:var(--mk-gold)}
#menu nav .sep{display:block;height:1px;background:var(--mk-hair);margin:6px 22px}
#menu nav [data-t=credits]{display:none}#menu.won nav [data-t=credits]{display:flex}
#menu .sh{flex:0 0 auto;display:flex;align-items:center;gap:12px;padding:16px 22px 6px}
#menu .back{flex:0 0 auto;width:30px;height:30px;padding:0;font:500 15px/1 var(--mk-sans);color:var(--mk-cream);background:transparent;border:1px solid var(--mk-hair-2);border-radius:var(--mk-radius-btn);cursor:pointer;transition:color .15s,border-color .15s,background .15s}
#menu .back:hover,#menu .back:focus-visible{color:var(--mk-gold);border-color:var(--mk-hair-gold);background:var(--mk-wash);outline:none}
#menu .sh h2{margin:0;font:700 19px/1.1 var(--mk-sans);letter-spacing:-.02em}
#menu .tabs{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:4px 13px;padding:0 24px 12px}#menu .tabs button{white-space:nowrap}#menu .tabs:empty{display:none}
#menu .tabs button{position:relative;flex:0 0 auto;min-height:32px;padding:4px 0;background:none;border:0;cursor:pointer;font:500 13px/1 var(--cic,var(--ek-serif,serif));letter-spacing:.1em;text-transform:uppercase;color:var(--ek-ink-2,#6a6258);transition:color .2s}
#menu .tabs button:hover,#menu .tabs button.on{color:var(--ek-ink,#1f1d1a)}#menu .tabs button.on::after{content:'';position:absolute;left:-3px;right:-3px;bottom:-2px;height:10px;background:var(--mkhA) 0 0/100% 10px no-repeat;pointer-events:none}
html.touch #menu .tabs button{min-height:44px}
@media (max-width:480px){html:root body .mkv .achs{grid-template-columns:1fr 1fr!important}}
#menu .ssub{flex:0 0 auto;padding:2px 22px 14px;font:400 12px/1.45 var(--mk-sans);color:var(--mk-muted);border-bottom:1px solid var(--mk-hair)}
#menu .body{flex:1 1 auto;min-height:0;overflow:auto;padding:14px 22px 22px}
#menu .foot{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:4px 14px;padding:12px 22px;border-top:1px solid var(--mk-hair);font:500 11px var(--mk-sans);color:var(--mk-muted)}
#menu .foot kbd{margin:0 .2em 0 0}
/* ---- view bodies (side panel and main menu alike: grids are auto-fill, so they fit 330 px or 700 px) */
.mkv{font:400 13px/1.45 var(--mk-sans);color:var(--mk-cream)}
.mkv h3{margin:22px 0 8px;font:600 10px var(--mk-sans);letter-spacing:.22em;text-transform:uppercase;color:var(--mk-gold)}
.mkv h3:first-child{margin-top:0}
.mkv .note,.mkv .empty{color:var(--mk-muted);font-size:12px;margin-top:12px}.mkv .empty{font-size:14px;margin-top:0}
.mkv .plist{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:6px}
.mkv .pl{display:grid;grid-template-columns:26px 1fr;gap:8px;padding:10px 12px;border:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);background:var(--mk-raise)}
.mkv .pl.f{border-left:2px solid var(--mk-gold)}
.mkv .pl .no{font:600 11px/1.6 var(--mk-mono);color:var(--mk-faint)}.mkv .pl.f .no{color:var(--mk-gold)}
.mkv .pl .nm{font:600 14px/1.3 var(--mk-sans);letter-spacing:-.01em}.mkv .pl:not(.f) .nm{color:var(--mk-faint)}
.mkv .pl .ds{font-size:12px;color:var(--mk-muted);margin-top:2px}
.mkv .pl .gl{font:600 10px var(--mk-sans);letter-spacing:.14em;text-transform:uppercase;color:var(--mk-gold);margin-top:7px}.mkv .pl:not(.f) .gl{color:var(--mk-faint)}
/* (flex, not grid: the last row stretches, so there's never an empty grey cell) */
.mkv .stats{display:flex;flex-wrap:wrap;border-top:1px solid var(--mk-hair);border-left:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);margin-bottom:14px;overflow:hidden}
.mkv .stats div{flex:1 1 88px;background:rgb(15,16,20);padding:10px 12px;border-right:1px solid var(--mk-hair);border-bottom:1px solid var(--mk-hair)}
.mkv .stats b{display:block;font:700 18px/1.1 var(--mk-sans);letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}.mkv .stats b small{font-size:11px;font-weight:600;color:var(--mk-muted);margin-left:2px}
.mkv .stats span{display:block;margin-top:4px;font:600 9px var(--mk-sans);letter-spacing:.18em;text-transform:uppercase;color:var(--mk-muted)}
.mkv .achs{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:6px}
.mkv .ach{padding:14px 10px 12px;text-align:center;border:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);background:var(--mk-raise)}
.mkv .ach.on{border-color:var(--mk-hair-gold);background:var(--mk-wash)}
.mkv .ach canvas{display:block;width:84px;height:84px;margin:0 auto 10px;transition:transform .3s}.mkv .ach:not(.on) canvas{opacity:.55}.mkv .ach.on:hover canvas{transform:rotate(-6deg) scale(1.06)}
.mkv .ach .nm{font:600 13px/1.25 var(--mk-sans)}.mkv .ach:not(.on) .nm{color:var(--mk-muted)}
.mkv .ach .ds{font-size:11px;line-height:1.4;color:var(--mk-muted);margin-top:4px;min-height:31px}
.mkv .ach .dt{font:600 9px var(--mk-sans);letter-spacing:.18em;text-transform:uppercase;color:var(--mk-gold);margin-top:8px}.mkv .ach:not(.on) .dt{color:var(--mk-faint)}
.mkv .cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px}
.mkv .colb{aspect-ratio:1;box-sizing:border-box;border:1px dashed var(--mk-hair-2);border-radius:var(--mk-radius-btn);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:8px}
.mkv .colb.on{border:1px solid var(--mk-hair-gold);background:var(--mk-wash)}
.mkv .colb b{font:300 30px/1 var(--mk-sans);color:var(--mk-faint)}.mkv .colb.on b{color:var(--mk-gold)}
.mkv .colb span{font-size:11px;line-height:1.3;color:var(--mk-muted);margin-top:6px}
.mkv .album{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:6px}
.mkv .album figure{margin:0;cursor:pointer;border:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);overflow:hidden;background:#000;transition:border-color .15s}
.mkv .album figure:hover,.mkv .album figure.sel{border-color:var(--mk-gold);outline:1px solid var(--mk-gold);outline-offset:-1px}
.mkv .album img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover}
.mkv .album figcaption{font:500 10px/1.3 var(--mk-sans);color:var(--mk-muted);padding:6px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:rgb(15,16,20)}
.mkv .sbook{background:#c9a877 radial-gradient(circle at 20% 10%,rgba(255,240,210,.35),transparent 45%),#c9a877;background-image:radial-gradient(circle at 20% 10%,rgba(255,240,210,.35),transparent 45%),repeating-linear-gradient(94deg,rgba(90,58,26,.05) 0 1px,transparent 1px 5px);padding:26px 22px 30px;border-radius:3px;color:#2b2218;box-shadow:inset 0 0 40px rgba(80,48,18,.35)}
.mkv .sb{display:block;margin:0 0 40px;outline:none}
.mkv .sb .pics{position:relative;width:100%;aspect-ratio:1.36;margin:0 0 16px}
.mkv .sb .scr{position:absolute;left:0;top:2%;width:72%;height:auto;opacity:0;transition:opacity .5s;transform:rotate(var(--u));box-shadow:0 2px 5px rgba(50,30,10,.35);clip-path:polygon(1% 2%,14% 0,31% 2%,52% 0,71% 2%,88% 0,99% 3%,100% 24%,98% 47%,100% 71%,98% 98%,80% 100%,61% 98%,40% 100%,19% 98%,2% 100%,0 76%,2% 52%,0 27%)}
.mkv .sb .scr.on{opacity:1}.mkv .sb.r .scr{left:auto;right:0}
.mkv .sb .pola{position:absolute;right:1%;bottom:0;width:50%;margin:0;background:#f7f3e8;padding:3.4% 3.4% 0;box-sizing:border-box;transform:rotate(var(--t));box-shadow:0 5px 14px rgba(50,30,10,.45);transition:transform .25s}
.mkv .sb.r .pola{right:auto;left:2%}
.mkv .sb.sel .pola,.mkv .sb:hover .pola{transform:rotate(0) scale(1.05)}
.mkv .sb .pola img{display:block;width:100%;aspect-ratio:1;object-fit:cover;background:#2b2622}
.mkv .sb .pola figcaption{font:400 13px/1 "Caveat Brush","Caveat",cursive;color:#5a4632;text-align:center;height:34px;line-height:34px}
.mkv .sb .tape{position:absolute;left:50%;top:-10px;margin-left:-32px;width:64px;height:19px;background:rgba(250,240,205,.82);transform:rotate(-4deg);box-shadow:0 1px 2px rgba(60,40,10,.25)}
.mkv .sb h4{margin:0 0 8px;font:400 27px/1.05 "Caveat Brush","Caveat",cursive;color:#2b2218}
.mkv .sb p{margin:0;font:400 14px/1.5 Literata,Georgia,serif;color:#3d3022}
.mkv .sbook .empties{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:18px}
.mkv .sbook .em b{display:block;aspect-ratio:1;background:linear-gradient(135deg,#5d4224 14px,transparent 14.5px),linear-gradient(225deg,#5d4224 14px,transparent 14.5px),linear-gradient(45deg,#5d4224 14px,transparent 14.5px),linear-gradient(315deg,#5d4224 14px,transparent 14.5px),rgba(90,58,26,.12)}
.mkv .sbook .em span{display:block;margin-top:8px;font:italic 400 13px/1.35 Literata,Georgia,serif;color:#4a3a28}
.mkv .keys{display:grid;grid-template-columns:auto 1fr;gap:9px 14px;align-items:center}
.mkv .keys b{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:3px;font-weight:400}.mkv .keys b kbd{margin:0}
.mkv .keys b i{font:500 10px var(--mk-sans);color:var(--mk-muted);margin-left:4px;font-style:normal;align-self:center}
.mkv .keys>span{font-size:13px}
.mkv .sets{display:flex;flex-direction:column;gap:6px}
.mkv .set{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid var(--mk-hair);border-left:2px solid var(--mk-hair);border-radius:var(--mk-radius-btn);background:var(--mk-raise);color:var(--mk-cream);cursor:pointer;text-align:left;font:500 14px var(--mk-sans);transition:border-color .15s,background .15s}
.mkv .set .nm{flex:1}.mkv .set kbd{margin:0;opacity:.7}
.mkv .set .val{display:flex;align-items:center;justify-content:flex-start;gap:8px;min-width:150px;font:600 12px var(--mk-sans)}
.mkv .set .ar{font-style:normal;color:var(--mk-faint)}
.mkv .set .sw{position:relative;width:28px;height:14px;border:1px solid var(--mk-hair-2);border-radius:var(--mk-radius-btn);background:rgba(255,255,255,.05);transition:background .15s,border-color .15s}
.mkv .set .sw::after{content:'';position:absolute;left:2px;top:2px;width:10px;height:10px;background:var(--mk-muted);transition:left .15s,background .15s}
.mkv .set .sw.on{background:var(--mk-gold);border-color:var(--mk-gold)}.mkv .set .sw.on::after{left:16px;background:var(--mk-acc-ink)}
.mkv .set:hover,.mkv .set.sel,.mkv .set:focus-visible{border-color:var(--mk-hair-gold);border-left-color:var(--mk-gold);background:var(--mk-wash);outline:none}
.mkv .set.sel .ar{color:var(--mk-gold)}
.mkv .cred p{margin:2px 0;font-size:13px;color:var(--mk-cream)}
.mkv .cred h3{margin-top:20px}
#mkphoto{position:fixed;inset:0;z-index:70;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;box-sizing:border-box;background:rgba(5,6,10,.93);font-family:var(--mk-sans)}
#mkphoto.on{display:flex}
#mkphoto img{max-width:100%;max-height:calc(100vh - 150px);border:1px solid var(--mk-hair-2);box-shadow:0 20px 60px rgba(0,0,0,.6)}
#mkphoto .cap{font:600 10px var(--mk-sans);letter-spacing:.18em;text-transform:uppercase;color:var(--mk-muted);text-align:center}
#mkphoto .lbb{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
#menuchip{order:0;display:flex;align-items:center;gap:6px;opacity:.9}
#menuchip kbd{margin:0}
body.nohud #menuchip,body:not(.playing) #menuchip{visibility:hidden}
@media (max-width:420px){#menu .hd{padding:18px 16px 14px}#menu nav .mk-item{padding:11px 16px}#menu .sh,#menu .ssub,#menu .body,#menu .foot{padding-left:16px;padding-right:16px}}
`; document.head.appendChild(css);
/* (no ESC chip in the corner: Controls lists the key, and every game opens its menu with it) */

function paintRoot() {
  const pr = exploreProgress(), a = achN(), pct = (x, n) => `<i><u style="width:${n ? Math.round(x / n * 100) : 0}%"></u></i>`;
  $('.pr').innerHTML = `<div><b>${pr.found} / ${pr.total}</b>${pct(pr.found, pr.total)}places</div><div><b>${a} / ${ACH.length}</b>${pct(a, ACH.length)}achievements</div>`; el.classList.toggle('won', pr.won);
  const meta = { places: `${pr.found}/${pr.total}`, ach: `${a}/${ACH.length}`, album: `${ALBUM.length}`, col: `${COLLECTIBLES.filter(c => collected(c.id)).length}/${COLLECTIBLES.length}` };
  el.querySelectorAll('nav .mk-item').forEach(b => { const s = b.querySelector('small'); if (s) s.textContent = ''; void meta; });
  RN.paint(true);
}
VIEWS.story = { ...STORY_VIEW, init: body => STORY_VIEW.init(body, () => toggleMenu(false)) };
function openView(t, tab) { uiSnd(tab ? 'move' : 'ok'); M.view = t; const v = fillView(t, body), c = inCarnet(t); if (c) M.tab = t; $('.sh h2').textContent = c ? 'Carnet' : v.title; $('.ssub').textContent = v.sub(); el.classList.add('insub'); SN.i = 0; SN.paint();
  const tb = $('.vw.sub .tabs'); tb.innerHTML = c ? CARNET.map(([k, n]) => `<button role="tab" aria-selected="${k === t}" class="${k === t ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('') : ''; tb.querySelectorAll('button').forEach(b => b.onclick = () => openView(b.dataset.tab, true)); body.scrollTop = 0; }
/* left and right turn the Carnet's pages; left from the first goes back to the menu */
function turnTab(d) { const i = CARNET.findIndex(q => q[0] === M.view); if (i < 0) return false; const n = CARNET[i + d]; if (n) openView(n[0], true); else if (d < 0) back(); return true; }
function back() { M.view = null; el.classList.remove('insub'); paintRoot(); uiSnd('back'); }
function act(t) {
  if (t === 'resume') return toggleMenu(false);
  if (t === 'title') { if (!titleTwice()) return; toggleMenu(false); if (window.__mikoMenu) window.__mikoMenu(); return; }
  if (t === 'stuck') { toggleMenu(false); if (window.__mikoUnstick) window.__mikoUnstick(); return; }/* (main.js: to the street she's on, or just inside the flat's door) */
  if (t === 'credits') { toggleMenu(false); return playCredits(); }
  if (t === 'map') { toggleMenu(false);/* main.js owns the map: hand it the M key (and its release, so no key stays "held") */
    const k = { code: 'KeyM', key: 'm', bubbles: true }; dispatchEvent(new KeyboardEvent('keydown', k)); dispatchEvent(new KeyboardEvent('keyup', k)); return; }
  if (t === 'carnet') return openView(M.tab || 'places');
  if (VIEWS[t]) openView(t);
}
el.querySelectorAll('nav .mk-item').forEach(b => b.onclick = () => { RN.i = RN.items().indexOf(b); act(b.dataset.t); });
/* (2026-12-29, the owner: "in the main menu i want double click for important buttons like new game or resume game, and main menu") Main menu takes two
   presses: the first and she sets a paw down beside the word, the second and she is off. Left alone, or on another line, she takes it back
   (mainmenu.js arm does the same there; the look: index.html <style id="twopaws">) */
export const PAWS = `<i class="paws" aria-hidden="true">${[1, 2].map(k => `<i class="p${k}"><svg viewBox="0 0 40 40"><path d="M20.4 18.6C25.6 18.3 30.6 23.4 31 28.6C31.3 32.9 27.2 34.3 23.6 32.9C21.2 32 19.2 31.9 16.8 32.8C13.1 34.2 9.3 32.6 9.6 28.4C10 23 15.1 18.9 20.4 18.6ZM6.6 14.2C9.2 13.1 11.9 15.4 12.6 18.4C13.2 21.1 12.1 23.5 9.8 23.7C7.2 23.9 5 21.4 4.7 18.6C4.5 16.5 5.1 14.8 6.6 14.2ZM14.6 5.6C17.3 5.1 19.3 7.9 19.5 11.3C19.6 14.4 18.4 16.9 16 17C13.3 17.1 11.5 14.3 11.4 11.1C11.4 8.2 12.6 6 14.6 5.6ZM25.3 5.4C27.6 5.6 28.9 8 28.7 11C28.5 14.2 26.8 16.9 24.3 16.7C21.9 16.5 20.9 14 21.1 11C21.4 7.8 23 5.2 25.3 5.4ZM34 14.4C35.7 15 36 17 35.5 19.2C34.8 22 32.8 24.1 30.4 23.7C28.2 23.3 27.5 21 28.2 18.4C29 15.5 31.5 13.5 34 14.4Z"/></svg></i>`).join('')}</i>`;
const TT = { b: el.querySelector('nav .mk-item[data-t=title]'), on: 0 }; TT.b.querySelector('span').insertAdjacentHTML('beforeend', PAWS);
function titleOff() { clearTimeout(TT.on); TT.on = 0; TT.b.classList.remove('armed', 'gone'); }
function titleTwice() { if (TT.on) { clearTimeout(TT.on); TT.on = 0; TT.b.classList.add('gone'); setTimeout(titleOff, 500); return true; } uiSnd('move'); TT.b.classList.remove('gone'); TT.b.classList.add('armed'); TT.on = setTimeout(titleOff, 2600); return false; }
{ const p0 = RN.paint; RN.paint = s => { p0(s); if (TT.on && RN.cur() !== TT.b) titleOff(); }; }
addEventListener('keydown', e => { if (M.open && !M.view && e.repeat && (e.code === 'Enter' || e.code === 'Space') && RN.cur() === TT.b) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);/* (a key held down is one press) */
$('.back').onclick = back;
$('.scrim').onclick = () => toggleMenu(false);

export function toggleMenu(v) { const was = M.open; M.open = v === undefined ? !M.open : v; if (M.open !== was) { uiSnd(M.open ? 'open' : 'back'); if (M.open) { still(); M.at = performance.now(); } else if (window.__mikoLock) window.__mikoLock(); }/* (2026-12-13, the owner: learn-by-doing tips) closed by Resume, the scrim or Enter: the mouse back to looking round (main.js) */ S.menuOpen = M.open; el.classList.toggle('open', M.open); document.body.classList.toggle('pausemenu', M.open); closePhoto();
  if (M.open) { M.view = null; el.classList.remove('insub'); RN.i = 0; paintRoot(); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} if (M.onOpen) M.onOpen(); } return M.open; }
export const menuOpen = () => M.open;
/* while the menu is up, the keys are its own: ↑↓ choose, ↵ open, ←→ change a setting (or go back), ESC back / close */
addEventListener('keydown', e => { if (!M.open) return; e.stopImmediatePropagation();
  if (photoOpen()) { photoKey(e); e.preventDefault(); return; }
  const c = e.code, sub = !!M.view, N = sub ? SN : RN;
  if (c === 'Escape' || c === 'Backspace') { if (sub) back(); else if (!(c === 'Escape' && performance.now() - (M.at || 0) < 300)) toggleMenu(false); }/* (2026-12-13, the owner: learn-by-doing tips) (the Esc that let the mouse go opened it: never closed again by that same press) */
  else if (c === 'ArrowDown' || c === 'KeyS') { if (!N.move(1) && sub) body.scrollBy(0, 70); }
  else if (c === 'ArrowUp' || c === 'KeyW') { if (!N.move(-1) && sub) body.scrollBy(0, -70); }
  else if (c === 'ArrowLeft' || c === 'KeyA') { if (sub && !viewSide(body, SN.cur(), -1) && !turnTab(-1)) back(); }
  else if (c === 'ArrowRight' || c === 'KeyD') { if (sub) { if (!viewSide(body, SN.cur(), 1)) turnTab(1); } else { const b = RN.cur(); if (b && (VIEWS[b.dataset.t] || b.dataset.t === 'carnet')) act(b.dataset.t); } }
  else if (c === 'Enter' || c === 'Space') { const b = N.cur(); if (b) b.click(); }
  else if (c === 'KeyM') act('map');/* (the row shows the key, so the key works here too) */
  else return;
  e.preventDefault(); }, true);

// ---------------------------------------------------------------- the end credits
const C = { on: false, skip: false };
const cr = document.createElement('div'); cr.id = 'credits'; document.body.appendChild(cr);
const css2 = document.createElement('style'); css2.textContent = `
body.incredits>*:not(#c):not(#credits):not(#achtoast):not(audio):not(script){opacity:0!important;pointer-events:none!important}
#credits{position:fixed;inset:0;z-index:48;pointer-events:none;display:none;color:var(--mk-cream);font-family:var(--mk-sans)}
#credits.on{display:block}
#credits .lb{position:absolute;left:0;right:0;height:10vh;background:#000}#credits .lb.t{top:0}#credits .lb.b{bottom:0}
#credits .veil{position:absolute;inset:0;background:#000;opacity:0;transition:opacity 1.6s}
#credits .cap{position:absolute;left:max(16px,7vw);right:calc(max(20px,6vw) + min(30vh,30vw) + 24px);bottom:14vh;opacity:0;transition:opacity 1s,transform 1.2s;transform:translateY(12px);text-shadow:0 2px 20px rgba(0,0,0,.8)}
#credits .cap.on{opacity:1;transform:none}#credits .cap .k{font:600 11px var(--mk-mono);letter-spacing:.2em;color:var(--mk-gold);margin-bottom:8px}#credits .cap .n{font:800 min(7vw,56px)/1 var(--mk-sans);letter-spacing:-.035em;text-transform:uppercase}#credits .cap .s{font:400 16px/1.4 var(--mk-sans);color:var(--mk-muted);margin-top:8px}#credits .cap .g{font:600 11px var(--mk-sans);color:var(--mk-gold);margin-top:10px;letter-spacing:.16em;text-transform:uppercase}
#credits .stats{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;opacity:0;transition:opacity 1.4s;padding:0 16px}
#credits .stats.on{opacity:1}#credits .stats h3{font:600 12px var(--mk-sans);letter-spacing:.3em;color:var(--mk-gold);margin:0 0 8px}
#credits .stats .row{display:flex;gap:min(5vw,56px);flex-wrap:wrap;justify-content:center}#credits .stats .it{text-align:center;opacity:0;transform:translateY(14px);transition:all .9s}#credits .stats .it.on{opacity:1;transform:none}
#credits .stats .it b{display:block;font:800 min(8vw,64px)/1 var(--mk-sans);letter-spacing:-.04em;font-variant-numeric:tabular-nums}#credits .stats .it span{display:block;margin-top:8px;font:600 10px var(--mk-sans);letter-spacing:.2em;text-transform:uppercase;color:var(--mk-muted)}
#credits .pols{position:absolute;right:max(20px,6vw);bottom:13vh;width:min(30vh,30vw);aspect-ratio:.84}
#credits .pols figure{position:absolute;inset:0;margin:0;background:#f6f2e8;padding:6% 6% 0;box-sizing:border-box;box-shadow:0 10px 34px rgba(0,0,0,.5);transform:translate(12vw,8vh) rotate(calc(var(--r) + 14deg));opacity:0;transition:transform .9s cubic-bezier(.2,1,.3,1),opacity .4s}
#credits .pols figure.on{opacity:1;transform:rotate(var(--r))}
#credits .pols img{display:block;width:100%;aspect-ratio:1;object-fit:cover;background:#1d1a18;filter:brightness(.25) sepia(.8) blur(3px);transition:filter 2.6s ease-out .5s}#credits .pols figure.on img{filter:none}
#credits .pols figcaption{font:400 min(3vh,24px)/1 "Caveat Brush","Caveat",cursive;color:#3d3022;text-align:center;padding-top:7%;white-space:nowrap}
#credits.table .pols{inset:0;width:auto;aspect-ratio:auto}#credits.table .pols figure{--w:min(17vw,25vh);inset:auto;left:var(--x);top:var(--y);width:var(--w);aspect-ratio:.84;padding:calc(var(--w)*.06) calc(var(--w)*.06) 0;transition:left 1.6s cubic-bezier(.3,.9,.3,1),top 1.6s cubic-bezier(.3,.9,.3,1),transform 1.6s,opacity .6s;transform:translate(-50%,-50%) rotate(var(--r))}#credits.table .pols figcaption{font-size:calc(var(--w)*.092)}
#credits .photos{position:absolute;inset:0}#credits .photos img{position:absolute;width:min(26vw,300px);border:8px solid #f4f2ec;border-bottom-width:30px;box-shadow:0 10px 40px rgba(0,0,0,.6);opacity:0;transform:translate(-50%,-50%) scale(1.6) rotate(var(--r));transition:opacity .8s,transform 1s cubic-bezier(.2,1,.3,1)}
#credits .photos img.on{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(var(--r))}
#credits .roll{position:absolute;left:0;right:0;top:100%;text-align:center;text-shadow:0 2px 14px rgba(0,0,0,.9);padding:0 16px}#credits .roll .h{font:800 min(9vw,72px)/1 var(--mk-sans);letter-spacing:-.04em;text-transform:uppercase;margin-bottom:12px}
#credits .roll .t{font:600 11px var(--mk-sans);letter-spacing:.28em;color:var(--mk-gold);margin-top:46px;margin-bottom:8px}#credits .roll .l{font:400 17px/1.5 var(--mk-sans);margin:2px auto;max-width:720px;opacity:.92}
#credits .msg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font:500 min(4vw,22px)/1.6 var(--mk-sans);letter-spacing:-.005em;text-align:center;padding:0 8vw 20vh}
#credits .msg div{opacity:0;transition:opacity 1.4s}#credits .msg div.on{opacity:1}
#credits .end{position:absolute;left:0;right:0;bottom:13vh;display:flex;justify-content:center;flex-wrap:wrap;gap:8px;opacity:0;transition:opacity 1.2s;pointer-events:none;padding:0 16px}
#credits .end.on{opacity:1;pointer-events:auto}#credits .end button{background:var(--mk-ink);backdrop-filter:var(--mk-blur);-webkit-backdrop-filter:var(--mk-blur);padding:13px 22px}
#credits .end button.more{color:var(--mk-acc-ink);background:var(--mk-gold);border-color:var(--mk-gold)}#credits .end button.more:hover,#credits .end button.more:focus-visible{background:#ffe0a0;color:var(--mk-acc-ink)}
#credits .skip{position:absolute;right:calc(max(16px,3vw) - 12px);bottom:calc(3vh - 10px);padding:10px 12px;border:0;background:none;cursor:pointer;pointer-events:auto;font:500 11px var(--mk-sans);color:var(--mk-cream);opacity:.6;letter-spacing:.06em;z-index:1}
html.touch #credits .skip{min-width:64px;min-height:44px;font-size:13px;opacity:.8}
`; document.head.appendChild(css2);

export function initMenu({ fly }) { M.fly = fly; addEventListener('miko-win', () => playCredits()); }
const wait = ms => new Promise(r => { const t0 = performance.now(); const f = () => { if (C.skip || performance.now() - t0 >= ms) r(); else setTimeout(f, 60); }; f(); });
function camTo(px, py, pz, tx, ty, tz) { const f = M.fly; if (!f) return; f.pos.set(px, py, pz); const dx = tx - px, dy = ty - py, dz = tz - pz; f.yaw = Math.atan2(-dx, -dz); f.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }
const ease = t => t * t * (3 - 2 * t);
/* the ending's sound (2026-12-14, the owner: "the intro with the song as the end credits and the one before with the guitar as the pre end
   credits"): the menu's guitar (menumusic.js, fresh) under the pre-credits (the title card on paper, the places, the numbers, the photos,
   Miko's letter); then the roll over the intro film in a new print with the intro song, the roll exactly as long as the song; the guitar again
   for the choice. No song or no film on this copy (the owner's media is never published): the guitar the whole way, the roll over the town.
   (audio/outro/credits.mp3 is no longer played here; the file stays) */
function songFade(a, to, ms, then) { const v0 = a.volume, t0 = performance.now(); const f = () => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = v0 + (to - v0) * k; if (k < 1) requestAnimationFrame(f); else if (then) then(); }; f(); }
function gameDip(on) { setRadioMute(on ? true : !AU.on); if (AU.master && AU.ctx) AU.master.gain.setTargetAtTime(AU.on ? (on ? 0.9 * 0.12 : 0.9) : 0, AU.ctx.currentTime, on ? 1.0 : 1.2); }
const END_SONG = 'audio/intro.mp3';
const endFilm = () => { const v = document.getElementById('introVid'), f = v && v.dataset.low ? 'assets/intro_m.mp4' : 'assets/intro.mp4'; return hasMedia(f) ? f : null; };
/* a new print of the film for the roll: another of the intro's inks (index.html window.__introPals), never the one the night opened with */
function filmPrint() { const P = window.__introPals; if (!P || !P.length) return; const cur = window.__introPal ? window.__introPal.i : -1; let i = Math.floor(Math.random() * P.length); if (i === cur && P.length > 1) i = (i + 1) % P.length;
  const h = c => [1, 3, 5].map(k => (parseInt(c.substr(k, 2), 16) / 255).toFixed(3)), p = P[i], D = h(p.d), Mi = h(p.m), L = h(p.l);
  ['ipalR', 'ipalGg', 'ipalB'].forEach((id, k) => { const e = document.getElementById(id); if (e) e.setAttribute('tableValues', `${D[k]} ${D[k]} ${Mi[k]} ${L[k]} ${L[k]}`); }); return i; }
/* the roll over the film with the song: false (and nothing changed) if either is missing or the song will not play */
const ROLL = { song: null, film: null }; try { window.__mikoEndRoll = ROLL; } catch (e) {}/* (tests: the song, the film, the roll's length) */
export async function filmRoll(cr, roll, skip = () => false) {
  const film = endFilm(); if (!hasMedia(END_SONG) || !film) return false;
  const song = new Audio(); song.preload = 'auto'; song.loop = false; song.src = END_SONG;
  const ok = await new Promise(r => { const to = setTimeout(() => r(false), 8000); song.onloadedmetadata = () => { clearTimeout(to); r(isFinite(song.duration) && song.duration > 20); }; song.onerror = () => { clearTimeout(to); r(false); }; });
  const drop = () => { song.pause(); song.removeAttribute('src'); song.load(); };
  if (!ok || skip()) { drop(); return false; }
  const v = document.createElement('video'); v.className = 'film'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('aria-hidden', 'true'); v.src = film;
  const pal = filmPrint(); cr.querySelector('.veil').after(v); v.play().catch(() => {});
  song.volume = 0; song.muted = !AU.on; try { await song.play(); } catch (e) { drop(); v.pause(); v.removeAttribute('src'); v.load(); v.remove(); return false; }/* (it would not play: the guitar carries on) */
  ROLL.song = song; ROLL.film = v; stopMenuMusic(2.4); songFade(song, 0.85, 2400); requestAnimationFrame(() => v.classList.add('on'));
  const dur = song.duration, H = roll.offsetHeight + window.innerHeight; let back = false; ROLL.dur = dur; ROLL.H = H; ROLL.pal = pal;
  await new Promise(r => { const f = () => { const t = song.ended ? dur : song.currentTime, k = Math.min(1, t / dur); roll.style.transform = `translateY(${-k * H}px)`;
    if (!back && dur - t < 2.5) { back = true; startMenuMusic(); }/* (the guitar comes back under the song's last bars: never a silence) */
    if (k >= 1 || skip()) r(); else requestAnimationFrame(f); }; f(); });
  if (!song.ended) songFade(song, 0, 1200, () => song.pause()); startMenuMusic(); return true;
}
function filmGone() { const { song, film } = ROLL; ROLL.song = ROLL.film = null; if (song) { song.pause(); song.removeAttribute('src'); song.load(); } if (film) { film.pause(); film.removeAttribute('src'); film.load(); film.remove(); } }
export async function playCredits(o = {}) {
  if (C.on || !M.fly) return; C.on = true; C.skip = false; const keepPal = S.pal;
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  S.cine = true; S.fly = true; window.__mikoFly = true; document.body.classList.add('incredits'); startMenuMusic(); gameDip(true);/* (the pre-credits: the menu's guitar) */
  cr.innerHTML = `<div class="veil"></div><div class="pre"><svg viewBox="0 0 150 84" aria-hidden="true"><path pathLength="1" d="M10 40 C20 44 26 40 34 34 C50 26 74 26 90 30 C98 28 104 22 108 16 L114 14 C118 14 126 16 140 20 L138 23 C128 24 120 24 114 26 C110 32 106 38 102 44 C108 52 116 60 126 70 L124 73 C112 64 104 56 96 48 C88 52 76 52 64 46 C58 52 48 58 34 64 L33 61 C44 54 52 48 56 42 M110 16 L104 12 L108 18"/></svg><h2>Miko's Life</h2><p>one night in Old Montréal</p></div><div class="photos"></div><div class="stats"></div><div class="roll"></div><div class="msg"></div><div class="cap"><div class="k"></div><div class="n"></div><div class="s"></div><div class="g"></div></div><div class="lb t"></div><div class="lb b"></div><div class="end"><button class="more mk-btn">Keep walking</button><button class="exit mk-btn">Exit to menu</button></div><button type="button" class="skip" tabindex="-1">${padOn() ? `<kbd>${padLabel(1)}</kbd> skip` : document.documentElement.classList.contains('touch') ? 'Skip' : '<kbd>ESC</kbd> skip'}</button>`;
  cr.classList.add('on'); const $ = s => cr.querySelector(s), veil = $('.veil');
  /* (2026-12-29: a thumb taps Skip; at the end the arrows go between the two buttons, a pad's A presses the one lit, B or Esc keeps walking) */
  $('.skip').onclick = () => { C.skip = true; };
  const onKey = e => { const end = $('.end').classList.contains('on'); if (!end) { if (e.code === 'Escape') C.skip = true; e.stopImmediatePropagation(); return; }
    const a = $('.more'), b = $('.exit'), at = document.activeElement === b ? b : a; if (e.code === 'Escape') { e.stopImmediatePropagation(); if (!e.repeat) a.click(); } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.stopImmediatePropagation(); (at === a ? b : a).focus({ preventScroll: true }); } else if (e.code === 'Enter' && !e.isTrusted) { e.stopImmediatePropagation(); at.click(); } };
  addEventListener('keydown', onKey, true);
  let shot = null, shotT = 0; S.preFrame = dt => { shotT += dt; if (shot) shot(shotT); };
  const setShot = (f) => { shot = f; shotT = 0; };
  // 1 · the recap: every place, in the order Miko found them, each through the glasses he found there
  const order = STATS.found.map(f => PLACES.find(p => p.id === f.id)).filter(Boolean); const list = order.length ? order : PLACES;
  veil.style.opacity = 1; const pre = $('.pre'); await wait(250); pre.classList.add('on'); await wait(5600); pre.classList.remove('on'); await wait(1500);/* (0 · the title card on paper, the hound drawn by the pen) */
  for (let i = 0; i < list.length && !C.skip; i++) { const p = list[i], cm = p.cam || {}, yw = p.yaw + (cm.da || 0), fx = Math.sin(yw), fz = Math.cos(yw), sx = fz, sz = -fx, bk = cm.back ?? 12, h0 = cm.h0 ?? 6, h1 = cm.h1 ?? 12, fd = STATS.found.find(q => q.id === p.id);/* (cam: each place's shot, moved clear of whatever stood in front of it — see explore.js) */
    const tx = p.x + fx * 26, tz = p.z + fz * 26, ty = heightAt(tx, tz) + 7, g0 = heightAt(p.x, p.z);
    setStyle(STYLES[p.g] && !STYLES[p.g].off ? p.g : 2); setShot(t => { const e = ease(Math.min(1, t / 4.6)); camTo(p.x - fx * bk + sx * 7 * (1 - e) - sx * 5 * e, g0 + lerp(h0, h1, e), p.z - fz * bk + sz * 7 * (1 - e) - sz * 5 * e, tx, ty, tz); });
    $('.cap .k').textContent = `${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`; $('.cap .n').textContent = p.name; $('.cap .s').textContent = p.sub; $('.cap .g').textContent = [glassesTitle(p.g), fd ? fmtDate(fd.t) : ''].filter(Boolean).join(' · ');
    let pw = $('.pols'); if (!pw) { pw = document.createElement('div'); pw.className = 'pols'; veil.after(pw); } const fg = document.createElement('figure'); fg.style.setProperty('--r', `${((i * 37) % 11) - 5}deg`); fg.innerHTML = `<img alt=""><figcaption></figcaption>`; fg.querySelector('img').src = polaroid(p.id); fg.querySelector('img').onerror = () => fg.remove(); fg.querySelector('figcaption').textContent = p.name; pw.appendChild(fg);/* (its polaroid lands on the pile and comes up) */
    veil.style.opacity = 0; await wait(500); $('.cap').classList.add('on'); await wait(300); fg.classList.add('on'); try { sfx('rustle'); } catch (e) {} await wait(3300); $('.cap').classList.remove('on'); veil.style.opacity = 1; await wait(900); }
  $('.cap').classList.remove('on');
  /* the polaroids of the walk, all on the table together for a moment (2026-12-26, the owner's brief: "the polaroid credits") */
  { const F = [...cr.querySelectorAll('.pols figure')], n = F.length; if (n && !C.skip) { const cols = Math.min(5, n), rows = Math.ceil(n / cols); F.forEach((f, i) => { const r = Math.floor(i / cols), k = r === rows - 1 ? n - r * cols : cols; f.style.setProperty('--x', `${50 + (i % cols - (k - 1) / 2) * 17.5 + ((i * 13) % 5 - 2) * 0.5}%`); f.style.setProperty('--y', `${50 + (r - (rows - 1) / 2) * 27 + ((i * 7) % 5 - 2) * 0.6}%`); f.classList.add('on'); });
      cr.classList.add('table'); await wait(6200); } const pw = $('.pols'); if (pw) { pw.style.transition = 'opacity 1.2s'; pw.style.opacity = 0; await wait(1200); pw.remove(); } cr.classList.remove('table'); }
  // 2 · Miko's numbers, over the whole city from up high
  setStyle(0); { const cx = 150, cz = 200; setShot(t => { const a = 0.6 + t * 0.03; camTo(cx + Math.cos(a) * 900, 420, cz + Math.sin(a) * 900, cx, 0, cz); }); }
  const items = [[`${exploreProgress().found}`, 'places'], [`${new Set(STATS.found.map(f => PLACES.find(p => p.id === f.id)?.g).filter(g => g != null)).size}`, 'glasses'], [(STATS.dist / 1000).toFixed(1), 'km'], [fmtDur(STATS.time), 'time'], [`${STATS.barks}`, 'barks'], [`${STATS.photos}`, 'photos'], [`${STATS.events.length}`, 'shows'], [`${ACH.filter(a => achieved(a.id)).length} / ${ACH.length}`, 'achievements']];
  $('.stats').innerHTML = `<h3>MIKO'S MONTRÉAL</h3><div class="row">${items.slice(0, 4).map(([b, s]) => `<div class="it"><b>${b}</b><span>${s}</span></div>`).join('')}</div><div class="row">${items.slice(4).map(([b, s]) => `<div class="it"><b>${b}</b><span>${s}</span></div>`).join('')}</div>`;
  if (!C.skip) { veil.style.opacity = 0.35; $('.stats').classList.add('on'); const its = cr.querySelectorAll('.stats .it'); for (const it of its) { await wait(380); it.classList.add('on'); } await wait(4200); $('.stats').classList.remove('on'); await wait(1200); }
  // 3 · his photos
  if (!C.skip && ALBUM.length) { const ph = $('.photos'), n = Math.min(12, ALBUM.length); for (let i = 0; i < n && !C.skip; i++) { const im = document.createElement('img'); im.src = ALBUM[n - 1 - i].img; im.style.left = `${18 + (i % 4) * 21 + ((i * 13) % 7 - 3)}%`; im.style.top = `${30 + Math.floor(i / 4) * 22 + ((i * 7) % 5 - 2)}%`; im.style.setProperty('--r', `${((i * 37) % 13 - 6)}deg`); ph.appendChild(im); void im.offsetWidth; im.classList.add('on'); await wait(650); }
    await wait(3200); ph.style.transition = 'opacity 1.2s'; ph.style.opacity = 0; await wait(1300); }
  // 4 · the message, still under the guitar (Esc before here skips to it; Esc again goes to the end)
  C.skip = false; veil.style.opacity = 0.8; const msg = $('.msg'); msg.innerHTML = CREDITS_MESSAGE.map(l => `<div>${l || '&nbsp;'}</div>`).join(''); await wait(1600);
  for (const d of msg.children) { d.classList.add('on'); if (d.textContent.trim()) await wait(1300); } await wait(2600);
  msg.style.transition = 'opacity 1.2s'; msg.style.opacity = 0; await wait(1300); msg.innerHTML = ''; msg.style.opacity = '';
  // 5 · the credits roll: over the intro film with the intro song, as long as the song; else over a slow drift above the Old Port, the guitar on
  setStyle(6); setShot(t => { const a = -0.9 + t * 0.012; camTo(380 + Math.cos(a) * 520, 160, -150 + Math.sin(a) * 520, 260, 20, -250); });
  const roll = $('.roll'); const L = (h, arr) => `<div class="t">${h}</div>` + arr.map(x => `<div class="l">${x}</div>`).join('');
  roll.innerHTML = `<div class="h">Miko's Life</div><div class="l">one night in Old Montréal</div>` + CREDITS_ROLL().map(([h, l]) => L(h, l)).join('') + `<div class="t">Thank you for walking with Miko</div><div style="height:30vh"></div>`;
  const filmed = !C.skip && await filmRoll(cr, roll, () => C.skip);
  if (!filmed && !C.skip) { try { const R = await import('./rocket.js'); if (R.launchRocket) R.launchRocket(); } catch (e) {}/* a Saturn V goes up during the credits, if it's around */
    veil.style.opacity = 0.25; const H = roll.offsetHeight + window.innerHeight, dur = Math.max(32000, H * 26); const t0 = performance.now();
    await new Promise(r => { const f = () => { const k = (performance.now() - t0) / dur; roll.style.transform = `translateY(${-k * H}px)`; if (k >= 1 || C.skip) r(); else requestAnimationFrame(f); }; f(); }); }
  roll.style.display = 'none';
  // 6 · and then: keep going, or the menu
  $('.end').classList.add('on'); $('.skip').style.display = 'none'; try { $('.more').focus({ preventScroll: true }); } catch (e) {}
  const choice = await new Promise(r => { $('.more').onclick = () => r('more'); $('.exit').onclick = () => r('menu'); });
  removeEventListener('keydown', onKey, true); stopMenuMusic(1.8); gameDip(false); if (ROLL.film) ROLL.film.classList.remove('on');
  veil.style.opacity = 1; await new Promise(r => setTimeout(r, 900));
  S.preFrame = null; S.fly = false; S.cine = false; window.__mikoFly = false; document.body.classList.remove('incredits'); filmGone(); cr.classList.remove('on'); cr.innerHTML = ''; wear(keepPal, true); C.on = false;
  if (choice === 'menu') toggleMenu(true);
  else if (S.canFly || o.sim) flyNotice();/* back in the game after beating it: the reward, flight (round 5: its own, no pair needed) */
}
/* "you can fly now", centred over the town for a few seconds once you resume */
function flyNotice() { const n = document.createElement('div'), F = flyCaps();
  n.style.cssText = "position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:47;width:max-content;max-width:calc(100vw - 32px);text-align:center;pointer-events:none;color:var(--mk-cream);font-family:var(--mk-sans);text-shadow:0 2px 24px rgba(0,0,0,.85);opacity:0;transition:opacity 1.4s";
  n.innerHTML = `<div style="font:600 10px var(--mk-caps);letter-spacing:.32em;text-transform:uppercase;color:var(--mk-gold)">Every place found</div><div style="font:italic 300 min(9vw,68px)/1 var(--mk-serif);margin-top:14px">You can fly now</div><div style="font:600 10px var(--mk-caps);letter-spacing:.2em;text-transform:uppercase;margin-top:18px">Hold <kbd>${F[0]}</kbd> fly${F[0] === 'Sit' ? '' : ` · <kbd>${F[1]}</kbd> up · <kbd>${F[2]}</kbd> down`}</div>`;
  document.body.appendChild(n); setTimeout(() => n.style.opacity = 1, 400); setTimeout(() => n.style.opacity = 0, 6400); setTimeout(() => n.remove(), 8000); }
const lerp = (a, b, t) => a + (b - a) * t;
