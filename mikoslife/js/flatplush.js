// ============================================================================
//  The flat's soft toys and small things, sculpted in Blender (2026-12-27, the owner: "update the 3d monkey hanging on the lamp in the apartment
//  and make it look better. same with the choppy low rez 3d models in the apartment like the ducks or other things that arent refined").
//  data/blender/flat_toys_build.py -> assets/props/flat_toys.bin. put() notes where one goes while the flat is built; when both are there they
//  become two meshes: the cloth ones in the sofa's own fabric (fabric.js: terry pile, its sheen), the rubber and china ones glossy.
// ============================================================================
import { THREE } from './core.js';
import { FL, mergeFab, fabricMat } from './fabric.js';
import { mergeParts } from './boats.js';

const SRC = 'assets/props/flat_toys.bin?v=1', PUT = [], T = { models: null, group: null, fy: 0, ms: null };
const lin = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)), rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(lin);
fetch(SRC).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(4, true), at = 8 + n; T.models = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n)));
  for (const k in T.models) for (const p of T.models[k]) { const q = new Uint16Array(b, at + p.pos, p.n * 3), nn = new Int8Array(b, at + p.nor, p.n * 3), P = new Float32Array(p.n * 3), N = new Float32Array(p.n * 3); for (let i = 0; i < p.n * 3; i++) { const a = i % 3; P[i] = p.lo[a] + q[i] / 65535 * (p.hi[a] - p.lo[a]); N[i] = nn[i] / 127; }
    p.P = new THREE.BufferAttribute(P, 3); p.N = new THREE.BufferAttribute(N, 3); p.I = new THREE.BufferAttribute(new Uint16Array(b, at + p.idx, p.t * 3), 1); p.ao = new Uint8Array(b, at + p.ao, p.n); }
  build(); }).catch(e => console.warn('[toys] the sculpted things did not load:', e));
/* a part's corners in its colour, darker in the creases */
function geo(p, c) { const g = new THREE.BufferGeometry(), k = rgb(c), C = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) { const a = p.ao[i] / 255; for (let j = 0; j < 3; j++) C[i * 3 + j] = k[j] * a; } g.setAttribute('position', p.P); g.setAttribute('normal', p.N); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(p.I); return g; }
/* what: a model's name; u y v in the flat, y over the floor; a: the way it faces; s: its size; col: other colours by part ({main, light, ...}) */
export function put(what, u, y, v, a = 0, s = 1, col = null) { PUT.push([what, u, y, v, a, s, col]); }
export function toysInto(group, fy) { T.group = group; T.fy = fy; build(); }
/* rubber and china: they give a little of their own colour back, so a yellow duck stays yellow by lamplight */
function shine() { const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x404040 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.16;'); }; m.customProgramCacheKey = () => 'flattoyshine'; return m; }
const KIND = { fur: FL.terry, knit: FL.knit };
function build() { if (!T.models || !T.group || T.ms) return; const soft = [], shiny = [], flat = [], mkF = [], mkL = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const [what, u, y, v, a, s, col] of PUT) for (const p of T.models[what] || []) { const m = new THREE.Matrix4().compose(new THREE.Vector3(u, T.fy + y, v), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s)), e = { g: geo(p, col && col[p.tag] !== undefined ? col[p.tag] : p.c), m };
    if (what === 'monkey') { if (p.kind in KIND) mkF.push({ ...e, w: KIND[p.kind] }); else mkL.push(e); } else if (p.kind in KIND) soft.push({ ...e, w: KIND[p.kind] }); else (p.kind === 'gloss' ? shiny : flat).push(e); }
  T.ms = [new THREE.Mesh(mergeFab([[soft, FL.terry]]), fabricMat()), new THREE.Mesh(mergeParts(shiny), shine()), new THREE.Mesh(mergeParts(flat), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0a08 }))];
  /* (2026-12-27, the owner: "make the lamp monkey white too") the monkey is a figure of its own: its coat white all over where people are (layer 1 the figures, 5 white, 6 ink: core.js figFlat), its eyes, smile and seams ink */
  if (mkF.length) { const f = new THREE.Mesh(mergeFab([[mkF, FL.terry]]), T.ms[0].material), l = new THREE.Mesh(mergeParts(mkL), T.ms[1].material); f.layers.enable(1); f.layers.enable(5); l.layers.enable(1); l.layers.enable(6); T.ms.push(f, l); }
  T.ms.forEach((m, i) => { m.name = 'flattoys' + i; T.group.add(m); }); T.group.updateMatrixWorld(true); }
