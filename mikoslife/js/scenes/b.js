// js/scenes/b.js: ten scenes of js/scenes.js (index.js says where)
import {C} from './kit.js';
const PI=Math.PI,TAU=PI*2,abs=Math.abs,sin=Math.sin,cos=Math.cos;
export default {

/* ---------------------------------------------------------------- Rue McGill: where the wind lives, somebody mends umbrellas */
umbrella:{cast:{abel:['man',0x4a6a4a,0x3a3a44,{hat:'cap'}],rita:['business',0x3a66a4,0x2a2e3a],yann:['casual',0xe2a63c,0x3a3a44],sola:['dress',0x74385a,0x2a2e3a]},
set(p){p.at(-1.9,1.3);p.table(1.25,0.62,0.74,C.wood);p.at(-1.9,1.3,0,0.74);p.cyl(-0.4,0,0.05,0.05,0.12,C.steel,10);for(let i=0;i<4;i++)p.rod([-0.4+0.02*(i-1.5),0.1,0.05],[-0.4+0.035*(i-1.5),0.24,0.03],0.006,C.steel,4);p.box(0.15,0.015,0.05,0.24,0.03,0.12,C.red);p.box(0.42,0.04,-0.05,0.14,0.08,0.1,C.teal);p.cyl(0.05,0,-0.18,0.04,0.05,C.black,10);
  p.at(-1.9,0.62);p.stool(C.oak,0.48);p.at(-3.7,0.85,0.15);for(const s of [-1,1]){p.leg([s*0.62,0,0.22],[s*0.62,1.45,0],0.036,C.dark);p.leg([s*0.62,0,-0.22],[s*0.62,1.45,0],0.036,C.dark);}p.rod([-0.7,1.45,0],[0.7,1.45,0],0.02,C.wood);const cs=[C.red,C.sky,C.mus,C.green];for(let i=0;i<4;i++){const x=-0.48+i*0.32;p.ring(x,1.42,0,0.035,0.01,C.dark,0,0,10,4,PI);p.add(new p.T.ConeGeometry(0.07,0.66,8).rotateX(PI),cs[i],p.M(x,0.95,0));p.rod([x,1.42,0.03],[x,0.55,0],0.009,C.dark);}p.solid(1.4,0.44,1.4);
  p.at(-0.7,0.9,-0.15);p.sign('UMBRELLAS\nmended while\nyou weep',0.62,0.56,{y:0.92,z:0.03,ink:'#1f4a5a'});p.pole(0.6,0.02);p.base(0.16);p.solid(0.24,0.24,0.9);
  p.at(0,0);p.part('good',q=>q.brolly(C.red,0.5),null,{sh:[0.7,0.7]});p.part('bad',q=>q.brolly(C.red,0.5,1));},
*act(c){const {abel,rita,yann,sola,good,bad}=c,Q=[rita,yann,sola];const H={f:0.1,r:0.12,y:1.5},T={f:0.42,r:0,y:0.98,pitch:1.15,k:0.9};abel.at(-1.9,0.6,'o','idle');abel.seatOn(-1.9,0.62,0.48,'o','sitKnit');Q.forEach((q,i)=>q.at(0.3+i*1.5,2.3+i*0.25,'l'));let k=0;good.hide();
  while(!c.over){const a=Q[k%3],R=Q.filter(q=>q!==a);k++;R.forEach((q,i)=>q.to(0.9+i*1.25,2.4+i*0.25,'l',c.pick(['idle','watch','armsX'])));a.to(-1.1,2.2,abel,'idle');bad.hold(a,H);yield a;a.act('shrug');yield 1.4;bad.hold(abel,T);abel.act('sitLook');yield 1.2;abel.act('hammer');abel.act('sitKnit');for(let i=0;i<3;i++){c.snd('clack',abel,{vol:0.05,range:10});yield 0.9;}
    bad.hide();good.hold(abel,{f:0.3,r:0,y:1.55,k:1});abel.act('sitPoint');c.snd('flap',abel,{vol:0.08});a.act('clap');yield 1.4;good.hold(a,H);abel.act('sitNod');a.act('idle');yield 1;yield a.to(1.2,3.2,null,'look',0.9);yield 0.5;
    if(c.r()<0.62){/* the wind has a word */c.snd('flap',a,{vol:0.12});a.act('up');R.forEach(q=>q.act('hair'));const u=c.r(3.4,4.8),v=c.r(2.4,3.6);const fly=c.move(good,{u,v,h:0.32,yaw:4,pitch:2.1,roll:0.5},2.4,{arc:1.3,e:'out'});a.to(u-0.5,v,good,'pat',2.7);R[0].to(u-0.7,v-0.8,good,'laugh',2.2);yield fly;yield a;yield 0.7;good.hide();bad.hold(a,H);a.act('laugh');yield 1.8;}
    else{a.act('dance2');yield 2;a.act('wave');yield 1.2;good.hold(a,H);yield a.to(4.9,3,'l','idle');good.hide();bad.hide();}
    yield 0.6;}},
last:['abel','Wind has gone home. So shall I. Yours is under the table, it only needed a stitch.'],
say:`
abel> They laid this street out so wide that the wind moved in. I've got nothing against it. It feeds me.
abel> Nobody mends them now. They stick them head first in a bin, poor things, with their legs in the air.
abel> A spoke's a rib. A handle's a neck. If you spend all day saying ribs and neck you start being gentle.
abel> I found one with a letter rolled up inside it. I put it back. I did mend the letter first, it had a tear.
abel> Pay me on a sunny day. That's my whole system. You'd be surprised. They come back squinting and they pay.
rita> It was my mother's. It only turns itself inside out in front of banks.
rita> I could buy a new one for eight dollars. I'd rather stand here and be told it's got years in it.
rita> I've had a long week, and that man just told me that everything's bent, nothing's broken. I might need to sit down.
yann> It's not even raining. I just like coming.
yann> You see the way he opens it? Slowly. Like he's asking it how it slept.
yann> I chased mine all the way to the canal once. I met my best friend that way. He was sitting on it.
sola> This is the third time today. The wind knows me by name.
sola> Your ears have gone like mine did. Inside out. Hold on, there. Better.
sola> My grandfather carried one every day for thirty years and it rained on him anyway. He said he wasn't carrying it for the rain.`,
two:[`rita> Can you save it?
abel> What did you do to it?
rita> I looked at the sky and said, is that all you've got.
abel> Ah. No, you can't say that here.`,
`yann> How much do I owe you?
abel> Is it raining?
yann> No.
abel> Then you owe me till Thursday.`,
`sola> Did you ever want to do something else?
abel> I wanted to be a sailor.
sola> What happened?
abel> The same wind. It just pushed me this way.`]},

/* ---------------------------------------------------------------- Place d'Armes: two dogs are getting married */
dogwedding:{cast:{rosa:['dress',0x4a8a5a,0x2a2e3a],emil:['suit',0x26242b,0x26242b],gran:['woman',0xa893c8,0x3a3a44,{n:9611}],pip:['casual',0xe07c34,0x3a4a6a,{s:0.66}],biscuit:['shiba',null,null,{s:0.9}],coco:['shiba',null,null,{s:0.78,n:4242}]},
set(p){p.at(0,1.0);for(const s of [-1,1]){p.rod([s*0.8,0,0],[s*0.8,1.75,0],0.03,C.white,8);p.base(0.01);}p.tube([[-0.8,1.7,0],[-0.6,2.15,0],[0,2.36,0],[0.6,2.15,0],[0.8,1.7,0]],0.03,C.white,8,20);for(let i=0;i<26;i++){const t=i/25*PI,x=-cos(t)*0.82,y=1.55+sin(t)*0.82;p.sph(x+0.05*sin(i*7),y+0.05*cos(i*5),0.03*sin(i*3),0.06+0.02*(i%3),[C.pink,C.white,C.leaf,C.red,C.leaf][i%5],7,5);}for(const s of [-1,1])for(let i=0;i<5;i++)p.sph(s*0.8+0.04*sin(i*4),0.3+i*0.28,0.03,0.055,[C.leaf,C.pink][i%2],7,5);p.shade(1.9,0.4);p.c.sol.add(...p.c.L.at(-0.8,1),0.06,0.06,0,1.7);p.c.sol.add(...p.c.L.at(0.8,1),0.06,0.06,0,1.7);
  p.at(0,2.9);p.slab(0,0,0.9,3.4,0xc8503a);p.slab(0,0,0.96,3.3,0xf0e6d2,0.01);for(const [u,v,y] of [[-1.7,2.6,0.5],[1.7,2.6,-0.5]]){p.at(u,v,y+PI);p.chair(C.white);}
  p.at(2.5,1.2,-0.4);p.round(0.32,0.7,C.white);p.cloth(0.32,0.7,C.white,C.pink);p.at(2.5,1.2,0,0.71);p.cake(0,C.cream,0.17,0.12,C.white);p.cake(0.14,C.cream,0.11,0.1,C.white);p.box(-0.03,0.3,0,0.07,0.035,0.03,C.white,0,0,0,0.012);p.box(0.04,0.3,0,0.07,0.035,0.03,C.white,0,0,0,0.012);
  p.at(0,0);p.part('veil',q=>{for(let i=0;i<5;i++)q.box(0,-0.06-i*0.045,-0.05-i*0.035,0.17+i*0.03,0.012,0.07,C.white,0.6,0,0,0.004);q.ring(0,-0.02,0.0,0.07,0.018,C.pink,PI/2,0,12,5);});p.part('bow',q=>{for(const s of [-1,1])q.add(new q.T.ConeGeometry(0.055,0.09,4).rotateZ(s*PI/2),C.black,q.M(s*0.045,0,0));q.sph(0,0,0.01,0.022,C.black,7,5);});
  p.parts('pet',10,(q,i)=>q.box(0,0,0,0.07,0.012,0.05,[C.pink,C.white,C.red][i%3],0,0,0,0.004));},
*act(c){const {rosa,emil,gran,pip,biscuit,coco,veil,bow,pet}=c;emil.at(0,0.75,'o','book');emil.act('mapH');biscuit.at(-0.32,1.75,0.5,'idle');bow.hold(biscuit,{f:0.3,y:0.36});gran.seatOn(1.7,2.6,0.45,'l','sit');pip.at(-1.6,2.5,'r','idle');
  while(!c.over){emil.act('mapH');rosa.at(0.35,5,'i','idle');coco.at(-0.15,4.9,'i','walk');rosa.act('idle');veil.hold(coco,{f:0.2,y:0.52});pet.forEach(q=>q.hide());yield 1;rosa.to(0.55,2.3,'l','idle',0.55);coco.to(0.3,1.85,'i','idle',0.55);gran.act('sitWave');pip.act('hop');yield [rosa,coco];coco.turn(biscuit);gran.act('sitHair');emil.act('talk');yield 3;pip.act('watch');emil.act('talk2');yield 2.4;
    /* the groom has seen a pigeon */if(c.r()<0.55){biscuit.act('sniff');yield 0.8;biscuit.to([[2.6,3.4],[3.6,2.6]],'l','sniff',3.2,'gallop');emil.act('hair');rosa.act('shrug');pip.to(2.9,3,biscuit,'pat',2.8);yield [biscuit,pip];yield 1;pip.to(-1.6,2.5,'r','idle',1.6);yield biscuit.to(-0.32,1.75,0.5,'idle',1.6,'walk');gran.act('sitLaugh');yield 1.2;emil.act('talk');yield 1.6;}
    biscuit.turn(coco);biscuit.act('sniff');coco.act('sniff');yield 1.6;emil.act('up');rosa.act('clap');gran.act('sitWave');pip.act('throw');pet.forEach((q,i)=>{const a=i*0.63;q.set(-1.2,2.3,1.0);c.move(q,{u:sin(a)*1.1,v:2.2+cos(a)*0.9,h:0.02,yaw:a*5,roll:a*3},1.4+0.05*i,{arc:1.1,e:'out'});});c.snd('cheer',emil,{vol:0.07,range:22});yield 2;
    /* round and round everybody */const R=[[1.4,3.6],[0,4.2],[-1.3,3.7],[-1.2,1.5],[0,1.6],[1.2,1.6]];biscuit.to([...R,[-0.32,1.75]],0.5,'idle',3,'gallop');yield 0.5;coco.to([...R,[0.3,1.85]],'i','idle',3,'gallop');rosa.act('laugh');pip.act('dance2');emil.act('laugh');yield [biscuit,coco];rosa.act('photo');yield 1.5;pip.act('clap');yield 1.2;coco.to(-0.15,4.9,'i','idle',1.6,'walk');yield rosa.to(0.35,5,'i','idle',1.4);yield 0.4;}},
last:['emil','You may now both have a biscuit. Go in peace and mind the horses.'],
say:`
rosa> They met right here, by the fountain. He offered her a stick. My ex never offered me a stick.
rosa> We've done it four times now. Every time there's a new person who missed it, and she does like the walk.
rosa> She picked the veil herself. By which I mean she didn't eat it.
emil> Notary, thirty years. It's perfectly legal. I wrote it on the good paper.
emil> There are two statues on this square, a gentleman with a pug and a lady with a poodle. The people turn their noses up and the dogs only have eyes for each other. I do this for those two.
emil> Do you, Biscuit, take Coco, to have and to sniff. That's the part where I lose my voice.
emil> I've married two hundred and six couples. None of them ran three times round the priest for joy, and I think that that's a shame.
gran> I knitted them a blanket. One blanket. That's the whole secret, I told them. One.
gran> I cry at all of them. I cried at a bus this morning.
gran> You're a guest too, sweetheart, sit where you like. The bride's side or the biscuit's side.
pip> I'm the petals. I practised at home. There's petals in our toaster.
pip> He ran off in the middle. He always comes back though. That's how you know.
coco> He smelled of soup and he let me go through the door first. I didn't need a second meeting.
biscuit> She sat next to me when I was scared of the vacuum. That's it. That's my whole speech.
pip> If you catch the bone you're next. Do you want to be next?`,
two:[`coco> Do I look nice?
biscuit> You smell incredible.
coco> That isn't what I asked.
biscuit> It's the best thing I know how to say.`,
`emil> Does anybody here know a reason why not?
pip> Biscuit ate my sock.
emil> Any other reason?
pip> It was a good sock.
emil> Noted. We go on.`,
`biscuit> I saw a pigeon. I'm sorry. I came back.
coco> I know. I counted.
biscuit> How far did you get?
coco> Nine. You're getting faster.`]},

/* ---------------------------------------------------------------- Rue Saint-Paul Est: the line for the soup window */
lineup:{cast:{chef:['man',0xf5f2ea,0x3a3a44,{n:3127}],ada:['woman',0xc8503a,0x2a2e3a],kofi:['man',0x2f7f80,0x3a3a44],lou:['casual',0xe2a63c,0x3a4a6a,{s:0.7}],mei:['business',0x74385a,0x2a2e3a],rob:['hoodie',0x6f7f45,0x2a2e3a]},
set(p){p.at(-3.4,1.0);/* the booth: a counter, posts, a striped awning, a pot that steams */for(let i=0;i<7;i++)p.box(-0.72+i*0.24,0.46,0.32,0.225,0.92,0.035,i%2?C.teal:0x3a8f90);p.box(0,0.95,0.36,1.78,0.05,0.34,C.wood);for(const s of [-1,1]){p.box(s*0.82,1.1,0.3,0.07,2.2,0.07,C.cream);p.box(s*0.82,1.0,-0.5,0.07,2.0,0.07,C.cream);p.box(s*0.84,0.5,-0.1,0.035,0.98,0.76,C.teal);}for(let i=0;i<8;i++)p.box(-0.77+i*0.22,2.2,0.22,0.215,0.03,1.25,i%2?C.red:C.cream,0.2);for(let i=0;i<8;i++)p.box(-0.77+i*0.22,1.99,0.86,0.215,0.16,0.02,i%2?C.red:C.cream,0,0,0,0.01);p.solid(1.75,1.0,1.1,0,-0.1);
  p.at(-3.4,1.0,0,0.97);p.cyl(-0.52,0,0.34,0.15,0.2,C.steel,18);p.flat(-0.52,0.34,0.135,C.orange,0.19);for(let i=0;i<4;i++)p.cyl(0.5,i*0.03,0.36,0.045,0.05,i%2?C.cream:C.sky,12,0.075);p.sign('SOUP\nthe one kind',0.86,0.36,{x:0,y:1.0,z:0.63,ink:'#8a2f22'});p.bulb(-0.5,0.98,0.5);p.bulb(0.5,0.98,0.5);
  p.at(4.6,1.0,-0.2);p.round(0.27,0.98,C.wood);p.at(4.6,1.0,0,0.98);p.cyl(0.05,0,0,0.045,0.05,C.sky,12,0.075);p.at(0,0);
  p.parts('bowl',2,(q,i)=>{q.cyl(0,-0.03,0,0.045,0.055,[C.sky,C.mus][i],12,0.078);q.flat(0,0,0.07,C.orange,0.022);});p.parts('puff',4,q=>q.sph(0,0,0,0.075,0xffffff,8,6),i=>[-3.9,1.35,1.2+i*0.18]);},
tick(c,dt){c.sm=(c.sm||0)+dt;c.puff.forEach((q,i)=>{const f=(c.sm*0.35+i*0.25)%1;q.u=-3.92+0.06*sin(f*7+i);q.h=1.16+f*0.75;q.k=sin(f*PI)*0.9;});},
*act(c){const {chef,ada,kofi,lou,mei,rob,bowl}=c;let Q=[ada,kofi,lou,mei];const S=i=>[-2.45+i*0.92,1.95+0.12*(i%2)];chef.at(-3.4,0.75,'o','barista');Q.forEach((q,i)=>q.at(...S(i),'l',c.pick(['idle','watch','idle2'])));rob.at(4.3,1.7,'r','look');bowl.forEach(b=>b.hide());let n=0;c.puff.forEach((q,i)=>q.set(-3.92,1.35,1.2+i*0.18));
  const fill=()=>Q.forEach((q,i)=>q.to(...S(i),'l',c.pick(['idle','watch','armsX','look','idle2']),0.8));
  while(!c.over){const a=Q.shift(),b=bowl[n++%2];yield a.to(-3.15,1.95,[-3.4,0.75],'idle',0.8);chef.act('talk');yield 1.6;chef.act('scoop');yield 0.1;chef.act('barista');c.snd('clack',chef,{vol:0.05,range:10});yield 1.6;b.hold(a,{f:0.3,y:0.8});a.act('cartIdle');chef.act('present');fill();yield 1;
    /* somebody tries to slip in */if(n%3===2){rob.to(-1.9,2.7,[-2.45,1.95],'idle',1.5);yield rob;rob.act('look');yield 0.9;Q.forEach(q=>q.act('point'));chef.act('point');yield 1.9;rob.act('shrug');yield 1;rob.to([[1.2,2.9],[S(Q.length)[0],S(Q.length)[1]]],'l','hips',1.2);Q.push(rob);}
    yield a.to([[-2.2,3.1],[c.r(0.6,3),3.4]],'o','sip',0.8);b.hold(a,{f:0.17,y:0.98});yield 1.8;a.act('up');yield 0.2;b.hide();yield 1.1;a.act(c.pick(['dance2','hair','clap']));yield 2;
    if(Q.length<4&&!Q.includes(rob)||a!==rob){Q.push(a);const i=Q.length-1;a.to([[S(i)[0]+0.4,3.1],S(i)],'l','idle',1);}else rob.to(4.3,1.7,'r','look');yield 0.8;}},
last:['chef','That is the pot. You can all see the bottom of it. Tomorrow, my loves.'],
say:`
chef> One soup. People ask me what kind, and I say, today's.
chef> I'm one step ahead of the carrots at all times. That's the whole business.
chef> A man came every day for a year and never spoke. On the last day he said, more pepper. I think about him every time I hold the pepper.
chef> People have been queuing on this street since sixteen something. It used to be for salt and for news. I do both.
ada> I've been round four times. You eat walking to the back. It's a circle, really. It's a hobby.
ada> I tell people I come for the soup. I'm new. It's the only place in the city where I always have somebody in front of me and somebody behind.
kofi> The trick's to let the kid go ahead of you. You get the bigger ladle. He's watching, that chef.
kofi> I closed my shop to come here. The sign says back in ten minutes. It's said that since noon.
lou> It's got a letter in it if you look. I got a Q. What can you even do with a Q?
lou> I'm saving my place with my shoe. Don't sniff it. All right, once.
mei> My meeting's in four minutes and there are three people. I'm going to be a person who eats soup. I've decided.
mei> You can tell everything about people from how they hold a hot bowl. Look at her. Both hands. I'd trust her with my keys.
rob> I wasn't pushing in. I was admiring the front.
rob> I went to the back like they told me, and there was a man there with a joke about a lobster. So who won?`,
two:[`ada> Is it the same as yesterday?
chef> It is yesterday. I put today in it.
ada> It's better.
chef> That's what yesterday's for.`,
`mei> Are you in the line?
kofi> I'm the line.
mei> Is it moving?
kofi> Does it matter?`,
`lou> Can I have the big spoon?
chef> What'll you do with it?
lou> Eat faster.
chef> Then no. The small one.`]},

/* ---------------------------------------------------------------- Rue Saint-Paul Ouest: a piano, delivered to the wrong address */
piano:{cast:{milo:['worker',0x6a5a4a,0x3a3a44,{hat:'cap'}],bram:['worker',0x6a5a4a,0x3a3a44],cleo:['woman',0x3a66a4,0x2a2e3a]},
set(p){p.at(0,0);p.part('pno',q=>{const w=0x4a2a1c,W=0x5c3524;q.box(0,0.12,0,1.6,0.05,0.74,C.oak);for(const x of [-0.68,0.68])for(const z of [-0.28,0.28]){q.add(new q.T.CylinderGeometry(0.055,0.055,0.04,12).rotateZ(PI/2),C.black,q.M(x,0.055,z));}q.box(0,0.72,-0.14,1.44,1.15,0.3,w,0,0,0,0.02);q.box(0,1.31,-0.13,1.52,0.045,0.38,W,0,0,0,0.014);for(const s of [-1,1]){q.box(s*0.7,0.5,0.03,0.06,0.7,0.5,W,0,0,0,0.015);q.box(s*0.7,0.84,0.17,0.075,0.1,0.38,W,0,0,0,0.02);}q.box(0,0.77,0.17,1.36,0.05,0.34,w);q.box(0,0.815,0.24,1.3,0.03,0.16,C.white);for(let i=0;i<24;i++)if(![2,6,9,13,16,20,23].includes(i))q.box(-0.6+i*0.052,0.838,0.205,0.022,0.022,0.09,C.black,0,0,0,0.003);q.box(0,1.0,0.03,1.3,0.27,0.02,W,-0.1);for(const s of [-1,1]){q.rod([s*0.42,1.08,0.04],[s*0.42,1.08,0.12],0.012,C.gold);q.cyl(s*0.42,1.08,0.12,0.02,0.08,C.cream,8);}q.box(0,1.13,0.05,0.4,0.24,0.012,C.cream,-0.16);},[0,1.7],{sh:[1.8,0.9]});
  p.part('note',q=>q.box(0,0,0,0.17,0.22,0.008,C.white));p.at(-7.3,0.9);p.stool(C.dark,0.5);p.at(7.3,0.9,-0.2);p.suitcase(C.dark,0.4,0.3,0.16);p.solid(0.4,0.2,0.3);p.part('seat',q=>{q.cyl(0,0.44,0,0.18,0.06,C.red,16);for(let i=0;i<3;i++){const a=i*TAU/3;q.rod([cos(a)*0.08,0.45,sin(a)*0.08],[cos(a)*0.17,0,sin(a)*0.17],0.017,C.dark);}},null,{sh:[0.34,0.34]});},
tick(c){if(c.push){const s=c.push,u=s>0?Math.max(c.milo.uv()[0],c.bram.uv()[0])+1.18:Math.min(c.milo.uv()[0],c.bram.uv()[0])-1.18;c.pno.u=u;c.pno.roll=0.008*sin(u*9);}},
*act(c){const {milo,bram,cleo,pno,note,seat}=c;const ends=[-5.2,5.2];let i=0;pno.set(-5.2,1.7);cleo.at(-3.6,3,'l','idle');milo.at(-6.6,1.5,'r');bram.at(-6.6,2.1,'r');seat.hide();const A=[['number','fifteen','Forty one? It says fourteen.'],['name','street','Wrong end. She meant the other end.']];
  while(!c.over){const s=i%2?-1:1,g=ends[i%2?0:1];i++;milo.to(pno.u-s*1.18,1.45,s>0?'r':'l','cartPush');bram.to(pno.u-s*1.18,2.0,s>0?'r':'l','cartPush');yield [milo,bram];note.hold(cleo,{f:0.24,y:0.95,pitch:-0.4});c.push=s;c.snd('creak',pno,{vol:0.05});
    for(let k=0;k<3;k++){const t=pno.u+(g-pno.u)*[0.36,0.55,1][k]-s*1.18;cleo.to(t+s*2.9,3.1,null,'mapH',0.75);milo.to(t,1.45,null,'cartPush',0.62,'cartPush');bram.to(t,2.0,null,'cartPush',0.62,'cartPush');yield [milo,bram];if(k<2){milo.act('hair');bram.act('stretch');cleo.act('point');yield 2.2;}}c.push=0;
    yield cleo.to(pno.u+s*0.6,3.0,'i','lookUp');yield 1.4;cleo.act('mapH');yield 1.6;cleo.say(A[i%2][2]);cleo.act('shrug');milo.act('hips');bram.act('hair');yield 2.6;
    /* well, since it is here */yield bram.to([[pno.u-s*1.3,2.7],[pno.u,2.72]],'i','idle');seat.set(pno.u,2.45);bram.seatOn(pno.u,2.45,0.5,'i','piano');note.hide();milo.to(pno.u-1.1,2.6,pno,'bop');cleo.to(pno.u+1.15,2.9,pno,'bop');yield 4;cleo.act('dance2');yield 3;milo.act('clap');yield 2.4;cleo.act('laugh');bram.stand();bram.at(pno.u,2.8,'i','stretch');seat.hide();yield 1;}},
last:['cleo','She called. She has moved to the second floor. We are leaving it here tonight and so are you.'],
say:`
milo> Two hundred and thirty kilos. The number on the paper's a one or a seven. We've been to both.
milo> I did furniture for ten years and nobody ever danced behind a fridge.
milo> Every time we stop someone tells us about their grandmother. I know all the grandmothers on this street.
milo> He plays with those hands. I've seen him open a tin of paint with those hands.
bram> I had lessons until I was eleven, then we moved, and the piano didn't. This one's only borrowed me.
bram> It's a bit flat on the G. So am I. We get along.
bram> The tune? It's what my mother hummed when she did the windows. I don't think it has a name. Give it one.
bram> The wheels hate these stones. Merchants rolled barrels down here for two centuries, and I bet they hated them as well.
cleo> Whoever holds the paper is the one who's wrong. Today it's me.
cleo> A lady's waiting for it. She's ninety. She's learning. She said, don't rush, dear, I've only just found the time.
cleo> I counted. Eleven people stopped walking. Eleven. On a weekday. All he played was four notes.
cleo> I'd call her but the number's inside the piano.
cleo> We could've been done by lunch. I've had a much better day than that.
milo> If you hear it at night, that's us. We're probably lost again.`,
two:[`milo> Left hand down.
bram> It's a piano, Milo. Which left hand?
milo> Your left hand.
bram> That one's holding up the piano.`,
`cleo> It says next to the flower shop.
bram> There's no flower shop.
cleo> There's a woman with flowers.
bram> She's walking.
cleo> Then we'd better hurry.`,
`milo> What if we just kept it?
cleo> Where?
milo> Here.
cleo> In the street?
milo> People keep all sorts in the street. Look at us.`]},

/* ---------------------------------------------------------------- Rue de la Commune Est: the match, on a television put out on the pavement */
watchparty:{cast:{denis:['man',0xb8322e,0x2a2e3a,{hat:'cap'}],lise:['woman',0xb8322e,0x3a3a44],amir:['hoodie',0x3a66a4,0x2a2e3a],josee:['casual',0xf0e6d2,0x3a3a44],tom:['casual',0xb8322e,0x3a4a6a,{s:0.68}]},
set(p){p.at(-3.9,2.0,PI/2);p.crate(0.62,0.34,0.46,C.wood);p.at(-3.9,2.0,PI/2,0.34);p.crate(0.62,0.3,0.46,C.oak);p.at(-3.9,2.0,PI/2,0.64);p.tv(0x9a5a34);p.solid(0.75,0.5,1.2);p.at(-4.35,2.0);p.tube([[0,0.95,0.1],[-0.2,0.4,0],[-0.3,0.03,-0.4],[-0.3,0.02,-1.6]],0.012,C.black,5);
  p.at(0,0);const scr=(q,col)=>{q.e=-1.3;q.box(0,0,0,0.43,0.33,0.008,col,0,0,0,0.016);};p.part('ice',q=>{scr(q,0xeef6fa);q.e=-1.5;q.box(0,0,0.006,0.012,0.32,0.004,C.red);q.box(-0.14,0,0.006,0.008,0.32,0.004,C.blue);q.box(0.14,0,0.006,0.008,0.32,0.004,C.blue);q.ring(0,0,0.006,0.05,0.004,C.blue,0,0,16,4);q.e=0;});p.parts('pl',4,(q,i)=>{q.e=-1.2;q.box(0,0,0,0.026,0.045,0.006,i%2?C.blue:C.red,0,0,0,0.004);q.sph(0,0.032,0,0.011,0xffd9b0,6,5);q.e=0;});p.part('fuzz',q=>{scr(q,0x9aa0a8);for(let i=0;i<40;i++){q.e=-(0.4+(i*7%10)/6);q.box(-0.19+((i*37)%100)/100*0.38,-0.14+((i*61)%100)/100*0.28,0.005,0.05,0.014,0.003,i%2?0xffffff:0x30343c,0,0,0,0.002);}q.e=0;});
  p.at(-1.5,1.55,-PI/2);p.chair(C.mus);p.at(-1.5,2.5,-PI/2);p.crate(0.42,0.44,0.42,C.wood);p.solid(0.42,0.42,0.44);p.at(-0.4,1.5,-PI/2);p.bench(0.9,C.green);p.at(0.9,2.9,0.3);p.round(0.28,0.72,C.wood);p.at(0.9,2.9,0,0.72);p.cyl(0,0,0,0.11,0.07,C.red,14,0.15);for(let i=0;i<12;i++)p.sph(0.09*sin(i*2.4)*(0.3+(i%3)/3),0.08+0.02*(i%2),0.09*cos(i*2.4)*(0.3+(i%3)/3),0.026,C.gold,6,5);p.bottle(0.2,0,0.05,C.green);
  p.at(3.6,0.9);for(const s of [-1,1])p.rod([s*0.7*0,0,0],[0,2.3,0],0.02,C.dark);p.base(0.16);p.at(3.6,0.9,0,2.28);p.tube([[0,0,0],[-1.7,-0.22,0.4],[-3.4,-0.28,0.7],[-5.2,-0.1,0.9]],0.007,C.black,4,24);const q=[C.red,0xffd58a,C.sky,0xffd58a];for(let i=1;i<11;i++){const t=i/11,x=-5.2*t,y=-0.95*t*(1-t)*1.0-0.1*t;p.bulb(x,y-0.05,0.95*t*(1.6-0.6*t)*0.9,q[i%4],0.035);}},
tick(c,dt){c.tk=(c.tk||0)+dt;const t=c.tk,on=c.sig,X=(q,x,y,z)=>q.set(-3.9+0.235+z,2.0+0.07-x,0.64+0.28+y,PI/2);X(c.ice,0,0,0.001);X(c.fuzz,0,0.004*sin(t*60),0.002);c.ice.k=on?1:0;c.fuzz.k=on?0:1;c.pl.forEach((q,i)=>{X(q,0.15*sin(t*(0.7+i*0.2)+i*1.7),0.09*sin(t*(0.9+i*0.13)+i*2.6)-0.01,0.012);q.k=on?1:0;});},
*act(c){const {denis,lise,amir,josee,tom}=c;c.sig=1;denis.at(-3.55,0.95,'o','yogaT');lise.seatOn(-1.5,1.55,0.46,'l','sit');amir.seatOn(-1.5,2.5,0.44,'l','sit');josee.seatOn(-0.4,1.5,0.46,'l','sitSip');tom.at(0.4,2.4,'l','watch');const V=[lise,amir,josee],P=['yogaT','up','hang','scratch'];let n=0;
  while(!c.over){const pose=P[n++%4];denis.act(pose);c.sig=1;lise.act('sitLean');amir.act('sitSip');josee.act('sit');tom.act('watch');yield 5;amir.act('sitPoint');lise.act('sitTalk');yield 3;josee.act('sitTilt');tom.act('hop');yield 2.6;
    if(n%2){/* a goal, and everybody up, and so is he */V.forEach(q=>q.act('sitLean'));yield 1.4;c.snd('cheer',lise,{vol:0.1,range:26});V.forEach((q,i)=>{q.stand();q.at(-1.05+i*0.45,[1.6,2.6,1.75][i],'l','up');});tom.act('up');yield 0.7;denis.act('dance2');yield 0.5;c.sig=0;yield 1.1;V.forEach(q=>q.act('point'));tom.act('hair');denis.act('shrug');yield 1.8;}
    else{/* he has an itch */denis.act('scratch');c.sig=0;yield 0.5;V.forEach(q=>q.act('sitPoint'));tom.act('point');yield 2.2;denis.act('hair');yield 1;}
    for(let k=0;k<3;k++){denis.act(P[(n+k)%4]);c.sig=k===2?1:0;if(k===1){c.sig=1;yield 0.35;c.sig=0;}yield 0.9;}
    denis.act(P[(n+2)%4]);n+=2;tom.act('clap');yield 0.8;if(!lise.seat){lise.seatOn(-1.5,1.55,0.46,'l','sitLaugh');amir.seatOn(-1.5,2.5,0.44,'l','sit');josee.seatOn(-0.4,1.5,0.46,'l','sitLaugh');}yield 2;}},
last:['lise','Full time. Unplug it. Denis, you can put your arm down now. Denis.'],
say:`
denis> If I put this arm down we lose the picture. I've been like this since the second period. I'm part of the television now.
denis> I haven't seen one minute of it. I can tell by their faces. I like watching it that way.
denis> My nose. Would you? No, you're too short. It's all right. It's passed.
denis> My father stood on a roof in Rosemont holding a coat hanger in seventy nine. It's in the family.
lise> The cable's out in the whole building so we brought the set down. Best thing that ever happened to the building.
lise> I've lived across the hall from Josée for eleven years. I learned her name an hour ago.
lise> People used to stand right here to watch the ships come in. All shouting at once. Same thing, smaller ships.
amir> I don't know the rules. I shout when they shout. It's been a very good night.
amir> In my country we did this for football, thirty of us and one set, and a car battery. The picture was the size of a biscuit.
josee> I brought down a chair for me and then a bench in case. You should always bring the bench in case.
josee> We're losing by three. Nobody's leaving. That's not about the hockey, is it?
tom> When Denis sneezed we missed a goal. We've forgiven him. Mostly.
tom> I'm allowed up until the end. Nobody's said the end of what.
tom> You can sit at the front. You're not tall and you don't talk.`,
two:[`lise> Left a bit, Denis.
denis> My left?
lise> The television's left.
denis> The television's facing me.
lise> Then right.`,
`amir> Why is he sitting in the box?
josee> He did something bad.
amir> For how long?
josee> Two minutes.
amir> That's it? I'd do bad things every day.`,
`tom> Are we winning?
lise> We're having a lovely time.
tom> So no.
lise> So no.`]},

/* ---------------------------------------------------------------- Rue de la Commune Ouest: a bathtub puts out to sea */
bathtub:{cast:{hana:['woman',0x3a66a4,0x2a2e3a],obi:['man',0xf0e6d2,0x3a4a6a],fin:['casual',0xe2a63c,0x2a2e3a,{s:0.68}],wil:['hoodie',0x4a8a5a,0x3a3a44,{s:0.7}]},
set(p){p.at(0,0);p.part('tub',q=>{const P=[],n=26,rx=0.86,rz=0.42,prof=[[0.55,0.2],[0.82,0.28],[0.95,0.46],[1,0.66],[1.06,0.69],[1.03,0.71],[0.93,0.68],[0.86,0.44],[0.7,0.32],[0.01,0.3]];for(let i=0;i<n;i++)for(let j=0;j<prof.length-1;j++){const k=(a,b)=>{const t=a/n*TAU,[r,y]=prof[b],up=y>0.5?0.09*Math.pow(abs(cos(t)),3):0;return [cos(t)*rx*r,y+up,sin(t)*rz*r];},A=k(i,j),B=k(i+1,j),D=k(i,j+1),E=k(i+1,j+1);P.push(...A,...D,...B,...B,...D,...E);}const g=new q.T.BufferGeometry();g.setAttribute('position',new q.T.Float32BufferAttribute(P,3));g.computeVertexNormals();q.add(g,C.white);for(const x of [-1,1])for(const z of [-1,1]){q.tube([[x*0.5,0.3,z*0.24],[x*0.62,0.2,z*0.3],[x*0.58,0.1,z*0.3]],0.035,C.gold,6);q.add(new q.T.CylinderGeometry(0.06,0.06,0.04,12).rotateX(PI/2),C.black,q.M(x*0.58,0.06,z*0.3));}
    q.rod([-0.72,0.6,0],[-0.72,2.05,0],0.02,C.wood,8);q.cut([[0,0],[0.72,0.08],[0.02,0.86]],C.red,0.014,q.M(-0.7,1.06,0));q.cut([[0,0],[-0.3,0.06],[0,0.5]],C.cream,0.014,q.M(-0.74,1.12,0));q.sph(-0.72,2.08,0,0.04,C.gold,8,6);q.rod([0.74,0.7,0],[0.74,0.92,0],0.022,C.gold,8);q.rod([0.74,0.92,0],[0.6,0.92,0],0.018,C.gold,8);},[0,2],{sh:[1.8,0.95]});
  p.parts('oar',2,q=>{q.rod([0,0,-0.35],[0,0,0.72],0.016,C.wood,7);q.box(0,0,0.84,0.12,0.018,0.28,C.mus,0,0,0,0.007);});p.parts('wave',6,(q,i)=>{const P=[];for(let k=0;k<=8;k++)P.push([-0.5+k/8,0.2+0.09*sin(k/8*TAU+i)]);P.push([0.5,0],[-0.5,0]);q.cut(P,[C.sky,0x5f9fc4][i%2],0.02);},i=>[-2.4+i*0.95,2.75],{sh:[0.9,0.1]});
  p.part('hat',q=>{q.cut([[-0.19,0],[0.19,0],[0.06,0.06],[0,0.19],[-0.06,0.06]],C.cream,0.13);});p.part('pail',q=>q.bucket(C.red,C.sky,0.2));p.parts('drop',4,q=>q.sph(0,0,0,0.07,C.sky,8,6));p.at(4.1,1.2,0.2);p.cut([[-0.5,0],[0.5,0],[0.42,0.24],[0.12,0.3],[0,0.42],[-0.2,0.28],[-0.45,0.22]],C.straw,0.05);p.rod([0,0.3,0],[0.05,0.95,0],0.03,C.dark,6);for(let i=0;i<5;i++){const a=i*TAU/5+0.3;p.box(0.05+cos(a)*0.17,1.0+sin(a)*0.06,0,0.36,0.02,0.09,C.leaf,0,0,a*0.5-0.8,0.006);}p.solid(0.9,0.2,0.9);p.at(4.1,1.2,0.2);p.sign('LAND',0.4,0.17,{y:0.2,z:0.05});},
tick(c,dt){c.tm=(c.tm||0)+dt;const t=c.tm,s=c.storm||0;c.wave.forEach((q,i)=>{q.u=-2.4+i*0.95+0.22*sin(t*1.3+i*0.9);q.h=0.05+0.05*sin(t*2+i*1.3)*(1+s*1.8)+s*0.08;});c.tub.roll=0.03*sin(t*1.4)*(1+s*4);c.tub.pitch=0.02*sin(t*1.9)*(1+s*3);const k=c.row||0;c.rp=(c.rp||0)+dt*2.2*k;c.oar.forEach((o,i)=>{const z=i?1:-1,a=sin(c.rp),b=cos(c.rp);o.set(c.tub.u+0.08,2+z*0.38,0.8+0.02*b,(i?0:PI)+z*a*0.55,0.42+0.2*b);});},
*act(c){const {hana,obi,fin,wil,tub,hat,pail,drop}=c;tub.set(0,2);c.wave.forEach((q,i)=>q.set(-2.4+i*0.95,2.75,0.05));hana.seatOn(0.12,2,0.44,'r','reins');hat.hold(hana,{f:0,y:1.02});obi.at(-3.3,2.5,'r','idle');fin.at(2.6,1.2,'l','binoc');wil.at(3.2,2.6,'l','idle');pail.set(3.55,2.9,0);drop.forEach(q=>q.hide());c.storm=0;c.row=1;
  while(!c.over){c.row=1;hana.act('reins');obi.act('dj');yield 5;fin.act('callOut');yield 1.4;hana.act('sitPoint');c.row=0.2;yield 1.6;fin.act('binoc');c.row=1;hana.act('reins');yield 3;
    /* weather */obi.act('up');c.storm=1;hana.act('sitLean');c.row=1.9;wil.to(1.9,2.7,tub,'idle',1.6);pail.hold(wil,{f:0.28,y:0.55});yield wil;yield 0.7;wil.act('throw');drop.forEach((q,i)=>{q.set(1.6,2.6,0.6);c.move(q,{u:0.35-i*0.18,v:2+0.1*i,h:0.85},0.55+i*0.06,{arc:0.55,e:'l'});});c.snd('drip',tub,{vol:0.1});yield 0.62;drop.forEach(q=>q.hide());hana.act('sitShrug');yield 1.1;fin.act('laugh');wil.act('hop');yield 2.2;c.storm=0;obi.act('hair');c.row=0;hana.act('sitLaugh');yield 2;wil.to(3.2,2.6,'l','idle');yield wil;pail.set(3.55,2.9,0);
    /* and land ahoy: pushed along to the island */fin.to(3.4,1.9,tub,'callOut',1.5);obi.to(-1.3,2,'r','cartPush');yield obi;c.row=1;hana.act('reins');c.go=1;obi.to(0.7,2,null,'idle',0.55,'cartPush');const m=c.move(tub,{u:2.0},3.6,{e:'l'});for(let i=0;i<36;i++){hana.seatOn(tub.u+0.12,2,0.44,'r','reins');yield 0.1;}yield m;c.row=0;hana.act('sitWave');[obi,fin,wil].forEach(q=>q.act('up'));yield 2.6;obi.act('puff');yield 1.6;hana.act('sitStretch');obi.to([[0.9,3.4],[3.3,3.2],[3.4,2.2]],'l','idle');yield obi;obi.to(1.6,2.35,null,'idle',0.55);const b=c.move(tub,{u:0},3.4,{e:'l'});for(let i=0;i<34;i++){hana.seatOn(tub.u+0.12,2,0.44,'r','sitSip');yield 0.1;}yield b;fin.to(2.6,1.2,'l','binoc');obi.to([[1.4,3.5],[-3.3,3.4],[-3.3,2.5]],'r','idle');yield obi;}},
last:['hana','Home port. All hands dry off. The captain needs her bath back.'],
say:`
hana> We leave for Portugal every afternoon at three. We've been as far as the tree.
hana> It's a good tub. It's been in the family since 1931, and it's never sunk, which is more than you can say for my uncle's boat.
hana> I was going to have it taken away. Then Fin looked at it and said, where does it go? I couldn't think of one good answer except this.
hana> Every one of these big stone houses had its face to the water. The whole street was looking out for ships. We're just keeping up the habit.
obi> Today I'm the wind. I've also been a whale. The whale's harder on the back.
obi> I work nights in a hospital. This is what I do so that I can.
obi> If you want a job we've got an opening for a sea monster. You'd only have to stand there. No, a bit crosser than that.
obi> You pull the blue cloth like this and it's calm. Like this and somebody's going to be sick.
fin> Mine are the good eyes. I saw Portugal twice. It's got a bin.
fin> When it's a storm you have to believe it or it's only a bucket.
fin> We need somebody who can smell land. Do you know anyone?
wil> I'm the storm. I'm four litres.
wil> She said not in the face. The sea doesn't know about faces.
wil> My dad says that we can't afford a holiday this year. I've been away every day since Monday.`,
two:[`hana> What's our position?
fin> We're next to the lamppost.
hana> And our heading?
fin> The other lamppost.`,
`wil> Is it time for the storm?
obi> Let her have a minute.
wil> She's had a minute.
obi> Let her have the good minute.`,
`fin> Captain, what's on the other side?
hana> More of this, I expect. With different bread.
fin> Do they know we're coming?
hana> Nobody ever does. That's the best part.`]},

/* ---------------------------------------------------------------- Rue Notre-Dame Ouest: put your head through the hole */
cutout:{cast:{ozzy:['man',0xc8503a,0x26242b,{hat:'top'}],bea2:['woman',0x3a66a4,0x3a3a44],marv:['man',0x6f7f45,0x3a3a44],jun:['casual',0xe2a63c,0x2a2e3a,{s:0.72}]},
set(p){p.at(0,1.25);const B=[[-1.45,0.05],[1.45,0.05],[1.45,1.86],[1.0,2.08],[0,2.18],[-1.0,2.08],[-1.45,1.86]],h=[[-0.72,1.44,0.25],[0.62,1.44,0.25]];p.cut(B,C.sky,0.03,undefined,h);const F=(P,col,z=0.02)=>p.cut(P,col,0.012,p.M(0,0,z)),O=(x,y,a,b,col,z)=>F(p.oval(x,y,a,b),col,z);
  /* sand, sea and a sun */F([[-1.43,0.07],[1.43,0.07],[1.43,0.42],[0.6,0.5],[-0.4,0.4],[-1.43,0.48]],C.straw,0.018);F([[-1.43,0.48],[-0.4,0.4],[0.6,0.5],[1.43,0.42],[1.43,0.8],[-1.43,0.8]],0x4a90b0,0.016);O(1.1,1.8,0.14,0.14,C.gold,0.02);
  /* the strong man, his bar over his head */const k=C.skin;for(const s of [-1,1]){F([[-0.72+s*0.05,0.22],[-0.72+s*0.24,0.22],[-0.72+s*0.24,0.62],[-0.72+s*0.02,0.66]],k,0.022);F([[-0.72+s*0.24,1.12],[-0.72+s*0.5,1.34],[-0.72+s*0.46,1.84],[-0.72+s*0.34,1.84],[-0.72+s*0.36,1.4],[-0.72+s*0.2,1.24]],k,0.022);O(-0.72+s*0.43,1.42,0.085,0.12,k,0.024);}F([[-1.0,1.18],[-0.44,1.18],[-0.5,0.8],[-0.46,0.56],[-0.98,0.56],[-0.94,0.8]],C.cream,0.026);for(let i=0;i<3;i++)F([[-0.97+i*0.02,1.12-i*0.2],[-0.47-i*0.02,1.12-i*0.2],[-0.48-i*0.02,1.03-i*0.2],[-0.96+i*0.02,1.03-i*0.2]],C.red,0.034);F([[-1.36,1.84],[-0.08,1.84],[-0.08,1.89],[-1.36,1.89]],C.black,0.036);O(-1.3,1.86,0.12,0.12,C.black,0.04);O(-0.14,1.86,0.12,0.12,C.black,0.04);
  /* the lady with the tail */F([[0.34,1.2],[0.9,1.2],[0.82,0.86],[0.9,0.6],[0.62,0.3],[0.3,0.22],[0.24,0.36],[0.44,0.5],[0.36,0.86]],0x3f9a7a,0.024);F([[0.36,1.22],[0.88,1.22],[0.84,1.02],[0.4,1.02]],k,0.028);O(0.49,1.09,0.1,0.075,C.pink,0.034);O(0.75,1.09,0.1,0.075,C.pink,0.034);F([[0.3,0.4],[0.02,0.52],[0.08,0.3],[0.0,0.1],[0.32,0.2]],0x2f7f6a,0.028);for(let i=0;i<9;i++)O(0.48+(i%3)*0.13,0.86-((i/3)|0)*0.13,0.05,0.035,0x5fbf97,0.032);F([[0.9,1.18],[1.16,0.98],[1.1,0.9],[0.86,1.06]],k,0.022);O(1.2,0.94,0.09,0.07,C.orange,0.03);
  for(const [x,y,r] of h)p.ring(x,y,0.02,r+0.012,0.018,C.cream,0,0,26,5);for(const s of [-1,1])p.leg([s*1.2,1.3,-0.03],[s*1.25,0,-0.75],0.05,C.wood);p.solid(2.9,0.2,2);p.sign('ONE HEAD ONE DOLLAR',1.3,0.17,{y:2.02,z:0.03,ink:'#8a2f22',bg:'#f4e3b0'});
  p.at(0.62,0.72);p.box(0,0.1,0,0.7,0.2,0.4,C.wood);p.at(0,0);p.part('cam',q=>{for(let i=0;i<3;i++){const a=i*TAU/3;q.rod([0,1.12,0],[cos(a)*0.36,0,sin(a)*0.36],0.016,C.dark,6);}q.box(0,1.24,0,0.26,0.24,0.2,0x7a4a2c,0,0,0,0.015);q.add(new q.T.CylinderGeometry(0.06,0.07,0.14,14).rotateX(PI/2),C.gold,q.M(0,1.24,-0.16));q.box(0,1.24,0.16,0.3,0.28,0.12,C.black,0,0,0,0.03);},[0,4.1],{sh:[0.6,0.6]});p.part('flash',q=>{q.e=-3;q.sph(0,0,0,0.13,0xfff6dc,8,6);q.e=0;});},
*act(c){const {ozzy,bea2:bea,marv,jun,flash,cam}=c;cam.set(1.75,3.7,0,0.42);ozzy.at(2.05,4.3,[0,1.2],'idle');const Q=[bea,marv,jun],H=[[-0.72,0.9],[0.62,0.9]];Q.forEach((q,i)=>q.at(-2.2-i*0.6,3.9,'r'));let k=0;const IN=(a,i)=>a.to(i?[[2.0,2.2],[1.85,0.6],[0.62,0.86]]:[[-1.9,2.4],[-1.85,0.6],[-0.72,0.86]],'o','idle',1.15),OUT=(a,i,s)=>a.to(i?[[1.85,0.6],[2.0,2.4],s]:[[-1.85,0.6],[-1.95,2.6],s],'l','idle',1.1);
  while(!c.over){const a=Q[k%3],b=Q[(k+1)%3],w=Q[(k+2)%3];k++;w.to(-2.2,3.9,[0,1.2],'laugh');IN(a,0);IN(b,1);ozzy.act('present');yield [a,b];const L=(q)=>q.kid?q.climb(0.45,0.3):0;yield L(a);yield L(b);ozzy.act('photo');a.act('laugh');b.act('nod');yield 1.8;ozzy.act('callOut');yield 1.2;ozzy.act('photo');yield 0.7;flash.set(1.52,3.62,1.5);c.snd('shutter',ozzy,{vol:0.16});yield 0.13;flash.hide();a.act('nod');b.act('laugh');w.act('clap');yield 1.8;ozzy.act('laugh');
    for(const q of [a,b])if(q.h>0)yield q.climb(0,0.3);OUT(a,0,[-1.2,3.7]);OUT(b,1,[2.3,3.4]);yield [a,b];a.turn(ozzy);b.turn(ozzy);ozzy.act('present');yield 0.8;a.act('laugh');b.act('shrug');yield 2.2;a.to([[0,3.3],[2.7,3.6]],'l','idle');yield a;}},
last:['ozzy','No more heads tonight. The mermaid is folding up. Keep your chins high.'],
say:`
ozzy> Step up, step up. One dollar, and for one dollar you're the strongest man in Québec.
ozzy> My aunt painted it in 1968. She'd never seen the sea. She'd never seen a strong man either, she had my uncle.
ozzy> You'd be surprised who wants the tail. Judges, mostly.
ozzy> It's a funny thing. People come round the front and look at the photo and then go very quiet. They're looking at their own happy face.
ozzy> The church bells are free. The heads are a dollar. That's how you can tell us apart.
ozzy> You'd need three boxes. I've got two boxes and I'm willing to kneel.
bea2> I've been the strong man twice. I'm putting it on my door at work.
bea2> When you're behind there you can't see what you look like. You only hear them laughing. It's a lovely way to find out.
bea2> I haven't had my picture taken since the divorce. So, hello. There I am. I've got a moustache.
marv> I came out for a stamp.
marv> The tail suits me. My wife said so. She said it brings out my knees.
marv> My son's fifteen. He hasn't laughed at anything I've done for a year. He laughed so hard he sat down on the kerb.
jun> I have to stand on the box because the mermaid's tall.
jun> I stuck my tongue out for the serious one and did a serious one for the silly one. I don't do what they expect.`,
two:[`marv> Do I smile?
ozzy> He's lifting two hundred kilos.
marv> So no.
ozzy> So through the pain.`,
`bea2> Which one do you want to be?
jun> Can I be the sun?
bea2> The sun hasn't got a hole.
jun> We could cut one.
ozzy> You could not.`,
`ozzy> Chin up, sir. Lovely. And think of something you've lost.
marv> My stamp.
ozzy> There it is. That's the face.`]},

/* ---------------------------------------------------------------- Rue Notre-Dame Est: a very small demonstration */
protest:{cast:{odile:['woman',0xe07c34,0x2a2e3a],burt:['man',0x4a6a8a,0x3a3a44,{hat:'cap'}],fay:['dress',0x2f7f80,0x3a3a44],gio:['hoodie',0xc8503a,0x2a2e3a],nell:['casual',0xe59aa8,0x3a4a6a,{s:0.68}]},
set(p){p.at(0,2.4);p.crate(0.62,0.26,0.44,C.wood);p.solid(0.62,0.44,0.26);p.at(0,0);const T=['LONGER\nSUMMERS','NAPS\nNOW','MORE\nBENCHES','SOUP IS A\nHUMAN RIGHT','I AM\nEIGHT'];p.parts('pl',5,q=>{q.rod([0,0,0],[0,1.05,0],0.017,C.wood,7);q.box(0,1.22,0,0.6,0.44,0.02,C.cream,0,0,0,0.008);});c_signs(p,T);p.at(3.9,0.9,-0.4);p.round(0.3,0.72,C.wood);p.at(3.9,0.9,0,0.72);p.cyl(0,0,0,0.1,0.24,C.steel,14,0.09);for(let i=0;i<5;i++)p.mug(-0.2+0.08*i,0,0.14-0.02*i,C.cream,0.03);},
tick(c,dt){if(!c.walk)return;c.ph=(c.ph||0)+dt*0.95;c.W.forEach((a,i)=>{const t=c.ph/2.7+i*TAU/c.W.length,[u,v]=[2.7*cos(t),2.5+1.25*sin(t)],n=[-2.7*sin(t),1.25*cos(t)];a.slide(u,v);a.yaw=c.yaw+Math.atan2(n[0],n[1]);a.act('walk');});},
*act(c){const {odile,burt,fay,gio,nell,pl}=c;c.W=[odile,burt,fay,gio,nell];c.ph=0;c.W.forEach((a,i)=>{const t=i*TAU/5;a.at(2.7*cos(t),2.5+1.25*sin(t),'o','walk');pl[i].hold(a,{f:0.17,r:0.13,y:0.72,k:a.kid?0.8:1});});
  while(!c.over){c.walk=1;yield 11;c.walk=0;c.W.forEach(a=>a.act('idle'));const s=c.W[c.r(5)|0],R=c.W.filter(a=>a!==s);R.forEach((a,i)=>a.to(-1.8+i*1.2,3.7+0.2*(i%2),[0,2.4],'idle'));yield s.to([[0,3.05]],'i','idle');s.slide(0,2.45);yield s.climb(0.27,0.35);s.turn('o');yield 0.6;s.act('callOut');yield 1.5;s.act('talk2');yield 3.4;R.forEach(a=>a.act('up'));c.snd('cheer',s,{vol:0.06,range:20});yield 1.7;s.act('point');yield 1.6;R.forEach(a=>a.act('nod'));yield 1.8;s.act('bow');yield 1.4;R.forEach(a=>a.act('clap'));yield 1.4;yield s.climb(0,0.3);
    const o=c.W.map(a=>a);const t0=c.ph/2.7;o.forEach((a,i)=>{const t=t0+i*TAU/5;a.to(2.7*cos(t),2.5+1.25*sin(t),null,'idle',1.4);});yield o;}},
last:['odile','We are breaking for supper. The struggle goes on at two tomorrow, after the nap.'],
say:`
odile> We asked for longer summers. City Hall's looking into it.
odile> I started alone with one sign. I walked round in a circle for an hour, and then I had to laugh. Then there was Burt.
odile> They built that hall with a balcony so that somebody'd have somewhere to answer us from. We're patient.
odile> You don't have to win. You have to turn up and mind each other's thermos.
burt> I'm for benches. I've got a bad hip and strong views.
burt> I've written nineteen letters about one bench. They know me by my handwriting. Last week they sent me a birthday card.
burt> We go round this way because Fay gets dizzy the other way. That's what I call a movement.
fay> My mother couldn't vote here till 1940. So I come out and I hold up a bit of cardboard about naps, and I do it properly.
fay> A lady leaned out and shouted, what do you want? And none of us could agree. So she came down with coffee.
gio> Soup is a human right. I got the lettering wrong the first time and it said soap. People agreed with that too.
gio> Loudest I've ever been. I'm shy. I can't even send back a cold coffee.
nell> Mine says that I'm eight. It's just so they know.
nell> I wanted a dog on mine but I can't do legs. Would you walk with us? Then I've got one.
nell> When I grow up I'm going to be in charge of this street, and there'll be a slide.`,
two:[`odile> What do we want?
burt> Benches!
gio> Soup!
odile> When do we want it?
fay> Is there any left?`,
`nell> Is anyone listening?
fay> That man in the window waved.
nell> He's cleaning the window.
fay> He's cleaning it very supportively.`,
`gio> Does it ever work?
burt> See that crossing? That was me. 2009.
gio> Really?
burt> Me and forty others. But I brought the thermos.`]},

/* ---------------------------------------------------------------- Rue Saint-Jacques: a lemonade stand with a share price */
lemonade:{cast:{ella:['casual',0xe2a63c,0x3a4a6a,{s:0.66}],max2:['suit',0x3a4a6a,0x2a2e3a,{s:0.68}],hugh:['suit',0x4a4a56,0x3a3a44],dora:['business',0x74385a,0x2a2e3a]},
set(p){p.at(0,1.3);p.table(1.5,0.6,0.66,C.wood);for(let i=0;i<10;i++)p.box(-0.68+i*0.15,0.42,0.31,0.148,0.46,0.012,i%2?C.mus:C.cream,0,0,0,0.004);p.at(0,1.3,0,0.67);p.lathe([[0.001,0],[0.1,0],[0.125,0.12],[0.1,0.24],[0.11,0.28],[0.1,0.28],[0.09,0.24],[0.001,0.22]],0xf2dc6a,16);p.ring(0.13,0.15,0,0.055,0.012,0xf2dc6a,0,0,12,5);for(let i=0;i<4;i++)p.cyl(0.32+0.1*(i%2),0,-0.1+0.12*((i/2)|0),0.033,0.09,C.cream,10,0.04);for(let i=0;i<7;i++)p.sph(-0.5+0.085*(i%3)+(i>5?0.08:0),0.04+(i>5?0.07:0),-0.08+0.09*(((i%6)/3)|0),0.043,0xf2cf2a,9,7,0.85);
  for(const s of [-1,1])p.rod([s*0.72,-0.66,-0.2],[s*0.72,1.15,-0.2],0.018,C.wood);p.sign('LEMONADE & CO',1.5,0.32,{y:1.25,z:-0.18,ink:'#b0562a',bg:'#f7e6a0'});
  p.at(-1.75,1.2,0.35);for(const s of [-1,1])p.leg([s*0.3,0,0.12],[s*0.25,1.3,0],0.035,C.dark);p.leg([0,0,-0.34],[0,1.28,-0.02],0.03,C.dark);p.box(0,0.98,0.03,0.72,0.62,0.02,0x2a3a34,0,0,0,0.006);p.solid(0.7,0.4,1.2);p.sign('1.00',0.66,0.56,{y:1.26,z:0.045,bg:'#2a3a34',ink:'#f4f1e8',name:'price',glow:0.3});
  p.at(0,0);p.part('cup',q=>{q.cyl(0,-0.045,0,0.032,0.09,C.cream,10,0.04);q.flat(0,0,0.036,0xf2dc6a,0.045);});p.part('coin',q=>q.add(new q.T.CylinderGeometry(0.035,0.035,0.01,14).rotateX(PI/2),C.gold));p.part('arrow',q=>{q.cut([[-0.04,-0.16],[0.04,-0.16],[0.04,0.02],[0.12,0.02],[0,0.18],[-0.12,0.02],[-0.04,0.02]],C.green,0.02);q.rod([0,-0.6,-0.01],[0,-0.1,-0.01],0.009,C.wood);},[-1.75,1.2,1.5,0.35]);},
*act(c){const {ella,max2:max,hugh,dora,cup,coin,arrow}=c;ella.at(0.1,0.85,'o','idle');max.at(-1.5,1.9,'l','idle');hugh.at(1.6,3.3,'l');dora.at(2.7,3.4,'l');let pr=1;const P=()=>'$'+pr.toFixed(2);c.price.draw(P());arrow.set(-1.75,1.2,1.52,0.35);let k=0;
  while(!c.over){const a=k++%2?dora:hugh,b=a===hugh?dora:hugh;b.to(1.9,3.2,[0,1.3],'watch');yield a.to(0.1,2.15,'i','idle');ella.act('present');yield 1;a.act('hair');yield 1.4;
    /* the price goes up while they look at it */max.to(-1.5,1.85,[-1.75,1.2],'scratch');yield max;pr=Math.round((pr*c.r(1.4,2.1))*4)/4;c.price.draw(P());c.move(arrow,{h:1.72},0.4,{e:'out'});max.act('point');a.act('shrug');yield 1.8;c.move(arrow,{h:1.52},0.5);a.act('talk2');ella.act('armsX');yield 2.2;max.act('nod');yield 0.8;
    a.act('pay');a.act('cartIdle');coin.set(0.1,1.95,0.85);yield c.move(coin,{u:0.1,v:1.45,h:0.72},0.4,{arc:0.25});c.snd('clack',ella,{vol:0.07,rate:1.8,range:10});coin.hide();ella.act('barista');yield 1.6;ella.act('cartIdle');cup.set(0.1,1.6,0.78);yield 0.5;cup.hold(a,{f:0.25,y:0.85});yield a.to(1.0,3.0,'o','sip',0.8);cup.hold(a,{f:0.15,y:1.02});yield 1.9;a.act('up');yield 1.4;cup.hide();
    if(pr>7){/* the crash */max.act('hair');yield 1;pr=0;c.price.draw('FREE');arrow.set(-1.75,1.2,1.62,0.35,0,PI);c.move(arrow,{h:1.3},0.7);ella.act('up');hugh.act('laugh');dora.act('laugh');yield 2.6;pr=0.5;c.price.draw(P());arrow.set(-1.75,1.2,1.52,0.35);max.act('shrug');yield 1.2;}
    a.to(2.8,3.4,'l','idle');yield 0.8;}},
last:['ella','Market closed. We made eleven dollars and we drank nine.'],
say:`
ella> It was a dollar when you got here. You should've got here earlier.
ella> I do the lemons, he does the numbers. If he touched the lemons we'd lose everything.
ella> The secret's salt. A tiny bit. Don't tell the bank.
ella> A man gave us twenty dollars and said keep it. Max wouldn't. He said it'd ruin the graph.
ella> We're saving up for a boat or a rabbit. We'll see how the week goes.
max2> When there are two people waiting it goes up. When Ella smiles it goes up. I don't know why. I'm just reading it.
max2> We crashed at ten past three. We're stronger now. That's what you've got to say.
max2> All the money in Canada used to be on this street. My grandpa said so. I asked him where it went and he said Toronto.
max2> You can buy a share. It's half a lemon and you have to look after it.
hugh> I run a fund with nine zeros and I've been standing here for ten minutes arguing over fifty cents. I haven't felt this awake since I was a boy.
hugh> She looked me right in the eye and said, it's not getting cheaper, sir. I'd hire her tomorrow. She'd hate it.
hugh> I had a stand in Verdun in 1971. Two cents. My father bought all of it, every day. I only found out at his funeral.
dora> It's sour. It's terribly sour. I've had three.
dora> I sign things all day that I can't hold in my hand. This I can hold.`,
two:[`hugh> Two dollars?
ella> It's lemonade.
hugh> It was one dollar.
ella> It was a different you.`,
`max2> We could sell the table.
ella> Then where do we put the lemonade?
max2> On the graph.
ella> Go and wash the cups.`,
`dora> What will you do with all the money?
ella> We're going to buy lemons.
dora> And then?
ella> More lemonade.
dora> I think you've understood it better than we have.`]},

/* ---------------------------------------------------------------- Rue Saint-Antoine Ouest: the lion is learning */
lion:{cast:{wei:['man',0xc8503a,0xc8503a],an:['hoodie',0xc8503a,0xe2a63c],mr_ho:['man',0xf0e6d2,0x26242b,{n:7781}],lily:['casual',0xe2a63c,0x2a2e3a,{s:0.68}]},
set(p){p.at(0,0);p.part('head',q=>{const R=C.red,G=C.gold;q.sph(0,0,0,0.42,R,16,12,0.86);q.box(0,-0.2,0.3,0.6,0.16,0.3,R,0.1,0,0,0.05);q.box(0,-0.02,0.42,0.5,0.1,0.2,G,-0.2,0,0,0.04);for(const s of [-1,1]){q.sph(s*0.19,0.13,0.33,0.115,C.white,12,9);q.sph(s*0.19,0.13,0.42,0.055,C.black,9,7);q.ring(s*0.19,0.13,0.34,0.125,0.028,G,0,0,16,5);q.add(new q.T.ConeGeometry(0.09,0.24,8),G,q.M(s*0.33,0.32,-0.02,0,0,-s*0.5));for(let i=0;i<4;i++)q.sph(s*(0.36+0.03*i),0.0-i*0.1,0.12-0.03*i,0.085,C.white,7,5);}q.sph(0,0.0,0.52,0.06,G,9,7);q.sph(0,0.42,0.12,0.075,G,9,7);q.rod([0,0.36,0.1],[0,0.42,0.12],0.02,G);for(let i=0;i<9;i++){const a=(i/8-0.5)*2.4;q.sph(sin(a)*0.4,0.1+cos(a)*0.3,-0.08,0.085,i%2?C.white:C.orange,7,5);}});
  p.part('jaw',q=>{q.box(0,-0.05,0.1,0.52,0.07,0.34,C.red,0,0,0,0.03);q.box(0,-0.01,0.12,0.44,0.03,0.28,C.pink,0,0,0,0.012);for(let i=0;i<6;i++)q.sph(-0.2+i*0.08,-0.12-0.02*(i%2),0.24,0.05,C.white,7,5);});
  p.parts('hoop',5,(q,i)=>{const P=[],n=10,r=0.42-0.015*i;for(let k=0;k<n;k++){const f=(t,z)=>[cos(t)*r*0.86,sin(t)*r*1.05,z],a=-0.35+k/n*(PI+0.7),b=-0.35+(k+1)/n*(PI+0.7),z=0.2,A=f(a,-z),B=f(b,-z),D=f(a,z),E=f(b,z);P.push(...A,...D,...B,...B,...D,...E);}const g=new q.T.BufferGeometry();g.setAttribute('position',new q.T.Float32BufferAttribute(P,3));g.computeVertexNormals();q.add(g,i%2?C.gold:C.red);for(const a of [-0.35,PI+0.35])for(let k=0;k<3;k++)q.sph(cos(a)*r*0.88,sin(a)*r*1.05,-0.14+k*0.14,0.05,C.white,6,4);});
  p.part('tail',q=>{for(let i=0;i<4;i++)q.sph(0,0.05*i,-0.07*i,0.075-0.008*i,i%2?C.white:C.orange,7,5);});p.part('leaf',q=>{for(let i=0;i<7;i++){const a=i*0.9;q.sph(cos(a)*0.06,0.02*(i%3),sin(a)*0.06,0.065,i%2?0x7fbf5a:0x5fa84a,7,5);}});p.parts('bit',5,q=>q.box(0,0,0,0.09,0.02,0.07,0x7fbf5a,0,0,0,0.006));
  p.at(-3.6,1.2,0.5);p.lathe([[0.001,0.2],[0.2,0.22],[0.29,0.42],[0.27,0.66],[0.001,0.68]],C.red,18);p.ring(0,0.65,0,0.27,0.02,C.gold,PI/2,0,20,5);for(let i=0;i<12;i++)p.sph(cos(i*TAU/12)*0.285,0.58,sin(i*TAU/12)*0.285,0.02,C.gold,6,4);for(let i=0;i<3;i++){const a=i*TAU/3;p.rod([cos(a)*0.2,0.3,sin(a)*0.2],[cos(a)*0.3,0,sin(a)*0.3],0.022,C.dark);}p.solid(0.6,0.6,0.7);},
tick(c,dt){const {wei,an,head,jaw,hoop,tail}=c;c.tl=(c.tl||0)+dt;const t=c.tl,s=c.shake||0,[a,b]=wei.uv();let [e,f]=an.uv(),L=Math.hypot(a-e,b-f)||1;if(L>1.3||L<1.1){const k=(L>1.3?1.3:1.1)/L;e=a+(e-a)*k;f=b+(f-b)*k;an.slide(e,f);L*=k;}const yw=Math.atan2(a-e,b-f),nod=0.12*sin(t*3)+s*0.3*sin(t*13);head.set(a+sin(yw)*0.12,b+cos(yw)*0.12,1.42+wei.h+0.05*sin(t*4)+s*0.06*sin(t*13),yw+s*0.35*sin(t*9),nod,s*0.16*sin(t*7));const jy=yw+s*0.35*sin(t*9);jaw.set(head.u+sin(jy)*0.24,head.v+cos(jy)*0.24,head.h-0.33,jy,0.25+0.25*sin(t*(s?12:3)),0);
  hoop.forEach((h,i)=>{const k=(i+0.75)/5.2,q=0.05*sin(t*5-i*1.1)*(1+s);h.set(a+(e-a)*k,b+(f-b)*k,1.02+wei.h*(1-k)+q-0.1*k,yw,0,0);});tail.set(e-sin(yw)*0.36,f-cos(yw)*0.36,1.1,yw+0.6*sin(t*8));},
*act(c){const {wei,an,mr_ho:ho,lily,leaf,bit}=c;ho.at(-3.6,0.65,'o','drum');ho.seatOn(-3.6,0.62,0.42,0.5,'drum');wei.at(0.6,2.4,'r','up');an.at(-0.85,2.4,'r','cartPush');lily.at(3.2,2.4,'l','fish');bit.forEach(q=>q.hide());c.shake=0;const L=()=>leaf.hold(lily,{f:0.55,y:1.25,k:1});L();const go=function*(u,v,sp){const [a,b]=wei.uv(),d=Math.hypot(u-a,v-b)||1;an.to(u-(u-a)/d*1.45,v-(v-b)/d*1.45,null,'cartPush',sp,'cartPush');wei.to(u,v,null,'up',sp,'walk');yield [wei,an];wei.act('up');an.act('cartPush');};
  while(!c.over){yield* go(1.5,2.0,0.8);yield 0.5;c.shake=1;c.snd('chime',c.head,{vol:0.05});yield 1.3;c.shake=0;yield* go(0.2,3.1,1);yield 0.6;yield* go(1.9,2.5,1.2);
    /* up on his toes for the lettuce */lily.act('fish');wei.turn(lily);yield 0.6;yield wei.climb(0.45,0.35);c.shake=0.5;yield 0.8;const get=c.r()<0.6;if(get){leaf.hide();yield wei.climb(0,0.35);c.shake=1;bit.forEach((q,i)=>{q.set(c.head.u,c.head.v,1.2);c.move(q,{u:c.head.u+sin(i*1.4)*1.3,v:c.head.v+cos(i*1.4)*0.9,h:0.03,yaw:i*2,roll:i},0.9,{arc:0.7,e:'out'});});lily.act('up');c.snd('cheer',lily,{vol:0.05});yield 2;c.shake=0;lily.act('clap');yield 1.4;bit.forEach(q=>q.hide());}
    else{/* the back half was not told */an.act('squat');yield wei.climb(0,0.25);c.snd('thump',wei,{made:1,vol:0.13});lily.act('laugh');yield 1.2;wei.act('hair');an.act('shrug');yield 1.8;ho.act('sitPoint');yield 1.8;ho.act('drum');}
    yield* go(0.4,2.9,0.9);yield* go(-0.6,2.1,0.9);const [a,b]=wei.uv();an.to(a-1.45,b,'r','cartPush',1.2);wei.turn('r');yield an;L();lily.act('fish');yield 1;}},
last:['mr_ho','Enough. The lion eats, the lion sleeps. An, you were a very good bottom.'],
say:`
mr_ho> The front must be brave and the back must be kind. The front gets the clapping. I was the back for thirty years.
mr_ho> You feed the lion a lettuce and he throws it over everybody, and that's luck. So stand close. Nobody minds a bit of salad for luck.
mr_ho> Two streets up is Chinatown. The laundries, the grandfathers, all of it. We practise here because the pavement's wide and the bank doesn't complain.
mr_ho> I made the eyebrows new this winter. A lion without eyebrows, he looks surprised. We can't have him surprised.
mr_ho> When I came I had one shirt and I could do this. They let me sleep in the back with the drum.
wei> I can't see anything except my own shoes. They're good shoes.
wei> I'm an accountant until six. Then I'm the front half of a lion.
wei> Smell that? That's forty years of brave men in there. We've tried soap.
an> You're talking to the back end. My mother comes to every show and tells everybody that's my son, the bottom.
an> You learn to feel it in your hands when he's going to jump. My wife says that I've got better at dinner as well.
an> If you've got a tail already you're ahead of me. What do you do with yours when you're thinking?
lily> The lettuce is mine to carry. That's the most dangerous job.
lily> He doesn't scare me any more. I know both of him.
lily> Look at him when he blinks. Just look at him. You'll forget about Wei completely.`,
two:[`wei> Tell me when you're going to sit.
an> Tell me when you're going to jump.
wei> I'm a lion. I just feel it.
an> Well I'm the lion too, and I felt like sitting.`,
`lily> Is it real?
mr_ho> What do you think?
lily> I think it's Wei and An.
mr_ho> And when the drum starts?
lily> Then it's real.`,
`mr_ho> Again.
wei> Mr. Ho, it's been two hours.
mr_ho> The lion doesn't know what an hour is.
an> The lion's knees do.`]},
};
function c_signs(p,T){T.forEach((t,i)=>p.sign(t,0.56,0.4,{part:p.c.pl[i],y:i===4?1.13:1.42,z:0.014,ink:['#1f4a5a','#8a2f22','#2f5a34','#7a3a12','#5a2a5a'][i]}));}
