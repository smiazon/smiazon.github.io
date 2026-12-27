// ============================================================================
//  MIKO — signart: lettered shop signs as a sign-writer makes them (2026-12-22, the owner: "realism", "not looping models and logos of store
//  fronts"). A business whose own logo file is not on this copy (assets/logos, the owner's Mac only), or that never had one, gets a sign made
//  for it alone: carved and gilded letters on a painted fascia, a sign-writer's shaded lettering, metal letters standing off a panel, a name cut
//  in a stone band, an enamel plaque, a lit box, letters with a glow behind them. The words are its real name (data/signs.json), its own
//  lettering, a small line for its trade in Quebec French; the build, the board, the paint of the letters and the ornament are dealt from its
//  name until nothing in view has the same (shopkit.js choose). Where the wall has room for one, a board hangs from an iron bracket.
//  Neon stays with the bars, the clubs and some of the late kitchens and souvenir shops. No maker's logo is drawn here, no file is asked for.
//  bizsigns.js draws these into its atlas and builds their boards; nothing here touches the scene.
// ============================================================================
import {hashS} from './storefronts.js';
import {choose,twinAt,remember,qcol} from './shopkit.js';
import {goodsOf} from './shopwindow.js';
import {iconPath} from './neonicons.js';
const PI=Math.PI,h1=(s,k)=>hashS(s+'|'+k),pickH=(s,k,a)=>a[Math.floor(h1(s,k)*a.length)%a.length];
const rgb=c=>{const v=parseInt(String(c).replace('#',''),16)||0;return [(v>>16)&255,(v>>8)&255,v&255];};
const hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mul=(c,k)=>{const [r,g,b]=rgb(c);return hex(r*k,g*k,b*k);},mix=(a,b,t)=>{const p=rgb(a),q=rgb(b);return hex(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t);};
export const lumOf=c=>{const [r,g,b]=rgb(c);return (0.299*r+0.587*g+0.114*b)/255;};

/* the small line under a name: what is sold there, only where the name does not say it already */
const LINE={souvenir:['Souvenirs et cadeaux','Souvenirs du Québec','Cadeaux'],sweets:['Confiserie','Chocolats et bonbons','Sucreries'],icecream:['Crème glacée','Glaces et sorbets'],bakery:['Boulangerie','Pains et pâtisseries','Viennoiseries'],tea:['Salon de thé','Thés et infusions'],
  grocery:['Épicerie','Marché de quartier'],corner:['Dépanneur','Bières, vins, journaux'],wine:['Vins','Vins au verre'],asian:['Cuisine asiatique','Restaurant'],pizza:['Cuisine italienne','Pâtes et pizzas'],grill:['Grillades','Casse-croûte'],crepes:['Crêperie','Crêpes et gaufres'],
  pub:['Bières et cuisine','Pub'],shoes:['Chaussures','Souliers'],hats:['Chapellerie'],jewel:['Bijouterie','Joaillerie','Bijoux'],optic:['Lunetterie','Lunettes'],pharmacy:['Pharmacie'],flowers:['Fleuriste','Fleurs'],books:['Librairie','Livres'],camera:['Photographie'],
  furniture:['Mobilier et décor','Mobilier'],kitchen:['Arts de la table'],outdoor:['Plein air'],tattoo:['Tatouage'],spa:['Soins et beauté','Esthétique'],hair:['Coiffure','Salon de coiffure'],clinic:['Clinique'],realestate:['Immobilier'],museum:['Musée'],craft:["Métiers d'art",'Artisanat'],
  school:['École'],laundry:['Nettoyeur'],gym:['Entraînement'],resto:['Restaurant','Table et bar'],cafe:['Café','Café et casse-croûte'],bar:['Bar','Bar et terrasse'],hotel:['Hôtel'],gallery:["Galerie d'art",'Œuvres et estampes'],fashion:['Vêtements','Mode','Boutique'],general:['Boutique']};
/* the thing on its hanging board (neonicons.js line drawings) */
const ICON={souvenir:['leaf','anchor','fleur'],sweets:['cake','gift'],icecream:['cone'],bakery:['bread','croissant'],tea:['teapot','cup'],grocery:['cheese','grapes'],corner:['bottle','cart'],wine:['wine','grapes'],asian:['noodle','lantern'],pizza:['pizza','fork'],grill:['burger','fork'],crepes:['chef','fork'],
  pub:['beer','owl'],shoes:['heel'],hats:['crown'],jewel:['ring','diamond'],optic:['glasses','eye'],pharmacy:['pill'],flowers:['flower','sprig'],books:['book'],camera:['camera'],furniture:['house'],kitchen:['chef'],outdoor:['bike','sun'],tattoo:['wave','heart'],spa:['lotus','lips'],hair:['scissors'],
  clinic:['heartbeat','cross'],bank:['bank'],realestate:['key','house'],office:['briefcase','globe'],studio:['film','palette'],museum:['arches','keystone'],craft:['brush','palette'],school:['book'],laundry:['hanger'],gym:['dumbbell'],resto:['fork','chef','wine'],cafe:['cup','bean'],bar:['cocktail','beer'],
  hotel:['key2','bed','star'],gallery:['frame','palette'],fashion:['dress','hanger'],general:['bag','star']};
const strip=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

/* the boards a sign-writer paints on, and what the letters are */
const DARK=['#16302a','#4a1518','#14233c','#17181a','#33241a','#2e1d30','#2c3640','#0f3a40','#2d3620','#5a2a1c','#1f2b24','#3a1c26','#23303a','#403420','#1a2a2e','#4c3a2a'],PALE=['#cbbd9c','#b9c0ae','#a7b6bd','#c4a45c','#b06a48','#c9b7a8','#9fae98','#d0c4a8','#b8a58a','#a9a29a'];
const FG_D=['gold','cream','gold','white','sage','copper','straw','gold','sky','rose'],FG_L=['ink','oxblood','navy','green','umber','plum'];
const FLAT={cream:'#efe4c8',white:'#f2f1ec',sage:'#c3d0b4',straw:'#e6c878',sky:'#b9d2dc',rose:'#e2b0a4',ink:'#1b1a1a',oxblood:'#5c1418',navy:'#152848',green:'#173a28',umber:'#3c2616',plum:'#3e1c3a'};
const METALS={gold:['#fbeab0','#d9ad50','#7e5a1e'],copper:['#ffd6b4','#cf804f','#743c1e'],brass:['#f0dc9c','#c49a48','#6e4f1e'],steel:['#f2f4f5','#aab0b5','#5c6268'],bronze:['#caa678','#7c5630','#3a2614'],black:['#4a4c50','#1e1f22','#0c0c0e'],white:['#ffffff','#e6e4de','#a8a49a'],pewter:['#d4d6d4','#8a8e8c','#484c4a']};
const STONE=['#b4ae9e','#a49c8c','#bcb29c','#96928a','#a8a49c','#8e8778'];
/* how far apart two colours are, as the eye has it (1 the same, 21 black on white): letters under 3 do not read across a street */
const conOf=(a,b)=>{const L=c=>{const v=rgb(c).map(x=>{x/=255;return x<=0.03928?x/12.92:((x+0.055)/1.055)**2.4;});return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];},x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
const ORN=['rule','none','flourish','diamond','stars','scallop','leaf','bars'];
/* what each trade would have made: [build, weight] */
const WANT={bar:{gilt:3,paint:2,metal:2,halo:3,stone:0.5,enamel:1},pub:{gilt:5,paint:4,metal:0.5,halo:0.5,enamel:1},club:{halo:1},office:{metal:5,halo:1.5,stone:3,gilt:1},bank:{metal:4,stone:4,box:1},clinic:{metal:4,halo:1,box:2},realestate:{metal:3,box:2,gilt:1},
  hotel:{metal:3,gilt:3,halo:3,stone:3},museum:{metal:4,stone:4,gilt:0.6},gallery:{metal:4,gilt:2,paint:1,stone:1.5},corner:{box:5,paint:3,enamel:1},grocery:{paint:4,gilt:3,box:2,enamel:1.5},pharmacy:{box:4,gilt:2},
  fashion:{metal:4,halo:3,gilt:2,paint:1.5},jewel:{gilt:4,metal:3,halo:2,stone:1},studio:{metal:4,halo:3,paint:1},souvenir:{paint:5,gilt:2,enamel:2,box:2},spa:{halo:4,metal:3,paint:1.5},hair:{paint:3,metal:2,gilt:2,halo:1},
  cafe:{paint:4,gilt:3,enamel:2.5,metal:1.5,halo:1},bakery:{paint:4,gilt:4,enamel:2},tea:{gilt:3,paint:3,enamel:2},sweets:{gilt:4,paint:4,enamel:2},icecream:{paint:4,box:2,enamel:3},resto:{gilt:4,paint:3,metal:3,halo:2,stone:0.7,enamel:0.8},
  _:{gilt:3,paint:3,metal:2.5,halo:1.4,enamel:1.4,stone:0.8}};
/* how often a trade still has its neon tube (the rest are lettered). pj: on Place Jacques-Cartier, the lit square */
const NEON={bar:0.34,club:1,pub:0.15,grill:0.34,icecream:0.3,pizza:0.22,asian:0.25,souvenir:0.16,corner:0.3,cafe:0.1,tattoo:0.6,resto:0.08,theatre:0.8};
export function tradeKey(r){const n=strip(r.name);if(/discot|night ?club|nightlife|\bclub\b/.test(n))return 'club';if(/theatre|theater|cinema|cabaret/.test(n))return 'theatre';
  const dp={resto:'tables',cafe:'cafe',bar:'bar',hotel:'lobby',gallery:'gallery',care:'salon',office:'desk',bank:'desk',shop:'shelves',boutique:'racks',grocery:'shelves',fast:'tables'}[r.cat];return goodsOf(r.name,{dp:r.dp||dp});}
export const neonFor=(r,k)=>h1(r.name,'neon')<(NEON[k]||0.04)+(r.pj?0.3:0);

/* the sign of one business, dealt once. r: a BIZSIGNS record (name, x, z, cat, pj, fr: its front's paint); sp: its spec (t, t2, f or gf, c) */
export function signDesign(r,sp){const n=r.name,k=tradeKey(r),W0=WANT[k]||WANT._,L=[];for(const b in W0)L.push([b,W0[b]]);const tot=L.reduce((a,b)=>a+b[1],0);
  const roll=s=>{let v=h1(n,s)*tot;for(const [b,w] of L){v-=w;if(v<=0)return b;}return L[0][0];};
  const board=i=>{const u=h1(n,'bd'+i);if(i===0&&r.fr&&lumOf(r.fr)<0.6)return mul(r.fr,0.8);return u<0.68?pickH(n,'bk'+i,DARK):pickH(n,'bl'+i,PALE);};
  const d=choose('sign',r.x,r.z,320,n,60,i=>{const b=roll('b'+i);let bg,fg,mt=null;
    if(b==='stone'){bg=pickH(n,'st'+i,STONE);fg=pickH(n,'sf'+i,['cut','ink','umber','oxblood','cut']);}
    else if(b==='metal'){bg=h1(n,'mb'+i)<0.5&&r.fr?mul(r.fr,lumOf(r.fr)>0.5?0.94:0.88):pickH(n,'mp'+i,[...DARK,'#6a6a66','#8c877c','#3c4044']);mt=lumOf(bg)<0.45?pickH(n,'mm'+i,['brass','steel','white','copper','gold','pewter']):pickH(n,'mn'+i,['black','bronze','black','steel']);if(conOf(bg,METALS[mt][1])<3)mt=conOf(bg,METALS.white[1])>conOf(bg,METALS.black[1])?'white':'black';fg=mt;}
    else if(b==='halo'){bg=pickH(n,'hb'+i,['#1c1d20','#2a2620','#20282a','#2c2024','#38342e','#1a2430','#30382f']);fg=pickH(n,'hf'+i,['white','cream','brass','copper','steel']);}
    else if(b==='box'){const c=satBoard(sp.c,n,i);bg=h1(n,'bi'+i)<0.4?'#dcd8ca':c;fg=lumOf(bg)<0.5?'white':'own';if(fg==='own')mt=mul(c,0.8);}
    else{bg=board(i);const dk=lumOf(bg)<0.45;fg=b==='gilt'?(dk?'gold':pickH(n,'gl'+i,FG_L)):dk?pickH(n,'fd'+i,FG_D):pickH(n,'fl'+i,FG_L);}
    if(i<44&&twinAt('signboard',r.x,r.z,24,qcol(bg),n)<Infinity)return null;/* (not the board of the shop next door) */
    const orn=pickH(n,'or'+i,ORN),sh=b==='enamel'?pickH(n,'es'+i,['oval','round','rect','oct','arch','pill']):b==='halo'||b==='metal'?pickH(n,'ms'+i,['full','full','fit']):b==='stone'?'full':pickH(n,'gs'+i,['full','full','full','fit','swell','notch']);
    return [[b,qcol(bg),fg,orn,sh].join('|'),{b,bg,fg,mt,orn,sh}];});
  remember('signboard',r.x,r.z,qcol(d.bg),n);
  const lines=LINE[k]||[],own=strip(n+' '+(sp.t||''));let sub=sp.t2||'';if(!sub&&lines.length&&h1(n,'sb')<0.55&&!String(sp.t||'').includes('\n')){const s=pickH(n,'sl',lines),w=strip(s).split(/[^a-z]+/).filter(q=>q.length>3).map(q=>q.slice(0,5));if(!w.some(q=>own.includes(q)))sub=s;}
  const ic=sp.i||(sp.mk&&sp.mk.g)||pickH(n,'ic',ICON[k]||ICON.general);
  const [hsh,hbr]=choose('hangboard',r.x,r.z,64,n,21,i=>{const s=pickH(n,'hs'+(i||''),['oval','shield','rect','round','arch','swallow','oct']),q=Math.floor(h1(n,'hr'+(i||''))*4);return [[s,q,ic].join('|'),[s,q]];});
  const hb={sh:hsh,bg:d.b==='stone'||d.b==='metal'?pickH(n,'hc',DARK):d.b==='halo'||d.b==='box'?pickH(n,'hd',DARK):d.bg,ic,br:hbr,words:h1(n,'hw')<0.45};
  hb.fg=lumOf(hb.bg)<0.45?(d.fg in METALS&&d.fg!=='black'?d.fg:pickH(n,'hf',['gold','cream','copper','straw'])):pickH(n,'hg',FG_L);
  return {...d,k,sub,hb,up:h1(n,'up')<0.4,tk:h1(n,'tk'),lamp:d.b==='gilt'||d.b==='paint'||d.b==='stone'?pickH(n,'lp',['goose','goose','bar','none','bar']):d.b==='metal'?pickH(n,'lq',['bar','none','strip']):'none'};}
const satBoard=(c,n,i)=>{const [r,g,b]=rgb(c||'#a83030'),mx=Math.max(r,g,b,1),mn=Math.min(r,g,b);if((mx-mn)/mx<0.3)return pickH(n,'sc'+i,['#8a1c1c','#1c4a7a','#1c6a46','#b05a14','#5a2a6a','#0f5a62']);const k=Math.min(1,165/mx);return hex(r*k,g*k,b*k);};

// ---------------------------------------------------------------- the lettering, on a clear canvas (its alpha is its cover)
const LS=typeof CanvasRenderingContext2D!=='undefined'&&'letterSpacing' in CanvasRenderingContext2D.prototype;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const fillOf=(g,fg,y0,y1)=>{const m=METALS[fg];if(!m)return FLAT[fg]||fg;const gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,m[0]);gr.addColorStop(0.42,m[1]);gr.addColorStop(0.55,mix(m[1],m[2],0.55));gr.addColorStop(0.62,m[1]);gr.addColorStop(1,m[2]);return gr;};
/* one word shape drawn the way its build makes it: put(style, dx, dy) fills or strokes the glyphs. s the letters' height in px */
function letters(g,put,sg,s,y0,y1){const e=Math.max(1,s*0.045);const b=sg.b,fg=sg.fg==='own'?sg.mt:sg.fg;g.lineJoin='round';
  if(b==='stone'){/* cut into the block: the upper left wall of the cut in shade, the lower right in light */
    put('rgba(255,250,236,.62)',e*0.9,e*0.9);put('rgba(20,16,10,.72)',-e*0.7,-e*0.7);put(fg==='cut'?mul(sg.bg,0.52):fillOf(g,fg,y0,y1),0,0);return;}
  if(b==='metal'||b==='halo'){/* standing off the panel: a soft shadow away from the letters, their sides, their faces */
    g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=s*0.09;g.shadowOffsetX=s*0.05;g.shadowOffsetY=s*0.09;put('#000',0,0);g.restore();const m=METALS[fg]||[FLAT[fg],FLAT[fg],mul(FLAT[fg]||fg,0.5)];for(let i=3;i>0;i--)put(m[2],e*0.32*i,e*0.42*i);put(fillOf(g,METALS[fg]?fg:fg,y0,y1),0,0);return;}
  if(b==='gilt'){/* carved and gilded: a dark outline, a thick edge, the leaf's own shine */
    g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=s*0.05;g.shadowOffsetX=s*0.03;g.shadowOffsetY=s*0.05;put('#000',0,0);g.restore();const pale=lumOf(sg.bg)>=0.45,m=METALS[fg]||[mix(FLAT[fg],'#ffffff',0.3),FLAT[fg],mul(FLAT[fg],0.5)];for(let i=3;i>0;i--)put(pale?mix(m[2],sg.bg,0.25):m[2],e*0.36*i,e*0.36*i);put(fillOf(g,fg,y0,y1),0,0);if(METALS[fg])put('rgba(255,246,208,.8)',0,0,Math.max(0.7,e*0.28));return;}
  if(b==='paint'){/* a sign-writer's: a block shade down to the right in a second colour, a fine keyline, the letter flat */
    const c=FLAT[fg]||(METALS[fg]&&METALS[fg][1])||fg,dk=lumOf(sg.bg)<0.45,sh=sg.tk<0.33?mul(sg.bg,dk?0.35:0.55):sg.tk<0.66?mix(sg.bg,dk?'#c84a30':'#7a2a1a',0.7):mix(c,sg.bg,0.62);for(let i=5;i>0;i--)put(sh,e*0.36*i,e*0.36*i);if(sg.tk>0.5)put(sg.bg,0,0,e*1.1);put(c,0,0);return;}
  /* enamel, box: flat, crisp */
  put(METALS[fg]?METALS[fg][1]:FLAT[fg]||fg,0,0);}
/* the name (one line or two) and the small line, fitted to a slot W×H; css(z) its font at z px, up the words' case. Returns the canvas and its used span */
const whole=t=>{t=String(t);return t.includes(')')?t:t.replace(/\s*\([^)]*$/,'');};/* (a listing cut short in the data leaves a bracket open: "(ORS") */
export function paintFace(r,sp,sg,W,H,css,up,ls){const c=cv(W,H),g=c.getContext('2d');const T=String(up(whole(sp.t||r.name))).split('\n').slice(0,2),two=T.length>1,sub=sg.sub?(sg.up?sg.sub.toLocaleUpperCase('fr-CA'):sg.sub):'';
  g.textAlign='center';g.textBaseline='alphabetic';const orn=sg.b!=='metal'&&sg.b!=='halo'&&!sub?0:0,room=W-20-orn;
  g.font=css(100);if(LS)g.letterSpacing=(ls*100)+'px';let a=0,ds=0,tw=1;for(const l of T){const m=g.measureText(l);a=Math.max(a,m.actualBoundingBoxAscent||70);ds=Math.max(ds,m.actualBoundingBoxDescent||0);tw=Math.max(tw,m.width);}
  const band=H*(two?0.36:sub?0.5:0.64);let s=Math.min(H*0.86,100*band/Math.max(20,a+ds));if(tw*s/100*0.66>room)s=Math.max(12,room/(tw*0.0066));const kx=Math.min(1,room/(tw*s/100)),A=a*s/100,D=ds*s/100,w=tw*s/100*kx;
  const S2=Math.max(11,Math.round(H*0.135)),f2=sg.tk<0.4?`600 ${S2}px "Avenir Next","Gill Sans",Avenir,Arial,sans-serif`:sg.tk<0.7?`italic 400 ${S2+2}px Georgia,"Times New Roman",serif`:`500 ${S2}px Copperplate,Georgia,serif`,ls2=sg.up?S2*0.16:S2*0.05;let w2=0;
  if(sub){g.font=f2;if(LS)g.letterSpacing=ls2+'px';w2=Math.min(room,g.measureText(sub).width);}
  const ys=two?[H*0.29,H*0.7]:sub?[H*0.4]:[H*0.5],mx=W/2;
  T.forEach((l,i)=>{const y=ys[i]+(A-D)/2;g.font=css(s);if(LS)g.letterSpacing=(ls*s)+'px';letters(g,(st,dx,dy,lw)=>{g.save();g.translate(mx+dx,y+dy);g.scale(kx,1);if(lw){g.strokeStyle=st;g.lineWidth=lw;g.strokeText(l,0,0);}else{g.fillStyle=st;g.fillText(l,0,0);}g.restore();},sg,A+D,y-A,y+D);});
  if(sub){g.font=f2;if(LS)g.letterSpacing=ls2+'px';const y=H*0.86,q=sg.b==='stone'?(sg.fg==='cut'?mul(sg.bg,0.5):FLAT[sg.fg]||'#3a2c18'):METALS[sg.fg]?METALS[sg.fg][sg.fg==='black'?1:0]:sg.fg==='own'?sg.mt:FLAT[sg.fg];const m2=Math.min(1,w2/Math.max(1,g.measureText(sub).width));
    g.save();g.translate(mx,y);g.scale(m2,1);g.fillStyle=mix(q,sg.bg,0.12);g.fillText(sub,0,0);g.restore();/* a fine rule either side of it, as long as the name */const x1=w2/2+10,x2=Math.min(room/2,Math.max(w/2-4,x1));if(x2-x1>16){g.fillStyle=mix(q,sg.bg,0.35);for(const e of [-1,1]){g.fillRect(e<0?mx-x2:mx+x1,y-S2*0.36,x2-x1,1.6);if(sg.orn==='diamond'){g.save();g.translate(mx+e*x1,y-S2*0.32);g.rotate(PI/4);g.fillRect(-2.6,-2.6,5.2,5.2);g.restore();}}}}
  if(LS)g.letterSpacing='0px';const half=Math.max(w,w2)/2+9;return {c,x0:Math.max(0,Math.floor(mx-half)),x1:Math.min(W,Math.ceil(mx+half)),tx0:Math.max(0,mx-w/2-4),tx1:Math.min(W,mx+w/2+4)};}

/* the hanging board, painted lying on its side in a slot (its foot to the left): w×h px as it hangs. Its picture, the name or its first letters */
export function paintHang(r,sp,sg,W,H,css,up){const c=cv(W,H),g=c.getContext('2d'),hb=sg.hb,q=hb.fg;/* hangs hw wide (H px) and hh tall */const hw=H,hh=Math.min(W,Math.round(H*hangAsp(hb)));
  g.save();g.translate(hh,0);g.rotate(PI/2);/* now x across the board 0..hw, y down it 0..hh */const cx=hw/2;const base=METALS[q]?METALS[q][1]:FLAT[q]||'#efe4c8';
  const words=up(whole(sp.t||r.name).split('\n')[0]).split(/\s+/).filter(Boolean);const ic=iconPath(hb.ic),bot=hb.words&&words.length<4?0.36:0;const pad=hb.sh==='oval'||hb.sh==='round'?0.2:hb.sh==='shield'||hb.sh==='swallow'?0.17:0.13;
  const s=Math.min(hw*(1-pad*2),hh*(1-pad*1.7-bot)),oy=hh*(bot?pad*0.8:0.5)-(bot?0:s/2);
  if(ic){const k=s/100;for(const [dx,dy,st,lw] of [[2.2,2.6,'rgba(0,0,0,.45)',7.4],[0,0,base,6.6],[-0.5,-0.6,METALS[q]?METALS[q][0]:mix(base,'#ffffff',0.35),2]]){g.save();g.translate(cx-s/2+dx,oy+dy);g.scale(k,k);g.strokeStyle=st;g.lineWidth=lw;g.lineCap='round';g.lineJoin='round';g.stroke(ic);g.restore();}}
  if(bot){const L=words.length>1&&words.join(' ').length>9?[words.slice(0,Math.ceil(words.length/2)).join(' '),words.slice(Math.ceil(words.length/2)).join(' ')]:[words.join(' ')];const bh=hh*bot*0.62/L.length;g.textAlign='center';g.textBaseline='alphabetic';L.forEach((t,i)=>{g.font=css(100);const m=g.measureText(t),z=Math.min(100*bh*0.86/Math.max(30,(m.actualBoundingBoxAscent||70)),100*hw*(1-pad*1.8)/Math.max(1,m.width)*1.25);g.font=css(z);const w=g.measureText(t).width,kx=Math.min(1,hw*(1-pad*1.8)/w);
      for(const [d,st] of [[1.4,'rgba(0,0,0,.5)'],[0,base]]){g.save();g.translate(cx+d,oy+s+hh*0.05+bh*(i+0.86)+d);g.scale(kx,1);g.fillStyle=st;g.fillText(t,0,0);g.restore();}});}
  g.restore();return {c,w:hh,h:hw};}
export const hangAsp=hb=>({oval:1.3,shield:1.22,rect:1.3,round:1,arch:1.36,swallow:1.42,oct:1.1})[hb.sh]||1.2;
