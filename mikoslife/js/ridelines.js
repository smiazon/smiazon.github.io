// ============================================================================
//  MIKO - the waiting lines of the fair (2026-12-26, the owner: "make propper areas where people can wait in line for the rides, and fit it accordingly to
//  the layout and modify if needed to make it clean and classy"): beside every ride's gate a paved bay with slim rails folded into lanes, the ride's name over
//  the way in, a lamp on each corner. The people stand in it one behind the other and step up when the ride takes on its next guests (carnival.js).
//    a pen: x z yaw the middle and turn, w wide, n lanes of 1.15 m, ex the side of the front edge where the line comes out; the first lane is the front one (+v).
//    the merry-go-round stands between the ways, so its line is one lane bent along its edge (arc: from, to, inner, outer)
// ============================================================================
import {PI} from './core.js';
import {sign,F_,at,SPH_} from './fairkit.js';
import {PENS,LW} from './ridepens.js';
const RAIL=0xe9e2d2,BRASS=0xc99a45,INK='#1b1a22',CREAM='#f6ecd6';
export function buildLines({kit,sol,heightAt}){const Y=heightAt;
  for(const p of PENS){const K=kit(p.x),seen=new Set(),col=p.col;
    const post=(x,z)=>{const k=Math.round(x*10)+','+Math.round(z*10);if(seen.has(k))return;seen.add(k);const y=Y(x,z);K.cyl(x,y-0.1,z,0.032,1.14,RAIL,7);K.cyl(x,y+0.02,z,0.085,0.045,BRASS,10);K.geo(SPH_(8,6),at(x,y+1.07,z,0,0,0,0.05,0.05,0.05),BRASS);};
    const rail=(A,B)=>{const l=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.round(l/1.6)),ry=Math.atan2(-(B[1]-A[1]),B[0]-A[0]);let a=A;post(...A);for(let i=1;i<=n;i++){const b=[A[0]+(B[0]-A[0])*i/n,A[1]+(B[1]-A[1])*i/n],ya=Y(...a),yb=Y(...b);post(...b);K.rod([a[0],ya+1.0,a[1]],[b[0],yb+1.0,b[1]],0.028,BRASS,6);K.rod([a[0],ya+0.54,a[1]],[b[0],yb+0.54,b[1]],0.017,RAIL,5);sol((a[0]+b[0])/2,(a[1]+b[1])/2,l/n/2+0.03,0.045,1.06,ry);a=b;}};
    /* a lamp on a slim post */
    const lamp=(x,z,h=2.15)=>{const y=Y(x,z);K.cyl(x,y-0.1,z,0.04,h+0.1,RAIL,8);K.cyl(x,y+0.02,z,0.11,0.06,BRASS,10);K.cyl(x,y+h,z,0.075,0.05,BRASS,10);K.ball(x,y+h+0.16,z,0.13,0xffe2b0,[0,0,1.25]);};
    /* the paving: slabs in two close tones and a thin border in the ride's colour, laid on the ground as it runs */
    const G=(q,up)=>[q[0],Y(q[0],q[1])+up,q[1]],T=[0x7d7365,0x736a5d];
    if(p.arc){const [a0,a1,r0,r1]=p.arc,n=18;for(let i=0;i<n;i++){const A=a0+(a1-a0)*i/n,B=a0+(a1-a0)*(i+1)/n;for(let j=0;j<2;j++){const R=r0+(r1-r0)*j/2,Q=r0+(r1-r0)*(j+1)/2;K.quad(G(p.at(A,R),0.045),G(p.at(A,Q),0.045),G(p.at(B,Q),0.045),G(p.at(B,R),0.045),T[(i+j)%2]);}K.quad(G(p.at(A,r1-0.02),0.052),G(p.at(A,r1+0.08),0.052),G(p.at(B,r1+0.08),0.052),G(p.at(B,r1-0.02),0.052),col);}
      const m=6,ar=r=>{for(let i=0;i<m;i++)rail(p.at(a0+(a1-a0)*i/m,r),p.at(a0+(a1-a0)*(i+1)/m,r));};ar(r1);ar(r0);lamp(...p.at(a0,r1));}
    else{const W=p.at,hw=p.w/2,hd=p.d/2,nu=Math.round(p.w/0.6),nv=Math.round(p.d/0.6);for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u0=-hw+p.w*i/nu,u1=-hw+p.w*(i+1)/nu,v0=-hd+p.d*j/nv,v1=-hd+p.d*(j+1)/nv;K.quad(G(W(u0,v0),0.045),G(W(u0,v1),0.045),G(W(u1,v1),0.045),G(W(u1,v0),0.045),T[(i+j)%2]);}
      const edge=(a,b,ox,oz)=>{const n=8;for(let i=0;i<n;i++){const q=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],A=q(i/n),B=q((i+1)/n);K.quad(G(W(...A),0.052),G(W(A[0]+ox,A[1]+oz),0.052),G(W(B[0]+ox,B[1]+oz),0.052),G(W(...B),0.052),col);}};edge([-hw-0.06,hd],[hw+0.06,hd],0,0.1);edge([-hw-0.06,-hd],[hw+0.06,-hd],0,-0.1);edge([-hw,-hd],[-hw,hd],-0.1,0);edge([hw,-hd],[hw,hd],0.1,0);
      const O=LW+0.02,ex=p.ex,ix=Math.sign(p.iu),R=(u0,v0,u1,v1)=>rail(W(u0,v0),W(u1,v1));
      R(-ex*hw,hd,ex*(hw-O),hd);R(-ix*hw,-hd,ix*(hw-O),-hd);R(-hw,-hd,-hw,hd);R(hw,-hd,hw,hd);
      for(let j=0;j<p.n-1;j++){const v=hd-LW*(j+1),q=ex*(j%2?-1:1);R(q*hw,v,-q*(hw-O),v);}
      for(const a of [-1,1])for(const b of [-1,1])if(!(b<0&&a===ix))lamp(...W(a*hw,b*hd));}
    /* the arch over the way in, the ride's name on both sides */
    {const A=p.arc?p.at(p.arc[1],p.arc[2]):p.at(p.iu>0?p.w/2-LW-0.02:-p.w/2,-p.d/2),B=p.arc?p.at(p.arc[1],p.arc[3]):p.at(p.iu>0?p.w/2:-p.w/2+LW+0.02,-p.d/2),y=Math.max(Y(...A),Y(...B)),mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2,ry=Math.atan2(-(B[1]-A[1]),B[0]-A[0]),h=2.52,w=1.95,sh=0.44;
      for(const q of [A,B]){const yq=Y(...q);K.cyl(q[0],yq-0.1,q[1],0.05,y+h+0.06-yq+0.1,RAIL,9);K.cyl(q[0],yq+0.02,q[1],0.12,0.08,BRASS,10);sol(q[0],q[1],0.06,0.06,h);}
      sign('line_'+p.id,440,100,{bg:INK,edge:'#c99a45',t:[[p.txt,F_.jo,CREAM,0.5,0.55,0.5,0.84]]});K.box(mx,y+h+0.26,mz,w+0.08,sh+0.08,0.07,BRASS,ry);for(const q of [-1,1]){const bx=mx+Math.cos(ry)*q*w*0.5,bz=mz-Math.sin(ry)*q*w*0.5;K.cyl(bx,y+h+0.5,bz,0.05,0.06,BRASS,8);K.ball(bx,y+h+0.65,bz,0.11,0xffe2b0,[0,0,1.25]);}for(const f of [0,PI])K.words('line_'+p.id,at(mx+Math.sin(ry+f)*0.041,y+h+0.26,mz+Math.cos(ry+f)*0.041,ry+f,0,0,w,sh,1));}}}
