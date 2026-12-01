// ============================================================================
//  The opening of a new game, one short line at a time. Miko wakes on the big bed (the waking, below: the days and the seasons going by
//  outside the bedroom window, no UI) and has the flat to herself for a little while, the bedroom TV on;
//  then "Go explore the world." and the door glows on the map. The door holds her the first time: her vision glasses first. They sit
//  on the coffee table (a small pair, glinting; not to be had before she's tried the door once); X there (or Enter) and they go into her
//  case, the glasses chip lights, the case opens on the new pair, she puts them on and the city changes. Then her radio, sitting on the
//  subwoofer by the TV: X picks it up too, and then open it, play, off, close, a step at a time (any other way of doing it moves on too). Then the door lets her out, and that's the opening done (saved: Continue never sees it again).
//  Only a new game runs it; a save from before it existed (miko.intro unset) never does.
// ============================================================================
import { THREE, S, glowTex, addLight, TERR, renderer } from './core.js';
import { dog } from './actors.js';
import { APT } from './world.js';
import { FURN, furnish } from './homefurn.js';
import { tvSet, bedNap } from './home.js';
import { CLK, setClock, START_HOUR, RISE, SET, TOD } from './daytime.js';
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
body.tlapse>*:not(#c):not(#menu):not(#mainmenu){opacity:0!important;pointer-events:none!important}
body.tlfade>*:not(#c):not(#menu):not(#mainmenu){transition:opacity 2.4s ease!important}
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
  rplay: [T ? "Tap 94.7 for Mark's show." : `Press ${k('2')} for Mark's show.`],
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
export function startIntro() {
  if (!APT || !APT.toLocal) return; begin('wake'); OB.freed = false;
  furnish(); bedNap(true); tvSet(1, false); tvSet(2, false);/* (the bed to curl on; both sets off until she wakes) */
  /* asleep, curled in the middle of the big bed; the camera low at its foot, across the duvet to the window (the reference: uiforspawn) */
  const [x, z] = toWorld(BEDU, BEDV); dog.pos.set(x, (APT.fy || dog.pos.y) + 0.56, z); dog.vy = 0; dog.speed = 0; dog.curl = 1; dog.idleT = 2;
  { const [cx, cz] = toWorld(BEDU, BEDV - 1), yaw = Math.atan2(cx - x, cz - z); dog.yaw = yaw + 2.3; OB.camYaw = yaw; try { window.__miko.setCam(yaw, 0.15, 1.25); } catch (e) {} }
  OB.start = { x, z };
  const n = nearestUnfound(x, z); if (n) setWallMapTarget(n.id);/* (the wall map still rings the nearest place) */
  timeLapse();
}
/* THE WAKING (2026-12-01, the owner's opening, after their reference "uiforspawn"): Miko asleep on the big bed, the camera at its foot, and
   for 12 s no UI at all while, outside the window only, the days go by: dawn, sunrise, morning, day, sunset, dusk, midnight and round again,
   a season to each day: winter in heavy snow, spring in showers, a sunny summer, fall with orange leaves blowing past (all of it exaggerated,
   this scene only: its own snow, rain and leaves in the air beyond the glass, nothing in the room; the town's sky and weather behind them).
   The room's light follows: the sky's light in at the window coloured by the season and the hour, a patch of sun crossing the duvet, the
   flat's own lamps at night. It slows into the real start (START_HOUR), the bedroom TV comes on (channel 3), the UI fades in, and she wakes:
   up, a stretch, a yawn, free to go. Any key after 4 s hurries it to the end (nothing on screen says so); Esc still opens the menu, and the
   scene holds while it's open. Nothing of it is saved: the clock lands on the start hour, the weather is handed back */
const TLS = 12, TL_SKIP = 4, H0 = 5, DAYT = 2.4, LAST = (START_HOUR - H0 + 24) % 24;/* (from five in the morning: four days of 2.4 s, then the last morning slowing into the start hour) */
const SEAS = [
  { wx: 'snow', sky: [0.74, 0.86, 1], sun: [0.86, 0.93, 1], sk: 0.75, snow: 1 },/* winter: cool snow light */
  { wx: 'rain', sky: [0.66, 0.71, 0.78], sun: [0.92, 0.92, 0.86], sk: 0.3, rain: 1 },/* spring: grey, showers */
  { wx: 'clear', sky: [1, 0.92, 0.78], sun: [1, 0.8, 0.5], sk: 1.35 },/* summer: the sun warm and strong */
  { wx: 'clear', sky: [1, 0.78, 0.55], sun: [1, 0.62, 0.3], sk: 1.05, leaf: 1 },/* fall: amber, the leaves */
  { wx: null, sky: [1, 0.9, 0.78], sun: [1, 0.76, 0.46], sk: 1 }];/* the day it lands on: as it is */
const TL = { on: false, t: 0, fast: false, seg: -1, pts: null, win: null, sun: null, tv: false };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* the air beyond the bedroom window: snow, rain and leaves in one set of points (in the flat's frame), each falling through a box over the
   balcony and wrapping; their amounts are uniforms. One draw, only while the waking is on */
function weatherPts() {
  const NS = 1100, NR = 1100, NL = 300, N = NS + NR + NL, sd = new Float32Array(N * 4), kd = new Float32Array(N), pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { for (let j = 0; j < 4; j++) sd[i * 4 + j] = Math.random(); kd[i] = i < NS ? 0 : i < NS + NR ? 1 : 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(sd, 4)); g.setAttribute('kind', new THREE.BufferAttribute(kd, 1));
  const FY = APT.fy || 0, U = { uT: { value: 0 }, uSnow: { value: 0 }, uRain: { value: 0 }, uLeaf: { value: 0 }, uLit: { value: 1 }, uScale: { value: 400 },
    uLo: { value: new THREE.Vector3(-0.8, FY - 0.6, 8.66) }, uHi: { value: new THREE.Vector3(3.8, FY + 3.4, 12.4) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT,uSnow,uRain,uLeaf,uScale;uniform vec3 uLo,uHi;attribute vec4 seed;attribute float kind;varying float vK,vA,vR;varying vec3 vC;
      void main(){vec3 sz=uHi-uLo,p;float a,s;vK=kind;vR=1.0;
        if(kind<0.5){p=vec3(seed.x*sz.x,fract(seed.y-uT*(0.45+0.5*seed.w)/sz.y)*sz.y,seed.z*sz.z);p.x+=sin(uT*0.9+seed.w*40.0)*0.28;p.z+=cos(uT*0.7+seed.x*30.0)*0.2;a=step(seed.w,uSnow);s=0.03+0.035*seed.x;vC=vec3(1.0);}
        else if(kind<1.5){p=vec3(seed.x*sz.x,fract(seed.y-uT*(7.0+3.0*seed.w)/sz.y)*sz.y,seed.z*sz.z);a=step(seed.w,uRain)*0.75;s=0.18+0.1*seed.x;vC=vec3(0.62,0.68,0.8);}
        else{p=vec3(fract(seed.x+uT*(0.1+0.08*seed.z))*sz.x,fract(seed.y-uT*(0.28+0.3*seed.w)/sz.y)*sz.y,seed.z*sz.z);p.x+=sin(uT*1.7+seed.w*20.0)*0.3;p.y+=sin(uT*2.3+seed.x*10.0)*0.12;
          a=step(seed.w,uLeaf);s=0.08+0.06*seed.x;vR=0.25+0.75*abs(sin(uT*(2.0+2.0*seed.y)+seed.z*30.0));vC=mix(vec3(0.95,0.42,0.1),vec3(1.0,0.72,0.18),seed.z);if(seed.y>0.8)vC=vec3(0.75,0.2,0.08);}
        vA=a;vec4 mv=modelViewMatrix*vec4(uLo+p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=a>0.0?s*uScale/max(0.2,-mv.z):0.0;}`,
    fragmentShader: `uniform float uLit;varying float vK,vA,vR;varying vec3 vC;
      void main(){vec2 q=gl_PointCoord-0.5;float al;
        if(vK<0.5)al=smoothstep(0.5,0.15,length(q));
        else if(vK<1.5)al=smoothstep(0.07,0.0,abs(q.x))*smoothstep(0.5,0.3,abs(q.y));
        else{q.x/=vR;al=step(length(q*vec2(1.0,1.6)),0.5);}
        if(al*vA<0.02)discard;gl_FragColor=vec4(vC*uLit,al*vA);}` });
  const P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = 1; P.name = 'tlweather'; APT.group.add(P); return P; }
/* two of the flat's own lamps for it (core.js addLight: no new light, no recompile): the sky's light in at the window, and the sun's patch */
function tlLights() { if (TL.win) return; const g = APT.group, FY = APT.fy || 0, w = g.localToWorld(new THREE.Vector3(1.5, FY + 1.7, 7.55)), s = g.localToWorld(new THREE.Vector3(1.4, FY + 0.85, 7.2));
  TERR.anchor = 0; TL.win = addLight(w.x, w.y, w.z, 0xffffff, 0, 5.2); TL.sun = addLight(s.x, s.y, s.z, 0xffe0b0, 0, 2.1); TERR.anchor = null;
  for (const L of [TL.win, TL.sun]) { L.apt = true; L.k = 1; } TL.win.dk = 1.0; TL.sun.dk = 1.8; }
function timeLapse() {
  if (!APT.group) return; S.waking = true; TL.on = true; TL.t = 0; TL.fast = false; TL.seg = -1; TL.tv = false; OB.hold = true;
  B.add('tlapse', 'tlfade'); TL.pts = weatherPts(); tlLights(); setClock(H0);
  S.keyGate = e => { if (e.code === 'Escape' || S.menuOpen || B.contains('menuon')) return false; if (TL.t > TL_SKIP && !e.repeat) TL.fast = true; return true; };/* (keys are the scene's: only a skip, after 4 s) */
}
function stepTL(dt) {
  TL.t += dt * (TL.fast ? 5 : 1); const t4 = 4 * DAYT, y = Math.min(1, Math.max(0, (TL.t - t4) / (TLS - t4))), hA = TL.t < t4 ? H0 + 24 * TL.t / DAYT : H0 + 96 + LAST * (1 - Math.pow(1 - y, 2.2)),
    h = hA % 24, d = (hA - H0) / 24, seg = Math.min(4, Math.floor(d)), fr = d - Math.floor(d);
  if (TL.t < 1) try { window.__miko.setCam(OB.camYaw, 0.15, 1.25); } catch (e) {}/* (the framing settled at once, no drift in from wherever the camera was) */
  setClock(h);/* (the clock itself doesn't run: S.waking; no dawn hooks, so no season is used up) */
  const Z = SEAS[seg], WX = window.__mikoWX; if (seg !== TL.seg) { TL.seg = seg; if (WX) WX.force = Z.wx; }
  const env = seg < 4 ? smooth(0, 0.1, fr) * (1 - smooth(0.9, 1, fr)) : 0, U = TL.pts.material.uniforms;/* (each season in and out round five in the morning, in the dark) */
  U.uT.value += dt * (TL.fast ? 2 : 1); U.uSnow.value = (Z.snow || 0) * env; U.uLeaf.value = (Z.leaf || 0) * env;
  U.uRain.value = (Z.rain || 0) * env * smooth(0.25, 0.7, 0.5 + 0.5 * Math.sin(hA * 0.8));/* (spring: showers coming and going) */
  U.uLit.value = 0.3 + 0.75 * TOD.dayK; U.uScale.value = renderer.domElement.height * 0.5;
  /* the room's light: the sky's in at the window, the hour's colour times the season's; the sun's patch across the duvet by day */
  const day = h >= RISE && h < SET, du = day ? (h - RISE) / (SET - RISE) : 0, sunK = day ? Math.sin(Math.PI * du) : 0, nightC = [0.34, 0.42, 0.75];
  TL.win.color.setRGB(...Z.sky.map((c, i) => c * TOD.dayK + nightC[i] * (1 - TOD.dayK) * 0.6)); TL.win.i = (0.1 + 1.1 * TOD.dayK) * (0.5 + 0.5 * Z.sk);
  { const p = APT.group.localToWorld(new THREE.Vector3(2.5 - 1.9 * du, (APT.fy || 0) + 0.8 + 0.25 * sunK, 7.85 - 1.3 * sunK)); TL.sun.x = p.x; TL.sun.y = p.y; TL.sun.z = p.z; }
  TL.sun.color.setRGB(...Z.sun); TL.sun.i = 1.25 * Z.sk * smooth(0, 0.25, sunK) * TOD.dayK;
  if (TL.t > TLS - 1.3 && !TL.tv) { TL.tv = true; tvSet(2, true, 2); }/* the bedroom TV comes on, channel 3, as it settles */
  if (TL.t >= TLS) endTL();
}
function endTL() {
  if (!TL.on) return; TL.on = false; S.waking = false; S.keyGate = null; OB.hold = false; setClock(START_HOUR); const WX = window.__mikoWX; if (WX) WX.force = null;
  if (TL.pts) { TL.pts.parent && TL.pts.parent.remove(TL.pts); TL.pts.geometry.dispose(); TL.pts.material.dispose(); TL.pts = null; } if (TL.win) TL.win.i = TL.sun.i = 0;
  if (!TL.tv) { TL.tv = true; tvSet(2, true, 2); }
  B.remove('tlapse'); setTimeout(() => B.remove('tlfade'), 2600);/* the UI fades in */
  setTimeout(() => { if (!OB.on) return; bedNap(false); dog.idleT = -5; setTimeout(() => { dog.wakeT = 2.6; }, 650); }, 500);/* (idleT: on her feet a while before she'd lie back down) *//* she uncurls, gets up, stretches and yawns */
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
  if (TL.on) { if (!B.contains('pausemenu') && !B.contains('menuon')) stepTL(dt); return; }/* (the waking: the scene holds while a menu is open) */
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
