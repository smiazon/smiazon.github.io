// ============================================================================
//  MIKO — faces: who each person is and what they feel (2026-12-24, the owner: "even the face and style it has to be more random and unique
//  ... eyes are random, theyre not expresive or look really normal. lets fix this").
//  chars2d.js draws the skull, the hair and the hats into its atlas; everything on them is drawn here, in the shader, from a few numbers a
//  person: ears, nose, eyes, lids, brows, mouth, beard, glasses, lines of age. So no two faces are the same and every one can move.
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
const NEU=[0.14,0,0,1,1,0,0,0,0,0.14,0,1,0,0,0],NK=K_.length;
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
/* decoded once a pixel, in a head's own metres: x right, y up from the neck (the skull's middle at 0.17, the chin at 0.036) */
export const FACE_GL=`
float bq(float v,float a,float n){return mod(floor((v+0.25)/exp2(a)),exp2(n));}
float triS(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
  float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
/* who: the kind of eye, its size, spacing and height, brows, iris, lashes, glasses; nose and its size, mouth width, lips; beard, freckles, blush, mole, age, earrings; the ears; the
   jaw's width, the chin's length, the crown's height, the eyes' slant. How: the lids, the eye, the brows, the mouth */
float iEk,iEs,iEx,iEy,iBk,iBw,iIr,iLa,iGl,iNk,iNs,iMw,iLf,iLp,iBd,iFr,iBl,iMo,iAg,iEr,iPo,iEm,iEz,iJw,iCh,iCr,iCw,iSl;
float xLu,xLl,xLt,xEz,xPu,xBl,xBy,xBt,xAs,xMc,xMo,xMw,xSm,xTk,xTg;vec2 xGz;
void faceId(){float a=vM.z,b=vM.w;iEk=bq(a,0.,3.);iEs=0.88+0.042*bq(a,3.,3.);iEx=0.0415+0.0014*bq(a,6.,3.);iEy=0.1345+0.0026*bq(a,9.,3.);
  iBk=bq(b,0.,3.);iBw=bq(b,3.,2.);iIr=bq(b,5.,3.);iLa=bq(b,8.,1.);iGl=bq(b,9.,3.);
  iNk=bq(vC3.x,0.,3.);iNs=0.8+0.075*bq(vC3.x,3.,3.);iMw=0.0238+0.0015*bq(vC3.x,6.,3.);iLf=bq(vC3.x,9.,2.);iLp=bq(vC3.x,11.,1.);
  iBd=bq(vC3.y,0.,3.);iFr=bq(vC3.y,3.,1.);iBl=bq(vC3.y,4.,1.);iMo=bq(vC3.y,5.,2.);iAg=bq(vC3.y,7.,2.);iEr=bq(vC3.y,9.,2.);iPo=bq(vC3.y,11.,1.);
  iEm=bq(vC3.z,0.,2.);iEz=0.84+0.055*bq(vC3.z,2.,3.);iJw=(bq(vC3.z,5.,4.)-7.)*0.019;iCh=(bq(vC3.z,9.,3.)-3.)*0.0042;
  iCr=(bq(vC3.w,0.,3.)-3.)*0.021;iCw=(bq(vC3.w,3.,3.)-3.)*0.014;iSl=(bq(vC3.w,6.,3.)-3.)*0.055;
  float s=vE.x;xLu=bq(vEp.x,0.,6.)/63.;xLl=bq(vEp.x,6.,6.)/63.;xLt=(bq(vEp.y,0.,5.)-16.)/15.;xEz=0.79+0.07*bq(vEp.y,5.,3.);xPu=0.75+0.2*bq(vEp.y,8.,2.);xBl=bq(vEp.y,10.,2.)/3.;
  xBy=(bq(vEp.z,0.,6.)-32.)/31.;xBt=(bq(vEp.z,6.,6.)-32.)/31.;xMc=(bq(vEp.w,0.,6.)-32.)/31.;xMo=bq(vEp.w,6.,6.)/63.;
  xGz=vec2((bq(s,0.,4.)-7.)/7.,(bq(s,4.,3.)-3.)/3.);xTg=bq(s,7.,1.);xTk=bq(s,8.,1.);xMw=0.44+0.08*bq(s,9.,4.);xAs=(bq(vE.w,0.,3.)-3.)/3.;xSm=bq(vE.w,3.,2.)*0.5;}
/* the skull bent to the person: a point of theirs to the same point of the drawn head. The jaw wider or narrower under the cheekbones, the chin longer or shorter, the crown higher or lower, the
   whole face a little wider at the cheeks: so sixty heads are as many as there are people */
vec2 headW(vec2 h){float j=smoothstep(0.128,0.066,h.y)*smoothstep(-0.05,0.02,h.y),c=smoothstep(0.075,0.125,h.y)*smoothstep(0.215,0.15,h.y);h.x/=1.+iJw*j+iCw*c;
  h.y+=iCh*smoothstep(0.112,0.05,h.y)*smoothstep(-0.075,0.0,h.y);h.y-=iCr*max(0.,h.y-0.19)*smoothstep(0.19,0.24,h.y)*3.2*step(h.y,0.6);return h;}

/* ears, and a nose seen from the side, painted into the roles themselves (skin and ink), so the night, the white looks and the rim light treat them as the head. An ear is small, level with the
   nose, well back from the face, and drawn as an open curve: the rim and a short fold inside, never closed into a ring */
void rolesP(inout vec4 ta,inout vec4 tb,float a,float i){ta=mix(ta,vec4(1.,0.,0.,0.),a);tb.xyz*=1.-a;ta*=1.-i;tb.xyz=mix(tb.xyz,vec3(0.,0.,1.),i);}
const float EO=0.0062;/* half the pen line round a head */
void headAdd(vec2 h,float v,float px,inout vec4 ta,inout vec4 tb){float hc=clamp(dot(ta,vec4(1.))+tb.x+tb.y+tb.z,0.,1.),sk=ta.x;
  if(iEm>0.5){float rx=0.0152*iEz,ry=0.0228*iEz,y=iEy-0.0165;
    if(v<0.5||v>3.5){for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 q=h-vec2(s*(0.1055+iCw*0.1),y);q.x*=s;q.x-=q.y*0.18;float d=eS(q,vec2(0.),vec2(rx*1.05,ry)),u=1.-hc;
        rolesP(ta,tb,cvg(d,px)*u,cvg(abs(d-EO*0.35)-EO*0.72,px)*step(-0.004,q.x)*u);
        if(v<0.5&&px<0.0035)tb.z=max(tb.z,0.8*cvg(abs(eS(q,vec2(-0.002,-0.001),vec2(rx*0.6,ry*0.6)))-0.001,px)*step(0.0,q.x)*step(-ry*0.3,q.y)*cvg(d+0.003,px)*u);}}
    else{float x=v<1.5?0.0785:v<2.5?0.0205:-0.0585,k=v<1.5?0.86:v<2.5?1.06:0.9;vec2 q=(h-vec2(x,y))/vec2(k,1.);q.x-=q.y*0.2;/* (leaning back a little) */
      float hat=iEm>1.5?clamp(ta.z+ta.w,0.,1.):0.,lob=smoothstep(-0.2,-1.,q.y/ry),d=eS(q,vec2(-0.0022*lob,0.),vec2(rx*(1.-0.26*lob),ry)),on=(1.-hat)*smoothstep(0.25,0.6,hc);
      float bk=smoothstep(-0.52,-0.12,q.x/rx+0.16*q.y/ry);/* (open toward the cheek) */
      rolesP(ta,tb,cvg(d,px)*on*smoothstep(-1.25,-0.7,q.x/rx),cvg(abs(d)-max(0.0022,px*0.5),px)*bk*on);
      if(px<0.0045&&v<2.5){vec2 m=vec2(rx*0.2,0.);float fd=min(sgS(q,vec2(-rx*0.12,ry*0.42),m),sgS(q,m,vec2(-rx*0.2,-ry*0.3)));tb.z=max(tb.z,0.8*cvg(fd-0.0011,px)*on);}}}
  if(v>1.5&&v<2.5){/* the nose stands out of the face */float e=-0.0985-iCw*0.1,ny=iEy-0.034,L=0.0178*iNs*(iNk<0.5?0.92:iNk<1.5?0.94:iNk<2.5?1.24:iNk<3.5?0.94:iNk<4.5?1.28:0.9),up=iNk>2.5&&iNk<3.5?0.006:iNk>3.5&&iNk<4.5?-0.002:0.0015;
    vec2 B=vec2(e+0.006,iEy+0.002),T=vec2(e-L,ny+up),S=vec2(e+0.008,ny-0.0085*iNs);float r=0.0062*iNs+(iNk>0.5&&iNk<1.5||iNk>4.5?0.0022:0.);
    vec2 t2=normalize(T-S);float d=triS(h,B,T-t2*r*0.9,S+vec2(0.,r*0.6))-r*0.86;
    if(iNk>3.5&&iNk<4.5)d=min(d,length(h-(B+(T-B)*0.46+vec2(-0.0012,0.001)))-0.0075);/* (a strong bridge) */
    float u=clamp(1.-ta.x*1.2,0.,1.),own=step(h.x,e+0.02);rolesP(ta,tb,cvg(d,px)*own,cvg(abs(d-EO*0.3)-EO*0.62,px)*u*own*step(0.,d+0.004));}}

/* small quick glances round what they look at (the blinks: blinkK, chars2d.js) */
vec2 gazeN(float sd,float t){float k=floor(t*1.2+sd*5.3),k2=floor(t*0.31+sd*2.1);
  vec2 sc=(vec2(hs1(k+sd*7.),hs1(k*1.37+sd*3.))-0.5)*(xTg>0.5?vec2(0.12,0.08):vec2(0.24,0.14))+(vec2(hs1(k2+sd),hs1(k2*2.1+sd))-0.5)*(xTg>0.5?vec2(0.):vec2(0.7,0.3));return clamp(xGz+sc,vec2(-1.,-0.8),vec2(1.));}

/* where things sit from each side (v): an eye (s: which one, its outer end that way), k: how much of its width shows */
bool eyeP(float v,float s,out vec2 c,out float k){float d=iEx-0.0464;if(v<0.5){c=vec2(s*iEx,iEy);k=1.;return true;}
  if(v<1.5){if(s<0.){c=vec2(-0.0812-d*0.3,iEy);k=0.6;}else{c=vec2(-0.0205+d*0.8,iEy);k=0.92;}return true;}
  if(v<2.5&&s>0.){c=vec2(-0.0665+d*0.5,iEy);k=0.6;return true;}return false;}
float mTalk(float t,float sd){float T=t*1.+sd*41.,w=0.5+0.5*sin(T*17.3)*sin(T*7.1+1.3),ph=smoothstep(-0.35,0.1,sin(T*1.13+sd*9.)+0.35*sin(T*0.41));return w*ph;}
/* the face, over the head's skin: h where, v the side, px a pixel's size there; hair, dye: their hair's colours; P0 the skin */
void faceN(vec2 h,float v,float px,inout vec3 col,inout float ink,vec3 hair,vec3 dye,vec3 P0,inout float eg){if(v>3.5)return;
  float lum=dot(P0,vec3(0.2126,0.7152,0.0722)),dk=smoothstep(0.16,0.05,lum),sd=vE.z,t=uET,lw=max(0.0017,px*0.5);/* (dk: dark skin, on which the features get a little lift of light behind them) */
  vec3 W=mix(vec3(0.93,0.915,0.885),vec3(0.74,0.69,0.625),dk),HB=min(hair*0.5,vec3(0.22)),SH=mix(P0*vec3(0.74,0.62,0.6),P0*0.62,dk);
  float ear=v<0.5?1.:v<1.5?0.0785:v<2.5?0.0205:-0.0585;
  /* the beard: shadow, full, goatee, moustache, full with a moustache; from the ears forward only, never round the back of the head */
  float mx=v<0.5?0.:v<1.5?-0.0545:-0.092,mk=v<0.5?1.:v<1.5?0.8:0.62,my=iEy-0.0635-(xMo*0.004);
  if(iBd>0.5){float ax=v<0.5?abs(h.x)/0.1:clamp((h.x-mx)/(ear-mx),0.,1.2),fr=v<0.5?1.:step(h.x,ear-0.004),yb=my+0.0165+0.038*ax*ax*ax-0.006*smoothstep(0.35,0.,ax);/* (its upper edge, rising to the ear) */
    if(iBd<1.5){float dm=smoothstep(yb+0.012,yb-0.006,h.y)*fr;col=mix(col,mix(P0,hair,0.32),0.42*dm);if(px<0.0026){vec2 g=h/0.0066,gi=floor(g),gf=(fract(g)-0.5+(vec2(h21(gi),h21(gi+5.3))-0.5)*0.6)*0.0066;col=mix(col,hair*0.8,0.8*cvg(length(gf)-0.00095,px)*dm*step(h21(gi+1.7),0.55));}}
    else if(iBd<2.5||iBd>4.5){float c=smoothstep(yb+px*0.5,yb-px*0.5,h.y+0.0016*sin(h.x*420.))*fr,mh=1.-cvg(eS(h,vec2(mx,my-0.001),vec2(0.0205*mk,0.0085)),px*1.5);col=mix(col,hair,c*mh);ink=max(ink,cvg(abs(h.y-yb)-0.001,px)*0.45*fr);
      if(px<0.003){float st=cvg(abs(fract(h.x*95.+h.y*30.)-0.5)/95.-0.0009,px)*step(0.45,h21(vec2(floor(h.x*95.+h.y*30.),floor(h.y*60.))));col=mix(col,hair*0.62+0.02,st*c*mh*0.6);}}
    else if(iBd<3.5){float d=min(eS(h,vec2(mx,my-0.0235),vec2(0.017*mk,0.0165)),eS(vec2(abs(h.x-mx),h.y-my-0.0125+0.13*abs(h.x-mx)),vec2(0.),vec2(0.0225*mk,0.0042)));/* (a chin beard and a thin moustache, not joined: joined they drew a ring round the mouth) */col=mix(col,hair,cvg(d,px)*step(v,2.5));}
    if(iBd>3.5){vec2 q=h-vec2(mx,my+0.0105);q.x/=mk;float d=max(eS(q,vec2(0.,-0.002+0.16*abs(q.x)*-1.),vec2(0.0265,0.0082)),-(q.y+0.0085));col=mix(col,hair,cvg(d,px)*step(v,2.5));}}
  if(v>2.5)return;
  float cy=iEy-0.036,bls=max(iBl*0.75,xBl);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 c=v<0.5?vec2(s*(iEx+0.0195),cy):v<1.5?(s<0.?vec2(-0.0885,cy):vec2(0.0125,cy)):vec2(-0.0405,cy);if(v>1.5&&s<0.)continue;float k=v<0.5?1.:v<1.5?(s<0.?0.45:0.9):0.85;
    if(bls>0.01){vec3 rose=mix(vec3(0.93,0.3,0.34),P0*vec3(1.75,0.85,0.8)+vec3(0.16,0.02,0.03),dk);col=mix(col,rose,bls*0.42*smoothstep(1.25,0.35,length((h-c)/vec2(0.0205*k,0.0125))));
      if(px<0.0024&&iPo>0.5)for(int j=0;j<2;j++){vec2 o=c+vec2((float(j)-0.5)*0.0095*k,0.);ink=max(ink,0.55*cvg(sgS(h,o+vec2(-0.0016,-0.003),o+vec2(0.0016,0.003))-0.0008,px));}}
    if(iFr>0.5&&px<0.004)for(int j=0;j<4;j++){vec2 o=vec2((float(j)-1.5)*0.0076*k,(j==1||j==3?0.0052:-0.001));col=mix(col,P0*vec3(0.66,0.5,0.42),0.85*cvg(length(h-c-o-vec2(-s*0.004*k,0.004))-0.0015,px));}}
  /* the mouth: where its corners go, how open it is, and on the words when they talk */
  {float tk=xTk*mTalk(t,sd),op=clamp(xMo+tk*0.62*(1.-xMo*0.5),0.,1.),wd=iMw*xMw*(1.-0.3*xTk*(0.5+0.5*sin(t*5.7+sd*30.)));vec2 q=h-vec2(mx,my);float side=v>1.5?1.:0.;
    float x=side>0.5?clamp((h.x+0.108)/(wd*0.98),0.,3.):q.x/(wd*mk),ax=abs(x),in1=cvg((ax-1.)*wd*mk,px);
    float cv=xMc*(0.0155*x*x-0.0062)+xSm*0.0052*(x*abs(x)+0.25*x)*(side>0.5?1.:(sd>0.5?1.:-1.));float y=q.y-cv;
    float sq=sqrt(max(0.,1.-ax*ax)),oh=op*mix(0.0215,0.031,step(xMw,0.7))*(side>0.5?0.8:1.),up=(op>0.05?0.0035*sq*op*(1.-max(0.,xMc)):0.)+(xMw<0.7?oh*0.38*sq:0.),lo=-oh*pow(sq,0.8)*(xMw<0.7?0.62:1.);
    if(dk>0.01)col=mix(col,P0*1.75+0.02,dk*0.32*cvg(eS(q,vec2(0.,cv-oh*0.4),vec2(0.03*mk,0.013+oh*0.6)),px*3.+0.004));
    vec3 lip=iLp>0.5?mix(vec3(0.78,0.2,0.2),vec3(0.62,0.12,0.16),dk):mix(P0*vec3(0.92,0.6,0.56),P0*vec3(1.7,0.95,0.92)+0.012,dk);
    float lf=(0.0024+0.0017*iLf)*(1.-0.25*op),lm=max(iLp>0.5?0.9:iLf>0.5?0.55:0.,dk*0.62)*in1;
    if(lm>0.){float ul=y-(up+lf*0.85*sq*(1.-0.35*smoothstep(0.35,0.,ax))),ll=(lo-lf*1.25*sq)-y;col=mix(col,lip,lm*cvg(max(ul,ll),px));if(iLp>0.5)ink=max(ink,0.4*cvg(abs(max(ul,ll))-0.0006,px)*in1);}
    if(oh>0.0022){float d=max(y-up,lo-y),o1=cvg(d,px)*in1;col=mix(col,vec3(0.2,0.045,0.05),o1);
      float tg=cvg(eS(vec2(q.x/mk,y),vec2(side>0.5?-0.012:0.,lo*0.98),vec2(wd*0.62,oh*0.5)),px)*o1;col=mix(col,vec3(0.72,0.2,0.22),tg*step(0.006,oh));
      float th=(xMw>0.7?1.:0.35)*cvg(-(y-up+0.0026+0.0042*op),px)*o1*step(0.0045,oh);col=mix(col,W,th);eg=max(eg,th*0.5);
      ink=ink*(1.-o1)+0.;ink=max(ink,cvg(abs(d)-max(0.0016,px*0.55),px)*in1);}
    else ink=max(ink,cvg(abs(y)-max((0.0017+0.0007*sq)*(1.+0.3*dk),px*(0.62+0.12*dk)),px)*in1);
    /* the corners: a small tuck where the cheek meets a smile, a crease of the chin under a sad one */
    if(px<0.006&&side<0.5){float cr=abs(xMc);if(cr>0.3)for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 p0=vec2(mx+s*wd*mk,my+xMc*0.0093);ink=max(ink,smoothstep(0.3,0.7,cr)*0.8*cvg(sgS(h,p0+vec2(s*-0.001,-0.0024*sign(xMc)),p0+vec2(s*0.0022,0.0024*sign(xMc)))-0.0011,px));}}
    if(px<0.0036&&oh<0.006&&iLp<0.5)ink=max(ink,0.4*cvg(sgS(q,vec2(-0.0052*mk,-0.0105),vec2(0.0052*mk,-0.0105))-0.0008,px)*(1.-side));}
  /* the eyes, the brows, the glasses */
  float bk=xLu>0.9?0.:blinkK(t,sd,1.+xLu),lU=mix(xLu,1.,bk*(1.-step(0.85,xLl))),lL=xLl*(1.-0.6*bk);vec2 gz=gazeN(sd,t);if(xBt>0.7&&xMc<-0.7)gz.y=min(gz.y,-0.45);
  vec3 IR=iIr<0.5?vec3(0.035,0.018,0.012):iIr<1.5?vec3(0.115,0.05,0.022):iIr<2.5?vec3(0.2,0.1,0.035):iIr<3.5?vec3(0.24,0.17,0.06):iIr<4.5?vec3(0.09,0.2,0.09):iIr<5.5?vec3(0.09,0.2,0.38):iIr<6.5?vec3(0.2,0.27,0.33):vec3(0.05,0.12,0.24);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.,k;vec2 c;if(!eyeP(v,s,c,k))continue;vec2 q=h-c;
    /* the kinds: round, almond, wide, narrow, drooping, hooded, big, small and deep */
    float ew=0.0218,eh=0.0186,sl=iSl,pT=1.,hood=0.;if(iEk<0.5){}else if(iEk<1.5){ew=0.0238;eh=0.0158;pT=1.3;sl+=0.1;}else if(iEk<2.5){ew=0.0236;eh=0.0189;}else if(iEk<3.5){ew=0.0232;eh=0.0146;sl+=0.07;}
    else if(iEk<4.5){ew=0.0225;eh=0.0172;sl-=0.17;}else if(iEk<5.5){ew=0.0225;eh=0.0168;hood=0.14;}else if(iEk<6.5){ew=0.0236;eh=0.0202;}else{ew=0.0196;eh=0.0174;hood=0.04;}
    if(iGl>2.5&&iGl<3.5){}else{float z=iEs*xEz;ew*=mix(iEs,z,0.5);eh*=z;
    vec2 u=vec2(q.x/k,q.y);u.y-=sl*s*u.x;float xr=clamp(u.x/ew,-1.,1.),o1=s*xr,sq=sqrt(max(0.,1.-xr*xr)),sT=pow(sq,pT);
    float yo=eh*sT,yu=-eh*0.88*pow(sq,1.+0.25*pT),LU=clamp(lU+max(hood,0.07*step(0.,xLu))*(1.-lU),0.,1.),yT=mix(yo,yu*0.72-eh*0.08,LU);yT=min(yo,yT+xLt*o1*eh*0.42*(1.-LU*0.7)-abs(xLt)*eh*0.1);
    float yB=mix(yu,yo*0.86,lL);yB=min(yB,max(yT,yB*step(0.9,lL)));if(lL>0.85)yT=max(yT,yB);
    float inX=cvg((abs(u.x)-ew)*k,px),shut=1.-smoothstep(0.,0.0042,(yT-yB)/max(sq,0.3));
    if(dk>0.01)col=mix(col,P0*2.+0.03,dk*0.38*cvg(eS(u,vec2(0.),vec2(ew*1.2,eh*1.25)),px*3.+0.004));
    float bs=cvg(max(u.y-yo,yu-u.y),px)*inX,op=cvg(max(u.y-yT,yB-u.y),px)*inX*(1.-shut);
    /* the lid's own skin over the ball: a shade deeper, or painted */
    col=mix(col,iLa>0.5?mix(SH,P0*vec3(0.8,0.5,0.55),0.4):SH,bs*(1.-op)*0.5*step(yT,yo-0.0006));
    col=mix(col,W*(1.-0.2*smoothstep(0.0075,0.,yT-u.y)),op);ink*=1.-op;/* (the lid's own shadow on the white) */
    float ir=0.0121*mix(1.,xEz,0.3)*mix(1.,xPu,0.35)*(iPo>0.5?1.3:1.)*(px>0.0042?1.12:1.);vec2 g=vec2(gz.x*max(0.,ew-ir*0.94)*(v<0.5?0.92:1.),gz.y*eh*0.42+0.0006);if(v>1.5)g.x=min(g.x,-ew*0.36);
    float dI=length(vec2((u.x-g.x)*mix(1.,k,step(1.5,v)*0.),u.y-g.y))-ir,iC=cvg(dI,px)*op;
    vec3 irs=px>0.0042?IR*0.45:mix(IR*0.55,IR*1.7+0.015,smoothstep(ir*0.7,-ir,u.y-g.y));col=mix(col,irs,iC);eg=max(eg,op*mix(0.5,0.3,dk));
    ink=max(ink,cvg(dI+ir*(1.-0.54*xPu),px)*op);ink=max(ink,0.75*cvg(abs(dI)-0.0008,px)*op);
    float hi=cvg(length(u-g-vec2(-0.34,0.4)*ir)-ir*(iPo>0.5?0.32:0.27)-dk*0.0006,px)*op*step(px,0.0062);if(px<0.0026)hi=max(hi,0.85*cvg(length(u-g-vec2(0.4,-0.38)*ir)-ir*0.14,px)*op);ink*=1.-hi;col=mix(col,vec3(0.985,0.98,0.96),hi);eg=max(eg,hi);
    /* the lines: the upper lid firm, thicker outside, the crease over it when it is low; the lower soft, firm when a smile pushes it up */
    float ul=max(0.0017+0.0009*smoothstep(-0.6,0.9,o1)+0.0004*shut,px*0.55);if(lL>0.85){ink=max(ink,cvg(abs(u.y-yB)-ul*1.12,px)*inX);}
    else{ink=max(ink,cvg(abs(u.y-yT)-ul,px)*inX);if(yo-yT>0.0032&&px<0.005)ink=max(ink,0.5*cvg(abs(u.y-yo)-0.0007,px)*inX*smoothstep(1.,0.75,abs(xr)));}
    if(shut<0.5)ink=max(ink,mix(0.45,0.95,smoothstep(0.08,0.35,lL))*cvg(abs(u.y-yB)-max(0.0009+0.0005*lL,px*0.36),px)*inX);
    if(lL>0.25&&px<0.005)ink=max(ink,0.45*cvg(abs(u.y+eh*1.16-eh*0.22*sq)-0.0008,px)*cvg((abs(u.x)-ew*0.62)*k,px));
    /* the outer corner's flick, and lashes for those who have them */
    float yc=lL>0.85?0.:yT*0.25;vec2 f0=vec2(s*ew*0.93,yc),f1=vec2(s*(ew+(iLa>0.5?0.0072:0.0026)),yc+(lU>0.8?-0.0035:iLa>0.5?0.0056:0.0012));if(k>0.7||s>0.||v<0.5)ink=max(ink,cvg((sgS(u,f0,f1)-max(0.0011,px*0.4))*k,px));
    if(iLa>0.5&&px<0.0046)for(int j=0;j<2;j++){float xj=s*ew*(0.42+0.3*float(j)),jj=sqrt(max(0.,1.-xj*xj/(ew*ew))),yj=lL>0.85?yo*0.86:mix(eh*pow(jj,pT),-eh*0.7*jj,LU),dn=lU>0.8&&lL<0.85?-1.:1.;ink=max(ink,cvg((sgS(u,vec2(xj,yj),vec2(xj+s*0.0036,yj+dn*0.0072))-0.001)*k,px));}
    /* age round the eye: a fold under it, lines at its corner */
    if(iAg>0.5&&px<0.0046){float a=iAg*0.27;ink=max(ink,a*cvg(abs(u.y+eh*1.42-eh*0.34*sq)-0.0008,px)*cvg((abs(u.x-s*0.002)-ew*0.66)*k,px));if(iAg>1.5&&(s>0.||v<0.5))for(int j=0;j<2;j++){float a2=float(j)*0.0066-0.004;ink=max(ink,a*0.9*cvg(sgS(u,vec2(s*(ew+0.0052),a2*0.7),vec2(s*(ew+0.0118),a2*1.9))-0.0008,px));}}
    }/* the brow */
    if(iBk>0.5){float wB=(1.+0.4*dk)*(iBw<0.5?0.0022:iBw<1.5?0.0031:iBw<2.5?0.004:0.005),as=xAs*(v<0.5||v>1.5?(s>0.?1.:-0.35):(s>0.?1.:-0.35)),lift=(xBy+as*0.7)*0.0098-0.0014*bk;
      if(xTk>0.5)lift+=0.0022*pow(max(0.,sin(t*2.3+sd*20.)),6.);
      float by=max(eh,0.0165)+0.0158+lift+(iBk>2.5&&iBk<3.5?0.002:0.),ty=xBt*0.0098+(iBk>3.5&&iBk<4.5?-0.0032:iBk>4.5&&iBk<5.5?0.0026:0.),ar=(iBk>1.5&&iBk<2.5?0.0052:iBk>2.5&&iBk<3.5?0.0074:0.0026)*(1.-0.6*abs(xBt));
      vec2 b=vec2(q.x/k,q.y-by);float xb=(s*b.x+0.0016)/0.0236,yy=mix(ty,-ty*0.42-0.0012,xb*0.5+0.5)+ar*(1.-xb*xb)-(xBt<-0.5?0.:0.);float wt=wB*(1.02-0.42*smoothstep(-0.2,1.,xb))*(1.-0.35*smoothstep(-0.72,-1.,xb));
      float d=max(abs(b.y-yy)-wt,(abs(xb)-1.)*0.0236*k);float bc=cvg(d,px*max(1.,0.0028/px*0.));col=mix(col,HB,bc);ink=max(ink*(1.-bc*0.),bc*mix(0.62,0.2,smoothstep(0.1,0.5,dot(hair,vec3(0.33)))));}
    if(iAg>1.5&&px<0.004&&xBy>-0.3)for(int j=0;j<2;j++){float yl=0.058+0.0078*float(j)+xBy*0.004;ink=max(ink,0.26*iAg*0.5*cvg(abs(q.y-yl+0.05*q.x*q.x/0.02)-0.0007,px)*cvg(abs(q.x+s*0.012*k)-0.017*k,px));}/* (the brow's lines) */
    /* glasses: round, square, tiny shades, cat's eye, big round; their arms run back to the ear */
    if(iGl>0.5){vec2 g2=vec2(q.x/k,q.y+0.0006);float d;if(iGl<1.5)d=eS(g2,vec2(0.),vec2(0.0292,0.0262));else if(iGl<2.5)d=length(max(abs(g2)-vec2(0.0228,0.0142),0.))+min(max(abs(g2.x)-0.0228,abs(g2.y)-0.0142),0.)-0.0065;
      else if(iGl<3.5){vec2 g3=vec2(g2.x,g2.y+0.003);float b=0.0285-0.006*smoothstep(0.004,-0.018,g3.y);d=length(max(abs(g3)-vec2(b-0.009,0.0085),0.))+min(max(abs(g3.x)-b+0.009,abs(g3.y)-0.0085),0.)-0.009;}else if(iGl<4.5){vec2 g3=vec2(g2.x,g2.y-0.24*s*g2.x*step(0.,g2.y));d=length(max(abs(g3)-vec2(0.0222,0.0116),0.))+min(max(abs(g3.x)-0.0222,abs(g3.y)-0.0116),0.)-0.0085;}else d=eS(g2,vec2(0.),vec2(0.0325,0.0302));
      float dd=d*mix(1.,k,0.6);if(iGl>2.5&&iGl<3.5){float c0=cvg(dd,px);col=mix(col,vec3(0.035,0.03,0.04),c0);ink*=1.-c0;eg*=1.-c0;float gl2=cvg(sgS(g2,vec2(-0.012,0.002),vec2(-0.004,0.009))-0.0016,px)*c0;col=mix(col,vec3(0.6,0.62,0.7),gl2*0.7);}
      else{float c0=cvg(dd,px);col=mix(col,mix(col,vec3(0.86,0.93,0.98),0.12),c0);}
      ink=max(ink,cvg(abs(dd)-max(0.0016,px*0.45),px));
      if(v>0.5&&s>0.)ink=max(ink,cvg(sgS(h,c+vec2(0.0275*k,0.006),vec2(ear-0.004,iEy+0.003))-max(0.0013,px*0.45),px)*step(0.0265*k,q.x));}}
  if(iGl>0.5&&v<1.5){vec2 a=v<0.5?vec2(-iEx+0.0268,iEy+0.004):vec2(-0.0655,iEy+0.004),b=v<0.5?vec2(iEx-0.0268,iEy+0.004):vec2(-0.0455,iEy+0.004);ink=max(ink,cvg(sgS(h,a,b)-max(0.0015,px*0.45),px));}
  /* the nose, from in front and three-quarter (from the side it is the outline's: headAdd). Button, round, long, turned up, strong, broad */
  if(v<1.5){float ny=iEy-0.0345,q4=v>0.5?1.:0.;vec2 q=(h-vec2(v<0.5?0.:-0.0585,ny))/iNs;if(q4>0.5){/* three-quarter: the bridge's line down to the tip, and back under */
      float tx=-0.0105*(iNk>1.5&&iNk<2.5||iNk>3.5&&iNk<4.5?1.18:0.92),ty=iNk>2.5&&iNk<3.5?0.0062:iNk>3.5&&iNk<4.5?-0.0012:0.0022;vec2 B=vec2(-0.0022,iNk>1.5&&iNk<2.5||iNk>3.5&&iNk<4.5?0.0255:0.0145),T=vec2(tx,ty),S=vec2(0.0012,-0.0068);
      float d=min(sgS(q,B,T+vec2(0.0024,0.0044)),sgS(q,S,T+vec2(0.0046,-0.0052)));d=min(d,abs(length(q-T-vec2(0.0042,-0.0004))-0.0046)+step(-0.0005,q.x-T.x-0.0042)*0.02);col=mix(col,SH,0.4*cvg(triS(q,B,T,S)+0.0004,px));ink=max(ink,cvg(d*iNs-max(0.0013,px*0.45),px));
      if(px<0.0038&&iNk!=3.)ink=max(ink,0.7*cvg(abs(eS(q,vec2(0.0035,-0.0036),vec2(0.0036,0.0042)))*iNs-0.0009,px)*step(0.0035,q.x));}
    else{float d=1.,w=max(0.0014,px*0.48);
      if(iNk<0.5)d=abs(eS(q,vec2(0.,0.0036),vec2(0.0088,0.0082)))+step(0.0016,q.y)*0.02;
      else if(iNk<1.5){d=abs(eS(q,vec2(0.,0.002),vec2(0.0082,0.0082)))+step(0.001,q.y)*0.02;d=min(d,abs(eS(vec2(abs(q.x),q.y),vec2(0.0098,0.0012),vec2(0.0042,0.0046)))+step(abs(q.x),0.0104)*0.02);col=mix(col,SH,0.25*cvg(eS(q,vec2(0.,0.002),vec2(0.0082,0.0082)),px));}
      else if(iNk<2.5){d=min(sgS(q,vec2(0.0042,0.026),vec2(0.0058,0.0035)),abs(eS(q,vec2(0.,0.0016),vec2(0.0072,0.0062)))+step(0.0006,q.y)*0.02);col=mix(col,SH,0.3*cvg(triS(q,vec2(0.0005,0.026),vec2(0.0062,0.001),vec2(-0.001,0.001)),px));}
      else if(iNk<3.5){d=min(length(vec2(abs(q.x)-0.0044,(q.y+0.0006)*1.35))-0.0014,abs(eS(q,vec2(0.,0.0052),vec2(0.0072,0.0058)))+step(q.y,0.0082)*0.02);}
      else if(iNk<4.5){d=min(min(sgS(q,vec2(0.0032,0.0265),vec2(0.0066,0.0165)),sgS(q,vec2(0.0066,0.0165),vec2(0.0058,0.0035))),min(sgS(q,vec2(-0.0074,0.0018),vec2(0.,-0.0052)),sgS(q,vec2(0.0074,0.0018),vec2(0.,-0.0052))));col=mix(col,SH,0.32*cvg(triS(q,vec2(0.0005,0.0265),vec2(0.0072,0.002),vec2(-0.0006,-0.003)),px));}
      else{d=min(abs(eS(q,vec2(0.,0.0002),vec2(0.0062,0.0048)))+step(-0.0004,q.y)*0.02,abs(eS(vec2(abs(q.x),q.y),vec2(0.0102,0.0012),vec2(0.0052,0.0054)))+(q.y>0.0042||abs(q.x)<0.0092?0.02:0.));}
      ink=max(ink,cvg(d*iNs-w,px)*(iPo>0.5?0.7:1.));}}
  /* age: the fold from nose to mouth; a mole */
  if(iAg>0.5&&px<0.0046&&v<1.5)for(int i=0;i<2;i++){float s=i==0?-1.:1.;if(v>0.5&&s<0.)continue;vec2 a=vec2(mx+s*(0.0142*mk+0.002),iEy-0.0375),b=vec2(mx+s*(iMw*1.02*mk+0.0072),my+0.0035);vec2 m=mix(a,b,0.5)+vec2(s*0.0016,0.0018);ink=max(ink,0.3*iAg*cvg(min(sgS(h,a,m),sgS(h,m,b))-0.0008,px));}
  if(iMo>0.5&&px<0.004){vec2 c=v<0.5?vec2((iMo<1.5?0.036:iMo<2.5?-0.05:0.021),iMo<2.5?my+0.012:my+0.0165):v<1.5?vec2(iMo<1.5?-0.018:-0.03,my+0.012):vec2(-0.06,my+0.01);ink=max(ink,0.85*cvg(length(h-c)-0.0019,px));}
  /* earrings, on the lobe */
  if(iEr>0.5&&iEm>0.5)for(int i=0;i<2;i++){float s=i==0?-1.:1.;if(v>0.5&&s<0.)continue;vec2 c=vec2(v<0.5?s*0.0965:ear-0.001,iEy-0.0165-0.0205*iEz);float d=iEr<1.5?length(h-c)-0.0036:iEr<2.5?abs(length(h-c+vec2(0.,0.0085))-0.0085)-0.0014:min(length(h-c)-0.0028,eS(h,c-vec2(0.,0.011),vec2(0.0038,0.0068)));
    float g=cvg(d,px);col=mix(col,vec3(0.82,0.58,0.16),g);ink=ink*(1.-g)+0.;ink=max(ink,0.55*cvg(abs(d)-0.0008,px));}}
/* (Nuit claire, further off) the face as two dots, their brows and a mouth that still smiles or frowns, never thinner than a pixel */
float faceFar(vec2 h,float v,float px){if(v>2.5)return 0.;float ik=0.,bk=xLu>0.9?0.85:blinkK(uET,vE.z,1.)*0.85,sq=max(bk,max(xLu*0.7,xLl*0.75)),r=max(0.0165,px*0.55);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.,k;vec2 c;if(!eyeP(v,s,c,k))continue;ik=max(ik,cvg(eS(h,c,vec2(r*clamp(k,0.6,1.),max(r*1.15*(1.-sq),px*0.45))),px));
    vec2 b=h-c-vec2(0.,0.036+0.01*xBy);b.x/=k;ik=max(ik,0.9*cvg(abs(b.y-xBt*0.012*(-s*b.x/0.024))-max(0.0026,px*0.34),px)*step(abs(b.x),0.023));}
  float mx=v<0.5?0.:v<1.5?-0.0545:-0.092,w=0.021*xMw*(v<0.5?1.:0.75),x=(h.x-mx)/w;ik=max(ik,cvg(max(abs(h.y-iEy+0.0635+xMo*0.008-xMc*(0.013*x*x-0.005))-max(0.003,px*0.4)-xMo*0.011,(abs(x)-1.)*w),px));return ik;}
`;
