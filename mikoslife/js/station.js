// ============================================================================
//  MIKO - Gare Dalhousie's long walls (2026-12-25, the owner: "scan around and update everything that is low rez"). The old station by the Berri ramp had
//  no model of its own: from the park its arched windows were dark smears of the aerial photo. The hall's outline, height and its row of tall arches come
//  from the City's model and photo; the joinery, the door and the lettering are mine [Check].
// ============================================================================
import {scene,PI,camera} from './core.js';
import {Kit,sign,F_,at,fairLight} from './fairkit.js';
const A=[406.8,-756.9],B=[410.6,-815.2],YAW=Math.atan2(0.92136,0.38870),L=55.57,N=9,Y=5.0;
const STONE=0xa39d92,DARK=0x7f7a71,FRAME=0x23332c,GLASS=[0x1d2830,0x243039,0x1a242c],OAK=0x5a3a22;
export const STATION={M:[],fl:0};
export function buildStation(){const K=new Kit();let sd=1883;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  sign('gare_dalhousie',900,96,{bg:'#8f897e',edge:'#6d685f',t:[['GARE DALHOUSIE',F_.jo,'#2a2723',0.5,0.54,0.62,0.86]]});
  for(const [o,yaw,park] of [[A,YAW,1],[B,YAW+PI,0]]){K.M=at(o[0],Y,o[1],yaw);const st=L/N;
    for(let i=0;i<N;i++){const x=(i+0.5)*st,door=park&&i===4;bay(K,x,r,door);}
    for(let i=0;i<=N;i++){const x=Math.min(L-0.45,Math.max(0.45,i*st));K.box(x,5.9,0.10,0.86,12.4,0.20,DARK);K.box(x,0.35,0.16,1.05,1.3,0.32,STONE);K.box(x,12.0,0.14,1.05,0.34,0.28,STONE);}
    K.box(L/2,9.55,0.12,L,0.24,0.24,STONE);if(park){K.box(4.5*st,10.35,0.16,8.6,0.98,0.14,STONE);K.words('gare_dalhousie',at(4.5*st,10.35,0.24,0,0,0,8.3,0.84,1));}
    K.M=null;}
  for(const m of K.build('station').all){m.updateMatrix();scene.add(m);m.updateMatrixWorld(true);STATION.M.push(m);}return 'station';}
/* one tall arch: sill at 1.3 m, springing at 6.2 m, 1.55 m of round head; glass set back in a stone surround, bars in dark green */
function bay(K,x,r,door){const w=1.55,y0=door?0:1.3,ys=6.2,n=14,p=(R,a)=>[x+Math.cos(a)*R,ys+Math.sin(a)*R];
  const pane=(x0,y0_,x1,y1)=>{const lit=r()<0.34;K.quad([x0,y0_,0.05],[x1,y0_,0.05],[x1,y1,0.05],[x0,y1,0.05],lit?0xe8b878:GLASS[r()*3|0],lit?[r()*3,0,0.34]:null);};
  const yb=door?3.5:y0,rows=door?3:5;for(let c=0;c<4;c++)for(let q=0;q<rows;q++){const xa=x-w+c*w/2,ya=yb+(ys-yb)*q/rows;pane(xa,ya,xa+w/2,yb+(ys-yb)*(q+1)/rows);}
  for(let i=0;i<n;i++){const a=i*PI/n,b=(i+1)*PI/n,A1=p(w,a),B1=p(w,b);K.tri([x,ys,0.05],[A1[0],A1[1],0.05],[B1[0],B1[1],0.05],i>8?0xe8b878:GLASS[i%3],i>8?[i*0.3,0,0.3]:null);
    const a2=p(w+0.55,a),b2=p(w+0.55,b),c=i%2?STONE:0xb0aa9e,z=0.26;/* the voussoirs, front and underside */K.quad([A1[0],A1[1],z],[a2[0],a2[1],z],[b2[0],b2[1],z],[B1[0],B1[1],z],c);K.quad([A1[0],A1[1],0.03],[A1[0],A1[1],z],[B1[0],B1[1],z],[B1[0],B1[1],0.03],DARK);K.quad([a2[0],a2[1],z],[a2[0],a2[1],0.0],[b2[0],b2[1],0.0],[b2[0],b2[1],z],DARK);}
  K.box(x,ys+w+0.32,0.2,0.5,0.9,0.36,STONE);
  for(const s of [-1,1])for(let k=0;k<Math.ceil((ys-y0)/0.62);k++){const h=Math.min(0.6,ys-y0-k*0.62);if(h<0.1)break;const d=k%2?0.5:0.66;K.box(x+s*(w+d/2),y0+k*0.62+h/2,0.13,d,h,0.26,k%2?STONE:0xb0aa9e);}
  for(let c=0;c<=4;c++)K.box(x-w+c*w/2,(yb+ys)/2,0.09,c%4?0.07:0.12,ys-yb,0.08,FRAME);for(let q=0;q<=rows;q++)K.box(x,yb+(ys-yb)*q/rows,0.09,w*2,q===rows||!q?0.14:0.06,0.08,FRAME);
  for(let i=1;i<6;i++){const e=p(w,i*PI/6);K.rod([x,ys,0.09],[e[0],e[1],0.09],0.035,FRAME,5);}for(let i=0;i<10;i++){const a=p(w*0.45,i*PI/10),b=p(w*0.45,(i+1)*PI/10);K.rod([a[0],a[1],0.09],[b[0],b[1],0.09],0.03,FRAME,5);}
  if(!door){K.box(x,y0-0.14,0.2,w*2+1.3,0.28,0.4,STONE);return;}
  for(const s of [-1,1]){K.box(x+s*0.77,1.7,0.08,1.5,3.4,0.1,OAK);for(const [h,q] of [[0.75,1.0],[2.35,1.7]])K.box(x+s*0.77,h,0.15,1.05,q,0.05,0x6d4a2e);K.box(x+s*0.13,1.55,0.19,0.05,0.5,0.06,0xc8a050);}
  K.box(x,3.45,0.12,w*2,0.2,0.16,FRAME);K.box(x,-0.02,0.7,4.6,0.18,1.3,STONE);K.box(x,-0.16,1.2,5.4,0.18,2.2,DARK);
  for(const s of [-1,1]){K.rod([x+s*2.5,3.6,0.25],[x+s*2.5,3.6,0.7],0.03,0x1c1f22,6);K.ball(x+s*2.5,3.35,0.7,0.2,0xffe0ac,[0,0,1.6]);}}
export function updateStation(dt){if(!STATION.M.length||(STATION.fl-=dt)>0)return;STATION.fl=0.6;const d=Math.hypot(camera.position.x-409,camera.position.z+786);if(d<600)fairLight();for(const m of STATION.M)m.visible=d<460;}
