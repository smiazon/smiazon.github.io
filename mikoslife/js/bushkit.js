// ============================================================================
//  MIKO - the round bushes of the parks and gardens (2026-12-25, the owner: "scan around and update everything that is low rez. even small
//  overlooked things"). They were black balls with a few picture leaves on them, 7,400 triangles each. Now every leaf is a leaf: folded along
//  its rib, turned to the light, over a dark green heart; three kinds, about 2,000 triangles each, one draw a kind as before.
//    a: a clipped boxwood, small round leaves   b: a loose lilac, long leaves, a few shoots standing out   c: a hydrangea with cream heads
// ============================================================================
import {THREE} from './core.js';

const rng=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const KINDS={
  a:{seed:11,n:1150,len:0.105,wid:0.058,lobes:[[0,0.36,0,0.56,0.52],[0.26,0.34,0.14,0.42,0.42],[-0.27,0.32,-0.10,0.42,0.40],[0.05,0.38,-0.30,0.38,0.42],[-0.10,0.33,0.30,0.38,0.40]],top:0x5c8a34,mid:0x2f5a24,low:0x12260e,out:0.02,heads:0},
  b:{seed:29,n:820,len:0.155,wid:0.066,lobes:[[0,0.42,0,0.50,0.58],[0.32,0.34,0.05,0.38,0.42],[-0.26,0.40,0.20,0.38,0.46],[-0.10,0.34,-0.32,0.38,0.42]],top:0x6f9a3c,mid:0x3a682a,low:0x152c12,out:0.10,heads:0},
  c:{seed:47,n:760,len:0.145,wid:0.084,lobes:[[0,0.34,0,0.58,0.46],[0.34,0.28,-0.12,0.38,0.36],[-0.32,0.29,-0.14,0.38,0.38],[0.02,0.30,0.35,0.40,0.38]],top:0x5f8c40,mid:0x2c5828,low:0x112612,out:0.04,heads:11},
  /* the rows along the railway (2026-12-28, trackbushes.js): seen by the hundred, so fewer and bigger leaves, some 400 triangles each. d: clipped and round, e: looser and taller */
  d:{seed:61,n:165,len:0.25,wid:0.15,det:0,lobes:[[0,0.36,0,0.56,0.50],[0.27,0.31,0.13,0.42,0.38],[-0.27,0.32,-0.12,0.42,0.39]],top:0x5f8c38,mid:0x335f28,low:0x142a10,out:0.02,heads:0},
  e:{seed:83,n:150,len:0.31,wid:0.13,det:0,lobes:[[0,0.44,0,0.48,0.58],[0.29,0.35,0.06,0.38,0.44],[-0.22,0.40,0.20,0.38,0.46]],top:0x739b42,mid:0x3d6a2d,low:0x172e13,out:0.12,heads:0},
  /* f, g: the same two bushes near by (2026-12-29: up close the big leaves read as paper cards), the same outline in small leaves, some 2,000 triangles (models.js: within 18 m) */
  f:{seed:61,n:1060,len:0.118,wid:0.07,lobes:[[0,0.36,0,0.56,0.50],[0.27,0.31,0.13,0.42,0.38],[-0.27,0.32,-0.12,0.42,0.39]],top:0x5f8c38,mid:0x335f28,low:0x142a10,out:0.05,heads:0},
  g:{seed:83,n:960,len:0.152,wid:0.068,lobes:[[0,0.44,0,0.48,0.58],[0.29,0.35,0.06,0.38,0.44],[-0.22,0.40,0.20,0.38,0.46]],top:0x739b42,mid:0x3d6a2d,low:0x172e13,out:0.14,heads:0}};

export function bushGeo(k){const q=KINDS[k];if(!q)return null;const R=rng(q.seed*7919),P=[],N=[],C=[],top=new THREE.Color(q.top),mid=new THREE.Color(q.mid),low=new THREE.Color(q.low),c=new THREE.Color();
  const shade=(h,o)=>{const t=Math.min(1,Math.max(0,h/0.85));c.copy(low).lerp(mid,Math.min(1,t*1.9)).lerp(top,Math.max(0,t*1.5-0.6));return c.multiplyScalar(o);};
  const V=(p,n,o)=>{P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);C.push(o.r,o.g,o.b);};
  const inside=(p,skip)=>{for(let i=0;i<q.lobes.length;i++){if(i===skip)continue;const [x,y,z,r,h]=q.lobes[i];if(((p.x-x)/r)**2+((p.y-y)/h)**2+((p.z-z)/r)**2<0.72)return true;}return false;};
  /* the heart: one low ball a lobe, dark green, never seen as such behind the leaves */
  for(const [x,y,z,r,h] of q.lobes){const g=new THREE.IcosahedronGeometry(1,q.det??1),a=g.attributes.position;for(let i=0;i<a.count;i++){const n=new THREE.Vector3(a.getX(i),a.getY(i),a.getZ(i)),p=new THREE.Vector3(x+n.x*r*0.84,Math.max(-0.03,y+n.y*h*0.84),z+n.z*r*0.84);V(p,n,shade(p.y*0.5,0.5));}}
  /* the leaves, spread evenly over the lobes (a golden spiral), none hidden inside a neighbour */
  const total=q.lobes.reduce((s,l)=>s+l[3]*l[4],0),up=new THREE.Vector3(0,1,0);
  q.lobes.forEach(([x,y,z,r,h],li)=>{const m=Math.round(q.n*r*h/total*1.5);for(let i=0;i<m;i++){const yy=1-2*(i+0.5)/m,rr=Math.sqrt(1-yy*yy),a=i*2.39996+R()*0.5,n=new THREE.Vector3(Math.cos(a)*rr,yy,Math.sin(a)*rr),k2=0.86+R()*0.20+(R()<q.out?0.16:0);
      const o=new THREE.Vector3(x+n.x*r*k2,y+n.y*h*k2,z+n.z*r*k2);if(o.y<0.02||inside(o,li))continue;
      const side=new THREE.Vector3().crossVectors(up,n);if(side.lengthSq()<1e-3)side.set(1,0,0);side.normalize();const along=new THREE.Vector3().crossVectors(n,side).normalize();/* the way the leaf points: out and up, then drooping */
      const w=(R()-0.5)*2.2,dir=along.clone().multiplyScalar(Math.cos(w)).addScaledVector(side,Math.sin(w)).addScaledVector(n,0.35+R()*0.5).normalize(),wd=new THREE.Vector3().crossVectors(dir,n).normalize(),L=q.len*(0.75+R()*0.5),W=q.wid*(0.8+R()*0.4),nn=new THREE.Vector3().crossVectors(wd,dir).normalize();if(nn.dot(n)<0)nn.negate();
      const tip=o.clone().addScaledVector(dir,L).addScaledVector(up,-L*0.16),el=o.clone().addScaledVector(dir,L*0.45).addScaledVector(wd,W*0.5).addScaledVector(nn,W*0.22),er=o.clone().addScaledVector(dir,L*0.45).addScaledVector(wd,-W*0.5).addScaledVector(nn,W*0.22);
      const v=0.80+R()*0.42,nb=n.clone().multiplyScalar(0.72).addScaledVector(nn,0.5).normalize(),c0=shade(o.y,v*0.72).clone(),c1=shade(tip.y,v*1.12).clone(),c2=shade(el.y,v).clone();if(R()<0.07){c1.lerp(new THREE.Color(0xc9c070),0.5);c2.lerp(new THREE.Color(0xc9c070),0.3);}/* (a leaf going yellow here and there) */
      const nl=nb.clone().addScaledVector(wd,0.35).normalize(),nr=nb.clone().addScaledVector(wd,-0.35).normalize();
      V(o,nb,c0);V(er,nr,c2);V(tip,nb,c1);V(o,nb,c0);V(tip,nb,c1);V(el,nl,c2);}});
  /* the flower heads: a dome of small petals on the upper side */
  for(let i=0,t=0;i<q.heads&&t<80;t++){const l=q.lobes[Math.floor(R()*q.lobes.length)],a=R()*6.283,e=0.25+R()*1.1,n=new THREE.Vector3(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)),o=new THREE.Vector3(l[0]+n.x*l[3]*1.02,l[1]+n.y*l[4]*1.02,l[2]+n.z*l[3]*1.02);if(inside(o,q.lobes.indexOf(l)))continue;i++;
    const s=0.085+R()*0.035,tone=new THREE.Color([0xf1ecd6,0xe9e6cf,0xf0dede][i%3]),g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;
    /* a shaded heart, then some thirty florets on the outer side, four petals each, every one turned its own way (2026-12-25: they read as cracked balls up close) */
    for(let j=0;j<p.count;j++){const d=new THREE.Vector3(p.getX(j),p.getY(j),p.getZ(j));V(o.clone().addScaledVector(d,s*0.86),d.clone().normalize(),c.copy(tone).multiplyScalar(d.dot(n)<0?0.52:0.66));}
    for(let f=0;f<34;f++){const yy=1-1.55*(f+0.5)/34,rr=Math.sqrt(1-yy*yy),a2=f*2.39996,e1=new THREE.Vector3(0,1,0).cross(n);if(e1.lengthSq()<1e-3)e1.set(1,0,0);e1.normalize();const e2=new THREE.Vector3().crossVectors(n,e1),d=n.clone().multiplyScalar(yy).addScaledVector(e1,Math.cos(a2)*rr).addScaledVector(e2,Math.sin(a2)*rr).normalize(),u=new THREE.Vector3().crossVectors(d,Math.abs(d.y)<0.9?up:e1).normalize(),w=new THREE.Vector3().crossVectors(d,u),t0=R()*6.283,lift=0.98+R()*0.12,fs=s*(0.26+R()*0.06),k0=0.86+R()*0.18,ce=o.clone().addScaledVector(d,s*(lift-0.05));
      for(let q2=0;q2<4;q2++){const an=t0+q2*1.5708,at=(b,r,h)=>o.clone().addScaledVector(d,s*(lift+h)).addScaledVector(u,Math.cos(b)*r).addScaledVector(w,Math.sin(b)*r),A=at(an-0.62,fs,0.05),B=at(an+0.62,fs,0.05);V(ce,d,c.copy(tone).multiplyScalar(k0*0.78));V(A,d,c.copy(tone).multiplyScalar(k0));V(B,d,c.copy(tone).multiplyScalar(k0*1.05));}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeBoundingSphere();return g;}

/* a planter's worth of plants, one metre of trough: the leaves and, apart, the flowers (they take the shop's colour). Three plantings:
   0 geraniums over trailing ivy, 1 lavender and grasses, 2 low box with petunias. Leaves from y 0 (the soil) up, a few hanging over the rim. */
const TROUGH={};
export function troughGeo(v){if(TROUGH[v])return TROUGH[v];const R=rng(977+v*131),L=[],F=[];const tri=(A,a,b,c)=>A.push(...a,...b,...c);
  const leaf=(x,y,z,a,e,len,wid)=>{const d=[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)],s=[-Math.sin(a),0,Math.cos(a)],m=[x+d[0]*len*0.5,y+d[1]*len*0.5+wid*0.12,z+d[2]*len*0.5],t=[x+d[0]*len,y+d[1]*len-len*0.12,z+d[2]*len],l=[m[0]-s[0]*wid/2,m[1],m[2]-s[2]*wid/2],r=[m[0]+s[0]*wid/2,m[1],m[2]+s[2]*wid/2];tri(L,[x,y,z],r,t);tri(L,[x,y,z],t,l);};
  const bloom=(x,y,z,s,n)=>{const a0=R()*6.28,lx=(R()-0.5)*0.8,lz=(R()-0.5)*0.8;for(let i=0;i<n;i++){const a=a0+i*6.2832/n,p=(q,k,up)=>{const dx=Math.cos(q)*s*k,dz=Math.sin(q)*s*k;return [x+dx,y+up*s+(-dx*lx-dz*lz),z+dz];};tri(F,p(a,0.1,0),p(a+0.55,1,0.3),p(a-0.55,1,0.3));}};
  const Z=()=>-0.47+R()*0.94;
  if(v===1){for(let i=0;i<70;i++)leaf((R()-0.5)*0.2,0,Z(),R()*6.28,1.0+R()*0.5,0.20+R()*0.16,0.020);for(let i=0;i<38;i++){const x=(R()-0.5)*0.2,z=Z(),h=0.24+R()*0.12;leaf(x,0,z,R()*6.28,1.45,h,0.010);for(let k=0;k<4;k++)bloom(x,h-0.012-k*0.024,z,0.020,3);}for(let i=0;i<26;i++)leaf((R()-0.5)*0.22,0.01,Z(),R()*6.28,0.35+R()*0.5,0.11,0.035);}
  else{const hi=v===0?0.17:0.13;for(let i=0;i<172;i++){const x=(R()-0.5)*0.24,z=Z(),y=R()*hi*(1-Math.abs(x)*2.4);leaf(x,y,z,Math.atan2(R()-0.5,x*3+(R()-0.5)*0.6),0.1+R()*1.0,0.075+R()*0.045,0.052);}
    if(v===0)for(let i=0;i<9;i++){const s=R()<0.5?-1:1,z=Z();let x=s*0.14,y=0.02;for(let k=0;k<5;k++){leaf(x,y,z+(R()-0.5)*0.05,s>0?0.3*(R()-0.5):Math.PI+0.3*(R()-0.5),-0.5,0.06,0.045);y-=0.055;x+=s*0.012;}}
    for(let i=0;i<(v===0?11:24);i++){const x=(R()-0.5)*0.22,z=Z(),y=hi*(1-Math.abs(x)*1.6)+0.045+R()*0.04;if(v===0){for(let k=0;k<5;k++)bloom(x+(R()-0.5)*0.06,y+(R()-0.5)*0.035,z+(R()-0.5)*0.06,0.024,4);}else bloom(x,y,z,0.040,5);}}
  const mk=A=>{const n=A.length/3,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(n*2),2));g.setIndex(Array.from({length:n*2},(_,i)=>i<n?i:n+Math.floor((i-n)/3)*3+[0,2,1][(i-n)%3]));g.computeVertexNormals();
    const N=g.attributes.normal;for(let i=0;i<n;i++)N.setXYZ(i,N.getX(i)*0.2,0.9,N.getZ(i)*0.2);/* (both faces drawn, both lit from above) */return g;};
  return TROUGH[v]={leaf:mk(L),bloom:mk(F)};}
