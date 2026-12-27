// ============================================================================
//  Place d'Youville, the river under the square (2026-12-27, the brief's Step 6). IMAGINED, all of it, on the Alive layer (S.noAlive hides and stops it).
//    THE DISCS   fourteen discs of thick glass, flush in the path between the trees. Water runs under them, and its light moves. It is heard only close by.
//    THE BOAT    a paper boat goes along under all of them, one after the other, and comes out later in the canal by the lock (boatOut, drawn by waterfront.js).
//    THE GROUPS  a museum guide and a few visitors go from disc to disc, a school class does the other end of the square.
//    LUNCH       two food trucks on the open lot from half past eleven to two, with people at them. Miko can buy.
//  Draws: the discs 1. At lunch, near the lot, the trucks 1 and their painted sides 1.
// ============================================================================
import {THREE,S,scene,camera,clamp,uTime,noFilt} from './core.js';
import {CLK} from './daytime.js';
import {TRADES,TRUCK,TRUCKSTOPS,truckParts,truckSide,truckStop} from './foodtruck.js';
import {Pics} from './fortif.js';
import * as PP from './people.js';
import * as K from './streetkit.js';
const PI=Math.PI,TAU=PI*2,{snd}=K,hyp=Math.hypot;
let A=null,err=0;
/* the way the water goes, along the middle of the path */
const DISC=[[26.5,495],[35.9,480],[54.4,453.4],[62.4,440.4],[75.5,420],[85.5,405],[107.5,345],[116.4,324],[130.5,290],[141.5,265],[158.5,235],[172.4,213.6],[178.3,203.6],[187.5,190]],N=DISC.length,R=0.95,H=1.75;
const PASS=7,OUT=[45,100],T0=[];let PERIOD=0;{let t=6;for(let i=0;i<N;i++){if(i)t+=hyp(DISC[i][0]-DISC[i-1][0],DISC[i][1]-DISC[i-1][1])/2.6;T0.push(t);t+=PASS;}T0.push(t+OUT[0]);PERIOD=t+OUT[0]+OUT[1]+4;}
/* where the paper boat is in the canal: 0 to 1 along its way there, -1 while it is still under the square */
let OFF=0;
export const BOAT={force:null};/* (tests) */export function boatOut(){if(BOAT.force!==null)return BOAT.force;const t=(uTime.value+OFF)%PERIOD-T0[N];return t>=0&&t<OUT[1]?t/OUT[1]:-1;}
const inside=(x,z)=>{let b=1e9;for(let i=1;i<N;i++){const p=DISC[i-1],q=DISC[i],dx=q[0]-p[0],dz=q[1]-p[1],u=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz),0,1);b=Math.min(b,hyp(x-p[0]-dx*u,z-p[1]-dz*u));}return b;};
const _f=new THREE.Vector3(),unseen=(x,z,r=26)=>{const dx=x-camera.position.x,dz=z-camera.position.z,l=hyp(dx,dz);if(l>90)return true;if(l<r)return false;camera.getWorldDirection(_f);return (dx*_f.x+dz*_f.z)/(l*(hyp(_f.x,_f.z)||1))<0.3;};
const FREE={at:(x,z)=>[x,z],yaw:()=>0};

const FOG={value:0};
const FRAG=`uniform float uFg;
float web(vec2 p,float t){float a=1.0-abs(2.0*n2(p*1.7+vec2(t*0.35,-t*0.12))-1.0),b=1.0-abs(2.0*n2(p*2.3+vec2(-t*0.15,t*0.27)+7.3)-1.0);return pow(a*b,3.0);}
void main(){ /* vK: the way it runs (x, z), the boat along it, how near she is */
  vec2 p=vU*${H.toFixed(2)};float r=length(p);vec2 l=vec2(vW.x,vW.z);vec3 d=normalize(vW-cameraPosition);vec2 fl=vK.xy,ac=vec2(-fl.y,fl.x);
  vec2 c=p.x*normalize(vec2(1.0,0.0001))+vec2(0.0,-p.y);float night=uGl;
  /* the light it throws on the stones round it */
  float w0=web(l*1.3-fl*uT*0.35,uT);float spill=smoothstep(${H.toFixed(2)},${(R+0.02).toFixed(2)},r)*(0.10+w0*0.9)*(0.02+0.30*night);
  vec3 col=vec3(0.16,0.62,0.66)*spill;float a=0.0;
  if(r<${(R+0.11).toFixed(2)}){
    /* down through the glass to the water */
    vec2 g=d.xz/max(-d.y,0.16)*0.72;float gl=length(g);const float D=0.62;float A=max(dot(g,g),1e-5),B=dot(c,g),C=dot(c,c)-${(R*R).toFixed(4)};float th=(-B+sqrt(max(B*B-A*C,0.0)))/A;vec3 q;
    if(th<D){vec2 h=c+g*th;float an=atan(h.y,h.x);float cs=floor(th*7.0),st=0.5+0.5*h2(vec2(floor(an*5.0+cs*0.5),cs+vF));float jt=smoothstep(0.0,0.10,fract(th*7.0))*smoothstep(0.0,0.05,fract(an*5.0+cs*0.5));
      q=vec3(0.125,0.118,0.102)*st*(0.45+0.55*jt)*(0.35+0.65*uDay)*(1.0-th*0.5)+vec3(0.10,0.50,0.52)*web(vec2(an*1.6,th*2.0)-vec2(uT*0.2,0.0),uT)*(0.25+1.1*night)*smoothstep(0.0,D,th);}
    else{vec2 h=c+g*D;vec2 m=vec2(dot(h,fl),dot(h,ac));vec2 wp=l*0.0+vec2(m.x*1.5-uT*0.62,m.y*2.6)+vF*3.1;float e=web(wp,uT);float run=n2(vec2(m.x*1.2-uT*0.9,m.y*7.0)+vF);
      q=mix(vec3(0.010,0.045,0.055),vec3(0.040,0.165,0.175),run)*(0.55+1.0*uDay+0.9*night)+vec3(0.30,0.86,0.84)*e*(0.30+0.65*uDay+1.05*night)+vec3(0.95,0.62,0.28)*pow(e,2.0)*0.55*night;q*=1.0-0.45*smoothstep(0.55,0.98,length(h));
      /* the paper boat */vec2 b=m-vec2(vK.z,0.10*sin(uT*0.9+vF));float ro=0.16*sin(uT*0.7+vF)+0.1;b=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*b;float hu=0.150*(1.0-pow(min(abs(b.x)/0.36,1.0),1.8))-abs(b.y);vec2 sb=b-vec2(0.05,0.07);float sh=0.17*(1.0-pow(min(abs(sb.x)/0.40,1.0),1.8))-abs(sb.y);
      q*=1.0-0.6*smoothstep(-0.03,0.05,sh);float ln=smoothstep(0.0,0.012,hu);float in1=0.105*(1.0-pow(min(abs(b.x)/0.27,1.0),1.6))-abs(b.y);float pk=1.0-(abs(b.x)/0.15+abs(b.y)/0.085);
      vec3 pa=vec3(0.80,0.78,0.70);pa*=mix(1.0,0.50,smoothstep(0.0,0.01,in1));pa=mix(pa,vec3(0.92,0.90,0.82)*(b.y>0.0?1.0:0.74),smoothstep(0.0,0.05,pk));pa*=1.0-0.35*smoothstep(0.012,0.0,abs(hu));q=mix(q,pa*(0.42+0.75*uDay+0.42*night),ln);/* its lantern, on a foggy night */float ld=length(b-vec2(-0.21,0.0));q+=uFg*(vec3(1.0,0.60,0.22)*(0.9*exp(-ld*ld*26.0)+0.30*exp(-ld*2.6))+vec3(1.6,1.1,0.55)*smoothstep(0.036,0.022,ld));}
    /* the top of the glass: a cold edge, the sky in it, a bubble or two */
    float fr=pow(1.0-clamp(-d.y,0.0,1.0),4.0);q=mix(q,mix(vec3(0.02,0.03,0.05),vec3(0.42,0.52,0.60),uDay),fr*0.42);q+=vec3(0.10,0.32,0.30)*smoothstep(0.06,0.0,abs(r-${(R-0.05).toFixed(2)}))*(0.10+0.25*uDay+0.35*night);q*=1.0-0.10*step(0.986,h2(floor(l*46.0)));
    /* the bronze ring, eight bolts, a lit inside lip */
    float an=atan(p.y,p.x),rr=(r-${R.toFixed(2)})/0.11;vec2 bo=vec2(abs(fract(an/6.2831853*8.0)-0.5)*0.78,r-${(R+0.055).toFixed(3)});float bt=smoothstep(0.022,0.016,length(bo));vec3 br=vec3(0.200,0.135,0.062)*(0.8+0.4*n2(l*21.0))*(0.6+0.8*smoothstep(0.0,0.3,rr)*smoothstep(1.0,0.7,rr))*mix(1.0,0.55,bt)*(0.16+0.95*uDay+0.22*night);
    float k=smoothstep(${(R-0.006).toFixed(3)},${(R+0.006).toFixed(3)},r);a=1.0-smoothstep(${(R+0.10).toFixed(2)},${(R+0.11).toFixed(2)},r);col=mix(col,mix(q,br,k),a);}
  float fa=vK.w;gl_FragColor=vec4(col*fa,a*fa);}`;

/* a child: a child's face too */
class Kid extends K.Actor{body(){if(!this.b&&PP.PEOPLE.ready){const o=this.o;this.b=new PP.Body(PP.seeded(o.seed),{kit:o.kit,ult:0,scarf:false,prop:null,inst:null,glove:false,s:o.s,age:0.1});this.b.hatK=o.hat;this.b.cap=0;}return super.body();}}
/* ---------------------------------------------------------------- people who go together: each has a spot to be at, and walks to it */
class Troop{
  constructor(P,stops,o){this.P=P;this.S=[0];for(let i=1;i<P.length;i++)this.S.push(this.S[i-1]+hyp(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));this.len=this.S[this.S.length-1];this.stops=stops.map(i=>{const q=DISC[i];let b=1e9,s=0;for(let k=0;k<=200;k++){const [x,z]=this.at(k/200*this.len,0,[0,0]);const d=hyp(x-q[0],z-q[1]);if(d<b){b=d;s=k/200*this.len;}}return {s,x:q[0],z:q[1]};});
    Object.assign(this,o);this.M=o.who.map((w,i)=>({a:new (w.s?Kid:K.Actor)(FREE,w),i,off:o.gap*i,lat:o.lat*(i%2?1:-1)*(i?1:0),w:0,k:0}));this.s=0;this.d=1;this.n=0;this.st='off';this.t=0;}
  at(s,lat,out){const {P,S}=this;s=clamp(s,0,this.len);let i=1;while(i<P.length-1&&S[i]<s)i++;const a=P[i-1],b=P[i],l=S[i]-S[i-1],u=(s-S[i-1])/l,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;out[0]=a[0]+(b[0]-a[0])*u-dz*lat;out[1]=a[1]+(b[1]-a[1])*u+dx*lat;return out;}
  hide(){for(const m of this.M)m.a.hide();}
  tick(dt,first){const cx=camera.position.x,cz=camera.position.z,q=this.at(this.s,0,_p),far=hyp(cx-q[0],cz-q[1])>74,want=this.when();
    if(this.st==='off'){if(!want){return;}if(!first&&!unseen(q[0],q[1]))return;this.st='go';this.t=0;for(const m of this.M){this.at(this.s-this.d*m.off,m.lat,_p);m.a.x=_p[0];m.a.z=_p[1];m.a.on=true;}}
    if(!want&&unseen(q[0],q[1],30)){for(const m of this.M){m.a.on=false;m.a.hide();}this.st='off';return;}
    this.t+=dt;const st=this.stops[this.n];let here=0;
    if(this.st==='go'){const e=st.s-this.s;if(Math.abs(e)<0.1){this.st='stop';this.t=0;this.said=0;}else this.s+=Math.sign(e)*Math.min(Math.abs(e),this.sp*dt);}
    for(const m of this.M){const a=m.a;let x,z;if(this.st==='go'){this.at(this.s-this.d*m.off,m.lat,_p);x=_p[0];z=_p[1];}else{const n=this.M.length,an=this.ang+m.i/n*TAU,r=m.i?this.ring+(m.i%2)*0.22:this.ring;x=st.x+Math.sin(an)*r;z=st.z+Math.cos(an)*r;}
      const dx=x-a.x,dz=z-a.z,l=hyp(dx,dz);if(l>(m.w?0.06:0.35)){m.w=1;const v=Math.min(this.sp*1.45,Math.max(this.sp*0.6,l*1.6))*dt,k=Math.min(1,v/l);a.x+=dx*k;a.z+=dz*k;a.clip='walk';a.rate=v/dt/0.95*(this.rate||1);const want=Math.atan2(dx,dz);turn(a,want,dt*6);}
      else{if(m.w){m.w=0;m.k=0;}here++;a.rate=1;if(this.st==='stop')turn(a,Math.atan2(st.x-a.x,st.z-a.z),dt*5);m.k-=dt;if(m.k<0){const L=m.i?this.clips:this.lead;a.clip=this.st==='stop'?L[Math.floor(Math.random()*L.length)]:'idle';m.k=2.2+Math.random()*2.4;if(this.st==='stop'){if(a.clip==='photo')snd('camshutter',a.x,a.z,{vol:0.06,range:10});else if(m.i===0)snd('murmur',a.x,a.z,{vol:0.045,range:11,rate:this.voice||1.05,dur:2.2});else if(this.kids&&Math.random()<0.3)snd('chatter',a.x,a.z,{vol:0.04,range:12,rate:1.35,dur:1.6});}}}
      a.tick(far?0:dt,58);}
    if(this.st==='stop'&&(here===this.M.length&&this.t>this.stay||this.t>this.stay+12)){if(this.n+this.d<0||this.n+this.d>=this.stops.length)this.d=-this.d;this.n+=this.d;this.st='go';}}
}
const _p=[0,0],turn=(a,y,k)=>{const d=((y-a.yaw)%TAU+TAU*1.5)%TAU-PI;a.yaw+=d*Math.min(1,k);};

// ---------------------------------------------------------------- lunch
const LOT=[{T:'bao',x:145.2,z:327.6,yaw:1.72},{T:'tacos',x:156.2,z:322.8,yaw:0.2}],LC=[151,326];
const out=(t,lx,lz)=>[t.x+Math.cos(t.yaw)*lx+Math.sin(t.yaw)*lz,t.z-Math.sin(t.yaw)*lx+Math.cos(t.yaw)*lz];
function trucks(){const F=new K.Bld(),g=new THREE.Group(),m4=new THREE.Matrix4(),sc=new THREE.Matrix4(),sides=[],bulb=new THREE.SphereGeometry(0.05,6,5);g.matrixAutoUpdate=false;A.lamps=[];A.SO=K.solids();
  for(const t of LOT){const T=TRADES[t.T];t.y=K.ground(t.x,t.z);F.on(t.x,t.y,t.z,t.yaw);truckParts((k,geo,x,y,z,sx,sy,sz,col,rx=0,rz=0)=>{F.e=k==='b'?-1.1:k==='g'?-0.75:0;if(k==='b')F.add(bulb,col,m4.makeTranslation(x,y,z),0);else F.add(geo,col,K.mx(x,y,z,rx,0,rz).multiply(sc.makeScale(sx,sy,sz)),0.4);F.e=0;},T);
    const c=out(t,(TRUCK.x0+TRUCK.x1)/2,0);A.SO.add(c[0],c[1],(TRUCK.x1-TRUCK.x0)/2,TRUCK.hw,t.yaw,t.y+TRUCK.top);const l=out(t,-0.75,2.0);A.lamps.push(K.lamp(l[0],t.y+2.3,l[1],0xffd090,5,6.5,-1));sides.push(truckSide({...T,noTwin:1},t.x,t.y,t.z,t.yaw));}
  A.SO.set(false);const box=K.propMesh(F,{name:'youville-trucks'});K.camIgnore(box);g.add(box);
  /* both painted sides on one sheet */const im=sides.map(s=>s.material.map.image),em=sides.map(s=>s.material.emissiveMap.image),w=im[0].width,h=im[0].height,tx=k=>{const c=document.createElement('canvas');c.width=w;c.height=h*2;const q=c.getContext('2d');k.forEach((i,n)=>q.drawImage(i,0,h*n));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
  const P=[],U=[],NO=[],I=[];sides.forEach((s,n)=>{const q=s.geometry,b=P.length/3;P.push(...q.attributes.position.array);NO.push(...q.attributes.normal.array);const u=q.attributes.uv;for(let i=0;i<u.count;i++)U.push(u.getX(i),(u.getY(i)+(1-n))/2);for(const i of q.index.array)I.push(b+i);});
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(NO,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));q.setIndex(I);q.computeBoundingSphere();const M=sides[0].material;M.map=tx(im);M.emissiveMap=tx(em);const sm=new THREE.Mesh(q,M);sm.name='youville-sides';sm.matrixAutoUpdate=false;g.add(sm);K.camIgnore(sm);
  /* the names and the menus in their own colours through any glasses */sides.forEach((s,n)=>{const tw=noFilt(sm,0.92,0.45,75);if(tw){tw.geometry=s.userData.strips(v=>(v+(1-n))/2);tw.userData.own=1;}});for(const s of sides)s.geometry.dispose();
  g.visible=false;return g;}
function lunch(v){if(v===A.open)return;A.open=v;A.truck.visible=v;A.SO.set(v);for(const l of A.lamps)l.i=v?l.i0:0;if(v){for(const t of LOT){truckStop(TRADES[t.T],t.x,t.y,t.z,t.yaw);A.stops.push(TRUCKSTOPS[TRUCKSTOPS.length-1]);}}else{for(const s of A.stops){const i=TRUCKSTOPS.indexOf(s);if(i>=0)TRUCKSTOPS.splice(i,1);}A.stops.length=0;}
  A.eat.forEach((e,i)=>{e.a.on=v;if(!v)e.a.hide();else{const p=out(LOT[e.t],e.x,e.z);e.a.x=p[0];e.a.z=p[1];e.a.yaw=LOT[e.t].yaw+e.f;}});}

// ---------------------------------------------------------------- building
function build(){A={on:null,t:0,s:0,near:0,stops:[],open:null,P:{}};const grp=A.grp=new THREE.Group();grp.name='youville';grp.matrixAutoUpdate=false;
  A.pic=new Pics(N,FRAG,{uFg:FOG},'youville-discs');DISC.forEach(([x,z],i)=>{const n=DISC[Math.min(N-1,i+1)],o=DISC[Math.max(0,i-1)],l=hyp(n[0]-o[0],n[1]-o[1]),g=(a,b)=>K.ground(x+a,z+b),e=R;A.pic.P.setXYZW(i,x,(g(e,0)+g(-e,0)+g(0,e)+g(0,-e))/4+(z>418&&z<509?0.047:0.024),z,i*1.7);A.pic.X.setXYZ(i,H,clamp((g(e,0)-g(-e,0))/2/e,-0.12,0.12)*H,0);A.pic.Y.setXYZ(i,0,clamp((g(0,-e)-g(0,e))/2/e,-0.12,0.12)*H,-H);A.pic.k(i,(n[0]-o[0])/l,(n[1]-o[1])/l,99,1);});A.pic.flush();grp.add(A.pic.m);
  const wear=(top,leg,o={})=>fl=>{fl.pal[1]=top;fl.pal[2]=o.hem??top;fl.pal[3]=fl.pal[4]=o.sl??top;fl.pal[6]=fl.pal[7]=leg;fl.pal[8]=o.shoe??0x1c1a1a;fl.pat=0;if(o.hat)fl.hp=[(fl.hp||[0x2a1e18])[0],o.hat,o.hat];};
  const HR=(a,b)=>K.inHours(CLK.h,a,b),dry=()=>S.weather!=='rain'&&S.weather!=='storm',VC=['look','nod','photo','idle','point','lookUp','idle2'];
  A.museum=new Troop([[187.5,190],[184,195.2],[178.3,203.6],[172.4,213.6],[168.5,220],[162.2,229],[158.5,235]],[13,12,11,10],{sp:0.85,gap:0.85,lat:0.45,ring:1.62,ang:2.5,stay:13,lead:['point','talk','present','talk2'],clips:VC,when:()=>HR(10,17)&&dry(),who:[{kit:'woman',seed:12401,hat:'n',clips:VC.concat(['present','talk','talk2']),dress:wear(0x1f6f78,0x2a2d3a,{hem:0x18565e})},{kit:'man',seed:12403,hat:'bucket',clips:VC},{kit:'casual',seed:12405,hat:'n',clips:VC},{kit:'woman',seed:12407,hat:'beret',clips:VC},{kit:'man',seed:12409,hat:'cap',clips:VC},{kit:'casual',seed:12411,hat:'n',clips:VC}]});
  const KC=['point','look','hop','clap','idle2','nod'],kid=i=>({kit:i%2?'casual':'man',seed:12500+i*7,s:0.62+0.03*(i%3),hat:'cap',clips:KC,dress:wear([0x3a6ea8,0xa84a3a,0x4a8a5a,0x8a5aa0,0x3a6ea8,0xc07a30][i],0x33384a,{hat:0xf0b428})});
  A.school=new Troop([[75.5,420],[69.6,430],[62.4,440.4],[54.4,453.4],[52.3,463.6],[47.6,467.4],[42.3,470.5],[35.9,480],[31.8,486.5],[26.5,495]],[4,3,2,1,0],{sp:0.8,rate:1.15,gap:0.8,lat:0.24,ring:1.5,ang:0.6,stay:10,kids:1,voice:1.2,lead:['point','talk','clap'],clips:KC,when:()=>CLK.day%7<5&&(HR(9.5,11.6)||HR(13.2,15.2))&&dry(),who:[{kit:'woman',seed:12499,hat:'n',clips:KC.concat(['talk']),dress:wear(0xb8683a,0x3a3a44)}].concat([0,1,2,3,4,5].map(kid))});
  /* who is at the trucks: truck, where (across, out), which way, what */
  A.eat=[[0,-1.75,2.2,PI,'man',['point','idle2','nod']],[0,0.35,3.5,PI/2+0.3,'casual',['eat','lick','eat','nod']],[0,1.3,3.75,-PI/2+0.2,'woman',['talk','eat','laugh']],[1,-1.7,2.25,PI,'suit',['idlePhone','lookUp','idle2']],[1,0.4,4.0,-0.4,'worker',['eat','eat','sip']]].map(([t,x,z,f,kit,c],i)=>({t,x,z,f,c,k:0,a:new K.Actor(FREE,{kit,seed:12600+i*13,clips:c})}));
  A.truck=trucks();grp.add(A.truck);A.gl=K.lamp(DISC[0][0],0,DISC[0][1],0x58c8c8,1.6,4.2,-1);scene.add(grp);lunch(false);}

// ---------------------------------------------------------------- once a frame
function setOn(v){A.on=v;A.grp.visible=v;A.gl.i=0;if(!v){lunch(false);A.museum.hide();A.school.hide();}else A.t=0;}
export function updateYouville(dt){if(err>3)return;FOG.value=S.fogN||0;try{if(!A&&!K.ready())return;const cx=camera.position.x,cz=camera.position.z,d=inside(cx,cz);
    if(!A){if(d>85||S.noAlive||S.indoor)return;err=9;build();err=0;}const v=!S.noAlive&&!S.indoor&&d<75;if(v!==A.on)setOn(v);if(!v)return;K.tickU(dt);A.t+=dt;
    /* the boat, and the disc she is by */const t=(uTime.value+OFF)%PERIOD;let bi=-1,bd=1e9;for(let i=0;i<N;i++){const u=(t-T0[i])/PASS,on=u>-0.05&&u<1.05,o=A.pic.K;if(on||o.getZ(i)<90){o.setZ(i,on?(u-0.5)*3.6:99);o.needsUpdate=true;if(on&&A.pp!==i&&u>0.3){A.pp=i;snd('paper',DISC[i][0],DISC[i][1],{vol:0.05,range:8,lp:1200});}}const q=hyp(K.dog.pos.x-DISC[i][0],K.dog.pos.z-DISC[i][1]);if(q<bd){bd=q;bi=i;}}
    /* the river: only right by the glass */{const [x,z]=DISC[bi];A.gl.x=x;A.gl.z=z;A.gl.y=A.pic.P.getY(bi)+0.5;A.gl.i=A.gl.i0*K.U.uGl.value*clamp(1.4-bd/22,0,1);A.s-=dt;if(bd<9&&A.s<0){A.s=1.7+Math.random()*0.5;snd('lap',x,z,{vol:0.34*clamp(1.2-bd/8,0,1),range:15,lp:520,rate:0.72+Math.random()*0.12});if(Math.random()<0.5)snd('pour',x,z,{vol:0.10*clamp(1.2-bd/8,0,1),range:15,lp:380,rate:0.55,dur:2.4});}}
    A.museum.tick(dt,A.t<3);A.school.tick(dt,A.t<3);
    /* lunch comes and goes when nobody looks */{const dl=hyp(cx-LC[0],cz-LC[1]),w=K.inHours(CLK.h,11.5,14)&&dl<95;if(w!==A.open&&(A.t<3||dl>70||unseen(LC[0],LC[1],24)))lunch(w);if(A.open)for(const e of A.eat){e.k-=dt;if(e.k<0){e.k=2.5+Math.random()*3;e.a.act(e.c[Math.floor(Math.random()*e.c.length)]);}e.a.tick(dt,52);}}
  }catch(e){err++;console.error('youville',e);}}
export const YOUVILLE={get A(){return A;},DISC,T0,PERIOD,/* for a look at it: put the boat's clock at t */at(t){OFF=((t-uTime.value)%PERIOD+PERIOD)%PERIOD;}};
