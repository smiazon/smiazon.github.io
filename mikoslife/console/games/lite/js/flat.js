// The flat, as heaven keeps it: the plan of 650 Wellington (js/world.js in the main game, metres), walls of light, and very few things.
// Local frame: x along the front wall, z into the flat, the front door at 0,0. P(u, v) turns the plan's own metres into it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib-round.js';
import { col, V, clamp, lerp, fogU, FOG, NOISE, blobs, shared } from './core.js';
import { glow, inU, UNF, PRE } from './lines.js';

export const P = (u, v) => [u - 2.875, v - .12];
const WALLS = [ // u0 v0 u1 v1
  [.12, .12, .12, 8.46], [.12, .12, 2.40, .12], [3.35, .12, 6.46, .12], [6.46, .12, 6.46, 1.5], [4.28, 1.5, 9.75, 1.5], [9.75, 1.5, 9.75, 3.26], [9.75, 3.26, 10.58, 3.26], [10.58, 3.26, 10.58, 10.12],
  [3.47, 10.12, 4.12, 10.12], [6.22, 10.12, 7.63, 10.12], [9.72, 10.12, 10.58, 10.12], [3.47, 9.85, 3.47, 10.12],
  [2.10, .12, 2.10, 1.5], [2.10, 2.35, 2.10, 4.37], [.12, 3.51, 2.10, 3.51], [2.10, 4.37, 3.57, 4.37], [3.57, 4.37, 3.57, 4.5], [3.57, 5.35, 3.57, 8.46], [3.57, 8.46, 3.47, 8.74], [.12, 8.46, .43, 8.46], [2.52, 8.46, 3.57, 8.46],
  [4.28, .12, 4.28, .37], [4.28, 1.32, 4.28, 1.5], [7.81, 1.5, 7.81, 4.68], [7.81, 4.68, 7.81, 5.81], [7.14, 5.81, 8.71, 5.81], [7.14, 5.81, 7.14, 6.0], [7.14, 6.85, 7.14, 10.12], [7.81, 4.68, 8.75, 4.68], [9.45, 4.68, 10.58, 4.68], [8.71, 4.68, 8.71, 5.81], [9.69, 4.68, 9.69, 5.81], [9.69, 5.81, 10.58, 5.81]];
const GLASS = [[4.12, 10.12, 6.22, 10.12], [7.63, 10.12, 9.72, 10.12], [.43, 8.46, 2.52, 8.46]]; // the tall windows
const RAIL = [[0, 8.5, 0, 10.9], [0, 10.9, 3.42, 10.9], [3.42, 10.9, 3.42, 10.12]];
export const HW = 2.5, SPOTS = { // where each thing belongs, and where whoever comes for it likes to stand
  ball: { p: [5.05, 6.55], y: 0, stand: [4.35, 6.35] }, kettle: { p: [6.2, 1.95], y: .925, stand: [6.15, 2.78] }, slippers: { p: [2.72, 6.62], y: 0, stand: [2.95, 7.55] }, plant: { p: [1.75, 9.95], y: 0, stand: [2.55, 9.72] },
  hare: { p: [9.90, 8.05], y: .13, stand: [8.95, 8.6] }, picture: { p: [7.06, 8.08], y: 1.55, stand: [4.62, 8.95] }, moon: { p: [6.68, 6.42], y: 0, stand: [5.95, 6.42] }, miko: { p: [2.875, -.72], y: 0, stand: [2.875, -.8] } };
const NODES = { door: [2.875, .55], ent: [3.0, 2.3], entB: [3.75, 3.85], kit: [4.85, 2.9], kit2: [6.15, 2.8], din: [4.35, 5.0], liv: [4.42, 6.75], liv2: [4.45, 8.9], bedD: [3.45, 4.93], bed: [2.92, 5.25], bed2: [2.92, 7.4], balD: [3.45, 9.32], bal: [2.5, 9.6], stuD: [7.14, 6.42], din2: [6.6, 6.05], din3: [4.75, 6.05], stu: [8.1, 6.7], stu2: [8.8, 8.3], hal: [9.2, 5.75], b2D: [9.1, 4.7], b2: [8.9, 3.9], b1D: [2.1, 1.92], b1: [1.3, 1.95] };
const EDGES = [['door', 'ent'], ['ent', 'entB'], ['ent', 'b1D'], ['b1D', 'b1'], ['entB', 'kit'], ['kit', 'kit2'], ['entB', 'din'], ['din', 'bedD'], ['bedD', 'bed'], ['bed', 'bed2'], ['din', 'din3'], ['din3', 'liv'], ['din', 'liv'], ['liv', 'liv2'], ['liv2', 'balD'], ['balD', 'bal'], ['din3', 'din2'], ['din2', 'stuD'], ['stuD', 'stu'], ['stu', 'stu2'], ['stu', 'hal'], ['hal', 'b2D'], ['b2D', 'b2']];

// where colour has come back to: x, z, radius. Everything starts as pearl.
export const zones = { value: Array.from({ length: 9 }, () => new THREE.Vector3(0, 0, 0)) }, eyeTo = { value: new THREE.Vector3(0, -9, 0) };
const ZONE = `uniform vec3 zones[9];float warm(vec3 w){float k=0.;for(int i=0;i<9;i++)if(zones[i].z>.01)k=max(k,smoothstep(zones[i].z,zones[i].z*.62-.25,length(w.xz-zones[i].xy)));return k;}
uniform vec3 eyeTo;float veil(vec3 w){vec3 a=eyeTo-cameraPosition;float L=dot(a,a),t=dot(w-cameraPosition,a)/L;vec3 q=w-cameraPosition-a*t;q.y=q.y<0.?min(0.,q.y+.46*t):max(0.,q.y-.14*t);float r=length(q);return t<.02||t>.93?1.:mix(1.,smoothstep(.17,.38,r),smoothstep(.02,.12,t)*smoothstep(.96,.80,t));}`;
const VS = `attribute vec3 color;varying vec3 n,w,c;void main(){vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;n=normalize(mat3(modelMatrix)*normal);c=color;gl_Position=projectionMatrix*viewMatrix*a;}`;
const own = () => ({ ...fogU(), ...inU(), zones, eyeTo });
export const PEARL_FS = (extra = '') => NOISE + FOG + UNF + ZONE + `varying vec3 n,w,c;uniform float glowK,home,a_,time;${extra}
 void main(){float mi=mist(w),o=(home>.5?open_(w)*veil(w):1.)*step(mi,.995)*a_;if(o<ign(gl_FragCoord.xy,time)*.98+.01)discard;vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),V=normalize(cameraPosition-w);float f=pow(clamp(1.-abs(dot(N,V)),0.,1.),2.6);
 float lu=dot(c,vec3(.3,.5,.2)),k=home>.5&&home<1.5?warm(w):1.;vec3 b=mix(mix(vec3(.90,.88,.96),vec3(lu),.22),c,k);vec3 lo=b*mix(vec3(.80,.76,.92),vec3(.76,.68,.86),k);float up=smoothstep(-.75,1.,N.y);
 vec3 d=mix(lo,b*1.05,up);d+=(h21(floor(gl_FragCoord.xy*.5))-.5)*.022;d=mix(d,vec3(1.18),f*.55);vec3 e=mix(b*b*vec3(.10,.12,.42)+vec3(.030,.030,.13),b*vec3(.34,.36,.78),up);e=mix(e,vec3(.66,.68,1.35),f*.8);
 vec3 r=mix(d,e,night);r+=c*glowK*(.25+.75*k);gl_FragColor=vec4(mix(r,hor,mi),1.);}`;
export function pearl(o = {}) { const m = new THREE.ShaderMaterial({ uniforms: { ...own(), ...(o.free ? { night: fogU().night } : {}), glowK: { value: o.glow || 0 }, home: { value: o.free ? 0 : 1 }, a_: { value: 1 } }, vertexShader: VS, fragmentShader: PEARL_FS(), side: o.side || THREE.FrontSide }); return m; }
/** Collects coloured shapes into one mesh. */
export class Kit {
  constructor() { this.g = []; }
  add(geo, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s)); g.applyMatrix4(m); const n = g.attributes.position.count, C = new Float32Array(n * 3), c = col(color); for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); this.g.push(g); return this;
  }
  build(mat) { let n = 0; for (const g of this.g) n += g.attributes.position.count; const out = new THREE.BufferGeometry(); for (const [k, d] of [['position', 3], ['normal', 3], ['color', 3]]) { const a = new Float32Array(n * d); let o = 0; for (const g of this.g) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, d)); } const m = new THREE.Mesh(out, mat); m.renderOrder = -10; return m; }
}
export const box = (w, h, d, r = .05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
export const disc = (r, h, b = .02) => { const p = [new THREE.Vector2(0, -h / 2)]; for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI / 2; p.push(new THREE.Vector2(r - b + Math.cos(a) * b, -h / 2 + b + Math.sin(a) * b)); } for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push(new THREE.Vector2(r - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b)); } p.push(new THREE.Vector2(0, h / 2)); return new THREE.LatheGeometry(p, 48); };

export function buildFlat(mirror) {
  const root = new THREE.Group(), F = { root, walls: WALLS.concat(GLASS, RAIL), solids: [], tops: [] }, K = new Kit(), at = (u, v) => P(u, v);
  const put = (g, c, u, y, v, ry = 0, rx = 0, rz = 0, s = 1) => { const [x, z] = at(u, v); K.add(g, c, x, y, z, ry, rx, rz, s); };
  const solid = (u0, v0, u1, v1, top = 9, step = false) => { const [a, b] = at(u0, v0), [c, d] = at(u1, v1); F.solids.push({ x0: a, z0: b, x1: c, z1: d, top, step }); };
  const C = { couch: '#a7b2f4', couch2: '#b9c2f8', rug: '#ffd7c9', wood: '#ffdfb0', mint: '#a9e5d3', white: '#fbf7ff', pink: '#ffbdd3', rose: '#ff9fbe', aqua: '#bfeaf6', lilac: '#cdbcf6', lemon: '#ffe9a3', gold: '#ffcf70' };
  // living room: the couch with its chaise, a round rug, a low table
  put(disc(1.34, .022, .010), C.rug, 5.28, .012, 7.75); put(disc(1.02, .024, .010), '#ffe6da', 5.28, .013, 7.75);
  put(box(.86, .26, 2.40, .10), C.couch, 6.62, .26, 8.10); for (const v of [7.52, 8.68]) put(box(.80, .16, 1.13, .075), C.couch2, 6.58, .425, v); put(box(.24, .62, 2.40, .11), C.couch, 6.96, .52, 8.10); put(box(.90, .44, .22, .10), C.couch, 6.62, .37, 6.86); put(box(.90, .44, .22, .10), C.couch, 6.62, .37, 9.40);
  put(box(1.02, .26, .92, .10), C.couch, 5.78, .26, 8.94); put(box(1.00, .16, .86, .075), C.couch2, 5.78, .425, 8.90); for (const [v, c, r] of [[7.20, C.lemon, .3], [9.10, C.rose, -.25]]) put(box(.14, .36, .40, .07), c, 6.80, .66, v, 0, 0, .28 + r * .1);
  solid(6.18, 6.75, 7.10, 9.51, .50, true); solid(5.26, 8.47, 6.2, 9.40, .50, true);
  put(disc(.44, .035, .015), C.white, 5.18, .36, 7.62, 0, 0, 0, [1, 1, 1.18]); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; put(new THREE.CylinderGeometry(.016, .012, .34, 10), C.wood, 5.18 + Math.cos(a) * .28, .18, 7.62 + Math.sin(a) * .32); } solid(4.80, 7.18, 5.56, 8.06, .38);
  // the round table where they eat
  put(disc(.50, .040, .018), C.wood, 5.72, .72, 5.22); put(new THREE.CylinderGeometry(.035, .05, .70, 16), C.wood, 5.72, .36, 5.22); put(disc(.24, .03, .012), C.wood, 5.72, .015, 5.22); for (const [u, v] of [[4.98, 5.10], [6.46, 5.34]]) { put(disc(.19, .07, .032), C.lemon, u, .46, v); put(new THREE.CylinderGeometry(.018, .018, .43, 10), C.wood, u, .22, v); put(disc(.14, .02, .009), C.wood, u, .01, v); solid(u - .15, v - .15, u + .15, v + .15, .5); } solid(5.32, 4.82, 6.12, 5.62, .74);
  // kitchen: one long counter that turns the corner, an island, a fridge with round shoulders
  put(box(2.60, .86, .60, .05), C.mint, 6.44, .44, 1.90); put(box(.60, .86, 1.14, .05), C.mint, 7.44, .44, 2.78); put(box(2.66, .045, .66, .02), C.white, 6.43, .90, 1.90); put(box(.64, .045, 1.18, .02), C.white, 7.43, .901, 2.78); put(box(2.32, .86, .66, .05), C.mint, 6.58, .44, 3.80); put(box(2.44, .045, .80, .02), C.white, 6.55, .90, 3.80); put(box(.78, 1.86, .66, .16), C.white, 4.72, .94, 1.92); put(box(.022, .5, .03, .010), C.gold, 5.02, 1.28, 2.265);
  solid(4.30, 1.5, 7.75, 2.24); solid(7.12, 2.2, 7.76, 3.38); solid(5.34, 3.40, 7.78, 4.20);
  // laundry: one white machine, humming to itself
  put(box(.66, .84, .64, .09), C.white, 5.98, .43, .78); put(new THREE.TorusGeometry(.20, .022, 12, 40), C.aqua, 5.645, .46, .78, Math.PI / 2); solid(5.62, .40, 6.35, 1.14);
  // bedroom
  put(box(2.02, .26, 1.66, .09), C.lilac, 1.32, .20, 7.03); put(box(1.94, .20, 1.60, .09), C.white, 1.32, .40, 7.03); put(box(1.36, .07, 1.70, .035), C.pink, 1.62, .505, 7.03); put(box(.12, .92, 1.76, .06), C.lilac, .30, .50, 7.03); for (const v of [6.62, 7.44]) put(box(.34, .13, .60, .06), C.white, .64, .56, v, 0, 0, -.18); solid(.24, 6.18, 2.36, 7.88, .54, true);
  // baths: a basin, a tub
  put(new THREE.CylinderGeometry(.05, .10, .74, 20), C.white, .62, .37, 1.9); put(disc(.24, .13, .06), C.white, .62, .80, 1.9); solid(.4, 1.68, .86, 2.12);
  { const p = []; for (const [r, y] of [[.0, .10], [.24, .10], [.33, .16], [.37, .30], [.39, .54], [.42, .57], [.43, .54], [.41, .50], [.40, .28], [.34, .08], [.28, .04], [0, .04]].reverse()) p.push(new THREE.Vector2(r, y)); put(new THREE.LatheGeometry(p, 48), C.white, 8.95, 0, 2.32, 0, 0, 0, [2.0, 1, 1]); put(disc(.37, .012, .005), C.aqua, 8.95, .44, 2.32, 0, 0, 0, [2.0, 1, .98]); solid(8.12, 1.9, 9.76, 2.74); }
  // studio: her own round bed, the piano
  { const t = new THREE.TorusGeometry(.33, .095, 18, 48); put(t, C.rose, 9.72, .10, 7.86, 0, Math.PI / 2); put(disc(.30, .10, .045), '#ffd3e0', 9.72, .055, 7.86); F.solids.push({ x0: P(9.32, 0)[0], z0: P(0, 7.46)[1], x1: P(10.12, 0)[0], z1: P(0, 8.26)[1], top: .10, step: true }); }
  put(box(.40, .10, 1.42, .04), C.lilac, 7.52, .74, 8.55); put(box(.16, .016, 1.30, .007), C.white, 7.62, .795, 8.55); for (const v of [7.96, 9.14]) put(box(.30, .70, .05, .02), C.lilac, 7.50, .35, v); put(box(.05, .5, 1.42, .02), C.lilac, 7.34, .95, 8.55); put(disc(.18, .06, .028), C.lemon, 8.12, .46, 8.55); put(new THREE.CylinderGeometry(.018, .018, .43, 10), C.wood, 8.12, .22, 8.55); solid(7.2, 7.8, 7.74, 9.3); solid(7.97, 8.4, 8.27, 8.7, .5);
  const furn = K.build(pearl()); root.add(furn);
  { const L = [[6.62, 8.1, 1.7, 3.6], [5.8, 8.92, 1.7, 1.6], [5.18, 7.62, 1.5, 1.7], [5.72, 5.22, 1.2, 1.2], [4.98, 5.1, .6, .6], [6.46, 5.34, .6, .6], [6.44, 1.95, 3.6, 1.2], [7.44, 2.7, 1.2, 1.9], [6.58, 3.8, 3.2, 1.3], [4.72, 1.92, 1.3, 1.2], [5.98, .78, 1.1, 1.1], [1.32, 7.03, 2.9, 2.5], [.62, 1.9, .6, .6], [8.95, 2.32, 2.3, 1.3], [9.72, 7.86, 1.2, 1.2], [7.52, 8.55, .8, 2.0], [8.12, 8.55, .55, .55]], m = blobs(L.length), o = new THREE.Object3D();
    m.material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...own(), a: { value: .55 } }, vertexShader: shared.blob.vertexShader, fragmentShader: FOG + UNF + 'uniform float a;varying vec2 u;varying vec3 w;void main(){float r=length(u);float s=exp(-r*r*2.6)*smoothstep(1.,.6,r);gl_FragColor=vec4(shade*mix(.94,.10,night),s*a*open_(w)*(1.-mist(w)));}' }); L.forEach(([u, v, a, b], i) => { const [x, z] = at(u, v); o.position.set(x, .006, z); o.scale.set(a, 1, b); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.count = L.length; m.renderOrder = -18; root.add(m); }

  // the walls: light that thins out as it rises
  { const pos = [], uvh = [], idx = [], add = (u0, v0, u1, v1, h, k) => { const [a, b] = at(u0, v0), [c, d] = at(u1, v1), i = pos.length / 3; pos.push(a, 0, b, c, 0, d, c, h, d, a, h, b); for (const y of [0, 0, 1, 1]) uvh.push(y, k); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    for (const w of WALLS) add(...w, HW, 1); add(2.40, .12, 3.35, .12, HW, 2); for (const w of GLASS) add(...w, HW, 0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(uvh, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PRE, uniforms: own(), vertexShader: 'attribute vec2 h;varying vec2 vh;varying vec3 w;void main(){vh=h;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}',
      fragmentShader: NOISE + FOG + UNF + ZONE + `varying vec2 vh;varying vec3 w;void main(){float y=vh.x,k=warm(w);if(vh.y>1.5&&w.y<2.1)discard;float a=vh.y<.5?mix(.20,.03,y):mix(.56,.05,smoothstep(.0,1.,y));vec3 c=mix(mix(vec3(.80,.78,.93),vec3(.96,.95,1.02),y),mix(vec3(.94,.74,.80),vec3(1.0,.94,.93),y),k*.8);c=mix(c,mix(vec3(.12,.13,.46),vec3(.10,.10,.34),y),night);a=mix(a,a*.9,night);
       a*=open_(w)*(1.-mist(w))*mix(.10,1.,veil(w))*smoothstep(.25,1.3,length(w-cameraPosition));a*=.95+.1*h21(floor(gl_FragCoord.xy*.5));gl_FragColor=vec4(c*a,a);}` })); m.renderOrder = 1; m.frustumCulled = false; root.add(m); F.wallMesh = m; }
  // their edges, one drawing on the floor, going up at every opening
  { const L = [], W = [], S = (a, b, k = 1) => { L.push([V(...a), V(...b)]); W.push(k); }, y = .012; for (const [u0, v0, u1, v1] of WALLS) { const [a, b] = at(u0, v0), [c, d] = at(u1, v1); S([a, y, b], [c, y, d]); }
    for (const [u, v] of [[2.10, 1.5], [2.10, 2.35], [3.57, 4.5], [3.57, 5.35], [3.47, 8.74], [3.47, 9.85], [7.14, 6.0], [7.14, 6.85], [8.75, 4.68], [9.45, 4.68], [4.28, .37], [4.28, 1.32], [7.81, 5.81]]) { const [a, b] = at(u, v), n = 8; for (let i = 0; i < n; i++) S([a, y + i / n * 2.1, b], [a, y + (i + 1) / n * 2.1, b], 1 - i / n); }
    const e = glow(L, { tint: '#c9a6ee', w: .0055, halo: .050, haloA: .42, indoor: true, order: 2, weights: W, run: 0 }); root.add(e); F.edges = e;
    // tall windows with round heads, and the rail outside
    const A = [], arch = (u0, u1, v, n) => { const w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const [x0, z] = at(u0 + i * w + .05, v), [x1] = at(u0 + (i + 1) * w - .05, v), r = (x1 - x0) / 2, cx = (x0 + x1) / 2, top = 2.28 - r, q = [V(x0, .16, z), V(x0, top, z)]; for (let j = 1; j < 16; j++) { const a = Math.PI * (1 - j / 16); q.push(V(cx + Math.cos(a) * r, top + Math.sin(a) * r, z)); } q.push(V(x1, top, z), V(x1, .16, z), V(x0, .16, z)); A.push(q); } }; arch(4.12, 6.22, 10.10, 2); arch(7.63, 9.72, 10.10, 2); arch(.43, 2.52, 8.44, 2);
    { const c = RAIL.map(([a, b]) => at(a, b)).concat([at(3.42, 10.12)]); A.push(c.map(([x, z]) => V(x, .96, z))); A.push(c.map(([x, z]) => V(x, .012, z))); for (let i = 0; i < 3; i++) { const [a, b] = c[i], [d, f] = c[i + 1], n = Math.round(Math.hypot(d - a, f - b) / .42); for (let j = 0; j < n; j++) { const x = lerp(a, d, j / n), z = lerp(b, f, j / n); A.push([V(x, .012, z), V(x, .96, z)]); } } }
    const f = glow(A, { tint: '#ffb79a', w: .0060, halo: .055, haloA: .50, indoor: true, order: 2 }); root.add(f); F.frames = f; }
  // the floor: pearl that takes on a blush where the colour has come back
  { const s = new THREE.Shape(), O = [[.12, .12], [6.46, .12], [6.46, 1.5], [9.75, 1.5], [9.75, 3.26], [10.58, 3.26], [10.58, 10.12], [3.42, 10.12], [3.42, 10.9], [0, 10.9], [0, 8.46], [.12, 8.46]]; O.forEach(([u, v], i) => { const [x, z] = at(u, v); i ? s.lineTo(x, -z) : s.moveTo(x, -z); }); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...own(), mir: { value: mirror.texture }, res: { value: new THREE.Vector2(2, 2) } }, vertexShader: 'varying vec3 w,l;void main(){l=position;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}',
      fragmentShader: NOISE + FOG + UNF + ZONE + `uniform sampler2D mir;uniform vec2 res;varying vec3 w,l;void main(){vec3 V=normalize(cameraPosition-w);float d=length(cameraPosition-w),k=warm(w);vec2 uv=gl_FragCoord.xy/res;uv.y=1.-uv.y;vec3 m=vec3(0.);float bl=.0012+.010/(1.+d*.25);
       for(int i=0;i<12;i++){float t=float(i)*2.4+h21(gl_FragCoord.xy)*6.28;m+=min(texture2D(mir,uv+vec2(cos(t),sin(t))*bl*.76*sqrt(float(i)+.3)).rgb,vec3(2.));}m/=12.;float f=pow(1.-max(V.y,0.),3.);
       vec3 b=mix(vec3(.875,.865,.935),vec3(.975,.835,.800),k);float pl=abs(fract(l.x*2.2)-.5);float fw=fwidth(l.x*2.2);b*=1.-.05*k*smoothstep(fw+.012,.0,pl);b=mix(b,vec3(.085,.090,.34)+k*vec3(.06,.02,.05),night);vec3 c=mix(b,m,clamp(.58*(.35+.65*f),0.,1.));
       gl_FragColor=vec4(c,open_(w)*(1.-mist(w)));}` })); m.position.y = .002; m.layers.set(1); m.renderOrder = -20; m.frustumCulled = false; root.add(m); F.floor = m; }

  // ---- finding a way about ----
  const inv = new THREE.Matrix4(), tmp = V(0, 0, 0); F.place = (x, z, ry) => { root.position.set(x, 0, z); root.rotation.y = ry; root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert(); F.ry = ry; };
  F.toLocal = (p, o = V(0, 0, 0)) => o.copy(p).applyMatrix4(inv); F.toWorld = (x, y, z, o = V(0, 0, 0)) => o.set(x, y, z).applyMatrix4(root.matrixWorld); F.uv = (u, v, y = 0, o) => { const [x, z] = at(u, v); return F.toWorld(x, y, z, o); }; F.place(0, 0, 0);
  const seg = F.walls.map(([u0, v0, u1, v1]) => [...at(u0, v0), ...at(u1, v1)]);
  /** Push a round body out of walls and furniture, in local metres. y: how high her feet are. shut: is the front door closed. */
  F.collide = (p, r, y = 0, shut = false) => { for (let n = 0; n < 3; n++) { for (const s of shut ? [...seg, [-.475, 0, .475, 0]] : seg) { const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((p.x - s[0]) * dx + (p.z - s[1]) * dz) / (dx * dx + dz * dz || 1)), qx = p.x - s[0] - dx * t, qz = p.z - s[1] - dz * t, d = Math.hypot(qx, qz), R = r + .05; if (d < R && d > 1e-5) { p.x += qx / d * (R - d); p.z += qz / d * (R - d); } }
      for (const b of F.solids) { if (b.step || y > b.top - .02) continue; const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), qx = p.x - cx, qz = p.z - cz, d = Math.hypot(qx, qz); if (d > 1e-5) { if (d < r) { p.x += qx / d * (r - d); p.z += qz / d * (r - d); } } else { const L = [p.x - b.x0 + r, b.x1 - p.x + r, p.z - b.z0 + r, b.z1 - p.z + r], i = L.indexOf(Math.min(...L)); if (i === 0) p.x = b.x0 - r; else if (i === 1) p.x = b.x1 + r; else if (i === 2) p.z = b.z0 - r; else p.z = b.z1 + r; } } } return p; };
  /** What she stands on: the floor, or a soft thing she can hop onto. */
  F.ground = (x, z) => { let h = 0; for (const b of F.solids) if (b.step && x > b.x0 - .02 && x < b.x1 + .02 && z > b.z0 - .02 && z < b.z1 + .02) h = Math.max(h, b.top); return h; };
  F.inside = (x, z) => z > 0;
  /** A walk from one place to another by way of the doors, in plan metres. */
  const N = Object.entries(NODES), clear = (a, b) => { const [ax, az] = at(...a), [bx, bz] = at(...b); for (const s of seg) { const d = (bx - ax) * (s[3] - s[1]) - (bz - az) * (s[2] - s[0]); if (Math.abs(d) < 1e-9) continue; const t = ((s[0] - ax) * (s[3] - s[1]) - (s[1] - az) * (s[2] - s[0])) / d, u = ((s[0] - ax) * (bz - az) - (s[1] - az) * (bx - ax)) / d; if (t > 0 && t < 1 && u > -.05 && u < 1.05) return false; } for (const b of F.solids) for (let i = 1; i < 24; i++) { const x = lerp(ax, bx, i / 24), z = lerp(az, bz, i / 24); if (x > b.x0 - .16 && x < b.x1 + .16 && z > b.z0 - .16 && z < b.z1 + .16) return false; } return true; };
  F.route = (a, b) => { if (clear(a, b)) return [b]; const near = (p) => N.filter(([, q]) => clear(p, q)).map(([k]) => k), from = near(a), to = new Set(near(b)), D = {}, B = {}, Q = []; const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); const F0 = from.length ? from : [N.reduce((m, [k, q]) => dist(a, q) < dist(a, NODES[m]) ? k : m, 'ent')]; if (!to.size) to.add(N.reduce((m, [k, q]) => dist(b, q) < dist(b, NODES[m]) ? k : m, 'ent')); for (const k of F0) { D[k] = dist(a, NODES[k]); Q.push(k); }
    while (Q.length) { Q.sort((x, y) => D[x] - D[y]); const k = Q.shift(); for (const [p, q] of EDGES) { const o = p === k ? q : q === k ? p : null; if (!o) continue; const d = D[k] + dist(NODES[k], NODES[o]); if (D[o] === undefined || d < D[o] - 1e-6) { D[o] = d; B[o] = k; Q.push(o); } } } let e = null, m = 1e9; for (const k of to) if (D[k] !== undefined && D[k] + dist(NODES[k], b) < m) { m = D[k] + dist(NODES[k], b); e = k; } const out = [b]; for (let g = 0; e && g < 40; g++) { out.unshift(NODES[e]); e = B[e]; } return out; };
  F.toUV = (p) => { const l = F.toLocal(p); return [l.x + 2.875, l.z + .12]; };
  return F;
}
