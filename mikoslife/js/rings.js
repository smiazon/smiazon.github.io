// ============================================================================
//  A circle drawn round a thing with an orange pen (2026-12-29, the owner: "a circle highlighting what its talking about", "it highlights objects that you
//  can interact with. or people to talk to"). One stroke that goes round a little more than once, so its ends miss each other, boiling a few times a second.
//  All of them in one draw, after every look, so the orange is the same orange in any glasses.
//  put(id, x, y, z, r, a): this frame, round what stands there (r metres). A new id is drawn on, one no longer put is let go.
// ============================================================================
import { THREE, S, camera, renderer } from './core.js';
import './pickline.js';/* (first: it sets S.postDraw, this one joins on behind it) */

const MAX = 24, L = new Map(), _v = new THREE.Vector3(), _s = new THREE.Vector2();
export const ORANGE = '#e0602f';
const geo = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(2, 2); geo.index = p.index; geo.setAttribute('position', p.attributes.position); }
const iA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); iA.setUsage(THREE.DynamicDrawUsage); iB.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iA', iA); geo.setAttribute('iB', iB); geo.instanceCount = 0;
const mat = new THREE.ShaderMaterial({ name: 'rings', transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3(0.878, 0.376, 0.184) } },
  vertexShader: 'attribute vec4 iA,iB;varying vec2 vP;varying vec4 vB;void main(){vP=position.xy;vB=iB;gl_Position=vec4(iA.xy+position.xy*iA.zw,0.0,1.0);}',
  fragmentShader: `uniform float uT;uniform vec3 uC;varying vec2 vP;varying vec4 vB;/* vB: how much of it is drawn, how strong, its own number, its radius in pixels */
float h(float n){return fract(sin(n*127.1)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(h(i),h(i+1.0),f);}
float R(float t){float b=floor(uT*7.0)*3.7+vB.z*17.0;return 0.79+0.055*t+0.028*sin(t*6.2832*2.0+vB.z*9.0)+0.02*(n1(t*7.0+b)-0.5)*2.0;}
void main(){float r=length(vP),t=fract((atan(vP.y,vP.x)+2.2+vB.z)/6.2832),px=1.0/vB.w,w=clamp(2.1+vB.w*0.012,2.1,3.6)*px;
  float e=vB.x*1.13,d=1e3,k=0.0;if(t<e){d=abs(r-R(t));k=t;}if(t+1.0<e){float d2=abs(r-R(t+1.0));if(d2<d){d=d2;k=t+1.0;}}
  float pr=0.72+0.5*n1(k*23.0+vB.z*5.0);w*=pr*smoothstep(0.0,0.04,k)*smoothstep(0.0,0.05,e-k+0.012);float a=1.0-smoothstep(w-px,w+px*0.6,d),s=(1.0-smoothstep(w,w+px*5.0,d))*0.32;
  float o=max(a,s)*vB.y;if(o<0.01)discard;gl_FragColor=vec4(mix(vec3(0.07,0.04,0.04),uC,a/max(max(a,s),1e-4)),o);}` });
const mesh = new THREE.Mesh(geo, mat), scn = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mesh.frustumCulled = false; scn.add(mesh);
let fr = 0, last = 0;
export function put(id, x, y, z, r = 0.4, a = 1) { let o = L.get(id); if (!o) { if (L.size >= MAX) return; o = { p: 0, a: 0, s: (String(id).split('').reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 7) >>> 0) % 97 / 97 }; L.set(id, o); } o.x = x; o.y = y; o.z = z; o.r = r; o.w = a; o.f = fr; }
export const ringOn = id => L.has(id);
function draw() { const now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; fr++; if (!L.size) return; renderer.getDrawingBufferSize(_s); const W = _s.x, H = _s.y, f = 1 / Math.tan(camera.fov * Math.PI / 360), hid = S.menuOpen || document.body.classList.contains('pausemenu'); let n = 0;
  for (const [id, o] of L) { const on = o.f >= fr - 2; o.p = Math.min(1, o.p + dt / 0.42); o.a += ((on ? o.w : 0) - o.a) * (1 - Math.exp(-dt * (on ? 14 : 9))); if (!on && o.a < 0.02) { L.delete(id); continue; }
    _v.set(o.x, o.y, o.z).applyMatrix4(camera.matrixWorldInverse); const z = -_v.z; if (z < 0.15 || hid || n >= MAX) continue; _v.applyMatrix4(camera.projectionMatrix); if (Math.abs(_v.x) > 1.25 || Math.abs(_v.y) > 1.25) continue;
    const R = Math.max(H * 0.021, Math.min(H * 0.2, o.r / z * f * H / 2)) * 1.25, e = o.p < 1 ? 1 - (1 - o.p) ** 2.4 : 1;/* (never a dot, never the whole window; a little room round the thing) */
    iA.setXYZW(n, _v.x, _v.y, R / W * 2, R / H * 2); iB.setXYZW(n, e, o.a, o.s, R); n++; }
  if (!n) return; geo.instanceCount = n; iA.needsUpdate = iB.needsUpdate = true; mat.uniforms.uT.value = now / 1000 % 1000; const pr = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.setRenderTarget(null); renderer.autoClear = false; renderer.render(scn, cam); renderer.autoClear = ac; renderer.setRenderTarget(pr); }
{ const prev = S.postDraw; S.postDraw = () => { if (prev) prev(); try { draw(); } catch (e) { if (!mat.bad) { mat.bad = 1; console.warn('[rings]', e); } } }; }
try { window.__mikoRings = L; } catch (e) {}
