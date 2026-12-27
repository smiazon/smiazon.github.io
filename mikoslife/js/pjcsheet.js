// ============================================================================
//  MIKO - Place Jacques-Cartier's one detail sheet, on the graphics card once for everybody (2026-12-24, Step 5, the owner: "yes please go
//  ahead, if you want please add more focused blender builds").
//  The sheet is drawn by data/blender/pjc_sheet.py; its cells are listed in data/blender/pjc_sheet.json and never move. The houses
//  (pjcbuild.js), the column, the kiosks and whatever comes next all wear it: one picture in memory, one shader for them all.
//    sheetTex()            the array texture, a layer per cell (r slope along u, g slope along v, b tone, a how much of the second colour)
//    CELL.brick ...        the numbers (append only, the same order as the table)
//    SHEET_GLSL            the few shader lines that read it: pjcD(cell, metres) and pjcC2(cell)
//    sheetUniforms(sh)     hands a shader the texture and the sizes
// ============================================================================
import {THREE} from './core.js';

/* [name, tile across, tile up (metres), second colour, roughness, metal]: the table of data/blender/pjc_sheet.json, kept here so nothing waits for a fetch */
export const CELLS=[
  ['limestone',1,1,'#a8987c',0.86,0],['ashlar',2,2,'#a99a80',0.88,0],['rubble',2,2,'#b6ab97',0.93,0],['brick',1.68,1.6,'#9a8a7c',0.9,0],
  ['wood',1,1,'#8d8374',0.55,0],['iron',1,1,'#6d4028',0.5,0.35],['seam',2,2,'#8a5a3c',0.42,0.55],['slate',2,2,'#6c6070',0.6,0],
  ['cloth',1,1,'#cfc6b6',0.85,0],['bronze',1,1,'#6f9a86',0.45,0.8],['granite',1,1,'#3c3a3a',0.8,0],['tin',2,2,'#7d5f48',0.38,0.6],['brickfloor',1.68,1.6,'#7f786a',0.92,0]];
export const CELL=Object.fromEntries(CELLS.map((c,i)=>[c[0],i]));
const PX=512,VER='?v=1',N=CELLS.length;

let T=null;
/* the texture at once (one flat grey dot a layer: no slope, tone unchanged), the real sheet when it has come in */
export function sheetTex(){if(T)return T;const d=new Uint8Array(N*4);for(let i=0;i<N;i++){d[i*4]=d[i*4+1]=d[i*4+2]=128;d[i*4+3]=0;}
  T=new THREE.DataArrayTexture(d,1,1,N);T.format=THREE.RGBAFormat;T.type=THREE.UnsignedByteType;T.wrapS=T.wrapT=THREE.RepeatWrapping;T.magFilter=T.minFilter=THREE.LinearFilter;T.colorSpace=THREE.NoColorSpace;T.needsUpdate=true;
  const im=new Image();im.onload=()=>{try{const s=Math.min(PX,im.width/4|0),n=Math.min(N,im.height/(im.width/4)|0),q=im.width/4,D=new Uint8Array(s*s*4*N).fill(128);
      const c=document.createElement('canvas');c.width=s*4;c.height=s;const x=c.getContext('2d',{willReadFrequently:true});
      for(let l=0;l<n;l++){x.drawImage(im,0,l*q,im.width,q,0,0,s*4,s);const p=x.getImageData(0,0,s*4,s).data,o=l*s*s*4;for(let j=0;j<s;j++)for(let i=0;i<s;i++){const k=o+(j*s+i)*4,r=j*s*4*4;D[k]=p[r+i*4];D[k+1]=p[r+(i+s)*4];D[k+2]=p[r+(i+2*s)*4];D[k+3]=p[r+(i+3*s)*4];}}/* (a row at a time: never the whole sheet unpacked twice) */
      c.width=c.height=1;T.dispose();T.image={data:D,width:s,height:s,depth:N};T.minFilter=THREE.LinearMipmapLinearFilter;T.generateMipmaps=true;T.anisotropy=8;T.needsUpdate=true;T.userData.ready=true;}catch(e){console.warn('[pjcsheet]',e);}};
  im.onerror=()=>console.warn('[pjcsheet] no sheet');im.src='assets/props/pjc_detail.jpg'+VER;return T;}

const hex=h=>{const v=parseInt(h.slice(1),16);return new THREE.Vector4((v>>16&255)/255,(v>>8&255)/255,(v&255)/255,1);};/* (plain picture values, as the town's vertex colours are) */
const U={tSheet:{value:null},uShT:{value:CELLS.map(c=>new THREE.Vector2(1/c[1],1/c[2]))},uShC:{value:CELLS.map(c=>hex(c[3]))}};
export function sheetUniforms(sh){U.tSheet.value=sheetTex();Object.assign(sh.uniforms,U);}
export const SHEET_GLSL=`uniform highp sampler2DArray tSheet;uniform vec2 uShT[${N}];uniform vec4 uShC[${N}];
  vec4 pjcD(int c,vec2 m){return texture(tSheet,vec3(m*uShT[c],float(c)));}
  vec3 pjcC2(int c){return uShC[c].rgb;}
`;
