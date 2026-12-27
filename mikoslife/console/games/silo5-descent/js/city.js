// SILO 5: Montreal at night, from the point where the canal meets the river. North-west (-z) is downtown, north-east (+x) the
// Old Port with the long wing and its sign in front of it, south-east (+z) the river and Habitat 67.
import { THREE, S, OPT, V, rand, clamp, lerp, sstep, damp, scene, cam } from './core.js';
import { rng } from './sculpt.js';
import { moon, red } from './light.js';
const R=rng(1967),rr=(a,b)=>a+(b-a)*R();
export const MOON=V(-.50,.40,-.77).normalize(),SIGNPOS=V(76,72,21);
const U={uT:{value:0},uMoon:{value:MOON},uSign:{value:SIGNPOS},uRed:{value:0},uH:{value:0},uA:{value:0},uB:{value:0},uWL:{value:-3.2},uGain:{value:1},uFill:{value:0}};
const NS=`uniform float uT;float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.25+vn(p*4.1+3.)*.125+vn(p*8.3+9.)*.0625;}
float fogA(vec3 p,float d){float n=fb(p.xz*.0035+vec2(uT*.004,-uT*.0016)+p.y*.004);return 1.-exp(-d*(.00036+.0019*exp(-max(p.y,0.)/24.)*(.3+1.4*n)+.0008*exp(-max(p.y,0.)/120.)));}
vec3 hazeC(vec3 d){float t=max(0.,-d.z);return mix(vec3(.0085,.0110,.0155),vec3(.021,.0175,.0145),t*t*.75)*(1.+1.3*pow(max(0.,dot(d,uMoon)),5.));}`;
/* ---------- geometry: everything solid goes into one bag ---------- */
const P=[],Nn=[],UVs=[],C=[],MT=[],I=[];let nv=0;
const quad=(a,b,c,d,n,uv,col,m)=>{P.push(...a,...b,...c,...d);for(let i=0;i<4;i++){Nn.push(...n);C.push(...col);MT.push(...m)}UVs.push(...uv);I.push(nv,nv+1,nv+2,nv,nv+2,nv+3);nv+=4};
/** type: 0 plain, 1 rows of windows, 2 light by itself, 3 cylinders of poured concrete, 4 glass curtain wall. */
const M=(type,lit=.2,fh=3.6)=>[type,R(),lit,fh];
function box(x,z,w,d,y0,y1,col=[.1,.1,.1],m=M(0),rot=0,top=1){const c=Math.cos(rot),s=Math.sin(rot),p=(a,b,y)=>[x+a*c+b*s,y,z-a*s+b*c],n=(a,b)=>[a*c+b*s,0,-a*s+b*c],W=w/2,D=d/2,q=(a,b,e,f,nx,nz,l)=>quad(p(a,b,y0),p(e,f,y0),p(e,f,y1),p(a,b,y1),n(nx,nz),[0,y0,l,y0,l,y1,0,y1],col,m);
  q(-W,D,W,D,0,1,w);q(W,D,W,-D,1,0,d);q(W,-D,-W,-D,0,-1,w);q(-W,-D,-W,D,-1,0,d);if(top)quad(p(-W,D,y1),p(W,D,y1),p(W,-D,y1),p(-W,-D,y1),[0,1,0],[0,0,w,0,w,d,0,d],col.map(v=>v*.8),[0,m[1],0,1])}
function cone(x,z,r0,r1,y0,y1,seg,col,m=M(0),rot=0,cap=1){for(let i=0;i<seg;i++){const a=rot+i/seg*6.28319,b=rot+(i+1)/seg*6.28319,k=(a+b)/2,sl=(r0-r1)/Math.max(.01,y1-y0),n=[Math.sin(k),sl,Math.cos(k)],l=Math.hypot(...n),f=(q,r,y)=>[x+Math.sin(q)*r,y,z+Math.cos(q)*r],u0=i/seg*6.28*r0,u1=(i+1)/seg*6.28*r0;
    P.push(...f(a,r0,y0),...f(b,r0,y0),...f(b,r1,y1),...f(a,r1,y1));const sm=seg>8;for(const q of [a,b,b,a])Nn.push(...(sm?[Math.sin(q),sl,Math.cos(q)]:n).map(v=>v/l));for(let j=0;j<4;j++){C.push(...col);MT.push(...m)}UVs.push(u0,y0,u1,y0,u1,y1,u0,y1);I.push(nv,nv+1,nv+2,nv,nv+2,nv+3);nv+=4;
    if(cap&&r1>.1)quad([x,y1,z],f(a,r1,y1),f(b,r1,y1),[x,y1,z],[0,1,0],[0,0,0,0,0,0,0,0],col.map(v=>v*.8),[0,m[1],0,1])}}
const beam=(a,b,t,col,m=M(0))=>{const d=V(...b).sub(V(...a)),l=d.length();d.normalize();const u=Math.abs(d.y)>.9?V(1,0,0):V(0,1,0),s=d.clone().cross(u).normalize().multiplyScalar(t/2),w=d.clone().cross(s).normalize().multiplyScalar(t/2),A=V(...a),B=V(...b),q=(o,n)=>{const e=n.clone().multiplyScalar(1),f=o;const v=(p,x,y)=>p.clone().add(x).add(y).toArray(),g=f.clone().negate();quad(v(A,e,g),v(B,e,g),v(B,e,f),v(A,e,f),n.clone().normalize().toArray(),[0,0,l,0,l,t,0,t],col,m)};q(w,s);q(s,w.clone().negate());q(w.clone().negate(),s.clone().negate());q(s.clone().negate(),w)};
const lights=[];const lamp=(x,y,z,c='s',s=1)=>lights.push([x,y,z,...({s:[1,.55,.2],w:[1,.9,.75],c:[.75,.9,1],r:[1,.06,.03],g:[.3,1,.5]})[c],s]);
const tree=(x,z,h,y=0)=>{cone(x,z,.25,.2,y,y+h*.35,4,[.03,.025,.02],M(0),0,0);for(let i=0;i<3;i++)cone(x+rr(-1,1)*h*.1,z+rr(-1,1)*h*.1,h*rr(.2,.32),h*rr(.02,.12),y+h*(.25+i*.2),y+h*(.55+i*.2),6,[.018+R()*.014,.026+R()*.012,.014],M(0),R()*3)};

const CONC=[.21,.205,.185],WHITE=[.33,.325,.3],RUST=[.15,.062,.035],STEEL=[.05,.038,.032],BRICK=[.12,.065,.045],STONE=[.17,.16,.14],GLASS=[.045,.06,.07],TEAL=[.05,.10,.095];
function world(){
  /* land */
  const land=(x0,z0,x1,z1,y=0,col=[.045,.05,.038])=>box((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,-3.4,y,col,M(0));
  land(-2600,-3200,2600,-150,.6,[.06,.057,.052]);land(-170,-34,330,66,0);land(-2600,-34,-250,240,0);land(150,200,900,300,0);land(700,300,760,900,0);land(-2600,900,2600,1000,0);land(-2600,1000,2600,3000,2);land(1240,200,1900,640,1);
  land(-150,-3200,-120,-60,.5,[.06,.057,.052]);
  /* the silo's own neighbours */
  // the long wing: two rows of poured cylinders, two rows of dead windows, and a flat roof that carries the sign
  for(let i=0;i<20;i++)for(const z of [8.5,25.5])cone(43+i*9.2,z,4.75,4.75,0,38,18,WHITE,M(3,.0),0,0);
  box(130.5,17,190,19,30,39,WHITE,M(1,.0,4.2));box(130.5,17,192,28,38.6,39.4,CONC);
  for(let i=0;i<9;i++){const x=52+i*20,y=39.4;for(const [a,b] of [[-3,-3],[3,-3],[3,3],[-3,3]])beam([x+a*1.5,y,17+b*1.5],[x+a*.4,y+5,17+b*.4],.32,STEEL);box(x,17,4,4,y+5,y+6.2,RUST);if(i%2)cone(x,17,1.4,1.4,y+6.2,y+9,10,RUST)}
  box(222,17,16,28,0,52,CONC,M(1,.0,5));
  // riveted annex and the grey one behind it
  box(-26,12,36,30,0,46,RUST,M(3,0));for(let i=0;i<4;i++)for(let j=0;j<2;j++)cone(-38+i*8.4,5+j*13,3.9,3.9,46,55,14,CONC,M(3,0));for(let i=0;i<7;i++)beam([-44,6+i*6.3,27.2],[-8,6+i*6.3,27.2],.3,STEEL);
  for(let i=0;i<8;i++)for(const z of [4,16])cone(-55-i*9,z,4.7,4.7,0,34,14,[.12,.12,.115],M(3,0));box(-86,10,76,18,34,44,[.11,.11,.105],M(1,0,4.5));box(-60,10,14,18,44,58,[.11,.11,.105],M(1,0,4.5));
  // two marine towers, burnt-looking, and the white conveyor gallery on its legs
  for(const x of [118,160]){for(const [a,b] of [[-5,-5],[5,-5],[5,5],[-5,5]])beam([x+a,0,54+b],[x+a*.7,44,54+b*.7],.8,STEEL);for(let y=0;y<40;y+=8)for(const [a,b,c,d] of [[-5,-5,5,-5],[5,-5,5,5],[5,5,-5,5],[-5,5,-5,-5]]){const k=1-y/44*.3,q=1-(y+8)/44*.3;beam([x+a*k,y,54+b*k],[x+c*q,y+8,54+d*q],.35,STEEL)}box(x,54,9,9,34,50,RUST,M(3,0));box(x,60,3,18,40,43,RUST)}
  box(110,43,230,4.6,21,25,WHITE,M(1,0,4));for(let x=0;x<=225;x+=22)for(const k of [-1,1]){beam([x-3,0,43+k*4],[x,21,43+k*1.8],.6,CONC);beam([x+3,0,43+k*4],[x,21,43+k*1.8],.6,CONC)}
  for(let i=0;i<46;i++)tree(rr(-160,325),rr(1,2)>1.5?rr(58,64):rr(-32,-14),rr(5,10));for(const x of [-60,20,100,180,260])lamp(x,8,62,'s',1.1);lamp(300,7,20,'w');lamp(300,7,-20,'s');
  /* canal, locks, the curved rail bridge */
  for(let i=0;i<16;i++){const t=i/15,x=lerp(-140,-250,t),z=-90+70*t*t;beam([x,6,z],[lerp(-140,-250,(i+1)/15),6,-90+70*((i+1)/15)**2],1.6,STEEL);beam([x,-3,z],[x,6,z],.9,CONC);beam([x,6,z],[x-7,12,z+3],.4,STEEL)}
  for(let i=0;i<10;i++){box(-190-i*70,-74,24,14,0,rr(8,16),BRICK,M(1,.10,3.6));lamp(-170-i*70,7,-50,'s')}
  /* Griffintown: new glass, cranes with a red lamp */
  for(let i=0;i<60;i++){const x=rr(-1050,-190),z=rr(-640,-170);box(x,z,rr(22,46),rr(18,34),0,rr(20,72),R()<.45?BRICK:GLASS,M(R()<.5?1:4,rr(.12,.34),3.2))}
  for(const [x,z,h] of [[-420,-330,92],[-660,-420,104],[-300,-520,96]]){beam([x,0,z],[x,h,z],1.6,[.11,.08,.02]);beam([x-18,h,z],[x+44,h,z+8],1.3,[.11,.08,.02]);lamp(x,h+4,z,'r',1.6);lamp(x+44,h+1,z+8,'r')}
  /* downtown, straight ahead */
  const D=(x,z,w,d,h,col,m,rot=.12)=>box(x,z,w,d,0,h,col,m,rot);
  // the pointed one with the mast
  D(-330,-1010,46,46,175,GLASS,M(4,.34,3.7));D(-330,-1010,36,38,200,GLASS,M(4,.3,3.7));cone(-330,-1010,24,1,200,226,4,[.14,.14,.13],M(0),.9);beam([-324,226,-1010],[-324,262,-1010],1.1,CONC);lamp(-324,263,-1010,'r',2);
  // the teal one with the crown
  D(-168,-880,54,54,176,TEAL,M(4,.3,3.8));cone(-168,-880,38,3,176,206,4,[.07,.15,.14],M(0),.9);for(let i=0;i<9;i++)lamp(-190+i*5.5,177+(4-Math.abs(i-4))*6.6,-852,'c',.7);
  // the slender white slab
  D(-268,-1130,42,30,187,[.2,.2,.19],M(1,.26,3.7));
  // the cross-shaped one whose beacon goes round all night
  D(-46,-1060,92,34,188,[.12,.125,.13],M(4,.42,3.7));D(-46,-1060,34,92,188,[.12,.125,.13],M(4,.42,3.7));D(-46,-1060,30,30,194,[.1,.1,.1],M(0));
  // the tall new condos
  D(-410,-780,30,30,167,[.24,.24,.23],M(1,.38,3));D(-452,-800,30,26,176,GLASS,M(4,.36,3));D(-246,-770,34,30,184,[.14,.15,.16],M(4,.35,3.1));lamp(-246,187,-770,'r',1.4);
  // white, green roof like a hat
  D(66,-1010,48,48,142,[.24,.235,.21],M(1,.3,3.7));cone(66,-1010,37,2,142,174,4,[.05,.16,.11],M(0),.9);for(const k of [-1,1])lamp(66+k*16,146,-984,'g',.9);
  // the dark one by the square, pale at its corners
  D(196,-640,42,42,190,[.035,.032,.03],M(1,.24,3.9));for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])D(196+a*21,-640+b*21,5,5,190,[.24,.23,.2],M(0));lamp(196,193,-640,'r',1.4);
  D(20,-760,60,44,120,[.1,.06,.045],M(1,.3,3.7));D(-70,-690,50,38,98,[.09,.055,.04],M(1,.26,3.7));D(118,-890,44,40,138,GLASS,M(4,.33,3.7));D(262,-900,56,40,112,[.16,.155,.14],M(1,.3,3.7));D(330,-760,40,40,92,GLASS,M(4,.3,3.7));
  D(-540,-1090,60,40,118,[.13,.12,.11],M(1,.3,3.7));D(-640,-960,44,40,124,GLASS,M(4,.35,3.2));D(-560,-820,40,34,138,[.17,.17,.165],M(1,.33,3));
  for(let i=0;i<230;i++){const x=-110+(R()+R()+R()-1.5)*1050,z=rr(-1550,-560),k=Math.exp(-(((x+110)/520)**2)-(((z+1000)/420)**2)),h=rr(12,26)+k*rr(18,105);D(x,z,rr(22,54),rr(20,44),h,[STONE,BRICK,GLASS,CONC][Math.floor(R()*4)],M(R()<.35?4:1,rr(.1,.34),rr(3.2,3.9)),rr(.05,.2))}
  /* Old Montreal: stone, low, warm */
  for(let i=0;i<150;i++){const x=-130+i*8.6+rr(-3,3),z=-rr(158,186);D(x,z,rr(9,17),rr(14,22),rr(11,24),R()<.6?STONE:BRICK,M(1,rr(.08,.3),3.7),.03)}
  for(let i=0;i<330;i++){const x=rr(-130,1150),z=-rr(196,560);D(x,z,rr(18,40),rr(16,30),rr(12,30),R()<.6?STONE:BRICK,M(1,rr(.06,.24),3.7),.1)}
  D(330,-520,48,24,133,[.016,.016,.018],M(1,.28,3.7));for(const [w,h] of [[44,48],[34,68],[24,84],[14,96]])D(402,-500,w,w,h,[.22,.21,.18],M(1,.22,3.7));
  for(const x of [440,470]){D(x,-470,10,10,64,[.15,.145,.125],M(0),.1);cone(x,-470,5,3,64,69,4,[.15,.145,.125],M(0),.9)}D(455,-484,34,50,38,[.14,.135,.12],M(0),.1);
  D(770,-186,120,18,20,[.2,.19,.16],M(1,.2,4));cone(770,-186,9,9,20,30,16,[.2,.19,.16],M(1,.4,5));cone(770,-186,10,1,30,42,16,[.10,.13,.12],M(0));lamp(770,43,-186,'w',1.2);lamp(770,24,-172,'s',1.6);
  /* the piers */
  land(300,-150,384,190,.4,[.055,.053,.05]);box(342,30,44,230,.4,13,[.2,.2,.19],M(1,.4,5));box(346,150,12,12,.4,52,[.26,.26,.25],M(1,.55,4));box(346,150,20,20,46,52,GLASS,M(4,.9,3));lamp(346,58,150,'r',1.8);
  land(500,-150,566,150,.4,[.055,.053,.05]);box(533,10,40,200,.4,14,GLASS,M(4,.4,5));land(690,-150,752,130,.4,[.055,.053,.05]);for(let i=0;i<14;i++)tree(rr(694,748),rr(-130,120),rr(6,9),.4);
  land(900,-150,960,90,.4,[.055,.053,.05]);box(930,72,11,11,.4,42,[.3,.29,.26],M(0));box(930,72,14,14,33,36,[.3,.29,.26]);cone(930,72,6,1,42,49,8,[.12,.15,.14]);lamp(930,37,62,'w',2.4);
  for(let x=290;x<970;x+=26)lamp(x,6,-146,'s',.9);for(const x of [306,378,506,560,696,746,906])for(let z=-130;z<120;z+=34)lamp(x,6,z,R()<.8?'s':'w',.8);
  // the big wheel
  for(let i=0;i<48;i++){const a=i/48*6.283;lamp(836+Math.cos(a)*27,32+Math.sin(a)*27,-120,i%2?'c':'r',1.7);if(i%4===0)beam([836,32,-120],[836+Math.cos(a)*27,32+Math.sin(a)*27,-120],.3,WHITE)}beam([826,0,-120],[836,32,-120],1,WHITE);beam([846,0,-120],[836,32,-120],1,WHITE);
  // containers, further along the port
  for(let i=0;i<70;i++)box(rr(180,640),rr(-148,-120)*0+rr(204,232),12.2,2.5,0,2.6*Math.ceil(rr(.2,3)),[[.12,.04,.03],[.03,.06,.1],[.1,.08,.03],[.07,.075,.07]][Math.floor(R()*4)],M(0),R()<.5?0:.02);
  /* the hill and its cross */
  for(let k=0;k<6;k++){const s=1-k/6.5;cone(-120+k*24,-2350+k*20,1500*s,1500*(1-(k+1)/6.5),k*36,(k+1)*36,28,[.014,.02,.013],M(0),0,0)}
  beam([240,206,-2240],[240,238,-2240],2.4,[1,1,1],M(2));beam([229,228,-2240],[251,228,-2240],2.4,[1,1,1],M(2));
  /* Habitat: boxes on boxes, somebody still up */
  const H=1.5;for(let c=0;c<3;c++)for(let l=0;l<11;l++){const n=Math.max(1,Math.round((11-l)*.95+rr(-1,1)));for(let i=0;i<n;i++){const x=330+c*84+(i-n/2)*9*H+rr(-4,4)+l*2,z=250+rr(-14,14)-l*rr(.4,1.8);box(x,z,11.7*H,5.6*H,l*3.1*H,(l+1)*3.1*H-.25,[.25,.24,.21],M(1,.34,3.1*H),R()<.5?0:1.57)}}
  for(let x=170;x<880;x+=32)lamp(x,7,206,'s',.8);for(let i=0;i<30;i++)tree(rr(160,890),rr(204,212),rr(6,11));
  /* the green bridge a long way down river */
  const bx=1620;const top=(t)=>{const u=Math.abs(t)/420;return 52+(u<1?34*Math.pow(Math.abs(Math.cos((u)*3.1416)),1.5)*(u>.5?1:.55)+6:0)};for(let i=-30;i<34;i++){const z0=250+i*28,z1=z0+28,a=top(i*28),b=top(i*28+28);for(const x of [bx-10,bx+10]){beam([x,44,z0],[x,44,z1],2.2,[.05,.075,.06]);beam([x,a,z0],[x,b,z1],1.8,[.05,.075,.06]);beam([x,44,z0],[x,a,z0],1.1,[.05,.075,.06]);beam([x,44,z0],[x,b,z1],1,[.05,.075,.06])}lamp(bx,51,z0,'s',1);if(i%7===0)box(bx,z0,24,8,-3,44,STONE)}
  for(const z of [-10,510])for(const x of [bx-10,bx+10])lamp(x,96,z,'r',1.7);
  /* south shore */
  for(let i=0;i<130;i++){const x=rr(-2300,2300);box(x,rr(1010,1300),rr(16,46),rr(16,30),2,rr(7,34),STONE,M(1,rr(.1,.25),3.4));if(i%2)lamp(rr(-2300,2300),rr(5,14),rr(1002,1200),R()<.75?'s':'w',.9)}for(let i=0;i<70;i++)tree(rr(1250,1890),rr(205,620),rr(9,15),1);
  // streets, seen as strings of sodium lamps
  for(let i=0;i<16;i++){const x=-900+i*112;for(let z=-170;z>-1500;z-=46)lamp(x+(-z-170)*.09,8,z,R()<.86?'s':'w',.75)}for(let z=-200;z>-1500;z-=130)for(let x=-1000;x<1100;x+=44)lamp(x,8,z,R()<.86?'s':'w',.75)}
/* ---------- materials ---------- */
const cityMat=mirror=>new THREE.ShaderMaterial({uniforms:U,side:mirror?THREE.BackSide:THREE.FrontSide,vertexShader:`attribute vec3 aC;attribute vec4 aM;varying vec3 vP,vN,vC;varying vec2 vU;varying vec4 vM;varying float vD;uniform float uWL;
 void main(){vP=position;vN=normal;vC=aC;vU=uv;vM=aM;vec3 q=position;${mirror?'q.y=2.*uWL-q.y;':''}vec4 w=modelViewMatrix*vec4(q,1.);vD=length(w.xyz);gl_Position=projectionMatrix*w;}`,
 fragmentShader:`uniform float uRed,uGain,uWL,uFill;uniform vec3 uMoon,uSign;varying vec3 vP,vN,vC;varying vec2 vU;varying vec4 vM;varying float vD;${NS}
 void main(){vec3 n=normalize(vN);vec3 c=vC;float ty=vM.x,sd=vM.y;if(ty>1.5&&ty<2.5){gl_FragColor=vec4(vec3(.9,.95,1.)*.5*uGain,1.);return;}
  float g=.62+.6*fb(vP.xz*.05+vP.y*.07+sd*30.);if(ty>2.5&&ty<3.5){float st=vn(vec2(vU.x*1.3+sd*9.,vU.y*.05));c*=mix(.42,1.1,smoothstep(.28,.62,st))*(1.-.14*step(.93,fract(vU.y/1.6)));c=mix(c,vec3(.10,.045,.022),smoothstep(.62,.8,vn(vec2(vU.x*2.2+sd*4.,vU.y*.09+3.)))*.7);}
  c*=g;float wall=1.-abs(n.y);vec3 em=vec3(0.);
  if((ty==1.||ty==4.)&&wall>.5){float fw=ty==4.?1.5:2.5,aa=clamp(1.6-vD*.0011,0.,1.);vec2 cell=vec2(floor(vU.x/fw),floor(vU.y/vM.w)),f=vec2(fract(vU.x/fw),fract(vU.y/vM.w));
   float win=ty==4.?step(.06,f.x)*step(.22,f.y):step(.24,f.x)*step(f.x,.76)*step(.3,f.y)*step(f.y,.82);float r=h1(cell+sd*91.),fl=h1(vec2(cell.y,sd*53.)),bay=h1(vec2(floor(cell.x/4.),cell.y)+sd*17.);
   float on=step(1.-vM.z*(ty==4.?.42:.5),r)+step(1.-vM.z*.26,bay);on=min(on,1.)*step(.06,fl)*step(.001,vM.z);vec3 wc=mix(vec3(1.,.62,.28),mix(vec3(1.,.84,.6),vec3(.72,.9,1.),step(.8,h1(cell+3.3))),h1(cell+7.));
   c=mix(c,c*.22+vec3(.002,.003,.004),win*.85);em+=wc*on*win*(.03+.42*pow(h1(cell+1.7),2.2))*mix(.6,1.,aa);}
  float m=max(0.,dot(n,uMoon));vec3 L=vec3(.62,.75,1.)*(m*.115+.012+.010*max(0.,n.y))+vec3(.7,.8,1.)*uFill*(.45+.55*max(0.,n.z))+vec3(1.,.55,.22)*.050*exp(-max(vP.y,0.)/16.)*(vP.z<-120.?1.:.35)*(.4+.6*wall);
  vec3 sl=uSign-vP;float sd2=dot(sl,sl);L+=vec3(1.,.055,.02)*uRed*(max(0.,dot(n,normalize(sl)))*.9+.12)*430./(sd2+500.);
  vec3 o=c*L*2.2+em*.42;vec3 d=normalize(vP-cameraPosition+vec3(0.));float hz=fogA(vP,vD);vec3 fc=hazeC(normalize(vec3(vP.x-16.,0.,vP.z-16.)))*mix(1.05,.20,smoothstep(8.,75.,vP.y))+vec3(1.,.055,.02)*uRed*30./(sd2+2600.);o=mix(o,fc,hz)+em*.30*hz*(1.-hz*.6);
  ${mirror?'float rp=vn(vec2(vP.x*.35+vP.z*.12,vP.y*.9+uT*.7));o*=.34+.5*rp;':''}
  gl_FragColor=vec4(o*uGain,1.);}`});
const sky=()=>new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:`uniform float uRed,uGain;uniform vec3 uMoon,uSign;varying vec3 vD;${NS}
 void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(vec3(.0052,.0085,.0165),vec3(.0011,.0020,.0052),smoothstep(0.,.55,y));{float bk=fb(vec2(atan(d.x,-d.z)*2.6+uT*.0016,y*5.-uT*.001));c=mix(hazeC(d)*(1.15+.9*bk+1.1*smoothstep(.35,1.,-d.z)),c,smoothstep(.03,.34+.24*bk,y));}
  // stars: three sizes, none of them near the glow
  vec3 q=abs(d);vec2 uv=q.y>max(q.x,q.z)?d.xz/q.y:q.x>q.z?d.zy/q.x+vec2(d.x>0.?7.:13.,0.):d.xy/q.z+vec2(d.z>0.?19.:29.,0.);float mw=exp(-pow(dot(d,normalize(vec3(.75,.35,.56)))*3.6,2.));float st=0.;
  for(int k=0;k<3;k++){float sc=k==0?46.:k==1?92.:170.;vec2 p=uv*sc,i=floor(p),f=fract(p)-.5;float r=h1(i+float(k)*37.),th=k==0?.965:k==1?.93:.88-.10*mw;if(r>th){vec2 o=vec2(h1(i+3.),h1(i+5.))-.5;float s=length(f-o*.7),b=pow((r-th)/(1.-th),2.)*.9+.12;st+=b*exp(-s*s*(k==0?150.:k==1?70.:34.))*(k==0?1.:k==1?.42:.17)*(.75+.25*sin(uT*(2.+r*5.)+r*90.));}}
  float mu=dot(d,uMoon);vec2 cw=d.xz/max(y+.12,.08);float cl=fb(cw*1.1+uT*vec2(.004,.0022)),cl2=fb(cw*3.1+uT*vec2(.007,.003)+5.);float cd=smoothstep(.50,.80,cl*.75+cl2*.3)*smoothstep(.02,.2,y);
  c+=vec3(.0028,.0033,.005)*mw*(.4+fb(uv*5.))*smoothstep(.1,.5,y);
  vec3 stc=mix(vec3(.75,.86,1.),vec3(1.,.86,.68),h1(floor(uv*46.)+9.));c+=stc*st*.21*smoothstep(.10,.38,y)*(1.-cd*.9)*(1.-smoothstep(.985,.9985,mu));
  // the moon, a few days before full, and the ring round it
  float R0=.9997;vec3 mr=normalize(cross(vec3(0.,1.,0.),uMoon)),mt=cross(uMoon,mr);vec2 mp=vec2(dot(d,mr),dot(d,mt))/.0262;float ml=length(mp);
  if(ml<1.&&mu>0.){float z=sqrt(1.-ml*ml),mar=fb(mp*1.7+4.)*1.05+.25*fb(mp*5.);float ph=smoothstep(-.12,.35,dot(vec3(mp,z),normalize(vec3(.42,.12,.9))));c=mix(c,vec3(1.,.96,.87)*(.34+.9*smoothstep(.62,.36,mar))*ph*1.15+vec3(.004,.006,.01),smoothstep(1.,.965,ml)*(1.-cd*.55));}
  float ha=max(0.,1.-mu);c+=vec3(.55,.68,.95)*(.036*exp(-ha*520.)+.013*exp(-ha*70.)+.0045*exp(-ha*9.))+vec3(.42,.5,.7)*.0042*exp(-pow((acos(clamp(mu,-1.,1.))-.385)/.012,2.));
  c+=cd*(vec3(.006,.0078,.0118)+vec3(.62,.72,.95)*(.05*exp(-ha*30.)+.009*exp(-ha*4.))*(1.2-cl)+vec3(.010,.0055,.0025)*max(0.,-d.z)*(1.-y))*smoothstep(.0,.3,y+.05);
  vec3 sd=normalize(uSign-vec3(16.,40.,16.));c+=vec3(1.,.05,.02)*uRed*(.010*pow(max(0.,dot(d,sd)),14.)+cd*.012*pow(max(0.,dot(d,sd)),4.));
  gl_FragColor=vec4(c*uGain,1.);}`});
const riverMat=()=>new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:'varying vec3 vP;varying vec3 vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform float uRed,uGain;uniform vec3 uMoon,uSign;varying vec3 vP,vW;${NS}
 float w(vec2 p){return vn(p*.09+uT*vec2(.05,.02))*1.6+vn(p*.31-uT*vec2(.12,.07))*.6+vn(p*1.1+uT*vec2(.3,-.2))*.22;}
 void main(){vec3 v=normalize(vW-cameraPosition);float D=length(vW-cameraPosition);vec2 p=vW.xz;float e=.6+D*.004;float a=w(p),b=w(p+vec2(e,0.)),c=w(p+vec2(0.,e));float k=.16/(1.+D*.0013);vec3 n=normalize(vec3((a-b)/e*k*3.,1.,(a-c)/e*k*3.));
  vec3 r=reflect(v,n);r.y=abs(r.y);float f=.03+.97*pow(1.-max(0.,-dot(v,n)),5.);vec3 sk=mix(hazeC(r),vec3(.0016,.0028,.0066),smoothstep(0.,.5,r.y));float mu=max(0.,dot(r,uMoon));
  vec3 o=sk*f+vec3(.8,.88,1.)*(pow(mu,900.)*1.5+pow(mu,90.)*.05)*(.3+f);
  vec3 sl=uSign-vec3(vP.x,0.,vP.z),sm=normalize(sl);o+=vec3(1.,.05,.02)*uRed*(pow(max(0.,dot(r,sm)),60.)*.22+pow(max(0.,dot(r,sm)),8.)*.012);
  float hz=1.-exp(-D*.0017*(.6+.8*fb(vP.xz*.0035+vec2(uT*.004,-uT*.0016))));o=mix(o,hazeC(normalize(vec3(v.x,0.,v.z))),hz);gl_FragColor=vec4(o*uGain,mix(mix(.72,.42,smoothstep(.02,.35,f)),1.,hz));}`});
const lampMat=mirror=>new THREE.ShaderMaterial({uniforms:{...U,uPx:{value:900}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 aC;attribute float aS;uniform float uPx,uWL,uT;varying vec3 vC;varying float vK;
 void main(){vec3 q=position;${mirror?'q.y=2.*uWL-q.y;q.x+=sin(uT*1.7+q.z)*.5;':''}vec4 v=modelViewMatrix*vec4(q,1.);float d=max(-v.z,1.);gl_Position=projectionMatrix*v;float px=uPx*aS*${mirror?'4.2':'2.6'}/d;gl_PointSize=clamp(px,2.2,46.);vK=min(1.,px/2.2);vC=aC*exp(-d*.0014)*(.86+.14*sin(uT*9.+q.x*3.))*step(.1,d);}`,
 fragmentShader:`uniform float uGain;varying vec3 vC;varying float vK;void main(){vec2 p=(gl_PointCoord-.5)*2.;${mirror?'p.x*=3.4;':''}float r=dot(p,p);gl_FragColor=vec4(vC*(exp(-r*${mirror?'3.':'22.'})*${mirror?'.10':'1.25'}+exp(-r*4.)*${mirror?'.0':'.10'})*vK*uGain,1.);}`});
const fogMat=()=>new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec3 vP;varying float vD;void main(){vP=position;vec4 w=modelViewMatrix*vec4(position,1.);vD=length(w.xyz);gl_Position=projectionMatrix*w;}',
 fragmentShader:`uniform float uRed,uGain;uniform vec3 uMoon,uSign;varying vec3 vP;varying float vD;${NS}
 void main(){vec2 p=vP.xz*.006+uT*vec2(.012,.004)+vP.y*.3;float a=fb(p)*.7+fb(p*3.3+uT*.01)*.35;float r=length(vP.xz-vec2(16.,16.));a=smoothstep(.34,.70,a)*smoothstep(1500.,500.,r)*smoothstep(4.,60.,vD);vec3 sl=uSign-vP;gl_FragColor=vec4((vec3(.0085,.0115,.017)+vec3(1.,.05,.02)*uRed*26./(dot(sl,sl)+900.)*.9)*uGain,a*.5);}`});
/* ---------- the sign ---------- */
const LET={F:[[[0,0],[0,1],[.62,1]],[[0,.52],[.5,.52]]],A:[[[0,0],[.33,1],[.66,0]],[[.13,.36],[.53,.36]]],R:[[[0,0],[0,1],[.4,1],[.6,.88],[.6,.64],[.4,.52],[0,.52]],[[.3,.52],[.64,0]]],I:[[[0,0],[0,1]]],N:[[[0,0],[0,1],[.6,0],[.6,1]]],E:[[[.6,0],[0,0],[0,1],[.6,1]],[[0,.52],[.48,.52]]],D:[[[0,0],[0,1],[.36,1],[.62,.76],[.62,.24],[.36,0],[0,0]]],H:[[[0,0],[0,1]],[[.62,0],[.62,1]],[[0,.52],[.62,.52]]],O:[[[.2,0],[.46,0],[.66,.25],[.66,.75],[.46,1],[.2,1],[0,.75],[0,.25],[.2,0]]],' ':[],V:[[[0,1],[.33,0],[.66,1]]],S:[[[.6,.86],[.44,1],[.17,1],[0,.86],[0,.65],[.14,.53],[.46,.47],[.6,.35],[.6,.14],[.44,0],[.15,0],[0,.14]]]},LW={V:.66,S:.6,I:.0,' ':.3,A:.66,R:.64,D:.62,O:.66,H:.62};
function neon(text,h){const pts=[];let x=0,was='';for(const c of text){if(was==='F'&&c==='A')x-=.22*h;was=c;for(const s of LET[c])pts.push(s.map(([a,b])=>V(x+a*h,b*h,0)));x+=((LW[c]??.6)+.24)*h}const w=x-.24*h,parts=[];const g=new THREE.BufferGeometry(),p=[],n=[],I_=[];
  const tube=(a,b,r)=>{const m=new THREE.CylinderGeometry(r,r,a.distanceTo(b),8,1),q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());m.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,V(1,1,1)));const k=p.length/3;p.push(...m.attributes.position.array);n.push(...m.attributes.normal.array);for(const i of m.index.array)I_.push(i+k)};
  for(const s of pts)for(let i=1;i<s.length;i++)for(const o of [-.045*h,.045*h]){const a=s[i-1].clone(),b=s[i].clone(),d=b.clone().sub(a).normalize(),e=V(-d.y,d.x,0).multiplyScalar(o);tube(a.add(e),b.add(e),h*.016)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p.map((v,i)=>i%3?v:v-w/2),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(I_);
  const back=[];for(const s of pts)for(let i=1;i<s.length;i++)back.push([s[i-1].clone().setX(s[i-1].x-w/2),s[i].clone().setX(s[i].x-w/2)]);return {g,w,back}}
/** Where the moon hangs: west of the tower while you are inside, over the river end for the title. */
export const moonAt=(x,y,z)=>MOON.set(x,y,z).normalize();
export const CITY={group:null,shell:null,sign:null,v:0,a:0,b:0,phase:0,built:false};
const signMat=k=>new THREE.ShaderMaterial({uniforms:{...U,uV:U[k]},vertexShader:'varying vec3 vN,vV;void main(){vN=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);vV=v.xyz;gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float uV,uGain;varying vec3 vN,vV;void main(){float f=max(0.,dot(normalize(vN),normalize(-vV)));gl_FragColor=vec4((mix(vec3(.05,.004,.003),vec3(.018,.004,.003),f)*.12+vec3(1.,.045,.02)*uV*(1.3+1.9*f)+vec3(1.,.30,.20)*uV*f*f*f*.5)*uGain,1.);}'});
export function buildCity(){if(CITY.built)return;CITY.built=true;const G=CITY.group=new THREE.Group();scene.add(G);
  // one sign on the roof of the wing. In the game it is turned to the city; for the title and the ending, which are shot from
  // the river, the same sign is mounted the other way round so that it reads, with downtown behind it
  const s=CITY.sign=new THREE.Group();s.position.copy(SIGNPOS);const rows=[['FARINE',9.4,1.8,'uA'],['FIVE ROSES',7.6,-9,'uB']],bk=[];
  for(const [t,h,y,k] of rows){const n=neon(t,h),m=new THREE.Mesh(n.g,signMat(k));m.position.set(0,y,0);s.add(m);for(const [a,b] of n.back)bk.push([a.setY(a.y+y).setZ(-.6),b.setY(b.y+y).setZ(-.6),h*.13])}
  const frame=ry=>{const toW=v=>v.clone().applyAxisAngle(V(0,1,0),ry).add(SIGNPOS).toArray(),W=27;for(const [a,b,t] of bk)beam(toW(a),toW(b),t,[.05,.045,.042]);
    for(let i=0;i<=8;i++){const x=-W+i*W/4;beam(toW(V(x,-32.6,-2.2)),toW(V(x,12.5,-1.6)),.42,STEEL);beam(toW(V(x,-32.6,-10)),toW(V(x,2,-1.8)),.36,STEEL);if(i<8)for(let j=0;j<6;j++){const y=-32+j*7.4;beam(toW(V(x,y,-2)),toW(V(x+W/4,y+7.4,-1.9)),.2,STEEL)}}for(let j=0;j<=6;j++)beam(toW(V(-W,-32+j*7.4,-2)),toW(V(W,-32+j*7.4,-2)),.26,STEEL)};
  world();
  G.add(s);
  const mk=(from,to,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UVs,2));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,3));g.setAttribute('aM',new THREE.Float32BufferAttribute(MT,4));g.setIndex(I);return g};
  const g=mk(),city=new THREE.Mesh(g,cityMat(false)),mir=new THREE.Mesh(g,cityMat(true));mir.renderOrder=-8;city.renderOrder=-6;G.add(mir,city);
  const fresh=()=>{P.length=Nn.length=UVs.length=C.length=MT.length=I.length=0;nv=0},pair=()=>{const g=mk(),o=new THREE.Group(),a=new THREE.Mesh(g,city.material),b=new THREE.Mesh(g,mir.material);b.renderOrder=-8;o.add(a,b);G.add(o);return o};
  fresh();frame(Math.PI);CITY.toCity=pair();fresh();frame(0);CITY.toRiver=pair();
  // the tower we are in, for when we are not
  fresh();const T0=[.30,.295,.27];box(16.9,16.9,34.6,34.6,-3.4,72,T0,M(3,0));for(const [x,z,w,d] of [[16.9,-.5,27,.5],[16.9,34.3,27,.5],[-.5,16.9,.5,27],[34.3,16.9,.5,27]])for(const y of [63.4,57.4,49.2,45.2,37.4,15.4,7.6])box(x,z,w,d,y,y+2.1,[.03,.035,.04],M(1,0,2.1));box(16.9,16.9,36,36,72,73,CONC);box(10,20,12,10,73,79,CONC,M(1,0,4));for(const [x,z] of [[3,3],[30,4],[29,30]])beam([x,73,z],[x,82,z],.3,STEEL);
  for(let i=0;i<7;i++)beam([35.2,8+i*4,1.5],[35.2,8+i*4,30],.35,STEEL);CITY.shell=pair();
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lights.flatMap(l=>l.slice(0,3)),3));lg.setAttribute('aC',new THREE.Float32BufferAttribute(lights.flatMap(l=>l.slice(3,6)),3));lg.setAttribute('aS',new THREE.Float32BufferAttribute(lights.map(l=>l[6]),1));
  const lp=new THREE.Points(lg,lampMat(false)),lm=new THREE.Points(lg,lampMat(true));lm.renderOrder=-7;lp.renderOrder=-3;G.add(lp,lm);CITY.px=[lp.material,lm.material];
  const rv=new THREE.Mesh(new THREE.PlaneGeometry(6400,6400,1,1),riverMat());rv.geometry.rotateX(-Math.PI/2);rv.position.y=-3.2;rv.renderOrder=-5;G.add(rv);
  const sk=new THREE.Mesh(new THREE.SphereGeometry(100,48,32),sky());sk.renderOrder=-10;G.add(sk);
  const fm=fogMat();for(const y of [2,7,13,21]){const f=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000,1,1).rotateX(-Math.PI/2).translate(0,y,0),fm);f.renderOrder=-2;G.add(f)}
  // the beacon: four beams that take most of a minute to come round
  const bg=new THREE.ConeGeometry(26,1100,20,1,true).translate(0,-550,0).rotateZ(Math.PI/2),bm=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:'varying vec3 vP,vN,vV;void main(){vP=position;vN=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);vV=v.xyz;gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float uGain;varying vec3 vP,vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV))),x=abs(vP.x)/1100.;gl_FragColor=vec4(vec3(.8,.9,1.)*pow(f,1.5)*pow(max(0.,1.-x),1.6)*.0105*uGain,1.);}'});CITY.beacon=new THREE.Group();for(let i=0;i<4;i++){const m=new THREE.Mesh(bg,bm);m.rotation.y=i*Math.PI/2;CITY.beacon.add(m)}CITY.beacon.position.set(-46,197,-1060);CITY.beacon.renderOrder=-4;G.add(CITY.beacon);
  G.traverse(o=>{o.frustumCulled=false;if(o.isMesh||o.isPoints)o.matrixAutoUpdate=true})}
/** Puts the city at the right height for the floor we are on. */
export function cityAt(h,{outside=false,shown=true}={}){const G=CITY.group;G.visible=shown;G.position.y=-h;CITY.shell.visible=CITY.toRiver.visible=outside;CITY.toCity.visible=!outside;CITY.sign.rotation.y=outside?0:Math.PI;U.uFill.value=outside?.075:0;U.uH.value=h}
/** The sign's rhythm: first name, second name, both, dark. Soft flashes ease in and out and never drop to black. */
export function tickCity(dt,H=900){U.uT.value=(U.uT.value+dt)%2000;CITY.phase=(CITY.phase+dt/4.4)%1;const q=CITY.phase*4,st=Math.floor(q),A=st===0||st===2?1:0,B=st===1||st===2?1:0,soft=OPT.soft,flick=!soft&&Math.random()<.04?.55:1;
  CITY.a=damp(CITY.a,A*flick,soft?3.2:26,dt);CITY.b=damp(CITY.b,B*flick,soft?3.2:22,dt);CITY.v=(CITY.a+CITY.b)/2*(soft?.8:1);U.uA.value=CITY.a;U.uB.value=CITY.b;U.uRed.value=CITY.v;CITY.beat=st;
  if(CITY.beacon)CITY.beacon.rotation.y+=dt*.115;for(const m of CITY.px||[])m.uniforms.uPx.value=H}
export const cityGain=v=>U.uGain.value=v;
