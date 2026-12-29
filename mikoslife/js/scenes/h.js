// js/scenes/h.js: twelve scenes of js/scenes.js (index.js says where)
import {C} from './kit.js'; import {CLK} from '../daytime.js';
const PI=Math.PI,TAU=PI*2,abs=Math.abs,sin=Math.sin,cos=Math.cos;
export default {

/* ---------------------------------------------------------------- Rue Gauvin: a telescope on the pavement, and a little ring of shoe polish */
telescope:{cast:{astra:['woman',0x2a3a6a,0x3a3a44,{n:9611}],pol:['casual',0xe07c34,0x3a4a6a,{s:0.62}],marc:['suit',0x5a5a66,0x2a2e3a],june:['casual',0x4a8a5a,0x3a3a44]},
set(p){p.at(0,1.6);for(let i=0;i<3;i++){const a=i*TAU/3+0.5;p.leg([cos(a)*0.06,1.08,sin(a)*0.06],[cos(a)*0.42,0,sin(a)*0.42],0.045,C.wood);}p.cyl(0,1.05,0,0.09,0.06,C.gold,14);p.ring(0,0.5,0,0.2,0.012,C.gold,PI/2,0,18,4);p.solid(0.5,0.5,1.2);p.at(0.62,2.05);p.box(0,0.13,0,0.46,0.26,0.36,C.wood);p.box(0,0.27,0,0.5,0.03,0.4,C.oak);p.solid(0.46,0.36,0.3);p.at(-1.9,0.95,0.3);p.sign('THE SKY\none look\nfree',0.6,0.46,{y:1.12,z:0.02,ink:'#2a3a6a'});p.pole(1.08,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(-1.1,0.9);p.stool(C.red,0.5);p.at(-1.1,0.9,0,0.5);p.cyl(0,0,0,0.05,0.035,C.black,14);p.cyl(0.0,0.035,0,0.05,0.012,C.gold,14);
  p.at(0,0);p.part('tube',q=>{const T=q.T,a=(r1,r2,l,z,col)=>q.add(new T.CylinderGeometry(r1,r2,l,18).rotateX(PI/2),col,q.M(0,0,z));a(0.1,0.1,0.75,0.18,C.navy);a(0.108,0.108,0.05,0.54,C.gold);a(0.07,0.07,0.32,-0.32,C.gold);a(0.075,0.075,0.04,-0.18,C.navy);a(0.035,0.035,0.12,-0.52,C.black);a(0.042,0.042,0.02,-0.58,C.gold);q.add(new T.CylinderGeometry(0.02,0.02,0.3,10).rotateX(PI/2),C.black,q.M(0.0,0.13,0.05));},[0,1.6,1.22,PI-0.35,-0.42]);p.part('card',q=>{q.box(0,0,0,0.42,0.42,0.012,C.white);q.cut(q.oval(0,0,0.13,0.13,24),0xffe08a,0.016);q.cut(q.oval(0.04,0.03,0.014,0.012,8),0x6a4a1a,0.02);q.cut(q.oval(0.015,0.045,0.008,0.008,8),0x6a4a1a,0.02);});p.parts('eye',3,q=>q.ring(0,0,0,0.052,0.014,C.black,0,0,18,5));},
*act(c){const {astra,pol,marc,june,tube,card,eye}=c;const day=()=>{const h=CLK.h%24;return h>7&&h<18.5;};astra.at(-0.85,1.75,[0.2,1.6],'idle');pol.at(1.5,2.5,'l','hop');marc.at(2.4,2.7,'l','idle');june.at(3.2,2.8,'l','idle');card.hide();eye.forEach(q=>q.hide());const Q=[pol,marc,june],U=[1.5,2.4,3.2];let k=0;
  while(!c.over){for(let i=0;i<3;i++){const a=Q[i];k++;astra.act('point');yield a.to([[0.75,2.75],[0.2,2.32]],[0.1,1.7],'idle',1.1);tube.set(0,1.6,1.22,PI-0.35+0.2*sin(k),-0.42-0.12*cos(k));astra.act('dj');yield 0.8;
      if(day()&&i===1){/* the sun: never with the eye. on a card */astra.to(-0.1,2.55,[0,1.6],'present');card.hold(astra,{f:0.3,y:1.02,pitch:-0.25});yield astra;yield 0.6;a.turn(astra);a.act('watch');yield 1.4;a.act('point');yield 1;a.act('look');yield 1.6;card.hide();astra.to(-0.85,1.75,[0.2,1.6],'idle');}
      a.turn([0.1,1.7]);if(a.kid){a.slide(0.45,2.05);a.h=0.29;}else a.slide(0.14,2.2);a.act('scoop');yield 0.8;a.act(a.kid?'watch':'binoc');for(let j=0;j<10;j++){tube.yaw+=0.012*(j%2?1:-1)*(j>6?3:1);yield 0.22;}a.act('look');yield 0.7;a.act(['up','hair','hang'][i]);yield 0.9;/* and there it is, round the eye */if(a.kid){a.h=0;a.slide(0.2,2.32);}eye[i].hold(a,{f:0.205,r:0.075,y:1.28});eye[i].k=a.kid?0.85:1;a.turn('o');yield 0.6;a.act('talk2');yield 1.5;astra.act('laugh');yield 0.5;const n=Q[(i+1)%3];n.turn(a);n.act('laugh');a.act('scratch');yield 1.4;a.to([[0.9,3.0],[U[i],2.5+0.15*i]],'l','idle',1);yield a;}
    /* they look at one another */pol.turn(marc);marc.turn(pol);june.turn(marc);pol.act('point');yield 0.8;marc.act('point');yield 0.8;june.act('laugh');marc.act('laugh');pol.act('laugh');yield 2.2;marc.act('wipe');june.act('wipe');pol.act('wipe');yield 0.8;eye.forEach(q=>q.hide());yield 0.8;yield astra.to([[-0.9,1.35]],[-1.1,0.9],'pat');yield 1;yield astra.to(-0.3,1.95,[0,1.6],'wipeT');yield 1.6;astra.act('thumb');yield 0.8;astra.to(-0.85,1.75,[0.2,1.6],'idle');Q.forEach((a,i)=>a.to(U[i],2.5+0.15*i,'l','idle'));yield 0.6;}},
last:['astra','That is it from me. The sky stays open. It is only the shoe polish that is going home.'],
say:`
astra> By day I show them the sun, on a piece of card. Never put your eye to it. I'm strict about two things and that's one.
astra> The other thing is the shoe polish. I've been doing it since 1996. Nobody's ever been cross for more than a minute.
astra> They come away from the moon all quiet, and then they see each other's faces. I want people to have both on the same day.
astra> The thing you're looking at is in no hurry. That's what I sell, really. Free.
astra> A lady told me she'd never looked through one. She was eighty four. She said, oh. Just that. Oh.
pol> There's spots on the sun! It's got chickenpox!
pol> I saw a hole on the moon and I think that somebody lives in it.
pol> She let me turn the knob, and the whole sky moved.
marc> Is there something on my face? People keep smiling at me. It's been a wonderful evening.
marc> I walk past here with my phone every single day. I looked up because she asked me to. That was all she did, she asked.
marc> I felt so small, and it was such a relief.
june> The light you see up there left before my mother was born. Some of it left before the street was.
june> My ex got the telescope. I've got this lady. I did better.
june> Do dogs look at the moon? I've always wondered. You're very good at looking at sausages.`,
two:[`pol> What's that one?
astra> That's a lamp post.
pol> It's very bright.
astra> It's very close.`,
`marc> How far is it?
astra> Three hundred and eighty four thousand kilometres.
marc> And from here?
astra> That was from here.`,
`june> Why's everyone laughing?
marc> No idea.
june> You've got something round your eye.
marc> So have you.`]},

/* ---------------------------------------------------------------- Rue Saint-Sulpice: the great snail race */
snails:{cast:{jock:['man',0xc8503a,0x3a3a44,{hat:'cap',n:4545}],bet:['woman',0xa893c8,0x3a3a44,{n:9611}],vic2:['casual',0x3a66a4,0x3a4a6a,{s:0.64}],ola2:['casual',0xe2a63c,0x3a3a44]},
set(p){p.at(0,1.5);/* the track is a long low table */p.box(0,0.47,0,3.2,0.05,0.86,C.green,0,0,0,0.01);for(const x of [-1.4,0,1.4])for(const z of [-1,1])p.leg([x,0.45,z*0.34],[x,0,z*0.36],0.05,C.dark);for(const z of [-1,1])p.box(0,0.51,z*0.42,3.2,0.05,0.03,C.white);for(const z of [-0.14,0.14])p.slab(0,z,3.0,0.02,C.white,0.498);for(let i=0;i<8;i++)for(let j=0;j<2;j++)p.slab(1.32+j*0.06,-0.36+i*0.1+(j?0.05:0)*0,0.06,0.1,(i+j)%2?C.black:C.white,0.499);p.slab(-1.32,0,0.03,0.8,C.white,0.499);p.solid(3.2,0.86,0.52);for(let i=0;i<4;i++){p.at(1.55,1.2+i*0.2,i,0.49);p.add(new p.T.SphereGeometry(0.09,7,5),i%2?0x8fc070:C.leaf,p.M(0,0.04,0,0.3,i,0.2).multiply(new p.T.Matrix4().makeScale(1.1,0.3,0.8)));}p.at(1.85,0.95);for(const s of [-1,1]){p.rod([0,0,s*0.0],[0,1.5,0],0.018,C.wood);}p.base(0.14);p.sign('ARRIVAL\nat some point',0.62,0.32,{y:1.5,z:0.02,ink:'#2a5a2a'});p.at(-2.6,1.0,0.3);p.stool(C.mus,0.5);p.at(-2.6,1.0,0.3,0.5);p.lathe([[0.001,0],[0.07,0],[0.09,0.14],[0.08,0.14],[0.001,0.02]],C.sky,14);for(let i=0;i<4;i++)p.sph(0.03*cos(i*1.6),0.13,0.03*sin(i*1.6),0.04,C.leaf,6,5);
  p.at(0,0);p.parts('snl',3,(q,i)=>{const col=[C.red,C.blue,C.mus][i];q.box(0,0.02,0.02,0.07,0.035,0.26,0xc8a878,0,0,0,0.016);q.rod([0,0.03,0.11],[0,0.09,0.17],0.028,0xc8a878,8);q.sph(0,0.1,0.175,0.034,0xc8a878,8,6);for(const s of [-1,1]){q.rod([s*0.012,0.12,0.18],[s*0.028,0.18,0.2],0.006,0xc8a878,5);q.sph(s*0.028,0.185,0.2,0.011,C.black,6,5);}q.add(new q.T.CylinderGeometry(0.085,0.085,0.07,18).rotateZ(PI/2),col,q.M(0,0.105,-0.02));for(const s of [-1,1]){q.ring(s*0.038,0.105,-0.02,0.055,0.009,C.cream,0,PI/2,16,5);q.ring(s*0.039,0.105,-0.02,0.028,0.008,C.cream,0,PI/2,12,5);}},i=>[-1.45,1.22+i*0.28,0.5,PI/2]);p.part('mic',q=>{q.rod([0,-0.12,0],[0,0.03,0],0.014,C.black);q.sph(0,0.06,0,0.034,C.steel,8,6);});p.part('leaf',q=>{q.add(new q.T.SphereGeometry(0.1,7,5),C.leaf,q.M(0,0,0,0.2,0,0).multiply(new q.T.Matrix4().makeScale(0.7,0.2,1.2)));});},
*act(c){const {jock,bet,vic2,ola2,snl,mic,leaf}=c;const Q=[bet,ola2,vic2];jock.at(-0.4,0.72,'o','idle');mic.hold(jock,{f:0.2,y:1.16});bet.at(-1.3,2.45,'i','watch');ola2.at(0.2,2.5,'i','idle');vic2.at(1.2,2.5,'i','watch');leaf.hide();let k=0;
  while(!c.over){k++;snl.forEach((q,i)=>q.set(-1.45,1.22+i*0.28,0.5,PI/2));jock.act('talk');yield 1.6;jock.act('callOut');Q.forEach(a=>a.act('up'));yield 1;const win=k%3,odd=(k+1)%3;const sp=[0,1,2].map(i=>i===win?0.055:i===odd?0.045:0.04);let gone=false,flip=0;let t=0,shout=0;
    while(true){t+=0.1;for(let i=0;i<3;i++){const q=snl[i];let v=sp[i]*(0.5+0.8*abs(sin(t*1.1+i*2)));if(i===odd&&t>9&&t<19)v*=-0.8;if(i===(win+2)%3&&t>14)v*=0.12;q.u=Math.min(1.42,Math.max(-1.45,q.u+v*0.1*1.6));q.yaw=PI/2+(i===odd&&t>9&&t<19?PI*Math.min(1,(t-9)*1.5):0);q.k=1+0.05*sin(t*4+i);}yield 0.1;const L=(t*10|0);
      if(L===30){bet.act('clap');jock.act('talk2');}if(L===60){vic2.act('hop');ola2.act('point');}if(L===92){ola2.act('hang');bet.act('hair');Q.forEach(a=>a!==ola2&&a.act('laugh'));jock.act('point');}if(L===130){vic2.to(snl[win].u+0.1,2.45,'i','present',0.8);leaf.hold(vic2,{f:0.42,y:0.95});}if(L===165){vic2.act('up');leaf.hide();}if(L===190){ola2.act('up');jock.act('callOut');bet.act('watch');}
      if(snl[win].u>1.3)break;if(L>420)break;}
    jock.act('up');Q[win].act('up');c.snd('cheer',Q[win],{vol:0.06});Q.forEach((a,i)=>i!==win&&a.act('clap'));yield 1.8;Q[win].act('dance2');yield 2;/* and the lap of honour takes a while */jock.act('bow');yield 1.4;Q.forEach((a,i)=>a.to([-1.35,-0.4,1.2][i],2.45,'i','watch'));yield 1;for(let i=0;i<3;i++){const a=Q[i],q=snl[i];yield a.to(Math.max(-1.3,Math.min(1.35,q.u)),2.35,'i','pat',1.4);yield 0.35;q.hold(a,{f:0.3,y:a.kid?1.1:0.85});a.act('cartIdle');}Q.forEach((a,i)=>a.to(-1.35+0.5*i,2.4,'i','cartIdle',1));yield Q;for(let i=0;i<3;i++){snl[i].a=null;snl[i].set(-1.45,1.22+i*0.28,0.5,PI/2);Q[i].act('talk');yield 0.4;}Q.forEach((a,i)=>a.to([-1.3,0.2,1.2][i],2.48,'i','watch'));yield 1.4;}},
last:['jock','Ladies and gentlemen, the third one has not arrived yet. We will telephone you.'],
say:`
jock> And it's Lightning in the lead! No. It's a leaf. It's a leaf in the lead!
jock> I used to do the horses, on the radio. It's the same job, only you can have lunch during it.
jock> Second race today. The first one started on Saturday.
jock> They say this street was laid out beside the seminary's garden, centuries back. I'd bet that these three have family in that wall.
jock> The favourite's asleep, folks. The favourite is asleep.
bet> Mine's Marguerite. She's got a look in her eye. She's got two, on sticks.
bet> I've been told to slow down by three doctors. I never knew how. Then somebody sold me a snail.
bet> She carries her whole house, and she still turns up. I think of that on moving day.
vic2> Come ON, Turbo! You can do it! You've got a foot, use it!
vic2> You're not allowed to blow on them. Olaf did it last time and he had to say sorry to the snail.
vic2> I gave him a bit of lettuce in the middle and he had a rest. I don't mind. I like a rest.
ola2> Mine turned round. He does it every time, just there. I think he's seen something nice.
ola2> I came to Montréal to have a career. I'm on my knees on Saint-Sulpice screaming at a mollusc. I've never been so happy.
ola2> No licking, please, madam. That one's Olympic.`,
two:[`bet> Is he moving?
vic2> He's thinking about moving.
bet> Mine's the same.
vic2> Then it's a draw.`,
`jock> How do you feel at the halfway point?
ola2> Old.
jock> And the snail?
ola2> He hasn't said.`,
`vic2> What does the winner get?
jock> The lettuce.
vic2> And the loser?
jock> The lettuce, but later.`]},

/* ---------------------------------------------------------------- Rue Sainte-Hélène: the glove puppets */
puppets:{cast:{lena:['woman',0x74385a,0x3a3a44,{n:6161}],k1:['casual',0xe2a63c,0x3a4a6a,{s:0.6}],k2:['casual',0x3a66a4,0x3a4a6a,{s:0.56}],k3:['casual',0xe59aa8,0x3a4a6a,{s:0.66}],papy:['man',0x4a8a5a,0x3a3a44,{n:8118}]},
set(p){p.at(0,1.0);/* the booth */const W=1.5,cs=[C.red,C.cream];for(let i=0;i<10;i++)p.box(-W/2+0.075+i*0.15,0.85,0.42,0.15,1.7,0.02,cs[i%2],0,0,0,0.003);for(const s of [-1,1])for(let i=0;i<5;i++)p.box(s*W/2,1.2,-0.32+i*0.16,0.02,2.4,0.16,cs[i%2],0,0,0,0.003);for(const s of [-1,1])p.box(s*(W/2-0.09),2.08,0.42,0.18,0.8,0.02,C.red);p.box(0,1.72,0.45,W+0.1,0.05,0.2,C.wood,0,0,0,0.008);p.box(0,2.58,0.42,W+0.06,0.3,0.03,C.red);for(let i=0;i<8;i++)p.cut([[-0.1,0],[0.1,0],[0.0,-0.17]],i%2?C.gold:C.cream,0.02,p.M(-0.66+i*0.19,2.45,0.45));p.box(0,2.08,-0.36,W,0.86,0.02,0x2f4a6a);for(let i=0;i<7;i++)p.cut([[0,0.04],[0.012,0.012],[0.04,0.012],[0.018,-0.006],[0.025,-0.035],[0,-0.016],[-0.025,-0.035],[-0.018,-0.006],[-0.04,0.012],[-0.012,0.012]],C.gold,0.006,p.M(-0.55+i*0.18,2.2+0.12*sin(i*2.3),-0.34));p.sign('GRAND THEATRE',1.3,0.26,{y:2.7,z:0.445,ink:'#fff7e8',bg:'#b0362a'});p.solid(W+0.05,0.9,2.2);p.at(-1.5,2.6);p.box(0,0.13,0,1.0,0.26,0.26,C.wood);p.solid(1,0.26,0.27);p.at(0.2,2.75);p.box(0,0.13,0,1.2,0.26,0.26,C.oak);p.solid(1.2,0.26,0.27);p.at(1.9,2.4,-0.2);p.chair(C.teal);p.at(1.9,2.4,PI-0.6);
  p.at(0,0);const glove=(q,skin,col)=>{q.lathe([[0.1,-0.3],[0.09,-0.1],[0.045,0.02],[0.001,0.03]],col,12);q.sph(0,0.1,0,0.085,skin,12,9);for(const s of [-1,1]){q.rod([s*0.05,-0.04,0.02],[s*0.13,0.02,0.07],0.03,col,7);q.sph(s*0.14,0.03,0.08,0.026,skin,7,5);q.sph(s*0.03,0.115,0.076,0.011,C.black,6,5);}};p.part('king',q=>{glove(q,0xe8b890,C.plum);q.sph(0,0.095,0.09,0.022,C.red,7,5);for(let i=0;i<7;i++){const a=i*TAU/7;q.cut([[-0.03,0],[0.03,0],[0,0.06]],C.gold,0.01,q.M(cos(a)*0.06,0.165,sin(a)*0.06,0,-a+PI/2,0));}q.sph(0,0.045,0.07,0.035,C.white,7,5);});p.part('croc',q=>{const g=0x4a8a4a;q.lathe([[0.1,-0.3],[0.085,-0.05],[0.06,0.06],[0.001,0.08]],g,12);q.sph(0,0.1,0,0.075,g,10,8);q.box(0,0.12,0.15,0.1,0.045,0.24,g,-0.18,0,0,0.018);q.box(0,0.055,0.14,0.09,0.035,0.22,0x6aa05a,0.12,0,0,0.014);for(const s of [-1,1]){q.sph(s*0.035,0.175,0.03,0.026,C.white,7,5);q.sph(s*0.035,0.18,0.052,0.012,C.black,6,5);for(let i=0;i<4;i++)q.add(new q.T.ConeGeometry(0.01,0.025,4).rotateX(PI),C.white,q.M(s*0.036,0.09,0.09+i*0.045));}});p.part('saus',q=>{for(let i=0;i<4;i++){q.add(new q.T.SphereGeometry(0.045,8,6),0xb85a3a,q.M(-0.15+i*0.1,-0.02*abs(i-1.5),0,0,0,0.2*(i-1.5)).multiply(new q.T.Matrix4().makeScale(1.15,0.7,0.7)));}});p.part('stick',q=>{q.rod([0,0,-0.02],[0,0.34,0.0],0.018,C.wood);q.sph(0,0.35,0,0.03,C.red,7,5);});},
*act(c){const {lena,k1,k2,k3,papy,king,croc,saus,stick}=c;const Y=2.02,V=1.3;lena.at(0,1.0,'o','hang');k1.seatOn(-1.5,2.6,0.27,'i','sit');k2.seatOn(-0.05,2.75,0.27,'i','sit');k3.seatOn(0.45,2.75,0.27,'i','sit');papy.seatOn(1.9,2.4,0.46,[0,1.2],'sitLook');stick.hide();const S=(q,u,h=Y,y=0)=>{q.set(u,V,h,y);};S(king,-0.4,1.4);S(croc,0.4,1.4);S(saus,0.05,1.7);let k=0;const bob=function*(q,n,a=0.05){const h=q.h;for(let i=0;i<n;i++){q.h=h+a*abs(sin(i*0.9));q.roll=0.14*sin(i*0.9);yield 0.07;}q.h=h;q.roll=0;};const all=(cl)=>[k1,k2,k3].forEach(a=>a.act(cl));
  while(!c.over){k++;S(king,-0.4,1.4);yield c.move(king,{h:Y},0.5);yield* bob(king,20);king.yaw=0.8;yield 0.5;/* his sausages. he counts them, he sleeps */yield c.move(king,{u:-0.15},0.5);saus.set(0.12,1.42,1.8);yield* bob(king,12);yield 0.4;king.yaw=-0.4;king.roll=0.5;king.h=Y-0.08;yield 1.2;
    /* behind him */S(croc,0.55,1.4,-0.9);yield c.move(croc,{h:Y},0.7);all('sitPoint');k2.act('sitWave');c.snd('chatter',k1,{vol:0.05});yield 1.2;king.roll=0;king.h=Y;king.yaw=-0.5;yield c.move(croc,{h:1.4},0.25);yield 0.7;king.yaw=0.9;yield 0.6;all('sitLaugh');yield 1;king.yaw=-0.4;king.roll=0.5;yield 0.9;yield c.move(croc,{h:Y},0.4);all('sitPoint');papy.act('sitPoint');yield 0.8;/* he takes them */yield c.move(croc,{u:0.3,yaw:-1.2},0.3);c.par(function*(){for(let i=0;i<40&&!c.dn;i++){saus.set(croc.u-0.14,V+0.05,croc.h+0.06,0,0,0.3*sin(i*0.7));yield 0.05;}});c.dn=0;yield 0.6;yield c.move(croc,{u:0.55,h:2.02},0.4);yield 0.5;c.dn=1;king.roll=0;king.yaw=1.2;yield* bob(king,8,0.09);
    if(k%2){/* the chase with the stick */saus.hide();stick.show(1);c.par(function*(){for(let i=0;i<200&&c.ch;i++){stick.set(king.u+0.15,V+0.08,king.h,0,0.5*sin(i*1.1)+0.3);yield 0.04;}stick.hide();});c.ch=1;for(let r=0;r<3;r++){c.move(croc,{u:-0.5,yaw:-1.4},0.55);yield c.move(king,{u:-0.1,yaw:1.4+PI},0.6);c.snd('clack',king,{vol:0.05,rate:1.2});c.move(croc,{u:0.5,yaw:1.4},0.55);yield c.move(king,{u:0.1,yaw:1.4},0.6);all(r%2?'sitLaugh':'sitWave');}c.ch=0;yield c.move(croc,{h:1.4},0.3);yield* bob(king,16,0.08);all('sitWave');yield 1;}
    else{/* they share */yield c.move(king,{u:0.0,yaw:1.2},0.6);yield 0.8;croc.yaw=-1.2;yield* bob(croc,10);yield 0.4;saus.set(0.27,V+0.1,1.92);yield 0.9;yield* bob(king,8);croc.roll=0.25;yield* bob(croc,8);all('sitNod');papy.act('sitLaugh');yield 1.6;/* and up comes the lady, to see who is laughing */lena.act('look');yield 0.8;lena.act('hang');yield 0.6;c.move(croc,{h:1.4},0.5);saus.hide();}
    king.yaw=0;for(let i=0;i<=10;i++){king.pitch=0.9*sin(i/10*PI);yield 0.07;}king.pitch=0;c.snd('cheer',k2,{vol:0.05});all('sitWave');papy.act('sitNod');yield 1.6;yield c.move(king,{h:1.4},0.4);saus.hide();[k1,k2,k3].forEach((a,i)=>a.act(['sitTalk','sitLook','sitPoint'][i]));yield 3;all('sit');}},
last:['lena','And they lived happily, and they went to bed in a shoe box. Good night, everybody.'],
say:`
lena> The left hand's the king and the right hand's the crocodile. The crocodile's got better manners.
lena> I keep my arms up for forty minutes. I could hold up a bridge.
lena> The children always warn the king. Every time! Not one of them's ever kept quiet and seen what happens. I find that very hopeful.
lena> I was too shy for the stage. Then I found out that nobody looks at you if you've got a crocodile.
lena> They used to light this street with gas, and we've got the lamps to show for it. Puppets love that kind of light. It hides my elbows.
k1> He's BEHIND him! Why doesn't he ever LOOK?
k1> I know that it's a hand. It's a crocodile as well.
k2> I'm on the crocodile's side. He's just hungry.
k2> I shouted so loud that my tooth moved.
k3> She does the voices. I worked it out. I'm not telling these two.
k3> The first time I cried, and the king stopped the show to ask if I was all right. The KING.
papy> I brought my son here, and now he's sent me with his. The king's had a new nose since.
papy> At my age you know exactly what's coming up behind you. It's nice when somebody shouts.
k2> Can your dog say something? Oh. Can she say it in crocodile?`,
two:[`k1> Is he going to eat him?
k3> He never does.
k1> But today he might.
k3> That's why we come.`,
`lena> Who's been stealing my sausages?
k2> HIM!
lena> Who?
k1> Turn ROUND!`,
`papy> Which one do you like best?
k2> The sausages.
papy> They don't say much.
k2> They've been through a lot.`]},

/* ---------------------------------------------------------------- Rue des Récollets: musical chairs */
chairs:{cast:{fid:['man',0x74385a,0x3a3a44,{n:3003}],pa:['suit',0x3a4a6a,0x2a2e3a],pb:['woman',0xe07c34,0x3a3a44,{n:9611}],pc2:['casual',0x4a8a5a,0x3a3a44],pd:['casual',0xe59aa8,0x3a4a6a,{s:0.64}]},
set(p){p.at(-3.1,0.95,0.3);p.stool(C.dark,0.5);p.at(3.2,0.95,-0.2);p.bench(1.2,C.green);p.at(3.2,0.95,-0.2,0.47);p.lathe([[0.001,0],[0.09,0],[0.1,0.05],[0.02,0.08],[0.02,0.12],[0.09,0.2],[0.08,0.2],[0.001,0.13]],C.gold,14,p.M(-0.35,0,0));p.at(0,0);p.parts('ch',3,(q,i)=>{const col=[C.red,C.teal,C.mus][i];q.box(0,0.45,0,0.42,0.045,0.42,col,0,0,0,0.018);for(const x of [-1,1]){q.leg([x*0.17,0.45,0.17],[x*0.19,0,0.2],0.036,C.dark);q.leg([x*0.17,0.45,-0.18],[x*0.18,0,-0.22],0.036,C.dark);q.leg([x*0.18,0.45,-0.19],[x*0.18,0.88,-0.25],0.036,C.dark);}q.box(0,0.78,-0.235,0.38,0.15,0.03,col,-0.12,0,0,0.012);q.box(0,0.6,-0.215,0.36,0.06,0.024,col,-0.12,0,0,0.01);});},
*act(c){const {fid,pa,pb,pc2,pd,ch}=c;const P=[pa,pb,pc2,pd],O=[0,2.35];fid.seatOn(-3.1,1.0,0.5,0.7,'accordion');const place=(n)=>n===3?[[-0.62,2.15,0.5],[0.62,2.15,-0.5],[0,2.75,PI]]:n===2?[[-0.45,2.35,-PI/2+0.4],[0.45,2.35,PI/2-0.4]]:[[0,2.3,0]];let k=0;
  const ring=(L,g)=>L.forEach((a,i)=>{const t=g+i*TAU/L.length;a.slide(O[0]+cos(t)*1.55,O[1]+sin(t)*1.0);a.yaw=c.yaw+Math.atan2(-sin(t)*1.55,cos(t)*1.0);});let g=0;P.forEach((a,i)=>a.at(1.7*cos(i*1.57),2.35+1.05*sin(i*1.57),'o','clap'));
  while(!c.over){k++;let L=[...P];const out=[];place(3).forEach(([u,v,y],i)=>ch[i].set(u,v,0,y));fid.act('sitWave');yield 1.2;for(let n=3;n>=1;n--){const T=place(n);for(let i=0;i<3;i++)if(i<n)c.move(ch[i],{u:T[i][0],v:T[i][1],yaw:T[i][2]},0.5);yield 0.6;/* music */fid.act('accordion');c.snd('accordion',fid,{vol:0.09,range:26});const dur=c.r(4,7.5);L.forEach(a=>{a.face=null;a.act('dance2');});for(let t=0;t<dur;t+=0.05){g+=0.05*0.95;ring(L,g);if((t*20|0)%36===0)L.forEach((a,i)=>a.act(['dance2','hop','clap','dance'][(i+(t|0))%4]));yield 0.05;}
      /* and stop */fid.act('sitTilt');c.snd('thump',ch[0],{made:1,vol:0.06});const lose=L[(k*2+n+1)%L.length],S=L.filter(a=>a!==lose);S.forEach((a,i)=>{const [u,v,y]=T[i];a.seatOn(u,v,0.47,y,'sitLaugh');});const [lu,lv]=lose.uv();lose.to([[lu*0.6,2.35+(lv-2.35)*0.75]],[T[0][0],T[0][1]],'hang',2.2);yield 1;lose.act('look');yield 0.9;lose.act('shrug');fid.act('sitLaugh');yield 1.2;S[0].act('sitWave');lose.act('laugh');out.push(lose);const W=[[2.9,3.3],[2.2,3.7],[-2.2,3.6]][out.length-1];lose.to([[W[0]>0?1.9:-1.9,3.5],W],[0,2.3],'clap',1.3);yield 1.4;L=S;if(n===1){const w=S[0];w.act('sitWave');yield 0.8;w.stand();w.at(0,3.0,'o','up');c.snd('cheer',w,{vol:0.05});out.forEach(a=>a.act('clap'));yield 1.6;w.act('bow');yield 1.4;w.act('dance');yield 2.2;}
      else{S.forEach(a=>{a.stand();});ring(L,g);/* one chair less */const gone=ch[n-1];yield 0.3;c.move(gone,{u:2.6-0.5*(3-n),v:1.35,yaw:-0.3},0.7,{arc:0.25});yield 0.8;}}
    P.forEach((a,i)=>a.to(1.6*cos(g+i*1.57),2.35+1.0*sin(g+i*1.57),O,'idle',1.2));yield P;yield 1;}},
last:['fid','Last tune. No winners this time, you can all sit down. There are chairs for everyone.'],
say:`
fid> I stop when they've forgotten that I'm going to.
fid> I shut my eyes so that it's fair. I open one of them for the little girl.
fid> I've played weddings and I've played wakes. It's the same tunes, only you lean on a different end.
fid> You could play. You'd have to sit, mind. Ah, look, she's a natural.
pa> I'm a mediator. Two countries once. I've just pushed a pensioner off a chair.
pa> When it stops there's half a second when you're nobody at all. Then you're a man who needs a chair.
pa> I lost, and they clapped. They clapped more than for the winner. I'd like that in writing.
pb> I'm eighty and I've got hips from Germany. Nobody sees me coming.
pb> You learn as you go that there's always one chair less. So you may as well dance on the way round.
pb> The friars who had this land, the Récollets, went about with nothing at all. They'd have been hopeless at this. They'd have said, after you.
pc2> I got the red one! I'm never getting up! What do you mean, I've got to get up?
pc2> We're all from the same stairwell. We used to nod. Now I've sat on most of them.
pd> Go round close, but don't look at it. If you look at it they know.
pd> When I'm out I get to help with the chairs, so it's not even sad.`,
two:[`pb> That's my seat, young man.
pa> I was here first.
pb> I was here in 1951.
pa> Please, sit down.`,
`pd> He stopped too early!
fid> I had an itch.
pd> Is that in the rules?
fid> It's the main one.`,
`pc2> Are you going to let her win?
pa> I've got my pride.
pc2> She's six.
pa> I've got a bit of pride.`]},

/* ---------------------------------------------------------------- Rue Saint-Henri: round and round goes the hoop */
hoops:{cast:{mimi2:['casual',0xe59aa8,0x3a4a6a,{s:0.64}],boris:['man',0x3a66a4,0x3a3a44],nana:['woman',0x4a8a5a,0x3a3a44,{n:9611}],lulu:['casual',0xe2a63c,0x3a3a44]},
set(p){p.at(-3.2,0.95,0.2);for(const s of [-1,1])p.rod([s*0.4,0,0],[s*0.4,1.1,0],0.025,C.wood);p.rod([-0.45,1.08,0],[0.45,1.08,0],0.022,C.wood);for(const s of [-1,1])p.box(s*0.4,0.03,0,0.07,0.06,0.4,C.oak);for(let i=0;i<4;i++)p.ring(-0.2+i*0.12,0.66,0.02+0.04*i,0.4,0.014,[C.red,C.teal,C.mus,C.lilac][i],0,0.12*(i-1.5),30,6);p.solid(1.0,0.4,1.1);p.at(-4.0,1.1,0.3);p.sign('HOOPS\ntake one\nbring it back dizzy',0.62,0.44,{y:1.1,z:0.02,ink:'#8a2a5a'});p.pole(1.06,0.02);p.base(0.15);p.at(3.3,0.95,-0.2);p.bench(1.2,C.wood);p.at(0,0);p.parts('hp_',7,(q,i)=>{q.ring(0,0,0,0.4,0.016,[C.red,C.teal,C.mus,C.sky,C.pink,C.green,C.orange][i],PI/2,0,32,6);for(let k=0;k<6;k++){const a=k*TAU/6;q.box(cos(a)*0.4,0,sin(a)*0.4,0.035,0.036,0.09,C.white,0,-a,0,0.004);}});},
tick(c){const t=c.t;for(const q of c.hp_){const h=q.on;if(!h)continue;const w=t*(h.w||6)+h.p;const s=h.a.o.s||1;q.hold(h.a,{f:0.13*cos(w),r:0.13*sin(w),y:h.y,pitch:0.16*sin(w),roll:0.16*cos(w),yaw:-w});q.k=Math.max(0.72,s)*(h.k||1);}},
*act(c){const {mimi2,boris,nana,lulu,hp_}=c;const put=(i,a,y,o={})=>{hp_[i].on=a?Object.assign({a,y,p:i*1.3,w:6.5},o):null;};mimi2.at(-1.4,2.3,'o','hips');lulu.at(1.5,2.4,'o','hips');nana.at(2.9,1.9,'l','watch');boris.at(0.1,2.9,'o','idle');hp_.forEach(q=>q.hide());put(0,mimi2,0.95);put(1,lulu,0.82);let k=0;const loop=['dance2','hips','dance'];
  const fall=function*(i,a){put(i,null);const q=hp_[i],[u,v]=a.uv();q.a=null;q.set(u,v,0.8*(a.o.s||1),0);for(let j=0;j<16;j++){q.h=Math.max(0.03,0.8*(1-(j/11)**2));q.pitch=0.25*sin(j*1.6)*(1-j/16);q.roll=0.25*cos(j*1.6)*(1-j/16);yield 0.04;}q.h=0.02;q.pitch=q.roll=0;c.snd('clack',q,{vol:0.05,rate:1.4});};
  while(!c.over){k++;mimi2.act('dance2');lulu.act('dance2');/* the big man has a go */boris.turn('o');hp_[2].hold(boris,{f:0,y:0.8});put(2,boris,0.8,{w:0});boris.act('cartIdle');yield 1.2;mimi2.turn(boris);yield 0.6;put(2,boris,0.82,{w:7});boris.act('dance2');yield k%3===0?4.5:1.3;yield* fall(2,boris);boris.act(k%3===0?'up':'look');yield 1;mimi2.act('laugh');lulu.act('laugh');yield 1.1;
    /* two, three, four at a time */mimi2.turn('o');mimi2.act('dance');put(3,mimi2,1.18,{w:7.5,k:0.9});yield 1.4;put(4,mimi2,0.62,{w:6});yield 2.6;boris.act('clap');
    /* now the lady with the handbag */if(k%2){yield nana.to([[2.4,3.1],[0.4,3.4]],'o','idle',1);boris.to(-0.4,3.0,nana,'present',1.2);yield 0.9;nana.act('shrug');yield 0.8;hp_[2].hold(nana,{f:0,y:0.8});boris.to([[-0.9,3.4]],nana,'watch');yield 0.7;put(2,nana,0.82,{w:8});nana.act('hips');yield 1.6;[mimi2,lulu,boris].forEach(a=>{a.turn(nana);a.act('watch');});nana.act('dance2');put(5,nana,1.15,{w:9});yield 1.6;put(6,nana,1.75,{w:10,k:0.55});nana.act('hang');yield 1.4;[mimi2,lulu,boris].forEach(a=>a.act('hang'));c.snd('cheer',boris,{vol:0.05});yield 2.6;put(6,null);hp_[6].hide();put(5,null);hp_[5].hide();nana.act('hips');yield 0.8;yield* fall(2,nana);nana.act('bow');[mimi2,lulu,boris].forEach(a=>a.act('clap'));yield 2;nana.to([[1.4,3.3],[2.9,1.9]],'l','hair');}
    else{/* one gets away and rolls */put(1,null);const q=hp_[1],[u,v]=lulu.uv();q.a=null;q.k=1;c.snd('roll',q,{made:1,vol:0.05});lulu.act('hang');for(let j=0;j<=40;j++){q.set(u+2.2*sin(j/40*PI/2),v+0.8,0.4,0,PI/2,0);q.pitch=PI/2;q.yaw=PI/2*0;q.roll=0;yield 0.035;}lulu.to(u+1.7,v+1.0,q,'dj',2.4);yield lulu;q.hold(lulu,{f:0.35,y:0.7});lulu.act('laugh');yield 1.2;yield lulu.to(1.5,2.4,'o','cartIdle',1.3);put(1,lulu,0.82);lulu.act('dance2');}
    yield 0.8;for(const i of [4,3]){put(i,null);hp_[i].hide();}yield* fall(0,mimi2);mimi2.act('yogaW');yield 0.6;mimi2.act('grassLie');yield 1.8;mimi2.act('grassWave');yield 1.2;mimi2.act('hop');put(0,mimi2,0.95);mimi2.act('dance2');hp_[2].hide();boris.to(0.1,2.9,'o','idle');yield 1.6;}},
last:['nana','Hoops on the rack. I am going home to lie on the floor for a minute, and I am very pleased.'],
say:`
mimi2> Don't stop and don't think. Thinking makes it fall down.
mimi2> I can do three. I can do three and eat a plum.
mimi2> After, the street keeps going round without you. You lie down and let it.
mimi2> You haven't got any hips! How do you hold your coat up?
boris> I move furniture. I've carried pianos up five floors. This piece of plastic weighs two hundred grams and I can't keep it off the ground.
boris> Eleven seconds yesterday. I told my wife at dinner and she stood up.
boris> She says it's in the belly. I said, then I should be world champion.
nana> 1958. I kept it up through a whole hockey game. Both periods and the break.
nana> The hip never forgets, love. The knees forget, and names go. Not the hip.
nana> When I do it I'm eleven, with a plaster on my chin, and my sister's counting out loud. She got to six hundred.
lulu> I do it on my break. I'm a nurse. I've been leaning over other people since six o'clock, so now it goes round me.
lulu> It works if you go a bit against it. If you go with it, it drops. I'm sure that there's a lesson in there, and I'm too tired to look.
lulu> The old name for this end of town was the Récollets suburb. I like a suburb with dancing in it.
boris> She lets me have the yellow one. It's the lucky one, and it's bigger.`,
two:[`boris> What am I doing wrong?
mimi2> Everything.
boris> Where should I start?
mimi2> Smile.`,
`lulu> How do you do the arm one?
nana> You're born, and then you wait.
lulu> And then?
nana> You wave at a bus.`,
`mimi2> Six hundred!
nana> You skipped the four hundreds.
mimi2> They were boring.
nana> They were, weren't they?`]},

/* ---------------------------------------------------------------- Rue Dollard: the banknote that runs away */
prank:{cast:{tic:['casual',0xe2a63c,0x3a4a6a,{s:0.62}],tac:['casual',0x4a8a5a,0x3a4a6a,{s:0.58}],man:['suit',0x5a5a66,0x2a2e3a,{n:4545}],dame:['woman',0x74385a,0x3a3a44,{n:9611}]},
set(p){p.at(-1.5,1.0,0.1);p.crate(0.8,0.5,0.4,C.wood);p.solid(0.8,0.4,0.9);p.at(-1.62,1.0,0.1,0.5);p.crate(0.5,0.32,0.34,C.oak);p.at(-1.15,1.0,0.1,0.5);p.plant(C.leaf,0.7,C.terra);p.at(-2.05,1.35,0.3);p.carton(0.35,0.3,0.3);p.at(0,0);p.part('note',q=>{q.box(0,0.008,0,0.22,0.008,0.1,0x5a9a6a,0,0,0,0.002);q.box(0,0.013,0,0.19,0.003,0.075,0xa8d8b0);q.flat(0,0,0.026,0x5a9a6a,0.0155,14);q.flat(-0.07,0,0.012,0x3a7a4a,0.0155,8);});p.part('strg',q=>q.cord(0.0035,C.white));p.part('choc',q=>{q.box(0,0.02,0,0.18,0.03,0.09,C.dark,0,0,0,0.004);q.box(0.03,0.021,0,0.125,0.034,0.096,C.red,0,0,0,0.004);q.box(0.03,0.0385,0,0.06,0.002,0.05,C.gold);});},
tick(c){if(c.note.k>0&&!c.cutt){const q=c.note;c.strg.between([q.x||0,(q.y||0)+0.015,q.z||0],(()=>{const [x,z]=c.L.at(-1.35,1.35);return [x,c.gnd(-1.35,1.35)+0.35,z];})());c.strg.k=1;}else c.strg.k=0;},
*act(c){const {tic,tac,man,dame,note,choc}=c;tic.at(-1.7,0.55,'o','squat');tac.at(-1.15,0.5,'o','squat');man.at(3.0,3.6,'l');man.gone=true;man.hide();dame.at(3.0,3.6,'l');dame.gone=true;dame.hide();choc.hide();note.set(0.9,2.5,0,0.3);c.cutt=0;let k=0;const come=(a)=>{a.gone=false;a.on=true;a.at(2.9,2.75,'l');a.al=0;a.alT=1;};const tug=function*(d,s=0.35){const u=note.u;yield c.move(note,{u:u-d,v:note.v-0.12*d,yaw:note.yaw+0.5},s,{e:'out'});c.snd('flick',note,{made:1,vol:0.05,range:8});};
  while(!c.over){k++;note.set(0.95,2.5,0,0.3);c.cutt=0;tic.act('look');tac.act('squat');yield 1.6;const a=k%3===0?dame:man;come(a);tic.act('squat');yield a.to(1.45,2.6,'l','look',0.9,'walk');yield 0.6;a.turn('r');yield 0.5;a.turn('o');yield 0.5;a.turn(note);
    if(a===man){a.act('scoop');yield 0.7;yield* tug(0.45);a.act('look');yield 0.9;yield a.to(0.95,2.6,note,'scoop',0.8);yield 0.5;yield* tug(0.5,0.3);a.act('scratch');tac.act('laugh');yield 1.1;tac.act('squat');yield a.to(0.4,2.55,note,'hips',0.8);yield 0.8;/* on tiptoe */a.act('yogaT');yield 0.7;a.act('throw');a.slide(0.3,2.5);yield 0.15;yield* tug(0.75,0.25);yield 0.6;a.act('hammer');yield 1;a.act('look');yield 0.8;
      if(k%2){/* he sees the string. he follows it with his finger */a.act('idle');a.turn([-1.4,1.2]);a.act('point');yield 1;yield a.to([[-0.5,2.1],[-1.0,1.75]],[-1.4,0.9],'look',0.8);yield 0.9;tic.act('up');tac.act('up');tic.turn(a);tac.turn(a);yield 0.6;a.act('hips');yield 1;a.act('laugh');tic.act('laugh');tac.act('laugh');yield 2;/* he wants a turn */a.act('talk');yield 1.4;tic.act('nod');yield 0.6;note.set(0.95,2.5,0,0.3);yield a.to([[-0.4,1.7],[-0.72,0.9]],'o','squat',1.2);yield 1;tic.act('squat');tac.act('squat');yield 3;a.act('laugh');yield 1.2;a.to([[-0.4,1.8],[2.9,3.2]],null,'idle',1.2);yield ()=>a.uv()[0]>1.8;a.alT=0;yield 1.4;a.gone=true;}
      else{/* he gives up, with dignity */a.act('idle');yield 0.5;a.turn('o');a.act('hair');yield 1;a.act('bow');yield 0.9;tic.act('laugh');tac.act('laugh');a.to([[-0.6,3.0],[-2.7,3.3]],null,'idle',1.1);yield ()=>a.uv()[0]<-1.6;a.alT=0;yield 1.4;a.gone=true;}}
    else{/* she has raised four of them. she puts her foot on the string */yield* tug(0.4);a.act('armsX');yield 1.2;a.act('nod');yield 0.6;yield a.to(0.05,2.25,[-1.4,1.0],'hips',0.9);yield 0.8;tic.act('hang');yield 0.5;tac.act('look');yield 0.7;a.turn(note);a.act('scoop');yield 0.8;c.cutt=1;note.hold(a,{f:0.28,y:0.8});a.act('look');yield 1.2;choc.set(note.u||0.4,2.3,0,0.3);choc.k=0;a.act('scoop');yield 0.8;const [u,v]=a.uv();choc.set(u-0.1,v+0.4,0,0.3);note.a=null;note.set(u+0.2,v+0.42,0,0.2);c.cutt=0;yield 0.6;a.act('wave');yield 1;a.to([[-0.4,3.1],[-2.7,3.3]],null,'idle',1);tic.at(-1.2,1.5,choc,'look');yield 0.8;yield tic.to(u-0.35,v+0.3,choc,'pat',1.6);yield 0.4;choc.hold(tic,{f:0.26,y:0.7});tic.act('up');tac.at(-0.7,1.5,tic,'hop');yield 1.4;a.alT=0;yield tic.to(-0.9,1.7,tac,'present',1.6);yield 1.2;tic.act('eat');tac.act('eat');choc.hide();yield 2.4;a.gone=true;note.set(0.95,2.5,0,0.3);yield tic.to([[-0.6,1.0],[-0.9,0.55]],'o','squat',1.6);}
    tic.at(-1.7,0.55,'o','squat');tac.at(-1.15,0.5,'o','squat');yield 2;}},
last:['tic','Mum is calling. She said our whole names. Get the string.'],
say:`
tic> Shh! Get down! You're blocking the bait.
tic> It's five dollars. It was a birthday. We've earned about a million laughs with it and we've still got the five dollars.
tic> You've got to pull when they've bent down all the way. If you're too early it's only a windy day.
tic> The best one was a policeman. He saluted it.
tac> I do the string. It's in my hand. I can feel it when they're thinking.
tac> I need a wee, but it's going too well.
tac> Businessmen go four times. Grannies go once.
tac> She's got a wet nose, don't let her near the money!
man> I run a pension fund. I've just chased five dollars down an alley on tiptoe.
man> I knew it at the second hop. I kept going, because I could hear them trying not to laugh.
man> There used to be bankers all over these streets, running after bits of paper. Well. Nothing's changed.
dame> I did it with a purse, in 1960, on my own father. He bent down six times. He knew. I only understood that at his funeral.
dame> I tied a chocolate to it. That'll confuse them for years.
dame> Look at them, they think that they're invisible. Leave them that as long as you can.`,
two:[`tac> Here comes one.
tic> Is he rich?
tac> He's got two pens.
tic> Get ready.`,
`tic> Pull!
tac> I am pulling.
tic> Then why isn't it moving?
tac> He's standing on it.`,
`man> May I have a go?
tic> Can you be quiet?
man> I'm an accountant.
tic> Get in.`]},

/* ---------------------------------------------------------------- Rue Dupré: some tents do not want to be tents */
tent:{cast:{gabe:['casual',0x4a8a5a,0x3a3a44],rosa:['casual',0xe07c34,0x3a3a44,{n:6161}],pops:['man',0x3a4a6a,0x3a3a44,{n:8118}]},
set(p){p.at(-3.0,1.1,0.3);p.box(0,0.14,0,0.8,0.28,0.32,C.navy,0,0,0,0.08);p.box(0,0.29,0,0.3,0.03,0.05,C.mus);p.at(2.9,1.0,-0.3);p.chair(C.mus);p.at(3.5,1.2,-0.2);p.box(0,0.18,0,0.5,0.36,0.34,C.red,0,0,0,0.03);p.box(0,0.38,0,0.52,0.05,0.36,C.white,0,0,0,0.02);p.solid(0.5,0.34,0.4);for(let i=0;i<4;i++){p.at(-1.7+i*0.14,3.35,0.2+i*0.35);p.rod([0,0.02,-0.4],[0,0.02,0.4],0.01,i%2?C.steel:C.red,5);}p.at(1.7,3.5,0.4);p.slab(0,0,0.42,0.3,C.white,0.014,0.2);for(let i=0;i<4;i++)p.slab(0.02,-0.09+i*0.055,0.3,0.018,0x9a968a,0.016,0.2);p.at(0,0);
  const dome=(q,h,col,col2)=>{const n=16,m=5,r=1.15,P=[[],[]];const f=(a,k)=>{const t=k/m*PI/2,sq=1+0.12*abs(sin(2*a));return [cos(a)*r*sq*cos(t),h*sin(t)*(1-0.0*k),sin(a)*r*0.85*sq*cos(t)];};for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=i/n*TAU,b=(i+1)/n*TAU,A=f(a,k),B=f(b,k),D=f(a,k+1),E=f(b,k+1);P[(i>>1)%2].push(...A,...E,...B,...A,...D,...E);}P.forEach((L,j)=>{const g=new q.T.BufferGeometry();g.setAttribute('position',new q.T.Float32BufferAttribute(L,3));g.computeVertexNormals();q.add(g,j?col2:col);});};p.part('up_',q=>{dome(q,1.35,C.teal,C.mus);for(const a of [PI/4,3*PI/4]){const P=[];for(let k=0;k<=12;k++){const t=k/12*PI;P.push([cos(t)*1.32*cos(a),1.38*sin(t),cos(t)*1.12*sin(a)]);}q.tube(P,0.014,C.steel,5);}q.cut([[-0.34,0],[0.34,0],[0.28,0.6],[0,0.92],[-0.28,0.6]],C.navy,0.012,q.M(0,0.02,0.985,-0.42,0,0));});p.part('flat_',q=>{dome(q,0.16,C.teal,C.mus);for(let i=0;i<5;i++)q.sph(0.5*cos(i*1.3),0.13,0.4*sin(i*1.3),0.16,i%2?C.teal:C.mus,7,5);});p.part('ghost',q=>{const n=14,P=[[],[]],f=(a,k)=>{const R=[0.02,0.17,0.24,0.3,0.4],Y=[1.62,1.5,1.2,0.7,0.06],w=k>2?0.05*cos(a*5):0;return [cos(a)*(R[k]+w),Y[k],sin(a)*(R[k]+w)];};for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i/n*TAU,b=(i+1)/n*TAU,A=f(a,k),B=f(b,k),D=f(a,k+1),E=f(b,k+1);P[(i>>1)%2].push(...A,...B,...E,...A,...E,...D);}P.forEach((L,j)=>{const g=new q.T.BufferGeometry();g.setAttribute('position',new q.T.Float32BufferAttribute(L,3));g.computeVertexNormals();q.add(g,j?C.mus:C.teal);});});p.parts('pol',2,(q,i)=>{q.rod([0,0,-0.8],[0,0,0.8],0.012,i?C.red:C.steel,6);});},
*act(c){const {gabe,rosa,pops,up_,flat_,ghost,pol}=c;const U=0,V=2.0;gabe.at(-1.6,2.6,[0,2],'mapH');rosa.at(1.5,2.6,[0,2],'hips');pops.seatOn(2.9,1.05,0.46,[0,2],'sitLook');flat_.set(U,V,0);up_.set(U,V,0);up_.k=0;ghost.hide();pol.forEach(q=>q.hide());let k=0;
  while(!c.over){k++;flat_.k=1;up_.k=0;/* they read it, they hold it the other way up, they read it again */gabe.act('mapH');yield 1.4;gabe.act('scratch');yield 1;rosa.act('point');yield 1.2;for(const [a,q,s] of [[gabe,pol[0],-1],[rosa,pol[1],1]]){a.to(s*1.45,3.0,[0,2],'cartIdle',1.2);q.hold(a,{f:0.35,y:0.9,yaw:PI/2});q.k=1;}yield [gabe,rosa];gabe.act('dj');rosa.act('dj');pol.forEach((q,i)=>q.hold(i?rosa:gabe,{f:0.6,y:0.5,pitch:0.3}));yield 1.2;
    /* up it goes */pol.forEach(q=>q.hide());flat_.k=0;for(let i=0;i<=14;i++){up_.set(U,V,0,0.02*sin(i),0,0,0.35+0.65*i/14);yield 0.06;}gabe.act('up');rosa.act('up');pops.act('sitNod');yield 1.4;gabe.act('hips');rosa.act('laugh');yield 1.2;
    const m=k%3;if(m===1){/* a creak, and down */for(let i=0;i<16;i++){up_.roll=0.04*sin(i*1.4)*i/8;yield 0.06;}gabe.act('look');c.snd('creak',up_,{vol:0.07});yield 0.4;for(let i=0;i<=7;i++){up_.k=1-0.7*i/7;up_.roll=0.15*i/7;yield 0.035;}up_.k=0;flat_.k=1;c.snd('flap',flat_,{vol:0.12,rate:0.7});gabe.act('hang');rosa.act('hair');pops.act('sitLaugh');yield 2;gabe.act('shrug');rosa.act('laugh');yield 1.6;}
    else if(m===2){/* he goes in. it comes out with him in it */gabe.act('point');yield 0.6;gabe.to([[-1.2,3.2],[0,3.15]],'i','scoop',1.1);yield gabe;yield 0.4;gabe.slide(0,2.1);gabe.hide();gabe.gone=true;rosa.act('clap');for(let i=0;i<20;i++){up_.roll=0.05*sin(i*1.7);up_.k=1+0.03*sin(i*2.3);yield 0.06;}c.snd('thump',up_,{made:1,vol:0.07});for(let i=0;i<=7;i++){up_.k=1-0.65*i/7;yield 0.035;}up_.k=0;ghost.set(0,2.1,0,0);rosa.act('hang');yield 0.7;let g=0;for(let i=0;i<120;i++){g=i/120*TAU;ghost.set(1.3*sin(g),2.3+0.65*sin(g*2),0.05*abs(sin(i*0.5)),g*2,0,0.09*sin(i*0.5));if(i===40){rosa.to(1.9,3.3,ghost,'laugh',1.5);pops.act('sitPoint');}if(i===80)pops.act('sitLaugh');yield 0.055;}yield rosa.to(0.6,3.0,ghost,'dj',1.4);yield 0.5;ghost.hide();flat_.k=1;gabe.gone=false;gabe.on=true;gabe.at(0,2.95,rosa,'hair');yield 1;gabe.act('laugh');rosa.act('laugh');yield 2;}
    else{/* it stands! they hardly dare to breathe */yield rosa.to([[1.4,3.2],[0.25,3.25]],'i','bow',1);yield 1;gabe.to(-0.4,3.25,'i','look');yield 1.2;rosa.turn('o');gabe.turn('o');rosa.act('up');gabe.act('up');yield 1.4;pops.act('sitTalk');yield 1.6;/* he has the bag with the pegs */pops.stand();yield pops.to([[2.3,2.9],[1.5,2.9]],gabe,'present',1);yield 1;gabe.act('look');yield 0.8;pops.act('laugh');yield 0.6;c.snd('flap',up_,{vol:0.1});for(let i=0;i<=20;i++){up_.set(U+0.3*sin(i/20*PI),V,0.35*sin(i/20*PI),0.2*sin(i/20*PI),0,-0.12*sin(i/20*PI));yield 0.05;}rosa.act('hang');gabe.act('dj');yield 1;for(let i=0;i<=7;i++){up_.k=1-0.7*i/7;yield 0.04;}up_.k=0;flat_.k=1;[gabe,rosa,pops].forEach(a=>a.act('laugh'));yield 2;yield pops.to([[2.3,2.8],[2.7,1.6]],'o','idle');pops.seatOn(2.9,1.05,0.46,[0,2],'sitLook');}
    gabe.to(-1.6,2.6,[0,2],'mapH');rosa.to(1.5,2.6,[0,2],'hips');yield [gabe,rosa];yield 1;}},
last:['rosa','We are going to a hotel. It comes already standing up. Take that end, Gabe.'],
say:`
gabe> It says three minutes on the bag. It's been a fortnight.
gabe> I'm an architect. Please don't tell anyone at the office.
gabe> There's one pole left over. There's always one pole left over. I think it's from a different tent. I think it's from a different life.
gabe> It isn't hard, it says, a child could do it. We asked a child. She built a boat.
gabe> When it went up yesterday we both went dead quiet, like you do with a deer.
rosa> We leave on Friday. Five days in the woods. If we can do this we can do anything, and if we can't we'll know something as well.
rosa> He holds the instructions and I hold him.
rosa> We haven't laughed like this since the kitchen flooded.
rosa> My mum always says, don't marry the man you can dance with. Marry the one who'll look for the pegs.
rosa> You'd sleep outside and not even notice, would you? You're the only professional here.
pops> I've got the pegs. I've had them since the start. I'm waiting to be asked.
pops> I put up a hundred of these in the Scouts. The trick's to shout at someone else.
pops> I bring the chair, I bring the lunch, I watch. It's better than the television, and they wave to you.
pops> I took her camping when she was five, and it rained for six days. She says it was the best week of her life. I had a cold until August.`,
two:[`rosa> Is that the front?
gabe> That's the roof.
rosa> Then what's this?
gabe> I thought that was you.`,
`pops> Have you tried it the other way up?
gabe> That was the other way up.
pops> And the other other way?
gabe> That's when it bit Rosa.`,
`gabe> What does step four say?
rosa> Enjoy.
gabe> What does step three say?
rosa> It's in Swedish.`]},

/* ---------------------------------------------------------------- Rue Saint Maurice: ten seconds, everybody smile */
selftimer:{cast:{noa:['casual',0xe2a63c,0x3a3a44],g1:['man',0x3a66a4,0x3a3a44,{n:8118}],g2:['woman',0x74385a,0x3a3a44,{n:9611}],g3:['casual',0x4a8a5a,0x3a3a44],g4:['casual',0xe59aa8,0x3a4a6a,{s:0.56}],cat1:['pigeon',null,null,{s:1}]},
set(p){p.at(0,1.2);p.bench(1.5,C.wood);for(let i=0;i<9;i++){p.at(-1.75+i*0.44,0.62);p.cut([[-0.14,0],[0.14,0],[0,-0.22]],[C.red,C.mus,C.teal,C.pink][i%4],0.01,p.M(0,2.15-0.12*sin(i/8*PI),0));}p.at(0,0.62);p.tube(Array.from({length:9},(_,i)=>[-1.85+i*0.4625,2.16-0.12*sin(i/8*PI),0]),0.006,C.cream,4);for(const s of [-1,1]){p.at(s*1.9,0.62);p.pole(2.2,0.022);p.base(0.15);p.solid(0.2,0.2,2);}p.at(0,0);
  p.part('trip',q=>{for(let i=0;i<3;i++){const a=i*TAU/3+0.5;q.rod([cos(a)*0.03,1.05,sin(a)*0.03],[cos(a)*0.32,0,sin(a)*0.32],0.013,C.black,6);}q.cyl(0,1.03,0,0.035,0.06,C.steel,10);q.box(0,1.16,0,0.21,0.14,0.1,C.black,0,0,0,0.015);q.box(0,1.185,0.002,0.212,0.05,0.102,C.dark);q.add(new q.T.CylinderGeometry(0.045,0.05,0.09,16).rotateX(PI/2),C.black,q.M(0,1.155,-0.09));q.box(0.05,1.25,0,0.06,0.04,0.05,C.steel,0,0,0,0.006);});p.part('led',q=>{q.e=-1.6;q.sph(0,0,0,0.02,0xff4030,7,5);q.e=0;});p.part('flash',q=>{q.e=-2.2;for(let i=0;i<8;i++){const a=i*TAU/8;q.cut([[-0.02,0],[0.02,0],[0,0.34]],0xfff4d0,0.006,q.M(0,0,0,0,0,a));}q.sph(0,0,0,0.08,0xffffff,8,6);q.e=0;},null,{bb:1});p.part('hat3',q=>{q.lathe([[0.001,0.12],[0.11,0.11],[0.13,0.01],[0.24,0],[0.24,0.012],[0.13,0.026]],C.straw,18);q.ring(0,0.03,0,0.13,0.012,C.red,PI/2,0,18,4);});},
*act(c){const {noa,g1,g2,g3,g4,cat1,trip,led,flash,hat3}=c;const TU=0.3,TV=3.9;trip.set(TU,TV,0,0);led.hide();flash.hide();const home=()=>{g1.seatOn(-0.42,1.25,0.46,'o','sit');g2.seatOn(0.36,1.25,0.46,'o','sit');};home();hat3.hold(g2,{f:0,y:1.52});g3.at(-1.1,1.0,'o','idle');g4.at(0.0,1.85,'o','idle');noa.at(TU-0.1,4.35,'i','cartIdle');cat1.at(2.4,2.6,'l');let k=0;
  while(!c.over){k++;noa.act('scoop');yield 1.2;noa.act('up');[g1,g2].forEach(a=>a.act('sitTalk'));yield 0.8;g3.act('hair');g4.act('hop');yield 0.6;noa.act('scoop');yield 0.5;/* ten seconds */c.par(function*(){for(let i=0;i<13;i++){led.set(TU-0.07,TV-0.06,1.19);yield 0.12;led.hide();yield Math.max(0.08,0.6-i*0.045);}});c.snd('clack',trip,{vol:0.03,rate:2});yield noa.to([[TU+0.9,3.4],[1.15,2.1],[1.1,1.0]],'o','idle',2.9);noa.act('thumb');yield 0.5;const P=[g1,g2];P.forEach(a=>a.act('sit'));g3.act('present');g4.act('pose');yield 1.5;
    const m=k%5;/* there is always something */if(m===1){g1.act('sitTilt');yield 0.5;}else if(m===2){hat3.a=null;const [u,v]=g2.uv();hat3.set(u,v,1.5);c.move(hat3,{u:u+1.7,v:v+1.4,h:0.02,yaw:4},1,{arc:0.5});c.snd('flap',hat3,{vol:0.05});g2.act('sitPoint');yield 0.4;}else if(m===3){cat1.to(0.1,2.7,'o','peck',1.5);yield 1.2;}else if(m===4){for(let i=0;i<=10;i++){trip.roll=-1.45*(i/10)**2;yield 0.04;}c.snd('clack',trip,{vol:0.09,rate:0.9});}
    else yield 0.6;
    /* click */flash.set(TU,TV-0.08,m===4?0.3:1.22);c.snd('shutter',trip,{vol:0.09});yield 0.12;flash.hide();yield 0.5;
    if(m===1){g1.act('sitHair');g3.act('laugh');noa.act('look');yield 1.2;}if(m===2){noa.to(1.9,2.4,hat3,'scoop',2);yield noa;yield 0.5;hat3.hold(noa,{f:0.25,y:0.9});g2.act('sitLaugh');yield noa.to(0.95,1.9,g2,'present',1.4);yield 0.5;hat3.hold(g2,{f:0,y:1.52});}if(m===3){cat1.act('idle');[g3,g4,noa].forEach(a=>a.act('laugh'));g1.act('sitPoint');yield 1.8;cat1.to(2.4,2.6,'l','idle');}if(m===4){noa.act('hang');yield 0.8;g1.act('sitLaugh');g2.act('sitLaugh');}
    if(m===0){/* a good one */[noa,g3,g4].forEach(a=>a.act('up'));P.forEach(a=>a.act('sitWave'));c.snd('cheer',g4,{vol:0.05});yield 2;}
    /* they go and look at it */yield noa.to([[1.3,2.6],[TU+0.15,4.35]],'i','cartIdle',1.7);if(m===4){for(let i=0;i<=8;i++){trip.roll=-1.45*(1-i/8);yield 0.04;}trip.roll=0;}yield 0.8;noa.act(m?'hair':'clap');if(c.miko(0,3,2)&&m!==4){noa.say('She walked right into the middle of it. That is the only one where everybody is smiling.');yield 1.5;}yield 0.9;g4.to(TU-0.5,4.2,'i','look',1.8);yield g4;yield 0.8;noa.act('laugh');g4.act('laugh');yield 1.6;g4.to(0,1.85,'o','idle',1.7);yield 1;P.forEach(a=>a.act('sit'));}},
last:['noa','I have got forty one of our feet. Come on, I will send them to everybody.'],
say:`
noa> It gives you ten seconds. I run it in seven. I arrive with no breath and a face like a trout.
noa> We haven't all been in the same town for nine years. I'd take a picture of the backs of their heads.
noa> The bad ones are the ones you keep. Look at Christmas 2009. Nobody's got a head. Everybody's got it on the fridge.
noa> My mother isn't in any of the old ones, because she was the one holding the camera. So I run.
g1> I blink. I've blinked since 1949. There's a passport with my eyes shut, and they let me into Portugal.
g1> Say cheese, say sausages, it makes no difference. You've got to think of someone who isn't here.
g2> Should I be holding something? I never know what to do with my hands. I'll hold his.
g2> That hat's flown further than I have.
g2> My sister's son, my son's girl, and a small one that I'm told is ours. Count them. Go on. I count them all day.
g3> I came all the way from Winnipeg and I'm behind Uncle Raymond's ear.
g3> We fight at dinner, we'll fight tonight. And for one second we all look the same way.
g4> I do a different face in every one. This one's a pirate who's lost his mum.
g4> Can the dog be in it? She could be my dog, in the picture. Then it'd be true.
g4> The pigeon's in four of them. He's family now.`,
two:[`noa> Who blinked?
g1> Not me.
noa> Papa, you've got them shut now.
g1> I'm getting it out of the way.`,
`g2> Is it on?
noa> The light's flashing.
g2> Is that good?
noa> SMILE!`,
`g4> What are we saying this time?
g3> Fromage.
g4> We said fromage last time.
g3> Then say what you're having for lunch.`]},

/* ---------------------------------------------------------------- Rue Le Moyne: one centimetre */
surveyors:{cast:{abel:['worker',0xf08a20,0x3a4a6a,{n:3434}],cain:['worker',0xf08a20,0x3a4a6a],girl:['casual',0x8fbbd4,0x3a4a6a,{s:0.62}]},
set(p){for(let i=0;i<9;i++){p.at(1.55+0.13*cos(i*2.4)*(1+i%3*0.5),2.35+0.12*sin(i*2.4)*(1+i%2*0.6),i*0.4);const col=[C.red,C.blue,C.mus,C.white][i%4];p.slab(0,0,0.16,0.022,col,0.013);p.slab(0,0,0.022,0.16,col,0.0135);}for(const [u,v] of [[-3.4,3.4],[3.4,3.4]]){p.at(u,v);p.cone(0.9);p.solid(0.2,0.2,0.4);}p.at(3.2,1.1,-0.2);p.box(0,0.16,0,0.55,0.32,0.34,C.mus,0,0,0,0.02);p.box(0,0.33,0,0.16,0.03,0.04,C.black);p.solid(0.55,0.34,0.34);p.at(3.2,1.1,-0.2,0.34);p.mug(-0.12,0,0,C.red);p.at(0,0);
  p.part('trp',q=>{for(let i=0;i<3;i++){const a=i*TAU/3+0.4;q.leg([cos(a)*0.05,1.12,sin(a)*0.05],[cos(a)*0.4,0,sin(a)*0.4],0.035,C.mus);}q.cyl(0,1.12,0,0.075,0.03,C.steel,14);q.box(0,1.25,0,0.16,0.2,0.14,C.red,0,0,0,0.02);q.add(new q.T.CylinderGeometry(0.04,0.04,0.2,14).rotateX(PI/2),C.black,q.M(0,1.27,0));q.tube([[-0.07,1.34,0],[-0.05,1.41,0],[0.05,1.41,0],[0.07,1.34,0]],0.01,C.black,5);},[-2.6,2.35,0,PI/2]);p.part('staff',q=>{for(let i=0;i<8;i++)q.box(0,0.12+i*0.25,0,0.06,0.25,0.025,i%2?C.white:C.red,0,0,0,0.002);for(let i=0;i<20;i++)q.box(0.012,0.06+i*0.1,0.0135,0.025,0.018,0.002,C.black);});p.part('tape',q=>{q.box(0,0,0.5,0.03,0.004,1,C.gold);});p.part('cas',q=>{q.cyl(0,-0.04,0,0.055,0.08,C.gold,14);});p.part('spray',q=>{q.cyl(0,0,0,0.03,0.16,C.red,10);q.cyl(0,0.16,0,0.02,0.03,C.white,8);});p.part('newx',q=>{q.slab(0,0,0.2,0.028,C.red,0.0145);q.slab(0,0,0.028,0.2,C.red,0.015);});},
*act(c){const {abel,cain,girl,trp,staff,tape,cas,spray,newx}=c;abel.at(-3.05,2.35,'r','scoop');cain.at(1.55,1.85,'l','idle');girl.at(2.6,2.9,[1.55,2.35],'watch');staff.set(1.5,2.3,0,-PI/2);[tape,cas,spray,newx].forEach(q=>q.hide());let k=0;const st=(u,v=2.3)=>c.move(staff,{u,v},0.35);
  while(!c.over){k++;abel.act('scoop');cain.act('cartIdle');cain.turn('l');yield 1.8;/* a bit left. no, his left */for(let i=0;i<3;i++){abel.act('idle');abel.act(i%2?'present':'point');yield 0.9;const s=[0.22,-0.34,0.15][i];cain.slide(1.55,1.85+(i%2?0.12:-0.1));yield st(1.5+s*0.3,2.3+s);abel.act('scoop');yield 1;}abel.act('up');yield 0.8;cain.act('look');cain.to(1.2,1.75,staff,'hips');yield 1;abel.act('hang');yield 0.8;/* so they measure it with the tape, like their fathers */abel.to([[-2.3,2.95],[-1.9,2.75]],'r','scoop',1.2);yield abel;staff.set(1.75,1.05,0,0,-0.1);cain.to(1.35,2.85,'l','scoop');yield cain;tape.k=1;cas.k=1;c.par(function*(){while(c.tp){const [u,v]=abel.uv(),[u2,v2]=cain.uv();const g=(a,b)=>{const [x,z]=c.L.at(a,b);return [x,c.gnd(a,b)+0.42,z];};tape.between(g(u+0.35,v),g(u2-0.35,v2));cas.set(u+0.33,v,0.42);yield 0;yield 0.03;}tape.k=0;cas.k=0;});c.tp=1;c.snd('tape',cas,{made:1,vol:0.05});yield 1.6;cain.act('point');yield 1;abel.act('look');yield 1;
      if(k%2){/* the girl goes under it */yield girl.to([[1.0,3.5],[0.0,3.5]],[0,2],'look',1.4);girl.to([[-0.2,2.3],[0.6,1.7]],[1.4,2.3],'laugh',1.5);yield 1;abel.act('hips');cain.act('laugh');yield 1.4;}else{cain.act('shrug');yield 1;}c.tp=0;c.snd('tape',cas,{made:1,vol:0.06,rate:1.4});abel.act('scratch');yield 0.8;
    /* the cross */spray.hold(cain,{f:0.3,r:0.1,y:0.7});cain.to(1.6,2.75,[1.6,2.35],'pat');yield cain;c.snd('hiss',spray,{vol:0.05,rate:1.6});yield 0.7;const du=0.1*sin(k*2.1),dv=0.1*cos(k*1.7);newx.set(1.58+du,2.36+dv,0,0.3*k);yield 0.8;cain.act('hips');yield abel.to([[-0.5,3.0],[1.05,2.8]],newx,'look',1.3);yield 0.8;/* it is next to the other one. it is next to all the other ones */abel.act('scoop');yield 0.8;abel.turn(cain);abel.act('talk');yield 1.6;cain.act('talk2');yield 1.6;girl.to([[1.2,3.4],[2.2,2.9]],newx,'point',1.2);yield 1.4;abel.act('hair');cain.act('hang');yield 1.4;[abel,cain,girl].forEach(a=>a.act('laugh'));yield 1.8;spray.hide();newx.hide();cain.to(1.55,1.85,'l','idle');abel.to([[-1.5,3.0],[-3.05,2.35]],'r','scoop',1.3);yield [abel,cain];staff.set(1.5,2.3,0,-PI/2);girl.to(2.6,2.9,[1.55,2.35],'watch');yield 0.6;}},
last:['abel','Write down, about here. That is what they did in the old days and the houses are still up.'],
say:`
abel> It's one centimetre out. It was one centimetre out in March. It's following us.
abel> The laser says here. The tape says here. My father would have stood there and said, yes, that's about it.
abel> A street's an agreement. Somebody drew a line, and everyone's been polite about it ever since.
abel> The Le Moynes were brothers, a whole houseful. One of them founded New Orleans. I can't get my own brother to hold a stick straight.
abel> Whoever measured this town first did it with a chain, on foot, in the snow. I've got a satellite. I'm still a centimetre off.
cain> We're twins. He's older by four minutes and he's measured it.
cain> I'm holding it straight. The world's leaning.
cain> If you stop breathing, it's a perfect fit. But then you've got to breathe again, and that's the job.
cain> Eleven crosses. I'm quite fond of them now. It looks like somebody's been sending kisses.
cain> We argue all day about a centimetre. Then I drive him home. He's never once said thank you, and he always waves from the door.
girl> I think it's all of them. I think it's a big X.
girl> I told them that it's right in the middle of a line, and they looked at me funny, and then they looked at the line.
girl> I'm a hundred and twelve. I was a hundred and thirteen, but he had the tape wrong way round.
girl> Your dog's one dog long. I checked.`,
two:[`abel> Left a bit.
cain> My left?
abel> The street's left.
cain> Streets don't have a left, Abel.`,
`cain> How many this time?
abel> Four metres and nineteen.
cain> And before lunch?
abel> Four metres and eighteen. What did you eat?`,
`girl> What are you measuring it for?
abel> So we know where the street is.
girl> It's there.
cain> She's hired.`]},

/* ---------------------------------------------------------------- Ruelle Richard: the raccoon and the bin */
raccoon:{cast:{rocky:['raccoon',null,null,{s:1.15}],alf:['man',0x4a8a5a,0x3a3a44,{n:8118}],mia:['casual',0xe59aa8,0x3a4a6a,{s:0.66}]},
set(p){p.at(0,1.3);/* the bin */p.lathe([[0.001,0],[0.22,0],[0.27,0.66],[0.25,0.66],[0.2,0.03],[0.001,0.03]],C.steel,20);for(let i=0;i<10;i++){const a=i*TAU/10;p.rod([cos(a)*0.222,0.03,sin(a)*0.222],[cos(a)*0.268,0.62,sin(a)*0.268],0.01,0x7a8288,4);}for(const s of [-1,1])p.ring(s*0.285,0.5,0,0.05,0.011,0x7a8288,0,0,12,4);p.solid(0.52,0.52,0.7);p.at(-1.4,0.85,0.2);p.crate(0.6,0.4,0.42,C.wood);p.solid(0.6,0.42,0.4);p.at(1.5,0.9,-0.2);p.box(0,0.1,0,0.44,0.2,0.3,C.brick);p.solid(0.44,0.3,0.2);p.at(-1.4,0.85,0.2,0.4);p.plant(C.leaf,0.8,C.terra,C.red);p.at(2.4,1.4,-0.3);p.sign('NO RACCOONS\n(Rocky, this is you)',0.66,0.36,{y:1.0,z:0.02,ink:'#7a2a2a'});p.pole(0.98,0.018);p.base(0.14);p.solid(0.2,0.2,0.9);p.at(0,0);
  p.part('lid',q=>{q.lathe([[0.29,0],[0.29,0.03],[0.2,0.075],[0.001,0.095]],C.steel,20);q.ring(0,0.1,0,0.05,0.012,0x7a8288,0,0,12,4,PI);});p.part('brk',q=>{q.box(0,0.05,0,0.22,0.1,0.1,C.brick,0,0,0,0.01);});p.part('chn',q=>{for(let i=0;i<14;i++){const a=i*TAU/14;q.ring(cos(a)*0.29,0,sin(a)*0.29,0.035,0.01,C.steel,i%2?PI/2:0,-a+PI/2,10,4);}q.box(0,-0.02,0.31,0.09,0.09,0.035,C.gold,0,0,0,0.01);});p.part('ban',q=>{q.tube([[-0.05,0.04,0],[0,0,0.01],[0.05,0.03,0]],0.018,C.gold,6);for(let i=0;i<3;i++)q.rod([0.05,0.03,0],[0.09+0.01*i,0.0,-0.03+0.03*i],0.009,C.gold,4);});p.part('piz',q=>{q.cut([[0,-0.14],[0.09,0.09],[-0.09,0.09]],C.gold,0.018,q.M(0,0,0,-PI/2,0,0));q.box(0,0.012,-0.1,0.19,0.03,0.03,C.oak,0,0,0,0.01);for(const [x,z] of [[0,0],[0.035,-0.05],[-0.035,-0.04]])q.cyl(x,0.01,z,0.02,0.006,C.red,10);});},
*act(c){const {rocky,alf,mia,lid,brk,chn,ban,piz}=c;const B=[0,1.3],T=0.67;lid.set(...B,T);brk.set(...B,T+0.09);chn.hide();ban.hide();piz.hide();rocky.at(-2.4,2.2,'r','idle');alf.at(0.75,1.9,B,'hips');mia.at(2.1,2.7,'l','idle');let k=0;
  while(!c.over){k++;const m=k%3;/* tonight's defences */alf.to(0.75,1.75,B,'cartIdle',1);yield alf;if(m===1){brk.hold(alf,{f:0.3,y:0.8});yield 0.6;brk.a=null;yield c.move(brk,{u:0,v:1.3,h:T+0.09,yaw:0.3},0.5);c.snd('clack',brk,{vol:0.05,rate:0.7});}else if(m===2){brk.set(1.1,1.0,0);chn.set(...B,0.95);yield c.move(chn,{h:0.55},0.6);c.snd('clack',chn,{vol:0.06,rate:1.5});}else{chn.hide();alf.act('talk');yield 1.6;}alf.act('wipe');yield 0.8;alf.act('thumb');mia.act('nod');yield 1;alf.to([[1.3,2.3],[2.0,3.3]],'o','armsX',1.1);yield alf;mia.to(1.6,3.4,'o','idle');
    /* and out he comes */yield rocky.to([[-1.2,2.0],[-0.42,1.72]],B,'idle',0.75);rocky.act('sniff');yield 1.4;rocky.act('look');yield 0.7;
    if(m===1){rocky.act('beg');yield 0.7;for(let i=0;i<4;i++){brk.u=-0.05*i;brk.yaw+=0.2;c.snd('scratch',rocky,{made:1,vol:0.04,range:9});yield 0.25;}c.move(brk,{u:-0.5,v:1.55,h:0,roll:1.2},0.4,{e:'in'});yield 0.4;c.snd('thump',brk,{made:1,vol:0.09});alf.act('look');yield 0.5;rocky.act('idle');alf.turn(rocky);rocky.turn('o');yield 1;alf.act('hips');yield 0.6;alf.turn('o');yield 0.6;}
    if(m===2){rocky.act('beg');yield 1;for(let i=0;i<5;i++){chn.yaw+=0.35;chn.h=0.55-0.02*i;c.snd('clack',chn,{vol:0.03,rate:1.8,range:9});yield 0.35;}c.move(chn,{h:0.02,k:1.1},0.35,{e:'in'});yield 0.4;c.snd('clack',chn,{vol:0.07});}
    /* the lid, and in */rocky.act('beg');yield c.move(lid,{h:T+0.16,roll:0.5,u:0.1},0.35);yield 0.3;rocky.slide(-0.05,1.42);rocky.h=0.35;yield rocky.climb(0.72,0.35);rocky.slide(0,1.3);yield rocky.climb(0.12,0.3);c.move(lid,{h:T,roll:0,u:0},0.3);yield 0.3;c.snd('clack',lid,{vol:0.08});for(let i=0;i<24;i++){lid.h=T+0.03*abs(sin(i*0.8));lid.roll=0.05*sin(i*1.1);if(i%5===0)c.snd('scratch',lid,{made:1,vol:0.03,range:10});yield 0.07;}ban.set(0,1.3,0.75);c.move(lid,{roll:0.35,h:T+0.1},0.15);c.move(ban,{u:-0.9,v:2.3,h:0.02,yaw:5},0.7,{arc:0.7});yield 0.8;mia.turn(B);mia.act('laugh');alf.act('look');yield 0.5;alf.turn(B);yield 0.4;/* two eyes */c.move(lid,{h:T+0.2,roll:0.15},0.2);rocky.turn('o');yield rocky.climb(0.42,0.3);yield 1.5;alf.act('point');yield 1;
    yield alf.to([[1.3,2.2],[0.7,1.9]],B,'hips',1.6);rocky.act('look');yield 1.4;
    if(m===0){/* so they come to an arrangement */alf.act('hair');yield 1;alf.act('laugh');yield 1;piz.hold(alf,{f:0.32,y:0.85});alf.act('present');yield 1;c.move(lid,{u:0.55,v:1.05,h:0.05,roll:1.3},0.4);yield rocky.climb(0.75,0.3);rocky.slide(-0.3,1.75);yield rocky.climb(0,0.3);piz.a=null;piz.set(-0.05,2.15,0.02,0.5);yield rocky.to(-0.2,2.02,piz,'eat',0.8);alf.act('squat');yield mia.to(0.4,2.8,rocky,'squat',1.2);yield 3;piz.hide();rocky.act('look');yield 1.2;rocky.act('beg');mia.act('laugh');yield 1.6;alf.act('idle');}
    else{alf.act('callOut');c.move(lid,{u:0.55,v:1.05,h:0.05,roll:1.3},0.4);yield rocky.climb(0.75,0.25);rocky.slide(-0.35,1.7);yield rocky.climb(0,0.25);c.snd('clack',lid,{vol:0.09,rate:0.8});rocky.to([[-1.1,2.1],[-2.4,2.2]],'r','look',1.9,'run');alf.act('hang');yield 1;alf.act('shrug');mia.act('clap');yield 1.4;}
    yield mia.to([[0.2,2.9],[-0.75,2.5]],ban,'scoop',1.3);yield 0.5;ban.hide();yield alf.to(0.6,1.6,[0.55,1.05],'pat');yield 0.4;c.move(lid,{u:0,v:1.3,h:T,roll:0,yaw:0},0.5,{arc:0.2});yield 0.6;chn.hide();if(brk.h<0.3)brk.set(1.1,1.0,0);rocky.to(-2.4,2.2,'r','idle',0.8);mia.to(2.1,2.7,'l','idle');yield 1.4;}},
last:['alf','Good night, Rocky. Same time tomorrow. There is soup in there, use a paw.'],
say:`
rocky> I've got hands. They keep putting lids on things in front of somebody with hands.
rocky> He buys locks and I open them. I think it's the most honest friendship I've got.
rocky> I had four little ones this spring. They think I go to work. I do go to work.
rocky> You've got a bowl, haven't you? With your name on it. What's that like? No, tell me, I'd like to know.
rocky> People say trash. I found half a birthday cake with a candle in it. I made a wish.
alf> That's a forty dollar lock. He handed it back to me.
alf> I came out with a broom, the first night. He looked at me like I'd forgotten his name.
alf> I live on my own. I don't say it to get sympathy. I'm just saying that at nine o'clock I know someone's coming.
alf> I've started washing out the yoghurt pots. For a raccoon. My ex wife would like a word with me.
mia> I'm on both sides. I do the lock with Alf and I leave the lid a bit open.
mia> His hands are like my little brother's hands. Black gloves, that's all.
mia> He washes his food in the puddle. He's cleaner than Alf.
mia> Rocky isn't his real name. We don't know his real name. We asked.
alf> You keep out of it, miss. You've both got the same look, and I've only got the one sandwich.`,
two:[`alf> Do you know what that lock cost?
rocky> No.
alf> Forty dollars.
rocky> It's a good one. It took me nearly a minute.`,
`mia> Why don't you just leave it open?
alf> Then he wouldn't stay.
mia> Is that true?
alf> I don't want to find out.`,
`mia> What's in there today?
rocky> Rice. A sock. Some love letters.
mia> Did you read them?
rocky> I ate one. It was very sweet.`]},

/* ---------------------------------------------------------------- Impasse Evans: the fort and its password */
fort:{cast:{gen:['casual',0xc8503a,0x3a4a6a,{s:0.62}],cap:['casual',0x3a66a4,0x3a4a6a,{s:0.58}],dad:['man',0x4a8a5a,0x3a3a44],post:['worker',0x3a4a6a,0x3a3a44,{hat:'cap',n:3434}]},
set(p){p.at(-1.2,0.62);const cd=[0xc79a66,0xb98a5a,0xd2a878];for(let j=0;j<3;j++)for(let i=0;i<6;i++){const x=-1.25+i*0.5+(j%2?0.1:-0.05);if(j<2&&i>=4)continue;if(j===1&&i===1)continue;p.box(x,0.2+j*0.4,0.36,0.49,0.39,0.3,cd[(i+j*2)%3],0,0.03*sin(i*3+j),0,0.008);p.box(x,0.2+j*0.4+0.001,0.36,0.05,0.396,0.306,0xe5cfa0,0,0.03*sin(i*3+j),0);}for(const s of [-1,1])for(let j=0;j<3;j++)p.box(s*1.35,0.2+j*0.4,-0.1,0.3,0.39,0.6,cd[(j+1)%3],0,0,0,0.008);for(let i=0;i<6;i+=2)p.box(-1.25+i*0.5,1.3,0.36,0.3,0.2,0.28,cd[i%3],0,0,0,0.008);p.c.sol.add(...p.c.L.at(-1.7,0.95),1.0,0.2,p.w,1.2);p.c.sol.add(...p.c.L.at(0.05,0.6),0.2,0.4,p.w,1.2);p.shade(2.8,0.9);p.rod([-1.3,1.2,-0.1],[-1.3,2.3,-0.1],0.018,C.wood);p.cut([[0,0],[0.5,-0.08],[0.42,-0.2],[0.5,-0.34],[0,-0.36]],C.red,0.012,p.M(-1.29,2.28,-0.1));p.cut(p.oval(0.2,-0.19,0.07,0.07,14),C.cream,0.02,p.M(-1.29,2.28,-0.1));p.sign('KEEP OUT\nunless you are nice',0.7,0.3,{x:-0.95,y:1.18,z:0.525,ink:'#7a2a2a',bg:'#d2a878'});p.at(1.6,0.7);p.carton(0.45,0.36,0.36,0xb98a5a);p.solid(0.45,0.36,0.36);
  p.at(0,0);p.part('gate',q=>{q.box(0,0.39,0,0.9,0.78,0.03,0xb98a5a,0,0,0,0.004);for(const s of [-1,1])q.box(s*0.28,0.39,0.017,0.05,0.76,0.006,0xe5cfa0);q.sph(0.33,0.4,0.03,0.025,C.black,6,5);});p.part('perisc',q=>{q.box(0,0.25,0,0.1,0.6,0.1,C.steel,0,0,0,0.01);q.box(0,0.52,0.06,0.1,0.1,0.14,C.steel,0,0,0,0.01);q.box(0,0.52,0.132,0.07,0.07,0.006,C.sky);});p.part('bisc',q=>{q.box(0,0.05,0,0.3,0.1,0.22,C.mus,0,0,0,0.01);q.box(0,0.101,0,0.2,0.003,0.12,C.red);});},
*act(c){const {gen,cap,dad,post,gate,perisc,bisc}=c;const GU=-0.42+0.2,GV=0.98;gate.set(GU,GV,0,0);gen.at(-1.6,0.6,'o','idle');gen.h=0.5;cap.at(-0.9,0.6,'o','idle');cap.h=0.36;perisc.set(-1.95,0.55,0.75);perisc.k=0;bisc.hide();dad.at(1.5,1.6,'l','idle');post.at(3.1,1.6,'l');post.gone=true;post.hide();let k=0;const open=function*(o){for(let i=0;i<=8;i++){gate.pitch=(o?i/8:1-i/8)*PI/2*0.98;yield 0.05;}c.snd('clack',gate,{vol:0.05,rate:0.8});};
  while(!c.over){k++;const a=k%2?dad:post;if(a===post){post.gone=false;post.on=true;post.at(3.0,1.65,'l');post.al=0;post.alT=1;}yield a.to(0.55,1.55,[-0.9,0.8],'idle',1);gen.act('point');gen.climb(0.66,0.3);perisc.k=1;c.move(perisc,{h:1.0},0.4);yield 0.5;perisc.yaw=0.9;yield 1.2;a.act('wave');yield 1;gen.act('armsX');yield 0.8;a.act('scratch');yield 1.2;a.act('talk');yield 1.2;gen.act('up');gen.act('hips');cap.act('laugh');yield 1.2;a.act('talk2');yield 1.4;gen.act('shrug');yield 1.2;
    if(a===dad){/* the secret knock, the hop and the turn */dad.act('hop');yield 1.1;dad.act('yogaT');yield 1.1;dad.act('dance2');yield 1.5;gen.act('laugh');cap.act('up');yield 1;yield* open(1);yield dad.to(-0.1,1.35,[-0.6,0.6],'scoop',0.9);yield 1;dad.act('squat');dad.slide(-0.45,1.05);yield 0.8;dad.slide(-0.6,0.55);yield 0.6;yield* open(0);cap.act('clap');yield 1.4;/* there is a head too many over the wall */dad.turn('o');dad.act('idle');yield 1.2;dad.act('wave');gen.act('up');yield 2.2;dad.act('laugh');yield 1.6;yield* open(1);dad.act('squat');dad.slide(-0.45,1.05);yield 0.6;dad.at(0.1,1.5,'r','stretch');yield 1.2;yield* open(0);dad.to(1.5,1.6,'l','idle');}
    else{/* a parcel for the general */bisc.hold(post,{f:0.3,y:0.75});post.act('cartIdle');yield 1;gen.act('look');yield 0.6;yield* open(1);yield cap.climb(0,0.3);cap.slide(-0.3,1.05);yield 0.4;cap.act('dj');yield post.to(0.3,1.45,cap,'present',0.9);bisc.hold(cap,{f:0.25,y:0.7});yield 0.8;cap.act('cartIdle');yield 0.4;cap.slide(-0.9,0.6);cap.climb(0.36,0.3);yield* open(0);bisc.hide();gen.act('up');yield 0.6;post.act('nod');gen.act('bow');yield 1.4;gen.act('eat');cap.turn('o');cap.act('eat');yield 1.6;post.act('wave');post.to([[1.6,1.7],[-2.8,1.75]],null,'idle',1.15);yield 3;post.alT=0;yield 1.6;post.gone=true;}
    c.move(perisc,{h:0.6},0.4);yield 0.5;perisc.k=0;gen.climb(0.5,0.2);gen.act('idle');cap.act('idle');yield 1.6;}},
last:['gen','The fort is closing for tea. The password for tomorrow is the same but backwards.'],
say:`
gen> Halt! Who goes there? Oh. Dogs don't need the password.
gen> The password's a secret. It's three words and a jump. That's all I'm allowed to say.
gen> It took nine boxes and one was a fridge.
gen> We had a war with the kids from William. We both had to go in for supper, so nobody won.
gen> If it rains it's going to be a boat.
cap> I'm the captain and the kitchen.
cap> It's warm in here. It smells like when we moved house, but nice.
cap> We made a rule. If you're sad you can come in without the password. Dad used it on Wednesday.
cap> We made a window for looking out and a window for biscuits.
dad> I'm locked out of a thing I carried here on my head.
dad> Look, a hammer and a licence. I'm still not allowed to touch anything.
dad> I forgot the hop yesterday, and they sent me round the block to think about it.
dad> It's a dead end, this one. No cars, one way in. You don't know how rare that is till you've got two of them.
post> I deliver to embassies. This is the only place that's ever checked my shoes.
post> They sign with a potato. I keep the receipts.`,
two:[`gen> What's the password?
dad> Pudding.
gen> That was yesterday.
dad> Then what do you want for pudding?
gen> Open the gate!`,
`cap> There's a giant outside.
gen> Is he armed?
cap> He's got sandwiches.
gen> Let him speak.`,
`post> Sign here, General.
gen> I can't do joined up.
post> Just a cross, then.
gen> That's what the enemy does.`]},

/* ---------------------------------------------------------------- Ruelle des Fortifications: a siege with yesterday's bread */
catapult:{cast:{maud:['casual',0xe07c34,0x3a3a44,{n:6161}],hector:['man',0x6a5a4a,0x3a3a44,{n:1717}],sam:['casual',0x3a66a4,0x3a4a6a,{s:0.64}],pig1:['pigeon',null,null,{s:1}],pig2:['pigeon',null,null,{s:1}]},
set(p){p.at(4.0,1.8,-PI/2);/* the wall they are at war with */const S=[0xd8ccb8,0xc8bca8,0xe0d6c4];for(let j=0;j<4;j++)for(let i=0;i<5;i++)p.box(-0.8+i*0.4+(j%2?0.08:-0.04),0.19+j*0.37,0,0.39,0.36,0.24,S[(i+j)%3],0,0,0,0.012);for(let i=0;i<3;i++)p.box(-0.8+i*0.8,1.6,0,0.38,0.24,0.24,S[i],0,0,0,0.012);p.solid(2.1,0.3,1.7);p.at(-3.1,1.3);/* the bread */p.crate(0.6,0.34,0.42,C.wood);p.solid(0.6,0.42,0.34);p.at(-3.1,1.3,0,0.3);for(let i=0;i<7;i++)p.add(new p.T.SphereGeometry(0.09,8,6),i%2?0xc8894a:0xd89a58,p.M(-0.18+0.12*(i%4),0.05+0.06*((i/4)|0),-0.08+0.16*(i%2),0,i,0).multiply(new p.T.Matrix4().makeScale(1.4,0.8,0.9)));p.at(-3.9,0.95,0.3);p.sign('SIEGE\nof the old wall\nbring stale bread',0.74,0.46,{y:1.12,z:0.02,ink:'#5a3a1a'});p.pole(1.1,0.02);p.base(0.15);p.solid(0.2,0.2,1);
  p.at(-1.3,1.8,PI/2);/* the machine, its arm swings along u */for(const s of [-1,1]){p.box(s*0.3,0.1,0,0.09,0.1,1.3,C.oak,0,0,0,0.01);p.leg([s*0.3,1.0,0.05],[s*0.3,0.12,0.5],0.06,C.wood);p.leg([s*0.3,1.0,0.05],[s*0.3,0.12,-0.4],0.06,C.wood);for(const z of [-0.5,0.5])p.wheel(s*0.4,0.17,z,0.17,C.dark,C.wood,PI/2,6);}for(const z of [-0.55,0.55])p.box(0,0.12,z,0.6,0.08,0.08,C.oak);p.rod([-0.36,0.98,0.05],[0.36,0.98,0.05],0.03,C.iron);p.solid(0.9,1.4,1.0);p.at(0,0);
  p.part('armq',q=>{q.rod([0,-0.45,0],[0,1.15,0],0.035,C.wood,8,0.028);q.lathe([[0.001,0],[0.09,0.02],[0.13,0.09],[0.12,0.09],[0.001,0.04]],C.dark,12,q.M(0,1.12,0,0,0,0));q.box(0,-0.48,0,0.24,0.26,0.24,C.stone,0,0,0,0.03);});p.parts('brd_',3,(q,i)=>{q.add(new q.T.SphereGeometry(0.095,9,7),i%2?0xc8894a:0xd89a58,q.M(0,0,0).multiply(new q.T.Matrix4().makeScale(1.4,0.85,0.95)));for(let k=0;k<3;k++)q.box(-0.06+k*0.06,0.075,0,0.012,0.008,0.09,0xf0d8a8,0,0.4,0);});p.part('fl2',q=>{q.rod([0,0,0],[0,0.75,0],0.012,C.wood);q.cut([[0,0.75],[0.34,0.7],[0.26,0.62],[0.34,0.52],[0,0.5]],C.blue,0.01);q.cut(q.oval(0.12,0.62,0.045,0.045,12),C.cream,0.016);},[4.0,1.8,1.72,0]);p.part('crumb',q=>{for(let i=0;i<9;i++)q.box(0.25*cos(i*2.4),0.02+0.03*(i%3),0.25*sin(i*2.4),0.035,0.02,0.03,0xe8c890,0,i,0,0.004);});},
tick(c){const a=c.ang??1.15;/* the arm turns on its axle: back is the bowl low, toward the bread */c.armq.set(-1.25,1.8,0.98,PI/2,-a,0);if(c.ld)c.ld.set(-1.25-1.16*sin(a),1.8,0.98+1.16*cos(a)+0.1*cos(a),PI/2);},
*act(c){const {maud,hector,sam,pig1,pig2,brd_,fl2,crumb}=c;maud.at(-2.3,2.7,'r','idle');hector.at(-0.6,2.9,'r','hips');sam.at(-3.1,1.95,[-3.1,1.3],'idle');pig1.at(2.6,3.1,'l');pig2.at(3.1,3.3,'l');brd_.forEach(q=>q.hide());crumb.hide();c.ang=0.2;c.ld=null;let k=0;
  while(!c.over){k++;const b=brd_[k%3];/* down with the arm */yield maud.to(-2.15,2.35,[-1.6,1.8],'dj',1.1);c.snd('creak',c.armq,{vol:0.07,rate:0.8});for(let i=0;i<=14;i++){c.ang=0.2+1.35*i/14;yield 0.05;}sam.act('pat');yield 0.6;b.hold(sam,{f:0.24,y:0.7});sam.act('cartIdle');yield sam.to(-2.85,1.95,[-2.4,1.8],'present',1);b.a=null;c.ld=b;yield 0.6;hector.act('look');yield 0.7;hector.act('up');sam.to([[-3.3,2.6],[-3.0,2.9]],'r','up',1.6);yield 0.9;hector.act('point');maud.act('hang');c.snd('thump',c.armq,{made:1,vol:0.09});
    for(let i=1;i<=5;i++){c.ang=1.55-1.75*i/5;yield 0.03;}c.ld=null;const m=k%4;b.set(-1.1,1.8,2.1);c.par(function*(){for(let i=0;i<8;i++){c.ang=-0.2+0.4*Math.exp(-i*0.4)*cos(i*1.6);yield 0.05;}c.ang=0.1;});c.snd('flap',b,{vol:0.05,rate:1.5});
    if(m===2){/* straight up */yield c.move(b,{u:-0.5,h:7,yaw:8},0.9,{e:'out'});[maud,sam,hector].forEach(a=>a.act('lookUp'));yield 0.5;hector.to(0.1,2.95,b,'lookUp',2);yield c.move(b,{u:0.1,v:2.9,h:1.62,yaw:14},0.95,{e:'in'});c.snd('thump',hector,{made:1,vol:0.05});hector.act('look');yield c.move(b,{u:0.5,v:3.2,h:0.06},0.4,{arc:0.2});hector.act('scratch');[maud,sam].forEach(a=>a.act('laugh'));yield 1.6;}
    else{const hit=m!==1,h=[1.72,1.0,0,0.7][m];yield c.move(b,{u:hit?3.8:1.9,v:hit?1.8:2.2,h:hit?h:0.08,yaw:12},hit?0.8:0.6,{arc:hit?1.4:1.1,e:'l'});c.snd('thump',b,{made:1,vol:0.07});if(m===0){/* the flag! */c.move(fl2,{pitch:-1.4,h:1.6},0.5);b.hide();[maud,sam].forEach(a=>a.act('up'));hector.act('hang');c.snd('cheer',sam,{vol:0.05});yield 1.4;maud.act('hop');yield 1.4;hector.to([[1.8,3.1],[3.3,2.6]],fl2,'hips',1.3);yield hector;yield 0.6;c.move(fl2,{pitch:0,h:1.72},0.5);hector.act('up');yield 0.9;hector.to([[1.8,3.1],[-0.6,2.9]],'r','hips',1.2);}
      else{if(hit){c.move(b,{u:3.2,v:2.4,h:0.07},0.45,{arc:0.2});yield 0.45;}[maud,sam].forEach(a=>a.act(hit?'clap':'hair'));hector.act(hit?'nod':'laugh');yield 1;}
      /* the pigeons are on the wall's side, and on the bread's */if(m!==0){pig1.to(b.u-0.2,b.v+0.15,b,'peck',1.4);pig2.to(b.u+0.25,b.v+0.18,b,'peck',1.4);yield [pig1,pig2];crumb.set(b.u,b.v,0);crumb.k=0.6;for(let i=0;i<5;i++){b.k=1-i*0.18;crumb.k=0.6+i*0.1;yield 0.5;}b.hide();yield 1.6;crumb.hide();pig1.to(2.6,3.1,'l','idle');pig2.to(3.1,3.3,'l','idle');}}
    b.hide();maud.act('hips');hector.act('talk');yield 1.4;maud.to(-2.3,2.7,'r','idle');sam.to(-3.1,1.95,[-3.1,1.3],'idle');yield [maud,sam];yield 0.8;}},
last:['maud','The wall has won again. Same time tomorrow, and somebody bring a rye.'],
say:`
maud> There was a real wall here, round the whole town. They took it down between 1804 and 1817. We feel that somebody should've tried bread first.
maud> I study engineering. This is my thesis. My supervisor asked for a graph and I sent him a loaf.
maud> It's a counterweight. The heavy end drops and the light end finds out what it can do. I had a friend like that.
maud> The bakery gives us what they couldn't sell. The pigeons take it from there. Nothing's wasted but our dignity.
maud> You stand behind it. Beside it. Not in front. Good girl, she knows more than the students.
hector> I defend the wall. It's an ungrateful post.
hector> I got a bun on the head yesterday, straight down from heaven, sesame side first.
hector> I'm a history teacher. In class they ask me if it'll be on the test. Here they ask me if I'm ducking.
hector> A wall's only good until everyone on both sides would rather have a street. Then you've got this street.
sam> I'm the bread loader. You need clean hands.
sam> We hit the flag! I was the one who picked that loaf! I could tell that it was a good one!
sam> The wall's made of boxes, I painted it. I don't like it when we hit it, but I like it when we nearly hit it.
pig1> We've been on this lane longer than either of them. We don't take sides. We take the crust.
pig2> Every afternoon the sky opens and there's brioche. And they ask us if we believe in anything.`,
two:[`hector> You'll never take this wall!
maud> We've got rye!
hector> How much rye?
maud> Two days old.
hector> God help us.`,
`sam> Can I pull the rope?
maud> Are you eight?
sam> Nearly. In a year.
maud> Stand here and shout. That's what makes it work.`,
`pig1> Is that one ours?
pig2> It's in the air.
pig1> And now?
pig2> Now it's ours.`]},
};
