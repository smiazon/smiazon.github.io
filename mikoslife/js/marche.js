// ============================================================================
//  MIKO - Marché Bonsecours on Rue Saint-Paul (2026-12-26, read off the street photos of July 2024): the portico with its six fluted columns, its frieze
//  and the market's name in the gable, the silver dome with its ring of tall windows and its lantern, and the two long terraces in front of the wings,
//  navy to the west of the portico and light blue to the east, with their benches, barrels, bar and big planters.
//  One building, three draws at most (the kit of the fair: fairkit.js). Frame: +z out of the front towards the street, +x to the right as you face it.
//  [Check] what the terraces serve, the dome's window count and the lantern's shape: drawn from photos at street level.
// ============================================================================
import {THREE,PI,TAU,scene,addObb} from './core.js';
import {Kit,at} from './fairkit.js';
export const MARCHE={built:false,M:[],seats:[],pots:[],plants:[],firs:[]};
if(typeof window!=='undefined')window.__marche=MARCHE;
const F=[384.55,-486.5],N=[-0.954,-0.2995],RY=Math.atan2(N[0],N[1]);
const CR=0xc9c2aa,CR2=0xb8b098,ST=0x7f7e78,ST2=0x6e6c66,SI=0x93a0ab,SI2=0x76838e,DR=0x8d8a80,GL=0x2a3844,WD=0x9c6b3f,WD2=0x7a5030,DK=0x26272c,NV=0x182f68,NV2=0x10224c,LB=0x447ab4,LB2=0x2f6096,LEAF=0x3f7d3a,LEAF2=0x5c9a45;
const wx=(x,z)=>[F[0]+N[1]*x+N[0]*z,F[1]-N[0]*x+N[1]*z];
/* the letters stand off the gable: the words are drawn once on a small sheet and every run of ink becomes one flat piece */
function letters(K,t,w,h,x,y,z,col){const H=44,c=document.createElement('canvas');let g=c.getContext('2d',{willReadFrequently:true});const f='700 '+H+'px "Playfair Display",Georgia,serif';g.font=f;const W=Math.ceil(g.measureText(t).width)+6;c.width=W;c.height=H+8;g=c.getContext('2d',{willReadFrequently:true});g.font=f;g.textBaseline='middle';g.fillStyle='#fff';g.fillText(t,3,H/2+5);const d=g.getImageData(0,0,W,c.height).data,open=new Map(),s=Math.min(w/W,h/H),out=[];
  for(let j=0;j<=c.height;j++){const now=new Map();if(j<c.height)for(let i=0;i<W;){if(d[(j*W+i)*4+3]<120){i++;continue;}let e=i;while(e<W&&d[(j*W+e)*4+3]>=120)e++;now.set(i+','+e,1);i=e;}
    for(const [k,r] of open)if(!now.has(k)){out.push([r[0],r[1],r[2],j]);open.delete(k);}for(const k of now.keys())if(!open.has(k)){const [a,b]=k.split(',').map(Number);open.set(k,[a,b,j]);}}
  for(const [a,b,j0,j1] of out){const X0=x+(a-W/2)*s,X1=x+(b-W/2)*s,Y1=y-(j0-c.height/2)*s,Y0=y-(j1-c.height/2)*s;K.quad([X0,Y0,z],[X1,Y0,z],[X1,Y1,z],[X0,Y1,z],col);}return out.length;}
function portico(K,g){const w=9.9,SY=0.48,CH=7.35,top=SY+CH,Z=2.25;
  for(let s=0;s<3;s++)K.box(0,0.08+s*0.16-0.6,1.65-s*0.19+0.15,w*2+0.9-s*0.5,1.36,3.9-s*0.38,s%2?ST:ST2);
  /* six columns, the middle bay wider: twenty flutes, a swell, the round cushion and the square slab on top */
  const flute=a=>1-0.055*Math.pow(Math.abs(Math.sin(a*10)),0.7);for(const x of [-8.75,-5.6,-2.45,2.45,5.6,8.75]){const R=[];for(const [t,r] of [[0,0.60],[0.35,0.575],[0.7,0.525],[0.955,0.475]]){const q=[];for(let i=0;i<40;i++){const a=i/40*TAU,f=flute(a)*r;q.push([x+Math.cos(a)*f,SY+t*CH,Z+Math.sin(a)*f]);}R.push(q);}K.loft(R,(i,j)=>j%2?CR:CR2);
    K.geo(new THREE.CylinderGeometry(0.72,0.49,0.22,20).toNonIndexed(),at(x,SY+CH*0.955+0.11,Z),CR);K.box(x,top-0.06,Z,1.5,0.24,1.5,CR);const c=wx(x,Z);addObb(c[0],c[1],0.55,0.55,0,g+top);}
  /* the beam, the frieze with its three-ribbed blocks, the cornice */
  const y0=top+0.06;K.box(0,y0+0.36,Z,w*2-0.6,0.72,1.3,CR);K.box(0,y0+0.76,Z,w*2-0.45,0.09,1.45,CR2);K.box(0,y0+1.2,Z,w*2-0.6,0.82,1.28,CR);for(const s of [-1,1]){K.box(s*(w-0.92),y0+0.36,0.9,1.24,0.72,1.8,CR);K.box(s*(w-0.92),y0+1.2,0.9,1.22,0.82,1.8,CR);}
  for(let i=0;i<13;i++){const x=(i-6)*1.525;K.box(x,y0+1.2,Z+0.67,0.62,0.82,0.10,CR2);for(let k=-1;k<=1;k++)K.box(x+k*0.19,y0+1.2,Z+0.74,0.11,0.80,0.07,CR);K.box(x,y0+0.68,Z+0.70,0.62,0.05,0.10,CR);}
  K.box(0,y0+1.7,Z-0.35,w*2+0.5,0.20,2.5,CR);K.box(0,y0+1.86,Z-0.3,w*2+0.8,0.14,2.75,CR2);
  /* the gable: its field, its two raking edges, its roof running back into the building's own */
  const b=y0+1.93,pk=b+3.25,f=Z+0.45,W=w+0.35;K.tri([-W+0.7,b,f],[W-0.7,b,f],[0,pk-0.35,f],CR);for(const s of [-1,1]){const L=Math.hypot(W,pk-b),a=Math.atan2(pk-b,W);K.box(s*W/2,(b+pk)/2-0.06,Z-0.3,L+0.1,0.30,2.75,CR,0,0,-s*a);K.box(s*W/2,(b+pk)/2-0.36,Z+0.55,L-0.7,0.14,0.5,CR2,0,0,-s*a);
    K.quad([s*W,b+0.1,Z+1.05],[0,pk+0.12,Z+1.05],[0,pk+0.12,-6],[s*W,b+0.1,-6],SI2);}
  MARCHE.words=letters(K,'MARCHÉ BONSECOURS.',12.2,0.86,0,b+0.62,f+0.05,0x5d6f7c);
  /* a small crest above the name */K.geo(new THREE.CircleGeometry(0.42,20).toNonIndexed(),at(0,b+1.75,f+0.04),CR2);K.geo(new THREE.TorusGeometry(0.42,0.06,6,22).toNonIndexed(),at(0,b+1.75,f+0.05),CR);K.geo(new THREE.CircleGeometry(0.2,4).toNonIndexed(),at(0,b+1.75,f+0.07,0,0,PI/4),0x5d6f7c);
  /* the lamps by the door */for(const s of [-1,1]){K.box(s*2.45,3.0,0.32,0.05,0.05,0.5,DK);K.box(s*2.45,2.75,0.55,0.24,0.42,0.24,DK);K.box(s*2.45,2.75,0.55,0.26,0.28,0.18,0xffd99a,0,0,0,[0,0,1.1]);}
}
function dome(K,g){/* round the city model's own drum: centre 12.95 m behind the front */const X=-0.15,Zc=-13.05,y=v=>v-g;const cyl=(r,y0,y1,col,n=48,r2=r)=>K.geo(new THREE.CylinderGeometry(r2,r,y1-y0,n,1,true).toNonIndexed(),at(X,(y0+y1)/2-g,Zc),col),ring=(r,Y,h,col)=>{K.geo(new THREE.CylinderGeometry(r,r,h,48).toNonIndexed(),at(X,Y-g,Zc),col);};
  cyl(7.75,21.2,23.5,ST);ring(7.95,23.6,0.28,DR);cyl(7.32,23.6,31.4,ST);ring(7.7,31.3,0.34,CR);cyl(7.5,31.4,32.5,DR);ring(8.05,32.6,0.3,CR);ring(7.75,32.95,0.42,SI2);
  const n=16;for(let i=0;i<n;i++){const a=(i+0.5)/n*TAU,s=Math.sin(a),c=Math.cos(a),P=(r,o)=>[X+s*r+c*o,Zc+c*r-s*o];/* a tall window with a round head, cream bars, a sill */const q=P(7.36,0),q1=P(7.42,0),q2=P(7.47,0);K.box(q[0],y(26.9),q[1],1.7,5.3,0.12,CR,a);K.box(q1[0],y(26.75),q1[1],1.24,4.5,0.12,GL,a);K.geo(new THREE.CircleGeometry(0.62,14,0,PI).toNonIndexed(),at(P(7.49,0)[0],y(29.0),P(7.49,0)[1],a),GL);K.geo(new THREE.CircleGeometry(0.86,16,0,PI).toNonIndexed(),at(P(7.43,0)[0],y(29.0),P(7.43,0)[1],a),CR);
    K.box(q2[0],y(27.0),q2[1],0.07,5.0,0.08,CR,a);for(let k=0;k<4;k++)K.box(q2[0],y(25.4+k*1.2),q2[1],1.24,0.06,0.08,CR,a);K.box(P(7.55,0)[0],y(24.4),P(7.55,0)[1],1.8,0.16,0.4,CR,a);
    /* between two windows: a flat column with its base and head */const b=i/n*TAU,p=[X+Math.sin(b)*7.42,Zc+Math.cos(b)*7.42];K.box(p[0],y(27.4),p[1],0.72,7.2,0.42,DR,b);K.box(p[0],y(23.95),p[1],0.92,0.4,0.6,DR,b);K.box(p[0],y(30.95),p[1],0.95,0.34,0.62,DR,b);}
  /* the silver dome: sheets of tin with standing seams */const R=[],m=32,pr=[];for(let k=0;k<=12;k++){const t=k/12*1.36,r=7.45*Math.cos(t),Y=33.1+8.0*Math.sin(t);pr.push([r,Y]);const l=[];for(let j=0;j<m;j++){const a=j/m*TAU;l.push([X+Math.sin(a)*r,y(Y),Zc+Math.cos(a)*r]);}R.push(l);}K.loft(R,(i,j)=>(i+j)%2?SI:0x8a97a2);
  for(let j=0;j<16;j++){const a=j/16*TAU;for(let k=0;k<12;k++){const [r0,Y0]=pr[k],[r1,Y1]=pr[k+1];K.rod([X+Math.sin(a)*(r0+0.03),y(Y0),Zc+Math.cos(a)*(r0+0.03)],[X+Math.sin(a)*(r1+0.03),y(Y1),Zc+Math.cos(a)*(r1+0.03)],0.075,SI2,4);}}
  /* the lantern */ring(2.35,41.0,0.35,SI2);cyl(1.85,41.1,45.6,CR,16);for(let i=0;i<8;i++){const a=(i+0.5)/8*TAU,x=X+Math.sin(a)*1.84,z=Zc+Math.cos(a)*1.84;K.box(x,y(43.4),z,0.72,2.9,0.1,GL,a);K.box(x,y(43.4),z,0.06,2.9,0.16,CR,a);K.box(x,y(43.4),z,0.72,0.06,0.16,CR,a);const b=i/8*TAU;K.box(X+Math.sin(b)*1.93,y(43.4),Zc+Math.cos(b)*1.93,0.26,4.0,0.2,CR,b);}
  ring(2.2,45.7,0.3,CR);K.geo(new THREE.SphereGeometry(1.95,20,8,0,TAU,0,PI/2).toNonIndexed(),at(X,y(45.8),Zc,0,0,0,1,0.95,1),SI);K.cyl(X,y(47.5),Zc,0.12,1.7,SI2,8,0.4);K.ball(X,y(48.3),Zc,0.24,0xd8b04a);}
/* a long cloth roof on posts, tables and people's things under it. a, b: its two ends along the wall (world), d how far it comes out */
function terrace(K,ha,a,b,d,C1,C2,o){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;/* out is left or right of the run, whichever faces the street */let nx=-tz,nz=tx;if(nx*N[0]+nz*N[1]<0){nx=-nx;nz=-nz;}const ry=Math.atan2(nx,nz),W=(s,q)=>[a[0]+tx*s+nx*q,a[1]+tz*s+nz*q],M0=K.M,n=Math.max(2,Math.round(L/3.1)),st=L/n;K.M=null;
  const G=(s,q)=>{const p=W(s,q);return ha(p[0],p[1]);},hi=G(L/2,0.3)+3.95,lo=G(L/2,d)+2.95,P=(s,q,y)=>{const p=W(s,q);return [p[0],y,p[1]];},box=(s,q,y,sx,sy,sz,c,t=0,led)=>{const p=W(s,q);K.box(p[0],y,p[1],sx,sy,sz,c,ry+t,0,0,led);};
  const m=n*4;for(let i=0;i<m;i++){const s0=i/m*L,s1=(i+1)/m*L,sg=v=>-0.11*Math.sin((v/st%1)*PI),c=(o.stripe?i%2:(i>>2)%2)?C2:C1,md=(hi+lo)/2;K.quad(P(s0,0.12,hi),P(s1,0.12,hi),P(s1,d/2,md+sg(s1)),P(s0,d/2,md+sg(s0)),C1);K.quad(P(s0,d/2,md+sg(s0)),P(s1,d/2,md+sg(s1)),P(s1,d,lo),P(s0,d,lo),C1);/* the hanging edge, cut in points */K.quad(P(s0,d,lo),P(s1,d,lo),P(s1,d+0.02,lo-0.24),P(s0,d+0.02,lo-0.24),c);K.tri(P(s0,d+0.02,lo-0.24),P(s1,d+0.02,lo-0.24),P((s0+s1)/2,d+0.02,lo-0.38),c);}
  for(const s of [0,L])K.tri(P(s,0.12,hi),P(s,d,lo),P(s,0.12,lo),C2);
  for(let i=0;i<=n;i++){const s=i*st,g=G(s,d);K.rod(P(s,d,g),P(s,d,lo),0.05,0xdcdad2,6);K.rod(P(s,0.12,hi-0.04),P(s,d,lo-0.04),0.035,0xdcdad2,5);box(s,d,g+0.06,0.3,0.12,0.3,DK);/* warm bulbs along the edge */if(i<n)for(let k=0;k<7;k++){const u=(k+0.5)/7,p=P(s+u*st,d-0.1,lo-0.12-0.22*Math.sin(u*PI));K.ball(p[0],p[1],p[2],0.045,0xffe2a0,[0,0,1.2]);}}
  let sd=o.seed;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  /* the long tables and stools */for(let i=0;i<n;i++){if(i===o.bar)continue;const s=(i+0.5)*st;for(const q of [1.75,d-1.05]){const g=G(s,q);box(s,q,g+0.74,1.9,0.06,0.70,WD);for(const u of [-0.8,0.8]){box(s+u,q,g+0.36,0.07,0.72,0.5,DK);}for(const v of [-0.68,0.68])for(const u of [-0.55,0.1,0.7]){if(r()<0.15)continue;const p=W(s+u,q+v),gy=ha(p[0],p[1]);K.cyl(p[0],gy+0.42,p[1],0.19,0.05,WD2,10);K.cyl(p[0],gy,p[1],0.12,0.42,DK,6,0.7);MARCHE.seats.push([p[0],p[1],ry+(v<0?0:PI),r()]);}
      /* what is on them */for(let k=0;k<3;k++){const p=W(s-0.7+k*0.62+r()*0.2,q-0.1+r()*0.25),y=g+0.775;if(r()<0.55){K.cyl(p[0],y,p[1],0.042,0.15,o.beer?0xe0a030:0xf0ead8,8,1.12);if(o.beer)K.cyl(p[0],y+0.15,p[1],0.047,0.03,0xfffbf0,8);}else{K.cyl(p[0],y,p[1],0.12,0.02,0xf4f2ea,12);K.ball(p[0],y+0.04,p[1],0.055,[0xd86a3a,0x8fb04a,0xe8c25a][k],0,0.6);}}}}
  /* the wooden bar */if(o.bar>=0){const s=(o.bar+0.5)*st,q=d-0.9,g=G(s,q);box(s,q,g+0.55,2.6,1.1,0.7,WD);box(s,q,g+1.13,2.8,0.07,0.86,WD2);for(let k=0;k<7;k++)box(s-1.14+k*0.38,q+0.36,g+0.55,0.03,1.02,0.02,WD2);for(let k=0;k<4;k++){const p=W(s-0.6+k*0.28,q-0.1);K.cyl(p[0],g+1.16,p[1],0.03,0.3,0xd8b04a,8);K.box(p[0],g+1.52,p[1],0.05,0.14,0.05,[0xc8412e,0x2f6f4a,0xe0a030,0x24407e][k]);}const p=W(s+0.95,q);K.cyl(p[0],g+1.16,p[1],0.16,0.24,DK,10);const c=W(s,q);addObb(c[0],c[1],1.4,0.45,ry,g+1.2);}
  /* two barrels at an end, and the big black planters along the front */for(let k=0;k<2;k++){const p=W(L+0.55,d-0.7-k*0.95),g=ha(p[0],p[1]);K.geo(new THREE.LatheGeometry([[0.28,0],[0.35,0.25],[0.37,0.45],[0.35,0.65],[0.28,0.9],[0,0.9]].map(v=>new THREE.Vector2(...v)),12).toNonIndexed(),at(p[0],g,p[1]),WD2);for(const y of [0.2,0.7])K.cyl(p[0],g+y,p[1],0.365,0.05,DK,12);addObb(p[0],p[1],0.33,0.33,0,g+0.9);}
  for(const [s,q] of o.pots){const p=W(s,q),g=ha(p[0],p[1]);pot(K,p[0],g,p[1],r);addObb(p[0],p[1],0.42,0.42,ry,g+0.85);}
  K.M=M0;}
/* a tapered black tub: tall broad leaves in the middle, bright flowers spilling round the rim */
function pot(K,x,g,z,r){K.geo(new THREE.CylinderGeometry(0.62,0.46,0.82,4).toNonIndexed(),at(x,g+0.41,z,RY+PI/4),DK);K.geo(new THREE.CylinderGeometry(0.56,0.56,0.04,4).toNonIndexed(),at(x,g+0.8,z,RY+PI/4),0x4a3524);
  MARCHE.pots.push([x,g,z]);void r;}
const rnd=n=>{let sd=n;return()=>(sd=(sd*16807)%2147483647)/2147483647;};
function plants(K){const r=rnd(99);for(const [x,g,z] of MARCHE.pots){for(let i=0;i<13;i++){const a=i*2.4,t=0.25+r()*0.35,l=0.7+r()*0.6,s=Math.sin(a),c=Math.cos(a),b=[x+s*0.08,g+0.8,z+c*0.08],m=[x+s*t*0.5,g+0.8+l*0.65,z+c*t*0.5],e=[x+s*t*1.25,g+0.8+l,z+c*t*1.25],w=0.14;K.quad(b,[m[0]+c*w,m[1],m[2]-s*w],e,[m[0]-c*w,m[1],m[2]+s*w],i%2?LEAF:LEAF2);}
  for(let i=0;i<54;i++){const a=i/54*TAU*2+r()*0.2,q=0.24+r()*0.22,y=g+0.80+r()*0.16;K.geo(new THREE.IcosahedronGeometry(1,0),at(x+Math.sin(a)*q,y,z+Math.cos(a)*q,a,r(),0,0.035+r()*0.035,0.03+r()*0.02,0.035+r()*0.035),i%3===0?LEAF2:[0xc23f86,0x7448b4,0xe6e2d4,0xc23f86][i%4]);}}}
/* in the snow months the tubs hold small lit firs */
function firs(K){for(const [x,g,z] of MARCHE.pots){for(let k=0;k<4;k++)K.geo(new THREE.ConeGeometry(0.52-k*0.11,0.62,9).toNonIndexed(),at(x,g+1.1+k*0.34,z,k),k%2?0x2d5a37:0x264d30);for(let i=0;i<22;i++){const t=i/22,a=i*2.1,q=0.50*(1-t)+0.03;K.ball(x+Math.sin(a)*q,g+0.95+t*1.35,z+Math.cos(a)*q,0.028,0xffdf9a,[0,0,1.2]);}}}
export function buildMarche(ha){if(MARCHE.built)return 'marché already there';MARCHE.built=true;const g=ha(F[0]+N[0]*2.5,F[1]+N[1]*2.5),K=new Kit(),B=new THREE.Matrix4().compose(new THREE.Vector3(F[0],g,F[1]),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,RY,0)),new THREE.Vector3(1,1,1));
  K.M=B;portico(K,g);dome(K,g);
  /* the west wing's navy terrace, the east wing's light blue one (July 2024) */
  terrace(K,ha,[375.9,-448.6],[371.2,-434.2],4.4,NV,NV2,{seed:77,bar:1,beer:false,stripe:false,pots:[[2.2,5.2],[13.4,5.2]]});
  terrace(K,ha,[396.4,-511.2],[391.6,-497.2],4.4,LB,LB2,{seed:4242,bar:3,beer:true,stripe:true,pots:[[1.6,5.2],[12.8,5.2]]});
  const r=rnd(99);K.M=null;for(const x of [-11.2,11.2]){const p=wx(x,4.4),y=ha(p[0],p[1]);pot(K,p[0],y,p[1],r);addObb(p[0],p[1],0.42,0.42,RY,y+0.85);}
  const M=K.build('marche');MARCHE.M=M.all;for(const m of M.all){scene.add(m);m.updateMatrixWorld(true);}
  const P=new Kit(),W=new Kit();plants(P);firs(W);MARCHE.plants=P.build('marchePlants').all;MARCHE.firs=W.build('marcheFirs').all;for(const m of [...MARCHE.plants,...MARCHE.firs]){scene.add(m);m.updateMatrixWorld(true);}updateMarche(0,1e9,true);return 'Marché Bonsecours: portico, dome, two terraces';}

/* the tubs' plants: by the season, and only near enough to see them */
let was='';export function updateMarche(snow,d2,first){const k=snow>0.25?2:1,n=!first&&d2<14400,q=n?k:0;if(q===was)return;was=q;for(const m of MARCHE.plants)m.visible=q===1;for(const m of MARCHE.firs)m.visible=q===2;}
