// ============================================================================
//  MIKO — felt2d: the third set of characters (2026-12-28, the owner: "make a new one a mix of pixelated and felt pen"). A small pixel figure, 64 tall at the most, coloured in by hand with felt pens:
//  a thick dark line on the pixel grid, redrawn a little differently four times a second; one pen a thing, in strokes all one way, darker where two strokes meet, the paper left white here and there, a stroke now
//  and then past the line. No nose, the same eyes on everybody, a small mouth.
//  How: the pixel set's own sheet, clips and draw (pixel2d.js), only the picture is another: no file, no picture memory of its own. pixel2d.js look(1) puts it on.
//  What is on the grid (the line, the face, which thing is where) is read at the grid; the strokes run over it, finer. Far off the strokes melt into one colour, so nothing glitters.
// ============================================================================
const lin=h=>[16,8,0].map(s=>Math.pow(((h>>s)&255)/255,2.2).toFixed(4)).join(','),gam=h=>[16,8,0].map(s=>Math.pow(((h>>s)&255)/255,1.1).toFixed(4)).join(',');/* (compared as square roots: cheap) */
const pal=(n,L)=>`vec3 ${n}(vec3 c){float d=1e9,e;vec3 b=c,q,l=sqrt(max(c,0.));\n${L.map(h=>`q=vec3(${gam(h)})-l;e=dot(q*q,vec3(1.,1.3,0.9));if(e<d){d=e;b=vec3(${lin(h)});}`).join('\n')}\nreturn b;}\n`;
/* the pens in the box: thirteen for clothes, five for skin, eleven for coats of fur, six for hair */
export const FELT_PENS=pal('pCl',[0xf3ead8,0xe9563f,0xf2a93b,0xf6d25a,0x4f9d69,0x2f6f73,0x5fa8d3,0x2b4c8c,0xd98cb3,0x7a4f9a,0x9a5b3c,0x3c4263,0xa9bcc6])+pal('pSk',[0xffdcc0,0xf2bd92,0xd3925f,0x9a5f3c,0x6a3f2a])
  +pal('pAn',[0xf3ead8,0xe8c48a,0xd9994f,0xa8653a,0x6b432e,0x5b5058,0x8d9196,0xc9cac8,0x5f6c7a,0x2f6f63,0xeba3a0])+pal('pHa',[0x2c2328,0x5a3423,0xa7642f,0xe8b95a,0xd9d4cb,0xb8452b]);
/* the strokes: a colour put on white paper by a pen at p (metres of the figure), fw: how much of a metre a pixel of the picture is, sk: skin and faces, quieter. Works for Miko too (mikofelt.js) */
export const FELT_INK=`const vec3 PAPER=vec3(0.87,0.85,0.8);
vec3 felt(vec3 c,vec2 p,float fw,float sd,float sk){const float W=0.043;float k=smoothstep(0.62,0.2,fw/W);if(k<=0.)return c;
  float a=dot(p,vec2(0.8,0.6)),u=(dot(p,vec2(-0.6,0.8))+(vn(vec2(a*6.,sd*40.))-0.5)*0.022)/W+sd*9.,i=floor(u),f=u-i,aa=clamp(fw/W,0.04,0.5),h=h21(vec2(i,floor(sd*64.))),n=vn(vec2(a*8.+h*50.,i*3.7)),w=0.2+0.12*h,dk=smoothstep(0.02,0.16,dot(c,vec3(0.3,0.55,0.15)));
  float ov=(1.-smoothstep(w-aa*0.5,w+aa*0.5,f))*smoothstep(0.,aa,f),gap=(1.-smoothstep(w*0.6-aa*0.5,w*0.6+aa*0.5,f))*smoothstep(0.6,0.7,n);ov*=1.-gap;
  vec3 one=c*(1.+(h-0.5)*0.16)+(1.-dk)*0.012,two=c*mix(vec3(0.62),vec3(0.86,0.76,0.72),sk),pa=mix(PAPER,c,sk*0.65+(1.-sk)*(1.-dk)*0.45);return mix(c,mix(mix(one,two,ov*0.85),pa,gap*0.92),k);}
`;
export const FS_FELT=FELT_PENS+FELT_INK+`const vec3 PEN=vec3(0.022,0.014,0.022);
/* near black clothes, and half the town wears them, are one of five deep pens, so the line stays the darkest thing */
vec3 pCd(vec3 c){if(dot(c,vec3(0.3,0.6,0.1))>0.022)return pCl(c);float h=fract((fC0.y+fC3.y*3.+fC1.z*7.)*0.000618+fC0.x*0.0137);return h<0.3?vec3(0.045,0.054,0.125):h<0.5?vec3(0.028,0.159,0.171):h<0.68?vec3(0.19,0.075,0.29):h<0.86?vec3(0.36,0.075,0.06):vec3(0.024,0.072,0.26);}
/* what goes on the legs is never the top's own colour, and no cloth is the skin's */
vec3 lg(vec3 k,vec3 t){return distance(sqrt(k),sqrt(t))<0.1?dot(k,vec3(0.33))>0.2?k*0.42:mix(k,vec3(0.86,0.8,0.68),0.62):k;}
vec3 aw(vec3 k,vec3 s){return distance(sqrt(k),sqrt(s))<0.17?dot(s,vec3(0.33))>0.25?vec3(0.078,0.34,0.14):vec3(0.86,0.8,0.68):k;}
vec3 stC(int r,bool bt,vec3 P0,bool man){if(r>14)return PEN;vec3 C=rC(r,bt,P0);bool hd=fR.w>0.5;if(!man)return pAn(C);if(r==1||distance(C,P0)<0.004)return pSk(P0);if(hd)return r==2?pHa(C):aw(pCd(C),pSk(P0));
  vec3 t=aw(pCd(unpk(fC0.y)),pSk(P0));if(!bt&&r<6)return t;C=aw(pCd(C),pSk(P0));return (bt?r!=5:true)?lg(C,t):C;}
/* one thing: a line goes round it */
int part(int r,bool bt){return r==1?1:fR.w>0.5?(r==2?2:3):bt?(r==5?6:5):r<6?4:7;}
`;
/* the face is the pixel set's (FACE in pixel2d.js) at its small size, with fewer things in it: no nose, no stubble, no whites, the eyes dark on everybody */
export const feltFace=s=>[['float th=fM.y*0.7853982;if(cos','float th=fM.y>0.5&&fM.y<1.5?0.42:fM.y*0.7853982;if(cos'],['float a=s*(v>1.5?0.86:EA);','float a=s*(v>1.5?0.86:v>0.5?0.42:EA);'],/* (turned a little: both eyes stay on the face) */['&&(A||v<0.5)){col=mix(P0*vec3(0.72','&&false){col=mix(P0*vec3(0.72'],['if(bd<1.5){if(low)','if(bd<1.5){if(false)'],['ox<2.5&&l.y>-0.5&&l.y<1.5&&(dk>0.5||fem>0.5)','ox<2.5&&false'],['(l.y>1.5&&l.x<0.5?4:l.y<0.5?2:1)','(l.y>1.5&&l.x<0.5?4:1)']].reduce((t,[a,b])=>{if(!t.includes(a))throw new Error('felt2d: the face has changed: '+a);return t.replace(a,b);},s);
/* in the place of the pixel set's FS_COL, the same variables after it */
export const FS_FCOL=`float gs=fA.w/fA.z,ms=fR.z<0.?-1.:1.,mInk=0.,eGl=0.,skW=0.,m5=0.,tn=2.,T=2.,fw=max(length(vec2(dFdx(vP.y),dFdy(vP.y))),1e-5);bool hdQ=fR.w>0.5,man=fTq.z>0.&&fY.w!=0.&&fC3.x+fC3.y>0.,wt=uMode.x>0.5;
float nr=smoothstep(0.42,0.2,fw/gs),tk=floor(uET*4.+fE.y*8.);vec2 vQ=vP;if(nr>0.)vQ+=(vec2(vn(vP*21.+tk*3.7),vn(vP*21.+31.+tk*5.1))-0.5)*gs*0.75*nr;/* (the grid itself is drawn by hand) */
vec2 ip=floor(vQ/gs+1e-3),ps=(ip+0.25)*gs;bool on=px(ps),ln=false;int r0=gR,c0=gC;bool b0=gB;vec2 q0=gQ;bool nR=true,nL=true;vec2 pp=hdQ||!man?vec2(9.):vec2(vQ.x*fR.x-vQ.y*fR.y,vQ.x*fR.y+vQ.y*fR.x)-fA.xy;
if(pp.y>0.05&&pp.y<0.15&&abs(pp.x)<0.078&&(!on||r0==1))discard;/* (a neck, never up over the chin) */bool seam=false;
bool hol=fM.x>511.9&&uMode.z>0.25&&mod(floor(fM.x/16.0+0.01),16.0)<7.5;/* (chars2d.js: only the outline left of whoever covers Miko) */
#ifdef F2_MASK
if(hol&&on)discard;
#else
if(hol)discard;
#endif
bool mem=!hol&&mod(floor(fM.x/8.0+0.01),2.0)>0.5;
if(mem){vec2 q=mod(floor(gl_FragCoord.xy),4.0),q2=mod(q,2.0),q4=floor(q/2.0);float by=(4.0*(2.0*q2.x+3.0*q2.y-4.0*q2.x*q2.y)+(2.0*q4.x+3.0*q4.y-4.0*q4.x*q4.y)+0.5)/16.0;if(by>mod(floor(fM.x/16.0+0.01),16.0)/15.0*(hdQ?1.7:1.0)&&!(uMode.y>0.99&&uMode.y<0.9995))
#ifdef F2_MASK
if(uMode.z<0.75)
#endif
discard;}
vec3 P0=unpk(fC0.x),fcol;float dkS=smoothstep(0.16,0.05,dot(P0,vec3(0.2126,0.7152,0.0722))),wo=vn(vP*13.+fE.y*50.)-0.5;
/* the pen's colour is put down a little beside the line, more or less with every stroke */
vec2 of=(vec2(-0.45,0.3)+vec2(wo*1.9,-wo*1.3))*gs*(hdQ?0.75:1.)*nr;
if(!on){if(fA.w>4.5&&!hdQ&&!man)discard;ln=px(ps+vec2(0.,gs))||px(ps-vec2(gs,0.))||px(ps+vec2(gs,0.))||px(ps-vec2(0.,gs));
  if(!ln){/* past the line: only the colour's own overrun */
#ifdef F2_MASK
    discard;
#else
    if(wt||nr<0.3||mem||!px(vP+of*1.7)||gR>14||gR==1)discard;
#endif
  }r0=gR;b0=gB;c0=0;}
else{int k=part(r0,b0),m=c0;bool li=false;if(m<2&&r0!=1&&nr>0.&&px(ps+gs*0.5))m=gC;/* (a line of the sheet is half as wide as this grid: looked for twice) */nR=px(ps+vec2(gs,0.));if(nR&&part(gR,gB)!=k)li=true;nL=px(ps-vec2(gs,0.));if(nL&&part(gR,gB)==1&&k!=1)li=true;if(px(ps+vec2(0.,gs))&&part(gR,gB)!=k)li=true;if(pp.y>-0.045&&abs(pp.x)<0.075)li=false;/* (no collar of black) */
  /* lines inside: round the hair, at the collar, the waist and the cuffs, never on the skin; not from far off */
  if(r0<15&&fA.z/fA.w>30.){if(man&&r0!=1&&k!=6&&li)ln=true;seam=m>1&&r0!=1;}}/* (a seam, an arm over the body: the same pen once more) */
if(!ln){
#ifndef F2_MASK
  int rf=r0;bool bf=b0;if(on&&nr>0.&&!wt&&r0<15&&!(hdQ&&r0==1)){if(px(vP+of)&&gR<15&&!(hdQ&&gR==1)){rf=gR;bf=gB;}else rf=gR==0?0:r0;}
  fcol=rf==0?PAPER:felt(stC(rf,bf,P0,man),vP,fw,fE.y,rf==1?1.:0.);if(seam&&!wt)fcol*=0.42;if(r0>14&&on)mInk=1.;if(rf==1&&man)skW=1.;
#else
  if(r0>14)mInk=1.;fcol=vec3(0.);
#endif
}else{fcol=PEN;}
bool fcd=false;if(hdQ&&on&&(r0==1||(gs>0.033&&r0==2))){float ink=0.;vec3 c2=fcol;fcd=face(ip,gs,ms,pSk(P0),unpk(fC2.x),dkS,r0==1,c2,ink,tn,eGl);if(fcd||r0==1){if(distance(c2,fcol)>1e-4){fcol=c2;ln=false;}mInk=max(mInk,ink);skW=1.;}}
/* an animal's eyes: the people's, two pixels by three with a light, a line in a blink; what the sheet has round them is the coat again */
if(fE.z!=0.&&!hdQ&&on){float R=abs(fE.z),bk=bitf(fE.x,0.,3.)>5.5?1.:blinkK(uET,fE.y,1.6);bool ey=false,nx=false,rd=false;vec2 E=gs<0.033&&R>gs*0.42?max(vec2(R*0.9,R*1.15),vec2(0.99,1.49)*gs):vec2(max(R*0.8,gs*0.6));
  for(int i=0;i<2;i++){vec2 d=i==0?q0-fY.xy:q0-fY.zw;d.x*=ms;vec2 a=abs(d);if(a.x>max(E.x,R)+gs||a.y>max(E.y,R)+gs)continue;nx=true;if(length(d)<R*1.15)rd=true;if(a.x>E.x||a.y>E.y||(bk>0.5&&a.y>gs*0.5))continue;ey=true;fcol=PEN;mInk=1.;ln=false;
    if(bk<0.5&&E.y>gs*1.4&&d.x<gs*1.01-E.x&&d.y>E.y-gs*1.01){fcol=vec3(0.85);mInk=0.;eGl=1.;}}
  if(nx&&!ey){vec3 K=stC(r0>4||rd?1:r0,false,P0,man);bool dk=dot(K,vec3(0.3,0.55,0.15))<0.13;if(r0>4||rd||dk){fcol=wt?vec3(0.92):dk&&gs<0.033?PAPER:felt(K,vP,fw,fE.y,0.);mInk=0.;ln=false;}}/* (on dark fur a ring of paper, or the eye would be lost) */if(nx)r0=1;}
#ifdef F2_MASK
if(uMode.z<0.5&&mod(floor(fM.x/2.0),2.0)>0.5)discard;
if(uMode.z>0.5&&uNcF>0.5)diffuseColor.rgb=vec3(1.,0.,ln||mInk>0.5?1.:0.);
if(mem&&uMode.z>0.5)diffuseColor.rgb=vec3(1.,0.06+0.3*mod(floor(fM.x/16.0+0.01),16.0)/15.0,uNcF>0.5?diffuseColor.b:0.);if(hol)diffuseColor.rgb=vec3(1.,0.,0.);
#else
RIM_
float lLs=0.;vec3 P5=unpk(fC1.z),lnC=PEN;bool ownInk=distance(uInk,vec3(0.1098,0.0784,0.0941))>0.02;fcol=min(fcol,vec3(0.8));if(!wt)nR=nL=true;/* (no light along the edge: it is paper) */
if(wt)fcol=uMode.x<1.5?vec3(0.92):vec3(0.012);if(ln)mInk=1.;m5=r0==6&&!hdQ?1.:0.;
diffuseColor.rgb=fcol;
#endif
`;
