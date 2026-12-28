/* THE FLAT'S THINGS IN THEIR OWN COLOURS (2026-12-27, the owner: "all interactive things in the apartment should remain always with no filter ( even in nuit
   claire) for example piano and computers or guitars. plants"). Whatever X does something with, every plant and every guitar are drawn green and blue into
   the mask, and core.js (kpCol) puts Human vision's colours there under every look. The flat's furniture is a few merged meshes, so most things are
   marked by a volume: a box (or an upright cylinder) in the flat's own frame, lit where what the camera sees lies inside it. The leaves and stems are
   drawn by their own meshes, swaying as they do. Miko and people before a thing stay the look's (they are in the mask first, nearer).
   A new thing: add its box to BOX, just off the floor and the wall it stands by. window.__keep for tests */
import { THREE, FLATK, VIBE, compMat } from './core.js';
import { RLT } from './reallight.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';
import { GF } from './guitarfloor.js';

/* u0, u1, y0, y1, v0, v1 (y from the floor), 1: round */
const BOX = [
  /* the studio: the keyboard on its stand, the bench, the amps, the drum kit, the two electric guitars, the map, the dog bed */
  [9.915, 10.44, 0.034, 1.3, 5.93, 7.37], [9.625, 10.05, 0.034, 0.53, 6.15, 7.165], [9.625, 10.44, 0.034, 0.46, 5.93, 6.365], [8.5, 10.44, 0.034, 1.56, 8.4, 9.93],
  [9.68, 10.045, 0.96, 2.01, 5.915, 6.03], [10.05, 10.47, 0.96, 1.975, 5.915, 6.03], [10.425, 10.479, 0.88, 2.32, 6.57, 8.63], [9.515, 10.365, 0.034, 0.26, 7.505, 8.4, 1],
  /* the bedroom: the acoustic and the bass, the TV, the spread (its sides hang over the frame), the book */
  [2.41, 2.83, 0.77, 1.91, 4.434, 4.62], [2.975, 3.38, 0.72, 1.99, 4.434, 4.62], [3.3, 3.507, 1.27, 1.96, 6.47, 7.6],
  [0.87, 2.38, 0.3, 0.61, 6.09, 7.97], [0.87, 2.38, 0.17, 0.3, 7.85, 7.97], [0.87, 2.38, 0.17, 0.3, 6.09, 6.21], [2.31, 2.38, 0.17, 0.3, 6.21, 7.85], [0.473, 0.667, 0.553, 0.62, 7.883, 8.097],
  [0.695, 2.3, 0.022, 0.565, 5.8, 6.215],/* (Miko's ramp against it: the spread hangs into it) */
  /* the living room: both desks' computers, the TV with its bar and console, the lava lamp, the records, the throw */
  [7.222, 7.85, 0.766, 1.36, 8.5, 9.37], [7.222, 7.85, 0.766, 1.3, 7.4, 8.3], [3.66, 4.09, 0.632, 1.32, 7.0, 8.42], [3.75, 3.85, 1.32, 1.52, 8.32, 8.4], [3.795, 4.005, 0.853, 1.5, 5.875, 6.085, 1], [4.34, 5.76, 0.022, 1.42, 9.5, 9.955],
  [5.05, 6.115, 0.505, 0.565, 8.45, 9.39], [5.03, 5.112, 0.03, 0.505, 8.445, 9.39],/* (the throw: its top, and the side that hangs to the floor) */
  /* the kitchen and the hall: the bowls, the tank, the tap, the washer and the dryer, the tablet, the switches */
  [3.77, 4.03, 0.012, 0.11, 3.45, 3.71, 1], [3.785, 4.02, 0.012, 0.1, 3.785, 4.02, 1], [7.1, 7.49, 0.96, 1.32, 3.86, 4.16], [6.47, 6.53, 0.958, 1.34, 3.775, 3.98], [5.3, 6.335, 0.012, 1.79, 0.44, 1.12],
  [3.24, 3.48, 1.11, 1.46, 3.23, 3.272], [3.49, 3.63, 1.05, 1.25, 0.253, 0.29], [4.18, 4.217, 1.05, 1.25, 1.39, 1.53], [7.71, 7.747, 1.05, 1.25, 5.38, 5.52], [2.223, 2.26, 1.05, 1.25, 1.29, 1.43], [9.49, 9.63, 1.05, 1.25, 4.743, 4.78],
  /* the two baths: toilets, tub, taps */
  [0.262, 0.83, 0.035, 0.95, 2.785, 3.215], [9.09, 9.585, 0.035, 0.83, 2.735, 3.165], [7.9, 9.588, 0.035, 0.6, 1.625, 2.41], [0.3, 0.46, 0.88, 1.04, 2.1, 2.14], [10.26, 10.41, 0.905, 1.065, 3.92, 3.975],
  /* the balcony: the chair, the table with its radio, the troughs on the rail */
  [1.735, 2.37, 0.024, 0.92, 8.76, 9.34], [1.29, 1.91, 0.024, 1.04, 8.75, 9.35], [0.28, 2.8, 0.74, 1.5, 10.145, 10.62],
  /* the pots the living room's own plants stand in (the pothos' come from FURN.plants), the dried flowers, the snake plant */
  [3.77, 3.94, 0.64, 0.77, 7.02, 7.18, 1], [5.86, 6.14, 0.012, 0.3, 9.58, 9.86, 1], [6.44, 6.66, 0.552, 0.71, 9.69, 9.91, 1], [3.73, 3.95, 0.853, 1.62, 6.02, 6.24, 1], [7.94, 8.2, 0.035, 0.75, 2.46, 2.76], [0.275, 0.405, 1.655, 1.765, 5.415, 5.545, 1]];
/* things that are meshes of their own, wherever they stand or roll: drawn as they are */
const NAMED = ['chess', 'homethings', 'kiddrawing', 'fridgenote', 'instantcam', 'flattoys', 'flatdeck'];

const K = { made: false, t: 0, own: [], vol: null, leaves: [], BOX, show: 0 };
const VS = new THREE.Scene(), OS = new THREE.Scene(), _m = new THREE.Matrix4(), _g = new THREE.Matrix4(), ON = [];
for (const s of [VS, OS]) { s.matrixWorldAutoUpdate = false; s.autoUpdate = false; }
OS.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0x00ffff, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const volMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { tD: { value: null }, sz: { value: new THREE.Vector2(1, 1) }, toF: { value: new THREE.Matrix4() }, toC: { value: new THREE.Matrix4() }, cv: { value: 0 } },
  vertexShader: `attribute vec3 lo,hi;attribute float rnd;varying vec3 vLo,vHi;varying float vR;void main(){vLo=lo;vHi=hi;vR=rnd;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  /* what the scene has here, brought back to the flat's frame (toC: to metres from the camera along the world's axes, unbent on the little planets; toF: to the flat) */
  fragmentShader: `uniform sampler2D tD;uniform vec2 sz;uniform mat4 toF,toC;uniform float cv;varying vec3 vLo,vHi;varying float vR;
  void main(){float d=texelFetch(tD,ivec2(gl_FragCoord.xy),0).r;if(d>0.9999999)discard;vec4 w=toC*vec4(vec3(gl_FragCoord.xy/sz,d)*2.0-1.0,1.0);w/=w.w;if(cv!=0.0)w.y+=(w.x*w.x+w.z*w.z)*cv;
    vec3 p=(toF*w).xyz;if(any(lessThan(p,vLo))||any(greaterThan(p,vHi)))discard;if(vR>0.5){vec2 q=(p.xz-(vLo.xz+vHi.xz)*0.5)/((vHi.xz-vLo.xz)*0.5);if(dot(q,q)>1.0)discard;}
    gl_FragDepth=d+0.00001;gl_FragColor=vec4(0.0,1.0,1.0,1.0);}` });/* (a hair behind the scene's own depth: a figure seen there is nearer and keeps its place; one hidden behind the thing is painted over) */

function volumes() { const L = BOX.slice(); for (const P of FURN.plants) L.push([P.u - P.r * 1.12, P.u + P.r * 1.12, P.y + 0.004, P.y + P.h + 0.012, P.v - P.r * 1.12, P.v + P.r * 1.12, 1]);
  const c = new THREE.BoxGeometry(1, 1, 1).toNonIndexed().attributes.position.array, n = c.length / 3, F = k => new Float32Array(L.length * n * k), pos = F(3), lo = F(3), hi = F(3), rd = F(1);
  L.forEach((b, j) => { for (let i = 0; i < n; i++) { const o = (j * n + i) * 3; for (let k = 0; k < 3; k++) { const y = k === 1 ? APT.fy : 0, a = b[k * 2] + y, e = b[k * 2 + 1] + y; pos[o + k] = (a + e) / 2 + c[i * 3 + k] * (e - a + 0.02); lo[o + k] = a; hi[o + k] = e; } rd[j * n + i] = b[6] ? 1 : 0; } });
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['lo', lo, 3], ['hi', hi, 3], ['rnd', rd, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, s)); const m = new THREE.Mesh(g, volMat); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; return m; }
/* a leaf mesh's twin: its own geometry, its own bending in the wind, painted flat; only: what else the mesh holds, left out */
function leafTwin(src, only) { const s = src.material, m = new THREE.MeshBasicMaterial({ vertexColors: s.vertexColors, map: s.map, alphaTest: s.alphaTest, side: s.side, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (sh, r) => { s.onBeforeCompile(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKP=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKP;').replace('#include <dithering_fragment>', (only ? `if(!(${only}))discard;` : '') + 'gl_FragColor=vec4(0.0,1.0,1.0,1.0);'); };
  const key = 'keep|' + s.customProgramCacheKey(); m.customProgramCacheKey = () => key; let t;
  if (src.isInstancedMesh) { t = new THREE.InstancedMesh(src.geometry, m, 0); t.instanceMatrix = src.instanceMatrix; t.instanceColor = null; } else t = new THREE.Mesh(src.geometry, m);
  t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.matrixWorld = src.matrixWorld; t.frustumCulled = false; t.userData.src = src; return t; }
function build() { if (!APT.group || !FURN.built || !FURN.leaves) return; const F = {}; APT.group.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || !m.customProgramCacheKey) return; const k = m.customProgramCacheKey(); if (!/^apt(pat3|glow)/.test(k)) return; const n = o.geometry.attributes.position.count; if (!F[k] || n > F[k].geometry.attributes.position.count) F[k] = o; });
  if (!F.aptglowatlas) return;/* (the monstera, flatglow.js: built a little later) */
  K.made = true; const y = APT.fy; K.leaves = [leafTwin(FURN.leaves)]; if (F.aptpat3w) K.leaves.push(leafTwin(F.aptpat3w)); if (F.aptpat3) K.leaves.push(leafTwin(F.aptpat3));
  if (F.aptpat3d) K.leaves.push(leafTwin(F.aptpat3d, 'length(vKP.xz-vec2(4.0,6.62))>0.26'));/* (all but the tripod lamp's shade) */
  K.leaves.push(leafTwin(F.aptglowatlas, `vKP.x>4.3&&vKP.x<6.2&&vKP.z>9.2&&vKP.y>${(y + 0.9).toFixed(3)}`));/* (the monstera: not the candle, the strings of lights) */
  K.vol = volumes(); K.vol.matrixWorld = APT.group.matrixWorld; }
const solid = m => m && !Array.isArray(m) && !(m.transparent && m.opacity < 0.9);
function find() { K.own.length = 0; const add = g => g && g.traverse(o => { if (o.isMesh && solid(o.material)) K.own.push(o); }); for (const n of NAMED) { add(APT.group.getObjectByName(n)); } if (APT.group.parent) for (const c of APT.group.parent.children) if (c.name === 'flattoys') add(c); if (GF.on && GF.cache[GF.on]) add(GF.cache[GF.on].grp); K.gf = GF.on; }
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
FLATK.fn = (r, cam) => { const now = performance.now(); if (!K.made) { if (now < K.t) return; K.t = now + 400; build(); if (!K.made) return; K.t = 0; } if (!APT.group.visible) return; if (now > K.t || K.gf !== GF.on) { K.t = now + 1000; find(); }
  compMat.uniforms.rlT.value.set(RLT.inside, RLT.minEv, RLT.punch, RLT.sat);/* (Human vision's film for a room; its own pre() sets it again when it is worn) */
  const u = volMat.uniforms; u.tD.value = FLATK.sceneD(); u.sz.value.set(u.tD.value.image.width, u.tD.value.image.height); u.cv.value = VIBE.curve || 0;
  _m.copy(cam.matrixWorld).setPosition(0, 0, 0).multiply(cam.projectionMatrixInverse); u.toC.value.copy(_m); const c = cam.matrixWorld.elements; _g.copy(APT.group.matrixWorld).invert().multiply(_m.makeTranslation(c[12], c[13], c[14])); u.toF.value.copy(_g);
  ON.length = 0; ON.push(K.vol); for (const t of K.leaves) if (shown(t.userData.src)) { if (t.isInstancedMesh) t.count = t.userData.src.count; ON.push(t); } VS.children = ON; r.render(VS, cam); VS.children = [];
  ON.length = 0; for (const o of K.own) if (shown(o)) ON.push(o); if (ON.length) { OS.children = ON; r.render(OS, cam); OS.children = []; } };
try { window.__keep = { K, BOX, redo() { K.vol.geometry.dispose(); K.vol = volumes(); K.vol.matrixWorld = APT.group.matrixWorld; } }; } catch (e) {}
