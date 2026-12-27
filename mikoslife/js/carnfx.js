// ============================================================================
//  MIKO - what the carnival does to your eyes (2026-12-24, the owner: "if you step in, you have an effect that your fov is larger and also you
//  have a sorta vibrant saturation boost effect with all the colors" / "if you ride something your view POV becomes viually trippy but in a cool
//  related way that enhances the asthetic").
//  Two things, one full-screen pass, laid over the finished picture (core.js renderFrame: S.carnFx):
//    - STEPPING IN: as CARNI.k rises the lens opens up to 14 degrees (S.fovAdd, read by main.js's follow camera) and the colours fill up: the
//      dull ones first (vibrance), then all a little, faces held back, whites and greys left alone, the bulbs' own glow a touch wider
//    - A RIDE'S OWN TRIP, one per ride, made of what that ride is:
//        swings    ribbons of light in the air round the mast, trailing behind every chair, passing in front of you and behind you
//        carousel  soft pastel echoes of the picture drifting by, the sides mirrored, so the horses ride toward each other
//        tower     the town's lights drawn out into falling stars on the way down, and a spring back when it catches you
//        roundup   the rim folds into a turning kaleidoscope, the middle stays as it is
//        octopus   the colours come apart in waves that go round with the arms
//        ship      the far town bends like water, and the ground is water with the lights in it
//        coaster   ribbons of light wound round the way ahead, rainbow rings to fly through, the lamps drawn out from where one is going
//  OVER ALL OF THEM (2026-12-25, the owner: "when riding the rides, make everything visually feel trippy in a fun and exciting way, make all the color
//  saturation glow and pop more. and sorta be warpy" / "especially in the roller coaster"): the picture itself breathes, twists and ripples (uG.x, uG.y), the
//  colours are pushed to the brim and their hues drift round the edges (uG.z), the lamps glow far wider, and everything bright leaves a trail that flies
//  outward and changes colour as it goes (uG.w: a small picture fed back into itself, FB). FX.pw is how much of it a ride gets: the coaster all, the cups less.
//  The middle of the view stays readable: every trip grows toward the edge. They swell with the music (CARNI.beat), slowly: nothing here
//  flashes. Each ride's shader is its own small program, linked off the main thread as Miko comes near the ride, so none is paid for twice.
//  Outside the fair the pass is not there at all (rt() says null, the picture goes straight to the screen as before).
//  Reduce motion (CTL.calm): no wider lens, a quarter of a trip and nothing bent. Light version (Q.low): the colours only.
//  S.noCarnFx turns all of it off, S.noTrip the trips alone, live. S.noAlive and ?carnival=0 take it away with the fair.
// ============================================================================
import {THREE,S,camera,renderer,compMat,TODS,pointScale,view,clamp,damp} from './core.js';
import {CTL} from './controls.js';
import {Q} from './quality.js';
import {CARNI} from './carnival.js';
import {TOD} from './daytime.js';

export const FOV_ADD=14;
/* k: how far in we are, eased; trip: the ride whose trip is on, w its weight 0..1; r, r2, o: the ride's own numbers (carnplay.js fills them) */
export const FX={k:0,v:0,trip:null,w:0,r:new THREE.Vector4(),r2:new THREE.Vector4(),o:new THREE.Vector3(),breath:0,ms:0,on:false,force:null,pw:0.7,sp:0};
if(typeof window!=='undefined')window.__carnFx=FX;
const TRIPS=['fair','swings','carousel','tower','roundup','octopus','ship','coaster'];

const U={tS:{value:null},tB:{value:null},tD:{value:null},uK:{value:new THREE.Vector4()},uW:{value:new THREE.Vector4()},uR:{value:FX.r},uR2:{value:FX.r2},uO:{value:FX.o},uCam:{value:new THREE.Matrix3()},uV:{value:new THREE.Vector4(1,1,0.05,4000)},uPx:{value:new THREE.Vector2(1,1)},uG:{value:new THREE.Vector4()},tF:{value:null},uDT:{value:1}};

const HEAD_=`
uniform sampler2D tS,tB;uniform highp sampler2D tD;uniform vec4 uK,uW,uR,uR2,uV;uniform vec3 uO;uniform mat3 uCam;uniform vec2 uPx;uniform vec4 uG;uniform sampler2D tF;uniform float uDT;varying vec2 vUv;vec2 WO=vec2(0.0);
/* uK: x how far in, y the glow, z time, w the music's slow breath 0..1. uW: x the trip, y how much it may bend, z its colour, w the beat.
   uV: x tan of half the view's width, y of its height, z near, w far */
vec3 S_(vec2 u){return texture2D(tS,u+WO).rgb;}
float lum(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}
float sq(float x){return x*x;}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0.0,0.6667,0.3333))*6.0-3.0)-1.0,0.0,1.0);}
vec3 scr(vec3 a,vec3 b){return 1.0-(1.0-clamp(a,0.0,1.0))*(1.0-clamp(b,0.0,1.0));}
/* metres to whatever is drawn at u, along its ray */
float dist(vec2 u){float d=texture2D(tD,u+WO).r;float z=uV.z*uV.w/(uV.w-d*(uV.w-uV.z));vec2 p=(u*2.0-1.0)*uV.xy;return z*length(vec3(p,1.0));}
vec3 ray(vec2 u){return normalize(uCam*vec3((u*2.0-1.0)*uV.xy,-1.0));}
/* the way things move on screen (in uv, for a small step) when the eye sinks: straight up seen level, outward from the foot seen from above */
vec2 upDir(vec2 u){vec3 w=vec3(uCam[0].y,uCam[1].y,uCam[2].y);vec2 p=(u*2.0-1.0)*uV.xy;return (w.xy+p*w.z)/uV.xy*0.5;}
/* THE WARP: rings that breathe outward, a slow twist, a ripple like heat, all growing from nothing in the middle */
vec2 warp(vec2 u){float as=uV.x/uV.y,t=uK.z;vec2 p=(u-0.5)*vec2(as,1.0);float r=length(p)*2.0,e=smoothstep(0.10,1.25,r);
  float a=uG.y*e*(0.20*sin(t*0.63)+0.09*sin(t*1.35-r*2.6));float c=cos(a),s=sin(a);p=mat2(c,-s,s,c)*p;
  p*=1.0-uG.x*e*(0.11+0.075*sin(r*5.2-t*2.4)+0.05*uK.w);
  p+=uG.x*e*0.017*vec2(sin(p.y*8.0+t*1.5)+0.55*sin(p.y*17.0-t*2.2),cos(p.x*7.0-t*1.3)+0.55*cos(p.x*15.0+t*1.9));
  return p/vec2(as,1.0)+0.5;}
/* the hue turned by a (radians), the brightness kept */
vec3 turnH(vec3 c,float a){const vec3 k=vec3(0.57735);float q=cos(a);return c*q+cross(k,c)*sin(a)+k*dot(k,c)*(1.0-q);}
vec3 fit(vec3 o){float L=clamp(lum(o),0.0,1.0),n=min(o.r,min(o.g,o.b)),m=max(o.r,max(o.g,o.b));if(n<0.0)o=L+(o-L)*(L/max(L-n,1e-4));if(m>1.0)o=L+(o-L)*((1.0-L)/max(m-L,1e-4));return o;}
/* THE POP: strong colours stronger still, their hue drifting toward the edge, the dark filled with slow oil colours, the lamps' glow wide */
vec3 pop(vec3 c,vec3 b,vec3 f,vec2 p,float r,float e){float k=uG.z,t=uK.z;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),L=lum(c);
  c=fit(mix(vec3(L),c,1.0+k*(0.55+0.55*smoothstep(0.03,0.25,mx-mn))));c=fit(turnH(c,k*e*0.75*sin(t*0.55+r*2.2)));
  c=mix(c,c*c*(3.0-2.0*c),0.30*k);
  float an=atan(p.y,p.x),q=sin(an*3.0+r*4.0-t*0.8)+sin(an*2.0-r*6.0+t*0.55);vec3 oil=hue(fract(0.60+0.10*q+0.05*t+r*0.12));
  c+=oil*k*(0.035+0.15*e)*(0.55+0.45*q*0.5)*(1.0-smoothstep(0.0,0.45,L));
  vec3 g=b/(1.0+0.55*b);g=max(mix(vec3(lum(g)),g,1.8),0.0);c=scr(c,g*k*0.55);
  return scr(c,f*uG.w*(0.30+0.70*e));}
/* THE COLOURS. The dull ones are lifted most, the strong ones hardly; a face (warm, middling) gets half; what is grey or white stays so; and
   nothing is pushed out of range: a colour too bright for the screen gives up its strength, not its hue */
vec3 fair(vec3 c,vec3 b,float k){float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),ch=mx-mn,s=ch/(mx+1e-3),L=lum(c);
  float skin=smoothstep(0.02,0.12,c.r-c.g)*smoothstep(-0.01,0.07,c.g-c.b)*(1.0-smoothstep(0.55,0.78,s))*smoothstep(0.18,0.34,L);
  float col=smoothstep(0.020,0.13,ch);float up=k*col*((1.0-s)*0.95*(1.0-0.55*skin)+0.20*(1.0-0.5*skin));
  vec3 o=mix(vec3(L),c,1.0+up);o+=k*0.035*vec3(0.42,0.10,0.75)*(1.0-smoothstep(0.0,0.40,L))*smoothstep(0.004,0.05,mx);
  vec3 g=b/(1.0+0.8*b);float gl=lum(g);g=max(mix(vec3(gl),g,1.35),0.0);o=o+g*uK.y*k*(1.0-clamp(o,0.0,1.0));
  float m=max(o.r,max(o.g,o.b)),n=min(o.r,min(o.g,o.b)),L2=clamp(lum(o),0.0,1.0);if(n<0.0)o=L2+(o-L2)*(L2/max(L2-n,1e-4));if(m>1.0)o=L2+(o-L2)*((1.0-L2)/max(m-L2,1e-4));return o;}
`;
const TRIP={
fair:`vec3 trip(vec2 u,vec2 p,float r,float e){return S_(u);}`,

/* uR: x the ring's turn, y how fast (0..1), z the seats' height, w how far out they fly. uO: the eye from the mast's foot */
swings:`
vec4 rib(vec3 o,vec3 d,float R,float j,float sd){float a=dot(d.xz,d.xz),b=dot(o.xz,d.xz),c=dot(o.xz,o.xz)-R*R,q=b*b-a*c;if(q<0.0||a<1e-5)return vec4(0.0);q=sqrt(q);vec4 s=vec4(0.0);
  for(int i=0;i<2;i++){float t=(-b+(i==0?-q:q))/a;if(t<0.35||t>sd)continue;vec3 h=o+d*t;float f=atan(h.x,h.z);float n=8.0,k=fract((uR.x-f)/6.28318*n+j*0.37),id=floor((uR.x-f)/6.28318*n+j*0.37);
    float y=uR.z+0.55*sin(f*2.0-uK.z*0.45+j*2.1)+(j-1.0)*0.55,w=(0.07+0.10*uK.w)*(1.0-0.55*k);float x=(h.y-y)/w,x2=(h.y-y-0.34*sin(k*5.0+j))/(w*0.45);
    float tail=exp(-k*2.3)*smoothstep(0.0,0.03,k),g=(exp(-x*x)+0.7*exp(-x2*x2)+0.16*exp(-abs(x)*0.22))*tail;
    g*=smoothstep(0.35,2.0,t)*(1.0-smoothstep(16.0,30.0,t));float m=h1(mod(id+8.0*j,24.0)+3.0);vec3 cc=m<0.30?vec3(1.0,0.16,0.30):m<0.58?vec3(1.0,0.22,0.78):m<0.80?vec3(1.0,0.62,0.16):vec3(0.22,0.62,1.0);
    s.rgb+=(cc+0.55*exp(-x*x*3.0)*tail)*g;}
  return s;}
vec3 trip(vec2 u,vec2 p,float r,float e){vec3 d=ray(u);float sd=dist(u);
  /* at the edges the lamps of the town are drawn out sideways, the way you fly */
  vec3 c=S_(u),m=c;vec2 st=vec2(0.012*uR.y*e*uW.y,0.0);for(int i=1;i<5;i++){float f=float(i);m=max(m,S_(u+st*f)*(1.0-0.17*f));}c=mix(c,m,0.75*uW.x);
  vec3 g=rib(uO,d,uR.w+1.35,0.0,sd).rgb+rib(uO,d,uR.w-1.5,1.0,sd).rgb+rib(uO,d,uR.w+3.4,2.0,sd).rgb*0.8;
  return scr(c,g*uW.x*(0.42+0.48*e)*(0.8+0.2*uK.w));}`,

/* uR: x the turn */
carousel:`
vec3 mir(vec2 u,float w){float q=u.x*2.0-1.0,a=abs(q),k=0.60;if(a<=k)return S_(u);vec2 v=vec2((sign(q)*(2.0*k-a))*0.5+0.5,u.y);return mix(S_(u),S_(v),w);}
vec3 trip(vec2 u,vec2 p,float r,float e){float w=uW.x,b=uW.y,t=uK.z*0.35;
  vec2 q=u-0.5;q*=1.0-0.012*b*w*sin(t*1.3);vec2 v=q+0.5;vec3 c=mir(v,w*b);
  /* three slow echoes, each a little larger than the last and in its own sugar colour, sliding against the turn */
  float s=sin(uR.x),z=cos(uR.x*0.7);vec3 E=vec3(0.0);
  E+=mir(q*0.955+0.5+vec2(0.030*s,0.010*z)*b,w*b)*vec3(1.00,0.62,0.80);
  E+=mir(q*0.910+0.5+vec2(-0.045*z,0.014*s)*b,w*b)*vec3(0.62,0.98,0.86);
  E+=mir(q*0.865+0.5+vec2(0.055*s,-0.016*z)*b,w*b)*vec3(0.78,0.70,1.00);
  vec3 soft=texture2D(tB,v).rgb;soft=soft/(1.0+soft);
  vec3 o=scr(c,max(E*0.42-0.05,0.0)*(0.18+0.62*e)*w);o=mix(o,scr(o,soft*vec3(1.0,0.80,0.90)),0.35*w*(0.5+0.5*uK.w));
  /* a breath of milk in the shadows, toward the edge */
  return mix(o,mix(o,vec3(0.94,0.80,0.92),0.22),w*e);}`,

/* uR: x falling 0..1, y the spring (above 0 drawn out, below 0 squeezed), z how high 0..1, w metres fallen so far */
tower:`
vec3 trip(vec2 u,vec2 p,float r,float e){vec2 d=upDir(u);float w=uW.x,m=0.12+0.88*e;vec2 v=u-d*uR.y*0.10*m*uW.y;vec3 c=S_(v);
  /* the lights, drawn out upward as she drops: every lamp under the pixel leaves a tail through it */
  float L=0.34*uR.x*m*uW.y;if(L>0.002){float j=h2(gl_FragCoord.xy)*0.6;vec3 a=vec3(0.0);for(int i=0;i<12;i++){float f=(float(i)+0.4+j)/12.0;vec3 s=S_(v-d*L*f);float l=lum(s);a=max(a,s*smoothstep(0.30,0.75,l)*(1.0-f)*1.15);}c=scr(c,a*w);}
  /* and stars among them: thin lines in the air round her, holding still on the way up, streaming by on the way down */
  vec3 n=ray(u);float az=atan(n.x,n.z),el=n.y/max(length(n.xz),0.05);vec3 st=vec3(0.0);
  for(int i=0;i<2;i++){float f=float(i),N=46.0+34.0*f,x=az/6.28318*N,id=floor(x),fx=fract(x)-0.5,h=h1(id+f*91.0);float y=el*(1.1+0.5*f)-uR.w*(0.10+0.06*h)+h*7.0,cy=floor(y),fy=fract(y),h3=h1(id*1.7+cy*13.1+f);
    if(h3<0.42)continue;float ln=mix(0.018,0.62,uR.x);float tl=smoothstep(0.0,0.02,fy)*(1.0-smoothstep(ln*0.15,ln,fy));float thin=exp(-sq(fx*(uR.x>0.2?9.0:7.0)+(h-0.5)*2.0)*9.0);
    vec3 cc=mix(vec3(0.75,0.92,1.0),h>0.5?vec3(0.35,0.85,1.0):vec3(1.0,0.80,0.45),0.7);st+=cc*thin*tl*(1.0-smoothstep(1.2,3.5,abs(el)));}
  return scr(c,st*w*(0.10+0.75*e)*(0.35+0.65*max(uR.x,uR.z)));}`,

/* the roller coaster. uR: x how fast (0..1), y the metres run. uR2: the way the car goes. Three ribbons of light wind round the way ahead like the inside of a comet's
   tail and stream back past the car, and every lamp is drawn out from the point one flies toward */
coaster:`
vec3 trip(vec2 u,vec2 p,float r,float e){vec3 d=ray(u),f=normalize(uR2.xyz+vec3(0.0,1e-4,0.0));float w=uW.x,sp=uR.x;vec3 q=f*uCam;vec2 foe=q.z<-0.15?clamp((q.xy/(-q.z*uV.xy))*0.5+0.5,-0.6,1.6):vec2(0.5);
  vec2 dv=(foe-u)*(0.015+0.12*sp)*uW.y*w;float j=h2(gl_FragCoord.xy)*0.7;vec3 c=S_(u),a=c;for(int i=1;i<9;i++){float k=(float(i)+j)/9.0;vec3 s=S_(u+dv*k);a=max(a,s*smoothstep(0.25,0.8,lum(s))*(1.0-0.8*k)*1.1);}c=mix(c,a,w*smoothstep(0.1,0.6,sp));
  vec3 x=normalize(cross(vec3(0.02,1.0,0.03),f)),y=cross(f,x);float cf=dot(d,f),s=sqrt(max(1.0-cf*cf,1e-4)),R=2.7,z=R*cf/s,t=R/s,an=atan(dot(d,y),dot(d,x));if(t<dist(u)){vec3 g=vec3(0.0);
    for(int i=0;i<3;i++){float o=float(i),A=an+o*2.0944+z*0.10-uR.y*0.045,b=abs(mod(A+3.14159,6.28318)-3.14159),wd=0.05+0.03*uK.w;float ln=exp(-sq(b/wd))+0.22*exp(-b/(wd*3.0));float run=0.35+0.9*pow(0.5+0.5*sin((z+uR.y)*0.42+o*2.1),6.0);vec3 cc=o<0.5?vec3(1.0,0.24,0.66):o<1.5?vec3(1.0,0.74,0.24):vec3(0.20,0.82,1.0);g+=(cc+0.5*exp(-sq(b/(wd*0.4))))*ln*run;}
    float rg=z+uR.y,cell=floor(rg/5.5),fr=fract(rg/5.5);vec3 rc=hue(fract(cell*0.137+an/6.28318*0.5));g+=rc*(exp(-sq((fr-0.5)*26.0))*1.5+exp(-sq((fr-0.5)*6.0))*0.30)*(0.72+0.28*cos(an*8.0+cell*1.7+uK.z*2.0));/* a ring every five and a half metres, each its own colour */
    g*=smoothstep(-2.0,3.0,z)*exp(-max(z,0.0)*0.042);c=scr(c,g*w*(0.38+0.62*sp)*(0.40+0.60*e));}
  return c;}`,

/* uR: x the wheel's turn */
roundup:`
vec3 trip(vec2 u,vec2 p,float r,float e){float w=uW.x,r0=0.66-0.05*uK.w;vec3 c=S_(u);float k=smoothstep(r0-0.10,r0+0.16,r)*w*uW.y;
  if(k>0.001){float sg=6.28318/12.0,a=atan(p.y,p.x)+uR.x*0.35,n=floor(a/sg),f=abs(mod(a,sg*2.0)-sg);/* each slice the mirror of the next: no seams */
    float b=f-uR.x*0.21,q=r0-(r-r0)*0.80;q=abs(q)+0.04;vec2 z=vec2(cos(b),sin(b))*q*0.95;vec2 v=z/vec2(uV.x/uV.y,1.0)*0.5+0.5;
    vec3 g=S_(v);float L=lum(g);g=mix(g,L*(0.45+1.15*hue(fract(n/12.0+0.08*uK.z*0.5+r*0.25))),0.30);
    float edge=smoothstep(0.0,0.05,f)*smoothstep(0.0,0.05,sg-f);g=g*(0.90+0.10*edge)+vec3(1.0,0.72,0.35)*(1.0-edge)*0.10;
    c=mix(c,g*1.06,k*0.92);}
  /* the rim itself: a fine bright line where the picture folds */
  float ln=exp(-sq((r-r0)*46.0));return scr(c,vec3(1.0,0.66,0.30)*ln*0.22*w*uW.y);}`,

/* uR: x the hub's turn, y the arms' rise (carnival.js: an arm at angle f stands at sin(y + 2 f)) */
octopus:`
vec3 trip(vec2 u,vec2 p,float r,float e){vec3 n=ray(u);float f=atan(n.x,n.z)-uR.x,w=uW.x,m=0.16+0.84*e;
  float a=sin(uR.y+f*2.0),b=sin(uR.y*0.8+f*3.0-r*3.2);vec2 d=upDir(u);vec2 o=(d*a*0.021+vec2(d.y,-d.x)*b*0.013)*m*w*uW.y;
  /* seven looks along the way the colours come apart, each through its own part of the rainbow */
  vec3 c=vec3(0.0),s=vec3(0.0);for(int i=0;i<7;i++){float t=float(i)/6.0;vec3 g=vec3(smoothstep(0.55,0.0,t),1.0-smoothstep(0.0,0.42,abs(t-0.5)),smoothstep(0.45,1.0,t));c+=S_(u+o*(t*2.0-1.0)*1.35)*g;s+=g;}c/=s;
  /* a thin film over the edges, its bands rising and sinking with the arms */
  float v=0.5+0.5*sin(f*8.0+r*7.0+a*2.6-uK.z*0.8);vec3 fl=mix(vec3(0.10,0.95,0.82),vec3(1.0,0.28,0.52),v);
  return scr(c,fl*(0.05+0.22*lum(c))*e*w*(0.7+0.3*uK.w));}`,

/* uR: x the swing's angle, y how hard it goes, z the ground's height. uO: the eye from the ship's foot (metres) */
ship:`
vec3 trip(vec2 u,vec2 p,float r,float e){vec3 n=ray(u);float w=uW.x,sd=dist(u),far=smoothstep(9.0,30.0,sd),az=atan(n.x,n.z),t=uK.z,el=n.y;vec2 d=upDir(u);
  /* the horizon: long swells with short ones on their backs, strongest where sky meets town, and it leans with the ship */
  float h=exp(-el*el*16.0);float wv=0.60*sin(az*5.0+t*0.9)+0.32*sin(az*13.0-t*1.5)+0.16*sin(az*29.0+t*2.3);
  vec2 o=d*(wv*0.030*h*(0.30+0.70*e)+uR.x*p.x*abs(p.x)*0.045*h)*far*w*uW.y;vec3 c=S_(u+o);
  /* the ground is water: whatever stands on it hangs in it upside down, broken by the ripples */
  float y=uO.y+n.y*sd;float fl=(1.0-smoothstep(0.10,0.55,abs(y)))*smoothstep(0.02,0.10,-n.y)*w;
  if(fl>0.01){vec3 g=uO+n*sd;float rp=sin(g.x*2.1+t*1.6+sin(g.z*1.3+t))*0.5+sin(g.z*3.3-t*1.2+sin(g.x*1.9))*0.5;
    vec3 m=vec3(n.x+rp*0.035,-n.y,n.z+rp*0.030)*uCam;/* (the mirrored ray, into the eye's own frame) */vec3 q=c;if(m.z<-0.05){vec2 v=m.xy/-m.z/uV.xy*0.5+0.5;v.y+=rp*0.006;vec2 in2=smoothstep(vec2(0.0),vec2(0.06),v)*(1.0-smoothstep(vec2(0.94),vec2(1.0),v));q=mix(c*0.55+vec3(0.0,0.035,0.05),S_(clamp(v,0.0,1.0))*vec3(0.62,0.90,1.0),in2.x*in2.y*0.85);}
    float cs=pow(0.5+0.5*rp,7.0);c=mix(c,q+vec3(0.18,0.62,0.66)*cs*0.20,fl*0.72*(0.45+0.55*max(e,0.25)));}
  /* foam light running along the bent line */
  float ln=exp(-sq((el-wv*0.03*uW.y)*24.0))*far;return scr(c,vec3(0.25,0.80,0.90)*ln*0.13*(0.4+0.6*e)*w);}`
};
const MAIN=`
void main(){vec2 u=vUv,p=vec2((u.x*2.0-1.0)*uV.x/uV.y,u.y*2.0-1.0);float r=length(p),e=smoothstep(0.30,1.25,r);
  if(uG.x+abs(uG.y)>0.001)WO=warp(u)-u;
  vec3 c=trip(u,p,r,e),b=texture2D(tB,clamp(u+WO,0.0,1.0)).rgb;c=fair(c,b,clamp(uK.x+0.30*uW.z,0.0,1.3));if(uG.z>0.001)c=pop(c,b,texture2D(tF,u).rgb,p,r,e);
  c+=(h2(gl_FragCoord.xy+fract(uK.z)*61.0)-0.5)/255.0;gl_FragColor=vec4(c,1.0);}`;

// ---------------------------------------------------------------- the programs: each linked off the main thread, used once it is there
const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));G.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),scn=new THREE.Scene(),quad=new THREE.Mesh(G);quad.frustumCulled=false;scn.add(quad);
/* the trail: last frame's trail, a little larger, turned and a shade further round the colours, with this frame's lamps laid in */
const FBM=new THREE.ShaderMaterial({name:'carnfx_trail',uniforms:{...U,tP:{value:null},uZ:{value:new THREE.Vector4(0.5,0.5,0.02,0.01)}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader:HEAD_+`uniform sampler2D tP;uniform vec4 uZ;void main(){vec2 as=vec2(uV.x/uV.y,1.0),q=(vUv-uZ.xy)*as;float a=uZ.w*uDT,c=cos(a),s=sin(a);q=mat2(c,-s,s,c)*q*(1.0-uZ.z*uDT);vec3 o=texture2D(tP,q/as+uZ.xy).rgb;o=max(turnH(o,0.055*uDT),0.0)*pow(0.905,uDT)-0.004*uDT;
  WO=warp(vUv)-vUv;vec3 n=S_(vUv);float L=lum(n),m=max(n.r,max(n.g,n.b));n=max(mix(vec3(L),n,1.7),0.0)*smoothstep(0.50,0.95,m);gl_FragColor=vec4(clamp(max(o,n*0.75),0.0,1.0),1.0);}`});
const qF=new THREE.Mesh(G,FBM);qF.frustumCulled=false;const scF=new THREE.Scene();scF.add(qF);let FB=null,fbLast=0,fbOn=false;
function trail(){const w=Math.max(2,view.oW>>1),h=Math.max(2,view.oH>>1);if(!FB)FB=[0,1].map(()=>new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false}));if(FB[0].width!==w||FB[0].height!==h)for(const t of FB)t.setSize(w,h);
  const now=performance.now();U.uDT.value=clamp((now-fbLast)/16.67,0.2,4);fbLast=now;const ac=renderer.autoClear;renderer.autoClear=false;if(!fbOn){for(const t of FB){renderer.setRenderTarget(t);renderer.clear();}fbOn=true;}
  FBM.uniforms.tP.value=FB[0].texture;U.tF.value=null;renderer.setRenderTarget(FB[1]);renderer.render(scF,cam);FB.reverse();U.tF.value=FB[0].texture;renderer.autoClear=ac;}
const PRG={};/* id: {m, ok} */
export function warm(id){if(PRG[id]||!TRIP[id])return PRG[id];const m=new THREE.ShaderMaterial({name:'carnfx_'+id,uniforms:U,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:HEAD_+TRIP[id]+MAIN,depthTest:false,depthWrite:false});
  const P=PRG[id]={m,ok:false,bad:false};const s=new THREE.Scene(),q=new THREE.Mesh(G,m);q.frustumCulled=false;s.add(q);
  const fin=()=>{try{const pr=renderer.properties.get(m).currentProgram,gl=renderer.getContext();P.ok=!!(pr&&pr.program&&gl.getProgramParameter(pr.program,gl.LINK_STATUS));P.bad=!P.ok;if(P.bad)console.warn('[carnfx] '+id+' did not link');}catch(e){P.bad=true;console.warn('[carnfx]',id,e);}};
  if(renderer.compileAsync)renderer.compileAsync(s,cam).then(fin).catch(e=>{P.bad=true;console.warn('[carnfx]',id,e);});else{renderer.compile(s,cam);fin();}return P;}
export const ready=id=>!!(PRG[id]&&PRG[id].ok);

// ---------------------------------------------------------------- once a frame (carnplay.js), before the camera
/* a spring just short of overshooting, about 1.2 s from one side to the other, so a step in and a step back never jump */
const OM=3.6;let psSet=false,sp=0;
export function fxTick(dt){const cal=!!CTL.calm,off=S.noCarnFx||S.indoor||!CARNI.on;const want=off?0:FX.force??clamp(CARNI.k,0,1);
  const a=OM*OM*(want-FX.k)-2*OM*FX.v;FX.v+=a*dt;FX.k=clamp(FX.k+FX.v*dt,0,1);if(want===0&&FX.k<0.002&&Math.abs(FX.v)<0.01){FX.k=0;FX.v=0;}
  if(!FX.trip||off)FX.w=off?0:damp(FX.w,0,2.4,dt);if(FX.w<0.002&&!FX.trip)FX.w=0;
  S.fovAdd=cal||off?damp(S.fovAdd||0,0,5,dt):FOV_ADD*FX.k;if(S.fovAdd<0.01)S.fovAdd=0;
  /* the wider lens: the points of light (halos, bulbs) are sized for the lens the window was opened with, so they are told */
  if(S.fovAdd>0.05||FX.w>0){pointScale.value=view.H/(2*Math.tan(camera.fov*Math.PI/360));psSet=true;}else if(psSet){psSet=false;pointScale.value=view.H/(2*Math.tan(camera.fov*Math.PI/360));}
  /* the breath: once a bar at 120, never quicker than once a second whatever the music does, and deeper when it is loud */
  const B=CARNI.beat||{};sp=damp(sp,clamp(B.energy??0.4,0,1),1.5,dt);let per=1;while((B.bpm||120)/60/per>1)per*=2;const ph=((B.t||0)/per)%1;FX.breath=(0.5-0.5*Math.cos(ph*Math.PI*2))*(0.45+0.55*sp);}

// ---------------------------------------------------------------- the pass itself (core.js calls rt() just before the last draw, draw() after it)
let RT=null,shown='fair';
S.carnFx={
  /* where the finished picture should go instead of the screen, or null: then nothing here runs */
  rt(){FX.on=false;if(S.noCarnFx||(FX.k<0.004&&FX.w<0.004))return null;let id=FX.trip||FX.last;if(id&&!(FX.w>0.004&&!S.noTrip&&!Q.low&&ready(id)))id=null;if(!id){if(!ready('fair')){warm('fair');return null;}id='fair';}shown=id;
    const w=view.oW,h=view.oH;if(!RT){RT=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false});RT.texture.wrapS=RT.texture.wrapT=THREE.MirroredRepeatWrapping;}
    if(RT.width!==w||RT.height!==h)RT.setSize(w,h);FX.on=true;return RT;},
  draw(){const t0=performance.now(),cu=compMat.uniforms,cal=!!CTL.calm,nuit=TODS.look==='nuit'||TODS.look==='starry',day=TOD.dayK??0;
    U.tS.value=RT.texture;U.tB.value=cu.tB.value;U.tD.value=cu.tD.value;
    const k=FX.k*(nuit?0.30:1)*(1-0.22*day);U.uK.value.set(k,nuit?0.10:0.34*(1-0.7*day),performance.now()/1000%1000,FX.breath);
    const w=shown==='fair'?0:FX.w*(cal?0.25:1)*(nuit?0.75:1);U.uW.value.set(w*(0.86+0.14*FX.breath),cal?0:1,w,0);
    const th=Math.tan(camera.fov*Math.PI/360);U.uV.value.set(th*camera.aspect,th,camera.near,camera.far);U.uCam.value.setFromMatrix4(camera.matrixWorld);
    /* how far gone: the ride's own share, more with speed and with the breath of the music. Reduce motion: colours only, nothing bends, no trail */
    const pw=shown==='fair'?0:FX.w*FX.pw*(nuit?0.6:1),sp=FX.sp;U.uG.value.set(cal?0:pw*(0.62+0.55*sp+0.20*FX.breath),cal?0:pw*(0.55+0.75*sp),(cal?0.45:1)*Math.min(1.15,pw*(0.85+0.25*FX.breath+0.15*sp))*(1-0.30*day),cal?0:Math.min(1,pw*(0.70+0.45*sp))*(1-0.55*day));
    if(U.uG.value.w>0.01){FBM.uniforms.uZ.value.set(0.5,0.5,0.018+0.030*sp,0.007*Math.sin(performance.now()/2300)+0.006*sp);trail();}else fbOn=false;
    quad.material=PRG[shown].m;renderer.setRenderTarget(null);renderer.render(scn,cam);FX.ms=performance.now()-t0;}
};
