// js/scenes/d.js: ten scenes of js/scenes.js (index.js says where)
import {C} from './kit.js';
const PI=Math.PI,TAU=PI*2,abs=Math.abs,sin=Math.sin,cos=Math.cos;
export default {

/* ---------------------------------------------------------------- Rue Saint-Claude: everything goes up in the basket */
basket:{cast:{nonna:['woman',0x74385a,0x3a3a44,{n:9611}],enzo:['casual',0xe07c34,0x3a4a6a,{s:0.68}],post:['man',0x3a66a4,0x2a2e3a,{hat:'cap'}]},
set(p){const H=3.05;p.at(0,0.42,0,H);/* her balcony */p.box(0,-0.05,0,1.9,0.09,0.84,C.oak);for(let i=0;i<13;i++)p.box(-0.9+i*0.15,0.45,0.4,0.05,0.86,0.025,C.green);for(const s of [-1,1])for(let i=0;i<4;i++)p.box(s*0.93,0.45,0.32-i*0.2,0.025,0.86,0.05,C.green);p.box(0,0.9,0.4,1.96,0.05,0.07,C.green);for(const s of [-1,1]){p.box(s*0.93,0.9,0,0.07,0.05,0.84,C.green);p.leg([s*0.75,-0.08,0.3],[s*0.75,-0.75,-0.38],0.06,C.dark);}p.box(-0.45,0.86,0.5,0.7,0.14,0.16,C.terra,0,0,0,0.02);for(let i=0;i<9;i++){p.sph(-0.76+i*0.077,0.98+0.03*(i%2),0.5+0.02*(i%3),0.055,C.leaf,6,5);if(i%2)p.sph(-0.76+i*0.077,1.05,0.54,0.032,[C.red,C.pink][i%4>1?1:0],6,5);}p.rod([0.62,1.1,0.4],[0.62,1.1,0.75],0.02,C.iron);p.rod([0.62,0.85,0.4],[0.62,1.1,0.4],0.02,C.iron);p.ring(0.62,1.05,0.76,0.06,0.018,C.iron,0,PI/2,14,5);
  p.at(1.9,0.75,-0.1);p.crate(0.5,0.3,0.36,C.wood,C.gold);p.solid(0.5,0.36,0.3);p.at(2.3,1.15,0.3);p.sack(C.cream,0.8);p.at(-1.9,0.7,0.2);p.stool(C.wood,0.42);p.at(0,0);
  p.part('bsk',q=>{q.lathe([[0.001,0],[0.14,0],[0.19,0.17],[0.2,0.17],[0.195,0.145],[0.13,0.02],[0.001,0.02]],C.straw,16);for(let i=0;i<3;i++)q.ring(0,0.04+i*0.05,0,0.155+i*0.016,0.008,C.oak,PI/2,0,18,4);q.tube([[-0.19,0.16,0],[-0.13,0.34,0],[0,0.4,0],[0.13,0.34,0],[0.19,0.16,0]],0.011,C.oak,5);});p.part('rope',q=>q.cord(0.009,C.cream));
  p.part('loaf',q=>{for(let i=0;i<3;i++)q.sph(-0.05+i*0.05,0.12+0.1*i,0.01*i,0.045,0xd9a05a,8,6,1.9);});p.part('mail',q=>{q.box(0,0.16,0,0.2,0.14,0.012,C.white,0.3);q.box(0.02,0.16,0.02,0.18,0.12,0.012,C.pink,0.2,0.2);});p.part('cat',q=>{q.sph(0,0.15,0,0.1,C.orange,10,8);q.sph(0,0.29,0.03,0.072,C.orange,10,8);for(const s of [-1,1]){q.add(new q.T.ConeGeometry(0.026,0.05,4),C.orange,q.M(s*0.04,0.365,0.03));q.sph(s*0.026,0.3,0.095,0.01,C.black,5,4);}q.tube([[0.08,0.1,-0.04],[0.17,0.14,-0.02],[0.18,0.25,0]],0.018,C.orange,5);});p.part('cookie',q=>{for(let i=0;i<4;i++)q.cyl(0.03*cos(i*2),0.1+i*0.02,0.03*sin(i*2),0.05,0.016,0xc98f4a,10);});},
tick(c){const b=c.bsk;c.rope.between([0.62,1.16,4.05],[b.u,b.v,b.h+0.4]);c.rope.k=1;const g=c.inb;if(g){g.set(b.u,b.v,b.h,b.yaw);}b.roll=0.05*sin(c.t*2.3)*(c.mv2?1.6:0.6);},
*act(c){const {nonna,enzo,post,bsk,loaf,mail,cat,cookie}=c;nonna.at(0.35,0.42,'o','idle');nonna.climb(3.05,0.01);enzo.at(1.5,1.6,[1.9,0.75],'idle');post.at(4.6,2.6,'l');bsk.set(0.62,1.17,3.45);c.inb=null;[loaf,mail,cat,cookie].forEach(q=>q.hide());const V=1.17;let n=0;
  const down=()=>{c.mv2=1;nonna.act('cartIdle');c.snd('pulley',bsk,{made:1,vol:0.06,range:16});return c.move(bsk,{h:0.42},3.4,{e:'l'});},up=()=>{c.mv2=1;nonna.act('cartPush');c.snd('pulley',bsk,{made:1,vol:0.06,range:16});return c.move(bsk,{h:3.45},4.2,{e:'l'});};
  while(!c.over){n++;nonna.act('callOut');yield 1.6;enzo.turn(nonna);enzo.act('lookUp');yield 1.4;yield down();c.mv2=0;nonna.act('point');
    if(n%3===1){yield enzo.to(1.6,1.35,[1.9,0.75],'scoop',1.3);yield 0.6;loaf.hold(enzo,{f:0.28,y:0.72});yield enzo.to(0.75,1.7,bsk,'cartIdle',1.2);c.inb=loaf;loaf.k=1;yield 0.4;}
    else if(n%3===2){post.to(1.35,1.9,bsk,'cartIdle',1.1);mail.hold(post,{f:0.26,y:0.72});yield post;c.inb=mail;mail.k=1;post.act('wave');yield 0.6;enzo.to(0.0,2.1,bsk,'idle');}
    else{/* the cat has its own ideas */cat.set(-1.9,0.7,0.42,0.4);enzo.act('point');yield 0.7;yield c.move(cat,{u:-0.6,v:1.2,h:0,yaw:1.4},0.7,{arc:0.25});yield 0.5;yield c.move(cat,{u:0.62,v:V,h:0.42,yaw:0.2},0.5,{arc:0.4});c.inb=cat;enzo.act('laugh');yield 0.8;}
    enzo.act('up');yield 0.4;yield up();c.mv2=0;const g=c.inb;nonna.act(g===cat?'laugh':'clap');yield 1.1;c.inb=null;g.hide();if(g===cat){cat.set(-0.35,0.85,3.97,0.3);nonna.act('pat');yield 1.6;cat.hide();}nonna.act('scoop');yield 1.1;
    /* something always comes back down */c.inb=cookie;cookie.k=1;yield down();c.mv2=0;const who=n%3===2?post:enzo;yield who.to(0.95,1.75,bsk,'cartIdle',1.2);c.inb=null;cookie.hold(who,{f:0.26,y:0.7});yield 0.5;who.act('eat');cookie.hold(who,{f:0.14,y:0.98});up();yield 2;cookie.hide();who.act('wave');nonna.act('wave');yield 1.6;if(who===post)post.to(5.2,2.7,'l','idle');enzo.to(1.5,1.6,[1.9,0.75],'idle');yield ()=>bsk.h>3.4;c.mv2=0;nonna.act('idle');yield 1.5;}},
last:['nonna','Basta. The basket is tired. Enzo, your mother is calling, I can see her from here.'],
say:`
nonna> Three floors and two knees. So I bought a rope.
nonna> I've sent down soup and I've sent down keys, and once my late husband's trombone. Everything I sent down came back up as something better.
nonna> My mother did this in Bari with the same knot. You could hear a whole street talking through its baskets.
nonna> I see everything from here. I saw you yesterday, you looked at that pigeon like it owed you money.
nonna> The young man on the second floor never waved. So I lowered a lasagna past his window, very slowly.
nonna> They named the street for the governor's saint, they tell me. He had the big house on the corner. He never once lent me sugar.
enzo> I put the bread in and a biscuit comes down. It's the best machine in the world.
enzo> The cat goes up by himself. He's allowed. He pays in purring.
enzo> I asked if I could go up in it. She thought about it for a really long time.
enzo> When she's sad she sends it down empty, just for the ride. Then I put a drawing in.
post> Officially I put the mail in the box. Unofficially I've never eaten so well.
post> I had this round the week my father died. She sent down a clean handkerchief and a pear. That's all. No note.
post> There's a hook at the end of every rope if you think about it. I'm the fish.
post> One letter a month comes from Bari. I don't put that one in the basket. I walk it up.`,
two:[`nonna> Is it fresh?
enzo> It's warm!
nonna> Warm from the oven or warm from your armpit?
enzo> From the oven! Mostly!`,
`post> Something from the tax office, signora.
nonna> Put it at the bottom.
post> Under what?
nonna> Under the next thing.`,
`enzo> Can you see the river from up there?
nonna> A small piece.
enzo> How big?
nonna> Like this. It's enough. I know the rest of it.`]},

/* ---------------------------------------------------------------- Rue Gosford: gravity, for ages six and up */
soapbox:{cast:{rox:['casual',0xc8503a,0x3a4a6a,{s:0.68}],ned:['casual',0x3a66a4,0x2a2e3a,{s:0.7}],pops:['man',0x6f7f45,0x3a3a44,{n:6060}],faye:['woman',0xe2a63c,0x2a2e3a]},
set(p,c){const s=c.gnd(-7,3)>c.gnd(7,3)?1:-1;c.dn=s;/* which way is down */p.at(s*6.6,2.3,s*-PI/2);for(const [x,y] of [[-0.85,0],[0,0],[0.85,0],[-0.42,0.42],[0.42,0.42]]){p.at(s*6.7,2.4+x,PI/2,y);p.hay();}p.at(s*6.7,2.4);p.solid(0.5,2.5,0.8);p.at(s*5.4,1.0);p.pole(1.9,0.022);p.base(0.16);p.solid(0.2,0.2,1);p.at(s*5.4,1.0,s*-0.5);const F=[];for(let i=0;i<4;i++)for(let j=0;j<3;j++)p.box(s*(0.08+i*0.13),1.82-j*0.12,0,0.128,0.118,0.012,(i+j)%2?C.black:C.white,0,0,0,0.002);p.at(-s*6.2,1.0,s*0.4);p.sign('START\nbrakes are\na feeling',0.6,0.46,{y:0.98,z:0.02,ink:'#b0362a'});p.pole(0.95,0.02);p.base(0.15);p.solid(0.2,0.2,0.9);p.at(-s*5.4,0.9);p.crate(0.46,0.26,0.34,C.wood);p.solid(0.46,0.34,0.26);p.at(0,0);
  p.part('car',q=>{q.box(0,0.26,0,0.5,0.05,1.35,C.wood);for(const x of [-1,1])q.box(x*0.24,0.38,-0.16,0.03,0.2,0.86,C.red);q.box(0,0.42,-0.6,0.5,0.32,0.03,C.red);q.cut([[-0.25,0.24],[0.25,0.24],[0.18,0.46],[-0.18,0.46]],C.red,0.03,q.M(0,0,0.42));q.cyl(0,0.35,0.55,0.001,0.001,C.red,4);q.box(0,0.33,0.56,0.34,0.13,0.26,C.mus,0.2,0,0,0.02);for(const z of [-0.5,0.5]){q.rod([-0.36,0.16,z],[0.36,0.16,z],0.016,C.iron);for(const x of [-1,1]){q.add(new q.T.CylinderGeometry(0.16,0.16,0.045,16).rotateZ(PI/2),C.black,q.M(x*0.36,0.16,z));q.add(new q.T.CylinderGeometry(0.06,0.06,0.055,10).rotateZ(PI/2),C.steel,q.M(x*0.36,0.16,z));}}q.ring(0,0.56,0.28,0.12,0.014,C.black,-0.9,0,18,5);q.rod([0,0.54,0.29],[0,0.36,0.44],0.014,C.iron);},null,{sh:[0.8,1.5]});p.parts('straw',6,q=>q.box(0,0,0,0.014,0.01,0.16,0xeed98f,0,0,0,0.002));},
*act(c){const {rox,ned,pops,faye,car,straw}=c,s=c.dn;const T=s*PI/2,V=2.4,U0=-s*5.3,U1=s*5.55;car.set(U0,V,0,T);const Q=[rox,ned];pops.at(-s*6.4,2.4,s>0?'r':'l','idle');faye.at(s*4.4,1.0,'o','film');straw.forEach(q=>q.hide());let k=0;const g=(u)=>c.gnd(u,V),ride=(q,u,clip)=>{q.seatOn(u-s*0.12,V,0.36,T,clip);};
  rox.at(U0,3.3,'i','idle');ned.at(U0+s*1.1,3.4,'i','idle');
  while(!c.over){const a=Q[k%2],b=Q[(k+1)%2];k++;const sl=Math.atan2(g(U0)-g(U0+s*2),2);car.pitch=sl;b.to(U0+s*1.4,3.4,car,'hop',1.6);yield a.to(U0,3.15,'i','idle',1.6);yield 0.3;ride(a,U0,'reins');car.set(U0,V,0,T,sl);yield 0.6;pops.to(U0-s*1.15,V,s>0?'r':'l','cartPush');a.act('sitWave');yield pops;b.act('up');yield 0.6;a.act('reins');pops.act('callOut');yield 1.2;pops.act('cartPush');c.snd('roll',car,{made:1,vol:0.09,range:24});
    /* off */let u=U0,v=0.4;let hit=false;faye.act('film');for(let i=0;i<260&&!hit;i++){const dt=0.04;v=Math.min(5.2,v+dt*(1.5+0.4*(k%2)));u+=s*v*dt;car.u=u;car.pitch=Math.atan2(g(u-s*0.5)-g(u+s*0.5),1);car.roll=0.03*sin(i*0.9)*v/4;ride(a,u,i<30?'reins':v>3.4?'up':'reins');if(i===26)pops.act('up');if(i===30)b.to(s*3.6,3.6,car,'up',4);if(s*u>s*U1)hit=true;yield dt;}
    c.snd('thump',car,{made:1,vol:0.16,range:24});straw.forEach((q,i)=>{q.set(U1+s*0.8,V-0.5+i*0.2,0.7,i);c.move(q,{u:U1-s*(0.3+0.35*(i%3)),v:V-1+i*0.42,h:0.02,yaw:i*3,pitch:i},0.8+0.05*i,{arc:0.7,e:'out'});});a.act('sitLaugh');faye.act('laugh');c.snd('cheer',a,{vol:0.05});yield 1.8;a.stand();a.at(U1-s*0.1,3.2,'o','up');yield 1.3;straw[0].hide();a.act('dance2');yield 1.6;pops.act('clap');
    /* and all the way back up */straw.forEach(q=>q.hide());a.to(U1-s*1.35,V-0.05,s>0?'l':'r','cartPush');yield a;yield b;const W=U1-U0;c.snd('roll',car,{made:1,vol:0.03});b.to(U1-s*1.3,V+0.75,s>0?'l':'r','idle');yield b;car.yaw=T;for(let i=0;i<=170;i++){const f=i/170,w=U1-W*f;car.u=w;car.pitch=Math.atan2(g(w-s*0.5)-g(w+s*0.5),1);car.roll=0;yield 0.055;if(i===0){a.to(U0+s*1.0,V-0.42,null,'idle',1.17,'cartPush');b.to(U0+s*1.0,V+0.42,null,'idle',1.17,'cartPush');}}yield [a,b];pops.act('nod');yield 0.6;b.act('hop');yield 0.6;}},
last:['pops','Last run. The hay has had enough, and so has my heart.'],
say:`
rox> It's got no brakes. It's got a me.
rox> The whole street's downhill if you're brave.
rox> I painted it red, so that's three seconds faster.
rox> My eyes are watering from the wind. Can we go again? That's also the wind.
ned> We took the wheels off a pram. The baby's fine. He's eleven, he's my brother.
ned> You steer with your ears. If you lean them.
ned> Rox went first because she wasn't scared. I went second because I was. Pops says that second's harder.
pops> I gave them the plans that I drew when I was nine. My father had said it'd never roll. I kept them sixty years to be sure.
pops> Name of a governor, this hill. Gosford. Came over from England to calm everybody down, and didn't. But he left us a very good slope.
pops> Somebody's got to push. You run three steps along with them and then you've got to stop. That's the job. Ask any parent.
pops> I checked the bolts four times. They think I'm slow. I'm terrified.
faye> I film every one. The hay's a very good actor.
faye> I said no. I said absolutely not. Then I went and got my helmet.
faye> Mind yourself, sweet thing, stand by me when they come. You'd chase it, wouldn't you? I would.`,
two:[`ned> What if it goes too fast?
pops> Then you'll get there early.
ned> Where?
pops> The hay.`,
`rox> Push harder this time!
pops> That was my hardest.
rox> Was it?
pops> No.`,
`faye> Are you two eating properly before you do this?
ned> We had cake.
faye> And before that?
ned> There was no before that.`]},

/* ---------------------------------------------------------------- Rue du Champ-de-Mars: left, right, no, the other left */
band:{cast:{major:['man',0xc8503a,0x2a2e3a,{hat:'top',n:1212}],toot:['casual',0xc8503a,0x2a2e3a],rat2:['casual',0xc8503a,0x2a2e3a,{n:777}],boom:['man',0xc8503a,0x2a2e3a,{n:3131}],olga:['woman',0xc8503a,0x2a2e3a]},
set(p){p.at(5.8,0.9,-0.3);p.crate(0.5,0.3,0.36,C.wood);p.solid(0.5,0.36,0.3);p.at(5.8,0.9,-0.3,0.3);p.bottle(-0.1,0,0,C.sky);p.bottle(0.05,0,0.05,C.green);p.at(-5.9,1.0,0.4);p.sign('BAND PRACTICE\n(sorry)',0.66,0.34,{y:1.0,z:0.02,ink:'#8a2f22'});p.pole(0.96,0.02);p.base(0.15);p.solid(0.2,0.2,0.9);p.at(0,0);
  p.part('baton',q=>{q.rod([0,-0.35,0],[0,0.4,0],0.014,C.dark);q.sph(0,0.44,0,0.05,C.gold,10,8);q.sph(0,-0.37,0,0.025,C.gold,7,5);});p.part('drm',q=>{q.add(new q.T.CylinderGeometry(0.31,0.31,0.24,22).rotateZ(PI/2),C.white);for(const s of [-1,1])q.ring(s*0.12,0,0,0.31,0.022,C.red,0,PI/2,24,5);for(let i=0;i<8;i++){const a=i*TAU/8;q.rod([-0.12,cos(a)*0.315,sin(a)*0.315],[0.12,cos(a+0.39)*0.315,sin(a+0.39)*0.315],0.006,C.gold,3);}});p.parts('mal',2,q=>{q.rod([0,0,0],[0,0,0.3],0.01,C.wood);q.sph(0,0,0.32,0.045,C.cream,8,6);});
  p.parts('cym',2,q=>{q.add(new q.T.CylinderGeometry(0.17,0.17,0.01,22).rotateZ(PI/2),C.gold);q.sph(0,0,0,0.04,C.gold,8,6);});p.part('tuba',q=>{q.tube([[0,0,0.12],[0,0.02,0.02],[0.05,-0.18,0],[0.1,-0.3,0],[0.2,-0.18,0],[0.18,0.2,0],[0.14,0.42,0]],0.045,C.gold,9,20);q.lathe([[0.045,0],[0.07,0.1],[0.15,0.2],[0.24,0.25],[0.23,0.255],[0.001,0.12]],C.gold,20,q.M(0.14,0.4,0));q.ring(0.1,-0.05,0,0.11,0.022,C.gold,0,0,18,6);});},
tick(c,dt){const t=c.bt=(c.bt||0)+dt*(c.play?1:0),b=abs(sin(t*PI*1.55));c.baton.hold(c.major,{f:0.2,r:0.22,y:1.18+0.14*b,roll:0.2*sin(t*4.8),pitch:0.15});c.drm.hold(c.boom,{f:0.3,y:0.78});c.mal.forEach((m,i)=>{const s=i?1:-1,h=c.play?Math.max(0,sin(t*PI*1.55+(i?PI:0))):0;m.hold(c.boom,{f:0.22,r:s*(0.42-0.09*h),y:0.82+0.16*h,yaw:-s*(0.5+0.7*h)});});const k=c.play?0.05+0.2*abs(sin(t*PI*0.775)):0.06;c.cym.forEach((m,i)=>m.hold(c.olga,{f:0.33,r:(i?1:-1)*k,y:0.92}));c.tuba.hold(c.rat2,{f:0.16,r:-0.02,y:1.0});},
*act(c){const {major,toot,rat2,boom,olga}=c;const B=[toot,rat2,olga,boom],D=1.25;c.play=0;const clip=q=>q===toot?'trumpet':q===rat2?'cartIdle':'cartIdle',line=(u,s)=>B.map((q,i)=>[u-s*(i+1)*D,2.3]);major.at(1.9,2.3,'r','idle');B.forEach((q,i)=>q.at(...line(1.9,1)[i],'r',clip(q)));let s=1;
  const march=function*(u,v,sp=0.85){const [a]=major.uv(),d=Math.sign(u-a)||1;major.to(u,v,null,'idle',sp,'walk');B.forEach((q,i)=>q.to(u-d*(i+1)*D,v,null,clip(q),sp,q===toot?'walkTray':'cartPush'));yield [major,...B];};
  while(!c.over){major.turn(s>0?'l':'r');major.act('up');yield 1.4;major.turn(s>0?'r':'l');c.play=1;c.snd('thump',boom,{made:1,vol:0.05,rate:0.9,range:18});c.par(function*(){for(let i=0;i<7;i++){yield 0.65;c.snd('thump',boom,{made:1,vol:0.05,rate:0.9,range:18});}});yield* march(s*4.6,2.3);major.act('up');yield 0.7;
    /* about turn, everybody. Everybody but one */const w=B[1+(c.r(3)|0)],R=B.filter(q=>q!==w);const [u0]=major.uv();s=-s;major.to([[u0,3.3],[u0+s*5.8,3.3]],null,'idle',1.15);R.forEach(q=>q.turn(s>0?'r':'l'));yield 0.5;R.forEach((q,i)=>{const [a]=q.uv();q.to([[a,2.4],[a+s*2.2,2.6]],null,clip(q),0.85,q===toot?'walkTray':'cartPush');});const [wu]=w.uv();w.to(Math.max(-6.3,Math.min(6.3,wu-s*3.2)),2.3,null,clip(w),0.85,'cartPush');yield 2.6;c.play=0;yield [major,...R];major.turn(w);major.act('hair');yield 1;R.forEach(q=>{q.turn(w);if(q!==toot)q.act('laugh');});yield [w];w.turn(major);yield 0.9;w.act('look');yield 1;major.act('point');yield 1.4;w.act('shrug');yield 0.8;
    yield w.to(major.uv()[0]-s*3.6,2.75,s>0?'r':'l',clip(w),2.4,'run');const [m0]=major.uv();const L=[...R,w].sort((a,b)=>s*(b.uv()[0]-a.uv()[0]));L.forEach((q,i)=>q.to(Math.max(-6.5,Math.min(6.5,m0-s*(i+1)*D)),2.3,s>0?'r':'l',clip(q),1.2));major.to(m0,2.3,s>0?'r':'l','idle');B.length=0;B.push(...L);yield [major,...L];major.act('bow');yield 1.3;}},
last:['major','Band, dismissed. Olga, that way. No. All right, you go that way and we will come with you.'],
say:`
major> The British marched up and down here for years, on the field behind. Hundreds of them, all turning the same way. I dream about it.
major> There are five of us and we've got six opinions about left.
major> I was in a real one once, with buttons. Nobody laughed. I left.
major> A parade's only walking, but with your chin up. You should try it to the shops.
major> We've got a booking! It's a birthday. She's ninety and she can't hear, she says that we're her favourites.
toot> I've got the melody. It's lonely. Everybody else has got something to hit.
toot> The neighbours asked us to stop. Then we stopped, and they asked if we were all right.
rat2> You breathe in at Tuesday and it comes out on Thursday. That's a tuba.
rat2> I turned right. Everyone else was wrong. It happens to great men.
boom> I can't see over it. I just go where the hat goes.
boom> My grandmother says that a drum's a heart with straps on. I put an extra strap on, for luck.
olga> Two notes, that's my part. They're the same note. But when I get it right you can feel it in your teeth.
olga> I joined because I wanted to be bad at something with other people. I'm bad at so much alone already.
olga> Fall in, sweetheart, you've got the legs for it. Twice as many as we have, and you all go the same way.`,
two:[`major> When I say left, what do we do?
rat2> We ask whose.
major> We turn left.
rat2> And then we ask whose.`,
`olga> Was that better?
major> It was louder.
olga> Is that better?
major> In this band it is.`,
`boom> Do we ever finish the tune?
major> Has anybody here heard the end of it?
toot> I thought you had it.
major> Then on we go.`]},

/* ---------------------------------------------------------------- Place Jacques-Cartier: a statue, and the child who knows better */
statue:{cast:{marb:['man',0xe8e4da,0xe8e4da,{n:2222,coat:0xdcd6c8,shoe:0xe8e4da,shy:1,dress:fl=>{fl.pal[0]=0xe4dfd2;if(fl.hp)fl.hp=[0xd8d2c4,0xd8d2c4,0xd8d2c4];}}],juno:['casual',0xe07c34,0x3a4a6a,{s:0.66}],aunt:['woman',0x2f7f80,0x3a3a44],luc:['man',0x74385a,0x3a3a44]},
set(p){p.at(0,1.3);p.box(0,0.09,0,1.0,0.18,1.0,0xd8d3c6);p.box(0,0.36,0,0.8,0.38,0.8,0xe6e1d4,0,0,0,0.02);p.box(0,0.57,0,0.9,0.06,0.9,0xd8d3c6);p.solid(1,1,0.6);p.sign('THE THINKER\nabout lunch',0.5,0.22,{y:0.47,z:0.41,ink:'#5a5244',bg:'#d8d3c6'});p.at(0.85,2.1);p.lathe([[0.16,0],[0.17,0.02],[0.1,0.1],[0.095,0.02],[0.001,0.012]],C.black,16);p.flat(0,0,0.09,0x4a2a2a,0.02);for(let i=0;i<4;i++)p.cyl(0.04*cos(i*2),0.02+0.006*i,0.04*sin(i*2),0.025,0.006,C.gold,10);p.at(0,0);
  p.part('orb',q=>{q.sph(0,0,0,0.1,0xe6e1d4,12,9);q.cyl(0,0.09,0,0.012,0.03,0xd8d3c6,6);});p.part('coin',q=>q.cyl(0,0,0,0.032,0.007,C.gold,12));p.part('fea',q=>{q.cut([[0,-0.13],[0.03,-0.02],[0.03,0.1],[0,0.16],[-0.03,0.1],[-0.03,-0.02]],C.sky,0.006);});},
*act(c){const {marb,juno,aunt,luc,orb,coin,fea}=c;marb.at(0,1.3,'o','sketch');marb.climb(0.6,0.01);orb.hold(marb,{f:0.32,y:1.02});juno.at(-0.6,3.1,'i','watch');aunt.at(-1.9,2.7,marb,'idle');luc.at(1.9,3.2,marb,'photo');coin.hide();fea.hide();const P=['sketch','thumb','present','armsX','lookUp','taichi'];let k=0;const freeze=q=>{marb.act(P[q%6]);};
  while(!c.over){k++;marb.turn('o');freeze(k);yield 1.5;juno.act('scratch');yield 1.6;yield juno.to([[0.9,2.8],[1.0,1.3]],marb,'watch',1);yield 0.9;/* the moment she's behind him he looks */marb.turn(-0.7);yield 0.8;yield juno.to([[0.8,0.45],[-0.7,0.45]],marb,'watch',1);marb.turn('o');yield 0.4;luc.act('laugh');aunt.act('nod');yield juno.to([[-1.1,1.3],[-0.6,2.6]],'i','hips',1.1);yield 1.2;
    if(k%2){/* a feather */fea.hold(juno,{f:0.32,y:0.95,pitch:0.5});juno.act('cartIdle');yield 0.6;juno.act('up');fea.hold(juno,{f:0.35,y:1.55,pitch:0.5});yield juno.to(-0.35,2.12,marb,'up',0.7);for(let i=0;i<5;i++){fea.ho.r=i%2?0.1:-0.06;yield 0.28;}marb.act('scratch');yield 0.7;juno.act('laugh');freeze(k);yield 0.5;juno.act('point');luc.act('point');yield 1.6;fea.hide();}
    else{juno.act('hop');yield 1.4;juno.act('yogaT');yield 1.8;luc.act('laugh');marb.act('nod');yield 0.7;freeze(k);yield 0.8;}
    /* a coin wakes him */yield luc.to(1.15,2.65,[0.85,2.1],'present',1);coin.set(1.0,2.45,0.8);yield c.move(coin,{u:0.85,v:2.1,h:0.05,pitch:9},0.45,{arc:0.2});c.snd('clack',coin,{vol:0.09,rate:1.9});coin.hide();yield 0.3;marb.act('bow');orb.hold(marb,{f:0.42,y:0.72});yield 1.6;marb.act('present');orb.hold(marb,{f:0.32,y:1.02});juno.act('clap');aunt.act('clap');yield 1.8;freeze(k+1);luc.to(1.9,3.2,marb,'photo');juno.to(-0.6,3.1,'i','watch');yield juno;aunt.act('idle');yield 1.6;}},
last:['marb','Ladies and gentlemen, the statue is getting a sandwich.'],
say:`
marb> You didn't see me. I'm marble.
marb> My nose. Since ten past two.
marb> The admiral up on his column has been standing since 1809, and I bet his feet are fine. He's got a lawyer.
marb> People tell me things. They think I'm stone. A man told me he was leaving his job, and I'm the only one that knows. I'm so proud of him.
marb> You're the only one who isn't fooled. You've been smelling my shoes for a minute and a half.
marb> My mother asks what I do all day. I say nothing. She says, and they pay you? She's telling everyone.
juno> He's alive. I saw his eyebrow.
juno> I told him a joke about a cheese and his tummy moved. So I've got one more joke and then I win.
juno> I tried it. I did eleven seconds. Then I remembered that I had legs.
juno> I'm not going until he sneezes. I've got pepper.
aunt> She hasn't stood in one place this long since she was born. I'm going to put him in my will.
aunt> I come here to sit. I haven't sat down. But I've seen everybody else do it and it looks marvellous.
luc> Forty photos of him and he hasn't blinked in one. I've blinked in all of mine.
luc> A whole square running about, and everybody looks at the one who's standing still. I should try that at work.`,
two:[`juno> Are you real?
marb> No.
juno> You said no.
marb> That was the wind.`,
`aunt> Leave the man alone, Juno.
juno> What man? That's a statue.
aunt> Then leave the statue alone.
juno> Why? He isn't doing anything.`,
`luc> How long can you do it for?
marb> Until somebody asks.
luc> Sorry.
marb> Four hours. It's all right. I was lonely.`]},

/* ---------------------------------------------------------------- Rue de Vaudreuil: the telephone company */
tincan:{cast:{ollie:['casual',0x3a66a4,0x2a2e3a,{s:0.68}],fern:['casual',0x4a8a5a,0x3a4a6a,{s:0.66}],mr_b:['suit',0x6a5a4a,0x3a3a44]},
set(p){for(const [u,v,y] of [[-0.75,0.85,0.4],[0.85,10.3,-2.4]]){p.at(u,v,y);p.crate(0.42,0.32,0.36,C.wood);p.solid(0.42,0.36,0.32);}p.at(1.25,0.9,-0.4);p.sign('HELLO CO.\nlocal calls only',0.6,0.36,{y:1.0,z:0.02,ink:'#2a4a7a'});p.pole(0.96,0.018);p.base(0.14);p.solid(0.2,0.2,0.9);p.at(-1.2,10.4,PI-0.5);p.crate(0.36,0.24,0.3,C.oak);p.at(0,0);p.parts('can',2,q=>{q.add(new q.T.CylinderGeometry(0.05,0.05,0.12,16,1,true).rotateX(PI/2),C.steel);q.add(new q.T.CircleGeometry(0.05,16),C.steel,q.M(0,0,0.06));q.add(new q.T.CylinderGeometry(0.052,0.052,0.06,16,1,true).rotateX(PI/2),C.red);for(const z of [-0.06,0.06])q.ring(0,0,z,0.05,0.005,C.steel,0,0,16,4);});p.part('str',q=>q.cord(0.007,C.white));p.part('knot',q=>{q.sph(0,0,0,0.03,C.red,7,5);for(const s of [-1,1])q.add(new q.T.ConeGeometry(0.03,0.07,4).rotateZ(s*PI/2),C.red,q.M(s*0.045,0,0));});},
tick(c){const {ollie:a,fern:b,can,str,knot}=c,E=q=>q==='talk'?{f:0.24,y:1.12}:{f:0.03,r:0.22,y:1.2};can[0].hold(a,E(c.sp===0?'talk':'ear'));can[1].hold(b,E(c.sp===1?'talk':'ear'));str.between(can[0],can[1]);str.k=1;const t=((c.t*0.9)%1),q=c.sp===0?t:1-t;if(c.sp>=0){const p=can[0],r=can[1];knot.k=1;knot.a=knot.pr=null;const [u0,v0]=c.uv(p.x,p.z),[u1,v1]=c.uv(r.x,r.z);knot.u=u0+(u1-u0)*q;knot.v=v0+(v1-v0)*q;knot.h=p.y+(r.y-p.y)*q-c.gnd(knot.u,knot.v)+0.02*sin(c.t*20);knot.yaw=PI/2;}else knot.k=0;},
*act(c){const {ollie,fern,mr_b}=c;ollie.at(-0.1,1.5,0,'idle');fern.at(0.1,9.6,PI,'idle');mr_b.at(-1.0,5.5,'r','idle');c.sp=0;let k=0;
  while(!c.over){k++;c.sp=0;ollie.act('callOut');fern.act('lift');yield 3;c.sp=-1;fern.act('nod');yield 0.9;c.sp=1;fern.act('callOut');ollie.act('lift');yield 2.8;ollie.act('laugh');c.sp=-1;yield 1.2;
    if(k%2){/* the grown up would like a word */yield mr_b.to([[-0.95,8.2],[-0.75,9.3]],fern,'idle');mr_b.act('bow');yield 1.2;fern.act('nod');yield 0.7;mr_b.act('lift');c.sp=0;ollie.act('callOut');yield 2.6;c.sp=-1;mr_b.act('laugh');yield 1.4;mr_b.act('talk');yield 1.8;mr_b.act('hair');yield 1;yield mr_b.to([[-1.0,7.5],[-1.0,5.5]],'r','idle');}
    else{/* a secret: too quiet for the wire, so she runs it over */c.sp=1;fern.act('callOut');yield 1.6;c.sp=-1;ollie.act('scratch');yield 1;ollie.act('shrug');yield 1;yield fern.to([[0.5,7],[0.6,2.6],[0.45,1.75]],ollie,'talk',2.6);yield 1.5;ollie.act('up');yield 1;ollie.act('laugh');fern.act('laugh');mr_b.turn(ollie);mr_b.act('watch');yield 1.6;yield fern.to([[0.6,2.8],[0.4,7.5],[0.1,9.6]],PI,'idle',2.4);mr_b.turn('r');mr_b.act('idle');}
    if(c.miko(0,5.5,2.2)){ollie.act('point');c.sp=0;yield 1.4;fern.act('wave');yield 1.2;}yield 0.6;}},
last:['ollie','I have to hang up. It is dinner. I said, I have to hang up! Dinner!'],
say:`
ollie> Keep the string tight or the words fall out in the middle.
ollie> We've got real phones. They're at home, charging. They're boring.
ollie> She lives on that end and I live on this end. It's long distance.
ollie> You're a party line now. That's when somebody's standing on the call.
fern> I can hear him breathing. It's nice. It's like a shell but with Ollie in.
fern> He said, are you there? And I said yes. And then we didn't say anything for ages, and it was the best call.
fern> I'm moving in the summer. We're measuring how much string.
fern> You can only talk one at a time. So you have to listen. Mum wants one for the kitchen.
mr_b> I install telephone systems for a living. Forty floors. And I've just been put on hold by a girl with a bean tin.
mr_b> I asked to speak to the manager and they handed me the same tin.
mr_b> I listened for a second. He said over and over, can you hear me, and she said yes, yes, yes. I don't think that I've had a better call in years.
mr_b> The governor of New France used to have his house and garden on this little street. He'd have had to send a boy running with a note. Look, progress.
mr_b> I rang my brother just now, on the ordinary kind. It had been a while. We talked about beans.
fern> Do you want to say something? Put your nose in. Not that far.`,
two:[`ollie> What did you have for lunch?
fern> Beans.
ollie> Me too.
fern> I know. I've got your tin.`,
`mr_b> Is there a charge for this?
ollie> It's one secret a minute.
mr_b> I'm afraid of escalators.
ollie> You've got two minutes.`,
`fern> Say something far away.
ollie> Mongolia.
fern> No, say it like you're far away.
ollie> I miss you.
fern> That's it.`]},

/* ---------------------------------------------------------------- Rue Saint-Gabriel: the arm of Madame Odette */
armwrestle:{cast:{odette:['woman',0xe59aa8,0x3a3a44,{s:0.86,n:9611}],bruno:['man',0xc8503a,0x2a2e3a,{s:1.08}],cole:['man',0x3a66a4,0x3a3a44,{s:1.04}],ref:['casual',0xf5f2ea,0x26242b]},
set(p){p.at(0,1.7);p.lathe([[0.001,0],[0.24,0],[0.3,0.2],[0.31,0.4],[0.3,0.62],[0.25,0.8],[0.001,0.8]],C.oak,20);for(const y of [0.1,0.25,0.57,0.71])p.ring(0,y,0,y>0.2&&y<0.6?0.306:0.275,0.012,C.iron,PI/2,0,24,4);p.cyl(0,0.8,0,0.42,0.04,C.wood,24);p.solid(0.72,0.72,0.84);p.at(-1.05,1.7);p.stool(C.dark,0.62);p.at(1.0,1.7);p.stool(C.dark,0.46);p.at(-2.4,0.9,0.3);p.round(0.24,0.62,C.wood);p.at(-2.4,0.9,0,0.62);p.lathe([[0.001,0],[0.07,0],[0.03,0.04],[0.02,0.09],[0.08,0.16],[0.09,0.26],[0.08,0.26],[0.06,0.17],[0.001,0.13]],C.gold,16);p.at(2.7,0.95,-0.3);p.sign('ODETTE 214\nEVERYBODY 0',0.7,0.42,{y:1.25,z:0.03,name:'score',bg:'#2a3a34',ink:'#f4f1e8'});for(const s of [-1,1])p.leg([s*0.28,1.3,0],[s*0.32,0,0.08],0.032,C.dark);p.leg([0,1.25,-0.02],[0,0,-0.35],0.028,C.dark);p.solid(0.6,0.35,1.1);
  p.at(0,0);p.part('arms',q=>{for(const s of [-1,1])q.add(new q.T.CylinderGeometry(0.035,0.045,0.42,8),s<0?C.pink:C.red,q.M(s*0.11,0.19,0,0,0,s*0.55));q.sph(0,0.37,0,0.06,C.skin,9,7);});},
*act(c){const {odette,bruno,cole,ref,arms}=c;const B=[bruno,cole];odette.seatOn(-1.05,1.7,0.6,'r','sit');ref.at(-0.05,0.85,'o','idle');bruno.at(1.6,2.6,[0,1.7],'idle');cole.at(2.5,2.9,[0,1.7],'armsX');arms.hide();let n=214,k=0;c.score.draw('ODETTE '+n+'\nEVERYBODY 0');
  while(!c.over){const a=B[k%2],o=B[(k+1)%2];k++;odette.act('sitSip');o.to(2.3,2.8,[0,1.7],'watch');yield a.to(1.55,2.3,odette,'stretch',1);yield 1.4;a.act('pump');yield 1.2;odette.act('sitHair');yield 0.8;a.to(1.35,1.75,odette,'idle');yield a;a.seatOn(1.0,1.7,0.46,'l','sitLean');odette.act('sitLean');yield 0.9;arms.set(0,1.7,0.84,0);odette.act('reins');a.act('reins');ref.act('scoop');yield 0.9;ref.act('up');yield 0.5;ref.act('watch');
    /* he pushes. She thinks about something else */let r=0;for(let i=0;i<44;i++){const f=i/44;r=(f<0.55?-0.32*sin(f/0.55*PI/2):-0.32)+0.05*sin(i*1.9);arms.roll=-r;arms.h=0.84+0.006*sin(i*3);if(i===14)odette.act('sitHair');if(i===24)odette.act('reins');if(i===20)o.act('up');yield 0.11;}
    odette.act('sitSip');yield 0.7;odette.act('reins');yield c.move(arms,{roll:-1.35},0.22,{e:'in'});c.snd('thump',arms,{made:1,vol:0.15,range:18});arms.roll=-1.35;a.act('sitTilt');ref.act('point');o.act('hair');yield 0.9;arms.hide();odette.act('sitWave');n++;c.score.draw('ODETTE '+n+'\nEVERYBODY 0');c.snd('cheer',ref,{vol:0.05});a.stand();a.at(1.4,2.0,odette,'shrug');ref.act('clap');yield 1.8;a.act('bow');yield 1.4;odette.act('sitPoint');yield 1.2;
    if(c.miko(0,2,3.4)){odette.act('sitWave');ref.act('laugh');yield 1.6;}a.to([[1.9,2.5],[2.7,3.1]],[0,1.7],'hips');yield 1.4;}},
last:['odette','Two hundred and something, nil. Bruno, carry my stool. Gently, it is older than you.'],
say:`
odette> I'm eighty three. I've lifted eleven grandchildren and a stove.
odette> He pushes with his arm. I push with 1961.
odette> I look at them kindly until they feel guilty. Then I put them down.
odette> There's been an inn along here since the 1600s, and I'd say that a few tables have had this conversation. I can't be the first woman to win it.
odette> My husband never beat me either. He used to say that he let me. On his last day he said, Odette, I never let you.
odette> You've got good shoulders. Don't let anybody tell you that you're small, they said it to me.
bruno> I bench a hundred and twenty. I bench a hundred and twenty and she was drinking tea.
bruno> It's like pulling on a building. A building that calls you dear.
bruno> I lost on Monday, Tuesday and Wednesday. I'm sleeping very well. I don't know what it is.
cole> I told the gym about her. There's a bus coming on Saturday.
cole> I was a bit low when I came here the first time. She said sit down, give me your hand. I thought she was being nice. She was. She also destroyed me.
cole> There's no trick. I've looked under the barrel.
ref> All a referee does is count. And then I help them up.
ref> Two hundred and fourteen. I keep it on the board because on the board nobody argues.`,
two:[`bruno> Best of three?
odette> We did best of three.
bruno> Best of two hundred?
odette> We did that too, dear.`,
`ref> Elbows on the wood. No twisting.
cole> She's knitting with the other hand!
ref> There's no rule about knitting.
cole> There should be a rule about knitting.`,
`odette> You're thinner.
bruno> I'm training.
odette> You need soup.
bruno> I need to win.
odette> Soup first.`]},

/* ---------------------------------------------------------------- Rue Saint-Vincent: a poem while you wait */
poems:{cast:{yves:['man',0x4a6a4a,0x3a3a44,{hat:'cap',n:1919}],nadia:['business',0x3a66a4,0x2a2e3a],gord:['worker',0xe07c34,0x3a3a44],belle:['dress',0xe2a63c,0x3a3a44]},
set(p){p.at(-0.6,1.35);p.table(0.95,0.56,0.7,C.wood);p.at(-0.6,1.35,PI,0.7);/* the typewriter: it looks at him */p.box(0,0.035,0,0.32,0.06,0.3,C.teal,0,0,0,0.02);p.box(0,0.1,-0.07,0.3,0.09,0.13,C.teal,0,0,0,0.03);p.add(new p.T.CylinderGeometry(0.028,0.028,0.38,12).rotateZ(PI/2),C.black,p.M(0,0.165,-0.09));for(const s of [-1,1])p.add(new p.T.CylinderGeometry(0.04,0.04,0.02,12).rotateZ(PI/2),C.iron,p.M(s*0.2,0.165,-0.09));for(let j=0;j<3;j++)for(let i=0;i<8;i++)p.cyl(-0.112+i*0.032+(j%2)*0.012,0.066+0.012*(2-j),0.05+j*0.034,0.012,0.008,C.cream,7);p.at(-0.6,0.68);p.stool(C.dark,0.46);p.at(0.95,0.95,-0.15);p.sign('POEMS\nwhile you wait\n(they are short)',0.6,0.5,{y:0.95,z:0.02,ink:'#1f4a5a'});p.leg([-0.24,0.92,0],[-0.27,0,0.06],0.028,C.dark);p.leg([0.24,0.92,0],[0.27,0,0.06],0.028,C.dark);p.leg([0,0.9,-0.02],[0,0,-0.28],0.026,C.dark);p.solid(0.56,0.3,0.9);p.at(-1.7,1.0,0.3);p.suitcase(C.brick);p.solid(0.52,0.2,0.4);p.at(-0.22,1.35,0,0.7);p.mug(0,0,0.14,C.cream);
  /* a line with today's */p.at(-2.6,0.75);p.pole(1.75,0.02);p.base(0.14);p.solid(0.2,0.2,1);p.at(2.5,0.75);p.pole(1.75,0.02);p.base(0.14);p.solid(0.2,0.2,1);p.at(0,0.75);p.tube([[-2.6,1.72,0],[-1.3,1.6,0],[0,1.56,0],[1.3,1.6,0],[2.5,1.72,0]],0.006,C.cream,4,24);for(let i=0;i<6;i++){const u=-2.0+i*0.78;p.box(u,1.44+0.012*abs(i-2.5),0,0.17,0.23,0.005,C.white,0,0.1*sin(i),0.05*sin(i*3));p.box(u,1.56,0.004,0.015,0.05,0.014,C.oak);for(let j=0;j<4;j++)p.box(u-0.01*(j%2),1.5-j*0.035,0.004,0.1-0.02*(j%2),0.006,0.003,C.black,0,0,0,0.001);}
  p.at(0,0);p.part('sheet',q=>{q.box(0,0,0,0.17,0.23,0.006,C.white);for(let j=0;j<4;j++)q.box(-0.01*(j%2),0.05-j*0.035,0.005,0.1-0.02*(j%2),0.006,0.002,C.black,0,0,0,0.001);});p.part('ball',q=>{for(let i=0;i<6;i++)q.sph(0.02*cos(i*2.1),0.02*sin(i*3),0.02*sin(i*2.1),0.03,C.white,5,4);});},
*act(c){const {yves,nadia,gord,belle,sheet,ball}=c;const Q=[nadia,gord,belle];yves.seatOn(-0.6,0.68,0.46,'o','piano');Q.forEach((q,i)=>q.at(1.7+i*0.75,2.4+0.15*(i%2),'l','idle'));sheet.hide();ball.hide();let k=0;
  while(!c.over){const a=Q[k%3];k++;Q.forEach(q=>q!==a&&q.to(1.6+(Q.indexOf(q)%2)*0.95,2.5,'l',c.pick(['idle','watch','look']),0.9));yield a.to(-0.5,2.3,yves,'idle',0.95);a.act('talk');yves.act('sitNod');yield 2.6;a.act('shrug');yves.act('sitTilt');yield 1.5;yves.act('piano');c.snd('clack',yves,{vol:0.05,rate:2.4,range:11});yield 0.4;for(let i=0;i<3;i++){c.snd('clack',yves,{vol:0.05,rate:2.2+0.3*i,range:11});yield 0.55;}a.act('watch');yield 0.8;
    if(c.r()<0.4){/* no. Not that */yves.act('sitHair');yield 1.1;ball.set(-0.6,1.1,1.1);yves.act('sitWave');yield c.move(ball,{u:-1.7+c.r(-0.5,0.5),v:2.0+c.r(0.6),h:0.04,pitch:6},0.7,{arc:0.5});a.act('laugh');yield 0.8;yves.act('piano');for(let i=0;i<3;i++){c.snd('clack',yves,{vol:0.05,rate:2.2+0.3*i,range:11});yield 0.6;}}
    yves.act('piano');yield 1.6;yves.act('sitPoint');sheet.set(-0.55,1.3,1.0);a.act('cartIdle');yield c.move(sheet,{v:1.95,h:0.98},0.6);sheet.hold(a,{f:0.27,y:0.98,pitch:-0.45,yaw:PI});a.act('mapH');yield 2.6;yves.act('sit');a.act(['hair','watch','stretch'][k%3]);yield 1.6;a.act('bow');yield 1.4;yves.act('sitWave');sheet.hold(a,{f:0.2,y:0.8,pitch:-0.2,yaw:PI});Q.filter(q=>q!==a)[0].act('point');yield a.to([[-0.4,3.0],[2.9,2.95]],'l','mapH',0.8);yield 0.8;sheet.hide();ball.hide();yves.act('sitSip');yield 1.4;}},
last:['yves','The ribbon is dry. So am I. Come back when something happens to you.'],
say:`
yves> You tell me one small thing. Not the big thing. I'll find the big thing in it.
yves> A man asked for a poem about his van. We were both in tears by the second line.
yves> The letter E sticks. So everybody gets a bit of hesitation for free.
yves> This street's been here since sixteen eighty nine. I'm only adding a few lines.
yves> I charge what it's worth to you. Some days it's a coin, some days it's a sandwich. One lady gave me her umbrella and walked home in the rain, singing.
yves> For you it'd be four lines. Nose, wind, somebody's hand, home. There, I've done it, and I didn't even sit down.
nadia> I asked for something about spreadsheets. He asked me who I make them for. I had to go and stand by the wall.
nadia> I read contracts all day. I'd forgotten that words could be on my side.
nadia> It's folded in my shoe. I didn't have a pocket.
gord> It's for my wife. I lay bricks. I can say I love you with a chimney but she's got a chimney.
gord> He got it in one. He put, she leaves the hall light on. I never told him that. I might have told him that.
gord> I've read it nine times. I'm going to have to sit in the truck a while.
belle> Every day I'm last in the line. I let the others go first and I listen to what they ask for.
belle> Everyone thinks that theirs is the strange one, you know. And it's always the same three things. Come back, thank you, and look at that bird.`,
two:[`nadia> Does it have to rhyme?
yves> Does it have to?
nadia> No.
yves> There. You're free.`,
`gord> What rhymes with Ghislaine?
yves> Rain. Window pane. Come home again.
gord> Stop, stop. I've got to work this afternoon.`,
`belle> Who writes one for you?
yves> Nobody's asked.
belle> I'm asking.
yves> Then sit down here. Mind the E.`]},

/* ---------------------------------------------------------------- Rue Saint-Jean-Baptiste: a donkey full of sweets */
pinata:{cast:{lola:['casual',0xe59aa8,0x3a4a6a,{s:0.66}],max3:['casual',0x4a8a5a,0x2a2e3a,{s:0.7}],uncle:['man',0xe2a63c,0x3a3a44,{n:5533}],mom:['woman',0x3a66a4,0x3a3a44]},
set(p){for(const s of [-1,1]){p.at(s*2.2,1.7);p.rod([0,0,-0.35],[0,2.9,0],0.035,C.wood);p.rod([0,0,0.35],[0,2.9,0],0.035,C.wood);p.solid(0.12,0.8,2.5);}p.at(0,1.7,0,2.86);p.add(new p.T.CylinderGeometry(0.04,0.04,4.6,10).rotateZ(PI/2),C.oak);for(let i=0;i<11;i++)p.cut([[-0.12,0],[0.12,0],[0,-0.24]],[C.red,C.sky,C.mus,C.pink,C.green][i%5],0.008,p.M(-1.9+i*0.38,-0.04,0.05));p.at(3.1,1.0,-0.3);p.table(0.8,0.5,0.66,C.wood);p.at(3.1,1.0,-0.3,0.66);p.cake(0,C.pink,0.15,0.11);for(let i=0;i<7;i++){const a=i*TAU/7;p.cyl(cos(a)*0.09,0.13,sin(a)*0.09,0.007,0.07,[C.sky,C.mus][i%2],5);p.e=2.4;p.sph(cos(a)*0.09,0.215,sin(a)*0.09,0.011,0xffd58a,5,4,1.6);p.e=0;}
  p.at(0,0);p.part('burro',q=>{const F=[C.pink,C.mus,C.sky,C.red,C.green];const fr=(x,y,z,w,h,d,i)=>{const n=Math.round(h/0.05);for(let j=0;j<n;j++)q.box(x,y-h/2+(j+0.5)*h/n,z,w+0.014*(j%2),h/n*0.92,d+0.014*(j%2),F[(j+i)%5],0,0,0,0.006);};fr(0,0,0,0.5,0.24,0.2,0);for(const x of [-0.19,0.19])for(const z of [-0.06,0.06])fr(x,-0.22,z,0.07,0.22,0.07,1);fr(0.27,0.17,0,0.11,0.22,0.12,2);fr(0.36,0.27,0,0.25,0.13,0.13,3);for(const z of [-0.045,0.045])q.box(0.29,0.41,z,0.035,0.15,0.035,C.pink,0,0,0.15,0.01);for(const z of [-0.07,0.07])q.sph(0.38,0.3,z,0.018,C.black,6,5);q.tube([[-0.25,0.05,0],[-0.34,0,0],[-0.35,-0.12,0]],0.022,C.red,5);q.rod([0,0.12,0],[0,0.5,0],0.008,C.cream,4);});p.part('cord2',q=>q.cord(0.009,C.cream));p.part('bat',q=>{q.rod([0,0,0],[0,0,0.62],0.018,C.wood,8,0.024);for(let i=0;i<5;i++)q.ring(0,0,0.06+i*0.12,0.021,0.006,[C.red,C.sky][i%2],0,0,10,4);});p.part('band2',q=>{q.ring(0,0,0,0.155,0.02,C.red,PI/2,0,20,6);for(const s of [-1,1])q.box(s*0.03,-0.04,-0.17,0.03,0.12,0.012,C.red,0.3,0,s*0.3,0.004);});p.parts('swt',10,(q,i)=>{q.sph(0,0,0,0.028,[C.red,C.sky,C.mus,C.pink,C.green][i%5],7,5);for(const s of [-1,1])q.add(new q.T.ConeGeometry(0.02,0.03,5).rotateZ(-s*PI/2),C.cream,q.M(s*0.036,0,0));});},
tick(c,dt){c.sv=(c.sv||0)+(-(c.sw||0)*9-(c.sv||0)*0.5)*dt;c.sw=(c.sw||0)+c.sv*dt;const y=c.hy=(c.hy??1.55)+((c.want??1.55)-(c.hy??1.55))*Math.min(1,dt*3.5),L=2.8-y-0.5,b=c.burro;if(b.k>0){b.set(sin(c.sw)*L,1.75,y+(1-cos(c.sw))*L,0.25*sin(c.t*0.8),0,-c.sw);c.cord2.between([0,1.72,2.82],[b.u+sin(c.sw)*-0.0,1.75,b.h+0.48]);c.cord2.k=1;}else c.cord2.k=0;},
*act(c){const {lola,max3:max,uncle,mom,burro,bat,band2,swt}=c;const Q=[lola,max];burro.k=1;c.want=1.55;uncle.at(2.55,2.0,'l','up');mom.at(-2.8,2.4,[0,1.7],'film');lola.at(-0.5,3.4,'i','idle');max.at(0.8,3.6,'i','idle');swt.forEach(q=>q.hide());band2.hide();let k=0;
  while(!c.over){const a=Q[k%2],b=Q[(k+1)%2];k++;b.to(1.3,3.5,[0,1.7],'hop',1.4);yield a.to(0,2.75,'i','idle',1.3);band2.hold(a,{f:0.0,y:1.4});bat.hold(a,{f:0.2,r:0.2,y:0.8,pitch:-0.9});mom.to(-0.6,2.95,a,'dj',1.2);yield mom;for(let i=1;i<=8;i++){a.yaw+=TAU/8;yield 0.17;}mom.to(-2.8,2.4,[0,1.7],'film',1.2);a.face=null;a.yaw=c.yaw+PI+0.7;yield 0.5;
    for(let s=0;s<5;s++){const hit=s===3||(s===4&&k%3),off=[0.9,-0.6,0.4,0.05,0][s];c.want=hit?1.18:1.72;yield 0.35;a.turn([off,1.7]);a.act('up');bat.hold(a,{f:0.16,r:0.18,y:1.25,pitch:-1.3});yield 0.4;a.act('cartIdle');bat.hold(a,{f:0.3,r:0.12,y:0.98,pitch:-0.3,yaw:-0.3});if(hit){c.sv=(c.sv||0)+4.4*(s%2?1:-1);c.snd('thump',burro,{made:1,vol:0.13,rate:1.5});b.act('up');uncle.act('hair');}else{c.snd('flap',a,{vol:0.05});uncle.act('laugh');a.to(a.uv()[0]*0.4+off*0.3,2.7,[off,1.7],'cartIdle',1.4);}yield 0.8;uncle.act('up');if(s===4&&k%3===0){/* there it goes */c.sv+=5;c.snd('cheer',b,{vol:0.08,range:22});swt.forEach((q,i)=>{const g=i*TAU/10;q.set(0,1.8,1.3);c.move(q,{u:cos(g)*(0.9+0.5*(i%3)),v:2.5+sin(g)*0.8,h:0.03,yaw:i,roll:i*2},0.8+0.06*(i%4),{arc:0.7,e:'out'});});}}
    band2.hide();bat.hold(a,{f:0.12,r:0.24,y:0.5,pitch:0.9});a.act('laugh');yield 0.8;if(k%3===0){Q.forEach((q,i)=>q.to(i?0.9:-0.8,2.7,swt[i*5],'scoop',2.2));uncle.to(1.7,2.7,[0,2.5],'pat');yield 1.4;swt.forEach((q,i)=>i%2&&q.hide());yield 0.8;Q.forEach((q,i)=>q.to(i?-0.2:0.5,3.0,swt[2+i*4],'pat',2));yield 1.6;swt.forEach(q=>q.hide());Q.forEach(q=>q.act('eat'));yield 2;uncle.act('clap');uncle.to(2.55,2.0,'l','up');}
    bat.hide();yield 0.5;}},
last:['uncle','The donkey wins. The donkey always wins. Cake, everybody.'],
say:`
uncle> I made him myself out of newspaper and flour. It took four nights. I've gone and got attached.
uncle> I'm on the rope. My job's to make it difficult and look surprised.
uncle> You swing in the dark at something that you can't see, with everyone you love shouting directions. I turned fifty like that.
uncle> His name's Señor Martes. I shouldn't have given him a name.
mom> She's seven today. I came to this city with her in my belly and one suitcase, and look, there's a donkey.
mom> I told her about it on the phone to my sister, how we used to do this in my grandmother's yard. She was listening. She drew it, and he built it.
mom> Stand here with me, precious. She swings that stick like her father parks.
mom> We don't need to win at it. I'd be happy if he never broke.
lola> I hit the wall and a hat and my cousin.
lola> When you've got the blindfold on, the whole street's bigger. I could hear the cake.
lola> I'm seven. It started this morning. So far it's really good.
max3> I'm helping her by shouting left. I'm not saying whose left.
max3> There's a toffee in there with my name on it. I wrote it on.
max3> This street's named after Saint John the Baptist. He ate bugs and honey. We've got better sweets.`,
two:[`lola> Am I close?
max3> You're so close!
lola> To what?
max3> To the lamp post!`,
`mom> Lower the poor child a donkey.
uncle> She's nearly got it.
mom> She's facing the river.
uncle> It's a long rope.`,
`max3> What if there's nothing in it?
uncle> There's always something in it.
max3> But what if?
uncle> Then we'll have had a lovely time hitting nothing, which is most sports.`]},

/* ---------------------------------------------------------------- Rue Saint-Dizier: a balloon, just out of reach */
balloon:{cast:{ivy:['casual',0xe07c34,0x3a4a6a,{s:0.62}],ray:['man',0x4a6a8a,0x3a3a44,{n:6161}],uma:['casual',0x2f7f80,0x2a2e3a],walt:['suit',0x4a4a56,0x3a3a44]},
set(p){p.at(0,1.6);/* an old iron post with an arm out for a lantern */p.lathe([[0.001,0],[0.2,0],[0.2,0.08],[0.12,0.14],[0.1,0.4],[0.055,0.5]],C.iron,16);p.rod([0,0.45,0],[0,4.0,0],0.05,C.iron,10,0.04);p.sph(0,4.05,0,0.07,C.iron,9,7);p.tube([[0,3.7,0],[0.35,3.95,0],[0.72,3.92,0],[0.85,3.7,0]],0.022,C.iron,6,14);p.tube([[0,3.4,0],[0.2,3.45,0],[0.3,3.65,0],[0.2,3.8,0]],0.014,C.iron,5,12);p.solid(0.4,0.4,3);p.at(0.85,1.6,0,3.28);p.lantern(C.iron,1.35);p.at(-1.9,0.9,0.3);p.bench(1.2,C.green);p.at(0,0);
  p.part('bal',q=>{q.balloon(C.red,0.19);});p.part('str',q=>q.tube([[0,0,0],[0.02,-0.3,0.01],[-0.03,-0.6,0],[0.01,-0.95,0.02]],0.005,C.white,4,12));p.part('case1',q=>q.suitcase(C.dark,0.42,0.3,0.12),[2.4,1.2,0,-0.3]);p.part('broom',q=>{q.rod([0,0,0],[0,1.3,0],0.014,C.wood);q.box(0,1.34,0,0.3,0.12,0.07,C.straw,0,0,0,0.02);});},
tick(c){const b=c.bal,t=c.t;if(c.loose){}else{b.u=0.42+0.05*sin(t*1.1);b.v=1.62;b.h=4.35+0.03*sin(t*1.7);b.roll=0.12*sin(t*1.1);}const s=c.str;s.k=b.k;s.u=b.u;s.v=b.v;s.h=b.h-0.22;s.roll=0.15*sin(t*1.4);if(c.on3){const [u,v]=c.ray.uv();c.uma.slide(u+0.03*sin(t*3),v);c.uma.hv=null;c.uma.h=1.38+0.012*sin(t*5);}},
*act(c){const {ivy,ray,uma,walt,bal,broom}=c;bal.set(0.42,1.62,4.35);c.loose=0;c.on3=0;broom.hide();ivy.at(0.9,3.1,[0.4,1.6],'lookUp');ray.at(-0.6,2.7,[0.4,1.6],'hips');uma.at(-1.7,2.6,[0.4,1.6],'watch');walt.at(4.2,2.8,'l','idle');let k=0;
  while(!c.over){k++;ivy.act('up');yield 1.4;ray.act('scratch');yield 1.2;ray.to(0.45,2.15,'o','idle');yield ray;ray.act('hop');yield 1.6;ray.act('shrug');yield 1.2;uma.act('point');yield 1;
    /* right then: shoulders */ray.act('squat');uma.to(0.45,2.55,'i','idle');yield uma;yield 0.6;uma.act('up');ray.act('up');c.on3=1;uma.h=0.4;yield 0.2;uma.act('up');ivy.act('hop');yield 1.8;for(let i=0;i<6;i++){ray.slide(0.45+(i%2?0.12:-0.1),2.1);uma.turn(i%2?'l':'r');yield 0.45;}uma.turn('i');
    if(k%3){/* ten centimetres short. So they fetch a banker */ray.act('up');yield 0.8;walt.to(1.6,2.5,ray,'watch');yield walt;yield 0.8;walt.act('hair');yield 1;walt.act('nod');yield 0.7;broom.hold(walt,{f:0.2,y:0.5,k:1});walt.act('up');yield 0.8;broom.hold(uma,{f:0.18,r:0.1,y:1.2,pitch:0.1});walt.act('watch');yield 0.8;for(let i=0;i<4;i++){broom.ho.r=0.1+(i%2?0.16:-0.1);yield 0.4;}
      if(k%3===1){bal.set(bal.u,bal.v,bal.h);c.loose=1;c.snd('cheer',ivy,{vol:0.05});c.move(bal,{u:0.7,v:2.5,h:2.2},2.6);ivy.act('clap');yield 2;ivy.to(0.75,2.85,'i','up',1.6);yield ivy;yield c.move(bal,{u:0.75,v:2.75,h:1.75},0.9);broom.hide();c.on3=0;uma.h=0;uma.at(1.1,2.3,ivy,'clap');ray.act('laugh');walt.act('clap');ivy.act('dance2');yield 2.2;
        /* she loves it so much that she lets go to clap */ivy.act('clap');yield 0.7;c.move(bal,{u:0.42,v:1.62,h:4.35},2.4,{e:'in'});yield 0.6;ivy.act('hair');ray.act('lookUp');uma.act('hair');walt.act('laugh');yield 2.2;c.loose=0;}
      else{broom.hide();c.on3=0;uma.h=0;uma.at(1.1,2.4,ray,'laugh');ray.act('stretch');yield 1.8;}}
    else{ray.act('up');yield 1;c.on3=0;uma.h=0;uma.at(1.15,2.35,ray,'laugh');ray.act('bow');yield 1.8;ivy.act('hips');yield 1.2;}
    uma.to(-1.7,2.6,[0.4,1.6],'watch');ray.to(-0.6,2.7,[0.4,1.6],'hips');walt.to([[2.4,2.9],[4.2,2.8]],'l','idle');yield [uma,ray];yield 1;}},
last:['ivy','It can stay up there tonight. It wanted to see the boats.'],
say:`
ivy> It's called Kevin and it's stuck and I'm being brave.
ivy> I let go because I wanted to clap. That's the trouble with clapping.
ivy> We could get a bird. We could get a very kind bird.
ivy> You jump. I saw you jump for a leaf. This is just a leaf with a string.
ray> Her dad? No. I was going to the bank.
ray> I haven't picked anybody up on my shoulders since my own were small. My back's complaining and the rest of me's singing.
ray> I had one get away from me at the fair in 1974. Green. I still look up.
ray> We're ten centimetres short. We've been ten centimetres short for an hour and nobody's gone home.
uma> I met this man nine minutes ago, and I've stood on him.
uma> You see a lot from up there. There's a cat on that roof who's judging all of us.
uma> I was late for something. I can't for the life of me tell you what.
walt> They asked if I was tall. In twenty years on this street it's the first useful question that I've been asked.
walt> I had a meeting about risk. Then I held a broom over my head for a stranger's balloon. I know which one I'll tell my wife about.
walt> The nuns gave the city this street in 1871. I like to think that it was for this sort of thing.`,
two:[`ray> Have you got it?
uma> I've got a cobweb.
ray> Up a bit?
uma> There isn't any more of me.`,
`ivy> Are you a giant?
walt> I'm in accounts.
ivy> Can you do it standing on the accounts?
walt> We could certainly try.`,
`uma> We could just buy her another one.
ivy> I can hear you.
uma> Sorry.
ivy> Kevin can hear you.`]},

/* ---------------------------------------------------------------- Rue De Brésoles: teas for what ails you, none of it the body */
remedy:{cast:{agnes:['woman',0x4a8a5a,0x3a3a44,{n:3939}],theo2:['hoodie',0x3a3a44,0x2a2e3a],paula:['business',0xc8503a,0x2a2e3a],old:['man',0x6a5a4a,0x3a3a44,{n:8787}]},
set(p){p.at(-0.9,1.2);/* her cart */p.box(0,0.74,0,1.5,0.05,0.62,C.wood);p.box(0,0.52,0,1.42,0.38,0.54,C.green,0,0,0,0.015);for(let i=0;i<8;i++){const x=-0.54+(i%4)*0.36,y=0.62-((i/4)|0)*0.18;p.box(x,y,0.275,0.32,0.15,0.02,0x5a9a6a,0,0,0,0.006);p.sph(x,y,0.295,0.014,C.gold,6,5);}for(const s of [-1,1]){p.add(new p.T.CylinderGeometry(0.28,0.28,0.05,20).rotateZ(PI/2),C.dark,p.M(s*0.78,0.28,0.05));p.add(new p.T.CylinderGeometry(0.05,0.05,0.07,10).rotateZ(PI/2),C.gold,p.M(s*0.78,0.28,0.05));p.rod([s*0.7,0.76,-0.26],[s*0.7,1.95,-0.26],0.02,C.dark);}p.rod([-0.7,1.92,-0.26],[0.7,1.92,-0.26],0.02,C.dark);for(let i=0;i<7;i++){const x=-0.58+i*0.19;p.rod([x,1.92,-0.26],[x,1.8,-0.26],0.004,C.cream,3);for(let j=0;j<5;j++)p.sph(x+0.03*cos(j*2.4),1.72-0.035*j,-0.26+0.03*sin(j*2.4),0.035,[C.leaf,C.lilac,C.moss,C.straw][i%4],6,4,1.3);}p.solid(1.6,0.66,0.8);p.at(-0.9,1.2,0,0.77);const jc=[C.red,C.mus,C.lilac,C.sky,C.pink,C.leaf];for(let i=0;i<6;i++){p.lathe([[0.001,0],[0.045,0],[0.05,0.02],[0.05,0.1],[0.035,0.12],[0.035,0.13],[0.001,0.13]],jc[i],12,p.M(-0.6+i*0.12,0,-0.17));p.cyl(-0.6+i*0.12,0.13,-0.17,0.04,0.02,C.oak,12);}p.lathe([[0.001,0],[0.09,0],[0.12,0.06],[0.1,0.13],[0.05,0.15],[0.001,0.16]],C.blue,16,p.M(0.42,0,-0.05));p.tube([[0.52,0.06,-0.05],[0.6,0.1,-0.05],[0.63,0.15,-0.05]],0.014,C.blue,6);p.ring(0.31,0.09,-0.05,0.04,0.01,C.blue,0,0,12,5);p.sph(0.42,0.17,-0.05,0.018,C.gold,6,5);p.sign('REMEDIES\nfor hearts, Mondays\nand mothers',0.78,0.4,{x:0,y:1.02,z:-0.24,ink:'#2f5a34'});
  p.at(1.7,0.95,-0.2);p.bench(1.1,C.wood);p.at(0,0);p.part('cup',q=>{q.lathe([[0.001,0],[0.025,0],[0.045,0.055],[0.042,0.055],[0.001,0.01]],C.cream,14);q.flat(0,0,0.038,0xc98f4a,0.045,12);q.ring(0.055,0.03,0,0.017,0.005,C.cream,0,0,10,4);});p.parts('puff',3,q=>q.sph(0,0,0,0.035,0xffffff,7,5),i=>[-0.27,1.15,1.0]);p.part('jar',q=>{q.lathe([[0.001,0],[0.045,0],[0.05,0.02],[0.05,0.1],[0.035,0.12],[0.035,0.13],[0.001,0.13]],C.lilac,12);q.cyl(0,0.13,0,0.04,0.02,C.oak,12);});},
tick(c,dt){c.sm=(c.sm||0)+dt;c.puff.forEach((q,i)=>{const f=(c.sm*0.3+i/3)%1;q.u=-0.27+0.03*sin(f*8+i);q.v=1.15;q.h=0.95+f*0.45;q.k=sin(f*PI);});},
*act(c){const {agnes,theo2:th,paula,old,cup,jar}=c;const Q=[th,paula,old];agnes.at(-0.9,0.62,'o','idle');Q.forEach((q,i)=>q.at(1.6+i*0.8,2.7,'l','idle'));cup.hide();jar.hide();let k=0;
  while(!c.over){const a=Q[k%3];k++;const R=Q.filter(q=>q!==a);if(!R[0].seat)yield R[0].to(1.45,1.6,'o','idle',0.9);R[0].seatOn(1.45,0.98,0.46,'o','sit');R[1].seat&&R[1].stand();R[1].to(2.7,2.4,'l','idle',0.9);if(a.seat){a.stand();a.at(1.45,1.7,'o','stretch');yield 0.9;}yield a.to(-0.8,2.2,agnes,'idle',0.9);a.act(['hair','hips','shrug'][k%3]);yield 1.4;a.act('talk');agnes.act('nod');yield 2.4;agnes.act('scratch');yield 1;agnes.act('up');jar.hold(agnes,{f:0.24,r:0.1,y:1.2});yield 0.6;agnes.act('sketch');jar.hold(agnes,{f:0.3,y:0.98});yield 1.5;agnes.act('barista');jar.hold(agnes,{f:0.32,r:-0.15,y:1.05,roll:1.9});yield 1.4;jar.hide();cup.set(-0.7,1.32,0.78);yield 0.5;agnes.act('present');yield 0.8;cup.hold(a,{f:0.24,y:0.82});a.act('cartIdle');yield 1;cup.hold(a,{f:0.13,y:1.02});a.act('sip');yield 2.2;a.act('watch');yield 1.4;
    /* whatever it is, it works */const w=k%3;if(w===0){a.act('hair');yield 1;a.act('laugh');yield 1.8;}else if(w===1){a.act('stretch');yield 1.6;a.act('dance2');yield 1.6;}else{a.act('call');yield 2.6;a.act('nod');}cup.hide();agnes.act('thumb');yield 1.3;a.act('bow');yield 1.1;yield a.to([[0.3,2.9],[2.0,3.2]],'l','idle',0.9);agnes.act('wipeT');yield 1.2;}},
last:['agnes','The kettle is cold. Go home and be kind to somebody, it does the same thing.'],
say:`
agnes> Chamomile for the nerves, mint for the stomach. This one here's for when somebody hasn't called.
agnes> I don't cure anything. I ask what's wrong, and then I boil water slowly.
agnes> The street's named for a nurse who came in 1659 with her herbs. They say that people would walk for days to find her. I think about her hands.
agnes> A young man asked for something to forget a girl. I gave him nettle. You can't think of anything else for an hour.
agnes> What have you got? A sore paw or a sore heart? The paw's easier. Sit.
theo2> She gave me a tea for not knowing what to do with my life. It's mostly ginger.
theo2> I said I was fine. She put another spoon in.
theo2> I finished school in June and everyone asks, what now? She asked if I wanted honey.
paula> I shouted at someone today who didn't deserve it. She made me drink the whole cup, and then she handed me my own phone.
paula> It tastes like my grandmother's cupboard. I'm not ready to talk about it.
paula> I've got a doctor. I've got two. Neither of them has ever said, oh, you poor thing.
old> I come for my knees. There's nothing the matter with my knees.
old> I was married fifty one years, and nobody's told me to wrap up warm since. She does it for nothing.
old> She's got a jar up there with no name on it. I asked her. She said, that one's hers.`,
two:[`theo2> What did you put in there?
agnes> Do you want to know, or do you want it to work?
theo2> Can I have both?
agnes> Ginger. There. Now it's only ginger.`,
`paula> How long before it works?
agnes> How long's the queue?
paula> There's no queue.
agnes> Then we've got all day.`,
`old> Same as yesterday, please.
agnes> Did it help?
old> No.
agnes> And you came back.
old> Well, that part helped.`]},
};
