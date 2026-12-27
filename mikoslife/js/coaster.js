// ============================================================================
//  MIKO - La Comète, the roller coaster round the circus (2026-12-25, the owner: "around the circuis too add a roller coaster with a loop and an
//  LED light that follows the entire roller coaster fast").
//  One closed track of about half a kilometre: the station stands over the path in front of the big top; a chain lift climbs along the south of the
//  tent to 19 m; the drop runs out past the round-up, north between the small tent and the concert, then the loop, which stands between the concert's
//  crowd and the VIP deck and keeps them apart; round behind the deck, three hills along the river, and home over the path.
//  The run is worked out, not animated: the train's speed at every point comes from its height (what it lost going down, less a little for the
//  wheels and the air), and the track leans by the force of each bend, so nobody is thrown sideways. Two trains, half a lap apart.
//  The light: every rail carries a strip, and three bright heads race along it at about 75 m a second with a tail behind them. Where a head passes a
//  leg, it runs down the leg too (the legs' strips carry the place where they meet the rail).
//  carnival.js puts it among CARNI.rides, so carnplay.js boards Miko like on any other ride (front seat, free head).
// ============================================================================
import {TRACK,LOOPX,STATION} from './fairplan.js';
import {penD} from './ridepens.js';
import {THREE,PI,TAU,clamp,lerp,scene,camera} from './core.js';
import {Kit,sign,F_,at,FU,BOX_,CYL_,SPH_,TOR_} from './fairkit.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),G=9.81,M4=THREE.Matrix4;
export const CO={L:0,n:0,ds:0.5,P:null,T:null,U:null,s0:0,v:null,tab:null,T_run:0,PER:0,clk:0,hop:-1};
const LIFT=19.2,STY=4.0;/* the crest; the rails' height at the station (over the path) */
/* the loop: a teardrop. How tightly it turns goes from 10.6 m at the foot to 4.7 m at the top; it slides 2.6 m sideways on the way round */
function loopPts(){const L=[];let x=0,y=0,th=0;const d=0.25;while(th<TAU-1e-6){const k=1/(10.6-5.9*Math.pow(Math.sin(th/2),1.5));const dth=Math.min(d*k,TAU-th);L.push([x,y,th/TAU]);x+=Math.cos(th+dth/2)*d;y+=Math.sin(th+dth/2)*d;th+=dth;}L.push([x,y,1]);return L;}
export function plan(g0){const LP=loopPts(),dx=LP[LP.length-1][0],LX=LOOPX-dx/2,LZ0=-323.6,LZ1=-321.0,LY=2.3;const Y=h=>g0+h;
  const C=TRACK(LX,dx,LY,LZ0,LZ1,STY,LIFT).map(p=>V(p[0],Y(p[1]),p[2]));
  const cv=new THREE.CatmullRomCurve3(C,false,'centripetal'),D=[];for(const q of LP)D.push(V(LX+q[0],Y(LY)+q[1],lerp(LZ0,LZ1,q[2]*q[2]*(3-2*q[2]))));const nl=D.length;const A=cv.getPoints(2600);for(let i=1;i<A.length-1;i++)D.push(A[i]);
  /* even steps */
  let L=0;const acc=[0];for(let i=1;i<=D.length;i++){L+=D[i%D.length].distanceTo(D[i-1]);acc.push(L);}const n=Math.round(L/0.5),ds=L/n;let P=[],j=0;for(let i=0;i<n;i++){const s=i*ds;while(acc[j+1]<s)j++;P.push(D[j].clone().lerp(D[(j+1)%D.length],(s-acc[j])/Math.max(1e-6,acc[j+1]-acc[j])));}
  for(let r=0;r<6;r++){const Q=P.map((p,i)=>p.clone().multiplyScalar(0.5).addScaledVector(P[(i+n-1)%n],0.25).addScaledVector(P[(i+1)%n],0.25));P=Q;}
  const loopEnd=Math.round(acc[nl-1]/ds);const T=P.map((p,i)=>P[(i+1)%n].clone().sub(P[(i+n-1)%n]).normalize());
  /* where the train stands, where the chain lets go */
  let s0=0,sc=0;{let b=1e9,h=-1e9;for(let i=0;i<n;i++){const d=Math.abs(P[i].x-STATION.x-6.7)+(Math.abs(P[i].z-STATION.z)>1?99:0);if(d<b){b=d;s0=i;}if(P[i].y>h){h=P[i].y;sc=i;}}}
  /* the run: a clock against the place, and the speed at each place */
  const vv=new Float32Array(n),tab=[];let s=s0*ds,v=0,t=0,dist=0;const dt=1/60,H=k=>P[((k%n)+n)%n].y;const TY=q=>{const k=Math.floor(q/ds);return T[((k%n)+n)%n].y;};
  while(dist<L&&t<140){const k=Math.floor(s/ds),left=L-dist,toC=(sc-s0+n)%n*ds-dist;let a=-G*TY(s)-0.0021*v*v-0.10;if(toC>-1){const want=toC>58?4.2:3.6;a=(want-v)*1.4;if(v<0.3)a=1.2;}else if(left<34){const want=Math.sqrt(Math.max(0.05,2*2.6*Math.max(0,left-0.3)))*0.80+0.25;a=v>want?Math.max(-7,(want-v)*4):Math.max(a,(want-v)*2);}else if(v<5.2)a=Math.max(a,(5.2-v)*2);
    v=Math.max(0.05,v+a*dt);s+=v*dt;dist+=v*dt;if(Math.floor(t*30)!==Math.floor((t-dt)*30)||t===0)tab.push(dist);t+=dt;vv[((k%n)+n)%n]=v;}
  for(let i=1;i<n;i++)if(!vv[(s0+i)%n])vv[(s0+i)%n]=vv[(s0+i-1)%n];
  /* the lean: the seat's up is against the force one feels. In the loop the whole of it, elsewhere only its sideways part */
  let U=[];for(let i=0;i<n;i++){const a=T[(i+3)%n],b=T[(i+n-3)%n],kv=a.clone().sub(b).multiplyScalar(1/(6*ds)),v2=vv[i]*vv[i];const inL=i<=loopEnd+0?1:0;let e=clamp(Math.min(i+14,loopEnd+14-i)/14,0,1);if(i>n-14)e=clamp((i-(n-14))/14,0,1);const w=inL||i>n-14?e:0;const up=V(0,1,0),tt=T[i],fl=kv.multiplyScalar(v2);const vert=up.clone().addScaledVector(tt,-tt.y).normalize();const side=V().crossVectors(tt,vert).normalize();const f=vert.clone().multiplyScalar(G+w*fl.dot(vert)-w*0).addScaledVector(side,fl.dot(side)*0.92);
      if(w>0){const g=V(0,G,0).add(fl);g.addScaledVector(tt,-g.dot(tt));f.lerp(g,w);}U.push(f.normalize());}
  for(let r=0;r<14;r++)U=U.map((u,i)=>u.clone().multiplyScalar(2).add(U[(i+1)%n]).add(U[(i+n-1)%n]).normalize());
  for(let i=0;i<n;i++){U[i].addScaledVector(T[i],-U[i].dot(T[i])).normalize();}
  Object.assign(CO,{L,n,ds,P,T,U,s0:s0*ds,v:vv,tab,T_run:t,loopEnd,PER:Math.max(t+14,(t+14)),g0,vmax:Math.max(...vv),LX,ldx:dx});return CO;}
const _p=new THREE.Vector3(),_t=new THREE.Vector3(),_u=new THREE.Vector3(),_x=new THREE.Vector3(),_z=new THREE.Vector3();
/* the frame at a place s along the track: x to the rider's left, y up from the rails, z the way it goes */
export function frameAt(s,out){const n=CO.n,f=((s/CO.ds)%n+n)%n,i=Math.floor(f),k=f-i,j=(i+1)%n;_p.lerpVectors(CO.P[i],CO.P[j],k);_t.lerpVectors(CO.T[i],CO.T[j],k).normalize();_u.lerpVectors(CO.U[i],CO.U[j],k);_u.addScaledVector(_t,-_u.dot(_t)).normalize();_x.crossVectors(_u,_t).normalize();return out.makeBasis(_x,_u,_t).setPosition(_p);}
/* how far a train has gone t seconds after it left */
const gone=t=>{const f=clamp(t*30,0,CO.tab.length-1.001),i=Math.floor(f);return lerp(CO.tab[i],CO.tab[i+1],f-i);};
const CARS=6,GAP=2.16,NT=2;
const st={m:null,cars:null,nose:null,R:null};
/* ---------------------------------------------------------------- what is built */
export function buildCoaster({CARNI,sol,heightAt,solidAt}){const g0=heightAt(STATION.x,STATION.z);plan(g0);const n=CO.n,ds=CO.ds,K=new Kit(),P=CO.P;
  const RAIL=0xf4f0ff,SPINE=0x5a2ad0,TIE=0xff4fa0,LEG=0xf2ecff;const sN=i=>i/n;
  const F=[];for(let i=0;i<=n;i++)F.push(frameAt(i*ds,new M4()));const pt=(i,x,y)=>{const e=F[i].elements;return [e[12]+e[0]*x+e[4]*y,e[13]+e[1]*x+e[5]*y,e[14]+e[2]*x+e[6]*y];};
  const tube=(x,y,r,m,col)=>{let A=null;for(let i=0;i<=n;i++){const R=[];for(let k=0;k<m;k++){const a=k/m*TAU+PI/m;R.push(pt(i,x+Math.cos(a)*r,y+Math.sin(a)*r));}if(A)for(let k=0;k<m;k++){const q=(k+1)%m;K.quad(A[k],A[q],R[q],R[k],col);}A=R;}};
  tube(0,-0.52,0.17,6,SPINE);tube(-0.52,-0.05,0.05,4,RAIL);tube(0.52,-0.05,0.05,4,RAIL);
  for(let i=0;i<n;i+=2){const a=pt(i,-0.52,-0.08),b=pt(i,0.52,-0.08),c=pt(i,0,-0.42);const e=F[i].elements,h=0.045;const d=[e[8]*h,e[9]*h,e[10]*h],o=(p,s)=>[p[0]+d[0]*s,p[1]+d[1]*s,p[2]+d[2]*s];for(const [p,q] of [[a,c],[c,b]]){K.quad(o(p,-1),o(p,1),o(q,1),o(q,-1),TIE);const p2=[p[0]+e[4]*-0.07,p[1]+e[5]*-0.07,p[2]+e[6]*-0.07],q2=[q[0]+e[4]*-0.07,q[1]+e[5]*-0.07,q[2]+e[6]*-0.07];K.quad(o(p,-1),o(q,-1),q2,p2,TIE);}}
  /* the strips: outside both rails, and under the spine */
  const HUE=s=>{const c=new THREE.Color();c.setHSL((0.86+s*1.6)%1,1,0.60);return c;};
  for(let i=0;i<n;i++){const s=sN(i),s1=sN(i+1),c=HUE(s);const Q=(x0,y0,x1,y1)=>K.quad(pt(i,x0,y0),pt(i,x1,y1),pt(i+1,x1,y1),pt(i+1,x0,y0),c,[0,1,1.0],[s,s,s1,s1]);
    Q(-0.585,-0.13,-0.585,0.02);Q(0.585,-0.13,0.585,0.02);Q(-0.10,-0.70,0.10,-0.70);Q(-0.19,-0.60,-0.19,-0.44);Q(0.19,-0.60,0.19,-0.44);}
  /* the legs: a pair every nine metres, wide enough for whoever walks under them; three tall posts hold the loop */
  const LEGS=[];let last=-99;const le=CO.loopEnd;for(let i=le+6;i<n-4;i++){if((i-last)*ds<9.2)continue;const p=P[i],h=p.y-heightAt(p.x,p.z);const e=F[i].elements,up=e[5];if(up<0.5)continue;const sx=e[0],sz=e[2],l=Math.hypot(sx,sz)||1,rx=sx/l,rz=sz/l;let ok=null;
      for(const w of [h>9?2.6+h*0.10:1.5+h*0.16,3.4,4.2,2.2]){const A=[p.x+rx*w,p.z+rz*w],B=[p.x-rx*w,p.z-rz*w];const cl=([x,z])=>{const y=heightAt(x,z);return !solidAt(x,z,y+1.0,0.35)&&!solidAt(x,z,y+3.0,0.3)&&CARNI.wayAt(x,z)>0.25&&penD(x,z)>0.55&&y>g0-1.2;};if(cl(A)&&cl(B)){ok=[A,B];break;}}
      if(!ok){if((i-last)*ds>16&&penD(p.x,p.z)>0.55&&CARNI.wayAt(p.x,p.z)>0.4&&!solidAt(p.x,p.z,heightAt(p.x,p.z)+1,0.3))ok=[[p.x,p.z]];else continue;}
      last=i;const top=pt(i,0,-0.62);for(const [x,z] of ok){const y=heightAt(x,z);LEGS.push([x,y,z]);K.rod([x,y-0.3,z],top,0.13,LEG,8);K.cyl(x,y-0.05,z,0.34,0.22,0x3a3448,10,0.8);sol(x,z,0.26,0.26,2.6);
        const s=sN(i),L=h,c=HUE(s);const dx=top[0]-x,dy=top[1]-y,dz=top[2]-z;const N=8;for(let q=0;q<N;q++){const a=q/N,b=(q+1)/N,o=0.15;const u=(k,w)=>[x+dx*k+rz*w-0,y+dy*k,z+dz*k-rx*w];for(const sd of [-1,1]){const O=(k,w)=>{const r=u(k,w);return [r[0]+rx*o*sd,r[1],r[2]+rz*o*sd];};K.quad(O(a,-0.03),O(a,0.03),O(b,0.03),O(b,-0.03),c,[0,1,0.9],[s-(1-a)*L/CO.L*0.8,s-(1-a)*L/CO.L*0.8,s-(1-b)*L/CO.L*0.8,s-(1-b)*L/CO.L*0.8]);}}}
      if(ok.length===2&&h>5){const m=0.52,A=ok[0],B=ok[1],ya=heightAt(...A),yb=heightAt(...B);K.rod([lerp(A[0],top[0],m),lerp(ya,top[1],m),lerp(A[1],top[2],m)],[lerp(B[0],top[0],m),lerp(yb,top[1],m),lerp(B[1],top[2],m)],0.06,LEG,6);}}
  {const x0=CO.LX,dx=CO.ldx;for(const sd of [-1,1]){/* the loop's two tall masts, one each side, braced to it at three heights */const x=x0+dx/2+sd*8.6,z=-322.3,y=heightAt(x,z);K.rod([x,y-0.3,z],[x-sd*2.2,y+13.2,z],0.17,LEG,8);K.cyl(x,y-0.05,z,0.42,0.24,0x3a3448,10,0.8);sol(x,z,0.3,0.3,3);
      for(const h of [5.2,8.6,11.8]){let b=0,bd=1e9;for(let i=4;i<le-4;i++){const q=P[i];if((q.x-(x0+dx/2))*sd<0)continue;const d=Math.abs(q.y-(y+h));if(d<bd){bd=d;b=i;}}const mx=x-sd*2.2*h/13.2;K.rod([mx,y+h,z],pt(b,0,-0.6),0.07,LEG,6);}
      for(let q=0;q<13;q++){const a=q/13,b=(q+1)/13,X=k=>x-sd*2.2*k+sd*0.19,s=0.03+0.02*sd;K.quad([X(a),y+13.2*a,z-0.04],[X(a),y+13.2*a,z+0.04],[X(b),y+13.2*b,z+0.04],[X(b),y+13.2*b,z-0.04],0xff5ac0,[a*13,2,1.0],[a*13,a*13,b*13,b*13]);}}}
  /* the fence round the low run, which also keeps the crowd and the deck apart: posts, two rails, a strip of light */
  for(const [z,xa,xb] of [[-318.6,727.6,751],[-326.0+0.9,729.6,751]]){for(let x=xa;x<xb;x+=2.34){const y=heightAt(x,z);K.box(x,y+0.55,z,0.07,1.1,0.07,0x2a2140);}const N=Math.round((xb-xa)/1.0);for(let i=0;i<N;i++){const a=lerp(xa,xb,i/N),b=lerp(xa,xb,(i+1)/N),ya=heightAt(a,z),yb=heightAt(b,z);K.rod([a,ya+1.08,z],[b,yb+1.08,z],0.03,0xe8e0ff,5);K.rod([a,ya+0.5,z],[b,yb+0.5,z],0.02,0xe8e0ff,4);K.quad([a,ya+0.92,z+0.03],[b,yb+0.92,z+0.03],[b,yb+0.99,z+0.03],[a,ya+0.99,z+0.03],0x3ad8ff,[0,4,1],[a,b,b,a]);}sol((xa+xb)/2,z,(xb-xa)/2,0.08,1.12);}
  station(K,heightAt,sol,g0);
  const M=K.build('comete');M.all.forEach(m=>scene.add(m));st.m=M;
  car();
  /* among the rides */
  const base=new M4().makeTranslation(STATION.x,g0,STATION.z);
  const R={id:'coaster',name:'La Comète',x:STATION.x,y:g0,z:STATION.z,yaw:0,r:9,h:8,base,p:[],door:[STATION.x+15.6,STATION.z+3.9],seats:CARS*2*NT,dur:CO.T_run,loadT:10,state:'load',t:0,w:0,ph:0,miko:-1,calm:0,cyc:0,ride:true,mk:0,
    fn:{clip:'sit',rider:(R,i,out)=>{const tr=i<CARS*2?0:1,k=i%(CARS*2),c=k>>1;const m=frameAt(st.s[tr]-c*GAP,out);return m.multiply(_a.makeTranslation(k&1?-0.33:0.33,0.62,-0.28));}},
    seatMatrix(i,out=new M4()){const tr=i<CARS*2?0:1,k=i%(CARS*2),c=k>>1;frameAt(st.s[tr]-c*GAP,out);return out.multiply(_a.makeTranslation(k&1?-0.33:0.33,1.42,-0.10)).multiply(RP);},
    call(i){R.state='load';R.w=0;R.miko=i;R.mk=i<CARS*2?0:1;R.called=0.001;R.cw=0;return true;},leave(){R.miko=-1;R.called=0;},
    tick(dt){/* the lap: in at 0, off after ten seconds, round, and in again. The second train runs half a lap behind */
      const per=CO.T_run+10+4,LD=10;if(R.called){R.called+=dt;if(R.called>0.44&&!R.cw){R.cw=1;R.clk=(LD-2.6)-R.mk*per/2+per;}/* (she boards behind a dip to black: that is when the trains change places) */}R.clk=((R.clk??0)+dt)%per;let w=0;
      for(let k=0;k<NT;k++){const c=(R.clk+k*per/2)%per,run=c-LD;const d=run<=0?0:gone(Math.min(run,CO.T_run));st.s[k]=CO.s0+d;if(k===R.mk){const v=run>0&&run<CO.T_run?CO.v[Math.floor(((st.s[k]/CO.ds)%CO.n+CO.n)%CO.n)]:0;w=v;R.run=d;R.state=run>0&&run<CO.T_run?'run':'load';R.t=run>0?run:c;}}
      if(R.called&&!R.cw){R.state='load';w=0;}/* (not before the trains have changed places) */R.w=w/CO.vmax;R.v=w;},
    camD(){const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z;let b=1e9;for(let k=0;k<NT;k++){const p=CO.P[Math.floor(((st.s[k]/CO.ds)%CO.n+CO.n)%CO.n)];b=Math.min(b,Math.hypot(p.x-cx,p.y-cy,p.z-cz));}return b;}};
  st.s=[CO.s0,CO.s0+30];st.R=R;CARNI.rides.push(R);CARNI.coaster=CO;return R;}
const _a=new M4(),RP=new M4().makeRotationY(PI);
/* ---------------------------------------------------------------- the station: a deck on columns over the path, steps up its west side, a striped roof, the name in lights facing the way in and the big top */
/* (it is drawn along z as it first stood, and turned a quarter: the train goes east, the steps go down north to the walk) */
function station(K,heightAt,sol0,g0){const x0=607.5,za=-314,zb=-296.4,fy=g0+STY-0.42,W=2.9;const mp=(x,z)=>[STATION.x+(z+305.2),STATION.z-(x-607.5)],Y=(x,z)=>heightAt(...mp(x,z)),sol=(x,z,hx,hz,t)=>{const [a,b]=mp(x,z);sol0(a,b,hz,hx,t);};K.M=new M4().makeTranslation(STATION.x,0,STATION.z).multiply(new M4().makeRotationY(PI/2)).multiply(new M4().makeTranslation(-607.5,0,305.2));
  sign('comete',900,170,{bg:'#120a2a',edge:'#ffd24a',glow:true,t:[['LA COMÈTE',F_.jo,'#ffe9a0',0.5,0.56,0.74,0.9]],draw:(g,w,h)=>{g.fillStyle='#ff5ac0';for(let i=0;i<40;i++){g.globalAlpha=0.25+Math.random()*0.5;g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*3,2+Math.random()*3);}g.globalAlpha=1;}});
  for(const s of [-1,1]){const x=x0+s*(W/2+0.62);K.box(x,fy-0.09,(za+zb)/2,W-1.2,0.18,zb-za,0x7a4a34);K.box(x,fy-0.24,(za+zb)/2,W-1.1,0.12,zb-za+0.1,0x2a1a50);K.quad([x+s*0.9,fy-0.2,za],[x+s*0.9,fy-0.2,zb],[x+s*0.9,fy-0.08,zb],[x+s*0.9,fy-0.08,za],0xffc24a,[0,2,1.1],[za,zb,zb,za]);
    for(let z=za+0.6;z<=zb;z+=4.1){const y=Y(x+s*0.7,z);K.cyl(x+s*0.7,y-0.2,z,0.13,fy-y+0.1,0xf2ecff,10);K.cyl(x+s*0.7,fy,z,0.08,3.4,0xf2ecff,8);sol(x+s*0.7,z,0.2,0.2,2.6);for(let k=0;k<7;k++)K.box(x+s*0.7,y+0.4+k*0.42,z,0.30,0.05,0.30,0xffc24a,0,0,0,[k*1.0+z,2,0.9]);}
    /* railing outside */for(let z=za;z<zb-0.1;z+=1.1){if(s<0&&z>zb-2.6)continue;K.box(x+s*0.86,fy+0.5,z,0.04,1.0,0.04,0xe8e0ff);}K.box(x+s*0.86,fy+1.0,(za+zb)/2-(s<0?1.2:0),0.06,0.06,zb-za-(s<0?2.4:0),0xffd24a);}
  /* the roof: striped, a shallow arch, bulbs along both eaves */
  const ry=fy+3.4,NS=16;for(let i=0;i<NS;i++){const a=lerp(za-0.6,zb+0.6,i/NS),b=lerp(za-0.6,zb+0.6,(i+1)/NS),c=i%2?0xf6f0ff:0xe0307a;let A=null;for(let k=0;k<=8;k++){const u=k/8*2-1,X=x0+u*(W+0.55),h=ry+1.15*(1-u*u);const q=[[X,h,a],[X,h,b]];if(A)K.quad(A[0],q[0],q[1],A[1],c);A=q;}for(const s of [-1,1])K.tri([x0+s*(W+0.55),ry,a],[x0+s*(W+0.55),ry,b],[x0+s*(W+0.55),ry-0.34,(a+b)/2],c);}
  for(const s of [-1,1]){for(let z=za-0.5;z<=zb+0.5;z+=0.42)K.ball(x0+s*(W+0.6),ry+0.03,z,0.05,0xffd890,[z,2,1.6]);}
  for(const [z,ryw] of [[zb+0.75,0],[za-0.75,PI]]){K.words('comete',at(x0,ry+0.95,z,ryw,0,0,5.6,1.06,1));K.box(x0,ry+0.95,z-Math.cos(ryw)*0.05,5.75,1.2,0.06,0x2a1a50);for(let i=0;i<=26;i++)for(const e of [-1,1])K.ball(x0-2.86+i*0.22,ry+0.95+e*0.6,z,0.045,0xffe0a0,[i*0.7+e,2,1.6]);
    /* a comet over the name: a star with a long tail */const c=Math.cos(ryw);K.geo(SPH_(),at(x0+2.1*c,ry+2.0,z,0,0,0,0.30,0.30,0.12),0xfff6c0,[0,6,1.8]);for(let i=0;i<9;i++){const L=3.2-i*0.22,a=0.10+(i-4)*0.045;K.quad([x0+2.0*c,ry+2.0+(i-4)*0.05,z],[x0+2.0*c,ry+2.05+(i-4)*0.05,z],[x0+(2.0-L)*c,ry+2.02+(i-4)*0.12-a,z],[x0+(2.0-L)*c,ry+2.0+(i-4)*0.12-a,z],[0xff5ac0,0xffc24a,0x3ad8ff][i%3],[0,4,1.4],[0,0,-L*3,-L*3]);}}
  /* the steps, up the west side from the south */
  const sx=x0-(W/2+0.62)-0.95+0.3,N=20,z1=zb-2.5,run=0.29;const zE=z1+N*run;const yb=Y(sx,zE);for(let i=0;i<N;i++){const y=lerp(yb,fy,(i+1)/N),z=zE-(i+0.5)*run;K.box(sx-0.35,y-0.06,z,1.5,0.12,run+0.02,0x7a4a34);if(i%2===0)K.box(sx-0.35,y-0.09,z+run/2+0.005,1.5,0.035,0.012,0xffd24a,0,0,0,[i,2,1.1]);}
  for(const s of [-1,1]){const x=sx-0.35+s*0.78;K.rod([x,yb+0.95,zE],[x,fy+0.98,z1],0.03,0xffd24a,6);K.rod([x,yb-0.1,zE],[x,fy-0.2,z1],0.09,0x2a1a50,5);for(let i=0;i<=5;i++){const k=i/5;K.box(x,lerp(yb,fy,k)+0.5,lerp(zE,z1,k),0.04,0.95,0.04,0xe8e0ff);}}
  sol(sx-0.35,(zE+z1)/2-0.6,0.8,(zE-z1)/2-0.6,1.6);
  /* a small gate at the foot, the height board: a dog in a bow tie */
  for(const s of [-1,1])K.cyl(sx-0.35+s*0.95,yb-0.1,zE+0.5,0.07,2.7,0xf2ecff,8);K.box(sx-0.35,yb+2.55,zE+0.5,2.2,0.42,0.08,0x2a1a50);sign('cin',300,56,{bg:'#2a1a50',glow:true,t:[['ENTRÉE',F_.jo,'#8af0ff',0.5,0.56,0.7]]});K.words('cin',at(sx-0.35,yb+2.55,zE+0.55,0,0,0,2.0,0.37,1));}
/* ---------------------------------------------------------------- one car: a shell like a shooting star's, two seats, a bar over the knees, light under it; the first one has a nose */
function car(){const K=new Kit(),R=[];const prof=(w,h,lo)=>{const L=[];for(let i=0;i<=14;i++){const a=PI*(i/14);const c=Math.cos(a),s=Math.sin(a);L.push([Math.sign(c)*Math.pow(Math.abs(c),0.45)*w,h-(h-lo)*Math.pow(s,0.5)*1.0]);}return L;};
  for(const [z,w,h] of [[-0.96,0.62,1.02],[-0.80,0.70,1.10],[-0.40,0.72,0.98],[0.10,0.72,0.86],[0.55,0.70,0.86],[0.86,0.66,0.96],[0.98,0.60,0.98]])R.push(prof(w,h,0.12).map(p=>[p[0],p[1],z]));
  K.loft(R,(i,j)=>j<3||j>10?0xff3f9a:j<5||j>8?0x7a2ae0:0x2a1458,false);K.box(0,0.36,0,1.24,0.05,1.8,0x181028);
  for(const s of [-1,1]){K.box(s*0.33,0.56,-0.30,0.54,0.16,0.56,0x20183a);K.box(s*0.33,1.02,-0.62,0.52,0.86,0.16,0x20183a,0,-0.12);K.geo(SPH_(),at(s*0.33,1.42,-0.66,0,0,0,0.20,0.16,0.10),0xffd24a);K.rod([s*0.10,1.02,0.06],[s*0.56,1.02,0.06],0.035,0xffd24a,6);K.rod([s*0.33,1.02,0.06],[s*0.33,0.60,0.34],0.03,0xc8c0d8,6);
    for(const z of [-0.62,0.62]){K.geo(CYL_(12,1),at(s*0.52,0.08,z,0,0,PI/2,0.12,0.09,0.12),0x1a1a22);K.geo(CYL_(10,1),at(s*0.52,-0.16,z,0,0,PI/2,0.08,0.07,0.08),0x1a1a22);K.box(s*0.60,0.02,z,0.05,0.34,0.20,0xc8c0d8);}
    K.quad([s*0.735,0.52,-0.9],[s*0.745,0.52,0.9],[s*0.745,0.57,0.9],[s*0.735,0.57,-0.9],0x3ad8ff,[0,2,1.3],[0,1.8,1.8,0]);K.box(s*0.3,0.06,0,0.04,0.03,1.6,0xff5ac0,0,0,0,[0,3,1.4]);}
  K.box(0,0.62,0.92,1.1,0.30,0.05,0x3a1a80);const B=K.build('cometeCar',{inst:CARS*NT});
  const N=new Kit(),Q=[];for(const [z,k] of [[0.98,1],[1.25,0.92],[1.52,0.70],[1.72,0.40],[1.82,0.08]])Q.push(prof(0.60*k,0.40+0.44*k,0.40-0.22*k).map(p=>[p[0],p[1],z]));N.loft(Q,(i,j)=>j<3||j>10?0xffd24a:0xff3f9a,false);{const L=prof(0.60,0.84,0.18);for(let j=0;j+1<L.length;j++)N.tri([L[j][0],L[j][1],0.98],[L[j+1][0],L[j+1][1],0.98],[0,0.7,1.2],0xffd24a);}
  for(const s of [-1,1])N.geo(SPH_(),at(s*0.30,0.52,1.52,0,0,0,0.10,0.10,0.10),0xfff6d0,[0,0,2.0]);for(let i=0;i<5;i++){const a=i/5*TAU+PI/2,q=(b,r)=>[Math.cos(b)*r,0.60+Math.sin(b)*r*0.55,1.60-Math.sin(b)*r*0.80];N.tri([0,0.61,1.60],q(a-0.35,0.08),q(a,0.17),0xfff6c0,[0,6,1.6]);N.tri([0,0.61,1.60],q(a,0.17),q(a+0.35,0.08),0xfff6c0,[0,6,1.6]);}
  const Nm=N.build('cometeNose',{inst:NT});st.cars=B.all;st.nose=Nm.all;for(const m of [...B.all,...Nm.all]){m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);}}
const _f=new M4();
/* each frame, after the rides have moved (carnival.js): the cars on their places, and what is too far is not drawn */
export function coasterTick(vis){if(!st.m)return;const cx=camera.position.x,cz=camera.position.z,d=Math.max(0,Math.hypot(cx-clamp(cx,620,762),cz-clamp(cz,-346,-266)));const on=vis&&d<900;for(const m of st.m.all)m.visible=on&&(m!==st.m.sign||d<160);const cn=vis&&d<420;for(const m of st.cars)m.visible=cn;for(const m of st.nose)m.visible=cn;FU.uSp.value=75*3/CO.L;if(!cn)return;
  for(let k=0;k<NT;k++){for(let c=0;c<CARS;c++){frameAt(st.s[k]-c*GAP,_f);for(const m of st.cars)m.setMatrixAt(k*CARS+c,_f);if(!c)for(const m of st.nose)m.setMatrixAt(k,_f);}}for(const m of st.cars)m.instanceMatrix.needsUpdate=true;for(const m of st.nose)m.instanceMatrix.needsUpdate=true;}
