// ============================================================================
//  MIKO — fauna: the neighbourhood's other dogs (they bark, no words), the monkeys lounging on Quai des
//  Convoyeurs under the Port tower, and builders for still baby monkeys and bunnies.
//  Every animal is rigid-skinned: each part rides one bone, and a whole herd shares one SkinnedMesh with one
//  bone texture — one draw call for all the dogs, one for all the monkeys. Far animals pose less often.
// ============================================================================
import {THREE,PI,TAU,R,clamp,lerp,damp,angDiff,mat,V3,_c,S,scene,camera,SPH,SPH0,SPH2,CYL,CONE,solidAt,inWedge,figFlat,addObb} from './core.js';
import {Kit,at as at_} from './fairkit.js';
import {primate} from './primates.js';
import {dog,events,say,audioQ,shadowAt} from './actors.js';
import {heightAt,maskAt,M,isOpenNPC,npcBody,roadRoom,PED_ROADS,roadAt,LANDMARKS} from './world.js';
import {Body,seeded,FLAT,PEOPLE} from './people.js';

// ---------------------------------------------------------------- rigid skinning
// parts are baked in the rest pose (every animal of a herd at the origin); each vertex rides its part's bone with weight 1
const _M=new THREE.Matrix4(),_N3=new THREE.Matrix3(),_v=new V3(),_w=new V3();
class Rig{
  constructor(){this.bones=[];this.roots=[];this.pos=[];this.nor=[];this.col=[];this.ski=[];this.idx=[];this.nv=0;}
  bone(par,x=0,y=0,z=0){const b=new THREE.Bone();b.position.set(x,y,z);if(par)par.add(b);else this.roots.push(b);b.userData.bi=this.bones.length;this.bones.push(b);return b;}
  /* geo placed by m in the bone's rest frame; col is a hex, or fn(x,y,z) of the rest-pose position (coat patterns) */
  part(b,geo,m,col){b.updateWorldMatrix(true,false);_M.multiplyMatrices(b.matrixWorld,m);_N3.getNormalMatrix(_M);
    const P=geo.attributes.position,N=geo.attributes.normal,n=P.count,base=this.nv,bi=b.userData.bi,cf=typeof col==='function';if(!cf)_c.set(col);
    for(let i=0;i<n;i++){_v.fromBufferAttribute(P,i).applyMatrix4(_M);_w.fromBufferAttribute(N,i).applyMatrix3(_N3).normalize();this.pos.push(_v.x,_v.y,_v.z);this.nor.push(_w.x,_w.y,_w.z);
      if(cf)_c.set(col(_v.x,_v.y,_v.z));this.col.push(_c.r,_c.g,_c.b);this.ski.push(bi);}
    const I=geo.index;if(I)for(let i=0;i<I.count;i++)this.idx.push(I.getX(i)+base);else for(let i=0;i<n;i++)this.idx.push(base+i);this.nv+=n;}
  /* one SkinnedMesh; bones hang under it, so with the mesh at the origin a root bone's position is its animal's world position */
  build(material){const g=new THREE.BufferGeometry(),nv=this.nv;
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.col,3));
    const si=new Uint16Array(nv*4),sw=new Float32Array(nv*4);for(let i=0;i<nv;i++){si[i*4]=this.ski[i];sw[i*4]=1;}
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
    g.setIndex(nv>65535?new THREE.Uint32BufferAttribute(this.idx,1):new THREE.Uint16BufferAttribute(this.idx,1));
    const m=new THREE.SkinnedMesh(g,material);for(const r of this.roots)m.add(r);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(this.bones));m.frustumCulled=false;
    this.pos=this.nor=this.col=this.ski=this.idx=null;return m;}
}
const furMat=new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x0a0807});
const tint=(hex,f)=>{_c.set(hex).multiplyScalar(f);return _c.getHex();};
const hh=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s);};
function vn3(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  return lerp(lerp(lerp(hh(i,j,k),hh(i+1,j,k),u),lerp(hh(i,j+1,k),hh(i+1,j+1,k),u),v),lerp(lerp(hh(i,j,k+1),hh(i+1,j,k+1),u),lerp(hh(i,j+1,k+1),hh(i+1,j+1,k+1),u),v),w);}

// ============================================================ DOGS
// H leg-top height, L hip→shoulder, W/ry body half width/depth, hs head radius, sl muzzle length, lr leg radius, tl/tr tail length/radius;
// pat: chest (white bib) · mask (husky face) · uraj (shiba cream) · saddle (black back) · spots · collie
const BREEDS=[
  {n:'lab',H:.37,L:.5,W:.13,ry:.15,hs:.1,sl:.11,lr:.03,ear:'flop',tail:'otter',tl:.42,tr:.032,c:0xd8b07a,belly:0xe9d1a4},
  {n:'black mutt',H:.35,L:.47,W:.12,ry:.14,hs:.095,sl:.1,lr:.028,ear:'semi',tail:'whip',tl:.4,tr:.022,c:0x1c1b1f,belly:0xdedad2,pat:'chest'},
  {n:'husky',H:.36,L:.46,W:.125,ry:.14,hs:.1,sl:.1,lr:.029,ear:'prick',tail:'plume',tl:.38,tr:.04,c:0x5c5f68,belly:0xeeeeea,pat:'mask',sock:1},
  {n:'corgi',H:.12,L:.44,W:.13,ry:.13,hs:.1,sl:.085,lr:.032,ear:'bigprick',tail:'stub',tl:.06,tr:.04,c:0xc8742e,belly:0xf3ede2,pat:'chest',wsnout:1,sock:1},
  {n:'poodle',H:.4,L:.36,W:.1,ry:.12,hs:.085,sl:.11,lr:.02,ear:'flop',tail:'pom',tl:.22,tr:.014,c:0xf2ede4,belly:0xf2ede4,fluff:1},
  {n:'dalmatian',H:.41,L:.48,W:.115,ry:.14,hs:.095,sl:.11,lr:.027,ear:'flop',tail:'whip',tl:.42,tr:.02,c:0xf1efe8,pat:'spots',nose:0x1a1414},
  {n:'shiba',H:.24,L:.34,W:.1,ry:.11,hs:.085,sl:.07,lr:.024,ear:'prick',tail:'curl',tl:.26,tr:.035,c:0xc9682c,belly:0xf3e5cc,pat:'uraj',sock:1},
  {n:'beagle',H:.22,L:.35,W:.105,ry:.115,hs:.085,sl:.08,lr:.025,ear:'longflop',tail:'whip',tl:.25,tr:.02,c:0xc58848,c2:0x1e1a18,belly:0xf1ece2,pat:'saddle',sock:1,tip:1,blaze:1,earC:0x8a5a2a},
  {n:'shepherd',H:.41,L:.52,W:.13,ry:.16,hs:.1,sl:.12,lr:.03,ear:'bigprick',tail:'saber',tl:.45,tr:.04,c:0xb27a3c,c2:0x1a1614,belly:0xc89a5c,pat:'saddle',muzzle:0x231c18},
  {n:'golden',H:.37,L:.5,W:.135,ry:.15,hs:.1,sl:.1,lr:.03,ear:'flop',tail:'plumeLow',tl:.42,tr:.04,c:0xd39a4c,belly:0xe4b46c},
  {n:'dachshund',H:.1,L:.42,W:.085,ry:.1,hs:.075,sl:.09,lr:.022,ear:'longflop',tail:'whip',tl:.24,tr:.018,c:0x7a3e1e,belly:0x8c4c28},
  {n:'pug',H:.16,L:.25,W:.11,ry:.12,hs:.095,sl:.025,lr:.026,ear:'tiny',tail:'curl',tl:.14,tr:.03,c:0xd9b98b,belly:0xd9b98b,muzzle:0x1d1816,earC:0x1d1816},
  {n:'collie',H:.33,L:.44,W:.11,ry:.13,hs:.09,sl:.1,lr:.026,ear:'semi',tail:'plumeLow',tl:.38,tr:.036,c:0x18171a,belly:0xeeebe4,pat:'collie',sock:1,tip:1},
];
const PACKS=[[8,2],[7,10,11]];// trotting packs (BREEDS indices): the shepherd leads the husky; the beagle leads the dachshund and the pug
function coatOf(B,ref){const base=B.c,bel=B.belly??B.c,P=B.pat||'';const spot=(x,y,z)=>vn3(x*20+B.seed,y*20,z*20)>0.68?0x161616:base;
  return (reg,i=0)=>{if(P==='spots'&&reg!=='paw')return spot;
    switch(reg){
      case 'torso':case 'chest':case 'rump':case 'neck':return (x,y,z)=>{
        if(P==='saddle'&&y>ref.TY+ref.ry*0.1&&reg!=='chest'&&reg!=='neck')return B.c2;
        if((P==='chest'||P==='collie')&&z>ref.CZ&&y<ref.TY+(P==='collie'?ref.ry*1.5:0))return bel;
        if(P==='collie'&&reg==='neck')return bel;/* the white ruff */
        return y<ref.TY-ref.ry*(P==='mask'||P==='uraj'||(P==='saddle'&&B.sock)?0.15:0.5)?bel:base;};
      case 'head':return (x,y,z)=>{
        if(P==='mask'&&y<ref.HY+ref.hs*0.1&&z>ref.HZ-ref.hs*0.2)return bel;
        if(P==='uraj'&&y<ref.HY-ref.hs*0.05&&z>ref.HZ)return bel;
        if((P==='collie'||B.blaze)&&Math.abs(x)<ref.hs*0.16&&z>ref.HZ+ref.hs*0.3)return bel;
        return base;};
      case 'snout':case 'jaw':return B.muzzle??(P==='mask'||P==='uraj'||P==='collie'||B.wsnout||B.blaze?bel:base);
      case 'ear':return B.earC??base;
      case 'sock':case 'paw':return B.sock?bel:base;
      case 'tail':return B.tip&&i>=2?bel:P==='saddle'&&i<2?B.c2:base;
      default:return base;}};}
// rest pose: root on the ground under the body, facing +z; the body bone pivots at the hips (sitting tips it up about them)
function buildDog(rig,B){const {H,L,W,ry,hs,sl,lr}=B,ty=ry*0.35,na=0.6,nl=hs*1.25+ry*0.5,fl=B.fluff?1.25:1;
  const nk=[0,ty+ry*0.45,L*0.92];// neck pivot in body space
  const ref={TY:H+ty,ry,hs,CZ:L*0.22,HY:H+nk[1]+Math.cos(na)*nl,HZ:-L/2+nk[2]+Math.sin(na)*nl+hs*0.15};const C=coatOf(B,ref);
  const root=rig.bone(null),body=rig.bone(root,0,H,-L/2);
  rig.part(body,SPH2,mat(0,ty,L/2,0,0,0,W*fl,ry*fl,L/2+ry*0.5),C('torso'));
  rig.part(body,SPH2,mat(0,ty*0.5,L*0.84,0,0,0,W*1.08*fl,ry*1.12*fl,ry*1.05),C('chest'));
  rig.part(body,SPH2,mat(0,ty*0.9,L*0.06,0,0,0,W*0.98,ry*0.96,ry),C('rump'));
  const neck=rig.bone(body,nk[0],nk[1],nk[2]);rig.part(neck,CYL,mat(0,Math.cos(na)*nl*0.5,Math.sin(na)*nl*0.5,na,0,0,hs*0.6*fl,nl*1.1,hs*0.66*fl),C('neck'));
  const head=rig.bone(neck,0,Math.cos(na)*nl,Math.sin(na)*nl);
  rig.part(head,SPH2,mat(0,0,hs*0.15,0,0,0,hs*0.88,hs*0.84,hs),C('head'));
  rig.part(head,SPH2,mat(0,-hs*0.28,hs*0.8+sl*0.5,0,0,0,hs*0.46,hs*0.36,sl*0.62+hs*0.12),C('snout'));
  rig.part(head,SPH0,mat(0,-hs*0.18,hs*0.86+sl+hs*0.02,0,0,0,hs*0.17,hs*0.13,hs*0.12),B.nose??0x141010);
  for(const s of [-1,1])rig.part(head,SPH0,mat(s*hs*0.4,hs*0.16,hs*0.8,0,0,0,hs*0.12,hs*0.12,hs*0.08),0x0c0806);
  if(B.fluff)rig.part(head,SPH2,mat(0,hs*0.72,hs*0.02,0,0,0,hs*0.72,hs*0.6,hs*0.75),B.c);/* the poodle's topknot */
  const jaw=rig.bone(head,0,-hs*0.45,hs*0.62);
  rig.part(jaw,SPH2,mat(0,0,sl*0.42+hs*0.08,0,0,0,hs*0.36,hs*0.12,sl*0.5+hs*0.06),C('jaw'));rig.part(jaw,SPH0,mat(0,hs*0.06,sl*0.45,0,0,0,hs*0.2,hs*0.05,sl*0.38+hs*0.04),0xc8606a);
  const ears=[];for(const s of [-1,1]){const e=rig.bone(head,s*hs*0.55,hs*0.55,-hs*0.05);ears.push(e);
    if(B.ear==='prick'||B.ear==='bigprick'){const k=B.ear==='bigprick'?1.35:1;rig.part(e,CONE,mat(s*hs*0.06,hs*0.3*k,0,0,0,-s*0.28,hs*0.3*k,hs*0.62*k,hs*0.12),C('ear'));}
    else if(B.ear==='semi'){rig.part(e,CONE,mat(s*hs*0.05,hs*0.18,0,0,0,-s*0.3,hs*0.3,hs*0.4,hs*0.12),C('ear'));rig.part(e,CONE,mat(s*hs*0.12,hs*0.36,hs*0.1,1.9,0,-s*0.3,hs*0.2,hs*0.3,hs*0.08),C('ear'));}/* the tip folds forward */
    else if(B.ear==='tiny')rig.part(e,SPH2,mat(s*hs*0.14,0,hs*0.05,0,0,s*0.8,hs*0.22,hs*0.12,hs*0.2),C('ear'));
    else{const k=B.ear==='longflop'?1.45:1;rig.part(e,SPH2,mat(s*hs*0.32,-hs*0.36*k,hs*0.05,0,0,s*0.12,hs*0.1*fl,hs*0.5*k*fl,hs*0.3*fl),C('ear'));}}
  const legs=[];for(let i=0;i<4;i++){const front=i<2,s=i%2?-1:1;const up=rig.bone(body,s*W*0.62,0,front?L:0),lo=rig.bone(up,0,-H*0.5,0);
    if(front)rig.part(up,SPH2,mat(0,-H*0.04,0,0,0,0,lr*1.6,H*0.3+ry*0.3,lr*1.9),C('shoulder'));else rig.part(up,SPH2,mat(0,-H*0.08,-lr*0.3,0,0,0,W*0.42,H*0.32+ry*0.35,ry*0.75),C('haunch'));
    rig.part(up,CYL,mat(0,-H*0.27,0,0,0,0,lr*1.15,H*0.54,lr*1.15),C('leg'));
    rig.part(lo,CYL,mat(0,-H*0.24,0,0,0,0,lr*0.9,H*0.5,lr*0.9),C('sock'));
    rig.part(lo,SPH0,mat(0,-H*0.5+lr*0.7,lr*0.7,0,0,0,lr*1.25,lr*0.75,lr*1.7),C('paw'));
    if(B.fluff)rig.part(lo,SPH2,mat(0,-H*0.38,0,0,0,0,lr*2.6,H*0.13,lr*2.6),B.c);/* pompoms */
    legs.push({up,lo,front});}
  const tail=[],tn=B.tail==='stub'?1:3,seg=B.tl/tn,bushy=B.tail==='plume'||B.tail==='plumeLow'||B.tail==='saber';let tb=null;
  for(let i=0;i<tn;i++){tb=i?rig.bone(tb,0,0,-seg):rig.bone(body,0,ty+ry*0.6,-ry*0.45);tail.push(tb);const r=B.tr*(1-i*0.22);
    if(B.tail==='stub')rig.part(tb,SPH2,mat(0,0,-seg*0.4,0,0,0,r,r*0.9,seg*0.8+r*0.4),C('tail',0));
    else if(bushy)rig.part(tb,SPH2,mat(0,0,-seg*0.5,0,0,0,r*1.1,r*1.1,seg*0.62),C('tail',i));
    else rig.part(tb,CYL,mat(0,0,-seg*0.5,PI/2,0,0,r,seg*1.12,r),C('tail',i));
    if(B.tail==='pom'&&i===tn-1)rig.part(tb,SPH2,mat(0,0,-seg,0,0,0,0.05,0.05,0.055),B.c);}
  /* sitting: the hips drop until the haunch rests on the ground, the body tips up about them so the shoulders stay put, the hind legs fold to reach the ground */
  const hipS=Math.min(H*0.92,Math.max(H*0.38,(H*0.32+ry*0.35)*0.85+H*0.08)),alpha=Math.asin(clamp((H-hipS)/L,0.06,0.9));
  return {B,root,body,neck,head,jaw,ears,legs,tail,top:ref.HY+hs,alpha,hipS,theta:Math.acos(clamp((hipS-0.045)/H,0,0.98))};}/* (the tipped paws reach the last few cm) */

const DOGS=[];let dogMesh=null,PED=null,barkPrev=0,barkSfxT=0,ff=0;
export const FAUNA={dogs:DOGS,monkeys:null,err:null,ready:false};
function pedIndex(){const cell=80,g=new Map();for(const r of PED_ROADS)for(let s=2;s<r.L-2;s+=(r.main?8:18)){const p=roadAt(r,s),k=Math.floor(p.x/cell)*65536+Math.floor(p.z/cell);let a=g.get(k);if(!a)g.set(k,a=[]);a.push({r,s,x:p.x,z:p.z});}
  return {pick(x,z,minD,maxD,hide){const rr=Math.ceil(maxD/cell),gx=Math.floor(x/cell),gz=Math.floor(z/cell),c=[];
    for(let i=gx-rr;i<=gx+rr;i++)for(let j=gz-rr;j<=gz+rr;j++){const a=g.get(i*65536+j);if(a)for(const o of a){const d=Math.hypot(o.x-x,o.z-z);if(d>minD&&d<maxD&&(!hide||d>110||!inWedge(o.x,o.z)))c.push(o);}}
    return c.length?c[Math.floor(Math.random()*c.length)]:null;}};}
/* the sidewalk beside a street (or the middle part of a pedestrian way), as actors.js walks its people */
const RM=[0,0];function sidePos(r,s,side,lat){const p=roadAt(r,s);let off=(r.kind==='ped'||r.kind==='alley')?side*(r.w/2-0.8)*lat*1.4:side*(r.w/2+(r.sw||3)*lat+0.3);if(roadRoom(r,s,RM))off=clamp(off>RM[1]?RM[1]-(off-RM[1])*0.6:off<RM[0]?RM[0]+(RM[0]-off)*0.6:off,RM[0],RM[1]);/* (inside the street's room, world.js roadRoom: never in the houses) */return [p.x-p.tz*off,p.z+p.tx*off,p.tx,p.tz];}
const okAt=(x,z)=>isOpenNPC(x,z)&&!solidAt(x,z,heightAt(x,z)+0.25,0.2)&&!npcBody(x,z);
function placeBehind(f){const L=f.lead;if(!L.road||L.pos.x>1e4){f.pos.set(1e5,0,1e5);return;}const fx=Math.sin(L.yaw),fz=Math.cos(L.yaw),x=L.pos.x-fx*f.gap+fz*f.lat2,z=L.pos.z-fz*f.gap-fx*f.lat2;
  if(npcBody(x,z)){f.pos.set(L.pos.x,heightAt(L.pos.x,L.pos.z),L.pos.z);}/* (its slot in a wall: it starts at the leader's heels) */else f.pos.set(x,heightAt(x,z),z);f.yaw=L.yaw;f.spd=L.spd;f.state='walk';}
// a new sidewalk spot in a ring round Miko, out of the camera's view unless it's far (the pack comes along)
function respawnDog(d,minD,maxD){if(d.lead){placeBehind(d);return;}
  for(let k=0;k<10;k++){const o=PED.pick(dog.pos.x,dog.pos.z,minD,maxD,minD>20);if(!o)break;const side=Math.random()<0.5?1:-1,lat=R(0.25,0.75),s=clamp(o.s+R(-6,6),0,o.r.L);const P=sidePos(o.r,s,side,lat);if(!okAt(P[0],P[1]))continue;
    Object.assign(d,{road:o.r,s,side,lat,dir:Math.random()<0.5?1:-1,state:'walk',timer:R(4,12),spd:0});d.pos.set(P[0],heightAt(P[0],P[1]),P[1]);d.yaw=d.tyaw=Math.atan2(P[2]*d.dir,P[3]*d.dir);
    for(const f of d.pack)placeBehind(f);return;}
  d.road=null;d.pos.set(1e5,0,1e5);d.retryT=1;for(const f of d.pack)f.pos.set(1e5,0,1e5);}
export function hear(d,x,z,wait){if(d.held||d.pos.x>1e4||d.hearT>0)return false;d.hearT=wait+2.6;d.hearW=wait;d.hearYaw=Math.atan2(x-d.pos.x,z-d.pos.z);return true;}/* (Step 4 signals: hornchain.js) */
function hearBark(d,dm){const two=Math.random()<0.5;d.jawT=two?0.8:0.4;d.woofT=R(4,8);if(dm<60)audioQ.push(['bark',d.pos.x,d.pos.z]);}
function woof(d,dm){if(dm>30)return;/* (2026-12-26, the owner: no more WOOF written over them: they bark, nothing is spelled out) */const two=Math.random()<0.35;d.woofT=R(4,8);d.jawT=two?0.8:0.4;
  if(barkSfxT<=0&&dm<22&&Math.random()<0.55){audioQ.push(['bark',d.pos.x,d.pos.z]);barkSfxT=R(2.5,4.5);}}
function think(d,dt,dm,barked){
  /* (2026-12-23, Step 4 signals, [New] the horn chain, hornchain.js: "a dog barks") a dog that heard something big (hear()) stops, turns to it and,
     after its own moment, barks at it, then goes on its way */
  if(d.hearT>0){d.hearT-=dt;if(d.hearW>0&&(d.hearW-=dt)<=0)hearBark(d,dm);d.spd=damp(d.spd,0,5,dt);d.yaw+=angDiff(d.yaw,d.hearYaw)*Math.min(1,dt*5);if(d.hearT<=0&&d.state==='greet')d.state='walk';return;}
  const near=dm<5&&Math.abs(dog.pos.y-d.pos.y)<2.5;
  if(d.state!=='greet'&&(near||(barked&&dm<25))){d.state='greet';d.timer=R(2.5,4.5);d.gsit=Math.random()<0.3;if(d.woofT<=0)woof(d,dm);}
  d.woofT-=dt;
  if(d.state==='greet'){d.timer-=dt;if(near){d.timer=Math.max(d.timer,1);if(d.woofT<=0&&Math.random()<dt*0.7)woof(d,dm);}if(d.timer<0){d.state='walk';d.timer=R(4,10);}}
  const toMiko=Math.atan2(dog.pos.x-d.pos.x,dog.pos.z-d.pos.z);let want=0;
  if(d.lead){// pack follower: trot to a slot behind the leader; stop and sniff (or sit) when it stops
    const L=d.lead;if(!L.road||L.pos.x>1e4){d.pos.set(1e5,0,1e5);return;}
    const fx=Math.sin(L.yaw),fz=Math.cos(L.yaw),tx=L.pos.x-fx*d.gap+fz*d.lat2,tz=L.pos.z-fz*d.gap-fx*d.lat2,ex=tx-d.pos.x,ez=tz-d.pos.z,ed=Math.hypot(ex,ez);
    if(ed>20){placeBehind(d);return;}
    let ty=d.yaw;
    if(d.state==='greet')ty=toMiko;
    else if(ed>0.4&&(L.spd>0.25||ed>1.3)){d.state='walk';want=clamp(ed*1.7,0,3.1);ty=Math.atan2(ex,ez);d.idleT=0;}
    else{d.idleT=(d.idleT||0)+dt;if(d.idleT>1.2)d.state=L.state==='sit'?'sit':'sniff';ty=L.yaw;}
    d.spd=damp(d.spd,want,4,dt);d.yaw+=angDiff(d.yaw,ty)*Math.min(1,dt*6);
    if(d.spd>0.01){const nx=d.pos.x+Math.sin(d.yaw)*d.spd*dt,nz=d.pos.z+Math.cos(d.yaw)*d.spd*dt;if(isOpenNPC(nx,nz)&&!npcBody(nx,nz)){d.pos.x=nx;d.pos.z=nz;}else{const k=Math.min(1,dt*2),qx=d.pos.x+ex*k,qz=d.pos.z+ez*k;if(!npcBody(qx,qz)||npcBody(d.pos.x,d.pos.z)){d.pos.x=qx;d.pos.z=qz;}}}/* (never into a wall; one caught in one works its way out to its slot) */
    return;}
  switch(d.state){// walk → now and then a sniff, a sit, or a turn back
    case 'walk':want=d.pace;d.timer-=dt;if(d.timer<0){const r=Math.random();if(r<0.4){d.state='sniff';d.timer=R(2.5,5);}else if(r<0.62){d.state='sit';d.timer=R(3,8);}else{if(r<0.75)d.dir*=-1;d.timer=R(6,14);}}break;
    case 'sniff':want=0.12;d.timer-=dt;if(d.timer<0){d.state='walk';d.timer=R(6,14);}break;
    case 'sit':d.timer-=dt;if(d.timer<0){d.state='walk';d.timer=R(6,14);}break;}
  d.spd=damp(d.spd,want,d.state==='walk'?2.5:5,dt);
  if(d.road&&d.spd>0.01){const s0=d.s;d.s+=d.spd*d.dir*dt;if(d.s<=0||d.s>=d.road.L){d.dir*=-1;d.s=clamp(d.s,0,d.road.L);}if(!roadRoom(d.road,d.s,RM)){d.s=s0;d.dir*=-1;}/* (walled in ahead: back the way it came) */const P=sidePos(d.road,d.s,d.side,d.lat);if(!npcBody(P[0],P[1])||npcBody(d.pos.x,d.pos.z)){d.pos.x=P[0];d.pos.z=P[1];}d.tyaw=Math.atan2(P[2]*d.dir,P[3]*d.dir);}
  d.yaw+=angDiff(d.yaw,d.state==='greet'?toMiko:d.tyaw)*Math.min(1,dt*5);}
// tail base / mid / tip pitch (+ lifts) per tail type; gaits: trot = diagonal pairs, walk = four-beat
const TAILP={otter:[0.3,0.1,0.05],whip:[0.45,0.15,0.1],plume:[1.3,1.0,0.7],curl:[1.6,1.4,1.3],stub:[0.5],pom:[1.0,0.25,0.1],saber:[-0.4,-0.1,0.25],plumeLow:[0.2,0.08,0.08]};
const OFFT=[0,PI,PI,0],OFFW=[0,PI,PI*1.5,PI*0.5];
function poseDog(d,t,dt){const B=d.B,H=B.H,gr=d.state==='greet';
  d.sitK=damp(d.sitK,d.state==='sit'||(gr&&d.gsit&&d.spd<0.2)?1:0,4,dt);d.snK=damp(d.snK,d.state==='sniff'?1:0,4,dt);const sk=d.sitK,sn=d.snK*(1-sk);
  const sp=d.spd;d.ph+=dt*sp/(1.9*H+0.32)*TAU;const trot=sp>1.35,A=Math.min(1,sp/1.1)*(trot?0.62:0.45)*(1-sk),OF=trot?OFFT:OFFW;
  const bob=Math.abs(Math.cos(d.ph*(trot?1:2)))*0.012*A;
  d.body.position.y=H-(H-d.hipS)*sk+bob;d.body.rotation.set(-d.alpha*sk+sn*0.06,0,0);
  for(let i=0;i<4;i++){const L=d.legs[i],p=d.ph+OF[i],sw=Math.sin(p)*A,fl=Math.max(0,-Math.cos(p))*A*1.5;// the foot lifts on the forward swing
    if(L.front){L.up.rotation.x=sw+d.alpha*sk;L.lo.rotation.x=fl;}/* sitting: the front legs stay upright under the tipped body */
    else{L.up.rotation.x=sw+(d.alpha-d.theta)*sk;L.lo.rotation.x=fl+2*d.theta*sk;}}/* hind legs fold under the haunches */
  d.wph+=dt*(gr?16:d.state==='sniff'?9:sk>0.5?4:sp>0.2?6.5:3.5);const wa=(gr?0.8:d.state==='sniff'?0.45:sk>0.5?0.2:0.32)*(B.tail==='curl'||B.tail==='stub'?0.45:1);
  const tp=TAILP[B.tail],up=B.tail==='curl'||B.tail==='plume';
  for(let i=0;i<d.tail.length;i++){const tb=d.tail[i];tb.rotation.x=i===0?lerp(tp[0]+(gr?0.3:0)+sn*0.25,up?tp[0]:d.alpha-0.3,sk):tp[i]*(up?1:1-sk);/* sitting, a hanging tail lies along the ground */tb.rotation.y=Math.sin(d.wph-i*0.7)*wa*(i?0.6:1);}
  d.look=damp(d.look,gr?clamp(angDiff(d.yaw,Math.atan2(dog.pos.x-d.pos.x,dog.pos.z-d.pos.z)),-1.1,1.1):0,6,dt);
  d.neck.rotation.set(sn*0.95-sk*0.15-(gr?0.12:0),d.look+sn*Math.sin(t*2.3+d.i)*0.4,0);d.head.rotation.set(sn*0.2,0,gr?Math.sin(t*1.4+d.i)*0.2:0);/* a curious head tilt */
  d.jawT-=dt;d.jaw.rotation.x=d.jawT>0?Math.abs(Math.sin(d.jawT*PI/0.4))*0.5:(sp>1.5?0.12+Math.sin(t*9)*0.05:0);/* one jaw snap per WOOF; panting at a trot */
  const prick=B.ear==='prick'||B.ear==='bigprick'||B.ear==='semi';
  for(let i=0;i<2;i++){const e=d.ears[i],s=i?1:-1,tw=((t*0.7+d.i*1.3+i)%4.3)<0.12;
    if(prick)e.rotation.set((gr?-0.3:0)+(tw?Math.sin(t*50)*0.25:0),0,0);else e.rotation.set(Math.sin(d.ph*2)*0.12*A,0,s*(Math.sin(d.ph*2+1)*0.1*A+(tw?0.15:0)));}}
function buildDogs(){const rig=new Rig();
  BREEDS.forEach((B,i)=>{B.seed=i*7.3;DOGS.push(Object.assign(buildDog(rig,B),{i,pos:new V3(1e5,0,1e5),yaw:R(0,TAU),tyaw:0,spd:0,pace:R(0.85,1.3),ph:R(0,TAU),wph:R(0,TAU),state:'walk',timer:R(3,10),
    woofT:R(0,3),jawT:0,sitK:0,snK:0,look:0,acc:0,shown:true,lead:null,pack:[],road:null,s:0,dir:1,side:1,lat:0.5,retryT:0,gsit:false}));});
  for(const P of PACKS){const L=DOGS[P[0]];L.pace=R(1.7,2.05);P.slice(1).forEach((j,k)=>{const f=DOGS[j];f.lead=L;f.gap=1.3+k*1.1;f.lat2=(k%2?-1:1)*R(0.25,0.5);L.pack.push(f);});}
  dogMesh=rig.build(furMat);dogMesh.name='fauna-dogs';scene.add(dogMesh);figFlat(dogMesh);/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter") the skinned dogs, while they stand in for the drawn ones, white all over in Nuit claire, eyes and nose ink: core.js FIG_INKV */
  /* flat (chars2d.js): each breed drawn by the nearest of three dogs (pricked ears, floppy ears, short legs), at its size, in its coat */
  /* (2026-11-30: cuter kits, shorter legs and big heads: ref is the kit's own H + L; the pug, the poodle and the corgi have kits of their own) */
  if(FLAT)for(const d of DOGS){const B=d.B,low=B.H<0.2,own={pug:['dogPug',0.52],poodle:['dogFluff',0.72],corgi:['dogCorgi',0.53]}[B.n],k=own?own[0]:low?'dogLow':/prick|semi/.test(B.ear)?'dogP':'dogF',ref=own?own[1]:low?0.54:0.72;
    d.fb=new Body(seeded(d.i*131+7),{kit:k,scarf:false,s:(B.H+B.L)/ref*(low?1:0.98),look:{a:[0,0,B.c],b:[B.belly??B.c,0,0]}});d.fb.s=(B.H+B.L)/ref;}}
function updateDogs(dt,t,barked){
  if(S.indoor||S.cine||S.npcs===false){if(dogMesh.visible)dogMesh.visible=false;return;}
  const cx=camera.position.x,cz=camera.position.z;let anyShown=false;
  for(const d of DOGS){let dm=Math.hypot(dog.pos.x-d.pos.x,dog.pos.z-d.pos.z);
    if(d.held)d.held(d,dt,dm);/* (2026-12-14, the owner: Pique's last note: a dog the quest holds (questplay.js callback) walks its way, not the town's) */
    else{if(!d.lead&&(dm>165||!d.road)){d.retryT-=dt;if(d.retryT<=0){respawnDog(d,30,150);dm=Math.hypot(dog.pos.x-d.pos.x,dog.pos.z-d.pos.z);}}
    if(d.pos.x<1e4)think(d,dt,dm,barked);}
    const dc=Math.hypot(cx-d.pos.x,cz-d.pos.z),show=dc<90;if(show!==d.shown){d.shown=show;d.root.scale.setScalar(show?1:0);}
    if(!show){if(d.fb)d.fb.hide();continue;}anyShown=true;
    d.pos.y=heightAt(d.pos.x,d.pos.z,d.pos.y+0.5);d.root.position.copy(d.pos);d.root.rotation.y=d.yaw;d.acc+=dt;
    if(d.fb&&d.fb.ready){const b=d.fb,K=PEOPLE.kits[b.kit],gr=d.state==='greet';d.jawT-=dt;
      if(d.state==='sit'||(gr&&d.gsit&&d.spd<0.2))b.play('sit',dt);else if((gr||d.hearT>0)&&d.jawT>0)b.play('bark',dt);/* (Step 4 signals: barking at the horn too) */else if(d.spd>1.35)b.play('run',dt,d.spd/(K.runStride*b.s));else if(d.spd>0.1)b.play('walk',dt,d.spd/(K.stride*b.s));else b.play(d.state==='sniff'?'sniff':'idle',dt);
      b.show(d.pos.x,d.pos.y,d.pos.z,d.yaw,dc);}
    else{const ivl=dc<28?1:dc<60?2:4;if((ff+d.i)%ivl===0){poseDog(d,t,d.acc);d.acc=0;}}
    if(dc<40)shadowAt(d.pos.x,d.pos.y,d.pos.z,d.B.W*2.8,(d.B.L+d.B.ry*2)*1.3,d.yaw);}
  dogMesh.visible=anyShown&&!(DOGS[0]&&DOGS[0].fb&&DOGS[0].fb.ready);}/* (all the breeds are one skinned mesh, 54k triangles: with none of them within 90 m it isn't drawn at all) */

// ============================================================ MONKEYS + BUNNIES (shared builders)
// a monkey's rest pose is upright, arms and legs hanging; every pose sets every joint, so nothing accumulates
function buildMonkey(rig,o={}){const k=o.baby?0.5:1,hk=o.baby?1.5:1,fur=o.fur??0x7a6650,fur2=o.fur2??tint(fur,1.2),face=o.face??0xc98a7c,skin=o.skin??0x4e3c34;
  const root=rig.bone(null),hips=rig.bone(root,0,0.07*k,0);
  rig.part(hips,SPH2,mat(0,0.025*k,-0.012*k,0,0,0,0.078*k,0.07*k,0.072*k),fur);// rump
  rig.part(hips,SPH2,mat(0,0.085*k,0.004*k,0,0,0,0.07*k,0.1*k,0.064*k),fur);// belly and lower back
  const chest=rig.bone(hips,0,0.12*k,0);
  rig.part(chest,SPH2,mat(0,0.05*k,-0.004*k,0,0,0,0.088*k,0.085*k,0.068*k),fur);rig.part(chest,SPH2,mat(0,0.02*k,0.04*k,0,0,0,0.05*k,0.065*k,0.035*k),fur2);
  const neck=rig.bone(chest,0,0.11*k,0.008*k),hr=0.062*k*hk;
  rig.part(neck,SPH2,mat(0,hr*0.9,-hr*0.05,0,0,0,hr,hr*1.02,hr*0.95),fur);// skull
  rig.part(neck,SPH2,mat(0,hr*0.85,-hr*0.02,0,0,0,hr*1.14,hr*0.72,hr*0.88),fur2);// cheek ruff
  rig.part(neck,SPH2,mat(0,hr*0.78,hr*0.6,0,0,0,hr*0.66,hr*0.7,hr*0.4),face);// bare face
  rig.part(neck,SPH2,mat(0,hr*0.5,hr*0.86,0,0,0,hr*0.36,hr*0.26,hr*0.26),face);// muzzle
  rig.part(neck,SPH2,mat(0,hr*1.12,hr*0.72,0,0,0,hr*0.6,hr*0.13,hr*0.22),tint(fur,0.8));// brow ridge
  const er=o.baby?1.35:1;for(const s of [-1,1])rig.part(neck,SPH0,mat(s*hr*0.27,hr*0.88,hr*0.93,0,0,0,hr*0.1*er,hr*0.11*er,hr*0.07),0x120a06);
  rig.part(neck,SPH0,mat(0,hr*0.42,hr*1.1,0,0,0,hr*0.14,hr*0.03,hr*0.04),0x3a1a18);// mouth
  const ears=[];for(const s of [-1,1]){const e=rig.bone(neck,s*hr*0.92,hr*0.95,0);ears.push(e);rig.part(e,SPH2,mat(s*hr*0.06,0,0,0,0,0,hr*0.12,hr*0.24,hr*0.2),face);}
  const arms=[],legs=[];
  for(const s of [-1,1]){const sh=rig.bone(chest,s*0.088*k,0.055*k,0),el=rig.bone(sh,0,-0.14*k,0);
    rig.part(sh,SPH2,mat(0,-0.01*k,0,0,0,0,0.036*k,0.042*k,0.036*k),fur);rig.part(sh,CYL,mat(0,-0.07*k,0,0,0,0,0.026*k,0.15*k,0.026*k),fur);
    rig.part(el,CYL,mat(0,-0.065*k,0,0,0,0,0.021*k,0.135*k,0.021*k),fur);rig.part(el,SPH2,mat(0,-0.14*k,0.006*k,0,0,0,0.021*k,0.03*k,0.016*k),skin);
    if(o.food&&s>0)rig.part(el,SPH2,mat(0,-0.155*k,0.03*k,0,0,0,0.032*k,0.03*k,0.032*k),0xe8841c);/* a mandarin */
    arms.push({sh,el});
    const th=rig.bone(hips,s*0.05*k,0.005*k,0.012*k),sn=rig.bone(th,0,-0.13*k,0);
    rig.part(th,SPH2,mat(0,-0.06*k,0,0,0,0,0.04*k,0.08*k,0.042*k),fur);
    rig.part(sn,CYL,mat(0,-0.055*k,0,0,0,0,0.022*k,0.12*k,0.022*k),fur);rig.part(sn,SPH2,mat(0,-0.118*k,0.026*k,0,0,0,0.022*k,0.015*k,0.05*k),skin);
    legs.push({th,sh:sn});}
  const tail=[],tn=5,seg=0.075*k;let tb=null;
  for(let i=0;i<tn;i++){tb=i?rig.bone(tb,0,0,-seg):rig.bone(hips,0,0,-0.07*k);tail.push(tb);const r=(0.015-i*0.0016)*k;rig.part(tb,CYL,mat(0,0,-seg*0.5,PI/2,0,0,r,seg*1.15,r),i===tn-1?tint(fur,0.75):fur);}
  return {root,hips,chest,neck,ears,arms,legs,tail,k};}
// modes: sit · dangle (on a quay edge, legs swinging) · rail (on a railing's top bar) · lie (on its back) · groom · groomed · scratch · eat · mom.
// look: head yaw toward something (radians, relative to the body) or null for idle glances
function poseMonkey(g,t,mode,look,o){const ph=o.ph||0,k=g.k,{hips,chest,neck,ears,arms,legs,tail}=g;
  const br=Math.sin(t*(o.baby?3.4:2.3)+ph)*0.022;chest.scale.set(1+br*0.6,1+br,1+br);
  hips.rotation.set(0,0,0);hips.position.y=0.058*k;chest.rotation.set(0.12,0,0);neck.rotation.set(-0.05+Math.sin(t*0.31+ph)*0.05,0,0);
  const idle=Math.sin(t*0.21+ph*2)*0.55+Math.sin(t*0.53+ph)*0.2,lw=o.lw??1,hy=look==null?idle:lerp(idle,look,lw),lk=look==null?0:look*lw;/* lw blends idle glances into looking */
  for(let i=0;i<2;i++){const s=i?1:-1;legs[i].th.rotation.set(-2.0,0,s*0.38);legs[i].sh.rotation.set(1.78,0,-s*0.25);arms[i].sh.rotation.set(-0.5,0,s*0.12);arms[i].el.rotation.set(-0.55,0,0);}// sitting: knees up, hands by the knees
  tail[0].rotation.set(-0.5,0.4*Math.sin(t*0.4+ph),0);for(let i=1;i<tail.length;i++)tail[i].rotation.set(0.12,0.3+Math.sin(t*0.7+ph+i*0.8)*0.18,0);// the tail lies behind, curling and swaying
  switch(mode){
    case 'dangle':case 'rail':{const rl=mode==='rail';hips.position.y=(rl?0.04:0.045)*k;chest.rotation.x=0.05;
      for(let i=0;i<2;i++){const s=i?1:-1;legs[i].th.rotation.set(-1.45,0,s*0.12);legs[i].sh.rotation.set(1.45+Math.sin(t*(1.6+(ph%1)*0.4)+ph+i*2.1)*0.42,0,0);
        arms[i].sh.rotation.set(rl?-0.15:0.32,0,s*(rl?0.3:0.42));arms[i].el.rotation.set(rl?-0.5:-0.15,0,0);}
      if(rl){tail[0].rotation.set(-1.45,0,0);for(let i=1;i<tail.length;i++)tail[i].rotation.set(0.05,Math.sin(t*0.9+ph+i*0.7)*0.22,0);}/* hanging down behind the rail */
      else tail[0].rotation.set(-0.12,0.5,0);
      if(o.lean){chest.rotation.z=o.lean*0.16;neck.rotation.z=o.lean*0.22;}break;}
    case 'lie':{hips.position.y=0.08*k;hips.rotation.set(-PI/2+0.06,0,0);chest.rotation.set(0.04,0,0);neck.rotation.set(-0.15,clamp(hy,-1,1)*0.7,0);
      for(let i=0;i<2;i++){const s=i?1:-1;legs[i].th.rotation.set(-1.25,0,s*0.5);legs[i].sh.rotation.set(1.35+(i?Math.sin(t*0.5+ph)*0.25:0),0,0);}// knees up, one swaying
      arms[0].sh.rotation.set(-0.3,0,-1.25);arms[0].el.rotation.set(-0.8,0,0);arms[1].sh.rotation.set(-2.7,0,0.55);arms[1].el.rotation.set(-1.7,0,0);// one arm flopped out, one behind the head
      tail[0].rotation.set(1.45,0.3,0);for(let i=1;i<tail.length;i++)tail[i].rotation.set(0.04,Math.sin(t*0.6+ph+i)*0.12,0);break;}
    case 'groom':{chest.rotation.x=0.5;neck.rotation.set(0.35+Math.sin(t*2.1+ph)*0.08,lk*0.35,0);
      for(let i=0;i<2;i++){const s=i?1:-1;arms[i].sh.rotation.set(-1.2+Math.sin(t*2.6+i*1.9+ph)*0.12,0,-s*0.18);arms[i].el.rotation.set(-0.75+Math.sin(t*4.3+i*2.4+ph)*0.3,0,0);}break;}// picking through the fur in front
    case 'groomed':{chest.rotation.x=0.32;neck.rotation.set(0.55,Math.sin(t*0.2+ph)*0.1+lk*0.35,0);for(let i=0;i<2;i++){arms[i].sh.rotation.set(-0.25,0,(i?1:-1)*0.1);arms[i].el.rotation.set(-0.35,0,0);}break;}
    case 'scratch':{if(((t+ph*3)%7)<4.2){arms[1].sh.rotation.set(-2.55,0,0.45);arms[1].el.rotation.set(-1.65+Math.sin(t*19)*0.38,0,0);neck.rotation.z=-0.3;}break;}// scratches the side of its head, rests, scratches again
    case 'eat':{const c=(t*0.3+ph)%1,u=c<0.4?Math.sin(c/0.4*PI):0;arms[1].sh.rotation.set(lerp(-0.6,-1.4,u),0,lerp(0.12,-0.25,u));arms[1].el.rotation.set(lerp(-0.9,-2.3,u),0,0);
      neck.rotation.x=0.12+u*0.1+(c>0.4?Math.sin(t*10)*0.025:0);break;}// a bite, then chewing
    case 'mom':{const s=o.armS||1,a=arms[s>0?1:0];a.sh.rotation.set(-0.45,0,s*0.95);a.el.rotation.set(-1.0,0,0);chest.rotation.z=-s*0.06;break;}// an arm round the baby
  }
  if(mode!=='lie'&&mode!=='groom'&&mode!=='groomed')neck.rotation.y=hy;
  for(let i=0;i<2;i++){const tw=((t+ph*5+i*1.7)%(o.baby?3.1:5.3))<0.16;ears[i].rotation.set(tw?Math.sin(t*55)*0.3:0,0,0);}}
function buildBunny(rig,o={}){const k=o.baby?0.55:1,hk=o.baby?1.3:1,c=o.color??0x8a6a4e,bel=o.belly??0xe8dccb,el=0.07*k*(o.baby?0.8:1);
  const root=rig.bone(null),body=rig.bone(root,0,0.085*k,-0.01*k);
  rig.part(body,SPH2,mat(0,0.01*k,-0.015*k,-0.3,0,0,0.08*k,0.088*k,0.115*k),c);rig.part(body,SPH2,mat(0,-0.005*k,0.06*k,-0.2,0,0,0.055*k,0.065*k,0.05*k),bel);
  for(const s of [-1,1])rig.part(body,SPH2,mat(s*0.05*k,-0.03*k,-0.05*k,0,0,0,0.04*k,0.055*k,0.075*k),c);// haunches
  rig.part(body,SPH2,mat(0,0,-0.125*k,0,0,0,0.03*k,0.03*k,0.025*k),0xf4f0ea);// cotton tail
  const head=rig.bone(body,0,0.075*k,0.075*k),hr=0.055*k*hk;
  rig.part(head,SPH2,mat(0,0.01*k,0.015*k,0,0,0,hr*0.95,hr*0.9,hr*1.08),c);for(const s of [-1,1])rig.part(head,SPH2,mat(s*hr*0.42,-hr*0.25,hr*0.55,0,0,0,hr*0.42,hr*0.38,hr*0.42),c);// cheeks
  rig.part(head,SPH0,mat(0,-hr*0.12,hr*1.08,0,0,0,hr*0.14,hr*0.1,hr*0.1),0xd88a90);
  const es=o.baby?1.25:1;for(const s of [-1,1])rig.part(head,SPH0,mat(s*hr*0.62,hr*0.2,hr*0.62,0,0,0,hr*0.18*es,hr*0.2*es,hr*0.14),0x0a0606);
  const ears=[];for(const s of [-1,1]){const e=rig.bone(head,s*hr*0.4,hr*0.75,-hr*0.1);ears.push(e);
    rig.part(e,SPH2,mat(s*0.004*k,el,0,0,0,-s*0.12,0.017*k,el*1.05,0.011*k),c);rig.part(e,SPH2,mat(s*0.004*k,el,0.006*k,0,0,-s*0.12,0.011*k,el*0.85,0.006*k),0xd9a0a0);}
  const legs=[];for(const s of [-1,1]){const f=rig.bone(body,s*0.028*k,-0.02*k,0.075*k);rig.part(f,CYL,mat(0,-0.03*k,0,0,0,0,0.011*k,0.06*k,0.011*k),c);rig.part(f,SPH0,mat(0,-0.062*k,0.008*k,0,0,0,0.013*k,0.009*k,0.018*k),bel);legs.push(f);}
  for(const s of [-1,1]){const h=rig.bone(body,s*0.055*k,-0.055*k,-0.035*k);rig.part(h,SPH2,mat(0,-0.022*k,0.03*k,0,0,0,0.02*k,0.013*k,0.058*k),c);legs.push(h);}
  return {root,body,head,ears,legs,k};}
// modes: sit (breathing, nose twitching in bursts, an ear flick now and then) · hop · sleep (ears laid flat)
function poseBunny(g,t,mode,look,o){const ph=o.ph||0,k=g.k;const br=Math.sin(t*(o.baby?4.2:3.2)+ph)*0.03;g.body.scale.set(1+br*0.7,1+br*0.5,1+br*0.6);
  let by=0.085*k,bx=0,hy=look??Math.sin(t*0.27+ph)*0.12,hx=((t*1.3+ph)%3.4)<1.1?Math.sin(t*36)*0.03:0,ea=0,fl=0,hl=0;
  const et=(t+ph*4)%4.7,e0=et<0.15?-Math.sin(et/0.15*PI)*0.5:0;
  if(mode==='hop'){const c=(t*1.5+ph)%1,u=c<0.45?Math.sin(c/0.45*PI):0;by+=u*0.09*k;bx=-u*0.25;fl=-u*0.9;hl=u*1.1;ea=-u*0.5;hx-=u*0.2;}
  else if(mode==='sleep'){ea=-1.15;hx=0.25;hy=0;by-=0.008*k;}
  g.body.position.y=by;g.body.rotation.set(bx,0,0);g.head.rotation.set(hx,hy,0);g.ears[0].rotation.set(ea+e0,0,0);g.ears[1].rotation.set(ea,0,0);
  g.legs[0].rotation.x=g.legs[1].rotation.x=fl;g.legs[2].rotation.x=g.legs[3].rotation.x=hl;}
/* builders for placing still animals at an event: root is a Group to position/rotate; call pose(t,mode) each frame.
   opts: baby (smaller, big head), seed (phase), fur/fur2/face/skin (monkey), color/belly (bunny), food (monkey holds a mandarin) */
const MCLIP={hang:'hang',swing:'swing',howl:'howl',sit:'sit',rail:'sit',mom:'sit',groomed:'sit',dangle:'dangle',lie:'lie',eat:'eat',groom:'groom',scratch:'groom'};
/* flat (chars2d.js) stand-ins for the events' still animals: posed each frame the event shows them, hidden the frame it stops */
const LEASE=new Set();let leaseF=0;const _lp=new THREE.Vector3(),_lq=new THREE.Quaternion(),_ls=new THREE.Vector3(),_le=new THREE.Euler();
function flatStill(kit,opts,clip){const root=new THREE.Group(),b=new Body(seeded(Math.floor((opts.seed??Math.random()*1e4)*97)+3),opts.kind&&kit==='monkey'?primate(opts.kind,opts.baby?0.55:1):{kit,scarf:false,s:opts.baby?(kit==='monkey'?0.55:0.6):1,look:{a:[0,0,opts.fur??opts.color??0],b:[opts.face??0,0,0]}});
  const o={root,mesh:root,bd:b,lt:-9,pose(t,mode='sit'){if(!b.ready)return;root.updateWorldMatrix(true,false);root.matrixWorld.decompose(_lp,_lq,_ls);_le.setFromQuaternion(_lq,'YXZ');b.play(clip(mode),1/60);
    if(b.show(_lp.x,_lp.y,_lp.z,_le.y,Math.hypot(_lp.x-camera.position.x,_lp.z-camera.position.z))){o.lt=leaseF;LEASE.add(o);}}};return o;}
export function makeMonkey(opts={}){if(FLAT)return flatStill('monkey',opts,m=>MCLIP[m]||'sit');const rig=new Rig(),g=buildMonkey(rig,{fur:opts.baby?0x9a8670:undefined,face:opts.baby?0xdea494:undefined,...opts}),mesh=rig.build(furMat),root=new THREE.Group();root.add(mesh);figFlat(mesh);/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter") */
  const o={ph:opts.seed??Math.random()*10,baby:!!opts.baby,armS:opts.armS||1,lean:opts.lean||0};return {root,mesh,bones:g,pose(t,mode='sit',look=null){poseMonkey(g,t,mode,look,o);}};}
export function makeBunny(opts={}){if(FLAT)return flatStill('bunny',opts,m=>m==='hop'||m==='sleep'?m:'sit');const rig=new Rig(),g=buildBunny(rig,opts),mesh=rig.build(furMat),root=new THREE.Group();root.add(mesh);figFlat(mesh);/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter") */
  const o={ph:opts.seed??Math.random()*10,baby:!!opts.baby};return {root,mesh,bones:g,pose(t,mode='sit',look=null){poseBunny(g,t,mode,look,o);}};}

// ---------------------------------------------------------------- the monkeys of Quai des Convoyeurs
// pier frame: T the Port tower (its landmark), u along the pier toward its tip, n across it (+n = the south edge, toward the Grand Quai)
const MK={site:null,mesh:null,list:[],acc:0,alertT:0,chitT:0};
// s: metres back from the tower along the pier · sd: which edge · at: 'rail' (on the top bar), 'edge' (on the coping outside the railing) or metres in from the railing · yaw: out (to the water) / tip / base
const MONK_PLAN=[
  {s:13.5,sd:1,at:'rail',mode:'rail',yaw:'out'},
  {s:16,sd:1,at:'edge',mode:'dangle',yaw:'out'},
  {s:16.46,sd:1,at:'edge',mode:'dangle',yaw:'out',lean:1},
  {s:19.5,sd:1,at:1.7,mode:'lie',yaw:'tip'},
  {s:22,sd:-1,at:1.1,mode:'eat',yaw:'out',food:1},
  {s:26,sd:1,at:1.3,mode:'groomed',yaw:'out'},
  {s:26,sd:1,at:1.62,mode:'groom',yaw:'out'},
  {s:29,sd:-1,at:'rail',mode:'rail',yaw:'out'},
  {s:31.5,sd:-1,at:2.3,mode:'scratch',yaw:'tip'},
  {s:35,sd:1,at:1.55,mode:'mom',yaw:'tip'},
  {s:35,sd:1,at:1.24,mode:'sit',yaw:'tip',baby:1},
  {s:40,sd:-1,at:1.8,mode:'lie',yaw:'base'},
  /* more of the troop, further back along the pier (the user asked for more monkeys) */
  {s:9,sd:-1,at:'edge',mode:'dangle',yaw:'out'},
  {s:9.5,sd:-1,at:'edge',mode:'dangle',yaw:'out',lean:1},
  {s:44,sd:1,at:'rail',mode:'rail',yaw:'out'},
  {s:46.5,sd:1,at:1.4,mode:'scratch',yaw:'base'},
  {s:48,sd:-1,at:1.3,mode:'groomed',yaw:'out'},
  {s:48,sd:-1,at:1.62,mode:'groom',yaw:'out'},
  {s:52,sd:1,at:'edge',mode:'dangle',yaw:'out'},
  {s:55,sd:-1,at:2.0,mode:'eat',yaw:'tip',food:1},
  {s:58,sd:1,at:1.55,mode:'mom',yaw:'base'},
  {s:58,sd:1,at:1.24,mode:'sit',yaw:'base',baby:1},
  {s:61,sd:-1,at:'rail',mode:'rail',yaw:'out'},
  {s:64,sd:1,at:2.4,mode:'lie',yaw:'tip'},
  {s:67,sd:-1,at:'edge',mode:'dangle',yaw:'out'},
  {s:70,sd:1,at:1.5,mode:'sit',yaw:'out'},
];
/* (2026-12-27, the owner: "add more monkey types, spider monkeys, silverback gorillas, albino monkeys and all sorts of monkeys, tall skinny small big strong")
   who sits in which of the places above, by its number (js/primates.js TYPES); the others stay the plain brown ones */
const KIND_AT={0:'capuchin',1:'colobus',2:'colobus',3:'snow',4:'albino',5:'baboon',6:'gelada',7:'emperor',8:'mandrill',9:'chimp',10:'chimp',12:'snub',13:'snub',14:'squirrelmonkey',15:'proboscis',16:'snow',17:'snow',18:'goldlion',19:'chimp',22:'cotton',23:'albino',24:'proboscis'};
/* and the ones out on the open pier, a and d from the middle of their patch along the pier and across it. The gorillas' patch: the old silverback walks up and down before his family */
const APES=[
  {k:'silverback',a:0,d:-2.2,mode:'patrol'},{k:'gorilla',a:-1.5,d:0.6,mode:'eat',yaw:0.5},{k:'gorilla',a:-0.4,d:1.3,mode:'sit',yaw:0.1,s:0.42},{k:'gorilla',a:0.8,d:0.7,mode:'groom',yaw:-1.1},{k:'whitegorilla',a:-3.1,d:-0.3,mode:'sit',yaw:0.4},{k:'gorilla',a:-3.6,d:1.9,mode:'lie',yaw:1.2,s:0.8}];
/* the climbing frame: h over the ground, 'bar' the bars overhead, 'top' on top of them, 'deck' the platform */
const FRAME=[
  {k:'spider',a:-1.5,d:0,h:'bar',mode:'swing'},{k:'gibbon',a:0.5,d:0,h:'bar',mode:'swing'},{k:'gibbonblack',a:-0.5,d:0.55,h:'bar',mode:'hang'},{k:'spiderred',a:1.5,d:-0.5,h:'bar',mode:'hang'},
  {k:'howler',a:-2.5,d:0.75,h:'top',mode:'howl'},{k:'albinocapuchin',a:-0.9,d:-1,h:'top',mode:'dangle'},{k:'capuchin',a:-0.5,d:-1,h:'top',mode:'dangle'},{k:'goldlion',a:1.1,d:-1,h:'top',mode:'dangle'},{k:'emperor',a:2.5,d:0.6,h:'top',mode:'eat'},{k:'cotton',a:2.5,d:0.2,h:'top',mode:'sit'},
  {k:'orang',a:4.2,d:0.1,h:'deck',mode:'sit'},{k:'spider',a:-3.9,d:0.9,mode:'groom',yaw:0.9},{k:'mandrill',a:1.4,d:1.9,mode:'sit',yaw:0.2},{k:'baboon',a:-1.6,d:2.0,mode:'eat',yaw:-0.3}];
const BAR=2.75,DECK=1.25;
/* a level, empty patch of the pier, w along it by q across, nearest to s metres back from the tower */
function patch(st,s0,w,q,not){const {T,u,n}=st;let best=null,bs=1e9;for(let s=8;s<74;s+=1)for(let d=-7;d<=7;d+=0.7){const cx=T[0]-u[0]*s+n[0]*d,cz=T[1]-u[1]*s+n[1]*d,c=Math.abs(s-s0)+Math.abs(d)*0.8;if(c>=bs||not&&Math.hypot(cx-not[0],cz-not[1])<not[2])continue;
    let lo=1e9,hi=-1e9,ok=true;for(let i=-3;i<=3&&ok;i++)for(let j=-2;j<=2&&ok;j++){const x=cx-u[0]*i/3*w/2+n[0]*j/2*q/2,z=cz-u[1]*i/3*w/2+n[1]*j/2*q/2,h=heightAt(x,z);lo=Math.min(lo,h);hi=Math.max(hi,h);if(hi-lo>0.16||maskAt(x,z)===M.WATER||solidAt(x,z,h+0.4,0.35))ok=false;}
    if(ok){bs=c;best=[cx,cz,lo,hi];}}return best;}
/* the frame itself: six posts, two long rails, a bar every metre, a deck with a ladder at one end, ropes and a tyre */
function buildFrame(st,C){const K=new Kit(),{u}=st,ry=Math.atan2(-u[1],u[0]),W=[0xb98a54,0xa87a48,0xc79a62],ROPE=0xd9c7a0,DK=0x26282c,y0=C[2]-0.1-C[3];K.M=at_(C[0],C[3],C[1],ry);
  const w=(a,d)=>[C[0]+u[0]*a+st.n[0]*d,C[1]+u[1]*a+st.n[1]*d],post=(a,d,h)=>{K.rod([a,y0,d],[a,h,d],0.075,W[1],8);K.ball(a,h,d,0.085,0xc8402f);const [x,z]=w(a,d);addObb(x,z,0.09,0.09,ry,C[3]+h,C[3]-0.4);};
  for(const a of [-3,0,3])for(const d of [-1,1])post(a,d,BAR+0.12);for(const d of [-1,1])K.rod([-3.15,BAR,d],[3.15,BAR,d],0.055,W[0],8);
  for(let i=-5;i<=5;i++)K.rod([i*0.5,BAR-0.0,-1],[i*0.5,BAR-0.0,1],i%2?0.028:0.036,i%2?0xc4cad0:W[2],6);
  for(const d of [-1,1])for(const s of [-1,1])K.rod([s*3,BAR-0.75,d],[s*2.3,BAR,d],0.04,W[2],6);
  /* the deck, a step ladder up to it, a rail round it */
  for(const d of [-0.85,0.85])post(5.2,d,DECK+0.75);for(let i=0;i<9;i++)K.box(3.12+i*0.25,DECK-0.04,0,0.235,0.07,2,W[i%3]);K.rod([3,DECK-0.1,-0.95],[5.3,DECK-0.1,-0.95],0.05,W[1]);K.rod([3,DECK-0.1,0.95],[5.3,DECK-0.1,0.95],0.05,W[1]);
  for(const d of [-0.95,0.95])K.rod([3,DECK+0.6,d],[5.2,DECK+0.6,d*0.9],0.03,ROPE);{const [x,z]=w(4.15,0);addObb(x,z,1.1,1,ry,C[3]+DECK,C[3]+DECK-0.12);}
  for(const d of [-0.3,0.3])K.rod([5.95,y0,d],[5.25,DECK,d],0.035,W[1]);for(let i=1;i<5;i++){const t=i/5;K.rod([5.95-0.7*t,DECK*t,-0.3],[5.95-0.7*t,DECK*t,0.3],0.025,W[2]);}
  /* a knotted rope, a tyre on two ropes, a net at the other end */
  K.rod([2,BAR,0.4],[2,0.35,0.42],0.022,ROPE);for(let i=0;i<4;i++)K.ball(2,0.5+i*0.5,0.41,0.05,ROPE);
  for(const s of [-1,1])K.rod([2.5+s*0.02,BAR,-0.45],[2.5+s*0.22,1.12,-0.45],0.016,ROPE);for(let i=0;i<14;i++){const p=q=>{const g=q*TAU/14;return [2.5+Math.cos(g)*0.33,0.85+Math.sin(g)*0.33,-0.45];};K.rod(p(i),p(i+1),0.095,DK,8);}
  for(let i=0;i<=5;i++)K.rod([-3-0.02,BAR,-1+i*0.4],[-3.75,y0+0.1,-1+i*0.4],0.017,ROPE,4);for(let j=1;j<7;j++){const t=j/7;K.rod([-3-0.75*t,BAR*(1-t),-1],[-3-0.75*t,BAR*(1-t),1],0.017,ROPE,4);}
  /* a crate of bananas by the deck */
  K.box(3.1,0.16,1.5,0.62,0.3,0.42,W[0]);for(let i=0;i<9;i++){const a=2.88+(i%5)*0.11,z=1.42+(i>4?0.14:0);K.rod([a,0.33,z-0.07],[a+0.02,0.39,z],0.022,0xf2d23a);K.rod([a+0.02,0.39,z],[a,0.34,z+0.08],0.022,0xe6c02e);}
  K.M=null;const L=K.build('monkeyframe').all;for(const m of L){m.updateMatrix();scene.add(m);m.updateMatrixWorld(true);}return L;}
function placeApes(st,place){const {u,n}=st,add=(C,P,y0,i)=>{const x=C[0]+u[0]*P.a+n[0]*P.d,z=C[1]+u[1]*P.a+n[1]*P.d,y=P.h==='bar'?C[3]+BAR-0.03:P.h==='top'?C[3]+BAR+0.04:P.h==='deck'?C[3]+DECK:heightAt(x,z),out=Math.atan2(n[0],n[1]);
    const m={k:P.k,mode:P.mode,h:P.h,x,y,z,gy:heightAt(x,z),yaw:out+(P.yaw||0)+(P.d<0&&P.h==='top'?PI:0),ph:R(0,10),look:0,lw:0,s:P.s||1,fb:new Body(seeded(i*71+5),primate(P.k,P.s||1))};if(P.mode==='patrol'){m.home=[x,z];m.t=4;m.leg=1;m.sp=0;m.bt=0;}place.push(m);};
  const G=patch(st,24,8.5,5);if(G)APES.forEach((P,i)=>add(G,P,0,i));const F=patch(st,42,10,5,G&&[G[0],G[1],11]);if(F){MK.frame=buildFrame(st,F);FRAME.forEach((P,i)=>add(F,P,0,i+20));}MK.at={G,F};}
/* the silverback: up and down on his knuckles, a rest at each end; when Miko comes close he gets up and beats his chest */
function patrol(m,at,d,st){const {u}=st;m.t-=at;m.bt-=at;
  if(m.st==='beat'){if(m.t<0){m.st='sit';m.t=5;}else{m.yaw+=angDiff(m.yaw,Math.atan2(dog.pos.x-m.x,dog.pos.z-m.z))*Math.min(1,at*5);if((m.th=(m.th||0)-at)<0&&m.t<2.3){m.th=0.24;audioQ.push(['stamp',m.x,m.z]);}return m.t>2.3?'stand':'beat';}}
  if(d<6&&m.bt<0&&Math.abs(dog.pos.y-m.y)<1.5){m.st='beat';m.t=2.9;m.bt=14;return 'stand';}
  if(m.st==='walk'){const tx=m.home[0]+u[0]*2.7*m.leg,tz=m.home[1]+u[1]*2.7*m.leg,dx=tx-m.x,dz=tz-m.z,l=Math.hypot(dx,dz);if(l<0.15||m.t<-14){m.st='sit';m.t=R(5,10);m.leg*=-1;return 'sit';}
    const a=angDiff(m.yaw,Math.atan2(dx,dz));m.yaw+=clamp(a,-1.4*at,1.4*at);const v=0.62*Math.max(0,Math.cos(a));if(d>1.1){m.x+=Math.sin(m.yaw)*v*at;m.z+=Math.cos(m.yaw)*v*at;m.y=damp(m.y,heightAt(m.x,m.z),8,at);m.sp=v;return 'walk';}m.sp=0;return 'idle';}
  if(m.t<0){m.st='walk';m.t=0;}return m.t<1?'idle':'sit';}
function monkeySite(){const lm=LANDMARKS.find(l=>/Tour du Port/i.test(l.name));const T=lm?[lm.x,lm.z]:[507.1,99.0];const u=[0.9949,-0.1006];return {T,u,n:[-u[1],u[0]]};}
// march out from the pier's axis: the quay railing is the last solid entered within ~2 m of the first water cell (its barrier OBB,
// ±0.14 m round the railing, which stands 0.15 m in from the quay line; the coping's face is 0.6 m out from it)
function probeEdge(st,s,sd){const {T,u,n}=st,ax=T[0]-u[0]*s,az=T[1]-u[1]*s,y0=heightAt(ax,az);let dW=null,hit=null,inS=false;
  for(let d=1;d<15;d+=0.08){const x=ax+n[0]*sd*d,z=az+n[1]*sd*d,sol=solidAt(x,z,y0+0.55,0);if(sol&&!inS&&(dW===null||d<dW+1))hit=d;inS=sol;if(dW===null&&maskAt(x,z)===M.WATER)dW=d;if(dW!==null&&d>dW+1)break;}
  if(dW===null)dW=7.3;const dR=hit!==null&&hit>dW-2.2&&hit<dW+1?hit+0.14:null,rail=dR??dW-0.1;
  return {ax,az,rail,hasRail:dR!==null,edge:dR!==null?dR+0.72:dW+0.45,yD:heightAt(ax+n[0]*sd*(rail-1),az+n[1]*sd*(rail-1))};}
function buildMonkeys(){const st=MK.site,rig=new Rig(),place=[];const FUR=[0x7a6650,0x8a7458,0x6e5a46,0x84705a,0x75604c,0x806a52],FACE=[0xc98a7c,0xd49484,0xb87a6e,0xcf8e80];
  MONK_PLAN.forEach((P,i)=>{const pr=probeEdge(st,P.s,P.sd),{n,u}=st;let dn,y;
    if(P.at==='rail'){dn=pr.hasRail?pr.rail:pr.edge-0.1;y=pr.yD+(pr.hasRail?1.06:0);}
    else if(P.at==='edge'){dn=pr.edge-0.1;y=pr.yD;}
    else{dn=pr.rail-P.at;for(let j=0;j<5;j++){const x=pr.ax+n[0]*P.sd*dn,z=pr.az+n[1]*P.sd*dn;if(!solidAt(x,z,heightAt(x,z)+0.3,0.2))break;dn-=0.4;}y=null;}
    const x=pr.ax+n[0]*P.sd*dn,z=pr.az+n[1]*P.sd*dn;if(y===null)y=heightAt(x,z);
    const out=Math.atan2(n[0]*P.sd,n[1]*P.sd),tip=Math.atan2(u[0],u[1]),yaw=P.yaw==='out'?out:P.yaw==='tip'?tip:tip+PI;
    const g=FLAT?null:buildMonkey(rig,{baby:P.baby,food:P.food,fur:P.baby?0x9a8670:FUR[i%FUR.length],face:P.baby?0xdea494:FACE[i%FACE.length]});
    /* which arm reaches for the baby: the side of the body the railing is on */
    const lx=Math.cos(yaw),lz=-Math.sin(yaw),armS=(n[0]*P.sd*lx+n[1]*P.sd*lz)>0?1:-1;
    const kd=FLAT&&KIND_AT[i];place.push({g,k:kd||'',mode:P.mode,x,y,z,yaw,ph:R(0,10),look:0,lw:0,lean:P.lean||0,armS,baby:!!P.baby,fb:kd?new Body(seeded(i*53+11),primate(kd,P.baby?0.5:1)):FLAT?new Body(seeded(i*53+11),{kit:'monkey',scarf:false,s:P.baby?0.55:1,look:{a:[0,0,P.baby?0x9a8670:FUR[i%FUR.length]],b:[P.baby?0xdea494:FACE[i%FACE.length],0,0]}}):null});});
  if(FLAT)try{placeApes(st,place);}catch(e){console.error('[fauna] apes failed:',e);FAUNA.err=String(e&&e.stack||e);}
  MK.built=true;if(FLAT){MK.mesh=new THREE.Group();for(const m of place)MK.list.push(m);FAUNA.monkeys=MK;return;}/* (flat: no skinned troop at all) */
  MK.mesh=rig.build(furMat);MK.mesh.name='fauna-monkeys';scene.add(MK.mesh);figFlat(MK.mesh);/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter") */
  for(const m of place){m.g.root.position.set(m.x,m.y,m.z);m.g.root.rotation.y=m.yaw;MK.list.push(m);}/* placed only after binding: the rest pose is at the origin */
  FAUNA.monkeys=MK;}
const _mkF=new THREE.Frustum(),_mkM=new THREE.Matrix4(),_mkS=new THREE.Sphere();
function updateMonkeys(dt,t,barked){const st=MK.site;if(!st)return;const dc=Math.hypot(camera.position.x-st.T[0],camera.position.z-st.T[1]);
  if(!MK.mesh){if(dc>400||S.indoor)return;try{buildMonkeys();}catch(e){console.error('[fauna] monkeys failed:',e);FAUNA.err=String(e&&e.stack||e);MK.site=null;return;}}// built the first time the camera comes within 400 m
  /* (the troop is one skinned mesh of 154k triangles that three can't cull: past 230 m it is a few pixels, and outside the view it isn't drawn
     or posed at all) */
  _mkF.setFromProjectionMatrix(_mkM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));_mkS.center.set(st.T[0],dog.pos.y,st.T[1]);_mkS.radius=60;
  const on=dc<230&&!S.indoor&&!S.cine&&_mkF.intersectsSphere(_mkS);if(MK.mesh.visible!==on)MK.mesh.visible=on;if(!on){if(FLAT)for(const m of MK.list)m.fb.hide();return;}
  if(dc<90)for(const m of MK.list){if(m.gy===undefined&&dc>=45||Math.hypot(camera.position.x-m.x,camera.position.z-m.z)>45)continue;const r=m.gy!==undefined?(/gorilla|silver|orang/.test(m.k)?0.62:0.34)*(m.s||1):m.baby?0.2:0.36;shadowAt(m.x,m.h==='deck'?m.y:m.gy!==undefined?m.st?m.y:m.gy:m.y-(m.mode==='rail'?1.06:0),m.z,r,m.mode==='lie'?r*1.6:r,m.yaw);}
  MK.acc+=dt;const ivl=dc<70?1:dc<160?2:4;if(ff%ivl)return;const at=MK.acc;MK.acc=0;
  if(barked&&Math.hypot(dog.pos.x-st.T[0],dog.pos.z-st.T[1])<70)MK.alertT=4;MK.alertT-=at;MK.chitT-=at;
  for(const m of MK.list){const dx=dog.pos.x-m.x,dz=dog.pos.z-m.z,d=Math.hypot(dx,dz);
    const want=(d<12||(MK.alertT>0&&d<40))&&Math.abs(dog.pos.y-m.y)<5?clamp(angDiff(m.yaw,Math.atan2(dx,dz)),-1.3,1.3):null;// heads turn to follow Miko
    m.lw=damp(m.lw,want!==null?1:0,want!==null?4:1.2,at);if(want!==null)m.look=damp(m.look,want,5,at);
    if(m.fb&&m.mode==='patrol'){const c=patrol(m,at,d,st);m.fb.play(c,at,c==='walk'?(m.sp||0.5)/((PEOPLE.kits[m.fb.kit]||{}).stride||1):1);m.fb.show(m.x,m.y,m.z,m.yaw,dc);}
    else if(m.fb){m.fb.play(MCLIP[m.mode]||'sit',at);m.fb.show(m.x,m.y-(m.mode==='dangle'?0.02:0),m.z,m.yaw+(m.h==='bar'?0:m.look*m.lw*0.6),dc);}else poseMonkey(m.g,t,m.mode,m.look,m);
    if(d<2.6&&MK.chitT<=0){audioQ.push(['chitter',m.x,m.z]);MK.chitT=R(4,8);}}}

// ---------------------------------------------------------------- entry points
/* the herds' meshes, for FIG.roots (the outline styles draw figures from these) */
export function faunaRoots(){const o=[];if(dogMesh&&dogMesh.visible)o.push(dogMesh);if(MK.mesh&&MK.mesh.visible)o.push(MK.mesh);return o;}
export function initFauna(){if(FAUNA.ready)return;FAUNA.ready=true;
  try{PED=pedIndex();buildDogs();for(const d of DOGS)if(!d.lead)respawnDog(d,12,110);MK.site=monkeySite();}
  catch(e){console.error('[fauna] init failed:',e);FAUNA.err=String(e&&e.stack||e);}}
export function updateFauna(dt,t){if(!FAUNA.ready)initFauna();ff++;leaseF++;for(const o of LEASE)if(o.lt<leaseF-2){o.bd.hide();LEASE.delete(o);}
  const barked=events.bark||dog.barkT>barkPrev+1e-3;barkPrev=dog.barkT;barkSfxT-=dt;/* (barkT jumps up on a bark: works whatever the call order) */
  if(dogMesh)updateDogs(dt,t,barked);updateMonkeys(dt,t,barked);}
