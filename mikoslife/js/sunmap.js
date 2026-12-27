// ============================================================================
//  THE SUN MAP  (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better"; the review: the missing sun
//  shadows are the most noticeable thing that still looks unreal). The shadows of what stands on the ground round the camera, out to ~54 m:
//  lampposts, benches, planters, terraces, parasols, awnings, signs, parked cars, kiosks (the still map), people, animals, moving cars and
//  carriages (the moving map). Two depth pictures seen from the sun, no colour, written with plain WebGL calls (one draw call a buffer, not one
//  an object) and read, soft, by the half-size shade pass (core.js aoMat, SUNMAP), whose alpha the compositor already takes with the roofs'
//  shade as the darker of the two: never twice.
//
//  THE STILL MAP is drawn again only when the camera has gone 6 m from its middle or the sun has turned a hair (a quarter of a degree, less when
//  it is low and the shadows long). Its middle moves by whole texels, so the same post falls on the same texels and its edge never swims; it
//  reaches as far behind the camera as ahead, so turning never needs a new one. No ground and no building walls in it: the ground would shade
//  itself, and the roofs' shade map (sunshade.js) has the buildings.
//  Where its triangles come from:
//   · the batches (world.js: lampposts, awnings, terraces, signs, kiosks) live only on the card. The chunks near the camera are read back once,
//     without waiting (a copy, a fence, then the read), the triangles too small to matter are left out, the rest sorted in 24 m squares, and that
//     list drawn from the batch's own vertices.
//   · the models (models.js: benches, bins, bicycles, planters, bushes), the parked cars and the loose pieces (events, kiosks) are thinned once to
//     a few hundred triangles each, their thin legs and posts kept as slivers, and drawn together, each with its own matrix from a small texture.
//  THE MOVING MAP is drawn every second frame, the frame between two of Miko's (reallight.js). The people are flat pictures that turn to face
//  the lens: here each is drawn again turned to face the sun, the side of them the sun sees, so the shadow is a standing person's from wherever you
//  look (chars2d.js flatShade). Each picture is laid a little back from the sun, more at the head than at the feet: it can't shade itself, and
//  the shadow still starts at the shoes.
//  Human vision only; not on the light tier; S.noSunMap or S.noReal: off, the picture as it was.
// ============================================================================
import {THREE,S,Q,renderer,camera,scene,SUNM} from './core.js';
import {SHOWN,STROLLER} from './people.js';
import {CAL} from './caleche.js';
import {flatShade} from './chars2d.js';
import {terrainAt,flyTopAt} from './world.js';

export const SMK={rad:54,step:6,gap:260,n:4096,mn:2048,mrad:44,edge:0.075,mid:0.25,big:0.6,d1:14,d2:30,tris:420,far:90};/* (how far it reaches, how far the camera goes before a new one, ms between two; the maps' sizes; the moving one's reach; the smallest triangle kept near, past d1, past d2; a model's triangles near and past d1) */
const D2R=Math.PI/180,gl=renderer.getContext(),EXT=!Q.low&&renderer.capabilities.isWebGL2?gl.getExtension('WEBGL_multi_draw'):null;
export const ST={ok:!!EXT,k:0,has:false,n:0,refresh:0,tris:0,draws:0,mtris:0,mdraws:0,ppl:0,ms:0,mms:0,err:null};
const _m=new THREE.Matrix4(),_v=new THREE.Vector3(),_q=new THREE.Vector3(),_w=new THREE.Vector3();

// ---------------------------------------------------------------- the two maps and the programs
function mkMap(n){const t=new THREE.DepthTexture(n,n,THREE.UnsignedShortType);t.compareFunction=THREE.LessEqualCompare;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;renderer.initTexture(t);
  const g=renderer.properties.get(t).__webglTexture,fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,g,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);renderer.resetState();return ok?{t,fb,n,P:new THREE.Matrix4(),W:new THREE.Matrix4()}:null;}
function prog(vs,fs,at){const p=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(k);gl.shaderSource(h,'#version 300 es\n'+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
  at.forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;}
const FS0='precision mediump float;void main(){}';
let A=null;/* (everything on the card, made at the first use) */
function make(){try{A={};A.st=mkMap(SMK.n);A.mv=mkMap(SMK.mn);if(!A.st||!A.mv)throw new Error('no depth map');
    A.pP=prog('in vec3 p;uniform mat4 uM;void main(){gl_Position=uM*vec4(p,1.0);}',FS0,['p']);A.uP=gl.getUniformLocation(A.pP,'uM');
    /* the thinned shapes: each draw of the multi-draw takes its own matrix (three rows) from the texture */
    A.pS=prog('#extension GL_ANGLE_multi_draw : require\nprecision highp float;in vec3 p;uniform mat4 uM;uniform highp sampler2D uT;void main(){int i=gl_DrawID;ivec2 t=ivec2((i%256)*3,i/256);vec4 q=vec4(p,1.0);vec3 w=vec3(dot(texelFetch(uT,t,0),q),dot(texelFetch(uT,t+ivec2(1,0),0),q),dot(texelFetch(uT,t+ivec2(2,0),0),q));gl_Position=uM*vec4(w,1.0);}',FS0,['p']);
    A.uS=gl.getUniformLocation(A.pS,'uM');A.uST=gl.getUniformLocation(A.pS,'uT');
    /* the people: chars2d.js's own figure (VS_POS, FS_COL's cover), turned to the sun (uS), laid back from it as it rises (see the head of the file) */
    A.pF=prog(`precision highp float;in vec4 iP,iX,iB,iBb,iBq,iL,iH,iHq,iHa;uniform mat4 uM;uniform vec3 uS;out vec4 vU,vY;out float vB;
      void main(){int v=gl_VertexID%6;vec2 p=v==0||v==3?vec2(0.0):v==1?vec2(1.0,0.0):v==2||v==4?vec2(1.0):vec2(0.0,1.0);bool hd=gl_VertexID>5;vec2 hz=normalize(uS.xz+vec2(1e-6)),lc;vec3 R=vec3(hz.y,0.0,-hz.x);float mir=mod(floor(iX.w/4.0+0.01),2.0)>0.5?-1.0:1.0;vec2 uT,uB=vec2(-1.0);vB=0.5;
        if(hd){lc=iHq.xy+p*iHq.zw;float c=cos(iHa.z),s=sin(iHa.z);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c)+iHa.xy;uT=iH.xy+vec2(p.x,1.0-p.y)*iH.zw;vY=vec4(0.0,-1e9,-1e9,1.0);}
        else{lc=iBq.xy+p*iBq.zw;float t1=iBq.y+iBq.w;uT=iB.xy+vec2((lc.x-iBq.x)/max(iBq.z,1e-4),(t1-lc.y)/max(t1-iL.x,1e-4))*iB.zw;vB=(lc.x-iL.z)/max(iL.w,1e-4);uB=iBb.xy+vec2(vB,(iL.y-lc.y)/max(iL.y-iBq.y,1e-4))*iBb.zw;
          vY=vec4(lc.y,iL.x,iBb.z>0.0?iL.y:-1e9,0.0);lc.x*=mir*iX.y;float c=cos(iX.x),s=sin(iX.x);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c);}
        vU=vec4(uT,uB);vec3 w=iP.xyz+(R*lc.x+vec3(0.0,lc.y,0.0))*iP.w;w-=uS*min(0.42,max(w.y-iP.y,0.0)*0.8);gl_Position=uM*vec4(w,1.0);}`,
      `precision highp float;uniform sampler2D t0,t1;in vec4 vU,vY;in float vB;
      void main(){vec4 ta=texture(t0,vU.xy),tb=texture(t1,vU.xy),ba=texture(t0,vU.zw),bb=texture(t1,vU.zw);float oT=step(vY.y-1e-4,vY.x),oB=step(vY.x,vY.z+1e-4)*step(-0.002,vB)*step(vB,1.002);ta*=oT;tb*=oT;ba*=oB;bb*=oB;
        float cT=dot(ta,vec4(1.0))+tb.x+tb.y+tb.z,cB=ba.x+ba.z+ba.w+bb.x+bb.y+bb.z;if(max(cT,cB)<0.5)discard;}`,['iP','iX','iB','iBb','iBq','iL','iH','iHq','iHa']);
    A.uF=gl.getUniformLocation(A.pF,'uM');A.uFS=gl.getUniformLocation(A.pF,'uS');A.uF0=gl.getUniformLocation(A.pF,'t0');A.uF1=gl.getUniformLocation(A.pF,'t1');
    /* the matrices' texture, 256 a row */
    A.mT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,A.mT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,768,8);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
    A.mA=new Float32Array(768*8*4);A.cnt=new Int32Array(2048);A.off=new Int32Array(2048);
    A.stV=gl.createBuffer();A.stI=gl.createBuffer();A.stVn=A.stIn=0;
    /* the people's instances: nine attributes one after the other in one buffer, one draw */
    const C=A.fc=192,buf=new Float32Array(C*4*13),K=['iP','iX','iB','iBb','iBq','iL','iH','iHq','iHa','iC0','iC1','iC2','iC3'],at={};K.forEach((k,i)=>at[k]={array:buf.subarray(i*C*4,(i+1)*C*4),itemSize:4});
    A.fb=buf.subarray(0,C*4*9);A.fs={A:at,dirty:false};A.fB=gl.createBuffer();A.fV=gl.createVertexArray();gl.bindVertexArray(A.fV);gl.bindBuffer(gl.ARRAY_BUFFER,A.fB);gl.bufferData(gl.ARRAY_BUFFER,A.fb.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<9;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,0,i*C*16);gl.vertexAttribDivisor(i,1);}
    gl.bindVertexArray(null);renderer.resetState();SUNM.tSs.value=A.st.t;SUNM.tSm.value=A.mv.t;}
  catch(e){ST.ok=false;ST.err=String(e&&e.message||e);console.warn('[sun map] off:',ST.err);try{renderer.resetState();}catch(_){}}}

// ---------------------------------------------------------------- the light's view: its picture square to the sun, its middle on whole texels
/* M.W: world to the picture (0 to 1), M.P: the same for drawing (-1 to 1). hw across, vertical just what the ground disc and what stands on it need: under
   a low sun the picture is flat and wide, its texels finer up and down, where the shadows run long */
const LX=new THREE.Vector3(),LY=new THREE.Vector3(),LZ=new THREE.Vector3();
function aim(M,s,x,y,z,hw,top){LZ.copy(s);{const l=Math.max(Math.hypot(s.x,s.z),1e-4);RC.x=x;RC.z=z;RC.g=y;RC.hx=s.x/l;RC.hz=s.z/l;RC.t=Math.max(s.y/l,0.06);}LX.set(s.z,0,-s.x).normalize();LY.crossVectors(LZ,LX);const se=LZ.y,ce=Math.hypot(LZ.x,LZ.z);
  const lo=-hw*se-4*ce,hi=hw*se+top*ce,hv=Math.ceil((hi-lo)/2/2)*2,tx=2*hw/M.n,ty=2*hv/M.n;_v.set(x,y,z);
  const cx=Math.round(_v.dot(LX)/tx)*tx,cy=Math.round((_v.dot(LY)+(lo+hi)/2)/ty)*ty,cz=_v.dot(LZ),far=hw*ce+12,near=hw*ce+(top+4)/Math.max(se,0.1)+20,zc=cz+(near-far)/2,hz=(near+far)/2;
  M.cx=cx;M.cy=cy;M.zc=zc;M.hw=hw;M.hv=hv;M.hz=hz;M.lx=LX.clone();M.ly=LY.clone();M.lz=LZ.clone();
  M.P.set(LX.x/hw,LX.y/hw,LX.z/hw,-cx/hw, LY.x/hv,LY.y/hv,LY.z/hv,-cy/hv, -LZ.x/hz,-LZ.y/hz,-LZ.z/hz,zc/hz, 0,0,0,1);
  _m.set(0.5,0,0,0.5, 0,0.5,0,0.5, 0,0,0.5,0.5, 0,0,0,1);M.W.multiplyMatrices(_m,M.P);}
/* does a ball fall in the picture? */
const inMap=(M,x,y,z,r)=>Math.abs(x*M.lx.x+y*M.lx.y+z*M.lx.z-M.cx)<M.hw+r&&Math.abs(x*M.ly.x+y*M.ly.y+z*M.ly.z-M.cy)<M.hv+r&&Math.abs(x*M.lz.x+y*M.lz.y+z*M.lz.z-M.zc)<M.hz+r;
/* does its shadow come within reach? what stands from y0 to y1 lays its shade away from the sun, from y0 over tan to y1 over tan along the ground (and as high
   as 8 m up a wall): the nearest of that line to the camera. Out: metres (more than the reach: left out) */
const RC={x:0,z:0,g:0,hx:0,hz:0,t:1};
function reach(x,z,y0,y1,r){const a=Math.max(0,(y0-RC.g-8)/RC.t),b=Math.max(a,(y1-RC.g+3)/RC.t),px=x-RC.x,pz=z-RC.z,k=Math.min(b,Math.max(a,px*RC.hx+pz*RC.hz));return Math.hypot(px-RC.hx*k,pz-RC.hz*k)-r;}
function begin(M){gl.bindFramebuffer(gl.FRAMEBUFFER,M.fb);gl.viewport(0,0,M.n,M.n);for(const k of [gl.SCISSOR_TEST,gl.BLEND,gl.CULL_FACE,gl.STENCIL_TEST])gl.disable(k);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);}
/* three's own idea of the card's state is thrown away after, and its target given back */
function end(prev){gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindVertexArray(null);renderer.resetState();renderer.setRenderTarget(prev);}

// ---------------------------------------------------------------- the batches' chunks, read back once
const PL=[];/* {P, ib, cap, top, vao, L: Map(chunk → {o, n, cells})} */
let JOB=null,scr=null;
function pools(){if(PL.length)return;let fine=null;const all=[];for(const o of scene.children){const P=o.userData.pool;if(P&&P.px===o&&!P.pt&&P.vr&&P.mat.isMeshLambertMaterial&&P.mat.vertexColors&&!P.mat.map&&!P.mat.alphaTest)all.push(P);}
  /* (the street props' own material: the batch drawn to 90 m has it, with every other batch of that kind; not the road paint, not the façades) */
  for(const P of all)if(P.m[0].userData.cull===90)fine=P.mat;if(!fine)return;for(const P of all)if(P.mat===fine)PL.push({P,ib:null,cap:0,top:0,vao:null,L:new Map()});}
/* the chunk nearest the camera that isn't in yet; those far behind are let go when room is needed */
function wantChunk(x,z,R){let b=null,bd=1e9;for(const E of PL){const m=E.P.m;for(let j=0;j<m.length;j++){if(E.L.has(j))continue;const s=m[j].geometry.boundingSphere,d=Math.hypot(s.center.x-x,s.center.z-z)-s.radius;if(d<R&&d<bd){bd=d;b={E,j,d};}}}return b;}
function stage(k,target,src,off,bytes){const nk=k+'n';if(A[nk]<bytes){A[nk]=Math.ceil(bytes*1.25/65536)*65536;gl.bindVertexArray(null);gl.deleteBuffer(A[k]);A[k]=gl.createBuffer();gl.bindBuffer(target,A[k]);gl.bufferData(target,A[nk],k==='stV'?gl.STREAM_READ:gl.STATIC_DRAW);/* (never a READ use for the index one: Chrome keeps a copy of those by binding them as vertices, which an index buffer refuses, and the whole context is lost) */gl.bindBuffer(target,null);renderer.resetState();}
  gl.bindBuffer(gl.COPY_READ_BUFFER,src);gl.bindBuffer(gl.COPY_WRITE_BUFFER,A[k]);gl.copyBufferSubData(gl.COPY_READ_BUFFER,gl.COPY_WRITE_BUFFER,off,0,bytes);gl.bindBuffer(gl.COPY_READ_BUFFER,null);gl.bindBuffer(gl.COPY_WRITE_BUFFER,null);}
/* a piece more than 6.5 m up on a building (a cornice, a roof's trim, a dormer): the roofs' shade map has its shadow already. A mast or a column out in the open stays */
function high(x,y,z){if(y<terrainAt(x,z)+6.5)return false;for(const [a,b] of HB)if(flyTopAt(x+a,z+b)>-1e8)return true;return false;}
const HB=[[0,0],[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]];
/* one small step a frame (~0.5 ms): ask, wait for the fence, read, sort, send */
function chunkStep(x,z){
  if(!JOB){if(ST.idle&&F%15)return;pools();const w=wantChunk(x,z,SMK.rad+46);ST.idle=!w;if(!w||w.d>30)ST.lists=true;/* (the nearest first: with those in, the shadows come up, and the far ones join as they are read) */if(!w)return;const P=w.E.P,j=w.j,nv=P.vr[j*2+1],ni=P.r[j*2+1];JOB={...w,v0:P.vr[j*2],nv,ni,st:0,t:0};
    const pr=renderer.getRenderTarget();stage('stV',gl.ARRAY_BUFFER,P.buf.position,JOB.v0*12,nv*12);stage('stI',gl.ELEMENT_ARRAY_BUFFER,P.ib,P.r[j*2],ni*4);renderer.setRenderTarget(pr);JOB.f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();return;}
  const J=JOB;
  if(J.st===0){if(gl.getSyncParameter(J.f,gl.SYNC_STATUS)!==gl.SIGNALED)return;gl.deleteSync(J.f);if(!scr||scr.v.length<J.nv*3)scr={...(scr||{}),v:new Float32Array(Math.ceil(J.nv*3.6))};if(!scr.i||scr.i.length<J.ni){const n=Math.ceil(J.ni*1.2);scr.i=new Uint32Array(n);scr.o=new Uint32Array(n);scr.c=new Uint16Array(n/3+1);scr.k=new Uint8Array(n/3+1);}
    gl.bindBuffer(gl.COPY_READ_BUFFER,A.stV);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,scr.v,0,J.nv*3);J.st=1;return;}
  if(J.st===1){gl.bindBuffer(gl.COPY_READ_BUFFER,A.stI);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,scr.i,0,J.ni);gl.bindBuffer(gl.COPY_READ_BUFFER,null);const s=J.E.P.m[J.j].geometry.boundingSphere,r=s.radius;J.x0=s.center.x-r;J.z0=s.center.z-r;J.nx=Math.min(250,Math.max(1,Math.ceil(2*r/24)));J.cells=new Map();J.st=2;return;}
  const V=scr.v,I=scr.i,C=scr.c,Z=scr.k,v0=J.v0,e2=SMK.edge*SMK.edge,m2=SMK.mid*SMK.mid,b2=SMK.big*SMK.big;
  if(J.st===2){const t1=Math.min(J.ni/3,J.t+14000);for(let t=J.t;t<t1;t++){const a=(I[t*3]-v0)*3,b=(I[t*3+1]-v0)*3,c=(I[t*3+2]-v0)*3,ax=V[a],ay=V[a+1],az=V[a+2],bx=V[b],by=V[b+1],bz=V[b+2],cx=V[c],cy=V[c+1],cz=V[c+2];
      const l=Math.max((ax-bx)**2+(ay-by)**2+(az-bz)**2,(bx-cx)**2+(by-cy)**2+(bz-cz)**2,(ax-cx)**2+(ay-cy)**2+(az-cz)**2);if(!(l>e2)){C[t]=65535;continue;}
      const g=Math.min(J.nx-1,Math.max(0,Math.floor((bx-J.x0)/24)))+J.nx*Math.min(J.nx-1,Math.max(0,Math.floor((bz-J.z0)/24)));let q=J.cells.get(g);if(!q)J.cells.set(g,q={gy:terrainAt(bx,bz),n:0,o:0,c:[0,0,0],w:[0,0,0],b:[1e9,1e9,1e9,-1e9,-1e9,-1e9]});
      /* (strung high: a bulb, a wire. The sun is no point, and from 3 m up the edge of a shadow is wider than they are: nothing of them is left on the ground. Under 2 cm wide only, so a mast built in lengths keeps its upper part) */
      const lo=Math.min(ay,by,cy)-q.gy;if(lo>2.6){const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;if(l<m2||((uy*vz-uz*vy)**2+(uz*vx-ux*vz)**2+(ux*vy-uy*vx)**2)<l*0.0004||(lo>5&&high(bx,Math.min(ay,by,cy),bz))){C[t]=65535;continue;}}
      C[t]=g;q.n+=3;const z=l>b2?0:l>m2?1:2;Z[t]=z;q.c[z]+=3;const B=q.b;/* (each square's biggest first: far squares draw only those) */
      B[0]=Math.min(B[0],ax,bx,cx);B[1]=Math.min(B[1],ay,by,cy);B[2]=Math.min(B[2],az,bz,cz);B[3]=Math.max(B[3],ax,bx,cx);B[4]=Math.max(B[4],ay,by,cy);B[5]=Math.max(B[5],az,bz,cz);}
    J.t=t1;if(t1<J.ni/3)return;let o=0;for(const q of J.cells.values()){q.o=o;q.w[0]=o;q.w[1]=o+q.c[0];q.w[2]=o+q.c[0]+q.c[1];o+=q.n;}J.n=o;J.t=0;J.st=3;return;}
  if(J.st===3){const O=scr.o,t1=Math.min(J.ni/3,J.t+40000);for(let t=J.t;t<t1;t++){if(C[t]===65535)continue;const q=J.cells.get(C[t]),z=Z[t],w=q.w[z];O[w]=I[t*3];O[w+1]=I[t*3+1];O[w+2]=I[t*3+2];q.w[z]=w+3;}J.t=t1;if(t1<J.ni/3)return;
    const E=J.E,o=room(E,J.n,x,z),L=[];if(J.n){gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,E.ib);gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,o*4,O,0,J.n);const pr=renderer.getRenderTarget();renderer.resetState();renderer.setRenderTarget(pr);}
    for(const q of J.cells.values()){if(!q.n)continue;const B=q.b;L.push({x:(B[0]+B[3])/2,y:(B[1]+B[4])/2,z:(B[2]+B[5])/2,r:Math.hypot(B[3]-B[0],B[4]-B[1],B[5]-B[2])/2,rh:Math.hypot(B[3]-B[0],B[5]-B[2])/2,y0:B[1],y1:B[4],o:q.o,n0:q.c[0],n1:q.c[0]+q.c[1],n:q.n});}
    E.L.set(J.j,{o,n:J.n,L});JOB=null;ST.dirty=true;}}
/* room for n more in a batch's list: at the end, else a bigger buffer with only the chunks still near, moved over on the card */
function room(E,n,x,z){if(E.ib&&E.top+n<=E.cap){const o=E.top;E.top+=n;return o;}
  const keep=[];let sum=n;for(const [j,q] of E.L){const s=E.P.m[j].geometry.boundingSphere;if(Math.hypot(s.center.x-x,s.center.z-z)-s.radius>150)E.L.delete(j);else{keep.push(q);sum+=q.n;}}
  const cap=Math.max(180000,Math.ceil(sum*1.6)),ib=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,cap*4,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);let o=0;
  if(E.ib){gl.bindBuffer(gl.COPY_READ_BUFFER,E.ib);gl.bindBuffer(gl.COPY_WRITE_BUFFER,ib);for(const q of keep){if(q.n)gl.copyBufferSubData(gl.COPY_READ_BUFFER,gl.COPY_WRITE_BUFFER,q.o*4,o*4,q.n*4);q.o=o;o+=q.n;}gl.bindBuffer(gl.COPY_READ_BUFFER,null);gl.bindBuffer(gl.COPY_WRITE_BUFFER,null);gl.deleteBuffer(E.ib);}
  if(!E.vao)E.vao=gl.createVertexArray();gl.bindVertexArray(E.vao);gl.bindBuffer(gl.ARRAY_BUFFER,E.P.buf.position);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bindVertexArray(null);
  E.ib=ib;E.cap=cap;E.top=o+n;return o;}

// ---------------------------------------------------------------- the thinned shapes
/* a shape: its points gathered in small cells, each cell one point; a triangle left with three different cells stays, one that fell to a line (a chair's
   leg, a parasol's pole) becomes a sliver, two ways, as wide as what fell together there, so a lamppost's shadow is as thick as the lamppost. The cells grow until it fits in "want" */
const SH={v:null,i:null,vn:0,in:0,L:[],by:new WeakMap(),Q:[],up:false,vb:null,ib:null,vao:null};
function thinOne(src,cell){const id=new Map(),px=[],tri=[],seen=new Set(),edge=new Map(),pts=[];
  for(const [a,ix] of src){const n=ix?ix.count:a.count,map=new Int32Array(a.count).fill(-1);const at=i=>{let m=map[i];if(m>=0)return m;const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=(Math.floor(x/cell)+2048)*16777216+(Math.floor(y/cell)+2048)*4096+Math.floor(z/cell)+2048;m=id.get(k);if(m===undefined){m=pts.length;id.set(k,m);pts.push([0,0,0,0,x,x,z,z]);}const p=pts[m];p[0]+=x;p[1]+=y;p[2]+=z;p[3]++;if(x<p[4])p[4]=x;if(x>p[5])p[5]=x;if(z<p[6])p[6]=z;if(z>p[7])p[7]=z;return map[i]=m;};
    for(let t=0;t<n;t+=3){const p=at(ix?ix.getX(t):t),q=at(ix?ix.getX(t+1):t+1),r=at(ix?ix.getX(t+2):t+2);
      if(p!==q&&q!==r&&p!==r){const s=[p,q,r].sort((u,v)=>u-v),k=s[0]*4294967296+s[1]*65536+s[2];if(seen.has(k))continue;seen.add(k);tri.push(p,q,r);for(const [u,v] of [[s[0],s[1]],[s[1],s[2]],[s[0],s[2]]])edge.set(u*65536+v,1);}
      else if(p!==q||q!==r){const u=Math.min(p,q,r),v=Math.max(p,q,r),k=u*65536+v;if(!edge.has(k))edge.set(k,0);}}}
  for(const p of pts){px.push(p[0]/p[3],p[1]/p[3],p[2]/p[3]);}
  for(const [k,e] of edge){if(e)continue;const u=Math.floor(k/65536),v=k%65536,W=(m,a)=>Math.max(0.015,(pts[m][a+1]-pts[m][a])/2);for(const a of [4,6]){const ux=a===4?W(u,4):0,uz=a===6?W(u,6):0,vx=a===4?W(v,4):0,vz=a===6?W(v,6):0,o=px.length/3;px.push(px[u*3]-ux,px[u*3+1],px[u*3+2]-uz,px[v*3]+vx,px[v*3+1],px[v*3+2]+vz);px.push(px[u*3]+ux,px[u*3+1],px[u*3+2]+uz,px[v*3]-vx,px[v*3+1],px[v*3+2]-vz);tri.push(o,o+1,o+2,o,o+3,o+1);}}
  return {px,tri};}
/* geoms: the parts of one model, in its own space; big: its size there (a model may be drawn scaled: s) */
function shapeOf(key,geoms,s,want){let h=SH.by.get(key);if(h)return h;h={ready:false,want:want||SMK.tris,s:s||1,g:geoms,r:0,c:null};SH.by.set(key,h);SH.Q.push(h);return h;}
function shapeStep(){const h=SH.Q.shift();if(!h)return;const src=[];const b=new THREE.Box3(),p=new THREE.Vector3();for(const g of h.g){const a=g.attributes.position;if(!a||!a.array||!a.array.length)continue;src.push([a,g.index&&g.index.array&&g.index.array.length?g.index:null]);for(let i=0;i<a.count;i++)b.expandByPoint(p.fromBufferAttribute(a,i));}
  if(!src.length||b.isEmpty()){h.ready=true;h.n=0;return;}h.c=b.getCenter(new THREE.Vector3());h.r=b.getSize(p).length()/2;h.hy=(b.max.y-b.min.y)*h.s;
  /* (the first cell from the shape's own area, so it fits at once or nearly; a heavy one that still doesn't goes on next frame) */
  let ar=0;const e1=new THREE.Vector3(),e2=new THREE.Vector3(),e3=new THREE.Vector3();for(const [a,ix] of src){const n=ix?ix.count:a.count;for(let i=0;i<n;i+=3){e1.fromBufferAttribute(a,ix?ix.getX(i):i);e2.fromBufferAttribute(a,ix?ix.getX(i+1):i+1).sub(e1);e3.fromBufferAttribute(a,ix?ix.getX(i+2):i+2).sub(e1);ar+=e2.cross(e3).length()/2;}}
  let cell=h.cell||Math.max(0.035/h.s,h.r*2/2000,Math.sqrt(2*ar/h.want)*0.62),o=thinOne(src,cell);if(o.tri.length/3>h.want&&(h.k=(h.k||0)+1)<9){h.cell=cell*Math.min(1.7,Math.max(1.15,Math.sqrt(o.tri.length/3/h.want)));SH.Q.unshift(h);return;}
  const vn=o.px.length/3,n=o.tri.length;const grow=(k,C,len)=>{if(!SH[k]||SH[k].length<len){const q=new C(Math.ceil(len*1.7));if(SH[k])q.set(SH[k]);SH[k]=q;}};grow('v',Float32Array,(SH.vn+vn)*3);grow('i',Uint32Array,SH.in+n);
  SH.v.set(o.px,SH.vn*3);for(let i=0;i<n;i++)SH.i[SH.in+i]=o.tri[i]+SH.vn;h.o=SH.in;h.n=n;SH.vn+=vn;SH.in+=n;SH.up=true;h.ready=true;ST.dirty=true;if(h.want>SMK.far*2&&n/3>SMK.far*1.5){h.lo={ready:false,want:h.want>1500?600:h.want>800?240:SMK.far,s:h.s,g:h.g,r:0,c:null};SH.Q.push(h.lo);}h.g=null;}
function shapeSend(){if(!SH.up)return;SH.up=false;if(!SH.vao){SH.vao=gl.createVertexArray();SH.vb=gl.createBuffer();SH.ib=gl.createBuffer();}gl.bindVertexArray(SH.vao);gl.bindBuffer(gl.ARRAY_BUFFER,SH.vb);gl.bufferData(gl.ARRAY_BUFFER,SH.v.subarray(0,SH.vn*3),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,SH.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,SH.i.subarray(0,SH.in),gl.STATIC_DRAW);gl.bindVertexArray(null);}
let NB=0;/* (how many this draw) */
function put(M,h,e){if(!h.ready||!h.n||NB>=2048)return 0;const c=h.c,x=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12],y=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13],z=e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14],s=Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[8],e[9],e[10]));if(!(s>1e-4)||!inMap(M,x,y,z,h.r*s))return 0;const R=h.r*s,d=reach(x,z,y-R,y+R,R);if(d>M.hw||(R<0.45&&d>(R<0.3?16:28)))return 0;if(d>SMK.d1&&h.lo&&h.lo.ready&&h.lo.n)h=h.lo;/* (a flower or a pot casts nothing one can see from across the square) */
  const o=NB*12,m=A.mA;m[o]=e[0];m[o+1]=e[4];m[o+2]=e[8];m[o+3]=e[12];m[o+4]=e[1];m[o+5]=e[5];m[o+6]=e[9];m[o+7]=e[13];m[o+8]=e[2];m[o+9]=e[6];m[o+10]=e[10];m[o+11]=e[14];A.cnt[NB]=h.n;A.off[NB]=h.o*4;NB++;return h.n/3;}
function putDraw(M){if(!NB||!SH.vao)return;const h=Math.ceil(NB/256);gl.useProgram(A.pS);gl.uniformMatrix4fv(A.uS,false,M.P.elements);gl.uniform1i(A.uST,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A.mT);
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);for(const k of [gl.UNPACK_ROW_LENGTH,gl.UNPACK_SKIP_ROWS,gl.UNPACK_SKIP_PIXELS])gl.pixelStorei(k,0);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,768,h,gl.RGBA,gl.FLOAT,A.mA);gl.bindVertexArray(SH.vao);EXT.multiDrawElementsWEBGL(gl.TRIANGLES,A.cnt,0,gl.UNSIGNED_INT,A.off,0,NB);}

// ---------------------------------------------------------------- the loose pieces: kiosks, events' tents and tables, parked cars, anything set down by itself
/* the scene's own list gone through a little each frame; a piece counts once it has stood still between two looks. Out: the see-through, the leaf cut-outs, what is
   pooled or walks, the flat (a rug, a road), and what is as big as a building (the roofs' shade map has those) */
const LO={i:0,q:0,cur:[],L:[],sig:'',park:[],curP:[],cars:[],curC:[]};const _sz=new THREE.Vector3(),_bb=new THREE.Box3();
function looseMesh(o,top){const g=o.geometry,m=o.material;if(!g||!g.attributes.position||!m||Array.isArray(m)||m.transparent||m.alphaTest>0||m.depthWrite===false||o.userData.pool||o.userData.cells||o.isSkinnedMesh||o.userData.noSun)return;
  const a=g.attributes.position;if(!a.array||a.array.length<9)return;if(!g.boundingSphere)return;const s=g.boundingSphere,sc=o.matrixWorld.getMaxScaleOnAxis(),r=s.radius*sc;if(!(r>0.12&&r<24))return;
  _v.copy(s.center).applyMatrix4(o.matrixWorld);const d=Math.hypot(_v.x-camera.position.x,_v.z-camera.position.z)-r;if(d>SMK.rad+30)return;
  const e=o.matrixWorld.elements,k=e[12]*7+e[13]*13+e[14]*3+e[0]*101+e[2]*57+e[5]*31,u=o.userData;const had=u._sunK!==undefined,still=had&&Math.abs(u._sunK-k)<1e-3;u._sunK=k;if(!still){if(had)u._sunN=(u._sunN||0)+1;return;}if(u._sunN>1)return;/* (what sways or turns now and then, a mobile, a sign: seen to move twice, it is left out for good, or the map would be drawn again each time it stops) */LO.cur.push([o,sc,r]);}
function looseStep(){const ch=scene.children;let i1=Math.min(ch.length,LO.i+260),bud=500;/* (so many pieces a frame, however many a group holds: the boats and the festival hold hundreds) */for(let i=LO.i;i<i1;i++){if(bud<0){i1=i;break;}const o=ch[i];if(!o||!o.visible||o.name==='miko'||o.userData.sunOut)continue;
    if(o.isInstancedMesh){if(o.userData.park)LO.curP.push(o);else if(o.userData.car)LO.curC.push(o);continue;}
    if(o.isMesh){looseMesh(o,o);if(!o.children.length)continue;}if(o.children.length&&!o.isLight&&!o.isCamera){let n=0;const st=[...o.children];while(st.length&&n++<400){const c=st.pop();if(!c.visible||c.isInstancedMesh)continue;if(c.isMesh)looseMesh(c,o);for(const q of c.children)st.push(q);}bud-=n;}}
  LO.i=i1;if(i1<ch.length)return;LO.i=0;let sig='';for(const [o] of LO.cur)sig+=o.id+',';if(sig!==LO.sig){LO.sig=sig;ST.dirty=true;LO.q=0;}else LO.q++;LO.L=LO.cur;LO.cur=[];LO.park=LO.curP;LO.curP=[];LO.cars=LO.curC;LO.curC=[];}

// ---------------------------------------------------------------- the still map
function drawStill(sw){const t0=performance.now(),M=A.st,c=camera.position,prev=renderer.getRenderTarget();aim(M,sw,c.x,c.y-1.4,c.z,SMK.rad+SMK.step+1,9);M.x=c.x;M.z=c.z;M.y=c.y;M.sx=sw.x;M.sy=sw.y;M.sz=sw.z;
  /* the models, from their own full lists (their drawn ones hold only what is in view) */
  NB=0;let tr=0;const mk=window.__mk;if(mk)for(const K of mk.kinds){if(!K.items.length||!K.ims.length)continue;let h=K._sun;if(!h)h=K._sun=shapeOf(K,K.ims.map(i=>i.geometry),K.items[0].s,/bush_full|bush_a|bush_c|bush_d|bush_b|ground_shrub/.test(K.k)?340:SMK.tris);
    for(let i=0;i<K.items.length;i++){const p=K.items[i],dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>14400)continue;tr+=put(M,h,K.mats[i].elements);}}
  for(const im of LO.park){if(!im.visible)continue;const h=shapeOf(im.geometry,[im.geometry],1,560),a=im.instanceMatrix.array;for(let i=0;i<im.count;i++){const dx=a[i*16+12]-c.x,dz=a[i*16+14]-c.z;if(dx*dx+dz*dz<14400)tr+=put(M,h,a.subarray(i*16,i*16+16));}}
  for(const [o,sc,r] of LO.L){const h=shapeOf(o.geometry,[o.geometry],sc,r>6?4000:r>2?1200:SMK.tris);if(h.ready&&h.hy<0.12)continue;tr+=put(M,h,o.matrixWorld.elements);}
  shapeSend();begin(M);let dr=0;gl.useProgram(A.pP);gl.uniformMatrix4fv(A.uP,false,M.P.elements);
  for(const E of PL){let n=0;for(const q of E.L.values())for(const L of q.L){if(!inMap(M,L.x,L.y,L.z,L.r))continue;const d=reach(L.x,L.z,L.y0,L.y1,L.rh);if(d>M.hw)continue;const c=d<SMK.d1?L.n:d<SMK.d2?L.n1:L.n0;if(!c||n>=2047)continue;A.cnt2[n]=c;A.off2[n]=(q.o+L.o)*4;n++;tr+=c/3;}if(!n)continue;gl.bindVertexArray(E.vao);EXT.multiDrawElementsWEBGL(gl.TRIANGLES,A.cnt2,0,gl.UNSIGNED_INT,A.off2,0,n);dr++;}
  if(NB){putDraw(M);dr++;}end(prev);SUNM.wS.copy(M.W);ST.has=true;ST.refresh++;ST.tris=Math.round(tr);ST.draws=dr;ST.nb=NB;ST.ms=performance.now()-t0;}

// ---------------------------------------------------------------- the moving map
const BL=[];
function drawMoving(sw){const t0=performance.now(),M=A.mv,c=camera.position,prev=renderer.getRenderTarget();BL.length=0;const R=SMK.mrad+4,ln=1/Math.max(Math.hypot(sw.x,sw.z),1e-4);
  for(const b of SHOWN){if(!b.h||b.px===undefined)continue;const dx=b.px-c.x,dz=b.pz-c.z,d=dx*dx+dz*dz;if(d<R*R)BL.push(d,b);}
  let L=BL;if(BL.length>A.fc*2){const o=[];for(let i=0;i<BL.length;i+=2)o.push([BL[i],BL[i+1]]);o.sort((a,b)=>a[0]-b[0]);L=[];for(let i=0;i<A.fc;i++)L.push(o[i][0],o[i][1]);}
  const n=flatShade(L,L.length/2,A.fs,sw.x*ln,sw.z*ln),T=n?SUNM.atlas:null;
  aim(M,sw,c.x,c.y-1.4,c.z,R,5);NB=0;let tr=0;
  for(const im of [...LO.cars,CAL.car,CAL.wheel,STROLLER.m]){if(!im||!im.visible||!im.count)continue;const h=shapeOf(im.geometry,[im.geometry],1,560),a=im.instanceMatrix.array;for(let i=0;i<im.count;i++){const dx=a[i*16+12]-c.x,dz=a[i*16+14]-c.z;if(dx*dx+dz*dz<R*R)tr+=put(M,h,a.subarray(i*16,i*16+16));}}
  let dr=0;if(!NB&&!n){ST.mv=true;ST.ppl=ST.mtris=ST.mdraws=0;ST.mms=performance.now()-t0;return;}/* (nobody near: no picture to clear, and the shade doesn't look at the old one, reallight.js) */
  shapeSend();begin(M);if(NB){putDraw(M);dr++;}
  if(n&&T){const g0=renderer.properties.get(T[0]).__webglTexture,g1=renderer.properties.get(T[1]).__webglTexture;if(g0&&g1){gl.useProgram(A.pF);gl.uniformMatrix4fv(A.uF,false,M.P.elements);gl.uniform3f(A.uFS,sw.x,sw.y,sw.z);gl.uniform1i(A.uF0,0);gl.uniform1i(A.uF1,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,g1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,g0);
      gl.polygonOffset(0,0);gl.bindVertexArray(A.fV);gl.bindBuffer(gl.ARRAY_BUFFER,A.fB);gl.bufferData(gl.ARRAY_BUFFER,A.fb,gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,12,n);tr+=n*4;dr++;}}
  end(prev);SUNM.wM.copy(M.W);ST.mv=true;ST.ppl=n;ST.mtris=Math.round(tr);ST.mdraws=dr;ST.mms=performance.now()-t0;}

// ---------------------------------------------------------------- each frame (reallight.js pre): sw toward the sun, odd: not Miko's turn. Out: how much of it shows, 0 to 1
let F=0,last=-99,tl=0,kT=0,pt=0;
export function sunStep(sw,odd){if(!ST.ok)return 0;if(!A){make();if(!ST.ok)return 0;A.cnt2=new Int32Array(2048);A.off2=new Int32Array(2048);}
  const now=performance.now(),dt=Math.min(0.1,(now-pt)/1000);pt=now;F++;const M=A.st,c=camera.position;let done=false;
  try{
    if(!ST.has||Math.abs(c.x-M.x)+Math.abs(c.z-M.z)>40)ST.lists=ST.idle=false;
    chunkStep(c.x,c.z);if(SH.Q.length)shapeStep();if(LO.q<3||F%4===0)looseStep();/* (three times round with nothing new: a look every fourth frame will do) */
    /* a new one? the camera gone too far, the sun turned, or something new standing there; never two close together */
    let want=!ST.has;if(ST.has){const mv=Math.hypot(c.x-M.x,c.z-M.z,(c.y-M.y)*0.5),da=Math.acos(Math.min(1,sw.x*M.sx+sw.y*M.sy+sw.z*M.sz))/D2R,lim=Math.min(0.25,Math.max(0.1,sw.y*0.33));
      if(mv>40){ST.k=0;want=true;}else want=mv>SMK.step||da>lim||(ST.dirty&&now-tl>(ST.idle?700:1500));}
    if(want&&(!ST.has||now-tl>SMK.gap&&F-last>3)){ST.dirty=false;drawStill(sw);last=F;tl=now;done=true;}
    if((odd&&!done)||!ST.mv)drawMoving(sw);
  }catch(e){ST.ok=false;ST.err=String(e&&e.stack||e);console.warn('[sun map] off:',ST.err);try{renderer.resetState();}catch(_){}return 0;}
  kT=ST.has&&(ST.lists||ST.k>0.5)?1:0;ST.k+=Math.max(-dt*2,Math.min(dt*1.4,kT-ST.k));SUNM.px=[1/M.n,1/M.n,1/A.mv.n,1/A.mv.n];return ST.k;}
export function sunStop(){if(ST.k>0){ST.k=0;}ST.mv=false;ST.has=false;}
try{window.__mikoSun={ST,SMK,PL,SH,LO,get A(){return A;}};}catch(e){}
