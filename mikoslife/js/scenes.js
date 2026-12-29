// ============================================================================
//  js/scenes.js: one living scene for every street (2026-12-28, the owner: "in each street in mikos life (LITREALLY EACH ONE, there has to be one unique
//  thing that doesnt exist in another street) with the NPCS ... it doesnt last forever but it lasts a long time, so it eventually does fade away but then
//  they re apeear ... and if you talk to them they conversate about the unique thing they are doing").
//    index.js      which street, where, its hours, which file            scenes/a.js ... the scenes: who, what stands there, what happens, what they say
//    kit.js        the things they use (a chair, a bucket, a ladder)
//  THE LIFE OF A SCENE  it is set up while nobody looks (far off, or behind the camera), goes on for 8 to 15 real minutes or until its hours are over,
//    finishes what it was doing, everybody waves and walks away, what is left fades once she looks elsewhere. Three to six minutes later it is back.
//    Every street keeps its own time, so there is always life somewhere. The first time she comes to a street the scene is on, if the hour is right.
//  THE STORY  a generator (act), woken only when its wait is over. It yields seconds, a person (until they are where they were going), a function
//    (until it says yes) or a list of these. c.over: time is up, the story leaves its loop at the end of a round. c.miko(u, v, r): is she near there?
//  THE WORDS  who is spoken to says one of the scene's lines, never one she has heard while there are others (js/talk/memory.js keeps count, across
//    visits); after that the town's own talk. When she stands by, two of them talk to each other.
//  IMAGINED, all of it, on the Alive layer (S.noAlive). Draws: the things of one scene 1, all handwritten signs together 1, the people are the town's own.
// ============================================================================
import {THREE,S,scene,camera,clamp,addObb,solidAt} from './core.js';
import {CLK} from './daytime.js';
import {dog,talk,events,shadowAt} from './actors.js';
import {maskAt,M as MK,heightAt} from './world.js';
import {LEASH,LIFE} from './people.js';
import * as K from './streetkit.js';
import {heard,note} from './talk/memory.js';
import {Kit} from './scenes/kit.js';
import {INDEX} from './scenes/index.js';
import LAMPS from './scenes/lamps.js';

const PI=Math.PI,TAU=PI*2,V3=THREE.Vector3,M4=THREE.Matrix4,hyp=Math.hypot,NB=20;
const NEAR=98,PLAY=74,DROP=170,DRAW=88;
export const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};
export const SC={err:null,T:0,all:[],on:[],mul:1,said:0,chats:0,ms:0,hold:false};/* (tests) mul: how fast lives go by; hold: no scene ends */
const DEFS=new Map();/* file → its scenes, or a promise */
const _p=new V3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new V3(),_a=new V3(),_b=new V3(),_m=new M4();

// ---------------------------------------------------------------- waiting
const ok=v=>typeof v==='function'?v():Array.isArray(v)?v.every(ok):v instanceof Run?v.done:v&&typeof v==='object'?!v.busy:true;
class Run{constructor(g){this.g=g;this.w=0;this.c=null;this.done=false;}
  step(dt){if(this.done)return;if(this.w>0){this.w-=dt;if(this.w>0)return;}if(this.c){if(!ok(this.c))return;this.c=null;}
    for(let i=0;i<30;i++){const r=this.g.next();if(r.done){this.done=true;return;}const v=r.value;if(typeof v==='number'){if(v>0){this.w=v;return;}}else if(v&&!ok(v)){this.c=v;return;}}}}

// ---------------------------------------------------------------- a person of a scene: the town's own drawn people, with a height to climb to and a way to fade
const BEAST=/^(shiba|pigeon|rat|raccoon|gull|gullFly|squirrel|duck|horse)$/;
const UMB={idle:'idleUmb',idle2:'idleUmb',look:'idleUmb',watch:'idleUmb',armsX:'idleUmb',hips:'idleUmb',browse:'idleUmb'};
class Per extends K.Actor{
  constructor(c,name,q){const [kit,top,leg,o={}]=q;super(c.L,{kit,seed:o.n||Math.floor(hash(c.id+'/'+name)*90000)+1000,s:o.s||1,hat:o.hat,clips:c.clips,dress:(fl,b)=>{if(top!=null){fl.pal[1]=fl.pal[2]=top;fl.pal[3]=fl.pal[4]=o.coat??top;fl.pat=o.pat||0;}if(leg!=null)fl.pal[6]=fl.pal[7]=leg;if(o.shoe)fl.pal[8]=o.shoe;if(o.hold)fl.pal[5]=o.hold;if(o.hair){const H=K.c2d()?.HEADS,i=H?H.findIndex(q=>q.k===o.hair&&!q.hat&&!q.ph):-1;if(i>=0)fl.head=i;}/* (hair: one of chars2d.js HAIRS) */if(o.dress)o.dress(fl,b);}});
    this.c=c;this.name=name;this.q=o;this.beast=BEAST.test(kit);this.kid=!this.beast&&(o.s||1)<0.74;this.h=0;this.hv=null;this.al=1;this.alT=1;this.gone=false;}
  /* an animal: the town's own, no clothes to look after */
  body(){const o=this.o;if(!BEAST.test(o.kit))return super.body();if(!K.PP.PEOPLE.ready)return null;if(!this.b)this.b=new K.PP.Body(K.PP.seeded(o.seed),{kit:o.kit,scarf:false,s:o.s||1});return this.b.ready?this.b:null;}
  /* put there at once */
  at(u,v,f='o',clip='idle'){super.put(u,v,this.c.fy(f,u,v));this.face=null;this.act(clip);this.h=0;this.hv=null;this.al=this.alT=1;this.gone=false;return this;}
  /* walk there (u may be a list of places), then face f and do clip */
  to(u,v,f,clip='idle',sp=1.05,wk){const P=Array.isArray(u)?u:[[u,v]];if(Array.isArray(u)){wk=sp===1.05?undefined:sp;sp=typeof clip==='number'?clip:1.05;clip=f||'idle';f=v;}const e=P[P.length-1];super.go(P,{sp:sp*(this.kid?0.92:1),wk:wk||(sp>2.1?'run':'walk'),f:f==null?undefined:this.c.fy(f,e[0],e[1]),end:clip});return this;}
  do(clip,sec=0,rate=1){this.act(clip,rate);return sec;}
  turn(f){const p=this.uv();this.face=this.c.fy(f,p[0],p[1]);return this;}
  uv(){return this.c.uv(this.x,this.z);}
  /* moved a little, by the story */
  slide(u,v){const [x,z]=this.c.L.at(u,v);this.x=x;this.z=z;return this;}
  seatOn(u,v,h=0.46,f='o',clip='sit'){const [x,z]=this.c.L.at(u,v);super.sit(x,K.ground(x,z)+h,z,this.c.fy(f,u,v),clip);this.face=null;this.al=this.alT=1;this.gone=false;return this;}
  /* up or down to a height above the ground */
  climb(h,sec=1.5,clip){if(clip)this.act(clip);this.hv=[this.h,h,0,sec];return ()=>!this.hv;}
  say(t){return this.c.speak(this,t);}
  tick(dt,far){if(!this.on||this.gone){this.hide();return;}
    if(this.hv){const q=this.hv;q[2]+=dt;const k=Math.min(1,q[2]/q[3]);this.h=q[0]+(q[1]-q[0])*k;if(k>=1)this.hv=null;}
    this.y=this.h>0.004?K.ground(this.x,this.z)+this.h:null;
    if(this.al!==this.alT){const d=dt/1.6;this.al=this.alT>this.al?Math.min(this.alT,this.al+d):Math.max(this.alT,this.al-d);if(this.al<=0){this.on=false;this.gone=true;this.hide();return;}}
    if(this.leaves){const [x,z]=this.leaves;if(!this.path.length||hyp(this.x-x,this.z-z)<2.4)this.alT=0;}
    const b=this.b;if(b){if(!b.fl&&this.al*this.c.a<0.5){this.hide();return;}if(b.fl){const n=Math.round(this.al*this.c.a*16);if(n<=0){this.hide();return;}b.fl.flags=((b.fl.flags||0)&3)|(n>15?0:264+16*n);}if(!b._sc){b._sc=1;b.noLife=true;b.line=bump=>this.c.line(this,bump);}}
    const c0=this.clip,w0=this.wk;if(!this.beast&&K.wet()&&!this.h&&!this.seat){if(UMB[c0])this.clip=UMB[c0];if(w0==='walk')this.wk='walkUmb';}const c1=this.clip;super.tick(dt,far);if(this.clip===c1)this.clip=c0;this.wk=w0;
    if(this.h>0.004&&this.b&&this.b.slot>=0)shadowAt(this.x,this.y-this.h,this.z,0.5,0.42,this.yaw,this.h);}
}

// ---------------------------------------------------------------- a thing that moves: one bone of the scene's mesh
class Part{
  constructor(c,i,o){this.c=c;this.i=i;this.o=o||{};this.u=this.v=this.h=0;this.yaw=this.pitch=this.roll=0;this.k=1;this.a=null;this.ph=null;this.seg=null;this.q=null;this.x=this.y=this.z=0;this.gy=null;this.mu=1e9;this.mv=0;}
  set(u,v,h=0,yaw=0,pitch=0,roll=0,k=1){this.u=u;this.v=v;this.h=h;this.yaw=yaw;this.pitch=pitch;this.roll=roll;this.k=k;this.a=this.ph=this.seg=this.pr=null;this.c.stop(this);return this;}
  show(k=1){this.k=k;return this;}hide(){this.k=0;return this;}
  /* carried by somebody: f before them, r to their right, y up from their feet (as tall as they are) */
  hold(a,o={}){this.a=a;this.ph=this.pr=null;this.ho=Object.assign({f:0.3,r:0,y:0.78,yaw:0,pitch:0,roll:0},o);this.k=o.k||1;return this;}
  /* between two people */
  pair(a,b,y=0.8,yaw=0){this.pr=[a,b,y,yaw];this.a=this.ph=null;this.k=1;return this;}
  /* a line from one place to another: the part is one metre long, along its z. p, q: [u, v, h], a person with a height, or a part */
  between(p,q){this.seg=[p,q];this.k=1;return this;}
  /* a ball: pushed with a speed */
  ball(r=0.11){this.ph={r,vu:0,vv:0,vh:0};this.qu=this.qu||new THREE.Quaternion();this.a=this.pr=null;return this;}
  kick(u,v,sec=1,up=0){const p=this.ph||this.ball().ph,k=0.9,f=(1-Math.exp(-k*sec))/k;p.vu=(u-this.u)/f;p.vv=(v-this.v)/f;p.vh=up;return this;}
  drop(){/* let go of: it stays where it is */const g=K.ground(this.x,this.z),[u,v]=this.c.uv(this.x,this.z);this.u=u;this.v=v;this.h=this.y-g;this.yaw=this.wy-this.c.yaw;this.a=this.pr=null;return this;}
  upd(dt){const c=this.c;let x,y,z,yw=this.yaw+c.yaw,pt=this.pitch,rl=this.roll;const k=this.k;
    if(k<=0){c.B[this.i].makeScale(0,0,0);return;}
    if(this.seg){c.pt(this.seg[0],_a);c.pt(this.seg[1],_b);const dx=_b.x-_a.x,dy=_b.y-_a.y,dz=_b.z-_a.z,l=hyp(dx,dy,dz)||0.001;this.x=(_a.x+_b.x)/2;this.y=(_a.y+_b.y)/2;this.z=(_a.z+_b.z)/2;_e.set(-Math.asin(clamp(dy/l,-1,1)),Math.atan2(dx,dz),0,'YXZ');c.B[this.i].compose(_a,_q.setFromEuler(_e),_s.set(k,k,l));return;}
    if(this.pr){const [a,b,h,o]=this.pr;const dx=b.x-a.x,dz=b.z-a.z;x=(a.x+b.x)/2;z=(a.z+b.z)/2;const ya=a.gy()+h,yb=b.gy()+h;y=(ya+yb)/2;yw=Math.atan2(dx,dz)+o;if(!o)pt=-Math.atan2(yb-ya,hyp(dx,dz)||1);}
    else if(this.a){const a=this.a,o=this.ho,s=a.o.s||1,yo=a.yaw+(o.free?0:0);x=a.x+Math.sin(yo)*o.f*s+Math.cos(yo)*o.r*s;z=a.z+Math.cos(yo)*o.f*s-Math.sin(yo)*o.r*s;y=a.gy()+o.y*s;yw=yo+o.yaw;pt=o.pitch;rl=o.roll;if(o.hand!==undefined&&a.hand(o.hand,_a)){x=_a.x;y=_a.y+(o.dy||0);z=_a.z;}}
    else{const p=this.ph;if(p){const sp=hyp(p.vu,p.vv);if(sp>0.02||p.vh||this.h>0.001){this.u+=p.vu*dt;this.v+=p.vv*dt;p.vh-=9.8*dt;this.h+=p.vh*dt;if(this.h<=0){this.h=0;p.vh=p.vh<-1.2?-p.vh*0.55:0;}const f=Math.exp(-(this.h>0.02?0.15:0.9)*dt);p.vu*=f;p.vv*=f;if(sp<0.12&&!p.vh){p.vu*=0.9;p.vv*=0.9;}
          const W=c.e.w/2+(c.e.over||0.5),V=c.e.d;if(this.u<-W||this.u>W){this.u=clamp(this.u,-W,W);p.vu*=-0.5;}if(this.v<0.3||this.v>V){this.v=clamp(this.v,0.3,V);p.vv*=-0.5;}
          if(sp>0.02){_a.set(p.vv,0,-p.vu).normalize();this.qu.premultiply(_q.setFromAxisAngle(_a,sp*dt/p.r));}}
        if(this.h<0.7&&(p.cd=(p.cd||0)-dt)<0&&hyp(c.mu-this.u,c.mv-this.v)<0.55){const dx=this.u-c.mu,dv=this.v-c.mv,l=hyp(dx,dv)||1;p.vu=dx/l*3.4;p.vv=dv/l*3.4;p.vh=1.6;p.cd=0.5;p.miko=(p.miko||0)+1;K.snd('thump',this.x,this.z,{made:1,vol:0.1,range:12,rate:2});}}
      [x,z]=c.L.at(this.u,this.v);if(this.mu!==this.u||this.mv!==this.v){this.gy=K.ground(x,z);this.mu=this.u;this.mv=this.v;}y=this.gy+this.h+(p?p.r:0);
      if(p){this.x=x;this.y=y;this.z=z;_m.makeRotationY(c.yaw);_q.setFromRotationMatrix(_m).multiply(this.qu);c.B[this.i].compose(_p.set(x,y,z),_q,_s.set(k,k,k));if(this.o.sh)shadowAt(x,this.gy,z,p.r*2.3,p.r*2.3,0,this.h);return;}
      if(this.o.sh&&this.h<5)shadowAt(x,this.gy,z,this.o.sh[0]*k,this.o.sh[1]*k,yw,this.h);}
    if(this.o.bb)yw=Math.atan2(camera.position.x-x,camera.position.z-z);/* (always its face to the eye: a soap bubble) */
    this.x=x;this.y=y;this.z=z;this.wy=yw;_e.set(pt,yw,rl,'YXZ');c.B[this.i].compose(_p.set(x,y,z),_q.setFromEuler(_e),_s.set(k,k,k));}
}
Per.prototype.gy=function(){return this.seat?this.seat[1]-0.45*(this.o.s||1):this.y!==null&&this.h>0.004?this.y:K.ground(this.x,this.z);};

// ---------------------------------------------------------------- handwritten signs, all of them one draw
const PAP={A:null,P:null,free:[],n:48,ready:false,fonts:false};
function papers(){if(PAP.P)return;PAP.A=new K.Atlas(1024,1024);PAP.P=new K.Papers(PAP.A,PAP.n,'sceneSigns');PAP.P.m.userData.noSun=PAP.P.m.userData.noTiny=true;scene.add(PAP.P.m);for(let i=31;i>=0;i--)PAP.free.push(i);
  Promise.all(['400 40px "Caveat Brush"','400 40px "Permanent Marker"','400 40px "Special Elite"'].map(f=>document.fonts.load(f).catch(()=>{}))).then(()=>{PAP.fonts=true;});}
export function letters(g,W,H,t,o={}){/* a word or three by hand, as big as the card lets them */const L=String(t).split('\n'),f=o.f||'"Caveat Brush"',pad=W*0.07;g.fillStyle=o.bg||'#f1e7d0';g.fillRect(0,0,W,H);if(o.edge){g.strokeStyle=o.edge;g.lineWidth=W*0.03;g.strokeRect(g.lineWidth/2,g.lineWidth/2,W-g.lineWidth,H-g.lineWidth);}
  let s=(H-pad*1.4)/L.length/0.98;for(const l of L){g.font=`400 ${s}px ${f},cursive`;const m=g.measureText(l).width;if(m>W-pad*2)s*=(W-pad*2)/m;}g.fillStyle=o.ink||'#2c2622';g.textAlign='center';g.textBaseline='middle';g.font=`400 ${s}px ${f},cursive`;L.forEach((l,i)=>{g.save();g.translate(W/2,H/2+(i-(L.length-1)/2)*s*0.98);g.rotate((hash(l+i)-0.5)*0.03);g.fillText(l,0,s*0.04);g.restore();});}

// ---------------------------------------------------------------- one scene on its street
class Show{
  constructor(e,d){this.e=e;this.d=d;this.id=e.id;this.yaw=e.yaw;const s=Math.sin(e.yaw),k=Math.cos(e.yaw);this.sn=s;this.cs=k;
    this.L={at:(u,v)=>[e.x+u*k+v*s,e.z-u*s+v*k],yaw:()=>e.yaw};this.B=null;this.P=[];this.G=[];this.ps={};this.signs=[];this.tw=[];this.runs=[];this.over=false;this.a=0;this.aT=1;this.t=0;this.sol=K.solids();this.shades=[];this.mu=this.mv=1e9;this.md=1e9;this.hi=6;this.rnd=K.rng(Math.floor(hash(e.id)*1e9));
    const src=d.act.toString()+(d.end||'').toString();this.clips=[...new Set((src.match(/'[a-z][A-Za-z0-9]{1,11}'/g)||[]).map(q=>q.slice(1,-1)))].concat('wave','walk','idle','nod','laugh');}
  uv(x,z){const dx=x-this.e.x,dz=z-this.e.z;return [dx*this.cs-dz*this.sn,dx*this.sn+dz*this.cs];}
  /* the way f, seen from (u, v): 'o' out to the street, 'i' to the wall, 'l' and 'r' as one looks at the wall, 'm' to Miko, [u, v], somebody, something, or an angle */
  fy(f,u,v){if(typeof f==='number')return this.yaw+f;if(f==='o')return this.yaw;if(f==='i')return this.yaw+PI;if(f==='r')return this.yaw+PI/2;if(f==='l')return this.yaw-PI/2;let a,b;if(f==='m'){a=this.mu;b=this.mv;}else if(Array.isArray(f)){[a,b]=f;}else{[a,b]=f instanceof Per?this.uv(f.x,f.z):f.a||f.pr?this.uv(f.x,f.z):[f.u,f.v];}return this.yaw+Math.atan2(a-u,b-v);}
  pt(p,out){if(Array.isArray(p)&&typeof p[0]==='number'){const [x,z]=this.L.at(p[0],p[1]);return out.set(x,K.ground(x,z)+p[2],z);}if(Array.isArray(p)){const a=p[0],s=a.o.s||1,f=p[2]||0,r=p[3]||0;if(p[4]!==undefined&&a.hand(p[4],out))return out;return out.set(a.x+Math.sin(a.yaw)*f+Math.cos(a.yaw)*r,a.gy()+p[1]*s,a.z+Math.cos(a.yaw)*f-Math.sin(a.yaw)*r);}return out.set(p.x,p.y,p.z);}
  /* how high the ground is there */
  gnd(u,v){const [x,z]=this.L.at(u,v);return K.ground(x,z);}
  build(){const d=this.d,e=this.e;const p=this.p=new Kit(this,K);d.set&&d.set(p,this);
    /* a lamp of its own for the evening (js/scenes/lamps.js: where; the light goes into the town's light map, it costs no draw) */const q=LAMPS[e.id];if(q){const [lu,lv,kind=0]=q,c=hash(e.id+'l')*4|0;p.e=0;p.at(lu,lv,q[3]||0);const [h,z]=p.nightlamp(kind,c);p.solid(0.26,0.26,1.7);if(!e.lt){const [x,zz]=this.L.at(lu+z*Math.sin(q[3]||0),lv+z*Math.cos(q[3]||0));e.lt=K.lamp(x,K.ground(x,zz)+h,zz,0xffb262,q[4]||20,Math.max(10,Math.min(13,e.w*1.1)));e.lt.i=0;}}
    this.m=null;if(p.P.length){this.m=K.propMesh(p,{bones:NB,name:'scene_'+this.id});
      const mt=this.m.material,o=mt.onBeforeCompile;this.uF={value:0};mt.onBeforeCompile=sh=>{o(sh);sh.uniforms.uFd=this.uF;sh.fragmentShader='uniform float uFd;\n'+sh.fragmentShader.replace('#include <color_fragment>','if(uFd<0.995&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(0.06711056,0.00583715))))>uFd)discard;\n#include <color_fragment>');};mt.customProgramCacheKey=()=>'scenes|'+NB;this.B=mt.userData.uB.value;}else{this.B=Array.from({length:NB},()=>new M4());p.geo();}
    this.p=null;for(const n in d.cast)if(this[n]!==undefined)throw new Error('the name '+n+' is taken');for(const n in d.cast)this[n]=this.ps[n]=new Per(this,n,d.cast[n]);this.G=Object.values(this.ps);
    /* the way out: the side with nothing in it, along the street */this.exit=[];for(const s of [1,-1]){const L=[];let good=true,y0=null;for(let i=0;i<=11;i++){const u=s*(e.w/2-1+i),v=clamp(e.out??e.d-0.7,0.6,e.d),[x,z]=this.L.at(u,v),y=heightAt(x,z),k=maskAt(x,z);if(k===MK.BLD||k===MK.WATER||k===MK.TRENCH||solidAt(x,z,y+0.6,0.2)||(y0!==null&&Math.abs(y-y0)>0.5)){good=i>5;break;}y0=y;L.push([u,v]);}if(good)this.exit.push([L[0],L[L.length-1]]);}
    const L=[];for(const raw of (d.say||'').split('\n')){const l=raw.trim();if(!l)continue;const m=/^(\w+)> ?(.*)$/.exec(l);L.push(m&&d.cast[m[1]]?[m[1],m[2]]:[null,l]);}this.lines=L;
    this.talks=(d.two||[]).map(t=>t.split('\n').map(q=>q.trim()).filter(Boolean).map(q=>{const m=/^(\w+)> ?(.*)$/.exec(q);return [m[1],m[2]];}));if(this.m)scene.add(this.m);this.sol.set(false);return this;}
  addSign(o){papers();const i=PAP.free.pop();if(i===undefined)return {rect(){},part:null};const col=i%4,row=(i/4)|0,k=Math.min(248/o.w,120/o.h),r=[col*256+4,row*128+4,Math.floor(o.w*k),Math.floor(o.h*k)],q={i,o,r,part:o.part||null,k:1,c:this};
    q.draw=t=>{const f=typeof t==='function'?t:(g,W,H)=>letters(g,W,H,t,o);PAP.A.later(r,f);};PAP.P.set(i,r,o.w,o.h,o.flut||0,o.kind??1,o.peg||0,o.glow??0.1);q.draw(o.t);this.signs.push(q);return q;}
  /* begins: from nothing */
  begin(){this.over=false;this.tw.length=0;this.runs.length=0;this.t=0;this.ended=false;this.sol.set(true);for(const g of this.G){g.gone=false;g.on=false;g.leaves=null;g.al=g.alT=1;}this.main=new Run(this.d.act(this));this.main.step(0);this.runs.push(this.main);this.aT=1;}
  r(a=1,b){return b===undefined?this.rnd()*a:a+this.rnd()*(b-a);}
  pick(L){return L[this.rnd()*L.length|0];}
  par(f){const r=new Run(f instanceof Function?f(this):f);this.runs.push(r);return r;}
  stop(p){for(let i=this.tw.length-1;i>=0;i--)if(this.tw[i].p===p)this.tw.splice(i,1);}
  /* a part goes to new numbers in dur seconds: {u, v, h, yaw, pitch, roll, k}, arc: how high it flies on the way */
  move(p,to,dur=1,o={}){this.stop(p);if(p.a||p.pr)p.drop();const fr={};for(const k in to)fr[k]=p[k];const w={p,fr,to,t:0,d:dur,arc:o.arc||0,e:o.e,h0:p.h,done:false};this.tw.push(w);return ()=>w.done;}
  /* p thrown to a place, or into somebody's hands */
  toss(p,a,dur=0.8,arc=1,o={}){const to=a instanceof Per?(()=>{const q=a.uv(),y=a.yaw-this.yaw;return {u:q[0]+Math.sin(y)*0.3,v:q[1]+Math.cos(y)*0.3,h:0.85*(a.o.s||1)+a.h};})():{u:a[0],v:a[1],h:a[2]||0};if(o.spin)to.pitch=p.pitch+o.spin;if(o.roll)to.roll=p.roll+o.roll;return this.move(p,to,dur,{arc,e:'l'});}
  miko(u,v,r=2){return hyp(this.mu-u,this.mv-v)<r;}
  snd(t,p,o={}){return K.snd(t,p.x??p.wx,p.z??p.wz,Object.assign({vol:0.1,range:16},o));}
  /* a thin line this frame (a string, a lead): no drawing of its own */
  thread(a,b,n=6){this.pt(a,_a);this.pt(b,_b);for(let k=0;k<n;k++)LEASH.seg(_a,_b,k/n,(k+1)/n);}
  /* ---- words */
  line(per,bump){if(bump&&Math.random()<0.45)return null;const own=[],any=[];for(const [w,t] of this.lines){if(w===per.name)own.push(t);else if(!w&&!per.kid&&!per.beast)any.push(t);}
    const f=L=>L.filter(t=>!heard(t));let A=f(own),B=f(any);const P=A.length&&(Math.random()<0.7||!B.length)?A:B.length?B:A;const Q=this.e.old||(this.e.old=[]),put=t=>{const i=Q.indexOf(t);if(i>=0)Q.splice(i,1);Q.push(t);(this.e.oldT||(this.e.oldT={}))[t]=SC.T;SC.said++;return note(t);};if(P.length)return put(P[Math.random()*P.length|0]);
    /* all of it said: one of the scene's conversations that nobody has heard yet, if it begins with this one. The others answer by themselves (chat) */if(!bump){const F=this.talks.filter(q=>q[0][0]===per.name&&!heard(q.map(l=>l[1]).join(' '))&&q.every(l=>this.ps[l[0]]&&this.ps[l[0]].on));if(F.length){const q=F[Math.random()*F.length|0],C=this.ct||(this.ct={cd:0,on:null});C.on={q,i:1,t:0,it:null,wait:true};note(q.map(l=>l[1]).join(' '));SC.chats++;return q[0][1];}}
    /* and then what people say anywhere in town, or the one of theirs that was longest ago */const R=[...own,...any];if(!R.length)return null;const o=R.reduce((m,t)=>Q.indexOf(t)<Q.indexOf(m)?t:m);return Math.random()<0.4&&SC.T-((this.e.oldT||{})[o]??-1e9)>240?put(o):null;}
  speak(per,t){const b=per.b;if(!b||b.px===undefined||talk.length||hyp(per.x-dog.pos.x,per.z-dog.pos.z)>12)return false;if(!b._tp)b._tp={pos:new V3(),h:b.s||1,lookT:0,body:b};b.isBody2=true;b._tp.pos.set(b.px,b.py,b.pz);const it={p:b._tp,txt:t,t:0,life:Math.min(16,2.3+t.length*0.058),range:12};talk.push(it);b.rk='talk';b.rT=it.life*0.6;return it;}
  chat(dt){const C=this.ct||(this.ct={cd:5+Math.random()*6,on:null});if(S.plainTalk||S.cine||S.fly||S.menuOpen||!document.body.classList.contains('playing')){C.on=null;return;}
    if(C.on){const D=C.on;if(D.wait){D.wait=false;if(!talk.length){C.on=null;return;}D.it=talk[0];D.t=D.it.life-0.45;}if(events.bark||this.md>this.e.w/2+9||(talk.length&&talk[0]!==D.it)){if(D.it&&talk[0]===D.it)D.it.life=Math.min(D.it.life,D.it.t+0.7);C.on=null;C.cd=16;return;}if((D.t-=dt)>0)return;if(D.i>=D.q.length){C.on=null;C.cd=16+Math.random()*14;return;}
      const [n,t]=D.q[D.i],g=this.ps[n];if(!g||!g.on||!g.b||g.b.px===undefined){C.on=null;C.cd=8;return;}talk.length=0;const it=this.speak(g,t);if(!it){C.on=null;C.cd=8;return;}D.it=it;D.t=it.life-0.45;if(++D.i===Math.min(3,D.q.length)){note(D.q.map(q=>q[1]).join(' '));SC.chats++;}return;}
    if((C.cd-=dt)>0||!this.talks.length||(dog.speed||0)>2.2||talk.length||S.wildTalk||this.over)return;C.cd=0.8;if(this.md>this.e.w/2+4.5)return;const F=this.talks.filter(q=>!heard(q.map(l=>l[1]).join(' '))&&q.every(l=>this.ps[l[0]]&&this.ps[l[0]].on));if(!F.length){C.cd=60;return;}C.on={q:F[Math.random()*F.length|0],i:0,t:0.2,it:null};}
  /* somebody sees her come by */
  greet(dt){if((this.hi-=dt)>0||this.md>7)return;this.hi=2;let b=null,bd=5.2;for(const g of this.G){if(!g.on||!g.b||g.beast||g.busy||g.q.shy||g.b.rT>0)continue;const d=hyp(g.x-dog.pos.x,g.z-dog.pos.z);if(d<bd){bd=d;b=g;}}if(!b)return;this.hi=45+Math.random()*50;b.b.rk=Math.random()<0.6?'wave':'pat';b.b.rT=1.9;}
  /* ---- a frame */
  step(dt){this.t+=dt;for(let i=0;i<this.runs.length;i++)this.runs[i].step(dt);for(let i=this.runs.length-1;i>=0;i--)if(this.runs[i].done)this.runs.splice(i,1);
    for(let i=this.tw.length-1;i>=0;i--){const w=this.tw[i];w.t+=dt;const f=Math.min(1,w.t/w.d),k=w.e==='l'?f:w.e==='in'?f*f:w.e==='out'?1-(1-f)*(1-f):f*f*(3-2*f);for(const n in w.to)w.p[n]=w.fr[n]+(w.to[n]-w.fr[n])*k;if(w.arc)w.p.h=(w.to.h!==undefined?w.p.h:w.h0)+4*w.arc*f*(1-f);if(f>=1){w.done=true;this.tw.splice(this.tw.indexOf(w),1);}}
    this.d.tick&&!this.ended&&this.d.tick(this,dt);}
  tick(dt,dist){const D=this.d;if(this.a!==this.aT){const s=dt/2.2;this.a=this.aT>this.a?Math.min(this.aT,this.a+s):Math.max(this.aT,this.a-s);if(this.uF)this.uF.value=this.a;}
    [this.mu,this.mv]=this.uv(dog.pos.x,dog.pos.z);this.md=hyp(this.mu,this.mv-this.e.d/2);
    if(dist<PLAY)this.step(dt);
    if(this.e.lt)this.e.lt.i=this.e.lt.i0*this.a;
    for(const q of this.P)q.upd(dt);for(const g of this.G)g.tick(dt,66);
    if(dist<46&&this.a>0.5)for(const h of this.shades)shadowAt(h[0],h[1],h[2],h[3],h[4],h[5],0,h[6]);
    for(const s of this.signs){const o=s.o;if(s.part){const p=s.part;if(p.k<=0||!s.k||this.a<0.5){PAP.P.at(s.i,0,-999,0,0,0,0,0.001);continue;}const y=p.wy??0,c=Math.cos(y),n=Math.sin(y),px=o.x||0,pz=o.z||0;PAP.P.at(s.i,p.x+c*px+n*pz,p.y+(o.y||0),p.z-n*px+c*pz,y+(o.yaw||0),o.pitch||0,0,p.k);}else if(s.last!==(this.a>=0.5?s.k:0)){s.last=this.a>=0.5?s.k:0;PAP.P.at(s.i,o.X,s.last?o.Y:-999,o.Z,this.yaw+(o.yaw||0),o.pitch||0,o.roll||0,s.last||0.001);}}
    if(dist<16&&this.a>0.8){this.chat(dt);this.greet(dt);}
    if(this.m){const f=camera.getWorldDirection(_a),dx=this.e.cx-camera.position.x,dz=this.e.cz-camera.position.z;this.m.visible=this.a>0.01&&dist<DRAW&&(dist<this.e.w/2+8||dx*f.x+dz*f.z>dist*0.1);}}
  hide(){if(this.e.lt)this.e.lt.i=0;for(const g of this.G)g.hide();if(this.m)this.m.visible=false;for(const s of this.signs){PAP.P.at(s.i,0,-999,0,0,0,0,0.001);s.last=null;}}
  free(){this.hide();this.sol.set(false);if(this.m){scene.remove(this.m);this.m.geometry.dispose();this.m.material.dispose();}for(const s of this.signs)PAP.free.push(s.i);this.signs.length=0;for(const g of this.G)g.b=null;}
  /* everybody goes: a wave, down from wherever they are, away along the street */
  *bye(){const A=this.G.filter(g=>g.on&&!g.gone);if(this.d.last&&A.length){const [n,t]=this.d.last;this.ps[n]&&this.ps[n].say(t);}for(const g of A)if(g.h>0)yield g.climb(0,1.2);for(const g of A){g.seat=null;if(!g.busy&&!g.beast)g.act('wave');}yield 1.6;
    const s=this.exit.length?this.exit[hash(this.id+this.t)*this.exit.length|0]:null;for(const g of A){this.leave(g,s);yield 0.7+this.rnd()*0.8;}yield ()=>A.every(g=>!g.on);}
  leave(g,s=this.exit[0]){g.seat=null;if(!s){g.alT=0;return g;}const j=(this.rnd()-0.5)*0.7,p=s[1],v=[s[0][0],s[0][1]+j],w=[p[0],p[1]+j],a=g.uv();const P=Math.abs(a[0])<Math.abs(v[0])||Math.sign(a[0])!==Math.sign(v[0])?[v,w]:[w];g.to(P,null,'walk',g.q.bag?0.95:1.05,g.q.bag||'walk');g.leaves=this.L.at(...w);return g;}
}

Show.prototype.PartK=Part;

// ---------------------------------------------------------------- the director
for(const e of INDEX){const k=Math.cos(e.yaw),s=Math.sin(e.yaw);e.cx=e.x+s*e.d/2;e.cz=e.z+k*e.d/2;e.sh=null;e.st='new';e.until=0;e.len=(e.min||8+7*hash(e.id+'len'))*60;e.gap=(3+3*hash(e.id+'gap'))*60;SC.all.push(e);
  keepOut(e);}
/* those who live and walk here keep out of it, Miko and the camera do not feel it: a solid that is only there for whoever asks for the townspeople (world.js
   npcBody and roadRoom read its npc mark before its size; it has no size for the others) */
function keepOut(e){let arm=false;const c=addObb(e.cx,e.cz,e.w/2+0.15,e.d/2+0.1,e.yaw,1,0),hx=c.hx,hz=c.hz,g=(k,f)=>Object.defineProperty(c,k,{get:f,set(){}});g('top',()=>{arm=false;return 1e6;});g('bottom',()=>-1e6);g('npc',()=>arm=!S.noAlive);g('hx',()=>arm?hx:-1e4);g('hz',()=>arm?hz:-1e4);e.col=c;}
const bring=f=>{let q=DEFS.get(f);if(!q){q=import(`./scenes/${f}.js`).then(m=>{DEFS.set(f,m.default);return m.default;}).catch(e=>{console.error('[scenes]',f,e);DEFS.set(f,{});});DEFS.set(f,q);}return q;};
const _f=new V3();
/* nobody would see it change */
const unseen=(e,d)=>{if(d>62)return true;camera.getWorldDirection(_f);const dx=e.cx-camera.position.x,dz=e.cz-camera.position.z,l=hyp(_f.x,_f.z)||1,c=(dx*_f.x+dz*_f.z)/(d*l||1);return d>e.w/2+4&&c<0.25;};
const open=e=>!e.h||K.inHours(CLK.h,e.h[0],e.h[1]%24);
let px=0,pz=0,jump=0,scan=0,cur=0;
function begin(e){const d=DEFS.get(e.f);if(!d||d.then||!d[e.id]){if(!d)bring(e.f);return false;}try{if(!e.sh)e.sh=new Show(e,d[e.id]).build();e.sh.begin();}catch(x){e.st='bad';e.err=x;console.error('[scenes]',e.id,x);return false;}
  const first=e.st==='new';e.st='on';e.born=SC.T;e.until=SC.T+e.len*(first?0.5+0.5*hash(e.id+'1'):1);if(!SC.on.includes(e))SC.on.push(e);return true;}
function quit(e){if(e.sh){e.sh.free();e.sh=null;}e.st='away';e.until=SC.T+e.gap;e.rounds=(e.rounds||0)+1;const i=SC.on.indexOf(e);if(i>=0)SC.on.splice(i,1);}
function life(e,dt,d){const s=e.sh;if(e.st==='on'){const late=SC.T>e.until;if((late||!open(e))&&!SC.hold){if(d>PLAY){quit(e);return;}e.st='end';e.et=0;s.over=true;}}
  else if(e.st==='end'){e.et+=dt;if(!s.ended&&(s.main.done||e.et>45)){s.ended=true;s.runs.length=0;s.fin=s.par(s.d.end?s.d.end(s):s.bye());}
    if(s.ended&&(s.fin.done||e.et>110)){for(const g of s.G)if(g.on)g.alT=0;if(s.aT===1&&(unseen(e,d)||d>30||(e.wt=(e.wt||0)+dt)>40)){s.aT=0;e.wt=0;s.sol.set(false);}if(s.a<=0)quit(e);}if(d>PLAY+12)quit(e);}}
export function updateScenes(dt){if(SC.err)return;try{
  const off=S.noAlive||S.indoor;if(off){if(SC.shown){for(const e of SC.on)if(e.sh){e.sh.hide();e.sh.sol.set(false);}if(PAP.P)PAP.P.m.visible=false;SC.shown=false;}return;}
  if(!K.ready()||!K.PP.PEOPLE.ready||!K.c2d()||!K.c2d().F2.ready)return;if(!SC.shown){SC.shown=true;for(const e of SC.on)if(e.sh)e.sh.sol.set(true);jump=3;}
  dt=Math.min(dt,0.1);SC.T+=dt*SC.mul;const cx=camera.position.x,cz=camera.position.z;if(hyp(cx-px,cz-pz)>25)jump=3;px=cx;pz=cz;jump-=dt;
  /* a few streets a frame: is it time for one of them? */
  for(let i=0;i<6;i++){const e=SC.all[cur=(cur+1)%SC.all.length];if(!e||e.st==='on'||e.st==='end'||e.st==='bad')continue;const d=hyp(e.cx-cx,e.cz-cz);if(d>NEAR)continue;if(!DEFS.has(e.f))bring(e.f);if(DEFS.get(e.f).then){if(jump>0&&jump<0.6)jump=0.6;/* (she has just arrived and its file is still on the way: it may still be there from the start) */continue;}if(e.st==='away'&&SC.T<e.until||!open(e)||SC.busy)continue;const now=jump>0&&e.st==='new';if(!now&&!unseen(e,d))continue;if(begin(e)&&now)e.sh.a=0.999;break;}
  if(SC.on.length)K.tickU(dt);let any=false;
  for(let i=SC.on.length-1;i>=0;i--){const e=SC.on[i],d=hyp(e.cx-cx,e.cz-cz);life(e,dt,d);const s=e.sh;if(!s)continue;if(d>NEAR+14){if(!s.hid){s.hide();s.hid=true;}if(d>DROP&&SC.on.length>6&&!SC.hold){s.free();e.sh=null;SC.on.splice(i,1);e.st=SC.T>e.until?'away':'new';}continue;}s.hid=false;
    try{s.tick(dt,d);}catch(x){e.err=x;console.error('[scenes]',e.id,x);quit(e);e.st='bad';continue;}if(s.signs.length)any=true;}
  if(PAP.P){if(PAP.fonts)PAP.A.tick();PAP.P.m.visible=any;PAP.P.flush();}
}catch(e){SC.err=e;console.error('[scenes]',e);}}
Object.assign(SC,{begin,quit,open,Kit,keepOut,Show,Per,Part,PAP,DEFS,bring});
try{window.__scenes=SC;}catch(e){}
export {Per,Part};
