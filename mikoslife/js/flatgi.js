// ============================================================================
//  MIKO: the flat's own light (2026-12-21, the owner: "cove lighting in the aparmtnet / contact shadows on the furnature so it grounds it /
//  penumbra on the shadows please to soften them / an area light / global illumination inside the aparmtnet to bounce the life out")
//  All of it in the flat's light map (core.js LP: ~5 cm a texel, one map for every lamp, read by every lit shader), none of it per object:
//  WHAT STANDS WHERE: the flat seen once from above and from below (heights only): the top of whatever is at each spot and the underside
//  of whatever hangs over it (a table's top, the head of a doorway). Built once, when she first comes home.
//  SHADOWS: for each lamp, a little square of the map round it (its reach) saying how much of the lamp each spot sees: on the top of what
//  stands there, on the floor, on a wall at the lamp's own height. Marched through what stands where toward a few points across the bulb
//  (a lamp is not a point), so a shadow is sharp where the thing touches and widens and softens away from it. Worked out once per lamp.
//  AREA LIGHTS: the windows and the balcony door are rectangles of sky (their light the exact form factor of the pane, its shadows
//  marched toward points across it), not a point light by the glass.
//  CONTACT SHADOWS: how much of the room each spot of floor sees past what stands round it (a few directions, a metre out): dark right under
//  and beside the sofa, the bed, the tables, the drums, a line round the rugs; fading up the walls and the sides of things.
//  BOUNCE: every frame, what the floor, the rugs, the tops of things, the sun's patches and the coves' ceiling give back (each lit as the
//  map says, in its own colour), blurred over a metre: the ceiling and the walls take it (the lamps' colours too, the lights app's).
//  COVES: a slim ledge round the top of the living room's walls (the bedroom's, over the bed and the window) with its strip hidden on it:
//  the ceiling washed from the wall out, the wall above the ledge bright, a soft fade under it. A light in the lights app (Cove light).
//  Off (S.noFlatGI, or FG.on false): the light map as before. Phones and light graphics: coarser shadows, fewer rays, a smaller bounce.
// ============================================================================
import { THREE, S, renderer, LIGHTS, APTU, APTL, LPX } from './core.js';
import { Q } from './quality.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';

const LO = !!(Q && Q.low), N = 512;/* (what stands where, the contact shadows, the coves: the light map's own texel, core.js LP.S) */
const TS = LO ? 64 : 128, AT = LO ? 512 : 1024, PER = AT / TS, BN = LO ? 64 : 128;/* (a lamp's shadow square, the squares' sheet, the bounce) */
export const FG = { on: true, cove: true, ao: 0.82, bounce: 0.5, coveK: 3.2, areaK: 4.4, built: false, st: 0, wait: 0, nApt: 0, todo: [], slot: 0, ms: {}, ledge: null };
const COVES = [/* the flat's frame: [u0, v0, u1, v1, the room's side (u, v)]; rect: the room the wash stays in */
  { id: 'livV', n: 1, rect: [3.56, 7.14, 4.6, 10.0], seg: [[3.63, 5.35, 3.63, 9.965, 1, 0], [3.63, 9.965, 7.08, 9.965, 0, -1], [7.08, 6.85, 7.08, 9.965, -1, 0]], c0: new THREE.Color(0xffb878), col: new THREE.Color() },
  { id: 'bedV', n: 2, rect: [0.18, 3.54, 4.4, 8.4], seg: [[0.225, 4.43, 0.225, 8.36, 1, 0], [0.225, 8.36, 3.51, 8.36, 0, -1]], c0: new THREE.Color(0xffb878), col: new THREE.Color() }];
const LEDGE = { y0: 2.53, y1: 2.57, lip: 2.6, d: 0.13, strip: 2.575, ceil: 2.75 };

// ---------------------------------------------------------------- the passes
const HF = THREE.HalfFloatType, R = {}, B = new THREE.Vector4();/* (B: the map's box: centre x, z, 1 / width, the floor) */
const mkRT = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: HF, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
const FQ = { cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new THREE.Scene(), m: new THREE.Mesh(new THREE.PlaneGeometry(2, 2)) };
FQ.m.frustumCulled = false; FQ.sc.add(FQ.m); FQ.sc.matrixAutoUpdate = false;
const VQ = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
const sm = (u, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VQ, fragmentShader: fs, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...o });
function blit(mat, rt, vp) { FQ.m.material = mat; if (vp) rt.viewport.set(vp[0], vp[1], vp[2], vp[3]); else rt.viewport.set(0, 0, rt.width, rt.height); renderer.setRenderTarget(rt); renderer.render(FQ.sc, FQ.cam); }
function keep(f) { const prt = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), ac = renderer.autoClear; renderer.autoClear = false;
  try { f(); } finally { renderer.autoClear = ac; renderer.setClearColor(cc, ca); renderer.setRenderTarget(prt); } }

/* what stands where: k 0 the top (up-facing, highest; its colour too), 1 the underside (down-facing, the lowest over 3 cm and over what's low on
   the floor), 2 something's foot on the floor (down-facing at the floor), 3 the lowest top over the floor (a rug's, a threshold's, a skirting
   board's: what stands on the floor and is no higher), 4 the highest top under the underside, 5 what hangs high (any face over a metre: a lamp's
   dome is a shell, seen from below it's its inside), 6 the highest top under that */
const OCC_V = `uniform vec4 uB;uniform float uK;varying float vH,vNy;varying vec3 vC;varying vec2 vU;
void main(){vec4 p=vec4(position,1.0);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 w=modelMatrix*p;vNy=normalize(mat3(modelMatrix)*n+vec3(0.0,1e-6,0.0)).y;vH=w.y-uB.w;vC=vec3(1.0);
#ifdef USE_COLOR
vC=color.rgb;
#endif
#ifdef USE_INSTANCING_COLOR
vC*=instanceColor;
#endif
vU=uv;float d=clamp((vH+0.6)/4.2,0.0,1.0);gl_Position=vec4((w.x-uB.x)*uB.z*2.0,(w.z-uB.y)*uB.z*2.0,uK<0.5||abs(uK-4.0)<0.5||uK>5.5?1.0-2.0*d:2.0*d-1.0,1.0);}`;
const OCC_F = `uniform float uK,uM,uAT,uN;uniform vec3 uC;uniform sampler2D uMap,uB1,uT0;varying float vH,vNy;varying vec3 vC;varying vec2 vU;
void main(){vec4 tx=uM>0.5?texture2D(uMap,vU):vec4(1.0);if(uAT>0.0&&tx.a<uAT)discard;
  if(uK<0.5){if(vNy<0.3||vH>3.2)discard;gl_FragColor=vec4(min(vH,2.75),uC*vC*tx.rgb);}
  else if(uK<1.5||abs(uK-5.0)<0.5){float t0=texture2D(uT0,gl_FragCoord.xy/uN).r,lo=t0>0.0&&t0<0.15?t0+0.03:0.03;if(uK>4.5)lo=max(lo,1.0);else if(vNy>-0.3)discard;if(vH<lo||vH>2.62)discard;gl_FragColor=vec4(vH,0.0,0.0,1.0);}/* (over what's low on the floor: a skirting board under a cove's ledge) */
  else if(uK<2.5){if(vNy>-0.3||vH<-0.6||vH>=0.03)discard;gl_FragColor=vec4(1.0);}
  else if(uK<3.5){if(vNy<0.3||vH<0.005||vH>3.2)discard;gl_FragColor=vec4(vH,0.0,0.0,1.0);}
  else{float b1=texture2D(uB1,gl_FragCoord.xy/uN).r;if(vNy<0.3||vH<0.005||b1<0.03||vH>b1-0.03)discard;gl_FragColor=vec4(vH,0.0,0.0,1.0);}}`;/* (4: the highest top under what hangs over: the chaise under the arc lamp's dome, a stool under the counter) */
const OU = { uB: { value: B }, uK: { value: 0 }, uB1: { value: null }, uT0: { value: null }, uN: { value: N } }, occMats = new Map(), NOMAT = new THREE.MeshBasicMaterial({ visible: false });
const okMat = m => !!m && m.visible !== false && (m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial) && !(m.transparent && m.opacity < 0.9) && m.blending === THREE.NormalBlending && m.depthWrite !== false;
function occMat(m) { if (!okMat(m)) return NOMAT; let o = occMats.get(m); if (o) return o;
  o = new THREE.ShaderMaterial({ uniforms: { uB: OU.uB, uK: OU.uK, uB1: OU.uB1, uT0: OU.uT0, uN: OU.uN, uM: { value: m.map ? 1 : 0 }, uMap: { value: m.map || null }, uAT: { value: m.alphaTest || 0 }, uC: { value: (m.color || new THREE.Color(1, 1, 1)).clone() } },
    vertexShader: OCC_V, fragmentShader: OCC_F, vertexColors: !!m.vertexColors, side: THREE.DoubleSide }); occMats.set(m, o); return o; }
function occRender() { const g = APT.group, sw = [];
  g.traverseVisible(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    const skip = !o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || o.userData.noOcc || (o.geometry && o.geometry.morphAttributes && o.geometry.morphAttributes.position);
    sw.push([o, o.material, o.frustumCulled, o.visible]); o.frustumCulled = false; if (skip) { o.visible = false; return; }
    o.material = Array.isArray(o.material) ? o.material.map(occMat) : occMat(o.material); });
  const rts = [0, 1, 2, 3, 4, 5, 6].map(() => mkRT(N, N, { depthBuffer: true }));
  try { renderer.setClearColor(0x000000, 0); for (const k of [0, 3, 2, 1, 4, 5, 6]) { OU.uK.value = k; OU.uB1.value = k === 4 ? rts[1].texture : k === 6 ? rts[5].texture : null; OU.uT0.value = k === 1 || k === 5 ? rts[3].texture : null;/* (the underside needs the low tops first, the top under it the underside; never the target it draws into) */ rts[k].viewport.set(0, 0, N, N); renderer.setRenderTarget(rts[k]); renderer.clear(true, true, false); renderer.render(g, FQ.cam); } }
  finally { for (const [o, m, fc, v] of sw) { o.material = m; o.frustumCulled = fc; o.visible = v; } for (const m of occMats.values()) m.dispose(); occMats.clear(); }
  return rts; }
const COMB_F = `uniform sampler2D T,B1,B0,T0,LT,BH,LH;varying vec2 vUv;
void main(){float t=texture2D(T,vUv).r,b1=texture2D(B1,vUv).r,b0=texture2D(B0,vUv).r,t0=texture2D(T0,vUv).r;if(t0<=0.0)t0=9.0;
  float b=b0>0.5&&t0>=0.15&&t0<9.0?0.0:b1;/* (a thing that stands on the floor is solid down to it; a rug, a threshold, a skirting board under what hangs over is not) */
  float lt=texture2D(LT,vUv).r;lt=b>0.03&&lt<b?lt:0.0;
  float bh=texture2D(BH,vUv).r,lh=texture2D(LH,vUv).r;if(b>0.03&&b-lt<0.3&&bh>0.03&&lh>0.05&&lh<bh&&bh-lh>0.3){b=bh;lt=lh;}/* (the gap under a sofa is only its legs': what hangs high over it, the arc lamp's dome, leaves the room between) */
  if(b>0.03&&b>=t-0.01)t=b+0.02;/* (a shell as thin as the dome: still over what's under it) */
  gl_FragColor=vec4(t,b,lt,1.0);}`;/* (r: the top, g: the underside of what hangs over, b: the top under it) */

/* a lamp's shadow square: r on the top of what stands there, g on the floor, b on a wall at the lamp's height. Rays toward points across
   the lamp (four round a bulb, eight across a window); each a cone that narrows to the spot it leaves from: a shadow sharp at the foot of
   what casts it and softer the further it falls (the penumbra) */
const VIS_F = `uniform sampler2D occ;uniform vec4 uB,Lp,Lk,Ar,An;
#define STEP ${LO ? '0.09' : '0.05'}
#define MAXS ${LO ? '24.0' : '48.0'}
#define MAXI ${LO ? 24 : 48}
vec2 sl(vec2 xz){return texture2D(occ,(xz-uB.xy)*uB.z+0.5).rg;}
float ray(vec3 P,vec3 T,float rc0,float re){vec3 d=T-P;float D=length(d),dh=length(d.xz);float n=clamp(floor(dh/STEP)+2.0,3.0,MAXS),v=1.0;
  for(int i=1;i<=MAXI;i++){float fi=float(i);if(fi>n)break;float t=(fi-0.5)/n;if((1.0-t)*D<re)break;float s=t*dh;if(s<0.08)continue;vec3 q=P+d*t;vec2 o=sl(q.xz);if(o.x<0.05)continue;
    float rc=max(rc0*t,0.015),a=smoothstep(-rc,rc,q.y-o.x-0.025-0.05*min(s,0.6)),b=o.y>0.15?smoothstep(-rc,rc,o.y-q.y):0.0;v=min(v,max(a,b));if(v<0.004)break;}
  return v;}
void main(){vec2 px=gl_FragCoord.xy-Lk.zw-0.5;vec2 r=px/(An.w-1.0)*2.0-1.0,xz=Lp.xy+r*Lp.w;vec4 o4=texture2D(occ,(xz-uB.xy)*uB.z+0.5);vec2 o=o4.xy;
  if(o.x>2.0&&o.y<0.15){gl_FragColor=vec4(0.0);return;}
  float top=o.x<0.05?0.0:o.x,lt=o.y>0.03&&o4.z>0.05?o4.z:0.0;vec3 Pt=vec3(xz.x,top+0.01,xz.y),Pf=vec3(xz.x,lt+0.01,xz.y),Pw=vec3(xz.x,Lp.z,xz.y),C=vec3(Lp.x,Lp.z,Lp.y);
  bool ar=An.z>0.5;vec3 tg=vec3(Ar.x,0.0,Ar.y),nn=vec3(An.x,0.0,An.y);vec2 hd=C.xz-xz;float hl=length(hd),rl=Lk.x;vec3 pp=hl>0.01?vec3(-hd.y,0.0,hd.x)/hl:vec3(1.0,0.0,0.0);
  float vt=0.0,vf=0.0,vw=0.0,n=0.0,nw=0.0;
  for(int k=0;k<8;k++){if(!ar&&k>=4)break;vec3 T;float rc,re;
    if(ar){T=C+tg*((float(k/2)-1.5)*0.5*Ar.z)+vec3(0.0,(float(k-2*(k/2))-0.5)*Ar.w,0.0)+nn*0.04;rc=Ar.z*0.25;re=0.08;}
    else{T=k==0?C+pp*rl:k==1?C-pp*rl:k==2?C+vec3(0.0,rl*0.7,0.0):C-vec3(0.0,rl*0.7,0.0);rc=rl*0.5;re=Lk.y;}
    if(top<Lp.z-0.02)vt+=ray(Pt,T,rc,re);vf+=ray(Pf,T,rc,re);n+=1.0;}
  for(int k=0;k<4;k++){if(!ar&&k>0)break;vec3 T=ar?C+tg*((float(k)-1.5)*0.5*Ar.z)+nn*0.04:C;vw+=ray(Pw,T,ar?Ar.z*0.25:rl,ar?0.08:Lk.y);nw+=1.0;}
  gl_FragColor=vec4(vt/n,vf/n,vw/nw,1.0);}`;

/* the contact shadow at the floor: how much of the room a spot sees past what stands round it (its horizon each way, and what hangs over it) */
const AO_F = `uniform sampler2D occ;uniform vec4 uB;varying vec2 vUv;
#define DIRS ${LO ? 8 : 16}
#define STEPS ${LO ? 6 : 8}
vec2 sl(vec2 xz){return texture2D(occ,(xz-uB.xy)*uB.z+0.5).rg;}
void main(){vec2 xz=(vUv-0.5)/uB.z+uB.xy,s0=texture2D(occ,vUv).rg;if(s0.x>2.0&&s0.y<0.15){gl_FragColor=vec4(0.55);return;}
  float hr=s0.x<0.05?s0.x:0.0,ov=s0.y>0.25?s0.y-hr:0.0,oc=0.0;
  for(int k=0;k<DIRS;k++){float a=(float(k)+0.5)*6.2831853/float(DIRS);vec2 dir=vec2(cos(a),sin(a));float m=0.0,ex=0.95;bool gone=false;
    for(int j=1;j<=STEPS;j++){float s=0.9*pow(float(j)/float(STEPS),1.6);vec2 q=sl(xz+dir*s);
      if(ov>0.0&&!gone&&!(q.y>0.25&&q.y-hr>0.2)){gone=true;ex=s;}
      float tH=q.x-hr;if(tH<0.006)continue;float bH=q.y>0.25?max(q.y-hr,0.0):0.0;
      float st=tH*tH/(tH*tH+s*s),sb=bH*bH/(bH*bH+s*s);m=max(m,(st-sb)*(1.0-s/0.95)*(q.x>2.0&&q.y<0.15?0.55:1.0));}
    if(ov>0.0)m=max(m,ex*ex/(ex*ex+ov*ov));/* (under a table: what's over it shuts out the room above) */
    oc+=m;}
  float ao=clamp(1.0-oc/float(DIRS)*1.15,0.0,1.0);gl_FragColor=vec4(ao,ao,ao,1.0);}`;
const BLUR5_F = `uniform sampler2D T,occ;uniform vec2 D;uniform float F;varying vec2 vUv;
void main(){float s=0.0,w=0.0;for(int i=-2;i<=2;i++){float k=i==0?0.4:abs(i)==1?0.24:0.06;s+=texture2D(T,vUv+D*float(i)).r*k;w+=k;}s/=w;
  if(F>0.5){vec2 o=texture2D(occ,vUv).rg;gl_FragColor=vec4(s,o.y>0.03&&o.x>o.y?o.y:0.0,0.0,1.0);}else gl_FragColor=vec4(s,s,s,1.0);}`;/* (the last pass: the contact shadow, and how high what hangs over the floor is: the map's quarters 1 and 2) */

// the light map's other three quarters, every frame: drawn first (core.js lpRender), then the lamps over quarters 0 and 2
const PRE_F = `uniform sampler2D bnc,base,cov;uniform vec3 c1,c2;varying vec2 vUv;
void main(){vec2 q=fract(vUv*2.0);bool R=vUv.x>0.5,U=vUv.y>0.5;
  if(!R&&!U)gl_FragColor=vec4(0.0);
  else if(R&&!U)gl_FragColor=vec4(texture2D(bnc,q).rgb,texture2D(base,q).r);
  else if(!R&&U)gl_FragColor=vec4(0.0,0.0,0.0,texture2D(base,q).g);
  else{vec4 c=texture2D(cov,q);gl_FragColor=c.r>0.5?vec4(c.r>1.5?c2:c1,c.g):vec4(0.0,0.0,0.0,9.0);}}`;
// and after the lamps: what the floor, the tops of things and the coves' ceiling give back, for the next frame's bounce
const SRC_F = `uniform sampler2D lp,alb;uniform vec4 P;uniform vec2 px;varying vec2 vUv;
float pc(float d){return (1.0-smoothstep(1.0,2.2,d))/(1.0+d*d/0.25);}
void main(){vec3 e=vec3(0.0);for(int i=0;i<4;i++){vec2 o=vec2(i==1||i==3?1.0:-1.0,i>1?1.0:-1.0)*px,uv=clamp(vUv+o,vec2(0.001),vec2(0.999));vec4 a=texture2D(alb,uv);
    e+=texture2D(lp,uv*0.5).rgb*a.gba+(a.r>0.05?texture2D(lp,uv*0.5+vec2(0.0,0.5)).rgb*P.y:vec3(0.0));}
  e*=0.25;vec4 c=texture2D(lp,clamp(vUv,vec2(0.001),vec2(0.999))*0.5+vec2(0.5));if(c.a<1.9)e+=c.rgb*pc(c.a)*P.x;gl_FragColor=vec4(e,1.0);}`;
const BLUR_F = `uniform sampler2D T;uniform vec2 D;varying vec2 vUv;
void main(){vec3 s=vec3(0.0),u=vec3(0.0);float w=0.0;for(int i=-6;i<=6;i++){float f=float(i),k=exp(-f*f/18.0);s+=texture2D(T,vUv+D*f).rgb*k;u+=texture2D(T,vUv+D*f*2.5).rgb*k;w+=k;}gl_FragColor=vec4(mix(s,u,0.3)/w,1.0);}`;/* (the light near where it fell, and a little of it carried across the room: the far end of the sofa gets some) */
const SUN_V = 'uniform vec4 uB;varying vec3 vC;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.0);vC=color;vU=uv;gl_Position=vec4((w.x-uB.x)*uB.z*2.0,(w.z-uB.y)*uB.z*2.0,0.0,1.0);}';
const SUN_F = 'uniform sampler2D map;uniform float k;varying vec3 vC;varying vec2 vU;void main(){gl_FragColor=vec4(vC*texture2D(map,vU).rgb*k,1.0);}';

const M = {};
function mats() { if (M.vis) return;
  M.comb = sm({ T: { value: null }, B1: { value: null }, B0: { value: null }, T0: { value: null }, LT: { value: null }, BH: { value: null }, LH: { value: null } }, COMB_F);
  M.vis = sm({ occ: { value: null }, uB: { value: B }, Lp: { value: new THREE.Vector4() }, Lk: { value: new THREE.Vector4() }, Ar: { value: new THREE.Vector4() }, An: { value: new THREE.Vector4() } }, VIS_F);
  M.ao = sm({ occ: { value: null }, uB: { value: B } }, AO_F);
  M.b5 = sm({ T: { value: null }, occ: { value: null }, D: { value: new THREE.Vector2() }, F: { value: 0 } }, BLUR5_F);
  M.pre = sm({ bnc: { value: null }, base: { value: null }, cov: { value: null }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() } }, PRE_F);
  M.src = sm({ lp: { value: null }, alb: { value: null }, P: { value: new THREE.Vector4(0.45, 0.3, 0, 0) }, px: { value: new THREE.Vector2(0.25 / BN, 0.25 / BN) } }, SRC_F);
  M.blur = sm({ T: { value: null }, D: { value: new THREE.Vector2() } }, BLUR_F);
  M.sun = new THREE.ShaderMaterial({ uniforms: { uB: { value: B }, map: { value: null }, k: { value: 1.4 } }, vertexShader: SUN_V, fragmentShader: SUN_F, vertexColors: true, side: THREE.DoubleSide,
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }); }

// ---------------------------------------------------------------- the coves: the ledge (one mesh) and where their light reaches (one texture)
function buildLedge() { const g = APT.group, FY = APT.fy, BX = new THREE.BoxGeometry(1, 1, 1), parts = [], L = LEDGE;
  const box = (u0, v0, u1, v1, y0, y1) => { const q = BX.clone(); q.scale(u1 - u0, y1 - y0, v1 - v0); q.translate((u0 + u1) / 2, FY + (y0 + y1) / 2, (v0 + v1) / 2); parts.push(q.toNonIndexed()); q.dispose(); };
  for (const c of COVES) for (const [u0, v0, u1, v1, nu, nv] of c.seg) { const a = (x, y) => [Math.min(x, y), Math.max(x, y)];
    if (nu) { const [uL, uH] = a(u0, u0 + nu * L.d), [fL, fH] = a(u0 + nu * (L.d - 0.02), u0 + nu * L.d); box(uL, v0, uH, v1, L.y0, L.y1); box(fL, v0, fH, v1, L.y0, L.lip); }
    else { const [vL, vH] = a(v0, v0 + nv * L.d), [fL, fH] = a(v0 + nv * (L.d - 0.02), v0 + nv * L.d); box(u0, vL, u1, vH, L.y0, L.y1); box(u0, fL, u1, fH, L.y0, L.lip); } }
  let n = 0; for (const p of parts) n += p.attributes.position.count; const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3); let o = 0;
  for (const p of parts) { P.set(p.attributes.position.array, o * 3); Nn.set(p.attributes.normal.array, o * 3); o += p.attributes.position.count; p.dispose(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xf0ece4, emissive: 0x0c0a08 })); m.name = 'cove ledge'; g.add(m); FG.ledge = m; BX.dispose(); }
const segD = (u, v, u0, v0, u1, v1) => { const du = u1 - u0, dv = v1 - v0, l = du * du + dv * dv, t = l > 0 ? Math.max(0, Math.min(1, ((u - u0) * du + (v - v0) * dv) / l)) : 0; return Math.hypot(u - u0 - du * t, v - v0 - dv * t); };
function buildCove() { const H = THREE.DataUtils.toHalfFloat, d = new Uint16Array(N * N * 4), h9 = H(9), h1 = H(1), w = LPX.w, g = APT.group, v3 = new THREE.Vector3();
  for (let i = 0; i < N * N; i++) { d[i * 4 + 1] = h9; d[i * 4 + 3] = h1; }
  let i0 = N, i1 = 0, j0 = N, j1 = 0;/* (only the texels round the rooms) */
  for (const c of COVES) for (const u of [c.rect[0], c.rect[1]]) for (const v of [c.rect[2], c.rect[3]]) { g.localToWorld(v3.set(u, APT.fy, v)); const i = Math.floor(((v3.x - LPX.cx) / w + 0.5) * N), j = Math.floor(((v3.z - LPX.cz) / w + 0.5) * N);
    i0 = Math.min(i0, i - 2); i1 = Math.max(i1, i + 2); j0 = Math.min(j0, j - 2); j1 = Math.max(j1, j + 2); }
  for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
    const x = LPX.cx + ((i + 0.5) / N - 0.5) * w, z = LPX.cz + ((j + 0.5) / N - 0.5) * w, [u, v] = APT.toLocal(x, z); let id = 0, best = 9;
    for (const c of COVES) { const r = c.rect; if (u < r[0] - 0.05 || u > r[1] + 0.05 || v < r[2] - 0.05 || v > r[3] + 0.05) continue;
      for (const [u0, v0, u1, v1, nu, nv] of c.seg) { if ((u - u0) * nu + (v - v0) * nv < -0.07) continue;/* (a texel half in the wall still the cove's: the ceiling meets the wall lit, not in a stair of dark ones) */ const dd = segD(u, v, u0, v0, u1, v1); if (dd < best) { best = dd; id = c.n; } } }
    if (id) { const o = (j * N + i) * 4; d[o] = H(id); d[o + 1] = H(best); } }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, HF); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }

// ---------------------------------------------------------------- the build, a step a frame when she first comes home
const inBox = L => Math.abs(L.x - LPX.cx) < LPX.w / 2 && Math.abs(L.z - LPX.cz) < LPX.w / 2;
function tile(L) { if (FG.slot >= PER * PER) return false; const s = FG.slot++, ox = (s % PER) * TS, oy = Math.floor(s / PER) * TS, ar = L.area, u = M.vis.uniforms;
  const x = ar ? ar.x : L.x, z = ar ? ar.z : L.z, gh = ar ? ar.gh : L.gh ?? Math.max(0.3, L.y - B.w), reach = ar ? ar.r : LPX.lR(L);
  u.occ.value = R.occ.texture; u.Lp.value.set(x, z, gh, reach); u.Lk.value.set(ar ? 0 : 0.15, 0.35, ox, oy);
  if (ar) { u.Ar.value.set(Math.cos(ar.a), -Math.sin(ar.a), ar.hw, ar.hh); u.An.value.set(Math.sin(ar.a), Math.cos(ar.a), 1, TS); } else { u.Ar.value.set(0, 0, 0, 0); u.An.value.set(0, 0, 0, TS); }
  blit(M.vis, R.atl, [ox, oy, TS, TS]); R.atl.viewport.set(0, 0, AT, AT);
  L._fgT = [(ox + 0.5) / AT, (oy + 0.5) / AT, (TS - 1) / AT, reach]; return true; }
function step(LT) { const t0 = performance.now();
  if (FG.st === 0) { if (!APT.group || !FURN.built || !LT || !LT.built || !(APTU.aptOn.value > 0) || !LPX.lR) return;
    const n = LIGHTS.reduce((s, L) => s + (L.apt ? 1 : 0), 0); if (n !== FG.nApt) { FG.nApt = n; FG.wait = 0; return; } if (++FG.wait < 20) return;/* (the flat's lamps all in: a few quiet frames) */
    LPX.cx = APTU.aptC.value.x; LPX.cz = APTU.aptC.value.z; LPX.w = APTL.lpw; B.set(LPX.cx, LPX.cz, 1 / LPX.w, APT.fy); mats(); if (!FG.ledge) buildLedge(); FG.st = 1; }
  else if (FG.st === 1) keep(() => { APT.group.updateMatrixWorld(true); const [T, B1, B0, T0, LT, BH, LH] = occRender(); R.occT = T; R.occ = mkRT(N, N);
    Object.assign(M.comb.uniforms, { T: { value: T.texture }, B1: { value: B1.texture }, B0: { value: B0.texture }, T0: { value: T0.texture }, LT: { value: LT.texture }, BH: { value: BH.texture }, LH: { value: LH.texture } }); blit(M.comb, R.occ);
    for (const r of [B1, B0, T0, LT, BH, LH]) r.dispose(); FG.st = 2; });
  else if (FG.st === 2) keep(() => { R.ao = mkRT(N, N); R.ao2 = mkRT(N, N); R.base = mkRT(N, N); M.ao.uniforms.occ.value = R.occ.texture; blit(M.ao, R.ao);
    const u = M.b5.uniforms; u.occ.value = R.occ.texture; u.T.value = R.ao.texture; u.D.value.set(1 / N, 0); u.F.value = 0; blit(M.b5, R.ao2);
    u.T.value = R.ao2.texture; u.D.value.set(0, 1 / N); u.F.value = 1; blit(M.b5, R.base); R.ao.dispose(); R.ao2.dispose();
    R.cov = buildCove(); R.atl = mkRT(AT, AT, { type: THREE.UnsignedByteType }); renderer.setRenderTarget(R.atl); renderer.setClearColor(0xffffff, 1); renderer.clear(true, false, false);
    R.src = mkRT(BN, BN); R.tmp = mkRT(BN, BN); R.bnc = mkRT(BN, BN); for (const r of [R.src, R.tmp, R.bnc]) { renderer.setRenderTarget(r); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false); }
    FG.todo = LIGHTS.filter(L => L.apt && inBox(L)); FG.st = 3; });
  else if (FG.st === 3) keep(() => { for (let k = 0; k < (LO ? 1 : 2) && FG.todo.length; k++) tile(FG.todo.shift()); if (!FG.todo.length) { FG.st = 4; ready(); } });
  FG.ms['step' + FG.st] = (FG.ms['step' + FG.st] || 0) + performance.now() - t0; }
function ready() { LPX.occ = R.occ.texture; LPX.atl = R.atl.texture; LPX.pre = pre; LPX.post = post; FG.built = true;
  const u = M.pre.uniforms; u.bnc.value = R.bnc.texture; u.base.value = R.base.texture; u.cov.value = R.cov;
  M.src.uniforms.alb.value = R.occT.texture; console.info('[flatgi] built:', FG.slot, 'lamp shadows,', Object.entries(FG.ms).map(([k, v]) => k + ' ' + Math.round(v) + ' ms').join(', ')); }
function pre(r, rt) { FQ.m.material = M.pre; r.render(FQ.sc, FQ.cam); }
const SUN = { sc: new THREE.Scene(), m: null };SUN.sc.matrixAutoUpdate = false;
function post(r, rt) { const s = M.src.uniforms; s.lp.value = rt.texture; blit(M.src, R.src);
  const D = FG.day; if (D && D.m && D.m.visible) { if (!SUN.m) { SUN.m = new THREE.Mesh(D.m.geometry, M.sun); SUN.m.matrixAutoUpdate = false; SUN.m.matrixWorldAutoUpdate = false; SUN.m.frustumCulled = false; SUN.sc.add(SUN.m); M.sun.uniforms.map.value = D.m.material.map; }
    SUN.m.matrixWorld.copy(D.m.matrixWorld); r.render(SUN.sc, FQ.cam); }/* (the sun's patches on the floor: the brightest thing to bounce) */
  const b = M.blur.uniforms; b.T.value = R.src.texture; b.D.value.set(1 / BN, 0); blit(M.blur, R.tmp); b.T.value = R.tmp.texture; b.D.value.set(0, 1 / BN); blit(M.blur, R.bnc); }

// ---------------------------------------------------------------- every frame (flatlights.js updateLights): the build, new lamps, the coves' colour
export function fgFrame(dt, indoor, LT, DAY) { FG.day = DAY;
  if (FG.ledge) FG.ledge.visible = FG.on;
  if (!FG.built) { if (indoor && FG.on) step(LT); LPX.ready = false; return; }
  LPX.ready = FG.on && !S.noFlatGI;
  if (LIGHTS.length !== FG.nL) { FG.nL = LIGHTS.length; for (const L of LIGHTS) if (L.apt && !L._fgT && inBox(L) && !FG.todo.includes(L)) FG.todo.push(L); }/* (a lamp added since: its shadow) */
  if (FG.todo.length && indoor) keep(() => tile(FG.todo.shift()));
  for (const c of COVES) { const F = LT && LT.byId[c.id]; if (F) c.col.copy(c.c0).lerp(F.tc, F.tA).multiplyScalar(F.cur * FG.coveK * (FG.cove ? 1 : 0)); else c.col.set(0, 0, 0); }
  M.pre.uniforms.c1.value.copy(COVES[0].col); M.pre.uniforms.c2.value.copy(COVES[1].col);
  for (const D of (DAY && DAY.lights) || []) if (D.L.area) D.L.area.k = FG.areaK;
  LPX.g.set(APT.fy, 1, FG.bounce, FG.ao); LPX.c.set(1, LEDGE.y0, LEDGE.strip, LEDGE.ceil); }
export function fgArea(L, g, c, n, hw, hh) {/* a window as a rectangle of sky: its centre and the way into the room in the flat's frame (u, y, v), its half width and height */
  const p = g.localToWorld(new THREE.Vector3(c[0], APT.fy + c[1], c[2])), q = g.localToWorld(new THREE.Vector3(c[0] + n[0], APT.fy + c[1], c[2] + n[1]));
  L.area = { x: p.x, y: p.y, z: p.z, gh: c[1], hw, hh, a: Math.atan2(q.x - p.x, q.z - p.z), r: 6.5, k: FG.areaK }; }
if (typeof window !== 'undefined') window.__mikoGI = { FG, R, LPX, COVES, LEDGE, rebuild() { FG.built = false; FG.st = 0; FG.slot = 0; FG.wait = 0; FG.ms = {}; for (const L of LIGHTS) delete L._fgT; LPX.ready = false; } };
