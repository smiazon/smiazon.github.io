// Miko, drawn the way the visitors are: flat, see-through, one unbroken line that glows.
// She has bones (a walk, a gallop, a stretch) and the line is worked out from them every frame: the edge of everything she is made of,
// seen from wherever you stand. So she is one outline from the side, from the front and from behind, and it never breaks.
import * as THREE from 'three';
import { lerp, clamp, ease, smooth, col, wrapA, fogU, env, time, NOISE } from './core.js';

const N = 44, TAU = Math.PI * 2;
export const COAT = { tint: '#fbb87e', foot: '#f77f7c', line: '#ffffff', chest: '#fff4ea', collar: '#12cfc0' };
const STAND = { hx: -.210, hy: .484, cx: .150, cy: .470, loin: .016, na: 1.08, nl: .275, hp: -.20, belly: 0, tail: 0, ear: 0, curl: 0, f: [[.196, 0], [.134, 0], [-.246, 0], [-.330, 0]], fold: [0, 0, 0, 0] };
const POSES = {
  stand: STAND,
  sit: { belly: 0, hx: -.140, hy: .176, cx: .088, cy: .412, loin: -.004, na: 1.24, nl: .275, hp: -.16, tail: -.18, ear: .15, curl: 0, f: [[.158, 0], [.112, 0], [-.012, 0], [-.012, 0]], fold: [0, 0, 1, 1] },
  lie: { belly: 1, hx: -.215, hy: .112, cx: .105, cy: .146, loin: .014, na: 1.02, nl: .262, hp: -.20, tail: -.80, ear: .1, curl: 0, f: [[.340, 0], [.318, 0], [-.080, 0], [-.080, 0]], fold: [2, 2, 1, 1] },
  sleep: { belly: 1, hx: -.215, hy: .108, cx: .100, cy: .124, loin: .022, na: -.52, nl: .225, hp: .03, tail: -.86, ear: 0, curl: .10, f: [[.300, 0], [.285, 0], [-.070, 0], [-.070, 0]], fold: [2, 2, 1, 1] },
  stretch: { belly: 0, hx: -.200, hy: .505, cx: .165, cy: .205, loin: -.030, na: .66, nl: .262, hp: .12, tail: .95, ear: 0, curl: 0, f: [[.420, 0], [.392, 0], [-.240, 0], [-.300, 0]], fold: [3, 3, 0, 0] },
  sniff: { belly: 0, hx: -.205, hy: .480, cx: .150, cy: .440, loin: .015, na: -.42, nl: .285, hp: -.62, tail: .1, ear: .1, curl: 0, f: [[.225, 0], [.110, 0], [-.246, 0], [-.330, 0]], fold: [0, 0, 0, 0] },
  listen: { belly: 0, hx: -.210, hy: .486, cx: .150, cy: .480, loin: .014, na: 1.24, nl: .284, hp: -.10, tail: .25, ear: 1, curl: 0, f: [[.180, 0], [.140, 0], [-.246, 0], [-.330, 0]], fold: [0, 0, 0, 0] }
};
// how each gait swings: [speed, stride length, share of the time a foot is down, lift, when each foot lands (front left, front right, hind left, hind right)]
const GAIT = [{ L: .44, duty: .64, lift: .050, ph: [.25, .75, 0, .5], bob: .006, flex: 0 }, { L: .80, duty: .48, lift: .085, ph: [.5, 0, 0, .5], bob: .016, flex: .1 }, { L: 2.25, duty: .23, lift: .120, ph: [.56, .66, .04, .14], bob: .040, flex: 1 }];
const mixPose = (a, b, k) => { const o = {}; for (const n in a) o[n] = Array.isArray(a[n]) ? a[n].map((v, i) => Array.isArray(v) ? v.map((q, j) => lerp(q, b[n][i][j], k)) : lerp(v, b[n][i], k)) : lerp(a[n], b[n], k); return o; };

const VS = `uniform vec4 box;varying vec2 p;void main(){p=mix(box.xy,box.zw,position.xy+.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`;
const FS = NOISE + /* glsl */`
uniform vec4 A[${N}],B[${N}];uniform int n;uniform vec3 tint,foot,line,chest,collarC;uniform float night,time,alpha,wl,on,hl;
uniform vec4 fleg[4],hd[2],hdR;uniform float faceK,flegK,flegY,flegR,gapS,hdK,flo,colK;uniform vec4 eyeA,eyeB,ear[4],earR,neckl;uniform vec4 nose,mth[2],patch0,patch1;uniform float blink,joy,ink,shutK,gapK;varying vec2 p;
float cap(vec2 q,vec4 a,vec2 r){q-=a.xy;vec2 e=a.zw-a.xy;float h=max(dot(e,e),1e-9),b=r.x-r.y;vec2 c=vec2(sqrt(max(h-b*b,0.)),b);q=vec2(abs(dot(q,vec2(e.y,-e.x))),dot(q,e))/h;
 float k=c.x*q.y-c.y*q.x,m=dot(c,q),n=dot(q,q);if(k<0.)return sqrt(h*n)-r.x;if(k>c.x)return sqrt(h*(n+1.-2.*q.y))-r.y;return m-r.x;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float seg(vec2 q,vec2 a,vec2 b){q-=a;b-=a;return length(q-b*clamp(dot(q,b)/max(dot(b,b),1e-9),0.,1.));}
float eye(vec4 e){vec2 d=p-e.xy;d.x/=max(e.w,.05);d.y/=max(.08,1.-blink);return length(d);}
void main(){
 float d=9.,dc=9.,d2=9.,e2=9.,da=9.,db=9.,df=9.,f2=9.,q0=9.,kt=.040*hl,jk=.02,cl=1.,sg=1.,low=1.-smoothstep(.30,.42,p.y/hl),kc=mix(.066,gapK,low)*hl,ks=mix(.034,gapS,low)*hl;
 #define END {float t=floor((cl+1.)*.1);if(t==0.||t==2.){d=smin(d,q0,jk);if(sg>0.)dc=smin(dc,q0,kc);}else df=min(df,q0);if(t==0.||t==3.){d2=smin(d2,q0,jk);if(sg>0.)e2=smin(e2,q0,kt);}else f2=min(f2,q0);}da=smin(da,q0,jk);if(sg>0.)db=smin(db,q0,ks);
 for(int i=0;i<${N};i++){if(i>=n)break;float e=cap(p,A[i],B[i].xy);if(B[i].w!=0.){END cl=B[i].w;jk=cl-10.*floor((cl+1.)*.1);sg=sign(jk);jk=abs(jk);q0=e;}else q0=smin(q0,e,B[i].z);}END d=mix(min(d,dc+.0068*hl),min(d2,e2+.0068*hl),faceK);df=mix(df,f2,faceK);d=mix(d,min(da,db+.0068*hl),shutK);
 {float f=flo+.0042*hl-p.y,h=max(.030*hl-abs(d-f),0.)/(.030*hl);d=max(d,f)+h*h*.030*hl*.25;} // the line closes along the floor
 float px=length(vec2(dFdx(p.x),dFdy(p.x)))+1e-6,w=max(wl,px*1.15);
 float g=smoothstep(.02,.80*hl,p.y);vec3 c=mix(foot,tint,g);
 // the pale chest and toes
 float ch=smoothstep(patch1.x,.0,seg(p,patch0.xy,patch0.zw))*patch1.y+smoothstep(.085*hl,.0,p.y)*.50;c=mix(c,chest,clamp(ch,0.,.85));
 float gr=h21(floor(gl_FragCoord.xy*.5)),in_=smoothstep(px,-px,d);
 vec3 cn=c*(.62+.62*on),cd=mix(c,c*c,.30)*1.02;float al=mix(mix(.66,.84,g),mix(.24,.52,g),night)*(.94+.09*gr)*in_;vec3 k=mix(cd,cn,night);
 // eyes and nose: small, dark by day, windows by night
 vec3 deep=mix(vec3(.034,.008,.030),foot*.02,night);
 float ea=eye(eyeA),eb=eye(eyeB),pe=px*1.2,ia=smoothstep(eyeA.z+pe,eyeA.z-pe,ea)*smoothstep(.44,.60,eyeA.w),ib=smoothstep(eyeB.z+pe,eyeB.z-pe,eb)*smoothstep(.44,.60,eyeB.w);
 float hole=max(ia,ib)*(1.-smoothstep(.7,.95,blink));k=mix(k,deep,hole);al=mix(al,mix(1.,.0,night)*in_,hole);
 vec4 o=vec4(k*al,al);
 // the glow: a breath of her own colour on white, light on dark
 float gl=exp(-max(d,0.)*mix(34.,26.,night))*(1.-in_);vec3 hc=mix(c,c*c,.45);
 vec4 h=mix(vec4(hc*gl*.62,gl*.62),vec4(tint*gl*.42,0.),night)*smoothstep(-.004,.11*hl,p.y);float ig=exp(-max(-d,0.)*52.)*in_;o.rgb+=mix(vec3(.10)*al,tint*.34,night)*ig*(1.-hole);
 {float f=smoothstep(px,-px,df)*(1.-in_);vec3 fc=mix(foot,tint,g*.60+.12);vec4 q=mix(vec4(mix(fc,fc*fc,.36),1.)*.74,vec4(fc*.62,1.)*.62,night)*f;float fg=exp(-max(df,0.)*mix(38.,30.,night))*(1.-f)*(1.-in_)*smoothstep(-.004,.11*hl,p.y);q+=mix(vec4(hc*fg*.50,fg*.50),vec4(foot*fg*.30,0.),night);float fe=(1.-smoothstep(.55,1.,abs(df)/(w*.8)))*(1.-in_)*night*.55*smoothstep(-.03,-.004,p.y+.004);q=mix(q,vec4(tint*1.1,1.),fe);o=o+q*(1.-o.a);}
 o=o+h*(1.-o.a);
 // the collar
 {vec2 a=neckl.xy,b=neckl.zw;float q=seg(p,a,b),s=smoothstep(.0100+px,.0100-px,q)*smoothstep(.004,-.004,d);o=mix(o,vec4(collarC*mix(1.,1.5,night),1.),s*.95*colK);}
 // the fold of the near ear, a line that starts at the edge and runs into her
 for(int i=0;i<2;i++){float e=smin(cap(p,ear[i*2],earR.xy),cap(p,ear[i*2+1],earR.yz),.012);float s=(1.-smoothstep(.45,1.,abs(e)/(w*.85)))*smoothstep(.0,-.012,d)*(i==0?earR.w:0.);o=mix(o,vec4(line*mix(1.05,1.,night),1.),clamp(s,0.,1.)*.80);}
 // seen from the front, the two front legs in front of the rest of her
 if(flegK>.01){float a=min(cap(p,fleg[0],vec2(.0215,.0140)*hl),cap(p,fleg[1],vec2(.0140,.0165)*hl*flegR)),b=min(cap(p,fleg[2],vec2(.0215,.0140)*hl),cap(p,fleg[3],vec2(.0140,.0165)*hl*flegR));float e=min(a,b),s=(1.-smoothstep(.45,1.,abs(e)/(w*.85)))*smoothstep(-.002,-.012,d)*smoothstep(flegY,flegY-.10*hl,p.y)*flegK;o=mix(o,vec4(line*mix(1.05,1.,night),1.),clamp(s,0.,1.)*.85);}
 // her head laid down in front of the rest of her
 if(hdK>.01){float e=smin(cap(p,hd[0],hdR.xy),cap(p,hd[1],hdR.zw),.035*hl);for(int i=0;i<2;i++)e=smin(e,smin(cap(p,ear[i*2],earR.xy),cap(p,ear[i*2+1],earR.yz),.012),.012*hl);float s=(1.-smoothstep(.45,1.,abs(e)/(w*.9)))*smoothstep(-.002,-.012,d)*hdK;o=mix(o,vec4(line*mix(1.05,1.,night),1.),clamp(s,0.,1.)*.92);}
 // the ring round each eye, a glint, the nose, the smile
 float op=1.-smoothstep(.55,.9,blink);float ra=op*(1.-smoothstep(.45,1.,abs(ea-eyeA.z-w*.30)/(w*.56)))*smoothstep(.44,.60,eyeA.w),rb=op*(1.-smoothstep(.45,1.,abs(eb-eyeB.z-w*.30)/(w*.56)))*smoothstep(.44,.60,eyeB.w);vec3 lc=line*mix(1.55,1.30,night);o=mix(o,vec4(lc,1.),max(ra,rb));
 {vec2 q=vec2(eyeA.z*.28,eyeA.z*.36);float s=smoothstep(eyeA.z*.24+pe,eyeA.z*.24-pe,length(p-eyeA.xy-q))*smoothstep(.44,.60,eyeA.w)+smoothstep(eyeB.z*.24+pe,eyeB.z*.24-pe,length(p-eyeB.xy-q))*smoothstep(.44,.60,eyeB.w);o=mix(o,vec4(vec3(1.3),1.),clamp(s,0.,1.)*(1.-blink)*(1.-night)*.95);}
 if(blink>.5){float bl=smoothstep(.5,.9,blink);vec2 a=(p-eyeA.xy)/eyeA.z,b=(p-eyeB.xy)/eyeB.z;float la=abs(a.y+.35-.45*a.x*a.x)*eyeA.z,lb=abs(b.y+.35-.45*b.x*b.x)*eyeB.z;float s=max(smoothstep(w*.75,w*.35,la)*smoothstep(1.15,.95,abs(a.x))*smoothstep(.44,.60,eyeA.w),smoothstep(w*.75,w*.35,lb)*smoothstep(1.15,.95,abs(b.x))*smoothstep(.44,.60,eyeB.w));o=mix(o,vec4(mix(deep,lc,night),1.),s*bl*smoothstep(0.,-.004,d));}
 {float m=min(seg(p,mth[0].xy,mth[1].xy),seg(p,mth[1].xy,mth[1].zw));float s=(1.-smoothstep(.45,1.,m/(w*.62)))*smoothstep(-.002,-.007,d)*mth[0].z;o=mix(o,vec4(lc,1.),clamp(s,0.,1.)*.9);}
 // the one line
 float e=1.-smoothstep(.55,1.,abs(d)/w);float an=atan(p.y-.45*hl,p.x)/6.28319;float run=exp(-pow((fract(an-time*.11)-.5)*14.,2.));
 vec3 lk=mix(mix(tint,line,.92),line,night)*(1.36+run*.55);o=mix(o,vec4(lk,1.),e*smoothstep(-.03,-.004,p.y+.004));
 {float s=smoothstep(nose.z+pe,nose.z-pe,length(p-nose.xy))*nose.w;o=mix(o,vec4(mix(deep,line*.9,night*.85),1.),s);}
 gl_FragColor=o*alpha;}`;

export class Miko {
  constructor(scale = 1) {
    this.K = scale; this.pos = new THREE.Vector3(); this.yaw = 0; this.v = 0; this.turn = 0; this.phase = 0; this.y = 0; this.vy = 0; this.air = 0; this.pose = 'stand'; this.cur = structuredClone(STAND); this.gazeYaw = 0; this.gazePitch = 0; this.roll = 0; this.rollTo = 0; this.joy = 0; this.shakeT = 0; this.blinkT = 0; this.wag = 0; this.look = null; this.mouth = new THREE.Vector3(); this.wantMouth = 0; this.stepCb = null; this.feet = [0, 0, 0, 0]; this.breath = 0;
    const v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4());
    this.u = { ...fogU(), A: { value: v4(N) }, B: { value: v4(N) }, n: { value: 0 }, box: { value: new THREE.Vector4(-1, -.1, 1, 1.2) }, tint: { value: col(COAT.tint) }, foot: { value: col(COAT.foot) }, line: { value: col(COAT.line) }, chest: { value: col(COAT.chest) }, collarC: { value: col(COAT.collar) }, alpha: { value: 1 }, wl: { value: .0064 }, on: { value: 1 }, hl: { value: scale }, eyeA: { value: new THREE.Vector4() }, eyeB: { value: new THREE.Vector4() }, ear: { value: v4(4) }, earR: { value: new THREE.Vector4() }, neckl: { value: new THREE.Vector4() }, nose: { value: new THREE.Vector4() }, mth: { value: v4(2) }, patch0: { value: new THREE.Vector4() }, patch1: { value: new THREE.Vector4() }, blink: { value: 0 }, joy: { value: 0 }, ink: { value: 0 }, shutK: { value: 0 }, fleg: { value: v4(4) }, flegK: { value: 0 }, faceK: { value: 0 }, flegY: { value: .3 }, flegR: { value: 1 }, hd: { value: v4(2) }, hdR: { value: new THREE.Vector4() }, hdK: { value: 0 }, flo: { value: 0 }, colK: { value: 1 }, gapS: { value: .088 }, gapK: { value: .066 } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
    this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 7; this.group = new THREE.Group(); this.group.add(this.mesh);
  }
  get fwd() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  shake() { this.shakeT = .95; }
  /** Move her bones along by dt. `v` is how fast she goes, `turn` how sharply. */
  animate(dt) {
    const v = this.v, w1 = smooth(1.25, 2.0, v), w2 = smooth(3.4, 5.2, v), mix3 = (f) => lerp(lerp(f(GAIT[0]), f(GAIT[1]), w1), f(GAIT[2]), w2), K = this.K;
    const L = mix3((g) => g.L) * K, go = smooth(.04, .35, v), t = time.value; this.phase += v * dt / L; this.go = go;
    const base = this.pose === 'stand' && this.go < .3 ? STAND : POSES[go > .3 ? 'stand' : this.pose], want = base, rate = ease(this.pose === 'stand' || go > .3 ? 9 : 5.2, dt); this.cur = mixPose(this.cur, want, rate); const P = structuredClone(this.cur);
    // feet
    const duty = mix3((g) => g.duty), lift = mix3((g) => g.lift), flex = mix3((g) => g.flex) * go, bob = mix3((g) => g.bob) * go; this.lift = [0, 0, 0, 0]; const ST = L / K * duty, foldK = [];
    for (let i = 0; i < 4; i++) {
      const off = lerp(lerp(GAIT[0].ph[i], GAIT[1].ph[i], w1), GAIT[2].ph[i], w2), q = ((this.phase + off) % 1 + 1) % 1, home = P.f[i][0] + (i < 2 ? .02 * flex : -.02 * flex); let x, y = 0, fold = P.fold[i];
      if (q < duty) { x = ST * (.5 - q / duty); if (this.feet[i] && go > .5) { this.feet[i] = 0; if (this.stepCb) this.stepCb(i, v); } }
      else { const s = (q - duty) / (1 - duty), e = s * s * (3 - 2 * s); x = ST * (-.5 + e); y = Math.sin(Math.PI * Math.pow(s, .82)) * lift; fold = lerp(fold, -Math.sin(Math.PI * Math.pow(s, .75)), go); this.feet[i] = 1; const reach = flex * Math.sin(Math.PI * s) * (i < 2 ? .06 : .10); x += reach; }
      P.f[i] = [lerp(P.f[i][0], home + x, go), Math.max(0, y * go)]; foldK[i] = fold; this.lift[i] = y;
    }
    // the spring of the back in a gallop: gathered, then long
    const gal = Math.sin((this.phase - .02) * TAU), gal2 = Math.cos((this.phase + .1) * TAU); P.loin += flex * (.030 + .045 * gal); P.hx += flex * (.030 * gal); P.cx += flex * (-.012 * gal + .012); P.hy += flex * (.022 * gal2) - .012 * flex; P.cy += flex * (-.026 * gal2) - .014 * flex; const b2 = Math.sin(this.phase * TAU * 2) * bob * (1 - flex * .6); P.hy += b2; P.cy += b2 * .8;
    P.na = lerp(P.na, .50, flex * .85) + Math.sin(this.phase * TAU * (flex > .5 ? 1 : 2)) * .05 * go; P.hp = lerp(P.hp, -.06, flex); P.ear = lerp(P.ear, 0, flex); P.nl = lerp(P.nl, .285, flex); P.tail = lerp(P.tail, .35, flex * .8) + .10 * go;
    if (this.air > 0) { P.f[0][1] += .07; P.f[1][1] += .06; P.f[2][1] += .04; P.f[3][1] += .035; P.f[2][0] -= .08; P.f[3][0] -= .08; foldK[0] = foldK[1] = -.8; }
    P.f.forEach((f, i) => { if (foldK[i] === undefined) foldK[i] = P.fold[i]; }); P.foldK = foldK;
    // breath, wag, gaze, blink
    this.breath += dt * (1.6 + v * .5); P.cy += Math.sin(this.breath) * .0028; this.joy = Math.max(0, this.joy - dt * .35); const wagTo = clamp(this.joy * 1.2 + (this.happy || 0)); this.wag = lerp(this.wag, wagTo, ease(3, dt)); P.tail += this.wag * .55; P.wag = Math.sin(t * (7 + 6 * this.wag)) * this.wag * .9 + Math.sin(t * .9) * .10;
    this.shakeT = Math.max(0, this.shakeT - dt); P.shake = this.shakeT > 0 ? Math.sin(t * 42) * Math.sin(Math.PI * clamp(this.shakeT / .95)) : 0;
    let gy = 0, gp = 0; if (this.look) { const dx = this.look.x - this.pos.x, dz = this.look.z - this.pos.z, a = wrapA(Math.atan2(dx, dz) - this.yaw), l = Math.hypot(dx, dz) || 1; gy = clamp(a, -1.35, 1.35); gp = clamp(Math.atan2((this.look.y ?? .6 * K) - this.pos.y - .75 * K, l), -.7, .7); } else gy = clamp(this.turn * .35, -.6, .6);
    this.gazeYaw = lerp(this.gazeYaw, gy, ease(5, dt)); this.gazePitch = lerp(this.gazePitch, gp, ease(5, dt)); this.roll = lerp(this.roll, this.rollTo, ease(7, dt)); P.gy = this.gazeYaw; P.hp += this.gazePitch; P.roll = this.roll + P.shake * .5;
    this.blinkT -= dt; if (this.blinkT < -.16) this.blinkT = 1.6 + Math.random() * 3.6; const shut = this.pose === 'sleep' && go < .3 ? 1 : 0; this.shut = lerp(this.shut || 0, shut, ease(4, dt)); this.u.blink.value = Math.max(this.shut * .96, this.blinkT < 0 ? Math.sin(Math.PI * clamp(-this.blinkT / .16)) * .96 : 0);
    this.P = P;
  }
  /** Lay the line out for a camera. */
  draw(cam) {
    const P = this.P || structuredClone(STAND), K = this.K, U = this.u, vx = this.pos.x - cam.x, vz = this.pos.z - cam.z, l = Math.hypot(vx, vz) || 1, rx = -vz / l, rz = vx / l, sh = Math.sin(this.yaw), ch = Math.cos(this.yaw);
    // forward and left of her, seen along the picture: how much each goes right, and how much toward you
    const fx = sh * rx + ch * rz, sx = ch * rx - sh * rz, fd = -(sh * vx + ch * vz) / l, sd = -(ch * vx - sh * vz) / l; const curl = P.curl * 5.2 + clamp(this.turn, -2, 2) * .28 * (this.go || 0);
    const bend = (p) => { let [x, y, z] = p; if (Math.abs(curl) > .02) { const R = 1 / curl, a = x * curl; const X = (R - z) * Math.sin(a), Z = R - (R - z) * Math.cos(a); x = X; z = Z; } if (P.shake) { const a = P.shake * .22, c = Math.cos(a), s = Math.sin(a), yy = y - .3; y = .3 + yy * c - z * s; z = yy * s + z * c; } return [x, y, z]; };
    const pr = (p) => { const q = bend(p); return [(q[0] * fx + q[2] * sx) * K, q[1] * K + (this.y || 0), q[0] * fd + q[2] * sd]; }, wide = Math.abs(fd); // wide: how much she faces you or away
    let n = 0, X0 = 9, X1 = -9, Y0 = 9, Y1 = -9; let tag = 0; const cap = (a, b, r0, r1, k, j = 0) => { a = pr(a); b = pr(b); r0 *= K; r1 *= K; const dl = Math.hypot(b[0] - a[0], b[1] - a[1]); if (dl < Math.abs(r0 - r1) * 1.25 + .003) { if (r1 > r0) { a = b; r0 = r1; } b = [a[0] + .003, a[1], a[2]]; r1 = r0; }
      U.A.value[n].set(a[0], a[1], b[0], b[1]); U.B.value[n].set(r0, r1, k * K, j ? j * K + tag * 10 : 0); X0 = Math.min(X0, a[0] - r0, b[0] - r1); X1 = Math.max(X1, a[0] + r0, b[0] + r1); Y0 = Math.min(Y0, a[1] - r0, b[1] - r1); Y1 = Math.max(Y1, a[1] + r0, b[1] + r1); return n++; };
    const slim = lerp(1, .60, wide * wide), { hx, hy, cx, cy } = P, mx = (hx + cx) / 2 - .035, my = lerp(hy, cy, .5) + .033 + P.loin; // greyhounds are narrow from the front
    // body: a deep chest, a tucked waist, strong hips
    cap([cx + .030, cy - .040, 0], [cx - .050, cy - .012, 0], .106 * slim, .092 * slim, .03, .03); cap([cx - .050, cy - .004, 0], [mx, my, 0], .084 * slim, .046 * slim, .09); cap([mx, my, 0], [hx, hy + .014, 0], .046 * slim, .062 * slim, .09); cap([hx, hy + .014, 0], [hx - .052, hy - .010, 0], .062 * slim, .046 * slim, .06);
    if (P.belly > .05) cap([cx + .02, Math.max(.098, cy - .10), 0], [hx - .02, Math.max(.096, hy - .10), 0], .094 * P.belly * lerp(1, .8, wide * wide), .090 * P.belly * lerp(1, .8, wide * wide), .06, .06);
    { const q = smooth(.30, .55, wide) * (1 - smooth(.80, .95, wide)) * (P.belly > .05 ? 0 : 1); if (q > .02) cap([cx - .05, cy - .110 + .06 * (1 - q), 0], [lerp(hx, cx, .25), lerp(hy, cy, .3) - .115 + .06 * (1 - q), 0], .056 * q, .050 * q, .06, .13); } // seen at an angle the tuck of the belly closes
    // neck, a long soft curve
    const ca = Math.cos(P.na), sa = Math.sin(P.na), n0 = [cx + .048, cy + .050, 0], gy = P.gy, side = (a) => Math.sin(gy) * a; const n1 = [n0[0] + (ca * .55 + .10) * P.nl * .52, n0[1] + (sa * .86) * P.nl * .56, side(.012)], hb = [n0[0] + ca * P.nl, n0[1] + sa * P.nl, side(.040)];
    cap([cx - .006, cy + .052, 0], n0, .044 * slim, .058 * slim, .08); cap(n0, n1, .058 * slim, .0385, .05); cap(n1, hb, .0385, .0335, .03);
    // head
    const hs = 1.13, chp = Math.cos(P.hp), shp = Math.sin(P.hp), cy_ = Math.cos(gy), sy_ = Math.sin(gy), cr = Math.cos(P.roll), sr = Math.sin(P.roll), o = [hb[0] + .012 * cy_, hb[1] + .030, hb[2]];
    const H = (x, y, z) => { x *= hs; y *= hs; z *= hs; const y1 = y * cr - z * sr, z1 = y * sr + z * cr, x2 = x * chp - y1 * shp, y2 = x * shp + y1 * chp; return [o[0] + x2 * cy_ - z1 * sy_, o[1] + y2, o[2] + x2 * sy_ + z1 * cy_]; };
    cap(H(-.008, .002, 0), H(.040, -.006, 0), .054 * hs * lerp(1, 1.07, wide), .041 * hs, .03, .025); cap(H(.040, -.009, 0), H(.152, -.027, 0), .037 * hs, .0185 * hs, .035);
    { const a = pr(H(-.008, .002, 0)), b = pr(H(.040, -.006, 0)), c = pr(H(.152, -.027, 0)); const h = U.hd.value; h[0].set(a[0], a[1], lerp(a[0], b[0], .5), lerp(a[1], b[1], .5)); h[1].set(b[0], b[1], c[0], c[1]); U.hdR.value.set(.056 * hs * K, .054 * hs * K, .037 * hs * K, .0185 * hs * K); }
    const E = P.ear, earP = [1, -1].map((s) => [H(lerp(-.024, -.014, E), .034, s * .034), H(lerp(-.062, -.030, E), lerp(.044, .076, E), s * lerp(.056, .062, E)), H(lerp(-.110, .002, E), lerp(.004, .060, E), s * lerp(.070, .096, E))]);
    earP.forEach((e) => { cap(e[0], e[1], .0250 * hs, .0180 * hs, .012, -.010); cap(e[1], e[2], .0180 * hs, .0060 * hs, .014); });
    // legs: a two-bone reach to where the foot is, and a small last bone that folds as it lifts
    const reach2 = (ax, ay, bx, by, a, b, s) => { const dx = bx - ax, dy = by - ay, D = clamp(Math.hypot(dx, dy), 1e-3, a + b - 1e-3), q = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1), h = Math.acos(q) * s, an = Math.atan2(dy, dx) + h; return [ax + Math.cos(an) * a, ay + Math.sin(an) * a]; };
    const line = (i, Q, W, z0, z1, x, y) => { const a = pr([Q[0], Q[1], z0]), b = pr([W[0], W[1], z1]), c = pr([x + .016, y, z1]), g = U.fleg.value; g[i * 2].set(a[0], a[1], b[0], b[1]); g[i * 2 + 1].set(b[0], b[1], c[0], c[1]); U.flegY.value = a[1] + .03 * K; }; const even = smooth(.82, .94, wide) * (1 - .75 * (this.go || 0)); const leg = (i, front) => { const s = i % 2 ? -1 : 1, z0 = s * (front ? .044 : .046), fy_ = P.f[i][1], fx_ = lerp(P.f[i][0], (P.f[i][0] + P.f[i ^ 1][0]) / 2, even), fo = P.foldK ? P.foldK[i] : 0, z1 = s * (front ? .044 : .044 + .040 * clamp(fo, 0, 1) * (1 - clamp(P.belly))), y0 = .0175 + fy_;
      const up = Math.max(0, -fo), flat = clamp(fo, 0, 1), farSide = tag === 1 || tag === 3, lay = clamp(fo - 1, 0, 1), st = clamp(fo - 2, 0, 1);
      if (front) { const S = [cx + .008, cy - .055], W = [fx_ + lerp(-.022, .055, up) - .100 * lay + .02 * st, y0 + lerp(.122, .098, up) * (1 - lay * .86) + .03 * st], Q = reach2(S[0], S[1], W[0], W[1], .150, .165, -1); Q[1] = Math.max(Q[1], .034);
        if (fd > 0) line(i, Q, W, z0, z1, fx_, y0); cap([S[0], S[1], z0], [Q[0], Q[1], z0], .040, .0225, .045, .040); cap([Q[0], Q[1], z0], [W[0], W[1], z1], .0215, .0128, .012); cap([W[0], W[1], z1], [fx_, y0, z1], .0128, .0118, .010); cap([fx_, y0, z1], [fx_ + lerp(.030, -.012, up), y0 - .002 - up * .022, z1], .0172, .0142, .012); }
      else { const S = [hx - .008, hy - .020], W = [fx_ + lerp(-.040, .012, up) - .085 * flat, y0 + lerp(.150, .140, up) * (1 - flat * .80)], Q = reach2(S[0], S[1], W[0], W[1], lerp(.172, .165, flat), .186, 1); const zq = z0 + s * .03 * flat; if (fd <= 0) line(i - 2, Q, W, zq, z1, fx_, y0);
        cap([S[0], S[1], z0 * .8], [Q[0], Q[1], zq], lerp(.056, farSide ? .050 : .074, flat) * lerp(1, .86, wide), lerp(.032, .052, flat), .05, .042); cap([Q[0], Q[1], zq], [W[0], W[1], z1], lerp(.0290, .046, flat), lerp(.0138, .022, flat), .020); cap([W[0], W[1], z1], [fx_, y0, z1], .0140, .0120, .010); cap([fx_, y0, z1], [fx_ + lerp(.032, -.010, up), y0 - .002 - up * .020, z1], .0178, .0145, .012); } };
    { const near = sd > 0 ? 0 : 1; for (const i of [0, 1, 2, 3]) { const a = i % 2 === near, b = (i < 2) === (fd > 0); tag = a && b ? 0 : a ? 2 : b ? 3 : 1; leg(i, i < 2); } tag = 0; } // which legs are drawn with her, and which softly behind: by side when you see her flank, by pair when she faces you or walks away
    // tail: thin, a soft J, up when she is glad
    { let x = hx - .080, y = hy - .002, z = 0, a = 3.98 - P.tail * 1.05, r = .0150; tag = 2; const bends = [.06, .10, .02, -.22, -.42, -.52]; for (let i = 0; i < 6; i++) { const L = .062, zz = Math.sin(P.wag) * (i + 1) * .011, x1 = x + Math.cos(a) * L, y1 = Math.max(.012, y + Math.sin(a) * L), z1 = z + zz, r1 = r * .80; cap([x, y, z], [x1, y1, z1], r, r1, .006, i ? 0 : -.026); x = x1; y = y1; z = z1; r = r1; a += bends[i] * (P.tail > .3 ? 1.1 : 1) - (P.tail < -.3 ? .10 : 0); } tag = 0; }
    U.n.value = n; const sat = clamp(P.foldK ? P.foldK[2] : 0); const down = Math.max(sat, clamp(P.belly || 0)); U.shutK.value = smooth(lerp(.58, .30, sat), lerp(.84, .56, sat), wide) * down; { const dt = clamp(time.value - (this.ft ?? -9), 0, 1); this.ft = time.value; if (wide > .946) this.fw = 1; else if (wide < .930) this.fw = 0; this.fk = lerp(this.fk ?? this.fw ?? 0, this.fw ?? 0, ease(22, dt)); U.faceK.value = smooth(.05, .95, this.fk); } const open = smooth(.984, .995, wide), band = smooth(.88, .95, wide) * (1 - open); const bel = clamp(P.belly || 0); U.flo.value = this.y || 0; U.flegR.value = lerp(1, 1.75, bel); U.flegY.value += .16 * K * bel; U.flegK.value = bel > .5 ? smooth(.965, .995, fd) * smooth(.5, .9, bel) * 1.15 * (1 - this.shut) : clamp(1 - bel * 2) * (fd > 0 ? 1.1 * smooth(.30, .50, wide) * sat : 0); U.gapK.value = .066 + .040 * sat + .100 * sat * smooth(.40, .62, wide); U.gapS.value = lerp(lerp(.088, .036, open) + .085 * band, .143, sat);
    // the face
    const see = (p, nx, nz) => { const c0 = pr(o), c1 = pr(p); void c0; const d = nx * fd + nz * sd; void c1; return smooth(-.12, .30, d); };
    const eyes = [1, -1].map((s) => { const p = pr(H(.034, .013, s * .0335)), nl = [cy_ * .42 - s * sy_ * .9, sy_ * .42 + s * cy_ * .9], f = nl[0] * fd + nl[1] * sd, open = smooth(-.16, .16, f); return [p[0], p[1], .0158 * hs * K, open * lerp(.62, 1, clamp(f * 1.3))]; }); U.eyeA.value.set(...eyes[0]); U.eyeB.value.set(...eyes[1]); void see;
    const np = pr(H(.168, -.0185, 0)), nf = cy_ * fd + sy_ * sd; U.nose.value.set(np[0], np[1], .0128 * hs * K, smooth(-.55, -.15, nf));
    { const lat = cy_ * sd - sy_ * fd, sg = lat > 0 ? 1 : -1, front = smooth(.55, .9, nf), a = pr(H(lerp(.128, .140, front), -.034, sg * lerp(.012, .020, front))), b = pr(H(lerp(.098, .150, front), -.036, sg * lerp(.018, 0, front))), c = pr(H(lerp(.074, .140, front), lerp(-.022, -.034, front), sg * lerp(.026, -.020, front))); U.mth.value[0].set(a[0], a[1], smooth(-.35, .1, nf + .35 * Math.abs(lat)), 0); U.mth.value[1].set(b[0], b[1], c[0], c[1]); }
    { const near = (cy_ * sd - sy_ * fd) > 0 ? 0 : 1, e = earP[near].map(pr), g = earP[1 - near].map(pr); U.ear.value[0].set(e[0][0], e[0][1], e[1][0], e[1][1]); U.ear.value[1].set(e[1][0], e[1][1], e[2][0], e[2][1]); U.ear.value[2].set(g[0][0], g[0][1], g[1][0], g[1][1]); U.ear.value[3].set(g[1][0], g[1][1], g[2][0], g[2][1]); const both = smooth(.45, .85, Math.abs(nf)); U.earR.value.set(.0250 * hs * K, .0180 * hs * K, .0060 * hs * K, 1 - both); this.earBoth = both; }
    { const m = [lerp(n1[0], hb[0], .30), lerp(n1[1], hb[1], .30), lerp(n1[2], hb[2], .30)], a = pr(n1), b = pr(hb); let dx = b[0] - a[0], dy = b[1] - a[1]; const q = Math.hypot(dx, dy) || 1; dx /= q; dy /= q; const c = pr(m), r = .040 * K; const low = smooth(.05, -.05, hb[1] - n0[1]), fr = cy_ * fd + sy_ * sd, hc = pr(o); U.hdK.value = low * smooth(.30, .70, fr); U.colK.value = 1 - smooth(.105 * K, .070 * K, Math.hypot(hc[0] - c[0], hc[1] - c[1])) * low * smooth(.2, .5, fr); U.neckl.value.set(c[0] - dy * r, c[1] + dx * r, c[0] + dy * r, c[1] - dx * r); }
    { const a = pr([n1[0] + .030, n1[1] - .030, 0]), b = pr([cx + .112, cy - .100, 0]); U.patch0.value.set(a[0], a[1], b[0], b[1]); U.patch1.value.set(lerp(.085, .070, wide) * K, smooth(-.7, .15, fd) * .86, 0, 0); }
    const m = pr(H(.158, -.040, 0)); this.mouth.set(this.pos.x + rx * m[0], this.pos.y + m[1], this.pos.z + rz * m[0]); this.nosePt = np;
    const pad = .13 * K; U.box.value.set(X0 - pad, Math.min(Y0, 0) - .05, X1 + pad, Y1 + pad); this.box = [X0, Y0, X1, Y1];
    const e = this.mesh.matrix.elements; e[0] = rx; e[1] = 0; e[2] = rz; e[3] = 0; e[4] = 0; e[5] = 1; e[6] = 0; e[7] = 0; e[8] = -rz; e[9] = 0; e[10] = rx; e[11] = 0; e[12] = this.pos.x; e[13] = this.pos.y; e[14] = this.pos.z; e[15] = 1; this.mesh.matrixWorldNeedsUpdate = true;
  }
}
