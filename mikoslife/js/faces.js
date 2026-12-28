// ============================================================================
//  MIKO — faces: who each person is and what they feel (2026-12-24, the owner: "even the face and style it has to be more random and unique
//  ... eyes are random, theyre not expresive or look really normal. lets fix this").
//  chars2d.js draws the skull, the hair and the hats into its atlas; everything on them is drawn here, in the shader, from a few numbers a
//  person: ears, nose, eyes, lids, brows, mouth, beard, glasses, lines of age. So no two faces are the same and every one can move.
//  (2026-12-27, the owner: "make the characters more cute ... maybe the nose is too large in the profile, i perfer more sorta cute small cartoonish simple looking
//  characters": the faces are drawn anew: big or small dark oval eyes low on a round head, a mark for a nose, a small mouth, a blush, few lines.)
//  Each of the five drawn sides (front, three-quarter, side, back three-quarter, back) has its own hand-set places for the eyes, nose, mouth
//  and ears: two eyes from the front and the three-quarter, one from the side, none from behind, whatever the hair or hat.
//
//  FOR THE OTHER MODULES
//    mood(body, name, strength = 1, seconds = 0)   what they feel. Names: calm, happy, laughing, curious, surprised, worried, annoyed,
//        sleepy, sad, proud, love, asleep (MOODS lists them). strength 0 to 1. seconds: it passes by itself after that long (0: until the next
//        call). mood(body, null) gives their own face back.
//    talk(body, on = true, seconds = 0)            the mouth moves with the words, over whatever mood they are in. talk(body, false) stops it.
//  A body nobody ever sets keeps the face its clip asks for (CLIPM), over its own resting face (some are cheerful, some serious).
//  The old way still works: body.mood = 1..7 (1 laughing, 2 warm, 3 surprised, 4 sleepy, 5 sad, 6 asleep, 7 talking) or one of the names.
//  body.lookAt = a point: they look at it.
// ============================================================================
const cl=(v,a,b)=>v<a?a:v>b?b:v;

// ---------------------------------------------------------------- the moods
/* the face's muscles, in this order. lidU, lidL: how far the upper and lower lids close (lidU 1: shut, asleep; lidL 1: shut from below, laughing);
   lidT: the upper lid's slant (+ down at the nose: cross, - down outside: sad); eye: its size; pup: the pupil's; blush; brow: up or down; tilt: the brows'
   inner ends up (+, worry, grief) or down (-, anger); asym: one brow over the other; mc: the mouth's corners up or down; mo: how open; mw: how wide; smirk: one
   corner only; roll, drop: the head tipped to a side, raised or sunk */
const K_=['lidU','lidL','lidT','eye','pup','blush','brow','tilt','asym','mc','mo','mw','smirk','roll','drop'];
const NEU=[0.1,0,0,1,1,0,0,0,0,0.42,0,1,0,0,0],NK=K_.length;
const M_=(o,base=NEU)=>{const r=base.slice();for(const k in o)r[K_.indexOf(k)]=o[k];return r;};
export const MOODS={
  calm:M_({}),
  happy:M_({lidU:0.06,lidL:0.36,brow:0.4,tilt:0.12,mc:0.95,mo:0.26,mw:1.22}),
  laughing:M_({lidU:0,lidL:1,brow:0.62,tilt:0.15,mc:1,mo:0.92,mw:1.34,blush:0.34,roll:0.05}),
  curious:M_({lidU:0,lidL:0.04,eye:1.12,brow:0.42,asym:1,mc:0.3,mw:0.66,smirk:0.5,roll:0.13}),
  surprised:M_({lidU:0,eye:1.26,pup:0.72,brow:1,tilt:0.1,mc:0,mo:0.8,mw:0.56,drop:0.006}),
  worried:M_({lidU:0,lidT:-0.5,eye:1.12,pup:0.8,brow:0.6,tilt:1,mc:-0.55,mo:0.2,mw:0.94,drop:-0.006}),
  annoyed:M_({lidU:0.36,lidL:0.24,lidT:0.85,brow:-0.85,tilt:-1,mc:-0.5,mw:1.06,asym:0.2,smirk:0}),
  sleepy:M_({lidU:0.6,lidL:0.12,brow:0.12,tilt:0.22,mc:-0.12,mw:0.8,drop:-0.01,roll:0.04}),
  sad:M_({lidU:0.3,lidL:0.1,lidT:-0.7,brow:0.12,tilt:1,mc:-1,mw:0.82,drop:-0.014}),
  proud:M_({lidU:0.42,lidL:0.18,brow:0.42,mc:0.72,mw:1.1,smirk:0.5,drop:0.012,roll:-0.05}),
  love:M_({lidU:0.12,lidL:0.42,eye:1.2,pup:1.4,brow:0.6,tilt:0.55,mc:1,mw:0.92,blush:1,roll:0.1}),
  asleep:M_({lidU:1,brow:-0.1,mc:0.1,mo:0.07,mw:0.6,drop:-0.014}),
};
const NAMES=Object.keys(MOODS),MID={};NAMES.forEach((k,i)=>MID[k]=i);
Object.assign(MID,{laugh:MID.laughing,joy:MID.happy,warm:MID.happy,inlove:MID.love,'in love':MID.love,angry:MID.annoyed,cross:MID.annoyed,tired:MID.sleepy,sleep:MID.asleep,scared:MID.worried,neutral:MID.calm,talking:MID.calm,talk:MID.calm});
/* the numbers used until today (b.mood = 0..7) */
const OLDM=[null,['laughing',1],['happy',0.62],['surprised',1],['sleepy',0.75],['sad',1],['asleep',1],['calm',1,1]];
/* what each clip says of the face, when nobody set one: [mood, strength, talking] */
export const CLIPM={laugh:['laughing',1],sitLaugh:['laughing',1],grassLaugh:['laughing',1],clap:['happy',1],dance:['happy',1],dance2:['laughing',0.8],dance3:['happy',1],danceP:['happy',0.8],bop:['happy',0.9],skip:['laughing',0.75],
  wave:['happy',0.95],curbWave:['happy',0.9],sitWave:['happy',0.9],grassWave:['happy',0.9],walkWave:['happy',0.9],greet:['happy',0.9],cheer:['laughing',0.9],callOut:['happy',0.8,1],
  talk:['calm',1,1],talk2:['happy',0.45,1],sitTalk:['happy',0.35,1],grassTalk:['happy',0.45,1],curbTalk:['calm',1,1],call:['calm',1,1],sitCall:['calm',1,1],walkCall:['curious',0.35,1],
  doze:['asleep',1],dozeNod:['asleep',1],sleep:['asleep',1],grassLie:['sleepy',0.5],sitLean:['sleepy',0.35],yawn:['sleepy',1],stretch:['sleepy',0.55],loaf:['sleepy',0.7],
  shrug:['worried',0.6],sitShrug:['worried',0.6],point:['curious',0.7],sitPoint:['curious',0.7],lookUp:['curious',0.8],look:['curious',0.4],browse:['curious',0.45],scratch:['curious',0.7],mapH:['curious',0.6],mapPt:['curious',0.7],binoc:['curious',0.6],
  nod:['happy',0.5],sitNod:['happy',0.5],grassHug:['love',0.9],curbHug:['love',0.9],hug:['love',0.9],pat:['love',0.8],sitFeed:['happy',0.6],walkHandR:['love',0.55],walkHandL:['love',0.55],feedBirds:['happy',0.5],
  armsX:['proud',0.55],hips:['proud',0.7],watch:['curious',0.35],run:['proud',0.2],jog:['proud',0.25],eat:['happy',0.45],lick:['happy',0.7],sip:['happy',0.3],chess:['curious',0.5],chessB:['worried',0.45],photo:['curious',0.5],film:['happy',0.4],pose:['happy',1],
  gtr:['happy',0.5],gtrS:['happy',0.4],violin:['sad',0.25],accordion:['happy',0.6],drum:['happy',0.6],djembe:['happy',0.7],juggle:['curious',0.5],present:['happy',1],up:['laughing',0.8],pump:['laughing',0.7]};
/* resting faces: how a person looks with nothing on their mind */
const TEMP=[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],                         /* calm */
  M_({lidU:-0.04,lidL:0.12,brow:0.12,mc:0.4,eye:0,pup:0,mw:0.06},[...Array(NK)].fill(0)),    /* cheerful */
  M_({lidU:0.06,brow:-0.16,tilt:-0.26,mc:-0.2,eye:0,mw:0},[...Array(NK)].fill(0)),            /* serious */
  M_({lidU:0.16,brow:0.16,tilt:0.1,mc:0.12},[...Array(NK)].fill(0)),                          /* dreamy */
  M_({lidU:0.12,lidT:0.3,brow:-0.3,tilt:-0.42,mc:-0.42},[...Array(NK)].fill(0)),              /* gruff */
  M_({lidU:-0.05,tilt:0.45,brow:0.14,mc:-0.12,mw:-0.1},[...Array(NK)].fill(0)),               /* a worrier */
  M_({lidU:-0.1,eye:0.05,brow:0.26,mc:0.3},[...Array(NK)].fill(0)),                           /* bright-eyed */
  M_({lidU:0.06,asym:0.6,mc:0.3,smirk:1},[...Array(NK)].fill(0))];                            /* amused */
export const TEMPW={0:3,1:3,2:1.6,3:1.4,4:0.6,5:0.7,6:1.8,7:1.2};

export function mood(b,name,k=1,secs=0){if(!b)return;if(name===null||name===undefined){b.mood=undefined;b.moodK=1;b.moodT=0;return;}
  b.mood=typeof name==='number'?name:name in MID?name:'calm';if(name==='talking'||name==='talk')talk(b,true,secs);b.moodK=cl(+k||0,0,1);b.moodT=secs>0?performance.now()/1000+secs:0;}
export function talk(b,on=true,secs=0){if(!b)return;b.talking=!!on;b.talkT=on&&secs>0?performance.now()/1000+secs:0;}

/* what this body shows now: [mood id, strength, talking]. warm: Miko is close, and how they take her */
const _w=[0,1,0];
function wants(b,now,warm){if(b.moodT&&now>b.moodT){b.moodT=0;b.mood=undefined;}if(b.talkT&&now>b.talkT){b.talkT=0;b.talking=false;}
  let m=b.mood,q=null;_w[2]=b.talking?1:0;
  if(m!==undefined&&m!==null&&m!==0){if(typeof m==='number')q=OLDM[m]||null;else{_w[0]=MID[m]??0;_w[1]=b.moodK??1;return _w;}if(q){_w[0]=MID[q[0]];_w[1]=q[1];if(q[2]&&b.talking!==false)_w[2]=1;return _w;}}
  q=CLIPM[b.c];if(q){_w[0]=MID[q[0]];_w[1]=q[1];if(q[2]&&b.talking!==false)_w[2]=1;if(!warm||q[1]>0.5)return _w;}
  if(warm){_w[0]=MID[warm[0]];_w[1]=warm[1];return _w;}
  if(!q){_w[0]=0;_w[1]=1;}return _w;}
/* the muscles eased toward it (a quarter of a second), then packed for the shader into out: [lids, eye and brows' word, brows, mouth] in two numbers, and what rides
   the eyes' word (the gaze's own bits are chars2d.js's). Once they have settled nothing is worked out again until something changes */
export function express(b,now,warm){let e=b._ex;const w=wants(b,now,warm),id=w[0],k=w[1],tk=w[2],T=TEMP[(b.fl&&b.fl.tmp)||0];
  if(!e){e=b._ex={v:new Float32Array(NK),t:now,id:-1,k:-1,tk:0,on:true,a:0,b:0,c:0,d:0,roll:0,drop:0};const M=MOODS[NAMES[id]];for(let i=0;i<NK;i++)e.v[i]=NEU[i]+T[i]+(M[i]-NEU[i])*k;e.first=1;}
  if(e.id!==id||e.k!==k||e.tk!==tk||e.T!==T){e.id=id;e.k=k;e.tk=tk;e.T=T;e.on=true;}
  if(e.on){const dt=Math.min(0.2,Math.max(0,now-e.t)),f=e.first?1:1-Math.exp(-dt*9),M=MOODS[NAMES[id]],V=e.v;let mx=0;e.first=0;
    /* (their own resting face stays under a mood, less the stronger it is) */
    const r=1-0.75*k*(id?1:0);for(let i=0;i<NK;i++){const g=NEU[i]+T[i]*r+(M[i]-NEU[i])*k,d=g-V[i];V[i]+=d*f;mx=Math.max(mx,Math.abs(d));}if(mx<0.006)e.on=false;
    const q=(v,n)=>Math.round(cl(v,0,1)*n),s=(v,h)=>Math.round(cl(v,-1,1)*(h-1))+h;
    e.a=q(V[0],63)+q(V[1],63)*64+(s(V[2],16)+cl(Math.round((V[3]-0.79)/0.07),0,7)*32+cl(Math.round((V[4]-0.75)/0.2),0,3)*256+q(V[5],3)*1024)*4096;
    e.b=s(V[6],32)+s(V[7],32)*64+(s(V[9],32)+q(V[10],63)*64)*4096;
    e.c=(tk?256:0)+cl(Math.round((V[11]-0.44)*12.5),0,15)*512;e.d=cl(Math.round(V[8]*3)+3,0,7)+cl(Math.round(V[12]*2),0,3)*8;e.roll=V[13];e.drop=V[14];}
  e.t=now;return e;}

// ---------------------------------------------------------------- who they are: the face's own numbers (72 bits, three numbers)
/* the fields and their sizes, in twelves (the shader reads each twelve as one small number: a bigger one loses its last bits on its way to the pixel, which is how
   the kind of eye used to flicker from one to another across a face) */
const FLD=[['ek',3],['es',3],['ex',3],['ey',3],  ['bk',3],['bw',2],['ir',3],['la',1],['gl',3],  ['nk',3],['ns',3],['mw',3],['lf',2],['lp',1],
  ['bd',3],['fr',1],['bl',1],['mo',2],['ag',2],['er',2],['po',1],  ['em',2],['es2',3],['jw',4],['ch',3],  ['cr',3],['cw',3],['sl',3],['bs',3]];
export function packId(o){const w=[0,0,0,0,0,0];let i=0,b=0;for(const [k,n] of FLD){w[i]+=(Math.min((1<<n)-1,Math.max(0,Math.round(o[k]||0))))<<b;b+=n;if(b>=12){i++;b=0;}}
  return [w[0]+w[1]*4096,w[2]+w[3]*4096,w[4]+w[5]*4096];}

// ================================================================ the shader's side
/* decoded once a pixel, in a head's own metres: x right, y up from the neck (the skull's middle at 0.16, the chin at 0.032; 2026-12-27: a rounder, wider head) */
export const FACE_GL=`
float bq(float v,float a,float n){return mod(floor((v+0.25)/exp2(a)),exp2(n));}
float triS(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
  float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
/* who: the kind of eye, its size, spacing and height, brows, iris, lashes, glasses; nose and its size, mouth width, lips; beard, freckles, blush, mole, age, earrings; the ears; the
   jaw's width, the chin's length, the crown's height, the eyes' slant. How: the lids, the eye, the brows, the mouth */
float iEk,iEs,iEx,iEy,iBk,iBw,iIr,iLa,iGl,iNk,iNs,iMw,iLf,iLp,iBd,iFr,iBl,iMo,iAg,iEr,iPo,iEm,iEz,iJw,iCh,iCr,iCw,iSl;
float xLu,xLl,xLt,xEz,xPu,xBl,xBy,xBt,xAs,xMc,xMo,xMw,xSm,xTk,xTg;vec2 xGz;
void faceId(){float a=vM.z,b=vM.w;iEk=bq(a,0.,3.);iEs=0.88+0.042*bq(a,3.,3.);iEx=0.05+0.0014*bq(a,6.,3.);iEy=0.1015+0.0017*bq(a,9.,3.);
  iBk=bq(b,0.,3.);iBw=bq(b,3.,2.);iIr=bq(b,5.,3.);iLa=bq(b,8.,1.);iGl=bq(b,9.,3.);
  iNk=bq(vC3.x,0.,3.);iNs=0.8+0.075*bq(vC3.x,3.,3.);iMw=0.0142+0.0009*bq(vC3.x,6.,3.);iLf=bq(vC3.x,9.,2.);iLp=bq(vC3.x,11.,1.);
  iBd=bq(vC3.y,0.,3.);iFr=bq(vC3.y,3.,1.);iBl=bq(vC3.y,4.,1.);iMo=bq(vC3.y,5.,2.);iAg=bq(vC3.y,7.,2.);iEr=bq(vC3.y,9.,2.);iPo=bq(vC3.y,11.,1.);
  iEm=bq(vC3.z,0.,2.);iEz=0.84+0.055*bq(vC3.z,2.,3.);iJw=(bq(vC3.z,5.,4.)-7.)*0.0105;iCh=(bq(vC3.z,9.,3.)-3.)*0.0022;
  iCr=(bq(vC3.w,0.,3.)-3.)*0.011;iCw=(bq(vC3.w,3.,3.)-3.)*0.01;iSl=(bq(vC3.w,6.,3.)-3.)*0.055;
  float s=vE.x;xLu=bq(vEp.x,0.,6.)/63.;xLl=bq(vEp.x,6.,6.)/63.;xLt=(bq(vEp.y,0.,5.)-16.)/15.;xEz=0.79+0.07*bq(vEp.y,5.,3.);xPu=0.75+0.2*bq(vEp.y,8.,2.);xBl=bq(vEp.y,10.,2.)/3.;
  xBy=(bq(vEp.z,0.,6.)-32.)/31.;xBt=(bq(vEp.z,6.,6.)-32.)/31.;xMc=(bq(vEp.w,0.,6.)-32.)/31.;xMo=bq(vEp.w,6.,6.)/63.;
  xGz=vec2((bq(s,0.,4.)-7.)/7.,(bq(s,4.,3.)-3.)/3.);xTg=bq(s,7.,1.);xTk=bq(s,8.,1.);xMw=0.44+0.08*bq(s,9.,4.);xAs=(bq(vE.w,0.,3.)-3.)/3.;xSm=bq(vE.w,3.,2.)*0.5;}
/* the skull bent to the person: a point of theirs to the same point of the drawn head. The cheeks and the chin a little wider or narrower, the chin longer or shorter, the crown higher or lower: so sixty
   heads are as many as there are people */
vec2 headW(vec2 h){float j=smoothstep(0.1,0.05,h.y)*smoothstep(0.0,0.03,h.y),c=smoothstep(0.05,0.09,h.y)*smoothstep(0.2,0.13,h.y);h.x/=1.+iJw*j+iCw*c;
  h.y+=iCh*smoothstep(0.085,0.04,h.y)*smoothstep(-0.05,0.01,h.y);h.y-=iCr*max(0.,h.y-0.18)*smoothstep(0.18,0.23,h.y)*2.2*step(h.y,0.6);return h;}

/* ears, and a nose seen from the side, painted into the roles themselves (skin and ink), so the night, the white looks and the rim light treat them as the head. An ear is small and round, level with the
   eyes, drawn as an open curve: the rim and a short fold inside, never closed into a ring.
   (2026-12-27, the owner: "maybe the nose is too large in the profile, i perfer more sorta cute small cartoonish simple looking characters": from the side the nose is only a tiny round bump) */
void rolesP(inout vec4 ta,inout vec4 tb,float a,float i){ta=mix(ta,vec4(1.,0.,0.,0.),a);tb.xyz*=1.-a;ta*=1.-i;tb.xyz=mix(tb.xyz,vec3(0.,0.,1.),i);}
const float EO=0.0054;/* half the pen line round a head */
void headAdd(vec2 h,float v,float px,inout vec4 ta,inout vec4 tb){float hc=clamp(dot(ta,vec4(1.))+tb.x+tb.y+tb.z,0.,1.);
  if(iEm>0.5){float rx=0.0185*iEz,ry=0.0205*iEz,y=iEy-0.005;
    if(v<0.5||v>3.5){for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 q=h-vec2(s*(0.121+iCw*0.1),y);q.x*=s;float d=eS(q,vec2(0.),vec2(rx,ry)),u=1.-hc;
        rolesP(ta,tb,cvg(d,px)*u,cvg(abs(d-EO*0.35)-EO*0.8,px)*step(-0.006,q.x)*u);
        if(v<0.5&&px<0.004)tb.z=max(tb.z,0.7*cvg(abs(eS(q,vec2(0.001,0.),vec2(rx*0.5,ry*0.5)))-0.001,px)*step(0.0,q.x)*cvg(d+0.003,px)*u);}}
    else{float x=v<1.5?0.083:v<2.5?0.017:-0.0835,k=v<1.5?0.84:v<2.5?1.:0.8;vec2 q=(h-vec2(x,y))/vec2(k,1.);
      float hat=iEm>1.5?clamp(ta.z+ta.w,0.,1.):0.,d=eS(q,vec2(0.),vec2(rx,ry)),on=(1.-hat)*smoothstep(0.25,0.6,hc);if(v>2.5)on=1.-hat;
      float bk=smoothstep(-0.5,-0.05,q.x/rx+0.1*q.y/ry);/* (open toward the cheek) */
      rolesP(ta,tb,cvg(d,px)*on,cvg(abs(d)-max(0.0021,px*0.5),px)*bk*on);
      if(px<0.0045&&v<2.5){vec2 m=vec2(rx*0.28,0.);float fd=min(sgS(q,vec2(-rx*0.1,ry*0.4),m),sgS(q,m,vec2(-rx*0.12,-ry*0.32)));tb.z=max(tb.z,0.7*cvg(fd-0.001,px)*on);}}}
  if(v>1.5&&v<2.5){float r=0.0062+0.0018*(iNs-0.8)/0.52+(iNk>3.5&&iNk<4.5?0.0012:0.);vec2 c=vec2(-0.1068-iCw*0.1,iEy-0.0205+(iNk>2.5&&iNk<3.5?0.002:0.));float d=length((h-c)*vec2(1.,1.12))-r;
    float own=step(h.x,c.x+0.012);rolesP(ta,tb,cvg(d,px)*own,cvg(abs(d-EO*0.35)-EO*0.72,px)*clamp(1.-ta.x*1.2,0.,1.)*own*step(h.x,c.x+0.001));}}

/* small quick glances round what they look at (the blinks: blinkK, chars2d.js) */
vec2 gazeN(float sd,float t){float k=floor(t*1.2+sd*5.3),k2=floor(t*0.31+sd*2.1);
  vec2 sc=(vec2(hs1(k+sd*7.),hs1(k*1.37+sd*3.))-0.5)*(xTg>0.5?vec2(0.12,0.08):vec2(0.24,0.14))+(vec2(hs1(k2+sd),hs1(k2*2.1+sd))-0.5)*(xTg>0.5?vec2(0.):vec2(0.7,0.3));return clamp(xGz+sc,vec2(-1.,-0.8),vec2(1.));}

/* where things sit from each side (v): an eye (s: which one, its outer end that way), k: how much of its width shows */
bool eyeP(float v,float s,out vec2 c,out float k){float d=iEx-0.055;if(v<0.5){c=vec2(s*iEx,iEy);k=1.;return true;}
  if(v<1.5){if(s<0.){c=vec2(-0.0935-d*0.3,iEy);k=0.62;}else{c=vec2(-0.0095+d*0.8,iEy);k=0.94;}return true;}
  if(v<2.5&&s>0.){c=vec2(-0.0745+d*0.5,iEy);k=0.62;return true;}return false;}
float mTalk(float t,float sd){float T=t*1.+sd*41.,w=0.5+0.5*sin(T*17.3)*sin(T*7.1+1.3),ph=smoothstep(-0.35,0.1,sin(T*1.13+sd*9.)+0.35*sin(T*0.41));return w*ph;}
/* the face, over the head's skin: h where, v the side, px a pixel's size there; hair, dye: their hair's colours; P0 the skin.
   (2026-12-27, the owner: "make the characters more cute ... cute small cartoonish simple looking") eyes low and far apart, big dark ovals with a white and a light in them or small upright dark ones, hardly a
   nose, a small smile, a soft blush on both cheeks; few lines */
void faceN(vec2 h,float v,float px,inout vec3 col,inout float ink,vec3 hair,vec3 dye,vec3 P0,inout float eg){if(v>3.5)return;
  float lum=dot(P0,vec3(0.2126,0.7152,0.0722)),dk=smoothstep(0.16,0.05,lum),sd=vE.z,t=uET,wh=step(0.5,uMode.x);/* (dk: dark skin; wh: the white looks, which read only the ink) */
  vec3 W=mix(vec3(0.96,0.95,0.93),vec3(0.86,0.82,0.77),dk),HB=min(hair*0.55,vec3(0.2)),SH=mix(P0*vec3(0.8,0.62,0.58),P0*0.62,dk);
  float ear=v<0.5?1.:v<1.5?0.083:v<2.5?0.017:-0.0835;
  float mx=v<0.5?0.:v<1.5?-0.058:-0.0995,mk=v<0.5?1.:v<1.5?0.84:0.62,my=iEy-0.0405-(xMo*0.003);
  /* the beard: shadow, full, goatee, moustache, full with a moustache; from the ears forward only, never round the back of the head */
  if(iBd>0.5){float ax=v<0.5?abs(h.x)/0.115:clamp((h.x-mx)/(ear-mx),0.,1.2),fr=v<0.5?1.:smoothstep(0.003,-0.003,h.x-ear+0.005+0.55*max(0.,iEy-0.012-h.y)),yb=my+0.0085+0.036*ax*ax*ax-0.004*smoothstep(0.35,0.,ax);/* (its upper edge, rising to the ear) */
    if(iBd<1.5){float dm=smoothstep(yb+0.012,yb-0.006,h.y)*fr;col=mix(col,mix(P0,hair,0.3),0.4*dm);}
    else if(iBd<2.5||iBd>4.5){float c=smoothstep(yb+px*0.5,yb-px*0.5,h.y+0.0014*sin(h.x*300.))*fr,mh=1.-cvg(eS(h,vec2(mx,my-0.001),vec2(0.0165*mk,0.0072)),px*1.5);col=mix(col,hair,c*mh);ink=max(ink,cvg(abs(h.y-yb)-0.0009,px)*0.3*fr*mh);}
    else if(iBd<3.5)col=mix(col,hair,cvg(eS(h,vec2(mx,my-0.024),vec2(0.0175*mk,0.0125)),px)*step(v,2.5));
    if(iBd>3.5){vec2 q=h-vec2(mx,my+0.0085);q.x/=mk;float d=min(eS(q,vec2(-0.0085,0.),vec2(0.0115,0.0052)),eS(q,vec2(0.0085,0.),vec2(0.0115,0.0052)));col=mix(col,hair,cvg(d,px)*step(v,2.5));}}
  if(v>2.5)return;
  float cy=iEy-0.0305,bls=max(0.62+iBl*0.38,xBl);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 c=v<0.5?vec2(s*(iEx+0.0235),cy):v<1.5?(s<0.?vec2(-0.1035,cy):vec2(0.021,cy)):vec2(-0.0475,cy);if(v>1.5&&s<0.)continue;float k=v<0.5?1.:v<1.5?(s<0.?0.5:0.95):0.85;
    if(bls>0.01){vec3 rose=mix(vec3(0.96,0.3,0.32),P0*vec3(1.9,0.8,0.75)+vec3(0.13,0.012,0.02),dk);col=mix(col,rose,bls*0.5*(iBd>1.5&&(iBd<2.5||iBd>4.5)?0.4:1.)*smoothstep(1.15,0.2,length((h-c)/vec2(0.0185*k,0.0125))));}
    if(iFr>0.5&&px<0.004)for(int j=0;j<3;j++){vec2 o=vec2((float(j)-1.)*0.0086*k,(j==1?0.0045:-0.001));col=mix(col,P0*vec3(0.62,0.44,0.36),0.8*cvg(length(h-c-o-vec2(0.,0.008))-0.0016,px));}}
  /* the mouth: where its corners go, how open it is, and on the words when they talk */
  {float tk=xTk*mTalk(t,sd),op=clamp(xMo+tk*0.62*(1.-xMo*0.5),0.,1.),wd=iMw*xMw*(1.-0.3*xTk*(0.5+0.5*sin(t*5.7+sd*30.)));vec2 q=h-vec2(mx,my);float side=v>1.5?1.:0.;
    float x=side>0.5?clamp((h.x+0.108)/(wd*0.98),0.,3.):q.x/(wd*mk),ax=abs(x),in1=cvg((ax-1.)*wd*mk,px);
    float cv=xMc*(0.0088*x*x-0.0043)+xSm*0.003*(x*abs(x)+0.25*x)*(side>0.5?1.:(sd>0.5?1.:-1.)),y=q.y-cv;
    float sq=sqrt(max(0.,1.-ax*ax)),oh=op*mix(0.0135,0.0185,step(xMw,0.7))*(side>0.5?0.8:1.),up=(op>0.05?0.0024*sq*op*(1.-max(0.,xMc)):0.)+(xMw<0.7?oh*0.38*sq:0.),lo=-oh*pow(sq,0.7)*(xMw<0.7?0.62:1.);
    vec3 lip=mix(vec3(0.82,0.2,0.22),vec3(0.62,0.12,0.16),dk);
    if(iLp>0.5&&oh<0.0022){float d=eS(vec2(q.x/mk,y),vec2(0.,-0.0004),vec2(wd*0.72,0.0042));col=mix(col,lip,0.85*cvg(d,px)*(1.-side*0.4));}
    if(oh>0.0022){float d=max(y-up,lo-y),o1=cvg(d,px)*in1;col=mix(col,vec3(0.24,0.035,0.045),o1);
      float tg=cvg(eS(vec2(q.x/mk,y),vec2(side>0.5?-0.008:0.,lo*0.98),vec2(wd*0.66,oh*0.5)),px)*o1;col=mix(col,vec3(0.86,0.27,0.3),tg*step(0.005,oh));
      ink*=1.-o1;ink=max(ink,cvg(abs(d)-max(0.0014,px*0.5),px)*cvg((ax-1.05)*wd*mk,px));}
    else ink=max(ink,cvg(abs(y)-max(0.0016+0.0008*sq,px*0.6),px)*in1);}
  /* the eyes, the brows, the glasses */
  float bk=xLu>0.9?0.:blinkK(t,sd,1.+xLu),lU=mix(clamp((xLu-0.14)/0.86,0.,1.),1.,bk*(1.-step(0.85,xLl))),lL=xLl*(1.-0.6*bk);vec2 gz=gazeN(sd,t);if(xBt>0.7&&xMc<-0.7)gz.y=min(gz.y,-0.45);
  vec3 IR=iIr<0.5?vec3(0.07,0.025,0.018):iIr<1.5?vec3(0.13,0.05,0.022):iIr<2.5?vec3(0.2,0.09,0.03):iIr<3.5?vec3(0.2,0.13,0.05):iIr<4.5?vec3(0.07,0.17,0.08):iIr<5.5?vec3(0.07,0.16,0.33):iIr<6.5?vec3(0.13,0.19,0.27):vec3(0.05,0.1,0.22);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.,k;vec2 c;if(!eyeP(v,s,c,k))continue;vec2 q=h-c;
    /* the kinds: oval, round, tall, (small dark ones) upright, round, narrow, large, gentle under a low lid */
    float ew=0.0195,eh=0.0252,sm=0.,hood=0.;if(iEk<0.5){}else if(iEk<1.5){ew=0.0202;eh=0.0232;}else if(iEk<2.5){ew=0.0186;eh=0.0266;}else if(iEk<3.5){ew=0.0102;eh=0.0158;sm=1.;}
    else if(iEk<4.5){ew=0.0114;eh=0.0138;sm=1.;}else if(iEk<5.5){ew=0.0092;eh=0.0166;sm=1.;}else if(iEk<6.5){ew=0.0216;eh=0.0272;}else{ew=0.0202;eh=0.0242;hood=0.2;}
    if(iGl>2.5&&iGl<3.5){}else{float z=iEs*xEz;ew*=mix(iEs,z,0.5);eh*=z;
    vec2 u=vec2(q.x/k,q.y);float aw=max(ew,0.0125),xr=clamp(u.x/ew,-1.,1.),xa=clamp(u.x/aw,-1.,1.),o1=s*xr,sq=sqrt(max(0.,1.-xr*xr)),LU=clamp(lU+hood*(1.-lU),0.,1.);
    float yT=mix(eh*sq,-eh*0.36*sq,LU)+xLt*o1*eh*0.3*(1.-LU)-abs(xLt)*eh*0.16*(1.-LU),yB=mix(-eh*sq,eh*0.3*sq,lL);
    float gap=(yT-yB)/max(sq,0.3),shut=1.-smoothstep(0.0008,0.005,gap),d0=eS(u,vec2(0.),vec2(ew,eh)),op=cvg(max(d0,max(u.y-yT,yB-u.y)),px)*(1.-shut);
    if(dk>0.01&&sm>0.5)col=mix(col,P0*1.9+0.03,dk*0.45*cvg(eS(u,vec2(0.),vec2(ew*1.5,eh*1.4)),px*3.+0.004));
    float iw=ew*0.76*mix(1.,xPu,0.3),ih=eh*0.8*mix(1.,xPu,0.3);vec2 g=vec2(gz.x*(ew-iw)*0.95,gz.y*(eh-ih)*0.8);if(v>1.5)g.x=min(g.x,-(ew-iw)*0.6);if(sm>0.5){iw=ew;ih=eh;g=vec2(gz.x*0.0022,gz.y*0.0016);op=cvg(max(eS(u-g,vec2(0.),vec2(ew,eh)),max(u.y-yT-0.001,yB-u.y-0.001)),px)*(1.-shut);}
    else{col=mix(col,W,op);ink*=1.-op;}
    float dI=eS(u-g,vec2(0.),vec2(iw,ih)),iC=cvg(dI,px)*op,yn=(u.y-g.y)/ih;vec3 irs=mix(vec3(0.028,0.012,0.012),IR,(1.-sm)*(px>0.0042?0.25:0.6)*smoothstep(0.15,-0.85,yn));
    col=mix(col,irs,iC);ink=max(ink*(1.-iC),iC*wh);eg=max(eg,op*(1.-sm)*mix(0.5,0.35,dk));
    float hr=iw*(sm>0.5?0.34:0.31),hi=cvg(length((u-g-vec2(-0.3*iw,0.4*ih))*vec2(1.,0.85))-hr,px)*op*step(px,sm>0.5?0.0042:0.0072);if(px<0.0032&&sm<0.5)hi=max(hi,0.9*cvg(length(u-g-vec2(0.34*iw,-0.46*ih))-iw*0.15,px)*op);
    ink*=1.-hi;col=mix(col,vec3(0.99,0.985,0.97),hi);eg=max(eg,hi);
    /* the lines: only the upper lid, round, a little heavier outside; shut, one soft arc (up when it is a laugh) */
    float ul=max(0.0012+0.0011*sq+0.0006*smoothstep(-0.3,0.9,o1),px*0.55);
    if(sm<0.5)ink=max(ink,cvg(abs(u.y-yT)-ul,px)*cvg((abs(u.x)-ew*1.02)*k,px)*(1.-shut));
    if(shut>0.01){float sa=sqrt(max(0.,1.-xa*xa)),ya=lL>0.85?eh*(0.62*sa-0.3):-eh*0.36*sa+eh*0.06;ink=max(ink,shut*cvg(abs(u.y-ya)-max(0.0019,px*0.58),px)*cvg((abs(u.x)-aw)*k,px));}
    if(iLa>0.5&&px<0.0052&&(k>0.7||s>0.||v<0.5)){float y0=shut>0.5?(lL>0.85?-eh*0.2:0.):yT+eh*0.1;vec2 f0=vec2(s*ew*0.9,shut>0.5?y0:eh*0.36*(1.-LU));ink=max(ink,cvg((min(sgS(u,f0,f0+vec2(s*0.0072,0.0042)),sgS(u,f0-vec2(0.,0.004),f0+vec2(s*0.0068,-0.0022)))-0.0011)*k,px));}
    if(iAg>1.5&&px<0.0046&&(s>0.||v<0.5))for(int j=0;j<2;j++){float a2=float(j)*0.0064-0.004;ink=max(ink,0.35*cvg(sgS(u,vec2(s*(max(ew,0.013)+0.0062),a2*0.7),vec2(s*(max(ew,0.013)+0.0118),a2*1.7))-0.0008,px));}
    }/* the brow: a short soft stroke */
    if(iBk>0.5){float wB=(1.+0.3*dk)*(iBw<0.5?0.0015:iBw<1.5?0.002:iBw<2.5?0.0027:0.0034),as=xAs*(s>0.?1.:-0.35),lift=(xBy+as*0.7)*0.0085-0.0014*bk;
      if(xTk>0.5)lift+=0.0018*pow(max(0.,sin(t*2.3+sd*20.)),6.);
      float by=max(eh,0.0195)+0.0108+lift+(iBk>2.5&&iBk<3.5?0.0015:0.),ty=xBt*0.008+(iBk>3.5&&iBk<4.5?-0.0022:iBk>4.5&&iBk<5.5?0.002:0.),ar=(iBk>1.5&&iBk<2.5?0.0034:iBk>2.5&&iBk<3.5?0.0046:0.0022)*(1.-0.6*abs(xBt));
      vec2 b=vec2(q.x/k,q.y-by);float xb=clamp((s*b.x-0.001)/0.0142,-1.,1.),yy=mix(ty,-ty*0.42-0.0008,xb*0.5+0.5)+ar*(1.-xb*xb),bc=cvg((length(vec2((s*b.x-0.001)-xb*0.0142,b.y-yy))-wB)*mix(1.,k,0.3),px);
      col=mix(col,HB,bc);ink=max(ink,bc*max(wh,mix(0.6,0.15,smoothstep(0.1,0.5,dot(hair,vec3(0.33))))));}
    /* glasses: round, square, tiny shades, cat's eye, big round; their arms run back to the ear */
    if(iGl>0.5){vec2 g2=vec2(q.x/k,q.y);float d;if(iGl<1.5)d=eS(g2,vec2(0.),vec2(0.0282,0.0282));else if(iGl<2.5)d=length(max(abs(g2)-vec2(0.0205,0.0175),0.))+min(max(abs(g2.x)-0.0205,abs(g2.y)-0.0175),0.)-0.0075;
      else if(iGl<3.5){vec2 g3=vec2(g2.x,g2.y+0.001);d=length(max(abs(g3)-vec2(0.0175,0.0085),0.))+min(max(abs(g3.x)-0.0175,abs(g3.y)-0.0085),0.)-0.0105;}else if(iGl<4.5){vec2 g3=vec2(g2.x,g2.y-0.2*s*g2.x*step(0.,g2.y));d=length(max(abs(g3)-vec2(0.0195,0.0155),0.))+min(max(abs(g3.x)-0.0195,abs(g3.y)-0.0155),0.)-0.009;}else d=eS(g2,vec2(0.),vec2(0.0315,0.0312));
      float dd=d*mix(1.,k,0.6);if(iGl>2.5&&iGl<3.5){float c0=cvg(dd,px);col=mix(col,vec3(0.035,0.025,0.035),c0);ink=mix(ink,wh,c0);eg*=1.-c0;float gl2=cvg(sgS(g2,vec2(-0.012,0.),vec2(-0.004,0.008))-0.0017,px)*c0;col=mix(col,vec3(0.6,0.62,0.7),gl2*0.7);ink*=1.-gl2;}
      else{float c0=cvg(dd,px);col=mix(col,mix(col,vec3(0.86,0.93,0.98),0.025),c0);}
      ink=max(ink,cvg(abs(dd)-max(0.0015,px*0.45),px));
      if(v>0.5&&s>0.)ink=max(ink,cvg(sgS(h,c+vec2(0.0285*k,0.005),vec2(ear-0.006,iEy+0.005))-max(0.0012,px*0.45),px)*step(0.0275*k,q.x));}}
  if(iGl>0.5&&v<1.5){vec2 a=v<0.5?vec2(-iEx+0.028,iEy+0.004):vec2(-0.0765,iEy+0.004),b=v<0.5?vec2(iEx-0.028,iEy+0.004):vec2(-0.0365,iEy+0.004);ink=max(ink,cvg(sgS(h,a,b)-max(0.0014,px*0.45),px));}
  /* the nose, from in front and three-quarter: a soft mark, no more (from the side it is the outline's: headAdd) */
  if(v<1.5&&px<0.006){vec2 q=(h-vec2(v<0.5?0.:-0.0655,iEy-0.0205))/iNs;vec3 rs=mix(P0*vec3(0.95,0.58,0.52),P0*vec3(1.55,0.95,0.9)+0.015,dk);float w=max(0.0011,px*0.45);
    if(iNk<0.5)col=mix(col,rs,0.85*cvg(eS(q,vec2(0.),vec2(0.0046,0.0034)),px));
    else if(iNk<1.5)ink=max(ink,0.8*cvg((abs(eS(q,vec2(0.,0.002),vec2(0.0042,0.004)))+step(0.0012,q.y)*0.02)*iNs-w,px));
    else if(iNk<2.5)ink=max(ink,0.75*cvg(sgS(q,vec2(-0.001,0.0028),vec2(0.0014,-0.0018))*iNs-w,px));
    else if(iNk<3.5)col=mix(col,rs,0.85*cvg(length(q)-0.0031,px));
    else if(iNk<4.5){col=mix(col,rs,0.75*cvg(eS(q,vec2(0.),vec2(0.0062,0.0042)),px));}
    else ink=max(ink,0.75*cvg(length(q*vec2(0.8,1.))*iNs-0.0021,px));}
  /* the very old: the fold from nose to mouth, faint; a mole */
  if(iAg>2.5&&px<0.0046&&v<1.5)for(int i=0;i<2;i++){float s=i==0?-1.:1.;if(v>0.5&&s<0.)continue;vec2 a=vec2(mx+s*0.0135*mk,iEy-0.0265),b=vec2(mx+s*(iMw*1.05*mk+0.0062),my+0.002);ink=max(ink,0.35*cvg(sgS(h,a,b)-0.0008,px));}
  if(iMo>0.5&&px<0.004){vec2 c=v<0.5?vec2((iMo<1.5?0.036:iMo<2.5?-0.042:0.022),my+0.005):v<1.5?vec2(iMo<1.5?-0.022:-0.034,my+0.005):vec2(-0.066,my+0.004);ink=max(ink,0.85*cvg(length(h-c)-0.0017,px));}
  /* earrings, on the lobe */
  if(iEr>0.5&&iEm>0.5)for(int i=0;i<2;i++){float s=i==0?-1.:1.;if(v>0.5&&s<0.)continue;vec2 c=vec2(v<0.5?s*0.113:ear-0.001,iEy-0.005-0.0185*iEz);float d=iEr<1.5?length(h-c)-0.0036:iEr<2.5?abs(length(h-c+vec2(0.,0.0075))-0.0075)-0.0014:min(length(h-c)-0.0028,eS(h,c-vec2(0.,0.0095),vec2(0.0036,0.006)));
    float g=cvg(d,px);col=mix(col,vec3(0.85,0.6,0.18),g);ink*=1.-g;ink=max(ink,0.5*cvg(abs(d)-0.0008,px));}}
/* (Nuit claire, further off) the face as two dots and a mouth that still smiles or frowns, never thinner than a pixel */
float faceFar(vec2 h,float v,float px){if(v>2.5)return 0.;float ik=0.,bk=xLu>0.9?0.85:blinkK(uET,vE.z,1.)*0.85,sq=max(bk,max(max(0.,xLu-0.2)*0.7,xLl*0.75)),r=max(0.0118,px*0.55);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.,k;vec2 c;if(!eyeP(v,s,c,k))continue;ik=max(ik,cvg(eS(h,c,vec2(r*clamp(k,0.7,1.),max(r*1.4*(1.-sq),px*0.45))),px));}
  float mx=v<0.5?0.:v<1.5?-0.058:-0.0995,w=max(0.0125*xMw,px)*(v<0.5?1.:0.8),x=(h.x-mx)/w;ik=max(ik,cvg(max(abs(h.y-iEy+0.0405+xMo*0.005-xMc*(0.008*x*x-0.003))-max(0.0022,px*0.38)-xMo*0.007,(abs(x)-1.)*w),px));return ik;}
`;
