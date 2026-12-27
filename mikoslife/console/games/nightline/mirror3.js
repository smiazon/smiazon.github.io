// NIGHTLINE: the road as a mirror on hills: the world is drawn once more, upside down, about the plane of the road just ahead.
import * as THREE from 'three';
export class RoadMirror {
  constructor() {
    this.rt = new THREE.WebGLRenderTarget(512, 288, { type: THREE.HalfFloatType, samples: 0 }); this.cam = new THREE.PerspectiveCamera(); this.matrix = new THREE.Matrix4();
    this.plane = new THREE.Plane(); this.clip = new THREE.Vector4(); this.q = new THREE.Vector4(); this.v = [0, 1, 2, 3, 4].map(() => new THREE.Vector3()); this.rot = new THREE.Matrix4(); this.n = new THREE.Vector3(0, 1, 0); this.p = new THREE.Vector3();
  }
  setSize(w, h) { this.rt.setSize(Math.max(64, w | 0), Math.max(64, h | 0)); }
  /** height(x, z): the land. Uses the plane under a point a little ahead of the camera */
  render(renderer, scene, camera, height) {
    const [cp, view, look, target, up] = this.v, n = this.n, p = this.p; camera.getWorldDirection(look); const h = Math.hypot(look.x, look.z) || 1, ax = camera.position.x + look.x / h * 16, az = camera.position.z + look.z / h * 16;
    const e = 7, y = height(ax, az), sx = (height(ax + e, az) - height(ax - e, az)) / (2 * e), sz = (height(ax, az + e) - height(ax, az - e)) / (2 * e); n.set(-sx, 1, -sz).normalize(); p.set(ax, y, az);
    cp.copy(camera.position); view.subVectors(p, cp); if (view.dot(n) > 0) return; view.reflect(n).negate().add(p);
    this.rot.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(this.rot).add(cp); target.subVectors(p, look).reflect(n).negate().add(p);
    const c = this.cam; c.position.copy(view); c.up.set(0, 1, 0).applyMatrix4(this.rot).reflect(n); c.lookAt(target); c.far = 900; c.near = camera.near; c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix); c.layers.set(0);
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = this.plane.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(c.matrixWorldInverse), k = this.clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), m = c.projectionMatrix.elements, q = this.q;
    q.x = (Math.sign(k.x) + m[8]) / m[0]; q.y = (Math.sign(k.y) + m[9]) / m[5]; q.z = -1; q.w = (1 + m[10]) / m[14]; k.multiplyScalar(2 / k.dot(q)); m[2] = k.x; m[6] = k.y; m[10] = k.z + 1; m[14] = k.w;
    const t = renderer.getRenderTarget(), tm = renderer.toneMapping, os = renderer.outputColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(t); renderer.toneMapping = tm; renderer.outputColorSpace = os;
  }
}
