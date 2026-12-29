// ============================================================================
//  The opening's two films (2026-12-29, the owner's brief, word for word in data/raw/alive_notes/OPENING_dec29.md), both in human vision with the drawn
//  people, thin black bars, nobody at the keys:
//  LEAVING     Miko asleep on the big bed, Mark and Emily whispering over her on their way out. Her eyes shut on it, and open as a dog's (onboard.js).
//  HOMECOMING  they come back from the Persian café. The door from where Miko stands, a dog's eyes, till the leftovers land on the counter: from there it
//              is human vision. The kitchen, the tea, the cookies, the couch, the TV; Miko falls asleep, sees only the edges of things a while (the
//              mouse looks round, the legs don't go), and wakes to them running out again for a camera.
//  Written as one long generator each: a line, a pause, a shot, somebody told to walk. homelife.js lends the two of them (STAGE, KIT: their walk round the
//  furniture, their seats, the kitchen's things), story.js the couch and the blanket (COUCH), dream.js her eyelids (DOZE).
//  Held Enter, Space or Esc skips. window.__mikoFilm for tests.
// ============================================================================
import { THREE, S, camera, setStyle, STYLES, renderer, glowTex } from './core.js';
import { APT } from './world.js';
import { dog, D } from './actors.js';
import { STAGE, KIT } from './homelife.js';
import { COUCH } from './story.js';
import { DOZE } from './dream.js';
import { holdPeople } from './peoplelook.js';
import { PIX, pixReady } from './chars2d.js';
import { tvSet, tvOn, doorSound } from './home.js';
import { LT, toggleCeiling } from './flatlights.js';
import { recPlay, sfx } from './audio.js';
import * as TH from './theme.js';

const B = document.body.classList, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ez = t => t * t * (3 - 2 * t), sm = (a, b, x) => ez(clamp((x - a) / (b - a), 0, 1));
const { PPL, SEAT, SPOT, PR, SND, W, angD, turn } = KIT, M = PPL.Mark, E = PPL.Emily;
export const HUMAN = STYLES.findIndex(s => /^HUMAN VISION/.test(s.name)), BARE = STYLES.findIndex(s => /^NO GLASSES/.test(s.name));

// ---------------------------------------------------------------- the frame: two thin bars, one line of talk low in the picture, the black
const css = document.createElement('style'); css.textContent = `
#film{position:fixed;inset:0;z-index:45;pointer-events:none;display:none}#film.on{display:block}
#film .lb{position:absolute;left:0;right:0;height:7.5vh;background:#000;transition:transform .9s cubic-bezier(.3,.8,.3,1)}
#film .lb.t{top:0;transform:translateY(-101%)}#film .lb.b{bottom:0;transform:translateY(101%)}#film.in .lb{transform:none}
#film .blk{position:absolute;inset:0;background:#000;opacity:0}
#film .say{position:absolute;left:0;right:0;bottom:calc(7.5vh + 26px);padding:0 8vw;text-align:center;opacity:0;transition:opacity .16s}
#film .say.on{opacity:1}
#film .say .w{display:block;margin-bottom:8px;font:600 10px/1 var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.28em;text-transform:uppercase;color:rgba(247,244,236,.82);text-shadow:0 0 3px rgba(10,10,14,.9),0 1px 6px rgba(10,10,14,.8)}
#film .say .t{display:inline-block;max-width:30em;font:italic 400 min(5.2vw,26px)/1.3 var(--ek-serif,Georgia,serif);color:#f7f4ec;text-wrap:balance;text-shadow:0 0 3px rgba(10,10,14,.9),0 0 10px rgba(10,10,14,.55),0 2px 18px rgba(10,10,14,.6)}
#filmstill{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;display:none}
#dogon{position:fixed;left:0;right:0;top:41%;z-index:46;pointer-events:none;text-align:center;opacity:0;transform:scale(.985);transition:opacity .5s ease,transform 1.6s ease;color:#ef6a35;font:700 min(7.4vw,38px)/1.1 var(--ek-sans,var(--mk-sans,sans-serif));letter-spacing:-.01em;text-shadow:0 1px 0 rgba(17,12,12,.55),0 2px 22px rgba(17,12,12,.75)}
#dogon.on{opacity:1;transform:none}
body.homecine>*:not(#c):not(#film):not(#filmstill):not(#dogon):not(#skiphold):not(#menu):not(#mainmenu):not(#limbo):not(svg):not(script):not(style){opacity:0!important;pointer-events:none!important;transition:opacity .35s}
@media (prefers-reduced-motion:reduce){#film .lb,#dogon{transition:none}}`; document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'film'; el.innerHTML = '<div class="blk"></div><div class="lb t"></div><div class="lb b"></div><div class="say" role="status" aria-live="polite"><span class="w"></span><span class="t"></span></div>'; document.body.appendChild(el);
const blkEl = el.querySelector('.blk'), sayEl = el.querySelector('.say'), still = document.createElement('canvas'); still.id = 'filmstill'; document.body.appendChild(still);
const dogEl = document.createElement('div'); dogEl.id = 'dogon'; dogEl.setAttribute('role', 'status'); document.body.appendChild(dogEl);

const F = { on: false, name: '', co: null, t: 0, shot: null, st: 0, mk: '', mkAt: null, hear: null, couch: false, laid: false, skip: -1, done: null, black: 0, blackTo: 0, blackT: 0.4, lines: 0, ready: false, lamps: null, lit: [], free: false, log: [] };
export const filmOn = () => F.on;
let CAFE = 'the Persian café'; if (!S.publicNames) fetch('assets/home/cafe.json').then(r => r.ok ? r.json() : null).then(j => { if (j && j.name) CAFE = j.name; }).catch(() => {});/* (the real name only at home) */

// ---------------------------------------------------------------- the camera: a shot is a place and a thing looked at, both may move
const _p = new THREE.Vector3(), _l = new THREE.Vector3(), _q = new THREE.Vector3();
/* o: p, l the flat's [u, y, v] (l may be a function giving a world point); p2, l2 where they go over T s; fov, fov2; lag: how slowly it follows a moving thing */
function shot(o) { F.shot = o; F.st = 0; F.cut = true; }
const at = (a, out) => { if (typeof a === 'function') return out.copy(a()); W(a[0], a[1], a[2], out); return out; };
function filmCam(cam, dt) {
  const s = F.shot; if (!s) return; S.portalShut = !s.out;/* (the town is drawn only in the shots that have a window in them: a light film) */ if (D.root) D.root.visible = !s.pov; const k = s.T ? (s.lin ? clamp(F.st / s.T, 0, 1) : ez(clamp(F.st / s.T, 0, 1))) : 0; at(s.p, _p); if (s.p2) _p.lerp(at(s.p2, _q), k); at(s.l, _l); if (s.l2) _l.lerp(at(s.l2, _q), k);
  if (typeof s.l === 'function') { if (F.cut || !F.look) F.look = _l.clone(); else F.look.lerp(_l, 1 - Math.exp(-(s.lag || 5) * dt)); _l.copy(F.look); } else F.look = null; F.cut = false;
  const t = F.t, h = s.hand ?? 0.006; _p.x += Math.sin(t * 0.83) * h; _p.y += Math.sin(t * 1.27 + 1) * h * 0.8; _p.z += Math.sin(t * 0.71 + 2) * h;/* (held in a hand, barely) */
  cam.position.copy(_p); cam.lookAt(_l); const f = (s.fov || 42) + ((s.fov2 || s.fov || 42) - (s.fov || 42)) * k, asp = innerWidth / Math.max(1, innerHeight);
  cam.fov = asp >= 1.5 ? f : Math.min(88, 2 * Math.atan(Math.tan(f * PI / 360) * Math.min(1.9, 1.5 / asp)) * 180 / PI);/* (a tall window sees as much from side to side) */ cam.near = 0.05; cam.updateProjectionMatrix(); }
const headOf = p => () => { const y = p.seat ? 1.16 : 1.55; return p === E && F.laid ? COUCH.headAt('Emily') : W(p.u, p.y + y * (p.b ? p.b.s || 1 : 1), p.v, new THREE.Vector3()); };
const mikoHead = () => new THREE.Vector3(dog.pos.x, dog.pos.y + 0.3, dog.pos.z);

// ---------------------------------------------------------------- small words of the generators
function* wait(s) { let t = 0; while (t < s) t += yield; }
function* when(fn, max = 12) { let t = 0; while (!fn() && t < max) t += yield; }
/* a line: up as long as it takes to read, then the pause after it (gap). clip: what the body does with it; more: the next one comes on its heels */
function* say(p, text, o = {}) {
  const who = p === M ? 'Mark' : 'Emily', d = o.s ?? clamp(1.0 + text.length * 0.052, 1.55, 4.4); sayEl.querySelector('.w').textContent = who; sayEl.querySelector('.t').textContent = text; sayEl.classList.add('on'); F.lines++; F.log.push([+F.t.toFixed(1), who, text]);
  p.sayT = d * 0.88; p.sayClip = o.clip || null; p.said = F.t; yield* wait(d); sayEl.classList.remove('on'); yield* wait(o.gap ?? 0.5); }
/* somebody's own business, going on under the talk */
function act(p, gen) { if (p.co) { try { p.co.return(); } catch (e) {} } p.co = gen; p.busy = true; try { p.co.next(0); } catch (e) { console.warn('[film]', e); p.co = null; } }
const idle = p => !p.co;
/* along given points (the front door is off the map their feet know) */
function* stroll(p, pts, sp = 1.0, clip) { let v = 0, L = 0; { let a = [p.u, p.v]; for (const q of pts) { L += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; } }
  for (const [u, vv] of pts) for (;;) { const dt = yield, du = u - p.u, dv = vv - p.v, d = Math.hypot(du, dv); if (d < 0.03) break; v = Math.min(sp, v + dt * 2.2, 0.25 + L * 2); const st = Math.min(d, v * dt); p.u += du / d * st; p.v += dv / d * st; L -= st; p.a = turn(p.a, Math.atan2(du, dv), dt * 6);
    p.moving = true; p.clip = clip || (p.carry === 'cup' ? 'walkCup' : p.carry === 'plate' ? 'cartPush' : 'walk'); p.rate = v / 1.15; p.stepT = (p.stepT || 0) - dt; if (p.stepT <= 0) { p.stepT = 0.52 / Math.max(0.4, v); SND.step(p.u, p.v); } }
  p.moving = false; p.clip = 'idle'; p.rate = 1; }
const toward = (p, u, v) => Math.atan2(u - p.u, v - p.v);
function put(p, u, v, a, clip = 'idle') { p.co = null; p.seat = null; p.u = u; p.v = v; p.y = 0; p.a = a; p.look = 0; p.clip = clip; p.rate = 1; p.reset = true; p.moving = false; p.on = true; }
function seatIn(p, S0, clip = 'sit') { p.co = null; p.seat = S0; p.u = S0.u; p.v = S0.v; p.y = S0.y || 0; p.a = S0.a; p.look = 0; p.clip = clip; p.rate = 1; p.reset = true; p.moving = false; p.on = true; }
function miko(pose, u, v, fu, fv, y = 0) { F.mk = pose; if (u !== undefined) { COUCH.placeMiko(u, v, fu, fv, y); dog.sit = pose === 'sit' ? 1 : 0; dog.curl = pose === 'curl' ? 1 : 0; dog.lie = 0; dog.ry = dog.pos.y; F.mkAt = dog.pos.clone(); } }
const black = (to, s = 0.4) => { F.blackTo = to; F.blackT = Math.max(0.01, s); };

// ---------------------------------------------------------------- their things: the bag of leftovers, the pan and its cookies, the plate, the remote, the kettle's place
const TH3 = { built: false };
const LM = c => new THREE.MeshLambertMaterial({ color: c });
function things() {
  if (TH3.built || !APT.group) return; TH3.built = true; const g = new THREE.Group(); g.name = 'filmthings'; APT.group.add(g); TH3.g = g;
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c79a63'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(110,72,34,.28)'; x.lineWidth = 1.5; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(8 + i * 14, 0); x.lineTo(5 + i * 14.6, 128); x.stroke(); }
    x.strokeStyle = '#8c3a2a'; x.lineWidth = 3.4; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; x.beginPath(); x.ellipse(64 + Math.cos(a) * 15, 62 + Math.sin(a) * 15, 10.5, 6, a, 0, PI * 2); x.stroke(); } x.beginPath(); x.arc(64, 62, 4, 0, PI * 2); x.stroke();/* (a flower, stamped on) */
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshLambertMaterial({ map: tx }), q = new THREE.Group(), bx = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.25, 0.14), m); bx.position.y = -0.24; q.add(bx);
    const hd = new THREE.TorusGeometry(0.05, 0.005, 5, 12, PI); for (const z of [-0.045, 0.045]) { const h = new THREE.Mesh(hd, LM(0xa87f4c)); h.position.set(0, -0.115, z); h.scale.y = 1.9; q.add(h); } q.visible = false; g.add(q); TH3.bag = q; }
  { const q = new THREE.Group(); q.add(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.014, 0.31), LM(0x34343a))); for (const [w, d, x, z] of [[0.44, 0.012, 0, 0.15], [0.44, 0.012, 0, -0.15], [0.012, 0.31, 0.214, 0], [0.012, 0.31, -0.214, 0]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), LM(0x3e3e45)); r.position.set(x, 0.008, z); q.add(r); }
    TH3.dough = LM(0xe9d2a4); TH3.baked = LM(0xc68a48); const chip = LM(0x4a2a18), ck = new THREE.SphereGeometry(0.046, 14, 8), cp = new THREE.SphereGeometry(0.0085, 5, 4); TH3.ck = [];
    for (let i = 0; i < 6; i++) { const c = new THREE.Group(), b = new THREE.Mesh(ck, TH3.dough); b.scale.set(0.78, 0.5, 0.78); c.add(b); for (let k = 0; k < 6; k++) { const a = k * 2.4 + i, r = 0.011 * Math.sqrt(k + 0.4) * 1.2, h = new THREE.Mesh(cp, chip); h.position.set(Math.cos(a) * r, 0.0185, Math.sin(a) * r); h.scale.y = 0.6; c.add(h); } c.position.set(-0.135 + (i % 3) * 0.135, 0.018, i < 3 ? -0.068 : 0.068); c.rotation.y = i * 1.7; c.visible = false; q.add(c); TH3.ck.push(c); }
    q.visible = false; g.add(q); TH3.pan = q; }
  { const q = new THREE.Group(), pl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.085, 0.016, 24), LM(0xf4f2ee)); q.add(pl); const chip = LM(0x4a2a18), cp = new THREE.SphereGeometry(0.0095, 5, 4); for (const [x, y, z, a] of [[-0.036, 0.018, 0.012, 0], [0.04, 0.026, -0.014, 0.16]]) { const c = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 8), TH3.baked); b.scale.y = 0.26; c.add(b); for (let k = 0; k < 8; k++) { const t = k * 2.4, r = 0.015 * Math.sqrt(k + 0.3), h = new THREE.Mesh(cp, chip); h.position.set(Math.cos(t) * r, 0.0155, Math.sin(t) * r); h.scale.y = 0.6; c.add(h); } c.position.set(x, y, z); c.rotation.z = a; q.add(c); } q.visible = false; g.add(q); TH3.plate = q; }
  { const q = new THREE.Group(); q.add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.018, 0.15), LM(0x1c1c20))); const r = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.012), LM(0xc8382a)); r.position.set(0, 0.011, -0.055); q.add(r); q.visible = false; g.add(q); TH3.remote = q; }
  { const m = new THREE.SpriteMaterial({ map: glowTex, color: 0xdcecff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), q = new THREE.Sprite(m); q.scale.setScalar(2.1); q.visible = false; g.add(q); TH3.cold = q; }/* (the fridge's light on the room) */
  g.traverse(o => { o.userData.noFig = true; }); }
const setAt = (o, u, y, v, ry = 0) => { o.position.set(u, (APT.fy || 0) + y, v); o.rotation.set(0, ry, 0); o.visible = true; };
const _h = new THREE.Vector3();
/* once the two are drawn: what is in their hands goes where the hands are */
function inHands() {
  const hand = (p, o, i, dy, ry) => { p.b.hand(i, _h); APT.group.worldToLocal(_h); o.position.copy(_h); o.position.y += dy; o.rotation.set(0, p.a + p.look + ry, 0); o.visible = true; };
  if (E.carry === 'bag') hand(E, TH3.bag, 0, -0.02, 0); else if (!F.bagDown) TH3.bag.visible = false;
  if (M.carry === 'plate') { M.b.hand(0, _h); const x = _h.x, y = _h.y, z = _h.z; M.b.hand(1, _h); _h.set((_h.x + x) / 2, (_h.y + y) / 2, (_h.z + z) / 2); APT.group.worldToLocal(_h); const o = TH3.plate, a = M.a + M.look; o.position.set(_h.x + Math.sin(a) * 0.06, _h.y + 0.03, _h.z + Math.cos(a) * 0.06); o.rotation.set(0, a, 0); o.visible = true; }/* (in both hands, before him) */
  if (M.carry === 'remote') hand(M, TH3.remote, 1, 0.02, PI / 2); else TH3.remote.visible = false;
  const f = PR.fridge; if (f && TH3.cold) { const k = clamp(f.a, 0, 1); TH3.cold.visible = k > 0.02; if (k > 0.02) { W(4.67, 1.35, 2.5, _h); APT.group.worldToLocal(_h); TH3.cold.position.copy(_h); TH3.cold.material.opacity = 0.42 * k; } } }

// ---------------------------------------------------------------- the two of them, drawn
function drawP(p, dt) {
  const b = p.b; if (!b || !b.ready) return; if (!p.on) { if (p.vis) { b.hide(); b.lookAt = null; b.mood = undefined; p.vis = false; } return; }
  p.sayT = Math.max(0, (p.sayT || 0) - dt); const talk = p.sayT > 0 && !p.moving, clip = talk ? p.sayClip || (p.seat ? p.clip === 'sitSip' || p.clip === 'sit' || p.clip === 'sitNod' || p.clip === 'sitEat' ? 'sitTalk' : 'sitTalk' : p.work ? p.clip : p.carry === 'cup' ? 'idleCup' : 'talk') : p.clip;
  if (p.reset) { b.play(p.clip, 0, p.rate, true); p.reset = false; } b.play(clip, dt, talk ? 1 : p.rate); if (b.fl) b.fl.flags = 0;
  /* turned to whoever they talk with: the shoulders when seated, round when standing (unless their hands are busy) */
  const q = p === M ? E : M; let want = 0; const g = p.gaze; if (g && !p.moving) { const [gu, gv] = g === 'miko' ? APT.toLocal(dog.pos.x, dog.pos.z) : g === 'other' ? [q.u, q.v] : g, a = angD(p.a, toward(p, gu, gv)), lim = p.seat ? 0.9 : p.work && !talk ? 0.25 : 2.6; want = clamp(a, -lim, lim); }
  p.look += (want - p.look) * Math.min(1, dt * (p.seat ? 3 : 5)); const e = p.eye || (p.eye = new THREE.Vector3());
  b.lookAt = g === 'miko' ? e.set(dog.pos.x, dog.pos.y + 0.3, dog.pos.z) : g === 'other' && q.on ? e.copy(headOf(q)()) : Array.isArray(g) ? W(g[0], g[2] ?? 1.3, g[1], e) : null; b.mood = p.mood; b.pull = F.couch && p.seat ? p === M ? 0.9 : 0.2 : 0;/* (as the ending has them: his far leg out of the sofa) */
  W(p.u, p.y, p.v, _p); b.show(_p.x, _p.y, _p.z, p.a + APT.group.rotation.y + p.look, camera.position.distanceTo(_p), 0, 0); if (b.fl) b.fl.flags = 0; p.vis = true; }

// ---------------------------------------------------------------- every frame (homelife.js STAGE)
function tick(dt, ready) {
  if (!F.on) return; F.ready = ready; things();
  if (F.black !== F.blackTo) { const d = dt / F.blackT; F.black += clamp(F.blackTo - F.black, -d, d); blkEl.style.opacity = ez(F.black).toFixed(3); }
  if (dt <= 0 || S.filmHold) return;/* (the loading paper is still up) */ if (!ready && F.t === 0 && STAGE.wait < 12) return;/* (the dark holds till they can be drawn) */
  F.t += dt; F.st += dt; STILL.step(dt);
  if (F.skip < 0 && F.t > 1 && COUCH.holdStep(dt)) { F.skip = 0; black(1, 0.35); try { sfx('click'); } catch (e) {} } if (F.skip >= 0) { F.skip += dt; if (F.skip > 0.42) { end(true); return; } }
  if (!ready) { end(true); return; }
  for (const p of [M, E]) if (p.co) { let r; try { r = p.co.next(dt); } catch (e) { console.warn('[film]', e); r = { done: true }; } if (r.done) p.co = null; }
  if (F.skip < 0 && F.co) { let r; try { r = F.co.next(dt); } catch (e) { console.warn('[film]', F.name, e); r = { done: true }; } if (r.done) { F.co = null; end(false); return; } }
  if (D.glasses) D.glasses.visible = false;/* (she hasn't found them yet) */
  /* Miko: held to her pose, her head on whoever talks */
  dog.idleT = 0; dog.sitReq = F.mk === 'sit'; dog.curlWant = F.mk === 'curl'; if (F.mk !== 'curl' && F.mk !== 'free') { const w = F.hear || (M.said > (E.said || 0) ? M : E), h = Array.isArray(w) ? w : [w.u, w.v]; if (F.hear !== false && (w.on || Array.isArray(w))) { W(h[0], 0, h[1], _h); dog.hearT = 0.4; dog.hearX = _h.x; dog.hearZ = _h.z; } }
  if (F.couch) { for (const p of [M, E]) { p.sayT = Math.max(0, (p.sayT || 0) - dt); p.vis = true; if (p.b) { p.b.mood = p.mood; const g = p.gaze; p.b.lookAt = g === 'miko' ? mikoHead() : g === 'tv' ? W(3.9, 1.0, 8.0, new THREE.Vector3()) : g === 'other' ? COUCH.headAt(p === M ? 'Emily' : 'Mark') : null; } }
    COUCH.seat(dt, w => { const p = PPL[w]; return p.sayT > 0 ? p.sayClip || 'sitTalk' : p.clip; }); }
  else { drawP(M, dt); drawP(E, dt); }
  inHands(); }
function keys(e) { if (S.menuOpen || B.contains('menuon') || B.contains('pausemenu')) return false; if (F.free && /^(Arrow|Key[WASD])/.test(e.code)) return true; if (F.t > 1 && F.skip < 0) COUCH.holdDown(e, false); return e.code !== 'Escape'; }

function roll(name, gen, done) {
  if (F.on) return false; Object.assign(F, { on: true, name, co: gen, t: 0, st: 0, shot: null, mk: 'stand', hear: null, couch: false, laid: false, skip: -1, done, lines: 0, free: false, bagDown: false, log: [], cut: true }); COUCH.holdUp();
  for (const p of [M, E]) { p.co = null; p.on = false; p.seat = null; p.carry = null; p.gaze = null; p.mood = undefined; p.sayT = 0; p.said = 0; p.work = false; p.look = 0; p.react = 0; }
  S.waking = true; S.noKeys = true; S.auto = null; S.keyGate = keys; S.camOverride = filmCam; B.add('homecine'); el.classList.add('on'); requestAnimationFrame(() => el.classList.add('in'));
  STAGE.tick = tick; STAGE.wait = 0; STAGE.on = true; return true; }
/* over, by itself or skipped: everything as the game wants it; done(skipped) says what comes next */
function end(skipped) {
  if (!F.on) return; F.on = false; try { F.co && F.co.return(); } catch (e) {} F.co = null; for (const p of [M, E]) { if (p.co) try { p.co.return(); } catch (e) {} p.co = null; p.on = false; p.seat = null; p.carry = null; p.gaze = null; p.mood = undefined; if (p.b) p.b.noLegs = false; }
  COUCH.blanket(false); STAGE.on = false; S.doorWant = undefined; S.waking = false; S.noKeys = false; S.keyGate = null; if (S.camOverride === filmCam) S.camOverride = null; S.portalShut = false; if (D.root) D.root.visible = true; sayEl.classList.remove('on'); COUCH.holdUp(); DOZE.on = false; DOZE.blur = DOZE.lid = DOZE.dim = DOZE.black = DOZE.line = 0; wet(0);
  if (TH3.built) for (const k of ['bag', 'pan', 'plate', 'remote', 'cold']) TH3[k].visible = false; if (PR.fridge) PR.fridge.want = 0; if (PR.ovenGlow) PR.ovenGlow.visible = false; if (PR.kettle) { PR.kettle.position.x = 6.34; PR.kettle.position.z = 1.98; } KIT.LIVE.kettle = false; KIT.LIVE.oven = false; if (F.loop) { F.loop.stop(); F.loop = null; } for (const m of PR.mug || []) m.visible = false;
  lampsAsWere(); dog.sitReq = false; dog.curlWant = false; F.mk = '';
  el.classList.remove('in'); B.remove('homecine'); setTimeout(() => { if (!F.on) el.classList.remove('on'); }, 950); const d = F.done; F.done = null; if (d) try { d(skipped); } catch (e) { console.warn('[film] after', e); }
  F.blackTo = 0; F.blackT = 0.7; if (F.black > 0) { const iv = setInterval(() => { if (F.on) return clearInterval(iv); F.black = Math.max(0, F.black - 0.05); blkEl.style.opacity = ez(F.black).toFixed(3); if (F.black <= 0) clearInterval(iv); }, 35); } }

// ---------------------------------------------------------------- from one pair of eyes to the other: the last picture kept, and worn away from a point outward
const STILL = { on: false, t: 0, T: 1, x: 0, y: 0, r: 1, ask: null,
  /* fn is run right after the picture is taken; T s to wear it away */
  take(fn, T = 1.1, from) { this.ask = { fn, T, from }; const prev = S.onFrame; S.onFrame = () => { if (prev) prev(); S.onFrame = prev; const a = this.ask; if (!a) return; this.ask = null;
      try { const s = renderer.domElement; still.width = s.width; still.height = s.height; still.getContext('2d').drawImage(s, 0, 0); } catch (e) {} const w = innerWidth, h = innerHeight; let x = w / 2, y = h * 0.6; if (a.from) { _q.copy(a.from()).project(camera); if (_q.z < 1 && Math.abs(_q.x) < 1 && Math.abs(_q.y) < 1) { x = (_q.x * 0.5 + 0.5) * w; y = (0.5 - _q.y * 0.5) * h; } }
      Object.assign(this, { on: true, t: 0, T: a.T, x, y, r: Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 140 }); this.mask(0); still.style.display = 'block'; a.fn(); }; },
  mask(k) { const r = this.r * Math.pow(k, 1.35), f = 60 + r * 0.2; still.style.webkitMaskImage = still.style.maskImage = `radial-gradient(circle at ${this.x.toFixed(0)}px ${this.y.toFixed(0)}px,transparent ${r.toFixed(0)}px,#000 ${(r + f).toFixed(0)}px)`; },
  step(dt) { if (!this.on) return; this.t += dt; const k = clamp(this.t / this.T, 0, 1); this.mask(k); if (k >= 1) { this.on = false; still.style.display = 'none'; still.width = still.height = 1; } } };
function eyes(human) { setStyle(human ? HUMAN : BARE); document.documentElement.dataset.skin = human ? 'night' : document.documentElement.dataset.skin; holdPeople(human ? 'drawn' : null); }

// ---------------------------------------------------------------- the lamps down for the TV, and as they were after
/* a ceiling light on as they come in (put back at the end; nothing saved) */
function lampOn(ids) { for (const id of ids) { const f = LT.byId[id]; if (!f || f.on) continue; F.lit.push([f, f.on, f.lvl]); f.on = true; if (f.lvl < 0.05) f.lvl = 0.85; } LT.dirty = true; try { SND.click(3.4, 2.6); } catch (e) {} }
function lampsDown() { if (F.lamps || !LT.built) return; F.lamps = []; for (const f of LT.fx) if (f.on && f.lvl > 0.02) { F.lamps.push(f); f.on = false; } LT.dirty = true; try { SND.click(6.4, 7.4); } catch (e) {} }
function lampsBack() { if (!F.lamps) return; for (const f of F.lamps) f.on = true; F.lamps = null; LT.dirty = true; }
function lampsAsWere() { lampsBack(); for (const [f, on, l] of F.lit) { f.on = on; f.lvl = l; } F.lit = []; LT.dirty = true; }
/* the TV as she drifts off: more and more of the room in it, less and less of the words */
function wet(k) { try { if (S.tvWet) S.tvWet(k); } catch (e) {} }
const tv = (on, ch) => { try { tvSet(1, on, ch); } catch (e) { console.warn('[film] tv', e); } };
const shut = () => { try { doorSound(); } catch (e) {} };
function jingle() { try { sfx('jingle'); } catch (e) {} }

// ============================================================================ LEAVING
/* Miko asleep in the middle of the big bed. The two of them at its foot, coats on */
function* leavingFilm() {
  black(1, 0.01); F.black = 1; blkEl.style.opacity = 1; miko('curl', 1.5, 7.0, 2.5, 7.55, 0.56); F.hear = false;
  put(E, 2.62, 6.62, -PI / 2); put(M, 2.74, 7.3, -PI / 2); E.gaze = M.gaze = 'miko'; E.mood = M.mood = 2;
  shot({ p: [2.02, 0.98, 7.86], p2: [2.0, 0.95, 7.68], l: [1.5, 0.66, 7.02], T: 5.5, fov: 40, fov2: 36 }); yield* wait(0.8); black(0, 1.3); yield* wait(2.6);
  yield* say(E, "She's out cold", { clip: 'idle', gap: 0.7 });
  shot({ p: [0.72, 1.12, 7.5], p2: [0.82, 1.14, 7.42], l: [2.6, 1.28, 6.95], T: 7, fov: 46 }); yield* wait(0.5);
  yield* say(M, 'Look at her little feet', { clip: 'point', gap: 0.35 }); E.gaze = 'other';
  yield* say(E, "Mark. We're late", { gap: 0.4 });
  act(M, (function* () { yield* stroll(M, [[2.42, 7.12]], 0.6); M.clip = 'pat'; yield* wait(2.4); M.clip = 'idle'; })());
  yield* say(M, 'One kiss', { clip: 'pat', gap: 0.9 }); E.gaze = 'miko';
  shot({ p: [1.02, 0.9, 6.2], p2: [1.0, 0.92, 6.12], l: [1.62, 0.7, 7.05], T: 4, fov: 42 }); yield* wait(1.3); E.gaze = 'other';
  shot({ p: [0.9, 1.0, 7.75], p2: [0.95, 1.02, 7.72], l: headOf(E), T: 6, fov: 44, lag: 2.5 });
  yield* say(E, 'Did you leave her the note?', { gap: 0.3 }); M.gaze = 'other';
  act(E, stroll(E, [[2.72, 6.0], [2.9, 5.2], [3.3, 4.9], [4.1, 4.86]], 0.8)); yield* wait(0.5);
  act(M, stroll(M, [[2.7, 6.3], [2.86, 5.3], [3.3, 4.94], [4.1, 4.9]], 0.85));
  yield* say(M, "It's on the fridge", { gap: 1.2 });
  shot({ p: [2.2, 0.86, 7.35], p2: [2.08, 0.84, 7.28], l: [1.5, 0.68, 7.02], T: 5, fov: 36, fov2: 33 }); yield* wait(1.1); SND.latch(2.9, 0.2); shut(); yield* wait(1.0);
  /* her eyes: the lids come down on their world */
  DOZE.on = true; let t = 0; while (t < 1.5) { t += yield; DOZE.lid = sm(0, 1.4, t); DOZE.dim = 0.5 * sm(0, 1.2, t); } F.black = 1; F.blackTo = 1; blkEl.style.opacity = 1; yield* wait(0.25); }
/* next(skipped): the picture is black, her own eyes on, ready for the waking */
export function leaving(next) {
  pixReady(); setStyle(HUMAN); holdPeople('drawn'); blkEl.style.opacity = 1; F.black = F.blackTo = 1; TH.start();
  return roll('leaving', leavingFilm(), sk => { eyes(false); F.black = 1; blkEl.style.opacity = 1; next(sk); }); }

// ============================================================================ HOMECOMING
/* Emily at the dining table, from over its other end, the candle between */
const AT_E = { p: [5.98, 1.28, 4.42], p2: [5.92, 1.27, 4.48], l: [5.26, 1.07, 5.34], T: 9, fov: 36, out: 1 };
function* homecomingFilm() {
  miko('stand'); TH.soft(); tv(false);
  /* keys in the door: her head comes up. Still her own eyes, the camera where the player had it */
  const c0 = camera.position.clone(), l0 = camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(2).add(c0), f0 = camera.fov; F.hear = [2.95, 0.1];
  S.camOverride = (cam, dt) => { cam.position.copy(c0); cam.lookAt(l0); cam.fov = f0; cam.updateProjectionMatrix(); }; jingle(); yield* wait(1.0); SND.latch(2.9, 0.1); yield* wait(0.5); S.camOverride = filmCam;
  miko('stand', 2.98, 3.02, 2.9, 0.2); lampOn(['entC']); put(E, 2.72, -1.35, 0); E.carry = 'bag'; put(M, 3.05, -1.9, 0); E.gaze = M.gaze = 'miko'; E.mood = M.mood = 2; F.hear = null;
  shot({ p: [3.02, 0.5, 2.98], p2: [3.0, 0.53, 2.84], l: [2.92, 1.16, 0], T: 5, fov: 60, hand: 0.014, pov: 1 }); yield* wait(0.5); S.doorWant = true; shut(); yield* wait(0.7);
  act(E, stroll(E, [[2.68, 0.2], [2.62, 1.12]], 1.05)); yield* wait(0.35); act(M, stroll(M, [[3.12, 0.1], [3.24, 0.72]], 1.0));
  yield* say(M, 'MIKO!', { gap: 0.15, s: 1.3 }); yield* say(E, 'Baby monkey!', { gap: 0.5, s: 1.6, clip: 'wave' }); S.doorWant = false;
  yield* when(() => idle(E) && idle(M), 3); shot({ p: [3.0, 0.53, 2.84], l: headOf(M), lag: 2.4, fov: 58, hand: 0.014, pov: 1 }); F.cut = false; F.look = W(2.92, 1.16, 0, new THREE.Vector3());
  yield* say(M, "There she is. There's my girl", { clip: 'wave', gap: 0.35 });
  F.shot.l = headOf(E); yield* say(E, 'Hi Iggy. Did you sleep the whole time?', { clip: 'talk', gap: 0.3 });
  act(E, stroll(E, [[2.75, 1.75], [3.6, 2.5], [4.5, 2.95], [5.7, 2.72]], 1.1)); yield* wait(1.5); act(M, stroll(M, [[3.24, 1.7], [3.72, 2.6], [4.32, 2.82]], 0.95)); yield* when(() => E.u > 3.5, 5); lampOn(['kitC']);
  miko('stand', 4.3, 4.02, 5.3, 2.7); shot({ p: [4.32, 0.52, 3.96], p2: [4.36, 0.54, 3.9], T: 5, l: headOf(E), lag: 4, fov: 58, hand: 0.014, pov: 1 });
  yield* when(() => idle(E), 6); E.a = PI; E.clip = 'lift'; yield* wait(0.4);
  /* the food lands on the counter, and the picture is a person's */
  const land = () => { E.carry = null; F.bagDown = true; setAt(TH3.bag, 5.36, 1.285, 1.98, 0.25); SND.plate(5.4, 2.0); try { recPlay('paper', { vol: 0.12, vary: 0.05 }); } catch (e) {} };
  let sw = false; STILL.take(() => { sw = true; eyes(true); land(); shot({ p: [4.94, 1.36, 4.52], p2: [4.96, 1.36, 4.36], l: [5.02, 1.24, 2.6], T: 9, fov: 44 }); }, 1.25, () => W(5.36, 1.05, 1.98, new THREE.Vector3())); yield* when(() => sw, 1.5); if (!sw) { eyes(true); land(); }
  miko('sit', 4.5, 5.0, 5.0, 3.2); E.work = true; E.clip = 'wipe'; M.gaze = 'other'; E.gaze = null; E.mood = M.mood = undefined; yield* when(() => idle(M), 4); M.a = PI / 2; yield* wait(1.2);
  yield* say(E, 'Careful, the rice is in there', { gap: 0.35 }); yield* say(M, 'The crispy part?', { gap: 0.3 }); E.gaze = 'other';
  shot({ p: [4.92, 1.42, 3.92], p2: [4.98, 1.42, 3.86], l: [5.7, 1.4, 2.7], T: 5, fov: 34 }); yield* say(E, 'I saved you one piece', { gap: 0.55 });
  shot({ p: [5.22, 1.42, 3.98], p2: [5.16, 1.42, 3.9], l: [4.36, 1.42, 2.8], T: 8, fov: 36 }); yield* say(M, "One piece. I'm a king", { clip: 'laugh', gap: 0.9 });
  /* Emily is already on to the tea */
  E.work = false; act(E, (function* () { yield* KIT.go(E, SPOT.kettle.u, SPOT.kettle.v, { a: PI }); yield* KIT.hold(E, 'lift', 0.7); SND.click(6.34, 1.98); KIT.LIVE.kettle = true; F.loop = KIT.loopSnd(6.34, 1.98, 300, 1500, 9, 0.05, 'bandpass', 'kettle'); E.clip = 'hips'; })());
  yield* say(M, 'That place smells so good, Em', { clip: 'talk2', gap: 0.35 }); yield* say(E, 'And the music', { gap: 0.4 });
  shot({ p: [4.6, 1.46, 4.62], p2: [4.68, 1.45, 4.46], l: [5.12, 1.26, 2.8], T: 14, fov: 45 });
  yield* say(M, 'And he remembered my order', { clip: 'point', gap: 0.35 }); yield* say(E, 'He remembers everybody', { gap: 0.6 }); yield* say(M, 'I love that man', { clip: 'hips', gap: 0.4 }); yield* say(E, 'I know. You told him', { gap: 0.55 }); yield* say(M, 'I told him?', { gap: 0.3 });
  shot({ p: [4.98, 1.46, 3.2], p2: [5.06, 1.46, 3.16], l: [6.2, 1.38, 2.62], T: 5, fov: 38 }); yield* say(E, 'Twice', { clip: 'laugh', gap: 0.8, s: 1.5 });
  /* the cup, and she goes and sits with it */
  if (F.loop) { F.loop.stop(); F.loop = null; } KIT.LIVE.kettle = false; shot({ p: [5.35, 1.36, 2.98], p2: [5.42, 1.36, 2.94], l: [6.2, 1.12, 2.2], T: 4, fov: 42 }); E.gaze = null; SND.pour(6.2, 2.0, 1.6); E.carry = 'cup'; E.clip = 'idleCup'; M.clip = 'idle'; yield* wait(2.0);
  if (PR.kettle) { PR.kettle.position.x = 6.78; PR.kettle.position.z = 1.86; }
  miko('sit', 5.42, 8.12, 5.45, 4.6, 0.46);/* (the free end of the coffee table: the chess board has the other) */ lampOn(['dinC']); shot({ p: [4.72, 1.24, 9.3], p2: [4.8, 1.2, 9.1], l: [5.56, 0.92, 4.7], T: 12, fov: 44 });
  act(E, KIT.sitDown(E, SEAT.dineE, 'sitSip')); act(M, (function* () { yield* wait(1.4); yield* KIT.go(M, 5.4, 2.74, { a: 0 }); M.clip = 'idle'; })()); M.gaze = 'other'; yield* when(() => idle(E), 9); E.carry = null; yield* wait(0.8);
  yield* say(M, 'Do you want cookies?', { gap: 0.4 }); shot(AT_E); E.gaze = 'other'; yield* say(E, 'Right now?', { gap: 0.3 });
  yield* say(M, 'Right now', { gap: 0.45 }); yield* say(E, 'Yes please', { clip: 'sitLaugh', gap: 0.6 }); E.clip = 'sitSip';
  /* the fridge: its light, the one door Miko can't open */
  shot({ p: [6.36, 1.44, 3.28], p2: [6.24, 1.43, 3.26], l: [4.8, 1.32, 2.52], T: 7, fov: 38 }); act(M, (function* () { M.gaze = null; yield* KIT.go(M, SPOT.fridge.u, SPOT.fridge.v, { a: PI }); M.work = true; yield* KIT.hold(M, 'lift', 0.5); PR.fridge.want = 1; SND.fridgeOpen(4.6, 2.3); M.clip = 'hips'; })());
  yield* when(() => idle(M), 6); yield* wait(1.3); yield* say(M, 'Okay who ate the dough', { clip: 'hips', gap: 0.7 });
  shot(AT_E); E.gaze = null; yield* wait(1.1); yield* say(E, 'Look behind the milk', { clip: 'sitNod', gap: 0.4 }); E.gaze = 'other';
  shot({ p: [6.2, 1.43, 3.26], p2: [6.1, 1.42, 3.24], l: [4.8, 1.32, 2.52], T: 6, fov: 36 }); M.clip = 'lift'; yield* say(M, "There's a second dough?", { clip: 'lift', gap: 0.25 }); yield* say(E, "There's always a second dough", { gap: 0.5 });
  PR.fridge.want = 0; SND.fridgeShut(4.6, 2.3); M.work = false; yield* wait(0.5);
  /* the pan out of the oven, up on top of it, the dough on it */
  act(M, (function* () { yield* KIT.go(M, SPOT.kettle.u, SPOT.kettle.v, { a: PI }); M.work = true; yield* KIT.hold(M, 'scoop', 1.3); SND.plate(6.2, 2.1); for (const c of TH3.ck) c.visible = false; setAt(TH3.pan, 6.2, 0.945, 1.95); TH3.pan.visible = true; for (const c of TH3.ck) { yield* KIT.hold(M, 'wipe', 1.15); c.visible = true; SND.bowl(6.2, 2.0); } M.clip = 'wipe'; yield* KIT.hold(M, 'wipe', 30); })());
  shot({ p: [5.0, 1.12, 3.2], p2: [5.06, 1.14, 3.16], l: [6.15, 0.82, 2.2], T: 5, fov: 42 }); yield* when(() => TH3.pan.visible, 6); yield* wait(0.5); shot({ p: [5.62, 1.56, 2.42], p2: [5.68, 1.52, 2.4], l: [6.18, 0.93, 1.99], T: 5, fov: 40 }); yield* wait(3.2); M.gaze = 'other';
  shot({ p: [6.04, 1.26, 9.36], p2: [6.0, 1.24, 9.2], l: [5.74, 0.96, 4.6], T: 12, fov: 42 });/* (Miko on the coffee table, the two of them past her) */
  yield* say(M, "Remember my cousin's girlfriend, from the wedding?", { clip: 'wipe', gap: 0.35 }); yield* say(E, 'With the tiny purse?', { gap: 0.3 }); yield* say(M, 'Yes! Her dog is famous now', { clip: 'talk2', gap: 0.35 });
  shot(AT_E); yield* say(E, 'Famous how?', { gap: 0.25 });
  shot({ p: [6.12, 1.3, 4.72], p2: [6.14, 1.32, 4.6], l: [6.16, 1.42, 2.7], T: 9, fov: 38 }); yield* say(M, 'TikTok. He wears a little hat and he sits there', { clip: 'talk', gap: 0.35 }); yield* say(E, "That's it?", { gap: 0.25 }); yield* say(M, "That's it. He paid for their couch", { clip: 'talk2', gap: 0.7 });
  shot({ p: [5.7, 0.9, 6.86], p2: [5.67, 0.88, 6.94], l: [5.42, 0.78, 8.12], T: 5, fov: 38, out: 1 }); E.gaze = 'miko'; F.hear = [5.2, 5.37]; dog.glance = 0.8; yield* wait(0.5); yield* say(E, 'Miko, get a hat', { gap: 1.0 }); F.hear = null;
  /* in they go */
  shot({ p: [4.98, 0.94, 3.24], p2: [5.06, 0.9, 3.18], l: [6.12, 0.62, 2.3], T: 6, fov: 42 }); act(M, (function* () { M.gaze = null; M.work = false; yield* stroll(M, [[6.62, 2.78]], 0.6); M.a = toward(M, 6.05, 2.2); M.work = true; yield* KIT.hold(M, 'scoop', 1.3); TH3.pan.visible = false; SND.click(6.2, 2.25); PR.ovenGlow.visible = true; KIT.LIVE.oven = true; F.loop = KIT.loopSnd(6.2, 2.2, 180, 320, 3, 0.02); yield* KIT.hold(M, 'hips', 1.5); M.work = false; yield* stroll(M, [[6.2, 2.7]], 0.7); M.clip = 'idle'; yield* KIT.face(M, 0); })()); E.gaze = 'other'; yield* when(() => idle(M), 7); M.gaze = 'other';
  shot({ p: [7.28, 1.66, 2.2], p2: [7.2, 1.62, 2.26], l: [5.45, 0.98, 5.0], T: 13, fov: 48, out: 1 });/* (from the kitchen: him, her at the table, Miko on hers) */
  yield* say(M, 'You know what would be a vibe? Catan with Ari and James', { clip: 'point', gap: 0.35 }); yield* say(E, 'Friday?', { gap: 0.25 }); yield* say(M, 'Friday', { clip: 'nod', gap: 0.5 }); yield* say(E, 'James never trades', { gap: 0.35 });
  shot({ p: [6.12, 1.32, 4.72], p2: [6.14, 1.34, 4.6], l: [6.16, 1.44, 2.7], T: 5, fov: 38 }); yield* say(M, 'He kept my sheep for an hour', { clip: 'talk2', gap: 0.35 });
  shot(AT_E); yield* say(E, 'And he still lost', { clip: 'sitLaugh', gap: 0.3 });
  shot({ p: [6.06, 1.38, 4.3], p2: [6.14, 1.42, 3.96], l: [6.18, 1.46, 2.7], T: 14, fov: 38, fov2: 33, hand: 0.012 }); yield* say(M, 'He still lost!', { clip: 'laugh', gap: 0.8 });
  /* the five percent */
  yield* say(M, 'Oh! What if Miko takes the ferry in the game', { clip: 'point', gap: 0.12 }); yield* say(M, "And there's this seagull sitting in her seat", { clip: 'talk2', gap: 0.08, s: 2.7 }); yield* say(M, 'Every single time', { clip: 'talk', gap: 0.05, s: 1.4 }); yield* say(E, 'Babe', { gap: 0.1, s: 1.0 }); yield* say(M, 'And he has a ticket!', { clip: 'point', gap: 0.1, s: 1.6 });
  shot({ ...AT_E, fov: 31 }); yield* say(E, 'Babe. The cookies', { clip: 'sitPoint', gap: 0.05, s: 1.8 }); SND.ding(6.2, 2.25); yield* wait(0.9);
  shot({ p: [4.98, 1.06, 3.22], p2: [5.06, 1.08, 3.16], l: [6.14, 0.76, 2.26], T: 6, fov: 42 }); act(M, (function* () { M.gaze = null; yield* stroll(M, [[6.62, 2.78]], 0.9); M.a = toward(M, 6.05, 2.2); M.work = true; yield* KIT.hold(M, 'scoop', 1.4); PR.ovenGlow.visible = false; KIT.LIVE.oven = false; if (F.loop) { F.loop.stop(); F.loop = null; } for (const c of TH3.ck) { c.children[0].material = TH3.baked; c.children[0].scale.set(1.12, 0.44, 1.12); c.visible = true; } setAt(TH3.pan, 6.2, 0.945, 1.95); SND.plate(6.2, 2.0); M.clip = 'hips'; M.a = toward(M, 6.2, 1.95); })()); yield* when(() => idle(M), 8); shot({ p: [5.62, 1.54, 2.42], p2: [5.72, 1.46, 2.36], l: [6.18, 0.93, 1.99], T: 4, fov: 38 }); put(M, 6.2, 2.7, 0); M.work = false; M.on = false; yield* wait(2.0); M.on = true;
  shot({ p: [6.14, 1.34, 4.7], p2: [6.15, 1.36, 4.6], l: [6.16, 1.44, 2.7], T: 9, fov: 38 }); M.work = false; M.gaze = 'other'; yield* say(M, "I really have to work on Miko's Life tonight", { gap: 0.35 }); yield* say(E, 'You do', { gap: 0.55 }); yield* say(M, 'But first, one BoJack', { clip: 'point', gap: 0.35 });
  shot({ ...AT_E, fov: 34 }); yield* say(E, 'One', { clip: 'sitNod', gap: 0.35, s: 1.2 }); yield* say(M, 'One', { gap: 0.6, s: 1.2 });
  /* two big ones on a plate, and the couch */
  TH3.ck[4].visible = TH3.ck[5].visible = false; M.carry = 'plate'; SND.plate(6.2, 2.0); act(M, (function* () { yield* stroll(M, [[4.62, 2.95], [4.62, 4.72]], 1.0); M.a = toward(M, 5.26, 5.34); M.clip = 'cartIdle'; })()); shot({ p: [6.24, 1.36, 4.5], p2: [6.18, 1.35, 4.56], l: [4.94, 1.2, 5.12], T: 9, fov: 42 }); yield* when(() => idle(M), 9);
  M.gaze = 'other'; yield* say(M, "Careful, they're hot", { clip: 'cartIdle', gap: 0.3 }); yield* say(E, "They're huge", { gap: 0.3 }); yield* say(M, "You're welcome", { clip: 'cartIdle', gap: 0.4 });
  miko('sit', 5.52, 8.92, 6.4, 7.9, 0.5); shot({ p: [4.3, 1.46, 8.75], p2: [4.34, 1.42, 8.5], l: [5.6, 0.95, 6.4], l2: [6.3, 0.78, 8.0], T: 8, fov: 52 }); act(E, KIT.sitDown(E, SEAT.couchE)); yield* wait(0.8); act(M, KIT.sitDown(M, SEAT.couchM));/* (room between them: closer, her hair is in his lap) */ yield* when(() => idle(E) && idle(M), 14); M.carry = null; setAt(TH3.plate, 5.334, 0.47, 8.268); SND.plate(5.4, 8.2); yield* wait(0.5);
  /* the blanket: a cut to the cookies while she lies down */
  shot({ p: [5.02, 0.98, 8.62], p2: [5.08, 0.94, 8.58], l: [5.36, 0.49, 8.2], T: 4, fov: 38 }); try { recPlay('cloth', { vol: 0.08 }); } catch (e) {} yield* wait(1.5); F.couch = true; F.laid = true; M.seat = E.seat = SEAT.cudM; M.clip = 'sit'; E.clip = 'sit'; miko('curl'); F.hear = false; const CP = COUCH.SP.camB;
  M.gaze = E.gaze = 'other'; shot({ p: [CP[0], CP[1], CP[2]], p2: [CP[0] + 0.35, CP[1] - 0.08, CP[2]], l: [CP[3], CP[4], CP[5]], T: 18, fov: 52 }); yield* wait(1.3);
  yield* say(E, 'What episode are we on?', { gap: 0.4 }); yield* say(M, 'The one after the sad one', { gap: 0.4 }); yield* say(E, "They're all the sad one", { gap: 0.7 }); yield* say(M, 'Okay let me just turn it on', { gap: 0.3 });
  /* the remote */
  M.carry = 'remote'; M.gaze = E.gaze = 'tv'; M.clip = 'sitPoint'; shot({ p: [5.32, 1.12, 6.92], p2: [5.24, 1.1, 6.98], l: [6.4, 1.06, 7.55], T: 4, fov: 40 }); yield* wait(0.9); lampsDown(); yield* wait(0.35); tv(true, 0); TH.stop(2.5); yield* wait(0.5);
  const TV = { p: [5.95, 1.1, 7.72], p2: [5.82, 1.08, 7.74], l: [3.95, 1.0, 7.98], T: 9, fov: 50, out: 1 }; shot(TV); yield* wait(2.6);
  shot({ p: [4.3, 1.5, 8.2], p2: [4.42, 1.47, 8.2], l: [6.4, 0.86, 8.05], T: 9, fov: 50 }); M.clip = 'sit'; yield* say(M, S.tvToons ? 'I fucking love this one' : 'I fucking love SpongeBob', { clip: 'sitLaugh', gap: 0.35 }); E.gaze = 'other'; yield* say(E, 'Yeah I know. Same', { clip: 'sitLaugh', gap: 1.1 });
  M.clip = 'sitPoint'; yield* wait(0.5); tv(true, 1); shot({ ...TV, p: [5.8, 1.08, 7.74], p2: [5.7, 1.07, 7.75] }); yield* wait(2.6); shot({ p: [5.24, 1.1, 6.98], p2: [5.2, 1.1, 7.0], l: [6.4, 1.08, 7.55], T: 5, fov: 40 }); yield* say(M, 'The goat episode!', { clip: 'sitPoint', gap: 0.5 }); M.clip = 'sit';
  shot({ p: [4.86, 1.34, 8.42], p2: [4.94, 1.32, 8.46], l: COUCH.headAt.bind(null, 'Emily'), T: 7, fov: 32 }); E.gaze = 'other'; yield* say(E, S.tvToons ? 'Put three. The one with the lamps is on' : 'Put three. One of the goat BoJacks is on', { gap: 0.3 }); yield* say(E, "It's our next episode", { gap: 0.3 });
  shot({ p: [5.24, 1.1, 6.98], p2: [5.2, 1.1, 7.0], l: [6.4, 1.08, 7.55], T: 5, fov: 40 }); yield* say(M, "It's too peak!", { clip: 'sitPoint', gap: 0.25 }); tv(true, 2); shot({ ...TV, p: [5.7, 1.07, 7.75], p2: [5.5, 1.05, 7.78] }); M.gaze = E.gaze = 'tv'; yield* wait(2.8);
  shot({ p: [4.3, 1.5, 8.2], p2: [4.46, 1.46, 8.2], l: [6.4, 0.84, 8.05], T: 10, fov: 50 }); M.carry = null; M.clip = 'sit'; yield* say(M, "I'm so geeked", { clip: 'sitLaugh', gap: 0.25 }); yield* say(E, 'Yes!', { clip: 'sitLaugh', gap: 1.6, s: 1.4 });
  /* Miko, curled up by them, going */
  const nap = () => W(5.52, 0.62, 8.92, new THREE.Vector3()); shot({ p: [4.62, 0.98, 8.4], p2: [4.74, 0.9, 8.5], l: nap, T: 12, fov: 40, fov2: 34 }); M.mood = E.mood = 2; yield* wait(3.2); DOZE.on = true;
  let t = 0; while (t < 10.4) { t += yield; DOZE.lid = Math.max(0.36 * sm(0.2, 1.7, t) * (1 - 0.6 * sm(2.4, 3.6, t)), 0.62 * sm(3.8, 5.4, t) * (1 - 0.4 * sm(6.1, 7.2, t)), sm(7.4, 9.6, t)); DOZE.dim = 0.62 * sm(0, 9, t); DOZE.blur = 2.2 * sm(1.5, 9, t); wet(sm(0.5, 9.5, t)); }
  /* asleep: only the edges of things. The head turns, the legs don't */
  DOZE.black = 1; DOZE.lid = 0; DOZE.dim = 0; DOZE.blur = 0; F.free = true; S.camOverride = null; S.waking = false; try { window.__miko.setCam(dog.yaw + 2.6, 0.42, 1.5); } catch (e) {} t = 0; while (t < 11.5) { t += yield; DOZE.line = sm(0.3, 1.6, t) * (1 - sm(10.2, 11.4, t)); }
  /* awake again: their voices first */
  S.waking = true; S.camOverride = filmCam; F.free = false; shot({ p: [4.7, 0.92, 8.44], p2: [4.62, 0.96, 8.36], l: nap, T: 6, fov: 36, fov2: 40 }); DOZE.line = 0; DOZE.black = 0; DOZE.lid = 1; DOZE.dim = 0.5; DOZE.blur = 1.8; M.mood = E.mood = undefined; M.gaze = 'other'; E.gaze = 'other';
  const line = say(M, `Emily! I forgot the camera at ${CAFE}!`, { gap: 0.1 }); t = 0; for (let r = line.next(0); !r.done;) { const dt = yield; t += dt; DOZE.lid = 1 - 0.75 * sm(0.5, 1.6, t); wet(1 - sm(0.2, 1.8, t)); DOZE.blur = 1.8 * (1 - sm(0.6, 2.2, t)); DOZE.dim = 0.5 * (1 - sm(0.6, 2.2, t)); r = line.next(dt); }
  F.hear = null; miko('lie'); const open = (function* () { let k = 0; const l0 = DOZE.lid; while (k < 0.7) { k += yield; DOZE.lid = l0 * (1 - sm(0, 0.7, k)); } DOZE.on = false; DOZE.lid = DOZE.blur = DOZE.dim = 0; })();
  shot({ p: [4.3, 1.42, 8.2], p2: [4.42, 1.4, 8.2], l: [6.4, 0.86, 8.05], T: 8, fov: 50 }); yield* side(open, say(E, 'Mark!? Are you serious?', { clip: 'sitTalk', gap: 0.25 })); wet(0);
  /* up and out: the TV off, the lamps as they were */
  F.couch = false; F.laid = false; COUCH.blanket(false); if (E.b) E.b.noLegs = false; tv(false); lampsBack(); miko('stand', 5.38, 8.62, 4.9, 6.6, 0.5); seatIn(M, SEAT.cudM); seatIn(E, SEAT.cudE); M.gaze = 'miko';
  shot({ p: [5.66, 1.12, 9.34], p2: [5.62, 1.12, 9.3], l: [5.2, 1.04, 6.7], T: 9, fov: 50 }); act(M, (function* () { yield* KIT.standUp(M); yield* KIT.go(M, 4.72, 6.72, { speed: 1.25 }); M.a = toward(M, 5.4, 8.6); M.clip = 'idle'; })()); act(E, (function* () { yield* wait(0.5); yield* KIT.standUp(E); yield* KIT.go(E, 5.45, 6.45, { speed: 1.2 }); yield* KIT.face(E, toward(E, 5.4, 8.6)); })());
  yield* say(M, "I'm sorry Iggy, I'm sorry!", { clip: 'talk2', gap: 0.35 }); yield* say(M, "Come, let's go", { gap: 0.4 }); yield* when(() => idle(E) && idle(M), 6); E.gaze = 'miko';
  shot({ p: [5.62, 1.12, 9.3], p2: [5.58, 1.08, 9.2], l: [5.3, 1.1, 6.45], T: 10, fov: 42 }); act(M, stroll(M, [[4.45, 5.4], [4.28, 4.3], [4.1, 3.1], [3.3, 2.4], [3.0, 1.0]], 1.4));
  yield* say(E, 'Okay Miko, stay here', { clip: 'pat', gap: 0.35 }); yield* say(E, 'We love you Iggy. Daddy and Mommy are going to be right back!', { clip: 'wave', gap: 0.2 });
  act(E, stroll(E, [[4.5, 5.6], [4.3, 4.3], [4.12, 3.1], [3.3, 2.4], [2.95, 1.1], [2.9, -1.2]], 1.6)); S.doorWant = true; shot({ p: [4.92, 0.98, 7.1], p2: [4.86, 1.0, 6.7], l: headOf(E), T: 5, fov: 44, fov2: 34, lag: 6 }); act(M, stroll(M, [[2.95, 0.6], [2.9, -1.6]], 1.3)); yield* when(() => idle(E), 9); S.doorWant = false; yield* wait(0.5); shut(); SND.latch(2.9, 0.1); M.on = E.on = false; yield* wait(1.2); }
/* two generators at once, till the second is through */
function* side(a, b) { let da = false, r = b.next(0); while (!r.done) { const dt = yield; if (!da) da = a.next(dt).done; r = b.next(dt); } while (!da) da = a.next(yield).done; }
/* next(skipped): Miko on the chaise, alone, the keys the player's: her own eyes come back (dogOn) */
export function homecoming(next) { return roll('homecoming', homecomingFilm(), next); }
/* where the film leaves her (also after a skip): on the chaise, looking at the TV, the balcony beside it */
export function afterHome() { eyes(true); if (D.glasses) D.glasses.visible = false; tv(false); COUCH.placeMiko(5.3, 8.65, 3.84, 8.0, 0.5); dog.curl = dog.lie = dog.sit = 0; dog.ry = dog.pos.y; try { window.__miko.setCam(dog.yaw + PI, 0.24, 0.95); window.__miko.camFree(); } catch (e) {} S.camEase = 0.9;/* (close behind her: further back the lens sits in the big plant's leaves) */ }

// ---------------------------------------------------------------- her own eyes again: slowly, from her outward; the words over it
let bloomT = 0;
export function dogOn(words = 'Dog vision activated', T = 3.4) { dogEl.textContent = words; STILL.take(() => { eyes(false); dogEl.classList.add('on'); clearTimeout(bloomT); bloomT = setTimeout(() => dogEl.classList.remove('on'), T * 1000 - 300); }, T, mikoHead); try { TH.chime(); } catch (e) {} }
/* its clock when no film runs (onboard.js updateIntro) */
export function filmStep(dt) { if (!F.on) STILL.step(dt); }
export const filmReady = () => PIX.ready;

window.__mikoFilm = { F, M, E, leaving, homecoming, afterHome, dogOn, end, STILL, shot, seatIn, put, miko, eyes, TH3, act,
  /* tests: the film run ahead to t without waiting for it (30 steps a second of it) */
  to(t) { let n = 0; while (F.on && F.t < t && n++ < 20000) tick(1 / 30, F.ready); return F.t; } };
