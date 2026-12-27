// ============================================================================
//  Ruelle des Fortifications, the forgotten wall (2026-12-27, the brief's Step 6). IMAGINED, all of it, on the Alive layer (S.noAlive hides and stops it).
//    THE WATCH   three guards walk the line of the old wall as shadows on the long blank one. A lamp nobody sees goes along with each. They come up as Miko
//                gets near, faint by day, strong after dark. If she stands still the nearest one walks up, turns, and salutes her,
//                and leaves her a bone made of shadow. She can eat it.
//    THE KITCHENS two extractor fans, three low grilles that steam, a cook out for air.
//    THE BULB    one bare bulb on a wire over the alley, never quite at rest.
//    and steps, now and then, where there is nobody.
//  Draws: the fixed and turning things 1, the steam and the bulb's glow 1, the guards 1.
// ============================================================================
import {THREE,S,scene,camera,clamp,uTime,uWind} from './core.js';
import {CLK} from './daytime.js';
import * as K from './streetkit.js';
const PI=Math.PI,TAU=PI*2,{snd,rng}=K,IRON=0x2a2b2e,ZINC=0x5e6466;
let L=null,A=null,err=0;
const lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
/* how far the drawn walls stand from the middle of the alley, read off them: [along, out] */
const WALL=[[108,3.87],[117,3.48],[132,3.44],[135,3.80],[159,3.65],[162,3.72],[195,3.44],[198,3.15],[206,3.13]],BRICK=[[75,2.60],[93,2.77],[171,2.13],[204,2.71]];
const out=(T,s)=>{for(let i=1;i<T.length;i++)if(s<=T[i][0]){const a=T[i-1],b=T[i];return a[1]+(b[1]-a[1])*clamp((s-a[0])/(b[0]-a[0]),0,1);}return T[T.length-1][1];};
const BEAT=[137.5,193],FAN=[[86,2.95],[186.4,2.75]],VENT=[[87.6,0.42],[184.6,0.4],[195.6,0.42]],BULB=122;

/* ---------------------------------------------------------------- pictures laid on a wall or the ground: one draw, moved from here (youville.js and waterfront.js use it too).
   four corners' worth of place each: iP the middle (x, y, z) and a free number, iX and iY the two half sides, iK four free numbers. out: light (rgb) and dark (a) */
export class Pics{
  constructor(n,frag,uniforms,name){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const at=(k,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a;};
    this.P=at('iP',4);this.X=at('iX',3);this.Y=at('iY',3);this.K=at('iK',4);this.n=n;g.instanceCount=n;
    const m=new THREE.ShaderMaterial({uniforms:{uT:uTime,uGl:K.U.uGl,uDay:K.U.uDay,uGu:K.U.uGu,...uniforms},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
      vertexShader:'attribute vec4 iP,iK;attribute vec3 iX,iY;varying vec2 vU;varying vec4 vK;varying vec3 vW;varying float vF;void main(){vU=position.xy;vK=iK;vF=iP.w;vW=iP.xyz+iX*position.x+iY*position.y;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0);}',
      fragmentShader:'varying vec2 vU;varying vec4 vK;varying vec3 vW;varying float vF;uniform float uT,uGl,uDay,uGu;\nfloat h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n'+frag});
    this.m=new THREE.Mesh(g,m);this.m.name=name;this.m.frustumCulled=false;this.m.matrixAutoUpdate=false;this.m.renderOrder=3;this.m.userData={noSun:true,noFig:true,noTiny:true,noOcc:true};this.m.raycast=()=>{};K.camIgnore(this.m);}
  /* upright on a wall: x, y, z its middle, tx tz along the wall */
  wall(i,x,y,z,tx,tz,hw,hh,f=0){this.P.setXYZW(i,x,y,z,f);this.X.setXYZ(i,tx*hw,0,tz*hw);this.Y.setXYZ(i,0,hh,0);}
  /* flat on the ground, turned */
  flat(i,x,y,z,yaw,hw,hd,f=0){const c=Math.cos(yaw),s=Math.sin(yaw);this.P.setXYZW(i,x,y,z,f);this.X.setXYZ(i,c*hw,0,-s*hw);this.Y.setXYZ(i,-s*hd,0,-c*hd);}
  k(i,a,b,c,d){this.K.setXYZW(i,a,b,c,d);}
  flush(){this.P.needsUpdate=this.X.needsUpdate=this.Y.needsUpdate=this.K.needsUpdate=true;}
}

// ---------------------------------------------------------------- the guards, drawn: ten steps of a walk, then seven of a turn and a salute
const CW=192,CH=288,NC=10,PX=CH/2.6;/* a cell is 1.73 m by 2.6 m, the feet 0.08 up */
function sheet(){const c=document.createElement('canvas');c.width=CW*NC;c.height=CH*2;const g=c.getContext('2d');g.fillStyle=g.strokeStyle='#fff';g.lineCap=g.lineJoin='round';
  const cap=(a,ra,b,rb)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;g.beginPath();g.moveTo(a[0]+nx*ra,a[1]+ny*ra);g.lineTo(b[0]+nx*rb,b[1]+ny*rb);g.lineTo(b[0]-nx*rb,b[1]-ny*rb);g.lineTo(a[0]-nx*ra,a[1]-ny*ra);g.fill();for(const [p,r] of [[a,ra],[b,rb]]){g.beginPath();g.arc(p[0],p[1],r,0,TAU);g.fill();}};
  const poly=P=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();},cell=(i,fn)=>{g.save();g.beginPath();g.rect((i%NC)*CW,Math.floor(i/NC)*CH,CW,CH);g.clip();g.translate((i%NC+0.5)*CW,(Math.floor(i/NC)+1)*CH-0.08*PX);g.scale(PX,-PX);fn();g.restore();};
  /* the long gun: stock at a, muzzle at b, a blade past it */const gun=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,p=(t,o=0)=>[a[0]+ux*t-uy*o,a[1]+uy*t+ux*o];poly([p(0,-0.045),p(0,0.05),p(0.3,0.03),p(l,0.014),p(l,-0.014),p(0.3,-0.022)]);poly([p(l-0.06,0.01),p(l+0.36,0.004),p(l+0.36,-0.004),p(l-0.06,-0.016)]);cap(p(0.36,-0.045),0.012,p(0.3,-0.06),0.012);};
  /* the hat: three corners turned up */const hat=(x,y,k)=>{poly(k?[[x-0.2,y+0.02],[x-0.17,y+0.1],[x-0.05,y+0.08],[x,y+0.17],[x+0.05,y+0.08],[x+0.17,y+0.1],[x+0.2,y+0.02],[x,y-0.015]]:[[x-0.19,y+0.1],[x-0.13,y+0.02],[x-0.02,y-0.01],[x+0.13,y+0.0],[x+0.24,y+0.045],[x+0.12,y+0.11],[x+0.03,y+0.15],[x-0.08,y+0.13]]);};
  for(let f=0;f<10;f++)cell(f,()=>{const u=f/10*TAU,bob=0.022*Math.cos(u*2),leg=(a)=>{const s=Math.sin(a),lift=Math.max(0,Math.cos(a)),hp=[0.0,0.93+bob],k=[hp[0]+s*0.2+0.05*lift,0.5+bob+0.05*lift],ft=[s*0.34-0.03*lift,0.05+0.12*lift*(s<0.4?1:0.3)];cap(hp,0.085,k,0.062);cap(k,0.062,ft,0.042);cap(ft,0.04,[ft[0]+0.15,ft[1]-0.012+0.02*lift],0.028);};leg(u);leg(u+PI);
    /* the coat: waist, the tails swinging behind */const sw=0.05*Math.sin(u*2);poly([[0.13,1.44+bob],[0.15,1.2+bob],[0.12,1.0+bob],[0.2,0.62+bob-sw*0.4],[0.02,0.56+bob],[-0.27-sw,0.6+bob],[-0.15,1.0+bob],[-0.14,1.25+bob],[-0.12,1.46+bob]]);cap([0,1.4+bob],0.12,[0,1.05+bob],0.115);
    /* the arm that swings */const a=Math.sin(u)*0.5,e=[-0.02-Math.sin(a)*0.27,1.4+bob-Math.cos(a)*0.27];cap([0,1.41+bob],0.058,e,0.05);cap(e,0.052,[e[0]+0.05-Math.sin(a)*0.2,e[1]-0.24],0.04);
    /* the arm with the gun on the shoulder */cap([0.0,1.4+bob],0.06,[0.12,1.16+bob],0.05);cap([0.12,1.16+bob],0.05,[0.27,1.2+bob],0.04);gun([0.3,1.12+bob],[-0.33,1.98+bob]);
    cap([0.01,1.46+bob],0.055,[0.03,1.58+bob],0.05);g.beginPath();g.ellipse(0.045,1.665+bob,0.092,0.118,-0.1,0,TAU);g.fill();poly([[0.12,1.7+bob],[0.165,1.65+bob],[0.12,1.625+bob]]);cap([-0.05,1.62+bob],0.03,[-0.1,1.5+bob],0.018);hat(0.02,1.735+bob,0);});
  /* q: 0 half turned to 1 facing out; r: how far up the hand is */const front=(q,r)=>{const w=lerp(0.7,1,q);for(const s of [-1,1]){cap([s*0.075*w,0.9],0.085,[s*0.085*w,0.48],0.062);cap([s*0.085*w,0.48],0.06,[s*0.09*w,0.05],0.045);cap([s*0.09*w,0.045],0.045,[s*0.15*w,0.035],0.032);}poly([[0.19*w,1.45],[0.155*w,1.12],[0.145*w,1.0],[0.25*w,0.58],[0,0.54],[-0.25*w,0.58],[-0.145*w,1.0],[-0.155*w,1.12],[-0.19*w,1.45]]);cap([-0.13*w,1.42],0.07,[0.13*w,1.42],0.07);
    /* the gun stood by the foot */cap([-0.19*w,1.41],0.058,[-0.3*w,1.17],0.05);cap([-0.3*w,1.17],0.05,[-0.36*w,1.3],0.042);gun([-0.38*w,0.03],[-0.36*w,1.5]);
    /* the hand up to the hat */const a0=[0.27*w,1.14],a1=[0.44,1.45],b0=[0.29*w,0.9],b1=[0.17,1.68],e=[lerp(a0[0],a1[0],r),lerp(a0[1],a1[1],r)],h=[lerp(b0[0],b1[0],r)+Math.sin(r*PI)*0.2,lerp(b0[1],b1[1],r)];cap([0.19*w,1.41],0.058,e,0.05);cap(e,0.05,h,0.038);if(r>0.5)cap(h,0.034,[h[0]-0.09,h[1]+0.045],0.018);
    cap([0,1.46],0.056,[0,1.57],0.052);g.beginPath();g.ellipse(0,1.665,0.1,0.12,0,0,TAU);g.fill();hat(0,1.74,1);};
  [[0,0],[1,0],[1,0.3],[1,0.62],[1,0.88],[1,1],[1,0.97]].forEach(([q,r],i)=>cell(10+i,()=>front(q,r)));
  /* the bone he leaves: whole, one bite, nearly gone */for(let b=0;b<3;b++)cell(17+b,()=>{g.translate(0,0.5);g.rotate(0.16);cap([-0.25,0],0.06,[0.25,0],0.06);for(const s of [-1,1])for(const q of [-1,1]){g.beginPath();g.arc(s*0.30,q*0.075,0.095,0,TAU);g.fill();}
    if(b){g.globalCompositeOperation='destination-out';for(const [x,y,r] of b>1?[[0.30,0,0.2],[0.12,0.09,0.13],[0.02,-0.08,0.12],[-0.06,0.06,0.09]]:[[0.36,0.09,0.12],[0.24,0.13,0.09],[0.38,-0.03,0.08]]){g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}g.globalCompositeOperation='source-over';}});
  const t=new THREE.CanvasTexture(c);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;return t;}
const FRAG=`uniform sampler2D uS;void main(){
  /* vK: frame, how much there, which way, how lit; the picture is 3.6 wide, 3.0 high, the figure's cell in the middle of its foot */
  vec2 m=vec2(vU.x*1.8,(vU.y+1.0)*1.5);float x=m.x*vK.z/1.733+0.5,y=(m.y)/2.6;float fr=floor(vK.x+0.5);float a=0.0;
  if(x>0.01&&x<0.99&&y>0.005&&y<0.995){vec2 o=vec2(mod(fr,10.0),1.0-floor(fr/10.0));vec2 d=vec2(0.0028,0.0062);vec2 q=vec2((o.x+x)/10.0,(o.y+y)*0.5);
    /* the edge is softer up the wall, as a shadow's is */float s=0.5+y*1.3;a=(texture2D(uS,q).a*2.0+texture2D(uS,q+d*vec2(s,0.0)).a+texture2D(uS,q-d*vec2(s,0.0)).a+texture2D(uS,q+d*vec2(0.0,s)).a+texture2D(uS,q-d*vec2(0.0,s)).a)/6.0;}
  float r=length(vec2(m.x*0.62,(m.y-1.25)*0.72));float pool=smoothstep(1.08,0.15,r)*(0.96+0.04*sin(uT*9.0+vF*7.0));
  if(vF>2.5)pool=smoothstep(0.95,0.1,length(vec2(m.x*0.95,(m.y-0.5)*1.25)))*0.62;/* the bone's own small light */
  float g=0.86+0.28*n2(vW.xy*7.0+vW.z*5.0);float lit=pool*vK.w*vK.y;
  gl_FragColor=vec4(vec3(1.0,0.66,0.33)*lit*0.34*g*(1.0-a),a*vK.y*mix(0.36,0.90,vK.w));}`;

// ---------------------------------------------------------------- building
function build(){const F=new K.Bld(),fx=[];A={on:null,t:0,T:{},P:{},lamps:[],still:0,next:8,step:0,G:[]};
  const at=(s,v,h)=>{const [x,z]=L.at(s,v);return [x,K.ground(...L.at(s,v*0.8))+h,z];};
  /* ---- the fans: a hood box on the bricks, a ring, a guard of bars, five blades on a hub */
  A.fan=[];FAN.forEach(([s,h],i)=>{const v=out(BRICK,s)-0.004,[x,y,z]=at(s,v,h),yaw=L.yaw(s,'-v');F.bone=0;F.on(x,y,z,yaw);const R=0.31;
    for(const q of [-1,1]){F.box(q*0.37,0,0.12,0.03,0.77,0.24,ZINC);F.box(0,q*0.37,0.12,0.71,0.03,0.24,ZINC);}F.j=0;F.box(0,0,0.008,0.7,0.7,0.01,0x0c0c0d,0,0,0,0.001);F.j=0.07;F.ring(0,0,0.2,R+0.02,0.024,0x4e5355,0,0,28,6);
    for(let k=-3;k<=3;k++)F.rod([k*0.09,-Math.sqrt(0.105-(k*0.09)**2),0.235],[k*0.09,Math.sqrt(0.105-(k*0.09)**2),0.235],0.006,IRON,5);F.ring(0,0,0.235,0.19,0.006,IRON,0,0,24,5);F.rod([0,0,0.02],[0,0,0.1],0.05,IRON,10);
    /* the flue going up from it, two straps, the grease under it */F.box(0,0.5,0.1,0.24,0.28,0.18,ZINC);F.box(0,1.3,0.1,0.2,1.4,0.16,ZINC);for(const q of [0.8,1.7])F.box(0,q,0.1,0.24,0.03,0.185,0x474c4e);F.box(0.04,-0.62,0.003,0.3,0.42,0.004,0x3a2420,0,0,0,0.001);F.box(-0.06,-0.9,0.003,0.1,0.3,0.004,0x3a2420,0,0,0,0.001);
    F.bone=1+i;F.on(0,0,0,0);F.add(new THREE.CylinderGeometry(0.055,0.055,0.05,12),0x4a4d50,K.mx(0,0,0,PI/2));for(let b=0;b<5;b++){const a=b/5*TAU;F.box(Math.cos(a)*0.165,Math.sin(a)*0.165,0,0.23,0.125,0.006,0x80868a,0.5,0,a,0.002);}F.bone=0;
    const c=Math.cos(yaw),n=Math.sin(yaw);A.fan.push({m:new THREE.Matrix4().makeRotationY(yaw).setPosition(x+n*0.14,y,z+c*0.14),x,z,a:0,w:i?5.2:7.5});for(let k=0;k<3;k++)fx.push({x:x+n*0.34,y:y+0.05,z:z+c*0.34,k:5,size:0.55,g:1});});
  /* ---- the grilles at foot height: a frame, slats, warm air */
  VENT.forEach(([s,h],i)=>{const v=out(BRICK,s)-0.004,[x,y,z]=at(s,v,h),yaw=L.yaw(s,'-v');F.on(x,y,z,yaw);F.j=0;F.box(0,0,0.006,0.6,0.34,0.008,0x0a0a0b,0,0,0,0.001);F.j=0.07;for(const q of [-1,1]){F.box(q*0.32,0,0.03,0.04,0.42,0.06,IRON);F.box(0,q*0.19,0.03,0.6,0.04,0.06,IRON);}for(let k=0;k<6;k++)F.box(0,-0.14+k*0.056,0.034,0.6,0.008,0.05,0x54585a,0.6,0,0,0.001);
    const c=Math.cos(yaw),n=Math.sin(yaw);for(let k=0;k<6;k++)fx.push({x:x+n*0.12+c*(k-2.5)*0.09,y:y-0.08,z:z+c*0.12-n*(k-2.5)*0.09,k:5,size:0.8+0.1*(k%3),g:i===1?1:2});});
  /* ---- the bulb: a wire from wall to wall, a hook at each end, the flex, the bulb in its bakelite */
  {const va=out(WALL,BULB),vb=2.66,h=4.75,a=at(BULB,-va,h),b=at(BULB,vb,h),m=at(BULB,0,h-0.3);A.bulb={x:m[0],y:m[1],z:m[2],a:0};F.on(0,0,0,0);F.tube([a,[lerp(a[0],m[0],0.5),m[1]+0.075,lerp(a[2],m[2],0.5)],m,[lerp(b[0],m[0],0.5),m[1]+0.075,lerp(b[2],m[2],0.5)],b],0.008,IRON,5,24);
    for(const p of [a,b])F.sph(p[0],p[1],p[2],0.045,0x5b5f61,8,6);F.bone=3;F.rod([0,0,0],[0,-0.82,0],0.0055,0x1c1c1e,5);F.lathe([[0.008,-0.8],[0.03,-0.83],[0.034,-0.9],[0.026,-0.93]],0x1a1512,12);F.e=-1.15;F.lathe([[0.022,-0.925],[0.03,-0.95],[0.054,-1.0],[0.05,-1.04],[0.026,-1.072],[0,-1.08]],0xffd9a0,14);F.e=0;F.bone=0;fx.push({x:m[0],y:m[1]-1.0,z:m[2],k:3,size:1.5,g:0},{x:m[0],y:m[1]-1.0,z:m[2],k:6,size:0.55,g:0});
    A.lamps.push(K.lamp(m[0],m[1]-1.0,m[2],0xffb868,7.5,11,4));A.bl=A.lamps[0];}
  A.box=K.propMesh(F,{bones:4,name:'fortif-things'});A.fx=new K.Fx(fx,'fortif-steam');A.fx.lv[0]=1;
  A.pic=new Pics(4,FRAG,{uS:{value:sheet()}},'fortif-watch');
  {const [x,z]=L.at(165,-2);A.gl=K.lamp(x,K.ground(x,z)+2.1,z,0xffa860,4.2,6.5,-1);A.lamps.push(A.gl);}
  for(let i=0;i<3;i++)A.G.push({s:lerp(BEAT[0],BEAT[1],[0.14,0.52,0.86][i]),d:i%2?-1:1,u:i*0.31,f:0,w:0,vis:0,st:'walk',t:0,sp:0.72+i*0.05});
  A.uB=A.box.material.userData.uB.value;const grp=A.grp=new THREE.Group();grp.name='fortif';grp.add(A.box,A.fx.m,A.pic.m);grp.matrixAutoUpdate=false;scene.add(grp);K.camIgnore(A.fx.m);
  /* ---- the cook, out for air by the kitchen door; somebody with a camera */
  A.P.cook=new K.Actor(L,{kit:'man',seed:12107,hat:'n',clips:['idle','smoke','yawn','lookUp','stretch','nod'],dress:fl=>{fl.pal[1]=fl.pal[2]=fl.pal[3]=fl.pal[4]=0xefece2;fl.pal[6]=fl.pal[7]=0x4a4c54;fl.pal[8]=0x1c1a1a;fl.pat=0;}});
  A.P.photo=new K.Actor(L,{kit:'woman',seed:12211,hat:'beret',clips:['idle','photo','look','lookUp','nod','walk']});
  const H=(a,b)=>K.inHours(CLK.h,a,b);
  A.T.cook=new K.Tale(function*(){const a=A.P.cook;if(!H(10.5,23)){a.on=false;yield 6;return;}if(!a.on)a.put(192.6,1.72,'-v');for(const [c,t] of [['smoke',9],['lookUp',3],['smoke',7],['yawn',2.6],['idle',6]]){a.act(c);yield t;}});
  A.T.photo=new K.Tale(function*(){const a=A.P.photo;if(!H(9.5,18.5)||S.weather==='rain'){if(a.on){a.go([[128,-1.9]]);yield a;a.on=false;}yield 6;return;}if(!a.on)a.put(150,-1.7,'-v');const s=[143,152,166,158][Math.floor(Math.random()*4)];a.go([[s,-1.7]],{sp:0.8,f:'-v',end:'look'});yield a;yield 2.5;a.act('photo');yield 1.2;snd('camshutter',a.x,a.z,{vol:0.07,range:12});yield 2.6;a.act('nod');yield 3;a.act('lookUp');yield 5;});}

// ---------------------------------------------------------------- once a frame
const _q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1),_m=new THREE.Matrix4();
function where(x,z){let b=1e9,s=0;for(const g of L.r.seg){const u=clamp((x-g.ax)*g.tx+(z-g.az)*g.tz,0,g.l),d=Math.hypot(x-g.ax-g.tx*u,z-g.az-g.tz*u);if(d<b){b=d;s=g.s0+u;}}A.dv=b;return s;}
function watch(dt){const D=K.dog,ds=where(D.pos.x,D.pos.z),near=A.dv<5&&ds>BEAT[0]-3&&ds<BEAT[1]+3,cs=clamp(ds,BEAT[0]+1,BEAT[1]-1);A.still=near&&D.speed<0.08?A.still+dt:0;A.cool=(A.cool||0)-dt;
  /* she stands still: the nearest comes */if(A.still>1.8&&A.cool<0&&!A.G.some(g=>g.st!=='walk')){let b=null,bd=16;for(const g of A.G){const d=Math.abs(g.s-cs);if(d<bd){bd=d;b=g;}}if(b){b.st='come';b.t=0;}}
  let hot=null,hd=1e9;const n=K.U.uGl.value;
  A.G.forEach((g,i)=>{g.t+=dt;let fr;
    if(g.st==='walk'||g.st==='come'){let go=1;if(g.st==='come'){const e=cs-g.s;if(!near)g.st='walk';else if(Math.abs(e)<0.5){g.st='turn';g.t=0;}else g.d=Math.sign(e);}
      if(g.st==='walk'){if(g.s>BEAT[1]&&g.d>0||g.s<BEAT[0]&&g.d<0){g.w+=dt;go=0;if(g.w>1.6){g.d=-g.d;g.w=0;}}}
      const sp=g.sp*(g.st==='come'?1.35:1)*go;g.s+=g.d*sp*dt;const u0=g.u;g.u=(g.u+sp*dt/1.36)%1;if(go&&(u0<0.5)!==(g.u<0.5)&&g.vis>0.25){const [x,z]=L.at(g.s,-2.6);snd('step_stone',x,z,{vol:0.2,range:15,lp:1500,rate:0.86});}fr=go?Math.floor(g.u*10)%10:10;}
    else if(g.st==='turn'){const t=g.t;fr=t<0.25?10:t<0.9?11:t<1.05?12:t<1.18?13:t<1.3?14:15;if(t>1.15&&!g.hit){g.hit=1;const [x,z]=L.at(g.s,-2.8);snd('step_stone',x,z,{vol:0.34,range:16,lp:1800,rate:0.7});}/* he holds it while she stays */if(t>4.6&&(D.speed>0.3||!near||t>14)){g.st='down';g.t=0;}}
    else{const t=g.t;fr=t<0.12?14:t<0.24?13:t<0.36?12:t<1?11:10;if(t>1.25){g.st='walk';g.hit=0;A.cool=22;A.n=(A.n||0)+1;/* he goes, and what he brought stays on the wall */A.bone={s:g.s,t:0,v:0,b:0,w:0};}}
    const [x,z]=L.at(g.s,-out(WALL,g.s)+0.035),y=K.ground(...L.at(g.s,-2.9)),dx=x-camera.position.x,dz=z-camera.position.z,md=Math.hypot(x-D.pos.x,z-D.pos.z),d=Math.min(md,Math.hypot(dx,dz)+3),want=smooth((30-d)/14);g.vis+=(want-g.vis)*Math.min(1,dt*1.6);if(md<hd){hd=md;hot=g;hot.x=x;hot.z=z;hot.y=y;}
    const p=L.tan||(L.tan=[0,0]),a=L.at(g.s-0.4,0),b=L.at(g.s+0.4,0),l=Math.hypot(b[0]-a[0],b[1]-a[1]);p[0]=(b[0]-a[0])/l;p[1]=(b[1]-a[1])/l;A.pic.wall(i,x,y+1.76,z,p[0],p[1],2.16,1.8,i);A.pic.k(i,fr,g.vis,g.st==='turn'||g.st==='down'?1:g.d,n);});
  bone(dt,D);A.pic.flush();if(hot){const [x,z]=L.at(hot.s,-out(WALL,hot.s)+1.25);A.gl.x=x;A.gl.z=z;A.gl.y=hot.y+2.1;A.gl.i=A.gl.i0*hot.vis*n;}}
/* a bone of shadow, for her. Close to it she eats it, three bites; left alone it is gone in a minute and a half */
function bone(dt,D){const B=A.bone,n=K.U.uGl.value;if(!B){A.pic.k(3,17,0,1,n);A.pic.wall(3,0,-60,0,1,0,0.01,0.01,3);return;}B.t+=dt;const [x,z]=L.at(B.s,-out(WALL,B.s)+0.036),y=K.ground(...L.at(B.s,-2.9)),near=Math.hypot(D.pos.x-x,D.pos.z-z)<1.75;
  if(B.b<3&&near&&B.t>1.6){B.w+=dt;if(B.w>(B.b?0.55:0.7)){B.w=0;B.b++;B.hop=0.3;snd('crunch',x,z,{vol:0.3,range:14,rate:1.15-0.1*B.b});if(B.b===3){D.happyT=Math.max(D.happyT||0,2.4);A.eaten=(A.eaten||0)+1;}}}B.hop=Math.max(0,(B.hop||0)-dt);
  const gone=B.b>2||B.t>90;B.v+=((gone?0:1)-B.v)*Math.min(1,dt*(gone?3:1.5));if(gone&&B.v<0.02){A.bone=null;return;}
  const a=L.at(B.s-0.4,0),b=L.at(B.s+0.4,0),l=Math.hypot(b[0]-a[0],b[1]-a[1]);A.pic.wall(3,x,y+1.76+0.03*Math.sin(A.t*1.7)+0.1*Math.sin(B.hop/0.3*PI),z,(b[0]-a[0])/l,(b[1]-a[1])/l,2.16,1.8,3);A.pic.k(3,17+Math.min(2,B.b),B.v,1,n);}
function setOn(v){A.on=v;A.grp.visible=v;for(const l of A.lamps)l.i=v?l.i0:0;if(!v){A.P.cook.hide();A.P.photo.hide();}}
export function updateFortif(dt){if(err>3)return;try{
    if(!L){if(!K.ready())return;L=K.lane(/Fortifications/);if(!L||L.len<206){err=9;return;}L.a=L.at(82,0);L.b=L.at(200,0);}
    const p=camera.position,ax=L.a[0],az=L.a[1],bx=L.b[0]-ax,bz=L.b[1]-az,u=clamp(((p.x-ax)*bx+(p.z-az)*bz)/(bx*bx+bz*bz),0,1),d=Math.hypot(p.x-ax-bx*u,p.z-az-bz*u);
    if(!A){if(d>85||S.noAlive||S.indoor)return;err=9;build();err=0;}const v=!S.noAlive&&!S.indoor&&d<70;if(v!==A.on)setOn(v);if(!v)return;K.tickU(dt);A.t+=dt;
    for(const k in A.T)A.T[k].tick(dt);A.P.cook.tick(dt,55);A.P.photo.tick(dt,55);
    const h=CLK.h,busy=h>=10.5&&h<23.5?1:0.3,lv=A.fx.lv;lv[0]=1;lv[1]=0.6*busy;lv[2]=0.95*(0.5+0.5*busy)*(K.winter()?1.5:1);
    A.fan.forEach((f,i)=>{f.sp=(f.sp??0)+((busy>0.5?f.w:0.6)-(f.sp??0))*Math.min(1,dt*0.5);f.a=(f.a+f.sp*dt)%TAU;A.uB[1+i].copy(f.m).multiply(_m.makeRotationZ(f.a));});
    /* the bulb: the wind has it, and it takes a while to settle */{const w=uWind.value,g=0.07+0.16*Math.min(1,w.z)+0.3*K.U.uGu.value,a=g*Math.sin(A.t*3.05)+0.03*Math.sin(A.t*1.31),b=g*0.6*Math.sin(A.t*3.05+1.1)+0.02*Math.sin(A.t*0.9),B=A.bulb;A.uB[3].compose(_v.set(B.x,B.y,B.z),_q.setFromEuler(_e.set(a,0,b)),_s);A.bl.x=B.x+Math.sin(b)*0.95;A.bl.z=B.z-Math.sin(a)*0.95;A.bl.i=A.bl.i0*(K.U.uGl.value*0.92+0.08);}
    watch(dt);
    /* what is heard */if(d<16){A.s1=(A.s1??0)-dt;if(A.s1<0){A.s1=2.3;for(const f of A.fan)snd('heater',f.x,f.z,{vol:0.07*busy,range:13,lp:620,rate:0.8,dur:2.5});}
      A.s2=(A.s2??3)-dt;if(A.s2<0){A.s2=2.5+Math.random()*5;const [x,z]=L.at(170+Math.random()*30,2);snd('drip',x,z,{vol:0.1,range:18});}
      /* steps with nobody in them: behind her, going away */A.next-=dt;if(A.next<0){A.next=16+Math.random()*18;const s0=where(K.dog.pos.x,K.dog.pos.z),e=Math.random()<0.5?-1:1;for(let i=0;i<8;i++){const [x,z]=L.at(s0+e*(9+i*0.8),0.4);snd('step_stone',x,z,{vol:0.3,range:26,lp:760,rate:0.82,at:i*0.56});}}}
  }catch(e){err++;console.error('fortif',e);}}
export const FORTIF={get A(){return A;},get L(){return L;}};
