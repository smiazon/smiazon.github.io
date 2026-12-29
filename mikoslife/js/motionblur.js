// ============================================================================
//  A little motion blur (2026-12-29, the owner: "a small amount of motion blur that would make it really not a noticable thing but rather a thing that is
//  just part of it ... quick and also not loud but it feels there"). Only what the camera's own move does to each pixel since the last picture, from the
//  depth: a third of the way of it, never longer than a fingertip on the screen. Miko stays sharp (she travels with the lens), and so does the near floor
//  under her. Standing still, a cut, Reduce motion and light graphics: nothing runs, the picture goes straight to the screen as before.
//  core.js renderFrame: rt() where the picture should go first, or null; draw(target) lays it on the screen (or the fair's own target). S.noBlur: off.
// ============================================================================
import { THREE, S, camera, renderer, view, sceneDepth } from './core.js';
import { CTL } from './controls.js';
import { FEEL } from './feel.js';
import { Q } from './quality.js';
import { dog } from './actors.js';

const U = { tS: { value: null }, tD: { value: null }, iVP: { value: new THREE.Matrix4() }, pVP: { value: new THREE.Matrix4() }, me: { value: new THREE.Vector3() }, uK: { value: 0.4 }, uM: { value: 0.016 }, asp: { value: 1 } };
const mat = new THREE.ShaderMaterial({ name: 'motionblur', uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader: `uniform sampler2D tS,tD;uniform mat4 iVP,pVP;uniform vec3 me;uniform float uK,uM,asp;varying vec2 vU;
vec3 wp(vec2 u){vec4 w=iVP*vec4(u*2.0-1.0,min(texture2D(tD,u).r,0.99999)*2.0-1.0,1.0);return w.xyz/w.w;}
float her(vec3 w){vec3 d=w-me;d.y*=0.8;return smoothstep(0.62,0.85,length(d));}
void main(){vec3 c0=texture2D(tS,vU).rgb,w=wp(vU);float h=her(w);vec4 q=pVP*vec4(w,1.0);vec2 v=q.w>0.01?(vU-(q.xy/q.w*0.5+0.5))*uK*h:vec2(0.0);
  float l=length(v*vec2(asp,1.0));if(l<0.0007){gl_FragColor=vec4(c0,1.0);return;}if(l>uM)v*=uM/l;
  float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-0.5;vec3 s=c0;float n=1.0;
  for(int i=0;i<6;i++){float t=(float(i)+0.5+j*0.8)/6.0-0.5;vec2 u=clamp(vU+v*t,0.001,0.999);float k=her(wp(u));s+=texture2D(tS,u).rgb*k;n+=k;}
  gl_FragColor=vec4(s/n,1.0);}` });
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scn = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scn.add(quad);
const MB = { rt: null, has: false, vp: new THREE.Matrix4(), prev: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), on: false, n: 0 }, _a = new THREE.Vector4(), _i = new THREE.Matrix4();
/* how far the corners and the middle of the picture went, at ten metres, in heights of the screen */
function moved() { _i.copy(MB.vp).invert(); let m = 0; for (const [x, y] of [[0, 0], [-0.9, 0.8], [0.9, 0.8], [0, -0.9]]) { _a.set(x, y, 0.985, 1).applyMatrix4(_i); _a.divideScalar(_a.w); _a.w = 1; _a.applyMatrix4(MB.prev); if (_a.w < 0.01) return 9; m = Math.max(m, Math.hypot((_a.x / _a.w - x) * 0.5 * U.asp.value, (_a.y / _a.w - y) * 0.5)); } return m; }
S.motionFx = {
  rt() { MB.on = false; const off = S.noBlur || CTL.calm || Q.low || !renderer; U.asp.value = view.oW / Math.max(1, view.oH); camera.updateMatrixWorld(); MB.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const cut = !MB.has || MB.p.distanceTo(camera.position) > 1.6 || MB.q.angleTo(camera.quaternion) > 0.5; let go = false;
    if (!off && !cut) { const m = moved(); go = m > 0.0022 && m < 2; }
    if (go) { const w = view.oW, h = view.oH; if (!MB.rt) MB.rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }); if (MB.rt.width !== w || MB.rt.height !== h) MB.rt.setSize(w, h);
      U.iVP.value.copy(MB.vp).invert(); U.pVP.value.copy(MB.prev); U.me.value.set(dog.pos.x, dog.pos.y + 0.28, dog.pos.z); U.uK.value = (FEEL.cap < 50 ? 0.34 : 0.5) * (S.blurK ?? 1); }
    MB.prev.copy(MB.vp); MB.p.copy(camera.position); MB.q.copy(camera.quaternion); MB.has = true; MB.on = go; return go ? MB.rt : null; },
  draw(to) { U.tS.value = MB.rt.texture; U.tD.value = sceneDepth(); const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(to); renderer.render(scn, cam); renderer.autoClear = ac; MB.n++; } };
try { window.__mikoBlur = MB; } catch (e) {}
