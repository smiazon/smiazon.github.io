/* (a tool, in a test tab) where a scene of the streets (js/scenes.js) may stand: for each street, free strips of ground beside it. await (await import('/data/scene_spots.js')).go(names) */
import * as W from '/js/world.js';
import * as CC from '/js/core.js';
const hyp=Math.hypot;
export const SEEN={a:null};
export async function reach(sx=290,sz=-350){const X0=W.X0,Z0=W.Z0,GW=W.X1-X0,GH=W.Z1-Z0,A=new Uint8Array(GW*GH),Q=new Int32Array(GW*GH);let h=0,t=0;const st=Math.floor(sz-Z0)*GW+Math.floor(sx-X0);Q[t++]=st;A[st]=1;let last=performance.now();
  while(h<t){const k=Q[h++],i=k%GW,j=(k/GW)|0,x=X0+i+0.5,z=Z0+j+0.5;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=GW||jj>=GH)continue;const q=jj*GW+ii;if(A[q])continue;const y=W.heightAt(x+a,z+b);if(!CC.world.walkable(x+a,z+b,x,z,y)||CC.solidAt(x+a,z+b,y+0.35,0.12))continue;A[q]=1;Q[t++]=q;}
    if(performance.now()-last>25){await new Promise(r=>setTimeout(r,0));last=performance.now();}}
  SEEN.a=(x,z)=>{const i=Math.floor(x-X0),j=Math.floor(z-Z0);return i>=0&&j>=0&&i<GW&&j<GH?A[j*GW+i]:0;};return t;}
export function roads(){const RS=new Set();for(let x=W.X0;x<W.X1;x+=40)for(let z=W.Z0;z<W.Z1;z+=40)W.nearestSeg(x,z,r=>{RS.add(r);return false;});return [...RS].filter(r=>r.n&&(r.veh||r.k==='pedestrian'||r.k==='pier'));}
/* free at (x, z)? 0 no, 1 pavement, 2 road */
export function free(x,z){if(!SEEN.a(x,z))return 0;const m=W.maskAt(x,z);if(m===W.M.BLD||m===W.M.WATER||m===W.M.TRENCH)return 0;const y=W.heightAt(x,z);for(const h of [0.25,0.8,1.5])if(CC.solidAt(x,z,y+h,0.2))return 0;return m===W.M.ROAD?2:1;}
const doorsNear=(x,z,r)=>{let b=1e9;for(const d of W.DOORREG){const q=hyp(d.x-x,d.z-z);if(q<b)b=q;}return b;};
export async function street(n,RS){const L=[];let last=performance.now();const D=W.DOORREG.filter(d=>RS.some(r=>r.n===n&&r.seg.some(g=>hyp((g.ax+g.bx)/2-d.x,(g.az+g.bz)/2-d.z)<g.l/2+30)));
  for(const r of RS){if(r.n!==n||r.L<6)continue;const lane=r.k==='pedestrian'||r.k==='pier'?0.2:r.w<=3.6?1.35:r.w<=7?1.6:r.w/2-1.6;const N=Math.floor(r.L);
    for(const sd of [1,-1]){/* per metre along: from where to where the ground is free, going out from the lane to the wall */const C=[];
      for(let s=0;s<=N;s++){const p=W.roadAt(r,s);let a=null,b=null,walk=0;for(let o=lane;o<16;o+=0.25){const x=p.x-p.tz*o*sd,z=p.z+p.tx*o*sd,f=free(x,z);if(f){if(a===null)a=o;b=o;if(f===1)walk+=0.25;}else if(a!==null)break;else if(o>lane+3)break;}
        const wx=p.x-p.tz*(b+0.6)*sd,wz=p.z+p.tx*(b+0.6)*sd;let dd=1e9;if(a!==null)for(const d of D){const q=hyp(d.x-wx,d.z-wz);if(q<dd)dd=q;}C.push(a===null?null:{a,b,walk,wall:W.maskAt(wx,wz)===W.M.BLD?1:0,dd,y:W.heightAt(p.x-p.tz*b*sd,p.z+p.tx*b*sd)});
        if(performance.now()-last>20){await new Promise(q=>setTimeout(q,0));last=performance.now();}}
      /* the widest runs that keep a depth */for(const dep of [1.2,1.8,2.6,4,6]){let s=0;while(s<=N){let e=s,wall=1e9,out=0;while(e<=N&&C[e]&&(()=>{const w=Math.min(wall,C[e].b),a=Math.max(out,C[e].a);if(w-a<dep)return false;if(C[e].dd<1.3)return false;wall=w;out=a;return true;})())e++;
          if(e-s>=3){const mid=(s+e-1)/2,p=W.roadAt(r,mid),len=e-s-1;let walls=0,wk=0;for(let i=s;i<e;i++){walls+=C[i].wall;wk+=C[i].walk;}const x=p.x-p.tz*wall*sd,z=p.z+p.tx*wall*sd;L.push({n,x:+x.toFixed(2),z:+z.toFixed(2),yaw:+Math.atan2(p.tz*sd,-p.tx*sd).toFixed(3),w:len,d:+(wall-out).toFixed(2),walk:+(wk/(e-s)).toFixed(1),wall:+(walls/(e-s)).toFixed(2),slope:+(Math.abs(C[s].y-C[e-1].y)/Math.max(1,len)).toFixed(3),s:mid,L:r.L|0,k:r.k,o:+wall.toFixed(2)});}
          s=Math.max(e,s+1);}}}}
  return L;}
/* the best few of each street, not on top of each other */
export async function go(names,per=8){const RS=roads(),O={};for(const n of names){const L=await street(n,RS);for(const q of L)q.sc=Math.min(q.w,12)*Math.min(q.d,5)+(q.wall>0.6?4:0)-Math.abs(q.slope)*60+Math.min(q.L,60)*0.05;L.sort((a,b)=>b.sc-a.sc);const K=[];for(const q of L){if(K.every(k=>hyp(k.x-q.x,k.z-q.z)>7||Math.abs(k.d-q.d)>1.5&&hyp(k.x-q.x,k.z-q.z)>3))K.push(q);if(K.length>=per)break;}O[n]=K;}return O;}
