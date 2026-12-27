// ============================================================================
//  streetgnd: the street underfoot as Old Montréal has it (2026-12-22, the owner: "refine the streets to make it match irl 1:1 old port
//  streets and clean up everything and refine it to look more realistic"). World.js buildGround draws every surface of the town in one
//  material; this adds the wear, on top of the tiled detail and never repeating with it, laid along the street's own frame:
//    asphalt   patches cut and filled again, tar-sealed cracks across, the seam between two passes of the paver, crazing where it is tired,
//              two paler wheel tracks and the oil between them in each lane, a dark gutter
//    setts     courses across the street, stones worn pale where wheels run, dirt and a little moss in the joints of the crown and gutters,
//              beds relaid in another tone, now and then a hole filled with asphalt
//    concrete  1.5 m slabs each its own age, a cracked one here and there, grime by the wall and the kerb, gum
//    pavers    stone to stone and patch to patch tone, damp joints
//    puddles   where the surveyed ground really dips (world.js groundDips), and along some gutters: damp when dry, standing water in the rain
//  All of it from hashes and value noise: no texture units (the ground already uses them all), no extra draws. Fine marks fade out by 110 m.
//  Also here: the worn road paint (paintWorn) and the cast iron of the street, covers, grates and tactile plates, as one atlas (ironAtlas).
//  ?nostreetwear turns the wear off.
// ============================================================================
import {THREE} from './core.js';
import {Q} from './quality.js';
const OFF=/[?&]nostreetwear\b/.test(location.search);

const FUN=`
float sgH(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sgN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(sgH(i),sgH(i+vec2(1.0,0.0)),f.x),mix(sgH(i+vec2(0.0,1.0)),sgH(i+vec2(1.0,1.0)),f.x),f.y);}
float sgPud=0.0,sgRel=0.0,sgHt=0.0;
`;
/* reads: id, idM, sb, sdfOn, i00.. o00.. c00.. w00.., wSt (metres along and across the street), wAl (along and across the floor's own courses: groundlay.js), sMg (the frame's size: 2 + half the roadway's width, +30 for a two-way street; 1 where there is no street), vW, steep, diffuseColor */
const WEAR=`
{float vd=length(vViewPosition),nr=1.0-smoothstep(45.0,110.0,vd),md=1.0-smoothstep(170.0,430.0,vd);
 bool rdA=id>0.5&&id<1.5,rdS=(id>2.5&&id<3.5)||(id>10.5&&id<12.5),wkC=(id>1.5&&id<2.5)||(id>9.5&&id<10.5)||id>14.5,pv=(id>3.5&&id<4.5)||(id>12.5&&id<14.5),lot=id<0.5;
 if(steep<0.5&&md>0.0&&(rdA||rdS||wkC||pv||lot)){
  float L=wSt.x,T=wSt.y,aT=abs(T),fw=max(length(fwidth(vW))*0.6,0.002);
  float bg=sgN(vW*0.105),mo=sgN(vW*0.53+17.0),fi=sgN(vW*3.1+5.0),st=1.0;vec3 C=diffuseColor.rgb;
  float eK=sdfOn?max(sb,0.0):2.5,ot=abs(i00-idM)<0.5?o00:abs(i10-idM)<0.5?o10:abs(i01-idM)<0.5?o01:o11;
  bool rdO=(ot>0.5&&ot<1.5)||(ot>2.5&&ot<3.5)||(ot>10.5&&ot<12.5),wkO=(ot>1.5&&ot<2.5)||(ot>3.5&&ot<4.5)||(ot>9.5&&ot<10.5)||ot>12.5;
  bool kb=sdfOn&&(((rdA||rdS)&&wkO)||((wkC||pv)&&rdO));
  float two=step(30.0,sMg),hw=sMg-2.0-two*30.0;bool lane=(rdA||rdS)&&hw>1.4;
  /* each lane's own middle: one lane down a one-way street, one a side on a two-way */
  float lc=two>0.5?aT-min(hw*0.46,1.95):T,inl=lane?smoothstep(hw+0.3,hw-0.9,aT):0.0;
  float tr=smoothstep(0.50,0.10,abs(abs(lc)-0.80))*inl,oil=smoothstep(0.55,0.0,abs(lc))*inl*(0.35+0.65*sgN(vec2(L*0.31,two*9.0+3.0)));
  /* a cut and its filling: 9 x 2.6 m cells along the street, some of them hold one */
  vec2 pq=wSt/vec2(9.0,2.6);pq.x+=sgH(vec2(floor(pq.y),3.1));vec2 ci=floor(pq),cf=pq-ci;float h=sgH(ci+11.7),di=-1.0;
  if(h<0.15){vec2 a=vec2(0.05+0.40*sgH(ci+1.3),0.06+0.30*sgH(ci+2.9)),b=vec2(0.95-0.35*sgH(ci+4.1),0.94-0.28*sgH(ci+5.3));vec2 dn=min(cf-a,b-cf)*vec2(9.0,2.6);di=min(dn.x,dn.y);}
  if(rdA||lot){
   st*=0.885+0.15*bg+0.12*(mo-0.5)+0.10*(fi-0.5)*nr;
   st*=1.0+0.08*tr*(0.4+0.6*mo)-0.12*oil;/* (2026-12-22: the big clouds of tone calmer: they read as smoke lying on the road) */
   if(di>-0.2){float e=di+(fi-0.5)*0.05,k=smoothstep(-0.012,0.012+fw,e);st*=mix(1.0,h<0.09?0.78:h<0.12?0.90:1.13,k);st*=1.0-0.42*nr*(1.0-smoothstep(0.018,0.045+fw,abs(e)));}
   /* cracks across the street, half of them sealed with a band of tar */
   float cc=floor(L/6.5),ch=sgH(vec2(cc,floor(vW.x*0.0+2.0)));
   float cx=(cc+0.15+0.7*ch)*6.5+1.3*(sgN(vec2(T*0.55,cc*3.7))-0.5)+0.16*(sgN(vec2(T*3.7,cc))-0.5),se=step(0.5,ch);
   if(sgH(vec2(cc,8.3))>0.66&&nr>0.0){float pt=ch>0.75?1.0:smoothstep(0.40,0.48,sgN(vec2(T*0.32+cc*5.1,cc*2.3)));/* (most of them stop part of the way) */float w=mix(0.006,0.028,se)*(0.5+sgN(vec2(T*1.3,cc+4.0)));st*=1.0-nr*mix(0.42,0.34,se)*(1.0-smoothstep(w,w+0.012+fw,abs(L-cx)))*min(1.0,(w+0.006)/fw)*pt;}
   /* the seam between two passes of the paver, opened up along the middle */
   {float s0=T-(two>0.5?0.18:hw*0.28)-0.10*(sgN(vec2(L*0.21,2.7))-0.5)-0.03*(sgN(vec2(L*2.3,1.1))-0.5);st*=1.0-nr*0.38*smoothstep(0.30,0.55,sgN(vec2(L*0.085,6.1)))*(1.0-smoothstep(0.006,0.020+fw,abs(s0)))*min(1.0,0.012/fw);}
   #ifndef SG_LO
   /* crazing: the creases of the noise, only where the ground is tired */
   {float wz=smoothstep(0.66,0.82,sgN(vW*0.21+41.0))*nr*(1.0-smoothstep(14.0,34.0,vd));if(wz>0.0){vec2 v5=vW*9.5+0.8*vec2(sgN(vW*5.4),sgN(vW*5.4+9.0));float c1=min(abs(sgN(v5)-0.5),abs(sgN(v5.yx*1.31+13.0)-0.5));st*=1.0-0.10*wz*(1.0-smoothstep(0.015,0.06+fw*4.0,c1));}}
   #endif
   if(kb)st*=mix(0.60,1.0,smoothstep(0.04,0.42+0.45*mo,eK));
   sgRel=0.35;
  }else if(rdS){
   float lj=dot(detl,vec3(0.333)),jt=1.0-smoothstep(0.16,0.40,lj);
   st*=0.86+0.22*bg+0.16*(mo-0.5);
   st*=1.0+0.16*tr*(0.5+0.5*mo)-0.10*oil;
   if(di>-0.2){float k=smoothstep(-0.02,0.02+fw,di+(fi-0.5)*0.14);if(h<0.035)C=mix(C,vec3(0.135,0.134,0.133)*(0.85+0.3*fi),k);else if(h<0.16)st*=mix(1.0,h<0.10?0.86:1.12,k);}
   /* dirt packed in the joints, a green cast to it where no wheel goes */
   float qu=(1.0-tr)*(lane?mix(0.45,1.0,smoothstep(hw*0.45,hw,aT)):0.8);
   C=mix(C,vec3(0.105,0.100,0.074)*(0.8+0.5*mo)+vec3(0.0,0.012,0.0)*qu,jt*nr*(0.35+0.40*qu));
   if(kb)st*=mix(0.66,1.0,smoothstep(0.04,0.55+0.3*mo,eK));
   sgRel=1.0;
  }else if(wkC){
   vec2 q=wAl/1.5,sl=floor(q),sf=q-sl;float s=sgH(sl+5.3);
   st*=0.90+0.17*s+0.14*(bg-0.5)+0.08*(mo-0.5);if(s>0.93)st*=1.10;
   if(s<0.11&&nr>0.0){float u=s/0.11;float d=abs(sf.x-0.5-(sf.y-0.5)*(u*2.4-1.2)-0.16*(sgN(wAl*2.7)-0.5))*1.5;st*=1.0-0.40*nr*(1.0-smoothstep(0.004,0.014+fw,d))*min(1.0,0.012/fw);}
   #ifndef SG_LO
   if(vd<26.0){vec2 g=vW*2.3,gi=floor(g);float gh=sgH(gi+71.0);if(gh>0.90){vec2 o=vec2(sgH(gi+1.1),sgH(gi+2.2))*0.6+0.2;st*=1.0-0.20*(1.0-smoothstep(26.0*0.6,26.0,vd))*(1.0-smoothstep(0.045,0.075,length(g-gi-o)));}}
   #endif
   st*=1.0-0.13*smoothstep(0.52,0.74,sgN(vW*0.9+23.0))*mo;
   if(sdfOn)st*=mix(kb?0.80:0.86,1.0,smoothstep(0.05,0.38+0.4*mo,eK));
   sgRel=0.22;
  }else{
   st*=0.88+0.20*bg+0.14*(mo-0.5);float lj=dot(detl,vec3(0.333));C=mix(C,C*vec3(0.66,0.66,0.60),(1.0-smoothstep(0.24,0.50,lj))*nr*0.7);
   if(di>-0.2&&h<0.10)st*=mix(1.0,1.10,smoothstep(-0.02,0.02+fw,di));
   if(sdfOn)st*=mix(0.84,1.0,smoothstep(0.05,0.5,eK));sgRel=0.6;
  }
  /* the dips */
  {float dp=(c00.b<0.49?c00.b:0.0)*w00+(c10.b<0.49?c10.b:0.0)*w10+(c01.b<0.49?c01.b:0.0)*w01+(c11.b<0.49?c11.b:0.0)*w11;dp*=2.1;
   if(kb&&(rdA||rdS))dp=max(dp,0.62*smoothstep(0.95,0.10,eK)*smoothstep(0.66,0.80,sgN(vec2(L*0.13,(T>0.0?3.0:7.0)))));
   if(dp>0.02){dp+=((mo-0.5)*0.42+(fi-0.5)*0.12)*smoothstep(0.02,0.25,dp);float dm=smoothstep(0.16,0.55,dp),wt=mix(0.62,0.34,uWet);sgPud=smoothstep(wt,wt+0.07,dp)*mix(0.14,1.0,uWet)*(1.0-smoothstep(60.0,120.0,vd));/* (2026-12-22: dry, the dips are a faint tide mark, not black blots) */
    st*=1.0-mix(0.09,0.24,uWet)*dm;C=mix(C,C*0.34+vec3(0.010,0.014,0.020),sgPud);sgRel*=1.0-sgPud;}}
  diffuseColor.rgb=C*mix(1.0,st,md);sgHt=dot(detl,vec3(0.333))*(1.0-smoothstep(9.0,26.0,vd));
 }}
`;
/* the stones stand proud of their joints: the ground's normal leans with the detail (near the camera only) */
const REL=`
#ifndef SG_LO
if(sgHt>0.0&&sgRel>0.0){vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);float hx=clamp(dFdx(sgHt),-0.35,0.35),hy=clamp(dFdy(sgHt),-0.35,0.35);vec3 gd=sign(dt)*(hx*r1+hy*r2)*0.011*sgRel;normal=normalize(max(abs(dt),1e-9)*normal+gd);}
#endif
`;
/** patches the ground material (after world.js has written it, before natGround): needs its names, and leaves it alone if one is gone */
export function streetGround(sh){if(OFF)return;try{const f=sh.fragmentShader;const miss=['gSpec=surfSpec(id);','vec2 wAl=','vec2 wSt=','bool sdfOn=','vec3 detl=','float sMg=','float steep=','void main() {'].filter(s=>!f.includes(s));if(miss.length){console.warn('[street ground] shader changed, left plain:',miss.join(' '));return;}
    sh.fragmentShader=f.replace('void main() {',(Q.low?'#define SG_LO\n':'')+FUN+'\nvoid main() {').replace('gSpec=surfSpec(id);','gSpec=surfSpec(id);\n'+WEAR).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+REL)
      .replace('#include <lights_phong_fragment>','specularStrength=max(specularStrength,sgPud*mix(0.30,1.3,uWet));\n#include <lights_phong_fragment>');
  }catch(e){console.warn('[street ground] shader failed',e);}}

/* (2026-12-23, Step 2 realism, the owner: "Contact: ambient occlusion where objects meet the ground, dirt at wall bases, no floating props")
   the grime where the pavement meets a wall: the dust the rain splashes back and the sweepings that never leave the foot of a front, a
   hand's width of it dark, fading out over a metre and a half, heavier in the inside corners and at a street door's threshold. The distance
   to the wall comes in the id map's blue (world.js bakeWallField: 128 at the wall or under it, 254 at 2.5 m), from the four cells the
   ground already reads for its surfaces, weighed as it weighs them: no texture unit (the ground has none left), no draw. Its edge is
   ragged with value noise, never a ruled line. Human vision only (uBakeOn, world.js BAKE); soft ground (dust, boards, lawn, mulch) takes
   less of it */
const GRIME=`
{float gd=w00*((c00.b>0.5&&c00.b<0.998)?(c00.b*255.0-128.0)/42.0-0.5:2.6)+w10*((c10.b>0.5&&c10.b<0.998)?(c10.b*255.0-128.0)/42.0-0.5:2.6)
  +w01*((c01.b>0.5&&c01.b<0.998)?(c01.b*255.0-128.0)/42.0-0.5:2.6)+w11*((c11.b>0.5&&c11.b<0.998)?(c11.b*255.0-128.0)/42.0-0.5:2.6);
 if(uBakeOn>0.5&&gd<2.5&&steep<0.5){float gn=bgN(vW*1.7)*0.6+bgN(vW*5.3+9.1)*0.4;
  float band=(1.0-smoothstep(0.0,0.75+0.35*gn,gd))*0.75+(1.0-smoothstep(0.3,1.7+0.6*gn,gd))*0.4;/* (the 1 m cells put a wall's foot 0.3-0.6 m into the field) */
  float soft=(id>4.5&&id<9.5)?0.45:1.0;
  diffuseColor.rgb*=mix(vec3(1.0),vec3(0.52,0.50,0.46),clamp(band*uGrimeK*soft,0.0,1.0));}}
`;
/** world.js buildGround: the grime at the walls' feet (on: 1 to draw it, k: its strength; both shared uniforms) */
export function groundGrime(sh,on,k){try{const f=sh.fragmentShader;const miss=['gSpec=surfSpec(id);','float steep=','void main() {','c00','w00'].filter(s=>!f.includes(s));if(miss.length){console.warn('[ground grime] shader changed, left plain:',miss.join(' '));return;}
    Object.assign(sh.uniforms,{uBakeOn:on,uGrimeK:k});
    sh.fragmentShader=f.replace('void main() {','uniform float uBakeOn,uGrimeK;\nfloat bgH(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\nfloat bgN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(bgH(i),bgH(i+vec2(1.0,0.0)),f.x),mix(bgH(i+vec2(0.0,1.0)),bgH(i+vec2(1.0,1.0)),f.x),f.y);}\nvoid main() {')
      .replace('gSpec=surfSpec(id);','gSpec=surfSpec(id);\n'+GRIME);
  }catch(e){console.warn('[ground grime] shader failed',e);}}

/** road paint worn by tyres and ploughs: chips and thin places by world position, a paler ghost left where it has gone */
export function paintWorn(m){if(OFF)return m;const ob=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(ob)ob.call(m,sh,r);
    sh.vertexShader='varying vec2 vPw;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvPw=(modelMatrix*vec4(transformed,1.0)).xz;');
    sh.fragmentShader='varying vec2 vPw;\n'+FUN.replace('float sgPud=0.0,sgRel=0.0,sgHt=0.0;','')+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float w=sgN(vPw*0.35)*0.5+sgN(vPw*2.1+3.0)*0.3+sgN(vPw*9.0)*0.2;if(w>0.665)discard;diffuseColor.rgb*=mix(1.0,0.62,smoothstep(0.38,0.66,w))*(0.92+0.16*sgN(vPw*23.0));}');};
  const k=m.customProgramCacheKey?m.customProgramCacheKey():'';m.customProgramCacheKey=()=>k+'|worn';m.needsUpdate=true;return m;}

/* the street's cast iron, 256 px a piece in a row of four by two: 0 a round cover with a waffle, 1 a round cover with rings and slots,
   2 a gutter grate, 3 a small valve cap, 4 a tactile plate, 5 a square utility cover, 6 and 7 the two covers in their collar of newer asphalt */
export const IRON={cols:4,rows:2};
export function ironUV(g,k){const u=g.attributes.uv,cx=(k%4)/4,cy=1-(Math.floor(k/4)+1)/2,e=0.004;for(let i=0;i<u.count;i++)u.setXY(i,cx+e+u.getX(i)*(0.25-2*e),cy+e+u.getY(i)*(0.5-2*e));return g;}
export function ironAtlas(){const S=256,c=document.createElement('canvas');c.width=S*4;c.height=S*2;const g=c.getContext('2d');let sd=7;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  const at=(k,fn)=>{g.save();g.translate((k%4)*S,Math.floor(k/4)*S);g.beginPath();g.rect(0,0,S,S);g.clip();fn();g.restore();};
  const rust=(n,a)=>{for(let i=0;i<n;i++){const x=rn()*S,y=rn()*S,r=2+rn()*16;g.fillStyle=rn()<0.5?`rgba(96,60,34,${a*rn()})`:`rgba(18,18,20,${a*rn()})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();}};
  const disc=(r,f)=>{g.fillStyle=f;g.beginPath();g.arc(S/2,S/2,r,0,Math.PI*2);g.fill();};
  const round=(inner)=>{disc(126,'#2a2928');disc(119,'#53514d');disc(112,'#1b1a1a');disc(109,'#45433f');g.save();g.beginPath();g.arc(S/2,S/2,106,0,Math.PI*2);g.clip();inner();rust(60,0.22);g.restore();};
  at(0,()=>round(()=>{for(let y=0;y<S;y+=17)for(let x=0;x<S;x+=17){g.fillStyle='#6a6761';g.fillRect(x+3,y+3,10,10);g.fillStyle='#2c2b29';g.fillRect(x+3,y+12,10,2);}for(const [x,y] of [[128,46],[128,210]]){g.fillStyle='#121212';g.beginPath();g.ellipse(x,y,11,6,0,0,7);g.fill();}}));
  at(1,()=>round(()=>{g.lineWidth=5;for(let r=16;r<106;r+=15){g.strokeStyle='#6b6862';g.beginPath();g.arc(S/2,S/2,r,0,7);g.stroke();}for(let i=0;i<16;i++){const a=i*Math.PI/8;g.fillStyle='#141414';g.save();g.translate(S/2+Math.cos(a)*84,S/2+Math.sin(a)*84);g.rotate(a);g.fillRect(-10,-3,20,6);g.restore();}g.fillStyle='#5a5751';g.beginPath();g.arc(S/2,S/2,20,0,7);g.fill();}));
  at(2,()=>{g.fillStyle='#4a4844';g.fillRect(0,0,S,S);g.fillStyle='#5d5a54';g.fillRect(6,6,S-12,S-12);for(let i=0;i<2;i++)for(let y=0;y<9;y++){g.fillStyle='#0a0a0b';g.fillRect(20+i*114,18+y*25,102,14);g.fillStyle='#74716a';g.fillRect(20+i*114,16+y*25,102,2);}rust(50,0.2);});
  at(3,()=>{disc(120,'#1f1e1e');disc(108,'#5a5852');disc(78,'#2a2928');disc(70,'#4f4c47');g.fillStyle='#17171a';g.fillRect(104,120,48,16);rust(24,0.25);});
  at(4,()=>{g.fillStyle='#6b6a68';g.fillRect(0,0,S,S);g.fillStyle='#7a7976';g.fillRect(5,5,S-10,S-10);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const X=20+x*31,Y=20+y*31;g.fillStyle='#4c4b49';g.beginPath();g.arc(X+1.5,Y+2.5,10,0,7);g.fill();g.fillStyle='#a19f9a';g.beginPath();g.arc(X,Y,8.5,0,7);g.fill();}rust(26,0.12);});
  at(5,()=>{g.fillStyle='#2b2a29';g.fillRect(0,0,S,S);g.fillStyle='#575550';g.fillRect(8,8,S-16,S-16);g.strokeStyle='#6d6a64';g.lineWidth=4;for(let i=-S;i<S*2;i+=20){g.beginPath();g.moveTo(i,8);g.lineTo(i+S-16,S-8);g.stroke();g.beginPath();g.moveTo(i,S-8);g.lineTo(i+S-16,8);g.stroke();}g.fillStyle='#141414';g.fillRect(30,120,22,10);g.fillRect(204,120,22,10);rust(40,0.2);});
  /* 6, 7: the same two covers let into the roadway, each in its collar of newer asphalt */
  /* (2026-12-22: it was a dark crooked plate with a black line round it, and read as a slab lying on the road. Now a round patch a shade off the roadway,
     its grain thinning out to nothing at the edge, flush with the street) */
  const collar=k=>at(6+k,()=>{const a0=rn()*7,a1=rn()*7,R=a=>S*(0.415+0.016*Math.sin(a*2+a0)+0.011*Math.sin(a*5+a1));for(let i=0;i<30000;i++){const a=rn()*Math.PI*2,d=Math.sqrt(rn()),e=(1-d)/0.16;if(e<1&&rn()>e*e*(3-2*e))continue;const v=87+rn()*28|0,q=1.4+rn()*2.2,r=R(a)*1.12*d;g.fillStyle=`rgb(${v},${v},${v+1})`;g.fillRect(S/2+Math.cos(a)*r-q/2,S/2+Math.sin(a)*r-q/2,q,q);}
    g.drawImage(c,k*S,0,S,S,S*0.19,S*0.19,S*0.62,S*0.62);});collar(0);collar(1);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
