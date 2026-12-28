// ============================================================================
//  MIKO — park life: squirrels round the park trees (foraging, hopping, up the trunk when Miko comes), ducks paddling
//  along the banks of the basins and the canal. Real models (people.js: Poly by Google squirrel and duck, CC-BY), each
//  a still mesh moved by hand: hops are arcs, a forage is a dip of the head, a paddle a slow rock on the water.
// ============================================================================
import {THREE,PI,TAU,R,clamp,lerp,damp,angDiff,V3,camera,solidAt} from './core.js';
import {dog,events,audioQ,shadowAt} from './actors.js';
import {heightAt,maskAt,M,TREES,waterYAt} from './world.js';
import {Body,seeded} from './people.js';
import {ChampLife} from './champlife.js';

let SEED=0;const dist=(x,z)=>Math.hypot(x-dog.pos.x,z-dog.pos.z);
/* park trees near Miko (a coarse grid, built on first use: the city has thousands) */
let TG=null;function parkTrees(x,z,r0,r1){if(!TG){TG=new Map();for(const t of TREES){if(maskAt(t.x,t.z)!==M.PARK&&maskAt(t.x+2,t.z)!==M.PARK)continue;const k=Math.floor(t.x/50)*4096+Math.floor(t.z/50);let a=TG.get(k);if(!a)TG.set(k,a=[]);a.push(t);}}
  const out=[],gx=Math.floor(x/50),gz=Math.floor(z/50),n=Math.ceil(r1/50);for(let i=gx-n;i<=gx+n;i++)for(let j=gz-n;j<=gz+n;j++){const a=TG.get(i*4096+j);if(a)for(const t of a){const d=Math.hypot(t.x-x,t.z-z);if(d>r0&&d<r1)out.push(t);}}return out;}

// ---------------------------------------------------------------- squirrels
export class Squirrel{
  constructor(){this.g=new THREE.Group();this.pos=new V3(1e5,0,1e5);this.yaw=R(0,TAU);this.st='forage';this.tm=R(1,3);this.hop=0;this.from=new V3();this.to=new V3();this.tree=null;this.ph=R(0,9);
    this.bd=new Body(seeded(++SEED*101+5),{kit:'squirrel',scarf:false,s:R(0.85,1.1),look:{a:[0,0,0],b:[0,0,0]}});}
  respawn(){const T=parkTrees(dog.pos.x,dog.pos.z,15,65);if(!T.length){this.pos.set(1e5,0,1e5);this.tree=null;return;}const t=T[Math.floor(Math.random()*T.length)];this.tree=t;const a=R(0,TAU),r=R(1,4);
    this.pos.set(t.x+Math.cos(a)*r,0,t.z+Math.sin(a)*r);this.pos.y=heightAt(this.pos.x,this.pos.z);this.st='forage';this.tm=R(0.5,3);this.hop=0;}
  update(dt,t){const d=dist(this.pos.x,this.pos.z);if(d>80||!this.tree){this.respawn();this.bd.hide();return;}
    const tr=this.tree;let pitch=0,y=this.pos.y;
    if(this.st!=='tree'&&this.st!=='climb'&&((d<(dog.sneak?1.5:4.5)&&dog.speed>0.5)||(events.bark&&d<12))){this.st='dash';this.tm=6;}/* to the trunk, and up */
    this.tm-=dt;
    if(this.st==='forage'){pitch=Math.sin(t*9+this.ph)>0.2?0.55:0.1;/* nose down in the leaves, up to look round */if(this.tm<0){this.st='hops';this.tm=R(1,3);this.yaw+=R(-1.6,1.6);}}
    else if(this.st==='hops'||this.st==='dash'){const tx=tr.x-this.pos.x,tz=tr.z-this.pos.z,td=Math.hypot(tx,tz);
      if(this.st==='dash'){this.yaw+=angDiff(this.yaw,Math.atan2(tx,tz))*Math.min(1,dt*10);if(td<0.45){this.st='climb';this.tm=0;this.from.copy(this.pos);}}
      else if(td>6)this.yaw+=angDiff(this.yaw,Math.atan2(tx,tz))*Math.min(1,dt*3);/* never far from its tree */
      const sp=this.st==='dash'?4.2:1.3,per=this.st==='dash'?0.22:0.32;this.hop+=dt/per;const nx=this.pos.x+Math.sin(this.yaw)*sp*dt,nz=this.pos.z+Math.cos(this.yaw)*sp*dt;const m=maskAt(nx,nz);
      if(m!==M.BLD&&m!==M.WATER&&!solidAt(nx,nz,heightAt(nx,nz)+0.1,0.06)){this.pos.x=nx;this.pos.z=nz;}else this.yaw+=PI*0.6;this.pos.y=heightAt(this.pos.x,this.pos.z);
      y=this.pos.y+Math.abs(Math.sin(this.hop*PI))*(this.st==='dash'?0.1:0.07);pitch=-Math.cos(this.hop*PI)*0.25;/* a bound: nose up as it leaves the ground, down as it lands */
      if(this.st==='hops'&&this.tm<0){this.st='forage';this.tm=R(1.5,5);}}
    else if(this.st==='climb'){this.tm+=dt;const k=Math.min(1,this.tm/1.6);const r=0.3;const a=Math.atan2(this.from.x-tr.x,this.from.z-tr.z);this.pos.x=tr.x+Math.sin(a)*r;this.pos.z=tr.z+Math.cos(a)*r;
      y=this.pos.y+k*Math.min(3.2,(tr.h||5)*0.5);pitch=-PI/2+0.15;this.yaw=a+PI;if(k>=1){this.st='tree';this.tm=R(6,14);this.ty=y;}}/* straight up the trunk, head first */
    else if(this.st==='tree'){y=this.ty;pitch=-PI/2+0.15+Math.sin(t*3+this.ph)*0.05;if(this.tm<0&&d>7){this.st='down';this.tm=0;}}
    else if(this.st==='down'){this.tm+=dt;const k=Math.min(1,this.tm/1.4);y=lerp(this.ty,this.pos.y,k);pitch=PI/2-0.15;if(k>=1){this.st='hops';this.yaw+=PI;this.tm=R(0.5,1.5);}}
    const cd=Math.hypot(this.pos.x-camera.position.x,this.pos.z-camera.position.z);
    if(cd<55){this.bd.play(this.st==='hops'||this.st==='dash'||this.st==='climb'||this.st==='down'?'walk':this.st==='forage'&&pitch>0.3?'sniff':'idle',dt,this.st==='dash'?2.6:1.6);/* (flat: its own bound and nibble, chars2d.js) */this.bd.show(this.pos.x,y,this.pos.z,this.yaw,cd,pitch,0);if(this.st!=='tree'&&this.st!=='climb')shadowAt(this.pos.x,this.pos.y,this.pos.z,0.14,0.28,this.yaw);}else this.bd.hide();}
}

// ---------------------------------------------------------------- ducks
/* a spot on the water a few metres off a bank, near Miko */
function duckSpot(){for(let k=0;k<40;k++){const a=R(0,TAU),r=R(18,70),x=dog.pos.x+Math.cos(a)*r,z=dog.pos.z+Math.sin(a)*r;if(maskAt(x,z)!==M.WATER)continue;
    for(let q=0;q<8;q++){const b=q/8*TAU;if(maskAt(x+Math.cos(b)*5,z+Math.sin(b)*5)!==M.WATER)return [x,z];}}return null;}
export class Duck{
  constructor(lead=null){this.g=new THREE.Group();this.lead=lead;this.pos=new V3(1e5,0,1e5);this.yaw=R(0,TAU);this.st='paddle';this.tm=R(1,4);this.ph=R(0,9);this.sp=0;this.home=new V3();
    const r=seeded(++SEED*53+11);this.bd=new Body(r,{kit:'duck',scarf:false,s:lead?R(0.8,0.95):R(0.95,1.08),look:{a:[0,0,0],b:[0,0,0]}});}
  respawn(){if(this.lead){if(this.lead.pos.x>1e4){this.pos.set(1e5,0,1e5);return;}this.pos.set(this.lead.pos.x+R(-1.5,1.5),0,this.lead.pos.z+R(-1.5,1.5));}
    else{const s=duckSpot();if(!s){this.pos.set(1e5,0,1e5);this.retry=2;return;}this.pos.set(s[0],0,s[1]);}this.home.copy(this.pos);this.st='paddle';}
  update(dt,t){const d=dist(this.pos.x,this.pos.z);if(d>95){if((this.retry=(this.retry||0)-dt)>0){this.bd.hide();return;}this.respawn();this.bd.hide();return;}
    this.tm-=dt;let want=0.25,pitch=0;
    if((d<(dog.sneak?2:6)&&dog.speed>0.4)||(events.bark&&d<14)){if(this.st!=='flee'&&Math.random()<0.5)audioQ.push(['flap',this.pos.x,this.pos.z]);this.st='flee';this.tm=R(2,4);}
    if(this.st==='flee'){want=1.4;this.yaw+=angDiff(this.yaw,Math.atan2(this.pos.x-dog.pos.x,this.pos.z-dog.pos.z))*Math.min(1,dt*4);if(this.tm<0&&d>8){this.st='paddle';this.home.copy(this.pos);}}
    else if(this.lead&&this.lead.pos.x<1e4){const tx=this.lead.pos.x-this.pos.x,tz=this.lead.pos.z-this.pos.z,td=Math.hypot(tx,tz);want=td>1.2?Math.min(0.9,td*0.4):0.05;this.yaw+=angDiff(this.yaw,Math.atan2(tx,tz))*Math.min(1,dt*2);}/* the young follow the mother in a line */
    else{if(this.tm<0){this.st=Math.random()<0.35?'dabble':'paddle';this.tm=R(2,6);this.yaw+=R(-1.2,1.2);}if(Math.hypot(this.pos.x-this.home.x,this.pos.z-this.home.z)>7)this.yaw+=angDiff(this.yaw,Math.atan2(this.home.x-this.pos.x,this.home.z-this.pos.z))*Math.min(1,dt*1.5);
      if(this.st==='dabble'){want=0;pitch=Math.sin(t*1.3+this.ph)>0.3?1.2:0;}}/* bottoms up, now and then */
    this.sp=damp(this.sp,want,3,dt);const nx=this.pos.x+Math.sin(this.yaw)*this.sp*dt,nz=this.pos.z+Math.cos(this.yaw)*this.sp*dt;
    if(maskAt(nx,nz)===M.WATER){this.pos.x=nx;this.pos.z=nz;}else this.yaw+=dt*3;/* the bank turns them along it */
    const wy=waterYAt(this.pos.x,this.pos.z),y=wy-0.055+Math.sin(t*1.7+this.ph)*0.012;
    const cd=Math.hypot(this.pos.x-camera.position.x,this.pos.z-camera.position.z);if(cd<70)this.bd.show(this.pos.x,y,this.pos.z,this.yaw,cd,pitch,Math.sin(t*1.3+this.ph)*0.05);else this.bd.hide();}
}
export function makeParkLife(list){list.push(new ChampLife());/* (the Champ-de-Mars lawn: its games, picnics and the film crowd, champlife.js) */for(let i=0;i<10;i++)list.push(new Squirrel());for(let i=0;i<5;i++){const m=new Duck();list.push(m);const n=Math.floor(R(0,3));for(let k=0;k<n;k++)list.push(new Duck(m));}}
