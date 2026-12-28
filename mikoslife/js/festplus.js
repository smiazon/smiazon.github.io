// ============================================================================
//  MIKO - the Saint-Paul festival, bigger (2026-12-25, the owner: "make it more detailed and full, more alive with activities. make the stage better and
//  bigger too. add a catwalk with an x stage with led strips on the edges, white for catwalk, red for x stage ... add roadies who wear black who change
//  there insturments and stuff and who sneak around to fix things. who are in between the barriers, add security too").
//  Everything new on the grounds: the thrust, the catwalk and the X, the arches of light over the roof, delay towers; the crew in black, the guards in
//  yellow; balls and crowd surfers over the crowd; the swings, the quiet dance dome, the painted wall, the stalls, the name in light bulbs, the glow garden.
//  Frame: the stage's own (festival.js): x across, z out to the crowd, 0 at the lip. festival.js calls buildPlus() once and updatePlus() each frame.
// ============================================================================
import {THREE,PI,TAU,clamp,lerp,scene,camera,uTime,S as GS} from './core.js';
import {Kit,sign,F_,at,fairLight} from './fairkit.js';
import {CTL} from './controls.js';
import * as PP from './people.js';
let C2D=null;import('./chars2d.js').then(m=>{C2D=m;}).catch(()=>{});
export const CAT={w:1.2,z0:1.9,zc:20.5,hw:0.9,L:3.9,off:1.25};/* (2026-12-25, the owner: "make the x stage smaller": 13 m from tip to tip became 8, its arms 1.8 m wide) */
export const FP={built:false,err:null,P:[],M:[],mv:[]};if(typeof window!=='undefined')window.__festplus=FP;
const R2=Math.SQRT1_2,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const rd=(x,z,hx,hz)=>Math.hypot(Math.max(Math.abs(x)-hx,0),Math.max(Math.abs(z)-hz,0));
/* how far a spot on the grounds is from the catwalk and the X (0 on them) */
export function catDist(x,z){const c=CAT,u=(x+z-c.zc)*R2,v=(x-z+c.zc)*R2;return Math.min(rd(x,z-(c.z0+c.zc)/2,c.w,(c.zc-c.z0)/2),rd(u,v,c.L,c.hw),rd(v,u,c.L,c.hw));}
/* the outline of catwalk and X, o metres out, from the stage's left round to its right */
export function catLine(o,z0=2.5){const c=CAT,h=c.hw+o,l=c.L+o,w=c.w+o,z=c.zc,n=h*Math.SQRT2,H=[[-w,z0],[-w,z-n-w],[-R2*(l-h),z-R2*(l+h)],[-R2*(l+h),z-R2*(l-h)],[-n,z],[-R2*(l+h),z+R2*(l-h)],[-R2*(l-h),z+R2*(l+h)],[0,z+n]];return H.concat(H.slice(0,-1).reverse().map(([a,b])=>[-a,b]));}
/* the ground the new things stand on: nobody from the crowd is put there */
const ACT=[[-11,84,7.2],[24.5,76,7.8],[-17.5,118,6.4],[33.5,61,3],[33.5,66.5,3],[33.5,72,3],[12,103,3.2],[6,103,3.2],[0,103,3.2],[18,103,3.2],[-15,60,1.6],[15,60,1.6]];
export const inAct=(x,z)=>ACT.some(([a,b,r])=>Math.hypot(x-a,z-b)<r);
const bulb=(K,x,y,z,r,c,led)=>{const g=bulb.g||(bulb.g=new THREE.OctahedronGeometry(1,0));K.geo(g,at(x,y,z,0,0,0,r,r,r),c,led);};
const DK=0x15161b,ST=0xa8adb6,PALS=[0xff3a8a,0xffd21a,0x3ad0ff,0x7a3aff,0x34e07a,0xff7a1a];
let C=null,ARCH=null;
const FONT={S:'01111 10000 10000 01110 00001 00001 11110',A:'01110 10001 10001 11111 10001 10001 10001',I:'111 010 010 010 010 010 111',N:'10001 11001 10101 10011 10001 10001 10001',T:'11111 00100 00100 00100 00100 00100 00100','-':'000 000 000 111 000 000 000',P:'11110 10001 10001 11110 10000 10000 10000',U:'10001 10001 10001 10001 10001 10001 01110',L:'10000 10000 10000 10000 10000 10000 11111'};
function put(M,o={}){for(const m of M.all){C.base.decompose(m.position,m.quaternion,m.scale);m.updateMatrix();scene.add(m);m.updateMatrixWorld(true);FP.M.push(m);if(o.far)m.userData.far=o.far;}return M;}
/* c: {base, Y0, DECK, gy(lx,lz), W, RY, obb, addLight, guitar} */
export function buildPlus(c){C=c;C.base=at(c.O[0],0,c.O[1],c.RY);const {Y0,DECK,gy,obb}=c,K=new Kit(),bar=(a,b,w,col,led)=>K.rod(a,b,w,col,4,led);
  // ---- the thrust: the stage pushed out in the middle, its edge in blue
  {const T=[[-5.3,-0.02],[-5.3,0.75],[-4.9,1.35],[-4.1,1.75],[-3.2,1.92],[3.2,1.92],[4.1,1.75],[4.9,1.35],[5.3,0.75],[5.3,-0.02]],y=DECK-0.004;
    for(let i=1;i+1<T.length;i++)K.tri([T[0][0],y,T[0][1]],[T[i][0],y,T[i][1]],[T[i+1][0],y,T[i+1][1]],0x1d1e24);
    for(let i=0;i+1<T.length;i++){const [ax,az]=T[i],[bx,bz]=T[i+1];K.quad([ax,Y0,az],[bx,Y0,bz],[bx,y,bz],[ax,y,az],DK);bar([ax,y,az],[bx,y,bz],0.055,0x3a8aff,[0,0,1.7]);bar([ax,y-0.55,az],[bx,y-0.55,bz],0.03,0x3a8aff,[(x)=>x*0.5,4,1.1]);}
    obb(0,0.95,5.1,0.95,DECK,Y0-1);}
  // ---- the catwalk, edged in white, and the X at its end, edged in red
  {const cz=(CAT.z0+CAT.zc)/2,L=CAT.zc-CAT.z0,ze=CAT.zc-CAT.hw*Math.SQRT2-CAT.w;K.box(0,Y0+0.79,cz,CAT.w*2,1.58,L,DK);K.box(0,DECK-0.02,cz,CAT.w*2,0.05,L,0x20222a);
    for(const s of [-1,1]){K.box(s*CAT.w,DECK+0.02,(CAT.z0+ze)/2,0.09,0.07,ze-CAT.z0,0xffffff,0,0,0,[0,0,1.9]);K.box(s*(CAT.w+0.02),DECK-0.45,(CAT.z0+ze)/2,0.04,0.05,ze-CAT.z0,0xdfeaff,0,0,0,[(x,y,z)=>-z*0.45,4,1.2]);
      for(let i=0;i<11;i++){const z=CAT.z0+0.9+i*1.45;K.box(s*(CAT.w-0.2),DECK+0.03,z,0.16,0.05,0.16,0x2a2c34);bulb(K,s*(CAT.w-0.2),DECK+0.07,z,0.05,0xffffff,[i*0.5,2,1.6]);K.box(s*CAT.w,Y0+0.8,z,0.03,1.5,0.03,0x2c2e36);}}
    for(let i=0;i<9;i++){const z=CAT.z0+1.4+i*1.75;for(const s of [-1,1])K.box(s*0.27,DECK+0.012,z,0.07,0.012,0.75,0xffffff,s*-0.8,0,0,[i*0.9,2,0.9]);}
    for(const s of [-1,1]){K.box(0,Y0+0.795,CAT.zc,CAT.hw*2,1.6,CAT.L*2,DK,s*PI/4);K.box(0,DECK+0.004+s*0.002,CAT.zc,CAT.hw*2-0.02,0.03,CAT.L*2-0.02,0x23242c,s*PI/4);obb(0,CAT.zc,CAT.hw,CAT.L,DECK,Y0-1,s*PI/4);
      for(const q of [-1,1])for(let i=0;i<3;i++){const r=1.55+i*0.75;K.box(s*q*r*R2,DECK+0.028,CAT.zc+q*r*R2,CAT.hw*1.2,0.012,0.06,0xff2a2a,s*PI/4,0,0,[-i*0.9,2,1.2]);}}
    const X=catLine(0,ze);X[0]=[-CAT.w,ze];X[X.length-1]=[CAT.w,ze];const X1=X.slice(1),lit=[[-CAT.w,ze]].concat(X1);for(let i=0;i+1<lit.length;i++){const [ax,az]=lit[i],[bx,bz]=lit[i+1];if(Math.hypot(bx-ax,bz-az)<0.05)continue;
      bar([ax,DECK+0.03,az],[bx,DECK+0.03,bz],0.065,0xff0a14,[0,0,1.15]);bar([ax*1.002,DECK-0.5,az],[bx*1.002,DECK-0.5,bz],0.035,0xff1020,[(x,y,z)=>(x-z)*0.4,4,1.0]);}
    K.geo(new THREE.TorusGeometry(0.72,0.03,6,40).toNonIndexed(),at(0,DECK+0.03,CAT.zc,0,PI/2),0xffffff,[0,6,1.5]);K.cyl(0,DECK+0.006,CAT.zc,0.7,0.02,0x30323c,32);obb(0,cz,CAT.w,L/2,DECK,Y0-1);
    for(const s of [-1,1])for(const q of [-1,1]){const r=CAT.L-0.25,x=s*r*R2,z=CAT.zc+q*r*R2;K.box(x,DECK+0.09,z,0.42,0.18,0.26,0x101116,Math.atan2(-s,-q)+PI,-0.35);}/* a wedge at the end of each arm */
    c.addLight(...at3(0,DECK+4,CAT.zc),0xffd8d0,7,13);c.addLight(...at3(0,DECK+3.6,9.5),0xeaf2ff,5,12);}
  // ---- upstage and the wings: stepped platforms edged in light, racks of guitars, the monitor desk
  for(const s of [-1,1]){for(let i=0;i<2;i++){const x=s*(5.6+i*1.55),h=0.45+i*0.4;K.box(x,DECK+h/2,-9.9,1.5,h,1.7,0x1a1b22);K.box(x,DECK+h+0.01,-9.03,1.5,0.05,0.05,0x5ac8ff,0,0,0,[i,3,1.6]);}K.box(s*8.8,DECK+0.55,-6.0,0.3,1.1,2.4,0x2a2016);}
  K.box(9.0,DECK+0.45,-8.7,0.9,0.9,1.7,0x1c1d24);K.box(8.85,DECK+0.95,-8.7,0.7,0.08,1.6,0x2c2e38,0,0,0.12);for(let i=0;i<22;i++)bulb(K,8.7+(i%2)*0.2,DECK+1.02+(i%2)*0.02,-9.4+Math.floor(i/2)*0.14,0.018,PALS[i%6],[i,7,1.4]);K.box(9.25,DECK+1.25,-8.7,0.05,0.4,0.7,0x9ad8ff,0,0,0,[0,0,0.8]);
  // ---- delay towers half way down the lot, a ribbon of light up each
  for(const x of [-15,15]){const g=gy(x,60),H=9.5;for(const a of [-0.45,0.45])for(const b of [-0.45,0.45])bar([x+a,g,60+b],[x+a,g+H,60+b],0.05,ST);for(let i=0;i<9;i++)for(const [a,b,e,f] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){const o=i%2;bar([x+(o?a:e)*0.45,g+i*H/9,60+(o?b:f)*0.45],[x+(o?e:a)*0.45,g+(i+1)*H/9,60+(o?f:b)*0.45],0.025,ST);}
    K.box(x,g+0.35,60,2.0,0.7,2.0,0x3a3c44);for(let i=0;i<6;i++)K.box(x,g+H-0.8-i*0.42,60.95+i*i*0.02,1.15,0.38,0.7,0x141519,0,-0.05-i*0.03);K.box(x,g+H/2,60.52,0.16,H-0.5,0.05,0xffffff,0,0,0,[(a,y)=>y*0.35,5,1.5]);K.box(x,g+H/2,59.48,0.16,H-0.5,0.05,0xffffff,0,0,0,[(a,y)=>y*0.35,5,1.5]);bulb(K,x,g+H+0.3,60,0.2,0xff3040,[0,6,2]);obb(x,60,1,1,g+H,g-1);}
  stalls(K);letters(K);garden(K);dome(K);wall(K);swings(K);put(K.build('festplus'));arches();crew();toys();FP.built=true;}
const at3=(x,y,z)=>{const [a,b]=C.W(x,z);return [a,y,b];};
/* three arches of light over the roof, in the song's own colours: one mesh, its own small shader */
function arches(){const P=[],A=[],I=[];const {Y0}=C,cy=Y0+2.0,z=-13.3;[[13.3,14.1],[14.9,15.5],[16.2,16.6]].forEach(([r0,r1],k)=>{const n=96,s=P.length/3;for(let i=0;i<=n;i++){const a=PI*(1.06-1.12*i/n);for(const r of [r0,r1]){P.push(Math.cos(a)*r,cy+Math.sin(a)*r,z+k*0.12);A.push(i/n,k,r===r0?0:1);}if(i<n){const j=s+i*2;I.push(j,j+2,j+1,j+1,j+2,j+3);}}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aA',new THREE.Float32BufferAttribute(A,3));g.setIndex(I);
  const v3=()=>({value:new THREE.Vector3(1,1,1)});ARCH=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{a:v3(),b:v3(),c:v3(),ph:{value:0},E:{value:0.5},kk:{value:0},fl:{value:0},m:{value:1}},
    vertexShader:'attribute vec3 aA;varying vec3 vA;void main(){vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 a,b,c;uniform float ph,E,kk,fl,m;varying vec3 vA;void main(){float u=abs(vA.x-.5)*2.,n=54.-vA.y*6.,cell=fract(vA.x*n),q=(floor(vA.x*n)+.5)/n;q=abs(q-.5)*2.;
      float led=smoothstep(.0,.12,cell)*smoothstep(1.,.88,cell);float run=fract(q*1.5+vA.y*.33-ph*.25);float w=pow(run,3.);vec3 col=vA.y<.5?a:vA.y<1.5?b:c;col=mix(col,mix(b,a,q),.35*sin(q*6.+ph*.4)+.35);
      vec3 o=col*(.10+.95*w*(.35+E*.65)+.35*kk*(1.-q*.4))*m+vec3(.05);o=mix(o,vec3(1.),fl*.8);gl_FragColor=vec4(o*(.25+.9*led),1.);}`}));
  ARCH.name='festArch';ARCH.raycast=()=>{};ARCH.userData.noTiny=true;C.base.decompose(ARCH.position,ARCH.quaternion,ARCH.scale);ARCH.updateMatrix();scene.add(ARCH);ARCH.updateMatrixWorld(true);FP.M.push(ARCH);
  const K=new Kit();for(let i=0;i<34;i++){const a0=PI*(1.06-1.12*i/34),a1=PI*(1.06-1.12*(i+1)/34);for(const r of [13.2,16.7])K.rod([Math.cos(a0)*r,Y0+2+Math.sin(a0)*r,-13.5],[Math.cos(a1)*r,Y0+2+Math.sin(a1)*r,-13.5],0.07,0x4a4d57,4);K.rod([Math.cos(a0)*(i%2?13.2:16.7),Y0+2+Math.sin(a0)*(i%2?13.2:16.7),-13.5],[Math.cos(a1)*(i%2?16.7:13.2),Y0+2+Math.sin(a1)*(i%2?16.7:13.2),-13.5],0.04,0x4a4d57,4);}put(K.build('festArchT'));}
/* three stalls on the walk to the toilets: glitter, shirts, bracelets */
function stalls(K){[[61,'fs_glit','BRILLANTS',0xff3a8a,0xffd6ec],[66.5,'fs_shirt','SOUVENIRS',0x3ad0ff,0xf4f0e8],[72,'fs_band','BRACELETS',0xffc21a,0xfff0c0]].forEach(([z,id,t,c1,c2],k)=>{const x=34,g=C.gy(x,z)-0.05;
    sign(id,430,96,{bg:'#14101e',edge:'#'+new THREE.Color(c1).getHexString(),glow:true,t:[[t,F_.fred,'#ffffff',0.5,0.54,0.62,0.9]]});K.box(x+0.9,g+1.3,z,0.1,2.6,3.6,c2);for(const s of [-1,1]){K.box(x,g+1.3,z+s*1.75,1.9,2.6,0.08,c2);K.box(x-1.3,g+1.35,z+s*1.75,0.08,2.7,0.08,0x3a3c44);}
    for(let i=0;i<8;i++)K.box(x-0.25,g+2.85-0.0,z-1.68+i*0.48,2.6,0.06,0.48,i%2?c1:0xffffff,0,0,0.16);K.box(x-0.95,g+0.5,z,0.6,1.0,3.3,c1);K.box(x-0.95,g+1.02,z,0.75,0.06,3.4,0xe8d2a8);K.box(x-1.58,g+3.0,z,0.12,0.8,3.5,DK);K.words(id,at(x-1.66,g+3.0,z,-PI/2,0,0,3.3,0.72,1));
    for(let i=0;i<9;i++)bulb(K,x-1.6,g+2.5,z-1.6+i*0.4,0.05,0xffe0a0,[i,2,1.6]);
    if(k===0)for(let i=0;i<14;i++)K.cyl(x-1.1+(i%2)*0.22,g+1.05,z-1.4+i*0.2,0.06,0.16,PALS[i%6],8);if(k===1)for(let i=0;i<8;i++){const y=g+(i<4?1.75:1.05),q=z-1.25+(i%4)*0.82;K.box(x+0.82,y+0.25,q,0.04,0.55,0.42,PALS[(i*5+1)%6]);K.box(x+0.82,y+0.42,q,0.04,0.18,0.66,PALS[(i*5+1)%6]);K.box(x+0.79,y+0.26,q,0.02,0.2,0.2,0xffffff);}
    if(k===2)for(let i=0;i<20;i++)K.geo(kr(),at(x-1.15+(i%4)*0.14,g+1.07,z-1.4+Math.floor(i/4)*0.6,0,PI/2),PALS[i%6],[i,5,1.2]);C.obb(x-0.1,z,1.2,1.8,g+2.6,g-1);});}
const kr=()=>kr.g||(kr.g=new THREE.TorusGeometry(0.055,0.016,5,10).toNonIndexed());
/* the name in light bulbs, 2.6 m high, looking down to the main gate */
function letters(K){const T='SAINT-PAUL',cs=0.36;let w=0;for(const ch of T)w+=(FONT[ch].split(' ')[0].length+1)*cs;let x=9-w/2,n=0;const z=103,g0=Math.min(C.gy(9-w/2,z),C.gy(9+w/2,z));for(const ch of T){const rows=FONT[ch].split(' '),m=rows[0].length,col=PALS[n%6];
    rows.forEach((r,j)=>{for(let i=0;i<m;i++)if(r[i]==='1'){const px=x+(i+0.5)*cs,py=g0+0.35+(6-j+0.5)*cs;K.box(px,py,z,cs+0.01,cs+0.01,0.34,0xf6f0e4);K.box(px,py,z-0.18,cs,cs,0.02,col);K.box(px,py,z+0.18,cs,cs,0.02,col);for(const s of [-1,1])bulb(K,px,py,z+s*0.24,0.085,0xfff0c8,[px*0.7+py*0.4,2,2.0]);}});
    x+=(m+1)*cs;n++;}K.box(9,g0+0.16,z,w+0.6,0.34,1.1,0x2a2c34);C.obb(9,z,w/2+0.2,0.5,g0+2.9,g0-1);}
/* the glow garden: tall flowers that breathe, by the Saint-Paul fence */
function garden(K){let sd=77;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let i=0;i<46;i++){const x=-21+r()*6.5,z=62.5+r()*13,g=C.gy(x,z),h=0.7+r()*1.5,c=PALS[Math.floor(r()*6)],ph=r()*6,lx=(r()-0.5)*0.3;K.rod([x,g,z],[x+lx,g+h,z],0.018,0x2f8a4a,4,[ph,6,0.5]);const n=5+Math.floor(r()*3);
    for(let k=0;k<n;k++){const a=k/n*TAU;K.geo(BX(),at(x+lx+Math.cos(a)*0.13,g+h+0.04,z+Math.sin(a)*0.13,-a,0,0.5,0.2,0.03,0.1),c,[ph,6,1.7]);}bulb(K,x+lx,g+h+0.05,z,0.07,0xfff4c0,[ph,6,2.2]);if(i%3===0)K.box(x+lx*0.5+0.1,g+h*0.45,z,0.24,0.02,0.09,0x3aa85a,ph,0,0.4,[ph,6,0.6]);}}
const BX=()=>BX.g||(BX.g=new THREE.BoxGeometry(1,1,1).toNonIndexed());
/* the quiet dance dome: struts of light, everyone in headphones, nothing to hear outside */
function dome(K){const [x,z]=[-11,84],g=C.gy(x,z),R=5.6,e=new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(R,2),0.1).attributes.position,q=(v)=>[x+v[0],g+v[1],z+v[2]];
  for(let i=0;i<e.count;i+=2){const a=[e.getX(i),e.getY(i),e.getZ(i)],b=[e.getX(i+1),e.getY(i+1),e.getZ(i+1)];if(a[1]<-0.4||b[1]<-0.4)continue;if(a[2]>3.4&&b[2]>3.4&&Math.abs(a[0])<2.2&&Math.abs(b[0])<2.2&&a[1]<2.6&&b[1]<2.6)continue;a[1]=Math.max(0,a[1]);b[1]=Math.max(0,b[1]);K.rod(q(a),q(b),0.035,0xffffff,4,[(X,Y)=>Y*0.8+X*0.2,5,0.85]);}
  K.cyl(x,g-0.04,z,R,0.09,0x16171f,40);for(let i=0;i<5;i++)for(let j=0;j<5;j++)if(Math.hypot(i-2,j-2)<2.6)K.box(x+(i-2)*1.7,g+0.06,z+(j-2)*1.7,1.55,0.02,1.55,PALS[(i*2+j)%6],0,0,0,[(i*3+j*5)%7,3,0.55]);
  K.box(x,g+0.55,z-3.9,2.4,1.1,0.8,0x20222c);K.box(x,g+0.6,z-3.48,2.2,0.8,0.03,0xff3a8a,0,0,0,[0,5,0.9]);K.ball(x,g+4.3,z,0.5,0xe8eef8,[(X,Y,Z)=>X*9+Y*7+Z*5,7,1.6]);K.rod([x,g+4.8,z],[x,g+5.6,z],0.02,ST);
  sign('fs_dome',430,84,{bg:'#14101e',edge:'#3ad0ff',glow:true,t:[['DISCO MUET',F_.fred,'#ffffff',0.5,0.54,0.6,0.9]]});K.box(x,g+3.25,z+5.0,3.4,0.75,0.1,DK);K.words('fs_dome',at(x,g+3.25,z+5.07,0,0,0,3.2,0.64,1));for(const s of [-1,1])K.rod([x+s*1.75,g,z+5.0],[x+s*1.75,g+3.6,z+5.0],0.05,ST);}
/* a wall anyone can paint: it really fills up, stroke by stroke, and is rolled white again when full */
let PW=null;function wall(K){const x=-19.6,z=118,g=C.gy(x+1.5,z);K.box(x-0.12,g+1.5,z,0.14,3.0,10.4,0x3a3c44);for(const s of [-1,0,1])K.rod([x-1.2,g,z+s*4.6],[x-0.15,g+2.6,z+s*4.6],0.05,ST);for(let i=0;i<16;i++)K.cyl(x+0.5+(i%3)*0.16,g,z-4.4+i*0.58,0.075,0.22,PALS[i%6],8);
  const c=document.createElement('canvas');c.width=1024;c.height=288;const cx=c.getContext('2d');cx.fillStyle='#f2efe6';cx.fillRect(0,0,1024,288);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;PW={cx,t,n:0,to:0,k:0,sd:31};for(let i=0;i<70;i++)stroke();
  const m=new THREE.Mesh(new THREE.PlaneGeometry(10.2,2.8),new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.35}));m.name='festPaint';m.raycast=()=>{};const p=at3(x-0.03,g+1.5,z);m.position.set(...p);m.rotation.y=C.RY+PI/2;scene.add(m);FP.M.push(m);C.obb(x-0.1,z,0.25,5.2,g+3,g-1);}
function stroke(){const p=PW,g=p.cx,r=()=>(p.sd=(p.sd*16807)%2147483647)/2147483647,x=r()*1024,y=30+r()*230,c='#'+new THREE.Color(PALS[Math.floor(r()*6)]).getHexString(),k=Math.floor(r()*5);g.strokeStyle=g.fillStyle=c;g.lineWidth=7+r()*13;g.lineCap='round';g.lineJoin='round';g.beginPath();
  if(k===0){g.arc(x,y,14+r()*44,0,TAU);g.stroke();}else if(k===1){for(let i=0;i<9;i++)g.lineTo(x+i*16,y+(i%2?22:-22));g.stroke();}else if(k===2){for(let i=0;i<=40;i++){const a=i/40*TAU*2.4,q=4+i*1.3;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.stroke();}
  else if(k===3){const s=16+r()*30;for(let i=0;i<6;i++){const a=i/6*TAU;g.beginPath();g.ellipse(x+Math.cos(a)*s*0.7,y+Math.sin(a)*s*0.7,s*0.55,s*0.34,a,0,TAU);g.fill();}g.fillStyle='#fff6c8';g.beginPath();g.arc(x,y,s*0.36,0,TAU);g.fill();}
  else{g.moveTo(x,y);g.bezierCurveTo(x+60,y-90*r(),x+120,y+110*r(),x+180,y-20);g.stroke();}
  if(++p.n>190){p.n=0;g.fillStyle='rgba(242,239,230,0.93)';g.fillRect(0,0,1024,288);}p.t.needsUpdate=true;}
/* the swings: a striped canopy on a mast, twelve chairs flying round */
const SW={x:24.5,z:76,N:12,R:3.7,ch:3.0,a:0,w:0.95,lean:0.62};
function swings(K){const {x,z}=SW,g=SW.g=C.gy(x,z);K.cyl(x,g,z,2.3,0.35,0x3a2a6a,28);K.cyl(x,g+0.35,z,0.42,6.4,0xf4f0e8,14);for(let i=0;i<11;i++)K.geo(new THREE.TorusGeometry(0.46,0.035,5,20).toNonIndexed(),at(x,g+0.8+i*0.55,z,0,PI/2),PALS[i%6],[i*0.7,2,1.6]);
  for(let i=0;i<40;i++){const a=i/40*TAU,b=(i+1)/40*TAU;if(i>7&&i<12)continue;const p=[x+Math.cos(a)*7.4,g+0.95,z+Math.sin(a)*7.4],q=[x+Math.cos(b)*7.4,g+0.95,z+Math.sin(b)*7.4];K.rod(p,q,0.035,0xffffff,4,[i*0.5,5,1.1]);K.rod([p[0],g,p[2]],p,0.03,ST,4);}C.obb(x,z,1.7,1.7,g+7,g-1);
  sign('fs_swing',430,84,{bg:'#14101e',edge:'#ffd21a',glow:true,t:[['LES HIRONDELLES',F_.fred,'#ffe08a',0.5,0.54,0.5,0.92]]});K.box(x,g+3.0,z+7.6,3.4,0.75,0.1,DK);K.words('fs_swing',at(x,g+3.0,z+7.67,0,0,0,3.2,0.64,1));for(const s of [-1,1])K.rod([x+s*1.75,g,z+7.6],[x+s*1.75,g+3.4,z+7.6],0.05,ST);
  const L=new Kit(),H=6.4;for(let i=0;i<24;i++){const a=i/24*TAU,b=(i+1)/24*TAU,c=i%2?0xff3a8a:0xfff4e0,r=4.3;L.tri([0,H+1.5,0],[Math.cos(b)*r,H+0.35,Math.sin(b)*r],[Math.cos(a)*r,H+0.35,Math.sin(a)*r],c);L.quad([Math.cos(a)*r,H+0.35,Math.sin(a)*r],[Math.cos(b)*r,H+0.35,Math.sin(b)*r],[Math.cos(b)*r,H-0.2,Math.sin(b)*r],[Math.cos(a)*r,H-0.2,Math.sin(a)*r],i%2?0x3ad0ff:0xffd21a);L.tri([0,H+0.3,0],[Math.cos(a)*r,H+0.33,Math.sin(a)*r],[Math.cos(b)*r,H+0.33,Math.sin(b)*r],0x4a2a8a);bulb(L,Math.cos(a)*(r+0.05),H-0.22,Math.sin(a)*(r+0.05),0.075,0xffe8b0,[i,2,2]);for(let q=1;q<5;q++)bulb(L,Math.cos(a)*q*0.85,H+0.24,Math.sin(a)*q*0.85,0.05,PALS[q%6],[q*0.8+i*0.2,2,1.7]);}
  bulb(L,0,H+1.75,0,0.22,0xffd21a,[0,6,2]);for(let i=0;i<SW.N;i++){const a=i/SW.N*TAU,cx=Math.cos(a),sz=Math.sin(a),r1=SW.R+Math.sin(SW.lean)*SW.ch,y1=H-Math.cos(SW.lean)*SW.ch;for(const s of [-0.24,0.24])L.rod([cx*SW.R-sz*s,H+0.1,sz*SW.R+cx*s],[cx*r1-sz*s,y1+0.35,sz*r1+cx*s],0.012,0xd8dce4,4);L.box(cx*r1,y1,sz*r1,0.5,0.06,0.5,PALS[i%6],-a,0,-SW.lean*0.6);L.box(cx*(r1+0.2),y1+0.28,sz*(r1+0.2),0.05,0.5,0.5,PALS[i%6],-a,0,-SW.lean*0.6);}
  SW.M=L.build('festSwing',{still:false}).all;for(const m of SW.M){m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;m.frustumCulled=false;scene.add(m);}}
/* ---- people: every one a body of the town's crowd, dressed for the job */
const mk=(kit,seed,o={})=>{const b=new PP.Body(PP.seeded(seed),Object.assign({kit,ult:0,scarf:false,prop:null},o));b.cap=0;if(o.hat!==undefined)b.hatK=o.hat;return b;};
function dress(e){if(e.ok||!C2D||!e.b.ready)return;const fl=C2D.flatLook(e.b,{});if(!fl)return;e.ok=true;const p=fl.pal;if(e.top!==undefined){fl.pat=0;p[1]=p[2]=p[3]=p[4]=e.top;p[5]=e.top;}if(e.low!==undefined)p[6]=p[7]=e.low;if(e.shoe!==undefined)p[8]=e.shoe;e.b._pd=0;}
const BL=0x121318,YL=0xd8f01e;
/* crew: a loop of steps [x, z, how they get there (w walk, s sneak, r run), what they do there, seconds]; up 1 on the deck, 0 on the ground */
const CREW=[{up:1,g:1,S:[[-8.4,-5.6,'s','idle',9],[-5.6,-3.5,'s','present',2.5],[-8.4,-5.6,'s','talk',14]]},{up:1,S:[[8.3,-4.4,'s','look',12],[5.9,-1.5,'s','chalk',5],[8.3,-4.4,'r','idle',8]]},{up:1,S:[[5.2,-10.6,'s','look',10],[3.9,-7.9,'s','chalk',4],[0.4,-8.2,'s','chalk',4],[5.2,-10.6,'s','idle',6]]},
  {S:[[-11.2,2.05,'w','look',4],[-2.0,2.05,'s','chalk',3],[-1.85,11.5,'r','chalk',5],[-2.0,2.05,'s','look',2]]},{S:[[2.0,2.05,'w','look',4],[1.85,9.0,'s','chalk',6],[1.85,14.8,'s','chalk',4],[2.0,2.05,'r','wave',2],[10.8,2.05,'w','talk',6]]},{up:1,S:[[8.4,-8.7,'w','dj',30]],yaw:PI/2},{up:1,S:[[-8.9,-10.8,'w','talk',12],[-3.0,-10.9,'s','chalk',5],[1.2,-10.9,'s','look',4],[-8.9,-10.8,'r','talk',9]]}];
function crew(){const P=FP.P,{Y0,DECK,gy}=C,add=(o)=>{o.d0=o.d0??220;P.push(o);return o;};
  CREW.forEach((e,i)=>add({k:'crew',e,b:mk(['man','casual','man','woman','man','woman','casual'][i],41000+i*77,{hat:i%2?'cap':'n'}),top:BL,low:0x17181e,shoe:0x0e0e10,i:0,st:0,t:i*1.7,x:e.S[0][0],z:e.S[0][1],yaw:e.yaw??0}));
  /* the guards: along the front, round the catwalk and the X, looking out at the crowd; two at the main gate, one by the swings */
  const G=[[-10.4,2.05,0],[-4.6,2.05,0],[4.6,2.05,0],[10.4,2.05,0]],L=catLine(0.66,3.2);let acc=2.5;for(let i=0;i+1<L.length;i++){const [ax,az]=L[i],[bx,bz]=L[i+1],l=Math.hypot(bx-ax,bz-az);let s=4.9-acc;while(s<l){const k=s/l;G.push([lerp(ax,bx,k),lerp(az,bz,k),Math.atan2(-(bz-az),bx-ax)+PI]);s+=4.9;}acc=(acc+l)%4.9;}
  G.push([24.3,138.6,PI],[32.8,138.6,PI],[20.6,83.2,0.4]);G.forEach(([x,z,yw],i)=>add({k:'sec',b:mk(i%3===1?'woman':'man',42000+i*61,{hat:'cap'}),top:YL,low:0x15161c,shoe:0x0c0c0e,x,z,y:gy(x,z),yaw:yw,ph:i*2.1,c:['idle','look','look','present','idle','talk'][i%6]}));
  /* two photographers in the pit, a rigger up the tower, the stalls, the wall, the dome, the queue for the swings */
  for(const [x,z,yw] of [[-3.1,2.1,PI-0.3],[1.8,17.0-2.6,PI]])add({k:'sec',b:mk('casual',42600+x*9,{hat:'n'}),top:BL,low:0x2a2c34,x,z,y:gy(x,z),yaw:yw,ph:1,c:'idlePhone'});
  add({k:'sec',b:mk('man',42700,{hat:'cap'}),top:BL,low:0x17181e,x:-9.6,z:0.75,y:Y0+7.2,yaw:PI,ph:0,c:'hang'});
  [61,66.5,72].forEach((z,i)=>{const g=gy(34,z);add({k:'sec',b:mk(i%2?'man':'woman',42800+i,{hat:'n'}),x:34.05,z:z+0.3,y:g,yaw:-PI/2,ph:i,c:'talk',top:PALS[i]});[[31.9,z-0.7,PI/2],[31.4,z+0.6,PI/2-0.3],[30.7,z+0.1,PI/2]].forEach(([x,q,yw],j)=>add({k:'sec',b:mk(['woman','casual','dress'][j],42900+i*9+j),x,z:q,y:gy(x,q),yaw:yw,ph:j,c:['talk','look','idle'][j]}));});
  for(let i=0;i<4;i++){const z=114.4+i*2.3;add({k:'sec',b:mk(['woman','casual','man','dress'][i],43000+i*7),x:-18.75,z,y:gy(-18.7,z),yaw:-PI/2,ph:i*1.3,c:'chalk'});}add({k:'sec',b:mk('casual',43050),x:-15.6,z:119,y:gy(-15.6,119),yaw:-PI/2,ph:0,c:'idlePhone'});add({k:'sec',b:mk('woman',43051),x:-15.2,z:117.8,y:gy(-15.2,117.8),yaw:-PI/2,ph:0,c:'clap'});
  let sd=9;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,dg=gy(-11,84)+0.06;add({k:'dome',b:mk('woman',43100,{hat:'n'}),x:-11,z:79.6,y:dg,yaw:0,ph:0,c:'dj',hc:2});for(let i=0;i<14;i++){const a=i/14*TAU+r()*0.4,q=i%2?3.6:1.9;add({k:'dome',b:mk(['woman','man','casual','dress','suit'][i%5],43110+i*13,{hat:'n'}),x:-11+Math.cos(a)*q,z:84.4+Math.sin(a)*q*0.85,y:dg,yaw:r()*TAU,ph:r()*3,c:i%5===4?'up':i%7===3?'pump':'dance',hc:i%3});}
  for(let i=0;i<SW.N;i++)if(i%6!==4)add({k:'swing',b:mk(['casual','woman','man','dress'][i%4],43300+i*17,{hat:'n'}),n:i,yaw:0});for(let i=0;i<5;i++){const x=SW.x-0.4+i*0.85,z=SW.z+8.6+(i%2)*0.25;add({k:'sec',b:mk(['woman','man','casual','dress','man'][i],43400+i*11),x,z,y:gy(x,z),yaw:-PI/2+(i%2)*0.6,ph:i,c:['look','talk','idle','clap','idlePhone'][i]});}
  for(let i=0;i<2;i++)add({k:'surf',b:mk(i?'woman':'casual',43500+i,{hat:'n'}),n:i,t:i*17,top:[0xff3a8a,0x3ad0ff][i]});
  /* headphones for the dome: a lit band over each head */
  const hg=(()=>{/* the band, and a soft cup on each ear (2026-12-27: fitted to the new heads) */const L=[new THREE.TorusGeometry(1,0.13,6,18,PI).toNonIndexed(),...[-1,1].map(k=>new THREE.SphereGeometry(0.36,12,8).scale(0.55,1,1).translate(k*1.02,-0.12,0).toNonIndexed())],p=[],q=[];for(const g of L){p.push(...g.attributes.position.array);q.push(...g.attributes.normal.array);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q,3));return g;})(),n=P.filter(p=>p.k==='dome').length;FP.hp=new THREE.InstancedMesh(hg,new THREE.MeshBasicMaterial({toneMapped:false}),n);FP.hp.name='festPhones';FP.hp.frustumCulled=false;FP.hp.raycast=()=>{};P.filter(p=>p.k==='dome').forEach((p,i)=>{p.hi=i;FP.hp.setColorAt(i,_c.set([0x4aff7a,0x3aa8ff,0xff4a9a][p.hc]).multiplyScalar(1.6));});scene.add(FP.hp);
  /* the spare guitars: a rack in each wing, and the one that is carried */
  const gm=C.guitar(false),R=new THREE.InstancedMesh(gm.geometry,gm.material,8);R.name='festRack';R.raycast=()=>{};R.frustumCulled=false;for(let i=0;i<8;i++){const s=i<4?-1:1;R.setMatrixAt(i,_m.copy(C.base).multiply(at(s*8.62,DECK+0.55,-6.9+(i%4)*0.6,s*-PI/2,-0.18)));R.setColorAt(i,_c.set([0xffffff,0x7ab8ff,0xffe07a,0x9affb0,0xffb0d8,0xffffff,0xc8a0ff,0xffc890][i]));}scene.add(R);FP.M.push(R);gm.matrixAutoUpdate=false;gm.matrixWorldAutoUpdate=false;gm.visible=false;gm.frustumCulled=false;scene.add(gm);FP.gm=gm;}
/* balls over the crowd, and the shapes people hold up on sticks */
const TOY={B:[],T:[]};
function toys(){const K=new Kit();const g=new THREE.SphereGeometry(1,18,12).toNonIndexed();K.geo(g,null,(x,y,z,a,b,c)=>PALS[Math.floor((Math.atan2(c,a)/TAU+0.5)*5.999)]);const m=K.build('festBall',{inst:6});TOY.bm=m.lit;m.lit.matrixAutoUpdate=true;scene.add(m.lit);for(let i=0;i<6;i++)TOY.B.push({x:-10+i*4,y:C.Y0+6,z:9+i*4,vx:0,vy:0,vz:0,r:0.55+(i%3)*0.22,a:0});
  const shape=(f)=>{const k=new Kit();k.rod([0,-1.4,0],[0,0,0],0.018,0xe8e0d0,4);f(k);return k;},N=5,mks=[
    k=>{k.geo(new THREE.CylinderGeometry(0.3,0.3,0.1,16).toNonIndexed(),at(0,0.35,0,0,PI/2),0xffd21a,[0,6,1.3]);for(let i=0;i<10;i++){const a=i/10*TAU;k.box(Math.cos(a)*0.43,0.35+Math.sin(a)*0.43,0,0.18,0.08,0.06,0xff8a1a,0,0,a,[i,2,1.6]);}for(const s of [-1,1])k.box(s*0.1,0.4,0.06,0.05,0.07,0.02,0x2a1a10);},
    k=>{for(const s of [-1,1])k.ball(s*0.14,0.42,0,0.19,0xff3a6a,[0,3,1.4]);k.geo(new THREE.ConeGeometry(0.31,0.5,16).toNonIndexed(),at(0,0.13,0,0,PI,0,1,1,0.6),0xff3a6a,[0,3,1.4]);},
    k=>{k.geo(new THREE.SphereGeometry(0.28,12,8).toNonIndexed(),at(0,0.3,0,0,0,0,1.5,0.9,0.6),0x3ad0ff,[0,6,1.1]);k.tri([0.36,0.3,0],[0.66,0.55,0],[0.66,0.05,0],0xff7a1a,[0,0,1.2]);k.tri([0.66,0.55,0],[0.36,0.3,0],[0.66,0.05,0],0xff7a1a,[0,0,1.2]);k.box(-0.26,0.36,0.14,0.06,0.06,0.04,0x101018);for(let i=0;i<3;i++)k.box(-0.05+i*0.13,0.3,0.0,0.04,0.42-i*0.06,0.36,0xfff4e0,0,0,0,[0,0,1]);}];
  let sd=5;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;mks.forEach((f,j)=>{const M=shape(f).build('festTotem'+j,{inst:N}).all;for(const q of M){q.matrixAutoUpdate=true;scene.add(q);}const at_=[];for(let i=0;i<N;i++){let x,z;do{x=-15+r()*30;z=7+r()*25;}while(catDist(x,z)<2.4);at_.push([x,z,r()*6,C.gy(x,z)]);}TOY.T.push({M,at:at_});});}
/* ---- where the singer and the guitarist go: out along the catwalk to the X in the loud parts, and back */
const HOME={voc:[0,-1.4],gtr:[-4.8,-2.75]},RO={voc:{s:0},gtr:{s:0}};
export function roam(role,S,dt){const r=RO[role];if(!r)return null;const h=HOME[role],P=role==='voc'?[h,[0,CAT.zc]]:[h,[-0.6,0.9],[0,3],[0,CAT.zc-0.4]];let len=0;const L=[];for(let i=0;i+1<P.length;i++){const l=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);L.push(l);len+=l;}
  const loud=S.song&&!S.cue.soft&&(S.rig==='full'||S.rig==='dim'||S.rig==='lasers'),b=S.bar%64,go=loud&&(role==='voc'?b>=8&&b<34:b>=40&&b<60);if(dt>1)dt=1;const s0=r.s;r.s=clamp(r.s+(go?1:-1)*2.3*dt,0,len);const mv=Math.abs(r.s-s0)>1e-5;if(r.s<=0){r.t=0;return null;}
  let s=r.s,i=0;while(i<L.length-1&&s>L[i]){s-=L[i];i++;}const k=s/L[i],x=lerp(P[i][0],P[i+1][0],k),z=lerp(P[i][1],P[i+1][1],k);let yaw=Math.atan2(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);if(!go)yaw+=PI;
  if(r.s>=len){r.t=(r.t||0)+dt;/* on the X: up and down its arms, turning to every side */const a=r.t*0.42,u=Math.sin(a)*(CAT.L-1.2),q=Math.floor(a/PI)%2?1:-1;const w=ss(0,2.5,r.t);return {x:u*R2*q*w,z:CAT.zc-(role==='gtr'?0.4:0)+u*R2*w,yaw:Math.atan2(u*q,u)*(Math.abs(u)>0.8?1:0.3),mv:Math.abs(Math.cos(a))>0.35,x_:1};}
  r.t=0;return {x,z,yaw,mv,x_:0};}
const _m=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_c=new THREE.Color(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_h=new THREE.Vector3(),_h2=new THREE.Vector3(),SPD={w:1.35,s:1.9,r:3.0};
let was=false;
export function updatePlus(dt,t,S,d){if(!FP.built)return;try{const vis=d<620;for(const m of FP.M)m.visible=vis;for(const m of SW.M)m.visible=vis;
  if(vis&&ARCH){const u=ARCH.material.uniforms,P=S.pal,n=P.length,b=S.bar>>1;u.a.value.set(...P[b%n]);u.b.value.set(...P[(b+1)%n]);u.c.value.set(...P[(b+2)%n]);u.ph.value=S.song?S.beat+S.bp:t*0.6;u.E.value=S.song?S.E:0.35;u.kk.value=S.song?S.kick*S.master:0;u.fl.value=CTL.calm?0:S.flash;u.m.value=S.song?0.35+0.65*S.master:0.35;}
  const near=d<300&&!GS.indoor;FP.hp.visible=near;TOY.bm.visible=near;for(const o of TOY.T)for(const m of o.M)m.visible=near;if(!near){if(was){for(const e of FP.P)e.b.hide();FP.gm.visible=false;was=false;}return;}was=true;if((FP.fl=(FP.fl||0)-dt)<0){FP.fl=0.5;fairLight();}
  // the swings: they start, run half a minute, slow down
  {const T=t%52,k=T<4?ss(0,4,T):T<42?1:1-ss(42,49,T);SW.a+=dt*SW.w*(0.12+0.88*k);_m.copy(C.base).multiply(at(SW.x,SW.g,SW.z,SW.a));for(const m of SW.M){m.matrix.copy(_m);m.matrixWorld.copy(_m);}}
  if(PW&&(PW.to-=dt)<0){PW.to=0.8;stroke();}
  // balls: up off the hands, never out of the crowd
  TOY.B.forEach((b,i)=>{b.vy-=5.2*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.a+=dt*(b.vx+b.vz)*0.4;const g=C.Y0+(b.z>18?0.6:0),fl=g+2.05+b.r;if(b.y<fl&&b.vy<0){b.y=fl;b.vy=4.2+Math.random()*2.6;b.vx=clamp((Math.random()-0.5)*5-b.x*0.10,-3,3);b.vz=clamp((Math.random()-0.5)*5-(b.z-20)*0.12,-3,3);}if(catDist(b.x,b.z)<b.r&&b.y<C.DECK+b.r)b.vy=5;b.x=clamp(b.x,-17,13.5);b.z=clamp(b.z,4,38);
    TOY.bm.setMatrixAt(i,_m.copy(C.base).multiply(at(b.x,b.y,b.z,b.a,b.a*0.7,0,b.r)));});TOY.bm.instanceMatrix.needsUpdate=true;
  const bt=S.song?Math.abs(Math.sin((S.beat+S.bp)*PI))*0.12*(0.3+S.E):0;for(const o of TOY.T){o.at.forEach(([x,z,ph,g],i)=>{_m.copy(C.base).multiply(at(x,g+3.15+bt,z,Math.sin(t*0.4+ph)*0.5+(ph>3?PI:0),0,Math.sin(t*1.3+ph)*0.13,1.15));for(const m of o.M)m.setMatrixAt(i,_m);});for(const m of o.M)m.instanceMatrix.needsUpdate=true;}
  if(!PP.PEOPLE.ready)return;const cx=camera.position.x,cz=camera.position.z;let hp=false;FP.gm.visible=false;
  for(const p of FP.P){const b=p.b;if(!b.ready)continue;dress(p);let x=p.x,z=p.z,y=p.y,yaw=p.yaw,c=p.c,pitch=0,roll=0,rate=1;
    if(p.k==='crew'){const e=p.e,n=e.S.length,st=e.S[p.i];if(p.st===0){/* there: the job */p.t+=dt;c=st[3];if(c==='chalk')pitch=0.42;if(e.yaw!==undefined)yaw=e.yaw;else if(c==='talk'||c==='look')yaw=p.yaw+Math.sin(t*0.4+p.i)*0.4;if(p.t>st[4]&&n>1){p.i=(p.i+1)%n;p.st=1;p.t=0;}}
      else{const q=e.S[p.i],dx=q[0]-p.x,dz=q[1]-p.z,l=Math.hypot(dx,dz),v=SPD[q[2]]*dt;yaw=p.yaw=Math.atan2(dx,dz);if(l<=v+0.02){p.x=q[0];p.z=q[1];p.st=0;p.t=0;if(e.up)p.yaw=q[0]<-8?PI/2:q[0]>8?-PI/2:q[3]==='present'?PI/2:PI;}else{p.x+=dx/l*v;p.z+=dz/l*v;}c=q[2]==='r'?'run':'walk';pitch=q[2]==='s'?0.38:0;rate=q[2]==='s'?1.5:1;}
      x=p.x;z=p.z;y=e.up?C.DECK:C.gy(x,z);}
    else if(p.k==='swing'){const a=SW.a+0,A=p.n/SW.N*TAU,r1=SW.R+Math.sin(SW.lean)*SW.ch,cc=Math.cos(A),sc=Math.sin(A),lx=cc*r1,lz=sc*r1,ca=Math.cos(a),sa=Math.sin(a);x=SW.x+lx*ca+lz*sa;z=SW.z-lx*sa+lz*ca;y=SW.g+6.4-Math.cos(SW.lean)*SW.ch-0.47;const ox=x-SW.x,oz=z-SW.z;yaw=Math.atan2(oz,-ox);roll=-SW.lean*0.6;c=p.n%5===0?'up':'sit';if(c==='up')y+=0.1;}
    else if(p.k==='surf'){p.t+=dt;const T=p.t%44,L=30,k=T/L;if(k>1){b.hide();continue;}x=(p.n?6.5:-7.5)+Math.sin(T*0.5+p.n)*1.6;z=lerp(31,3.6,k);if(catDist(x,z)<1.8)x+=(p.n?1:-1)*1.8;y=C.gy(x,z)+1.86+0.1*Math.sin(T*3.1)+(k<0.04?-1.5*(1-k/0.04):k>0.97?-1.7*(k-0.97)/0.03:0);yaw=PI+Math.sin(T*0.7)*0.35;pitch=-PI/2*0.97;roll=Math.sin(T*2.1)*0.12;c='up';}
    else if(p.k==='sec'){if(c==='look'||c==='idle')yaw+=Math.sin(t*0.23+p.ph)*0.45;}
    const [wx,wz]=C.W(x,z),cd=Math.hypot(wx-cx,wz-cz);if(cd>p.d0){b.hide();continue;}b.play(c,dt,rate);b.show(wx,y,wz,C.RY+yaw,cd,pitch,roll);
    if(p.k==='dome'){b.hand(8,_h);const hr=b.h?(b.h.kit.hr||0.24)*b.s:0.24;_m.compose(_p.copy(_h),_q.setFromEuler(_e.set(0,b.yaw,0)),_s.set(hr*1.05,hr*1.12,hr*1.05));FP.hp.setMatrixAt(p.hi,_m);hp=true;}
    if(p.k==='crew'&&p.e.g&&(p.i===1||(p.i===2&&p.st===1)||c==='talk')&&cd<120){/* the guitar in the tech's hands */b.hand(0,_h);b.hand(1,_h2);_p.addVectors(_h,_h2).multiplyScalar(0.5);_m.compose(_p,_q.setFromEuler(_e.set(0.1,C.RY+yaw,-0.75,'YXZ')),_s.set(1,1,1));FP.gm.matrix.copy(_m);FP.gm.matrixWorld.copy(_m);FP.gm.visible=true;}}
  if(hp)FP.hp.instanceMatrix.needsUpdate=true;
 }catch(e){if(!FP.err){FP.err=String(e&&e.stack||e);console.error('[festplus]',FP.err);}}}
