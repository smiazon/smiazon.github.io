// The things that come home, the small drawings people talk with, and the dotted shapes of what is missing.
import * as THREE from 'three';
import { V, clamp, lerp, ease, smooth, time, col } from './core.js';
import { Kit, pearl, box, disc, SPOTS, P } from './flat.js';
import { glow, circle } from './lines.js';

const arc = (cx, cy, r, a0, a1, n = 14, k = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r]; });
const cv = (P, n = 26, closed = false) => { const c = new THREE.CatmullRomCurve3(P.map(([x, y]) => V(x, y, 0)), closed, 'centripetal'), L = c.getLength(); return c.getSpacedPoints(Math.max(6, Math.min(n, Math.round(L / .026)))).map((p) => [p.x, p.y]); };
const TAU = Math.PI * 2;
/** Small line drawings, about one unit across. */
export const ICONS = {
  ball: [arc(0, 0, .34, 0, TAU, 30), cv([[-.33, .06], [-.1, .13], [.12, .02], [.34, -.03]])],
  kettle: [cv([[-.24, -.30], [-.33, -.12], [-.26, .12], [0, .20], [.24, .12], [.32, -.12], [.24, -.30], [0, -.33]], 40, true), cv([[.27, -.02], [.40, .06], [.46, .20]]), cv([[-.24, .16], [-.20, .40], [.12, .44], [.22, .16]]), arc(0, .235, .04, 0, TAU, 10)],
  slippers: [cv([[-.44, -.10], [-.42, .06], [-.28, .10], [-.10, .16], [.04, .02], [.02, -.12], [-.2, -.16]], 40, true), cv([[-.24, .10], [-.17, .0], [-.20, -.14]]), cv([[.0, -.26], [.02, -.10], [.16, -.06], [.34, .0], [.48, -.14], [.46, -.28], [.24, -.32]], 40, true), cv([[.20, -.06], [.27, -.16], [.24, -.30]])],
  plant: [[[-.18, -.14], [-.14, -.42], [.14, -.42], [.18, -.14], [-.18, -.14]], cv([[0, -.14], [-.02, .02], [.02, .16]]), cv([[0, .0], [-.12, .08], [-.26, .06], [-.14, -.03], [0, .0]]), ...[0, 1, 2, 3, 4].map((i) => arc(.02 + Math.cos(i * 1.2566 + 1.57) * .10, .28 + Math.sin(i * 1.2566 + 1.57) * .10, .068, 0, TAU, 12))],
  hare: [cv([[-.40, .03], [-.25, .155], [-.04, .17], [.12, .185], [.19, .235], [.13, .36], [.055, .50], [.115, .50], [.21, .39], [.265, .305], [.34, .275], [.415, .20], [.36, .135], [.25, .06], [.30, -.05], [.44, -.13], [.45, -.17], [.35, -.165], [.17, -.075], [.0, -.07], [-.12, -.10], [-.24, -.20], [-.40, -.27], [-.43, -.235], [-.30, -.13], [-.33, -.04]], 130, true), cv([[.215, .39], [.20, .52], [.25, .53], [.29, .42], [.285, .315]], 22), arc(-.435, .065, .042, 0, TAU, 12), arc(.325, .215, .012, 0, TAU, 8)],
  picture: [[[-.46, -.33], [.46, -.33], [.46, .33], [-.46, .33], [-.46, -.33]], arc(-.235, .10, .088, 0, TAU, 36), cv([[-.37, -.25], [-.345, -.06], [-.235, -.02], [-.125, -.06], [-.10, -.25]], 36), arc(.245, .145, .092, 0, TAU, 36), cv([[.105, -.25], [.13, -.02], [.245, .025], [.36, -.02], [.385, -.25]], 36), cv([[-.045, -.25], [-.040, -.16], [-.012, -.085], [-.030, -.035], [-.062, -.005], [-.050, .028], [-.012, .012], [.022, .012], [.060, .028], [.072, -.005], [.040, -.035], [.022, -.085], [.050, -.16], [.055, -.25]], 70)],
  moon: [cv([[.10, .36], [-.18, .28], [-.32, .02], [-.20, -.26], [.08, -.36], [-.06, -.18], [-.10, .04], [-.04, .22]], 60, true), cv([[.24, .26], [.24, .14]], 4), cv([[.18, .20], [.30, .20]], 4), cv([[.34, -.02], [.34, -.10]], 4), cv([[.30, -.06], [.38, -.06]], 4)],
  miko: [cv([[-.10, -.40], [-.22, -.36], [-.24, -.20], [-.14, .02], [-.05, .16], [-.06, .28], [-.17, .27], [-.05, .37], [.06, .36], [.22, .26], [.20, .20], [.08, .20], [.07, .06], [.10, -.10], [.08, -.38], [.15, -.40]], 90, true)],
  keys: [arc(0, .26, .13, 0, TAU, 20), cv([[.02, .13], [.05, -.12], [.04, -.36]], 16), [[.045, -.24], [.13, -.25]], [[.04, -.34], [.12, -.35]], cv([[-.05, .14], [-.14, -.06], [-.24, -.24]], 12), [[-.20, -.16], [-.27, -.12]], [[-.24, -.23], [-.31, -.19]]],
  two: [arc(-.19, .27, .11, 0, TAU, 18), cv([[-.36, -.40], [-.33, .0], [-.19, .12], [-.06, .0], [-.03, -.40]], 30), arc(.20, .31, .11, 0, TAU, 18), cv([[.05, -.40], [.08, .04], [.20, .16], [.33, .04], [.36, -.40]], 30)],
  heart: [[[0, .13], ...arc(-.145, .13, .145, 0, Math.PI, 14), ...cv([[-.29, .13], [-.26, -.02], [-.15, -.17], [0, -.31]], 14), ...cv([[0, -.31], [.15, -.17], [.26, -.02], [.29, .13]], 14), ...arc(.145, .13, .145, 0, Math.PI, 14)]],
  ear: [cv([[-.10, -.34], [.06, -.30], [.08, -.12], [.22, .04], [.20, .28], [0, .38], [-.18, .26], [-.20, .08]], 40), cv([[-.08, .10], [-.04, .24], [.09, .22], [.08, .06], [-.03, -.06]], 24)],
  nose: [cv([[-.20, .08], [-.12, .18], [.12, .18], [.20, .08], [.06, -.06], [-.06, -.06]], 40, true), cv([[0, -.06], [0, -.18], [-.12, -.25]], 12), cv([[0, -.18], [.12, -.25]], 8), cv([[.30, .16], [.40, .06], [.32, -.04], [.42, -.14]], 14)],
  run: [cv([[-.44, -.10], [-.20, -.02], [-.02, .02]], 12), cv([[-.36, -.24], [-.14, -.18], [.02, -.14]], 12), cv([[-.40, .06], [-.22, .10], [-.06, .14]], 12), cv([[.10, .24], [.40, 0], [.10, -.24]], 12)],
  sleep: [cv([[-.32, .02], [-.20, -.08], [-.08, .02]], 14), cv([[.08, .02], [.20, -.08], [.32, .02]], 14), [[.20, .22], [.32, .22], [.20, .36], [.32, .36]]],
  eye: [cv([[-.36, 0], [-.16, .18], [.16, .18], [.36, 0], [.16, -.18], [-.16, -.18]], 50, true), arc(0, 0, .10, 0, TAU, 18)]
};

/** What a thing looks like. */
const MODEL = {
  ball(k) { k.add(new THREE.SphereGeometry(.078, 40, 28), '#ff7f8e'); k.add(new THREE.TorusGeometry(.0772, .0076, 10, 48), '#fff3e2', 0, 0, 0, .4, .9); k.add(new THREE.TorusGeometry(.0772, .0076, 10, 48), '#fff3e2', 0, 0, 0, 1.4, -.5); },
  kettle(k) { const p = []; for (const [r, y] of [[0, 0], [.115, 0], [.128, .02], [.132, .06], [.118, .12], [.088, .165], [.05, .185], [0, .19]]) p.push(new THREE.Vector2(r, y)); k.add(new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(40), 48), '#ffcf70'); k.add(new THREE.SphereGeometry(.022, 18, 14), '#fff6ea', 0, .205); k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.10, .06, 0), V(.155, .085, 0), V(.185, .145, 0)]), 20, .017, 12), '#ffcf70'); k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.095, .13, 0), V(-.10, .235, 0), V(0, .285, 0), V(.09, .235, 0), V(.075, .155, 0)]), 30, .0125, 12), '#fff6ea'); },
  slipper(k, x = 0, z = 0, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c]; const put = (g, col_, a, y, b, sc) => { const [X, Z] = at(a, b); k.add(g, col_, X, y, Z, ry, 0, 0, sc); }; put(new THREE.SphereGeometry(.05, 24, 14), '#fff0dc', 0, .012, 0, [.98, .22, 2.35]); put(new THREE.SphereGeometry(.05, 28, 18, 0, TAU, 0, Math.PI / 2), '#8fb4ff', 0, .012, .045, [1.06, 1.25, 1.45]); put(new THREE.SphereGeometry(.019, 14, 12), '#fff6ea', 0, .072, .062, 1); },
  slippers(k) { MODEL.slipper(k, -.062, 0, .16); MODEL.slipper(k, .066, .014, -.10); },
  pot(k) { const p = [[0, 0], [.085, 0], [.092, .008], [.118, .165], [.126, .172], [.126, .20], [.116, .205], [.105, .185], [0, .182]].map(([a, b]) => new THREE.Vector2(a, b)); k.add(new THREE.LatheGeometry(p, 40), '#ffb79a'); k.add(disc(.104, .012, .005), '#c79a86', 0, .184); },
  hare(k) { k.add(new THREE.SphereGeometry(.09, 28, 20), '#fdeef6', 0, .085, -.02, 0, 0, 0, [.92, .92, 1.15]); k.add(new THREE.SphereGeometry(.062, 26, 20), '#fdeef6', 0, .185, .055, 0, 0, 0, [.95, .95, 1.05]); for (const s of [-1, 1]) { k.add(new THREE.CapsuleGeometry(.0165, .10, 8, 16), '#fdeef6', .025 * s, .285, .03, 0, -.22, -.14 * s, [1, 1, .62]); k.add(new THREE.CapsuleGeometry(.0085, .08, 6, 12), '#ff9fbe', .025 * s, .283, .0405, 0, -.22, -.14 * s, [1, 1, .4]); k.add(new THREE.SphereGeometry(.0082, 10, 8), '#33243f', .034 * s, .195, .104); k.add(new THREE.SphereGeometry(.032, 18, 14), '#fdeef6', .055 * s, .022, .075, 0, 0, 0, [.8, .7, 1.4]); } k.add(new THREE.SphereGeometry(.0075, 10, 8), '#ff7fa2', 0, .180, .121); k.add(new THREE.SphereGeometry(.032, 16, 12), '#fffafc', 0, .085, -.125); },
  picture(k) { k.add(box(.72, .56, .035, .014), '#ffe0a0'); for (const z of [-.0165, .0165]) k.add(box(.62, .46, .008, .003), '#fffaf5', 0, 0, z); },
  moon(k) { k.add(new THREE.SphereGeometry(.21, 48, 36), '#fff0b8', 0, .26); }
};
const crescent = () => { const g = new THREE.SphereGeometry(.2105, 48, 36); return g; }; void crescent;

export class Thing {
  constructor(id, scene, flat) {
    this.id = id; this.group = new THREE.Group(); this.mat = pearl({ free: true, glow: id === 'moon' ? .55 : 0 }); this.state = 'off'; this.pos = V(0, 0, 0); this.yaw = 0; this.flat = flat; this.spin = null; const k = new Kit();
    if (id === 'slippers') { this.parts = [new Kit(), new Kit()].map((q, i) => { MODEL.slipper(q, 0, 0, 0); const m = q.build(this.mat); m.position.x = i ? .066 : -.062; m.rotation.y = i ? -.1 : .16; this.group.add(m); return m; }); }
    else if (id === 'plant') { MODEL.pot(k); this.group.add(k.build(this.mat)); this.stalk = new THREE.Group(); this.group.add(this.stalk); this.grow = 0; this.buildStalk(); }
    else { MODEL[id](k); this.mesh = k.build(this.mat); this.group.add(this.mesh); }
    if (id === 'picture') { this.art = glow([.024, -.024].flatMap((z) => ICONS.picture.slice(1).map((s) => s.map(([x, y]) => V(x * .70, y * .66 - .005, z)))), { tint: '#ff9fc4', w: .0042, halo: .02, haloA: .7, order: 5 }); this.group.add(this.art); }
    if (id === 'moon') { this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { k: { value: 1 }, n: this.mat.uniforms.night }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,.26,0.,1.);float s=length(modelMatrix[0].xyz);c.xy+=position.xy*1.9*s;gl_Position=projectionMatrix*c;}', fragmentShader: 'uniform float k,n;varying vec2 u;void main(){float r=length(u),h=exp(-r*r*5.)*smoothstep(1.,.6,r)*k;vec3 c=vec3(1.25,1.02,.62);gl_FragColor=vec4(c*h*mix(.50,.75,n),h*mix(.42,.05,n));}' })); this.halo.renderOrder = 4; this.group.add(this.halo); }
    this.group.visible = false; scene.add(this.group); this.scale = 1; this.want = 1;
  }
  buildStalk() { // the seedling, as tall as `grow` says (0 to 3)
    for (const c of [...this.stalk.children]) { c.geometry.dispose(); this.stalk.remove(c); } const g = this.grow, k = new Kit(), h = .06 + g * .17, top = V(.02 * g, .18 + h, .01 * g), pts = [V(0, .17, 0), V(-.012 * g, .18 + h * .45, .008 * g), top]; k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .008 + g * .0018, 10), '#7fd6a8');
    const c = new THREE.CatmullRomCurve3(pts), leaf = (t, a, s) => { const p = c.getPoint(t); k.add(new THREE.SphereGeometry(.05, 20, 12), '#9be8bd', p.x + Math.cos(a) * .045 * s, p.y + .02 * s, p.z + Math.sin(a) * .045 * s, -a, 0, .45, [s, .16 * s, .5 * s]); }; leaf(.98, .6, .5 + g * .1); leaf(.98, 3.8, .5 + g * .1); if (g >= .8) { leaf(.5, 1.6, .9); leaf(.66, 4.6, .95); } if (g >= 1.8) { leaf(.34, 3.1, 1.15); leaf(.78, .1, 1.0); }
    if (g >= 2.6) for (const [x, y, z, s] of [[0, .035, 0, 1], [-.10, -.10, .05, .62]]) { const o = V(top.x + x, top.y + y, top.z + z); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.add(new THREE.SphereGeometry(.036 * s, 18, 14), '#ff9fd0', o.x + Math.cos(a) * .044 * s, o.y + Math.sin(a) * .044 * s, o.z, 0, 0, a, [1.15, .85, .55]); } k.add(new THREE.SphereGeometry(.025 * s, 16, 12), '#ffe08a', o.x, o.y, o.z + .012); if (s < 1) k.add(new THREE.CylinderGeometry(.005, .005, .11, 8), '#7fd6a8', o.x + .045, o.y - .045, o.z - .02, 0, 0, -.8); }
    else k.add(new THREE.SphereGeometry(.014 + g * .008, 14, 12), g > 1.5 ? '#ffb5d8' : '#9be8bd', top.x, top.y + .01, top.z, 0, 0, 0, [.8, 1.25, .8]);
    this.stalk.add(k.build(this.mat));
  }
  home() { const s = SPOTS[this.id]; return this.flat.uv(s.p[0], s.p[1], s.y); }
  homeYaw() { return this.flat.ry + ({ picture: Math.PI / 2, slippers: -2.2, kettle: .5, hare: -2.2, plant: -2.6 }[this.id] || 0); }
  show(p, yaw = 0) { this.state = 'out'; if (p) this.pos.copy(p); this.yaw = yaw; this.group.visible = true; this.mat.uniforms.home.value = 0; return this; }
  settle() { this.state = 'home'; this.mat.uniforms.home.value = 2; this.group.visible = true; }
  hide() { this.state = 'off'; this.group.visible = false; }
  update(dt, miko, open) {
    const g = this.group; if (this.state === 'off') { g.visible = false; return; }
    if (this.state === 'carried') { const f = miko.fwd, m = miko.mouth, d = { ball: [.035, -.085], kettle: [.0, -.285], slippers: [.0, -.05], plant: [.13, -.19], hare: [.07, -.16], picture: [.02, -.29] }[this.id] || [.03, -.1]; this.pos.set(m.x + f.x * d[0], m.y + d[1], m.z + f.z * d[0]); this.yaw = miko.yaw + ({ picture: 0, kettle: Math.PI / 2, slippers: Math.PI / 2 }[this.id] || 0); this.sw = lerp(this.sw || 0, Math.sin(time.value * 9) * .05 * clamp(miko.v / 3), ease(6, dt)); g.rotation.set(0, this.yaw, 0); g.rotateZ(this.sw); }
    else if (this.state === 'home') { this.home().add(V(0, 0, 0)); const h = this.home(); this.pos.copy(h); this.yaw = this.homeYaw(); g.rotation.set(0, this.yaw, 0); if (this.art) this.art.u.alpha.value = open; if (this.halo) { this.halo.material.uniforms.k.value = open * (.9 + .1 * Math.sin(time.value * .9)); g.position.y; } if (this.id === 'moon') this.pos.y = h.y + .02 + Math.sin(time.value * .7) * .012; g.visible = open > .003; }
    else if (!this.free) g.rotation.set(0, this.yaw, 0);
    this.scale = lerp(this.scale, this.want, ease(6, dt)); g.position.copy(this.pos); if (this.id === 'ball') g.position.y += .078; g.scale.setScalar(this.scale);
  }
}

/** The dotted shape of something that belongs here and is not here yet. */
export class Ghost {
  constructor(flat) { this.flat = flat; this.mesh = glow([[V(0, 0, 0), V(0, .01, 0)]], { tint: '#ff7f78', w: .0062, halo: .030, haloA: .42, on: .12, run: .25, order: 5, indoor: true, dynamic: true }); this.ring = glow([circle(0, .016, 0, .34)], { tint: '#ff7f78', w: .0075, halo: .07, haloA: .5, dash: 5, on: .25, order: 3, indoor: true }); this.g = new THREE.Group(); this.g.add(this.mesh, this.ring); this.k = 0; this.want = 0; this.id = null; flat.root.add(this.g); }
  set(id) { if (id === this.id) return; this.id = id; this.want = id ? 1 : 0; if (!id) return; const s = SPOTS[id], [x, z] = P(...s.p), size = { ball: .32, kettle: .42, slippers: .42, plant: .95, hare: .40, picture: .74, moon: .62, miko: .95 }[id], lift = { ball: .11, kettle: .15, slippers: .09, plant: .40, hare: .17, picture: 0, moon: .28, miko: .40 }[id]; this.mesh.set(ICONS[id].map((q) => q.map(([a, b]) => V(a * size, b * size, 0)))); this.mesh.position.set(x, s.y + lift, z); this.ring.position.set(x, s.y > .5 ? 0 : s.y, z); this.ring.visible = id !== 'picture'; this.flatWall = id === 'picture'; }
  update(dt, cam) { this.k = lerp(this.k, this.want, ease(2.5, dt)); this.g.visible = this.k > .01; if (!this.g.visible) return; const p = .78 + .22 * Math.sin(time.value * 2.1); this.mesh.u.alpha.value = this.k * p; this.ring.u.alpha.value = this.k * p * .8; if (this.flatWall) { this.mesh.rotation.y = Math.PI / 2; } else { const w = this.mesh.getWorldPosition(V(0, 0, 0)); this.mesh.rotation.y = Math.atan2(cam.x - w.x, cam.z - w.z) - this.flat.ry; } }
}

/** How visitors speak: a drawing that writes itself over their head, and is gone. */
export class Bubble {
  constructor(scene) { this.mesh = glow([[V(0, 0, 0), V(0, .01, 0)]], { tint: '#ff9f8f', w: .0062, halo: .026, haloA: .8, order: 8, dynamic: true }); this.mesh.visible = false; scene.add(this.mesh); this.t = 0; this.life = 0; this.who = null; }
  say(who, id, life = 3.6, tint) { this.who = who; this.t = 0; this.life = life; if (tint) this.mesh.u.tint.value.copy(col(tint)); this.mesh.set((ICONS[id] || ICONS.heart).map((q) => q.map(([a, b]) => V(a, b, 0)))); this.mesh.visible = true; return this; }
  update(dt, cam) { if (!this.mesh.visible) return; this.t += dt; const { t, life, who, mesh } = this; if (t > life + .8 || !who) { mesh.visible = false; return; } const p = who.pos; mesh.position.set(p.x, p.y + who.H * 1.0 + .34 + Math.sin(time.value * 1.3) * .012, p.z); mesh.rotation.y = Math.atan2(cam.x - p.x, cam.z - p.z); mesh.scale.setScalar(.46); mesh.u.part.value = smooth(0, 1.15, t) * 1.01; mesh.u.alpha.value = (1 - smooth(life, life + .7, t)) * (who.here ?? 1); }
}
