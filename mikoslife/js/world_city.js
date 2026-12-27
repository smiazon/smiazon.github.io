// ============================================================================
//  MIKO — world: a mini (but big) Montréal
//  x = east (downriver), z = south (toward the St. Lawrence). 1 unit = 1 m.
// ============================================================================
import {THREE,PI,TAU,R,RI,pick,chance,clamp,lerp,smooth,mat,V3,_c,S,scene,
  BOX,BOXB,CYL,CYLB,CYL6,CYL6B,CYL16B,SPH,SPH0,BAGG,SPH2,HEMI,PLANE,CONE,CONEB,CONE4B,HIPB,TORUS,
  Batch,matProps,matGlow,matPaint,matBeam,matPuddle,FAC,shopMat,shopUV,SIGNS,matSign,matHolo,nextFlick,
  ARTS,matMural,matChalk,addObb,addCol,addLight,addHalo,addStreak,buildStreaks,world,uTime,flickArr,
  mkCanvas,toTex,noiseFill,solidAt} from './core.js';

export const X0=-1400,X1=1150,Z0=-800,Z1=1050,MW=X1-X0,MH=Z1-Z0;
export const M={FREE:0,ROAD:1,WALK:2,WATER:3,PARK:4,BLD:5,TRENCH:6,RES:7,AIR:8,BRIDGE:9};
const GW=MW,GH=MH;export const MASK=new Uint8Array(GW*GH);const KIND=new Uint8Array(GW*GH);const SUB=new Uint8Array(GW*GH);
export function mi(x,z){const i=Math.floor(x-X0),j=Math.floor(z-Z0);if(i<0||j<0||i>=GW||j>=GH)return -1;return j*GW+i;}
export function maskAt(x,z){const k=mi(x,z);return k<0?M.WATER:MASK[k];}

// ---------------------------------------------------------------- terrain
const PEAKS=[{x:-480,z:-470,r:340,h:95},{x:-800,z:-380,r:180,h:58},{x:-560,z:-720,r:170,h:52}];
const FLATS=[];
export function terrainRaw(x,z){
  if(x>-130||x<-990||z>-30)return 0;
  let h=0;for(const p of PEAKS){const dx=x-p.x,dz=z-p.z,d2=dx*dx+dz*dz;if(d2<p.r*p.r){const d=Math.sqrt(d2);h+=p.h*Math.pow(0.5+0.5*Math.cos(PI*d/p.r),1.3);}}
  for(const f of FLATS){const d=Math.hypot(x-f.x,z-f.z);if(d<f.r+14){h=lerp(h,f.h,smooth(f.r+14,f.r,d));}}
  return h;
}
function flat(x,z,r){FLATS.push({x,z,r,h:terrainRaw(x,z)});}
flat(-440,-380,26);flat(-470,-408,18);flat(-360,-520,12);flat(-790,-300,48);flat(-600,-560,30);

// ---------------------------------------------------------------- water
export function riverZ(x){if(x<-340)return 600;if(x<-300)return lerp(600,560,(x+340)/40);if(x<560)return 560;if(x<640)return lerp(560,520,(x-560)/80);return 520;}
export function canalZ(x){return 520+(x+300)*0.09;}
const LANDS=[[-440,-310,590,662],[-380,-350,655,705],[-500,-60,700,780],[-62,112,728,752],[100,620,720,1000],[-60,-10,560,700],[120,170,560,690],[200,260,560,790],[300,350,560,760]];
export function isWaterXZ(x,z){
  if(x<=-300&&Math.abs(z-canalZ(x))<15)return true;
  if(x>-300&&x<-262&&z>505&&z<560)return true;
  if(z>riverZ(x)){for(const L of LANDS)if(x>L[0]&&x<L[1]&&z>L[2]&&z<L[3])return false;return true;}
  return false;
}
function inLands(x,z){if(z<=riverZ(x))return false;for(const L of LANDS)if(x>L[0]&&x<L[1]&&z>L[2]&&z<L[3])return true;return false;}

// ---------------------------------------------------------------- zones & styles
export function zoneAt(x,z){
  if(z>690)return 'island';
  if(x<-915)return z<370?'air':'ind';
  if(z>=300&&x<-420)return 'canal';
  if(x<-620)return 'res';
  if(z>=390&&x<-230)return 'multi';
  if(z>=393&&x<600)return 'old';
  if(x>=-135&&x<75&&z>=225&&z<393)return 'china';
  if(x>=250&&x<720&&z>=40&&z<300)return 'village';
  if(z<-30&&x>=-160&&x<720)return 'plat';
  if(x>=720)return 'east';
  return 'down';
}
export const ZONE_NAMES={old:['Vieux-Montréal','Old Montréal'],down:['Centre-Ville','Downtown'],plat:['Le Plateau','Plateau Mont-Royal'],china:['Quartier Chinois','Chinatown'],village:['Le Village','Gay Village'],multi:['Cité Multimédia','Cité Multimédia'],canal:['Canal de Lachine','Lachine Canal'],res:['Notre-Dame-de-Grâce','NDG / Westmount'],ind:['Pointe-Saint-Charles','Industrial South-West'],east:['Hochelaga','Hochelaga-Maisonneuve'],air:['YUL','Montréal-Trudeau Airport'],island:['Parc Jean-Drapeau','Île Sainte-Hélène · Cité du Havre'],mount:['Mont Royal','Mount Royal']};
const STY={
  old:{h:[12,24],w:[10,20],d:[14,30],fac:['stone','stone','stone2'],tint:[[0.95,0.92,0.88],[0.8,0.78,0.75],[0.9,0.85,0.78]],roof:'mansard',shop:[0,1],sw:3},
  down:{h:[25,70],w:[18,42],d:[16,44],fac:['glass','glass','glass2','ribs','office'],tint:[[1,1,1],[0.9,0.95,1.05],[1.05,1,0.95]],roof:'future',shop:[2,3],sw:4},
  plat:{h:[9,12.5],w:[6,9],d:[12,22],fac:['triplex','triplex','triplex2'],tint:[[1.1,0.62,0.5],[0.9,0.62,0.5],[1.15,1,0.82],[0.8,0.72,0.66],[1.05,0.8,0.62]],roof:'cornice',shop:[4,4,4,3],sw:3.5,stairs:true},
  china:{h:[10,18],w:[7,14],d:[10,25],fac:['painted','triplex2','painted'],tint:[[1,0.75,0.7],[0.95,0.9,0.75],[0.8,0.9,0.85]],roof:'pagoda',shop:[6,6,3],sw:3},
  village:{h:[10,16],w:[7,14],d:[12,25],fac:['painted','triplex','painted'],tint:[[1.1,0.75,0.9],[0.8,0.8,1.1],[1.1,1,0.7],[0.7,1,0.95]],roof:'cornice',shop:[7,7,4],sw:3},
  multi:{h:[18,34],w:[20,45],d:[20,40],fac:['loft','loft','glass2','brick'],tint:[[1,0.9,0.85],[0.9,0.8,0.75]],roof:'loft',shop:[3,5,2],sw:3.5},
  canal:{h:[10,24],w:[16,40],d:[16,40],fac:['loft','brick','concrete'],tint:[[1,0.9,0.85],[0.85,0.78,0.72]],roof:'industrial',shop:[5,5,4],sw:3},
  res:{h:[7,11],w:[8,12],d:[10,16],fac:['duplex','triplex2','triplex'],tint:[[1,0.8,0.7],[0.9,0.85,0.8],[1,0.7,0.6]],roof:'cornice',shop:[4],sw:3,yard:5},
  ind:{h:[8,14],w:[25,60],d:[25,50],fac:['ware','concrete'],tint:[[1,1,1],[0.8,0.85,0.9]],roof:'industrial',shop:[5],sw:3},
  east:{h:[9,12],w:[6,10],d:[12,20],fac:['triplex','triplex2','duplex'],tint:[[0.95,0.7,0.6],[0.85,0.8,0.75]],roof:'cornice',shop:[4,5],sw:3,stairs:true},
};

// ---------------------------------------------------------------- roads
export const ROADS=[];
function rd(name,pts,w,kind='street',o={}){const r={name,pts,w,kind,...o};ROADS.push(r);return r;}
const H_=(z,x0,x1)=>[[x0,z],[x1,z]],V_=(x,z0,z1)=>[[x,z0],[x,z1]];
// downtown / east E-W
rd('Rue Sherbrooke',H_(-40,-1400,1150),22,'blvd');
rd('Boul. de Maisonneuve',H_(40,-880,720),14,'street',{bike:true});
rd('Rue Sainte-Catherine',H_(120,-880,300),14);
rd('Rue Sainte-Catherine Est',H_(120,300,700),14,'ped',{village:true});
rd('Rue Sainte-Catherine Est',H_(120,700,1150),14);
rd('Boul. René-Lévesque',H_(210,-880,1150),30,'blvd',{median:true});
rd('Rue de la Gauchetière',H_(280,-128,68),12,'ped',{china:true});
rd('Rue Saint-Antoine',H_(400,-420,600),14);
rd('Rue Notre-Dame',[[-880,430],[-600,432],[-420,440],[-300,442],[-100,444],[0,440],[150,436],[300,430],[450,420],[600,408]],14,'old');
rd('Rue Saint-Paul',[[-280,498],[-120,500],[0,496],[120,492],[250,486],[400,478],[520,470]],9,'old');
rd('Rue de la Commune',[[-258,538],[-100,540],[50,538],[200,534],[350,528],[500,518],[590,511]],16,'old',{commune:true});
rd('Rue Ottawa',H_(470,-560,-240),10);
rd('Rue Wellington',H_(575,-1000,-600),12);
rd('Autoroute 20',H_(400,-1400,-880),30,'hwy');
rd('Chemin Queen-Mary',H_(-180,-1400,-760),14);
// plateau E-W
rd('Rue Prince-Arthur',H_(-130,-140,150),10,'ped',{plateau:true});
rd('Rue Duluth',H_(-210,-140,520),9);
rd('Rue Rachel',H_(-290,-140,1150),14,'street',{bike:true});
rd('Rue Marie-Anne',H_(-370,-140,520),9);
rd('Av. du Mont-Royal',H_(-450,-140,1150),18);
rd('Av. Laurier',H_(-560,-140,720),14);
rd('Rue Saint-Viateur',H_(-660,-140,520),10);
rd('Rue Bernard',H_(-760,-140,520),10);
for(const z of [-85,-170,-250,-330,-410,-505,-610,-710])rd('Ruelle verte',H_(z,-140,700),4.5,'alley');
// N-S
rd('Autoroute Décarie',V_(-880,-800,400),30,'trench');
rd('Av. Westmore',V_(-960,-40,380),10);
rd('Av. Victoria',V_(-740,-40,300),12);
rd('Rue Atwater',V_(-700,-40,590),16);
rd('Rue Guy',V_(-600,-40,430),14);
rd('Rue de la Montagne',V_(-520,-40,430),14);
rd('Rue Peel',V_(-430,-40,440),14);
rd('Rue Metcalfe',V_(-370,-40,210),12);
rd('Av. McGill College',V_(-300,-40,127),28,'blvd');
rd('Rue University',V_(-230,-40,400),16);
rd('Rue McGill',V_(-230,400,540),16,'old');
rd('Rue de Bleury',V_(-140,-40,400),12);
rd('Rue Jeanne-Mance',V_(-70,-40,225),12);
rd('Av. du Parc',V_(-150,-800,-40),20,'blvd');
rd('Av. de l\'Esplanade',V_(-95,-800,-40),9);
rd('Rue Saint-Urbain',V_(-45,-800,-40),10,'street',{bike:true});
rd('Boul. Saint-Laurent',V_(0,-800,400),16,'blvd',{main:true});
rd('Boul. Saint-Laurent',V_(0,400,540),9,'old');
rd('Rue de Bullion',V_(45,-800,-40),8);
rd('Rue Hôtel-de-Ville',V_(95,-800,-40),8);
rd('Rue Saint-Denis',V_(150,-800,400),18);
rd('Rue Rivard',V_(205,-800,-40),8);
rd('Rue Saint-Hubert',V_(260,-800,120),10);
rd('Rue Berri',V_(260,120,530),14);
rd('Av. Christophe-Colomb',V_(330,-800,-40),10);
rd('Rue Amherst',V_(390,-40,400),12);
rd('Rue De Lanaudière',V_(410,-800,-40),8);
rd('Av. Papineau',V_(520,-800,400),20);
rd('Av. De Lorimier',V_(640,-800,300),18);
rd('Rue D\'Iberville',V_(780,-800,300),14);
rd('Boul. Pie-IX',V_(845,-800,300),20);
rd('Rue Viau',V_(1110,-800,300),14);
// old montréal cross streets
rd('Rue Saint-François-Xavier',[[-90,444],[-92,500],[-94,540]],7,'old');
rd('Rue Saint-Sulpice',[[-40,442],[-42,538]],7,'old');
rd('Rue Saint-Gabriel',[[60,438],[62,494]],6,'old');
rd('Rue Saint-Vincent',[[105,437],[106,492]],6,'old');
rd('Rue Bonsecours',[[250,432],[248,532]],7,'old');
rd('Rue Berri (Vieux)',[[330,428],[330,526]],12,'old');
rd('Promenade du Vieux-Port',[[-250,552],[-100,553],[50,552],[200,549],[350,544],[500,534],[590,527]],7,'ped',{prom:true});
// mountain
rd('Ch. de la Côte-des-Neiges',[[-560,-40],[-600,-110],[-650,-190],[-690,-280],[-700,-380],[-690,-480],[-700,-600],[-720,-800]],14,'street',{mountain:true});
rd('Voie Camillien-Houde',[[-150,-560],[-250,-600],[-350,-625],[-450,-605],[-560,-620],[-640,-600],[-700,-600]],10,'street',{mountain:true});
rd('Chemin Olmsted',[[-430,-40],[-440,-120],[-470,-190],[-440,-260],[-410,-320],[-440,-380],[-470,-440],[-420,-500],[-360,-520]],5,'path');
rd('Sentier des Tam-tams',[[-160,-330],[-190,-330],[-260,-380],[-320,-440],[-360,-520]],4,'path');
rd('Sentier du Lac',[[-470,-408],[-540,-470],[-600,-560],[-700,-600]],4,'path');
rd('Escalier de l\'Oratoire',[[-790,-255],[-790,-187]],10,'path',{stairs:true});
// canal
{const n=[],s=[];for(let x=-1350;x<=-300;x+=35){n.push([x,canalZ(x)-21]);s.push([x,canalZ(x)+21]);}rd('Piste du Canal (nord)',n,6,'path',{canal:true});rd('Piste du Canal (sud)',s,6,'path',{canal:true});
 for(const x of [-520,-800,-1000,-1200])rd('Passerelle',[[x,canalZ(x)-24],[x,canalZ(x)+24]],5,'path',{footbridge:true});}
// airport & islands
rd('Boul. de l\'Aéroport',V_(-975,-420,400),14);
rd('Piste 06L',V_(-1210,-790,360),50,'runway');
rd('Voie de circulation',V_(-1125,-700,300),22,'runway');
rd('Ch. du Tour-de-l\'Isle',[[120,760],[300,770],[480,790],[600,830],[600,960],[400,980],[200,950],[110,860],[120,760]],8,'path');
rd('Av. Pierre-Dupuy',[[-365,660],[-365,715],[-300,740],[-80,740],[100,740]],9,'path');
rd('Quai Alexandra',V_(230,560,780),12,'ped');
rd('Quai Jacques-Cartier',V_(145,560,680),10,'ped');
rd('Quai de l\'Horloge',V_(325,560,740),10,'ped');
rd('Quai King-Edward',V_(-35,560,690),10,'ped');
const KINDS={blvd:1,street:2,old:3,ped:4,alley:5,path:6,hwy:7,runway:8,trench:9};

function prep(r){r.seg=[];let L=0;for(let i=0;i<r.pts.length-1;i++){const [ax,az]=r.pts[i],[bx,bz]=r.pts[i+1];const l=Math.hypot(bx-ax,bz-az);if(l<0.01)continue;r.seg.push({ax,az,bx,bz,l,s0:L,tx:(bx-ax)/l,tz:(bz-az)/l});L+=l;}r.L=L;}
export function roadAt(r,s){s=clamp(s,0,r.L);for(const g of r.seg){if(s<=g.s0+g.l){const u=s-g.s0;return {x:g.ax+g.tx*u,z:g.az+g.tz*u,tx:g.tx,tz:g.tz};}}const g=r.seg[r.seg.length-1];return {x:g.bx,z:g.bz,tx:g.tx,tz:g.tz};}

// ---------------------------------------------------------------- exports for other modules
export const SPOTS={rat:[],pigeon:[],gull:[],catPerch:[],steam:[],drip:[],idle:[],roofPerch:[],raccoon:[],orb:[]};
export const LANDMARKS=[];export const STATIONS=[];export const ANIM={};export const TREES=[];
export const PED_ROADS=[],CAR_ROADS=[];

// ---------------------------------------------------------------- batches
matPaint.flatShading=true;
const props=new Batch(),glow=new Batch(),paint=new Batch(),beams=new Batch(),signB=new Batch({uv:true}),holoB=new Batch({uv:true}),
  shopB=new Batch({uv:true,normal:true}),puddleB=new Batch({normal:true}),muralB=new Batch({uv:true,normal:true}),chalkB=new Batch({uv:true,normal:true}),
  farProps=new Batch(),farGlow=new Batch(),farSign=new Batch({uv:true});
const facB={};for(const k in FAC)facB[k]=new Batch({uv:true,normal:true});
const wirePts=[];
// helpers
const B=(x,y,z,w,h,d,col,ry=0,k=1,sway=0,bt=props)=>bt.add(BOXB,mat(x,y,z,0,ry,0,w,h,d),col,k,sway);
const GB=(x,y,z,w,h,d,col,k=1.8,ry=0,sway=0)=>glow.add(BOXB,mat(x,y,z,0,ry,0,w,h,d),col,k,sway);
const CY=(x,y,z,r,h,col,ry=0,bt=props)=>bt.add(CYLB,mat(x,y,z,0,ry,0,r,h,r),col);
function signPlane(def,x,y,z,ry,w,h,k=1.7,flick=-1,batch=signB,rx=0){const g=new THREE.PlaneGeometry(w,h),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,lerp(def.u0,def.u1,uv.getX(i)),lerp(def.v0,def.v1,uv.getY(i)));batch.add(g,mat(x,y,z,rx,ry,0),0xffffff,k,flick);}
function artPlane(slot,x,y,z,ry,w,h,batch,rx=0,col=0xffffff,crop=true){const g=new THREE.PlaneGeometry(w,h),uv=g.attributes.uv;let {u0,u1,v0,v1}=slot;
  if(crop){const sa=(u1-u0)/(v1-v0)*(1),pa=w/h;if(pa>sa){const nh=(v1-v0)*sa/pa,c=(v0+v1)/2;v0=c-nh/2;v1=c+nh/2;}else{const nw=(u1-u0)*pa/sa,c=(u0+u1)/2;u0=c-nw/2;u1=c+nw/2;}}
  for(let i=0;i<uv.count;i++)uv.setXY(i,lerp(u0,u1,uv.getX(i)),lerp(v0,v1,uv.getY(i)));batch.add(g,mat(x,y,z,rx,ry,0),col);}
function lantern(x,y,z,col=0xff5a24,s=1,halo=true){glow.add(SPH,mat(x,y,z,0,0,0,0.2*s,0.28*s,0.2*s),col,1.9,1);props.add(CYL,mat(x,y+0.27*s,z,0,0,0,0.1*s,0.06*s,0.1*s),0x111111,1,1);props.add(CYL,mat(x,y-0.27*s,z,0,0,0,0.1*s,0.06*s,0.1*s),0x111111,1,1);if(halo)addHalo(x,y,z,1.3*s,col,0.42);}
function catenary(ax,ay,az,bx,by,bz,sag,n){let px=ax,py=ay,pz=az;for(let i=1;i<=n;i++){const t=i/n;const x=lerp(ax,bx,t),z=lerp(az,bz,t),y=lerp(ay,by,t)-sag*4*t*(1-t);wirePts.push(px,py,pz,x,y,z);px=x;py=y;pz=z;}}
const catPoint=(ax,ay,az,bx,by,bz,sag,t)=>[lerp(ax,bx,t),lerp(ay,by,t)-sag*4*t*(1-t),lerp(az,bz,t)];
function crate(x,y,z,ry,col){props.add(BOXB,mat(x,y,z,0,ry,0,0.46,0.3,0.36),col);props.add(BOXB,mat(x,y+0.24,z,0,ry,0,0.4,0.065,0.3),0x0e0e10);}
export function heightAt(x,z){const c=maskAt(x,z);if(c===M.BRIDGE)return 0.08;if(c===M.TRENCH)return -7.2;if(c===M.WATER)return -3;return terrainRaw(x,z);}
world.heightAt=heightAt;
world.walkable=(x,z)=>{const c=maskAt(x,z);return c!==M.WATER&&c!==M.TRENCH;};
export function isOpenNPC(x,z){const c=maskAt(x,z);return c===M.ROAD||c===M.WALK||c===M.PARK||c===M.RES||c===M.AIR||c===M.BRIDGE;}

// ---------------------------------------------------------------- main build (async, with progress)
export async function buildWorld(progress){
  const step=async(msg,p)=>{progress(msg,p);await new Promise(r=>setTimeout(r,0));};
  await step('Laying out the island…',0.02);
  // --- base mask
  for(let j=0;j<GH;j++){const z=Z0+j+0.5;for(let i=0;i<GW;i++){const x=X0+i+0.5,k=j*GW+i;
    if(isWaterXZ(x,z)){MASK[k]=M.WATER;continue;}
    if(inLands(x,z)){MASK[k]=M.RES;continue;}
    if(x<-915&&z<370){MASK[k]=M.AIR;continue;}
    if(terrainRaw(x,z)>2.0){MASK[k]=M.PARK;continue;}
    MASK[k]=M.FREE;}}
  const fill=(x0,x1,z0,z1,code,only)=>{for(let z=Math.floor(z0);z<z1;z++)for(let x=Math.floor(x0);x<x1;x++){const k=mi(x+0.5,z+0.5);if(k<0)continue;const c=MASK[k];if(c===M.WATER)continue;if(only&&!only.includes(c))continue;MASK[k]=code;}};
  // parks around the mountain & plazas
  fill(-990,-160,-800,-60,M.PARK,[M.FREE]);
  fill(-215,-155,-420,-240,M.PARK,[M.FREE]);          // parc Jeanne-Mance / tam-tams
  fill(-512,-438,128,194,M.PARK);                       // square Dorchester
  fill(-512,-438,228,300,M.PARK);                       // place du Canada
  fill(-222,-146,290,333,M.PARK);                       // square Victoria
  fill(860,1060,-620,-420,M.RES);                       // olympic park
  fill(-90,-20,407,432,M.RES);                          // place d'Armes
  fill(130,170,437,532,M.RES);                          // place Jacques-Cartier
  fill(-60,-8,48,112,M.RES);                            // place des festivals
  fill(-340,-260,127,140,M.RES);                        // esplanade PVM
  fill(560,660,300,420,M.RES,[M.FREE]);                 // bridge ramp foot
  await step('Paving the streets…',0.1);
  // --- stamp roads (trench first so others bridge it)
  ROADS.sort((a,b)=>(a.kind==='trench'?-1:0)-(b.kind==='trench'?-1:0));
  for(const r of ROADS){prep(r);const kid=KINDS[r.kind]||2;
    const sw=(r.kind==='hwy'||r.kind==='runway'||r.kind==='path'||r.kind==='trench')?0:r.kind==='alley'?0.8:(STY[zoneAt(r.pts[0][0],r.pts[0][1])]?.sw||3);r.sw=sw;const half=r.w/2;
    for(const g of r.seg){const pad=half+sw+1;const minx=Math.min(g.ax,g.bx)-pad,maxx=Math.max(g.ax,g.bx)+pad,minz=Math.min(g.az,g.bz)-pad,maxz=Math.max(g.az,g.bz)+pad;
      for(let z=Math.floor(minz);z<=maxz;z++)for(let x=Math.floor(minx);x<=maxx;x++){const k=mi(x+0.5,z+0.5);if(k<0)continue;
        const px=x+0.5-g.ax,pz=z+0.5-g.az;let u=px*g.tx+pz*g.tz;u=clamp(u,0,g.l);const dx=px-g.tx*u,dz=pz-g.tz*u,d=Math.hypot(dx,dz);const c=MASK[k];
        if(d<half){
          if(r.kind==='trench'){if(c!==M.WATER){MASK[k]=M.TRENCH;KIND[k]=kid;}continue;}
          if(c===M.WATER||c===M.TRENCH||c===M.BRIDGE){if(r.kind==='runway')continue;if(c!==M.BRIDGE)SUB[k]=c;MASK[k]=M.BRIDGE;KIND[k]=kid;continue;}
          MASK[k]=(r.kind==='ped'||r.kind==='alley'||r.kind==='path')?M.WALK:r.kind==='runway'?M.AIR:M.ROAD;KIND[k]=kid;
        }else if(d<half+sw){if(c===M.FREE||c===M.PARK){MASK[k]=M.WALK;KIND[k]=0;}}
      }}
    if(['blvd','street','old','ped','alley'].includes(r.kind))PED_ROADS.push(r);
    if(['blvd','street','hwy','trench'].includes(r.kind)&&!r.mountain)CAR_ROADS.push(r);
  }
  // --- landmark footprints (reserve so frontage avoids them)
  const LM=[];
  const lm=(name,x0,x1,z0,z1,fn,label=true)=>{fill(x0,x1,z0,z1,M.RES,[M.FREE,M.PARK,M.WALK]);LM.push({name,x0,x1,z0,z1,fn});if(label)LANDMARKS.push({name,x:(x0+x1)/2,z:(z0+z1)/2});};
  defineLandmarks(lm);
  await step('Raising the city…',0.2);
  // --- frontage buildings
  const BLD=[];
  const obbCells=(cx,cz,hx,hz,ry,fn)=>{const co=Math.cos(ry),si=Math.sin(ry);const ex=Math.abs(co)*hx+Math.abs(si)*hz,ez=Math.abs(si)*hx+Math.abs(co)*hz;
    for(let z=Math.floor(cz-ez);z<=cz+ez;z++)for(let x=Math.floor(cx-ex);x<=cx+ex;x++){const dx=x+0.5-cx,dz=z+0.5-cz;const lx=dx*co-dz*si,lz=dx*si+dz*co;if(Math.abs(lx)<=hx&&Math.abs(lz)<=hz){if(fn(x+0.5,z+0.5)===false)return false;}}return true;};
  const fpFree=(cx,cz,hx,hz,ry)=>obbCells(cx,cz,hx+0.25,hz+0.25,ry,(x,z)=>{const k=mi(x,z);return k>=0&&MASK[k]===M.FREE;});
  const fpMark=(cx,cz,hx,hz,ry)=>obbCells(cx,cz,hx,hz,ry,(x,z)=>{const k=mi(x,z);if(k>=0)MASK[k]=M.BLD;});
  const order=['blvd','street','old','ped','alley'];
  const fr=PED_ROADS.slice().sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind)||b.w-a.w);
  for(const r of fr){
    for(const side of [-1,1]){
      let s=R(0,3);
      while(s<r.L-2){
        const p0=roadAt(r,s);const zx=p0.x-p0.tz*side*(r.w/2+10),zz=p0.z+p0.tx*side*(r.w/2+10);const zk=zoneAt(zx,zz);const st=STY[zk];
        if(!st||zk==='air'){s+=6;continue;}
        let w=R(st.w[0],st.w[1]);if(r.kind==='alley')w=Math.min(w,9);
        const p=roadAt(r,s+w/2);const tx=p.tx,tz=p.tz,nx=-tz*side,nz=tx*side;
        const off=r.w/2+(r.sw||3)+0.2+(st.yard?R(0,st.yard):0);let placed=false;const ry=Math.atan2(-tz,tx);
        const dmax=r.kind==='alley'?Math.min(st.d[1],12):st.d[1];
        for(let d=dmax;d>=Math.max(5,st.d[0]*0.45);d-=3){
          const cx=p.x+nx*(off+d/2),cz=p.z+nz*(off+d/2);
          if(fpFree(cx,cz,w/2,d/2,ry)){fpMark(cx,cz,w/2,d/2,ry);BLD.push({cx,cz,w,d,ry,tx,tz,fnx:-nx,fnz:-nz,zone:zk,st,road:r,front:true});placed=true;break;}
        }
        s+=placed?w+0.05:3;
      }
    }
  }
  // backfill block interiors
  for(let z=Z0+4;z<Z1-4;z+=9)for(let x=X0+4;x<X1-4;x+=9){const k=mi(x,z);if(k<0||MASK[k]!==M.FREE)continue;const zk=zoneAt(x,z);if(zk==='air')continue;const st=STY[zk];if(!st)continue;
    if(fpFree(x,z,4.2,4.2,0)){fpMark(x,z,4.5,4.5,0);BLD.push({cx:x,cz:z,w:9,d:9,ry:0,tx:1,tz:0,zone:zk,st,front:false});}}
  await step('Carving facades…',0.35);
  for(const b of BLD)buildBuilding(b);
  await step('Hanging neon…',0.5);
  for(const r of ROADS)decorateRoad(r);
  paintIntersections();
  await step('Building landmarks…',0.62);
  for(const L of LM)L.fn(L);
  buildStations();
  await step('Planting the mountain…',0.72);
  plantTrees();
  await step('Pouring the river…',0.8);
  buildGround();buildWater();buildWalls();
  await step('Finishing touches…',0.9);
  const B_=(b,m,o)=>b.build(m,o);
  for(const k in facB)B_(facB[k],FAC[k],{cull:1800});
  B_(shopB,shopMat,{cull:320});B_(props,matProps,{cull:300});B_(glow,matGlow,{cull:420});B_(signB,matSign,{cull:600});
  B_(paint,matPaint,{cull:220});B_(puddleB,matPuddle,{order:1,cull:160});B_(beams,matBeam,{order:3,cull:260});B_(holoB,matHolo,{order:4,cull:420});
  B_(muralB,matMural,{cull:320});B_(chalkB,matChalk,{order:1,cull:180});
  B_(farProps,matProps,{cull:4000});B_(farGlow,matGlow,{cull:4000});B_(farSign,matSign,{cull:4000});
  {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(wirePts),3));const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x050508}));l.frustumCulled=false;scene.add(l);}
  buildStreaks();
  await step('Waking the city…',0.97);
  return {BLD};
}

// ---------------------------------------------------------------- buildings
function facadeBox(key,x,y0,z,w,h,d,ry,tint){
  const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,fw=[d,d,w,w,w,w];const uo=RI(0,3)*0.25,vo=0;
  for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;if(f===2||f===3){uv.setXY(i,0.002,0.002);continue;}const u=uv.getX(i),v=uv.getY(i);uv.setXY(i,u*fw[f]/16+uo,(v*h+y0)/16+vo);}
  (facB[key]||facB.concrete).add(g,mat(x,y0+h/2,z,0,ry,0),tint);
}
function heightFor(b){
  const st=b.st;let h=R(st.h[0],st.h[1]);
  if(b.zone==='down'){const d=Math.hypot(b.cx+320,b.cz-170);const t=clamp(1-d/650,0,1);h=R(18,40)+t*t*R(30,150);if(chance(0.08))h*=1.3;if(b.cx>60)h=Math.min(h,R(20,45));}
  if(!b.front)h*=R(0.6,0.9);return h;
}
function buildBuilding(b){
  const {cx,cz,w,d,ry,st}=b;const co=Math.cos(ry),si=Math.sin(ry);
  let hmin=1e9,hmax=-1e9;for(const [a,c] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const x=cx+a*w/2*co+c*d/2*si,z=cz-a*w/2*si+c*d/2*co;const h=terrainRaw(x,z);hmin=Math.min(hmin,h);hmax=Math.max(hmax,h);}
  const y0=hmin-0.4,H=heightFor(b);b.h=H;b.y0=y0;const top=hmax+H;
  const key=pick(st.fac);const t=pick(st.tint);const v=R(0.85,1.08);const tint=new THREE.Color(t[0]*v,t[1]*v,t[2]*v);
  facadeBox(key,cx,y0,cz,w,top-y0,d,ry,tint);addObb(cx,cz,w/2,d/2,ry,top+0.5,y0-2);b.top=top;
  roof(b,top);
  if(b.front)decorate(b);
}
function roof(b,top){
  const {cx,cz,w,d,ry,st,zone}=b;const co=Math.cos(ry),si=Math.sin(ry);
  const L=(lx,lz)=>[cx+lx*co+lz*si,cz-lx*si+lz*co];
  const r=st.roof;
  if(r==='mansard'){props.add(HIPB,mat(cx,top,cz,0,ry,0,w,R(2.5,4.5),d),pick([0x3e6e62,0x4a7a6a,0x2e3a44,0x44524e]));
    for(let k=-1;k<=1;k++){const [x,z]=L(k*w/3.2,-d/2+1.2);B(x,top,z,1.4,1.8,1.4,0x3a4a46,ry);glow.add(PLANE,mat(x-si*0,top+0.9,z,0,ry+PI,0,0.8,0.9,1),pick([0xffcf8a,0x222222,0xffe2b0]),chance(0.5)?1.2:0.3);}
    if(chance(0.6)){const [x,z]=L(R(-w/3,w/3),R(-d/4,d/4));B(x,top,z,1,4,1.6,0x6a5a4a,ry);}return;}
  // parapet
  if(r!=='future'){const pc=0x1a1b22;for(const [lx,lz,ww,dd] of [[0,-d/2+0.15,w,0.3],[0,d/2-0.15,w,0.3],[-w/2+0.15,0,0.3,d],[w/2-0.15,0,0.3,d]]){const [x,z]=L(lx,lz);B(x,top,z,ww,0.7,dd,pc,ry);}}
  if(r==='cornice'&&b.front){const [x,z]=L(0,-d/2+0.1);const col=pick([0x2a2a30,0x6a2a2a,0x2a4a5a,0x5a5a3a,0xd8d0c0]);props.add(BOXB,mat(x-b.fnx*0.25,top-0.6,z-b.fnz*0.25,0,ry,0,w+0.3,0.9,0.7),col);for(let k=-w/2+0.6;k<w/2;k+=1.4){const [bx,bz]=L(k,-d/2);B(bx-b.fnx*0.2,top-1.1,bz-b.fnz*0.2,0.15,0.5,0.4,col,ry);}}
  if(r==='pagoda'&&b.front){const [x,z]=L(0,-d/2);props.add(BOXB,mat(x-b.fnx*0.5,top-0.5,z-b.fnz*0.5,0.35,ry,0,w+1,0.15,1.6),0x2a6a4a);props.add(BOXB,mat(x-b.fnx*0.9,top-0.9,z-b.fnz*0.9,0,ry,0,w+1.2,0.3,0.2),0xc02020);for(const s of [-1,1]){const [ex,ez]=L(s*(w/2+0.6),-d/2-0.6);props.add(BOXB,mat(ex,top-0.7,ez,0,ry,s*0.5,0.8,0.12,0.3),0x2a6a4a);}}
  if(r==='loft'||r==='industrial'){
    if(chance(0.45)){const [x,z]=L(R(-w/3,w/3),R(-d/3,d/3));props.add(CYLB,mat(x,top+2.5,z,0,0,0,1.8,3,1.8),0x5a3a2a);props.add(CONEB,mat(x,top+5.5,z,0,0,0,2,1.2,2),0x3a2a22);for(const a of [0,2.1,4.2])B(x+Math.cos(a)*1.4,top,z+Math.sin(a)*1.4,0.15,2.5,0.15,0x222);}
    if(r==='industrial'&&chance(0.3)){const [x,z]=L(R(-w/3,w/3),R(-d/3,d/3));props.add(CYLB,mat(x,top,z,0,0,0,1.2,R(12,25),1.2),0x6a3a2a);glow.add(SPH0,mat(x,top+25,z,0,0,0,0.3,0.3,0.3),0xff2020,2.5);}
    if(chance(0.5))for(let k=0;k<3;k++){const [x,z]=L(-w/3+k*w/3,0);props.add(BOXB,mat(x,top,z,0,ry,0.6,w/3.4,1.6,d*0.8),0x3a3c44);}
  }
  if(r==='future'){futureCrown(b,top);return;}
  // generic roof bits
  for(let k=0;k<RI(0,3);k++){const [x,z]=L(R(-w/3,w/3),R(-d/3,d/3));B(x,top,z,1.1,0.8,0.7,0x7c8088,ry);}
  if(chance(0.25)){const [x,z]=L(R(-w/3,w/3),R(-d/3,d/3));const ah=R(3,8);CY(x,top,z,0.06,ah,0x333);addHalo(x,top+ah,z,1.8,'#ff2030',0.9,-1,1);glow.add(SPH0,mat(x,top+ah,z,0,0,0,0.08,0.08,0.08),0xff2030,3);}
  if(zone==='plat'&&chance(0.12)){const [x1,z1]=L(-w/2+0.5,-d/2+0.5),[x2,z2]=L(w/2-0.5,d/2-0.5);catenary(x1,top+2,z1,x2,top+2,z2,0.4,6);for(let t=0.1;t<1;t+=0.12){const p=catPoint(x1,top+2,z1,x2,top+2,z2,0.4,t);glow.add(SPH0,mat(p[0],p[1]-0.05,p[2],0,0,0,0.05,0.05,0.05),0xffd9a0,2.2);}addHalo((x1+x2)/2,top+1.8,(z1+z2)/2,3,'#ffc890',0.2);}
  SPOTS.roofPerch.push([cx,top+0.7,cz]);
}
function futureCrown(b,top){
  const {cx,cz,w,d,ry}=b;const co=Math.cos(ry),si=Math.sin(ry);const L=(lx,lz)=>[cx+lx*co+lz*si,cz-lx*si+lz*co];
  const tall=top>60;const col=pick([0x40e0ff,0xff40a0,0xb070ff,0xffffff,0x7dffea,0xffd040]);const bt=tall?farGlow:glow;const pt=tall?farProps:props;
  // LED corner strips
  if(chance(0.55)){for(const [a,c] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const [x,z]=L(a*w/2,c*d/2);bt.add(BOXB,mat(x,b.y0,z,0,ry,0,0.35,top-b.y0,0.35),col,1.5);}}
  if(chance(0.4)){for(let y=b.y0+R(20,30);y<top-2;y+=R(12,22))bt.add(BOXB,mat(cx,y,cz,0,ry,0,w+0.2,0.35,d+0.2),col,1.2);}
  const kind=tall?pick(['spire','ring','fins','setback','pyramid','helipad','holo']):pick(['setback','helipad','none','fins']);
  if(kind==='spire'){const sh=R(15,40);pt.add(CONEB,mat(cx,top,cz,0,0,0,Math.min(w,d)*0.25,sh,Math.min(w,d)*0.25),0x8a8e96);bt.add(SPH0,mat(cx,top+sh,cz,0,0,0,0.6,0.6,0.6),0xff2030,3);addHalo(cx,top+sh,cz,10,'#ff2030',0.9,-1,1,true);}
  else if(kind==='ring'){const rr=Math.max(w,d)*0.62;bt.add(TORUS,mat(cx,top+R(4,10),cz,PI/2,0,0,rr,rr,rr*2),col,2.2);addHalo(cx,top+6,cz,rr*2,'#'+new THREE.Color(col).getHexString(),0.12,-1,0,true);}
  else if(kind==='fins'){for(let k=-2;k<=2;k++){const [x,z]=L(k*w/5,-d/2);bt.add(BOXB,mat(x,top,z,0,ry,0,0.4,R(6,14),d),col,1.6);}}
  else if(kind==='setback'){let ww=w,dd=d,y=top;for(let k=0;k<RI(1,3);k++){ww*=0.72;dd*=0.72;const hh=R(6,18);facadeBox(pick(['glass','glass2','ribs']),cx,y,cz,ww,hh,dd,ry,new THREE.Color(1,1,1));bt.add(BOXB,mat(cx,y+hh,cz,0,ry,0,ww+0.3,0.4,dd+0.3),col,1.6);y+=hh;}addHalo(cx,y+2,cz,6,'#ff2030',0.8,-1,1,true);}
  else if(kind==='pyramid'){pt.add(CONE4B,mat(cx,top,cz,0,ry,0,w,R(10,20),d),0x4a8a7a);bt.add(CONE4B,mat(cx,top+0.1,cz,0,ry,0,w*0.98,R(10,19),d*0.98),col,0.25);}
  else if(kind==='helipad'){pt.add(CYLB,mat(cx,top,cz,0,0,0,Math.min(w,d)*0.4,0.4,Math.min(w,d)*0.4),0x2a2c34);for(let a=0;a<12;a++){const rr=Math.min(w,d)*0.38;bt.add(SPH0,mat(cx+Math.cos(a*TAU/12)*rr,top+0.5,cz+Math.sin(a*TAU/12)*rr,0,0,0,0.15,0.15,0.15),0x40ff80,2.5);}}
  else if(kind==='holo'){const def=chance(0.5)?pick(SIGNS.h):pick(SIGNS.s);const sq=SIGNS.s.includes(def);const hw=Math.min(w,d)*0.9;signPlane(def,cx,top+hw*0.4+2,cz,ry,hw,sq?hw:hw/4,1.4,-1,holoB);signPlane(def,cx,top+hw*0.4+2,cz,ry+PI/2,hw,sq?hw:hw/4,1.4,-1,holoB);}
  if(tall)addHalo(cx,top+1,cz,6,'#ff2030',0.7,-1,1,true);
  // big LED screen on facade
  if(b.front&&chance(0.2)&&top>30){const def=chance(0.6)?pick(SIGNS.h):pick(SIGNS.s);const sq=SIGNS.s.includes(def);const sw=Math.min(b.w*0.8,24),sh=sq?sw:sw/4;const [x,z]=L(0,-d/2);signPlane(def,x+b.fnx*0.3,b.y0+R(10,Math.max(12,top-sh-4))+sh/2,z+b.fnz*0.3,Math.atan2(b.fnx,b.fnz),sw,sh,1.6,nextFlick(0.08),top>60?farSign:signB);}
}

// ---------------------------------------------------------------- facade decoration
const DEC={
  old:{vs:0.12,vset:'v',hs:0.35,ac:0.05,balc:0.05,awn:0.3,lant:0.15,wlamp:0.5,mural:0,cafe:0.25,bike:0.05,trash:0.1,bins:0.1,plants:0.3,crates:0.05,cones:0.03,vend:0.02,flower:0.4},
  down:{vs:0.1,vset:'v',hs:0.3,ac:0.02,balc:0,awn:0.1,lant:0,wlamp:0.05,mural:0.03,cafe:0.08,bike:0.08,trash:0.08,bins:0.15,plants:0.2,crates:0.02,cones:0.04,vend:0.08,flower:0},
  plat:{vs:0.12,vset:'v',hs:0.3,ac:0.15,balc:0,awn:0.15,lant:0.05,wlamp:0.2,mural:0.1,cafe:0.12,bike:0.3,trash:0.25,bins:0.25,plants:0.35,crates:0.05,cones:0.03,vend:0.02,flower:0.25},
  china:{vs:0.7,vset:'vcn',hs:0.6,hset:'hcn',ac:0.3,balc:0.1,awn:0.35,lant:0.6,wlamp:0.1,mural:0.02,cafe:0.05,bike:0.1,trash:0.3,bins:0.2,plants:0.1,crates:0.35,cones:0.03,vend:0.08,flower:0},
  village:{vs:0.45,vset:'v',hs:0.5,hset:'hvil',ac:0.15,balc:0.1,awn:0.3,lant:0.1,wlamp:0.1,mural:0.15,cafe:0.3,bike:0.15,trash:0.15,bins:0.15,plants:0.3,crates:0.05,cones:0.03,vend:0.05,flower:0.2},
  multi:{vs:0.05,vset:'v',hs:0.2,ac:0.1,balc:0.02,awn:0.05,lant:0,wlamp:0.3,mural:0.12,cafe:0.1,bike:0.25,trash:0.1,bins:0.15,plants:0.2,crates:0.05,cones:0.06,vend:0.03,flower:0},
  canal:{vs:0.03,vset:'v',hs:0.15,ac:0.15,balc:0.05,awn:0.05,lant:0,wlamp:0.4,mural:0.14,cafe:0.05,bike:0.15,trash:0.25,bins:0.2,plants:0.1,crates:0.2,cones:0.05,vend:0.02,flower:0},
  res:{vs:0,vset:'v',hs:0.03,ac:0.1,balc:0.2,awn:0.02,lant:0,wlamp:0.5,mural:0.02,cafe:0,bike:0.15,trash:0.2,bins:0.3,plants:0.4,crates:0,cones:0.02,vend:0,flower:0.3},
  ind:{vs:0,vset:'v',hs:0.05,ac:0.2,balc:0,awn:0,lant:0,wlamp:0.6,mural:0.08,cafe:0,bike:0,trash:0.2,bins:0.2,plants:0,crates:0.3,cones:0.1,vend:0.02,flower:0},
  east:{vs:0.06,vset:'v',hs:0.2,ac:0.15,balc:0,awn:0.1,lant:0,wlamp:0.3,mural:0.08,cafe:0.05,bike:0.2,trash:0.25,bins:0.25,plants:0.3,crates:0.05,cones:0.04,vend:0.02,flower:0.2},
};
function decorate(b){
  const D=DEC[b.zone]||DEC.down;const st=b.st;
  const tx=b.tx,tz=b.tz,nx=b.fnx,nz=b.fnz,len=b.w;
  const ax=b.cx+nx*b.d/2-tx*len/2,az=b.cz+nz*b.d/2-tz*len/2;const yb=terrainRaw(b.cx+nx*b.d/2,b.cz+nz*b.d/2);
  const P=(s,off,y)=>[ax+tx*s+nx*off,y+yb,az+tz*s+nz*off];
  const ry=Math.atan2(nx,nz),ryT=Math.atan2(tx,tz);const H=b.top-yb;
  const obb=(x,z,sT,sN,top)=>addObb(x,z,sT/2,sN/2,ry,top+yb,yb-1);
  // shopfront skin
  {const row=pick(st.shop);const uvr=shopUV(row);const g=new THREE.PlaneGeometry(len,3.7),uv=g.attributes.uv,uo=R(0,1);for(let i=0;i<uv.count;i++){uv.setXY(i,uv.getX(i)*len/16+uo,lerp(uvr.v0,uvr.v1,uv.getY(i)));}
   const [x,,z]=P(len/2,0.03,0);shopB.add(g,mat(x,yb+1.85,z,0,ry,0),new THREE.Color(R(0.85,1),R(0.85,1),R(0.85,1)));}
  B(...P(len/2,0.13,3.7),len,0.16,0.28,0x17171e,ry);
  // plateau/east exterior stairs & balconies (the iconic Montréal curved staircases)
  if(st.stairs&&H>7){
    const bc=pick([0x1a1a1f,0x2a2a30,0x3a2a22,0x1f3a3a]);
    for(const fy of [3.3,6.4]){if(fy+2>H)continue;B(...P(len/2,0.7,fy),len-0.2,0.12,1.4,0x3a3a40,ry);B(...P(len/2,1.38,fy+0.95),len-0.2,0.05,0.05,bc,ry);for(let k=0.3;k<len-0.2;k+=0.35)B(...P(k,1.38,fy+0.12),0.03,0.85,0.03,bc,ry);}
    if(chance(0.75)){const s0=R(1,len-1),dir=chance(0.5)?1:-1;const n=11;
      for(let i=0;i<n;i++){const t=i/(n-1);const ang=t*PI*0.75;const sx=s0+dir*Math.sin(ang)*1.3,off=1.5+ (1-Math.cos(ang))*1.1+ (1-t)*0.8;const [x,y,z]=P(sx,off,t*3.2);B(x,y,z,0.9,0.06,0.3,bc,ryT+dir*ang);if(i%2===0){B(x+nx*0.0,y,z,0.03,0.9,0.03,bc);}}
      const [ex,,ez]=P(s0+dir*0.5,2.6,0);obb(ex,ez,1.5,1.5,0.35);}
    if(chance(0.5)){const dc=pick([0x1a6a8a,0xc0302a,0x2a8a4a,0xe0a020,0x6a2a8a]);B(...P(R(1,len-1),0.05,3.4),1.0,2.2,0.08,dc,ry);}
  }
  // vertical signs
  if(H>7&&D.vs>0)for(let s=R(0.8,3);s<len-0.6;s+=R(3,7)){
    if(!chance(D.vs))continue;const set=SIGNS[D.vset]||SIGNS.v;const def=pick(set);const sh=R(2.2,4.2),sw=sh/4;const y=R(4.4+sh/2,Math.max(4.5+sh/2,Math.min(H-sh/2-0.5,13)));if(y+sh/2>H)continue;
    const [x,,z]=P(s,0.3+sw/2,0);const fl=nextFlick();
    B(x,yb+y-sh/2-0.05,z,sw+0.1,sh+0.1,0.1,0x0c0c10,ryT);
    signPlane(def,x+tx*0.052,yb+y,z+tz*0.052,ryT,sw,sh,1.75,fl);signPlane(def,x-tx*0.052,yb+y,z-tz*0.052,ryT+PI,sw,sh,1.75,fl);
    addHalo(x,yb+y,z,sh*1.25,def.color,0.26,fl);addLight(x+nx*0.5,yb+y-0.5,z+nz*0.5,def.color,8,10,fl);addStreak(x,z,0.35,2+y*0.55,def.color,0.5,fl,yb+0.02);
  }
  // horizontal signs / awnings / lanterns
  for(let s=R(1,2.5);s<len-1;s+=R(3,6)){
    const r=Math.random();
    if(r<D.hs){const set=SIGNS[D.hset]||SIGNS.h;const def=chance(0.03)?SIGNS.icon.schwartz:pick(set);const w=Math.min(R(2,3.6),len-0.4),h=w/4;const y=R(4.0,4.3);const [x,,z]=P(clamp(s,w/2+0.2,len-w/2-0.2),0.16,0);const fl=nextFlick(0.1);
      B(x-nx*0.04,yb+y-h/2-0.04,z-nz*0.04,w+0.08,h+0.08,0.06,0x0b0b0f,ry);signPlane(def,x+nx*0.01,yb+y,z+nz*0.01,ry,w,h,1.6,fl);addHalo(x+nx*0.3,yb+y,z+nz*0.3,w*0.9,def.color,0.2,fl);addStreak(x+nx*0.5,z+nz*0.5,0.5,3.5,def.color,0.32,fl,yb+0.02);addLight(x+nx*0.7,yb+y-0.3,z+nz*0.7,def.color,7,8,fl);}
    else if(r<D.hs+D.awn){const w=Math.min(R(2,3.2),len-0.4),c=new THREE.Color(pick(['#8a1f2b','#1f4f7b','#2f6f3a','#7b5a1f','#4a2a75','#9a4a1a','#1a1a1a']));const n=6;
      for(let k=0;k<n;k++){const [x,,z]=P(s-w/2+(k+0.5)*w/n,0.6,0);props.add(BOX,mat(x,yb+3.05,z,0.38,ry,0,w/n+0.002,0.03,1.2),k%2?c:new THREE.Color(0.75,0.72,0.68));}
      B(...P(s,1.18,2.68),w,0.22,0.02,c,ry);}
    else if(r<D.hs+D.awn+D.lant){const [x,,z]=P(s,0.5,2.5);const col=b.zone==='china'?0xff2a1a:pick([0xff4a1a,0xfff0d0]);lantern(x,yb+2.5,z,col);if(chance(0.6))lantern(...P(s+0.8,0.5,2.5),col);addLight(x,yb+2.3,z,col,7,7);addStreak(x,z,0.28,2.2,col,0.55,-1,yb+0.02);}
    else if(r<D.hs+D.awn+D.lant+D.wlamp){const [x,,z]=P(s,0.35,3.0);B(...P(s,0.18,2.9),0.05,0.05,0.4,0x111111,ry);const lc=b.zone==='old'?0xffb060:0xffd8a0;glow.add(BOXB,mat(x,yb+2.8,z,0,ry,0,0.22,0.32,0.22),lc,1.6);props.add(CONE4B,mat(x,yb+3.12,z,0,ry,0,0.3,0.15,0.3),0x111111);addHalo(x,yb+2.95,z,1.4,'#ffc070',0.35);if(chance(0.5))addLight(x,yb+2.8,z,lc,6,7);}
  }
  // upper wall details
  const floors=Math.max(1,Math.floor((H-5)/3.2));
  for(let s=R(0.8,2);s<len-0.8;s+=R(1.8,4)){
    const fy=4.4+3.2*RI(0,floors-1);if(fy>H-1.4)continue;const r=Math.random();
    if(r<D.ac){const [x,,z]=P(s,0.2,0);B(x,yb+fy-0.28,z,0.8,0.55,0.36,chance(0.3)?0xa39e86:0x8b9096,ry);props.add(CYL,mat(...P(s+0.12,0.385,fy),PI/2,ry,0,0.2,0.02,0.2),0x25272c);if(chance(0.35))SPOTS.drip.push([x+nx*0.1,yb+fy-0.3,z+nz*0.1]);if(chance(0.2))SPOTS.catPerch.push({p:[x,yb+fy+0.28,z],ry});}
    else if(r<D.ac+D.balc&&fy>5){const [x,,z]=P(s,0.45,0);B(x,yb+fy-1.35,z,1.8,0.08,0.9,0x2a2b30,ry);B(...P(s,0.88,fy-0.8),1.8,0.04,0.04,0x444650,ry);for(let k=-4;k<=4;k++)B(...P(s+k*0.2,0.88,fy-1.27),0.02,0.5,0.02,0x3a3c44,ry);
      if(chance(0.5))for(let k=0;k<RI(2,4);k++){const [vx,,vz]=P(s+R(-0.8,0.8),0.9,0);vine(vx,yb+fy-1.3,vz,R(0.8,2.4));}}
    else if(r<D.ac+D.balc+D.flower){const [x,,z]=P(s,0.15,0);B(x,yb+fy-1.05,z,1.0,0.2,0.25,0x5a3a2a,ry);for(let k=0;k<4;k++)props.add(SPH0,mat(...P(s-0.35+k*0.23,0.18,fy-0.75),0,R(0,3),0,0.12,0.12,0.12),pick([0xff5a7a,0xffd23f,0xff8a3a,0xd060ff,0x3a8a3a]),1.2);}
  }
  // murals (big, spotlit)
  if(D.mural&&chance(D.mural)&&H>8&&len>6){const mw=len*0.92,mh=Math.min(H-4.6,mw*R(0.7,1.2));if(mh>3){const wide=mw/mh>1.5;const slot=wide?pick(ARTS.wide):pick(ARTS.mural);const [x,,z]=P(len/2,0.06,0);artPlane(slot,x,yb+4.2+mh/2,z,ry,mw,mh,muralB);
    const [lx,,lz]=P(len/2,1.2,0);glow.add(BOXB,mat(lx,yb+3.9,lz,0,ry,0,0.6,0.12,0.2),0xfff0d0,2);addLight(lx,yb+5,lz,0xfff0d0,10,Math.max(8,mh));addHalo(lx,yb+4,lz,1.2,'#fff0d0',0.4);}}
  // ground clutter
  for(let s=R(0.5,1.5);s<len-0.5;s+=R(1.2,3)){
    const r=Math.random()*2.2;let acc=0;const T=w=>{acc+=w;return r<acc;};const off=R(0.35,0.7);
    if(T(D.cafe)){const [x,,z]=P(s,off+0.9,0);const tc=pick([0x2a2a2a,0x6a4a2a,0xe8e2d8]);props.add(CYLB,mat(x,yb,z,0,0,0,0.04,0.72,0.04),0x222);props.add(CYLB,mat(x,yb+0.72,z,0,0,0,0.36,0.04,0.36),tc);for(const a of [0,PI]){const cx2=x+Math.cos(a+ry)*0.6,cz2=z+Math.sin(a+ry)*0.6;B(cx2,yb,cz2,0.36,0.45,0.36,0x3a3a40);B(cx2+Math.cos(a+ry)*0.16,yb+0.45,cz2+Math.sin(a+ry)*0.16,0.36,0.4,0.05,0x3a3a40,ry+PI/2-a);}
      if(chance(0.5)){props.add(CYLB,mat(x,yb+0.76,z,0,0,0,0.02,1.6,0.02),0x222);props.add(CONEB,mat(x,yb+2.0,z,0,0,0,1.2,0.5,1.2),pick([0x8a1f2b,0x1f4f7b,0xe8e2d8,0x2f6f3a]));}
      glow.add(CYLB,mat(x,yb+0.76,z,0,0,0,0.04,0.08,0.04),0xffc070,2.5);addHalo(x,yb+0.85,z,0.5,'#ffc070',0.5);obb(x,z,1.6,0.8,0.5);SPOTS.idle.push([x+nx*1.2,z+nz*1.2]);}
    else if(T(D.bike)){const [x,,z]=P(s,0.45,0);bicycle(x,yb,z,ryT+R(-0.15,0.15));obb(x,z,1.1,0.25,0.9);}
    else if(T(D.trash)){const [x,,z]=P(s,off,0);for(let k=0;k<RI(2,5);k++){const sx=R(0.22,0.34);props.add(BAGG,mat(x+R(-0.3,0.3),yb+sx*0.7,z+R(-0.25,0.25),R(-0.3,0.3)*0.5,R(0,6),0,sx,sx*0.8,sx*0.9),pick([0x15171d,0x1d2230,0x8d959b,0x2a3a5a]));}obb(x,z,0.8,0.7,0.34);SPOTS.rat.push([x+nx*0.5,z+nz*0.5]);if(b.zone==='plat'||b.zone==='east'||b.zone==='res')SPOTS.raccoon.push([x+nx*0.6,z+nz*0.6]);}
    else if(T(D.bins)){const [x,,z]=P(s,0.4,0);const c=pick([0x1a4aa0,0x1f7a3a,0x3a3d44,0x8a8a8a]);props.add(CYLB,mat(x,yb,z,0,0,0,0.3,0.95,0.3),c);props.add(CYLB,mat(x,yb+0.95,z,0,0,0,0.32,0.05,0.32),0x1a1a1f);addObb(x,z,0.31,0.31,0,yb+1,yb-1);SPOTS.rat.push([x+nx*0.4,z+nz*0.4]);}
    else if(T(D.plants)){const [x,,z]=P(s,0.3,0);props.add(CYLB,mat(x,yb,z,0,0,0,0.25,0.45,0.25),pick([0x6a3a2a,0x3a3a44,0x8a5a3a]));props.add(SPH0,mat(x,yb+0.75,z,0,R(0,3),0,0.42,0.4,0.42),new THREE.Color().setHSL(R(0.28,0.4),0.5,R(0.14,0.24)));addObb(x,z,0.26,0.26,0,yb+0.5,yb-1);}
    else if(T(D.crates)){const [x,,z]=P(s,off,0);const col=pick([0xd9a21b,0xc23b22,0x2a6fb5,0x3a8a3a]);const n=RI(1,3);for(let k=0;k<n;k++)crate(x,yb+k*0.3,z,ry+R(-0.1,0.1),col);obb(x,z,0.48,0.4,n*0.3);if(n>=2)SPOTS.orb.push([x,yb+n*0.3+0.35,z]);SPOTS.rat.push([x+nx*0.4,z+nz*0.4]);if(chance(0.3))SPOTS.catPerch.push({p:[x,yb+n*0.3,z],ry});}
    else if(T(D.cones)){for(let k=0;k<RI(3,7);k++){const [x,,z]=P(s+k*0.9,off+1.5+R(-0.2,0.2),0);cone(x,yb,z);}}
    else if(T(D.vend)){const [x,,z]=P(s,0.45,0);const def=pick(SIGNS.vend);B(x,yb,z,0.95,1.85,0.8,pick([0xd8dde4,0xc02028,0x2050b0]),ry);signPlane(def,...P(s,0.851,1.05),ry,0.8,1.6,1.25);
      addLight(...P(s,1.3,1.2),0xcfeaff,8,6);addHalo(...P(s,0.95,1.1),2.6,'#dff4ff',0.18);obb(x,z,0.95,0.8,1.85);if(chance(0.4))SPOTS.catPerch.push({p:[x,yb+1.85,z],ry});}
  }
  SPOTS.rat.push([ax+tx*len/2+nx*0.4,az+tz*len/2+nz*0.4]);
  if(b.zone==='old'||b.zone==='down')SPOTS.pigeon.push([ax+tx*len/2+nx*3,az+tz*len/2+nz*3]);
}
function vine(x,y,z,len){const n=RI(3,6);for(let i=0;i<n;i++){const L=len*R(0.4,1.1),ox=R(-0.25,0.25),oz=R(-0.12,0.12);const col=new THREE.Color().setHSL(R(0.38,0.47),R(0.35,0.55),R(0.2,0.34));
  props.add(BOX,mat(x+ox,y-L/2,z+oz,0,R(0,3),0,0.05,L,0.012),col,1,(xx,yy)=>clamp((y-yy)/2.2,0,1.3));if(chance(0.4))glow.add(SPH0,mat(x+ox,y-L,z+oz,0,0,0,0.03,0.03,0.03),pick([0x9ffff0,0xfff0a0,0xffa0e0]),2.2,clamp(L/2.2,0,1.3));}}
function cone(x,y,z){props.add(CONEB,mat(x,y,z,0,0,0,0.18,0.7,0.18),0xff5a0a,1.1);props.add(CYL,mat(x,y+0.38,z,0,0,0,0.11,0.08,0.11),0xf0f0f0,1.3);props.add(BOXB,mat(x,y,z,0,0,0,0.38,0.04,0.38),0x222);addObb(x,z,0.14,0.14,0,y+0.7,y-1);}
function bicycle(x,y,z,ry,col){const c=col||pick([0x1d6fb5,0xb51d3a,0x2a2a2a,0xd8d8d8]);const ca=Math.cos(ry),sa=Math.sin(ry);const T=new THREE.TorusGeometry(0.3,0.022,4,12);
  for(const s of [-0.5,0.5])props.add(T,mat(x+sa*s,y+0.31,z+ca*s,0,ry+PI/2,0),0x111114);
  props.add(BOX,mat(x,y+0.55,z,0.3,ry,0,0.03,0.03,0.9),c);props.add(BOX,mat(x+sa*-0.12,y+0.5,z+ca*-0.12,-0.3,ry,0,0.03,0.45,0.03),c);props.add(BOX,mat(x+sa*-0.2,y+0.8,z+ca*-0.2,0,ry,0,0.1,0.04,0.2),0x111);props.add(BOX,mat(x+sa*0.42,y+0.85,z+ca*0.42,0,ry,0,0.5,0.03,0.03),0x333);}

// ---------------------------------------------------------------- street furniture per road
const PARKED=[];export {PARKED};
function decorateRoad(r){
  const P=(s,v)=>{const p=roadAt(r,s);return {x:p.x-p.tz*v,z:p.z+p.tx*v,tx:p.tx,tz:p.tz};};
  const half=r.w/2,sw=r.sw||0;const L=r.L;
  const zoneMid=zoneAt(...(()=>{const p=roadAt(r,L/2);return [p.x,p.z];})());
  const onWalk=(x,z)=>{const c=maskAt(x,z);return c===M.WALK||c===M.PARK||c===M.RES;};
  if(r.kind==='path'){
    // park lamps
    for(let s=5;s<L;s+=R(18,26)){const q=P(s,half+0.7);if(maskAt(q.x,q.z)===M.WATER)continue;const y=heightAt(q.x,q.z);props.add(CYLB,mat(q.x,y,q.z,0,0,0,0.06,3.2,0.06),0x1a1a20);glow.add(SPH,mat(q.x,y+3.35,q.z,0,0,0,0.22,0.22,0.22),0xffe0b0,2);addLight(q.x,y+3.2,q.z,0xffd8a0,8,11);addHalo(q.x,y+3.35,q.z,2,'#ffd8a0',0.35);}
    if(r.footbridge){buildDeck(r);}
    if(r.stairs){for(let s=0;s<L;s+=0.8){const q=P(s,0);const y=heightAt(q.x,q.z);props.add(BOXB,mat(q.x,y-0.3,q.z,0,Math.atan2(q.tx,q.tz),0,r.w,0.35,0.8),0x8a8680);}}
    return;
  }
  if(r.kind==='runway'){for(let s=0;s<L;s+=30){for(const v of [-half,half]){const q=P(s,v);glow.add(SPH0,mat(q.x,0.1,q.z,0,0,0,0.25,0.25,0.25),r.w>30?0xffffff:0x3a6aff,3);addHalo(q.x,0.2,q.z,3,r.w>30?'#ffffff':'#3a6aff',0.5);}if(r.w>30){const q=P(s,0);paint.add(BOXB,mat(q.x,0.01,q.z,0,Math.atan2(q.tx,q.tz),0,1,0.02,14),0xd8d8d8,0.9);}}return;}
  if(r.kind==='trench'||r.kind==='hwy'){for(let s=10;s<L;s+=40){for(const v of [-half-1,half+1]){const q=P(s,v);const y=r.kind==='trench'?0:0;props.add(CYLB,mat(q.x,y,q.z,0,0,0,0.12,12,0.12),0x3a3a40);const ix=q.x+(v>0?-1:1)*(-q.tz)*2.5,iz=q.z+(v>0?-1:1)*q.tx*2.5;glow.add(BOXB,mat(ix,y+11.8,iz,0,0,0,0.6,0.15,0.6),0xffa040,2);addLight(ix,r.kind==='trench'?-2:11,iz,0xffa040,14,20);addHalo(ix,y+11.8,iz,4,'#ffa040',0.35);}}
    for(let s=0;s<L;s+=9){for(const v of [-half/3,half/3]){const q=P(s,v);paint.add(BOXB,mat(q.x,(r.kind==='trench'?-7.18:0.01),q.z,0,Math.atan2(q.tx,q.tz),0,0.15,0.02,3),0xd8d8d8,0.9);}}return;}
  buildDeck(r);
  // lane paint
  if(r.kind==='blvd'||r.kind==='street'){for(let s=0;s<L;s+=6){const q=P(s,0);if(maskAt(q.x,q.z)!==M.ROAD)continue;const ry=Math.atan2(q.tx,q.tz);if(r.kind==='blvd'){if(r.median){props.add(BOXB,mat(q.x,0,q.z,0,ry,0,2.5,0.18,6.02),0x3a3a40);if(s%24<6)plantTree(q.x,q.z,'street');}else for(const v of [-0.12,0.12]){const q2=P(s,v);paint.add(BOXB,mat(q2.x,0.01,q2.z,0,ry,0,0.12,0.02,6),0xd8b020,0.9);}for(const v of [-half/2,half/2]){const q2=P(s,v);paint.add(BOXB,mat(q2.x,0.01,q2.z,0,ry,0,0.12,0.02,3),0xd8d8d8,0.8);}}else{paint.add(BOXB,mat(q.x,0.01,q.z,0,ry,0,0.12,0.02,3),0xd8d8d8,0.8);}
    if(r.bike){const q2=P(s,half-1);paint.add(BOXB,mat(q2.x,0.012,q2.z,0,ry,0,1.4,0.02,6.02),0x1f8a4a,0.7);}}}
  // street lamps
  const zl=zoneMid;let side=1;
  for(let s=R(5,12);s<L;s+=R(22,30)){side=-side;const q=P(s,side*(half+0.6));if(!onWalk(q.x,q.z))continue;const y=heightAt(q.x,q.z);const ry=Math.atan2(q.tx,q.tz);
    if(zl==='old'||r.kind==='old'){props.add(CYLB,mat(q.x,y,q.z,0,0,0,0.09,3.6,0.09),0x111114);props.add(CYLB,mat(q.x,y,q.z,0,0,0,0.18,0.5,0.18),0x111114);glow.add(BOXB,mat(q.x,y+3.6,q.z,0,PI/4,0,0.36,0.5,0.36),0xffb060,1.8);props.add(CONE4B,mat(q.x,y+4.1,q.z,0,PI/4,0,0.55,0.3,0.55),0x111114);addLight(q.x,y+3.8,q.z,0xffa050,12,13);addHalo(q.x,y+3.85,q.z,2.6,'#ffb060',0.35);addStreak(q.x,q.z,0.5,4,0xffa050,0.3,-1,y+0.02);}
    else if(zl==='down'||zl==='multi'){props.add(CYLB,mat(q.x,y,q.z,0,0,0,0.1,8,0.1),0x2a2c32);const ox=q.tz*side*1.5,oz=-q.tx*side*1.5;props.add(BOXB,mat(q.x+ox/2,y+7.9,q.z+oz/2,0,ry,0,0.12,0.12,0.12),0x2a2c32);glow.add(BOXB,mat(q.x+ox,y+7.8,q.z+oz,0,ry,0,0.5,0.06,1.2),0xdff0ff,2.3);addLight(q.x+ox,y+7.4,q.z+oz,0xcfe4ff,18,17);addHalo(q.x+ox,y+7.8,q.z+oz,3,'#dff0ff',0.3);addStreak(q.x+ox,q.z+oz,0.7,6,0xbfe0ff,0.3,-1,y+0.02);
      const lc=new THREE.Color(0xcfe4ff);beams.add(new THREE.CylinderGeometry(0.2,2.4,7.6,10,1,true),mat(q.x+ox,y+3.9,q.z+oz),(xx,yy)=>lc.clone().multiplyScalar(0.03*clamp((yy-y)/7.6,0,1)+0.003));}
    else{props.add(CYLB,mat(q.x,y,q.z,0,0,0,0.09,6.5,0.09),0x4a4a4c);const ox=q.tz*side*1.2,oz=-q.tx*side*1.2;props.add(BOXB,mat(q.x+ox/2,y+6.4,q.z+oz/2,0,ry,0,0.08,0.08,0.08),0x4a4a4c);glow.add(BOXB,mat(q.x+ox,y+6.3,q.z+oz,0,ry,0,0.35,0.1,0.6),0xffb070,2.2);addLight(q.x+ox,y+6,q.z+oz,0xffa860,13,14);addHalo(q.x+ox,y+6.3,q.z+oz,2.4,'#ffb070',0.3);addStreak(q.x+ox,q.z+oz,0.6,5,0xffa860,0.3,-1,y+0.02);}
    addObb(q.x,q.z,0.12,0.12,0,y+8,y-1);}
  // street trees
  if(['plat','res','east','village','old'].includes(zl)||r.kind==='blvd'){const sp=zl==='plat'||zl==='res'?R(8,11):R(12,18);for(let s=R(3,8);s<L;s+=sp){for(const v of [-(half+1.4),half+1.4]){const q=P(s+R(-1,1),v);if(!onWalk(q.x,q.z)||chance(0.25))continue;plantTree(q.x,q.z,'street');}}}
  // parked cars
  if(['plat','res','east','old','canal','multi'].includes(zl)&&(r.kind==='street'||r.kind==='old')&&r.w>=8){for(let s=R(4,8);s<L;s+=R(5.5,9)){for(const v of [-(half-1.2),half-1.2]){if(chance(0.4))continue;const q=P(s,v);if(maskAt(q.x,q.z)!==M.ROAD)continue;PARKED.push({x:q.x,z:q.z,ry:Math.atan2(q.tx,q.tz)+(v>0?PI:0)});addObb(q.x,q.z,0.95,2.2,Math.atan2(q.tx,q.tz),1.4,-1);}}}
  // puddles
  for(let k=0;k<L/14;k++){const q=P(R(0,L),R(-half,half+sw));const c=maskAt(q.x,q.z);if(c!==M.ROAD&&c!==M.WALK)continue;const cg=new THREE.CircleGeometry(1,10);const pa=cg.attributes.position;for(let i=1;i<pa.count;i++){const f=R(0.7,1.2);pa.setXY(i,pa.getX(i)*f,pa.getY(i)*f);}puddleB.add(cg,mat(q.x,heightAt(q.x,q.z)+0.012,q.z,-PI/2,R(0,6),0,R(0.3,1.1),R(0.25,0.7),1));}
  // manholes & steam
  if(r.kind!=='alley'&&r.kind!=='ped')for(let s=R(8,20);s<L;s+=R(25,45)){const q=P(s,R(-1,1));if(maskAt(q.x,q.z)!==M.ROAD)continue;props.add(CYL,mat(q.x,0.005,q.z,0,0,0,0.45,0.01,0.45),0x1f2024);props.add(CYL,mat(q.x,0.008,q.z,0,0,0,0.35,0.01,0.35),0x2c2d33);if(chance(zl==='down'||zl==='old'||zl==='china'?0.45:0.2))SPOTS.steam.push([q.x,0.05,q.z,1]);}
  // chalk on sidewalks (Plateau is covered, other zones sprinkled)
  const chalkP=zl==='plat'?1/5:zl==='east'||zl==='village'?1/25:zl==='res'?1/30:r.kind==='ped'?1/15:0;
  if(chalkP)for(let k=0;k<L*chalkP;k++){const onRoad=r.kind==='alley'||chance(0.15);const v=onRoad?R(-half+0.8,half-0.8):(chance(0.5)?1:-1)*(half+R(0.6,sw-0.6));const q=P(R(0,L),v);const c=maskAt(q.x,q.z);if(c!==M.WALK&&c!==M.ROAD)continue;const slot=pick(ARTS.chalk);const sz=R(1.6,3.2);artPlane(slot,q.x,heightAt(q.x,q.z)+0.022,q.z,Math.atan2(q.tx,q.tz)+R(-0.4,0.4)+(chance(0.5)?PI:0),sz,sz,chalkB,-PI/2,0xffffff,false);}
  // lantern strings across (chinatown dense, plateau alleys string lights, old port sparse)
  const strP=r.china?6:(r.kind==='alley'&&zl==='plat')?12:r.kind==='old'&&r.w<12?28:zl==='china'?14:0;
  if(strP)for(let s=R(3,strP);s<L-2;s+=R(strP*0.8,strP*1.3)){const a=P(s,-(half+sw-0.3)),bq=P(s+R(-1,1),half+sw-0.3);const y=r.china?R(5,6.5):R(4.2,5.5);const ya=heightAt(a.x,a.z)+y,ybb=heightAt(bq.x,bq.z)+y;catenary(a.x,ya,a.z,bq.x,ybb,bq.z,0.6,8);
    const cols=r.china||zl==='china'?[0xff2a1a,0xff4a1a]:zl==='plat'?[0xffd9a0,0xffb0d0,0xa0e0ff]:[0xfff0d0];const n=Math.floor((r.w+sw*2)/0.9);
    for(let k=1;k<n;k++){const t=k/n;const [lx,ly,lz]=catPoint(a.x,ya,a.z,bq.x,ybb,bq.z,0.6,t);const c=cols[k%cols.length];if(r.china||zl==='china')glow.add(SPH,mat(lx,ly-0.25,lz,0,0,0,0.16,0.22,0.16),c,1.8,0.8);else glow.add(SPH0,mat(lx,ly-0.1,lz,0,0,0,0.06,0.06,0.06),c,2.4,0.8);if(k%2===0)addHalo(lx,ly-0.2,lz,r.china?1:0.6,c,0.25);}
    const m=catPoint(a.x,ya,a.z,bq.x,ybb,bq.z,0.6,0.5);addLight(m[0],m[1]-0.5,m[2],cols[0],8,10);addStreak(m[0],m[2],0.6,3,cols[0],0.3);}
  // village pink balls canopy (Aires Libres)
  if(r.village){for(let s=0;s<L;s+=1.8){const a=P(s,-half-1),bq=P(s,half+1);const t=s/L;const hue=(t*1.0)%1;for(let k=0;k<11;k++){const u=(k+0.5)/11;const x=lerp(a.x,bq.x,u),z=lerp(a.z,bq.z,u);const y=5.2+Math.sin(u*PI)*0.8+Math.sin(s*0.7+k)*0.25;const c=new THREE.Color().setHSL(k%3===0?hue:0.92+R(-0.03,0.03),0.8,R(0.55,0.72));glow.add(SPH0,mat(x,y,z,0,0,0,0.22,0.22,0.22),c,1.25,0.5);}if(s%9<1.8)addLight(P(s,0).x,4.5,P(s,0).z,0xff7ac8,7,10);}
    for(let s=10;s<L;s+=60){const q=P(s,0);for(let k=0;k<6;k++){paint.add(BOXB,mat(q.x+q.tx*(k-2.5)*0.8,0.012,q.z+q.tz*(k-2.5)*0.8,0,Math.atan2(q.tx,q.tz),0,r.w,0.02,0.8),['#e8202a','#ff8a1a','#ffd21a','#1fb04a','#1f5fe0','#8a2ae0'][k],0.9);}}}
  // poles & wires (alleys + residential)
  if(r.kind==='alley'||((zl==='res'||zl==='east'||zl==='plat')&&r.kind==='street'&&chance(0.4))){let prev=null;for(let s=R(4,10);s<L;s+=R(26,36)){const q=P(s,(r.kind==='alley'?half+0.4:half+sw-0.4));if(!onWalk(q.x,q.z)&&r.kind!=='alley'){prev=null;continue;}props.add(CYLB,mat(q.x,0,q.z,0,0,0,0.14,9,0.14),0x5a4a3a);props.add(BOX,mat(q.x,8.4,q.z,0,Math.atan2(q.tx,q.tz)+PI/2,0,1.6,0.08,0.08),0x333);if(chance(0.4))props.add(CYL,mat(q.x+0.3,7.5,q.z,0,0,0,0.25,0.7,0.25),0x4a4e56);addObb(q.x,q.z,0.15,0.15,0,9,-1);
    const tops=[-0.7,0.7].map(o=>[q.x-q.tz*o,8.45,q.z+q.tx*o]);if(prev){for(let k=0;k<2;k++)catenary(...prev[k],...tops[k],0.5,8);const cp=catPoint(...prev[0],...tops[0],0.5,0.5);SPOTS.roofPerch.push([cp[0],cp[1]+0.05,cp[2]]);}prev=tops;}}
  // BIXI stations & bus shelters & cones clusters
  if((zl==='down'||zl==='plat'||zl==='old'||zl==='village')&&r.kind!=='alley')for(let s=R(60,200);s<L;s+=R(250,420)){const q=P(s,half+sw-0.9);if(!onWalk(q.x,q.z))continue;const ry=Math.atan2(q.tx,q.tz);
    for(let k=0;k<7;k++){const bx=q.x+q.tx*(k-3)*0.75,bz=q.z+q.tz*(k-3)*0.75;props.add(BOXB,mat(bx,0,bz,0,ry,0,0.12,0.8,0.12),0x2a2a30);bicycle(bx-q.tz*0.5,0,bz+q.tx*0.5,ry+PI/2,0xd8202a);}
    props.add(BOXB,mat(q.x+q.tx*3.2,0,q.z+q.tz*3.2,0,ry,0,0.5,1.6,0.35),0x2a2a30);glow.add(BOXB,mat(q.x+q.tx*3.2-q.tz*0.18,1.1,q.z+q.tz*3.2+q.tx*0.18,0,ry,0,0.36,0.35,0.02),0xff3a3a,1.8);addObb(q.x,q.z,0.6,2.7,ry,0.9,-1);}
  if(r.kind==='blvd'&&zl==='down')for(let s=R(80,200);s<L;s+=R(220,320)){const q=P(s,half+sw-0.8);if(!onWalk(q.x,q.z))continue;{const c0=P(s,0),dl=Math.hypot(q.x-c0.x,q.z-c0.z)||1,ux=(q.x-c0.x)/dl,uz=(q.z-c0.z)/dl;let med=false;for(let t=0.5;t<=10;t+=0.5){const m=maskAt(q.x+ux*t,q.z+uz*t);if(m===M.BLD||m===M.WATER||m===M.FREE)break;if(m===M.ROAD){med=true;break;}}if(med)continue;}/* (a shelter never on a median: roadway again just beyond it) */const ry=Math.atan2(q.tx,q.tz);B(q.x,0,q.z,3,0.08,1.4,0x2a2c32,ry);B(q.x,2.4,q.z,3.2,0.08,1.6,0x2a2c32,ry);for(const s2 of [-1.45,1.45])B(q.x+q.tx*s2,0,q.z+q.tz*s2,0.08,2.4,0.08,0x2a2c32);glow.add(BOXB,mat(q.x-q.tz*0.65,0.4,q.z+q.tx*0.65,0,ry+PI/2,0,1.3,1.8,0.04),0xbfe8ff,1.3);addLight(q.x,1.8,q.z,0xbfe8ff,6,6);SPOTS.idle.push([q.x+q.tz*1,q.z-q.tx*1]);}
  if(chance(Math.min(0.9,L/500)))for(let c=0;c<Math.ceil(L/600);c++){const s0=R(10,L-20);for(let k=0;k<RI(5,12);k++){const q=P(s0+k*1.3,R(-half+0.8,half-0.8)*0.3+(half-1.5));if(maskAt(q.x,q.z)!==M.ROAD&&maskAt(q.x,q.z)!==M.WALK)continue;cone(q.x,heightAt(q.x,q.z),q.z);}const q=P(s0-2,half-1.2);B(q.x,0,q.z,1.6,1.0,0.12,0xff6a0a,Math.atan2(q.tx,q.tz)+PI/2);for(let k=0;k<4;k++)props.add(BOXB,mat(q.x,0.2+k*0.2,q.z,0,Math.atan2(q.tx,q.tz)+PI/2,0,1.62,0.08,0.14),k%2?0xffffff:0xff6a0a,1.2);glow.add(SPH0,mat(q.x,1.1,q.z,0,0,0,0.08,0.08,0.08),0xffa020,3);addHalo(q.x,1.1,q.z,1,'#ffa020',0.6,-1,1);}
  // pigeons / people spots
  if(zl==='old'||zl==='down'||zl==='village')for(let k=0;k<L/150;k++){const q=P(R(0,L),R(-half*0.6,half*0.6));SPOTS.pigeon.push([q.x,q.z]);}
}
function buildDeck(r){
  // bridge decks over canal / trench / water wherever road cells were marked BRIDGE
  let run=null;const runs=[];
  for(let s=0;s<=r.L;s+=0.5){const p=roadAt(r,s);const k=mi(p.x,p.z);const isB=k>=0&&MASK[k]===M.BRIDGE;if(isB&&!run)run={s0:s};if(!isB&&run){run.s1=s;runs.push(run);run=null;}}
  if(run){run.s1=r.L;runs.push(run);}
  for(const q of runs){const s0=q.s0-2,s1=q.s1+2,len=s1-s0;if(len<3)continue;const a=roadAt(r,s0),b=roadAt(r,s1);const cx=(a.x+b.x)/2,cz=(a.z+b.z)/2,ry=Math.atan2(b.x-a.x,b.z-a.z);const w=r.w+(r.sw||0)*2+0.6;
    props.add(BOXB,mat(cx,-0.6,cz,0,ry,0,w,0.68,len),0x4a4a50);addObb(cx,cz,w/2,len/2,ry,0.08,-0.8);
    for(const s of [-1,1]){const ox=Math.cos(ry)*s*(w/2-0.1),oz=-Math.sin(ry)*s*(w/2-0.1);props.add(BOXB,mat(cx+ox,0.08,cz+oz,0,ry,0,0.25,1.0,len),0x2a2c32);addObb(cx+ox,cz+oz,0.15,len/2,ry,1.2,-1);
      for(let t=-len/2+2;t<len/2;t+=8){const px=cx+ox+Math.sin(ry)*t,pz=cz+oz+Math.cos(ry)*t;glow.add(SPH0,mat(px,1.25,pz,0,0,0,0.1,0.1,0.1),0xffd090,2.5);addHalo(px,1.25,pz,1.2,'#ffd090',0.4);addStreak(px,pz,0.4,6,0xffd090,0.35,-1,SUB[mi(px,pz)]===M.TRENCH?-7.1:-0.98);}}
    if(len>20)addLight(cx,3,cz,0xffd090,10,16);}
}
// crosswalks
function paintIntersections(){
  const segs=[];for(const r of ROADS){if(!['blvd','street','old','ped'].includes(r.kind))continue;for(const g of r.seg)segs.push({r,g});}
  for(let i=0;i<segs.length;i++)for(let j=i+1;j<segs.length;j++){const A=segs[i],Bq=segs[j];if(A.r===Bq.r)continue;const a=A.g,b=Bq.g;
    const d=a.tx*b.tz-a.tz*b.tx;if(Math.abs(d)<0.3)continue;const ex=b.ax-a.ax,ez=b.az-a.az;const t=(ex*b.tz-ez*b.tx)/d,u=(ex*a.tz-ez*a.tx)/d;if(t<0||t>a.l||u<0||u>b.l)continue;
    const ix=a.ax+a.tx*t,iz=a.az+a.tz*t;
    for(const [g,other] of [[a,Bq.r],[b,A.r]]){const rr=g===a?A.r:Bq.r;if(rr.kind==='ped')continue;for(const sd of [-1,1]){const off=other.w/2+2.2;const cx=ix+g.tx*off*sd,cz=iz+g.tz*off*sd;if(maskAt(cx,cz)!==M.ROAD)continue;const ry=Math.atan2(g.tx,g.tz);
      for(let v=-rr.w/2+0.5;v<rr.w/2-0.3;v+=1.0){paint.add(BOXB,mat(cx-g.tz*v,0.011,cz+g.tx*v,0,ry,0,0.5,0.02,3),0xd8d8d8,0.85);}
      // traffic light at big crossings
      if(rr.w>=14&&other.w>=14&&chance(0.5)){const lx=cx-g.tz*(rr.w/2+1)*sd,lz=cz+g.tx*(rr.w/2+1)*sd;if(maskAt(lx,lz)===M.WALK){props.add(CYLB,mat(lx,0,lz,0,0,0,0.08,4,0.08),0x2a2c32);props.add(BOXB,mat(lx,3.4,lz,0,ry,0,0.35,0.9,0.35),0x15151a);TRAFFIC.push({x:lx,z:lz,ry,ns:Math.abs(g.tz)>0.5});}}}}
  }
}
export const TRAFFIC=[];

// ---------------------------------------------------------------- trees (instanced later by actors/main)
function plantTree(x,z,type){const y=heightAt(x,z);if(type==='street'){TREES.push({x,y,z,h:R(4,6.5),r:R(1.6,2.4),t:0,c:new THREE.Color().setHSL(R(0.25,0.36),R(0.35,0.55),R(0.14,0.22))});addObb(x,z,0.18,0.18,0,y+3,y-1);}}
function plantTrees(){
  const occ=new Set();const key=(x,z)=>Math.floor(x/5)*100000+Math.floor(z/5);
  const tryTree=(x,z,dense)=>{const c=maskAt(x,z);if(c!==M.PARK&&!(c===M.RES&&z>690)&&c!==M.AIR)return;if(c===M.AIR&&(Math.abs(x+1210)<60||Math.abs(x+1125)<30))return;if(Math.hypot(x+440,z+380)<30||(Math.hypot(x+440,z+380)<110&&z>-395&&Math.abs(x+440)<(z+395)*0.9+20))return;if(Math.hypot(x+360,z+520)<14)return;const k=key(x,z);if(occ.has(k))return;occ.add(k);
    const y=terrainRaw(x,z);const pine=y>40?chance(0.5):chance(0.15);const autumn=chance(0.18);
    const col=autumn?new THREE.Color().setHSL(pick([0.02,0.06,0.1,0.13]),0.7,R(0.25,0.38)):new THREE.Color().setHSL(R(0.24,0.38),R(0.3,0.55),R(0.1,0.2));
    TREES.push({x,y,z,h:pine?R(7,13):R(5,10),r:pine?R(1.6,2.6):R(2.2,3.8),t:pine?1:0,c:col});addObb(x,z,0.25,0.25,0,y+4,y-1);};
  for(let i=0;i<26000;i++){const x=R(-990,-150),z=R(-800,-60);tryTree(x,z);}
  for(let i=0;i<2500;i++){tryTree(R(100,620),R(720,1000));tryTree(R(-500,-60),R(700,780));}
  for(let i=0;i<800;i++){tryTree(R(-512,-438),R(128,300));tryTree(R(-222,-146),R(290,333));tryTree(R(-215,-155),R(-420,-240));}
  for(let i=0;i<1200;i++)tryTree(R(860,1060),R(-620,-420));
  for(let i=0;i<500;i++){const x=R(-1400,-920);if(x>-1280&&x<-1060)continue;tryTree(x,R(-800,370));}
}

// ---------------------------------------------------------------- ground, water, walls
function buildGround(){
  // macro colour texture, 1 px per metre, straight from the mask
  const c=mkCanvas(GW,GH),g=c.getContext('2d'),img=g.createImageData(GW,GH),d=img.data;
  const COL={0:[28,28,34],1:[23,23,28],2:[46,46,54],3:[10,12,20],4:[22,36,26],5:[20,20,24],6:[30,30,34],7:[52,52,58],8:[22,32,26],9:[60,60,66]};
  const KC={3:[58,52,48],4:[52,52,60],5:[36,34,40],6:[62,56,48],7:[19,19,22],8:[14,14,18]};
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const k=j*GW+i,o=k*4;const m=MASK[k];let col=COL[m]||COL[0];if((m===M.ROAD||m===M.WALK)&&KC[KIND[k]])col=KC[KIND[k]];
    let n=((i*73856093^j*19349663)>>>0)%17-8;if(m===M.PARK){const x=X0+i,z=Z0+j;const h=terrainRaw(x,z);n+=Math.floor(h*0.08);}if(KIND[k]===3&&(i+j)%2===0)n-=4;
    d[o]=clamp(col[0]+n,0,255);d[o+1]=clamp(col[1]+n,0,255);d[o+2]=clamp(col[2]+n,0,255);d[o+3]=255;}
  g.putImageData(img,0,0);
  const tex=new THREE.CanvasTexture(c);tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.anisotropy=8;
  const det=toTex((()=>{const S=128,cc=mkCanvas(S,S),gg=cc.getContext('2d');gg.fillStyle='#b8b8b8';gg.fillRect(0,0,S,S);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=RI(150,215);gg.fillStyle=`rgb(${v},${v},${v})`;gg.fillRect(x*32+1,y*32+1,30,30);}noiseFill(gg,S,S,4000,0.25);return cc;})());
  const gm=new THREE.MeshPhongMaterial({map:tex,specular:0x4a5070,shininess:42});
  gm.onBeforeCompile=(sh)=>{sh.uniforms.detail={value:det};sh.vertexShader='varying vec2 vDUv;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDUv=position.xz*0.25;');
    sh.fragmentShader='uniform sampler2D detail;varying vec2 vDUv;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=texture2D(detail,vDUv).rgb*1.35;');};
  const CS=128;
  for(let cz=Z0;cz<Z1;cz+=CS)for(let cx=X0;cx<X1;cx+=CS){
    const x1=Math.min(cx+CS,X1),z1=Math.min(cz+CS,Z1);let feat=false,allWater=true;
    for(let z=cz;z<=z1&&!feat;z+=2)for(let x=cx;x<=x1;x+=2){const m=maskAt(x+0.5,z+0.5);if(m!==M.WATER)allWater=false;if(m===M.WATER||m===M.TRENCH||m===M.BRIDGE||terrainRaw(x,z)>0.02){feat=true;}}
    const step=feat&&!allWater?2:(x1-cx);const nx=Math.round((x1-cx)/step),nz=Math.round((z1-cz)/step);
    const pos=new Float32Array((nx+1)*(nz+1)*3),uv=new Float32Array((nx+1)*(nz+1)*2),idx=[];
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=cx+i*step,z=cz+j*step,v=j*(nx+1)+i;let h;
      if(allWater)h=-3;else if(!feat)h=0;else{const m=maskAt(clamp(x,X0,X1-1),clamp(z,Z0,Z1-1));const sub=SUB[mi(clamp(x,X0,X1-1),clamp(z,Z0,Z1-1))];h=m===M.WATER||(m===M.BRIDGE&&sub===M.WATER)?-3:(m===M.TRENCH||(m===M.BRIDGE&&sub===M.TRENCH))?-7.2:terrainRaw(x,z);}
      pos[v*3]=x;pos[v*3+1]=h;pos[v*3+2]=z;uv[v*2]=(x-X0)/MW;uv[v*2+1]=1-(z-Z0)/MH;}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c2=a+nx+1,d2=c2+1;idx.push(a,c2,b,b,c2,d2);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,gm);mesh.matrixAutoUpdate=false;scene.add(mesh);
  }
  // outer land (beyond map, under fog)
  const outer=new THREE.MeshLambertMaterial({color:0x121218});
  for(const [x,z,w,h] of [[X0-3000,Z0-3000,MW+6000,3000],[X0-3000,Z0,3000,MH],[X1,Z0,3000,MH]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),outer);m.rotation.x=-PI/2;m.position.set(x+w/2,-0.05,z+h/2);scene.add(m);}
  // far south shore silhouettes
  for(let i=0;i<60;i++){const x=R(-1400,1600),z=R(1150,1500),w=R(20,80),h=R(8,60);farProps.add(BOXB,mat(x,-1,z,0,0,0,w,h,R(20,60)),0x14141c);if(chance(0.5))farGlow.add(SPH0,mat(x,h,z,0,0,0,0.8,0.8,0.8),0xff2030,3);}
}
export const WATER={};
function buildWater(){
  const nm=(()=>{const S=128,c=mkCanvas(S,S),g=c.getContext('2d'),img=g.createImageData(S,S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const o=(y*S+x)*4;const a=Math.sin(x*0.3+Math.sin(y*0.2)*2)*0.5+Math.sin(y*0.45+x*0.1)*0.5;img.data[o]=128+a*50;img.data[o+1]=128+Math.cos(y*0.35+x*0.2)*50;img.data[o+2]=255;img.data[o+3]=255;}g.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;})();
  nm.repeat.set(400,400);
  const m=new THREE.MeshPhongMaterial({color:0x070a14,specular:0x8090c0,shininess:90,normalMap:nm,normalScale:new THREE.Vector2(0.35,0.35)});
  const w=new THREE.Mesh(new THREE.PlaneGeometry(8000,8000),m);w.rotation.x=-PI/2;w.position.set(0,-1,2500);scene.add(w);WATER.tex=nm;
}
function buildWalls(){
  const isW=(i,j)=>{if(i<0||j<0||i>=GW||j>=GH)return false;const k=j*GW+i;return MASK[k]===M.WATER||(MASK[k]===M.BRIDGE&&SUB[k]===M.WATER);};
  const isT=(i,j)=>{if(i<0||j<0||i>=GW||j>=GH)return false;const k=j*GW+i;return MASK[k]===M.TRENCH||(MASK[k]===M.BRIDGE&&SUB[k]===M.TRENCH);};
  for(const [test,ybot,ytop,col,rail] of [[isW,-3.2,0.35,0x4a4640,true],[isT,-7.4,0.9,0x5a5a60,false]]){
    // vertical boundaries (between i and i+1), runs along j
    for(let i=0;i<GW-1;i++){let j0=-1,side=0;for(let j=0;j<=GH;j++){const a=j<GH&&test(i,j),b=j<GH&&test(i+1,j);const s=a!==b?(a?1:-1):0;if(s!==side){if(side!==0&&j-j0>0){const x=X0+i+1,z0=Z0+j0,z1=Z0+j;props.add(BOXB,mat(x,ybot,(z0+z1)/2,0,0,0,0.6,ytop-ybot,z1-z0),col);if(rail&&z1-z0>2&&terrainRaw(x,(z0+z1)/2)<0.5)railing(x-side*0.3,(z0+z1)/2,z1-z0,0);}j0=j;side=s;}}}
    for(let j=0;j<GH-1;j++){let i0=-1,side=0;for(let i=0;i<=GW;i++){const a=i<GW&&test(i,j),b=i<GW&&test(i,j+1);const s=a!==b?(a?1:-1):0;if(s!==side){if(side!==0&&i-i0>0){const z=Z0+j+1,x0=X0+i0,x1=X0+i;props.add(BOXB,mat((x0+x1)/2,ybot,z,0,0,0,x1-x0,ytop-ybot,0.6),col);if(rail&&x1-x0>2&&terrainRaw((x0+x1)/2,z)<0.5)railing((x0+x1)/2,z-side*0.3,x1-x0,PI/2);}i0=i;side=s;}}}
  }
}
function railing(x,z,len,ry){props.add(BOXB,mat(x,1.05,z,0,ry,0,0.06,0.06,len),0x1a1a1f);for(let t=-len/2;t<len/2;t+=2.5){const px=x+Math.sin(ry)*t,pz=z+Math.cos(ry)*t;props.add(BOXB,mat(px,0.35,pz,0,0,0,0.06,0.72,0.06),0x1a1a1f);}
  if(len>30)for(let t=-len/2+10;t<len/2;t+=30){const px=x+Math.sin(ry)*t,pz=z+Math.cos(ry)*t;SPOTS.gull.push([px,1.15,pz]);}}

// ---------------------------------------------------------------- landmarks
function defineLandmarks(lm){
  const y0=(x,z)=>terrainRaw(x,z);
  // ===== Old Montréal
  lm('Basilique Notre-Dame',-80,-30,448,492,()=>{
    const x0=-80,x1=-30,z0=448,z1=492,cx=(x0+x1)/2,sc=0x5a5e6c;
    B(cx,0,(z0+z1)/2+6,x1-x0,34,z1-z0-12,sc);props.add(HIPB,mat(cx,34,(z0+z1)/2+6,0,0,0,x1-x0,10,z1-z0-12),0x2e5a52);
    B(cx,0,z0+6,x1-x0,40,12,sc);
    for(const tx of [x0+6,x1-6]){B(tx,0,z0+6,12,62,12,sc);props.add(CONE4B,mat(tx,62,z0+6,0,0,0,11,4,11),0x4a4e5a);for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])props.add(CONEB,mat(tx+a*5,62,z0+6+b*5,0,0,0,0.8,5,0.8),0x4a4e5a);
      for(let yy=20;yy<58;yy+=12)glow.add(BOXB,mat(tx,yy,z0-0.05,0,0,0,2.6,7,0.1),0x3a6aff,1.4);addHalo(tx,50,z0-2,16,'#4a7aff',0.14);}
    for(let k=0;k<3;k++){const px=cx+(k-1)*9;glow.add(BOXB,mat(px,0,z0-0.05,0,0,0,4.5,9,0.1),0x2a4aff,1.6);B(px,9,z0-0.4,5.4,1,0.8,0x4a4e5a);}
    glow.add(CYL,mat(cx,30,z0-0.1,PI/2,0,0,5,0.1,5),0x5a4aff,1.5);for(let k=0;k<6;k++)glow.add(BOXB,mat(x0,12+k*3.5,z0+14+k*5,0,0,0,0.1,6,2.4),0x3a5aff,1.1);
    for(const sx of [x0+3,x1-3]){beams.add(new THREE.CylinderGeometry(4,0.6,50,10,1,true),mat(sx,25,z0-8),(xx,yy)=>new THREE.Color(0.02,0.04,0.12).multiplyScalar(clamp(1-yy/50,0,1)));addLight(sx,6,z0-6,0x4a6aff,40,40);}
    addCol(x0,z0,x1,z1,70);});
  lm('Place d\'Armes',-90,-20,407,432,()=>{B(-55,0,419,4,2.5,4,0x4a4a50);B(-55,2.5,419,2,2,2,0x5a5a60);B(-55,4.5,419,1.2,3,1.2,0x2a4a3a);addCol(-57,417,-53,421,5);for(const [x,z] of [[-80,412],[-30,412],[-80,428],[-30,428]])plantTree(x,z,'street');SPOTS.pigeon.push([-55,425],[-70,420],[-40,415]);});
  lm('Place Jacques-Cartier',130,170,437,532,()=>{CY(150,0,445,1.6,3,0x8a8680);CY(150,3,445,0.9,18,0x9a968e);B(150,21,445,1.4,2.5,1.4,0x6a6a60);addCol(148,443,152,447,22);for(let z=460;z<525;z+=12){const c=[0xff5a7a,0xffd23f,0xff8a3a,0xd060ff];for(const x of [133,167]){props.add(BOXB,mat(x,0,z,0,0,0,2,0.6,1.2),0x5a3a2a);for(let k=0;k<5;k++)props.add(SPH0,mat(x+R(-0.8,0.8),0.8,z+R(-0.4,0.4),0,0,0,0.25,0.25,0.25),pick(c),1.2);}}SPOTS.pigeon.push([150,480],[145,500],[155,470]);for(let z=450;z<530;z+=20){const x=pick([140,160]);SPOTS.idle.push([x,z]);}});
  lm('Marché Bonsecours',262,318,500,522,()=>{B(290,0,511,56,14,22,0x8a8680);props.add(HIPB,mat(290,14,511,0,0,0,56,3,22),0x3a4040);CY(290,17,511,5,4,0x8a8680);props.add(HEMI,mat(290,21,511,0,0,0,5.5,6,5.5),0xc8ccd4,1.1);CY(290,26.5,511,0.8,3,0xc8ccd4);for(let k=0;k<8;k++)glow.add(BOXB,mat(265+k*7,3,499.9,0,0,0,2.5,5,0.1),0xffc890,1.2);addLight(290,6,496,0xffc890,20,20);addHalo(290,24,511,10,'#e0e8ff',0.12);addCol(262,500,318,522,30);});
  lm('Tour de l\'Horloge',310,340,735,760,()=>{B(325,0,748,7,30,7,0x9a9488);props.add(CONE4B,mat(325,30,748,0,0,0,6,6,6),0x3a4a48);for(const [dx,dz,ry] of [[0,-3.55,PI],[0,3.55,0],[-3.55,0,-PI/2],[3.55,0,PI/2]]){glow.add(CYL,mat(325+dx,24,748+dz,PI/2,ry,0,2.2,0.1,2.2),0xfff4d8,1.5);props.add(BOX,mat(325+dx*1.02,24.4,748+dz*1.02,0,ry,0,0.12,1.6,0.05),0x111);}addHalo(325,24,748,8,'#fff4d8',0.3);addLight(325,20,744,0xfff4d8,20,24);addCol(321,744,329,752,31);});
  lm('La Grande Roue',120,170,610,690,(L)=>{ANIM.ferris=buildFerris(145,650);});
  lm('Centre des sciences',-60,-10,580,650,()=>{B(-35,0,615,44,12,64,0x2a3a4a);glow.add(BOXB,mat(-35,1,582.9,0,0,0,40,9,0.1),0x7ae0ff,0.9);props.add(BOXB,mat(-35,12,615,0,0,0.08,46,1,66),0x6a6e76);addCol(-57,583,-13,647,13);addLight(-35,6,578,0x7ae0ff,20,24);});
  lm('Paquebot de croisière',262,310,580,845,()=>{ANIM.ship=buildShip(286,712);},true);
  // Silo 5 & Farine Five Roses
  lm('Silo n° 5',-440,-310,530,600,()=>{
    const gc=0x7a766e;for(let i=0;i<9;i++)for(let j=0;j<3;j++)CY(-432+i*10,0,540+j*10,5,40,gc);
    B(-330,0,560,24,62,34,0x6e6a62);B(-330,62,560,14,10,20,0x5e5a52);glow.add(SPH0,mat(-330,73,560,0,0,0,0.6,0.6,0.6),0xff2020,3);addHalo(-330,73,560,10,'#ff2020',0.8,-1,1,true);
    B(-395,48,568,90,5,5,0x6a4a3a);for(let x=-430;x<-340;x+=15)B(x,40,568,0.8,8,0.8,0x3a3a3a);
    for(let k=0;k<30;k++){const x=R(-440,-320),y=R(4,58),z=529.9;glow.add(PLANE,mat(x,y,z,0,PI,0,1.4,1.8,1),pick([0x0a0a0a,0x0a0a0a,0x1a1a1a,0xffa050]),0.6);}
    for(let x=-440;x<-300;x+=3){props.add(BOXB,mat(x,0,526,0,0,0,0.06,2.4,0.06),0x5a5a5a);}props.add(BOXB,mat(-370,1.2,526,140,2.2,0.02),0x4a4a4a,0.4);
    for(let k=0;k<4;k++){const L=addLight(R(-430,-320),R(8,40),528,0xffb060,10,14,nextFlick(0.9));}
    addCol(-440,530,-310,600,80);});
  lm('Farine Five Roses',-560,-470,540,585,()=>{
    B(-515,0,562,90,32,45,0x5a4a44);B(-515,32,562,40,12,30,0x4a3e38);
    const word='FARINE FIVE ROSES';const lw=4.6,sp=0.6,tot=word.length*(lw+sp),x0=-515-tot/2;
    for(let x=x0;x<x0+tot;x+=4)for(let yy=44;yy<56;yy+=4){props.add(BOXB,mat(x,yy,547,0,0,0,0.3,4,0.3),0x3a3230);}props.add(BOXB,mat(-515,44,547,tot,0.3,0.3),0x3a3230);props.add(BOXB,mat(-515,56,547,tot,0.3,0.3),0x3a3230);
    const dead=[4,11,14];
    [...word].forEach((ch,i)=>{if(ch===' ')return;const x=x0+i*(lw+sp)+lw/2;const def=SIGNS.letters[ch];const fl=dead.includes(i)?15:(i%6===0?nextFlick(1):-1);const xn=-1030-x;signPlane(def,xn,50,546.6,PI,lw,lw*1.25,2.4,fl,farSign);signPlane(def,x,50,547.4,0,lw,lw*1.25,2.4,fl,farSign);addHalo(x,50,546,8,'#ff2020',0.22,fl,0,true);});
    addLight(-515,48,540,0xff3030,40,50);addStreak(-515,500,4,60,0xff2020,0.7,-1,-0.98);addStreak(-515,590,4,60,0xff2020,0.5,-1,-0.98);
    addCol(-560,540,-470,585,58);});
  // ===== Cité du Havre / islands
  lm('Habitat 67',-340,-170,705,775,()=>{buildHabitat(-255,740);});
  lm('Biosphère',290,370,820,900,()=>{ANIM.biosphere=buildBiosphere(330,860);});
  // ===== Downtown
  lm('Place Ville Marie',-340,-260,140,205,()=>{
    const cx=-300,cz=172,H=160;facadeBox('ribs',cx,0,cz,80,H,26,0,new THREE.Color(1,1,1));facadeBox('ribs',cx,0,cz,26,H,62,0,new THREE.Color(1,1,1));addCol(cx-40,cz-13,cx+40,cz+13,H+1);addCol(cx-13,cz-31,cx+13,cz+31,H+1);
    farProps.add(BOXB,mat(cx,H,cz,0,0,0,24,4,24),0x3a3c44);farGlow.add(CYLB,mat(cx,H+4,cz,0,0,0,1.5,3,1.5),0xffffff,3);addHalo(cx,H+6,cz,14,'#ffffff',0.5,-1,0,true);
    const bgeo=new THREE.CylinderGeometry(0.6,9,400,10,1,true).translate(0,200,0).rotateZ(PI/2);const cols=new Float32Array(bgeo.attributes.position.count*3);for(let i=0;i<bgeo.attributes.position.count;i++){const f=0.06*clamp(1-Math.abs(bgeo.attributes.position.getX(i))/400,0,1);cols.set([f,f,f*1.1],i*3);}bgeo.setAttribute('color',new THREE.BufferAttribute(cols,3));
    const beacon=new THREE.Group();beacon.position.set(cx,H+6,cz);for(let k=0;k<4;k++){const m=new THREE.Mesh(bgeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.rotation.y=k*PI/2;m.rotation.z=0.05;beacon.add(m);}scene.add(beacon);ANIM.pvm=beacon;
    for(let y=4;y<H;y+=24){}
  });
  lm('L\'Anneau (The Ring)',-330,-270,127,140,()=>{const rg=new THREE.TorusGeometry(15,0.9,10,48);props.add(rg,mat(-300,15.6,133.5),0xb8bcc4,1.1);glow.add(new THREE.TorusGeometry(14.1,0.15,6,64),mat(-300,15.6,133.5),0xdff4ff,2.2);addHalo(-300,15.6,133.5,30,'#bfe0ff',0.08);addLight(-300,3,133.5,0xdff4ff,16,24);for(const s of [-1,1])B(-300+s*5,0,133.5,0.6,1.6,0.6,0x8a8e96);addCol(-301,132,-299,135,1);},true);
  lm('1000 de La Gauchetière',-297,-243,236,290,()=>{const cx=-270,cz=263;facadeBox('office',cx,0,cz,54,120,54,0,new THREE.Color(1,0.98,0.92));facadeBox('glass2',cx,120,cz,44,40,44,0,new THREE.Color(1,1,1));facadeBox('office',cx,160,cz,34,20,34,0,new THREE.Color(1,0.98,0.92));
    farProps.add(CONE4B,mat(cx,180,cz,0,0,0,34,26,34),0x3a7a6a);farGlow.add(CONE4B,mat(cx,180.2,cz,0,0,0,33.5,25.6,33.5),0x4affb0,0.35);farGlow.add(CYLB,mat(cx,206,cz,0,0,0,0.3,8,0.3),0xff2030,3);addHalo(cx,210,cz,12,'#ff2030',0.8,-1,1,true);addHalo(cx,192,cz,40,'#4affb0',0.08,-1,0,true);addCol(cx-27,cz-27,cx+27,cz+27,200);});
  lm('Tour de la Bourse',-292,-248,335,378,()=>{facadeBox('glass2',-270,0,356,42,190,40,0,new THREE.Color(0.55,0.6,0.65));farGlow.add(BOXB,mat(-270,190,356,0,0,0,43,0.6,41),0xffffff,1.3);addHalo(-270,192,356,8,'#ff2030',0.8,-1,1,true);addCol(-291,336,-249,376,191);});
  lm('Victoria sur le Parc',-212,-160,336,390,()=>{const cx=-186,cz=362,H=196;facadeBox('glass',cx,0,cz,44,H,48,0,new THREE.Color(0.9,0.95,1.05));
    farGlow.add(BOXB,mat(cx,H,cz,0,0,0,44.4,0.8,48.4),0xff2a3a,1.4);
    // the iconic red V on all four faces near the crown
    for(const [dx,dz,ry,w] of [[0,-24.3,PI,44],[0,24.3,0,44],[-22.3,0,-PI/2,48],[22.3,0,PI/2,48]])signPlane(SIGNS.icon.redV,cx+dx,H-18,cz+dz,ry,w*0.8,30,2.8,-1,farSign);
    addHalo(cx,H-18,cz-26,50,'#ff1a2a',0.25,-1,0,true);addHalo(cx,H-18,cz+26,50,'#ff1a2a',0.25,-1,0,true);addHalo(cx,H+3,cz,10,'#ff2030',0.8,-1,1,true);addCol(cx-22,cz-24,cx+22,cz+24,H+1);
    // Guimard metro entrance in square Victoria
    guimard(-180,318);});
  lm('1250 René-Lévesque',-421,-379,241,284,()=>{const cx=-400,cz=262;facadeBox('glass2',cx,0,cz,42,170,42,0,new THREE.Color(0.9,0.95,1));facadeBox('office',cx,170,cz,32,14,32,0,new THREE.Color(1,1,1));for(let k=-3;k<=3;k++)farGlow.add(BOXB,mat(cx+k*4,184,cz,0,0,0,0.6,14,33),0xfff2c0,1.6);addHalo(cx,195,cz,30,'#fff2c0',0.12,-1,0,true);addCol(cx-21,cz-21,cx+21,cz+21,200);});
  lm('Tour CIBC',-420,-380,55,110,()=>{facadeBox('glass2',-400,0,82,40,187,50,0,new THREE.Color(0.6,0.7,0.75));farProps.add(BOXB,mat(-400,187,82,0,0,0,30,6,30),0x2a2c34);farGlow.add(BOXB,mat(-400,193,82,0,0,0,2,20,2),0xffffff,2);addHalo(-400,212,82,10,'#ff2030',0.8,-1,1,true);addCol(-420,57,-380,107,194);});
  lm('Maison Manuvie',-510,-440,55,110,()=>{facadeBox('glass',-475,0,82,50,146,48,0,new THREE.Color(0.85,1,0.9));farGlow.add(CONE4B,mat(-475,146,82,0,0,0,50,14,48),0x3aff8a,0.5);farProps.add(CONE4B,mat(-475,145.8,82,0,0,0,49,13.6,47),0x1a3a2a);addHalo(-475,152,82,36,'#3aff8a',0.12,-1,0,true);addCol(-500,58,-450,106,160);});
  lm('Tour Torsade',-362,-316,-25,30,()=>{const cx=-339,cz=3;for(let k=0;k<24;k++){const y=k*7.2;facadeBox('glass',cx,y,cz,34-k*0.35,7.2,34-k*0.35,k*0.065,new THREE.Color(0.9,0.95,1.1));farGlow.add(BOXB,mat(cx,y+7,cz,0,k*0.065,0,34.2-k*0.35,0.35,34.2-k*0.35),0x7dffea,1.3);}addHalo(cx,176,cz,10,'#ff2030',0.8,-1,1,true);addCol(cx-17,cz-17,cx+17,cz+17,175);});
  lm('Tour Anneau',-285,-240,-25,30,()=>{const cx=-262,cz=3;facadeBox('glass2',cx,0,cz,40,160,44,0,new THREE.Color(1,1,1));farGlow.add(TORUS,mat(cx,168,cz,PI/2,0,0,36,36,70),0xff40a0,2.3);farGlow.add(TORUS,mat(cx,174,cz,PI/2,0,0,30,30,60),0x40e0ff,2.3);addHalo(cx,170,cz,70,'#ff40a0',0.1,-1,0,true);addCol(cx-20,cz-22,cx+20,cz+22,161);});
  lm('Cathédrale Marie-Reine-du-Monde',-420,-378,135,192,()=>{const cx=-399,cz=165,sc=0x8a857c;B(cx,0,cz+6,40,20,44,sc);B(cx,0,cz-18,42,24,8,sc);for(let k=-3;k<=3;k++)CY(cx+k*5.6,0,cz-23,0.9,16,0xa8a298);for(let k=-6;k<=6;k++)B(cx+k*3.2,24,cz-21,0.8,2.5,0.8,0xb0aaa0);
    CY(cx,20,cz+8,10,8,sc);props.add(HEMI,mat(cx,28,cz+8,0,0,0,11,14,11),0x4a7a6a);CY(cx,41.5,cz+8,1.5,4,sc);props.add(BOXB,mat(cx,45.5,cz+8,0,0,0,0.3,3,0.3),0xd8c878);addHalo(cx,34,cz+8,24,'#bfe0ff',0.1);addLight(cx,8,cz-28,0xffe0b0,24,28);addCol(cx-21,cz-22,cx+21,cz+28,48);});
  lm('Centre Bell',-590,-528,235,335,()=>{const cx=-559,cz=285;facadeBox('glass2',cx,0,cz,62,30,100,0,new THREE.Color(0.8,0.9,1));props.add(BOXB,mat(cx,30,cz,0,0,0,58,4,96),0x2a2c34);
    glow.add(BOXB,mat(cx,26,cz,0,0,0,62.4,1.2,100.4),0xff2a2a,1.6);glow.add(BOXB,mat(cx,22,cz,0,0,0,62.4,0.5,100.4),0x3a6aff,1.6);
    signPlane(SIGNS.icon.bell,cx,34+3.5,cz-50.3,PI,28,7,2.4,-1,farSign);signPlane(SIGNS.icon.bell,cx+31.3,34+3.5,cz,PI/2,28,7,2.4,-1,farSign);
    glow.add(BOXB,mat(cx,1,cz-50.1,0,0,0,50,12,0.1),0xffe8c8,0.9);addHalo(cx,37,cz-52,34,'#ff2a2a',0.18,-1,0,true);addLight(cx,8,cz-56,0xff5050,30,36);addStreak(cx,cz-60,4,20,0xff2a2a,0.4);addCol(cx-31,cz-50,cx+31,cz+50,34);});
  lm('Place des Arts',-130,-80,-25,30,()=>{facadeBox('glass',-105,0,3,50,24,55,0,new THREE.Color(1,0.9,0.95));glow.add(BOXB,mat(-105,1,3+27.6,0,0,0,46,20,0.1),0xffc8e0,0.8);signPlane(SIGNS.icon.pda,-105,26.5,31,0,24,6,2,-1);addCol(-130,-25,-80,31,25);addLight(-105,6,36,0xff9ac8,20,24);});
  lm('Place des Festivals',-60,-8,48,112,()=>{ANIM.stage=buildStage(-34,58);for(let i=0;i<8;i++)for(let j=0;j<4;j++){const x=-52+i*6,z=78+j*7;glow.add(CYL,mat(x,0.02,z,0,0,0,0.25,0.02,0.25),0x4ae8ff,2);SPOTS.steam.push([x,0.1,z,3]);}for(let k=0;k<30;k++)SPOTS.idle.push([R(-55,-12),R(66,108)]);});
  lm('Palais des congrès',-130,-20,345,392,()=>{facadeBox('multicolor',-75,0,368,110,24,46,0,new THREE.Color(1,1,1));addCol(-130,345,-20,391,25);addLight(-75,8,340,0xff8ac8,24,30);addHalo(-75,12,344,40,'#ff6ac8',0.08);});
  lm('Square Dorchester',-512,-438,128,194,()=>{B(-475,0,161,3,3,3,0x6a6a60);B(-475,3,161,1.2,4,1.2,0x2a4a3a);addCol(-477,159,-473,163,7);SPOTS.pigeon.push([-475,170],[-490,150],[-460,180]);},true);
  // Chinatown gates
  lm('Porte du Quartier chinois (nord)',-12,12,222,228,()=>{paifang(0,225,20,0);},true);
  lm('Porte du Quartier chinois (sud)',-12,12,386,392,()=>{paifang(0,389,20,0);},false);
  lm('Porte de la Gauchetière (ouest)',-134,-122,270,290,()=>{paifang(-128,280,14,PI/2);},false);
  lm('Porte de la Gauchetière (est)',62,74,270,290,()=>{paifang(68,280,14,PI/2);},false);
  // Village metro rainbow columns
  lm('Station Beaudry',318,342,126,138,()=>{const cols=['#e8202a','#ff8a1a','#ffd21a','#1fb04a','#1f5fe0','#8a2ae0'];cols.forEach((c,k)=>{CY(320+k*4,0,132,0.35,4.2,c);glow.add(CYLB,mat(320+k*4,4.2,132,0,0,0,0.4,0.2,0.4),c,1.6);addHalo(320+k*4,4.3,132,1.6,c,0.4);});},false);
  // Plateau & mountain
  lm('Monument à Sir George-Étienne Cartier (Tam-tams)',-200,-170,-345,-315,()=>{const x=-185,z=-330;B(x,0,z,10,1,10,0x6a6a66);B(x,1,z,5,6,5,0x6a6a66);CY(x,7,z,1.2,14,0x7a7a74);props.add(SPH,mat(x,22,z,0,0,0,1.4,2,1.4),0x3a6a5a);for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])props.add(SPH,mat(x+a*4,1.8,z+b*4,0,0,0,0.9,0.9,1.4),0x3a6a5a);addCol(x-5,z-5,x+5,z+5,21);addLight(x,4,z+8,0xffd090,14,20);ANIM.tamtams={x,z};});
  lm('Belvédère Kondiaronk',-462,-418,-398,-362,()=>{const x=-440,z=-380,y=y0(x,z);B(x,y-0.5,z,40,0.7,34,0x7a7670);for(let t=-19;t<=19;t+=2.5){B(x+t,y+0.2,z+16.8,0.4,1,0.4,0x8a8680);B(x+t,y+0.2,z-16.8,0.4,1,0.4,0x8a8680);}B(x,y+1.1,z+16.8,40,0.2,0.6,0x8a8680);
    for(const [dx,dz] of [[-16,-10],[16,-10],[-16,10],[16,10]]){props.add(CYLB,mat(x+dx,y,z+dz,0,0,0,0.08,4,0.08),0x1a1a20);glow.add(SPH,mat(x+dx,y+4.2,z+dz,0,0,0,0.3,0.3,0.3),0xffe0b0,2);addLight(x+dx,y+4,z+dz,0xffd8a0,10,14);}
    const cx=-470,cz=-408,cy=y0(cx,cz);B(cx,cy,cz,30,8,14,0x9a9080);props.add(HIPB,mat(cx,cy+8,cz,0,0,0,32,5,16),0x5a3a2a);for(let k=0;k<6;k++)glow.add(BOXB,mat(cx-12+k*4.8,cy+1.5,cz+7.05,0,0,0,2.4,4.6,0.1),0xffc890,1.2);addLight(cx,cy+4,cz+10,0xffc890,16,20);addCol(cx-15,cz-7,cx+15,cz+7,cy+13);
    SPOTS.idle.push([x-10,z+12],[x+5,z+12],[x+14,z+10]);});
  lm('Croix du mont Royal',-372,-348,-532,-508,()=>{const x=-360,z=-520,y=y0(x,z);ANIM.cross={x,y,z};
    const col=0xfff6f0;const lat=(cx,cy,w,h)=>{for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])farProps.add(BOXB,mat(cx+a*w/2,cy,z+b*0.9,0,0,0,0.25,h,0.25),0x6a6a70);for(let yy=cy;yy<cy+h;yy+=1.4){farProps.add(BOXB,mat(cx,yy,z-0.9,0,0,0,w,0.12,0.12),0x6a6a70);farProps.add(BOXB,mat(cx,yy,z+0.9,0,0,0,w,0.12,0.12),0x6a6a70);}};
    lat(x,y,2.2,31);farProps.add(BOXB,mat(x,y+20,z,0,0,0,11,2.2,2),0x6a6a70);
    for(let yy=y+0.5;yy<y+31;yy+=0.9){for(const s of [-1,1])farGlow.add(SPH0,mat(x+s*1.3,yy,z-1.1,0,0,0,0.13,0.13,0.13),col,3);}
    for(let xx=x-5.5;xx<=x+5.5;xx+=0.9){for(const s of [-1,1])farGlow.add(SPH0,mat(xx,y+20+s*1.3+1.1,z-1.1,0,0,0,0.13,0.13,0.13),col,3);}
    for(let yy=y+2;yy<y+31;yy+=3)addHalo(x,yy,z-1.5,6,'#fff6f0',0.35,-1,0,true);for(let xx=x-5;xx<=x+5;xx+=2.5)addHalo(xx,y+21,z-1.5,6,'#fff6f0',0.35,-1,0,true);
    addHalo(x,y+18,z-2,70,'#fff0ff',0.08,-1,0,true);addLight(x,y+15,z-6,0xfff6f0,40,50);addCol(x-1.2,z-1.2,x+1.2,z+1.2,y+31);});
  lm('Oratoire Saint-Joseph',-835,-745,-345,-255,()=>{const cx=-790,cz=-300,y=y0(cx,cz),sc=0xb0a898;
    B(cx,y-2,cz+4,64,16,56,0x8a8478);B(cx,y+14,cz+4,44,24,40,sc);props.add(HIPB,mat(cx,y+38,cz+4,0,0,0,44,8,40),0x4a5a5a);
    for(let k=-4;k<=4;k++)CY(cx+k*4.6,y+14,cz-16.5,1,18,0xc8c0b0);B(cx,y+32,cz-17,42,4,3,sc);props.add(CONE4B,mat(cx,y+36,cz-17,0,PI/4,0,30,6,4),sc);
    CY(cx,y+38,cz+4,15,12,sc);for(let k=0;k<16;k++){const a=k*TAU/16;CY(cx+Math.cos(a)*15.3,y+38,cz+4+Math.sin(a)*15.3,0.6,12,0xc8c0b0);glow.add(BOXB,mat(cx+Math.cos(a+0.2)*15.1,y+41,cz+4+Math.sin(a+0.2)*15.1,0,-a,0,1.2,6,0.1),0xffd8a0,1.2);}
    farProps.add(HEMI,mat(cx,y+50,cz+4,0,0,0,16.5,22,16.5),0x4f8a78);farProps.add(CYLB,mat(cx,y+71,cz+4,0,0,0,2.2,5,2.2),sc);farProps.add(CONEB,mat(cx,y+76,cz+4,0,0,0,2.4,3,2.4),0x4f8a78);farProps.add(BOXB,mat(cx,y+79,cz+4,0,0,0,0.3,4,0.3),0xd8c878);farProps.add(BOXB,mat(cx,y+81.5,cz+4,0,0,0,2,0.3,0.3),0xd8c878);
    addHalo(cx,y+60,cz+4,70,'#bfe8d8',0.1,-1,0,true);for(const s of [-1,1]){beams.add(new THREE.CylinderGeometry(6,0.8,60,10,1,true),mat(cx+s*20,y+30,cz-30,0.3,0,0),(xx,yy)=>new THREE.Color(0.08,0.07,0.04).multiplyScalar(clamp(1-(yy-y)/60,0,1)));addLight(cx+s*16,y+4,cz-24,0xffe0b0,40,50);}
    for(let k=0;k<5;k++)glow.add(BOXB,mat(cx-8+k*4,y+16,cz-15.9,0,0,0,2,9,0.1),0xffc890,1.3);addCol(cx-32,cz-24,cx+32,cz+32,y+80);});
  // ===== South-west: Orange Julep, Atwater market, locks
  lm('Orange Julep',-855,-795,-110,-40,()=>{const cx=-825,cz=-70;CY(cx,0,cz,12,4,0xe8e0d0);glow.add(CYLB,mat(cx,0.4,cz,0,0,0,12.1,2.6,12.1),0xfff0c0,1.1);props.add(CYLB,mat(cx,4,cz,0,0,0,13,0.5,13),0xff7a1a);
    glow.add(SPH2,mat(cx,15,cz,0,0,0,10.5,10.5,10.5),(x,y,z)=>new THREE.Color(1.0,0.5,0.08).multiplyScalar(0.55+0.5*clamp((y-4.5)/21,0,1)),1);props.add(CYLB,mat(cx,25,cz,0,0,0,1,1.4,1),0x3a8a2a);props.add(SPH,mat(cx+1,26.4,cz,0.4,0,0.6,1.6,0.4,0.9),0x3aa02a);
    signPlane(SIGNS.icon.julep,cx,6.5,cz-13.2,PI,16,4,2.4,-1,farSign);signPlane(SIGNS.icon.julep,cx,6.5,cz+13.2,0,16,4,2.4,-1,farSign);
    addHalo(cx,15,cz,40,'#ff8a1a',0.2,-1,0,true);addLight(cx,8,cz-18,0xffa040,30,40);addLight(cx,8,cz+18,0xffa040,24,30);addStreak(cx,cz-24,3,20,0xff8a1a,0.5);
    for(let k=0;k<6;k++){const px=cx-20+k*8,pz=cz-28;PARKED.push({x:px,z:pz,ry:0,classic:true});addObb(px,pz,0.95,2.2,0,1.4,-1);}
    for(let k=0;k<4;k++){const px=cx+R(-18,18),pz=cz+R(18,26);B(px,0,pz,2.2,0.75,0.8,0x6a4a2a);addObb(px,pz,1.1,0.4,0,0.8,-1);}addCol(cx-13,cz-13,cx+13,cz+13,26);SPOTS.idle.push([cx-4,cz-16],[cx+5,cz-15],[cx,cz+16]);});
  lm('Marché Atwater',-740,-660,448,466,()=>{facadeBox('brick',-700,0,457,80,9,18,0,new THREE.Color(1,0.95,0.85));B(-700,0,457,8,32,8,0x9a9080);props.add(CONE4B,mat(-700,32,457,0,0,0,8,5,8),0x3a4a48);glow.add(CYL,mat(-700,26,452.9,PI/2,0,0,2.4,0.1,2.4),0xfff4d8,1.5);signPlane(SIGNS.icon.atwater,-700,10.5,447.8,PI,16,4,1.6);addCol(-740,448,-660,466,32);addLight(-700,6,442,0xffd8a0,18,24);});
  lm('Écluses du canal',-340,-305,500,540,()=>{for(const x of [-335,-315]){B(x,-3,520,2,3.8,30,0x5a3a22);for(let k=0;k<3;k++)B(x,0.8,508+k*12,0.3,1.2,0.3,0x1a1a1f);}glow.add(SPH0,mat(-325,2,505,0,0,0,0.2,0.2,0.2),0x40ff60,3);glow.add(SPH0,mat(-325,2,535,0,0,0,0.2,0.2,0.2),0xff2030,3);},true);
  // ===== Airport (right next to the Julep & Décarie)
  lm('YUL · Aéroport Montréal-Trudeau',-1090,-985,-330,20,()=>{buildAirport();});
  // ===== Olympic park
  lm('Stade olympique',860,1060,-620,-420,()=>{ANIM.stadium=buildStadium(955,-520);});
  lm('Pont Jacques-Cartier',575,625,300,1100,()=>{ANIM.bridge=buildJCBridge(600);},true);
}

function paifang(x,z,span,ry){
  const co=Math.cos(ry),si=Math.sin(ry);const P=(u,v)=>[x+u*co+v*si,z-u*si+v*co];const red=0xb81a1a,green=0x1f6a4a,gold=0xe8b830;
  for(const u of [-span/2,-span/6,span/6,span/2]){const [px,pz]=P(u,0);const h=Math.abs(u)>span/3?7:9;CY(px,0,pz,0.45,h,red);B(px,0,pz,1.4,0.8,1.4,0x3a3a40);addObb(px,pz,0.5,0.5,0,h,-1);}
  for(const [w,y,hh] of [[span+3,9,1.2],[span/3+2.5,11.5,1.4]]){B(x,y,z,w,0.8,1.3,red,ry);B(x,y+0.8,z,w+1.5,0.3,2.6,green,ry);props.add(HIPB,mat(x,y+1.1,z,0,ry,0,w+1,hh,2.4),green);for(const s of [-1,1]){const [ex,ez]=P(s*(w/2+0.9),0);props.add(BOXB,mat(ex,y+0.9,ez,0,ry,s*0.45,1.2,0.25,2.6),green);}}
  const [pX,pZ]=P(0,-0.7);glow.add(BOXB,mat(pX,9.9,pZ,0,ry,0,span/3,1.1,0.1),gold,1.4);for(const s of [-1,1]){const [lx,lz]=P(s*span/3,-0.8);lantern(lx,8.2,lz,0xff2a1a,1.3);}
  addHalo(x,10,z,span,'#ffb030',0.14);addLight(x,8,z,0xff6030,16,20);
}
function guimard(x,z){const g=0x2a5a3a;for(const s of [-1,1]){props.add(CYLB,mat(x+s*3,0,z,0,0,0,0.12,3.5,0.12),g);props.add(CYL,mat(x+s*3.2,3.6,z,0,0,s*0.6,0.1,1.2,0.1),g);glow.add(SPH,mat(x+s*3.4,4.1,z,0,0,0,0.25,0.35,0.25),0xff9a3a,2);addHalo(x+s*3.4,4.1,z,1.5,'#ff9a3a',0.5);}
  props.add(BOXB,mat(x,3.1,z,6.4,0.1,0.8),g);glow.add(BOXB,mat(x,3.3,z,0,0,0,3,0.5,0.1),0xfff0c0,1.2);for(let k=-3;k<=3;k++)props.add(BOXB,mat(x+k*0.9,0,z-1.5,0,0,0,0.06,1.1,0.06),g);addLight(x,3,z,0xffa050,10,12);}

// ---------------------------------------------------------------- landmark builders
function buildFerris(cx,cz){
  const R0=28,cy=R0+4;const grp=new THREE.Group();grp.position.set(cx,cy,cz);scene.add(grp);
  for(const s of [-1,1]){for(const a of [-1,1]){props.add(new THREE.CylinderGeometry(0.5,0.7,cy+1,6),mat(cx+a*9,cy/2,cz+s*3,0,0,a*0.3),0xe8e8f0);}}
  props.add(CYL,mat(cx,cy,cz,PI/2,0,0,1.4,7,1.4),0xcfd2d8);
  const wheel=new THREE.Group();grp.add(wheel);
  const wm=new THREE.MeshLambertMaterial({color:0xdfe2e8,flatShading:true});
  for(const s of [-1,1]){const rim=new THREE.Mesh(new THREE.TorusGeometry(R0,0.35,6,64),wm);rim.position.z=s*2.2;wheel.add(rim);for(let k=0;k<21;k++){const a=k*TAU/21;const sp=new THREE.Mesh(new THREE.BoxGeometry(0.2,R0,0.2).translate(0,R0/2,0),wm);sp.rotation.z=a;sp.position.z=s*2.2;wheel.add(sp);}}
  const ledMat=new THREE.ShaderMaterial({uniforms:{uTime},vertexShader:`varying float vA;void main(){vA=atan(position.y,position.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`uniform float uTime;varying float vA;vec3 hsv(float h){return clamp(abs(mod(h*6.0+vec3(0,4,2),6.0)-3.0)-1.0,0.0,1.0);}void main(){float t=uTime;float h=fract(vA/6.2831+t*0.08);float chase=0.55+0.45*step(0.5,fract(vA*21.0/6.2831*2.0-t*3.0));gl_FragColor=vec4(hsv(h)*1.9*chase,1.0);}`});
  for(const s of [-1,1]){const led=new THREE.Mesh(new THREE.TorusGeometry(R0+0.45,0.14,4,160),ledMat);led.position.z=s*2.3;wheel.add(led);const led2=new THREE.Mesh(new THREE.TorusGeometry(R0*0.5,0.12,4,100),ledMat);led2.position.z=s*2.3;wheel.add(led2);}
  const gond=[];const gm=new THREE.MeshLambertMaterial({color:0xe8ecf2,flatShading:true});const glm=new THREE.MeshBasicMaterial({color:new THREE.Color(1.4,1.3,1.1)});
  for(let k=0;k<42;k++){const a=k*TAU/42;const pivot=new THREE.Group();pivot.position.set(Math.cos(a)*R0,Math.sin(a)*R0,0);wheel.add(pivot);const g=new THREE.Group();pivot.add(g);const b=new THREE.Mesh(new THREE.BoxGeometry(2.2,2.4,2.2),gm);b.position.y=-1.8;g.add(b);const w=new THREE.Mesh(new THREE.BoxGeometry(2.3,1,2.3),glm);w.position.y=-1.6;g.add(w);gond.push(g);}
  addHalo(cx,cy,cz,R0*2.6,'#ff80c0',0.08,-1,0,true);addLight(cx,6,cz,0xff90d0,30,40);addLight(cx,cy,cz-10,0xa0c0ff,30,50);
  for(let k=0;k<12;k++)addStreak(cx+R(-R0,R0),cz-8,2.5,40,new THREE.Color().setHSL(k/12,0.8,0.6),0.35,-1,-0.98);
  addCol(cx-10,cz-4,cx+10,cz+4,cy);
  return {wheel,gond};
}
function buildShip(cx,cz){
  // mega cruise ship moored along Quai Alexandra, with dress (ferry) lights
  const L=250,Wd=34;const z0=cz-L/2,z1=cz+L/2;const hull=0x1a2a4a,white=0xeef0f4;
  farProps.add(BOXB,mat(cx,-6,cz,0,0,0,Wd,14,L-30),hull);
  farProps.add(new THREE.CylinderGeometry(0,1,1,3).rotateY(PI/6).scale(Wd*0.58,14,30).translate(0,0,0),mat(cx,1,z0+8,0,PI,0),hull);
  farProps.add(BOXB,mat(cx,-6,z1-10,0,0,0,Wd-2,14,24),hull);
  farProps.add(BOXB,mat(cx,7.9,cz,0,0,0,Wd+0.2,0.4,L-30),0xd8202a);
  let y=8.3;const decks=[{w:Wd,l:L-40},{w:Wd-1,l:L-50},{w:Wd-2,l:L-60},{w:Wd-3,l:L-66},{w:Wd-4,l:L-80},{w:Wd-6,l:L-100},{w:Wd-10,l:L-130},{w:Wd-16,l:70}];
  for(const d of decks){farProps.add(BOXB,mat(cx,y,cz+6,0,0,0,d.w,3,d.l),white);for(const s of [-1,1]){farGlow.add(BOXB,mat(cx+s*(d.w/2+0.02),y+1.1,cz+6,0,0,0,0.05,1.1,d.l-2),chance(0.5)?0xffe6b8:0xcfe8ff,1.1);}
    farProps.add(BOXB,mat(cx,y+2.95,cz+6,0,0,0,d.w+0.6,0.12,d.l+0.4),0xd0d4da);y+=3.1;}
  for(let k=0;k<24;k++){const z=z0+40+k*8;for(const s of [-1,1])farProps.add(BOXB,mat(cx+s*(Wd/2+0.6),10,z,0,0,0,1.2,1.4,5),0xff7a1a);}
  const fz=cz+60;farProps.add(new THREE.CylinderGeometry(4,5.5,14,10),mat(cx,y+7,fz),white);farProps.add(new THREE.CylinderGeometry(4.1,4.1,3,10),mat(cx,y+12,fz),0x1a2a4a);farGlow.add(new THREE.CylinderGeometry(4.15,4.15,0.6,10),mat(cx,y+10,fz),0x3ae0ff,2);
  const mast=[cx,y+22,cz-30];farProps.add(BOXB,mat(cx,y,cz-30,0,0,0,0.6,22,0.6),0xd8d8e0);farGlow.add(SPH0,mat(...mast,0,0,0,0.5,0.5,0.5),0xffffff,3);addHalo(...mast,8,'#ffffff',0.8,-1,1,true);
  farGlow.add(BOXB,mat(cx,y-3,z0+30,0,0,0,Wd-6,2.5,12),0x9fe8ff,0.9);
  // dress lights: bow -> mast -> stern
  const bow=[cx,9,z0-4],stern=[cx,y-2,z1-2];const bulbs=[0xff3040,0xffd23f,0x40ff80,0x40c0ff,0xff80e0,0xffffff];
  for(const [a,b] of [[bow,mast],[mast,stern]]){catenary(...a,...b,3,30);for(let t=0.02;t<1;t+=0.012){const p=catPoint(...a,...b,3,t);farGlow.add(SPH0,mat(p[0],p[1],p[2],0,0,0,0.22,0.22,0.22),bulbs[Math.floor(t*300)%bulbs.length],2.6);if(Math.floor(t*300)%6===0)addHalo(p[0],p[1],p[2],1.8,'#ffe0c0',0.3,-1,0,true);}}
  for(let k=0;k<20;k++)addStreak(cx+R(-Wd/2,Wd/2),cz+R(-L/2,L/2),3,50,chance(0.5)?0xffe6b8:0xcfe8ff,0.35,-1,-0.98);
  addLight(cx-Wd/2-4,10,cz,0xffe6b8,30,50);addLight(cx+Wd/2+4,10,cz,0xcfe8ff,30,50);
  addHalo(cx,y/2+8,cz,160,'#ffd8b0',0.05,-1,0,true);
  return {cx,cz};
}
function buildHabitat(cx,cz){
  const conc=0xb8ab98;const boxes=[];
  for(const [px,pz,lv] of [[-50,0,11],[0,-5,12],[50,2,10]]){for(let l=0;l<lv;l++){const n=Math.max(1,Math.floor((lv-l)*1.6));for(let k=0;k<n;k++){const x=cx+px+R(-10,10)*(1-l/lv)+R(-4,4),z=cz+pz+R(-8,8),y=l*3.2;const ry=chance(0.5)?0:PI/2;boxes.push([x,y,z,ry]);}}}
  for(const [x,y,z,ry] of boxes){props.add(BOXB,mat(x,y,z,0,ry,0,11.7,3.1,5.4),conc);for(const s of [-1,1]){const wx=x+(ry?s*2.72:0),wz=z+(ry?0:s*2.72);glow.add(BOXB,mat(wx,y+0.6,wz,0,ry,0,ry?0.02:7,1.8,ry?7:0.02),chance(0.45)?0xffd8a0:0x1a1a22,chance(0.45)?1.3:1);}
    if(chance(0.4))props.add(BOXB,mat(x,y+3.1,z,0,ry,0,5,0.6,5),0x2a4a2a);}
  addHalo(cx,15,cz,80,'#ffd8a0',0.06,-1,0,true);addLight(cx,12,cz-30,0xffd8a0,30,50);for(let k=0;k<10;k++)addStreak(cx+R(-60,60),cz-40,3,40,0xffd8a0,0.4,-1,-0.98);
  addCol(cx-70,cz-18,cx+70,cz+18,40);
}
function buildBiosphere(cx,cz){
  const r=38,y=r*0.6;const geo=new THREE.IcosahedronGeometry(r,3);
  const wire=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:new THREE.Color(0.25,0.55,1.3),wireframe:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));wire.position.set(cx,y,cz);scene.add(wire);
  const inner=new THREE.Mesh(new THREE.IcosahedronGeometry(r*0.97,2),new THREE.MeshBasicMaterial({color:new THREE.Color(0.02,0.05,0.14),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));inner.position.copy(wire.position);scene.add(inner);
  props.add(CYLB,mat(cx,0,cz,0,0,0,26,6,26),0x3a3c44);addHalo(cx,y,cz,r*3,'#4a8aff',0.1,-1,0,true);addLight(cx,6,cz,0x4a8aff,30,50);for(let k=0;k<8;k++)addStreak(cx+R(-30,30),cz-40,3,60,0x4a8aff,0.4,-1,-0.98);
  addCol(cx-26,cz-26,cx+26,cz+26,y);return {wire};
}
function buildStage(cx,cz){
  B(cx,0,cz,30,1.6,14,0x1a1a20);for(const s of [-1,1]){B(cx+s*15,0,cz,0.6,13,0.6,0x2a2a30);B(cx+s*15,0,cz+6,0.6,13,0.6,0x2a2a30);}B(cx,13,cz+3,31,0.8,7,0x2a2a30);
  signPlane(SIGNS.icon.jazz,cx,15.8,cz-0.4,PI,16,4,2.2,-1);glow.add(BOXB,mat(cx,1.6,cz+6.8,0,0,0,26,9,0.1),0x2a1a5a,1.2);
  const spots=[];for(let k=0;k<6;k++){const x=cx-12.5+k*5;glow.add(CYLB,mat(x,12.4,cz+3,0,0,0,0.3,0.6,0.3),0xffffff,2.4);spots.push([x,12.4,cz+3]);}
  addLight(cx,8,cz-6,0xffc080,30,30);addLight(cx-8,6,cz-3,0x6a4aff,20,20);addLight(cx+8,6,cz-3,0xff4aa0,20,20);addCol(cx-15,cz-7,cx+15,cz+7,1.6);
  return {cx,cz,y:1.6,spots};
}
function buildAirport(){
  const tx=-1037,tz=-160;facadeBox('glass',tx,0,tz,100,14,340,0,new THREE.Color(0.85,0.95,1.1));props.add(BOXB,mat(tx,14,tz,0,0,0.05,106,1.2,346),0xc8ccd4);addCol(tx-50,tz-170,tx+50,tz+170,15);
  signPlane(SIGNS.icon.yul,tx+50.3,17.8,tz,PI/2,24,6,2.2,-1,farSign);signPlane(SIGNS.icon.yul,tx-50.3,17.8,tz,-PI/2,24,6,2.2,-1,farSign);
  glow.add(BOXB,mat(tx+50.1,1,tz,0,0,0,0.1,10,330),0xdff0ff,0.8);addHalo(tx+52,8,tz,80,'#bfe0ff',0.06,-1,0,true);
  for(let k=0;k<6;k++){const z=tz-140+k*56;props.add(BOXB,mat(tx-60,4,z,0,0,0,20,3,3),0x9aa0a8);props.add(BOXB,mat(tx-72,0,z,0,0,0,1,4,1),0x6a6e76);}
  const cx=-1060,cz=-380;props.add(CYLB,mat(cx,0,cz,0,0,0,3,52,3),0xb8bcc4);props.add(new THREE.CylinderGeometry(9,6,8,10),mat(cx,56,cz),0x2a3a4a);farGlow.add(new THREE.CylinderGeometry(9.05,6.05,4,10),mat(cx,57,cz),0x7ae0ff,1.2);farGlow.add(SPH0,mat(cx,62,cz,0,0,0,0.7,0.7,0.7),0x40ff60,3);addHalo(cx,62,cz,10,'#40ff60',0.8,-1,1,true);addCol(cx-3,cz-3,cx+3,cz+3,60);
  // approach lights (sequenced rabbit) north of runway
  ANIM.approach=[];for(let k=0;k<20;k++){const z=-800-k*20;ANIM.approach.push([-1210,1,z]);farProps.add(BOXB,mat(-1210,0,z,0,0,0,0.3,1,0.3),0x333);}
  for(let z=-760;z<340;z+=60){glow.add(BOXB,mat(-1210,0.02,z,0,0,0,1,0.02,20),0xffffff,1.2);}
  for(const z of [-785,355])for(let x=-1232;x<=-1188;x+=4){glow.add(SPH0,mat(x,0.2,z,0,0,0,0.3,0.3,0.3),z<0?0x40ff60:0xff3030,3);addHalo(x,0.3,z,3,z<0?'#40ff60':'#ff3030',0.6,-1,0,true);}
  addLight(-1030,10,-160,0xdff0ff,40,60);
  for(let k=0;k<5;k++)SPOTS.idle.push([tx+56,tz-60+k*30]);
  const fence=[];for(let z=-780;z<370;z+=4)props.add(BOXB,mat(-918,0,z,0,0,0,0.06,2.4,0.06),0x5a5a5a);props.add(BOXB,mat(-918,1.2,-205,0,0,0,0.02,2.2,1150),0x4a4a4a,0.4);addCol(-919,-780,-917,370,2.4);
}
function buildStadium(cx,cz){
  const conc=0xc8c4bc;const rx=95,rz=78;
  for(let k=0;k<34;k++){const a=k*TAU/34;const x=cx+Math.cos(a)*rx,z=cz+Math.sin(a)*rz;const ry=-a;farProps.add(BOXB,mat(x,0,z,0,ry+PI/2,0.35,5,42,10),conc);farGlow.add(BOXB,mat(cx+Math.cos(a)*(rx-4),38,cz+Math.sin(a)*(rz-4),0,ry+PI/2,0.35,5.2,1,10.2),0x9fd8ff,1.2);}
  const ring=new THREE.CylinderGeometry(1,1,1,48,1,true);farProps.add(ring,mat(cx,18,cz,0,0,0,rx-6,36,rz-6),conc);farProps.add(new THREE.CylinderGeometry(1,1,1,48),mat(cx,38,cz,0,0,0,rx-12,2,rz-12),0xe8eaf0);farProps.add(HEMI,mat(cx,38,cz,0,0,0,rx-14,8,rz-14),0xeef0f4);
  for(let k=0;k<48;k++){const a=k*TAU/48;farGlow.add(BOXB,mat(cx+Math.cos(a)*(rx-7),6,cz+Math.sin(a)*(rz-7),0,-a,0,0.2,20,5),0xffe8c0,0.7);}
  // the inclined Montréal Tower (45° lean over the stadium)
  const bx=cx+rx+10,bz=cz;const lean=0.9;const len=175;const dx=-Math.cos(lean),dy=Math.sin(lean);
  for(let k=0;k<22;k++){const t=(k+0.5)/22;const w=lerp(18,6,t);const px=bx+dx*len*t,py=dy*len*t;farProps.add(BOXB,mat(px,py-len/44,bz,0,0,(PI/2-lean),w,len/22+0.5,w*0.8),conc);if(k%2===0){farGlow.add(BOXB,mat(px,py-len/44,bz+w*0.41,0,0,(PI/2-lean),0.4,len/22,0.1),0xffffff,1.4);}}
  const top=[bx+dx*len,dy*len,bz];farProps.add(BOXB,mat(top[0],top[1]-2,top[2],0,0,(PI/2-lean),10,8,9),0x3a4a5a);farGlow.add(BOXB,mat(top[0],top[1],top[2],0,0,(PI/2-lean),10.2,2,9.2),0x7ae0ff,1.6);addHalo(top[0],top[1]+4,top[2],10,'#ff2030',0.9,-1,1,true);addHalo(top[0],top[1],top[2],40,'#7ae0ff',0.15,-1,0,true);
  for(let k=0;k<12;k++){const a=PI*0.75+k*0.05;catenary(...top,cx+Math.cos(a)*(rx-10)*0.5,40,cz+Math.sin(a)*(rz-10)*0.5,4,8);}
  addLight(cx,50,cz,0xcfe8ff,60,120);addHalo(cx,40,cz,200,'#cfe8ff',0.05,-1,0,true);
  addCol(cx-rx,cz-rz*0.7,cx+rx,cz+rz*0.7,42);addCol(cx-rx*0.7,cz-rz,cx+rx*0.7,cz+rz,42);addCol(bx-10,bz-8,bx+10,bz+8,30);
  return {top};
}
function buildJCBridge(x){
  const steel=0x3a6a5a;const glowGeo=new Batch();const deckH=48;
  const yAt=z=>z<300?0:z<520?smooth(300,520,z)*deckH:deckH;
  for(let z=300;z<1100;z+=10){const y=yAt(z),y2=yAt(z+10);const len=Math.hypot(10,y2-y);const pitch=-Math.atan2(y2-y,10);farProps.add(BOXB,mat(x,y-1.2,z+5,pitch,0,0,22,1.2,len+0.2),0x5a5a60);for(const s of [-1,1]){farProps.add(BOXB,mat(x+s*11,y,z+5,pitch,0,0,0.4,1.1,len),steel);}
    if(z%30===0&&z>320){const py=yAt(z);farProps.add(BOXB,mat(x,-3,z,0,0,0,10,Math.max(1,py-1),8),0x6a6a70);for(const s of [-1,1])glowGeo.add(SPH0,mat(x+s*11,py+1.3,z,0,0,0,0.15,0.15,0.15),0xffffff,2);}}
  // cantilever truss over the main span, lit with colour-shifting LEDs
  const truss=(z0,z1,hmax)=>{const n=24;for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n;const za=lerp(z0,z1,t0),zb=lerp(z0,z1,t1);const ha=Math.sin(t0*PI)*hmax+6,hb=Math.sin(t1*PI)*hmax+6;for(const s of [-1,1]){const xs=x+s*11;const seg=(y1,z1_,y2,z2_)=>{const l=Math.hypot(y2-y1,z2_-z1_);const p=-Math.atan2(y2-y1,z2_-z1_);farProps.add(BOXB,mat(xs,(y1+y2)/2-0.4,(z1_+z2_)/2,p,0,0,0.8,0.8,l),steel);glowGeo.add(BOXB,mat(xs+s*0.45,(y1+y2)/2-0.1,(z1_+z2_)/2,p,0,0,0.12,0.2,l),0xffffff,1.9);};
      seg(deckH+ha,za,deckH+hb,zb);seg(deckH,za,deckH+ha,za);seg(deckH,za,deckH+hb,zb);}
      farProps.add(BOXB,mat(x,deckH+ha,za,0,0,0,22,0.5,0.5),steel);}};
  truss(530,620,32);truss(620,760,52);truss(760,850,28);
  for(const z of [620,760]){for(const s of [-1,1]){farProps.add(BOXB,mat(x+s*12,deckH,z,0,0,0,3,20,3),steel);farProps.add(CONEB,mat(x+s*12,deckH+20,z,0,0,0,1.6,6,1.6),steel);glowGeo.add(SPH0,mat(x+s*12,deckH+27,z,0,0,0,0.5,0.5,0.5),0xff2030,3);addHalo(x+s*12,deckH+27,z,6,'#ff2030',0.8,-1,1,true);}}
  const gm=new THREE.ShaderMaterial({uniforms:{uTime},vertexShader:`attribute vec3 color;varying vec3 vC;varying float vZ;varying float vY;void main(){vC=color;vZ=position.z;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float uTime;varying vec3 vC;varying float vZ;varying float vY;vec3 hsv(float h){return clamp(abs(mod(h*6.0+vec3(0,4,2),6.0)-3.0)-1.0,0.0,1.0);}void main(){float h=fract(vZ*0.0025+vY*0.004-uTime*0.04);vec3 c=mix(vec3(1.0),hsv(h),0.85)*vC;gl_FragColor=vec4(c,1.0);}`});
  const meshes=glowGeo.build(gm,{cull:0});
  for(let z=560;z<860;z+=20)addStreak(x+R(-8,8),z,4,70,new THREE.Color().setHSL(z/300%1,0.8,0.6),0.35,-1,-0.98);
  addHalo(x,deckH+30,690,200,'#80a0ff',0.05,-1,0,true);
  return {meshes};
}

// ---------------------------------------------------------------- metro stations (custom STM "Ligne Néon")
export const STATION_DEFS=[
  ['YUL Aéroport',-975,-150],['Namur · Orange Julep',-770,-30],['Côte-des-Neiges · Oratoire',-640,-205],['Lionel-Groulx · Canal',-690,418],
  ['Bonaventure · Centre Bell',-510,345],['McGill · Place Ville Marie',-262,122],['Square-Victoria',-196,318],['Place-des-Arts · Festival',-18,104],
  ['Place-d\'Armes · Vieux-Port',-30,436],['Beaudry · Village',345,108],['Mont-Royal · Plateau',165,-436],['Pie-IX · Olympique',830,-470],['Jean-Drapeau · Biosphère',330,790],
];
function buildStations(){
  for(const [name,x0,z0] of STATION_DEFS){
    // nudge onto open ground
    let x=x0,z=z0;for(let r=0;r<30&&!isOpenNPC(x,z);r+=1.5){x=x0+Math.cos(r)*r;z=z0+Math.sin(r)*r;}
    const y=heightAt(x,z);B(x,y,z,4.4,0.2,6,0x2a2c34);for(const s of [-1,1]){B(x+s*2.1,y,z,0.15,1.1,6,0x1d5fe0);}B(x,y,z+2.9,4.4,1.1,0.15,0x1d5fe0);
    props.add(CYLB,mat(x+2.6,y,z-3.2,0,0,0,0.12,4.2,0.12),0x2a2c34);
    signPlane(SIGNS.icon.stm,x+2.6,y+4.6,z-3.2,0,1.3,1.3,2.2);signPlane(SIGNS.icon.stm,x+2.6,y+4.6,z-3.2,PI,1.3,1.3,2.2);
    glow.add(BOXB,mat(x,y+0.02,z,0,0,0,3.6,0.02,5),0x2a6aff,0.9);
    addHalo(x+2.6,y+4.6,z-3.2,3,'#4a8aff',0.5);addLight(x,y+3,z,0x4a8aff,10,10);addStreak(x+2.6,z-3.2,0.8,5,0x4a8aff,0.4,-1,y+0.02);
    addObb(x+2.6,z-3.2,0.15,0.15,0,y+4.5,y-1);
    STATIONS.push({name,x,z:z-4.5,y});LANDMARKS.push({name:'Ⓜ '+name,x,z,station:true});
  }
}
