// Miko's own shadow, the way everyone else has theirs (chars2d.js shMat). 2026-12-27, the owner: "shadows being the same as the character but clearly behind and if i spin my camera it will match my camera and stay
// behind the model". She is a real body, not a picture: her coat is laid flat on the ground from where each paw stands, away from the camera and a little to its right, drawn small from above into a picture of its own,
// and that picture lies on the ground under her. It swings round as the camera does. Her shadow from the sun's map is off while this one is on (reallight.js). S.noShade: neither hers nor theirs.
import { THREE, scene, camera, renderer, S, NATL, groundAt } from './core.js';
import { SHU } from './chars2d.js';
import { dog } from './actors.js';

const N = 256, H = 1.35;
export const BEHIND = { ok: true, on: false, mesh: null, err: null };
const rt = new THREE.WebGLRenderTarget(N, N, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false });
const U = { uC: { value: new THREE.Vector4() }, uD: { value: new THREE.Vector4() }, uSh: { value: new THREE.Vector4() }, tM: { value: rt.texture } };
/* the coat pressed flat: up is away from the camera, right is the camera's right */
const flat = new THREE.ShaderMaterial({ uniforms: { uC: U.uC, uD: U.uD }, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
  vertexShader: `#include <common>
#include <skinning_pars_vertex>
uniform vec4 uC,uD;
void main(){vec3 transformed=position;
#include <skinbase_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);float h=max(w.y-uC.y,0.);vec2 r=vec2(uD.y,-uD.x),q=w.xz-uC.xz+(r*0.62-uD.xy)*uD.z*h;gl_Position=vec4(dot(q,r)/uC.w,-dot(q,uD.xy)/uC.w,0.,1.);}`,
  fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
const lay = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  vertexShader: `uniform vec4 uC,uD;varying vec2 vQ;
void main(){vQ=position.xy;vec2 r=vec2(uD.y,-uD.x),q=uC.xz+(r*position.x-uD.xy*position.y)*uC.w;vec3 p=vec3(q.x,uC.y+0.02,q.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
vec3 tc=cameraPosition-p;vec4 nr=projectionMatrix*viewMatrix*vec4(p+tc*min(0.5,0.05/max(length(tc),0.1)),1.);if(nr.w>0.06)gl_Position.z=nr.z/nr.w*gl_Position.w;}`,
  fragmentShader: `uniform sampler2D tM;uniform vec4 uSh;varying vec2 vQ;
void main(){float t=clamp((length(vQ)-0.15)/0.7,0.,1.),a=texture2D(tM,vQ*0.5+0.5,0.6+1.5*t).r;vec2 e=1.-smoothstep(0.82,1.,abs(vQ));a=smoothstep(0.08,mix(0.8,0.6,t),a)*uSh.y*mix(1.,0.65,t)*e.x*e.y;if(a<0.004)discard;gl_FragColor=vec4(0.035,0.02,0.05,a);}` });
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
const quad = new THREE.Mesh(g, lay); quad.frustumCulled = false; quad.visible = false; quad.renderOrder = -1; quad.name = 'miko-behind'; quad.userData.portalKeep = true; quad.userData.noTiny = true; scene.add(quad); BEHIND.mesh = quad;
const own = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); own.matrixWorldAutoUpdate = false;
let root = null, coat = null, twin = null;
const _c = new THREE.Color();
function find() { if (coat && coat.parent && root.parent) return true; root = coat = null; for (const o of scene.children) if (o.name === 'miko') root = o; if (!root) return false; root.traverse(o => { if (o.name === 'miko-coat') coat = o; }); if (!coat) return false;
  if (twin) own.remove(twin); twin = new THREE.SkinnedMesh(coat.geometry, flat); twin.frustumCulled = false; twin.matrixAutoUpdate = false; twin.matrixWorldAutoUpdate = false; twin.skeleton = coat.skeleton; own.add(twin); return true; }
function step() {
  const k = SHU.value.y; quad.visible = BEHIND.on = false; if (S.noShade || k < 0.01 || !find() || !root.visible || !coat.visible) return;
  const gy = groundAt(dog.pos.x, dog.pos.z, dog.pos.y + 0.01, 0.05), up = dog.pos.y - gy, dx = camera.position.x - dog.pos.x, dz = camera.position.z - dog.pos.z, l = Math.hypot(dx, dz), far = Math.hypot(l, camera.position.y - dog.pos.y);
  const f = k * (1 - Math.min(1, Math.max(0, (up - 0.4) / 1.8))) * (1 - Math.min(1, Math.max(0, (far - 30) / 20))); if (!(f > 0.01)) return;
  const L = SHU.value.x, hx = l > 1e-3 ? dx / l : 0, hz = l > 1e-3 ? dz / l : 1, s = L * (0.3 + Math.max(0, up)); U.uD.value.set(hx, hz, L, 0); U.uC.value.set(dog.pos.x + (hz * 0.62 - hx) * s, gy, dog.pos.z + (-hx * 0.62 - hz) * s, H); U.uSh.value.set(L, f, 0, 0);
  root.updateMatrixWorld(true); twin.matrixWorld.copy(coat.matrixWorld); twin.bindMode = 'detached'; twin.bindMatrix.copy(coat.bindMatrix); twin.bindMatrixInverse.copy(coat.bindMatrixInverse);
  const t0 = renderer.getRenderTarget(), ac = renderer.autoClear, ca = renderer.getClearAlpha(); renderer.getClearColor(_c); renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(true, false, false); renderer.render(own, cam);
  renderer.setRenderTarget(t0); renderer.setClearColor(_c, ca); renderer.autoClear = ac; quad.visible = BEHIND.on = true; }
const pre0 = NATL.pre;
NATL.pre = () => { if (pre0) pre0(); if (BEHIND.ok) try { step(); } catch (e) { BEHIND.ok = false; BEHIND.err = String(e && e.stack || e); quad.visible = false; console.warn('[behind] off:', e); } };
