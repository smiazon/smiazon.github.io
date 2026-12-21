// ============================================================================
//  The instant camera (2026-12-06, the owner: "grab the camera from the desk ... the camera zooms in, then we see through the tiny little
//  window like in the polaroid cameras, then we snap a pic, and then we can view it. keep the UI of the camera very easy").
//  A cream retro instant camera sits on desk A in the flat (by the laptop, under the mustard lamp). X takes it (the flat's choice, flatact.js);
//  from then on it hangs on its strap at Miko's chest, in every game of that save (STATS.cam, progress: a new game puts it back on the desk).
//  Saves from before it (or with photos) already had a camera: they keep it.
//  O raises it: the follow camera glides in to her eye (0.5 s, eased, along the line it already had to her, so never through a wall), then
//  the view is the camera's little window: a rounded pane in the camera's dark body, a little parallax as she aims. Scroll zooms.
//  O (or T, or a click) snaps: the shutter blinks, a flash; the frame drawn through the window (the camera's view, cropped to the pane,
//  at the canvas's own resolution) becomes an instant print with a film look (warm, lifted blacks, a soft vignette, grain). The print slides
//  out at the bottom and develops from milky grey to full colour (~3 s); it is in the album at once. X (or a click) holds it up big; X / C /
//  Esc then lowers the camera: the follow camera eases back (main.js S.camEase). C or Esc backs out at any point. O while the print is out
//  takes another. Touch: touch.js's shutter and Close buttons; a tap on the print holds it up.
//  main.js hooks: S.instCam (the camera's frame, before the follow camera), S.camYP (sets the follow camera's yaw/pitch), S.camHold (Miko
//  holds still while the camera is up).
// ============================================================================
import { S, THREE, camera, renderer, clamp, damp, lerp, angDiff, solidAt } from './core.js';
import { APT, streetAt } from './world.js';
import { dog, D } from './actors.js';
import { AU, recPlay } from './audio.js';
import { addPhoto, STATS, ALBUM, saveProgress } from './progress.js';
import { FURN } from './homefurn.js';
import { keyOf } from './controls.js';
import { tip } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */
import { addInteraction, goTo } from './flatact.js';
import { camClear, camColReady } from './camcol.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CUT = Date.UTC(2026, 11, 6);/* (a progress save begun before the camera was on the desk: it came with one) */
export const IC = { st: 'off', u: 0, t: 0, from: { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 62 }, eyeH: 0.55, eyeF: 0.3, p0: 0.28, fov: 52, snapT: 0, snap: null, print: null, desk: null, carry: null, mv: 0, mvy: 0, ox: 0, oy: 0, wx: 0, wy: 0, grab: 0 };
export const camOwned = () => !!(STATS.cam || STATS.photos > 0 || ALBUM.length > 0 || (STATS.since && STATS.since < CUT));
export const camActive = () => IC.st !== 'off';
const DESK = { u: 7.74, v: 8.24, st: [8.28, 8.3] };/* on desk A by the water glass, under the mustard lamp; the stand on the floor between the two chairs */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const ease = u => u * u * (3 - 2 * u);

// ---------------------------------------------------------------- the camera itself: one merged mesh, vertex colours (one draw)
function camGeo() {
  const parts = [], C = new THREE.Color();
  const put = (g, c, x, y, z, rx = 0, ry = 0, rz = 0) => { if (g.index) g = g.toNonIndexed(); if (g.attributes.uv) g.deleteAttribute('uv');
    g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); C.set(c); const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([C.r, C.g, C.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(g); };
  const H = Math.PI / 2, CREAM = 0xf1ead8, TOP = 0x3a302a, BLK = 0x16151a;
  put(new RoundedBoxGeometry(0.15, 0.1, 0.1, 3, 0.018), CREAM, 0, 0.05, 0);/* the body (x wide, y up, z forward: the lens looks +z) */
  put(new RoundedBoxGeometry(0.152, 0.03, 0.092, 2, 0.01), TOP, 0, 0.098, -0.004);/* the dark top */
  put(new THREE.CylinderGeometry(0.031, 0.034, 0.022, 24), BLK, 0.014, 0.042, 0.058, H);/* the big lens: its ring */
  put(new THREE.CylinderGeometry(0.025, 0.025, 0.006, 24), 0x2a3346, 0.014, 0.042, 0.07, H);/* the glass, a cold blue-black */
  put(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 16), 0x6a7a98, 0.018, 0.046, 0.0735, H);/* (a glint in it) */
  put(new THREE.BoxGeometry(0.044, 0.018, 0.006), 0xf6f4ee, -0.036, 0.087, 0.0505);/* the flash window */
  put(new THREE.BoxGeometry(0.018, 0.015, 0.006), BLK, 0.05, 0.087, 0.0505);/* the little viewfinder window */
  put(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 12), 0xd8382a, -0.05, 0.115, 0.02);/* the red shutter button, on top */
  [0xe24a3a, 0xf08a2a, 0xf2c628, 0x4aa85a, 0x3a7ac8].forEach((c, i) => put(new THREE.BoxGeometry(0.0045, 0.05, 0.004), c, -0.05 + i * 0.0045, 0.04, 0.0505));/* the rainbow stripe, beside the lens */
  put(new THREE.BoxGeometry(0.11, 0.008, 0.012), 0x2a2622, 0, 0.004, 0.046);/* the print slot's lip */
  for (const e of [-1, 1]) put(new THREE.TorusGeometry(0.008, 0.0025, 6, 10), 0x2a2622, e * 0.077, 0.085, 0, 0, H, 0);/* the strap's lugs */
  const g = mergeGeometries(parts); g.computeBoundingSphere(); return g; }
let MAT = null, GEO = null;
function camMesh() { if (!GEO) { GEO = camGeo(); MAT = new THREE.MeshLambertMaterial({ vertexColors: true }); } const m = new THREE.Mesh(GEO, MAT); m.userData.noFig = true; return m; }
/* the strap: on the desk a loose loop beside it; on Miko round her neck */
function strap(r, tube, c = 0x2bb8b0) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, 28), new THREE.MeshLambertMaterial({ color: c })); m.userData.noFig = true; return m; }

function buildDesk() {
  return;/* (2026-12-14, the owner: "a camera (secret item) on top of marks desk ... lets replace it": the polaroid comes from Colette's quest only, Mark's desk is bare. A save that took it keeps it: camOwned) */
  if (IC.desk || !APT.group || !FURN.built) return; const FY = APT.fy || 0, g = new THREE.Group(); g.name = 'instantcam';
  const m = camMesh(); m.rotation.y = Math.PI / 2 + 0.25;/* (the lens to the room, a little turned) */ g.add(m);
  const s = strap(0.07, 0.004); s.rotation.x = Math.PI / 2; s.scale.set(0.75, 0.55, 0.75); s.position.set(0.035, 0.003, 0.07); g.add(s);
  g.position.set(DESK.u, FY + 0.7625, DESK.v); APT.group.add(g); IC.desk = g; }
function buildCarry() {
  if (IC.carry || !D.neckBase) return; const g = new THREE.Group(); g.name = 'instantcam-carry';
  const m = camMesh(); m.scale.setScalar(0.42); m.position.set(0, -0.085, 0.058); m.rotation.set(0.25, 0, 0); g.add(m);/* (at her chest, the lens forward) */
  const s = strap(0.04, 0.0025); s.rotation.x = Math.PI / 2 - 0.55; s.position.set(0, -0.015, 0.0); g.add(s);/* (round the base of her neck) */
  D.neckBase.add(g); IC.carry = g; }

// ---------------------------------------------------------------- the desk: X takes it
addInteraction({ k: 'icam', label: 'X take the camera', r: 0.85, p: [DESK.u, 0.8, DESK.v], size: 0.2, hi: false,
  ok: L => !!IC.desk && IC.desk.visible && !camOwned() && L.y < 0.35, near: L => Math.hypot(L.u - DESK.st[0], (L.v - DESK.st[1]) * 0.85),
  use: () => { goTo(DESK.st, [DESK.u, DESK.v]); IC.grab = 0.45; } });
function takeIt() { STATS.cam = true; saveProgress(); if (IC.desk) IC.desk.visible = false; ck(0.18, 900); dispatchEvent(new Event('miko-camera')); }

// ---------------------------------------------------------------- sound: the shutter (a real one if it's there), the print's whirr
function click(vol = 0.3, f = 3200) { const ctx = AU.ctx; if (!ctx || !AU.on || !AU.noise) return; const t = ctx.currentTime, n = ctx.createBufferSource(); n.buffer = AU.noise; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); n.connect(bp); bp.connect(g); g.connect(AU.sfx || AU.master || ctx.destination); n.start(t); n.stop(t + 0.07); }
/* (2026-12-21: the camera's own clicks real now, a camera button pressed, BigSoundBank CC0; the print's motor too: the made ones while they load) */
function ck(vol, f) { if (!recPlay('icam', { vol: vol * 0.45, rate: f < 1000 ? 0.85 : f > 2000 ? 1.12 : 1, vary: 0.04 })) click(vol, f); }
function shutter() { const ctx = AU.ctx; if (!ctx || !AU.on) return; if (!recPlay('camshutter', { vol: 0.3, vary: 0.02 })) { click(0.8, 3200); setTimeout(() => click(0.5, 1400), 60); } }
function whirr() { const ctx = AU.ctx; if (!ctx || !AU.on || !AU.noise) return; if (recPlay('icamwhirr', { vol: 0.14, vary: 0.02 })) return; const t = ctx.currentTime, n = ctx.createBufferSource(); n.buffer = AU.noise; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 2.5;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.06); g.gain.setValueAtTime(0.12, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); n.connect(bp); bp.connect(g); g.connect(AU.sfx || AU.master || ctx.destination); n.start(t); n.stop(t + 0.95); }

// ---------------------------------------------------------------- the view through it, and the print
const css = document.createElement('style'); css.id = 'icamcss'; css.textContent = `
#icam{position:fixed;inset:0;pointer-events:none;z-index:25;opacity:0;transition:opacity .28s var(--ek-ease,ease)}
#icam.on{opacity:1}
#icam .icam-win{position:absolute;left:50%;top:7vh;width:min(50vh,62vw);height:min(50vh,62vw);margin-left:calc(min(50vh,62vw) / -2);border-radius:18%/18%;box-sizing:border-box;
  box-shadow:0 0 0 200vmax #131211,inset 0 0 0 3px #26231f,inset 0 0 0 6px #0b0a09,inset 0 0 38px 10px rgba(0,0,0,.62),inset 0 0 90px 30px rgba(0,0,0,.25)}
#icam .icam-win::after{content:'';position:absolute;inset:-14px;border-radius:21%/21%;border:1px solid rgba(255,250,235,.07)}
#icam .icam-shut{position:absolute;inset:0;border-radius:inherit;background:#050505;opacity:0}
#icam .icam-shut.go{animation:icshut .2s linear}@keyframes icshut{0%,55%{opacity:1}100%{opacity:0}}
#icam.dim .icam-shut{opacity:.55;transition:opacity .4s}
#icam .icam-hints{position:absolute;left:0;right:0;top:calc(7vh + min(50vh,62vw) + 3vh);display:flex;justify-content:center;gap:28px;font:500 12px/1 var(--ek-sans,sans-serif);letter-spacing:.06em;color:#d8d3c6}
#icam .icam-hint kbd{margin-right:7px}
#icam.big .icam-hints{top:auto;bottom:3vh;z-index:2}
#icflash{position:fixed;inset:0;background:#fffdf6;opacity:0;pointer-events:none;z-index:27}
#icflash.go{animation:icflash .5s ease-out}@keyframes icflash{0%{opacity:0}12%{opacity:.92}100%{opacity:0}}
.icprint{--pw:min(24vh,38vw);position:fixed;left:50%;bottom:4vh;width:var(--pw);box-sizing:border-box;padding:calc(var(--pw) * .06) calc(var(--pw) * .06) calc(var(--pw) * .24);background:#f6f3ea;
  box-shadow:0 1px 0 rgba(0,0,0,.06),0 10px 28px rgba(0,0,0,.45);z-index:26;pointer-events:none;transform:translate(-50%,calc(100% + 6vh)) rotate(-1.5deg);transition:transform .9s cubic-bezier(.25,.8,.3,1),opacity .4s}
.icprint.out{transform:translate(-50%,0) rotate(-1.5deg)}
.icprint.big{transform:translate(-50%,calc(-46vh + 50%)) scale(var(--k,2.4)) rotate(-.6deg);transition:transform .55s cubic-bezier(.3,.9,.3,1)}
.icprint.tuck{transform:translate(-50%,calc(100% + 6vh)) rotate(-4deg);opacity:0;transition:transform .5s ease-in,opacity .5s}
.icprint .icp-img{position:relative;aspect-ratio:1;overflow:hidden;background:#cfd1c8}
.icprint canvas{display:block;width:100%;height:100%;filter:saturate(0) brightness(.55) contrast(.6);transition:filter 5.5s cubic-bezier(.45,0,.55,1)}
.icprint .icp-milk{position:absolute;inset:0;background:linear-gradient(160deg,#3c3f46,#2e3036);opacity:1;transition:opacity 4.8s cubic-bezier(.55,0,.75,1)}/* (2026-12-13, the owner: a polaroid: the print comes out blank, a dark grey-blue, and the picture rises through it over a few seconds) */
#icam .icam-film{position:absolute;left:calc(50% + min(50vh,62vw) / 2 - 52px);top:calc(7vh + min(50vh,62vw) + 10px);min-width:22px;padding:3px 6px;border-radius:3px;background:#2a1a12;color:#ff9a3c;font:600 13px/1 var(--mk-mono,monospace);text-align:center;box-shadow:inset 0 0 0 1px #000,0 0 0 2px #3a2e26;letter-spacing:.05em}
#icam .icam-film:empty{display:none}#icam .icam-film.out{color:#d8382a;animation:icfilm .5s 3}@keyframes icfilm{50%{opacity:.3}}
.icprint.dev canvas{filter:none}.icprint.dev .icp-milk{opacity:0}
.icprint .icp-cap{position:absolute;left:0;right:0;bottom:0;height:calc(var(--pw) * .24);display:flex;align-items:center;justify-content:center;font:700 calc(var(--pw) * .085)/1 "Caveat",cursive;color:#2a2c3c;opacity:0;transition:opacity .4s}
.icprint.big .icp-cap{opacity:.85}
html.touch #icam .icam-hints{display:none}html.touch .icprint{pointer-events:auto}
body.menuon #icam,body.menuon .icprint{visibility:hidden}
body.icamon #homeprompt,body.icamon #prompt,body.icamon .mk-prompt,body.icamon #actmark,body.icamon #tvhint,body.icamon #scent{visibility:hidden}
#itemchips .icnew{animation:chipnew 1.4s ease-in-out 3}
`; document.head.appendChild(css);
if (!document.querySelector('link[data-caveat]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.caveat = '1'; l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap'; document.head.appendChild(l); }
const el = document.createElement('div'); el.id = 'icam';
el.innerHTML = `<div class="icam-win"><div class="icam-shut"></div></div><div class="icam-hints"><span class="icam-hint a"></span><span class="icam-hint b"></span></div>`;
document.body.appendChild(el);
const flash = document.createElement('div'); flash.id = 'icflash'; document.body.appendChild(flash);
el.insertAdjacentHTML('beforeend', '<div class="icam-film"></div>'); const filmEl = el.querySelector('.icam-film');
const win = el.querySelector('.icam-win'), shut = el.querySelector('.icam-shut'), hA = el.querySelector('.icam-hint.a'), hB = el.querySelector('.icam-hint.b');
function hints() { const [a, b] = IC.st === 'big' ? [['C', 'back'], null] : IC.st === 'print' ? [['X', 'look'], ['C', 'back']] : [[IC.snapKey || 'O', 'snap'], ['C', 'back']];/* (the pocket's key when it came out of the bag: tools/camera.js) */
  if (IC.film) IC.film(filmEl);
  hA.innerHTML = a ? `<kbd>${a[0]}</kbd>${a[1]}` : ''; hB.innerHTML = b ? `<kbd>${b[0]}</kbd>${b[1]}` : ''; el.classList.toggle('big', IC.st === 'big'); el.classList.toggle('dim', IC.st === 'big'); }

/* the film: warm, the blacks lifted a little, a soft vignette, a fine grain; drawn over the frame, the print only */
let GRAIN = null;
function grain() { if (GRAIN) return GRAIN; const c = document.createElement('canvas'); c.width = c.height = 160; const q = c.getContext('2d'), d = q.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 70; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); return GRAIN = c; }
function film(c) { const q = c.getContext('2d'), W = c.width, H = c.height;
  q.globalCompositeOperation = 'multiply'; q.fillStyle = '#fff1dc'; q.fillRect(0, 0, W, H);
  q.globalCompositeOperation = 'screen'; q.fillStyle = 'rgba(48,40,58,.16)'; q.fillRect(0, 0, W, H);/* (the lifted, faintly violet blacks) */
  q.globalCompositeOperation = 'multiply'; const vg = q.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.75); vg.addColorStop(0, 'rgba(255,255,255,1)'); vg.addColorStop(1, 'rgba(150,120,95,1)'); q.fillStyle = vg; q.fillRect(0, 0, W, H);
  q.globalCompositeOperation = 'overlay'; q.globalAlpha = 0.16; q.fillStyle = q.createPattern(grain(), 'repeat'); q.fillRect(0, 0, W, H); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; }

/* the crop: the camera's view offset so the canvas's middle square is exactly what the pane shows (its rect widened to the canvas's shape) */
function cropOn() { const r = win.getBoundingClientRect(), Wv = innerWidth, Hv = innerHeight, cv = renderer.domElement, A = cv.width / cv.height; let w = r.width, h = r.height;
  if (A >= 1) w = h * A; else h = w / A; const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  camera.setViewOffset(Wv, Hv, cx - w / 2, cy - h / 2, w, h); }
function grab() { const cv = renderer.domElement, s = Math.min(cv.width, cv.height), n = Math.min(1024, s), c = document.createElement('canvas'); c.width = c.height = n;
  const q = c.getContext('2d'); q.filter = 'saturate(0.92) contrast(0.95) blur(0.35px)'; q.drawImage(cv, (cv.width - s) / 2, (cv.height - s) / 2, s, s, 0, 0, n, n); q.filter = 'none'; film(c); return c; }
function snap() {
  if (IC.snapT > 0 || S.snapPending) return; if (IC.canSnap && !IC.canSnap()) { filmEl.classList.remove('out'); void filmEl.offsetWidth; filmEl.classList.add('out'); ck(0.05, 700); return; }/* (out of film: tools/camera.js) */ IC.snapT = 0.7; if (IC.print) tuck(); IC.snap = 'pending'; S.snapPending = true;
  shut.classList.remove('go'); void shut.offsetWidth; shut.classList.add('go'); shutter(); }
/* (main.js: right after the frame is drawn, before the buffer is cleared) */
function afterFrame() { if (IC.snap !== 'drawn') return; IC.snap = null; S.snapPending = false; camera.clearViewOffset();
  try { const c = grab(); flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    const sm = document.createElement('canvas'); sm.width = sm.height = 720; sm.getContext('2d').drawImage(c, 0, 0, 720, 720);
    let where = ''; try { where = S.indoor ? 'Home' : (streetAt(dog.pos.x, dog.pos.z) || ''); } catch (e) {}
    addPhoto(sm.toDataURL('image/jpeg', 0.8), where); showPrint(c, where); if (IC.onPrint) IC.onPrint(c, where);/* (the polaroid's own store and its film: tools/camera.js) */ } catch (e) { console.warn('[instantcam]', e); } }
function showPrint(c, where) { const p = document.createElement('div'); p.className = 'icprint'; p.innerHTML = `<div class="icp-img"></div><div class="icp-milk"></div><div class="icp-cap"></div>`;
  p.querySelector('.icp-img').appendChild(c); p.querySelector('.icp-img').appendChild(p.querySelector('.icp-milk')); p.querySelector('.icp-cap').textContent = where || '';
  p.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); e.stopPropagation(); if (IC.st === 'print') look(); else if (IC.st === 'big') lower(); });
  document.body.appendChild(p); IC.print = p; IC.st = 'print'; hints();
  setTimeout(() => { if (IC.print !== p) return; whirr(); p.classList.add('out'); }, 260);
  setTimeout(() => { if (IC.print === p) p.classList.add('dev'); }, 1100); }
function tuck() { const p = IC.print; if (!p) return; IC.print = null; p.classList.remove('big'); p.classList.add('tuck'); setTimeout(() => p.remove(), 650); }
function look() { const p = IC.print; if (!p) return; const r = p.getBoundingClientRect(); p.style.setProperty('--k', Math.min(innerHeight * 0.82 / r.height, innerWidth * 0.86 / r.width).toFixed(3)); p.classList.add('big', 'dev'); IC.st = 'big'; hints(); ck(0.06, 2400); }

// ---------------------------------------------------------------- up and down
export function raise() {
  if (IC.st !== 'off' || !camOwned()) return false; if (S.scope) return false;
  IC.from.p.copy(camera.position); IC.from.q.copy(camera.quaternion); IC.from.fov = camera.fov; IC.u = 0; IC.t = 0; IC.st = 'raise'; IC.p0 = S.camPitch ?? 0.28;
  if (D.head && D.root) { D.root.updateMatrixWorld(true); D.head.getWorldPosition(_v); const fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw); IC.eyeH = clamp(_v.y - dog.pos.y + 0.03, 0.25, 0.9); IC.eyeF = clamp((_v.x - dog.pos.x) * fx + (_v.z - dog.pos.z) * fz, 0.05, 0.5); }
  document.body.classList.add('icamon'); S.camPOV = true; S.camHold = true; S.camFov = IC.fov; S.camEase = 0; if (S.camYP) S.camYP(null, 0.06);/* (level, a touch down: the follow camera's pitch is kept for the way back) */
  IC.mv = IC.mvy = IC.ox = IC.oy = 0; hints(); ck(0.08, 1800); return true; }
export function lower() {
  if (IC.st === 'off') return; tuck(); el.classList.remove('on'); if (IC.snap) { IC.snap = null; S.snapPending = false; camera.clearViewOffset(); }
  IC.st = 'off'; document.body.classList.remove('icamon'); S.camPOV = false; S.camHold = false; S.camEase = 0.55; if (S.camYP) S.camYP(null, IC.p0); if (D.root) D.root.visible = true; }
export function toggleCamera(v) { const want = v === undefined ? IC.st === 'off' : v; if (want) raise(); else lower(); return IC.st !== 'off'; }

/* main.js, every frame, before the follow camera: true while this has the camera */
const _f = new THREE.Vector3(), _e = new THREE.Vector3(), _lq = new THREE.Quaternion(), _lm = new THREE.Matrix4();
function frame(cam, dt, yaw, pitch) {
  buildDesk(); buildCarry(); const own = camOwned();
  if (IC.desk) IC.desk.visible = !own; if (IC.carry) IC.carry.visible = own;
  if (IC.grab > 0 && (IC.grab -= dt) <= 0) takeIt();
  if (IC.snapT > 0) IC.snapT -= dt;
  if (IC.st === 'off') return false;
  if (!document.body.classList.contains('playing')) { lower(); return false; }
  IC.t += dt; if (IC.st === 'raise') { IC.u = Math.min(1, IC.t / 0.5); if (IC.u >= 0.55) el.classList.add('on'); if (IC.u >= 1) IC.st = 'aim'; }
  // where her eye is, along the look: the lens just in front of it, never through a wall
  const cp = Math.cos(pitch); _f.set(-Math.sin(yaw) * cp, -Math.sin(pitch), -Math.cos(yaw) * cp);
  _e.set(dog.pos.x, (dog.ry ?? dog.pos.y) + IC.eyeH, dog.pos.z); let f = IC.eyeF;
  if (camColReady()) f = Math.min(f, Math.max(0, camClear(_e.x, _e.y, _e.z, _f.x, 0, _f.z, f + 0.12) - 0.12));
  for (let s = 0.04; s <= f; s += 0.04) if (solidAt(_e.x + _f.x * s, _e.z + _f.z * s, _e.y, 0.06)) { f = Math.max(0, s - 0.08); break; }
  _e.x += Math.sin(Math.atan2(_f.x, _f.z)) * f; _e.z += Math.cos(Math.atan2(_f.x, _f.z)) * f;
  const want = Math.atan2(_f.x, _f.z); dog.yaw += angDiff(dog.yaw, want) * (IC.st === 'raise' ? Math.min(1, dt * 8) : 1);
  _lm.lookAt(_v.set(0, 0, 0), _w.copy(_f), _up);/* (Matrix4.lookAt: the camera's -z towards the target) */ _lq.setFromRotationMatrix(_lm);
  const k = ease(IC.u); cam.position.lerpVectors(IC.from.p, _e, k); cam.quaternion.copy(IC.from.q).slerp(_lq, k);
  cam.fov = IC.st === 'raise' ? lerp(IC.from.fov, S.camFov, k) : damp(cam.fov, S.camFov, 10, dt); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (D.root) D.root.visible = IC.u < 0.72;/* (she's behind the lens now: not drawn, so nothing of her fills the view) */
  // the pane: a little lag as she turns (parallax), a breath
  IC.mv = damp(IC.mv, 0, 9, dt); IC.mvy = damp(IC.mvy, 0, 9, dt); IC.ox = damp(IC.ox, clamp(-IC.mv * 0.5, -16, 16), 10, dt); IC.oy = damp(IC.oy, clamp(-IC.mvy * 0.5, -12, 12), 10, dt);
  const br = Math.sin(IC.t * 1.4) * 1.6, tx = IC.ox, ty = IC.oy + br; if (Math.abs(tx - IC.wx) + Math.abs(ty - IC.wy) > 0.3) { IC.wx = tx; IC.wy = ty; win.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`; }
  if (IC.snap === 'pending') { cropOn(); IC.snap = 'drawn'; const prev = S.onFrame; S.onFrame = () => { if (prev) prev(); S.onFrame = prev; afterFrame(); }; }
  return true; }
S.instCam = frame;

// ---------------------------------------------------------------- input (capture: while it's up, its keys are its own)
const can = () => document.body.classList.contains('playing') && !S.cine && !window.__mikoFly && !S.menuOpen && !S.fly && !S.waking && !S.homeUI && !S.tvFocus && !(S.busy && S.busy());
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
  const k = e.code, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (IC.st === 'off') { if (k === 'KeyO' && !e.repeat && can() && camOwned()) { if (raise()) eat(); } else if (k === 'KeyO' && !e.repeat && can() && !camOwned()) tip('camera-not-yet', 'No camera yet', { ttl: 6 });/* (2026-12-13, the owner: learn-by-doing tips) the key was silent till then */ return; }
  if (S.menuOpen) return;
  if (k === 'Escape' || k === 'KeyC') { lower(); return eat(); }
  const useK = k === 'F16' || k === 'KeyG' && keyOf('tooluse') === keyOf('sleep');/* (2026-12-13, the owner: G, the tool key, snaps) */
  if (k === 'KeyO' || k === 'KeyT' || k === 'Space' || useK) { if (!e.repeat) { if (IC.st === 'big') lower(); else if (IC.st !== 'raise') snap(); } return eat(); }
  if (k === 'KeyX' || k === 'Enter') { if (!e.repeat) { if (IC.st === 'print') look(); else if (IC.st === 'big') lower(); } return eat(); }
  if (/^(Key[WASDQEFRGIJKLMNPBVZY]|Arrow|Shift|Tab|Digit)/.test(k)) eat();/* (she holds still: the other keys wait) */
}, true);
addEventListener('pointerdown', e => { if (IC.st === 'off' || S.menuOpen || e.pointerType !== 'mouse' || e.button !== 0) return;
  if (IC.st === 'aim') snap(); else if (IC.st === 'print') look(); else if (IC.st === 'big') lower(); }, true);
addEventListener('mousemove', e => { if (IC.st === 'aim' || IC.st === 'print') { IC.mv += e.movementX || 0; IC.mvy += e.movementY || 0; } });
addEventListener('wheel', e => { if (IC.st === 'aim' || IC.st === 'print') S.camFov = clamp(S.camFov * (1 + e.deltaY * 0.001), 26, 62); }, { passive: true });
try { window.__mikoCam = { IC, raise, lower, snap, look, owned: camOwned, take: takeIt }; } catch (e) {}/* (for tests) */
