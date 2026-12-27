// SILO 5: what has been left on the walls and the floor in red. Hands, runs, a trail that ends at the gate, and one line
// of advice near where you come in, painted with fingers by somebody who learned the rule too late.
import { THREE, V, rand, clamp } from './core.js';
import { N, CELL, TH, g, cc, inside, edge, reach, los } from './grid.js';
import { Bag } from './geo.js';
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const INK='#b4120a',TAU=6.2832;
const dab=(x,X,Y,r,a=1)=>{x.globalAlpha=a;x.beginPath();x.ellipse(X,Y,r*rand(.8,1.2),r*rand(.8,1.25),rand(3),0,TAU);x.fill();x.globalAlpha=1};
/** One run of paint: it leaves a thin line and collects in a drop at the end. */
const run=(x,X,Y,l,r)=>{let w=0;for(let y=0;y<l;y+=2){w+=rand(-.25,.25);const k=y/l;dab(x,X+w,Y+y,r*(1-.55*k)*rand(.85,1.1))}dab(x,X+w,Y+l,r*1.15)};
/** A stroke pulled with two fingers: wet where it starts, dry and broken where it ends. */
const pull=(x,p,r,dry=.5)=>{let L=0;const s=[];for(let i=2;i<p.length;i+=2){const l=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);s.push(l);L+=l}let d=0;for(let i=0;i<s.length;i++){for(let k=0;k<s[i];k+=r*.22){const t=k/s[i],q=(d+k)/L;if(rand()<dry*q*.5)continue;dab(x,p[i*2]+(p[i*2+2]-p[i*2])*t+rand(-.1,.1)*r,p[i*2+1]+(p[i*2+3]-p[i*2+1])*t+rand(-.1,.1)*r,r*(1.05-.35*q*dry))}d+=s[i]}};
const ABC={A:[[0,1,.5,0,1,1],[.2,.64,.82,.6]],C:[[.95,.15,.5,0,.05,.35,.05,.7,.5,1,.95,.85]],D:[[.1,0,.1,1],[0,0,.7,.12,.95,.5,.7,.9,0,1]],E:[[.9,0,.1,.02,.1,1,.95,.98],[.1,.5,.75,.48]],F:[[.95,0,.1,.02,.1,1],[.1,.5,.75,.48]],G:[[.95,.15,.5,0,.05,.35,.05,.7,.5,1,.95,.8,.95,.55,.6,.55]],H:[[.1,0,.1,1],[.9,0,.9,1],[.1,.52,.9,.48]],I:[[.5,0,.5,1]],K:[[.1,0,.1,1],[.9,0,.1,.55,.95,1]],L:[[.1,0,.1,1,.9,.97]],M:[[.03,1,.1,0,.5,.62,.9,0,.97,1]],N:[[.1,1,.1,0,.9,1,.9,0]],O:[[.5,0,.05,.3,.05,.7,.5,1,.95,.7,.95,.3,.5,0]],P:[[.1,1,.1,0,.8,.05,.9,.28,.7,.5,.1,.52]],S:[[.9,.1,.5,0,.1,.2,.2,.45,.8,.58,.9,.82,.5,1,.08,.9]],T:[[0,.02,1,0],[.5,0,.5,1]],U:[[.1,0,.1,.75,.5,1,.9,.75,.9,0]],V:[[0,0,.5,1,1,0]],W:[[0,0,.25,1,.5,.35,.75,1,1,0]]};
function word(x,w,h,lines){x.fillStyle=INK;const rows=lines.length,H=(h*.80)/rows,n=Math.max(...lines.map(l=>l.length)),cw=Math.min(w*.94/n,H*.78);lines.forEach((l,k)=>{const X0=(w-l.length*cw)/2,Y0=h*.04+k*H;[...l].forEach((ch,i)=>{const a=ABC[ch];if(!a)return;const s=rand(.92,1.06),dx=rand(-.03,.03)*cw,dy=rand(-.04,.04)*H,sk=rand(-.05,.05);for(const p of a){const q=[];for(let m=0;m<p.length;m+=2){const u=p[m]+(p[m+1]-.5)*sk,v=p[m+1];q.push(X0+(i+.12+u*.76)*cw+dx,Y0+(.08+v*.78*s)*H+dy)}pull(x,q,cw*.082,.35);if(rand()<.34){const m=2*Math.floor(rand(p.length/2));run(x,q[m],q[m+1],rand(.12,.5)*H,cw*.022)}}})})}
const palm=(x,X,Y,s,m,a)=>{x.save();x.translate(X,Y);x.rotate(a);x.scale(m*s,s);x.fillStyle=INK;for(let i=0;i<90;i++)dab(x,rand(-34,34),rand(-6,62)*(1-.1*Math.abs(rand(-1,1))),rand(5,12),.9);[[-32,-14,-46,-92],[-11,-20,-15,-122],[11,-20,14,-118],[31,-10,42,-88],[-42,34,-86,-8]].forEach(p=>pull(x,p,10.5,.25));x.restore()};
const DRAW={
  hand:(x,w)=>{palm(x,w*.36,w*.42,1.05,1,-.15);palm(x,w*.68,w*.5,1,-1,.22);x.fillStyle=INK;for(let i=0;i<5;i++)run(x,w*rand(.25,.78),w*rand(.5,.6),w*rand(.08,.34),rand(2.5,4.5))},
  slide:(x,w)=>{x.fillStyle=INK;palm(x,w*.5,w*.24,.92,1,.08);for(let i=0;i<4;i++)pull(x,[w*(.38+i*.075),w*.25,w*(.37+i*.08),w*.6,w*(.34+i*.09),w*rand(.8,.95)],11,1.3)},
  burst:(x,w)=>{x.fillStyle=INK;const X=w*.5,Y=w*.27;for(let i=0;i<150;i++){const a=rand(TAU),d=rand()**1.6*w*.2;dab(x,X+Math.cos(a)*d*1.25,Y+Math.sin(a)*d,rand(5,20)*(1-d/w*3))}for(let i=0;i<190;i++){const a=rand(TAU),d=w*(.1+.36*rand()**1.5);dab(x,X+Math.cos(a)*d*1.2,Y+Math.sin(a)*d*.72,rand(1,5.5))}for(let i=0;i<13;i++)run(x,X+rand(-.2,.2)*w,Y+rand(-.02,.1)*w,w*rand(.12,.58),rand(2.5,6))},
  claw:(x,w)=>{x.fillStyle=INK;for(let i=0;i<5;i++)pull(x,[w*(.2+i*.1),w*(.1+.03*Math.abs(i-2)),w*(.27+i*.1),w*.5,w*(.38+i*.095),w*rand(.78,.95)],6.5,.9)},
  tally:(x,w)=>{x.fillStyle=INK;for(let r=0;r<3;r++)for(let c=0;c<3;c++){if(r===2&&c===2)continue;const X=w*(.08+c*.31),Y=w*(.1+r*.29);for(let i=0;i<4;i++)pull(x,[X+i*w*.05,Y+rand(-6,6),X+i*w*.05+rand(-5,5),Y+w*.2],6,.4);pull(x,[X-w*.03,Y+w*.17,X+w*.19,Y+w*.03],6,.4)}},
  smear:(x,w,h)=>{x.fillStyle=INK;for(let i=0;i<9;i++){const X=w*(.2+i*.075);pull(x,[X+rand(-8,8),0,X+rand(-14,14),h*.5,X+rand(-8,8),h],w*rand(.018,.05),rand(.6,1.7))}for(let i=0;i<70;i++)dab(x,rand(w*.06,w*.94),rand(h),rand(1,5))},
  pool:(x,w)=>{x.fillStyle=INK;for(let i=0;i<120;i++){const a=rand(TAU),d=rand()**.8*w*.27;dab(x,w/2+Math.cos(a)*d,w/2+Math.sin(a)*d*.85,rand(14,34)*(1-d/w))}for(let i=0;i<60;i++){const a=rand(TAU),d=w*rand(.26,.46);dab(x,w/2+Math.cos(a)*d,w/2+Math.sin(a)*d,rand(1,7))}}};
const mats={};
/** The numbers a pixel's owner is written in (see dress.js) must survive a see-through layer in front of it. */
export const keepId=m=>Object.assign(m,{blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
let std_;const keepId_=o=>keepId(std_(o,'mark'));
/** Red whatever shines on it: without this the lamp's own reflection turns wet paint white. */
const stay=m=>{const o=m.onBeforeCompile;m.onBeforeCompile=(s,q)=>{o.call(m,s,q);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.gb*=.18;')};return m};
const wet=map=>stay(keepId_({map,transparent:true,depthWrite:false,roughness:.8,emissive:0xff1206,emissiveMap:map,emissiveIntensity:.04,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
const mark=(k,n)=>mats[k+n]??=wet(cv(k==='smear'?256:512,512,DRAW[k]));
const said=(n,l)=>mats['w'+n]??=wet(cv(1024,512,(x,w,h)=>word(x,w,h,l)));
const PL=new THREE.PlaneGeometry(1,1);
const HINT={10:['LAMP OFF'],9:['ON FIVE','MOVE'],8:['WALK'],7:['HUSH'],6:['LIGHT','HIM'],5:['DONT MOVE'],4:['LOOK','AT HIM'],3:['LET THEM','MEET'],2:['TOO CLOSE'],1:['KEEP','MOVING']};
/** Called when the floor is built and its walls are known. used: pieces of wall that already carry something. */
export function leaveMarks(def,L,yaw,{frame,mtx,used,std,empty}){std_=std;const bags=new Map(),add=(m,geo,M)=>{let b=bags.get(m);if(!b)bags.set(m,b=new Bag());b.add(geo,M)};
  const busy=(p,r)=>L.uses.some(u=>Math.hypot(u.p.x-p.x,u.p.z-p.z)<r)||L.hides.some(h=>Math.hypot(h.p.x-p.x,h.p.z-p.z)<r);
  const [si,sj]=L.start,S=V(cc(si),0,cc(sj)),fx=-Math.sin(yaw),fz=-Math.cos(yaw),hint=HINT[def.n],free=[];
  const pickMark=()=>{const r=rand();return r<.34?['burst',1+Math.floor(rand(2)),rand(1.2,1.9),1.62]:r<.62?['hand',1+Math.floor(rand(2)),rand(.62,.85),1.35]:r<.8?['slide',1,rand(.7,.95),1.12]:r<.92||def.h<3?['claw',1,rand(.8,1.2),1.5]:['tally',1,1.0,1.45]};
  if(def.bare){ // the bins are round: bend the paint onto them
    const r=3.70,bend=(x,z,m,w,h,y)=>{const X=(x*3+1.5)*CELL,Z=(z*3+1.5)*CELL,q=new THREE.PlaneGeometry(w,h,18,1),p=q.attributes.position,n=q.attributes.normal;for(let i=0;i<p.count;i++){const A=m-p.getX(i)/r;n.setXYZ(i,-Math.sin(A),0,-Math.cos(A));p.setXYZ(i,X+Math.sin(A)*r,y+p.getY(i),Z+Math.cos(A)*r)}return q};
    const m0=Math.atan2(fx,fz),I=new THREE.Matrix4();add(said(def.n,hint),bend(Math.floor(si/3),Math.floor(sj/3),m0+.64,2.3,1.15,1.7),I);
    for(let x=0;x<4;x++)for(let z=0;z<4;z++)for(let k=0;k<4;k++){if(rand()<.45||busy(V((x*3+1.5)*CELL+Math.sin(k*1.5708+.785)*r,0,(z*3+1.5)*CELL+Math.cos(k*1.5708+.785)*r),1.2)||x===Math.floor(si/3)&&z===Math.floor(sj/3)&&Math.abs(Math.sin((k*1.5708+.785-m0-.64)/2))<.2)continue;const [n,v,s,y]=pickMark();add(mark(n,v),bend(x,z,k*1.5708+.785+rand(-.12,.12),s,s,y),I)}
  }else{
    for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(inside(i,j)&&!g.blk[i][j])for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){if(edge(i,j,a,c)!==1||used.has([i,j,a,c].join())||L.exit&&L.exit.i===i&&L.exit.j===j)continue;const p=V(cc(i)+a*1.1,0,cc(j)+c*1.1);if(!busy(p,.9))free.push({i,j,a,c,p})}
    // the line of advice goes on the wall you are most likely to look at first
    let best=null,bs=-1e9;for(const f of free){const dx=f.p.x-S.x,dz=f.p.z-S.z,d=Math.hypot(dx,dz);if(d>11||d<.8||!los(S,V(cc(f.i)+f.a*.8,0,cc(f.j)+f.c*.8)))continue;const see=(dx*fx+dz*fz)/d,face=(dx*f.a+dz*f.c)/d;if(face<.2||!empty(f.a?[f.p.x-.85*(f.a>0)-.05*(f.a<0),f.p.z-1.1,f.p.x+.05*(f.a>0)+.85*(f.a<0),f.p.z+1.1]:[f.p.x-1.1,f.p.z-.85*(f.c>0)-.05*(f.c<0),f.p.x+1.1,f.p.z+.05*(f.c>0)+.85*(f.c<0)]))continue;const s=see*2.2+face-Math.abs(d-4)*.22;if(s>bs){bs=s;best=f}}
    if(best){free.splice(free.indexOf(best),1);const h=Math.min(1.15,(def.h||3)*.4);add(said(def.n,hint),PL,frame(best.i,best.j,best.a,best.c,0).multiply(mtx(0,1.55,.008,h*2,h,1)));L.said=best}
    else{add(said(def.n,hint),PL,mtx(S.x+fx*2.6,.012,S.z+fz*2.6,2.2,1.1,1,-Math.PI/2,0,yaw))}
    for(const f of free){if(rand()>(def.gore??.2))continue;const [n,v,s,y]=pickMark();if(y+s/2>(def.h||3)-.1)continue;add(mark(n,v),PL,frame(f.i,f.j,f.a,f.c,rand(-.4,.4)).multiply(mtx(0,y,.007+rand(.003),s,s,1,0,0,rand(-.12,.12))))}
  }
  if(def.water)return done();
  // somebody was dragged to the way out: follow it
  const e=L.exit?[L.exit.i-L.exit.a,L.exit.j-L.exit.b]:[6,12],D=reach(e);let i=si,j=sj,n=0;
  while(D(i,j)>0&&n++<60){let q=null;for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]])if(inside(i+a,j+c)&&D(i+a,j+c)===D(i,j)-1&&edge(i,j,a,c)!==2&&edge(i,j,a,c)!==1&&edge(i,j,a,c)!==3){q=[a,c];break}if(!q)break;const [a,c]=q;if(D(i,j)<=9)add(mark('smear',1+n%2),PL,mtx(cc(i)+a*CELL/2+rand(-.12,.12),.007+.0006*(n%3),cc(j)+c*CELL/2+rand(-.12,.12),.72,CELL*1.12,1,-Math.PI/2,0,a?Math.PI/2:0));i+=a;j+=c}
  add(mark('pool',1),PL,mtx(cc(e[0]),.0095,cc(e[1]),1.3,1.3,1,-Math.PI/2,0,rand(6)));
  for(let k=0;k<6;k++){const a=Math.floor(rand(N)),c=Math.floor(rand(N));if(!inside(a,c)||g.blk[a][c]||L.exit&&L.exit.i===a&&L.exit.j===c)continue;const s=rand(.6,1.25);add(mark('pool',1+k%2),PL,mtx(cc(a)+rand(-.3,.3),.0085,cc(c)+rand(-.3,.3),s,s,1,-Math.PI/2,0,rand(6)))}
  done();
  function done(){for(const [m,b] of bags){const o=new THREE.Mesh(b.build(),m);o.receiveShadow=true;o.frustumCulled=false;o.renderOrder=1;L.group.add(o)}}}
