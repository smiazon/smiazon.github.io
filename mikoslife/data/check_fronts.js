// ============================================================================
//  check_fronts.js — walks every shop front in the playable area and counts what repeats (2026-12-22, the owner: "not looping models and
//  logos of store fronts"). It only reads: the marks world.js leaves in AUDIT while it builds (FRB one per street-level bay, PANES one per
//  street-level pane of a shared room picture, GSIGN one per stock sign, SKINS one per dressed facade), the signs (BIZSIGNS), the things
//  at the doors (js/shoplife.js) and the models on the pavement (MODEL_LIST).
//  With the game open, in the console:
//    const C=await import('/data/check_fronts.js'); const R=await C.run(); console.log(C.text(R));   // R.fronts is the full list
//  "In view" means on the same street within the distance given, or within 12 m round a corner.
// ============================================================================
const hyp=Math.hypot;
/* two paints a few shades apart are the same paint to the eye: every colour in a key is rounded to one of six steps a channel */
const qz=s=>typeof s==='string'?s.replace(/#([0-9a-f]{6})\b|\b(\d{5,8})\b/gi,(m,h,d)=>{const c=h?parseInt(h,16):+d;return 'c'+[c>>16&255,c>>8&255,c&255].map(v=>Math.round(v/42)).join('');}):s;
const VIEW={front:60,door:25,awn:40,display:40,sign:1e9,logo:60,thing:40,stock:60,skin:45,prop:12};
export async function run(o={}){
  const W=await import('/js/world.js'),A=W.AUDIT,ML=(await import('/js/models.js')).MODEL_LIST;const real=(await import('/js/realdata.js')).REAL;let ART=null;try{ART=(await import('/js/shopart.js')).artOf;}catch(e){}/* (js/shopart.js: each front's own card, hours and board; not there before 2026-12-22) */
  /* the signs get their designs once the camera has been near them: ask for all of them */
  let SP={};try{const j=await (await fetch('/data/signs.json')).json();SP=j.signs||j;}catch(e){}
  const near=(G=>(x,z,nx,nz)=>{let b=null,bd=9;const gx=Math.floor(x/30),gz=Math.floor(z/30);for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++)for(const F of G.get(i*65536+j)||[]){const u=Math.max(0,Math.min(F.len,(x-F.ax)*F.tx+(z-F.az)*F.tz)),d=hyp(x-F.ax-F.tx*u,z-F.az-F.tz*u)+(F.nx*nx+F.nz*nz<0.7?6:0);if(d<bd){bd=d;b=F;}}return b;})(A.FACGRID);
  // ---- the bays gathered into fronts: a business's own bays, or a run of unnamed ones along one wall
  const bays=A.FRB.filter(b=>W.nearPlay(b.x,b.z)&&!/^(arch|garage|blank)$/.test(b.kind));for(const b of bays){const F=near(b.x,b.z,b.nx,b.nz);b.rn=F&&F.rn||'';}
  const fronts=[],BY=new Map();
  for(const b of bays){if(!b.name)continue;const k=b.name+'|'+Math.round(b.nx*2)+'|'+Math.round(b.nz*2);let L=BY.get(k);if(!L)BY.set(k,L=[]);let f=L.find(f=>f.bays.some(q=>{const d=hyp(q.x-b.x,q.z-b.z);return d<9||(d<20&&Math.abs((q.x-b.x)*b.nx+(q.z-b.z)*b.nz)<1.5);}));/* (one wall, a gate or a stair between two of its bays: one front) */if(!f){f={name:b.name,cat:b.cat,rn:b.rn,bays:[],nx:b.nx,nz:b.nz};L.push(f);fronts.push(f);}f.bays.push(b);}
  const un=bays.filter(b=>!b.name&&/^(shop|cast|stoneS|bistro)/.test(b.kind));const used=new Set();
  for(const b of un){if(used.has(b))continue;const f={name:'',cat:b.lit?'unnamed, lit':'unnamed, shut',rn:b.rn,bays:[b],nx:b.nx,nz:b.nz};used.add(b);let g=true;while(g){g=false;for(const c of un){if(used.has(c)||c.nx*b.nx+c.nz*b.nz<0.95)continue;if(b.unit?c.unit===b.unit&&f.bays.some(q=>hyp(q.x-c.x,q.z-c.z)<18):f.bays.some(q=>hyp(q.x-c.x,q.z-c.z)<(q.w+c.w)/2+0.5)){f.bays.push(c);used.add(c);g=true;}}}fronts.push(f);}
  const maj=a=>{const m={};let b='',n=0;for(const v of a)if(v){m[v]=(m[v]||0)+1;if(m[v]>n){n=m[v];b=v;}}return b;};
  const PG=new Map();for(const p of A.PANES||[]){const k=Math.floor(p[0]/6)*65536+Math.floor(p[1]/6);let a=PG.get(k);if(!a)PG.set(k,a=[]);a.push(p);}
  const things=new Map();try{for(const F of (window.__mikoShops||{}).FR||[])things.set(F.name+'|'+Math.round(F.ox/6)+'|'+Math.round(F.oz/6),F);}catch(e){}
  const TH=[...things.values()];
  for(const f of fronts){f.x=f.bays.reduce((s,b)=>s+b.x,0)/f.bays.length;f.z=f.bays.reduce((s,b)=>s+b.z,0)/f.bays.length;f.w=f.bays.reduce((s,b)=>s+b.w,0);f.play=W.inPlay(f.x,f.z)||W.inPlay(f.x+f.nx*6,f.z+f.nz*6);
    f.make=qz(maj(f.bays.map(b=>b.mk)));f.door=qz(maj(f.bays.map(b=>b.door?b.dk:'')));f.awn=qz(maj(f.bays.map(b=>b.aw)));f.det=maj(f.bays.map(b=>b.det||''));f.src=maj(f.bays.map(b=>b.src));f.ex=[...new Set(f.bays.flatMap(b=>b.ex||[]))];f.exv=Math.max(0,...f.bays.map(b=>b.exv||0));f.gl=maj(f.bays.map(b=>b.gl));
    f.disp=[...new Set(f.bays.flatMap(b=>/^B:/.test(b.ik||'')?['own:'+b.ik]:[]))];if(!f.disp.length)for(const b of f.bays){const gx=Math.floor(b.x/6),gz=Math.floor(b.z/6);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const p of PG.get((gx+i)*65536+gz+j)||[])if(hyp(p[0]-b.x,p[1]-b.z)<b.w/2+0.2&&p[2]!=='entry'&&!f.disp.includes(p[2]))f.disp.push(p[2]);}
    const S=W.BIZSIGNS.filter(r=>r.name===f.name&&f.name&&hyp(r.x-f.x,r.z-f.z)<16&&r.nx*f.nx+r.nz*f.nz>0.8)[0];f.signed=!!S;const sp=S&&(S.sp||SP[S.name]);if(S){const s=sp||{};f.sign=JSON.stringify([s.t||S.name,s.f||(s.gf&&s.gf[0])||'auto',s.c,s.pl||0,s.pc||0]);f.logo=s.lo?'logo:'+s.lo:s.mk?'mark:'+JSON.stringify(s.mk):s.i?'icon:'+s.i:'';f.look=JSON.stringify([s.pl||0,s.pc||0,s.rc||0,s.c||0]);f.neon=s.en&&S.nen!==false?JSON.stringify([s.en,s.ec||0]):'';if(S.sg){const g=S.sg;f.sign=JSON.stringify([s.t||S.name,s.f||(s.gf&&s.gf[0])||'auto',g.b,g.bg,g.fg,g.orn]);f.look=qz(JSON.stringify([g.b,g.bg,g.fg,g.orn,g.sh]));f.logo='';f.mark=g.hb&&S.blade?qz(JSON.stringify([g.hb.sh,g.hb.bg,g.hb.ic,g.hb.br])):'';}}
    const T=TH.filter(t=>t.name===f.name&&f.name&&hyp(t.ox-f.x,t.oz-f.z)<16)[0];if(T&&ART&&!T.art)ART(T);const J=v=>v?JSON.stringify(v):'';f.things=T?(T.art?{card:J(T.art.card),hours:J(T.art.hours),board:T.sp.board?J(T.art.board):'',neon:J(T.art.neon)}:{card:'OUVERT',hours:T.tr.hk||'',board:T.sp.board?'bd:'+T.tr.board:'',neon:T.tr.neon?T.tr.neon+'+'+(T.tr.icon||''):''}):null;
    f.props=[...new Set(ML.filter(m=>Math.abs(m.x-f.x)<12&&Math.abs(m.z-f.z)<12&&(()=>{const dx=m.x-f.x,dz=m.z-f.z,v=dx*f.nx+dz*f.nz,u=dx*f.nz-dz*f.nx;return v>-0.5&&v<2.6&&Math.abs(u)<f.w/2+0.6;})()).map(m=>m.k))];
    const F=near(f.x,f.z,f.nx,f.nz);const sk=(A.SKINS||[]).map(s=>[hyp(s.x-f.x,s.z-f.z),s]).filter(e=>e[1].nx*f.nx+e[1].nz*f.nz>0.9&&e[0]<e[1].L/2+2).sort((a,b)=>a[0]-b[0])[0];f.skin=sk?sk[1].k:'';f.wall=sk?sk[1]:null;f.bid=sk?sk[1].bid:null;}
  const P=fronts.filter(f=>f.play);const named=P.filter(f=>f.name),plain=P.filter(f=>!f.name);
  // ---- twins: the same key on another front in view
  const inView=(a,b,R)=>{const d=hyp(a.x-b.x,a.z-b.z);return d<=12||(d<=R&&a.rn&&a.rn===b.rn)?d:0;};
  const twins=(L,key,R,same)=>{const G=new Map();for(const f of L)for(const k of [].concat(key(f))){if(!k)continue;let a=G.get(k);if(!a)G.set(k,a=[]);a.push(f);}const hit=new Set();let pairs=0,close=1e9;const ex=[],top=[];
    for(const [k,a] of G){if(a.length<2)continue;let kp=0;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){if(a[i]===a[j]||(same&&same(a[i],a[j])))continue;const d=inView(a[i],a[j],R);if(!d)continue;pairs++;kp++;hit.add(a[i]);hit.add(a[j]);if(d<close)close=d;ex.push([+d.toFixed(1),k.slice(0,90),a[i].name||a[i].cat||a[i].id||'',a[j].name||a[j].cat||a[j].id||'',a[i].rn||'']);}if(kp)top.push([kp,a.length,k.slice(0,90)]);}
    ex.sort((a,b)=>a[0]-b[0]);top.sort((a,b)=>b[0]-a[0]);const n=L.filter(f=>[].concat(key(f)).some(Boolean)).length;return {with:n,kinds:G.size,fronts:hit.size,pairs,closest:close<1e9?+close.toFixed(1):null,ex:ex.slice(0,12),top:top.slice(0,8)};};
  const R={when:new Date().toISOString().slice(0,16),n:{fronts:P.length,named:named.length,unnamed:plain.length,unnamedLit:plain.filter(f=>/lit/.test(f.cat)).length,bays:bays.length,signed:named.filter(f=>f.signed).length}};
  // ---- each business once, at its real address
  {const D=new Map();for(const b of real.bizList||[]){}const pts=(A.bizPts?A.bizPts():[])||[];const G=new Map();for(const f of named){let a=G.get(f.name);if(!a)G.set(f.name,a=[]);a.push(f);}const PT=new Map();for(const p of pts){let a=PT.get(p[2]);if(!a)PT.set(p[2],a=[]);a.push(p);}
    const twice=[],far=[];for(const [n,a] of G){const pp=PT.get(n)||[];if(a.length>1){let ds=1e9;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)ds=Math.min(ds,hyp(a[i].x-a[j].x,a[i].z-a[j].z));const uniq=[];for(const p of pp)if(!uniq.some(q=>hyp(q[0]-p[0],q[1]-p[1])<45))uniq.push(p);if(ds<45||a.length>uniq.length)twice.push([n,a.length,pp.length?uniq.length:null,+ds.toFixed(0)]);}
      for(const f of a){const d=pp.length?Math.min(...pp.map(p=>hyp(p[0]-f.x,p[1]-f.z))):null;f.addr=d===null?null:+d.toFixed(1);if(d>25)far.push([n,+d.toFixed(0)]);}}
    const ad=named.map(f=>f.addr).filter(v=>v!==null).sort((a,b)=>a-b);R.once={names:G.size,twice,far,addrMedian:ad[ad.length>>1]??null,addr90:ad[Math.floor(ad.length*0.9)]??null};
    /* near-same names a few doors apart (the same place listed twice under two spellings) */const nk=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(le|la|les|l|du|de|des|the|resto|restaurant|bar|cafe|bistro|boutique|galerie|gallery|vieux|port|montreal|old|inc|ltd|ltee|et|and|canada|hotel|cooperative|restaurants|mtl|pizza|terrasse)\b|mtl\b/g,' ').replace(/[^a-z0-9]+/g,'');
    const al=[];for(let i=0;i<named.length;i++)for(let j=i+1;j<named.length;j++){const a=named[i],b=named[j];if(a.name===b.name)continue;const d=hyp(a.x-b.x,a.z-b.z);if(d>45)continue;const p=nk(a.name)||a.name,q=nk(b.name)||b.name,[s,l]=a.name.length<b.name.length?[a.name,b.name]:[b.name,a.name];/* (the same rule as samePlace in js/world.js) */if(p===q?p.length>2&&!/^(souvenirs?|marche|musee|spa|salon|auberge|art)$/.test(p):(s.length>=28&&l.toLowerCase().startsWith(s.toLowerCase()))||(Math.min(p.length,q.length)>5&&(d<3||Math.abs(p.length-q.length)<3)&&(p.includes(q)||q.includes(p))))al.push([a.name,b.name,+d.toFixed(0)]);}R.once.alias=al;}
  const sameBiz=(a,b)=>a.name&&a.name===b.name;
  R.sign=twins(named,f=>f.sign,VIEW.sign,sameBiz);R.signLook=twins(named,f=>f.look,VIEW.logo,sameBiz);R.logo=twins(named,f=>f.logo,VIEW.logo,sameBiz);R.neon=twins(named,f=>f.neon,VIEW.logo,sameBiz);
  R.front=twins(P,f=>f.make,VIEW.front,sameBiz);R.kit=twins(P,f=>f.make&&f.make+'#'+f.door+'#'+f.awn+'#'+f.det,VIEW.front,sameBiz);R.hang=twins(named,f=>f.mark,VIEW.logo,sameBiz);R.door=twins(P,f=>f.door,VIEW.door,sameBiz);R.awn=twins(P,f=>f.awn,VIEW.awn,sameBiz);
  R.disp=twins(P,f=>f.disp,VIEW.display,sameBiz);R.skin=twins(P,f=>f.skin,VIEW.skin,(a,b)=>sameBiz(a,b)||(a.bid>0&&a.bid===b.bid)||(a.wall&&a.wall===b.wall)||hyp(a.x-b.x,a.z-b.z)<1);/* (one building, one wall, is dressed alike all along) */
  const tf=named.filter(f=>f.things);for(const k of ['card','hours','board','neon'])R['th_'+k]=twins(tf,f=>f.things[k],VIEW.thing,sameBiz);
  R.extras=twins(P,f=>f.ex.length?f.ex.slice().sort().join('+')+f.exv+'|'+f.props.filter(k=>/plant|pot|flower|bush|chalk|bench/.test(k)).sort().join('+'):'',VIEW.awn,sameBiz);
  R.fakeText={'gilt bars':P.filter(f=>f.gl==='gilt bars').length,'painted bars':P.filter(f=>f.gl==='painted bars').length,'blank plate':P.filter(f=>f.gl==='plate').length,'open light':P.filter(f=>f.gl==='open light').length};
  // ---- stock signs (the carved boards, neon and holograms picked from a list), and doubled models
  {const LET=new Set(Object.values((await import('/js/core.js')).SIGNS.letters||{})),ids=new Map(),S=(A.GSIGN||[]).filter(s=>!s[6]&&!LET.has(s[3])&&W.inPlay(s[0],s[2]))/* (street names and road signs are meant to be alike; the letters of the flour mill's roof sign are letters) */.map(s=>{let i=ids.get(s[3]);if(i===undefined)ids.set(s[3],i=ids.size);const F=near(s[0],s[2],0,0);return {id:'art '+i,x:s[0],z:s[2],y:s[1],rn:F?F.rn:''};});
    /* both faces of one board are one sign */const U=[];for(const s of S)if(!U.some(u=>u.id===s.id&&hyp(u.x-s.x,u.z-s.z)<0.4&&Math.abs(u.y-s.y)<0.4))U.push(s);R.stock={n:U.length,...twins(U,s=>s.id,VIEW.stock)};}
  {const KEY=/bench|bike|bicycle|trash|bin|crate|planter|pot|chair|table|board|lantern|parasol|umbrella|barrel|vending|mail|sign/;/* (beds and flower walls are planted close on purpose) */const G=new Map();let dbl=0;const ex=[];for(const m of ML){if(!W.inPlay(m.x,m.z))continue;const k=Math.floor(m.x)*65536+Math.floor(m.z);let hit=null;for(let i=-1;i<=1&&!hit;i++)for(let j=-1;j<=1&&!hit;j++)for(const q of G.get(k+i*65536+j)||[])if(hyp(q.x-m.x,q.z-m.z)<0.35&&Math.abs(q.y-m.y)<0.5&&q.k===m.k){hit=q;break;}if(hit&&KEY.test(m.k)){dbl++;if(ex.length<20)ex.push([m.k,+m.x.toFixed(1),+m.z.toFixed(1)]);}let a=G.get(k);if(!a)G.set(k,a=[]);a.push(m);}R.doubled={n:dbl,ex};
    const cnt={};for(const m of ML)if(W.inPlay(m.x,m.z)&&KEY.test(m.k))cnt[m.k]=(cnt[m.k]||0)+1;R.props=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,16);}
  R.quiet={unnamed:plain.length,litShop:plain.filter(f=>/, lit/.test(f.cat)).length,shut:plain.filter(f=>/, shut/.test(f.cat)).length};
  R.byStreet=Object.entries(P.reduce((m,f)=>{const k=f.rn||'(lane)';m[k]=(m[k]||0)+1;return m;},{})).sort((a,b)=>b[1]-a[1]);
  if(o.full)R.fronts=P.map(f=>({name:f.name,cat:f.cat,street:f.rn,x:+f.x.toFixed(1),z:+f.z.toFixed(1),hdg:Math.round(Math.atan2(-f.nx,f.nz)*180/Math.PI),w:+f.w.toFixed(1),addr:f.addr??null,sign:f.sign||'',logo:f.logo||'',make:f.make,door:f.door,awn:f.awn,disp:f.disp,skin:f.skin,bid:f.bid,ex:f.ex,props:f.props,things:f.things,src:f.src}));
  return R;}
const NAMES={kit:['Whole front (make, door and awning)',VIEW.front],front:['Shopfront make and paint',VIEW.front],door:['Door',VIEW.door],awn:['Awning',VIEW.awn],disp:['Window display',VIEW.display],sign:['Sign art',0],signLook:['Sign board (shape and colours)',VIEW.logo],logo:['Logo or mark',VIEW.logo],hang:['Hanging board (shape, colour, picture)',VIEW.logo],neon:['Neon round the door',VIEW.logo],
  th_card:['Open card on the door',VIEW.thing],th_hours:['Hours plate',VIEW.thing],th_board:['Pavement board',VIEW.thing],th_neon:['Neon in the window',VIEW.thing],extras:['Pots and boards at the door',VIEW.awn],skin:['Facade treatment above',VIEW.skin]};
export function text(R){const L=[];const p=s=>L.push(s);p(`shop fronts in play ${R.n.fronts} (${R.n.named} named, ${R.n.unnamed} with no known business; ${R.n.signed} with a sign)`);
  p(`each business once: ${R.once.names} names, ${R.once.twice.length} shown more often than their addresses, ${R.once.alias.length} listed twice under two spellings; to the real address: median ${R.once.addrMedian} m, nine in ten within ${R.once.addr90} m`);
  p('');p('what'.padEnd(38)+'fronts'.padStart(7)+'designs'.padStart(9)+'  repeat in view'.padStart(16)+'  closest');
  for(const k in NAMES){const t=R[k];if(!t)continue;p(((NAMES[k][0]+(NAMES[k][1]?' ('+NAMES[k][1]+' m)':' (whole town)')).slice(0,46)).padEnd(47)+String(t.with).padStart(5)+String(t.kinds).padStart(8)+String(t.fronts).padStart(10)+('  '+(t.closest===null?'-':t.closest+' m')).padStart(12));}
  p('');p(`stock signs: ${R.stock.n} hung, ${R.stock.kinds} pictures, ${R.stock.fronts} with the same picture in view (closest ${R.stock.closest} m)`);p(`letters made of plain bars: ${R.fakeText['gilt bars']+R.fakeText['painted bars']} fronts; blank plates: ${R.fakeText['blank plate']}`);
  p(`units with no known business: ${R.quiet.litShop} lit up as a shop, ${R.quiet.shut} quiet`);p(`models standing inside a twin: ${R.doubled.n}`);
  if(R.once.twice.length)p('more than once: '+R.once.twice.slice(0,20).map(t=>`${t[0]} ×${t[1]} (${t[2]} addresses, ${t[3]} m)`).join('; '));if(R.once.alias.length)p('two spellings: '+R.once.alias.slice(0,20).map(t=>`${t[0]} / ${t[1]} (${t[2]} m)`).join('; '));
  return L.join('\n');}

/* ---- the numbers, 2026-12-22 (the same rules run on both; "repeat in view": fronts with a twin inside the distance, on the same street or within 12 m)

   BEFORE
   shop fronts in play 2239 (533 named, 1706 with no known business; 522 with a sign)
   each business once: 526 names, 2 shown more often than their addresses, 16 listed twice under two spellings; to the real address: median 5.7 m, nine in ten within 11.8 m
   
   what                                   fronts  designs  repeat in view  closest
   Whole front (make, door and awning) (60 m)      2239     824      1093       0.2 m
   Shopfront make and paint (60 m)                 2239     362      1530       0.2 m
   Door (25 m)                                     1863      71      1159       0.2 m
   Awning (40 m)                                    456      86        40       1.8 m
   Window display (40 m)                           2235     498      1208       0.2 m
   Sign art (whole town)                            522     485        42       2.6 m
   Sign board (shape and colours) (60 m)            522     485        42       2.6 m
   Logo or mark (60 m)                              505     464        42       2.6 m
   Hanging board (shape, colour, picture) (60 m)      0       0         0           -
   Neon round the door (60 m)                       522     485        42       2.6 m
   Open card on the door (40 m)                     409       1       384       1.9 m
   Hours plate (40 m)                               409      15       221       2.5 m
   Pavement board (40 m)                             77       8        13       7.4 m
   Neon in the window (40 m)                        341      13       191       2.5 m
   Pots and boards at the door (40 m)               253      44        91       2.3 m
   Facade treatment above (45 m)                   1017     406        63       1.7 m
   
   stock signs: 42 hung, 14 pictures, 4 with the same picture in view (closest 5 m)
   letters made of plain bars: 414 fronts; blank plates: 180
   units with no known business: 1075 lit up as a shop, 631 quiet
   models standing inside a twin: 2
   more than once: Ministère de l'Immigration, de ×2 (1 addresses, 14 m); Édifice Chaussegros-de-Léry ×2 (1 addresses, 21 m)

   AFTER, with the signs in assets/logos
   shop fronts in play 2967 (516 named, 2451 with no known business; 504 with a sign)
   each business once: 509 names, 2 shown more often than their addresses, 0 listed twice under two spellings; to the real address: median 5.7 m, nine in ten within 11.8 m
   
   what                                   fronts  designs  repeat in view  closest
   Whole front (make, door and awning) (60 m)      2924    2920         0           -
   Shopfront make and paint (60 m)                 2924    1536         2      44.2 m
   Door (25 m)                                     2280    1032         0           -
   Awning (40 m)                                    511     243         0           -
   Window display (40 m)                           2965     593         0           -
   Sign art (whole town)                            504     495         0           -
   Sign board (shape and colours) (60 m)            504     476         0           -
   Logo or mark (60 m)                              240     233         0           -
   Hanging board (shape, colour, picture) (60 m)    115     111         0           -
   Neon round the door (60 m)                        28      28         0           -
   Open card on the door (40 m)                     392     327         0           -
   Hours plate (40 m)                               392     197         2      39.3 m
   Pavement board (40 m)                             74      74         0           -
   Neon in the window (40 m)                         81      70         0           -
   Pots and boards at the door (40 m)               233     144         0           -
   Facade treatment above (45 m)                   1571     505         0           -
   
   stock signs: 20 hung, 4 pictures, 0 with the same picture in view 
   letters made of plain bars: 0 fronts; blank plates: 0
   units with no known business: 0 lit up as a shop, 2451 quiet
   models standing inside a twin: 0
   more than once: Ministère de l'Immigration, de ×2 (1 addresses, 14 m); Édifice Chaussegros-de-Léry ×2 (1 addresses, 21 m)

   AFTER, without assets/logos (every sign lettered)
   shop fronts in play 2964 (516 named, 2448 with no known business; 504 with a sign)
   each business once: 509 names, 2 shown more often than their addresses, 0 listed twice under two spellings; to the real address: median 5.7 m, nine in ten within 11.8 m
   
   what                                   fronts  designs  repeat in view  closest
   Whole front (make, door and awning) (60 m)      2921    2917         0           -
   Shopfront make and paint (60 m)                 2921    1535         2      44.2 m
   Door (25 m)                                     2281    1032         0           -
   Awning (40 m)                                    508     243         0           -
   Window display (40 m)                           2962     593         0           -
   Sign art (whole town)                            504     500         0           -
   Sign board (shape and colours) (60 m)            504     445         0           -
   Logo or mark (60 m)                               50      50         0           -
   Hanging board (shape, colour, picture) (60 m)    220     199         0           -
   Neon round the door (60 m)                        28      28         0           -
   Open card on the door (40 m)                     392     327         0           -
   Hours plate (40 m)                               392     197         2      39.3 m
   Pavement board (40 m)                             71      71         0           -
   Neon in the window (40 m)                         81      70         0           -
   Pots and boards at the door (40 m)               233     146         0           -
   Facade treatment above (45 m)                   1570     505         0           -
   
   stock signs: 20 hung, 4 pictures, 0 with the same picture in view 
   letters made of plain bars: 0 fronts; blank plates: 0
   units with no known business: 0 lit up as a shop, 2448 quiet
   models standing inside a twin: 0
   more than once: Ministère de l'Immigration, de ×2 (1 addresses, 14 m); Édifice Chaussegros-de-Léry ×2 (1 addresses, 21 m)
*/
