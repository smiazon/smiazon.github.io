// Fractal trees (2026-12-21, the owner: "perfect the nature vibe"): the procedural trees (actors.js: the conifers everywhere, any tree
// outside the play area, every tree before the scans load) and the far trees, grown from a seed. A trunk, then limbs that fork into
// limbs: each fork turned by the golden angle, each limb shorter and thinner than its parent, bent toward the light or drooping, pruned
// to its species' crown. At every twig (and along the last limbs) a spray of crossed leaf cards cut from a small canvas leaf atlas
// (alpha-masked: foliage.js gives them their soft edge, the sun through them, the sky and the lawn's bounce); inside, more sprays,
// darker, so a crown reads full. Five species: oak (broad, spreading), maple (round, dense), elm (a vase), spruce (whorled tiers, drooping),
// white pine (layered, open) and the Lombardy poplar (a spindle). The far copy: a trunk and the crown's main clumps where the fractal put
// them (as many triangles as the old far trees). Unit space: a tree is 1 tall, its crown about 0.42 across each way (the instance
// scales it, as before). Depends on three only.
import * as THREE from 'three';
const V3=THREE.Vector3,TAU=Math.PI*2,GOLD=2.39996,UP=new V3(0,1,0);

// ---------------------------------------------------------------- the leaf atlas: 512 × 256, three regions
//   A [0,256): a broadleaf spray, B [256,384): a conifer spray (needles), C [384,512): a solid leaf mass (alpha 1, spare).
// Painted in near-greys (each tree's own colour tints them); the see-through pixels carry the leaves' own colour, so the mips never fringe dark.
let ATLAS=null;export const ATLAS_AVG=new THREE.Color(0.75,0.8,0.62);
export function leafAtlas(){if(ATLAS)return ATLAS;const W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');let sd=7177;const rnd=(a,b)=>{sd=(sd*16807)%2147483647;return a+(b-a)*sd/2147483647;};
  const col=(L,y=0)=>{const r=Math.round(255*Math.min(1,L*(0.9+y*0.12))),gg=Math.round(255*Math.min(1,L)),b=Math.round(255*Math.min(1,L*(0.84-y*0.14)));return `rgb(${r},${gg},${b})`;};
  const leaf=(x,y,a,len,wid,L,yl)=>{g.save();g.translate(x,y);g.rotate(a);const p=new Path2D();p.moveTo(0,0);p.bezierCurveTo(wid*0.9,-len*0.18,wid*0.75,-len*0.72,0,-len);p.bezierCurveTo(-wid*0.75,-len*0.72,-wid*0.9,-len*0.18,0,0);
    const gr=g.createLinearGradient(-wid*0.5,0,wid*0.5,0);gr.addColorStop(0,col(L*0.82,yl));gr.addColorStop(0.5,col(L,yl));gr.addColorStop(1,col(L*0.9,yl));g.fillStyle=gr;g.fill(p);
    g.strokeStyle=col(Math.min(1,L*1.18),yl+0.3);g.lineWidth=Math.max(0.8,wid*0.07);g.beginPath();g.moveTo(0,-1);g.lineTo(0,-len*0.92);g.stroke();/* the midrib */
    g.lineWidth=Math.max(0.5,wid*0.035);for(let k=1;k<5;k++){const t=k/5;g.beginPath();g.moveTo(0,-len*t);g.lineTo(wid*0.32,-len*(t+0.1));g.moveTo(0,-len*t);g.lineTo(-wid*0.32,-len*(t+0.1));g.stroke();}
    g.restore();};
  const twig=(pts,w,L)=>{g.strokeStyle=col(L*0.55,0.6);g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const q of pts.slice(1))g.lineTo(q[0],q[1]);g.stroke();};
  const clip=(x,w)=>{g.restore();g.save();g.beginPath();g.rect(x,0,w,H);g.clip();};g.save();/* (each region drawn inside its own bounds) */
  // A: a spray: a twig up the middle with two side twigs, leaves alternating up them
  clip(0,256);{const stem=(x0,y0,a0,len,n,sz)=>{const pts=[[x0,y0]];let x=x0,y=y0,a=a0;for(let i=0;i<n;i++){a+=rnd(-0.12,0.12);x+=Math.sin(a)*len/n;y-=Math.cos(a)*len/n;pts.push([x,y]);}twig(pts,2.2,0.8);
      for(let i=1;i<pts.length;i++){const [px,py]=pts[i],sd2=i%2?1:-1,f=i/pts.length;const ll=sz*(0.75+0.35*Math.sin(f*3.0))*rnd(0.85,1.1);leaf(px,py,a+sd2*rnd(0.7,1.05),ll,ll*rnd(0.42,0.55),rnd(0.62,0.95),rnd(-0.3,0.8));}
      leaf(x,y,a+rnd(-0.15,0.15),sz*0.9,sz*0.45,rnd(0.7,0.95),rnd(0,0.6));return pts;};
    const P=stem(128,252,rnd(-0.08,0.08),190,7,50);stem(P[2][0],P[2][1],-0.75,105,4,40);stem(P[3][0],P[3][1],0.72,100,4,40);stem(P[5][0],P[5][1],-0.5,60,2,34);}
  // B: a conifer spray: a twig up the middle, needles both ways along it, toward its tip; a side twig each way
  clip(256,128);{const ox=256;const spr=(x0,y0,a0,len,nl)=>{let x=x0,y=y0;const n=Math.round(len/3);for(let i=0;i<n;i++){const f=i/n,a=a0;x+=Math.sin(a)*3;y-=Math.cos(a)*3;
        for(const s of [-1,1]){const na=a+s*rnd(0.7,1.0),l=nl*(1-0.35*f)*rnd(0.8,1.15),L=rnd(0.5,0.85);g.strokeStyle=col(L,rnd(-0.2,0.3));g.lineWidth=rnd(2.2,3.0);g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(na)*l,y-Math.cos(na)*l);g.stroke();}}
      twig([[x0,y0],[x,y]],2.4,0.7);return [x,y];};
    spr(ox+64,254,0,236,26);spr(ox+64,170,-0.55,85,17);spr(ox+64,150,0.55,85,17);spr(ox+64,90,-0.5,50,13);spr(ox+64,80,0.5,50,13);}
  // C: a solid mass of leaves (the cores), dark between
  clip(384,128);{const ox=384;g.fillStyle=col(0.4,0.1);g.fillRect(ox,0,128,256);for(let i=0;i<260;i++){const ll=rnd(14,26);leaf(ox+rnd(-6,134),rnd(-6,262),rnd(0,TAU),ll,ll*0.5,rnd(0.45,0.9),rnd(-0.2,0.7));}}
  g.restore();const im=g.getImageData(0,0,W,H),d=im.data;
  // the see-through pixels take the leaves' mean colour (alpha-weighted), region by region; and the mean of A, linear, for realtrees.js
  for(const [x0,x1] of [[0,256],[256,384]]){let r=0,gg=0,b=0,w=0;for(let y=0;y<H;y++)for(let x=x0;x<x1;x++){const i=(y*W+x)*4,a=d[i+3]/255;if(a>0.5){r+=d[i]*a;gg+=d[i+1]*a;b+=d[i+2]*a;w+=a;}}
    if(!w)continue;r/=w;gg/=w;b/=w;if(x0===0)ATLAS_AVG.setRGB(...[r,gg,b].map(v=>Math.pow(v/255,2.2)));
    for(let y=0;y<H;y++)for(let x=x0;x<x1;x++){const i=(y*W+x)*4,a=d[i+3];if(a<255){const k=a/255;d[i]=Math.round(d[i]*k+r*(1-k));d[i+1]=Math.round(d[i+1]*k+gg*(1-k));d[i+2]=Math.round(d[i+2]*k+b*(1-k));}}}
  const t=new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)),W,H,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
  return ATLAS=t;}

// ---------------------------------------------------------------- shared pieces
/* a region of the atlas: the geometry's own uv (0..1, v up) mapped into [x, y, w, h] pixels (the data texture's first row is v = 0: the canvas top) */
function uvTo(g,x,y,w,h){const ua=g.attributes.uv;for(let i=0;i<ua.count;i++){const u=ua.getX(i),v=ua.getY(i);ua.setXY(i,(x+u*w)/512,(y+(1-v)*h)/256);}return g;}
const CARD_A=uvTo(new THREE.PlaneGeometry(1,1).translate(0,0.5,0),2,2,252,252),CARD_B=uvTo(new THREE.PlaneGeometry(1,1).translate(0,0.5,0),258,2,124,252);
const TCYL=new THREE.CylinderGeometry(0.62,1,1,6,1).translate(0,0.5,0),TCYL4=new THREE.CylinderGeometry(0.62,1,1,4,1,true).translate(0,0.5,0);
const LBLOB=new THREE.IcosahedronGeometry(1,0),SNOWB=new THREE.IcosahedronGeometry(1,0),TCONE=new THREE.ConeGeometry(1,1,9,1).translate(0,0.5,0);
const TTRUNK=(()=>{const g=new THREE.CylinderGeometry(0.82,1,1,10,5).translate(0,0.5,0);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),a=Math.atan2(z,x),k=1+0.07*Math.sin(a*3+y*7)+0.05*Math.sin(a*7-y*11);pa.setXYZ(i,x*k,y,z*k);}g.computeVertexNormals();return g;})();
const TROOT=(()=>{const g=new THREE.CylinderGeometry(1,1,1,14,3).translate(0,0.5,0);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),a=Math.atan2(z,x),lobe=Math.max(0,Math.sin(a*5+1.3)),f=1+(1-y)*(1-y)*(0.5+0.9*lobe);pa.setXYZ(i,x*f,y-0.15,z*f);}g.computeVertexNormals();return g;})();
const NONIDX=new WeakMap();const flat=g=>{if(!g.index)return g;let f=NONIDX.get(g);if(!f){f=g.toNonIndexed();NONIDX.set(g,f);}return f;};
const _e=new THREE.Euler(),_q=new THREE.Quaternion();
const mat=(x,y,z,rx,ry,rz,sx,sy,sz)=>{_e.set(rx,ry,rz,'YXZ');_q.setFromEuler(_e);return new THREE.Matrix4().compose(new V3(x,y,z),_q,new V3(sx,sy,sz));};
/* merged, non-indexed, vertex-coloured (as actors.js mergeC): {g, m, c (grey or hex), vr (bark tiling along a limb)} */
function merge(list){for(const it of list)it.g=flat(it.g);let n=0;for(const it of list)n+=it.g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;const nm=new THREE.Matrix3(),v=new V3(),col=new THREE.Color();
  for(const it of list){const g=it.g,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv;nm.getNormalMatrix(it.m);col.set(it.c);if(it.k!==undefined)col.multiplyScalar(it.k);
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(it.m);P[(o+i)*3]=v.x;P[(o+i)*3+1]=v.y;P[(o+i)*3+2]=v.z;v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N[(o+i)*3]=v.x;N[(o+i)*3+1]=v.y;N[(o+i)*3+2]=v.z;
      C[(o+i)*3]=col.r;C[(o+i)*3+1]=col.g;C[(o+i)*3+2]=col.b;if(ua){U[(o+i)*2]=ua.getX(i);U[(o+i)*2+1]=ua.getY(i)*(it.vr||1);}}o+=pa.count;}
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(P,3));out.setAttribute('normal',new THREE.BufferAttribute(N,3));out.setAttribute('color',new THREE.BufferAttribute(C,3));out.setAttribute('uv',new THREE.BufferAttribute(U,2));out.computeBoundingSphere();return out;}
function limb(list,a,b,r,g=TCYL){const d=new V3().subVectors(b,a),L=d.length();if(L<1e-5)return;const q=new THREE.Quaternion().setFromUnitVectors(UP,d.multiplyScalar(1/L));
  list.push({g,m:new THREE.Matrix4().compose(a.clone(),q,new V3(r,L,r)),c:0xffffff,vr:Math.max(0.4,L*6)});}
const perp=d=>new V3().crossVectors(d,Math.abs(d.y)<0.92?UP:new V3(1,0,0)).normalize();
/* a card: its foot at p, up along d, turned th about d, w wide and h tall */
function card(list,G,p,d,th,w,h,k){const Y=d.clone().normalize(),X=perp(Y).applyAxisAngle(Y,th),Z=new V3().crossVectors(X,Y);
  const m=new THREE.Matrix4().makeBasis(X,Y,Z).scale(new V3(w,h,1));m.setPosition(p.x-Y.x*h*0.12,p.y-Y.y*h*0.12,p.z-Y.z*h*0.12);list.push({g:G,m,c:0xffffff,k});}

// ---------------------------------------------------------------- species (unit space). env(y): the crown's radius at height y (0 above it)
const ell=(y0,y1,r,p=1)=>y=>{if(y<y0||y>y1)return 0;const t=(y-y0)/(y1-y0)*2-1;return r*Math.pow(Math.max(0,1-t*t),0.5*p);};
export const SPECIES={
  oak:{type:0,tr:0.036,trunk:[0.13,0.12,0.1],limbs:[4,5],L0:0.3,lenK:0.7,radK:0.6,levels:3,kids:[2,3],ang:[0.95,0.7,0.65,0.6],out:0.35,up:[0.02,0.05,0.12,0.2],along:0.45,leaf:0.15,env:ell(0.3,1.0,0.44,0.8),shade:[0.74,1.06]},
  maple:{type:0,tr:0.032,trunk:[0.12,0.11,0.09],limbs:[3,4],lead:1,L0:0.28,lenK:0.72,radK:0.62,levels:3,kids:[3,3],ang:[0.62,0.62,0.6,0.55],out:0.18,up:[0.12,0.14,0.16,0.22],along:0.4,leaf:0.14,env:ell(0.26,1.0,0.38,1.1),shade:[0.76,1.08]},
  elm:{type:0,tr:0.03,trunk:[0.12,0.12,0.09],limbs:[3,4],L0:0.34,lenK:0.72,radK:0.62,levels:3,kids:[2,3],ang:[0.42,0.5,0.62,0.7],out:0.22,up:[0.3,0.12,-0.04,-0.14],along:0.5,leaf:0.14,env:y=>y<0.25||y>1?0:0.44*Math.pow(Math.min(1,(y-0.25)/0.6),0.6)*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(y-0.82)/0.18),2))),shade:[0.74,1.06]},
  poplar:{type:2,tr:0.022,col:1,leaf:0.1,env:y=>y<0.08||y>1?0:0.14*Math.pow(Math.sin(Math.PI*(y-0.08)/0.92),0.7),shade:[0.74,1.04]},
  spruce:{type:1,tr:0.026,con:1,whorls:9,nb:[5,6],droop:-0.28,tipUp:0.25,side:0.5,env:y=>y<0.1||y>1?0:0.32*(1-(y-0.1)/0.9),shade:[0.6,0.95]},
  pine:{type:1,tr:0.028,con:1,whorls:6,nb:[3,5],droop:-0.05,tipUp:0.4,side:0.6,env:y=>y<0.3||y>1?0:0.3*Math.pow(Math.max(0,1-Math.pow((y-0.66)/0.36,2)),0.6),open:1,shade:[0.62,0.98]},
};
const inEnv=(sp,p,slack=1)=>{const r=sp.env(p.y);return r>0&&Math.hypot(p.x,p.z)<=r*slack;};

function seeded(seed){let sd=(seed*9301+49297)%233280;return (a,b)=>{sd=(sd*9301+49297)%233280;return a+(b-a)*sd/233280;};}

// a broadleaf: trunk to the fork, main limbs out of it, each forking `levels` times; tips and the last limbs carry sprays
function broadleaf(sp,rnd){const wood=[],leaf=[],tips=[],forks=[];
  wood.push({g:TROOT,m:mat(0,0,0,0,rnd(0,6),0,sp.tr,0.06,sp.tr),c:0xffffff,vr:0.4});
  let p=new V3(),r=sp.tr;for(const len of sp.trunk){const q=new V3(p.x+rnd(-0.02,0.02),p.y+len,p.z+rnd(-0.02,0.02));limb(wood,p,q,r,TTRUNK);p=q;r*=0.82;}
  const br=(a,d,L,rr,lev)=>{let e=a.clone().addScaledVector(d,L);for(let k=0;k<5&&!inEnv(sp,e);k++){L*=0.72;e=a.clone().addScaledVector(d,L);}
    const m=a.clone().addScaledVector(d,L*0.5),d2=d.clone();d2.y+=sp.up[Math.min(lev,3)];d2.normalize();const e2=m.clone().addScaledVector(d2,L*0.5);
    if(lev<sp.levels){limb(wood,a,m,rr,lev<=1?TCYL:TCYL4);limb(wood,m,e2,rr*0.8,lev<=1?TCYL:TCYL4);}else limb(wood,a,e2,rr,TCYL4);
    if(lev===1)forks.push({p:e2.clone(),L});
    if(lev>=sp.levels||L<0.03){tips.push({p:e2,d:d2,s:1});return;}
    if(lev>=sp.levels-1)tips.push({p:m.clone(),d:d2.clone(),s:0.8});
    const n=Math.floor(rnd(sp.kids[0],sp.kids[1]+0.999));let az=rnd(0,TAU);
    for(let i=0;i<n;i++){az+=GOLD;const lead=sp.lead&&i===0,an=lead?rnd(0.05,0.2):sp.ang[Math.min(lev,3)]*rnd(0.8,1.2);
      const ax=perp(d2).applyAxisAngle(d2,az),cd=d2.clone().applyAxisAngle(ax,an),out=new V3(e2.x,0,e2.z);if(out.lengthSq()>1e-6)cd.addScaledVector(out.normalize(),sp.out*0.5);cd.normalize();
      const t=lead?1:rnd(sp.along,1),s=t<0.5?a.clone().lerp(m,t*2):m.clone().lerp(e2,(t-0.5)*2);
      br(s,cd,L*sp.lenK*(lead?1.05:rnd(0.78,1.02)),rr*sp.radK,lev+1);}};
  const nl=Math.floor(rnd(sp.limbs[0],sp.limbs[1]+0.999));let az=rnd(0,TAU);
  if(sp.lead)br(p.clone(),new V3(rnd(-0.1,0.1),1,rnd(-0.1,0.1)).normalize(),sp.L0*1.1,r*0.7,1);
  for(let i=0;i<nl;i++){az+=GOLD+rnd(-0.3,0.3);const an=sp.ang[0]*rnd(0.8,1.15),d=new V3(Math.sin(an)*Math.cos(az),Math.cos(an),Math.sin(an)*Math.sin(az));
    const y0=p.y-rnd(0,0.06),s=new V3(p.x*(y0/p.y),y0,p.z*(y0/p.y));br(s,d,sp.L0*rnd(0.85,1.1),r*rnd(0.62,0.78),1);}
  return {wood,leaf,tips,forks,top:p};}
// a Lombardy poplar: a leader to the top, short steep limbs all the way up, sprays along them
function columnar(sp,rnd){const wood=[],leaf=[],tips=[],forks=[];
  wood.push({g:TROOT,m:mat(0,0,0,0,rnd(0,6),0,sp.tr,0.06,sp.tr),c:0xffffff,vr:0.4});
  let p=new V3(),r=sp.tr;for(const len of [0.2,0.2,0.2,0.2,0.15]){const q=new V3(p.x+rnd(-0.008,0.008),p.y+len,p.z+rnd(-0.008,0.008));limb(wood,p,q,r,len>0.19&&p.y<0.3?TTRUNK:TCYL);p=q;r*=0.78;}
  let az=rnd(0,TAU);for(let y=0.1;y<0.94;y+=rnd(0.045,0.07)){const n=Math.floor(rnd(2,3.999));for(let i=0;i<n;i++){az+=GOLD;const R=sp.env(y),an=rnd(0.22,0.42),L=Math.max(0.03,R*rnd(1.1,1.6));
      const d=new V3(Math.sin(an)*Math.cos(az),Math.cos(an),Math.sin(an)*Math.sin(az)),a=new V3(0,y,0),e=a.clone().addScaledVector(d,L);limb(wood,a,e,sp.tr*0.22,TCYL4);
      tips.push({p:e,d,s:0.9});tips.push({p:a.clone().addScaledVector(d,L*0.55),d,s:0.75});if(i===0&&((y*10)|0)%3===0)forks.push({p:a.clone().addScaledVector(d,L*0.5),L:0.12});}}
  return {wood,leaf,tips,forks,top:p};}
// a conifer: a leader to the top; whorls of limbs, each drooping then turning up at its tip, side shoots off them; needle sprays lie along them
function conifer(sp,rnd){const wood=[],leaf=[],tips=[],sprays=[],forks=[];
  wood.push({g:TROOT,m:mat(0,0,0,0,rnd(0,6),0,sp.tr,0.06,sp.tr),c:0xffffff,vr:0.4});
  let p=new V3(),r=sp.tr;for(const len of [0.3,0.3,0.3,0.08]){const q=new V3(p.x+rnd(-0.01,0.01),p.y+len,p.z+rnd(-0.01,0.01));limb(wood,p,q,r,len>0.2?TTRUNK:TCYL);p=q;r*=0.78;}
  const y0=sp.open?0.3:0.12,dy=(0.96-y0)/sp.whorls;let az=rnd(0,TAU);
  for(let w=0;w<sp.whorls;w++){const y=y0+dy*(w+rnd(-0.25,0.25)),R=sp.env(y),n=Math.floor(rnd(sp.nb[0],sp.nb[1]+0.999));if(R<=0.01)continue;
    for(let i=0;i<n;i++){az+=GOLD;const L=R*rnd(0.85,1.08)*(sp.open?rnd(0.7,1.1):1),dr=sp.droop+rnd(-0.08,0.08);
      const d=new V3(Math.cos(az),dr,Math.sin(az)).normalize(),a=new V3(0,y,0),m=a.clone().addScaledVector(d,L*0.6),d2=new V3(Math.cos(az),sp.tipUp*0.6+dr,Math.sin(az)).normalize(),e=m.clone().addScaledVector(d2,L*0.4);
      limb(wood,a,m,sp.tr*0.25,TCYL4);sprays.push({a,d,L:L*0.62,w:L*0.55});sprays.push({a:m,d:d2,L:L*0.48,w:L*0.42});
      if(L>0.06)for(const s of [-1,1]){const t=rnd(0.3,0.6),b=a.clone().lerp(m,t/0.6>1?1:t/0.6),sd=d.clone().applyAxisAngle(UP,s*rnd(0.7,0.95));sd.y+=0.05;sd.normalize();sprays.push({a:b,d:sd,L:L*rnd(0.32,0.45),w:L*0.3});}
      if(i===0)forks.push({p:e.clone(),L});tips.push({p:e,d:d2,s:1});}}
  const top=new V3(p.x,1.0,p.z);sprays.push({a:new V3(p.x,0.9,p.z),d:UP.clone(),L:0.1,w:0.05,up:1});
  return {wood,leaf,tips,forks,sprays,top};}

/* one variant: {wood, leaf, snow} for near, {leaf, snow} for far (a trunk + clumps, vertex colours), its crown, its vertex counts */
export function fractalTree(kind,seed){const sp=SPECIES[kind],rnd=seeded(seed*7919+13);
  const T=sp.con?conifer(sp,rnd):sp.col?columnar(sp,rnd):broadleaf(sp,rnd);const leaf=[],snow=[];
  const [s0,s1]=sp.shade,shade=p=>{const R=sp.env(p.y)||0.1,o=Math.min(1,Math.hypot(p.x,p.z)/Math.max(R,0.05));return (s0+(s1-s0)*(0.35*o+0.65*Math.min(1,Math.max(0,(p.y-0.2)/0.8))))*rnd(0.92,1.08);};
  /* inner sprays (no solid cores: a crown is leaves all the way in): crossed cards at points inside the crown, darker, filling it */
  const inner=(n,G,sz,k,y0,y1,rin)=>{for(let i=0;i<n;i++){const y=y0+(y1-y0)*rnd(0,1),R=sp.env(y);if(R<=0.01)continue;const a=rnd(0,TAU),r=R*rin*Math.sqrt(rnd(0.05,1)),p=new V3(Math.cos(a)*r,y,Math.sin(a)*r);
      const d=new V3(Math.cos(a)*0.4,1,Math.sin(a)*0.4).normalize(),th=rnd(0,TAU),w=sz*rnd(0.85,1.15);card(leaf,G,p,d,th,w,w*1.1,k*rnd(0.9,1.05));card(leaf,G,p,d,th+Math.PI/2,w*0.9,w,k*rnd(0.85,1.0));}};
  if(sp.con){for(const s of T.sprays){if(s.up){card(leaf,CARD_B,s.a,s.d,rnd(0,3),s.w*1.6,s.L*1.2,shade(s.a));card(leaf,CARD_B,s.a,s.d,rnd(0,3)+1.57,s.w*1.6,s.L*1.2,shade(s.a));continue;}
      const th=rnd(-0.35,0.35),w=s.w*1.55;/* lying flat along the limb, a little rolled */card(leaf,CARD_B,s.a,s.d,th,w,s.L*1.12,shade(s.a));if(s.L>0.06)card(leaf,CARD_B,s.a,s.d,th+rnd(0.9,1.3),w*0.6,s.L,shade(s.a)*0.88);
      if(s.a.y>0.35&&rnd(0,1)<0.4){const u=rnd(0.45,0.75);/* lying along the branch, out where it is open to the sky */snow.push({g:SNOWB,m:mat(s.a.x+s.d.x*s.L*u,s.a.y+s.d.y*s.L*u+0.01,s.a.z+s.d.z*s.L*u,0,Math.atan2(s.d.x,s.d.z)+Math.PI/2,0,s.L*0.42,0.008,s.L*0.2),c:0xffffff});}}
    const yb=sp.open?0.34:0.13;inner(sp.open?10:16,CARD_B,sp.open?0.16:0.2,s0*0.82,yb,0.9,0.45);}
  else{const sz=sp.leaf*1.55;for(const t of T.tips){const d=t.d.clone();d.y+=0.45;const out=new V3(t.p.x,0,t.p.z);if(out.lengthSq()>1e-6)d.addScaledVector(out.normalize(),0.35);d.normalize();
      const w=sz*t.s*rnd(0.85,1.2),h=w*rnd(1.0,1.2),th=rnd(0,TAU),k=shade(t.p);card(leaf,CARD_A,t.p,d,th,w,h,k);card(leaf,CARD_A,t.p,d,th+Math.PI/2+rnd(-0.3,0.3),w*0.9,h*0.95,k*0.95);
      if(t.p.y>0.6&&t.s>=1&&rnd(0,1)<0.35)snow.push({g:SNOWB,m:mat(t.p.x,t.p.y+h*0.45,t.p.z,0,rnd(0,3),0,w*0.42,w*0.14,w*0.42),c:0xffffff});}
    if(sp.col)inner(16,CARD_A,0.13,s0*0.85,0.12,0.92,0.6);else{const y0=T.forks.reduce((a,f)=>Math.min(a,f.p.y),1);inner(18,CARD_A,0.26,s0*0.85,Math.max(y0,0.32),0.92,0.7);}}
  // the far copy: a trunk and the crown's clumps (three for a broadleaf: the tips grouped round the main forks; two cones; one spindle)
  const lowL=[],lowS=[];
  if(sp.con){const yb=sp.open?0.3:0.1,R=sp.env(yb+0.04);lowL.push({g:TCONE,m:mat(0,yb,0,0,0,0,R,(1-yb)*0.62,R),c:0xffffff},{g:TCONE,m:mat(0,yb+(1-yb)*0.4,0,0,1,0,R*0.66,(1-yb)*0.6,R*0.66),c:0xf0f0f0});
    lowS.push({g:TCONE,m:mat(0,yb+(1-yb)*0.58,0,0,0,0,R*0.5,(1-yb)*0.42,R*0.5),c:0xffffff});}
  else if(sp.col){lowL.push({g:LBLOB,m:mat(0,0.58,0,0,rnd(0,3),0,0.11,0.4,0.11),c:0xffffff});lowS.push({g:SNOWB,m:mat(0,0.97,0,0,0,0,0.06,0.04,0.06),c:0xffffff});}
  else{/* k-means of the tips into three clumps */const P=T.tips.map(t=>t.p);let C=[0,1,2].map(i=>P[Math.floor(i*P.length/3)].clone());const A=new Int32Array(P.length);
    for(let it=0;it<6;it++){P.forEach((p,i)=>{let b=0,bd=1e9;C.forEach((c,j)=>{const d=p.distanceToSquared(c);if(d<bd){bd=d;b=j;}});A[i]=b;});C=C.map((c,j)=>{const q=new V3();let n=0;P.forEach((p,i)=>{if(A[i]===j){q.add(p);n++;}});return n?q.multiplyScalar(1/n):c;});}
    C.forEach((c,j)=>{let rx=0.06,ry=0.05;P.forEach((p,i)=>{if(A[i]!==j)return;rx=Math.max(rx,Math.hypot(p.x-c.x,p.z-c.z)+0.04);ry=Math.max(ry,Math.abs(p.y-c.y)+0.04);});
      lowL.push({g:LBLOB,m:mat(c.x,c.y,c.z,0,j,0,rx*0.92,ry*0.95,rx*0.92),c:[0xffffff,0xdcdcdc,0xe4e4e4][j]});});
    const hi=C.reduce((a,c)=>c.y>a.y?c:a,C[0]);lowS.push({g:SNOWB,m:mat(hi.x,hi.y+0.12,hi.z,0,0,0,0.2,0.06,0.2),c:0xffffff});}
  lowL.unshift({g:TCYL,m:mat(0,0,0,0,0,0,sp.tr*0.9,sp.con?0.4:0.5,sp.tr*0.9),c:0x5a4a40});
  const out={wood:merge(T.wood),leaf:merge(leaf),snow:merge(snow.length?snow:[{g:SNOWB,m:mat(0,-5,0,0,0,0,0.001,0.001,0.001),c:0xffffff}]),low:{leaf:merge(lowL),snow:merge(lowS)}};
  out.leaf.computeBoundingBox();const b=out.leaf.boundingBox,c=new V3(),r=new V3();b.getCenter(c);b.getSize(r).multiplyScalar(0.5);c.x=0;c.z=0;r.x=r.z=Math.max(r.x,r.z,0.06);c.y-=r.y*0.12;r.y*=1.1;
  out.crown={c,r,start:sp.con?(sp.open?0.3:0.1):sp.col?0.08:0.3};
  out.verts=[out.wood,out.leaf,out.low.leaf].map(g=>g.attributes.position.count);return out;}
