// ============================================================================
//  MIKO — street graffiti (2026-12-06): one canvas atlas of our own pieces, drawn once from a seed (wildstyle burners with invented
//  names, bubble letters, throw-ups, tags, roller letters, original characters, stickers, paste-ups, buffed-out patches), laid on
//  walls as flat quads that all go into ONE mesh with ONE material (a decal: the looks keep its real colours, core.js dcl).
//  Callers queue quads (gq) while the town is built; grafFlush makes the mesh once.
// ============================================================================
import {THREE,scene,mkCanvas} from './core.js';

let sd=20261206;const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647);const rr=(a,b)=>a+(b-a)*rnd(),ri=(a,b)=>Math.floor(rr(a,b+1)),pk=a=>a[Math.floor(rnd()*a.length)];
export const grnd=rnd;/* (the placements draw from here too: the town's own dice are left alone) */
const NAMES=['ZOOKA','MERKZ','LUVO','KRYPE','SOLEY','BRIX','TAKO','FENDO','QWIRK','DOOMZ','PIXL','RAYZE','OKRA','MOSK','VELO','JINXO','NUKA','SAVR','GORP','WEXA','KOBI','TRUZ','BLOOM','FIZO','HUSK','YOLKA'];
const CREWS=['TKO','SDK','MKC','LFC','RDM','ZYX','KBN'];
const PAL=[{f:['#ff3b6b','#ffb02e','#fff36a'],o:'#ffffff',c:'#2a1240',d:'#14081f'},{f:['#28e0c8','#2a7bff','#c45cff'],o:'#101018',c:'#ffe04a',d:'#0c2440'},{f:['#b6ff3b','#2ad16a','#0e8a5a'],o:'#ffffff',c:'#3a1a5a',d:'#0a2a18'},
  {f:['#ff8a1e','#ff3d2e','#9a1240'],o:'#fff0c8',c:'#1c2a5a',d:'#300a10'},{f:['#9ad8ff','#ffffff','#7a8cff'],o:'#1a1a2a',c:'#ff4aa8',d:'#20204a'},{f:['#ffe14a','#ff9a3a','#ff4a8a'],o:'#202020',c:'#2ac8ff',d:'#3a1a10'},
  {f:['#e84aff','#7a2aff','#2a1a8a'],o:'#ffffff',c:'#ffd23a',d:'#16083a'},{f:['#ff5a3a','#ffffff','#2a9aff'],o:'#121212',c:'#ffe8d0',d:'#401010'}];
const FONT={block:'"Arial Black","Impact",sans-serif',impact:'Impact,"Arial Black",sans-serif',round:'"Arial Rounded MT Bold","Arial Black",sans-serif',
  tag:['"Marker Felt"','Noteworthy','"Bradley Hand"','Chalkduster','"Comic Sans MS"'].map(f=>f+',cursive')};
const W=2048,H=2560;export const GCELLS={};/* kind -> [{u0,v0,u1,v1,a}] (a: width over height) */
let TEX=null,MAT=null;
function cell(kind,x,y,w,h){(GCELLS[kind]||(GCELLS[kind]=[])).push({u0:x/W,u1:(x+w)/W,v0:1-(y+h)/H,v1:1-y/H,a:w/h});}

/* letters laid out with a lean, a skew, a bounce and a scale each; drawn by fn(ctx) in each letter's frame */
function layout(g,txt,font,size,w,lean){g.font=`900 ${size}px ${font}`;const L=[];let x=0;for(const ch of txt){const s=rr(0.86,1.16),cw=g.measureText(ch).width*s;L.push({ch,x:x+cw/2,s,a:rr(-lean,lean),k:rr(-0.38,0.12)*(lean>0.1?1:0.4),dy:rr(-0.11,0.11)*size});x+=cw*rr(0.7,0.84);}
  const sc=Math.min(1,w/(x+size*0.3));return {L,sc,tw:x*sc,size};}
function letters(g,P,cx,cy,fn){const {L,sc,tw,size}=P;g.save();g.translate(cx-tw/2,cy);g.scale(sc,sc);for(const l of L){g.save();g.translate(l.x,l.dy);g.rotate(l.a);g.transform(1,0,l.k,1,0,0);g.scale(l.s,l.s);fn(g,l);g.restore();}g.restore();}
const off=(w,h)=>{const c=mkCanvas(w,h);return [c,c.getContext('2d')];};
function star(g,x,y,r,col){g.fillStyle=col;g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*0.22:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();g.fill();}
function drips(g,x0,x1,y,col,n,len){g.strokeStyle=col;g.fillStyle=col;g.lineCap='round';for(let i=0;i<n;i++){const x=rr(x0,x1),l=rr(len*0.3,len),lw=rr(2.5,6);g.lineWidth=lw;g.beginPath();g.moveTo(x,y-4);g.lineTo(x,y+l);g.stroke();g.beginPath();g.arc(x,y+l,lw*0.85,0,7);g.fill();}}
/* a fill drawn on its own, then patterned only where the letters are (source-atop), then put down */
function fillLayer(w,h,shape,pal){const [c,g]=off(w,h);const gr=g.createLinearGradient(0,h*0.2,0,h*0.85);pal.f.forEach((col,i)=>gr.addColorStop(i/(pal.f.length-1),col));g.fillStyle=gr;shape(g);
  g.globalCompositeOperation='source-atop';
  const t=ri(0,3);if(t===0){g.fillStyle=pal.f[2]+'cc';for(let x=-h;x<w;x+=rr(30,60)){g.beginPath();g.moveTo(x,0);g.lineTo(x+16,0);g.lineTo(x+16+h,h);g.lineTo(x+h,h);g.fill();}}/* stripes */
  else if(t===1){g.fillStyle=pal.f[0];g.beginPath();g.moveTo(0,h*0.5);for(let x=0;x<=w;x+=26)g.lineTo(x,h*(0.5+((x/26)%2?0.07:-0.07)));g.lineTo(w,h);g.lineTo(0,h);g.fill();}/* a zigzag split */
  else if(t===2){for(let i=0;i<40;i++){g.fillStyle=pk(pal.f)+'aa';g.beginPath();g.arc(rr(0,w),rr(0,h),rr(3,12),0,7);g.fill();}}/* bubbles */
  else{g.fillStyle=pal.c+'88';for(let i=0;i<7;i++){g.beginPath();g.ellipse(rr(0,w),rr(h*0.3,h),rr(20,60),rr(8,20),rr(0,3),0,7);g.fill();}}/* blobs */
  g.strokeStyle='rgba(255,255,255,0.85)';g.lineCap='round';for(let i=0;i<14;i++){const x=rr(0,w),y=rr(h*0.25,h*0.5),l=rr(8,26);g.lineWidth=rr(3,6);g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y-l*0.2);g.stroke();}/* shines */
  return c;}

// ---- the kinds
function piece(G,X,Y,w,h){const pal=pk(PAL),name=pk(NAMES),size=h*0.6;const [c,g]=off(w,h);const P=layout(g,name,FONT.block,size,w*0.84,0.24),cx=w/2,cy=h*0.72;
  g.lineJoin='round';g.font=`900 ${size}px ${FONT.block}`;g.textAlign='center';
  /* a cloud behind, the 3D drop, the outline, the fill, the cut lines */
  letters(g,P,cx,cy,(q,l)=>{q.strokeStyle=pal.c;q.lineWidth=size*0.5;q.strokeText(l.ch,0,0);q.fillStyle=pal.c;q.fillText(l.ch,0,0);});
  for(let d=12;d>0;d--)letters(g,P,cx+d*1.6,cy+d*1.4,(q,l)=>{q.fillStyle=pal.d;q.fillText(l.ch,0,0);q.strokeStyle=pal.d;q.lineWidth=size*0.12;q.strokeText(l.ch,0,0);});
  letters(g,P,cx,cy,(q,l)=>{q.strokeStyle=pal.o;q.lineWidth=size*0.16;q.strokeText(l.ch,0,0);});
  g.drawImage(fillLayer(w,h,q=>{q.font=`900 ${size}px ${FONT.block}`;q.textAlign='center';letters(q,P,cx,cy,(r,l)=>r.fillText(l.ch,0,0));},pal),0,0);
  letters(g,P,cx,cy,(q,l)=>{q.strokeStyle=pal.d;q.lineWidth=size*0.025;q.strokeText(l.ch,0,0);});
  /* arrows out of the letters */
  for(let i=0;i<ri(1,3);i++){const l=pk(P.L),sx=cx-P.tw/2+l.x*P.sc,sy=cy-size*0.6,dir=rnd()<0.5?-1:1,ex=sx+dir*rr(60,140),ey=sy-rr(10,40);
    for(const [col,lw] of [[pal.o,size*0.17],[pk(pal.f),size*0.07]]){g.strokeStyle=col;g.fillStyle=col;g.lineWidth=lw;g.lineCap='round';g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo((sx+ex)/2,sy-rr(40,70),ex,ey);g.stroke();
      const a=Math.atan2(ey-sy+30,ex-sx),r=lw*1.6;g.beginPath();g.moveTo(ex+Math.cos(a)*r,ey+Math.sin(a)*r);g.lineTo(ex+Math.cos(a+2.4)*r,ey+Math.sin(a+2.4)*r);g.lineTo(ex+Math.cos(a-2.4)*r,ey+Math.sin(a-2.4)*r);g.fill();}}
  drips(g,cx-P.tw*0.45,cx+P.tw*0.45,cy+size*0.08,pk(pal.f),ri(3,7),h*0.22);
  for(let i=0;i<ri(2,5);i++)star(g,rr(w*0.05,w*0.95),rr(h*0.1,h*0.5),rr(8,18),'#ffffff');
  g.font=`700 ${h*0.11}px ${pk(FONT.tag)}`;g.fillStyle=pal.o;g.textAlign='left';g.fillText(pk(CREWS)+' '+ri(10,26),w*0.72,h*0.95);
  G.drawImage(c,X,Y);}
function bubble(G,X,Y,w,h){const pal=pk(PAL),name=pk(NAMES).slice(0,ri(3,5)),size=h*0.68;const [c,g]=off(w,h);const P=layout(g,name,FONT.round,size,w*0.86,0.12),cx=w/2,cy=h*0.74;g.lineJoin='round';
  g.font=`900 ${size}px ${FONT.round}`;g.textAlign='center';
  letters(g,P,cx+7,cy+7,(q,l)=>{q.strokeStyle='#111';q.lineWidth=size*0.3;q.strokeText(l.ch,0,0);});
  letters(g,P,cx,cy,(q,l)=>{q.strokeStyle='#111';q.lineWidth=size*0.3;q.strokeText(l.ch,0,0);q.strokeStyle=pal.o==='#101018'||pal.o==='#121212'||pal.o==='#202020'?'#ffffff':pal.o;q.lineWidth=size*0.17;q.strokeText(l.ch,0,0);});
  g.drawImage(fillLayer(w,h,q=>{q.font=`900 ${size}px ${FONT.round}`;q.textAlign='center';letters(q,P,cx,cy,(r,l)=>r.fillText(l.ch,0,0));},{...pal,f:[pal.f[0],pal.f[0],pal.f[1]]}),0,0);
  g.fillStyle='rgba(255,255,255,0.9)';for(const l of P.L){const x=cx-P.tw/2+l.x*P.sc-size*0.12,y=cy-size*0.55+l.dy*P.sc;g.beginPath();g.ellipse(x,y,size*0.07,size*0.035,-0.5,0,7);g.fill();}
  if(rnd()<0.6)drips(g,cx-P.tw*0.4,cx+P.tw*0.4,cy+size*0.1,pal.f[0],ri(2,4),h*0.18);G.drawImage(c,X,Y);}
function throwup(G,X,Y,w,h){const o=pk(['#f2f2f2','#c8c8d0','#111111','#ff2a6a','#ffe040']),f=pk(['#111111','#2a2adf','#e8e8e8','#ff4a2a','#1ab05a','#7a2aff']);const name=pk(NAMES).slice(0,ri(2,4)),size=h*0.74;const [c,g]=off(w,h);
  const P=layout(g,name,FONT.round,size,w*0.9,0.16),cx=w/2,cy=h*0.76;g.lineJoin='round';g.font=`900 ${size}px ${FONT.round}`;g.textAlign='center';
  letters(g,P,cx,cy,(q,l)=>{q.strokeStyle=o;q.lineWidth=size*0.22;q.strokeText(l.ch,0,0);});letters(g,P,cx+rr(-3,3),cy+rr(-3,3),(q,l)=>{q.fillStyle=f;q.fillText(l.ch,0,0);});
  if(f!==o){g.globalAlpha=0.5;letters(g,P,cx+5,cy,(q,l)=>{q.strokeStyle=o;q.lineWidth=3;q.strokeText(l.ch,0,0);});g.globalAlpha=1;}/* (a quick inner line, half there) */
  drips(g,cx-P.tw*0.4,cx+P.tw*0.4,cy+size*0.12,o,ri(1,4),h*0.2);G.drawImage(c,X,Y);}
function tag(G,X,Y,w,h){const [c,g]=off(w,h);const n=ri(1,2);for(let k=0;k<n;k++){const col=pk(['#111111','#111111','#e8e8f0','#ff2a4a','#2a6aff','#c0c0c8','#20c060']),size=h*(k?0.36:0.6),x=k?rr(w*0.55,w*0.8):rr(w*0.25,w*0.45),y=k?rr(h*0.4,h*0.5):h*0.7;
    g.save();g.translate(x,y);g.rotate(rr(-0.25,0.12));g.transform(1,0,-0.3,1,0,0);g.font=`700 ${size}px ${pk(FONT.tag)}`;g.textAlign='center';g.fillStyle=col;g.strokeStyle=col;g.lineWidth=size*0.08;const t=pk(NAMES).toLowerCase().slice(0,ri(3,5));g.strokeText(t,0,0);g.fillText(t,0,0);
    const tw=g.measureText(t).width;g.lineWidth=size*0.06;g.lineCap='round';g.beginPath();g.moveTo(-tw/2,size*0.15);g.bezierCurveTo(-tw*0.2,size*0.35,tw*0.3,size*0.05,tw*0.6,size*0.2);g.stroke();
    if(rnd()<0.5){g.beginPath();g.ellipse(-tw*0.2,-size*0.85,size*0.25,size*0.08,0,0,7);g.stroke();}else if(rnd()<0.5){g.beginPath();g.moveTo(-tw*0.3,-size*0.7);for(let i=0;i<5;i++)g.lineTo(-tw*0.3+i*size*0.12,-size*(i%2?0.7:1.0));g.stroke();}/* a halo or a crown */
    g.restore();if(rnd()<0.5)drips(g,x-size,x+size,y+size*0.1,col,ri(1,3),h*0.25);}G.drawImage(c,X,Y);}
function roller(G,X,Y,w,h){const col=pk(['#f2f2f2','#ff3a3a','#2a8aff','#ffd400','#1ad07a','#ff66cc','#111111']);const [c,g]=off(w,h);const name=pk(NAMES),size=h*0.95;g.font=`900 ${size}px ${FONT.impact}`;g.textAlign='center';
  const tw=g.measureText(name).width,sx=Math.min(1,w*0.94/tw);g.save();g.translate(w/2,h*0.9);g.scale(sx,1);g.fillStyle=col;g.fillText(name,0,0);g.restore();
  g.globalCompositeOperation='destination-out';for(let y=0;y<h;y+=rr(5,11)){g.fillStyle=`rgba(0,0,0,${rr(0.15,0.55)})`;g.fillRect(0,y,w,rr(1,3));}for(let i=0;i<900;i++){g.fillStyle='rgba(0,0,0,0.8)';g.fillRect(rr(0,w),rr(0,h),rr(1,4),rr(1,3));}
  g.globalCompositeOperation='source-over';drips(g,w*0.05,w*0.95,h*0.86,col,ri(4,9),h*0.12);G.drawImage(c,X,Y);}
/* original characters, one per cell: a one-eyed blob, a box beast, an antenna robot, a cloud, a three-eyed alien, a mushroom kid, a toothy ghost, a cat-eared bean */
function character(G,X,Y,w,h,k){const [c,g]=off(w,h),pal=pk(PAL),fc=pal.f[0],fc2=pal.f[1],ink='#111';g.lineJoin='round';g.lineCap='round';g.lineWidth=7;g.strokeStyle=ink;const cx=w/2,cy=h*0.55;
  const eye=(x,y,r,lid)=>{g.fillStyle='#fff';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke();g.fillStyle=ink;g.beginPath();g.arc(x+r*0.25,y+r*0.15,r*0.42,0,7);g.fill();if(lid){g.fillStyle=fc2;g.beginPath();g.arc(x,y,r,Math.PI,0);g.fill();g.stroke();}g.fillStyle='#fff';g.beginPath();g.arc(x+r*0.05,y-r*0.1,r*0.13,0,7);g.fill();};
  const blob=(pts)=>{g.fillStyle=fc;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<=pts.length;i++){const a=pts[i%pts.length],b=pts[(i+1)%pts.length];g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}g.fill();g.stroke();};
  switch(k%8){
    case 0:blob([[cx-80,cy+70],[cx-95,cy-40],[cx-30,cy-100],[cx+50,cy-95],[cx+95,cy-20],[cx+85,cy+75]]);eye(cx,cy-25,36);g.fillStyle=ink;g.beginPath();g.moveTo(cx-40,cy+35);g.quadraticCurveTo(cx,cy+70,cx+45,cy+30);g.closePath();g.fill();g.fillStyle='#fff';for(let i=0;i<4;i++)g.fillRect(cx-28+i*16,cy+36,10,12);break;
    case 1:g.fillStyle=fc;g.fillRect(cx-85,cy-80,170,150);g.strokeRect(cx-85,cy-80,170,150);eye(cx-38,cy-25,22,1);eye(cx+38,cy-25,22,1);g.fillStyle=ink;g.fillRect(cx-55,cy+20,110,30);g.fillStyle='#fff';for(let i=0;i<5;i++){g.beginPath();g.moveTo(cx-50+i*22,cy+20);g.lineTo(cx-39+i*22,cy+38);g.lineTo(cx-28+i*22,cy+20);g.fill();}break;
    case 2:g.fillStyle=fc2;g.beginPath();g.moveTo(cx,cy-80);g.lineTo(cx,cy-115);g.stroke();g.fillStyle=pal.c;g.beginPath();g.arc(cx,cy-118,12,0,7);g.fill();g.stroke();g.fillStyle=fc;g.beginPath();g.roundRect(cx-80,cy-80,160,140,26);g.fill();g.stroke();
      g.fillStyle=ink;g.beginPath();g.roundRect(cx-60,cy-55,120,55,14);g.fill();g.fillStyle='#7affea';g.fillRect(cx-42,cy-38,24,18);g.fillRect(cx+18,cy-38,24,18);g.strokeStyle=ink;g.beginPath();for(let i=0;i<6;i++)g.lineTo(cx-45+i*18,cy+28+(i%2?10:0));g.stroke();break;
    case 3:g.fillStyle='#f4f4f8';g.beginPath();for(const [x,y,r] of [[cx-60,cy,48],[cx,cy-30,62],[cx+62,cy,46],[cx,cy+25,55]])g.arc(x,y,r,0,7);g.fill();g.stroke();g.fillStyle='#f4f4f8';g.beginPath();for(const [x,y,r] of [[cx-60,cy,44],[cx,cy-30,58],[cx+62,cy,42],[cx,cy+25,51]])g.arc(x,y,r,0,7);g.fill();
      g.fillStyle=ink;g.beginPath();g.arc(cx-25,cy-10,9,0,7);g.arc(cx+25,cy-10,9,0,7);g.fill();g.beginPath();g.arc(cx,cy+15,18,0,Math.PI);g.stroke();drips(g,cx-60,cx+60,cy+70,fc,4,60);break;
    case 4:blob([[cx-60,cy+80],[cx-90,cy-10],[cx-50,cy-95],[cx+50,cy-95],[cx+90,cy-10],[cx+60,cy+80]]);eye(cx-35,cy-35,18);eye(cx+35,cy-35,18);eye(cx,cy-65,15);g.beginPath();g.arc(cx,cy+15,30,0.2,Math.PI-0.2);g.stroke();break;
    case 5:g.fillStyle=fc;g.beginPath();g.ellipse(cx,cy-40,100,60,0,Math.PI,0);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';for(const [x,y,r] of [[cx-50,cy-65,14],[cx+20,cy-80,18],[cx+60,cy-55,11]]){g.beginPath();g.arc(x,y,r,0,7);g.fill();}
      g.fillStyle='#f8e0c0';g.beginPath();g.roundRect(cx-45,cy-40,90,100,20);g.fill();g.stroke();eye(cx-20,cy,13);eye(cx+20,cy,13);g.beginPath();g.moveTo(cx-12,cy+32);g.lineTo(cx+12,cy+32);g.stroke();break;
    case 6:g.fillStyle=fc;g.beginPath();g.moveTo(cx-80,cy+90);g.lineTo(cx-80,cy-30);g.arc(cx,cy-30,80,Math.PI,0);g.lineTo(cx+80,cy+90);for(let i=0;i<5;i++)g.lineTo(cx+80-(i+0.5)*32,cy+(i%2?70:95));g.closePath();g.fill();g.stroke();
      eye(cx-30,cy-35,20);eye(cx+30,cy-35,20);g.fillStyle=ink;g.beginPath();g.ellipse(cx,cy+20,32,20,0,0,7);g.fill();g.fillStyle='#fff';g.fillRect(cx-20,cy+2,10,12);g.fillRect(cx+10,cy+2,10,12);break;
    default:g.fillStyle=fc;g.beginPath();g.moveTo(cx-70,cy-60);g.lineTo(cx-55,cy-115);g.lineTo(cx-25,cy-80);g.lineTo(cx+25,cy-80);g.lineTo(cx+55,cy-115);g.lineTo(cx+70,cy-60);g.quadraticCurveTo(cx+95,cy+60,cx,cy+90);g.quadraticCurveTo(cx-95,cy+60,cx-70,cy-60);g.fill();g.stroke();
      eye(cx-30,cy-20,20,1);eye(cx+30,cy-20,20,1);g.beginPath();g.moveTo(cx-20,cy+30);g.quadraticCurveTo(cx-10,cy+42,cx,cy+30);g.quadraticCurveTo(cx+10,cy+42,cx+20,cy+30);g.stroke();}
  if(rnd()<0.6){g.font=`700 22px ${pk(FONT.tag)}`;g.fillStyle=ink;g.textAlign='center';g.fillText(pk(NAMES).toLowerCase(),cx+50,h-12);}G.drawImage(c,X,Y);}
function stickers(G,X,Y,w,h){const [c,g]=off(w,h);for(let i=0;i<ri(4,6);i++){const sw=rr(50,95),sh=sw*rr(0.5,1),x=rr(10,w-sw-10),y=rr(10,h-sh-10);g.save();g.translate(x+sw/2,y+sh/2);g.rotate(rr(-0.4,0.4));
    g.fillStyle='#fafafa';g.beginPath();g.roundRect(-sw/2,-sh/2,sw,sh,8);g.fill();const pal=pk(PAL);g.fillStyle=pk(pal.f);g.beginPath();g.roundRect(-sw/2+5,-sh/2+5,sw-10,sh-10,6);g.fill();g.fillStyle=pal.o==='#ffffff'?'#111':'#fff';
    const t=ri(0,2);if(t===0){g.font=`900 ${sh*0.35}px ${FONT.block}`;g.textAlign='center';g.textBaseline='middle';g.fillText(pk(NAMES).slice(0,4),0,0,sw-12);}else if(t===1){g.beginPath();g.ellipse(0,0,sw*0.3,sh*0.22,0,0,7);g.fill();g.fillStyle=pal.f[0];g.beginPath();g.arc(0,0,sh*0.14,0,7);g.fill();}else star(g,0,0,sh*0.32,'#fff');g.restore();}G.drawImage(c,X,Y);}
function pasteup(G,X,Y,w,h,k){const [c,g]=off(w,h);g.fillStyle='#ece6d6';g.beginPath();const pts=[];for(let i=0;i<24;i++){const t=i/24,side=Math.floor(t*4),f=(t*4)%1,j=rr(-5,5);pts.push(side===0?[14+f*(w-28),14+j]:side===1?[w-14+j,14+f*(h-28)]:side===2?[w-14-f*(w-28),h-14+j]:[14+j,h-14-f*(h-28)]);}pts.forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.fill();
  g.strokeStyle='#161616';g.lineWidth=6;g.lineCap='round';g.lineJoin='round';const cx=w/2,cy=h*0.45;
  if(k%3===0){g.beginPath();g.ellipse(cx,cy,60,75,0,0,7);g.stroke();g.beginPath();g.moveTo(cx-30,cy-10);g.lineTo(cx-10,cy-10);g.moveTo(cx+10,cy-10);g.lineTo(cx+30,cy-10);g.moveTo(cx,cy);g.lineTo(cx-6,cy+22);g.lineTo(cx+4,cy+22);g.moveTo(cx-22,cy+42);g.quadraticCurveTo(cx,cy+52,cx+22,cy+42);g.stroke();}
  else if(k%3===1){g.fillStyle='#161616';g.beginPath();g.moveTo(cx-70,cy+40);g.quadraticCurveTo(cx-20,cy-80,cx+40,cy-30);g.lineTo(cx+80,cy-50);g.lineTo(cx+55,cy-15);g.quadraticCurveTo(cx+30,cy+40,cx-70,cy+40);g.fill();}/* a bird */
  else{g.beginPath();g.arc(cx,cy,64,0,7);g.stroke();for(let i=0;i<12;i++){const a=i/12*Math.PI*2;g.beginPath();g.moveTo(cx+Math.cos(a)*76,cy+Math.sin(a)*76);g.lineTo(cx+Math.cos(a)*98,cy+Math.sin(a)*98);g.stroke();}g.beginPath();g.arc(cx-20,cy-10,7,0,7);g.arc(cx+20,cy-10,7,0,7);g.fill();}
  g.font=`900 26px ${FONT.block}`;g.fillStyle='#161616';g.textAlign='center';g.fillText(pk(['RESTE','ICI','LENT','RÊVE','OUI','BONJOUR']),cx,h-34);
  g.fillStyle='rgba(0,0,0,0.0)';g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(w-14,14);g.lineTo(w-70,14);g.lineTo(w-14,64);g.fill();g.globalCompositeOperation='source-over';g.fillStyle='#d8d0bc';g.beginPath();g.moveTo(w-70,14);g.lineTo(w-14,64);g.lineTo(w-60,56);g.fill();/* a peeled corner */
  G.drawImage(c,X,Y);}
function buff(G,X,Y,w,h){const [c,g]=off(w,h);const v=ri(118,150),tone=`rgb(${v},${v-3},${v-9})`;g.fillStyle=tone;g.beginPath();g.moveTo(rr(4,20),rr(4,20));g.lineTo(w-rr(4,20),rr(4,20));g.lineTo(w-rr(4,20),h-rr(4,20));g.lineTo(rr(4,20),h-rr(4,20));g.fill();
  for(let y=10;y<h-10;y+=rr(14,26)){g.fillStyle=`rgba(${v-14},${v-16},${v-20},0.35)`;g.fillRect(rr(4,20),y,w-rr(10,40),rr(3,8));}/* roller passes */G.drawImage(c,X,Y);}

function atlas(){if(TEX)return TEX;const c=mkCanvas(W,H),g=c.getContext('2d');
  for(let i=0;i<6;i++){const x=(i%2)*1024,y=Math.floor(i/2)*256;piece(g,x,y,1024,256);cell('piece',x,y,1024,256);}
  for(let i=0;i<2;i++){roller(g,i*1024,768,1024,256);cell('roller',i*1024,768,1024,256);}
  for(let i=0;i<8;i++){const x=(i%4)*512,y=1024+Math.floor(i/4)*256;bubble(g,x,y,512,256);cell('bubble',x,y,512,256);}
  for(let i=0;i<4;i++){throwup(g,i*512,1536,512,256);cell('throw',i*512,1536,512,256);}
  for(let i=0;i<8;i++){const x=(i%4)*512,y=1792+Math.floor(i/4)*128;tag(g,x,y,512,128);cell('tag',x,y,512,128);}
  for(let i=0;i<8;i++){character(g,i*256,2048,256,256,i);cell('char',i*256,2048,256,256);}
  for(let i=0;i<3;i++){stickers(g,i*256,2304,256,256);cell('sticker',i*256,2304,256,256);}
  for(let i=0;i<3;i++){pasteup(g,(3+i)*256,2304,256,256,i);cell('paste',(3+i)*256,2304,256,256);}
  for(let i=0;i<2;i++){buff(g,(6+i)*256,2304,256,256);cell('buff',(6+i)*256,2304,256,256);}
  TEX=new THREE.CanvasTexture(c);TEX.colorSpace=THREE.SRGBColorSpace;TEX.anisotropy=8;return TEX;}
export function grafMat(){if(MAT)return MAT;const t=atlas();MAT=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.14,vertexColors:true,alphaTest:0.45,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  MAT.userData.decal=1;MAT.userData.noSign=1;/* (real colours under the looks: core.js dcl) */return MAT;}

// ---- the quads
const P=[],N=[],U=[],C=[];let NQ=0;
/* kind (or a list of kinds to pick from), the centre, the right and up unit vectors (the face is right × up), the size (h 0: from the
   picture's own shape), o: cell (which one), crop (the share of the picture's width shown, from c0 or a random start), fill (crop to
   the w by h box), max (the tallest it goes, the width following), tint (0..1, darker), lift (along the normal) */
export function gq(kind,c,R,Up,w,h=0,o={}){atlas();const k=Array.isArray(kind)?pk(kind):kind,L=GCELLS[k];if(!L)return 0;const ce=o.cell!==undefined?L[o.cell%L.length]:pk(L);let u0=ce.u0,u1=ce.u1,a=ce.a;
  let f=o.crop||1;if(o.fill&&h&&a>w/h)f=Math.min(f,(w/h)/a);/* (fill: a crop of the picture filling the w by h box) */
  if(f<1){const s=o.c0!==undefined?o.c0:rnd()*(1-f);u0=ce.u0+(ce.u1-ce.u0)*s;u1=u0+(ce.u1-ce.u0)*f;a=ce.a*f;}if(!h)h=w/a;if(o.max&&h>o.max){h=o.max;w=h*a;}
  const nx=R[1]*Up[2]-R[2]*Up[1],ny=R[2]*Up[0]-R[0]*Up[2],nz=R[0]*Up[1]-R[1]*Up[0],lf=o.lift??0.025,cx=c[0]+nx*lf,cy=c[1]+ny*lf,cz=c[2]+nz*lf,hw=w/2,hh=h/2,t=1-(o.tint??rr(0,0.18));
  const V=(a,b)=>[cx+R[0]*a+Up[0]*b,cy+R[1]*a+Up[1]*b,cz+R[2]*a+Up[2]*b];const q=[V(-hw,-hh),V(hw,-hh),V(hw,hh),V(-hw,hh)],uv=[[u0,ce.v0],[u1,ce.v0],[u1,ce.v1],[u0,ce.v1]];
  for(const i of [0,1,2,0,2,3]){P.push(...q[i]);N.push(nx,ny,nz);U.push(...uv[i]);C.push(t,t,t*0.98);}NQ++;return w;}
/* a face's right vector from its outward normal (horizontal), up being +y */
export const rightOf=(nx,nz)=>[nz,0,-nx];
export function grafFlush(){if(!P.length)return 0;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));const m=new THREE.Mesh(g,grafMat());m.matrixAutoUpdate=false;m.updateMatrix();m.userData.graffiti=1;scene.add(m);
  const n=NQ;P.length=N.length=U.length=C.length=0;NQ=0;return n;}
/* the sheet: the atlas as an image (for a shot) */
export function grafSheet(){atlas();return TEX.image;}
