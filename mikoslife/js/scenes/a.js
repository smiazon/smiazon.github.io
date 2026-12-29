// js/scenes/a.js: ten scenes of js/scenes.js (index.js says where)
import {C} from './kit.js';
const PI=Math.PI,abs=Math.abs,sin=Math.sin,cos=Math.cos;
export default {

/* ---------------------------------------------------------------- Rue de Longueuil: two school bags and a ball */
soccer:{cast:{leo:['hoodie',0xc8503a,0x2a2e3a,{s:0.66}],zoe:['casual',0xe2a63c,0x3a4a6a,{s:0.64}],omar:['man',0x3a66a4,0x26282e,{hat:'cap'}],kim:['hoodie',0x4a8a5a,0x26282e,{s:0.7}]},
set(p){for(const [v,c] of [[2.2,C.blue],[5.4,C.plum]]){p.at(-5.8,v,0.4);p.box(0,0.2,0,0.32,0.4,0.2,c,0.08,0,0,0.05);p.box(0,0.14,0.12,0.24,0.2,0.06,c,0.08,0,0,0.03);p.tube([[-0.08,0.38,-0.08],[0,0.47,-0.09],[0.08,0.38,-0.08]],0.012,C.black,5);p.shade(0.34,0.26);}
  p.at(0,0);p.part('ball',q=>q.football(0.12),[1.5,4],{sh:1});p.at(5.2,0.9,0.5);p.slab(0,0,0.5,0.4,C.sky);p.bottle(-0.1,0.01,0,C.orange);p.bottle(0.1,0.01,0.05,C.sky);},
*act(c){const {leo,zoe,omar,kim,ball}=c,P=[leo,zoe,omar];leo.at(1,3,'l');zoe.at(3,5.4,'l');omar.at(4,2.4,'l');kim.at(-5,3.8,'r','squat');ball.set(1.4,3.6);ball.ball(0.12);let a=leo;
  while(!c.over){yield a.to(ball.u+0.3,ball.v,ball,'idle',2.7);
    for(let n=2+c.r(3)|0;n--;){const b=c.pick(P.filter(q=>q!==a)),u=c.r(-1.6,4.6),v=c.r(1.6,6.4);b.to(u+0.3,v,ball,'idle',2.9);a.act('hop');ball.kick(u,v,1.15,c.r(0.2,1));c.snd('thump',ball,{made:1,vol:0.09,rate:1.8});yield 0.5;a.act('idle');yield b;if(abs(ball.u-b.uv()[0])>0.8||abs(ball.v-b.uv()[1])>0.8)yield b.to(ball.u+0.3,ball.v,ball,'idle',3);a=b;}
    const v=c.r(2.7,4.9),save=c.r()<0.5;a.act('hop');ball.kick(-6.3,v,0.8,c.r(0.5,2));c.snd('thump',ball,{made:1,vol:0.13,rate:1.5});kim.to(-5.2,save?v:7.6-v,'r','up',3.2);yield 0.75;
    if(save){ball.hold(kim,{f:0.24,y:0.62});kim.act('hop');P.forEach(q=>q.act('shrug'));yield 1.8;}
    else{P.forEach(q=>q.act('up'));kim.act('hips');yield 1.4;a.act('dance2');yield 1.2;yield kim.to(ball.u,ball.v,'r','pat',2.4);ball.hold(kim,{f:0.24,y:0.62});}
    a=c.pick(P);P.forEach(q=>q.to(c.r(0,4),c.r(1.6,6),kim,'idle',1.8));yield kim.to(-5,3.8,'r','idle',1.6);yield 0.5;kim.act('throw');yield 0.3;yield c.toss(ball,[c.r(0.5,2.5),c.r(2.5,5),0],0.8,1.1);ball.ball(0.12);kim.act('squat');}},
last:['omar','Last goal wins. Everybody knows that. Good game, all of you.'],
say:`
kim> I'm nine and I've saved eleven. My sister's bag is the left post and she doesn't know yet.
kim> You can play. You'd be a defender. You've got four of everything.
kim> When it's coming at me I don't think at all. I wait for that all day.
kim> If it goes between the bags it's a goal. If it goes over the bags we shout for a while.
leo> I did a rainbow kick once and nobody was looking. It happened, though. I was there.
leo> We used to be two against two, then Omar came to ask us to be quiet and he's been here since April.
leo> The ball belonged to a boy who moved to Laval. He left it with a note. It says keep it warm.
zoe> I pass a lot. My coach says it's my gift and my mom says it's my problem.
zoe> You know the best bit? Just after. When you're all lying on the ground and it's still a little bit light.
zoe> There's a window up there where a man holds up numbers for our goals. We got a six once. We were unbearable.
omar> I came down to tell them my baby was asleep. That was three months ago. She's five months old now and I'm on the left wing.
omar> I'm forty four. My knees are sixty. Everything above that's about ten.
omar> A street needs somebody shouting pass it. My street back home had it, and I didn't know I'd been missing it until I heard it come through the window.
omar> They named this one for Longueuil, and Longueuil's over the river. You could just about kick it there with the wind behind you. I've been trying.
omar> No referee, no lines and nobody's keeping score. Six five.`,
two:[`leo> That was in.
kim> It hit the bag.
leo> It hit the inside of the bag.
kim> The inside of the bag is still bag.
leo> Miko saw it. Ask Miko.`,
`zoe> Omar, do you have to go up soon?
omar> My wife waved from the window. It was either come up or well played.
zoe> What did it look like?
omar> It looked like come up.
zoe> Five more minutes?
omar> She waved well played. Let's say that.`,
`kim> Do you think we'll still do this when we're old?
omar> I'm old.
kim> Oh yeah.
kim> Okay. Good.`]},

/* ---------------------------------------------------------------- Rue Saint-Antoine Est: ball hockey, and somebody shouts Car */
hockey:{cast:{gab:['hoodie',0xb8322e,0x26282e,{hat:'cap'}],ines:['woman',0x3a66a4,0x26282e],theo:['casual',0xb8322e,0x3a3a44,{s:0.7}],mimi:['hoodie',0x3a66a4,0x3a3a44,{s:0.68}]},
set(p){const net=q=>{for(const s of [-1,1]){q.rod([0,0,s*0.62],[0,0.92,s*0.62],0.028,C.red,8);q.rod([0,0,s*0.62],[-0.55,0,s*0.5],0.02,C.red,6);q.rod([0,0.92,s*0.62],[-0.55,0,s*0.5],0.012,C.red,5);}q.rod([0,0.92,-0.62],[0,0.92,0.62],0.028,C.red,8);q.rod([-0.55,0,-0.5],[-0.55,0,0.5],0.02,C.red,6);
    for(let i=0;i<7;i++){const z=-0.48+i*0.16;q.rod([0,0.91,z*1.25],[-0.55,0.01,z],0.006,C.white,3);}for(let i=1;i<6;i++){const t=i/6;q.rod([-0.55*t,0.92*(1-t),-0.62+0.12*t],[-0.55*t,0.92*(1-t),0.62-0.12*t],0.006,C.white,3);}};
  p.at(0,0);p.part('netL',net,[-6.6,4],{sh:[0.9,1.3]});p.part('netR',net,[6.6,4,0,PI],{sh:[0.9,1.3]});p.part('ball',q=>{q.sph(0,0,0,0.05,C.orange,10,8);},[0,4],{sh:1});
  p.parts('st',4,(q,i)=>{const col=i%2?C.sky:C.mus;q.rod([0,0.12,-0.06],[0,-0.78,0.34],0.017,col,6);q.box(0.07,-0.81,0.37,0.2,0.07,0.02,C.black);q.rod([0,0.12,-0.06],[0,0,-0.01],0.021,C.white,6);});},
*act(c){const {gab,ines,theo,mimi,ball,netL,netR,st}=c,P=[gab,ines,theo,mimi];[[-1.5,3],[1.5,3],[-2.5,5.4],[2.5,5.4]].forEach(([u,v],i)=>{P[i].at(u,v,i%2?'l':'r');st[i].hold(P[i],{f:0.2,r:0.12,y:0.78,k:P[i].q.s||1});});ball.set(0,4);ball.ball(0.05);netL.set(-6.6,4);netR.set(6.6,4,0,PI);let n=0;
  while(!c.over){for(let r=0;r<2&&!c.over;r++){const T=(n++%2)?[gab,theo]:[ines,mimi],D=P.filter(q=>!T.includes(q)),s=T[0]===gab?1:-1;
      yield T[0].to(ball.u-0.35*s,ball.v,[9*s,ball.v],'idle',2.8);
      for(let i=0;i<3;i++){const a=T[i%2],b=T[(i+1)%2],u=s*(i*1.9-1.4),v=c.r(2.2,5.8);b.to(u-0.35*s,v,ball,'idle',3);D.forEach((d,j)=>d.to(u+s*(1.5+j),v+(j?1:-0.8),ball,'idle',2.6));ball.kick(u,v,0.9);c.snd('flick',ball,{made:1,vol:0.1});a.act('sweep');yield b;yield 0.1;a.act('idle');}
      const a=T[1],good=c.r()<0.62;a.act('sweep');ball.kick(s*(good?6.95:7.4),good?c.r(3.6,4.4):5.4,0.6,0.5);c.snd('flick',ball,{made:1,vol:0.14,rate:0.8});yield 0.7;if(good){ball.set(s*6.85,4);T.forEach(q=>q.act('up'));D.forEach(q=>q.act('shrug'));}else{a.act('hair');}yield 2.2;ball.ball(0.05);
      yield D[0].to(ball.u-0.3*s,ball.v,[0,4],'idle',2.2);D[0].act('sweep');ball.kick(0,4,1.4);yield 1.2;P.forEach(q=>!q.busy&&q.act('idle'));}
    /* Car! */gab.act('callOut');gab.say('Car!');yield 0.9;gab.to(-6.2,2.9,netL,'idle',2.2);ines.to(6.2,2.9,netR,'idle',2.2);theo.to(-1,0.8,'o','look',2);mimi.to(1,0.8,'o','look',2);yield [gab,ines];
    c.move(netL,{v:1.2},1.8);c.move(netR,{v:1.2},1.8);gab.to(-6.1,0.75,'o','look',0.95);ines.to(6.1,0.75,'o','look',0.95);yield [gab,ines];yield 4;theo.act('shrug');yield 1.6;ines.act('callOut');ines.say('Game on!');yield 1;
    c.move(netL,{v:4},1.8);c.move(netR,{v:4},1.8);gab.to(-5.6,3.4,'r','idle',1.1);ines.to(5.6,3.4,'l','idle',1.1);theo.to(-2.5,5.2,'r','idle',1.4);mimi.to(2.5,5.2,'l','idle',1.4);yield P;}},
last:['ines','Streetlights are on. You know the rule. Next goal wins, and then soup.'],
say:`
gab> We shout car, and we move the nets, and we stand there politely. There hasn't been a car in an hour. It's just good manners.
gab> My boss thinks I'm at the dentist. I've got a lovely dentist. He plays on the wing.
gab> I learned to skate at four, holding on to a kitchen chair. This way you skip the skating and keep the fun.
gab> The best goal I ever saw was right here, off a hydro pole, by a woman of seventy holding a baguette.
ines> The nets were in my mother's garage with the Christmas things. I like a street that has nets.
ines> There were railway people all along here once, for the station down the hill. I bet they'd have joined in.
ines> I moved here from Oran not knowing one person. I asked if I could stand in goal. That's all I had to say in this whole city, and look at us.
ines> Score? You'd have to ask Theo. He keeps it on his arm in pen, and he had a bath.
theo> Smallest? Mimi's the smallest. I'm the second smallest and that's completely different.
theo> When you hear Car you have to pick up the net even if you're winning. That's the law of Canada, I think.
theo> My stick was my dad's and before that it was my dad's brother's. It's mostly tape.
mimi> The ball doesn't scare me. The spider in the net bag does.
mimi> If you got the ball, would you give it back? Say the truth.
mimi> I scored with my shin. It counts. Shins are part of me.
gab> Sun's going, nobody's going home. Hold on to days like this one, Miko. Put them in your cheeks.`,
two:[`theo> Car!
gab> Where?
theo> I thought I heard one.
gab> That was a man with a suitcase.
theo> He had wheels.`,
`ines> Is this the last goal?
gab> It is until somebody's mother calls.
ines> I am somebody's mother.
gab> And?
ines> And nobody's calling.`,
`mimi> Can Miko be our goalie?
theo> She'd eat the ball.
mimi> Then nobody scores.
theo> That's actually really good.`]},

/* ---------------------------------------------------------------- Boulevard Saint-Laurent: the east pulls the west */
tug:{cast:{rose:['woman',0xc8503a,0x2a2e3a],hugo:['man',0xd8693c,0x3a3a44,{hat:'cap'}],lin:['casual',0xb8463a,0x26282e,{s:0.7}],pat:['man',0x3a66a4,0x26282e],dee:['woman',0x2f7f80,0x2a2e3a],sam:['hoodie',0x4a7ac0,0x3a3a44,{s:0.7}]},
set(p){p.at(0,0);p.part('rope',q=>q.cord(0.03,0xe0a95a));p.part('flag',q=>{q.box(0,0,0,0.08,0.09,0.08,C.red);q.box(0,-0.15,0.02,0.16,0.24,0.014,C.red);});
  p.at(0,2.6);p.slab(0,0,0.07,1.9,0xf4f1e8);p.at(-1.3,2.6);p.slab(0,0,0.05,1.2,C.red);p.at(1.3,2.6);p.slab(0,0,0.05,1.2,C.blue);
  p.at(0,0.7);p.pole(1.5,0.03,C.wood);p.base(0.18);p.sign('WEST   EAST',1.1,0.26,{y:1.5,z:0.04,ink:'#8a2f22'});p.solid(0.3,0.3,1.5);},
tick(c,dt){if(!c.go)return;const {rope,flag}=c;c.ph+=dt;const f=c.go===1?sin(c.ph*0.9)*0.55+sin(c.ph*2.3+1)*0.28+c.lean*Math.min(1,c.ph/14)*1.25:c.off;c.off+=(f-c.off)*Math.min(1,dt*3);
  c.W.forEach((a,i)=>a.slide(-1.7-i*0.95+c.off,2.6+(i%2?0.16:-0.1)));c.E.forEach((a,i)=>a.slide(1.7+i*0.95+c.off,2.6+(i%2?0.16:-0.1)));flag.set(c.off,2.6,0.72);rope.between([c.off-4.1,2.62,0.7],[c.off+4.1,2.62,0.7]);if(c.go===1&&(c.off>1.3||c.off<-1.3))c.go=2;},
*act(c){const {rope,flag}=c;c.W=[c.rose,c.hugo,c.lin];c.E=[c.pat,c.dee,c.sam];const S=(a,i,s)=>[s*(1.7+i*0.95),2.6+(i%2?0.16:-0.1)];c.off=0;c.go=0;[...c.W,...c.E].forEach((a,i)=>{const [u,v]=S(a,i%3,i<3?-1:1);a.at(u,v,i<3?'r':'l');});
  while(!c.over){c.W.forEach((a,i)=>a.to(...S(a,i,-1),'r','idle'));c.E.forEach((a,i)=>a.to(...S(a,i,1),'l','idle'));yield [...c.W,...c.E];rope.between([-4.1,2.62,0.7],[4.1,2.62,0.7]);c.off=0;flag.set(0,2.6,0.74);[...c.W,...c.E].forEach(a=>a.act('squat'));yield 1.6;c.rose.act('callOut');yield 0.6;
    [...c.W,...c.E].forEach(a=>a.act('pullDog',0.7));c.ph=0;c.lean=c.r()<0.5?-1:1;c.go=1;yield ()=>c.go===2;const w=c.off<0?c.W:c.E,l=c.off<0?c.E:c.W;c.go=0;c.snd('thump',flag,{made:1,vol:0.12});l.forEach(a=>{const [u,v]=a.uv();a.to(u+(c.off<0?-0.5:0.5),v,null,'squat',2);});w.forEach(a=>a.act('up'));yield 1.6;rope.set(-0.5,2.6,0.03,PI/2,0,0,2.4);flag.set(0.9,2.75,0.06,0.4,PI/2);w.forEach(a=>a.act(c.pick(['dance2','clap','up'])));l.forEach(a=>a.act(c.pick(['laugh','puff','hips'])));yield 3.4;
    /* and shake hands on it */c.rose.to(-0.35,3.4,'r','pat');c.pat.to(0.35,3.4,'l','pat');yield [c.rose,c.pat];yield 1.8;}},
last:['rose','Nobody won, everybody ate. Same time next week.'],
say:`
rose> This is the line. Every address in the city starts counting here, one way and the other. So we settle it with a rope.
rose> I'm from the west side of the street and my husband's from the east. It's a mixed marriage. We manage.
rose> The trick's to breathe out together. It works for most things.
hugo> They've got Dee. Dee moves pianos. I wasn't told about Dee.
hugo> I haven't won since May and I've never missed a week. What does that tell you? I like the falling over.
hugo> When you feel the whole line of you lean the same way at once, oh, it goes right up your back.
lin> I'm at the end. The end's the anchor. My aunt told me that so I wouldn't go in front.
lin> If I let go everybody falls on their bum. I think about it a lot.
pat> They made it a boulevard in 1905 and it's been cutting us in two ever since. I've got more friends on the other half than on mine.
pat> Everybody who ever got off a boat walked up this street. My grandfather sold buttons on it. He'd have been a good man on a rope.
pat> Loser buys the dumplings. We've all lost on purpose at some point.
dee> People think it's arms. It's heels, sweetheart. Dig your heels in. That goes for the rent and the weather as well.
dee> I carried an upright piano up three floors yesterday. This is my day off.
sam> I put chewing gum on my shoes. Don't tell the west.
sam> Grab the end if you want. There's room for a dog. Whose side, though? You have to say.`,
two:[`hugo> Are we ready?
rose> We're ready.
hugo> I feel strong today.
rose> You said that last week, from the ground.`,
`dee> Which side were you born on?
pat> In a taxi, crossing it.
dee> Get off my rope.
pat> I've been waiting forty years to use that.`,
`lin> Sam?
sam> What?
lin> If you lose do you want to come to my birthday?
sam> What if I win?
lin> You can still come.`]},

/* ---------------------------------------------------------------- Rue Saint-Louis: the sofa */
sofa:{cast:{marc:['worker',0x4a6a8a,0x3a3a44,{hat:'cap'}],tito:['worker',0x4a6a8a,0x3a3a44],anne:['woman',0xe2a63c,0x3a4a5a]},
set(p){p.at(0,0);p.part('sofa',q=>q.sofa(0xb8643c),[2.4,2.3],{sh:[2,1]});p.part('tape',q=>{q.cyl(0,-0.03,0,0.035,0.06,C.mus,10);q.box(0,0,0.34,0.012,0.02,0.62,C.mus);});
  p.at(5.1,1.0,-0.2);p.carton(0.52,0.4,0.42);p.carton(0.42,0.3,0.36,0xb98a55,0.4);p.solid(0.6,0.5,0.9);p.at(5.8,1.5,0.5);p.carton(0.4,0.34,0.36);p.lathe([[0.02,0.34],[0.09,0.36],[0.02,0.42],[0.02,0.72],[0.03,0.72]],C.gold,10);p.lathe([[0.17,0.68],[0.09,0.9]],C.cream,14);p.solid(0.44,0.44,0.9);
  p.at(4.4,1.7,-0.4);p.plant(C.leaf,1.25,C.sky);p.solid(0.3,0.3,0.4);p.at(-4.9,0.9,0.2);p.chair(C.green);p.at(-4.9,0.9,0.2,0.47);p.books(5);p.sign('KITCHEN\nsort of',0.34,0.2,{x:0,z:0,y:0.3,yaw:0});},
*act(c){const {marc,tito,anne,sofa,tape}=c;marc.at(1.3,2.3,'r');tito.at(3.5,2.3,'l');anne.at(-1.6,2.2,'r','hips');sofa.set(2.4,2.3);let n=0;const W=[[0,0,0.02],[PI/2,0,0.85],[0,PI,0.95]];
  while(!c.over){anne.to(-1.6,2.4,'r','hips');yield marc.to(1.3,2.3,'r','idle');tito.to(3.5,2.3,'l','idle');yield tito;marc.act('squat');tito.act('squat');yield 0.9;sofa.pair(marc,tito,0.3,PI/2);sofa.pr[3]=-PI/2;marc.act('idle');tito.act('idle');yield 0.5;
    /* over to the door, three ways to try it */marc.to(-2.6,1.5,'r','idle',0.6);tito.to(-0.4,1.5,'l','idle',0.6);yield [marc,tito];sofa.set(-1.5,1.5,0.02);marc.to(-3,1.9,sofa,'squat');tito.to(0,1.9,sofa,'squat');yield [marc,tito];
    for(let i=0;i<3;i++){const k=(n+i)%3;const [roll,yaw,h]=k===1?[PI/2,0,0.86]:k===2?[-PI/2,0,0.86]:[0,PI/2,0.02];yield c.move(sofa,{roll,yaw,h},1.5);marc.act('pump');tito.act('cartPush');yield c.move(sofa,{v:1.15},0.8);c.snd('thump',sofa,{made:1,vol:0.12,rate:0.8});marc.act('hair');tito.act('shrug');yield 1.5;yield c.move(sofa,{v:1.5},0.7);if(i===1){tape.hold(anne,{f:0.2,y:0.7});yield anne.to(-1.5,2.35,'i','cartIdle');yield 1.8;anne.act('shrug');yield 1.2;tape.hide();anne.to(-2,2.9,sofa,'armsX');}}
    n++;yield c.move(sofa,{roll:0,yaw:0,h:0.02},1.4);marc.to(-2.6,1.5,'r','idle');tito.to(-0.4,1.5,'l','idle');yield [marc,tito];sofa.pair(marc,tito,0.3,-PI/2);marc.to(1.3,2.3,'r','idle',0.6);tito.to(3.5,2.3,'l','idle',0.6);yield [marc,tito];sofa.set(2.4,2.3);yield 0.5;
    /* they sit down on it to think */yield marc.to(1.9,2.85,'o','idle');marc.seatOn(1.95,2.3,0.47,'o','sit');yield tito.to(2.9,2.85,'o','idle');tito.seatOn(2.85,2.3,0.47,'o','sitStretch');anne.to(2.4,3.7,'i','talk');yield 5;tito.act('sitTalk');yield 4;marc.act('sitPoint');yield 2.5;marc.stand();marc.at(1.95,2.85,'o','stretch');yield 1.2;tito.stand();tito.at(2.85,2.85,'o','nod');yield 1;}},
last:['anne','Leave it. I like it out here. I like it better out here.'],
say:`
marc> It went in when she bought it. So it can go out. That's physics. I've been saying that's physics since eleven.
marc> We measured the door. We measured the sofa. We never measured my cousin's idea.
marc> Everybody in this city moves house on the first of July. The whole town in the street with a mattress. This is a friend we forgot.
marc> You can sit on it if you want. Everyone else has.
marc> I've carried four pianos, a stuffed bear and a man in a cast. This here's the one that'll be on my grave.
tito> Take the legs off, he says. They're off. Those are different legs.
tito> When you carry something heavy with somebody you learn how they breathe. I know Marc better than his wife does.
tito> If it doesn't go in, we live out here. There's a breeze. I've had worse flats.
tito> We tried it standing up, we tried it lying down, we tried being nice to it.
anne> My father slept on this sofa for the whole winter of ninety eight, when the ice took the lights out. Eleven of us in one room. I'm not leaving it.
anne> I've said it's fine, cut it in half, three times. Nobody'll do it. They've got fond of it.
anne> Down the side there's a coin from every person I ever loved. I'm not joking. Have a dig.
anne> New flat, second floor. I've got the lamp in, the plant, and the box marked misc. That's a home already, if you squint.
anne> A house gets a bit bigger for the things you really want in it. You'll see. Give it an hour.`,
two:[`marc> Your side up.
tito> This is up.
marc> Your other side.
tito> That's you.`,
`tito> What if the door's shrunk?
marc> Doors don't shrink.
tito> It rained.
marc> That's the first useful thing you've said all day.`,
`anne> Do you two want a coffee?
marc> Is the coffee machine in?
anne> It's under the sofa.
tito> Everything I want's always under a sofa.`]},

/* ---------------------------------------------------------------- Rue Le Royer Est: the long fall */
dominoes:{cast:{ida:['woman',0x74385a,0x2a2e3a],noah:['casual',0x4a8a5a,0x3a4a6a,{s:0.66}],felix:['man',0xe2a63c,0x4a4038]},
set(p){const col=[C.red,C.mus,C.teal,C.pink,C.blue,C.green,C.orange];p.at(0,0);p.parts('dom',13,(q,i)=>{q.box(0,0.4,0,0.11,0.8,0.42,col[i%7],0,0,0,0.018);const n=1+(i*5)%6,P=[[0,0],[-1,1],[1,-1],[1,1],[-1,-1],[-1,0]];for(const s of [-1,1])for(let k=0;k<n;k++){const [a,b]=n===1?P[0]:P[k%6];q.add(new q.T.CylinderGeometry(0.032,0.032,0.004,10).rotateZ(PI/2),C.white,q.M(s*0.056,(k%2?0.24:0.58)+b*0.07,a*0.1));}},i=>[-3.9+i*0.62,2.6+0.8*sin(i*0.55)],{sh:[0.2,0.5]});
  p.part('ball',q=>q.sph(0,0,0,0.09,C.red,12,9),[0,0],{sh:[0.2,0.2]});p.at(4.35,2.95);p.stool(C.wood,0.5);p.at(4.95,3.1);p.bucket(C.sky);p.solid(0.28,0.28,0.3);
  p.at(-5.4,1.1,0.3);p.crate(0.6,0.34,0.4,C.wood);p.box(0.05,0.38,0,0.11,0.42,0.3,C.mus,0,0.4,1.4,0.018);p.solid(0.6,0.4,0.4);},
*act(c){const {ida,noah,felix,dom:d,ball}=c;const y=i=>-Math.atan(0.8*0.55*cos(i*0.55)/0.62);const up=i=>c.move(d[i],{roll:0},0.5);ida.at(-4.6,3.1,'r','pat');noah.at(4.2,4.2,'l','watch');felix.at(1,4.6,'i','look');const R=i=>i===12?-1.4:-1.02;let first=true;ball.set(4.35,2.95,0.59);d.forEach((q,i)=>q.set(-3.9+i*0.62,2.6+0.8*sin(i*0.55),0,y(i),0,i<9?0:R(i)));
  while(!c.over){/* stood up again, one by one */const w=first?9:0;for(let i=w;i<13;i++){const a=ida;yield a.to(d[i].u,d[i].v+0.55,'i','pat',1.3);yield 0.25;up(i);c.snd('flick',d[i],{made:1,vol:0.07,rate:0.6});yield 0.45;}first=false;yield ida.to(-4.7,2.9,'r','idle',1.3);noah.act('hop');felix.act('watch');yield 1.4;
    for(const q of ['three','two','one'])yield 0.7;ida.act('cartPush');const stop=c.r()<0.4?4+c.r(5)|0:-1;
    for(let i=0;i<13;i++){c.move(d[i],{roll:R(i)},0.34,{e:'in'});if(i%2===0)c.snd('flick',d[i],{made:1,vol:0.1,rate:0.8+i*0.03});yield 0.2;if(i===stop){felix.act('hair');noah.act('up');ida.act('hair');yield 2;yield noah.to(d[i].u+0.3,d[i].v+0.75,d[i],'puff',2.4);yield 1.4;}}
    c.move(ball,{u:4.95,v:3.1},0.5,{arc:0.22,e:'l'});yield c.move(ball,{h:0.12},0.55,{e:'in'});c.snd('thump',ball,{made:1,vol:0.13,rate:2.2});[ida,noah,felix].forEach(q=>q.act('up'));yield 1.8;noah.act('dance2');felix.act('clap');ida.act('laugh');yield 2.6;yield felix.to(4.95,3.7,'i','pat',1.2);yield 0.5;ball.set(4.35,2.95,0.59);felix.act('nod');yield 0.6;felix.to(1,4.6,'i','look');noah.to(4.2,4.2,'l','watch');}},
last:['ida','One more and then supper. No, that was the one more.'],
say:`
ida> Four minutes to stand them up, three seconds to knock them down. I run a bakery. I'm used to it.
ida> They're made from my mother's kitchen doors. The blue one's still got her pencil marks on the edge, how tall we were.
ida> My hands know it before I do. If I hold my breath, one goes over. So I hum.
ida> Setting up something you know is going to fall takes a trick. You have to love the setting up.
ida> These courtyards were warehouses for the nuns, all along here. I like to think they'd have been dreadful gossips and very good at this.
noah> When the last one doesn't fall, I go and drop it back. The sneeze was me as well.
noah> If you wag near the green one I'll lose my mind. Please. Just hold it. Hold the tail.
noah> The world record's millions. We've got thirteen. We're coming for them.
noah> I like the noise. It goes like a really tidy horse.
felix> I'm here to look worried. It's an important job. If nobody's worried it isn't exciting.
felix> I only came out to buy milk. The milk's over there somewhere. It'll be cheese.
felix> When one stops halfway we all go quiet, and then the boy blows on it. I nearly cried on Tuesday.
felix> You know what gets me? Each one only has to lean on the next one. That's the whole job. The rest gets done.
felix> I said I'd be five minutes. My wife came to find me and now she's gone for more doors.`,
two:[`noah> Can I do it?
ida> You did it last time.
noah> Last time I did it by accident.
ida> So you've had practice.`,
`felix> Is that one straight?
ida> It's straight.
felix> It's looking at me.
ida> They all look at you, Felix. You breathe on them.`,
`noah> What if we did them all the way to the river?
ida> We'd need two thousand doors.
noah> Do you know anyone with doors?
ida> Everyone I know has doors.
noah> So we just ask.`]},

/* ---------------------------------------------------------------- Rue Sainte-Thérèse: a rope at knee height */
tightrope:{cast:{luz:['woman',0xc8503a,0x26242b],arno:['man',0xf0e6d2,0x2a3552],bea:['casual',0x2f7f80,0x3a3a44,{s:0.68}]},
set(p){for(const s of [-1,1]){p.at(s*3.5,1.25);p.rod([-0.32*0,0,-0.34],[0,0.5,0],0.03,C.red,8);p.rod([0,0,0.34],[0,0.5,0],0.03,C.red,8);p.rod([s*0.7,0,0],[0,0.5,0],0.016,C.straw,6);p.sph(0,0.52,0,0.05,C.gold,10,8);p.box(s*0.72,0.05,0,0.16,0.1,0.16,C.iron);p.solid(0.2,0.7,0.5);}
  p.at(0,1.25);p.rod([-3.5,0.49,0],[3.5,0.49,0],0.017,C.straw,6);for(const u of [-2,0,2])p.shade(1.8,0.07,u,0);p.at(-4.7,0.7,0.3);p.stool(C.mus,0.5);
  p.part('pole',q=>{q.rod([-1.25,0,0],[1.25,0,0],0.016,C.wood,8);for(const s of [-1,1])q.sph(s*1.25,0,0,0.035,C.red,8,6);});p.at(4.9,0.6,-0.2);p.sign('learn to fall\nfree',0.62,0.42,{y:0.82,kind:1,ink:'#8a2f22'});p.pole(0.8,0.018);p.base(0.12);p.solid(0.2,0.2,0.8);},
tick(c,dt){const w=c.who;if(!w)return;c.wb+=dt;c.pole.ho&&(c.pole.ho.roll=sin(c.wb*2.1)*0.1*c.wob+sin(c.wb*5.3)*0.05*c.wob);},
*act(c){const {luz,arno,bea,pole}=c;c.wb=0;c.wob=1;arno.at(-3,2.3,'r','idle');luz.at(-4,1.3,'r');bea.at(-4.6,1.9,'r','watch');const T=[luz,bea];let k=0;
  while(!c.over){const a=T[k%2],o=T[(k+1)%2];k++;o.to(-4.7,1.9,'r','watch');yield a.to(-3.9,1.25,'r','idle');pole.hold(a,{f:0.2,y:0.62,free:1});c.who=a;c.wob=1;yield 0.6;a.slide(-3.35,1.25);yield a.climb(0.5,0.6,'up');a.act('idle');yield 0.8;arno.to(-2.9,2.2,'r','present');
    const falls=c.r()<0.6?c.r(-1.6,1.8):99;let u=-3.35;
    while(u<3.2){const n=Math.min(3.3,u+c.r(0.5,1.1));a.to(n,1.25,null,'idle',0.42);arno.to(n+0.3,2.15,null,'cartIdle',0.42);yield a;u=n;c.wob=c.r(0.6,2.4);yield c.r(0.4,1.1);if(u>falls)break;}
    if(u<3.2){c.wob=6;a.act('up');yield 0.9;yield a.climb(0,0.32);c.snd('thump',a,{made:1,vol:0.1,rate:1.2});a.act('squat');c.wob=1;yield 0.7;a.act('laugh');arno.act('clap');yield 1.8;arno.to(a.uv()[0]+0.7,2.2,a,'thumb');yield 2;}
    else{a.act('up');arno.act('clap');o.act('clap');yield 1.6;yield a.climb(0,0.5);a.act('bow');yield 1.8;}
    pole.hold(a,{f:0.2,y:0.62});yield a.to([[a.uv()[0],2.0],[-3.9,2.0]],'r','idle');pole.hold(arno,{f:0.2,y:0.62});arno.to(-3,2.4,'r','idle');yield arno;yield 0.8;}},
last:['arno','That is enough sky for one day. Coil the rope, please, with love.'],
say:`
arno> Knee height. Everybody laughs at knee height. Your legs don't know it's knee height, look at them.
arno> I walked between two church towers once, in Lisbon, in a wind. I was less frightened than I was at my daughter's school play.
arno> Look at the end of the rope and never at your feet. Your feet are fine. They've been doing this for years without you.
arno> The first lesson's falling. Nobody pays for the first lesson. That's why it's free.
arno> A queen's got her name on this lane and it's nine steps across. We take the long way and it's seven metres.
arno> I still wobble. The wobble's the walking. People think I got rid of it.
luz> I'm fifty three and I do taxes. On this I'm nobody's accountant.
luz> I fell off nineteen times on Monday and fourteen today. I put it in a spreadsheet.
luz> When I told my sister, she said why. So I thought about it for a week and I bought the shoes.
luz> In the middle it goes quiet for a second. No ground, no air, only you and a rope. I'd pay double for that second.
bea> I can do it backwards. I haven't yet, but I can.
bea> Do you want a go? You've got twice the feet, it's sort of cheating.
bea> He says breathe through your knees. I'm eight. I just do it.
bea> When I'm scared I say the days of the week in Spanish. By jueves I'm across.`,
two:[`luz> I'm going to fall.
arno> Yes.
luz> You're supposed to say no.
arno> I'm supposed to tell you the truth and stand close.`,
`bea> Were you ever famous?
arno> In one town. For one afternoon.
bea> What happened?
arno> It rained and everyone went in for lunch.
bea> That's still an afternoon.`,
`luz> How do I know when I'm ready for the high one?
arno> You'll stop asking me.
luz> Am I ready?
arno> There you go.`]},

/* ---------------------------------------------------------------- Rue Berri: the longest goodbye */
goodbye:{cast:{paul:['man',0x3a5a7a,0x3a3a44,{hat:'cap'}],nina:['woman',0xc8503a,0x2a2e3a]},
set(p){p.at(0,0);p.part('bag',q=>q.suitcase(C.brick),[0,0],{sh:[0.5,0.2]});p.part('bag2',q=>q.suitcase(C.teal,0.38,0.28,0.14),[0,0],{sh:[0.4,0.18]});p.part('hat',q=>{q.lathe([[0.001,0.1],[0.08,0.1],[0.1,0],[0.17,0],[0.17,0.012],[0.001,0.012]],0x6a4a34,16);});p.part('lunch',q=>{q.box(0,0,0,0.16,0.2,0.1,0xb98a55,0,0,0,0.006);q.box(0,0.115,0,0.16,0.04,0.02,0xb98a55);});p.part('keys',q=>{q.ring(0,0,0,0.04,0.007,C.gold,0,0,12,4);for(let i=0;i<3;i++)q.box((i-1)*0.022,-0.07,0,0.014,0.09,0.006,C.gold,0,0,(i-1)*0.25);});
  p.at(-2.8,0.9);p.bench(1.5,C.green);p.at(3.6,0.9);p.pole(2.35,0.035,C.iron);p.base(0.2);p.solid(0.3,0.3,2.3);p.sign('COACH\nsoon',0.5,0.42,{y:2.3,z:0.05,bg:'#2f5a7a',ink:'#f5f2ea',glow:0.5,kind:3});},
*act(c){const {paul,nina,bag,bag2,hat,lunch,keys}=c;nina.at(-0.4,2.4,'r');paul.at(0.35,2.4,'l');bag.set(0.9,2.75);const hug=function*(s){paul.act('dj');nina.act('dj');yield s;paul.act('idle');nina.act('idle');};const back=function*(u,run){yield paul.to(u,2.4,'r','idle',run||1.1,run?undefined:'walk');};
  while(!c.over){yield 1.5;nina.act('talk2');yield 2.5;paul.act('nod');yield 1;yield* hug(3);yield 0.6;
    const F=[['hat',hat],['lunch',lunch],['keys',keys]];
    for(let i=0;i<3;i++){const [n,o]=F[i];bag.hold(paul,{f:0,r:0.28,y:0.18,yaw:PI/2});yield paul.to(3+i*0.9,2.6,null,'idle',1);nina.act('wave');yield 1.3;paul.turn('l');yield 0.7;o.hold(nina,{f:0.3,r:0.05,y:0.85});nina.act('cartIdle');nina.say(['Your hat!','Your lunch!','Your keys, Paul!'][i]);yield 1.2;bag.set(3.3+i*0.9,2.6);yield paul.to(0.35,2.4,'l','cartIdle',2.6);yield 0.5;o.hold(paul,n==='hat'?{f:0,y:1.1}:{f:0.28,y:0.8});nina.act('laugh');yield 0.9;yield* hug(2.6);yield 0.4;o.hide();}
    /* the last time she goes after him */yield paul.to(5.6,2.6,null,'idle',1);bag.hold(paul,{f:0,r:0.28,y:0.18,yaw:PI/2});nina.act('hair');yield 1.6;yield paul.to(7.2,2.7,null,'idle',0.8);nina.act('idle');yield 1.2;bag2.hold(nina,{f:0,r:0.26,y:0.2,yaw:PI/2});yield nina.to(6.5,2.7,paul,'idle',2.4);paul.turn(nina);paul.act('up');yield 1.4;bag.set(7.4,2.1);bag2.set(6.2,2.1);yield* hug(3.5);nina.act('talk');yield 3;paul.act('laugh');yield 2;
    bag.hold(paul,{f:0,r:0.28,y:0.18,yaw:PI/2});bag2.hold(nina,{f:0,r:0.26,y:0.2,yaw:PI/2});paul.to(0.35,2.4,'l','idle',0.95);yield 0.5;yield nina.to(-0.4,2.4,'r','idle',0.95);yield paul;bag.set(0.9,2.75);bag2.hide();yield 2;}},
last:['nina','Go on, then. Ring me when you get to the corner.'],
say:`
nina> He's going to Trois-Rivières for two days. We've been saying goodbye since a quarter past one.
nina> He's forgotten his hat and his lunch. I put them behind my back. I'm a terrible person.
nina> Thirty one years. I still iron the shirt he leaves in. I want the train to know he's somebody's.
nina> The first coast to coast train left from the station up there in 1886. I bet half the platform had forgotten their sandwiches.
nina> When I was small I thought people who left turned into a dot. My father came back anyway. I've trusted dots since.
nina> All this water's only me checking that my eyes work.
nina> You lot do it best. Somebody goes to the shop for bread and you greet them like it's the end of a war.
paul> I've missed two coaches. There's one at four. I'll miss that beautifully.
paul> I know the hat's behind her back. I've known for thirty one years.
paul> It's a conference about drainpipes. I'm the keynote.
paul> You can love somebody and love your own chair by the window, and still hate getting in the coach.
paul> My mother told me never to leave a house angry. So I've got to be sure, haven't I? I have to go back and check.
paul> The bag's empty, if you want to know. I packed in the dark so I wouldn't wake her. There's one sock and a lemon.
paul> Every time I turn round she's a bit smaller, and I like her exactly the size she is up close.`,
two:[`nina> Have you got your ticket?
paul> Yes.
nina> Have you got your pills?
paul> Yes.
nina> Have you got to go?
paul> No.`,
`paul> I'll ring you when I get there.
nina> Ring me before.
paul> Before what?
nina> Before you get there. When you're nowhere yet. I like you then.`,
`nina> What'll you eat?
paul> There's a buffet.
nina> What'll you really eat?
paul> A buffet, thinking about your soup.`]},

/* ---------------------------------------------------------------- Côte de la Place D'Armes: up the hill with a cheese */
cheese:{cast:{gus:['man',0xf0e6d2,0x3a4a6a,{hat:'cap'}],flo:['woman',0x4a8a5a,0x3a3a44],ned:['casual',0xc8503a,0x2a2e3a,{s:0.7}]},
set(p,c){const g=u=>p.K.ground(...c.L.at(u,2.4));c.up=g(4.6)>g(-4.6)?1:-1;p.at(0,0);p.part('cheese',q=>{q.add(new q.T.CylinderGeometry(0.44,0.44,0.26,30).rotateX(PI/2),C.gold);q.add(new q.T.CylinderGeometry(0.445,0.445,0.2,30,1,true).rotateX(PI/2),C.red);for(const s of [-1,1]){for(const [x,y,r] of [[0.16,0.1,0.06],[-0.14,0.18,0.045],[-0.05,-0.18,0.07],[0.24,-0.12,0.04],[-0.27,-0.05,0.05]])q.add(new q.T.CircleGeometry(r,12),0xc9952c,q.M(x,y,s*0.1325,0,s<0?PI:0,0));}},[0,0],{sh:[0.5,0.9]});
  p.at(c.up*5,0.9);p.table(0.9,0.5,0.7,C.wood);p.sign('CHEESE\nany minute now',0.7,0.34,{y:0.66,z:0.27,ink:'#8a5a12'});p.at(c.up*5,0.9,0,0.7);p.box(0,0.01,0,0.36,0.02,0.24,C.oak);p.box(0.05,0.04,0.02,0.03,0.02,0.26,C.steel);p.at(-c.up*4.9,1.1,0.2);p.hay();p.solid(0.8,0.46,0.4);p.at(-c.up*4.4,1.6,1.1);p.hay();p.solid(0.8,0.46,0.4);},
*act(c){const {gus,flo,ned,cheese}=c,s=c.up,R=0.44,at=(u)=>{const x=u*s;cheese.set(x,2.5,R,0,0,-x/R);};gus.at(-3.6*s,2.5,s>0?'r':'l');at(-3.1);flo.at(-4.1*s,3.3,s>0?'r':'l','hips');ned.seatOn(-4.9*s,1.1,0.42,'o','sit');let n=c.n||0;
  while(!c.over){let u=-3.1;gus.act('cartPush');
    while(u<2.6){const t=u+c.r(0.7,1.3);yield gus.to((t-0.52)*s,2.5,null,'cartPush',0.45,'cartPush');u=t;yield c.r(0.2,0.7);}
    /* so nearly there: he lets go to wave */gus.act('hair');yield 1;gus.act('wave');gus.say(c.pick(['Nearly there!','I can see the bread from here!','This is the one!']));yield 0.9;c.fr=1;c.move(cheese,{u:-3.75*s,roll:3.75*s/R},2.5,{e:'in'});gus.act('up');c.snd('roll',cheese,{made:1,vol:0.16});yield 0.7;gus.to(-2.6*s,2.7,null,'hair',3);flo.to(-4.25*s,2.6,s>0?'r':'l','cartIdle',1.6);yield 1.85;c.snd('thump',cheese,{made:1,vol:0.16});flo.act('squat');c.n=n=n+1;ned.act('sitLaugh');yield gus;yield 0.8;flo.act('laugh');yield 1.4;ned.act('sitPoint');yield 1.4;ned.act('sit');flo.to(-4.1*s,3.3,s>0?'r':'l','hips');yield gus.to([[-2.7*s,3.3],[-4.3*s,3.0],[-4.25*s,2.5]],s>0?'r':'l','cartIdle');cheese.set(-3.75*s,2.5,R,0,0,3.75*s/R);yield 0.5;}
  yield 0.5;},
tick(c){if(c.follow)c.follow();if(c.gus.path.length&&c.gus.wk==='cartPush'){const [u]=c.gus.uv(),x=u+0.52*c.up;c.cheese.set(x,2.5,0.44,0,0,-x/0.44);}},
last:['gus','Right. We eat it at the bottom. It was always a bottom cheese.'],
say:`
gus> Forty one kilos. It's going to the top. It's had other ideas so far.
gus> Four metres to go and I always wave to somebody. I've got to stop being so friendly.
gus> There's a man in an old story who does this with a rock, forever. He hasn't got cheese at the end of it.
gus> It was a stream at the bottom of this slope and a church at the top. Everything heavy in this town has gone up here on somebody's shoulder.
gus> I had a van. The van's at the top. It's a long story and it's mostly the handbrake.
gus> Each time it rolls down I know the road a bit better. There's a bump by the drain. I say good morning to it.
flo> Somebody's got to catch. I've got the shoulders for it and I love him.
flo> We milk nineteen cows for that. They all have names. The cheese is called Denise.
flo> I told him, cut it in two and carry it up in two goes. He looked at me as if I'd said it about the baby.
flo> He'll get it there. He asked me out nine times, you know. I've seen this before.
ned> Fourteen. I'm counting. Today's record's sixteen.
ned> If it gets past Dad and past Mum it goes in the hay. If it gets past the hay it goes to the river. That's happened. We don't talk about it.
ned> It's only squashed on one side. That's the side for the family.
ned> You could stop it. You'd get cheese. I'd just think about it if I were you.`,
two:[`flo> Both hands this time.
gus> I had both hands.
flo> You had one hand and a wave.
gus> She waved first.`,
`ned> Dad? Why don't we live at the top?
gus> Your grandfather asked me that.
ned> And what did you tell him?
gus> I told him, hold this.`,
`flo> Take a breath.
gus> I'm fine.
flo> You're the colour of the wax.
gus> That's sunset, that is. That's the light on me.`]},

/* ---------------------------------------------------------------- Rue Saint-Amable: anybody can hang in a gallery */
frame:{cast:{otto:['suit',0x26242b,0x26242b,{hat:'beret'}],vera:['dress',0x2f7f80,0x2a2e3a],ben:['man',0xe07c34,0x3a4a6a],kiki:['casual',0xe59aa8,0x3a3a44,{s:0.7}]},
set(p){p.at(0,1.5);for(const s of [-1,1]){p.leg([s*0.5,0,0.02],[s*0.5,0.62,0],0.05,C.dark);p.leg([s*0.5,0,-0.36],[s*0.5,0.7,-0.02],0.034,C.dark);}
  const G=0xc9962e,g=0xf0cf6a;for(const s of [-1,1]){p.box(s*0.6,1.24,0,0.15,1.46,0.07,G,0,0,0,0.02);p.box(s*0.55,1.24,0.035,0.03,1.3,0.02,g);p.box(0,1.24+s*0.68,0,1.34,0.15,0.07,G,0,0,0,0.02);p.box(0,1.24+s*0.62,0.035,1.1,0.03,0.02,g);for(const t of [-1,1])p.sph(s*0.6,1.24+t*0.68,0.04,0.062,g,10,8);}for(const s of [-1,0,1])p.sph(s*0.3,1.95,0.04,0.035,g,8,6);p.solid(1.35,0.3,1.9);
  p.sign('WET PAINT',0.62,0.2,{y:0.46,z:0.03,name:'tag'});p.at(-1.55,1.3,0.25);p.stool(C.wood,0.5);p.at(-1.55,1.3,0.25,0.51);p.books(2);},
*act(c){const {otto,vera,ben,kiki}=c,Q=[vera,ben,kiki];otto.at(1.25,2.2,-0.5,'present');vera.at(-0.6,3.6,'i','browse');ben.at(0.2,4,'i','armsX');kiki.at(0.9,3.7,'i','watch');const POSE={vera:[['pose','Woman Who Left\nThe Stove On'],['call','She Knows\nWho It Is'],['yawn','Monday,\nin Oils']],ben:[['binoc','Admiral\nof Nothing'],['hang','Man Holding Up\nThe Ceiling'],['hair','He Said He\nHad The Keys']],kiki:[['up','Victory at\nBedtime'],['scratch','Who Ate It'],['bow','Portrait of\nThe Queen']]};let k=0;
  while(!c.over){const a=Q[k%3],[clip,t]=POSE[a.name][(k/3|0)%3],R=Q.filter(q=>q!==a);k++;otto.turn(a);otto.act('greet');yield 1.3;const h=a.kid?0.42:0;yield a.to([[-1.15,2.4],[-1.05,1.0],[0,0.95]],'o','idle');if(h)yield a.climb(h,0.4,'hop');otto.to(1.2,2.2,[0,1.5],'present');yield 0.6;c.tag.draw(t);a.act(clip);R.forEach((q,i)=>{q.to(i?0.55:-0.45,3.5+i*0.3,'i',c.pick(['browse','watch','armsX']));});yield 2.6;otto.turn('o');otto.act('talk2');yield 2.4;R[0].act('photo');yield 1.6;R.forEach(q=>q.act('clap'));otto.act('bow');yield 2;a.act('laugh');yield 1;if(h)yield a.climb(0,0.4);c.tag.draw('WET PAINT');a.to([[1.0,0.95],[1.9,1.3],[1.6,3.4],[0.9,3.9]],'i','watch');yield 2.4;otto.to(1.25,2.2,-0.5,'present');yield a;}},
end:null,
last:['otto','The museum is closing. Please take yourselves home carefully, you are originals.'],
say:`
otto> The frame was in a skip on this very lane. Empty. I thought, well, that's the frame done, now I only need the masterpiece.
otto> I give them a title and they stand up straighter. Look at that shoulder. She didn't have that shoulder when she arrived.
otto> Three seconds, please. That's all anybody spends on a painting. I've sat in museums and timed it.
otto> Artists have hung their pictures on this lane for longer than I've been alive. I can't draw a cup. So I hang people.
otto> You'd be called Portrait of Someone Who Has Never Once Lied. Go round the back, there's a step.
otto> A policeman stood in it on Sunday. He had such a gentle face, once somebody had put an edge round it.
vera> I was Woman Who Left The Stove On. I had. I had to run home.
vera> My mother never let anyone take her picture. I think about that when I'm behind there. I give it a little extra, for her.
vera> Everybody's fidgeting until the frame, and then they go quite still. As if they'd been asked a real question.
ben> I'm in the collection. Admiral of Nothing. I've rung my dad and told him.
ben> Nobody ever looked at me for three whole seconds before. You get to about two and you want to laugh, or the other thing.
ben> It's free. I've come back every day this week with a different jumper.
kiki> I need the box to stand on. I'm a small masterpiece.
kiki> Mine was Who Ate It. It was me. That's why it was good.
kiki> If you go in I'll clap really loud. I clap for everyone but I'll do you louder.`,
two:[`ben> What am I this time?
otto> Hold still. I'm waiting for it.
ben> My nose itches.
otto> Man Whose Nose Itches. Hold still. It's magnificent.`,
`vera> Do you ever get in it yourself?
otto> Somebody has to do the titles.
vera> I could do one.
otto> No, no.
vera> Man Who Gives Everyone Else A Turn.`,
`kiki> How much is this one?
otto> She's not for sale.
kiki> I've got four dollars.
otto> For the lady, or for the frame?
kiki> For an ice cream.`]},

/* ---------------------------------------------------------------- Ruelle Chagouamigon: a long canoe in a short lane */
canoe:{cast:{jo:['man',0xc8503a,0x4a4038,{hat:'cap'}],eli:['woman',0x4a8a5a,0x3a3a44],rae:['casual',0xe2a63c,0x2a2e3a,{s:0.7}]},
set(p){p.at(0,0);p.part('canoe',q=>{const P=[],n=16,m=8,L=1.95,b=t=>0.36*Math.pow(Math.max(0,1-t*t),0.55),h=t=>0.3+0.14*Math.pow(abs(t),4),k=(t,a)=>{const w=b(t),d=h(t);return [Math.sin(a)*w,(1-Math.pow(Math.max(0,cos(a)),0.8))*d,t*L];};for(let i=0;i<n;i++)for(let j=0;j<m;j++){const t0=i/n*2-1,t1=(i+1)/n*2-1,a0=-PI/2+j/m*PI,a1=-PI/2+(j+1)/m*PI,A=k(t0,a0),B=k(t0,a1),D=k(t1,a0),E=k(t1,a1);P.push(...A,...D,...B,...B,...D,...E,...A,...B,...D,...B,...E,...D);}
    const g=new q.T.BufferGeometry();const fl=[];for(let i=0;i<P.length;i+=3)fl.push(P[i],0.42-P[i+1],P[i+2]);g.setAttribute('position',new q.T.Float32BufferAttribute(fl,3));g.computeVertexNormals();q.add(g,0xb8713c);for(const t of [-0.45,0,0.45])q.box(0,0.115,t*L,b(t)*2,0.025,0.07,C.straw);for(const s of [-1,1]){const T=[];for(let i=0;i<=10;i++){const t=i/5-1,w=b(t);T.push([s*w,0.42-h(t)+0.005,t*L]);}q.tube(T,0.017,C.straw,5,30);}for(const t of [-0.72,0.72])for(const s of [-1,1])q.sph(s*b(t)*0.92,0.27,t*L,0.045,C.cream,8,6);},[0,6]);
  p.part('pad',q=>{q.rod([0,0,0],[0,1.05,0],0.017,C.wood,8);q.box(0,1.28,0,0.17,0.5,0.024,C.red,0,0,0,0.012);});},
*act(c){const {jo,eli,rae,canoe,pad}=c;const v0=c.e.d*0.24,v1=c.e.d*0.76,m=(v0+v1)/2;jo.at(0,m+1.1,'o');eli.at(0,m-1.1,'o');canoe.pair(jo,eli,1.36);rae.at(0.75,m+2.4,'i','idle');pad.hold(rae,{f:0.12,r:0.2,y:0.05,k:0.75});let s=1;
  while(!c.over){const a=s>0?jo:eli,b=s>0?eli:jo,e=s>0?v1:v0;rae.to(0.8,e-s*2.4,[0,m],'point',1.2);a.to(0,e+s*0.5,null,'idle',0.7);yield b.to(0,e-s*1.7,null,'idle',0.7);yield 0.9;
    /* the turn: it is longer than the lane is wide */for(let i=0;i<2;i++){const q=i?-1:1;yield a.to(q*0.95,e+s*0.3,b,'idle',0.5);c.snd('thump',a,{made:1,vol:0.13,rate:1.4});a.act('shrug');b.act('hair');rae.act('laugh');yield 1.7;yield a.to(0,e+s*0.5,null,'idle',0.5);}
    rae.act('mapPt');yield 1.8;b.turn(s>0?'i':'o');a.turn(s>0?'i':'o');yield 1.2;s=-s;yield 0.3;}},
last:['eli','Fine. We put it down, we have a coffee, and we call it a bench.'],
say:`
jo> It's four metres long. The lane isn't. We found that out going in.
jo> All we want is the river. It's two hundred metres that way. You can smell it. The canoe can smell it.
jo> This lane's named after a bay on Lake Superior. Men went there from here in one of these, and came back a year later with furs. We can't get past the bins.
jo> With this on your head you can't see a thing but your own two feet. I've got to know them. They're not bad feet.
jo> My uncle built it in his living room. He had to take out a window. We should've asked him for the window.
eli> He's the front and I'm the back. We swap when we argue. We've swapped eleven times.
eli> A portage, that's what you call it. You carry the boat so that later on the boat can carry you. I like that deal.
eli> The old paddlers carried two packs each, over rocks, singing. Jo's got a blister from the subway.
eli> I can hear the whole street in here. It's like living in a guitar.
eli> We've been married three weeks. This was his idea for the honeymoon. I'd do it again.
rae> I'm navigation. They don't listen to navigation.
rae> Left. No, your other left. I say it about four hundred times a day.
rae> I'm allowed to hold the paddle because I'm the only one with free hands.
rae> If you go under it, it's like a whale. Go on. They won't even know.`,
two:[`eli> Is that the wall?
jo> That's the wall.
eli> Is that the wall again?
jo> It's the same wall. We're getting to know each other.`,
`rae> You could just tip it up on its end.
jo> We'd thought of that.
rae> Had you?
jo> No.`,
`jo> When we get there, where do you want to go?
eli> Round the first bend.
jo> And then?
eli> Then the next one. I haven't got further than that.
jo> That's all right. That's all of it, isn't it?`]},
};
