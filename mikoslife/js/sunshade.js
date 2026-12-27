// ============================================================================
//  THE BUILDINGS' SHADE, THE STREET'S SKY AND THE CONTACT SHADOWS (2026-12-22, light and finish)
//  Before this the sun lit every face turned to it, a wall across the street or not, so a narrow street at five was as bright as a square.
//  - THE TOPS: every building's outline (world.js SHADE_TOPS) drawn from above as its roof's height, 320 m round a point ahead of the view.
//  - THE SHADE MAP, from the tops: r how high the shade reaches over that spot (the roofs between it and the sun), g how much of the sky the
//    spot sees between the roofs, b how high those roofs stand over it, a the ground there. Nothing on the graphics card stalls: it is worked
//    out a strip a frame, when the view has walked on or the sun has moved, and handed over whole. Fades in where it changes.
//  - THE CONTACT SHADOW: a half-size pass over the picture's own depth: under the cars, at a wall's foot, in a door's reveal, under a cornice.
//  The compositor (core.js natL) lays all three on, in the looks that keep the town's own light. Not on the low tier. S.noNat or S.noShade: off.
// ============================================================================
import {THREE,S,Q,renderer,camera,NATU,NATL,VIBE,compMat} from './core.js';
import './naturelight.js';/* (its own work before the frame first) */
import {TOD} from './daytime.js';
import {SHADE_TOPS,terrainAt,heightAt,X0,X1,Z0,Z1} from './world.js';

const SIZE=320,HALF=SIZE/2,RES=Q.gfx==='balanced'?896:1280,STRIPS=8,DBL=10,LOW=-24;
const half={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false};
const topRT=new THREE.WebGLRenderTarget(RES,RES,{...half,format:THREE.RedFormat,samples:4});
const dRT=[0,1].map(()=>new THREE.WebGLRenderTarget(RES,RES,{...half,format:THREE.RedFormat}));
const shRT=[0,1].map(()=>new THREE.WebGLRenderTarget(RES,RES,half));
const G={mesh:null,gnd:null,ready:false,busy:false},M={cur:0,k:-1,cx:1e9,cz:1e9,sx:0,sz:0,sy:1,job:null,draws:0,has:false};

/* the outlines cut into triangles, a few milliseconds at a time once the game is running (never part of the load) */
function build(){if(G.busy)return;G.busy=true;const P=[],H0=[];let i=0;const T=SHADE_TOPS;
  const step=()=>{const t0=performance.now();for(;i<T.length&&performance.now()-t0<4;i++){const [p,top]=T[i];if(!p||p.length<3||!(top>-50))continue;
      const c=p.map(q=>new THREE.Vector2(q[0],q[1]));if(c.length>3&&c[0].distanceToSquared(c[c.length-1])<1e-4)c.pop();let f;try{f=THREE.ShapeUtils.triangulateShape(c,[]);}catch(e){continue;}
      /* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") the buildings drawn by the city's own model (the restaurant row on Place Jacques-Cartier among them) come with an outline 4 m high, a stand-in, so
         they threw next to no shade and what stood out over their walls, a cornice, seemed to throw it by itself. Their real roof is read from the model's own height grid, the middle one of a
         few spots in the outline. h0 the old height: uN 0 (S.noSunMap, and every look but Human vision) draws that, and so does the night: this shade then is the moon's, counted as strong
         as the sun's, and full roofs put the lamp-lit streets out. It goes from one to the other as the sun sinks from six degrees to two */
      let up=top;{const L=[],st=Math.max(1,Math.floor(f.length/9));for(let j=0;j<f.length;j+=st){const [a,b,d]=f[j],h=heightAt((c[a].x+c[b].x+c[d].x)/3,(c[a].y+c[b].y+c[d].y)/3,9999);if(Number.isFinite(h))L.push(h);}L.sort((a,b)=>a-b);if(L.length){const m=L[L.length>>1];if(m>top+2&&m<top+120)up=m;}}if(up>top)G.up=(G.up||0)+1;
      for(const t of f)for(const k of t){P.push(c[k].x,c[k].y,up);H0.push(top);}}
    if(i<T.length)return void setTimeout(step,16);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('h0',new THREE.BufferAttribute(new Float32Array(H0),1));
    const m=new THREE.ShaderMaterial({uniforms:{uB:{value:new THREE.Vector4()},uN:{value:1}},side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
      vertexShader:'uniform vec4 uB;uniform float uN;attribute float h0;varying float vH;void main(){vH=mix(h0,position.z,uN);gl_Position=vec4((position.xy-uB.xy)*uB.z*2.0-1.0,0.0,1.0);}',fragmentShader:'varying float vH;void main(){gl_FragColor=vec4(vH,0.0,0.0,1.0);}'});
    G.mesh=new THREE.Mesh(g,m);G.mesh.frustumCulled=false;tScene.add(G.mesh);
    /* the ground, 16 m a texel */
    const ST=16,W=Math.ceil((X1-X0)/ST),H=Math.ceil((Z1-Z0)/ST),A=new Float32Array(W*H);for(let j=0;j<H;j++)for(let k=0;k<W;k++){const h=terrainAt(X0+(k+0.5)*ST,Z0+(j+0.5)*ST);A[j*W+k]=Number.isFinite(h)?h:4;}
    const hf=new Uint16Array(A.length);for(let k=0;k<A.length;k++)hf[k]=THREE.DataUtils.toHalfFloat(A[k]);
    const t=new THREE.DataTexture(hf,W,H,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;G.gnd=t;shMat.uniforms.tG.value=t;shMat.uniforms.gB.value.set(X0,Z0,1/(W*ST),1/(H*ST));G.ready=true;};
  step();}
const tScene=new THREE.Scene(),qScene=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);tScene.matrixWorldAutoUpdate=qScene.matrixWorldAutoUpdate=false;
const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));tri.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
const VQ='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
/* the shade, by doubling: each pass takes the higher of what a spot has and what the spot 0.3, 0.6, 1.2 ... 155 m toward the sun has, brought down along the
   sun's ray; ten passes look 300 m out with nothing stepped over, where a march of 60 reads left the shade's edge in scallops */
const dbMat=new THREE.ShaderMaterial({uniforms:{t:{value:null},o:{value:new THREE.Vector2()},dn:{value:0},k0:{value:0}},vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D t;uniform vec2 o;uniform float dn,k0;varying vec2 vUv;float at(vec2 u){return u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0?${LOW.toFixed(1)}:texture2D(t,u).r;}
  void main(){float b=at(vUv+o)-dn;gl_FragColor=vec4(k0>0.5?b:max(texture2D(t,vUv).r,b),0.0,0.0,1.0);}`});
/* then the finished map: that shade, and eight ways round, how high the roofs stand against the sky (kept from the last map when only the sun has moved) */
const shMat=new THREE.ShaderMaterial({uniforms:{tT:{value:topRT.texture},tS:{value:null},tK:{value:null},keep:{value:0},tG:{value:null},gB:{value:new THREE.Vector4()},uB:{value:new THREE.Vector4()}},vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D tT,tS,tK,tG;uniform vec4 gB,uB;uniform float keep;varying vec2 vUv;
  float top(vec2 u){return u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0?${LOW.toFixed(1)}:texture2D(tT,u).r;}
  void main(){float s=texture2D(tS,vUv).r;if(keep>0.5){gl_FragColor=vec4(s,texture2D(tK,vUv).gba);return;}
    vec2 wp=uB.xy+vUv/uB.z;float g=texture2D(tG,(wp-gB.xy)*gB.zw).r,v=0.0,hm=0.0;
    for(int k=0;k<8;k++){float a=float(k)*0.7854+0.39,t=1.5;vec2 d=vec2(cos(a),sin(a))*uB.z;float mt=0.0;for(int i=0;i<7;i++){float h=top(vUv+d*t)-g;mt=max(mt,h/t);hm=max(hm,t<30.0?h:0.0);t*=1.75;}v+=1.0-mt/sqrt(1.0+mt*mt);}
    gl_FragColor=vec4(s,v*0.125,hm,g);}`});
const quad=new THREE.Mesh(tri,shMat);quad.frustumCulled=false;qScene.add(quad);
const _cc=new THREE.Color(),_f=new THREE.Vector3();
function keep(fn){const prev=renderer.getRenderTarget(),ca=renderer.getClearAlpha(),ac=renderer.autoClear;renderer.getClearColor(_cc);renderer.autoClear=false;try{fn();}finally{renderer.autoClear=ac;renderer.setClearColor(_cc,ca);renderer.setRenderTarget(prev);}}
function start(cx,cz,l){const x0=cx-HALF,z0=cz-HALF,same=M.has&&cx===M.cx&&cz===M.cz&&!G.re,hl=Math.hypot(l.x,l.z)||1e-3;M.job={x0,z0,k:0,cx,cz,sx:l.x,sy:l.y,sz:l.z,dx:l.x/hl/SIZE,dz:l.z/hl/SIZE,tan:l.y>0?l.y/hl:0,up:l.y>0,same};
  G.re=false;if(same)return;G.mesh.material.uniforms.uB.value.set(x0,z0,1/SIZE,0);shMat.uniforms.uB.value.set(x0,z0,1/SIZE,0);
  keep(()=>{renderer.setRenderTarget(topRT);renderer.setClearColor(_low.setRGB(LOW,0,0),1);renderer.clear(true,false,false);renderer.render(tScene,cam);});}
const _low=new THREE.Color();
/* one small step of the work: a doubling, or a strip of the finished map */
function step(){const J=M.job;keep(()=>{
  if(J.k<DBL){const u=dbMat.uniforms,d=J.k?0.3*Math.pow(2,J.k-1):1.2;u.t.value=J.k?dRT[(J.k+1)&1].texture:topRT.texture;u.o.value.set(J.dx*d,J.dz*d);u.dn.value=d*J.tan+(J.k?0:0.3);u.k0.value=J.k?0:1;quad.material=dbMat;renderer.setRenderTarget(dRT[J.k&1]);renderer.render(qScene,cam);J.k++;return;}
  const rt=shRT[1-M.cur],h=RES/STRIPS,n=J.k-DBL;quad.material=shMat;const u=shMat.uniforms;u.tS.value=dRT[(DBL-1)&1].texture;u.tK.value=shRT[M.cur].texture;u.keep.value=J.same?1:0;
  if(!J.same){rt.scissorTest=true;rt.scissor.set(0,n*h,RES,h);}renderer.setRenderTarget(rt);renderer.render(qScene,cam);rt.scissorTest=false;J.k=J.same?DBL+STRIPS:J.k+1;});
  if(J.k>=DBL+STRIPS){M.cur=1-M.cur;M.cx=J.cx;M.cz=J.cz;M.sx=J.sx;M.sy=J.sy;M.sz=J.sz;M.job=null;M.has=true;M.draws++;NATU.tShd.value=shRT[M.cur].texture;NATU.shdB.value.set(J.x0,J.z0,1/SIZE,1);}}
/* before each frame: the map follows the view and the sun */
const pre0=NATL.pre;
function pre(){if(pre0)pre0();const N=NATU,want=!S.noNat&&!S.noShade&&(!S.indoor||S.vibeOut)&&!VIBE.curve&&N.natK.value.x>0.001&&!Q.low;
  if(!want||camera.position.y>260){N.aoK.value.set(0,0,0,0);return;}
  const kk=Math.min(1,0.4+0.6*N.natK.value.x);/* (the two-ink prints take less of it: they draw their own shade) */N.aoK.value.x+=(kk-N.aoK.value.x)*0.1;
  if(!G.ready){if(document.body.classList.contains('playing')||S.fly)build();return;}
  {const nw=compMat.uniforms.mode.value===38&&!S.noReal&&!S.noSunMap?Math.round(12*Math.min(1,Math.max(0,(TOD.sun.y-0.035)/0.07)))/12:0,uN=G.mesh.material.uniforms.uN,d=Math.abs(uN.value-nw);if(d>0&&(d>0.2||!M.job)){uN.value=nw;if(d>0.2){M.job=null;M.cx=M.cz=1e9;}else G.re=true;}}/* (the roofs' heights changed over: the whole map again, at once, or, at dusk, a step at a time like any other) */
  const l=compMat.uniforms.sunW.value,up=l.y,day=N.natC.value.w;camera.getWorldDirection(_f);_f.y=0;if(_f.lengthSq()<1e-6)_f.set(0,0,-1);_f.normalize();
  const cx=Math.round((camera.position.x+_f.x*70)/8)*8,cz=Math.round((camera.position.z+_f.z*70)/8)*8;
  const far=Math.hypot(cx-M.cx,cz-M.cz),turn=day>0.004?Math.abs(l.x-M.sx)+Math.abs(l.y-M.sy)+Math.abs(l.z-M.sz):0;
  if(!M.job&&(far>24||turn>0.006||G.re)){if(far>24)start(cx,cz,l);else start(M.cx,M.cz,l);}
  if(M.job){let n=!M.has||far>120?DBL+STRIPS:1;while(n-->0&&M.job)step();}/* (a jump across town: the whole map at once, under the cut) */
  const inn=M.has&&far<130?1:0;N.aoK.value.y+=((inn&&up>0?kk:0)-N.aoK.value.y)*(inn?0.2:1);N.aoK.value.z+=(inn*kk-N.aoK.value.z)*(inn?0.2:1);
  /* the eye: from a street in the shade everything is let up a little, out in the sun not */
  const now=performance.now();if(now>E.t){E.t=now+250;E.to=lit(camera.position)?0:1;}E.v+=(E.to-E.v)*0.025;N.aoK.value.w=E.v*day*kk;}
const E={t:0,to:0,v:0};
/* is there sun where the lens is? the same ray, on the outlines' own grid (world.js flyTopAt) */
let topAt=null;import('./world.js').then(W=>{topAt=W.flyTopAt;});
function lit(p){if(!topAt)return true;const l=compMat.uniforms.sunW.value,h=Math.hypot(l.x,l.z);if(l.y<=0||h<1e-4)return l.y>0;for(let t=1.5;t<140;t+=2+t*0.06){const x=p.x+l.x/h*t,z=p.z+l.z/h*t;if((G.mesh&&G.mesh.material.uniforms.uN.value>0.5?Math.max(topAt(x,z),heightAt(x,z,9999)):topAt(x,z))>p.y-0.5+t*l.y/h)return false;}return true;}/* (2026-12-24: the same real roofs) */
if(!Q.low)NATL.pre=pre;
export const shadeDebug={M,G,E,topRT,shRT};
try{window.__mikoShade=shadeDebug;}catch(e){}
