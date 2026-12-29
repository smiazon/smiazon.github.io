// ============================================================================
//  The opening of a new game, one short line at a time. Miko wakes on the big bed (the waking, below: a short quiet scene, rain at the
//  window, no UI, the theme starting under it: theme.js), then "Something on the fridge.": Mark and Emily's note (fridgenote.js), X reads
//  it; then her vision glasses (2026-12-05, the owner: the note, then the glasses, then the radio, then out; the door holds her till then).
//  They sit on the coffee table (a small pair, glinting); X there (or Enter) and they go into her
//  case, the glasses chip lights, the case opens on the new pair, she puts them on: the reveal (the camera turns to the window and the
//  town, Nuit claire blooms out across the frame from her, a chord, "There. Now you can see the city."). Then her radio, on the subwoofer
//  by the TV: X picks it up, J opens the bag, Q or E pockets it, G turns it on (2026-12-14). Then the door lets her out: the street held a moment under the
//  title, the theme resolving, and that's the opening done (saved: Continue never sees it again).
//  ORDER: wake, note, find, case, choose, ack, rfind, bag, pocket, radio, out ('door' only for a save from before: it goes on to the glasses).
//  Only a new game runs it; a save from before it existed (miko.intro unset) never does. The note, the flat's life (flatlife.js) are in
//  every game: their frame is called from updateIntro.
// ============================================================================
import { THREE, S, glowTex, renderer, setStyle, camera, scene, warmNf } from './core.js';
import { dog, moveToPose } from './actors.js';
import { APT, streetAt } from './world.js';
import { FURN, furnish } from './homefurn.js';
import { tvSet, bedNap } from './home.js';
import { setClock, START_HOUR, TOD } from './daytime.js';
import { setWallMapTarget } from './wallmap.js';
import { nearestUnfound, showObjective } from './explore.js';
import * as NV from './nav.js';
import { grantGlasses, pairIx, pairKey, specsOpen, selectPair, toggleSpecs, START } from './glasses.js';
import { radioOpen, radioStation, giveRadio, tune, radioOn } from './radio.js';
import * as TH from './theme.js';
import { updateNote, noteOpen, NOTE } from './fridgenote.js';
import { updateFlatLife } from './flatlife.js';
import { Q } from './quality.js';
import { sfx } from './audio.js';
import { pickLineObj } from './pickline.js';
import { updateDoor } from './flatdoor.js';
import { EVENTS } from './events.js';
import { leaving, homecoming, afterHome, dogOn, filmOn, filmStep } from './homecoming.js';
import { todo, done as todoDone, clear as todoClear, todoNow } from './todo.js';

const KEY = 'miko.intro', PAIR = pairIx('Nuit claire'), T = !!Q.touch;
const OB = { on: false, s: '', t: 0, st: 0, start: null, capKey: '', near: '', g: null, gone: 0, r: null, rgone: 0, rWarn: false, holdT: 0, lineId: '', lineT: null, saved: '' };
/* (2026-12-29, the owner: OPENING_dec29.md: they leave (f1, human vision), she wakes (dog vision), no keys till she is down her ramp; the note; they come home, the film; then the TV, the
   glasses, half a minute of her own, the radio, out. What to do is one line in deep orange with a ring round the thing: todo.js) */
const ORDER = ['film', 'wake', 'note', 'door', 'home', 'tv', 'find', 'case', 'choose', 'ack', 'look', 'rfind', 'bag', 'pocket', 'radio', 'out'], at = s => ORDER.indexOf(s);
/* (2026-12-14, the owner: "after getting the radio ... you need to move the radio to your active inventory Q OR E, also before you leave")
   rfind, then 'bag' (J opens it), 'pocket' (Q or E there; the bag closes by itself), then 'radio' (G turns it on). The door holds till it's
   pocketed; the flat's other things (firstplay.js 'things') wait for the opening's lines to be done */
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
body.bagon #obline{z-index:35!important;bottom:auto!important;top:max(5vh,20px)!important;height:auto!important}/* (2026-12-14: over the open bag, above its page) */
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
  note: ['Something on the fridge.'],
  door: ['The note smells like them. And somewhere else.'],/* (2026-12-12, the story: their anniversary, the scent) */
  find: ['Your glasses are on the coffee table.'],
  case: [T ? 'Your new glasses are in their case. Tap Glasses.' : `Your new glasses are in their case. Press ${k('I')}.`],
  get choose() { return [T ? 'Tap Nuit claire to wear it.' : `Press ${k(pairKey(PAIR) || '1')} to wear Nuit claire.`]; },/* (the case's own number for it: the pairs she has, in order) */
  ack: ['There. Now you can see the city.'],
  rfind: ['Your radio is by the TV.'],
  bag: [T ? 'Tap Bag.' : `Press ${k('J')} for your bag.`],
  pocket: [T ? 'Tap a pocket for your radio.' : `Put your radio in ${k('TOOL1')} or ${k('TOOL2')}.`],
  rdoor: ['Pocket your radio first.'],
  radio: [T ? 'Tap Use to turn it on.' : `Press ${k('TOOL1')} to turn it on.`],/* (controls.js's names: the keys as they are now) */
  out: [T ? 'Tap Sniff to follow the scent.' : `Hold ${k('F')} to follow the scent.`],/* (2026-12-13, the owner: learn-by-doing tips: the line names its key, as the radio's does; controls.js relabels it) */
};
function say(id, ms) {
  const L = LINES[id]; if (!L) return; clearTimeout(OB.lineT);
  const html = `<span class="m">${L[0]}</span>${L[1] ? `<small>${L[1]}</small>` : ''}`;
  if (OB.lineId !== id || !lineEl.classList.contains('on')) { lineEl.classList.remove('on'); void lineEl.offsetWidth; lineEl.innerHTML = html; lineEl.classList.add('on'); OB.lineAt = performance.now(); }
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
const coarse = s => s === 'film' || s === 'wake' ? 'note' : s === 'home' ? 'tv' : s === 'look' ? 'rfind' : at(s) >= at('case') && at(s) <= at('ack') ? 'case' : s === 'pocket' ? 'bag' : s;/* (a reload mid-waking: the note; mid-case: the case) */
const B = document.body.classList;
/* what the step asks, in one line, with the ring round it (again: said once more, quietly, when the door holds her) */
const w3 = (u, y, v) => () => { const p = L3(u, y, v); return [p.x, p.y, p.z]; };
const TASK = {
  note: () => todo('note', 'Read the note on the fridge', { at: w3(4.42, 1.08, 2.36), r: 0.2 }),
  tv: () => todo('tv', 'Watch TV', { at: w3(3.84, 1.02, 8.0), r: 0.62 }),
  find: () => todo('find', 'Put on your glasses', { at: () => { if (!OB.g) return null; const p = specsWorld(); return [p.x, p.y, p.z]; }, r: 0.16 }),
  case: () => todo('case', T ? 'Put them on' : 'Put them on [glasses]', {}),
  rfind: () => todo('rfind', 'Get your radio', { at: () => { if (!OB.r) return null; const p = radioWorld(); return [p.x, p.y + 0.07, p.z]; }, r: 0.22 }),
  bag: () => todo('bag', T ? 'Open your bag' : 'Open your bag [bag]', {}),
  pocket: () => todo('pocket', 'Put your radio in a pocket', {}),
  radio: () => todo('radio', T ? 'Turn on your radio' : 'Turn on your radio [tool1]', {}),
  out: () => todo('out', 'Exit the house to explore', { at: w3(2.92, 1.05, 0.1), r: 0.55 }),
};
const task = s => { if (TASK[s]) TASK[s](); };
function go(s) {
  { const k = todoNow(); if (k && TASK[k] && k !== s) todoDone(k); }
  OB.s = s; OB.st = 0; store(coarse(s)); S.introOut = OB.on;/* (main.js: the first way out dips slower, into the street's shot) */
  B.toggle('ob-glass', s === 'case'); B.remove('ob-radio');/* (G now, not the dial's chip) */ B.toggle('ob-noradio', at(s) < at('bag'));
  if (at(s) >= at('door')) { B.remove('intro', 'intro1'); uncap(); }
  if (at(s) >= at('bag')) try { window.__mikoFP.said('fp-x'); window.__mikoFP.said('fp-things'); } catch (e) {}/* (2026-12-14, the owner: "interact with things right after we pick up the radio": X on the flat's things from here, no line of its own) */
  switch (s) {
    case 'note': OB.start = { x: dog.pos.x, z: dog.pos.z }; OB.foc = 0; NV.setObjective({ u: NOTE.st[0], v: NOTE.st[1] }); task('note'); break;/* (the fridge: fridgenote.js) */
    case 'home': NV.clearObjective(); hush(); uncap(); homeFilm(); break;
    case 'tv': NV.setObjective({ u: 4.7, v: 8.0 }); OB.tvT = setTimeout(() => { if (OB.on && OB.s === 'tv') task('tv'); }, OB.fromFilm ? 4200 : 600); OB.fromFilm = false; break;
    case 'door': NV.setObjective('door'); say('door', 8000); break;/* (then the map's marker carries it, and the slot is free for the flat's own prompts) */
    case 'find': NV.setObjective('coffeeTable'); setTimeout(() => { if (OB.on && OB.s === 'find') task('find'); }, 700); break;
    case 'case': NV.clearObjective(); if (OB.pal0 === undefined) OB.pal0 = S.pal; task('case'); break;
    case 'choose': NV.clearObjective(); break;
    case 'ack': if (!RVL.on) say('ack', 3200); break;/* (the reveal says it in its own time) */
    case 'look': NV.clearObjective(); break;/* (half a minute of her own: nothing asked) */
    case 'rfind': NV.setObjective({ u: RU + 0.45, v: RV }); task('rfind'); break;
    case 'bag': NV.clearObjective(); pockets(true); task('bag'); break;
    case 'pocket': OB.pk = 0; pockets(); task('pocket'); break;
    case 'radio': NV.clearObjective(); inHand(); setTimeout(() => { if (OB.on && OB.s === 'radio') task('radio'); }, 700); break;
    case 'out': NV.setObjective('door'); setTimeout(() => { if (OB.on && OB.s === 'out') task('out'); }, 1600); try { window.__mikoFP.said('fp-sniff'); } catch (e) {} break;/* (2026-12-13, the owner: the first play: the scent said, firstplay.js never says it again) */
  }
}
/* the bag (inventory.js, through window.__mikoInv): 'bag' empties the pockets so the radio goes in by her own key; 'pocket' points the bag
   at the radio; 'radio' has it in hand, pocketed first if a save came back without it (so G turns it on) */
const IV = () => window.__mikoInv;
function pockets(empty) { const I = IV(); if (!I) return; try { if (empty && !I.INV.slot.some(x => x && x !== 'radio')) { I.INV.slot = [null, null]; I.INV.hand = -1; }
  const L = I.list(), j = L.findIndex(x => x.id === 'radio'); if (j >= 0) I.INV.sel = j; I.refresh(); } catch (e) {} }
const pocketed = () => { const I = IV(); return !!I && I.INV.slot.includes('radio'); };
function inHand() { const I = IV(); if (!I) return; try { if (!pocketed()) I.equip(0, 'radio'); const j = I.INV.slot.indexOf('radio'); if (j >= 0) I.INV.hand = j; I.refresh(); } catch (e) {}
  try { window.__mikoFP.said('fp-bag'); window.__mikoFP.said('fp-tools'); } catch (e) {} }/* (the bag and the pockets are known now: the pockets show at the foot) */
function begin(s) {
  if (!APT || !APT.toLocal) return; OB.on = true; OB.t = 0; OB.rWarn = false; OB.pal0 = undefined; OB.saved = ''; OB.near = ''; OB.gone = OB.rgone = 0; uncap(); hush();
  OB.start = { x: dog.pos.x, z: dog.pos.z }; OB.freed = true;/* (a resumed opening: no walking keys; the waking sets its own) */
  if (at(s) <= at('find')) placeSpecs(); else dropSpecs();
  if (at(s) <= at('rfind')) placeRadio(); else dropRadio();
  if (at(s) >= at('case')) grantGlasses('Nuit claire');/* (a save from mid-opening: the pair is hers already) */
  go(s);
}
/* the note read: keys in the door. The film (homecoming.js), then she is on the chaise by herself, the keys hers, and slowly her own eyes again */
function homeFilm() {
  OB.hold = true; OB.start = { x: dog.pos.x, z: dog.pos.z };
  const next = () => { OB.hold = false; afterHome(); OB.fromFilm = true; go('tv'); setTimeout(() => { if (!filmOn()) dogOn(); }, 650); };
  if (!homecoming(next)) next(); }
export const introOn = () => OB.on;
/* the door stays shut on her while the opening still has something for her first (flatdoor.js): open once the radio is in a pocket */
export const introHeld = () => OB.on && at(OB.s) < at('radio');/* (2026-12-14: pocketed, she may go) */
/* the flat's other things may be offered (firstplay.js): no opening, or its lines all said */
export const introLets = () => !OB.on || at(OB.s) >= at('out') && !lineEl.classList.contains('on');
const BEDU = 1.5, BEDV = 7.0;/* (the middle of the duvet) */
/* the flat's (u, height over its floor, v) in the world, and the yaw that faces (du, dv) there */
const L3 = (u, y, v) => APT.group.localToWorld(new THREE.Vector3(u, (APT.fy || 0) + y, v));
function yawTo(u, v, du, dv) { const a = L3(u, 0, v), b = L3(u + du, 0, v + dv); return Math.atan2(b.x - a.x, b.z - a.z); }
export function startIntro() {
  if (!APT || !APT.toLocal || !APT.group) return; if (WK.on) endWake(); begin('film'); OB.freed = false; OB.hold = true;
  furnish(); bedNap(true); tvSet(1, false); tvSet(2, false);/* (the bed to curl on; 2026-12-29, the owner: the TV is off in all of this) */
  setClock(START_HOUR - 1.5);
  const p = L3(BEDU, 0.56, BEDV); dog.pos.copy(p); dog.vy = 0; dog.speed = 0; dog.mv = null; dog.curl = 1; dog.lie = 0; dog.idleT = 2; dog.yaw = yawTo(BEDU, BEDV, 1, 0.55);/* (curled; when she uncurls she lies facing the foot of the bed, the window at her shoulder) */
  OB.start = { x: p.x, z: p.z };
  const n = nearestUnfound(p.x, p.z); if (n) setWallMapTarget(n.id);/* (the wall map still rings the nearest place) */
  /* f1: the two of them on their way out, over her asleep; then the dark, and her own eyes open on the same bed */
  if (!leaving(() => { OB.s = 'wake'; OB.st = 0; dog.curl = 1; dog.lie = 0; dog.pos.copy(p); dog.ry = p.y; dog.yaw = yawTo(BEDU, BEDV, 1, 0.55); bedNap(true); waking(); TH.start(); })) { OB.s = 'wake'; waking(); TH.start(); }/* (the theme, under the rain) */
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
const WK_SKIP = 2, WK_STEP = 10.72, WK_END = 11.4;
const WK = { on: false, t: 0, pts: null, fx: null, look: new THREE.Vector3(), win: null, end: null, fade: 0, warm: false, wt: 0, nb: -1 };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (a, b, x) => x <= a || x >= b ? 0 : Math.sin(Math.PI * (x - a) / (b - a));
const cssW = document.createElement('style'); cssW.textContent = `
#wakebars{position:fixed;inset:0;z-index:30;pointer-events:none}
#wakebars::before,#wakebars::after{content:'';position:absolute;left:0;right:0;height:0;background:#000;transition:height 1.4s ease}
#wakebars::before{top:0}#wakebars::after{bottom:0}
body.waking #wakebars::before,body.waking #wakebars::after{height:6vh}
#wakebars .blk{position:absolute;inset:0;background:#000;opacity:0;transition:opacity 1.3s ease}#wakebars .blk.on{opacity:1;transition:none}`;
document.head.appendChild(cssW);
const barsEl = document.createElement('div'); barsEl.id = 'wakebars'; document.body.appendChild(barsEl);
const blkEl = document.createElement('div'); blkEl.className = 'blk'; barsEl.appendChild(blkEl);/* (the dark she wakes out of: the town's programs are made ready under it, wakeWarm below) */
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
  if (!APT.group) return; S.waking = true; S.portalShut = true; WK.on = true; WK.t = 0; WK.fx = {}; if (WU.q === false) WU.q = null; NV.GB.ms = 1.5;/* (the nav grid's build, still going in a new game's first seconds: a smaller slice a frame while she sleeps) */ WK.fade = 0; OB.hold = true; WK.look.set(0, 0, 0); WK.warm = true; WK.wt = 0; WK.nb = -1; blkEl.classList.add('on');
  B.add('tlapse', 'tlfade', 'waking'); dropRain(); WK.pts = rainPts(); setClock(START_HOUR);
  const WX = window.__mikoWX; if (WX) WX.force = 'rain'; S.rainOnly = Math.max(S.rainOnly || 0, 0.4);/* (the sky grey and the rain's sound from the start) */
  WK.win = L3(1.45, 1.1, 8.9);/* (out past the glass, a little above her eyes) */
  WK.end = { c: L3(AP_UV[AP_UV.length - 1][0], 0, AP_UV[AP_UV.length - 1][1]), yaw: yawTo(2.5, 5.99, 1, 0) };/* (skipped: at the ramp's foot, turned along the room) */
  dog.wk = { curl: 1, lie: 1, br: 1, ear: 0, st: 0, yw: 0, up: 0, lk: 0, eye: 0.12, head: new THREE.Vector3() };
  S.camOverride = wakeCam;
  S.keyGate = e => { if (e.code === 'Escape' || S.menuOpen || B.contains('menuon') || B.contains('pausemenu')) return false; if (WK.t > WK_SKIP && !e.repeat) skipWake(); return true; };/* (the keys are the scene's: only a skip, after 2 s) */
}
addEventListener('pointerdown', e => { if (WK.on && WK.t > WK_SKIP && e.target === renderer.domElement && !S.menuOpen && !B.contains('menuon')) skipWake(); });/* (a tap skips too) */
const once = (k, at, fn) => { if (WK.t >= at && !WK.fx[k]) { WK.fx[k] = 1; fn(); } };
function stepWake(dt) {
  if (WK.warm && wakeWarm(dt)) { dog.idleT = 0; return; }/* (in the dark first: the scene's clock waits) */
  const t = WK.t += dt, W = dog.wk, U = WK.pts.material.uniforms;
  U.uT.value += dt; U.uRain.value = 0.85 * smooth(0, 1.2, t); U.uLit.value = 0.3 + 0.75 * TOD.dayK; U.uScale.value = renderer.domElement.height * 0.5;
  dog.idleT = 0;/* (still, but never idle: no sitting up, no shiver at the rain, actors.js) */
  if (t >= WK_END) { endWake(); return; }
  if (t > 3.2) warmStep();/* (the town's programs made ready behind the shut glass, a slice a frame: the hand-over linked ~30 at once, a 0.1 s stall; now
     most of them in the dark before (wakeWarm), this pass only what the town built near the flat since) */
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
  once('swell', 9.0, () => TH.swell());/* (her head up: the tune comes in) */
  once('step', WK_STEP, () => { const w = dog.wk; if (w) { w.curl = 0; w.lie = 0; } dog.wk = null; const [x, z] = AP_W()[0];
    moveToPose(dog.pos.x, dog.pos.y, dog.pos.z, Math.atan2(x - dog.pos.x, z - dog.pos.z), { d: 0.62, noArc: true }); });/* on her feet: she turns, in place, to the way down (the ramp) */
}
/* the waking draws none of the town (S.portalShut), so whatever of it hadn't been seen yet (signs and lit parts built near the flat since
   the boot's warm-up) was linked the moment the follow camera first looked out, ~30 programs in one frame. Through the waking it's made
   ready a few sets a frame (renderer.compileAsync: linked off the main thread), with a target bound so the keys match the main pass */
const WU = { q: null, rt: null, i: 0, nf: -1 }; window.__mikoWU = WU;/* (tests) */
/* (2026-12-14, the owner: the waking at 60. Measured: its frames were fine once every program was made, but a new game made ~90 of them
   (the town's, in the flat's light) through the sleeping shot, and each slice stalled the frame 15 to 110 ms. So the scene opens out of the
   dark: the picture black a moment while they are made in big slices, then it fades up and the clock starts. ~0.5 to 1.5 s, at most 2.6) */
function wakeWarm(dt) {
  WK.wt += dt; if (WK.wt < 0.1) return true;/* (the black drawn before the first slice) */
  const cx = camera.position.x, cz = camera.position.z, ev = EVENTS.filter(e => Math.hypot(e.F.x - cx, e.F.z - cz) < e.R), nb = ev.filter(e => e.built).length;
  let done = WU.q === false && WU.nf < 0; if (done && nb !== WK.nb) { WU.q = null; done = false; }/* (the town's sights near the flat build one every 0.25 s (events.js), 40 to 80 ms each: in the dark too, then their programs) */
  if (!done) { if (WU.q === null) WK.nb = nb; warmStep(14, 48); }
  if (WK.wt < 2.6 && (!done || nb < ev.length)) return true;
  WK.warm = false; blkEl.classList.remove('on'); if (done) WU.q = null;/* (a second, light pass later on: stepWake) */ return false;
}
function warmStep(ms = 1.5, max = 4) {
  if (WU.nf >= 0 && WU.q === false) { try { WU.nf = warmNf(WU.nf, max); } catch (e) { WU.nf = -1; } return; }/* (then the clear pass's, a few a frame) */
  if (WU.q === false) return; if (!WU.q) { WU.q = scene.children.slice(); WU.i = 0; WU.rt = new THREE.WebGLRenderTarget(1, 1); }
  const t0 = performance.now(), prev = renderer.getRenderTarget(), P = renderer.info.programs, p0 = P.length, L = [];
  scene.traverseVisible(o => { if (o.isLight && o.layers.test(camera.layers)) L.push(o); });
  const TS = { isScene: true, fog: scene.fog, environment: scene.environment, background: scene.background, traverseVisible: cb => { for (const l of L) cb(l); } };/* (the scene's lights alone, gathered once a frame: three walks its target scene for lights on every compile, the whole town each time) */
  renderer.setRenderTarget(WU.rt);
  try { while (WU.i < WU.q.length && performance.now() - t0 < ms && P.length - p0 < max) { const o = WU.q[WU.i++]; if (o.isLight || o.name === 'miko') continue; if (o.children.length) { for (const c of o.children) WU.q.push(c); if (!o.material) continue; }/* (a set: its parts one by one, so a big one's programs don't all come in one frame) */ renderer.compileAsync(o, camera, TS).catch(() => {}); } }/* (four new programs a frame at most: their linking is spread too) */
  catch (e) { WU.i = WU.q.length; } finally { renderer.setRenderTarget(prev); }
  if (WU.i >= WU.q.length) { WU.q = false; WU.nf = 0; const rt = WU.rt; WU.rt = null; setTimeout(() => rt.dispose(), 5000); }
}
/* the camera (2026-12-05: one long slow move, ending where the follow camera will be, so the hand-over is no move at all): low and close by
   her face asleep, the window soft behind; drawing back and up as she stirs, circling slowly round the foot of the bed (the rain at the
   window beside her as she looks out at it), past the window side, up over the pillows; it settles there as she stands and turns to her
   ramp, behind her and a little above (the way down the ramp in front of them both), and the follow camera takes it from there. Polar
   round her (flat u, v): angle, radius, height over the floor */
const CAM_A = [-1.15, -0.95, 2.09], CAM_R = [0.72, 0.78, 1.03], CAM_Y = [0.82, 0.84, 1.65], CAM_P = 0.75, CAM_D = 1.3;/* (the end: the follow camera's own pitch, 0.65 indoors, high enough that its line to her clears the duvet, and distance) */
const CAM_DIR = [-0.5, 0.87];/* (from her to the camera at the end: back toward the pillows and the window; behind her both ways she walks, along the bed and down the ramp) */
function wakeCam(cam, dt) {
  const t = WK.t, k0 = smooth(0, 5, t), k1 = smooth(5, WK_END, t), ky = smooth(6, WK_END, t);
  const an = k1 > 0 ? CAM_A[1] + (CAM_A[2] - CAM_A[1]) * k1 : CAM_A[0] + (CAM_A[1] - CAM_A[0]) * k0, r = k1 > 0 ? CAM_R[1] + (CAM_R[2] - CAM_R[1]) * k1 : CAM_R[0] + (CAM_R[1] - CAM_R[0]) * k0;
  const y = ky > 0 ? CAM_Y[1] + (CAM_Y[2] - CAM_Y[1]) * ky : CAM_Y[0] + (CAM_Y[1] - CAM_Y[0]) * k0;
  const [mu, mv] = APT.toLocal(dog.pos.x, dog.pos.z), pos = L3(mu + r * Math.cos(an), y + (dog.pos.y - (APT.fy || 0) - 0.56), mv + r * Math.sin(an));
  const h = dog.wk && dog.wk.head && dog.wk.head.lengthSq() > 0 ? dog.wk.head : _hd.set(dog.pos.x, dog.pos.y + 0.2, dog.pos.z);
  const tgt = _tg.copy(h).lerp(_hd.set(dog.pos.x, dog.pos.y + 0.3, dog.pos.z), smooth(9.4, WK_END - 0.2, t));/* (her face; then her, standing) */
  if (WK.look.lengthSq() === 0) WK.look.copy(tgt); else WK.look.lerp(tgt, 1 - Math.exp(-4 * dt));
  cam.position.copy(pos); cam.lookAt(WK.look); cam.fov = 40 + 6 * smooth(5, 9.6, t) + 12 * smooth(9.6, WK_END, t); cam.updateProjectionMatrix();
}
const _hd = new THREE.Vector3(), _tg = new THREE.Vector3();
/* skipped: she is on her feet at the ramp's foot, turned along the room, the camera behind her (a cut: easing from the close shot would
   pass through the bed) */
function skipWake() {
  if (!WK.on) return; const E = WK.end; dog.wk = null; dog.mv = null; bedNap(false); dog.curl = dog.lie = 0; dog.idleT = -5; dog.pos.copy(E.c); dog.vy = 0; dog.speed = 0; dog.yaw = E.yaw; dog.ry = dog.pos.y;
  endWake(0, true); TH.swell();
}
/* the hand-over: the scene's camera is where the follow camera would be (behind her, a little above), so it's eased the last few cm; the
   keys are the player's; and she walks herself down off the bed by her ramp (S.auto, main.js), slowly, the camera holding its angle
   behind her the whole way (no swing); any key of the player's and she's theirs at once. Then the fridge */
function endWake(ease, skipped) {
  if (!WK.on) return; WK.on = false; WK.warm = false; blkEl.classList.remove('on'); S.waking = false; S.portalShut = false; NV.GB.ms = 4; S.keyGate = null; OB.hold = false; dog.wk = null; dog.idleT = -5; WK.fade = 1;
  if (S.camOverride === wakeCam) S.camOverride = null;
  try { if (skipped) window.__miko.setCam(dog.yaw + Math.PI, 0.32, 1.45); else window.__miko.setCam(yawTo(...APT.toLocal(dog.pos.x, dog.pos.z), ...CAM_DIR), CAM_P, CAM_D); } catch (e) {}
  S.camEase = ease ?? 1.2;
  const WX = window.__mikoWX; if (WX) WX.force = null;/* (the weather its own again: the rain lets up) */
  B.remove('tlapse', 'waking'); setTimeout(() => B.remove('tlfade'), 2600);/* the UI fades in */
  OB.start = { x: dog.pos.x, z: dog.pos.z }; OB.st = 0; OB.t = 0;
  if (skipped) { try { window.__miko.camFree(); } catch (e) {} } else autoStart();
}
/* her way down: from where she stood on the duvet, along it to its edge by the ramp's top, a short step down onto the ramp (8 cm), down
   it (her own walk, slowed on the slope: actors.js) and off onto the rug. Flat (u, v) */
const AP_UV = [[1.3, 6.42], [1.24, 6.04], [2.5, 6.0], [2.95, 5.96]];
const AP = { on: false, pts: null, i: 0, t: 0 };
const AP_W = () => AP_UV.map(([u, v]) => toWorld(u, v));
function autoStart() { S.noKeys = true;/* (2026-12-29, the owner: no control whatsoever until she is down her ramp and still) */ AP.on = true; AP.pts = AP_W(); AP.i = 0; AP.t = 0; S.auto = autoStep; }
function autoStep(dt) {
  if (!AP.on || !S.indoor) return autoEnd(); AP.t += dt; const p = dog.pos, n = AP.pts.length;
  let [x, z] = AP.pts[AP.i], d = Math.hypot(x - p.x, z - p.z);
  if (AP.i < n - 1 && d < (AP.i ? 0.09 : 0.2)) {/* (onto the ramp's top before turning down it: it's 38 cm wide) */ AP.i++; [x, z] = AP.pts[AP.i]; d = Math.hypot(x - p.x, z - p.z); }
  const last = AP.i === n - 1; if ((last && d < 0.1) || AP.t > 14) return autoEnd();
  let tx = x, tz = z; if (AP.i >= 2 && !last && d < 0.45) { const [nx, nz] = AP.pts[AP.i + 1], k = (0.45 - d) / 0.45 * 0.6; tx += (nx - x) * k; tz += (nz - z) * k; }/* (round the corner, not to it) */
  { const [u] = APT.toLocal(p.x, p.z), k = AP.i >= 2 ? Math.max(0, Math.min(1, (u - 1.3) / 0.6)) : 0; S.camAimY = yawTo(1.5, 7, CAM_DIR[0] + (-0.97 - CAM_DIR[0]) * k, CAM_DIR[1] + (0.25 - CAM_DIR[1]) * k); }/* (down the ramp the camera comes round behind her along it, its line to her over the ramp, not across the bed's edge) */
  S.camAimP = CAM_P + 0.3 * (1 - Math.max(0, Math.min(1, ((dog.ry ?? p.y) - (APT.fy || 0)) / 0.56)));/* (down the ramp the camera rises: its line to her stays over the bed's edge) */
  const l = Math.hypot(tx - p.x, tz - p.z) || 1;
  return { dx: (tx - p.x) / l, dz: (tz - p.z) / l, mag: last ? 0.72 * Math.max(0.3, Math.min(1, d / 0.5)) : 0.72 };
}
function autoEnd() { if (!filmOn()) S.noKeys = false; S.camAimY = null; if (S.camAimP != null) { S.camAimP = 0.85; const x0 = dog.pos.x, z0 = dog.pos.z, t0 = performance.now(), iv = setInterval(() => { if (S.camAimP !== 0.85) return clearInterval(iv); if (Math.hypot(dog.pos.x - x0, dog.pos.z - z0) < 0.9 && performance.now() - t0 < 30000) return; clearInterval(iv); S.camAimP = 0.55; setTimeout(() => { if (S.camAimP === 0.55) S.camAimP = null; }, 2500); }, 200); }/* (down on the floor: the camera settles back to its usual height behind her) *//* (2026-12-05: once she has stepped off the ramp's foot: lowered there, its line back met the bed's edge behind her and camcol pulled it 85 cm in at once, a jump; held over the edge until then: at 0.72 it already met it, 0.8 held) */ if (AP.on) { AP.on = false; if (S.auto === autoStep) S.auto = null; try { window.__miko.camFree(); } catch (e) {} } return null; }
/* Continue: an opening left half way picks up where it was (at home); a save from before the opening existed never sees it */
export function resumeIntro(sv) {
  let s = null; try { s = localStorage.getItem(KEY); } catch (e) {}
  if (!s || s === 'done') return; if (!sv || !sv.indoor) { store('done'); return; }
  if (s === 'rplay' || s === 'roff' || s === 'rclose') s = 'radio';/* (the radio's old step-by-step: now one step) */ if (s === 'door') s = 'find';/* (the note read: the glasses next) */
  setTimeout(() => begin(ORDER.includes(s) ? s : 'door'), 300);
}
export function endIntro() { finish(false); }
function finish(outside) {
  if (!OB.on) return; OB.on = false; store('done'); uncap(); hush(); todoClear(); dropSpecs(); dropRadio(); NV.clearObjective(); promptEl.classList.remove('on');
  B.remove('intro', 'intro1', 'ob-glass', 'ob-radio', 'ob-noradio', 'ob-near');
  if (RVL.on) endReveal();
  S.introOut = false;
  if (outside) { const n = nearestUnfound(dog.pos.x, dog.pos.z); if (n) dog.yaw = Math.atan2(n.x - dog.pos.x, n.z - dog.pos.z); startTitle(n);/* the street held a moment, the title over it (below; the tune resolves as the picture comes up) */
    let n2 = 0; const iv = setInterval(() => { if (++n2 > 60 || (n2 > 6 && !TT.on && !B.contains('areaon') && !B.contains('discovering') && !B.contains('menuon'))) { clearInterval(iv); showObjective(); } }, 400); }/* out on the street, facing the nearest place; the night's goal on paper once the title and the street's name have gone */
  else TH.stop(2);
}

/* the door (main.js asks as Miko steps onto the landing, or presses B): held while the glasses are still to come. True if it held her.
   The radio only asks once: a second try at the door goes out, the radio still hers */
export function introDoor(key) {
  if (!OB.on || at(OB.s) >= at('radio')) return false;/* (the radio pocketed: out she goes) */
  if (!key) { const [u] = APT.toLocal(dog.pos.x, dog.pos.z), a = NV.flatXZ(u, 0.56); dog.pos.x = a.x; dog.pos.z = a.z; }/* (2026-12-10, the owner: no bounce: the shut door is a wall, she stops against it where she is, still facing it, and can walk off along it) */
  if (performance.now() - OB.holdT < 600) return true; OB.holdT = performance.now();
  if (OB.s === 'door') go('find'); else if (OB.s === 'look') go('rfind'); else if (OB.s === 'bag' || OB.s === 'pocket') { const s0 = OB.s; task(s0); }/* (one plain line, then the step's own again) */
  else if (TASK[OB.s]) task(OB.s); else say(OB.s);/* (the note first, then the glasses, the radio: whatever's next, said again) */
  return true;
}
function pickup() {
  if (OB.near === 'r') { if (!OB.r) return; OB.near = ''; promptEl.classList.remove('on'); B.remove('ob-near'); OB.rgone = 0.0001; dog.happyT = 2.5; try { sfx('jingle'); } catch (e) {} go('radio'); return; }/* (2026-12-26, the owner: "press j then q then r? For radio? It's too much": it goes in her first pocket by itself, and one key turns it on) */
  if (!OB.g) return; OB.near = ''; promptEl.classList.remove('on'); B.remove('ob-near');
  OB.gone = 0.0001;/* (a little lift and gone, in updateIntro) */ dog.happyT = 2.5; try { sfx('jingle'); } catch (e) {}
  OB.pal0 = START; go('choose'); setTimeout(() => { if (OB.on && OB.s === 'choose') grantGlasses('Nuit claire', { wear: true }); }, 420);/* (2026-12-29, the owner: "put on your glasses": one key, and they are on) */
}

export function updateIntro(dt) {
  S.light = OB.on && S.indoor;/* (the opening at home is light: main.js rests the town, core.js leaves its small things out) */
  updateFlatLife(dt); updateNote(dt); updateDoor(dt, introHeld());/* (every game: the flat's small life, the note on the fridge, the front door) */
  if (AP.on && S.auto !== autoStep) autoEnd();/* (her walk down from the bed: a key of yours took over) */
  filmStep(dt);
  TH.update(dt, { speech: lineEl.classList.contains('on') && performance.now() - (OB.lineAt || 0) < 3500, radio: radioOn() });/* (a line just said: the tune steps back while it's read) */
  if (TT.on) stepTitle(dt);
  if (RVL.on) { if (!B.contains('pausemenu') && !B.contains('menuon')) stepReveal(dt); }
  if (WK.pts && !WK.on) { const U = WK.pts.material.uniforms; WK.fade = Math.max(0, WK.fade - dt / 3); U.uT.value += dt; U.uRain.value = 0.85 * WK.fade; if (WK.fade <= 0) dropRain(); }/* (the window's rain, letting up after it) */
  if (WK.on) { if (!B.contains('pausemenu') && !B.contains('menuon')) stepWake(dt); return; }/* (the waking: the scene holds while a menu is open) */
  if (!OB.on || OB.hold || filmOn()) return; const paused = B.contains('pausemenu') || B.contains('menuon'); if (paused) return;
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
  const near = free && OB.g && !OB.gone && (OB.s === 'find' || OB.s === 'tv') && specsWorld().distanceTo(dog.pos) < (OB.s === 'tv' ? 0.62 : 1.05)/* (the TV's own spot is half a metre from them: watching it comes first) */ ? 'g' : free && OB.r && !OB.rgone && (OB.s === 'rfind' || OB.s === 'look') && radioWorld().distanceTo(dog.pos) < 1.05 ? 'r' : '';
  if (near !== OB.near) { OB.near = near; promptEl.innerHTML = near === 'g' ? '<b>X</b> put on' : '<b>X</b> pick up';/* (X, as every other thing in the flat; on touch the action button takes the words) */ promptEl.classList.toggle('on', near); B.toggle('ob-near', near); if (near) hush(); }/* (the prompt says it now: one thing on screen) */
  pickLineObj(near === 'g' ? OB.g : near === 'r' ? OB.r : null);/* (2026-12-05, the owner: the hand-drawn line round them too, pickline.js) */
  // (the line rides over an open case or radio: js/hud.js lifts the whole message slot)
  const worn = S.pal === PAIR || (S.pal !== START && S.pal !== OB.pal0);/* (Nuit claire, or any pair she picks over what she had on) */
  switch (OB.s) {
    case 'wake': if (!S.auto && OB.st > 0.8) go('note'); break;/* (down off the bed, or taken over: a breath, then the fridge) */
    case 'note': { /* the note on the fridge: the walking keys if she hasn't moved (read: 'miko-note', below) */
      const moved = Math.hypot(dog.pos.x - OB.start.x, dog.pos.z - OB.start.z) > 1.5;
      if (moved && !OB.freed) { OB.freed = true; uncap(); B.remove('intro1'); try { window.__miko.camFree(); } catch (e) {} } else if (!moved && !OB.freed && OB.st > 4) cap('WASD', '');
      if (!OB.foc && OB.freed && OB.st > 9 && !noteOpen() && !OB.near && !S.tvFocus && !S.homeUI) { OB.foc = 1; todo('note', T ? 'Hold Sniff to focus' : 'Hold [sniff] to focus', { at: w3(4.42, 1.08, 2.36), r: 0.2 }); }/* (once: her nose shows the way: focusmode.js) */
      if (OB.near || noteOpen()) uncap(); break; }
    case 'case': if (worn) startReveal(); else if (specsOpen()) go('choose'); break;
    case 'choose': if (worn) startReveal(); else if (OB.st > 3 && !specsOpen()) go('case'); break;
    case 'ack': if (RVL.on) break; if (OB.st > 1.5 && specsOpen()) toggleSpecs(false); if (OB.st > 3.4) go('look'); break;/* (a save from mid-case: the case closes, the city seen) */
    case 'look': if (OB.st > 30 && !S.homeUI && !S.tvFocus) go('rfind'); break;
    case 'bag': { const I = IV(); if (I && I.INV.open) go('pocket'); break; }/* (J: the bag open on the radio) */
    case 'pocket': { const I = IV(); if (!I) break; if (pocketed()) { if (!OB.pk) OB.pk = OB.st; if (OB.st - OB.pk > 0.7) { OB.pk = 0; if (I.INV.open) I.open(false); go('radio'); } }/* (in a pocket: a beat to see it, the bag closes, G next) */
      else if (!I.INV.open) go('bag'); break; }/* (closed without it: J again) */
    case 'radio': if (radioOn()) go('out'); break;/* (G, or the dial on R: it plays, and that's the radio learned) */
  }
  if (!S.indoor) finish(true);/* out of the door: the opening is over */
}
// X (or Enter) at the table; Q does nothing until the radio is handed over (the case's own Q still closes it)
addEventListener('keydown', e => {
  if (!OB.on || !B.contains('playing') || B.contains('menuon') || B.contains('pausemenu')) return;
  if (e.code === 'KeyQ' && at(OB.s) < at('radio') && !specsOpen()) { e.stopImmediatePropagation(); return; }
  if (e.code === 'KeyG' && (OB.s === 'bag' || OB.s === 'pocket') && !(window.__mikoInv && window.__mikoInv.INV.open)) { e.preventDefault(); e.stopImmediatePropagation(); return; }/* (2026-12-14: not yet: no grain, no other line) */
  if ((e.code === 'KeyX' || e.code === 'Enter' || e.code === 'NumpadEnter') && OB.near && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); pickup(); }
}, true);
addEventListener('miko-note', () => { if (OB.on && OB.s === 'note') go('home'); });/* (read: and there they are) */
addEventListener('miko-tv', e => { const k = e.detail && e.detail.k; if (!OB.on || OB.s !== 'tv') return; if (k === 'on' || k === 'focus') { OB.tvSeen = 1; if (k === 'focus') todoDone('tv'); } if (k === 'leave') go('find'); });/* (watched, and left: the glasses) */

/* ---------------------------------------------------------------- the scenes' frame: nothing on screen but the picture (and the line, the
   overlays, the title); letterbox bars for the street */
const cssS = document.createElement('style'); cssS.textContent = `
body.obscene>*:not(#c):not(#menu):not(#mainmenu):not(#wakebars):not(#limbo):not(#obline):not(#obreveal):not(#obring):not(#obtitle){opacity:0!important;pointer-events:none!important;transition:opacity .6s ease!important}
#obreveal{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;display:none;image-rendering:crisp-edges;image-rendering:pixelated}
#obring{position:fixed;inset:0;z-index:2;pointer-events:none;display:none}
#obtitle{position:fixed;left:0;right:0;top:36%;z-index:32;text-align:center;pointer-events:none;opacity:0;transform:translateY(8px);transition:opacity 1.2s ease,transform 1.8s ease}
#obtitle.on{opacity:1;transform:none}
#obtitle p{margin:.8em 0 0;font:italic 400 clamp(20px,2vw,30px)/1.2 var(--mk-serif);letter-spacing:.02em;color:var(--ek-paper,#efebe2);opacity:.92;text-shadow:0 1px 2px rgba(0,0,0,.4),0 2px 18px rgba(0,0,0,.55)}
#obtitle h1{margin:0;font:italic 300 clamp(46px,6.2vw,92px)/.92 var(--mk-serif);font-variation-settings:'SOFT' 100,'WONK' 1;letter-spacing:-.015em;color:var(--ek-paper,#efebe2);text-shadow:0 1px 2px rgba(0,0,0,.35),0 2px 30px rgba(0,0,0,.5)}/* (the paper's own colour, over the street) */`;
document.head.appendChild(cssS);
const rvCv = document.createElement('canvas'); rvCv.id = 'obreveal'; document.body.appendChild(rvCv);
const rvRing = document.createElement('div'); rvRing.id = 'obring'; document.body.appendChild(rvRing);
const titleEl = document.createElement('div'); titleEl.id = 'obtitle'; titleEl.innerHTML = "<h1>Miko's Life</h1><p></p>"; document.body.appendChild(titleEl);
const _v = new THREE.Vector3(), _w = new THREE.Vector3();

/* THE REVEAL (2026-12-05): the first time Miko wears Nuit claire in the opening. The case closes and her old eyes stay a moment longer
   (the dog vision put back under the new pair); she turns to the King window and the camera comes round behind her to it, the town out
   past the glass; then the frame as it is is kept (a still, on top), the new look goes on under it, and the still is worn away from her
   outward, a soft-edged circle growing over 2.5 s with a pale light at its rim; a chord. "There. Now you can see the city." Control back
   at 6 s, the follow camera eased in. Away from the living room the camera stays where it is and only the bloom plays. Later switches stay
   instant (glasses.js wear) */
const RV_TURN = 1.6, RV_SNAP = 1.9, RV_BLOOM = 2.5, RV_LINE = 3.5, RV_END = 6.0;
const RVL = { on: false, t: 0, snap: false, bt: -1, cam: false, from: new THREE.Vector3(), fLook: new THREE.Vector3(), to: new THREE.Vector3(), to2: new THREE.Vector3(), look: new THREE.Vector3(), ffov: 62, cx: 0, cy: 0, rmax: 1, old: 0 };
function startReveal() {
  if (RVL.on) return; RVL.on = true; RVL.t = 0; RVL.snap = false; RVL.bt = -1; go('ack'); store('rfind');/* (a reload from here on: the radio next, never the reveal again) */
  if (specsOpen()) toggleSpecs(false); RVL.old = OB.pal0 ?? START; setStyle(RVL.old);/* (her old eyes a moment longer: the pair is on, its look not yet) */
  S.waking = true; OB.hold = true; B.add('obscene'); hush(); uncap();
  S.keyGate = e => { if (e.code === 'Escape' || S.menuOpen || B.contains('menuon') || B.contains('pausemenu')) return false; if (RVL.bt > 0.6 && !e.repeat) RVL.t = Math.max(RVL.t, RV_END - 0.05); return true; };/* (a key, once it's blooming: done) */
  const [mu, mv] = APT.toLocal(dog.pos.x, dog.pos.z); RVL.cam = mu > 3.6 && mu < 7.1 && mv > 4.3 && mv < 9.9 && dog.pos.y - (APT.fy || 0) < 0.3;/* (in the living room, on its floor) */
  if (RVL.cam) {
    const yw = yawTo(mu, mv, 0, 1); moveToPose(dog.pos.x, dog.pos.y, dog.pos.z, yw, { d: 0.9 });/* she turns to the window */
    const cu = Math.max(3.95, Math.min(6.8, mu + 0.45)), cv = Math.max(4.5, mv - 1.9);
    RVL.from.copy(camera.position); camera.getWorldDirection(_v); RVL.fLook.copy(camera.position).addScaledVector(_v, 3); RVL.ffov = camera.fov;
    RVL.to.copy(L3(cu, 1.35, cv)); RVL.to2.copy(L3(cu - 0.08, 1.3, cv + 0.3)); RVL.look.copy(L3(mu - 0.05, 0.35, mv + 1.6));/* (her in the lower third, the window over her) */
    S.camOverride = revealCam;
  }
}
function revealCam(cam, dt) {
  const t = RVL.t, e = smooth(0, RV_TURN, t), e2 = smooth(RV_TURN, RV_END, t);
  cam.position.lerpVectors(RVL.from, RVL.to, e).lerp(RVL.to2, e2); _w.lerpVectors(RVL.fLook, RVL.look, e); cam.lookAt(_w);
  cam.fov = RVL.ffov + (50 - RVL.ffov) * e; cam.updateProjectionMatrix();
}
function grab() {
  try { const src = renderer.domElement; rvCv.width = src.width; rvCv.height = src.height; rvCv.getContext('2d').drawImage(src, 0, 0); } catch (e) { console.warn('[reveal]', e); }
  _v.set(dog.pos.x, dog.pos.y + 0.3, dog.pos.z).project(camera);
  const W = innerWidth, H = innerHeight, ok = _v.z < 1 && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1;
  RVL.cx = ok ? (_v.x * 0.5 + 0.5) * W : W / 2; RVL.cy = ok ? (-_v.y * 0.5 + 0.5) * H : H * 0.6; RVL.rmax = Math.hypot(Math.max(RVL.cx, W - RVL.cx), Math.max(RVL.cy, H - RVL.cy)) + 160;
  bloom(0); rvCv.style.display = rvRing.style.display = 'block'; RVL.bt = 0;
  setStyle(PAIR);/* (under the still: the new look) */ try { TH.chime(); } catch (e) {}
}
function bloom(k) {
  const r = RVL.rmax * Math.pow(k, 1.5), f = 70 + r * 0.22, at = `circle at ${RVL.cx.toFixed(0)}px ${RVL.cy.toFixed(0)}px`;
  rvCv.style.webkitMaskImage = rvCv.style.maskImage = `radial-gradient(${at}, transparent ${r.toFixed(0)}px, #000 ${(r + f).toFixed(0)}px)`;
  const a = 0.34 * Math.sin(Math.PI * Math.min(1, k * 1.15));
  rvRing.style.background = `radial-gradient(${at}, rgba(255,238,206,0) ${Math.max(0, r - 40).toFixed(0)}px, rgba(255,236,200,${a.toFixed(3)}) ${(r + f * 0.45).toFixed(0)}px, rgba(255,238,206,0) ${(r + f + 80).toFixed(0)}px)`;
}
function stepReveal(dt) {
  RVL.t += dt; dog.idleT = 0;
  if (RVL.t >= RV_SNAP && !RVL.snap) { RVL.snap = true; const prev = S.onFrame; S.onFrame = () => { if (prev) prev(); S.onFrame = prev; if (RVL.on) grab(); };/* (right after the frame is drawn, before the buffer is cleared: as items.js's snapshots) */ }
  if (RVL.bt >= 0) { RVL.bt += dt; const k = smooth(0, RV_BLOOM, RVL.bt); bloom(k); if (k >= 1) rvCv.style.display = rvRing.style.display = 'none'; }
  if (RVL.t >= RV_LINE && OB.lineId !== 'ack' && RVL.t < RV_END) say('ack', 3200);
  if (RVL.t >= RV_END) endReveal();
}
function endReveal() {
  if (!RVL.on) return; RVL.on = false; rvCv.style.display = rvRing.style.display = 'none'; if (RVL.bt < 0) setStyle(PAIR);/* (never left on the old eyes) */
  S.waking = false; S.keyGate = null; OB.hold = false; B.remove('obscene');
  if (S.camOverride === revealCam) { S.camOverride = null; try { window.__miko.setCam(dog.yaw + Math.PI, 0.3, 1.8); window.__miko.camFree(); } catch (e) {} S.camEase = 1.6; }
  if (OB.on && OB.s === 'ack') go('look');
}

/* THE STREET (2026-12-29, the owner: "it zooms out, and it sorta says mikos life, then it zooms out even more, and you see sorta the city
   skyline"): the first time the door lets her out. Up out of the long dip to black (main.js dipTo, out 2) close behind her on the sidewalk; the
   lens draws back down the street with the title over it, then climbs straight up between the houses, tips up from the roofs and slides away
   toward the river till all of downtown stands under the mountain. A short dark, and she's hers to run. The tune's last chord as the picture
   comes up. About 11 s. Any key after 1.5 s cuts it short */
const TT_END = 11.2, TT = { on: false, t: 0, p: new THREE.Vector3(), a: new THREE.Vector3(), o: new THREE.Vector3(), cur: new THREE.Vector3(), title: 0, res: 0 };
function startTitle(n) {
  if (TT.on || S.indoor) return; const dy = APT.doorYaw || 0; TT.o.set(Math.sin(dy), 0, Math.cos(dy)); TT.a.set(Math.cos(dy), 0, -Math.sin(dy));/* (out of the door; along the sidewalk, as leaveHome turns her) */
  if (n && (n.x - dog.pos.x) * TT.a.x + (n.z - dog.pos.z) * TT.a.z < 0) TT.a.negate();/* (the way that leads toward the nearest place) */
  dog.yaw = Math.atan2(TT.a.x, TT.a.z); dog.speed = 0; TT.p.copy(dog.pos); TT.on = true; TT.t = 0; TT.title = 0; TT.res = 0; TT.dark = false;
  { let sn = ''; try { sn = streetAt(dog.pos.x, dog.pos.z) || ''; } catch (e) {} titleEl.querySelector('p').textContent = sn; }/* (under the title, where she is) */
  S.waking = true; S.camOut = titleCam; S.camOutTgt = TT.cur; B.add('obscene', 'waking');
  S.keyGate = e => { if (e.code === 'Escape' || S.menuOpen || B.contains('menuon') || B.contains('pausemenu')) return false; if (TT.t > 1.5 && !e.repeat) TT.t = Math.max(TT.t, TT_END - 0.45); return true; };
}
addEventListener('pointerdown', e => { if (TT.on && TT.t > 1.5 && e.target === renderer.domElement) TT.t = Math.max(TT.t, TT_END - 0.45); });
const ttAt = (out, back, side, up) => out.copy(TT.p).addScaledVector(TT.a, back).addScaledVector(TT.o, side).setY(TT.p.y + up);
const smoother = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10); };
/* the move: (back along the sidewalk, out over the road, up) from the follow camera's own place to a wide one down the street; then up by
   TT_UP and out by TT_OUT, away from downtown (Place Ville Marie, the Mont-Royal behind it). The height runs well ahead of the slide, so the
   lens is over the roofs before it leaves the street. Its aim turns from her to the far towers in one slow tilt */
const TT_C1 = [-2.4, 0.62, 0.9], TT_C2 = [-13, 5.2, 4.6], TT_UP = 165, TT_OUT = 470, TT_D = new THREE.Vector3(-967, 0, 356), TT_M = new THREE.Matrix4(), TT_QA = new THREE.Quaternion(), TT_QB = new THREE.Quaternion(), TT_V = new THREE.Vector3(), TT_U = new THREE.Vector3(0, 1, 0);
function titleCam(cam, dt) {
  const t = TT.t, e = smoother(0.4, 5.6, t), up = Math.pow(smoother(3.8, 9.4, t), 1.7), out = Math.pow(smoother(4.6, 11.4, t), 2.3), tilt = smoother(5.0, 9.9, t), L = (a, b, k) => a + (b - a) * k, c = cam.position;
  ttAt(c, L(TT_C1[0], TT_C2[0], e), L(TT_C1[1], TT_C2[1], e), L(TT_C1[2], TT_C2[2], e));
  const dx = TT_D.x - TT.p.x, dz = TT_D.z - TT.p.z, d = Math.hypot(dx, dz); c.x -= dx / d * TT_OUT * out; c.z -= dz / d * TT_OUT * out; c.y += TT_UP * up;
  ttAt(TT.cur, L(1.2, 2.2, e), L(0.05, 0.3, e), L(0, 0.2, e)); TT_QA.setFromRotationMatrix(TT_M.lookAt(c, TT.cur, TT_U));
  TT_V.set(TT_D.x, TT.p.y + 95, TT_D.z); TT_QB.setFromRotationMatrix(TT_M.lookAt(c, TT_V, TT_U)); cam.quaternion.copy(TT_QA).slerp(TT_QB, tilt);
  cam.fov = 54 - 8 * tilt; cam.updateProjectionMatrix();
}
const ttDark = (v, s) => { blkEl.style.transition = `opacity ${s}s ease`; blkEl.style.opacity = v ? '1' : '0'; if (!v) setTimeout(() => { if (blkEl.style.opacity === '0') { blkEl.style.transition = ''; blkEl.style.opacity = ''; } }, s * 1000 + 60); };
function stepTitle(dt) {
  if (B.contains('pausemenu') || B.contains('menuon')) return; TT.t += dt; dog.idleT = 0;
  if (!TT.res && TT.t > 2.2) { TT.res = 1; TH.resolve(); }/* (the picture coming up out of the black: the tune's last open chord) */
  if (!TT.title && TT.t > 1.9) { TT.title = 1; titleEl.classList.add('on'); }
  if (TT.title === 1 && TT.t > 5.1) { TT.title = 2; titleEl.classList.remove('on'); }
  if (!TT.dark && TT.t > TT_END - 0.45) { TT.dark = true; ttDark(1, 0.4); titleEl.classList.remove('on'); }
  if (TT.t >= TT_END || S.indoor) endTitle();
}
function endTitle() {
  if (!TT.on) return; TT.on = false; titleEl.classList.remove('on'); if (!TT.res) { TT.res = 1; TH.resolve(); } S.waking = false; S.keyGate = null; B.remove('obscene', 'waking');
  if (S.camOut === titleCam) { S.camOut = null; S.camOutTgt = null; try { window.__miko.setCam(dog.yaw + Math.PI, 0.28, 2.8); window.__miko.camFree(); } catch (e) {} S.camEase = 0; ttDark(0, 0.7); }/* (a cut in the dark: from over the river to right behind her) */
}

/* tests: the opening from any step, in the flat (after __miko.start(); closeMenu()), never touching a save by itself beyond miko.intro:
   'wake' the waking; 'note' 'door' 'find' 'case' 'rfind' 'radio' 'out' that step; 'reveal' the glasses going on; 'title' the street (call
   __miko.dbg.leaveHome() after, if indoors) */
window.__mikoOpening = (s = 'wake') => {
  if (s === 'wake') return startIntro();
  if (s === 'reveal') { begin('choose'); OB.pal0 = START; grantGlasses('Nuit claire', { wear: true }); return 'reveal'; }
  if (s === 'title') { if (!OB.on) begin('out'); if (!S.indoor) finish(true); return S.indoor ? 'now __miko.dbg.leaveHome()' : 'title'; }
  if (ORDER.includes(s)) { begin(s); return s; } return 'steps: ' + ORDER.join(' ') + ' reveal title';
};
window.__mikoTheme = TH; window.__mikoOB = OB;
