// DEAD SHIFT — boot, state machine, render loop, KILLCAM integration.
import { DEV } from './devsave.js'; // first of all, before anything reads the save
import * as THREE from 'three';
import { Killcam } from '../../shared/killcam.js';
import { PS2Pipeline, INKS } from './ps2.js';
import { MAPS, mapOf } from './maps/index.js';
import { makeTextures } from './textures.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { HUD } from './hud.js';
import { Game } from './game.js';
import { Menu } from './menu.js';
import { Service, KEEPSAKES } from './service.js';
import { playEnding } from './film.js';
import { dress, BUTTON, num } from './ui/craft.js';
import { storeScreen } from './ui/store.js';
import { createDev, openAll } from './dev.js';

const KEY = 'limitless.deadshift.' + (new URLSearchParams(location.search).has('mute') ? 'test.' : ''); // a muted test keeps its own records
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(KEY + k)); return v ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* */ } };

// one choice instead of five switches: how the picture is made
const PICTURES = { Film: { film: 1, res: 0, jitter: false, dither: false, scan: false }, 'Film, lighter': { film: 1, res: 640, jitter: false, dither: false, scan: false }, Tape: { film: 0, res: 448, jitter: true, dither: true, scan: true } };
const settings = Object.assign({ sens: 1, padSens: 1, invert: false, fov: 75, ...PICTURES.Film, vol: 0.8, music: 0.7, aimAssist: true, map: 'flat' }, load('settings', {}));
{ const old = load('settings', {}); if (!('film' in old)) { Object.assign(settings, PICTURES[old.scan ? 'Tape' : 'Film']); delete settings.print; } } // a save from when the picture was printed
const records = Object.assign({ bestRound: 0, bestKills: 0, games: 0, totalKills: 0 }, load('records', {}));
if (!records.maps) records.maps = { orpheum: records.bestRound }; // older saves only knew the picture house
if (!records.paid || typeof records.paid !== 'object') records.paid = {}; // rounds reached with bought points: kept apart, so the best round stays honest
const bestOn = (id) => records.maps[id] || 0, paidOn = (id) => records.paid[id] || 0;
dress(); await document.fonts.load('40px Cut').catch(() => {});

const service = new Service(records); openAll(service, records);

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.debug.checkShaderErrors = false; // asking for a log makes the page wait for each shader in turn; set it to true when you change one
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const pipe = new PS2Pipeline(renderer);
const input = new Input(canvas);
const audio = new Audio({ mute: new URLSearchParams(location.search).has('mute') });
const hud = new HUD();
const tex = makeTextures();
let game = null;
/** the film and the sound of where you are. a map made of several places changes as you walk through it */
let area = '', stock = null;
function place(dt) {
  const id = game.def.area?.[game.lookZone]?.[0] || game.mapId, u = pipe.post.uniforms, now = () => [u.uLift.value.toArray(), u.uGain.value.toArray(), u.uSat.value, u.uGlow.value]; if (id !== area) { const was = now(); pipe.setStock(id); if (area && dt) { stock = { was, to: now(), t: 0 }; } else stock = null; area = id; audio.place(id); }
  if (!stock) return; stock.t = Math.min(1, stock.t + dt / 1.6); const { was: a, to: b, t } = stock, m = (p, q) => p + (q - p) * t; u.uLift.value.fromArray(a[0].map((v, i) => m(v, b[0][i]))); u.uGain.value.fromArray(a[1].map((v, i) => m(v, b[1][i]))); u.uSat.value = m(a[2], b[2]); u.uGlow.value = m(a[3], b[3]); if (t >= 1) stock = null;
}
/** another place: the old one is handed back to the graphics card first */
function loadMap(id) {
  const m = mapOf(id); if (game?.mapId === m.id) return; game?.dispose(); if (game) renderer.renderLists.dispose();
  game = new Game({ audio, input, hud, tex, settings, service, map: m }); game.def = m; game.dev = (d) => dev.feel(d); game.onGameOver = gameOver; game.onClockOut = clockOut;
  settings.map = m.id; area = ''; INKS[m.id in INKS ? m.id : Object.values(m.area)[0][0]].forEach((c, i) => document.documentElement.style.setProperty(`--ink${i}`, c)); document.body.dataset.map = m.id;
  game.camera.aspect = innerWidth / innerHeight; game.baseFov = settings.fov; game.camera.updateProjectionMatrix(); titleT = 0; place(0);
  pipe.warm([game.scene, game.camera], [game.weapons.scene, game.weapons.camera]);
}
const menu = new Menu(document.getElementById('menu'), input, audio);
const kc = new Killcam(canvas, { seconds: 4, fps: 30, width: 480 });
const dev = createDev({ get: () => game, renderer, act: { state: () => state, pause, resume, busy: () => ['killcam', 'ending'].includes(state), play: (id) => busy(() => { if (state !== 'title') { giveBack(); state = 'title'; game.reset(); } loadMap(id); startGame(); }, game.mapId !== id) } });
const resumeEl = document.getElementById('resume');
const loadingEl = document.getElementById('loading');

function applySettings() {
  pipe.height = settings.res; pipe.jitterOn = settings.jitter; pipe.setFilm(settings.film);
  pipe.post.uniforms.uDither.value = settings.dither ? 1 : 0;
  pipe.post.uniforms.uScan.value = settings.scan ? 1 : 0; pipe.post.uniforms.uGrain.value = 0.045;
  if (game) game.baseFov = settings.fov;
  audio.setVolume(settings.vol); audio.setMusic(settings.music);
  save('settings', settings);
}
let state = 'title';
let titleT = 0;
applySettings();

function resize() {
  pipe.resize();
  if (game) { game.camera.aspect = innerWidth / innerHeight; game.camera.updateProjectionMatrix(); }
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- screens
const picture = () => Object.keys(PICTURES).find((k) => Object.entries(PICTURES[k]).every(([a, v]) => settings[a] === v)) || 'Your own';
const pct = (v) => Math.round(v * 100) + '%', set = (k) => (v) => { settings[k] = v; applySettings(); }, get = (k) => () => settings[k];
const settingsScreen = () => ({
  title: 'Settings', cls: 'pause',
  items: [
    { label: 'Mouse speed', get: get('sens'), set: set('sens'), step: 0.1, min: 0.1, max: 4, fmt: (v) => v.toFixed(1) },
    { label: 'Stick speed', get: get('padSens'), set: set('padSens'), step: 0.1, min: 0.3, max: 3, fmt: (v) => v.toFixed(1) },
    { label: 'Invert look', get: get('invert'), set: set('invert'), fmt: (v) => v ? 'On' : 'Off' },
    { label: 'Pad aim help', get: get('aimAssist'), set: set('aimAssist'), fmt: (v) => v ? 'On' : 'Off' },
    { label: 'Field of view', get: get('fov'), set: set('fov'), step: 5, min: 60, max: 100 },
    { label: 'Picture', get: picture, set: (v) => { Object.assign(settings, PICTURES[v]); applySettings(); }, options: Object.keys(PICTURES) },
    { label: 'Volume', get: get('vol'), set: set('vol'), step: 0.1, min: 0, max: 1, fmt: pct },
    { label: 'Music', get: get('music'), set: set('music'), step: 0.1, min: 0, max: 1, fmt: pct },
    { label: 'Dev mode', get: () => DEV.on, set: (v) => DEV.set(v), fmt: (v) => v ? 'On' : 'Off', sub: () => (DEV.on ? 'On a copy of your save.<br><kbd>`</kbd> opens the panel.' : 'Everything open, on a copy of your save.') },
    { label: 'Back', quiet: true, action: () => menu.back() },
  ],
});
const controlsScreen = () => ({
  title: 'Controls', wide: true, cls: 'pause',
  html: `<div class="sheet cut"><table class="ctl"><tr><th></th><th>Keys and mouse</th><th>Gamepad</th></tr>${[
    ['Move, look', 'WASD, mouse', 'Sticks'], ['Fire', 'Left button', 'RT'], ['Aim, on and off', 'Right button', 'LT'], ['Run', 'Shift', 'L3'], ['Jump', 'Space', 'A'], ['Crouch, or slide while running', 'C', 'B'],
    ['Reload', 'R', 'X'], ['Use, buy, hold to board up', 'E or F', 'X'], ['Switch weapon', 'Q or wheel', 'Y'], ['Knife', 'V', 'RB'], ['Grenade', 'G', 'LB'], ['Pause', 'Esc or P', 'Start'],
  ].map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`,
  items: [{ label: 'Back', quiet: true, action: () => menu.back() }],
});
function quitToDashboard() {
  giveBack();
  if (window.parent !== window) parent.postMessage({ type: 'limitless:home' }, '*');
  else location.href = '../../';
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const waitingNow = () => (service.waiting ? `${BUTTON}${num(service.waiting)}` : '');
const store = () => storeScreen({ audio, input, menu, purse: { get waiting() { return service.waiting; }, add: (n) => service.addWaiting(n) }, play: startGame, places: () => { if (state !== 'title') toTitle(); menu.push(mapScreen()); } });
const openStore = () => { audio.menuOk(); menu.push(store()); };
const recordsScreen = () => ({
  title: 'Records', cls: 'pause', wide: true,
  html: `<div class="sheet cut"><table class="stats"><tr><th>Best round</th><th>Own points</th><th>Bought points</th></tr>${MAPS.map((m) => `<tr><td>${m.name}</td><td>${bestOn(m.id) || '-'}</td><td>${paidOn(m.id) || '-'}</td></tr>`).join('')}</table></div>
    <div class="sheet cut"><table class="stats"><tr><td>Nights</td><td>${num(records.games)}</td></tr><tr><td>Kills</td><td>${num(records.totalKills)}</td></tr><tr><td>Most kills in a night</td><td>${num(records.bestKills)}</td></tr>${service.found ? `<tr><td>Old reels</td><td>${service.found} of 6</td></tr>` : ''}<tr><td>Clocked out</td><td>${num(service.d.endings)}</td></tr>${service.d.nightBest ? `<tr><td>Best on the night shift</td><td>${service.d.nightBest}</td></tr>` : ''}</table></div>`,
  items: [{ label: 'Back', quiet: true, action: () => menu.back() }],
});
function titleScreen() {
  const d = service.d, ids = Object.keys(KEEPSAKES), some = service.unlocked().length > 1 || records.games > 0;
  menu.open({
    logo: true, cls: 'title', shop: openStore,
    items: [
      { label: 'Clock in', action: () => menu.push(mapScreen()) },
      { label: 'Points', key: 'shop', get right() { return service.waiting ? waitingNow : null; }, quiet: true, action: openStore, sub: () => (service.waiting ? 'Waiting for your next game.' : 'Start your next game with more.') },
      ...(some ? [{ label: 'Keepsake', get: () => d.keep, options: ids, set: (v) => { d.keep = v; service.save(); }, fmt: (v) => KEEPSAKES[v].name, sub: () => { const k = KEEPSAKES[d.keep], p = service.progress(d.keep); return p >= 1 ? k.line : `${k.line}<br>Locked. ${k.need} (${Math.floor(p * 100)}%).`; } }] : []),
      ...(d.endings ? [{ label: 'Shift', get: () => d.night, set: (v) => { d.night = v; service.save(); }, fmt: (v) => v ? 'Night' : 'Evening', sub: () => d.night ? 'Harder, and nobody tells you where to go.' : 'The shift as you know it.' }] : []),
      ...(records.games ? [{ label: 'Records', action: () => menu.push(recordsScreen()) }] : []),
      { label: 'Settings', action: () => menu.push(settingsScreen()) },
      { label: 'Controls', action: () => menu.push(controlsScreen()) },
      { label: 'Leave game', action: quitToDashboard },
    ],
  });
  audio.menuMusic(true);
}
/** where tonight: a picture of each place, in its box */
const mapScreen = () => ({
  title: 'Where tonight', cls: 'maps', row: true, sel: Math.max(0, MAPS.indexOf(mapOf(settings.map))), shop: openStore,
  items: MAPS.map((m) => ({ label: m.name, pic: `maps/${m.id}.jpg`, sub: m.line, note: bestOn(m.id) ? `Best round <b>${bestOn(m.id)}</b>` : 'Not worked yet', action: () => busy(() => { loadMap(m.id); startGame(); }, game.mapId !== m.id) })),
  foot: () => `<span><kbd>${input.btn('ok')}</kbd>Clock in</span><span data-back><kbd>${input.btn('cancel')}</kbd>Back</span>${service.waiting ? `<span>${waitingNow()}</span>` : ''}`,
});
/** something slow: say so first, then do it */
function busy(fn, slow = true) { if (!slow) return fn(); loadingEl.textContent = 'Clocking in'; loadingEl.style.display = 'grid'; requestAnimationFrame(() => setTimeout(() => { fn(); loadingEl.style.display = 'none'; last = performance.now(); }, 30)); }
function pauseScreen() {
  const goal = game.quest.objective();
  menu.open({
    title: 'Paused', cls: 'pause',
    html: `<div class="best cut">Round <b>${Math.max(1, game.round.n)}</b>&emsp;${plural(game.stats.kills, 'kill')}${goal ? `<br>${goal}` : ''}</div>`,
    items: [
      { label: 'Resume', action: resume },
      { label: 'Settings', action: () => menu.push(settingsScreen()) },
      { label: 'Controls', action: () => menu.push(controlsScreen()) },
      ...(DEV.on ? [{ label: 'Dev panel', action: () => dev.toggle(true) }] : []),
      { label: 'Restart', action: startGame },
      { label: 'Quit to title', action: toTitle },
      { label: 'Leave game', action: quitToDashboard },
    ],
    back: resume,
  });
}
/** leaving before round two: the points bought for this game go back to waiting */
function giveBack() { if (game.bought && !game.over && game.round.n < 2) service.addWaiting(game.bought); game.bought = 0; }
addEventListener('pagehide', giveBack); // closed from outside: the same
function toTitle() { giveBack(); state = 'title'; audio.quiet?.(); hud.show(false); game.audio.boss(false); game.reset(); titleScreen(); }
function gameOverScreen() {
  const s = game.stats, r = game.round.n, won = game.won, night = game.night;
  const acc = s.shots ? Math.round(Math.min(1, s.hits / s.shots) * 100) : 0;
  const mins = Math.floor(s.time / 60), secs = Math.floor(s.time % 60).toString().padStart(2, '0');
  const paid = game.bought > 0, board = paid ? records.paid : records.maps, was = board[game.mapId] || 0, isBest = r > was, had = service.unlocked(); board[game.mapId] = Math.max(was, r);
  if (!paid) { records.bestRound = Math.max(records.bestRound, r); records.bestKills = Math.max(records.bestKills, s.kills); if (night && r > service.d.nightBest) { service.d.nightBest = r; service.save(); } }
  records.games++; records.totalKills += s.kills; save('records', records);
  const fresh = service.unlocked().filter((k) => !had.includes(k) || (k === 'stub' && won && service.d.endings === 1));
  // what is closest to being earned, so there is always a next thing
  const next = Object.keys(KEEPSAKES).filter((k) => service.progress(k) < 1).sort((a, b) => service.progress(b) - service.progress(a))[0];
  const row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  const lines = [isBest ? `<b>New best${paid ? ' with bought points' : ' round'}</b>` : `Best round${paid ? ' with bought points' : ''} <b>${was}</b>`, ...fresh.map((k) => `Keepsake earned: <b>${KEEPSAKES[k].name}</b><br>${KEEPSAKES[k].line}`), !fresh.length && next ? `Next keepsake: ${KEEPSAKES[next].need.toLowerCase()} (${Math.floor(service.progress(next) * 100)}%)` : '', won && service.d.endings === 1 ? 'The night shift is open.' : ''].filter(Boolean);
  menu.open({
    title: won ? 'Clocked out' : `Round ${r}`, cls: 'over', shop: openStore,
    html: `<div class="sheet cut"><table class="stats">${row('Kills', num(s.kills))}${row('Headshots', num(s.headshots))}${row('Accuracy', acc + '%')}${row('Points earned', num(s.earned))}${paid ? row('Points bought', num(game.bought)) : ''}${row('Time', `${mins}:${secs}`)}</table></div><div class="best cut night">${lines.join('<br>')}</div>`,
    items: [
      { label: 'Clock in again', action: startGame },
      { label: 'Points', key: 'shop', get right() { return service.waiting ? waitingNow : null; }, quiet: true, action: openStore },
      { label: 'Another place', action: () => { toTitle(); menu.push(mapScreen()); } },
      { label: 'Title', action: toTitle },
      { label: 'Leave game', action: quitToDashboard },
    ],
  });
}

// ---------------------------------------------------------------- state changes
function startGame() {
  audio.init(); applySettings(); audio.menuMusic(false);
  menu.close(); hud.reset();
  giveBack(); game.start(service.takeWaiting());
  kc.clear();
  enter();
}
function resume() {
  audio.init();
  menu.close();
  enter();
}
/** into the shift. a mouse has to be handed over by the browser first; with a gamepad there is nothing to wait for */
function enter() {
  state = 'resume'; hud.show(true);
  if (input.padUsed) state = 'play'; else input.lock();
  showResume(state === 'resume');
}
// started on a gamepad, then reached for the mouse
canvas.addEventListener('mousedown', () => { if (state === 'play' && !input.locked && !input.free) input.lock(); });
function showResume(v) {
  resumeEl.style.display = v ? 'flex' : 'none';
  resumeEl.querySelector('b').textContent = input.padUsed ? 'Press A to play' : 'Click to play';
}
function pause() {
  if (state !== 'play' && state !== 'resume') return;
  state = 'pause'; game.fx.hush();
  showResume(false); hud.show(false);
  input.unlock();
  pauseScreen();
}
function gameOver() {
  setTimeout(() => {
    if (!game.over || state === 'title') return;
    state = 'over'; showResume(false); game.fx.hush();
    input.unlock();
    hud.show(false);
    gameOverScreen();
  }, 1800);
}
async function clockOut(full) {
  state = 'ending'; showResume(false); input.unlock(); hud.show(false);
  await playEnding({ audio, cards: game.map ? game.map.job.ending(full, plural(game.round.n, 'round')) : [
    { scene: 'leader', sec: 3, text: '' }, { scene: 'man', sec: 5, text: 'The last reel runs to the end.' }, { scene: 'crowd', sec: 5, text: 'One by one, the audience sits back down.' },
    { scene: 'stairs', sec: 5.5, text: full ? 'You leave the doors open behind you. All six of them walk out into the street.' : 'You lock the doors behind you. Downstairs, somebody is still clapping.' },
    { scene: 'dawn', sec: 6, text: '6:07. The clocks start again.' }, { scene: 'empty', sec: 3.5, text: full ? 'Nobody ever finds the sixth reel. You burned it.' : `You survived ${plural(game.round.n, 'round')}. There were six reels.` },
  ] });
  if (state === 'ending') { state = 'over'; gameOverScreen(); }
}
input.onBlur = () => { if (state === 'play') pause(); };
input.onLockChange = (locked) => {
  if (locked && state === 'resume') { state = 'play'; showResume(false); }
  else if (!locked && state === 'play' && !input.padUsed) pause();
};
// no pointer lock available (e.g. an embedded preview browser): play with free mouse-look instead of waiting forever
input.onLockFail = () => { if (state === 'resume') { state = 'play'; showResume(false); } };
resumeEl.addEventListener('click', () => { audio.init(); if (state === 'resume') input.lock(); });

async function startKillcam(k) {
  state = 'killcam'; game.fx.hush();
  hud.show(false);
  const sub = k.count ? `${k.count()} KILLS · ONE SHOT` : k.subtitle;
  await kc.play({ title: k.title, subtitle: sub, accent: k.accent, slowmo: k.slowmo, lastSeconds: 2.4 });
  if (state !== 'killcam') return;
  hud.show(true);
  if (game.over) return;
  if (input.locked || input.free || input.padUsed) { state = 'play'; return; } // still holding the mouse: straight back in
  state = 'resume';
  showResume(true);
}

// ---------------------------------------------------------------- loop
let last = performance.now();
// title flythrough: a series of slow dolly shots (cuts between them)
function titleCam(dt) {
  titleT += dt / 11;
  const shots = game.def.shots, i = Math.floor(titleT) % shots.length, f = titleT % 1, e = f * f * (3 - 2 * f);
  const s = shots[i];
  const L = (a, b) => a.map((v, k) => v + (b[k] - v) * e);
  game.camera.position.set(...L(s.a, s.b)); game.player.pos.set(...L(s.a, s.b));
  game.camera.lookAt(...L(s.la, s.lb));
  game.camera.fov = 62; game.camera.updateProjectionMatrix();
  // the logo owns the left third: look a little to the side of it
  const w = innerWidth, h = innerHeight; if (w > h) { game.camera.setViewOffset(w, h, -w * 0.16, 0, w, h); }
  const t = performance.now() / 1000; game.time = t;
  game.power = true;
  for (let k = 0; k < (titleT - dt / 11 < i || f < 0.01 ? 40 : 1); k++) game.lighting(k ? 0.1 : dt, t, s.z);
  game.world.update(dt, t); game.quest.update(dt, t);
  game.fx.update(dt);
  fade = Math.min(1, Math.min(f, 1 - f) * 11 * 1.4); // each shot comes up out of the dark
}
let fade = 1;

/** the grade: which part of the building, how hurt, what is running */
function look(dt) {
  place(dt);
  const u = pipe.post.uniforms, P = game.player, on = state === 'play' || state === 'resume' || state === 'pause', ins = game.powerups.insta > 0, dbl = game.powerups.double > 0;
  u.uFlash.value = on ? (game.flash || 0) * 0.55 : 0; u.uShadow.value.copy(game.look.dark).multiplyScalar(fade); u.uLight.value.copy(game.look.light).multiplyScalar(fade);
  u.uDesat.value += ((state === 'over' ? 0.85 : P.downed && on ? 0.7 : on ? (1 - P.hp / P.maxHp) * 0.35 : 0) - u.uDesat.value) * Math.min(1, dt * 5);
  u.uTintAmt.value = on ? (P.downed ? 0.16 : ins ? 0.06 : dbl ? 0.035 : P.inAcid ? 0.1 : 0) : 0;
  if (P.downed) u.uTint.value.set(0.5, 0, 0); else if (ins) u.uTint.value.set(0.6, 0, 0.05); else if (dbl) u.uTint.value.set(0.4, 0.33, 0); else u.uTint.value.set(0.2, 0.5, 0.05);
  u.uBurn.value = on ? Math.min(0.8, (game.boss.burn || 0) * 0.7) : 0; u.uBloom.value = 0.85 + (on ? (game.sung || 0) * 0.9 : 0);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; // the first frame can carry a time from before the page was ready
  input.update(dt); dev.count(now);
  game.inputEnabled = state === 'play';

  if (state !== 'title') { fade = 1; if (game.camera.view) game.camera.clearViewOffset(); }
  if (state === 'title' || state === 'over') { if (!dev.open) menu.update(dt); if (state === 'title') titleCam(dt); }
  else if (state === 'pause') { if (!dev.open) menu.update(dt); }
  else if (state === 'resume') {
    if (input.padUsed && (input.pressed('ok') || input.pressed('pause'))) { state = 'play'; showResume(false); }
    resumeEl.querySelector('b').textContent = input.padUsed ? 'Press A to play' : 'Click to play';
  } else if (state === 'play') {
    if (input.pressed('pause')) pause();
    else {
      if (!DEV.on || DEV.rate) game.update(dt * DEV.rate); else { game.player.update(dt, input, settings); game.dev(dt); game.lighting(dt, game.time); game.camera.updateMatrixWorld(); } // a stopped clock: only your eyes move
      const pk = game.pendingKillcam;
      if (pk && !game.over) { pk.delay -= dt; if (pk.delay <= 0) { game.pendingKillcam = null; startKillcam(pk); } }
    }
  }
  if (state !== 'play' && state !== 'title' && game.fx.streaks.visible) game.fx.hush(); // the world stands still (menu, replay, end): no shot may stay in the air

  look(dt);
  if (state !== 'killcam') {
    const showVM = state !== 'title' && state !== 'over' && state !== 'ending';
    pipe.render(game.scene, game.camera, showVM ? game.weapons.scene : null, game.weapons.camera);
    kc.capture(now);
  }
}

// boot
loadMap(settings.map); hud.show(false); titleScreen(); titleCam(0);
requestAnimationFrame((t) => { loadingEl.style.display = 'none'; frame(t); });
// unlock audio on first gesture
const wake = () => { audio.init(); applySettings(); if (state === 'title') audio.menuMusic(true); };
addEventListener('pointerdown', wake, { once: true });
addEventListener('keydown', wake, { once: true });
// the test hook: steps and draws by hand, for a tab nobody is looking at
window.__t = window.__ds = {
  dev, DEV,
  get game() { return game; }, pipe, settings, input, kc, service, records, menu, audio, hud, look, renderer, MAPS, loadMap, get state() { return state; }, set state(v) { state = v; },
  play(id) { if (id) loadMap(id); startGame(); state = 'play'; showResume(false); input.unlock(); }, killcam(k) { startKillcam(k); }, titleAt(i, f = 0.5) { state = 'title'; titleT = i + f; titleCam(0); fade = 1; look(1); pipe.render(game.scene, game.camera, null); },
  step(ms = 33, dt = 1 / 30) { const n = Math.max(1, Math.round(ms / 1000 / dt)); for (let i = 0; i < n; i++) { input.update(dt); game.inputEnabled = true; game.update(dt); fade = 1; look(dt); } this.draw(); return game.time; },
  draw() { pipe.render(game.scene, game.camera, state === 'title' ? null : game.weapons.scene, game.weapons.camera); },
  /** look from anywhere: position, a point to look at, which part of the map lights it */
  cam(a, b, z, fov = 75) { const C = game.camera; if (C.view) C.clearViewOffset(); C.position.set(...a); C.lookAt(...b); C.fov = fov; C.updateProjectionMatrix(); game.player.pos.set(a[0], a[1] - 1.6, a[2]); for (let i = 0; i < 50; i++) game.lighting(0.1, 10 + i * 0.01, z); game.fx.update(0.016); game.level.updateDecor(12, game.power, 0.016, game); fade = 1; look(1); pipe.render(game.scene, C, null); },
  /** the picture as a small file, sent to the server under a number */
  async shot(n, w = 960) { const c = document.createElement('canvas'), h = Math.round(w * canvas.height / canvas.width); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0, w, h); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)); if (n) await fetch(`/__intro_frame?i=${n}`, { method: 'POST', body: b }); return b.size; },
  go(screen) { hud.show(false); if (screen === 'store') { titleScreen(); openStore(); } else if (screen === 'records') { titleScreen(); menu.push(recordsScreen()); } else if (screen === 'maps') { titleScreen(); menu.push(mapScreen()); } else if (screen === 'title') toTitle(); else if (screen === 'pause') { state = 'pause'; pauseScreen(); } else if (screen === 'over') { state = 'over'; gameOverScreen(); } },
};
