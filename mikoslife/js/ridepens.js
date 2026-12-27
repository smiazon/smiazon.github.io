// where the fair's waiting lines stand and how each one runs (no imports: fairplan.js, the coaster and the crowd all read it). Built by ridelines.js
const PI=Math.PI;
export const LW=1.15;
export const PENS=[
  {id:'swings',txt:'LES CHAISES',col:0xd8a23a,max:10,x:527.02,z:-311.18,yaw:4.712,w:5,n:3,ex:-1,door:[524.3,-313.1]},
  {id:'octopus',txt:'LA PIEUVRE',col:0x8a5ac8,max:11,x:544.9,z:-321.02,yaw:1.571,w:7,n:4,ex:-1,door:[548.8,-318.1]},
  {id:'ship',txt:'LE NAVIRE',col:0x2f7fae,max:11,x:567.93,z:-272.08,yaw:4.712,w:7,n:3,ex:-1,door:[564.6,-275]},
  {id:'tower',txt:'LA TOUR',col:0xc8384a,max:9,x:702.52,z:-339.87,yaw:0,w:5,n:4,ex:-1,door:[700.6,-336.57]},
  {id:'roundup',txt:'LA ROUE FOLLE',col:0xd8622a,max:9,x:500.44,z:-269.86,yaw:1.702,w:7,n:3,ex:1,door:[502.6,-274.3]},
  {id:'coaster',txt:'LA COMÈTE',col:0xe04a3a,max:13,x:657.9,z:-271.02,yaw:4.712,w:7,n:4,ex:1,door:[654.6,-268.1]},
  {id:'fronde',txt:'LA FRONDE',col:0x3a9a8a,max:9,x:574.37,z:-328.41,yaw:1.44,w:7,n:4,ex:1,door:[578.6,-331.4]},
  {id:'balancier',txt:'LE BALANCIER',col:0xe0702a,max:9,x:726.87,z:-278.71,yaw:1.571,w:7,n:3,ex:1,door:[730.19,-281.63]},
  {id:'tasses',txt:'LES TASSES',col:0x3aa0c0,max:8,x:748.86,z:-285.23,yaw:6.021,w:4.2,n:3,ex:1,door:[749.62,-282.2]},
  {id:'toboggan',txt:'LE TOBOGGAN',col:0xc83a5a,max:8,x:713.28,z:-326.16,yaw:3.142,w:6,n:3,ex:-1,door:[715.7,-328.88]},
  {id:'carousel',txt:'LE CARROUSEL',col:0xd88aa0,max:8,x:538,z:-297.5,yaw:0,arc:[0.44,1.31,7.95,9.12],door:[540.55,-289.9]}];
export const PEN={};
for(const p of PENS){PEN[p.id]=p;const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  if(p.arc){const [a0,a1,r0,r1]=p.arc,r=(r0+r1)/2,P=(a,q=r)=>[p.x+Math.sin(a)*q,p.z+Math.cos(a)*q];p.at=P;const L=[p.door,P(a0-0.05)];for(let i=0;i<=8;i++)L.push(P(a0+0.05+(a1-a0-0.1)*i/8));L.push(P(a1+0.06),P(a1+0.26));p.path=L;p.first=2;p.inn=P(a1);p.out=P(a0);p.keep=[...P(a0-0.02,r1+0.35),a0-PI/2];}
  else{p.d=p.n*LW;const W=(u,v)=>[p.x+u*c+v*s,p.z-u*s+v*c],e=p.w/2-0.58;p.at=W;const L=[p.door,W(p.ex*e,p.d/2+0.45)];for(let j=0;j<p.n;j++){const q=p.ex*(j%2?-1:1),v=p.d/2-LW/2-LW*j;L.push(W(q*e,v),W(-q*e,v));}const iu=p.ex*(p.n%2?-1:1)*e;p.iu=iu;L.push(W(iu,-p.d/2-0.5),W(iu,-p.d/2-2.2));p.path=L;p.first=2;p.inn=W(iu,-p.d/2-1.2);p.out=W(p.ex*e,p.d/2);p.keep=[...W(p.ex*(p.w/2-1.62),p.d/2+0.36),p.yaw+p.ex*PI/2];}
  /* metres along the line from the ride's gate */p.s=[0];for(let i=1;i<p.path.length;i++)p.s.push(p.s[i-1]+Math.hypot(p.path[i][0]-p.path[i-1][0],p.path[i][1]-p.path[i-1][1]));p.len=p.s[p.s.length-1];p.s0=p.s[p.first];
  p.count=Math.min(p.max,Math.floor((p.s[p.s.length-2]-0.6-p.s0)/0.84)+1);}
/* the place s metres back along the line */
export function lineAt(p,s,o=[0,0]){const S=p.s,P=p.path;s=Math.max(0,Math.min(p.len,s));let i=1;while(i<S.length-1&&S[i]<s)i++;const t=(s-S[i-1])/Math.max(1e-4,S[i]-S[i-1]);o[0]=P[i-1][0]+(P[i][0]-P[i-1][0])*t;o[1]=P[i-1][1]+(P[i][1]-P[i-1][1])*t;return o;}
export const slotS=(p,k)=>p.s0+0.1+k*0.84;
/* metres outside the nearest bay (less than 0 inside one), its way in and way out counted with it */
export function penD(x,z){let d=1e9;for(const p of PENS){if(p.arc){const [a0,a1,r0,r1]=p.arc,a=Math.atan2(x-p.x,z-p.z),r=Math.hypot(x-p.x,z-p.z);const da=Math.max(a0-a,a-a1)*r;d=Math.min(d,Math.max(da,r0-r,r-r1));}
    else{const c=Math.cos(p.yaw),s=Math.sin(p.yaw),dx=x-p.x,dz=z-p.z,u=Math.abs(dx*c-dz*s)-p.w/2,v=Math.abs(dx*s+dz*c)-p.d/2;d=Math.min(d,Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(Math.max(u,v),0));}
    d=Math.min(d,Math.hypot(x-p.inn[0],z-p.inn[1])-1.1,Math.hypot(x-p.out[0],z-p.out[1])-1.0);}return d;}
