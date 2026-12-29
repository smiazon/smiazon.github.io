// js/scenes/i.js: the squares and quays, seven scenes of js/scenes.js (index.js says where)
import {C} from './kit.js';
const PI=Math.PI,TAU=PI*2,abs=Math.abs,sin=Math.sin,cos=Math.cos;
export default {

/* ---------------------------------------------------------------- Champ-de-Mars: the slow motion hundred metres */
slowrace:{cast:{dia:['casual',0xe07c34,0x2a2e3a],rolf:['man',0x3a66a4,0x3a3a44,{n:8118}],tess:['casual',0xe59aa8,0x3a4a6a,{s:0.62}],ref_:['woman',0xf0e6d2,0x3a3a44,{n:9611}],pig:['pigeon',null,null,{s:1}]},
set(p){for(const s of [-1,1]){p.at(3.6,2.9+s*1.7);p.pole(1.5,0.025);p.base(0.15);p.solid(0.2,0.2,1.4);}p.at(3.6,1.2);p.sign('FINISH\nno hurry',0.7,0.36,{y:1.66,z:0.03,yaw:0,ink:'#8a2a2a'});p.at(0,0);for(let i=0;i<4;i++)p.slab(-4.0,1.7+i*0.8,0.05,0.7,C.white,0.014);for(const v of [2.1,3.7])for(let i=0;i<9;i++)p.slab(-3.6+i*0.8,v+0.4,0.5,0.03,C.white,0.013);p.at(-4.6,0.9,0.2);p.table(0.8,0.5,0.66,C.wood);p.at(-4.6,0.9,0.2,0.66);for(let i=0;i<3;i++)p.cyl(-0.2+i*0.2,0,0,0.045,0.12,[C.gold,C.steel,C.brick][i],12,0.06);p.at(-3.5,0.75,0.2);p.sign('100 METRES\n(about 8)\nrecord: 41 minutes',0.72,0.44,{y:1.16,z:0.02,ink:'#2a3a6a'});p.pole(1.12,0.02);p.base(0.15);p.solid(0.2,0.2,1);
  p.at(0,0);p.part('rib',q=>{q.tube([[0,0,-1.7],[0,-0.03,-0.8],[0,-0.03,0.8],[0,0,1.7]],0.018,C.red,5);q.box(0,-0.03,0,0.012,0.09,3.2,C.red,0,0,0,0.003);},[3.6,2.9,1.0]);p.parts('half',2,(q,i)=>{const s=i?1:-1;q.box(0,0,s*0.75,0.012,0.09,1.5,C.red,0,0,0,0.003);});p.part('stop_',q=>{q.add(new q.T.CylinderGeometry(0.055,0.055,0.03,16).rotateX(PI/2),C.gold,q.M(0,0,0));q.add(new q.T.CylinderGeometry(0.045,0.045,0.034,16).rotateX(PI/2),C.white,q.M(0,0,0));q.box(0,0.065,0,0.02,0.03,0.02,C.gold);});},
*act(c){const {dia,rolf,tess,ref_,pig,rib,half,stop_}=c;const Q=[dia,rolf,tess],V=[2.1,2.95,3.75];half.forEach(q=>q.hide());ref_.at(-3.4,1.15,[-3,3],'idle');stop_.hold(ref_,{f:0.26,r:0.12,y:0.95});Q.forEach((a,i)=>a.at(-3.9,V[i],'r','stretch'));pig.at(-4.6,4.3,'r');let k=0;
  while(!c.over){k++;Q.forEach((a,i)=>a.act(['stretch','lift','hop'][i]));yield 2.2;Q.forEach(a=>{a.turn('r');a.act('squat');});ref_.act('up');yield 1.6;ref_.act('callOut');yield 0.5;/* and they are off. it is hard to tell */const win=k%3;const S=[0,1,2].map(i=>i===win?0.36:0.3+0.02*i);Q.forEach((a,i)=>a.to([[3.4,V[i]]],null,'idle',S[i],'run'));ref_.act('watch');yield 5;
    /* somebody else is in this race as well */pig.to([[-3.9,3.35],[0,3.35],[3.9,3.3],[4.6,4.2]],'l','idle',1.5);yield 4;Q[(win+1)%3].say(['Is that a pigeon?','He started late! That is not fair on him.','He is cheating. He is going fast.'][k%3]);yield 3;
    /* a glance to the side takes three seconds */ref_.act('point');yield 3;ref_.act('clap');yield 3.4;ref_.act('hang');yield ()=>Q[win].uv()[0]>3.2||c.over&&Q[win].uv()[0]>1;
    /* through the ribbon */rib.hide();half.forEach((h,i)=>{h.set(3.6,2.9+(i?0:0),1.0,0);h.k=1;c.move(h,{u:4.2,h:0.03,yaw:(i?1:-1)*0.9},3.2,{e:'out'});});c.snd('cheer',ref_,{vol:0.05});Q[win].to(3.9,V[win],null,'up',0.3,'run');ref_.act('up');yield 2.4;Q.forEach((a,i)=>{if(i!==win)a.to(3.3-0.4*i,V[i],null,'up',0.7,'run');});yield Q;yield 0.6;/* and then all at once at the speed of life */Q[win].act('dance2');Q.forEach((a,i)=>i!==win&&a.turn(Q[win]).act('clap'));yield 2.4;Q.forEach(a=>a.act('laugh'));yield 1.6;pig.to([[2,4.3],[-4.6,4.3]],'r','peck',1.4);Q.forEach((a,i)=>a.to([[2.4-i*0.5,V[i]],[-3.9,V[i]]],'r','idle',2.3));yield 1;half.forEach(h=>h.hide());rib.set(3.6,2.9,1.0);yield Q;Q.forEach(a=>a.act('hips'));ref_.act('talk');yield 2.4;}},
last:['ref_','Nobody is out of breath. That is the most beautiful race I have ever timed.'],
say:`
dia> I run marathons. This is the first race where I've seen the trees.
dia> Your whole body wants to go. Going slow's the hard bit, it's all in the back leg.
dia> I was winning, and I looked at the clouds, and he went past me like a glacier.
dia> My phone thinks I'm asleep.
rolf> I've had a new knee since March. In this race I'm as good as anyone alive.
rolf> I do the face as well. You've got to do the face, or it's only walking badly.
rolf> The soldiers did their marching on this field, left right, left right, for a hundred years. I think that they'd have liked an afternoon of this.
rolf> At this speed you can wave to somebody and finish the wave.
tess> I fell over yesterday and it took a minute. I had time to choose where.
tess> The pigeon won. He wins every time and he never collects his cup.
tess> Do it with me! One paw. Now wait. Now the other paw. Oh, you're too good at it.
ref_> I used to teach gym. Faster, I said, for thirty years. I'd like to say sorry to somebody, so I do this.
ref_> Those two lines of stone down there in the grass are the old town wall. For years they were under a car park and nobody knew what they'd parked on.
ref_> The rule's that you may not stop. You can go as slowly as you like, you just can't stop. I find that it covers most things.`,
two:[`tess> Am I winning?
ref_> You're in the lead by a nose.
tess> Whose nose?
ref_> Yours, love.`,
`dia> Did you see that? I overtook him!
rolf> When?
dia> Just now. Since Tuesday.`,
`rolf> My shoe's come undone.
ref_> You've got time.
rolf> I'll do it as I go.
ref_> Rolf. That was poetry.`]},

/* ---------------------------------------------------------------- Place Vauquelin: who blinks first */
staring:{cast:{odile:['woman',0x74385a,0x3a3a44,{n:9611}],marco:['man',0x4a8a5a,0x3a3a44],refe:['worker',0xf0e6d2,0x2a2e3a,{hat:'cap'}],kid_:['casual',0xe2a63c,0x3a4a6a,{s:0.62}],bird_:['pigeon',null,null,{s:0.9}]},
set(p){p.at(0,1.9);p.table(0.7,0.62,0.72,C.wood);p.at(0,1.9,0,0.73);p.slab(0,0,0.16,0.62,C.red,0.004);p.cyl(0.0,0,-0.16,0.05,0.02,C.dark,14);p.cyl(0,0.02,-0.16,0.03,0.05,C.gold,12,0.01);for(const s of [-1,1]){p.at(s*0.78,1.9,-s*PI/2);p.chair(s>0?C.teal:C.mus);}p.at(1.9,0.85,-0.25);p.sign('NO BLINKING\nround 41',0.72,0.4,{y:1.2,z:0.02,ink:'#2a2a2a'});p.pole(1.18,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(-2.1,0.9,0.2);p.bench(1.1,C.green);p.at(-2.0,0.9,0.2,0.47);p.bottle(-0.2,0,0,C.sky);p.cyl(0.1,0,0,0.045,0.09,C.white,12);
  p.at(0,0);p.part('fan_',q=>{const P=[[0,-0.02]];for(let i=0;i<=10;i++){const a=(i/10-0.5)*1.9;P.push([0.24*sin(a),0.24*cos(a)]);}q.cut(P,C.cream,0.008);for(let i=0;i<5;i++){const a=(i/4-0.5)*1.7;q.rod([0,0,0.006],[0.23*sin(a),0.23*cos(a),0.006],0.005,C.wood,4);}});p.parts('ball_',2,(q,i)=>{q.rod([0,-0.14,0],[0,0,0],0.007,C.cream,4);q.sph(0,0.04,0,0.05,i?C.pink:C.red,10,8);});},
*act(c){const {odile,marco,refe,kid_,bird_,fan_,ball_}=c;odile.seatOn(-0.78,1.9,0.46,'r','sit');marco.seatOn(0.78,1.9,0.46,'l','sit');refe.at(0,1.05,'o','idle');kid_.at(0.1,3.1,'i','watch');bird_.at(2.8,3.4,'l','peck');fan_.hide();ball_.forEach(q=>q.hide());let k=0;
  while(!c.over){k++;/* ready */odile.act('sitStretch');marco.act('sitHair');refe.act('talk');yield 2.4;odile.act('sitLean');marco.act('sitLean');refe.act('up');yield 1;refe.act('watch');yield 3.4;refe.slide(0,1.15);refe.act('bow');yield 2;refe.act('nod');yield 1;const m=k%4;
    if(m===1){/* the child tries everything */yield kid_.to(0.0,2.75,'i','up',1.4);yield 1;kid_.act('yogaT');yield 1.2;kid_.act('dance3');yield 1.8;kid_.act('hang');yield 1.4;kid_.act('hips');yield 0.8;kid_.to(1.5,2.6,[0.78,1.9],'dance2',1.4);yield kid_;yield 1.8;marco.act('sitLaugh');}
    else if(m===2){/* a visitor */yield bird_.to([[1.5,2.6],[1.15,2.2]],marco,'look',1.2);bird_.slide(0.86,2.02);yield bird_.climb(0.95,0.45);bird_.slide(0.79,1.92);yield bird_.climb(1.36,0.35);bird_.act('idle');refe.act('hang');kid_.act('point');yield 2;bird_.turn('l');yield 1.4;bird_.act('peck');yield 1.6;refe.act('watch');odile.act('sitLaugh');bird_.act('idle');}
    else if(m===3){/* wind, by the referee: it is in the rules */fan_.hold(refe,{f:0.28,r:0.1,y:0.95});for(let i=0;i<22;i++){refe.turn(i%12<6?odile:marco);refe.act('wipeT');fan_.roll=0.6*sin(i*2.2);yield 0.16;}fan_.hide();refe.act('hips');yield 1.6;odile.act('sitLaugh');}
    else{/* nobody. nobody at all */kid_.act('yawn');yield 2;refe.act('yawn');yield 2.2;kid_.act('grassLie');yield 3;refe.act('scratch');yield 1.4;odile.act('sitLaugh');marco.act('sitLaugh');}
    c.snd('laugh',odile,{vol:0.05});refe.act('up');const w=m===1?odile:marco,l=w===odile?marco:odile;if(m===2){const [u,v]=bird_.uv();bird_.turn('o');yield bird_.climb(0.02,0.5);bird_.h=0;bird_.to([[1.6,2.6],[2.8,3.4]],'l','peck',1.6);}yield 0.7;kid_.at(...kid_.uv(),'i','hop');refe.turn(w);refe.act('present');w.act('sitWave');yield 1.6;l.act('sitShrug');yield 1.2;odile.act('sitTalk');marco.act('sitNod');yield 2.4;refe.at(0,1.05,'o','idle');kid_.to(0.1,3.1,'i','watch',1.4);yield 1.4;}},
last:['refe','Eyes shut, everybody. You have earned it. It is still forty all.'],
say:`
odile> Forty rounds each. We started in the spring.
odile> It's the little scar by his eyebrow that I look at, never the eyes. He told me about it in round nineteen.
odile> You can't stare at a person for four minutes and go on disliking them. I tried it with my landlord.
odile> We were strangers. There was one free chair. He said, you looking at me? I said, yes, and I'm better at it.
marco> She's got green in the left one. Nobody else in this town knows that.
marco> My eyes are watering from the wind. And a bit from round thirty.
marco> A pigeon sat on my head for eleven seconds. I'm telling that at my funeral.
marco> You'd win this. You've never looked away from a sandwich in your life.
refe> The captain on that pedestal there and the admiral across the street have been at it since 1930. Neither of them's blinked. That's where we got the idea.
refe> The rules are no onions, no singing and no compliments. Compliments was a dreadful round.
refe> On weekdays I'm a school photographer. I've got eleven thousand pictures of blinking. This is my holiday.
refe> There was a prison on this ground once, or so they tell me. Now it's two people looking kindly at each other. I call that progress.
kid_> The faces are my department. I've got one that's banned.
kid_> When they get to a hundred they have to get married. I decided.`,
two:[`marco> You blinked.
odile> That was a wink.
marco> Is that allowed?
refe> I'll have to look it up.`,
`kid_> What do you see?
odile> A tired man with nice eyebrows.
marco> My ears aren't in the game.
odile> I know.`,
`odile> Are you sleeping with your eyes open?
marco> Only the one.
refe> Which one?
marco> I'm not telling.`]},

/* ---------------------------------------------------------------- Place De La Dauversière: a hundred candles */
candles:{cast:{gran_:['woman',0x74385a,0x3a3a44,{n:9611}],lou_:['man',0x3a66a4,0x3a3a44],bea_:['casual',0xe2a63c,0x3a3a44],nino:['casual',0x4a8a5a,0x3a4a6a,{s:0.6}]},
set(p){p.at(0,1.7);p.table(1.5,0.8,0.7,C.wood);p.at(0,1.7,0,0.705);p.slab(0,0,1.6,0.9,C.cream,0.006);for(const s of [-1,1])p.box(0,-0.09,s*0.45,1.6,0.2,0.008,C.cream);for(let i=0;i<9;i++)for(const s of [-1,1])p.box(-0.72+i*0.18,-0.17,s*0.456,0.06,0.05,0.006,[C.red,C.teal,C.mus][i%3]);p.cyl(0,0.01,0,0.42,0.13,C.pink,30);p.cyl(0,0.14,0,0.43,0.02,C.cream,30);p.cyl(0,0.16,0,0.27,0.11,C.pink,26);p.cyl(0,0.27,0,0.28,0.02,C.cream,26);for(let i=0;i<16;i++)p.sph(0.4*cos(i*TAU/16),0.16,0.4*sin(i*TAU/16),0.025,C.red,7,5);for(let i=0;i<30;i++){const a=i*2.4,r=0.06+0.19*((i*0.618)%1);p.rod([cos(a)*r,0.28,sin(a)*r],[cos(a)*r,0.37,sin(a)*r],0.008,[C.white,C.sky,C.mus][i%3],5);}for(let i=0;i<20;i++){const a=i*TAU/20;p.rod([cos(a)*0.35,0.15,sin(a)*0.35],[cos(a)*0.35,0.24,sin(a)*0.35],0.008,[C.white,C.red,C.sky][i%3],5);}
  p.at(0,0.95);p.chair(C.red);for(const s of [-1,1]){p.at(s*2.3,0.7);p.pole(2.62,0.022);p.base(0.15);p.solid(0.2,0.2,2);}for(let i=0;i<11;i++){p.at(-2.05+i*0.41,0.7);p.cut([[-0.13,0],[0.13,0],[0,-0.21]],[C.red,C.mus,C.teal,C.pink][i%4],0.01,p.M(0,2.54-0.2*sin((i+0.5)/11*PI),0));}p.at(0,0.7);p.tube(Array.from({length:11},(_,i)=>[-2.3+i*0.46,2.56-0.2*sin(i/10*PI),0]),0.006,C.cream,4);p.sign('100',0.6,0.4,{y:2.3,z:0.03,ink:'#c8302a'});p.at(2.0,1.6);p.crate(0.5,0.36,0.4,C.oak);p.solid(0.5,0.4,0.36);for(let i=0;i<3;i++){p.at(1.9+i*0.13,1.6,i,0.36);p.box(0,0.09,0,0.2,0.18,0.18,[C.teal,C.pink,C.mus][i]);p.box(0,0.09,0,0.206,0.184,0.03,C.white);}
  p.at(0,0);p.parts('fl_',5,(q,i)=>{q.e=-1.1;for(let j=0;j<10;j++){const n=i*10+j,up=n<30,a=up?n*2.4:(n-30)*TAU/20,r=up?0.06+0.19*((n*0.618)%1):0.35;q.sph(cos(a)*r,up?0.39:0.26,sin(a)*r,0.013,0xff9a20,6,5,1.9);}q.e=0;},i=>[0,1.7,0.71]);p.parts('smk',2,q=>{for(let j=0;j<4;j++)q.sph(0.09*sin(j*2.1),0.12*j,0.08*cos(j*1.7),0.035+0.012*j,0xd8d8dc,7,5);});p.parts('hats_',4,(q,i)=>{q.add(new q.T.ConeGeometry(0.1,0.24,14),[C.gold,C.teal,C.red,C.sky][i],q.M(0,0.12,0));q.sph(0,0.25,0,0.03,C.white,7,5);q.ring(0,0.01,0,0.1,0.01,C.white,PI/2,0,16,4);});p.parts('bal',3,(q,i)=>{q.balloon([C.red,C.mus,C.teal][i],0.17);q.rod([0,-0.2,0],[0,-1.25,0],0.004,C.cream,3);},i=>[-2.3+0.22*i,0.85+0.12*(i%2),2.2+0.22*(i%2)]);},
tick(c){for(let i=0;i<5;i++){const f=c.fl_[i];if(c.lit&&c.lit[i]){f.k=1;f.h=0.71+0.004*sin(c.t*13+i*2);}else f.k=0;}c.bal.forEach((b,i)=>{b.roll=0.08*sin(c.t*0.9+i);b.pitch=0.06*cos(c.t*0.7+i*2);});},
*act(c){const {gran_,lou_,bea_,nino,smk,hats_}=c;const Q=[lou_,bea_,nino],H=[gran_,...Q];c.lit=[1,1,1,1,1];gran_.seatOn(0,0.95,0.46,'o','sit');lou_.at(-1.2,1.6,[0,1.7],'clap');bea_.at(1.2,1.5,[0,1.7],'clap');nino.at(-0.5,2.6,[0,1.7],'hop');smk.forEach(q=>q.hide());hats_.forEach((h,i)=>h.hold(H[i],{f:0,y:1.5}));let k=0;
  const puff_=(a,i)=>{c.lit[i]=0;const s=smk[i%2];s.set(0.15*cos(i*2),1.7+0.15*sin(i*2),1.12);c.move(s,{h:1.75,yaw:1},1.4);c.par(function*(){yield 1.3;s.hide();});c.snd('hiss',a,{vol:0.03,rate:1.9,range:9});};
  while(!c.over){k++;c.lit=[1,1,1,1,1];Q.forEach(a=>a.act('clap'));gran_.act('sitLook');yield 3;gran_.act('sitStretch');yield 1.3;gran_.act('sitLean');yield 0.4;puff_(gran_,0);yield 0.5;puff_(gran_,1);yield 1;gran_.act('sitTilt');yield 1.2;gran_.act('sitStretch');yield 1.1;gran_.act('sitLean');puff_(gran_,2);yield 1.6;/* everybody has to help */yield nino.to(-0.35,2.35,[0,1.7],'bow',1.2);puff_(nino,3);yield 0.8;lou_.act('bow');yield 0.4;puff_(lou_,4);yield 0.5;Q.forEach(a=>a.act('up'));c.snd('cheer',bea_,{vol:0.05});yield 1.7;
    /* they are that kind of candle */for(const i of [2,0,4,1,3]){c.lit[i]=1;yield 0.35;}gran_.act('sitPoint');Q.forEach(a=>a.act('look'));yield 1.2;bea_.act('hang');lou_.act('hair');gran_.act('sitLaugh');nino.act('laugh');yield 2;lou_.act('bow');bea_.act('bow');yield 0.5;puff_(lou_,1);puff_(bea_,3);yield 0.8;puff_(nino,0);yield 0.6;puff_(lou_,2);yield 0.5;c.lit[1]=1;yield 0.6;puff_(bea_,4);c.lit[0]=1;yield 1;c.lit=[1,1,1,1,1];yield 0.8;bea_.act('laugh');lou_.act('laugh');gran_.act('sitLaugh');nino.act('grassLie');yield 2.4;
    /* so they leave them on */gran_.act('sitTalk');yield 2;bea_.act('present');nino.at(-0.5,2.6,[0,1.7],'hop');yield 1;gran_.act('sitEat');lou_.act('eat');nino.act('eat');yield 3.6;lou_.to([[-0.95,1.1]],gran_,'pat');yield lou_;yield 1.6;lou_.to(-1.2,1.6,[0,1.7],'clap');yield 1;}},
last:['gran_','Leave them burning. I have never in my life gone to bed with all my candles out.'],
say:`
gran_> A hundred. I was only trying to get to Friday.
gran_> People ask me what the secret is. I tell them, porridge. It isn't true, but it's quicker.
gran_> Every year I get a wish and I've never used one on myself. This year I wished for a bigger cake.
gran_> The first fifty go by like a bus you've just missed. After that you walk, and you see things.
gran_> They've put me next to the mayor. He's standing on the ground, look, no pedestal. I said good morning. I think that he was pleased.
lou_> They're trick candles. I bought them by mistake. It's the best mistake in the family, and I'm in the family.
lou_> It took us nine minutes to light them. The first ones were done before we got to the last ones.
lou_> She raised me on her own in two rooms. I brought the table, the chair, the cake and a fire bucket.
bea_> She asked for no speeches, no doctors and no beige.
bea_> This square's named after a man in France who dreamed up the whole town and never got to see it. I told her that, and she said, poor thing, no cake.
bea_> She's outlived two husbands, three churches and every fridge she ever had.
nino> I'm five and she's a hundred. So she's only got ninety five more than me.
nino> I blew one out! It came back! I BLEW IT OUT AGAIN!
nino> You can have the corner with my thumb in it. I haven't got a cold any more.`,
two:[`nino> Did you know dinosaurs?
gran_> Only to say hello.
nino> Were they nice?
gran_> One of them owed me money.`,
`bea_> Make a wish, Mamie.
gran_> I did. You're all here.
bea_> You're not supposed to tell.
gran_> At a hundred you can tell.`,
`lou_> They've lit up again.
gran_> So have I, dear.
lou_> Shall I get the bucket?
gran_> Get the forks.`]},

/* ---------------------------------------------------------------- Square Victoria: pillow fight, one hour a day */
pillows:{cast:{ceo:['suit',0x5a5a66,0x2a2e3a,{n:4545}],temp_:['casual',0xf5f2ea,0x3a3a44],acc:['suit',0x3a4a6a,0x2a2e3a,{n:1717}],ruth:['woman',0x74385a,0x3a3a44,{n:6161}]},
set(p){p.at(-3.3,1.0,0.2);p.bench(1.3,C.wood);p.at(-3.3,1.0,0.2,0.47);p.box(-0.35,0.13,0,0.34,0.25,0.1,C.dark,0,0.2,0,0.02);p.box(0.05,0.13,0.02,0.36,0.26,0.1,C.brick,0,-0.1,0,0.02);p.box(-0.35,0.28,0,0.1,0.03,0.03,C.gold);p.at(3.1,1.0,-0.2);p.sign('PILLOWS\none hour a day\nno zips',0.62,0.46,{y:1.12,z:0.02,ink:'#2a3a6a'});p.pole(1.1,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(2.2,0.9,-0.1);p.crate(0.8,0.4,0.5,C.oak);p.solid(0.8,0.5,0.4);const pl=(x,y,col,r=0)=>p.add(new p.T.SphereGeometry(0.24,12,8),col,p.M(x,y,0,0,r,0).multiply(new p.T.Matrix4().makeScale(1.2,0.42,0.85)));p.at(2.2,0.9,-0.1,0.4);pl(-0.12,0.06,C.cream);pl(0.14,0.13,C.sky,0.4);pl(-0.02,0.26,C.pink,-0.3);for(let i=0;i<14;i++){p.at(-1.7+i*0.27,2.2+0.8*sin(i*2.4),i);p.slab(0,0,0.1,0.028,C.white,0.013);}
  p.at(0,0);p.parts('pil',4,(q,i)=>{const c0=[C.white,C.sky,C.pink,C.cream][i];q.add(new q.T.SphereGeometry(0.27,14,9),c0,q.M(0,0,0).multiply(new q.T.Matrix4().makeScale(1.25,0.9,0.42)));for(const x of [-1,1])for(const y of [-1,1])q.add(new q.T.ConeGeometry(0.07,0.13,7),c0,q.M(x*0.27,y*0.18,0,0,0,-x*(y>0?PI/3.4:PI-PI/3.4)));});p.parts('fea',9,q=>{q.cut([[0,-0.09],[0.026,-0.03],[0.024,0.05],[0,0.09],[-0.024,0.05],[-0.026,-0.03]],C.white,0.004,q.M(0,0,0,-PI/2+0.3,0,0));});},
*act(c){const {ceo,temp_,acc,ruth,pil,fea}=c;const Q=[ceo,temp_,acc,ruth],H=[[-1.3,2.1],[1.3,2.2],[-0.5,3.2],[0.8,3.3]];Q.forEach((a,i)=>{a.at(H[i][0],H[i][1],[0,2.7],'cartIdle');pil[i].hold(a,{f:0.3,y:0.85});});fea.forEach(q=>q.hide());let k=0,fi=0;
  const burst=(u,v,n=5)=>{for(let j=0;j<n;j++){const q=fea[fi++%9];q.set(u,v,1.5,j*1.3);q.k=1;c.par(function*(){const a=j*2.4+k,r=c.r(0.4,1.1);yield c.move(q,{u:u+r*cos(a)*0.6,v:v+r*sin(a)*0.6,h:2.0+c.r(0.4),yaw:q.yaw+2,roll:1},0.4,{e:'out'});yield c.move(q,{u:u+r*cos(a),v:v+r*sin(a),h:0.03,yaw:q.yaw+5,roll:0},c.r(2.4,4),{e:'l'});});}};
  const bop=function*(a,b){const i=Q.indexOf(a),[bu,bv]=b.uv(),[au,av]=a.uv(),l=Math.hypot(au-bu,av-bv)||1;yield a.to(bu+(au-bu)/l*0.85,bv+(av-bv)/l*0.85,b,'up',2.3);pil[i].hold(a,{f:0.05,y:1.6,roll:0.3});a.act('hang');yield 0.35;a.act('throw');for(let j=0;j<=4;j++){pil[i].ho.f=0.05+0.55*j/4;pil[i].ho.y=1.6-0.25*j/4+0.1*sin(j);pil[i].ho.roll=0.3+1.2*j/4;yield 0.035;}burst(bu,bv);c.snd('thump',b,{made:1,vol:0.05,rate:1.6});b.act(k%2?'hair':'look');yield 0.35;pil[i].hold(a,{f:0.3,y:0.85});a.act('laugh');};
  while(!c.over){k++;/* they circle. nobody would think it of them */const w=(k*0.8);Q.forEach((a,i)=>a.to(1.45*cos(w+i*TAU/4),2.7+0.75*sin(w+i*TAU/4),[0,2.7],'cartIdle',1));yield Q;yield 1;const a=k%4,b=(a+1+k%3)%4;yield* bop(Q[a],Q[b===a?(a+1)%4:b]);yield 0.4;const v=Q[b===a?(a+1)%4:b];yield* bop(v,Q[a]);yield 0.5;
    if(k%3===1){/* all on the boss */Q.forEach((q,i)=>i&&q.turn(ceo));ceo.act('hang');yield 0.8;const [u,vv]=ceo.uv();[1,2,3].forEach((i,j)=>Q[i].to(u+0.8*cos(j*2.1+0.5),Math.max(1.7,vv+0.7*sin(j*2.1+0.5)),ceo,'up',2.4));yield [temp_,acc,ruth];for(let j=0;j<3;j++){burst(u,vv,3);c.snd('thump',ceo,{made:1,vol:0.04,rate:1.4+j*0.2});ceo.act(['hair','squat','grassLie'][j]);[1,2,3].forEach(i=>{Q[i].act(j%2?'throw':'hang');pil[i].hold(Q[i],{f:0.45,y:1.35,roll:0.9});});yield 0.45;}yield 0.6;[1,2,3].forEach(i=>{Q[i].act('laugh');pil[i].hold(Q[i],{f:0.3,y:0.85});});c.snd('laugh',ruth,{vol:0.06});ceo.act('grassWave');yield 2.4;ceo.act('up');yield 1;}
    else if(k%3===2){/* a phone rings, and all of it stops */ceo.act('phone');Q.forEach((q,i)=>{if(i){q.turn('o');q.act('idle');pil[i].hold(q,{f:-0.22,y:0.75});}});yield 2.6;[1,2,3].forEach(i=>Q[i].act('look'));yield 1.6;ceo.act('nod');yield 1;ceo.act('thumb');yield 0.7;Q.forEach((q,i)=>{pil[i].hold(q,{f:0.3,y:0.85});q.act('up');});yield 1;}
    else yield 0.8;}},
last:['ceo','Time. Ties, everybody. We have never met.'],
say:`
ceo> For one hour a day I'm nobody's boss. I got hit in the face by someone from the mail room, and he said, lovely to finally meet you.
ceo> There's a feather in my ear. I had it all through the budget meeting.
ceo> I have three hundred people and I couldn't tell you when one of them last laughed on a Tuesday. So I bought four pillows.
ceo> The last time I was hit with a pillow was 1974. My brother. I rang him up last night.
temp_> It's my second day. They asked if I had any questions. I said, what's the crate for?
temp_> I hit the vice president. He gave me a biscuit.
temp_> The trick's the wrist. You want the corner, not the middle. I had three sisters.
acc> Ducks, before you ask. They dropped them by themselves. I checked the invoice.
acc> I put it in the books under furniture.
acc> That metro gate over there came from Paris in 1967, all curly. I looked at it for eleven years and thought, somebody had fun making that. And now look at me.
ruth> I clean the ninth floor. I've picked up after these three for years. I've been waiting for this.
ruth> Nobody can hold a grudge and a pillow. You need both arms.
ruth> Farmers sold hay on this square, once upon a time. So it's always been a place for things to lie down on.
ruth> You've got one on your nose, love. No, leave it. It's very you.`,
two:[`temp_> Do we call you sir?
ceo> Not when you're holding that.
temp_> What do we call you?
ceo> Duck.`,
`acc> We've got a client at ten past.
ruth> You've got feathers down your collar.
acc> He'll think that I've been at the ballet.`,
`ceo> Who hit me from behind?
ruth> The market, sir.
ceo> It's always the market.`]},

/* ---------------------------------------------------------------- Grand Quai: how to tie a knot, and how to get out of one */
knots:{cast:{skip:['man',0x2a3a6a,0x2a2e3a,{hat:'kepi',n:3434}],han_:['casual',0xe07c34,0x3a3a44],ivo:['casual',0x4a8a5a,0x3a3a44,{n:1717}],mina:['casual',0xe59aa8,0x3a4a6a,{s:0.62}]},
set(p){p.at(-2.2,0.9,0.1);/* a board with the good ones on it */p.box(0,1.15,0,1.3,0.86,0.04,C.navy,0,0,0,0.008);for(const s of [-1,1])p.leg([s*0.55,1.5,-0.02],[s*0.6,0,-0.12],0.05,C.wood);const kn=(x,y,P)=>p.tube(P.map(q=>[x+q[0]*0.13,y+q[1]*0.13,0.035+(q[2]||0)*0.02]),0.013,C.straw,5,48);const E=[],T=[];for(let i=0;i<=16;i++){const a=i/16*TAU;E.push([sin(a)*1,sin(a*2)*0.7,cos(a*2)]);}for(let i=0;i<=18;i++){const a=i/18*TAU;T.push([(sin(a)+2*sin(2*a))*0.42,(cos(a)-2*cos(2*a))*0.42,-sin(3*a)]);}kn(-0.36,1.34,E);kn(0.05,1.34,T);kn(0.42,1.34,[[-1,0.2],[0,0.4,1],[0.7,0],[0,-0.6,-1],[-0.4,0.1,1],[0.2,0.9,-1],[1,1]]);kn(-0.18,0.98,[[-1.2,0],[-0.4,0.6,1],[0.4,-0.6,-1],[1.2,0]]);kn(0.28,0.98,[[-1,-0.4],[-0.3,0.7,1],[0.1,-0.4,-1],[0.5,0.7,1],[1,-0.4]]);p.solid(1.3,0.25,1.5);p.at(2.6,1.0);/* a bollard */p.lathe([[0.001,0],[0.26,0],[0.26,0.05],[0.16,0.09],[0.15,0.42],[0.25,0.5],[0.24,0.58],[0.001,0.62]],C.iron,20);for(let i=0;i<3;i++)p.ring(0,0.18+i*0.05,0,0.175,0.026,C.straw,PI/2,0,22,6);p.solid(0.5,0.5,0.6);p.at(3.4,1.5,0.5);for(let i=0;i<4;i++)p.ring(0,0.03+i*0.05,0,0.27-i*0.015,0.026,C.straw,PI/2,0,24,6);p.solid(0.56,0.56,0.2);p.at(1.2,0.8,-0.15);p.sign('KNOTS, FREE\nfingers at your\nown risk',0.62,0.46,{y:1.12,z:0.02,ink:'#2a3a6a'});p.pole(1.1,0.02);p.base(0.15);p.solid(0.2,0.2,1);
  p.at(0,0);p.parts('loop_',3,q=>{for(let i=0;i<3;i++)q.ring(0,-0.05+i*0.055,0,0.23,0.02,C.straw,PI/2+0.06*(i-1),0.4*i,24,6);});p.parts('rope_',3,q=>q.cord(0.018,C.straw));p.part('piece',q=>{q.tube([[-0.24,0,0],[-0.1,-0.09,0],[0.06,0.04,0.02],[0.0,0.1,0],[-0.07,0.02,-0.02],[0.1,-0.08,0],[0.24,0,0]],0.014,C.straw,6,30);});p.part('heap',q=>{for(let i=0;i<6;i++)q.ring(0.07*cos(i*2),0.03+i*0.02,0.07*sin(i*2),0.2+0.05*sin(i),0.02,C.straw,PI/2,0,22,6);});},
*act(c){const {skip,han_,ivo,mina,loop_,rope_,piece,heap}=c;const Q=[han_,ivo];loop_.forEach(q=>q.hide());rope_.forEach(q=>q.hide());heap.hide();skip.at(0,1.35,'o','dj');piece.hold(skip,{f:0.34,y:0.98});han_.at(-1.05,2.6,skip,'cartIdle');ivo.at(1.05,2.6,skip,'cartIdle');mina.at(2.1,2.9,skip,'watch');let k=0;
  const tie=(on)=>{[han_,ivo,skip].forEach((a,i)=>{if(on)loop_[i].hold(a,{f:0,y:0.78});else loop_[i].hide();});if(on){rope_[0].between([han_,0.78],[ivo,0.78]);rope_[1].between([ivo,0.78],[skip,0.8]);rope_[2].between([skip,0.8],[han_,0.78]);}else rope_.forEach(q=>q.hide());};
  while(!c.over){k++;piece.hold(skip,{f:0.34,y:0.98});skip.act('talk');yield 2;skip.act('dj');yield 1.6;skip.act('present');yield 1.2;/* over, under, round the tree */han_.act('dj');ivo.act('dj');yield 1;ivo.act('scratch');yield 0.9;han_.act('dj');ivo.act('dj');yield 1.2;han_.to(-0.5,2.8,[0,2.2],'dj',0.8);ivo.to(0.5,2.8,[0,2.2],'dj',0.8);yield skip.to(-0.05,2.1,'o','dj',0.8);yield 1;/* he shows them once more, from close by, and that is how it happens */heap.set(0,2.5,0.7);for(let i=0;i<14;i++){heap.yaw+=0.4;heap.h=0.75+0.12*sin(i);han_.act(i%4<2?'dj':'throw');ivo.act(i%4<2?'up':'dj');skip.act(i%4<2?'dj':'point');yield 0.16;}heap.hide();piece.hide();tie(true);c.snd('creak',skip,{vol:0.05});yield 0.5;[han_,ivo,skip].forEach(a=>a.act('look'));yield 1.4;skip.act('hips');yield 1;
    /* they can only go together */const g=[[0.6,0.3],[1.2,-0.1],[0.2,0.5],[-0.4,0.0]];const O=[[-0.55,2.8],[0.55,2.8],[-0.1,2.25]];for(const [du,dv] of g){[han_,ivo,skip].forEach((a,i)=>a.to(O[i][0]+du,O[i][1]+dv,'o','stretch',0.7));yield [han_,ivo,skip];yield 0.35;}han_.act('point');yield 0.8;ivo.act('point');yield 0.8;han_.act('laugh');ivo.act('laugh');skip.act('hair');yield 1.8;
    /* the smallest has been looking at the board */mina.act('hips');yield 0.8;yield mina.to([[1.0,3.3],[0.05,3.25]],[0,2.6],'watch',1.3);yield 1;mina.act('point');yield 0.8;mina.act('dj');yield 0.7;mina.act('throw');yield 0.3;tie(false);heap.set(0,2.65,0.75);c.move(heap,{h:0.02,yaw:3},0.5,{e:'in'});c.snd('thump',heap,{made:1,vol:0.05});[han_,ivo,skip].forEach(a=>a.act('up'));yield 1.4;skip.turn(mina);skip.act('bow');han_.act('clap');ivo.act('clap');mina.act('hop');yield 2.2;if(k%2===0){mina.act('dj');yield 1;}
    skip.act('scoop');yield 0.7;heap.hold(skip,{f:0.32,y:0.75});yield skip.to(0,1.35,'o','cartIdle',1);heap.hide();piece.hold(skip,{f:0.34,y:0.98});han_.to(-1.05,2.6,skip,'cartIdle');ivo.to(1.05,2.6,skip,'cartIdle');mina.to([[1.0,3.3],[2.1,2.9]],skip,'watch');yield [han_,ivo,mina];yield 1;}},
last:['skip','Class is over. You are all free to go. I mean it, pull that end, you are free to go.'],
say:`
skip> The rabbit comes out of the hole, round the tree, and back down the hole. That's the one that'll save your life. The rabbit's never let me down.
skip> Forty years at sea and I was never tied to anyone. It's quite nice.
skip> A good knot holds as long as you need it and lets go when you ask. I've known two people like that.
skip> The big liners left from this pier, with the whole town waving. People held paper ribbons, one end on the ship and one end on the shore, till they tore.
skip> Show me your lead. Ah. Whoever tied that loves you.
han_> I came for a bowline. I've got one round my ankle and one round Ivo.
han_> I can do shoes. I thought, how hard can it be?
han_> We met half an hour ago. I know what he had for lunch and which way he breathes.
ivo> I got it! It's a perfect figure of eight. It's also round my arm.
ivo> At work I'm a surgeon. Don't tell anybody that you saw this.
ivo> You can't go anywhere on your own in this. You have to say where you're going, and then you have to ask. We should be made to do it once a year.
mina> You only have to pull the one that's pretending.
mina> I've got a rope at home. I tied the cat to the table, and now we need a new table.
mina> Grown ups always pull the big end.`,
two:[`han_> Is this yours or mine?
ivo> That's my leg.
han_> Then whose is this?
skip> That's the pier.`,
`mina> Can I help now?
skip> In a minute, sailor. I've got it.
mina> You said that at two o'clock.`,
`ivo> What do we do if there's a fire?
skip> We go together.
han_> And if I need the bathroom?
skip> We go together.`]},

/* ---------------------------------------------------------------- Quai Jacques-Cartier: they are waiting for the whale */
whalewatch:{cast:{berta:['woman',0x3a66a4,0x3a3a44,{n:9611}],syd:['man',0xe2a63c,0x3a3a44],fae:['casual',0x74385a,0x3a3a44],imp:['casual',0xc8503a,0x3a4a6a,{s:0.62}]},
set(p){for(const [x,c0] of [[-1.7,C.teal],[-0.6,C.red],[0.5,C.mus]]){p.at(x,1.5);p.chair(c0);}p.at(-2.6,1.5);p.crate(0.5,0.4,0.4,C.wood);p.solid(0.5,0.4,0.4);p.at(-2.6,1.5,0,0.4);p.bottle(-0.1,0,0,C.red);p.mug(0.1,0,0,C.white);p.at(-3.5,1.0,0.3);p.sign('WHALE WATCH\nsince May 2020\nquiet please',0.76,0.46,{y:1.14,z:0.02,ink:'#1f4f8c'});p.pole(1.12,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(2.7,3.3,-0.1);p.crate(1.0,0.62,0.5,C.oak);p.solid(1.0,0.5,0.62);p.at(2.7,3.3,-0.1,0.62);p.crate(0.6,0.26,0.4,C.wood);p.at(1.4,1.1,-0.2);p.box(0,0.62,0,0.6,0.04,0.44,C.wood,0.3,0,0);p.leg([0,0.6,0],[0,0,0],0.06,C.wood);p.base(0.18);p.at(1.4,1.1,-0.2,0.655);p.box(0,0.0,0.0,0.46,0.02,0.32,C.white,0.3);for(let i=0;i<5;i++)p.box(-0.02,0.045-i*0.018,-0.1+i*0.055,0.36,0.003,0.012,0x6a7a9a,0.3);p.solid(0.4,0.3,0.7);
  p.at(0,0);p.part('tail',q=>{const b=0x34506e;q.rod([0,-0.9,0],[0,0.02,0],0.014,C.wood);q.cut([[-0.07,0],[0.07,0],[0.05,0.24],[0.12,0.34],[0.34,0.4],[0.5,0.54],[0.24,0.55],[0.06,0.5],[0,0.44],[-0.06,0.5],[-0.24,0.55],[-0.5,0.54],[-0.34,0.4],[-0.12,0.34],[-0.05,0.24]],b,0.02);q.box(0.1,0.12,0.016,0.1,0.02,0.004,C.cream,0,0,0.4);});p.part('spout',q=>{for(let i=0;i<5;i++){const a=(i-2)*0.35;q.tube([[0,0,0],[sin(a)*0.1,0.22,0],[sin(a)*0.3,0.26-0.05*abs(i-2),0]],0.013,C.sky,5);}});p.part('duckb',q=>{q.sph(0,0.09,0,0.11,C.gold,12,8);q.sph(0,0.21,0.06,0.065,C.gold,10,8);q.box(0,0.2,0.135,0.05,0.02,0.05,C.orange);for(const s of [-1,1])q.sph(s*0.03,0.235,0.11,0.01,C.black,5,4);});},
*act(c){const {berta,syd,fae,imp,tail,spout,duckb}=c;const Q=[berta,syd,fae],U=[-1.7,-0.6,0.5];spout.hide();duckb.hide();const home=()=>Q.forEach((a,i)=>a.seatOn(U[i],1.55,0.46,'o',['sitLook','sitSip','sitKnit'][i]));home();imp.at(2.7,2.75,'l','squat');tail.set(2.7,3.0,-0.2);tail.k=0;let k=0;
  while(!c.over){k++;home();imp.act('squat');yield 4;fae.act('sitSketch');berta.act('sitStretch');yield 2.4;syd.act('sitNod');yield 1.4;const m=k%3;
    if(m!==0){/* there! behind the boxes! */imp.act('hang');tail.set(2.7,3.0,0.1,PI*0+(-0.3),0,0);tail.k=1;yield c.move(tail,{h:0.95},0.6);yield 0.5;fae.act('sitPoint');yield 0.5;Q.forEach(a=>{a.stand();});berta.at(-1.5,2.1,tail,'binoc');syd.at(-0.4,2.1,tail,'point');fae.at(0.6,2.1,tail,'hang');c.snd('cheer',syd,{vol:0.04});for(let i=0;i<18;i++){tail.roll=0.22*sin(i*0.7);tail.h=0.95+0.05*sin(i*0.9);yield 0.12;}if(m===2){spout.set(2.3,3.05,1.0);spout.k=0.3;c.move(spout,{k:1.3,h:1.15},0.4);c.snd('hiss',spout,{vol:0.05});yield 0.7;spout.hide();}yield c.move(tail,{h:0.0,pitch:0.4},0.4,{e:'in'});tail.k=0;Q.forEach((a,i)=>a.to(1.1+0.35*i,2.35-0.2*i,[2.7,3.2],'look',1.9));yield Q;yield 1.2;berta.act('watch');yield 1.4;
      if(m===2){/* he laughed, and now they know */imp.act('laugh');c.snd('laugh',imp,{vol:0.06});yield 0.6;syd.act('hips');berta.act('armsX');yield 1.4;yield imp.to([[2.0,2.5],[1.6,2.95]],berta,'look',1);tail.hold(imp,{f:-0.12,y:1.1});tail.k=0.9;yield 1.4;berta.act('laugh');syd.act('laugh');fae.act('laugh');yield 1.8;berta.act('squat');yield 0.7;tail.hold(berta,{f:0.2,y:1.05});berta.act('up');imp.act('hop');yield 1.4;tail.k=0;imp.to([[2.0,2.5],[2.7,2.75]],'l','squat',1.4);}
      else{imp.act('squat');fae.act('shrug');syd.act('scratch');yield 1.6;berta.act('nod');yield 0.8;}
      Q.forEach((a,i)=>a.to([[U[i]+0.2,2.35]],'o','idle',1.1));yield Q;yield 0.4;}
    else{/* something on the water. it is yellow */berta.act('sitLook');yield 0.8;berta.stand();berta.at(-1.5,2.1,'o','binoc');yield 1.8;berta.act('point');syd.stand();syd.at(-0.4,2.1,'o','binoc');fae.stand();fae.at(0.6,2.1,'o','watch');yield 2;duckb.set(0.2,3.9,0.02,PI);duckb.k=0;yield fae.to([[0.7,3.2]],'o','scoop',1.2);yield 0.7;duckb.hold(fae,{f:0.28,y:0.85});fae.act('present');fae.turn(berta);yield 1.4;berta.act('look');yield 0.8;[berta,syd,fae].forEach(a=>a.act('laugh'));yield 2;syd.act('nod');fae.to([[0.6,2.3],[1.0,1.6]],[1.4,1.1],'sketch',1.1);yield fae;yield 1.8;duckb.hide();yield fae.to(0.7,2.3,'o','idle');yield 0.4;}}},
last:['berta','No whale today. That is one day less to wait. Bring the chairs, Syd.'],
say:`
berta> A humpback came up the river in the spring of 2020, all the way to the bridge. Four hundred kilometres past where she should've turned back. Everybody ran down here to look.
berta> They say she lost her way. I like to think she'd heard about us.
berta> I sat down on the first of June and I've had soup since. Somebody has to be here if another one comes.
berta> Nobody could go anywhere that year. And then a whale came to see us. I still can't tell it without holding on to something.
syd> We've had two logs, a kayak and a very fat duck. I write them all down.
syd> She was gone after a few days, and it ended badly for her. So we sit here for her as well. It's a sort of manners.
syd> People ask if I'm bored. Look at it. It's never once been the same river.
syd> My wife says I should get out more. I am out.
fae> I came for ten minutes in 2023. I've knitted a cover for a buoy since.
fae> You stop looking for the whale after a while and you start seeing the water. Don't tell Berta.
fae> A fin! No. It's a carrier bag. It had a lovely back, though.
imp> I made it out of a box from a fridge. They fall for it on Mondays and Thursdays.
imp> They know it's me. They still jump up. I asked my mum why, and she went all funny.
imp> Shh! You'll scare the tail.`,
two:[`syd> Was that a splash?
berta> That was my flask.
syd> Write it down.
fae> Small splash, tomato.`,
`fae> What would you say to her?
berta> Turn left at the island, love, and mind the ferries.
fae> And then?
berta> And thank you.`,
`imp> Do whales eat biscuits?
syd> I doubt it.
imp> Then can I have hers?`]},

/* ---------------------------------------------------------------- Sentier de la Pointe-des-Éclusiers: say something to the silo */
silo:{cast:{dora:['woman',0x3a4a6a,0x3a3a44,{n:6161}],pal:['worker',0xe07c34,0x3a4a6a,{hat:'hard'}],zip:['casual',0xe2a63c,0x3a4a6a,{s:0.6}],mr_g:['man',0x74385a,0x3a3a44,{n:8118}]},
set(p){p.at(0,1.5);for(let i=0;i<3;i++){const a=i*TAU/3+0.4;p.leg([cos(a)*0.07,1.0,sin(a)*0.07],[cos(a)*0.5,0,sin(a)*0.5],0.05,C.wood);}p.cyl(0,0.98,0,0.1,0.08,C.gold,14);p.solid(0.55,0.55,1.3);p.at(-2.3,0.6,0.2);p.sign('SAY SOMETHING\nTO THE SILO\nit answers',0.76,0.5,{y:1.16,z:0.02,ink:'#7a3a1a'});p.pole(1.14,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(2.9,0.8,-0.2);p.bench(1.1,C.wood);
  p.at(0,0);p.part('hornp',q=>{const g=0xc8963a,P=[[0.045,-0.75],[0.05,-0.4],[0.075,0.0],[0.13,0.45],[0.25,0.85],[0.46,1.12],[0.47,1.13],[0.25,0.87],[0.12,0.45],[0.06,0],[0.035,-0.4],[0.03,-0.75]];const L=new q.T.LatheGeometry(P.map(a=>new q.T.Vector2(...a)),26);L.rotateX(PI/2);q.add(L,g);q.ring(0,0,1.125,0.465,0.018,C.gold,0,0,30,6);q.ring(0,0,0.0,0.082,0.014,C.dark,0,0,18,5);q.ring(0,0,-0.75,0.05,0.016,C.dark,0,0,16,5);for(let i=0;i<8;i++){const a=i*TAU/8;q.rod([cos(a)*0.1,sin(a)*0.1,0.3],[cos(a)*0.43,sin(a)*0.43,1.09],0.006,C.red,4);}},[0,1.5,1.22]);p.part('stepb',q=>{q.box(0,0.2,0,0.42,0.05,0.36,C.mus);for(const x of [-1,1])q.box(x*0.17,0.1,0,0.04,0.2,0.32,C.oak);});p.parts('wave',3,q=>{q.ring(0,0,0,0.3,0.012,C.cream,0,0,30,5);});},
*act(c){const {dora,pal,zip,mr_g,hornp,wave,stepb}=c;const [su,sv]=c.uv(495,740),A=Math.atan2(su-0,sv-1.5),D=(r,s=0)=>[r*sin(A)+s*cos(A),1.5+r*cos(A)-s*sin(A)];hornp.set(0,1.5,1.22,A,-0.1);wave.forEach(q=>q.hide());const W=[pal,zip,mr_g];const M=D(-1.12),S0=[D(-1.7,0.95),D(-1.9,0.1),D(-1.6,-0.9)].map(p=>[p[0],Math.max(0.5,Math.min(4,p[1]))]);stepb.set(...D(-1.1,1.6),0,A);dora.at(...D(-0.45,0.85),[0,1.5],'idle');W.forEach((a,i)=>a.at(...S0[i],[0,1.5],'idle'));let k=0;const ring_=(out)=>c.par(function*(){for(let i=0;i<3;i++){const q=wave[i],a=D(out?1.2:3.2),b=D(out?3.4:1.2);q.set(a[0],a[1],1.32,A);q.k=out?0.7:2;c.par(function*(){yield c.move(q,{u:b[0],v:b[1],h:out?1.7:1.3,k:out?2.2:0.6},0.9,{e:'l'});q.hide();});yield 0.28;}});
  while(!c.over){const a=W[k%3],i=k%3;k++;dora.act('present');yield 0.8;if(a.kid){c.snd('scratch',stepb,{made:1,vol:0.03,range:9});yield c.move(stepb,{u:M[0],v:M[1]},0.8);}yield a.to(...M,[0,1.5],'idle',1);if(a.kid){yield a.climb(0.42,0.25);}a.act('stretch');yield 1.1;dora.act('up');yield 0.5;a.act('callOut');for(let j=0;j<10;j++){hornp.k=1+0.03*sin(j*2.4);if(j===2)ring_(true);yield 0.1;}hornp.k=1;a.act('dj');/* and now they wait for it */const O=W.filter(q=>q!==a);O.forEach(q=>q.act('tilt'));dora.act('tilt');yield 2.4;ring_(false);yield 0.7;
    if(i===0){a.act('hang');dora.act('laugh');O.forEach(q=>q.act('laugh'));yield 2;a.act('laugh');yield 1.2;}else if(i===1){O.forEach(q=>q.act('hang'));dora.act('hair');a.act('laugh');yield 1.8;dora.act('hips');yield 1.2;dora.act('laugh');yield 1;}else{/* he said good night to somebody */a.act('idle');yield 1.4;a.act('wipe');yield 1;dora.to(...D(-0.8,0.6),a,'pat',1);yield 2.4;O.forEach(q=>q.act('nod'));a.act('nod');yield 1.4;dora.to(...D(-0.45,0.85),[0,1.5],'idle');}
    const kd=a.kid;if(kd)yield a.climb(0,0.2);a.to(...S0[i],[0,1.5],'idle',1);yield a;if(kd){const [su2,sv2]=D(-1.1,1.6);c.move(stepb,{u:su2,v:sv2},0.8);}yield 0.8;}},
last:['dora','Say good night to it, everyone. It takes a while to say it back.'],
say:`
dora> Two artists really did it, in the year 2000. You could ring the silo up on the telephone and hear yourself come back out of it. I've only got a horn and a thermos.
dora> It's been empty since 1994. Not a grain in it. I think that's why it's such a good listener.
dora> People step up to it and they all have something ready. I've never once had to help.
dora> The first word's always hello. It's the second one that I come for.
dora> Go on, love, you try. It's never been barked at by a professional.
pal> I said, any work going? It said, going.
pal> My dad unloaded grain in there. I said his name. It said it back in a deeper voice than mine, and I had to go and look at the canal.
pal> You feel it in your boots before you hear it.
zip> I said BUM. The whole silo said BUM.
zip> It's the biggest thing I've ever talked to, and it did what I said.
zip> I asked if there's a monster in there and it said, there. I'm not asking again.
mr_g> I say good night to my wife. She liked an argument, so it's nice to get an answer.
mr_g> It holds on to a word for a good twenty seconds. I don't know many people who do.
mr_g> There was talk of pulling it down, once, and then they didn't. I'm glad. You shouldn't knock down something just because it's stopped working. I've got a personal interest.`,
two:[`zip> What do I say?
dora> Whatever you've been keeping.
zip> I ate the last yoghurt.
dora> It won't tell.`,
`pal> Does it ever say something first?
dora> Once. In a storm.
pal> What was it?
dora> I think that it was the wind asking for me.`,
`mr_g> Is it my turn?
dora> It's always your turn, Mr. G.
mr_g> I'll be quick.
dora> You won't, and that's all right.`]},
};
