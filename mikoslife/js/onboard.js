// ============================================================================
//  The opening of a new game, one short line at a time. Miko wakes on the big bed (the waking, below: a short quiet scene, rain at the
//  window, no UI) and has the flat to herself for a little while, the bedroom TV on;
//  then "Go explore the world." and the door glows on the map. The door holds her the first time: her vision glasses first. They sit
//  on the coffee table (a small pair, glinting; not to be had before she's tried the door once); X there (or Enter) and they go into her
//  case, the glasses chip lights, the case opens on the new pair, she puts them on and the city changes. Then her radio, sitting on the
//  subwoofer by the TV: X picks it up too, and then open it, play, off, close, a step at a time (any other way of doing it moves on too). Then the door lets her out, and that's the opening done (saved: Continue never sees it again).
//  Only a new game runs it; a save from before it existed (miko.intro unset) never does.
// ============================================================================
import { THREE, S, glowTex, renderer } from './core.js';
import { dog, moveToPose } from './actors.js';
import { APT } from './world.js';
import { FURN, furnish } from './homefurn.js';
import { tvSet, bedNap } from './home.js';
import { setClock, START_HOUR, TOD } from './daytime.js';
import { setWallMapTarget } from './wallmap.js';
import { nearestUnfound, showObjective } from './explore.js';
import * as NV from './nav.js';
import { grantGlasses, pairIx, pairKey, specsOpen, selectPair, toggleSpecs, START } from './glasses.js';
import { radioOpen, radioStation, giveRadio } from './radio.js';
import { Q } from './quality.js';
import { sfx } from './audio.js';

const KEY = 'miko.intro', PAIR = pairIx('Nuit claire'), T = !!Q.touch;
const OB = { on: false, s: '', t: 0, st: 0, start: null, capKey: '', near: '', g: null, gone: 0, r: null, rgone: 0, rWarn: false, holdT: 0, lineId: '', lineT: null, saved: '' };
const ORDER = ['wake', 'door', 'find', 'case', 'choose', 'ack', 'rfind', 'radio', 'rplay', 'roff', 'rclose', 'out'], at = s => ORDER.indexOf(s);
const css = document.createElement('style'); css.textContent = `
#keycap{position:fixed;left:50%;bottom:13vh;transform:translate(-50%,8px);z-index:21;pointer-events:none;opacity:0;transition:opacity .5s ease,transform .5s ease;display:flex;align-items:center;gap:10px;font:600 10px var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.24em;text-transform:uppercase;color:rgba(243,234,216,.8)}
#keycap.on{opacity:1;transform:translate(-50%,0)}
#keycap kbd{font:600 13px var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.08em;min-width:34px;padding:7px 10px;text-align:center}
body.intro #hudstack,body.intro #carnetchip,body.intro #street,body.intro #area{opacity:0!important;pointer-events:none}
body.intro1 #homeprompt,body.intro1 #prompt{opacity:0!important}/* (waking: one thing to learn, moving) */
/* the waking: nothing on screen but the picture, then everything fades in together */
body.tlapse>*:not(#c):not(#menu):not(#mainmenu):not(#wakebars){opacity:0!important;pointer-events:none!important}
body.tlfade>*:not(#c):not(#menu):not(#mainmenu):not(#wakebars){transition:opacity 2.4s ease!important}
/* the line: one at a time, low in the middle, lifted over the glasses case or the radio while one is open */
#obline{position:fixed;left:50%;bottom:max(13vh,146px);transform:translate(-50%,8px);z-index:31;pointer-events:none;opacity:0;transition:opacity .45s ease,transform .45s ease;width:max-content;max-width:min(560px,calc(100vw - 32px));text-align:center;color:var(--mk-cream);text-shadow:0 1px 12px rgba(0,0,0,.9),0 0 2px rgba(0,0,0,.7)}
#obline.on{opacity:1;transform:translate(-50%,0)}
#obline .m{display:block;font:italic 400 20px/1.35 var(--mk-serif)}
#obline small{display:block;margin-top:8px;font:600 9.5px/1.9 var(--mk-caps);letter-spacing:.2em;text-transform:uppercase;color:rgba(243,234,216,.72)}
#obline b{display:inline-block;min-width:22px;height:22px;box-sizing:border-box;padding:0 6px;margin:0 2px;border:1px solid var(--mk-hair-gold);border-radius:11px;font:600 11px/21px var(--mk-caps);font-style:normal;letter-spacing:.04em;text-align:center;color:var(--mk-gold);text-shadow:none;background:rgba(9,12,24,.55);vertical-align:2px}
#obline small b{height:18px;min-width:18px;font-size:9.5px;line-height:17px;padding:0 5px;vertical-align:0}
body.menuon #obline,body.pausemenu #obline,body.discovering #obline,body.nohud #obline,body.tvfocus #obline,
body:has(#map.open,#metro.open,#viewfinder.on,#scopeview.on,#wallmap,#coverflow.on,#petcard.on) #obline{visibility:hidden!important}
/* the coffee table's prompt, in the house style */
#obprompt{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:6;opacity:0;transition:opacity .3s;pointer-events:none;color:var(--mk-cream);white-space:nowrap}
#obprompt.on{opacity:.95}
body.ob-near #homeprompt{opacity:0!important}
/* the chip to press next: a soft gold ring breathing round it (the glasses, then the radio; on touch, the side button) */
html:not(.touch) body.ob-glass #specschip,html:not(.touch) body.ob-radio #radiochip{display:block!important;opacity:1!important;transform:none!important;color:var(--mk-gold);border-color:var(--mk-hair-gold);animation:obring 1.7s ease-out infinite}
html:not(.touch) body.ob-glass #hudstack,html:not(.touch) body.ob-radio #hudstack{opacity:1!important;visibility:visible!important}
html.touch body.ob-glass #tc .side [data-k="KeyI"],html.touch body.ob-radio #tc .side [data-k="KeyQ"]{border-color:rgba(255,210,122,.95);color:var(--mk-gold);animation:obring 1.7s ease-out infinite}
@keyframes obring{0%{box-shadow:0 0 0 0 rgba(255,210,122,.6)}70%{box-shadow:0 0 0 10px rgba(255,210,122,0)}100%{box-shadow:0 0 0 0 rgba(255,210,122,0)}}
body.ob-noradio #radiochip,html.touch body.ob-noradio #tc .side [data-k="KeyQ"]{display:none!important}/* (the radio is handed over after the glasses) */`;
document.head.appendChild(css);
const capEl = document.createElement('div'); capEl.id = 'keycap'; document.body.appendChild(capEl);
const lineEl = document.createElement('div'); lineEl.id = 'obline'; lineEl.setAttribute('role', 'status'); lineEl.setAttribute('aria-live', 'polite'); document.body.appendChild(lineEl);
const promptEl = document.createElement('div'); promptEl.id = 'obprompt'; promptEl.className = 'mk-prompt'; document.body.appendChild(promptEl);
function cap(key, word) { if (OB.capKey === key + word) return; OB.capKey = key + word; capEl.innerHTML = `<kbd>${key}</kbd>${word ? `<span>${word}</span>` : ''}`; capEl.classList.add('on'); }
function uncap() { OB.capKey = ''; capEl.classList.remove('on'); }

// ---------------------------------------------------------------- the lines (touch says tap, and names the buttons)
const k = s => `<b>${s}</b>`;
const LINES = {
  door: ['Go explore the world.'],
  find: ['Find your vision glasses first, so you can see the city.'],
  case: [T ? 'Your new glasses are in their case. Tap Glasses.' : `Your new glasses are in their case. Press ${k('I')}.`],
  get choose() { return [T ? 'Tap Nuit claire to wear it.' : `Press ${k(pairKey(PAIR) || '1')} to wear Nuit claire.`]; },/* (the case's own number for it: the pairs she has, in order) */
  ack: ['There. Now you can see the city.'],
  rfind: ['Now find your radio.'],
  radio: [T ? 'Glasses to see the city, a radio to hear it. Tap Radio.' : `Glasses to see the city, a radio to hear it. Press ${k('Q')}.`],
  rplay: [T ? 'Tap 88.1 for Station 1.' : `Press ${k('1')} for Station 1.`],/* (2026-12-01, the owner: Station 1 is hers from the start, the default) */
  roff: [T ? 'Tap Stop to turn it off, any time.' : `Press ${k('0')} to turn it off, any time.`],
  rclose: [T ? 'Tap × to close it.' : `Press ${k('Q')} to close it.`],
  out: ['Now go explore.'],
};
function say(id, ms) {
  const L = LINES[id]; if (!L) return; clearTimeout(OB.lineT);
  const html = `<span class="m">${L[0]}</span>${L[1] ? `<small>${L[1]}</small>` : ''}`;
  if (OB.lineId !== id || !lineEl.classList.contains('on')) { lineEl.classList.remove('on'); void lineEl.offsetWidth; lineEl.innerHTML = html; lineEl.classList.add('on'); }
  OB.lineId = id; if (ms) OB.lineT = setTimeout(() => { if (OB.lineId === id) hush(); }, ms);
}
function hush() { clearTimeout(OB.lineT); OB.lineId = ''; lineEl.classList.remove('on'); }

/* the flat's local (u, v) back to the world: toLocal is a rotation and a shift, so two probes undo it */
function toWorld(u, v) { const L0 = APT.toLocal(0, 0), Lx = APT.toLocal(1, 0), Lz = APT.toLocal(0, 1); const a = Lx[0] - L0[0], b = Lz[0] - L0[0], c = Lx[1] - L0[1], d = Lz[1] - L0[1], det = a * d - b * c, ru = u - L0[0], rv = v - L0[1]; return [(d * ru - b * rv) / det, (-c * ru + a * rv) / det]; }

// ---------------------------------------------------------------- the pair on the coffee table: navy frames, amber lenses, folded, a glint
const GU = 5.08, GV = 7.6, RU = 3.86, RV = 8.58;/* (the radio: on the subwoofer at the TV console's end, 0.36 up, its dial to the room) *//* (the table's corner by the TV, clear of the laptop and the vase) */
function placeSpecs() {
  if (OB.g || !APT.group) return; const g = new THREE.Group(); g.name = 'obglasses';
  const fm = new THREE.MeshStandardMaterial({ color: 0x1b2440, roughness: 0.32, metalness: 0.55 }), lm = new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.TorusGeometry(0.03, 0.006, 6, 22), disc = new THREE.CircleGeometry(0.029, 22), tmp = new THREE.BoxGeometry(0.078, 0.006, 0.007);
  for (const sx of [-1, 1]) { const r = new THREE.Mesh(ring, fm); r.position.x = sx * 0.037; g.add(r); const d = new THREE.Mesh(disc, lm); d.position.x = sx * 0.037; g.add(d); }
  const br = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.016, 5), fm); br.rotation.z = Math.PI / 2; br.position.y = 0.012; g.add(br);
  for (const [y, z] of [[0.004, -0.014], [-0.012, -0.02]]) { const t = new THREE.Mesh(tmp, fm); t.position.set(0, y, z); g.add(t); }/* the arms, folded behind */
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe6b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  gl.position.set(0.03, 0.02, 0.01); gl.scale.setScalar(0.16); g.add(gl); g.userData.glint = gl; g.userData.lens = lm;
  g.position.set(GU, (APT.fy || 0) + 0.5, GV); g.rotation.set(-0.32, 0.5, 0); g.scale.setScalar(1.2);/* leaning back on its arms, turned a little to the room */
  APT.group.add(g); OB.g = g;
}
function dropSpecs() { const g = OB.g; if (!g) return; OB.g = null; g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
function specsWorld() { const p = new THREE.Vector3(); OB.g.getWorldPosition(p); return p; }
/* her radio, the one in her paws later: walnut, a brass grille, an ivory dial with a red needle, a leather strap and a chrome aerial */
function placeRadio() {
  if (OB.r || !APT.group) return; const g = new THREE.Group(); g.name = 'obradio';
  const wal = new THREE.MeshStandardMaterial({ color: 0x5a3420, roughness: 0.5, metalness: 0.05 }), br = new THREE.MeshStandardMaterial({ color: 0xc9a35a, roughness: 0.35, metalness: 0.75 }),
    iv = new THREE.MeshBasicMaterial({ color: 0xf0e0b8 }), dk = new THREE.MeshStandardMaterial({ color: 0x24140b, roughness: 0.7 }), ch = new THREE.MeshStandardMaterial({ color: 0xd8d6d0, roughness: 0.2, metalness: 0.9 });
  const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  bx(0.2, 0.12, 0.08, wal, 0, 0.06, 0);/* the cabinet */ bx(0.07, 0.085, 0.004, br, -0.055, 0.062, 0.041);/* the grille */
  for (let i = 0; i < 6; i++) bx(0.066, 0.003, 0.003, dk, -0.055, 0.027 + i * 0.014, 0.0445);
  bx(0.095, 0.034, 0.004, iv, 0.043, 0.08, 0.041);/* the dial */ bx(0.002, 0.03, 0.002, new THREE.MeshBasicMaterial({ color: 0xa8321f }), 0.03, 0.08, 0.0435);
  for (let i = 0; i < 3; i++) bx(0.022, 0.012, 0.008, iv, 0.015 + i * 0.028, 0.035, 0.043);/* the preset keys */
  const st = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 5, 16, Math.PI), dk); st.position.set(0, 0.12, 0); g.add(st);/* the strap */
  const an = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.2, 5), ch); an.position.set(0.075, 0.2, -0.02); an.rotation.z = -0.25; g.add(an);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe6b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  gl.position.set(0.04, 0.1, 0.05); gl.scale.setScalar(0.2); g.add(gl); g.userData.glint = gl;
  g.position.set(RU, (APT.fy || 0) + 0.36, RV); g.rotation.y = Math.PI / 2 - 0.25;/* (its face to the room, turned a little toward the door) */
  APT.group.add(g); OB.r = g;
}
function dropRadio() { const g = OB.r; if (!g) return; OB.r = null; g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
function radioWorld() { const p = new THREE.Vector3(); OB.r.getWorldPosition(p); return p; }

// ---------------------------------------------------------------- the stages
function store(s) { if (OB.saved === s) return; OB.saved = s; try { localStorage.setItem(KEY, s); } catch (e) {} }
const coarse = s => at(s) <= at('door') ? 'door' : s === 'find' ? 'find' : at(s) <= at('ack') ? 'case' : s === 'rfind' ? 'rfind' : at(s) <= at('rclose') ? 'radio' : s;
const B = document.body.classList;
function go(s) {
  OB.s = s; OB.st = 0; store(coarse(s));
  B.toggle('ob-glass', s === 'case'); B.toggle('ob-radio', s === 'radio'); B.toggle('ob-noradio', at(s) < at('radio'));
  if (at(s) >= at('door')) { B.remove('intro', 'intro1'); uncap(); }
  switch (s) {
    case 'door': NV.setObjective('door'); say('door', 8000); break;/* (then the map's marker carries it, and the slot is free for the flat's own prompts) */
    case 'find': NV.setObjective('coffeeTable'); say('find'); break;
    case 'case': NV.clearObjective(); if (OB.pal0 === undefined) OB.pal0 = S.pal; say('case'); break;
    case 'choose': selectPair(PAIR); say('choose'); break;
    case 'ack': say('ack', 3200); break;
    case 'rfind': NV.setObjective({ u: RU + 0.45, v: RV }); say('rfind'); break;
    case 'radio': NV.clearObjective(); giveRadio(); say('radio'); break;
    case 'rplay': case 'roff': case 'rclose': say(s); break;
    case 'out': NV.setObjective('door'); say('out', 9000); break;
  }
}
function begin(s) {
  if (!APT || !APT.toLocal) return; OB.on = true; OB.t = 0; OB.rWarn = false; OB.pal0 = undefined; OB.saved = ''; OB.near = ''; OB.gone = OB.rgone = 0; uncap(); hush();
  if (at(s) <= at('find')) placeSpecs(); else dropSpecs();
  if (at(s) <= at('rfind')) placeRadio(); else dropRadio();
  if (at(s) >= at('case')) grantGlasses('Nuit claire');/* (a save from mid-opening: the pair is hers already) */
  go(s);
}
export const introOn = () => OB.on;
const BEDU = 1.5, BEDV = 7.0;/* (the middle of the duvet) */
/* the flat's (u, height over its floor, v) in the world, and the yaw that faces (du, dv) there */
const L3 = (u, y, v) => APT.group.localToWorld(new THREE.Vector3(u, (APT.fy || 0) + y, v));
function yawTo(u, v, du, dv) { const a = L3(u, 0, v), b = L3(u + du, 0, v + dv); return Math.atan2(b.x - a.x, b.z - a.z); }
export function startIntro() {
  if (!APT || !APT.toLocal || !APT.group) return; if (WK.on) endWake(); begin('wake'); OB.freed = false;
  furnish(); bedNap(true); tvSet(1, false); tvSet(2, true, 2);/* (the bed to curl on; the bedroom set on, channel 3, the living room's off) */
  const p = L3(BEDU, 0.56, BEDV); dog.pos.copy(p); dog.vy = 0; dog.speed = 0; dog.mv = null; dog.curl = 1; dog.lie = 0; dog.idleT = 2; dog.yaw = yawTo(BEDU, BEDV, 1, 0.55);/* (curled; when she uncurls she lies facing the foot of the bed, the window at her shoulder) */
  OB.start = { x: p.x, z: p.z };
  const n = nearestUnfound(p.x, p.z); if (n) setWallMapTarget(n.id);/* (the wall map still rings the nearest place) */
  waking();
}
window.__mikoWake = startIntro;/* (tests: the waking from the console, in the flat) */
/* THE WAKING (2026-12-01, the owner's second take: "simpler, more cinematic, raining in the background only, make it seem like Miko is waking
   up"). Late afternoon (START_HOUR, the clock held), the room in its own light, the bedroom TV on low, rain falling past the window (the
   weather's rain for the sky and its sound; drops of its own beyond the glass, the flat dry). No UI, thin black bars, the camera the scene's:
   close on her asleep, curled on the big bed, breathing slow; an ear flicks; she uncurls onto her chest in a long stretch, sighs, yawns,
   opens her eyes, lifts her head and looks out at the rain; then up, along the bed and down off its foot, turned to the door. The camera
   draws back slowly the whole time, from her face to the room and the window, round behind where she lands, and eases into the follow camera behind her as the UI fades
   in and the keys are hers. About 13 s. Any key after 2 s (or a tap) skips to her on her feet; Esc still opens the menu, and the scene
   holds while it's open. Nothing of it is saved */
const WK_SKIP = 2, WK_STEP = 10.7, WK_END = 13.1;
const WK = { on: false, t: 0, pts: null, fx: null, look: new THREE.Vector3(), win: null, end: null, fade: 0 };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (a, b, x) => x <= a || x >= b ? 0 : Math.sin(Math.PI * (x - a) / (b - a));
const cssW = document.createElement('style'); cssW.textContent = `
#wakebars{position:fixed;inset:0;z-index:30;pointer-events:none}
#wakebars::before,#wakebars::after{content:'';position:absolute;left:0;right:0;height:0;background:#000;transition:height 1.4s ease}
#wakebars::before{top:0}#wakebars::after{bottom:0}
body.waking #wakebars::before,body.waking #wakebars::after{height:6vh}`;
document.head.appendChild(cssW);
const barsEl = document.createElement('div'); barsEl.id = 'wakebars'; document.body.appendChild(barsEl);
/* the rain beyond the bedroom window: one set of streaks (in the flat's frame) falling through a box over the balcony and wrapping. One draw,
   only while the waking is on and fading out after it */
function rainPts() {
  const N = 1400, sd = new Float32Array(N * 4), pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 4; i++) sd[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(sd, 4));
  const FY = APT.fy || 0, U = { uT: { value: 0 }, uRain: { value: 0 }, uLit: { value: 1 }, uScale: { value: 400 },
    uLo: { value: new THREE.Vector3(-0.8, FY - 0.6, 8.66) }, uHi: { value: new THREE.Vector3(3.8, FY + 3.4, 12.4) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT,uRain,uScale;uniform vec3 uLo,uHi;attribute vec4 seed;varying float vA;
      void main(){vec3 sz=uHi-uLo,p=vec3(seed.x*sz.x,fract(seed.y-uT*(6.0+2.5*seed.w)/sz.y)*sz.y,seed.z*sz.z);float a=step(seed.w,uRain)*(0.45+0.3*seed.z);
        vA=a;vec4 mv=modelViewMatrix*vec4(uLo+p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=a>0.0?(0.16+0.1*seed.x)*uScale/max(0.2,-mv.z):0.0;}`,
    fragmentShader: `uniform float uLit;varying float vA;
      void main(){vec2 q=gl_PointCoord-0.5;float al=smoothstep(0.06,0.0,abs(q.x))*smoothstep(0.5,0.25,abs(q.y));if(al*vA<0.02)discard;gl_FragColor=vec4(vec3(0.66,0.72,0.82)*uLit,al*vA);}` });
  const P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = 1; P.name = 'wakerain'; APT.group.add(P); return P; }
function dropRain() { const P = WK.pts; if (!P) return; WK.pts = null; P.parent && P.parent.remove(P); P.geometry.dispose(); P.material.dispose(); }
function waking() {
  if (!APT.group) return; S.waking = true; WK.on = true; WK.t = 0; WK.fx = {}; WK.fade = 0; OB.hold = true; WK.look.set(0, 0, 0);
  B.add('tlapse', 'tlfade', 'waking'); dropRain(); WK.pts = rainPts(); setClock(START_HOUR);
  const WX = window.__mikoWX; if (WX) WX.force = 'rain'; S.rainOnly = Math.max(S.rainOnly || 0, 0.4);/* (the sky grey and the rain's sound from the start) */
  WK.win = L3(1.45, 1.1, 8.9);/* (out past the glass, a little above her eyes) */
  WK.end = { a: L3(2.05, 0.56, 6.82), c: L3(2.8, 0, 6.45), yaw: yawTo(2.8, 6.45, 0.22, -1) };/* along the bed, down off its foot, turned to the door */
  dog.wk = { curl: 1, lie: 1, br: 1, ear: 0, st: 0, yw: 0, up: 0, lk: 0, eye: 0.12, head: new THREE.Vector3() };
  S.camOverride = wakeCam;
  S.keyGate = e => { if (e.code === 'Escape' || S.menuOpen || B.contains('menuon') || B.contains('pausemenu')) return false; if (WK.t > WK_SKIP && !e.repeat) skipWake(); return true; };/* (the keys are the scene's: only a skip, after 2 s) */
}
addEventListener('pointerdown', e => { if (WK.on && WK.t > WK_SKIP && e.target === renderer.domElement && !S.menuOpen && !B.contains('menuon')) skipWake(); });/* (a tap skips too) */
const once = (k, at, fn) => { if (WK.t >= at && !WK.fx[k]) { WK.fx[k] = 1; fn(); } };
function stepWake(dt) {
  const t = WK.t += dt, W = dog.wk, U = WK.pts.material.uniforms;
  U.uT.value += dt; U.uRain.value = 0.85 * smooth(0, 1.2, t); U.uLit.value = 0.3 + 0.75 * TOD.dayK; U.uScale.value = renderer.domElement.height * 0.5;
  dog.idleT = 0;/* (still, but never idle: no sitting up, no shiver at the rain, actors.js) */
  if (t >= WK_END) { endWake(); return; }
  if (!W) return;
  W.br = 1 - smooth(4.6, 6.6, t);/* asleep: slow and deep */
  W.ear = bump(3.0, 3.38, t) + 0.6 * bump(3.8, 4.1, t);/* an ear flicks, and again */
  W.curl = 1 - smooth(4.6, 7.0, t); W.lie = 1 - smooth(10.0, 10.7, t);/* uncurling onto her chest; up on her feet */
  W.st = bump(5.3, 7.7, t);/* the long stretch, nose reaching out */
  W.yw = bump(7.3, 8.8, t);/* the yawn */
  W.up = smooth(8.4, 9.4, t) * W.lie;/* her head up off her paws */
  W.eye = t < 10.4 ? 0.12 + 0.88 * smooth(8.7, 9.2, t) * (1 - 0.9 * bump(9.85, 10.05, t)) : null;/* eyes open after the yawn, a blink, then her own */
  { const a = Math.atan2(WK.win.x - dog.pos.x, WK.win.z - dog.pos.z), d = ((a - dog.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; W.lk = Math.max(-1.1, Math.min(1.1, d)) * smooth(9.1, 9.9, t) * W.lie; }/* she looks out at the rain */
  once('sigh', 5.0, () => { try { sfx('sigh'); } catch (e) {} });
  once('yawn', 7.4, () => { try { sfx('yawn'); } catch (e) {} });
  once('up', 9.9, () => { dog.hearT = 1.4; dog.hearX = WK.win.x; dog.hearZ = WK.win.z; });/* (standing, her own head-turn keeps her on the window) */
  once('stand', 10.0, () => bedNap(false));
  once('step', WK_STEP, () => { const E = WK.end, w = dog.wk; if (w) { w.curl = 0; w.lie = 0; } dog.wk = null;
    moveToPose(E.a.x, E.a.y, E.a.z, Math.atan2(E.c.x - E.a.x, E.c.z - E.a.z), { d: 0.75, done: () => moveToPose(E.c.x, E.c.y, E.c.z, E.yaw, { d: 0.85 }) }); });
}
/* the camera: one long slow move. Low and close by her face asleep, the window soft behind; drawing back and up as she stirs; the room and the
   window wide as she gets up; it follows her down off the bed, then hands over (main.js S.camEase) */
const C0 = [1.8, 0.82, 6.33], C1 = [1.86, 0.84, 6.24], CM = [2.36, 0.98, 5.92], C2 = [2.9, 1.2, 7.95];
function wakeCam(cam, dt) {
  const t = WK.t, P = (a, b, k) => L3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  const pos = t < 5 ? P(C0, C1, smooth(0, 5, t)) : t < 9.6 ? P(C1, CM, smooth(5, 9.6, t)) : L3(CM[0] + (C2[0] - CM[0]) * smooth(9.6, 11, t), CM[1] + (C2[1] - CM[1]) * smooth(9.6, 12.2, t), CM[2] + (C2[2] - CM[2]) * smooth(10, 12.4, t));/* (out along the TV wall first, then round behind where she'll stand: the hand-over short) */
  const h = dog.wk && dog.wk.head && dog.wk.head.lengthSq() > 0 ? dog.wk.head : _hd.set(dog.pos.x, dog.pos.y + 0.2, dog.pos.z), mid = L3(1.35, 0.72, 7.55);
  const tgt = _tg.copy(h).lerp(mid, smooth(9.6, 11, t) * 0.5); if (t > WK_STEP - 0.2) tgt.lerp(_hd.set(dog.pos.x, dog.pos.y + 0.3, dog.pos.z), smooth(WK_STEP - 0.2, WK_STEP + 1.2, t) * 0.8);
  if (WK.look.lengthSq() === 0) WK.look.copy(tgt); else WK.look.lerp(tgt, 1 - Math.exp(-3.5 * dt));
  cam.position.copy(pos); cam.lookAt(WK.look); cam.fov = 40 + 6 * smooth(5, 9.6, t) + 10 * smooth(9.6, 12.2, t); cam.updateProjectionMatrix();
}
const _hd = new THREE.Vector3(), _tg = new THREE.Vector3();
/* skipped: she is on her feet by the bed's foot, turned to the door, the camera behind her */
function skipWake() {
  if (!WK.on) return; if (WK.t < WK_STEP) { const E = WK.end; dog.wk = null; dog.mv = null; bedNap(false); dog.curl = dog.lie = 0; dog.idleT = -5; dog.pos.copy(E.c); dog.vy = 0; dog.speed = 0; dog.yaw = E.yaw; }
  endWake(0);/* (a cut: easing from the close shot would pass through the bed) */
}
function endWake(ease) {
  if (!WK.on) return; WK.on = false; S.waking = false; S.keyGate = null; OB.hold = false; dog.wk = null; dog.idleT = -5; WK.fade = 1;
  if (S.camOverride === wakeCam) S.camOverride = null;
  try { window.__miko.setCam(dog.yaw + Math.PI, 0.32, 1.45); window.__miko.camFree(); } catch (e) {} S.camEase = ease ?? 1.8;/* (the follow camera behind her, eased into) */
  const WX = window.__mikoWX; if (WX) WX.force = null;/* (the weather its own again: the rain lets up) */
  B.remove('tlapse', 'waking'); setTimeout(() => B.remove('tlfade'), 2600);/* the UI fades in */
  OB.start = { x: dog.pos.x, z: dog.pos.z }; OB.st = 0; OB.t = 0;/* (the walking keys if she doesn't move from here) */
}
/* Continue: an opening left half way picks up where it was (at home); a save from before the opening existed never sees it */
export function resumeIntro(sv) {
  let s = null; try { s = localStorage.getItem(KEY); } catch (e) {}
  if (!s || s === 'done') return; if (!sv || !sv.indoor) { store('done'); return; }
  setTimeout(() => begin(ORDER.includes(s) ? s : 'door'), 300);
}
export function endIntro() { finish(false); }
function finish(outside) {
  if (!OB.on) return; OB.on = false; store('done'); uncap(); hush(); dropSpecs(); dropRadio(); NV.clearObjective(); promptEl.classList.remove('on');
  B.remove('intro', 'intro1', 'ob-glass', 'ob-radio', 'ob-noradio', 'ob-near');
  if (outside) { const n = nearestUnfound(dog.pos.x, dog.pos.z); if (n) dog.yaw = Math.atan2(n.x - dog.pos.x, n.z - dog.pos.z); let n2 = 0; const iv = setInterval(() => { if (++n2 > 50 || (n2 > 6 && !B.contains('areaon') && !B.contains('discovering') && !B.contains('menuon'))) { clearInterval(iv); showObjective(); } }, 400); }/* out on the street, facing the nearest place; the night's goal on paper once the street's name has gone */
}

/* the door (main.js asks as Miko steps onto the landing, or presses B): held while the glasses are still to come. True if it held her.
   The radio only asks once: a second try at the door goes out, the radio still hers */
export function introDoor(key) {
  if (!OB.on || OB.s === 'out') return false;
  if (at(OB.s) >= at('radio')) { if (OB.rWarn) { go('out'); return false; } OB.rWarn = true; }
  if (!key) { const [u] = APT.toLocal(dog.pos.x, dog.pos.z), uu = Math.max(2.15, Math.min(3.6, u)), a = NV.flatXZ(uu, 0.6), b = NV.flatXZ(uu, 1.6); dog.pos.x = a.x; dog.pos.z = a.z; dog.speed = 0; dog.yaw = Math.atan2(b.x - a.x, b.z - a.z); }/* she stops on the threshold and turns back in */
  if (performance.now() - OB.holdT < 600) return true; OB.holdT = performance.now();
  if (at(OB.s) <= at('door')) go('find'); else say(OB.s);
  return true;
}
function pickup() {
  if (OB.near === 'r') { if (!OB.r) return; OB.near = ''; promptEl.classList.remove('on'); B.remove('ob-near'); OB.rgone = 0.0001; dog.happyT = 2.5; try { sfx('unlock'); } catch (e) {} go('radio'); return; }
  if (!OB.g) return; OB.near = ''; promptEl.classList.remove('on'); B.remove('ob-near');
  OB.gone = 0.0001;/* (a little lift and gone, in updateIntro) */ dog.happyT = 2.5; try { sfx('unlock'); } catch (e) {}
  grantGlasses('Nuit claire'); go('case');
}

export function updateIntro(dt) {
  if (WK.pts && !WK.on) { const U = WK.pts.material.uniforms; WK.fade = Math.max(0, WK.fade - dt / 3); U.uT.value += dt; U.uRain.value = 0.85 * WK.fade; if (WK.fade <= 0) dropRain(); }/* (the window's rain, letting up after it) */
  if (WK.on) { if (!B.contains('pausemenu') && !B.contains('menuon')) stepWake(dt); return; }/* (the waking: the scene holds while a menu is open) */
  if (!OB.on || OB.hold) return; const paused = B.contains('pausemenu') || B.contains('menuon'); if (paused) return;
  OB.t += dt; OB.st += dt;
  // the pair on the table: a slow glint (bright once she's looking for it); picked up, it lifts and is gone
  if (OB.g) { const u = OB.g.userData, g = u.glint;
    if (OB.gone) { OB.gone += dt; const f = Math.min(1, OB.gone / 0.45); OB.g.position.y = (APT.fy || 0) + 0.5 + f * 0.12; OB.g.scale.setScalar(1.2 * (1 - f * 0.9)); g.material.opacity = 0.9 * (1 - f); if (f >= 1) { dropSpecs(); OB.gone = 0; } }
    else { const tw = Math.pow(Math.max(0, Math.sin(OB.t * 2.3)), 8), hunt = OB.s === 'find'; g.material.opacity = hunt ? 0.25 + 0.65 * tw : 0.06 + 0.3 * tw; g.scale.setScalar(hunt ? 0.14 + 0.1 * tw : 0.1); u.lens.opacity = 0.42 + 0.2 * tw; } }
  // the radio on the subwoofer: the same glint; picked up, the same lift
  if (OB.r) { const g = OB.r.userData.glint;
    if (OB.rgone) { OB.rgone += dt; const f = Math.min(1, OB.rgone / 0.45); OB.r.position.y = (APT.fy || 0) + 0.36 + f * 0.12; OB.r.scale.setScalar(1 - f * 0.9); g.material.opacity = 0.9 * (1 - f); if (f >= 1) { dropRadio(); OB.rgone = 0; } }
    else { const tw = Math.pow(Math.max(0, Math.sin(OB.t * 2.1 + 1)), 8), hunt = OB.s === 'rfind'; g.material.opacity = hunt ? 0.25 + 0.65 * tw : 0; g.scale.setScalar(hunt ? 0.16 + 0.1 * tw : 0.1); } }
  // X by the table, only once the door has held her (the glasses), and by the subwoofer once she has them (the radio)
  const free = S.indoor && !specsOpen() && !radioOpen() && !B.contains('intro1');
  const near = free && OB.g && !OB.gone && OB.s === 'find' && specsWorld().distanceTo(dog.pos) < 1.05 ? 'g' : free && OB.r && !OB.rgone && OB.s === 'rfind' && radioWorld().distanceTo(dog.pos) < 1.05 ? 'r' : '';
  if (near !== OB.near) { OB.near = near; promptEl.innerHTML = '<b>X</b> pick up';/* (X, as every other thing in the flat; on touch the action button takes the words) */ promptEl.classList.toggle('on', near); B.toggle('ob-near', near); if (near) hush(); else if (OB.s === 'find' || OB.s === 'rfind') say(OB.s); }/* (the prompt says it now: one thing on screen) */
  // (the line rides over an open case or radio: js/hud.js lifts the whole message slot)
  const worn = S.pal === PAIR || (S.pal !== START && S.pal !== OB.pal0);/* (Nuit claire, or any pair she picks over what she had on) */
  switch (OB.s) {
    case 'wake': { /* the flat to herself: the walking keys if she hasn't moved; the door after 25 s, or as soon as she's at it */
      const moved = Math.hypot(dog.pos.x - OB.start.x, dog.pos.z - OB.start.z) > 1.5;
      if (moved && !OB.freed) { OB.freed = true; uncap(); B.remove('intro1'); try { window.__miko.camFree(); } catch (e) {} } else if (!moved && OB.st > 4) cap('WASD', '');
      const [u, v] = APT.toLocal(dog.pos.x, dog.pos.z);
      if (OB.st > 25 || (v < 1.4 && u > 1.8 && u < 3.95)) go('door'); break; }
    case 'case': if (worn) go('ack'); else if (specsOpen()) go('choose'); break;
    case 'choose': if (worn) go('ack'); else if (!specsOpen()) go('case'); break;
    case 'ack': if (OB.st > 1.5 && specsOpen()) toggleSpecs(false); if (OB.st > 3.4) go('rfind'); break;/* (the case closes: the city, seen) */
    case 'radio': if (radioOpen()) go(radioStation() ? 'roff' : 'rplay'); break;
    case 'rplay': if (!radioOpen()) go('out'); else if (radioStation()) go('roff'); break;
    case 'roff': if (!radioOpen()) go('out'); else if (!radioStation()) go('rclose'); break;
    case 'rclose': if (!radioOpen()) go('out'); else if (radioStation()) go('roff'); break;
  }
  if (!S.indoor) finish(true);/* out of the door: the opening is over */
}
// X (or Enter) at the table; Q does nothing until the radio is handed over (the case's own Q still closes it)
addEventListener('keydown', e => {
  if (!OB.on || !B.contains('playing') || B.contains('menuon') || B.contains('pausemenu')) return;
  if (e.code === 'KeyQ' && at(OB.s) < at('radio') && !specsOpen()) { e.stopImmediatePropagation(); return; }
  if ((e.code === 'KeyX' || e.code === 'Enter' || e.code === 'NumpadEnter') && OB.near && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); pickup(); }
}, true);
