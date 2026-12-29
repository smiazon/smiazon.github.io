// js/scenes/f.js: ten scenes of js/scenes.js (index.js says where)
import {C} from './kit.js';
const PI=Math.PI,TAU=PI*2,abs=Math.abs,sin=Math.sin,cos=Math.cos;
/* a shirt cut from cloth, hanging from its shoulders at 0 */
const shirt=(p,col,w=0.5,h=0.55)=>p.cut([[-w*0.16,0],[-w*0.5,-0.02],[-w*0.78,-h*0.34],[-w*0.58,-h*0.46],[-w*0.42,-h*0.3],[-w*0.42,-h],[w*0.42,-h],[w*0.42,-h*0.3],[w*0.58,-h*0.46],[w*0.78,-h*0.34],[w*0.5,-0.02],[w*0.16,0],[0,-0.05]],col,0.02);
export default {

/* ---------------------------------------------------------------- Rue Saint-Jean: badminton over the washing */
badminton:{cast:{ana:['casual',0xe07c34,0x3a3a44],tomo:['man',0x3a66a4,0x2a2e3a],oma:['woman',0x74385a,0x3a3a44,{n:9611}]},
set(p){for(const [u,v] of [[-0.8,0.7],[0.8,4.3]]){p.at(u,v);p.pole(2.25,0.035);p.base(0.17);p.box(0,2.12,0,0.42,0.05,0.05,C.wood,0,-0.42+PI/2,0,0.008);p.solid(0.22,0.22,2);}p.at(-1.6,0.95,0.3);p.crate(0.46,0.3,0.34,C.straw);p.solid(0.46,0.34,0.4);p.at(-1.6,0.95,0.3,0.24);p.box(0.05,0.08,0,0.3,0.12,0.24,C.pink,0,0.3,0.1,0.05);p.box(-0.09,0.1,0.02,0.2,0.1,0.2,C.white,0,-0.2,0.1,0.04);p.at(3.9,0.9,-0.4);p.bench(1,C.wood);
  p.at(0,0);p.part('rope',q=>q.cord(0.009,C.cream));const T=[[C.white,'s'],[C.red,'o'],[C.sky,'s'],[C.mus,'d'],[C.pink,'s'],[C.moss,'o']];p.parts('wash',6,(q,i)=>{const [col,k]=T[i];if(k==='s')shirt(q,col,0.52,0.62);else if(k==='o'){for(const s of [-1,1])q.cut([[s*0.07-0.05,0],[s*0.07+0.05,0],[s*0.07+0.05,-0.24],[s*0.07+0.15,-0.31],[s*0.07+0.12,-0.38],[s*0.07-0.04,-0.33],[s*0.07-0.05,-0.26]],col,0.018);}else q.cut([[-0.12,0],[0.12,0],[0.13,-0.24],[0.3,-0.8],[-0.3,-0.8],[-0.13,-0.24]],col,0.02);for(const s of [-1,1])q.box(s*0.09,0.01,0,0.018,0.07,0.03,C.oak);});p.parts('rac',2,(q,i)=>{q.rod([0,-0.1,0],[0,0.22,0],0.011,C.dark);q.ring(0,0.34,0,0.12,0.01,i?C.teal:C.red,0,0,18,5);for(let k=-2;k<3;k++){q.rod([k*0.04,0.24,0],[k*0.04,0.44,0],0.002,C.white,3);q.rod([-0.1,0.34+k*0.04,0],[0.1,0.34+k*0.04,0],0.002,C.white,3);}});p.part('bird',q=>{q.sph(0,-0.03,0,0.028,C.red,8,6);q.lathe([[0.02,-0.02],[0.05,0.07],[0.046,0.07],[0.014,-0.015]],C.white,10);});},
tick(c){const t=c.t,W=(u,v,h)=>{const [x,z]=c.L.at(u,v);return [x,c.gnd(u,v)+h,z];};c.rope.between(W(-0.8,0.7,2.12),W(0.8,4.3,2.12));c.wash.forEach((q,i)=>{const f=(i+0.75)/6.4;q.set(-0.8+1.6*f,0.7+3.6*f,2.08,PI/2-0.418,(q.hit||0)*0.6*Math.cos(t*9)+0.09*sin(t*1.3+i*0.7),0);if(q.hit)q.hit=Math.max(0,q.hit-0.016);});},
*act(c){const {ana,tomo,oma,wash,rac,bird}=c;ana.at(-2.9,2.6,'r','idle');tomo.at(2.9,2.6,'l','idle');oma.at(-1.0,1.6,[0,2.5],'idle');const RC=()=>{rac[0].hold(ana,{f:0.28,r:0.16,y:0.95,pitch:0.5});rac[1].hold(tomo,{f:0.28,r:0.16,y:0.95,pitch:0.5});};RC();let k=0;
  while(!c.over){k++;let a=k%2?ana:tomo,b=k%2?tomo:ana;bird.hold(a,{f:0.35,y:1.0});a.act('present');yield 1.2;const n=3+((k*5)%4);for(let i=0;i<n;i++){const s=a===ana?0:1,last=i===n-1;a.act('throw');rac[s].hold(a,{f:0.3,r:0.12,y:1.35,pitch:-0.2});bird.a=null;const [u,v]=a.uv(),du=b===tomo?2.55:-2.55,dv=2.6+c.r(-0.9,0.9);bird.set(u+(s?-0.3:0.3),v,1.5,0,PI);c.snd('flick',bird,{made:1,vol:0.09,range:14});
      if(last&&k%2===0){/* into the washing it goes */const q=wash[2+(k%3)];yield c.move(bird,{u:q.u,v:q.v,h:1.75},0.55,{arc:0.5});q.hit=1;bird.hide();yield 0.6;a.act('hair');b.act('hips');yield 0.8;ana.to(-0.75,3.0,q,'look',1.5);tomo.to(1.05,1.9,q,'look',1.5);yield [ana,tomo];ana.act('scratch');yield 1;/* it is in the pocket of a shirt, and there is somebody who owns the shirt */yield oma.to([[-1.5,2.6],[q.u-0.75,q.v+0.2]],q,'present',1.2);yield 0.9;bird.hold(oma,{f:0.3,y:1.0});q.hit=0.4;oma.act('cartIdle');yield 0.9;oma.turn(ana);oma.act('point');yield 1.6;ana.act('bow');tomo.act('shrug');yield 1.3;const w=k%4?tomo:ana;oma.turn(w);oma.act('throw');bird.hold(w,{f:0.3,y:1.0});yield 0.8;oma.act('laugh');ana.to(-2.9,2.6,'r','idle',1.3);tomo.to(2.9,2.6,'l','idle',1.3);yield [ana,tomo];yield oma.to([[-1.5,2.8],[-1.0,1.6]],[0,2.5],'idle',1.1);}
      else{const T=0.85;const m=c.move(bird,{u:du,v:dv,h:last?0.05:1.45,pitch:last?PI:PI},T,{arc:last?1.4:1.3,e:'l'});b.to(b===tomo?2.85:-2.85,dv,b===tomo?'l':'r','idle',2.4);rac[s].hold(a,{f:0.28,r:0.16,y:0.95,pitch:0.5});a.act('idle');yield m;if(last){b.act('squat');yield 0.5;b.act('hair');a.act('up');yield 1.4;if(c.miko(du,dv,1.4)){b.say('Your point, I think. She has better knees than both of us.');yield 1.5;}yield b.to(du+(b===tomo?0.35:-0.35),dv,bird,'pat',1.5);yield 0.6;bird.hold(b,{f:0.3,y:0.9});b.act('laugh');yield 1;}
        const q=a;a=b;b=q;}}
    RC();ana.to(-2.9,2.6,'r','idle');tomo.to(2.9,2.6,'l','idle');oma.act(k%3?'mapH':'watch');yield 1.4;if(k%3===1){/* she takes her washing's side */yield oma.to(-1.5,1.35,[-1.6,0.95],'pat');yield 0.9;yield oma.to(-1.05,1.7,wash[1],'up');yield 1.2;wash[1].hit=0.3;oma.act('hips');yield 0.8;}}},
last:['oma','It is dry. The net is going in the drawer. Same time on Thursday, bring your own socks.'],
say:`
ana> We used to have a net. Then we found out that Oma's got a washing line and a sense of humour.
ana> If it hits a sock you play on. If it hits the blouse you say sorry to the blouse.
ana> I moved here in January and I didn't know a soul. I hit one over the line by accident and he hit it back. That was that.
ana> It's so light. You can hit it as hard as you like and it still makes up its own mind.
tomo> I'm losing nineteen to four, and I'd like it to go on until it's dark.
tomo> You can't see her face behind the shirts. You just see her feet, and you've got to guess.
tomo> I had a bad back for two years and I got careful about everything. You know what's good for it? Forgetting.
tomo> Saint-Jean, Saint-Nicolas, Saint-Alexis. All these saints round here and none of them'll help my backhand.
oma> They asked if they could use my line. I said, on condition that I'm the referee.
oma> That's my late husband's shirt. It hasn't been worn for six years. It's stopped four good shots this week and I think he'd be delighted.
oma> Pegs in your mouth, sun on your neck. I've had holidays that were worse.
oma> People buy machines for this. The machine can't tell you what the wind's up to.
oma> You didn't run off with my sock, did you? Last year there was a terrier. We don't speak of him.
oma> I give a point for a good laugh. It's in no rule book. It ought to be.`,
two:[`ana> In!
tomo> Out!
ana> Oma?
oma> It's in the pillowcase. Nobody move.`,
`tomo> What's the score?
oma> You're behind and you're enjoying it.
tomo> But in numbers.
oma> Those were numbers.`,
`oma> Mind the blouse.
ana> Is it a special one?
oma> I was married in it. Hit it if you must, but hit it nicely.`]},

/* ---------------------------------------------------------------- Rue du Saint-Sacrement: just one more on the top */
parcels:{cast:{zed:['worker',0xe2a63c,0x3a3a44,{n:3434,hat:'cap'}],flo:['business',0x2f7f80,0x2a2e3a],mimi:['casual',0xc8503a,0x3a4a6a,{s:0.6}]},
set(p){p.at(4.0,1.1,-0.15);p.table(1.3,0.6,0.74,C.oak);p.at(4.0,1.1,-0.15,0.74);p.box(-0.42,0.02,0.06,0.2,0.03,0.27,C.white);p.rod([-0.36,0.04,0.16],[-0.24,0.05,0.02],0.007,C.blue);p.at(4.0,1.1,-0.15);p.sign('SIGN HERE',0.44,0.2,{y:0.62,z:0.31});p.at(-4.0,1.5,PI/2);/* the hand cart */p.box(0,0.3,0,0.7,0.06,1.2,C.green,0,0,0,0.01);for(const s of [-1,1]){p.wheel(s*0.4,0.24,0,0.24,C.black,C.cream,PI/2,8);p.rod([s*0.28,0.32,-0.58],[s*0.28,0.85,-0.95],0.018,C.green);}p.rod([-0.3,0.85,-0.95],[0.3,0.85,-0.95],0.02,C.dark);p.leg([0,0.3,0.52],[0,0,0.52],0.04,C.dark);p.solid(0.85,1.3,0.9);p.at(-4.05,1.5,0.1,0.33);p.carton(0.55,0.28,0.4);p.at(-3.95,1.5,-0.1,0.61);p.carton(0.34,0.2,0.3,0xb98a5a);p.at(-4.45,1.5,0,0.33);p.carton(0.28,0.42,0.3,0xd2a878);
  p.at(0,0);const W=[[0.56,0.2,0.4],[0.44,0.24,0.36],[0.5,0.16,0.34],[0.34,0.24,0.3],[0.4,0.14,0.3],[0.24,0.2,0.24],[0.3,0.08,0.22]];p.parts('bx',7,(q,i)=>{const [w,h,d]=W[i],col=[0xc79a66,C.red,0xd2a878,C.teal,0xb98a5a,C.mus,C.pink][i];q.box(0,h/2,0,w,h,d,col,0,0,0,0.008);q.box(0,h/2,0,0.045,h+0.006,d+0.006,i%2?C.cream:0xe5cfa0);q.box(0,h/2,0,w+0.006,h+0.006,0.045,i%2?C.cream:0xe5cfa0);if(i%2)for(const s of [-1,1])q.ring(s*0.045,h+0.03,0,0.036,0.01,C.cream,0.2,0,10,5);});p.part('env',q=>{q.box(0,0.005,0,0.22,0.01,0.15,C.white);q.box(0.075,0.011,-0.045,0.035,0.002,0.04,C.red);});},
*act(c){const {zed,flo,mimi,bx,env}=c;const H=[0.2,0.24,0.16,0.24,0.14,0.2,0.08];c.swy=0.02;c.carry=0;zed.at(-3.1,1.9,'l','idle');flo.at(4.0,0.45,'o','idle');mimi.at(1.7,3.1,'l','watch');bx.forEach(q=>q.hide());env.hide();let k=0;
  c.par(function*(){while(true){if(c.carry){let y=0.72;for(let i=0;i<7;i++){const w=c.swy*(i+0.4)*sin(c.t*2.6+i*0.25),b=bx[i];b.hold(zed,{f:0.38+0.4*w*0.3,r:w*0.55,y,roll:-w*0.35,yaw:0.12*sin(i*2.1)});y+=H[i]/1.0;}if(c.top)env.hold(zed,{f:0.4,r:c.swy*3.8*sin(c.t*2.6+1.7),y:y+0.01});}yield 0;yield 0.02;}});
  const fallen=()=>bx.map((b,i)=>[0.1+0.45*(i%4)-0.35*(i>3?1:0),1.9+0.55*((i*2)%3)+0.15*i,i]);
  while(!c.over){k++;c.top=0;c.swy=0.012;zed.act('scoop');yield 1;c.carry=1;zed.act('cartPush');yield 0.6;const walk=function*(to,sp){const [u0]=zed.uv();let u=u0;while(u<to){const v=sp*(0.75+0.25*sin(c.t*2));u=Math.min(to,u+v*0.04);zed.slide(u,2.0+0.18*sin(u*2.2));zed.yaw=c.yaw+PI/2+0.15*cos(u*2.2);zed.act('cartPush');c.swy=0.012+0.05*Math.min(1,(u+3.1)/4.5);yield 0.04;}};
    yield* walk(1.0,0.75);zed.act('cartIdle');mimi.act('look');yield 0.7;
    if(k%3){/* here you are, this one is yours as well */yield mimi.to(1.75,2.05,zed,'up',1.2);env.hold(mimi,{f:0.25,y:1.1});yield 0.8;env.a=null;yield c.move(env,{u:1.35,v:1.95,h:2.02},0.5,{arc:0.1});c.top=1;flo.act('up');mimi.act('clap');const s0=c.swy;for(let i=0;i<18;i++){c.swy=s0+i*0.008;yield 0.07;}c.carry=0;c.top=0;/* and down it all comes */bx.forEach((b,i)=>{b.a=null;const [u,v]=fallen()[i];c.move(b,{u,v,h:0,yaw:i*1.1,pitch:0,roll:(i%3===2?PI/2:0)},0.45+0.05*i,{arc:0.15+0.05*i,e:'in'});});env.a=null;c.move(env,{u:0.9,v:3.2,h:0.02,yaw:1},1.5,{arc:0.4});yield 0.4;c.snd('thump',bx[0],{made:1,vol:0.13});yield 0.25;c.snd('clack',bx[4],{vol:0.07,rate:0.8});zed.act('hang');yield 1;mimi.act('hair');zed.act('hips');yield 1.4;zed.act('laugh');mimi.act('laugh');flo.to([[3.0,1.2],[1.5,1.5]],bx[1],'hair',1.4);yield flo;
      /* everybody picks up */for(let i=0;i<7;i++){const a=[zed,flo,mimi][i%3],b=bx[i];yield a.to(b.u+(i%3===1?0.3:i%3===2?0.35:-0.35),b.v+0.25,b,'pat',1.7);yield 0.25;b.hold(a,{f:0.3,y:a.kid?0.55:0.7});a.act('cartIdle');yield 0.15;yield a.to(-0.2+0.2*(i%2),i%2?2.75:2.7,[-0.1,2.0],'cartPush',1.8);let y=0;for(let j=0;j<i;j++)y+=H[j];b.set(-0.1,2.0,y,0.12*sin(i*2.1),0,0);c.snd('clack',b,{vol:0.04,rate:1.3});}
      zed.to([[-0.7,2.6],[-0.65,2.0]],'r','scoop',1.4);yield zed;yield 0.7;env.hold(mimi,{f:0.25,y:0.7});flo.to([[1.6,1.5],[3.1,0.8],[4.0,0.45]],'o','watch',1.5);mimi.to(1.9,3.0,'l','watch');c.swy=0.01;zed.slide(-0.48,2.0);zed.face=null;zed.yaw=c.yaw+PI/2;c.carry=1;zed.act('cartIdle');yield 1.2;}
    yield* walk(3.1,0.7);zed.act('cartIdle');yield 0.4;zed.turn([4,1.1]);yield 0.4;c.carry=0;let y=0.74;for(let i=0;i<7;i++){bx[i].a=null;c.move(bx[i],{u:4.15,v:1.1,h:y,yaw:0.12*sin(i*2.1),pitch:0,roll:0},0.5);y+=H[i];}yield 0.6;c.snd('thump',bx[0],{made:1,vol:0.07});zed.act('up');flo.act('clap');mimi.act('hop');yield 1.8;zed.act('point');flo.act('sketch');yield 1.8;flo.act('look');yield 0.9;/* the wrong door */flo.act('hair');yield 0.9;flo.act('shrug');zed.act('look');yield 1.5;zed.act('hang');yield 1.2;zed.act('laugh');yield 1;c.swy=0.012;c.carry=1;zed.act('cartIdle');yield 0.6;{let u=3.1;zed.face=null;while(u>-3.05){u-=0.045;zed.slide(u,2.0+0.18*sin(u*2.2));zed.yaw=c.yaw-PI/2;zed.act('cartPush');c.swy=0.02+0.012*sin(u);yield 0.04;}}zed.act('scoop');yield 0.6;c.carry=0;bx.forEach(b=>b.hide());env.hide();mimi.to(1.7,3.1,'l','watch');yield 1.4;}},
last:['zed','That is me done. If anything turns up tomorrow it was always going to be tomorrow.'],
say:`
zed> Seven boxes, one trip. I've got a system. The system is hope.
zed> The trick's to walk like you're carrying soup. And don't look at the top.
zed> I know everybody's name on this street and what they're waiting for. The man at number nine gets a puzzle every month. He waves from the window like it's a boat coming in.
zed> There's always one more. That's what nobody tells you about boxes. Or about years.
zed> Best thing I ever carried was a wedding dress. I held it out in front of me all the way up, like it was asleep.
flo> I say, make two trips. He looks at me as if I'd asked him to give up music.
flo> You sign with your finger, it looks like a spider, and they say thank you, Madame. My whole name, gone.
flo> I only work here. But I like the bit when the door opens and it might be anything.
flo> None of it's for us. It never is. We've got to know him very well.
mimi> I put the letter on. It was only a letter!
mimi> It was me. I did it. I say it first so that nobody has to look for who it was.
mimi> When I'm big I'm going to carry eight.
mimi> There's something alive in the red one. Zed says it's a clock.
flo> The processions used to stop on this street, years ago, carrying something precious very slowly. That's how it got its name. I think about that when I see him come round the corner.`,
two:[`flo> Two trips, Zed.
zed> Two trips is for people who've got doubts.
flo> And what's that on the ground?
zed> Doubts.`,
`mimi> Can I put one on?
zed> No.
mimi> A little one?
zed> How little?`,
`zed> Is this number eleven?
flo> It's seventeen.
zed> Since when?
flo> Since the building.`]},

/* ---------------------------------------------------------------- Rue Saint-Nicolas: the school for helpers in red */
santas:{cast:{prof:['suit',0x4a8a5a,0x2a2e3a,{n:2512}],red1:['man',0xc8302a,0xb02820,{hat:'tuque',dress:fl=>{if(fl.hp)fl.hp=[fl.hp[0],0xc8302a,0xf5f2ea];}}],red2:['casual',0xc8302a,0xb02820,{hat:'tuque',dress:fl=>{if(fl.hp)fl.hp=[fl.hp[0],0xc8302a,0xf5f2ea];}}],red3:['man',0xc8302a,0xb02820,{hat:'tuque',dress:fl=>{if(fl.hp)fl.hp=[fl.hp[0],0xc8302a,0xf5f2ea];},s:0.92}]},
set(p){p.at(-3.6,0.9,0.35);/* a blackboard */p.box(0,1.1,0,1.1,0.8,0.03,0x2e4038);for(const s of [-1,1]){p.box(s*0.57,1.1,0,0.05,0.88,0.05,C.wood);p.leg([s*0.5,1.5,-0.02],[s*0.55,0,0.1],0.035,C.wood);}p.box(0,1.52,0,1.2,0.05,0.05,C.wood);p.box(0,0.68,0.02,1.2,0.05,0.07,C.wood);p.leg([0,1.45,-0.03],[0,0,-0.5],0.035,C.wood);p.sign('1. Ho\n2. Ho\n3. Ho',0.8,0.66,{y:1.43,z:0.022,ink:'#f4f1e8',bg:'#2e4038'});p.solid(1.2,0.6,1.5);
  p.at(3.3,1.1);/* a practice chimney of cardboard bricks, and a hole that is a bit small */const B=(x,z,w,d)=>{for(let j=0;j<6;j++)for(let i=0;i<Math.round(w/0.24);i++)p.box(x-w/2+0.12+i*0.24+(j%2?0.04:-0.04),0.09+j*0.17,z,0.225,0.155,d,[C.brick,0xb5654b,0x9c5340][(i+j*2)%3],0,0,0,0.01);};B(0,0.42,0.96,0.1);B(0,-0.42,0.96,0.1);for(const s of [-1,1])for(let j=0;j<6;j++)for(let i=0;i<3;i++)p.box(s*0.43,0.09+j*0.17,-0.26+i*0.26+(j%2?0.03:-0.03),0.1,0.155,0.24,[C.brick,0xb5654b,0x9c5340][(i+j)%3],0,0,0,0.01);for(const s of [-1,1]){p.box(0,1.06,s*0.43,1.08,0.07,0.17,C.cream);p.box(s*0.45,1.06,0,0.17,0.07,1.02,C.cream);}p.solid(1.0,1.0,1.1);p.at(2.35,1.35,0.2);p.box(0,0.14,0,0.4,0.28,0.4,C.wood);p.box(0,0.29,0,0.44,0.03,0.44,C.oak);p.solid(0.44,0.44,0.3);
  p.at(0,0);p.parts('brd',3,q=>{for(const [x,y,r] of [[0,0,0.085],[-0.085,0.035,0.065],[0.085,0.035,0.065],[-0.045,-0.07,0.07],[0.045,-0.07,0.07],[0,-0.13,0.06],[-0.135,0.09,0.045],[0.135,0.09,0.045]])q.sph(x,y,0,r,C.white,9,7);});p.part('sak',q=>{q.sack(C.red,1.15);q.box(0.06,0.5,0.03,0.12,0.12,0.12,C.mus,0,0.4,0.2);q.box(-0.05,0.49,-0.02,0.1,0.14,0.1,C.teal,0,0.1,-0.2);});p.part('board',q=>{q.box(0,0,0,0.24,0.32,0.012,C.oak);q.box(0,-0.01,0.008,0.2,0.26,0.004,C.white);});},
tick(c){const R=[c.red1,c.red2,c.red3];R.forEach((a,i)=>c.brd[i].hold(a,{f:0.2,y:1.18+(a.k==='hop'?0.04*abs(sin(c.t*8)):0)}));c.board.hold(c.prof,{f:0.25,r:0.08,y:1.02,pitch:-0.5});},
*act(c){const {prof,red1,red2,red3,sak}=c;const R=[red1,red2,red3],U=[-1.5,-0.3,0.9];prof.at(-2.5,1.7,'r','mapH');R.forEach((a,i)=>a.at(U[i],1.9,'o','idle'));sak.set(1.75,2.6,0,0.4);let k=0;
  while(!c.over){k++;/* lesson one: from the belly */prof.turn(red2);prof.act('present');yield 1.4;for(const a of R){prof.turn(a);a.act('laugh');yield a===red2?1.2:1.7;if(a===red2){prof.act('hair');yield 0.8;a.act('up');a.act('laugh');yield 1.4;}}R.forEach(a=>a.act('laugh'));prof.act('clap');yield 2.2;
    /* lesson two: the sack, with your knees */prof.act('point');R.forEach(a=>a.act('watch'));const a=R[k%3];yield a.to(1.6,2.95,sak,'scoop',1);yield 1;sak.hold(a,{f:-0.26,y:0.62});a.act('hang');yield 0.7;yield a.to(-0.4,3.1,'l','idle',0.8);a.act('hop');yield 1;sak.a=null;c.move(sak,{u:0.2,v:3.0,h:0},0.4,{arc:0.2});c.snd('thump',sak,{made:1,vol:0.09});a.act('hair');yield 1.2;
    /* lesson three: down you go */prof.to(1.4,1.9,[3.3,1.1],'point',1.2);R.forEach((b,i)=>b!==a&&b.to([0.2,0.9,1.5][i],2.9+0.15*i,[3.3,1.1],'watch',1));yield a.to([[1.7,2.7],[2.35,1.95]],[3.3,1.1],'look',1);a.slide(2.35,1.38);yield a.climb(0.3,0.3);yield 0.7;a.act('up');yield 0.8;a.slide(3.3,1.1);a.turn('o');a.h=1.15;yield a.climb(k%2?0.55:0.1,0.8);
    if(k%2){/* stuck, as it does happen */a.act('hang');yield 0.9;a.act('up');yield 0.8;prof.act('hips');yield 1;const [x,y]=R.filter(b=>b!==a);x.to(3.0,2.05,a,'dj',1.4);y.to(3.75,2.05,a,'dj',1.4);yield [x,y];for(let i=0;i<4;i++){a.h=0.55+0.08*(i%2);x.act(i%2?'dj':'cartPush');y.act(i%2?'dj':'cartPush');yield 0.4;}yield a.climb(1.2,0.25);a.act('hop');a.slide(3.3,2.6);yield a.climb(0,0.35);x.act('laugh');y.act('up');a.act('laugh');yield 2;}
    else{a.act('up');prof.act('clap');R.forEach(b=>b!==a&&b.act('clap'));yield 1.8;yield a.climb(1.2,0.6);a.slide(3.3,2.3);yield a.climb(0,0.4);a.act('bow');yield 1.4;}
    prof.to([[-1.0,2.3],[-2.5,1.7]],'r','mapH');R.forEach((b,i)=>b.to(U[i],1.9,'o','idle'));c.par(function*(){yield c.move(sak,{u:1.75,v:2.6},1.2);});yield [...R,prof];yield 0.8;}},
last:['prof','Class dismissed. Beards in the box. If a child asks, you are on your way to a barbecue.'],
say:`
prof> He can't be in every shop at once, so he's got us. We train the ones who sit in for him.
prof> From the belly. Anyone can laugh from the neck. Dentists laugh from the neck.
prof> I failed one last year for looking at his watch. That's all a child remembers.
prof> The carpenter Nicolas Godé may be the Nicolas in the street's name. My students are asked not to bring it up.
prof> The hardest thing we teach is what to say when a kid asks for something that can't be wrapped. You sit there. You say, I heard you.
red1> I used to do tax. This is the same, really, you've got a list and you check it twice.
red1> I got stuck in the chimney on Tuesday. They brought me lunch.
red1> The beard itches, and I wouldn't take it off for money. People smile at me before I've done anything.
red2> My laugh's too high, she says. She says I sound like a kettle that's had good news.
red2> Practise with me. Ho. That was a good one. You've got the chest for it.
red2> Where's the deer in this job? How do you feel about antlers? All right. I only asked.
red3> I'm small for it. I said so at the interview. They said, so are the chimneys.
red3> My little one's in hospital this winter. I wanted to be good at this by December.
red3> You bend at the knees and you think of the last house on the round. That's how you lift it.`,
two:[`prof> Ho.
red1> Ho.
prof> Bigger.
red1> I had soup. There's no room.`,
`red2> What if they pull the beard?
prof> Say ouch.
red2> And if it comes off?
prof> Say it grows back by Friday.`,
`red3> Is my hat straight?
red1> No.
red3> Good.`]},

/* ---------------------------------------------------------------- Rue Saint-Éloi: a small forge in the street */
forge:{cast:{elo:['worker',0x5f4a3a,0x2a2e3a,{n:1201}],nan:['casual',0xc8503a,0x3a3a44,{s:0.8}],wim:['casual',0x8fbbd4,0x3a3a44]},
set(p){p.at(-1.7,1.2);/* the hearth on legs, a hood over it */p.box(0,0.62,0,0.95,0.16,0.7,C.iron,0,0,0,0.02);for(const x of [-1,1])for(const z of [-1,1])p.leg([x*0.4,0.56,z*0.28],[x*0.44,0,z*0.32],0.05,C.iron);for(let i=0;i<16;i++)p.sph(-0.3+0.2*(i%4)+0.03*(i%3),0.72,-0.2+0.13*((i/4)|0),0.05,i%3?C.black:C.iron,6,5);p.e=2.2;for(let i=0;i<7;i++)p.sph(-0.14+0.13*(i%3),0.745,-0.1+0.1*((i/3)|0),0.04,i%2?0xff8a3a:0xffb04a,6,5);p.e=0;p.lathe([[0.42,0],[0.13,0.45],[0.12,1.0],[0.1,1.0],[0.11,0.44],[0.4,0]],C.iron,14,p.M(0,1.25,-0.1));for(const s of [-1,1])p.rod([s*0.4,0.68,-0.3],[s*0.34,1.3,-0.25],0.02,C.iron);p.solid(1.0,0.75,1.4);
  p.at(0.3,1.6);/* the anvil on its block */p.cyl(0,0,0,0.24,0.46,C.oak,14,0.22);for(const y of [0.1,0.36])p.ring(0,y,0,0.24,0.014,C.iron,PI/2,0,18,4);p.box(0,0.5,0,0.3,0.08,0.2,C.steel);p.box(0,0.59,0,0.16,0.12,0.13,C.steel);p.box(0.03,0.69,0,0.44,0.09,0.17,C.steel,0,0,0,0.012);p.add(new p.T.ConeGeometry(0.075,0.3,10).rotateZ(PI/2),C.steel,p.M(-0.33,0.695,0));p.solid(0.55,0.42,0.75);p.at(1.4,1.15);p.bucket(C.wood,0x5f8fa8,0.42);p.solid(0.32,0.32,0.42);p.at(-3.0,0.85,0.3);for(const s of [-1,1])p.leg([s*0.34,1.35,0],[s*0.36,0,0],0.045,C.wood);p.box(0,1.33,0,0.85,0.05,0.05,C.wood);p.solid(0.8,0.2,1.3);for(let i=0;i<4;i++){const x=-0.28+i*0.19;p.rod([x,1.31,0.02],[x,1.24,0.05],0.006,C.iron,4);if(i%2)p.ring(x,1.13,0.05,0.07,0.017,C.steel,0,0,14,5,PI*1.45);else{p.rod([x,1.24,0.05],[x,0.98,0.05],0.012,C.iron);p.sph(x,0.97,0.05,0.022,C.iron,6,5);}}p.at(2.9,0.95,-0.3);p.sign('ANYTHING BENT\nMADE STRAIGHT\nand the other way',0.76,0.46,{y:1.1,z:0.02,ink:'#3a3a40'});p.pole(1.08,0.02);p.base(0.15);p.solid(0.2,0.2,1);
  p.at(0,0);p.part('blow',q=>{q.box(0,0.06,0,0.34,0.03,0.6,C.wood);q.box(0,0,0,0.3,0.1,0.52,C.oak,0,0,0,0.03);q.rod([0,0.02,0.3],[0,0,0.46],0.025,C.iron);q.rod([0,0.07,-0.3],[0,0.1,-0.5],0.018,C.wood);},[-1.75,0.62,0.72,0]);p.part('ham',q=>{q.rod([0,-0.16,0],[0,0.14,0],0.015,C.wood);q.box(0,0.16,0,0.07,0.075,0.15,C.steel,0,0,0,0.01);});p.part('bar',q=>{q.rod([0,0,-0.3],[0,0,0.05],0.012,C.iron,5);q.e=2.4;q.box(0,0,0.14,0.035,0.03,0.2,0xff9a4a,0,0,0,0.006);q.e=0;});p.part('hook',q=>{q.rod([0,0,-0.24],[0,0,0],0.01,C.iron,5);q.e=2.0;q.ring(0,0,0.1,0.075,0.02,0xff9a4a,PI/2,0,16,6,PI*1.5);q.e=0;});p.part('done',q=>{q.ring(0,0,0,0.075,0.018,C.steel,0,0,16,6,PI*1.5);});p.parts('sprk',3,q=>{q.e=2.6;for(let i=0;i<6;i++){const a=i*1.05;q.rod([cos(a)*0.03,sin(a)*0.03,0],[cos(a)*(0.13+0.05*(i%3)),sin(a)*(0.13+0.05*(i%3)),0],0.005,0xffd070,3);}q.e=0;},null,{bb:1});p.parts('stm',2,q=>{for(const [x,y,r] of [[0,0,0.1],[0.08,0.06,0.07],[-0.07,0.08,0.075],[0.02,0.15,0.06]])q.sph(x,y,0,r,0xf4f4f4,8,6);});},
tick(c){const k=c.pum?0.5+0.5*sin(c.t*5):0;c.blow.pitch=0.12*k;c.blow.h=0.72+0.05*k;c.ham.hold(c.elo,{f:0.3,r:0.2,y:0.95+0.3*(c.hit||0),pitch:0.9-1.1*(c.hit||0)});},
*act(c){const {elo,nan,wim,bar,hook,done,sprk,stm}=c;elo.at(-0.45,1.75,[-1.7,1.2],'idle');nan.at(-2.4,1.5,'r','idle');wim.at(2.2,2.9,'l','idle');[bar,hook,done,...sprk,...stm].forEach(q=>q.hide());c.hit=0;let k=0;
  while(!c.over){k++;elo.act('idle');yield wim.to(1.0,2.7,elo,'talk',1);elo.turn(wim);yield 1.6;wim.act('present');yield 1.4;elo.act('nod');yield 1;yield elo.to(-0.95,1.75,[-1.7,1.2],'cartIdle');bar.set(-1.35,1.45,0.78,-PI/2-0.3);nan.act('cartPush');c.pum=1;c.snd('hiss',c.blow,{vol:0.03,rate:0.6});yield 4;c.pum=0;nan.act('wipeT');bar.hold(elo,{f:0.38,r:-0.12,y:0.78});yield elo.to([[-0.5,1.0],[0.28,0.98]],[0.3,1.6],'cartIdle');nan.to(-1.0,2.3,[0.3,1.6],'watch');wim.act('watch');
    const beat=function*(n,q){for(let i=0;i<n;i++){for(let j=1;j<=3;j++){c.hit=j/3;yield 0.09;}c.hit=0;const s=sprk[i%3];s.set(0.32,1.62,0.82);s.k=0.7;c.move(s,{k:1.6,h:0.9},0.16);c.snd('clack',elo,{vol:0.09,rate:1.5+0.12*(i%3),range:26});yield 0.17;s.hide();yield 0.16+(i%4===3?0.35:0);}};
    bar.a=null;bar.set(0.3,1.34,0.76,0);yield* beat(8);bar.hide();hook.set(0.3,1.34,0.76,0);yield 0.4;yield* beat(6);hook.hold(elo,{f:0.38,r:-0.12,y:0.85});elo.act('look');yield 1.1;nan.act('thumb');yield elo.to([[0.75,0.85],[1.4,0.72]],[1.4,1.15],'scoop');c.snd('hiss',elo,{vol:0.09});stm.forEach((s,i)=>{s.set(1.4+0.08*i,1.15,0.45);s.k=0.5;c.move(s,{h:1.6+0.25*i,k:1.5,u:1.4+0.25*(i?1:-0.6)},1.6,{e:'out'});});hook.hide();yield 1.6;stm.forEach(s=>s.hide());done.hold(elo,{f:0.3,y:0.95,roll:-PI*0.75});yield elo.to([[1.85,0.9],[1.75,1.75],[1.2,2.0]],wim,'present');yield 1;done.hold(wim,{f:0.3,y:0.95,roll:-PI*0.75});wim.act('cartIdle');yield 1.2;wim.act(k%2?'laugh':'hair');elo.act('hips');yield 1.6;wim.act('bow');yield 1.1;
    if(k%2){/* the girl has a go */nan.to([[-0.6,2.2],[0.25,2.12]],[0.3,1.6],'idle',1.2);elo.to([[0.9,2.1],[0.85,2.2]],nan,'point');yield nan;yield 1;nan.act('hang');yield 0.5;nan.act('throw');c.snd('clack',nan,{vol:0.12,rate:1.1});const s=sprk[0];s.set(0.3,1.6,0.85);c.move(s,{k:2.2},0.2);yield 0.3;s.hide();nan.act('look');elo.act('clap');yield 1.6;nan.act('up');yield 1.4;}
    done.hide();nan.to([[-1.0,2.3],[-2.4,1.5]],'r','idle');wim.to(2.2,2.9,'l','idle');elo.to([[0.2,2.3],[-0.45,1.75]],[-1.7,1.2],'wipeT');yield [nan,wim,elo];yield 0.8;}},
last:['elo','Fire is out. Mind the anvil, it holds its heat like a grudge.'],
say:`
elo> The street's named for the patron saint of smiths. I couldn't very well open a bakery.
elo> You wait for it to go orange. Red's too early. White, you've lost it. Most of life's like that, honestly.
elo> It's only stubborn when it's cold. I say that about iron, but you've met my brother.
elo> I had a desk for sixteen years. I made things that went in other things. Now at the end of the day there's a hook, and you can hang your coat on it.
elo> Stay behind the bucket, sweetheart. Sparks don't look where they're going.
elo> You hit it, and then you let the hammer come back up by itself. If you fight it you're finished by noon.
nan> I do the air. No air, no fire. I'm basically the fire.
nan> I made a nail. It's got a bend in it. He's hung it over the door.
nan> He says I've got the ear for it. You can hear when it's done. It stops complaining.
nan> My mum thinks that I'm at the library.
wim> It's for my gran's gate. The old hook's gone, and the gate bangs all night, and she says it's fine, she likes the company.
wim> I could've bought one for two dollars. I'd have forgotten it by the weekend. I'll remember this till I'm old.
wim> You can feel it on your face from here. It's like standing near somebody who's in a really good mood.
nan> Keep your tail in! He singed his eyebrows in March and he looked surprised until May.`,
two:[`nan> Is it ready?
elo> What colour is it?
nan> Orange.
elo> Orange like a carrot or orange like a sunset?
nan> Like my gym bag.
elo> That's ready.`,
`wim> How long will it last?
elo> The hook?
wim> Yes.
elo> Tell your grandchildren to bring it back if it squeaks.`,
`nan> Can I do the hammer?
elo> When you're bigger.
nan> I'm bigger than this morning.
elo> Go on, then. One.`]},

/* ---------------------------------------------------------------- Rue de la Capitale: one door, two painters */
painters:{cast:{rosso:['worker',0xf5f2ea,0xe8e2d4,{n:7001,hat:'cap'}],blau:['worker',0xf5f2ea,0xe8e2d4,{hat:'cap',s:0.94}],madame:['dress',0x74385a,0x2a2e3a,{n:5151}]},
set(p){p.at(0,1.5);/* a door in its frame, standing on its own feet */for(const s of [-1,1]){p.box(s*0.56,1.12,0,0.1,2.24,0.14,C.cream,0,0,0,0.01);p.box(s*0.56,0.05,0,0.12,0.1,0.8,C.oak);p.leg([s*0.56,0.7,0],[s*0.56,0.08,0.36],0.04,C.oak);p.leg([s*0.56,0.7,0],[s*0.56,0.08,-0.36],0.04,C.oak);}p.box(0,2.28,0,1.36,0.1,0.18,C.cream,0,0,0,0.012);p.box(0,1.12,0,1.0,2.18,0.05,C.wood);p.solid(1.3,0.3,2.3);for(const [u,v,col] of [[-1.35,1.85,C.red],[1.35,1.85,C.blue]]){p.at(u,v);p.cyl(0,0,0,0.12,0.24,C.steel,16);p.ring(0,0.24,0,0.12,0.01,C.iron,PI/2,0,18,4);p.flat(0,0,0.11,col,0.235,16);p.cut([[-0.03,0],[0.03,0],[0.02,-0.12],[-0.01,-0.1]],col,0.012,p.M(0.04,0.24,0.12));p.solid(0.26,0.26,0.24);}p.at(-1.0,2.6);p.slab(0,0,0.18,0.12,C.red,0.012,0.4);p.at(1.1,2.5);p.slab(0,0,0.14,0.16,C.blue,0.012,0.8);
  p.at(0,0);const N=5,h=2.16/N;p.parts('rd',N,(q,i)=>{q.box(0,0,0,1.0,h-0.004,0.066,C.red);if(i!==2)q.box(0,0,0.034,0.72,h*0.62,0.012,0xb03e2c);},i=>[0,1.5,0.05+h*(i+0.5),0]);p.parts('bl',N,(q,i)=>{q.box(0,0,0,1.0,h-0.004,0.066,C.blue);if(i!==2)q.box(0,0,0.034,0.72,h*0.62,0.012,0x2f5488);},i=>[0,1.5,0.05+h*(i+0.5),0]);p.part('knob',q=>{q.sph(0.4,0,0.075,0.04,C.gold,9,7);q.sph(0.4,0,-0.075,0.04,C.gold,9,7);},[0,1.5,1.05,0]);p.parts('br',2,(q,i)=>{q.rod([0,-0.12,0],[0,0.05,0],0.012,C.wood);q.box(0,0.08,0,0.075,0.04,0.028,C.steel);q.box(0,0.135,0,0.075,0.075,0.024,i?C.blue:C.red);});p.parts('hand',2,(q,i)=>{const col=i?C.mus:C.pink;q.cut(q.oval(0,0,0.05,0.055),col,0.006);for(let k=0;k<4;k++)q.cut(q.oval(-0.036+k*0.024,0.08-0.008*abs(k-1.5),0.011,0.036),col,0.006);q.cut(q.oval(0.062,0.01,0.03,0.012),col,0.006);});},
*act(c){const {rosso,blau,madame,rd,bl,br,hand}=c;rosso.at(-0.95,2.25,[0,1.5],'present');blau.at(0.95,2.25,[0,1.5],'present');madame.at(2.6,3.6,'l','idle');br[0].hold(rosso,{f:0.34,r:0.16,y:1.15,pitch:0.4});br[1].hold(blau,{f:0.34,r:0.16,y:1.15,pitch:0.4});hand.forEach(q=>q.hide());const col=[0,0,0,0,0],put=(i,v)=>{col[i]=v;rd[i].k=v===1?1:0;bl[i].k=v===2?1:0;};for(let i=0;i<5;i++)put(i,0);let k=0;
  const paint=function*(a,v,L){const s=v===1?-1:1,b=br[v-1];for(const i of L){a.act(i>2?'hang':i>0?'present':'scoop');b.hold(a,{f:0.36,r:0.14,y:0.32+i*0.42,pitch:0.4});for(let j=0;j<5;j++){b.hold(a,{f:0.36,r:0.14+0.12*(j%2),y:0.3+i*0.42,pitch:0.4,roll:j%2?0.4:-0.4});yield 0.16;}c.snd('scratch',a,{made:1,vol:0.04,range:8});put(i,v);yield 0.2;if(i===2){yield a.to(s*1.2,2.35,s<0?[-1.35,1.85]:[1.35,1.85],'scoop',1.2);yield 0.4;yield a.to(s*0.95,2.25,[0,1.5],'present',1.2);}}b.hold(a,{f:0.34,r:0.16,y:1.0,pitch:0.4});};
  while(!c.over){k++;/* one paints while the other is not looking */blau.turn('r');blau.act('call');yield 0.8;yield* paint(rosso,1,[4,3,2,1,0]);rosso.act('hips');yield 1;blau.turn([0,1.5]);blau.act('look');yield 1.2;blau.act('hair');yield 0.9;rosso.turn('l');rosso.act('yawn');yield 0.6;yield* paint(blau,2,[4,3,2,1,0]);blau.act('thumb');yield 0.6;rosso.turn([0,1.5]);rosso.act('look');yield 1.1;rosso.act('up');yield 0.7;
    /* war */const m1=c.par(paint(rosso,1,[4,2,0,3]));const m2=c.par(paint(blau,2,[0,3,4,1]));yield 6.5;rosso.act('point');blau.act('point');yield 1.4;
    /* the lady of the door */yield madame.to([[1.6,3.4],[0.1,3.1]],[0,1.5],'look',1);yield 1;rosso.turn(madame);blau.turn(madame);rosso.act('talk2');yield 1.2;blau.act('talk2');yield 1.3;madame.act('hair');yield 1.4;madame.act('present');yield 1.3;
    if(k%2){/* half and half */for(let i=0;i<5;i++)put(i,i>2?1:2);rosso.act('bow');blau.act('bow');yield 0.4;madame.act('nod');yield 1.6;rosso.to(-0.45,2.35,blau,'point');blau.to(0.45,2.35,rosso,'laugh');yield 2;}
    else{/* she puts her own hand on it */yield madame.to(0.05,2.2,[0,1.5],'up',1);hand[0].set(-0.12,1.545,1.35,0);c.snd('clack',madame,{vol:0.03});yield 0.9;hand[1].set(0.12,1.545,1.38,0,0,0,0.9);yield 1;yield madame.to(0.1,3.1,[0,1.5],'clap');rosso.act('laugh');blau.act('laugh');yield 2.6;}
    yield madame.to([[1.6,3.4],[2.6,3.6]],'l','idle');rosso.to(-0.95,2.25,[0,1.5],'scratch');blau.to(0.95,2.25,[0,1.5],'scratch');yield 1.2;/* start again: it was only the undercoat */rosso.act('laugh');yield 1;hand.forEach(q=>q.hide());for(let i=4;i>=0;i--){put(i,0);yield 0.12;}yield 1;}},
last:['madame','Leave it, both of you. It is a door. It opens. I was only ever hoping that it would open.'],
say:`
rosso> The paper says red. I've got the paper. It's under the paint.
rosso> A red door says, come in, we've had an argument and there's stew.
rosso> We've painted this door nine times since Monday. It's four centimetres thicker. It's the warmest door in the city.
rosso> He holds his brush like a violin. It's infuriating. It's beautiful work.
rosso> Mind your side, miss. You'd look marvellous in red, but it's a big decision.
blau> It says blue. She said blue. I heard it with my own ears, and I was standing nearer.
blau> Blue's a door you can come home to when you've made a fool of yourself.
blau> We trained together. Same ladder, same sandwich. I only paint over his because I know he'll answer.
blau> You go with the grain. Top to bottom, and don't go back over it once it's started to dry. My father said that about paint and about arguments.
blau> His cutting in is better than mine. If you tell him I'll say that a dog told you.
madame> I told one of them red and the other one blue, because I couldn't decide. Then I got fond of the noise.
madame> This lane was the line of a bastion once, in 1689. Men stood along here with muskets, pretending they weren't cold. And now I've got these two.
madame> My mother's door was green. I didn't say so. I didn't want to start anything.
madame> When it's just me in the house I leave it open a crack so that I can hear them.`,
two:[`rosso> You've got some red on you.
blau> You've got some blue on you.
rosso> Where?
blau> Everywhere, Marcello.`,
`madame> What colour is it now?
rosso> Red.
blau> Blue.
madame> Lovely. That's what I ordered.`,
`blau> Pass me the rag.
rosso> Say it's a good red.
blau> It's a good red.
rosso> Here's the rag.`]},

/* ---------------------------------------------------------------- Place Royale: an auction of things nobody needs */
auction:{cast:{max:['suit',0x3a4a6a,0x2a2e3a,{n:1642}],lot:['worker',0x6f7f45,0x3a3a44],bea:['woman',0xc8503a,0x3a3a44],ned:['man',0xe2a63c,0x3a3a44,{n:6262}],ivy:['casual',0x2f7f80,0x3a4a6a]},
set(p){p.at(-1.7,1.2);p.box(0,0.13,0,0.9,0.26,0.8,C.wood);p.box(0,0.27,0,0.96,0.03,0.86,C.oak);p.solid(0.96,0.86,0.3);p.at(-1.7,1.55,0,0.28);p.box(0,0.45,0,0.5,0.9,0.3,C.oak,0,0,0,0.012);p.box(0,0.92,0.02,0.6,0.05,0.42,C.wood,0.2);p.at(-1.7,1.72);p.sign('LOT',0.34,0.18,{y:1.0,z:0.0});p.at(1.0,0.95);p.table(2.2,0.6,0.7,C.wood);p.at(1.0,0.95,0,0.7);p.lathe([[0.001,0],[0.1,0],[0.12,0.1],[0.05,0.22],[0.06,0.28],[0.04,0.28],[0.001,0.05]],C.blue,14,p.M(0.95,0,0));p.box(0.62,0.13,-0.05,0.2,0.26,0.03,C.gold,-0.15);p.box(0.62,0.13,-0.03,0.15,0.2,0.02,C.leaf,-0.15);p.at(-3.4,0.95,0.35);p.sign('AUCTION\nof things\nyou do not need',0.66,0.5,{y:1.15,z:0.02,ink:'#7a2a4a'});p.pole(1.12,0.02);p.base(0.16);p.solid(0.2,0.2,1.1);
  p.at(0,0);p.part('gav',q=>{q.rod([0,-0.1,0],[0,0.1,0],0.012,C.dark);q.add(new q.T.CylinderGeometry(0.035,0.035,0.12,10).rotateX(PI/2),C.oak,q.M(0,0.12,0));});p.parts('pad',3,(q,i)=>{q.rod([0,-0.16,0],[0,0.02,0],0.012,C.wood);q.cut(q.oval(0,0.13,0.12,0.12,20),[C.red,C.mus,C.sky][i],0.014);q.cut(q.oval(0,0.13,0.095,0.095,20),C.cream,0.02);for(let k=0;k<=i;k++)q.cut(q.oval(-0.03*i+0.06*k,0.13,0.018,0.018,8),C.black,0.026);});p.parts('it',5,(q,i)=>{[()=>{/* one boot */q.box(0,0.05,0.05,0.12,0.09,0.3,C.dark,0,0,0,0.03);q.cyl(0,0.08,-0.05,0.07,0.28,C.dark,12,0.08);q.ring(0,0.35,-0.05,0.078,0.014,C.mus,PI/2,0,14,4);},()=>{/* a jar of buttons */q.cyl(0,0,0,0.1,0.22,0xcfe4e8,16);for(let k=0;k<14;k++)q.sph(cos(k*2.1)*0.085,0.04+0.012*k,sin(k*2.1)*0.085,0.026,[C.red,C.blue,C.mus,C.green,C.pink][k%5],6,5);q.cyl(0,0.22,0,0.105,0.04,C.red,16);},()=>{/* a portrait of a cabbage */q.box(0,0.24,0,0.42,0.48,0.04,C.gold,0,0,0,0.012);q.box(0,0.24,0.02,0.34,0.4,0.012,C.plum);for(let k=0;k<7;k++)q.cut(q.oval(cos(k*0.9)*0.055,0.22+sin(k*0.9)*0.05,0.075,0.07,12),k%2?C.leaf:0x8fc070,0.008,q.M(0,0,0.03+k*0.002));},()=>{/* a brass horn */q.ring(0,0.16,0,0.1,0.018,C.gold,0,0,20,6);q.lathe([[0.018,0],[0.03,0.1],[0.1,0.19],[0.11,0.19],[0.02,0.06]],C.gold,14,q.M(0.1,0.18,0,0,0,-0.9));},()=>{/* a stone with a face */q.sph(0,0.12,0,0.14,C.stone,12,9,0.85);for(const s of [-1,1]){q.sph(s*0.045,0.16,0.115,0.026,C.white,8,6);q.sph(s*0.045,0.16,0.138,0.011,C.black,6,5);}q.ring(0,0.11,0.125,0.035,0.007,C.black,0,0,10,4,PI);}][i]();},i=>[0.15+i*0.3,0.95,0.7,0.1*sin(i*4)]);},
*act(c){const {max,lot,bea,ned,ivy,gav,pad,it}=c;const B=[bea,ned,ivy],U=[-1.7,-0.2,1.3],home=i=>[0.15+i*0.3,0.95,0.7,0.1*sin(i*4)];max.at(-1.7,1.1,'o','idle');max.climb(0.28,0.01);lot.at(0.3,1.75,'o','idle');B.forEach((q,i)=>q.at(U[i],3.6+0.15*(i%2),[-1.0,1.4],'idle'));const low=i=>pad[i].hold(B[i],{f:0.28,r:0.14,y:0.75}),high=i=>pad[i].hold(B[i],{f:0.2,r:0.2,y:1.62});[0,1,2].forEach(low);gav.hold(max,{f:0.3,r:0.16,y:1.1,pitch:0.6});let k=0;
  while(!c.over){const n=k%5,o=it[n];k++;yield lot.to(home(n)[0],1.5,o,'cartIdle',1);yield 0.4;o.hold(lot,{f:0.3,y:0.8});lot.act('cartIdle');yield lot.to(-0.3,1.9,'o','cartIdle',0.9);max.act('present');yield 1.6;B.forEach(q=>q.act('look'));lot.act('up');o.hold(lot,{f:0.12,y:1.5});max.act('callOut');yield 1.4;
    let w=k%3;const R=4+k%3;for(let r=0;r<R;r++){w=(w+1+(r%2))%3;B[w].act(r%2?'hop':'wave');high(w);max.turn(B[w]);max.act('point');yield Math.max(0.55,1.15-r*0.12);low(w);if(r<R-1)B[w].act('hips');}
    if(k%4===2){/* he only had an itch */const q=B[1];w=1;max.act('talk2');yield 0.8;q.act('scratch');yield 0.7;max.turn(q);max.act('point');yield 0.5;}
    max.turn('o');max.act('hang');yield 0.8;for(let j=0;j<2;j++){gav.hold(max,{f:0.3,r:0.12,y:1.45,pitch:-0.4});yield 0.25;gav.hold(max,{f:0.34,r:0.06,y:1.14,pitch:1.4});c.snd('clack',max,{vol:0.1,rate:0.8,range:26});yield 0.3;}gav.hold(max,{f:0.3,r:0.16,y:1.1,pitch:0.6});const a=B[w];max.turn(a);max.act('point');a.act(k%4===2?'look':'up');B.forEach(q=>q!==a&&q.act('clap'));yield 1.4;if(k%4===2){a.act('shrug');yield 1;}lot.act('cartIdle');o.hold(lot,{f:0.3,y:0.8});yield lot.to(a.uv()[0]+0.1,2.95,a,'cartIdle',1.1);o.hold(a,{f:0.28,y:0.8});a.act('cartIdle');yield 1.2;a.act('laugh');yield 1.3;
    if(c.miko(0,4.5,2.5)&&c.r()<0.5){max.turn('m');max.act('point');max.say('And a new bidder, low down, at the front! One sniff. Do I hear two?');yield 2.6;max.turn('o');}
    lot.to(0.3,1.75,'o','idle');yield 0.8;/* and it is given back for the next sale */a.act('mapH');yield 1;yield a.to([[a.uv()[0]+0.3,3.0],[1.6,1.9],[Math.min(1.9,home(n)[0]+0.1),1.55]],o,'cartIdle',1.4);o.a=null;o.set(...home(n));a.act('hair');yield 0.6;a.to([[1.8,2.4],[U[w],3.6+0.15*(w%2)]],[-1.0,1.4],'idle',1.3);yield a;}},
last:['max','Sold, all of it, to everybody. Kindly take home something you will have to explain.'],
say:`
max> Lot nine. One boot. The other one's out there somewhere, and it's thinking of this one.
max> This was the very first market in the town. People sold turnips on this spot and lied about them beautifully.
max> Going once, going twice. I love that. Everything ought to be asked for twice before it goes.
max> Nobody pays money. They pay with a story, and I decide which one's worth a jar of buttons.
max> The portrait of the cabbage has been sold forty times. It always comes back. I think that it's happy here.
lot> I hold things up. I used to be a lighthouse keeper's son. It's similar.
lot> I cried when the horn went. Then she brought it back. We don't own things, do we? We just stand near them for a while.
bea> I paid with the time I fell in the canal in my wedding shoes. I got a stone with a face on it. I've never been so pleased.
bea> My flat's this big. I've no room for any of it. I come for the bidding.
bea> I put my hand up for a lamp once, and that's how I met Daniel. He wanted it too. We've still got it. We've still got us.
ned> I only scratched my nose.
ned> I own three left boots. I've stopped asking what it means.
ivy> I started at a secret and he said, too much, you'll want that later. So I bid a joke.
ivy> I'm saving up for the horn. I've got two good stories and one that needs an ending.
ivy> If you wag, he counts it. I'd hold very still if I were you.`,
two:[`max> What am I bid for the stone?
bea> A story about a goose.
ned> Two geese!
max> The gentleman has two geese.`,
`ned> I didn't bid.
max> You raised your hand, sir.
ned> I was waving at my sister.
max> Then your sister's got a horn.`,
`ivy> Is it antique?
lot> It's from my kitchen.
ivy> But how old is it?
lot> It was there when I got there.`]},

/* ---------------------------------------------------------------- Rue De Callière: do not wake him */
sleeper:{cast:{papa:['man',0x4a8a5a,0x3a3a44,{n:8118}],lou:['casual',0xe07c34,0x3a4a6a,{s:0.62}],zoe:['casual',0xe59aa8,0x3a4a6a,{s:0.68}],voisin:['woman',0x3a66a4,0x3a3a44]},
set(p){p.at(0,1.35);/* a deck chair */for(const s of [-1,1]){p.rod([s*0.33,0.04,0.55],[s*0.33,0.95,-0.5],0.022,C.wood);p.rod([s*0.3,0.04,-0.35],[s*0.3,0.55,0.35],0.02,C.oak);p.rod([s*0.35,0.6,-0.2],[s*0.35,0.55,0.35],0.022,C.wood);}for(let i=0;i<6;i++)p.box(-0.25+i*0.1,0.4,0.05,0.1,0.02,0.62,i%2?C.cream:C.red,-0.14);for(let i=0;i<6;i++)p.box(-0.25+i*0.1,0.68,-0.36,0.1,0.62,0.02,i%2?C.cream:C.red,-0.42);p.solid(0.75,1.0,0.5);p.at(-1.9,1.0,0.3);p.crate(0.6,0.34,0.44,C.wood);p.solid(0.6,0.44,0.34);p.at(-1.9,1.0,0.3,0.3);p.teddy(0xb27a48,0.7);p.box(0.18,0.1,0.04,0.14,0.2,0.1,C.teal,0.2,0.3,0.2,0.02);p.box(-0.2,0.08,0.04,0.12,0.16,0.12,C.mus,0,0.3,-0.2,0.02);p.at(1.7,1.0,-0.2);p.bench(1,C.wood);p.at(1.45,1.0,-0.2,0.47);p.mug(0,0,0,C.sky);p.at(1.9,1.0,-0.2,0.47);p.books(2);
  p.at(0,0);p.parts('th',8,(q,i)=>{[()=>{q.lathe([[0.1,0],[0.1,0.09],[0.14,0.1],[0.14,0.11],[0.001,0.11]],C.red,14);},()=>q.books(1,0,2),()=>{q.box(0,0.05,0,0.24,0.1,0.16,C.mus,0,0,0,0.02);q.box(0,0.1,0,0.24,0.004,0.03,C.red);},()=>q.plate(0,0,0,C.sky,0.1),()=>{q.sph(0,0.055,0,0.06,C.orange,10,8);q.sph(0,0.112,0,0.012,C.moss,5,4);},()=>{q.cyl(0,0,0,0.045,0.09,C.pink,12);q.sprig(C.leaf,0.4,0.08,C.white);},()=>{q.box(0,0.035,0.02,0.07,0.06,0.2,C.navy,0,0,0,0.02);},()=>{q.box(0,0.05,0,0.16,0.1,0.1,C.gold,0,0,0,0.03);q.sph(0.1,0.12,0,0.05,C.gold,8,6);q.box(0.16,0.115,0,0.05,0.02,0.04,C.orange);}][i]();});p.part('zzz',q=>{for(let i=0;i<3;i++){const s=0.5+0.28*i;q.cut([[-0.09*s,0.11*s],[0.09*s,0.11*s],[0.09*s,0.075*s],[-0.03*s,-0.075*s],[0.09*s,-0.075*s],[0.09*s,-0.11*s],[-0.09*s,-0.11*s],[-0.09*s,-0.075*s],[0.03*s,0.075*s],[-0.09*s,0.075*s]],C.white,0.014,q.M(0.1*i,0.16*i,0));}},null,{bb:1});},
tick(c){c.zzz.k=c.zz?1:0;c.zzz.set(0.42,1.3,1.55+0.05*sin(c.t*1.4),0,0,0,c.zz?1+0.06*sin(c.t*1.4):0);},
*act(c){const {papa,lou,zoe,voisin,th}=c;papa.seatOn(0,1.32,0.44,'o','doze');lou.at(-1.4,1.8,[-1.9,1.0],'idle');zoe.at(1.2,2.0,'l','idle');voisin.at(2.8,2.9,'l','idle');th.forEach(q=>q.hide());c.zz=1;/* where each thing goes: on his lap, on his knees, and up */const Q=[[0,1.28,1.62],[0,1.72,0.62],[0.02,1.72,0.66],[0,1.72,0.76],[0,1.72,0.78],[0.0,1.72,0.9],[-0.2,1.62,0.6],[0.0,1.28,1.73]],O=[0,1,2,6,3,4,7,5];let k=0;
  while(!c.over){k++;for(let j=0;j<8;j++){const i=O[j],a=[lou,zoe,lou,zoe,voisin,lou,zoe,voisin][j],q=th[i],s=a===zoe||a===voisin?1:-1;if(a!==voisin){yield a.to(-1.45+(a===zoe?0.4:0),1.7,[-1.9,1.0],'pat',1.4);yield 0.3;}else a.act('scoop');q.hold(a,{f:0.26,y:a.kid?0.62:0.85});q.k=1;a.act('cartIdle');yield a.to(s*0.62,i===0||i===7?1.75:2.05,papa,'cartIdle',a.kid?0.75:0.8);yield 0.35;a.act(a.kid?'up':'dj');yield 0.4;q.a=null;q.set(s*0.3,1.7,1.0,i);const [u,v,h]=Q[i];yield c.move(q,{u,v,h,yaw:0,pitch:0,roll:0},0.6,{arc:0.12});a.act('hair');yield 0.5;
      if(j===2||j===5){/* he moved. nobody breathe */papa.act('sitHair');c.zz=0;[lou,zoe,voisin].forEach(b=>b.act('yogaT'));yield 1.6;papa.act('doze');c.zz=1;yield 0.8;[lou,zoe,voisin].forEach(b=>b.act('laugh'));yield 1;}
      a.to(a===voisin?1.9:s*1.25,a===voisin?2.7:2.2,papa,'watch',1.2);yield 0.5;}
    [lou,zoe].forEach(b=>b.act('clap'));voisin.act('photo');yield 2.2;/* atchoum */c.zz=0;papa.act('sitTilt');yield 0.9;papa.act('sitLaugh');c.snd('sniff',papa,{vol:0.12,rate:0.7});th.forEach((q,i)=>c.move(q,{u:-1.0+i*0.29,v:2.3+0.35*((i*3)%4),h:0,yaw:i,pitch:0,roll:i%3?0:PI/2},0.55+0.04*i,{arc:0.5+0.08*i,e:'l'}));c.snd('clack',papa,{vol:0.08,rate:0.9});lou.to(-2.6,2.7,papa,'laugh',2.6);zoe.to(2.2,2.3,papa,'laugh',2.6);yield 1.6;papa.act('sitLook');yield 1.4;papa.act('sitPoint');yield 1.4;voisin.act('shrug');papa.act('sitShrug');yield 1.4;/* everybody picks up. he shuts one eye */lou.act('talk');yield 1;const P=[lou,zoe,voisin];for(let i=0;i<8;i++){const a=P[i%3];yield a.to(th[i].u+0.25,th[i].v+0.3,th[i],'pat',2);yield 0.2;th[i].hide();}papa.act('sitCross');yield 1;papa.act('sitTilt');yield 1;papa.act('doze');lou.to(-1.4,1.8,papa,'watch');zoe.to(1.2,2.0,'l','watch');voisin.to(2.8,2.9,'l','idle');yield 1.6;c.zz=1;yield 1.4;}},
last:['papa','I was awake for the whole of it. Come on, you two. Whose orange is this?'],
say:`
papa> Zzz. The blue plate goes on top, Lou. Zzz.
papa> Shh. As far as they know I'm out cold. This is the best game we've got and it only works if I do nothing.
papa> I do nights at the bakery. They let me sleep and I let them do this.
papa> Yesterday it was fourteen things. There was a live snail. I'm proud of them.
lou> You've got to breathe when he breathes. In. Out. Then put it down.
lou> The orange is the hard one, because it's round and so's he.
lou> Shhh. Don't wag, you're making a wind.
lou> He looks nice when he's asleep. He looks like in the photo.
zoe> We did the hat first. You always do the hat first, it's respectful.
zoe> If he wakes up we say that it was you. Sorry. You've got the face for it.
zoe> Mum says let him rest. We are letting him rest. We're just decorating him.
voisin> I came to tell them off and now I'm holding a duck.
voisin> The governor who lived hereabouts got some forty nations to sit down together and make peace, in 1701. I tell the children, if you can put a plate on your father, you can do anything.
voisin> I had a father who never sat down. I'd have given a lot to put an orange on him.`,
two:[`zoe> Did he move?
lou> That was his stomach.
zoe> Did you understand it?
lou> Toast.`,
`voisin> What if he wakes up?
lou> We run.
voisin> I can't run, I'm fifty.
lou> Then you're the one who did it.`,
`lou> Papa?
papa> Zzz.
lou> Are you asleep?
papa> Zzz. Very.`]},

/* ---------------------------------------------------------------- Rue Marguerite-D'Youville: the whale that wanted to see the river */
sheettoss:{cast:{wes:['man',0xc8503a,0x3a3a44],ola:['casual',0xe2a63c,0x3a3a44],pru:['woman',0x4a8a5a,0x3a3a44,{n:9611}],dov:['casual',0x3a66a4,0x2a2e3a],tib:['casual',0xe59aa8,0x3a4a6a,{s:0.58}]},
set(p){p.at(-3.2,1.0,0.3);p.box(0,0.22,0,0.5,0.44,0.36,C.straw,0,0,0,0.03);p.box(0.03,0.48,0,0.4,0.1,0.28,C.white,0,0.2,0.1,0.04);p.box(-0.04,0.55,0.02,0.3,0.07,0.24,C.sky,0,-0.2,-0.1,0.03);p.solid(0.5,0.36,0.5);p.at(3.1,0.95,-0.3);p.sign('PASSENGER: 1\nRIVER: that way',0.7,0.34,{y:1.0,z:0.02,ink:'#2a4a7a'});p.pole(0.98,0.018);p.base(0.14);p.solid(0.2,0.2,0.9);
  p.at(0,0);const sh=(q,dp)=>{const n=8,w=1.05,P=[],K=[],f=(x,z)=>{const a=Math.max(0,1-(x*x+z*z)*0.9);return -dp*a+0.05*(abs(x)*abs(z));};for(let i=0;i<n;i++)for(let j=0;j<n;j++){const X=k=>-1+2*k/n,a=[X(i),X(j)],b=[X(i+1),X(j)],c=[X(i+1),X(j+1)],d=[X(i),X(j+1)],V=([x,z])=>[x*w,f(x,z),z*w];const T=(i%2===0)?1:0;const L=[V(a),V(d),V(c),V(a),V(c),V(b)];(T?P:K).push(...L.flat(),...[L[0],L[2],L[1],L[3],L[5],L[4]].flat());}for(const [A,col] of [[P,C.cream],[K,0xc03a2a]]){const g=new q.T.BufferGeometry();g.setAttribute('position',new q.T.Float32BufferAttribute(A,3));g.computeVertexNormals();q.add(g,col);}};p.part('flatS',q=>sh(q,0.04));p.part('sagS',q=>sh(q,0.34));p.part('wal',q=>{const b=0x1f4f8c,l=q.m.clone();q.m.multiply(new q.T.Matrix4().makeScale(1.5,1.5,1.5));q.sph(0,0.17,0,0.17,b,14,10,0.95);q.sph(0,0.14,-0.14,0.14,b,12,9,0.9);q.sph(0,0.13,0.06,0.15,C.cream,12,9,0.8);q.rod([0,0.17,-0.22],[0,0.3,-0.36],0.05,b,8,0.03);for(const s of [-1,1]){q.cut([[0,0],[s*0.16,0.07],[s*0.13,-0.02]],b,0.03,q.M(0,0.31,-0.37,-0.5,0,0));q.sph(s*0.14,0.2,0.09,0.018,C.black,6,5);q.cut([[0,0],[s*0.13,-0.07],[s*0.04,-0.08]],b,0.03,q.M(s*0.14,0.13,0));}for(const s of [-1,0,1])q.tube([[0,0.34,0.02],[s*0.03,0.43,0.02],[s*0.09,0.42,0.02]],0.009,C.sky,5);;q.m.copy(l);});},
tick(c){const {flatS,sagS,wal}=c;const h=c.sh??0.9;flatS.set(0,2.4,h,0);sagS.set(0,2.4,h,0);flatS.k=c.sag?0:1;sagS.k=c.sag?1:0;if(c.ride)wal.set(0,2.4,h+(c.sag?-0.3:-0.03),c.wy||0,0,0.05*sin(c.t*2));},
*act(c){const {wes,ola,pru,dov,tib,wal}=c;const Q=[wes,ola,pru,dov],P=[[-1.28,1.35],[1.28,1.35],[1.28,3.45],[-1.28,3.45]];Q.forEach((q,i)=>q.at(...P[i],[0,2.4],'dj'));tib.at(-2.3,2.6,[0,2.4],'watch');c.sh=0.9;c.sag=1;c.ride=1;let k=0,H=2;
  while(!c.over){k++;H=2+((k*2)%5)*0.55;tib.act('callOut');yield 1;for(let i=0;i<3;i++){/* one, two */c.sag=0;c.sh=1.0;Q.forEach(q=>q.act('dj'));yield 0.3;c.sag=1;c.sh=0.8;yield 0.4;}Q.forEach(q=>q.act('up'));c.sag=0;c.sh=1.25;c.ride=0;c.snd('flap',wal,{vol:0.08,rate:0.8});const T=0.3*Math.sqrt(H)+0.15;c.wy=(c.wy||0)+0.8;wal.set(0,2.4,1.2,c.wy);tib.act('lookUp');const m=c.move(wal,{h:1.3+H,yaw:c.wy+1.5,pitch:-0.4},T,{e:'out'});yield 0.35;Q.forEach(q=>q.act('lookUp'));c.sh=1.0;yield m;yield 0.12;
    if(k%4===3){/* the wind has its own idea */const du=1.9;c.move(wal,{u:-2.3,v:2.9,h:1.25,yaw:c.wy+3},T*1.1,{e:'in'});Q.forEach(q=>q.act('up'));yield T*1.05;wal.a=null;wal.hold(tib,{f:0.2,y:1.05});tib.act('up');yield 0.5;tib.act('cartIdle');wal.hold(tib,{f:0.24,y:0.62});Q.forEach(q=>q.act('hair'));yield 1.2;Q.forEach(q=>q.act('laugh'));tib.act('look');yield 1.8;tib.act('talk');yield 1.4;yield tib.to([[-1.75,2.5],[-1.35,2.4]],[0,2.4],'cartIdle',1);Q.forEach(q=>q.act('dj'));c.sag=1;c.sh=0.8;yield 0.4;wal.a=null;yield c.move(wal,{u:0,v:2.4,h:0.5,yaw:0,pitch:0},0.5,{arc:0.3});c.ride=1;c.wy=0;tib.to(-2.3,2.6,[0,2.4],'watch',1.2);yield 1;}
    else{yield c.move(wal,{h:1.05,yaw:c.wy+2,pitch:0.2},T,{e:'in'});c.ride=1;c.wy+=2;c.sag=1;c.sh=0.85;Q.forEach(q=>q.act('dj'));yield 0.25;c.sh=0.92;yield 0.5;if(H>3){tib.act('hop');Q.forEach(q=>q.act('laugh'));c.snd('cheer',tib,{vol:0.05});yield 1.6;Q.forEach(q=>q.act('dj'));}
      if(k%3===0){tib.act('hips');pru.act('talk');yield 1.8;/* what did he see? */yield tib.to(-1.4,2.4,[0,2.4],'look');yield 1.2;tib.act('nod');yield 0.9;tib.act('present');yield 1.4;Q.forEach(q=>q.act('laugh'));yield 1.2;tib.to(-2.3,2.6,[0,2.4],'watch');Q.forEach(q=>q.act('dj'));}
      yield 0.8;}}},
last:['tib','He saw it! He saw all of it! We can go home now, he wants to tell the bath.'],
say:`
tib> He's never seen the river. He's a WHALE.
tib> He can see over that roof, nearly. He said it's grey and big and there's a boat.
tib> Scared? Him? He's got a sheet and four people.
tib> His name is Kevin. He came from the hospital shop when I was in the hospital.
wes> I was taking my sheets home. I was asked very politely by somebody up to my knee.
wes> On three. We've never agreed if it's on three or after three.
wes> There was a meeting at two. I've told them something's come up. It keeps coming down as well.
ola> I don't know these people. We've been holding the same sheet for twenty minutes and I'd trust them with my keys.
ola> You feel it in your arms when he goes. It's like letting go of a good thought.
pru> Marguerite d'Youville took in people that nobody else would have. They called her names for it, and she kept the door open. I think a whale would've been fine.
pru> My knees say no and the whale says yes.
dov> Higher needs everyone to go at once. That's the whole secret. One of you being strong is no use at all.
dov> We did seven metres on a good one. He went past a lady's window and she waved.
dov> Would you like a turn, miss? We'd need another sheet. And possibly a crane.`,
two:[`tib> Did you see it, Kevin?
wes> And the bear's opinion?
tib> He says again.
ola> That's what I'd say.`,
`dov> On three or after three?
pru> On three.
wes> After.
tib> THREE!`,
`ola> What if he goes over the roof?
tib> Then he'll be in the river.
ola> And then?
tib> Then he's home, silly.`]},

/* ---------------------------------------------------------------- Rue des Soeurs-Grises: the longest scarf */
scarf:{cast:{tess:['woman',0xc8503a,0x3a3a44,{n:9611}],mo:['man',0x3a66a4,0x3a3a44,{n:8118}],lin:['casual',0xe2a63c,0x3a3a44],pip:['casual',0x4a8a5a,0x3a4a6a,{s:0.6}],cold:['suit',0x5a5a66,0x2a2e3a]},
set(p){p.at(-1.6,0.95);p.bench(2.6,C.wood);p.at(0.95,1.0,-0.2);p.chair(C.teal);for(const [u,v,col] of [[-2.6,1.75,C.red],[-0.75,1.8,C.mus],[1.55,1.6,C.sky],[-1.7,1.85,C.pink]]){p.at(u,v);p.sph(0,0.09,0,0.095,col,12,9);for(let i=0;i<4;i++)p.ring(0,0.09,0,0.096,0.006,col,i*0.7,i*1.1,18,4);p.shade(0.2,0.2);}p.at(4.0,0.9);p.sign('63 METRES\nand it is only\nTuesday',0.6,0.46,{y:1.1,z:0.02,ink:'#7a2a4a'});p.pole(1.08,0.02);p.base(0.15);p.solid(0.2,0.2,1);
  /* the scarf over the laps */const cs=[C.red,C.mus,C.teal,C.cream,C.pink,C.green,C.sky,C.plum];for(let i=0;i<14;i++){const u=-2.8+i*0.2,y=0.66+0.03*cos(i*1.35);p.at(u,1.32);p.box(0,y,0,0.205,0.03,0.3,cs[i%8],0,0,0.08*sin(i*1.35),0.006);p.box(0,y-0.13,0.15,0.205,0.26,0.025,cs[i%8],0.12,0,0,0.006);}for(let i=0;i<9;i++){p.at(0.0+i*0.24,1.34+i*0.09);p.box(0,Math.max(0.05,0.6-i*0.075),0,0.25,0.03,0.3,cs[(i+6)%8],0,0.35,-0.3+(i>7?0.3:0),0.006);}
  p.at(0,0);p.part('strip',q=>{for(let i=0;i<9;i++){q.box(-i*0.25-0.125,0.03,0,0.25,0.035,0.3,cs[i%8],0,0,0,0.006);}});p.part('roll',q=>{for(let k=0;k<4;k++){const r=0.08+k*0.05;for(let i=0;i<14;i++){const a=i*TAU/14;q.box(cos(a)*r,sin(a)*r,0,r*0.47,0.045,0.3,cs[(i+k*3)%8],0,0,a+PI/2,0.008);}}q.add(new q.T.CylinderGeometry(0.05,0.05,0.31,10).rotateX(PI/2),C.wood);});p.part('wrap',q=>{for(let k=0;k<3;k++)for(let i=0;i<12;i++){const a=i*TAU/12+k;q.box(cos(a)*0.17,k*0.055,sin(a)*0.15,0.1,0.06,0.05,cs[(i+k*5)%8],0,-a+PI/2,0,0.012);}q.box(0.08,-0.14,0.17,0.11,0.32,0.035,C.red,0,0,0,0.01);q.box(0.08,-0.24,0.171,0.112,0.05,0.036,C.mus);for(let i=0;i<4;i++)q.box(0.04+i*0.027,-0.32,0.17,0.014,0.06,0.014,C.cream);});},
*act(c){const {tess,mo,lin,pip,cold,strip,roll,wrap}=c;tess.seatOn(-2.35,1.0,0.48,'o','sitKnit');mo.seatOn(-1.0,1.0,0.48,'o','sitKnit');lin.seatOn(0.95,1.05,0.46,'l','sitKnit');cold.at(6.4,3.6,'l');wrap.hide();const go=function*(u0,u1,sec,rev){for(let i=0;i<=sec*25;i++){const f=i/(sec*25),u=u0+(u1-u0)*f;roll.set(u,2.05,0.02+roll.k*0.24,0,0,-(u-u0)/0.24);roll.k=0.55+0.14*(u-1.4);strip.set(u,2.05,0,0);strip.k=1;pip.slide(u+(rev?0.5:-0.5)*1,2.12);yield 0.04;}};let k=0;
  roll.set(1.9,2.05,0.2);roll.k=0.6;pip.at(1.4,2.12,'r','cartPush');
  while(!c.over){k++;pip.face=null;pip.yaw=c.yaw+PI/2;pip.act('cartPush');yield* go(1.9,3.3,4);pip.act('wipeT');yield 1;tess.act('sitTalk');mo.act('sitNod');yield 2;tess.act('sitKnit');mo.act('sitKnit');lin.act('sitStretch');yield 1.2;lin.act('sitKnit');
    if(k%2){/* a man who is late, and cold */cold.at(6.2,3.4,'l');cold.al=0;cold.alT=1;yield cold.to([[3.9,3.2],[1.7,2.95]],'l','idle',1.35,'walk');tess.act('sitPoint');yield 0.5;cold.turn([-1.5,1]);cold.act('look');yield 1.1;tess.act('sitWave');yield 0.9;pip.to([[2.4,2.9],[2.1,2.75]],cold,'up',1.5);yield pip;wrap.hold(pip,{f:0.2,y:0.9});yield 0.6;wrap.hold(cold,{f:0,y:1.05,yaw:0});cold.act('hair');pip.act('clap');yield 1.4;cold.act('look');yield 0.8;cold.act('laugh');mo.act('sitLaugh');yield 1.6;cold.act('bow');yield 1.2;wrap.hold(cold,{f:0,y:1.05});yield cold.to([[-1.5,3.3],[-5.2,3.5]],null,'idle',1.0);cold.alT=0;yield 0.7;cold.gone=true;wrap.hide();tess.act('sitKnit');pip.to([[2.4,2.9],[2.7,2.12]],'r','cartPush');yield pip;}
    else{/* the roll gets away */pip.act('laugh');yield 0.8;pip.act('up');c.snd('roll',roll,{made:1,vol:0.06});for(let i=0;i<=30;i++){const u=3.3+1.0*sin(i/30*PI/2);roll.set(u,2.05+0.4*(i/30),0.02+roll.k*0.24,-0.2,0,-i*0.12);yield 0.04;}pip.to(4.05,2.4,roll,'cartPush',2.6);lin.act('sitPoint');tess.act('sitLaugh');yield pip;yield 0.8;pip.face=null;pip.at(4.75,2.3,'l','cartPush');tess.act('sitKnit');lin.act('sitKnit');for(let i=0;i<=40;i++){const u=4.3-2.4*i/40;roll.set(u,2.45-0.4*i/40,0.02+roll.k*0.24,0,0,i*0.15);strip.set(u,2.05,0,0);pip.slide(u+0.5,2.4-0.3*i/40);yield 0.05;}pip.at(1.4,2.12,'r','cartPush');}
    /* measured */yield 0.4;yield* go(3.3,1.9,2.2);pip.at(1.4,2.12,'r','idle');pip.act('mapH');yield 1.4;mo.act('sitCross');yield 1;mo.act('sitKnit');}},
last:['tess','Cast off, everyone. It goes round the block. Nobody on this street has an excuse for a cold neck.'],
say:`
tess> We started it for one neck. Then someone said, what about the neighbours?
tess> The Grey Nuns had the big house just here, and it was full of people who'd got nowhere else. So we thought, well, one scarf. Everybody in it.
tess> Red's from my mother's coat. The mustard's a jumper that the moths had an opinion about.
tess> Drop a stitch and leave it. It's somewhere for a finger to go when you're nervous.
mo> I learned in the navy. You'd be amazed who can knit.
mo> I do the blue bits. Nobody asked me to. When my wife was ill I sat by her and made a blue square a day. I ran out of days before I ran out of wool.
mo> It's sixty three metres. We've stopped asking what it's for.
lin> I came to ask the time in October.
lin> I was going to be here ten minutes, and then somebody put the end of it in my hands and it was warm.
lin> My doctor says to do something with my hands and not look at the news. So this is medicine, it's on my card.
pip> They gave me the roller. It weighs more than I do.
pip> If you unrolled it all, it'd go to the river and it could have a drink.
pip> You could have a bit. You've got a coat already, but for the look of it.
cold> I was just walking to the bank. I've been given a scarf by a child and I'm not allowed to give it back.`,
two:[`mo> Is this a mistake or a pattern?
tess> Did you do it once?
mo> I did it all along the row.
tess> Then it's a pattern.`,
`pip> Is it finished?
tess> No.
pip> Is it finished now?
tess> Bring me the green.`,
`lin> Who's going to wear it?
mo> Everybody.
lin> At the same time?
mo> We'd have to walk in step.`]},

/* ---------------------------------------------------------------- Rue Normand: how to be tall */
stilts:{cast:{gus:['man',0xc8503a,0x3a3a44,{hat:'top',n:3003}],may:['casual',0x3a66a4,0x3a3a44],ben:['casual',0xe2a63c,0x3a3a44],win:['woman',0x74385a,0x3a3a44,{n:9611}]},
set(p){p.at(-3.1,1.0);for(const x of [-0.55,0.55]){p.rod([x,0,0],[x,1.25,0],0.03,C.wood);p.base(0.001);}p.rod([-0.62,1.2,0],[0.62,1.2,0],0.026,C.red);p.rod([-0.62,0.7,0],[0.62,0.7,0],0.02,C.wood);for(const x of [-0.55,0.55])p.box(x,0.03,0,0.07,0.06,0.5,C.oak);p.solid(1.3,0.4,1.2);p.at(-4.3,0.9,0.3);p.sign('BE TALL\nfirst fall is free',0.6,0.34,{y:1.05,z:0.02,ink:'#2a4a7a'});p.pole(1.02,0.018);p.base(0.14);p.solid(0.2,0.2,1);p.at(3.6,1.1);p.box(0,0.12,0,1.4,0.24,0.9,C.sky,0,0,0,0.08);p.box(0,0.13,0,1.42,0.06,0.92,C.white,0,0,0,0.05);p.solid(1.4,0.9,0.24);
  /* a shelf up on its own post, where only a tall one can reach */p.at(1.9,0.75);p.rod([0,0,0],[0,2.7,0],0.035,C.wood);p.base(0.2);p.box(0,2.7,0.05,0.7,0.04,0.32,C.oak);p.solid(0.3,0.3,2.6);p.at(1.72,0.8,0,2.72);p.plant(C.leaf,0.7,C.terra,C.pink);p.at(2.12,0.8,0,2.72);p.cake(0,C.pink,0.1,0.08);
  p.at(0,0);p.parts('gs',2,q=>{q.box(0,0.55,0,0.15,1.1,0.17,C.navy,0,0,0,0.02);for(const x of [-0.035,0.035])q.box(x,0.55,0.087,0.012,1.08,0.004,C.cream);q.box(0,0.03,0.05,0.13,0.06,0.28,C.dark,0,0,0,0.02);});p.parts('ms',2,q=>{q.rod([0,0,0],[0,1.15,0],0.022,C.wood);q.box(0,0.48,0.05,0.1,0.05,0.16,C.red);q.sph(0,0.01,0,0.034,C.black,7,5);});p.part('can',q=>{q.lathe([[0.001,0],[0.08,0],[0.075,0.16],[0.06,0.17],[0.001,0.17]],C.teal,12);q.tube([[0.07,0.05,0],[0.15,0.1,0],[0.2,0.19,0]],0.012,C.teal,5);q.ring(-0.08,0.09,0,0.055,0.009,C.teal,0,0,12,4);});},
tick(c){const w=(a,P,h,sp,st)=>{const m=a.path&&a.path.length||a.wk?1:0,t=c.t*sp;P.forEach((q,i)=>{const s=i?1:-1,g=m*sin(t+i*PI);q.hold(a,{r:s*0.1,f:0.09*g,y:-h+0.05*m*Math.max(0,cos(t+i*PI)),pitch:-0.12*g+(st?0.02*sin(c.t*3+i):0)});});};w(c.gus,c.gs,c.gus.h,5);if(c.up){w(c.may,c.ms,c.may.h,6,1);}},
*act(c){const {gus,may,ben,win,ms,can}=c;gus.at(-0.6,1.2,'o','idle');gus.climb(1.08,0.01);can.hold(gus,{f:0.3,r:0.1,y:0.85});may.at(-2.1,2.5,'r','idle');ben.at(-1.2,3.3,'l','idle');win.at(4.5,2.8,'l','idle');c.up=0;ms[0].set(-2.45,1.05,0.0,0,-0.12);ms[1].set(-2.75,1.05,0.0,0,-0.12);let k=0;const H=0.5;
  while(!c.over){k++;/* up on the red steps */gus.to(-1.5,1.5,may,'point',0.7);yield may.to(-2.6,1.5,ms[0],'cartIdle');yield 0.4;ben.to(-2.0,2.5,'l','dj');yield may.to(-2.6,1.75,'r','cartIdle');may.slide(-2.6,2.0);c.up=1;may.h=0.05;ben.to(-1.9,2.0,may,'dj');yield may.climb(H,0.7);may.act('yogaW');yield 0.9;gus.turn(may);
    /* and off she goes */const N=k%3===0?90:k%3===1?46:62;may.wk=1;may.face=null;for(let i=0;i<N;i++){const u=-2.6+i*0.058;may.slide(u,2.0+0.06*sin(i*0.35));may.yaw=c.yaw+PI/2+0.14*sin(i*0.35);may.act(i%30<15?'yogaW':'hang');ben.slide(u+0.75,2.1);ben.yaw=c.yaw-PI/2;ben.act('dj');yield 0.055;}may.wk=0;
    if(k%3===1){/* whoops */may.act('hang');yield 0.35;const [u]=may.uv();c.up=0;ms.forEach((s,i)=>{s.a=null;s.set(u-0.1+i*0.2,1.9,0,0,0,0);c.move(s,{pitch:0,roll:(i?1:-1)*1.5,h:0.03,u:u+(i?0.3:-0.3)},0.5,{e:'in'});});may.climb(0.1,0.3);may.slide(u+0.35,2.1);yield 0.35;may.h=0;may.act('dj');ben.act('dj');c.snd('clack',may,{vol:0.08,rate:0.9});yield 1;ben.act('laugh');may.act('laugh');gus.act('clap');yield 1.8;}
    else if(k%3===2){/* into the cushion */yield 0.2;const u=may.uv()[0];may.wk=0;may.act('yogaT');yield 0.4;c.up=0;ms.forEach((s,i)=>{s.a=null;s.set(u-0.1+i*0.2,2.0,0,0,0,0);c.move(s,{roll:(i?1:-1)*1.5,h:0.03},0.45,{e:'in'});});ben.to(u+0.2,2.9,may,'up',2);may.slide(u+0.6,1.9);may.climb(0.3,0.35);yield 0.3;may.slide(3.4,1.2);may.turn('o');may.act('grassLie');may.h=0.24;c.snd('thump',may,{made:1,vol:0.1});yield 1.4;may.act('grassWave');yield 1.6;ben.act('laugh');may.h=0;may.at(2.75,2.2,'l','laugh');yield 1.2;}
    else{/* all the way to the lady */may.act('yogaW');win.act('up');yield 0.8;win.act('clap');ben.act('up');c.snd('cheer',win,{vol:0.05});yield 1.6;may.act('up');yield 1.6;ben.at(may.uv()[0]+0.7,2.1,may,'dj');yield 0.5;yield may.climb(0.04,0.6);c.up=0;ms.forEach((s,i)=>{s.a=null;s.set(may.uv()[0]-0.15+i*0.3,1.7,0,0,-0.1);});may.h=0;may.turn(win);may.act('hop');win.act('laugh');yield 1.6;}
    /* the tall man waters his flower meanwhile */yield gus.to(1.45,1.35,[1.9,0.75],'present',0.85);can.hold(gus,{f:0.42,r:0.05,y:1.35,roll:-0.5});c.snd('drip',can,{vol:0.04});yield 1.8;can.hold(gus,{f:0.3,r:0.1,y:0.85});gus.turn('o');gus.act('bow');yield 1.2;
    /* she carries them back */const U=ms.map(s=>s.u);yield may.to(U[0],2.5,ms[0],'pat',1.6);yield 0.4;ms.forEach((s,i)=>s.hold(may,{f:0.22,r:0.16*(i?1:-1),y:-0.02}));may.act('cartIdle');ben.to(-1.2,3.3,'l','idle',1.1);yield may.to([[0.4,2.7],[-2.45,1.7]],[-2.6,1.0],'cartIdle',1.15);ms.forEach((s,i)=>{s.a=null;s.set(-2.45-0.3*i,1.05,0,0,-0.12);});yield 0.6;gus.to(-0.6,1.2,'o','idle',0.8);yield 0.8;}},
last:['gus','Down you come. Careful now, the ground is a lot closer than people think.'],
say:`
gus> Look at the far end of the street. Look at your feet and you'll be joining them.
gus> You keep moving. Standing still's the hard part. That goes for stilts and for Sundays.
gus> I'm five foot four, really. Nobody on this street has ever met me.
gus> I came with a circus and they went on to Québec and I stayed for the flower on that shelf. Someone had to water it.
gus> Hello down there! What's the weather like?
may> I've been up for eleven steps. Eleven! You can see into everyone's gutters. There's a whole tennis ball economy up there.
may> I'm scared of heights. I thought I'd bring the height to me, a bit at a time.
may> It's falling, but you keep putting a leg in the way.
may> This bruise is shaped like Italy and I've never slept so well.
ben> Catching's a proper job. You've got to want them to make it, with your arms open, in case they don't.
ben> She lets go of my hands a little earlier every time. I act as if I haven't noticed.
win> I go at the end of the street and I put my arms out. That's all I'm for. It's a lovely thing to be for.
win> My husband taught me to swim like this. He kept walking backwards. I was furious, and then I was swimming.
win> You've got twice the legs and half the worry. Would you tell her how it's done?`,
two:[`may> Don't let go.
ben> I haven't.
may> You're over there.
ben> I've got long arms.`,
`gus> How's the view?
may> I can see my kitchen!
gus> Is it on fire?
may> No, it's just nice.`,
`win> Come on, love, ten more steps.
may> You said ten before.
win> I was further away then.`]},
};
