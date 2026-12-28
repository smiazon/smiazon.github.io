// KILLCAM: the match itself. Movement, rifles, the things that watch you, scoring, and the recorder behind every killcam.
import { free } from './free.js';
import * as THREE from 'three';
import { medal, gunMark, askClimb } from './hud.js';
import { MAPS, WEAPONS, MIXTAPES, BOTS, BOT_CHAT } from './data.js';
import { buildWeapon, buildTarget, buildAvatar, buildBoardVM, ghostMaterial } from './models.js';
import { buildWorld } from './world.js';
import { NIGHTS } from './nights.js';
import { isBone, BONE } from './bones.js';
import { LAYOUTS, ARENA } from './layouts.js';
import { createPost } from './post.js';
import { createFx } from './fx.js';
import { handFlash } from './muzzle.js';
import { rayFace, rayRamp, onRamp, rampUnder, floorAt, nearRail, surf } from './solid.js';
import { createSnipers, buildBot, poseBot, toyed, KINDS } from './snipers.js';
import { poseBird } from './flock.js';
import { createDirector } from './director.js';
import { createBoss } from './boss.js';
import { TRICKS, spinName, spinPoints } from './contracts.js';
import * as AIR from './airwork.js';
import { loadGhost, saveGhost } from './reel.js';
import { palette } from './palette.js';
import { audio } from './audio.js';
import { settings } from './settings.js';
import { pad } from './pad.js';
import { T, createTunePanel } from './tune.js';
import { DEV } from './devsave.js';
import { drive, TIMES, TRICKS as KNIFE, PLAY } from './moves.js';
import { dressArms, stripArms, arms, buildBody } from './body.js';
import { YOU } from './people.js';
import { needleGeo } from './arms.js';
import { classes, slotsOf, powers, none } from './loadout.js';
import { createStreaks } from './streaks.js';
import { createNuke, nukeSpot } from './nuke.js';

const $ = (s) => document.querySelector(s);
const V3 = THREE.Vector3;
const D2R = Math.PI / 180;

// ---- feel constants (the live ones are in tune.js) ---------------------------
const SESSION = 150;
const EYE = 1.62, PH = 1.8, PR = 0.34;
const AIR_MAX = 7.8;
const BOARD_CD = 2.0;
const COYOTE = 0.1, JUMP_BUFFER = 0.13, FLIP_TIME = 0.5, SWAP_TIME = 0.25; // a swap takes this long, and so does the wait before the next one
const SLIDE_TIME = 0.75, SLIDE_CD = 0.7, SLIDE_DROP = 0.55;
const STREAK_WINDOW = 6;
// base radians per raw mouse count, scaled by T.SENS. About 35 cm per 360 on an 800 dpi mouse at 1.0
const SENS = 0.00045;
// a rifle bullet is flat and instant for this far; after that it is a real thing in the air
const FLAT = 40, BULLET_V = 150, BULLET_G = 9.8, WIND_K = 1.4;

function raySphere(o, d, c, r) {
  const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z;
  const b = ox * d.x + oy * d.y + oz * d.z;
  const h = b * b - (ox * ox + oy * oy + oz * oz - r * r);
  if (h < 0) return Infinity;
  const t = -b - Math.sqrt(h);
  return t >= 0 ? t : Infinity;
}
const inBox = (p, b, m = 0) => p.x > b.min.x - m && p.x < b.max.x + m && p.y > b.min.y - m && p.y < b.max.y + m && p.z > b.min.z - m && p.z < b.max.z + m;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

export function createGame({ canvas, profile, tutorial, toast, onEnd, onPause, onResume, onTape }) {
  // ---- renderer ------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const maxPr = () => Math.min(window.devicePixelRatio, 1.5);
  let pr = maxPr();
  renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;
  const post = createPost(renderer);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.05, 700);
  camera.rotation.order = 'YXZ';
  const vmScene = new THREE.Scene();
  const vmCam = new THREE.PerspectiveCamera(56, 1, 0.01, 10);
  const vmHemi = new THREE.HemisphereLight('#ffffff', '#3a3550', 0.9); vmScene.add(vmHemi);
  const vmSun = new THREE.DirectionalLight('#fff3e0', 2.4); vmSun.position.set(-1, 2, 1.2); vmScene.add(vmSun);
  const vmRim = new THREE.DirectionalLight('#9fc0ff', 1.4); vmRim.position.set(2, 0.6, -1.4); vmScene.add(vmRim);
  const time = { value: 0 };

  let vw = 1, vh = 1;
  function resize() {
    vw = Math.max(1, window.innerWidth); vh = Math.max(1, window.innerHeight);
    renderer.setPixelRatio(pr);
    renderer.setSize(vw, vh, false);
    post.size(vw * pr, vh * pr);
    camera.aspect = vmCam.aspect = vw / vh;
    vmCam.fov = vw < vh ? 74 : 56;
    camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix();
    ticks();
  }

  // ---- state ---------------------------------------------------------------
  let world = null, boxes = [], ramps = [], map = null, match = null, ext = null;
  const fx = createFx(scene); fx.eye = () => camera.position;
  const projGroup = new THREE.Group(); scene.add(projGroup);
  const tapesG = new THREE.Group(); scene.add(tapesG);

  const player = {
    pos: new V3(), vel: new V3(), yaw: 0, pitch: 0, ground: false, lastGround: 0, jumps: 1,
    board: { active: false, speed: 0, heading: 0, seam: 0, ollieT: -9, flipped: false, flipT: 0, pop: 0 }, boardCd: 0, airSpin: 0, lastSpin: 0, dip: 0, dipV: 0, fovKick: 0,
    jumpBuf: 0, cuttable: false, wallN: new V3(), wallT: -1, wallKicks: 3, wallBox: null,
    slideT: 0, slideCd: 0, crouch: 0, rollKick: 0, landTilt: 0,
    wallRun: null, wallRunCd: 0, hang: null, hangCd: 0, mantle: null, didFlip: false, bf: null, bfOut: null, flips: [], slideBuf: -9,
    ramp: null, rampT: -9, climb: 0, slope: 0, ux: 0, uz: 0, grind: null, grindCd: 0, dead: false,
  };

  let targets = [];
  let projectiles = [];
  let flights = [];

  // weapons
  let slots = [];
  let cur = 0, last = 1, swapT = 0, swapAt = -9, flourishT = 0, flourishD = 0.7, flourishN = -1, lastPlay = -1, wantPlay = -9, shown = null, scopeHeld = 0, scoped = false, recoil = 0, kick = 0;
  // quickscope: one press = scope in, snap, fire, out
  let qs = false, rDownT = -9, rFired = false;
  let pw = none(), cls = null, streaks = null, nuke = null, blastSpot = null, wantSwap = null; // what your perks and streaks do for you now, the class you came with
  const slowGlass = () => S().id === 'mural', adsK = () => (S().def.ads || 1) * pw.ads, QS_IN = () => (slowGlass() ? 0.22 : 0.14) * adsK();
  const tuned = (w) => ({ ...w, cycle: w.cycle * pw.cycle, reload: w.reload * pw.reload, spread: (w.spread || 0) * pw.spread, recharge: w.recharge && w.recharge * pw.reload, mag: w.mag + (w.thrown ? pw.extra : 0) });
  function setPowers(m) { pw = m; for (const q of slots) { q.def = tuned(q.base); q.ammo = Math.min(q.ammo, q.def.mag); } glassFor = ''; renderWeaponHud(); }
  let adsV = 0, adsWas = false;
  const ADS_TIME = () => (slowGlass() ? 0.2 : 0.12) * adsK();
  let out = null, inT = 9, inD = 0.2, swapAll = SWAP_TIME, sideAim = 0; // the gun going down, the one coming up, the needle gun held up to the eye
  const rigOf = (i) => vmModels[i] && vmModels[i].userData.rig, kindOf = (i) => (rigOf(i) || { id: 'other' }).id;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const vmRoot = new THREE.Group();
  vmRoot.scale.setScalar(0.62);
  vmScene.add(vmRoot);
  let vmModels = [];
  let spare = null, body = null, trick = null, lastTrick = -1, wantShot = false; // the knife hand when no gun brings it, your own legs, a swap called back
  let vmBoard = null, avatar = null, ghostAv = null;
  const fire1 = handFlash(vmScene), flashM = fire1.mesh; // the flame at your own barrel, drawn (muzzle.js)

  let mode = 'off'; // off | attract | play | paused | killcam | over
  let gt = 0, timeLeft = SESSION, score = 0, kills = 0, slow = 0;
  let killTimes = [];
  let chain = { tags: new Map(), t: -9, mult: 1 };
  let pendingKC = null, bestClip = null, lastKC = -99;
  let run = null, ghost = null, boss = null;
  let wind = { x: 0, z: 0, s: 0, base: null, a: 0 };
  let parade = { until: -1, next: [] };
  const botScores = new Map();
  let botAcc = 0;

  // things that happen a moment from now, on the match clock
  let queue = [];
  const later = (d, fn) => queue.push({ at: gt + d, fn });

  // recorder
  let frames = [], shotEvents = [], killEvents = [];

  // input
  const keys = {};
  const mouse = { l: false, r: false, dx: 0, dy: 0 };

  // ---- the yard --------------------------------------------------------------
  function loadWorld(id, park = null) {
    if (world && world.id === id && !park) { fx.clear(); fx.clearPaint(); return; }
    if (world) { scene.remove(world.group); world.dispose(); }
    world = buildWorld(id, { renderer, time, park });
    map = world.map; boxes = world.boxes; ramps = world.ramps;
    audio.setPlace(NIGHTS[id] || null);
    scene.add(world.group);
    scene.fog = world.fog; 
        vmSun.color.set(world.look.sun); vmHemi.color.set(world.look.sky); vmHemi.groundColor.set(world.look.earth); vmRim.color.set(world.look.fog);
    post.look(world.look);
    palette.setAnchor(id === 'lot' ? MAPS.find((m) => m.id === world.theme).hue : map.hue);
    fx.clear(); fx.clearPaint();
    // tapes hidden in this yard
    tapesG.children.forEach((q) => free(q)); tapesG.clear();
    world.layout.tapes.forEach((p, i) => {
      const g = new THREE.Group(), have = (profile.tapes || []).includes(id + i);
      const m = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, ...o });
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.09), m('#f4eee0', { emissive: world.pal[2], emissiveIntensity: 0.25 }));
      const lab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.19, 0.1), m(world.pal[1])); lab.position.y = 0.05;
      g.add(shell, lab);
      for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.12, 14).rotateX(Math.PI / 2), m('#1c1d2a')); h.position.set(s * 0.12, 0.04, 0); g.add(h); }
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.53, 40), new THREE.MeshBasicMaterial({ color: world.pal[5].clone().multiplyScalar(1.8), transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); g.add(halo);
      g.position.set(...p); g.userData = { id: id + i, y: p[1], have }; g.visible = !have; g.traverse((o) => { if (o.isMesh) o.castShadow = o !== halo; });
      tapesG.add(g);
    });
  }
  const groundAt = (p) => floorAt(boxes, ramps, p.x, p.y + 0.4, p.z);

  function checkTapes() {
    for (const g of tapesG.children) {
      if (!g.visible || player.pos.distanceToSquared(g.position) > 2.6 && g.position.distanceToSquared(new V3(player.pos.x, player.pos.y + 1, player.pos.z)) > 2.2) continue;
      g.visible = false;
      score += 500; if (run) run.score += 500;
      profile.cassettes = (profile.cassettes || 0) + 1;
      profile.tapes = [...new Set([...(profile.tapes || []), g.userData.id])];
      profile.save();
      audio.play('stinger');
      fx.ring(g.position.clone(), new V3(0, 1, 0), world.pal[5], 2.4, 0.6);
      const n = profile.tapes.length;
      toast('B-side found', n % 3 === 0 ? `${n} of 15. The band just got bigger` : `${n} of 15`);
      audio.setLayers(Math.floor(n / 3));
      onTape && onTape(n);
      renderScore();
    }
  }

  // ---- targets -----------------------------------------------------------------
  const colFor = (kind) => ({ watcher: palette.color(165, 0.72, 0.6), shutter: palette.color(330, 0.8, 0.62), twin: palette.color(110, 0.75, 0.62), courier: palette.color(40, 0.95, 0.6), far: new THREE.Color('#ff5a4a'), director: new THREE.Color('#ff4a5e'), bot: new THREE.Color('#ffffff') }[kind]);
  const RADIUS = { watcher: 0.9, shutter: 0.92, twin: 0.76, courier: 0.72, far: 1.5, director: 0, bot: 0.5 };
  const COOL2 = new THREE.Color('#fff0c8');
  function setTargets(kinds) {
    targets.forEach((w) => { if (w.mesh.userData.wreck) w.mesh.userData.wreck.dispose(); scene.remove(w.mesh); free(w.mesh, false); });
    let tw = null;
    targets = kinds.map((k, i) => {
      const kind = typeof k === 'string' ? k : k.kind, col = k.col ? new THREE.Color(k.col) : colFor(kind), mesh = kind === 'bot' ? buildBot(k.col || '#e2683f', isBone(world) ? 'bone' : !!world && world.id === 'flat') : buildTarget(kind, col, palette.color(0, 0.8, 0.6));
      if (kind === 'bot' && world && world.id === 'flat') toyed(mesh, k.col);
      scene.add(mesh); mesh.visible = false;
      const w = { i, kind, mesh, col, r: RADIUS[kind], pos: new V3(), home: new V3(), prev: new V3(), yaw: 0, homeYaw: 0, t: Math.random() * 10, sus: 0, cool: 0, alive: false, respawn: 0.2 + i * 0.22, rad: 0, spd: 0.5, open: 0, fuse: 0, mate: null, hop: null, nextHop: 6 + Math.random() * 12, poleLen: 1.4, fly: 0, gazeT: -9, gazeY: 0, bot: kind === 'bot' ? i : -1, from: k.from || 0, extra: !!k.extra };
      if (w.extra) w.respawn = Infinity;
      if (kind === 'twin') { if (tw) { tw.mate = w; w.mate = tw; tw = null; } else tw = w; }
      if (kind === 'far') w.respawn = 0;
      return w;
    });
  }

  let screened = false;
  const eyeOf = (p = player) => new V3(p.pos.x, p.pos.y + EYE + p.dip - p.crouch, p.pos.z);
  function freeSpot(minD, near = null, spread = 0) {
    const sol = world.layout.solids, boards = screened && !near ? boxes.filter((b) => b.pass && b.max.y - b.min.y > 2) : null;
    for (let tries = 0; tries < 90; tries++) {
      let p;
      if (near) { const a = Math.random() * Math.PI * 2, d = spread * (0.8 + Math.random() * 0.5); p = new V3(near.x + Math.cos(a) * d, near.y + (Math.random() - 0.4) * 1.6, near.z + Math.sin(a) * d); p.y = Math.max(p.y, floorAt(boxes, ramps, p.x, p.y + 0.5, p.z) + 1.4); }
      else if (boards && boards.length && Math.random() < 0.8) {
        const b = boards[Math.floor(Math.random() * boards.length)], x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, thinX = b.max.x - b.min.x < b.max.z - b.min.z;
        const away = thinX ? Math.sign(x - player.pos.x) || 1 : Math.sign(z - player.pos.z) || 1, off = 1.7 + Math.random() * 1.1;
        p = new V3(x + (thinX ? away * off : (Math.random() - 0.5) * 2), b.min.y + 1.35, z + (thinX ? (Math.random() - 0.5) * 2 : away * off));
      } else if (Math.random() < 0.5) {
        const [x, z, w, d, h, y0 = 0, kind] = sol[Math.floor(Math.random() * sol.length)];
        if (kind === 'board' || kind === 'brass' || kind === 'cloth' || w * d < 4) continue;
        p = new V3(x + (Math.random() - 0.5) * w * 0.6, y0 + h + 1.5, z + (Math.random() - 0.5) * d * 0.6);
      } else { p = new V3((Math.random() - 0.5) * (ARENA * 2 - 6), 0, (Math.random() - 0.5) * (ARENA * 2 - 6)); p.y = floorAt(boxes, ramps, p.x, 8, p.z) + 1.5; }
      if (!boards && !near) { const up = p.y + 0.3 + Math.random() * 1.9; if (!boxes.some((b) => !b.bound && inBox(new V3(p.x, up, p.z), b, 0.95))) p.y = up; } // a good high perch
      if (Math.abs(p.x) > ARENA - 1.6 || Math.abs(p.z) > ARENA - 1.6) continue;
      if (boxes.some((b) => !b.bound && inBox(p, b, boards ? 0.8 : 0.95))) continue;
      if (p.distanceTo(player.pos) < minD) continue;
      if (targets.some((w) => w.alive && (w.pos.distanceTo(p) < 2.6 || (w.hop && w.home.distanceTo(p) < 2.6)))) continue;
      return p;
    }
    return near ? null : new V3((Math.random() - 0.5) * 30, 9, (Math.random() - 0.5) * 30);
  }

  function spawnTarget(w) {
    if (w.kind === 'courier') {
      const l = world.layout.couriers; w.path = l[Math.floor(Math.random() * l.length)]; w.u = Math.random() * w.path.length; w.dir = Math.random() < 0.5 ? 1 : -1; w.spd = 7 + Math.random() * 2.5 + (run && run.c.id[0] === 'c' ? 1 : 0);
      for (let k = 0; k < 12; k++) { onPath(w); if (w.pos.distanceTo(player.pos) > 13) break; w.u = Math.random() * w.path.length; }
    } else if (w.kind === 'far') {
      const free = world.layout.far.filter((f) => !targets.some((o) => o !== w && o.alive && o.kind === 'far' && Math.abs(o.home.x - f[0]) < 1 && Math.abs(o.home.z - f[2]) < 1) && (!w.lastFar || w.lastFar !== f));
      const f = free[Math.floor(Math.random() * free.length)]; w.lastFar = f; w.home.set(...f); w.pos.copy(w.home); w.homeYaw = w.yaw = Math.atan2(w.home.x, w.home.z);
    } else {
      const m = w.mate;
      let p = m && m.alive ? freeSpot(9, m.pos, 4.4) : null;
      if (!p) p = freeSpot(12);
      w.home.copy(p); w.pos.copy(p);
      const to = Math.atan2(-(player.pos.x - p.x), -(player.pos.z - p.z));
      w.homeYaw = to + (w.kind === 'shutter' ? (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 2.2);
      w.yaw = w.homeYaw;
      w.poleLen = Math.max(0.3, p.y - floorAt(boxes, ramps, p.x, p.y, p.z) - 0.3); w.hop = null; w.nextHop = 8 + Math.random() * 14;
    }
    w.alive = true; w.sus = 0; w.cool = 0.8; w.open = 0; w.fuse = 0; w.pop = 0; w.prev.copy(w.pos);
    w.mesh.visible = true; w.mesh.scale.setScalar(0.01);
  }
  // off to another pole: on a whim, or because the one beside it just burst
  function hop(w, quick = false) {
    if (!w.alive || w.hop || w.fuse > 0 || screened || boss || !['watcher', 'shutter', 'twin'].includes(w.kind) || (w.kind === 'twin' && !quick)) return;
    if (w.kind === 'twin') return;
    const to = freeSpot(8, w.home, 5 + Math.random() * 7); if (!to || !losClear(w.pos, to, 0.4)) { w.nextHop = 3; return; }
    w.hop = { a: w.pos.clone(), b: to, t: 0, d: Math.max(0.9, w.pos.distanceTo(to) / (quick ? 8.5 : 5.5)), h: 1 + Math.random() }; w.home.copy(to); w.nextHop = 9 + Math.random() * 14;
    w.nextLen = Math.max(0.3, to.y - floorAt(boxes, ramps, to.x, to.y, to.z) - 0.3); if (w.pos.distanceTo(player.pos) < 26) audio.play('flap', { v: 1 - w.pos.distanceTo(player.pos) / 28 });
  }
  // the whole flock turns its heads together; it runs through them like a wave
  const hash1 = (n) => { const q = Math.sin(n * 127.1) * 43758.5453; return q - Math.floor(q); };
  function gaze(w) {
    if (gt < w.gazeT) return w.gazeY;
    const n = Math.floor((gt - Math.hypot(w.pos.x, w.pos.z) * 0.035 + 3) / 3.6); if (n % 3 === 1) return Math.atan2(-(gazeP.x - w.pos.x), -(gazeP.z - w.pos.z)) + (hash1(n + w.i) - 0.5) * 1.3;
    return hash1(n) * Math.PI * 2 + (hash1(w.i * 3.7) - 0.5) * 0.7;
  }
  const gazeP = new V3(); let gazeN = -1;
  function onPath(w) {
    const p = w.path, n = p.length, u = ((w.u % n) + n) % n, i = Math.floor(u), t = u - i, q = (k) => p[(i + k + n) % n];
    w.pos.set(cr(q(-1)[0], q(0)[0], q(1)[0], q(2)[0], t), cr(q(-1)[1], q(0)[1], q(1)[1], q(2)[1], t), cr(q(-1)[2], q(0)[2], q(1)[2], q(2)[2], t));
  }

  // ---- weapons -------------------------------------------------------------
  const slotIds = (tape) => (tape === 'throws' ? ['rose', 'vinyl'] : tape === 'own' ? (profile.custom && profile.custom.length === 3 ? profile.custom : ['mural', 'echo', 'vinyl']) : (MIXTAPES.find((t) => t.id === tape) || MIXTAPES[0]).slots);
  function dress() {
    const accent = `#${palette.color(0, 0.72, 0.6).getHexString()}`, wrap = profile.wrap || 'plain', sleeve = `#${palette.color(0, 0.4, 0.36).getHexString()}`;
    for (const m of [...vmModels, spare]) if (m) { m.removeFromParent(); stripArms(m, vmScene); free(m, false); }
    const plastic = world && world.id === 'flat' ? (lastOpts && lastOpts.match && lastOpts.match.kind === 'team' ? '#4f9440' : '#8cbf3a') : null, toy = plastic && Object.fromEntries(['skin', 'top', 'trim', 'legs', 'boot', 'glove', 'gear', 'strap', 'head', 'white', 'hair', 'metal'].map((k) => [k, plastic]));
    const bone = isBone(world), cloth = toy || { top: accent, trim: bone ? BONE : YOU.c.trim, skin: bone ? BONE : YOU.c.skin };
    vmModels = slots.map((s) => { const m = buildWeapon(s.id, accent, wrap, { hands: true, sleeve: toy || (bone ? { top: accent, skin: BONE, glove: BONE } : sleeve), fit: s.fit }); dressArms(m, vmScene, cloth); m.visible = false; (m.userData.rig ? vmScene : vmRoot).add(m); return m; }); // the two with moves of their own are placed by moves.js, the rest by vmRoot
    spare = slots.some((q) => q.id === 'needle') ? null : buildWeapon('needle', accent, wrap, { hands: true, sleeve: toy || (bone ? { top: accent, skin: BONE, glove: BONE } : sleeve) }); if (spare) { dressArms(spare, vmScene, cloth); spare.visible = false; vmScene.add(spare); } // the knife is always on you
    if (body) { scene.remove(body); free(body, false); } body = buildBody(accent, wrap, bone ? 'bone' : toy); scene.add(body);
    if (vmBoard) { vmScene.remove(vmBoard); free(vmBoard, false); }
    vmBoard = buildBoardVM(accent, wrap); vmBoard.visible = false; vmScene.add(vmBoard);
    if (avatar) { scene.remove(avatar); free(avatar, false); }
    avatar = buildAvatar(accent, { wrap, gun: slots[0].id, toy: isBone(world) ? 'bone' : !!world && world.id === 'flat' }); if (world && world.id === 'flat') toyed(avatar, plastic === '#4f9440' ? '#6fbf5c' : plastic); avatar.visible = false; scene.add(avatar);
  }
  function equip(ids) { // names of guns, or a class with what is bolted on
    slots = ids.map((q) => { const w = q.id ? q : { id: q, def: WEAPONS[q], fit: [] }, def = tuned(w.def); return { id: w.id, fit: w.fit, base: w.def, def, ammo: def.mag, cycleT: 0, reloadT: 0, chargeT: 0 }; }); wantSwap = null;
    cur = 0; last = Math.min(1, slots.length - 1); swapT = 0; out = null; inT = 9; sideAim = 0; trick = null; wantShot = false; swapAt = -9; qs = false; scopeHeld = 0; adsV = 0; flourishT = 0; shown = null; AIR.clear(player); recoil = kick = 0;
    dress();
    vmModels[0].visible = true;
    renderWeaponHud();
  }

  const RUN_POSE = { any: [-0.05, -0.05, 0.04, 0.3, 0.75, 0.32] }; // across the chest while running: moved x y z, turned x y z
  const VM_POS = {
    mural: [0.19, -0.185, -0.4], paperplane: [0.18, -0.18, -0.36], echo: [0.19, -0.18, -0.38],
    hummingbird: [0.17, -0.16, -0.36], rose: [0.17, -0.15, -0.34], vinyl: [0.17, -0.15, -0.42],
  };

  function switchTo(i) {
    if (i === cur || i < 0 || i >= slots.length || mode !== 'play') return;
    if (gt - swapAt < SWAP_TIME) { wantSwap = { i, t: gt }; return; } // still on its way: the press is kept for a moment, not lost
    wantSwap = null;
    const back = i === last && gt - swapAt < 0.7 && !trick; trick = null; wantShot = false;
    const A = TIMES[kindOf(cur)], B = TIMES[kindOf(i)]; // the two moves overlap: one gun is still leaving as the next arrives
    let od = A.drop; inD = B.raise; inT = back ? 0 : -od * (kindOf(cur) === 'needle' ? 0.55 : 0.4); // called back: the first gun turns round at once
    { const k = SWAP_TIME / (-inT + inD * 0.8); od *= k; inD *= k; inT *= k; } // whatever you carry, it is in your hands after a quarter of a second
    out = { i: cur, t: 0, d: od }; last = cur; cur = i;
    if (back && !qs && !mouse.r && Math.random() < trickOdds) { // one time in six, something rarer
      let k = Math.random() * (KNIFE.length - 1) | 0; if (k >= lastTrick && lastTrick >= 0) k++; lastTrick = k; const d = KNIFE[k].d, own = slots[i].id === 'needle'; trick = { k, d, t: 0, own }; moveN++;
      if (!own) { inT = -d * 0.82; if (slots[last].id === 'needle') out = null; }
    }
    swapT = swapAll = -inT + inD * 0.8; swapAt = gt;
    flourishT = 0;
    scopeHeld = 0;
    if (!slots[i].def.sniper) qs = false;
    if (trick) { if (trick.own) swapT = 0.12; audio.play('blade', { d: trick.d }); }
    else audio.play(slots[last].id === 'needle' || slots[i].id === 'needle' ? 'knife' : 'swap');
    tutorial.hit('swap');
    renderWeaponHud();
  }

  let trickOdds = 1 / 6;
  /** a trick never costs you a shot: ask for the gun and it is there */
  function endTrick(shoot) { if (!trick) return; const own = trick.own; trick = null; moveN++; if (own) return; inT = 0; inD = 0.24; swapT = swapAll = 0.18; wantShot = !!shoot; }

  function quickscope() {
    if (mode !== 'play') return; endTrick();
    if (!S().def.sniper) {
      const i = slots.findIndex((x) => x.def.sniper);
      if (i < 0) { fire(); return; }
      switchTo(i);
    }
    qs = true; // scopes in as soon as the swap lands, fires when the glass is up
  }

  // small pull toward a target near the crosshair, only at the moment a quickscope fires
  function qsSnap() {
    const eye = eyeOf();
    const fwd = new V3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
    let best = null, bestA = (match ? 3.2 : 9) * pw.assist * D2R;
    for (const w of hittable()) {
      if (w.kind === 'far' || w.kind === 'body' || (w.owner && w.part !== 'chest')) continue; // past the wall you are on your own
      const v = w.pos.clone().sub(eye); const d = v.length(); v.divideScalar(d);
      if (w.blocks && w.blocks(v)) continue;
      const a = Math.acos(Math.min(1, v.dot(fwd)));
      if (a < bestA && losClear(w.pos, eye)) { bestA = a; best = v; }
    }
    if (!best) return;
    player.yaw += angDiff(player.yaw, Math.atan2(-best.x, -best.z));
    player.pitch = Math.asin(clamp(best.y, -1, 1));
  }

  // a gun trick: never the same one twice running. A shot within a moment of it is worth more
  function flourish(k = -1) {
    if (flourishT > 0 || trick) { wantPlay = gt; return; } if (swapT > 0.05 || S().reloadT > 0 || S().cycleT > 0.1 || mouse.r || player.dead) return; wantPlay = -9;
    const set = PLAY[kindOf(cur)], knives = kindOf(cur) === 'needle' ? KNIFE.length : 0, n = set ? set.length + knives : 0;
    if (!n) { flourishN = -1; flourishT = flourishD = 0.7; shown = { name: 'Spin', at: gt + 0.42 }; moveN++; audio.play('flourish'); return; }
    if (k < 0) { k = Math.random() * (n - 1) | 0; if (k >= lastPlay && lastPlay >= 0) k++; } lastPlay = k;
    if (k >= set.length) { const q = k - set.length, d = KNIFE[q].d; trick = { k: q, d, t: 0, own: true }; moveN++; shown = { name: KNIFE[q].name, at: gt + d * 0.6 }; audio.play('blade', { d }); return; }
    const d = set[k].d; flourishN = k; flourishT = flourishD = d; moveN++; shown = { name: set[k].name, at: gt + d * 0.62 }; audio.play('flourish'); const m = moveN; later(d * 0.84, () => { if (m === moveN) audio.play('catch'); });
  }
  const PLAY_FOR = 1.4; // seconds the crowd remembers it

  // C in the air: over you go, the way you are pushing. Too close to the ground and it is kept as a slide
  function flip() {
    const p = player; if (p.bf || p.board.active || p.hang || p.mantle || p.wallRun || p.grind || p.dead || held()) return false;
    const fl = floorAt(boxes, ramps, p.pos.x + p.vel.x * 0.25, p.pos.y + 0.1, p.pos.z + p.vel.z * 0.25), kind = keys.KeyS ? 'back' : keys.KeyA || pad.mx < -0.6 ? 'left' : keys.KeyD || pad.mx > 0.6 ? 'right' : keys.KeyW ? 'front' : 'back';
    if (AIR.airLeft(p, fl) < AIR.FLIPS[kind].d * 0.8) { p.slideBuf = gt; return false; }
    AIR.start(p, kind); audio.play('flourish'); return true;
  }

  const S = () => slots[cur]; /* for tests */ const setOdds = (v) => { trickOdds = v; };
  const hittable = () => (match ? match.hitboxes() : boss ? [...targets.filter((w) => w.alive), ...boss.hitboxes()] : targets.filter((w) => w.alive));

  // walk a ray through boards, off brass, into whatever is there. dry: only look, touch nothing.
  function castBullet(o, d, { banks = 0, dry = false, far = FLAT } = {}) {
    const path = [o.clone()], hits = [], marks = []; let left = far, pass = 2, bank = 0, through = 0;
    const p = o.clone(), v = d.clone(); const list = hittable(); const done = new Set();
    for (let guard = 0; guard < 16 && left > 0; guard++) {
      let tb = left, hb = null, hf = null;
      for (const b of boxes) { if (b.bound) continue; const f = rayFace(p, v, b); if (f && f.t < tb) { tb = f.t; hb = b; hf = f; } }
      for (const r of ramps) { const f = rayRamp(p, v, r, tb); if (f && f.t < tb) { tb = f.t; hb = r; hf = f; } }
      let tt = tb, hit = null;
      for (const w of list) { if (done.has(w)) continue; const t = raySphere(p, v, w.pos, w.r * pw.assist); if (t < tt) { tt = t; hit = w; } }
      if (!dry) for (const c of world.cloths) { const f = rayFace(p, v, c); if (f && f.t < tt) marks.push({ t: 'cloth', p: p.clone().addScaledVector(v, f.t), n: f.n, col: c.col }); }
      if (hit) {
        done.add(hit); if (hit.owner) hit.owner.parts.forEach((q) => done.add(q)); p.addScaledVector(v, tt); left -= tt;
        const blocked = hit.blocks && hit.blocks(v);
        const shut = hit.kind === 'shutter' && hit.open < 0.45 && v.dot(new V3(-Math.sin(hit.yaw), 0, -Math.cos(hit.yaw))) < -0.25;
        path.push(p.clone());
        if (blocked || shut) { marks.push({ t: 'clank', p: p.clone(), n: v.clone().negate(), w: hit }); return { path, hits, marks, bank, through, dir: v, end: true }; }
        hits.push({ w: hit, at: p.clone(), dir: v.clone(), bank, through, far: far - left });
        if (hits.length >= (match ? 6 : 3) || dry) return { path, hits, marks, bank, through, dir: v, end: true };
        continue;
      }
      p.addScaledVector(v, tb); left -= tb;
      if (!hb) { path.push(p.clone()); break; }
      path.push(p.clone());
      if (hb.pass && pass > 0) {
        pass--; through++;
        const thick = hf.out - hf.t; marks.push({ t: 'board', p: p.clone(), n: hf.n, box: hb }); p.addScaledVector(v, thick + 0.01); left -= thick; marks.push({ t: 'board', p: p.clone(), n: hf.n.clone().negate(), box: hb });
        continue;
      }
      if ((hb.bank && bank < 3) || bank < banks) {
        bank++; marks.push({ t: 'bank', p: p.clone(), n: hf.n, brass: !!hb.bank });
        v.addScaledVector(hf.n, -2 * v.dot(hf.n)); p.addScaledVector(hf.n, 0.01); left = Math.max(left, 34);
        // brass is kind: it leans a little toward whatever is already nearly in line
        let ba = 6 * D2R, bv = null; for (const w of list) { if (done.has(w)) continue; const q = w.pos.clone().sub(p); const dd = q.length(); if (dd > 36) continue; q.divideScalar(dd); const a = Math.acos(Math.min(1, q.dot(v))); if (a < ba && losClear(w.pos, p, 0.9)) { ba = a; bv = q; } } if (bv) v.copy(bv);
        continue;
      }
      marks.push({ t: 'stop', p: p.clone(), n: hf.n, box: hb });
      return { path, hits, marks, bank, through, dir: v, end: true };
    }
    return { path, hits, marks, bank, through, dir: v, end: false, p };
  }
  const _wood = new THREE.Color('#d8a76a'), _hot = new THREE.Color('#ffd27a').multiplyScalar(3), _stone = new THREE.Color('#cfc8d4');
  function playMarks(marks) {
    for (const m of marks) {
      if (m.t === 'cloth') fx.puff(m.p, m.col, 5);
      else if (m.t === 'board') { fx.chips(m.p, m.n, _wood, 10); audio.play('board_hit'); }
      else if (m.t === 'bank') { fx.sparks(m.p, m.n, _hot, 16); fx.ring(m.p.clone().addScaledVector(m.n, 0.03), m.n, world.pal[5], 1.1, 0.35); audio.play(m.brass ? 'gong' : 'ricochet'); }
      else if (m.t === 'clank') { fx.sparks(m.p, m.n, _hot, 14); audio.play('clank'); popup('Shut'); if (m.w && m.w.clank) m.w.clank(); }
      else { fx.chips(m.p, m.n, m.box && m.box.solid ? world.pal[0].clone().lerp(_stone, 0.5) : _stone, 7); audio.play('bump'); }
    }
  }

  const held = () => !!(match && match.count > 0); // the count before a match: look around, touch nothing
  function fire() {
    if (held()) return; if (player.bf) { wantShot = true; return; } const s = S(); if (trick) endTrick(!trick.own); if (flourishT > 0 && !(swapT > 0.05)) { flourishT = 0; moveN++; }
    if (!s || player.dead || swapT > 0.05 || s.cycleT > 0 || s.reloadT > 0) return;
    const def = s.def;
    if (s.ammo < 1) { if (!def.thrown) startReload(); else audio.play('empty'); return; }
    runHold = 0.45;
    if (!DEV.ammo) s.ammo--; moveN++;
    s.cycleT = def.cycle;
    const eye = eyeOf();
    const dir = new V3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
    if (mouse.r) rFired = true;
    const shot = {
      air: !player.ground && !player.hang && !player.mantle, spin: Math.abs(player.airSpin) / D2R, scoped, scopeTime: scopeHeld,
      weapon: s.id, origin: eye.clone(), ricochet: false, t: gt, n: 0,
      flip: player.didFlip && !player.ground, wallRun: !!player.wallRun, hang: !!player.hang, slide: player.slideT > 0, roll: player.board.active, grind: !!player.grind, vert: !!player.vertAir && !player.ground, swap: gt - swapAt < 0.75, buzzer: timeLeft < 1.5,
    };
    if (player.flips.length && shot.air) shot.flips = [...player.flips]; if (shown && gt >= shown.at && gt - shown.at < PLAY_FOR) { shot.play = shown.name; shown = null; }
    if (run) { run.shots++; }
    if (def.sniper) {
      if (!scoped) {
        // from the hip: a random point in a cone
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * def.spread * D2R;
        dir.set(0, 0, -1).applyEuler(new THREE.Euler(player.pitch + Math.sin(a) * r, player.yaw + Math.cos(a) * r, 0, 'YXZ'));
        // and a little luck for a clean spin
        if (shot.spin > 150) { let b = def.spread * 1.15 * D2R, bv = null; for (const w of hittable()) { const q = w.pos.clone().sub(eye).normalize(), an = Math.acos(Math.min(1, q.dot(new V3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'))))); if (an < b && losClear(w.pos, eye)) { b = an; bv = q; } } if (bv) dir.lerp(bv, 0.6).normalize(); }
      }
      if (scoped) tutorial.hit('scope');
      const res = castBullet(eye, dir, { banks: def.banks || 0, far: def.flat || FLAT });
      const col = palette.color(0, 0.8, 0.66), from = muzzleWorld(eye, dir);
      const pts = res.path.slice(); pts[0] = from;
      for (let i = 1; i < pts.length; i++) fx.tracer(pts[i - 1], pts[i], col, 0.4, i > 1 ? 1.5 : scoped ? 0.32 : 1);
      const ev = { t: gt, path: res.path.map((p) => p.clone()), w: s.id }; shotEvents.push(ev);
      playMarks(res.marks);
      audio.play(def.hush ? 'hush' : s.id === 'paperplane' ? 'paper' : s.id === 'echo' ? 'echo' : 'sniper');
      later(0.08, () => audio.play('bolt'));
      recoil = 1; kick = 1; if (!def.hush) muzzleFlash(); if (match) match.heard(eye, !!def.hush);
      if (settings.motion) player.pitch = Math.min(1.5, player.pitch + 0.012);
      if (res.bank) shot.bank = true;
      for (const h of res.hits) { shot.through = h.through > 0; shot.bank = h.bank > 0; land(h.w, shot, h.w.pos.distanceTo(eye), h.dir); }
      if (!res.end) flights.push({ p: res.p.clone(), v: res.dir.clone().multiplyScalar(BULLET_V), life: 2.2, shot, ev, col, hits: res.hits.length, done: new Set(res.hits.map((h) => h.w.owner)), near: 1e9, mesh: null });
      else if (!res.hits.length) miss(shot);
      scopeHeld = 0; // the bolt knocks you out of the glass
    } else {
      const spread = (def.spread || 0) * D2R;
      dir.applyEuler(new THREE.Euler((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, 0));
      const start = eye.clone().addScaledVector(dir, 0.6).add(new V3(0, s.id === 'needle' ? -0.04 : -0.1, 0));
      const pmesh = projectileMesh(s.id);
      pmesh.position.copy(start);
      projGroup.add(pmesh);
      projectiles.push({
        pos: start, vel: dir.clone().multiplyScalar(def.speed).add(new V3(player.vel.x * 0.3, 0, player.vel.z * 0.3)),
        def, id: s.id, mesh: pmesh, shot, bounces: def.bounces || 0, life: 4, stuck: false,
      });
      audio.play(def.thrown ? 'throw' : def.hush ? 'dart' : s.id === 'needle' ? 'needle' : 'dart');
      recoil = def.thrown ? 0.6 : 0.4; kick = 0.3;
      if (!def.thrown && !def.hush) muzzleFlash(0.5); if (!def.thrown && match) match.heard(eye, !!def.hush);
      if (def.thrown) s.chargeT = s.chargeT || def.recharge;
    }
    if (!def.thrown && s.ammo === 0) later(def.cycle, () => { if (S() === s) startReload(); });
    renderWeaponHud();
  }
  const miss = (shot) => { if (run && !shot.n) { run.misses++; } };
  function muzzleWorld(eye, dir) { const r = new V3(Math.cos(player.yaw), 0, -Math.sin(player.yaw)); return scoped || adsV > 0.6 ? eye.clone().add(new V3(0, -0.1, 0)).addScaledVector(dir, 0.6) : eye.clone().addScaledVector(dir, 1).addScaledVector(r, 0.2).add(new V3(0, -0.16, 0)); }
  const muzzleFlash = (k = 1) => fire1.fire(k);

  function startReload() {
    const s = S();
    if (!s || s.def.thrown || s.reloadT > 0 || s.ammo === s.def.mag) return;
    s.reloadT = s.def.reload; moveN++;
    audio.play(s.id === 'needle' ? 'drum' : 'reload');
    renderWeaponHud();
  }

  const pinGeo = needleGeo(2.4).rotateY(Math.PI), pinMat = new THREE.MeshStandardMaterial({ color: '#dfe5ee', roughness: 0.2, metalness: 0.9, emissive: '#8fa0b8', emissiveIntensity: 0.6 }), pinTail = new THREE.CylinderGeometry(0.012, 0.001, 1.6, 6).rotateX(Math.PI / 2);
  const dartGeo = new THREE.CylinderGeometry(0.02, 0.005, 0.34, 6).rotateX(Math.PI / 2), dartMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#7bdff2').multiplyScalar(2) });
  function projectileMesh(id) {
    if (id === 'hummingbird') return new THREE.Mesh(dartGeo, dartMat);
    if (id === 'needle') { const g = new THREE.Group(), n = new THREE.Mesh(pinGeo, pinMat), l = new THREE.Mesh(pinTail, new THREE.MeshBasicMaterial({ color: '#ff3a30', transparent: true, opacity: 0.6, depthWrite: false })); l.position.z = -1.1; g.add(n, l); g.userData.tail = l; return g; }
    const m = buildWeapon(id, `#${palette.color(0, 0.7, 0.62).getHexString()}`, profile.wrap);
    m.rotation.set(0, 0, 0);
    const g = new THREE.Group();
    g.add(m);
    m.scale.setScalar(id === 'vinyl' ? 2.2 : 2.2);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.userData.inner = m;
    return g;
  }

  function losClear(a, b, slack = 0.3) {
    const d = b.clone().sub(a);
    const len = d.length();
    d.divideScalar(len);
    for (const bx of boxes) { if (bx.bound) continue; const f = rayFace(a, d, bx); if (f && f.t < len - slack) return false; }
    for (const r of ramps) { const f = rayRamp(a, d, r, len); if (f && f.t < len - slack) return false; }
    return true;
  }

  // ---- kills & scoring -----------------------------------------------------
  function land(w, shot, dist, dir) {
    shot.n++;
    if (w.owner) { match.hit(w, shot, dist, dir); return; }
    if (w.boss) { boss.hit(w, shot, dist, dir); return; }
    kill(w, shot, dist, dir);
  }
  function kill(w, shot, dist, dir) {
    const def = WEAPONS[shot.weapon], tags = new Set();
    w.alive = false;
    w.respawn = w.kind === 'far' ? 2.4 : w.kind === 'courier' ? 2.6 : 3;
    if (w.extra) w.respawn = Infinity;
    w.mesh.visible = false;
    fx.burst(w.pos, dir.clone().normalize(), w.col, world.pal[2], boxes, w.kind === 'far' ? 2.2 : 1);
    killEvents.push({ t: gt, i: w.i, pos: w.pos.clone(), dir: dir.clone().normalize(), kind: w.kind });
    kills++;
    for (const o of targets) if (o !== w && o.alive && !o.hop && o.pos.distanceTo(w.pos) < 10 && Math.random() < 0.5) later(0.12 + Math.random() * 0.3, () => hop(o, true));

    const spin = shot.air ? shot.spin : 0, trick = spin >= 165 || !!shot.flips;
    if (shot.flips) tags.add('bodyflip'); if (shot.play) tags.add('gunplay');
    if (def.sniper) { if (!shot.scoped) tags.add('noscope'); else if (shot.scopeTime < 0.5) tags.add('quick'); }
    if (def.thrown) tags.add('thrown');
    if (shot.through) tags.add('through');
    if (shot.bank) tags.add('bank');
    if (shot.ricochet) tags.add('ricochet');
    if (shot.n > 1) tags.add('collateral');
    if (shot.flip) tags.add('kickflip'); else if (shot.grind) tags.add('grind'); else if (shot.roll && shot.air && shot.vert) tags.add('vert'); else if (shot.roll) tags.add('rolling');
    if (shot.wallRun) tags.add('wallride');
    if (shot.hang) tags.add('hanging');
    if (shot.slide) tags.add('sliding');
    if (shot.air && !shot.flip && !shot.wallRun && !trick) tags.add('airborne');
    if (shot.swap) tags.add('swap');
    if (shot.buzzer) tags.add('buzzer');
    if (w.kind === 'courier') tags.add('moving');
    if (w.kind === 'far') tags.add('far');
    if (w.kind === 'shutter') tags.add(w.open > 0.45 ? 'opened' : 'behind');
    let pair = false;
    if (w.mate) { if (w.fuse > 0) { pair = true; tags.add('pair'); w.fuse = 0; w.respawn = w.mate.respawn = 2.6; } else if (w.mate.alive) { w.mate.fuse = 2; w.respawn = Infinity; } }

    // the chain: new tricks raise the multiplier, repeats pay less each time
    if (gt - chain.t > STREAK_WINDOW) chain = { tags: new Map(), t: gt, mult: 1 };
    chain.t = gt;
    let pts = 100; const list = [];
    const pay = (id, name, v) => { const n = chain.tags.get(id) || 0; pts += v / (1 + n); chain.tags.set(id, n + 1); list.push([name, v / (1 + n)]); };
    if (spin >= 165) pay('spin', spinName(spin), spinPoints(spin));
    for (const id of tags) { if (id === 'bodyflip') pay('flip' + shot.flips.join(), AIR.flipName(shot.flips), AIR.flipPoints(shot.flips)); else if (id === 'gunplay') pay('play' + shot.play, shot.play, TRICKS.gunplay[1]); else pay(id, id === 'thrown' ? def.name : TRICKS[id][0], TRICKS[id][1]); }
    if (dist > 30 && w.kind !== 'far') pay('long', `${Math.round(dist)} m`, 60);
    if (w.kind === 'far') list[list.findIndex((x) => x[0] === TRICKS.far[0])][0] = `${Math.round(dist)} m`;
    chain.mult = Math.min(4, 1 + 0.25 * Math.max(0, chain.tags.size - 1));

    killTimes.push(gt);
    killTimes = killTimes.filter((t) => t > gt - STREAK_WINDOW);
    const n = killTimes.length;
    const multi = ['', '', 'Double', 'Triple', 'Four', 'Hit a five'][Math.min(n, 5)];
    if (multi) pts += 50 * n;
    if (gt < parade.until) pts *= 2;
    pts = Math.round((pts * chain.mult) / 10) * 10;
    score += pts;

    list.sort((a, b) => b[1] - a[1]);
    audio.play('kill', { streak: n });
    if (trick || n >= 4) audio.play('trick', { k: Math.min(5, Math.floor(spin / 180) + (n >= 5 ? 2 : 0)) });
    hitmarker(true);
    post.u.punch.value = settings.motion ? (trick || n >= 5 ? 1.6 : 0.6) : 0;
    if (trick && settings.motion) slow = 0.16;
    popup(list.slice(0, 3).map((x) => x[0]).join(' · ') || (n > 1 ? multi : ''), pts, trick || n >= 5);
    if (n >= 3) callout(multi);
    feed(true, def.name, list.length ? list[0][0] : '');

    tutorial.hit('kill');
    if (trick) tutorial.hit('trick');
    const st = profile.stats || (profile.stats = {}); st.kills = (st.kills || 0) + 1; if (spin > (st.spin || 0) && trick) st.spin = Math.round(spin); if (dist > (st.far || 0)) st.far = Math.round(dist);

    const ev = { t: gt - (run ? run.t0 : 0), kind: w.kind, tags, spin, dist, air: shot.air, roll: shot.roll || shot.grind, thrown: !!def.thrown, pair, pts, weapon: shot.weapon };
    const worth = trick || n >= 5 || tags.has('bank') || tags.has('far') || tags.has('through') || tags.has('collateral');
    const title = trick ? `${[shot.flips ? AIR.flipName(shot.flips) : '', spin >= 165 ? spinName(spin) : ''].filter(Boolean).join(' ')} ${def.sniper ? (shot.scoped ? 'quickscope' : 'no scope') : def.name.toLowerCase()}` : n >= 5 ? 'Hit a five' : list.length ? list[0][0] : 'Final shot';
    const sub = [def.name, `${Math.round(dist)} m`, ...(n >= 2 ? [multi] : []), ...list.filter((x) => x[0] !== title && !/m$/.test(x[0])).slice(0, 2).map((x) => x[0])].filter((x, i, a) => x !== title && a.indexOf(x) === i).slice(0, 4).join(' · ');
    const cs = pts + (n >= 5 ? 400 : 0);
    const kc = { killT: gt, shotT: shot.t, at: gt + 0.95, title, sub, score: cs, worth, ki: w.i, thrown: !def.sniper };
    if (run) { run.kills.push(ev); run.score += pts; progress(ev, kc); }
    else if ((trick || n >= 5) && (gt - lastKC > 14 || !bestClip || cs > bestClip.score)) { if (!pendingKC || cs >= pendingKC.score) pendingKC = kc; }
    else if (worth && (!bestClip || cs > bestClip.score) && !pendingKC) { const at = kc; later(1, () => { if (!bestClip || at.score > bestClip.score) bestClip = makeClip(at); }); }
    renderScore();
  }

  // contract bookkeeping
  function progress(ev, kc) {
    const c = run.c;
    if (run.done || run.failed) return;
    if (c.score) run.count = run.score;
    else if (c.streak) run.count = killTimes.length;
    else if (!c.boss && c.want(ev)) { run.count++; run.splits.push(+run.t.toFixed(2)); }
    if (kc && (!run.best || kc.score > run.best.score) && kc.worth) { const r = run; later(1, () => { if (!r.done && (!r.clip || kc.score > r.clip.score)) r.clip = makeClip(kc); }); run.best = kc; }
    if (c.score) { const top = c.marks.reduce((m, x) => Math.max(m, x.points || 0), c.n); if (run.count >= top) { run.done = true; if (kc) pendingKC = { ...kc, final: true }; audio.play('done'); } }
    else if (run.count >= c.n && !c.boss) { run.done = true; run.final = kc; if (kc) { pendingKC = { ...kc, final: true }; } audio.play('done'); }
    renderGoal();
  }

  function expose(w) {
    w.sus = 0; w.cool = 2.6;
    const lost = Math.min(score, 150);
    score -= lost;
    killTimes = []; chain = { tags: new Map(), t: -9, mult: 1 };
    audio.play('exposed');
    if (settings.motion) { const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    if (boss && run) run.strikes = (run.strikes || 0) + 1;
    popup(boss && run ? `Exposed, ${run.strikes} of 3` : 'Exposed', lost ? -lost : 0, false, true);
    if (run) {
      run.exposed++; run.score = Math.max(0, run.score - 150); if (run.c.score) run.count = run.score;
      if (run.c.strict && !run.done) fail('Exposed');
      else if (boss && run.strikes >= 3 && !run.done) fail('It saw you three times');
      renderGoal();
    } else feedRaw(`<b>${esc(profile.name)}</b><span class="w">was seen</span>`);
    renderScore();
  }
  function fail(why) { if (run.failed || run.done) return; run.failed = why; run.failAt = gt + 0.9; slow = 0.9; audio.play('fail'); }

  // ---- HUD -----------------------------------------------------------------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hud = {
    root: $('#hud'), score: $('#h-score'), time: $('#h-time'), spin: $('#spin'), seen: $('#seen'), goal: $('#h-goal'), marks: $('#h-marks'),
    scope: $('#scope'), cross: $('#crosshair'), chain: $('#chain'), chainN: $('#chain b'), chainB: $('#chain i'),
    feed: $('#killfeed'), pops: $('#popups'), hm: $('#hitmarker'), fps: $('#fps'), call: $('#callout'), boss: $('#bossbar'), glass: $('#glass'), range: $('#range'), ghost: $('#h-ghost'), speed: $('#speed'),
  };
  const cache = {};
  const setText = (k, el, v) => { if (cache[k] !== v) { cache[k] = v; el.textContent = v; } };
  const setClass = (k, el, c, on) => { const key = k + c; if (cache[key] !== on) { cache[key] = on; el.classList.toggle(c, on); } };
  const fmt = (n) => n.toLocaleString('en-US');

  function renderScore() {
    if (match) return;
    const show = !run || run.c.score || run.c.marks.some((m) => m.points);
    setText('score', hud.score, show ? fmt(run ? run.score : score) : '');
  }
  function renderGoal() {
    if (!run) { hud.goal.innerHTML = ''; hud.marks.innerHTML = ''; return; }
    const c = run.c;
    if (c.boss) hud.goal.innerHTML = '';
    else if (c.score) { const top = c.marks.reduce((m, x) => Math.max(m, x.points || 0), c.n); hud.goal.innerHTML = `<div class="bar"><i style="width:${Math.min(100, run.count / top * 100)}%"></i>${[c.n, ...c.marks.map((m) => m.points)].filter((v) => v && v < top).map((v) => `<b style="left:${v / top * 100}%"></b>`).join('')}</div>`; }
    else hud.goal.innerHTML = `<div class="pips">${Array.from({ length: c.n }, (_, i) => `<i class="${i < Math.min(c.n, run.count) ? 'on' : ''}"></i>`).join('')}</div>`;
    hud.marks.innerHTML = c.marks.map((m) => { const dead = m.dead && m.dead(run), ok = !m.pace && !dead && m.count ? m.ok(run) : false; const left = m.count && !ok ? ` ${m.count(run)}/${m.n}` : ''; return `<span class="${dead ? 'dead' : ok ? 'ok' : ''}">${STAR}${m.text}${m.n > 1 ? left : ''}</span>`; }).join('');
  }
  const STAR = '<svg viewBox="0 0 20 20"><path d="M10 1.6l2.6 5.5 6 .8-4.4 4.2 1.1 6L10 15.2 4.7 18.1l1.1-6L1.4 7.9l6-.8z"/></svg>';
  let sayT = 0;
  function renderWeaponHud() {
    const s = S();
    if (!s) return;
    const nm = $('#w-name'), box = nm.parentNode; if (nm.textContent !== s.def.name || swapT > 0) { nm.textContent = s.def.name; box.classList.add('say'); clearTimeout(sayT); sayT = setTimeout(() => box.classList.remove('say'), 1900); }
    const num = $('#w-n'); num.textContent = s.ammo; num.classList.toggle('low', s.ammo <= Math.max(1, s.def.mag * 0.25));
    const ammo = $('#w-ammo');
    if (s.reloadT > 0) { ammo.innerHTML = `<span class="rl" style="--t:${s.def.reload}s"><i></i></span>`; return; }
    let html = '';
    for (let i = 0; i < s.def.mag; i++) {
      if (i < s.ammo) html += '<i></i>';
      else if (s.def.thrown && i === s.ammo && s.chargeT > 0) html += `<i class="charging" style="--c:${Math.round((1 - s.chargeT / s.def.recharge) * 100)}%"></i>`;
      else html += '<i class="empty"></i>';
    }
    ammo.innerHTML = html;
  }
  function popup(label, pts = 0, big = false, bad = false) {
    const d = document.createElement('div');
    d.className = `pop ${big ? 'big' : ''} ${bad ? 'bad' : ''}`;
    d.innerHTML = `${pts ? `<span class="pts">${pts > 0 ? '+' : '−'}${fmt(Math.abs(pts))}</span>` : ''}${label ? `<span class="lb">${label}</span>` : ''}`;
    hud.pops.appendChild(d);
    while (hud.pops.children.length > 1) hud.pops.firstChild.remove();
    setTimeout(() => d.remove(), 1700);
  }
  function callout(text) { hud.call.innerHTML = medal(text) + esc(text); hud.call.classList.remove('on'); void hud.call.offsetWidth; hud.call.classList.add('on'); }
  const WPN = new Set(Object.values(WEAPONS).map((w) => w.name));
  function feedRaw(html, me = false) {
    const d = document.createElement('div');
    d.className = `kf ${me ? 'me' : ''}`;
    d.innerHTML = html;
    hud.feed.prepend(d);
    while (hud.feed.children.length > 4) hud.feed.lastChild.remove();
    setTimeout(() => d.classList.add('fade'), 3600);
    setTimeout(() => d.remove(), 4100);
  }
  function feed(me, weapon, tag, who) {
    if (run) return; // a contract is just you
    feedRaw(`<b>${esc(me ? profile.name : who)}</b>${WPN.has(weapon) ? gunMark(weapon) : `<span class="w">${weapon}</span>`}${tag ? `<span class="x">${tag}</span>` : ''}`, me);
  }
  function hitmarker(kill) {
    hud.hm.className = 'hitmarker';
    void hud.hm.offsetWidth;
    hud.hm.className = `hitmarker on ${kill ? 'kill' : ''}`;
  }
  // the glass: hold-over marks a quarter degree apart, true at any window size and any zoom
  let glassFor = '';
  function ticks() {
    const s = S && slots.length ? S() : null; const z = s && s.def.zoom ? s.def.zoom : 24, key = `${vw}x${vh}x${z}`;
    if (key === glassFor) return; glassFor = key;
    const deg = vh / 2 / Math.tan(z / 2 * D2R) * Math.tan(D2R), cx = vw / 2, cy = vh / 2, R = Math.min(vw, vh) * 0.46;
    let g = `<circle cx="${cx}" cy="${cy}" r="${R}"/><path d="M${cx - R} ${cy}H${cx - 14}M${cx + 14} ${cy}H${cx + R}M${cx} ${cy - R}V${cy - 14}M${cx} ${cy + 14}V${cy + R}"/><path class="thick" d="M${cx - R} ${cy}h${R * 0.5}M${cx + R} ${cy}h${-R * 0.5}M${cx} ${cy + R}v${-R * 0.42}"/>`;
    for (let i = 1; i <= 8; i++) { const y = cy + deg * 0.25 * i, w = i % 2 ? 5 : 11; if (y < cy + R * 0.58) g += `<path d="M${cx - w} ${y}H${cx + w}"/>`; for (const q of [-1, 1]) { const x = cx + q * deg * 0.25 * i; if (Math.abs(x - cx) < R * 0.5) g += `<path d="M${x} ${cy - w * 0.7}V${cy + w * 0.7}"/>`; } }
    hud.glass.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    hud.glass.innerHTML = `<defs><mask id="hole"><rect width="100%" height="100%" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="#000"/></mask><radialGradient id="edge" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${R}"><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></radialGradient></defs><rect width="100%" height="100%" fill="#06060c" mask="url(#hole)"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#edge)" stroke="none"/><g class="ret">${g}</g><circle class="dot" cx="${cx}" cy="${cy}" r="2.2"/>`;
    hud.range.style.left = `${cx + R * 0.36}px`; hud.range.style.top = `${cy + R * 0.3}px`;
  }

  // ---- input ---------------------------------------------------------------
  let freeLook = false, everLocked = false, wantLock = false;
  const lockUI = $('#lock');
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (locked) { everLocked = true; wantLock = false; lockUI.classList.remove('on'); }
    else if (mode === 'play' && !freeLook) pause();
    else if (mode === 'killcam') skipKC(); // with the mouse captured, the browser keeps the first Escape and only lets go
  });
  // Some embedded browsers refuse pointer lock: fall back to free-mouse look.
  function lock() {
    if (document.pointerLockElement === canvas) return;
    wantLock = true;
    const refused = () => { if (!wantLock) return; wantLock = false; if (everLocked) lockUI.classList.add('on'); else freeLook = true; };
    const plain = () => { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(refused); } catch { refused(); } };
    try {
      const r = canvas.requestPointerLock({ unadjustedMovement: true });
      if (r && r.catch) r.catch((err) => (err && err.name === 'NotSupportedError' ? plain() : refused()));
    } catch { plain(); }
  }
  const letGo = () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = false; qs = false; scopeHeld = 0; };
  function pause() {
    if (mode !== 'play') return;
    mode = 'paused'; letGo(); audio.roll(0); audio.setMode('pause');
    if (document.pointerLockElement) document.exitPointerLock();
    onPause && onPause();
  }
  function resume() {
    if (mode !== 'paused') return;
    mode = 'play'; tune.toggle(false); audio.setMode(match ? 'match' : 'game');
    if (!pad.active) lock();
    onResume && onResume();
  }
  lockUI.addEventListener('click', () => { lockUI.classList.remove('on'); lock(); });
  window.addEventListener('blur', () => pause());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function look(dx, dy) {
    if (dx || dy) woke = true;
    const zoomK = scoped ? S().def.zoom / settings.fov : 1, k = zoomK * (settings.invert ? -1 : 1);
    player.yaw += dx * zoomK;
    player.pitch = clamp(player.pitch + dy * k, -1.53, 1.53);
    if (!player.ground) player.airSpin += dx * zoomK;
  }
  document.addEventListener('mousemove', (e) => {
    if (mode !== 'play' || player.dead || !(document.pointerLockElement === canvas || freeLook)) return;
    // ignore the occasional giant spike some browsers send on lock
    if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
    const k = SENS * T.SENS;
    look(-e.movementX * k, -e.movementY * k);
    mouse.dx += e.movementX; mouse.dy += e.movementY;
  });
  document.addEventListener('mousedown', (e) => {
    if (mode === 'killcam') { skipKC(); return; }
    if (mode !== 'play') return;
    if (e.button === 0) { mouse.l = true; fire(); }
    if (e.button === 2) { mouse.r = true; rDownT = gt; rFired = false; }
  });
  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.l = false;
    if (e.button === 2) {
      mouse.r = false;
      // a quick tap of right click (or a two-finger tap) is a full quickscope
      if (mode === 'play' && gt - rDownT < 0.22 && !rFired) quickscope();
    }
  });
  document.addEventListener('contextmenu', (e) => { if (mode !== 'off') e.preventDefault(); });
  // one swipe or one click of the wheel = one swap. A trackpad sends dozens of small events for one swipe, so a swipe counts again only after a rest or a turn the other way
  let wheelLast = 0, wheelSwap = -1e9, wheelUsed = 0;
  document.addEventListener('wheel', (e) => {
    if (mode !== 'play' || Math.abs(e.deltaY) < 2) return;
    const now = performance.now(), d = Math.sign(e.deltaY), click = e.deltaMode === 1 || Math.abs(e.deltaY) >= 100;
    if (now - wheelLast > 90 || d !== wheelUsed || (click && now - wheelSwap >= SWAP_TIME * 1000)) wheelUsed = 0;
    wheelLast = now;
    if (wheelUsed || now - wheelSwap < SWAP_TIME * 1000) return;
    wheelUsed = d; wheelSwap = now;
    switchTo((cur + (d > 0 ? 1 : slots.length - 1)) % slots.length);
  }, { passive: true });

  const tune = createTunePanel();
  const act = {
    jump: () => { player.jumpBuf = JUMP_BUFFER; jump(); },
    jumpUp: () => { if (player.cuttable && player.vel.y > 0) { player.vel.y *= T.CUT; player.cuttable = false; } }, // short hop
    slide: () => slide(), board: () => (match ? slide() : onShift()), next: () => switchTo((cur + 1) % slots.length), quick: () => quickscope(), reload: () => startReload(), flourish: () => flourish(),
  };
  const hintKey = (code) => ({ KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1 }[code]);
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input[type=text]')) return;
    const k = e.code;
    // the press that skips a replay is spent: the menu behind it must not read it as well
    if (mode === 'killcam') { const quick = kc && kc.clip.quick, legs = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Tab'].includes(k); if (quick && legs) keys[k] = true; if (k === 'Tab') e.preventDefault(); if ((quick ? !legs : ['Space', 'Enter', 'Escape', 'KeyE'].includes(k)) && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); skipKC(); } return; }
    if (mode === 'nuke') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && nuke && ['Space', 'Enter', 'Escape'].includes(k)) nuke.skip(); return; }
    if (mode !== 'play') return;
    if (k === 'Escape' || k === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); pause(); return; }
    if (k === 'Backquote' && !DEV.on) { e.preventDefault(); pause(); tune.toggle(true); return; }
    if (e.repeat || keys[k]) return;
    pad.active = false;
    keys[k] = true; woke = true; if (DEV.fly && ['Space', 'KeyC', 'ControlLeft', 'ShiftLeft', 'ShiftRight'].includes(k)) { e.preventDefault(); return; }
    if (k === 'Tab') { e.preventDefault(); if (match) match.board(true); }
    if (k === 'Space') { e.preventDefault(); act.jump(); }
    if (k === 'KeyC' || k === 'ControlLeft') { e.preventDefault(); slide(); }
    if (k === 'ShiftLeft' || k === 'ShiftRight') onShift();
    if (k === 'Digit1') switchTo(0);
    if (k === 'Digit2') switchTo(1);
    if (k === 'Digit3') switchTo(2);
    { const i = ['Digit4', 'Digit5', 'Digit6', 'Digit7'].indexOf(k); if (i >= 0 && streaks) streaks.call(i); }
    if (k === 'KeyQ') switchTo(last);
    if (k === 'KeyF') flourish();
    if (k === 'KeyE') quickscope();
    if (k === 'KeyR') startReload();
    void hintKey;
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'Tab' && match) match.board(false);
    if (e.code === 'Space' && mode === 'play') act.jumpUp();
  });
  function padInput(dt) {
    if (mode === 'killcam') { if (pad.hit.a || pad.hit.b || pad.hit.x || pad.hit.y || pad.hit.rt || pad.hit.start) skipKC(); return; }
    if (mode !== 'play') return;
    if (pad.hit.start) { pause(); return; }
    if (match && pad.active) match.board(!!pad.held.back);
    if (pad.active) woke = true;
    if (pad.lx || pad.ly) { const sp = 3.4 * T.SENS; const c = (v) => Math.sign(v) * v * v; look(-c(pad.lx) * sp * dt, -c(pad.ly) * sp * 0.72 * dt); mouse.dx += pad.lx * 9; mouse.dy += pad.ly * 9; }
    // the stick stands in for W and S where the moves ask for them
    if (pad.active) { keys.KeyW = pad.my > 0.45; keys.KeyS = pad.my < -0.6; keys.KeyA = keys.KeyD = false; }
    if (pad.hit.a) act.jump(); if (pad.up.a) act.jumpUp();
    if (pad.hit.b) act.slide(); if (pad.hit.x) act.board(); if (pad.hit.y) act.reload(); if (pad.hit.lb) act.next(); if (pad.hit.rb) act.quick(); if (pad.hit.up) { if (!(streaks && streaks.ready.nuke && streaks.call(3))) act.flourish(); }
    if (streaks) { if (pad.hit.left) streaks.call(0); if (pad.hit.down) streaks.call(1); if (pad.hit.right) streaks.call(2); }
    if (pad.hit.rt) { mouse.l = true; fire(); } if (pad.up.rt) mouse.l = false;
    if (pad.hit.lt) { mouse.r = true; rDownT = gt; rFired = true; } if (pad.up.lt) mouse.r = false;
  }

  // ---- movement --------------------------------------------------------------
  const fwdOf = (yaw) => new V3(-Math.sin(yaw), 0, -Math.cos(yaw));

  let step = 0;
  function jump() {
    const p = player;
    if (p.dead) { if (match) match.skipDeath(); return; } if (held()) return;
    if (ledge && !p.hang && !p.mantle) { const l = ledge; ledge = null; p.wallRun = null; p.jumpBuf = 0; p.vel.set(0, 0, 0); p.jumps = 1 + pw.jumps; p.dipV -= 2; p.mantle = { t: 0, d: 0.2 + l.rel * 0.09, from: p.pos.clone(), to: l.to }; audio.play('grab'); later(0.12, () => audio.play('scuff')); return; }
    if (p.mantle) return;
    if (p.hang) { hangJump(); return; }
    if (p.wallRun) { wallJump(p.wallRun.n, p.wallRun.dir); return; }
    if (p.grind) { offRail(true); return; }
    const onGround = p.ground || gt - p.lastGround < COYOTE;
    if (onGround && p.board.active) { ollie(); return; }
    if (onGround) {
      p.vel.y = T.JUMP * Math.sqrt(pw.leap);
      p.ground = false;
      p.lastGround = -1;
      p.cuttable = true;
      if (p.slideT > 0) { p.slideT = 0; p.fovKick = Math.max(p.fovKick, 5); }
      p.jumpBuf = 0;
      audio.play('jump');
      tutorial.hit('jump');
      return;
    }
    if (p.board.active) { kickout(); return; }
    if (gt - p.wallT < 0.16 && p.wallKicks > 0) {
      // facing the wall with W held = climb-kick straight up it; otherwise kick off
      if (keys.KeyW && fwdOf(p.yaw).dot(p.wallN) < -0.6) wallClimb();
      else wallJump(p.wallN, null);
      return;
    }
    if (p.jumps > 0) {
      p.jumps--;
      p.vel.y = T.DOUBLE * Math.sqrt(pw.leap);
      p.cuttable = true;
      // the second jump lets you redirect — snappy air control
      const wish = wishDir();
      if (wish.lengthSq() > 0) {
        const sp = Math.max(Math.hypot(p.vel.x, p.vel.z), T.WALK * 0.95);
        p.vel.x = wish.x * sp; p.vel.z = wish.z * sp;
      }
      p.fovKick = 4;
      p.jumpBuf = 0;
      audio.play('double');
      tutorial.hit('double');
    }
  }

  // kick off a wall. dir = run direction along the wall (from a wall-run) or null
  function wallJump(n, dir) {
    const p = player;
    p.wallKicks--;
    const along = new V3(p.vel.x, 0, p.vel.z);
    along.addScaledVector(n, -along.dot(n));
    if (dir) along.copy(dir).multiplyScalar(Math.max(along.length(), T.WALK * 1.1));
    p.vel.x = along.x * 0.9 + n.x * T.WALL_OUT;
    p.vel.z = along.z * 0.9 + n.z * T.WALL_OUT;
    p.vel.y = T.WALL_UP;
    p.cuttable = true;
    p.wallT = -1;
    p.wallRun = null;
    p.wallRunCd = 0.25;
    p.jumps = 1 + pw.jumps; // chaining wall to wall is the point
    const right = new V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    p.rollKick = -Math.sign(right.dot(n) || 1) * 0.1;
    p.fovKick = 6;
    p.jumpBuf = 0;
    audio.play('double');
    puffDust(p.pos.clone().addScaledVector(n, -PR).add(new V3(0, 1, 0)));
    tutorial.hit('wall');
  }

  function wallClimb() {
    const p = player;
    p.wallKicks--;
    p.vel.y = T.WALL_UP * 1.05;
    p.vel.x = -p.wallN.x * 1.5; p.vel.z = -p.wallN.z * 1.5;
    p.cuttable = true;
    p.jumpBuf = 0;
    p.dipV += 2;
    p.fovKick = 3;
    audio.play('scuff');
    puffDust(p.pos.clone().addScaledVector(p.wallN, -PR).add(new V3(0, 0.3, 0)));
    tutorial.hit('wall');
  }

  // ---- board: Shift+W rolls (forever), Shift = ollie, Shift Shift = kickflip --
  function onShift() {
    const p = player;
    if (match) return; // snipers is on foot: held, the same key runs (sprint below)
    if (p.hang || p.mantle || p.dead) return;
    if (p.grind) { offRail(true); return; }
    if (!p.board.active) { mountBoard(); return; }
    if (p.ground) ollie();
    else if (!p.board.flipped && gt - p.board.ollieT < 0.5) kickflip();
  }

  function mountBoard() {
    const p = player; if (match) return;
    if (!p.ground || p.boardCd > 0) return;
    const sp = Math.hypot(p.vel.x, p.vel.z);
    if (!keys.KeyW && sp < 2) return;
    const b = p.board;
    b.active = true;
    b.speed = Math.max(sp, T.BOARD_SPEED * 0.8);
    b.heading = sp > 2 ? Math.atan2(-p.vel.x, -p.vel.z) : p.yaw;
    b.flipped = false; b.flipT = 0; b.pop = 0;
    p.slideT = 0;
    p.fovKick = 5;
    audio.play('catch');
    tutorial.hit('board');
  }

  function dismount() {
    const p = player;
    p.board.active = false;
    p.boardCd = 0.35;
    audio.play('board');
  }

  function ollie() {
    const p = player;
    const b = p.board;
    p.vel.y = T.OLLIE + Math.max(0, p.climb) * 0.8;
    if (p.slope > 1.2) p.vertAir = true;
    p.ground = false;
    p.lastGround = -1;
    p.cuttable = false;
    p.jumpBuf = 0;
    b.ollieT = gt; b.flipped = false; b.pop = 1;
    p.dipV += 3;
    audio.play('pop');
    tutorial.hit('ollie');
  }

  // rails: come down on one with the board and it takes you to the end
  function tryRail() {
    const p = player; if (!p.board.active || p.grindCd > 0 || p.vel.y > 1.5) return;
    for (const r of world.rails) {
      const [s, side, up] = nearRail(r, p.pos.x, p.pos.y, p.pos.z); if (side > 0.6 || up < -0.4 || up > 0.4 || s < 0.1 || s > r.len - 0.1) continue;
      const sp = Math.hypot(p.vel.x, p.vel.z), al = p.vel.x * r.dir.x + p.vel.z * r.dir.z; if (Math.abs(al) < 2) continue;
      p.grind = { r, s, dir: Math.sign(al), v: Math.max(7.5, sp) }; p.airSpin = 0; p.didFlip = false; AIR.clear(p); p.jumps = 1 + pw.jumps; audio.play('grindin'); fx.sparks(p.pos.clone(), new V3(0, 1, 0), _hot, 10); popup('Grind'); return;
    }
  }
  function offRail(pop) {
    const p = player, g = p.grind; p.grind = null; p.grindCd = 0.3; audio.grind(0);
    p.vel.set(g.r.dir.x * g.dir * g.v, pop ? T.OLLIE * 0.92 : Math.max(0.5, g.r.dir.y * g.dir * g.v), g.r.dir.z * g.dir * g.v); p.board.heading = Math.atan2(-p.vel.x, -p.vel.z); p.board.speed = g.v; p.ground = false; p.lastGround = -1; p.board.ollieT = gt; p.board.flipped = false;
    if (pop) { p.board.pop = 1; p.dipV += 3; p.jumpBuf = 0; audio.play('pop'); }
  }

  function kickflip() {
    const p = player;
    const b = p.board;
    b.flipped = true;
    b.flipT = FLIP_TIME;
    p.didFlip = true;
    p.vel.y = Math.max(p.vel.y, T.FLIP_POP);
    const f = fwdOf(b.heading);
    p.vel.x += f.x * 2.5; p.vel.z += f.z * 2.5;
    p.fovKick = 12;
    audio.play('flip');
    tutorial.hit('kickflip');
  }

  function kickedBoard() {
    const p = player, b = buildBoardVM(`#${palette.color(0, 0.72, 0.6).getHexString()}`, profile.wrap || 'plain'), f = fwdOf(p.yaw);
    b.position.set(p.pos.x, p.pos.y + 0.15, p.pos.z); b.rotation.y = p.yaw;
    fx.prop(b, new V3(-f.x * 5, 3.2, -f.z * 5), new V3(9, 3, 2), 1.4);
  }
  function kickout() {
    // KICKOUT: the board shoots out from under you and you launch
    const p = player;
    const fwd = fwdOf(p.yaw);
    p.vel.y = T.LAUNCH_UP;
    p.vel.x = fwd.x * T.LAUNCH_FWD; p.vel.z = fwd.z * T.LAUNCH_FWD;
    p.board.active = false; p.boardCd = BOARD_CD;
    p.ground = false; p.lastGround = -1;
    p.cuttable = false;
    p.jumpBuf = 0;
    p.fovKick = 14;
    kickedBoard();
    audio.play('launch');
    tutorial.hit('launch');
  }

  function slide() {
    const p = player;
    if (!p.ground && gt - p.lastGround > 0.1) { flip(); return; } if (!p.ground || p.board.active || p.slideCd > 0 || p.slideT > 0 || p.hang || p.mantle) return;
    const sp = Math.hypot(p.vel.x, p.vel.z);
    if (sp < 3) return;
    const dir = new V3(p.vel.x, 0, p.vel.z).normalize();
    const v = Math.max(sp, T.SLIDE);
    p.vel.x = dir.x * v; p.vel.z = dir.z * v;
    p.slideT = SLIDE_TIME;
    p.fovKick = Math.max(p.fovKick, 5);
    audio.play('scuff');
    tutorial.hit('slide');
  }

  // ---- ledges: grab, hang, climb or jump off ----------------------------------
  function tryGrab() {
    const p = player;
    const b = p.wallBox;
    if (!b || b.bound || p.board.active || p.hangCd > 0 || !keys.KeyW || gt - p.wallT > 0.06) return false;
    const top = b.max.y;
    const rel = top - p.pos.y;
    // hands reach ~2.6m above your feet; rising fast, wait until the lip is near your chest
    if (rel < 0.7 || rel > 2.6 || (p.vel.y > 3 && rel > 1.6)) return false;
    const test = p.pos.clone().addScaledVector(p.wallN, -0.7);
    test.y = top + 0.02;
    if (overlaps(test)) return false; // something sits on top (or it's the arena wall)
    p.hang = { top, n: p.wallN.clone(), t: 0 };
    p.wallRun = null;
    p.vel.set(0, 0, 0);
    p.pos.y = Math.max(top - 1.5, floorAt(boxes, ramps, p.pos.x, p.pos.y + 0.02, p.pos.z)); // a low ledge: the feet stay on the floor
    p.jumps = 1 + pw.jumps;
    p.wallKicks = 3;
    p.dipV -= 2;
    audio.play('grab');
    tutorial.hit('grab');
    return true;
  }

  function hangJump() {
    const p = player;
    const h = p.hang;
    const look = fwdOf(p.yaw);
    p.hang = null;
    p.hangCd = 0.35;
    if (look.dot(h.n) > 0.3) {
      // looking away from the ledge: kick off it
      p.vel.set(look.x * 7.5 + h.n.x * 3, T.JUMP, look.z * 7.5 + h.n.z * 3);
      p.rollKick = 0.06;
    } else {
      // pop straight up and over the lip
      p.vel.set(-h.n.x * 3, T.JUMP * 1.08, -h.n.z * 3);
    }
    p.cuttable = false;
    p.fovKick = 5;
    audio.play('jump');
  }

  // ---- something in front of you that hands can reach: say so, and make the press always work
  let ledge = null, ledgeN = 0;
  function findLedge() {
    const p = player; if (!match || p.dead || p.board.active || p.hang || p.mantle || held()) return null; const f = fwdOf(p.yaw); let best = null, bd = 1e9;
    for (const b of boxes) {
      if (b.bound || b.kind === 'ground') continue; const rel = b.max.y - p.pos.y; if (rel < 0.62 || rel > 2.7 || b.min.y > p.pos.y + 1.7) continue;
      const cx = clamp(p.pos.x, b.min.x, b.max.x), cz = clamp(p.pos.z, b.min.z, b.max.z), dx = cx - p.pos.x, dz = cz - p.pos.z, d = Math.hypot(dx, dz); if (d > 1.15 || d < 0.02 || (dx * f.x + dz * f.z) / d < 0.72) continue;
      const nx = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0, nz = nx ? 0 : Math.sign(dz), to = new V3(cx + nx * 0.42, b.max.y + 0.002, cz + nz * 0.42); if (b.max.x - b.min.x < 0.5 && nx) to.x = (b.min.x + b.max.x) / 2; if (b.max.z - b.min.z < 0.5 && nz) to.z = (b.min.z + b.max.z) / 2; const o = overlaps(to); if (o && o !== b) continue;
      const up = p.pos.clone(); up.y = b.max.y + 0.01; if (overlaps(up)) continue; if (d < bd) { bd = d; best = { to, rel, b }; }
    } return best;
  }

  function climb() {
    const p = player;
    const h = p.hang;
    p.hang = null;
    p.mantle = { t: 0, from: p.pos.clone(), to: new V3(p.pos.x - h.n.x * 0.75, h.top, p.pos.z - h.n.z * 0.75) };
    audio.play('scuff');
  }

  const dustCol = new THREE.Color('#d8d2dc');
  const puffDust = (pos, n = 7) => fx.puff(pos, dustCol, n);

  function wishDir() {
    if (held()) return new V3();
    const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) || pad.my;
    const r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) || pad.mx;
    const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
    const v = new V3(-s * f + c * r, 0, -c * f - s * r);
    if (v.lengthSq() > 1) v.normalize();
    return v;
  }

  function overlaps(pos) {
    const rt = gt - player.rampT < 0.12 && player.ramp && !player.ramp.hid ? player.ramp.max.y + 0.06 : -1;
    for (const b of boxes) {
      if (b.max.y <= rt && !b.bound && pos.y > b.max.y - 2.7 && pos.y < b.max.y - 0.01 && onRamp(player.ramp, pos.x, pos.z, 0.02)) continue;
      if (pos.x - PR < b.max.x && pos.x + PR > b.min.x && pos.y < b.max.y && pos.y + PH > b.min.y && pos.z - PR < b.max.z && pos.z + PR > b.min.z) return b;
    }
    return null;
  }

  function moveAxis(axis, delta, wasGround) {
    const p = player;
    p.pos[axis] += delta;
    const b = overlaps(p.pos);
    if (!b) {
      if (axis === 'y') return;
      for (const r of ramps) if (p.pos.y < r.max.y - 0.5 && onRamp(r, p.pos.x, p.pos.z) && surf.y > p.pos.y + 0.55 && p.pos.y + PH > (r.thin ? surf.y - r.thin : r.y0)) { p.pos[axis] -= delta; p.vel[axis] = 0; if (r === p.ramp) return; if (!wasGround) { p.wallN.set(0, 0, 0); p.wallN[axis] = delta > 0 ? -1 : 1; p.wallT = gt; p.wallBox = null; } return; }
      return;
    }
    if (axis === 'y') {
      if (delta < 0) { p.pos.y = b.max.y; p.ground = true; }
      else p.pos.y = b.min.y - PH;
      p.vel.y = 0;
      return;
    }
    // step up small ledges for smooth flow
    const rise = b.max.y - p.pos.y;
    if (wasGround && rise > 0 && rise <= 0.55) {
      const test = p.pos.clone(); test.y = b.max.y + 0.001;
      if (!overlaps(test)) { p.pos.y = test.y; return; }
    }
    const out = delta > 0 ? b.min[axis] - PR - 0.001 : b.max[axis] + PR + 0.001;
    if (Math.abs(out - p.pos[axis]) > Math.abs(delta) + 0.6) { // already deep in it: up if there is room, or stay, never out through the far side
      p.pos[axis] -= delta; p.vel[axis] = 0; const up = p.pos.clone(); up.y = b.max.y + 0.001; if (rise < 1.7 && !overlaps(up)) { p.pos.y = up.y; p.vel.y = Math.max(0, p.vel.y); } return;
    }
    p.pos[axis] = out;
    if (b.bend) { const o = axis === 'x' ? 'z' : 'x', lo = p.pos[o] + PR - b.min[o], hi = b.max[o] - p.pos[o] + PR, m = Math.min(lo, hi), way = lo < hi ? -1 : 1; if (m < 0.3 && (p.vel[o] * way > 0 || Math.abs(p.vel[axis]) > Math.abs(p.vel[o]) * 0.7)) { const was = p.pos[o]; p.pos[o] += way * Math.min(m + 0.002, Math.abs(delta) * 0.9); if (!overlaps(p.pos)) { const at = p.pos[axis]; p.pos[axis] = at + delta * 0.8; if (overlaps(p.pos)) p.pos[axis] = at; if (p.vel[o] * way < 0) p.vel[o] = 0; p.vel[axis] *= 0.96; return; } p.pos[o] = was; } } // the small boxes behind a round wall: slip along instead of catching on each one
    p.vel[axis] = 0;
    if (!wasGround) {
      p.wallN.set(0, 0, 0);
      p.wallN[axis] = delta > 0 ? -1 : 1;
      p.wallT = gt;
      p.wallBox = b;
    }
  }

  // ---- running, on foot in Snipers: hold Shift (or click the left stick) going forward. Aiming, firing and reloading drop you back to a walk
  let runHold = 0, runPad = false;
  function sprinting(wish) {
    const p = player; if (!match || p.dead) { runPad = false; return false; }
    if (pad.active) { if (pad.hit.ls) runPad = !runPad; if (pad.my < 0.3) runPad = false; } else runPad = false;
    if (scopeHeld > 0 || S().reloadT > 0 || (mouse.l && !S().def.sniper)) runHold = Math.max(runHold, 0.12);
    const f = fwdOf(p.yaw), ahead = wish.x * f.x + wish.z * f.z;
    return (keys.ShiftLeft || keys.ShiftRight || runPad) && ahead > 0.5 && runHold <= 0 && !p.hang && !p.mantle && !p.wallRun;
  }

  // dev mode: straight through everything, the way you look
  function fly(dt) {
    const p = player, f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) || pad.my, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) || pad.mx, u = (keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0), v = (keys.ShiftLeft || keys.ShiftRight ? 42 : 15) * dt, c = Math.cos(p.pitch);
    p.pos.x += (-Math.sin(p.yaw) * c * f + Math.cos(p.yaw) * s) * v; p.pos.z += (-Math.cos(p.yaw) * c * f - Math.sin(p.yaw) * s) * v; p.pos.y += (Math.sin(p.pitch) * f + u) * v;
    p.vel.set(0, 0, 0); p.ground = false; p.wallRun = p.hang = p.mantle = p.grind = null; p.sprint = false; if (p.board) p.board.active = false; AIR.clear(p);
  }
  function updatePlayer(dt) {
    const p = player;
    const b = p.board;
    const wish = wishDir();
    const wasGround = p.ground;
    runHold = Math.max(0, runHold - dt);
    p.sprint = sprinting(wish);
    const top = (p.sprint ? Math.max(T.RUN, T.WALK) : T.WALK) * pw.speed;
    p.slideCd = Math.max(0, p.slideCd - dt);
    p.hangCd = Math.max(0, p.hangCd - dt);
    p.wallRunCd = Math.max(0, p.wallRunCd - dt);
    p.boardCd = Math.max(0, p.boardCd - dt);
    b.flipT = Math.max(0, b.flipT - dt);
    b.pop = damp(b.pop, 0, 6, dt);

    p.grindCd = Math.max(0, p.grindCd - dt);
    if (p.dead) { p.vel.set(0, 0, 0); p.crouch = damp(p.crouch, 0, 8, dt); audio.roll(0); return; }
    if (p.grind) {
      const g = p.grind; g.v = Math.max(5, g.v - 0.8 * dt - g.r.dir.y * g.dir * 9 * dt); g.s += g.v * g.dir * dt; p.didFlip = false;
      p.pos.copy(g.r.a).addScaledVector(g.r.dir, Math.max(0, Math.min(g.r.len, g.s))); p.vel.set(g.r.dir.x * g.dir * g.v, 0, g.r.dir.z * g.dir * g.v); p.ground = false; p.lastGround = gt; p.rollKick = Math.sin(gt * 9) * 0.012;
      if (Math.random() < dt * 40) fx.sparks(p.pos.clone(), new V3(-g.r.dir.x * g.dir, 0.7, -g.r.dir.z * g.dir), _hot, 2); audio.grind(1);
      if (g.s <= 0 || g.s >= g.r.len) offRail(false); else if (overlaps(p.pos)) offRail(true);
    } else if (p.mantle) {
      // climb onto the ledge: up first, then over
      const m = p.mantle;
      m.t += dt / (m.d || 0.24);
      const u = Math.min(1, m.t);
      const up = Math.min(1, u * 1.6), over = Math.max(0, (u - 0.45) / 0.55);
      p.pos.set(m.from.x + (m.to.x - m.from.x) * over, m.from.y + (m.to.y - m.from.y) * (1 - Math.pow(1 - up, 3)), m.from.z + (m.to.z - m.from.z) * over);
      p.vel.set(0, 0, 0);
      if (u >= 1) { p.mantle = null; p.ground = true; p.lastGround = gt; }
    } else if (p.hang) {
      p.hang.t += dt;
      p.vel.set(0, 0, 0);
      if (keys.KeyS) { p.hang = null; p.hangCd = 0.4; }
      else if (keys.KeyW && p.hang.t > 0.16) climb();
    } else {
      if (b.active && p.ground) {
        // ROLLING — never runs out. W pushes, S brakes off, look to carve.
        if (keys.KeyW) b.speed = damp(b.speed, T.BOARD_SPEED, 1.4, dt);
        else b.speed = Math.max(0, b.speed - 0.12 * dt);
        if (keys.KeyS) b.speed -= 14 * dt;
        const d = angDiff(b.heading, p.yaw);
        if (Math.abs(d) < 1.8) b.heading += d * (1 - Math.exp(-4.5 * dt)); // look back = ride on, no carve
        let f = fwdOf(b.heading), al = p.slope ? p.slope * (f.x * p.ux + f.z * p.uz) : 0, cs = 1 / Math.sqrt(1 + al * al);
        if (p.slope) { b.speed -= T.GRAV * 0.62 * al * cs * dt; if (b.speed < 0) { b.speed = -b.speed; b.heading += Math.PI; f = fwdOf(b.heading); al = -al; } b.speed = Math.min(17, b.speed); }
        p.vel.x = f.x * b.speed * cs; p.vel.z = f.z * b.speed * cs; p.climb = b.speed * cs * al;
        b.seam += b.speed * dt;
        if (b.seam > 1.75) { b.seam = 0; audio.play('seam', { v: Math.min(1, b.speed / T.BOARD_SPEED) }); }
      } else if (p.ground && p.slideT > 0) {
        p.slideT -= dt;
        const sp = Math.hypot(p.vel.x, p.vel.z);
        const dir = new V3(p.vel.x, 0, p.vel.z).normalize(), nsp = Math.max(0, sp - T.SLIDE_GRIP * sp * dt - (p.slope ? p.slope * (dir.x * p.ux + dir.z * p.uz) * 16 * dt : 0));
        if (wish.lengthSq() > 0) dir.lerp(wish, 2.5 * dt).normalize();
        p.vel.x = dir.x * nsp; p.vel.z = dir.z * nsp;
        if (p.slideT <= 0 || nsp < T.WALK * 0.7) { p.slideT = 0; p.slideCd = SLIDE_CD; }
      } else if (p.ground) {
        const sp = Math.hypot(p.vel.x, p.vel.z);
        const k = sp > top + 0.5 ? T.GRIP * 0.32 : p.sprint ? T.GRIP * 0.5 : T.GRIP; // carry momentum briefly, then snap
        if (p.slope > 1.4) { const up = wish.x * p.ux + wish.z * p.uz; if (up > -0.2) { wish.x -= p.ux * (up + 0.7); wish.z -= p.uz * (up + 0.7); } }
        p.vel.x = damp(p.vel.x, wish.x * top, k, dt);
        p.vel.z = damp(p.vel.z, wish.z * top, k, dt);
      } else if (p.wallRun) {
        // WALL-RUN: glued to the wall, gravity mostly off
        const wr = p.wallRun;
        wr.t += dt;
        const sp = Math.max(Math.abs(new V3(p.vel.x, 0, p.vel.z).dot(wr.dir)), T.WALK * 1.15);
        p.vel.x = wr.dir.x * sp - wr.n.x * 2;
        p.vel.z = wr.dir.z * sp - wr.n.z * 2;
        p.vel.y = damp(p.vel.y, -0.6 - wr.t * 1.2, 4, dt);
        b.seam += sp * dt;
        if (b.seam > 1.3) { b.seam = 0; audio.play('scuff'); }
      } else {
        const before = Math.hypot(p.vel.x, p.vel.z);
        const air = b.active ? T.AIR * 0.3 : T.AIR;
        p.vel.x += wish.x * air * dt;
        p.vel.z += wish.z * air * dt;
        const after = Math.hypot(p.vel.x, p.vel.z);
        const cap = Math.max(before, AIR_MAX);
        if (after > cap) { p.vel.x *= cap / after; p.vel.z *= cap / after; }
      }
      if (!p.wallRun) {
        // heavier fall, floaty apex: arcs that feel snappy but leave time to spin
        const gMul = p.vel.y < -1.5 ? T.FALL : Math.abs(p.vel.y) <= 1.5 ? T.HANG : 1;
        p.vel.y -= T.GRAV * gMul * dt;
      }
      if (p.vel.y <= 0) p.cuttable = false;

      const fallV = p.vel.y, y0 = p.pos.y, onR = wasGround ? p.ramp : null, climb = wasGround ? p.climb : 0;
      p.ground = false;
      if (!wasGround || p.vel.y > 0) p.climb = 0;
      moveAxis('x', p.vel.x * dt, wasGround);
      moveAxis('z', p.vel.z * dt, wasGround);
      const sp2 = Math.hypot(p.vel.x, p.vel.z), r = p.vel.y <= 0.01 || !wasGround ? rampUnder(ramps, p.pos.x, p.pos.y, p.pos.z, 0.56 + sp2 * dt * 2) : null, ry = r ? surf.y : 0, rs = r ? surf.s : 0, rux = surf.ux, ruz = surf.uz, rn = r ? [surf.nx, surf.ny, surf.nz] : null;
      const ahead = r ? rs * (p.vel.x * rux + p.vel.z * ruz) : 0;
      if (b.active && onR && climb > 1.6 && ahead < climb - 2) { // the ramp ended and you did not
        p.vel.y = climb; p.vertAir = p.slope > 1.2; p.ramp = null; p.slope = 0; p.climb = 0; p.pos.y = Math.max(p.pos.y, y0) + climb * dt; b.ollieT = gt; b.flipped = false; p.lastGround = gt; moveAxis('y', 0.001, false); audio.play('pop');
      } else {
        const stick = wasGround && p.vel.y <= 0 ? 0.3 + sp2 * dt * 2.2 : 0;
        moveAxis('y', p.vel.y * dt, wasGround);
        if (r && ry >= p.pos.y - stick && p.vel.y <= Math.max(0.01, ahead) && !(r.hid && p.ground && ry < p.pos.y - 0.02)) { // on a low block on sloping ground, stay on the block
          p.pos.y = ry; p.ground = true; p.ramp = r; p.rampT = gt; p.slope = rs; p.ux = rux; p.uz = ruz;
          if (!wasGround && b.active) { // what you fell with becomes what you roll with
            const vn = p.vel.x * rn[0] + fallV * rn[1] + p.vel.z * rn[2], tx = p.vel.x - rn[0] * vn, ty = fallV - rn[1] * vn, tz = p.vel.z - rn[2] * vn; b.speed = Math.min(16, Math.hypot(tx, ty, tz)); if (Math.hypot(tx, tz) > 0.4) b.heading = Math.atan2(-tx, -tz); p.onRampLand = true;
          }
          p.vel.y = 0; p.climb = b.active ? p.climb : 0;
        } else if (p.ground) { if (gt - p.rampT > 0.1) p.ramp = null; p.slope = 0; p.climb = 0; }
        else { p.slope = 0; if (p.vel.y > 0) for (const q of ramps) if (q.thin && onRamp(q, p.pos.x, p.pos.z) && p.pos.y + PH > surf.y - q.thin && p.pos.y < surf.y - q.thin) { const top = surf.y - q.thin - PH; p.pos.y = Math.max(floorAt(boxes, ramps, p.pos.x, p.pos.y + 0.02, p.pos.z), Math.min(p.pos.y, top)); p.vel.y = 0; } }
      }

      if (p.ground) {
        p.lastGround = gt;
        p.jumps = 1 + pw.jumps;
        p.wallKicks = 3;
        p.wallRun = null;
        if (b.active) {
          p.vertAir = false;
          if (p.onRampLand) { p.onRampLand = false; audio.play('catch'); }
          else if (!p.slope) b.speed = Math.hypot(p.vel.x, p.vel.z);
          else if (!p.vel.x && !p.vel.z) b.speed = 0;
          if (!wasGround && !p.slope) {
            b.heading = b.speed > 1 ? Math.atan2(-p.vel.x, -p.vel.z) : b.heading;
            b.speed = Math.max(b.speed, T.BOARD_SPEED * 0.7);
            audio.play('catch');
          }
          if (b.speed < 0.8 && !p.slope) dismount(); // braked or slammed into a wall
        }
        if (!wasGround) {
          p.dipV -= Math.min(6, Math.abs(fallV) * 0.25);
          p.landTilt = Math.min(0.06, Math.abs(fallV) * 0.004);
          if (fallV < -6 && !b.active) audio.play('land');
          if (fallV < -7) puffDust(p.pos.clone().setY(p.pos.y + 0.1), Math.min(12, -fallV | 0));
          p.lastSpin = p.airSpin; p.airSpin = 0;
          if (AIR.land(p) === 'flop') { p.dipV -= 3; p.landTilt = 0.12; p.vel.x *= 0.4; p.vel.z *= 0.4; audio.play('land'); popup('Flop'); }
          if (gt - p.slideBuf < 0.35) { p.slideBuf = -9; p.ground = true; slide(); }
          p.didFlip = false;
          if (p.jumpBuf > 0) jump(); // jump pressed just before landing fires now
        }
      } else {
        tryRail();
        // airborne: wall-run or ledge grab off whatever we just touched
        const touching = gt - p.wallT < 0.06;
        if (p.wallRun && (!touching || !keys.KeyW || p.wallRun.t > T.WALLRUN)) { p.wallRun = null; p.wallRunCd = 0.3; }
        if (!p.wallRun && touching && !b.active && !tryGrab() && keys.KeyW && p.wallRunCd <= 0 && p.vel.y < 6) {
          const n = p.wallN;
          const along = new V3(p.vel.x, 0, p.vel.z).addScaledVector(n, -new V3(p.vel.x, 0, p.vel.z).dot(n));
          if (along.length() < 0.5) {
            // ran straight into it: run along whichever way we're looking
            const look = fwdOf(p.yaw);
            along.copy(look).addScaledVector(n, -look.dot(n));
          }
          if (along.length() > 0.3) {
            p.wallRun = { n: n.clone(), dir: along.normalize(), t: 0 };
            p.vel.y = Math.max(p.vel.y, 2.2);
            audio.play('scuff');
            tutorial.hit('wall');
          }
        }
      }
    }
    if (p.ground && !b.active && p.slideT <= 0) { step += Math.hypot(p.vel.x, p.vel.z) * dt; if (step > 2.5) { step = 0; audio.play('step'); } }
    if (p.ground && p.slideT > 0 && Math.random() < dt * 30) puffDust(p.pos.clone().setY(p.pos.y + 0.08), 1);
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);
    if (p.pos.y < -0.02) { p.pos.y = 0; if (p.vel.y < 0) p.vel.y = 0; p.ground = true; } // nothing is under the ground
    for (const k of ['x', 'z']) if (Math.abs(p.pos[k]) > ARENA - 0.36) { p.pos[k] = Math.sign(p.pos[k]) * (ARENA - 0.38); if (p.vel[k] * p.pos[k] > 0) p.vel[k] = 0; } // the yard ends at its wall, however high you are
    if (p.pos.y < -10) p.pos.set(world.layout.start[0], 4, world.layout.start[1]);
    // landing dip spring
    p.dipV += (-p.dip * 120 - p.dipV * 14) * dt;
    p.dip += p.dipV * dt * 0.08;
    p.fovKick = damp(p.fovKick, 0, 4, dt);
    p.crouch = damp(p.crouch, p.slideT > 0 ? SLIDE_DROP : p.hang ? -0.1 : 0, 18, dt);
    p.rollKick = damp(p.rollKick, 0, 5, dt);
    p.landTilt = damp(p.landTilt, 0, 7, dt);
    if (!p.grind) audio.grind(0);
    audio.roll(b.active && p.ground ? b.speed / T.BOARD_SPEED : 0);

    checkTapes();
  }

  function updateWeapons(dt) {
    for (const s of slots) {
      s.cycleT = Math.max(0, s.cycleT - dt);
      if (s.reloadT > 0) { s.reloadT -= dt; if (s.reloadT <= 0) { s.reloadT = 0; s.ammo = s.def.mag; renderWeaponHud(); } }
      if (s.def.thrown && s.ammo < s.def.mag) {
        s.chargeT -= dt;
        if (s.chargeT <= 0) { s.ammo++; s.chargeT = s.ammo < s.def.mag ? s.def.recharge : 0; audio.play('ui'); renderWeaponHud(); }
        else if (s === S() && Math.random() < 0.15) renderWeaponHud();
      }
    }
    swapT = Math.max(0, swapT - dt);
    if (wantSwap && gt - swapAt >= SWAP_TIME) { const w = wantSwap; wantSwap = null; if (gt - w.t < 0.16) switchTo(w.i); }
    flourishT = Math.max(0, flourishT - dt); if (gt - wantPlay < 0.4 && flourishT <= 0 && !trick) flourish(); if (AIR.step(player, dt, wantShot)) { audio.play('catch'); popup(AIR.flipName(player.flips)); tutorial.hit('flip'); }
    if (out && (out.t += dt) >= out.d) out = null; inT += dt; if (trick) { if (mouse.r) endTrick(); else if ((trick.t += dt / trick.d) >= 1) { trick = null; moveN++; } } if (wantShot && swapT <= 0.05 && !player.bf) { wantShot = false; fire(); }
    const s = S();
    const canScope = s.def.sniper && swapT <= 0 && s.reloadT <= 0 && s.cycleT < 0.25;
    if ((mouse.r || qs) && canScope) scopeHeld += dt;
    else if (!(qs && s.def.sniper)) scopeHeld = 0;
    scoped = scopeHeld >= (slowGlass() ? 0.18 : 0.11) * adsK();
    if (qs && !s.def.sniper && swapT <= 0) qs = false;
    if (qs && !player.bf && scopeHeld >= QS_IN()) { qs = false; qsSnap(); fire(); }
    // raise: track the hold exactly so the glass lands as the shot is ready; lower: a softer settle
    const adsT = scopeHeld > 0 ? Math.min(1, scopeHeld / ADS_TIME()) : 0;
    adsV = adsT > adsV ? adsT : Math.max(adsT, adsV - dt / 0.16);
    const goingIn = scopeHeld > 0;
    if (goingIn && !adsWas) audio.play('ads');
    adsWas = goingIn;
    sideAim = damp(sideAim, s.id === 'needle' && mouse.r && swapT <= 0.05 && s.reloadT <= 0 ? 1 : 0, 16, dt);
    if (mouse.l && !s.def.sniper && !s.def.thrown && !s.def.semi) fire(); // darts are auto
  }

  // off a wall, a needle leans toward whoever is nearly in front of it: that is the trick shot
  function bend(pr) {
    pr.vel.multiplyScalar(1.06); const v = pr.vel.length(), d = pr.vel.clone().divideScalar(v); let best = null, ba = 24 * D2R;
    for (const w of hittable()) { if (w.kind === 'far' || (pr.done && pr.done.has(w))) continue; const q = w.pos.clone().sub(pr.pos), l = q.length(); if (l > 42 || l < 0.5) continue; q.divideScalar(l); const a = Math.acos(Math.min(1, q.dot(d))); if (a < ba && losClear(w.pos, pr.pos)) { ba = a; best = q; } }
    if (best) { d.lerp(best, 0.88).normalize(); pr.vel.copy(d).multiplyScalar(v); }
  }

  function updateProjectiles(dt) {
    for (const pr of projectiles) {
      const N = pr.id === 'needle' ? Math.max(3, Math.ceil(dt * pr.def.speed / 0.22)) : 3, h = dt / N;
      if (pr.stuck) { pr.life -= dt; continue; }
      for (let k = 0; k < N && !pr.dead; k++) {
        const prev = pr.pos.clone();
        pr.vel.y -= pr.def.gravity * h;
        pr.pos.addScaledVector(pr.vel, h);
        for (const w of hittable()) {
          if (w.pos.distanceTo(pr.pos) < w.r + 0.06 && !(pr.done && pr.done.has(w))) {
            const dir = pr.vel.clone().normalize();
            if ((w.kind === 'shutter' && w.open < 0.45 && dir.dot(new V3(-Math.sin(w.yaw), 0, -Math.cos(w.yaw))) < -0.25) || (w.blocks && w.blocks(dir))) { playMarks([{ t: 'clank', p: pr.pos.clone(), n: dir.clone().negate(), w }]); pr.vel.multiplyScalar(-0.3); pr.pos.copy(prev); (pr.done || (pr.done = new Set())).add(w); if (pr.id === 'hummingbird' || pr.id === 'needle') pr.dead = true; break; }
            (pr.done || (pr.done = new Set())).add(w);
            land(w, pr.shot, pr.shot.origin.distanceTo(pr.pos), dir);
            if (pr.id !== 'vinyl') pr.dead = true;
            break;
          }
        }
        if (pr.dead) break;
        let b = boxes.find((bx) => !bx.bound && inBox(pr.pos, bx)), lean = null;
        if (!b) { b = ramps.find((r) => pr.pos.y < r.max.y && onRamp(r, pr.pos.x, pr.pos.z) && pr.pos.y < surf.y && pr.pos.y > (r.thin ? surf.y - r.thin : r.y0)); if (b) lean = new V3(surf.nx, surf.ny, surf.nz); }
        if (b) {
          const n = new V3(); let ax = null; if (lean) n.copy(lean); else for (const a of ['x', 'y', 'z']) if (prev[a] <= b.min[a] || prev[a] >= b.max[a]) { ax = a; n[a] = prev[a] <= b.min[a] ? -1 : 1; break; }
          if (b.pass && pr.id !== 'vinyl' && !pr.punched) { pr.punched = b; pr.shot.through = true; fx.chips(prev, n, _wood, 6); audio.play('board_hit'); } else if (pr.punched === b) { /* still inside the board */ } else if (pr.bounces > 0 || (b.bank && (pr.banks = (pr.banks || 0) + 1) < 4)) {
            if (ax) pr.vel[ax] *= -0.92; else if (lean) pr.vel.addScaledVector(lean, -1.92 * pr.vel.dot(lean));
            pr.pos.copy(prev);
            if (!b.bank) pr.bounces--; else { pr.shot.bank = true; }
            if (!b.bank) pr.shot.ricochet = true;
            if (pr.id === 'needle') bend(pr);
            fx.sparks(prev, n, _hot, 6);
            audio.play(b.bank ? 'gong' : pr.id === 'needle' ? 'ping' : 'ricochet');
          } else if (pr.id === 'rose' || pr.id === 'needle') {
            pr.pos.copy(prev); pr.stuck = true; pr.life = 2.5; audio.play('stick'); miss(pr.shot);
          } else { pr.dead = true; fx.chips(prev, n, _stone, 4); miss(pr.shot); }
        }
      }
      pr.life -= dt;
      pr.mesh.position.copy(pr.pos); if (pr.stuck && pr.mesh.userData.tail) pr.mesh.userData.tail.visible = false;
      if (!pr.stuck) {
        if (pr.id === 'hummingbird' || pr.id === 'needle') pr.mesh.lookAt(pr.pos.clone().add(pr.vel));
        else if (pr.id === 'rose') { pr.mesh.lookAt(pr.pos.clone().sub(pr.vel)); pr.mesh.userData.inner.rotation.x -= dt * 28; }
        else if (pr.id === 'vinyl') { pr.mesh.userData.inner.rotation.y += dt * 30; pr.mesh.rotation.z = Math.sin(gt * 9) * 0.2; }
      }
    }
    projectiles = projectiles.filter((pr) => {
      if (!pr.dead && pr.life > 0) return true;
      if (!pr.dead && !pr.stuck) miss(pr.shot);
      projGroup.remove(pr.mesh);
      return false;
    });
  }

  // past forty metres: gravity, wind, and a second to watch it
  const bGeo = new THREE.CapsuleGeometry(0.05, 0.5, 4, 8).rotateX(Math.PI / 2);
  function updateFlights(dt) {
    for (const f of flights) {
      if (!f.mesh) { f.mesh = new THREE.Mesh(bGeo, new THREE.MeshBasicMaterial({ color: f.col.clone().lerp(new THREE.Color('#fff'), 0.5).multiplyScalar(3) })); projGroup.add(f.mesh); }
      const N = 4, h = dt / N;
      for (let i = 0; i < N && !f.dead; i++) {
        const a = f.p.clone();
        f.v.y -= BULLET_G * h; f.v.x += wind.x * WIND_K * h; f.v.z += wind.z * WIND_K * h;
        const st = f.v.clone().multiplyScalar(h), d = st.length(), dir = st.clone().divideScalar(d);
        for (const w of hittable()) {
          f.near = Math.min(f.near, w.kind === 'far' ? w.pos.distanceTo(a) : 1e9);
          const t = raySphere(a, dir, w.pos, w.r);
          if (t <= d) { f.p.copy(a).addScaledVector(dir, t); f.ev.path.push(f.p.clone()); if (w.owner) { if ((f.done ||= new Set()).has(w.owner)) continue; f.done.add(w.owner); } f.hits++; land(w, f.shot, w.pos.distanceTo(f.shot.origin), dir); if (!match || f.hits >= 6) { f.dead = true; break; } } // in Snipers it goes on, through six at most
        }
        if (f.dead) break;
        f.p.add(st);
        for (const b of boxes) if (!b.bound && inBox(f.p, b)) { f.dead = true; fx.chips(a, dir.clone().negate(), _stone, 5); break; }
        if (f.p.y < -1.2) f.dead = true;
      }
      if (!f.dead) f.ev.path.push(f.p.clone());
      f.life -= dt; if (f.life <= 0) f.dead = true;
      f.mesh.position.copy(f.p); f.mesh.lookAt(f.p.clone().add(f.v));
      if (Math.random() < dt * 50) fx.bit('spark', f.p, new V3(0, 0.4, 0), f.col, 0.5, 0.8);
      if (f.dead) {
        projGroup.remove(f.mesh); f.mesh.material.dispose();
        if (!f.hits) { miss(f.shot); if (f.near < 7) { const far = targets.filter((w) => w.alive && w.kind === 'far').sort((a, b) => a.pos.distanceTo(f.p) - b.pos.distanceTo(f.p))[0]; void far; popup(`Off by ${Math.max(0.1, f.near - 1.5).toFixed(1)} m`); } }
      }
    }
    flights = flights.filter((f) => !f.dead);
  }

  function updateWind(dt) {
    const b = wind.base; void dt;
    if (!b) { wind.x = wind.z = wind.s = 0; return; }
    const [s, gust, turn] = b, a = wind.a + gt * turn + Math.sin(gt * 0.23) * turn * 3, v = s * (1 + gust * (Math.sin(gt * 0.61) * 0.6 + Math.sin(gt * 1.7) * 0.4));
    wind.s = v; wind.x = Math.cos(a) * v; wind.z = Math.sin(a) * v;
  }

  // ---- what watches you --------------------------------------------------------
  const red = new THREE.Color('#ff3b5c');
  let maxSus = 0, woke = false; // nothing holds the first look around against you
  function look2(w, eye, dt, half, range, rate) {
    const v = eye.clone().sub(w.pos), dist = v.length();
    if (dist > range) return false;
    const yawTo = Math.atan2(-v.x, -v.z), hAng = Math.abs(angDiff(w.yaw, yawTo)), vAng = Math.abs(Math.atan2(v.y, Math.hypot(v.x, v.z)));
    if (hAng > half * D2R || vAng > 40 * D2R || !losClear(w.pos, eye)) return false;
    w.yaw += angDiff(w.yaw, yawTo) * (1 - Math.exp(-rate * dt));
    return true;
  }
  function updateTargets(dt) {
    if (match) { match.update(dt); hud.seen.style.opacity = (match.hurt * 0.72).toFixed(2); return; }
    const gn = Math.floor((gt + 3) / 3.6); if (gn !== gazeN) { gazeN = gn; gazeP.copy(player.pos); }
    const eye = new V3(player.pos.x, player.pos.y + EYE * 0.9 - player.crouch * 0.8, player.pos.z);
    maxSus = 0;
    const sharp = gt < 1.5 || (!woke && gt < 9) ? 0 : run && run.c.id === 'a1' ? 0.6 : run ? { a: 0.85, b: 1, c: 1.1, d: 0.85, e: 1, z: 0.9, n: 1 }[run.c.id[0]] : 0.7 + Math.min(0.5, profile.level * 0.02) + (gt / SESSION) * 0.25;
    for (const w of targets) {
      if (gt < w.from) continue;
      if (!w.alive) {
        if (w.respawn !== Infinity) { w.respawn -= dt; if (w.respawn <= 0) spawnTarget(w); }
        if (w.mate && w.mate.fuse > 0 && w.mate.alive) { /* waiting on the other half */ }
        continue;
      }
      w.t += dt;
      w.pop = Math.min(1, w.pop + dt * 3);
      w.prev.copy(w.pos);
      if (w.fuse > 0) { // the other Twin has gone; this one calls it back if you are slow
        w.fuse -= dt; if (w.fuse <= 0) { w.fuse = 0; w.mate.respawn = 0.01; popup('Too slow'); audio.play('fuse'); }
        else if (Math.floor((w.fuse + dt) * 5) !== Math.floor(w.fuse * 5)) audio.play('tick', { p: 1.6 - w.fuse * 0.3 });
      }
      if (w.kind === 'courier') { w.u += (w.spd * w.dir * dt) / 11.5; const o = w.pos.clone(); onPath(w); const d = w.pos.clone().sub(o); if (d.lengthSq() > 1e-6) w.yaw += angDiff(w.yaw, Math.atan2(-d.x, -d.z)) * (1 - Math.exp(-9 * dt)); syncTarget(w, w.pos, w.yaw, true, dt); continue; }
      if (w.kind === 'far') { w.pos.y = w.home.y + Math.sin(w.t * 1.2) * 0.35; w.yaw = w.homeYaw + Math.sin(w.t * 0.5) * 0.5; syncTarget(w, w.pos, w.yaw, true, dt); continue; }
      const tracking = w.sus > 0.05 && w.cool <= 0;
      if (w.hop) {
        const h = w.hop; h.t += dt / h.d; const u = Math.min(1, h.t), e = u * u * (3 - 2 * u); w.pos.lerpVectors(h.a, h.b, e); w.pos.y += Math.sin(u * Math.PI) * h.h; w.fly = damp(w.fly, u > 0.86 ? 0.2 : 1, 12, dt); if (u > 0.5) w.poleLen = w.nextLen;
        w.yaw += angDiff(w.yaw, Math.atan2(-(h.b.x - h.a.x), -(h.b.z - h.a.z))) * (1 - Math.exp(-9 * dt)); w.sus = Math.max(0, w.sus - dt); if (u >= 1) { w.hop = null; w.cool = Math.max(w.cool, 0.6); } if (w.kind === 'shutter') w.open = damp(w.open, 0, 6, dt); syncTarget(w, w.pos, w.yaw, true, dt); continue;
      }
      w.fly = damp(w.fly, 0, 9, dt); w.pos.y = w.home.y + Math.sin(w.t * 1.6 + w.i) * 0.03;
      if (!tracking && (w.nextHop -= dt) <= 0) hop(w);
      let seen = false;
      if (w.cool > 0) w.cool -= dt;
      else seen = look2(w, eye, dt, w.kind === 'shutter' ? 30 : 21, w.kind === 'shutter' ? 26 : 18, 6);
      if (seen) {
        // in the air, or low in a slide, you are harder to read
        const rate = (player.ground ? (player.slideT > 0 ? 0.6 : 1.05) : 0.5) * sharp * (w.kind === 'shutter' ? 0.8 : 1);
        if (w.sus === 0 && rate > 0) audio.play('watch');
        const was = w.sus; w.sus = Math.min(1, w.sus + dt * rate);
        if (was < 0.3 && w.sus >= 0.3) for (const o of targets) if (o !== w && o.alive && !o.hop && o.pos.distanceTo(w.pos) < 9) { o.gazeY = Math.atan2(-(player.pos.x - o.pos.x), -(player.pos.z - o.pos.z)); o.gazeT = gt + 1.1; }
        if (w.sus >= 1) expose(w);
      } else {
        w.sus = Math.max(0, w.sus - dt * 0.7);
        w.yaw += angDiff(w.yaw, gaze(w)) * (1 - Math.exp(-3.2 * dt));
      }
      if (w.kind === 'shutter') w.open = damp(w.open, w.sus > 0.12 ? 1 : 0, w.sus > 0.12 ? 9 : 4, dt);
      maxSus = Math.max(maxSus, w.sus);
      syncTarget(w, w.pos, w.yaw, true, dt);
    }
    if (boss) maxSus = Math.max(maxSus, boss.update(dt, eye));
    hud.seen.style.opacity = (maxSus * 0.9).toFixed(2); // red edges = something is reading you
    setClass('seenhot', hud.seen, 'hot', maxSus > 0.6);
    updateLinks();
  }

  function syncTarget(w, pos, yaw, visible, dt = 0) {
    const m = w.mesh;
    if (w.kind === 'bot') { poseBot(w, pos, yaw, visible, dt); return; }
    m.visible = visible;
    if (!visible) return;
    const mv = mode === 'killcam' && dt > 0 ? pos.distanceTo(m.position) / dt : 0; if (mode === 'killcam') w.fly = damp(w.fly || 0, mv > 1.2 && mv < 60 ? 1 : 0, 10, dt);
    m.position.copy(pos);
    m.rotation.y = yaw;
    m.scale.setScalar(w.pop !== undefined && w.pop < 1 ? 0.2 + 0.8 * (1 - Math.pow(1 - w.pop, 3)) * (1 + Math.sin(w.pop * Math.PI) * 0.18) : 1);
    const u = m.userData;
    if (u.bird) poseBird(u, w.t, w.kind === 'courier' ? 0.8 + Math.sin(w.t * 0.9) * 0.2 : w.kind === 'far' ? 0 : w.fly || 0, w.poleLen || 1.4, w.sus);
    for (const r of u.spin) r.rotation[r.userData.axis || 'y'] += dt * (r.userData.axis ? 1.6 : 26);
    if (w.kind === 'courier') { m.rotation.z = Math.sin(w.t * 1.7) * 0.18; if (u.jet) u.jet.scale.set(1, 0.7 + Math.random() * 0.6, 1); return; }
    if (w.kind === 'far') { if (u.halo) { u.halo.rotation.z += dt; u.halo.lookAt(camera.position); u.halo.scale.setScalar(1 + Math.sin(w.t * 2.4) * 0.12); } return; }
    const c = w.col.clone().lerp(red, w.sus);
    if (u.coneMat) { u.coneMat.uniforms.c.value.copy(c); u.coneMat.uniforms.t.value = w.t; const near = clamp(1.35 - pos.distanceTo(camera.position) / 34, 0.25, 1); u.coneMat.uniforms.a.value = (w.cool > 0 ? 0.05 : 0.2 + w.sus * 0.55) * near * (w.kind === 'shutter' ? 0.25 + w.open * 0.75 : 1); }
    if (u.irisM) u.irisM.color.copy(c).multiplyScalar(1.5 + w.sus * 1.6);
    if (u.iris) { const k = 1 - w.sus * 0.35; u.iris.scale.set(k, k, 1); u.pupil.scale.setScalar(1 + w.sus * 1.2); }
    if (u.hood) u.hood.rotation.x = Math.PI / 2 - (1 - w.sus) * 0.16;
    if (u.doors) u.doors.forEach((d, k) => { d.position.x = (k ? 1 : -1) * (0.25 + w.open * 0.46); d.rotation.y = (k ? -1 : 1) * w.open * 0.7; });
    if (u.tip) u.tip.visible = Math.sin(w.t * 3) > 0;
    const nod = 1 - (w.fly || 0); m.rotation.x = -(w.fly || 0) * 0.12; m.rotation.z = Math.sin(w.t * 0.5 + w.i * 2) * 0.02 * nod;
  }

  // a thread of light between Twins, and a glow through the boards when the job is to shoot through them
  const linkGeo = new THREE.CylinderGeometry(0.02, 0.02, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), links = [];
  const xray = []; const xM = new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
  function updateLinks() {
    let n = 0;
    for (const w of targets) if (w.kind === 'twin' && w.mate && w.i < w.mate.i && (w.alive || w.mate.alive)) {
      const L = links[n] || (links[n] = scene.add(new THREE.Mesh(linkGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))) && scene.children[scene.children.length - 1]);
      n++; const both = w.alive && w.mate.alive, live = w.alive ? w : w.mate, dead = w.alive ? w.mate : w;
      L.visible = both || live.fuse > 0; if (!L.visible) continue;
      L.position.copy(live.pos); L.lookAt(dead.pos); L.scale.set(both ? 1 : 2, both ? 1 : 2, live.pos.distanceTo(dead.pos) * (both ? 1 : live.fuse / 2));
      L.material.color.copy(w.col).multiplyScalar(both ? 0.9 : 2.4); L.material.opacity = both ? 0.55 : 0.9;
    }
    for (; n < links.length; n++) links[n].visible = false;
    let k = 0;
    if (screened) for (const w of targets) if (w.alive && w.pos.distanceTo(player.pos) < 30) { const s = xray[k] || (xray[k] = new THREE.Sprite(xM.clone()), scene.add(xray[k]), xray[k]); k++; s.visible = !losClear(w.pos, eyeOf(), 0.5); s.position.copy(w.pos); s.material.color.copy(w.col); s.material.opacity = 0.5 + Math.sin(gt * 4) * 0.12; s.scale.setScalar(1.9); }
    for (; k < xray.length; k++) xray[k].visible = false;
  }

  // when you aim at brass, a thread shows where the shot would go
  const thread = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(15), 3)), new THREE.LineBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); thread.frustumCulled = false; scene.add(thread);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ transparent: true })); scene.add(bead);
  function updateThread() {
    const d = S().def; let on = false;
    if (d.sniper && swapT <= 0 && s_ready()) {
      const dir = new V3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
      const r = castBullet(eyeOf(), dir, { banks: scoped || adsV > 0.5 ? d.banks || 0 : 0, dry: true });
      const at = r.marks.findIndex((m) => m.t === 'bank');
      if (at >= 0) {
        const i = r.path.findIndex((p) => p.distanceToSquared(r.marks[at].p) < 1e-4), pts = r.path.slice(i, i + 5), a = thread.geometry.attributes.position;
        for (let k = 0; k < 5; k++) { const q = pts[Math.min(k, pts.length - 1)]; a.setXYZ(k, q.x, q.y, q.z); } a.needsUpdate = true; on = true;
        const good = r.hits.length > 0; thread.material.color.copy(good ? palette.color(120, 0.9, 0.6) : world.pal[5]).multiplyScalar(good ? 3 : 1.2); thread.material.opacity = good ? 0.95 : 0.45; bead.material.color.copy(thread.material.color); bead.position.copy(pts[pts.length - 1]); bead.scale.setScalar(good ? 1.6 : 0.8);
      }
    }
    thread.visible = bead.visible = on;
  }
  const s_ready = () => S().reloadT <= 0;

  // ---- the rest of a session's board -----------------------------------------
  function updateBots(dt) {
    botAcc += dt;
    if (botAcc < 1) return;
    botAcc -= 1;
    for (const b of BOTS) if (Math.random() < 0.09 + b.lvl * 0.0024) botScores.set(b.name, (botScores.get(b.name) || 0) + 150 + Math.floor(Math.random() * 6) * 70);
    if (Math.random() < 0.1) {
      const b = BOTS[Math.floor(Math.random() * BOTS.length)], w = Object.values(WEAPONS)[Math.floor(Math.random() * 5)].name;
      feed(false, w, ['', '', 'No scope', '360°', 'Quickscope', 'Off the brass'][Math.floor(Math.random() * 6)], b.name);
    }
    const mine = [...botScores.values()].filter((v) => v > score).length + 1;
    setText('place', $('#h-place'), `${mine}${mine === 1 ? 'st' : mine === 2 ? 'nd' : mine === 3 ? 'rd' : 'th'}`);
  }
  // twice a session the couriers all come through at once
  function updateParade() {
    if (parade.next.length && gt > parade.next[0]) {
      parade.next.shift(); parade.until = gt + 14;
      toast('Migration', 'Flyers everywhere. Double points'); audio.play('parade');
      targets.forEach((w) => { if (w.extra) { w.respawn = Math.random() * 1.6; } });
    }
    if (parade.until > 0 && gt > parade.until) { parade.until = -1; targets.forEach((w) => { if (w.extra) { w.respawn = Infinity; if (w.alive) { w.alive = false; w.mesh.visible = false; fx.puff(w.pos, w.col, 5); } } }); }
  }

  // ---- recorder ----------------------------------------------------------------
  const TW = 6;
  function record() {
    const n = targets.length, wt = new Float32Array(n * TW);
    for (let i = 0; i < n; i++) { const w = targets[i], o = i * TW; wt[o] = w.pos.x; wt[o + 1] = w.pos.y; wt[o + 2] = w.pos.z; wt[o + 3] = w.yaw; wt[o + 4] = w.alive ? 1 : 0; wt[o + 5] = w.open; }
    const p = player;
    frames.push({
      t: gt, x: p.pos.x, y: p.pos.y + p.dip - p.crouch * 0.4, z: p.pos.z, yaw: p.yaw, pitch: p.pitch, vy: p.vel.y, sp: Math.hypot(p.vel.x, p.vel.z), cr: p.crouch,
      w: cur, sc: scoped ? 1 : 0, b: p.board.active ? 1 : 0, air: p.ground ? 0 : 1, sl: p.slideT > 0 ? 1 : 0, h: p.hang ? 1 : 0, wr: p.wallRun ? Math.sign(new V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw)).dot(p.wallRun.n)) || 1 : 0, fl: p.board.flipT > 0 ? 1 - p.board.flipT / FLIP_TIME : 0, bf: AIR.code(p), dead: p.dead ? 1 : 0, au: pw.hide,
      wt, boss: boss ? boss.snap() : null,
      pr: projectiles.map((q) => [q.pos.x, q.pos.y, q.pos.z, q.id === 'hummingbird' || q.id === 'needle' ? 0 : q.id === 'rose' ? 1 : 2]),
    });
    const cut = gt - 7;
    while (frames.length && frames[0].t < cut) frames.shift();
    while (shotEvents.length && shotEvents[0].t < cut) shotEvents.shift();
    while (killEvents.length && killEvents[0].t < cut) killEvents.shift();
  }

  // a small still for the reel, read straight after a frame is drawn
  let wantPic = null, cardAt = 0;
  function still() { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const s = Math.max(320 / canvas.width, 180 / canvas.height), w = canvas.width * s, h = canvas.height * s; c.getContext('2d').drawImage(canvas, (320 - w) / 2, (180 - h) / 2, w, h); return c.toDataURL('image/jpeg', 0.72); }
  function makeClip(pk) {
    const from = Math.min(pk.shotT, pk.killT) - 2.5;
    if (match) return match.clip(pk, frames.filter((f) => f.t >= (pk.quick ? pk.killT - 1.75 : from)), shotEvents.filter((s) => s.t >= from && s.t <= pk.killT + 0.05), killEvents.filter((k) => k.t >= from));
    return (wantPic = {
      frames: frames.filter((f) => f.t >= from), shots: shotEvents.filter((s) => s.t >= from && s.t <= pk.killT + 0.05), kills: killEvents.filter((k) => k.t >= from),
      shotT: pk.shotT, killT: pk.killT, ki: pk.ki, thrown: pk.thrown, title: pk.title, sub: pk.sub, score: pk.score, mapId: map.id, kinds: targets.map((w) => w.kind), guns: slots.map((s) => s.id), wrap: profile.wrap || 'plain', boss: !!pk.boss,
    });
  }

  // ---- killcam -------------------------------------------------------------------
  let kc = null, mine = null;
  const director = createDirector({ camera, fx, scene, audio, settings, getWorld: () => world, avatar: () => avatar, targets: () => targets, boss: () => boss, sync: syncTarget, losHit: (a, b) => { const d = b.clone().sub(a), l = d.length(); d.divideScalar(l); let t = l; for (const bx of boxes) { if (bx.bound) continue; const f = rayFace(a, d, bx); if (f && f.t < t) t = f.t; } for (const r of ramps) { const f = rayRamp(a, d, r, t); if (f && f.t < t) t = f.t; } return t; } });
  function startKillcam(clip, after, replay = false) {
    if (!clip.frames.length) { after && after(); return; }
    kc = { after, replay, clip }; cardAt = 0;
    if (clip.col && !clip.quick) { mine = avatar; avatar = buildAvatar(clip.col, { gun: 'mural', toy: isBone(world) ? 'bone' : world.id === 'flat' }); if (world.id === 'flat') toyed(avatar, clip.col); scene.add(avatar); }
    if (clip.kinds) targets.forEach((w) => { if (w.kind === 'bot') { w.mesh.userData.glint.visible = false; } }); if (wantPic === clip) wantPic = null;
    mode = 'killcam';
    fx.clear(); targets.forEach((w) => { if (w.mesh.userData.clear) w.mesh.userData.clear(); }); // (no bones on the floor before the shot that made them)
    projGroup.visible = tapesG.visible = false; thread.visible = bead.visible = false; if (ghostAv) ghostAv.visible = false; links.forEach((l) => (l.visible = false)); xray.forEach((l) => (l.visible = false));
    const el = $('#killcam'); el.classList.add('active'); el.classList.toggle('quick', !!clip.quick);
    hud.root.classList.remove('active');
    $('#kc-who').textContent = clip.who || profile.name; el.querySelector('.kc-word').textContent = clip.word || 'KILLCAM';
    $('#kc-title').textContent = clip.title; $('#kc-sub').textContent = clip.sub;
    $('#kc-card').classList.remove('on');
    director.start(clip, { onCard: () => { $('#kc-card').classList.add('on'); audio.play('stinger'); } });
    audio.play(clip.quick ? 'watch' : 'killcam'); audio.setMode('killcam');
    tutorial.hit('five');
  }
  function skipKC() { if (kc && director.t > (kc.clip.quick ? 0.1 : 0.25)) endKillcam(); }
  function endKillcam() {
    $('#killcam').classList.remove('active');
    director.stop();
    if (mine) { scene.remove(avatar); avatar = mine; mine = null; avatar.visible = false; }
    projGroup.visible = tapesG.visible = true;
    post.u.scope.value = 0;
    const { after, replay } = kc;
    kc = null;
    audio.setMode(match ? 'match' : 'game');
    if (!replay && !run && !match) { // the yard saw it
      const n = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) later(0.4 + i * 0.65, () => { const b = BOTS[Math.floor(Math.random() * BOTS.length)]; feedRaw(`<b>${b.name}</b><span class="w">${BOT_CHAT[Math.floor(Math.random() * BOT_CHAT.length)]}</span>`); });
    }
    after && after();
  }

  // ---- viewmodel animation ---------------------------------------------------
  let moveN = 0, lift = 0, bobPhase = 0, swayX = 0, swayY = 0, rollV = 0, runV = 0;
  function updateViewmodel(dt, forced) {
    const p = player;
    const s = forced ? slots[forced.w] || slots[0] : S();
    const wi = slots.indexOf(s);
    vmModels.forEach((m, i) => (m.visible = i === wi)); if (spare) spare.visible = false; if (body) body.visible = false;
    const m = vmModels[wi];
    if (!m) return;
    const base = VM_POS[s.id];
    const beat = audio.beat();
    const sp = Math.hypot(p.vel.x, p.vel.z);
    if (p.ground) bobPhase += dt * Math.min(sp, 11) * 1.25;
    const bob = p.ground && p.slideT <= 0 ? Math.min(1, sp / T.WALK) : 0;
    swayX = damp(swayX, clamp(-mouse.dx * 0.0009, -0.05, 0.05), 10, dt);
    swayY = damp(swayY, clamp(mouse.dy * 0.0009, -0.05, 0.05), 10, dt);
    mouse.dx = 0; mouse.dy = 0;
    const strafe = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) || pad.mx;
    rollV = damp(rollV, -strafe * 0.09, 8, dt);
    recoil = damp(recoil, 0, 9, dt);

    const rg = m.userData.rig; vmRoot.position.set(0, 0, 0); vmRoot.rotation.set(0, 0, 0);
    runV = forced ? 0 : damp(runV, p.sprint && p.slideT <= 0 && sp > 4 ? 1 : 0, p.sprint ? 9 : 14, dt);
    const gone = !forced && out && out.i !== wi ? vmModels[out.i] : null, goneRig = gone && gone.userData.rig;
    lift = damp(lift, !forced && (p.hang || p.mantle) ? 1 : 0, 14, dt);
    const tug = forced ? [0, 0, 0] : AIR.tug(p); // the gun is heavy: it comes over a little after you do
    const feel = { run: runV, phase: bobPhase, stride: bob, sway: [swayX, swayY], roll: rollV + (p.slideT > 0 ? 0.2 : 0) + tug[2], recoil, dip: p.dip, lift, beat: Math.sin(beat * Math.PI * 2), air: (p.ground ? 0 : clamp(-p.vel.y * 0.01, -0.12, 0.12)) + tug[0], cut: !!forced };
    const tricky = !forced && trick, tm = tricky && !trick.own ? spare || vmModels.find((q) => q.userData.rig && q.userData.rig.id === 'needle') : null;
    if (tm) { tm.visible = true; tm.userData.rig.gun.visible = tm !== spare; drive(tm.userData.rig, { ...feel, run: 0, aim: 0, move: `solo${trick.k}`, n: moveN, t: trick.t }, dt); tm.userData.arms.forEach((a) => { a.hand.visible = a.side === 'L' || tm !== spare; }); arms(tm, dt); }
    if (goneRig && gone !== tm) { gone.visible = true; drive(goneRig, { ...feel, aim: 0, move: 'drop', n: 0, t: out.t / out.d }, dt); arms(gone, dt); }
    if (rg) {
      const up = !forced && inT < inD, mv = forced ? null : tricky && trick.own ? `trick${trick.k}` : up ? 'raise' : s.reloadT > 0 ? 'reload' : s.cycleT > 0 ? 'bolt' : flourishT > 0 ? (flourishN >= 0 ? `play${flourishN}` : 'spin') : null;
      const t = tricky && trick.own ? trick.t : mv === 'raise' ? Math.max(0, inT / inD) : mv === 'reload' ? 1 - s.reloadT / s.def.reload : mv === 'bolt' ? 1 - s.cycleT / s.def.cycle : 1 - flourishT / flourishD;
      const aim = forced ? (forced.sc ? 1 : 0) : s.def.sniper ? adsV : sideAim;
      drive(rg, { ...feel, cut: feel.cut || (up && inT < 0), aim, move: mv, n: mv === 'raise' ? 0 : moveN, t }, dt);
      if (up && inT < 0 && !tricky) m.visible = false; if (tricky && !trick.own && inT < 0) m.visible = false;
      if (rg.pins) { const k = s.reloadT > 0 && s.reloadT < s.def.reload * 0.45 ? s.def.mag : s.ammo; rg.pins.forEach((q, i) => (q.visible = i < k)); if (rg.pin) rg.pin.visible = s.ammo > 0 || s.reloadT > 0 && s.reloadT < s.def.reload * 0.3; rg.click = damp(rg.click || 0, (s.def.mag - s.ammo) * Math.PI / 3, 14, dt); }
      if (s.def.sniper && aim > 0.86) m.visible = false;
      if (fire1.step(dt, m.visible)) { rg.gun.updateMatrixWorld(true); flashM.position.set(...m.userData.muzzle).applyMatrix4(rg.gun.matrixWorld); }
      arms(m, dt); hush(); boardView(forced, dt); return;
    }
    let x = base[0] + Math.sin(bobPhase) * 0.014 * bob + swayX;
    let y = base[1] - Math.abs(Math.cos(bobPhase)) * 0.012 * bob + swayY + Math.sin(beat * Math.PI * 2) * 0.0025 + p.dip * 0.6;
    let z = base[2] + recoil * 0.11;
    let rx = recoil * 0.2 + (p.ground ? 0 : clamp(-p.vel.y * 0.01, -0.12, 0.12)) + swayY * 1.4;
    let ry = swayX * 1.8;
    let rz = rollV + Math.sin(beat * Math.PI) * 0.012 + (p.slideT > 0 ? 0.22 : 0);

    // running: the gun comes across the chest, muzzle up and to the left, and swings with each stride
    if (runV > 0.002) {
      const e = ease(Math.min(1, runV)), P = RUN_POSE[s.id] || RUN_POSE.any, g = p.ground ? 1 : 0.25, a = Math.sin(bobPhase), foot = Math.abs(Math.cos(bobPhase));
      x += e * (P[0] + a * 0.034 * g); y += e * (P[1] - foot * 0.04 * g); z += e * (P[2] + Math.cos(bobPhase) * 0.022 * g);
      rx += e * (P[3] - foot * 0.07 * g); ry += e * (P[4] + a * 0.1 * g); rz += e * (P[5] + a * 0.075 * g);
    }

    // the swap is a little dance: drop, then twirl up into hand
    if (swapT > 0 && !forced) {
      const t = 1 - swapT / swapAll, a0 = trick ? 0.8 : goneRig ? 0.3 : 0.4;
      if (t < a0) { y -= 0.35; rx -= 0.6; if (goneRig || trick) m.visible = false; }
      else { const u = (t - a0) / (1 - a0); const e = 1 - Math.pow(1 - u, 3); y -= (1 - e) * 0.35; rz += (1 - e) * Math.PI * 2; rx -= (1 - e) * 0.6; }
    }
    // flourish: toss, spin, catch
    if (flourishT > 0 && !forced) {
      const t = 1 - flourishT / flourishD;
      const e = Math.sin(t * Math.PI);
      y += e * 0.07;
      if (s.id === 'rose') rx -= t * Math.PI * 4;
      else if (s.id === 'vinyl') ry += t * Math.PI * 4;
      else { ry += (1 - Math.pow(1 - t, 3)) * Math.PI * 2; rz += e * 0.4; }
      x -= e * 0.08;
    }
    // bolt cycle
    if (s.def.sniper && s.cycleT > 0) {
      const t = 1 - s.cycleT / s.def.cycle;
      const e = Math.sin(clamp((t - 0.2) / 0.6, 0, 1) * Math.PI);
      rz += e * 0.35; y -= e * 0.03;
      const b = m.userData.bolt; if (b) { b.position.z = 0.02 + e * 0.1; b.rotation.z = Math.min(1, e * 2) * 0.9; }
    }
    if (s.reloadT > 0) { const e = Math.sin((1 - s.reloadT / s.def.reload) * Math.PI); rx -= e * 0.62; y -= e * 0.09; rz += e * 0.3; }
    if (!forced && (p.hang || p.mantle)) { y -= 0.22; rx -= 0.4; } // hands busy on a ledge
    if (s.def.thrown && s.ammo < 1) m.visible = false;
    const sc = forced ? forced.sc : scoped;
    const ads = forced ? (forced.sc ? 1 : 0) : (s.def.sniper ? adsV : 0);
    if (ads > 0) {
      // the rifle swings up to your eye in an arc: rolls in, lifts, pulls toward your face
      const e = ease(ads), arc = Math.sin(ads * Math.PI);
      x += (0 - x) * e;
      y += (-0.06 - y) * e + arc * 0.025;
      z += e * 0.16;
      rz += arc * 0.32 - rz * e;
      rx += arc * 0.06 - rx * e;
      ry -= ry * e;
    }
    if (sc || ads > 0.78) m.visible = false;
    vmRoot.position.set(x, y, z);
    vmRoot.rotation.set(rx, ry, rz);

    if (fire1.step(dt, m.visible && !!m.userData.muzzle)) { const q = m.userData.muzzle; vmRoot.updateMatrixWorld(); flashM.position.set(...q).applyMatrix4(vmRoot.matrixWorld); }

    vmRoot.updateMatrixWorld(true); arms(m, dt); hush(); boardView(forced, dt);
  }
  // arms whose gun is away are away too
  function hush() { for (const q of [...vmModels, spare]) if (q && !q.visible) for (const a of q.userData.arms) a.m.visible = false; }

  function boardView(forced, bodyDt = 1) {
    const p = player;
    const showBoard = forced ? forced.b : p.board.active;
    vmBoard.visible = !!showBoard && !(body && !forced && p.pitch < -0.55);
    if (body && !forced && p.pitch < -0.3 && !p.dead) { // look down and you are there: chest, legs, boots
      const q = body.userData, h = Math.hypot(p.vel.x, p.vel.z), c = Math.cos(p.yaw), sn = Math.sin(p.yaw), lx = p.vel.x * c - p.vel.z * sn, lz = p.vel.x * sn + p.vel.z * c, back = p.slideT > 0 ? 0.5 : 0.34; body.visible = true;
      q.pose({ speed: h, phase: bobPhase, dx: h > 0.3 ? lx / h : 0, dz: h > 0.3 ? lz / h : -1, air: !p.ground && !p.hang, vy: p.vel.y, slide: p.slideT > 0, board: p.board.active, hang: !!p.hang, crouch: false, pitch: 0, wall: 0, aim: 0, kick: 0, flip: p.board.flipT > 0 ? 1 - p.board.flipT / FLIP_TIME : 0 }, bodyDt); q.P.J.spine.rotation.x += 0.16; q.P.J.chest.rotation.x += 0.12;
      body.position.set(p.pos.x + sn * back, p.pos.y, p.pos.z + c * back); body.rotation.y = p.yaw;
    }
    if (showBoard) {
      const b = p.board;
      const flip = forced ? 0 : b.flipT > 0 ? 1 - b.flipT / FLIP_TIME : 0;
      const fe = Math.sin(flip * Math.PI);
      const rumble = p.ground ? Math.sin(performance.now() * 0.05) * 0.004 * Math.min(1, b.speed / T.BOARD_SPEED) : 0;
      // the kickflip rises up into your view and spins a full rotation along its length
      vmBoard.position.set(0.05, -0.92 + rumble - (p.ground ? 0 : 0.04) + fe * 0.55 + b.pop * 0.12, -0.8 + fe * 0.12);
      vmBoard.rotation.set(-0.25 - b.pop * 0.5 + fe * 0.35, 0.08, rollV * 0.6 + (1 - Math.pow(1 - flip, 2)) * Math.PI * 2 * (flip > 0 ? 1 : 0));
    }
  }

  let shake = 0;
  function updateCamera(dt) {
    if (match && player.dead) { match.deathCam(camera, dt); post.u.scope.value = 0; return; }
    const p = player, mo = settings.motion ? 1 : 0;
    camera.position.set(p.pos.x, p.pos.y + EYE + p.dip * (mo ? 1 : 0.3) - p.crouch, p.pos.z);
    const strafe = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) || pad.mx;
    const right = new V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    const wallLean = p.wallRun ? -Math.sign(right.dot(p.wallRun.n) || 1) * 0.13 : 0;
    const rv = mo * runV * (p.ground ? 1 : 0.2); // each stride: a small dip and a lean onto that foot
    camera.position.y -= Math.abs(Math.cos(bobPhase)) * 0.045 * rv;
    const flip = p.board.flipT > 0 ? 1 - p.board.flipT / FLIP_TIME : 0;
    const flipLook = Math.sin(flip * Math.PI) * 0.38; // glance down at the board as it flips
    const flipRoll = Math.sin(flip * Math.PI * 2) * 0.07;
    const lean = mo * (-strafe * 0.022 + (p.board.active ? -0.03 : 0) + (p.slideT > 0 ? 0.045 : 0) + p.rollKick + wallLean + flipRoll);
    const roll = camera.userData.roll = damp(camera.userData.roll || 0, lean + Math.sin(bobPhase) * 0.011 * rv, 10, dt);
    kick = damp(kick, 0, 11, dt); shake = damp(shake, 0, 7, dt);
    camera.rotation.set(p.pitch - mo * (p.landTilt + flipLook + p.board.pop * 0.05) + kick * 0.018 * mo + (Math.random() - 0.5) * shake * 0.02 * mo, p.yaw + (Math.random() - 0.5) * shake * 0.02 * mo, roll); if (p.bf || p.bfOut) AIR.turnView(camera, p, !!mo);
    const sp = Math.hypot(p.vel.x, p.vel.z), base = settings.fov;
    const hipFov = base + mo * (clamp((sp - T.WALK) * 0.9, 0, 10) + runV * 3 + p.fovKick);
    const a = S().def.sniper ? adsV : 0;
    // zoom rides the same curve as the gun, the last 40% of the raise does most of it
    const za = ease(Math.max(0, (a - 0.35) / 0.65));
    const hip = damp(camera.userData.hip ?? hipFov, hipFov, 14, dt);
    camera.userData.hip = hip;
    camera.fov = S().def.semi ? hip * (1 - (1 - S().def.zoom) * sideAim) : hip + ((S().def.zoom || base) - hip) * za;
    if (a > 0) {
      // slow figure-eight breathing in the glass; still when you crouch into a slide or hang
      camera.rotation.x += Math.sin(gt * 1.7) * 0.0012 * za;
      camera.rotation.y += Math.sin(gt * 0.85) * 0.0016 * za;
    }
    post.u.scope.value = clamp((a - 0.7) / 0.3, 0, 1);
    camera.updateProjectionMatrix();
    setClass('fast', hud.speed, 'on', mo && sp > 13 && !scoped);
  }

  const _aim = new V3();
  const askE = $('#climb'), emptyE = $('#empty'); let askWas = '', emptyWas = '';
  function updateHud() {
    const p = player;
    if (++ledgeN % 3 === 0) ledge = findLedge(); { const k = ledge ? (pad.active ? 'p' : 'k') : ''; if (k !== askWas) { askWas = k; if (k) askE.innerHTML = askClimb(k === 'p'); askE.classList.toggle('on', !!k); } }
    { const q = S(), k = q.def.thrown || q.reloadT > 0 || q.ammo > Math.max(1, q.def.mag * 0.2) ? '' : `${q.ammo ? 'l' : 'n'}${pad.active ? 'p' : ''}`; if (k !== emptyWas) { emptyWas = k; if (k) emptyE.innerHTML = `${pad.active ? '<kbd class="pd Y">Y</kbd>' : '<kbd>R</kbd>'} Reload`; emptyE.classList.toggle('on', !!k); emptyE.classList.toggle('no', k[0] === 'n'); } }
    const left = run ? run.c.time - run.t : timeLeft, t = Math.max(0, Math.ceil(left));
    setText('time', hud.time, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
    setClass('timehot', hud.time, 'hot', t <= 10);
    const spinDeg = Math.abs(p.airSpin) / D2R;
    setClass('spin', hud.spin, 'on', !p.ground && (spinDeg > 60 || p.flips.length > 0));
    setClass('spinhot', hud.spin, 'hot', spinDeg >= 165 || p.flips.length > 0);
    setText('spinv', hud.spin, `${p.flips.length ? AIR.flipName(p.flips) + (spinDeg > 60 ? ' ' : '') : ''}${p.flips.length && spinDeg <= 60 ? '' : `${Math.round(spinDeg / 5) * 5}°`}`);
    {
      const a = S().def.sniper ? adsV : 0;
      const o = clamp((a - 0.72) / 0.28, 0, 1);
      if (hud.scopeO !== o) {
        hud.scopeO = o; if (o > 0) ticks();
        hud.scope.style.opacity = o.toFixed(3);
        hud.scope.style.setProperty('--zs', (1.18 - 0.18 * ease(o)).toFixed(3));
      }
      if (o > 0.9) { // what the glass can tell you: how far, and what the air is doing
        _aim.set(0, 0, -1).applyEuler(camera.rotation); let best = null, ba = 5 * D2R;
        for (const w of targets) if (w.alive && w.pos.distanceTo(camera.position) > (S().def.flat || FLAT)) { const an = _aim.angleTo(w.pos.clone().sub(camera.position)); if (an < ba) { ba = an; best = w; } }
        const cross2 = wind.x * Math.cos(p.yaw) - wind.z * Math.sin(p.yaw), c2 = Math.abs(cross2);
        setText('range', hud.range, `${best ? `${Math.round(best.pos.distanceTo(camera.position))} m` : ''}${wind.base ? `${best ? '   ' : ''}${c2 < 0.6 ? 'calm' : cross2 > 0 ? `${'›'.repeat(Math.min(4, Math.ceil(c2 / 2.5)))} ${c2.toFixed(0)}` : `${'‹'.repeat(Math.min(4, Math.ceil(c2 / 2.5)))} ${c2.toFixed(0)}`}` : ''}`);
      }
    }
    setClass('cross', hud.cross, 'hidden', scoped || adsV > 0.3 || swapT > 0.1);
    const s = S();
    const gap = s.def.sniper ? 26 + Math.min(12, Math.hypot(p.vel.x, p.vel.z)) + (p.ground ? 0 : 8) : 17 + Math.min(8, Math.hypot(p.vel.x, p.vel.z)) + (p.ground ? 0 : 6);
    if (cache.gap !== (gap | 0)) { cache.gap = gap | 0; hud.cross.style.setProperty('--gap', `${gap | 0}px`); }
    // the chain: what repeating nothing is worth, and how long you have
    const cl = STREAK_WINDOW - (gt - chain.t), live = cl > 0 && chain.mult > 1;
    setClass('chain', hud.chain, 'on', live);
    if (live) { setText('chainv', hud.chainN, `×${chain.mult.toFixed(2).replace(/0$/, '').replace(/\.0$/, '')}`); hud.chainB.style.transform = `scaleX(${(cl / STREAK_WINDOW).toFixed(3)})`; }
    if (run && ghost && ghost.splits.length) { const n = Math.min(run.splits.length, ghost.splits.length); if (n > 0) { const d = run.splits[n - 1] - ghost.splits[n - 1]; setText('gh', hud.ghost, `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`); setClass('ghu', hud.ghost, 'up', d <= 0); } }
  }

  // ---- ghost of your best run ---------------------------------------------------
  function updateGhost(dt) {
    if (!run) return;
    const r = run.rec; while (r.length < run.t * 10) r.push([player.pos.x, player.pos.y, player.pos.z, player.yaw]);
    if (!ghostAv) return;
    if (!ghost) { ghostAv.visible = false; return; }
    const f = run.t * 10, i = Math.floor(f), a = ghost.path[i], b = ghost.path[i + 1];
    ghostAv.visible = !!b; if (!b) return;
    const k = f - i, sp = Math.hypot(b[0] - a[0], b[2] - a[2]) * 10, vy = (b[1] - a[1]) * 10;
    ghostAv.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); ghostAv.rotation.y = a[3] + angDiff(a[3], b[3]) * k;
    ghostAv.userData.ph = (ghostAv.userData.ph || 0) + sp * dt * 1.5;
    ghostAv.userData.pose({ speed: sp, phase: ghostAv.userData.ph, air: Math.abs(vy) > 1.5, vy, pitch: 0, board: false }, dt);
  }

  // ---- loop ----------------------------------------------------------------
  // hold 60 by trading resolution, then edge smoothing, then shadows
  let fpsAcc = 0, fpsN = 0, slowN = 0, fastN = 0, q = 0;
  function adapt(fps) {
    if (fps < 54) { slowN++; fastN = 0; } else if (fps > 58) { fastN++; slowN = 0; } else slowN = fastN = 0;
    if (slowN >= 3) {
      slowN = 0;
      if (pr > 0.8) { pr = Math.max(0.75, pr - 0.25); resize(); }
      else if (q === 0) { q = 1; post.msaa(0); }
      else if (q === 1) { q = 2; world.sun.castShadow = false; }
    }
    if (fastN >= 16 && q === 0 && pr < maxPr()) { fastN = 0; pr = Math.min(maxPr(), pr + 0.25); resize(); }
  }
  let attractT = 0, dry = false;
  function frame(dt) {
    if (mode === 'off' || !world) return;
    if (mode !== 'ext') padInput(dt);
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) {
      const fps = fpsN / fpsAcc;
      if (DEV.numbers) { const q = renderer.info.render, p = player.pos; hud.fps.textContent = `${Math.round(fps)} frames a second   ${(q.calls / fpsN).toFixed(0)} draws   ${Math.round(q.triangles / fpsN / 1000)}k triangles   ${pr.toFixed(2)}x   at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`; renderer.info.autoReset = false; renderer.info.reset(); } else { renderer.info.autoReset = true; if (tune.open) hud.fps.textContent = `${Math.round(fps)} fps at ${pr.toFixed(2)}x`; }
      hud.fps.classList.toggle('on', tune.open || DEV.numbers);
      if (mode === 'play' || mode === 'attract' || mode === 'ext') adapt(fps);
      fpsAcc = 0; fpsN = 0;
    }
    if (mode !== 'paused') { time.value += dt; world.update(time.value); }
    for (const g of tapesG.children) if (g.visible) { g.rotation.y = time.value * 1.4; g.position.y = g.userData.y + Math.sin(time.value * 2) * 0.1; }

    let forced = null;
    if (mode !== 'play' && mode !== 'ext') { audio.roll(0); audio.grind(0); }
    if (mode === 'play') {
      const real = dt; if (slow > 0) { slow -= dt; dt *= 0.3; } if (DEV.rate !== 1) dt *= DEV.rate || 1e-4;
      if (DEV.see && match) for (const w of match.bots) if (w.alive) w.markT = gt + 0.5;
      gt += dt;
      if (run) { if (!run.done && !run.failed) run.t += dt; } else if (!match || (match.live && !match.count)) timeLeft -= dt;
      updateWind(dt); world.setWind(wind.x, wind.z);
      if (DEV.fly && !player.dead) fly(real); else updatePlayer(DEV.rate === 0 ? real : dt);
      updateWeapons(dt);
      updateProjectiles(dt);
      updateFlights(dt);
      updateTargets(dt);
      if (!run && !match) { updateBots(dt); updateParade(); }
      updateGhost(dt);
      fx.update(dt, groundAt);
      record();
      updateCamera(dt);
      updateThread();
      updateHud();
      for (let i = queue.length - 1; i >= 0; i--) if (gt >= queue[i].at) queue.splice(i, 1)[0].fn();
      const last5 = (run ? run.c.time - run.t : timeLeft); if (last5 < 5 && last5 > 0 && Math.ceil(last5) !== Math.ceil(last5 + dt) && !(run && run.done)) audio.play('tick', { p: 1 + (5 - last5) * 0.08 });
      if (run) { const m = run.c.marks.find((x) => x.pace && !run.pd && run.t > x.pace); if (m) { run.pd = true; renderGoal(); } }
      if (quickKC && gt >= quickKC.at && !pendingKC) {
        const clip = makeClip(quickKC); quickKC = null;
        if (match && match.live && player.dead) startKillcam(clip, () => { mode = 'play'; hud.root.classList.add('active'); if (match) match.back(); if (everLocked && !freeLook && !pad.active && document.pointerLockElement !== canvas) pause(); });
      }
      if (mode === 'play' && pendingKC && gt >= pendingKC.at) {
        const clip = makeClip(pendingKC), fin = pendingKC.final;
        pendingKC = null;
        if (!bestClip || clip.score >= bestClip.score) bestClip = clip;
        if (run) run.clip = clip;
        lastKC = gt;
        startKillcam(clip, () => { if (fin) { endMatch(); return; } mode = 'play'; hud.root.classList.add('active'); if (match) match.board(false); if (everLocked && !freeLook && !pad.active && document.pointerLockElement !== canvas) pause(); }); // the mouse got away during the replay
      } else if (run && run.failed && gt >= run.failAt) endMatch();
      else if (run && !run.done && !run.failed && run.t >= run.c.time) { if (run.c.score && run.score >= run.c.n) { run.done = true; audio.play('done'); if (run.clip) startKillcam(run.clip, endMatch); else endMatch(); } else fail('Out of time'); }
      else if (!run && !match && timeLeft <= 0) endMatch();
    } else if (mode === 'killcam') {
      forced = director.update(dt);
      if (kc) { fx.update(director.fxDt, groundAt); post.u.scope.value = forced && forced.sc ? 1 : 0; hud.scope.style.opacity = forced && forced.sc ? '1' : '0'; hud.scopeO = -1; }
      if (kc && director.done) endKillcam();
    } else if (mode === 'nuke') {
      nuke.frame(dt); if (nuke && nuke.done) { nuke.leave(); nuke = null; match.win('nuke'); endMatch(); }
    } else if (mode === 'attract') {
      attractT += dt; gt += dt;
      updateWind(dt); world.setWind(wind.x, wind.z);
      const a = attractT * 0.07 + 0.5, r = 21 + Math.sin(attractT * 0.11) * 6;
      player.pos.set(0, -200, 0);
      float(Math.cos(a) * r, Math.sin(a) * r, 7.6 + Math.sin(attractT * 0.17) * 2.6, dt); camera.lookAt(Math.cos(a + 2.4) * 9, 3.6, Math.sin(a + 2.4) * 9); camera.fov = 58; camera.updateProjectionMatrix();
      updateTargets(dt); fx.update(dt, groundAt); hud.seen.style.opacity = '0';
    } else if (mode === 'ext') {
      if (DEV.rate !== 1) dt *= DEV.rate || 1e-4; gt += dt; updateWind(dt); world.setWind(wind.x, wind.z); ext.frame(dt); fx.update(ext.slow ? dt * ext.slow : dt, groundAt);
    } else if (mode === 'over') { // the yard goes on without you, behind the results
      attractT += dt; gt += dt; const a = attractT * 0.05 + 2.2;
      float(Math.cos(a) * 22, Math.sin(a) * 22, 6.4 + Math.sin(attractT * 0.2) * 1.4, dt); camera.lookAt(Math.cos(a + 2.6) * 10, 3.4, Math.sin(a + 2.6) * 10); camera.rotation.z = 0; camera.fov = 60; camera.updateProjectionMatrix();
      fx.update(dt, groundAt);
    }

    auraV = damp(auraV, auraOn && mode === 'play' && !player.dead ? 1 : 0, 6, dt); post.u.aura.value = auraV; post.u.sat.value = taping ? 0.12 : 1;
    if (dry) return; // the test hook thinks without drawing
    post.begin();
    renderer.render(scene, camera);
    const showVM = ((mode === 'play' || mode === 'paused') && !player.dead) || (mode === 'killcam' && forced) || (mode === 'nuke' && nuke && nuke.hands);
    if (showVM) {
      if (mode !== 'paused') updateViewmodel(dt, forced);
      post.hands();
      renderer.render(vmScene, vmCam);
    }
    post.end(dt);
    if (kc && $('#kc-card').classList.contains('on') && !cardAt) cardAt = director.t;
    if (kc && cardAt && cardAt > 0 && director.t > cardAt + 0.6) { cardAt = -1; kc.clip.pic = still(); }
    if (wantPic && mode === 'play') { wantPic.pic = still(); wantPic = null; }
  }

  // a camera on a wire: it lifts over whatever stands in its way
  let floatY = 9;
  function float(x, z, y, dt) { for (const b of boxes) if (!b.bound && x > b.min.x - 4 && x < b.max.x + 4 && z > b.min.z - 4 && z < b.max.z + 4 && b.max.y > y - 3 && b.min.y < y + 3) y = b.max.y + 3; floatY = Math.abs(floatY - y) > 12 ? y : damp(floatY, y, 0.8, dt); camera.position.set(x, floatY, z); }
  function standings() {
    return [...BOTS.map((b) => ({ name: b.name, score: botScores.get(b.name) || 0 })), { name: profile.name, score, me: true }].sort((a, b) => b.score - a.score);
  }
  function endMatch() {
    mode = 'over'; letGo(); slow = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    lockUI.classList.remove('on');
    if (ghostAv) ghostAv.visible = false; thread.visible = bead.visible = false;
    hud.root.classList.remove('active');
    camera.userData.hip = undefined;
    audio.setMode('lobby');
    if (match) { const res = match.result(); hud.root.classList.remove('match'); onEnd({ match: res, map, score: res.score, kills: res.kills, clip: bestClip }); return; }
    if (run) {
      const r = run, c = r.c; let s = 0;
      if (r.done) { s = 1; c.marks.forEach((m, i) => { if (m.ok(r)) s |= 2 << i; }); }
      const old = loadGhost(c.id), faster = r.done && (!old || r.t < old.t);
      if (faster && !c.boss) saveGhost(c.id, { t: +r.t.toFixed(2), path: r.rec, splits: r.splits });
      onEnd({ contract: c, stars: s, done: r.done, failed: r.failed, time: r.t, was: old ? old.t : null, score: r.score, exposed: r.exposed, misses: r.misses, kills: r.kills, clip: r.clip || null, map });
    } else onEnd({ session: true, rows: standings(), score, kills, clip: bestClip, map });
  }

  function reset(kinds) {
    gt = 0; woke = false; score = 0; kills = 0; slow = 0; killTimes = []; chain = { tags: new Map(), t: -9, mult: 1 }; pendingKC = null; bestClip = null; lastKC = -99; queue = [];
    frames = []; shotEvents = []; killEvents = [];
    projectiles.forEach((p) => projGroup.remove(p.mesh)); projectiles = [];
    flights.forEach((f) => f.mesh && projGroup.remove(f.mesh)); flights = [];
    if (boss) { boss.dispose(); boss = null; }
    if (streaks) { streaks.dispose(); streaks = null; } if (nuke) { nuke.leave(); nuke = null; }
    if (match) { match.dispose(); match = null; }
    setTargets(kinds);
    Object.assign(player, { pitch: 0, ground: false, jumps: 1, boardCd: 0, airSpin: 0, lastSpin: 0, dip: 0, dipV: 0, fovKick: 0, jumpBuf: 0, cuttable: false, wallT: -1, wallKicks: 3, wallBox: null, slideT: 0, slideCd: 0, crouch: 0, rollKick: 0, landTilt: 0, wallRun: null, wallRunCd: 0, hang: null, hangCd: 0, mantle: null, didFlip: false, bf: null, bfOut: null, flips: [], slideBuf: -9, ramp: null, rampT: -9, slope: 0, climb: 0, grind: null, grindCd: 0, dead: false, vertAir: false });
    const [sx, sz, yaw] = world.layout.start; player.pos.set(sx, floorAt(boxes, ramps, sx, 30, sz) + 0.05, sz); player.yaw = yaw; player.vel.set(0, 0, 0); player.board.active = false; player.board.flipT = 0;
    camera.rotation.z = 0; camera.userData.hip = undefined;
    letGo();
    hud.feed.innerHTML = ''; hud.pops.innerHTML = ''; hud.call.classList.remove('on'); setText('gh', hud.ghost, ''); setText('place', $('#h-place'), '');
    hud.boss.classList.remove('on');
  }
  let quickKC = null, auraOn = false, taping = false, auraV = 0; const NOSTREAKS = { earn() {}, bot() {}, saves: () => false, lost() {}, hit() {}, update() {} }; // while a match is still being set up
  function startNuke() { mode = 'nuke'; letGo(); audio.roll(0); audio.grind(0); hud.root.classList.remove('active'); nuke = createNuke({ spot: blastSpot, scene, camera, post, fx, audio, world, player, match, avatar, slots, profile, settings, palette, targets, boxes, ramps, losClear, groundAt, esc, num: fmt, accent: `#${palette.color(0, 0.72, 0.6).getHexString()}`, score: () => match.you.pts || 0 }); }
  const POOL = (p) => Object.entries(p).flatMap(([k, n]) => Array(n).fill(k));

  window.addEventListener('resize', resize);
  resize();

  let lastOpts = null;
  return {
    // opts: { map, tape, contract }
    start(opts) {
      lastOpts = opts;
      const c = opts.contract || null, M = opts.match || null;
      loadWorld(c ? c.map : M ? M.map : opts.map);
      screened = !!(c && c.screened);
      let kinds;
      if (c) kinds = POOL(c.pool);
      else if (M) kinds = createSnipers.roster(M).map((b) => ({ kind: 'bot', col: b.col }));
      else {
        const L = profile.level; // new things join as you get better, and as the session goes on
        kinds = [...Array(7).fill('watcher'), { kind: 'courier', from: 20 }, { kind: 'courier', from: 34 }, { kind: 'far', from: 12 }];
        if (L > 1) kinds.push({ kind: 'shutter', from: 45 }, { kind: 'shutter', from: 80 });
        if (L > 2) kinds.push({ kind: 'twin', from: 60 }, { kind: 'twin', from: 60 });
        for (let i = 0; i < 6; i++) kinds.push({ kind: 'courier', extra: true });
      }
      reset(kinds);
      wind = { x: 0, z: 0, s: 0, base: c ? c.wind || null : M ? [2.4, 0.5, 0.04] : [3, 0.5, 0.05], a: c ? (c.id.charCodeAt(1) * 1.7) % 6.28 : Math.random() * 6.28 };
      run = c ? { c, t: 0, t0: 0, count: 0, score: 0, shots: 0, misses: 0, exposed: 0, kills: [], splits: [], rec: [], done: false, failed: null } : null;
      ghost = c && !c.boss ? loadGhost(c.id) : null;
      if (ghost && !ghostAv) { ghostAv = buildAvatar('#ffffff', { ghost: ghostMaterial(palette.color(30, 0.9, 0.7)) }); scene.add(ghostAv); }
      if (ghostAv) ghostAv.visible = false;
      timeLeft = M ? M.time || KINDS[M.kind].time : SESSION; parade = { until: -1, next: c || M ? [] : [52, 112] };
      botScores.clear(); botAcc = 0; BOTS.forEach((b) => botScores.set(b.name, 0));
      cls = M ? classes(profile)[M.cls ?? profile.classAt] : null; pw = cls ? powers(cls.perks) : none(); quickKC = null;
      equip(cls ? slotsOf(cls) : slotIds(c && c.tape ? c.tape : opts.tape));
      if (c && c.boss) boss = createBoss({ scene, world, fx, audio, player, eyeOf, losClear, palette, popup, callout, toast, bar: hud.boss, run, settings, expose, punch: (v) => { post.u.punch.value = settings.motion ? v : 0; shake = v * 0.8; }, slowmo: (s) => { if (settings.motion) slow = s; }, kills: killEvents, now: () => gt, targets: () => targets, calm: () => { run.strikes = 0; }, spawn: (w) => spawnTarget(w), score: (p) => { run.score += p; }, finish: (kcd) => { if (!run || run.failed) return; run.done = true; run.count = c.n; pendingKC = { ...kcd, final: true }; } });
      if (M) match = createSnipers({ opts: M, scene, world, boxes, ramps, fx, audio, player, targets, settings, profile, palette, eyeOf, losClear, floorAt, popup, callout, toast, feedRaw, hitmarker, hud, esc, shots: shotEvents, killEvents, later, camera, rayFace, rayRamp,
        powers: () => pw, streaks: () => streaks || NOSTREAKS, deathcam: (k) => { quickKC = k; },
        now: () => gt, left: () => timeLeft, frames: () => frames, slots: () => slots, wrap: () => profile.wrap || 'plain', shake: (v) => { shake = v; }, slowmo: (v) => { if (settings.motion) slow = v; }, dropScope: () => { scopeHeld = 0; qs = false; },
        refill: () => { slots.forEach((q) => { q.ammo = q.def.mag; q.reloadT = 0; q.cycleT = 0; }); renderWeaponHud(); }, keep: (kc2) => { if (!pendingKC) { pendingKC = kc2; } }, best: (kc2) => { later(1, () => { if (!bestClip || kc2.score > bestClip.score) bestClip = makeClip(kc2); }); }, end: () => endMatch() });
      if (M) blastSpot = nukeSpot({ scene, camera, world, match, avatar, targets, losClear }); if (M) streaks = createStreaks({ opts: M, scene, world, boxes, ramps, fx, audio, player, profile, match, cls, popup, callout, feedRaw, hud, esc, losClear, setPowers, powers: () => pw, now: () => gt, shake: (v) => { shake = v; }, accent: `#${palette.color(0, 0.72, 0.6).getHexString()}`, keyFor: (i) => (pad.active ? ['Left', 'Down', 'Right', 'Up'][i] : `Press ${i + 4}`), aura: (on) => { hud.root.classList.toggle('aura', on); auraOn = on; }, tape: (on) => { taping = on; hud.root.classList.toggle('tape', on); }, nuke: startNuke });
      cache.score = null; renderScore(); renderGoal(); if (boss) hud.goal.innerHTML = '';
      tutorial.reset(!!c && c.id !== 'a1', !!M);
      updateCamera(0.016); updateHud();
      hud.root.classList.add('active'); hud.root.classList.toggle('session', !c && !M); hud.root.classList.toggle('match', !!M);
      lockUI.classList.remove('on');
      mode = 'play';
      audio.setMode(M ? 'match' : 'game'); audio.setLayers(Math.floor((profile.tapes || []).length / 3));
      renderer.compile(scene, camera);
      if (!pad.active) lock();
    },
    again() { this.start(lastOpts); },
    get opts() { return lastOpts; },
    /** put this one in your hand, the others move up */
    hold(id) { if (!WEAPONS[id] || !slots.length) return; const rest = slots.filter((s) => s.id !== id).map((s) => ({ id: s.id, def: s.base, fit: s.fit })), had = slots.find((s) => s.id === id); equip([{ id, def: had ? had.base : WEAPONS[id], fit: had ? had.fit : [] }, ...rest].slice(0, 3)); },
    pause, resume,
    // walk away from a run: contracts are dropped, a session keeps its score
    abandon() { if (mode !== 'paused') return; if (run) { run = null; mode = 'over'; hud.root.classList.remove('active'); return false; } mode = 'play'; endMatch(); return true; },
    attract(id) { loadWorld(id); screened = false; run = null; ghost = null; ext = null; reset(world.layout.couriers.length ? [...Array(9).fill('watcher'), 'courier', 'courier', 'courier', 'far', 'far', 'far'] : Array(10).fill('watcher')); wind = { x: 0, z: 0, s: 0, base: [4, 0.5, 0.04], a: 1 }; if (!slots.length) equip(slotIds('sideA')); vmModels.forEach((m) => (m.visible = false)); hush(); if (body) body.visible = false; hud.root.classList.remove('active'); mode = 'attract'; },
    stop() { if (ext) { ext.leave(); ext = null; tapesG.visible = true; } mode = 'off'; letGo(); hud.root.classList.remove('active'); hud.seen.style.opacity = '0'; if (document.pointerLockElement) document.exitPointerLock(); lockUI.classList.remove('on'); },
    frame, resize,
    dress: () => { if (slots.length) dress(); },
    playClip(clip, after) {
      if (!clip) return;
      loadWorld(clip.mapId);
      if (targets.length !== clip.kinds.length || clip.cols || targets.some((w, i) => w.kind !== clip.kinds[i])) { if (boss) { boss.dispose(); boss = null; } setTargets(clip.kinds.map((k, i) => (k === 'bot' ? { kind: 'bot', col: (clip.cols || [])[i] } : k))); }
      if (slots.map((s) => s.id).join() !== clip.guns.join()) equip(clip.guns);
      if (streaks) { streaks.dispose(); streaks = null; } if (match) { match.dispose(); match = null; }
      if (clip.boss && !boss) boss = createBoss({ scene, world, fx, audio, player, replay: true });
      startKillcam(clip, () => { mode = 'over'; after && after(); }, true);
    },
    tune, canvas,
    // another way to play in the same yard: `ctrl` moves, films and scores, this keeps drawing
    enter(ctrl, id, park = null) {
      if (ext) { ext.leave(); ext = null; } if (document.pointerLockElement) document.exitPointerLock(); lockUI.classList.remove('on');
      loadWorld(id, park); screened = false; run = null; ghost = null; if (streaks) { streaks.dispose(); streaks = null; } if (match) { match.dispose(); match = null; } if (boss) { boss.dispose(); boss = null; } setTargets([]); thread.visible = bead.visible = false; links.forEach((l) => (l.visible = false)); xray.forEach((l) => (l.visible = false)); if (ghostAv) ghostAv.visible = false; if (avatar) avatar.visible = false; tapesG.visible = id !== 'lot';
      wind = { x: 0, z: 0, s: 0, base: [3, 0.5, 0.05], a: 2 }; letGo(); hud.root.classList.remove('active'); hud.seen.style.opacity = '0'; post.u.scope.value = 0; camera.userData.hip = undefined; ext = ctrl; mode = 'ext'; ctrl.enter({ world, scene, camera, post, fx, renderer, audio, palette, profile, settings, groundAt });
      renderer.compile(scene, camera);
    },
    reload(park) { loadWorld('lot', park); if (ext) ext.enter({ world, scene, camera, post, fx, renderer, audio, palette, profile, settings, groundAt }, true); },
    leave() { if (ext) { ext.leave(); ext = null; } mode = 'off'; tapesG.visible = true; },
    get ext() { return ext; },
    get mode() { return mode; },
    get run() { return run; },
    debug: { flourish, flip, get now() { return gt; }, get ledge() { return ledge; }, switchTo, setOdds, get trick() { return trick; }, get arms() { return { vmModels, spare, body, vmScene, vmCam }; }, player, camera, scene, renderer, keys, mouse, act, post, get slots() { return slots; }, get streaks() { return streaks; }, get nuke() { return nuke; }, get pw() { return pw; }, setPowers, nukeNow: startNuke, get world() { return world; }, get targets() { return targets; }, get boss() { return boss; }, get match() { return match; }, hop, get wind() { return wind; }, get score() { return score; }, get pr() { return pr; }, get kc() { return kc && director; }, get clip() { return (run && run.clip) || bestClip; }, get t() { return gt; }, get left() { return timeLeft; }, losClear, castBullet, eyeOf, spawnTarget, fire, quickscope, switchTo, look, setTargets, end: () => { if (run) run.t = run.c.time; else timeLeft = 0; }, win: () => { if (run) { run.done = true; endMatch(); } }, set dry(v) { dry = v; }, step: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) frame(dt); } },
  };
}
