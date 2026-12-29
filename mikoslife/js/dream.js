// ============================================================================
//  Sleep and the dream (2026-12-13, the owner). Lying on the bed, the sofa or curled in her pink bed by the piano, holding G (a bar fills,
//  1.3 s, the balcony's prompt for a model) and Miko drifts off: the room goes dim and heavy, the lids droop (held again) and the picture goes
//  strange, violet at the edges (held again) and the lids close. G follows the Controls page (controls.js 'sleep'); on touch a held button. Black: only the white edges of what is round her, drawn like the line round
//  a thing in reach (boiling, flowing), fine within a metre of her, coarser out to 2.5 m, nothing past it. 4.5 s of that, then the dream
//  comes up out of the dark from where she lies: Old Port, pastel and cloudy, the distance a bright haze, a minute of it. Space jumps high,
//  again in the air a burst of magic dust; in the last five seconds she floats up into the clouds by herself (the owner: no flying on keys). Six seconds' run without a stop and she rises onto two
//  legs and runs like a person, arms swinging, till she wakes. No radio, no glasses, no map, no HUD: a moon crossing a thin arc at the top
//  is the minute (dawn at its end). 300 m from home the dream thins to white and she wakes. Waking: back where she lay, a stretch, a yawn.
//  One screen pass (S.postDraw, after pickline's), from the scene's depth: the black, the lines, the pink void. Nothing saved.
// ============================================================================
import { S, THREE, camera, renderer, sceneDepth, setStyle, APTU, damp, scene, FIG, compMat } from './core.js';
import { APT, heightAt } from './world.js';
import { dog, D, fx, softFx, setGlasses } from './actors.js';
import { AU, sfx, recPlay } from './audio.js';
import { dreamSound, prepDreamSound } from './dreamsound.js';/* (2026-12-13, the owner: what was playing goes on, dreamy) */
import { HUMAN_VISION, wear } from './glasses.js';
import { setRadioDuck } from './radio.js';
import { napEnd } from './home.js';
import { Q } from './quality.js';
import { sendKey } from './touch.js';
import { achieve } from './progress.js';

const HOLD = 1.3, OUTLINE = 4.5, REVEAL = 2.4, DREAM = 60, LEASH = 300, FLY = 5, BIPED_RUN = 6;
const Z = { st: 'idle', t: 0, fill: 0, holding: false, press: 0, stage: 0, lid: 0, dim: 0, odd: 0, black: 0, line: 0, dream: 0, reveal: 0, white: 0,
  home: null, back: null, pal: 0, fly: 0, glide: false, air: 0, runT: 0, biped: 0, flyWas: false, pad: null, dustT: 0, leash: 0, wakeWhy: '' };
const P = [];/* magic dust: { x y z vx vy vz life t s c } */
/* her eyes shut by a film (2026-12-29, homecoming.js): the same lids, black and white lines, without the sleep and its keys */
export const DOZE = { on: false, lid: 0, dim: 0, black: 0, line: 0, blur: 0 };
/* (2026-12-13, the owner: empty and void-like) the town's people and its cars out of the dream: every camera layer off, put back on waking */
const HID = new Map();
function crowd(hide) { if (!hide) { for (const [o, m] of HID) o.layers.mask = m; HID.clear(); return; }
  const me = D && D.root, roots = []; try { for (const r of FIG.roots()) if (r && r !== me) roots.push(r); } catch (e) {}
  for (const o of scene.children) { if (o.isInstancedMesh && o.userData.car) roots.push(o); o.traverse && o.children.length < 8 && o.children.forEach(k => { if (k.name === 'flat-people') roots.push(k); }); }
  for (const r of roots) r.traverse(o => { if (o === me || HID.has(o)) return; HID.set(o, o.layers.mask); o.layers.mask = 0; }); }
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), dust = P;

// ---------------------------------------------------------------- the screen pass: drowsy lids and vignette, the black and its lines, the pink void
const U = { tD: { value: null }, iVP: { value: new THREE.Matrix4() }, cam: { value: new THREE.Vector3() }, me: { value: new THREE.Vector3() }, px: { value: new THREE.Vector2(1, 1) },
  uT: { value: 0 }, uB: { value: 0 }, uL: { value: 0 }, uD: { value: 0 }, uR: { value: 0 }, uW: { value: 0 }, uLid: { value: 0 }, uDim: { value: 0 }, uOdd: { value: 0 }, asp: { value: 1 }, cn: { value: 0.05 }, cf: { value: 4000 } };
const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader: `uniform sampler2D tD;uniform mat4 iVP;uniform vec3 cam,me;uniform vec2 px;uniform float uT,uB,uL,uD,uR,uW,uLid,uDim,uOdd,asp,cn,cf;varying vec2 vU;
float iz(vec2 u){float d=texture2D(tD,u).r;return (cf-d*(cf-cn))/(cn*cf);}/* (one over the view depth: flat on any plane, so a floor seen low gives no lines, only its creases do) */
float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 q){return 0.55*n2(q)+0.3*n2(q*2.1+7.3)+0.15*n2(q*4.3+2.1);}
vec3 wp(vec2 u,float d){vec4 w=iVP*vec4(u*2.0-1.0,d*2.0-1.0,1.0);return w.xyz/w.w;}
float zv(vec2 u){float d=texture2D(tD,u).r;return d>0.99999?1e4:distance(wp(u,d),cam);}
void main(){
  vec2 s=vU*vec2(asp,1.0);float d=texture2D(tD,vU).r,sky=step(0.99999,d);vec3 w=wp(vU,d);
  float dm=sky>0.5?1e4:distance(w,me),dc=sky>0.5?1e4:distance(w,cam);
  vec4 o=vec4(0.0);
  /* the pink void: a soft wash on what's near, the distance gone into pink cloud and, above, a violet nothing */
  if(uD>0.001){vec3 vd=normalize(wp(vU,1.0)-cam);float up=clamp(vd.y*1.6+0.15,0.0,1.0);
    float f=sky>0.5?1.0:1.0-exp(-dc*0.024);f=f*f*(3.0-2.0*f);
    vec2 cq=sky>0.5?vd.xz/max(0.12,vd.y+0.25)*3.0:w.xz*0.035+vec2(w.y*0.02);float cl=fbm(cq+vec2(uT*0.05,uT*0.03));
    vec3 pink=vec3(1.0,0.56,0.8),lil=vec3(0.78,0.55,1.0),voidc=vec3(0.13,0.05,0.2);
    vec3 fc=mix(mix(pink,lil,smoothstep(0.3,0.8,n2(cq*0.5+uT*0.02))),voidc,smoothstep(0.05,0.8,up)*0.85);
    fc+=vec3(1.0,0.85,0.95)*smoothstep(0.55,0.85,cl)*0.35*(1.0-up*0.6);
    float a=uD*mix(0.24+0.12*cl,0.97,f);/* (pink over all of it, near too: the dream's own air) */
    /* a few things near her take a saturated tint (dream colour, not everywhere): slow world-space blobs */
    float bl=smoothstep(0.62,0.78,n2(w.xz*0.09+w.y*0.05+uT*0.04))*(1.0-f)*(1.0-sky);vec3 hue=0.5+0.5*cos(6.283*(n2(w.xz*0.03)+vec3(0.0,0.33,0.67))+uT*0.3);
    o=vec4(fc*a,a);o.rgb=mix(o.rgb,hue*0.5*uD,bl*0.35);o.a=max(o.a,bl*0.35*uD);
    float rim=smoothstep(0.35,0.95,length((vU-0.5)*vec2(asp,1.0)));o.rgb=o.rgb*(1.0-rim*0.5*uD)+voidc*rim*0.5*uD;o.a=1.0-(1.0-o.a)*(1.0-rim*0.5*uD);}
  /* drowsy: the picture dims from the edges in, and goes strange (a slow violet swirl) */
  if(uDim>0.001){float r=length((vU-0.5)*vec2(asp*0.8,1.0));float k=clamp(uDim*(0.35+smoothstep(0.15,0.75,r)*0.9),0.0,1.0);
    vec3 sw=vec3(0.22,0.08,0.3)*uOdd*fbm(s*2.5+vec2(sin(uT*0.4),uT*0.15))*1.4;o.rgb=o.rgb*(1.0-k)+sw*(1.0-k);o.a=1.0-(1.0-o.a)*(1.0-k);}
  /* the black, and its lines: depth's edges, fine near her, coarse further, none past 2.5 m; held open from her outward as the dream comes */
  float B=uB;
  if(uR>0.001)B*=smoothstep(uR-3.0,uR,dm);
  float E=0.0;
  if(uL>0.001&&dm<2.6){float tq=floor(uT*8.0)*0.37;vec2 wb=(vec2(n2(s*6.0+tq*3.1),n2(s*6.0+vec2(5.2,1.3)+tq*2.7))-0.5)*px*5.0;vec2 u=vU+wb;
    float z=zv(u),r=2.4;/* (2026-12-13, the owner: lines more visible: thicker) */float zl=zv(u-vec2(px.x*r,0.0)),zr=zv(u+vec2(px.x*r,0.0)),zd=zv(u-vec2(0.0,px.y*r)),zu=zv(u+vec2(0.0,px.y*r));
    float ic=iz(u),lap=max(abs(iz(u-vec2(px.x*r,0.0))+iz(u+vec2(px.x*r,0.0))-2.0*ic),abs(iz(u-vec2(0.0,px.y*r))+iz(u+vec2(0.0,px.y*r))-2.0*ic))/max(ic,1e-4),jmp=max(max(abs(zl-z),abs(zr-z)),max(abs(zu-z),abs(zd-z)))/max(z,0.05);
    float near=1.0-smoothstep(1.0,1.5,dm);float e=mix(smoothstep(0.06,0.16,jmp),max(smoothstep(0.006,0.02,lap),smoothstep(0.03,0.08,jmp)),near);
    float flow=0.72+0.28*sin(dot(w,vec3(5.0,7.0,4.0))-uT*5.0);float pr=0.82+0.18*n2(s*70.0+tq*9.0);
    E=e*(1.0-smoothstep(1.0,2.5,dm))*flow*pr*uL;}
  if(uR>0.001){float fr=exp(-abs(dm-uR)*1.4)*(1.0-sky)*(1.0-smoothstep(0.75,1.0,uR/40.0));vec3 pc=vec3(1.0,0.6,0.85)*fr*0.9*uB;o.rgb+=pc*(1.0-o.a);}
  o.rgb*=1.0-B;o.a=1.0-(1.0-o.a)*(1.0-B);
  o.rgb=o.rgb*(1.0-E)+vec3(E);o.a=1.0-(1.0-o.a)*(1.0-E);
  /* the lids: top and bottom, a little curved, soft at the lash */
  if(uLid>0.001){float x=(vU.x-0.5)*asp,cv=0.08*x*x,e1=smoothstep(1.0-uLid-0.12,1.0-uLid+0.02,vU.y+cv*(1.0-uLid)),e2=smoothstep(1.0-uLid-0.12,1.0-uLid+0.02,1.0-vU.y+cv*(1.0-uLid));float k=max(e1,e2);
    o.rgb*=1.0-k;o.a=1.0-(1.0-o.a)*(1.0-k);}
  /* waking: the dream thins to white */
  if(uW>0.001){vec3 wc=vec3(1.0,0.96,0.92);o.rgb=o.rgb*(1.0-uW)+wc*uW;o.a=1.0-(1.0-o.a)*(1.0-uW);}
  gl_FragColor=o;}` });
const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qScene = new THREE.Scene();
{ const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; qScene.add(q); }
const _sz = new THREE.Vector2();
// ---------------------------------------------------------------- the dream's own picture (2026-12-13, the owner: far more dream): the frame copied and remade:
// (and then, the owner again: less creepy) pastel pink, peach and lavender, the lamps and windows glowing warm, a soft bloom; the distance a
// bright haze past ~35-60 m (no sky line, no far streets), cotton-candy clouds low along the streets, a big pale moon. Nothing dark
const DU = { tC: { value: null }, tD: U.tD, iVP: U.iVP, cam: U.cam, me: U.me, px: U.px, uT: U.uT, asp: U.asp, cpx: { value: new THREE.Vector2(1, 1) }, lowQ: { value: 0 }, uK: { value: 1 } };
const dMat = new THREE.ShaderMaterial({ uniforms: DU, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader: `uniform sampler2D tC,tD;uniform mat4 iVP;uniform vec3 cam,me;uniform vec2 px,cpx;uniform float uT,asp,lowQ,uK;varying vec2 vU;
float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 q){return 0.55*n2(q)+0.3*n2(q*2.1+7.3)+0.15*n2(q*4.3+2.1);}
vec3 wp(vec2 u,float d){vec4 w=iVP*vec4(u*2.0-1.0,d*2.0-1.0,1.0);return w.xyz/w.w;}
void main(){float t=uT;vec2 u=vU;
  vec3 c=sqrt(clamp(texture2D(tC,u).rgb,0.0,4.0));float d=texture2D(tD,u).r,sky=step(0.99999,d);vec3 w=wp(u,d),vd=normalize(wp(u,1.0)-cam);float dc=sky>0.5?1e4:distance(w,cam);
  float L=dot(c,vec3(0.299,0.587,0.114)),mx=max(c.r,max(c.g,c.b)),ch=mx-min(c.r,min(c.g,c.b));
  /* pastel: everything by its own light, between a warm rose and peach-cream, lavender in the shade */
  float av=0.0;for(int i=0;i<9;i++){vec2 o=vec2(mod(float(i),3.0),floor(float(i)/3.0))*0.3+0.2;vec3 sa=sqrt(clamp(texture2D(tC,o).rgb,0.0,4.0));av+=dot(sa,vec3(0.299,0.587,0.114));}av=av/9.0;
  float ex=min(0.36/max(av,0.05),2.5);/* (the picture's own exposure evened out, so a night dream is as light as a day one) */
  vec3 g=clamp(mix(vec3(L),c,0.55)*ex,0.0,1.6);g=g/(g+0.6)*1.25;g=max(g,vec3(0.26,0.2,0.3));vec3 col=1.0-(1.0-g)*(1.0-vec3(0.22,0.12,0.18));col*=vec3(1.0,0.93,0.97);/* (her own picture kept, softened: half its colour, lifted, a rose screen over it) */
  /* the happy accents: the lamps, windows and signs glowing warm (honey, peach, candy pink), a cool thing a soft mint */
  float acc=clamp(smoothstep(0.55,1.0,mx)*smoothstep(0.1,0.32,ch)+smoothstep(0.95,1.5,mx)*smoothstep(0.06,0.2,ch)*0.8,0.0,1.0);/* (a pale thing in the sun, Miko too, stays itself: only coloured lights glow) */
  float hu=atan(1.732*(c.g-c.b),2.0*c.r-c.g-c.b)/6.2832+0.5;vec3 ac=hu<0.08||hu>0.85?vec3(1.0,0.45,0.7):hu<0.3?vec3(1.0,0.72,0.42):hu<0.45?vec3(1.0,0.86,0.5):hu<0.7?vec3(0.55,0.95,0.85):vec3(0.8,0.62,1.0);
  col=mix(col,ac*(0.85+0.45*mx),acc);
  /* a soft warm bloom */
  vec3 bl=vec3(0.0);for(int i=0;i<8;i++){float a=float(i)*0.785+0.3;vec2 o=vec2(cos(a),sin(a));vec3 s1=sqrt(clamp(texture2D(tC,u+o*cpx*7.0).rgb,0.0,4.0)),s2=sqrt(clamp(texture2D(tC,u+o*cpx*18.0).rgb,0.0,4.0));bl+=max(s1-0.6,0.0)+0.6*max(s2-0.6,0.0);}
  col+=bl*0.1*vec3(1.0,0.78,0.7);
  /* the distance: a bright pastel haze, never dark; peach at the horizon, pink, lavender up high; cotton-candy clouds in it */
  float up=vd.y;vec3 vc=mix(vec3(1.0,0.84,0.8),vec3(0.98,0.72,0.84),smoothstep(0.0,0.25,up));vc=mix(vc,vec3(0.82,0.74,0.98),smoothstep(0.25,0.8,up));vc=mix(vc,vec3(0.98,0.8,0.86),smoothstep(0.0,-0.4,up));
  vec2 cq=vd.xz/max(0.1,abs(up)+0.18);float cl=fbm(cq*1.2+vec2(t*0.025,t*0.012));vc=mix(vc,vec3(1.0,0.93,0.96),smoothstep(0.45,0.8,cl)*0.6);
  {vec3 md=normalize(vec3(0.55,0.42,-0.72));float m=dot(vd,md);vc=mix(vc,vec3(1.0,0.98,0.94),smoothstep(0.9935,0.9952,m)*0.8);vc+=vec3(1.0,0.85,0.8)*pow(max(m,0.0),60.0)*0.25;}/* (a big pale moon, kind) */
  float fv=sky>0.5?1.0:smoothstep(32.0,60.0,dc);
  col=mix(col,vec3(1.0,0.85,0.86),(1.0-fv)*smoothstep(8.0,40.0,dc)*0.45);col=mix(col,vc,fv);
  /* low cotton-candy cloud banks along the streets */
  {float lim=min(dc,60.0),ac2=0.0;int N=lowQ>0.5?5:9;for(int i=0;i<9;i++){if(i>=N)break;float s=(float(i)+0.5+0.5*h2(vU*900.0+t))/float(N)*lim;vec3 q=cam+vd*s;float hgt=q.y-me.y;
      float dn=fbm(q.xz*0.06+vec2(t*0.04,t*0.02))+0.25*n2(q.xz*0.3-t*0.08);ac2+=smoothstep(0.55,0.85,dn)*smoothstep(3.0,0.0,hgt)*smoothstep(-1.5,0.0,hgt)*smoothstep(4.0,14.0,s);}/* (never right round her: the clouds roll a few metres off) */
    ac2=clamp(ac2/float(N)*1.8,0.0,1.0)*smoothstep(1.0,6.0,lim);col=mix(col,mix(vec3(1.0,0.86,0.92),vec3(0.92,0.84,1.0),n2(vU*3.0+t*0.05)),ac2*0.55);}
  float r=length((vU-0.5)*vec2(asp,1.0));col=mix(col,vec3(1.0,0.84,0.9),smoothstep(0.5,1.1,r)*0.5);/* (the edges soft and light, never dark) */
  gl_FragColor=vec4(col,uK);}` });
const dScene = new THREE.Scene(); Z.dMat = dMat;
{ const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dMat); q.frustumCulled = false; dScene.add(q); }
let fbT = null; const _zero = new THREE.Vector2(0, 0);
function dreamPic() { const k = Z.st === 'reveal' ? 1 : U.uD.value; if (!(k > 0.001)) return false;/* (the reveal opens straight onto the dream's colours) */
  const src = compMat.uniforms.tS.value; if (!src || !src.image) return false;/* (the scene's own picture before the glasses look: the canvas has no alpha, so it cannot be copied into a texture) */
  DU.tC.value = src; DU.cpx.value.set(1 / (src.image.width || _sz.x), 1 / (src.image.height || _sz.y)); renderer.setRenderTarget(null); DU.lowQ.value = Q.touch ? 1 : 0;
  DU.uK.value = Math.min(1, k); renderer.render(dScene, qCam); return true; }
function dreamFree() { if (fbT) { fbT.dispose(); fbT = null; } }
function pass() {
  if ((Z.st === 'reveal' ? 1 : 0) + U.uB.value + U.uL.value + U.uD.value + U.uW.value + U.uLid.value + U.uDim.value < 0.002) return;
  const dT = sceneDepth(); if (!dT) return; renderer.getDrawingBufferSize(_sz);
  U.tD.value = dT; camera.updateMatrixWorld(); U.iVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); U.cam.value.copy(camera.position);
  U.me.value.set(dog.pos.x, dog.pos.y + 0.25, dog.pos.z); const im = dT.image; U.px.value.set(1 / ((im && im.width) || _sz.x), 1 / ((im && im.height) || _sz.y)); U.asp.value = _sz.x / Math.max(1, _sz.y);
  U.uT.value = performance.now() / 1000; U.cn.value = camera.near; U.cf.value = camera.far;
  const prev = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.setRenderTarget(null); renderer.autoClear = false;
  const own = dreamPic(), uD = U.uD.value; if (own) U.uD.value = 0;/* (the dream's own picture under it: the overlay keeps only the black, the lines, the reveal and the white) */
  renderer.render(qScene, qCam); U.uD.value = uD; renderer.autoClear = ac; renderer.setRenderTarget(prev);
}
let chained = false;
function chain() { if (chained) return; chained = true; const prev = S.postDraw; S.postDraw = () => { if (prev) prev(); pass(); }; }/* (after pickline's line: the dream over it all) */

// ---------------------------------------------------------------- the HUD: the G prompt with its bar, the moon's arc, the veil class
const css = document.createElement('style'); css.textContent = `
#sleepprompt{position:fixed;left:50%;bottom:var(--slot-lift,var(--slot-b,92px));transform:translateX(-50%);font:500 13px/1 var(--mk-sans);color:var(--mk-cream);background:var(--mk-ink);backdrop-filter:var(--mk-blur);-webkit-backdrop-filter:var(--mk-blur);border:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);padding:8px 12px 9px;letter-spacing:.02em;white-space:nowrap;z-index:6;pointer-events:none;opacity:0;transition:opacity .35s,bottom .2s;overflow:hidden}
#sleepprompt.on{opacity:.95}#sleepprompt b{color:var(--mk-gold);font-weight:600}
#sleepprompt i{position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--mk-gold);transform-origin:0 50%;transform:scaleX(0);opacity:.85}

body.dreaming>*:not(#c):not(#dreamclock):not(#sleepprompt):not(#menu):not(#mainmenu):not(#pausemenu):not(#tc):not(#tcturn):not(#limbo){opacity:0!important;pointer-events:none!important;transition:opacity .9s!important}
body.dreaming #tc .side,body.dreaming #tc .b-act,body.dreaming #tc .b-bark,body.dreaming #tc .b-sniff{display:none!important}
#tc #sleepbtn{display:none;right:calc(env(safe-area-inset-right) + 104px);bottom:calc(env(safe-area-inset-bottom) + 100px);width:auto!important;min-width:76px;height:44px!important;border-radius:22px!important;padding:0 16px!important;overflow:hidden;--f:0}
#sleepbtn::after{content:'';position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--mk-gold,#e8b664);transform-origin:0 50%;transform:scaleX(var(--f))}
body.tc-play #tc #sleepbtn.on{display:flex}/* (2026-12-22: #tc's own button rule was showing it everywhere, over the map and the menu) */
#dreamclock{position:fixed;left:50%;top:18px;transform:translateX(-50%);width:260px;height:62px;z-index:7;pointer-events:none;opacity:0;transition:opacity 1.6s}
#dreamclock.on{opacity:1}
#dreamclock svg{width:100%;height:100%;overflow:visible}
#c{transition:filter .9s}`;
document.head.appendChild(css);
const pr = document.createElement('div'); pr.id = 'sleepprompt'; pr.innerHTML = '<span></span><i></i>'; document.body.appendChild(pr);
const prT = pr.firstChild, prBar = pr.lastChild;
/* touch: the prompt is a button, held (the same G, sent as the key), its bar along its foot */
let tb = null;
function touchBtn() { if (tb || !Q.touch) return tb; const tc = document.getElementById('tc'); if (!tc) return null;
  tb = document.createElement('button'); tb.id = 'sleepbtn'; tb.textContent = 'Sleep'; tc.appendChild(tb);
  const up = () => { if (!tb.classList.contains('down')) return; tb.classList.remove('down'); sendKey('KeyG', false); };
  tb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { tb.setPointerCapture(e.pointerId); } catch (_) {} tb.classList.add('down'); sendKey('KeyG', true); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) tb.addEventListener(ev, up); tb.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }); return tb; }
if (Q.touch) { const s = document.createElement('style'); s.textContent = 'html.touch #sleepprompt{display:none!important}'; document.head.appendChild(s); }
const NS = 'http://www.w3.org/2000/svg';
const clk = document.createElement('div'); clk.id = 'dreamclock'; clk.innerHTML = `<svg viewBox="0 0 260 62">
<defs><radialGradient id="dcdawn" cx="1" cy="1" r="1"><stop offset="0" stop-color="#ffd9a8" stop-opacity=".95"/><stop offset=".5" stop-color="#ff9ccf" stop-opacity=".35"/><stop offset="1" stop-color="#ff9ccf" stop-opacity="0"/></radialGradient>
<filter id="dcglow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.2"/></filter>
<mask id="dccres"><rect x="-20" y="-20" width="40" height="40" fill="#fff"/><circle cx="4.2" cy="-2.6" r="6.6" fill="#000"/></mask></defs>
<ellipse id="dcsun" cx="250" cy="58" rx="70" ry="38" fill="url(#dcdawn)" opacity="0"/>
<path id="dcpath" d="M10,56 Q130,-14 250,56" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1" stroke-dasharray="1 5" stroke-linecap="round"/>
<path id="dcdone" d="M10,56 Q130,-14 250,56" fill="none" stroke="#ffc4e4" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/>
<g id="dcstars"></g>
<g id="dcmoon"><circle r="9" fill="#ffd6ef" opacity=".35" filter="url(#dcglow)"/><circle r="7" fill="#fff4fb" mask="url(#dccres)"/></g>
<line x1="0" y1="56.5" x2="260" y2="56.5" stroke="#fff" stroke-opacity=".12" stroke-width="1"/></svg>`;
document.body.appendChild(clk);
const cPath = clk.querySelector('#dcdone'), cMoon = clk.querySelector('#dcmoon'), cSun = clk.querySelector('#dcsun'), cStars = clk.querySelector('#dcstars');
let pathLen = 0;
const STARS = [];
for (let i = 0; i < 9; i++) { const c = document.createElementNS(NS, 'circle'), x = 22 + i * 27 + (i % 2) * 6, y = 8 + ((i * 37) % 23); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 0.9 + (i % 3) * 0.35); c.setAttribute('fill', '#fff'); cStars.appendChild(c); STARS.push({ c, x, ph: i * 1.7 }); }
const qb = t => { const a = 1 - t; return [a * a * 10 + 2 * a * t * 130 + t * t * 250, a * a * 56 + 2 * a * t * -14 + t * t * 56]; };
function drawClock(k, now) {
  if (!pathLen) { try { pathLen = cPath.getTotalLength(); } catch (e) { pathLen = 300; } cPath.style.strokeDasharray = pathLen; }
  cPath.style.strokeDashoffset = pathLen * (1 - k);
  const [x, y] = qb(k), bob = Math.sin(now * 1.3) * 0.6; cMoon.setAttribute('transform', `translate(${x.toFixed(1)},${(y + bob).toFixed(1)}) rotate(${(-25 + k * 50).toFixed(1)})`);
  const dawn = Math.max(0, (k - 0.72) / 0.28); cSun.setAttribute('opacity', (dawn * dawn).toFixed(3));
  for (const s of STARS) { const gone = s.x < x ? 0.15 : 1; s.c.setAttribute('opacity', ((0.35 + 0.45 * Math.sin(now * 2 + s.ph) ** 2) * gone * (1 - dawn * 0.9)).toFixed(3)); }/* (the stars it has passed go out; the dawn takes the rest) */
}

// ---------------------------------------------------------------- sound: the drowsy muffle, the dream's pad and its chimes
function lp(f, tc = 0.8) { const c = AU.ctx; if (!c || !AU.lp) return; const t = c.currentTime; try { AU.lp.frequency.cancelScheduledValues(t); AU.lp.frequency.setTargetAtTime(f, t, tc); } catch (e) {} }
function duckStreet(k) { const c = AU.ctx; if (!c || !AU.duckA) return; try { AU.duckA.gain.setTargetAtTime(k, c.currentTime, 1.2); } catch (e) {} }
const CHORDS = [[146.83, 220, 277.18, 329.63, 440], [130.81, 196, 246.94, 329.63, 392], [164.81, 246.94, 311.13, 369.99, 493.88], [138.59, 207.65, 261.63, 329.63, 415.3]];
function padOn() {
  const c = AU.ctx; if (!c || Z.pad) return; const out = c.createGain(); out.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; f.Q.value = 0.4; f.connect(out);
  out.connect(AU.sfx || AU.master); if (AU.rev) { const s = c.createGain(); s.gain.value = 0.9; out.connect(s); s.connect(AU.rev); }
  const os = CHORDS[0].map((hz, i) => { const o = c.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = hz; o.detune.value = (i - 2) * 4; const g = c.createGain(); g.gain.value = i === 0 ? 0.32 : 0.16; o.connect(g); g.connect(f);
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.07 + i * 0.03; lg.gain.value = 7; l.connect(lg); lg.connect(o.detune); o.start(); l.start(); return { o, l }; });
  try { out.gain.setTargetAtTime(0.09, c.currentTime, 1.6); } catch (e) { out.gain.value = 0.09; }
  Z.pad = { out, os, f, ch: 0, t: 0, ping: 1.2 };
}
function padStep(dt) { const p = Z.pad, c = AU.ctx; if (!p || !c) return; p.t += dt;
  if (p.t > 8) { p.t = 0; p.ch = (p.ch + 1) % CHORDS.length; CHORDS[p.ch].forEach((hz, i) => { try { p.os[i].o.frequency.setTargetAtTime(hz, c.currentTime, 1.4); } catch (e) {} }); }
  if ((p.ping -= dt) < 0) { p.ping = 0.9 + Math.random() * 2.2; const ch = CHORDS[p.ch], hz = ch[(Math.random() * ch.length) | 0] * (Math.random() < 0.5 ? 4 : 8); chime(hz, 0.035, 2.4); } }
function chime(hz, v, dur) { const c = AU.ctx; if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'sine'; o.frequency.value = hz; g.gain.value = 0;
  try { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); } catch (e) {}
  o.connect(g); g.connect(AU.sfx || AU.master); if (AU.rev) g.connect(AU.rev); o.start(t); o.stop(t + dur + 0.1); }
/* (2026-12-21) the dream's own moments on real takes, the made ones while they load: a soft high chime (two-legged, floating, waking), a whoosh and a
   sparkle for the double jump (BigSoundBank CC0). The pad and its random pings stay as they are: the dream's music */
function dchime(hz, v, dur) { if (!recPlay('dreamchime', { vol: v * 1.5, rate: hz < 1000 ? 0.9 : 1, wet: 0.6, vary: 0.02 })) chime(hz, v, dur); }
function whoosh(v = 0.12, up = true) { const c = AU.ctx; if (!c || !AU.noise) return; if (recPlay('swish', { vol: v * 0.9, rate: up ? 1.05 : 0.9, wet: 0.3 })) { recPlay('sparkle', { vol: 0.04, at: 0.06, wet: 0.5 }); return; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = AU.noise; f.type = 'bandpass'; f.Q.value = 1.6;
  try { f.frequency.setValueAtTime(up ? 500 : 2400, t); f.frequency.exponentialRampToValueAtTime(up ? 3200 : 400, t + 0.7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.9); } catch (e) {}
  s.connect(f); f.connect(g); g.connect(AU.sfx || AU.master); if (AU.rev) g.connect(AU.rev); s.start(t); s.stop(t + 1); [1318.5, 1760, 2349.3].forEach((hz, i) => setTimeout(() => chime(hz, 0.03, 1.2), 60 + i * 70)); }
function padOff() { const p = Z.pad, c = AU.ctx; Z.pad = null; if (!p || !c) return; try { p.out.gain.setTargetAtTime(0, c.currentTime, 0.5); } catch (e) {} setTimeout(() => { for (const { o, l } of p.os) { try { o.stop(); l.stop(); } catch (e) {} } try { p.out.disconnect(); } catch (e) {} }, 3000); }

// ---------------------------------------------------------------- keys
const B = document.body.classList;
const lying = () => (dog.lie || 0) > 0.55 || (dog.curl || 0) > 0.55;
const canSleep = () => Z.st === 'idle' && S.indoor && B.contains('playing') && !S.menuOpen && !S.tvFocus && !S.homeUI && !S.waking && !S.vibeOut && !dog.mv && lying() && !B.contains('menuon') && !B.contains('pausemenu');
const OK_DREAM = /^(Key[WASDC]|Arrow\w+|Space|Shift\w+|Control\w+|Escape)$/;
addEventListener('keydown', e => {
  if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.code === 'KeyG') { if (e.repeat) { if (Z.holding) eat(); return; }
    if (Z.st === 'idle' && canSleep()) { Z.holding = true; eat(); return; }
    if ((Z.st === 's1' || Z.st === 's2') && Z.t > 0.9) { Z.holding = true; eat(); return; } }
  if (Z.st === 'idle' || S.menuOpen) return;
  if (Z.st === 'dream' || Z.st === 'reveal') { if (e.code === 'Space' && !e.repeat) Z.jumpQ = (Z.jumpQ || 0) + 1; if (!OK_DREAM.test(e.code)) eat(); return; }
  if ((Z.st === 's1' || Z.st === 's2') && /^(Key[WASD]|Arrow\w+)$/.test(e.code)) { stir(); return; }/* (a step: she wakes, nothing more) */
  if (e.code !== 'Escape') eat();/* (asleep, waking: the keys are the scene's) */
}, true);
addEventListener('keyup', e => { if (e.code === 'KeyG') Z.holding = false; }, true);
addEventListener('blur', () => { Z.holding = false; });

/* (2026-12-13, the owner: "dont overlap ... sleeping with g and pressing x") the G line never on top of another: it sits in the HUD's bottom
   slot when that is free, and stacks just above whatever holds it (hud.js .slotwin: an X prompt, a tip, the inventory's line) */
function stack() { let top = Infinity; for (const e of document.querySelectorAll('.slotwin')) { if (e === pr || parseFloat(getComputedStyle(e).opacity) < 0.05) continue; const r = e.getBoundingClientRect(); if (r.height) top = Math.min(top, r.top); }
  const b = top < Infinity ? Math.round(innerHeight - top + 10) + 'px' : ''; if (pr.style.bottom !== b) pr.style.bottom = b; }
function go(st) { Z.st = st; Z.t = 0; }
function stir() { go('idle'); Z.fill = 0; Z.holding = false; Z.stage = 0; lp(20000, 0.5); B.remove('dreaming'); canvasFilter(''); }
function canvasFilter(f) { const c = renderer.domElement; if (c.style.filter !== f) c.style.filter = f; }

// ---------------------------------------------------------------- in and out of the dream
function toDream() {
  const P = APT; if (!P || !P.group || !P.door) return false;
  Z.back = { x: dog.pos.x, y: dog.pos.y, z: dog.pos.z, yaw: dog.yaw, curl: (dog.curl || 0) > (dog.lie || 0) };
  const dy = P.doorYaw || 0, x = P.door[0] + Math.sin(dy) * 1.4, z = P.door[1] + Math.cos(dy) * 1.4; Z.home = { x, z };
  P.group.visible = false; S.indoor = false; APTU.aptOn.value = 0; dog.mv = null; dog.wk = null; dog.curl = 0; dog.lie = 0; dog.lieWant = dog.curlWant = false;
  dog.pos.set(x, heightAt(x, z) + 0.05, z); dog.yaw = dy + Math.PI / 2; dog.vy = 0; dog.speed = 0; dog.idleT = 0;
  try { window.__miko.setCam(dog.yaw + Math.PI, 0.22, 3.2); window.__miko.camFree(); } catch (e) {}
  Z.pal = S.pal || 0; try { setStyle(HUMAN_VISION >= 0 ? HUMAN_VISION : 0); setGlasses(null); } catch (e) {}/* (no glasses: the town as it is, then the dream's own colour over it) */
  Z.flyWas = !!S.mikoFly; S.mikoFly = false; S.dreamOn = true; Z.fly = 0; Z.glide = false; Z.air = 0; Z.runT = 0; Z.biped = 0; dog.biped = 0; Z.jumpQ = 0; Z.float = false; Z.floatT = 0;
  setRadioDuck(1); duckStreet(0.85);/* (2026-12-13, the owner: the station and the street go on into the dream, through dreamsound.js) */ lp(20000, 1.5); padOn(); crowd(true); return true;
}
function toBed() {
  const P = APT, b = Z.back; if (!P || !P.group || !b) return;
  P.group.visible = true; S.indoor = true; APTU.aptOn.value = 1; S.mikoFly = Z.flyWas; S.dreamOn = false; try { napEnd(); } catch (e) {}/* (out of the nap: she's waking, not curling back up) */
  Z.float = false; dog.pos.set(b.x, b.y, b.z); dog.yaw = b.yaw; dog.vy = 0; dog.speed = 0; dog.mv = null; dog.biped = 0; Z.biped = 0; dog.idleT = -5;
  dog.wk = { curl: b.curl ? 1 : 0, lie: 1, br: 1, ear: 0, st: 0, yw: 0, up: 0, lk: 0, eye: 0.1, head: new THREE.Vector3() };
  try { window.__miko.setCam(dog.yaw + Math.PI * 0.75, 0.45, 1.5); } catch (e) {}
  try { wear(Z.pal, true); } catch (e) {}
  setRadioDuck(1); duckStreet(1); padOff(); dust.length = 0; crowd(false); dreamFree();
}
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (a, b, x) => x <= a || x >= b ? 0 : Math.sin(Math.PI * (x - a) / (b - a));

// ---------------------------------------------------------------- the dream's powers and its air
function burst(n, x, y, z, sp, c) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), v = sp * (0.4 + Math.random() * 0.6);
  P.push({ x, y, z, vx: Math.cos(a) * r * v, vy: u * v * 0.7 - 0.5, vz: Math.sin(a) * r * v, life: 0.7 + Math.random() * 0.9, t: 0, s: 0.05 + Math.random() * 0.07, c: c || (Math.random() < 0.5 ? [1, 0.6, 0.86] : [1, 0.9, 0.62]) }); } }
const MOTES = Array.from({ length: 220 },/* (glowing dust everywhere, drifting up) */ (_, i) => ({ ox: Math.random() * 40, oz: Math.random() * 40, oy: Math.random() * 7, ph: Math.random() * 9, sp: 0.4 + Math.random(), c: i % 3 === 0 ? [1, 0.85, 0.6] : i % 3 === 1 ? [1, 0.55, 0.85] : [0.75, 0.6, 1] }));
const CLOUDS = Array.from({ length: 34 }, () => ({ a: Math.random() * 6.283, r: 14 + Math.random() * 70, y: -1 + Math.random() * 18, s: 5 + Math.random() * 9, ph: Math.random() * 9, sp: 0.01 + Math.random() * 0.03 }));
function air(dt, now) {
  if ((Z.crowdT = (Z.crowdT || 0) - dt) < 0) { Z.crowdT = 1; crowd(true); }/* (any that came along since) */
  const x0 = dog.pos.x, z0 = dog.pos.z, y0 = dog.pos.y;
  for (const m of MOTES) { m.ph += dt * m.sp; const x = x0 + ((m.ox + now * 0.25) % 40 + 40) % 40 - 20 + Math.sin(m.ph) * 0.7, z = z0 + (m.oz % 40 + 40) % 40 - 20 + Math.cos(m.ph * 0.8) * 0.7, y = y0 - 0.6 + (m.oy + now * 0.28 * m.sp) % 7 + Math.sin(m.ph * 1.3) * 0.3, tw = 0.5 + 0.5 * Math.sin(m.ph * 3);
    fx.push(x, y, z, 0.05 + tw * 0.06, m.c[0], m.c[1], m.c[2], 0.75 * tw * Z.dream); }
  for (const c of CLOUDS) { c.a += c.sp * dt; const x = Z.home.x + Math.cos(c.a) * c.r, z = Z.home.z + Math.sin(c.a) * c.r, d = Math.hypot(x - x0, z - z0); if (d > 90) continue;
    softFx.push(x, heightAt(x, z) + c.y + Math.sin(now * 0.3 + c.ph) * 0.6, z, c.s, 1, 0.72, 0.9, 0.16 * Z.dream * Math.min(1, d / 8)); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; } const k = p.t / p.life; p.vy -= 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.96; p.vz *= 0.96;
    fx.push(p.x, p.y, p.z, p.s * (1 - k * 0.6), p.c[0], p.c[1], p.c[2], (1 - k)); }
}
function powers(dt) { const y0 = dog.pos.y; powers0(dt); follow(y0); }
/* (2026-12-13, the owner: the jitter) the float moves her after updateDog has placed her model (actors.js D.root): the model follows at once, not a frame late while the camera went on */
function follow(y0) { const dy = dog.pos.y - y0; if (dy && D && D.root) D.root.position.y += dy; }
function powers0(dt) {
  const q = Z.jumpQ || 0; Z.jumpQ = 0;
  if (dog.grounded && !S.mikoFly) { if (Z.air > 0.25) burst(10, dog.pos.x, dog.pos.y + 0.05, dog.pos.z, 1.5); Z.air = 0; Z.glide = false; }
  if (q > 0 && !Z.float) {
    if (!dog.grounded && Z.air === 0 && dog.vy > 3) { dog.vy = 10.5; Z.air = 1; burst(14, dog.pos.x, dog.pos.y, dog.pos.z, 2); whoosh(0.06); }/* the jump: high */
    else if (!dog.grounded && Z.air === 1) { dog.vy = Math.max(dog.vy, 0) + 8; Z.air = 2; burst(46, dog.pos.x, dog.pos.y + 0.2, dog.pos.z, 3.2); whoosh(0.13); }/* the dust: a second lift */
  }
  /* the last five seconds: she lifts off by herself and floats up into the pink clouds, the dream's goodbye (the keys only steer her, softly) */
  if (Z.float) { Z.floatT = (Z.floatT || 0) + dt; const v = 0.4 + 2.6 * Math.min(1, Z.floatT / 2.2); dog.vy = 0; dog.pos.y += v * dt; dog.grounded = false; dog.speed = Math.min(dog.speed, 1.6); Z.glide = false; Z.air = 1;
    if (Math.random() < dt * 22) burst(1, dog.pos.x + (Math.random() - 0.5) * 0.4, dog.pos.y, dog.pos.z + (Math.random() - 0.5) * 0.4, 0.5, [1, 0.8, 0.6]); }
  if (S.mikoFly && Z.fly > 0) { Z.fly -= dt; if (Math.random() < dt * 30) burst(1, dog.pos.x - Math.sin(dog.yaw) * 0.3, dog.pos.y + 0.2, dog.pos.z - Math.cos(dog.yaw) * 0.3, 0.4); if (Z.fly <= 0) { S.mikoFly = false; Z.glide = true; dog.vy = 0; } }
  if (Z.glide && !dog.grounded) { dog.vy = Math.max(dog.vy, -1.35); if (Math.random() < dt * 14) burst(1, dog.pos.x, dog.pos.y + 0.1, dog.pos.z, 0.3); }/* down slowly, like a leaf */
  /* six seconds of running, never stopping: up on two legs, kept till she wakes */
  if (!Z.biped) { if (dog.speed > 6.2 && !S.mikoFly) Z.runT += dt; else if (dog.speed < 4.5) Z.runT = 0; if (Z.runT > BIPED_RUN) { Z.biped = 1; burst(40, dog.pos.x, dog.pos.y + 0.4, dog.pos.z, 2.6); dchime(880, 0.05, 1.6); dchime(1318.5, 0.04, 2); } }
  dog.biped = damp(dog.biped || 0, Z.biped && !S.mikoFly ? 1 : 0, 2.6, dt);
}

// ---------------------------------------------------------------- every frame (main.js, after updateHome)
S.dreamTick = (rdt, dt) => {
  chain(); const now = performance.now() / 1000; Z.t += rdt;
  { const st = Z.st, sk = st === 'reveal' ? sm(0, REVEAL * 0.85, Z.t) : st === 'dream' ? 1 : st === 'wake' ? Math.max(0, 1 - Z.t / 1.5) : 0;/* (in over the reveal, out as she wakes) */
    if (st === 's1' || st === 's2' || st === 'close' || st === 'outline') { prepDreamSound(); AU.dreamEar = camera.position.clone(); }/* (her ears stay in bed: festival.js sets the listener there) */
    else if (st === 'idle' || st === 'stretch') AU.dreamEar = null;
    dreamSound(sk, rdt); }
  let prompt = '', fill = 0;
  switch (Z.st) {
    case 'idle': {
      const ok = canSleep(); if (!ok) Z.holding = false;
      Z.fill = Z.holding ? Z.fill + rdt : Math.max(0, Z.fill - rdt * 3); fill = Z.fill / HOLD;
      if (ok) prompt = 'Hold <b>G</b> to sleep';
      if (Z.fill >= HOLD) { Z.holding = false; Z.fill = 0; go('s1'); try { sfx('sigh'); } catch (e) {} B.add('dreaming'); lp(5200, 1.2); }
      break; }
    case 's1': case 's2': {
      if (!lying() || !S.indoor) { stir(); break; }
      if (Z.t > 1.4) prompt = Z.st === 's1' ? 'Hold <b>G</b> to sleep deeper' : 'Hold <b>G</b> to dream';/* (each stage held again, its own bar) */
      Z.fill = Z.holding ? Z.fill + rdt : Math.max(0, Z.fill - rdt * 3); fill = Z.fill / HOLD;
      if (Z.fill >= HOLD) { Z.holding = false; Z.fill = 0; if (Z.st === 's1') { go('s2'); lp(1600, 1.2); } else { go('close'); lp(500, 0.9); } }
      break; }
    case 'close': if (Z.t > 1.3) go('outline'); break;
    case 'outline': if (Z.t > OUTLINE) { if (toDream()) go('reveal'); else { stir(); } } break;
    case 'reveal': case 'dream': {
      if (Z.st === 'reveal' && Z.t > REVEAL) { go('dream'); achieve('dream'); }
      { const lt0 = Z.st === 'reveal' ? Z.t : Z.t + REVEAL; if (!Z.float && lt0 > DREAM - 5) { Z.float = true; Z.floatT = 0; S.mikoFly = false; burst(30, dog.pos.x, dog.pos.y + 0.1, dog.pos.z, 1.6, [1, 0.85, 0.65]); dchime(1046.5, 0.04, 2.4); } }
      powers(rdt); air(rdt, now); padStep(rdt);
      const lt = Z.st === 'reveal' ? Z.t : Z.t + REVEAL, k = Math.min(1, lt / DREAM), d = Math.hypot(dog.pos.x - Z.home.x, dog.pos.z - Z.home.z);
      Z.leash = sm(LEASH - 40, LEASH, d);
      if (lt > 2) clk.classList.add('on'); drawClock(k, now);
      if (k >= 1 || d > LEASH) { Z.wakeWhy = d > LEASH ? 'far' : 'time'; go('wake'); clk.classList.remove('on'); dchime(659.3, 0.05, 2.5); }
      break; }
    case 'wake': if (Z.float) { dog.vy = 0; dog.pos.y += 3 * rdt; follow(dog.pos.y - 3 * rdt); dog.grounded = false; air(rdt, now); }/* (still rising as it whitens) */
      if (Z.t > 1.5) { toBed(); go('stretch'); B.remove('dreaming'); lp(20000, 1); } break;
    case 'stretch': {
      const t = Z.t, W = dog.wk; if (W) { W.br = 1 - sm(0.2, 1.2, t); W.eye = t < 2.6 ? 0.1 + 0.9 * sm(0.5, 1.1, t) * (1 - 0.9 * bump(1.6, 1.8, t)) : null; W.st = bump(0.7, 2.6, t); W.yw = bump(2.0, 3.4, t); W.up = sm(2.9, 3.6, t) * (1 - sm(3.6, 4.3, t));
        if (W.curl) W.curl = 1 - sm(0.4, 1.6, t); W.lie = 1 - sm(3.7, 4.4, t); }
      if (t > 2.1 && !Z.yawned) { Z.yawned = true; try { sfx('yawn'); } catch (e) {} }
      if (t > 4.5) { dog.wk = null; dog.curl = 0; dog.lie = 0; dog.idleT = -5; dog.wakeT = 2.6; Z.yawned = false; go('idle'); try { window.__miko.camFree(); } catch (e) {} }/* on her feet: the shake-off stretch, a bow, and she's yours */
      break; }
  }
  // the look, eased: lids, dim and strangeness, the black, the lines, the void, the white
  const st = Z.st, t = Z.t;
  const lidW = st === 's1' ? 0.18 + 0.1 * Math.sin(now * 0.9) ** 2 : st === 's2' ? 0.32 + 0.12 * Math.sin(now * 0.7) ** 2 : st === 'close' ? 0.32 + 0.7 * sm(0, 1.1, t) : st === 'outline' ? 1 - sm(0.1, 0.8, t) : st === 'stretch' ? 0.55 * (1 - sm(0.2, 1.4, t)) + 0.5 * bump(1.55, 1.85, t) : 0;
  const lidE = st === 'outline' ? 30 : 3.2; Z.lid = st === 'outline' && t < 0.1 ? 1 : damp(Z.lid, lidW, lidE, rdt);
  Z.dim = damp(Z.dim, st === 's1' ? 0.42 : st === 's2' ? 0.7 : st === 'close' ? 0.85 : 0, 1.6, rdt);
  Z.odd = damp(Z.odd, st === 's2' || st === 'close' ? 1 : st === 's1' ? 0.25 : 0, 1.2, rdt);
  Z.black = st === 'outline' ? 1 : st === 'reveal' ? 1 : st === 'close' ? damp(Z.black, sm(0.8, 1.3, t), 8, rdt) : damp(Z.black, 0, 4, rdt);
  Z.line = st === 'outline' ? sm(0.4, 1.3, t) * (1 - sm(OUTLINE - 0.5, OUTLINE, t)) : damp(Z.line, 0, 6, rdt);
  Z.reveal = st === 'reveal' ? Math.pow(t / REVEAL, 1.7) * 60 : 0;
  Z.dream = st === 'reveal' ? sm(0, REVEAL * 0.7, t) : st === 'dream' ? 1 : st === 'wake' ? 1 : damp(Z.dream, 0, 3, rdt);
  Z.white = st === 'wake' ? sm(0, 1.4, t) : st === 'stretch' ? 1 - sm(0, 1.2, t) : st === 'dream' ? Z.leash * 0.85 : 0;
  U.uLid.value = Z.lid; U.uDim.value = Z.dim; U.uOdd.value = Z.odd; U.uB.value = Z.black; U.uL.value = Z.line; U.uR.value = Z.reveal; U.uD.value = Z.dream; U.uW.value = Z.white;
  if (DOZE.on) { U.uLid.value = Math.max(Z.lid, DOZE.lid); U.uDim.value = Math.max(Z.dim, DOZE.dim); U.uB.value = Math.max(Z.black, DOZE.black); U.uL.value = Math.max(Z.line, DOZE.line); }
  /* the picture itself: soft and slow in the drowsy stages, saturated and a little pink-shifted in the dream */
  const blur = DOZE.on ? DOZE.blur : st === 's1' ? 0.8 : st === 's2' ? 1.8 : st === 'close' ? 2.4 : 0;
  canvasFilter(Z.dream > 0.02 ? '' : blur ? `blur(${blur.toFixed(2)}px) saturate(${st === 's2' || st === 'close' ? 0.7 : 0.85}) hue-rotate(${(Z.odd * 18 * Math.sin(now * 0.5)).toFixed(0)}deg)` : '');
  // the prompt
  if (prompt) { if (prT.innerHTML !== prompt) prT.innerHTML = prompt; pr.classList.add('on'); stack(); } else { pr.classList.remove('on'); if (pr.style.bottom) pr.style.bottom = ''; }
  prBar.style.transform = `scaleX(${Math.min(1, fill).toFixed(3)})`; prBar.style.opacity = fill > 0 ? 0.85 : 0;
  if (Q.touch && touchBtn()) { const w = !prompt ? '' : Z.st === 's1' ? 'Deeper' : Z.st === 's2' ? 'Dream' : 'Sleep'; if (w && tb.textContent !== w) tb.textContent = w; tb.classList.toggle('on', !!w); tb.style.setProperty('--f', Math.min(1, fill).toFixed(3)); }
};
Object.defineProperty(S, 'dreamLock', { get: () => Z.st !== 'idle' && Z.st !== 'dream' && Z.st !== 'reveal' && Z.st !== 's1' && Z.st !== 's2', configurable: true });/* (asleep and waking: her legs are the scene's) */
window.__mikoDream = Z;/* (tests) */
export const dreaming = () => Z.st === 'dream' || Z.st === 'reveal';
