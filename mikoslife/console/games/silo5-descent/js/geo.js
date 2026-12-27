// SILO 5: two small bags for building geometry: Geo takes quads, Bag takes whole shapes and merges them.
import * as THREE from 'three';
const out=o=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.setIndex(o.i);return g};
export class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.i=[]}
  quad(a,b,c,d,n,ua,ub,uc,ud){const k=this.p.length/3;this.p.push(...a,...b,...c,...d);for(let j=0;j<4;j++)this.n.push(...n);this.u.push(...ua,...ub,...uc,...ud);this.i.push(k,k+1,k+2,k,k+2,k+3)}
  /** A box from corner to corner with texture coordinates in metres: L metres per repeat along, H up. */
  box(x0,y0,z0,x1,y1,z1,L=4,H=4,s='xXzZyY'){if(this.tap)this.tap([x0,y0,z0,x1,y1,z1]);const u=v=>v/L,w=v=>v/H;
    if(s.includes('Z'))this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],[u(x0),w(y0)],[u(x1),w(y0)],[u(x1),w(y1)],[u(x0),w(y1)]);
    if(s.includes('z'))this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],[-u(x1)+.4,w(y0)],[-u(x0)+.4,w(y0)],[-u(x0)+.4,w(y1)],[-u(x1)+.4,w(y1)]);
    if(s.includes('X'))this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],[-u(z1)+.17,w(y0)],[-u(z0)+.17,w(y0)],[-u(z0)+.17,w(y1)],[-u(z1)+.17,w(y1)]);
    if(s.includes('x'))this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],[u(z0)+.63,w(y0)],[u(z1)+.63,w(y0)],[u(z1)+.63,w(y1)],[u(z0)+.63,w(y1)]);
    if(s.includes('Y'))this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],[u(x0),u(z1)],[u(x1),u(z1)],[u(x1),u(z0)],[u(x0),u(z0)]);
    if(s.includes('y'))this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],[u(x0),u(z0)],[u(x1),u(z0)],[u(x1),u(z1)],[u(x0),u(z1)])}
  get empty(){return !this.p.length}
  build(){return out(this)}}
export class Bag{constructor(){this.p=[];this.n=[];this.u=[];this.i=[]}
  add(g,m){g=g.clone().applyMatrix4(m);const k=this.p.length/3,a=g.attributes;for(const v of a.position.array)this.p.push(v);if(this.tap){const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9],q=a.position.array;for(let i=0;i<q.length;i++){const c=i%3;if(q[i]<b[c])b[c]=q[i];if(q[i]>b[c+3])b[c+3]=q[i]}this.tap(b)}for(const v of a.normal.array)this.n.push(v);for(const v of a.uv.array)this.u.push(v);if(g.index)for(const v of g.index.array)this.i.push(v+k);else for(let q=0;q<a.position.count;q++)this.i.push(q+k);g.dispose()}
  build(){return out(this)}}
