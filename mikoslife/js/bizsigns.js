// ============================================================================
//  Business signs: every real business in town (names from the city's 2025 commercial survey, Overture Maps and OpenStreetMap,
//  data/realdata.json) wears a neon version of its own storefront sign. data/signs.json holds one design per business, read
//  off the street photos (data/mly/signs, Mapillary) or, for the chains, after the brand's own sign; the rest are drawn from
//  the trade and the name, never the same look twice in a row on a street. A design gives the words and their lettering
//  (script, serif, slab, condensed, blackletter...), the tube and backing colours, an icon from neonicons.js, the backing
//  (a dark fascia box, letters straight on the brick, a painted wood board, a brass plaque, a neon frame, lettering on the
//  glass, an awning's valance) and what sticks out from the wall (a blade, a round disc), and how it is lit (steady, a
//  flicker, a blink, a chase). Bright, with its pool of colour on the pavement, when the business is open at the game's hour
//  (Friday, 9 pm); left on low when it has shut.
//  world.js finishSigns() records each front in BIZSIGNS. Only the fronts round Miko are built, all merged into three meshes
//  (backings, the lit faces, the glow), the faces drawn into slots of one atlas texture, a few slots per frame: 3 draws.
//  In the Old Port, on the piers and in the Cité Multimédia every business has a sign of its own (data/signs_unique.py, spec gf): its real
//  logo (assets/logos, lit for neon by lightLogo) or a mark designed for it (neonicons.js markPath), and a Google Font no other sign uses.
//  The hand-built Five Guys (events.js) and the hand-made signs of CUSTOM_SIGN are left out.
// ============================================================================
import { has as hasMedia } from './media.js';
import {THREE,scene,camera,renderer,PI,clamp,uTime,addLight,SIGNMASK,S as S_} from './core.js';import {Q as QUAL} from './quality.js';
import {BIZSIGNS,OFS} from './world.js';
import {realBiz,bizOpenAt,defOpenAt} from './realdata.js';
import {iconPath,markPath} from './neonicons.js';
import {MOTIF} from './neonmotifs.js';
import {signDesign,neonFor,tradeKey,paintFace,paintHang,hangAsp,lumOf} from './signart.js';import {GFU} from './core.js';

const R_IN=85,R_OUT=110,MAXN=150;/* built within 85 m, dropped past 110 m */
const AW=2048,SW=512,SH=128,COLS=AW/SW,ROWS=QUAL.low?40:48,AH=SH*ROWS,NSLOT=COLS*ROWS;/* 160 slots of 512×128 (192 on desktop: the Old Port's stacked blades take a second slot) */
const BO=100000;/* OWNER of a slot holding a sign's stacked blade letters: BO + its id */const VIN=!QUAL.low;/* the vintage neon of the Old Port and Old Montréal (r.vin): its blades, bulbs and cast light (phones: the signs as before, their pools on the ground) */
const PER=2;/* slots painted per frame at most */

// ---------------------------------------------------------------- lettering: Google Fonts (loaded here, once) with system fallbacks
const GF='Pacifico|Sacramento|Yellowtail|Great+Vibes|Kaushan+Script|Lobster|Monoton|Tilt+Neon|Bebas+Neue|Oswald:wght@500;700|Abril+Fatface|Playfair+Display:ital,wght@0,700;1,700|DM+Serif+Display|Cinzel:wght@600|Alfa+Slab+One|Righteous|Bungee|UnifrakturMaguntia|Rye|Special+Elite|Poiret+One|Limelight|Permanent+Marker|Caveat:wght@700|Satisfy|Montserrat:wght@500;800|Archivo+Black|Raleway:wght@300;600|Shrikhand|Cookie|Neonderthaw|Damion|Comfortaa:wght@600|Black+Ops+One|Courgette|Quicksand:wght@600';
/* id: [css with % for the size, size factor, kind (b bold, n normal, s script, t thin) ] */
const FT={
  sans:['600 %px Montserrat,"Helvetica Neue",Arial',0.9,'n'],sansb:['800 %px Montserrat,"Arial Black",Arial',0.9,'b'],black:['400 %px "Archivo Black","Arial Black",Arial',0.86,'b'],
  arialb:['900 %px "Arial Black",Impact,Arial',0.86,'b'],helv:['700 %px "Helvetica Neue",Helvetica,Arial',0.92,'n'],avenir:['600 %px "Avenir Next",Avenir,Arial',0.92,'n'],gill:['500 %px "Gill Sans",Avenir,Arial',0.95,'n'],
  futura:['500 %px Futura,"Century Gothic",Arial',0.92,'n'],josefin:['600 %px "Josefin Sans",Futura,Arial',0.95,'n'],quick:['600 %px Quicksand,Arial',0.95,'n'],
  cond:['400 %px "Bebas Neue","DIN Condensed",Impact',1.08,'b'],oswald:['700 %px Oswald,"Avenir Next Condensed",Impact',0.95,'b'],impact:['400 %px Impact,"Arial Black"',0.95,'b'],
  thin:['300 %px Raleway,"Helvetica Neue",Arial',0.95,'t'],round:['600 %px Comfortaa,Fredoka,Arial',0.92,'n'],geo:['400 %px Righteous,Futura,Arial',0.95,'n'],
  serif:['700 %px "Playfair Display",Georgia,serif',0.92,'n'],serifi:['italic 700 %px "Playfair Display",Georgia,serif',0.95,'n'],dserif:['400 %px "DM Serif Display",Georgia,serif',0.98,'n'],
  didone:['400 %px "Abril Fatface","Bodoni 72",Didot,serif',0.95,'b'],roman:['600 %px Cinzel,"Trajan Pro",Georgia,serif',0.9,'n'],copper:['400 %px Copperplate,"Copperplate Gothic Light",Cinzel,serif',0.9,'n'],
  slab:['400 %px "Alfa Slab One",Rockwell,serif',0.88,'b'],rye:['400 %px Rye,Rockwell,serif',0.88,'n'],type:['400 %px "Special Elite","American Typewriter",monospace',0.95,'n'],
  script:['400 %px Pacifico,"Brush Script MT",cursive',0.82,'s'],tube:['400 %px Sacramento,"Snell Roundhand",cursive',1.35,'t'],yellowtail:['400 %px Yellowtail,"Brush Script MT",cursive',1.08,'s'],
  vibes:['400 %px "Great Vibes","Snell Roundhand",cursive',1.2,'t'],brush:['400 %px "Kaushan Script","Brush Script MT",cursive',0.95,'s'],lobster:['400 %px Lobster,Georgia,cursive',1.0,'s'],
  satisfy:['400 %px Satisfy,"Brush Script MT",cursive',1.08,'s'],cookie:['400 %px Cookie,"Brush Script MT",cursive',1.2,'s'],damion:['400 %px Damion,"Brush Script MT",cursive',1.05,'s'],
  courgette:['400 %px Courgette,Georgia,cursive',0.92,'s'],neonder:['400 %px Neonderthaw,"Snell Roundhand",cursive',1.45,'t'],shrik:['400 %px Shrikhand,Georgia,cursive',0.85,'b'],
  hand:['400 %px "Permanent Marker","Marker Felt",cursive',0.9,'n'],caveat:['700 %px Caveat,"Bradley Hand",cursive',1.2,'n'],
  deco:['400 %px "Poiret One",Futura,sans-serif',1.0,'t'],lime:['400 %px Limelight,Copperplate,serif',0.92,'n'],neon:['400 %px Monoton,Impact',0.78,'t'],tilt:['400 %px "Tilt Neon",Arial',0.98,'n'],
  bungee:['400 %px Bungee,Impact',0.82,'b'],frak:['400 %px UnifrakturMaguntia,"Old English Text MT",serif',1.0,'n'],stencil:['400 %px "Black Ops One",Impact',0.88,'b'],
  mono:['600 %px "JetBrains Mono",Menlo,monospace',0.9,'n'],pixel:['400 %px VT323,monospace',1.15,'n'],
};
let cssState=0;const FSTATE=new Map();/* the stylesheet: 0 not asked, 1 loading, 2 in (or given up on); a font id: 1 asked, 2 ready (or given up on: the fallback is drawn) */
function fontReady(id){const f=FT[id]||FT.sans;
  if(cssState<2){if(!cssState){cssState=1;const done=()=>{cssState=2;};try{const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+GF.split('|').join('&family=')+'&display=block';/* (css2 takes one family= per font: the old '|' list was refused, 400) */l.onload=done;l.onerror=done;document.head.appendChild(l);}catch(e){done();}setTimeout(done,6000);}return false;}
  const s=FSTATE.get(id);if(s===2)return true;
  if(!s){FSTATE.set(id,1);const css=f[0].replace('%','40'),ok=()=>FSTATE.set(id,2);document.fonts.load(css).then(ok,ok);setTimeout(ok,6000);}
  return false;}

// ---------------------------------------------------------------- the designs
let SPECS=null,specAsked=false;
const CATDEF={resto:{c:'#ff4030',f:'sansb'},cafe:{c:'#ffb050',f:'script'},bar:{c:'#ff4ad8',f:'tube'},hotel:{c:'#ffd890',f:'roman'},gallery:{c:'#f4f4ff',f:'thin'},care:{c:'#5af0c0',f:'helv'},office:{c:'#9ad0ff',f:'helv'},shop:{c:'#4ae0ff',f:'sans'}};
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};
function short(n){let s=n.replace(/\s*\(.*?\)\s*/g,' ').replace(/\s+(inc|ltée|ltd|enr)\.?$/i,'').trim();if(s.length>22)s=s.split(/\s+[-–—|:]\s+|,\s/)[0];return s.trim();}
/* a long name on two lines, broken at the space nearest its middle */
const lines2=s=>{if(s.length<19||!s.includes(' '))return s;let b=-1;for(let i=0;i<s.length;i++)if(s[i]===' '&&Math.abs(i-s.length/2)<Math.abs(b-s.length/2))b=i;return b<0?s:s.slice(0,b)+'\n'+s.slice(b+1);};
/* a business data/signs.json does not know (a name added since): a design from its trade and its name */
function autoSpec(r){const d=CATDEF[r.cat]||CATDEF.shop,h=hash(r.name);const F=['sans','serif','script','cond','tube','slab','deco','geo','brush','roman'];
  const q=(k,a)=>a[Math.floor(hash(r.name+k)*a.length)];/* (its plate and the neon at its door picked the same way as data/signs_build.py's) */
  return {t:lines2(short(r.name)),f:h<0.5?d.f:F[Math.floor(h*97)%F.length],c:d.c,bk:['box','none','raceway','wood','frame'][Math.floor(h*31)%5],src:'auto',
    pl:[q('s',['rect','round','pill','oval','arch','shield','banner','oct','tab','ticket']),q('b',['rim','bevel','neon','double','studs','gilt','thin']),q('o',['none','finial','rosettes','brackets','stars','scrolls','bar','crest','dots']),'enamel'],
    pc:q('p',['#101c3c','#0c1024','#3c0a1e','#0c2c1a','#06302e','#2c1030','#18191d']),rc:q('r',['#eadfc4','#c8ccd4','#c09040']),
    en:[q('d',['frame','arch','double','marquee','step','rays','dots','chevron','swag']),q('w',['outline','corners','sill','motif','motif2','arch','none']),q('a',['none','underline','pilasters','wave','zigzag','stars','beads']),q('m',['star','heart','moon','diamond','fleur','flower'])],ec:[d.c,'#f4f0e0']};}
function specOf(r){return (!r.own&&SPECS&&SPECS[r.name])||autoSpec(r);}
/* one sign to a street: where two places within 70 m have the same words or logo on their sign (the museum's pavilions, the bank and its museum, the pub and
   its taproom), the one named so keeps it, the others go by their own names (r.own) */
function ownNames(){const U=new Map();for(const r of BIZSIGNS){const s=SPECS&&SPECS[r.name];if(!s||!s.t)continue;const k=s.lo||s.t;let a=U.get(k);if(!a)U.set(k,a=[]);a.push(r);}
  for(const a of U.values()){if(a.length<2)continue;const as=r=>r.name===SPECS[r.name].t?0:1;a.sort((p,q)=>as(p)-as(q)||p.name.length-q.name.length);const kept=[];for(const r of a)if(kept.some(q=>q.name!==r.name&&Math.hypot(q.x-r.x,q.z-r.z)<70))r.own=true;else kept.push(r);}}
function openOf(r){const rb=realBiz(r.name);if(rb)return rb.open;return r.cat==='resto'||r.cat==='bar'||r.cat==='hotel';}/* no hours known: an evening trade is open, a shop has shut */

// ---------------------------------------------------------------- the atlas: a render-target texture, slots written with texSubImage (no full re-upload)
let RT=null,slotC=null,slotG=null,slotT=null;
/* free slots, oldest freed first; a slot keeps its drawing until it is reused, so a sign that comes back is not drawn again */
const FREE=[];const OWNER=new Int32Array(NSLOT).fill(-1);for(let i=0;i<NSLOT-1;i++)FREE.push(i);
/* the last slot is kept for the tubes round the doors: across it a glass tube's profile (a white-hot core, a soft glow either side), so a strip mapped across it is a lit tube */
const TSLOT=NSLOT-1,TU=((TSLOT%COLS)*SW+SW/4)/AW,TV0=(Math.floor(TSLOT/COLS)*SH+1.5)/AH,TV1=(Math.floor(TSLOT/COLS)*SH+SH-1.5)/AH;
/* (its right half: a soft round pool, for the light a sign throws on the pavement; mapped with no uv the pool showed the whole atlas, a ring at Le Palais de Marrakech) */
const PU0=((TSLOT%COLS)*SW+SW/2+1.5)/AW,PU1=((TSLOT%COLS)*SW+SW-1.5)/AW,POOLUV=[PU0,TV0,PU0,TV1,PU1,TV1,PU1,TV0];
function initAtlas(){RT=new THREE.WebGLRenderTarget(AW,AH,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});/* (plain RGBA8 holding the canvas's sRGB values, decoded in the shader: a canvas copies into it GPU to GPU, ~0.05 ms, where an sRGB target took 1-5 ms a slot) */
  const prev=renderer.getRenderTarget();const cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha();renderer.setRenderTarget(RT);renderer.setClearColor(0x000000,1);renderer.clear(true,false,false);renderer.setRenderTarget(prev);renderer.setClearColor(cc,ca);
  slotC=document.createElement('canvas');slotC.width=SW;slotC.height=SH;slotG=slotC.getContext('2d');slotT=new THREE.CanvasTexture(slotC);slotT.flipY=false;
  {const g=slotG;for(let y=0;y<SH;y++){const d=Math.abs(y+0.5-SH/2)/(SH/2),L=d<0.18?1:d<0.28?1-(d-0.18)*5.5:0.45*Math.exp(-(((d-0.28)/0.3)**2));const c=Math.round(255*Math.pow(Math.max(0,L),1/2.2));g.fillStyle=`rgb(${c},${c},${c})`;g.fillRect(0,y,SW/2,1);}
    {const h=SW/2,gr=g.createRadialGradient(h+h/2,SH/2,0,h+h/2,SH/2,h/2);gr.addColorStop(0,'rgb(235,235,235)');gr.addColorStop(0.45,'rgb(150,150,150)');gr.addColorStop(1,'rgb(0,0,0)');g.fillStyle='#000';g.fillRect(h,0,h,SH);/* (the whole half opaque first: the scaled fill below reaches only its middle, and a clear end was read as a black cover, bars between the marquee bulbs) */g.save();g.translate(h+h/2,SH/2);g.scale(1,SH/h);g.translate(-(h+h/2),-SH/2);g.fillStyle=gr;g.fillRect(h,SH/2-h/2,h,h);g.restore();}
    slotT.needsUpdate=true;_pos.set((TSLOT%COLS)*SW,Math.floor(TSLOT/COLS)*SH);renderer.copyTextureToTexture(_pos,slotT,RT.texture);}}
const _pos=new THREE.Vector2(),_col=new THREE.Color();
function mixHex(a,b,k){_col.set(a);const r=_col.r,g=_col.g,bb=_col.b;_col.set(b);return '#'+_col.setRGB(r+(_col.r-r)*k,g+(_col.g-g)*k,bb+(_col.b-bb)*k).getHexString();}
/* the neon, in passes: PASS 0 the glow (fat strokes in the tube's colour, drawn small and blown up: a cheap soft blur), PASS 1 the
   tube in its colour with its white-hot core. No canvas shadows: they cost ms a sign */
let PASS=1;
function tubeText(g,txt,x,y,s,col,kind,mode){const lw=s*(kind==='b'?0.075:kind==='s'?0.05:kind==='t'?0.035:kind==='o'?0.026:kind==='os'?0.038:0.06);/* (o, os: the area's own faces, drawn as they are designed: a fine rim, script a little fuller) */
  if(PASS===0){g.fillStyle=g.strokeStyle=col;g.lineWidth=lw*(mode==='tube'?3.2:2.6);g.strokeText(txt,x,y);if(mode!=='tube')g.fillText(txt,x,y);return;}
  if(mode==='tube'){g.lineWidth=lw;g.strokeStyle=col;g.strokeText(txt,x,y);g.lineWidth=lw*0.38;g.strokeStyle=mixHex(col,'#ffffff',0.85);g.strokeText(txt,x,y);return;}
  g.fillStyle=mixHex(col,'#ffffff',0.78);g.fillText(txt,x,y);g.lineWidth=lw*(kind==='t'?0.5:1);g.strokeStyle=col;g.strokeText(txt,x,y);}/* (the white-hot core, its coloured rim) */
function tubePath(g,p,col,lw){/* (lw in the path's units) */
  if(PASS===0){g.lineWidth=lw*3.4;g.strokeStyle=col;g.stroke(p);return;}
  g.lineWidth=lw;g.strokeStyle=col;g.stroke(p);g.lineWidth=lw*0.38;g.strokeStyle=mixHex(col,'#ffffff',0.85);g.stroke(p);}
let qC=null,qG=null,eC=null,eG=null;
/* a logo's cover written into the atlas's alpha on the GPU: a quad over its rectangle drawn with its lit canvas, the colour kept (blend 0, 1), the alpha set
   (a reading the canvas back cost 2-3 ms a sign; drawn, ~0.1). Its texture is made for the draw and freed after it */
let occS=null,occM=null,occC=null;
function coverLogo(k,ox,oy,lg){if(!occM){occM=new THREE.ShaderMaterial({uniforms:{t:{value:null},rc:{value:new THREE.Vector4()}},depthTest:false,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'uniform vec4 rc;varying vec2 vU;void main(){vU=uv;gl_Position=vec4(mix(rc.xy,rc.zw,uv)*2.0-1.0,0.0,1.0);}',fragmentShader:'uniform sampler2D t;varying vec2 vU;void main(){gl_FragColor=vec4(0.0,0.0,0.0,1.0-texture2D(t,vU).a);}',
    blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.ZeroFactor});
    occS=new THREE.Scene();const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),occM);m.frustumCulled=false;occS.add(m);occC=new THREE.Camera();}
  if(!lg._tx){const t=new THREE.CanvasTexture(lg);t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.NearestFilter;lg._tx=t;}
  const x=(k%COLS)*SW+ox,y=Math.floor(k/COLS)*SH+oy;occM.uniforms.t.value=lg._tx;occM.uniforms.rc.value.set(x/AW,y/AH,(x+lg.width)/AW,(y+lg.height)/AH);
  const prev=renderer.getRenderTarget(),ac=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(RT);renderer.render(occS,occC);renderer.setRenderTarget(prev);renderer.autoClear=ac;lg._tx.dispose();lg._tx=null;}/* (its texture let go at once: no GPU memory kept for it) */
/* draw one sign into slot k: [icon][words] (or [words][icon]), measured so the face is sized to its contents and never stretched.
   Records r.cw (the used width in px), r.ix (the icon square's x, -1 if none), r.tx0/r.tx1 (the words' span) */
/* a lettered sign (signart.js): its face, or the board that hangs by it, drawn on a clear canvas; the slot's alpha carries its cover, as a logo's */
const sgCss=sp=>sp.gf?z=>gfCss(sp,z):z=>(FT[sp.f]||FT.serif)[0].replace('%',z);
function paintLettered(k,r,hang){const sp=r.sp,sg=r.sg,g=slotG;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,SW,SH);const up=t=>sp.gf?gfUp(sp,t):t;let c;
  if(hang){const f=paintHang(r,sp,sg,SW,SH,sgCss(sp),up);r.hx=[f.w,f.h];c=f.c;}else{const f=paintFace(r,sp,sg,SW,SH,sgCss(sp),up,sp.gf?sp.gf[4]||0:0);r.cw=f.x1-f.x0;r.x0=f.x0;r.ix=-1;r.tx0=f.tx0;r.tx1=f.tx1;c=f.c;}
  g.drawImage(c,0,0);if(k<0)return c;slotT.needsUpdate=true;_pos.set((k%COLS)*SW,Math.floor(k/COLS)*SH);renderer.copyTextureToTexture(_pos,slotT,RT.texture);coverLogo(k,0,0,c);}
function paintSlot(k,r){if(r.sg){paintLettered(k,r,false);return;}const sp=r.sp,g=slotG,open=r.open,col=sp.c||'#ff4030',c2=sp.c2||col;const f=FT[sp.f]||FT.sans,kind=f[2],mode=sp.st||'fill';
  if(!qC){qC=document.createElement('canvas');qC.width=SW/4;qC.height=SH/4;qG=qC.getContext('2d');eC=document.createElement('canvas');eC.width=SW/8;eC.height=SH/8;eG=eC.getContext('2d');}
  if(sp.gf){paintOwn(k,r);return;}
  if(!qC){qC=document.createElement('canvas');qC.width=SW/4;qC.height=SH/4;qG=qC.getContext('2d');eC=document.createElement('canvas');eC.width=SW/8;eC.height=SH/8;eG=eC.getContext('2d');}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,SW,SH);
  const icon=sp.i?iconPath(sp.i):null,mono=!icon&&sp.pj==='disc';const hasI=!!(icon||mono),IW=hasI?SH:0,pad=10,gap=hasI?4:0,fr=sp.bk==='frame'?8:0;
  const lines=String(sp.t||r.name).split('\n').slice(0,2),two=lines.length>1,sub=sp.t2?String(sp.t2):'';
  let s=Math.round(SH*(two?0.4:sub?0.5:0.62)*f[1]);const fs=z=>f[0].replace('%',z);g.font=fs(s);
  let tw=Math.max(...lines.map(l=>g.measureText(l).width));const room=SW-IW-gap-pad*2-fr*2;
  if(tw*0.62>room&&s>16){s=Math.max(16,Math.floor(s*room/(tw*0.62)));g.font=fs(s);tw=Math.max(...lines.map(l=>g.measureText(l).width));}/* (squeezed to 62% at most, then smaller) */
  const kx=Math.min(1,room/Math.max(1,tw)),twx=tw*kx;let sw2=0,s2=Math.round(s*0.42),k2=1;if(sub){g.font=FT.sans[0].replace('%',s2);const m2=g.measureText(sub).width;k2=Math.min(1,room/Math.max(1,m2));sw2=m2*k2;}
  const cw=Math.min(SW,Math.ceil(IW+gap+Math.max(twx,sw2)+pad*2+fr*2)),x0=Math.floor((SW-cw)/2);
  const iL=sp.ip!=='r',ix=hasI?(iL?x0+fr:x0+cw-IW-fr):-1,tx0=hasI&&iL?ix+IW+gap:x0+pad+fr,tx1=tx0+Math.max(twx,sw2);
  r.cw=cw;r.x0=x0;r.ix=ix;r.tx0=Math.max(x0,tx0-pad*0.5);r.tx1=Math.min(x0+cw,tx1+pad*0.5);
  const mx=(tx0+tx1)/2,ys=two?[SH*0.3,SH*0.72]:sub?[SH*0.42]:[SH*0.53],frame=fr?new Path2D(rrectPath(x0+4,6,cw-8,SH-12,14)):null;
  const draw=gg=>{gg.lineJoin='round';gg.lineCap='round';gg.textAlign='center';gg.textBaseline='middle';
    if(frame)tubePath(gg,frame,c2,3.2);
    if(hasI){const cx=ix+IW/2,cy=SH/2;
      if(sp.pj==='disc'){const p=new Path2D();p.arc(cx,cy,IW*0.46,0,PI*2);tubePath(gg,p,c2,3.2);}
      if(icon){const sc=(sp.pj==='disc'?IW*0.56:IW*0.84)/100;gg.save();gg.translate(cx-50*sc,cy-50*sc);gg.scale(sc,sc);tubePath(gg,icon,c2,(sp.i==='siren'||sp.i==='grapes'?3.6:4.6)/sc);gg.restore();}
      else{gg.font=fs(Math.round(IW*0.5));tubeText(gg,lines[0].trim().charAt(0).toUpperCase(),cx,cy+2,IW*0.5,c2,kind,mode);}}
    gg.font=fs(s);lines.forEach((l,i)=>{gg.save();gg.translate(mx,ys[i]);gg.scale(kx,1);tubeText(gg,l,0,0,s,col,kind,mode);gg.restore();});
    if(sub){gg.font=FT.sans[0].replace('%',s2);gg.save();gg.translate(mx,SH*0.82);gg.scale(k2,1);tubeText(gg,sub,0,0,s2,c2,'n','fill');gg.restore();}};
  glowAndUpload(k,r,draw);}
/* the glow (the drawing made small and blown up), the crisp drawing over it, then the slot copied into the atlas */
function glowAndUpload(k,r,draw,blade){const g=slotG;if(!qC){qC=document.createElement('canvas');qC.width=SW/4;qC.height=SH/4;qG=qC.getContext('2d');eC=document.createElement('canvas');eC.width=SW/8;eC.height=SH/8;eG=eC.getContext('2d');}
  {PASS=0;qG.setTransform(1,0,0,1,0,0);qG.globalAlpha=1;qG.globalCompositeOperation='source-over';qG.fillStyle='#000';qG.fillRect(0,0,SW/4,SH/4);qG.setTransform(0.25,0,0,0.25,0,0);draw(qG);
    eG.drawImage(qC,0,0,SW/8,SH/8);g.imageSmoothingEnabled=true;g.globalCompositeOperation='lighter';const vh=r.vin&&VIN;g.globalAlpha=vh?0.62:0.4;g.drawImage(eC,0,0,SW,SH);g.globalAlpha=vh?0.5:0.36;g.drawImage(qC,0,0,SW,SH);/* (a faint halo: the letters read crisp on their plate; the area's vintage tubes a softer, wider one) */
    g.globalCompositeOperation='source-over';g.globalAlpha=1;PASS=1;draw(g);}
  PASS=1;if(k<0)return;/* (a preview: drawn, not stored) */const tu=performance.now();slotT.needsUpdate=true;_pos.set((k%COLS)*SW,Math.floor(k/COLS)*SH);renderer.copyTextureToTexture(_pos,slotT,RT.texture);
  /* a logo is a lightbox, not a tube (2026-12-01): its artwork in its own colours covers the plate behind it. The atlas's alpha carries that cover
     (1 - coverage: every canvas copy is opaque, so the neon stays added light); matFace blends ONE, 1-a */
  if(r._oc){const tc=performance.now();coverLogo(k,r._oc[0],r._oc[1],r._oc[2]);ST.covers++;ST.covMs+=performance.now()-tc;}
  ST.upMs+=performance.now()-tu;if(blade){OWNER[k]=BO+r.id;r.bpainted=k;return;}OWNER[k]=r.id;r.painted=k;r.pOpen=r.open;}
function rrectPath(x,y,w,h,r){return `M${x+r} ${y} H${x+w-r} A${r} ${r} 0 0 1 ${x+w} ${y+r} V${y+h-r} A${r} ${r} 0 0 1 ${x+w-r} ${y+h} H${x+r} A${r} ${r} 0 0 1 ${x} ${y+h-r} V${y+r} A${r} ${r} 0 0 1 ${x+r} ${y} Z`;}
// ---------------------------------------------------------------- the signs of their own (Old Port, the piers, the Cité Multimédia: data/signs_unique.py)
/* each one's own Google Font (sp.gf = [family, weight, italic, case, letter-spacing em, kind]): asked for when the sign is first wanted, subset
   to the letters it draws (&text=), so a face costs a few kB. The family is used by no other sign */
const GFS=new Map();const LS_OK=typeof CanvasRenderingContext2D!=='undefined'&&'letterSpacing' in CanvasRenderingContext2D.prototype;
const gfUp=(sp,t)=>sp.gf[3]==='u'?String(t).toLocaleUpperCase('fr-CA'):String(t);
function gfFam(sp){const k=sp.gf[5]||'n';return '"'+sp.gf[0]+'",'+(k==='s'?'"Snell Roundhand",cursive':k==='b'?'Impact,"Arial Black",sans-serif':k==='f'?'Georgia,serif':'"Helvetica Neue",Arial,sans-serif');}
function gfCss(sp,z){return (sp.gf[2]?'italic ':'')+sp.gf[1]+' '+z+'px '+gfFam(sp);}
function gfText(sp){if(sp._gt)return sp._gt;const s=new Set(gfUp(sp,(sp.t||'')+(sp.t2||'')+(sp.mk&&sp.mk.m||'')).replace(/\n/g,''));s.add(' ');return sp._gt=[...s].sort().join('');}
function gfReady(sp){const fam=sp.gf[0];const st=GFS.get(fam);if(st===2)return true;
  if(!st){GFS.set(fam,1);const ok=()=>GFS.set(fam,2);
    try{const l=document.createElement('link');l.rel='stylesheet';
      l.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(fam).replace(/%20/g,'+')+':ital,wght@'+(sp.gf[2]?1:0)+','+sp.gf[1]+'&text='+encodeURIComponent(gfText(sp))+'&display=block';
      l.onload=()=>{document.fonts.load(gfCss(sp,40),gfText(sp)).then(ok,ok);};l.onerror=ok;document.head.appendChild(l);}catch(e){ok();}
    setTimeout(ok,8000);}/* (a face that never comes: its fallback is drawn) */
  return false;}
/* the logo (sp.lo, assets/logos: a sanitised SVG or a PNG of 256 px at most), loaded once; lit for neon once per size (lightLogo), kept for the last few */
const LOGOS=new Map();let logoLRU=[];
function logoReady(sp){if(!sp.lo)return true;let L=LOGOS.get(sp.lo);if(L)return L.st>=2;
  if(!hasMedia('assets/logos/'+sp.lo)){LOGOS.set(sp.lo,{st:3,img:null,bmp:null,cv:null,key:''});return true;}/* (no logo files on this copy: the designed mark, as for a logo that fails to load) */
  L={st:1,img:new Image(),bmp:null,cv:null,key:''};LOGOS.set(sp.lo,L);L.img.decoding='async';L.img.onerror=()=>{L.st=3;};
  L.img.onload=()=>{/* drawn to its size on the sign off the main thread (an SVG's rasterising can take tens of ms) */const [w,h]=logoSize(sp,L);
    createImageBitmap(L.img,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'}).then(b=>{L.bmp=b;L.st=2;},()=>{L.st=2;});};
  L.img.src='assets/logos/'+sp.lo;return false;}
function logoSize(sp,L){const [bw,bh]=logoBox(sp);const iw=L.img.naturalWidth||256,ih=L.img.naturalHeight||256;const k=Math.min(bw/iw,bh/ih);return [Math.max(1,Math.round(iw*k)),Math.max(1,Math.round(ih*k))];}
const hexRGB=h=>{_col.set(h);return [Math.round(_col.r*255),Math.round(_col.g*255),Math.round(_col.b*255)];};
/* light the logo for the night: plate, dark words on a light plate (the words lit, the plate faint); neg, light words on a dark plate (the words lit, the plate a faint glow); cut, a lit cut-out in its own colours (dark ink lit in the tint, the rest brightened); mono, the shape in its
   colour (white details stay white-hot when lw); tube, its outline traced as tube, the inside faint */
function lightLogo(c,sp){const g=c.getContext('2d',{willReadFrequently:true}),W=c.width,Hh=c.height,d=g.getImageData(0,0,W,Hh),p=d.data;const [tr,tg,tb]=hexRGB(sp.lc||sp.c||'#ffffff');let lk=sp.lk||'cut';
  if(lk==='tube'){let n=0,c2=0;for(let o=0;o<p.length;o+=4){if(p[o+3]<110)continue;n++;const mx=Math.max(p[o],p[o+1],p[o+2]);if(mx>60&&(mx-Math.min(p[o],p[o+1],p[o+2]))/mx>0.35)c2++;}if(n&&c2/n>0.25)lk='cut';}/* (a line logo in colour, Couche-Tard's: its artwork, not one tube) */
  if(lk==='tube'){const N=W*Hh,A=new Uint8Array(N),T=new Uint8Array(N),E=new Uint8Array(N),rr=Math.max(2,Math.round(Math.min(W,Hh)/30));for(let i=0;i<N;i++)A[i]=p[i*4+3]>110?1:0;
    /* erosion by a (2rr+1) square, separable, by running counts of empty pixels (outside counts as empty) */
    const Z=new Int32Array(Math.max(W,Hh)+1);
    for(let y=0;y<Hh;y++){Z[0]=0;for(let x=0;x<W;x++)Z[x+1]=Z[x]+(A[y*W+x]?0:1);for(let x=0;x<W;x++){const a=x-rr,b=x+rr;T[y*W+x]=(a<0||b>=W)?0:(Z[b+1]-Z[a]===0?1:0);}}
    for(let x=0;x<W;x++){Z[0]=0;for(let y=0;y<Hh;y++)Z[y+1]=Z[y]+(T[y*W+x]?0:1);for(let y=0;y<Hh;y++){const a=y-rr,b=y+rr;E[y*W+x]=(a<0||b>=Hh)?0:(Z[b+1]-Z[a]===0?1:0);}}
    for(let i=0;i<N;i++){const o=i*4;if(!p[o+3])continue;p[o]=tr;p[o+1]=tg;p[o+2]=tb;if(A[i]&&E[i])p[o+3]=46;else if(!A[i])p[o+3]=p[o+3]>>1;}}
  else for(let o=0;o<p.length;o+=4){if(!p[o+3])continue;const r=p[o],gg=p[o+1],b=p[o+2],mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),L=0.2126*r+0.7152*gg+0.0722*b,sat=mx?(mx-mn)/mx:0;
    if(lk==='neg'){if(L>140){const w=0.35*(L-140)/115;p[o]=tr+(255-tr)*w;p[o+1]=tg+(255-tg)*w;p[o+2]=tb+(255-tb)*w;}else{p[o]=tr;p[o+1]=tg;p[o+2]=tb;p[o+3]=Math.round(p[o+3]*0.1);}}
    else if(lk==='plate'){if(L>170&&sat<0.35){p[o]=tr;p[o+1]=tg;p[o+2]=tb;p[o+3]=Math.round(p[o+3]*0.1);}else if(L<90&&sat<0.4){p[o]=Math.min(255,tr+40);p[o+1]=Math.min(255,tg+40);p[o+2]=Math.min(255,tb+40);}else if(mx<238){const k=238/Math.max(1,mx);p[o]=Math.min(255,r*k);p[o+1]=Math.min(255,gg*k);p[o+2]=Math.min(255,b*k);}}
    else if(lk==='mono'){if(sp.lw&&L>200&&sat<0.16){p[o]=p[o+1]=p[o+2]=255;}else{p[o]=tr;p[o+1]=tg;p[o+2]=tb;}}
    else if(L<72&&sat<0.4){p[o]=tr;p[o+1]=tg;p[o+2]=tb;}
    else{const k=mx<238?238/Math.max(1,mx):1;p[o]=Math.min(255,r*k);p[o+1]=Math.min(255,gg*k);p[o+2]=Math.min(255,b*k);}}/* (its own colours, only brought up to a lit panel's brightness: 2026-12-01, a deep red lifted toward white read salmon, and McDonald's red and yellow ran into one orange) */
  g.putImageData(d,0,0);c._a=lk!=='tube';}/* (its coverage: the lightbox hides the plate behind it, glowAndUpload) */
/* the logo's box on the face: a wordmark across it (full), a symbol in the icon square (mark) */
function logoBox(sp){const fr=sp.bk==='frame'?8:0;if(sp.lm==='full')return [SW-20-fr*2,Math.round(SH*(sp.t2?0.6:0.82))];const s=Math.round(SH*(sp.pj==='disc'?0.6:0.86));return [sp.pj==='disc'?s:Math.round(SH*1.6),s];}/* (a symbol a little wider than tall gets a wider square) */
function logoCanvas(sp,make){const L=LOGOS.get(sp.lo);if(!L||L.st!==2)return null;const [w,h]=logoSize(sp,L),key=w+'x'+h+(sp.lk||'')+(sp.lc||sp.c);
  if(L.cv&&L.key===key)return L.cv;if(!make)return null;if(L.cv&&L.cv._tx)L.cv._tx.dispose();
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(L.bmp||L.img,0,0,w,h);lightLogo(c,sp);L.cv=c;L.key=key;
  logoLRU=logoLRU.filter(x=>x!==L);logoLRU.push(L);if(logoLRU.length>48){const o=logoLRU.shift();if(o.cv&&o.cv._tx)o.cv._tx.dispose();o.cv=null;o.key='';}return c;}
/* the words, fitted: the size from the letters' own height (every face is drawn as tall as the band allows), squeezed to 62% at most, then smaller */
function fitWords(g,sp,lines,bandH,room){const ls=sp.gf[4]||0;g.font=gfCss(sp,100);if(LS_OK)g.letterSpacing=(ls*100)+'px';let a=0,dsc=0,tw=0;
  for(const l of lines){const m=g.measureText(l);a=Math.max(a,m.actualBoundingBoxAscent||70);dsc=Math.max(dsc,m.actualBoundingBoxDescent||0);tw=Math.max(tw,m.width);}
  let s=Math.min(SH*0.8,100*bandH/Math.max(20,a+dsc));if(tw*s/100*0.62>room)s=Math.max(12,room/(tw*0.0062));const W1=tw*s/100,kx=Math.min(1,room/Math.max(1,W1));
  return {s,kx,w:W1*kx,a:a*s/100,d:dsc*s/100};}
function wordsAt(gg,sp,txt,cx,cy,F,col,kind){gg.font=gfCss(sp,F.s);if(LS_OK)gg.letterSpacing=((sp.gf[4]||0)*F.s)+'px';gg.save();gg.translate(cx,cy+(F.a-F.d)/2);gg.scale(F.kx,1);tubeText(gg,txt,0,0,F.s,col,kind,sp.st||'fill');gg.restore();if(LS_OK)gg.letterSpacing='0px';}
function paintOwn(k,r){const sp=r.sp,g=slotG,col=sp.c||'#ff4030',c2=sp.c2||col,kind=sp.gf[5]==='s'?'os':'o';
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,SW,SH);
  const fr=sp.bk==='frame'?8:0,pad=10,full=!!(sp.lo&&sp.lm==='full'),logo=sp.lo?logoCanvas(sp,true):null;r._oc=null;
  const lines=gfUp(sp,sp.t||r.name).split('\n').slice(0,2),two=lines.length>1,sub=sp.t2?gfUp(sp,sp.t2):'';
  let cw,x0,draw;
  if(full&&logo){/* the logo is the sign; the small line (if any) under it in the sign's own lettering */
    const F2=sub?fitWords(g,sp,[sub],SH*0.16,SW-pad*2-fr*2):null;cw=Math.min(SW,Math.ceil(Math.max(logo.width,F2?F2.w:0)+pad*2+fr*2));x0=Math.floor((SW-cw)/2);
    const lx=Math.round((SW-logo.width)/2),ly=Math.round(sub?SH*0.08:(SH-logo.height)/2);r.cw=cw;r.x0=x0;r.ix=-1;r.tx0=Math.max(x0,lx-3);r.tx1=Math.min(x0+cw,lx+logo.width+3);
    const frame=fr?new Path2D(rrectPath(x0+4,6,cw-8,SH-12,14)):null;
    draw=gg=>{gg.lineJoin='round';gg.lineCap='round';gg.textAlign='center';gg.textBaseline='alphabetic';if(frame)tubePath(gg,frame,c2,3.2);
      gg.drawImage(logo,lx,ly);if(PASS===1){if(logo._a)r._oc=[lx,ly,logo];else{gg.globalCompositeOperation='lighter';gg.globalAlpha=0.3;gg.drawImage(logo,lx,ly);gg.globalAlpha=1;gg.globalCompositeOperation='source-over';}}
      if(F2)wordsAt(gg,sp,sub,SW/2,SH*0.84,F2,c2,kind);};}
  else{/* the mark (the logo's symbol, or the mark designed for it) in the icon square, the words beside it */
    const mk=!logo&&sp.mk?markPath(sp.mk):null,hasI=!!(logo||mk),IW=hasI?(logo?Math.max(SH,logo.width+12):SH):0,gap=hasI?6:0,room=SW-IW-gap-pad*2-fr*2;const F=fitWords(g,sp,lines,two?SH*0.3:sub?SH*0.42:SH*0.5,room);const F2=sub?fitWords(g,sp,[sub],SH*0.13,room):null;
    cw=Math.min(SW,Math.ceil(IW+gap+Math.max(F.w,F2?F2.w:0)+pad*2+fr*2));x0=Math.floor((SW-cw)/2);
    const iL=sp.ip!=='r',ix=iL?x0+fr:x0+cw-IW-fr,tx0=hasI&&iL?ix+IW+gap:x0+pad+fr,tx1=tx0+Math.max(F.w,F2?F2.w:0);
    r.cw=cw;r.x0=x0;r.ix=hasI?Math.round(ix+IW/2-SH/2):-1;/* (the disc shows the SH square round the mark's centre) */r.tx0=Math.max(x0,tx0-pad*0.5);r.tx1=Math.min(x0+cw,tx1+pad*0.5);
    const mx=(tx0+tx1)/2,ys=two?[SH*0.3,SH*0.7]:sub?[SH*0.4]:[SH*0.5],frame=fr?new Path2D(rrectPath(x0+4,6,cw-8,SH-12,14)):null;const cx=ix+IW/2,cy=SH/2;
    const mc=sp.mc2||c2;let FM=null;
    if(mk&&sp.mk.m){const sc=IW*0.86/100,bz=mk.box[2]*sc;FM=fitWords(g,sp,[gfUp(sp,sp.mk.m)],bz*0.62,bz*0.92);}
    draw=gg=>{gg.lineJoin='round';gg.lineCap='round';gg.textAlign='center';gg.textBaseline='alphabetic';if(frame)tubePath(gg,frame,c2,3.2);
      if(hasI&&sp.pj==='disc'){const p=new Path2D();p.arc(cx,cy,IW*0.46,0,PI*2);tubePath(gg,p,mc,3.2);}
      if(logo){const lx=Math.round(cx-logo.width/2),ly=Math.round(cy-logo.height/2);gg.drawImage(logo,lx,ly);if(PASS===1){if(logo._a)r._oc=[lx,ly,logo];else{gg.globalCompositeOperation='lighter';gg.globalAlpha=0.3;gg.drawImage(logo,lx,ly);gg.globalAlpha=1;gg.globalCompositeOperation='source-over';}}}
      else if(mk){const sc=IW*(sp.pj==='disc'?0.62:0.86)/100,ox=cx-50*sc,oy=cy-50*sc;gg.save();gg.translate(ox,oy);gg.scale(sc,sc);tubePath(gg,mk.frame,mc,3.8/sc);if(mk.orn)tubePath(gg,mk.orn,mc,2.8/sc);
        const [bx,by,bz]=mk.box;if(sp.mk.g){const ic=iconPath(sp.mk.g);if(ic){const k2=bz/100;gg.translate(bx-bz/2,by-bz/2);gg.scale(k2,k2);tubePath(gg,ic,sp.mc||col,3.6/(sc*k2));}}gg.restore();
        if(FM){const [bx,by]=mk.box;wordsAt(gg,sp,gfUp(sp,sp.mk.m),ox+bx*sc,oy+by*sc,FM,sp.mc||col,kind);}}
      lines.forEach((l,i)=>wordsAt(gg,sp,l,mx,ys[i],F,col,kind));
      if(F2)wordsAt(gg,sp,sub,mx,SH*0.83,F2,c2,kind);};}
  glowAndUpload(k,r,draw);}
/* the vintage blade (the Old Port and Old Montréal): the name's letters stacked down a tall board, one to a cell across a slot of their own,
   each drawn squeezed so it stands right on its square on the board (bladeDims) */
function stackText(r){if(r._st!==undefined)return r._st;const sp=r.sp;let t=String(sp.t||r.name).split('\n')[0];t=(sp.gf?gfUp(sp,t):t).toLocaleUpperCase('fr-CA').replace(/[^\p{L}\p{N}&]+/gu,' ').trim();
  if(t.replace(/ /g,'').length>9){const w=t.split(' ').filter(x=>x.length>=3&&!/^(LE|LA|LES|DU|DES|DE|THE|ET|AND)$/.test(x));t=(w.sort((a,b)=>b.length-a.length)[0]||t).slice(0,9);}
  t=t.replace(/ /g,'');return r._st=t.length>=2?t:'';}
function bladeDims(r){const N=Math.max(2,stackText(r).length),bh=r.bh,pitch=(bh-0.24)/N,Lh=pitch*0.84,bw=clamp(Lh*1.08,0.36,r.pj?1.1:0.62);/* (Place Jacques-Cartier's blades run up the storeys, wider) */return {N,pitch,Lh,Lw:bw*0.78,bw};}
function paintStack(k,r){const sp=r.sp,g=slotG,txt=stackText(r),N=txt.length,cw=SW/N,{Lh,Lw}=bladeDims(r),kx=(cw/SH)/(Lw/Lh);const col=sp.c2||sp.c||'#ff4030',kind=sp.gf?(sp.gf[5]==='s'?'os':'o'):(FT[sp.f]||FT.sans)[2];
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,SW,SH);
  const css=z=>sp.gf?gfCss(sp,z):(FT[sp.f]||FT.sans)[0].replace('%',z);g.font=css(100);let a=0,d=0,mw=0;for(const ch of txt){const m=g.measureText(ch);a=Math.max(a,m.actualBoundingBoxAscent||70);d=Math.max(d,m.actualBoundingBoxDescent||0);mw=Math.max(mw,m.width);}
  let s=100*SH*0.74/Math.max(20,a+d);const sx=Math.min(kx,cw*0.86/Math.max(1,mw*s/100));
  const draw=gg=>{gg.lineJoin='round';gg.lineCap='round';gg.textAlign='center';gg.textBaseline='alphabetic';gg.font=css(s);if(LS_OK)gg.letterSpacing='0px';
    for(let i=0;i<N;i++){gg.save();gg.translate(cw*(i+0.5),SH/2+(a-d)*s/200);gg.scale(sx,1);tubeText(gg,txt[i],0,0,s,col,kind,sp.st||'fill');gg.restore();}};
  glowAndUpload(k,r,draw,true);}
/* the slot's sub-rectangle [px0,px1] as u0,u1 and the v of its top and bottom rows */
function subUV(k,px0,px1){const x=(k%COLS)*SW,y=Math.floor(k/COLS)*SH;return [(x+px0+0.5)/AW,(x+px1-0.5)/AW,(y+1.5)/AH,(y+SH-1.5)/AH];}

// ---------------------------------------------------------------- the three merged meshes
/* the boards on their iron arms swing (2026-12-26, the brief: "hanging signs swing"): in the shader, so the whole street of them costs nothing. Each keeps its own
   time, slow with a gust now and then; more of it in rain and storm (SWU.y) */
/* the invented neon round the doors and boards (tubes, marquee bulbs, motifs) is on the Alive layer: off with it, the names stay (2026-12-26) */
let nenA=true;const nenOn=r=>r.nen&&!S_.noAlive;
const SWU={value:new THREE.Vector2(0,1)},SWD='\nattribute vec2 sw;uniform vec2 uSwT;',SWM='\nif(sw.x!=0.0||sw.y!=0.0){float ph=position.x*0.31+position.z*0.27,gu=0.35+0.65*pow(0.5+0.5*sin(uSwT.x*0.23+position.x*0.02),3.0);transformed.xz+=sw*uSwT.y*gu*(0.085*sin(uSwT.x*2.1+ph)+0.03*sin(uSwT.x*3.4+ph*1.7));}';
const matSolid=new THREE.MeshLambertMaterial({vertexColors:true});const _cs=new THREE.Color();/* (em: a plate's enamel lit by its own tubes, so its colour shows at night) */
matSolid.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float em;varying float vEm;'+SWD).replace('#include <begin_vertex>','#include <begin_vertex>\nvEm=em;'+SWM);sh.uniforms.uSwT=SWU;
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vEm;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vEm;')
    .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nif(vEm>0.0){vec3 cp=diffuseColor.rgb*0.7+0.02;reflectedLight.directDiffuse=cp*(1.0-exp(-reflectedLight.directDiffuse/cp));}');};/* (a plate under its own sign's cast light: lit, never washed out behind its letters) */matSolid.customProgramCacheKey=()=>'bizsolid';
const ANIM={uT:uTime};
/* the faces and the glow: added light, dimmed per vertex by the sign's way of being lit (fx: 0 steady, 1 flicker, 2 blink, 3 chase, 4 buzz) */
function animate(m,chase){m.onBeforeCompile=sh=>{sh.uniforms.uT=ANIM.uT;sh.uniforms.winN=GFU.winN;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 fx;varying vec2 vFx;'+SWD).replace('#include <begin_vertex>','#include <begin_vertex>\nvFx=fx;'+SWM);sh.uniforms.uSwT=SWU;
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uT;uniform float winN;varying vec2 vFx;').replace('#include <map_fragment>',`#include <map_fragment>
  ${chase?`float oc=1.0-diffuseColor.a;vec3 raw=diffuseColor.rgb;diffuseColor.rgb=pow(max(raw,vec3(0.0)),vec3(2.2));
  if(oc>0.002)diffuseColor.rgb=mix(diffuseColor.rgb,vFx.x>5.5?pow(raw,vec3(2.2))*mix(1.7,0.7*vColor.r,winN)/max(vColor.r,0.05)/* (by day the sun is on the board, so it is on the letters too) */:raw*clamp(vColor.r*0.8,0.5,1.25)/max(vColor.r,0.05),oc);diffuseColor.a=oc;/* (a logo's lightbox: its colours as drawn, lit about 1.1, not the neon's 1.4 that blew red and yellow into one; a shut shop's at half) */`:''}
  {float md=vFx.x,t=uT+vFx.y*17.0,k=1.0;
   if(md>0.5&&md<1.5){float h=fract(sin(floor(t*9.0)*12.9898+vFx.y*78.233)*43758.5453);float h2=fract(sin(floor(t*0.7)*4.1+vFx.y*9.7)*1375.5);k=h2<0.35?(h<0.18?0.12:(h<0.3?0.55:1.0)):1.0;}
   else if(md>1.5&&md<2.5){k=fract(t*0.5)<0.8?1.0:0.06;}
   else if(md>2.5&&md<3.5){${chase?'float lu=fract(vMapUv.x*4.0);k=0.3+0.7*step(fract(lu*3.0-t*0.9),0.6);':'k=0.8+0.2*sin(t*3.0);'}}
   else if(md>3.5&&md<4.5){k=0.9+0.1*sin(t*97.0);}
   else if(md>4.5&&md<5.5){k=0.28+0.72*step(0.42,fract(vFx.y*2.2-uT*1.1));}
   else if(md>6.5){k=winN;}
   diffuseColor.rgb*=k;}`);};m.customProgramCacheKey=()=>'bizsign'+(chase?1:0);}
let matFace=null;const matGlow=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:true});animate(matGlow,false);
{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.45,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);matGlow.map=new THREE.CanvasTexture(c);}
let meshS=null,meshF=null,meshG=null;
/* (sw: how far each corner goes along x and z for a full radian of swing: a hanging board's, from its hooks (Buf.pv); all else 0) */
class Buf{constructor(fx,em){this.s=[];this.pv=null;this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[];this.f=fx?[]:null;this.e=em?[]:null;this.fx0=0;this.fx1=0;this.em0=0;}
  /* (fy: each corner's own second fx value, a tube's length along it for the marching lights; c0: the first corner's own colour) */
  quad(a,b,c,d,nrm,col,uv,fy){const o=this.p.length/3,Q=[a,b,c,d];for(let j=0;j<4;j++){const q=Q[j];this.p.push(q[0],q[1],q[2]);this.lev(q[1]);this.n.push(nrm[0],nrm[1],nrm[2]);this.c.push(col[0],col[1],col[2]);if(this.f)this.f.push(this.fx0,fy?fy[j]:this.fx1);if(this.e)this.e.push(this.em0);}
    if(uv)this.uv.push(...uv);else this.uv.push(0,0,1,0,1,1,0,1);this.i.push(o,o+1,o+2,o,o+2,o+3);}
  tri(a,b,c,nrm,col,c0){const o=this.p.length/3;let j=0;for(const q of [a,b,c]){const cc=j++===0&&c0?c0:col;this.p.push(q[0],q[1],q[2]);this.lev(q[1]);this.n.push(nrm[0],nrm[1],nrm[2]);this.c.push(cc[0],cc[1],cc[2]);this.uv.push(0,0);if(this.f)this.f.push(this.fx0,this.fx1);if(this.e)this.e.push(this.em0);}this.i.push(o,o+1,o+2);}
  lev(y){const v=this.pv;if(v){const l=Math.max(0,v[0]-y);this.s.push(v[1]*l,v[2]*l);}else this.s.push(0,0);}
  pack(){return {s:new Float32Array(this.s),p:new Float32Array(this.p),n:new Float32Array(this.n),c:new Float32Array(this.c),uv:new Float32Array(this.uv),f:this.f?new Float32Array(this.f):null,e:this.e?new Float32Array(this.e):null,i:new Uint32Array(this.i)};}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));if(this.f)g.setAttribute('fx',new THREE.Float32BufferAttribute(this.f,2));g.setIndex(this.i);g.computeBoundingSphere();return g;}}
/* a box in the sign's frame: centre at (u along the wall, y, v out of it), size (su,sy,sv) */
function box(B,F,u,y,v,su,sy,sv,col){const {x,z,tx,tz,nx,nz}=F;const P=(a,b,c)=>[x+tx*(u+a)+nx*(v+c),y+b,z+tz*(u+a)+nz*(v+c)];const hu=su/2,hy=sy/2,hv=sv/2;
  B.quad(P(-hu,-hy,hv),P(hu,-hy,hv),P(hu,hy,hv),P(-hu,hy,hv),[nx,0,nz],col);B.quad(P(hu,-hy,-hv),P(-hu,-hy,-hv),P(-hu,hy,-hv),P(hu,hy,-hv),[-nx,0,-nz],col);
  B.quad(P(hu,-hy,hv),P(hu,-hy,-hv),P(hu,hy,-hv),P(hu,hy,hv),[tx,0,tz],col);B.quad(P(-hu,-hy,-hv),P(-hu,-hy,hv),P(-hu,hy,hv),P(-hu,hy,-hv),[-tx,0,-tz],col);
  B.quad(P(-hu,hy,hv),P(hu,hy,hv),P(hu,hy,-hv),P(-hu,hy,-hv),[0,1,0],col);B.quad(P(-hu,-hy,-hv),P(hu,-hy,-hv),P(hu,-hy,hv),P(-hu,-hy,hv),[0,-1,0],col);}
/* a disc standing out from the wall (its face across the wall's normal): a 14-sided slab, rim and both faces */
function disc(B,F,u,y,v,rad,th,col){const {x,z,tx,tz,nx,nz}=F,N=14;const P=(a,yy,s)=>[x+tx*(u+s)+nx*(v+a),y+yy,z+tz*(u+s)+nz*(v+a)];
  for(let i=0;i<N;i++){const a0=i/N*PI*2,a1=(i+1)/N*PI*2;const c0=Math.cos(a0)*rad,s0=Math.sin(a0)*rad,c1=Math.cos(a1)*rad,s1=Math.sin(a1)*rad;
    for(const s of [-1,1])B.tri(P(0,0,s*th/2),s>0?P(c0,s0,s*th/2):P(c1,s1,s*th/2),s>0?P(c1,s1,s*th/2):P(c0,s0,s*th/2),[tx*s,0,tz*s],col);
    const cm=Math.cos((a0+a1)/2),sm=Math.sin((a0+a1)/2);B.quad(P(c0,s0,-th/2),P(c1,s1,-th/2),P(c1,s1,th/2),P(c0,s0,th/2),[nx*cm,sm,nz*cm],col);}}
const _c=new THREE.Color();const rgb=(h,k=1)=>{_c.set(h);return [_c.r*k,_c.g*k,_c.b*k];};
const BKC={box:'#121318',wood:'#3a2616',brass:'#8a6a30',raceway:'#26272c',awning:'#6a1a22'};
const FXN={flicker:1,blink:2,chase:3,buzz:4};

/* one sign's geometry into the three buffers */
/* a lettered sign's board, its letters, its lamps, and the board hung out by it on an iron arm (signart.js) */
const cone=(S,F,u,y,v,r,h,col)=>{const {x,z,tx,tz,nx,nz}=F,N=7,P=(a,yy,b)=>[x+tx*(u+a)+nx*(v+b),y+yy,z+tz*(u+a)+nz*(v+b)];for(let i=0;i<N;i++){const a0=i/N*PI*2,a1=(i+1)/N*PI*2,am=(a0+a1)/2,cm=Math.cos(am)*0.8,sm=Math.sin(am)*0.8;S.tri(P(0,h,0),P(Math.cos(a1)*r,0,Math.sin(a1)*r),P(Math.cos(a0)*r,0,Math.sin(a0)*r),[tx*cm+nx*sm,0.6,tz*cm+nz*sm],col);S.tri(P(0,h*0.7,0),P(Math.cos(a0)*r,0,Math.sin(a0)*r),P(Math.cos(a1)*r,0,Math.sin(a1)*r),[0,-1,0],[0.5,0.46,0.4]);}};
const IRONC=[0.018,0.018,0.02],SGM={gold:'#d2a448',copper:'#bd7446',brass:'#b88e44',steel:'#a4aaae',bronze:'#6e4c2a',black:'#1c1d20',white:'#e4e2da',pewter:'#8a8e8c',cream:'#e6dabc',sage:'#b4c2a4',straw:'#d8b868',sky:'#a8c2cc',rose:'#d0a094',ink:'#1b1a1a',oxblood:'#5c1418',navy:'#152848',green:'#173a28',umber:'#3c2616',plum:'#3e1c3a',cut:'#6a6458'};
function emitLettered(r,S,Fc,G){const sg=r.sg,k=r.slot,F=r,lit=r.open,H=r.h+0.04,yc=r.y0+r.bot+r.h/2,b=sg.b,A=SGM[sg.fg]||sg.mt||'#d8c8a0',em=sg.lamp==='none'?0.13:lit?0.2:0.1;Fc.fx1=G.fx1=0;Fc.fx0=G.fx0=0;
  const asp=r.cw/SH,[u0,u1,vt,vbt]=subUV(k,r.x0,r.x0+r.cw),Wmax=r.sw-0.06;const two=String(r.sp.t||'').includes('\n'),osh=b==='enamel'?sg.sh:two?'rect'/* (two lines fill the board to its corners) */:sg.sh==='swell'?'tab':sg.sh==='notch'?'ticket':'rect';let h,w,W,dy=0,Hb=H;const PC=rgb(sg.bg),AC=rgb(A),DK=rgb(sg.bg,0.5);
  if(b==='enamel'){let ih,W0,s;[ih,dy,W0,s]=plateFit(osh,H);h=ih/0.72;w=h*asp;W=W0+w*0.94*s;if(W>Wmax){const q=Math.max(0.2,(Wmax-W0)/(w*0.94*s));h*=q;w*=q;W=Math.min(Wmax,W0+w*0.94*s);Hb=Math.max(0.3,H*(0.45+0.55*q));[ih,dy]=plateFit(osh,Hb);}W=Math.max(W,Hb*1.05);}
  else{h=H*(b==='stone'?0.94:0.98);w=h*asp;const lim=Wmax-(b==='metal'||b==='halo'?0.16:0.3);if(w>lim){const q=lim/w;h*=q;w=lim;if(q<0.7&&sg.sh!=='full')Hb=H*(0.3+q);}W=sg.sh==='full'||b==='stone'?Wmax:Math.min(Wmax,w+0.42);if(W>w*2.6+1.2&&b!=='stone')W=w*2.6+1.2;}
  const o=plateOutline(osh,W,Hb);let front;
  if(b==='stone'){S.em0=em*0.6;slab(S,F,o,0,yc,0.0,0.1,PC,S.em0);S.em0=em*0.6;box(S,F,0,yc+Hb/2+0.035,0.075,W+0.08,0.07,0.15,rgb(sg.bg,1.1));box(S,F,0,yc-Hb/2-0.02,0.065,W+0.05,0.04,0.13,rgb(sg.bg,0.92));for(const q of [-1,1])box(S,F,q*(W/2-0.16),yc,0.102,0.012,Hb*0.94,0.006,DK);S.em0=0;front=0.102;}
  else if(b==='box'){const e=lit?(lumOf(sg.bg)>0.6?0.5:0.75):0.08;slab(S,F,grow(o,0.035),0,yc,0.0,0.16,[0.05,0.05,0.055],0);slab(S,F,o,0,yc,0.02,0.15,PC,e,rgb(sg.bg,1.12));front=0.172;}
  else if(b==='enamel'){slab(S,F,grow(o,0.028),0,yc,0.0,0.05,AC,em);slab(S,F,o,0,yc,0.012,0.045,PC,em+0.05,rgb(sg.bg,1.08));ring(S,F,grow(o,-0.03),grow(o,-0.044),0,yc,0.0585,AC,em);for(const q of [-1,1])if(W>0.9){S.em0=0;box(S,F,q*(W/2-0.05),yc,0.064,0.022,0.022,0.012,[0.5,0.42,0.22]);}front=0.06;}
  else if(b==='metal'||b==='halo'){slab(S,F,grow(o,0.012),0,yc,0.0,0.05,DK,0);slab(S,F,o,0,yc,0.008,0.055,PC,em,rgb(sg.bg,1.06));if(sg.orn==='bars')for(const q of [-1,1])box(S,F,0,yc+q*(Hb/2-0.02),0.066,W-0.1,0.012,0.008,AC);front=0.066;}
  else{/* a painted timber board: its frame moulding, a gilt or painted lining */slab(S,F,grow(o,0.035),0,yc,0.0,0.055,rgb(sg.bg,0.62),em*0.8);slab(S,F,grow(o,0.012),0,yc,0.006,0.062,rgb(sg.bg,1.35),em*0.8);slab(S,F,o,0,yc,0.01,0.05,PC,em,rgb(sg.bg,1.07));ring(S,F,grow(o,-0.032),grow(o,-0.046),0,yc,0.0615,AC,em);if(sg.orn==='bars'||sg.orn==='rule')ring(S,F,grow(o,-0.056),grow(o,-0.061),0,yc,0.0615,AC,em);front=0.062;}
  /* an ornament at each end where the board runs well past the name */
  {const gap=(W-w)/2;if(gap>0.42&&b!=='stone'&&b!=='box'&&b!=='enamel'){const un=W/2-Math.min(gap*0.5,0.5),z=Math.min(0.12,Hb*0.2);S.em0=em;for(const q of [-1,1]){const u=q*un;
      if(sg.orn==='diamond')slab(S,F,[[0,-z],[z*0.7,0],[0,z],[-z*0.7,0]],u,yc,front-0.004,0.012,AC,em);else if(sg.orn==='flourish'){ribbon(S,F,curl(0,0,z,q),u,yc,front+0.004,0.018,AC,em);ribbon(S,F,curl(0,0,z,-q),u-q*z*2.1,yc,front+0.004,0.018,AC,em);}
      else if(sg.orn==='stars'){const st=starPts(0,0,z,5);ribbon(S,F,st,u,yc,front+0.004,0.016,AC,em);}else if(sg.orn==='leaf'){for(const e of [-0.6,0,0.6]){const L=[];for(let i=0;i<=8;i++){const t=i/8,wd=Math.sin(t*PI)*z*0.34;L.push([Math.sin(e)*t*z*1.7+wd*Math.cos(e),t*z*1.7*Math.cos(e)-wd*Math.sin(e)-z*0.8]);}for(let i=8;i>=0;i--){const t=i/8,wd=Math.sin(t*PI)*z*0.34;L.push([Math.sin(e)*t*z*1.7-wd*Math.cos(e),t*z*1.7*Math.cos(e)+wd*Math.sin(e)-z*0.8]);}ribbon(S,F,L,u,yc,front+0.004,0.012,AC,em);}}
      else if(sg.orn==='rule')box(S,F,u,yc,front+0.003,Math.min(gap*0.7,0.7),0.016,0.006,AC);else if(sg.orn==='scallop')for(let i=-1;i<2;i++)ribbon(S,F,Array.from({length:7},(_,j)=>[i*z*0.9+Math.cos(PI*j/6)*z*0.45,Math.sin(PI*j/6)*z*0.45-z*0.2]),u,yc,front+0.004,0.014,AC,em);}S.em0=0;}}
  const {x,z,tx,tz,nx,nz}=F,P=(a,yy,vv)=>[x+tx*a+nx*vv,yy,z+tz*a+nz*vv],cy=yc+dy*0.6,off=front+0.012,WARM='#ffd09a';
  Fc.fx0=6;{const c=lit?[1,1,1]:[0.55,0.55,0.55];Fc.quad(P(-w/2,cy-h/2,off),P(w/2,cy-h/2,off),P(w/2,cy+h/2,off),P(-w/2,cy+h/2,off),[nx,0,nz],c,[u0,vbt,u1,vbt,u1,vt,u0,vt]);}
  /* its light, by night: swan-neck lamps, a brass picture light, a hidden strip, the glow behind the letters */
  Fc.fx0=G.fx0=7;if(lit){const top=yc+Hb/2;
    if(b==='halo')G.quad(P(-w*0.6,cy-h*0.62,front+0.004),P(w*0.6,cy-h*0.62,front+0.004),P(w*0.6,cy+h*0.62,front+0.004),P(-w*0.6,cy+h*0.62,front+0.004),[nx,0,nz],rgb(sg.tk<0.5?'#ffcf94':sg.tk<0.75?'#fff0d8':'#ffb870',0.62),POOLUV);
    if(sg.lamp==='goose'){const n=Math.max(1,Math.round(W/1.5));for(let i=0;i<n;i++){const u=(i+0.5)*W/n-W/2;G.quad(P(u-W/n*0.62,yc-Hb*0.75,front+0.006),P(u+W/n*0.62,yc-Hb*0.75,front+0.006),P(u+W/n*0.62,top+0.25,front+0.006),P(u-W/n*0.62,top+0.25,front+0.006),[nx,0,nz],rgb(WARM,0.34),POOLUV);Fc.quad(P(u-0.05,top+0.115,0.33),P(u+0.05,top+0.115,0.33),P(u+0.05,top+0.115,0.43),P(u-0.05,top+0.115,0.43),[0,-1,0],[2.2,1.7,1.1],POOLUV);}}
    else if(sg.lamp!=='none')G.quad(P(-W*0.56,yc-Hb*0.8,front+0.006),P(W*0.56,yc-Hb*0.8,front+0.006),P(W*0.56,top+0.3,front+0.006),P(-W*0.56,top+0.3,front+0.006),[nx,0,nz],rgb(WARM,0.3),POOLUV);
    {const gw=W*0.5+1.3,Pg=(a,vv)=>{const p=P(a,0,vv);p[1]=OFS(p[0],p[2])+0.04;return p;};G.quad(Pg(-gw,0.3),Pg(-gw,5.6),Pg(gw,5.6),Pg(gw,0.3),[0,1,0],rgb(WARM,0.24),POOLUV);}}
  Fc.fx0=G.fx0=0;{const top=yc+Hb/2,MT=sg.tk<0.5?IRONC:rgb('#7a5a2a');if(sg.lamp==='goose'){const n=Math.max(1,Math.round(W/1.5));for(let i=0;i<n;i++){const u=(i+0.5)*W/n-W/2;box(S,F,u,top+0.02,0.04,0.06,0.09,0.05,MT);box(S,F,u,top+0.16,0.06,0.018,0.24,0.018,MT);box(S,F,u,top+0.27,0.21,0.018,0.018,0.32,MT);box(S,F,u,top+0.235,0.37,0.018,0.08,0.018,MT);cone(S,F,u,top+0.12,0.38,0.085,0.1,MT);}}
    else if(sg.lamp==='bar'){box(S,F,0,top+0.03,0.13,W*0.6,0.04,0.045,rgb('#9a7434'));for(const q of [-0.24,0.24])box(S,F,q*W,top+0.03,0.065,0.02,0.02,0.13,rgb('#6a4e22'));}/* (close over the board: it looked like a loose rod in the air) */}
  /* the board hung out: a wrought arm, its scroll, the board on two links, painted on both sides */
  if(r.blade&&r.bslot>=0&&r.hx){const hb=sg.hb,hw=r.pj?0.98:r.big?0.86:0.7,hh=hw*hangAsp(hb),bu=r.bu,bv=0.22+hw/2,ya=Math.min(r.y0+r.by+r.bh/2-0.1,r.y0+r.by-r.bh/2+hh+0.5),yb=ya-0.12-hh/2,ln=bv+hw/2+0.08,BG=rgb(hb.bg),BA=rgb(SGM[hb.fg]||'#d8c8a0');
    box(S,F,bu,ya,ln/2,0.03,0.03,ln,IRONC);box(S,F,bu,ya-0.08,0.015,0.07,0.52,0.03,IRONC);
    const ow=hb.sh==='swallow'?[[-hw/2,-hh/2],[0,-hh/2+hw*0.24],[hw/2,-hh/2],[hw/2,hh/2],[-hw/2,hh/2]]:plateOutline(hb.sh,hw,hh);
    for(const s of [-1,1]){/* (each side's frame turned the same way round, or its plates would face inwards) */const Fb={x:x+tx*bu,z:z+tz*bu,tx:-s*nx,tz:-s*nz,nx:tx*s,nz:tz*s},W2=(q,cx,cy2)=>ribbon(S,Fb,q.map(p=>[-s*p[0],p[1]]),-s*cx,cy2,0.009,0.022,IRONC,0);
      if(hb.br===0){W2(curl(0,0,0.13,1),0.17,ya-0.15);W2(curl(0,0,0.08,-1),0.2,ya+0.1);}else if(hb.br===1){box(S,F,bu,ya+0.17,0.2,0.016,0.016,0.4,IRONC);W2([[0.03,0.34],[ln*0.55,0.02]],0,ya);W2(curl(0,0,0.07,1),ln-0.02,ya+0.07);}else if(hb.br===2){W2(curl(0,0,0.11,1),0.16,ya+0.12);W2(curl(0,0,0.09,-1),0.42,ya+0.1);W2(curl(0,0,0.06,1),0.6,ya+0.07);}else{W2([[0.03,-0.3],[0.1,-0.12],[0.24,-0.03]],0,ya);W2(curl(0,0,0.055,1),ln,ya+0.055);}
      S.pv=Fc.pv=[ya,tx,tz];slab(S,Fb,grow(ow,0.022),-s*bv,yb,-0.002,0.014,BA,0.12);slab(S,Fb,ow,-s*bv,yb,0.0,0.02,BG,0.14,rgb(hb.bg,1.1));ring(S,Fb,grow(ow,-0.022),grow(ow,-0.032),-s*bv,yb,0.0215,BA,0.14);
      const X0=(r.bslot%COLS)*SW,Y0=Math.floor(r.bslot/COLS)*SH,U=(a,c)=>[(X0+a)/AW,(Y0+c)/AH],[pw,ph]=r.hx,L=bv+s*hw/2,R=bv-s*hw/2,Q=(vv,yy)=>[x+tx*(bu+s*0.026)+nx*vv,yy,z+tz*(bu+s*0.026)+nz*vv];
      Fc.fx0=6;Fc.quad(Q(L,yb-hh/2),Q(R,yb-hh/2),Q(R,yb+hh/2),Q(L,yb+hh/2),[tx*s,0,tz*s],lit?[1,1,1]:[0.6,0.6,0.6],[...U(1,1),...U(1,ph-1),...U(pw-1,ph-1),...U(pw-1,1)]);Fc.fx0=0;S.pv=Fc.pv=null;}
    S.pv=[ya,tx,tz];for(const q of [-0.3,0.3])box(S,F,bu,ya-0.075,bv+q*hw,0.012,0.11,0.012,IRONC);S.pv=null;box(S,F,bu,ya,ln+0.02,0.05,0.05,0.05,IRONC);}
  r.pw=W;r.ph=Hb;r.pcy=yc;if(nenOn(r))entrance(Fc,G,r);}
function emit(r,S,Fc,G){if(r.sg){emitLettered(r,S,Fc,G);return;}const sp=r.sp,k=r.slot,F=r,y0=r.y0,lit=r.open,vin=r.vin&&VIN,fc=lit?(vin?[1.62,1.62,1.62]:[1.4,1.4,1.4]):[0.42,0.42,0.42];/* (over 1: the tubes feed the bloom; a shut shop leaves its sign on low, no glow on the pavement) */const bk=sp.bk==='window'?'none':sp.bk||'box';/* (lettering on the glass: on a plate over the fascia now, as every sign) */
  const fxm=lit?(FXN[sp.fx]||0):0,seed=hash(r.name);Fc.fx0=fxm;Fc.fx1=seed;G.fx0=fxm===3?4:fxm;G.fx1=seed;
  // the backing (a dark fascia band, an awning's valance), the plate on it, the face on the plate: sized to what was drawn (never stretched)
  const asp=r.cw/SH;const [u0,u1,vt,vb]=subUV(k,r.x0,r.x0+r.cw);let yc=y0+r.bot+r.h/2,vb0=0.02,env=r.h+0.06;const bc=rgb(sp.bc||BKC[bk]||BKC.box,1);
  if(bk==='awning'){/* a fabric awning across the front, the plate on its valance */const aw=Math.min(r.sw,Math.max(2.4,r.sw*0.85)),dep=0.95,yf=yc+r.h*0.55,yt=yf+0.5;const {x,z,tx,tz,nx,nz}=F;
    const P=(a,yy,vv)=>[x+tx*a+nx*vv,yy,z+tz*a+nz*vv];S.quad(P(-aw/2,yf,dep),P(aw/2,yf,dep),P(aw/2,yt,0.05),P(-aw/2,yt,0.05),[nx*0.6,0.8,nz*0.6],bc);
    S.quad(P(aw/2,yf,dep),P(-aw/2,yf,dep),P(-aw/2,yt,0.05),P(aw/2,yt,0.05),[-nx*0.6,-0.8,-nz*0.6],[bc[0]*0.5,bc[1]*0.5,bc[2]*0.5]);
    box(S,F,0,yf-r.h*0.55,dep,aw,r.h*1.1+0.04,0.03,bc);for(const s of [-1,1])S.quad(P(s*aw/2,yf-r.h*1.1,0.05),P(s*aw/2,yf-r.h*1.1,dep),P(s*aw/2,yf,dep),P(s*aw/2,yt,0.05),[tx*s,0,tz*s],bc);
    vb0=dep+0.02;env=r.h*1.05;yc=yf-r.h*0.55;}
  const PL=plate(S,Fc,G,r,yc,bk==='box'?0.14:vb0,asp,env*(sp.sz||1),r.sw-(bk==='box'?0.1:0));
  if(bk==='box'){const bw=r.big?Math.min(r.sw,PL.W+2.4):r.sw;/* (a big chain's band framed round its plate, not the length of the block) */box(S,F,0,yc,0.07,bw+0.16,r.h+0.14,0.14,bc);box(S,F,0,yc+r.h/2+0.1,0.08,bw+0.24,0.05,0.2,[bc[0]*0.7,bc[1]*0.7,bc[2]*0.7]);}
  const w=PL.w,h=PL.h,off=PL.off;yc=PL.yc;
  if(vin){/* the vintage dress: chasing marquee bulbs round the plate (some), a neon motif of its trade beside it where there is room */
    if(nenOn(r)&&hash(r.name+'|mq')<0.42)bulbs(Fc,F,shut(grow(PL.o,0.1)).map(p=>[p[0],PL.cy+p[1]]),PL.vb+0.06,0.17,lit);
    const MOT_T={cafe:['cup','croissant','teapot'],bar:['cocktail','beer','wine'],resto:['fork','wine','chef','pizza'],hotel:['star','crown','key2'],gallery:['palette','frame','brush'],care:['lotus','scissors','heart'],office:['star','globe'],shop:['star','diamond','heart','gift']}[r.cat]||['star'];
    const mot=MOT_T[Math.floor(hash(r.name+'|mt')*MOT_T.length)],ms=clamp(PL.H*0.9,0.34,0.62),room=(r.sw-PL.W)/2;
    if(nenOn(r)&&room>=ms+0.12&&hash(r.name+'|ms')<0.75){const sd=hash(r.name+'|sd')<0.5?-1:1;motifAt(Fc,F,mot,sd*(PL.W/2+0.06+ms/2),PL.cy,ms,PL.vb+0.06,rgb(sp.c2||sp.c,lit?1.5:0.5));}}
  {const {x,z,tx,tz,nx,nz}=F,P=(a,yy)=>[x+tx*a+nx*off,yy,z+tz*a+nz*off];Fc.quad(P(-w/2,yc-h/2),P(w/2,yc-h/2),P(w/2,yc+h/2),P(-w/2,yc+h/2),[nx,0,nz],fc,[u0,vb,u1,vb,u1,vt,u0,vt]);}
  // what sticks out from the wall: a blade (the words, reading up it) or a round disc (the icon), on iron arms
  const pj=r.blade&&sp.pj!=='none'?(sp.pj==='disc'&&r.ix>=0?'disc':'blade'):null;
  if(pj){const bu=r.bu,{x,z,tx,tz,nx,nz}=F;
    if(pj==='disc'){const rad=r.big?clamp(r.bh*0.34,0.6,0.9):clamp(r.bh*0.3,0.32,0.5),/* (McDonald's arches: a big disc you see down the street) */dy=y0+r.by+r.bh/2-rad-0.25,dv=0.35+rad;
      box(S,F,bu,dy+rad+0.12,(dv+rad+0.1)/2,0.04,0.04,dv+rad+0.1,[0.05,0.05,0.055]);for(const s of [-1,1])box(S,F,bu,dy+rad+0.06,dv+s*rad*0.6,0.02,0.12,0.02,[0.05,0.05,0.055]);
      S.em0=E_R;disc(S,F,bu,dy,dv,rad+0.035,0.06,rgb(sp.rc||'#c8ccd4'));S.em0=E_P;disc(S,F,bu,dy,dv,rad,0.07,rgb(sp.pc||sp.bc||'#16171c'));S.em0=0;const [a0,a1,at,ab]=subUV(k,r.ix,r.ix+SH);
      for(const s of [-1,1]){const a=bu+s*0.0365,P=(vv,yy)=>[x+tx*a+nx*vv,yy,z+tz*a+nz*vv];const v0=dv-rad,v1=dv+rad;
        Fc.quad(P(s>0?v1:v0,dy-rad),P(s>0?v0:v1,dy-rad),P(s>0?v0:v1,dy+rad),P(s>0?v1:v0,dy+rad),[tx*s,0,tz*s],fc,[a0,ab,a1,ab,a1,at,a0,at]);}
      if(lit){const bc2=rgb(sp.c2||sp.c,0.3);for(const s of [-1,1]){const Q=(vv,yy)=>[x+tx*(bu+s*0.001)+nx*vv,yy,z+tz*(bu+s*0.001)+nz*vv];/* (in the disc's middle: a halo round it, not a wash over its face) */G.quad(Q(dv-rad*1.9,dy-rad*1.9),Q(dv+rad*1.9,dy-rad*1.9),Q(dv+rad*1.9,dy+rad*1.9),Q(dv-rad*1.9,dy+rad*1.9),[tx*s,0,tz*s],bc2,POOLUV);}}}
    else if(vin&&r.bslot>=0){/* the vintage blade: a tall board, its letters stacked down it, bulbs chasing round its edge, a star on top for some */
      const bh=r.bh,D=bladeDims(r),bw=D.bw,by=y0+r.by,bv=0.25+bw/2+0.15,txt=stackText(r),N=txt.length;
      for(const s of [-1,1])box(S,F,bu,by+s*(bh/2-0.12),0.1+(bv+bw/2)/2-0.05,0.035,0.035,bv+bw/2,[0.05,0.05,0.055]);
      S.em0=E_R;box(S,F,bu,by,bv,0.06,bh+0.18,bw+0.18,rgb(sp.rc||'#c8ccd4'));S.em0=E_P;box(S,F,bu,by,bv,0.07,bh+0.1,bw+0.1,rgb(sp.pc||'#101116'));S.em0=0;
      const cw=SW/N,x0s=(r.bslot%COLS)*SW,y0s=Math.floor(r.bslot/COLS)*SH,vt=(y0s+1.5)/AH,vbb=(y0s+SH-1.5)/AH;
      for(const s of [-1,1]){const a=bu+s*0.0365,P=(vv,yy)=>[x+tx*a+nx*vv,yy,z+tz*a+nz*vv];
        for(let i=0;i<N;i++){const yc2=by+bh/2-0.12-D.pitch*(i+0.5),u0=(x0s+cw*i+0.5)/AW,u1=(x0s+cw*(i+1)-0.5)/AW,v0=bv+s*D.Lw/2,v1=bv-s*D.Lw/2;/* (read left to right from either side) */
          Fc.quad(P(v0,yc2-D.Lh/2),P(v1,yc2-D.Lh/2),P(v1,yc2+D.Lh/2),P(v0,yc2+D.Lh/2),[tx*s,0,tz*s],fc,[u0,vbb,u1,vbb,u1,vt,u0,vt]);}}
      for(const s of [-1,1]){const Fb={x:x+tx*(bu+s*0.04),z:z+tz*(bu+s*0.04),tx:nx,tz:nz,nx:tx*s,nz:tz*s},hw2=bw/2+0.06,hh2=bh/2+0.06;
        if(nenOn(r))bulbs(Fc,Fb,[[bv-hw2,by-hh2],[bv+hw2,by-hh2],[bv+hw2,by+hh2],[bv-hw2,by+hh2],[bv-hw2,by-hh2]],0,0.15,lit);
        if(hash(r.name+'|st')<0.55)tube(Fc,Fb,starPts(bv,by+hh2+0.26,0.17),0,0.075,rgb(sp.c,lit?1.5:0.5),false);}
      if(lit){const bc2=rgb(sp.c,0.36);const Q=(a,yy,vv)=>[x+tx*(bu+a)+nx*vv,yy,z+tz*(bu+a)+nz*vv];for(const s of [-1,1])G.quad(Q(s*0.001,by-bh*0.95,bv-1.2),Q(s*0.001,by-bh*0.95,bv+1.2),Q(s*0.001,by+bh*0.95,bv+1.2),Q(s*0.001,by+bh*0.95,bv-1.2),[tx*s,0,tz*s],bc2,POOLUV);}}
    else{const bh=r.bh,bw=bh/5.2,by=y0+r.by,bv=0.25+bw/2+0.15;
      for(const s of [-1,1])box(S,F,bu,by+s*(bh/2-0.12),0.1+(bv+bw/2)/2-0.05,0.035,0.035,bv+bw/2,[0.05,0.05,0.055]);
      S.em0=E_R;box(S,F,bu,by,bv,0.06,bh+0.18,bw+0.18,rgb(sp.rc||'#c8ccd4'));S.em0=E_P;box(S,F,bu,by,bv,0.07,bh+0.1,bw+0.1,rgb(sp.pc||'#101116'));S.em0=0;
      /* the words only (no icon), reading up the board: as long as they need, centred on it */
      const [a0,a1,at,ab]=subUV(k,r.tx0,r.tx1);const tasp=(r.tx1-r.tx0)/SH;let L=bw*tasp,Wd=bw;if(L>bh){L=bh;Wd=bh/tasp;}
      for(const s of [-1,1]){const a=bu+s*0.0365,P=(vv,yy)=>[x+tx*a+nx*vv,yy,z+tz*a+nz*vv];const v0=bv-Wd/2,v1=bv+Wd/2;
        const vo=s>0?at:ab,vi=s>0?ab:at;Fc.quad(P(v0,by-L/2),P(v1,by-L/2),P(v1,by+L/2),P(v0,by+L/2),[tx*s,0,tz*s],fc,[a0,vi,a0,vo,a1,vo,a1,vi]);}
      if(lit){const bc2=rgb(sp.c,0.3);const Q=(a,yy,vv)=>[x+tx*(bu+a)+nx*vv,yy,z+tz*(bu+a)+nz*vv];for(const s of [-1,1])G.quad(Q(s*0.001,by-bh*0.9,bv-0.9),Q(s*0.001,by-bh*0.9,bv+0.9),Q(s*0.001,by+bh*0.9,bv+0.9),Q(s*0.001,by+bh*0.9,bv-0.9),[tx*s,0,tz*s],bc2,POOLUV);}}}
  // the glow: a pool of the sign's colour on the pavement (open only; the wash round the plate is plate()'s), then the neon round the way in
  {const {x,z,tx,tz,nx,nz}=F;const v=Math.max(0.02,off-0.01);const P=(a,yy,vv=v)=>[x+tx*a+nx*vv,yy,z+tz*a+nz*vv];
    if(lit){const gw=w*0.55+(vin?2.2:1.5),gd=vin?3.8:3.2,g0=0.3,Pg=(a,vv)=>{const p=P(a,0,vv);p[1]=OFS(p[0],p[2])+0.04;return p;};G.quad(Pg(-gw,g0),Pg(-gw,g0+gd*2),Pg(gw,g0+gd*2),Pg(gw,g0),[0,1,0],rgb(sp.c,vin?0.62:0.5),POOLUV);}/* (each corner on the pavement under it: streets slope) */}
  if(nenOn(r))entrance(Fc,G,r);}

// ---------------------------------------------------------------- the plate behind the words (data/signs_build.py pl, pc, rc) and the neon round the way in (en, ec)
/* every sign's words and mark stand on a plate of its own: an enamel, stained wood, iron or lacquer board (pc, its own light making its colour show at night),
   a shape (rect round pill oval arch shield banner oct tab ticket), a border (rim bevel neon double studs gilt thin) in its rim colour rc, an ornament
   (finial rosettes brackets stars scrolls bar crest dots). All of it goes into the three merged meshes: no mesh or material of its own */
const E_P=0.8,E_R=0.5;
/* the plate's outline, counter-clockwise [u,y] round its centre */
function plateOutline(sh,W,H){const o=[],hw=W/2,hh=H/2;const arc=(cx,cy,r1,r2,a0,a1,n)=>{for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push([cx+Math.cos(a)*r1,cy+Math.sin(a)*r2]);}};
  switch(sh){
    case 'round':{const r=Math.min(0.12,H*0.28);arc(hw-r,-hh+r,r,r,-PI/2,0,4);arc(hw-r,hh-r,r,r,0,PI/2,4);arc(-hw+r,hh-r,r,r,PI/2,PI,4);arc(-hw+r,-hh+r,r,r,PI,PI*1.5,4);break;}
    case 'pill':{const r=Math.min(hh,hw);arc(hw-r,0,r,hh,-PI/2,PI/2,10);arc(-hw+r,0,r,hh,PI/2,PI*1.5,10);break;}
    case 'oval':arc(0,0,hw,hh,0,PI*2,36);o.pop();break;
    case 'arch':{const rise=Math.min(H*0.3,W*0.2),yb=hh-rise,R=(hw*hw+rise*rise)/(2*rise),cy=hh-R,a0=Math.atan2(yb-cy,hw),a1=PI-a0;o.push([-hw,-hh],[hw,-hh],[hw,yb]);
      for(let i=1;i<16;i++){const a=a0+(a1-a0)*i/16;o.push([Math.cos(a)*R,cy+Math.sin(a)*R]);}o.push([-hw,yb]);break;}
    case 'shield':{const pd=Math.min(H*0.32,W*0.18),c=Math.min(0.08,H*0.15);o.push([0,-hh],[hw,-hh+pd],[hw,hh-c],[hw-c,hh],[-hw+c,hh],[-hw,hh-c],[-hw,-hh+pd]);break;}
    case 'banner':{const n=Math.min(0.22,H*0.45);o.push([-hw,-hh],[hw,-hh],[hw-n,0],[hw,hh],[-hw,hh],[-hw+n,0]);break;}
    case 'oct':{const c=Math.min(0.13,H*0.3);o.push([-hw+c,-hh],[hw-c,-hh],[hw,-hh+c],[hw,hh-c],[hw-c,hh],[-hw+c,hh],[-hw,hh-c],[-hw,-hh+c]);break;}
    case 'tab':{const th=H*0.2,tw=Math.min(W*0.4,Math.max(0.5,W*0.25)),yb=hh-th,c=th*0.7;o.push([-hw,-hh],[hw,-hh],[hw,yb],[tw/2+c,yb],[tw/2,hh],[-tw/2,hh],[-tw/2-c,yb],[-hw,yb]);break;}
    case 'ticket':{const r=Math.min(0.1,H*0.22);arc(hw,-hh,r,r,PI,PI/2,4);arc(hw,hh,r,r,PI*1.5,PI,4);arc(-hw,hh,r,r,0,-PI/2,4);arc(-hw,-hh,r,r,PI/2,0,4);break;}
    default:o.push([-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]);}
  return o;}
/* where the words fit on a plate H tall: [inner height, its centre's offset, W = W0 + inner width × s] */
function plateFit(sh,H){switch(sh){case 'round':return [H-0.1,0,0.22,1];case 'oct':return [H-0.12,0,0.24,1];case 'pill':return [H-0.1,0,H*0.8,1];case 'oval':return [H*0.66,0,0.04,1/0.74];
  case 'arch':return [H*0.7-0.08,-H*0.15,0.16,1];case 'shield':return [H*0.68-0.08,H*0.16,0.16,1];case 'banner':return [H-0.1,0,2*Math.min(0.22,H*0.45)+0.1,1];case 'tab':return [H*0.8-0.08,-H*0.1,0.16,1];
  case 'ticket':return [H-0.1,0,2*Math.min(0.1,H*0.22)+0.08,1];default:return [H-0.1,0,0.16,1];}}
/* an outline grown (d>0) or shrunk (d<0) along its corners' mitres */
function grow(o,d){const n=o.length,r=[];for(let i=0;i<n;i++){const a=o[(i+n-1)%n],b=o[i],c=o[(i+1)%n];const e1x=b[0]-a[0],e1y=b[1]-a[1],e2x=c[0]-b[0],e2y=c[1]-b[1],l1=Math.hypot(e1x,e1y)||1,l2=Math.hypot(e2x,e2y)||1;
  const n1x=e1y/l1,n1y=-e1x/l1,n2x=e2y/l2,n2y=-e2x/l2;let mx=n1x+n2x,my=n1y+n2y;const ml=Math.hypot(mx,my)||1;mx/=ml;my/=ml;const k=Math.min(2.2,1/Math.max(0.45,mx*n1x+my*n1y));r.push([b[0]+mx*d*k,b[1]+my*d*k]);}return r;}
const shut=o=>o.concat([o[0]]);
/* a flat board of outline o: its face (a fan, the centre a little brighter: lit by its own letters) and its edge */
function slab(S,F,o,cu,cy,v,th,col,em,cc){const {x,z,tx,tz,nx,nz}=F;const P=(u,y,vv)=>[x+tx*(cu+u)+nx*vv,cy+y,z+tz*(cu+u)+nz*vv];S.em0=em;const c=P(0,0,v+th);
  for(let i=0;i<o.length;i++){const a=o[i],b=o[(i+1)%o.length];S.tri(c,P(a[0],a[1],v+th),P(b[0],b[1],v+th),[nx,0,nz],col,cc);
    const ex=b[0]-a[0],ey=b[1]-a[1],l=Math.hypot(ex,ey)||1,su=ey/l,sy=-ex/l;S.quad(P(a[0],a[1],v),P(b[0],b[1],v),P(b[0],b[1],v+th),P(a[0],a[1],v+th),[tx*su,sy,tz*su],col);}S.em0=0;}
/* a flat band between two outlines of the same count (a painted line round the plate) */
function ring(S,F,oa,ob,cu,cy,v,col,em){const {x,z,tx,tz,nx,nz}=F;const P=(u,y)=>[x+tx*(cu+u)+nx*v,cy+y,z+tz*(cu+u)+nz*v];S.em0=em;const n=oa.length;
  for(let i=0;i<n;i++){const j=(i+1)%n;S.quad(P(oa[i][0],oa[i][1]),P(oa[j][0],oa[j][1]),P(ob[j][0],ob[j][1]),P(ob[i][0],ob[i][1]),[nx,0,nz],col);}S.em0=0;}
/* a flat strip along a polyline (iron scrollwork, a bar) */
function ribbon(S,F,pts,cu,cy,v,wd,col,em){const {x,z,tx,tz,nx,nz}=F;const P=(u,y)=>[x+tx*(cu+u)+nx*v,cy+y,z+tz*(cu+u)+nz*v];S.em0=em;
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ox=-dy/l*wd/2,oy=dx/l*wd/2;S.quad(P(a[0]-ox,a[1]-oy),P(b[0]-ox,b[1]-oy),P(b[0]+ox,b[1]+oy),P(a[0]+ox,a[1]+oy),[nx,0,nz],col);}S.em0=0;}
/* a neon tube along a polyline [[u,y],...] (u along the wall from the sign's centre, y in the world) at v out from the sign's plane, wd wide with its glow:
   a strip facing the street, mitred at the bends, mapped across the tube slot; a fin across it for the views along the wall; chase: the lights march along it */
function tube(B,F,pts,v,wd,col,fin=true,chase=false){const n=pts.length;if(n<2)return;const {x,z,tx,tz,nx,nz}=F,hw=wd/2;const P=(u,y,vv)=>[x+tx*u+nx*vv,y,z+tz*u+nz*vv];
  const cl=Math.hypot(pts[0][0]-pts[n-1][0],pts[0][1]-pts[n-1][1])<1e-4;const off=[],ar=[0];for(let i=1;i<n;i++)ar.push(ar[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  for(let i=0;i<n;i++){const a=i>0?pts[i-1]:cl?pts[n-2]:null,b=pts[i],c=i<n-1?pts[i+1]:cl?pts[1]:null;let d1x=a?b[0]-a[0]:0,d1y=a?b[1]-a[1]:0,d2x=c?c[0]-b[0]:0,d2y=c?c[1]-b[1]:0;
    const l1=Math.hypot(d1x,d1y),l2=Math.hypot(d2x,d2y);if(l1>1e-6){d1x/=l1;d1y/=l1;}if(l2>1e-6){d2x/=l2;d2y/=l2;}if(l1<=1e-6){d1x=d2x;d1y=d2y;}if(l2<=1e-6){d2x=d1x;d2y=d1y;}
    let mx=-(d1y+d2y),my=d1x+d2x;const ml=Math.hypot(mx,my);if(ml<1e-4){mx=-d1y;my=d1x;}else{mx/=ml;my/=ml;}const k=Math.min(2.4,1/Math.max(0.42,mx*-d1y+my*d1x));off.push([mx*hw*k,my*hw*k]);}
  const f0=B.fx0;if(chase)B.fx0=5;const UV=[TU,TV0,TU,TV0,TU,TV1,TU,TV1];
  for(let i=0;i<n-1;i++){const p=pts[i],q=pts[i+1],o0=off[i],o1=off[i+1],fy=chase?[ar[i],ar[i+1],ar[i+1],ar[i]]:null;
    B.quad(P(p[0]-o0[0],p[1]-o0[1],v),P(q[0]-o1[0],q[1]-o1[1],v),P(q[0]+o1[0],q[1]+o1[1],v),P(p[0]+o0[0],p[1]+o0[1],v),[nx,0,nz],col,UV,fy);
    if(fin)B.quad(P(p[0],p[1],v-hw),P(q[0],q[1],v-hw),P(q[0],q[1],v+hw),P(p[0],p[1],v+hw),[nx,0,nz],col,UV,fy);}
  B.fx0=f0;}
/* marquee bulbs along a polyline (in tube()'s frame, v out from it): a warm dot every 16 cm, lit in turn so they chase (fx 5) */
function bulbs(B,F,pts,v,sz,lit){const {x,z,tx,tz,nx,nz}=F,P=(u,y)=>[x+tx*u+nx*v,y,z+tz*u+nz*v],f0=B.fx0;B.fx0=lit?5:0;const c=lit?[1.9,1.5,1.0]:[0.4,0.32,0.22],h=sz/2;let acc=0,i=0;
  for(let j=0;j<pts.length-1;j++){const a=pts[j],b=pts[j+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);while(acc<L){const t=acc/L,u=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,fy=i*0.152;
    B.quad(P(u-h,y-h),P(u+h,y-h),P(u+h,y+h),P(u-h,y+h),[nx,0,nz],c,POOLUV,[fy,fy,fy,fy]);acc+=0.16;i++;}acc-=L;}B.fx0=f0;}
const starPts=(cx,cy,R,n=5)=>{const o=[];for(let i=0;i<=n*2;i++){const a=PI/2+i*PI/n,r=i%2?R*0.42:R;o.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}return o;};
const curl=(cx,cy,R,s)=>{const o=[];for(let i=0;i<=22;i++){const t=i/22,a=PI*0.5+t*PI*2.6,r=R*(1-t*0.72);o.push([cx+s*Math.cos(a)*r,cy+Math.sin(a)*r]);}return o;};
/* a trade's motif: neonicons.js line drawing (100×100, y down) as polylines, sampled once into neonmotifs.js (in a page: for each ICON_SRC path,
   SVGPathElement.getPointAtLength every 1.5 units, a new stroke at each jump, near-straight points dropped); here as [[x,y],...] lists */
const MOT=new Map();
function motif(id){let m=MOT.get(id);if(m!==undefined)return m;const s=MOTIF[id];m=s?s.map(f=>{const o=[];for(let i=0;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o;}):null;MOT.set(id,m);return m;}
function motifAt(Fc,F,id,cu,cy,sz,v,col){const m=motif(id);if(!m)return;const k=sz/100;for(const l of m)tube(Fc,F,l.map(p=>[cu+(p[0]-50)*k,cy-(p[1]-50)*k]),v,Math.max(0.07,sz*0.17),col,false);}

/* the plate: its size from what the slot holds (the words' share of the slot's height, cf), the room (r.h tall, r.sw wide), its shape; returns the face's w, h,
   centre y and v */
function plate(S,Fc,G,r,yc,vb,asp,env,Wroom){const sp=r.sp,pl=sp.pl||['rect','rim','none','iron'],sh=pl[0],bd=pl[1],orn=pl[2],F=r;
  const PC=rgb(sp.pc||sp.bc||'#16171c'),RC=rgb(sp.rc||'#c8ccd4'),C2=rgb(sp.ec?sp.ec[1]:sp.c2||sp.c||'#ffffff',r.open?1.5:0.55),PCc=rgb(mixHex(sp.pc||'#16171c',sp.c||'#ffffff',0.05),1.15);
  const two=String(sp.t||'').includes('\n'),cf=sp.lo&&sp.lm==='full'?(sp.t2?0.92:0.84):r.ix>=0?0.88:two?0.84:sp.t2?0.8:0.6;
  const side=/^(rosettes|brackets|stars|scrolls|dots)$/.test(orn)?0.24:0,top=/^(finial|crest)$/.test(orn)?0.11:0,bot=orn==='bar'?0.06:0;
  let H=Math.max(0.3,env-top-bot);const Wmax=Math.max(0.8,Wroom-2*side);let [ih,dy,W0,s]=plateFit(sh,H);
  const cfr=Math.max(0.5,(r.cw-16)/r.cw);let h=ih/cf,w=h*asp,iw=w*cfr,W=W0+iw*s;
  if(W>Wmax){const k=Math.max(0.2,(Wmax-W0)/(iw*s));h*=k;w*=k;iw*=k;H=Math.max(0.3,H-(1-k)*ih*0.9);[ih,dy,W0,s]=plateFit(sh,H);W=Math.min(Wmax,W0+iw*s);}
  W=Math.max(W,sh==='oval'||sh==='pill'?H*1.3:H*0.9);
  const cy=yc-top/2+bot/2,o=plateOutline(sh,W,H);let front=vb+0.05;
  /* the border */
  if(bd==='bevel'){slab(S,F,grow(o,0.05),0,cy,vb,0.03,RC,E_R);slab(S,F,grow(o,0.022),0,cy,vb+0.008,0.036,PC.map(c=>c*0.5),E_P);slab(S,F,o,0,cy,vb+0.016,0.036,PC,E_P,PCc);front=vb+0.052;}
  else if(bd==='neon'){slab(S,F,grow(o,0.018),0,cy,vb,0.03,PC.map(c=>c*0.45),E_P);slab(S,F,o,0,cy,vb+0.006,0.04,PC,E_P,PCc);front=vb+0.046;}
  else if(bd==='gilt'){slab(S,F,grow(o,0.075),0,cy,vb,0.035,rgb('#e0b850'),E_R);slab(S,F,o,0,cy,vb+0.01,0.04,PC,E_P,PCc);front=vb+0.05;ring(S,F,grow(o,-0.03),grow(o,-0.046),0,cy,front+0.002,RC,E_R*1.4);}
  else if(bd==='thin'){slab(S,F,grow(o,0.022),0,cy,vb,0.03,RC,E_R);slab(S,F,o,0,cy,vb+0.008,0.04,PC,E_P,PCc);front=vb+0.048;}
  else{slab(S,F,grow(o,0.045),0,cy,vb,0.035,RC,E_R);slab(S,F,o,0,cy,vb+0.01,0.04,PC,E_P,PCc);/* rim, double, studs */}
  if(bd==='neon'||bd==='double')tube(Fc,F,shut(grow(o,-0.05)).map(p=>[p[0],cy+p[1]]),front+0.008,0.12,C2,false);/* (the outline at the plate's height: drawn without it, it lay on the pavement, the ring at Le Palais de Marrakech) */
  if(bd==='studs'){const g=grow(o,0.024);let acc=0.15;for(let i=0;i<g.length;i++){const a=g[i],b=g[(i+1)%g.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(acc<l){const t=acc/l;S.em0=E_R*1.6;box(S,F,a[0]+(b[0]-a[0])*t,cy+a[1]+(b[1]-a[1])*t,vb+0.05,0.035,0.035,0.025,RC);acc+=0.3;}acc-=l;}S.em0=0;}
  /* the ornament */
  const hw=W/2,hh=H/2;
  if(orn==='finial'){const q=[];for(let i=0;i<=10;i++){const a=PI*i/10;q.push([Math.cos(a)*0.12,Math.sin(a)*0.1]);}slab(S,F,q,0,cy+hh+0.01,vb,0.04,RC,E_R);}
  else if(orn==='crest'){const d=[[0,-0.06],[0.09,0.02],[0,0.1],[-0.09,0.02]];slab(S,F,d,0,cy+hh+0.04,vb,0.04,RC,E_R);tube(Fc,F,shut(d.map(p=>[p[0]*0.6,cy+hh+0.04+p[1]*0.6])),vb+0.05,0.08,C2,false);}
  else if(orn==='bar')ribbon(S,F,[[-hw*0.7,0],[hw*0.7,0]],0,cy-hh-0.045,vb+0.02,0.035,RC,E_R);
  else if(orn==='rosettes'){for(const sg of [-1,1]){const q=[];for(let i=0;i<12;i++){const a=i/12*PI*2;q.push([Math.cos(a)*0.085,Math.sin(a)*0.085]);}slab(S,F,q,sg*(hw+0.1),cy,vb,0.04,RC,E_R);slab(S,F,q.map(p=>[p[0]*0.45,p[1]*0.45]),sg*(hw+0.1),cy,vb+0.04,0.02,PC,E_P);}}
  else if(orn==='brackets'){for(const sg of [-1,1])ribbon(S,F,curl(0,0,0.09,sg),sg*(hw+0.12),cy,vb+0.02,0.028,RC,E_R);}
  else if(orn==='stars'){for(const sg of [-1,1])tube(Fc,F,starPts(sg*(hw+0.13),cy,0.09),vb+0.03,0.07,C2,false);}
  else if(orn==='scrolls'){for(const sg of [-1,1])tube(Fc,F,curl(sg*(hw+0.12),cy,0.095,sg),vb+0.03,0.07,C2,false);}
  else if(orn==='dots'){for(const sg of [-1,1])for(const yy of [-0.09,0,0.09])tube(Fc,F,[[sg*(hw+0.08+Math.abs(yy)*0.5),cy+yy],[sg*(hw+0.08+Math.abs(yy)*0.5)+0.001,cy+yy+0.025]],vb+0.03,0.075,C2,false);}
  /* the wash of its light on the wall round the plate (behind it) */
  {const vw=r.vin&&VIN,ex=vw?1.15:0.55,ey=vw?0.75:0.35;G.quad(...[[-hw-ex,-hh-ey],[hw+ex,-hh-ey],[hw+ex,hh+ey],[-hw-ex,hh+ey]].map(p=>[F.x+F.tx*p[0]+F.nx*(vb+0.002),cy+p[1],F.z+F.tz*p[0]+F.nz*(vb+0.002)]),[F.nx,0,F.nz],rgb(sp.c,(vw?0.3:0.16)*(r.open?1:0.3)),POOLUV);}
  r.pw=W;r.ph=H;r.pcy=cy;
  return {w,h,yc:cy+dy,off:front+0.012,W,H,o,cy,vb:front};}

/* the neon round its way in, over its own shopfront's openings (world.js r.bays): the door outlined (frame, arch, double, marquee, step, rays, dots, chevron,
   swag), the display windows (outline, corners, sill, arch, or the trade's motif hanging in them), a line along the fascia's foot (underline, pilasters, wave,
   zigzag, stars, beads); ec its colours. Flat on the front, under the sign: nothing out over the pavement */
function entrance(Fc,G,r){const sp=r.sp,en=sp.en;if(!en||!r.bays||!r.bays.length)return;const lit=r.open,kb=lit?1.55:0.62;
  const A=rgb(sp.ec?sp.ec[0]:sp.c||'#ff4030',kb),B=rgb(sp.ec?sp.ec[1]:sp.c2||sp.c||'#ffffff',kb);const [door,win,acc,mot]=en;const f0=Fc.fx0;Fc.fx0=0;
  let gL=1e9,gR=-1e9,dB=null,vM=-9;const glass=[];
  for(const b of r.bays){const [u,v,bw,gw,yg0,ygt,dw,du]=b;const L0=u-gw/2,L1=u+gw/2;gL=Math.min(gL,u-bw/2);gR=Math.max(gR,u+bw/2);vM=Math.max(vM,v);if(dw>0&&!dB)dB=b;
    if(dw>0){if(du-dw/2-L0>0.4)glass.push([L0,du-dw/2,yg0,ygt,v]);if(L1-du-dw/2>0.4)glass.push([du+dw/2,L1,yg0,ygt,v]);}else glass.push([L0,L1,yg0,ygt,v]);}
  const yb=r.bays[0][8],fb=r.fb||Math.max(...r.bays.map(b=>b[5]))+0.5;let tfree=true;
  if(dB){const [,v,,,,ygt,dw,du]=dB,V=v+0.29,e=0.07,l=du-dw/2-e,rr=du+dw/2+e,y1=Math.min(ygt+0.05,fb-0.2),ya=yb+0.06,tz=Math.max(0.15,fb-y1-0.16);/* (a door as tall as the front, no transom: its outline under the line along the fascia) */
    const frame=(ex,c,ch)=>tube(Fc,r,[[l-ex,ya],[l-ex,y1+ex],[rr+ex,y1+ex],[rr+ex,ya]],V,0.17,c,true,ch);
    if(door==='double'){frame(0,A);frame(0.1,B);}
    else if(door==='marquee')frame(0,A,true);
    else if(door==='arch'){const rise=Math.min(tz,0.42,(rr-l)/2);const p=[[l,ya],[l,y1]];for(let i=1;i<16;i++){const a=PI-PI*i/16;p.push([du+Math.cos(a)*(rr-l)/2,y1+Math.sin(a)*rise]);}p.push([rr,y1],[rr,ya]);tube(Fc,r,p,V,0.17,A);tfree=false;}
    else if(door==='step'){const s=Math.min(0.13,tz*0.45),q=(rr-l)/6;tube(Fc,r,[[l,ya],[l,y1],[l+q,y1],[l+q,y1+s],[l+2*q,y1+s],[l+2*q,y1+2*s],[rr-2*q,y1+2*s],[rr-2*q,y1+s],[rr-q,y1+s],[rr-q,y1],[rr,y1],[rr,ya]],V,0.17,A);tfree=false;}
    else if(door==='rays'){frame(0,A);const n=7,R1=Math.min(tz-0.04,0.36),sx=Math.min(2.2,(rr-l)/2/Math.max(0.1,R1));for(let i=0;i<n;i++){const a=PI*(i+0.5)/n;tube(Fc,r,[[du+Math.cos(a)*0.1*sx,y1+0.06+Math.sin(a)*0.1],[du+Math.cos(a)*R1*sx,y1+0.06+Math.sin(a)*R1]],V,0.12,B,false);}tfree=false;}
    else if(door==='dots'){const p=[[l,ya],[l,y1],[rr,y1],[rr,ya]];let j=0;for(let i=0;i<3;i++){const a=p[i],b=p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=i?0.2:0.1;t<L-0.05;t+=0.22){const x=a[0]+(b[0]-a[0])*t/L,y=a[1]+(b[1]-a[1])*t/L;tube(Fc,r,[[x-0.02,y],[x+0.02,y]],V,0.13,j++%2?B:A,false);}}}
    else if(door==='chevron'){frame(0,A);for(let i=0;i<3;i++){const yy=y1+0.1+i*Math.min(0.09,tz*0.3);tube(Fc,r,[[du-0.13,yy+0.07],[du,yy],[du+0.13,yy+0.07]],V,0.11,B,false);}tfree=false;}
    else if(door==='swag'){frame(0,A);const n=Math.max(2,Math.round((rr-l)/0.45)),sw=(rr-l)/n,yt=Math.min(fb-0.12,y1+0.24);for(let i=0;i<n;i++){const p=[];for(let j=0;j<=8;j++){const t=j/8;p.push([l+sw*(i+t),yt-Math.sin(t*PI)*0.08]);}tube(Fc,r,p,V,0.11,B,false);}tfree=false;}
    else frame(0,A);}
  /* the windows */
  for(const [a,b,g0,gt,v] of glass){const V=v+0.29,l=a+0.07,rr=b-0.07,y0=g0+0.06,y1=gt-0.06;
    if(win==='outline')tube(Fc,r,[[l,y0],[rr,y0],[rr,y1],[l,y1],[l,y0]],V,0.13,B,true);
    else if(win==='corners'){const q=Math.min(0.3,(rr-l)*0.3,(y1-y0)*0.25);for(const [cx,cy,sx,sy] of [[l,y0,1,1],[rr,y0,-1,1],[rr,y1,-1,-1],[l,y1,1,-1]])tube(Fc,r,[[cx+sx*q,cy],[cx,cy],[cx,cy+sy*q]],V,0.13,B,true);}
    else if(win==='sill'||win==='motif'){tube(Fc,r,[[l,y0],[rr,y0]],V,0.13,B,true);if(win==='sill')tube(Fc,r,[[l,y1],[rr,y1]],V,0.13,B,true);}
    else if(win==='arch'){const p=[[l,y1-0.3]];for(let i=1;i<16;i++){const t=i/16;p.push([l+(rr-l)*t,y1-0.3+Math.sin(t*PI)*0.26]);}p.push([rr,y1-0.3]);tube(Fc,r,p,V,0.13,B,true);}}
  /* the motif: in each window (motif2), else in the widest (or the transom over the door when there is no window to hang it in) */
  if(mot){const gs=glass.slice().sort((p,q)=>(q[1]-q[0])-(p[1]-p[0]));const use=win==='motif2'?gs.slice(0,4):gs.slice(0,1);let j=0;
    for(const [a,b,g0,gt,v] of use){const sz=Math.min(0.62,(b-a)*0.68,(gt-g0)*0.32);if(sz<0.22)continue;motifAt(Fc,r,mot,(a+b)/2,gt-sz/2-(win==='arch'?0.42:0.2),sz,v+0.25,j++%2?B:A);}
    if(!j&&dB&&tfree){const [,v,,,,ygt,,du]=dB,sz=Math.min(0.32,fb-ygt-0.2);if(sz>0.15)motifAt(Fc,r,mot,du,ygt+0.12+sz/2,sz,v+0.29,B);}}
  /* along the fascia's foot, across the whole front (under the sign's plate) */
  {const V=vM+0.31,ya=fb-0.07,l=gL+0.1,rr=gR-0.1,L=rr-l;
    if(acc==='underline')tube(Fc,r,[[l,ya],[rr,ya]],V,0.14,A,true);
    else if(acc==='pilasters'){for(const x of [gL+0.08,gR-0.08])tube(Fc,r,[[x,yb+0.5],[x,ya]],V,0.14,B,true);}
    else if(acc==='wave'||acc==='zigzag'){const p=[],n=Math.max(4,Math.round(L/(acc==='wave'?0.06:0.15)));for(let i=0;i<=n;i++){const t=i/n,x=l+L*t;p.push([x,ya-0.02+(acc==='wave'?Math.sin(x/0.5*PI*2)*0.045:(i%2?0.045:-0.045))]);}tube(Fc,r,p,V,0.12,A,false);}
    else if(acc==='stars'){const n=Math.max(2,Math.round(L/1.1));for(let i=0;i<n;i++)tube(Fc,r,starPts(l+L*(i+0.5)/n,ya-0.04,0.07),V,0.07,B,false);}
    else if(acc==='beads'){for(let x=l+0.05;x<rr;x+=0.18)tube(Fc,r,[[x-0.015,ya],[x+0.015,ya]],V,0.1,(Math.round((x-l)/0.18)%2)?B:A,false);}}
  Fc.fx0=f0;}

// ---------------------------------------------------------------- the grid of all fronts, and the set round Miko
let GRID=null;const LIVE=new Map();let lastX=1e9,lastZ=1e9,cool=0,dirty=false,pend=0;
function grid(){GRID=new Map();let nb=0;ownNames();BIZSIGNS.forEach((r,i)=>{r.id=i;r.slot=-1;r.painted=-1;r.bslot=-1;r.bpainted=-1;const k=Math.floor(r.x/40)*65536+Math.floor(r.z/40);let a=GRID.get(k);if(!a)GRID.set(k,a=[]);a.push(r);
  r.open=openOf(r);r.sp=specOf(r);if(r.blade)nb++;const tk=tradeKey(r),nn=neonFor(r,tk);r.nen=nn&&!r.own&&(r.pj||/^(bar|club|pub|theatre)$/.test(tk)||hash(r.name+'|ne')<0.4);if(r.own||!nn&&!(r.sp.lo&&hasMedia('assets/logos/'+r.sp.lo)))r.sg=signDesign(r,r.sp);r.Li=r.sg?[(r.sg.b==='halo'?3.8:4.8)*(lumOf(r.sg.bg)>0.4?0.8:1),0.4]:[(nn?12:7)*(r.pj?1.3:1),1.4];});/* (2026-12-22, the owner: "realism ... not looping models and logos of store fronts": a business with no logo file here has a sign lettered for it, signart.js; the neon round doors and windows only at the bars, the clubs, the lit square and a few more) */
  /* the light they cast: each of the area's signs a lamp in the town's light map (a coloured pool on the pavement, a wash up the wall round it; core.js LP)
     and in the ranking that makes the nearest few real point lights (Miko and the people under it lit in its colour); a flickering sign flickers its light */
  /* (2026-11-30, stronger: hung at the sign's foot 1.5 m out, not mid-board 0.9 m out, so more of it reaches the pavement and the road and less piles on the
     wall right behind it; 12 not 5 (blades 6 not 3), out to 9-13 m not 7-11, a gentler fall-off (1.25 not 1.4). A near-white sign casts its second colour if that one has more) */
  const satOf=c=>{_cs.set(c);const mx=Math.max(_cs.r,_cs.g,_cs.b);return mx?(mx-Math.min(_cs.r,_cs.g,_cs.b))/mx:0;};
  let nl=0;if(VIN)for(const r of BIZSIGNS){if(!r.vin||r.pjb)continue;const sp=r.sp,fx=sp.fx==='flicker'?1+Math.floor(hash(r.name+'|fl')*4):sp.fx==='blink'?5:sp.fx==='chase'||sp.fx==='buzz'?13+Math.floor(hash(r.name)*2):-1;
    let lc=r.sg?'#ffcf98':sp.c||'#ff6040';if(!r.sg&&sp.c2&&satOf(lc)<0.3&&satOf(sp.c2)>satOf(lc))lc=sp.c2;
    const pk=r.pj?r.sg?1.15:1.5:1;/* (on Place Jacques-Cartier: bigger signs, more light on the cobbles and the terraces) */const L=addLight(r.x+r.nx*1.5*pk,r.bot,r.z+r.nz*1.5*pk,lc,r.Li[r.open?0:1],clamp(8+r.sw*0.8,9,13)*pk*(r.sg?0.8:1),r.open&&!r.sg?fx:-1);L.sign=1;L.dk=1.25;L.fx=r.sg?-1:fx;r.L=L;nl++;
    if(r.blade&&!r.sg){const bx=r.x+r.tx*(r.bu||0)+r.nx*1.0,bz=r.z+r.tz*(r.bu||0)+r.nz*1.0;const L2=addLight(bx+r.nx*(pk-1),r.pj?Math.min(r.by,r.bot+2):r.by,bz+r.nz*(pk-1),sp.c2||sp.c||'#ff6040',r.open?6*(r.pj?1.7:1):0.7,10*pk,r.open?fx:-1);L2.sign=1;L2.dk=1.25;L2.fx=fx;r.L2=L2;nl++;}}
  const src={};for(const r of BIZSIGNS){const s=(r.sp.src||'').split(':')[0]||'auto';src[s]=(src[s]||0)+1;}
  console.info('[bizsigns]',BIZSIGNS.length,'fronts,',BIZSIGNS.filter(r=>r.open).length,'open now,',nb,'with a blade or disc; designs:',JSON.stringify(src),'; lights cast',nl);}
/* the hour (2026-11-30, daytime.js): on each game hour every business is open or shut by its own hours (or its trade's), on that day of the week;
   one that changed is joined again (its sign full or on low) and its light goes up or down. Before the signs are built, only remembered */
let HR=null;export function setBizHour(h,day){HR=[h,day];if(!GRID)return;let n=0;
  for(const r of BIZSIGNS){let o=bizOpenAt(r.name,h,day);if(o===null)o=defOpenAt(r.cat||'shop',h);if(o===r.open)continue;r.open=o;n++;
    if(r.L){r.L.i=r.Li[o?0:1];r.L.f=o?r.L.fx:-1;}if(r.L2){r.L2.i=o?6*(r.pj?1.7:1):0.7;r.L2.f=o?r.L2.fx:-1;}/* (Place Jacques-Cartier's a size up: grid()) */if(LIVE.has(r.id)){r.g=null;dirty=true;}}
  if(n)console.info('[bizsigns]',n,'opened or shut at',h.toFixed(1),'h');}
/* each sign's geometry is made once (when it gets its slot) and kept; a rebuild only joins the live ones */
function signGeo(r){if(r.g&&r.gSlot===r.slot&&r.gB===r.bslot)return r.g;const t0=performance.now();const S=new Buf(false,true),Fc=new Buf(true),G=new Buf(true);emit(r,S,Fc,G);r.g=[S.pack(),Fc.pack(),G.pack()];r.gSlot=r.slot;r.gB=r.bslot;const d=performance.now()-t0;ST.emits++;ST.emitMs+=d;ST.emitMax=Math.max(ST.emitMax,d);return r.g;}
function join(parts,fx,em){let nv=0,ni=0;for(const q of parts){nv+=q.p.length/3;ni+=q.i.length;}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),U=new Float32Array(nv*2),Sw=new Float32Array(nv*2),Fx=fx?new Float32Array(nv*2):null,E=em?new Float32Array(nv):null,I=new Uint32Array(ni);let ov=0,oi=0;
  for(const q of parts){const v=q.p.length/3;P.set(q.p,ov*3);N.set(q.n,ov*3);C.set(q.c,ov*3);U.set(q.uv,ov*2);Sw.set(q.s,ov*2);if(Fx)Fx.set(q.f,ov*2);if(E)E.set(q.e,ov);for(let j=0;j<q.i.length;j++)I[oi+j]=q.i[j]+ov;ov+=v;oi+=q.i.length;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('sw',new THREE.BufferAttribute(Sw,2));if(Fx)g.setAttribute('fx',new THREE.BufferAttribute(Fx,2));if(E)g.setAttribute('em',new THREE.BufferAttribute(E,1));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();return g;}
const ST={covers:0,covMs:0,paints:0,paintMs:0,paintMax:0,upMs:0,rebuilds:0,rebuildMs:0,rebuildMax:0,emits:0,emitMs:0,emitMax:0};
function rebuild(){const t0=performance.now();const A=[],B2=[],C2=[];for(const r of LIVE.values()){const g=signGeo(r);A.push(g[0]);B2.push(g[1]);C2.push(g[2]);}
  for(const m of [meshS,meshF,meshG])if(m){scene.remove(m);m.geometry.dispose();}
  meshS=new THREE.Mesh(join(A,false,true),matSolid);meshF=new THREE.Mesh(join(B2,true),matFace);meshG=new THREE.Mesh(join(C2,true),matGlow);meshF.renderOrder=3;meshG.renderOrder=3;
  for(const m of [meshS,meshF,meshG]){m.matrixAutoUpdate=false;m.frustumCulled=false;scene.add(m);}SIGNMASK.m=[meshS,meshF,...(SIGNMASK.x||[])];/* (x: hand-built neon, Fly Jin's: world.js) *//* (their plates and faces keep their colours in every look: core.js sgKeep) */
  const dt=performance.now()-t0;ST.rebuilds++;ST.rebuildMs+=dt;ST.rebuildMax=Math.max(ST.rebuildMax,dt);}
/* a free slot: the one freed longest ago (its old sign is the least likely to come back) */
function takeSlot(r){if(r.painted>=0&&OWNER[r.painted]===r.id){const j=FREE.indexOf(r.painted);if(j>=0){FREE.splice(j,1);return [r.painted,false];}}
  const k=FREE.shift();if(k===undefined)return [-1,false];const o=OWNER[k];if(o>=BO){if(BIZSIGNS[o-BO])BIZSIGNS[o-BO].bpainted=-1;}else if(o>=0&&BIZSIGNS[o])BIZSIGNS[o].painted=-1;OWNER[k]=-1;return [k,true];}
/* the stacked blade's slot: its old drawing kept if nobody took it since, else a free one painted (only while a slot is spare: else the old blade) */
function takeBlade(r){if(r.bpainted>=0&&OWNER[r.bpainted]===BO+r.id){const j=FREE.indexOf(r.bpainted);if(j>=0){FREE.splice(j,1);return [r.bpainted,false];}}if(FREE.length<24)return [-1,false];const [k]=takeSlot({painted:-1});return [k,k>=0];}
const _want=[];
export function updateBizSigns(dt){if(!BIZSIGNS.length)return;if(nenA===!!S_.noAlive){nenA=!S_.noAlive;for(const r of BIZSIGNS)if(r.nen)r.g=null;dirty=true;}SWU.value.x+=Math.min(dt,0.1);SWU.value.y+=((S_.noSwing||S_.noAlive?0:S_.storm?2.4:S_.weather==='rain'?1.5:1)-SWU.value.y)*Math.min(1,dt);
  if(!SPECS){if(!specAsked){specAsked=true;fetch('data/signs.json').then(r=>r.json()).then(j=>{SPECS=j.signs||j;},()=>{SPECS={};});}return;}
  if(!GRID){grid();if(HR)setBizHour(HR[0],HR[1]);initAtlas();matFace=new THREE.MeshBasicMaterial({map:RT.texture,vertexColors:true,toneMapped:false,side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});/* (the neon added (a 0), a logo's lightbox laid over (a its cover)) */animate(matFace,true);}
  if(!fontsPre){fontReady('sans');if(cssState===2){fontsPre=true;for(const id in FT)fontReady(id);}}/* (every lettering asked for at once, as soon as the stylesheet is in) */
  /* one job a frame at most: a rebuild (the joined meshes), or up to PER slots drawn within 1.6 ms */
  cool-=dt;const cx=camera.position.x,cz=camera.position.z;if(!dirty&&!more&&cool>0&&Math.hypot(cx-lastX,cz-lastZ)<6)return;
  if(dirty)dirtyT+=dt;if(dirty&&(pend>=16||(!more&&!waitF)||dirtyT>0.6)){dirty=false;pend=0;dirtyT=0;rebuild();return;}/* (signs trickling in while a font loads: joined every 0.6 s, not one by one) */
  if(!more){cool=0.4;lastX=cx;lastZ=cz;}
  // drop the far ones (their slots go back, still holding their drawing), then add the near ones, nearest first
  for(const [id,r] of LIVE)if(Math.hypot(r.x-cx,r.z-cz)>R_OUT){LIVE.delete(id);FREE.push(r.slot);r.slot=-1;if(r.bslot>=0){FREE.push(r.bslot);r.bslot=-1;}r.g=null;dirty=true;}/* (its geometry dropped too: made again, in well under a ms, if it comes back) */
  _want.length=0;const gx=Math.floor(cx/40),gz=Math.floor(cz/40);for(let i=gx-3;i<=gx+3;i++)for(let j=gz-3;j<=gz+3;j++){const a=GRID.get(i*65536+j);if(a)for(const r of a){if(LIVE.has(r.id)||r.pjb/* (2026-12-24, Step 5: a front built in Blender wears its own signs, pjcbuild.js) */)continue;const d=Math.hypot(r.x-cx,r.z-cz);if(d<R_IN){r._d=d;_want.push(r);}}}
  _want.sort((a,b)=>a._d-b._d);let n=0,left=0,waiting=false;const t0=performance.now();
  for(const r of _want){if(LIVE.size>=MAXN)break;if(n>=PER||(n&&performance.now()-t0>1.6)){left++;continue;}if(!(r.sp.gf?gfReady(r.sp):fontReady(r.sp.f))||!r.sg&&!logoReady(r.sp)){waiting=true;continue;}
    if(!r.sg&&r.sp.lo&&!r.nen&&LOGOS.get(r.sp.lo).st===3){r.sg=signDesign(r,r.sp);r.painted=-1;}/* (its logo did not load: lettered) */
    if(!r.sg&&r.sp.lo&&!(r.painted>=0&&OWNER[r.painted]===r.id)&&!logoCanvas(r.sp,false)&&LOGOS.get(r.sp.lo).st===2){/* a logo is lit on a frame of its own (its SVG drawn and read back once): the paint comes next frame */
      if(n){left++;continue;}const tp=performance.now();logoCanvas(r.sp,true);const d=performance.now()-tp;ST.preps=(ST.preps||0)+1;ST.prepMax=Math.max(ST.prepMax||0,d);n=PER;left++;continue;}
    const [k,paint]=takeSlot(r);/* (drawn the same open or shut: the vertex colour dims a shut one) */if(k<0)break;r.slot=k;if(paint){const tp=performance.now();paintSlot(k,r);const d=performance.now()-tp;ST.paints++;ST.paintMs+=d;ST.paintMax=Math.max(ST.paintMax,d);n++;}
    if(r.sg){if(r.blade&&hash(r.name+'|hb')<0.85){const [k2,p2]=takeBlade(r);if(k2>=0){r.bslot=k2;if(p2||!r.hx){paintLettered(k2,r,true);n++;}}}}
    else if(VIN&&r.vin&&r.blade&&r.sp.pj!=='none'&&!(r.sp.pj==='disc'&&r.ix>=0)&&stackText(r)){const [k2,p2]=takeBlade(r);if(k2>=0){r.bslot=k2;if(p2){paintStack(k2,r);n++;}}}
    LIVE.set(r.id,r);pend++;dirty=true;}
  more=left>0;waitF=waiting;if(waiting&&!more){cool=0.2;lastX=1e9;}/* (a font still loading: look again shortly) */}
let more=false,waitF=false,dirtyT=0,fontsPre=false;
/* a sheet of the area's own sign faces (their slot drawings, 4 a row), for checking them by eye: await bizSignSheet(0,40) gives a canvas */
export async function bizSignSheet(from=0,count=40){if(!SPECS||!GRID)return null;if(!slotC)initAtlas();
  const seen=new Set(),list=[];for(const r of BIZSIGNS){if(!r.sp||!r.sg&&!r.sp.gf||seen.has(r.sp.id||r.name))continue;seen.add(r.sp.id||r.name);list.push(r);}
  const L=list.slice(from,from+count),C=document.createElement('canvas');C.width=SW*4;C.height=SH*Math.ceil(L.length/4);const G=C.getContext('2d');G.fillStyle='#000';G.fillRect(0,0,C.width,C.height);
  for(let i=0;i<L.length;i++){const r=L[i];const t0=performance.now();while(!((!r.sp.gf||gfReady(r.sp))&&(r.sg||logoReady(r.sp)))&&performance.now()-t0<9000)await new Promise(f=>setTimeout(f,60));
    if(r.sg){G.fillStyle=r.sg.bg;G.fillRect((i%4)*SW,Math.floor(i/4)*SH,SW,SH);const c=paintLettered(-1,r,false);G.drawImage(c,(i%4)*SW,Math.floor(i/4)*SH);continue;}
    paintOwn(-1,r);G.drawImage(slotC,(i%4)*SW,Math.floor(i/4)*SH);G.fillStyle='rgba(255,255,255,.5)';G.font='11px sans-serif';G.fillText(r.name.slice(0,40)+' · '+r.sp.gf[0],(i%4)*SW+4,Math.floor(i/4)*SH+124);}
  return C;}
export const BIZSIGN_STATS=()=>({fronts:BIZSIGNS.length,live:LIVE.size,free:FREE.length,specs:SPECS?Object.keys(SPECS).length:0,...ST});
