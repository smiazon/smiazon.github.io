// ============================================================================
//  check_people.js — lists everyone standing within 60 m and fails if two of them look alike (2026-12-24, the owner: "overhaul ... the
//  characters": "it has to be more random and unique"). It only reads what js/chars2d.js drew: each body's own numbers (b.fl.nw).
//  With the game open, in the console:
//    const C=await import('/data/check_people.js'); const R=await C.run(); console.log(C.text(R));      // R.people, R.pairs the full lists
//    C.run({x:348,z:-316,r:60})  round another point;  C.run({n:4000})  no place: 4000 pairs of strangers picked from everyone drawn so far
//  ALIKE is measured in points, the way an eye tells two people apart from a few metres:
//    the head   hair or hat of another shape 3, hair of another colour up to 2, a hat's colour up to 1.5
//    the face   0.45 for each of twelve features that differs (eye shape and spacing, brows, nose, mouth, jaw, beard, glasses, ear, freckles
//               and moles, face width and length), skin tone up to 2, age (child, teen, adult, middle-aged, old) 2
//    the body   shoulders, belly and hips 0.6 each, height 0.5 for every 3 cm up to 1.5
//    the clothes  another garment above 1 and below 1, their colours up to 3 and 2, a print, an apron, a bag 1
//  Two people under 5 points in all look alike. So do two under 3 with the clothes left out: a crew in one uniform still needs its own
//  faces. (For scale: on a busy square two strangers are 19 apart on average and the nearest two 9 to 11; one person against their own copy, 0.)
// ============================================================================
const rgb=c=>[c>>16&255,c>>8&255,c&255],dc=(a,b)=>{const p=rgb(a||0),q=rgb(b||0);return Math.min(1,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])/90);};
const FACE=[['ek',0],['es',2],['bk',0],['nk',0],['mw',2],['jw',2],['bd',0],['gl',0],['er',0],['cw',2],['ch',2]];
export function apart(a,b){let head=0,face=0,body=0,cl=0;
  if(a.hair!==b.hair||a.hat!==b.hat)head+=3;head+=2*dc(a.hairC,b.hairC);if(a.hat&&b.hat)head+=1.5*dc(a.hatC,b.hatC);
  for(const [k,t] of FACE)if(Math.abs((a.id[k]||0)-(b.id[k]||0))>t)face+=0.45;if((a.id.fr||0)!==(b.id.fr||0)||(a.id.mo||0)!==(b.id.mo||0))face+=0.45;face+=2*dc(a.skin,b.skin);if(a.age!==b.age)face+=2;
  for(const s of [0,2,4])if((a.build>>s&3)!==(b.build>>s&3))body+=0.6;body+=Math.min(1.5,Math.abs(a.tall-b.tall)/0.03*0.5);
  cl+=(a.top!==b.top?1:0)+(a.bot!==b.bot?1:0)+3*dc(a.topC,b.topC)+2*dc(a.botC,b.botC)+(a.det!==b.det||a.print!==b.print?1:0);
  return {all:head+face+body+cl,bare:head+face+body,head,face,body,clothes:cl};}
export async function run(o={}){const P=await import('/js/people.js'),C=await import('/js/chars2d.js'),K=await import('/js/core.js');const c=K.camera.position,x=o.x??c.x,z=o.z??c.z,r=o.r||60,people=[],animals=[];
  for(const b of P.SHOWN){const k=C.FKITS[b.kit];if(!k||b.slot<0)continue;const d=Math.hypot(b.px-x,b.pz-z);if(!o.n&&d>r)continue;const f=b.fl,w=f&&f.nw;if(!k.human){animals.push({kit:b.kit,d});continue;}if(!w||!w.id)continue;
    const H=C.HEADS[w.hd],a=f.pal;people.push({b,d:+d.toFixed(1),kit:b.kit,act:b.act||b.c,hair:H.k,hat:H.hat||'',hairC:w.hp[0],hatC:w.hp[1],skin:a[0],topC:a[1],botC:a[7],top:f.top,bot:f.bot,det:w.det||0,print:w.pat||0,id:w.id,build:w.bld,tall:b.s*(k.spec.h||1.7),age:w.kid?'child':w.teen?'teen':w.old?'old':w.ag===1?'middle-aged':'adult'});}
  people.sort((p,q)=>p.d-q.d);const pairs=[];let sum=0,n=0,min=1e9;
  const test=(p,q)=>{const s=apart(p,q);sum+=s.all;n++;min=Math.min(min,s.all);if(s.all<5||s.bare<3)pairs.push({a:p,b:q,...s});};
  if(o.n){for(let i=0;i<o.n&&people.length>1;i++){const p=people[Math.floor(Math.random()*people.length)],q=people[Math.floor(Math.random()*people.length)];if(p!==q)test(p,q);}}else for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++)test(people[i],people[j]);
  return {ok:!pairs.length,people,animals,pairs,tested:n,mean:n?sum/n:0,min:n?min:0,at:[x,z],r};}
const hex=c=>'#'+(c>>>0).toString(16).padStart(6,'0');
export function text(R){const L=[`${R.ok?'PASS':'FAIL'}  ${R.people.length} people within ${R.r} m, ${R.animals.length} animals, ${R.tested} pairs: the nearest two are ${R.min.toFixed(1)} apart, on average ${R.mean.toFixed(1)}`];
  for(const p of R.people)L.push(`${String(p.d).padStart(5)} m  ${p.age.padEnd(11)} ${(p.tall.toFixed(2)+' m').padEnd(7)} ${(p.hair+(p.hat?' + '+p.hat:'')).padEnd(18)} hair ${hex(p.hairC)} skin ${hex(p.skin)}  ${p.top}/${p.bot} ${hex(p.topC)}/${hex(p.botC)}  ${p.act}`);
  for(const q of R.pairs)L.push(`ALIKE ${q.all.toFixed(1)} (without clothes ${q.bare.toFixed(1)}): ${q.a.d} m ${q.a.act} and ${q.b.d} m ${q.b.act}`);return L.join('\n');}
