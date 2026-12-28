// The same glowing line, out in the room: a thread of scent, the edge of a wall, the shape of something missing.
import * as THREE from 'three';
import { col, fogU, V } from './core.js';

export const PRE = { transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
/** How far the flat has unfolded from its door: x, z, radius. dw: the doorway, x, z, which way in (1 or -1), how open. Shared by everything indoors. */
export const unf = { value: new THREE.Vector3(0, 0, 0) }, dw = { value: new THREE.Vector4(0, 0, 1, 0) }, nightIn = { value: 0 };
export const inU = () => ({ unf, dw, night: nightIn });
export const UNF = `uniform vec3 unf;uniform vec4 dw;float open_(vec3 w){float a=unf.z>.01?smoothstep(unf.z,unf.z-2.2,length(w.xz-unf.xy)):0.;vec2 c=(cameraPosition.xz-dw.xy)*dw.z,q=(w.xz-dw.xy)*dw.z;
 if(dw.w>.001&&c.y<0.&&q.y>.0){float t=c.y/(c.y-q.y),x=mix(c.x,q.x,t),y=abs(mix(cameraPosition.y,w.y,t));a=max(a,step(abs(x),.475)*step(y,2.09)*smoothstep(9.,3.5,length(q))*dw.w);}return a;}`;
/** The same question, asked for somebody standing at a point. */
export function openAt(p, cam) { const u = unf.value, d = dw.value; let a = u.z > .01 ? 1 - Math.min(1, Math.max(0, (Math.hypot(p.x - u.x, p.z - u.y) - u.z + 2.2) / 2.2)) : 0; const cx = (cam.x - d.x) * d.z, cy = (cam.z - d.y) * d.z, qx = (p.x - d.x) * d.z, qy = (p.z - d.y) * d.z; if (d.w > .001 && cy < 0 && qy > 0) { const t = cy / (cy - qy), x = Math.abs(cx + (qx - cx) * t); a = Math.max(a, Math.min(1, Math.max(0, (.475 - x) / .12)) * d.w); } return a; }

const VS = `attribute vec3 prev,next;attribute vec4 k;uniform float hw,w0,px;varying float s,t,ww,hh;varying vec3 vw;varying vec4 vk;
 void main(){vec4 a=modelMatrix*vec4(position,1.);vw=a.xyz;vec4 v=viewMatrix*a,p=viewMatrix*modelMatrix*vec4(prev,1.),n=viewMatrix*modelMatrix*vec4(next,1.);
 vec3 d=n.xyz-p.xyz;vec3 N=cross(normalize(d+1e-6),normalize(-v.xyz));float l=length(N);N=l>1e-4?N/l:vec3(0.,1.,0.);float z=-v.z;ww=max(w0,px*z);hh=max(hw,ww*3.2);s=k.x;t=k.y;vk=k;v.xyz+=N*k.x*hh;gl_Position=projectionMatrix*v;}`;
const FS = `uniform vec3 tint,line,hor;uniform float time,alpha,night,near,far,part,part0,run,dash,halo,on,indoor,ph,nf;${UNF}varying float s,t,ww,hh;varying vec3 vw;varying vec4 vk;
 void main(){float d=abs(s)*hh,c=1.-smoothstep(.5,1.,d/ww),h=pow(max(0.,1.-abs(s)),3.);float a=alpha*vk.w*(1.-smoothstep(near,far,length(vw.xz-cameraPosition.xz)));if(indoor>.5)a*=open_(vw);if(nf>.5)a*=smoothstep(.35,1.7,length(vw-cameraPosition));
 a*=smoothstep(part+.004,part-.004,t)*smoothstep(part0-.004,part0+.004,t);if(dash>0.)a*=smoothstep(.30,.36,abs(fract(vk.z*dash-time*.10)-.5)+.06);
 float r=run>0.?exp(-pow((fract(t-time*run+ph)-.5)*18.,2.)):0.;vec3 l=mix(mix(mix(tint,line,.92),line,night)*(1.36+r*.7),tint*.9,1.-on);
 vec3 t2=mix(tint,tint*tint,.35);vec4 g=mix(vec4(t2*h*halo,h*halo),vec4(tint*h*.42,0.),night);vec4 o=g*(1.-c)+vec4(l*c,c);if(a<.003)discard;gl_FragColor=o*a;}`;

/** strokes: a list of point lists (Vector3 or [x, y, z]). closed strokes join up. weight: how present each stroke is. */
export function glow(strokes, { tint = '#ff9f8f', line = '#ffffff', w = .0065, halo = .055, haloA = .55, part = 1, run = 0, dash = 0, indoor = false, dynamic = false, closed = false, weights = null, order = 5, alpha = 1, on = 1, soft = false } = {}) {
  const u = { ...fogU(), ...(indoor ? inU() : { unf, dw }), tint: { value: col(tint) }, line: { value: col(line) }, w0: { value: w }, hw: { value: halo }, halo: { value: haloA }, px: { value: .0011 }, part: { value: part }, part0: { value: -1 }, run: { value: run }, dash: { value: dash }, alpha: { value: alpha }, on: { value: on }, indoor: { value: indoor ? 1 : 0 }, nf: { value: indoor || soft ? 1 : 0 }, ph: { value: Math.random() } };
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ ...PRE, uniforms: u, vertexShader: VS, fragmentShader: FS })); m.renderOrder = order; m.frustumCulled = false; m.u = u;
  m.set = (L, W = weights) => {
    const P = [], A = [], B = [], K = [], I = []; let total = 0; const lens = L.map((s) => { const q = s.map((p) => p.isVector3 ? p : V(p[0], p[1], p[2] || 0)); if (closed && q.length > 2 && q[0].distanceTo(q[q.length - 1]) > 1e-5) q.push(q[0].clone()); let l = 0; const c = [0]; for (let i = 1; i < q.length; i++) c.push(l += q[i].distanceTo(q[i - 1])); total += l; return { q, c, l }; }); let done = 0;
    lens.forEach(({ q, c, l }, si) => { const n = q.length, base = P.length / 3, shut = n > 2 && q[0].distanceTo(q[n - 1]) < 1e-4; for (let i = 0; i < n; i++) { const a = q[i ? i - 1 : shut ? n - 2 : 0], b = q[i < n - 1 ? i + 1 : shut ? 1 : n - 1], p = q[i]; for (const s of [-1, 1]) { P.push(p.x, p.y, p.z); A.push(a.x, a.y, a.z); B.push(b.x, b.y, b.z); K.push(s, (done + c[i]) / (total || 1), c[i], W ? W[si] : 1); } if (i) { const k = base + i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } } done += l; });
    const g = m.geometry, f = (n, d, k) => { const o = g.attributes[n]; if (o && o.array.length >= d.length) { o.array.set(d); o.needsUpdate = true; } else g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(dynamic && !o ? Math.ceil(d.length * 1.3 / k) * k : d.length).fill(0), k)), g.attributes[n].array.set(d); if (dynamic) g.attributes[n].setUsage(THREE.DynamicDrawUsage); };
    f('position', P, 3); f('prev', A, 3); f('next', B, 3); f('k', K, 4); if (g.index && g.index.array.length >= I.length) { g.index.array.set(I); g.index.needsUpdate = true; } else g.setIndex(new THREE.BufferAttribute(new Uint32Array(dynamic ? Math.ceil(I.length * 1.3) : I.length), 1)), g.index.array.set(I); g.setDrawRange(0, I.length); m.length = total; return m;
  };
  if (strokes) m.set(strokes); return m;
}
/** A soft curve through points. */
export const soft = (pts, n = 60, closed = false) => new THREE.CatmullRomCurve3(pts.map((p) => p.isVector3 ? p : V(p[0], p[1], p[2] || 0)), closed, 'centripetal').getPoints(n);
export const circle = (x, y, z, r, n = 40, axis = 'y') => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; return axis === 'y' ? V(x + c, y, z + s) : axis === 'z' ? V(x + c, y + s, z) : V(x, y + s, z + c); });
