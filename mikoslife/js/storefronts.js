// ============================================================================
//  Shopfronts of their own. In the Old Port and Old Montréal every business has a front read off its street photo (data/storefronts.json,
//  written from data/raw/storefront_ref, Mapillary, private references only) or, with no photo, designed from its trade and its name: the
//  shopfront's make and paint, its glass and mullions, its riser, door, awning, what is lit in the window, and a few things by the door.
//  The rest of town draws the same kind of spec from a hash of the name, so a street never repeats. world.js streetBay builds every bay of a
//  business from its spec (into the props batch, as before); the windows show a display painted for that business here, into the cells of
//  one atlas (two pages of 256 cells, world.js dispPages), so it all stays in a handful of draws.
// ============================================================================
let DATA=null;/* data/storefronts.json: {fronts:{name:spec}}, read by world.js before the build */
export function setFrontData(j){DATA=j&&j.fronts?j.fronts:null;}
export const hashS=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};
const hx=c=>typeof c==='string'?parseInt(c.slice(1),16):c;
/* the generic palettes: painted wood (deep greens, oxbloods, navies, black, cream), stone, steel */
const PAINT=['#1e3a2a','#5a1e1e','#16181c','#1e2a3a','#3a2a1c','#2a3a3a','#4a3a2a','#2c4a3a','#6a2430','#22303e','#3c2a40','#1a3a40','#5a4630','#2a2a2a','#7a5a2a','#c8bfa8','#d8ccb0','#3a4a2a'];
const AWN=[['#6a1a22'],['#1e4a2e'],['#1a2a4a'],['#1c3326'],['#8a6a2a'],['#6a1a22','#e8e0cc'],['#1e4a2e','#e8e0cc'],['#1a2a4a','#e8e0cc'],['#141414','#f0f0ea'],['#7a2a1a','#d8b878'],['#2a4a5a'],['#4a2a3a','#e0d4c0'],['#3a3a30']];
const DISP={resto:['tables','tables','bistro'],cafe:['cafe','cafe','bakery'],bar:['bar'],hotel:['lobby'],gallery:['gallery'],office:['desk','lobby'],care:['salon','plants'],shop:['racks','shelves','shelves','books','jewel','crafts','plants','wine']};
const KINDS=['shop','shop','stone','modern','recess','arcade','seg','curtain','shutters'];
/* a business's front: its own record (in the area) or one drawn from its name. Fields: k kind, fr frame paint, pi piers, pl riser/plinth,
   rs riser style (panel tile stone glass), mu panes across each glass, tr transom (0/1), dc door, aw awning [style, colour(s)...] or null, dp display,
   wc/ac the room's wall and accent, ex things by the door, src photo:<file> | design | gen */
export function frontSpec(name,cat,fam){const d=DATA&&DATA[name];if(d)return d;
  const q=(k,a)=>a[Math.floor(hashS(name+'|'+k)*a.length)],h=hashS(name+'|g');
  const fr=q('fr',PAINT),k=q('k',KINDS),aw=h<0.38?[q('as',['flat','dome','classic','classic']),...q('ac',AWN)]:null;
  return {k,fr,pi:k==='stone'||k==='seg'?q('pi',['#b4ae9e','#a8a090','#c8bfae','#8e8a82']):fr,pl:q('pl',['#5e5a52','#6e6a62','#4a4640','#7a6a58']),rs:q('rs',['panel','panel','tile','stone','glass']),
    mu:1+Math.floor(hashS(name+'|mu')*3),tr:hashS(name+'|tr')<0.7?1:0,dc:q('dc',PAINT),aw,dp:q('dp',DISP[cat]||DISP.shop),wc:q('wc',['#e8dcc4','#d8c8a8','#c8d4c8','#3a2a24','#e0d0c0','#2a3038','#f0e8dc']),ac:q('acc',['#c84a3a','#3a7a5a','#c8a040','#4a6aa8','#a84a7a','#e09040']),ex:h<0.2?['planters']:h>0.85?['menu']:[],src:'gen'};}
export const KMAP={shop:'shop',stone:'shopStone',modern:'shopModern',recess:'shopRecessed',arcade:'castIronArcade',seg:'stoneSegmental',curtain:'bistroCurtain',shutters:'shopShutters'};
export {hx};

// ---------------------------------------------------------------- the window displays
/* a room seen through the glass, lit, in the business's colours: drawn at S px (one atlas cell) from its spec and a seed */
export function paintDisplay(g,S,sp,seed){let s=Math.floor(seed*2147483647)||1;const rr=(a,b)=>{s=(s*16807)%2147483647;return a+(b-a)*(s/2147483647);};
  const W=S,H=S,u=S/256,wc=sp.wc||'#e0d0b8',ac=sp.ac||'#c84a3a',dark=lum(wc)<0.35;
  const C=(c,k)=>shade(c,k);
  // the room: wall, floor, ceiling, a warm light falling from the top
  g.fillStyle=C(wc,1);g.fillRect(0,0,W,H);g.fillStyle=C(wc,0.72);g.fillRect(0,0,W,H*0.1);
  const fl=dark?'#2a2018':['#6a4a30','#8a6a48','#5a4a3a','#b8a890','#4a3a30'][Math.floor(rr(0,5))];g.fillStyle=fl;g.fillRect(0,H*0.72,W,H*0.28);
  g.fillStyle='rgba(0,0,0,0.18)';for(let x=0;x<W;x+=rr(18,34)*u)g.fillRect(x,H*0.72,Math.max(1,u),H*0.28);
  const lamp=(x,y,r,a=0.55,c='255,226,170')=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${c},${a})`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);};
  const pend=(x,y)=>{g.strokeStyle='rgba(20,14,8,0.9)';g.lineWidth=2*u;g.beginPath();g.moveTo(x,0);g.lineTo(x,y-8*u);g.stroke();g.fillStyle=C(ac,0.7);g.beginPath();g.moveTo(x-13*u,y);g.lineTo(x+13*u,y);g.lineTo(x+6*u,y-10*u);g.lineTo(x-6*u,y-10*u);g.fill();lamp(x,y+6*u,70*u,0.6);g.fillStyle='#fff6dc';g.beginPath();g.ellipse(x,y+1*u,7*u,2.5*u,0,0,Math.PI*2);g.fill();};
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const fig=(x,y,sc)=>{g.fillStyle='rgba(34,26,22,0.85)';g.beginPath();g.arc(x,y,9*u*sc,0,Math.PI*2);g.fill();g.beginPath();g.moveTo(x-15*u*sc,y+62*u*sc);g.quadraticCurveTo(x-14*u*sc,y+12*u*sc,x,y+11*u*sc);g.quadraticCurveTo(x+14*u*sc,y+12*u*sc,x+15*u*sc,y+62*u*sc);g.fill();};
  const plant=(x,y,sc)=>{box(x-10*u*sc,y,20*u*sc,22*u*sc,'#6a4a32');for(let i=0;i<11;i++){const a=-Math.PI/2+rr(-1.2,1.2),l=rr(22,44)*u*sc;g.strokeStyle=`hsl(${rr(95,135)},${rr(25,45)}%,${rr(20,34)}%)`;g.lineWidth=rr(4,7)*u*sc;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*0.5,y+Math.sin(a)*l*0.6,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}};
  const shelves=(x0,x1,y0,y1,n,item)=>{for(let i=0;i<n;i++){const y=y0+(i+1)*(y1-y0)/n;box(x0,y,x1-x0,4*u,'rgba(52,34,18,0.95)');let x=x0+3*u;while(x<x1-6*u)x=item(x,y)+rr(1,3)*u;}};
  const dp=sp.dp||'shelves';
  if(dp==='tables'||dp==='bistro'){for(const x of [W*0.25,W*0.72])pend(x,H*0.3);
    if(dp==='bistro'){box(W*0.06,H*0.2,W*0.3,H*0.24,'#1c1a16');g.fillStyle='rgba(240,236,220,0.8)';g.font=`${12*u}px serif`;for(let i=0;i<4;i++)g.fillRect(W*0.09,H*(0.25+i*0.045),W*rr(0.14,0.24),2*u);}
    else shelves(W*0.6,W*0.94,H*0.14,H*0.5,2,(x,y)=>{box(x,y-16*u,4*u,16*u,['#3a1a1a','#1a3a1a','#6a5a2a'][Math.floor(rr(0,3))]);return x+5*u;});
    for(const [x,w] of [[W*0.24,W*0.3],[W*0.74,W*0.3]]){box(x-w/2,H*0.62,w,9*u,sp.cl||'#f0ece0');box(x-3*u,H*0.62,6*u,H*0.3,'#2a1e14');for(const q of [-1,1]){box(x+q*w*0.62-8*u,H*0.66,16*u,4*u,C(ac,0.55));box(x+q*w*0.62+(q>0?6:-8)*u,H*0.5,3*u,H*0.2,C(ac,0.55));}
      g.fillStyle='#fff2c8';g.beginPath();g.arc(x,H*0.6,3*u,0,Math.PI*2);g.fill();lamp(x,H*0.6,22*u,0.7);}
    if(rr(0,1)<0.5)fig(W*0.5,H*0.45,1);}
  else if(dp==='cafe'||dp==='bakery'){pend(W*0.3,H*0.28);pend(W*0.75,H*0.28);box(W*0.04,H*0.14,W*0.42,H*0.22,'#1c1e1a');g.fillStyle='rgba(240,236,220,0.75)';for(let i=0;i<5;i++)g.fillRect(W*0.07,H*(0.17+i*0.035),W*rr(0.15,0.3),2*u);
    box(0,H*0.56,W,H*0.18,C(ac,0.6));box(0,H*0.55,W,5*u,C(wc,0.5));box(W*0.08,H*0.44,W*0.4,H*0.12,'rgba(230,240,240,0.55)');for(let i=0;i<7;i++){g.fillStyle=['#c88a4a','#e0b070','#a85a3a','#f0d8a0'][Math.floor(rr(0,4))];g.beginPath();g.ellipse(W*0.12+i*W*0.05,H*0.53,7*u,4*u,0,0,Math.PI*2);g.fill();}
    if(dp==='cafe'){box(W*0.62,H*0.4,W*0.22,H*0.16,'#b8bcc0');box(W*0.65,H*0.43,W*0.16,H*0.05,'#3a3c40');lamp(W*0.73,H*0.48,26*u,0.4,'255,240,210');}
    else shelves(W*0.55,W*0.96,H*0.1,H*0.48,3,(x,y)=>{g.fillStyle=['#c88a4a','#e0b070','#a85a3a'][Math.floor(rr(0,3))];g.beginPath();g.ellipse(x+6*u,y-5*u,7*u,5*u,0,0,Math.PI*2);g.fill();return x+13*u;});
    if(rr(0,1)<0.6)fig(W*0.62,H*0.34,0.9);}
  else if(dp==='bar'){g.fillStyle='rgba(10,8,8,0.55)';g.fillRect(0,0,W,H);box(W*0.05,H*0.16,W*0.9,H*0.36,'#1a1210');lamp(W*0.5,H*0.32,W*0.5,0.35,hexRGB(ac));
    for(let r=0;r<3;r++){box(W*0.06,H*(0.25+r*0.1),W*0.88,3*u,'#5a4a3a');for(let x=W*0.08;x<W*0.9;x+=rr(7,11)*u){g.fillStyle=`hsla(${rr(20,140)},60%,${rr(40,70)}%,0.9)`;g.fillRect(x,H*(0.25+r*0.1)-rr(10,17)*u,4*u,rr(10,17)*u);}}
    box(0,H*0.6,W,H*0.12,'#3a2416');box(0,H*0.58,W,5*u,'#8a6a40');for(const x of [W*0.2,W*0.45,W*0.7,W*0.92]){box(x-7*u,H*0.75,14*u,4*u,'#1a1210');box(x-1.5*u,H*0.75,3*u,H*0.2,'#1a1210');}
    lamp(W*0.5,H*0.05,W*0.6,0.25,hexRGB(ac));if(rr(0,1)<0.6)fig(W*0.35,H*0.4,0.95);}
  else if(dp==='racks'){pend(W*0.5,H*0.22);for(const [x0,x1] of [[W*0.06,W*0.46],[W*0.54,W*0.94]]){box(x0,H*0.3,x1-x0,3*u,'#8a8a88');for(let x=x0+4*u;x<x1-4*u;x+=rr(7,10)*u){g.fillStyle=rr(0,1)<0.45?C(ac,rr(0.6,1.2)):`hsl(${rr(0,360)},${rr(10,40)}%,${rr(25,70)}%)`;g.fillRect(x,H*0.31,7*u,rr(0.18,0.3)*H);}}
    box(W*0.48,H*0.38,W*0.04,H*0.34,'#d8d0c0');g.fillStyle=C(ac,0.9);g.beginPath();g.ellipse(W*0.5,H*0.45,14*u,24*u,0,0,Math.PI*2);g.fill();g.fillStyle='#e8dcc8';g.beginPath();g.arc(W*0.5,H*0.33,8*u,0,Math.PI*2);g.fill();lamp(W*0.5,H*0.4,40*u,0.4);}
  else if(dp==='gallery'){lamp(W*0.5,H*0.1,W*0.7,0.3,'255,250,240');for(const [x,w,h] of [[W*0.08,W*0.34,H*0.28],[W*0.56,W*0.36,H*0.22]]){box(x-3*u,H*0.2-3*u,w+6*u,h+6*u,'#2a2420');const hu=rr(0,360);const gr=g.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,`hsl(${hu},45%,45%)`);gr.addColorStop(1,`hsl(${(hu+rr(60,160))%360},50%,60%)`);g.fillStyle=gr;g.fillRect(x,H*0.2,w,h);lamp(x+w/2,H*0.16,w*0.7,0.35,'255,250,235');}
    box(W*0.42,H*0.56,W*0.16,H*0.17,'#f0ece4');}
  else if(dp==='jewel'){g.fillStyle='rgba(8,8,12,0.5)';g.fillRect(0,0,W,H);for(const x of [W*0.06,W*0.54]){box(x,H*0.46,W*0.4,H*0.26,'#1a1a20');box(x,H*0.4,W*0.4,H*0.08,'rgba(200,220,240,0.35)');for(let i=0;i<6;i++){const gx=x+rr(6,W*0.4-6*u),gy=H*rr(0.42,0.47);lamp(gx,gy,6*u,0.9,'255,250,230');}lamp(x+W*0.2,H*0.42,W*0.24,0.3,'255,244,220');}
    box(W*0.3,H*0.12,W*0.4,H*0.12,C(ac,0.6));}
  else if(dp==='books'){pend(W*0.5,H*0.18);shelves(W*0.04,W*0.96,H*0.12,H*0.7,5,(x,y)=>{const w=rr(3,6)*u;g.fillStyle=`hsl(${rr(0,360)},${rr(20,50)}%,${rr(20,50)}%)`;g.fillRect(x,y-rr(13,19)*u,w,rr(13,19)*u);return x+w;});box(W*0.3,H*0.62,W*0.4,H*0.1,C(ac,0.6));}
  else if(dp==='crafts'||dp==='shelves'||dp==='wine'){pend(W*0.5,H*0.2);const it=dp==='wine'?(x,y)=>{box(x,y-18*u,4*u,18*u,['#3a0a14','#1a2a10','#d8c890','#5a1a2a'][Math.floor(rr(0,4))]);box(x+1*u,y-23*u,2*u,5*u,'#1a1a1a');return x+5*u;}
      :(x,y)=>{const w=rr(6,12)*u,h=rr(8,18)*u;g.fillStyle=rr(0,1)<0.4?C(ac,rr(0.6,1.3)):`hsl(${rr(0,360)},${rr(30,65)}%,${rr(35,70)}%)`;g.fillRect(x,y-h,w,h);return x+w;};
    shelves(W*0.04,W*0.4,H*0.12,H*0.7,4,it);shelves(W*0.6,W*0.96,H*0.12,H*0.7,4,it);box(W*0.42,H*0.5,W*0.16,H*0.22,C(ac,0.55));lamp(W*0.5,H*0.48,W*0.2,0.3);}
  else if(dp==='plants'){lamp(W*0.5,H*0.12,W*0.6,0.35,'250,255,235');for(let i=0;i<7;i++)plant(W*(0.1+i*0.13),H*rr(0.55,0.68),rr(0.8,1.3));for(let i=0;i<9;i++){g.fillStyle=`hsl(${[0,330,45,280,15][Math.floor(rr(0,5))]},70%,${rr(55,70)}%)`;g.beginPath();g.arc(W*rr(0.06,0.94),H*rr(0.4,0.58),rr(3,6)*u,0,Math.PI*2);g.fill();}}
  else if(dp==='salon'){lamp(W*0.5,H*0.15,W*0.6,0.4,'255,248,235');for(const x of [W*0.25,W*0.72]){box(x-W*0.12,H*0.16,W*0.24,H*0.3,'#c8d4dc');box(x-W*0.11,H*0.17,W*0.22,H*0.28,'#8a9aa6');box(x-10*u,H*0.56,20*u,H*0.12,C(ac,0.7));box(x-3*u,H*0.68,6*u,H*0.2,'#888');}plant(W*0.5,H*0.6,0.9);}
  else if(dp==='lobby'||dp==='desk'){pend(W*0.3,H*0.25);pend(W*0.72,H*0.25);box(W*0.2,H*0.52,W*0.6,H*0.2,dp==='lobby'?'#4a2e1a':'#2a2c30');box(W*0.2,H*0.5,W*0.6,5*u,C(ac,0.8));lamp(W*0.5,H*0.5,W*0.3,0.35);plant(W*0.1,H*0.6,1.1);plant(W*0.9,H*0.6,1.1);if(dp==='lobby'){box(W*0.36,H*0.14,W*0.28,H*0.2,'#c8a050');box(W*0.38,H*0.16,W*0.24,H*0.16,C(wc,0.8));}if(rr(0,1)<0.5)fig(W*0.5,H*0.36,0.9);}
  else {pend(W*0.5,H*0.2);shelves(W*0.05,W*0.95,H*0.15,H*0.65,3,(x,y)=>{const w=rr(6,12)*u;g.fillStyle=`hsl(${rr(0,360)},40%,55%)`;g.fillRect(x,y-rr(8,16)*u,w,rr(8,16)*u);return x+w;});}
  // the glass: a faint reflection band, a vignette
  const vg=g.createRadialGradient(W/2,H/2,W*0.3,W/2,H/2,W*0.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,0.3)');g.fillStyle=vg;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,255,255,0.05)';g.beginPath();g.moveTo(W*0.1,0);g.lineTo(W*0.3,0);g.lineTo(W*0.05,H);g.lineTo(0,H);g.lineTo(0,H*0.7);g.fill();}
function rgbOf(c){const n=hx(c);return [(n>>16)&255,(n>>8)&255,n&255];}
function lum(c){const [r,g,b]=rgbOf(c);return (0.2126*r+0.7152*g+0.0722*b)/255;}
function shade(c,k){const [r,g,b]=rgbOf(c);const f=v=>Math.max(0,Math.min(255,Math.round(k<=1?v*k:v+(255-v)*(k-1))));return `rgb(${f(r)},${f(g)},${f(b)})`;}
function hexRGB(c){return rgbOf(c).join(',');}
