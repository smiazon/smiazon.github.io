// ============================================================================
//  Ground evened out by hand (2026-12-26, the owner: "theatre saint james has a roatating door entrace but the terrain isnt flat, make it flat and even it out in the
//  surrounding area"). The survey left a hollow a metre and a half deep in Rue Saint-Jacques just beside that door: the sidewalk fell away under the revolving door itself.
//  The front of the door is level now, the street runs on across the corner with a shallow dip, and the side streets climb evenly to meet it.
//  world.js calls this once the streets are graded, before the doors and the ground are made.
// ============================================================================
const DOOR=[-228.2,220.9],N=[0.886,0.463],T=[0.463,-0.886];/* the foot of the wall under the door, the way it looks, the way along the wall to the corner */
const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export const EVEN={n:0};
export function evenGround({ELEV,EX0,EZ0,EW,EH,maskAt}){if(typeof location!=='undefined'&&/[?&]even=0\b/.test(location.search))return;
  const C=new Map(),cur=(x,z)=>{const X=x-EX0,Z=z-EZ0,i=Math.floor(X),j=Math.floor(Z),f=X-i,g=Z-j,h=(a,b)=>{const k=b*EW+a;return C.has(k)?C.get(k):ELEV[k];};return ((h(i,j)*(1-f)+h(i+1,j)*f)*(1-g)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*g)/10;};
  const line=t=>t<13?5-0.3*sm(5,13,t):4.7+1.0*sm(16,32,t),R=[];
  const I0=Math.floor(DOOR[0]-40-EX0),J0=Math.floor(DOOR[1]-52-EZ0);/* (the ground's own nodes: its corner is not on a whole metre) */
  for(let j=J0;j<J0+94;j++)for(let i=I0;i<I0+104;i++){if(i<1||j<1||i>EW-3||j>EH-3)continue;const x=EX0+i,z=EZ0+j,dx=x-DOOR[0],dz=z-DOOR[1],t=dx*T[0]+dz*T[1],o=dx*N[0]+dz*N[1];if(t<-9||t>33||o<-36||o>38)continue;
    const oc=Math.max(0.8,Math.min(15.5,o)),w=o<0?1-sm(2,35,-o):o>15.5?1-sm(0,21,o-15.5):1,up=Math.max(0,line(t)-cur(DOOR[0]+T[0]*t+N[0]*oc,DOOR[1]+T[1]*t+N[1]*oc))*w;R.push([j*EW+i,up]);}
  for(const [k,u] of R)C.set(k,ELEV[k]);
  /* (all of it from the ground as it was; the rise is smooth, so the little steps of the survey stay under a paw's height) */
  for(const [k,u] of R)if(u>0.02){ELEV[k]=Math.round(C.get(k)+u*10);EVEN.n++;}
  if(maskAt)for(const b of STRETCH)stretch(b,{ELEV,EX0,EZ0,EW,EH,maskAt});
}
/* (2026-12-27, the owner: "fix these two locations make them flat", with two pictures): the forecourt by the GRAND QUAI letters rolled like a wave from the quay down to the street,
   and the marina walk fell five metres into a hole behind its bench. The ground inside each box is laid again like a cloth pulled tight between its own edges: no wave, no hole.
   low: what lies deeper than this is a hole, never an edge to hold on to. */
const STRETCH=[{x0:286,x1:344,z0:192,z1:236,low:-1.3},{x0:334,x1:366,z0:-128,z1:-84,low:-1.1}];
function stretch({x0,x1,z0,z1,low},{ELEV,EX0,EZ0,EW,EH,maskAt}){const i0=Math.round(x0-EX0),j0=Math.round(z0-EZ0),w=Math.round(x1-x0),h=Math.round(z1-z0),V=new Float32Array((w+1)*(h+1)),T=new Uint8Array((w+1)*(h+1));if(i0<1||j0<1||i0+w>EW-2||j0+h>EH-2)return;
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const k=j*(w+1)+i,y=ELEV[(j0+j)*EW+i0+i]/10,m=maskAt(EX0+i0+i,EZ0+j0+j),edge=!i||!j||i===w||j===h;V[k]=y;T[k]=m===3||m===9?0:m===5||edge&&y>low?1:2;}/* 0 water, 1 held, 2 free */
  let s=0,n=0;for(let k=0;k<V.length;k++)if(T[k]===1){s+=V[k];n++;}if(!n)return;for(let k=0;k<V.length;k++)if(T[k]===2&&V[k]<low)V[k]=s/n;
  for(let it=0;it<900;it++)for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const k=j*(w+1)+i;if(T[k]!==2)continue;let a=0,c=0;if(i&&T[k-1]){a+=V[k-1];c++;}if(i<w&&T[k+1]){a+=V[k+1];c++;}if(j&&T[k-w-1]){a+=V[k-w-1];c++;}if(j<h&&T[k+w+1]){a+=V[k+w+1];c++;}if(c)V[k]+=(a/c-V[k])*1.6;}
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const k=j*(w+1)+i;if(T[k]===2){ELEV[(j0+j)*EW+i0+i]=Math.round(V[k]*10);EVEN.n++;}}}
