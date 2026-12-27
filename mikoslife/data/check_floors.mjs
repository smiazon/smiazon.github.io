/* Counts the places where the ground's boards, slabs and setts break or turn, before and after js/groundlay.js.
   node data/check_floors.mjs <folder with flow.bin (float32 RGBA, last row first), sid.bin (surface byte per metre, last row first)> [out.json]
   Fails (exit 1) if more than a fifth of the old breaks are left. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),dir=process.argv[2];
const src=fs.readFileSync(path.join(here,'../js/groundlay.js'),'utf8'),tmp=path.join(dir,'_groundlay.mjs');fs.writeFileSync(tmp,src);
const {layGround,KIND_OF}=await import(pathToFileURL(tmp).href+'?'+Date.now());fs.unlinkSync(tmp);
const GW=2342,GH=3001,FW=586,FH=751,FS=4,X0=-578,Z0=-1156;
const fb=fs.readFileSync(path.join(dir,'flow.bin')),F=new Float32Array(fb.buffer.slice(fb.byteOffset,fb.byteOffset+fb.byteLength));
const sb=fs.readFileSync(path.join(dir,'sid.bin')),CL=new Uint8Array(GW*GH);for(let z=0;z<GH;z++)for(let x=0;x<GW;x++)CL[z*GW+x]=sb[(GH-1-z)*GW+x]>>4;
const D=JSON.parse(fs.readFileSync(path.join(here,'oldport.json'))),SR=JSON.parse(fs.readFileSync(path.join(here,'streets_real.json')));
const sites=[...D.areas.filter(a=>(a.k==='pier'&&a.n||a.k==='plaza')&&a.p&&a.p.length>2).map(a=>({p:a.p,n:a.n||a.k,setts:/sett|cobble/.test(a.sf||'')})),...(SR.sq||[]).map(q=>({p:q.p,n:q.n}))];
const t0=performance.now(),L=layGround({F,FW,FH,FS,GW,GH,X0,Z0,CL,sites});const ms=Math.round(performance.now()-t0);
/* metres of break between neighbouring metres of the same surface */
const at=(i,j)=>((FH-1-j)*FW+i)*4;let old=0,now=0,oldW=0;
for(let z=0;z<GH-1;z++)for(let x=0;x<GW-1;x++){const c=CL[z*GW+x],k=KIND_OF[c];if(!k)continue;for(const [dx,dz] of [[1,0],[0,1]]){if(CL[(z+dz)*GW+x+dx]!==c)continue;const a=at(x>>2,z>>2),b=at((x+dx)>>2,(z+dz)>>2);if(a===b)continue;if(Math.abs(F[a]-F[b])>0.02||Math.abs(F[a+1]-F[b+1])>0.02||Math.abs(F[a+2]-F[b+2])>1e-3){old++;if(k===3)oldW++;}}}
for(const l of L.LN)now+=Math.max(0,l[7]-l[6]-5);
console.log(JSON.stringify({ms,...L.stat,oldBreaks_m:old,oldBreaksOnDecks_m:oldW,newJoints_m:Math.round(now),texture:[L.w,L.h],MB:+(L.data.byteLength/1e6).toFixed(1)}));
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({roots:L.roots.map(z=>[z.a,z.w,z.r,z.st,z.site,z.o]),LN:L.LN,DK:L.DK,C:Buffer.from(L.C.buffer).toString('base64'),WC:L.WC&&Buffer.from(L.WC.buffer).toString('base64')}));
if(now>old/5){console.log('FAIL: too many joints left');process.exit(1);}
