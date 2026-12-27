// ============================================================================
//  Bota Bota, the spa boat (Step 3, 2026-12-23, the owner: "a boat spa" / "with pools" / "lets use blender for all niche unique models to
//  give life to the world" / "keep the upgraded progress but make it even better" / "lets do whats worth it in 5.6").
/* (2026-12-23, Step 3 Bota Bota on Opus 5.6, the owner: "make it even better" / "a boat spa" / "with pools") */
//  The still body is made in Blender: data/blender/botabota_build.py builds it from scratch and bakes it (the kit is data/blender/mk_kit.py).
//  This file puts it on the water and gives it what moves, glows or can be looked into:
//    - the colliders, at once, without waiting for the files: the hull solid but for a notch at each door, the quay's bollards, the
//      gangway and the plank to the bathing raft walkable
//    - the body: vertex colours x a tiling detail sheet (teak, plate, rivets, cedar, tiles: slopes and tone) x the baked wear (occlusion,
//      grime, rust, wet wood), and at night the light its own windows, lamps and pools throw, baked too. Three meshes by distance:
//      always, under 170 m, under 55 m
//    - the glass (portholes, windows, doors, saunas): each pane works out what is behind it. A porthole is a real hole 11 cm deep in the
//      steel with a cabin behind; a window looks into a room of its true size, with its floor, lamps and slatted walls
//    - the pools: you look through the surface to a tiled basin with a bench, light playing on it by day, lamps under water at night
//    - steam that leans with the wind and thickens in the cold; the balustrades' thin glass; wet marks on the teak
//    - on the Alive layer (S.noAlive takes it all away, the boat stays): the portholes breathing in a slow wave, the flag, robes swaying
//      on their hooks, wet footprints that dry within a minute, drifting steam and sauna smoke, bathers, a robed walker, an attendant
//  WHAT IS REAL: 170 feet long (51.8 m), the mapped deck outline (OSM 264794457, 11.85 m wide), five decks, 678 portholes on the two lower
//  levels, a floating restaurant and a floating sauna. Everything else is imagined, and where those two float is [Check].
//  Switches: ?bota=0 (the old code boat), S.noAlive, Q.low / Graphics: Light (the far body, small maps, no glass rails, two people).
// ============================================================================
import {THREE,PI,clamp,S,scene,camera,renderer,addObb,addLight,addHalo,addStreak,uTime,uWind,TERR,SKY_REFL,VIBE} from './core.js';
import {M,MASK,mi,maskAt,terrainAt,heightAt,GROUND_SNOW} from './world.js';
import {Q} from './quality.js';
import {TOD} from './daytime.js';
import {twin,pbrMesh} from './pbr.js';
import {on} from './signals.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const DIR='assets/props/botabota',VER='?v=9';
export const BOTA={info:null,ready:false,err:null,g:null,meshes:{},marks:{},figs:[],ms:0,wake:0};
if(typeof window!=='undefined')window.__bota=BOTA;

/* the boat's own measures (metres; data/blender/botabota_build.py has the same): 170 feet, and the mapped outline's half width and half length */
const LEN=51.8,HB=5.92,HZ=25.72,DOOR_G=2.44,QUAY=2.31;
const half=z=>HB*Math.sqrt(Math.max(0,1-Math.pow(Math.min(1,Math.abs(z)/HZ),12)));

// ---------------------------------------------------------------- the frame: where the boat lies, which side the garden is, its doors
function frame(ctx){const {b,D,BB_GARDEN,obbOf,waterYAt,pip}=ctx;const o=obbOf(b.p);let ry=(o.w>=o.d?o.ry+PI/2:o.ry);const wy=waterYAt(o.cx,o.cz);
  let cr=Math.cos(ry),sr=Math.sin(ry);const W2=(x,z)=>[o.cx+x*cr+z*sr,o.cz-x*sr+z*cr],L2=(X,Z)=>{const dx=X-o.cx,dz=Z-o.cz;return [dx*cr-dz*sr,dx*sr+dz*cr];};
  let flip=false;if(pip(BB_GARDEN,...W2(13,0))){ry+=PI;cr=Math.cos(ry);sr=Math.sin(ry);flip=true;}/* (the GLB's garden side is -x: a boat with its garden the other way is turned end for end) */
  /* the garden door is where the mapped footway comes aboard (OSM: (434.2,529.2) from (432.6,546.1), a metal gangway). The world drops that path before the boat is built, so its end is kept here */
  const ZG=L2(434.2,529.2)[1];
  /* the river door: toward the floating terrace, the low deck cells 0.2 to 0.8 m over the water out on the river side */
  let tr=null;{let n=0,sz=0;const ys=[];for(let lz=-LEN/2-12;lz<=LEN/2+12;lz+=1)for(let lx=6;lx<=21;lx+=1){const [x,z]=W2(lx,lz),k=mi(x,z);if(k<0||MASK[k]!==M.BRIDGE)continue;const y=heightAt(x,z)-wy;if(y<0.2||y>0.8)continue;n++;sz+=lz;ys.push(y);}
    if(n>=12){ys.sort((p,q)=>p-q);tr={lz:sz/n,y:wy+ys[ys.length>>1],n};}}
  let BBR=null;if(tr){const zr=clamp(tr.lz,-12.95,12.95);let t=0;for(;t<8;t+=0.2){const [x,z]=W2(5.3+t,zr),k=mi(x,z);if(k>=0&&MASK[k]===M.BRIDGE&&Math.abs(heightAt(x,z)-tr.y)<0.2)break;}if(t<8)BBR={z:zr,x:5.3+t,y:tr.y};}
  /* the bollards the lines run to. Measured in the finished world (2026-12-23), as this runs before the boardwalk is laid: the quay is there from z -14 to 18, its edge at x -6; the bow hangs free of it, so its line goes back to the park's edge */
  const BOLL=[[-15.82,-23.7,2.31],[-7.2,-12.2,2.31],[-7.2,11.0,2.31],[-8.9,17.2,2.28]].map(([x,z,h])=>[x,z,h,...W2(x,z),wy+h]);
  return {o,ry,cr,sr,wy,W2,L2,W3:(x,y,z)=>[o.cx+x*cr+z*sr,wy+y,o.cz-x*sr+z*cr],flip,ZG,BBR,BOLL,tr};}

// ---------------------------------------------------------------- the colliders and the walkable bits (at build time, no waiting for the files)
function solids(F,ctx){const {ry,wy,W2,ZG,BBR,BOLL}=F,DECK=ctx.DECK;const A0=TERR.anchor;TERR.anchor=0;/* (absolute heights) */
  const ob=(x0,x1,z0,z1,top=wy+12,bot=-6-3)=>{if(x1-x0<0.05||z1-z0<0.05)return;const [x,z]=W2((x0+x1)/2,(z0+z1)/2);addObb(x,z,(x1-x0)/2,(z1-z0)/2,ry,top,bot);};
  /* the hull is solid, but for a 1.8 x 0.8 m notch at each door so a walker reaches the threshold; its round ends in three steps */
  const X=5.86,NX=X-0.8;ob(-NX,NX,-22.6,22.6);for(const s of [-1,1]){const zs=(s<0?[ZG]:BBR?[BBR.z]:[]),x0=s>0?NX:-X,x1=s>0?X:-NX;let z0=-22.6;for(const c of zs){ob(x0,x1,z0,c-0.9);z0=c+0.9;}ob(x0,x1,z0,22.6);
    for(const [w,a,b] of [[4.6,22.6,24.2],[3.0,24.2,25.2],[1.4,25.2,25.9]])if(s>0){ob(-w,w,a,b);ob(-w,w,-b,-a);}}
  const lay=(x0,x1,z,hw,y)=>{let n=0;for(let x=x0;x<=x1+1e-6;x+=0.3)for(let v=-hw;v<=hw+1e-6;v+=0.3){const [X_,Z_]=W2(x,z+v),k=mi(X_,Z_);if(k<0||MASK[k]!==M.WATER)continue;MASK[k]=M.BRIDGE;if(DECK)DECK[k]=y(x);n++;}return n;};/* (only over water: a quay cell made a bridge loses its boards) */
  /* the gangway: from the quay up its small slope to the garden door, a rail on each side */
  {const g0=-5.05,g1=-8.55,y=x=>wy+(x>-5.76?DOOR_G:DOOR_G+(QUAY+0.02-DOOR_G)*clamp((-5.76-x)/2.79,0,1))+0.05;F.gang=lay(g1,g0,ZG,0.62,y);for(let i=0;i<4;i++){const x1=-5.3-i*0.8,x0=x1-0.8,w=i?0.62:0.92;/* (the first one fills the hull's notch from side to side: no slot to slip a paw into) */ob(x0,x1,ZG-w,ZG+w,y((x0+x1)/2),y((x0+x1)/2)-0.12);}/* (over the quay its treads are thin steps one walks up onto) */
    if(ctx.QGAPS){const [gx,gz]=W2(-5.95,ZG);ctx.QGAPS.push({x:gx,z:gz,r:1.3});F.gap=true;for(const s of [-1,1])ob(-6.38,-5.86,s>0?ZG+0.83:ZG-2.6,s>0?ZG+2.6:ZG-0.83,wy+3.4,wy-1);/* (and beside it, where the railing now stops short, nobody slips between the quay and the hull: a hole 20 by 40 cm was there) */}/* (the quay's railing opens at the gangway, once world.js hands its list of gaps over) */for(const s of [-1,1])ob(-8.3,-5.8,ZG+s*0.78-0.05,ZG+s*0.78+0.05,wy+3.45,wy+1.2);}
  /* the river door's level plank onto the bathing raft */
  if(BBR){const y=BBR.y+0.06;let n=0;for(let x=NX-0.05;x<=BBR.x+0.3;x+=0.3)for(let v=-0.6;v<=0.61;v+=0.3){const [X_,Z_]=W2(x,BBR.z+v),k=mi(X_,Z_);if(k<0)continue;if(MASK[k]===M.BRIDGE&&Math.abs(heightAt(X_,Z_)-BBR.y)<0.2&&x>BBR.x)continue;MASK[k]=M.BRIDGE;if(DECK)DECK[k]=y;n++;}
    if(!DECK)ob(NX,BBR.x+0.4,BBR.z-0.7,BBR.z+0.7,y,y-0.6);F.plank=n;for(const s of [-1,1])ob(5.9,7.8,BBR.z+s*0.72-0.04,BBR.z+s*0.72+0.04,BBR.y+1.0,BBR.y-0.4);}
  /* on the quay: the bollards, the shore cabinet, the two planters and the sign by the gangway */
  for(const [,,,qx,qz,qh] of BOLL)addObb(qx,qz,0.2,0.2,0,qh+0.5,qh-1);
  const st=(x,z,hx,hz,h)=>ob(x-hx,x+hx,z-hz,z+hz,wy+QUAY+h,wy+QUAY-1);st(-7.75,ZG+4.6,0.24,0.4,1.15);if(!Q.low){st(-8.7,ZG-1.35,0.27,0.27,0.5);st(-8.7,ZG+1.35,0.27,0.27,0.5);st(-8.95,ZG+1.95,0.06,0.32,1.25);}/* (the light version draws no planters and no sign) */
  if(ctx.CITY_CUT)ctx.CITY_CUT.push([[-19,-38],[19,-38],[19,38],[-19,38]].map(([u,v])=>W2(u,v)));/* (the city model's own copy of the boat and its berth, cut as before) */
  /* light: a warm wash on the name and the garden door, the restaurant's deck; the boat's lights on the water */
  const L=(x,y,z,c,i,r)=>{const [X_,Z_]=W2(x,z);addLight(X_,wy+y,Z_,c,i,r);};L(-8.4,3.4,18.3,0xffc890,2.4,8);L(-7.6,4.1,ZG,0xffd8a8,2.0,7);L(11.1,2.7,-5.4,0xffc070,2.0,9);
  {const [x,z]=W2(0,0.24);addHalo(x,wy+17.4,z,0.7,'#fff2d8',0.42);}
  for(const [sx,lz] of [[1,-22],[1,2],[1,9],[1,19],[-1,-21],[-1,23],[2.7,-10],[2.7,-3]]){const [x,z]=W2(sx*7.2,lz);addStreak(x,z,1.1,10,0xffcc88,0.3,-1,wy+0.02);}
  TERR.anchor=A0;}

// ---------------------------------------------------------------- shared uniforms
const NIGHT={value:new THREE.Vector4(0,0,1,0)};/* x windows on (TOD.winK), y lamps on (TOD.lampK), z alive, w day */
const STEAM={value:new THREE.Vector4(0.5,0,0,0)};/* x strength */
const SNOW={value:0},WAKE={value:0};
const key=(m,k)=>{m.customProgramCacheKey=()=>'bota5|'+k;return m;};

// ---------------------------------------------------------------- the body
function bodyMat(tx,two){const m=new THREE.MeshLambertMaterial({vertexColors:true,side:two?THREE.DoubleSide:THREE.FrontSide});m.name='bota_body';const full=!!tx.det;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uNight:NIGHT,uBSnow:SNOW,tWear:{value:tx.wear}});if(full)Object.assign(sh.uniforms,{tDet:{value:tx.det},tNightL:{value:tx.night}});
    sh.vertexShader='attribute vec4 det;varying vec2 vAU,vDU;varying vec4 vDT;varying vec3 vTu,vTv;varying float vUpY;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vAU=uv;vDT=det;vUpY=normal.y;/* the detail runs along u, planks side by side along v; which way that lies on this face is baked with it */
      {float a=det.y;vec3 tu=(a<1.5)?vec3(0.0,0.0,1.0):(a<3.5)?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0);vec3 tv=(a<0.5)?vec3(1.0,0.0,0.0):(a<2.5)?vec3(0.0,1.0,0.0):(a<4.5)?vec3(0.0,0.0,1.0):vec3(1.0,0.0,0.0);
       vDU=vec2(dot(position,tu)*0.25,dot(position,tv)*0.5);vTu=normalMatrix*tu;vTv=normalMatrix*tv;}`);
    let f=(full?'uniform highp sampler2DArray tDet;uniform sampler2D tNightL;\n':'')+'uniform sampler2D tWear;uniform vec4 uNight;uniform float uBSnow;varying vec2 vAU,vDU;varying vec4 vDT;varying vec3 vTu,vTv;varying float vUpY;\n'+sh.fragmentShader;
    f=f.replace('#include <color_fragment>',`diffuseColor.rgb*=vColor.rgb;float bPic=step(1.0e-5,vAU.x+vAU.y);
      ${full?'float bOn=step(0.5,vDT.x);vec4 bDt=texture(tDet,vec3(vDU,max(vDT.x-1.0,0.0)));diffuseColor.rgb*=mix(1.0,bDt.b*2.0,bOn);':''}
      diffuseColor.rgb*=mix(vec3(1.0),texture2D(tWear,vAU).rgb*2.0,bPic);/* (stored at half, so it can lighten: dried salt, rust on dark steel) */
      {float sn=uBSnow*smoothstep(0.55,0.9,vUpY)*(abs(vDT.x-1.0)<0.5?0.18:0.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.9,0.93,0.97),sn);}`);
    f=f.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      ${two?'normal=normalize(vNormal);':''}${full?'normal=normalize(normal+(vTu*(bDt.r-0.5)+vTv*(bDt.g-0.5))*(bOn*0.9));':''}`);
    f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vDT.z/255.0;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vDT.w/255.0*0.8;');/* (only the real-material twin has these) */
    f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(${full?'texture2D(tNightL,vAU).rgb*bPic+':''}vec3(1.0,0.78,0.52)*vColor.a)*uNight.y*1.35;/* the light its own windows, lamps and pools throw on it at night, baked */`);
    sh.fragmentShader=f;};
  return key(m,'body'+(two?2:1)+(full?'f':'l'));}

// ---------------------------------------------------------------- the glass that looks into rooms
function litMat(X){const m=new THREE.MeshLambertMaterial({color:0xffffff});m.name='bota_lit';const n=Math.max(1,X.rooms.length),V3=THREE.Vector3;
  const U={uRC:{value:X.rooms.map(r=>new V3(...r.c))},uRH:{value:X.rooms.map(r=>new V3(...r.h))},uRK:{value:X.rooms.map(r=>new V3(r.core[0],r.core[1],r.warm))}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uNight:NIGHT,uTime,uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z});
    sh.vertexShader='attribute vec4 lk;attribute vec4 lrgb;varying vec4 vLK;varying vec3 vLC,vBP,vBD,vBN,vXu,vXv;varying vec2 vLU;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vLK=lk;vLC=lrgb.rgb;vLU=uv;vBP=position;vBN=normal;mat3 bR=mat3(modelMatrix);vBD=((modelMatrix*vec4(position,1.0)).xyz-cameraPosition)*bR;/* (the look's direction in the boat's own frame) */
      vec3 bu=normalize(cross(vec3(0.0,1.0,0.0),normal)+vec3(1e-5,0.0,0.0));vXu=normalMatrix*bu;vXv=normalMatrix*cross(normal,bu);`);
    sh.fragmentShader=`uniform vec4 uNight;uniform float uTime;uniform vec3 uSkyH,uSkyZ,uRC[${n}],uRH[${n}],uRK[${n}];varying vec4 vLK;varying vec3 vLC,vBP,vBD,vBN,vXu,vXv;varying vec2 vLU;
      float lh(float n){return fract(sin(n*91.345)*47453.5);}
      vec3 lSky(vec3 r){return r.y>0.0?mix(uSkyH,uSkyZ,smoothstep(0.0,0.7,r.y)):uSkyH*mix(0.75,0.28,smoothstep(0.0,-0.35,r.y));}/* what the pane mirrors: the hour's sky above, the river below */
      /* a room of its true size: where the look lands (floor, ceiling, slatted core, the far panes) and how that is lit; w: 1 on the far glass */
      vec4 lRoom(int i,vec3 o,vec3 d,float seed){vec3 c=uRC[i],h=uRH[i],k=uRK[i],p=o-c;vec3 id=1.0/(d+vec3(1e-5)*(step(vec3(0.0),d)*2.0-1.0));
        vec3 tb=(sign(d)*h-p)*id;float t=min(tb.x,min(tb.y,tb.z));int f=t==tb.y?(d.y>0.0?1:0):(t==tb.x?2:3);
        if(k.x>0.05){vec2 a=(-vec2(k.x,k.y)-p.xz)*id.xz,b=(vec2(k.x,k.y)-p.xz)*id.xz,lo=min(a,b),hi=max(a,b);float t0=max(lo.x,lo.y),t1=min(hi.x,hi.y);if(t0>0.0&&t0<t1&&t0<t){t=t0;f=lo.x>lo.y?4:5;}}
        vec3 q=p+d*t;float y=(q.y+h.y)/(2.0*h.y);vec3 W=vec3(1.0,0.80,0.55);
        if(f==1){vec2 g=fract(q.xz/vec2(1.45,1.8))-0.5;float s=1.0-smoothstep(0.03,0.11,length(g));return vec4(vec3(0.62,0.50,0.36)*0.62+W*s*2.6,0.0);}
        if(f==0){vec2 g=fract(q.xz/vec2(1.45,1.8))-0.5;float s=exp(-dot(g,g)*9.0);float pl=0.86+0.14*step(0.08,fract(q.x*7.0));float m1=smoothstep(0.42,0.36,abs(fract(q.z/2.6)-0.5)*2.6/1.5)*smoothstep(0.95,0.85,abs(abs(q.x)-h.x*0.62)/0.42);/* (day beds along the glass) */
          return vec4(mix(vec3(0.42,0.27,0.16)*pl,vec3(0.86,0.80,0.70),m1)*(0.22+0.75*s),0.0);}
        if(f>=4){float a=f==4?q.z:q.x;float sl=0.62+0.38*smoothstep(0.10,0.24,abs(fract(a*5.0)-0.5)*2.0);float cell=floor(a/2.4),ga=(fract(a/2.4)-0.5)*2.4;float wsh=exp(-ga*ga*1.6)*smoothstep(0.1,1.0,y);float nic=step(0.45,lh(cell+3.0))*step(abs(ga),0.62)*step(0.24,y)*step(y,0.74);
          vec3 w=vec3(0.66,0.42,0.24)*sl*(0.24+0.95*wsh)+W*0.9*exp(-pow((y-0.93)*22.0,2.0))*0.5;w=mix(w,mix(vec3(0.16,0.10,0.07),vec3(0.95,0.72,0.42),step(0.5,fract(y*9.0))*0.5+0.2),nic*0.65);/* (shelves of towels in lit niches) */
          w*=0.55+0.45*smoothstep(0.0,0.2,y);return vec4(w,0.0);}
        float a=f==2?q.z:q.x;float mu=smoothstep(0.03,0.05,abs(fract(a/1.36)-0.5)*1.36-0.60);return vec4(mix(vec3(0.30,0.205,0.12)*(0.55+0.45*y),vec3(0.05,0.04,0.035),mu),1.0-mu);}
      `+sh.fragmentShader.replace('#include <color_fragment>',`
      float kd=floor(vLK.x*10.0+0.5),lOnW=uNight.x,lOnL=uNight.y,lDay=uNight.w,lSeed=vLK.w;vec3 lE=vec3(0.0),lN=vec3(0.0,0.0,1.0),lD=normalize(vBD),lNb=normalize(vBN);diffuseColor.rgb=vec3(0.0);
      vec3 lU=normalize(cross(vec3(0.0,1.0,0.0),lNb)+vec3(1e-5,0.0,0.0)),lV=cross(lNb,lU);vec3 lT=vec3(dot(lD,lU),dot(lD,lV),min(dot(lD,lNb),-0.06));vec3 lR=reflect(lD,lNb);float lF=0.045+0.955*pow(1.0-clamp(-lT.z,0.0,1.0),5.0);
      if(kd==1.0){/* a porthole: a steel ring with its bolts, the hole through the plate, the glass set deep, a cabin behind */
        float r=vLK.z,d=length(vLU),aa=fwidth(d)+1e-4,rw=0.048;vec2 e=vLU/max(d,1e-4);float far=smoothstep(0.18,0.55,aa/r);
        vec2 sl=lT.xy/-lT.z;vec2 g=vLU+sl*0.11;float dg=length(g);float an=atan(e.y,e.x);
        float ring=smoothstep(r-aa,r+aa*0.5,d);float bv=(d-(r+rw*0.5))/(rw*0.5);
        float bolt=0.0;if(r>0.15){float nb=floor(r*32.0);float ab=(fract(an/6.2832*nb)-0.5)*6.2832/nb*(r+0.026);bolt=1.0-smoothstep(0.004,0.0065+aa,length(vec2(ab,d-(r+0.026))));}
        float br=1.0;if(uNight.z>0.5){float cr=0.5+0.5*sin((vLK.y*2.0-uTime*0.075+0.05*lh(lSeed*3.0))*6.2832);br=0.30+0.74*cr*cr*(3.0-2.0*cr);}/* the breath: two soft crests of light walk from one end of the hull to the other, 13 s from one to the next (Alive; 2026-12-24: it was too faint to see) */
        float dark=step(0.80,lh(lSeed*77.0+vLK.y));float lvl=lOnW*(1.0-dark*0.88)*br;
        /* the cabin: a wall 1.7 m in, a lamp somewhere on it, a bunk line, half of them with a blind */
        vec2 w=g+sl*1.7*(1.0-0.55*far);float lx=lh(lSeed*13.0)-0.5;float gl=exp(-dot(w-vec2(lx,0.35),w-vec2(lx,0.35))*1.3);float wall=0.42+0.75*gl;wall*=mix(1.0,0.45,smoothstep(-0.30,-0.36,w.y));wall*=0.90+0.10*step(0.12,fract(w.x*4.0));
        float bl=step(0.72,lh(lSeed*31.0));float bly=mix(1.0,step(g.y,r*(0.1+0.6*lh(lSeed*5.0)))*0.9+0.42,bl);wall=mix(wall*bly,0.78,far);
        vec3 in_=vLC*wall*(lvl*1.45+0.17*lDay*(1.0-lOnW));float vig=1.0-smoothstep(r*0.80,r,dg)*0.55*(1.0-far);
        vec3 glass=in_*(1.0-lF)*vig+lSky(lR)*(lF+0.10+0.10*far)*(0.35+0.65*lDay);
        /* the sleeve: lit from the room at night, from the sky on its lower lip by day */
        float slv=smoothstep(r-aa,r+aa,dg)*(1.0-far);float lip=clamp(-normalize(g+1e-4).y*0.5+0.5,0.0,1.0);
        diffuseColor.rgb=mix(vec3(0.0),vec3(0.30,0.32,0.34)*(0.25+0.6*lip),slv*(1.0-ring));lE=mix(glass,vLC*0.42*lvl,slv);
        vec3 rc=mix(mix(vec3(0.30,0.32,0.335),vec3(0.22,0.24,0.255),far),vec3(0.30,0.22,0.16),step(0.93,lh(lSeed*3.0+floor(an*2.0)))*0.5);rc*=1.0-0.35*smoothstep(0.35,1.0,abs(bv))+bolt*0.18;rc*=0.75+0.25*smoothstep(0.0,0.3,abs(d-(r+0.026))/0.026+0.3);
        diffuseColor.rgb=mix(diffuseColor.rgb,rc,ring);lE*=1.0-ring;lN=vec3(e*bv*0.75*ring*(1.0-bolt*0.6),1.0);}
      else if(kd==0.0){/* a window: the room behind it, a curtain on some, the hour's sky in the glass */
        int ri=int(vLK.z*10.0+0.5);vec4 rm=vec4(0.0);
        ${X.rooms.map((r,i)=>`if(ri==${i})rm=lRoom(${i},vBP,lD,lSeed);`).join('')}
        vec3 in_=rm.rgb*mix(vec3(1.0),vLC*1.25,0.6)*(lOnW*1.25+0.30*lDay*(1.0-lOnW))+lSky(lD)*rm.w*0.75;
        vec2 cw=vLU+lT.xy/-lT.z*0.10;float cu=step(0.70,lSeed)*smoothstep(0.02,0.0,(lSeed>0.85?cw.x:-cw.x)+0.05+0.30*lh(lSeed*9.0));float fo=0.80+0.20*sin(cw.x*62.0+sin(cw.x*17.0)*2.0);in_=mix(in_,in_*0.35+vec3(0.90,0.80,0.66)*fo*(lOnW*0.62+0.24*lDay),cu*0.85);
        lE=in_*(1.0-lF)*0.96+lSky(lR)*lF;}
      else if(kd==2.0||kd==3.0||kd==4.0){float on=kd==4.0?max(lOnL,0.25):lOnL;lE=vLC*(on*(kd==3.0?1.9:1.6)+0.10*lDay);diffuseColor.rgb=vLC*0.5*(1.0-on);}
      else if(kd==5.0){/* a sauna: cedar benches one over the other, the stove's glow low on one side */
        vec2 w=vLU+lT.xy/-lT.z*1.5;float be=smoothstep(0.02,0.0,abs(w.y-0.46)-0.05)+smoothstep(0.02,0.0,abs(w.y-0.95)-0.05);float bd=0.72+0.28*step(0.10,fract(w.y*8.5));float st=exp(-dot(w-vec2(0.55,0.35),w-vec2(0.55,0.35))*3.2),lp=exp(-dot(w-vec2(-0.5,1.6),w-vec2(-0.5,1.6))*1.6);
        vec3 in_=vec3(0.78,0.45,0.22)*bd*(1.0+be*0.55)*(0.22+0.95*lp)+vec3(1.4,0.42,0.10)*st*(0.9+0.1*sin(uTime*7.0+sin(uTime*3.1)*2.0));lE=in_*mix(vec3(1.0,0.86,0.70),vLC*1.25,lOnW)*(lOnW*0.95+0.50)*(1.0-lF)+lSky(lR)*lF;}
      else{/* a glazed door: the hall behind it, a desk, three hanging lamps */
        vec2 w=vLU+lT.xy/-lT.z*2.6;float sl=0.70+0.30*step(0.16,fract(w.x*4.5));float dk=step(w.y,0.95)*step(abs(w.x),1.5);float l3=0.0;for(int i=-1;i<2;i++){vec2 q=w-vec2(float(i)*0.75,1.75);l3+=exp(-dot(q,q)*60.0)*1.6+exp(-dot(q,q)*2.2)*0.34;}
        vec3 in_=mix(vec3(0.62,0.43,0.27)*sl,vec3(0.30,0.24,0.20),dk*0.8)*(0.30+l3)+vec3(1.0,0.82,0.55)*max(l3-0.9,0.0);in_*=mix(1.0,0.5,step(w.y,0.0));lE=in_*vLC*(lOnW*1.15+0.40*lDay*(1.0-lOnW))*(1.0-lF)+lSky(lR)*lF;}`)
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(normal+vXu*lN.x+vXv*lN.y);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lE;');};
  return key(m,'lit'+n);}

// ---------------------------------------------------------------- the pools: looked into, not looked at
function waterMat(X){const m=new THREE.MeshBasicMaterial({color:0xffffff});m.name='bota_water';const n=Math.max(1,X.pools.length);
  const U={uPl:{value:X.pools.map(p=>new THREE.Vector4(p.h[0],p.h[1],p.h[2],p.round))},uPt:{value:X.pools.map(p=>p.temp)}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uNight:NIGHT,uTime,uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z,uSunD:{value:TOD.sun}});
    sh.vertexShader='attribute vec4 pidx;varying vec2 vWU;varying vec3 vWD,vWW;varying float vPI;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWU=uv;vPI=pidx.x;vWW=(modelMatrix*vec4(position,1.0)).xyz-cameraPosition;vWD=vWW*mat3(modelMatrix);');
    sh.fragmentShader=`uniform vec4 uNight,uPl[${n}];uniform float uTime,uPt[${n}];uniform vec3 uSkyH,uSkyZ,uSunD;varying vec2 vWU;varying vec3 vWD,vWW;varying float vPI;
      float cau(vec2 p,float t){vec2 q=p*2.3;float a=0.0;for(int i=0;i<3;i++){float f=float(i);q+=vec2(sin(q.y*1.3+t*(0.7+f*0.2)+f),cos(q.x*1.4-t*(0.6+f*0.15)+f*2.0))*0.75;a+=1.0/(0.35+4.5*abs(sin(q.x+f)*sin(q.y-f*0.7)));}return a/3.0;}/* the net of light the ripples throw on the floor */
      float tileK(vec2 p){vec2 w=fwidth(p)*20.0+0.02;vec2 g=abs(fract(p*20.0)-0.5);vec2 l=smoothstep(0.5-0.07-w,0.5-0.07+w,g);return 1.0-max(l.x,l.y)*0.35*(1.0-smoothstep(0.3,1.2,max(w.x,w.y)));}
      `+sh.fragmentShader.replace('#include <color_fragment>',`{
      int i=int(vPI+0.5);vec4 P=vec4(1.0);float T=0.0;for(int j=0;j<${n};j++)if(j==i){P=uPl[j];T=uPt[j];}float t=uTime,al=1.0;vec2 p=vWU;vec3 d=normalize(vWD);
      /* the skin of the water: a slow swell, small ripples, and where it is hot the jets' boil */
      vec2 n=vec2(cos(p.x*3.1+t*0.9+sin(p.y*2.3-t*0.5)),cos(p.y*3.7-t*0.8+sin(p.x*2.9+t*0.6)))*0.020+vec2(cos(p.x*11.0+t*2.1+p.y*4.0),cos(p.y*12.5-t*2.4+p.x*5.0))*0.012;
      float hot=step(0.9,T);n+=vec2(cos(p.x*23.0+t*5.1+sin(p.y*19.0+t*3.0)*2.0),cos(p.y*25.0-t*4.7+sin(p.x*21.0-t*3.3)*2.0))*0.03*hot;
      vec3 N=normalize(vec3(n.x,1.0,n.y));float cv=clamp(-dot(d,N),0.02,1.0);float F=0.02+0.98*pow(1.0-cv,5.0);vec3 r=refract(d,N,0.75);r.y=min(r.y,-0.05);
      /* down through it: past a bench 42 cm wide and 45 cm under, to the wall or the floor */
      float dp=P.z,bw=min(0.42,P.x*0.36);vec3 o=vec3(p.x,0.0,p.y);float tt;vec3 q;float side=0.0;vec2 hb=P.xy-bw;vec2 qb=o.xz+r.xz*(0.45/-r.y);
      if(P.w>0.5){float R=P.x,a=dot(r.xz,r.xz),b=dot(o.xz,r.xz);bool in_=length(qb)<R-bw;float Rr=in_?R-bw:R,c=dot(o.xz,o.xz)-Rr*Rr;float tw=a>1e-6?(-b+sqrt(max(0.0,b*b-a*c)))/a:99.0;float tf=(in_?dp:0.45)/-r.y;tt=min(tw,tf);side=step(tw,tf);}
      else{bool in_=abs(qb.x)<hb.x&&abs(qb.y)<hb.y;vec2 H=in_?hb:P.xy;vec2 tw2=(sign(r.xz)*H-o.xz)/(r.xz+vec2(1e-5));float tw=min(tw2.x,tw2.y),tf=(in_?dp:0.45)/-r.y;tt=min(tw,tf);side=tw<tf?(tw2.x<tw2.y?1.0:2.0):0.0;}
      q=o+r*max(tt,0.0);vec2 tu=side<0.5?q.xz:(P.w>0.5?vec2(atan(q.z,q.x)*P.x,q.y):side<1.5?q.zy:q.xy);
      vec3 tile=mix(vec3(0.44,0.88,0.87),vec3(0.22,0.70,0.73),fract(sin(dot(floor(tu*20.0),vec2(12.9,78.2)))*43758.5)*0.55)*tileK(tu);if(T<0.1)tile*=vec3(0.62,0.70,0.80);
      float c=cau(q.xz+q.y*0.4,t*1.3);vec3 ab=exp(-vec3(1.55,0.17,0.15)*(tt+max(0.0,-q.y)*0.6+0.25));
      float dk=uNight.w,nt=uNight.y;float lit=0.34+0.36*(side<0.5?1.0:0.62)+0.42*c*(side<0.5?1.0:0.5);
      vec3 day=tile*ab*lit*(uSkyZ*0.35+vec3(0.86,0.84,0.78))*(0.10+0.95*dk);
      /* the lamps under water at night: along both long sides, or two across a tub */
      vec3 ng=vec3(0.0);float L0=0.0;for(int j=0;j<4;j++){float f=float(j);vec3 l=P.w>0.5?vec3((f<1.5?-1.0:1.0)*(P.x-0.05)*(mod(f,2.0)<0.5?1.0:0.0),-0.3,(f<1.5?-1.0:1.0)*(P.x-0.05)*(mod(f,2.0)<0.5?0.0:1.0)):vec3((f<1.5?-1.0:1.0)*(P.x-0.03),-0.34,(mod(f,2.0)-0.5)*P.y*1.05);vec3 v=q-l;L0+=0.30/(0.10+dot(v,v));}
      ng=tile*(0.22+L0*0.62)*(0.75+0.35*c)*exp(-vec3(0.55,0.10,0.09)*tt)*vec3(0.42,1.0,1.02);
      vec3 col=mix(day,ng*1.05+day*0.25,nt);
      /* bubbles where the jets are, a dark wet line at the rim, the sky lying on it, the sun's sparks */
      if(hot>0.5){vec2 fq=p*26.0+vec2(sin(p.y*5.0+t*1.7),cos(p.x*5.0-t*1.5))*1.6;vec2 fi=floor(fq);float fr=fract(sin(dot(fi,vec2(41.3,17.9)))*4371.7),fd=length(fract(fq)-0.5);float bub=smoothstep(0.42,0.18,fd)*step(0.62,fract(fr+t*0.7));float jet=0.5+0.5*sin(p.x*2.1+t*0.5)*sin(p.y*2.3-t*0.4);col=mix(col,vec3(0.80,0.96,0.95)*(0.30+0.70*max(dk,nt*0.8)),bub*0.30*jet*(1.0-smoothstep(0.02,0.06,fwidth(p.x))));}
      float rim=P.w>0.5?P.x-length(p):min(P.x-abs(p.x),P.y-abs(p.y));col*=0.72+0.28*smoothstep(0.0,0.05,rim);
      vec3 rf=reflect(d,N);vec3 sk=mix(uSkyH,uSkyZ,smoothstep(0.0,0.8,rf.y));vec3 wr=reflect(normalize(vWW),normalize(vec3(N.x,N.y*1.2,N.z)));col=mix(col*vec3(0.74,1.08,1.08),sk,F*0.50)+vec3(1.0,0.93,0.8)*pow(max(0.0,dot(wr,normalize(uSunD))),260.0)*dk*1.6;
      diffuseColor.rgb=col;}`);};
  return key(m,'water'+n);}

// ---------------------------------------------------------------- the thin glass of the rails, wet marks and wet feet
function clearMat(){const m=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:THREE.DoubleSide});m.name='bota_clear';m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-2;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uNight:NIGHT,uTime,uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z});
    sh.vertexShader='attribute vec4 lk;varying vec4 vLK;varying vec2 vCU;varying vec3 vCD,vCN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLK=lk;vCU=uv;vCD=((modelMatrix*vec4(position,1.0)).xyz-cameraPosition);vCN=mat3(modelMatrix)*normal;');
    sh.fragmentShader='uniform vec4 uNight;uniform float uTime;uniform vec3 uSkyH,uSkyZ;varying vec4 vLK;varying vec2 vCU;varying vec3 vCD,vCN;\n'+sh.fragmentShader.replace('#include <color_fragment>',`{
      float kd=floor(vLK.x*10.0+0.5),dk=uNight.w;vec3 d=normalize(vCD),N=normalize(vCN);float c=abs(dot(d,N));vec3 r=reflect(d,dot(d,N)>0.0?-N:N);vec3 sk=r.y>0.0?mix(uSkyH,uSkyZ,smoothstep(0.0,0.7,r.y)):uSkyH*0.45;
      if(kd<0.5){/* a pane: nearly nothing face on, the sky in it from the side, a green edge on top, a few dried drops low down */
        float F=0.04+0.96*pow(1.0-c,5.0);float ed=smoothstep(0.972,0.985,vCU.y);float sp=smoothstep(0.80,0.97,sin(vCU.x*47.0+vLK.z*40.0+sin(vCU.y*31.0)*2.0)*sin(vCU.y*53.0+vCU.x*13.0))*smoothstep(0.6,0.0,vCU.y);
        diffuseColor=vec4(mix(sk,vec3(0.55,0.78,0.72)*(0.25+0.6*dk),ed*0.7),clamp(F*0.75+0.018+sp*0.05+ed*0.30,0.0,0.85));}
      else if(kd<1.5){/* wet feet: each print comes as the walker passes and dries within a minute (Alive) */
        float tr=vLK.z,cy=70.0,tt=fract(uTime/cy+tr*3.7)*cy,a=tt-vLK.y*7.0;float k=smoothstep(0.0,0.15,a)*(1.0-smoothstep(12.0,46.0,a+vLK.y*3.0));vec2 p=vCU;
        float s=length((p-vec2(0.05-0.12*smoothstep(-0.4,0.3,p.y),-0.62))*vec2(2.3,2.9)),b=length((p-vec2(-0.08,0.22))*vec2(1.75,2.2)),br=length((p-vec2(0.28,-0.2))*vec2(4.5,1.7));float f=1.0-smoothstep(0.82,1.0,min(s,min(b,br)));
        for(int i=0;i<5;i++){float q=float(i);vec2 tp=vec2(-0.52+q*0.24,0.80-q*q*0.032+q*0.02);f=max(f,1.0-smoothstep(0.7,1.0,length((p-tp)*vec2(9.5-q*-0.6,8.0+q))));}
        diffuseColor=vec4(mix(vec3(0.10,0.07,0.05),sk,0.22),f*k*0.52*uNight.z);}
      else{float an=atan(vCU.y,vCU.x),e=length(vCU)+0.10*sin(an*3.0+vLK.z*20.0)+0.06*sin(an*7.0+vLK.z*50.0);float k=1.0-smoothstep(0.62,0.84,e);float F=0.03+0.97*pow(1.0-c,5.0);diffuseColor=vec4(mix(vec3(0.09,0.065,0.05),sk,clamp(0.12+F,0.0,1.0)),k*(0.34+0.4*F));}}`);};
  return key(m,'clear');}

/* (2026-12-24, Step 3 Bota Bota on Opus 5.6, the steam again: "soft, thin and rising, fading where it meets the boat and the camera, never a block").
   Thin ribbons that stand up out of the water and curl, over a little low mist, no more wide flat cards. Every card is nothing at all along its four
   edges, so its outline can never show; and the steam is thinned three more ways: near the water it starts from nothing, past the pool's own rim it is
   gone (before it could cut into a wall, a planter or a railing), and within a couple of metres of the camera it clears */
function steamMat(){const U=THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);Object.assign(U,{uTime,uWind,uSteam:STEAM,uNight:NIGHT,uCol:{value:new THREE.Color(0.9,0.92,0.94)}});
  const m=new THREE.ShaderMaterial({uniforms:U,fog:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`attribute vec3 aC;attribute vec4 aR;attribute vec2 aQ;uniform float uTime;uniform vec4 uWind,uSteam,uNight;varying vec2 vQ;varying vec4 vA;varying vec3 vF;
      #include <fog_pars_vertex>
      void main(){float sd=aR.x,rad=aR.y,heat=aR.z,ty=aR.w;float sp=(ty<0.5?0.055:ty<1.5?0.10:0.13)*(0.8+0.4*fract(sd*5.17));float t=fract(uTime*sp+sd);
        float a=sd*43.7,r=ty>1.5?0.0:rad*sqrt(fract(sd*7.31))*0.78;vec4 c0=modelMatrix*vec4(aC,1.0);vec3 wc=c0.xyz+mat3(modelMatrix)*vec3(cos(a)*r,0.0,sin(a)*r);
        /* half width and height of the card, and how far it has climbed: 0 low mist, 1 a ribbon (Alive), 2 the sauna's smoke */
        float W=ty<0.5?mix(0.34,0.62,t):ty<1.5?mix(0.13,0.40,t):mix(0.09,0.42,t),H=ty<0.5?mix(0.10,0.24,t):ty<1.5?mix(0.24,0.62,t):mix(0.22,0.66,t);
        float up=(ty<0.5?t*0.16:ty<1.5?t*0.95:t*2.3)+(aQ.y+1.0)*H;vec2 lean=uWind.xy*(0.10+0.42*uWind.z)*up*(ty<0.5?0.3:0.55+0.35*up);/* (it leans more the higher it gets) */
        vec3 rt=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));wc+=rt*aQ.x*W+vec3(lean.x,up,lean.y);
        vec4 mvPosition=viewMatrix*vec4(wc,1.0);
        float life=smoothstep(0.0,0.30,t)*(1.0-smoothstep(0.45,1.0,t));
        float k=ty<0.5?uSteam.x*heat*0.36:ty<1.5?uSteam.x*(0.45+0.55*heat)*uNight.z*0.98:(0.35+0.65*uSteam.x)*uNight.z*0.42;
        vA=vec4(life*k,t,sd*37.0,ty);vQ=aQ;vF=vec3(up,ty>1.5?0.0:length(wc.xz-c0.xz-lean*0.7)/rad,-mvPosition.z);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform vec3 uCol;uniform vec4 uNight;uniform float uTime;varying vec2 vQ;varying vec4 vA;varying vec3 vF;
      #include <fog_pars_fragment>
      float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 e=1.0-vQ*vQ;float win=e.x*e.x*e.y*e.y;/* (zero, and flat, along every edge) */float rib=step(0.5,vA.w),y=vQ.y*0.5+0.5;
        float bend=(sin(vQ.y*2.2+vA.z+uTime*0.55)*0.26+sin(vQ.y*4.7-vA.z*1.7+uTime*0.8)*0.10)*(0.25+0.75*y)*rib;float x=(vQ.x-bend)*mix(1.0,2.5-0.9*vA.y,rib);
        vec2 q=vec2(vQ.x*1.5-bend*2.0,vQ.y*1.1-uTime*0.32)+vA.z;float n=n2(q)*0.62+n2(q*2.4+3.1)*0.38;
        float a=vA.x*win*exp(-x*x*1.6)*mix(0.35,1.0,smoothstep(0.25,0.78,n));
        a*=smoothstep(0.0,0.26,vF.x)*(1.0-smoothstep(0.80,1.30,vF.y))*smoothstep(0.9,3.0,vF.z);
        if(a<0.004)discard;
        vec3 c=mix(uCol,vec3(0.13,0.145,0.17),uNight.y*smoothstep(0.25,1.5,vF.x)*0.8);/* (lit from below by the pool at night, only near the water) */
        gl_FragColor=vec4(c,min(a,0.34));
        #include <fog_fragment>
      }`});m.name='bota_steam';return m;}
function animMat(){const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});m.name='bota_anim';
  m.userData.U={uFlag:{value:new THREE.Vector4(0,0,0,0)}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,m.userData.U,{uTime,uWind,uNight:NIGHT,uWake:WAKE});
    sh.vertexShader='attribute vec2 aw;uniform vec4 uFlag,uWind,uNight;uniform float uTime,uWake;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      if(aw.x>0.5&&aw.x<1.5){/* the flag: turned downwind round the mast, the cloth waving with the shared wind (Alive), else hanging still */
        vec2 d=transformed.xz-uFlag.xy;float fk=aw.y,al=uNight.z,wk=0.4+1.2*uWind.z;float c=cos(uFlag.z),s=sin(uFlag.z);
        d=mix(d*vec2(0.35,1.0),vec2(d.x*c+d.y*s,-d.x*s+d.y*c),al);vec2 nrm=mix(vec2(0.0,1.0),vec2(s,c),al);
        float w=sin(length(d)*2.6-uWind.w+transformed.y*0.8)*0.16*fk*wk*al;transformed.xz=uFlag.xy+d+nrm*w;transformed.y-=fk*fk*mix(0.85,0.12*(1.5-uWind.z),al);}
      else if(aw.x>1.5){/* the robes: hanging from their hooks, swaying together, more when a wake comes through (Alive) */
        float wv=0.02+0.05*uWind.z+0.42*uWake;float sw=sin(uTime*(1.35+0.5*uWake)-aw.x*0.62)*wv*aw.y*uNight.z;transformed.x+=sw*0.30;transformed.z+=abs(sw)*0.55+sw*0.45;transformed.y+=(abs(sw)*0.10+sw*sw*0.45)*aw.y;}/* (one after the other along the rack, so a wake is seen to run through them) */`);
    sh.fragmentShader='uniform vec4 uNight;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.0,0.78,0.52)*0.22*uNight.y;');};
  return key(m,'anim');}

// ---------------------------------------------------------------- small code geometry: the steam's quads, the flag, the robes
function steamGeo(marks){const C=[],R=[],Qd=[],P=[],I=[];let n=0;const put=(x,y,z,sd,rad,heat,ty)=>{for(const [qx,qy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){C.push(x,y,z);P.push(x,y,z);R.push(sd,rad,heat,ty);Qd.push(qx,qy);}I.push(n,n+1,n+2,n,n+2,n+3);n+=4;};
  let s=31957;const rnd=()=>(s=(s*9301+49297)%233280)/233280;/* (2026-12-24: it used to feed itself its own fraction and gave nearly the same number every time: a pool's puffs all stood in one spot, the grey block) */
  for(const k in marks){const m=marks[k];if(k.startsWith('MK_STEAM')){const heat=m.yaw>0.01?m.yaw:1,big=m.s/1.3,nm=Math.round((Q.low?2:3)+big*2*heat),np=Math.round((Q.low?4:13)*(0.4+0.6*heat)*big);
      for(let i=0;i<nm;i++)put(m.p.x,m.p.y+0.02,m.p.z,rnd(),m.s,heat,0);for(let i=0;i<np;i++)put(m.p.x,m.p.y+0.02,m.p.z,rnd(),m.s,heat,1);}
    else if(k.startsWith('MK_CHIM')&&!Q.low)for(let i=0;i<5;i++)put(m.p.x,m.p.y,m.p.z,rnd(),0.05,1,2);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(R,4));g.setAttribute('aQ',new THREE.Float32BufferAttribute(Qd,2));g.setIndex(I);
  g.computeBoundingSphere();g.boundingSphere.radius+=6;return g;}
function animGeo(marks){const P=[],Nn=[],Cc=[],A=[];const c=new THREE.Color();
  const tri=(a,b,d,col,k)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;for(const v of [a,b,d]){P.push(v[0],v[1],v[2]);Cc.push(col.r,col.g,col.b);A.push(k,v[3]);const n=v[4];if(n)Nn.push(n[0],n[1],n[2]);else Nn.push(nx/l,ny/l,nz/l);}};
  const quad=(a,b,d,e,col,k)=>{tri(a,b,d,col,k);tri(a,d,e,col,k);};
  /* the flag: a plain pennant of the spa's own (imagined) colours, teal with a white band, on the mast */
  const f=marks.MK_FLAG;if(f){const x0=f.p.x,y0=f.p.y,z0=f.p.z,FW=1.35,FH=0.78,NX=12,NY=4;
    for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){const u0=i/NX,u1=(i+1)/NX,v0=j/NY,v1=(j+1)/NY;c.set((j===1||j===2)&&i>2?0xf2f0ea:0x1f8a8c);const V=(u,v)=>[x0+u*FW,y0-v*FH,z0,u];quad(V(u0,v0),V(u1,v0),V(u1,v1),V(u0,v1),c,1);}}
  /* six robes on numbered hooks: a collar, soft shoulders, loose sleeves, a tied belt, the hem in folds */
  const r=marks.MK_ROBES;if(r){const rows=[[0,0.055,0.045],[-0.05,0.10,0.055],[-0.11,0.175,0.07],[-0.30,0.17,0.075],[-0.52,0.13,0.065],[-0.60,0.15,0.075],[-0.85,0.185,0.09],[-1.08,0.205,0.095]],NS=14;
    for(let i=0;i<6;i++){const x=r.p.x-0.72+i*0.288,y=r.p.y,z=r.p.z+0.02;const base=[0xc9c3b6,0xbdb6a8,0xccc7bb,0x9aa39f,0xc6bfb0,0xb3ab9c][i],k=2+i*0.12;
      const V=(j,a)=>{const [dy,rx,rz]=rows[j],h=-dy/1.08,fo=1+0.16*h*h*Math.sin(a*5+i*1.7);return [x+Math.cos(a)*rx*0.72*fo,y+dy,z+Math.sin(a)*rz*fo,h,[Math.cos(a)*0.7,0.1,Math.sin(a)]];};
      for(let j=0;j<rows.length-1;j++)for(let s=0;s<NS;s++){const a0=s/NS*2*PI,a1=(s+1)/NS*2*PI;c.set(base);const sh=(j===4?0.72:1)*(0.90+0.10*Math.sin(a0*5+i*1.7+1.2))*(1-0.10*(j===0));c.multiplyScalar(sh);quad(V(j,a0),V(j+1,a0),V(j+1,a1),V(j,a1),c,k);}
      for(const sd of [-1,1])for(let s=0;s<6;s++){const a0=s/6*2*PI,a1=(s+1)/6*2*PI,T=(t,a)=>[x+sd*(0.115+0.035*t)+Math.cos(a)*(0.045+0.018*t),y-0.12-0.50*t,z+0.015+Math.sin(a)*(0.05+0.02*t),0.12+0.5*t,[Math.cos(a),0,Math.sin(a)]];c.set(base).multiplyScalar(0.94);quad(T(0,a0),T(1,a0),T(1,a1),T(0,a1),c,k);}
      c.set(base).multiplyScalar(0.86);for(const [dx,l] of [[0.012,0.34],[0.045,0.26]])quad([x+dx,y-0.55,z+0.074,0.5],[x+dx+0.022,y-0.55,z+0.074,0.5],[x+dx+0.026,y-0.55-l,z+0.085,0.8],[x+dx+0.004,y-0.55-l,z+0.085,0.8],c,k);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));g.setAttribute('aw',new THREE.Float32BufferAttribute(A,2));g.computeBoundingSphere();g.boundingSphere.radius+=1.5;return g;}

// ---------------------------------------------------------------- the maps
export const img=(url)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('no '+url));i.src=url;});
function canv(i,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,w,h);return c;}
const tex=(src)=>{const t=new THREE.Texture(src);t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;};
/* the detail sheet's grey rows (three columns: slope along, slope across, tone) become six layers of one array texture */
export function detTex(i){const s=i.width/3|0,n=i.height/s|0,x=canv(i,i.width,i.height).getContext('2d'),D=new Uint8Array(s*s*4*n);for(let l=0;l<n;l++)for(let c=0;c<3;c++){const d=x.getImageData(c*s,l*s,s,s).data,o=l*s*s*4;for(let k=0;k<s*s;k++){D[o+k*4+c]=d[k*4];if(c===0)D[o+k*4+3]=255;}}
  const t=new THREE.DataArrayTexture(D,s,s,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t;}
async function maps(){const w=await img(DIR+'_wear.jpg'+VER);if(Q.low)return {wear:tex(canv(w,512,512))};const [n,d]=await Promise.all([img(DIR+'_night.jpg'+VER),img(DIR+'_detail.jpg'+VER)]);return {wear:tex(w),night:tex(n),det:detTex(d)};}

// ---------------------------------------------------------------- the boat on the water
function place(F,gltf,tx){const G=new THREE.Group();G.name='botabota';G.position.set(F.o.cx,F.wy,F.o.cz);G.rotation.y=F.ry;const ms={},mk={},X=gltf.scene.userData;
  /* two groups: the body and its lit glass are lent to the water's mirror (waterrefl.js reflHull), the small parts never are */
  G.userData.reflHull=true;const G2=new THREE.Group();G2.name='botabota_parts';G2.position.copy(G.position);G2.rotation.copy(G.rotation);
  gltf.scene.updateMatrixWorld(true);gltf.scene.traverse(o=>{if(o.isMesh)ms[o.name]=o;else if(/^MK_/.test(o.name)){const p=new THREE.Vector3();o.getWorldPosition(p);mk[o.name]={p,s:o.userData.size||1,yaw:2*Math.atan2(o.quaternion.y,o.quaternion.w)};}});
  /* places come as whole millimetres (int16, the node's scale brings them back) and the facing folded into two bytes beside them: opened here, the rest goes to the GPU as it is */
  const geo=(o,map)=>{const s=o.geometry,g=new THREE.BufferGeometry(),p=s.attributes.position,q=s.attributes._on,n=p.count,P=new Float32Array(n*3),N=new Int8Array(n*4),k=o.scale.x;
    for(let i=0;i<n;i++){P[i*3]=p.getX(i)*k;P[i*3+1]=p.getY(i)*k;P[i*3+2]=p.getZ(i)*k;let x=q.getX(i),y=q.getY(i);const z=1-Math.abs(x)-Math.abs(y);if(z<0){const a=(1-Math.abs(y))*(x>=0?1:-1),b=(1-Math.abs(x))*(y>=0?1:-1);x=a;y=b;}const l=127/(Math.hypot(x,y,z)||1);N[i*4]=x*l;N[i*4+1]=y*l;N[i*4+2]=z*l;}
    g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));
    for(const a in s.attributes)if(a!=='position'&&a!=='_on'&&a!=='normal')g.setAttribute(map[a]===undefined?a:map[a],s.attributes[a]);g.setIndex(s.index);g.computeBoundingSphere();return g;};
  const put=(o,mat,name,map={})=>{if(!o)return null;const me=new THREE.Mesh(geo(o,map),mat);me.name=name;me.matrixAutoUpdate=false;me.updateMatrix();(/core|lit/.test(name)?G:G2).add(me);return me;};
  const b1=bodyMat(tx,false),b2=bodyMat(tx,true),D={_det:'det'};const T={rough:0.55,metal:0,env:0.6};
  BOTA.meshes.core=put(ms.BOTA_CORE,b1,'bota_core',D);if(!Q.low){BOTA.meshes.mid=put(ms.BOTA_MID,b2,'bota_mid',D);BOTA.meshes.near=put(ms.BOTA_NEAR,b2,'bota_near',D);if(twin(b1,T)&&twin(b2,T))for(const k of ['core','mid','near'])pbrMesh(BOTA.meshes[k]);}
  BOTA.meshes.lit=put(ms.BOTA_LIT,litMat(X),'bota_lit',{_lk:'lk',color:'lrgb'});BOTA.meshes.water=put(ms.BOTA_WATER,waterMat(X),'bota_water',{_pi:'pidx'});
  if(!Q.low){const c=put(ms.BOTA_CLEAR,clearMat(),'bota_clear',{_lk:'lk'});c.renderOrder=2;BOTA.meshes.clear=c;}
  {const sm=new THREE.Mesh(steamGeo(mk),steamMat());sm.name='bota_steam';sm.renderOrder=3;G2.add(sm);BOTA.meshes.steam=sm;}
  {const am=animMat();const a=new THREE.Mesh(animGeo(mk),am);a.name='bota_anim';G2.add(a);BOTA.meshes.anim=a;BOTA.animU=am.userData.U;}
  /* (2026-12-24, "Let the pool's light reach their faces and shoulders") two lamps to a basin at night (the long pool counts as two): the real one, under the water on its far side, and the glow it throws up, low over the water on the viewer's side. They follow the camera round the basin (lampsTick), as the cartoon bathers are cards that turn to it: the ones drawn mirrored take their light from below, the others from the front */
  {const A0=TERR.anchor;TERR.anchor=0;BOTA.lamps=[];for(const k in mk)if(k.startsWith('MK_STEAM'))for(const dz of k==='MK_STEAM_pool'?[-0.9,1.6]:[0]){const c=F.W3(mk[k].p.x,mk[k].p.y,mk[k].p.z+dz);for(const up of [1,0]){const L=addLight(c[0],c[1]+(up?1.15:-0.75),c[2],0xa6efe4,up?3.2:4.2,up?4.6:3.4);L.gh=up?1.15:0.3;BOTA.lamps.push({L,x:c[0],z:c[2],o:up?0.8:-0.5});}}TERR.anchor=A0;}/* (gh: how high it stands over its own deck, or the light map would measure it from the river's bed. Rank 1: the wave of street lamps at dusk, wow.js, is not for a pool) */
  scene.add(G,G2);G.updateMatrixWorld(true);G2.updateMatrixWorld(true);BOTA.g=G;BOTA.g2=G2;BOTA.marks=mk;BOTA.X=X;const bt=X.built||{};
  const off=Math.abs(F.ZG-bt.ZG)>0.3||(F.BBR&&Math.abs(F.BBR.z-bt.ZR)>0.3)||F.BOLL.length!==(bt.BOLL||[]).length||F.BOLL.some((q,i)=>Math.hypot(q[0]-bt.BOLL[i][0],q[1]-bt.BOLL[i][1])>0.4);if(off)console.warn('[bota] the map moved the doors or bollards: put these in data/blender/botabota_params.json and rebuild',JSON.stringify({ZG:F.ZG,ZR:F.BBR&&F.BBR.z,BOLL:F.BOLL.map(q=>q.slice(0,3))}),'(built for',JSON.stringify(bt),')');
  BOTA.ready=true;}

/* a stand-in from code if the files can't be had: the hull, the decks and the lit bands, so the boat is never missing */
function standIn(F){const G=new THREE.Group();G.position.set(F.o.cx,F.wy,F.o.cz);G.rotation.y=F.ry;const mat=new THREE.MeshLambertMaterial({color:0x2f3338}),w=new THREE.MeshLambertMaterial({color:0xe6e4dd}),gl=new THREE.MeshBasicMaterial({color:0xc89a62});
  const sh=new THREE.Shape();for(let i=0;i<=60;i++){const z=-HZ+i/60*2*HZ;if(i)sh.lineTo(half(z),z);else sh.moveTo(half(z),z);}for(let i=60;i>=0;i--){const z=-HZ+i/60*2*HZ;sh.lineTo(-half(z),z);}
  const hull=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:6.3,bevelEnabled:false}).rotateX(PI/2).translate(0,5,0),mat);G.add(hull);const bx=(m,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);G.add(o);};
  bx(w,0,6.4,0,8.5,2.8,30);bx(gl,0,6.3,0,8.6,1.7,29);bx(w,0,9.05,0,6,2.5,11);bx(gl,0,9,0,6.1,1.6,10.4);bx(w,0,11.3,2.7,3.5,2,3.3);scene.add(G);BOTA.g=G;BOTA.ready=true;}

// ---------------------------------------------------------------- the people of the Alive layer (people.js's flat cartoon bodies)
let PP=null,CL=null;
function figsInit(F){const mk=BOTA.marks,L=[];const tubs=Object.keys(mk).filter(k=>k.startsWith('MK_TUB')).sort();
  const nb=Q.low?1:tubs.length;for(let i=0;i<nb;i++){const m=mk[tubs[i]];L.push({kind:'bath',p:[m.p.x,m.p.y-1.05,m.p.z],yaw:(i*2.39)%(2*PI),clip:['idle','look','idle2','idle'][i%4],seed:8800+i*37,k:i%2?'woman':'man'});}
  if(mk.MK_WALK_A&&mk.MK_WALK_B)L.push({kind:'walk',pa:mk.MK_WALK_A.p,pb:mk.MK_WALK_B.p,u:0.2,dir:1,wait:0,seed:8901,k:'woman'});
  if(mk.MK_ATT&&!Q.low)L.push({kind:'att',p:[mk.MK_ATT.p.x,mk.MK_ATT.p.y,mk.MK_ATT.p.z],yaw:0,clip:'wipeT',seed:8933,k:'man'});
  BOTA.figs=L;}
function dress(f){if(!CL||!f.b||f.dressed)return;const b=f.b;if(f.kind!=='att'){b.hatK=f.kind==='walk'?'tuque':'n';b.cap=0;b.fl=null;}/* (nobody bathes in a tuque; the walker's, all white, is the towel round their hair) */const fl=CL.flatLook(b,{waiter:f.kind==='att',noB:true,clips:[f.clip||'walk','idle']});if(!fl){f.dressed=true;return;}
  const sk=fl.pal[0];if(f.kind==='bath'){fl.top='tee';fl.pal[1]=fl.pal[2]=fl.pal[3]=fl.pal[4]=sk;fl.pat=0;}
  else if(f.kind==='walk'){/* (2026-12-24: a real robe: the wardrobe's long coat in white towelling, open at the neck, bare legs, slippers, the hair up in a towel. Its drawings come a moment after the town's, the plain top stands in until then) */
    const coat=()=>{const c=fl.top;fl.top='coat';const ok=CL.flatHas(b,'walk')&&CL.flatHas(b,'idle');if(!ok)fl.top=c;return ok;};fl.bot='slim';if(!coat())fl.top='tee';
    fl.pal[1]=fl.pal[2]=fl.pal[3]=fl.pal[4]=fl.pal[6]=0xf2f0ea;fl.pal[5]=sk;fl.pal[7]=sk;fl.pal[8]=fl.pal[9]=0xe8e2d8;fl.pat=0;if(fl.hp){fl.hp[1]=0xf4f1ea;fl.hp[2]=0xe2ded4;}const hi=CL.HEADS?CL.HEADS.findIndex(h=>h.hat==='tuque'&&h.k==='crop'):-1;if(hi>=0)fl.head=hi;}
  b._pd=0;f.dressed=true;f.sk=sk;f.h0=fl.hp?fl.hp.slice():null;}
/* the pool's light on a bather at night (2026-12-24): their skin and hair as the lit water shows them, a little brighter and toward its teal, the shoulders nearest it the most. Only when the hour has moved a step, never by day */
const lit=(h,m,k,t)=>{let o=0;for(let i=0;i<3;i++)o=o<<8|Math.min(250,Math.round((h>>(16-8*i)&255)*(1+m*k)+t[i]*k));return o;};
function poolGlow(f){const q=Math.round(NIGHT.value.y*6);if(f.q===q||!f.b||!f.b.fl||f.sk===undefined)return;f.q=q;const k=q/6,p=f.b.fl.pal;p[0]=lit(f.sk,0.35,k,[0,12,14]);p[1]=p[2]=p[3]=p[4]=lit(f.sk,0.85,k,[4,30,34]);if(f.h0){f.b.fl.hp[0]=lit(f.h0[0],0.4,k,[8,28,32]);f.b.fl.hp[2]=lit(f.h0[2],0.4,k,[8,28,32]);}f.b._pd=0;}
function figsTick(F,dt,near){const alive=!S.noAlive&&near;
  if(!alive){for(const f of BOTA.figs)if(f.b&&f.b.slot>=0)f.b.hide();return;}
  if(!PP){PP='loading';import('./people.js').then(m=>{PP=m;}).catch(e=>{PP='fail';console.warn('[bota] people',e);});import('./chars2d.js').then(m=>{CL=m;}).catch(()=>{});return;}
  if(typeof PP!=='object'||!PP.PEOPLE)return;
  for(const f of BOTA.figs){if(!f.b){if(!PP.PEOPLE.kits[f.k])continue;f.b=new PP.Body(PP.seeded(f.seed),{kit:f.k,ult:0,scarf:false,prop:null,glove:false,s:0.96});}
    const b=f.b;if(!b.ready)continue;dress(f);if(f.kind==='bath')poolGlow(f);let x,y,z,yaw,clip,rate=1;
    if(f.kind==='walk'){const A=f.pa,B=f.pb,len=Math.hypot(B.x-A.x,B.z-A.z)||1;
      if(f.wait>0){f.wait-=dt;clip='idle';}else{f.u+=f.dir*dt*0.85/len;if(f.u>=1||f.u<=0){f.u=clamp(f.u,0,1);f.dir=-f.dir;f.wait=3+(f.seed%3);}clip='walk';rate=0.9;}
      x=A.x+(B.x-A.x)*f.u;y=A.y;z=A.z+(B.z-A.z)*f.u;yaw=Math.atan2(B.x-A.x,B.z-A.z)+(f.dir>0?0:PI);}
    else{[x,y,z]=f.p;yaw=f.yaw;clip=f.clip;}
    b.play(clip,dt,rate);const [wx,wy2,wz]=F.W3(x,y,z),cd=Math.hypot(wx-camera.position.x,wz-camera.position.z);b.show(wx,wy2,wz,yaw+F.ry,cd);}}


// ---------------------------------------------------------------- once a frame (scene.onBeforeRender, guarded to one tick per frame)
function lampsTick(){const c=camera.position;for(const q of BOTA.lamps){const dx=c.x-q.x,dz=c.z-q.z,n=Math.hypot(dx,dz)||1;q.L.x=q.x+dx/n*q.o;q.L.z=q.z+dz/n*q.o;}}
let lastT=-1;
function tick(F){const t=uTime.value;if(t===lastT)return;const dt=lastT<0?0:clamp(t-lastT,0,0.1);lastT=t;const t0=performance.now();
  const dk=S.dayK??TOD.dayK??1,sn=GROUND_SNOW.value||0,cold=Math.max(sn,VIBE.snow?1:0,VIBE.key==='snow'||VIBE.key==='snownight'?1:0,S.weather==='snow'?1:0);
  NIGHT.value.set(TOD.winK??(1-dk),TOD.lampK??(1-dk),S.noAlive?0:1,dk);SNOW.value=sn;BOTA.wake=Math.max(0,BOTA.wake-dt/18);WAKE.value=Math.pow(BOTA.wake,1.3);
  STEAM.value.x=clamp(0.48+0.3*(1-dk)+0.35*cold+0.15*(S.weather==='rain'?1:0),0,1);/* (thicker in the evening and the cold) */
  const cx=camera.position.x-F.o.cx,cz=camera.position.z-F.o.cz,dist=Math.hypot(cx,cz),B=BOTA.meshes;
  if(B.steam){const u=B.steam.material.uniforms.uCol.value,lt=0.35+0.6*dk;u.setRGB(0.88*lt+0.13*(1-dk),0.9*lt+0.30*(1-dk),0.92*lt+0.33*(1-dk));B.steam.visible=dist<260;}
  if(B.mid)B.mid.visible=dist<170;if(B.near)B.near.visible=dist<55;if(B.clear)B.clear.visible=dist<140;if(B.anim)B.anim.visible=dist<240;
  if(BOTA.lamps&&dist<90&&NIGHT.value.y>0.01)lampsTick();
  if(BOTA.animU){/* the flag's way: downwind, in the boat's own frame */const w=uWind.value,lx=w.x*F.cr-w.y*F.sr,lz=w.x*F.sr+w.y*F.cr,f=BOTA.marks.MK_FLAG;if(f)BOTA.animU.uFlag.value.set(f.p.x,f.p.z,Math.atan2(-lz,lx),0);}
  if(BOTA.ready&&BOTA.marks.MK_WALK_A){if(!BOTA.figs.length)figsInit(F);figsTick(F,dt,dist<140);}
  BOTA.ms=performance.now()-t0;}

// ---------------------------------------------------------------- the entry point (world.js buildCanalEntrance)
export function buildBotaBota(ctx){if(typeof location!=='undefined'&&/[?&]bota=0\b/.test(location.search))return false;/* (?bota=0: the old code boat) */
  const F=frame(ctx);BOTA.F=F;solids(F,ctx);BOTA.info={c:[+F.o.cx.toFixed(2),+F.o.cz.toFixed(2)],osm:[+Math.max(F.o.w,F.o.d).toFixed(2),+Math.min(F.o.w,F.o.d).toFixed(2)],ry:+F.ry.toFixed(4),wy:F.wy,flip:F.flip,ZG:+F.ZG.toFixed(2),BBR:F.BBR,BOLL:F.BOLL.map(q=>q.slice(0,3)),tr:F.tr&&{lz:+F.tr.lz.toFixed(2),y:+(F.tr.y-F.wy).toFixed(2),n:F.tr.n},gang:F.gang,gap:!!F.gap,plank:F.plank,deck:!!ctx.DECK,cut:!!ctx.CITY_CUT};
  const prev=scene.onBeforeRender;scene.onBeforeRender=function(...a){if(prev)prev.apply(this,a);try{tick(F);}catch(e){if(!BOTA.err)console.warn('[bota] tick',e);BOTA.err=String(e);}};
  try{on('ship_horn',e=>{BOTA.wake=Math.max(BOTA.wake,0.35+0.65*(e.k??0.6));},{x:F.o.cx,z:F.o.cz,range:1500,alive:true,tag:'bota robes'});}catch(e){console.warn('[bota] no signals',e);}/* (a ship that calls is a ship that passes: its wake reaches the hooks) */
  Promise.all([new GLTFLoader().loadAsync(DIR+'.glb'+VER),maps()]).then(([g,tx])=>place(F,g,tx)).catch(e=>{BOTA.err=String(e);console.warn('[bota] the files failed, a stand-in from code',e);standIn(F);});
  ctx.log&&ctx.log.push('bota bota (blender)');return true;}
