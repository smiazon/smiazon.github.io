// ============================================================================
//  MIKO - the carnival's lights (2026-12-24, the circus quay, the owner: "make it like a carnival" / "with many lights" / "alot of
//  colorful lights").
//  Every bulb of the fair is one point in ONE draw: a place, a colour, the part it is screwed to (it rides along on a turning wheel), its
//  string and its number along that string. What the strings do is worked out in the shader:
//      0 steady   1 chase   2 breathe   3 sparkle   4 wave   5 alternate   6 to the beat   7 colours run along   8 fill up, then empty   9 halo (a soft glow, no glass)
//  Near by a bulb is glass with a hot thread in it; far off it is a dot that never gets smaller than the picture can hold.
//  The same points are used twice more:
//    - drawn from above into a small picture of the quay (GLOW), the light they throw on the ground: so a chase runs over the paving as it runs
//      along the eaves, and the swings carry their colours round. The carnival's floor and the lower parts of the stalls read it
//    - mirrored in the floor's sheen, stretched toward you, stronger when it rains
//  Nothing here is a real light: those are six, in carnival.js. All of it belongs to the Alive layer (S.noAlive).
// ============================================================================
import {THREE,scene,camera,renderer,uTime,pointScale,fogD,FOG_COL} from './core.js';
import {Q} from './quality.js';

export const PAT={steady:0,chase:1,breathe:2,sparkle:3,wave:4,alt:5,beat:6,rainbow:7,fill:8,halo:9,wash:10};/* (wash: no bulb to be seen, only its light on the ground, on people and on what stands there: the stage's floods) */
/* x how far the bulbs are on (dusk, closing time), y 1 = only the night string, z how much day there is, w wet ground */
export const LON={value:new THREE.Vector4(0,0,1,0)};
/* x beats counted so far, y energy, z bass, w the kick (1 on the beat, falling) */
export const LBEAT={value:new THREE.Vector4(0,0.4,0,0)};
export const GBOX={value:new THREE.Vector4(486,-352,288,104)};/* the ground picture: x0, z0, size x, size z */
export const GLOWT={value:null};
export const GY={value:1};/* the quay's height */

/* the fair's light on whoever stands in it (people.js, chars2d.js): the ground picture again, a little less the higher up, more from the side it comes from is left out: they are drawn flat.
   uFair 0 away from the fair and by day */
export const FAIRLIT={tGlow:GLOWT,uGb:GBOX,uFLon:LON,uGy:GY,uFair:{value:0}};
export const FAIRGL={pars:'varying vec3 vFair;uniform sampler2D tGlow;uniform vec4 uGb,uFLon;uniform float uGy,uFair;\n',
  add:`#include <emissivemap_fragment>
  if(uFair>0.0){vec2 u=(vFair.xz-uGb.xy)/uGb.zw;if(u.x>0.0&&u.y>0.0&&u.x<1.0&&u.y<1.0){vec3 gl=texture2D(tGlow,u).rgb;gl=gl/(1.0+0.22*dot(gl,vec3(0.4)));totalEmissiveRadiance+=diffuseColor.rgb*gl*(uFair*exp(-max(vFair.y-uGy,0.0)*0.22)*(1.0-0.85*uFLon.z));}}`};

/* what a bulb is doing now, 0..1.3, and its colour: shared by the three draws */
export const BULB_GLSL=`
  uniform float uTime;uniform vec4 uLon,uLbeat;
  float bh(float n){return fract(sin(n*127.13)*43758.547);}
  vec3 bHue(float h){return clamp(abs(fract(h+vec3(0.0,0.6667,0.3333))*6.0-3.0)-1.0,0.0,1.0);}
  /* s: x what it does, y its string, z its number along it, w its size */
  vec4 bulbNow(vec4 s,vec3 c){float t=uTime,k=1.0,p=floor(s.x+0.5),h=bh(s.y+1.0),sp=0.8+0.5*h;
    if(p==1.0){float q=fract((s.z-floor(t*sp*7.0))/3.0);k=q<0.3?1.25:0.16;}
    else if(p==2.0)k=0.42+0.68*(0.5+0.5*sin(t*(0.9+0.5*h)+h*6.28));
    else if(p==3.0){float q=fract(t*(0.35+0.5*bh(s.z+s.y*17.0))+bh(s.z*3.1+s.y));k=0.30+1.1*smoothstep(0.0,0.05,q)*(1.0-smoothstep(0.08,0.35,q));}
    else if(p==4.0){float q=0.5+0.5*sin(s.z*0.32-t*3.2*sp+h*6.0);k=0.22+1.05*q*q;}
    else if(p==5.0)k=mod(s.z+floor(t*1.7*sp),2.0)<0.5?1.15:0.2;
    else if(p==6.0){float d=fract(uLbeat.x)*6.0-0.0;float r=exp(-abs(mod(s.z*0.5,6.0)-d)*0.9);k=0.28+0.55*uLbeat.w*(0.5+0.5*uLbeat.y)+0.75*r*uLbeat.y;}
    else if(p==7.0){c=mix(c,bHue(s.z*0.035-t*0.16+h),0.85);k=0.95;}
    else if(p==8.0){float q=fract(t*0.16+h);float f=s.z*0.01;k=q<0.62?step(f,q/0.60)*1.1:(q<0.80?(fract(t*3.0)<0.5?1.2:0.25):step(f,1.0-(q-0.80)/0.18));k=max(k,0.10);}
    else if(p==10.0){float b=floor(uLbeat.x/4.0);c=mix(c,bHue(b*0.23+s.z*0.17),0.75);k=(0.55+0.45*uLbeat.w)*(0.35+0.65*uLbeat.y);}
    /* the switch: string by string at dusk, all but one string off at the end of the night */
    float on=smoothstep(h*0.7,h*0.7+0.3,uLon.x)*(s.y>254.5?1.0:1.0-uLon.y);on=max(on,s.y>254.5?uLon.y:0.0);
    return vec4(c,k*on);}
`;
export const PART_GLSL=`
  uniform highp sampler2D tPart;
  mat4 partM(int i){return mat4(texelFetch(tPart,ivec2(0,i),0),texelFetch(tPart,ivec2(1,i),0),texelFetch(tPart,ivec2(2,i),0),texelFetch(tPart,ivec2(3,i),0));}
`;
const U={uTime,uLon:LON,uLbeat:LBEAT,tPart:{value:null},scale:pointScale,fogD,fogC:{value:FOG_COL},uGb:GBOX,uGy:GY,uMir:{value:0}};
export const LIGHTU=U;

const ATT='attribute vec4 bc;attribute vec4 bs;attribute float bp;';
function bulbMat(mirror){return new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:mirror?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
  vertexShader:ATT+`varying vec4 vC;varying vec2 vS;uniform float scale,fogD,uGy;`+BULB_GLSL+PART_GLSL+`
    void main(){mat4 M=partM(int(bp+0.5));vec4 w=M*vec4(position,1.0);vec4 n=bulbNow(bs,bc.rgb);bool halo=bs.x>8.5;float day=uLon.z;
      if(M[3].w<0.5||bs.x>9.5||(halo&&n.a<0.01)){gl_Position=vec4(2.0,2.0,2.0,1.0);gl_PointSize=0.0;return;}
      ${mirror?`/* the bulb in the wet floor: seen where the line to its mirror image goes through the ground, so what stands in front hides it */
      float hb=w.y-uGy,hc=cameraPosition.y-uGy;if(hb<0.15||hc<0.05||hb>13.0||halo){gl_Position=vec4(2.0,2.0,2.0,1.0);gl_PointSize=0.0;return;}
      vec3 q=mix(w.xyz,cameraPosition,hb/(hb+hc));q.y=uGy+0.03;float gl=length(q-cameraPosition);
      float fr=pow(1.0-clamp(hc/max(gl,0.01),0.0,1.0),3.0);n.a*=(0.10+0.55*uLon.w)*fr*(1.0-smoothstep(45.0,110.0,gl))*(1.0-0.045*hb);
      vec4 mv=viewMatrix*vec4(q,1.0);float z=max(-mv.z,0.1);gl_Position=projectionMatrix*mv;
      float px=scale*bs.w*(1.5+0.25*hb)*3.0/max(z+hb,0.5);gl_PointSize=clamp(px,2.0,120.0);vC=vec4(n.rgb*n.a,1.0);vS=vec2(1.0,0.0);if(n.a<0.004)gl_Position=vec4(2.0,2.0,2.0,1.0);`
      :`vec4 mv=viewMatrix*w;float z=max(-mv.z,0.05);
      /* a little toward the eye, so the board a bulb is screwed to doesn't cut its glow in half */
      vec4 m2=mv;m2.xyz*=1.0-min(0.5,(halo?0.6:0.10)/z);vec4 cp=projectionMatrix*mv,c2=projectionMatrix*m2;gl_Position=vec4(cp.xy,c2.z/c2.w*cp.w,cp.w);
      float px=scale*bs.w*(halo?1.0:3.0)/z,mn=halo?0.0:1.9;/* (never under two dots: smaller, it only gets dimmer) */float s=clamp(px,mn,halo?500.0:220.0);gl_PointSize=s;
      float dim=halo?1.0:mix(1.0,clamp(px/mn,0.0,1.0),step(px,mn));dim=max(dim*dim,halo?0.0:0.30*(1.0-smoothstep(200.0,900.0,z)));
      float fog=exp(-fogD*fogD*z*z);vC=vec4(n.rgb,n.a);vS=vec2(halo?2.0:smoothstep(5.0,13.0,s),dim*fog);if(halo)vS.y*=(1.0-day)*smoothstep(1.0,6.0,z);`}
    }`,
  fragmentShader:mirror?`varying vec4 vC;varying vec2 vS;void main(){vec2 p=gl_PointCoord*2.0-1.0;float a=max(0.0,1.0-abs(p.x)*3.4)*pow(max(0.0,1.0-abs(p.y)),1.4);float b=max(0.0,1.0-length(p*vec2(1.6,1.0)));gl_FragColor=vec4(vC.rgb*(a*a*0.9+b*b*0.35),0.0);}`
  :`varying vec4 vC;varying vec2 vS;uniform vec4 uLon;
    void main(){vec2 p=gl_PointCoord*2.0-1.0;float r=length(p);if(r>1.0)discard;vec3 c=vC.rgb;float k=vC.a;
      if(vS.x>1.5){float g=(1.0-r);gl_FragColor=vec4(c*k*g*g*g*vS.y,0.0);return;}
      /* the glass: a third of the point. Lit, white at the thread and its own colour round it; out, a tinted bead with the sky in it */
      float e=1.0-smoothstep(0.30,0.36,r);vec3 hot=mix(c*1.25,vec3(1.0,0.93,0.80)+c*0.35,exp(-r*r*36.0)*0.85);
      float hi=1.0-smoothstep(0.0,0.10,length(p-vec2(-0.12,-0.13)));vec3 off=c*(0.30+0.25*(1.0-r/0.36))*(0.25+0.75*uLon.z)+vec3(0.5)*hi*uLon.z;
      vec3 bead=mix(off,hot*2.1,clamp(k,0.0,1.4));float glow=exp(-r*r*7.0)*(1.0-smoothstep(0.75,1.0,r));
      vec3 nearC=bead*e+c*glow*k*0.42*(1.0-e)*(1.0-0.75*uLon.z);
      float dot=1.0-smoothstep(0.35,1.0,r);vec3 farC=c*dot*(k*2.0*(1.0-0.55*uLon.z)+0.10*uLon.z);
      float a=mix(dot*clamp(k,0.0,1.0)*0.85,e,vS.x);gl_FragColor=vec4(mix(farC,nearC,vS.x)*vS.y,a*vS.y);}`});}

/* the light on the ground: every bulb a soft round patch, as wide as it hangs high, drawn from straight above */
function glowMat(){return new THREE.ShaderMaterial({uniforms:U,transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:ATT+`varying vec3 vC;uniform vec4 uGb;uniform float uGy;`+BULB_GLSL+PART_GLSL+`
    void main(){mat4 M=partM(int(bp+0.5));vec3 w=(M*vec4(position,1.0)).xyz;vec4 n=bulbNow(bs,bc.rgb);float h=clamp(w.y-uGy,0.25,14.0);
      if(M[3].w<0.5||n.a<0.02){gl_Position=vec4(2.0,2.0,2.0,1.0);gl_PointSize=0.0;return;}
      vec2 u=(w.xz-uGb.xy)/uGb.zw*2.0-1.0;bool wash=bs.x>9.5;float R=wash?bs.w:1.1+1.45*h;gl_Position=vec4(u,0.0,1.0);gl_PointSize=max(2.0,2.0*R*${(Q.low?256:512).toFixed(1)}/uGb.z);
      /* a bulb's strength on what lies under it: its size, thinner the higher it hangs */
      float e=bs.w*bs.w*(bs.x>8.5?0.02:9.0)/(0.5+h*h*0.55);if(wash)e=3.6;vC=n.rgb*n.rgb*n.a*e;}`,
  fragmentShader:`varying vec3 vC;void main(){float r=length(gl_PointCoord*2.0-1.0);float a=max(0.0,1.0-r*r);gl_FragColor=vec4(vC*a*a,1.0);}`});}

// ---------------------------------------------------------------- building it
export const LIGHTS3={pts:null,mir:null,n:0,rt:null,ms:0,dead:false};
let gScene=null,gPts=null,gCam=null;
/* list: [{x,y,z,c (hex),part,pat,str,i,size}]. Ordered so that any first half of them is still every string, thinner: the light version draws the first half */
export function buildBulbs(list,partTex){U.tPart.value=partTex;const n=list.length,rev=new Uint32Array(n);let bits=1;while((1<<bits)<n)bits++;let k=0;for(let i=0;i<(1<<bits);i++){let r=0;for(let b=0;b<bits;b++)if(i&(1<<b))r|=1<<(bits-1-b);if(r<n)rev[k++]=r;}
  const P=new Float32Array(n*3),C=new Uint8Array(n*4),Sx=new Float32Array(n*4),B=new Uint8Array(n);
  for(let i=0;i<n;i++){const b=list[Q.low?rev[i]:i];P[i*3]=b[0];P[i*3+1]=b[1];P[i*3+2]=b[2];C[i*4]=b[3]>>16&255;C[i*4+1]=b[3]>>8&255;C[i*4+2]=b[3]&255;C[i*4+3]=255;B[i]=b[4];Sx[i*4]=b[5];Sx[i*4+1]=b[6];Sx[i*4+2]=b[7];Sx[i*4+3]=b[8];}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('bc',new THREE.BufferAttribute(C,4,true));g.setAttribute('bs',new THREE.BufferAttribute(Sx,4));g.setAttribute('bp',new THREE.BufferAttribute(B,1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(634,8,-303),185);g.setDrawRange(0,Q.low?n>>1:n);
  const mk=(m,name,o)=>{const p=new THREE.Points(g,m);p.name=name;p.frustumCulled=false;p.matrixAutoUpdate=false;p.renderOrder=o;p.userData={noTiny:true,noOcc:true,noSun:true,noFig:true};p.raycast=()=>{};return p;};
  LIGHTS3.n=n;LIGHTS3.pts=mk(bulbMat(false),'carn_bulbs',9);LIGHTS3.pts.visible=false;scene.add(LIGHTS3.pts);
  if(!Q.low){LIGHTS3.mir=mk(bulbMat(true),'carn_sheen',2);LIGHTS3.mir.visible=false;scene.add(LIGHTS3.mir);}
  const W=Q.low?256:512,H=Math.round(W*GBOX.value.w/GBOX.value.z);
  LIGHTS3.rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false});GLOWT.value=LIGHTS3.rt.texture;
  gScene=new THREE.Scene();gPts=mk(glowMat(),'carn_glow',0);gScene.add(gPts);gCam=new THREE.Camera();return LIGHTS3;}

/* once a frame, before the town is drawn. d: how far the camera is from the fair; the ground's picture is only made anew where it can be seen */
let fr=0;
export function lightsTick(on,d){const L=LIGHTS3;if(!L.pts)return;L.pts.visible=on;if(L.mir)L.mir.visible=on&&d<70&&LON.value.x>0.02&&LON.value.z<0.6;
  if(!on||LON.value.x<0.01&&!L.dead){if(!L.dead&&L.rt){clear(L);L.dead=true;}return;}if(LON.value.x<0.01)return;L.dead=false;
  fr++;if(d>140?fr%4:Q.low?fr%3:fr%2)return;
  const t0=performance.now(),rt=renderer.getRenderTarget(),ac=renderer.autoClear,sm=renderer.shadowMap.autoUpdate,cc=renderer.getClearColor(_c),ca=renderer.getClearAlpha();renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0,0);renderer.autoClear=true;renderer.setRenderTarget(L.rt);renderer.render(gScene,gCam);renderer.setRenderTarget(rt);renderer.autoClear=ac;renderer.setClearColor(cc,ca);renderer.shadowMap.autoUpdate=sm;L.ms=performance.now()-t0;}
const _c=new THREE.Color();
function clear(L){const rt=renderer.getRenderTarget(),cc=renderer.getClearColor(_c),ca=renderer.getClearAlpha();renderer.setRenderTarget(L.rt);renderer.setClearColor(0,0);renderer.clear();renderer.setRenderTarget(rt);renderer.setClearColor(cc,ca);}
