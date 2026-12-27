// SILO 5: the print. One black, one pale green white and one red, in dots, the way the first game was drawn.
// The film camera's picture comes in as light; what goes out is one of three inks for every dot.
//   walls and things  an ordered grid of dots
//   bodies            loose stipple, so nobody looks like a wall
//   sky, city, fog    round halftone dots that swell with the light
// The grids are nailed to the directions you look in, not to the screen, so they do not swim when you turn.
import * as THREE from 'three';
export const INKS={dark:[6/255,6/255,3/255],light:[202/255,1,239/255],red:[1,16/255,8/255]};
const N=64;
/** Blue noise by void and cluster: every threshold as far as possible from the ones like it. */
function blueNoise(){
  const n=N*N,s=1.9,R=7,e=new Float32Array(n),on=new Uint8Array(n),rank=new Uint16Array(n),K=[];let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647;
  for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++)K.push([x,y,Math.exp(-(x*x+y*y)/(2*s*s))]);
  const add=(i,k)=>{const x=i%N,y=i/N|0;for(const [a,b,w] of K)e[((y+b+N)%N)*N+(x+a+N)%N]+=w*k},best=(v,sg)=>{let b=-1,m=1e9;for(let i=0;i<n;i++)if(on[i]===v&&e[i]*sg<m){m=e[i]*sg;b=i}return b};
  const n0=n/10|0;for(let c=0;c<n0;){const i=rnd()*n|0;if(!on[i]){on[i]=1;add(i,1);c++}}
  for(let k=0;k<n;k++){const a=best(1,-1);on[a]=0;add(a,-1);const b=best(0,1);on[b]=1;add(b,1);if(a===b)break}
  const on0=on.slice(),e0=e.slice();for(let k=n0-1;k>=0;k--){const a=best(1,-1);on[a]=0;add(a,-1);rank[a]=k}
  on.set(on0);e.set(e0);for(let k=n0;k<n;k++){const b=best(0,1);on[b]=1;add(b,1);rank[b]=k}
  const d=new Uint8Array(n);for(let i=0;i<n;i++)d[i]=Math.min(255,(rank[i]+.5)/n*256);
  const t=new THREE.DataTexture(d,N,N,THREE.RedFormat,THREE.UnsignedByteType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.NearestFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
const v3=a=>'vec3('+a.map(v=>v.toFixed(4)).join()+')';
export const DOTS=`uniform sampler2D tHDR,tBloom,tExp,tVol,tBN;uniform highp sampler2D tDepth;
uniform float uAsp,uTheta,uTanV,uTime,uBright,uDark,uRad,uDread,uHunt,uCaught,uLoss,uSeed,uPix,uSoft,uLod,uStill,uClear,uGloom,uLines;uniform mat3 uRot;uniform vec2 uHD;
const vec3 INK=${v3(INKS.dark)},PAPER=${v3(INKS.light)},RED=${v3(INKS.red)};
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float bayer(ivec2 p){int x=p.x&7,y=p.y&7,q=x^y,v=((q&1)<<5)|((x&1)<<4)|((q&2)<<2)|((x&2)<<1)|((q&4)>>1)|((x&4)>>2);return (float(v)+.5)/64.;}
vec3 ray(vec2 uv){vec2 p=(uv-.5)*2.*vec2(uAsp,1.)/length(vec2(uAsp,1.));float r=max(length(p),1e-5),a=min(r*uTheta,1.45);return vec3(p/r*sin(a),-cos(a));}
vec2 proj(vec3 d){return d.xy/max(-d.z,.05)/vec2(uAsp*uTanV,uTanV)*.5+.5;}
float Y(vec3 c){return dot(c,vec3(.3,.6,.1));}
// where a direction falls on a cube around your head, in angle, so dots are the same size all over
vec2 cube(vec3 d,out float f){vec3 a=abs(d);vec2 u;if(a.x>=a.y&&a.x>=a.z){u=d.zy/a.x;f=d.x>0.?0.:1.;}else if(a.y>=a.z){u=d.xz/a.y;f=d.y>0.?2.:3.;}else{u=d.xy/a.z;f=d.z>0.?4.:5.;}return atan(u);}
float inv(ivec2 p){return max(1.-texelFetch(tDepth,clamp(p,ivec2(0),ivec2(uHD)-1),0).r,0.);} // one over the distance, near enough
void main(){
 vec2 g=floor(gl_FragCoord.xy),uv=vUv;bool lost=false;
 if(uLoss>0.){float bd=floor(g.y/9.);if(h(vec3(bd,uSeed,1.))<uLoss*.7){lost=h(vec3(floor(g.x/26.),bd,uSeed))<.3+uLoss*.5;uv.x+=(h(vec3(bd,uSeed,5.))-.5)*.16*uLoss;}}
 vec3 d=ray(uv);vec2 u=clamp(proj(d),.001,.999);
 vec4 s=textureLod(tHDR,u,uLod);vec3 c=clamp(s.rgb,0.,40.);float id=texelFetch(tHDR,ivec2(u*uHD),0).a;bool eye=id<.36,body=id<.68;
 float ex=texture2D(tExp,vec2(.5)).r*uBright;vec3 far=clamp(textureLod(tHDR,u,5.2).rgb,0.,40.),near=clamp(textureLod(tHDR,u,uLod+2.2).rgb,0.,40.);
 c+=(c-near)*(body?.55:.85);c=max(c,0.);                                   // bite: what separates a thing from its surroundings
 vec4 fv=texture2D(tVol,u);c=c*fv.a+fv.rgb*.8+texture2D(tBloom,u).rgb*.05;c*=ex;
 float A=Y(far)*ex;c/=1.+.75*A+.16*Y(c);                                    // the eye gets used to a bright patch, so it keeps its texture
 // two plates: what is red, and everything else
 float cool=max(c.g,c.b),rd=max(0.,c.r-1.85*cool),wh=.3*min(c.r,1.35*cool)+.6*c.g+.1*c.b;
 ivec2 ip=ivec2(u*uHD);float w=inv(ip),z=.05/max(w,1e-6);bool out_=z>58.;
 float l=1.-exp(-wh*2.3);l=pow(l,.92);{float g0=out_?0.:uGloom*(body?.045:.085);l=clamp((l-.028-g0)/(.95-g0),0.,1.);}l=mix(l,l*l*(3.-2.*l),.45);if(body)l=min(1.,l*1.25);if(out_)l=pow(l,mix(.85,.62,uStill));
 float r=1.-exp(-rd*3.4);r=clamp((r-.02-(out_?0.:uGloom*.05))/.95,0.,1.);
 vec2 q=(vUv-.5)*vec2(uAsp,1.);float rim=length(q)/length(vec2(uAsp,1.)*.5);l*=1.-.62*smoothstep(.55,1.05,rim);r*=1.-.3*smoothstep(.6,1.05,rim);
 // dots
 float f;vec2 k=floor(cube(uRot*d,f)*uPix+f*37.+4096.);if(uStill>.5)k=g;ivec2 ik=ivec2(k);float t=bayer(ik),t2=bayer(ik+ivec2(3,5));
 if(body){t=texelFetch(tBN,ivec2(mod(g,64.)),0).r;t2=texelFetch(tBN,ivec2(mod(g+vec2(23.,41.),64.)),0).r;}
 else if(out_){vec2 p=mod(vec2(k.x+k.y,k.x-k.y+4096.),6.)*1.0472;float hd=.25*(cos(p.x)+cos(p.y)),tb=(t-.5)*.16;t2=clamp(.5+hd+tb,.012,.988);t=clamp(.5-hd+tb,.012,.988);}
 bool lit=l>t,isr=r>t2&&r>l*.62;
 {float y0=Y(s.rgb);if(out_&&y0*ex>.05&&y0>Y(near)*2.2)lit=true;}                              // a star or a lamp is one dot, whatever the grid says
 vec3 col=isr?RED:lit?PAPER:INK;
 // everybody is cut out of the room with a rim of ink
 if(!body){float m=1.,n=exp2(uLod+.35)*2.;for(int i=0;i<8;i++){float a=float(i)*.7854;m=min(m,texelFetch(tHDR,clamp(ip+ivec2(vec2(cos(a),sin(a))*n+.5),ivec2(0),ivec2(uHD)-1),0).a);}if(m<.68){gl_FragColor=vec4(uCaught>t?RED:INK,1.);return;}}
 // engraved lines: one over the distance is flat across any flat thing, so wherever it bends there is an edge
 if(!out_||uStill>.5&&z<420.){ivec2 n=ivec2(max(1.,floor(exp2(uLod+.35)+.5)));float a=inv(ip-ivec2(n.x,0)),b=inv(ip+ivec2(n.x,0)),e=inv(ip-ivec2(0,n.y)),o=inv(ip+ivec2(0,n.y));
  float s1=(a+b-2.*w)/w,s2=(e+o-2.*w)/w,lo=min(s1,s2),hi=max(s1,s2),th=out_?.05:(body?.016:.0042)+z*.0005;bool ed=-lo>th||(hi>th&&hi<th*7.);if(out_)ed=s1<-th&&!(a<w*.93&&b<w*.93)||s2<-th&&!(e<w*.93&&o<w*.93);
  if(ed){float lm=max(l,1.-exp(-Y(near)*ex*2.));float kk=clamp(lm*7.+(body?.30:.50)*(out_?.34*(1.-smoothstep(120.,400.,z)):1.-smoothstep(3.,12.-6.*uGloom,z))*(out_?1.:1.-.72*uGloom),0.,1.)*(out_?1.:uLines*mix(1.,fv.a*fv.a,.9));if(kk>t)col=(lit&&l>.42&&!isr)?INK:(body&&uHunt>t2)||(r>.10&&r>l*.5)?RED:PAPER;}}
 if(eye){float b=Y(c);col=b>.42?PAPER:RED;if(b>.16&&b<.26)col=INK;}
 // caught: the room goes red and he does not
 if(uCaught>0.&&!body&&!eye&&t<uCaught)col=(lit||isr)?(l>.75?PAPER:INK):RED;
 if(uDread>0.){float e=smoothstep(.55,1.08,rim),n=uSoft>.5?ign(g+vec2(0.,floor(uTime*3.))):ign(g+floor(uTime*24.)*7.);if(n<e*uDread*.7)col=RED;}
 if(uRad>0.){float n=h(vec3(g,floor(uTime*18.)));if(n>1.-uRad*.0055)col=n>1.-uRad*.0022?PAPER:RED;}
 if(lost)col=col==INK?(h(vec3(g,uSeed))<.16?RED:INK):INK;
 if(uDark>0.&&t<uDark*1.02)col=INK;
 // behind the title the picture thins out to plain ink, dot by dot
 if(uClear>0.){float cl=1.-smoothstep(.22,.52,vUv.x);if(texelFetch(tBN,ivec2(mod(floor(g/2.)+11.,64.)),0).r<uClear*cl*(2.-cl)*1.03)col=INK;}
 gl_FragColor=vec4(col,1.);}`;
export const dotUniforms=()=>({tHDR:{value:null},tBloom:{value:null},tExp:{value:null},tVol:{value:null},tDepth:{value:null},tBN:{value:blueNoise()},uAsp:{value:1},uTheta:{value:1},uTanV:{value:1},uTime:{value:0},uBright:{value:1},uDark:{value:0},uRad:{value:0},uDread:{value:0},uHunt:{value:0},uCaught:{value:0},uLoss:{value:0},uSeed:{value:0},uPix:{value:376},uSoft:{value:1},uLod:{value:.6},uStill:{value:0},uClear:{value:0},uGloom:{value:0},uLines:{value:1},uRot:{value:new THREE.Matrix3()},uHD:{value:new THREE.Vector2(1,1)}});
