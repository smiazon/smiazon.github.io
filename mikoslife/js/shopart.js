// ============================================================================
//  MIKO — shopart: what hangs at each shop's door, its own (2026-12-22, the owner: "not looping models and logos of store fronts"). The card on
//  the door (Ouvert, Entrez, Fermé), the plate with its hours (the ones OpenStreetMap has for it, else a plain word), the gilt or white lettering
//  on its glass, its chalk board, its one neon word, its flag: every one drawn for that front alone, dealt from its name until nothing in view
//  has the same (shopkit.js choose). Only the fronts near Miko are drawn, each into a slot of one texture, one or two a frame.
//  NEARWIN: the windows Miko stands by, painted again at four times the size in two layers (the goods in front, the room behind them), so the
//  display is sharp up close and the room slides behind it as she walks past. Off on phones.
//  Words in Quebec French, nothing from any maker. shoplife.js lays the things out; bizsigns.js draws the signs over the doors.
// ============================================================================
import {THREE,scene,renderer,camera,PI,gfDim} from './core.js';
import {Q} from './quality.js';
import {hashS} from './storefronts.js';
import {choose} from './shopkit.js';
import {realBiz} from './realdata.js';
import {paintWindow,paintQuiet} from './shopwindow.js';
import {DISPPANES,DISPINFO} from './world.js';
import {tradeKey,lumOf} from './signart.js';
import {boardDesign,drawBoard} from './chalk.js';
const h1=(s,k)=>hashS(s+'|'+k),pickH=(s,k,a)=>a[Math.floor(h1(s,k)*a.length)%a.length],TAU=PI*2;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const FONTS=['Georgia,serif','"Avenir Next",Avenir,Arial,sans-serif','Copperplate,Georgia,serif','"Gill Sans",Avenir,Arial,sans-serif','"Playfair Display",Georgia,serif','Futura,"Century Gothic",Arial,sans-serif','"Snell Roundhand","Brush Script MT",cursive','"American Typewriter",Courier,monospace','Didot,"Bodoni 72",Georgia,serif','"Trebuchet MS",Arial,sans-serif','Rockwell,Georgia,serif','"Bradley Hand","Marker Felt",cursive'];
const CARDC=[['#f4efe2','#8c1a20'],['#1c2a24','#e8dcb8'],['#22355a','#f2efe6'],['#e8d9b0','#3a2412'],['#7a1f2b','#f4e6c8'],['#fbfaf6','#1c1c1e'],['#2c2c30','#d8b060'],['#c9d6c4','#1e3a2a'],['#8a5a32','#fff2d8'],['#f0c860','#4a2410'],['#d8e0e4','#1c3a5a'],['#4a2c3c','#f0d8c8'],['#efe6d6','#5a6a3a'],['#a8432e','#fff4e4']];
const OPEN=['Ouvert','OUVERT','Entrez','Bienvenue','Ouvert','C’est ouvert','ENTREZ','Entrez donc','Bonjour','Bienvenue chez nous','OUVERT','On est ouvert'],SHUT=['Fermé','FERMÉ','À demain','Fermé','De retour demain','C’est fermé','FERMÉ','Bonne nuit','À bientôt'];
const SHAPE=['rect','round','oval','oct','tag','arch','plain','double'];
const NOTE=['Entrée','Poussez','Tirez','Bienvenue','Sonnez','Sur rendez-vous','Chiens bienvenus','Attention à la marche','Merci','Livraisons à l’arrière','Pas de sollicitation','Entrée par ici'];

// ---------------------------------------------------------------- the plan of one front's things (once; the same every visit)
/* F: shoplife.js's front (name, T its trade, tr, ox, oz, r its sign's record) */
export function artOf(F){if(F.art)return F.art;const n=F.name,x=F.ox,z=F.oz,A={k:tradeKey(F.r)};
  A.card=choose('card',x,z,70,n,60,i=>{const d={sh:pickH(n,'cs'+i,SHAPE),co:Math.floor(h1(n,'cc'+i)*CARDC.length),f:Math.floor(h1(n,'cf'+i)*FONTS.length),o:pickH(n,'co'+i,OPEN),s:pickH(n,'ct'+i,SHUT)};return [[d.sh,d.co,d.o.toLowerCase()].join('|'),d];});
  const rb=realBiz(n),hl=rb&&rb.h?hoursOf(rb.h):null;A.hours=choose('hours',x,z,45,n,40,i=>{const d={co:Math.floor(h1(n,'hc'+i)*CARDC.length),f:Math.floor(h1(n,'hf'+i)*6),l:hl||[pickH(n,'hn'+i,NOTE)],real:!!hl};return [[d.co,d.l.join('/')].join('|'),d];});
  if(h1(n,'gl')<0.62)A.glass=choose('glass',x,z,90,n,60,i=>{const d={st:pickH(n,'gs'+i,['gilt','white','cream','frost','gilt','black']),f:Math.floor(h1(n,'gf'+i)*FONTS.length),ly:Math.floor(h1(n,'gy'+i)*5),t:glassWords(A.k,n,i)};return [[d.st,d.f,d.ly,d.t].join('|'),d];});
  const W=NEONW[A.k]||NEONW._,p=F.r.nen?0.75:(NEONP[A.k]||0.08);if(h1(n,'wn')<p)A.neon=choose('winneon',x,z,70,n,60,i=>{const w=pickH(n,'nw'+i,W),d={w,f:Math.floor(h1(n,'nf'+i)*6),b:Math.floor(h1(n,'nb'+i)*6),c:pickH(n,'nc'+i,[0xff4038,0xffa040,0x40b8ff,0xff60b0,0x50e090,0xfff0d0,0xc070ff,0xffd050])};return i<50&&w==='OUVERT'&&i%3?null:[[w,d.f,d.b].join('|'),d];});
  if(F.tr.board)A.board=boardDesign(n,F.tr.board,x,z);
  if(F.flag)A.flag=choose('flag',x,z,60,n,30,i=>F.flag.k==='qc'&&i<1?['qc','qc']:F.flag.k==='ca'&&i<1?['ca','ca']:(k=>[k,k])('p'+Math.floor(h1(n,'fl'+i)*12)));
  return F.art=A;}
const DN=['Mo','Tu','We','Th','Fr','Sa','Su'],DF=['lun','mar','mer','jeu','ven','sam','dim'];
function hoursOf(h){if(/24\/7/.test(h))return ['Ouvert','24 heures'];const o=[];const t=(a,b)=>(+a===24||+a===0?'minuit':+a+' h'+(b==='00'?'':' '+b));for(const r of h.split(';')){const m=r.trim().match(/^((?:[A-Z][a-z](?:-[A-Z][a-z])?,?\s?)+)?\s*(\d\d?):(\d\d)\s*-\s*(\d\d?):(\d\d)/);if(!m)continue;let d='tous les jours';if(m[1]){d=m[1].trim().replace(/,$/,'').split(',').map(q=>q.trim().split('-').map(e=>DF[DN.indexOf(e)]||'').join(' au ')).join(', ');}o.push([d,t(m[2],m[3])+' à '+t(m[4],m[5])]);if(o.length>=4)break;}return o.length?o.map(a=>a.join('\u0001')):null;}

const G_W={souvenir:['Souvenirs','Cadeaux','Sirop d’érable','Artisanat d’ici'],sweets:['Chocolats fins','Bonbons','Fait ici'],icecream:['Glaces maison','Cornets','Sorbets'],bakery:['Pain frais','Viennoiseries','Fait ici chaque matin'],tea:['Thés en feuilles','Infusions'],grocery:['Fromages','Produits d’ici','Prêt à emporter'],corner:['Bières','Vins et bières','Journaux'],wine:['Vins','Au verre'],
  asian:['Sur place ou à emporter','Cuisine maison'],pizza:['Pâtes fraîches','Four à bois'],grill:['Sur place ou à emporter','Grillades'],crepes:['Crêpes','Sucrées et salées'],pub:['Bières en fût','Cuisine ouverte'],shoes:['Chaussures','Cordonnerie'],hats:['Chapeaux','Sur mesure'],jewel:['Bijoux','Réparations','Sur mesure'],optic:['Examen de la vue','Lunettes'],pharmacy:['Ordonnances','Conseils'],
  flowers:['Bouquets','Fleurs coupées'],books:['Livres','Neufs et anciens'],camera:['Appareils','Tirages'],furniture:['Mobilier','Sur mesure'],kitchen:['Arts de la table'],outdoor:['Équipement','Réparations'],tattoo:['Sur rendez-vous','Tatouage'],spa:['Soins','Massages'],hair:['Coupe et couleur','Barbe et coupe'],clinic:['Sur rendez-vous','Soins'],bank:['Services','Guichet'],realestate:['À vendre','À louer','Évaluation'],
  office:['2e étage','Sonnez à l’entrée','Réception'],studio:['Studio','Réception'],museum:['Exposition','Billets à l’intérieur'],craft:['Fait à la main','Métiers d’art'],school:['Inscriptions'],laundry:['Nettoyage','Retouches'],gym:['Cours','Entraînement'],resto:['Table d’hôte','Midi et soir','Cuisine de marché','Terrasse'],cafe:['Café filtre','Grains torréfiés','Espresso et cafés'],bar:['Vins et cocktails','5 à 7','Bières et vins'],hotel:['Réception','Chambres'],gallery:['Œuvres originales','Exposition'],fashion:['Prêt-à-porter','Nouvelle saison','Sur mesure'],general:['Objets et cadeaux','Nouveautés','Fait ici']};
const glassWords=(k,n,i)=>pickH(n,'gw'+i,G_W[k]||G_W.general);
const NEONP={bar:0.7,club:0.9,pub:0.5,corner:0.8,grill:0.5,pizza:0.35,asian:0.4,icecream:0.4,cafe:0.3,tattoo:0.8,souvenir:0.25,resto:0.15,hair:0.25,theatre:0.6};
const NEONW={bar:['BAR','COCKTAILS','VINS','BIÈRES','5 À 7','CE SOIR'],club:['CLUB','DANSE','CE SOIR','OUVERT'],pub:['PUB','BIÈRES','EN FÛT','OUVERT'],corner:['OUVERT','BIÈRE FROIDE','VIN','GLACE'],grill:['GRILL','FRITES','À EMPORTER','OUVERT TARD'],pizza:['PIZZA','PÂTES','AU FOUR','OUVERT'],asian:['OUVERT','NOUILLES','À EMPORTER','VAPEUR'],icecream:['GLACES','CORNETS','MOLLE','OUVERT'],cafe:['CAFÉ','ESPRESSO','OUVERT','MOKA'],
  tattoo:['TATOUAGE','ENCRE','OUVERT'],souvenir:['SOUVENIRS','CADEAUX','OUVERT','ÉRABLE'],resto:['OUVERT','CUISINE','CE SOIR','TERRASSE'],hair:['COUPE','BARBIER','SALON'],theatre:['CE SOIR','BILLETS'],_:['OUVERT','ENTREZ','ICI']};

// ---------------------------------------------------------------- the drawings
const path=(g,sh,x,y,w,h)=>{g.beginPath();const r=Math.min(12,h*0.2);if(sh==='oval')g.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,TAU);else if(sh==='round'||sh==='tag'||sh==='double')g.roundRect(x,y,w,h,r);else if(sh==='oct'){const c=h*0.24;g.moveTo(x+c,y);g.lineTo(x+w-c,y);g.lineTo(x+w,y+c);g.lineTo(x+w,y+h-c);g.lineTo(x+w-c,y+h);g.lineTo(x+c,y+h);g.lineTo(x,y+h-c);g.lineTo(x,y+c);g.closePath();}
  else if(sh==='arch'){g.moveTo(x,y+h);g.lineTo(x,y+h*0.42);g.quadraticCurveTo(x+w/2,y-h*0.3,x+w,y+h*0.42);g.lineTo(x+w,y+h);g.closePath();}else g.rect(x,y,w,h);};
const fit=(g,t,f,z,w,wt='')=>{g.font=wt+z+'px '+f;const m=g.measureText(t).width;if(m>w){z=Math.max(7,z*w/m);g.font=wt+z+'px '+f;}return z;};
function drawCard(g,A,open){const c=A.card,[a,b]=CARDC[c.co],bg=open?a:(lumOf(a)>0.5?b:a),fg=open?b:(lumOf(a)>0.5?a:b);g.save();const X=6,Y=c.sh==='tag'?14:7,W=116,H=c.sh==='tag'?44:50;if(c.sh==='tag'){g.strokeStyle='#c8b890';g.lineWidth=1.6;g.beginPath();g.moveTo(30,Y+2);g.lineTo(64,1);g.lineTo(98,Y+2);g.stroke();}
  path(g,c.sh,X,Y,W,H);g.fillStyle=bg;g.fill();if(c.sh!=='plain'){g.strokeStyle=fg;g.lineWidth=c.sh==='double'?1.4:2.4;path(g,c.sh,X+4,Y+4,W-8,H-8);g.stroke();if(c.sh==='double'){path(g,c.sh,X+7.5,Y+7.5,W-15,H-15);g.stroke();}}
  const t=open?c.o:c.s;g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const w=c.sh==='oval'||c.sh==='oct'?88:98,z=fit(g,t,FONTS[c.f],27,w,/^[A-ZÀ-Þ’ ]+$/.test(t)?'600 ':'');g.fillText(t,64,Y+H/2+(c.sh==='arch'?7:1.5));g.restore();}
function drawHours(g,A){const c=A.hours,[bg,fg]=CARDC[c.co],L=c.l,X=128;g.save();g.fillStyle=bg;g.beginPath();g.roundRect(X+5,5,118,54,4);g.fill();g.strokeStyle=fg;g.globalAlpha=0.6;g.lineWidth=1.3;g.strokeRect(X+9.5,9.5,109,45);g.globalAlpha=1;g.fillStyle=fg;g.textBaseline='middle';const f=FONTS[c.f];
  if(L.length===1&&!L[0].includes('\u0001')){g.textAlign='center';fit(g,L[0],f,20,98);g.fillText(L[0],X+64,33);}else{const h=Math.min(15,42/L.length),z=Math.min(12,h*0.86);L.forEach((l,i)=>{const [d,t]=l.split('\u0001'),y=32+(i-(L.length-1)/2)*h;if(!t){g.textAlign='center';fit(g,d,f,16,98);g.fillText(d,X+64,y);return;}g.textAlign='left';fit(g,d,f,z,46);g.fillText(d,X+14,y);g.textAlign='right';fit(g,t,f,z,52);g.fillText(t,X+114,y);});}g.restore();}
/* gold leaf with a dark edge, white or black paint, a frosted band: the words on the window */
function drawGlass(g,A,name){const c=A.glass;if(!c)return;g.save();g.translate(0,64);g.beginPath();g.rect(0,0,256,64);g.clip();const f=FONTS[c.f],gold=g.createLinearGradient(0,6,0,58);gold.addColorStop(0,'#f8e2a0');gold.addColorStop(0.5,'#d0a040');gold.addColorStop(1,'#8a6420');const col={gilt:gold,white:'#f4f3ee',cream:'#ecdcb4',frost:'#dfe6e6',black:'#141416'}[c.st];
  const put=(t,x,y,z,w)=>{const s=fit(g,t,f,z,w,c.f===6||c.f===11?'':'600 ');if(c.st==='gilt'||c.st==='cream'){g.strokeStyle='rgba(26,16,6,.9)';g.lineWidth=2.4;g.lineJoin='round';g.strokeText(t,x+0.7,y+0.7);}g.fillText(t,x,y);return Math.min(w,g.measureText(t).width);};
  g.fillStyle=col;g.strokeStyle=col;g.textAlign='center';g.textBaseline='middle';const t=c.t;
  if(c.ly===0){const w=put(t,128,32,34,236);g.fillStyle=col;for(const q of [-1,1])g.fillRect(128+q*(w/2+6)-(q<0?18:0),31,18,2);}
  else if(c.ly===1){/* on an arc */g.font='600 26px '+f;const w=g.measureText(t).width,k=Math.min(1,210/w),z=26*k;g.font='600 '+z+'px '+f;const R=170;let a=-w*k/2/R;for(const ch of t){const cw=g.measureText(ch).width;g.save();g.translate(128,R+22);g.rotate(a+cw/2/R);if(c.st==='gilt'||c.st==='cream'){g.strokeStyle='rgba(26,16,6,.9)';g.lineWidth=2.2;g.strokeText(ch,0.6,-R+0.6);}g.fillText(ch,0,-R);g.restore();a+=cw/R;}g.fillRect(104,52,48,1.8);}
  else if(c.ly===2){const w=put(t,128,24,28,236);g.fillStyle=col;g.fillRect(128-w/2,42,w,2);g.fillRect(128-w/2,47,w,1.2);}
  else if(c.ly===3){g.lineWidth=2;g.beginPath();g.ellipse(128,32,122,29,0,0,TAU);g.stroke();put(t,128,33,28,190);}
  else{g.lineWidth=1.8;g.strokeRect(6,8,244,48);put(t,128,33,29,222);}
  if(c.st==='frost'){g.globalCompositeOperation='source-atop';g.globalAlpha=0.16;g.fillStyle='#8a9a9a';for(let i=0;i<120;i++)g.fillRect((i*37)%256,(i*23)%64,2,1);}g.restore();}
function drawNeon(g,A){const c=A.neon,W=256,H=96;g.save();g.fillStyle='#000';g.fillRect(0,0,W,H);g.strokeStyle='#fff';g.fillStyle='#fff';g.lineCap='round';g.lineJoin='round';g.shadowColor='#fff';const f=['600 % "Arial Rounded MT Bold",Arial','400 % "Snell Roundhand","Brush Script MT",cursive','700 % Futura,"Century Gothic",Arial','600 % "Avenir Next Condensed",Impact,sans-serif','italic 600 % "Avenir Next",Arial','400 % "Marker Felt","Bradley Hand",cursive'][c.f],t=c.f===1||c.f===5?c.w.charAt(0)+c.w.slice(1).toLowerCase():c.w;let z=c.b===4?44:50;g.font=f.replace('%',z+'px');const mw=c.b===0||c.b===5?236:204,m=g.measureText(t).width;if(m>mw){z*=mw/m;g.font=f.replace('%',z+'px');}const w=Math.min(mw,m);g.textAlign='center';g.textBaseline='middle';
  for(const [lw,bl,a] of [[10,18,0.35],[5,8,0.7],[2.4,0,1]]){g.globalAlpha=a;g.lineWidth=lw;g.shadowBlur=bl;const y=c.b===4?40:49;g.strokeText(t,128,y);g.beginPath();if(c.b===1)g.roundRect(12,12,232,72,24);else if(c.b===2)g.ellipse(128,48,117,38,0,0,TAU);else if(c.b===3){g.moveTo(16,14);g.lineTo(240,14);g.moveTo(16,84);g.lineTo(240,84);}else if(c.b===4){for(let x=0;x<=40;x++){const X=128-w/2+w*x/40,Y=76+Math.sin(x*0.9)*4;x?g.lineTo(X,Y):g.moveTo(X,Y);}}g.stroke();}g.restore();}
/* the flags: Québec's, Canada's, and plain cloth pennants, no two of them alike in view */
const FLG=['qc','ca','p0','p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11'];
function drawFlag(g,k,x,y,w,h){g.save();g.translate(x,y);g.scale(w/128,h/80);g.beginPath();g.rect(0,0,128,80);g.clip();const R=(c,a,b,d,e)=>{g.fillStyle=c;g.fillRect(a,b,d,e);};
  if(k==='qc'){R('#0a46a0',0,0,128,80);R('#fff',54,0,20,80);R('#fff',0,30,128,20);g.fillStyle='#fff';g.font='22px serif';g.textAlign='center';for(const [a,b] of [[27,15],[101,15],[27,65],[101,65]])g.fillText('⚜',a,b+7);}
  else if(k==='ca'){R('#d6141c',0,0,32,80);R('#d6141c',96,0,32,80);R('#fff',32,0,64,80);g.fillStyle='#d6141c';g.beginPath();[[0,-26],[6,-12],[16,-16],[12,0],[22,-2],[18,8],[4,10],[4,22],[-4,22],[-4,10],[-18,8],[-22,-2],[-12,0],[-16,-16],[-6,-12]].forEach(([a,b],i)=>i?g.lineTo(64+a,42+b):g.moveTo(64+a,42+b));g.fill();}
  else{const n=+k.slice(1),P=[['#1e2a48','#e0b850'],['#7a1f2b','#efe2c4'],['#2f5f3a','#e8e2d0'],['#c8b48a','#5a2a1c'],['#1c1c20','#c8a050'],['#2a6a72','#f2ead8'],['#a8432e','#f6e6c8'],['#5a3a6a','#e8d8ec'],['#8a9aa0','#1e3040'],['#c89a3a','#3a1c14'],['#e8e0cc','#2c4a6a'],['#3a4a2a','#d8c890']][n];R(P[0],0,0,128,80);const s=n%6;
    if(s===0)R(P[1],0,33,128,14);else if(s===1){R(P[1],0,0,42,80);}else if(s===2){g.fillStyle=P[1];g.beginPath();g.arc(64,40,19,0,TAU);g.fill();}else if(s===3){for(let i=0;i<4;i++)R(P[1],0,i*20+10,128,8);}else if(s===4){g.fillStyle=P[1];g.beginPath();g.moveTo(0,0);g.lineTo(52,40);g.lineTo(0,80);g.fill();}else{g.strokeStyle=P[1];g.lineWidth=12;g.beginPath();g.moveTo(-8,88);g.lineTo(136,-8);g.stroke();}}g.restore();}

// ---------------------------------------------------------------- the textures: one lit (cards, plates, glass words, boards, flags), one glowing (neon)
const QW=2048,QH=1536,NS=64,NB=32,GW=1024;/* 64 fronts' cells of 256×128; under them 32 boards of 128×192 in two rows; the last row the fixed things */
export const QC={},GC={};let QRT=null,GRT=null,cS=null,tS=null,cB=null,tB=null,cN=null,tN=null;const _p=new THREE.Vector2();
const tex=c=>{const t=new THREE.CanvasTexture(c);t.flipY=false;t.generateMipmaps=false;return t;};
const rt=(w,h)=>{const R=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});const p=renderer.getRenderTarget(),cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha();renderer.setRenderTarget(R);renderer.setClearColor(0,0);renderer.clear(true,false,false);renderer.setRenderTarget(p);renderer.setClearColor(cc,ca);return R;};
const put=(R,t,x,y)=>{t.needsUpdate=true;_p.set(x,y);renderer.copyTextureToTexture(_p,t,R.texture);};
const UVQ=(x,y,w,h)=>[x/QW,(y+h)/QH,(x+w)/QW,y/QH],UVG=(x,y,w,h)=>[x/GW,(y+h)/GW,(x+w)/GW,y/GW];/* (row 0 of the canvas is v 0: the foot first) */
/* gStatic: the old glow cells (icons, the door's light, the pools) as shoplife.js draws them, 512×512, taken over as they are */
export function initArt(gStatic,cells){QRT=rt(QW,QH);GRT=rt(GW,GW);cS=cv(256,128);tS=tex(cS);cB=cv(128,192);tB=tex(cB);cN=cv(256,96);tN=tex(cN);
  {const c=cv(QW,128),g=c.getContext('2d'),y=QH-128,cell=(k,x,w,h)=>{QC[k]=UVQ(x+0.5,y+0.5,w-1,h-1);return x;};cell('pole',0,32,128);g.fillStyle='#202024';g.fillRect(0,0,32,128);g.fillStyle='#c8a050';g.fillRect(0,0,32,10);cell('wood',40,64,64);g.fillStyle='#5a3a20';g.fillRect(40,0,64,64);
    cell('treat',112,64,64);g.fillStyle='#c8904a';g.beginPath();g.ellipse(144,32,26,16,0.3,0,TAU);g.fill();g.fillStyle='#8a5a2a';for(let i=0;i<5;i++){g.beginPath();g.arc(128+i*8,28+(i%2)*6,2.5,0,TAU);g.fill();}cell('scrap',184,64,64);g.fillStyle='#9a4a32';g.beginPath();g.ellipse(216,32,22,13,-0.4,0,TAU);g.fill();g.fillStyle='#e8c0a0';g.fillRect(202,28,20,4);
    FLG.forEach((k,i)=>{const x=256+i*126;cell('fl:'+k,x,122,76);drawFlag(g,k,x,0,122,76);});const t=tex(c);put(QRT,t,0,y);t.dispose();}
  {const t=tex(gStatic);put(GRT,t,0,0);t.dispose();for(const k in cells){const [a,b,c,d]=cells[k];/* (0..1 of a 512 canvas, foot first, from the top as v 1) */GC[k]=[a/2,(1-b)/2,c/2,(1-d)/2];}}
  return {q:QRT.texture,g:GRT.texture};}
/* the slots, handed to the fronts nearest Miko; the one left longest goes first */
const pool=(n)=>({own:new Array(n).fill(null),t:new Float64Array(n),m:new Map()});const PS=pool(NS),PB=pool(NB),PN=pool(30);let TICK=0;const JOBS=[];
function slot(P,F,key,job){const s=P.m.get(F);if(s!==undefined){P.t[s]=TICK;if(P.own[s].k===key)return P.own[s].ok?s:-1;P.own[s]={F,k:key,ok:P.own[s].ok};JOBS.push(()=>{if(P.own[s]&&P.own[s].F===F){job(s);P.own[s].ok=true;}});return P.own[s].ok?s:-1;}
  let b=-1,bt=TICK;for(let i=0;i<P.own.length;i++){if(!P.own[i]){b=i;break;}if(P.t[i]<bt){bt=P.t[i];b=i;}}if(b<0)return -1;if(P.own[b])P.m.delete(P.own[b].F);P.own[b]={F,k:key,ok:false};P.m.set(F,b);P.t[b]=TICK;JOBS.push(()=>{const o=P.own[b];if(o&&o.F===F){job(b);o.ok=true;}});return -1;}
export const beginLay=()=>{TICK++;};
/* a front's cells for the state it is in: {card, hours, glass, board, neon} as uv boxes; one not painted yet is missing, and will be there at the next laying */
export function cellsFor(F,open,near,o={}){const A=artOf(F),r={};if(near){const s=slot(PS,F,open?'o':'f',s=>{const g=cS.getContext('2d');g.clearRect(0,0,256,128);drawCard(g,A,open);drawHours(g,A);drawGlass(g,A,F.name);put(QRT,tS,(s%8)*256,(s>>3)*128);});if(s>=0){const x=(s%8)*256,y=(s>>3)*128;r.card=UVQ(x+1,y+1,126,62);r.hours=UVQ(x+129,y+1,126,62);if(A.glass)r.glass=UVQ(x+1,y+65,254,62);}}
  if(o.board&&A.board){const s=slot(PB,F,'b',s=>{drawBoard(cB.getContext('2d'),A.board);put(QRT,tB,(s%16)*128,1024+(s>>4)*192);});if(s>=0)r.board=UVQ((s%16)*128+0.5,1024+(s>>4)*192+0.5,127,191);}
  if(o.neon&&A.neon){const at=s=>s<20?[512+(s%2)*256,Math.floor(s/2)*96]:[((s-20)%2)*256,512+Math.floor((s-20)/2)*96];const s=slot(PN,F,'n',s=>{drawNeon(cN.getContext('2d'),A);put(GRT,tN,...at(s));});if(s>=0)r.neon=UVG(at(s)[0]+1,at(s)[1]+1,254,94);}
  return r;}
/* a couple of drawings a frame; true when some were made (lay the things again) */
export function artTick(){if(!JOBS.length)return false;const t0=performance.now();let n=0;while(JOBS.length&&n<3&&performance.now()-t0<1.5){JOBS.shift()();n++;}return !JOBS.length;}

// ---------------------------------------------------------------- the windows near Miko, sharp and deep
/* world.js DISPPANES has every pane of display glass by its painting's cell; the nearest twelve paintings are drawn at 512 px, the goods on one layer
   and the room on another, and their panes laid 12 mm before the plain ones. The shader sets the room 1.7 m behind the glass and the goods 0.4 m */
const NW=2048,NH=3072,NC=512,NMAX=12,NR=22;let NRT=null,nC=null,nT=null,NM=null,NL=[],nX=1e9,nZ=1e9,nJobs=[],nDirty=false;const NOWN=new Array(NMAX).fill(null);
export const NEARWIN={on:!Q.low,get mesh(){return NM;},get live(){return NOWN.filter(o=>o&&o.ok).length;}};
function nearMat(){const m=gfDim(new THREE.MeshBasicMaterial({map:NRT.texture,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));const p=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{p.call(m,sh,r);sh.vertexShader='attribute vec4 aC;attribute vec3 aU;attribute vec2 aM;varying vec4 vC;varying vec3 vU;varying vec2 vM;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC;vU=aU;vM=aM;');
    /* vC: the two cells' corners in the texture; vM: metres to one whole painting across and down; vU: along the glass, to the right */
    const a='vec4 sc=textureLod(map,gUv,max(l0,min(l0+mix(1.3,3.0,gs.y),4.6)));';if(!sh.fragmentShader.includes(a))console.warn('[shopart] the glass shader changed: near windows stay flat');
    sh.fragmentShader='varying vec4 vC;varying vec3 vU;varying vec2 vM;\n'+sh.fragmentShader.replace(a,`vec3 nI=normalize(vGfW-cameraPosition),nN=vec3(vU.z,0.0,-vU.x);float nd=max(abs(dot(nI,nN)),0.22);vec2 ps=vec2(dot(nI,vU),nI.y)/nd/vM;
      vec2 ub=vMapUv+ps*1.7*0.36,uf=vMapUv+ps*0.4*0.5,cb=clamp(ub,0.004,0.996),cf=clamp(uf,0.004,0.996);const vec2 ck=vec2(${(NC/NW).toFixed(6)},${(NC/NH).toFixed(6)});
      vec4 bk=texture2D(map,vC.xy+vec2(cb.x,1.0-cb.y)*ck),fg=texture2D(map,vC.zw+vec2(cf.x,1.0-cf.y)*ck);bk.rgb=pow(bk.rgb,vec3(2.2));fg.rgb=pow(fg.rgb,vec3(2.2));
      bk.rgb*=1.0-0.55*smoothstep(0.0,0.16,length((ub-cb)*vM));fg.a*=step(length(uf-cf),0.02);
      vec4 sc=vec4(mix(bk.rgb*0.92,fg.rgb,fg.a),1.0);`);};
  const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>k.call(m)+'|nearwin';return m;}
function nearPaint(i,o){const [name,sp]=o.info,x=(i%2)*2*NC,y=(i>>1)*NC,g=nC.getContext('2d'),go=(layer,dx)=>{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,NC,NC);g.save();if(sp.quiet){if(layer==='back')paintQuiet(g,NC,NC,sp,name);}else paintWindow(g,NC,NC,sp,name,layer);g.restore();nT.needsUpdate=true;_p.set(x+dx,y);renderer.copyTextureToTexture(_p,nT,NRT.texture);};
  nJobs.push(()=>{if(NOWN[i]===o)go('back',0);},()=>{if(NOWN[i]===o){go('front',NC);o.ok=true;nDirty=true;}});}
function nearBuild(){const P=[],U=[],C=[],D=[],M=[],K=[],I=[];let n=0;for(let i=0;i<NMAX;i++){const o=NOWN[i];if(!o||!o.ok)continue;const bx=(i%2)*2*NC/NW,by=(i>>1)*NC/NH;
    for(const [x,y,z,ry,w,h,k,as,sl,win] of o.panes){const nx=Math.sin(ry),nz=Math.cos(ry),rx=Math.cos(ry),rz=-Math.sin(ry);let uw=as>=1?1:as,vh=as>=1?1/as:1;if(sl===2)vh=Math.min(vh,0.2);if(sl===3){uw*=0.74;vh*=0.74;}const u0=(1-uw)*0.5,v0=sl===2?0.8-vh*0.1:sl===3?(1-vh)*0.92:(1-vh)*0.3;/* (the same slice as world.js dispAdd) */
      for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){P.push(x+rx*(a-0.5)*w+nx*0.012,y+(b-0.5)*h,z+rz*(a-0.5)*w+nz*0.012);win?U.push(u0+(win[0]+a*win[2])*uw,v0+(win[1]+b*win[3])*vh):U.push(u0+a*uw,v0+b*vh);C.push(k,k,k);D.push(bx,by,bx+NC/NW,by);win?M.push(w/win[2]/uw,h/win[3]/vh):M.push(w/uw,h/vh);K.push(rx,0,rz);}I.push(n,n+1,n+2,n,n+2,n+3);n+=4;}}
  if(NM){NM.geometry.dispose();}const g=new THREE.BufferGeometry(),A=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));A('position',P,3);A('uv',U,2);A('color',C,3);A('aC',D,4);A('aM',M,2);A('aU',K,3);g.setIndex(I);
  if(!NM){NM=new THREE.Mesh(g,nearMat());NM.frustumCulled=false;NM.matrixAutoUpdate=false;NM.name='shopNearWindows';NM.userData.noFig=true;scene.add(NM);}else NM.geometry=g;NM.visible=n>0;}
/* each frame: who is near (when the eye has moved 2 m), one layer painted at most, the panes joined again when a painting is done */
export function nearWindows(x,z,show){if(!NEARWIN.on||!DISPPANES.size)return;if(NM)NM.visible=show&&NM.geometry.index&&NM.geometry.index.count>0;if(!show)return;
  if(Math.hypot(x-nX,z-nZ)>2){nX=x;nZ=z;if(!NRT){NRT=rt(NW,NH);nC=cv(NC,NC);nT=tex(nC);NL=[];for(const [c,p] of DISPPANES){const info=DISPINFO.get(c);if(!info)continue;/* (a quiet room's painting is shared by a few units about town: by place) */const G=[];for(const q of p){let g=G.find(g=>Math.hypot(g.x-q[0],g.z-q[2])<14);if(!g)G.push(g={x:q[0],z:q[2],panes:[],info});g.panes.push(q);}NL.push(...G);}}
    const near=[];for(const e of NL){const d=Math.hypot(e.x-x,e.z-z);if(d<NR){e.d=d;near.push(e);}}near.sort((a,b)=>a.d-b.d);near.length=Math.min(near.length,NMAX);
    for(let i=0;i<NMAX;i++){const o=NOWN[i];if(o&&!near.includes(o.e)&&Math.hypot(o.e.x-x,o.e.z-z)>NR+6){NOWN[i]=null;nDirty=true;}}
    for(const e of near){if(NOWN.some(o=>o&&o.e===e))continue;let i=NOWN.indexOf(null);if(i<0){i=NOWN.findIndex(o=>!near.includes(o.e));if(i<0)continue;nDirty=true;}const o=NOWN[i]={e,info:e.info,panes:e.panes,ok:false};nearPaint(i,o);}}
  if(nJobs.length&&(nJobs.t=(nJobs.t||0)+1)%3===0)nJobs.shift()();if(nDirty&&!(nJobs.length%2)){nDirty=false;nearBuild();}}
