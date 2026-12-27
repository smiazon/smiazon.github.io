/* Miko in a memory (2026-12-26, the owner's story brief: "Mark, Emily, and Miko together at that exact spot"): the same dog drawn a second time, see-through, somewhere else.
   Every part shares the real one's shape and bones (a skinned part bound 'detached' lands where the real one is; the group's matrix then carries it from him to the memory), so
   it breathes, blinks and flicks an ear as he does, and costs nothing when no memory is on. ghost(): made at load, hidden, so its looks are compiled with everything else */
import { THREE, scene } from './core.js';
import { D, dog } from './actors.js';
let G = null, K = null; const L = [], M = new Map(), I = new THREE.Matrix4(), _a = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();
function mat(m) { if (Array.isArray(m)) return m.map(mat); let c = M.get(m); if (c) return c; c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey; c.transparent = true; c.opacity = 0; c.depthWrite = true; c.userData.o = m.transparent ? m.opacity : 1; M.set(m, c); return c; }
function gather() { const seen = new Set(L.map(q => q.o)), kid = (o, on) => { on = on && o.visible; if (on && o.isMesh && o.layers.mask && !seen.has(o)) { let n; if (o.isSkinnedMesh) { n = new THREE.SkinnedMesh(o.geometry, mat(o.material)); n.bindMode = 'detached'; n.bind(o.skeleton, I); n.updateMatrixWorld = function (f) { THREE.Object3D.prototype.updateMatrixWorld.call(this, f); };/* (its bind matrices are ours to set) */ } else n = new THREE.Mesh(o.geometry, mat(o.material));
      n.matrixAutoUpdate = false; n.frustumCulled = false; n.castShadow = false; n.renderOrder = 3; n.name = 'ghost-' + o.name; n.userData.noFig = !!o.userData.noFig; n.layers.mask = o.layers.mask; n.userData.noOcc = n.userData.noTiny = true; G.add(n); L.push({ o, n }); }
    for (const c of o.children) kid(c, on); }; kid(D.root, true); }
export function ghost() { if (!D.root) return null; if (!G) { G = new THREE.Group(); G.name = 'mikoghost'; G.matrixAutoUpdate = false; G.visible = false; scene.add(G); } if (!K) gather(); K = true; return G; }
const shown = o => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === D.root) return true; } return true; };
/* at (x, y, z), facing yaw, a: 0..1 */
export function ghostAt(x, y, z, yaw, a) { if (!ghost()) return; if (a <= 0.02) { G.visible = false; return; } if (!G.visible) gather(); G.visible = true;
  for (const { o, n } of L) { n.visible = shown(o); if (!n.visible) continue; if (o.isSkinnedMesh) { n.bindMatrix.copy(o.bindMatrix); n.bindMatrixInverse.identity(); n.matrix.identity(); } else n.matrix.copy(o.matrixWorld); n.matrixWorldNeedsUpdate = true; }
  for (const m of M.values()) for (const c of Array.isArray(m) ? m : [m]) { c.opacity = a * c.userData.o; }
  /* from him to the memory: his own place and turn taken off, the new ones put on (his lean and his seat stay in the bones) */
  const p = D.root.position; _a.compose(_p.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(0, dog.yaw, 0)), _s).invert(); G.matrix.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, yaw, 0)), _s).multiply(_a); G.matrixWorldNeedsUpdate = true; }
export function ghostOff() { if (G) G.visible = false; }
/* one of the figures while he is there: white in Nuit claire, inked in the others (main.js FIG.roots) */
export const ghostRoots = () => G && G.visible ? [G] : [];
