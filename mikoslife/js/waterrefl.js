// ============================================================================
//  MIKO: the water's mirror and the water's shader (2026-12-21, the owner: "perfect the nature vibe")
//  PLANAR REFLECTION: the basins, the canal, the pond and the near river hold the town upside down. A small mirrored view (a quarter of
//  the picture each way, redrawn every other frame) of the big things only: the buildings, the trees, the sky, the lamps and the signs
//  (no people, no small props), seen from a camera under the nearest water plane in view and cut at the water by an oblique near plane.
//  The water reads it through its ripples, with fresnel. Off on the low tier, in the curved worlds and indoors; S.noRefl turns it off.
//  FLOW: the water's ripples and its foam scroll along the banks' flow map (banks.js) in two phases that cross-fade.
//  The mirror pass runs from the town's own scene pass (renderer.render wrapped here, as core.js wraps it for its pools), right before
//  it, and so does the one frame hook the banks tick from (onFrame).
//  REAL WATER (2026-12-23, Step 2 realism, the owner: "Water and air: reflections, waterline foam, light haze over the river"): in Human
//  vision only (compositor mode 38) the water stops reading as asphalt. Its colour is the sky's: a deep green-grey body seen straight down,
//  the sky itself at a slant (Schlick's fresnel for water, no boost), worked out with the sky dome's own sums and uniforms (main.js daySky:
//  the hour's blue, the golden and the blue hour, the clouds), so the far river where no mirror reaches holds the same sky as the dome.
//  The mirror goes over that sky (cleared black and see-through, so its colours come premultiplied and the sky shows between), a little
//  streaked down the screen as rippled water draws it. The sun's glint, small wind ripples (calmer in the basins than on the open river),
//  a darker body where a quay wall shades it, a thin foam line that comes and goes at every wall, hull and the beach's wall (banks.js
//  shore field, half-metre texels round the camera), and a pale haze over the open river with distance. S.noWaterReal (or S.noReal) brings
//  back the water as it was; the other looks never see it. Low tier: the sky, fresnel and haze only.
//  THE RIVER'S OWN COLOUR (2026-12-24, Step 2 nature, the owner: "perfect the nature vibe", "keep the upgraded progress but make it even
//  better"): near water was a near black navy and far water a flat grey, two surfaces with a split between them. Now one: a green to
//  grey-green body that sends back a few hundredths of the light that falls in it [Check: the river's exact tone], brighter where a wave's
//  face leans to the sun; big slow waves (10 to 70 m) that go on to the far bank, and the wind's patches, smooth here, ruffled there; and
//  far off, where a pixel holds many waves, the light of all of them (rough water's mean fresnel, the sky read a little higher up), not a
//  flat mirror of the pale rim. Past 140 m the small ripples, the foam and the shore are not read at all. S.noNature56: the water as it was.
// ============================================================================
import {THREE,S,VIBE,Q,scene,camera,renderer,sceneDepth,view,uTime,uWind,FACM,compMat,RLU} from './core.js';

/* the water's shared uniforms: the flow map (banks.js fills it), the ripple texture, the mirror */
export const WU={
  tFlow:{value:null},uFlowR:{value:new THREE.Vector4(0,0,1,1)},uFlowOn:{value:0},
  tWN:{value:null},uWfx:{value:1},uWfxT:{value:new THREE.Vector4(0.6,0.6,1,0)},/* (ripple height, foam, ripple size: tuned at the Bassin Bonsecours, 0.6 0.6 1) *//* (0: the water as it was before, for a before/after look) */
  tRefl:{value:null},uReflVP:{value:new THREE.Matrix4()},uRefl:{value:new THREE.Vector4(0,-1e9,1.8,0.55)},/* x on, y the plane's height, z strength, w how far the ripples bend it (m) */
  uSkyR:{value:new THREE.Color(0.05,0.06,0.09)},uHorR:{value:new THREE.Color(0.08,0.09,0.11)},/* (the sky's colour where no mirror is: the fog's, by height) */
  /* (2026-12-23, Step 2 realism, the owner: "Water and air: reflections, waterline foam, light haze over the river") real water: on (1) in
     Human vision; the sky dome's sun, hour and clear weather and the fog's colour copied each frame; the sun's light; the body's tint; the
     shore field (banks.js); x fine ripples, y foam, z haze, w glint (0 drops each, the low tier keeps none of the fine ripples) */
  uWR:{value:0},uSunT:{value:new THREE.Vector3(0,1,0)},uTod:{value:new THREE.Vector4(1,0,0,0)},uClr:{value:1},uFogC:{value:new THREE.Color(0.6,0.7,0.9)},
  uSunC:{value:new THREE.Color(1,1,1)},uWTint:{value:new THREE.Color(0.016,0.036,0.038)},uWind,
  uN56:{value:1},uW56:{value:new THREE.Vector4(0.125,0.2,1,0.35)},uWB:{value:new THREE.Color(0.084,0.104,0.074)},/* (2026-12-24, Step 2 nature: on; the big waves' steepness, the far roughness, the wind's patches, how much of the haze stays; the body's tint [Check]) */
  tShore:{value:null},uShoreR:{value:new THREE.Vector4(0,0,1,1)},uShoreOn:{value:0},uWRp:{value:new THREE.Vector4(1,1,1,1)}
};
/* the world's grid lookups, handed in by world.js buildWater (no import back: world.js imports this file) */
const W={maskAt:null,waterYAt:null,WATER:3};
export function initWaterFX(ctx){Object.assign(W,ctx);if(!WU.tWN.value)WU.tWN.value=rippleTex();}

/* the ripples: one tileable 256 px texture. rg: the slope of a sum of waves with whole-number wave vectors (so it tiles), each a little
   smaller and shorter; b: a smooth noise (the two phases' offset, so the cross-fade never pulses all at once); a: a foam pattern */
function rippleTex(){const N=256,d=new Uint8Array(N*N*4);let s=20261221;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  const WV=[];for(let i=0;i<34;i++){const k=3+Math.floor(Math.pow(rnd(),1.6)*22),a=rnd()*Math.PI*2;let kx=Math.round(Math.cos(a)*k),ky=Math.round(Math.sin(a)*k);if(!kx&&!ky)kx=3;const m=Math.hypot(kx,ky);WV.push([kx,ky,Math.pow(m,-1.25),rnd()*Math.PI*2]);}
  const vn=(x,y,P)=>{const h=(i,j)=>{i=((i%P)+P)%P;j=((j%P)+P)%P;let q=(i*374761393+j*668265263)>>>0;q=(q^(q>>>13))*1274126177>>>0;return ((q^(q>>>16))>>>0)/4294967296;};
    const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);return (h(i,j)*(1-ux)+h(i+1,j)*ux)*(1-uy)+(h(i,j+1)*(1-ux)+h(i+1,j+1)*ux)*uy;};
  const sx=new Float32Array(N*N),sy=new Float32Array(N*N);let mx=0;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N;let gx=0,gy=0;for(const [kx,ky,a,p] of WV){const c=Math.cos(2*Math.PI*(kx*u+ky*v)+p)*a;gx+=c*kx;gy+=c*ky;}const o=y*N+x;sx[o]=gx;sy[o]=gy;mx=Math.max(mx,Math.abs(gx),Math.abs(gy));}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=y*N+x,u=x/N,v=y/N;
    const ph=vn(u*4,v*4,4)*0.6+vn(u*8,v*8,8)*0.4;
    const fo=vn(u*16,v*16,16)*0.5+vn(u*32,v*32,32)*0.3+vn(u*64,v*64,64)*0.2,ridge=1-Math.abs(fo*2-1);/* (the foam lies in thin crinkled lines: a ridged noise) */
    d[o*4]=Math.round(127.5+127*sx[o]/mx);d[o*4+1]=Math.round(127.5+127*sy[o]/mx);d[o*4+2]=Math.round(ph*255);d[o*4+3]=Math.round(Math.pow(ridge,3)*255);}
  const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat,THREE.UnsignedByteType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}

/* the shader: added to the water's Phong material (world.js buildWater: the river and every level of its own), after whatever compile
   hook it had (the aurora's glint). Its normal comes from the flow-carried ripples, its foam lines the banks, and the mirror (or the sky's
   colour where there is none) goes over it by fresnel, the lamps' and the sun's own highlights kept on top */
const SHADED=new WeakSet();
/* (2026-12-23, Step 2 realism, the owner: "Water and air: reflections, waterline foam, light haze over the river") the sky the real water
   holds: the dome's own day sky (main.js daySky, the same sums on the same uniforms) less the sun's disc (the glint is its reflection):
   the hour's blue, paler at the rim, the golden and the blue hour, the clouds lit to match; by night, and for a look's own sky, the fog's
   colours as the water had before. No sampler: the far river, where no mirror reaches, is right at every hour (the time comes in as tm: uTime is declared further down) */
const WSKY=`uniform float uWR,uClr,uShoreOn,uN56;uniform vec3 uSunT,uFogC,uSunC,uWTint,uWB;uniform vec4 uTod,uWind,uShoreR,uWRp,uW56;uniform sampler2D tShore;
float wBody=1.0,wMark=0.0;/* (2026-12-23, Step 2 realism, the owner: "Water and air: reflections, waterline foam, light haze over the river": the body's share of the light, for the compositor's shade: core.js bldL) */
float wh2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(wh2(i),wh2(i+vec2(1,0)),f.x),mix(wh2(i+vec2(0,1)),wh2(i+vec2(1,1)),f.x),f.y);}
vec3 wSky(vec3 d,float tm){float h=max(d.y,0.0);vec3 nt=mix(uHorR,uSkyR,smoothstep(0.0,0.45,h));if(uTod.x<0.002||uTod.w>0.998)return nt;
  vec3 sd=uSunT;float sun=max(dot(d,sd),0.0),az=dot(normalize(vec3(d.x,0.0,d.z)+1e-5),normalize(vec3(sd.x,0.0,sd.z)+1e-5))*0.5+0.5;
  vec3 c=mix(vec3(0.66,0.78,0.9),vec3(0.2,0.4,0.76),smoothstep(0.0,0.5,h));
  vec3 g=mix(mix(vec3(1.0,0.64,0.46)*0.9,vec3(1.0,0.76,0.4),az),mix(vec3(0.86,0.6,0.66),vec3(1.0,0.68,0.5),az),smoothstep(0.03,0.2,h));g=mix(g,mix(vec3(0.42,0.48,0.74),vec3(0.56,0.56,0.74),az),smoothstep(0.18,0.75,h));c=mix(c,g,uTod.y);
  vec3 b=mix(vec3(0.3,0.36,0.6),vec3(0.05,0.08,0.22),smoothstep(0.0,0.6,h))+vec3(0.32,0.2,0.26)*exp(-h*h/0.008)*az;c=mix(c,b,uTod.z);
  float up=smoothstep(-0.05,0.02,sd.y);c+=vec3(1.0,0.86,0.62)*(pow(sun,64.0)*0.5+pow(sun,6.0)*0.14*(1.0+uTod.y))*up+vec3(1.0,0.7,0.36)*pow(sun,2.5)*0.22*uTod.y;
  if(uWRp.x>0.0){/* (the clouds: not on the low tier, the sky's plain colours there) */vec2 cp=d.xz/(h+0.22)*1.6+vec2(tm*0.006,0.0);float n=wn2(cp)*0.55+wn2(cp*2.3)*0.3+wn2(cp*5.3)*0.15;
  float cl=smoothstep(mix(0.4,0.62,uClr),mix(0.75,0.9,uClr),n)*smoothstep(0.03,0.22,h);
  vec3 cc=mix(vec3(0.96,0.97,0.99),mix(vec3(1.0,0.7,0.52),vec3(0.36,0.32,0.5),uTod.z/(uTod.y+uTod.z+1e-3)),clamp(uTod.y+uTod.z,0.0,1.0))*(1.0+pow(sun,8.0)*0.4);
  c=mix(c,cc*mix(0.62,1.0,uClr),cl*0.85);}c=mix(c,vec3(0.58,0.62,0.68)*mix(0.5,1.0,1.0-uTod.z),(1.0-uClr)*0.65);
  c=mix(uFogC,c,smoothstep(-0.03,0.12,h));return mix(mix(nt,c,uTod.x),nt,uTod.w);}
`;
export function waterShade(m){if(SHADED.has(m))return m;SHADED.add(m);const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{if(prev&&prev!==THREE.Material.prototype.onBeforeCompile)prev.call(m,sh,r);Object.assign(sh.uniforms,WU);if(!/uniform float uTime/.test(sh.fragmentShader)){sh.uniforms.uTime=uTime;sh.fragmentShader='uniform float uTime;\n'+sh.fragmentShader;}
    sh.vertexShader='varying vec3 vWp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader='uniform sampler2D tFlow,tWN,tRefl;uniform vec4 uFlowR,uRefl;uniform float uFlowOn,uWfx;uniform vec4 uWfxT;uniform mat4 uReflVP;uniform vec3 uSkyR,uHorR;varying vec3 vWp;\n'+WSKY+sh.fragmentShader
      .replace('#include <normal_fragment_maps>',`
  vec3 wfxN=vec3(0.0,1.0,0.0);float wfxF=0.0,wfxD=60.0,wfxO=1.0,wfxS=0.0,wfxG=0.0,wfxW=0.0;
  if(uWfx<0.5){
  #include <normal_fragment_maps>
  }else{vec2 xz=vWp.xz/uWfxT.z,fu=(vWp.xz-uFlowR.xy)/uFlowR.zw;vec4 fl=vec4(0.66,0.05,0.0,1.0);/* (off the map: the river, downstream) */
    if(uFlowOn>0.5&&fu.x>0.0&&fu.y>0.0&&fu.x<1.0&&fu.y<1.0)fl=texture2D(tFlow,fu);
    vec2 fv=fl.rg*2.0-1.0;float bank=fl.b,dc=length(vWp-cameraPosition);wfxO=fl.a;
    float T=uTime*0.055+texture2D(tWN,xz*0.019).b*1.7,p0=fract(T),p1=fract(T+0.5),w0=1.0-abs(p0*2.0-1.0);/* two phases, half a cycle apart, each fading out as it wraps */
    vec2 d0=fv*(p0-0.5)*7.0,d1=fv*(p1-0.5)*7.0;
    vec2 s0=(texture2D(tWN,(xz-d0)*0.071).rg*2.0-1.0)+(texture2D(tWN,(xz-d0)*0.23+vec2(0.37,0.11)).rg*2.0-1.0)*0.55;
    vec2 s1=(texture2D(tWN,(xz-d1)*0.071+vec2(0.5,0.21)).rg*2.0-1.0)+(texture2D(tWN,(xz-d1)*0.23+vec2(0.73,0.59)).rg*2.0-1.0)*0.55;
    vec2 sl=mix(s1,s0,w0)+(texture2D(tWN,xz*0.013+vec2(uTime*0.0035,-uTime*0.0027)).rg*2.0-1.0)*0.7;/* (and a wide slow swell the flow doesn't carry) */
    float amp=uWfxT.x*(0.07+0.13*min(length(fv)*1.6,1.0))*mix(1.0,0.4,smoothstep(40.0,500.0,dc));
    if(uWR>0.5){/* (2026-12-23, Step 2 realism) real water: the flow's ripples a little stiller in a basin (fl.a: how far from any bank),
        and over them the wind's small ones (1.9 m and 0.6 m), carried down the wind, fading out where they'd shimmer */
      float calm=mix(0.5,1.0,smoothstep(0.06,0.5,wfxO));vec2 rs=sl*amp*mix(0.75,1.0,calm);
      bool fr=true;
      if(uN56>0.5){/* (2026-12-24, Step 2 nature) the big waves, two long trains crossing at their own slow pace, out on the open water only (op) and
          as steep far off as near; the wind's patches (wfxW, drawn out along the wind) ruffle the water or leave it smooth; wfxG: how rough the
          water is within the pixel, more with distance, as its small waves go under a pixel */
        float op=smoothstep(0.12,0.75,wfxO);vec2 wd=normalize(uWind.xy+vec2(1e-4,0.0)),wq=vec2(dot(vWp.xz,wd),dot(vWp.xz,vec2(-wd.y,wd.x)));
        if(uWRp.x>0.0){/* (not on the low tier: three reads saved) */
        wfxW=(texture2D(tWN,vec2(wq.x*0.0011-uTime*0.0016,wq.y*0.0042)).b-0.45)*2.2*uW56.z;
        vec2 b1=texture2D(tWN,vWp.xz*0.0062-wd*(uTime*0.0052)).rg*2.0-1.0,b2=texture2D(tWN,vec2(vWp.z,-vWp.x)*0.0171+wd.yx*(uTime*0.0104)+vec2(0.23,0.61)).rg*2.0-1.0;b2=vec2(-b2.y,b2.x);
        rs=rs*mix(1.0,clamp(0.9+wfxW*0.7,0.3,1.7),op)+(b1+b2*0.75)*uW56.x*op;}
        wfxG=mix(0.012,uW56.y*clamp(1.0+wfxW*0.55,0.45,1.5),op*0.8+0.2*smoothstep(80.0,400.0,dc))*smoothstep(20.0,240.0,dc);fr=dc<140.0;}
      if(fr&&uWRp.x>0.0){vec2 wd=normalize(uWind.xy+vec2(1e-4,0.0));float ws=clamp(uWind.z,0.0,1.5);
        vec2 r1=texture2D(tWN,vWp.xz*0.53-wd*(uTime*0.23)).rg*2.0-1.0,r2=texture2D(tWN,vWp.xz*1.61+vec2(0.31,0.67)-wd*(uTime*0.41)+vec2(-wd.y,wd.x)*(uTime*0.05)).rg*2.0-1.0;
        rs+=(r1*0.65+r2*0.35)*uWRp.x*(0.025+0.035*ws)*calm*(1.0-smoothstep(20.0,130.0,dc))*(1.0+clamp(wfxW,-0.7,0.7));}
      wfxN=normalize(vec3(-rs.x,1.0,-rs.y));
      vec2 su=(vWp.xz-uShoreR.xy)/uShoreR.zw;/* metres from the edge (banks.js shore field), or the flow map's 4 m guess off it */
      if(fr&&uShoreOn>0.5&&su.x>0.01&&su.y>0.01&&su.x<0.99&&su.y<0.99){wfxD=texture2D(tShore,su).r*12.0-2.0;wfxS=1.0;}else wfxD=0.5+9.0*(1.0-bank);}
    else wfxN=normalize(vec3(-sl.x*amp,1.0,-sl.y*amp));
    normal=normalize((viewMatrix*vec4(wfxN,0.0)).xyz);
    float f0=0.0,f1=0.0,fb=bank*bank;bool nr=uN56<0.5||uWR<0.5||dc<140.0;if(nr){f0=texture2D(tWN,(xz-d0)*0.16).a;f1=texture2D(tWN,(xz-d1)*0.16+vec2(0.41,0.77)).a;}
    if(uWR>0.5&&!nr){diffuseColor.rgb=uWB*(1.0+dot(wfxN.xz,normalize(uSunT.xz+1e-4))*1.6);}/* (far off: the body alone) */
    else if(uWR>0.5){/* the foam: a thin line at the wall, washing in and out (never all along it at once), and streaks the current draws off it;
        the body a deep green-grey, darker in a quay's shade. Off the shore field (far off, the low tier) the streaks only: a 4 m texel is no line.
        The current makes the foam: a still basin only laps a faint broken line, the river against a pier churns a little */
      float pat=mix(f1,f0,w0),lap=0.5+0.5*sin(uTime*1.3+texture2D(tWN,vWp.xz*0.029).b*12.57),cur=clamp(length(fv)*1.6,0.0,1.0);
      float line=(1.0-smoothstep(0.04,0.25+0.5*lap,wfxD))*wfxS*mix(0.45,1.0,cur),trail=smoothstep(0.62,0.95,pat+0.25*exp(-wfxD*0.5))*exp(-wfxD*0.4)*cur;
      wfxF=clamp(line*smoothstep(0.15,0.45,pat+line*0.25)+trail*0.3,0.0,1.0)*(1.0-smoothstep(55.0,140.0,dc))*uWRp.y;
      vec3 bdc=uN56>0.5?uWB*mix(0.62,1.0,smoothstep(0.2,6.0,wfxD))*(1.0+dot(wfxN.xz,normalize(uSunT.xz+1e-4))*1.6):uWTint*mix(0.5,1.0,smoothstep(0.3,7.0,wfxD));/* (the light a wave's sunward face lets in, greener and brighter than its back) */
      diffuseColor.rgb=mix(bdc,vec3(0.62,0.66,0.66),wfxF);specularStrength*=1.0-wfxF;}
    else{wfxF=smoothstep(0.55,0.95,mix(f1,f0,w0)+fb*0.45-0.2)*fb*(1.0-smoothstep(70.0,180.0,dc))*uWfxT.y;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.5,0.54,0.56),wfxF*0.7);specularStrength*=1.0-wfxF*0.8;}}`)
      .replace('#include <opaque_fragment>',`
  if(uWfx>0.5){vec3 V=normalize(cameraPosition-vWp);
   if(uWR>0.5){/* (2026-12-23, Step 2 realism) real water: Schlick's fresnel for water (no boost: the sky is bright now), the sky by the
       reflected ray, the mirror over it (premultiplied, the sky between; three taps down the screen, as ripples streak a reflection), the
       sun's glint, then the haze over the open river, paler with distance */
    float cs=max(dot(V,wfxN),0.0),F=0.02+0.98*pow(1.0-cs,5.0);
    float Fs=F,k56=uN56*smoothstep(0.05,0.6,uTod.x);/* (by day: at night the river stays the still black mirror of its lamps) */
    if(k56>0.0){float sg=wfxG,fm=0.02+0.98*pow(1.0-max(dot(V,normalize(mix(wfxN,vec3(0.0,1.0,0.0),smoothstep(60.0,400.0,length(vWp-cameraPosition))*0.5))),0.0),5.0*exp(-2.69*sg))/(1.0+22.7*pow(sg,1.5));F=mix(F,fm,k56);}
    vec3 rd=reflect(-V,wfxN);rd.y=abs(rd.y);if(k56>0.0)rd=normalize(rd+vec3(0.0,wfxG*1.7*k56,0.0));/* (many small waves in a pixel: the ones seen lean toward the eye, so what they hold is higher in the sky) */vec3 sk=wSky(rd,uTime),rc=sk;
    float onP=uRefl.x*(1.0-smoothstep(0.08,0.3,abs(vWp.y-uRefl.y)));
    if(onP>0.0){vec4 cp=uReflVP*vec4(vWp.x+wfxN.x*uRefl.w*6.0,uRefl.y,vWp.z+wfxN.z*uRefl.w*6.0,1.0);vec2 ru=cp.xy/cp.w*0.5+0.5;float sy=0.005*(0.5+wfxO);
      vec4 tr=texture2D(tRefl,clamp(ru,0.002,0.998))*0.5+texture2D(tRefl,clamp(ru+vec2(0.0,sy),0.002,0.998))*0.3+texture2D(tRefl,clamp(ru-vec2(0.0,sy*0.6),0.002,0.998))*0.2;
      rc=mix(sk,sk*(1.0-tr.a)+tr.rgb,onP);F=mix(F,Fs,clamp(tr.a,0.0,1.0)*onP*0.75);/* (what the mirror holds keeps its strength: the town upside down) */}
    rc*=mix(vec3(1.0),vec3(0.9,1.0,0.935),k56);/* (the sky in a river the colour of this one comes back a breath greener: near and far one water) */
    vec3 dif=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+totalEmissiveRadiance,spc=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
    vec3 sd=normalize(uSunT);float gs=max(dot(rd,sd),0.0);
    /* (2026-12-24: at midday the material's own wide highlight and the glint's skirt laid one white smear down the river: by day the sun is in the small faces only, thousands of sparkles that come and go) */
    spc*=1.0-0.94*k56;float gdc=length(vWp-cameraPosition),gn=0.0;if(uWRp.x>0.0&&gdc<150.0){vec2 g1=texture2D(tWN,vWp.xz*2.3-uWind.xy*uTime*0.31).rg*2.0-1.0,g2=texture2D(tWN,vec2(vWp.z,-vWp.x)*4.1+uTime*vec2(0.27,-0.19)).rg*2.0-1.0;vec3 rs2=normalize(rd+vec3(g1.x+g2.x*0.7,0.0,g1.y+g2.y*0.7)*0.17);gn=pow(max(dot(rs2,sd),0.0),2600.0)*170.0*(1.0-smoothstep(45.0,150.0,gdc));}
    vec3 glt=uSunC*F*(pow(gs,1800.0)*mix(90.0,26.0,k56)+pow(gs,220.0)*mix(2.0,0.35,k56)+gn*k56)*smoothstep(-0.02,0.08,sd.y)*(1.0-wfxF)*uWRp.w;
    float dw=length(vWp-cameraPosition),hz=(1.0-exp(-dw/mix(1500.0,450.0,wfxO)))*0.5*uWRp.z*mix(1.0,uW56.w,k56);
    /* (summed as light: the town's colours are display values (the compositor's curve reads them as light to the power 2.2), and a
       reflection laid over the dark body in display values comes out half as bright as the same reflection in light) */
    vec3 E=vec3(2.2),Li=pow(max(dif,0.0),E)*(1.0-F*(1.0-wfxF))+pow(max(spc,0.0),E)*0.5+pow(max(rc,0.0),E)*F*(1.0-wfxF*0.8)+glt;
    outgoingLight=pow(mix(Li,pow(uFogC*1.03,E),hz),1.0/E);
    /* (how much of that light is the dark body, the one part a roof's or a wall's shade takes away: the reflection, the glint and the haze stay.
       Read by the compositor from the alpha, core.js bldL) */
    {vec3 bd=pow(max(dif,0.0),E)*(1.0-F*(1.0-wfxF))*(1.0-hz),lf=mix(Li,pow(uFogC*1.03,E),hz);wBody=clamp(dot(bd,vec3(0.3,0.59,0.11))/max(dot(lf,vec3(0.3,0.59,0.11)),1e-5),0.0,1.0);wMark=1.0;}}
   else{float cs=max(dot(V,wfxN),0.0),F=min((0.02+0.98*pow(1.0-cs,5.0))*uRefl.z,0.92);/* (strength 1.8: the looks' grading eats the plain Fresnel's share) */
    vec3 rd=reflect(-V,wfxN);vec3 rc=mix(uHorR,uSkyR,smoothstep(0.0,0.45,rd.y));
    float onP=uRefl.x*(1.0-smoothstep(0.08,0.3,abs(vWp.y-uRefl.y)));
    if(onP>0.0){vec4 cp=uReflVP*vec4(vWp.x+wfxN.x*uRefl.w*6.0,uRefl.y,vWp.z+wfxN.z*uRefl.w*6.0,1.0);vec2 ru=clamp(cp.xy/cp.w*0.5+0.5,0.002,0.998);vec4 tr=texture2D(tRefl,ru);rc=mix(rc,tr.rgb,onP*tr.a);}
    vec3 dif=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+totalEmissiveRadiance,spc=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
    outgoingLight=dif*(1.0-F*(1.0-wfxF))+spc+rc*F*(1.0-wfxF*0.8);}}
  #include <opaque_fragment>
  if(wMark>0.5)gl_FragColor.a=-(16.0+8.0*wBody);/* (the real water's mark, far from any alpha a sprite or a glint blended over it adds: a lamp's streak or a sparkle adds at most 1, which moves the body's share by an eighth; foam laid over it shrinks the mark, and foam takes the whole shade, as it should) */`);};
  m.customProgramCacheKey=()=>'wfx9';return m;}

// ---------------------------------------------------------------- the frame hook and the mirror pass
const _hooks=[];export function onFrame(f){_hooks.push(f);}
const RL=11;/* the mirror's own layer (0 the town, 1 the figure mask, 4-6 Nuit claire's figures, 31 hidden) */
const MR={far:2000,rt:null,cam:new THREE.PerspectiveCamera(),list:[],scanT:0,frame:0,plane:NaN,pickT:0,px:0,pz:0,rx:0,rz:0,last:0,n:0,ms:0,picked:new Set(),stat:{}};
MR.cam.layers.set(RL);MR.cam.matrixAutoUpdate=true;
const _cc=new THREE.Color(),_k0=new THREE.Color(0,0,0),_v=new THREE.Vector3(),_n=new THREE.Vector3(0,1,0),_p=new THREE.Vector3(),_t=new THREE.Vector3(),_rm=new THREE.Matrix4(),_lk=new THREE.Vector3(),_pl=new THREE.Plane(),_cp=new THREE.Vector4(),_q=new THREE.Vector4();
export const mirrorState=()=>({on:WU.uRefl.value.x,plane:MR.plane,list:MR.list.length,picked:MR.picked.size,size:MR.rt?[MR.rt.width,MR.rt.height]:null,ms:+MR.ms.toFixed(3),stat:MR.stat});

/* the big things the mirror shows: the sky, the lights (all of them, so the lit materials keep one light state and never rebuild their
   program keys between the passes), the city model, the facades and the far city's pools, the trees, the lamps' and the signs' glow */
const BIG_POOL=/^(farbuild|farterrain):pool$/;
/* the street props' pools (world.js props: flat-shaded, vertex-coloured Lambert): the bridges, the railings and the quays' furniture are in
   them; only their chunks over or by the water are lent to the mirror, so the town's other props cost it nothing */
const isProps=o=>{const m=o.material;return o.name===':pool'&&!!m&&m.isMeshLambertMaterial&&m.vertexColors&&m.flatShading;};
function nearWater(c){const s=c.geometry&&c.geometry.boundingSphere;if(!s||!W.maskAt)return false;const r=Math.min(s.radius,90),st=Math.max(3,r/8);
  for(let x=s.center.x-r;x<=s.center.x+r;x+=st)for(let z=s.center.z-r;z<=s.center.z+r;z+=st)if(W.maskAt(x,z)===W.WATER)return true;return false;}
function wantObj(o){const u=o.userData||{};if(o.name==='miko'||u.car||u.fig||o.isSkinnedMesh||o.isSprite||o.isPoints||o.isLine)return false;
  if(u.reflKeep)return true;if(u.cells)return true;/* (the city model, drawn in 128 m cells) */
  if(u.reflHull)return WU.uWR.value>0.5;/* (2026-12-23, Step 2 realism: a hull standing in the water near by, Bota Bota, the tug (banks.js finds them): in the real water's mirror only) */
  if(u.pool)return /:pool$/.test(o.name||'')&&(o.material===FACM||BIG_POOL.test(o.name)||isProps(o));/* (a pool's stand-in, never its chunks: every façade in one, the far city's buildings and land) */
  const m=o.material,g=o.geometry;if(!m||!g)return false;
  if(m.side===THREE.BackSide&&g.parameters&&g.parameters.radius>=500)return !!S.reflSky;/* (the sky's dome: left out unless asked, the mirror cleared see-through and the
     water's own sky shown there instead, from the fog's colour, as the compositor hazes the real one: one draw fewer, and right at every hour) */
  if(o.isInstancedMesh&&((m.userData&&m.userData.fol)||u.tree||/tree|leaf|trunk|canopy/i.test(o.name||'')))return true;/* (the trees: their foliage materials, foliage.js) */
  return false;}
function scanList(){const now=performance.now();if(now<MR.scanT)return;MR.scanT=now+3000;const L=new Set(),P=MR.picked;
  const rootOf=o=>{while(o.parent&&o.parent!==scene)o=o.parent;return o;};
  if(now>(MR.lightT||0)){MR.lightT=now+15000;const LL=[];scene.traverse(o=>{if(o.isLight)LL.push(o);});MR.lights=LL;}/* (the whole tree walked for lights only every 15 s) */
  for(const o of MR.lights||[]){if(!o.parent)continue;if(o.layers.isEnabled(0)){o.layers.enable(RL);L.add(rootOf(o));}else o.layers.disable(RL);}
  for(const o of scene.children){if(!wantObj(o))continue;L.add(o);o.traverse(q=>q.layers.enable(RL));if(!P.has(o)){P.add(o);const pl=o.userData.pool,pr=isProps(o);if(pl&&pl.m)for(const c of pl.m)if(!pr||nearWater(c))c.layers.enable(RL);}}
  MR.list=[...L];MR.stat={roots:MR.list.length,lights:0};for(const o of MR.list)o.traverse(q=>{if(q.isLight)MR.stat.lights++;});}
/* the nearest water in front of the camera: its level is the mirror's plane (one plane a pass: the river's, the canal's or the pond's) */
function pickPlane(){const c=camera.position;if(!W.maskAt){MR.plane=NaN;return;}camera.getWorldDirection(_v);const yaw=Math.atan2(_v.x,_v.z);let best=1e9,y=NaN;
  for(const d of [3,6,10,16,24,36,52,75,110,160])for(const a of [-0.55,-0.25,0,0.25,0.55]){const x=c.x+Math.sin(yaw+a)*d,z=c.z+Math.cos(yaw+a)*d;if(W.maskAt(x,z)!==W.WATER)continue;const wy=W.waterYAt(x,z);if(c.y<wy+0.3)continue;const k=d*(a?1.15:1);if(k<best){best=k;y=wy;}}
  MR.plane=y;}
function ensureRT(){const w=Math.max(96,Math.round(view.W/4)),h=Math.max(54,Math.round(view.H/4));
  if(!MR.rt){MR.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true,stencilBuffer:false});MR.rt.texture.generateMipmaps=false;WU.tRefl.value=MR.rt.texture;}
  else if(MR.rt.width!==w||MR.rt.height!==h)MR.rt.setSize(w,h);}
/* the mirrored camera, as three's Reflector places it: under the plane, looking up at the mirrored target, its up mirrored too (a proper
   camera, not a flipped one: the faces keep their winding), with the near plane tilted onto the water so nothing under it shows */
function placeCam(h){const vc=MR.cam,c=camera;c.updateMatrixWorld();_p.setFromMatrixPosition(c.matrixWorld);const pw=_t.set(_p.x,h,_p.z);
  _v.subVectors(pw,_p);if(_v.dot(_n)>0)return false;_v.reflect(_n).negate().add(pw);
  _rm.extractRotation(c.matrixWorld);_lk.set(0,0,-1).applyMatrix4(_rm).add(_p);const tg=_lk.subVectors(pw,_lk).reflect(_n).negate().add(pw);/* (the point a metre ahead, mirrored) */
  vc.position.copy(_v);vc.up.set(0,1,0).applyMatrix4(_rm).reflect(_n);vc.lookAt(tg);vc.fov=c.fov;vc.aspect=c.aspect;vc.near=c.near;vc.far=Math.min(c.far,MR.far);vc.zoom=c.zoom||1;vc.updateProjectionMatrix();vc.updateMatrixWorld(true);/* (2 km: past that the fog has it all) */
  _pl.setFromNormalAndCoplanarPoint(_n,pw).applyMatrix4(vc.matrixWorldInverse);_cp.set(_pl.normal.x,_pl.normal.y,_pl.normal.z,_pl.constant);
  const e=vc.projectionMatrix.elements;_q.set((Math.sign(_cp.x)+e[8])/e[0],(Math.sign(_cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);_cp.multiplyScalar(2/_cp.dot(_q));
  e[2]=_cp.x;e[6]=_cp.y;e[10]=_cp.z+1-0.003;e[14]=_cp.w;vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();return true;}
function mirror(){const u=WU.uRefl.value;S.mirOn=false;
  if(S.noRefl||Q.low||VIBE.curve||S.indoor||!W.maskAt){u.x=0;return;}
  const now=performance.now(),cp=camera.position,jump=Math.abs(cp.x-MR.px)+Math.abs(cp.z-MR.pz)>3;if(now>MR.pickT||jump){MR.pickT=now+180;MR.px=cp.x;MR.pz=cp.z;pickPlane();}/* (a cut or a teleport picks the plane again at once) */
  if(!(MR.plane===MR.plane)||camera.position.y<MR.plane+0.3){u.x=0;return;}S.mirOn=true;/* (core.js: what the mirror may show is not left out for being behind a house) */
  MR.frame++;if(u.x>0&&Math.abs(u.y-MR.plane)<0.01&&(MR.frame&1)&&Math.abs(cp.x-MR.rx)+Math.abs(cp.z-MR.rz)<2)return;/* (every other frame: the last image holds, read with the matrices it was drawn with) */
  ensureRT();scanList();if(!placeCam(MR.plane)){u.x=0;return;}
  renderer.getClearColor(_cc);const t0=performance.now(),ca=renderer.getClearAlpha(),prev=renderer.getRenderTarget(),sm=renderer.shadowMap.autoUpdate,mw=scene.matrixWorldAutoUpdate,ch=scene.children,ac=renderer.autoClear,ob=scene.onBeforeRender;
  renderer.shadowMap.autoUpdate=false;scene.matrixWorldAutoUpdate=false;scene.children=MR.list;scene.onBeforeRender=()=>{};/* (2026-12-24: the once-a-frame steps hung on scene.onBeforeRender wait for the real picture: run in here, what they add to the scene went on this pass's own short list and was lost) */renderer.autoClear=true;renderer.setClearColor(WU.uWR.value>0.5?_k0:_cc,0);/* (the real water reads the mirror premultiplied: cleared black) */
  try{renderer.setRenderTarget(MR.rt);renderer.render(scene,MR.cam);}
  catch(e){console.warn('[mirror]',e);S.noRefl=true;}
  finally{scene.children=ch;scene.onBeforeRender=ob;scene.matrixWorldAutoUpdate=mw;renderer.shadowMap.autoUpdate=sm;renderer.autoClear=ac;renderer.setClearColor(_cc,ca);renderer.setRenderTarget(prev);}
  WU.uReflVP.value.multiplyMatrices(MR.cam.projectionMatrix,MR.cam.matrixWorldInverse);MR.rx=cp.x;MR.rz=cp.z;u.x=1;u.y=MR.plane;MR.ms=MR.ms*0.9+(performance.now()-t0)*0.1;}
/* the sky's colour for water with no mirror: the fog's at the horizon, deeper and bluer overhead */
function skyTint(){const f=scene.fog&&scene.fog.color;if(!f)return;WU.uHorR.value.copy(f);WU.uSkyR.value.setRGB(f.r*0.62,f.g*0.74,Math.min(1.5,f.b*1.0+0.02));}
/* (2026-12-23, Step 2 realism, the owner: "Water and air: reflections, waterline foam, light haze over the river") the real water's state
   each frame: on in Human vision (compositor mode 38) unless S.noWaterReal or S.noReal; the sky dome's sun, hour and clear weather (main.js
   keeps its uniforms to itself: found once among the scene's children), the fog's colour and the sun's light (the one directional light,
   per unit of a white wall's lighting) copied in. Toggling it rescans the mirror's list at once (the hulls are in it only when on) */
const RW={sky:null,sun:null,findT:0,on:-1};
function realTick(now){const on=!S.noReal&&!S.noWaterReal&&!VIBE.curve&&compMat.uniforms.mode.value===38?1:0;WU.uWR.value=on;WU.uN56.value=S.noNature56?0:1;if(on!==RW.on){RW.on=on;MR.scanT=0;}if(!on)return;
  if((!RW.sky||!RW.sun||!RW.sun.parent)&&now>RW.findT){RW.findT=now+2000;RW.sun=null;for(const o of scene.children){const m=o.material;if(!RW.sky&&o.isMesh&&m&&m.uniforms&&m.uniforms.uSunT&&m.uniforms.uTod)RW.sky=m.uniforms;if(!RW.sun&&o.isDirectionalLight)RW.sun=o;}}
  const k=RW.sky;if(k){WU.uSunT.value.copy(k.uSunT.value);WU.uTod.value.copy(k.uTod.value);WU.uClr.value=k.uClear?k.uClear.value:1;}
  if(scene.fog)WU.uFogC.value.copy(scene.fog.color);if(RW.sun)WU.uSunC.value.copy(RW.sun.color).multiplyScalar(RW.sun.intensity/Math.PI);
  /* the haze: the light's own air (core.js airL, RLU.rlK.y on) already lays a thin haze on the water in the compositor; mine then only
     a third, the water's own sheen of the sky at a distance, so the two don't stack. With that air off, all of it */
  const air=RLU&&RLU.rlK.value.y>0.5&&RLU.rlH.value.z>0;WU.uWRp.value.z=air?0.3:1;
  WU.uWRp.value.x=Q.low?0:1;if(!Q.low&&!S.noWetStone)wetStone();}
/* WET STONE: the quays' faces (world.js, the two meshes it lends the mirror: reflKeep) darken and go a little green from the water up to a
   wavering line about half a metre over it, where the wash keeps them wet, the algae thickest right at the water; read from the shore
   field (its g: the nearest water's level), so only within it, fading out by 90 m. The material is wrapped, not replaced (its own compile
   hook runs first); S.noWaterReal or S.noReal take it off with the rest */
const WET=new WeakSet();
function wetPatch(m){if(!m||WET.has(m)||!(m.isMeshLambertMaterial||m.isMeshStandardMaterial||m.isMeshPhongMaterial))return;WET.add(m);const prev=m.onBeforeCompile,pk=m.customProgramCacheKey;
  m.onBeforeCompile=(sh,r)=>{if(prev&&prev!==THREE.Material.prototype.onBeforeCompile)prev.call(m,sh,r);
    for(const k of ['tShore','uShoreR','uShoreOn','uWR'])sh.uniforms[k]=WU[k];sh.uniforms.uTimeW=uTime;
    sh.vertexShader='varying vec3 vWetP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWetP=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader='varying vec3 vWetP;uniform sampler2D tShore;uniform vec4 uShoreR;uniform float uShoreOn,uWR,uTimeW;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  if(uWR>0.5&&uShoreOn>0.5){vec2 su=(vWetP.xz-uShoreR.xy)/uShoreR.zw;float dk=length(vWetP-cameraPosition);
    if(su.x>0.01&&su.y>0.01&&su.x<0.99&&su.y<0.99&&dk<90.0){vec2 sv=texture2D(tShore,su).rg;float h=vWetP.y-(sv.g*255.0/16.0-12.0);
      float top=0.42+0.12*sin(vWetP.x*0.73+vWetP.z*0.51)+0.07*sin(vWetP.x*2.9-vWetP.z*2.3)+0.06*sin(uTimeW*1.3+vWetP.x*0.21+vWetP.z*0.17);
      float wet=(1.0-smoothstep(top-0.14,top+0.04,h))*step(sv.r*12.0-2.0,1.5)*(1.0-smoothstep(60.0,90.0,dk)),alg=1.0-smoothstep(0.0,0.2,h);
      diffuseColor.rgb*=mix(vec3(1.0),vec3(0.5,0.52,0.49),wet);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.62,0.7,0.5),alg*wet*0.85);}}`);};
  m.customProgramCacheKey=()=>(pk?pk.call(m):'')+'|wet1';m.needsUpdate=true;}
function wetStone(){if(RW.wet)return;RW.wet=true;for(const o of scene.children)if(o.userData&&o.userData.reflKeep&&o.isMesh&&!Array.isArray(o.material))wetPatch(o.material);}
export const realState=()=>({on:WU.uWR.value,sky:!!RW.sky,sun:!!RW.sun,shore:WU.uShoreOn.value,p:WU.uWRp.value.toArray()});
function tick(){const now=performance.now(),dt=MR.last?Math.min(0.1,(now-MR.last)/1000):0.016;MR.last=now;
  try{realTick(now);}catch(e){console.warn('[water] real',e);}
  for(const f of _hooks){try{f(dt,now);}catch(e){console.warn('[water] frame hook',e);}}
  skyTint();mirror();}
/* the town's scene pass (into the scene target, whose depth core.js lends as sceneDepth) is the frame's beat: the hooks, then the mirror */
{const rr=renderer.render;renderer.render=function(s,c){if(s===scene&&c===camera){const rt=this.getRenderTarget();if(rt&&rt.depthTexture&&rt.depthTexture===sceneDepth())tick();}return rr.call(this,s,c);};}
try{window.__mikoMirror=mirrorState;window.__mikoWater={WU,realState};}catch(e){}
