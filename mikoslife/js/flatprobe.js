// ============================================================================
//  MIKO: the flat's shine (2026-12-21, the owner: "reflection probe on the arc lamp with the monkey hanging" and "microfacet shading on
//  the leather highlights. (maybe the drum chair and office chairs)")
//  ONE MESH, ONE MATERIAL for everything in the flat that shines: the arc lamp's chrome pole and arc, its dome's metal, its polished marble
//  base, and the leather (the drum throne, the black office chair, the white gaming chair). world.js and homefurn.js hand their parts in
//  (shineList: a list their own add/put/P helpers push to), shineBuild merges them into the flat's group: one draw for all of it.
//  THE LIGHT: three's own physical lighting (MeshStandardMaterial: a GGX lobe, Smith's visibility, Schlick's fresnel: Cook-Torrance) from
//  the flat's real lamps (core.js: the ranked point lights), and the light map's lamps (core.js LP: every other lamp in the flat) each as a
//  glint along the way the map says its light comes from. Their diffuse is the flat's as before (the same Lambert term, the light map's).
//  THE PROBE: a small cube view of the living room from beside the arc lamp (128 a face, half float), filtered by three's PMREM so a
//  rough surface reads a blurred copy and a polished one a sharp one; read box-projected on the living room's walls, floor and ceiling, so
//  the arc shows the windows and the lamps' glow where they really are as it bends. Drawn only when it matters, never every frame: when
//  she first comes home, when the flat's lamps change (the lights app's colours, scenes and switches, a lamp switched), when the hour's
//  light moves on (dawn, dusk), when the look changes the lamps, and once a while; one face a frame, then the filter. The flat's own
//  colours are in it, so the lights app's pink is pink in the chrome. Outside the living room (the leather, in the studio) the light
//  map's four sides stand in for the room. Light graphics: the probe drawn once; phones: no probe (the light map's room only).
//  LEATHER: a pebbled grain made in the shader (two cellular layers) bends the normal and breaks the highlight up; worn spots (the seat
//  where you sit, the front edge, the arms' edges, the throne's rim) are smoother and glossier. Base colours as they were.
// ============================================================================
import { THREE, S, Q, VIBE, scene, camera, renderer, LIGHTS } from './core.js';
import { onFrame } from './waterrefl.js';

export const SH = { CHROME: 0, DOME: 1, MARBLE: 2, LEATHER: 3 };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const edge = n => sm(0.06, 0.28, 1 - Math.max(Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)));/* (an rbox's rounded edge: its normal leans off every axis) */
/* where leather wears (p, n: the part's own position and normal, before it's placed): 0 new, 1 worn smooth */
export const WEAR = {
  edge: (k = 1) => (p, n) => k * edge(n),
  seat: (w, d) => (p, n) => Math.min(1, edge(n) * (0.5 + 0.5 * sm(-d / 2, d / 2, p.z)) + (n.y > 0.6 ? 0.7 * (1 - sm(0, 1, (p.x / (w * 0.42)) ** 2 + (p.z / (d * 0.42)) ** 2)) : 0)),/* (the front edge more than the back; where you sit) */
  back: (w, h) => (p, n) => Math.min(1, edge(n) * (0.55 + 0.45 * sm(-h / 2, h / 2, p.y)) + (n.z > 0.6 ? 0.4 * (1 - sm(0, 1, (p.x / (w * 0.4)) ** 2 + (p.y / (h * 0.4)) ** 2)) : 0)),/* (the top edge, where shoulders and hands go; where a back leans) */
  cap: (p, n) => n.y > 0.5 ? 0.8 * (1 - sm(0, 0.75, p.x * p.x + p.z * p.z)) : 0.15,/* (the throne's top, a unit cylinder) */
  rim: (p, n) => 0.85 * sm(0.2, 0.95, Math.abs(n.z)),/* (the throne's rolled rim: the torus laid flat, its top and bottom along its own z) */
  arm: (p, n) => n.y > 0.5 ? 0.75 : 0.3 };/* (an arm pad, a unit box: its top under the forearm) */

export const FP = { parts: [], mesh: null, group: null, mat: null, probe: !Q.lowDev, stat: {} };
const PSZ = 128, CUBEH = 4 * PSZ;/* (PMREM's output for a 128 cube: 384 × 512, mips to 7) */
/* the living room as the probe sees it (the flat's frame: u, y over the floor, v): the TV wall to the studio wall, the kitchen's back wall to the
   King window; and where the probe stands: beside the arc lamp, below its arc, clear of the monkey */
const BOX0 = [3.64, 0.0, 1.62], BOX1 = [7.07, 2.75, 9.96], PPOS = [6.3, 1.5, 9.15];
const U = { fpEnv: { value: null }, fpK: { value: new THREE.Vector4(0, 3.0, 2.2, 0.4) }, fpRot: { value: new THREE.Matrix3() },
  fpPP: { value: new THREE.Vector3() }, fpB0: { value: new THREE.Vector3() }, fpB1: { value: new THREE.Vector3() } };/* fpK: x the probe ready, y the lamps' highlight cap, z the room's, w the light map's room in a reflection */

// ---------------------------------------------------------------- the parts
export function shine(p, kind, wear) { FP.parts.push({ g: p.g, m: p.m, c: p.c, kd: kind, w: wear || null }); }
export const shineList = (kind, wear) => ({ push: p => shine(p, kind, wear) });/* (the callers' own helpers push {g, m, c}: an add, a put, a rod) */
const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3(), _c = new THREE.Color();
function merge(L) { let n = 0; const gs = L.map(p => { const q = p.g.index ? p.g.toNonIndexed() : p.g; n += q.attributes.position.count; return q; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), K = new Float32Array(n * 2); let o = 0;
  L.forEach((p, i) => { const q = gs[i], pa = q.attributes.position, na = q.attributes.normal; _nm.getNormalMatrix(p.m); _c.set(p.c);
    for (let k = 0; k < pa.count; k++, o++) { _p.fromBufferAttribute(pa, k); _n.fromBufferAttribute(na, k); K[o * 2] = p.kd; K[o * 2 + 1] = p.w ? p.w(_p, _n) : 0;
      _p.applyMatrix4(p.m).toArray(P, o * 3); _n.applyMatrix3(_nm).normalize().toArray(N, o * 3); C[o * 3] = _c.r; C[o * 3 + 1] = _c.g; C[o * 3 + 2] = _c.b; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 2)); g.computeBoundingSphere(); return g; }
/* (again when homefurn.js adds the leather: one mesh for the whole flat) */
export function shineBuild(g, fy) { if (fy !== undefined) FP.fy = fy; if (!g || !FP.parts.length) return; const geo = merge(FP.parts);
  if (!FP.mesh) { FP.mesh = new THREE.Mesh(geo, shineMat()); FP.mesh.name = 'flatshine'; g.add(FP.mesh); } else { FP.mesh.geometry.dispose(); FP.mesh.geometry = geo; }
  FP.group = g; place(); }
function place() { const g = FP.group; if (!g) return; g.updateMatrixWorld(); U.fpRot.value.setFromMatrix4(g.matrixWorld);
  const fy = FP.fy || 0; U.fpB0.value.set(BOX0[0], fy + BOX0[1], BOX0[2]); U.fpB1.value.set(BOX1[0], fy + BOX1[1], BOX1[2]); U.fpPP.value.set(PPOS[0], fy + PPOS[1], PPOS[2]); }

// ---------------------------------------------------------------- the material
const GL_COMMON = `
varying vec2 vFK;varying vec3 vFP;
uniform sampler2D fpEnv;uniform vec4 fpK;uniform mat3 fpRot;uniform vec3 fpPP,fpB0,fpB1;
float fpKind,fpWear,fpCr,fpFade;vec3 fpGl;
vec3 fpH3(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float fpN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(fpH3(i).x,fpH3(i+vec3(1,0,0)).x,f.x),mix(fpH3(i+vec3(0,1,0)).x,fpH3(i+vec3(1,1,0)).x,f.x),f.y),mix(mix(fpH3(i+vec3(0,0,1)).x,fpH3(i+vec3(1,0,1)).x,f.x),mix(fpH3(i+vec3(0,1,1)).x,fpH3(i+vec3(1,1,1)).x,f.x),f.y),f.z);}
/* the nearest of the scattered points (one in each cell, kept off its walls): x its distance, yzw the way to it. The eight cells round the
   nearest corner only, not all 27: a rare wrong pick is a pebble's edge a little off, unseen in a grain this fine (a third of the cost) */
vec4 fpCell(vec3 p){vec3 i=floor(p),f=fract(p),b=step(0.5,f)-1.0;float d=9.0;vec3 v=vec3(0.0);
  for(int z=0;z<=1;z++)for(int y=0;y<=1;y++)for(int x=0;x<=1;x++){vec3 o=b+vec3(float(x),float(y),float(z));vec3 r=o+0.15+0.7*fpH3(i+o)-f;float e=dot(r,r);if(e<d){d=e;v=r;}}
  return vec4(sqrt(d),v);}
`;
/* after the lights' own declarations (the light map's samplers are there): the lamps' glints, the room it reflects */
const GL_LIGHT = `
float fpDg(float a2,float nh){float d=nh*nh*(a2-1.0)+1.0;return a2/(PI*d*d);}
float fpVg(float a2,float nl,float nv){float gv=nl*sqrt(nv*nv*(1.0-a2)+a2),gl=nv*sqrt(nl*nl*(1.0-a2)+a2);return 0.5/max(gv+gl,1e-6);}
vec3 fpGGX(vec3 L,vec3 V,vec3 N,vec3 f0,float r){vec3 H=normalize(L+V);float nl=max(dot(N,L),0.0),nv=max(dot(N,V),1e-4),nh=max(dot(N,H),0.0),vh=max(dot(V,H),0.0);
  float a=r*r,a2=a*a;vec3 F=f0+(1.0-f0)*pow(1.0-vh,5.0);return F*(fpVg(a2,nl,nv)*fpDg(a2,nh)*nl);}
float fpInBox(){
#ifdef ENVMAP_TYPE_CUBE_UV
  vec3 a=step(fpB0,vFP)*step(vFP,fpB1);return fpK.x*a.x*a.y*a.z;
#else
  return 0.0;
#endif
}
#ifdef MIKO_LP
/* the light map's lamps (all but the few real point lights) as one glint: from the way its four sides say the light comes, at the lamps' height */
vec3 fpGlint(vec3 wp,vec3 wn,vec3 wv,vec3 f0,float r){vec2 uv=(wp.xz-uLPBox.xy)*uLPBox.z+0.5;if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0)return vec3(0.0);
  vec4 t=texture2D(uLPMap,clamp(uv,vec2(0.001),vec2(0.999))*FP_LPQ);float g=lpL(t.rgb);if(g<1e-5)return vec3(0.0);vec4 f=texture2D(uLPMap2,uv);float s=max(dot(f,vec4(1.0)),1e-5);
  vec2 F=vec2(f.x-f.y,f.z-f.w)/s;vec3 L=normalize(vec3(F.x*1.1,t.a/g-wp.y+0.001,F.y*1.1));
  return fpLP(wp,L,wv)*fpGGX(L,wv,wn,f0,max(r,0.2))*0.6;}
/* the room it reflects: the probe (box projected on the living room), or the light map's room seen along the reflection */
vec3 fpEnvRad(vec3 wp,vec3 wn,vec3 wv,float r,vec3 irr,float pk){vec3 R=reflect(-wv,wn);R=normalize(mix(R,wn,r*r));
  vec3 e=(fpLP(wp,R,wv)+irr*(0.55+0.45*R.y))*RECIPROCAL_PI*fpK.w;/* (the map's lamps are in it as wide glows: a part of them, or black leather reads grey) */
#ifdef ENVMAP_TYPE_CUBE_UV
  if(pk>0.5){vec3 lr=transpose(fpRot)*R+vec3(1.3e-5,1.7e-5,1.1e-5);vec3 t1=(fpB1-vFP)/lr,t2=(fpB0-vFP)/lr,tf=max(t1,t2);float t=max(min(min(tf.x,tf.y),tf.z),0.0);
    e=textureCubeUV(fpEnv,fpRot*(vFP+lr*t-fpPP),r).rgb;}
#endif
  return min(e,vec3(fpK.z));}
#endif
`;
const GL_COLOR = `
fpKind=floor(vFK.x+0.5);fpWear=clamp(vFK.y,0.0,1.0);fpCr=0.0;fpGl=vec3(0.0);float fpFq=230.0;fpFade=1.0-smoothstep(0.28,0.85,length(fwidth(vFP))*fpFq);/* (the grain's size against a pixel's, outside any branch) */
if(fpKind>2.5){/* leather: two layers of pebbles, the creases between them a shade darker; faded out where a pebble is under a pixel */
  vec3 p=vFP*fpFq;
  if(fpFade>0.001){vec4 c=fpCell(p),c2=fpCell(p*2.3+vec3(7.1,3.3,5.9));fpCr=smoothstep(0.42,0.8,c.x)*0.75+smoothstep(0.45,0.8,c2.x)*0.25;
    fpGl=(c.yzw*0.11+c2.yzw*0.08)*fpFade*(1.0-0.65*fpWear);diffuseColor.rgb*=1.0-0.04*fpCr*fpFade;}}
else if(fpKind>1.5){/* marble: soft grey veins through it, a faint cloud */
  vec3 q=vFP*5.0;float w=fpN(q)+0.5*fpN(q*2.1+3.7);float v=abs(sin(vFP.x*4.0+vFP.y*9.0+vFP.z*3.0+w*5.0));diffuseColor.rgb*=(1.0-0.2*(1.0-smoothstep(0.0,0.16,v)))*(0.97+0.05*fpN(vFP*40.0));}
`;
const GL_ROUGH = `
if(fpKind<0.5)roughnessFactor=0.06;else if(fpKind<1.5)roughnessFactor=0.14;else if(fpKind<2.5)roughnessFactor=0.11;
else roughnessFactor=mix(0.5,0.3,fpWear)+0.08*fpCr*fpFade+0.07*(1.0-fpFade);`;
const GL_NORMAL = `
if(fpKind>2.5&&fpFade>0.001){vec3 gv=mat3(viewMatrix)*(fpRot*fpGl);normal=normalize(normal-(gv-normal*dot(gv,normal)));}`;
const GL_PHYS = `
float fpEnvR=material.roughness;if(fpKind<1.5)material.roughness=max(material.roughness,0.2);/* (the lamps are not points: a chrome highlight a lamp wide; the room stays sharp) */`;
const GL_MAPS = `
#ifdef MIKO_LP
{mat3 fR=transpose(mat3(viewMatrix));vec3 fW=cameraPosition+fR*geometryPosition,fN=normalize(fR*geometryNormal),fV=normalize(fR*geometryViewDir);float pk=fpInBox();
  if(fpKind>2.5||pk<0.5)reflectedLight.directSpecular+=fpGlint(fW,fN,fV,material.specularColor,material.roughness);
  reflectedLight.directSpecular/=1.0+reflectedLight.directSpecular/fpK.y;/* (a soft ceiling: a lamp in the chrome bright, not a white blaze over the monkey) */radiance+=fpEnvRad(fW,fN,fV,fpEnvR,irradiance,pk);}
#endif
`;
/* the light map's reader (core.js LP_GLSL) as it is today: how many arguments it takes, how map 1 is laid out (one map, or four in one) */
function lpGlue() { const ch = THREE.ShaderChunk.lights_pars_begin, m = /vec3\s+lpIrr\s*\(([^)]*)\)/.exec(ch), n = m ? m[1].split(',').length : 0;
  const q = /texture2D\(uLPMap,\s*q\)/.test(ch) && /\)\s*\*\s*0\.5\s*;\s*vec4\s+t\s*=\s*texture2D\(uLPMap,\s*q\)/.test(ch) ? '0.5' : '1.0';
  const call = n === 4 ? '{float a=1.0;return lpIrr(wp,wn,wv,a);}' : n === 3 ? '{return lpIrr(wp,wn,wv);}' : '{return vec3(0.0);}';
  if (n !== 3 && n !== 4) console.warn('[shine] the light map reader changed: the room left out of the reflections');
  return '#define FP_LPQ ' + q + '\n#ifdef MIKO_LP\nvec3 fpLP(vec3 wp,vec3 wn,vec3 wv)' + call + '\n#endif\n'; }
function shineMat() { if (FP.mat) return FP.mat; const pr = FP.probe;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, emissive: 0x0c0a08 });/* (the flat's own faint warmth, as patMat) */
/* three's cube-UV reader, without three's own env map: the probe is read here, box projected. (2026-12-27: written into the shader itself, over whatever three put there: with the town's sky on
     too, stepping out in Human vision, the same names came twice and the chrome failed to draw) */
  const CUV = pr ? [['ENVMAP_TYPE_CUBE_UV', ''], ['CUBEUV_TEXEL_WIDTH', 1 / (3 * Math.max(PSZ, 112))], ['CUBEUV_TEXEL_HEIGHT', 1 / CUBEH], ['CUBEUV_MAX_MIP', (Math.log2(CUBEH) - 2).toFixed(1)]].map(([k, v]) => `#undef ${k}\n#define ${k} ${v}\n`).join('') : '';
  const miss = [];
  const rep = (s, a, b) => { if (s.indexOf(a) < 0) { miss.push(a); return s; } return s.replace(a, b); };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); miss.length = 0; const lp = lpGlue();
    let v = sh.vertexShader; v = rep(v, '#include <common>', '#include <common>\nattribute vec2 aK;varying vec2 vFK;varying vec3 vFP;'); v = rep(v, '#include <begin_vertex>', '#include <begin_vertex>\nvFK=aK;vFP=position;'); sh.vertexShader = v;
    let f = sh.fragmentShader; f = rep(f, '#include <common>', '#include <common>\n' + GL_COMMON); f = rep(f, '#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + lp + GL_LIGHT);
    f = rep(f, '#include <color_fragment>', '#include <color_fragment>\n' + GL_COLOR); f = rep(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + GL_ROUGH);
    f = rep(f, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=fpKind<1.5?1.0:0.0;'); f = rep(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GL_NORMAL);
    f = rep(f, '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + GL_PHYS); f = rep(f, '#include <lights_fragment_maps>', GL_MAPS + '#include <lights_fragment_maps>'); sh.fragmentShader = CUV + f;
    if (miss.length) console.warn('[shine] shader hooks not found:', miss.join(', ')); };
  m.customProgramCacheKey = () => 'flatshine2' + (pr ? 'p' : 'n'); return FP.mat = m; }

// ---------------------------------------------------------------- the probe: drawn when it matters, one face a frame, then filtered
const PR = { cube: null, cams: null, pm: null, env: null, face: -1, want: true, nextAt: 0, last: -1e9, quick: 0, ok: false, fail: false, hide: [], list: [], col: new THREE.Color(),
  sig: null, vis: -1, visN: 0, apt: [], aptN: -1, n: 0, ms: [], fms: 0 };
FP.pr = PR;
const _cc = new THREE.Color(), _v = new THREE.Vector3();
function ensureRT() { if (PR.cube) return; const rt = new THREE.WebGLCubeRenderTarget(PSZ, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  PR.cube = new THREE.CubeCamera(0.05, 30, rt); PR.cube.coordinateSystem = renderer.coordinateSystem; PR.cube.updateCoordinateSystem(); PR.cams = PR.cube.children; PR.pm = new THREE.PMREMGenerator(renderer); }
/* what the probe holds: the flat's lamps (strength by colour), the hour's light, the look's lamps, what's shown in the flat */
function lampSums() { if (LIGHTS.length !== PR.aptN) { PR.aptN = LIGHTS.length; PR.apt = LIGHTS.filter(L => L.apt); }
  let r = 0, g = 0, b = 0; for (const L of PR.apt) { const k = Math.max(0, L.i) * (L.k ?? 1); r += k * L.color.r; g += k * L.color.g; b += k * L.color.b; } return [r, g, b]; }
function visCount() { let n = 0; FP.group.traverseVisible(o => { if (o.isMesh && !o.isInstancedMesh) n++; }); return n; }
function changed() { const [r, g, b] = Q.low ? [0, 0, 0] : lampSums(), d = Math.round((S.dayK || 0) * (Q.low ? 2 : 16)), k = VIBE.key || '';
  if (++PR.visN % 30 === 1) PR.vis = visCount();
  const s = PR.sig; if (!s) { PR.sig = { r, g, b, d, k, vis: PR.vis }; return true; }
  const t = s.r + s.g + s.b, dl = Math.abs(r - s.r) + Math.abs(g - s.g) + Math.abs(b - s.b);
  if (dl > 0.06 * t + 0.03 || d !== s.d || k !== s.k || PR.vis !== s.vis) { PR.why = dl > 0.06 * t + 0.03 ? 'lamps' : d !== s.d ? 'hour' : k !== s.k ? 'look' : 'shown'; PR.sig = { r, g, b, d, k, vis: PR.vis }; return true; } return false; }
/* the lights three will count in the town's pass this frame (all of them are the scene's own children): the probe's pass counts the same, so
   no lit material rebuilds its program between the two */
function lightsNow(out) { const ch = scene.children, m = camera.layers.mask; for (let i = 0, n = ch.length; i < n; i++) { const o = ch[i]; if (o.isLight && o.visible && (o.layers.mask & m)) out.push(o); } return out; }
function outside() { const f = scene.fog && scene.fog.color, dk = S.dayK || 0; if (f) PR.col.copy(f); else PR.col.setRGB(0.05, 0.06, 0.09); return PR.col.multiplyScalar(0.35 + 1.15 * dk); }/* (the windows: the hour's sky, bright by day, near black at night) */
function startCapture() { ensureRT(); const g = FP.group; place(); g.localToWorld(_v.copy(U.fpPP.value)); PR.cube.position.copy(_v); for (const c of PR.cams) c.layers.mask = camera.layers.mask; PR.cube.updateMatrixWorld(true);
  PR.hide.length = 0; g.traverse(o => { if (o.visible && (o === FP.mesh || o.isPoints || o.isSprite)) PR.hide.push(o); });/* (not itself; the halo points are sized for the screen, not a 128 face) */ outside(); }
function face(i) { const t0 = performance.now(), ch = scene.children, mw = scene.matrixWorldAutoUpdate, sm2 = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, bg = scene.background,
    prev = renderer.getRenderTarget(), pf = renderer.getActiveCubeFace(), pml = renderer.getActiveMipmapLevel(), ca = renderer.getClearAlpha(); renderer.getClearColor(_cc);
  const L = PR.list; L.length = 0; L.push(FP.group); lightsNow(L); for (const o of PR.hide) o.visible = false;
  const ob = scene.onBeforeRender;
  try { scene.children = L; scene.onBeforeRender = () => {}; /* (2026-12-24: the once-a-frame steps hung on scene.onBeforeRender wait for the real picture: run in here, what they add to the scene went on this pass's own short list and was lost) */ scene.matrixWorldAutoUpdate = false; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; scene.background = null; renderer.setClearColor(PR.col, 1);
    renderer.setRenderTarget(PR.cube.renderTarget, i, 0); renderer.render(scene, PR.cams[i]); }
  catch (e) { console.warn('[shine] probe face', e); PR.fail = true; }
  finally { scene.children = ch; scene.onBeforeRender = ob; scene.matrixWorldAutoUpdate = mw; renderer.shadowMap.autoUpdate = sm2; renderer.autoClear = ac; scene.background = bg; renderer.setClearColor(_cc, ca);
    for (const o of PR.hide) o.visible = true; renderer.setRenderTarget(prev, pf, pml); }
  PR.fms += performance.now() - t0; }
function filter() { const t0 = performance.now(), prev = renderer.getRenderTarget(), pf = renderer.getActiveCubeFace(), pml = renderer.getActiveMipmapLevel();
  try { const out = PR.pm.fromCubemap(PR.cube.renderTarget.texture, PR.env); if (out !== PR.env) { if (PR.env) PR.env.dispose(); PR.env = out; }
    if (PR.env.height !== CUBEH) { console.warn('[shine] probe size', PR.env.width, PR.env.height); PR.fail = true; return; } U.fpEnv.value = PR.env.texture; U.fpK.value.x = 1; PR.ok = true; }
  catch (e) { console.warn('[shine] probe filter', e); PR.fail = true; }
  finally { renderer.setRenderTarget(prev, pf, pml); const ms = performance.now() - t0; PR.ms.push([+PR.fms.toFixed(2), +ms.toFixed(2)]); if (PR.ms.length > 8) PR.ms.shift(); PR.fms = 0; PR.n++; } }
function tick(dt, now) {
  if (!FP.probe || PR.fail || S.noShineProbe) { U.fpK.value.x = 0; return; }
  const g = FP.group; if (!g || !FP.mesh || !S.indoor || !g.visible || S.vibeOut || VIBE.curve) { if (PR.face >= 0 && PR.face < 7) { PR.face = -1; PR.want = true; } return; }
  if (PR.face < 0) { if (changed()) PR.want = true; if (!Q.low && now - PR.last > 45000) PR.want = true;
    if (Q.low && PR.ok && now - PR.last < 30000) return;/* (Light graphics: the probe kept, drawn again only at a turn of the day: night, dusk, day) */
    if (!PR.want || now < PR.nextAt) return; PR.want = false; startCapture(); PR.face = 0; }
  if (PR.face < 6) { face(PR.face++); return; } if (PR.face > 6) return;
  PR.face = 7; queueMicrotask(() => { filter(); PR.face = -1; });/* (the filter after the frame: during the town's pass core.js's portal test culls anything drawn outside the flat, the filter's own quads too) */
  PR.quick = now - PR.last < 3000 ? PR.quick + 1 : 0; PR.last = now; PR.nextAt = now + (PR.quick > 2 ? 2000 : 400); }/* (the lights moving all the time, Party, Rainbow: every 2 s at most) */
onFrame(tick);
/* (for a look before and after, and the numbers) */
FP.plain = on => { if (!FP.mesh) return; if (on) { if (!FP._lam) FP._lam = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0a08 }); FP.mesh.material = FP._lam; } else FP.mesh.material = shineMat(); };
FP.state = () => ({ probe: FP.probe, ok: PR.ok, fail: PR.fail, captures: PR.n, ms: PR.ms, face: PR.face, parts: FP.parts.length, verts: FP.mesh ? FP.mesh.geometry.attributes.position.count : 0, env: PR.env ? [PR.env.width, PR.env.height] : null });
FP.recapture = () => { PR.want = true; PR.nextAt = 0; };
try { window.__mikoShine = FP; } catch (e) {}
