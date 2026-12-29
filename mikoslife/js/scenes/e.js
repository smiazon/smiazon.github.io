// js/scenes/e.js: ten scenes of js/scenes.js (index.js says where)
import {C} from './kit.js';
const PI=Math.PI,TAU=PI*2,abs=Math.abs,sin=Math.sin,cos=Math.cos;
export default {

/* ---------------------------------------------------------------- Rue Jeanne-Mance: the hospital for bears */
teddies:{cast:{doc:['casual',0xf5f2ea,0x3a4a6a,{s:0.68}],nurse:['casual',0x8fbbd4,0x3a4a6a,{s:0.64}],pim:['casual',0xe2a63c,0x3a3a44,{s:0.6}],bert:['man',0x4a4a56,0x2a2e3a,{n:7272}]},
set(p){p.at(-0.7,1.3);p.crate(0.95,0.42,0.52,C.wood);p.at(-0.7,1.3,0,0.42);p.box(0,0.04,0,0.95,0.07,0.52,C.white,0,0,0,0.03);p.box(-0.34,0.1,0,0.2,0.07,0.3,C.sky,0,0,0,0.03);p.box(0.2,0.085,0,0.5,0.03,0.54,C.red,0,0,0,0.012);p.at(-0.7,1.3);p.solid(0.98,0.54,0.6);p.at(-2.1,0.95,0.2);p.sign('BEAR HOSPITAL\nopen until\nthey are better',0.72,0.5,{y:1.1,z:0.03,ink:'#b0362a'});for(const s of [-1,1])p.rod([s*0.32,0,0],[s*0.32,1.12,0],0.018,C.wood);p.solid(0.72,0.16,1);
  p.at(0.75,0.85);p.crate(0.5,0.4,0.34,C.oak);p.solid(0.5,0.34,0.5);p.at(0.75,0.85,0,0.4);for(let i=0;i<3;i++)p.cyl(-0.15+i*0.12,0,0,0.035,0.06,C.white,12);p.bottle(0.17,0,0,C.red,0.6);p.at(1.9,0.9,-0.15);p.bench(1.3,C.green);p.at(1.55,0.9,-0.15,0.47);p.teddy(0x8a6a4a,0.8);p.box(0,0.24,0.02,0.16,0.035,0.13,C.white,0,0,0.2,0.01);p.at(2.2,0.9,-0.15,0.47);p.teddy(C.pink,0.75);p.box(0.09,0.08,0.05,0.05,0.09,0.06,C.white,0.3,0,0.4,0.01);
  p.at(0,0);p.part('bear1',q=>q.teddy(0xc79a5a,1.0));p.part('bear2',q=>{q.teddy(0x9a7048,1.15);q.box(-0.03,0.33,0.075,0.035,0.012,0.02,C.dark,0,0,0.6,0.003);q.box(0.02,0.14,0.105,0.07,0.07,0.012,C.moss,0,0,0.2,0.004);});p.part('wrap',q=>{q.ring(0,0.3,0,0.082,0.02,C.white,PI/2-0.25,0,16,6);q.box(0,0.33,0.085,0.045,0.016,0.012,C.red);q.box(0,0.33,0.086,0.016,0.045,0.012,C.red);});p.part('steth',q=>{q.tube([[0,0.1,0],[0.05,0,0.05],[0.02,-0.12,0.1],[0,-0.1,0.2]],0.008,C.black,5);q.add(new q.T.CylinderGeometry(0.03,0.03,0.015,12).rotateX(PI/2),C.steel,q.M(0,-0.1,0.2));});},
*act(c){const {doc,nurse,pim,bert,bear1,bear2,wrap,steth}=c;doc.at(-0.55,0.75,'o','idle');nurse.at(-1.45,1.5,'r','idle');pim.at(1.0,2.6,'l','idle');bert.at(2.3,2.9,'l','look');bear1.hold(pim,{f:0.2,y:0.72});bear2.hide();wrap.hide();steth.hold(doc,{f:0.12,y:0.85});let k=0;
  while(!c.over){k++;const a=k%2?pim:bert,b=k%2?bear1:bear2;nurse.act('callOut');yield 1.2;if(a===bert){bert.act('look');yield 1;bert.act('scratch');yield 1;b.hold(bert,{f:0.22,y:0.68});yield 1;}yield a.to(-0.5,2.25,'i','cartIdle',0.8);b.hold(a,{f:0.3,y:a===pim?0.8:0.72});yield 0.8;b.set(-0.75,1.4,0.6);b.a=null;c.stop(b);b.set(a.uv()[0],1.9,0.75,0);yield c.move(b,{u:-0.78,v:1.3,h:0.5,pitch:-1.35},0.7,{arc:0.1});a.act('watch');doc.act('scoop');steth.hold(doc,{f:0.32,y:0.72});yield 1.6;doc.act('cartIdle');yield 1.6;doc.act('nod');nurse.act('mapH');yield 1.4;a.act('hair');nurse.act('wipe');yield 0.6;
    wrap.set(-1.3,1.45,0.75);yield c.move(wrap,{u:-0.78,v:1.3,h:0.5,pitch:-1.35},0.6,{arc:0.2});for(let i=0;i<6;i++){wrap.yaw+=1.05;yield 0.25;}nurse.act('clap');doc.act('up');steth.hold(doc,{f:0.12,y:0.85});c.move(b,{pitch:0,h:0.52},0.7);yield c.move(wrap,{pitch:0,h:0.52,yaw:0},0.7);yield 0.9;c.snd('love',b,{vol:0.05,range:10});b.hold(a,{f:0.2,y:a===pim?0.72:0.92});wrap.hold(a,{f:0.2,y:a===pim?0.72:0.92});a.act('dj');yield 1.6;a.act('laugh');yield 1.2;doc.act('point');yield 1.3;
    if(a===bert){bert.act('bow');yield 1.2;yield bert.to([[0.6,2.9],[2.3,2.9]],'l','idle',0.9);yield 0.8;b.hide();}else{yield pim.to([[0.2,2.7],[1.0,2.6]],'l','dance2',1.1);}wrap.hide();yield 1;}},
last:['doc','Visiting hours are over. All the bears are asleep. You can tell because they are lying down.'],
say:`
doc> He's got a loose ear and a broken heart. I can do the ear.
doc> I listen here and I can hear stuffing. That's normal.
doc> I'm going to be a real doctor when I'm nine.
doc> Are you a patient or are you staff? You've got a nurse's face.
nurse> We don't say it won't hurt. We say, I'm holding your paw.
nurse> The bandage is a sock. Don't tell the bears.
nurse> We lost a rabbit on Sunday. Then we found him under the bench.
pim> He fell out of the car and he didn't cry, so I did it for him.
pim> His name's Monsieur. He's a hundred. He's four.
pim> I'm in the waiting bit. It's the longest bit. Will you wait with me?
bert> I'm fifty two. I'm here for a friend.
bert> He's been in a box since my mother moved. I saw the sign, and I went home and got him. I walked past twice.
bert> The first nurse in this town got off a boat in 1642 and built a hospital when there were barely fifty people. These two would've got on with her.
bert> They asked me what happened to him, and I said I grew up. The little one wrote that down.`,
two:[`doc> When did it start?
bert> 1981.
doc> Does it hurt when I do this?
bert> A bit, yes.
doc> I meant the bear.`,
`nurse> Name?
pim> Monsieur.
nurse> Is he allergic to anything?
pim> The washing machine.`,
`bert> How much is that, doctor?
doc> You've got to hug him every day for a week.
bert> And after that?
doc> Then you'll be used to it.`]},

/* ---------------------------------------------------------------- Rue Le Royer Ouest: nine hundred and ninety nine pieces */
jigsaw:{cast:{gisele:['woman',0xa893c8,0x3a3a44,{n:9611}],hal:['man',0xc8503a,0x3a3a44],bean:['casual',0x2f7f80,0x3a4a6a,{s:0.64}],tall:['suit',0x4a4a56,0x2a2e3a]},
set(p){p.at(-0.4,2.0);p.box(0,0.035,0,2.62,0.074,1.82,C.oak,0,0,0,0.01);p.at(-0.4,2.0,0,0.075);const n=6,m=4,s=0.4,col=(i,j)=>{const d=Math.hypot(i-3.6,j-0.9);if(d<0.95)return C.gold;if(j<2)return j?0x9fc8dc:0x8fbbd4;if(i===1&&j===2||i===2&&j===2)return C.red;if(j===3)return (i%2)?C.teal:0x3a8f90;return 0x5f9fc4;};c_pz(p,n,m,s,col);
  p.at(-2.5,1.3,0.4);p.box(0,0.06,0,0.6,0.12,0.44,C.red,0,0,0,0.01);p.box(0.12,0.09,0.36,0.6,0.02,0.44,C.red,0.1,0.3,0,0.006);p.box(0.12,0.103,0.36,0.52,0.004,0.36,C.sky,0.1,0.3,0);p.solid(0.6,0.44,0.14);p.at(2.2,1.0,-0.2);p.bench(1.2,C.wood);p.at(2.55,1.0,-0.2,0.47);p.lathe([[0.001,0],[0.05,0],[0.055,0.2],[0.03,0.22],[0.001,0.22]],C.teal,12);p.mug(-0.14,0,0.05,C.cream);p.at(0,0);p.parts('pc',5,(q,i)=>piece(q,0.4,[C.gold,C.red,0x3a8f90,0x9fc8dc,C.gold][i]));},
*act(c){const {gisele,hal,bean,tall,pc}=c;const at=(i,j)=>[-0.4+(i-2.5)*0.4,2.0+(j-1.5)*0.4],S=[[4,1],[2,2],[0,3],[1,0],[3,1]];const pile=[[-2.3,2.3],[-2.6,2.7],[-1.95,2.8],[1.35,3.1],[0,0]];const scatter=()=>pc.forEach((q,i)=>{q.set(...pile[i],0.05,i*1.3);if(i===4)q.hide();});scatter();gisele.at(-0.6,3.1,'i','idle');hal.at(-1.9,1.6,'r','watch');bean.at(1.3,2.4,'l','watch');tall.at(3.2,2.7,'l','call');
  while(!c.over){for(let i=0;i<4;i++){const a=[gisele,hal,bean,gisele][i],[u,v]=pile[i],[x,y]=at(...S[i]);yield a.to(u+(i===3?0:0.35),v+0.35,[u,v],'pat',1.2);yield 0.5;pc[i].hold(a,{f:0.3,y:0.72,pitch:0.5});a.act('mapH');yield 1;const sd=y>2?0.5:-0.55;yield a.to(x,Math.max(1.0,Math.min(3.2,2.0+(y>2?1.15:-1.05))),[x,y],'cartIdle',1.1);a.act('pat');pc[i].set(x,y+sd*0.4,0.3,i);yield c.move(pc[i],{u:x,v:y,h:0.08,yaw:0},0.45);c.snd('clack',pc[i],{vol:0.06,range:10,rate:1.4});yield 0.6;a.act(['nod','up','hop','clap'][i]);yield 1.2;}
    /* and the last one? */[gisele,hal,bean].forEach(q=>q.act('scratch'));yield 1.8;hal.act('hips');gisele.act('shrug');bean.to(1.7,1.6,[2.2,1.0],'pat',1.7);yield bean;yield 0.8;bean.act('shrug');hal.to(-2.2,1.9,[-2.5,1.3],'pat');yield hal;yield 1;hal.act('shrug');
    /* a gentleman walks by on the telephone, with a piece of the sun on his shoe */tall.act('call');yield 0.6;tall.to([[1.9,3.0],[1.0,3.35]],'l','call',0.8);const P=pc[4];P.k=1;c.par(function*(){while(c.stk){const [u,v]=tall.uv();P.u=u;P.v=v;P.h=0.05;P.yaw=1.57;yield 0;yield 0.02;}});c.stk=1;P.set(...tall.uv(),0.05,1.57);yield tall;yield 0.5;bean.to(1.3,2.75,tall,'point',2);yield bean;c.stk=0;yield 0.7;gisele.turn(tall);gisele.act('point');hal.turn(tall);yield 1.4;tall.act('look');yield 1;tall.act('yogaT');yield 1;P.hold(tall,{f:0.3,y:0.7,pitch:0.5});tall.act('bow');yield 1.4;yield tall.to(at(...S[4])[0]+0.05,3.2,'i','cartIdle',0.9);tall.act('pat');const [x,y]=at(...S[4]);P.set(x,2.8,0.35,1);yield c.move(P,{u:x,v:y,h:0.08,yaw:0},0.6);c.snd('clack',P,{vol:0.07,range:10,rate:1.2});c.snd('cheer',bean,{vol:0.05});[gisele,hal,bean].forEach(q=>q.act('up'));tall.act('clap');yield 2.4;gisele.act('photo');yield 2;gisele.act('hair');yield 1;hal.act('laugh');
    /* again */yield 1;pc.forEach((q,i)=>{if(i<4)c.move(q,{u:pile[i][0],v:pile[i][1],yaw:i*1.3},0.7+0.1*i,{arc:0.3});else q.hide();});c.snd('scratch',hal,{made:1,vol:0.05});tall.to([[2.2,3.2],[3.2,2.7]],'l','call');bean.to(1.3,2.4,'l','watch');yield 1.6;}},
last:['gisele','Leave it out. Somebody will come by in the night and look at the sun.'],
say:`
gisele> There's always one missing. I've got forty two puzzles at home and forty two holes.
gisele> The edges first. Then the sky. Then you ring your sister and complain about the sky.
gisele> My husband hid a piece of every puzzle so he could be the one to finish it. I found the tin last winter. All of them. I'm doing them again, one a week.
gisele> You can't force it. If it needs a hammer it isn't the piece.
gisele> Check under your paws for me, treasure. No? Thank you. You were very thorough.
hal> I came out to ask her to move it. I've done the whole of the boat.
hal> Look at that one. All blue. You'd say it's no use to anyone. And then it's the only one that goes there.
hal> I live over there, she lives across, and we'd never said a word. It turns out that she's good at corners and I'm good at sea.
bean> They made me the eyes, because I'm nearest the floor.
bean> I sat on the sun once.
bean> When we find it I want to be the one who says found it. I've been practising. Found it!
tall> I'd had it stuck to my shoe since McGill Street. I thought I was walking oddly because of my life.
tall> I was on the phone about something urgent. I've just realised that I hung up.
tall> The man they named this street for planned a whole city that he'd never set eyes on. He'd have liked a puzzle, I think. Start with the picture on the box.`,
two:[`hal> Is this sky or sea?
gisele> Does it matter?
hal> It matters to the boat.
gisele> Then it's sea.`,
`bean> What if it never turns up?
gisele> Then we'll all remember where it goes.
bean> Is that good enough?
gisele> It has been so far.`,
`tall> I'm so sorry. How long were you looking?
gisele> Since breakfast.
tall> You must hate me.
gisele> Sit down. You're the best part of it.`]},

/* ---------------------------------------------------------------- Le Royer: slow, slow, quick, quick, sorry */
dancing:{cast:{ines:['dress',0xc8503a,0x26242b],omar:['man',0x3a66a4,0x3a3a44],jo:['casual',0xe2a63c,0x3a3a44],pete:['suit',0x6a5a4a,0x3a3a44,{n:7474}]},
set(p){const foot=(u,v,yw,col)=>{p.at(u,v,yw);p.slab(0,0.035,0.085,0.15,col,0.016);p.flat(0,0.115,0.046,col,0.016,12);p.flat(0,-0.075,0.036,col,0.016,12);};const L=[[-1.5,3.3],[-1.0,2.9],[-0.45,2.6],[-0.1,2.9],[0.45,2.9],[0.95,2.5],[1.3,2.1],[0.9,1.8],[0.3,1.9],[-0.3,1.7],[-0.9,1.9],[-1.3,2.4]];L.forEach(([u,v],i)=>{const n=L[(i+1)%12],a=Math.atan2(n[0]-u,n[1]-v);foot(u-0.1*cos(a),v+0.1*sin(a),a,C.white);foot(u+0.1*cos(a)+0.07*sin(a),v-0.1*sin(a)+0.07*cos(a),a,C.red);});
  p.at(-2.8,1.0,0.35);p.round(0.28,0.68,C.wood);p.at(-2.8,1.0,0.35,0.68);p.box(0,0.09,0,0.36,0.18,0.3,C.brick,0,0,0,0.01);p.cyl(0,0.18,0,0.14,0.012,C.black,22);p.cyl(0,0.19,0,0.04,0.004,C.red,12);p.tube([[0.1,0.2,-0.1],[0.12,0.34,-0.12],[0.02,0.42,-0.1]],0.018,C.gold,7);p.lathe([[0.018,0],[0.04,0.08],[0.1,0.17],[0.19,0.22],[0.18,0.225],[0.001,0.1]],C.gold,20,p.M(0.02,0.42,-0.1,1.0,0,0));p.at(2.9,1.0,-0.4);p.sign('DANCE\nLESSONS\n(we also fall)',0.56,0.5,{y:0.95,z:0.02,ink:'#8a2f22'});p.leg([-0.24,0.92,0],[-0.27,0,0.06],0.028,C.dark);p.leg([0.24,0.92,0],[0.27,0,0.06],0.028,C.dark);p.leg([0,0.9,-0.02],[0,0,-0.28],0.026,C.dark);p.solid(0.56,0.3,0.9);p.at(0,0);p.part('sho',q=>{q.box(0,0.03,0.02,0.09,0.05,0.24,C.dark,0,0,0,0.02);q.box(0,0.07,-0.05,0.085,0.06,0.1,C.dark,0,0,0,0.02);});},
*act(c){const {ines,omar,jo,pete,sho}=c;const L=[[-1.5,3.3],[-1.0,2.9],[-0.45,2.6],[-0.1,2.9],[0.45,2.9],[0.95,2.5],[1.3,2.1],[0.9,1.8],[0.3,1.9],[-0.3,1.7],[-0.9,1.9],[-1.3,2.4]];ines.at(-0.2,0.95,'o','clap');omar.at(-1.5,3.3,'r','idle');jo.at(2.4,2.6,'l','idle');pete.at(-2.6,2.6,'r','hips');sho.hide();let k=0;const S=[1.0,1.0,0.5,0.5];
  while(!c.over){const a=[omar,pete,jo][k%3];k++;yield a.to(...L[0],L[1],'idle',1.1);ines.act('clap');yield 1;for(let i=1;i<=6;i++){const [u,v]=L[i],b=S[i%4];a.to(u,v,L[(i+1)%12],'idle',0.55/b*0.75);yield b;a.act(i%2?'dance':'dance3');}
    /* the tangle */ines.act('hair');a.act('yogaT');yield 0.9;a.turn('i');a.act('scratch');yield 1.1;ines.act('laugh');if(a===pete){sho.set(a.uv()[0],a.uv()[1],0.3,1);c.move(sho,{u:2.3,v:3.3,h:0,yaw:5,pitch:0},0.7,{arc:0.8});a.act('up');yield 1.2;a.act('hips');}else a.act('laugh');yield 1.2;
    /* she shows how: two together, all the way round */const [u,v]=a.uv();yield ines.to([[Math.max(-1.6,u-0.8),1.05],[u,v-0.55]],a,'dj',1.2);a.turn(ines);a.act('dj');yield 0.8;c.snd('accordion',c.ines,{vol:0.05,range:18});let g=Math.atan2(v-2.45,u);for(let i=0;i<64;i++){g+=0.1;const r=1.15,x=cos(g)*r*1.15,y=2.45+sin(g)*r*0.75,w=i*0.19;ines.slide(x+0.24*sin(w),y+0.24*cos(w));a.slide(x-0.24*sin(w),y-0.24*cos(w));ines.yaw=c.yaw+w+PI;a.yaw=c.yaw+w;if(i%16===0){ines.act('dj');a.act(i%32?'dj':'dance3');}yield 0.085;}
    ines.face=a.face=null;a.act('bow');ines.act('bow');yield 1.5;if(a===pete){pete.to(2.0,3.2,sho,'pat',1);yield pete;sho.hide();yield 0.8;}[omar,pete,jo].forEach(q=>q!==a&&q.act('clap'));ines.to(-0.2,0.95,'o','clap');a.to([omar,pete,jo].indexOf(a)===0?-2.2:a===pete?-2.6:2.4,a===omar?3.6:2.6,[0,2.4],'hips');yield [ines,a];}},
last:['ines','And stop. Lovely. Nobody look down now, you know where your feet are.'],
say:`
ines> The white ones are yours. The red ones are everyone else's. That's the only rule.
ines> Slow, slow, quick, quick. It's how you'd cross a room to somebody that you like.
ines> I danced in halls all over the world, and I tell you, the best floor there is is a street where nobody asked you to.
ines> He stepped on me eleven times today. Yesterday it was thirty. That's love, that is, that's arithmetic.
ines> Four legs, you lucky thing. You could be your own partner.
omar> My daughter's getting married in June. I've got nine weeks and two feet.
omar> I count under my breath. My wife thinks I'm praying. I am, a bit.
omar> The trick's to look up. When you look down there's only your feet, and you know that story.
jo> I came with a friend, and the friend didn't come.
jo> I've been told I'm too stiff. Then she put a hand on my back and something went, like ice does.
jo> I got all the way round once without thinking. I'd like to live like that.
pete> My shoe leaves before I do.
pete> We used to go every Friday, Lorraine and me. I never learned. I just held on to her. So now I'm learning.
pete> The painted feet don't wash off. I come by in the mornings when it's empty and I do them on my own.`,
two:[`ines> What was that?
omar> The bit in the middle.
ines> There is no bit in the middle.
omar> I put one in.`,
`pete> Do I lead or do you?
ines> You lead.
pete> Where?
ines> That's the question, isn't it?`,
`jo> Sorry. Sorry. Sorry.
ines> Say it with your hips.
jo> Say sorry with my hips?
ines> It's much more convincing.`]},

/* ---------------------------------------------------------------- Rue Marie-Morin: the news, with a wooden spoon */
reporter:{cast:{gigi:['casual',0xc8503a,0x3a4a6a,{s:0.68}],cam:['casual',0x3a66a4,0x2a2e3a,{s:0.7}],baker:['man',0xf5f2ea,0x3a3a44,{n:8118}],lady:['business',0x2f7f80,0x2a2e3a]},
set(p){p.at(0,0.95);/* the studio: a cardboard front with a window cut in it */p.box(0,0.9,0,2.4,1.8,0.03,0xa8d0dc);p.box(0,0.16,0.012,2.4,0.32,0.03,0x5f9fc4);for(const [x,w,h,cl] of [[-1.02,0.3,0.62,C.brick],[-0.72,0.26,0.86,C.cream],[-0.42,0.3,0.5,C.mus],[-0.1,0.24,0.72,C.brick],[0.2,0.32,0.56,C.cream],[0.56,0.3,0.94,C.mus],[0.9,0.34,0.66,C.brick]]){p.box(x,0.3+h/2,0.022,w,h,0.02,cl);for(let i=0;i<3;i++)for(let j=0;j<2;j++)if(0.45+i*0.2<0.2+h)p.box(x-0.06+j*0.12,0.45+i*0.2,0.034,0.055,0.09,0.006,C.dark);}p.cut([[0.44,1.23],[0.56,1.38],[0.68,1.23]],C.dark,0.014,p.M(0,0,0.03));p.add(new p.T.CylinderGeometry(0.13,0.13,0.012,24).rotateX(PI/2),C.gold,p.M(-0.85,1.42,0.022));for(const s of [-1,1])p.leg([s*1.1,1.3,-0.02],[s*1.15,0,-0.6],0.03,C.wood);p.box(0,1.95,0.0,1.3,0.4,0.03,C.red);p.sign('CHANNEL 7\nAND A HALF',1.2,0.36,{y:1.95,z:0.02,ink:'#fff7e8',bg:'#b0362a'});for(let i=0;i<5;i++)p.cut([[0,0.09],[0.026,0.028],[0.09,0.028],[0.04,-0.012],[0.057,-0.075],[0,-0.036],[-0.057,-0.075],[-0.04,-0.012],[-0.09,0.028],[-0.026,0.028]],C.gold,0.006,p.M(0.1+(i*0.37)%1.0,1.38+0.12*(i%3),0.024));p.solid(2.5,0.3,1.8);p.at(2.4,1.2,-0.3);p.crate(0.44,0.4,0.4,C.wood);p.solid(0.44,0.4,0.4);
  p.at(0,0);p.part('spoon',q=>{q.rod([0,-0.16,0],[0,0.1,0],0.013,C.oak);q.sph(0,0.14,0,0.042,C.oak,9,7,1.35);q.box(0,-0.02,0,0.075,0.055,0.03,C.red,0,0,0,0.006);});p.part('tvc',q=>{q.box(0,0,0,0.2,0.2,0.32,0xc79a66,0,0,0,0.006);q.add(new q.T.CylinderGeometry(0.06,0.07,0.12,14).rotateX(PI/2),C.black,q.M(0,0,0.21));for(const z of [-0.07,0.09]){q.add(new q.T.CylinderGeometry(0.075,0.075,0.05,16).rotateZ(PI/2),C.dark,q.M(0,0.16,z));}q.sph(0.08,0.06,0.17,0.016,C.red,6,5);});},
*act(c){const {gigi,cam,baker,lady,spoon,tvc}=c;cam.at(0.5,3.4,'i','cartIdle');tvc.hold(cam,{f:0.18,r:0.12,y:1.1});gigi.at(-0.3,1.7,'o','idle');baker.at(-3.4,2.6,'r','idle');lady.at(3.4,2.7,'l','idle');spoon.hold(gigi,{f:0.26,r:0.05,y:0.9});let k=0;const me=()=>spoon.hold(gigi,{f:0.2,r:0.04,y:0.92}),you=(a)=>spoon.hold(gigi,{f:0.5,r:0.0,y:a&&!a.kid?1.3:0.95,pitch:0.5});
  while(!c.over){k++;me();yield gigi.to(-0.2,1.75,'o','idle');cam.turn(gigi);cam.act('thumb');yield 0.9;cam.act('cartIdle');gigi.act('talk');yield 3;gigi.act('point');yield 1.2;
    if(c.miko(0,3,5)){/* a member of the public */const f='m';gigi.turn(f);cam.turn(f);gigi.act('cartIdle');gigi.say(c.pick(['And you, madam? In your own words, or in no words.','We are live with a dog. Madam, how do you feel about the pigeons?','This lady saw everything. She has a nose. Go ahead.']));yield 0.8;you(null);yield 3.4;gigi.act('nod');yield 1.2;me();gigi.turn('o');cam.turn(gigi);gigi.act('talk2');yield 2;}
    const a=k%2?baker:lady,s=k%2?-1:1;a.to([[s*1.6,2.4],[s*0.75,2.35]],null,'idle',0.95);yield a;a.turn('o');gigi.to(s*0.05,2.0,a,'cartIdle',1.4);cam.turn(a);yield gigi;gigi.act('talk');yield 1.8;you(a);gigi.act('cartIdle');a.turn(gigi);a.act('look');yield 0.8;a.act('talk');yield 3;me();gigi.act('nod');yield 0.7;gigi.act('talk2');yield 1.6;you(a);gigi.act('cartIdle');a.act(k%2?'hair':'laugh');yield 1.8;a.act('talk2');yield 2;a.act('wave');a.turn('o');yield 1.4;
    /* and cut */cam.act('hop');me();yield 0.8;gigi.act('bow');a.to([[s*1.7,2.6],[s*3.4,2.65]],[0,2],'idle');yield 1.4;cam.act('scratch');tvc.hold(cam,{f:0.18,r:0.12,y:0.95,roll:0.4});gigi.to(0.3,2.6,cam,'laugh',1.6);yield gigi;yield 1.8;tvc.hold(cam,{f:0.18,r:0.12,y:1.1});cam.act('cartIdle');}},
last:['gigi','That was the news. Nothing bad happened. Good night.'],
say:`
gigi> Good evening, this is the news. A man dropped a cake and somebody helped him. More after this.
gigi> We only do true things. That's why it's short.
gigi> The spoon's off. You can speak freely. No, now it's on.
gigi> I asked a policeman what he's afraid of and he said the dentist. That's called a scoop.
gigi> Do you have a comment? You looked like you had one.
cam> I'm filming with my real eye and I'm remembering it with the other one.
cam> The batteries are in my head.
cam> She does the talking because I get stuck on my words. But I've never got stuck behind the camera.
baker> Nobody's asked me anything in months. They ask for bread. She asked me what I dream about, and I told her, on television.
baker> I said hello to my mother. The boy said they'll be sending it to heaven on Thursday.
baker> I've been on the real news once. It was a flood. This was much better researched.
lady> She asked, are you happy, yes or no, we've only got a minute. I'm still standing here.
lady> Sister Marie Morin wrote down everything that happened in the hospital, from 1697 on. That's who the street's called after. So the kid's got the right address.
lady> I work in communications. I don't think I've communicated anything all year. Then a child held up a spoon.`,
two:[`cam> We're rolling.
gigi> What's the story?
cam> You had it.
gigi> Then here's the weather.`,
`gigi> Sir, what's the best bread?
baker> The one that's still warm.
gigi> And the worst?
baker> The one you eat standing up on your own.
gigi> Back to you, Cam.`,
`lady> How many people watch this?
gigi> Two. And the dog.
lady> That's a very loyal audience.
gigi> We think so.`]},

/* ---------------------------------------------------------------- Rue du Square Victoria: bubbles as big as a person */
bubbles:{cast:{arlo:['man',0x8fbbd4,0x3a3a44,{hat:'cowboy'}],peg:['casual',0xe59aa8,0x3a4a6a,{s:0.62}],tim:['casual',0xe2a63c,0x2a2e3a,{s:0.68}],vic:['suit',0x3a3a44,0x2a2e3a]},
set(p){p.at(-3.2,1.6);p.bucket(C.red,0xd8ecf4,0.36);p.solid(0.3,0.3,0.4);p.at(-3.9,1.2,0.3);p.crate(0.44,0.3,0.34,C.wood);p.solid(0.44,0.34,0.3);p.at(-3.9,1.2,0.3,0.3);p.bottle(0,0,0,C.sky,1.1);p.bottle(0.12,0,0.05,C.pink,0.9);p.at(3.9,1.0,-0.3);p.sign('SOAP AND AIR\nfree',0.56,0.32,{y:1.0,z:0.02,ink:'#2a5a7a'});p.pole(0.98,0.018);p.base(0.14);p.solid(0.2,0.2,0.9);
  p.at(0,0);p.parts('stk',2,q=>{q.rod([0,0,0],[0,1.05,0],0.015,C.wood);q.sph(0,1.06,0,0.022,C.red,7,5);});p.parts('cd',2,q=>q.cord(0.008,C.cream));const bub=(q,r,i)=>{q.e=-0.12;const H=[0x1878d8,0xd83088,0x20a058,0xf0a010];q.ring(0,0,0,r,0.006+r*0.022,H[i%4],0,0,44,6);q.ring(0,0,0,r*0.945,0.004+r*0.016,H[(i+1)%4],0,0,40,5);q.ring(0,0,0,r*0.9,0.003+r*0.01,H[(i+2)%4],0,0,36,5);q.ring(0,0,0,r*0.72,0.006+r*0.03,0xffffff,0,0,14,6,0.9);q.sph(-r*0.42,-r*0.5,0,r*0.05,0xffffff,8,6);q.sph(r*0.12,r*0.72,0,r*0.035,0xffffff,7,5);q.e=0;};p.parts('big',3,(q,i)=>bub(q,0.55,i),null,{bb:1});p.parts('sm',8,(q,i)=>bub(q,0.13+0.03*(i%3),i),null,{bb:1});p.part('drops',q=>{q.e=-0.12;for(let i=0;i<10;i++){const a=i*TAU/10;q.sph(cos(a)*0.4,sin(a)*0.4,0,0.018,0x58a8f0,5,4);}q.e=0;},null,{bb:1});},
tick(c,dt){const a=c.arlo,o=c.op||0,t=c.t;c.stk.forEach((s,i)=>s.hold(a,{f:0.42,r:(i?1:-1)*(0.12+0.4*o),y:0.95+0.25*o,pitch:0.45,roll:(i?-1:1)*0.25*o}));const E=i=>{const s=c.stk[i];return [s,i];};/* the wet string between the sticks: a straight one and a hanging one */const f=(i,h)=>{const g=a.yaw,s=a.o.s||1,r=(i?1:-1)*(0.12+0.4*o);return [a,0.95+0.25*o+h,0.42+0.46*h/0.95,r];};c.cd[0].between(f(0,0.95),f(1,0.95));c.cd[1].between(f(0,0.55),f(1,0.55));c.cd[1].k=c.cd[0].k=1;c.big.forEach((q,i)=>{if(q.k>0&&q.fly){q.u+=q.fly[0]*dt;q.v+=q.fly[1]*dt;q.h=Math.max(0.75,q.h+(0.07*sin(t*1.3+i)+q.fly[2])*dt);q.roll=0.2*sin(t*0.8+i);if(q.grow<1){q.grow=Math.min(1,q.grow+dt*0.8);}q.k=q.grow*(1+0.05*sin(t*5+i));}});c.sm.forEach((q,i)=>{if(q.k>0&&q.fly){q.u+=q.fly[0]*dt;q.v+=q.fly[1]*dt;q.h+=q.fly[2]*dt;q.life-=dt;if(q.life<0)q.k=0;}});},
*act(c){const {arlo,peg,tim,vic,big,sm,drops}=c;arlo.at(-2.4,2.3,'r','cartIdle');peg.at(0.6,2.6,'l','watch');tim.at(1.8,3.2,'l','idle');vic.at(6,3.8,'l');big.forEach(q=>q.hide());sm.forEach(q=>q.hide());drops.hide();c.op=0;let k=0;const pop=function*(q){q.k=0;q.fly=null;drops.set(q.u,q.v,q.h);drops.k=0.8;c.snd('drip',q,{vol:0.06,rate:1.5});c.move(drops,{k:1.7,h:q.h-0.15},0.25);yield 0.26;drops.hide();};
  while(!c.over){k++;yield arlo.to(-3.0,2.05,[-3.2,1.6],'scoop');c.op=0;yield 1.1;yield arlo.to(-2.4,2.3,'r','cartIdle');arlo.act('up');for(let i=0;i<8;i++){c.op=i/7;yield 0.09;}
    if(k%3===0){/* a cloud of little ones */for(let i=0;i<8;i++){const q=sm[i];q.set(-1.8,2.3+0.2*sin(i*2),1.5+0.1*cos(i*3));q.fly=[0.6+0.25*(i%4),0.2*sin(i*2.3),0.1+0.05*(i%3)];q.life=3.5+0.5*(i%4);yield 0.2;}peg.act('up');tim.act('hop');yield 3;}
    else{const q=big[k%3];q.set(-1.65,2.3,1.35);q.grow=0.15;q.k=0.15;q.fly=[0.42,0.03,0.03];for(let j=0;j<4;j++){const s=sm[j+(k%2)*4];s.set(-1.8,2.3,1.2);s.fly=[0.5+0.3*j,0.25*sin(j*2.3+k),0.12+0.06*j];s.life=4+0.6*j;yield 0.2;}for(let i=7;i>=0;i--){c.op=i/7;yield 0.06;}arlo.act('watch');peg.act('up');tim.to(1.2,2.9,q,'up',1.8);yield 1.6;
      if(k%3===1){/* the banker walks into it */vic.at(5.6,2.6,'l');vic.al=0;vic.alT=1;vic.to(1.5,2.35,'l','idle',1.0,'walk');yield ()=>vic.uv()[0]-q.u<0.75;yield* pop(q);vic.act('look');yield 0.8;vic.act('wipe');peg.act('laugh');tim.act('laugh');arlo.act('hair');yield 1.6;vic.act('laugh');yield 1.4;vic.act('up');yield 1.4;vic.to([[2.2,3.4],[6.4,3.6]],null,'idle',1);yield ()=>vic.uv()[0]>4.6;vic.alT=0;}
      else{for(let i=0;i<4;i++){yield peg.to(q.u+0.75,q.v+0.45,q,i%2?'hop':'up',2);yield 0.35;}yield ()=>q.u>1.9;peg.act('throw');yield* pop(q);peg.act('laugh');tim.act('hips');yield 1.6;}}
    c.op=0;arlo.act('cartIdle');peg.to(0.6,2.6,'l','watch');tim.to(1.8,3.2,'l','idle');yield 1;}},
last:['arlo','Bucket is empty. The last one went over the roof. I like to think it is still going.'],
say:`
arlo> Two sticks, some string, washing up soap. People come out of that tower looking grey and they go back in with their sleeves wet.
arlo> It lasts six seconds and nobody ever asks for their money back.
arlo> A child cried when it popped. I said, watch, I've got another. She said, but not that one. She's right. I still think about it.
arlo> You want a bit of damp in the air. The day after rain's the best. So I'm the only man in town who's fond of puddles.
arlo> There was a hay market here once. Horses everywhere. I bet that the horses would've liked these. Nobody ever thinks of the horses.
peg> I got inside one! Nearly! My arm did.
peg> It's got me in it. Upside down. And you. You're very long.
peg> When it pops, it's still in your eyes a bit.
tim> Popping them's rude. I walk next to them until they're finished.
tim> You have to be gentle even with your breathing.
vic> I walked straight into it. In front of clients. I've got soap in my ear and I feel ten years younger.
vic> I haven't looked up from my shoes on this square since 2015. There's a statue there! Did you know there was a statue?
vic> I've gone and bought a bucket. I'm not sure what I'm going to tell my wife. I'll probably just show her.
arlo> Careful with your nose, beauty. They taste of nothing and then they taste of soap.`,
two:[`peg> Bigger!
arlo> That was as big as a cow.
peg> Then do two cows.`,
`tim> Where do they go?
arlo> Some of them pop.
tim> And the others?
arlo> I've never followed one all the way. I'd rather not know.`,
`vic> How much for a go?
arlo> It's free.
vic> What's the catch?
arlo> You'll be late.`]},

/* ---------------------------------------------------------------- Rue Saint-Pierre: seventy one years old, first bicycle */
bikelesson:{cast:{mado:['woman',0xe07c34,0x3a3a44,{n:9611}],cass:['casual',0x3a66a4,0x2a2e3a],gil:['man',0x4a8a5a,0x3a3a44,{n:7878}]},
set(p){p.at(6.9,2.2,-PI/2);for(const [x,y,i] of [[-0.6,0,0],[0,0,1],[0.6,0,2],[-0.3,0.24,3],[0.3,0.24,4]]){p.at(6.9,2.2+x,-PI/2,y);p.box(0,0.12,0,0.6,0.24,0.5,[C.red,C.mus,C.sky,C.green,C.lilac][i],0,0.1*sin(i*3),0,0.08);}p.at(6.9,2.2);p.solid(0.6,1.9,0.4);for(let i=0;i<4;i++){p.at(-4.4+i*2.6,3.75);p.cone(0.8);p.solid(0.2,0.2,0.4);}p.at(-6.6,0.95,0.3);p.bench(1.1,C.wood);p.at(-6.3,0.95,0.3,0.47);p.lathe([[0.001,0],[0.05,0],[0.055,0.2],[0.03,0.22],[0.001,0.22]],C.red,12);p.at(0,0);p.part('bk',q=>q.bike(C.teal,0.94));},
tick(c){const b=c.bk;if(b.a)return;if(c.on)c.mado.seatOn(b.u-0.04*Math.sign(sin(b.yaw)),b.v,0.62+0,b.yaw,c.clip2||'cycle');},
*act(c){const {mado,cass,gil,bk}=c;const T=PI/2,V=2.2;bk.set(-5.4,V,0,T);c.on=0;mado.at(-5.4,3.1,'i','hips');cass.at(-6.3,2.2,'r','idle');gil.at(4.6,1.2,'o','idle');let k=0;const ride=function*(u1,sp,wob,run){let u=bk.u,v=0.2;const d=Math.sign(u1-u);while(d*(u1-u)>0.05){v=Math.min(sp,v+0.045);u+=d*v*0.04;bk.u=u;bk.v=V+wob*0.5*sin(u*1.7);bk.roll=wob*sin(u*2.9+k);if(run){run.slide(u-d*0.95,bk.v+0.05);run.yaw=c.yaw+d*T;run.act(v>1.4?'run':'cartPush');}yield 0.04;}};
  while(!c.over){k++;bk.set(-5.4,V,0,T);yield mado.to(-5.4,2.85,'i','idle');mado.act('hair');yield 1.4;cass.to(-6.35,V,'r','cartPush');yield cass;c.on=1;c.clip2='cycle';yield 1;cass.act('nod');yield 0.8;cass.act('cartPush');c.snd('bikebell',bk,{vol:0.05,range:18});gil.act('clap');
    if(k%3){/* held all the way, and it ends in the cushions or in a wobble */yield* ride(k%3===1?1.2:5.4,k%3===1?1.1:1.7,0.13,cass);if(k%3===1){cass.act('hair');for(let i=0;i<9;i++){bk.roll=0.1+i*0.1;bk.h=0;yield 0.05;}c.on=0;mado.at(bk.u,3.0,'o','laugh');bk.roll=1.25;c.snd('clack',bk,{vol:0.09});gil.to(2.4,1.6,bk,'point',1.8);yield 2;mado.act('shrug');yield 1.2;cass.act('laugh');yield 1.2;bk.roll=0;cass.act('cartPush');mado.to(-4.2,3.0,'l','idle');cass.to(-5.2,V,'l','cartPush',1.1,'cartPush');while(cass.path.length){bk.u=cass.uv()[0]+0.95;bk.yaw=T;yield 0.03;}gil.to(4.6,1.2,'o','idle');}
      else{c.clip2='cycle';bk.u=5.7;c.snd('flap',bk,{vol:0.1,rate:0.7});c.on=0;mado.seatOn(6.5,2.2,0.4,'l','sitLaugh');bk.roll=0.7;cass.at(4.9,2.9,mado,'up');gil.act('laugh');yield 2.4;cass.act('laugh');mado.act('sitWave');yield 1.6;mado.stand();mado.at(5.6,2.9,'l','stretch');yield 1;bk.roll=0;cass.at(6.0,V,'l','cartPush');mado.to(-4.2,3.0,'l','idle',1.25);cass.to(-5.2,V,'l','cartPush',1.2,'cartPush');while(cass.path.length){bk.u=cass.uv()[0]-0.95;bk.yaw=-T;yield 0.03;}bk.yaw=T;}}
    else{/* and she lets go, and does not say so */yield* ride(-1.6,1.6,0.09,cass);cass.at(-2.5,V,'r','up');cass.act('watch');gil.act('up');yield* ride(4.4,1.9,0.035,null);c.clip2='cycle';bk.roll=0;yield 0.3;c.on=0;mado.at(4.3,2.9,cass,'point');yield 1;cass.act('up');c.snd('cheer',cass,{vol:0.06});mado.act('hair');yield 1;mado.act('up');yield 1.4;cass.to(3.6,2.9,mado,'dj',2.6);yield cass;mado.act('dj');gil.act('clap');yield 2.6;mado.act('laugh');yield 1.2;cass.at(5.3,V,'l','cartPush');bk.yaw=-T;mado.to(-4.2,3.0,'l','idle',1.2);cass.to(-5.2,V,'l','cartPush',1.15,'cartPush');while(cass.path.length){bk.u=cass.uv()[0]-0.95;yield 0.03;}bk.yaw=T;}
    yield mado;yield 0.8;}},
last:['mado','That is enough for my knees. Put it by the door where I can see it from bed.'],
say:`
mado> Seventy one. There was one bicycle in our house and I had five brothers.
mado> My granddaughter holds the seat. I taught her on that corner. Now look which end I'm on.
mado> I fell on Tuesday and I laughed so hard that they sent somebody out of the pharmacy.
mado> I thought it'd feel like falling. It feels like being carried.
mado> I drove a truck. I buried a husband. I don't know why I was afraid of two wheels.
mado> You run on four and never think about it, do you? Show off.
cass> I let go at the green door. Don't tell her. She thinks I'm still there.
cass> She did this for me when I was five. She said, I've got you, I've got you, and I turned round and she was ages away, waving.
cass> I'm not even out of breath. All right. I'm a bit out of breath.
cass> She wants to ride to the canal and buy her own ice cream. That's the whole dream. I've never wanted anything so much for anybody.
gil> I'm next door's husband. I bring the cushions.
gil> I've waved at her for thirty years. Today she waved back with no hands. We both screamed.
gil> There was a big stone hospital down this street once, with nuns who took in anybody. I think that it left something in the pavement. People catch each other here.
gil> If she makes it to the end I owe her a bell.`,
two:[`mado> Are you holding on?
cass> Yes!
mado> You sound far away.
cass> I'm holding on from here!`,
`gil> You need to pedal, Madeleine.
mado> I am pedalling.
gil> With both of them.
mado> Oh, that's much better.`,
`cass> Do you want to stop?
mado> How old am I?
cass> Seventy six.
mado> I've got till I'm eighty. Push.`]},

/* ---------------------------------------------------------------- Place d'Youville: the volunteer fire brigade */
brigade:{cast:{chief:['man',0xc8503a,0x26242b,{hat:'top',n:1903}],amy:['casual',0xe2a63c,0x3a3a44],bob:['man',0x3a66a4,0x3a3a44],cat2:['woman',0x4a8a5a,0x3a3a44],dee:['casual',0xe59aa8,0x3a4a6a,{s:0.68}]},
set(p){p.at(-5.0,1.3,0.25);/* a hand pump */p.box(0,0.04,0,0.5,0.08,0.5,C.stone);p.cyl(0,0.08,0,0.085,0.85,C.green,14,0.07);p.cyl(0,0.93,0,0.11,0.07,C.green,14);p.sph(0,1.03,0,0.06,C.green,9,7);p.tube([[0,0.72,0.06],[0,0.74,0.24],[0,0.64,0.31]],0.035,C.green,8);p.solid(0.5,0.5,1);
  p.at(4.7,1.2);/* a cardboard house on fire, the fire is cardboard too */p.box(0,0.75,0,1.5,1.5,0.9,0xc79a66,0,0,0,0.01);p.cut([[-0.9,0],[0.9,0],[0,0.75]],C.brick,1.0,p.M(0,1.5,0));p.box(-0.35,0.45,0.455,0.34,0.8,0.015,C.teal);p.sph(-0.24,0.45,0.47,0.02,C.gold,6,5);p.box(0.35,0.85,0.455,0.4,0.42,0.015,C.black);p.box(0.35,0.85,0.465,0.4,0.03,0.01,C.cream);p.box(0.35,0.85,0.465,0.03,0.42,0.01,C.cream);p.solid(1.5,0.95,2);p.at(3.3,0.9);p.sign('PRACTICE\nFIRE',0.5,0.3,{y:1.0,z:0.02,ink:'#b0362a'});p.pole(0.98,0.018);p.base(0.14);p.solid(0.2,0.2,0.9);
  p.at(0,0);p.part('hnd',q=>{q.rod([0,0,0],[0,0.05,-0.55],0.02,C.iron);q.sph(0,0.05,-0.56,0.035,C.red,8,6);},[-5.0,1.3,1.0,0.25]);p.parts('bkt',3,(q,i)=>{q.bucket([C.red,C.steel,C.sky][i],undefined,0.27);});p.parts('wat',3,q=>q.flat(0,0,0.12,C.sky,0,14));p.parts('fl',3,(q,i)=>{for(const [s,col] of [[1,C.red],[0.68,C.orange],[0.38,C.gold]])q.cut([[-0.2*s,0],[0.2*s,0],[0.24*s,0.18*s],[0.1*s,0.36*s],[0.06*s,0.26*s],[-0.02*s,0.6*s],[-0.14*s,0.3*s],[-0.25*s,0.2*s]],col,0.012,q.M(0,0,0.014*(1-s)*2));});p.parts('dr',4,q=>q.sph(0,0,0,0.05,C.sky,7,5));},
tick(c){const t=c.t;c.wat.forEach((w,i)=>{const b=c.bkt[i];if(b.k>0&&c.lv[i]>0.02&&b.x){w.k=0.85+0.15*c.lv[i];const [u,v]=c.uv(b.x,b.z);w.u=u;w.v=v;w.h=b.y-c.gnd(u,v)+0.05+0.17*c.lv[i];}else w.k=0;});c.fl.forEach((f,i)=>{const o=c.fire[i];f.set([4.55,5.05,5.35][i],1.68+0.01*i,[1.06,0.62,1.5][i],0,0,0.09*sin(t*7+i*2),o*(1+0.08*sin(t*9+i)));});c.hnd.pitch=c.pump?0.35*sin(t*7):0;},
*act(c){const {chief,amy,bob,cat2,dee,bkt,dr}=c;const Q=[amy,bob,cat2,dee],U=[-3.7,-1.6,0.6,2.7],V=2.2;c.lv=[0,0,0];c.fire=[1,1,1];chief.at(1.4,3.6,[4.7,1.2],'idle');Q.forEach((q,i)=>q.at(U[i],V,i?'l':[-5,1.3],'idle'));dr.forEach(q=>q.hide());bkt.forEach((b,i)=>b.set(-4.6+0.35*i,2.6+0.1*i,0));let n=0;
  while(!c.over){c.fire=[1,1,1];chief.act('callOut');yield 1.6;chief.act('point');for(let r=0;r<3;r++){n++;const b=bkt[r];chief.act(r===1?'hips':'callOut');yield amy.to(-4.75,1.9,[-5,1.3],'cartIdle',1.5);b.set(-4.92,1.62,0.32);amy.act('pump');c.pump=1;c.lv[r]=0;c.snd('creak',c.hnd,{vol:0.06});for(let i=0;i<8;i++){c.lv[r]=i/7;yield 0.15;}c.pump=0;b.hold(amy,{f:0.3,y:0.5});amy.act('cartIdle');
      /* down the line it goes, and out over the edge */for(let i=0;i<4;i++){const a=Q[i],nx=Q[i+1];yield a.to(i===3?3.75:U[i+1]-0.75,V,'r','cartIdle',i===3?1.3:1.5,'cartPush');const d=dr[i];d.set(a.uv()[0]+0.3,V+0.15,0.65);c.move(d,{h:0.02,u:a.uv()[0]+0.4,v:V+0.35},0.4,{arc:0.12});c.lv[r]*=(r===1?0.35:0.62);if(nx){nx.act('cartIdle');yield 0.25;b.hold(nx,{f:0.3,y:nx.kid?0.62:0.5});a.act('wipe');yield 0.12;a.to(U[i],V,i?'l':[-5,1.3],'idle',1.5);d.hide();nx.turn('r');}else{yield 0.4;a.turn([4.7,1.2]);b.hold(a,{f:0.42,y:0.95,pitch:1.2});a.act('throw');if(c.lv[r]>0.06){d.set(4.0,V-0.2,0.7);c.move(d,{u:[4.55,5.05,5.3][r],v:1.72,h:[1.2,0.8,1.6][r]},0.35,{arc:0.3,e:'l'});c.snd('hiss',d,{vol:0.05,rate:1.4});yield 0.35;}d.hide();}}
      if(r===1){/* there was nothing in it */dee.act('look');yield 0.8;dee.act('shrug');chief.act('hair');cat2.act('laugh');bob.act('look');yield 1.6;c.fire[r]=1;dee.act('puff');yield 1.2;}
      for(let i=0;i<6;i++){c.fire[r]=1-(i+1)/6;yield 0.05;}dee.act('up');yield 0.7;b.hold(dee,{f:0.2,y:0.45});dee.to(U[3],V,'l','idle',1.5);yield dee;b.hide();}
    Q.forEach(q=>q.act('up'));chief.act('clap');c.snd('cheer',chief,{vol:0.06});yield 2.4;chief.act('bow');yield 1.4;bkt.forEach((b,i)=>b.set(-4.6+0.35*i,2.6+0.1*i,0));chief.act('scratch');yield 1;}},
last:['chief','The fire is out. It was out on Monday as well. Buckets away, please.'],
say:`
chief> The real station over there opened in 1903. We've got a pump, a cardboard house and an excellent attitude.
chief> The parliament burned down on this square in 1849. I always feel we could've helped.
chief> A line of people and one bucket. There's nothing older. Everyone's got two hands, and somebody next to them.
chief> We're quick. The water's another matter.
amy> I do the pumping. My arms are enormous, but only by the evening.
amy> I fill it to the top. By the time it gets to Dee it's more of a rumour.
bob> I'm second. I take it from Amy and I give it to Cathy. I've never felt so sure of my place in the world.
bob> I've spilled on my own feet since noon. My feet are the safest feet in Montréal.
cat2> I moved into the building on my own, and a man knocked and said, can you carry a bucket? That was the whole interview.
cat2> You look at the next person's hands. That's all you do. It's very restful.
dee> I throw it. That's the best job, and I got it because I'm the shortest, and nobody can say why.
dee> We made the fire ourselves. I did the orange.
dee> If you catch fire, stand there and shout. We'll be about a minute and a half.
chief> You're a natural for the end of the line, small one. You shake and everybody's wet.`,
two:[`dee> It's empty.
cat2> It was full when I had it.
bob> It was full when it got to me.
amy> Bob, what's happened to your shoes?`,
`chief> Faster! There's a family in there!
bob> It's a box, Marcel.
chief> There's a family of mice in there!
bob> Right. Faster.`,
`cat2> What do we do when it's really a fire?
chief> We ring the real ones.
cat2> And then?
chief> We hold hands and stay out of their way.`]},

/* ---------------------------------------------------------------- Rue Saint-François-Xavier: he dies very slowly */
deathscene:{cast:{hugo:['man',0xf0e6d2,0x26242b,{n:1564}],vera2:['dress',0x74385a,0x2a2e3a],dir:['suit',0x3a3a44,0x2a2e3a,{n:4545}],usher:['casual',0xc8503a,0x26242b]},
set(p){p.at(0,1.7);p.box(0,0.09,0,4.2,0.18,2.1,C.dark,0,0,0,0.01);for(let i=0;i<12;i++)p.box(-1.93+i*0.35,0.19,0,0.34,0.025,2.08,i%2?C.wood:0xb08048);p.at(0,0.6);for(const s of [-1,1]){p.rod([s*2.1,0,0],[s*2.1,2.6,0],0.03,C.dark);p.solid;}p.rod([-2.15,2.58,0],[2.15,2.58,0],0.024,C.dark);for(const s of [-1,1])for(let i=0;i<5;i++)p.cut([[0,0],[0.17,0],[0.17,-2.36],[0,-2.36]],i%2?C.red:0xa83a2c,0.05,p.M(s>0?1.2+i*0.17:-2.05+i*0.17,2.55,0.03*(i%2)));for(let i=0;i<10;i++)p.cut([[0,0],[0.42,0],[0.21,-0.34]],i%2?C.red:C.gold,0.02,p.M(-2.1+i*0.42,2.57,0.08));p.c.sol.add(...p.c.L.at(0,0.62),2.15,0.1,p.w,2.6);
  p.at(3.1,3.3,PI+0.4);p.chair(C.black);p.at(3.1,3.3,PI+0.4);p.at(-3.0,1.2,0.3);p.crate(0.55,0.4,0.4,C.wood);p.solid(0.55,0.4,0.4);p.at(-3.0,1.2,0.3,0.4);p.lathe([[0.001,0],[0.09,0.01],[0.1,0.1],[0.085,0.17],[0.001,0.2]],C.cream,12);p.box(0.05,0.08,0.09,0.03,0.04,0.01,C.black);p.box(-0.04,0.08,0.095,0.03,0.04,0.01,C.black);p.at(0,0);p.part('swd',q=>{q.box(0,0.3,0,0.045,0.62,0.012,C.wood,0,0,0,0.004);q.box(0,-0.02,0,0.18,0.04,0.03,C.oak);q.rod([0,-0.16,0],[0,0,0],0.016,C.dark);});p.part('page',q=>q.box(0,0,0,0.2,0.27,0.012,C.white));},
*act(c){const {hugo,vera2:vera,dir,usher,swd,page}=c;const H=0.2;hugo.at(-0.6,1.9,'o','idle');hugo.climb(H,0.01);vera.at(0.8,1.5,'o','idle');vera.climb(H,0.01);dir.seatOn(3.1,3.3,0.46,[0,1.7],'sit');usher.at(-3.0,2.6,[0,1.7],'watch');swd.hide();page.hide();let k=0;const go=(a,u,v,f,cl,sp)=>{a.to(u,v,f,cl,sp);a.h=H;return a;};
  while(!c.over){k++;hugo.act('callOut');swd.hold(hugo,{f:0.26,r:0.12,y:0.98,pitch:-0.2});yield 1.6;vera.act('hair');yield 0.9;/* ah. AH. */hugo.act('present');swd.hold(hugo,{f:0.1,r:-0.24,y:1.02,roll:1.5});yield 1.2;hugo.act('hang');yield 0.7;yield go(hugo,0.4,2.1,'o','hair',0.6);yield 0.8;hugo.act('bow');yield 1.4;vera.act('armsX');hugo.act('hammer');yield 1.6;hugo.act('up');yield 1.4;hugo.act('chalk');yield 1.2;yield go(hugo,-1.0,1.9,'o','talk2',0.6);dir.act('sitLook');yield 1.8;
    hugo.act('squat');yield 1.1;hugo.act('grassLie');hugo.turn('r');swd.set(hugo.uv()[0]+0.35,2.3,H+0.02,0.6,PI/2);c.snd('thump',hugo,{made:1,vol:0.1});yield 1.8;vera.act('nod');usher.act('clap');yield 1.4;/* no, one more thing */hugo.act('grassTalk');yield 1.8;vera.act('hips');dir.act('sitHair');hugo.act('grassLie');yield 1.3;hugo.act('grassWave');yield 1.5;dir.act('sitPoint');hugo.act('grassLie');yield 1.4;usher.act('laugh');yield 0.8;
    dir.stand();yield dir.to([[2.4,3.4],[0.3,3.35]],hugo,'mapH');page.hold(dir,{f:0.28,y:1.0,pitch:-0.4});yield 1;dir.act('talk2');yield 1.8;hugo.turn('o');hugo.act('grassLook');yield 1;hugo.act('squat');yield 0.5;hugo.act('shrug');yield 1.2;vera.act('laugh');dir.act('hair');yield 1.4;if(k%2){vera.turn(hugo);vera.act('point');yield 1.2;yield go(vera,-0.2,1.5,hugo,'talk',0.9);yield 1.6;yield go(vera,0.8,1.5,'o','idle',0.9);}page.hide();dir.to([[2.4,3.4],[3.1,3.3]],[0,1.7],'idle');yield dir;dir.seatOn(3.1,3.3,0.46,[0,1.7],'sit');swd.hide();yield go(hugo,-0.6,1.9,'o','idle',0.8);yield 1;}},
last:['dir','And curtain. Hugo, that is the end. Hugo. Get up, they want to sweep.'],
say:`
hugo> I'm dying. Give me ten minutes.
hugo> It says, he dies. Two words! And I've got to fill the entire second act.
hugo> My mother came last night. She stood up and shouted, that's enough. It was the best review I've had.
hugo> You start at the knee. The knee knows first. Then you let the news travel up.
hugo> When I was a boy I was scared of it. So I've done it four hundred times now, on purpose, with people clapping. It helps.
vera2> My only line comes after he goes. It's, farewell. I haven't said it since the spring.
vera2> I knit back here. I've finished a jumper while he was on the floor.
vera2> He's a ham, and he brings me soup when I'm ill. You put up with a lot of dying for soup.
dir> I'm trying to get it under eleven minutes. The last bus is at midnight.
dir> That theatre was the stock exchange before. People have been collapsing on this street since 1904.
dir> He asked if he could come back as a ghost. I made the mistake of thinking about it.
usher> I've seen it sixty times. I cried at the first one and the fifty eighth. I don't know what he did. I think he meant it.
usher> You can come in for nothing if you don't howl. If you've got to howl, do it on the word alas.
hugo> She lay down right next to me yesterday. The dog. The house went to pieces. I've never been so outclassed.`,
two:[`dir> Can you do it with less?
hugo> Less what?
dir> Less.
hugo> I don't know that word.`,
`vera2> Are you dead yet?
hugo> Nearly.
vera2> I've got a dentist at five.
hugo> Then hold my hand and look sad.`,
`usher> Where should I put the flowers?
dir> What flowers?
usher> From his mum.
dir> How many?
usher> There's a van.`]},

/* ---------------------------------------------------------------- Rue De l'Hôpital: how to sit for a gargoyle */
gargoyle:{cast:{piet:['worker',0xb0a89c,0x3a3a44,{n:2468,hat:'cap'}],mona:['casual',0xe2a63c,0x3a3a44],niko:['casual',0x3a66a4,0x3a4a6a,{s:0.68}]},
set(p){p.at(-1.0,1.6);p.box(0,0.3,0,0.62,0.6,0.62,C.wood,0,0,0,0.02);p.box(0,0.62,0,0.74,0.05,0.74,C.oak);p.solid(0.74,0.74,1.3);p.at(-1.0,1.6,0.35,0.645);/* the beast */const st=0xc2bbae,dk=0x9a9488;p.box(0,0.06,0,0.5,0.12,0.44,dk,0,0,0,0.02);p.sph(0,0.3,-0.02,0.2,st,14,10,1.05);for(const s of [-1,1]){p.sph(s*0.17,0.2,0.1,0.1,st,10,8);p.box(s*0.17,0.14,0.21,0.1,0.06,0.12,st,0,0,0,0.02);p.rod([s*0.2,0.4,0.02],[s*0.25,0.22,0.17],0.045,st,8);p.cut([[0,0],[s*0.3,0.26],[s*0.27,0.06],[s*0.31,-0.04],[s*0.16,-0.03]],st,0.03,p.M(s*0.12,0.42,-0.12,0,s*0.4,0));p.add(new p.T.ConeGeometry(0.045,0.16,8),st,p.M(s*0.11,0.77,-0.02,0,0,-s*0.35));p.sph(s*0.065,0.63,0.135,0.032,dk,8,6);p.box(s*0.07,0.685,0.14,0.09,0.03,0.05,st,0,0,s*0.35,0.01);}p.sph(0,0.6,0.02,0.155,st,14,10);p.box(0,0.525,0.13,0.17,0.07,0.09,dk,0,0,0,0.02);for(const s of [-1,1])p.add(new p.T.ConeGeometry(0.014,0.05,5).rotateX(PI),st,p.M(s*0.05,0.525,0.18));p.box(0,0.49,0.17,0.06,0.015,0.07,C.pink,0.3,0,0,0.006);p.sph(0,0.575,0.17,0.03,st,7,5);
  p.at(1.5,1.5);p.crate(0.7,0.3,0.6,C.wood);p.solid(0.7,0.6,0.3);p.at(-2.3,1.1,0.3);p.box(0,0.22,0,0.44,0.44,0.36,0xb8b0a2,0,0.2,0,0.02);p.solid(0.46,0.4,0.44);p.at(-2.2,1.9,0.8);p.box(0,0.1,0,0.3,0.2,0.24,0xc2bbae,0,0,0,0.02);for(let i=0;i<12;i++){p.at(-1.0+0.6*sin(i*2.4)*(0.6+0.4*(i%2)),1.65+0.55*cos(i*2.4)*(0.6+0.4*(i%2)));p.box(0,0.012,0,0.04+0.02*(i%3),0.024,0.035,0xc2bbae,0,i,0,0.004);}p.at(0.2,0.95,-0.2);p.sign('MODEL WANTED\nugly welcome',0.62,0.34,{y:1.0,z:0.02,ink:'#4a4238'});p.pole(0.98,0.018);p.base(0.14);p.solid(0.2,0.2,0.9);p.at(0,0);
  p.part('ham',q=>{q.rod([0,-0.12,0],[0,0.12,0],0.014,C.wood);q.box(0,0.14,0,0.06,0.075,0.12,C.steel,0,0,0,0.01);});p.part('chi',q=>{q.rod([0,0,-0.09],[0,0,0.09],0.011,C.iron,6);});p.parts('chip',4,q=>q.box(0,0,0,0.035,0.025,0.03,0xc2bbae,0,0,0,0.006));},
tick(c){const k=c.hit?Math.max(0,sin(c.t*9)):0;c.ham.hold(c.piet,{f:0.3-0.05*k,r:0.2,y:1.0+0.12*k,pitch:-0.7*k});c.chi.hold(c.piet,{f:0.38,r:0.02,y:1.0});},
*act(c){const {piet,mona,niko,chip}=c;piet.at(-0.25,1.95,[-1,1.6],'cartIdle');mona.at(1.5,1.5,'o','idle');mona.climb(0.31,0.01);niko.at(0.9,2.9,mona,'watch');chip.forEach(q=>q.hide());const P=['up','yogaW','hang','scratch'];let k=0;
  while(!c.over){k++;const pose=P[k%4];mona.act(pose);niko.act('point');yield 1;piet.turn(mona);piet.act('thumb');yield 1.8;piet.turn([-1,1.6]);piet.act('cartIdle');for(let r=0;r<3;r++){c.hit=1;for(let i=0;i<4;i++){c.snd('clack',piet,{vol:0.05,rate:1.8+0.2*i,range:14});const q=chip[i];q.set(-0.72,1.78,1.15);c.move(q,{u:-0.6+0.4*sin(i*2+r),v:2.1+0.35*cos(i*3+r),h:0.015,roll:5},0.5,{arc:0.2});yield 0.35;}c.hit=0;yield 0.4;piet.turn(mona);yield 0.7;piet.turn([-1,1.6]);if(r===1){mona.act('hair');yield 0.5;piet.act('point');piet.turn(mona);yield 1;mona.act(pose);piet.turn([-1,1.6]);piet.act('cartIdle');}}
    chip.forEach(q=>q.hide());mona.act('stretch');yield 1;mona.climb(0,0.3);yield mona.to([[0.9,2.2],[-0.3,2.75]],[-1,1.6],'look',1);yield 1;niko.to(-1.0,2.7,[-1,1.6],'laugh',1.4);piet.act('present');yield 1.4;mona.act('shrug');yield 1.2;mona.act('laugh');yield 1.4;
    /* the boy does a better one */yield niko.to([[0.3,2.7],[1.5,2.15]],'o','idle',1.6);niko.slide(1.5,1.55);yield niko.climb(0.31,0.2);niko.act('yogaT');yield 1.2;niko.act('up');piet.turn(niko);piet.act('up');mona.act('clap');yield 2;piet.act('laugh');yield 1.4;yield niko.climb(0,0.2);niko.to(0.9,2.9,[1.5,1.5],'watch');yield mona.to([[0.6,2.4],[1.5,2.15]],'o','idle');mona.slide(1.5,1.55);yield mona.climb(0.31,0.25);piet.act('cartIdle');yield 0.6;}},
last:['piet','The light has gone. Rest your face, Mona, we need it tomorrow.'],
say:`
piet> You've got to frighten off the devil and still let a pigeon sit on you. That's the balance.
piet> She came about a different job.
piet> Real ones have a gutter down the throat, so the rain jumps clear of the wall. The ugly face is only there to keep the plumber happy.
piet> There are stone faces all over these buildings, and people never look up. I put my landlord on one. He walks under it every day.
piet> Every gargoyle's somebody's cousin. You can't make up a chin like that.
piet> You take away what isn't the beast. Then you stop. The stopping took me thirty years to learn.
mona> I said I had a face for radio, and he said, perfect.
mona> I hated this nose all through school. He walked round it twice. He said, whoever gave you that, thank them.
mona> It's my grandmother's nose. She's going to be up on a roof for three hundred years, looking down on everybody. She'd say, at last.
mona> Can you do a scary one? Oh. No. That's a sad one. That's much worse.
niko> I can do the tongue and the eyes at the same time. It's a gift.
niko> It's only scary if you don't know him. His name's Gérald.
niko> When it rains the water's going to come out of his mouth. Out of his MOUTH.
mona> He pays me in sandwiches and in telling the truth.`,
two:[`piet> Angrier.
mona> I'm thinking about my rent.
piet> Angrier than that.
mona> I'm thinking about your rent.`,
`niko> Will he come alive at night?
piet> A bit.
niko> How much?
piet> Enough to scratch.`,
`mona> Is that really what I look like?
piet> No. That's what you look like to a burglar.
mona> I'll take it.`]},

/* ---------------------------------------------------------------- Rue Saint-Alexis: paper planes, long distance */
planes:{cast:{kay:['casual',0xe07c34,0x3a4a6a,{s:0.68}],otis:['suit',0x3a4a6a,0x2a2e3a,{n:3737}],bab:['woman',0x4a8a5a,0x3a3a44,{n:9611}],mel:['casual',0xe59aa8,0x3a3a44]},
set(p){p.at(0,1.7);p.slab(0,0,2.6,0.07,0xf4f1e8,0.014);for(let i=1;i<6;i++){p.at(0,1.7+i*1.9);p.slab(-1.05,0,0.4,0.05,0xf4f1e8,0.014);p.slab(1.05,0,0.4,0.05,0xf4f1e8,0.014);for(let j=0;j<i;j++)p.slab(-1.45,-0.1+j*0.07,0.18,0.03,0xf4f1e8,0.014);}p.at(-1.5,0.8,0.3);p.crate(0.44,0.44,0.36,C.wood);p.solid(0.44,0.36,0.44);p.at(-1.5,0.8,0.3,0.44);for(let i=0;i<8;i++)p.box(0,0.006+i*0.007,0,0.21,0.006,0.29,i%2?C.white:C.cream,0,0.06*sin(i*3),0,0.001);p.at(1.55,0.8,-0.3);p.sign('SAINT ALEXIS\nAIRPORT',0.6,0.34,{y:1.02,z:0.02,ink:'#2a4a7a'});p.pole(1.0,0.018);p.base(0.14);p.solid(0.2,0.2,0.9);
  p.at(0,0);p.parts('pl',4,(q,i)=>{const col=[C.white,C.sky,C.pink,C.mus][i],P=[0,0.02,0.2, -0.13,0.045,-0.17, -0.012,0.02,-0.17, 0,0.02,0.2, 0.012,0.02,-0.17, 0.13,0.045,-0.17, 0,0.02,0.2, 0,-0.05,-0.17, 0,0.02,-0.17],V=[];for(let t=0;t<9;t+=3){const T=[0,1,2].map(j=>P.slice((t+j)*3,(t+j)*3+3));V.push(...T[0],...T[1],...T[2],...T[0],...T[2],...T[1]);}const g=new q.T.BufferGeometry();g.setAttribute('position',new q.T.Float32BufferAttribute(V.map(x=>x*1.35),3));g.computeVertexNormals();q.add(g,col);});p.part('flag',q=>{q.rod([0,0,0],[0,0.42,0],0.009,C.wood);q.cut([[0,0.42],[0.2,0.35],[0,0.28]],C.red,0.008);});},
*act(c){const {kay,otis,bab,mel,pl,flag}=c;const Q=[kay,otis,bab];mel.at(1.1,6.5,'i','watch');Q.forEach((q,i)=>q.at([0,-0.9,0.9][i],[1.3,1.0,0.95][i],0,'idle'));pl.forEach(q=>q.hide());flag.set(-0.6,8.2,0);let k=0,best=8.2;
  while(!c.over){const a=Q[k%3],q=pl[k%3];k++;Q.forEach((w,i)=>{if(w!==a)w.to(w===Q[(k)%3]?-0.95:0.95,0.95,0,c.pick(['watch','armsX','sketch']),1);});yield a.to(0,1.3,0,'idle',1);a.act('sketch');q.hold(a,{f:0.3,y:0.9});c.snd('flick',a,{made:1,vol:0.06,range:9});yield 1.8;a.act('puff');yield 0.9;a.act('lift');q.hold(a,{f:0.05,r:0.24,y:1.35});yield 0.8;a.act('throw');const h0=1.35*(a.o.s||1),kind=c.r();q.set(0.2,1.5,h0,0,0);c.snd('flap',a,{vol:0.04,rate:1.8});
    if(kind<0.2){/* it comes straight back */yield c.move(q,{u:0.1,v:5.2,h:2.5,pitch:-0.5},0.9,{e:'out'});yield c.move(q,{u:0.6,v:5.6,h:2.8,yaw:PI,pitch:0},0.5,{e:'l'});yield c.move(q,{u:0,v:1.55,h:h0+0.1,pitch:0.2,yaw:PI},1.1,{e:'in'});q.hold(a,{f:0.0,y:a.kid?1.62:1.7,yaw:PI,pitch:0.1});a.act('look');yield 0.9;Q.forEach(w=>w!==a&&w.act('laugh'));a.act('shrug');yield 1.8;q.hide();}
    else{const d=kind<0.4?c.r(3.6,4.6):c.r(7,10.6),u=c.r(-0.7,0.7),T=d*0.24+0.5;const m1=c.move(q,{u:u*0.5,v:1.5+d*0.55,h:h0+(kind<0.4?0.1:0.7),pitch:-0.12,roll:0.25},T*0.55,{e:'out'});if(kind>0.4)mel.act('lookUp');yield m1;yield c.move(q,{u,v:1.5+d,h:0.05,pitch:kind<0.4?0.9:0.1,roll:-0.1},T*0.5,{e:'in'});q.pitch=0;a.act(d>6?'up':'hair');if(c.miko(u,1.5+d,1.3))a.say('She got it! Is that allowed? Somebody look up if that is allowed.');yield 0.6;yield mel.to(u+0.45,1.6+d,q,'scoop',1.7);yield 0.5;if(1.5+d>best){best=1.5+d;flag.hold(mel,{f:0.2,y:0.8});yield 0.4;flag.set(u-0.3,best,0);mel.act('up');c.snd('cheer',a,{vol:0.05});Q.forEach(w=>w.act('clap'));a.act('dance2');yield 2;}else{mel.act('shrug');yield 1.2;}
      q.hold(mel,{f:0.28,y:0.95});if(best>11)best=8;mel.act('mapH');yield 1;mel.to(1.1,6.5,'i','watch',1.2);yield 0.8;q.hide();}
    yield 0.8;}},
last:['kay','All flights are cancelled because of soup. Thank you for flying Saint Alexis.'],
say:`
kay> It's all in the nose. You've got a good one, you'd go miles.
kay> You breathe on it for luck. Otis says that it changes the weight. I say it's luck.
kay> Mine's made from a letter from the school. It flies really well and now they can't read it.
kay> When I let go of it I go a bit too.
otis> I'm a real engineer. I build bridges. She beat me by three metres with a parking ticket.
otis> I've used the good paper. I've used mathematics. She licks hers.
otis> I haven't thrown anything since I was nine. Your shoulder remembers, and then it sends you a bill.
bab> I fold swans. They don't go far but nobody boos.
bab> I wrote my love letters on this kind of paper. They went to Halifax. This is the same thing, only you can see it arrive.
bab> The wind comes round that corner about every four minutes. I don't tell the others.
mel> I'm ground control. I run, I pick up, I say bad luck in a nice voice.
mel> One went in an open window on the second floor. It came out again with a drawing on it.
mel> People see us and they go, how old are you? And then they ask for a sheet.
mel> Stand clear of the runway, gorgeous. Or don't. You're faster than I am, you could have my job.`,
two:[`otis> Your wing's bent.
kay> It's supposed to be.
otis> It'll turn left.
kay> That's where the river is.`,
`bab> Is mine still flying?
mel> It's landed, love.
bab> Where?
mel> By your foot.`,
`kay> What was the furthest ever?
mel> That one. No. That one.
kay> The flag's moved.
mel> The flag gets excited.`]},
};
/* a jigsaw piece s wide, with its knobs */
function piece(q,s,col){q.box(0,0.012,0,s*0.97,0.022,s*0.97,col,0,0,0,0.006);q.cyl(s*0.52,0.001,0,s*0.13,0.0225,col,12);q.cyl(0,0.001,s*0.52,s*0.13,0.0225,col,12);}
function c_pz(p,n,m,s,col){const L=[[4,1],[2,2],[0,3],[1,0],[3,1]];for(let i=0;i<n;i++)for(let j=0;j<m;j++){if(L.some(q=>q[0]===i&&q[1]===j))continue;const x=(i-(n-1)/2)*s,z=(j-(m-1)/2)*s;p.box(x,0.012,z,s*0.97,0.022,s*0.97,col(i,j),0,0,0,0.006);if(i<n-1)p.cyl(x+s*0.52,0.0015,z,s*0.13,0.023,col(i,j),12);if(j<m-1)p.cyl(x,0.0015,z+s*0.52,s*0.13,0.0235,col(i,j),12);}for(const a of [-1,1]){p.box(a*(n*s/2+0.03),0.012,0,0.05,0.02,m*s+0.1,C.oak);p.box(0,0.012,a*(m*s/2+0.03),n*s+0.1,0.02,0.05,C.oak);}p.shade(n*s,m*s);}
