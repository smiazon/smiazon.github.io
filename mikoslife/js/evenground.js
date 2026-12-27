// ============================================================================
//  Ground evened out by hand (2026-12-26, the owner: "theatre saint james has a roatating door entrace but the terrain isnt flat, make it flat and even it out in the
//  surrounding area"). The survey left a hollow a metre and a half deep in Rue Saint-Jacques just beside that door: the sidewalk fell away under the revolving door itself.
//  The front of the door is level now, the street runs on across the corner with a shallow dip, and the side streets climb evenly to meet it.
//  world.js calls this once the streets are graded, before the doors and the ground are made.
// ============================================================================
const DOOR=[-228.2,220.9],N=[0.886,0.463],T=[0.463,-0.886];/* the foot of the wall under the door, the way it looks, the way along the wall to the corner */
const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export const EVEN={n:0};
export function evenGround({ELEV,EX0,EZ0,EW,EH}){if(typeof location!=='undefined'&&/[?&]even=0\b/.test(location.search))return;
  const C=new Map(),cur=(x,z)=>{const X=x-EX0,Z=z-EZ0,i=Math.floor(X),j=Math.floor(Z),f=X-i,g=Z-j,h=(a,b)=>{const k=b*EW+a;return C.has(k)?C.get(k):ELEV[k];};return ((h(i,j)*(1-f)+h(i+1,j)*f)*(1-g)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*g)/10;};
  const line=t=>t<13?5-0.3*sm(5,13,t):4.7+1.0*sm(16,32,t),R=[];
  const I0=Math.floor(DOOR[0]-40-EX0),J0=Math.floor(DOOR[1]-52-EZ0);/* (the ground's own nodes: its corner is not on a whole metre) */
  for(let j=J0;j<J0+94;j++)for(let i=I0;i<I0+104;i++){if(i<1||j<1||i>EW-3||j>EH-3)continue;const x=EX0+i,z=EZ0+j,dx=x-DOOR[0],dz=z-DOOR[1],t=dx*T[0]+dz*T[1],o=dx*N[0]+dz*N[1];if(t<-9||t>33||o<-36||o>38)continue;
    const oc=Math.max(0.8,Math.min(15.5,o)),w=o<0?1-sm(2,35,-o):o>15.5?1-sm(0,21,o-15.5):1,up=Math.max(0,line(t)-cur(DOOR[0]+T[0]*t+N[0]*oc,DOOR[1]+T[1]*t+N[1]*oc))*w;R.push([j*EW+i,up]);}
  for(const [k,u] of R)C.set(k,ELEV[k]);
  /* (all of it from the ground as it was; the rise is smooth, so the little steps of the survey stay under a paw's height) */
  for(const [k,u] of R)if(u>0.02){ELEV[k]=Math.round(C.get(k)+u*10);EVEN.n++;}
}
