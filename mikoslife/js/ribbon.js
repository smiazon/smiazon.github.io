// ============================================================================
//  A ribbon of scent lying along the real streets (2026-12-26, out of walkhome.js so the nose can use it too): a strip that follows a route from
//  nav.js, a point every 1.2 m at the ground's own height, strands drifting along it. walkhome.js: the way home. scenttrail.js: what Miko smells.
//  makeRibbon({ name, a, b, end }): a and b its two colours, end how long its far end takes to thin out (metres). lay(route, half) puts it down,
//  Light at night; by day (uD, 0 to 1) it covers what is under it, or the sun would wash it out; in Nuit claire's orange day (uN) it is pale.
//  .len its length, near(x, z) how far along it the nearest point is.
// ============================================================================
import { THREE, scene } from './core.js';
import { heightAt } from './world.js';
import { MASKX } from './roomclip.js';
const NMAX = 1400, STEP = 1.2;
const VS = `attribute vec3 aS;varying vec3 vS;varying float vD;void main(){vS=aS;vec4 m=modelViewMatrix*vec4(position,1.0);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const FS = `uniform float uT,uK,uS,uL,uE,uD,uN;uniform vec3 uA,uB;varying vec3 vS;varying float vD;
float h(float n){return fract(sin(n)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(h(i),h(i+1.0),f);}
void main(){float a=vS.y,s=vS.x;float w=0.0;for(int i=0;i<4;i++){float q=float(i);float c=(n1(s*0.16+q*17.0-uT*0.35)-0.5)*1.25;float d=abs(a-c);w+=exp(-d*d*(60.0-q*8.0))*(0.55+0.45*sin(s*0.5-uT*2.6+q*1.7));}
 float edge=1.0-smoothstep(0.55,1.0,abs(a)),soft=exp(-a*a*3.2)*0.24;float near=smoothstep(uS+0.4,uS+3.5,s),end=1.0-smoothstep(uL-uE,uL,s);
 float run=0.7+0.5*pow(0.5+0.5*sin(s*0.09-uT*1.5),6.0);float g=(w*0.55+soft)*edge*near*end*run*uK;
 vec3 c=mix(uA,uB,clamp(w*0.7,0.0,1.0));float o=min(g*2.1,0.96)*uD;if(uN>0.5){float on=min(g*1.7,0.95);gl_FragColor=vec4(vec3(mix(1.6,3.8,uD))*on,on);return;}/* (2026-12-27, the owner: "the sniffing lines, they should be white": white over whatever lies under it, at every hour, in the blue and orange looks) */gl_FragColor=vec4(mix(c*g*1.6,c*vec3(1.35,0.9,0.45)*o,uD),o);}`;
/* in the two-ink looks (2026-12-27, the owner: "the sniffing lines, they should be white") only what stands in the mask of figures stays white: the strands go into it, cut clean */
const FM = FS.replace('vec3 c=mix(uA,uB', 'if((w*0.75+soft*0.4)*edge*near*end*run*uK<0.24)discard;gl_FragColor=vec4(1.0,0.0,0.0,1.0);return;vec3 c=mix(uA,uB');
export function makeRibbon(o) {
  const R = { mesh: null, seg: [], len: 0 }; let MS = null;
  MASKX.push((ren, cam) => { const b = R.mesh; if (!b || !b.visible || b.material.uniforms.uN.value < 0.5 || b.material.uniforms.uK.value < 0.05) return;
    if (!MS) { MS = new THREE.Scene(); MS.matrixWorldAutoUpdate = false; const q = new THREE.Mesh(b.geometry, new THREE.ShaderMaterial({ uniforms: b.material.uniforms, vertexShader: VS, fragmentShader: FM, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); q.frustumCulled = false; MS.add(q); }
    ren.render(MS, cam); });
  function mesh() { if (R.mesh) return R.mesh; const g = new THREE.BufferGeometry(), I = new Uint32Array((NMAX - 1) * 6);
    for (let i = 0; i < NMAX - 1; i++) { const a = i * 2, k = i * 6; I[k] = a; I[k + 1] = a + 1; I[k + 2] = a + 2; I[k + 3] = a + 1; I[k + 4] = a + 3; I[k + 5] = a + 2; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NMAX * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(NMAX * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 0 }, uS: { value: 0 }, uL: { value: 1 }, uE: { value: o.end || 1.5 }, uD: { value: 0 }, uN: { value: 0 }, uA: { value: new THREE.Vector3(...o.a) }, uB: { value: new THREE.Vector3(...o.b) } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const b = R.mesh = new THREE.Mesh(g, m); b.name = o.name; b.frustumCulled = false; b.userData.noTiny = b.userData.noOcc = true; b.renderOrder = 6; b.visible = false; scene.add(b); return b; }
  R.get = mesh; R.u = () => mesh().material.uniforms;
  /* the route's points, rounded at the corners, a point every 1.2 m, each at the ground's own height across its width; max: only so many metres of it */
  R.lay = (route, half, max = 1e9) => { let P = route.map(p => [p[0], p[1]]); for (let k = 0; k < 2; k++) { const Q = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q.push(P[P.length - 1]); P = Q; }
    const g = mesh().geometry, p = g.attributes.position.array, s = g.attributes.aS.array; let n = 0, d = 0, left = 0; const seg = R.seg = [];
    for (let i = 0; i + 1 < P.length && n < NMAX && d < max; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-4) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let t = left;
      for (; t < L && n < NMAX && d + t < max; t += STEP) { const x = a[0] + ux * t, z = a[1] + uz * t, y0 = heightAt(x, z); for (let e = 0; e < 2; e++) { const q = e ? 1 : -1, X = x + uz * q * half, Z = z - ux * q * half; let y = heightAt(X, Z); if (!Number.isFinite(y) || Math.abs(y - y0) > 0.5) y = y0; const k = (n * 2 + e) * 3; p[k] = X; p[k + 1] = y + 0.09; p[k + 2] = Z; s[k] = d + t; s[k + 1] = q; s[k + 2] = 0; } seg.push([x, z, d + t]); n++; }
      left = t - L; d += L; }
    R.len = Math.min(d, max); g.attributes.position.needsUpdate = g.attributes.aS.needsUpdate = true; g.setDrawRange(0, Math.max(0, n - 1) * 6); R.u().uL.value = R.len; };
  R.near = (x, z) => { let bd = 1e9, bs = 0; for (const q of R.seg) { const e = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (e < bd) { bd = e; bs = q[2]; } } return bs; };
  return R; }
