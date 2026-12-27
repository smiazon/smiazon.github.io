// Turns many small meshes into few, so a crowd costs what one of them used to.
import * as THREE from 'three';
import { fig } from './comic.js';

function pour(list, root) { // meshes -> one geometry in root's space
  const pos = [], nor = [], uv = [], idx = []; let n = 0; const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const o of list) {
    m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m); const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, flip = m.determinant() < 0;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); if (u) uv.push(u.getX(i), u.getY(i)); else uv.push(0, 0); }
    const c = g.index ? g.index.count : p.count; for (let i = 0; i < c; i += 3) { const a = g.index ? g.index.getX(i) : i, b = g.index ? g.index.getX(i + 1) : i + 1, d = g.index ? g.index.getX(i + 2) : i + 2; if (flip) idx.push(n + a, n + d, n + b); else idx.push(n + a, n + b, n + d); }
    n += p.count;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/** merge everything in a group by material. Objects in `keep` still move by themselves and are merged inside */
export function fuse(root, keep = []) {
  const K = new Set(keep); root.updateMatrixWorld(true);
  const one = (r) => {
    const by = new Map(), drop = [];
    const walk = (o) => { for (const c of o.children) { if (K.has(c)) continue; if (c.isMesh && !Array.isArray(c.material)) { if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(c); drop.push(c); } walk(c); } };
    walk(r); const made = []; for (const [m, l] of by) { const o = new THREE.Mesh(pour(l, r), m); o.renderOrder = l[0].renderOrder; made.push(o); }
    drop.forEach((c) => { [...c.children].forEach((q) => { if (K.has(q)) r.attach(q); }); c.removeFromParent(); });
    r.add(...made);
  };
  keep.forEach((k) => { if (k.isGroup) one(k); }); one(root); return root;
}
/** a posed figure made of nested groups becomes one skinned mesh with painted vertices: one draw, however many parts it has */
export function skin(root, joints, { rough = 0.8 } = {}) {
  root.updateMatrixWorld(true);
  const pos = [], nor = [], col = [], si = [], sw = [], idx = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color(), J = new Map(joints.map((j, i) => [j, i])), drop = []; let n = 0;
  root.traverse((o) => {
    if (!o.isMesh || !o.visible) return; let j = o; while (j && !J.has(j)) j = j.parent; const ji = j ? J.get(j) : 0, g = o.geometry, p = g.attributes.position, q = g.attributes.normal, mt = Array.isArray(o.material) ? o.material[0] : o.material; c.copy(mt.color || c.set('#888')); if (mt.metalness > 0.6) c.multiplyScalar(0.7); nm.getNormalMatrix(o.matrixWorld); drop.push(o);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); si.push(ji, 0, 0, 0); sw.push(1, 0, 0, 0); }
    const k = g.index ? g.index.count : p.count; for (let i = 0; i < k; i++) idx.push(n + (g.index ? g.index.getX(i) : i)); n += p.count;
  });
  drop.forEach((o) => o.removeFromParent());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx);
  const m = new THREE.SkinnedMesh(g, fig(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }))); root.add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(joints)); m.castShadow = true; m.frustumCulled = false; return m;
}
