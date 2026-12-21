// ============================================================================
//  MIKO - procedural wood grain and edge wear (2026-12-21, the owner: "perfect the nature vibe": "procedural texture for woodgrain",
//  "edgewear on wood", and "add knotted pine texture for wooden building").
//  One shader chunk for every wooden thing in and around the parks: growth rings round a pith off the board (cathedral arches on a
//  flat-sawn face), turbulence, long straight fibres, knots with the grain swirled round them, oak's ray flecks, end grain darker;
//  a seed per plank so neighbours differ; species: oak, knotted pine, weathered grey teak, painted, dark ipe, pine and painted
//  board-and-batten siding, logs. Edge wear from a distance-to-the-edge field: lighter, polished arrises; paint chipped at the edges
//  down to grey wood; silver-grey weathering on faces that look up; grime in the joints and on the undersides.
//  Two ways in, no new draw calls and no textures:
//   - woodParts(k,parts): models.js's instanced real props (the park bench's slats, the picnic tables, crates, terrace and cafe tables).
//     Each piece of a wooden part (a slat, a leg) gets its own box frame at load: two small vertex attributes (wgL its box-local position,
//     wgH its half size and seed). All of them share one program.
//   - woodBatch(material) + woodAdd(batch,...): world.js's props batch (matPropsW). A wooden piece is flagged in the batch's sway
//     attribute (negative: the sway shader ignores it) with its species, its grain's direction, a seed and, per vertex, how far it
//     is from the nearest edge (boxes get an inset rim of vertices so that field is exact). The props' own program, a branch more.
//  Low tier (quality.js Q.low): no fibres, rays or swirl; the rings, knots, joints and wear stay.
// ============================================================================
import {THREE,ofs} from './core.js';
import {Q} from './quality.js';

export const WOOD={OAK:0,PINE:1,TEAK:2,PAINT:3,IPE:4,PINE_SIDING:5,PAINT_SIDING:6,LOG:7};
export const WG={on:{value:1},parts:0,pieces:0,boxes:0,tris:0};/* on: 0 shows the plain colours again (a before/after switch, __wood.on.value) */
const BAND=0.03;/* (m: the worn rim along an edge) */

// ---------------------------------------------------------------- GLSL
const GL_COMMON=`
float wgH3(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float wgN3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(wgH3(i),wgH3(i+vec3(1.,0.,0.)),f.x),mix(wgH3(i+vec3(0.,1.,0.)),wgH3(i+vec3(1.,1.,0.)),f.x),f.y),
             mix(mix(wgH3(i+vec3(0.,0.,1.)),wgH3(i+vec3(1.,0.,1.)),f.x),mix(wgH3(i+vec3(0.,1.,1.)),wgH3(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
/* per species: x rings per metre, y ring contrast, z knot chance per 0.35 m of board, w oak's ray flecks */
vec4 wgSp(float sp){
  if(sp<0.5)return vec4(220.0,0.62,0.10,0.7);/* oak */
  if(sp<1.5)return vec4(150.0,0.78,0.36,0.0);/* knotted pine */
  if(sp<2.5)return vec4(200.0,0.50,0.12,0.0);/* weathered teak */
  if(sp<3.5)return vec4(160.0,0.60,0.15,0.0);/* painted: the wood under the paint */
  if(sp<4.5)return vec4(250.0,0.70,0.07,0.0);/* ipe */
  if(sp<5.5)return vec4(150.0,0.78,0.36,0.0);/* pine siding */
  if(sp<6.5)return vec4(160.0,0.60,0.15,0.0);/* painted siding */
  return vec4(120.0,0.70,0.30,0.0);/* log */}
float wgWeather(float sp){return sp<0.5?0.30:sp<1.5?0.14:sp<2.5?0.92:sp<3.5?0.30:sp<4.5?0.5:sp<5.5?0.12:sp<6.5?0.30:0.55;}
/* base: the surface's own colour (its texture, vertex colour or paint); q: x along the grain, y across, z depth (m); rr: the ring
   coordinate (distance from the pith); s: seed 0-1; e01: 0 on an edge, 1 a band in; ends: m to the piece's ends; up: the normal's
   up; endg: 1 on end grain; px: a pixel's size in metres; amt: how much of the figure to lay on (a texture has some already) */
vec3 wgWood(vec3 base,vec3 q,float rr,float s,float sp,float e01,float ends,float up,float endg,float px,float amt){
  vec4 P=wgSp(sp);float wthr=wgWeather(sp);
  bool paint=(sp>2.5&&sp<3.5)||(sp>5.5&&sp<6.5),siding=sp>4.5&&sp<6.5;
  float bat=0.0,gro=0.0;
  if(siding){/* board-and-batten: 20 cm boards, a 6 cm batten over each seam with a shadow line down its sides */
    float bw=0.2,u=q.y/bw,bi=floor(u),ds=(0.5-abs(fract(u)-0.5))*bw;
    bat=1.0-smoothstep(0.027,0.031,ds);gro=smoothstep(0.024,0.029,ds)*(1.0-smoothstep(0.031,0.038,ds));
    s=fract(s+bi*0.6180339+(bat>0.5?0.37:0.0));q.y=(fract(u)-0.5)*bw;rr=length(vec2(q.y,0.0)-vec2((s-0.5)*0.12+(fract(s*3.7)-0.5)*0.05*q.x,-0.03-0.18*fract(s*9.7)));}
  float aF=clamp(1.0-px*90.0,0.0,1.0);/* (fine detail fades out before it can shimmer) */
  // knots: dark, a little stretched along the grain, the rings bulging round them
  float kn=0.0,sw=0.0;
  if(P.z>0.0){float cl=0.35,ci=floor(q.x/cl);
#ifdef WG_LOW
    for(int j=0;j<=0;j++){
#else
    for(int j=-1;j<=1;j++){
#endif
      float c=ci+float(j),h=wgH3(vec3(c,s*91.7,3.7));if(h>=P.z)continue;
      vec2 kc=vec2((c+0.15+0.7*wgH3(vec3(c,s*91.7,7.1)))*cl,(wgH3(vec3(c,s*91.7,1.3))-0.5)*0.11);
      vec2 d=vec2((q.x-kc.x)*0.55,q.y-kc.y);float r=length(d),kr=0.006+0.016*wgH3(vec3(c,s*13.0,5.0));
      kn=max(kn,max(1.0-smoothstep(kr*0.75,kr*1.1,r),0.35*(1.0-smoothstep(kr*1.1,kr*1.45,r))));
#ifndef WG_LOW
      sw+=kr*1.4*exp(-r*r/(kr*kr*9.0));
#endif
    }}
  // growth rings: turbulence, a slow wobble along the board, latewood bands
  float t=wgN3(vec3(q.x*1.6,q.y*9.0,q.z*9.0)+s*17.0);
  rr+=(t-0.5)*0.012+sin(q.x*0.8+s*31.0)*0.004+sw;
  float rg=rr*P.x*(0.85+0.3*s),fr=fract(rg);
  float lw=smoothstep(0.5,0.85,fr)*(1.0-smoothstep(0.9,1.0,fr));
  float ra=clamp(1.0-px*P.x*1.8,0.0,1.0);
  float fig=mix(0.32,lw,ra)*P.y;
  {float st=wgN3(vec3(q.x*0.6,q.y*28.0,q.z*28.0)+s*29.0);fig+=(st-0.5)*0.42*P.y;}/* the broad straight grain: streaks a few cm wide, still there from across the lawn */
#ifndef WG_LOW
  {float fb=wgN3(vec3(q.x*4.0,q.y*110.0,q.z*110.0)+s*7.0);fig+=(fb-0.5)*0.3*aF*(0.6+wthr);}/* long straight fibres */
#endif
  // the wood itself: latewood darker and redder, each plank its own tone
  vec3 wb=paint?vec3(0.30,0.25,0.19):base;
  float tone=0.86+0.28*fract(s*7.31);
  vec3 col=wb*tone*mix(vec3(1.12,1.09,1.05),vec3(0.58,0.47,0.39),fig);
#ifndef WG_LOW
  if(P.w>0.0){float fl=smoothstep(0.80,0.94,wgN3(vec3(q.x*20.0,q.y*150.0,q.z*150.0)+s*3.0));col*=1.0+fl*0.22*P.w*aF;}/* oak's ray flecks */
#endif
  col=mix(col,wb*vec3(0.30,0.21,0.15),kn*0.92);/* knots */
  col*=1.0-0.24*endg;/* end grain drinks the weather: darker */
  // weather: silver-grey where it looks up, the grain raised
  float wUp=smoothstep(0.15,0.9,up),wA=wthr*(0.3+0.7*wUp);
  {float g=dot(col,vec3(0.299,0.587,0.114));vec3 sil=vec3(g*1.2+0.025)*vec3(0.95,0.98,1.03);col=mix(col,sil*(0.9+0.2*fig),wA*0.85);}
  // grime in the joints: the last few cm at a piece's ends, the undersides
  col*=1.0-0.3*(1.0-smoothstep(0.0,0.05,ends))*(1.0-endg);
  col*=mix(1.0,0.78,smoothstep(0.3,0.95,-up));
  // edge wear: patchy along the arrises, most on the top edges where hands and legs rub; lighter, warmer, unweathered
  float wn=wgN3(vec3(q.x*7.0,(q.y+q.z)*7.0,s*13.0))*0.75+wgN3(vec3(q.x*23.0,(q.y-q.z)*23.0,s*5.0))*0.25;
  float rim=1.0-smoothstep(0.0,1.0,e01+(wn-0.5)*0.7);
  float wear=rim*smoothstep(0.22,0.55,wn+0.15*wUp);
  vec3 fresh=wb*tone*vec3(1.45,1.3,1.08)*(1.0-0.25*fig);
  vec3 outc;
  if(paint){/* the paint: faded on top, brush streaks along the grain, the grain showing through; chipped at the edges */
    vec3 pc=base*(1.0-0.07*(fig-0.2))*(1.0+0.1*wA);pc=mix(pc,vec3(dot(pc,vec3(0.3,0.59,0.11)))*1.08,0.25*wA);
    float rough=wgN3(vec3(q.x*2.2,(q.y+q.z)*2.2,s*7.0));/* (the knocks come in places: long runs of an edge keep their paint) */
    float chip=step(0.62,(1.0-e01)*(0.15+1.25*smoothstep(0.35,0.75,rough))+(wn-0.5)*1.4);
    chip=max(chip,step(0.84,wgN3(vec3(q.x*5.0,q.y*26.0,q.z*26.0)+s*41.0))*smoothstep(0.3,0.9,up));/* (and a few flakes gone on the tops) */
    outc=mix(pc,mix(col,fresh,0.35),chip);
    outc*=1.0-0.1*(1.0-smoothstep(0.0,0.12,e01))*(1.0-chip);/* (a darker rim of paint just in from a chip) */
  }else outc=mix(col,fresh,wear*0.8);
  if(siding){outc*=1.0+0.07*bat;outc*=1.0-0.55*gro;}
  return mix(base,outc,amt);}
`;

// the instanced props: box-local position and half size per piece, a seed per piece and per bench
const GL_INST_V=`attribute vec3 wgL;attribute vec4 wgH;varying vec3 vWgL;varying vec4 vWgH;`;
const GL_INST_VB=`vWgL=wgL;vWgH=wgH;
#ifdef USE_INSTANCING
vWgH.w=fract(wgH.w+fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453));
#endif
`;
const GL_INST_F=`{/* wood (woodgrain.js) */
  float wpx=length(fwidth(vWgL));
  if(wgOn>0.5){vec3 e=max(vWgH.xyz-abs(vWgL),0.0);float mn=min(e.x,min(e.y,e.z)),mx=max(e.x,max(e.y,e.z)),ed=e.x+e.y+e.z-mn-mx;
    float endg=e.x<=mn+1e-5?1.0:0.0;float s=vWgH.w;
    vec2 pith=vec2((s-0.5)*0.12+(fract(s*3.7)-0.5)*0.08*vWgL.x+0.01*sin(vWgL.x*2.1+s*20.0),-(vWgH.z+0.03+0.2*fract(s*13.7)));
    float rr=length(vWgL.yz-pith);
    float up=dot(normal,viewMatrix[1].xyz);
    diffuseColor.rgb=wgWood(diffuseColor.rgb,vWgL,rr,s,wgSpU,clamp(ed/${BAND.toFixed(3)},0.0,1.0),vWgH.x-abs(vWgL.x),up,endg,wpx,wgAmt);}}
`;
// the props batch: the flag, the grain's direction, the seed and the edge field in the sway attribute
const GL_BAT_V=`varying float vWgC;varying vec3 vWgW;`;
const GL_BAT_VB=`vWgC=sway<0.0?-sway:0.0;vWgW=(modelMatrix*vec4(transformed,1.0)).xyz;`;
const GL_BAT_F=`{/* wood (woodgrain.js) */
  float wpx=length(fwidth(vWgW));
  if(vWgC>0.5&&wgOn>0.5){float w=vWgC-1.0,code=floor(w),e01=clamp((w-code-0.05)/0.9,0.0,1.0);
    float sp=mod(code,8.0),c2=floor(code/8.0),yq=mod(c2,64.0),c3=floor(c2/64.0),av=mod(c3,2.0),sd=floor(c3/2.0);
    float th=yq/64.0*3.14159265;vec3 hd=vec3(cos(th),0.0,sin(th)),g,a1,a2;
    if(av<0.5){g=hd;a1=vec3(-hd.z,0.0,hd.x);a2=vec3(0.0,1.0,0.0);}else{g=vec3(0.0,1.0,0.0);a1=hd;a2=vec3(-hd.z,0.0,hd.x);}
    vec3 P=mod(vWgW,512.0),q=vec3(dot(P,g),dot(P,a1),dot(P,a2));float s=fract(sd*0.618034+0.21);
    float rr=q.y*0.71+q.z*0.7+s*3.0+(fract(s*3.7)-0.5)*0.06*q.x;
    vec3 gv=(viewMatrix*vec4(g,0.0)).xyz;float endg=smoothstep(0.75,0.9,abs(dot(normal,gv)));
    float up=dot(normal,viewMatrix[1].xyz);
    diffuseColor.rgb=wgWood(diffuseColor.rgb,q,rr,s,sp,e01,9.0,up,endg,wpx,1.0);}}
`;

function patch(sh,inst){
  if(!/wgWood\(/.test(sh.fragmentShader)){
    sh.fragmentShader=(Q.low?'#define WG_LOW\n':'')+'uniform float wgOn,wgSpU,wgAmt;\n'+(inst?'varying vec3 vWgL;varying vec4 vWgH;\n':'varying float vWgC;varying vec3 vWgW;\n')+GL_COMMON+
      sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(inst?GL_INST_F:GL_BAT_F));
    sh.vertexShader=(inst?GL_INST_V:GL_BAT_V)+'\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(inst?GL_INST_VB:GL_BAT_VB));}
}

// ---------------------------------------------------------------- the instanced props (models.js)
/* per kind: which wooden part, its species, how much figure to lay over its texture */
const PARTS={street_bench:[[/timber/i,WOOD.IPE,1.0,0.003]],/* (the bench's slats: their faces sit up to 3 mm apart; a picnic table's planks touch, so 1.5 mm there) */wooden_bench:[[/./,WOOD.PAINT,1]],picnic_table:[[/./,WOOD.TEAK,0.75]],crate:[[/./,WOOD.PINE,0.7]],
  planter_flowers:[[/planter_box/i,WOOD.OAK,0.5]],terrace_table:[[/./,WOOD.OAK,0.55]],terrace_chair:[[/./,WOOD.OAK,0.55]],cafe_table:[[/./,WOOD.OAK,0.6]],chalkboard:[[/frame/i,WOOD.OAK,0.6]]};
const INST_KEY=()=>'woodgrain-inst-1'+(Q.low?'L':'');
function woodInstOBC(sh){patch(sh,true);sh.uniforms.wgOn=WG.on;sh.uniforms.wgSpU=this.userData.wgSp;sh.uniforms.wgAmt=this.userData.wgAmt;}
export function woodParts(k,parts){const L=PARTS[k];if(!L||!parts)return parts;
  for(const p of parts){const m=p.m;if(!m||!m.isMeshLambertMaterial||m.alphaTest>0||m.transparent)continue;const hit=L.find(([re])=>re.test(p.name||''));if(!hit)continue;
    try{pieces(p.g,k.length*7.13,hit[3]||0.0015);}catch(e){console.warn('[wood]',k,e);continue;}
    m.userData.wgSp={value:hit[1]};m.userData.wgAmt={value:hit[2]};const prev=m.onBeforeCompile;
    m.onBeforeCompile=function(sh,r){if(prev&&prev!==THREE.Material.prototype.onBeforeCompile)prev.call(this,sh,r);woodInstOBC.call(this,sh);};
    const pk=m.customProgramCacheKey.bind(m);m.customProgramCacheKey=()=>INST_KEY()+'|'+(prev&&prev!==THREE.Material.prototype.onBeforeCompile?pk():'');m.needsUpdate=true;WG.parts++;}
  return parts;}

/* each piece of a part (vertices joined by triangles or by sharing a spot): its own box, the long axis first (the grain), then the width,
   then the thickness; every vertex gets its position in that box and the box's half size and a seed */
function pieces(g,salt,T=0.0015){const pa=g.attributes.position,n=pa.count,ix=g.index?g.index.array:null;
  const par=new Int32Array(n);for(let i=0;i<n;i++)par[i]=i;const find=a=>{while(par[a]!==a){par[a]=par[par[a]];a=par[a];}return a;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)par[a]=b;};
  const nt=ix?ix.length/3:n/3;for(let t=0;t<nt;t++){const a=ix?ix[t*3]:t*3,b=ix?ix[t*3+1]:t*3+1,c=ix?ix[t*3+2]:t*3+2;join(a,b);join(b,c);}
  {/* corners that share a spot (within T: the decimated faces of one slat sit a hair apart) */const cell=new Map(),ck=(x,y,z)=>x+','+y+','+z;
    for(let i=0;i<n;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),cx=Math.floor(x/T),cy=Math.floor(y/T),cz=Math.floor(z/T);
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const L=cell.get(ck(cx+a,cy+b,cz+c));if(L)for(const j of L)if(Math.abs(pa.getX(j)-x)<T&&Math.abs(pa.getY(j)-y)<T&&Math.abs(pa.getZ(j)-z)<T)join(i,j);}
      const k=ck(cx,cy,cz);let L=cell.get(k);if(!L)cell.set(k,L=[]);L.push(i);}}
  const grp=new Map();for(let i=0;i<n;i++){const r=find(i);let a=grp.get(r);if(!a)grp.set(r,a=[]);a.push(i);}
  const P=i=>[pa.getX(i),pa.getY(i),pa.getZ(i)],box=[];let gi=0;
  for(const vs of grp.values()){gi++;const seed=frac(Math.sin(gi*12.9898+salt*78.233)*43758.5453);
    let mx=0,my=0,mz=0;for(const i of vs){mx+=pa.getX(i);my+=pa.getY(i);mz+=pa.getZ(i);}mx/=vs.length;my/=vs.length;mz/=vs.length;
    let c00=0,c01=0,c02=0,c11=0,c12=0,c22=0;for(const i of vs){const x=pa.getX(i)-mx,y=pa.getY(i)-my,z=pa.getZ(i)-mz;c00+=x*x;c01+=x*y;c02+=x*z;c11+=y*y;c12+=y*z;c22+=z*z;}
    const E=eig3([c00,c01,c02,c11,c12,c22]);const ax=E.vecs[E.vals.indexOf(Math.max(...E.vals))];
    /* across the grain: the turn of the section that boxes it tightest (a square-ish section has no clear principal axes) */
    let u=Math.abs(ax[1])<0.9?[0,1,0]:[1,0,0];u=nrm(sub(u,mul(ax,dot(u,ax))));const v=cross(ax,u);let best=null;
    for(let d=0;d<90;d+=2){const a=d*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),b1=add(mul(u,ca),mul(v,sa)),b2=add(mul(u,-sa),mul(v,ca));let l1=1e9,h1=-1e9,l2=1e9,h2=-1e9;
      for(const i of vs){const p=P(i),s1=dot(p,b1),s2=dot(p,b2);if(s1<l1)l1=s1;if(s1>h1)h1=s1;if(s2<l2)l2=s2;if(s2>h2)h2=s2;}
      const A=(h1-l1)*(h2-l2)+1e-3*((h1-l1)+(h2-l2));if(!best||A<best.A)best={A,b1,b2,w1:h1-l1,w2:h2-l2};}
    const B=[ax,...(best.w1>=best.w2?[best.b1,best.b2]:[best.b2,best.b1])];
    const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const i of vs){const p=P(i);for(let k=0;k<3;k++){const s=dot(p,B[k]);if(s<lo[k])lo[k]=s;if(s>hi[k])hi[k]=s;}}
    box.push({vs,B,c:[0,1,2].map(k=>(lo[k]+hi[k])/2),h:[0,1,2].map(k=>Math.max(1e-4,(hi[k]-lo[k])/2)),seed});}
  /* a lone face (a slat's top or end left apart by the decimation) takes the frame and seed of the solid piece it lies on */
  const solid=box.filter(b=>b.h[2]>0.002);
  for(const b of box){if(b.h[2]>0.002)continue;let par=null,pv=1e9;
    for(const s of solid){if(s.h[0]*s.h[1]*s.h[2]>=pv)continue;let ok=true;for(const i of b.vs){const p=P(i);for(let k=0;k<3&&ok;k++)if(Math.abs(dot(p,s.B[k])-s.c[k])>s.h[k]+0.008)ok=false;if(!ok)break;}
      if(ok){par=s;pv=s.h[0]*s.h[1]*s.h[2];}}
    if(par){b.B=par.B;b.c=par.c;b.h=par.h;b.seed=par.seed;b.sub=1;}}
  const WL=new Float32Array(n*3),WH=new Float32Array(n*4);
  for(const b of box)for(const i of b.vs){const p=P(i);for(let k=0;k<3;k++)WL[i*3+k]=dot(p,b.B[k])-b.c[k];WH[i*4]=b.h[0];WH[i*4+1]=b.h[1];WH[i*4+2]=b.h[2];WH[i*4+3]=b.seed;}
  g.setAttribute('wgL',new THREE.BufferAttribute(WL,3));g.setAttribute('wgH',new THREE.BufferAttribute(WH,4));const np=box.filter(b=>!b.sub).length;WG.pieces+=np;return np;}
const frac=x=>x-Math.floor(x),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];};
/* a symmetric 3×3's eigenvalues and vectors (Jacobi) */
function eig3(c){const A=[[c[0],c[1],c[2]],[c[1],c[3],c[4]],[c[2],c[4],c[5]]],V=[[1,0,0],[0,1,0],[0,0,1]];
  for(let sw=0;sw<32;sw++){if(Math.abs(A[0][1])+Math.abs(A[0][2])+Math.abs(A[1][2])<1e-14)break;
    for(const [p,q] of [[0,1],[0,2],[1,2]]){if(Math.abs(A[p][q])<1e-16)continue;const th=(A[q][q]-A[p][p])/(2*A[p][q]),t=(th>=0?1:-1)/(Math.abs(th)+Math.sqrt(th*th+1)),cs=1/Math.sqrt(t*t+1),sn=t*cs;
      for(let k=0;k<3;k++){const a=A[k][p],b=A[k][q];A[k][p]=cs*a-sn*b;A[k][q]=sn*a+cs*b;}
      for(let k=0;k<3;k++){const a=A[p][k],b=A[q][k];A[p][k]=cs*a-sn*b;A[q][k]=sn*a+cs*b;}
      for(let k=0;k<3;k++){const a=V[k][p],b=V[k][q];V[k][p]=cs*a-sn*b;V[k][q]=sn*a+cs*b;}}}
  return {vals:[A[0][0],A[1][1],A[2][2]],vecs:[0,1,2].map(i=>[V[0][i],V[1][i],V[2][i]])};}

// ---------------------------------------------------------------- the props batch (world.js)
/* the props' material learns to read a wooden piece's flag */
export function woodBatch(m){const prev=m.onBeforeCompile,pk=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);patch(sh,false);sh.uniforms.wgOn=WG.on;sh.uniforms.wgSpU={value:0};sh.uniforms.wgAmt={value:1};};
  m.customProgramCacheKey=()=>pk()+'|wood1'+(Q.low?'L':'');return m;}

/* a box with a rim of vertices a band in from every edge (so the distance to the nearest edge, kept per vertex, is exact in the band):
   a face wide both ways is a frame round one quad (10 triangles), a narrow one a strip with a middle line */
const WBOX=new Map();
function woodBox(sx,sy,sz){const key=Math.round(sx*200)+','+Math.round(sy*200)+','+Math.round(sz*200);let g=WBOX.get(key);if(g)return g;
  const h=[sx/2,sy/2,sz/2],P=[],I=[],wide=k=>h[k]>BAND*1.5,lines=k=>wide(k)?[-h[k],-h[k]+BAND,h[k]-BAND,h[k]]:[-h[k],0,h[k]];
  const put=(n,sg,a,b,A,Bv)=>{const p=[0,0,0];p[n]=sg*h[n];p[a]=A;p[b]=Bv;P.push(p[0],p[1],p[2]);return P.length/3-1;};
  for(const [n,u,v] of [[0,1,2],[1,2,0],[2,0,1]])for(const sg of [1,-1]){const a=sg>0?u:v,b=sg>0?v:u;
    if(wide(a)&&wide(b)){const ha=h[a],hb=h[b],B=BAND,O=[put(n,sg,a,b,-ha,-hb),put(n,sg,a,b,ha,-hb),put(n,sg,a,b,ha,hb),put(n,sg,a,b,-ha,hb)],
        Q=[put(n,sg,a,b,-ha+B,-hb+B),put(n,sg,a,b,ha-B,-hb+B),put(n,sg,a,b,ha-B,hb-B),put(n,sg,a,b,-ha+B,hb-B)];
      I.push(Q[0],Q[1],Q[2],Q[0],Q[2],Q[3]);for(let i=0;i<4;i++){const j=(i+1)%4;I.push(O[i],O[j],Q[j],O[i],Q[j],Q[i]);}continue;}
    const U=lines(a),V=lines(b),b0=P.length/3;for(let j=0;j<V.length;j++)for(let i=0;i<U.length;i++)put(n,sg,a,b,U[i],V[j]);
    const W=U.length;for(let j=0;j<V.length-1;j++)for(let i=0;i<W-1;i++){const q=b0+j*W+i;I.push(q,q+1,q+W+1,q,q+W+1,q+W);}}
  g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeBoundingBox();WBOX.set(key,g);return g;}

const _p=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3(),_c=new THREE.Vector3(),_ax=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
/* add a wooden piece to a props batch: geo and m as for batch.add (a box gets the rimmed box), sp a WOOD species, o.seed (0-7) to tell
   neighbours apart, o.vert to stand the grain up (siding: boards upright whatever the wall's shape) */
export function woodAdd(B,geo,m,color,sp,o={}){const k=o.k??1;
  if(!geo.boundingBox)geo.computeBoundingBox();const bb=geo.boundingBox;m.decompose(_p,_q,_s);
  const box=geo.type==='BoxGeometry'&&!o.plain;let G=geo,M=m,size=[(bb.max.x-bb.min.x)*Math.abs(_s.x),(bb.max.y-bb.min.y)*Math.abs(_s.y),(bb.max.z-bb.min.z)*Math.abs(_s.z)];
  _ax[0].set(1,0,0).applyQuaternion(_q);_ax[1].set(0,1,0).applyQuaternion(_q);_ax[2].set(0,0,1).applyQuaternion(_q);
  if(box){_c.set((bb.max.x+bb.min.x)/2*_s.x,(bb.max.y+bb.min.y)/2*_s.y,(bb.max.z+bb.min.z)/2*_s.z).applyQuaternion(_q).add(_p);G=woodBox(size[0],size[1],size[2]);M=new THREE.Matrix4().compose(_c,_q,new THREE.Vector3(1,1,1));WG.boxes++;WG.tris+=G.index.count/3;}
  // the grain: the piece's long axis (or upright); the yaw that sets it (or, upright, the wall's run)
  const ord=[0,1,2].sort((a,b)=>size[b]-size[a]);let vert=!!o.vert,yd=null;
  if(!vert&&Math.abs(_ax[ord[0]].y)>0.7)vert=true;
  if(vert){for(const i of ord)if(Math.abs(_ax[i].y)<0.7){yd=_ax[i];break;}}else yd=_ax[ord[0]];
  let yaw=yd?Math.atan2(yd.z,yd.x):0;yaw=((yaw%Math.PI)+Math.PI)%Math.PI;const yq=Math.round(yaw/Math.PI*64)%64;
  const seed=((o.seed??Math.floor(Math.abs(Math.sin(_p.x*12.99+_p.z*78.23)*43758.5)))%8+8)%8;
  const code=((seed*2+(vert?1:0))*64+yq)*8+(sp&7);
  if(!box){B.add(G,M,color,k,-(1+code+0.05+0.9));return;}
  const e=M.elements,px=e[12],py=e[13],pz=e[14],oy=B.o&&B.o.single?0:ofs(px,pz),h=[size[0]/2,size[1]/2,size[2]/2];
  const r00=e[0],r01=e[1],r02=e[2],r10=e[4],r11=e[5],r12=e[6],r20=e[8],r21=e[9],r22=e[10];
  B.add(G,M,color,k,(X,Y,Z)=>{const dx=X-px,dy=Y-oy-py,dz=Z-pz;const l=[r00*dx+r01*dy+r02*dz,r10*dx+r11*dy+r12*dz,r20*dx+r21*dy+r22*dz];
    let on=0,a=1e9;for(let i=0;i<3;i++){const d=h[i]-Math.abs(l[i]);if(d<2e-4)on++;else if(d<a)a=d;}
    const r=on>=2?0:Math.min(1,a/BAND);return -(1+code+0.05+0.9*r);});}

if(typeof window!=='undefined')window.__wood=WG;
