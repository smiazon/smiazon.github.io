// NIGHTLINE — particles: sparks, tire smoke, skid marks, speed streaks, light trails
import * as THREE from 'three';

const ptVert = /* glsl */`
  attribute float aLife; attribute float aSize; attribute vec3 aColor;
  varying float vLife; varying vec3 vColor;
  void main(){
    vLife = aLife; vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (300.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;

export class Sparks {
  constructor(scene, n = 500) {
    this.n = n; this.i = 0;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.size = new Float32Array(n); this.col = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('aLife', new THREE.BufferAttribute(this.life, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    const m = new THREE.ShaderMaterial({
      vertexShader: ptVert,
      fragmentShader: /* glsl */`varying float vLife; varying vec3 vColor;
        void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); if (vLife <= 0.0) discard;
        gl_FragColor = vec4(vColor * a * min(1.0, vLife * 3.0) * 4.0, 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.layers.set(1);
    scene.add(this.mesh); this.geo = g;
  }
  emit(x, y, z, nx, nz, count, speed = 8, color = [1, 0.6, 0.2]) {
    for (let k = 0; k < count; k++) {
      const i = this.i = (this.i + 1) % this.n;
      this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
      const s = speed * (0.4 + Math.random());
      this.v[i * 3] = (nx + (Math.random() - 0.5) * 1.6) * s; this.v[i * 3 + 1] = Math.random() * s * 0.7; this.v[i * 3 + 2] = (nz + (Math.random() - 0.5) * 1.6) * s;
      this.life[i] = 0.3 + Math.random() * 0.5; this.size[i] = 0.12 + Math.random() * 0.12;
      this.col[i * 3] = color[0]; this.col[i * 3 + 1] = color[1] * (0.7 + Math.random() * 0.5); this.col[i * 3 + 2] = color[2];
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      this.v[i * 3 + 1] -= 18 * dt;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      if (this.p[i * 3 + 1] < 0.02) { this.p[i * 3 + 1] = 0.02; this.v[i * 3 + 1] *= -0.4; this.v[i * 3] *= 0.7; this.v[i * 3 + 2] *= 0.7; }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aLife.needsUpdate = true;
    this.geo.attributes.aSize.needsUpdate = true; this.geo.attributes.aColor.needsUpdate = true;
  }
}

export class Smoke {
  constructor(scene, n = 260) {
    this.n = n; this.i = 0;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.size = new Float32Array(n); this.col = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('aLife', new THREE.BufferAttribute(this.life, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    const m = new THREE.ShaderMaterial({
      vertexShader: ptVert,
      fragmentShader: /* glsl */`varying float vLife; varying vec3 vColor;
        void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.1, length(d)); if (vLife <= 0.0) discard;
        gl_FragColor = vec4(vColor, a * min(1.0, vLife * 0.8) * 0.12); }`,
      transparent: true, depthWrite: false,
    });
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.layers.set(1);
    scene.add(this.mesh); this.geo = g;
  }
  emit(x, y, z, vx, vz, tint = [0.32, 0.33, 0.4]) {
    const i = this.i = (this.i + 1) % this.n;
    this.p[i * 3] = x + (Math.random() - 0.5) * 0.4; this.p[i * 3 + 1] = y + 0.2; this.p[i * 3 + 2] = z + (Math.random() - 0.5) * 0.4;
    this.v[i * 3] = vx * 0.25 + (Math.random() - 0.5) * 2; this.v[i * 3 + 1] = 0.8 + Math.random(); this.v[i * 3 + 2] = vz * 0.25 + (Math.random() - 0.5) * 2;
    this.life[i] = 0.9 + Math.random() * 0.7; this.size[i] = 0.9;
    this.col[i * 3] = tint[0]; this.col[i * 3 + 1] = tint[1]; this.col[i * 3 + 2] = tint[2];
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt; this.size[i] += dt * 2.6;
      this.v[i * 3] *= 1 - dt * 1.5; this.v[i * 3 + 2] *= 1 - dt * 1.5;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aLife.needsUpdate = true; this.geo.attributes.aSize.needsUpdate = true; this.geo.attributes.aColor.needsUpdate = true;
  }
}

export class Skids {
  constructor(scene, n = 1400) {
    this.n = n; this.i = 0;
    this.pos = new Float32Array(n * 4 * 3); this.alpha = new Float32Array(n * 4);
    const idx = [];
    for (let k = 0; k < n; k++) { const b = k * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aA', new THREE.BufferAttribute(this.alpha, 1));
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      vertexShader: `attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, vA * 0.75); }`,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.layers.set(1);
    scene.add(this.mesh); this.geo = g; this.dirty = false;
  }
  add(a, b, w, alpha) { // a,b: {x,y,z} segment along the ground
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
    if (L < 0.05 || L > 6) return;
    const nx = -dz / L * w / 2, nz = dx / L * w / 2;
    const k = this.i = (this.i + 1) % this.n, o = k * 12;
    const P = this.pos;
    P[o] = a.x + nx; P[o + 1] = a.y + 0.03; P[o + 2] = a.z + nz;
    P[o + 3] = a.x - nx; P[o + 4] = a.y + 0.03; P[o + 5] = a.z - nz;
    P[o + 6] = b.x - nx; P[o + 7] = b.y + 0.03; P[o + 8] = b.z - nz;
    P[o + 9] = b.x + nx; P[o + 10] = b.y + 0.03; P[o + 11] = b.z + nz;
    for (let j = 0; j < 4; j++) this.alpha[k * 4 + j] = alpha;
    this.dirty = true;
  }
  update() { if (this.dirty) { this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aA.needsUpdate = true; this.dirty = false; } }
  clear() { this.alpha.fill(0); this.geo.attributes.aA.needsUpdate = true; }
}

const fwd2 = new THREE.Vector3();
/** world-space streaks that whip past the camera at speed */
export class SpeedLines {
  constructor(scene, n = 70) {
    this.n = n;
    const g = new THREE.BoxGeometry(0.011, 0.011, 1).translate(0, 0, -0.5);
    this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.7, 2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(g, this.mat, n); this.mesh.frustumCulled = false; this.mesh.layers.set(1);
    scene.add(this.mesh);
    this.pts = Array.from({ length: n }, () => new THREE.Vector3(1e5, 0, 0));
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.tmp = new THREE.Vector3();
  }
  update(dt, cam, vel, intensity, nitro) {
    const spd = vel.length();
    this.mat.opacity = Math.min(0.3, intensity * 0.3);
    this.mat.color.setRGB(0.7 + nitro * 0.3, 0.85 + nitro * 0.4, 1.1 + nitro * 0.6);
    if (intensity <= 0.01) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const dir = this.tmp.copy(vel).normalize();
    const fwd = this.fwd || (this.fwd = new THREE.Vector3()), rel = this.rel || (this.rel = new THREE.Vector3()), right = this.right || (this.right = new THREE.Vector3()); cam.getWorldDirection(fwd); right.set(-fwd.z, 0, fwd.x).normalize();
    this.q.setFromUnitVectors(rel.set(0, 0, -1), fwd2.copy(dir).negate());
    const len = Math.min(14, spd * 0.12);
    for (let i = 0; i < this.n; i++) {
      const p = this.pts[i];
      rel.copy(p).sub(cam.position);
      if (rel.dot(fwd) < -2 || rel.length() > 70) {
        // respawn ahead in a hollow cylinder around the travel line
        const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 9;
        const ahead = 20 + Math.random() * 45;
        p.copy(cam.position).addScaledVector(fwd, ahead).addScaledVector(right, Math.cos(a) * r); p.y += Math.sin(a) * r * 0.6 + 1;
      }
      this.s.set(1, 1, len);
      this.m.compose(p, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** ribbon trail following a moving point (tail-light streaks) */
export class Trail {
  constructor(scene, color, n = 26, width = 0.075) {
    this.n = n; this.w = width; this.pts = []; this.active = false;
    this.pos = new Float32Array(n * 2 * 3); this.a = new Float32Array(n * 2);
    const idx = [];
    for (let k = 0; k < n - 1; k++) { const b = k * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aA', new THREE.BufferAttribute(this.a, 1));
    g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: 0 } },
      vertexShader: `attribute float aA; varying float vA; void main(){ vec4 v = modelViewMatrix * vec4(position,1.0); vA = aA * mix(0.1, 1.0, smoothstep(4.0, 22.0, -v.z)); gl_Position = projectionMatrix * v; }` /* soft where it passes the camera */,
      fragmentShader: `uniform vec3 uColor; uniform float uOp; varying float vA; void main(){ gl_FragColor = vec4(uColor * vA * uOp * 1.9, 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false;
    scene.add(this.mesh); this.geo = g;
  }
  update(p, opacity) {
    this.pts.unshift((this.pts.length >= this.n ? this.pts.pop() : new THREE.Vector3()).copy(p));
    this.mat.uniforms.uOp.value += (opacity - this.mat.uniforms.uOp.value) * 0.15;
    this.mesh.visible = this.mat.uniforms.uOp.value > 0.02;
    if (!this.mesh.visible) return;
    for (let k = 0; k < this.n; k++) {
      const q = this.pts[Math.min(k, this.pts.length - 1)];
      const f = 1 - k / (this.n - 1);
      const w = this.w * (0.3 + 0.7 * f);
      this.pos.set([q.x, q.y + w, q.z, q.x, q.y - w, q.z], k * 6);
      this.a[k * 2] = this.a[k * 2 + 1] = f * f;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aA.needsUpdate = true;
  }
  reset() { this.pts.length = 0; this.mat.uniforms.uOp.value = 0; this.mesh.visible = false; }
  dispose(scene) { scene.remove(this.mesh); this.geo.dispose(); this.mat.dispose(); }
}
