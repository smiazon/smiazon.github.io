// ============================================================================
//  The food truck: one model for the trucks on Quai Jacques-Cartier and at the festival. Built in its own frame (x along it,
//  the cab at +x, the serving side at +z, y up from the ground) and handed part by part to the caller's batches, so a truck
//  costs no draw call of its own but the painted side (livery, name, menu, the hatch cut out of it).
// ============================================================================
import {THREE,PI,BOX,CYL,mkCanvas,noFilt} from './core.js';

const WH=new THREE.CylinderGeometry(1,1,1,14).rotateX(PI/2),HUB=new THREE.CylinderGeometry(1,1,1,8).rotateX(PI/2);/* axles across the truck */
export const TRUCK={x0:-3.2,x1:3.95,hw:1.2,top:3.6};/* bumper to bumper, half its width, its roof gear: the collider */

/* (2026-12-25, the owner: "across all food trucks let miko purchase food"): every truck's counter, for carnplay.js: X in front of it and Miko buys what it sells.
   x,y,z: the truck's place on the ground, ry: its turn (+z the serving side) */
export const TRUCKSTOPS=[];
export function truckStop(T,x,y,z,ry){const kind=Object.keys(TRADES).find(k=>TRADES[k].menu===T.menu)||'poutine',c=Math.cos(ry),s=Math.sin(ry),ux=-0.75,px=x+c*ux,pz=z-s*ux,base=new THREE.Matrix4().makeRotationY(ry).setPosition(px,y,pz);TRUCKSTOPS.push({kind:'food',truck:true,id:kind,name:T.name,x:px,z:pz,y,yaw:ry,d:3.3,base,stand:[px+s*2.25,pz+c*2.25]});}

// the trades: colours, the hatch's awning (a propped lid or striped canvas), the menu (prices in dollars), the lettering
export const TRADES={
  poutine:{name:'POUTINE',col:0xc8302a,cab:0xeeeae2,acc:0xf4c838,awn:'stripes',awc:0xc8302a,font:'900 150px "Arial Black",Impact,sans-serif',ink:'#f8f2e2',edge:'#5a1010',
    menu:[['CLASSIQUE','9'],['FUMÉE','12'],['VÉGÉ','10'],['FRITES','5']],cook:-0.5},
  tacos:{name:'TACOS',col:0xe8a020,cab:0x2a7a5a,acc:0x2a7a5a,awn:'lid',font:'italic 900 160px Impact,"Arial Black",sans-serif',ink:'#1e4a3a',edge:'#f8e8b8',
    menu:[['AL PASTOR','4'],['POLLO','4'],['HONGOS','4'],['ELOTE','5']],cook:-1.4},
  crepes:{name:'CRÊPES',col:0x8ac0d8,cab:0xf2ead8,acc:0xf2ead8,awn:'stripes',awc:0x3a7ab0,font:'italic bold 150px Georgia,"Times New Roman",serif',ink:'#f8f4ea',edge:'#2a5a8a',
    menu:[['SUCRE','6'],['NUTELLA','8'],['JAMBON','11'],['CAFÉ','3']],cook:-0.9},
  bbq:{name:'BBQ',col:0x2a2a2e,cab:0x3a3a3e,acc:0xd8602a,awn:'lid',font:'900 170px "Arial Black",Impact,sans-serif',ink:'#f08a3a',edge:'#2a0e04',
    menu:[['BRISKET','14'],['PORC','12'],['MAÏS','4'],['SLAW','4']],cook:-0.3,smoker:1},
  bao:{name:'BAO',col:0x6a3a9a,cab:0xeee8f2,acc:0xf2d2e8,awn:'stripes',awc:0xf2d2e8,font:'bold 150px Georgia,serif',ink:'#f8eef4',edge:'#2e1640',
    menu:[['PORC','6'],['TOFU','6'],['RAMEN','13'],['THÉ','3']],cook:-1.0}};

// every part: add(kind, geo, x, y, z, sx, sy, sz, colour, rx, rz, k), kind 's' solid, 'g' glowing, 'b' a bulb (geo null)
export function truckParts(add,T){
  const B=(x0,x1,y0,y1,z0,z1,c,k='s',kk=1)=>add(k,BOX,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,c,0,0,kk);
  const rod=(x,y0,z0,y1,z1,r,c)=>add('s',BOX,x,(y0+y1)/2,(z0+z1)/2,r,Math.hypot(y1-y0,z1-z0),r,c,Math.atan2(z1-z0,y1-y0),0);/* a strut in the truck's cross-section */
  const col=T.col,cab=T.cab,acc=T.acc,STEEL=0xb8bcc2,DARK=0x161618,GLASS=0x22303e,BUMP=0x2a2a2c,dk=new THREE.Color(col).multiplyScalar(0.72).getHex();
  // the box: solid behind the hatch's recess, a frame round the hatch in front of it (the painted side covers the frame)
  B(-2.9,2.1,0.85,3.15,-1.15,0.73,col);B(-2.9,2.1,0.85,1.6,0.73,1.15,col);B(-2.9,2.1,2.55,3.15,0.73,1.15,col);B(-2.9,-2.3,1.6,2.55,0.73,1.15,col);B(0.75,2.1,1.6,2.55,0.73,1.15,col);
  for(const s of [-1,1])B(-2.92,2.12,0.85,0.93,s>0?1.15:-1.17,s>0?1.17:-1.15,STEEL);/* a steel kick strip */
  B(-2.9,2.1,1.22,1.36,-1.165,-1.15,acc);B(-2.9,2.1,2.7,2.76,-1.165,-1.15,acc);/* the far side's livery */
  B(-2.95,2.15,3.15,3.21,-1.2,1.2,new THREE.Color(col).lerp(new THREE.Color(0xd8d8d4),0.45).getHex());/* the roof and its lip */
  // inside the hatch: the lit kitchen, shelves, a hood, the cook
  B(-2.3,0.75,1.6,2.55,0.71,0.74,0xffd8a0,'g',1.1);B(-2.25,0.7,1.58,1.6,0.74,1.15,STEEL);
  B(-2.2,-1.0,2.18,2.22,0.74,0.92,STEEL);B(0.0,0.7,2.05,2.09,0.74,0.92,STEEL);B(-2.0,-1.75,2.22,2.4,0.76,0.88,0xc83a2a);B(-1.6,-1.3,2.22,2.36,0.76,0.88,0xe8c020);/* tins on the shelf */
  B(-1.9,-0.95,2.36,2.55,0.74,1.02,STEEL);/* the hood */
  {const c=T.cook??-0.6;B(c-0.22,c+0.22,1.6,2.12,0.8,1.0,0xf2f0ea);add('s',BOX,c,2.24,0.9,0.2,0.22,0.2,0xc89a78);B(c-0.12,c+0.12,2.35,2.43,0.79,1.01,acc);}
  // the counter outside the hatch and what sits on it
  B(-2.25,0.7,1.52,1.58,1.15,1.5,STEEL);for(const x of [-1.9,0.35])rod(x,1.2,1.15,1.52,1.42,0.04,STEEL);
  B(-1.98,-1.82,1.58,1.72,1.22,1.32,0xd8dadc);B(-1.95,-1.85,1.6,1.69,1.21,1.33,0xf4f4f0);/* napkins in their holder */
  for(const [x,c,h] of [[-1.62,0xc8281e,0.19],[-1.53,0xe8c020,0.19],[-1.45,0x8a1a10,0.13]])add('s',CYL,x,1.58+h/2,1.3,0.035,h,0.035,c);/* ketchup, mustard, the hot one */
  add('s',CYL,0.4,1.65,1.32,0.06,0.14,0.06,0xcfe0e0);B(-0.3,0.05,1.58,1.62,1.2,1.4,0xe8e0cc);/* the tip jar, a stack of paper trays */
  // the hatch's awning: a propped lid or a striped canvas, a light bar under it, bulbs along its edge
  const a=0.38,d=1.25,ze=1.15+d*Math.cos(a),ye=2.62-d*Math.sin(a),zc=1.15+d/2*Math.cos(a),yc=2.62-d/2*Math.sin(a);
  if(T.awn==='lid'){add('s',BOX,-0.78,yc,zc,3.35,0.05,d,col,a,0);for(const x of [-2.2,0.65])rod(x,1.62,1.17,ye+0.02,ze-0.05,0.03,STEEL);B(-2.45,0.9,ye-0.06,ye,ze-0.03,ze+0.03,acc);}
  else{const n=11,w=3.35/n;for(let i=0;i<n;i++){const x=-2.45+w*(i+0.5),c=i%2?0xf4f0e6:T.awc;add('s',BOX,x,yc,zc,w,0.04,d,c,a,0);B(x-w/2,x+w/2,ye-0.2,ye,ze-0.01,ze+0.01,c);}/* the valance */
    for(const x of [-2.4,0.85])rod(x,1.62,1.17,ye,ze-0.04,0.03,STEEL);}
  B(-2.25,0.7,2.5,2.54,0.95,1.1,0xfff0d0,'g',1.3);
  for(let i=0;i<9;i++){const t=i/8;add('b',null,-2.35+t*3.1,ye-0.12-Math.sin(t*PI)*0.08,ze+0.02,0,0,0,i%2?0xffd8a0:0xffb860);}
  // an A-frame board on the ground by the menu
  for(const s of [-1,1])add('s',BOX,1.55,0.42,2.1+s*0.09,0.55,0.82,0.03,s>0?0x2a302c:0x6a4a30,-s*0.2,0);
  // the cab: bonnet, a raked windshield, side glass, mirrors, grille and lamps
  B(2.1,3.82,0.85,1.5,-1.1,1.1,cab);B(2.1,3.1,1.5,2.5,-1.08,1.08,cab);B(2.08,3.14,2.5,2.56,-1.1,1.1,cab);
  add('s',BOX,3.18,2.0,0,0.3,1.0,2.16,cab,0,0.26);add('s',BOX,3.335,2.0,0,0.03,0.86,1.9,GLASS,0,0.26);
  for(const s of [-1,1]){const z0=s>0?1.08:-1.1,z1=s>0?1.1:-1.08;B(2.3,3.0,1.62,2.35,z0,z1,GLASS);B(3.22,3.34,1.8,2.06,Math.min(s*1.12,s*1.28),Math.max(s*1.12,s*1.28),DARK);
    B(3.82,3.86,1.12,1.3,Math.min(s*0.7,s*0.98),Math.max(s*0.7,s*0.98),0xfff6dc,'g',1.6);B(3.82,3.86,0.95,1.05,Math.min(s*0.78,s*0.98),Math.max(s*0.78,s*0.98),0xffa030,'g',1.0);
    B(-2.93,-2.9,1.0,1.22,Math.min(s*0.85,s*1.05),Math.max(s*0.85,s*1.05),0xff2a1a,'g',1.2);}/* headlamps, indicators, tail lamps */
  B(3.82,3.86,0.9,1.32,-0.6,0.6,DARK);B(3.7,3.94,0.5,0.8,-1.12,1.12,BUMP);B(3.94,3.96,0.58,0.7,-0.18,0.18,0xe8e8e0);
  // the back: a door, a bumper, two propane bottles
  B(-2.93,-2.9,1.0,2.95,-0.55,0.55,dk);B(-3.02,-2.9,0.55,0.8,-1.12,1.12,BUMP);for(const z of [-0.25,0.25])add('s',CYL,-3.12,1.12,z,0.15,0.65,0.15,0xe8e8e4);
  // underneath: chassis, wheels with hubs, the levelling jacks it's parked on
  B(-2.7,3.7,0.38,0.85,-0.85,0.85,DARK);
  for(const x of [-1.7,2.95])for(const s of [-1,1]){add('s',WH,x,0.42,s*1.0,0.42,0.42,0.26,0x141416);add('s',HUB,x,0.42,s*1.135,0.2,0.2,0.03,STEEL);}
  for(const x of [-2.6,1.8])for(const s of [-1,1]){B(x-0.05,x+0.05,0.05,0.85,s*0.9-0.05,s*0.9+0.05,DARK);B(x-0.14,x+0.14,0,0.05,s*0.9-0.14,s*0.9+0.14,DARK);}
  // the roof: the hood's flue, an air conditioner, a vent (a smoker's stack on the barbecue)
  B(-1.9,-1.3,3.2,3.42,-0.3,0.3,STEEL);add('s',CYL,-1.6,3.62,0,0.12,0.4,0.12,STEEL);add('s',CYL,-1.6,3.84,0,0.2,0.04,0.2,STEEL);
  B(0.4,1.4,3.2,3.5,-0.45,0.45,0xd8d8d4);add('s',CYL,0.9,3.51,0,0.32,0.02,0.32,0x3a3a3c);B(-0.6,-0.2,3.2,3.32,0.35,0.75,0xc8c8c4);
  if(T.smoker){add('s',CYL,-2.4,3.75,-0.6,0.16,1.1,0.16,0x1a1a1c);add('s',CYL,-2.4,4.32,-0.6,0.24,0.05,0.24,0x1a1a1c);}}

// the serving side, painted: livery, the name, a lit menu board, the hatch cut out. Baked in place for a truck whose origin
// stands at x, y (the ground), z turned by ry, so its bounding sphere is where it is (CULLED reads it)
const SW=5.0,SH=2.15,SX=-2.9,SY=3.1;
export function truckSide(T,x,y,z,ry){const w=1024,h=Math.round(w*SH/SW),px=x=>(x-SX)/SW*w,py=y=>(SY-y)/SH*h;
  const c=mkCanvas(w,h),g=c.getContext('2d'),e=mkCanvas(w,h),q=e.getContext('2d');const css=v=>'#'+new THREE.Color(v).getHexString();
  {const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,css(new THREE.Color(T.col).lerp(new THREE.Color(0xffffff),0.12)));gr.addColorStop(1,css(new THREE.Color(T.col).multiplyScalar(0.82)));g.fillStyle=gr;g.fillRect(0,0,w,h);}
  q.fillStyle='#000';q.fillRect(0,0,w,h);
  g.fillStyle=css(T.acc);g.fillRect(0,py(1.36),w,py(1.16)-py(1.36));g.fillStyle='rgba(255,255,255,.55)';g.fillRect(0,py(1.4),w,3);/* the livery stripe, a pinstripe over it */
  // the name across the top
  {let f=T.font,size=+f.match(/(\d+)px/)[1];const fit=()=>{g.font=f;return g.measureText(T.name).width;};while(fit()>w*0.9&&size>30){size-=6;f=f.replace(/\d+px/,size+'px');}
    while(size*0.75>py(2.58)-6&&size>30){size-=6;f=f.replace(/\d+px/,size+'px');}g.font=q.font=f;g.textAlign=q.textAlign='center';g.textBaseline=q.textBaseline='middle';const ty=py(2.86)+size*0.04;
    g.lineWidth=10;g.strokeStyle=T.edge;g.lineJoin='round';g.strokeText(T.name,w/2,ty);g.fillStyle=T.ink;g.fillText(T.name,w/2,ty);q.fillStyle='#6a6050';q.fillText(T.name,w/2,ty);}/* (lit faintly, by the light bar's spill) */
  // the menu board right of the hatch
  {const x0=px(0.92),x1=px(2.0),y0=py(2.5),y1=py(1.48);for(const k of [g,q]){k.fillStyle='#141418';k.fillRect(x0,y0,x1-x0,y1-y0);k.strokeStyle='#d8cfb8';k.lineWidth=3;k.strokeRect(x0+5,y0+5,x1-x0-10,y1-y0-10);
      k.textBaseline='middle';k.font='bold 24px Arial,sans-serif';k.fillStyle='#f4c860';k.textAlign='center';k.fillText('MENU',(x0+x1)/2,y0+26);k.font='bold 17px Arial,sans-serif';
      T.menu.forEach(([it,pr],i)=>{const y=y0+62+i*((y1-y0-80)/T.menu.length);k.fillStyle='#f2ead8';k.textAlign='left';k.fillText(it,x0+14,y);k.textAlign='right';k.fillText(pr,x1-14,y);});}}
  // a steel frame round the hatch, then the hatch itself cut out
  g.strokeStyle='#c8ccd0';g.lineWidth=8;g.strokeRect(px(-2.3)-4,py(2.55)-4,px(0.75)-px(-2.3)+8,py(1.6)-py(2.55)+8);g.clearRect(px(-2.3),py(2.55),px(0.75)-px(-2.3),py(1.6)-py(2.55));
  const tx=k=>{const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH).translate(SX+SW/2,SY-SH/2,1.158).rotateY(ry).translate(x,y,z),new THREE.MeshLambertMaterial({map:tx(c),emissive:0xffffff,emissiveMap:tx(e),emissiveIntensity:0.9,alphaTest:0.5}));
  m.geometry.computeBoundingSphere();m.userData.strips=(vy=v=>v)=>{/* the name across the top and the menu, as pieces of the same sheet: their own colours in any glasses (core.js noFilt) */const P=[],U=[],I=[],c=Math.cos(ry),s=Math.sin(ry);for(const [a,b,e,f] of [[SX+0.05,2.60,SX+SW-0.05,SY-0.02],[0.92,1.48,2.0,2.5]]){const n=P.length/3;for(const [X,Y] of [[a,b],[e,b],[e,f],[a,f]]){P.push(x+X*c+1.158*s,y+Y,z-X*s+1.158*c);U.push((X-SX)/SW,vy(1-(SY-Y)/SH));}I.push(n,n+1,n+2,n,n+2,n+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();return g;};
  if(ry!==undefined&&!T.noTwin){const tw=noFilt(m,0.92,0.45,75);if(tw){tw.geometry=m.userData.strips();tw.userData.own=1;}}return m;}
