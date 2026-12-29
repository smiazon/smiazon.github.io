// js/scenes/g.js: ten scenes of js/scenes.js (index.js says where)
import {C} from './kit.js';
const PI=Math.PI,TAU=PI*2,abs=Math.abs,sin=Math.sin,cos=Math.cos;
/* a rubber boot, the toe at +z */
const welly=(p,col)=>{p.box(0,0.02,0.05,0.12,0.04,0.29,C.cream,0,0,0,0.015);p.box(0,0.075,0.08,0.115,0.09,0.21,col,0,0,0,0.04);p.cyl(0,0.05,-0.035,0.062,0.29,col,14,0.075);p.ring(0,0.335,-0.035,0.075,0.01,C.cream,PI/2,0,16,4);};
export default {

/* ---------------------------------------------------------------- Rue King: the barber who works outside */
barber:{cast:{sid:['man',0xf5f2ea,0x2a2e3a,{n:9292,hair:'part',dress:fl=>{fl.pal[0]=0xe8b48c;if(fl.hp)fl.hp=[0xd8d4cc,0xd8d4cc,0xd8d4cc];}}],wild:['man',0x4a8a5a,0x3a3a44,{n:7711,hair:'afro',dress:fl=>{fl.pal[0]=0xc68a5e;if(fl.hp)fl.hp=[0x5a3420,0x5a3420,0x5a3420];}}],neat:['man',0x4a8a5a,0x3a3a44,{n:7711,hair:'crop',dress:fl=>{fl.pal[0]=0xc68a5e;if(fl.hp)fl.hp=[0x5a3420,0x5a3420,0x5a3420];}}],next:['casual',0xe2a63c,0x3a4a6a,{s:0.68}],mum:['woman',0x74385a,0x3a3a44]},
set(p){p.at(0,1.5);/* the chair */p.cyl(0,0,0,0.27,0.05,C.steel,20,0.25);p.cyl(0,0.05,0,0.05,0.34,C.steel,12);p.box(0,0.42,0,0.56,0.1,0.52,C.red,0,0,0,0.04);p.box(0,0.78,-0.25,0.52,0.6,0.09,C.red,-0.1,0,0,0.04);for(const s of [-1,1]){p.box(s*0.31,0.62,0,0.07,0.05,0.42,C.cream,0,0,0,0.02);p.rod([s*0.31,0.44,0.1],[s*0.31,0.6,0.1],0.016,C.steel);}p.box(0,0.13,0.42,0.36,0.03,0.2,C.steel,0.2,0,0,0.008);p.solid(0.7,0.75,0.9);
  p.at(-1.7,0.95,0.35);/* a mirror on legs */p.box(0,1.15,0,0.72,1.0,0.04,C.oak,0,0,0,0.014);p.e=-0.2;p.box(0,1.15,0.022,0.6,0.88,0.006,0xa8c4d0);p.box(-0.12,1.2,0.027,0.05,0.7,0.002,0xe4f0f4,0,0,0.35);p.e=0;for(const s of [-1,1]){p.leg([s*0.3,0.7,0],[s*0.36,0,0.14],0.035,C.oak);p.leg([s*0.3,0.7,0],[s*0.36,0,-0.2],0.035,C.oak);}p.solid(0.8,0.4,1.6);
  p.at(1.5,0.9,-0.2);p.table(0.8,0.4,0.74,C.oak);p.at(1.5,0.9,-0.2,0.74);p.bottle(-0.28,0,0,C.sky,0.9);p.bottle(-0.17,0,0.04,C.green,0.75);p.cyl(0.05,0,0,0.04,0.1,C.cream,12);for(let i=0;i<4;i++)p.rod([0.05,0.05,0],[0.02+i*0.025,0.2,0.02*(i%2)],0.006,[C.red,C.black,C.teal,C.mus][i],4);p.box(0.26,0.02,0.02,0.18,0.03,0.14,C.white);p.at(2.9,0.9,-0.2);p.bench(1.0,C.wood);
  p.at(-2.7,0.9);/* the pole */p.cyl(0,0,0,0.12,0.06,C.iron,14);p.rod([0,0,0],[0,1.0,0],0.02,C.iron);p.sph(0,1.78,0,0.07,C.gold,10,8);p.cyl(0,0.98,0,0.09,0.05,C.steel,14);p.cyl(0,1.65,0,0.09,0.05,C.steel,14);p.solid(0.24,0.24,1.7);p.at(-3.3,1.1,0.25);p.sign('HAIRCUTS\nand advice',0.56,0.34,{y:1.0,z:0.02,ink:'#a03028'});p.pole(0.98,0.018);p.base(0.14);
  p.at(0,0);p.part('pole',q=>{q.cyl(0,0,0,0.075,0.62,C.white,16);for(let k=0;k<2;k++)for(let i=0;i<14;i++){const a=i*0.45+k*PI;q.box(cos(a)*0.074,0.03+i*0.043,sin(a)*0.074,0.05,0.055,0.012,k?C.blue:C.red,0,-a+PI/2,0.5);}},[-2.7,0.9,1.03]);p.part('cape',q=>{q.lathe([[0.1,0],[0.19,-0.06],[0.3,-0.28],[0.36,-0.52],[0.35,-0.52],[0.09,-0.01]],C.sky,18);for(let i=0;i<9;i++){const a=i*TAU/9;q.box(cos(a)*0.27,-0.24,sin(a)*0.27,0.02,0.4,0.008,C.white,0.0,-a+PI/2,0);}});p.part('sci',q=>{for(const s of [-1,1]){q.rod([s*0.02,-0.03,0],[-s*0.012,0.13,0],0.006,C.steel,4);q.ring(s*0.03,-0.06,0,0.022,0.006,C.black,0,0,10,4);}});p.parts('cur',6,(q,i)=>{for(let k=0;k<3;k++)q.ring(0.02*k-0.02,0,0.015*(k%2),0.028-0.004*k,0.01,0x5a3420,PI/2+0.3*k,0,10,4,PI*1.5);});p.part('hm',q=>{q.ring(0,0,0,0.12,0.014,C.oak,0,0,20,5);q.rod([0,-0.12,0],[0,-0.27,0],0.012,C.oak);q.add(new q.T.CircleGeometry(0.115,20),0xa8c4d0,q.M(0,0,0.004));});},
tick(c){c.pole.yaw=c.t*1.6;},
*act(c){const {sid,wild,neat,next:nx,mum,cape,sci,cur,hm}=c;sid.at(0.75,1.5,'l','idle');nx.seatOn(2.7,0.95,0.42,'o','sitLook');mum.at(3.6,2.3,'l','idle');neat.at(-6,3.4,'r');neat.hide();neat.gone=true;hm.hide();cape.hide();cur.forEach(q=>q.hide());sci.hold(sid,{f:0.24,r:0.16,y:1.0});wild.at(-3.9,2.9,'r','look');let k=0;
  while(!c.over){k++;wild.gone=false;wild.act('hair');yield 1;sid.act('present');yield 1;yield wild.to([[-0.6,2.7],[0.05,2.15]],'o','idle');sid.act('pat');wild.seatOn(0,1.55,0.47,'o','sit');yield 0.6;sid.act('up');cape.set(0,1.95,1.9,0);cape.k=0.6;c.snd('flap',cape,{vol:0.07});yield c.move(cape,{u:0,v:1.6,h:1.06,k:1},0.5);yield 0.7;yield sid.to([[0.75,1.0],[0,0.88]],'o','idle',1);
    /* snip, and a word, and snip */for(let r=0;r<5;r++){const s=r%2?-1:1;yield sid.to(s*0.42,0.98,[0,1.5],'dj',1);for(let i=0;i<5;i++){sci.hold(sid,{f:0.42,r:0.05*(i%2),y:1.18+0.04*(i%2),roll:0.4*(i%2)});c.snd('clack',sid,{vol:0.025,rate:2.4,range:8});if(i%2===0){const q=cur[(r*3+i)%6];q.set(s*0.2,1.55,1.5,i);c.move(q,{h:0.02,u:s*(0.35+0.12*i),v:1.7+0.2*sin(i*3+r),yaw:i*2+3},0.7,{e:'in'});}yield 0.28;}sci.hold(sid,{f:0.24,r:0.16,y:1.0});if(r===1){sid.act('talk');wild.act('sitTalk');yield 2.4;wild.act('sitLaugh');sid.act('laugh');yield 1.4;wild.act('sit');}if(r===3){sid.act('hips');wild.act('sitHair');yield 1.4;wild.act('sit');}}
    /* round goes the chair, off comes the cloth, and there he is */sid.act('up');for(let i=0;i<=22;i++){wild.yaw=c.yaw+PI*i/22;cape.yaw=PI*i/22;yield 0.03;}neat.gone=false;neat.on=true;neat.seatOn(0,1.55,0.47,'i','sit');wild.hide();wild.gone=true;for(let i=0;i<=22;i++){neat.yaw=c.yaw+PI+PI*i/22;cape.yaw=PI+PI*i/22;yield 0.03;}yield 0.4;c.snd('flap',cape,{vol:0.08});yield c.move(cape,{u:0.9,v:1.5,h:1.5,k:0.6},0.35);cape.hide();sid.to([[0.75,1.0],[0.8,1.75]],neat,'present',1.3);yield sid;hm.hold(sid,{f:0.4,y:1.05,yaw:PI});yield 0.8;neat.act('sitHair');yield 1.3;neat.act('sitLaugh');nx.act('sitWave');yield 1.5;hm.hide();neat.stand();neat.at(0.05,2.2,'o','up');mum.act('clap');yield 1.4;neat.turn(sid);neat.act('bow');sid.act('thumb');yield 1.4;neat.to([[0.9,2.9],[4.9,3.5]],null,'idle',1.1);yield ()=>neat.uv()[0]>4;neat.alT=0;yield 1.6;neat.gone=true;
    /* the floor */sid.to(0.3,2.4,[0,1.9],'sweep');yield sid;for(let i=0;i<6;i++){c.move(cur[i],{u:-1.0+0.05*i,v:2.2},0.6);yield 0.35;}cur.forEach(q=>q.hide());
    /* the small one wants a go in the chair */if(k%2){nx.stand();yield nx.to([[1.4,2.4],[0.05,2.15]],'o','hop',1.4);nx.seatOn(0,1.6,0.5,'o','sitWave');sid.to(0.75,1.5,nx,'laugh');yield 1.8;for(let i=0;i<60;i++){nx.yaw=c.yaw+i*TAU/30;yield 0.035;}nx.act('sitLaugh');yield 1.6;nx.stand();nx.at(0.05,2.2,'r','dance2');yield 1.4;yield nx.to([[1.4,2.4],[2.7,1.5]],'o','idle');nx.seatOn(2.7,0.95,0.42,'o','sitLook');}
    sid.to(0.75,1.5,'l','idle');wild.al=0;wild.on=true;wild.gone=false;wild.at(-5.1,3.3,'r');wild.al=0;wild.alT=1;yield wild.to(-3.9,2.9,'r','look');}},
last:['sid','Last one out, and my scissors are tired. Come back when you cannot see out.'],
say:`
sid> People tell me things. It's because I'm behind them and I'm holding something sharp.
sid> I do it out here since the pipe burst. I'm not going back in. Look at that sky, that's my ceiling.
sid> He hasn't had it cut since his divorce. I didn't ask. You can read a head like a tree.
sid> A bit off the top is never about the top.
sid> The man who owned all this land called his streets King, Queen, Prince and Duke. I'd have liked a Rue du Barbier. There's still time.
sid> I couldn't do a thing with your fur, love. Somebody got it right the first time.
wild> I walked past nine times. The tenth time he just turned the chair round and waited.
wild> I'm keeping the first bit in an envelope. My daughter used to hide pencils in it.
neat> My ears! I'd forgotten that I had these. There's a wind.
neat> I feel like I've put down a bag that I've been carrying for three years.
next> I don't need a haircut. I'm here for the spinning.
next> When he does the back of the neck it tickles, and you mustn't laugh. That's the hard bit.
mum> He charges the kids nothing, and he charges them double if they cry, so nobody ever cries. It's nonsense. It works.
mum> My dad cut mine in the kitchen with a bowl. I looked like a mushroom till I was twelve, and I miss it more than I can say.`,
two:[`sid> How short?
wild> I'd like to be somebody else.
sid> I can do you, but tidier.
wild> That'll do.`,
`next> Can I go round again?
sid> You've been round again.
next> Backwards, though.`,
`mum> Do you ever cut your own?
sid> Every time I'm sad.
mum> It looks lovely.
sid> Thank you. It's been a good year.`]},

/* ---------------------------------------------------------------- Rue Queen: everybody is queen for five minutes */
teaparty:{cast:{dot:['casual',0xe59aa8,0x3a4a6a,{s:0.62}],hub:['suit',0x3a4a6a,0x2a2e3a,{n:8118}],rae:['casual',0x4a8a5a,0x3a3a44],nell:['woman',0xa893c8,0x3a3a44,{n:9611}],bird:['pigeon',null,null,{s:1}]},
set(p){p.at(0,1.5);p.slab(0,0.1,3.4,2.9,0xb84a5a,0.012);p.slab(0,0.1,3.1,2.6,C.cream,0.016);p.slab(0,0.1,2.9,2.4,0xb84a5a,0.02);p.at(0,1.55);p.round(0.5,0.62,C.wood);p.cloth(0.5,0.62,C.white);for(const [u,v,y,col] of [[-0.95,1.25,PI/2-0.3,C.teal],[0.95,1.25,-PI/2+0.3,C.mus],[-0.55,0.72,0.3,C.lilac]]){p.at(u,v,y);p.chair(col);}p.at(0.5,0.72,-0.3);p.stool(C.red,0.5);
  p.at(0,1.55,0,0.625);p.plate(-0.28,0,0.12);p.plate(0.27,0,0.14);p.plate(-0.18,0,-0.24);p.mug(-0.3,0,-0.06,C.pink);p.mug(0.24,0,-0.1,C.sky);p.mug(0.02,0,-0.36,C.mus);p.at(0.02,1.55,0,0.625);p.cake(0.005,C.pink,0.12,0.1);p.at(-2.4,0.95,0.3);p.sign('HER MAJESTY\nis at tea\n(ask to be next)',0.7,0.46,{y:1.1,z:0.02,ink:'#8a2a5a'});p.pole(1.08,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(2.3,0.95,-0.3);for(let i=0;i<5;i++){p.at(1.7+i*0.32,0.9);p.rod([0,0,0],[0,1.5+0.1*sin(i*2),0],0.012,C.wood);p.cut([[-0.1,0],[0.1,0],[0,-0.22]],[C.red,C.mus,C.teal,C.pink,C.sky][i],0.01,p.M(0,1.5+0.1*sin(i*2),0));}
  p.at(0,0);p.part('crown',q=>{for(let i=0;i<9;i++){const a=i*TAU/9,x=cos(a)*0.12,z=sin(a)*0.12;q.box(x,0.03,z,0.09,0.06,0.012,C.gold,0,-a+PI/2,0,0.002);q.cut([[-0.04,0],[0.04,0],[0,0.075]],C.gold,0.012,q.M(x,0.058,z,0,-a+PI/2,0));q.sph(cos(a)*0.128,0.03,sin(a)*0.128,0.013,[C.red,C.teal,C.pink][i%3],6,5);}});p.part('pot',q=>{q.sph(0,0.08,0,0.09,C.white,14,10,0.9);q.cyl(0,0.155,0,0.05,0.015,C.pink,14);q.sph(0,0.185,0,0.015,C.pink,6,5);q.tube([[0,0.06,0.08],[0,0.09,0.14],[0,0.15,0.17]],0.014,C.white,6);q.ring(0,0.09,-0.11,0.04,0.01,C.white,0,PI/2,12,5);for(let i=0;i<5;i++)q.sph(cos(i*1.25)*0.082,0.08,sin(i*1.25)*0.082,0.014,C.pink,5,4);});},
*act(c){const {dot,hub,rae,nell,bird,crown,pot}=c;const Q=[dot,hub,rae,nell],S=[[-0.95,1.25,0.46,PI/2-0.3],[0.95,1.25,0.46,-PI/2+0.3],[-0.55,0.72,0.46,0.3],[0.5,0.72,0.5,-0.3]];const sit=(i,cl)=>Q[i].seatOn(S[i][0],S[i][1],S[i][2],S[i][3],cl||'sit');Q.forEach((q,i)=>sit(i));Q[0].act('sitTalk');bird.at(1.5,2.4,'l','idle');pot.set(0.12,1.72,0.63,-0.6);let k=0,w=0;const wear=i=>crown.hold(Q[i],{f:0.0,y:i===0?1.12:1.02,k:1,roll:0.06});const HT=()=>{const q=Q[w];crown.hold(q,{f:0,y:q.kid?1.5:1.42,roll:0.07});};HT();
  while(!c.over){k++;const q=Q[w];q.act('sitPoint');yield 1.4;/* orders */const o=Q[(w+1)%4],m=Q[(w+2)%4],n=Q[(w+3)%4];
    if(w%2===0){/* tea, at once */o.act('sitNod');yield 0.8;o.stand();o.at(...[[-1.4,2.0],[1.4,2.0],[-1.3,0.8],[1.1,0.75]][(w+1)%4],[0,1.55],'bow');yield 1.1;pot.hold(o,{f:0.36,r:0.1,y:0.95});o.act('present');yield 0.8;const P=[[-0.75,2.1],[0.75,2.1],[-0.15,2.3]];yield o.to([P[k%3]],[0,1.55],'present',0.9);for(let r=0;r<2;r++){pot.hold(o,{f:0.42,r:0.06,y:0.98,pitch:0.8});c.snd('drip',pot,{vol:0.03,range:9});yield 1;pot.hold(o,{f:0.36,r:0.1,y:0.95});yield 0.4;}pot.a=null;pot.set(0.12,1.72,0.63,-0.6);q.act('sitSip');m.act('sitSip');yield 1.2;sit((w+1)%4);}
    else{/* somebody has to do a trick */m.stand();m.at(...[[-1.4,2.3],[1.4,2.3],[-1.2,2.4],[1.2,2.4]][(w+2)%4],'o','bow');yield 0.9;for(const cl of ['dance2','yogaT','juggle'].slice(0,2+(k%2))){m.act(cl);yield 1.8;}m.act('bow');[q,o,n].forEach(a=>a.act('sitLaugh'));yield 1.6;sit((w+2)%4);}
    /* the pigeon would like some */if(k%3===0){yield bird.to(0.8,2.15,[0,1.55],'peck',0.7);yield 1.6;n.act('sitFeed');yield 1.6;bird.to(1.5,2.4,'l','idle',0.7);}
    if(c.miko(0,2.6,2.2)&&!c.kn){c.kn=1;q.say(c.pick(['Kneel. Or sit. Or lie down, that will do. I name you Lady Miko of the Kerb.','We have a visitor from the kingdom of Under the Table. Somebody give her a biscuit.']));Q.forEach(a=>a.act('sitWave'));yield 3;c.kn=0;}
    /* and the crown goes on */q.act('sitHair');yield 0.6;const nx=(w+1)%4;q.act('sitStretch');crown.a=null;const [u,v]=S[w],[u2,v2]=S[nx];crown.set(u,v,1.6);yield c.move(crown,{u:0,v:1.5,h:1.75},0.6);w=nx;Q[w].act('sitTilt');yield c.move(crown,{u:u2,v:v2,h:1.42},0.6);HT();Q.forEach((a,i)=>i!==w&&a.act('sitNod'));c.snd('cheer',Q[w],{vol:0.03,range:16});yield 1.6;Q.forEach(a=>a.act('sit'));yield 0.6;}},
last:['dot','The palace is closed. The Queen has got to have a bath. All of the queens.'],
say:`
dot> You can be queen after Nell. You've got to do one good law and one silly one.
dot> My good law was, nobody eats lunch alone. My silly one was the same but with hats.
dot> The tea's water. The cake's real. I was very clear about that.
dot> You have to stick your little finger out or it doesn't go down.
hub> I'm a judge. A real one. I've been overruled twice since two o'clock.
hub> I haven't worn a paper crown since I was seven. It still makes your back go straight.
hub> My law's that if you say sorry and you mean it, it's finished. She said, isn't that the law already? I had to look at my tea for a bit.
rae> I was only walking by with my shopping. I've been a duchess for an hour and the ice cream's gone.
rae> I made everyone say something kind to the person on their left. The judge went bright red.
rae> You can tell a lot about people by what they do when they've got the crown. Most of them give out cake.
nell> There was a real queen's name on this street before there was a street. McCord drew the lines and wrote Queen on one. Nobody asked her to tea, I suppose. So we do.
nell> I've had the crown twice, and what I noticed is that it's lighter when somebody passes it to you.
nell> The pigeon's the ambassador. He's from Rue William. Relations are good.
nell> At my age they stop asking what you'd like. This one asked me. I said, more jam. And there was more jam!`,
two:[`dot> Off with his head!
hub> On what grounds?
dot> He took two biscuits.
hub> Guilty.`,
`nell> What's my silly law, then?
rae> Every dog gets a birthday on Thursdays.
nell> That isn't silly at all.
dot> Then you've got to do another one.`,
`hub> May I pour, Your Majesty?
dot> Can you do it without spilling?
hub> No.
dot> You may.`]},

/* ---------------------------------------------------------------- Rue Prince: a tournament on brooms */
joust:{cast:{sir1:['casual',0xc8503a,0x3a3a44,{n:3131}],sir2:['casual',0x3a66a4,0x3a3a44],herald:['casual',0xe2a63c,0x3a4a6a,{s:0.64}],gran:['woman',0x74385a,0x3a3a44,{n:9611}]},
set(p){/* the barrier between them: boxes and a sheet */for(let i=0;i<5;i++){p.at(-3.0+i*1.5,2.35);p.carton(0.5,0.4,0.3,i%2?0xb98a5a:0xc79a66);p.solid(0.55,0.32,0.5);if(i<4){p.at(-2.25+i*1.5,2.35);p.box(0,0.34,0,1.05,0.05,0.05,i%2?C.red:C.white);}}p.at(0,0.85);p.bench(1.4,C.wood);for(const [s,col] of [[-1,C.red],[1,C.blue]]){p.at(s*4.6,0.95);p.rod([0,0,0],[0,2.0,0],0.022,C.wood);p.base(0.16);p.cut([[0,2.0],[s*-0.62,1.94],[s*-0.45,1.76],[s*-0.62,1.56],[0,1.5]],col,0.012);p.cut(p.oval(s*-0.2,1.75,0.09,0.09,16),C.cream,0.018);p.solid(0.22,0.22,1.9);}
  p.at(0,0);const horse=(q,col,mane)=>{q.rod([0,0.0,-0.62],[0,0.06,0.42],0.016,C.wood);q.lathe([[0.02,0],[0.05,0.05],[0.1,0.2],[0.09,0.27],[0.001,0.27]],C.straw,10,q.M(0,-0.02,-0.55,-PI/2-0.1,0,0));q.box(0,0.16,0.44,0.11,0.26,0.15,col,-0.25,0,0,0.04);q.box(0,0.25,0.57,0.1,0.13,0.24,col,0.25,0,0,0.04);for(const s of [-1,1]){q.sph(s*0.055,0.29,0.52,0.016,C.black,6,5);q.box(s*0.035,0.35,0.44,0.03,0.08,0.02,col);}for(let i=0;i<4;i++)q.sph(0,0.33-i*0.07,0.37-i*0.012,0.04,mane,6,5);};p.part('h1',q=>horse(q,C.oak,C.black));p.part('h2',q=>horse(q,C.cream,C.straw));p.parts('ln',2,(q,i)=>{q.rod([0,0,-0.35],[0,0,1.2],0.03,i?C.sky:C.pink,8);q.sph(0,0,1.22,0.075,C.cream,9,7);for(let k=0;k<4;k++)q.ring(0,0,0.05+k*0.28,0.032,0.01,C.white,0,0,10,4);});p.parts('sh',2,(q,i)=>{q.cut([[-0.17,0.2],[0.17,0.2],[0.17,-0.02],[0,-0.24],[-0.17,-0.02]],i?C.blue:C.red,0.025);q.cut([[-0.035,0.2],[0.035,0.2],[0.035,-0.2],[-0.035,-0.2]],C.cream,0.03);q.cut([[-0.17,0.08],[0.17,0.08],[0.17,0.01],[-0.17,0.01]],C.cream,0.03);});p.parts('hl',2,(q,i)=>{q.lathe([[0.165,0],[0.17,0.08],[0.13,0.17],[0.05,0.2],[0.001,0.2]],C.steel,16);q.ring(0,0.01,0,0.168,0.012,C.iron,PI/2,0,18,4);q.rod([0,0.19,0],[0,0.26,0],0.012,C.iron);for(let k=0;k<4;k++)q.sph(0,0.27+0.02*k,-0.03*k-0.02,0.035,i?C.sky:C.red,6,5);});p.part('kaz',q=>{q.rod([0,0,0],[0,0,0.34],0.014,C.gold);q.lathe([[0.014,0],[0.06,0.1],[0.066,0.1],[0.02,0]],C.gold,12,q.M(0,0,0.32,PI/2,0,0));q.cut([[-0.09,0],[0.09,0],[0.09,-0.16],[0,-0.11],[-0.09,-0.16]],C.red,0.008,q.M(0,-0.01,0.2,0,PI/2,0));});},
*act(c){const {sir1,sir2,herald,gran,h1,h2,ln,sh,hl,kaz}=c;const K=[sir1,sir2],Hh=[h1,h2];const arm=(i,aim)=>{const a=K[i];Hh[i].hold(a,{f:0.05,y:0.42});ln[i].hold(a,{f:aim?0.25:0.12,r:0.17,y:aim?0.86:0.75,pitch:aim?-0.02:-1.15});sh[i].hold(a,{f:0.24,r:-0.14,y:0.82});hl[i].hold(a,{f:0,y:1.44});};sir1.at(-4.2,2.95,'r','idle');sir2.at(4.2,1.75,'l','idle');herald.at(-2.1,3.6,'o','idle');gran.seatOn(0,0.9,0.46,'o','sitLook');[0,1].forEach(i=>arm(i,0));kaz.hold(herald,{f:0.12,y:1.0});let k=0,sd=1;
  while(!c.over){k++;herald.turn('o');herald.act('callOut');kaz.hold(herald,{f:0.18,y:1.12,pitch:-0.25});yield 1.6;sir1.act('bow');sir2.act('bow');yield 1.3;gran.act('sitWave');yield 0.8;[0,1].forEach(i=>arm(i,1));herald.act('hang');kaz.hold(herald,{f:0.12,y:0.8});yield 0.6;herald.act('up');
    sir1.to(sd*4.2,2.95,null,'idle',2.5,'run');sir2.to(-sd*4.2,1.75,null,'idle',2.5,'run');c.snd('clop',sir1,{vol:0.05,rate:1.3});yield ()=>abs(sir1.uv()[0]-sir2.uv()[0])<1.5;const hit=k%3;
    if(hit===0){/* both miss, and both are very proud */yield [sir1,sir2];K.forEach(a=>a.act('up'));gran.act('sitShrug');yield 1.6;}
    else{const l=hit===1?sir2:sir1,i=hit===1?1:0;c.snd('thump',l,{made:1,vol:0.1});sh[i].a=null;const [u,v]=l.uv();sh[i].set(u,v,0.9);c.move(sh[i],{u:u-0.5*sd,v:v+(i?0.0:0.5),h:0.02,pitch:-PI/2},0.6,{arc:0.5});l.path.length=0;l.slide(u,v);l.wk=null;l.act('grassLie');Hh[i].a=null;Hh[i].set(u,v+0.35,0.03,PI/2);ln[i].hide();yield 0.9;gran.act('sitHair');l.act('grassLook');yield 1;/* the winner comes back and gives a hand */const w=K[1-i];yield w.to(u+0.75*(w===sir1?-1:1)*1,w===sir1?2.95:1.75,l,'cartIdle',1.6);w.act('dj');yield 0.7;l.at(u,v,w,'dj');Hh[i].hold(l,{f:0.05,y:0.42});yield 0.8;l.act('laugh');w.act('laugh');gran.act('sitNod');herald.act('clap');yield 1.8;l.act('bow');yield 0.8;sh[i].hold(l,{f:0.24,r:-0.14,y:0.82});arm(i,0);yield [w.to(w===sir1?sd*4.2:-sd*4.2,w===sir1?2.95:1.75,null,'idle',1.2),l.to(l===sir1?sd*4.2:-sd*4.2,l===sir1?2.95:1.75,null,'idle',1.2)];}
    sd*=-1;sir1.turn(sd>0?'r':'l');sir2.turn(sd>0?'l':'r');[0,1].forEach(i=>arm(i,0));if(k%2===0){/* a flower from the lady */yield herald.to([[1.0,3.5],[1.0,1.5]],gran,'bow',1.5);gran.act('sitPoint');yield 1.6;yield herald.to([[1.0,3.5],[-2.1,3.6]],'o','idle',1.6);}yield 1;}},
last:['herald','Hear ye! It is dinner! The knights have to put the brooms back where they were!'],
say:`
sir1> For honour! And for the last slice, which is the actual prize.
sir1> My horse is called Broom. He sweeps on weekdays.
sir1> I sell insurance. I'm not allowed to say what I think of the risk here.
sir1> You charge at someone, you both fall over, and then you give them a hand up. I wish that meetings went like this.
sir2> He's got the longer arm. I've got the better hat.
sir2> We were at school together. I used to be scared of him. I had no idea he was scared of me. We found out in armour.
sir2> There used to be hundreds of real horses in the stables round here. I reckon they'd be laughing.
sir2> I lost three in a row and I've never eaten better in my life.
herald> Hear ye, hear ye! It means shut up.
herald> I announce them, and I say who won, and I say who was brave. It's nearly always the other one.
herald> My voice is too big for my size. My teacher wrote it down like it was bad.
gran> They're fighting for my hand. One of them's my grandson and the other one's the plumber.
gran> I knighted them with a rolling pin. It's all legal.
gran> You'd carry a lance beautifully, dear. Crosswise. You'd take the pair of them off at the knees.`,
two:[`sir1> Do you yield?
sir2> Never!
sir1> There's quiche.
sir2> I yield.`,
`herald> Who's this knight?
sir2> Sir Kevin of the Second Floor.
herald> And what's he done?
sir2> He fixed the lift.`,
`gran> You dropped your shield, love.
sir1> It was a trick.
gran> Was the falling over a trick?
sir1> That was the second part.`]},

/* ---------------------------------------------------------------- Rue Duke: hide and seek, everybody hidden badly */
hiding:{cast:{seek:['casual',0xe07c34,0x3a4a6a,{s:0.6}],thin:['man',0x3a66a4,0x3a3a44,{n:8118}],leaf:['woman',0x4a8a5a,0x3a3a44],boxy:['casual',0xc8503a,0x3a3a44],read:['suit',0x3a3a44,0x2a2e3a]},
set(p){p.at(-3.2,1.1);p.cyl(0,0,0,0.05,2.5,C.iron,10);p.cyl(0,0,0,0.13,0.1,C.iron,12,0.09);p.sign('RUE DUKE',0.5,0.16,{y:2.4,z:0.06,ink:'#fff7e8',bg:'#2a4a3a'});p.solid(0.22,0.22,2.4);p.at(-0.9,0.95);p.lathe([[0.001,0],[0.24,0],[0.3,0.36],[0.33,0.36],[0.33,0.42],[0.27,0.42],[0.25,0.38],[0.001,0.38]],C.terra,18);p.solid(0.62,0.62,0.45);for(let i=0;i<5;i++){p.at(-0.9+0.14*cos(i*1.25),0.95+0.14*sin(i*1.25));p.rod([0,0.36,0],[0.05*cos(i*1.25),0.85,0.05*sin(i*1.25)],0.012,C.moss,5);}p.at(3.3,0.95,-0.2);p.bench(1.3,C.green);
  p.at(0,0);p.parts('lf',2,q=>{for(let i=0;i<6;i++)q.add(new q.T.SphereGeometry(0.12,7,5),i%2?C.leaf:C.moss,q.M(0.09*cos(i),0.1+0.09*i,0.05*sin(i*2),0.3,i,0.5*cos(i)).multiply(new q.T.Matrix4().makeScale(0.6,1.2,0.35)));q.rod([0,-0.15,0],[0,0.6,0],0.012,C.dark);});p.part('box',q=>{for(const s of [-1,1]){q.box(s*0.33,0.6,0,0.02,1.2,0.62,0xc79a66);q.box(0,0.6,s*0.31,0.66,1.2,0.02,0xc79a66);}q.box(0,1.21,0,0.68,0.02,0.64,0xb98a5a);q.box(0,1.222,0,0.07,0.006,0.63,0xe5cfa0);q.cut([[-0.12,0.05],[0.12,0.05],[0.12,-0.05],[-0.12,-0.05]],C.black,0.006,q.M(0,0.92,0.322));q.cut([[-0.05,0],[0.05,0],[0.05,0.14],[0.1,0.14],[0,0.26],[-0.1,0.14],[-0.05,0.14]],C.dark,0.004,q.M(0.18,0.18,0.322));});p.part('news',q=>{q.box(-0.16,0,0,0.31,0.42,0.01,C.white,0,0.25,0);q.box(0.16,0,0,0.31,0.42,0.01,C.white,0,-0.25,0);for(const s of [-1,1])for(let i=0;i<6;i++)q.box(s*0.16,0.14-i*0.055,0.012,0.24,0.02,0.004,i?0xb8b4a8:C.black,0,-s*0.25,0);q.cut(q.oval(-0.16,0.03,0.018,0.018,8),C.black,0.02);});},
tick(c){if(c.lk)[0,1].forEach(i=>c.lf[i].hold(c.leaf,{f:0.12,r:i?0.2:-0.2,y:1.05,roll:i?-0.3:0.3}));},
*act(c){const {seek,thin,leaf,boxy,read,lf,box,news}=c;const T=()=>{thin.to([[-3.2,1.9],[-3.2,0.72]],'o','leanW',1.8);leaf.to(-0.9,0.5,'o','yogaT',1.8);boxy.to([[1.2,1.9],[1.2,1.3]],'o','squat',1.8);read.to([[3.3,1.6]],'o','idle',1.8);};thin.at(-2.2,2.4,'r','idle');leaf.at(-0.6,2.2,'r','idle');boxy.at(0.9,2.3,'l','idle');read.at(2.4,2.4,'l','idle');seek.at(0.4,3.4,'o','idle');lf.forEach(q=>q.hide());box.set(1.2,1.3,0);news.hide();c.lk=0;let k=0;
  while(!c.over){k++;/* she counts, with her hands over her eyes, facing away */seek.turn('o');seek.act('hair');seek.say(c.pick(['One! Two! Six! Seven! Nineteen!','Ten! Nine! I am not looking! Four!','One elephant! Two elephant! Lots of elephant!']));box.a=null;c.move(box,{u:1.2,v:1.3,h:1.5},0.6);T();yield 2.4;c.lk=1;lf.forEach(q=>q.show(1));leaf.act('yogaT');yield boxy;yield c.move(box,{h:0.12},0.4);c.snd('thump',box,{made:1,vol:0.05});yield read;read.seatOn(3.3,1.0,0.46,'o','sit');news.hold(read,{f:0.3,y:0.98});yield thin;yield 1;
    /* ready or not */seek.turn('i');seek.act('look');yield 0.6;seek.act('hips');yield 0.8;/* past the lamp post */yield seek.to([[-1.6,2.9],[-3.0,1.75]],[-3.2,0.8],'look',1.1);yield 1;thin.act('yogaT');seek.turn('o');seek.act('scratch');yield 1.4;/* the plant sneezes */yield seek.to([[-1.8,2.0],[-0.9,1.75]],[-0.9,0.5],'look',1.1);yield 0.8;c.snd('sniff',leaf,{vol:0.08,rate:0.8});leaf.act('hair');yield 0.6;leaf.act('yogaT');seek.act('watch');yield 1.4;
    /* the box walks */const [bu]=[1.2];c.par(function*(){for(let i=0;i<24;i++){boxy.slide(1.2+i*0.03,1.3);box.u=1.2+i*0.03;box.h=0.12+0.03*(i%4<2?1:0);yield 0.06;}});yield 1.5;seek.turn(box);yield 0.7;yield seek.to(1.5,2.15,box,'hips',1.1);yield 0.8;box.h=0.05;yield 0.9;seek.act('laugh');yield 1.3;/* and a man with his newspaper upside down */yield seek.to([[2.3,2.4],[3.2,2.1]],[3.3,1.0],'look',1.1);yield 0.7;news.hold(read,{f:0.3,y:1.12});yield 0.5;news.hold(read,{f:0.3,y:0.98});seek.act('scratch');yield 1.3;
    /* she knew all along */if(k%2){yield seek.to(0.4,2.9,'i','hips',1.3);seek.act('callOut');seek.say(c.pick(['I give up! You are all too good!','Nobody here! Only a box with shoes!','I will have to go home and live on my own!']));yield 2.2;box.a=null;boxy.act('up');yield c.move(box,{h:1.5},0.35);thin.at(-2.75,1.3,seek,'up');leaf.act('up');news.hide();read.stand();read.at(3.0,1.7,seek,'up');c.snd('cheer',seek,{vol:0.05});seek.act('hop');yield 2;[thin,leaf,boxy,read,seek].forEach(q=>q.act('laugh'));yield 1.8;}
    else{const F=[thin,leaf,boxy,read],G=[[-2.4,1.9],[-0.9,1.75],[1.6,2.1],[3.1,2.1]];for(let i=3;i>=0;i--){yield seek.to(G[i][0],G[i][1],F[i],'point',1.9);if(i===3){news.hide();read.stand();read.at(3.3,1.5,seek,'laugh');}if(i===2){box.a=null;boxy.act('up');c.move(box,{h:1.5},0.3);}if(i===1){leaf.act('laugh');}if(i===0){thin.at(-2.8,1.2,seek,'hang');}yield 0.9;F[i].act('laugh');}seek.act('up');yield 1.4;}
    c.lk=0;lf.forEach(q=>q.hide());c.move(box,{h:1.5},0.3);boxy.act('idle');yield 0.4;thin.to([[-2.6,1.9],[-2.2,2.4]],'r','idle');leaf.to([[-0.2,0.9],[-0.6,2.2]],'r','idle');boxy.to([[1.2,1.95],[0.9,2.3]],'l','idle');yield boxy;c.move(box,{h:0,u:1.2},0.6);read.to(2.4,2.4,'l','idle');seek.to(0.4,3.4,'i','talk',1.5);yield [thin,leaf,read,seek];yield 1.8;}},
last:['seek','Found everybody! You can stop being a plant now, it is bath time.'],
say:`
seek> I can see all of them. Don't tell. They try so hard.
seek> Dad thinks he's thinner than a pole. He isn't, but I love him.
seek> You're allowed to help, but you can't sniff. Sniffing is cheating.
seek> When you find somebody they always look so happy. That's why I like being the one who looks.
thin> Shh. I'm a post.
thin> She walks right past me every time. She's either terrible at this or very, very kind.
thin> They call it Duke, this one, after King and Queen and Prince. I've been behind its sign for a quarter of an hour and I've read it a lot.
leaf> I'm a fern. Keep walking.
leaf> I run a department. Forty people. Nobody's asked me to be a fern since 1988, and I hadn't noticed I was waiting.
leaf> There's a beetle on me. I can't move. He believes it.
boxy> This box is empty.
boxy> It's nice in here. It smells of oranges, and somebody's looking for me. What more do you want?
read> I'm only a man on a bench with a paper. The paper's the right way up. Is it?
read> I got off the bus at the wrong stop, a child shouted hide, and I hid. Best stop on the line.`,
two:[`seek> Is there anybody in this box?
boxy> No.
seek> All right.`,
`thin> Is she coming?
leaf> Plants don't talk, Philippe.
thin> Nor do posts.
leaf> Then we're both in trouble.`,
`read> How long have you been hiding?
thin> Since lunch.
read> Does she know?
thin> She brought me a sandwich.`]},

/* ---------------------------------------------------------------- Rue Nazareth: the first steps of a robot */
robot:{cast:{iris:['casual',0x2f7f80,0x3a3a44],theo:['casual',0xe2a63c,0x3a3a44,{n:3737}],vee:['woman',0x74385a,0x3a3a44,{n:9611}]},
set(p){p.at(-3.6,1.0,0.25);p.table(1.3,0.6,0.74,C.wood);p.at(-3.6,1.0,0.25,0.74);p.box(-0.2,0.012,0.05,0.4,0.02,0.28,C.iron,0,0,0,0.006);p.box(-0.2,0.15,-0.11,0.4,0.27,0.015,C.iron,-0.2);p.e=-0.4;p.box(-0.2,0.15,-0.1,0.36,0.23,0.008,0x2a7a6a,-0.2);for(let i=0;i<4;i++)p.box(-0.26+0.03*(i%2),0.21-i*0.04,-0.09,0.18-0.03*(i%3),0.012,0.004,0xa8f0c8,-0.2);p.e=0;p.mug(0.32,0,0.1,C.red);for(let i=0;i<5;i++)p.box(0.12+0.08*i,0.02,-0.12+0.04*(i%2),0.05,0.03,0.05,[C.red,C.sky,C.mus,C.green,C.steel][i],0,i,0,0.005);p.rod([0.46,0.02,0.15],[0.6,0.02,0.02],0.01,C.steel);p.at(0.3,1.0);for(let i=0;i<8;i++){p.at(-2.0+i*0.7,3.4);p.slab(0,0,0.05,i%4?0.14:0.3,0xf4f1e8,0.014);}p.at(4.1,1.0,-0.3);p.sign('FALLS TODAY\n17',0.6,0.4,{y:1.05,z:0.02,ink:'#2a5a5a',name:'cnt'});p.pole(1.04,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(3.3,1.1,-0.2);p.plant(C.leaf,1,C.terra,C.red);p.solid(0.28,0.28,0.4);
  p.at(0,0);const g=0xb8c4c8,d=0x5a686e;p.part('bod',q=>{q.box(0,0,0,0.3,0.34,0.22,g,0,0,0,0.035);q.box(0,0.03,0.112,0.2,0.16,0.01,d,0,0,0,0.01);q.e=-0.6;q.sph(-0.05,0.05,0.12,0.018,0xf08a5a,7,5);q.sph(0.0,0.05,0.12,0.018,0xf0d05a,7,5);q.sph(0.05,0.05,0.12,0.018,0x7ae08a,7,5);q.e=0;q.box(0,-0.02,-0.13,0.18,0.2,0.06,C.red,0,0,0,0.02);q.cyl(0,0.17,0,0.045,0.05,d,12);});p.part('hed',q=>{q.box(0,0.1,0,0.27,0.2,0.21,g,0,0,0,0.04);q.box(0,0.1,0.1,0.22,0.14,0.02,C.black,0,0,0,0.02);q.e=-0.9;for(const s of [-1,1])q.sph(s*0.055,0.11,0.112,0.026,0x9af0f0,9,7);q.ring(0,0.075,0.113,0.03,0.006,0x9af0f0,0,0,10,4,-PI);q.e=0;q.rod([0,0.2,0],[0,0.3,0],0.006,d);q.sph(0,0.31,0,0.02,C.red,8,6);for(const s of [-1,1])q.add(new q.T.CylinderGeometry(0.035,0.035,0.03,12).rotateZ(PI/2),d,q.M(s*0.147,0.1,0));});p.parts('leg_',2,q=>{q.sph(0,0,0,0.035,d,8,6);q.box(0,-0.09,0,0.055,0.16,0.055,g,0,0,0,0.012);q.box(0,-0.2,0.03,0.09,0.05,0.16,C.red,0,0,0,0.015);});p.parts('arm',2,q=>{q.sph(0,0,0,0.032,d,8,6);q.box(0,-0.09,0,0.045,0.16,0.045,g,0,0,0,0.012);q.ring(0,-0.2,0,0.032,0.012,d,0,0,12,5,PI*1.5);});p.part('flw',q=>{q.rod([0,-0.1,0],[0,0.06,0],0.006,C.leaf,4);for(let i=0;i<6;i++)q.sph(cos(i*1.05)*0.03,0.07+sin(i*1.05)*0.03,0,0.018,C.red,6,5);q.sph(0,0.07,0.008,0.016,C.gold,6,5);});p.part('pad',q=>{q.box(0,0,0,0.24,0.32,0.012,C.oak);q.box(0,-0.01,0.008,0.2,0.26,0.004,C.white);});},
tick(c,dt){const r=c.rb;if(!r)return;const {bod,hed,leg_,arm,flw}=c,S=1.5;/* he is put together here: walking he rocks, fallen he lies */const w=r.go?sin(c.t*7*r.go):0,f=r.f,H=(0.42*(1-f)+0.13*f)*S,s=sin(r.y),k=cos(r.y);const P=(q,x,y,z,pitch,roll)=>{/* body frame: tips forward by f*90 degrees */const a=f*PI/2*r.d,cy=cos(a),sy=sin(a),Y=y*cy-z*sy,Z=y*sy+z*cy;const px=x*S,pz=Z*S;q.u=r.u+px*k+pz*s;q.v=r.v-px*s+pz*k;q.h=Math.max(0.02,H+Y*S);q.yaw=r.y;q.pitch=a+(pitch||0);q.roll=(roll||0)+0.09*w*(1-f);q.k=S;q.a=null;};P(bod,0,0,0);P(hed,0,0.2,0,r.nod||0,0);if(f<0.5)hed.yaw+=(r.lk||0);[0,1].forEach(i=>{const g=i?1:-1;P(leg_[i],g*0.08,-0.19,0,f>0.5?0.2*sin(c.t*9+i*3)*(r.kick||0):0.5*w*g);P(arm[i],g*0.185,0.12,0,r.up?-2.4+0.25*sin(c.t*8)*g:(r.arm&&i?-1.35:-0.4*w*g+0.15));});if(r.arm===2){flw.u=r.u+0.19*S*k+0.33*s;flw.v=r.v-0.19*S*s+0.33*k;flw.h=H+0.13*S;flw.k=1;flw.a=null;}},
*act(c){const {iris,theo,vee,flw,pad}=c;const r=c.rb={u:-2.2,v:2.3,y:PI/2,f:0,d:1,go:0};iris.at(-3.2,2.5,'r','idle');theo.at(1.0,1.25,'o','mapH');pad.hold(theo,{f:0.26,y:1.02,pitch:-0.5});vee.at(3.4,2.4,'l','idle');flw.hide();c.n=17;let k=0;const spin=function*(y,sec=0.6){const y0=r.y,n=Math.round(sec*25);let d=y-y0;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;for(let i=1;i<=n;i++){r.y=y0+d*i/n;yield 0.04;}};const walk=function*(u1,sp=0.45){r.go=1;while(abs(u1-r.u)>0.03){const d=Math.sign(u1-r.u);r.u+=d*sp*0.04*(0.6+0.4*abs(sin(c.t*7)));yield 0.04;}r.go=0;};const fall=function*(d){r.d=d;r.go=0;for(let i=1;i<=9;i++){r.f=(i/9)**2;yield 0.035;}c.snd('clack',c.bod,{vol:0.1,rate:0.8});c.n++;c.cnt.draw('FALLS TODAY\n'+c.n);r.kick=1;};const rise=function*(){r.kick=0;for(let i=1;i<=14;i++){r.f=1-i/14;yield 0.05;}r.f=0;};
  while(!c.over){k++;yield* spin(PI/2);iris.act('dj');theo.turn(c.bod);yield 0.8;const goal=k%3===0?2.75:k%3===1?0.4:1.5;c.par(function*(){for(;;){if(c.fol===0)return;iris.slide(Math.max(-3.4,r.u-0.8),2.45);iris.face=null;iris.yaw=c.yaw+PI/2;iris.act(r.go?'cartPush':'cartIdle');yield 0.05;}});c.fol=1;yield* walk(-0.8);theo.act('nod');yield 0.4;theo.act('mapH');yield* walk(goal);
    if(k%3){/* down he goes */c.fol=0;yield* fall(k%3===1?1:-1);iris.act('hang');theo.act('hair');vee.act('look');yield 1.4;if(c.miko(r.u,r.v,1.8)){vee.say('Look at that, she is checking if he is all right. Good girl.');yield 1.4;}theo.act('sketch');yield 1;iris.act('hips');yield 1;/* he can do it himself */iris.act('dj');yield 0.5;theo.act('watch');yield* rise();yield 0.4;r.up=1;iris.act('up');theo.act('up');vee.act('clap');c.snd('cheer',iris,{vol:0.04});yield 2;r.up=0;theo.act('mapH');}
    else{/* all the way, and there is something he was asked to bring */c.fol=0;iris.act('watch');yield 0.4;yield* spin(PI);r.nod=0.3;r.arm=1;yield 0.8;r.arm=2;r.nod=0;c.snd('flick',c.bod,{made:1,vol:0.05,range:8});yield 0.6;yield* spin(PI/2+0.15);vee.act('scoop');yield 0.8;r.arm=1;flw.hold(vee,{f:0.28,y:0.95});vee.act('cartIdle');yield 0.6;r.arm=0;vee.act('laugh');iris.act('up');theo.act('clap');yield 1.8;vee.act('hair');yield 1;}
    yield* spin(-PI/2);c.fol=0;iris.to(-3.2,2.7,'r','idle',1.2);yield* walk(-2.2,0.6);flw.hide();yield* spin(0.0);r.up=1;yield 1.2;r.up=0;yield 0.5;}},
last:['iris','Battery is at four percent. He goes in the pram now. No, he likes the pram.'],
say:`
iris> He's called Bernard. He's two weeks old and he's fallen over more than anybody I know.
iris> We don't catch him. We did at first, and he learned to be caught.
iris> The hard bit was getting up. Any fool can program walking.
iris> He's made from a washing machine, two bikes and my patience.
iris> He stops when he sees you. We never taught him that. We're looking into it.
theo> Falling is data. I tell myself that about my love life as well.
theo> I write down each fall. Where, how, was it a pebble. It's the most careful thing I've ever done for anyone.
theo> The kerb's his Everest. Next month, the kerb.
theo> People stop and they say, come on! To a box with legs! You learn a lot about people from what they'll cheer for.
vee> I'm just the lady with the flowerpot. Every so often a machine brings me one of my own geraniums.
vee> I had four boys learn to walk on this pavement. It's the same face they all make, this one too. As if the ground had said something rude.
vee> My late husband was an engineer at the mill. He'd have cried his eyes out.
vee> He gave me a flower and he said, beep. I've had worse from men with degrees.
theo> Please don't chew the wires, miss. That's his good leg.`,
two:[`theo> Fall number eighteen.
iris> Cause?
theo> Joy. He saw the dog.
iris> Write down pebble.`,
`vee> Does he know me?
iris> He knows your shape.
vee> That's more than my doctor does.`,
`iris> Left. Left. Your other left.
theo> He's only got the one map, Iris.
iris> So have I. I still get lost.`]},

/* ---------------------------------------------------------------- Rue Brennan: a rocket made of a bottle */
rocket:{cast:{prof2:['woman',0x4a8a5a,0x3a3a44,{n:6161}],kit1:['casual',0xc8503a,0x3a4a6a,{s:0.64}],kit2:['casual',0x3a66a4,0x3a4a6a,{s:0.6}],bo:['man',0xe2a63c,0x3a3a44]},
set(p){p.at(0,1.7);/* the pad */p.box(0,0.03,0,0.7,0.06,0.7,C.wood,0,0,0,0.01);for(let i=0;i<3;i++){const a=i*TAU/3+0.5;p.rod([cos(a)*0.13,0.05,sin(a)*0.13],[cos(a)*0.13,0.62,sin(a)*0.13],0.01,C.steel);}p.ring(0,0.4,0,0.135,0.008,C.steel,PI/2,0,18,4);p.solid(0.7,0.7,0.3);p.at(-1.9,1.7);p.box(0,0.02,0,0.3,0.04,0.2,C.iron);p.cyl(0,0.04,0,0.035,0.5,C.red,12);p.solid(0.3,0.2,0.5);p.at(0,0);p.tube([[-1.85,0.05,1.75],[-1.2,0.02,2.0],[-0.7,0.02,1.75],[-0.1,0.05,1.7]],0.012,C.black,5);p.at(2.6,1.0,-0.25);p.table(1.0,0.5,0.7,C.wood);p.at(2.6,1.0,-0.25,0.7);for(let i=0;i<3;i++)p.lathe([[0.001,0],[0.05,0],[0.055,0.02],[0.055,0.2],[0.02,0.28],[0.02,0.31],[0.001,0.31]],[C.sky,C.green,C.sky][i],12,p.M(-0.32+i*0.2,0,0));p.box(0.32,0.03,0.05,0.2,0.05,0.16,C.mus);p.at(-3.6,1.0,0.3);p.sign('SPACE CENTRE\nplease look up',0.7,0.36,{y:1.05,z:0.02,ink:'#2a4a7a'});p.pole(1.04,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(3.9,2.0);p.bucket(C.sky,0x8fbbd4);p.solid(0.28,0.28,0.3);
  p.at(0,0);p.part('hdl',q=>{q.rod([0,0,0],[0,0.34,0],0.012,C.steel);q.rod([-0.13,0.34,0],[0.13,0.34,0],0.018,C.wood);},[-1.9,1.7,0.5]);p.part('rkt',q=>{q.lathe([[0.025,0],[0.07,0.09],[0.075,0.14],[0.075,0.36],[0.05,0.46],[0.001,0.58]],C.white,16);q.cyl(0,0.2,0,0.077,0.09,C.red,16);q.lathe([[0.052,0.455],[0.001,0.585]],C.red,14);for(let i=0;i<3;i++){const a=i*TAU/3;q.cut([[0.06,0.16],[0.17,-0.02],[0.17,-0.06],[0.05,0.04]],C.blue,0.012,q.M(0,0,0,0,a,0));}q.cut(q.oval(0,0.34,0.03,0.03,14),C.sky,0.156);});p.part('jet',q=>{q.lathe([[0.02,0],[0.05,-0.25],[0.11,-0.6],[0.06,-0.62],[0.001,-0.1]],0xbfe0f4,10);for(let i=0;i<9;i++)q.sph(0.1*sin(i*2.4),-0.35-0.05*i,0.1*cos(i*2.4),0.03,0xdff0fa,5,4);});p.part('chute',q=>{q.brolly(C.red,0.42);for(let i=0;i<4;i++){const a=i*TAU/4;q.rod([cos(a)*0.4,0.02,sin(a)*0.4],[0,-0.5,0],0.004,C.cream,3);}});p.parts('hat',2,(q,i)=>{q.lathe([[0.19,0],[0.19,0.03],[0.155,0.04],[0.14,0.14],[0.06,0.19],[0.001,0.19]],i?C.mus:C.steel,16);});p.part('splash',q=>{for(let i=0;i<12;i++){const a=i*TAU/12;q.sph(cos(a)*0.4,0.08+0.08*(i%3),sin(a)*0.4,0.035,0xbfe0f4,5,4);}});},
*act(c){const {prof2,kit1,kit2,bo,hdl,rkt,jet,chute,hat,splash}=c;prof2.at(0.95,2.6,[0,1.7],'idle');kit1.at(-1.9,2.15,[-1.9,1.7],'idle');kit2.at(-0.7,2.9,[0,1.7],'watch');bo.at(2.6,1.7,'o','idle');[jet,chute,splash].forEach(q=>q.hide());rkt.set(0,1.7,0.1);hat[0].hold(kit1,{f:0,y:1.4});hat[1].hold(kit2,{f:0,y:1.4});let k=0;
  while(!c.over){k++;/* pump */kit1.act('pump');for(let i=0;i<9;i++){hdl.h=0.5;c.move(hdl,{h:0.22},0.25);yield 0.3;c.move(hdl,{h:0.5},0.25);yield 0.32;if(i===4){prof2.act('look');kit2.act('hop');}if(i%3===2){rkt.roll=0.03*(i%2?1:-1);}}rkt.roll=0;kit1.act('hair');prof2.act('callOut');yield 0.8;
    /* everybody back */kit1.to(-2.6,3.0,[0,1.7],'watch',1.8);kit2.to(-1.5,3.4,[0,1.7],'watch',1.8);prof2.to(1.9,3.1,[0,1.7],'point',1.5);yield [kit1,kit2,prof2];for(let i=0;i<3;i++){prof2.act(i%2?'point':'callOut');[kit1,kit2].forEach(q=>q.act(i%2?'hop':'up'));yield 0.75;}
    if(k%4===2){/* pffft */rkt.set(0,1.7,0.1);yield 0.6;c.move(rkt,{h:0.5},0.25,{e:'out'});c.snd('hiss',rkt,{vol:0.1,rate:0.8});jet.set(0,1.7,0.5);yield 0.25;jet.hide();yield c.move(rkt,{h:0.12,u:0.55,v:2.1,roll:-PI/2},0.45,{e:'in'});splash.set(0,1.7,0);splash.k=0.5;c.move(splash,{k:1.5},0.3);yield 0.35;splash.hide();[kit1,kit2].forEach(q=>q.act('hang'));prof2.act('shrug');bo.act('laugh');yield 1.6;yield prof2.to(0.95,2.6,rkt,'pat',1.3);yield 0.6;rkt.hold(prof2,{f:0.3,y:0.8});prof2.act('look');yield 1.2;yield prof2.to(0.55,2.25,[0,1.7],'cartIdle');rkt.a=null;yield c.move(rkt,{u:0,v:1.7,h:0.1,roll:0,yaw:0,pitch:0},0.5);prof2.act('thumb');kit1.to(-1.9,2.15,[-1.9,1.7],'idle',1.5);kit2.to(-0.7,2.9,[0,1.7],'watch');yield [kit1];continue;}
    rkt.set(0,1.7,0.1);jet.set(0,1.7,0.12);c.snd('hiss',rkt,{vol:0.16,rate:1.1,range:40});splash.set(0,1.7,0);splash.k=0.4;c.move(splash,{k:1.7},0.35);const H=16+4*(k%3);c.move(jet,{h:H*0.35},0.34,{e:'out'});const up=c.move(rkt,{h:H,yaw:4},1.7,{e:'out'});[kit1,kit2,prof2,bo].forEach(q=>q.act('lookUp'));yield 0.34;jet.hide();splash.hide();yield up;kit1.act('up');/* and it floats down */const du=c.r(-0.8,1.6);rkt.set(0,1.7,H,4);chute.set(0,1.7,H+0.95);chute.k=0.2;c.snd('flap',rkt,{vol:0.05});c.par(function*(){const t0=c.t;while(rkt.h>0.05&&!rkt.a){const f=(c.t-t0)/7;rkt.h=Math.max(0.04,H*(1-f));rkt.u=du*Math.min(1,f)+0.35*sin(c.t*1.2)*(1-f);rkt.v=1.7+1.3*Math.min(1,f);rkt.roll=0.15*sin(c.t*1.8);chute.u=rkt.u;chute.v=rkt.v;chute.h=rkt.h+1.05;chute.k=Math.min(1,0.2+f*8);yield 0.03;}});yield 2;[kit1,kit2].forEach(q=>q.act('up'));bo.act('point');yield 2.4;kit1.to(du-0.5,3.3,[du,3.0],'up',2);kit2.to(du+0.55,3.3,[du,3.0],'up',2);yield ()=>rkt.h<0.06;c.move(chute,{h:0.16,k:0.9,u:du+0.3},0.5);kit1.act('hop');kit2.act('hop');c.snd('cheer',kit1,{vol:0.05});yield 1.6;/* measured, noted, once more */prof2.to(du+0.05,3.9,rkt,'mapH',1.3);yield 1;kit1.act('scoop');yield 0.7;chute.hide();rkt.hold(kit1,{f:0.28,y:0.7});kit1.act('cartIdle');yield 0.4;yield kit1.to([[-0.9,2.7],[-0.5,2.15]],[0,1.7],'cartIdle',1.4);rkt.a=null;yield c.move(rkt,{u:0,v:1.7,h:0.1,roll:0,yaw:0,pitch:0},0.5);prof2.to(0.95,2.6,[0,1.7],'nod');bo.to([[2.6,2.4],[0.9,2.05]],[0,1.7],'scoop',1.4);yield bo;c.snd('drip',bo,{vol:0.05});yield 1.4;bo.to([[2.0,2.3],[2.6,1.7]],'o','idle');kit1.to(-1.9,2.15,[-1.9,1.7],'idle');kit2.to(-0.7,2.9,[0,1.7],'watch');yield [kit1,kit2];}},
last:['prof2','That is the end of the space programme for today. Helmets in the bucket.'],
say:`
prof2> Water, air and a pop bottle. That's all it takes to make a grown man drop his shopping.
prof2> I teach physics. In class they yawn. Out here they beg me for the formula.
prof2> The air pushes the water down, so the bottle goes up. Every push has one going the other way. It's a comfort, on some days.
prof2> The record's twenty two metres. The other record is into a wedding, but it was a very good wedding.
prof2> They say that the street might be named for a Margaret Brennan, and hardly anything's known about her. I tell the class, do something loud.
kit1> If I stop pumping there's no space. I'm the pump.
kit1> I want to go up in one. A big one. I'd need a lot of bottles, I've got eleven.
kit1> When it's up at the top it stops, and it's just there. That's the bit.
kit2> Five, four, three, one! I leave out two. I get too excited.
kit2> The helmet's a colander and it's for safety.
kit2> There was a dog in space. She was called Laika. I say hello to her every time, just before we launch.
bo> I refill it. I'm mission control, tea and plasters.
bo> She was scared of loud noises, the little one. Look at her now. She IS the loud noise.
bo> Did you want a seat on the next one? We'd have to do something about the ears.`,
two:[`kit2> Is it in space now?
prof2> It's level with the third floor.
kit2> Is that space?
prof2> It is for a bottle.`,
`kit1> Why does it come down?
bo> It gets homesick.
prof2> Gravity.
kit1> That's what he said.`,
`prof2> Wind?
kit1> A bit.
prof2> Birds?
kit1> One, but he's watching.`]},

/* ---------------------------------------------------------------- Rue Wellington: the boot throwing championship */
wellies:{cast:{art:['man',0x4a8a5a,0x3a3a44,{n:1815}],sue:['woman',0xc8503a,0x3a3a44],jim:['casual',0x3a66a4,0x3a3a44],ref:['suit',0x3a3a44,0x2a2e3a,{hat:'top',n:9611}]},
set(p){p.at(-4.2,2.4);p.slab(0,0,0.08,1.8,0xf4f1e8,0.014);for(let i=1;i<6;i++){p.at(-4.2+i*1.7,2.4);p.slab(0,0,0.05,1.5,0xf4f1e8,0.014);p.at(-4.2+i*1.7,3.35);p.rod([0,0,0],[0,0.3,0],0.01,C.wood);p.cut([[0,0.3],[0.16,0.24],[0,0.18]],[C.red,C.mus,C.teal,C.sky,C.pink][i-1],0.008);}p.at(-4.9,1.05,0.2);for(let i=0;i<3;i++){p.at(-5.05+i*0.3,1.05,0.2+i*0.1);welly(p,[C.pink,C.moss,C.mus][i]);}p.at(4.2,1.2);/* a cabbage patch nobody should hit */p.crate(1.2,0.26,0.5,C.wood);p.solid(1.2,0.5,0.4);for(let i=0;i<4;i++){p.at(3.78+i*0.28,1.2,i,0.22);p.sph(0,0.09,0,0.11,C.leaf,9,7);for(let k=0;k<5;k++)p.add(new p.T.SphereGeometry(0.09,6,4),k%2?0x8fc070:C.leaf,p.M(cos(k*1.26)*0.08,0.05,sin(k*1.26)*0.08,0.5,k,0).multiply(new p.T.Matrix4().makeScale(1,0.5,0.8)));}p.at(-1.0,0.9);p.sign('BOOT THROWING\nmind the cabbages',0.8,0.4,{y:1.1,z:0.02,ink:'#3a5a2a'});p.pole(1.08,0.02);p.base(0.15);p.solid(0.2,0.2,1);
  p.at(0,0);p.parts('wl',3,(q,i)=>welly(q,[C.red,C.blue,C.green][i]));p.part('cup',q=>{q.lathe([[0.001,0],[0.07,0],[0.07,0.03],[0.015,0.05],[0.015,0.1],[0.08,0.16],[0.09,0.27],[0.08,0.27],[0.001,0.15]],C.gold,16);for(const s of [-1,1])q.ring(s*0.1,0.21,0,0.035,0.009,C.gold,0,0,12,4);});p.part('mk',q=>{q.rod([0,0,0],[0,0.5,0],0.012,C.wood);q.sph(0,0.52,0,0.04,C.gold,8,6);});},
*act(c){const {art,sue,jim,ref,wl,cup,mk}=c;const Q=[art,sue,jim],W=[[-5.2,2.9],[-5.6,2.2],[-5.1,1.6]];Q.forEach((q,i)=>q.at(W[i][0],W[i][1],'r','idle'));ref.at(0.2,3.7,[-4,2.4],'hips');wl.forEach((q,i)=>q.set(-4.75+0.0*i,1.05+0.25*i,0,1+i));cup.hide();mk.hide();let k=0,best=0,bw=null;
  while(!c.over){const i=k%3,a=Q[i],q=wl[i];k++;yield a.to(q.u+0.1,q.v+0.4,q,'pat',1.2);yield 0.5;q.hold(a,{f:0.25,r:0.15,y:0.7});yield a.to(-4.55,2.4,'r','idle',1);Q.forEach(b=>b!==a&&b.turn(a));a.act('puff');yield 0.9;ref.act('up');yield 0.5;ref.act('point');/* the wind up, twice round */for(let t=0;t<34;t++){const g=t*0.32;q.hold(a,{f:0.42*sin(g),r:0.2,y:0.95+0.5*-cos(g),pitch:-g});if(t%11===0)a.act(t%2?'present':'hang');yield 0.035;}a.act('throw');q.a=null;const kind=(k*7)%5,d=[7.2,5.4,-1.2,9.0,6.4][kind]+c.r(-0.4,0.4),v=kind===3?1.25:2.4+c.r(-0.4,0.4);q.set(-4.3,2.4,1.4);c.snd('flap',q,{vol:0.06,rate:1.3});const T=0.5+abs(d)*0.09;
    if(kind===2)yield c.move(q,{u:-5.4,v:3.4,h:0.02,yaw:2,pitch:8},0.9,{arc:2.2});else yield c.move(q,{u:Math.min(4.55,-4.3+d),v,h:kind===3?0.42:0.0,yaw:c.r(0,3),pitch:kind===3?PI*4:PI*3.5},T,{arc:1.5+d*0.12});q.pitch=kind===3?0:PI/2;q.h=kind===3?0.36:0.07;c.snd('thump',q,{made:1,vol:0.08});
    if(kind===2){/* behind */a.turn('l');a.act('hang');yield 0.6;Q.forEach(b=>b!==a&&b.act('laugh'));ref.act('hair');yield 1.8;a.act('laugh');yield 1;}
    else if(kind===3){/* the cabbages */ref.act('hang');a.act('hair');Q.forEach(b=>b!==a&&b.act('yogaT'));yield 1.5;yield ref.to(3.6,2.1,[4.2,1.2],'pat',1.6);yield 0.8;ref.act('nod');yield 0.9;ref.turn(a);ref.act('thumb');a.act('up');yield 1.6;}
    else{ref.to(-4.3+d+0.5,3.0,q,'pat',1.7);yield ref;yield 0.8;if(d>best){best=d;bw=a;mk.set(-4.3+d,3.1,0);ref.act('up');a.act('hop');c.snd('cheer',a,{vol:0.04});Q.forEach(b=>b!==a&&b.act('clap'));yield 1.8;}else{ref.act('shrug');a.act('shrug');yield 1.2;}}
    /* it is fetched */yield a.to(kind===2?-5.2:q.u-0.2,kind===2?3.2:Math.min(3.0,q.v+0.55),q,'pat',1.9);yield 0.4;q.hold(a,{f:0.25,r:0.15,y:0.7});a.act('idle');yield a.to([[-3.9,2.6],[-4.6,1.55+0.25*i]],[-4.75,1.05+0.25*i],'pat',1.8);q.a=null;q.set(-4.75,1.05+0.25*i,0,1+i);ref.to(0.2,3.7,[-4,2.4],'hips');a.to(...W[i],'r','idle');yield 0.8;
    if(k%6===0&&bw){/* the prize */yield bw.to(-2.4,2.5,'r','idle');yield ref.to(-1.6,2.5,bw,'cartIdle');cup.hold(ref,{f:0.3,y:0.9});yield 0.6;ref.act('bow');yield 0.8;cup.hold(bw,{f:0.1,y:1.62});bw.turn('o');bw.act('up');Q.forEach(b=>b!==bw&&b.act('clap'));yield 2.6;cup.hide();best=0;mk.hide();bw.to(...W[Q.indexOf(bw)],'r','idle');ref.to(0.2,3.7,[-4,2.4],'hips');yield bw;bw=null;}}},
last:['ref','The cup stays here tonight. The boots go home with whoever they fit.'],
say:`
art> It's all in the ankle of the boot. Hold it like you'd hold a goose you respect.
art> Named after a duke who's known for his boots. What else were we going to do on this street, crochet?
art> My father wore these on the canal for thirty years. I think he'd like them to get out a bit.
art> I don't throw to win. I throw because for about two seconds nothing's my problem.
sue> I hit the cabbages on Sunday. I had to send the cabbages a card.
sue> Two turns, let go, and yell. The yell's worth about a metre.
sue> I started when I was angry with someone. I've forgotten who. I've got a very good arm now, though.
jim> It went behind me. It's happened to better men. I'd like to meet one.
jim> The record's held by a lady of eighty one. She said she just thought about the bank.
jim> We could throw something round. We tried. No one laughed. It has to be a boot.
ref> I measure from the toe. There have been discussions.
ref> The rules are simple. No running, no spikes, and you've got to thank the boot.
ref> I umpire tennis for a living. Nobody there has ever hugged me.
ref> You there, the lady in the fur. If you fetch one, it's got to go back in the same place. We've had retrievers. It was chaos.`,
two:[`ref> Six metres forty.
sue> And ten!
ref> And three.
sue> And three!`,
`jim> Is it cheating if the wind helps?
art> Did you ask it to?
jim> No.
art> Then it's a gift.`,
`art> Whose cabbages are they?
ref> Mine.
art> And you put them there?
ref> A sport wants a bit of danger.`]},

/* ---------------------------------------------------------------- Rue William: a tower of people */
tower:{cast:{big1:['man',0xf5f2ea,0x3a3a44,{n:8118}],big2:['man',0xf5f2ea,0x3a3a44],big3:['woman',0xf5f2ea,0x3a3a44,{n:6161}],mid1:['casual',0xf5f2ea,0x3a3a44,{s:0.86}],mid2:['casual',0xf5f2ea,0x3a3a44,{s:0.86}],top_:['casual',0xc8503a,0x3a4a6a,{s:0.58}],coach:['woman',0x3a66a4,0x2a2e3a]},
set(p){p.at(0,1.9);for(let i=0;i<4;i++)p.box(-1.5+i,0.05,0,0.98,0.1,1.7,i%2?C.sky:C.teal,0,0,0,0.03);p.at(-3.4,1.0,0.3);p.sign('TOWER PRACTICE\nwe need one more\nlight person',0.8,0.5,{y:1.15,z:0.02,ink:'#8a2a2a'});p.pole(1.12,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(3.3,0.95,-0.2);p.bench(1.2,C.wood);p.at(3.1,0.95,-0.2,0.47);for(let i=0;i<3;i++)p.bottle(-0.1+i*0.14,0,0,[C.sky,C.green,C.sky][i],0.8);},
*act(c){const {big1,big2,big3,mid1,mid2,top_,coach}=c;const B=[big1,big2,big3],M=[mid1,mid2],U=[-0.62,0,0.62],G=0.1,H1=1.28,H2=2.36;B.forEach((q,i)=>q.at(U[i]*2.2,2.9,'o','stretch'));mid1.at(-2.0,2.7,'r','stretch');mid2.at(2.0,2.7,'l','stretch');top_.at(1.4,3.6,'l','hop');coach.at(-1.9,3.9,'i','idle');let k=0;
  while(!c.over){k++;coach.act('callOut');yield 1.2;B.forEach((q,i)=>q.to(U[i],1.8,'o','up'));yield B;B.forEach(q=>{q.h=G;q.act('dj');});coach.act('point');yield 0.8;B.forEach(q=>q.act('up'));
    /* the second floor */M.forEach((q,i)=>q.to((i?1:-1)*0.95,2.5,[0,1.8],'cartIdle',1.3));yield M;for(let i=0;i<2;i++){const q=M[i],u=(i?1:-1)*0.31;q.slide((i?1:-1)*0.6,2.02);q.act('hang');yield q.climb(0.7,0.55);q.slide(u,1.84);yield q.climb(H1+G,0.55);q.turn('o');q.act('yogaW');c.snd('creak',q,{vol:0.02});yield 0.5;}coach.act('nod');yield 0.6;
    const wob=(n)=>function*(){for(let i=0;i<n;i++){const w=0.035*sin(i*0.35);M.forEach((q,j)=>q.slide((j?1:-1)*0.31+w,1.84));if(top_.h>1.8)top_.slide(w*1.9,1.86);yield 0.05;}};
    /* and the little one */if(k%3!==2){yield top_.to(0.35,2.6,[0,1.8],'up',1.6);yield 0.4;top_.slide(0.15,2.05);top_.act('hang');yield top_.climb(1.2,0.8);top_.slide(0,1.98);yield top_.climb(H2+G,0.8);top_.slide(0,1.86);top_.turn('o');top_.act('yogaT');c.par(wob(70)());yield 1.4;top_.act('up');coach.act('up');c.snd('cheer',coach,{vol:0.07,range:34});yield 2.2;if(c.miko(0,3,4)){top_.say('Hello, doggy! I can see your whole back!');yield 1.2;}
      if(k%3===1){/* down again the way they came */coach.act('point');yield 0.5;yield top_.climb(1.2,0.6);top_.slide(0.15,2.1);yield top_.climb(0,0.6);top_.to(1.2,3.4,coach,'hop');for(let i=0;i<2;i++){const q=M[i],s=i?1:-1;q.act('hang');q.slide(s*0.6,2.02);yield q.climb(0,0.7);q.to(s*1.7,2.7,coach,'clap');}B.forEach(q=>q.act('laugh'));yield 1;}
      else{/* it goes like a pudding */c.par(wob(12)());M[0].act('up');yield 0.5;coach.act('hair');top_.act('up');top_.slide(0.2,2.0);top_.climb(0.12,0.75);M.forEach((q,i)=>{q.act('up');q.slide((i?1:-1)*0.9,2.0);q.climb(0.1,0.6);});B.forEach((q,i)=>q.slide(U[i]*1.7,1.6));yield 0.7;top_.act('grassLie');top_.turn('r');M.forEach((q,i)=>{q.act('grassLie');q.turn(i?'l':'r');});B.forEach(q=>q.act('look'));c.snd('thump',top_,{made:1,vol:0.1});yield 1;[top_,...M].forEach(q=>q.act('grassWave'));coach.act('laugh');B.forEach(q=>q.act('laugh'));yield 2.4;[top_,...M].forEach(q=>{q.h=0;q.act('idle');});}}
    else{/* one is missing: the coach will do, they say. she will not */top_.act('armsX');yield 1;B.forEach(q=>q.act('up'));M[0].turn(coach);M[0].act('point');yield 1.2;coach.act('look');yield 0.8;coach.act('shrug');yield 1.4;coach.act('laugh');top_.act('laugh');yield 1.4;for(let i=0;i<2;i++){const q=M[i],s=i?1:-1;q.act('hang');q.slide(s*0.6,2.02);yield q.climb(0,0.7);}}
    B.forEach((q,i)=>{q.h=0;q.to(U[i]*2.2,2.9,'o',['stretch','wipe','laugh'][i]);});mid1.to(-2.0,2.7,'r','stretch');mid2.to(2.0,2.7,'l','stretch');top_.to(1.4,3.6,'l','hop');yield [...B,...M];yield 2;}},
last:['coach','Everybody down, and thank the shoulders. We go again when my nerves have grown back.'],
say:`
big1> Nobody claps for the bottom row. I can feel all of it, though, right down through my feet.
big1> You bend your knees and you breathe and you think about bread.
big1> They're building towers all round here, with cranes. Ours goes up in a minute, and it hugs you afterwards.
big2> I can't see a thing. I just hear her say whee, and then I know that we did it.
big2> When it shakes you don't push back. You let it go through you, and out it goes.
big3> I lifted patients for twenty years. These ones say thank you and jump off.
big3> If your neighbour's shaking you lean in a bit and keep quiet about it. That's the entire technique.
mid1> Somebody's ear is under my foot. I've said sorry to it.
mid1> The middle's the worst. You're being trusted from both ends.
mid2> I used to hate being touched. Now I've got six people I'd recognise by their shoulders.
top_> I'm the top because I'm little. It's the first time that it's been good.
top_> You can see the river, and a man in his kitchen. He's got a cat on his head.
top_> I don't look down. I look at that chimney, and it looks at me.
coach> In Catalonia they do these ten people high. We do three, and then we have a sandwich.
coach> You'd be a wonderful base, darling. Four feet on the ground, no opinions.`,
two:[`coach> How's the bottom?
big1> Heavy.
coach> How's the top?
top_> Windy!`,
`mid2> Whose hand is that?
mid1> Mine.
mid2> And that one?
mid1> I've only got two. Hold on.`,
`big3> Is she up yet?
big2> I think so.
big3> Is it always like that?
big2> Everything's gone quiet and I'm happy.`]},

/* ---------------------------------------------------------------- Rue Ottawa: a horse who has decided */
stubborn:{cast:{prince:['horse',null,null,{s:1,n:1862}],yves:['man',0x6f7f45,0x3a3a44,{hat:'cap',n:1862}],helga:['casual',0xc8503a,0x3a3a44],tot:['casual',0x8fbbd4,0x3a4a6a,{s:0.6}]},
set(p){p.at(-3.6,1.0,0.2);p.hay();p.solid(0.8,0.45,0.42);p.at(3.4,1.0,-0.2);p.bucket(C.red,0x8fbbd4);p.solid(0.3,0.3,0.3);p.at(3.9,1.0,-0.2);p.crate(0.44,0.3,0.34,C.wood,C.red);p.solid(0.44,0.34,0.35);p.at(4.3,1.3,-0.3);p.sign('HOME\n40 steps',0.5,0.32,{y:1.05,z:0.02,ink:'#5a3a1a'});p.pole(1.04,0.02);p.base(0.15);p.solid(0.2,0.2,1);p.at(0,0);p.part('rope',q=>q.cord(0.012,C.straw));p.part('car',q=>{q.lathe([[0.001,0],[0.022,0.05],[0.035,0.16],[0.02,0.18],[0.001,0.18]],C.orange,10,q.M(0,-0.36,0));for(let i=0;i<4;i++)q.rod([0,-0.18,0],[0.03*cos(i*1.6),-0.09,0.03*sin(i*1.6)],0.007,C.leaf,4);q.rod([0,-0.1,0],[0,0.36,0],0.003,C.cream,3);q.rod([0,0.36,0],[0,0.0,-1.2],0.014,C.wood,6);});p.part('hat_',q=>{q.lathe([[0.001,0.1],[0.1,0.1],[0.115,0.01],[0.21,0],[0.21,0.012],[0.12,0.024]],C.straw,18);q.ring(0,0.03,0,0.116,0.012,C.red,PI/2,0,18,4);});},
tick(c){const h=c.prince;if(c.rp){const a=c.yves,yo=h.yaw;const x=h.x+sin(yo)*0.95,z=h.z+cos(yo)*0.95,[u,v]=c.uv(x,z);c.rope.between([x,c.gnd(u,v)+1.5,z],[a.x+sin(a.yaw)*0.28,(a.y??c.gnd(...a.uv()))+0.92,a.z+cos(a.yaw)*0.28]);}else c.rope.k=0;},
*act(c){const {prince,yves,helga,tot,car,hat_}=c;const V=2.4;let u=-1.6;prince.at(u,V,'r','idle');yves.at(u+1.9,V,'l','idle');helga.at(-3.3,3.0,'r','watch');tot.at(2.2,3.5,'l','look');car.hide();hat_.hide();c.rp=1;let k=0;const step=function*(d,sp=0.8){prince.to(u+d,V,'r','idle',sp);u+=d;yield prince;};
  while(!c.over){k++;/* pull */yves.act('nod');yield 1;yves.act('dj');for(let i=0;i<4;i++){yves.act(i%2?'cartPush':'dj');prince.act(i===2?'sniff':'idle');yield 0.6;}yves.act('hair');yield 1;/* push */helga.to(u-1.25,V,prince,'cartPush',1.3);yield helga;yves.act('dj');yield 1.8;c.snd('pant',helga,{vol:0.04});helga.act('hips');yves.act('hips');prince.act('sniff');yield 1.8;prince.act('idle');
    /* ask nicely, with a carrot on a stick */helga.to([[u-1.4,3.4],[u+0.4,3.5]],prince,'talk',1.2);yield helga;yield 1.4;yves.act('talk');yield 1;car.hold(helga,{f:1.4,y:1.35,yaw:0});yield helga.to([[u+2.6,3.4],[u+2.7,3.0]],prince,'present',1.2);car.hold(helga,{f:1.15,y:1.4});yield 1;yield* step(0.35,0.5);prince.act('sniff');yield 0.9;car.hide();yield 0.5;prince.act('idle');helga.act('look');yield 1;yves.act('laugh');helga.act('hang');yield 1.6;
    /* then the small one just says hello, and walks */yield tot.to([[u+1.6,3.5],[u+1.35,2.95]],prince,'up',1.3);yield 1.2;prince.act('sniff');yield 1.4;tot.act('laugh');yield 1;c.rp=0;yves.to(u+2.2,3.5,prince,'look',1.2);helga.to(u+0.6,3.7,prince,'look',1.2);tot.turn('r');yield 0.4;const u1=Math.min(2.4,u+2.6);tot.to(u1+1.35,2.9,'r','idle',0.8);c.snd('clop',prince,{vol:0.07});yield* step(u1-u,0.8);yves.act('hair');helga.act('shrug');yield 0.8;yves.act('clap');tot.turn(prince);tot.act('up');yield 1.8;
    if(c.miko(u,V,3.2)){yves.say('He likes her. He has been like this all day and now he is making eyes at a dog.');yield 1.5;}
    /* he goes and stands exactly where he was */if(u>1.6){yield 1.2;yves.act('point');prince.to([[u+0.3,1.6],[-1.6,1.55],[-2.1,V]],'r','idle',1.1);yield prince;u=-1.6;prince.to(u,V,'r','idle',0.8);yield prince;yves.act('hang');helga.act('laugh');tot.act('laugh');yield 2;}
    yves.to(u+1.9,V,prince,'idle',1.2);helga.to(-3.3,3.0,'r','watch',1.2);tot.to(2.2,3.6,'l','look');yield [yves,helga,tot];c.rp=1;yield 0.8;}},
last:['yves','All right. All right! We will stay here. Someone bring me a chair and a blanket.'],
say:`
prince> I know the way. I've been home before. I'd just like to be asked where I want to go.
prince> There's one warm stone on this whole street, and I'm standing on it.
prince> The little one doesn't pull. She just walks, and I find that I'm walking too.
prince> They talk about me like I'm a car. I'm thinking, that's all. It takes a while in a body this size.
prince> I like your ears. You listen with all of it. Stand here a minute, it's sheltered.
yves> There's been a stable round here since 1862. That makes a hundred and sixty years of somebody saying come on, please, to a horse.
yves> He weighs seven hundred kilos. It isn't a discussion, really.
yves> I shout at him and then I go and say sorry at night, when I do the hay. He puts his big head right here.
yves> He's never once been late for his dinner. So he can tell the time. It's the rest of it he doesn't care for.
helga> My degree's in animal behaviour. He ate my carrot and he ate my notes.
helga> I pushed for ten minutes. I think that he thought it was a massage.
helga> People ask me what he wants. I spent four years at school, and I believe he wants to look at that wall.
tot> You say, hello, horse. And then you go. He doesn't like it when everybody stares.
tot> I don't like being hurried either.
tot> His nose is the softest thing in Canada. You can check.`,
two:[`yves> Come on, my beauty.
prince> No.
yves> There's hay.
prince> I've got hay on me.`,
`helga> Have you tried being firm?
yves> Have you tried being a horse?
helga> No.
yves> Well, then.`,
`tot> Why won't he go?
yves> Nobody knows.
tot> Did anyone ask?
yves> Not in so many words.`]},

/* ---------------------------------------------------------------- Boulevard Robert-Bourassa: gardeners in the dark glasses */
gardeners:{cast:{ros:['woman',0x3a3a44,0x2a2e3a,{n:9611}],bud:['man',0x3a3a44,0x2a2e3a,{n:8118}],fern:['casual',0x3a3a44,0x2a2e3a],suit2:['suit',0x5a5a66,0x2a2e3a]},
set(p){p.at(-2.9,1.1,0.2);/* a pram full of plants */p.box(0,0.5,0,0.72,0.3,0.44,C.navy,0,0,0,0.05);for(const x of [-1,1])for(const z of [-1,1])p.wheel(x*0.26,0.17,z*0.22,0.17,C.black,C.steel,0,8);p.rod([-0.36,0.6,0.16],[-0.7,0.95,0.16],0.014,C.steel);p.rod([-0.36,0.6,-0.16],[-0.7,0.95,-0.16],0.014,C.steel);p.rod([-0.7,0.95,-0.18],[-0.7,0.95,0.18],0.018,C.red);p.solid(0.8,0.5,1);for(let i=0;i<5;i++){p.at(-3.15+i*0.13,1.08+0.09*(i%2),0,0.62);p.sprig(i%2?C.leaf:C.moss,0.75,0,[C.pink,C.mus,C.red,C.lilac,C.white][i]);}
  /* cracks with earth in them */const H=[[-1.3,2.5],[-0.2,2.2],[0.9,2.55],[2.0,2.2],[3.1,2.5]];H.forEach(([u,v],i)=>{p.at(u,v);p.cut(p.oval(0,0,0.23,0.13,11).map(([x,y],k)=>[x*(1+0.18*sin(k*4+i)),y*(1+0.25*cos(k*3+i))]),C.dark,0.006,p.M(0,0.014,0,-PI/2,0,i));for(let k=0;k<3;k++){const a=k*2.1+i;p.chalk([[0.18*cos(a),0.1*sin(a)],[0.36*cos(a+0.2),0.22*sin(a+0.2)],[0.5*cos(a),0.36*sin(a)]],0.02,0x4a4440);}});p.at(0,0);
  p.parts('fl_',5,(q,i)=>{if(i===2){/* a sunflower */q.rod([0,0,0],[0.02,0.85,0],0.016,C.leaf,6);for(const s of [-1,1])q.cut([[0,0],[s*0.1,0.06],[s*0.2,0.02],[s*0.1,-0.02]],C.leaf,0.01,q.M(0,0.35+s*0.08,0));for(let k=0;k<12;k++)q.cut(q.oval(0,0.13,0.028,0.07,8),C.gold,0.01,q.M(0.02,0.92,0.02,0,0,k*TAU/12));q.add(new q.T.CylinderGeometry(0.075,0.075,0.03,14).rotateX(PI/2),C.dark,q.M(0.02,0.92,0.03));}else{for(let k=0;k<4;k++){const a=k*1.6+i,x=0.09*cos(a),z=0.06*sin(a),h=0.24+0.06*((k*3+i)%3);q.rod([x*0.5,0,z*0.5],[x,h,z],0.008,C.leaf,4);for(let m=0;m<5;m++)q.sph(x+0.035*cos(m*1.26),h+0.035*sin(m*1.26),z+0.01,0.022,[C.pink,C.red,C.gold,C.lilac,C.sky][i],6,5);q.sph(x,h,z+0.02,0.018,C.gold,6,5);}for(let k=0;k<5;k++)q.sph(0.08*cos(k*1.3),0.05,0.06*sin(k*1.3),0.05,C.leaf,6,5);}});p.part('can',q=>{q.lathe([[0.001,0],[0.1,0],[0.095,0.2],[0.07,0.21],[0.001,0.21]],C.green,14);q.tube([[0.09,0.06,0],[0.2,0.14,0],[0.27,0.25,0]],0.014,C.green,5);q.sph(0.28,0.27,0,0.03,C.green,8,6);q.ring(-0.1,0.12,0,0.07,0.011,C.green,0,0,14,4);});p.part('pot_',q=>{q.lathe([[0.001,0],[0.06,0],[0.08,0.12],[0.07,0.12],[0.001,0.1]],C.terra,12);q.sprig(C.leaf,0.6,0.1,C.pink);});p.parts('gls',3,q=>{for(const s of [-1,1])q.box(s*0.062,0,0,0.1,0.06,0.014,C.black,0,0,0,0.012);q.box(0,0.012,0,0.04,0.012,0.012,C.black);});},
tick(c){[c.ros,c.bud,c.fern].forEach((a,i)=>c.gls[i].hold(a,{f:0.21,y:1.27}));},
*act(c){const {ros,bud,fern,suit2,fl_,can,pot_}=c;const H=[[-1.3,2.5],[-0.2,2.2],[0.9,2.55],[2.0,2.2],[3.1,2.5]];ros.at(-2.2,2.2,'r','idle');bud.at(-2.4,2.9,'r','look');fern.at(3.8,3.4,'r','watch');suit2.at(7,3.8,'l');fl_.forEach((q,i)=>{q.set(H[i][0],H[i][1],0.01,i);q.k=0;});can.hold(bud,{f:0.24,r:0.16,y:0.55});pot_.hide();
  while(!c.over){for(let i=0;i<5;i++){const [u,v]=H[i],q=fl_[i];yield ros.to(-2.35,1.75,[-2.9,1.1],'pat',i?1.5:1);yield 0.4;pot_.hold(ros,{f:0.28,y:0.7});pot_.k=1;yield ros.to([[u-0.6,v+0.75],[u-0.05,v+0.5]],[u,v],'cartIdle',1.35);bud.to(u-0.75,v+0.3,[u,v],'idle',1.2);yield 0.3;fern.act(i%2?'binoc':'look');
      if(i===2){/* somebody comes: be ordinary */suit2.at(6.2,3.75,'l');suit2.al=0;suit2.alT=1;fern.act('up');yield 0.5;ros.act('call');pot_.hold(ros,{f:-0.22,y:0.65});ros.turn('o');bud.turn('l');bud.act('lookUp');fern.turn('o');fern.act('phone');suit2.to([[2.0,3.7],[-5.6,3.6]],null,'idle',1.45,'walk');yield ()=>suit2.uv()[0]<u+0.8;suit2.path.length=0;suit2.act('look');suit2.turn(q);yield 1.5;ros.act('hips');yield 0.8;suit2.act('scratch');yield 1.2;/* he saw nothing */suit2.act('thumb');yield 1.2;suit2.to(-5.6,3.6,null,'idle',1.4,'walk');yield 1.4;[ros,bud,fern].forEach(a=>a.act('laugh'));yield 1.6;suit2.alT=0;pot_.hold(ros,{f:0.28,y:0.7});}
      ros.turn([u,v]);ros.act('hammer');c.snd('scratch',ros,{made:1,vol:0.05});yield 1.3;pot_.hide();q.k=0.25;yield 0.6;ros.act('scoop');yield 0.4;ros.to(u+0.55,v+0.7,[u,v],'watch',1.1);yield bud.to(u-0.42,v+0.05,[u,v],'present',1.1);can.hold(bud,{f:0.3,r:0.12,y:0.82,roll:-0.5});c.snd('drip',can,{vol:0.05,range:10});for(let j=0;j<16;j++){q.k=0.25+0.75*(j/15);q.roll=0.06*sin(j);yield 0.09;}can.hold(bud,{f:0.24,r:0.16,y:0.55});bud.act('nod');yield 0.6;}
    /* what a thing they have done */ros.to(-1.0,3.6,[0.8,2.3],'hips');bud.to(-0.1,3.7,[0.8,2.3],'watch');fern.to(1.0,3.7,[0.8,2.3],'photo');yield [ros,bud,fern];yield 2.2;[ros,bud,fern].forEach(a=>a.act('clap'));if(c.miko(1,2.4,2.5)){bud.say('Easy with the tail, beautiful. The sunflower is new here.');}yield 2.6;ros.act('laugh');yield 1.4;/* the city comes by with its broom one day, and they start again */fern.to(3.8,3.4,'r','watch');bud.to(-2.4,2.9,'r','look');ros.to(-2.2,2.2,'r','idle');yield [ros,bud,fern];for(let i=0;i<5;i++){c.move(fl_[i],{k:0.001},1.4);yield 0.3;}yield 2;fl_.forEach(q=>{q.k=0;q.roll=0;});}},
last:['ros','That is enough crime for one day. Water them if you pass. You never saw us.'],
say:`
ros> Keep walking. We're from the parks department. We're not from the parks department.
ros> Four lanes of traffic and one crack. I looked at that crack all winter from the bus.
ros> They'll be stepped on. Some of them will. You plant five so that you can lose two.
ros> When they built the big road they knocked down a lot of houses, and every one had a windowsill. I'm just putting the windowsills back.
ros> I was a bookkeeper. Thirty six years, and never a penny out. This is my first offence and I've slept like a baby.
bud> I do the water. She's the brains. The girl's the getaway.
bud> The glasses were my idea. Nobody notices a pensioner. In the glasses they notice a pensioner in glasses.
bud> Go and see the daisy down by the lights. It's from last June. It came back by itself. I had to sit down on the kerb.
bud> You'd be useful, with those paws. We've been using a spoon.
fern> My job's lookout. If I scratch my nose it's the police. If I do it twice, it's hay fever.
fern> Exam tomorrow. Nobody's ever going to ask me what I got in it. Somebody might stop next to that sunflower and feel better.
fern> A policeman caught us in May. He asked if we had any tulips.
fern> Granny says the city belongs to whoever waters it.
suit2> I saw nothing. I saw nothing, and it was lovely.`,
two:[`fern> Somebody's coming.
ros> Act natural.
bud> What's natural?
ros> Look at the sky, Bernard. Like that. For less long.`,
`bud> Is it legal?
ros> Is it pretty?
bud> Yes.
ros> Well, one out of two.`,
`ros> How deep?
bud> Two fingers.
ros> Mine or yours?
bud> Yours, love. Mine would come out in Verdun.`]},
};
