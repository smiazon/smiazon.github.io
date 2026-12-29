// js/scenes/c.js: ten scenes of js/scenes.js (index.js says where)
import {C} from './kit.js';
const PI=Math.PI,TAU=PI*2,abs=Math.abs,sin=Math.sin,cos=Math.cos;
export default {

/* ---------------------------------------------------------------- Promenade du vieux port: a first kite */
kite:{cast:{joao:['man',0x4a6a8a,0x3a3a44,{hat:'cap'}],mina:['casual',0xe07c34,0x2a3552,{s:0.68}],tess:['woman',0xf0e6d2,0x2f7f80]},
set(p){p.at(-4.6,1.4);p.blanket(1.7,1.2,C.sky,C.cream);p.at(-5.0,1.3,0.4);p.crate(0.42,0.22,0.3,C.wood);p.at(-4.2,1.6,-0.6);p.rod([-0.3,0.03,0],[0.3,0.03,0.1],0.012,C.wood);p.rod([-0.1,0.045,-0.2],[0.05,0.045,0.25],0.012,C.wood);p.cyl(0.35,0.015,-0.15,0.05,0.07,C.red,12);p.at(0,0);
  p.part('kite',q=>{for(const [P,col] of [[[[0,0.52],[0.36,0.1],[0,0.1]],C.red],[[[0,0.52],[0,0.1],[-0.36,0.1]],C.mus],[[[0.36,0.1],[0,-0.56],[0,0.1]],C.sky],[[[0,0.1],[0,-0.56],[-0.36,0.1]],C.cream]])q.cut(P,col,0.012);q.rod([0,0.53,-0.01],[0,-0.57,-0.01],0.009,C.wood);q.rod([-0.37,0.1,-0.01],[0.37,0.1,-0.01],0.009,C.wood);for(const s of [-1,1])q.sph(s*0.1,0.16,0.012,0.03,C.black,8,6,1.2);q.tube([[-0.1,0.02,0.012],[-0.04,-0.05,0.014],[0.04,-0.05,0.014],[0.1,0.02,0.012]],0.012,C.black,5);});
  p.parts('bow',4,(q,i)=>{for(const s of [-1,1])q.add(new q.T.ConeGeometry(0.07,0.12,4).rotateZ(s*PI/2),[C.red,C.sky,C.mus,C.teal][i],q.M(s*0.06,0,0));});p.part('reel',q=>{q.rod([-0.09,0,0],[0.09,0,0],0.014,C.wood);q.cyl(0,-0.035,0,0.035,0.07,C.red,10);});},
tick(c,dt){const t=c.tk=(c.tk||0)+dt,k=c.kite,g=c.goal;if(!g)return;const f=g[3]?1:0,a=Math.min(1,dt*(f?0.85:1.7));k.u+=(g[0]+f*1.0*sin(t*0.8)-k.u)*a;k.v+=(g[1]+f*0.4*sin(t*1.3)-k.v)*a;k.h+=(g[2]+f*0.45*sin(t*1.1)-k.h)*a;k.yaw=f?0.3*sin(t*0.6):0.5;k.roll+=((f?0.4*sin(t*1.7):1.2)-k.roll)*a;k.pitch+=((f?0.35:-1.2)-k.pitch)*a;
  c.bow.forEach((b,i)=>{const n=(i+1)*0.36,y=Math.max(0.04,k.h-0.5-n*(f?0.85:0.1));b.u=k.u+0.16*sin(t*3-i*0.9)*(f?1:0.3)+(f?-0.2*n*sin(t*0.5):n*0.7);b.v=k.v-(f?0.25*n:0);b.h=y;b.roll=0.5*sin(t*3-i);b.k=1;});c.thread([c.lead||c.mina,0.62,0.22],k,9);},
*act(c){const {joao,mina,tess,kite,reel}=c;kite.set(-1,2.2,0.12,0.5,-1.2,1.2);c.goal=[-1,2.2,0.12,0];tess.at(-4.3,2.5,'r','film');joao.at(-0.6,2.9,'r','idle');mina.at(-2.2,3.3,'r','idle');reel.hold(mina,{f:0.24,y:0.62});
  while(!c.over){c.lead=mina;joao.to(-1.2,2.4,'r','present');yield joao;mina.act('nod');yield 1.2;joao.act('scoop');yield 0.8;joao.act('up');c.goal=[-1.1,2.5,1.6,0];yield 1.3;joao.act('callOut');mina.to(4.3,3.6,'l','up',2.5);yield 0.35;c.goal=[1.5,2.2,3.0,1];yield mina;c.goal=[1.2,1.8,5.6,1];mina.act('cartIdle');joao.act('clap');yield 3.5;joao.to(3.3,2.9,[1.2,1.8],'lookUp',0.95);tess.act('up');yield 4.5;mina.act('laugh');tess.act('film');yield 2;c.goal=[-1.4,1.9,6.2,1];mina.act('cartIdle');yield 5;
    if(c.miko(0,3.5,5)){joao.act('point');mina.act('point');yield 2;mina.act('cartIdle');}
    /* the wind stops to think */c.goal=[-2.6,2.6,2.2,1];mina.act('up');joao.act('hair');yield 1.8;c.goal=[-3,2.9,0.12,0];yield 1.5;mina.act('shrug');yield 1.2;joao.act('laugh');mina.to(-2.6,3.7,kite,'pat',1.8);joao.to(-1.9,2.6,kite,'idle');yield [mina,joao];yield 1.6;mina.act('nod');c.goal=[-1,2.2,0.3,0];yield 1.4;}},
last:['joao','That is the wind gone home for supper. Wind it in, Mina. Slowly, so it knows we liked it.'],
say:`
joao> You don't pull it. You let it think that it's getting away. Same as with teenagers.
joao> I made my first one out of a newspaper, and it had the weather on it. Rain, it said. It was right.
joao> My hands remember this. I couldn't tell you what I had for lunch, but I could tie that knot asleep.
joao> The river's what makes it good here. Nothing out there for the wind to trip on.
joao> Don't look at the kite, I told her. Feel it. It's a letter, and it comes down the string.
mina> It's pulling! It's like holding hands with something really big.
mina> It fell four times. Avô says that a kite that never fell is a kite in a cupboard.
mina> I drew the face. It's you, if you were a triangle.
mina> When I let all the string out I can see my school. I can't really. But the kite can.
mina> If I hold on hard enough I might go up. I've got a sandwich in my pocket in case.
tess> He taught me on this same bit of ground. I was seven. I've got a film of it with no sound and I know everything he's saying.
tess> I'm supposed to be filming the kite. I've got forty minutes of the back of his head.
tess> There were railway sheds all along here when he was a boy. You couldn't see the water. He says that the sky was smaller too.
tess> It runs in the family. Being pulled about by something you made yourself.`,
two:[`mina> What if I let go?
joao> Then it's the sky's.
mina> Would it write?
joao> They never write.`,
`joao> More string.
mina> How much more?
joao> As much as you're a bit scared of.
mina> That's all of it.`,
`tess> Papa, you're crying.
joao> It's windy.
tess> It's stopped.
joao> Well, it was windy.`]},

/* ---------------------------------------------------------------- Rue du Quai King Edward: the regatta, in a trough, by lung */
regatta:{cast:{gus:['casual',0x3a66a4,0x3a3a44,{s:0.66}],nour:['casual',0xe59aa8,0x2a2e3a,{s:0.7}],bibi:['casual',0xe2a63c,0x3a4a6a,{s:0.62}],admiral:['man',0x2a3552,0x2a2e3a,{hat:'top'}]},
set(p){p.at(0,2.1);const W=6.6;p.box(0,0.5,0.24,W,0.17,0.03,C.wood);p.box(0,0.5,-0.24,W,0.17,0.03,C.wood);p.box(0,0.43,0,W,0.03,0.48,C.oak);for(const s of [-1,1])p.box(s*W/2,0.5,0,0.03,0.17,0.51,C.oak);p.slab(0,0,W-0.03,0.45,0x7fb4cc,0.545);for(let i=0;i<9;i++)p.slab(-2.9+i*0.72,0.05*sin(i*3),0.26,0.015,0xcfe8f0,0.549,0.1*sin(i));for(const x of [-2.6,0,2.6])for(const s of [-1,1])p.leg([x-0.16*s,0.44,0],[x+0.2*s,0,0.2*s],0.045,C.dark);for(let i=0;i<8;i++)p.box(3.02+(i%2)*0.06,0.592,-0.21+i*0.06,0.055,0.006,0.056,i%2?C.black:C.white,0,0,0,0.002);p.solid(W,0.5,0.6);
  p.at(3.7,1.2);p.pole(1.7,0.02);p.base(0.16);p.solid(0.2,0.2,1);p.sign('FINISH',0.5,0.2,{y:1.72,z:0.03,ink:'#b0362a'});p.at(-4.3,1.2,0.3);p.crate(0.5,0.3,0.36,C.wood);p.solid(0.5,0.36,0.3);p.at(-4.3,1.2,0.3,0.3);for(let i=0;i<5;i++)p.cut([[-0.09,0.03],[0.09,0.03],[0.05,-0.0],[-0.05,0]],[C.cream,C.red,C.sky][i%3],0.05,p.M(-0.16+i*0.08,0.03,0.04*sin(i*2),0,0.3*i,0));p.at(4.4,2.0,-0.3);p.crate(0.4,0.42,0.4,C.oak);p.solid(0.4,0.4,0.42);
  p.at(0,0);p.parts('boat',3,(q,i)=>{const col=[C.red,C.cream,C.mus][i];q.cut([[-0.21,0.1],[0.21,0.1],[0.12,0],[-0.12,0]],col,0.09);q.cut([[-0.14,0.1],[0.14,0.1],[0,0.32]],[C.cream,C.sky,C.white][i],0.014);q.rod([0,0.08,0],[0,0.4,0],0.007,C.dark,4);q.cut([[0,0.4],[0.1,0.375],[0,0.34]],[C.mus,C.red,C.teal][i],0.008);});p.part('drop',q=>q.sph(0,0,0,0.04,C.sky,7,5));},
tick(c,dt){const t=c.tk=(c.tk||0)+dt;c.boat.forEach((b,i)=>{if(c.go){const w=c.puffs[i];c.at0[i]+=w*dt;}if(b.k>0&&!b.a){b.u=-2.95+c.at0[i];b.v=1.96+i*0.14;b.h=(c.sunk===i?0.47:0.545)+0.008*sin(t*3+i*2);b.roll=(c.sunk===i?0.9:0.07*sin(t*2.6+i));b.yaw=0.06*sin(t*1.7+i);}});},
*act(c){const {gus,nour,bibi,admiral,boat,drop}=c;const Q=[gus,nour,bibi];c.at0=[0,0,0];c.puffs=[0,0,0];c.sunk=-1;boat.forEach((b,i)=>b.set(-2.95,1.96+i*0.14,0.545));admiral.at(3.9,2.7,'l','hips');Q.forEach((q,i)=>q.at(-3.6+i*0.12,2.75+i*0.42,'r','idle'));
  while(!c.over){c.go=0;c.sunk=-1;c.at0=[0,0,0];boat.forEach(b=>{b.a=null;b.k=1;});yield Q.map((q,i)=>q.to(-3.35-i*0.42,2.72+0.2*(i%2),'r','idle',1.7));admiral.turn('l');admiral.act('callOut');Q.forEach(q=>q.act('squat'));yield 1.6;admiral.act('up');yield 0.5;c.go=1;const lose=c.r()<0.45?c.r(3)|0:-1,A=[0,1,2].map(()=>c.r(0.42,0.56));let done=-1;c.puffs=A.slice();admiral.act('point');
    Q.forEach(q=>q.act('puff'));for(let k=0;k<60&&done<0;k++){yield 0.25;for(let i=0;i<3;i++){const s=0.5+0.5*sin(k*0.8+i*2.1);c.puffs[i]=c.sunk===i?0:A[i]*(0.35+1.3*s)*(i===c.lead2?0.9:1);if(k%4===i)Q[i].to(-3.35-i*0.42+c.at0[i],2.72+0.2*(i%2),'r','puff',1.4);if(c.at0[i]>5.95)done=i;}
      if(lose>=0&&c.sunk<0&&c.at0[lose]>3.1){c.sunk=lose;c.snd('drip',boat[lose],{vol:0.12});drop.set(boat[lose].u,2.1,0.56);c.move(drop,{h:0.6},0.5,{arc:0.35});Q[lose].act('hair');c.par(function*(){yield 0.55;drop.hide();yield 1;Q[lose].act('bow');})}}
    c.go=0;if(done<0)done=0;const W=Q[done];Q.forEach((q,i)=>{if(i!==done&&i!==c.sunk)q.act('shrug');});W.act('up');admiral.act('clap');c.snd('cheer',W,{vol:0.05,range:18});yield 1.6;admiral.to(3.35,2.95,'l','idle',1);W.to(2.5,3.0,'r','idle',1.4);yield [admiral,W];admiral.act('bow');yield 1.5;W.act('dance2');Q.forEach(q=>{if(q!==W)q.act('clap');});yield 2.4;admiral.to(3.9,2.7,'l','hips');
    Q.forEach((q,i)=>boat[i].hold(q,{f:0.24,y:0.72}));yield 0.8;c.sunk=-1;}},
last:['admiral','The harbour is closed. Mop the sea, sailors, somebody could slip on it.'],
say:`
gus> Mine's called the Unsinkable Two. We don't talk about One.
gus> You have to blow behind it and you have to believe in front of it.
gus> I see spots. Good ones.
nour> I folded mine out of my spelling test. It got seven out of ten. It's doing better as a boat.
nour> Gus blows hard and goes sideways. My mum says that about my uncle.
nour> When you're ten you can be captain. Until then you're weather.
bibi> Being the littlest, I'm closest to the water. That's a tactic.
bibi> Out of breath? I'm saving some.
bibi> Could you blow on it? Dogs have got loads. You do it in your sleep.
admiral> I drove a crane on this pier for thirty four years. I lifted wheat and pianos, and once an elephant's bath. Now I run this.
admiral> The big ones used to tie up just there, with flags on them I'd never seen. I'd go home and look up the country.
admiral> I give a medal to whoever sinks best. It's an art. You should see their little faces when they find out that there's a prize for it.
admiral> The river's hundreds of thousands of times longer than this and it's got the same rules. Keep your bow up and don't sit on the captain.
admiral> My wife says I've gone soft. She also ironed the sails.`,
two:[`gus> Protest! She used her hand.
nour> That was a wave.
admiral> There are waves at sea, sailor.
gus> Not with rings on.`,
`bibi> Where do they go when they win?
admiral> Around the world.
bibi> And then?
admiral> Back in the crate, dear.`,
`nour> Can girls be admirals?
admiral> Who do you think trained me?
nour> Who?
admiral> My mother. She had seven of us and one bath.`]},

/* ---------------------------------------------------------------- Rue du Quai-de-l'Horloge: the clocks that will not agree */
clocks:{cast:{tik:['man',0x6a5a4a,0x3a3a44,{n:5151}],vera:['woman',0x2f7f80,0x3a3a44],sami:['casual',0xc8503a,0x3a4a6a,{s:0.68}]},
set(p){const face=(q,r,h,m,z)=>{q.add(new q.T.CylinderGeometry(r,r,0.02,22).rotateX(PI/2),C.cream,q.M(0,0,z));q.ring(0,0,z,r,r*0.11,C.gold,0,0,24,6);for(let i=0;i<12;i++){const a=i*TAU/12;q.box(sin(a)*r*0.8,cos(a)*r*0.8,z+0.012,r*0.05,r*0.14,0.004,C.black,0,0,-a,0.001);}for(const [t,l,w] of [[h/12,0.48,0.09],[m/60,0.72,0.06]]){const a=t*TAU;q.box(sin(a)*r*l/2,cos(a)*r*l/2,z+0.016,r*w,r*l,0.005,C.black,0,0,-a,0.001);}q.sph(0,0,z+0.016,r*0.07,C.red,6,5);};p.face=face;
  p.at(0,1.2);p.table(2.6,0.72,0.72,C.wood);p.at(-0.95,1.2,0,0.72);p.box(0,0.21,0,0.28,0.42,0.18,C.dark,0,0,0,0.02);p.on(p.W[0],p.W[1]+0.95,p.W[2],p.w);face(p,0.1,4,12,0.1);p.at(-0.95,1.2,0,0.72);p.cut([[-0.16,0.42],[0.16,0.42],[0,0.54]],C.dark,0.2);
  p.at(0.15,1.2,0,0.72);p.box(0,0.14,0,0.5,0.24,0.14,C.oak,0,0,0,0.06);p.on(p.W[0],p.W[1]+0.72+0.15,p.W[2],p.w);face(p,0.09,8,40,0.075);p.at(1.0,1.2,0,0.72);p.cyl(0,0,0,0.12,0.02,C.gold,18);p.lathe([[0.12,0.02],[0.12,0.22],[0.08,0.32],[0.001,0.35]],0xcfe3ea,18);p.on(p.W[0],p.W[1]+0.72+0.15,p.W[2],p.w);face(p,0.075,1,25,0.125);
  /* a tall one on the ground beside, with a pendulum */p.at(-2.2,0.95,0.15);p.box(0,0.14,0,0.5,0.28,0.32,C.dark);p.box(0,0.9,0,0.38,1.26,0.26,C.oak);p.box(0,0.88,0.125,0.24,0.98,0.02,C.black);p.box(0,1.74,0,0.5,0.46,0.32,C.dark);p.cut([[-0.27,0],[0.27,0],[0.14,0.12],[0,0.18],[-0.14,0.12]],C.oak,0.3,p.M(0,1.97,0));p.on(p.W[0],p.W[1]+1.74,p.W[2],p.w);face(p,0.17,10,8,0.17);p.at(-2.2,0.95,0.15);p.solid(0.52,0.36,2);p.sign('EVERY CLOCK\nIS RIGHT\nabout something',0.62,0.4,{x:2.2,y:0.62,z:0.62,yaw:-0.15});
  p.at(0,0.62);p.stool(C.oak,0.5);p.at(0,0);p.part('pend',q=>{q.rod([0,0,0],[0,-0.62,0],0.008,C.gold);q.add(new q.T.CylinderGeometry(0.07,0.07,0.016,16).rotateX(PI/2),C.gold,q.M(0,-0.66,0));});
  p.part('imp',q=>{face(q,0.13,12,5,0.05);q.add(new q.T.CylinderGeometry(0.135,0.135,0.1,20).rotateX(PI/2),C.red);for(const s of [-1,1]){q.sph(s*0.085,0.15,0,0.05,C.gold,9,6,0.7);q.rod([s*0.06,-0.1,0],[s*0.1,-0.19,0.01],0.013,C.dark);q.sph(s*0.105,-0.19,0.02,0.022,C.dark,6,4);}q.rod([0,0.13,0],[0,0.2,0],0.008,C.dark);},null,{sh:[0.24,0.2]});},
tick(c,dt){const t=c.tk=(c.tk||0)+dt,s=0.15,a=sin(t*3.1)*0.2;c.pend.set(-2.2+0.13*sin(s),0.95+0.145,1.38,s,0,a);const q=c.imp;if(c.ring){q.roll=0.22*sin(t*46);}else if(c.run2){q.roll=0.2*sin(t*22);q.h=abs(sin(t*11))*0.1+0.19;}else if(!q.a)q.roll=0;},
*act(c){const {tik,vera,sami,imp}=c;tik.seatOn(0,0.62,0.5,'o','sitKnit');vera.at(1.4,2.7,[0,1.2],'watch');sami.at(-1.1,2.5,'i','idle');imp.set(0.55,1.35,0.91,0);
  while(!c.over){c.ring=c.run2=0;tik.act('sitKnit');yield 2.4;vera.act('mapPt');yield 1.4;tik.act('sitTalk');yield 2;sami.act('point');yield 1.2;tik.act('sitKnit');yield 1.6;
    /* half past nothing: it goes off */c.ring=1;c.snd('clack',imp,{vol:0.08,rate:2.2});vera.act('laugh');sami.act('up');tik.act('sitPoint');yield 1.3;c.ring=0;c.run2=1;yield c.move(imp,{u:1.0,v:1.9,h:0.19,yaw:1.2},0.6,{arc:0.35});sami.act('point');
    const W=[[2.6,2.6],[1.6,3.4],[-0.2,3.0],[-1.8,3.5],[-3.0,2.4]];sami.to([[0.6,2.6],[1.9,2.7]],imp,'idle',2.2);let i=0;for(const [u,v] of W){c.move(imp,{u,v,yaw:Math.atan2(u-imp.u,v-imp.v)},c.r(0.75,1),{e:'l'});if(i++)sami.to(u+(i>2?0.9:-0.5),v+0.15,[u,v],'pat',2.5);if(i===3){vera.act('pat');yield 0.3;}yield 0.8;if(c.miko(u,v,1.1)){c.move(imp,{h:0.6},0.3,{arc:0.2});yield 0.3;}}
    yield sami;c.run2=0;yield 0.3;imp.hold(sami,{f:0.24,y:0.78});sami.act('cartIdle');yield 0.7;vera.act('clap');sami.to([[-1.6,2.6],[0.45,2.15]],'i','cartIdle',1.5);yield sami;tik.act('sitNod');yield 0.6;imp.set(imp.u,imp.v,0.91);imp.set(0.55,1.35,0.91,0);sami.act('hair');tik.act('sitLaugh');yield 1.6;vera.act('nod');sami.to(-1.1,2.5,'i','idle');yield sami;tik.act('sitTilt');yield 1.4;}},
last:['tik','It is late. At least that is what most of them say. Good night, all of you, in order.'],
say:`
tik> That tower down there tells the whole harbour what time it is. These ones tell you what time they feel.
tik> The small red one goes off when it's happy. I've never found out what sets it off, and I've stopped looking.
tik> People bring them in and say it's slow. I say, how's your week been? It's usually the week.
tik> My father mended ships' clocks. Two sailors in every pocket, he said. One going out and one coming home.
tik> I had one in for a widow. It had stopped the day he did. I got it going. She asked me could I please stop it again. So I did, and I didn't charge her.
vera> I've come for mine every day this week. It's been ready since Monday.
vera> A hundred and ninety two steps up that tower. I counted and then I lost count and it was still a hundred and ninety two.
vera> Mine loses ten minutes a day. I like it. That's an hour a week that I never had to do anything with.
vera> They built the tower for the sailors who didn't come back. There are no bells in it. I think that's right.
sami> It ran away again! That's four. I think it wants to see the big one.
sami> Apprentice, that's me. Mostly I'm in charge of the running.
sami> If you hold it to your chest you can't tell which one's you.
sami> Do you want to know the time? It's lots.
vera> What do you go by, sweetheart, your stomach? Mine's always been fast.`,
two:[`vera> Which one of these is right?
tik> Which one would you like?
vera> The one where I'm not late.
tik> That's the cuckoo.`,
`sami> Why don't you just fix it?
tik> It isn't broken.
sami> It runs away.
tik> So did I, at its age.`,
`tik> Hand me the small screwdriver.
sami> This one?
tik> Smaller.
sami> That's an eyelash.
tik> Then we'll manage.`]},

/* ---------------------------------------------------------------- Rue Port-de-Montréal: a conversation by flags */
flags:{cast:{bosun:['man',0xf5f2ea,0x2a3552,{hat:'cap',n:2020}],pia:['casual',0x3a66a4,0x3a3a44],otto:['man',0xe2a63c,0x3a3a44,{n:808}]},
set(p){for(const s of [-1,1]){p.at(s*5.2,2.0);p.crate(0.62,0.32,0.5,C.wood);p.solid(0.62,0.5,0.32);}p.at(3.6,1.0,-0.3);p.round(0.3,0.72,C.wood);p.at(3.6,1.0,0,0.72);p.mug(0.08,0,0.06,C.sky);p.box(-0.08,0.012,0.02,0.2,0.02,0.27,C.navy);p.at(-3.8,1.0,0.2);p.sign('PLEASE DO NOT\nWAVE BACK\nunless you mean it',0.66,0.42,{y:0.95,z:0.02,ink:'#2a3552'});p.pole(0.92,0.018);p.base(0.15);p.solid(0.2,0.2,0.9);
  p.at(0,0);p.parts('fl',4,(q,i)=>{q.rod([0,-0.1,0],[0,0.62,0],0.011,C.wood,6);q.cut([[0,0.24],[0.4,0.24],[0,0.62]],C.red,0.012);q.cut([[0.4,0.24],[0.4,0.62],[0,0.62]],C.mus,0.012);});},
tick(c,dt){const A={up:[-0.35,0.35],yogaW:[-1.4,1.4],stretch:[-0.1,0.1],poi:[-1.0,1.0],present:[-1.2,2.9],cartPush:[0.3,-0.3],idle:[-2.7,2.7],wave:[-0.2,2.6]};for(const [k,g] of [[0,c.bosun],[2,c.pia]]){const a=A[g.clip]||A.idle;c.want=c.want||[0,0,0,0];for(let i=0;i<2;i++){const j=k+i;c.want[j]+=(a[i]-c.want[j])*Math.min(1,dt*9);const f=c.fl[j];f.hold(g,{f:0.12,r:i?0.26:-0.26,y:abs(a[i])<1?1.25:0.88,hand:i?1:0,dy:0,roll:-c.want[j],yaw:0});}}},
*act(c){const {bosun,pia,otto}=c;bosun.at(-5.2,2,'r','idle');bosun.climb(0.32,0.01);pia.at(5.2,2,'l','idle');pia.climb(0.32,0.01);otto.at(2.9,2.9,'l','binoc');const P=['up','yogaW','stretch','poi','present','cartPush','wave'],R=['S, O, U. Soup. He wants soup.','He says the ship is made of cheese. I might have a letter wrong.','B, I, S. Biscuit. No. Bisous. Oh.','He says hello. It took him two minutes and he said hello.','He says there is a dog. There IS a dog.'];let k=0;
  while(!c.over){for(let i=0;i<7;i++){bosun.act(P[(k*3+i*2)%7]);yield c.r(0.75,1.1);if(i===3)otto.act('mapH');}bosun.act('idle');otto.act('scratch');yield 1.4;if(c.miko(0,3,6))otto.say(R[4]);else otto.say(R[k%4]);otto.act('shrug');yield 1.6;pia.act('laugh');yield 1.5;otto.to(3.6,2.7,pia,'talk2');yield otto;yield 1.3;
    for(let i=0;i<5;i++){pia.act(P[(k*5+i*3)%7]);yield c.r(0.7,1);}pia.act('idle');yield 0.6;bosun.act('scratch');yield 1.6;bosun.act(k%2?'laugh':'bow');yield 1.6;otto.to(2.9,2.9,'l','binoc');k++;}},
last:['bosun','End of message. End of message. Pia, that one means end of message.'],
say:`
bosun> It's ten metres. I could shout. But then what would I be, a man shouting.
bosun> I signalled for a living, off this port, before the radios got small. You could tell who it was by the way that they did their R.
bosun> I asked a girl to marry me across four hundred metres of water. She was on the other pier with a tea towel. She said yes. Or it was the letter J.
bosun> Every letter's a pose. You spell out sorry and you've had a good stretch.
bosun> Slow is polite. When you hurry it's all elbows.
pia> I'm learning so I can talk to him properly. He's my grandpa. On the phone he just says, well, I won't keep you.
pia> With the flags he told me about my grandma. It took all afternoon, and I got every letter.
pia> I've got the vowels. You'd be amazed at what you can't say with vowels.
pia> Hang on, he's sending a long one. It's got my name in it.
otto> They call me the interpreter. I don't know it either.
otto> I came to look at the boats and he started waving at me, and I waved back. It seems that I've agreed to something on Saturday.
otto> A lovely way to argue. You've got to put down your flags to be rude.
otto> The port's still busy, you know, just further down the river. Up here they left us the good part. The looking.
otto> You put your tail up a minute ago and he read it. He says you said Q.`,
two:[`otto> And his answer?
pia> He's cold.
otto> All that for cold?
pia> He said it beautifully.`,
`pia> Grandpa! Are you hungry?
bosun> Use the flags!
pia> It's got eleven letters!
bosun> Then I'm eleven letters hungry!`,
`otto> Is there one for goodbye?
bosun> There is.
otto> Is it hard?
bosun> No. It's only that nobody likes doing it.`]},

/* ---------------------------------------------------------------- Rue du Port: a man, a bench, some fries, a gull */
gullfries:{cast:{rene:['man',0x4a8a5a,0x3a3a44,{n:3344}],flo:['woman',0xc8503a,0x2a2e3a],gull:['gull',null,null],wing:['gullFly',null,null]},
set(p){p.at(0,1.2);p.bench(1.7,C.green);p.at(2.4,1.0,-0.2);p.cyl(0,0,0,0.2,0.7,C.moss,16,0.23);p.ring(0,0.7,0,0.225,0.018,C.iron,PI/2,0,20,5);p.solid(0.42,0.42,0.7);p.at(-2.6,1.1);p.cyl(0,0,0,0.1,0.75,C.dark,10,0.09);p.cyl(0,0.75,0,0.13,0.06,C.oak,12);p.solid(0.22,0.22,0.8);p.at(0,0);
  p.part('cone',q=>{q.lathe([[0.001,-0.12],[0.03,-0.1],[0.075,0.06],[0.07,0.06],[0.001,-0.02]],C.red,14);for(let i=0;i<11;i++){const a=i*2.4,r=0.045*((i%4)/3);q.box(cos(a)*r,0.075+0.02*(i%3),sin(a)*r,0.014,0.11,0.014,C.gold,0.2*sin(i),0,0.2*cos(i*2),0.003);}});p.parts('fry',3,q=>q.box(0,0,0,0.018,0.018,0.13,C.gold,0,0,0,0.004));p.part('hat',q=>{q.lathe([[0.2,0],[0.2,0.012],[0.11,0.02],[0.1,0.12],[0.001,0.13]],C.straw,18);q.ring(0,0.035,0,0.106,0.014,C.red,PI/2,0,18,4);});},
*act(c){const {rene,flo,gull,wing,cone,fry,hat}=c;rene.seatOn(-0.4,1.25,0.46,'o','sitEat');flo.seatOn(0.42,1.25,0.46,'o','sit');cone.hold(rene,{f:0.3,r:0.05,y:0.72});hat.set(-0.75,1.25,0.47);const post=()=>{gull.at(-2.6,1.1,'r');gull.climb(0.81,0.01);wing.on=false;wing.hide();};post();fry.forEach(f=>f.hide());let n=0;
  const fly=function*(pts,sp){gull.on=false;gull.hide();for(const [u,v,h,t] of pts){const [a,b]=wing.uv();wing.to(u,v,null,'idle',Math.hypot(u-a,v-b)/t);wing.climb(h,t);yield t;}};
  while(!c.over){rene.act('sitEat');yield 2.6;gull.turn(rene);flo.act('sitPoint');yield 1.4;rene.act('sitLook');yield 1.5;rene.act('sitEat');yield 1.8;n++;
    /* it goes */wing.at(-2.6,1.1,'r');wing.climb(0.85,0.01);gull.on=false;gull.hide();c.snd('gull',wing,{vol:0.1,range:26});yield* fly([[-2.2,2.8,2.4,0.9],[-0.9,2.4,1.5,0.7]]);rene.act('up');flo.act('sitLean');const f=fry[n%3];yield* fly([[0.0,1.95,1.05,0.4]]);f.hold(wing,{f:0.42,y:0.02});c.snd('flap',wing,{vol:0.1});yield* fly([[1.6,3.1,2.4,0.8],[3.0,3.4,3.2,0.8]]);rene.stand();rene.at(-0.4,2.0,wing,'point');flo.act('sitLaugh');yield* fly([[2.6,2.2,2.2,0.7],[2.4,1.0,0.78,0.7]]);gull.at(2.4,1.0,'l');gull.climb(0.76,0.01);wing.on=false;wing.hide();f.set(2.25,1.05,0.95,0.3);yield 1.2;f.hide();rene.act('hips');yield 1.4;
    if(n%2){/* he has a plan: the hat */hat.hold(rene,{f:0.3,y:0.95});rene.act('cartIdle');yield rene.to(1.7,1.75,gull,'cartIdle',0.6);yield 0.7;c.move(hat,{u:2.35,v:1.05,h:0.8},0.45,{arc:0.35});wing.at(2.4,1.0,'l');wing.climb(1.0,0.01);yield* fly([[0.6,2.6,2.4,0.7],[-1.6,2.3,1.9,0.8]]);yield 0.3;rene.act('hair');flo.act('sitWave');yield* fly([[-2.6,1.1,0.85,0.8]]);post();yield 0.8;rene.act('laugh');yield 1.6;hat.hold(rene,{f:0.28,y:0.95});yield rene.to([[1.4,2.3],[-0.4,2.0]],'o','idle');hat.set(-0.75,1.25,0.47);}
    else{rene.act('talk2');yield 2;/* all right then: one for you */f.set(0,2.2,0.7);const m=c.move(f,{u:1.9,v:2.2,h:0.02},0.8,{arc:0.6});rene.act('throw');yield m;gull.climb(0,0.5);gull.to(1.95,2.05,'l');yield 1.1;f.hide();yield 1;wing.at(1.95,2.05,'l');yield* fly([[-0.4,3.2,2.2,0.9],[-2.6,1.1,0.85,1]]);post();rene.act('bow');yield 1.2;}
    rene.seatOn(-0.4,1.25,0.46,'o','sit');yield 0.8;flo.act('sitSip');}},
last:['rene','All gone. Look, you greedy so and so. Empty. We will be back Thursday.'],
say:`
rene> That's the same one as yesterday. I know him by his attitude.
rene> I bought a large. I've eaten nine.
rene> I've looked him in the eye. There's nobody home and yet he wins.
rene> I used to shout. Now I leave the short ones for him on the left side. We've never spoken about it.
rene> The harbour used to be all grain. His great great grandfather was fat. It's been downhill for that family, so I make allowances.
rene> You wouldn't take a man's chips. You'd ask first with your eyes, which is worse.
flo> Forty years married, and I've never seen him fight for anything the way he fights for that potato.
flo> He could sit indoors. He won't. He says it wouldn't taste of anything.
flo> I named the bird Gérard, after his brother.
flo> When I was ill last winter he came here alone and bought fries for the bird. He thought I didn't know. He came home smelling of vinegar.
flo> Watch the bird's feet. When the left one comes up, he's going.
gull> Stealing? I'm tidying.
gull> He holds them up in the air for me. Every day. What would you think?
gull> I've got a mate on the clock tower with a bad wing. She likes the crispy ones.`,
two:[`flo> Eat faster.
rene> I'm savouring.
flo> So's he.
rene> Where?
flo> Behind you.`,
`rene> We could go to the park.
flo> There are squirrels at the park.
rene> I'm not ready for squirrels.
flo> No, dear.`,
`flo> You gave him one.
rene> I dropped it.
flo> You dropped it upwards.
rene> It's my wrist.`]},

/* ---------------------------------------------------------------- Rue Mill: pancakes, higher and higher */
pancakes:{cast:{big:['man',0xf5f2ea,0x3a4a6a,{n:6262}],syl:['woman',0xe2a63c,0x3a3a44],theo:['casual',0xc8503a,0x2a2e3a,{s:0.7}],moe:['hoodie',0x4a8a5a,0x3a3a44]},
set(p){p.at(-2.2,1.2);p.table(1.3,0.66,0.76,C.wood);p.at(-2.2,1.2,0,0.76);p.box(0.28,0.05,0.02,0.42,0.09,0.34,C.iron,0,0,0,0.012);p.ring(0.28,0.1,0.02,0.11,0.012,C.black,PI/2,0,16,4);p.e=2;p.flat(0.28,0.02,0.09,0x6fb4e8,0.098);p.e=0;p.lathe([[0.001,0.01],[0.09,0.01],[0.16,0.13],[0.15,0.13],[0.08,0.03],[0.001,0.03]],C.sky,16,p.M(-0.34,0,0.06));p.flat(-0.34,0.06,0.13,0xf3e2ae,0.09);p.rod([-0.3,0.06,0.06],[-0.18,0.28,0.02],0.009,C.wood);p.at(-3.35,1.0,0.2);p.sack(C.cream,1.15);p.sign('FLOUR',0.24,0.1,{y:0.32,z:0.24,ink:'#8a2f22',bg:'#f0e6d2'});p.solid(0.42,0.42,0.5);p.at(2.9,1.0,-0.25);p.table(0.95,0.6,0.7,C.oak);p.at(2.9,1.0,0,0.7);p.bottle(-0.3,0,0,0xb06a2a);for(let i=0;i<4;i++)p.plate(0.15,i*0.014,0,C.white,0.13);
  p.at(0,0);p.part('pan',q=>{q.lathe([[0.001,0],[0.13,0],[0.165,0.035],[0.158,0.035],[0.128,0.008],[0.001,0.008]],C.black,18);q.rod([0,0.025,-0.16],[0,0.05,-0.46],0.016,C.dark);});p.part('cake1',q=>{q.cyl(0,0,0,0.12,0.018,0xd9a04a,18);q.ring(0,0.009,0,0.12,0.009,0xf0d08a,PI/2,0,20,4);});p.parts('pl',3,q=>q.plate(0,0,0,C.white,0.14));p.parts('st',4,(q,i)=>q.cyl(0,0,0,0.115,0.018,[0xd9a04a,0xc98f3c][i%2],16));},
*act(c){const {big,syl,theo,moe,pan,cake1:pk,pl,st}=c;const E=[syl,theo,moe],P=[[-0.35,2.5],[0.95,2.7],[2.2,2.55]];big.at(-1.55,2.0,'r','cartIdle');pan.hold(big,{f:0.46,y:0.84});E.forEach((q,i)=>{q.at(...P[i],'l','cartIdle');pl[i].hold(q,{f:0.3,y:0.84});});st.forEach(s=>s.hide());pk.hide();let n=0;const eaten=[0,0,0];
  while(!c.over){const k=n%3,e=E[k];n++;big.act('barista');big.turn([-2.2,1.2]);yield big.to(-1.55,1.95,'l','barista');pan.set(-1.92,1.24,0.87,-PI/2);yield 1.2;pk.set(-1.92,1.24,0.885);c.snd('hiss',big,{vol:0.05,range:12});yield 1.6;pan.hold(big,{f:0.46,y:0.84});pk.hold(big,{f:0.46,y:0.86});big.act('cartIdle');yield big.to(-1.4,2.3,'r','cartIdle');E.forEach((q,i)=>q.act(i===k?'cartIdle':'watch'));pl.forEach((q,i)=>i!==k&&q.hold(E[i],{f:0.26,y:0.76}));yield 0.4;
    /* a small one to warm up, then the big one */big.act('scoop');yield 0.12;big.act('up');const uv=big.uv();pk.set(uv[0]+0.46,uv[1],0.86);yield c.move(pk,{pitch:TAU},0.9,{arc:0.7,e:'l'});big.act('cartIdle');pk.hold(big,{f:0.46,y:0.86});yield 0.5;big.act('scoop');yield 0.3;big.act('up');c.snd('flap',big,{vol:0.05,rate:1.6});const miss=c.r()<0.3,[eu,ev]=e.uv(),H=1.6+0.4*k;pk.set(uv[0]+0.46,uv[1],0.95);
    if(!miss){const T=1.35+0.18*k;const m=c.move(pk,{u:eu-0.3*(e.kid?0.7:1),v:ev,h:0.86*(e.kid?0.7:1),pitch:TAU*(2+k)},T,{arc:H,e:'l'});e.act('lookUp');yield T-0.35;e.act('cartIdle');yield m;pk.hold(e,{f:0.3,y:0.865});c.snd('clack',e,{vol:0.05,range:10});E.forEach(q=>q!==e&&q.act('clap'));big.act('bow');yield 1.6;e.act('eat');pk.hold(e,{f:0.2,y:1.05,pitch:0.9});yield 1.7;pk.hide();e.act('nod');yield 0.9;}
    else{/* it comes down on somebody's head */const o=E[(k+1)%3],[ou,ov]=o.uv(),hh=(o.kid?1.18:1.68);e.act('lookUp');yield c.move(pk,{u:ou,v:ov,h:hh,pitch:TAU*2},1.6,{arc:H,e:'l'});pk.hold(o,{f:0,y:o.kid?1.66:1.68,pitch:0.1});c.snd('thump',o,{made:1,vol:0.08,rate:2.2});o.act('idle');yield 0.8;e.act('laugh');big.act('hair');yield 1.6;o.act('shrug');yield 1;o.act('eat');pk.hold(o,{f:0.2,y:1.05,pitch:0.9});yield 1.6;pk.hide();}
    E.forEach(q=>q.act('cartIdle'));pl.forEach((q,i)=>q.hold(E[i],{f:0.3,y:0.84}));yield 0.6;}},
last:['big','That was the last of the flour. Everybody look up one more time, in case.'],
say:`
big> They ground the flour for half the country down here. The least that I can do is throw some of it in the air.
big> The first one's always bad. That's true of pancakes, and husbands. She married me second.
big> At some point you let go of it. That's the hard part. Everybody can hold a pan.
big> My record's the second floor. A lady caught it in a flowerpot and shut the window.
big> People ask what's the secret. I say eggs. It's my mother, but I say eggs.
syl> My hair's full of butter and I've got a board meeting on Monday. I hope it's still there.
syl> You stand here with a plate, looking at the sky, and you'll believe in anything.
syl> He's done this every Sunday since his brother went out west. There were always too many pancakes for one. So he found us.
theo> I've had three. One of them landed on me first. It still counts.
theo> The high ones taste better. They've been somewhere.
theo> If you sit there with your mouth open he might aim. Just saying what I'd do.
moe> I moved here in October. I didn't know a soul. A man I'd never met threw a pancake at me and said, you're next.
moe> The canal turned the wheels for the mills. Look at it now, all calm. You'd never guess that it used to have a job.
moe> I'm not hungry. I haven't been hungry for an hour. It just isn't my turn to leave.`,
two:[`big> Ready?
theo> Higher!
big> You said that last time.
theo> And it was great last time.`,
`syl> There's one still up there.
big> Which one?
syl> From Tuesday.
big> It'll come down when it's done.`,
`moe> How do I pay for this?
big> Can you wash a pan?
moe> Yes.
big> Then you're a rich man.`]},

/* ---------------------------------------------------------------- Rue Bonneau: a very good dog that is not there */
nodog:{cast:{lars:['man',0x3a66a4,0x3a3a44,{n:1717}],judge:['business',0x74385a,0x2a2e3a],ida:['casual',0xe2a63c,0x3a3a44,{s:0.68}]},
set(p){p.at(3.4,1.2,-0.3);p.table(0.9,0.55,0.72,C.wood);p.at(3.4,1.2,-0.3,0.72);p.lathe([[0.001,0],[0.07,0],[0.03,0.04],[0.02,0.09],[0.08,0.16],[0.09,0.26],[0.08,0.26],[0.06,0.17],[0.001,0.13]],C.gold,16,p.M(0.2,0,0));for(const s of [-1,1])p.ring(0.2+s*0.1,0.2,0,0.035,0.009,C.gold,0,0,12,5);p.box(-0.2,0.01,0.05,0.2,0.015,0.27,C.white);
  p.at(0,1.0);p.sign('OBEDIENCE\nTRIALS',0.8,0.4,{y:1.5,z:0.03,ink:'#74385a'});for(const s of [-1,1])p.rod([s*0.36,0,0],[s*0.36,1.5,0],0.016,C.wood);p.at(-3.0,2.7);p.ring(0,0.62,0,0.36,0.03,C.red,0,PI/2,26,6);p.rod([0,0,0],[0,0.27,0],0.02,C.iron);p.box(0,0.015,0,0.12,0.03,0.5,C.iron);p.c.sol.add(...p.c.L.at(-3.0,2.7),0.06,0.36,0,0.3);p.at(2.2,2.9);p.lathe([[0.1,0],[0.12,0.05],[0.09,0.055],[0.085,0.03],[0.001,0.02]],C.red,16);p.flat(0,0,0.085,C.sky,0.035);
  p.at(0,0);p.part('lead',q=>{q.tube([[0,0.92,0],[0,0.86,0.2],[0,0.62,0.6],[0,0.46,0.9]],0.011,C.red,6,14);q.add(new q.T.TorusGeometry(0.105,0.016,6,20).rotateX(PI/2-0.6),C.red,q.M(0,0.42,1.0));q.sph(0,0.33,1.06,0.022,C.gold,7,5);});p.part('stick',q=>q.rod([-0.16,0,0],[0.16,0.02,0],0.016,C.oak));p.part('rib',q=>{q.add(new q.T.CylinderGeometry(0.06,0.06,0.012,16).rotateX(PI/2),C.blue);for(const s of [-1,1])q.cut([[s*0.01,-0.04],[s*0.05,-0.05],[s*0.06,-0.17],[s*0.03,-0.15],[s*0.005,-0.17]],C.blue,0.008);q.sph(0,0,0.008,0.03,C.gold,8,5,1);});},
tick(c,dt){const g=c.lars,t=c.tk=(c.tk||0)+dt;if(c.off)return;const mv=g.path&&g.path.length,w=mv?0.05*sin(t*9):0.02*sin(t*2)+(c.wag||0)*0.05*sin(t*16);const l=c.lead;l.hold(g,{f:0.16,r:0.2,y:w,yaw:0.16+0.12*sin(t*(mv?2:0.8)),pitch:c.sit?0.16:0});},
*act(c){const {lars,judge,ida,lead,stick,rib}=c;judge.at(2.5,1.6,'l','mapH');ida.at(-1.6,1.6,'o','idle');lars.at(-3.8,3.6,'r','idle');rib.set(3.2,1.45,0.9,-0.3);stick.hide();
  while(!c.over){judge.act('callOut');yield 1.4;judge.act('mapH');yield lars.to([[-1,3.7],[1.4,3.5]],'l','idle',1.1);lars.act('point');c.sit=1;yield 1.8;judge.act('nod');yield 0.9;c.wag=1;lars.act('pat');yield 1.8;c.wag=c.sit=0;judge.act('scratch');yield lars.to([[-1.2,3.5],[-2.2,2.9]],[-3.6,2.7],'point');yield 0.8;/* through the hoop */lars.act('up');ida.act('up');yield 1;ida.act('clap');judge.act('clap');yield 1.4;
    stick.hold(lars,{f:0.3,y:1.0});lars.act('throw');yield 0.3;stick.set(-2,2.9,1.1);yield c.move(stick,{u:1.1,v:2.7,h:0.03,yaw:5,roll:6},0.9,{arc:0.8});lars.act('hips');yield 1.7;if(c.miko(1.1,2.7,1.6)){judge.act('point');ida.act('laugh');lars.act('laugh');yield 2.4;judge.say('Now that one is cheating. That one is real.');yield 1.2;}else{lars.act('point');yield 1.6;lars.act('shrug');ida.act('point');yield 1.2;ida.to(1.1,3.05,stick,'pat',2.4);yield ida;yield 0.4;stick.hold(ida,{f:0.2,y:0.95});yield ida.to(lars.uv()[0]+0.8,3.0,lars,'present',2.2);stick.hold(lars,{f:0.25,y:0.8});lars.act('laugh');yield 1.4;}
    stick.hide();lars.to([[-1,3.6],[1.5,2.7]],judge,'idle');ida.to(-1.6,1.6,'o','watch');yield lars;judge.act('nod');yield 0.6;rib.hold(judge,{f:0.36,y:0.95});judge.act('present');yield 1.2;lars.act('bow');rib.set(1.62,2.5,0.45,-1.1);yield 1.6;c.wag=1;judge.act('pat');yield 2;judge.act('laugh');ida.act('clap');c.wag=0;yield 1.4;rib.set(3.2,1.45,0.9,-0.3);yield lars.to([[-1.5,3.7],[-3.8,3.6]],'r','idle');}},
last:['lars','Come on, boy. Home. No, leave it. Leave it. Good lad.'],
say:`
lars> His name's Bernard. He's very well behaved. Go on, say hello, he's right there.
lars> I'm allergic, so.
lars> He was a real one. Fourteen years. I kept the lead by the door and one morning I just picked it up.
lars> People cross the street to stroke him. Nobody's ever crossed the street to stroke me.
lars> He pulls a bit on this corner. I think there's a cat. There probably isn't a cat.
judge> I've judged at the big shows, with the ribbons and the hairspray. I've never seen a sit like that one.
judge> He lost two marks for barking.
judge> On the form there's a box for coat. I put, seasonal.
judge> I'm a strict woman. But he looked at that empty collar with so much love that I had to go and check my pen.
ida> Bernard won't bring the stick back. I'm helping him to work on it.
ida> I thought it was silly, and then I put my hand out, and it was warm there. It was probably the sun.
ida> You can sniff him if you want. Tell me what he smells like.
lars> You see him, don't you? You went round him. You did. You went round.
judge> You're overqualified, my dear. We'd have to put you in a different class.`,
two:[`judge> Has he had his shots?
lars> He's imaginary.
judge> I've left a space for that.
lars> Yes. In March.`,
`ida> Can he do roll over?
lars> He's doing it.
ida> Oh! He's good.
lars> He's all right. He's better at stay.`,
`judge> And how old is Bernard?
lars> He'd be nineteen.
judge> He looks wonderful.
lars> I know. I don't know how he does it.`]},

/* ---------------------------------------------------------------- Rue du Marché-Bonsecours: how heavy is a squash */
squash:{cast:{germain:['man',0x4a8a5a,0x3a4a6a,{hat:'cap',n:9292}],louise:['woman',0xc8503a,0x3a3a44],zed:['casual',0x3a66a4,0x3a3a44,{s:0.66}],prof:['suit',0x6a5a4a,0x3a3a44]},
set(p){p.at(0,1.8);p.box(0,0.06,0,0.9,0.12,0.7,C.dark);p.box(0,1.15,-0.02,0.15,2.1,0.15,C.oak);for(const s of [-1,1])p.leg([s*0.05,0.9,0],[s*0.4,0.1,0],0.07,C.oak);p.sph(0,2.24,0,0.07,C.gold,10,8);p.solid(0.95,0.75,1.4);p.at(3.1,0.9,-0.3);p.crate(0.5,0.3,0.36,C.wood,C.red);p.solid(0.5,0.36,0.3);p.at(3.3,1.45,0.2);p.sack(C.straw);p.at(-3.1,0.9,0.35);p.sign('GUESS\nTHE SQUASH',0.6,0.4,{y:1.0,z:0.02,ink:'#a04a1a'});p.pole(0.98,0.02);p.base(0.15);p.solid(0.2,0.2,0.9);
  p.at(0,0);p.part('beam',q=>{q.box(0,0,0,2.9,0.11,0.09,C.wood);q.sph(0,0,0.05,0.05,C.gold,9,6);for(const s of [-1,1])q.ring(s*1.4,-0.05,0,0.04,0.01,C.iron,0,0,12,4);});p.parts('dish',2,q=>{for(const a of [0.6,2.6,4.7])q.rod([0,1.12,0],[cos(a)*0.44,0.03,sin(a)*0.44],0.007,C.iron,4);q.cyl(0,-0.02,0,0.5,0.035,C.gold,24,0.52);});
  p.part('sq',q=>{for(let i=0;i<11;i++){const a=i*TAU/11;q.add(new q.T.SphereGeometry(0.2,9,8),i%2?C.orange:0xd86f2a,q.M(cos(a)*0.21,0.26,sin(a)*0.21).multiply(new q.T.Matrix4().makeScale(1,1.3,1)));}q.rod([0,0.46,0],[0.04,0.62,0.02],0.035,C.moss,6);q.sprig(C.leaf,0.7,0.46);});
  p.parts('wt',6,(q,i)=>{if(i===0)q.sack(C.cream,0.8);else if(i===1)q.crate(0.3,0.18,0.24,C.wood,C.green);else if(i===2)q.books(6);else if(i===3){q.box(0,0.09,0,0.2,0.18,0.14,C.iron,0,0,0,0.02);q.ring(0,0.2,0,0.05,0.014,C.iron,0,0,12,5);}else if(i===4)q.suitcase(C.brick,0.32,0.22,0.14);else q.lathe([[0.001,0],[0.09,0],[0.1,0.03],[0.1,0.16],[0.04,0.2],[0.04,0.24],[0.001,0.24]],C.white,14);});},
tick(c,dt){const g=c.goal2??0.2;c.an=(c.an===undefined?0.2:c.an);c.vl=(c.vl||0)+(-(c.an-g)*7-(c.vl||0)*1.5)*dt;c.an+=c.vl*dt;const a=c.an;c.beam.set(0,1.88,2.02,0,0,a);const H=2.02,L=1.4;for(const [i,s] of [[0,-1],[1,1]]){const u=s*L*cos(a),h=Math.max(0.05,H-0.05+s*L*sin(a)-1.12);c.dish[i].set(u,1.88,h);}c.sq.set(c.dish[0].u,1.88,c.dish[0].h+0.01,0.4);c.on2.forEach((w,j)=>{const n=[[-0.18,0.1],[0.2,0.12],[0.02,-0.18],[-0.06,0.24],[0.24,-0.16],[-0.24,-0.12]][j%6];w.set(c.dish[1].u+n[0],1.88+n[1],c.dish[1].h+0.02+(w.up||0),j);});if(c.rider)c.rider.seatOn(c.dish[1].u+0.05,1.95,c.dish[1].h+0.03,'o',c.rideClip||'sit');},
*act(c){const {germain,louise,zed,prof,wt}=c;c.on2=[];c.goal2=0.42;c.rider=null;germain.at(-2.4,2.4,'r','hips');louise.at(2.6,2.6,'l','idle');zed.at(1.1,3.4,'i','idle');prof.at(-0.6,3.7,'i','sketch');wt.forEach((w,i)=>w.set(3.2+0.35*(i%3),2.0+0.45*((i/3)|0),0,i));
  while(!c.over){c.goal2=0.42;for(let i=0;i<5;i++){const q=i%2?zed:louise,w=wt[i];yield q.to(w.u-0.35,w.v+0.3,w,'scoop',1.4);yield 0.5;w.hold(q,{f:0.32,y:0.72});yield q.to(1.95,2.75,[1.4,1.88],'cartIdle',1.1,'cartPush');c.on2.push(w);c.vl=(c.vl||0)-0.1;c.goal2=0.42-0.055*(i+1);c.snd('thump',w,{made:1,vol:0.08,rate:1.6});q.act(i===3?'hair':'watch');germain.act(['laugh','armsX','shrug','laugh','hips'][i]);if(i===2){prof.act('scratch');yield 1;prof.act('sketch');}yield 0.8;q.to(q===zed?1.1:2.6,q===zed?3.4:2.9,'i','idle',1.3);}
    yield 1;prof.act('talk2');yield 1.8;/* one thing left to put on */zed.act('up');yield 0.8;yield zed.to(1.5,2.7,'i','hop',1.6);yield 0.4;c.rider=zed;c.rideClip='sitLean';c.goal2=-0.02;yield 1.8;c.rideClip='sitWave';c.goal2=0;germain.act('hair');louise.act('clap');prof.act('up');c.snd('cheer',zed,{vol:0.05});yield 3.4;c.rideClip='sitLaugh';germain.act('laugh');yield 1.8;germain.act('clap');yield 1.4;c.rider=null;zed.stand();zed.at(1.2,2.75,'o','hop');c.goal2=0.2;yield 0.8;zed.act('laugh');prof.act('sketch');yield 1;
    for(let i=4;i>=0;i--){const w=c.on2.pop(),q=i%2?louise:germain;if(!w)break;if(i===4||i===2){yield louise.to(1.95,2.8,[1.4,1.88],'cartIdle',1.3);}w.set(1.6,2.4,0.6);c.goal2=0.42-0.055*i;yield c.move(w,{u:3.2+0.35*(i%3),v:2.0+0.45*((i/3)|0),h:0},0.7,{arc:0.5});yield 0.25;}louise.to(2.6,2.6,'l','idle');zed.to(1.1,3.4,'i','idle');germain.act('present');yield 2.4;}},
last:['germain','One squash, one boy. That is the official weight and I am taking it home to dinner. The squash.'],
say:`
germain> I sang to it. All summer. Mostly the same song, I only know the one.
germain> My grandfather sold carrots in that market. Fourth stall from the door. He'd have wept at this squash.
germain> She started as a seed that I found in my coat. I didn't plan her. The best ones, you don't.
germain> I won't sell her. A man offered me a hundred dollars. I said, would you sell your sister?
germain> All these people. In August it was only me and her and the hose.
louise> Between one sack of flour and a suitcase. That's our best guess so far.
louise> They kept the market in that building till 1963. My mother met my father over a turnip. He said it was a small one, and she's never let it go.
louise> You feel silly for about a minute. Then you catch yourself running for the encyclopaedias.
zed> It weighs one Zed and five things. I'm a unit now.
zed> When it goes up your stomach stays down there. Do you want to try? We'd need more squash.
prof> I teach statistics. I had it at forty one kilos. I left out the boy. One should never leave out the boy.
prof> There used to be a parliament meeting in there, for a little while, among the cabbages. I expect that they weighed things too.
prof> Ask a hundred people to guess, and they're all wrong. Add them up and share it out, and they're right. I find that a great comfort.
louise> You'd be about four turnips and a scarf, love.`,
two:[`louise> And what happens to him now?
germain> Soup.
louise> You said you loved it.
germain> I said it'd be good soup.`,
`zed> Is it bigger than me?
germain> Rounder.
zed> Is it older than me?
germain> No. But it's better behaved.`,
`prof> May I touch it?
germain> Are your hands warm?
prof> Reasonably.
germain> Then she won't mind.`]},

/* ---------------------------------------------------------------- Rue de la Friponne: three cups, one pea, and a child who always wins */
cups:{cast:{slim:['man',0x74385a,0x26242b,{hat:'top',n:4040}],kit:['casual',0x4a8a5a,0x3a3a44,{s:0.66}],mrsd:['woman',0xe59aa8,0x3a3a44,{n:818}],pal:['hoodie',0x3a3a44,0x2a2e3a]},
set(p){p.at(0,1.5);p.crate(0.46,0.52,0.4,C.wood);p.box(0,0.54,0,0.95,0.04,0.52,C.oak);p.slab(0,0,0.9,0.48,0x2f5a4a,0.5615);p.solid(0.95,0.52,0.56);p.at(1.5,0.95,-0.25);p.suitcase(C.dark,0.6,0.42,0.2);p.solid(0.6,0.22,0.42);p.at(-1.55,2.1);p.crate(0.34,0.24,0.34,C.wood);p.solid(0.34,0.34,0.24);p.at(0,0);p.parts('cup',3,q=>{q.lathe([[0.075,0],[0.05,0.13],[0.001,0.135]],C.red,16);q.ring(0,0.012,0,0.074,0.008,C.gold,PI/2,0,18,4);q.ring(0,0.105,0,0.057,0.006,C.gold,PI/2,0,18,4);});p.part('pea',q=>q.sph(0,0,0,0.026,0x7fbf3f,9,7));p.parts('coin',3,q=>q.cyl(0,0,0,0.035,0.008,C.gold,12));},
*act(c){const {slim,kit,mrsd,pal,cup,pea,coin}=c;const X=[-0.27,0,0.27],V=1.55,H=0.565;slim.at(0,0.95,'o','cartIdle');kit.at(0,2.35,'i','idle');mrsd.at(1.2,2.5,[0,1.5],'watch');pal.at(-1.6,2.8,[0,1.5],'armsX');let slot=[0,1,2],win=0,at=1;const put=()=>cup.forEach((q,i)=>q.set(X[slot[i]],V,H));put();pea.hide();coin.forEach(q=>q.hide());let n=0;
  while(!c.over){n++;slim.act('present');at=c.r(3)|0;pea.set(X[slot[at]],V+0.02,H+0.026);c.move(cup[at],{h:H+0.24,v:V-0.06},0.3);yield 1.5;yield c.move(cup[at],{h:H,v:V},0.3);pea.hide();slim.act('dj');
    for(let k=0;k<7;k++){let i=c.r(3)|0,j=(i+1+(c.r(2)|0))%3;const a=X[slot[i]],b=X[slot[j]],t=[0.55,0.5,0.42,0.34,0.3,0.27,0.42][k];c.move(cup[i],{u:b},t);c.move(cup[j],{u:a},t);const T=[slot[i],slot[j]];[slot[i],slot[j]]=[T[1],T[0]];if(k%2)c.snd('scratch',slim,{made:1,vol:0.04,range:8});for(let f=0;f<4;f++){const h=sin((f+0.5)/4*PI)*0.085;cup[i].v=V+h;cup[j].v=V-h;yield t/4;}cup[i].v=cup[j].v=V;yield 0.06;}
    slim.act('hips');mrsd.act('point');pal.act('scratch');yield 1.4;kit.act('point');yield 1.5;slim.act('scratch');yield 0.8;slim.act('cartIdle');pea.set(X[slot[at]],V+0.02,H+0.026);yield c.move(cup[at],{h:H+0.24,v:V-0.06},0.35);kit.act('up');mrsd.act('clap');pal.act('laugh');slim.act('hair');win++;yield 1.8;const q=coin[(win-1)%3];slim.act('pay');q.set(0.05,1.3,0.75);yield c.move(q,{u:0.02,v:2.1,h:0.6,pitch:9},0.55,{arc:0.25});q.set(-1.55+0.05*((win-1)%3-1),2.1,0.25+0.008);c.snd('clack',q,{vol:0.06,rate:2});kit.act(c.pick(['nod','clap','dance2']));yield 1.6;
    if(win%3===0){/* he tries it himself */slim.act('talk2');yield 1.4;kit.to([[-1.0,2.2],[-0.95,1.2]],[0,1.5],'idle');yield kit;slim.to([[0.95,1.0],[0.95,2.2],[0,2.45]],'i','watch');yield slim;yield 0.5;yield kit.to(-0.0,0.98,'o','cartIdle');pea.hide();yield c.move(cup[at],{h:H,v:V},0.2);for(let k=0;k<3;k++){const i=k%3,j=(k+1)%3,a=X[slot[i]],b=X[slot[j]];c.move(cup[i],{u:b},0.5);c.move(cup[j],{u:a},0.5);[slot[i],slot[j]]=[slot[j],slot[i]];yield 0.55;}slim.act('point');yield 1.2;const wr=(at+1)%3;yield c.move(cup[wr],{h:H+0.24,v:V-0.06},0.3);yield 0.6;kit.act('laugh');mrsd.act('laugh');slim.act('bow');yield 2.2;put();kit.to([[-0.95,1.1],[-1.0,2.5],[0,2.35]],'i','idle');yield kit;yield slim.to([[0.95,2.3],[0.95,1.0],[0,0.95]],'o','cartIdle');}
    else{yield c.move(cup[at],{h:H,v:V},0.3);pea.hide();kit.act('idle');mrsd.act('watch');pal.act('armsX');yield 1;}}},
last:['slim','That is me cleaned out. Three dollars, a button and my good name. Same time tomorrow, kid?'],
say:`
slim> Watch the cup. No, watch the cup. I'm not even good at this, I bought the hat first.
slim> She's cost me eleven dollars this week. I've started to look forward to it.
slim> You know what this street's called? The swindle. There was a shop round here that robbed everybody blind, three hundred years ago. I'm trying to bring down the average.
slim> I had a teacher who said I'd never amount to anything. I found him under the left cup.
slim> The trick is there's no trick. I tell everybody that and nobody believes me. That's the trick.
kit> He looks at it. When he's hiding it he looks at it. Everybody looks at what they love.
kit> I'm saving up to buy him a better table.
kit> I let him win on his birthday.
kit> Where's the pea? You smelled it! No fair. You're so good.
mrsd> I lost six dollars to that man in 1988. I've been coming back to see him lose it to someone.
mrsd> He walks her home, you know. Two steps behind, with the table on his head.
mrsd> You can cheat a clever person any day of the week. A child just looks.
pal> I'm supposed to be the one who pretends to win. I haven't had any work since she turned up.
pal> I've seen him slip a coin in her pocket when she'd already won one. He thinks that I'm slow.`,
two:[`slim> Left, right or middle?
kit> Middle.
slim> Are you sure?
kit> Are you?`,
`pal> How does she do it?
slim> She's seven.
pal> That isn't an answer.
slim> It's the only one I've got.`,
`mrsd> You could stop playing her.
slim> And do what?
mrsd> Win.
slim> Where's the fun in that?`]},

/* ---------------------------------------------------------------- Rue Bonsecours: he is going to ask, any minute now */
proposal:{cast:{felix:['suit',0x2f7f80,0x2a2e3a],bo:['man',0xe07c34,0x3a3a44],clara:['dress',0xc8503a,0x2a2e3a]},
set(p){p.at(0.9,1.5,-0.5);/* the hat stand that stands in for her */p.base(0.2,C.dark);p.pole(1.55,0.022,C.dark);for(let i=0;i<4;i++){const a=i*PI/2+0.4;p.tube([[0,1.38,0],[cos(a)*0.12,1.36,sin(a)*0.12],[cos(a)*0.17,1.46,sin(a)*0.17]],0.012,C.dark,5);}p.lathe([[0.17,1.52],[0.17,1.535],[0.09,1.545],[0.085,1.62],[0.001,1.64]],C.pink,18);p.tube([[-0.13,1.36,0.1],[-0.1,1.2,0.14],[0.05,1.12,0.15],[0.13,1.2,0.12],[0.14,1.36,0.06]],0.035,C.red,7);p.solid(0.4,0.4,1.5);p.at(3.1,1.0,-0.25);p.bench(1.2,C.green);p.at(2.8,1.0,-0.25,0.47);p.lathe([[0.001,0],[0.05,0],[0.09,0.2],[0.08,0.2],[0.001,0.02]],C.cream,12);for(let i=0;i<8;i++)p.sph(0.06*cos(i*2.4),0.24+0.03*(i%3),0.06*sin(i*2.4),0.035,[C.pink,C.red,C.white][i%3],7,5);p.at(-3.2,1.0,0.3);p.box(0,0.55,0,0.5,0.7,0.02,C.cream);for(const s of [-1,1])p.leg([s*0.2,0.9,-0.01],[s*0.24,0,s*0.1],0.03,C.wood);p.sign('1 KNEEL\n2 SPEAK\n3 BREATHE',0.46,0.62,{y:0.87,z:0.014});p.solid(0.5,0.3,0.9);
  p.at(0,0);p.part('box',q=>{q.box(0,0,0,0.07,0.035,0.06,C.navy,0,0,0,0.006);q.box(0,0.035,-0.035,0.07,0.012,0.06,C.navy,-1.2,0,0,0.004);q.ring(0,0.035,0.0,0.017,0.004,C.gold,0,0,14,5);q.sph(0,0.055,0,0.007,C.white,6,4);});p.part('ring',q=>{q.ring(0,0.035,0,0.035,0.008,C.gold,0,0,18,6);q.sph(0,0.075,0,0.014,0xe8f6ff,7,5);});},
*act(c){const {felix,bo,clara,box,ring}=c;felix.at(-0.1,2.1,[0.9,1.5],'idle');bo.at(-1.7,2.4,felix,'idle');clara.at(7.2,3.4,'l','idle');clara.on=false;ring.hide();box.hide();let n=0;
  while(!c.over){n++;felix.act('hair');yield 1.4;bo.act('point');yield 1;box.hold(felix,{f:0.32,y:0.62});felix.act('chalk');yield 1.6;felix.act('hammer');yield 1.6;bo.act(n%2?'shrug':'nod');yield 1.2;
    if(n%3===1){/* off it goes */felix.act('up');ring.set(0.15,2.4,0.02,1);c.move(ring,{u:-2.6,v:3.1,yaw:1.8,pitch:0},1.9,{e:'out'});c.par(function*(){for(let i=0;i<18;i++){ring.roll-=0.7;yield 0.1;}ring.roll=0;ring.pitch=PI/2;});yield 0.4;felix.to(-2.2,3.2,ring,'pat',2.6);bo.to(-2.7,2.6,ring,'pat',2.2);yield [felix,bo];yield 0.6;ring.hide();felix.act('nod');bo.act('laugh');yield 1.5;bo.to(-1.7,2.4,[0.9,1.5],'idle');yield felix.to(-0.1,2.1,[0.9,1.5],'idle');}
    /* and here she comes */clara.at(7.2,3.4,'l','idle');clara.al=0;clara.alT=1;clara.to([[3.2,3.3],[1.3,3.1]],felix,'wave',1);bo.act('hair');yield ()=>clara.uv()[0]<4;box.hide();felix.turn('o');felix.act('tieShoe');bo.turn('i');bo.act('lookUp');yield clara;yield 1.4;clara.act('talk');yield 1.8;felix.act('nod');bo.turn(clara);bo.act('laugh');yield 1.6;clara.act('shrug');yield 1;clara.act('laugh');yield 1.2;clara.to([[-1.5,3.4],[-6.6,3.5]],null,'idle',1.05);yield ()=>clara.uv()[0]<-4;clara.alT=0;felix.act('stretch');yield 1;bo.to(-1.0,2.6,felix,'hips');yield bo;yield 1.6;felix.act('shrug');bo.act('pat');yield 1.6;bo.to(-1.7,2.4,felix,'idle');felix.turn([0.9,1.5]);yield 0.6;}},
/* and then he asks her */
*end(c){const {felix,bo,clara,box}=c;box.hold(felix,{f:0.3,y:0.75});clara.at(6.4,3.3,'l','idle');clara.al=0;clara.alT=1;yield clara.to([[1.4,2.9]],felix,'idle',1.1);felix.turn(clara);felix.act('idle');yield 1.2;felix.act('chalk');yield 1;felix.say('I had a whole speech. Clara. Would you?');yield 2.8;clara.act('hair');yield 1.2;clara.say('I have known for a month. You tie your shoes a lot. Yes. Yes!');clara.act('up');bo.act('up');c.snd('cheer',bo,{vol:0.07});yield 2.4;box.hide();felix.act('dj');const [u,v]=clara.uv();felix.to(u-0.45,v,clara,'dj',1.4);clara.act('dj');yield felix;bo.act('clap');yield 4;felix.act('laugh');clara.act('laugh');yield 1.4;yield* c.bye();},
say:`
felix> It's down to one sentence now. The sentence is, um.
felix> She walks home this way. I've got about eight minutes. I've had eight minutes since March.
felix> My knee's gone to sleep. That's never in the films.
felix> I practise on the hat stand because it doesn't cry. I do. It doesn't.
felix> It was my grandmother's ring. She said, don't wait for the right moment, she'd had to make hers out of a Tuesday.
felix> You won't tell her? You've got an honest face, that's what worries me.
bo> He's proposed to that hat stand thirty one times. If it could talk it would've said yes to shut him up.
bo> Best man, if it comes to that. I'm hoping.
bo> I said, just tell her what you told me. He'd forgotten what he told me. So I told him, and he wrote it on his hand.
bo> At the bottom of this street there's a chapel where sailors went to say thank you for coming home alive. He goes and stands in front of it a lot.
bo> I was frightened too, and I said it over a sink with my hands wet. Nineteen years. You can do it anywhere.
clara> He's always tying his shoe. I'm worried about him. They're slip ons.
clara> I take the long way home so I can walk past him. Don't you dare say a word.
clara> He goes pink from the ears down. If I ever have to describe being happy to someone, that's where I'll start.`,
two:[`bo> Again. From the knee.
felix> Will you.
bo> Will you what?
felix> That's as far as I've got.`,
`felix> What if she says no?
bo> Then you've still got the hat stand.
felix> That isn't funny.
bo> It's got a lovely figure.`,
`clara> Lost something?
felix> My lace.
clara> Both of them?
felix> It's been a long day.`]},
};
