// ============================================================================
//  MIKO — pixel2d: the second set of characters, in pixels (2026-12-28, the owner: "can we have two versions? one with the current character npc, another one with
//  more 16-32 and 64 bit looking bit character style ... and we can switch between it").
//  Everybody but Miko, people and animals, as a pixel artist would have them: 128 pixels tall, natural proportions, five tones a colour, the light from one side, a dark line of their own colour round
//  them. The same bodies, clips, clothes, hats and faces as the current ones (chars2d.js): each person stays who they are, only the picture changes.
//  How: chars2d.js is loaded a second time (?pix) for its tables on longer bones; the pictures are one sheet baked ahead (data/pixel/bake.html → assets/pixel: a role, a mark and the way the surface faces
//  for every pixel), and the shader below puts the colours, the light in steps, the face and the line on, pixel by pixel, on one grid a figure. 128 pixels tall close by; as they get farther the grid doubles: 64, 32, 16, and two
//  pixels are always their eyes.
//  chars2d.js's setPeople(id) switches while playing; PIX.on tells. Kept in miko.people (a setting: menu.js, Settings, Characters; the . key). Two looks of the one sheet: the pixels, and the felt pen (felt2d.js).
// ============================================================================
import {THREE,scene,camera,FLATU,renderer,S,SUNM} from './core.js';
import {Q} from './quality.js';
import {FAIRLIT,FAIRGL} from './carnlights.js';
import {RMU,RMGL} from './roomclip.js';
import {FS_FELT,FS_FCOL,feltFace} from './felt2d.js';
let PPM=40;/* pixels a metre of the sheet in use: 80 (128 tall), 40 (64 tall, phones) */const PI=Math.PI,cs=Math.cos,sn=Math.sin,cl=(v,a,b)=>v<a?a:v>b?b:v;
const VH={value:540};/* half the picture's height, in its own pixels */
let X=null,SET=null;

const VS=`attribute vec4 iP,iX,iB,iBb,iBq,iH,iHq,iHa,iL,iC2,iC3,iC0,iC1;uniform vec2 uTS;uniform float uVH;
varying vec2 vP;flat varying vec4 fR,fA,fTq,fTu,fBq,fBu,fM,fE,fY,fC3;flat varying vec3 fC0,fC1,fC2;\n`;
/* fR: the lean's cosine and sine, the width (below 0: mirrored), 1 the head; fA: the neck (the head: where it sits) in metres, pixels a metre, how many times doubled; fT, fB: the top's and the bottom's box and place in
   the sheet; fM: flags, the side drawn, the patterns, the face; fE: the eyes' state, seed, an animal's eye size, the head's scale */
const VS_POS=`float flNr=1.,hw=floor(iHa.w+0.5);vec3 toC=cameraPosition-iP.xyz;vec2 hz=toC.xz;float hl=length(hz);hz=hl>1e-4?hz/hl:vec2(0.,1.);vec3 Rt=vec3(hz.y,0.,-hz.x);
bool hd=position.z>0.5;float mir=mod(floor(iX.w/4.+0.01),2.)>0.5?-1.:1.,ppm=iB.z*uTS.x/max(iBq.z,1e-5);
vec4 cw=projectionMatrix*viewMatrix*vec4(iP.xyz+vec3(0.,0.8*iP.w,0.),1.);float sp=projectionMatrix[1][1]*uVH*iP.w/max(cw.w,0.05)/ppm,mm=sp>1.?1.:sp>0.5?2.:sp>0.16||HPP_<80.?4.:8.,mg=1.6*mm/ppm;
fTq=iBq;fTu=iB;fBq=iL;fBu=iBb;fM=vec4(iX.w,0.,iX.z,iC2.w);fE=vec4(mod(iC0.w,8192.),floor(iC0.w/8192.+0.001)/64.,abs(iC1.w)>50.?sign(iC1.w)*(abs(iC1.w)-100.):0.,1.);fY=iH;fC0=iC0.xyz;fC1=iC1.xyz;fC2=iC2.xyz;fC3=iC3;vec2 lc;
if(hd){fR=vec4(cos(iHa.z),sin(iHa.z),iH.z<0.?-1.:1.,1.);fA=vec4(iHa.xy,ppm,mm);fTq=iHq;fTu=iH;fM.y=mod(hw,5.);fE.w=iHq.w/max(iH.w*uTS.y,1e-5)*HPP_;
  lc=iHq.xy+mix(vec2(-mg),iHq.zw+mg,position.xy);if(iHq.z<=0.)lc=vec2(0.);lc=vec2(lc.x*fR.x+lc.y*fR.y,-lc.x*fR.y+lc.y*fR.x)+iHa.xy;}
else{float c=cos(iX.x),s=sin(iX.x),wd=mir*iX.y;fR=vec4(c,s,wd,0.);fM.y=mod(floor(hw/5.+0.001),5.);fA=vec4((iHa.x*c-iHa.y*s)/wd,iHa.x*s+iHa.y*c,ppm,mm);
  vec2 a=iBq.xy,b=iBq.xy+iBq.zw;if(iL.z>0.){a=min(a,iL.xy);b=max(b,iL.xy+iL.zw);}lc=mix(a-mg,b+mg,position.xy);lc.x*=abs(wd);if(wd<0.)lc.x=mix(-b.x-mg,-a.x+mg,position.x)*abs(wd);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c);}
vP=lc;vec3 transformed=iP.xyz+(Rt*lc.x+vec3(0.,lc.y,0.))*iP.w+vec3(hz.x,0.,hz.y)*(hd?(hw>25599.5?-0.03:0.05):0.0)*iP.w;
if(iC1.w>0.001&&iC1.w<50.){float D=max(length(toC),1e-3);if(iC1.w>19.5){if(!hd){float A=min(iC1.w-20.,D*0.9),yn=clamp(iHa.y-0.1,0.25,1.);flNr=1./max(0.15,1.+(D/(D-A)-1.)*(1.-lc.y/yn));}}else flNr=max(0.05,1.-iC1.w/D);}
`;
const FS_P0=`uniform sampler2D tPX;uniform vec2 uTS;varying vec2 vP;flat varying vec4 fR,fA,fTq,fTu,fBq,fBu,fM,fE,fY,fC3;flat varying vec3 fC0,fC1,fC2;
`;
const FS_P=`/* the sheet at a place of the figure's own: gR the role (0 none, 15 dark), gC the mark, gB the bottom, gN which way it faces, gQ the place in the drawing */
int gR,gC;bool gB;vec2 gN,gQ;
vec4 pxT(vec2 q,vec4 r,vec4 u){vec2 f=(q-r.xy)/r.zw;if(r.z<=0.||f.x<0.||f.y<0.||f.x>=1.||f.y>=1.)return vec4(0.);return textureLod(tPX,u.xy+vec2(f.x,1.-f.y)*u.zw,0.);}
bool px(vec2 p){vec2 q;vec4 t,b=vec4(0.);gB=false;
  if(fR.w>0.5){p-=fA.xy;q=vec2(p.x*fR.x-p.y*fR.y,p.x*fR.y+p.y*fR.x);t=pxT(q,fTq,fTu);}
  else{q=vec2(p.x*fR.x-p.y*fR.y,p.x*fR.y+p.y*fR.x);q.x/=fR.z;t=pxT(q,fTq,fTu);b=pxT(q,fBq,fBu);}
  int a=int(t.r*255.+0.5),c=int(b.r*255.+0.5);if(c>0&&(a==0||a>=64)){t=b;a=c;gB=true;}gQ=q;gR=a&15;gC=(a>>4)&3;int nb=int(t.g*255.+0.5);gN=(vec2(nb>>4,nb&15)-8.)/7.;return gR>0;}
`;
const FACE=`/* the face, in whole pixels of the figure's grid: two pixels an eye, a brow, a mouth, a beard, glasses. a: how far round the head from its front, h: how high (the neck 0, the crown 0.3), r: how far out */
/* lo: this pixel's place in a feature sz pixels wide and high (0,0 its lower left; -9: turned away) */
vec2 lo(float a,float h,float r,vec2 sz,float gs,vec2 ip,float ms){float th=fM.y*0.7853982;if(cos(a-th)<-0.02)return vec2(-9.);vec2 L=vec2(sin(a-th)*r*ms,h)*fE.w;
  L=vec2(L.x*fR.x+L.y*fR.y,-L.x*fR.y+L.y*fR.x)+fA.xy;return ip-floor(L/gs-0.5*(sz-1.)+1e-3);}
bool inb(vec2 l,vec2 sz){return l.x>-0.5&&l.y>-0.5&&l.x<sz.x-0.5&&l.y<sz.y-0.5;}
bool at(float a,float h,float r,vec2 o,vec2 sz,float gs,vec2 ip,float ms){return inb(lo(a,h,r,sz,gs,ip,ms)-o,sz);}
/* the face, the cutest part (2026-12-28, the owner: "have a cute face, also always show 2 pixels for there eyes at a far distance, so we can tell detail of the face, but then you see more detail", "make the nose
   small the mouth small and cute, and very cute eyes (alittle more detailed)"): by how many pixels a metre the grid has now. 80: big round eyes, their lashes, the iris in its colour, two lights; thin brows, a blush,
   a dot of a nose, a tiny smile; 40: the same, smaller; 20 and 10: two dark pixels */
vec3 irisC(float sd,float dk){float k=fract(sd*7.31);return dk>0.5||k<0.45?vec3(0.24,0.09,0.03):k<0.62?vec3(0.36,0.18,0.04):k<0.8?vec3(0.06,0.2,0.42):vec3(0.08,0.26,0.13);}
/* one eye, w by h, this pixel at l (counted from its left, from below), the iris g to the side and u up: 0 none, 1 dark, 2 iris, 3 its light side, 4 a light, 5 the white, 6 the white under the lid, 7 the soft line below */
int eyeK(vec2 l,vec2 z,float ix,float iw,float u,float tw,float outr){float x=l.x,y=l.y,w=z.x-1.,h=z.y-1.;bool ex=x<0.5||x>w-0.5;if(y>h-0.5)return ex?0:1;if(y<0.5)return ex?0:7;if(ex&&y>h-1.5)return (outr>0.5?x>0.5:x<0.5)?1:0;if(ex&&y<1.5)return 0;
  float a=x-ix,b=y-1.-u,H=h-2.;if(a>-0.5&&a<iw-0.5&&b>-0.5){bool e=a<0.5||a>iw-1.5;if(!(e&&b<0.5&&iw>3.5)){
    if(a<1.5&&b>H-1.5&&b<H+0.5&&(iw>3.5||a<0.5))return 4;if(a>iw-1.5&&b>0.5&&b<1.5&&tw>0.5)return 4;if(b<0.5)return 3;if(b<1.5)return e?2:3;return e&&b<H-0.5?2:1;}}
  return y>h-1.5?6:5;}
bool face(vec2 ip,float gs,float ms,vec3 P0,vec3 HR,float dkS,bool skin,inout vec3 col,inout float ink,inout float tn,inout float eg){float F=fM.w,st=fE.x,sd=fE.y,v=fM.y,R=1./gs;if(v>2.5)return false;
  float et=bitf(F,0.,3.),bt=bitf(F,3.,3.),gl=bitf(F,18.,2.),bd=bitf(F,20.,3.),er=bitf(F,23.,1.),zm=bitf(st,0.,3.),fem=bitf(st,10.,1.),wh=uMode.x>0.5?1.:0.;
  vec3 DK=vec3(0.016,0.008,0.014),LP=mix(P0*vec3(0.5,0.2,0.2),vec3(0.42,0.06,0.09),0.35+fem*0.3),BR=mix(HR*0.7,P0*0.3,0.3);float bk=zm>5.5&&zm<6.5?1.:blinkK(uET,sd,1.6);vec2 gz=gazeOf(st,sd,uET);float gx=gz.x*ms;
  const float EH=0.112,EA=0.5,ER=0.112;
  if(R<30.){/* far: always two pixels, one skin pixel at least between them */
    vec2 c=lo(0.,EH,ER,vec2(1.),gs,ip,ms);if(c.x<-8.5&&c.y<-8.5)return false;if(abs(c.y)>0.5)return false;float h1=max(1.,floor(sin(EA)*ER*fE.w/gs*(v>0.5?0.8:1.)+0.5));
    if(v>1.5){if(abs(c.x)>0.5)return false;}else if(abs(abs(c.x)-h1)>0.5)return false;col=DK;tn=2.;ink=max(ink,wh);return true;}
  if(!skin)return false;bool A=R>60.,hit=false;float dk=dkS>0.35?1.:0.;vec3 IR=irisC(sd,dk);
  if(bd>0.5){float y=gQ.y/fE.w;bool low=y<0.058&&(v<1.5||gQ.x<0.02);if(bd<1.5){if(low)col=mix(col,HR,0.22);}else if((bd<2.5||bd>4.5)&&low)col=HR;else if(bd>2.5&&bd<3.5&&at(0.,0.04,0.11,vec2(0.),A?vec2(6.,3.):vec2(3.,2.),gs,ip,ms))col=HR;
    if(bd>3.5&&at(0.,0.077,0.112,vec2(0.),A?vec2(8.,2.):vec2(4.,1.),gs,ip,ms))col=HR;}
  /* the blush */
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;if(v>0.5&&s<0.)continue;vec2 z=A?vec2(v>1.5?4.:5.,3.):vec2(2.,1.),l=lo(s*(v>1.5?0.98:0.88),0.077,ER,z,gs,ip,ms);if(inb(l,z)&&!(A&&(l.x<0.5||l.x>z.x-1.5)&&abs(l.y-1.)>0.5))col=mix(col,mix(vec3(0.9,0.2,0.2),P0*vec3(1.7,0.6,0.55),dk),A?0.4:0.34);}
  /* the nose: a dot, soft */
  if(v<1.5&&at(0.,0.094,0.116,vec2(0.),vec2(A?2.:1.,1.),gs,ip,ms)&&(A||v<0.5)){col=mix(P0*vec3(0.72,0.46,0.42),P0*vec3(1.5,1.1,1.),dk*0.6);tn=2.;hit=true;}
  /* the mouth: a tiny smile; open when they talk, laugh or are surprised; never down */
  {bool op=wh>0.5&&zm<6.5?zm>0.5&&zm<1.5:zm>6.5?fract(uET*3.4+sd*9.)<0.45:(zm>0.5&&zm<1.5)||(zm>2.5&&zm<3.5),calm=zm>4.5&&zm<5.5;/* (2026-12-28, the owner: "i dont like when NPC's do this face": nobody frowns; worried is a small straight mouth) */
    if(A){float w=v>1.5?2.:op&&!(zm>0.5&&zm<1.5)?2.:4.;vec2 z=vec2(w,3.),l=lo(v>1.5?0.72:0.,0.062,0.112,z,gs,ip,ms);
      if(inb(l,z)){float e=(l.x<0.5||l.x>w-1.5)&&w>3.5?1.:0.;if(v>1.5)e=(ms>0.?l.x<0.5:l.x>0.5)?0.:1.;
        if(op){if(!(e>0.5&&l.y<0.5)){col=l.y<0.5?vec3(0.75,0.2,0.22):vec3(0.2,0.02,0.035);tn=2.;hit=true;if(wh>0.5)ink=1.;}}
        else{if(calm&&wh<0.5)e=0.;if(abs(l.y-1.-e)<0.5){col=LP*0.75;tn=2.;hit=true;if(wh>0.5)ink=1.;}}}}
    else{vec2 z=vec2(v>1.5?1.:2.,1.),l=lo(v>1.5?0.72:0.,0.062,0.112,z,gs,ip,ms);if(inb(l,z)){col=op?vec3(0.2,0.02,0.035):LP;tn=2.;hit=true;if(wh>0.5)ink=1.;}}}
  /* the eyes */
  bool smile=zm>0.5&&zm<1.5,shut=bk>0.5||smile;float big=et>3.5||(et>0.5&&et<1.5)||fem>0.5?1.:0.,sl=zm>3.5&&zm<4.5?1.:0.,sh=0.,gi=clamp(floor(gx*1.7+0.5),-1.,1.),gu=gz.y>0.45?1.:0.,tw=fract(uET*0.23+sd*5.7)<0.88?1.:0.;
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;if(v>1.5&&s<0.)continue;bool fr=(v>0.5&&s<0.)||v>1.5;vec2 z=A?vec2(v>1.5?4.:fr?4.:6.,wh>0.5?8.:7.+big-sl*2.):vec2(2.,3.);float a=s*(v>1.5?0.86:EA);vec2 l=lo(a,EH,ER,z,gs,ip,ms);if(l.x<-8.5&&l.y<-8.5)continue;l.x-=sh;float outr=s*ms>0.?1.:0.,ox=outr>0.5?l.x:z.x-1.-l.x;/* (ox: counted toward the outer end) */
    if(gl>2.5){vec2 g=A?vec2(fr?6.:9.,6.):vec2(fr?2.:3.,2.),k=lo(a,EH+0.004,ER,g,gs,ip,ms);bool cor=A&&(k.x<0.5||k.x>g.x-1.5)&&k.y<0.5;if(inb(k,g)&&!cor){hit=true;col=DK;tn=2.;ink=wh;if(!fr&&k.y>g.y-(A?3.5:1.5)&&k.y<g.y-(A?1.5:0.5)&&k.x+(A?k.y-g.y+2.:0.)<(A?2.5:0.5)&&k.x>(A?0.5:-0.5)){col=vec3(0.4,0.46,0.58);ink=0.;eg=1.;}}continue;}
    if(shut){float yy=smile?((l.x<0.5||l.x>z.x-1.5)?1.:l.x<1.5||l.x>z.x-2.5?2.:3.):((l.x<0.5||l.x>z.x-1.5)?2.:1.);if(!A)yy=1.;if(l.x>-0.5&&l.x<z.x-0.5&&abs(l.y-yy)<0.5){col=DK;tn=2.;hit=true;ink=max(ink,wh);}}
    else if(wh>0.5&&A){/* on white (2026-12-28, the owner's picture: "i want all white characters in nuit claire to have this simple happy look"): ..## #### #### #... */
      float we=fr?3.:4.,q=l.x-clamp((fr?0.:1.)+gi,0.,z.x-we),b=l.y-(z.y-6.);if(q>-0.5&&q<we-0.5&&b>-0.5&&b<3.5&&(b>2.5?q>we-2.5:b<0.5?q<0.5:true)){col=DK;ink=1.;tn=2.;hit=true;}}
    else if(inb(l,z)&&!(sl>0.5&&!A&&l.y>z.y-1.5)){float iw=fr?3.:4.,ix=v>1.5?(outr>0.5?0.:1.):clamp((fr?(outr>0.5?1.:0.):1.)+gi,0.,z.x-iw);
      int k=A?eyeK(l,z,ix,iw,big>0.5?gu:0.,tw,outr):(l.y>1.5&&l.x<0.5?4:l.y<0.5?2:1);
      if(k>0){tn=2.;hit=true;col=k==1?DK:k==2?IR:k==3?min(IR*2.4+0.05,vec3(0.7)):k==4?vec3(0.95):k==5?vec3(0.8,0.79,0.78):k==6?vec3(0.55,0.53,0.6):P0*vec3(0.55,0.36,0.34);if(k==4)eg=1.;else if(k==5)eg=max(eg,0.4);
        if(wh>0.5){if(k<3)ink=1.;else if(k!=4)col=P0;}}}
    else if(!A&&!fr&&ox>1.5&&ox<2.5&&l.y>-0.5&&l.y<1.5&&(dk>0.5||fem>0.5)){hit=true;tn=2.;if(l.y>0.5||dk>0.5)col=wh>0.5?P0:vec3(0.8,0.79,0.78);if(wh<0.5)eg=max(eg,0.4);}
    if(A&&!hit&&fem>0.5&&!fr&&((abs(ox-z.x)<0.5&&abs(l.y-(shut?2.:z.y-1.))<0.5)||(!shut&&abs(ox-z.x-1.)<0.5&&abs(l.y-z.y)<0.5))){col=DK;tn=2.;hit=true;ink=max(ink,wh);}/* (lashes) */
    if(gl>0.5){float o=A?2.:1.;vec2 g=z+vec2(2.*o,A?3.:2.),k=l+vec2(o+sh*0.,1.);if(inb(k,g)&&!hit){float ex=min(k.x,g.x-1.-k.x),ey=min(k.y,g.y-1.-k.y);bool rim=min(ex,ey)<0.5&&ex+ey>0.5;if(!A)rim=k.y>g.y-1.5||(ex<0.5&&ey>0.5);if(rim){col=mix(vec3(0.05,0.035,0.04),HR,gl>1.5?0.35:0.1);if(!A)col=mix(P0,col,0.45);tn=2.;hit=true;ink=A?wh:0.;}else if(ex+ey>0.5)col=mix(col,vec3(0.7,0.76,0.82),0.18);}}
    /* a brow, short and thin: up with a surprise, its outer end always a little lower: never cross */
    if(A&&!hit&&(bt>0.5||wh>0.5)){float up=wh<0.5&&zm>2.5&&zm<3.5?2.:0.,tl=ox>z.x-1.5&&v<1.5?-1.:0.,y=l.y-(z.y+(gl>0.5?3.:1.)+up+tl);if(ox>(v>1.5?-0.5:0.5)&&ox<z.x-0.5&&(abs(y)<0.5||(bt>1.5&&fem<0.5&&wh<0.5&&abs(y-1.)<0.5))){col=BR;tn=2.;hit=true;if(wh>0.5)ink=1.;}}}
  if(gl>0.5&&v<1.5&&!hit&&at(0.,EH+0.008,0.115,vec2(0.),vec2(A?4.:2.,1.),gs,ip,ms)){col=A?vec3(0.05,0.04,0.05):P0*0.6;tn=2.;hit=true;ink=A?wh:0.;}
  if(er>0.5&&(at(1.5,0.075,0.125,vec2(0.),vec2(1.),gs,ip,ms)||at(-1.5,0.075,0.125,vec2(0.),vec2(1.),gs,ip,ms))){col=vec3(0.85,0.62,0.2);tn=3.;hit=true;}return hit;}
vec3 rC(int r,bool bot,vec3 P0){if(r>14)return vec3(0.016,0.01,0.02);r-=1;if(fR.w>0.5)return r==0?P0:r==1?unpk(fC2.x):r==2?unpk(fC2.y):r==3?unpk(fC2.z):r==4?vec3(0.8,0.78,0.72):mix(P0,vec3(0.7,0.2,0.2),0.4);
  if(bot)return r==0?P0:r==2?unpk(fC3.x):r==3?unpk(fC3.y):r==4?unpk(fC3.z):r==5?unpk(fC3.w):P0;return r==0?P0:r==1?unpk(fC0.y):r==2?unpk(fC0.z):r==3?unpk(fC1.x):r==4?unpk(fC1.y):unpk(fC1.z);}
`;
const FS_COL=`float gs=fA.w/fA.z,ms=fR.z<0.?-1.:1.,mInk=0.,eGl=0.,skW=0.,m5=0.,tn=2.;vec2 ip=floor(vP/gs+1e-3),ps=(ip+0.5)*gs;bool hdQ=fR.w>0.5,man=fTq.z>0.&&fY.w!=0.&&fC3.x+fC3.y>0.;
bool on=px(ps),ln=false;int r0=gR,c0=gC;bool b0=gB;vec2 n0=gN,q0=gQ;bool nR=true,nL=true,nU=true,nD=true;
if(!on){if(fA.w>(HPP_<80.?2.5:4.5)&&!hdQ&&!man)discard;/* (a small animal far off: no line, it would be all line) */float bst=-1.;int rr=0;bool rb=false;if(px(ps+vec2(0.,gs))){bst=1.;rr=gR;rb=gB;}else if(px(ps-vec2(gs,0.))){bst=1.;rr=gR;rb=gB;}else if(px(ps+vec2(gs,0.))){bst=1.;rr=gR;rb=gB;}else if(px(ps-vec2(0.,gs))){bst=1.;rr=gR;rb=gB;}if(bst<0.)discard;ln=true;r0=rr;b0=rb;c0=0;n0=vec2(0.);}
else{nR=px(ps+vec2(gs,0.));nL=px(ps-vec2(gs,0.));nU=px(ps+vec2(0.,gs));}
bool hol=fM.x>511.9&&uMode.z>0.25&&mod(floor(fM.x/16.0+0.01),16.0)<7.5;/* (chars2d.js: only the outline left of whoever covers Miko) */
#ifdef F2_MASK
if(hol&&!ln)discard;
#else
if(hol)discard;
#endif
bool mem=!hol&&mod(floor(fM.x/8.0+0.01),2.0)>0.5;
if(mem){vec2 q=mod(floor(fA.w<1.5&&uMode.z<0.5?gl_FragCoord.xy:gl_FragCoord.xy),4.0),q2=mod(q,2.0),q4=floor(q/2.0);float by=(4.0*(2.0*q2.x+3.0*q2.y-4.0*q2.x*q2.y)+(2.0*q4.x+3.0*q4.y-4.0*q4.x*q4.y)+0.5)/16.0;if(by>mod(floor(fM.x/16.0+0.01),16.0)/15.0*(hdQ?1.7:1.0)&&!(uMode.y>0.99&&uMode.y<0.9995))
#ifdef F2_MASK
if(uMode.z<0.75)
#endif
discard;}
vec3 P0=unpk(fC0.x),P5=unpk(fC1.z),fcol=rC(r0,b0,P0);vec2 pp=q0-fA.xy;if(r0>14&&!ln)mInk=1.;
float dkS=smoothstep(0.16,0.05,dot(P0,vec3(0.2126,0.7152,0.0722)));
bool fcd=false;if(hdQ&&r0==1&&!ln)skW=1.;if(hdQ&&!ln&&(r0==1||(gs>0.033&&r0==2)))fcd=face(ip,gs,ms,P0,unpk(fC2.x),dkS,r0==1,fcol,mInk,tn,eGl);if(fcd)skW=1.;
float faced=fcd?1.:0.;
if(!hdQ&&r0==1)skW=1.;
/* an animal's eye: the lid of its coat over the dark when it blinks, a light in it otherwise */
if(fE.z!=0.&&!hdQ&&!ln){float R=abs(fE.z),bk=bitf(fE.x,0.,3.)>5.5?1.:blinkK(uET,fE.y,1.6);for(int i=0;i<2;i++){vec2 d=i==0?q0-fY.xy:q0-fY.zw;d.x*=ms;if(max(abs(d.x),abs(d.y))>R+gs)continue;
  if(bk>0.5){if(r0>14||r0==6){fcol=(bitf(fE.x,12.,1.)>0.5?unpk(fC0.z):P0)*0.55;mInk=0.;r0=1;}}
  else if(length(d)<max(R,gs*0.72)){if(fE.z<0.&&abs(d.x)>gs*0.55){fcol=P5;mInk=0.;eGl=1.;tn=3.;}else{fcol=vec3(0.02,0.014,0.02);mInk=1.;if(R>gs*0.95&&d.x<0.&&d.x>-gs&&d.y>0.&&d.y<=gs){fcol=vec3(0.85);mInk=0.;eGl=1.;}}}}}
#ifdef F2_MASK
if(uMode.z<0.5&&mod(floor(fM.x/2.0),2.0)>0.5)discard;
if(uMode.z>0.5&&uNcF>0.5)diffuseColor.rgb=vec3(1.,0.,ln||mInk>0.5?1.:c0>1&&fA.w<1.5?0.9:0.);
if(mem&&uMode.z>0.5)diffuseColor.rgb=vec3(1.,0.06+0.3*mod(floor(fM.x/16.0+0.01),16.0)/15.0,uNcF>0.5?diffuseColor.b:0.);if(hol)diffuseColor.rgb=vec3(1.,0.,0.);
#else
RIM_
float lLs=dot(rimR-rimL,vec3(0.3,0.55,0.15))/(dot(rimR+rimL,vec3(0.3,0.55,0.15))+0.1);
float ink2=0.;
if(!hdQ&&man&&!ln&&!b0&&uMode.x<0.5){float pt=fM.z,vw=fM.y;vec3 P1=unpk(fC0.y);
  if(r0==2||(r0==3&&fC0.z==fC0.y))fcol=patT(P1,P5,unpk(fC1.x),bitf(pt,0.,4.),pp,1.);
  if(r0==2||r0==3){float pr=bitf(pt,7.,4.);
    if(pr>8.5){if(vw<1.5){vec2 p=vec2(pp.x/(vw>0.5?0.8:1.),pp.y);if(abs(p.x)<gs*0.5&&p.y<-0.06){ink2=0.6;if(mod(floor(p.y/gs),3.)<0.5)fcol*=0.4;}if(max(abs(abs(p.x)-0.045),abs(p.y+0.035)*0.7)<gs*0.5)fcol=mix(fcol,vec3(0.8),0.35);}}
    else if(pr>0.5&&(vw<0.5||vw>3.5)){float d=prS(pr,vec2(vw>3.5?-pp.x:pp.x,pp.y+(vw>3.5?0.2:0.22))*0.72);if(d<0.)fcol=length(P5-P1)<0.2?(dot(P1,vec3(0.33))>0.4?vec3(0.05):vec3(0.8)):P5;}
    if(bitf(pt,11.,1.)>0.5&&abs(vw-2.)>0.5){float sx=vw>0.5&&vw<3.5?0.7:1.;if(sgS(pp,vec2(0.09*sx,-0.03),vec2(-0.12*sx,-0.37))<gs*0.6)fcol=vec3(0.06,0.05,0.05);}}
  if(bitf(pt,13.,1.)>0.5&&r0!=6){float sw=vw>1.5&&vw<2.5?0.07:0.1,d=max(abs(pp.y+0.05)-0.036,abs(pp.x)-sw);if(vw<0.5)d=min(d,sgS(pp,vec2(0.035,-0.07),vec2(0.05,-0.24))-0.026);if(d<0.)fcol=P5*(mod(ip.y,2.)<0.5?1.:0.8);}
  if(bitf(pt,12.,1.)>0.5&&vw<1.5&&r0!=6){float x=pp.x/(vw>0.5?0.8:1.),y=-0.07-0.05*(1.-min(1.,x*x/0.0036));if(abs(x)<0.07&&abs(pp.y-y)<gs*0.5)fcol=mix(vec3(0.75,0.52,0.14),vec3(0.95,0.85,0.5),mod(ip.x+ip.y,2.));}}
if(!hdQ&&man&&!ln&&b0&&uMode.x<0.5&&(r0==4||r0==3))fcol=patB(fcol,P5,bitf(fM.z,4.,3.),pp,1.);
if(!hdQ&&man&&!ln&&uMode.x<0.5){float dt=mod(floor(fM.z/16384.),16.);if(dt>0.5){float tT=!b0&&r0>1&&r0<4?1.:0.,tB=b0&&(r0==3||r0==4)?1.:0.,tN=!b0&&r0==1&&pp.y>-0.05&&abs(pp.x)<0.08?1.:0.;vec3 c2=fcol,c3=fcol;float k2=0.,k3=0.;
  detN(dt,pp,fM.y,1e-4,tT,tB,tN,unpk(fC0.y),P5,unpk(fC3.y),c2,k3);detN(dt,pp,fM.y,gs,tT,tB,tN,unpk(fC0.y),P5,unpk(fC3.y),c3,k2);fcol=c2;if(k2>0.2)ink2=max(ink2,min(1.,k2*1.6));}}
/* flat, as a drawing (2026-12-28, the owner: not "ballon like, thick ... inflated", "more 2d cuteness. not 2d representing 3d"): the colour as it is, one soft shade down the side away from the light, a thin line
   where one thing lies over another, a band of light on the hair */
float sdL=lLs>0.3?-1.:1.,nxS=n0.x*ms*sdL;bool hair=hdQ&&r0==2;
float T=2.;if(nxS>(hdQ?0.8:0.66)||(hair&&n0.y<-0.25)||c0==1)T=1.;if(c0>1||ink2>0.5)T=0.;else if(ink2>0.2)T=1.;
if(hair&&c0<1&&fA.z/fA.w>30.){if(n0.y>0.52&&n0.y<0.66&&((nxS<0.02&&nxS>-0.56)||(nxS>0.14&&nxS<0.26)))T=3.;}/* (a short band and a dot) */
if(faced>0.5)T=tn;else if(hdQ&&r0==1&&fA.z/fA.w<30.)T=2.;
{float g=dot(fcol,vec3(0.3,0.55,0.15));fcol=max(mix(vec3(g),fcol,1.1),0.);}vec3 bs=min(fcol,vec3(0.74));float lu=dot(bs,vec3(0.3,0.55,0.15));
vec3 rp=T>2.5?bs*1.3+0.03+lu*0.12:T>1.5?bs:T>0.5?mix(bs*0.66,vec3(0.36,0.27,0.5)*lu,0.18):mix(bs*0.27,vec3(0.24,0.16,0.4)*lu,0.2);
if(skW>0.5&&T<1.5)rp=T>0.5?bs*vec3(0.8,0.6,0.57):bs*vec3(0.62,0.4,0.38);
fcol=rp;if(mInk>0.5&&eGl<0.5&&faced<0.5&&r0>14)fcol=vec3(0.016,0.01,0.02);
vec3 lnC=rC(r0,b0,P0)*0.13+vec3(0.007,0.004,0.01);bool ownInk=distance(uInk,vec3(0.1098,0.0784,0.0941))>0.02;
if(uMode.x>0.5){if(c0>1&&fA.w<1.5&&!ln)mInk=1.;fcol=uMode.x<1.5?vec3(0.92)*(T<0.5?0.84:1.):vec3(0.012);}
if(ln)mInk=1.;m5=r0==6&&!hdQ?1.:0.;
diffuseColor.rgb=fcol;
#endif
`;
const FS_OUT=`outgoingLight=mix(diffuseColor.rgb*0.85,outgoingLight,uMode.y);
if(mem&&uMode.x<0.5&&fM.x<255.9){bool lwM=uMode.y>0.99&&uMode.y<0.9995;vec3 mC=lwM?diffuseColor.rgb:outgoingLight;float mL=min(dot(mC,vec3(0.3,0.55,0.15)),1.0);outgoingLight=mix(mC,vec3(1.0,0.9,0.74)*(lwM?0.11+mL*0.55:0.22+mL),(lwM?0.72:0.45)*(1.0-(lwM?1.0:0.75)*mInk));}
if(uMode.x<0.5){outgoingLight=mix(outgoingLight,max(outgoingLight,diffuseColor.rgb*(hdQ?0.72:0.5)*(1.+1.4*dkS)),max(skW,eGl));if(!ln)outgoingLight=max(outgoingLight,min(diffuseColor.rgb*0.5+vec3(0.012,0.011,0.018)*(0.5+T*0.6),vec3(0.4)));/* (never lost in the dark: indoors, at night) */vec3 lc=min(lLs>0.?rimR:rimL,vec3(1.));float ed=lLs>0.?(nR?0.:1.):(nL?0.:1.);outgoingLight+=min((rimR*(nR?0.:1.)+rimL*(nL?0.:1.))*uRim.rgb*uRim.w*0.5,vec3(1.))*(ln?0.:1.)*(0.25+fcol);}
if(uMode.x>0.5||ownInk)outgoingLight=mix(outgoingLight,uInk,mInk);else if(ln)outgoingLight=lnC*(0.35+0.65*clamp(dot(outgoingLight,vec3(0.33))/max(dot(diffuseColor.rgb,vec3(0.33)),1e-3),0.,1.5));
if(mod(fM.x,2.0)>0.5)outgoingLight+=P5*m5*1.4;
if(uMode.x<0.5){float bc=mix(0.58,0.95,uBloom),k0=bc*0.7,m=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));if(m>k0)outgoingLight*=(k0+(bc-k0)*(1.-exp(-(m-k0)/(bc-k0))))/m;}
if(mem&&fM.x<255.9&&uMode.y>0.99&&uMode.y<0.9995)outgoingLight=mix(outgoingLight,vec3(0.62,0.52,0.4),0.36);
if(mem&&fM.x<255.9&&!(uMode.y>0.99&&uMode.y<0.9995)){float l=dot(outgoingLight,vec3(0.299,0.587,0.114));outgoingLight=mix(vec3(l),outgoingLight,0.3);outgoingLight=mix(outgoingLight,vec3(1.0,0.93,0.82),0.5)+vec3(0.1,0.09,0.07);}
`;
const HP=()=>(PPM*1.45).toFixed(1);/* the felt pen's grid starts at 64 tall, and its line and strokes go a little further out */const FVS=(v,st)=>st?v.replace('mm=sp>1.?1.:','mm=sp>1.&&HPP_<80.?1.:').replace('mg=1.6*mm/ppm','mg=2.3*mm/ppm'):v;const hsh=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h;};
function pixMat(T,TS,mask,st=0){const m=mask?new THREE.MeshBasicMaterial({color:0xffffff,fog:false,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),PR=st?FS_P+feltFace(FACE)+FS_FELT:FS_P+FACE,col=(st?FS_FCOL:FS_COL).replace('RIM_',()=>X.FS_RIM);
  m.defines={};if(mask)m.defines.F2_MASK='';
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,FLATU,{tPX:{value:T},uTS:{value:TS},uVH:VH,uNcF:X.NCF,uET:X.ET,tA0:{value:T},tA1:{value:T},uPm:{value:new THREE.Vector4()}});
    let vs=sh.vertexShader.replace('#include <begin_vertex>',VS_POS).replace('#include <project_vertex>','#include <project_vertex>\nif(abs(flNr-1.)>1e-4){vec4 nr=projectionMatrix*viewMatrix*vec4(cameraPosition+(transformed-cameraPosition)*flNr,1.);if(nr.w>0.06)gl_Position.z=nr.z/nr.w*gl_Position.w;}');
    if(!mask)vs=vs.replace('#include <beginnormal_vertex>','vec3 objectNormal;{vec2 h2=normalize(cameraPosition.xz-iP.xz+vec2(1e-5));objectNormal=normalize(vec3(h2.x*0.62,0.6,h2.y*0.62));}');sh.vertexShader=VS+FVS(vs,st).replace(/HPP_/g,HP());
    let fs=sh.fragmentShader.replace('#include <color_fragment>',()=>col.replace(/HPP_/g,HP()));
    if(!mask){sh.uniforms.uFF=SUNM.ff;fs='uniform float uFF;\n'+fs.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing','true')).replace('#include <opaque_fragment>',()=>FS_OUT+'#include <opaque_fragment>');
      Object.assign(sh.uniforms,FAIRLIT,RMU);sh.vertexShader='varying vec3 vFair;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvFair=(modelMatrix*vec4(transformed,1.0)).xyz;');
      fs=FAIRGL.pars+RMGL.pars+fs.replace('#include <emissivemap_fragment>',FAIRGL.add).replace('#include <emissivemap_fragment>',RMGL.flat).replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(uRmOn>0.5)gl_FragColor.a=uMode.z>0.5&&uNcF>0.5&&mInk>0.5?0.5:1.;');}
    sh.fragmentShader=FS_P0+'vec4 vEp=vec4(0.),vG=vec4(0.),vY=vec4(0.);float vBx=0.;\n'+X.FS_PARS.replace(/varying [^;]+;/g,'').replace(/\bv(M|C[0-3]|E)\b/g,'f$1')+'\n'+PR+fs;};
  const k='pix'+PPM+hsh(VS+VS_POS+PR+col+FS_OUT)+(st?'f':'')+(mask?'m':'');m.customProgramCacheKey=()=>k;return m;}
/* the shadow, as the current ones': the figure once more, laid on the ground behind it; here in its own pixels, two at a time */
const shMat=(T,TS)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,uniforms:{tPX:{value:T},uTS:{value:TS},uVH:VH,uSh:X.SHU},
  vertexShader:VS.replace(',iC2,iC3,iC0,iC1','')+`uniform vec4 uSh;varying vec2 vS;
void main(){vec4 iC0=vec4(0.),iC1=vec4(0.),iC2=vec4(0.),iC3=vec4(0.);`+VS_POS.replace(/if\(iC1\.w>0\.001[\s\S]*$/,'').replace(/HPP_/g,HP())+`float st=mod(floor(hw/1600.+0.0001),16.)/15.*(1.-smoothstep(uSh.z*0.6,uSh.z,length(toC)));
if(st<0.02||uSh.y<0.01||(hd&&iHq.z<=0.)){gl_Position=vec4(2.,2.,2.,1.);return;}
float y=max(vP.y,-0.03);vec3 p=iP.xyz+(Rt*(vP.x+y*uSh.x*0.62)-vec3(hz.x,0.,hz.y)*y*uSh.x)*iP.w+vec3(0.,0.02,0.);vS=vec2(y,st*uSh.y);
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vec3 tc=cameraPosition-p;vec4 nr=projectionMatrix*viewMatrix*vec4(p+tc*min(0.5,(0.04+0.12*clamp(y,0.,1.8))/max(length(tc),0.1)),1.);if(nr.w>0.06)gl_Position.z=nr.z/nr.w*gl_Position.w;}`,
  fragmentShader:FS_P0+FS_P+`varying vec2 vS;void main(){float gs=fA.w*(fA.z/fA.w>50.?4.:fA.z/fA.w>25.?2.:1.)/fA.z;if(!px((floor(vP/gs)+0.5)*gs))discard;if(fR.w>0.5&&vS.x<fA.y+0.03)discard;float a=vS.y*mix(0.95,0.6,clamp(vS.x/1.75,0.,1.));gl_FragColor=vec4(0.03,0.018,0.05,a);}`});

/* ---- the set: one instanced draw, as chars2d.js's */
class PixSet{
  constructor(T,TS,grp){const CAP=X.CAP,g=new THREE.InstancedBufferGeometry(),P=[0,0,0,1,0,0,1,1,0,0,1,0,0,0,1,1,0,1,1,1,1,0,1,1];g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
    const ia=n=>new THREE.InstancedBufferAttribute(new Float32Array(CAP*n),n).setUsage(THREE.DynamicDrawUsage);this.cap=CAP;
    this.A={iP:ia(4),iX:ia(4),iB:ia(4),iBb:ia(4),iBq:ia(4),iL:ia(4),iH:ia(4),iHq:ia(4),iHa:ia(4),iC0:ia(4),iC1:ia(4),iC2:ia(4),iC3:ia(4)};for(const k in this.A)g.setAttribute(k,this.A[k]);
    g.instanceCount=0;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e9);this.g=g;this.n=0;this.own=[];this.dirty=false;this.T=T;this.TS=TS;
    this.mesh=new THREE.Mesh(g,pixMat(T,TS,false));this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.name='pixel-people';this.mesh.onBeforeRender=()=>{this.seen=true;};this.grp=grp||new THREE.Group();this.grp.userData.noTiny=true;this.grp.add(this.mesh);if(!grp)scene.add(this.grp);
    const sg=new THREE.InstancedBufferGeometry();sg.setIndex(g.index);sg.setAttribute('position',g.attributes.position);for(const k of ['iP','iX','iB','iBb','iBq','iL','iH','iHq','iHa'])sg.setAttribute(k,this.A[k]);sg.instanceCount=0;sg.boundingSphere=g.boundingSphere;
    const sm=this.shd=new THREE.Mesh(sg,shMat(T,TS));sm.frustumCulled=false;sm.visible=false;sm.renderOrder=-1;sm.name='pixel-shadows';this.grp.add(sm);
    this.maskMat=pixMat(T,TS,true);}
  alloc(o){if(this.n>=this.cap)return -1;const i=this.n++;this.own[i]=o;this.count();return i;}
  count(){this.g.instanceCount=this.n;this.mesh.visible=this.n>0;const d=this.shd;d.geometry.instanceCount=this.n;d.visible=this.n>0&&X.SHU.value.y>0.01;}
  free(i){const l=--this.n;if(i!==l){const o=this.own[l];this.own[i]=o;o.slot=i;for(const k in this.A){const a=this.A[k],s=a.itemSize;a.array.copyWithin(i*s,l*s,l*s+s);}}this.own[l]=null;this.count();this.dirty=true;}
  flush(){if(!this.dirty)return;this.dirty=false;for(const k in this.A){const a=this.A[k];a.clearUpdateRanges();a.addUpdateRange(0,Math.max(1,this.n)*a.itemSize);a.needsUpdate=true;}}}

/* ---- each body, each frame */
const kitOf=b=>X.FKITS[b.h.kit.name]||b.h.kit;
/* the head, its colours and the clothes' details, as chars2d.js's packN has them */
function pack(b,fl){const w=fl.nw,po=((fl.pat>>7)&15)===9&&!w.p9||fl.lips;let h=fl.head===w.h0?w.h:fl.head,job=po?null:X.jobOf(fl);const HE=X.HEADS;
  if(job&&job[1]){const j=X.HI(X.LONGH.has(HE[h].k)||HE[h].k==='hijab'?'bun':'crop',job[1]);if(j>=0&&HE[h].k!=='hijab'&&HE[h].k!=='turban')h=j;}
  const own=h===w.h&&w.h!==w.h0,H=HE[h],hp=fl.hp||[0,0,0],dim=(v,k)=>(Math.round(((v>>16)&255)*k)<<16)|(Math.round(((v>>8)&255)*k)<<8)|Math.round((v&255)*k);
  const p={h,hp:own&&w.hat1!==null?[hp[0],w.hat1,w.hat2??dim(w.hat1,0.82)]:H.hat==='hard'||H.hat==='chef'?[hp[0],hp[1]||0xf0c020,hp[1]||0xf0c020]:H.hat==='kepi'?[hp[0],hp[1]||0x1e2a48,0x141418]:hp};
  let det=job?job[0]:((fl.pat>>7)&15)===9?0:w.det,pat=fl.pat||0;const pr=(pat>>7)&15;if(det===16){det=0;if(!pr)pat|=9<<7;}else if(det&&pr&&![1,2,5,12,13].includes(det))det=0;if(po)det=0;p.pat=(pat&16383)+det*16384;
  let F=fl.face|0;if(w.beard&&((F>>20)&7)<2)F=(F&~(7<<20))|(2<<20);p.face=F;p.fem=w.fem||fl.lips?1:0;return fl.px=p;}
const STEP=PI/24,q8=t=>Math.abs(t)<0.075?0:Math.round(t/STEP)*STEP,gr=v=>Math.round(v*PPM)/PPM;
export function put(b,x,y,z,yaw,pitch,roll){const SE=SET,i=b.slot,K=kitOf(b),fl=b.fl,A=SE.A,s=b.s*(K.ks||1),C_=X.CELLS;if(!Number.isFinite(x+y+z+yaw+(pitch||0)+(roll||0)+b.t)||!Number.isFinite(camera.position.x+camera.position.z))return;
  const nw=K.human?fl.nw||(fl.nw=X.personOf(b,fl,K)):null,cp=camera.position,dx=cp.x-x,dz=cp.z-z,cy=cs(yaw),sy=sn(yaw),phi=Math.atan2(dx*cy-dz*sy,dx*sy+dz*cy),[q,f,src]=X.frameOf(K,b.c,b.t);let E=null,cells=null,hy=0,hr=0;
  if(K.human){E=X.humanCells(fl,src);if(!E)return;hy=X.HHY[q.s+f]+(b.hyo||0);hr=X.HHR[q.s+f];}else{cells=K.cells[src]||K.cells.idle||K.cells.still;if(!cells)return;}
  const nn=E?E.n:cells.n;let fr=Math.floor(f*nn/q.n);if(K.flapN&&b.fa!==undefined)fr=cl(Math.round((b.fa+1)/2*(nn-1)),0,nn-1);
  const av=Math.abs(phi)/(PI/4);let v=Math.min(4,Math.round(av)),mir=phi<0;if(b._v!==undefined&&Math.abs(av-b._v)<0.62)v=b._v;if(v>b.vcap)v=b.vcap;b._v=v;if((v===0||v===4)&&b._m!==undefined)mir=b._m;b._m=mir;
  if(mir&&b.inst&&X.ONEWAY.has(b.inst)){if(v<=1){v=0;mir=false;}else if(v>=3){v=4;mir=false;}}
  let C,Bc=null;if(E){const ta=E.T[fl.top]||E.T.tee,ba=E.B[fl.bot]||E.B.slim,k=fr*5+v;C=C_[ta[k]];Bc=b.noLegs?null:C_[ba[k]];/* (under a blanket: chars2d.js) */}else C=C_[cells.cells[fr*5+v]];if(!C||!C.w)return;
  let tilt=0;if(pitch||roll){const sr=sn(roll),cr=cs(roll),sp=sn(pitch),cpp=cs(pitch),ux=-sr*cy+cr*sp*sy,uy=cr*cpp,uz=sr*sy+cr*sp*cy,dl=Math.hypot(dx,dz)||1;tilt=Math.atan2((ux*dz-uz*dx)/dl,uy);}tilt=q8(tilt);
  const lt=performance.now()/1000,P=A.iP.array,Xa=A.iX.array,Bq=A.iBq.array,Bu=A.iB.array,Bb=A.iBb.array,Lq=A.iL.array,o=i*4;P[o]=x;P[o+1]=y;P[o+2]=z;P[o+3]=s;if(b._es===undefined)b._es=X.hh((b.slot+1)*977+Math.round(x*13))*0.999;
  const pk=nw&&(fl.px&&b._pd?fl.px:pack(b,fl)),ws=nw?(nw.po?1:nw.ws):1;Xa[o]=tilt;Xa[o+1]=ws;Xa[o+2]=pk?pk.pat:0;Xa[o+3]=(b._lk<15&&X.lensFlags?X.lensFlags(b,fl.flags):fl.flags||0)+(mir?4:0);
  Bu[o]=C.u0;Bu[o+1]=C.v0;Bu[o+2]=C.du;Bu[o+3]=C.dv;Bq[o]=C.x0;Bq[o+1]=C.y0;Bq[o+2]=C.w;Bq[o+3]=C.h;
  if(Bc&&Bc.w){Bb[o]=Bc.u0;Bb[o+1]=Bc.v0;Bb[o+2]=Bc.du;Bb[o+3]=Bc.dv;Lq[o]=Bc.x0;Lq[o+1]=Bc.y0;Lq[o+2]=Bc.w;Lq[o+3]=Bc.h;}else for(let k=0;k<4;k++)Bb[o+k]=Lq[o+k]=0;
  const Hu=A.iH.array,Hq=A.iHq.array,Ha=A.iHa.array,sh=1600*X.shadeOf(b,x,y,z,lt);let vh=0,mh=false;
  if(K.human&&fl.head>=0){const ph=phi-hy,ah=Math.abs(ph)/(PI/4);vh=Math.min(4,Math.round(ah));mh=ph<0;if(b._vh!==undefined&&Math.abs(ah-b._vh)<0.62)vh=b._vh;if(vh>b.vcap)vh=b.vcap;b._vh=vh;if((vh===0||vh===4)&&b._mh!==undefined)mh=b._mh;b._mh=mh;
    const HC=C_[X.HK.heads[pk.h][vh]],kid=nw.kid,hs=X.HS*(kid?nw.hs:1),hx=hs;if(mh){Hu[o]=HC.u0+HC.du;Hu[o+2]=-HC.du;Hq[o]=-(HC.x0+HC.w)*hx;}else{Hu[o]=HC.u0;Hu[o+2]=HC.du;Hq[o]=HC.x0*hx;}Hu[o+1]=HC.v0;Hu[o+3]=HC.dv;Hq[o+1]=HC.y0*hs;Hq[o+2]=HC.w*hx;Hq[o+3]=HC.h*hs;
    const ax=(mir?-C.nx:C.nx)*ws,ay=C.ny,ct=cs(tilt),st=sn(tilt),hu=nw.po?0:nw.hu;Ha[o]=gr(ax*ct+ay*st-hu*0.3*sn(phi));Ha[o+1]=gr(-ax*st+ay*ct-hu*0.22);Ha[o+2]=tilt+q8((mir?-hr:hr)+(b.lu?b.lu*sn(phi):0));Ha[o+3]=vh+5*v+800+sh+(X.HFR[q.s+f]>>v&1?25600:0);}
  else{Hq[o]=Hq[o+1]=Hq[o+2]=Hq[o+3]=0;Ha[o]=Ha[o+1]=Ha[o+2]=0;Ha[o+3]=5*v+800+sh;const e=C.eyes;if(e&&e.length){Hu[o]=e[0];Hu[o+1]=e[1];Hu[o+2]=e.length>3?e[3]:e[0];Hu[o+3]=e.length>3?e[4]:e[1];}else for(let k=0;k<4;k++)Hu[o+k]=0;}
  {const c0=A.iC0.array,c1=A.iC1.array,hu=K.human;if(hu)X.warmTo(b,x,z,nw);
    c0[o+3]=X.eyeState(b,x,y+(hu?1.5*s:(K.spec&&K.spec.H||0.3)*1.2),z,cy,sy,(hu?vh:v)*PI/4,hu?mh:mir,hu)%8192;if(hu){const bt=c0[o+3];c0[o+3]=bt-((bt>>10)&1)*1024+(pk.fem?1024:0);}else c0[o+3]+=C.em?4096:0;c0[o+3]+=Math.floor(b._es*64)*8192;
    c1[o+3]=!hu&&C.eyes&&C.eyes.length?(C.eg?-1:1)*(100+C.eyes[2]):b.pull?Math.min(19,b.pull):hu&&!b.noPull&&X.HSEAT[q.s+f]?20+1.1*cl(0.6+1.6*cs(phi),0,1):0;}
  if(!b._pd){const c0=A.iC0.array,c1=A.iC1.array,c2=A.iC2.array,c3=A.iC3.array,p=fl.pal,h=pk?pk.hp:fl.hp||[0,0,0];c0[o]=p[0];c0[o+1]=p[1];c0[o+2]=p[2];c1[o]=p[3];c1[o+1]=p[4];c1[o+2]=p[5];c2[o]=h[0];c2[o+1]=h[1];c2[o+2]=h[2];c2[o+3]=pk?pk.face:0;
    c3[o]=p[6]||0;c3[o+1]=p[7]||0;c3[o+2]=p[8]||0;c3[o+3]=p[9]||0;b._pd=1;}
  b._q=q;b._f=f;SE.dirty=true;}
const _sz=new THREE.Vector2();
export function flush(dog){if(!SET)return;X.setDog(dog||null);SET.flush();SET.count();renderer.getDrawingBufferSize(_sz);VH.value=_sz.y/2;}
/* the figure mask (the outlined, flat-white looks), drawn from the current set's stand-in, which is always in the scene */
export function mask(r,s,cam){const SE=SET,me=SE.mesh;if(!s.overrideMaterial||!SE.n||!me.visible||!SE.seen)return;SE.seen=false;/* (only what was just drawn: chars2d.js) */SE.maskMat=SE.fresh?SE.fresh(r,SE.maskMat):SE.maskMat;me.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,me.matrixWorld);me.normalMatrix.getNormalMatrix(me.modelViewMatrix);r.renderBufferDirect(cam,s,me.geometry,SE.maskMat,me,null);}
export {kitOf};
/* the look: 0 the pixels, 1 the felt pen. The same draw, sheet and shadow */
export function look(st){const E=SET,L=E.lk||(E.lk=[{m:E.mesh.material,k:E.maskMat}]);if((E.st||0)===st)return;L[E.st||0].k=E.maskMat;const n=L[st]||(L[st]={m:pixMat(E.T,E.TS,false,st),k:pixMat(E.T,E.TS,true,st)});E.mesh.material=n.m;E.maskMat=n.k;E.st=st;}
export const set=()=>SET,ctx=()=>X,VHset=v=>{VH.value=v;};

/* ---- the sheet's table (a line a cell: its box in pixels, its pixels a metre, its place, the eyes) */
export function cellsFrom(X_,buf,TW,TH){const I=new Int16Array(buf),n=I.length/16;if(n!==X_.CELLS.length)return false;for(let i=0;i<n;i++){const c=X_.CELLS[i],o=i*16,p=I[o+4]||1;c.x0=I[o]/p;c.y0=I[o+1]/p;c.w=I[o+2]/p;c.h=I[o+3]/p;c.u0=I[o+5]/TW;c.v0=I[o+6]/TH;c.du=I[o+2]/TW;c.dv=I[o+3]/TH;
    const f=I[o+7],ne=f>>4;c.eg=f&1;c.em=(f>>1)&1;c.eyes=null;if(ne){c.eyes=[];for(let k=0;k<Math.min(2,ne);k++)c.eyes.push(I[o+8+k*3]/2000,I[o+9+k*3]/2000,I[o+10+k*3]/2000);}}return true;}
/* p128.bin / p64.bin, as pack.py writes them */
export async function load(url){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),[w,h,n]=new Int32Array(b,0,3),t=b.slice(12,12+n*32),N=w*h,o=12+n*32,A=new Uint8Array(b,o,N),B=new Uint8Array(b,o+N,N),d=new Uint8Array(N*2);
  for(let i=0,k=0;i<N;i++){d[k++]=A[i];d[k++]=B[i];if((i&0xffffff)===0xffffff)await new Promise(q=>setTimeout(q,0));}return {data:d,width:w,height:h,table:t};}
export async function make(X_,bmp,buf,fresh,grp){X=X_;const TW=bmp.width,TH=bmp.height;if(!cellsFrom(X,buf,TW,TH))throw new Error('the sheet and the clips are not of the same day: bake it again (data/pixel/bake.html)');
  PPM=new Int16Array(buf)[X.HCELL.idle.T.tee[0]*16+4]||40;
  const T=new THREE.DataTexture(bmp.data,TW,TH,THREE.RGFormat,THREE.UnsignedByteType);T.flipY=false;T.colorSpace=THREE.NoColorSpace;T.generateMipmaps=false;T.minFilter=T.magFilter=THREE.NearestFilter;T.unpackAlignment=1;T.needsUpdate=true;T.onUpdate=()=>{if(!window.OUT)T.image.data=null;};/* (on the GPU: the copy here let go) */
  SET=new PixSet(T,new THREE.Vector2(TW,TH),grp);SET.fresh=fresh;for(const k in X.FKITS)X.FKITS[k].hh={kit:X.FKITS[k]};return SET;}
