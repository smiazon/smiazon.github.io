// ============================================================================
//  Four small lives by the water (2026-12-27, the last of the brief's Step 6 lists). IMAGINED, all of it, on the Alive layer (S.noAlive hides and stops it).
//    THE BALL     four friends on the Clock Tower's sand, and a ball that will not stay in the game. Miko may push it further.
//    THE DIG      on the lawn of Place d'Youville, a square of earth, strings, a sieve, a table of finds. A sheet over it when they go home.
//    THE COUPLE   at the very end of the long dock. They sail on Sunday. They have said so since the spring.
//    THE CAPTAIN  a dog on a motor boat who runs to whichever side Miko is on.
//  Each is built the first time she comes near and drawn only while she is. Draws: 1 a place.
// ============================================================================
import {THREE,S,scene,camera,clamp,uTime,solidAt} from './core.js';
import {CLK} from './daytime.js';
import {heightAt,maskAt,M} from './world.js';
import {PW} from './pierwalk.js';
import {sayP,talk,shadowAt} from './actors.js';
import {Body,seeded} from './people.js';
import * as K from './streetkit.js';
const PI=Math.PI,TAU=PI*2,{snd}=K,hyp=Math.hypot,WOOD=0x8a6238,IRON=0x2b2d30,CREAM=0xe9e2cf,FREE={at:(x,z)=>[x,z],yaw:()=>0};
const _v=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(1,1,1),_m=new THREE.Matrix4();
const pose=(m,x,y,z,yaw=0,rx=0,rz=0,k=1)=>m.compose(_v.set(x,y,z),_q.setFromEuler(_e.set(rx,yaw,rz,'YXZ')),_s.set(k,k,k)),gone=m=>m.makeScale(0,0,0).setPosition(0,-60,0);
const dry=()=>S.weather!=='rain'&&S.weather!=='storm',H=(a,b)=>K.inHours(CLK.h,a,b),rnd=(a,b)=>a+Math.random()*(b-a),pick=l=>l[Math.floor(Math.random()*l.length)],miko=(x,z)=>hyp(K.dog.pos.x-x,K.dog.pos.z-z);
const mk=(kit,seed,hat,clips)=>new K.Actor(FREE,{kit,seed,hat,clips});
const cyl=(F,x,y,z,r,h,c,n=9,r2=r)=>F.add(new THREE.CylinderGeometry(r2,r,h,n),c,K.mx(x,y+h/2,z));
/* a bubble over somebody, when nobody else is talking and Miko is near enough to hear */
const tell=(a,txt,r=9)=>{if(miko(a.x,a.z)>r||talk.length)return false;const y=a.gy??a.y??K.ground(a.x,a.z);return sayP({pos:new THREE.Vector3(a.x,a.seat?a.seat[1]-0.87:y,a.z),h:a.h||1,lookT:0,over:true},txt);};

// ============================================================================ the ball
export const COURT=[817,-884];/* (world.js keeps the parasols off it) */
const VB={n:'ball',R:75,d:(x,z)=>hyp(x-COURT[0],z-COURT[1]),ready:()=>true,
  build(g){const F=new K.Bld(),[cx,cz]=COURT,yaw=0.55;this.c=Math.cos(yaw);this.s=Math.sin(yaw);this.y=K.ground(cx,cz);F.j=0.05;const L=(x,z)=>[cx+x*this.c+z*this.s,cz-x*this.s+z*this.c];this.L=L;
    /* two posts, the net between, tapes on the sand */const y=(x,z)=>K.ground(...L(x,z))-this.y;F.on(cx,this.y,cz,yaw);
    for(const q of [-1,1]){const h=y(q*2.6,0);F.rod([q*2.6,h-0.2,0],[q*2.6,h+2.15,0],0.035,0x2f6a9a,8);F.sph(q*2.6,h+2.17,0,0.05,CREAM,8,6);F.rod([q*2.6,h+1.9,0],[q*3.5,y(q*3.5,0)+0.02,0],0.006,CREAM,4);F.rod([q*3.5,y(q*3.5,0)-0.1,0],[q*3.5,y(q*3.5,0)+0.12,0],0.018,WOOD,5);}
    F.j=0;F.box(0,2.05,0,5.2,0.07,0.02,0xf4f0e4);F.box(0,1.28,0,5.2,0.035,0.012,0xf4f0e4);for(let i=1;i<6;i++)F.rod([-2.6,1.28+i*0.128,0],[2.6,1.28+i*0.128,0],0.005,0x3a4450,3);for(let i=0;i<27;i++)F.rod([-2.6+i*0.2,1.28,0],[-2.6+i*0.2,2.05,0],0.005,0x3a4450,3);
    F.j=0.04;const tape=(a,b,c,d)=>{const n=Math.ceil(hyp(c-a,d-b)/0.8);for(let i=0;i<n;i++){const x=a+(c-a)*(i+0.5)/n,z=b+(d-b)*(i+0.5)/n,w=Math.abs(c-a)/n+0.05,l=Math.abs(d-b)/n+0.05;F.box(x,y(x,z)+0.008,z,w,0.014,l,0x3a7ab0,0,0,0,0.001);}};
    tape(-2.9,-4.2,2.9,-4.2);tape(-2.9,4.2,2.9,4.2);tape(-2.9,-4.2,-2.9,4.2);tape(2.9,-4.2,2.9,4.2);
    /* a cool box, two towels, three pairs of shoes in a row */{const h=y(-4.3,1.4);F.box(-4.3,h+0.17,1.4,0.52,0.32,0.32,0xc05a48,0,0.4);F.box(-4.3,h+0.35,1.4,0.55,0.05,0.35,CREAM,0,0.4);for(let i=0;i<3;i++)for(const q of [-1,1])F.sph(-4.4+i*0.32+q*0.06,y(-4.4+i*0.32,0.5)+0.035,0.5,0.055,[0x2a2a2c,0xe0b040,0x3a8a7a][i],7,5,0.7);}
    F.box(-4.4,y(-4.4,-1.3)+0.012,-1.3,0.8,0.02,1.7,0xe0b040,0,0.2);
    F.bone=1;F.on(0,0,0,0);F.j=0;F.sph(0,0,0,0.125,0xf4eedc,14,10);for(const [a,b] of [[0,0],[PI/2,0],[0,PI/2]])F.add(new THREE.TorusGeometry(0.1245,0.012,5,20),0xd8663a,K.mx(0,0,0,a,b));F.bone=0;
    this.m=K.propMesh(F,{bones:2,name:'port-ball'});this.m.material.color.setScalar(0.72);this.uB=this.m.material.userData.uB.value;g.add(this.m);this.SO=K.solids();for(const q of [-1,1]){const p=L(q*2.6,0);this.SO.add(p[0],p[1],0.08,0.08,0,this.y+2.2);}
    const C=['up','run','idle2','laugh','clap','look','point','throw','talk2'];this.A=[mk('casual',13001,'n',C),mk('man',13003,'cap',C),mk('woman',13005,'n',C),mk('man',13007,'n',C)];this.at=[[-1.2,-2.5],[1.3,-2.2],[1.2,2.5],[-1.3,2.2]].map(p=>L(...p));this.A.forEach((a,i)=>this.home(a,i));
    this.b={x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0};this.serve(0);},
  home(a,i){a.put(...this.at[i],Math.atan2(COURT[0]-this.at[i][0],COURT[1]-this.at[i][1]));a.act('idle2');},
  serve(i){this.st='play';this.hits=0;this.max=5+Math.floor(Math.random()*5);const a=this.A[i],b=this.b;b.x=a.x;b.z=a.z;b.y=K.ground(a.x,a.z)+1.9;this.hit(i);},
  hit(i){const b=this.b,A=this.A;this.hits++;this.t=0;this.f=[b.x,b.y,b.z];snd('thump',b.x,b.z,{made:1,vol:0.16,range:38,rate:1.9});
    if(this.hits>this.max){/* off it goes: toward Miko if she is about, else wherever it likes */const p=K.dog.pos,near=miko(...COURT)<32;for(let k=0;k<14;k++){const a=near&&k<5?Math.atan2(p.x-COURT[0],p.z-COURT[1])+rnd(-0.3,0.3):rnd(0,TAU),r=rnd(7,11.5),x=COURT[0]+Math.sin(a)*r,z=COURT[1]+Math.cos(a)*r;if(!this.sand(x,z))continue;this.to=[x,K.ground(x,z)+0.125,z];this.T=1.35;this.st='off';A.forEach((q,j)=>{q.look(x,z);q.act(j===i?'up':pick(['look','laugh','point']));});return;}this.hits=1;}
    let j;do j=Math.floor(Math.random()*4);while(j===i);this.j=j;const q=this.at[j];this.to=[q[0],K.ground(...q)+1.95,q[1]];this.T=rnd(1.05,1.35);A[j].look(b.x,b.z);},
  sand:(x,z)=>maskAt(x,z)!==M.WATER&&!solidAt(x,z,heightAt(x,z)+0.3,0.3)&&Math.abs(heightAt(x,z)-K.ground(x,z))<0.3,
  tick(dt){const A=this.A,b=this.b,on=H(10,19.5)&&dry()&&!K.winter();if(!on){A.forEach(a=>{a.on=false;a.hide();});gone(this.uB[1]);this.was=0;return;}if(!this.was){this.was=1;A.forEach((a,i)=>this.home(a,i));this.serve(0);}
    this.t+=dt;const p=K.dog.pos;
    if(this.st==='play'||this.st==='off'){const u=clamp(this.t/this.T,0,1),f=this.f,o=this.to,h=this.st==='off'?2.4:1.5;b.x=f[0]+(o[0]-f[0])*u;b.z=f[2]+(o[2]-f[2])*u;b.y=f[1]+(o[1]-f[1])*u+4*h*u*(1-u);b.r+=dt*5;
      if(this.st==='play'){const q=A[this.j];if(u>0.62&&q.clip!=='up')q.act('up');if(u>=1){this.hit(this.j);const l=A.indexOf(q);this.cool=[l,0.45];}}
      else if(u>=1){const l=hyp(o[0]-f[0],o[2]-f[2])||1;this.st='roll';b.vx=(o[0]-f[0])/l*2.6;b.vz=(o[2]-f[2])/l*2.6;b.vy=2.2;this.w=0.8;snd('thump',b.x,b.z,{made:1,vol:0.1,range:30,rate:1.4});}
      if(this.cool){this.cool[1]-=dt;if(this.cool[1]<0){const q=A[this.cool[0]];if(q.clip==='up'&&!(this.st==='play'&&this.j===this.cool[0]&&u>0.6))q.act('idle2');this.cool=null;}}}
    else if(this.st==='roll'){/* it bounces, it rolls, it minds the water; Miko's nose sends it on */b.vy-=9*dt;b.y+=b.vy*dt;const x=b.x+b.vx*dt,z=b.z+b.vz*dt;if(this.sand(x,z)&&hyp(x-COURT[0],z-COURT[1])<24){b.x=x;b.z=z;}else{b.vx*=-0.5;b.vz*=-0.5;}const gy=K.ground(b.x,b.z)+0.12;if(b.y<gy){b.y=gy;b.vy=b.vy<-0.8?-b.vy*0.5:0;}const k=Math.exp(-dt*0.9);b.vx*=k;b.vz*=k;b.r+=hyp(b.vx,b.vz)*dt/0.125;
      const dx=b.x-p.x,dz=b.z-p.z,l=hyp(dx,dz);if(l<0.62&&b.y-gy<0.5&&(this.kick??0)<=0){this.kick=0.6;const v=3.6;b.vx=dx/(l||1)*v;b.vz=dz/(l||1)*v;b.vy=1.5;this.kn=(this.kn||0)+1;snd('thump',b.x,b.z,{made:1,vol:0.12,range:26,rate:1.7});}this.kick=(this.kick??0)-dt;
      this.w-=dt;if(this.w<0){/* whoever is nearest goes after it */if(!this.run){this.run=A.reduce((a,q)=>hyp(q.x-b.x,q.z-b.z)<hyp(a.x-b.x,a.z-b.z)?q:a);A.forEach(q=>{if(q!==this.run)q.act(pick(['laugh','idle2','clap','talk2']));});}const q=this.run,d=hyp(q.x-b.x,q.z-b.z);if(d<0.55){this.st='back';this.t=0;q.path.length=0;q.act('idle2');if(this.kn>1)tell(q,pick(['Thanks for the help. I think.','Whose side are you on?','You would be good at this.']));else tell(q,pick(['Got it. Again.','It wants to see the river.','One day we will finish a game.']));this.kn=0;}
        else if(!((this.rp=(this.rp||0)-dt)>0)){this.rp=0.25;q.go([[b.x,b.z]],{wk:'run',sp:3.1,end:'idle2'});}}}
    else if(this.st==='back'){const q=this.run,i=A.indexOf(q);if(this.t>0.7&&!q.busy&&!this.gob){this.gob=1;q.go([this.at[i]],{wk:'run',sp:2.5,end:'idle2',f:Math.atan2(COURT[0]-this.at[i][0],COURT[1]-this.at[i][1])});}
      if(!q.hand(0,_v))_v.set(q.x,K.ground(q.x,q.z)+0.9,q.z);b.x=_v.x;b.y=_v.y;b.z=_v.z;if(this.gob&&!q.busy){this.gob=0;this.run=null;this.serve(i);}}
    pose(this.uB[1],b.x,b.y,b.z,0.4,b.r,b.r*0.3);const gy=K.ground(b.x,b.z);if(this.st!=='back')shadowAt(b.x,gy,b.z,0.13,0.13,0);A.forEach(a=>a.tick(dt,70));},
  off(){for(const a of this.A)a.hide();}};

// ============================================================================ the dig
const DG={n:'dig',R:70,x:66,z:449,d:(x,z)=>hyp(x-66,z-449),ready:()=>true,
  build(g){const F=new K.Bld(),yaw=0.5,c=Math.cos(yaw),s=Math.sin(yaw),L=(x,z)=>[this.x+x*c+z*s,this.z-x*s+z*c],gy=(x,z)=>K.ground(...L(x,z));this.L=L;const y0=this.y=Math.max(gy(0,0),gy(1.5,1.5),gy(-1.5,1.5),gy(1.5,-1.5),gy(-1.5,-1.5)),lo=(x,z)=>gy(x,z)-y0;F.on(this.x,y0,this.z,yaw);
    /* nine squares of earth, each at its own depth, boards round them, strings over them */const E=[0x4a3826,0x56422c,0x3e2f22,0x614a32,0x4a3826,0x6a5238,0x433324,0x56422c,0x4d3b29];F.j=0.1;for(let i=0;i<9;i++)F.box((i%3-1)*1.04,-0.10+0.018*((i*5)%4),(Math.floor(i/3)-1)*1.04,1.03,0.30,1.03,E[i],0,0,0,0.02);
    F.j=0.06;for(const q of [-1,1]){F.box(0,0.02,q*1.62,3.3,0.42,0.05,WOOD);F.box(q*1.62,0.02,0,0.05,0.42,3.3,WOOD);}for(const q of [-0.52,0.52]){F.rod([-1.7,0.30,q],[1.7,0.30,q],0.004,CREAM,3);F.rod([q,0.31,-1.7],[q,0.31,1.7],0.004,CREAM,3);for(const e of [-1.7,1.7]){F.rod([e,-0.1,q],[e,0.36,q],0.014,WOOD,5);F.rod([q,-0.1,e],[q,0.36,e],0.014,WOOD,5);}}
    /* what is coming up: a line of old stones, a bowl, a pipe, the neck of a jug */F.j=0.14;for(let i=0;i<7;i++)F.box(-1.25+i*0.36,0.07,0.75-i*0.11,0.32,0.14,0.26,[0x8a857a,0x77736a,0x99938a][i%3],0,0.3+0.1*(i%2),0,0.04);F.j=0.03;F.lathe([[0.02,0],[0.10,0.015],[0.13,0.07],[0.12,0.07],[0.09,0.025]],0xa85f3a,14,K.mx(0.55,0.06,-0.7,0.35,0,0.2));F.rod([-0.6,0.09,-0.95],[-0.32,0.10,-0.86],0.008,CREAM,5);cyl(F,-0.3,0.08,-0.86,0.018,0.04,CREAM,7,0.022);F.lathe([[0.06,0],[0.035,0.05],[0.035,0.11],[0.05,0.13]],0x6a7a5a,12,K.mx(-0.95,0.07,-0.5,0.5,0,0.5));
    /* the heap, two buckets, a barrow's worth of boards */F.j=0.08;F.sph(3.0,lo(3.0,-0.9)+0.02,-0.9,0.95,0x5a4632,14,8,0.52);F.sph(3.5,lo(3.5,-0.3),-0.3,0.55,0x4d3b29,10,6,0.5);for(const [x,z,k] of [[2.05,0.5,0x2f4a5a],[2.3,0.85,0x9a4a3a]]){cyl(F,x,lo(x,z),z,0.12,0.26,k,12,0.15);cyl(F,x,lo(x,z)+0.2,z,0.135,0.03,0x4a3826,10);}
    /* off hours: a sheet over it, stones on its corners */F.bone=2;F.j=0.03;F.box(0,0.33,0,3.6,0.03,3.6,0x2f5f7a,0,0,0,0.01);for(const a of [-1,1])for(const b of [-1,1])F.sph(a*1.6,0.38,b*1.6,0.14,0x77736a,8,6,0.7);
    /* and in the day: the table of finds, each on its card */F.bone=1;F.j=0.05;const ty=lo(-2.6,-1.4);F.box(-2.6,ty+0.72,-1.4,0.62,0.03,1.5,0xd8cdb4);for(const a of [-1,1])for(const b of [-1,1])F.rod([-2.6+a*0.26,ty,-1.4+b*0.66],[-2.6+a*0.26,ty+0.71,-1.4+b*0.66],0.014,IRON,5);
    for(let i=0;i<6;i++)F.box(-2.6+(i%2-0.5)*0.28,ty+0.738,-1.95+i*0.21,0.2,0.004,0.15,0xf4f0e4,0,0.1*(i%3-1),0,0.001);const tz=i=>[-2.6+(i%2-0.5)*0.28,ty+0.745,-1.95+i*0.21];{let p=tz(0);F.lathe([[0,0],[0.03,0],[0.034,0.01],[0,0.012]],0xb08a3c,12,K.mx(...p));p=tz(1);F.rod([p[0]-0.05,p[1]+0.008,p[2]],[p[0]+0.04,p[1]+0.008,p[2]+0.02],0.006,0xb8bcc0,5);F.sph(p[0]+0.055,p[1]+0.008,p[2]+0.024,0.02,0xb8bcc0,7,4,0.4);p=tz(2);F.lathe([[0.02,0],[0.06,0.01],[0.075,0.045],[0.068,0.045],[0.05,0.015]],0xa85f3a,12,K.mx(...p));p=tz(3);F.box(p[0],p[1]+0.012,p[2],0.07,0.02,0.05,0x77736a,0,0.4,0,0.008);p=tz(4);for(const q of [-1,1])F.sph(p[0]+q*0.03,p[1]+0.012,p[2],0.014,0xe8dcc0,6,4);F.rod([p[0]-0.03,p[1]+0.012,p[2]],[p[0]+0.03,p[1]+0.012,p[2]],0.008,0xe8dcc0,5);p=tz(5);F.add(new THREE.TorusGeometry(0.025,0.005,5,12),0xb08a3c,K.mx(p[0],p[1]+0.006,p[2],PI/2));}
    /* the sieve on three legs */F.bone=0;const sy=this.sy=lo(-2.5,1.5),sx=-2.5,sz=1.5;for(let i=0;i<3;i++){const a=i/3*TAU+0.4;F.rod([sx+Math.cos(a)*0.42,sy,sz+Math.sin(a)*0.42],[sx+Math.cos(a)*0.08,sy+1.0,sz+Math.sin(a)*0.08],0.018,WOOD,5);}F.sph(sx,sy+0.02,sz,0.36,0x5a4632,10,6,0.4);
    F.bone=3;F.on(0,0,0,0);for(const q of [-1,1]){F.box(0,0,q*0.24,0.72,0.09,0.02,WOOD);F.box(q*0.36,0,0,0.02,0.09,0.48,WOOD);}F.box(0,-0.03,0,0.7,0.008,0.46,0x5a5e62);for(let i=0;i<5;i++)F.sph((i-2)*0.12,0,((i*7)%5-2)*0.07,0.035,[0x77736a,0x5a4632][i%2],6,4,0.7);F.bone=0;
    this.m=K.propMesh(F,{bones:4,name:'port-dig'});this.m.material.color.setScalar(0.82);this.uB=this.m.material.userData.uB.value;g.add(this.m);this.SO=K.solids();{let p=L(-2.6,-1.4);this.SO.add(p[0],p[1],0.33,0.78,yaw,y0+0.75);p=L(-2.5,1.5);this.SO.add(p[0],p[1],0.3,0.3,yaw,y0+1.0);p=L(3.0,-0.9);this.SO.add(p[0],p[1],0.6,0.6,yaw,y0+0.4);}
    const C=['chalk','sketch','walkBox','idleBox','talk2','laugh','point','look','idle2','nod'];this.A=[mk('casual',13101,'bucket',C),mk('man',13103,'cap',C),mk('woman',13105,'n',C),mk('man',13107,'beret',C)];
    const at=(a,x,z,tx,tz,y)=>{const p=L(x,z),q=L(tx,tz);a.put(p[0],p[1],Math.atan2(q[0]-p[0],q[1]-p[1]));a.y=y??null;a.gy=y??undefined;};this.set=()=>{const A=this.A;at(A[0],-0.75,-0.05,0.0,0.4,y0+0.07);A[0].act('chalk');at(A[1],1.0,0.35,0.55,-0.6,y0+0.07);A[1].act('chalk',0.8);at(A[2],-1.95,-0.55,0,0);A[2].act('sketch');at(A[3],2.0,1.4,-2.5,1.5);A[3].act('idleBox');this.w3=2;this.leg=0;this.k=12;};this.set();},
  tick(dt){const A=this.A,on=H(9,17)&&dry()&&!K.winter(),t=uTime.value;if(on!==this.day){this.day=on;if(on){this.uB[1].identity();gone(this.uB[2]);this.set();}else{gone(this.uB[1]);this.uB[2].identity();}}
    const p=this.L(-2.5,1.5),sh=this.shk||0;pose(this.uB[3],p[0]+0.05*sh*Math.sin(t*17),this.y+this.sy+1.03,p[1]+0.02*sh*Math.sin(t*11),0.5);if(!on){A.forEach(a=>{a.on=false;a.hide();});this.shk=0;return;}
    /* earth to the sieve, the box back for more */const a=A[3];this.w3-=dt;if(!a.busy&&this.w3<0){if(this.leg===0){this.leg=1;a.go([this.L(1.6,2.3),this.L(-1.8,2.3),this.L(-2.35,2.15)],{wk:'walkBox',sp:0.8,end:'idleBox',f:Math.atan2(p[0]-this.L(-2.35,2.15)[0],p[1]-this.L(-2.35,2.15)[1])});this.w3=3;}else if(this.leg===1){this.leg=2;a.act('look');this.w3=7;}else{this.leg=0;a.go([this.L(-1.8,2.3),this.L(1.6,2.3),this.L(2.0,1.4)],{wk:'walkBox',sp:1,end:'idleBox'});this.w3=8;}}
    this.shk=sh+((this.leg===2&&!a.busy?1:0)-sh)*Math.min(1,dt*4);if(this.shk>0.5){this.ss=(this.ss??0)-dt;if(this.ss<0){this.ss=0.62;snd('scratch',p[0],p[1],{made:1,vol:0.10,range:18,rate:0.8});}}
    /* somebody finds something */this.k-=dt;if(this.k<0){this.k=rnd(18,32);const q=pick([A[0],A[1]]),o=A[2];this.fd=[q,2.6];o.act(pick(['point','nod','talk2']));if(!this.odd&&miko(this.x,this.z)<4&&Math.random()<0.5){this.odd=1;tell(q,'Did you bury this one?');}else tell(q,pick(['A button. A very good button.','That one is a stone. Again.','Careful. Somebody made this.','Another spoon. They lost a lot of spoons.','Look at this. A thumb print in the clay.','Slowly. It has waited long enough to wait a bit more.']),11);}
    if(this.fd){this.fd[1]-=dt;if(this.fd[1]<0){A[2].act('sketch');this.fd=null;}}
    this.dw=(this.dw??0)-dt;if(this.dw<0&&miko(this.x,this.z)<1.5){this.dw=26;tell(A[2],'Mind the strings, please. Small paws only.');}
    A.forEach(q=>q.tick(dt,62));},
  off(){for(const a of this.A)a.hide();}};

// ============================================================================ the couple at the end of the dock
const SAY=[['We leave on Sunday.','Which Sunday?'],['I packed the sandwiches.','You packed them in June.'],['Is that our boat?','Ours is the one with the geraniums.'],['The wind is good today.','It was good yesterday too.'],['We could just go.','We could just stay.'],['Look, a dog.','See? Everything comes to us here.'],['Did you lock the cabin?','I never opened it.']];
const DC={n:'couple',R:80,d(x,z){const p=this.p||(this.p=PW.marinas&&PW.marinas[0]?PW.marinas[0].XZ(PW.marinas[0].HU,PW.marinas[0].H1-1.7):null);return p?hyp(x-p[0],z-p[1]):1e9;},ready:()=>!!(PW.ready&&PW.marinas&&PW.marinas[0]),
  build(g){const MR=PW.marinas[0],[x,z]=this.p,yaw=MR.ryV,F=new K.Bld(),y=this.y=MR.by,c=Math.cos(yaw),s=Math.sin(yaw);this.L=(a,b)=>[x+a*c+b*s,z-a*s+b*c];F.on(x,y,z,yaw);F.j=0.05;
    /* two folding chairs, side by side, looking down the river */for(const q of [-1,1]){const u=q*0.42;for(const e of [-0.22,0.22]){F.rod([u+e,0,0.22],[u+e,0.92,-0.32],0.014,WOOD,5);F.rod([u+e,0,-0.30],[u+e,0.42,0.24],0.014,WOOD,5);}F.box(u,0.40,-0.02,0.44,0.025,0.42,q<0?0x3f7a6a:0xc05a48);F.box(u,0.74,-0.24,0.44,0.34,0.025,q<0?0x3f7a6a:0xc05a48,-0.5);}
    /* a rug, a crate with the kettle and two cups, a letterbox (they do get post), the geraniums */F.j=0.02;F.box(0,0.008,0.25,1.7,0.014,1.3,0x8a4a5a);F.box(0,0.016,0.25,1.45,0.006,1.05,0xd8c49a);F.j=0.06;F.box(0,0.16,0.52,0.36,0.3,0.28,WOOD);F.lathe([[0,0.31],[0.075,0.31],[0.085,0.36],[0.05,0.43],[0,0.44]],0x4a8a9a,12,K.mx(0,0,0.5));F.tube([[0.07,0.36,0.5],[0.12,0.39,0.5],[0.13,0.43,0.5]],0.010,0x4a8a9a,5,6);for(const q of [-1,1])cyl(F,q*0.12,0.31,0.60,0.028,0.055,CREAM,9);
    F.rod([1.25,0,-0.55],[1.25,1.0,-0.55],0.022,WOOD,6);F.box(1.25,1.08,-0.55,0.19,0.17,0.3,0xb03a30,0,0,0,0.02);F.rod([1.36,1.12,-0.45],[1.36,1.27,-0.45],0.008,CREAM,4);F.box(1.36,1.25,-0.42,0.01,0.05,0.08,0xe0b040);
    for(let i=0;i<4;i++){const u=-1.3+(i===3?0.32:0),v=-0.7+i*0.36+(i===3?-0.9:0);cyl(F,u,0,v,0.08,0.16,0xb0603c,10,0.105);for(let k=0;k<6;k++)F.sph(u+Math.cos(k*2.4)*0.07,0.22+0.03*(k%3),v+Math.sin(k*2.4)*0.07,0.07,0x3f6f3a,6,5);for(let k=0;k<4;k++)F.sph(u+Math.cos(k*1.9+i)*0.08,0.33+0.035*(k%2),v+Math.sin(k*1.9+i)*0.08,0.038,[0xd03a2a,0xe87a90][i%2],6,5);}
    /* the suitcases, packed, with a cat's worth of dust */F.box(1.15,0.17,0.25,0.2,0.32,0.5,0x7a4a2c,0,0.15,0,0.03);F.box(1.15,0.42,0.25,0.18,0.16,0.4,0x4a5a6a,0,-0.1,0,0.03);
    /* a storm lamp on a crook */F.tube([[-1.2,0,0.85],[-1.2,1.3,0.85],[-1.12,1.5,0.85],[-0.98,1.42,0.85]],0.012,IRON,5,16);cyl(F,-0.98,1.12,0.85,0.055,0.02,IRON,9);F.e=1.4;cyl(F,-0.98,1.14,0.85,0.042,0.14,0xffd08a,9);F.e=0;cyl(F,-0.98,1.28,0.85,0.055,0.03,IRON,9,0.02);
    /* bone 1: the big umbrella, up in the rain and at noon. bone 2: a blanket each, for the cold */F.bone=1;F.rod([0,0,-0.52],[0,2.25,-0.35],0.018,WOOD,6);F.add(new THREE.ConeGeometry(1.25,0.42,10,1,true),0xe0b040,K.mx(0,2.15,-0.3));F.add(new THREE.ConeGeometry(1.24,0.40,10,1,true).scale(-1,1,1),0xb08a30,K.mx(0,2.14,-0.3));F.bone=2;for(const q of [-1,1])F.box(q*0.42,0.55,0.17,0.46,0.09,0.55,q<0?0xb03a30:0x23406a,0.12,0,0,0.04);F.bone=0;
    this.m=K.propMesh(F,{bones:3,name:'port-couple'});this.m.material.color.setScalar(0.8);this.uB=this.m.material.userData.uB.value;this.um=-1;g.add(this.m);{const p=this.L(-0.98,0.85);this.La=[K.lamp(p[0],y+1.25,p[1],0xffb060,4,8,2)];this.lampOn=1;}
    this.SO=K.solids();this.SO.add(x,z,0.72,0.3,yaw,y+0.8);const C=['sit','sitTalk','sitNod','sitLaugh','sitShrug','sitLook'];this.A=[mk('man',13201,'beret',C),mk('woman',13203,'n',C)];this.A.forEach((a,i)=>{const p=this.L((i?1:-1)*0.42,-0.04);a.sit(p[0],y+0.42,p[1],yaw,'sit');a.gy=y;a.h=1;});this.k=4;this.w=3;},
  get dockL(){return this.La;},
  tick(dt){const wet=!dry(),um=wet||H(11.5,15)?1:0,cold=K.winter()?1:0;if(um!==this.um||cold!==this.cd){this.um=um;this.cd=cold;um?this.uB[1].identity():gone(this.uB[1]);cold?this.uB[2].identity():gone(this.uB[2]);}for(const l of this.La)l.i=l.i0*K.U.uGl.value;
    this.k-=dt;if(this.k<0){this.k=rnd(3,6);this.A.forEach(a=>a.act(pick(['sit','sit','sitLook','sitNod'])));}
    /* the same talk, as always: one says, the other answers */if(this.say){this.say[1]-=dt;if(this.say[1]<0&&!talk.length){const a=this.A[1];a.act('sitShrug');tell(a,this.say[0],12);this.say=null;this.w=rnd(16,26);this.k=3;}}else{this.w-=dt;if(this.w<0){const q=SAY[this.i=((this.i??Math.floor(Math.random()*SAY.length))+1)%SAY.length];if(tell(this.A[0],q[0],8)){this.A[0].act('sitTalk');this.k=9;this.say=[q[1],0.4];}else this.w=2;}}
    this.A.forEach(a=>a.tick(dt,70));},
  off(){for(const a of this.A)a.hide();for(const l of this.La)l.i=0;}};

// ============================================================================ the captain
const CAP=['I am the captain here.','Permission to come aboard. Denied. Well, maybe.','I have guarded this boat all day. Nobody took it.','Gulls. They know what they did.','We go out on Saturdays. I steer.'];
const CD={n:'captain',R:60,d(x,z){if(!this.bt){if(!PW.boats)return 1e9;const MR=PW.marinas[0],w=MR.ways[1]||MR.ways[0];let bd=1e9;for(const b of PW.boats)if(b.MR===MR&&b.k==='CRUISER'){const e=hyp(b.x-w.x,b.z-w.z);if(e<bd){bd=e;this.bt=b;}}if(!this.bt)return 1e9;}return hyp(x-this.bt.x,z-this.bt.z);},ready:()=>!!(PW.ready&&PW.marinas&&PW.marinas[0]),
  build(){this.b=new Body(seeded(8611),{kit:'shiba',scarf:true,s:0.72,look:{a:[0,0,0x4a4440],b:[0xe8dcc4,0,0]}});this.lx=0;this.yaw=0;this.tx=0.5;this.st=1;this.bk=2;this.w=4;this.hop=0;},
  tick(dt,d){const B=this.b,q=this.bt,t=uTime.value,p=K.dog.pos;if(!B.ready)return;if(d>58){if(B.slot>=0)B.hide();return;}
    /* the boat's own rocking (pierwalk.js), so its feet stay on the deck */const ph=q.ph,rx=Math.sin(t*0.62+ph)*0.012,rz=Math.sin(t*0.83+ph*1.7)*0.022+Math.sin(t*0.31+ph*2.3)*0.010;_m.makeRotationFromEuler(_e.set(rx,q.ry,rz,'YXZ')).setPosition(q.x+Math.sin(t*0.27+ph)*0.05,q.MR.wy+Math.sin(t*0.71+ph)*0.045+Math.sin(t*0.43+ph*2)*0.03,q.z+Math.cos(t*0.23+ph*1.3)*0.05);
    const dx=p.x-q.x,dz=p.z-q.z,m=hyp(dx,dz),c=Math.cos(q.ry),s=Math.sin(q.ry),side=dx*c-dz*s,near=m<17;this.st-=dt;if(near)this.tx=clamp(side*0.4,-0.95,0.95);else if(this.st<0){this.st=rnd(3,8);this.tx=rnd(-0.9,0.9);}
    const go=this.tx-this.lx,sp=near?2.6:0.7;let clip='idle',rate=1,want=near?Math.atan2(dx,dz):this.yaw;if(Math.abs(go)>0.08){const v=Math.sign(go)*Math.min(Math.abs(go),sp*dt);this.lx+=v;want=q.ry+(go>0?PI/2:-PI/2);clip=near?'gallop':'walk';rate=near?0.7:1.1;}else if(!near&&this.st>2)clip='sniff';
    let a=((want-this.yaw)%TAU+TAU*1.5)%TAU-PI;this.yaw+=a*Math.min(1,dt*8);
    /* a bark for her, and one back if she barks first */const bT=K.dog.barkT||0;if(near&&bT>(this.bT??bT)+0.05)this.bk=0.5;this.bT=bT;this.bk-=dt;if(near&&this.bk<0){this.bk=rnd(5,11);this.hop=0.5;snd('bark',q.x,q.z,{vol:0.32,range:42,rate:1.32});}this.hop=Math.max(0,this.hop-dt);
    this.w-=dt;if(this.w<0&&m<8){this.w=tell({x:q.x,z:q.z,y:q.MR.wy+1.0,h:0.6},CAP[this.i=((this.i??-1)+1)%CAP.length],9)?22:2;}
    _v.set(this.lx,1.37,-5.15).applyMatrix4(_m);B.play(clip,dt,rate);B.show(_v.x,_v.y+Math.abs(Math.sin(this.hop*TAU*2))*0.10*(this.hop>0?1:0),_v.z,this.yaw,hyp(_v.x-camera.position.x,_v.z-camera.position.z));},
  off(){if(this.b&&this.b.slot>=0)this.b.hide();}};

// ============================================================================ the round
const ZN=[VB,DG,DC,CD];let err=0;
function show(z,v){z.on=v;z.g.visible=v;if(z.SO)z.SO.set(v);if(!v&&z.off)z.off();}
export function updatePortlife(dt){if(err>4||!K.ready())return;const p=camera.position,no=S.noAlive||S.indoor;let built=false;
  for(const z of ZN){if(z.bad)continue;try{
      if(no){if(z.on)show(z,false);continue;}
      if(!z.ok){z.wt=(z.wt||0)-dt;if(z.wt>0)continue;if(!z.ready()){z.wt=1;continue;}z.ok=true;}
      const d=z.d(p.x,p.z);if(!z.g){if(d>z.R||built)continue;z.bad=1;const g=z.g=new THREE.Group();g.name='port-'+z.n;g.matrixAutoUpdate=false;z.build(g);scene.add(g);built=true;z.bad=0;z.on=null;}
      const v=d<z.R;if(v!==z.on)show(z,v);if(!v)continue;K.tickU(dt);z.tick(dt,d);
    }catch(e){err++;z.bad=1;if(z.g)z.g.visible=false;console.error('portlife',z.n,e);}}}
export const PORTLIFE={ZN,VB,DG,DC,CD};
