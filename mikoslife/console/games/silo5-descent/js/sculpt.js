// SILO 5: the bodies. Every monster is a distance field (a sum of capsules, ellipsoids and boxes with noise and
// carved holes), meshed here and skinned to one skeleton. No three.js in this file, so it can run in a worker.
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const BN=['hips','sp1','sp2','chest','neck','head','jaw','armL','foreL','handL','fingL','armR','foreR','handR','fingR','thighL','shinL','footL','thighR','shinR','footR','tipL','tipR'];
export const BI=Object.fromEntries(BN.map((n,i)=>[n,i]));
export const PAR={sp1:'hips',sp2:'sp1',chest:'sp2',neck:'chest',head:'neck',jaw:'head',armL:'chest',foreL:'armL',handL:'foreL',fingL:'handL',armR:'chest',foreR:'armR',handR:'foreR',fingR:'handR',thighL:'hips',shinL:'thighL',footL:'shinL',thighR:'hips',shinR:'thighR',footR:'shinR',tipL:'fingL',tipR:'fingR'};
export let J={hips:[0,1.6,0],sp1:[0,1.72,-.01],sp2:[0,1.92,-.02],chest:[0,2.12,-.02],neck:[0,2.42,-.03],head:[0,2.68,0],jaw:[0,2.77,.02]};
for(const [s,k] of [['L',1],['R',-1]]){J['arm'+s]=[.205*k,2.36,-.015];J['fore'+s]=[.385*k,1.72,-.03];J['hand'+s]=[.49*k,1.07,0];J['fing'+s]=[.5*k,.945,.01];J['thigh'+s]=[.085*k,1.55,0];J['shin'+s]=[.1*k,.82,.015];J['foot'+s]=[.1*k,.1,-.02];J['tip'+s]=[.478*k,.852,.012]}
const J0=J,J1={...J};for(const [s,k] of [['L',1],['R',-1]]){J1['arm'+s]=[.24*k,2.345,-.015];J1['fore'+s]=[.4*k,1.7,-.03]}
export const HC=[0,2.82,.03]; // head centre
export const PR=[]; // primitives: t 0 = tapered capsule, 1 = ellipsoid
export function rc(b,a,c,r1,r2,k=.02){const x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2],L=x*x+y*y+z*z;PR.push({t:0,b:BI[b],a,d:[x,y,z],L:L||1e-9,r1,dr:r2-r1,k,c:[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2],R:Math.sqrt(L)/2+Math.max(r1,r2)})}
function el(b,c,r,k=.02){PR.push({t:1,b:BI[b],c,r,m:Math.min(...r),k,R:Math.max(...r)})}
function bx(b,c,r,rd,k=.02){PR.push({t:2,b:BI[b],c,r,rd,k,R:Math.hypot(...r)})}
export const hd=(x,y,z)=>[HC[0]+x,HC[1]+y,HC[2]+z];
function defineTorso(){
  el('hips',[0,1.6,0],[.122,.085,.078],.03);
  el('sp1',[0,1.8,-.012],[.097,.15,.064],.05);
  el('chest',[0,2.13,-.012],[.143,.235,.1],.05);
  rc('chest',[-.19,2.355,-.02],[.19,2.365,-.02],.036,.034,.05);
  rc('chest',[0,2.02,.082],[0,2.33,.072],.014,.018,.03);
  for(let y=1.68,i=0;y<2.56;y+=.052,i++){const z=y<1.95?-.068-.02*(y-1.68)/.27:y<2.25?-.092-.02*Math.sin((y-1.95)/.3*3.14):-.1+(y-2.25)*.13;el(y<1.8?'sp1':y<2?'sp2':y<2.42?'chest':'neck',[.004*Math.sin(i*1.7),y,z],[.012,.017,.02],.014)}
  rc('neck',[0,2.36,-.035],[0,2.68,0],.056,.047,.03);
  el('neck',[.004,2.53,.022],[.012,.02,.016],.014);
  for(const [s,k] of [['L',1],['R',-1]]){
    const sh=J['arm'+s],eb=J['fore'+s],wr=J['hand'+s],kn=J['shin'+s],an=J['foot'+s];
    rc('hips',[.05*k,1.655,.055],[.118*k,1.685,.0],.014,.02,.02);
    rc('chest',[.016*k,2.352,.066],[.175*k,2.4,.0],.0105,.013,.012);
    el('chest',[.095*k,2.22,-.098],[.052,.088,.02],.025);
    rc('neck',[0,2.53,-.045],[.16*k,2.395,-.035],.024,.02,.05);
    el('chest',[.085*k,2.4,-.022],[.085,.062,.034],.05);rc('chest',[.03*k,2.47,-.03],[.15*k,2.39,-.02],.034,.03,.05);
    rc('neck',[.014*k,2.36,.058],[.046*k,2.655,-.012],.0085,.0095,.012);
    rc('arm'+s,sh,eb,.041,.028,.03);el('arm'+s,[sh[0]+.055*k,2.17,.008],[.03,.12,.033],.03);el('arm'+s,sh,[.043,.045,.045],.03);
    el('fore'+s,eb,[.029,.036,.033],.018);rc('fore'+s,eb,wr,.031,.019,.02);el('fore'+s,[eb[0]+.028*k,1.58,-.01],[.029,.1,.031],.03);
    el('hand'+s,[wr[0],wr[1]+.005,wr[2]],[.018,.022,.025],.014);
    el('hand'+s,[.497*k,1.005,.005],[.016,.062,.041],.018);
    const L=[.225,.262,.25,.2];
    for(let f=0;f<4;f++){let p=[.5*k,.955-.006*Math.abs(f-1.5),.037-f*.0225],ang=.1+.04*f;const len=L[f];
      for(let q=0;q<3;q++){const l=len*[.45,.31,.24][q],n=[p[0]-Math.sin(ang)*l*k,p[1]-Math.cos(ang)*l,p[2]+(1.5-f)*.008+.006];
        rc((q?'tip':'fing')+s,p,n,[.0098,.0085,.0072][q],[.0083,.007,.0035][q],.006);el('fing'+s,p,[.0118,.0112,.0112],.006);p=n;ang+=.26}}
    rc('hand'+s,[.492*k,1.03,.035],[.485*k,.955,.075],.014,.011,.012);rc('fing'+s,[.485*k,.955,.075],[.472*k,.875,.092],.0105,.0045,.008);
    rc('thigh'+s,[.078*k,1.57,0],kn,.066,.037,.03);el('shin'+s,[kn[0],kn[1]+.005,kn[2]+.012],[.04,.046,.042],.02);
    rc('shin'+s,kn,an,.034,.021,.02);el('shin'+s,[.102*k,.62,-.022],[.031,.13,.034],.03);
    el('foot'+s,[an[0]+.02*k,an[1],an[2]],[.018,.02,.02],.012);el('foot'+s,[.1*k,.038,-.052],[.03,.036,.038],.03);
    rc('foot'+s,[.1*k,.075,-.005],[.108*k,.026,.165],.034,.022,.03);rc('foot'+s,[.125*k,.022,.04],[.135*k,.02,.15],.018,.017,.025);
    for(let q=0;q<5;q++)rc('foot'+s,[(.085+q*.0165)*k,.02,.165-q*.007],[(.083+q*.0185)*k,.0135,.222-q*.014],.0115-.0008*q,.009-.0008*q,.006);
  }
}
function defineHeadA(){
  // ---- head: swollen on one side, collapsed on the other, jaw hanging off its hinge
  el('head',hd(0,.062,-.02),[.083,.108,.108],.03);
  el('head',hd(.052,.112,.012),[.05,.058,.062],.022); el('head',hd(.068,.062,.045),[.03,.034,.03],.014); el('head',hd(-.052,.12,-.055),[.04,.036,.045],.02);
  el('head',hd(.03,.155,-.03),[.028,.022,.034],.014);
  el('head',hd(0,-.035,.03),[.058,.09,.058],.035);
  rc('head',hd(-.058,.03,.066),hd(-.004,.026,.09),.0125,.0125,.016);
  rc('head',hd(.004,.03,.09),hd(.062,-.004,.066),.013,.016,.018);
  rc('head',hd(-.05,-.036,.062),hd(-.072,-.024,.008),.0135,.011,.016);
  rc('head',hd(.048,-.075,.066),hd(.074,-.045,.01),.018,.014,.02);
  rc('head',hd(0,.02,.089),hd(.007,-.03,.099),.0095,.0085,.014);
  el('head',hd(-.086,-.012,-.018),[.009,.026,.018],.008); el('head',hd(-.092,.002,-.026),[.007,.012,.013],.006);
  el('head',hd(.071,-.02,-.02),[.012,.017,.016],.014);
  rc('head',hd(-.03,-.078,.068),hd(.03,-.085,.072),.016,.017,.02); // upper lip mass
  rc('jaw',hd(-.062,-.055,-.004),hd(-.044,-.165,.028),.0155,.0135,.024);
  rc('jaw',hd(.066,-.065,-.004),hd(.066,-.185,.03),.0165,.015,.024);
  rc('jaw',hd(-.044,-.165,.028),hd(.016,-.222,.066),.0135,.0165,.02);
  rc('jaw',hd(.066,-.185,.03),hd(.022,-.226,.066),.015,.0165,.02);
  el('jaw',hd(.018,-.222,.066),[.024,.018,.02],.016);
  el('jaw',hd(.012,-.2,.02),[.05,.022,.05],.03);
  el('neck',hd(.006,-.125,-.004),[.056,.085,.04],.035);
  rc('neck',hd(-.03,-.17,.0),[-.02,2.5,.02],.013,.009,.03); rc('neck',hd(.045,-.185,.0),[.02,2.5,.02],.013,.009,.03);
}
function defineBody(){defineTorso();defineHeadA()}
export const pd=(p,x,y,z)=>{if(p.t===2){const a=Math.abs(x-p.c[0])-p.r[0]+p.rd,b=Math.abs(y-p.c[1])-p.r[1]+p.rd,c=Math.abs(z-p.c[2])-p.r[2]+p.rd,u=a>0?a:0,v=b>0?b:0,w=c>0?c:0;return Math.sqrt(u*u+v*v+w*w)+Math.min(Math.max(a,b,c),0)-p.rd}
  if(p.t){const a=(x-p.c[0])/p.r[0],b=(y-p.c[1])/p.r[1],c=(z-p.c[2])/p.r[2],k0=Math.sqrt(a*a+b*b+c*c);if(k0<1e-4)return -p.m;const a1=a/p.r[0],b1=b/p.r[1],c1=c/p.r[2];return k0*(k0-1)/Math.sqrt(a1*a1+b1*b1+c1*c1)}
  const X=x-p.a[0],Y=y-p.a[1],Z=z-p.a[2],d=p.d;let h=(X*d[0]+Y*d[1]+Z*d[2])/p.L;h=h<0?0:h>1?1:h;const u=X-d[0]*h,v=Y-d[1]*h,w=Z-d[2]*h;return Math.sqrt(u*u+v*v+w*w)-(p.r1+p.dr*h)};
export const elp=(x,y,z,c,r,rot=0)=>{let X=x-c[0],Y=y-c[1];const Z=z-c[2];if(rot){const s=Math.sin(rot),o=Math.cos(rot);[X,Y]=[X*o+Y*s,Y*o-X*s]}const a=X/r[0],b=Y/r[1],q=Z/r[2],k0=Math.sqrt(a*a+b*b+q*q);if(k0<1e-4)return -Math.min(...r);const a1=a/r[0],b1=b/r[1],c1=q/r[2];return k0*(k0-1)/Math.sqrt(a1*a1+b1*b1+c1*c1)};
const h3=(i,j,k)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296};
export const vn3=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  const a=lerp(h3(i,j,k),h3(i+1,j,k),u),b=lerp(h3(i,j+1,k),h3(i+1,j+1,k),u),c=lerp(h3(i,j,k+1),h3(i+1,j,k+1),u),d=lerp(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u);return lerp(lerp(a,b,v),lerp(c,d,v),w)};
const carve=(d,m,k)=>{const h=clamp(.5-.5*(d+m)/k);return lerp(d,-m,h)+k*h*(1-h)};
const MOUTH=(x,y,z)=>elp(x,y,z,hd(.011,-.138,.085),[.037,.061,.082],.16);
const cloth=(x,y,z)=>Math.abs(x)<.25?sstep(1.69,1.665,y+.012*Math.sin(x*30+z*20))*sstep(.42,.45,y+.16*vn3(x*28+7,3,z*28)):0;
function sdfA(x,y,z,list){
  let d=9;for(const p of list){const e=pd(p,x,y,z),h=p.k-Math.abs(d-e);d=Math.min(d,e);if(h>0)d-=h*h/(4*p.k)}
  if(d>.12)return d;
  if(y>1.7&&y<2.4&&Math.abs(x)<.2){ // starved torso: ribs, hollow belly
    const ax=Math.abs(x),m=sstep(1.93,1.99,y)*sstep(2.34,2.27,y)*sstep(.012,.04,ax);
    if(m>0)d-=.0042*m*Math.sin((y+ax*(z>0?.42:-.25)+z*.25)*122);
    d=carve(d,elp(x,y,z,[0,1.845,.1],[.088,.115,.05]),.05)}
  if(y<1.75){const c=cloth(x,y,z);if(c>0){d-=c*(.011+.012*(vn3(x*13,y*7+z*5,z*13)-.4)+.004*Math.sin(y*46+x*30+9*vn3(x*9,y*6,z*9)))}}
  if(y>2.5){const hx=x-HC[0],hy=y-HC[1],hz=z-HC[2];
    d-=.0035*(vn3(x*42,y*42,z*42)-.5)+.0022*(vn3(x*95,y*95,z*95)-.5);
    // folds of loose skin sagging off the swollen side
    const f=sstep(.0,.05,hx)*sstep(.02,.05,hz)*sstep(-.12,-.05,hy)*sstep(.12,.05,hy);if(f>0)d-=.0032*f*Math.sin(hy*210+hx*90+5*vn3(x*30,y*30,z*30));
    if(hz>-.02){
      const rim=(m,w,a)=>{const q=m/w;d-=a*Math.exp(-q*q)};
      const e1=elp(x,y,z,hd(-.034,-.004,.094),[.0225,.0205,.042],-.12);rim(e1,.0065,.0042);d=carve(d,e1,.007);
      const e2=elp(x,y,z,hd(.037,-.037,.09),[.024,.034,.046],.3);rim(e2,.008,.005);d=carve(d,e2,.01);
      d=carve(d,elp(x,y,z,hd(-.003,-.05,.1),[.0055,.0125,.03],.25),.006);d=carve(d,elp(x,y,z,hd(.013,-.054,.1),[.006,.015,.03],-.2),.006);
      const m=MOUTH(x,y,z);rim(m,.006,.004);d=carve(d,m,.008);
      const t=elp(x,y,z,hd(-.044,-.108,.05),[.026,.0135,.04],-.5);rim(t,.004,.002);d=carve(d,t,.005); // torn cheek
      for(const s of STRANDS){const e=pd(s,x,y,z),h=.006-Math.abs(d-e);d=Math.min(d,e);if(h>0)d-=h*h/.024}
    }}
  if(y>2.5)for(const s of TONGUE){const e=pd(s,x,y,z),h=.012-Math.abs(d-e);d=Math.min(d,e);if(h>0)d-=h*h/.048}
  return d}
const sdfBare=(head,gown,post)=>(x,y,z,list)=>{
  let d=9;for(const p of list){const e=pd(p,x,y,z),h=p.k-Math.abs(d-e);d=Math.min(d,e);if(h>0)d-=h*h/(4*p.k)}
  if(d>.12)return d;
  if(y>1.7&&y<2.4&&Math.abs(x)<.2){ // starved torso: ribs, hollow belly
    const ax=Math.abs(x),m=sstep(1.93,1.99,y)*sstep(2.34,2.27,y)*sstep(.012,.04,ax);
    if(m>0)d-=.0042*m*Math.sin((y+ax*(z>0?.42:-.25)+z*.25)*122);
    d=carve(d,elp(x,y,z,[0,1.845,.1],[.088,.115,.05]),.05)}
  if(!gown&&y<1.75){const c=cloth(x,y,z);if(c>0){d-=c*(.011+.012*(vn3(x*13,y*7+z*5,z*13)-.4)+.004*Math.sin(y*46+x*30+9*vn3(x*9,y*6,z*9)))}}
  if(post)d=post(d,x,y,z);
  if(y>2.47)d=head(d,x,y,z,x-HC[0],y-HC[1],z-HC[2]);
  return d};
const TONGUE=[];{const n=PR.length;rc('jaw',hd(.008,-.172,.025),hd(.014,-.178,.075),.015,.0125);rc('jaw',hd(.014,-.178,.075),hd(.024,-.19,.097),.0115,.0085);TONGUE.push(...PR.splice(n))}
const STRANDS=[];{const save=PR.length;rc('head',hd(-.05,-.09,.052),hd(-.045,-.132,.046),.0018,.0022);rc('head',hd(-.038,-.088,.066),hd(-.031,-.135,.06),.0016,.002);rc('head',hd(-.012,-.085,.077),hd(-.02,-.196,.062),.0017,.0012);STRANDS.push(...PR.splice(save))}
export let sdf=sdfA;export const setJ=j=>{J=j};export const setSdf=f=>{sdf=f};
/* ---------- shared anatomy for the clothed giants ---------- */
const vW=y=>.012+.09*clamp((y-1.84)/.56); // half width of the coat's open V
const inTorso=(ax,y,w=.2)=>y>1.3?ax<w+(2.345-y)*.2:ax<.3;
const cut=(n,y)=>{for(let i=PR.length-n;i<PR.length;i++)PR[i].cut=y};
let LM=null; // per-side limb sizes: a arm thickness, h hand size, g leg thickness
function bigHand(s,k,t,S=1){const wr=J['hand'+s],W=p=>[wr[0]+(p[0]-.49*k)*S,wr[1]+(p[1]-1.07)*S,wr[2]+p[2]*S],E=(b,c,r,q)=>el(b,W(c),r.map(v=>v*S),q),C=(b,a,c,r1,r2,q)=>rc(b,W(a),W(c),r1*S,r2*S,q);
  E('hand'+s,[.49*k,1.075,0],[.021,.026,.028],.014);E('hand'+s,[.497*k,1.0,.005],[.02,.066,.046],.018);
  const L=[.205,.235,.225,.18];
  for(let f=0;f<4;f++){let p=[.5*k,.952-.006*Math.abs(f-1.5),.039-f*.0245],ang=.1+.04*f;
    for(let q=0;q<3;q++){const l=L[f]*[.45,.31,.24][q],n=[p[0]-Math.sin(ang)*l*k,p[1]-Math.cos(ang)*l,p[2]+(1.5-f)*.006+.004];
      C((q?'tip':'fing')+s,p,n,[.0125,.0112,.0098][q]*t,[.0112,.0098,.007][q]*t,.006);E((q?'tip':'fing')+s,p,[.014*t,.0135*t,.0135*t],.006);p=n;ang+=.26}}
  C('hand'+s,[.492*k,1.03,.035],[.485*k,.955,.078],.017,.0135,.012);C('hand'+s,[.485*k,.955,.078],[.462*k,.892,.088],.0135,.0085,.008)}
function defineClothed(pil){
  el('hips',[0,1.58,0],pil?[.16,.15,.118]:[.205,.16,.15],.04);el('sp1',[0,1.8,-.008],pil?[.172,.24,.125]:[.212,.25,.158],.06);
  el('chest',[0,2.12,-.015],pil?[.185,.25,.135]:[.252,.28,.172],.05);el('chest',[0,2.28,-.065],pil?[.15,.14,.095]:[.21,.15,.12],.05);
  {const w=pil?.2:.285,q=pil?.052:.078;rc('chest',[-w,2.335,-.02],[w,2.335,-.02],q,q,.05)}
  rc('neck',[0,2.34,-.035],[0,2.68,0],pil?.06:.092,pil?.05:.074,.03);
  if(pil){el('chest',[0,2.1,-.21],[.165,.2,.1],.02);}
  for(const [s,k] of [['L',1],['R',-1]]){const sh=J['arm'+s],eb=J['fore'+s],wr=J['hand'+s],kn=J['shin'+s],an=J['foot'+s],{a:a_,h:h_,g:g_}=LM?LM[s]:{a:1,h:1,g:1},ft=g_>1?1.22:g_<1?.92:1;
    rc('neck',[0,2.425,-.045],[(pil?.17:.25)*k,2.365,-.03],pil?.034:.056,pil?.034:.05,.05);
    el('thigh'+s,[(pil?.07:.09)*k,1.46,-.002],pil?[.118,.24,.124]:[.145,.24,.152],.05);cut(1,pil?1.3:1.36);
    el('arm'+s,[sh[0]-.012*k,sh[1]-.006,sh[2]],[.06*a_,.056*a_,.066*a_],.04);rc('arm'+s,[sh[0],sh[1]-.02,sh[2]],eb,.063*a_,.052*a_,.04);
    if(pil){rc('fore'+s,eb,[lerp(eb[0],wr[0],.3),lerp(eb[1],wr[1],.3),-.02],.05*a_,.053*a_,.02);cut(1,1.6);
      rc('fore'+s,eb,wr,.036*a_,.025*Math.max(a_*.95,.8),.02);el('fore'+s,[eb[0]+.02*k,1.52,-.012],[.036*a_,.11,.038*a_],.03)}
    else{rc('fore'+s,eb,wr,.054*a_,.046*a_,.02);cut(1,1.1);rc('fore'+s,eb,[wr[0],wr[1]+.045,wr[2]],.03*a_,.035*a_,.004)}
    bigHand(s,k,pil?1.12:1,h_);
    rc('thigh'+s,[(pil?.08:.1)*k,1.56,0],kn,.084*g_,(pil?.06:.07)*g_,.03);
    rc('shin'+s,kn,[an[0],an[1]+.03,an[2]],(pil?.061:.069)*g_,(pil?.055:.068)*g_,.02);cut(1,.112);rc('shin'+s,kn,an,.03,.026,.02);
    if(pil){el('foot'+s,[.1*k,.05,-.045],[.05*ft,.055*ft,.058*ft],.03);rc('foot'+s,[.1*k,.062,0],[.112*k,.04,.17],.052*ft,.046*ft,.03);el('foot'+s,[.114*k,.04,.19],[.054*ft,.042*ft,.055*ft],.02);for(let q=0;q<3;q++)rc('foot'+s,[(.052)*k,.05+.01*q,.03+.055*q],[.16*k,.062-.012*q,.02+.06*q],.012,.012,.012)}
    else{el('foot'+s,[.125*k,.045,-.05],[.05,.058,.058],.03);rc('foot'+s,[.125*k,.062,-.01],[.133*k,.036,.14],.058,.048,.03);el('foot'+s,[.137*k,.034,.185],[.056,.043,.066],.02);rc('foot'+s,[.125*k,.012,-.085],[.138*k,.012,.23],.028,.026,.004)}
  }}
const BIG={a:1.5,h:1.45,g:1.32};
const J4={...J1};for(const [s,k] of [['L',1],['R',-1]]){const S=BIG.h;Object.assign(J4,{['arm'+s]:[.31*k,2.335,-.015],['fore'+s]:[.465*k,1.7,-.03],['hand'+s]:[.55*k,1.07,0],['fing'+s]:[(.55+.01*S)*k,1.07-.125*S,.01*S],['tip'+s]:[(.55-.012*S)*k,1.07-.218*S,.012*S],['thigh'+s]:[.105*k,1.55,0],['shin'+s]:[.125*k,.82,.015],['foot'+s]:[.125*k,.1,-.02]})}
function defineHeadGrin(){
  el('head',hd(0,.05,-.02),[.082,.1,.104],.03);el('head',hd(0,-.04,.028),[.057,.1,.06],.035);
  for(const k of [1,-1]){rc('head',hd(.054*k,.032,.068),hd(.004*k,.027,.092),.0165,.0165,.016);el('jaw',hd(.034*k,-.19,.05),[.036,.034,.046],.025);
    rc('head',hd(.047*k,-.034,.066),hd(.074*k,-.018,.008),.0145,.011,.016);
    rc('head',hd(.017*k,-.05,.098),hd(.056*k,-.092,.062),.0065,.006,.014);
    el('head',hd(.09*k,-.012,-.018),[.0095,.037,.022],.008);el('head',hd(.098*k,.006,-.028),[.0065,.02,.014],.006);el('head',hd(.09*k,-.048,-.008),[.008,.013,.01],.008);
    rc('jaw',hd(.066*k,-.055,-.002),hd(.05*k,-.155,.03),.0165,.0155,.024);rc('jaw',hd(.05*k,-.155,.03),hd(.012*k,-.205,.072),.0155,.018,.02)}
  rc('head',hd(0,.028,.086),hd(.003,-.045,.116),.0095,.0125,.014);el('head',hd(.004,-.05,.116),[.0165,.0125,.015],.01);
  rc('head',hd(-.034,-.083,.064),hd(.034,-.083,.064),.018,.018,.02);
  rc('jaw',hd(-.034,-.145,.058),hd(.034,-.145,.058),.0185,.0185,.02);
  el('jaw',hd(0,-.205,.074),[.027,.021,.021],.016);el('jaw',hd(0,-.18,.02),[.048,.024,.052],.03);
  el('neck',hd(0,-.12,-.006),[.055,.085,.045],.035)}
function defineSuit(){LM={L:BIG,R:BIG};defineClothed(false);LM=null;defineHeadGrin()}
const GRIN=(x,y,z)=>elp(x,y-5.2*x*x,z,hd(0,-.115,.07),[.061,.0098,.078]);
function sdfClothed(pil,head){return (x,y,z,list)=>{
  let d=9;for(const p of list){let e=pd(p,x,y,z);if(p.cut&&p.cut-y>e)e=p.cut-y;const h=p.k-Math.abs(d-e);d=Math.min(d,e);if(h>0)d-=h*h/(4*p.k)}
  if(d>.12)return d;
  const ax=Math.abs(x),tw_=pil?.2:.255,T=inTorso(ax,y,tw_);
  if(y<2.5){
    if(T&&y>1.27){const bundle=pil&&z<-.13;
      if(!bundle){
        const hem=pil?1.3:1.36,edge=sstep(0,.035,tw_+(2.345-y)*.2-ax),wd=.012+.1*clamp((1.84-y)/.5);
        const op=z>0&&y<1.84?sstep(wd+.004,wd-.002,Math.abs(x-.012)):0;
        d-=.014*sstep(hem,hem+.007,y+.004*Math.sin(x*25))*(1-op)*sstep(2.46,2.41,y)*edge;
        if(z>.0&&y>1.84&&y<2.43){const w=vW(y)*(pil?.8:1),q=sstep(w+.0025,w-.0025,ax);let lw=w+(pil?.05:.056)*sstep(1.84,1.99,y)*(1-.25*sstep(2.26,2.4,y));if(y>2.235&&y<2.258)lw-=.028;
          d+=.013*q;d-=.0095*sstep(lw+.002,lw-.002,ax)*(1-q);
          if(!pil){const tw=y>2.365?.0165:lerp(.011,.025,clamp((2.365-y)/.45)),vv=.062*clamp((y-2.06)/.33);
            d-=.0085*sstep(tw+.003,tw-.003,ax)*q*sstep(vv+.004,vv-.001,ax);d-=.005*sstep(vv-.002,vv+.002,ax)*q}
          else d-=.003*q*Math.sin(x*150+6*vn3(x*12,y*9,z*9))}
        if(pil){const st=Math.abs(ax-.115-.02*(2.3-y));if(z>-.05&&y>1.95)d-=.007*sstep(.024,.02,st)}
        // cloth pulls from the button and sags round the waist
        const wv=(y-1.84)/.16;{const q=vn3(x*7+3,(y+ax*.7)*24,z*7),e=vn3(x*16,(y-ax*.9)*34+9,z*12);d-=(pil?.016:.009)*(1-Math.abs(2*q-1)-.5)*Math.exp(-wv*wv)+(pil?.006:.003)*(1-Math.abs(2*e-1)-.5)}}
      else{d-=.006*Math.sin(y*30+6*vn3(x*8,y*8,z*8));for(const q of [2.02,2.2,2.36])d+=.012*Math.exp(-(((y-q-.02*Math.sin(x*9))/.008)**2));d+=.012*Math.exp(-(((x-.02)/.008)**2))}}
    {const n=pil?.1:.135;if(y>2.39&&ax<n&&y<2.475&&z>-.14)d-=.007*sstep(2.475,2.468,y)*sstep(2.39,2.41,y)*sstep(n-.005,n-.025,ax)}
    d-=(pil?.012:.007)*(vn3(x*12,y*8,z*12)-.5)*(ax>.3&&y<(pil?1.6:1.1)?.15:1)*sstep(.1,.16,y);
    const fold=(c,w,amp)=>{const q=(y-c)/w;const n=vn3(x*11+z*9,y*33+x*8,z*12-x*5),m=vn3(x*20,y*52+z*14,z*20+4);d-=amp*2.6*Math.exp(-q*q)*((1-Math.abs(2*n-1))*.7+(1-Math.abs(2*m-1))*.3-.5)};
    if(!T||y<1.3){if(ax>.2&&y>1.5)fold(1.72,.13,.0048);if(ax<.3){fold(.82,.14,.0045);fold(.2,.1,pil?.008:.006);fold(1.32,.1,.004);
      if(z>0&&!pil&&y>.16){const q=(ax-lerp(.125,.105,clamp((y-.1)/1.4)))/.007;d-=.0035*Math.exp(-q*q)}}}
    if(y<.12)d=Math.max(d,-y-.001)}
  if(y>2.47){const hx=x-HC[0],hy=y-HC[1],hz=z-HC[2];
    if(head)d=head(d,x,y,z,hx,hy,hz);else{
      d-=.0028*(vn3(x*48,y*48,z*48)-.5)+.0018*(vn3(x*110,y*110,z*110)-.5);
      d-=.0016*sstep(.02,.04,hz)*Math.sin(hy*250+30*ax*ax*8+5*vn3(x*25,y*25,z*25))*sstep(.0,.03,Math.abs(hy+.04));
      for(const k of [1,-1]){d=carve(d,elp(x,y,z,hd(.035*k,-.002,.094),[.0255,.0215,.05]),.009);d=carve(d,elp(x,y,z,hd(.071*k,-.085,.045),[.02,.042,.036]),.03);d=carve(d,elp(x,y,z,hd(.0065*k,-.058,.118),[.0042,.007,.012]),.004)}
      const g=GRIN(x,y,z),q=g/.006;d-=.0032*Math.exp(-q*q);d=carve(d,g,.005);
      // the smile carries on past the lips, sewn most of the way to the ears
      if(hz>-.02&&ax>.05&&ax<.092){const c=(hy+.0985-(ax-.05)*1.05)/.0022;d+=.0045*Math.exp(-c*c)*sstep(.092,.08,ax)}
    }}
  return d}}
export function meshField(lo,hi,s){ // surface nets on a sparse grid
  const nx=Math.ceil((hi[0]-lo[0])/s),ny=Math.ceil((hi[1]-lo[1])/s),nz=Math.ceil((hi[2]-lo[2])/s),B=8;
  const X=nx+1,XY=X*(ny+1),F=new Float32Array(XY*(nz+1)),cell=new Int32Array(F.length).fill(-1),act=[],br=B*s*.87;
  for(let k=0;k<=nz;k+=B)for(let j=0;j<=ny;j+=B)for(let i=0;i<=nx;i+=B){
    const cx=lo[0]+(i+B/2)*s,cy=lo[1]+(j+B/2)*s,cz=lo[2]+(k+B/2)*s,L=[];
    for(const p of PR){if(Math.hypot(cx-p.c[0],cy-p.c[1],cz-p.c[2])-p.R<br+.09)L.push(p)}
    const c=L.length?sdf(cx,cy,cz,L):9,a=Math.abs(c)<br*1.5+.02;if(a)act.push([i,j,k]);
    for(let q=k;q<Math.min(k+B,nz+1);q++)for(let r=j;r<Math.min(j+B,ny+1);r++)for(let t=i;t<Math.min(i+B,nx+1);t++)F[q*XY+r*X+t]=a?sdf(lo[0]+t*s,lo[1]+r*s,lo[2]+q*s,L):c}
  const P=[],I=[],off=[0,1,X,X+1,XY,XY+1,XY+X,XY+X+1],ed=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const each=f=>{for(const [i0,j0,k0] of act)for(let k=k0;k<Math.min(k0+B,nz);k++)for(let j=j0;j<Math.min(j0+B,ny);j++)for(let i=i0;i<Math.min(i0+B,nx);i++)f(i,j,k,k*XY+j*X+i)};
  each((i,j,k,o)=>{let m=0;for(let q=0;q<8;q++)if(F[o+off[q]]<0)m++;if(!m||m===8)return;let x=0,y=0,z=0,n=0;
    for(const [a,b] of ed){const fa=F[o+off[a]],fb=F[o+off[b]];if(fa<0===fb<0)continue;const t=fa/(fa-fb);x+=lerp(a&1,b&1,t);y+=lerp(a>>1&1,b>>1&1,t);z+=lerp(a>>2,b>>2,t);n++}
    cell[o]=P.length/3;P.push(lo[0]+(i+x/n)*s,lo[1]+(j+y/n)*s,lo[2]+(k+z/n)*s)});
  each((i,j,k,o)=>{if(cell[o]<0||!i||!j||!k)return;const a=F[o]<0;
    for(const [d,u,v] of [[1,X,XY],[X,XY,1],[XY,1,X]]){if(a===F[o+d]<0)continue;const q=[cell[o],cell[o-u],cell[o-u-v],cell[o-v]];if(q.some(e=>e<0))continue;a?I.push(q[0],q[1],q[2],q[0],q[2],q[3]):I.push(q[0],q[2],q[1],q[0],q[3],q[2])}});
  return {P,I}}
export let SEED=1;let RL,rl,LIMBS;const J3={};
function growths(R,n,b,c,r,skip,lo,hi){for(let i=0,t=0;i<n&&t<200;t++){const a=R()*6.283,y=R()*2-1,q=Math.sqrt(1-y*y),d=[Math.sin(a)*q,y,Math.cos(a)*q];if(skip(d))continue;const m=Math.min(...d.map((v,j)=>r[j]/Math.max(.001,Math.abs(v)))),s=lo+(hi-lo)*R()**1.6;el(b,d.map((v,j)=>c[j]+v*m*.93),[s*(.8+.5*R()),s*(.75+.5*R()),s*(.8+.5*R())],.03);i++}}
const MP=(x,y,z)=>elp(x,y,z,hd(-.025,-.115,.17),[.122,.031,.115],-.3);
function definePilgrim(){LM=LIMBS;defineClothed(true);LM=null;const R=rng(SEED^77);
  bx('head',hd(0,.065,-.015),[.188,.17,.158],.055,.03);bx('head',hd(.0,.085,.118),[.168,.032,.045],.028,.04); // block and brow shelf
  el('head',hd(.135,.2,.04),[.095,.07,.1],.04);el('head',hd(-.13,.21,-.06),[.085,.06,.1],.04);
  el('head',hd(.125,-.085,.075),[.09,.105,.09],.04);el('head',hd(.15,-.15,.05),[.05,.06,.055],.03); // one cheek has slid down
  el('head',hd(-.035,-.055,.09),[.1,.075,.075],.04);el('head',hd(-.055,-.015,.155),[.03,.036,.028],.02);el('head',hd(-.026,-.03,.16),[.018,.02,.02],.014);
  rc('head',hd(-.1,-.08,.125),hd(.08,-.095,.135),.022,.026,.03);
  el('head',hd(-.115,.15,.085),[.115,.095,.1],.03);el('head',hd(.2,.03,-.02),[.06,.12,.1],.035);el('head',hd(.185,-.13,.02),[.05,.105,.06],.03);el('head',hd(-.2,-.02,-.05),[.045,.075,.075],.03);
  growths(R,15,'head',hd(0,.065,-.015),[.188,.17,.158],d=>d[2]>.45&&d[1]<.55||d[1]<-.35,.026,.085);
  for(const k of [1,-1])rc('jaw',hd(.145*k,-.06,.0),hd(.115*k,-.175,.04),.036,.036,.04);
  bx('jaw',hd(-.02,-.19,.06),[.135,.045,.1],.036,.04);el('jaw',hd(.06,-.215,.09),[.05,.04,.05],.03);el('jaw',hd(-.075,-.2,.11),[.045,.035,.04],.03);
  rc('neck',[0,2.36,-.03],[0,2.7,-.01],.088,.1,.05);
  const big=LIMBS.L.big?'L':'R',k=big==='L'?1:-1;el('chest',[.2*k,2.4,-.08],[.13,.1,.12],.06);
  const e=J['fore'+big],w=J['hand'+big];for(let i=0;i<6;i++){const u=.12+.8*R(),a=R()*6.283,r=.02+.024*R();el('fore'+big,[lerp(e[0],w[0],u)+Math.cos(a)*.058,lerp(e[1],w[1],u),lerp(e[2],w[2],u)+Math.sin(a)*.058],[r,r*1.3,r],.025)}}
const lumpy=(d,x,y,z)=>{const a=vn3(x*21+3,y*21,z*21),b=vn3(x*47,y*47+5,z*47);return d-.0115*(1-Math.abs(2*a-1)-.5)-.0055*(1-Math.abs(2*b-1)-.5)-.0014*(vn3(x*105,y*105,z*105)-.5)};
function headPil(d,x,y,z,hx,hy,hz){d=lumpy(d,x,y,z);
  if(hz>-.02){const rim=(m,w,a)=>{const q=m/w;d-=a*Math.exp(-q*q)};
    const c=(hx-.13+.25*(hy+.08))/.007;d+=.008*Math.exp(-c*c)*sstep(.02,-.03,hy)*sstep(.0,.05,hz); // crease beside the fallen cheek
    const e1=elp(x,y,z,hd(.083,-.004,.17),[.041,.03,.062],-.2);rim(e1,.009,.006);d=carve(d,e1,.009);
    const e2=elp(x,y,z,hd(-.088,.042,.18),[.024,.0135,.075],.22);rim(e2,.007,.005);d=carve(d,e2,.007);
    d=carve(d,elp(x,y,z,hd(-.068,-.035,.18),[.0085,.012,.03],.4),.006);d=carve(d,elp(x,y,z,hd(-.034,-.043,.18),[.006,.009,.03],-.3),.005);
    const m=MP(x,y,z);rim(m,.009,.006);d=carve(d,m,.009)}
  return d}
const MV=(x,y,z)=>elp(x,y,z,hd(.032,-.088,.15),[.118,.025,.1],1.0);
function defineVeil(){
  el('hips',[0,1.58,0],[.15,.14,.11],.04);el('sp1',[0,1.8,-.008],[.165,.24,.125],.06);el('chest',[0,2.12,-.02],[.19,.26,.14],.05);el('chest',[.02,2.3,-.1],[.17,.14,.1],.06);
  rc('chest',[-.2,2.335,-.02],[.2,2.335,-.02],.06,.06,.05);rc('neck',[0,2.34,-.035],[0,2.7,-.01],.075,.08,.04);
  for(const [s,k] of [['L',1],['R',-1]]){const sh=J['arm'+s],eb=J['fore'+s],wr=J['hand'+s],kn=J['shin'+s],an=J['foot'+s];
    rc('arm'+s,[sh[0]-.01*k,sh[1]-.02,sh[2]],eb,.076,.07,.04);
    rc('fore'+s,eb,[wr[0],wr[1]+.03,wr[2]],.07,.122,.025);Object.assign(PR[PR.length-1],{hollow:1.46,cut:1.15}); // wide open sleeve
    rc('fore'+s,eb,wr,.03,.026,.004);bigHand(s,k,1.06);
    rc('thigh'+s,[.08*k,1.56,0],kn,.08,.066,.03);rc('shin'+s,kn,[an[0],an[1]+.03,an[2]],.064,.06,.02);
    el('foot'+s,[.1*k,.045,-.05],[.036,.045,.044],.03);rc('foot'+s,[.1*k,.062,-.01],[.108*k,.036,.14],.043,.036,.03);el('foot'+s,[.111*k,.034,.185],[.041,.033,.055],.02)}
  // the skull has gone on growing, and mostly on one side
  el('head',hd(0,.065,-.02),[.145,.145,.15],.03);el('head',hd(-.098,.145,.03),[.1,.092,.105],.035);el('head',hd(.095,.165,-.05),[.078,.068,.095],.035);
  el('head',hd(-.13,.005,.055),[.058,.1,.07],.03);el('head',hd(.045,.02,-.125),[.125,.115,.09],.04);el('head',hd(.02,-.05,.07),[.083,.105,.08],.04);
  rc('head',hd(-.02,.035,.13),hd(-.03,-.035,.15),.018,.022,.025);rc('head',hd(.02,.092,.12),hd(.11,.07,.075),.019,.017,.025);
  growths(rng(9131),9,'head',hd(-.01,.07,-.02),[.15,.16,.16],d=>d[2]>.35&&d[1]<.6||d[1]<-.3,.02,.05);
  for(const k of [1,-1])rc('jaw',hd(.09*k,-.05,.005),hd(.062*k,-.165,.04),.027,.026,.03);
  el('jaw',hd(-.005,-.18,.055),[.078,.042,.066],.03);el('jaw',hd(-.05,-.195,.075),[.036,.034,.036],.02);
  el('neck',hd(0,-.13,-.01),[.075,.09,.06],.035)}
function headVeil(d,x,y,z,hx,hy,hz){d=lumpy(d,x,y,z);
  if(hz>-.02){const rim=(m,w,a)=>{const q=m/w;d-=a*Math.exp(-q*q)};
    const f=sstep(-.05,-.1,hx)*sstep(.12,.02,hy);if(f>0)d-=.004*f*Math.sin(hy*170+hx*60+5*vn3(x*26,y*26,z*26)); // folds hanging off the heavy side
    const e1=elp(x,y,z,hd(.06,.056,.145),[.031,.026,.055],-.25);rim(e1,.008,.005);d=carve(d,e1,.008);
    const e2=elp(x,y,z,hd(-.046,.002,.14),[.021,.0125,.05],.35);rim(e2,.007,.005);d=carve(d,e2,.007);
    d=carve(d,elp(x,y,z,hd(-.037,-.047,.165),[.007,.011,.028],.3),.005);
    const m=MV(x,y,z);rim(m,.008,.006);d=carve(d,m,.008)}
  return d}
function sdfVeil(x,y,z,list){
  let d=9;for(const p of list){let e=pd(p,x,y,z);if(p.hollow)e=Math.max(e,-(e+.013+Math.max(0,(y-p.hollow+.12)*.6)));if(p.cut&&p.cut-y>e)e=p.cut-y;const h=p.k-Math.abs(d-e);d=Math.min(d,e);if(h>0)d-=h*h/(4*p.k)}
  if(d>.12)return d;const ax=Math.abs(x);
  if(y>2.5)return headVeil(d,x,y,z,x-HC[0],y-HC[1],z-HC[2]);
  if(y>1.16&&(ax>.2||y>1.3)){const a=vn3(x*20+4,y*2.6,z*20),b=vn3(x*44,y*6,z*44);d-=(ax>.26?.008:.012)*(1-Math.abs(2*a-1)-.5)+.004*(1-Math.abs(2*b-1)-.5)}
  if(y<.12)d=Math.max(d,-y-.001);return d}
export function seedShapes(seed){SEED=seed;RL=rng(SEED);rl=(a,b)=>a+(b-a)*RL();
  const big=RL()<.5?'L':'R',o={L:{g:rl(1.26,1.36)},R:{g:rl(.76,.86)}};for(const s of 'LR')Object.assign(o[s],s===big?{a:rl(1.75,2.05),h:rl(1.5,1.75),big:true}:{a:rl(.64,.76),h:rl(.76,.88)});LIMBS=o;
  Object.assign(J3,J1);for(const [s,k] of [['L',1],['R',-1]]){const b=LIMBS[s].big,S=LIMBS[s].h;J3['arm'+s]=b?[.285*k,2.33,-.015]:[.235*k,2.355,-.015];J3['fore'+s]=b?[.46*k,1.67,-.03]:[.375*k,1.75,-.03];const w=J3['hand'+s]=b?[.55*k,.99,0]:[.45*k,1.15,0];
    J3['fing'+s]=[w[0]+.01*k*S,w[1]-.125*S,.01*S];J3['tip'+s]=[w[0]-.012*k*S,w[1]-.218*S,.012*S]}
  SHAPES.pilgrim.hand=[LIMBS.L.h,LIMBS.R.h]}
const rim=(d,m,w,a)=>{const q=m/w;return d-a*Math.exp(-q*q)};
const handJ=(base,S)=>{const o={...base};for(const [s,k] of [['L',1],['R',-1]]){const w=o['hand'+s];o['fing'+s]=[w[0]+.01*k*S,w[1]-.125*S,.01*S];o['tip'+s]=[w[0]-.012*k*S,w[1]-.218*S,.012*S]}return o};
/* ---------- the Weeper: a narrow skull, sockets wept hollow, a mouth pulled down at the corners ---------- */
function defineHeadCry(){
  el('head',hd(0,.06,-.02),[.078,.114,.1],.03);el('head',hd(0,-.035,.03),[.052,.088,.055],.035);
  for(const k of [1,-1]){rc('head',hd(.062*k,.004,.062),hd(.01*k,.046,.088),.012,.0125,.016);rc('head',hd(.046*k,-.047,.062),hd(.07*k,-.022,.008),.0125,.011,.016);el('head',hd(.085*k,-.012,-.018),[.008,.024,.017],.008);
    rc('jaw',hd(.064*k,-.06,-.004),hd(.042*k,-.152,.03),.014,.0135,.024);rc('jaw',hd(.042*k,-.152,.03),hd(.008*k,-.19,.068),.0135,.0155,.02)}
  rc('head',hd(0,.02,.087),hd(0,-.032,.1),.008,.0095,.014);rc('head',hd(-.028,-.08,.066),hd(.028,-.08,.066),.014,.014,.02);
  el('jaw',hd(0,-.19,.068),[.022,.017,.02],.016);el('jaw',hd(0,-.17,.02),[.045,.022,.048],.03);el('neck',hd(0,-.12,-.004),[.05,.085,.038],.035)}
const SOB=(x,y,z)=>elp(x,y+6*x*x,z,hd(0,-.118,.075),[.043,.024,.072]);
function headCry(d,x,y,z,hx,hy,hz){d-=.0035*(vn3(x*42,y*42,z*42)-.5)+.0022*(vn3(x*95,y*95,z*95)-.5);
  if(hz>-.02){const ax=Math.abs(hx);d-=.0022*sstep(.03,.06,hz)*Math.sin(hy*230-ax*140+5*vn3(x*25,y*25,z*25))*sstep(.03,.07,hy);
    for(const k of [1,-1]){const e=elp(x,y,z,hd(.034*k,-.004,.094),[.0265,.029,.052],.35*k);d=rim(d,e,.007,.004);d=carve(d,e,.009);d=carve(d,elp(x,y,z,hd(.0065*k,-.046,.108),[.0045,.008,.015]),.004)}
    const c=(ax-.036-.006*Math.sin(hy*50))/.0045;d+=.0042*Math.exp(-c*c)*sstep(-.02,-.045,hy)*sstep(-.185,-.14,hy); // tears have worn channels
    const m=SOB(x,y,z);d=rim(d,m,.006,.004);d=carve(d,m,.007)}
  return d}
/* ---------- the Brothers: one body cut in two, badly ---------- */
const cutArm=(s,k)=>{const bad=new Set(['arm','fore','hand','fing','tip'].map(n=>BI[n+s]));for(let i=PR.length;i--;)if(bad.has(PR[i].b))PR.splice(i,1);
  rc('chest',[.13*k,2.37,-.02],[.225*k,2.3,-.015],.05,.034,.03);el('chest',[.235*k,2.285,-.012],[.03,.034,.03],.02);rc('chest',[.225*k,2.28,-.01],[.262*k,2.2,.0],.013,.008,.01)};
const wound=k=>(x,y,z)=>sstep(.055,.085,x*k+.02*(vn3(x*24,y*14,z*24)-.5))*sstep(1.5,1.62,y)*sstep(2.46,2.36,y);
const gash=k=>{const w=wound(k);return (d,x,y,z)=>{if(y<1.45||y>2.48)return d;const a=w(x,y,z);if(!a)return d;
  d+=.016*a-.010*a*Math.sin((y+.4*z)*118+4*vn3(x*20,y*20,z*20))*.55-.009*a*(vn3(x*46,y*30,z*46)-.5);
  const st=Math.abs(((y*13)%1+1)%1-.5),e=sstep(.06,.02,Math.abs(a-.5));return d-.006*e*sstep(.16,.08,st)}}; // stitched edge
const HAHA=(x,y,z)=>elp(x,y-5.4*x*x,z,hd(0,-.116,.07),[.066,.023,.08]);
function headHaha(d,x,y,z,hx,hy,hz){const ax=Math.abs(x);d-=.003*(vn3(x*48,y*48,z*48)-.5)+.002*(vn3(x*110,y*110,z*110)-.5);
  d-=.0024*sstep(.02,.04,hz)*Math.sin(hy*220+30*ax*ax*8+5*vn3(x*25,y*25,z*25))*sstep(.0,.03,Math.abs(hy+.04));
  if(hz>-.03){for(const k of [1,-1]){const e=elp(x,y,z,hd(.035*k,.002,.094),[.0275,.015,.05],-.28*k);d=rim(d,e,.006,.004);d=carve(d,e,.007);d=carve(d,elp(x,y,z,hd(.0065*k,-.058,.118),[.0042,.007,.012]),.004)}
    const g=HAHA(x,y,z);d=rim(d,g,.006,.004);d=carve(d,g,.006);if(hz>-.02&&ax>.055&&ax<.096){const c=(hy+.0985-(ax-.05)*1.05)/.003;d+=.006*Math.exp(-c*c)*sstep(.096,.082,ax)}}
  return d}
/* ---------- the Still Man: poured porcelain, a mouth that runs the wrong way ---------- */
function defineHeadStill(){el('head',hd(0,.065,-.015),[.08,.14,.105],.03);el('head',hd(0,-.06,.025),[.058,.115,.064],.06);
  for(const k of [1,-1]){rc('jaw',hd(.058*k,-.07,.0),hd(.028*k,-.2,.042),.022,.019,.03);rc('head',hd(.04*k,-.03,.07),hd(.066*k,-.02,.015),.014,.012,.03)}
  el('jaw',hd(0,-.212,.052),[.03,.026,.028],.03);el('jaw',hd(0,-.19,.02),[.042,.03,.045],.03);el('neck',hd(0,-.14,-.01),[.05,.11,.04],.04)}
const SLIT=(x,y,z)=>elp(x+.0035*Math.sin(y*70),y,z,hd(0,-.105,.095),[.0075,.1,.062]);
function headStill(d,x,y,z,hx,hy,hz){d-=.0008*(vn3(x*60,y*60,z*60)-.5);
  {const c=Math.abs(vn3(x*15+2,y*15,z*15+5)-.5+.18*(vn3(x*44,y*44,z*44)-.5));d+=.0022*sstep(.014,.002,c)*sstep(-.22,-.1,hy)} // crazed glaze
  if(hz>-.02){for(const k of [1,-1]){const e=elp(x,y,z,hd(.037*k,.004,.102),[.0245,.0225,.045]);d=rim(d,e,.006,.002);d=carve(d,e,.006)}
    const m=SLIT(x,y,z);d=rim(d,m,.004,.0025);d=carve(d,m,.004)}
  return d}
function defineStill(){LM={L:{a:.86,h:1.22,g:.92},R:{a:.86,h:1.22,g:.92}};defineClothed(false);LM=null;defineHeadStill()}
/* ---------- the Miller: a flour sack for a head, and the rest is grain that remembers a man ---------- */
function defineMiller(){const R=rng(4711);
  el('hips',[0,1.5,0],[.2,.2,.165],.06);el('sp1',[0,1.74,.035],[.225,.25,.19],.08);el('chest',[0,2.1,0],[.22,.28,.165],.08);rc('chest',[-.225,2.33,-.02],[.225,2.33,-.02],.085,.085,.06);rc('neck',[0,2.34,-.03],[0,2.68,0],.08,.066,.04);
  for(const [s,k] of [['L',1],['R',-1]]){const sh=J['arm'+s],eb=J['fore'+s],wr=J['hand'+s],kn=J['shin'+s],an=J['foot'+s];
    rc('arm'+s,[sh[0]-.01*k,sh[1]-.02,sh[2]],eb,.082,.062,.05);el('fore'+s,[eb[0],eb[1]-.12,eb[2]],[.07,.15,.066],.05);rc('fore'+s,eb,wr,.056,.036,.04);bigHand(s,k,1.28);
    rc('thigh'+s,[.09*k,1.55,0],kn,.125,.1,.05);el('shin'+s,[kn[0],kn[1]-.3,kn[2]],[.112,.25,.108],.06);rc('shin'+s,kn,[an[0],an[1]+.03,an[2]],.092,.1,.04);el('foot'+s,[.105*k,.05,.05],[.1,.066,.17],.05)}
  growths(R,12,'sp1',[0,1.76,.03],[.23,.26,.19],d=>d[1]>.6,.04,.09);growths(R,8,'chest',[0,2.12,0],[.22,.27,.17],d=>d[2]<-.7,.03,.07);
  el('head',hd(0,.02,0),[.125,.17,.122],.03);el('head',hd(.018,-.1,.03),[.118,.1,.108],.05);rc('head',hd(.01,.16,-.02),hd(.055,.215,-.045),.05,.026,.05);rc('head',hd(.055,.215,-.045),hd(.115,.185,-.075),.024,.036,.02);
  el('neck',hd(0,-.205,-.005),[.09,.02,.088],.008);el('neck',hd(0,-.17,0),[.08,.05,.078],.02)}
const MM=(x,y,z)=>elp(x,y,z,hd(.008,-.108,.125),[.05,.058,.08],.3);
function headMill(d,x,y,z,hx,hy,hz){const a=vn3(x*16+3,y*9,z*16),b=vn3(x*40,y*26+5,z*40);d-=.02*(1-Math.abs(2*a-1)-.5)+.007*(1-Math.abs(2*b-1)-.5);
  {const q=(hy+.205)/.016;d+=.0*q} // the rope bites in below
  if(hz>-.02){for(const [X,Y,r,s,o] of [[-.045,.012,.015,.035,.55],[.05,.004,.034,.013,-.42]]){const e=elp(x,y,z,hd(X,Y,.125),[r,s,.06],o);d=rim(d,e,.006,.004);d=carve(d,e,.006)}const m=MM(x,y,z);d=rim(d,m,.007,.006);d=carve(d,m,.007)}
  const s=Math.abs(hx-.012*Math.sin(hy*30));if(hz<0||hy>.09)d+=.004*sstep(.006,.001,s);return d}
function sdfMill(x,y,z,list){let d=9;for(const p of list){const e=pd(p,x,y,z),h=p.k-Math.abs(d-e);d=Math.min(d,e);if(h>0)d-=h*h/(4*p.k)}if(d>.12)return d;
  if(y>2.52)return headMill(d,x,y,z,x-HC[0],y-HC[1],z-HC[2]);
  const q=vn3(x*9,y*5,z*9),e=vn3(x*30,y*22,z*30);d-=.03*(q-.5)+.011*(e-.5)+.004*(vn3(x*120,y*120,z*120)-.5); // slumped, poured, crumbling
  const r=vn3(x*7+z*5,y*2.2,z*7);d+=.02*sstep(.68,.8,r);if(y<.1)d=Math.max(d,-y-.001);return d}
/* ---------- the Source: he went back in to close the valve ---------- */
function defineSource(){const R=rng(1986);defineTorso();el('sp1',[0,1.83,.035],[.128,.15,.1],.05);
  growths(R,16,'chest',[0,2.13,-.012],[.15,.24,.11],()=>false,.018,.06);growths(R,8,'sp1',[0,1.8,0],[.13,.16,.1],()=>false,.018,.05);
  for(const [s,k] of [['L',1],['R',-1]]){const a=J['arm'+s],e=J['fore'+s],w=J['hand'+s],t=J['shin'+s],f=J['foot'+s];for(let i=0;i<6;i++){const u=R(),r=.014+.024*R(),q=R()*6.28;el('fore'+s,[lerp(e[0],w[0],u)+Math.cos(q)*.026,lerp(e[1],w[1],u),lerp(e[2],w[2],u)+Math.sin(q)*.026],[r,r*1.4,r],.02);el('shin'+s,[lerp(t[0],f[0],u)+Math.cos(q)*.026,lerp(t[1],f[1],u),lerp(t[2],f[2],u)+Math.sin(q)*.026],[r,r*1.4,r],.02);el('arm'+s,[lerp(a[0],e[0],u)+Math.cos(q)*.03,lerp(a[1],e[1],u),lerp(a[2],e[2],u)+Math.sin(q)*.03],[r,r*1.3,r],.02)}}
  el('head',hd(0,.05,-.02),[.092,.112,.108],.03);el('head',hd(.045,-.02,.035),[.062,.1,.062],.05);el('head',hd(-.04,-.06,.05),[.05,.095,.052],.05);
  rc('jaw',hd(.05,-.1,.03),hd(.012,-.2,.06),.03,.022,.04);rc('jaw',hd(-.05,-.1,.03),hd(-.01,-.205,.06),.024,.022,.04);rc('neck',hd(-.05,-.14,.05),[-.06,2.4,.05],.024,.014,.05);rc('neck',hd(.04,-.17,.05),[.035,2.42,.055],.018,.012,.05);
  el('neck',hd(0,-.12,-.004),[.06,.09,.045],.04);growths(R,12,'head',hd(0,.05,-.02),[.092,.112,.108],d=>d[2]>.5&&d[1]<.4,.014,.045)}
const MS=(x,y,z)=>elp(x,y,z,hd(-.008,-.118,.09),[.034,.052,.078],-.15);
function headSource(d,x,y,z,hx,hy,hz){d=lumpy(d,x,y,z);if(hz>-.02){const e=elp(x,y,z,hd(.043,.014,.11),[.029,.034,.062],.2);d=rim(d,e,.008,.006);d=carve(d,e,.009);const f=elp(x,y,z,hd(-.04,.0,.105),[.018,.008,.03],.4);d=carve(d,f,.012);
    d=carve(d,elp(x,y,z,hd(.002,-.045,.105),[.012,.016,.03]),.007);const m=MS(x,y,z);d=rim(d,m,.008,.005);d=carve(d,m,.009)}return d}
/* ---------- the Foreman: the face has gone back to bone from the cheeks down ---------- */
function defineForeman(){LM={L:{a:1.3,h:1.36,g:1.2},R:{a:1.3,h:1.36,g:1.2}};defineClothed(true);LM=null;
  rc('chest',[-.25,2.335,-.02],[.25,2.335,-.02],.074,.074,.05);el('chest',[0,2.14,0],[.21,.26,.15],.05);
  el('head',hd(0,.055,-.02),[.085,.1,.108],.03);el('head',hd(0,-.04,.028),[.055,.085,.055],.035);
  for(const k of [1,-1]){rc('head',hd(.058*k,.026,.066),hd(.004*k,.028,.09),.0165,.0165,.016);rc('head',hd(.047*k,-.036,.068),hd(.076*k,-.02,.006),.016,.012,.012);el('head',hd(.088*k,-.012,-.018),[.009,.028,.018],.008);
    rc('jaw',hd(.068*k,-.055,-.002),hd(.052*k,-.158,.03),.0135,.0135,.016);rc('jaw',hd(.052*k,-.158,.03),hd(.012*k,-.205,.07),.0135,.016,.016)}
  rc('head',hd(-.034,-.08,.056),hd(.034,-.08,.056),.0165,.0165,.012);rc('jaw',hd(-.032,-.15,.054),hd(.032,-.15,.054),.015,.015,.012);el('jaw',hd(0,-.205,.07),[.028,.02,.02],.014);el('jaw',hd(0,-.18,.015),[.042,.02,.045],.03);el('neck',hd(0,-.12,-.012),[.055,.09,.04],.03)}
const GAP=(x,y,z)=>elp(x,y-1.5*x*x,z,hd(0,-.116,.062),[.056,.016,.07]);
function headFore(d,x,y,z,hx,hy,hz){const ax=Math.abs(hx);d-=.003*(vn3(x*48,y*48,z*48)-.5)+.0025*(vn3(x*100,y*100,z*100)-.5);
  const tn=sstep(-.045,-.07,hy+.03*(vn3(x*30,y*30,z*30)-.5));d+=.0055*tn*sstep(-.02,.02,hz); // where the flesh stops
  if(hz>-.03){for(const k of [1,-1]){const e=elp(x,y,z,hd(.036*k,-.004,.094),[.0285,.0245,.055],.12*k);d=rim(d,e,.007,.004);d=carve(d,e,.008);d=carve(d,elp(x,y,z,hd(.064*k,-.092,.05),[.022,.036,.045]),.014)}
    d=carve(d,elp(x,y,z,hd(0,-.046,.1),[.0145,.02,.04]),.006);d=carve(d,GAP(x,y,z),.005)}
  return d}

/* ---------- who is made of what ---------- */
const J5=handJ(J1,1.22),J6=handJ(J1,1.36),none=()=>0;
export const SHAPES={
  jaw:{J:J0,define:defineBody,sdf:sdfA,cloth,flesh:(x,y,z)=>Math.max(sstep(.0075,.0015,MOUTH(x,y,z)),...TONGUE.map(q=>sstep(.004,.001,pd(q,x,y,z))))},
  clock:{J:J4,define:defineSuit,box:[[-.76,-.02,-.36],[.76,2.62,.32]],sdf:sdfClothed(false),flesh:(x,y,z)=>sstep(.004,.0,GRIN(x,y,z))*(z>HC[2]+.0?1:0)},
  pilgrim:{J:J3,define:definePilgrim,sdf:sdfClothed(true,headPil),flesh:(x,y,z)=>sstep(.007,.001,MP(x,y,z)),box:[[-.74,-.02,-.36],[.74,2.62,.3]],face:[[-.33,2.52,-.29],[.34,3.24,.29],.004]},
  veil:{J:J1,define:defineVeil,sdf:sdfVeil,flesh:(x,y,z)=>sstep(.007,.001,MV(x,y,z)),face:[[-.27,2.56,-.29],[.27,3.2,.24],.0035]},
  miller:{J:J1,define:defineMiller,sdf:sdfMill,flesh:(x,y,z)=>Math.max(sstep(.008,.001,MM(x,y,z)),sstep(.008,.001,elp(x,y,z,hd(-.045,.012,.125),[.015,.035,.06],.55)),sstep(.008,.001,elp(x,y,z,hd(.05,.004,.125),[.034,.013,.06],-.42))),box:[[-.66,-.02,-.36],[.66,2.6,.34]],face:[[-.2,2.56,-.19],[.2,3.12,.2],.0034]},
  weeper:{J:J0,define(){defineTorso();defineHeadCry()},sdf:sdfBare(headCry,true),flesh:(x,y,z)=>sstep(.007,.001,SOB(x,y,z))},
  still:{J:J5,define:defineStill,sdf:sdfClothed(false,headStill),flesh:(x,y,z)=>sstep(.005,.0,SLIT(x,y,z)),box:[[-.7,-.02,-.36],[.7,2.62,.32]],face:[[-.16,2.58,-.17],[.16,3.09,.2],.0029]},
  laugher:{J:J0,define(){defineTorso();cutArm('L',1);defineHeadGrin()},sdf:sdfBare(headHaha,false,gash(1)),flesh:(x,y,z)=>sstep(.006,.0,HAHA(x,y,z))*(z>HC[2]?1:0),wound:wound(1),cloth},
  crier:{J:J0,define(){defineTorso();cutArm('R',-1);defineHeadCry()},sdf:sdfBare(headCry,false,gash(-1)),flesh:(x,y,z)=>sstep(.007,.001,SOB(x,y,z)),wound:wound(-1),cloth},
  source:{J:J0,define:defineSource,sdf:sdfBare(headSource,true),flesh:(x,y,z)=>sstep(.007,.001,MS(x,y,z)),box:[[-.64,-.02,-.36],[.64,2.62,.32]]},
  foreman:{J:J6,define:defineForeman,sdf:sdfClothed(true,headFore),flesh:(x,y,z)=>sstep(.006,.0,GAP(x,y,z)),box:[[-.72,-.02,-.38],[.72,2.62,.34]]},
};
/** Lists the pieces of a body, so the dressing code can feel for its surface. */
export function prep(id){const K=SHAPES[id];PR.length=0;J=K.J;sdf=K.sdf;K.define();return K}
/** Meshes a body: positions, normals, contact shadow, cloth and flesh masks, bone weights. */
export function sculpt(id){const K=prep(id),out=[];
  for(const [lo,hi,s] of [[...(K.box||[[-.62,-.02,-.36],[.62,2.62,.3]]),.0062],K.face||[[-.16,2.6,-.17],[.16,3.05,.2],.0029]]){const {P,I}=meshField(lo,hi,s);
    const n=P.length/3,nor=new Float32Array(n*3),info=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4),bw=new Float32Array(BN.length);
    // neighbours are looked up on a coarse grid, not by testing every piece for every vertex
    const near=new Map(),G=.08,pick=(x,y,z)=>{const a=Math.floor(x/G),b=Math.floor(y/G),c=Math.floor(z/G),k=(a+99)*40000+(b+99)*200+c+99;let L=near.get(k);if(!L){const X=(a+.5)*G,Y=(b+.5)*G,Z=(c+.5)*G;L=PR.filter(p=>Math.hypot(X-p.c[0],Y-p.c[1],Z-p.c[2])-p.R<.17+G*.87);near.set(k,L)}return L};
    for(let v=0;v<n;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2],L=pick(x,y,z),e=.0022;
      let a=sdf(x+e,y,z,L)-sdf(x-e,y,z,L),b=sdf(x,y+e,z,L)-sdf(x,y-e,z,L),c=sdf(x,y,z+e,L)-sdf(x,y,z-e,L);const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;nor[v*3]=a;nor[v*3+1]=b;nor[v*3+2]=c;
      let ao=0;for(const [h,w] of [[.006,.35],[.016,.3],[.036,.22],[.075,.13]])ao+=w*clamp(sdf(x+a*h,y+b*h,z+c*h,L)/h);info[v*3]=ao;info[v*3+1]=K.cloth?K.cloth(x,y,z):0;info[v*3+2]=y>2.5?K.flesh(x,y,z):K.wound?K.wound(x,y,z):0;
      bw.fill(0);let mn=9;const D=L.map(p=>{const d=pd(p,x,y,z);mn=Math.min(mn,d);return d});for(let i=0;i<L.length;i++)bw[L[i].b]+=Math.exp(-(D[i]-mn)/(y>2.5?.012:.02));
      let s_=0;for(let q=0;q<4;q++){let m=0;for(let i=1;i<bw.length;i++)if(bw[i]>bw[m])m=i;si[v*4+q]=m;sw[v*4+q]=bw[m];s_+=bw[m];bw[m]=0}for(let q=0;q<4;q++)sw[v*4+q]/=s_}
    out.push({P:Float32Array.from(P),I:Uint32Array.from(I),nor,info,si,sw})}
  return out}
