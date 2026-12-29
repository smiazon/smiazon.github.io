// ============================================================================
//  The flat's lights (2026-12-01). Every lamp in the flat, sorted into its rooms; ceiling lights where the owner asked for them (one in
//  the entrance, four little spots over the kitchen, the dining table's pendant lit, one in each bathroom, none in the bedroom), off by
//  default; a switch by each room's door for its ceiling lights (X: a click, the rocker flips); and a little tablet on the entry wall
//  (left of the hall closet, by the front door) whose lights app, our own Hue-like page in the e-ink style, has the rooms as cards (on,
//  off, brightness), each room's lights (on, off, colour, brightness) and scenes: Default (as the flat has always been: the ceiling off,
//  the lamps on), Bright, Reading, Movie, Sunset, Calm, and three that move: Party (colours on the beat when the radio or the TV plays),
//  Rainbow (a slow sweep of hue from room to room), Horror (dim red and green, one lamp stuttering).
//  How a light changes the room: its real light (core.js LIGHTS: the ranked point lights and the light map read L.i and L.color every
//  frame, so the count of lights never changes, only their strength), its halos, and its glowing parts (the shades, bulbs and strings
//  in the flat's merged glow meshes: each vertex tagged with its fixture, aFx, and tinted in the vertex shader from one uniform array).
//  Outside at night the flat's windows on Rue King glow with what its rooms give. Saved in miko.lights (progress: a new game is Default).
// ============================================================================
import { S, THREE, addLight, LIGHTS, HALOS, TERR, clamp, damp, APTWIN, APTP } from './core.js';
import { APT } from './world.js';
import { dog } from './actors.js';
import { AU, recPlay } from './audio.js';
import { addInteraction, goTo, ACT, stopAct } from './flatact.js';
import { radioOn } from './radio.js';
import { onWipe } from './save.js';
import { FURN } from './homefurn.js';
import { TOD } from './daytime.js';
import { ACCU } from './core.js';
import { tip, learn } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */
import { fgFrame, fgArea } from './flatgi.js';/* (2026-12-21, the owner: "cove lighting in the aparmtnet" / "an area light" / "global illumination inside the aparmtnet to bounce the life out": flatgi.js) */

const KEY = 'miko.lights', NF = 32, PI = Math.PI;
// ---------------------------------------------------------------- the rooms and their lights (the flat's frame: u across, y over the floor, v deep)
const ROOMS = [['ent', 'Entrance'], ['kit', 'Kitchen'], ['din', 'Dining'], ['liv', 'Living room'], ['bed', 'Bedroom'], ['stu', 'Studio'], ['b1', 'Shower room'], ['b2', 'Bathroom'], ['bal', 'Balcony']];
/* L: the lights already there (matched by where they are: world.js, homefurn.js, wallmap.js); N: new ones, [u, y, v] (c: [intensity, range,
   falloff] each); G: where its glowing parts are ([u, y, v, r] a ball, [u0, u1, y0, y1, v0, v1] a box; the first fixture that holds a vertex has it) */
const FXS = [
  { id: 'entC', room: 'ent', name: 'Ceiling light', ceil: 1, N: [[3.25, 2.62, 1.75]], c: [1.7, 5.2, 1.5] },
  { id: 'entG', room: 'ent', name: 'Soft glow', L: [[3.0, 1.6, 1.6]] },
  { id: 'kitC', room: 'kit', name: 'Ceiling spots', ceil: 1, N: [[4.85, 2.66, 2.55], [5.7, 2.66, 2.55], [6.55, 2.66, 2.55], [7.4, 2.66, 2.55]], c: [0.75, 3.6, 1.5] },
  { id: 'kitP', room: 'kit', name: 'Pendants', L: [[5.8, 1.38, 3.83], [6.5, 1.38, 3.83], [7.2, 1.38, 3.83]], G: [[5.8, 1.48, 3.83, 0.17], [6.5, 1.48, 3.83, 0.17], [7.2, 1.48, 3.83, 0.17]] },
  { id: 'kitU', room: 'kit', name: 'Under cabinet', L: [[6.4, 1.4, 1.95], [6.2, 1.5, 2.0]], G: [[5.1, 7.72, 1.46, 1.6, 1.62, 2.02]] },
  { id: 'kitS', room: 'kit', name: 'Salt lamp', L: [[5.72, 1.2, 3.98]], G: [[5.72, 1.09, 3.98, 0.16]] },
  { id: 'kitT', room: 'kit', name: 'Aquarium', L: [[7.28, 1.44, 4.06]] },
  { id: 'dinC', room: 'din', name: 'Pendant', ceil: 1, N: [[5.72, 1.96, 5.02]], c: [1.5, 4.6, 1.6], G: [[5.72, 2.09, 5.02, 0.05]] },
  { id: 'dinK', room: 'din', name: 'Candle', L: [[5.72, 0.95, 5.02]], G: [[5.72, 0.912, 5.02, 0.03]] },
  { id: 'livF', room: 'liv', name: 'Floor lamp', L: [[4.0, 1.3, 6.62]], G: [[4.0, 1.56, 6.62, 0.24]] },
  { id: 'livA', room: 'liv', name: 'Arc lamp', L: [[5.75, 1.8, 8.75], [5.75, 1.7, 8.75]], G: [[5.75, 1.93, 8.75, 0.26]] },
  { id: 'livW', room: 'liv', name: 'Wavy lamp', L: [[5.25, 1.18, 9.65]], G: [[5.15, 5.36, 0.98, 1.32, 9.6, 9.86]] },
  { id: 'livB', room: 'liv', name: 'Light bar', L: [[3.92, 1.1, 8.36]], G: [[3.74, 3.86, 0.62, 1.54, 8.3, 8.42]] },
  { id: 'livL', room: 'liv', name: 'Lava lamp', L: [[3.9, 1.2, 5.98]], G: [[3.6, 3.96, 0.82, 1.5, 5.84, 6.12]] },
  { id: 'livG', room: 'liv', name: 'Soft glow', L: [[5.3, 2.2, 7.6]] },
  { id: 'livM', room: 'liv', name: 'Moon lamp', L: [] },/* (2026-12-06: its light, its moon and its colour are flatglow.js's) */
  { id: 'livV', room: 'liv', name: 'Cove light', L: [] },/* (2026-12-21, the owner: "cove lighting in the aparmtnet": the strip hidden on the ledge round the top of the walls; its light is the light map's, flatgi.js) */
  { id: 'bedW', room: 'bed', name: 'Bedside, window', L: [[0.43, 0.84, 8.08]], G: [[0.43, 0.82, 8.08, 0.15]] },
  { id: 'bedD', room: 'bed', name: 'Bedside, door', L: [[0.43, 0.84, 5.99]], G: [[0.43, 0.82, 5.99, 0.15]] },
  { id: 'bedG', room: 'bed', name: 'Soft glow', L: [[1.8, 1.4, 6.3]] },
  { id: 'bedV', room: 'bed', name: 'Cove light', L: [] },/* (2026-12-21, the owner: "cove lighting in the aparmtnet": over the bed and the window) */
  { id: 'stuM', room: 'stu', name: 'Map light', L: [[9.78, 2.2, 7.6]], G: [[10.32, 2.35, 7.6, 0.3]] },
  { id: 'stuF', room: 'stu', name: 'Fairy lights', L: [[8.1, 1.9, 6.9], [9.5, 1.9, 8.5]], G: [[7.2, 10.46, 2.15, 2.78, 5.95, 10.2]] },
  { id: 'stuD', room: 'stu', name: 'Desk lamp', L: [[7.51, 0.96, 8.04]], G: [[7.51, 1.0, 8.04, 0.07]] },
  { id: 'stuS', room: 'stu', name: 'Sun lamp', L: [] },/* (2026-12-06: moved behind the drums, its sun on the corner: flatglow.js) */
  { id: 'stuK', room: 'stu', name: 'Drum lights', L: [] },
  { id: 'b1L', room: 'b1', name: 'Mirror lights', L: [[0.8, 1.5, 2.6], [1.1, 1.8, 2.2]], G: [[0.25, 1.97, 1.0, 2.4, 0.25, 3.45]] },
  { id: 'b1C', room: 'b1', name: 'Ceiling light', ceil: 1, N: [[1.1, 2.62, 1.85]], c: [1.35, 4.2, 1.5] },
  { id: 'b2L', room: 'b2', name: 'Shelf lights', L: [[8.5, 1.1, 2.0], [8.7, 1.8, 3.4]], G: [[7.88, 10.46, 0.95, 2.4, 1.6, 4.62]] },
  { id: 'b2C', room: 'b2', name: 'Ceiling light', ceil: 1, N: [[9.0, 2.62, 3.1]], c: [1.35, 4.2, 1.5] },
  { id: 'balF', room: 'bal', name: 'Festoons', L: [[1.6, 1.15, 9.25]], G: [[0, 3.4, 0.86, 2.78, 8.62, 10.45]] }];
const CEIL_C = 0xffbc7c, CEIL_K = 1.6;/* (the ceiling lights: warm, and strong enough to reach the floor and the walls: 2026-12-05, the owner, "the lighting of the ceilings isnt hitting the floor or the walls well, its supposed to be orange as default"; the old warm white 0xffe4c4 read as no colour at all, so Nuit claire drew it pale blue) */
// the colours a light can take (a swatch each; -1: its own)
const PAL = [['warm', 0xffb070], ['white', 0xfff0dc], ['red', 0xff2a1a], ['orange', 0xff7a1e], ['yellow', 0xffd23a], ['green', 0x3ce060], ['teal', 0x30d0c8], ['blue', 0x3a5cff], ['violet', 0x9048ff], ['pink', 0xff3c9a]];
const PC = PAL.map(p => new THREE.Color(p[1]));
const SCENES = [['default', 'Default'], ['bright', 'Bright'], ['reading', 'Reading'], ['movie', 'Movie'], ['sunset', 'Sunset'], ['calm', 'Calm'], ['party', 'Party'], ['rainbow', 'Rainbow'], ['horror', 'Horror']];
const pal = n => PAL.findIndex(p => p[0] === n), MOVES = new Set(['party', 'rainbow', 'horror']);
const touch = () => { if (!MOVES.has(LT.sc)) LT.sc = null; };/* (a light changed by hand: a still scene is no longer what's on; a moving one keeps moving) */
// the switches by the doors (the ceiling lights of their room) and the tablet: [u, y, v, the way it faces], where Miko stands
const SW = [{ room: 'ent', at: [3.56, 1.15, 0.25, 'v+'], st: [3.56, 0.78] }, { room: 'kit', at: [4.22, 1.15, 1.46, 'u-'], st: [3.74, 1.46] },
  { room: 'din', at: [7.75, 1.15, 5.45, 'u-'], st: [7.27, 5.45] }, { room: 'b1', at: [2.22, 1.15, 1.36, 'u+'], st: [2.7, 1.36] }, { room: 'b2', at: [9.56, 1.15, 4.74, 'v+'], st: [9.3, 5.2] }];
const TAB = { at: [3.36, 1.3, 3.26, 'v-'], st: [3.36, 2.78], w: 0.2, h: 0.28 };

// ---------------------------------------------------------------- state
export const LT = { built: false, sc: 'default', fx: [], byId: {}, t: 0, beat: 0, open: false, view: 'home', room: null, dirty: true, tvOn: false, saveT: 0 };
const FXU = { c: { value: Array.from({ length: NF }, () => new THREE.Vector4(1, 1, 1, 0)) }, l: { value: new Float32Array(NF).fill(1) } };
function defaults() { for (const F of LT.fx) { F.on = !F.ceil; F.lvl = 1; F.col = -1; } LT.sc = 'default'; }
function applyScene(id) { LT.sc = id; for (const F of LT.fx) { F.col = -1; F.lvl = 1; F.on = !F.ceil; }
  const lamps = LT.fx.filter(F => !F.ceil);
  if (id === 'bright') for (const F of LT.fx) F.on = true;
  else if (id === 'reading') { for (const F of lamps) { F.col = pal('white'); F.lvl = F.room === 'bal' || F.id.endsWith('G') ? 0.5 : 1; } for (const F of LT.fx) if (F.ceil && (F.room === 'ent' || F.room === 'din')) { F.on = true; F.lvl = 0.7; } }
  else if (id === 'movie') for (const F of lamps) { F.on = F.room === 'liv' || F.id === 'kitT' || F.id === 'balF'; F.lvl = F.id === 'livB' ? 0.8 : F.id === 'livL' ? 0.7 : 0.22; if (F.id === 'livB') F.col = pal('blue'); }
  else if (id === 'sunset') lamps.forEach((F, i) => { F.col = pal(i % 3 === 1 ? 'pink' : 'orange'); F.lvl = 0.8; });
  else if (id === 'calm') lamps.forEach((F, i) => { F.col = pal(i % 2 ? 'teal' : 'blue'); F.lvl = 0.42; });
  LT.dirty = true; save(); }
function save() { LT.saveT = 0.6; }
function writeSave() { try { const fx = {}; for (const F of LT.fx) fx[F.id] = [F.on ? 1 : 0, +F.lvl.toFixed(2), F.col]; localStorage.setItem(KEY, JSON.stringify({ v: 1, sc: LT.sc, fx })); } catch (e) {} }
function load() { defaults(); try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!j || j.v !== 1) return;
  LT.sc = SCENES.some(s => s[0] === j.sc) ? j.sc : null; for (const F of LT.fx) { const s = j.fx && j.fx[F.id]; if (!s) continue; F.on = !!s[0]; F.lvl = clamp(+s[1] || 1, 0.05, 1); F.col = s[2] >= -1 && s[2] < PAL.length ? s[2] : -1; } } catch (e) {} }
onWipe.push(() => { if (LT.built) { defaults(); LT.dirty = true; if (LT.open) render(); } });/* (a new game: Default) */

// ---------------------------------------------------------------- building: the lights matched and added, the glowing parts tagged, the new models
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _c = new THREE.Color(), _c2 = new THREE.Color();
const inG = (r, u, y, v) => r.length === 4 ? (u - r[0]) ** 2 + (y - r[1]) ** 2 + (v - r[2]) ** 2 < r[3] * r[3] : u >= r[0] && u <= r[1] && y >= r[2] && y <= r[3] && v >= r[4] && v <= r[5];
function fxAt(u, y, v) { for (const F of LT.fx) if (F.G) for (const r of F.G) if (inG(r, u, y, v)) return F; return null; }
function patch(m, off) { if (m.userData.fxp) return; m.userData.fxp = 1; const o = m.onBeforeCompile, k0 = m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? m.customProgramCacheKey() : String(o);
  m.onBeforeCompile = (sh, r) => { if (o) o.call(m, sh, r); sh.uniforms.uFxC = FXU.c; sh.uniforms.uFxL = FXU.l;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float aFx;uniform vec4 uFxC[${NF}];uniform float uFxL[${NF}];`)
      .replace('#include <color_vertex>', `#include <color_vertex>\nif(aFx>-0.5){int fi=int(aFx+0.5);vec4 fc=uFxC[fi];float mx=max(vColor.r,max(vColor.g,vColor.b));vColor.rgb=mix(vColor.rgb*${off.toFixed(2)},mix(vColor.rgb,fc.rgb*mx,fc.a),uFxL[fi]);}`); };
  m.customProgramCacheKey = () => k0 + '|fx' + off; m.needsUpdate = true; }/* (a lit part off: its own colour, dimmed to unlit paper; a halo off: gone) */
function tag(o, off) { const g = o.geometry, pa = g && g.attributes.position; if (!pa || !pa.array || !g.attributes.color || g.attributes.aFx) return 0;
  _m.copy(APT.group.matrixWorld).invert().multiply(o.matrixWorld); const id = new Float32Array(pa.count).fill(-1); let n = 0;
  for (let i = 0; i < pa.count; i++) { _v.fromBufferAttribute(pa, i).applyMatrix4(_m); const F = fxAt(_v.x, _v.y - APT.fy, _v.z); if (F) { id[i] = F.idx; n++; } }
  if (!n) return 0; g.setAttribute('aFx', new THREE.BufferAttribute(id, 1)); patch(o.material, off); return n; }

function build() { if (LT.built || !APT.group || !APT.toLocal) return; LT.built = true; const t0 = performance.now(), g = APT.group, FY = APT.fy;
  g.updateMatrixWorld(true);
  LT.fx = FXS.map((d, i) => ({ ...d, idx: i, lights: [], halos: [], extra: [], on: true, lvl: 1, col: -1, cur: d.ceil ? 0 : 1, tA: 0, tc: new THREE.Color(1, 1, 1), stT: 0 }));
  for (const F of LT.fx) LT.byId[F.id] = F;
  // the lights already there, by where they are
  const apt = LIGHTS.filter(L => L.apt).map(L => { const [u, v] = APT.toLocal(L.x, L.z); return { L, u, y: L.y - FY, v }; }), used = new Set();
  for (const F of LT.fx) for (const p of F.L || []) { let best = null, bd = 0.15; for (const q of apt) { if (used.has(q.L)) continue; const d = Math.hypot(q.u - p[0], q.y - p[1], q.v - p[2]); if (d < bd) { bd = d; best = q; } }
    if (best) { used.add(best.L); F.lights.push({ L: best.L, i0: best.L.i, c0: best.L.color.clone(), u: best.u, y: best.y, v: best.v }); } else console.warn('[lights] no light at', F.id, p); }
  // the new ones (ceiling): real lights at no strength until switched on
  TERR.anchor = 0; for (const F of LT.fx) for (const p of F.N || []) { const w = g.localToWorld(_v.set(p[0], FY + p[1], p[2])), L = addLight(w.x, w.y, w.z, CEIL_C, 0, F.c[1]); L.apt = true; L.k = 1; L.dk = F.c[2]; L.p = 1;
    F.lights.push({ L, i0: F.c[0] * CEIL_K, c0: new THREE.Color(CEIL_C), u: p[0], y: p[1], v: p[2] }); } TERR.anchor = null;
  // the flat's halos (core.js) round each light or in its glow
  for (const h of HALOS) { const [u, v] = APT.toLocal(h.x, h.z), y = h.y - FY; if (y < -0.5 || y > 3 || u < -0.5 || u > 11 || v < -0.5 || v > 10.6) continue;
    let F = fxAt(u, y, v); if (!F) for (const G of LT.fx) if (G.lights.some(l => Math.hypot(l.u - u, l.y - y, l.v - v) < 0.45)) { F = G; break; }
    if (F) F.halos.push({ h, a0: h.a, c0: new THREE.Color(h.r, h.g, h.b) }); }
  buildModels(); buildDrama(); buildDay();
  // the glowing parts: the merged lit and glow meshes, the halo points, and the lone glows (the sun lamp's sun and beam, the arc lamp's cone, the lava lamp's wash)
  let nt = 0; g.traverse(o => { const m = o.material; if (!m || Array.isArray(m) || o === MOD.glow || o === MOD.wash || o.userData.noFx) return;
    if (o.isPoints && m.isPointsMaterial && m.vertexColors && m.toneMapped === false) nt += tag(o, 0);
    else if (o.isMesh && m.isMeshBasicMaterial && m.vertexColors && (m.color.getHex() === 0x9a8a78 || m.toneMapped === false)) nt += tag(o, 0.2);
    else if (o.isMesh && m.isMeshBasicMaterial && !m.vertexColors && (m.blending === THREE.AdditiveBlending || !m.map) && o !== MOD.screen.m) { _v.setFromMatrixPosition(o.matrixWorld); g.worldToLocal(_v); const F = fxAt(_v.x, _v.y - FY, _v.z); if (F) F.extra.push({ m, c0: m.color.clone(), off: m.blending === THREE.AdditiveBlending ? 0 : 0.25 }); } });/* (a glow's own colour: an additive one fades out, a lit bar dims to its fitting) */
  load(); for (const F of LT.fx) { F.cur = F.on ? F.lvl : 0; F.tA = F.col < 0 ? 0 : 1; if (F.col >= 0) F.tc.copy(PC[F.col]); }
  regInteractions(); buildWindows(); LT.dirty = true;
  console.info('[lights]', LT.fx.length, 'fixtures,', LT.fx.reduce((s, F) => s + F.lights.length, 0), 'lights,', LT.fx.reduce((s, F) => s + F.halos.length, 0), 'halos,', nt, 'glowing vertices tagged,', Math.round(performance.now() - t0), 'ms'); }

// ---------------------------------------------------------------- the models: ceiling fittings, the dining pendant's glow, the switch plates and rockers, the tablet
const MOD = { glow: null, rock: null, screen: null, sw: [] };
function bake(list, fxAttr) { let n = 0; const gs = list.map(p => { const q = p.g.index ? p.g.toNonIndexed() : p.g.clone(); q.applyMatrix4(p.m); n += q.attributes.position.count; return q; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), A = fxAttr ? new Float32Array(n) : null; let o = 0;
  gs.forEach((q, i) => { const c = _c.set(list[i].c), k = q.attributes.position.count; P.set(q.attributes.position.array, o * 3); N.set(q.attributes.normal.array, o * 3); for (let j = 0; j < k; j++) { c.toArray(C, (o + j) * 3); if (A) A[o + j] = list[i].fx ?? -1; } o += k; q.dispose(); });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (A) r.setAttribute('aFx', new THREE.BufferAttribute(A, 1)); r.computeBoundingSphere(); return r; }
const M4 = (u, y, v, sx, sy, sz, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(u, y, v), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(sx, sy, sz));
const FACE = { 'u+': PI / 2, 'u-': -PI / 2, 'v+': 0, 'v-': PI };/* (a plate's front looks this way: its +z turned by ry) */
function buildModels() { const g = APT.group, FY = APT.fy, HC = FY + 2.75, body = [], glow = [], wash = [], DISC = new THREE.CircleGeometry(1, 32).rotateX(PI / 2);
  const CY = new THREE.CylinderGeometry(1, 1, 1, 28), BX = new THREE.BoxGeometry(1, 1, 1), SP = new THREE.SphereGeometry(1, 16, 10), DOME = new THREE.SphereGeometry(1, 24, 8, 0, 2 * PI, 0, PI / 2);
  for (const F of LT.fx) { if (!F.ceil) continue;
    if (F.id === 'dinC') { const [u, , v] = F.N[0]; glow.push({ g: CY, m: M4(u, FY + 2.118, v, 0.37, 0.004, 0.37), c: 0xfff4e4, fx: F.idx }, { g: SP, m: M4(u, FY + 2.08, v, 0.045, 0.04, 0.045), c: 0xfff8ec, fx: F.idx }); continue; }/* (the black dome over the table: its mouth and bulb) */
    for (const [u, , v] of F.N) { const r = F.id === 'kitC' ? 0.055 : 0.15;/* (the kitchen's little spots; a flush dome elsewhere) */
      body.push({ g: CY, m: M4(u, HC - 0.008, v, r + 0.012, 0.016, r + 0.012), c: 0xe8e4dc }); glow.push({ g: DOME, m: M4(u, HC - 0.016, v, r, r * (F.id === 'kitC' ? 0.25 : 0.42), r, 0, PI), c: F.id === 'kitC' ? 0xe8dccb : 0xfff6ea, fx: F.idx });
      wash.push({ g: DISC, m: M4(u, HC - 0.004, v, r * (F.id === 'kitC' ? 4 : 5), 1, r * (F.id === 'kitC' ? 4 : 5)), c: F.id === 'kitC' ? 0x5a4a38 : 0x7a644c, fx: F.idx }); } }/* (2026-12-06, the owner: the kitchen's spots were a haze: a tight bright ring round each now, the light on the counter doing the rest) *//* (and its light on the ceiling round it: the ceiling is lit from below by nothing else) */
  // switch plates (one rocker each, drawn instanced so it can flip) and the tablet
  const plate = (at, w, h, d, c) => { const [u, y, v, f] = at, ry = FACE[f], nx = Math.sin(ry), nz = Math.cos(ry); body.push({ g: BX, m: M4(u + nx * d / 2, FY + y, v + nz * d / 2, w, h, d, ry), c }); };
  /* (2026-12-28, the owner: "make the light switches look normal in the apartment") an ordinary wall switch at its real size: a white plate of 7 by 11.5 cm
     with soft corners, its two screws, the rocker in a thin shadow line. The big dark frame and the glow round it are gone */
  { const W = 0.0352, H = 0.0575, R = 0.006, sh = new THREE.Shape(); sh.moveTo(-W + R, -H); sh.lineTo(W - R, -H); sh.quadraticCurveTo(W, -H, W, -H + R); sh.lineTo(W, H - R); sh.quadraticCurveTo(W, H, W - R, H); sh.lineTo(-W + R, H); sh.quadraticCurveTo(-W, H, -W, H - R); sh.lineTo(-W, -H + R); sh.quadraticCurveTo(-W, -H, -W + R, -H);
    const PL = new THREE.ExtrudeGeometry(sh, { depth: 0.0028, bevelEnabled: true, bevelThickness: 0.0024, bevelSize: 0.0018, bevelSegments: 3, curveSegments: 5 }), SC = new THREE.CylinderGeometry(0.0032, 0.0032, 0.0012, 12).rotateX(PI / 2);
    for (const s of SW) { const [u, y, v, f] = s.at, ry = FACE[f], nx = Math.sin(ry), nz = Math.cos(ry), at = (g, dy, d, c, sx = 1, sy = 1, sz = 1) => body.push({ g, m: M4(u + nx * d, FY + y + dy, v + nz * d, sx, sy, sz, ry), c });
      at(PL, 0, 0.0002, 0xf4f2ec); at(BX, 0, 0.0052, 0x8f8b82, 0.0352, 0.0692, 0.0012);/* (the shadow line round the rocker) */
      for (const k of [-1, 1]) { at(SC, k * 0.0484, 0.0056, 0xdedbd2); at(BX, k * 0.0484, 0.0062, 0x9a968c, 0.0046, 0.0008, 0.0006); } } }/* (a screw above and below, its slot level) */
  plate(TAB.at, TAB.w + 0.016, TAB.h + 0.016, 0.011, 0x2a2a2c);/* the tablet: a slim dark slab, its screen on top */
  { const [u, y, v, f] = TAB.at, ry = FACE[f]; plate([u, y - TAB.h / 2 - 0.035, v, f], 0.05, 0.012, 0.02, 0x2a2a2c); }/* (its little wall cradle) */
  const pm = new THREE.MeshLambertMaterial({ vertexColors: true });/* (the walls have their light baked, these small things only the lamps': a fifth of their own colour, or a white switch is a black hole at night) */
  pm.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * 0.17;'); }; pm.customProgramCacheKey = () => 'flatplate';
  const bm = new THREE.Mesh(bake(body), pm); g.add(bm);
  const gm = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); patch(gm, 0.22); MOD.glow = new THREE.Mesh(bake(glow, true), gm); g.add(MOD.glow);
  { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of [[0, 1], [0.15, 0.7], [0.45, 0.22], [0.75, 0.05], [1, 0]]) gr.addColorStop(t, `rgba(255,255,255,${a})`); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
    const tx = new THREE.CanvasTexture(c), wm = new THREE.MeshBasicMaterial({ map: tx, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const geo = bake(wash, true); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); { const uv = geo.attributes.uv.array, du = DISC.toNonIndexed().attributes.uv.array; for (let i = 0; i < wash.length; i++) uv.set(du, i * du.length); }
    patch(wm, 0); MOD.wash = new THREE.Mesh(geo, wm); MOD.wash.renderOrder = 2; g.add(MOD.wash); }
  /* the rocker: a thin slab, a hair domed, that tips a little to the side that is pressed */
  const rk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0326, 0.0666, 0.005), new THREE.MeshLambertMaterial({ color: 0xfbfaf5, emissive: 0xfbfaf5, emissiveIntensity: 0.21 }), SW.length); rk.frustumCulled = false; MOD.rock = rk; g.add(rk);
  SW.forEach((s, i) => { s.i = i; s.flip = 0; s.want = 0; setRock(s); });
  // the screen: a canvas, glowing softly (its picture follows the lights, scr())
  const cv = document.createElement('canvas'); cv.width = 200; cv.height = 280; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(TAB.w - 0.012, TAB.h - 0.012), new THREE.MeshBasicMaterial({ map: tx, color: 0xb8b4ac, toneMapped: false }));
  { const [u, y, v, f] = TAB.at, ry = FACE[f]; sm.position.set(u + Math.sin(ry) * 0.0115, FY + y, v + Math.cos(ry) * 0.0115); sm.rotation.y = ry; }
  g.add(sm); MOD.screen = { m: sm, cv, tx, t: 0 }; }
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
function setRock(s) { const [u, y, v, f] = s.at, ry = FACE[f]; _p.set(u + Math.sin(ry) * 0.0066, APT.fy + y, v + Math.cos(ry) * 0.0066); _q.setFromEuler(_e.set((s.flip - 0.5) * 0.15, ry, 0, 'YXZ'));
  MOD.rock.setMatrixAt(s.i, _m.compose(_p, _q, _s)); MOD.rock.instanceMatrix.needsUpdate = true; }

// ---------------------------------------------------------------- the lava lamp and the aquarium, more drama (2026-12-05, the owner: "with the lava lamp and fish tank
// make the lights more dramatic"): painted light, no new lamps. The lava lamp: a big warm wash on the wall behind it that rises and falls with
// the wax and breathes with it, a pool of it on the floor and on the ceiling, and its own lamp stronger, pulsing. The aquarium: water caustics
// crawling over the ceiling above it, and its lamp shimmering. Both take the colour their light is given
const DR = { lava: null, tank: null, t: 0, kW: 0.62, kF: 0.34, kL: 1.7, kC: 1.1, kT: 1.15 };/* (strengths: the lava's wall wash, its floor and ceiling, its lamp; the caustics, the tank's lamp) */
const softTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, a] of [[0, 1], [0.2, 0.62], [0.5, 0.2], [0.78, 0.05], [1, 0]]) gr.addColorStop(t, `rgba(255,255,255,${a})`); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
function buildDrama() { const g = APT.group, FY = APT.fy, add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.noFx = true; m.renderOrder = 2; g.add(m); return m; };
  const L = FURN.lava; if (L && LT.byId.livL) { const tx = softTex(), mk = () => new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const wall = add(new THREE.PlaneGeometry(1.9, 1.9), mk()); wall.rotation.y = PI / 2;
    const fc = [new THREE.PlaneGeometry(2.4, 2.4).rotateX(-PI / 2).translate(L.u + 0.55, FY + 0.022, L.v), new THREE.PlaneGeometry(2.2, 2.2).rotateX(PI / 2).translate(L.u + 0.35, FY + 2.735, L.v)];
    const P = new Float32Array(36), U = new Float32Array(24); fc.forEach((q, i) => { const n = q.toNonIndexed(); P.set(n.attributes.position.array, i * 18); U.set(n.attributes.uv.array, i * 12); });
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(P, 3)); fg.setAttribute('uv', new THREE.BufferAttribute(U, 2)); const fm = mk(); fm.side = THREE.DoubleSide;
    DR.lava = { F: LT.byId.livL, wall, fl: add(fg, fm), c0: new THREE.Color(1, 0.42, 0.1) }; }
  const T = FURN.tank; if (T && LT.byId.kitT) { const [u, v] = T, uT = { value: 0 }, uC = { value: new THREE.Color() };
    const cm = new THREE.ShaderMaterial({ uniforms: { uT, uC }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `uniform float uT;uniform vec3 uC;varying vec2 vU;
float cau(vec2 p,float t){vec2 i=p;float c=1.0;for(int n=0;n<4;n++){float tt=t*(1.0-3.5/float(n+1));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));c+=1.0/length(vec2(p.x/(sin(i.x+tt)/0.005),p.y/(cos(i.y+tt)/0.005)));}
  c/=4.0;c=1.17-pow(c,1.4);return pow(abs(c),7.0);}
void main(){vec2 q=vU-0.5;float f=1.0-smoothstep(0.12,0.5,length(q));if(f<0.002)discard;float c=cau(mod(vU*9.42,6.283)-250.0,uT*0.5+23.0);c=min(c,1.4)+0.03;gl_FragColor=vec4(uC*c*f,1.0);}` });
    /* (2026-12-05: on the ceiling only. The patch on the kitchen wall beside the tank was the owner's "white disc on a wall near the kitchen/fish
       tank": side-on, its round fade read as a pale disc in every look, the ripples lost in it) */
    const tg = new THREE.PlaneGeometry(1.9, 1.9).rotateX(PI / 2).translate(u, FY + 2.735, v);
    DR.tank = { F: LT.byId.kitT, m: add(tg, cm), uT, uC, c0: new THREE.Color(0.45, 0.85, 1.0) }; } }
const lit = (o, k) => _c.copy(o.c0).lerp(o.F.tc, o.F.tA).multiplyScalar(o.F.cur * k);
function updDrama(dt, indoor) { if (!indoor) return; DR.t += dt; const t = DR.t, FY = APT.fy;
  if (DR.lava) { const D = DR.lava, L = FURN.lava, gl = L.glow || 1, y = L.base + clamp(L.track, 0.04, 0.26);
    D.wall.position.set(3.638, FY + y + 0.22, L.v + Math.sin(t * 0.11) * 0.07); D.wall.scale.setScalar(0.92 + 0.12 * (gl - 0.85) + 0.05 * Math.sin(t * 0.29));/* (the wash rides with the wax) */
    D.wall.material.color.copy(lit(D, DR.kW * gl)); D.fl.material.color.copy(lit(D, DR.kF * gl));
    for (const l of D.F.lights) l.L.i *= DR.kL * gl; }/* (its lamp: stronger, breathing with the wax) */
  if (DR.tank) { const D = DR.tank; D.uT.value = t; const sh = 0.86 + 0.14 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1.1); D.uC.value.copy(lit(D, DR.kC * sh)); for (const l of D.F.lights) l.L.i *= DR.kT * sh; } }

// ---------------------------------------------------------------- daylight (2026-12-05, the owner: by day "only shine sun through the windows and the balcony door. make
// the dark areas still dark"): indoors the day's sky and sun barely reach (core.js APTL dayH/A/S); the light comes in at the glass instead. The
// sun's patches: each pane cast along the sun onto the floor (soft-edged, warm, golden in the golden hour) while the sun stands in front of it;
// and the sky's light, a soft daylight lamp just inside each window that fades into the room, so the far corners stay dark
// panes: [axis the wall runs along, from, to, the wall's place, its outward way (u, v), sill, head, share]
const PANES = [['u', 4.12, 5.02, 10.12, [0, 1], 0.15, 2.6, 1], ['u', 5.32, 6.22, 10.12, [0, 1], 0.15, 2.6, 1], ['u', 7.63, 8.525, 10.12, [0, 1], 0.15, 2.6, 1], ['u', 8.825, 9.72, 10.12, [0, 1], 0.15, 2.6, 1],
  ['u', 0.43, 1.33, 8.46, [0, 1], 0.15, 2.6, 0.7], ['u', 1.63, 2.52, 8.46, [0, 1], 0.15, 2.6, 0.7], ['v', 8.74, 9.84, 3.47, [-1, 0], 0.02, 2.1, 0.75]];/* (the bedroom's and the balcony door's under the balcony's roof: less) */
const DAYL = [[5.17, 1.6, 9.35, [0, 1], 0, [5.17, 1.375, 9.965, 1.05, 1.225]], [8.68, 1.6, 9.35, [0, 1], 0, [8.675, 1.375, 9.965, 1.045, 1.225]], [1.48, 1.6, 7.75, [0, 1], 0.7, [1.475, 1.375, 8.36, 1.045, 1.225]], [4.15, 1.4, 9.3, [-1, 0], 0.75, [3.63, 1.06, 9.29, 0.55, 1.04]]];/* [u, y, v, the window's outward way, under the balcony, its opening on the room's side: centre u, y, v, half width, half height (2026-12-21, the owner: "an area light": the window's light a rectangle of sky in the light map, flatgi.js)] */
const DAY = { m: null, lights: [], i: 2.2 };
function buildDay() { const g = APT.group, FY = APT.fy, n = PANES.length, P = new Float32Array(n * 12), C = new Float32Array(n * 12), U = new Float32Array(n * 8), I = [];
  for (let k = 0; k < n; k++) { U.set([0, 0, 1, 0, 1, 1, 0, 1], k * 8); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setIndex(I);
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.filter = 'blur(5px)'; q.fillStyle = '#fff'; q.fillRect(9, 9, 46, 46);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.userData.noFx = true; m.frustumCulled = false; m.renderOrder = 2; m.visible = false; g.add(m); DAY.m = m;
  TERR.anchor = 0; for (const d of DAYL) { const w = g.localToWorld(_v.set(d[0], FY + d[1], d[2])), L = addLight(w.x, w.y, w.z, 0xdfe8ff, 0, 5.2); L.apt = true; L.k = 1; L.dk = 1.25; L.p = 0; DAY.lights.push({ L, d }); const a = d[5]; fgArea(L, g, a, [-d[3][0], -d[3][1]], a[3], a[4]); }/* (2026-12-21, the owner: "an area light") */ TERR.anchor = null; }
const _sc = new THREE.Color();
function updDay(dt, indoor) { if (!DAY.m) return; const sn = TOD.sun, cR = APTP.cR, sR = APTP.sR, su = sn.x * cR - sn.z * sR, sv = sn.x * sR + sn.z * cR, sy = sn.y, dk = S.dayK || 0;
  const up = clamp((sy - 0.03) / 0.12, 0, 1), sun = dk * up * up * (3 - 2 * up), on = indoor && dk > 0.01;
  _sc.setRGB(1, 0.95, 0.86).lerp(_c2.setRGB(1, 0.68, 0.36), clamp(TOD.g * 1.2, 0, 1));/* (the sun's colour: golden in the golden hour) */
  for (const o of DAY.lights) { const [, , , n, bal] = o.d, f = clamp((su * n[0] + sv * n[1]) * 2, 0, 1); o.L.i = on ? DAY.i * dk * (bal ? 0.55 : 1) * (0.7 + 0.5 * f * sun) : 0; o.L.color.setRGB(0.86, 0.9, 1).lerp(_sc, 0.5 * f * sun); }
  DAY.m.visible = on && sun > 0.01; if (!DAY.m.visible) return;
  const P = DAY.m.geometry.attributes.position, C = DAY.m.geometry.attributes.color, FY = APT.fy + 0.021;
  PANES.forEach(([ax, s0, s1, at, n, y0, y1, sh], k) => { const f = su * n[0] + sv * n[1], vis = sun * sh * clamp((f - 0.02) / 0.25, 0, 1) * 0.55;
    [[s0, y0], [s1, y0], [s1, y1], [s0, y1]].forEach(([s, y], j) => { let t = y / Math.max(sy, 0.03), dx = -su * t, dz = -sv * t; const hl = Math.hypot(dx, dz); if (hl > 4.2) { dx *= 4.2 / hl; dz *= 4.2 / hl; }/* (a low sun: the patch reaches no further than the room) */
      const pu = ax === 'u' ? s : at, pv = ax === 'u' ? at : s; P.setXYZ(k * 4 + j, pu + dx, FY, pv + dz); C.setXYZ(k * 4 + j, _sc.r * vis, _sc.g * vis, _sc.b * vis); }); });
  P.needsUpdate = C.needsUpdate = true; }

// ---------------------------------------------------------------- the lamps' colours into the look (core.js accSw): the colours given to the lamps that are on, strongest
// first (four at most, alike ones counted as one); none given (or out of the flat) and the look keeps its own
const ACCW = [];
function updAcc(dt, indoor) { ACCW.length = 0;
  if (indoor) for (const F of LT.fx) { if (F.cur < 0.04 || F.tA < 0.3) continue; const w = F.cur * F.tA * Math.max(1, F.lights.length) * (F.ceil ? 1.5 : 1), c = F.tc; let hit = null;
    for (const a of ACCW) if (Math.abs(a.c.r - c.r) + Math.abs(a.c.g - c.g) + Math.abs(a.c.b - c.b) < 0.3) { hit = a; break; } if (hit) hit.w += w; else ACCW.push({ c, w }); }
  ACCW.sort((a, b) => b.w - a.w); const n = Math.min(4, ACCW.length); if (n) { ACCU.n = n; for (let i = 0; i < n; i++) ACCU.c[i].copy(ACCW[i].c); }
  ACCU.k = damp(ACCU.k, n ? 1 : 0, 3, dt); if (!n && ACCU.k < 0.01) { ACCU.k = 0; ACCU.n = 0; } }

// the flat's windows from outside, at night: its panes in the town's façade (core.js FACM, APTWIN) take the light its rooms give
const WIN = { on: false };
function buildWindows() { const W = APTWIN; W.aptWB.value.set(APTP.ox, APTP.oz, APTP.cR, APTP.sR); W.aptWL.value.w = APT.fy; WIN.on = true; }

// ---------------------------------------------------------------- the switches and the tablet, in the flat's one choice (flatact.js)
const click = (on, w) => { const c = AU.ctx; if (!c || !AU.on || !AU.sfx) return; if (recPlay('click', { vol: 0.09, rate: on ? 1.15 : 0.9, vary: 0.03 })) return;
  const o = c.createOscillator(), gn = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.value = on ? 1900 : 1500; gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.04, t + 0.003); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); o.connect(gn); gn.connect(AU.sfx); o.start(t); o.stop(t + 0.06); };
const ceilOf = room => LT.fx.filter(F => F.ceil && F.room === room);
export function toggleCeiling(room) { const C = ceilOf(room), on = !C.some(F => F.on); for (const F of C) { F.on = on; if (on && F.lvl < 0.05) F.lvl = 1; } touch(); LT.dirty = true; save(); const s = SW.find(q => q.room === room); click(on); return on; }
/* the entrance's ceiling light for a scene (the ending: Emily flips it on her way in), nothing saved; says how it was */
export function hallLight(on) { const C = ceilOf('ent'); if (!LT.built || !C.length) return null; const was = C.some(F => F.on); if (was !== on) { for (const F of C) { F.on = on; if (on && F.lvl < 0.05) F.lvl = 1; } LT.dirty = true; click(on); } return was; }
function regInteractions() {
  for (const s of SW) { const [u, y, v] = s.at, name = ROOMS.find(r => r[0] === s.room)[1];
    addInteraction({ k: 'lsw_' + s.room, label: () => ceilOf(s.room).some(F => F.on) ? 'X turn off the light' : 'X turn on the light', r: 0.95, p: [u, y, v], size: 0.26, hi: false,
      near: L => L.y < 0.35 ? Math.hypot(L.u - s.st[0], L.v - s.st[1]) : null, use: () => { goTo(s.st, [u, v]); toggleCeiling(s.room); } }); }
  const [u, y, v] = TAB.at; addInteraction({ k: 'ltablet', label: 'X lights', r: 0.8, p: [u, y, v], size: 0.34, hi: false,
    near: L => L.y < 0.35 ? Math.hypot(L.u - TAB.st[0], (L.v - TAB.st[1]) * 0.8) : null, use: () => { goTo(TAB.st, [u, v]); openApp(); } }); }

// ---------------------------------------------------------------- every frame (home.js): scenes, easing, and the lights, glows, halos written
const hsl = (h, s, l) => _c2.setHSL(((h % 1) + 1) % 1, s, l);
export function updateLights(dt, L, indoor, tvOn) { if (!LT.built) { if (APT.group && APT.toLocal) build(); if (!LT.built) return; }
  LT.t += dt; const t = LT.t, sc = LT.sc, music = radioOn() || !!tvOn, ph = (t * 2) % 1;/* (Party: 120 a minute when something's playing) */
  if (music && ph < LT.beat) LT.bn = (LT.bn || 0) + 1; LT.beat = ph;
  LT.music = music; LT.pm = sc === 'party' && music ? (LT.pm || 0) + dt : 0; if (LT.pm > 5) learn('party-music');/* (2026-12-13, the owner: learn-by-doing tips) */
  if (LT.saveT > 0 && (LT.saveT -= dt) <= 0) writeSave();
  const fast = sc === 'party' || sc === 'horror';
  for (const F of LT.fx) { let lv = F.on ? F.lvl : 0, tc = F.col >= 0 ? PC[F.col] : null, ri = ROOMS.findIndex(r => r[0] === F.room);
    if (F.on && !F.ceil) {
      if (sc === 'party') { tc = music ? hsl((LT.bn || 0) * 0.17 + F.idx * 0.23, 1, 0.5) : hsl(t * 0.03 + F.idx * 0.15, 1, 0.5); lv *= music ? 0.4 + 0.6 * Math.exp(-ph * 5) : 0.78 + 0.12 * Math.sin(t * 1.1 + F.idx); }
      else if (sc === 'rainbow') { tc = hsl(t * 0.035 + ri / ROOMS.length, 0.9, 0.5); lv *= 0.9; }
      else if (sc === 'horror') { tc = F.idx % 3 === 1 ? PC[pal('green')] : PC[pal('red')];
        lv *= 0.34 * (0.85 + 0.15 * Math.sin(t * 23 + F.idx * 7) * Math.sin(t * 5.3 + F.idx));
        if (F.id === 'livF') { if ((F.stT -= dt) < 0) { F.stOff = !F.stOff && Math.random() < 0.55; F.stT = F.stOff ? 0.04 + Math.random() * 0.22 : 0.08 + Math.random() * 1.6; } if (F.stOff) lv = 0; else lv = 0.6 * F.lvl; } } }/* (the floor lamp stutters) */
    F.cur = fast ? damp(F.cur, lv, 18, dt) : damp(F.cur, lv, 5, dt); if (Math.abs(F.cur - lv) < 0.002) F.cur = lv;
    const ta = tc ? 1 : 0; F.tA = damp(F.tA, ta, fast ? 14 : 4, dt); if (tc) F.tc.lerp(tc, 1 - Math.exp(-dt * (fast ? 14 : 4)));
    for (const l of F.lights) { l.L.i = l.i0 * F.cur; l.L.color.copy(l.c0).lerp(F.tc, F.tA); }
    for (const h of F.halos) { h.h.a = h.a0 * F.cur; _c.copy(h.c0).lerp(F.tc, F.tA); h.h.r = _c.r; h.h.g = _c.g; h.h.b = _c.b; }
    for (const x of F.extra) x.m.color.copy(x.c0).lerp(F.tc, F.tA).multiplyScalar(x.off + (1 - x.off) * F.cur);
    FXU.c.value[F.idx].set(F.tc.r, F.tc.g, F.tc.b, F.tA); FXU.l.value[F.idx] = F.cur; }
  updDrama(dt, indoor); updDay(dt, indoor); updAcc(dt, indoor); fgFrame(dt, indoor, LT, DAY);/* (2026-12-21, the owner: "cove lighting in the aparmtnet / ... global illumination inside the aparmtnet": the coves take their fixture's colour, flatgi.js) */
  // the rockers ease to their room's state
  for (const s of SW) { const w = ceilOf(s.room).some(F => F.on) ? 1 : 0; if (s.flip !== w) { s.flip = clamp(s.flip + Math.sign(w - s.flip) * dt * 14, 0, 1); setRock(s); } }
  // outside at night: the flat's panes give what its rooms do (the living room's on the left of the King front, the studio's on the right)
  if (WIN.on) { const night = clamp(1 - (S.dayK || 0) * 2.2, 0, 1), show = !indoor && night > 0.02, W = APTWIN; W.aptWS.value.w = show ? 1 : 0;
    if (show) for (const [room, u] of [['liv', W.aptWL.value], ['stu', W.aptWS.value]]) { let r = 0, gg = 0, b = 0; for (const F of LT.fx) if (F.room === room) for (const l of F.lights) { const k = l.L.i * (l.L.k ?? 1) * 0.16; r += l.L.color.r * k; gg += l.L.color.g * k; b += l.L.color.b * k; }
      u.x = Math.min(1.6, r) * night; u.y = Math.min(1.6, gg) * night; u.z = Math.min(1.6, b) * night; } }
  if (indoor) scr(dt);
  if (LT.open && (LT.uiT = (LT.uiT || 0) + dt) > 0.25) { LT.uiT = 0; refreshDots(); } }
// the tablet's own little picture: the scene and a dot a room, redrawn a few times a second while near
function scr(dt) { const S0 = MOD.screen; if (!S0 || (S0.t -= dt) > 0) return; S0.t = LT.sc === 'party' || LT.sc === 'rainbow' || LT.sc === 'horror' ? 0.15 : 0.6;
  const q = S0.cv.getContext('2d'), W = S0.cv.width, H = S0.cv.height; q.fillStyle = '#efebe2'; q.fillRect(0, 0, W, H);
  q.fillStyle = '#1f1d1a'; q.font = 'italic 300 30px Literata, Georgia, serif'; q.fillText('Lights', 18, 48); q.fillStyle = '#5f5a52'; q.font = '500 13px Inter, sans-serif';
  q.fillText((SCENES.find(s => s[0] === LT.sc) || [0, ''])[1].toUpperCase(), 18, 72); q.fillStyle = 'rgba(31,29,26,.2)'; q.fillRect(18, 86, W - 36, 1);
  ROOMS.forEach(([id], i) => { const x = 18 + (i % 3) * 58, y = 104 + Math.floor(i / 3) * 56; const c = roomCol(id); q.strokeStyle = 'rgba(31,29,26,.3)'; q.strokeRect(x + 0.5, y + 0.5, 48, 44);
    if (c) { q.fillStyle = c; q.fillRect(x + 4, y + 4, 41, 37); } });
  S0.tx.needsUpdate = true; }
function roomCol(room) { let r = 0, g = 0, b = 0, n = 0, on = 0; for (const F of LT.fx) if (F.room === room) { n++; if (F.cur > 0.02) { on += F.cur; for (const l of F.lights) { _c.copy(l.c0).lerp(F.tc, F.tA); r += _c.r * F.cur; g += _c.g * F.cur; b += _c.b * F.cur; } } }
  if (!on) return null; const m = Math.max(r, g, b) || 1, k = 0.35 + 0.65 * Math.min(1, on / n); return `rgb(${(r / m * 255 * k) | 0},${(g / m * 255 * k) | 0},${(b / m * 255 * k) | 0})`; }

// ---------------------------------------------------------------- the app: an e-ink page over the room. Rooms (cards), a room's lights, scenes
const css = document.createElement('style'); css.textContent = `
#lightsapp{position:fixed;inset:0;z-index:7;display:none;align-items:center;justify-content:center;background:rgba(20,18,15,.42);opacity:0;transition:opacity .3s var(--ek-ease,ease);user-select:none}
#lightsapp.on{display:flex}#lightsapp.in{opacity:1}
#lightsapp .la{position:relative;width:min(calc(100vw - 32px),780px);max-height:min(88vh,720px);overflow:auto;box-sizing:border-box;padding:22px 26px 24px}
#lightsapp .la.ref{animation:ekRefresh .3s var(--ek-ease,ease) both}
#lightsapp .hd{display:flex;align-items:baseline;gap:14px;margin-bottom:16px}
#lightsapp h2{margin:0;flex:1;font:italic 300 clamp(26px,3.4vw,36px)/1 var(--ek-serif);color:var(--ek-ink)}
#lightsapp .lv{font:400 13px/1 var(--ek-sans);color:var(--ek-ink-2);background:none;border:0;padding:6px 4px;cursor:pointer}
#lightsapp .lv:hover,#lightsapp .lv:focus-visible{color:var(--ek-ink)}
#lightsapp .sc{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 18px;padding-bottom:16px;border-bottom:1px solid var(--ek-rule)}
#lightsapp .sc .mk-btn{padding:8px 12px;cursor:pointer}
#lightsapp .rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
#lightsapp .card{border:1px solid var(--ek-rule);border-radius:2px;padding:12px 12px 10px;background:var(--ek-paper)}
#lightsapp .card.off{background:var(--ek-paper-2)}
#lightsapp .rt{display:flex;align-items:center;gap:8px}
#lightsapp .rn{flex:1;text-align:left;background:none;border:0;padding:4px 0;font:400 17px/1.2 var(--ek-serif);color:var(--ek-ink);cursor:pointer}
#lightsapp .rn:hover,#lightsapp .rn:focus-visible{font-style:italic}
#lightsapp .rn small{display:block;margin-top:3px;font:400 11.5px/1 var(--ek-sans);color:var(--ek-ink-3)}
#lightsapp .dot{width:12px;height:12px;border-radius:50%;border:1px solid var(--ek-rule-2);flex:none}
#lightsapp .tg{flex:none;position:relative;width:42px;height:24px;border-radius:12px;border:1px solid var(--ek-ink);background:var(--ek-paper);cursor:pointer;padding:0}
#lightsapp .tg::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:var(--ek-ink-3);transition:transform .18s var(--ek-ease,ease),background .18s}
#lightsapp .tg[aria-pressed=true]{background:var(--ek-ink)}#lightsapp .tg[aria-pressed=true]::after{transform:translateX(18px);background:var(--ek-paper)}
#lightsapp input[type=range]{width:100%;margin:10px 0 2px;accent-color:#1f1d1a;cursor:pointer}
#lightsapp input[type=range]:disabled{opacity:.35}
#lightsapp .li{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center;padding:12px 0;border-top:1px solid var(--ek-rule)}
#lightsapp .li:first-of-type{border-top:0}
#lightsapp .li .nm{font:400 17px/1.2 var(--ek-serif);color:var(--ek-ink)}
#lightsapp .li .row{grid-column:1/-1;display:flex;align-items:center;gap:14px}
#lightsapp .li .row input{flex:1;margin:0}
#lightsapp .sw{display:flex;gap:5px;flex:none}
#lightsapp .sw button{width:20px;height:20px;border-radius:50%;border:1px solid var(--ek-rule-2);padding:0;cursor:pointer}
#lightsapp .sw button.own{background:conic-gradient(from 0deg,#ffb070,#ffe0b0,#ffb070)}
#lightsapp .sw button[aria-pressed=true]{outline:1.5px solid var(--ek-ink);outline-offset:2px}
#lightsapp :focus-visible{outline:1.5px solid var(--ek-ink);outline-offset:2px}
#lightsapp .rm .hd2{display:flex;align-items:center;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--ek-rule)}
#lightsapp .rm .hd2 input{flex:1;margin:0}
#lightsapp .k{font:500 10.5px/1 var(--ek-sans);letter-spacing:.12em;color:var(--ek-ink-2);margin:0 0 8px}
@media (max-width:560px){#lightsapp .la{padding:16px 16px 18px}#lightsapp .li .row{flex-wrap:wrap}#lightsapp .sw{order:2}}
`; document.head.appendChild(css);
const APP = document.createElement('div'); APP.id = 'lightsapp'; APP.innerHTML = '<div class="la mk-panel" role="dialog" aria-label="Lights"></div>'; document.body.appendChild(APP);
const PG = APP.firstChild, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const roomFx = r => LT.fx.filter(F => F.room === r), anyOn = r => roomFx(r).some(F => F.on);
const roomLvl = r => { const A = roomFx(r).filter(F => F.on); return A.length ? A.reduce((s, F) => s + F.lvl, 0) / A.length : 1; };
const tg = (on, act, id, lab) => `<button class="tg" aria-pressed="${on}" data-a="${act}" data-id="${id}" aria-label="${esc(lab)}"></button>`;
function render(ref = true) { const fo = document.activeElement && PG.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  if (LT.view === 'room' && LT.room) { const r = LT.room, nm = ROOMS.find(q => q[0] === r)[1], on = anyOn(r);
    PG.innerHTML = `<div class="hd"><h2>${esc(nm)}</h2><button class="lv" data-a="back" data-key="back"><kbd>X</kbd> back</button></div>
      <div class="rm"><div class="hd2">${tg(on, 'room', r, nm).replace('<button', '<button data-key="rt"')}<input type="range" min="5" max="100" value="${Math.round(roomLvl(r) * 100)}" data-a="rlvl" data-id="${r}" data-key="rl" aria-label="${esc(nm)}" ${on ? '' : 'disabled'}></div>
      ${roomFx(r).map(F => `<div class="li"><span class="nm">${esc(F.name)}</span>${tg(F.on, 'fx', F.id, F.name).replace('<button', `<button data-key="t${F.id}"`)}
        <div class="row"><input type="range" min="5" max="100" value="${Math.round(F.lvl * 100)}" data-a="lvl" data-id="${F.id}" data-key="l${F.id}" aria-label="${esc(F.name)}" ${F.on ? '' : 'disabled'}>
        <div class="sw">${[-1, ...PAL.keys()].map(i => `<button class="${i < 0 ? 'own' : ''}" style="${i < 0 ? '' : `background:#${PC[i].getHexString()}`}" aria-pressed="${F.col === i}" aria-label="${i < 0 ? 'own' : PAL[i][0]}" data-a="col" data-id="${F.id}" data-c="${i}" data-key="c${F.id}${i}"></button>`).join('')}</div></div></div>`).join('')}</div>`; }
  else { PG.innerHTML = `<div class="hd"><h2>Lights</h2><button class="lv" data-a="leave" data-key="leave"><kbd>X</kbd> leave</button></div>
      <div class="k">SCENES</div><div class="sc">${SCENES.map(([id, nm]) => `<button class="mk-btn${LT.sc === id ? ' on' : ''}" data-a="scene" data-id="${id}" data-key="s${id}" aria-pressed="${LT.sc === id}">${nm}</button>`).join('')}</div>
      <div class="k">ROOMS</div><div class="rooms">${ROOMS.map(([r, nm]) => { const on = anyOn(r), n = roomFx(r).filter(F => F.on).length;
        return `<div class="card${on ? '' : ' off'}"><div class="rt"><span class="dot" data-dot="${r}"></span><button class="rn" data-a="open" data-id="${r}" data-key="o${r}">${esc(nm)}<small>${on ? `${n} on` : 'Off'}</small></button>${tg(on, 'room', r, nm).replace('<button', `<button data-key="t${r}"`)}</div>
          <input type="range" min="5" max="100" value="${Math.round(roomLvl(r) * 100)}" data-a="rlvl" data-id="${r}" data-key="r${r}" aria-label="${esc(nm)}" ${on ? '' : 'disabled'}></div>`; }).join('')}</div>`; }
  if (ref) { PG.classList.remove('ref'); void PG.offsetWidth; PG.classList.add('ref'); }
  refreshDots(); if (fo) { const e = PG.querySelector(`[data-key="${fo}"]`); if (e && !e.disabled) e.focus({ preventScroll: true }); } }
function refreshDots() { for (const d of PG.querySelectorAll('[data-dot]')) { const c = roomCol(d.dataset.dot); d.style.background = c || 'transparent'; } }
PG.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || !LT.open) return; const a = b.dataset.a, id = b.dataset.id;
  if (a === 'leave') { closeApp(); return; } if (a === 'back') { LT.view = 'home'; render(); return; }
  if (a === 'open') { LT.view = 'room'; LT.room = id; render(); const f = PG.querySelector('[data-key="rt"]'); if (f) f.focus({ preventScroll: true }); return; }
  if (a === 'scene') { applyScene(id); click(true); render(false); return; }
  if (a === 'room') { const on = !anyOn(id); for (const F of roomFx(id)) { F.on = on; if (on && F.lvl < 0.05) F.lvl = 1; } click(on); }
  else if (a === 'fx') { const F = LT.byId[id]; F.on = !F.on; click(F.on); }
  else if (a === 'col') { const F = LT.byId[id], c = +b.dataset.c; F.col = c; if (!F.on) F.on = true; LT.sc = null; click(true); }
  else return; touch(); LT.dirty = true; save(); render(false); });
PG.addEventListener('input', e => { const b = e.target; if (!LT.open || b.type !== 'range') return; const v = clamp(+b.value / 100, 0.05, 1);
  if (b.dataset.a === 'lvl') LT.byId[b.dataset.id].lvl = v; else if (b.dataset.a === 'rlvl') for (const F of roomFx(b.dataset.id)) if (F.on) F.lvl = v; touch(); LT.dirty = true; save(); });
PG.addEventListener('change', e => { if (e.target.type === 'range' && LT.open) render(false); });
export function openApp() { if (ACT.on || !LT.built) return; ACT.on = 'lights'; ACT.t = 0; ACT.hint = ''; ACT.onStop = hideApp; S.homeUI = true; LT.open = true; LT.view = 'home'; LT.room = null;
  document.body.classList.add('tvfocus'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
  render(); APP.classList.add('on'); requestAnimationFrame(() => APP.classList.add('in')); setTimeout(() => APP.classList.add('in'), 30); click(true); }
function hideApp() { if (LT.sc === 'party' && !LT.music) tip('party-music', 'Party dances to music. Try {radio}', { ttl: 10, ok: () => LT.sc === 'party' && !LT.music });/* (2026-12-13, the owner: learn-by-doing tips) without music the Party scene only drifts */
  LT.open = false; APP.classList.remove('in'); if (document.activeElement && APP.contains(document.activeElement)) document.activeElement.blur(); setTimeout(() => { if (!LT.open) APP.classList.remove('on'); }, 320); }
export function closeApp() { if (ACT.on === 'lights') stopAct(); else hideApp(); }
function back() { if (LT.view === 'room') { const r = LT.room; LT.view = 'home'; render(); const f = PG.querySelector(`[data-key="o${r}"]`); if (f) f.focus({ preventScroll: true }); } else closeApp(); }
// keys while it's open (capture, before home.js and the game): X back a page (then away), a step away too; Tab, the arrows, Enter and Space are the page's
const focusables = () => [...PG.querySelectorAll('button,input')].filter(e => !e.disabled);
addEventListener('keydown', e => { if (!LT.open || ACT.on !== 'lights' || S.menuOpen) return; const k = e.code;
  if (k === 'Escape' || e.metaKey || e.ctrlKey) return;/* (ESC: the menu's) */
  const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); }, cur = document.activeElement, inP = cur && PG.contains(cur);
  if (/^Key[WASD]$/.test(k)) { if (!e.repeat) closeApp(); return; }
  if (k === 'KeyX' || k === 'Backspace') { if (!e.repeat) back(); eat(); return; }
  if (k === 'Tab' || k === 'Enter' || k === 'Space' || k === 'NumpadEnter') { if (!inP) { const f = focusables()[0]; if (f) f.focus({ preventScroll: true }); eat(); return; } e.stopImmediatePropagation(); return; }/* (the page's own) */
  if (/^Arrow/.test(k)) { if (inP && cur.type === 'range' && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.stopImmediatePropagation(); return; }
    const L = focusables(); let i = inP ? L.indexOf(cur) : -1; i = k === 'ArrowDown' || k === 'ArrowRight' ? Math.min(L.length - 1, i + 1) : Math.max(0, i - 1); if (L[i]) { L[i].focus({ preventScroll: true }); L[i].scrollIntoView({ block: 'nearest' }); } eat(); return; }
  eat(); }, true);
APP.addEventListener('pointerdown', e => { if (e.target === APP) closeApp(); });/* (a tap off the page: away) */
try { window.__mikoLights = { DR, DAY, LT, FXU, openApp, closeApp, applyScene, toggleCeiling, render, SW, TAB }; } catch (e) {}/* (for tests) */
