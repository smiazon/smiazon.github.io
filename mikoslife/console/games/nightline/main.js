// NIGHTLINE: starts everything, draws every frame, and moves between the menu, the garage, a race and the open city.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Killcam } from '../../shared/killcam.js';
import { G } from './g.js';
import { World } from './world.js';
import { Police } from './police.js';
import { Sparks, Smoke, Skids, SpeedLines } from './fx.js';
import { HUD } from './hud.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { Garage } from './garage.js';
import { loadSave, writeSave, lookOf } from './data.js';
import { punk, punkMenu } from './punk.js';
import { beaconShader, beamShader, PostShader } from './shaders.js';
import { camRig } from './camera.js';
import { Ink } from './ink.js';
import { startRace, updateRace, introCam, raceHud } from './race.js';
import { startFree, updateFree, freeHud, arrestCam } from './free.js';
import { endSession } from './drive.js';
import { updateEnding } from './ending.js';
import * as UI from './ui.js';
import { hook } from './hook.js';
import { Dev } from './dev.js';

const $ = (id) => document.getElementById(id), canvas = $('gl'), V0 = new THREE.Vector3(), SZ = new THREE.Vector2();
const save = G.save = loadSave(), input = G.input = new Input(), audio = G.audio = new AudioSys();
input.onAnyInput = () => audio.wake(save.opts);

const renderer = G.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
const scene = G.scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0b0a12, 0.0019);
const camera = G.camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, 0.1, 2600); camera.layers.enable(1);
const hemi = new THREE.HemisphereLight(0x4a5aa0, 0x18120c, 1), moon = new THREE.DirectionalLight(0x9aa6ff, 0.7); moon.position.set(-300, 400, 500); const headSpot = new THREE.SpotLight(0xeef2ff, 400, 110, 0.45, 0.6, 1.4); scene.add(hemi, moon, headSpot, headSpot.target);
G.beamMat = new THREE.ShaderMaterial({ ...beamShader, uniforms: { uA: { value: 0.03 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
let world, garage, composer, renderPass, bloom, post, lines, kc;

async function boot() {
  const step = (m, p) => { $('ldmsg').textContent = m; $('ldbar').style.width = p + '%'; return new Promise((r) => setTimeout(r, 0)); };
  await step('', 6); world = G.world = new World(scene, renderer, hemi, moon); await step('Building the city', 20); world.build(); const minimap = world.homeMap = world.city.buildMinimap(0.5); await step('Filling the streets', 50); world.build2(); world.wx.set('drizzle', 'dusk', true); world.key = 'city'; world.street.cam = world.cam = camera.position;
  G.police = new Police(world.copG, world.city, world.env, G.beamMat); G.police.hidden = (p) => world.roofed(p); G.sparks = new Sparks(scene); G.smoke = new Smoke(scene, 420); G.skids = new Skids(scene); lines = new SpeedLines(scene);
  G.beacons = [0].map(() => { const g = new THREE.Group(), mat = new THREE.ShaderMaterial({ ...beaconShader, uniforms: { uTime: world.city.timeUniform, uColor: { value: new THREE.Color(1, 0.6, 0.2) }, uAlpha: { value: 1 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), ring = new THREE.Mesh(new THREE.RingGeometry(8.4, 10, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); ring.position.y = 0.15; g.add(new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 90, 32, 1, true).translate(0, 45, 0), mat), ring); g.visible = false; g.userData = { mat, ring }; scene.add(g); return g; });
  await step('Opening the garage', 72); garage = G.garage = new Garage(world.env); garage.setCar(save.car, lookOf(save, save.car));
  composer = new EffectComposer(renderer); renderPass = new RenderPass(garage.scene, garage.camera); bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.5, 0.45, 1); { const m = bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); for (int i = 0; i < 4; i++) if (!(texel[i] >= 0.0 && texel[i] < 60000.0)) texel = vec4(0.0);'); } // one invalid pixel would become a black block in the glow
  post = G.post = new ShaderPass(PostShader); post.uniforms.uRes.value = new THREE.Vector2(1, 1); post.uniforms.uCenter.value = new THREE.Vector2(0.5, 0.55); G.ink = new Ink(post); composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(post); composer.addPass(new OutputPass());
  G.hud = new HUD($('hud'), minimap); kc = G.kc = new Killcam(canvas, { seconds: 5, fps: 30, width: 480 }); G.epic = epic; G.queueEpic = (o, t) => { if (!kc.playing && kcCool <= 0 && !pending) pending = { ...o, t }; }; Object.assign(G, { setState, fade, resume, applyRes, paint: () => composer.render(), frame: draw });
  applyRes(); await step('', 88); camera.position.set(486, 8, 250); camera.lookAt(486, 6, 480); renderer.setRenderTarget(composer.renderTarget1); renderer.compile(scene, camera); renderer.setRenderTarget(null); await step('', 100); // every shader is built for the picture it is drawn into
  $('boot').style.transition = 'opacity .4s'; $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 450); punkMenu(UI.ui); G.dev = new Dev(); hook(); setState('home'); requestAnimationFrame(frame);
}

let autoK = 1, slowT = 0; // gives up a little sharpness by itself if this machine cannot hold 60
function applyRes() {
  const w = innerWidth, h = innerHeight, o = save.opts.res, pr = o === 0 ? 480 / h : Math.min(devicePixelRatio, o === 1 ? Math.max(0.5, 900 / h) : 1.35) * autoK; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  const k = Math.min(1, pr) * 0.5; world.setReflectionSize(w * k, h * k); garage.resize(w, h); G.hud.resize(); post.uniforms.uRes.value.set(w * pr, h * pr); post.uniforms.uBlur.value = save.opts.blur ? 1 : 0; canvas.classList.toggle('ps2', o === 0); world.city.groundU.uReflect.value = save.opts.reflections ? 1 : 0; if (world.track) world.track.U.uReflect.value = save.opts.reflections ? 1 : 0; $('fps').style.display = save.opts.fps ? 'block' : 'none';
}
addEventListener('resize', () => { if (!composer || G.state === 'boot') return; applyRes(); if (UI.ui.redraw && G.state === 'setup') UI.ui.redraw(); if (G.state === 'pause') composer.render(); });

// ---------- where you are ----------
let fading = false; function fade(fn) { if (fading) return; if (G.fast) { fn(); return; } fading = true; const f = $('fade'); f.className = 'in'; setTimeout(() => { fading = false; fn(); last = performance.now(); setTimeout(() => (f.className = 'out'), 60); }, 300); }
const GARAGE = new Set(['home', 'setup', 'garage', 'options', 'tour']); let fromPause = false;
function setState(s, arg) {
  const was = G.state; G.state = s; input.settle(); UI.ui.menu = null; if (s !== 'setup') UI.ui.redraw = null; G.hud.clear(); fromPause = s === 'options' && !!arg;
  if (GARAGE.has(s) && !fromPause) { garage.view(s === 'garage' ? 'turn' : 'home'); audio.silence(); audio.music('menu'); }
  if (s === 'home') UI.home(arg); else if (s === 'setup') UI.setup(arg); else if (s === 'tour') UI.tourScreen(arg); else if (s === 'garage') UI.garageScreen(arg); else if (s === 'options') UI.options(arg); else if (s === 'pause') { UI.pause(arg); audio.silence(); audio.duck(true); } else if (s === 'results') { UI.results(); } else if (s === 'ending') { UI.show('ending'); audio.music('drive'); } else if (s === 'drive') { UI.show(null); audio.music('drive'); audio.duck(false); }
  if (s !== 'pause' && !fromPause && was === 'pause') audio.duck(false);
}
function resume() { UI.show(null); G.state = 'drive'; UI.ui.menu = null; input.settle(); last = performance.now(); audio.duck(false); }
const away = () => { if (G.state === 'drive' && G.session && G.session.phase !== 'finished' && !G.session.arrest && !G.pilot && !G.fast) { if (kc.playing) wantPause = true; else setState('pause'); } }; let wantPause = false; addEventListener('blur', away); document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
addEventListener('pointerdown', () => window.focus()); window.focus();
{ let d = null; const g = $('garage'); addEventListener('pointerdown', (e) => { if (G.state === 'garage' && (e.target === g || e.target === canvas)) d = [e.clientX, e.clientY]; }); addEventListener('pointermove', (e) => { if (d) { garage.drag(e.clientX - d[0], e.clientY - d[1]); d = [e.clientX, e.clientY]; } }); addEventListener('pointerup', () => (d = null)); g.style.pointerEvents = 'auto'; addEventListener('wheel', (e) => { if (G.state === 'garage') garage.zoom(Math.sign(e.deltaY) * 0.06); }, { passive: true }); }

// ---------- replays ----------
let kcCool = 0, pending = null;
async function epic(o) { if (kc.playing || G.fast) return false; kcCool = o.cooldown ?? 12; audio.silence(); const ok = await kc.play({ title: o.title, subtitle: o.subtitle, accent: o.accent, slowmo: o.slowmo ?? 0.4, lastSeconds: o.lastSeconds ?? 3.5 }); last = performance.now(); input.edges.clear(); if (wantPause) { wantPause = false; if (G.state === 'drive' && G.session && G.session.phase !== 'finished') setState('pause'); } return ok; }

// ---------- light that follows the cars ----------
const near = [];
function headlights() {
  const U = world.U, s = G.session, P = s && s.player; let k = 0; const put = (p, yaw, i) => { if (k >= 8) return; const fx = Math.sin(yaw), fz = Math.cos(yaw); U.uHead.value[k].set(p.x + fx * 2.2, p.z + fz * 2.2, fx, fz); U.uHeadI.value[k] = i; k++; };
  if (P) {
    put(P.pos, P.yaw, s.dark ? 0.06 : s.flashT > 0 ? 2.2 : 1); near.length = 0; const add = (p, yaw, i) => { const d = (p.x - P.pos.x) ** 2 + (p.z - P.pos.z) ** 2; if (d < 12000) near.push([d, p, yaw, i]); }; for (const r of s.drivers) if (!r.isPlayer) add(r.car.pos, r.car.yaw, 0.5); if (s.cops && !world.track) for (const u of G.police.units) add(u.car.pos, u.car.yaw, 0.4); if (s.parked) for (const p of s.parked) if (p.racer.model.root.visible) add(p.racer.car.pos, p.racer.car.yaw, 0.5); if (!world.track) for (const c of world.traffic.cars) if (c.mode === 'drive') add(c.vis, c.visYaw, 0.6); near.sort((a, b) => a[0] - b[0]); for (let i = 0; i < Math.min(7, near.length); i++) put(near[i][1], near[i][2], near[i][3]);
    const u = G.police.nearest; if (!world.track) { if (u && s.cops && (G.police.state !== 'calm') && u.car.pos.distanceTo(P.pos) < 90) U.uSiren.value.set(u.car.pos.x, u.car.pos.z, u.k || 0, 1); else U.uSiren.value.w = 0; }
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); headSpot.intensity = s.dark ? 0 : s.flashT > 0 ? 1000 : 430; headSpot.position.set(P.pos.x + fx * 1.8, P.pos.y + 0.9, P.pos.z + fz * 1.8); headSpot.target.position.set(P.pos.x + fx * 30, P.pos.y - 1, P.pos.z + fz * 30); world.lamps(P.pos);
  } else headSpot.intensity = 0;
  for (; k < 8; k++) U.uHeadI.value[k] = 0;
}

// ---------- one frame ----------
let last = performance.now(), fa = 0, fn = 0;
function frame(now) { requestAnimationFrame(frame); if (G.manual) return; const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; fa += dt; fn++; if (fa > 0.5) { const f = fn / fa; if (save.opts.fps) $('fps').textContent = Math.round(f) + ' fps'; fa = fn = 0; G.fps = f; if (G.state === 'drive' && !document.hidden) { slowT = f < 53 ? slowT + 1 : 0; if (slowT >= 6 && autoK > 0.6 && save.opts.res > 0) { autoK *= 0.84; slowT = 0; applyRes(); } } } const D = G.dev; if (D && D.on) { D.help(); D.raw = dt; draw(dt * D.time); D.count(dt * 1000); } else draw(dt); }
function update(dt) {
  const s = G.session; if (kcCool > 0) kcCool -= dt; if (pending) { pending.t -= dt; if (pending.t <= 0) { const e = pending; pending = null; if (s && s === G.session && !s.arrest) epic(e); } }
  if (G.state === 'drive') { if (input.pause && !(s.arrest || s.phase === 'finished')) { setState('pause'); return false; } if (input.camera) { camRig.mode = (camRig.mode + 1) % 3; save.opts.cam = camRig.mode; writeSave(save); } }
  if (s && s.mode === 'race') updateRace(dt, G.state !== 'drive'); else if (s) updateFree(dt); if (!G.session || (G.state !== 'drive' && G.state !== 'results')) return true;
  const P = G.session.player; if (G.session.phase === 'intro') introCam(dt); else if (G.session.arrest) arrestCam(); else camRig.update(dt, P, input.lookBack && G.state === 'drive', G.state === 'results' || G.session.phase === 'finished' ? 7.5 : 0); return true;
}
let calmT = 0; // the port is built bit by bit behind the menus, so a free drive opens at once
function draw(dt) {
  punk(dt);   input.poll(dt); input.driving = G.state === 'drive'; if (kc.playing) { input.endFrame(); return; } if (input.musicSkip && !input.typing) audio.next(); const st = G.state; if (st === 'pause' || fromPause) { UI.ui.handle(); input.endFrame(); return; }
  if (st === 'ending') { world.update(dt, camera.position.x, camera.position.z, []); updateEnding(dt); } else if (st === 'drive' || st === 'results') { if (st === 'results') UI.ui.handle(); if (G.session && !update(dt)) { input.endFrame(); return; } } else UI.ui.handle();
  if (!G.session && !world.portAt && !G.manual && (calmT += dt) > 0.6) world.prep(4);
  const s = G.session, P = s && s.player, inG = GARAGE.has(G.state);
  if (s && !inG) { world.update(dt, P.pos.x, P.pos.z, s.drivers.map((r) => r.car).filter((c) => !c.frozen), G.cheer); const roof = world.roofed(P.pos) ? 1 : 0; world.wx.update(dt, camera.position, P.vel, roof); audio.update(dt, s, roof); }
  G.beamMat.uniforms.uA.value = 0.02 + world.wx.rain * 0.04 + Math.max(0, world.wx.fog - 1) * 0.08; const U = post.uniforms; U.uTime.value += dt; U.uFlash.value *= Math.exp(-dt * 6); G.sparks.update(dt); G.smoke.update(dt); G.skids.update();
  const v = P && !inG ? P.speed : 0, n = P && P.nitroOn && !inG ? 1 : 0; lines.update(dt, camera, P ? P.vel : V0, Math.max(0, (v - 40) / 45) * 0.4 + n * 0.35, n); U.uSpeed.value += (Math.min(1, Math.max(0, (v - 28) / 50)) - U.uSpeed.value) * Math.min(1, dt * 4); U.uNitro.value += (n - U.uNitro.value) * Math.min(1, dt * 5);
  if (inG) { if (G.state === 'garage') garage.drag(-input.lookX * dt * 260, input.lookY * dt * 160); garage.update(dt, G.state !== 'garage'); garage.lamps(); renderPass.scene = garage.scene; renderPass.camera = garage.camera; bloom.strength = 0.3; renderer.toneMappingExposure = 1.15; } else { renderPass.scene = scene; renderPass.camera = camera; bloom.strength = 0.46; if (G.dev && G.dev.free) G.dev.look(G.dev.raw || dt); world.sky.position.copy(camera.position); headlights(); world.mirrors(camera); }
  if (inG) G.ink.clear(); else { if (n) G.ink.want(0.5); const ph = s && s.mode === 'race' ? s.phase : ''; if (ph === 'intro' || ph === 'lights') { G.ink.full(); s.drawn = true; } else if (ph === 'racing' && s.drawn) { s.drawn = false; G.ink.burst(); } else if (ph === 'finished') G.ink.want(0.4, 0.8); const z = renderer.getDrawingBufferSize(SZ); G.ink.update(dt, z.x, z.y, save.opts.ink || 0, P); }
  composer.render(); if (!inG) kc.capture(); if (G.state === 'drive' && G.session) G.hud.tick(dt, s.mode === 'race' ? raceHud : freeHud); else G.hud.clear(); input.endFrame();
}
export { startRace, startFree, endSession };
boot().catch((e) => { console.error(e); $('ldmsg').textContent = 'Could not start: ' + e.message; });
