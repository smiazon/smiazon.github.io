// ============================================================================
//  MIKO — shopkit: the joinery, stone, cloth and ironwork of the shop fronts (2026-12-22, the owner: "realism", "not looping models and logos
//  of store fronts"). Two things live here:
//   1. the plan: every front asks for its parts (make and paint, door, awning, display, facade treatment...) and is given one that no other
//      front in view has. NEAR remembers what stands where; choose() walks a front's own candidates (from its name, so it is the same every
//      visit) to the first that is not already in view. What was read off a street photo (data/storefronts.json, src photo:) is kept; the
//      parts the photo does not settle are the ones that move. No dice: the town's seeded rand() is never touched.
//   2. the building: moulded cornices, scroll consoles, fluted and panelled pilasters, leaded and tracery transoms, risers in panel, tile,
//      stone and brick, a dozen door leaves, cloth awnings that sag between their ribs with cut valances, stone heads. All of it goes into
//      world.js's props batch as before (its fine and middle levels drop the small pieces with distance), so no draw is added.
// ============================================================================
import {THREE,PI,TERR,ofs} from './core.js';
import {hashS} from './storefronts.js';

let W=null;export function initKit(w){W=w;if(w.props){const B=w.props,lo=!!w.low;W={...w,props:{add:(g,m,c,k=1,sw=0)=>B.add(...grounded(g,m),c,k,sw===0&&!lo?kcode(c)*1e-4:sw)}};}}
/* (2026-12-23, Step 2 realism, the owner: "Contact: ambient occlusion where objects meet the ground, dirt at wall bases, no floating props")
   ON THE GROUND AS IT IS DRAWN. A front is built level, on the ground's height at its bay (TERR.anchor), and the ground's mesh is a 1 m or
   2 m grid of flat triangles (world.js buildGround): on a walk that falls or crowns, the mesh under a door mat, a step's riser, a plinth or
   a jamb can lie a few centimetres to a third of a metre lower than the bay, and the piece hung over it with daylight under its foot (63 of
   them around the eight cameras, ?propfloat). A piece whose foot is on the bay's floor (within 3.5 cm of it) and the ground lower than its
   foot under any corner (by more than 3 cm, less than 40 cm: a balcony's or an upper floor's kit is metres up and is left alone) has its
   foot let down to 1.5 cm into the drawn ground, its top where it was. Only upright pieces standing on their base (boxes, cylinders); a
   flat floor tile let down becomes a slab, so it gets its sides. W.gY: the drawn ground's height (world.js groundMeshY). Every tier */
const GR={n:0,max:0,tri:0};const _gb=new Map();
function grounded(g,m){if(!W.gY)return [g,m];const e=m.elements;if(Math.abs(e[1])>1e-6||Math.abs(e[9])>1e-6||e[5]<=0)return [g,m];/* (tilted: left as it is) */
  if(!g.boundingBox)g.computeBoundingBox();const bb=g.boundingBox;if(bb.min.y<-1e-4||bb.max.y<=0)return [g,m];
  const lo=e[13]+bb.min.y*e[5];if(lo>0.035||lo<-0.05)return [g,m];
  const wx=e[12]+e[0]*(bb.min.x+bb.max.x)/2+e[8]*(bb.min.z+bb.max.z)/2,wz=e[14]+e[2]*(bb.min.x+bb.max.x)/2+e[10]*(bb.min.z+bb.max.z)/2,base=TERR.anchor!==null?TERR.anchor:ofs(wx,wz);
  let gm=W.gY(wx,wz);for(const a of [bb.min.x,bb.max.x])for(const b of [bb.min.z,bb.max.z])gm=Math.min(gm,W.gY(e[12]+e[0]*a+e[8]*b,e[14]+e[2]*a+e[10]*b));
  const dr=base+lo-gm;if(!(dr>0.03&&dr<0.4))return [g,m];
  const y2=gm-0.015-base,hi=e[13]+bb.max.y*e[5],sy=(hi-y2)/(bb.max.y-bb.min.y),M=m.clone(),f=M.elements;f[5]=sy;f[13]=y2-bb.min.y*sy;GR.n++;GR.max=Math.max(GR.max,dr);
  const k=_gb.get(g),sd=k&&k!=='f'&&k!=='frl';if(sd)GR.tri+=8-2*k.length;return [sd?boxG('frlt'):g,M];}
/* (2026-12-26: the tiled floor before a recessed shop was laid level, so on a walk that falls or climbs it came up through the paving in white shards, first seen
   at the flat's own door) slope(): puts thin floor pieces on the ground's own slope there: the plane through the drawn ground's four corners, lifted clear of its highest */
function slope(C,uc,oc,w,d){const {P,ry}=C,G=(u,o)=>{const [x,z]=P(u,o);return W.gY?W.gY(x,z):ofs(x,z);},U=[-w/2,0,w/2],O=[-d/2,0,d/2],g=O.map(o=>U.map(u=>G(uc+u,oc+o)));
  const su=(g[0][2]+g[1][2]+g[2][2]-g[0][0]-g[1][0]-g[2][0])/(3*w),so=(g[2][0]+g[2][1]+g[2][2]-g[0][0]-g[0][1]-g[0][2])/(3*d);let c=-1e9;O.forEach((o,j)=>U.forEach((u,i)=>{c=Math.max(c,g[j][i]-su*u-so*o);}));
  const [x0,z0]=P(uc,oc),[x1,z1]=P(uc+1,oc),[x2,z2]=P(uc,oc+1),dx=(x1-x0)*su+(x2-x0)*so,dz=(z1-z0)*su+(z2-z0)*so;/* (the slope along the world's x and z) */
  return (u,o,y,ww,h,dd,col)=>{const [x,z]=P(u,o),M=W.mat(x,0,z,0,ry,0,ww,h,dd),e=M.elements,base=TERR.anchor!==null?TERR.anchor:ofs(x,z);e[1]=e[0]*dx+e[2]*dz||1e-5;e[9]=e[8]*dx+e[10]*dz||1e-5;e[13]=c+su*(u-uc)+so*(o-oc)+0.004+y-base;W.props.add(W.BOX,M,col);};}
export const kitGround=()=>({n:GR.n,max:+GR.max.toFixed(3),tri:GR.tri});/* (pieces let down, the most any was, the triangles their sides added) */
/* (2026-12-23, Step 2 realism, the owner: "Materials: real roughness and normal maps, trim sheets, tiling broken up with decals and grime") */
/* what each part is made of, for the highlights the props material gives in Human vision (facadepbr.js): a code in the batch's sway
   attribute, k/10000 (as wind sway that is a tenth of a millimetre: nothing moves), read back there as painted joinery, brass, cast iron,
   steel, bronze, glass, stone, polished stone and tile, aluminium, cloth, copper, slate or bare wood. Metals and glass go by their own
   colour (the kit's constants); the rest by the part being drawn (KC, set round awning, pilaster, riser, stone head, cornice, mansard, tub);
   painted joinery when nothing says otherwise, as most of a shop front is. Woodgrain's flags (negative) and anything that sways are kept.
   The low tier is left untagged (its batches drop an all-zero sway array) */
const KM={paint:1,brass:2,iron:3,steel:4,bronze:5,glass:6,stone:7,polish:8,alu:9,cloth:10,copper:11,slate:12,wood:13};
let KC=0,KCOL=null;const kas=(k,f)=>{const p=KC;KC=k;try{return f();}finally{KC=p;}};
function kcode(c){if(!KCOL){KCOL=new Map();const put=(k,a)=>{for(const v of a)KCOL.set(v,k);};
    put(KM.alu,METAL);put(KM.iron,[IRON,0x2c2d31,0x2a2c30,0x24252a,0x24262a,0x26272a,0x2a2a2c,0x15161a,0x1e1d1d,0x34363a,0x35353a]);put(KM.brass,[BRASS]);put(KM.steel,[STEEL,0x8a9094,0x9ca2a6,0x5a6064,0x7a8086]);
    put(KM.bronze,[BRONZE]);put(KM.glass,[0x93a8ae]);}
  const v=typeof c==='number'?c:c&&c.isColor?c.getHex():typeof c==='string'&&c[0]==='#'?parseInt(c.slice(1),16):null;return (v!==null&&KCOL.get(v))||KC||KM.paint;}/* world.js hands over its batches and helpers once: props, glow, mat, BOXB, CYLB, SPH0, CONEB, wood, WOOD, halo, low */
const h1=(s,k)=>hashS(s+'|'+k),pickH=(s,k,a)=>a[Math.floor(h1(s,k)*a.length)%a.length];
const _c=new THREE.Color(),_w=new THREE.Color(0xe8dcc0);
export const dark=(c,k=0.62)=>_c.set(c).multiplyScalar(k).getHex();
/* a lighter shade of a paint; one already pale goes a touch darker instead (a cream lit by a street lamp blew out to white) */
export const light=(c,k=0.3)=>{_c.set(c);const l=_c.r*0.3+_c.g*0.59+_c.b*0.11;return l>0.42?_c.multiplyScalar(0.9).getHex():_c.lerp(_w,k*Math.min(1,(0.5-l)/0.25)).getHex();};
/* white paint is never paper white in the street: a front's or a door's paint stops at a pale cream (the sun and a street lamp blew it out) */
const cap=(c,m=0.46)=>{if(c===undefined||c===null)return c;_c.set(c);const l=_c.r*0.3+_c.g*0.59+_c.b*0.11;return l>m?_c.multiplyScalar(m/l).getHex():_c.getHex();};
const rgb=c=>typeof c==='number'?[(c>>16)&255,(c>>8)&255,c&255]:rgb(parseInt(String(c).replace('#',''),16)||0);
/* a colour as the eye sorts it at a glance: a coarse step, so two near-blacks count as one */
export const qcol=c=>{const q=v=>Math.round(v/42);const [r,g,b]=rgb(c);return (q(r)<<6)|(q(g)<<3)|q(b);};/* (six steps a channel, as data/check_fronts.js counts them) */

// ---------------------------------------------------------------- 1. the plan
const REG=new Map();/* type → 32 m grid of {x,z,nx,nz,key,own} */
function cellsOf(type){let G=REG.get(type);if(!G)REG.set(type,G=new Map());return G;}
export function remember(type,x,z,key,own=''){const G=cellsOf(type),k=Math.floor(x/32)*65536+Math.floor(z/32);let a=G.get(k);if(!a)G.set(k,a=[]);a.push({x,z,key,own});}
/* how far the nearest thing of the same key is, within R (own: not counted against itself) */
export function twinAt(type,x,z,R,key,own=''){const G=cellsOf(type),n=Math.ceil(R/32),gx=Math.floor(x/32),gz=Math.floor(z/32);let bd=Infinity;
  for(let i=gx-n;i<=gx+n;i++)for(let j=gz-n;j<=gz+n;j++)for(const e of G.get(i*65536+j)||[]){if(e.key!==key||(own&&e.own===own))continue;const d=Math.hypot(e.x-x,e.z-z);if(d<=R&&d<bd)bd=d;}return bd;}
/* the first of n candidates (cand(i) gives [key, value]) that has no twin within R; if all have, the one whose twin is farthest. It is remembered */
export function choose(type,x,z,R,own,n,cand){let best=null,bd=-1;for(let i=0;i<n;i++){const c=cand(i);if(!c)continue;const d=twinAt(type,x,z,R,c[0],own);if(d===Infinity){best=c;break;}if(d>bd){bd=d;best=c;}}
  if(best)remember(type,x,z,best[0],own);return best?best[1]:null;}

/* the paints of the old town's shopfronts: greens, oxbloods, blues, browns, plums, creams, greys, a few brighter ones */
const PAINT=['#1e3a2a','#5a1e1e','#1c1d21','#1e2a3a','#3a2a1c','#24484a','#5a4a36','#2c4a3a','#6a2430','#2a4058','#3c2a40','#164048','#6a5232','#7a5a2a','#b5ab93','#c0b394','#3a4a2a','#8a3a24','#46586a','#a8b0a4',
  '#7c8a78','#b08a4a','#2e2438','#4c5e42','#8a7460','#a9afac','#5c2a48','#34565e','#96483a','#1e4a5e','#6e7a84','#c2bcac'];
const METAL=[0x2b2622,0x17181b,0x363b40,0xcfd0cc,0x8f969c,0x2f4038,0x6a3c26,0x1c2740,0x4a4f46,0x5c4a30,0x40242a,0xb0a48c];/* bronze, black, graphite, white, natural aluminium, green, weathering steel, navy, olive, brass, oxblood, champagne */
const STONES=['#b4ae9e','#a8a090','#c8bfae','#8e8a82','#9c9a94','#bdb39a','#7e7c78','#a89c88'];
const CLOTH=[['#6a1a22'],['#1e4a2e'],['#1a2a4a'],['#8a6a2a'],['#6a1a22','#e8e0cc'],['#1e4a2e','#e8e0cc'],['#1a2a4a','#e8e0cc'],['#26262a','#f0f0ea'],['#7a2a1a','#d8b878'],['#2a5a6a'],['#4a2a3a','#e0d4c0'],['#c8bca0'],['#b0622a','#efe4cc'],
  ['#2f6a64','#e6efe8'],['#8a2a4a'],['#5a6a34','#ece6d0'],['#c89a3a','#fff4d8'],['#34424e'],['#a83a30','#f2e6d6'],['#4a6a8a','#eef0ee'],['#5c3a6a'],['#d8d2c0','#8a8274']];
const FORMS=['slope','bull','wave','dome','roller'],EDGES=['scallop','point','key','straight','swag','fringe'];
const KINDS=['shop','stone','modern','recess','arcade','seg','curtain','shutters'];
const RISERS=['panel','tile','stone','glass','boards','diamond','brick','marble'];
const TRANS=['bars','small','lead','clear','tracery','border','slats','fan'],PILS=['plain','flute','panel','block','round','twin'],CORS=['ogee','cavetto','ovolo','step','torus','dentil'],CONS=['scroll','quad','none','stack'],SPAN=['none','curve','thin','rail'];
const HW=[0,1,2,3,4,5,6];
/* the door leaves a trade would have (leaf() below) */
const LEAVES={boutique:[0,3,4,1,8,10,7],bar:[2,5,6,4,11,0],resto:[0,3,4,10,11,1,8],cafe:[0,3,8,1,10,4],fast:[1,7,10],bank:[2,11,10,1],hotel:[11,4,1,2,10],grocery:[12],shop:[0,3,4,8,1,7]};
const PHOTO=sp=>/^photo/.test(sp.src||'');
/* the same paint worn paler, freshened deeper, or a step round the wheel */
/* a front that reads black in its photo is, close up, a very dark green, blue, brown or red */const DARKS=['#1a3a2a','#17304a','#46201c','#40301e','#2e4048','#3e2440','#404438','#4a3a2e'];
const shade=(c,name,i)=>{const a=h1(name,'sh'+i),b=h1(name,'sj'+i);_c.set(c);if(i>8&&_c.r+_c.g+_c.b<0.1&&a<0.75)return pickH(name,'dk'+i,DARKS);const o={h:0,s:0,l:0};_c.getHSL(o);_c.setHSL((o.h+(b-0.5)*0.05+1)%1,Math.min(1,o.s*(0.75+a*0.5)),Math.min(0.62,Math.max(0.05,o.l*(a<0.5?0.5+a*0.7:1.15+(a-0.5)*1.5)+(o.l<0.08&&a>=0.5?0.05:0))));return '#'+_c.getHexString();};
/* a business's front, settled once: its spec (storefronts.js) with the parts no neighbour in view has. at: [x,z] of its first bay drawn; ent: its trade's way in */
export function planFront(name,sp,x,z,ent,era){const fixed=PHOTO(sp),s={...sp};
  const paint=i=>i===0?s.fr:pickH(name,'fr'+i,PAINT);
  /* make, paint, riser, panes: as read off the photo, or the first of its own hands not in view within 75 m */
  const N=fixed?44:60,mk=choose('make',x,z,75,name,N,i=>{const k=fixed||i<8?s.k:pickH(name,'k'+i,era==='modern'?['modern','modern','recess']:KINDS.filter(q=>q!=='modern')),fr=fixed&&i?shade(paint(0),name,i):paint(i),rs=i===0?s.rs:pickH(name,'rs'+i,RISERS),mu=i===0?s.mu:1+Math.floor(h1(name,'mu'+i)*3);
    if(i<N-6&&twinAt('tone',x,z,19,qcol(fr),name)<Infinity)return null;/* (nor the paint of the front beside it: a photo's own colour is worn or freshened a step) */
    return [[k,qcol(fr),rs,mu].join('|'),{k,fr,rs,mu,i}];});remember('tone',x,z,qcol(mk.fr),name);
  if(mk.i){const st=/^(stone|seg)$/.test(mk.k);s.pi=st?(sp.k===mk.k&&sp.pi)||pickH(name,'pi',STONES):mk.fr;s.k=mk.k;s.fr=mk.fr;s.rs=mk.rs;s.mu=mk.mu;}
  /* its mouldings: the part a photo does not settle; the whole set new within 75 m */
  const det=choose('detail',x,z,75,name,80,i=>{const d={trp:pickH(name,'trp'+i,TRANS),pil:pickH(name,'pil'+i,PILS),cor:pickH(name,'cor'+i,CORS),con:pickH(name,'con'+i,CONS),spn:pickH(name,'spn'+i,SPAN),mod:Math.floor(h1(name,'mod'+i)*6)};return [[d.trp,d.pil,d.cor,d.con].join('|'),d];});
  Object.assign(s,det);
  /* its door */
  const DC=i=>i===0||(fixed&&s.dc&&i<24)?s.dc||s.fr:pickH(name,'dc'+i,PAINT),L=LEAVES[ent]||LEAVES.shop;
  Object.assign(s,choose('door',x,z,45,name,90,i=>{const d={leaf:L[(Math.floor(h1(name,'leaf')*L.length)+i)%L.length],hw:pickH(name,'hw'+i,HW),dc:DC(i),ovr:Math.floor(h1(name,'ovr'+i)*5)};return [[d.leaf,d.hw,qcol(d.dc)].join('|'),d];}));
  /* its awning, if it has one: the photo's cloth and form, the cut of its edge its own */
  if(s.aw){const a0=s.aw[0],canopy=a0==='canopy';if(canopy)s.awk={form:'glass',edge:'none',c:s.aw.slice(1)};else{const own=a0==='flat'?['roller','slope']:a0==='dome'?['dome','bull']:['slope','bull','wave','slope'];
    s.awk=choose('awning',x,z,60,name,70,i=>{const c=fixed&&i>5?s.aw.slice(1).map((q,j)=>j?q:shade(q,name,i)):fixed||i<6?s.aw.slice(1):pickH(name,'awc'+i,CLOTH);if(i<60&&twinAt('cloth',x,z,19,qcol(c[0]),name)<Infinity)return null;const form=fixed||i<20?own[(Math.floor(h1(name,'awf')*own.length)+i)%own.length]:pickH(name,'awf'+i,FORMS),edge=pickH(name,'awe'+i,EDGES);return [[form,edge,...c.map(qcol)].join('|'),{form,edge,c}];});if(s.awk)remember('cloth',x,z,qcol(s.awk.c[0]),name);}}
  s.ex=(s.ex||[]).slice();if(s.ex.length){/* the pots and boards at the door: not the same pair of planters two doors along */const e0=s.ex;s.exk=choose('extras',x,z,40,name,24,i=>{const v=Math.floor(h1(name,'ex'+i)*8);return [e0.slice().sort().join('+')+'|'+v,{v,d:i>=24}];}).v;}
  s.name=name;return s;}

// ---- the units with no known business: a quiet front, believable, never a filler shop
/* what stands behind the glass: an office with frosted film, a unit to let with papered windows, a lobby, drawn curtains, shut shutters, a store room,
   a workshop, a unit being done up, blinds, a studio's drapes. cells: how many painted versions of each (paintQuiet) */
const QUIET={bureau:10,louer:9,hall:8,rideaux:9,volets:8,reserve:7,atelier:8,travaux:6,stores:9,studio:6};export const QKEYS=Object.keys(QUIET);
const QPAINT=['#3a3a38','#4a4640','#2c3a34','#3c3230','#50483c','#5c5a54','#2e343c','#64584a','#46382e','#6c6a62','#3a4a44','#4c3a3a','#8a8478','#2a2c30','#7a7264','#54606a','#a09a8c','#5a4c40','#38424e','#6a5c54'];
let UNIT=null;
/* the unit an unnamed bay is in: the run of bays being drawn along a wall, cut every 6 to 13 m (or at a business) into shops' own widths */
export function unitOf(x0,z0,x1,z1,nx,nz,w,era,one){const u=UNIT;if(u&&u.nx*nx+u.nz*nz>0.99&&u.era===era&&Math.hypot(u.x1-x0,u.z1-z0)<0.35&&u.w+w<=u.max){u.x1=x1;u.z1=z1;u.w+=w;return u;}
  const id='u'+Math.round(x0*2)+','+Math.round(z0*2)+','+Math.round(nx*4),max=one?1e9:6+h1(id,'w')*7,x=(x0+x1)/2,z=(z0+z1)/2;UNIT={id,x1,z1,nx,nz,w,max,era,x,z};UNIT.sp=quietFront(id,x,z,era);return UNIT;}
function quietFront(id,x,z,era){const mod=era==='modern';const T=mod?['bureau','bureau','hall','stores','louer','bureau','atelier','studio','travaux','reserve']:QKEYS;
  const q=choose('quiet',x,z,70,id,70,i=>{const t=pickH(id,'t'+i,T),n=Math.floor(h1(id,'n'+i)*QUIET[t]);return [t+n,{t,n}];});
  const mk=choose('make',x,z,75,id,90,i=>{const k=mod?pickH(id,'k'+i,['modern','modern','recess']):pickH(id,'k'+i,['shop','stone','recess','seg','curtain','shutters','stone','arcade']),fr=mod?METAL[Math.floor(h1(id,'fr'+i)*METAL.length)]:pickH(id,'fr'+i,QPAINT),rs=pickH(id,'rs'+i,['panel','stone','boards','brick','panel','marble']),mu=1+Math.floor(h1(id,'mu'+i)*3);
    return [[k,qcol(fr),rs,mu].join('|'),{k,fr,rs,mu}];});
  const st=/^(stone|seg)$/.test(mk.k);const s={...mk,src:'quiet',quiet:q.t,qn:q.n,pi:st?pickH(id,'pi',STONES):mk.fr,pl:pickH(id,'pl',['#5e5a52','#6e6a62','#4a4640','#7a6a58']),tr:h1(id,'tr')<0.6?1:0,aw:null,ex:[],wc:'#c8c0b0',ac:'#6a6a64',name:''};
  Object.assign(s,choose('detail',x,z,75,id,80,i=>{const d={trp:pickH(id,'trp'+i,['bars','clear','small','slats','border']),pil:pickH(id,'pil'+i,PILS),cor:pickH(id,'cor'+i,CORS),con:pickH(id,'con'+i,['none','quad','none','stack']),spn:'none',mod:Math.floor(h1(id,'mod'+i)*6)};return [[d.trp,d.pil,d.cor,d.con].join('|'),d];}));
  Object.assign(s,choose('door',x,z,45,id,90,i=>{const d={leaf:pickH(id,'leaf'+i,mod?[1,7,9,10,13]:[2,0,3,11,5,9,13,8]),hw:pickH(id,'hw'+i,HW),dc:pickH(id,'dc'+i,mod?QPAINT:PAINT),ovr:0};return [[d.leaf,d.hw,qcol(d.dc)].join('|'),d];}));
  return s;}
/* an awning left up over a quiet unit: an old one, its cloth faded, no two alike in view */
export function planAwning(id,x,z){return choose('awning',x,z,60,id,70,i=>{const c=pickH(id,'qc'+i,CLOTH).map(q=>'#'+light(rgbHex(q),0.2).toString(16).padStart(6,'0')),form=pickH(id,'qf'+i,['slope','roller','slope','wave']),edge=pickH(id,'qe'+i,EDGES);return [[form,edge,...c.map(qcol)].join('|'),{form,edge,c}];});}
/* a house or office door in an ordinary bay: its leaf and paint not a neighbour's (col: kept when a photo gave it) */
export function planDoor(x,z,col,fixed){const id='d'+Math.round(x*2)+','+Math.round(z*2);return choose('door',x,z,45,id,90,i=>{const d={leaf:pickH(id,'l'+i,[2,0,3,4,8,9,11,13,5,14]),hw:pickH(id,'h'+i,HW),dc:fixed||i===0?col:pickH(id,'c'+i,PAINT)};return [[d.leaf,d.hw,qcol(d.dc)].join('|'),d];});}
/* a facade's treatment (world.js dressVic): roll(i) gives its i-th hand; own: its building, whose other faces match it on purpose */
export function planSkin(x,z,own,n,roll){const G=cellsOf('skinown');const prev=G.get(own);if(prev!==undefined&&own){const r=roll(prev);if(twinAt('skin',x,z,50,r[0],own)===Infinity){remember('skin',x,z,r[0],own);return r[1];}}/* (its other faces match, unless a neighbour on that street wears the same) */
  let at=0;const v=choose('skin',x,z,60,own,n,i=>{const r=roll(i);return [r[0],{v:r[1],i}];});if(own&&prev===undefined)G.set(own,v.i);return v.v;}

// ---------------------------------------------------------------- 2. the parts
const GC=new Map();const cache=(k,f)=>{let g=GC.get(k);if(!g)GC.set(k,g=f());return g;};
function geoOf(P){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.computeVertexNormals();return g;}
/* a profile [z out, y up] (from the back's foot, out, up the face, to the back's head) run along x, one metre long */
const PROFS={
  ogee:[[0,0],[.18,0],[.34,.16],[.52,.44],[.72,.68],[.94,.76],[1,.84],[1,1],[0,1]],
  cavetto:[[0,0],[.18,0],[.22,.3],[.4,.58],[.86,.77],[.88,.85],[1,.86],[1,1],[0,1]],
  ovolo:[[0,0],[.14,.12],[.6,.24],[.84,.46],[.9,.68],[1,.7],[1,1],[0,1]],
  step:[[0,0],[.3,0],[.3,.28],[.62,.28],[.62,.6],[1,.62],[1,1],[0,1]],
  torus:[[0,0],[.45,.08],[.84,.2],[1,.46],[.84,.72],[.5,.8],[.5,.88],[1,.9],[1,1],[0,1]],
  dentil:[[0,0],[.4,0],[.4,.36],[.68,.48],[.82,.7],[1,.74],[1,1],[0,1]],
  bevel:[[0,0],[.6,0],[1,.35],[1,1],[0,1]],sill:[[0,0],[.75,0],[.8,.2],[1,.3],[1,.75],[0,1]],
  scroll:[[0,0],[.3,.06],[.36,.2],[.26,.38],[.4,.58],[.8,.68],[1,.86],[1,1],[0,1]],
  quad:[[0,0],[.12,0],[.2,.32],[.44,.62],[1,.82],[1,1],[0,1]],stack:[[0,0],[.34,0],[.34,.3],[.62,.3],[.62,.62],[1,.62],[1,1],[0,1]]};
/* (a name with ~ after it: the same profile turned over, for a base) */
/* ...and with | after it: a length in the middle of a run, no ends */
const thinLine=(L,e)=>{if(L.length<3)return L;const [ax,ay]=L[0],[bx,by]=L[L.length-1],n=Math.hypot(bx-ax,by-ay)||1;let m=0,mi=0;for(let i=1;i<L.length-1;i++){const d=Math.abs((bx-ax)*(L[i][1]-ay)-(by-ay)*(L[i][0]-ax))/n;if(d>m){m=d;mi=i;}}return m<e?[L[0],L[L.length-1]]:[...thinLine(L.slice(0,mi+1),e).slice(0,-1),...thinLine(L.slice(mi),e)];};
export function prof(k0){return cache('p:'+k0,()=>{const mid=k0.endsWith('|'),k=mid?k0.slice(0,-1):k0;const L=k.endsWith('~')?PROFS[k.slice(0,-1)].map(([z,y])=>[z,1-y]).reverse():PROFS[k],P=[];for(let i=0;i<L.length-1;i++){const [z0,y0]=L[i],[z1,y1]=L[i+1];P.push(-.5,y0,z0,.5,y0,z0,.5,y1,z1,-.5,y0,z0,.5,y1,z1,-.5,y1,z1);}
  /* (the ends: the outline without the points that stand out less than a twelfth from the line between their neighbours) */
  const E=thinLine(L,0.085),V=E.map(p=>new THREE.Vector2(p[0],p[1])),T=mid?[]:THREE.ShapeUtils.triangulateShape(V,[]);for(const [a,b,c] of T){P.push(-.5,E[a][1],E[a][0],-.5,E[b][1],E[b][0],-.5,E[c][1],E[c][0],.5,E[a][1],E[a][0],.5,E[c][1],E[c][0],.5,E[b][1],E[b][0]);}return geoOf(P);});}
/* a cloth awning a metre wide, a metre out and a metre down (scaled): it sags between its ribs and wrinkles toward its edge. part 0 and 1 the
   two stripes' cloths, 2 the closed ends */
function cloth(form,nS,nR,part){return cache(['c',form,nS,nR,part].join(':'),()=>{const D=form==='slope'||form==='roller'?3:5,P=[];
  const F=t=>form==='bull'||form==='dome'?[Math.sin(t*PI/2),-(1-Math.cos(t*PI/2))]:form==='wave'?[t,-(Math.sin(t*PI/2)*0.72+t*0.28)]:[t,-t];
  const pt=(x,t)=>{const [z,y]=F(t),rib=Math.abs(Math.sin(PI*(x+.5)*nR)),sag=form==='roller'?0.035:0.075;return [x,y-sag*rib*Math.sin(PI*Math.min(1,t*0.94)),z+(form==='bull'||form==='dome'?-0.05*rib*Math.sin(PI*t):0)];};
  const tri=(a,b,c)=>{P.push(...a,...b,...c,...a,...c,...b);};/* (both faces: Miko looks up under it) */
  if(part<2){const seg=nS>1?1:Math.max(4,nR*4);for(let s=0;s<nS;s++){if((s&1)!==part&&nS>1)continue;for(let q=0;q<seg;q++){const x0=-.5+(s+q/seg)/nS,x1=-.5+(s+(q+1)/seg)/nS;for(let d=0;d<D;d++){const a=pt(x0,d/D),b=pt(x1,d/D),c=pt(x1,(d+1)/D),e=pt(x0,(d+1)/D);tri(a,e,c);tri(a,c,b);}}}}
  else for(const x of [-.5,.5])for(let d=0;d<D;d++){const a=pt(x,d/D),b=pt(x,(d+1)/D);tri([x,-1,0],a,b);if(d===D-1&&form!=='bull')tri([x,-1,0],b,[x,-1,b[2]]);}
  return geoOf(P);});}
/* its valance, a metre wide, hanging a metre from y 0: cut in scallops, points, keys, swags or straight, with soft folds */
function valance(edge,nS,part){return cache(['v',edge,nS,part].join(':'),()=>{const P=[];const tri=(a,b,c)=>{P.push(...a,...b,...c,...a,...c,...b);};
  const dn=f=>edge==='scallop'?-(0.55+0.45*Math.sqrt(Math.max(0,1-(2*f-1)**2))):edge==='point'?-(0.5+0.5*(1-Math.abs(2*f-1))):edge==='key'?(f<0.12||f>0.88?-0.55:-1):edge==='swag'?-(1-0.42*Math.sqrt(Math.max(0,1-(2*f-1)**2))):-1;
  const n=edge==='straight'||edge==='fringe'?1:edge==='key'?5:edge==='point'?2:4;for(let s=0;s<nS;s++){if((s&1)!==part&&nS>1)continue;for(let q=0;q<n;q++){const f0=q/n,f1=(q+1)/n,x0=-.5+(s+f0)/nS,x1=-.5+(s+f1)/nS,fo=x=>Math.sin(x*nS*PI*2)*0.6+Math.sin(x*nS*PI*3.1+1.3)*0.4;const z0=fo(x0),z1=fo(x1);
    const a=[x0,0,0],b=[x1,0,0],c=[x1,edge==='key'?dn((f0+f1)/2):dn(f1),z1],d=[x0,edge==='key'?dn((f0+f1)/2):dn(f0),z0];tri(a,d,c);tri(a,c,b);}}return geoOf(P);});}
/* an awning over [uc-aw/2, uc+aw/2]: head at y0, dep out; its cloth, valance, front bar, arms */
function awning_(C,uc,off,y0,aw,dep,A,o={}){const {P,ry,KY,at}=lean(C),{mat,props}=W;if(aw<0.5)return;const cs=(A.c||[]).map(c=>rgb(c)).map(([r,g,b])=>(r<<16)|(g<<8)|b),c0=cs[0]??0x6a1a22,c1=cs.length>1?cs[1]:c0;
  if(A.form==='glass'){/* a glass and iron marquise on rods */const fr=0x2a2c30;at(uc,off+dep/2,y0,aw,0.02,dep,0x93a8ae);const n=Math.max(2,Math.round(aw/0.6));for(let i=0;i<=n;i++)at(uc-aw/2+i*aw/n,off+dep/2,y0-0.03,0.03,0.05,dep,fr);at(uc,off+dep,y0-0.05,aw+0.04,0.1,0.04,fr);at(uc,off+0.02,y0-0.05,aw+0.04,0.1,0.05,fr);
    for(let i=0;i<n;i++)W.props.add(prof('quad'),mat(...xy(P(uc-aw/2+(i+0.5)*aw/n,off+dep+0.02),(y0-0.16)*KY),0,ry,0,aw/n*0.7,0.12*KY,0.03),fr);for(const q of [-1,1]){const [x,z]=P(uc+q*(aw/2-0.12),off+dep/2);props.add(W.BOXB,mat(x,(y0+0.34)*KY,z,-0.62,ry,0,0.02,0.02,Math.hypot(dep,0.66)),fr);}return;}
  const drop=(A.form==='roller'?0.3:A.form==='bull'||A.form==='dome'?0.72:0.5)*dep+(o.up||0),nS=cs.length>1?Math.max(5,Math.round(aw/0.24)|1):Math.max(4,Math.round(aw/0.3)),nR=Math.max(1,Math.round(aw/0.95)),plain=cs.length<2;
  const [x,z]=P(uc,off);const M=mat(x,y0*KY,z,0,ry,0,aw,drop*KY,dep);
  props.add(cloth(A.form,plain?1:nS,nR,0),M,c0);if(!plain)props.add(cloth(A.form,nS,nR,1),M,c1);if(A.form!=='roller'&&A.form!=='wave')props.add(cloth(A.form,1,nR,2),M,dark(c0,0.86));
  const vh=A.edge==='straight'?0.2:A.edge==='swag'?0.3:0.25,[vx,vz]=P(uc,off+dep);const V=mat(vx,(y0-drop)*KY,vz,0,ry,0,aw,vh*KY,0.022);
  props.add(valance(A.edge,nS,0),V,c0,1,0.05);if(nS>1)props.add(valance(A.edge,nS,1),V,plain?c0:c1,1,0.05);
  if(A.edge==='fringe')for(let i=0,n=Math.round(aw/0.09);i<n;i++){at(uc-aw/2+(i+0.5)*aw/n,off+dep,y0-drop-vh-0.07,0.03,0.08,0.012,plain?light(c0,0.55):c1);}
  else if(plain)at(uc,off+dep+0.006,y0-drop-0.06,aw,0.025,0.01,light(c0,0.5));/* (its piping) */
  /* the head box it rolls into, the front bar, the folding arms */const MT=0x2c2d31;if(A.form==='roller')W.props.add(prof('torus'),mat(...xy(P(uc,off-0.02),(y0-0.04)*KY),0,ry,0,aw+0.06,0.14*KY,0.15),light(c0,0.12));else at(uc,off,y0-0.02,aw+0.03,0.05,0.05,MT);
  at(uc,off+dep-0.015,y0-drop-0.015,aw,0.035,0.035,MT);for(const q of [-1,1]){const [ax,az]=P(uc+q*(aw/2-0.06),off+dep*0.5);props.add(W.BOXB,mat(ax,(y0-drop*0.8)*KY,az,0.08,ry,0,0.028,0.028,dep),MT);}}
const xy=(p,y)=>[p[0],y,p[1]];
/* boxes without the faces nobody can see: a lining or a panel a finger thick is its face alone; what is over the head has no top, what is under it no foot; none
   has a back. Same boxes, less than half the triangles */
const FACES={f:[[-.5,0,.5],[.5,0,.5],[.5,1,.5],[-.5,1,.5]],r:[[.5,0,.5],[.5,0,-.5],[.5,1,-.5],[.5,1,.5]],l:[[-.5,0,-.5],[-.5,0,.5],[-.5,1,.5],[-.5,1,-.5]],t:[[-.5,1,.5],[.5,1,.5],[.5,1,-.5],[-.5,1,-.5]],b:[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]]};
const boxG=k=>cache('bx:'+k,()=>{const P=[],U=[];for(const f of k){const [a,b,c,d]=FACES[f];P.push(...a,...b,...c,...a,...c,...d);U.push(0,0,1,0,1,1,0,0,1,1,0,1);}const g=geoOf(P);g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));_gb.set(g,k);return g;});/* (_gb: which faces, for grounded) */
/* (a thin upright shows its front and two sides, a thin rail its front and the side that faces the eye: their ends are let into the frame) */
const boxFor=(y,h,d,w=1)=>boxG(d<=0.02?'f':w<0.075&&h>0.3?'frl':h<0.075&&w>0.3?(y+h<1.25?'ft':y>2.15?'fb':'ftb'):y+h<1.25?'frlt':y>2.15?'frlb':'frltb');
const LEAN=new WeakMap();const lean=C=>{let L=LEAN.get(C);if(L)return L;const {P,ry,KY}=C;L=Object.create(C);L.at=(u,off,y,w,h,d,col)=>{const [x,z]=P(u,off);W.props.add(boxFor(y,h,d,w),W.mat(x,y*KY,z,0,ry,0,w,h*KY,d),col);};LEAN.set(C,L);LEAN.set(L,L);return L;};

/* a door leaf w wide and h tall centred at lc: 0 glass over a raised panel, 1 all glass, 2 six panels, 3 small panes over a panel, 4 a round-headed light,
   5 boards on iron straps, 6 a porthole, 7 a steel grid, 8 glass over a cross-buck, 9 slats with a slot light, 10 three lights, 11 tall etched glass,
   12 sliding glass, 13 four panels and a letter plate, 14 a half-glazed door with side beading. hand: +1 its handle toward +u. gl(uc,off,y,w,h) puts the glass in */
const BRASS=0xc8a050,STEEL=0xb0b5ba,IRON=0x1b1b1e,BRONZE=0x6e4c2a;const FIN=[BRASS,BRASS,BRASS,STEEL,IRON,BRONZE,STEEL];
export function leaf(C,lc,w,h,st,col,hand,hw,gl){const {at,P,ry,KY}=lean(C),{mat,props}=W;const D=dark(col),T=light(col,0.14),fin=FIN[hw]||BRASS;/* (off: 0.05 the leaf's face) */
  const wood=(u,o,y,ww,hh,d,c)=>{if(W.low||!W.wood){at(u,o,y,ww,hh,d,c);return;}const [x,z]=P(u,o);W.wood(props,...grounded(boxG('frl'),mat(x,y*KY,z,0,ry,0,ww,hh*KY,d)),c,W.WOOD.PAINT,{vert:true});};/* (grounded: woodgrain re-centres the box, so it is let down here) */
  const panel=(u,y,ww,hh)=>{at(u,0.079,y,ww,hh,0.012,D);at(u,0.086,y+0.045,Math.max(0.02,ww-0.09),Math.max(0.02,hh-0.09),0.016,T);};
  const rails=(u,ww,ys)=>{for(const y of ys)at(u,0.09,y,ww,0.045,0.03,col);};
  if(st===1||st===12){const fr=st===12?0x3a3e44:col;at(lc,0.05,0.02,w,h-0.02,0.04,fr);gl(lc,0.076,st===12?0.05:0.12,w-0.12,h-(st===12?0.16:0.28));if(st===1){at(lc,0.08,0.02,w,0.1,0.02,dark(fr));}}
  else if(st===7){at(lc,0.05,0.02,w,h-0.02,0.04,col);gl(lc,0.076,0.1,w-0.1,h-0.2);for(let i=1;i<3;i++)at(lc-w/2+i*w/3,0.09,0.08,0.028,h-0.16,0.026,col);for(let i=1;i<5;i++)at(lc,0.09,0.08+i*(h-0.16)/5,w-0.08,0.028,0.026,col);}
  else if(st===10){wood(lc,0.05,0.02,w,h-0.02,0.05,col);for(let i=0;i<3;i++){const y0=0.2+i*(h-0.32)/3,hh=(h-0.32)/3-0.1;gl(lc,0.08,y0,w-0.28,hh);at(lc,0.092,y0-0.03,w-0.24,0.03,0.02,T);}}
  else if(st===2||st===13||st===5||st===9){wood(lc,0.05,0.02,w,h-0.02,0.05,col);
    if(st===2){for(const q of [-1,1]){const pw=w/2-0.13;panel(lc+q*w/4.2,0.14,pw,h*0.24);panel(lc+q*w/4.2,h*0.36,pw,h*0.32);panel(lc+q*w/4.2,h*0.76,pw,h*0.17);}}
    else if(st===13){for(const q of [-1,1]){const pw=w/2-0.13;panel(lc+q*w/4.2,0.16,pw,h*0.3);panel(lc+q*w/4.2,h*0.5,pw,h*0.42);}at(lc,0.096,h*0.43,0.27,0.055,0.014,fin);at(lc,0.104,h*0.43+0.012,0.2,0.028,0.006,dark(fin,0.4));}
    else if(st===5){const n=Math.max(3,Math.round(w/0.16));for(let i=1;i<n;i++)at(lc-w/2+i*w/n,0.077,0.04,0.012,h-0.08,0.006,D);for(const y of [h*0.18,h*0.78]){at(lc-hand*0.04,0.09,y,w-0.12,0.065,0.018,IRON);for(const q of [-0.34,0,0.3])at(lc+q*w,0.102,y+0.018,0.028,0.028,0.012,0x35353a);}
      at(lc,0.078,h*0.56,0.26,0.3,0.012,0x0e0c0a);for(let i=0;i<4;i++)at(lc-0.1+i*0.067,0.092,h*0.56,0.012,0.3,0.012,IRON);at(lc,0.092,h*0.56+0.14,0.26,0.012,0.012,IRON);}
    else{const n=Math.round(h/0.13);for(let i=1;i<n;i++)at(lc,0.077,i*h/n,w-0.02,0.012,0.006,D);gl(lc+hand*(w/2-0.2),0.082,h*0.2,0.12,h*0.62);}}
  else if(st===6){wood(lc,0.05,0.02,w,h-0.02,0.05,col);const y=h*0.66,r=Math.min(0.22,w*0.24);gl(lc,0.08,y-r*0.72,r*1.44,r*1.44);const [x,z]=P(lc,0.09);props.add(ringG(),mat(x,y*KY,z,0,ry,0,r,r*KY,0.05),fin);panel(lc,0.16,w-0.26,h*0.28);for(let i=0;i<9;i++)at(lc-w/2+0.09+i*(w-0.18)/8,0.082,h*0.46,0.022,0.022,0.012,fin);}
  else{/* glass over wood: 0, 3, 4, 8, 11, 14 */const gy=st===11?0.3:st===14?h*0.5:0.34*h,gw=w-(st===11?0.24:0.28),gh=h-gy-0.16;wood(lc,0.05,0.02,w,h-0.02,0.05,col);
    if(st===4){const R=gw/2;gl(lc,0.08,gy,gw,gh);/* (a square light, its corners filled to a round head) */const [x,z]=P(lc,0.088);props.add(headG(),mat(x,(gy+gh-R)*KY,z,0,ry,0,gw,R*KY,0.02),col);panel(lc,0.14,gw+0.02,gy-0.26);}
    else{gl(lc,0.08,gy,gw,gh);
      if(st===3){for(let i=1;i<3;i++)at(lc-gw/2+i*gw/3,0.092,gy,0.024,gh,0.02,col);for(let i=1;i<4;i++)at(lc,0.092,gy+i*gh/4,gw,0.024,0.02,col);panel(lc,0.14,gw+0.02,gy-0.26);}
      else if(st===8){at(lc,0.079,0.14,gw+0.04,gy-0.24,0.012,D);const L=Math.hypot(gw,gy-0.3),a=Math.atan2(gy-0.3,gw);for(const q of [-1,1]){const [x,z]=P(lc,0.09);props.add(W.BOX,mat(x,(0.14+(gy-0.24)/2)*KY,z,0,ry,q*a,L,0.06,0.018),T);}}
      else if(st===11){for(const q of [-1,1])at(lc+q*(gw/2-0.05),0.09,gy,0.016,gh,0.012,T);at(lc,0.088,0.06,gw+0.04,0.18,0.014,fin);}
      else if(st===14){for(const q of [-1,1])panel(lc+q*gw/4,0.14,gw/2-0.04,gy-0.26);at(lc,0.092,gy+gh*0.72,gw,0.024,0.02,col);}
      else panel(lc,0.14,gw+0.02,gy-0.26);}
    if(st===0&&(hw&1))at(lc,0.094,0.05,w-0.08,0.07,0.012,fin);}/* a kick plate */
  /* the handle */const hu=lc+hand*(w/2-0.075),hy=h*0.42;
  if(st===12)return;if(hw===0){const [x,z]=P(hu,0.12);props.add(W.SPH0,mat(x,(hy+0.02)*KY,z,0,0,0,0.034,0.034,0.034),fin);at(hu,0.095,hy-0.03,0.06,0.1,0.012,fin);}
  else if(hw===1){at(hu,0.095,hy-0.09,0.05,0.24,0.012,fin);at(hu-hand*0.05,0.125,hy+0.03,0.13,0.022,0.022,fin);}
  else if(hw===2||hw===3){const L=hw===3?Math.min(1.1,h*0.42):0.42;at(hu,0.135,hy-L/2+0.05,0.028,L,0.028,fin);for(const q of [0.1,0.9])at(hu,0.11,hy-L/2+0.05+L*q,0.022,0.022,0.05,fin);}
  else if(hw===4){const [x,z]=P(hu,0.105);props.add(ringG(),mat(x,(hy-0.03)*KY,z,0,ry,0,0.05,0.05,0.03),fin);at(hu,0.095,hy+0.01,0.045,0.05,0.02,fin);}
  else if(hw===5){at(hu,0.135,hy-0.1,0.03,0.24,0.026,fin);for(const q of [0,1])at(hu,0.105,hy-0.1+q*0.21,0.03,0.03,0.06,fin);at(hu,0.092,hy-0.15,0.075,0.34,0.008,dark(fin,0.75));}
  else{at(hu,0.092,hy-0.12,0.085,0.32,0.01,fin);at(hu,0.13,hy-0.02,0.02,0.12,0.05,fin);}}
const ringG=()=>cache('ring',()=>new THREE.TorusGeometry(1,0.14,5,18));
/* the two spandrels that turn a square opening's head round (1 wide, 1 tall, springing at 0) */
const headG=()=>cache('head',()=>{const P=[],n=8;for(const s of [-1,1])for(let i=0;i<n;i++){const a0=PI/2*i/n,a1=PI/2*(i+1)/n;const p0=[s*.5*Math.cos(a0),Math.sin(a0),1],p1=[s*.5*Math.cos(a1),Math.sin(a1),1],k=[s*.5,1.02,1];if(s>0)P.push(...p0,...k,...p1);else P.push(...p0,...p1,...k);}return geoOf(P);});
/* a curved bracket filling the corner of a pane (1×1, the corner at 0,0, reaching along +x and down -y) */
const spanG=()=>cache('span',()=>{const P=[],n=7;for(let i=0;i<n;i++){const a0=PI/2*i/n,a1=PI/2*(i+1)/n;const p0=[1-Math.sin(a0),-(1-Math.cos(a0)),1],p1=[1-Math.sin(a1),-(1-Math.cos(a1)),1];P.push(0,0,1,...p0,...p1,0,0,1,...p1,...p0);}return geoOf(P);});/* (both faces: it is mirrored for the other corner) */
const discG=()=>cache('disc',()=>new THREE.CylinderGeometry(1,1,1,14).rotateX(PI/2));

function pilaster_(C,pu,pw,H,st,col,stone){const {at,P,ry,KY}=lean(C),{props,mat}=W;const D=dark(col),L=light(col);const bt=0.42,cy=H-0.74,box=(o,y,w,h,d,c)=>at(pu,o,y,w,h,d,c);
  if(st==='round'){box(0.06,0,pw,H-0.45,0.12,D);const [x,z]=P(pu,0.17);props.add(W.CYLB,mat(x,bt*KY,z,0,0,0,Math.min(0.105,pw*0.4),(cy-bt)*KY,Math.min(0.105,pw*0.4)),col);for(const y of [bt,cy-0.07])props.add(W.CYLB,mat(x,y*KY,z,0,0,0,Math.min(0.14,pw*0.52),0.06*KY,Math.min(0.14,pw*0.52)),L);}
  else if(st==='twin'){box(0.06,0,pw,H-0.45,0.12,D);for(const q of [-1,1]){const [x,z]=P(pu+q*pw*0.24,0.16);props.add(W.CYLB,mat(x,bt*KY,z,0,0,0,0.042,(cy-bt)*KY,0.042),col);}box(0.15,H*0.42,pw*0.8,0.05,0.14,L);}
  else{box(0.12,0,pw,H-0.45,0.22,col);
    if(st==='flute'){const n=Math.max(3,Math.round(pw/0.075));for(let i=0;i<n;i++)at(pu-pw/2+(i+0.5)*pw/n,0.232,bt+0.1,pw/n*0.42,cy-bt-0.2,0.008,D);}
    else if(st==='panel'){box(0.232,bt+0.12,pw*0.62,(cy-bt)*0.4,0.008,D);box(0.236,bt+0.17,pw*0.62-0.09,(cy-bt)*0.4-0.1,0.012,L);box(0.232,bt+0.12+(cy-bt)*0.46,pw*0.62,(cy-bt)*0.42,0.008,D);box(0.236,bt+0.17+(cy-bt)*0.46,pw*0.62-0.09,(cy-bt)*0.42-0.1,0.012,L);}
    else if(st==='block'){for(let y=bt,k=0;y<cy-0.1;y+=0.36,k++)box(0.13,y+0.015,pw+(k%2?0.03:0.07),0.32,0.23,k%2?col:L);}
    else for(const y of [1.5,2.7])box(0.2,y,pw*0.7,0.05,0.075,L);}
  /* base and capital */props.add(prof(stone?'step~':'ovolo~'),mat(...xy(P(pu,0.02),0),0,ry,0,pw+0.12,bt*KY,0.29),D);
  props.add(prof(stone?'step':'cavetto'),mat(...xy(P(pu,0.02),cy*KY),0,ry,0,pw+0.13,0.26*KY,0.31),L);}
function console_(C,u,top,fasc,st,col){if(st==='none')return;const {P,ry,KY}=C,[x,z]=P(u,0.14);W.props.add(prof(st),W.mat(x,(top-0.08)*KY,z,0,ry,0,0.17,(fasc+0.14)*KY,0.24),light(col,0.2));if(st==='scroll'){const [x2,z2]=P(u,0.36);W.props.add(discG(),W.mat(x2,(top+fasc-0.06)*KY,z2,0,ry+PI/2,0,0.055,0.055*KY,0.19),light(col,0.35));}}
function transom(C,L0,L1,y,h,st,col,door){const {at,P,ry,KY}=lean(C),gw=L1-L0,gc=(L0+L1)/2,{props,mat}=W;at(gc,0.12,y,gw,0.06,0.09,col);at(gc,0.12,y+h-0.04,gw,0.05,0.09,col);const y0=y+0.06,hh=h-0.1;
  if(st==='bars'){const n=Math.max(2,Math.round(gw/0.36));for(let i=1;i<n;i++)at(L0+i*gw/n,0.12,y0,0.03,hh,0.05,col);}
  else if(st==='small'){const n=Math.max(3,Math.round(gw/0.24));for(let i=1;i<n;i++)at(L0+i*gw/n,0.12,y0,0.024,hh,0.05,col);at(gc,0.12,y0+hh/2-0.012,gw,0.024,0.05,col);}
  else if(st==='lead'){const n=Math.max(3,Math.round(gw/0.34)),w=gw/n,a=Math.atan2(hh,w),L=Math.hypot(hh,w);for(let i=0;i<n;i++)for(const q of [-1,1]){const [x,z]=P(L0+(i+0.5)*w,0.105);props.add(W.BOX,mat(x,(y0+hh/2)*KY,z,0,ry,q*a,L,0.016,0.02),0x34363a);}}
  else if(st==='tracery'){const n=Math.max(2,Math.round(gw/0.5)),w=gw/n;for(let i=0;i<n;i++){const [x,z]=P(L0+(i+0.5)*w,0.1);props.add(headG(),mat(x,(y0+hh*0.35)*KY,z,0,ry,0,w-0.03,hh*0.65*KY,0.03),col);if(i)at(L0+i*w,0.12,y0,0.04,hh,0.05,col);}}
  else if(st==='border'){const GL=[0x8a2a2a,0x2a5a8a,0xc89a30,0x2f6a44];const n=Math.max(4,Math.round(gw/0.28));for(let i=0;i<n;i++)for(const yy of [y0,y0+hh-0.08])W.glow.add(W.BOXB,mat(...xy(P(L0+(i+0.5)*gw/n,0.05),yy*KY),0,ry,0,gw/n-0.02,0.075*KY,0.01),GL[(i+(yy>y0?2:0))%4],0.32);for(const yy of [y0+0.085,y0+hh-0.095])at(gc,0.11,yy,gw,0.014,0.02,0x34363a);for(let i=1;i<n;i+=2)at(L0+i*gw/n,0.11,y0,0.014,hh,0.02,0x34363a);}
  else if(st==='slats'){for(let i=0;i<4;i++)at(gc,0.1,y0+i*hh/4,gw,hh/4-0.04,0.05,i%2?dark(col):col);}
  else if(st==='fan'){const n=Math.max(1,Math.round(gw/1.1)),w=gw/n;for(let i=0;i<n;i++){const u=L0+(i+0.5)*w;for(let k=0;k<5;k++){const a=(k-2)*0.52;const [x,z]=P(u+Math.sin(a)*hh*0.5,0.1);props.add(W.BOX,mat(x,(y0+Math.cos(a)*hh*0.5)*KY,z,0,ry,-a,0.018,hh,0.02),col);}if(i)at(L0+i*w,0.12,y0,0.04,hh,0.05,col);}}}
function riserAt_(C,L0,L1,h,st,col,pl){const {at,P,ry,KY}=lean(C),gw=L1-L0,gc=(L0+L1)/2,D=dark(col),L=light(col),{props,mat}=W;const n=Math.max(1,Math.round(gw/0.95));
  if(st==='glass'){at(gc,0.1,0,gw,h,0.08,D);return;}
  if(st==='tile'||st==='diamond'){at(gc,0.1,0,gw,h,0.08,pl);const t2=dark(pl,0.55),t3=light(pl,0.45),nt=Math.max(4,Math.round(gw/(st==='tile'?0.17:0.24))),w=gw/nt;for(let i=0;i<nt;i++){if(st==='tile')for(let j=0;j<3;j++){if((i+j)%2)at(L0+(i+0.5)*w,0.142,0.06+j*(h-0.1)/3,w-0.008,(h-0.1)/3-0.008,0.008,j===1?t2:t3);}else{const [x,z]=P(L0+(i+0.5)*w,0.142);props.add(W.BOX,mat(x,(h*0.5)*KY,z,0,ry,PI/4,w*0.62,w*0.62,0.012),i%2?t2:t3);}}at(gc,0.145,0.02,gw,0.035,0.012,t2);at(gc,0.145,h-0.05,gw,0.035,0.012,t2);}
  else if(st==='brick'){at(gc,0.1,0,gw,h,0.08,0x5c3226);const rows=Math.max(3,Math.round(h/0.09));for(let j=0;j<rows;j++){const nb=Math.max(3,Math.round(gw/0.24));for(let i=0;i<nb;i++)at(L0+(i+0.25+(j%2)*0.5)*gw/nb,0.143,j*h/rows+0.006,gw/nb-0.014,h/rows-0.014,0.008,[0x7a4030,0x6a3424,0x84503a][(i*7+j*3)%3]);}}
  else if(st==='boards'){at(gc,0.1,0,gw,h,0.08,col);const nb=Math.max(4,Math.round(gw/0.13));for(let i=1;i<nb;i++)at(L0+i*gw/nb,0.142,0.03,0.014,h-0.06,0.006,D);at(gc,0.15,0.02,gw,0.1,0.02,D);}
  else if(st==='marble'){at(gc,0.1,0,gw,h,0.08,pl);for(let i=0;i<n;i++){at(L0+(i+0.5)*gw/n,0.143,0.05,gw/n-0.03,h-0.1,0.01,light(pl,0.18));for(let k=0;k<3;k++){const [x,z]=P(L0+(i+0.2+k*0.28)*gw/n,0.15);props.add(W.BOX,mat(x,h*(0.35+0.12*k)*KY,z,0,ry,0.7-k*0.5,gw/n*0.34,0.008,0.004),light(pl,0.6));}}}
  else if(st==='stone'){at(gc,0.1,0,gw,h,0.08,pl);for(let i=1;i<n;i++)at(L0+i*gw/n,0.142,0,0.014,h,0.006,dark(pl));at(gc,0.142,h*0.5,gw,0.012,0.006,dark(pl));}
  else{at(gc,0.1,0,gw,h,0.08,col);const np=Math.max(1,Math.round(gw/0.85));for(let i=0;i<np;i++){const u=L0+(i+0.5)*gw/np,w=gw/np-0.16;at(u,0.142,0.1,w,h-0.2,0.008,D);at(u,0.147,0.145,w-0.09,h-0.29,0.016,L);}}
  props.add(prof('sill'),mat(...xy(P(gc,0.08),(h-0.01)*KY),0,ry,0,gw+0.04,0.085*KY,0.17),st==='stone'||st==='marble'?light(pl,0.35):L);}
/* a stone head over an opening [L0,L1] whose foot is at y: a flat arch of voussoirs, a segment, a basket arch, a lintel with a carved key */
function stoneHead_(C,L0,L1,y,st,col){const {P,ry,KY,at,ts}=lean(C),{props,mat}=W;const gc=(L0+L1)/2,gw=L1-L0+0.3,D=dark(col,0.86),L=light(col,0.22);
  if(st==='flat'){const n=Math.max(5,Math.round(gw/0.26)|1);for(let i=0;i<n;i++){const f=(i+0.5)/n-0.5,key=i===(n>>1);const [x,z]=P(gc+f*gw,key?0.2:0.15);props.add(W.BOXB,mat(x,(y-0.02)*KY,z,0,ry,-f*0.5*ts,gw/n-0.014,(key?0.52:0.4)*KY,0.2),key?L:i%2?col:D);}}
  else if(st==='lintel'){at(gc,0.16,y,gw,0.36,0.2,col);const [x,z]=P(gc,0.28);props.add(discG(),mat(x,(y+0.18)*KY,z,0,ry,0,0.11,0.11*KY,0.05),L);props.add(discG(),mat(x,(y+0.18)*KY,z,0,ry,0,0.055,0.055*KY,0.08),D);for(const q of [-1,1])at(gc+q*gw*0.3,0.265,y+0.08,gw*0.22,0.2,0.012,L);props.add(prof('cavetto'),mat(...xy(P(gc,0.06),(y+0.36)*KY),0,ry,0,gw+0.14,0.12*KY,0.26),L);}
  else{const rise=st==='seg'?Math.min(0.42,gw*0.17):Math.min(0.46,gw*0.22),n=Math.max(7,Math.round(gw/0.3)|1);const f=x=>st==='seg'?rise*(1-4*x*x):rise*Math.pow(Math.max(0,1-Math.pow(Math.abs(2*x),2.6)),0.5);
    for(let i=0;i<n;i++){const a=i/n-0.5,b=(i+1)/n-0.5,ya=f(a),yb=f(b),m=(a+b)/2,ang=Math.atan2(yb-ya,gw/n),key=i===(n>>1);const [x,z]=P(gc+m*gw,key?0.2:0.15);props.add(W.BOXB,mat(x,(y-0.06+(ya+yb)/2)*KY,z,0,ry,ang*ts,Math.hypot(gw/n,yb-ya)-0.012,(key?0.4:0.28)*KY,0.2),key?L:i%2?col:D);}}}
/* over the door, by trade and by hand: a cloth hood, a glass marquise, a copper barrel, a stone surround, a pediment, a lamp */
function overDoor(C,du,dw,dh,EN,S,col,lit,room,stone){const {at,P,ry,KY,clear}=C,{props,glow,mat}=W;const v=S.ovr|0,q01=S.name?h1(S.name,'od'):0.5;if(room<1.4&&EN!=='bank')return;const dp=Math.min(1.3,clear*0.22);
  const lamp=(u,y,c=0xffc070)=>{const [x,z]=P(u,0.3);at(u,0.08,y+0.05,0.1,0.18,0.03,IRON);at(u,0.2,y+0.17,0.025,0.025,0.24,IRON);const t=Math.floor(q01*3);if(t===0){props.add(W.CONEB,mat(x,(y+0.06)*KY,z,0,ry,0,0.11,0.11,0.11),IRON);glow.add(W.SPH0,mat(x,(y+0.03)*KY,z,0,0,0,0.05,0.05,0.05),c,2.2);}
    else if(t===1){glow.add(W.SPH0,mat(x,(y+0.02)*KY,z,0,0,0,0.085,0.085,0.085),c,1.8);at(u,0.3,y+0.1,0.08,0.05,0.08,BRASS);}else{for(const a of [-1,1])for(const b of [-1,1])at(u+a*0.06,0.3+b*0.06,y-0.12,0.014,0.24,0.014,IRON);props.add(W.CONEB,mat(x,(y+0.12)*KY,z,0,ry+PI/6,0,0.13,0.12,0.13),IRON);glow.add(W.BOXB,mat(x,(y-0.09)*KY,z,0,ry,0,0.07,0.17,0.07),c,1.6);}W.halo(x,y*KY,z,0.8,'#ffb868',0.3);};
  const pediment=(c,seg)=>{const w=dw+0.7;at(du,0.14,dh+0.06,w,0.12,0.26,c);if(seg){for(let i=0;i<9;i++){const a=(i/8-0.5)*PI*0.72;const [x,z]=P(du+Math.sin(a)*w*0.46,0.16);props.add(W.BOX,mat(x,(dh+0.14+Math.cos(a)*0.26)*KY,z,0,ry,-a*C.ts,w*0.14,0.08,0.28),c);}}else for(const s of [-1,1]){const [x,z]=P(du+s*w/4,0.16);props.add(W.BOX,mat(x,(dh+0.32)*KY,z,0,ry,-s*0.32*C.ts,w/2*1.07,0.08,0.28),c);}};
  if(EN==='bank'){const SC=stone;for(const q of [-1,1]){const u=du+q*(dw/2+0.17);if(v%2){at(u,0.08,0,0.3,0.36,0.34,dark(SC));const [x,z]=P(u,0.2);props.add(W.CYLB,mat(x,0.36*KY,z,0,0,0,0.12,(dh-0.4)*KY,0.12),SC);at(u,0.1,dh-0.06,0.32,0.12,0.36,light(SC));}else{at(u,0.08,0,0.26,dh+0.08,0.3,SC);at(u,0.1,0,0.34,0.32,0.36,dark(SC));at(u,0.1,dh-0.1,0.34,0.14,0.36,light(SC));}}if(v>2)pediment(SC,v===3);else{at(du,0.1,dh+0.06,dw+0.72,0.2,0.32,SC);props.add(prof('cavetto'),mat(...xy(P(du,0.06),(dh+0.24)*KY),0,ry,0,dw+0.9,0.13*KY,0.34),light(SC));}}
  else if(EN==='hotel'){const w=dw+1.2;if(v===0||v===4)awning(C,du,0.05,dh+0.3,w,Math.min(1.5,clear*0.3),{form:'glass',c:[]});
    else if(v===1){/* a copper barrel */const c=0x5f8f7c;awning(C,du,0.05,dh+0.78,w,Math.min(1.3,clear*0.28),{form:'dome',edge:'straight',c:['#5f8f7c']});at(du,Math.min(1.3,clear*0.28)+0.07,dh-0.02,w+0.03,0.05,0.03,dark(c));}
    else if(v===2)awning(C,du,0.05,dh+0.62,w,Math.min(1.5,clear*0.3),{form:'bull',edge:'fringe',c:[S.dc||'#6a1a22']});
    else{const d2=Math.min(1.4,clear*0.28);at(du,0.05+d2/2,dh+0.14,w,0.16,d2,0x24252a);at(du,0.05+d2,dh+0.1,w+0.06,0.24,0.05,BRASS);for(let i=0;i<4;i++)glow.add(W.SPH0,mat(...xy(P(du-w/2+0.3+i*(w-0.6)/3,0.05+d2-0.2),(dh+0.11)*KY),0,0,0,0.05,0.03,0.05),0xffe0a0,2.2);}
    for(const q of [-1,1])lamp(du+q*(dw/2+0.35),dh-0.5);}
  else if(EN==='resto'||EN==='cafe'){if(S.aw)return;if(v===0)awning(C,du,0.1,dh+0.42,dw+0.4,dp*0.75,{form:pickH(S.name||'','of',['slope','bull','dome','wave']),edge:pickH(S.name||'','oe',EDGES),c:pickH(S.name||'','oc',CLOTH)});else if(v===1)pediment(col,q01<0.5);else if(v===2)lamp(du,dh+0.24);else if(v===3)for(const q of [-1,1])lamp(du+q*(dw/2+0.22),dh-0.35);}
  else if(EN==='grocery'||EN==='fast'){if(v<3){const w=dw+(EN==='grocery'?1.0:0.6),d2=dp*0.8,c=[0x2a2c30,0x8f969c,0x5a1e1e][v];at(du,0.05+d2/2,dh+0.1,w,0.1,d2,c);at(du,0.05+d2,dh+0.06,w+0.03,0.18,0.03,light(c));glow.add(W.BOXB,mat(...xy(P(du,0.05+d2/2),(dh+0.085)*KY),0,ry,0,w-0.2,0.01,Math.max(0.1,d2-0.2)),0xf0f0e4,1.2);}}
  else if(EN==='bar')lamp(du,dh+0.18,0xffb060);
  else if(!S.aw){if(v===1)pediment(col,q01<0.4);else if(v===2)lamp(du,dh+0.2);else if(v===3){const [x,z]=P(du,0.14);props.add(prof('ogee'),mat(x,(dh+0.05)*KY,z,0,ry,0,dw+0.34,0.16*KY,0.24),light(col));}}}

/* the things on the walk at a business's door (storefronts.js ex: planters, menu, lanterns): eight kinds of tub and plant, by hand and by paint,
   the 2.4 m walkway left open. okAt(x,z): is it pavement there */
const PLANT=['bush_a','bush_b','bush_c','bush_d','bush_full_b','flower_plant_a','flower_plant_b','potted_plant','bush_full_a','flower_plant_c'];
function tub_(C,u,off,v,seedS,okAt){const {P,ry,KY}=C,{props,mat,place}=W;const [x,z]=P(u,off);if(!okAt(x,z))return false;const B=(du,df,y,w,h,d,c)=>{const [a,b]=P(u+du,off+df);props.add(W.BOXB,mat(a,y*KY,b,0,ry,0,w,h*KY,d),c);},cyl=(y,r,h,c)=>props.add(W.CYLB,mat(x,y*KY,z,0,ry,0,r,h*KY,r),c);
  const pl=(k,y,s,q=0)=>place(k,x,y*KY,z,ry+q,s),wd=pickH(seedS,'tw',[0x6a4a30,0x2c3a34,0x4a4a48,0xc8bfa8,0x5a2a24,0x2a3440]);
  if(v===0){const m=pickH(seedS,'pm',['planter_flowers','potted_plant']);return place(m,x,0,z,ry);}
  if(v===1){/* a Versailles tub with a clipped bush */B(0,0,0.06,0.44,0.4,0.44,wd);for(const a of [-1,1])for(const b of [-1,1]){B(a*0.21,b*0.21,0,0.06,0.52,0.06,dark(wd,0.8));const [px,pz]=P(u+a*0.21,off+b*0.21);props.add(W.SPH0,mat(px,0.55*KY,pz,0,0,0,0.04,0.04,0.04),dark(wd,0.8));}B(0,0,0.45,0.4,0.02,0.4,0x2a2018);return pl(pickH(seedS,'p1',['bush_d','bush_b']),0.45,0.46);}
  if(v===2){/* a half barrel in iron hoops */cyl(0,0.27,0.42,0x7a5434);cyl(0.07,0.278,0.045,0x2a2a2c);cyl(0.3,0.278,0.045,0x2a2a2c);cyl(0.4,0.24,0.025,0x2a2018);return pl(pickH(seedS,'p2',['bush_full_b','bush_a']),0.4,0.42);}
  if(v===3){/* a long galvanised trough of flowers */B(0,0,0.04,0.9,0.36,0.3,0x8a9094);B(0,0,0.36,0.94,0.05,0.34,0x9ca2a6);for(const q of [-0.36,0.36])B(q,0,0,0.05,0.05,0.28,0x5a6064);return pl('flower_cluster',0.4,0.8);}
  if(v===4){/* a tall tapered planter in dark concrete */for(let i=0;i<4;i++)B(0,0,i*0.17,0.28+i*0.035,0.175,0.28+i*0.035,i%2?0x3c3e40:0x404244);return pl(pickH(seedS,'p4',['bush_b','flower_plant_a','bush_d']),0.68,0.38);}
  if(v===5){/* terracotta pots in a group */for(const [a,b,r,h] of [[-0.16,0,0.15,0.3],[0.17,0.06,0.12,0.22],[0.04,-0.14,0.09,0.16]]){const [px,pz]=P(u+a,off+b);props.add(W.CYLB,mat(px,0,pz,0,ry,0,r,h*KY,r),0xa85a3a);props.add(W.CYLB,mat(px,(h-0.05)*KY,pz,0,ry,0,r*1.14,0.05*KY,r*1.14),0xb4643f);place(pickH(seedS,'p5'+a,['flower_plant_a','flower_plant_b','flower_plant_c']),px,h*KY,pz,ry+a*9,0.95);}return true;}
  if(v===6){/* a painted box with a lattice */B(0,0,0,0.6,0.44,0.36,wd);B(0,0.185,0.06,0.5,0.32,0.012,dark(wd));for(let i=0;i<5;i++){const [px,pz]=P(u-0.2+i*0.1,off+0.194);for(const q of [-1,1])props.add(W.BOX,mat(px,0.22*KY,pz,0,ry,q*0.78,0.3,0.014,0.01),light(wd));}B(0,0,0.42,0.64,0.04,0.4,light(wd));return pl(pickH(seedS,'p6',['bush_full_b','flower_cluster','bush_d']),0.42,0.4);}
  /* an iron urn on its foot */cyl(0,0.2,0.05,0x24262a);cyl(0.05,0.07,0.2,0x24262a);cyl(0.25,0.17,0.06,0x24262a);cyl(0.3,0.23,0.18,0x2a2c30);cyl(0.46,0.26,0.04,0x24262a);return pl(pickH(seedS,'p7',['bush_a','bush_full_b','flower_plant_a']),0.48,0.4);}
export function extras(C,S,name,du,dw,okAt,lantern){const ex=S.ex||[],v=S.exk|0,{P,ry,KY}=C,{props,mat}=W;if(!ex.length)return;
  if(ex.includes('planters')){const one=h1(name,'pn')<0.35,side=h1(name,'ps')<0.5?-1:1;for(const q of one?[side]:[-1,1]){const u=du+q*(dw/2+0.45);if(u<C.u0-0.2||u>C.u1+0.2)continue;tub(C,u,0.44,v,name,okAt);}}
  if(ex.includes('lanterns'))for(const q of [-1,1]){const u=du+q*(dw/2+0.6);if(u<C.u0||u>C.u1)continue;lantern(u);}
  if(ex.includes('menu')&&W.menu){const s=h1(name,'m')<0.5?-1:1,u=du+s*(dw/2+0.85),[x,z]=P(u,0.55);if(okAt(x,z))W.menu(name,x,z,ry,S);}}

/* (2026-12-26, Rue Saint-Paul centre and east, off its street photos) what a front wears on its wall, bay by bay: a flower garland along its board, a vine that
   hangs down its piers, a whole front of clipped green, clothes and postcards at a souvenir shop's door, small flags, globe lamps, hanging ferns, a clock over the
   door that keeps the town's time (stpaul.js turns its hands). All of it in the props batch. R: what shopBay gave back */
export const DOORCLOCKS=[];const dbl=(P)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex([...Array(P.length/3).keys()]);g.computeVertexNormals();return g;};
/* a sprig: nine pointed leaves fanned round, each folded on its rib, seen from both sides */
const sprigG=()=>cache('sprig',()=>{const P=[];for(let i=0;i<9;i++){const a=i*2.399,t=0.35+0.75*(i/9),l=0.75+((i*37)%10)/30,c=Math.cos(a),q=Math.sin(a),st=Math.sin(t),ct=Math.cos(t),D=[c*st,q*st,ct],S=[-q,c,0],v=(k,w,f)=>[D[0]*l*k+S[0]*w,D[1]*l*k+S[1]*w,D[2]*l*k+f];const A=v(0,0,0),B=v(0.5,0.2,0.05),T=v(1,0,0),E=v(0.5,-0.2,0.05),M=v(0.55,0,-0.04);for(const [x,y,z] of [[A,B,M],[M,B,T],[A,M,E],[M,T,E]])P.push(...x,...y,...z,...x,...z,...y);}return dbl(P);});
const petalG=()=>cache('petal',()=>{const g=new THREE.IcosahedronGeometry(1,0);g.scale(1,1,0.6);return g.index?g:(()=>{g.setIndex([...Array(g.attributes.position.count).keys()]);return g;})();});
/* a shirt on its hanger, its neck at (0,0), 1 wide over the sleeves */
const shirtG=()=>cache('shirt',()=>{const h=new THREE.Shape();[[-0.1,0],[-0.24,-0.03],[-0.5,-0.3],[-0.38,-0.42],[-0.27,-0.3],[-0.29,-0.98],[0.29,-0.98],[0.27,-0.3],[0.38,-0.42],[0.5,-0.3],[0.24,-0.03],[0.1,0],[0,-0.07]].forEach(([x,y],i)=>i?h.lineTo(x,y):h.moveTo(x,y));const g=new THREE.ExtrudeGeometry(h,{depth:0.08,bevelEnabled:false});g.translate(0,0,-0.04);if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);return g;});
const LEAFC=[0x31502a,0x3a5c30,0x456a36,0x2a4626],CLOTHS=[0xb8222a,0xc9c4b8,0x1f2f55,0x7d8288,0xc89a2c,0xc05a86,0x2f6a4a,0x24262a,0x3a78b0,0xa84a24];
export function dress(C,S,R,name,okAt,door){const ex=S.ex||[];if(!ex.length||W.low)return;const {P,ry,KY,at,u0,u1}=C,{props,glow,mat}=W,A=TERR.anchor;const get=k=>{const e=ex.find(q=>q===k||q.startsWith(k+':'));return e?e.split(':')[1]||'':null;};let n=0;const r=()=>h1(name,'dr'+Math.round(u0*7)+'_'+n++);
  const top=R.top,L=u1-u0,sprig=(u,o,y,k,c,sw=0.35)=>{const [x,z]=P(u,o);props.add(sprigG(),mat(x,y*KY,z,r()*0.7-0.35,ry+r()*0.8-0.4,r()*6.3,k,k,k),c===undefined?LEAFC[Math.floor(r()*4)]:c,1,sw);},dot=(u,o,y,k,c)=>{const [x,z]=P(u,o);props.add(petalG(),mat(x,y*KY,z,0,ry,r()*3,k,k,k),c,1,0.35);};
  const fl=(c,q)=>{_c.set(c||'#f0ece0');const l=_c.r*0.3+_c.g*0.59+_c.b*0.11;if(l>0.5)_c.multiplyScalar(0.5/l);return _c.multiplyScalar(0.82+q*0.3).getHex();};
  const gar=get('garland'),vin=get('vine'),oB=S.awk?0.2:0.36;
  if(gar!==null||vin!==null){const col=gar!==null?gar:vin,m=Math.round(L*6.5);for(let i=0;i<m;i++){const f=(i+0.5)/m,sag=Math.abs(Math.sin(f*PI*2))*0.1;sprig(u0+f*L,oB+r()*0.08,top+0.1-sag+(r()-0.5)*0.12,0.17+r()*0.08);if(r()<0.75)dot(u0+f*L+(r()-0.5)*0.12,oB+0.1+r()*0.07,top+0.08-sag+(r()-0.5)*0.2,0.03+r()*0.028,fl(col,r()));}
    for(const u of [u0,u1]){const len=vin!==null?1.0+r()*1.5:0.5+r()*0.9,k=Math.round(len*7);for(let i=0;i<k;i++){const y=top-i/7;sprig(u+(r()-0.5)*0.2,oB-0.04+r()*0.08,y,0.18*(1-0.45*i/k)+r()*0.05);if(r()<(vin!==null?0.8:0.5))dot(u+(r()-0.5)*0.24,oB+0.06+r()*0.06,y,0.03+r()*0.028,fl(col,r()));}}}
  if(get('hedge')!==null){const G=0x24401f;at((u0+u1)/2,0.3,top+0.02,L+0.02,0.5,0.08,G);for(const u of [u0,u1])at(u,0.27,0,0.42,top,0.08,G);const put=(u,y)=>sprig(u+(r()-0.5)*0.1,0.33+r()*0.04,y+(r()-0.5)*0.1,0.16+r()*0.05,undefined,0.12);for(let u=u0;u<=u1;u+=0.17)for(let j=0;j<3;j++)put(u,top+0.08+j*0.17);for(const u of [u0,u1])for(let y=0.1;y<top;y+=0.18)for(const q of [-0.13,0.05,0.2])put(u+q-0.04,y);}
  if(get('flags')!==null&&!door){const B=[[0x1f3f8a,0xb8b4a8,0xb8242a],[0x2a6a3a,0xb8b4a8,0xb8242a],[0x2a7a4a,0xb8b4a8,0xc87a24],[0xb8242a,0xb8b4a8,0xb8242a],[0x1f4fa8,0xb8b4a8,0x1f4fa8],[0x24262a,0xb8242a,0xc89a2c]],b=B[Math.floor(r()*6)],u=(u0+u1)/2,y=top+0.72,a=0.7,I=0x26272a;const [x0,z0]=P(u,0.06);props.add(W.CYLB,mat(x0,y*KY,z0,PI/2-a,ry,0,0.014,1.25,0.014),I);
    for(let i=0;i<9;i++){const t=0.42+i*0.09,o=0.06+Math.cos(a)*t,yy=y+Math.sin(a)*t,[x,z]=P(u,o),h=0.62-0.02*Math.abs(4-i);props.add(W.BOXB,mat(x,(yy-h)*KY,z,0,ry,0,0.012,h*KY,0.075),b[Math.floor(i/3)],1,0.5);}}
  if(get('globes')!==null)for(const u of door?[u0,u1]:[u0]){at(u,0.3,2.3,0.05,0.05,0.26,IRON);at(u,0.42,2.3,0.09,0.06,0.09,IRON);const [x,z]=P(u,0.42);glow.add(W.SPH0,mat(x,2.49*KY,z,0,0,0,0.14,0.14,0.14),0xffe2b0,1.5);W.halo(x,2.49*KY,z,0.9,'#ffcf90',0.26);}
  if(get('ferns')!==null){const u=u0,o=0.6;at(u,0.36,2.62,0.025,0.025,0.5,IRON);const [x,z]=P(u,o);at(u,o,2.3,0.012,0.32,0.012,IRON);props.add(petalG(),mat(x,2.24*KY,z,0,ry,0,0.15,0.11,0.24),0x4a3524);for(let i=0;i<13;i++){const a=i*2.4,k=0.12+((i*7)%5)*0.03,[qx,qz]=P(u+Math.cos(a)*k,o+Math.sin(a)*k);props.add(sprigG(),mat(qx,(2.36-k*0.5)*KY,qz,-1.1+Math.sin(a)*1.1,ry,Math.cos(a)*-1.1,0.24,0.24,0.24),LEAFC[i%4],1,0.6);}}
  if(!door)return;const {du,dw}=R;
  if(get('hung')!==null){for(const q of [-1,1]){const u=du+q*(dw/2+0.27);if(u<u0-0.1||u>u1+0.1)continue;const m=2+(r()<0.5?1:0);for(let i=0;i<m;i++){const y=Math.min(2.25,top-0.12)-i*0.55,w=0.5+r()*0.08,[x,z]=P(u+(r()-0.5)*0.06,0.3+i*0.03),c=CLOTHS[Math.floor(r()*10)],a=ry+q*(0.25+r()*0.35)*C.ts;props.add(shirtG(),mat(x,y*KY,z,0,a,0,w,0.62*KY,0.7),c,1,(X,Y)=>0.05);const [mx,mz]=[x+Math.sin(a)*0.034,z+Math.cos(a)*0.034];props.add(petalG(),mat(mx,(y-0.2)*KY,mz,0,a,r()*3,0.055,0.055,0.01),light(c,0.8),1,0.05);at(u,0.3,y,0.012,0.07,0.012,STEEL);}}
    /* a turning rack of cards on the walk */const s=h1(name,'cs')<0.5?-1:1,u=du+s*(dw/2+0.95),[x,z]=P(u,0.62);if(okAt(x,z)){props.add(W.CYLB,mat(x,0,z,0,0,0,0.2,0.03,0.2),IRON);props.add(W.CYLB,mat(x,0,z,0,0,0,0.016,1.72*KY,0.016),STEEL);const t0=r()*1.5;for(let f=0;f<4;f++){const a=ry+t0+f*PI/2,nx=Math.sin(a),nz=Math.cos(a);props.add(W.BOXB,mat(x+nx*0.13,0.6*KY,z+nz*0.13,0,a,0,0.25,1.06*KY,0.012),0x2e3034);for(let j=0;j<5;j++)for(let i=0;i<2;i++){const e=(i-0.5)*0.12;props.add(W.BOXB,mat(x+nx*0.143+nz*e,(0.63+j*0.205)*KY,z+nz*0.143-nx*e,0,a,0,0.1,0.15*KY,0.012),[0x3a78b0,0xb8bcc0,0xc89a5c,0x4a7a4a,0xb8383a,0x6a8ab8,0xd0a860][Math.floor(r()*7)]);}}}}
  if(get('clock')!==null&&A!==null){const y=top-0.27,rr=0.2,[x,z]=P(du,0.2);props.add(discG(),mat(x,y*KY,z,0,ry,0,rr+0.035,rr+0.035,0.07),BRASS);const [fx,fz]=P(du,0.235);props.add(discG(),mat(fx,y*KY,fz,0,ry,0,rr,rr,0.012),0xc4beae);for(let i=0;i<12;i++){const a=i*PI/6,[tx,tz]=P(du+Math.sin(a)*rr*0.84,0.243);props.add(W.BOX,mat(tx,(y+Math.cos(a)*rr*0.84)*KY,tz,0,ry,0,i%3?0.008:0.018,i%3?0.008:0.018,0.006),0x18181a);}const [hx,hz]=P(du,0.25);DOORCLOCKS.push({x:hx,y:A+y*KY,z:hz,ry,r:rr});}}
/* one street bay of a shop front. C: P(u,off), ry, KY, at(u,off,y,w,h,d,col), gi(u,off,y,w,h,kind,k), fan, bay(top,fb,door,ex), door(du,dw,topH,col), u0,u1,H,last,ts,clear, seed; o: kind (world.js
   streetBay's, SUB its newer dress), S the planned spec, EN, door, doorLeft, doorMid, lit, k, ik, ST */
export function shopBay(C,o){const {P,ry,KY,at,gi,u0,u1,H,ts}=lean(C),{props,glow,mat}=W,S=o.S;const LOW=W.low||C.lite;const uc=(u0+u1)/2,bw=u1-u0,kind=o.kind,SUB=o.SUB,modern=kind==='shopModern',stone=kind==='shopStone';
  const lim=o.lim||0.46/* (less on a square full of lamps) */,FR=cap(o.FR,lim),PIER=cap(o.PIER,lim),PLN=o.PLINTH,ST=o.ST,lit=o.lit,k=o.k,ik=o.ik,quiet=!!S.quiet;
  const MD=S.mod|0,pw=modern?[0.14,0.34,0.14,0.5,0.24,0.1][MD]:stone?0.5:SUB==='castIronArcade'?0.24:S.pil==='twin'?0.34:0.3;
  const L0=u0+pw/2,L1=u1-pw/2,gw=L1-L0,gc=(L0+L1)/2;const riser=modern?(MD===4?0.45:0.12):S.rs==='glass'?0.32:0.62,fasc=modern?0:0.55,trans=S.tr===0||modern&&MD!==2?0:modern?0.5:0.48,top=H-0.55-fasc;
  for(const pu of o.last?[u0,u1]:[u0]){if(modern){if(MD===3)at(pu,0.1,0,pw,H-0.45,0.2,ST);else if(MD===1){at(pu,0.16,0,pw,H-0.45,0.32,FR);at(pu,0.33,0,0.05,H-0.45,0.03,light(FR));}else at(pu,0.12,0,pw,H-0.45,0.22,FR);}else pilaster(C,pu,pw,H,SUB==='castIronArcade'?'round':stone&&!/block|panel/.test(S.pil)?'plain':S.pil,PIER,stone);}
  const EN=o.ent||'',dl=!!o.doorLeft,mid=!!(o.doorMid&&o.door);const dw=o.door?Math.min({boutique:1.0,bar:1.0,resto:1.6,cafe:1.5,fast:1.7,bank:1.6,hotel:1.7,grocery:2.3}[EN]||1.15,gw*(EN==='grocery'?0.72:/^(resto|cafe|fast|bank|hotel)$/.test(EN)?0.56:0.42)):0;
  const du=mid?gc:dl?L0+dw/2:L1-dw/2,g0=riser+0.06,gh=top-trans-g0;
  C.bay(top,top+(fasc||0.14),o.door,{g0:g0*KY,gt:(top-trans)*KY,gw,dw,du});const DCOL=S.dc!==undefined&&S.dc!==null?cap(rgbHex(S.dc)):FR;if(o.door)C.door(du,dw,top-trans,DCOL);
  const SEG=!o.door?[[L0,L1]]:mid?[[L0,gc-dw/2],[gc+dw/2,L1]]:dl?[[L0+dw,L1]]:[[L0,L1-dw]];
  /* the plinth, the panel under the glass and its sill stop at the door's jambs: the doorway is open to the ground (they used to run
     on across it, a rail and a panel over every open door). A stone plinth's back is just proud of the wall, not through it */
  {const e0=uc-(bw+0.01)/2,e1=uc+(bw+0.01)/2;for(const [a,b] of !o.door?[[e0,e1]]:[[e0,du-dw/2],[du+dw/2,e1]])if(!modern&&b-a>0.02)at((a+b)/2,0.06,0,b-a,0.34,0.1,PLN);}
  for(const [a,b] of SEG)if(b-a>0.06)riserAt2(a,b);
  /* the display glass: panes between mullions, a frame, brackets in its corners */
  const mw=modern?[0.05,0.03,0.05,0.06,0.05,0.035][MD]:0.06;
  for(const [b0,b1] of SEG)if(b1-b0>0.4){const w=b1-b0,c=(b0+b1)/2;gi(c,0.04,g0,w,gh,ik,k,1);const n=Math.max(1,Math.min(S.mu|0||1,Math.floor(w/0.4)));const X=[];for(let i=1;i<n;i++){const x=b0+i*w/n;X.push(x);at(x,0.12,g0,mw,gh,0.07,FR);}
    at(c,0.12,g0+gh-0.06,w,0.07,0.085,FR);at(c,0.12,g0,w,0.05,0.085,FR);for(const e of [b0,b1])at(e,0.12,g0,0.08,gh,0.085,FR);
    if(modern&&MD===5)for(let i=1;i<4;i++)at(c,0.115,g0+i*gh/4,w,0.03,0.05,FR);if(modern&&MD===4)at(c,0.115,g0+gh*0.74,w,0.04,0.06,FR);
    if(!modern&&!LOW&&S.spn&&S.spn!=='none'){const E=[b0+0.04,...X,b1-0.04],yT=g0+gh-0.06;if(S.spn==='curve'){for(let i=0;i<E.length-1;i++){const s=Math.min(0.2,(E[i+1]-E[i])*0.4);for(const [u,q] of [[E[i]+0.02,1],[E[i+1]-0.02,-1]]){const [x,z]=P(u,0.09);props.add(spanG(),mat(x,yT*KY,z,0,ry,0,q*ts*s,s*1.2*KY,0.03),FR);}}}
      else if(S.spn==='thin')for(const e of [E[0],E[E.length-1]]){const [x,z]=P(e,0.17);props.add(W.CYLB,mat(x,g0*KY,z,0,0,0,0.026,gh*KY,0.026),light(FR));}
      else at(c,0.115,g0+gh*0.36,w,0.03,0.04,S.hw>2?STEEL:BRASS);}
    /* what hides a quiet front: drawn from outside, over its glass */
    if(quiet)quietGlass(C,S,b0,b1,g0,gh,FR);}
  if(trans>0){gi(gc,0.04,top-trans+0.05,gw-0.06,trans-0.1,ik,k*0.75,2);transom(C,L0,L1,top-trans,trans,modern?'slats':S.trp||'bars',FR,o.door);}
  if(o.door){const dh=top-trans;at(du,0.015,0,dw,dh,0.03,0x15120e);/* (2026-12-24, the owner: "if the door has 4 glass windows, we see a sized down version"): every pane of a door is a piece of one view, the room through the whole doorway.
       '@' and the pane's place in it (left, bottom, wide, tall, each a part of the doorway's) follow the room's name; world.js interior cuts the picture */
    const [dx0,dz0]=P(du,0),[dx1,dz1]=P(du+1,0),dsg=(dx1-dx0)*Math.cos(ry)-(dz1-dz0)*Math.sin(ry)<0?-1:1;
    const gl=(u,off,y,w,h)=>{if(w>0.05&&h>0.05)gi(u,off,y,w,h,ik+'@'+[((u-du)*dsg-w/2)/dw+0.5,y/dh,w/dw,h/dh].map(v=>v.toFixed(4)).join(','),k*0.85,3);};
    /* its frame, a stone or timber step, the leaf or leaves */for(const q of [-1,1])at(du+q*(dw/2-0.03),0.09,0,0.07,dh,0.1,FR);at(du,0.09,dh-0.07,dw,0.07,0.1,FR);at(du,0.14,0,dw+0.06,0.04,0.3,modern?0x6a6c70:light(ST,0.1));
    if(EN==='grocery'){const q1=dw/4;for(const q of [-1,1])leaf(C,du+q*q1,dw/2-0.04,dh-0.09,12,DCOL,-q,3,gl);at(du,0.11,0,0.03,dh-0.1,0.05,0x3a3e44);at(du,0.9,0,dw+0.6,0.015,1.2,0x1a1a1c);}
    else if(dw>1.25)for(const q of [-1,1])leaf(C,du+q*(dw/4-0.012),dw/2-0.06,dh-0.09,S.leaf|0,DCOL,-q,S.hw|0,gl);
    else leaf(C,du,dw-0.12,dh-0.09,S.leaf|0,DCOL,dl?1:-1,S.hw|0,gl);
    if(!quiet)overDoor(C,du,dw,dh,EN,S,FR,lit,C.clear,ST);}
  /* the fascia: a moulded board on its consoles under a cornice */
  const SH=SUB==='stoneSegmental'||(stone&&S.pil!=='block'&&(h1(S.name||C.id||'','hd')<0.6));
  if(fasc>0){if(SH)at(gc,0.12,top,gw+pw,fasc,0.1,ST);/* (a stone head's own wall, set back behind its cut stones) */else at(gc,0.2,top,gw+pw,fasc,0.1,FR);at(gc,0.24,top-0.03,gw+pw,0.07,0.17,light(FR));const cor=S.cor||'ogee';props.add(prof(cor),mat(...xy(P(gc,0.08),(top+fasc-0.05)*KY),0,ry,0,gw+pw+0.12,0.17*KY,0.33),light(FR));
    if(cor==='dentil'){const n=Math.max(6,Math.round((gw+pw)/0.12));for(let i=0;i<n;i++)at(L0-pw/2+(i+0.5)*(gw+pw)/n,0.27,top+fasc-0.1,(gw+pw)/n*0.55,0.06,0.06,light(FR,0.42));}
    for(const [u,q] of [[u0,1],[u1,-1]])console_(C,u+q*0.02,top,fasc,S.con||'none',FR);
    if(!o.sign&&!SH){/* no business, no name: a plain raised panel */at(gc,0.255,top+0.13,gw-0.3,fasc-0.3,0.016,dark(FR));at(gc,0.262,top+0.17,gw-0.4,fasc-0.38,0.018,light(FR,0.1));}}
  else{at(gc,0.12,top,gw+pw,0.14,0.12,FR);if(MD===1){at(gc,0.18,top+0.1,gw+pw,0.34,0.34,FR);}else if(MD===2){for(let i=0;i<4;i++)at(gc,0.12,top+0.16+i*0.075,gw,0.045,0.08,i%2?dark(FR):FR);}else if(MD===4){const n=Math.round((gw+pw)/0.1);for(let i=0;i<n;i++)at(L0-pw/2+(i+0.5)*(gw+pw)/n,0.13,top+0.14,0.045,0.3,0.06,0x7a5a3a);}}
  /* the cloth over the glass, under the sign */
  if(S.awk&&C.clear>=2.6){const aw=gw+pw-0.1,dep=Math.min(S.awk.form==='roller'?1.15:0.95,C.clear*0.25);awning(C,gc,0.1,top-0.02,aw,dep,S.awk);}
  /* the newer makes' own dress */
  if(SUB==='shopRecessed'&&!modern){for(const e of [L0,L1])at(e,0.25,0,0.12,top,0.5,dark(FR));at(gc,0.3,top-0.12,gw,0.12,0.6,dark(FR));const fl=slope(C,gc,0.5,gw,0.9);fl(gc,0.5,0,gw,0.022,0.9,0x4c4943);const n=Math.max(2,Math.round(gw/0.3));if(!LOW)for(let i=0;i<n;i++)for(let j=0;j<2;j++)if((i+j)%2)fl(L0+(i+0.5)*gw/n,0.28+j*0.42,0.018,gw/n-0.01,0.008,0.4,S.hw%2?0x2c2c2e:0x643f30);}
  else if(SUB==='shopShutters'){const t=S.hw%3;for(const q of [-1,1]){const [x,z]=P(q<0?L0-0.05:L1+0.05,0.3);for(let i=0;i<2;i++){const a=ry+q*(1.2+i*0.25);props.add(W.BOXB,mat(x,riser*KY,z,0,a,0,0.04,(top-riser)*KY,0.42),DCOL);if(!LOW)for(let j=0;j<(t===0?2:8);j++)props.add(W.BOXB,mat(x,(riser+0.12+j*(top-riser-0.2)/(t===0?2:8))*KY,z,0,a,0,0.052,(t===0?(top-riser)/2-0.3:0.06)*KY,0.33),light(DCOL,0.12));}}}
  else if(SUB==='castIronArcade'){if(gw>1.4&&trans>0){const R=Math.min(gw/2-0.06,1.0);const [x,z]=P(gc,0.13);props.add(headG(),mat(x,(top-trans-0.36)*KY,z,0,ry,0,gw-0.02,Math.min(R,0.34)*KY,0.04),FR);const m=5;for(const q of [-1,1])for(let i=0;i<m;i++){const [px,pz]=P(gc+q*(gw/2-0.1-i*0.09),0.16);props.add(ringG(),mat(px,(top-trans-0.07)*KY,pz,0,ry,0,0.035,0.035*KY,0.03),light(FR));}}}
  else if(SUB==='stoneSegmental')stoneHead(C,L0,L1,top-0.02,pickH(S.name||C.id||'','sh',['seg','basket']),ST);
  else if(SH)stoneHead(C,L0,L1,top+0.03,pickH(S.name||C.id||'','sh',['flat','lintel']),ST);
  else if(SUB==='bistroCurtain'&&!quiet){let a0=SEG[0][0],a1=SEG[0][1];for(const g of SEG)if(g[1]-g[0]>a1-a0){a0=g[0];a1=g[1];}for(const [a0,a1] of SEG)if(a1-a0>0.4){const cc=[0xd8ccb0,0x8a1e22,0x2a4a32,0x2c3a58,0xb8863a][Math.floor(h1(S.name||C.id||'','cu')*5)],cy=g0+0.03,ch=Math.min(1.0,gh*0.42),n=Math.max(4,Math.round((a1-a0)/0.11));for(let i=0;i<n;i++)at(a0+(i+0.5)*(a1-a0)/n,0.066+(i%2)*0.014,cy,(a1-a0)/n+0.004,ch-((i*7)%3)*0.008,0.012,i%2?cc:dark(cc,0.86));at((a0+a1)/2,0.095,cy+ch,a1-a0,0.02,0.02,BRASS);for(let i=0;i<=n;i+=2)at(a0+i*(a1-a0)/n,0.095,cy+ch-0.03,0.012,0.045,0.012,BRASS);}}/* café curtains in folds on a brass rod */
  function riserAt2(a,b){const w=b-a,c=(a+b)/2;if(modern){if(MD===4){const n=Math.max(1,Math.round(w/0.09));at(c,0.1,0,w,riser,0.08,dark(0x7a5a3a));for(let i=0;i<n;i++)at(a+(i+0.5)*w/n,0.145,0.02,0.05,riser-0.03,0.02,0x7a5a3a);}else at(c,0.1,0,w,riser,0.08,dark(FR,0.8));}else riserAt(C,a,b,riser,S.rs||'panel',S.rs==='stone'||S.rs==='tile'||S.rs==='marble'||S.rs==='diamond'?PLN:FR,PLN);}
  return {top,g0,gh,du,dw,SEG};}
const rgbHex=c=>{const [r,g,b]=rgb(c);return (r<<16)|(g<<8)|b;};export {rgbHex};
/* a quiet front's glass seen from the street: shutters over it, boards while it is done up, a frosted band; the paper, blinds and drapes are in its painted room */
function quietGlass_(C,S,b0,b1,g0,gh,FR){const {at}=lean(C),c=(b0+b1)/2,w=b1-b0,q=S.quiet,n=S.qn|0;
  if(q==='volets'){const col=[0x3a4a44,0x5a5048,0x4a5058,0x6a4a3a,0x2c3a34,0x7a7264,0x40454c,0x5c3a34][n%8];if(n%3===0){/* a rolling grille */const m=Math.round(gh/0.09);for(let i=0;i<m;i++)at(c,0.085,g0+i*gh/m,w-0.08,gh/m-0.012,0.03,i%2?col:light(col,0.08));at(c,0.1,g0,w-0.06,0.07,0.05,dark(col));}
    else{const m=Math.max(2,Math.round(w/0.55));for(let i=0;i<m;i++){const u=b0+(i+0.5)*w/m,pw=w/m-0.02;at(u,0.085,g0,pw,gh-0.05,0.03,col);if(n%3===1){for(let j=0;j<2;j++){at(u,0.104,g0+0.1+j*gh/2,pw-0.12,gh/2-0.2,0.008,dark(col));at(u,0.108,g0+0.14+j*gh/2,pw-0.2,gh/2-0.28,0.012,light(col,0.12));}}else for(let j=0;j<11;j++)at(u,0.106,g0+0.1+j*(gh-0.2)/11,pw-0.12,(gh-0.2)/11-0.03,0.014,j%2?light(col,0.08):col);}at(c,0.12,g0+gh*0.46,w-0.1,0.05,0.025,0x26272a);}}
  else if(q==='travaux'&&n%2===0){const m=Math.max(1,Math.round(w/1.0));for(let i=0;i<m;i++)at(b0+(i+0.5)*w/m,0.085,g0,w/m-0.012,gh*(n%4===0?1:0.62),0.02,[0xa8865a,0x9c7a50,0xb39468][(i+n)%3]);at(c,0.1,g0+gh*0.3,w-0.04,0.08,0.02,0x8a6a44);}}

// ---------------------------------------------------------------- 3. the facades above (world.js dressVic)
/* a main cornice over one bay [uc-bw/2, uc+bw/2], its foot at y ct, 0.9 m tall: five hands. S stone, T trim */
export const CORNICES=5;
function cornice_(C,uc,bw,ct,v,S,T){const {at,P,ry,KY}=C,{props,mat}=W;const pr=(k,y,h,d,c,w=bw+0.04,off=0.03,u=uc)=>props.add(prof(C.mid&&w>=bw?k+'|':k),mat(...xy(P(u,off),y*KY),0,ry,0,w,h*KY,d),c);
  at(uc,0.08,ct,bw+0.02,0.6,0.1,S);pr('ovolo',ct-0.02,0.1,0.16,T);
  if(v===0){/* dentils under an ogee */const n=Math.max(4,Math.round(bw/0.24));for(let i=0;i<n;i++)at(uc-bw/2+(i+0.5)*bw/n,0.17,ct+0.42,bw/n*0.55,0.13,0.16,T);pr('ogee',ct+0.55,0.34,0.74,T);}
  else if(v===1){/* scroll modillions under a deep crown */const n=Math.max(2,Math.round(bw/0.62));for(let i=0;i<n;i++)pr('scroll',ct+0.18,0.42,0.52,T,0.15,0.1,uc-bw/2+(i+0.5)*bw/n);pr('step',ct+0.58,0.1,0.62,T);pr('cavetto',ct+0.67,0.23,0.8,T);}
  else if(v===2){/* pairs of long brackets, panels between */const n=Math.max(1,Math.round(bw/1.5));for(let i=0;i<n;i++){const u=uc-bw/2+(i+0.5)*bw/n;for(const q of [-0.13,0.13])pr('scroll',ct+0.02,0.58,0.44,T,0.13,0.1,u+q);const w=bw/n-0.62;if(w>0.25){at(u+bw/n/2-(i===n-1?bw/n:0),0.13,ct+0.17,w,0.28,0.02,dark(S,0.86));}}pr('ogee',ct+0.58,0.32,0.68,T);}
  else if(v===3){/* a corbel table: little stone steps carrying a flat band */const n=Math.max(3,Math.round(bw/0.38));for(let i=0;i<n;i++)pr('stack',ct+0.2,0.36,0.3,T,bw/n*0.5,0.1,uc-bw/2+(i+0.5)*bw/n);at(uc,0.24,ct+0.56,bw+0.03,0.16,0.4,S);pr('torus',ct+0.72,0.18,0.52,T);}
  else{/* a plain deep cavetto under a slab */pr('cavetto',ct+0.3,0.36,0.6,T);at(uc,0.34,ct+0.66,bw+0.05,0.1,0.72,T);pr('ovolo',ct+0.76,0.14,0.72,T);}}
/* a mansard's steep face over one bay, its foot at y y0: slates in courses, standing seams of copper or tin; and its dormer. sd the building's own seed string */
const ROOFS=[[0x3a3e44,0],[0x5f8f7c,1],[0x4a4448,0],[0x8d959a,1],[0x6b8f84,1],[0x343a40,2],[0x6a3f34,1],[0x50565c,2]];
export const roofOf=(id,i)=>Math.floor(h1(id,'roof'+i)*ROOFS.length)*10+Math.floor(h1(id,'dorm'+i)*5);
function mansard_(C,uc,bw,y0,h,code,win,dorm){const {P,ry,KY,at}=C,{props,mat,low}=W;const [c,sty]=ROOFS[Math.floor(code/10)%ROOFS.length],dv=code%10,tl=-0.35,D=dark(c,0.8),L=light(c,0.12);
  const [x,z]=P(uc,-0.4);props.add(W.BOXB,mat(x,y0,z,tl,ry,0,bw,h,0.12),(X,Y,Z)=>{const f=0.9+0.12*Math.abs(Math.sin(X*7.3+Z*5.1+Y*2));return new THREE.Color(c).multiplyScalar(f);});
  const face=(u,t,w,hh,d,col)=>{const [a,b]=P(u,-0.4+0.065-Math.sin(0.35)*t);props.add(W.BOXB,mat(a,y0+Math.cos(0.35)*t+0.02,b,tl,ry,0,w,hh,d),col);};
  if(sty===1){const n=Math.max(2,Math.round(bw/0.46));for(let i=0;i<n;i++)face(uc-bw/2+(i+0.5)*bw/n,0,0.028,h-0.02,0.045,i%3?D:L);}
  else if(!low){const n=Math.round(h/0.2);for(let j=1;j<n;j++)face(uc,j*h/n,bw,0.018,0.02,D);if(sty===2)for(let j=0;j<3;j++){const m=Math.round(bw/0.4);for(let i=0;i<m;i++)if((i+j)%2===0)face(uc-bw/2+(i+0.5)*bw/m,h*0.42+j*h/n,bw/m,h/n-0.03,0.022,L);}/* (a band of lighter slates) */}
  /* the curb and the gutter */props.add(prof('ogee'),mat(...xy(P(uc,-0.12),y0-0.06),0,ry,0,bw+0.02,0.14,0.24),L);{const t=h*0.985,[a,b]=P(uc,-0.42-Math.sin(0.35)*t);props.add(prof('torus'),mat(a,y0+Math.cos(0.35)*t-0.05,b,0,ry,0,bw+0.03,0.16,0.2),L);}
  if(!dorm)return;/* the dormer: cheeks, a real window, five heads */const w=0.86,hh=1.15,yb=y0+0.18,off=0.02,T=dorm;at(uc,-0.32,yb/KY,w+0.18,hh/KY,0.62,D);const [wx,wz]=P(uc,off+0.02);win(wx,yb+0.1,wz,w-0.16,hh-0.18);for(const q of [-1,1])at(uc+q*w/2,off,yb/KY,0.11,hh/KY,0.1,T);at(uc,off+0.02,(yb-0.05)/KY,w+0.26,0.07/KY,0.16,T);at(uc,off+0.05,(yb+0.1+(hh-0.18)*0.5)/KY,w-0.14,0.045/KY,0.03,T);at(uc,off+0.05,(yb+0.1)/KY,0.04,(hh-0.18)/KY,0.03,T);
  const ht=yb+hh;at(uc,off,ht/KY-0.06,w+0.2,0.12,0.12,T);if(dv===0||dv===4){for(const s of [-1,1]){const [a,b]=P(uc+s*(w/4+0.05),-0.24);props.add(W.BOX,mat(a,ht+0.2,b,0,ry,-s*(dv?0.85:0.55)*C.ts,(w/2+0.16)/Math.cos(dv?0.85:0.55),0.06,0.74),c);}at(uc,-0.02,ht/KY,w*0.62,(dv?0.32:0.18)/KY,0.05,T);}
  else if(dv===1){for(let i=0;i<7;i++){const a=(i/6-0.5)*PI*0.8;const [p,q]=P(uc+Math.sin(a)*(w*0.56),-0.24);props.add(W.BOX,mat(p,ht-0.1+Math.cos(a)*0.36,q,0,ry,-a*C.ts,w*0.27,0.07,0.74),c);}const [p,q]=P(uc,0.0);props.add(discG(),mat(p,ht-0.02,q,0,ry,0,w*0.42,0.24,0.06),T);}
  else if(dv===2){const [p,q]=P(uc,-0.22);props.add(W.BOX,mat(p,ht+0.12,q,0.18,ry,0,w+0.36,0.07,0.86),c);}
  else{at(uc,0.02,(ht+0.04)/KY,w+0.34,0.12/KY,0.18,T);for(const s of [-1,1]){const [a,b]=P(uc+s*w*0.27,0.02);props.add(W.BOX,mat(a,ht+0.27,b,0,ry,-s*0.42*C.ts,w*0.6,0.08,0.18),T);}const [p,q]=P(uc,-0.26);props.add(W.BOX,mat(p,ht+0.14,q,0,ry,0,w+0.2,0.1,0.6),c);}}
/* a rainwater pipe down the wall from y1 to y0 at u: a hopper head, brackets every 1.8 m, a shoe */
export function downpipe(C,u,y0,y1,id){const {P,ry}=C,{props,mat}=W;const c=pickH(id,'dp',[0x3f6456,0x3a3c40,0x6a4a3a,0x7a8086,0x2a3a32]),[x,z]=P(u,0.12),r=0.045,k=Math.floor(h1(id,'hh')*3);props.add(W.CYLB,mat(x,y0+0.12,z,0,0,0,r,y1-y0-0.5,r),c);
  props.add(prof(['quad','step','cavetto'][k]),mat(...xy(P(u,0.02),y1-0.42),0,ry,0,0.26,0.3,0.24),c);for(let y=y0+1.1;y<y1-0.6;y+=1.8)props.add(W.BOXB,mat(...xy(P(u,0.09),y),0,ry,0,0.15,0.045,0.16),dark(c,0.8));const [a,b]=P(u,0.2);props.add(W.BOX,mat(a,y0+0.1,b,0.7,ry,0,0.085,0.085,0.24),c);}
/* iron ends of the tie rods through an old rubble or brick wall: S, X, star and bar, one kind to a building */
export function anchors(C,L,ys,id){const {P,ry}=C,{props,mat}=W;const k=Math.floor(h1(id,'an')*4),n=Math.max(2,Math.round(L/4.2)),I=0x1e1d1d;for(const y of ys)for(let i=0;i<n;i++){const u=(i+0.5)*L/n+(h1(id,'a'+i)-0.5)*0.3,[x,z]=P(u,0.05);
  if(k===0)for(const a of [0.78,-0.78])props.add(W.BOX,mat(x,y,z,0,ry,a,0.5,0.055,0.035),I);else if(k===1){props.add(W.BOX,mat(x,y,z,0,ry,1.25,0.4,0.055,0.035),I);for(const s of [-1,1]){const [a,b]=P(u+s*0.1,0.05);props.add(W.BOX,mat(a,y-s*0.2*C.ts,b,0,ry,-0.35,0.2,0.05,0.035),I);}}
  else if(k===2)for(const a of [0,PI/3,-PI/3])props.add(W.BOX,mat(x,y,z,0,ry,a,0.36,0.05,0.035),I);else props.add(W.BOX,mat(x,y,z,0,ry,PI/2,0.5,0.07,0.035),I);props.add(discG(),mat(x,y,z,0,ry,0,0.05,0.05,0.07),I);}}
/* what hangs from a wrought-iron arm on an old wall where the stock painted boards used to be: a basket of flowers, a lantern, a barber-striped lamp
   is never the same as the next. P(s,off,y) as world.js decorate's */
export function hanger(P,s,ry,ryT,id,gy){const {props,glow,mat,place}=W;const v=Math.floor(h1(id,'v')*3),I=0x15161a;const B=(o,y,w,h,d,c)=>{const [x,,z]=P(s,o,0);props.add(W.BOXB,mat(x,y,z,0,ry,0,w,h,d),c);};
  B(0.03,3.5,0.1,0.62,0.05,I);B(0.42,4.0,0.035,0.035,0.8,I);{const [x,,z]=P(s,0.32,0);for(const [r,y,q] of [[0.17,3.84,0.4],[0.09,3.72,0.55]])props.add(ringG(),mat(x+(r<0.1?0:0),y,z,0,ryT,0,r,r,q*0.04),I);}props.add(W.BOX,mat(...(([x,,z])=>[x,3.76,z])(P(s,0.36,0)),-0.72,ry,0,0.028,0.028,0.62),I);
  const [x,,z]=P(s,0.76,0);if(v<2){for(let i=0;i<3;i++){const a=i*TAU3;props.add(W.BOXB,mat(x+Math.sin(a)*0.12,3.62,z+Math.cos(a)*0.12,-Math.cos(a)*0.3,0,Math.sin(a)*0.3,0.01,0.4,0.01),I);}props.add(W.SPH0,mat(x,3.52,z,0,ry,0,0.25,0.16,0.25),v?0x6a4a30:0x3a4a30);place(['flower_cluster','bush_full_b'][v],x,3.52,z,ry+h1(id,'r')*6,v?0.36:0.5);}
  else{B(0.76,3.9,0.02,0.1,0.02,I);for(const a of [-1,1])for(const b of [-1,1])props.add(W.BOXB,mat(x+a*0.075,3.56,z+b*0.075,0,0,0,0.016,0.3,0.016),I);props.add(W.CONEB,mat(x,3.84,z,0,ry,0,0.17,0.13,0.17),I);props.add(W.BOXB,mat(x,3.53,z,0,ry,0,0.19,0.035,0.19),I);glow.add(W.BOXB,mat(x,3.58,z,0,ry,0,0.09,0.2,0.09),0xffc070,1.6);W.halo(x,3.7,z,1.0,'#ffb868',0.28);}}
const TAU3=PI*2/3;
export function awning(...a){return kas(KM.cloth,()=>awning_(...a));}
function pilaster(...a){return kas(a[6]?KM.stone:KC,()=>pilaster_(...a));}
function riserAt(...a){const st=a[4];return kas(st==='marble'||st==='tile'||st==='diamond'?KM.polish:st==='stone'||st==='brick'?KM.stone:st==='glass'?KM.glass:KC,()=>riserAt_(...a));}
function stoneHead(...a){return kas(KM.stone,()=>stoneHead_(...a));}
export function tub(...a){const v=a[3];return kas([KM.paint,KM.paint,KM.wood,KM.steel,KM.stone,KM.stone,KM.paint][v]||KM.iron,()=>tub_(...a));}
export function cornice(...a){return kas(KM.stone,()=>cornice_(...a));}
export function mansard(...a){const c=ROOFS[Math.floor(a[5]/10)%ROOFS.length][0];return kas(c===0x5f8f7c||c===0x6b8f84?KM.copper:c===0x8d959a?KM.steel:KM.slate,()=>mansard_(...a));}
function quietGlass(...a){return kas(a[1].quiet==='travaux'?KM.wood:KC,()=>quietGlass_(...a));}
