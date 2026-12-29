// ============================================================================
//  TEN NEW LOOKS (2026-12-28), a tab of the glasses case for the developer only. The owner: "be creative and have a new glasses tab in the dev
//  mode ... all unique but not visually cluttered, you have to make sense of the details and also it cant be altering it too much".
//  Here: the pairs (TEN, added to core.js STYLES as the Lab's are: never found, never counted, not worn again after a reload), their frames and
//  lenses (TEN_LOOK, glasses.js), their pictures (TEN_FS: a compositor of its own, modes 300 and up, built by core.js when the tab opens and not
//  before), and what each needs of the hour (tenTod).
// ============================================================================
import * as THREE from 'three';

/* what the compositor needs past the others' uniforms. tnK: x the darkest and y the brightest light of this hour's picture (the light is read between
   them, so a night is as readable as a noon), z the picture's height over 900 (lines keep their width on any screen), w how much of a trail lies on the ground (what she smells, the way home). tnM: xy where Miko
   stands, z the hue kept (One colour), w the height of the ground she stands on (in the flat, its floor) */
export const TENU = { tnK: { value: new THREE.Vector4(0.1, 1, 1, 0) }, tnM: { value: new THREE.Vector4() } };

const N1 = [0.5, 0.3, 0, 0];/* the leaves' and roofs' shade a look takes (core.js natL), none on the light setting */
const st = (name, mode, o = {}) => Object.assign({ name: name + ' · new', mode, pal: 0, mix: 0, fig: 0, vibe: 'moon', tod: 'ten', lab: 1, ten: 1, nat: N1 }, o);
export const TEN = [
  st('PAPER TOWN', 300),
  st('ONE COLOUR', 301, { alts: 4, chance: 1 }),
  st('ENAMEL', 302),
  st('MIST', 303),
  st('HIGH WATER', 304),
  st('HARD LIGHT', 305),
  st('STORYBOOK', 306, { mask: 1, white: 1 }),
  st('POSTCARD', 307),
  st('BLUE CHINA', 308, { mask: 1, white: 1 }),
  st('GOUACHE', 309),
];
/* the hue One colour keeps, one by one: red, yellow, green, blue */
const HUES = [0.985, 0.125, 0.36, 0.58];

/* each frame, before the picture (core.js lookTOD): the hour's shares in lk (x day, y golden hour, z night, w indoors) and the light's range */
let ind = 0;
export function tenTod(T, u, F, S, st, alt, fx, fz, on, fy) {
  const d = on ? Math.min(1, Math.max(0, T.d + 0.7 * T.g + 0.2 * T.b)) : 1, inn = S.indoor && !S.vibeOut ? 1 : 0; ind += (inn - ind) * 0.12; if (Math.abs(inn - ind) < 0.004) ind = inn;
  u.lk.value.set(d, on ? Math.min(1, T.g * 1.1) : 0, on ? Math.min(1, T.n + 0.6 * T.b) : 0, ind);
  let lo = 0.02 * T.n + 0.03 * T.b + 0.07 * T.g + 0.13 * T.d, hi = 0.82 * T.n + 0.8 * T.b + 0.85 * T.g + 1.15 * T.d;
  lo += (0.035 - lo) * ind; hi += (0.95 - 0.1 * d - hi) * ind;/* (the flat: lamps and windows, one range at every hour) */
  TENU.tnK.value.x = lo; TENU.tnK.value.y = hi; TENU.tnK.value.w = S.indoor ? 0 : Math.max(window.__scent && window.__scent.k || 0, window.__walkhome && window.__walkhome.k || 0); TENU.tnM.value.set(fx, fz, HUES[alt % HUES.length], fy || 0);
  if (st && st.white) { F.uMode.value.set(1, 0.3, 1, 0); F.uInk.value.setRGB(0.01, 0.01, 0.014); F.uRim.value.w = 0; }/* (people and animals white with a pen line, as Nuit claire has them) */
}
/* the colour a flat's lamp takes over in each look (core.js ACCENT) */
export const TEN_ACC = { 301: [1, 0, 0],/* (its own way: the hue kept is the lamp's) */ 306: [1.0, 0.79, 0.2], 308: [0.96, 0.8, 0.46] };

/* ---------------------------------------------------------------- the pictures */
export const TEN_FS = `
  uniform vec4 tnK,tnM;
  float fbm(vec2 p){return vn(p)*0.5+vn(p*2.03+7.1)*0.3+vn(p*4.07+3.3)*0.2;}
  /* the light 0..1 as this hour's picture has it (tnK), with a soft shoulder */
  float lvl(float L){float x=max(L-tnK.x,0.0)/max(tnK.y-tnK.x,1e-3);return clamp((1.0-exp(-2.2*x))/0.936,0.0,1.0);}
  float MK=0.0,MKB=0.0;/* (Miko herself: under a lamp by night she would burn out, so she is read without her glow and a little lower. MKB: her body only, not the ground under her) */
  vec3 raw(vec2 uv){return 1.0-exp(-(texture2D(tS,uv).rgb*(1.0-0.3*MK*lk.z)+texture2D(tB,uv).rgb*bloom*1.25*(1.0-MK))*1.5);}
  /* the picture softened a little, r pixels round */
  vec3 tm1(vec2 uv,vec3 g,float e){return 1.0-exp(-(texture2D(tS,uv).rgb*e+g)*1.5);}
  vec3 soft5(vec2 uv,float r){vec2 o=px*r;vec3 g=texture2D(tB,uv).rgb*bloom*1.25*(1.0-MK);float e=1.0-0.3*MK*lk.z;/* (the glow is soft already: read once) */return (tm1(uv,g,e)*2.0+tm1(uv+vec2(o.x,o.y),g,e)+tm1(uv+vec2(-o.x,o.y),g,e)+tm1(uv+vec2(o.x,-o.y),g,e)+tm1(uv-o,g,e))/6.0;}
  /* where shapes part (x) and where a face turns (y: under 0 a corner toward the eye, over 0 a hollow), from one cross of depth reads; z: over 0 this side is the nearer */
  vec3 shape(vec2 uv,float w){vec2 o=px*max(1.0,floor(w+0.5));/* (whole pixels: the depth is read point by point) */float d0=lin(uv),dl=lin(uv-vec2(o.x,0.)),dr=lin(uv+vec2(o.x,0.)),dd=lin(uv-vec2(0.,o.y)),du=lin(uv+vec2(0.,o.y));
    float md=max(d0,0.5),far=max(max(dl,dr),max(dd,du)),near=min(min(dl,dr),min(dd,du)),j=max(far-d0,d0-near)/md,i0=1.0/d0,cx=(1.0/dl+1.0/dr-2.0*i0)/o.x*d0,cy=(1.0/du+1.0/dd-2.0*i0)/o.y*d0;
    return vec3(smoothstep(0.04,0.07,j),abs(cx)>abs(cy)?cx:cy,smoothstep(0.04,0.09,(far-d0)/md));}
  float line(vec3 s){return max(s.x,smoothstep(0.8,1.6,abs(s.y)));}
  /* the ground draws no line of its own: far off every row of setts would */
  float gline(vec3 s,vec3 wn){return line(s)*(1.0-0.92*smoothstep(0.7,0.92,wn.y));}
  /* a sheet's shadow on what lies behind it: what is nearer, up and to the left */
  float castS(vec2 uv,float d0,float r){float s=0.0;for(int i=1;i<=6;i++){float t=float(i)/6.0,dq=lin(uv+vec2(-0.75,1.0)*px*r*t);s=max(s,smoothstep(0.03,0.09,(d0-dq)/max(min(d0,900.0),0.5))*(1.0-t*0.8));}return s;}
  /* on a surface, metres along it and up it: a pattern that stays put on the walls and the ground */
  vec2 surf(vec3 wp,vec3 wn){return wn.y>0.7?wp.xz:vec2(dot(wp.xz,normalize(vec2(-wn.z,wn.x)+1e-5)),wp.y);}
  /* the figures of the white looks: white, their pen lines and faces in ink, one thin line round them, a memory lets the town through. a: how much */
  vec4 whites(vec3 ink,float w){if(fig(vUv)<0.5)return vec4(0.0);vec4 k=texture2D(tM,vUv);float ik=k.r>0.5&&k.g<0.5?smoothstep(0.3,0.7,k.b):1.0-smoothstep(0.012,0.03,dot(texture2D(tS,vUv).rgb,vec3(0.333)));
    float gm=k.g>0.04&&k.g<0.45?mix(0.3,0.75,clamp((k.g-0.06)/0.3,0.0,1.0)):1.0,fe=0.0;for(int i=0;i<4;i++){float a=float(i)*1.5708;fe=max(fe,1.0-fig(vUv+vec2(cos(a),sin(a))*px*w));}
    return vec4(mix(vec3(0.975,0.972,0.955)*(1.0-(k.r>0.5&&k.g<0.5?min(k.b,0.2):0.0)),ink,max(ik,fe)),gm);}
  /* flat clouds in the sky by the way one looks: how deep in a cloud, over 0 inside */
  float cloud(vec3 vd,float n){vec2 p=vec2(atan(vd.x,-vd.z)*2.2,max(vd.y,0.0)*7.0);return fbm(p)*0.75+fbm(p*2.3+4.0)*0.25-0.5-max(vd.y,0.0)*n;}
  /* round even stars, r their size */
  float stars(vec3 vd,float r,float n){vec2 s=vec2(atan(vd.x,-vd.z)*46.0,vd.y*46.0),i=floor(s),f=fract(s)-0.5;float h=h21(i);f-=(vec2(h21(i+3.1),h21(i+7.7))-0.5)*0.5;float R=r*(0.5+fract(h*13.0));return step(1.0-n,h)*(1.0-smoothstep(R*0.7,R,length(f)))*smoothstep(0.03,0.12,vd.y);}
  /* the water's mirror: the ray goes on when it slips behind something thin, so an awning or a lamp post tears no hole in the picture */
  float mir(vec3 P0,vec3 rv,float d0,out vec2 ruv){float t=0.2+d0*0.025,tp=0.0;/* (far off it starts further on) */ruv=vec2(0.5);vec2 iv=0.5/vec2(tanH*px.y/px.x,tanH);if(rv.z>0.5)return 0.0;for(int i=0;i<8;i++){vec3 P=P0+rv*t;if(P.z>-0.05)break;vec2 u=P.xy/(-P.z)*iv+0.5;if(u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0)break;
    float dz=-P.z-lin(u);if(dz>0.02&&dz<0.35+(t-tp)*1.15){float a=tp,b=t;for(int k=0;k<4;k++){float m=(a+b)*0.5;vec3 Q=P0+rv*m;if(-Q.z>lin(Q.xy/(-Q.z)*iv+0.5))b=m;else a=m;}vec3 Q=P0+rv*b;ruv=Q.xy/(-Q.z)*iv+0.5;return smoothstep(1.0,0.86,max(abs(ruv.x-0.5),abs(ruv.y-0.5))*2.0);}tp=t;t+=0.25+t*0.6;}return 0.0;}
  /* High water: its sky, by the way one looks (the water asks for it too), and its colours */
  vec3 hsky(vec3 v,float day,float gh,float nt,float mo){float h=max(v.y,0.0);vec3 lo=mix(mix(vec3(0.17,0.25,0.43),vec3(0.93,0.96,0.95),day),vec3(1.0,0.82,0.66),gh),hi=mix(mix(vec3(0.025,0.045,0.14),vec3(0.36,0.64,0.83),day),vec3(0.47,0.47,0.72),gh);
    vec3 r=mix(lo,hi,smoothstep(0.0,0.5,h));float cl=0.0,sr=0.0;if(mo>=0.0)cl=smoothstep(-0.05,0.13,cloud(v,0.3));else if(nt<0.7)cl=smoothstep(0.5,0.72,vn(vec2(atan(v.x,-v.z)*4.4,h*12.0)))*(1.0-h);if(nt>0.01)sr=stars(v,0.14,0.06)*nt*(1.0-cl);/* (the water asks for less: one soft cloud, by night none) */r=mix(r,mix(mix(vec3(0.16,0.21,0.38),vec3(1.0,0.995,0.98),day),vec3(1.0,0.74,0.62),gh),cl*0.8);return mix(r,vec3(1.0,0.96,0.86),max(mo,sr));}
  vec3 hwC(vec3 c,float l,float day,float gh,float nt,float inn){float L=lum(c);vec3 o=max(mix(vec3(1.0),c/max(L,0.02),1.12),0.0);float g=mix(l,l*l*(3.0-2.0*l),0.35);g*=mix(1.0,0.7,nt*(1.0-inn));vec3 r=clamp(o*g,0.0,1.0);r=mix(r,r+vec3(0.0,0.02,0.06),nt*(1.0-inn)*(1.0-g));return mix(mix(vec3(0.05,0.075,0.11),vec3(0.03,0.04,0.08),nt),vec3(1.0),r);}
  /* signs, paintings and screens keep their own colours: core.js sgKeep and kpCol to the letter, but for the picture's sharp read (cs), which main has made already: read anew for each, it made every
     look here cost 0.3 to 0.4 ms more, on every pixel (the program's length counts, not what runs) */
  vec3 keep10(vec3 col,float vg,vec3 cs){if(sgK<0.001&&kpOn<0.5)return col;bool kp=false;if(texture2D(tS,vUv).a<2048.0){vec4 m=texture2D(tM,vUv);if(m.g<0.5||m.r>0.5||sgn(vUv)<0.5)return col;kp=m.b>0.5&&kpOn>0.5;if(!kp&&sgK<0.001)return col;}
    vec2 o=px*(kp?1.0:1.5);vec2 u1=vUv+vec2(o.x,0.0),u2=vUv-vec2(o.x,0.0),u3=vUv+vec2(0.0,o.y),u4=vUv-vec2(0.0,o.y);vec3 gl=texture2D(tB,vUv).rgb*bloom;
    if(kp){float e=(kpM(u1)+kpM(u2)+kpM(u3)+kpM(u4))*0.25,D=clamp(kpOn-1.0,0.0,1.0);vec3 c=cs+gl*(1.0-0.8*D)*1.25;float mx=max(c.r,max(c.g,c.b));if(mx>lmpK.x)c*=mix((lmpK.x*(1.0+lmpK.y*log(mx/lmpK.x)))/mx,1.0,D);
      vec3 sh=agx(pow(max(c,vec3(0.0)),vec3(2.2))*rlT.x),L3=vec3(dot(sh,vec3(0.299,0.587,0.114)));float gn=smoothstep(1.04,1.4,sh.g/max(max(sh.r,sh.b),0.004)),bs=sh.b/max(max(sh.r,sh.g*0.94),0.004),bn=smoothstep(1.02,1.16,bs)*(1.0-smoothstep(2.4,3.0,bs));
      sh=mix(sh,mix(L3,sh,0.5)*vec3(1.1,1.0,0.94),gn);sh=mix(sh,mix(L3,sh,0.4),bn);float bk=smoothstep(1.7,2.6,sh.r/max(sh.g,0.004))*smoothstep(1.05,1.4,sh.g/max(sh.b,0.004))*(1.0-smoothstep(0.72,0.95,sh.r));sh=mix(sh,mix(L3,sh,0.6)*vec3(1.03,1.0,0.98),bk);
      c=mix(sh*mix(vec3(0.97,0.99,1.03),vec3(1.0),smoothstep(0.1,0.6,L3.r)),sh,D)*mix(vg,1.0,mix(0.45,0.75,D));return mix(col,c,mix(0.6,1.0,smoothstep(0.0,1.0,e)));}
    float e=(sgn(u1)+sgn(u2)+sgn(u3)+sgn(u4))*0.25;vec3 tc=1.0-exp(-(cs+gl*0.3)*1.5);tc=mix(tc,todG(tc),0.3)*mix(1.0,vg,0.5);return mix(col,tc,sgK*mix(0.5,1.0,e));}
  void main(){
    vec2 fc=gl_FragCoord.xy;float k=max(1.0,1.0/(px.y*900.0));vec3 cs=sS(vUv),b=texture2D(tB,vUv).rgb*bloom;vec3 c0=1.0-exp(-(cs+b*1.25)*1.5),c=c0;
    vec2 q=vUv-0.5;float vig=1.0-dot(q,q)*0.9,d0=lin(vUv);bool sky=d0>cfar*0.5;vec3 P0=vpos(vUv),vd=normalize(camRot*P0),wp=camPos+camRot*P0;float m=mode-300.0;
    if(!sky){MK=1.0-smoothstep(0.55,0.8,length(wp.xz-tnM.xy));if(MK>0.0){c0=c=raw(vUv);b*=1.0-MK;MKB=MK*smoothstep(0.03,0.1,wp.y-tnM.w);}}vec3 col=c;
    if(!sky)c=natL(c,vUv,d0);vec3 shK=c/max(c0,vec3(1e-3));
    float day=lk.x,gh=lk.y,nt=lk.z,inn=lk.w,L=lum(c),l=lvl(L),bl=lum(b);vec3 own=c/max(L,0.02);
    float mx=max(c.r,max(c.g,c.b)),wh=clamp((c.r-c.b)/max(mx,1e-3),0.0,1.0),bw=clamp((b.r-b.b)/max(max(b.r,b.g),1e-3),0.0,1.0);
    /* warm light: a lamp's pool, a lit window (by night and at home) */
    float wm=max(smoothstep(0.2,0.5,wh)*smoothstep(0.12,0.4,mx),max(smoothstep(0.14,0.5,bl)*smoothstep(0.15,0.6,bw)*0.8,smoothstep(0.3,0.7,bl)*smoothstep(0.8,0.95,l)))*(1.0-MK)*max(nt,inn)*(sky?0.0:1.0);if(m<5.5||m>8.5||(m>6.5&&m<7.5))wm*=1.0-0.72*inn;/* (at home every lamp is warm: the walls keep their colours) */
    float lamp=0.0;if(accN>0.5&&!sky){vec3 cp=c-dot(c,vec3(0.299,0.587,0.114));cp/=max(length(cp),1e-3);for(int i=0;i<4;i++){if(float(i)>accN-0.5)break;vec3 q=i==0?accC0:i==1?accC1:i==2?accC2:accC3;q-=dot(q,vec3(0.299,0.587,0.114));lamp=max(lamp,dot(cp,q)/max(length(q),1e-3));}lamp=smoothstep(0.55,0.85,lamp)*smoothstep(0.15,0.4,satOf(c))*accA.w*(1.0-MK);}/* (a colour picked for the flat's lamps: where it falls) */
    if(m>5.5&&m<8.5)wm=max(wm,lamp*smoothstep(0.12,0.4,l));
    float moon=sky?smoothstep(0.55,0.8,lum(cs)):0.0;
    if(m<0.5){ // PAPER TOWN: every shape a sheet of coloured paper, its shadow on the sheet behind it, a cut edge catching the light; by night the lamps shine through from the back
      vec3 pc;float sh=castS(vUv,d0,13.0*k);
      if(sky){float h=vd.y,az=atan(vd.x,-vd.z);pc=mix(vec3(0.985,0.93,0.82),vec3(0.95,0.72,0.5),gh);vec3 top=mix(vec3(0.42,0.68,0.8),vec3(0.55,0.5,0.68),gh);pc=mix(vec3(0.93,0.56,0.42),pc,day);top=mix(vec3(0.15,0.075,0.2),top,day);vec3 lo=pc;
        /* four sheets of sky, each cut in long scallops */
        for(int i=0;i<4;i++){float fi=float(i),e=0.1+fi*0.13+0.035*abs(sin(az*(5.0-fi*0.7)+fi*1.7))+0.02*abs(sin(az*(11.0+fi)+fi*4.0)),dd=h-e,t=(fi+1.0)/4.0;pc=mix(pc,pc*0.8,smoothstep(-0.035,0.0,dd)*step(dd,0.0)*0.8);pc=mix(pc,mix(lo,top,t),smoothstep(0.0,fwidth(h)*1.5,dd));}
        pc=mix(pc,vec3(1.0,0.95,0.8),max(moon,stars(vd,0.2,0.05)*nt));pc*=1.0-sh*0.42;}
      else{vec3 a=soft5(vUv,1.6*k)*shK;float la=pow(lvl(lum(a)),mix(1.0,0.72,nt*(1.0-inn)));vec3 ch=pow(max(a/max(lum(a),0.03),0.0),vec3(0.85));float s=0.2+0.2*smoothstep(0.14,0.2,la)+0.24*smoothstep(0.36,0.44,la)+0.27*smoothstep(0.62,0.72,la);
        pc=clamp(ch*s,0.0,1.0)*vec3(1.03,1.0,0.95)+0.035;vec3 np=mix(vec3(0.085,0.03,0.12),vec3(0.78,0.5,0.62),s)*mix(vec3(1.0),ch,0.5)*mix(0.62,1.0,smoothstep(6.0,55.0,d0));pc=mix(pc,np,nt*(1.0-inn)*(1.0-0.75*MKB));/* (Miko is paper of her own colour by night too) */
        pc=mix(pc,mix(mix(vec3(0.93,0.55,0.43),vec3(0.8,0.88,0.92),day),vec3(0.95,0.8,0.66),gh*0.7),(1.0-exp(-d0*mix(0.0045,0.009,nt*(1.0-inn))))*0.66);
        pc*=1.0-0.3*smoothstep(0.08,0.22,(lum(a)-L)/max(lum(a),0.04))*(1.0-smoothstep(25.0,70.0,d0));vec3 e=shape(vUv,1.0*k);pc*=1.0-sh*mix(0.5,0.62,nt);pc=mix(pc,pc*1.25+0.07,e.z*0.75*(1.0-smoothstep(120.0,300.0,d0)));
        vec3 gl=mix(vec3(1.0,0.66,0.26),vec3(1.0,0.9,0.62),smoothstep(0.35,0.75,l));pc=mix(pc,gl*(0.62+0.42*l),wm*0.85);}
      col=pc*(0.985+0.02*vn(fc*0.8/k))*mix(1.0,vig,0.5);}
    else if(m<1.5){ // ONE COLOUR: the town in silver, one hue left in it
      float g=pow(mix(l,l*l*(3.0-2.0*l),0.45),1.0+0.8*nt*(1.0-inn)),h=hueOf(c),s=satOf(c),dh=abs(fract(h-tnM.z+0.5)-0.5);float w=tnM.z<0.2?0.045:tnM.z>0.9?0.05:0.1;
      float kp=(1.0-smoothstep(w,w*1.7,dh))*smoothstep(0.22,0.42,s)*smoothstep(0.02,0.08,L);if(accN>0.5)kp=mix(kp,lamp,accA.w);if(sky&&tnM.z>0.5&&tnM.z<0.7)kp=max(kp,day*smoothstep(0.0,0.35,vd.y)*0.8);
      if(!sky)kp=max(kp,MKB*smoothstep(0.1,0.2,s));/* (Miko keeps her own coat, whatever the hue) */
      col=mix(vec3(0.015,0.016,0.02),vec3(0.96,0.955,0.94),g);col=mix(col,clamp(mix(vec3(l),own*l,1.55),0.0,1.0),kp);col*=vig;}
    else if(m<2.5){ // ENAMEL: smooth coloured enamel poured between thin gold wires, a gloss that slides over it
      vec3 GO=mix(vec3(0.62,0.42,0.16),vec3(1.0,0.88,0.56),0.5+0.5*sin(dot(wp,vec3(0.5,0.9,0.4))+vd.x*5.0));
      if(sky){float h=max(vd.y,0.0);vec3 lo=mix(mix(vec3(0.16,0.2,0.46),vec3(0.62,0.84,0.84),day),vec3(0.95,0.62,0.4),gh),hi=mix(mix(vec3(0.03,0.05,0.2),vec3(0.1,0.36,0.66),day),vec3(0.36,0.26,0.52),gh);col=mix(lo,hi,smoothstep(0.0,0.5,h));
        float cl=cloud(vd,0.55),fw=fwidth(cl);col=mix(col,mix(mix(vec3(0.14,0.18,0.42),vec3(0.97,0.95,0.88),day),vec3(1.0,0.84,0.64),gh),smoothstep(0.0,fw,cl));col=mix(col,GO*mix(0.8,1.0,day),1.0-smoothstep(fw*0.8,fw*1.8,abs(cl)));
        col=mix(col,vec3(1.0,0.88,0.56),max(moon,stars(vd,0.22,0.045)*nt*step(cl,0.0)));}
      else{vec3 a=soft5(vUv,2.0*k)*shK;float la=lvl(lum(a)),s=satOf(a);vec3 ch=max(mix(vec3(1.0),a/max(lum(a),0.02),1.35),0.0);float t=(0.12+0.2*smoothstep(0.1,0.17,la)+0.24*smoothstep(0.32,0.42,la)+0.26*smoothstep(0.6,0.74,la))*mix(1.0,0.72,nt*(1.0-inn));
        vec3 nu=mix(mix(vec3(0.05,0.08,0.2),vec3(0.26,0.42,0.6),smoothstep(0.1,0.42,t)),vec3(0.96,0.93,0.85),smoothstep(0.42,0.82,t));nu=mix(nu,mix(mix(vec3(0.075,0.015,0.05),vec3(0.35,0.04,0.11),smoothstep(0.08,0.4,t)),vec3(0.86,0.6,0.52),smoothstep(0.42,0.78,t)),nt*(1.0-inn));col=mix(nu,clamp(ch*t*1.08,0.0,1.0),smoothstep(0.1,0.42,s)*0.85);
        col*=1.0-0.22*smoothstep(0.08,0.22,(lum(a)-L)/max(lum(a),0.04))*(1.0-smoothstep(22.0,60.0,d0));
        vec3 n=vnrm(vUv),wn=camRot*n,r=reflect(vd,wn);float fr=pow(1.0-max(dot(-vd,wn),0.0),4.0),sp=pow(max(dot(r,normalize(vec3(0.35,0.55,0.5))),0.0),14.0);
        col=mix(col,mix(vec3(0.2,0.28,0.55),mix(vec3(0.75,0.9,0.95),vec3(1.0,0.8,0.6),gh),day),fr*0.3*(1.0-smoothstep(60.0,200.0,d0)));col+=vec3(1.0,0.97,0.9)*sp*0.16*(0.35+0.65*day);
        col=mix(col,vec3(1.0,0.74,0.3)*(0.7+0.4*la),wm*0.6);
        float e=gline(shape(vUv,0.9*k),wn)*(1.0-0.88*smoothstep(18.0,95.0,d0))*(1.0-0.65*isGreen(cs));col=mix(col,GO*mix(0.75,1.0,day),e*0.9);}
      col*=mix(1.0,vig,0.6);}
    else if(m<3.5){ // MIST: colour only round Miko; past her the town goes pale in the mist, one shape behind another
      float dm=length(wp.xz-tnM.xy),nr=1.0-smoothstep(9.0,30.0,dm);vec3 M=mix(mix(vec3(0.2,0.26,0.36),vec3(0.86,0.885,0.88),day),vec3(0.98,0.85,0.72),gh),D=mix(mix(vec3(0.03,0.05,0.1),vec3(0.3,0.37,0.43),day),vec3(0.42,0.33,0.42),gh);
      if(inn>0.5){M=mix(vec3(0.52,0.53,0.6),vec3(0.9,0.905,0.89),day);D=M*0.42;nr=1.0-smoothstep(1.0,3.2,dm);}/* (in the flat it stands in the far rooms) */
      if(sky){float h=max(vd.y,0.0);col=mix(M*1.03,mix(vec3(0.07,0.1,0.18),mix(vec3(0.7,0.78,0.82),vec3(0.72,0.66,0.74),gh),day),smoothstep(0.02,0.6,h));col=mix(col,vec3(1.0,0.97,0.88),moon*0.8);col+=vec3(1.0,0.9,0.7)*exp(-dot(vUv-sunUV,vUv-sunUV)*9.0)*0.22*day*sunOn;}
      else{float f=1.0-exp(-max(dm-8.0,0.0)/95.0);f*=mix(1.0,0.82,smoothstep(0.0,45.0,wp.y-camPos.y));if(inn>0.5)f=0.8*smoothstep(0.9,5.2,dm);vec3 fc2=mix(D,M,mix(l,1.0,f*0.86));fc2=mix(fc2,fc2*mix(vec3(1.0),own,0.5),(1.0-f)*0.35);
        float ln=l*mix(1.0,0.74,nt*(1.0-inn));vec3 nc=clamp(mix(vec3(ln),own*ln,1.18),0.0,1.0);nc=mix(nc,nc*nc*(3.0-2.0*nc),0.25);col=mix(fc2,nc,nr);col=mix(col,vec3(1.0,0.8,0.5)*(0.7+0.4*l),wm*mix(0.75,0.25,nr)*(1.0-inn*0.5));}
      col+=(1.0-exp(-b*0.6))*vec3(1.0,0.78,0.5)*nt*0.32;col*=mix(1.0,vig,0.7);}
    else if(m<4.5){ // HIGH WATER: a hand of still water over all the hard ground, the houses, the lamps and the sky upside down in it
      vec3 up=vec3(0.0,1.0,0.0);
      if(sky)col=hsky(vd,day,gh,nt,moon);
      else{col=hwC(c,l,day,gh,nt,inn);
        float gd=(1.0-smoothstep(110.0,170.0,d0))*smoothstep(waterY+0.45,waterY+0.8,wp.y-d0*0.004)*(inn>0.5?1.0:step(wp.y,camPos.y-0.3+0.08*max(d0-4.0,0.0)));/* (the square climbs away from the eye) */vec3 wn=up;if(gd>0.01){wn=camRot*vnrm(vUv);gd*=smoothstep(0.8,0.93,wn.y);if(gd>0.01)gd*=step(-8.0,texture2D(tS,vUv).a)*(1.0-0.85*isGreen(cs));}/* (what can hold no water is not asked further) */
        if(inn>0.5){float hf=wp.y-tnM.w,lo=(1.0-smoothstep(0.0,2.3,hf))*step(-0.3,hf)*(1.0-MKB);gd=smoothstep(0.075,0.05,hf)*step(-0.3,hf)*smoothstep(0.35,0.6,wn.y);col=mix(col,mix(vec3(0.1,0.5,0.6),vec3(0.52,0.86,0.9),day)*(0.3+0.95*l),lo*0.68);/* (the water's light on the foot of the walls) */
          float wl=1.0-smoothstep(0.012,0.022,abs(hf-0.075));col=mix(col,col*vec3(0.5,0.72,0.78),(1.0-smoothstep(0.07,0.08,hf))*(1.0-gd));col=mix(col,vec3(0.86,0.96,0.97)*mix(0.7,1.0,day),wl*0.55*(1.0-gd)*(1.0-MK)*step(d0,9.0));}/* (and its edge along them) */
        if(gd>0.01){float df=length(wp.xz-tnM.xy);float v1=vn(wp.xz*0.9)-0.5;vec2 rp=vec2(v1,-v1)*0.005;
          float rg=smoothstep(1.7,0.5,df)*smoothstep(0.25,0.45,df)*(1.0-0.5*inn);rp+=(wp.xz-tnM.xy)/max(df,0.1)*sin(df*17.0-uTime*3.2)*0.03*rg;/* (the rings round Miko's paws, the only thing that moves) */
          vec3 nw=normalize(vec3(rp.x,1.0,rp.y)),rv=reflect(normalize(P0),nw*camRot);vec2 ru;float hit=mir(P0,rv,d0,ru);vec3 rw=camRot*rv;
          vec3 rs=mix(vec3(0.15,0.2,0.28),vec3(0.8,0.87,0.88),day);/* (in the flat: the ceiling, where the picture has none) */if(inn<0.5&&(hit<0.995||lin(ru)>=cfar*0.5))rs=hsky(normalize(vec3(rw.x,max(rw.y,0.02),rw.z)),day,gh,nt,-1.0);
          if(hit>0.003){vec2 r1=clamp(ru,vec2(0.002),vec2(0.996)),dy=vec2(0.0,px.y*1.6*k);vec3 gb=texture2D(tB,r1).rgb*bloom*1.25,rc=(tm1(r1+dy,gb,1.0)+tm1(r1-dy,gb,1.0))*0.5;float ld=lin(ru);if(ld<cfar*0.5)rs=mix(rs,hwC(rc,lvl(lum(rc)),day,gh,nt,inn),hit);}
          float cs1=clamp(dot(-vd,up),0.0,1.0),fr=inn>0.5?mix(0.4,0.95,pow(1.0-cs1,1.6)):mix(0.22,0.92,pow(1.0-cs1,2.2));
          vec3 fl=col;if(inn>0.5){fl=soft5(vUv,5.0*k)*shK;fl=hwC(fl,lvl(lum(fl)),day,gh,nt,inn);}vec3 bd=fl*mix(mix(vec3(0.5,0.62,0.74),vec3(0.62,0.76,0.78),day),vec3(0.5,0.74,0.8),inn);/* (the paving under the water) */
          col=mix(col,mix(bd,rs*mix(vec3(0.93,0.97,1.0),vec3(1.0),nt),fr),gd);}
        col=mix(col,mix(mix(vec3(0.13,0.19,0.34),vec3(0.8,0.89,0.92),day),vec3(0.99,0.8,0.68),gh),(1.0-exp(-d0*0.0035))*0.6);}
      col*=mix(1.0,vig,0.5);}
    else if(m<5.5){ // HARD LIGHT: a graphic novel's page: flat light, flat shade, black where it is deepest; the joints and sills kept as one darker tone
      vec3 BK=vec3(0.04,0.045,0.08);
      if(sky){float h=max(vd.y,0.0);col=mix(mix(vec3(0.03,0.095,0.115),vec3(0.42,0.7,0.74),day),vec3(0.95,0.5,0.27),gh);vec3 c2=mix(mix(vec3(0.05,0.17,0.185),vec3(0.95,0.92,0.82),day),vec3(0.99,0.72,0.42),gh);col=mix(col,c2,smoothstep(0.0,fwidth(vd.y)*2.0+0.002,cloud(vd,0.7)));col=mix(col,vec3(0.97,0.92,0.74),max(moon,stars(vd,0.16,0.03)*nt));}
      else{vec3 a=soft5(vUv,2.2*k)*shK,wn=camRot*vnrm(vUv);float A=lum(a),la=lvl(A)*mix(1.0,0.8,nt*(1.0-inn)),h=hueOf(a),s=smoothstep(0.16+0.16*inn,0.4+0.26*inn,satOf(a)),up=smoothstep(0.6,0.85,wn.y),n1=nt*(1.0-inn)*(1.0-0.85*MKB);
        vec3 LT=mix(vec3(0.97,0.92,0.8),vec3(0.94,0.86,0.72),up),MD=mix(vec3(0.66,0.65,0.67),vec3(0.6,0.59,0.63),up),DK=vec3(0.31,0.36,0.47);
        vec3 lt=h<0.06||h>0.92?vec3(0.86,0.36,0.27):h<0.1?vec3(0.9,0.54,0.34):h<0.19?vec3(0.96,0.75,0.4):h<0.45?vec3(0.55,0.67,0.38):h<0.7?vec3(0.44,0.66,0.77):h<0.84?vec3(0.66,0.57,0.82):vec3(0.84,0.52,0.62);
        vec3 dk=h<0.06||h>0.92?vec3(0.42,0.13,0.17):h<0.1?vec3(0.44,0.22,0.21):h<0.19?vec3(0.46,0.31,0.23):h<0.45?vec3(0.13,0.29,0.27):h<0.7?vec3(0.14,0.26,0.42):h<0.84?vec3(0.26,0.2,0.42):vec3(0.35,0.18,0.33);
        LT=mix(LT,lt,s*0.88);DK=mix(DK,dk,s*0.88);MD=mix(MD,mix(lt,dk,0.5),s*0.88);
        LT=mix(LT,mix(vec3(0.38,0.62,0.55),LT*vec3(0.5,0.74,0.66),0.45),n1);MD=mix(MD,mix(vec3(0.13,0.36,0.36),MD*vec3(0.3,0.6,0.56),0.45),n1);DK=mix(DK,mix(vec3(0.035,0.15,0.17),DK*vec3(0.25,0.45,0.45),0.4),n1);
        float lf=1.0;if(wm>0.42&&la>0.16){vec2 lo5=px*5.0*k;lf=0.25*(isGreen(sS(vUv+lo5))+isGreen(sS(vUv-lo5))+isGreen(sS(vUv+vec2(lo5.x,-lo5.y)))+isGreen(sS(vUv+vec2(-lo5.x,lo5.y))));lf=1.0-0.95*smoothstep(0.15,0.45,max(lf,0.5*isGreen(cs)));}/* (a leaf is known by what is round it: no flecks of lamp in the trees) */
        float w=0.015+fwidth(la);col=mix(BK,DK,smoothstep(0.085-w,0.085+w,la));col=mix(col,MD,smoothstep(0.27-w,0.27+w,la));float th=mix(0.63,0.58,nt);th=mix(th,0.52,inn);col=mix(col,LT,smoothstep(th-w,th+w,la));
        col=mix(col,mix(vec3(0.98,0.55,0.2),vec3(1.0,0.87,0.55),smoothstep(0.5,0.6,la)),smoothstep(0.42,0.52,wm)*smoothstep(0.16,0.2,la)*lf);
        float dt=(L-A)/max(A,0.04);col*=1.0-0.3*smoothstep(0.09,0.16,-dt)*(1.0-smoothstep(28.0,80.0,d0));
        col=mix(col,mix(mix(vec3(0.05,0.18,0.2),vec3(0.62,0.79,0.8),day),vec3(0.92,0.54,0.34),gh),(1.0-exp(-d0*0.004))*0.6*(1.0-smoothstep(0.45,0.55,wm)));}
      col*=mix(1.0,vig,0.5);}
    else if(m<6.5){ // STORYBOOK: grey ink wash and a thin pen on cream paper; the only colour is yellow, and it lies where the light falls
      vec3 PA=mix(vec3(0.5,0.55,0.68),vec3(0.978,0.96,0.912),max(day,inn)),IN=mix(vec3(0.05,0.065,0.13),vec3(0.24,0.25,0.31),max(day,inn)),YE=vec3(1.0,0.8,0.2),PEN=mix(vec3(0.02,0.025,0.06),vec3(0.1,0.1,0.13),day);
      if(sky){float h=max(vd.y,0.0),cl=cloud(vd,0.45);col=mix(PA,mix(vec3(0.09,0.12,0.24),mix(vec3(0.7,0.74,0.79),vec3(0.93,0.8,0.55),gh),day),smoothstep(0.0,0.4,h)*(0.7+0.3*vn(vec2(atan(vd.x,-vd.z)*3.0,h*6.0))));col=mix(col,mix(col*1.12+0.02,PA,day),smoothstep(-0.03,0.05,cl));col=mix(col,mix(YE,vec3(1.0,0.93,0.6),0.4),max(moon,stars(vd,0.2,0.045)*nt));}
      else{vec3 a=soft5(vUv,1.6*k)*shK,wn=camRot*vnrm(vUv);float la=lvl(lum(a)),t=0.22*smoothstep(0.05,0.11,la)+0.28*smoothstep(0.2,0.28,la)+0.26*smoothstep(0.4,0.5,la)+0.24*smoothstep(0.62,0.74,la);t=mix(t,la,0.3);
        col=mix(IN,PA,t)*(0.985+0.03*vn(fc*0.05/k));float up=smoothstep(0.55,0.8,wn.y),sl=smoothstep(0.02,0.2,dot(wn,sunW))*smoothstep(0.42,0.56,la)*(1.0-up)*day*(1.0-inn);
        col=mix(col,col*mix(vec3(1.0),YE,0.85)+vec3(0.03,0.015,0.0),sl);col=mix(col,YE*(0.55+0.5*la)+vec3(0.0,0.06,0.12)*smoothstep(0.6,0.95,la),wm*0.9);
        col=mix(col,mix(vec3(0.2,0.24,0.38),vec3(0.95,0.94,0.91),day),(1.0-exp(-d0*0.004))*0.5);
        float e=gline(shape(vUv,0.9*k),wn)*(1.0-smoothstep(25.0,120.0,d0))*(0.55+0.4*vn(fc*0.03/k));col=mix(col,PEN,e*0.8);
        vec4 f=whites(vec3(0.03,0.03,0.04),k);col=mix(col,f.rgb,f.a);}
      col*=mix(1.0,vig,0.35);}
    else if(m<7.5){ // POSTCARD: a black and white photograph of the town, coloured by hand with thin tints
      float g=pow(l,0.9);g=mix(g,g*g*(3.0-2.0*g),0.3);vec3 INK=vec3(0.115,0.095,0.1),PA=vec3(0.99,0.96,0.89);vec3 a=soft5(vUv,4.5*k);float h=hueOf(a),s=smoothstep(0.05+0.15*inn,0.26+0.36*inn,satOf(a));/* (in the flat the lamps warm every wall: only what has a colour of its own is tinted) */vec3 T=vec3(1.0);
      if(sky){float y=max(vd.y,0.0);T=mix(vec3(1.0,0.85,0.72),vec3(0.62,0.8,0.88),smoothstep(0.02,0.34,y));T=mix(T,mix(vec3(1.0,0.74,0.5),vec3(0.72,0.7,0.82),smoothstep(0.05,0.5,y)),gh);float cl=smoothstep(-0.06,0.14,cloud(vd,0.4));vec3 dsk=PA*mix(T,vec3(1.0,0.97,0.93),cl*0.85)*(0.97-0.1*smoothstep(0.1,0.7,y)),nsk=mix(vec3(0.3,0.42,0.55),vec3(0.1,0.16,0.28),smoothstep(0.0,0.5,y));nsk=mix(nsk,nsk*1.35,cl*0.6);col=mix(nsk,dsk,day);col=mix(col,vec3(1.0,0.96,0.82),max(moon,stars(vd,0.13,0.03)*nt*0.8));}
      else{vec3 R=vec3(1.0,0.62,0.52),Y=vec3(1.0,0.87,0.54),G=vec3(0.66,0.88,0.62),B=vec3(0.56,0.8,0.95),V=vec3(0.95,0.72,0.82);T=h<0.08?mix(R,vec3(1.0,0.75,0.57),h/0.08):h<0.16?mix(vec3(1.0,0.75,0.57),Y,(h-0.08)/0.08):h<0.3?mix(Y,G,(h-0.16)/0.14):h<0.5?mix(G,B,(h-0.3)/0.2):h<0.7?B:h<0.85?mix(B,V,(h-0.7)/0.15):mix(V,R,(h-0.85)/0.15);
        vec3 Tk=T/max(lum(T),0.4);col=mix(INK,PA,g);col=mix(col*mix(vec3(1.0,0.985,0.96),T,s*0.95),clamp(lum(col)*mix(vec3(1.0),Tk*Tk,0.9),0.0,1.0),s*0.6*(1.0-smoothstep(0.55,0.95,g)));vec3 nn=mix(vec3(0.045,0.07,0.12),vec3(0.62,0.76,0.86),g)*mix(vec3(1.0),T,s*0.5);col=mix(col,nn,nt*(1.0-inn)*(1.0-0.8*MKB));
        col=mix(col,vec3(1.0,0.76,0.36)*(0.55+0.55*l),wm*0.6);col=mix(col,mix(mix(vec3(0.24,0.35,0.48),vec3(0.93,0.89,0.84),day),vec3(0.97,0.82,0.68),gh),(1.0-exp(-d0*0.005))*0.6);}
      col=mix(col,PA*mix(0.55,1.0,day),smoothstep(0.55,0.95,dot(q,q)*2.0)*0.25);
      vec2 eg=min(vUv,1.0-vUv)/px;float ew=0.014/px.y;float ed=min(eg.x,eg.y);col=mix(col,col*0.8,(1.0-smoothstep(ew,ew+2.5*k,ed))*step(ew,ed));col=mix(col,mix(vec3(0.62,0.68,0.72),vec3(0.97,0.945,0.88),max(day,inn))*(0.985+0.03*vn(fc*0.35/k)),1.0-smoothstep(ew-1.0,ew,ed));}/* (the card's own cream edge) */
    else if(m<8.5){ // BLUE CHINA: the town painted in cobalt under a white glaze, the wash gathering dark at the edges; what burns is gilt
      vec3 W=vec3(0.955,0.97,0.985),C1=vec3(0.66,0.78,0.93),C2=vec3(0.25,0.43,0.8),C3=vec3(0.035,0.09,0.36);vec3 GI=vec3(0.95,0.78,0.42);
      if(sky){float h=max(vd.y,0.0),cl=cloud(vd,0.45);vec3 dsk=mix(W,C1,smoothstep(0.02,0.5,h)*0.9);dsk=mix(dsk,mix(dsk,C2,0.32),smoothstep(-0.05,0.0,cl)*(1.0-smoothstep(0.0,0.05,cl))*0.7);dsk=mix(dsk,W,smoothstep(0.0,0.05,cl)*0.9);vec3 nsk=mix(C2*0.8,C3*0.8,smoothstep(0.0,0.45,h));col=mix(nsk,dsk,day);col=mix(col,W,max(moon,stars(vd,0.18,0.045)*nt));}
      else{vec3 a=soft5(vUv,1.5*k)*shK,n=vnrm(vUv),wn=camRot*n;float la=lvl(lum(a));vec2 u=surf(wp,wn);la=clamp(la+(vn(u*vec2(0.9,2.2))-0.5)*0.07,0.0,1.0);float t=mix(la,0.25*smoothstep(0.08,0.15,la)+0.27*smoothstep(0.26,0.36,la)+0.26*smoothstep(0.46,0.58,la)+0.22*smoothstep(0.66,0.8,la),0.55);t*=mix(1.0,0.66,nt*(1.0-inn));
        col=t<0.33?mix(C3,C2,t/0.33):t<0.66?mix(C2,C1,(t-0.33)/0.33):mix(C1,W,(t-0.66)/0.34);
        vec3 s=shape(vUv,1.0*k);float e=gline(s,wn)*(1.0-0.8*smoothstep(30.0,170.0,d0));col=mix(col,C3*1.1,e*0.72);
        col=mix(col,mix(C2,mix(W,C1,0.35),day),(1.0-exp(-d0*0.004))*0.5);
        float fr=pow(1.0-max(dot(-vd,wn),0.0),4.0),sp=pow(max(dot(reflect(vd,wn),normalize(vec3(0.35,0.6,0.45))),0.0),22.0);col+=vec3(1.0)*(fr*0.1+sp*0.14)*(1.0-smoothstep(50.0,160.0,d0));
        col=mix(col,GI*(0.5+0.62*la),wm*0.85);vec4 f=whites(vec3(0.015,0.03,0.14),k);col=mix(col,f.rgb,f.a);}
      col*=mix(1.0,vig,0.4);}
    else{ // GOUACHE: thick matt paint: every patch one brush's colour, warm in the light and violet in the shade, the far town in blue air
      if(sky){float h=max(vd.y,0.0),az=atan(vd.x,-vd.z);col=mix(mix(mix(vec3(0.2,0.24,0.46),vec3(0.72,0.87,0.92),day),vec3(1.0,0.76,0.52),gh),mix(mix(vec3(0.05,0.07,0.2),vec3(0.2,0.48,0.78),day),vec3(0.44,0.42,0.68),gh),smoothstep(0.0,0.5,h));
        float cl=cloud(vd,0.35)+(vn(vec2(az*14.0,h*40.0))-0.5)*0.05,up=cloud(normalize(vd+vec3(0.0,0.05,0.0)),0.35);vec3 cw=mix(mix(vec3(0.3,0.34,0.56),vec3(1.0,0.985,0.95),day),vec3(1.0,0.86,0.7),gh),cd=mix(mix(vec3(0.16,0.19,0.38),vec3(0.72,0.79,0.9),day),vec3(0.8,0.56,0.58),gh);col=mix(col,mix(cw,cd,smoothstep(0.0,0.16,up)),smoothstep(0.0,0.03,cl));col=mix(col,vec3(1.0,0.96,0.84),max(moon,stars(vd,0.17,0.04)*nt*step(cl,0.0)));}
      else{/* the picture's own patches: of the four squares round a point the calmest one's mean */
        vec2 o=px*k;vec3 g=texture2D(tB,vUv).rgb*bloom*1.25*(1.0-MK),a=c,dc=c;float e=1.0-0.3*MK*lk.z,bv=9.0,dab=0.5,far=1.0-0.6*smoothstep(4.0,8.0,d0);bool rm=inn>0.5&&MK<0.5,done=false;
        if(rm){/* (in the flat: dabs a hand wide, each one colour, fixed in the room: the nearest of the four corners round a point, on a grid of tetrahedra, each a little out of place, its colour read where it stands) */
          vec3 sz=vec3(0.375,0.19,0.375),pq=wp/sz,ip=floor(pq+dot(pq,vec3(0.33333))),x0=pq-ip+dot(ip,vec3(0.16667)),gs=step(x0.yzx,x0),i1=min(gs,1.0-gs.zxy),i2=max(gs,1.0-gs.zxy),bc=wp;float bd=9.0;for(int i=0;i<4;i++){vec3 of=i==0?vec3(0.0):i==1?i1:i==2?i2:vec3(1.0),h3=h33(mod(ip+of,512.0)),dv=of-dot(of,vec3(0.16667))+(h3-0.5)*0.5-x0;float dd=dot(dv,dv);if(dd<bd){bd=dd;bc=wp+dv*sz;dab=h3.x;}}
          vec3 vq=(bc-camPos)*camRot;dc=vec3(9.0);if(vq.z<-0.1){vec2 du=vq.xy/(-vq.z)*0.5/vec2(tanH*px.y/px.x,tanH)+0.5;if(du.x>0.0&&du.y>0.0&&du.x<1.0&&du.y<1.0)dc=tm1(du,g,1.0)*shK;}
          if(length(dc-c)<0.06){done=true;a=mix(c,dc,far);}}/* (a plain wall: the dab is the picture, nothing more to read) */
        if(!done){for(int i=0;i<4;i++){vec2 sg=vec2(i==0||i==2?1.0:-1.0,i<2?1.0:-1.0)*o;vec3 t0=tm1(vUv+sg*vec2(0.7,0.7),g,e),t1=tm1(vUv+sg*vec2(2.6,0.7),g,e),t2=tm1(vUv+sg*vec2(0.7,2.6),g,e),t3=tm1(vUv+sg*2.6,g,e),mn=(t0+t1+t2+t3)*0.25,v=(t0*t0+t1*t1+t2*t2+t3*t3)*0.25-mn*mn;float q1=v.r+v.g+v.b;if(q1<bv){bv=q1;a=mn;}}a*=shK;
          if(rm)a=mix(a,dc,(1.0-smoothstep(0.05,0.13,length(dc-a)))*far);}
        if(rm)a*=1.0+(dab-0.5)*0.09*far;
        float la=lvl(lum(a))*mix(1.0,0.76,nt*(1.0-inn));float la0=la;if(inn>0.5&&MK<0.5)la=mix(la,floor(la*6.0+0.5)/6.0,0.3);vec3 ch=max(mix(vec3(1.0),a/max(lum(a),0.02),1.38),0.0);
        float lg=mix(0.09+0.9*la,0.045+0.9*pow(la,1.15),nt*(1.0-inn));col=clamp(ch*lg,0.0,1.0);vec3 sh=mix(mix(vec3(0.8,0.86,1.3),vec3(0.86,0.84,1.22),day),vec3(0.92,0.76,1.16),gh),lt=mix(mix(vec3(0.96,0.98,1.06),vec3(1.06,1.0,0.88),day),vec3(1.12,0.94,0.76),gh);col*=mix(sh,lt,smoothstep(0.15,0.6,la));col=clamp(col+vec3(0.02,0.015,0.045)*(1.0-la),0.0,1.0);if(inn>0.5)col=mix(col,vec3(0.4,0.27,0.66)*(0.3+1.1*la),(1.0-smoothstep(0.1,0.66,la0))*0.6*(1.0-MKB));
        col=mix(col,vec3(1.0,0.78,0.42)*(0.5+0.62*la),wm*0.55);col=mix(col,mix(mix(vec3(0.17,0.21,0.42),vec3(0.66,0.82,0.92),day),vec3(0.96,0.72,0.58),gh),(1.0-exp(-d0*0.0042))*0.6);}
      col*=mix(1.0,vig,0.5);}
    /* the trail on the ground: its strands lie in the mask of figures (ribbon.js), and take a colour that shows in this look at any hour */
    if(tnK.w>0.02&&!sky&&fig(vUv)>0.5&&MKB<0.5){vec4 tk=texture2D(tM,vUv);float dm=length(wp.xz-tnM.xy);if(tk.g<0.02&&tk.b<0.02&&abs(wp.y-tnM.w)<0.35+dm*0.12&&((m<5.5||m>8.5||m>6.5&&m<7.5)||(camRot*vnrm(vUv)).y>0.7)){/* (in the two white looks people lie in that mask too: there only what lies flat) */
      vec3 tc=mix(vec3(1.0,0.84,0.5),vec3(0.93,0.46,0.08),day);if(m>0.5&&m<1.5)tc=clamp(abs(fract(tnM.z+vec3(0.0,0.667,0.333))*6.0-3.0)-1.0,0.0,1.0)*0.85+0.08;else if(m>5.5&&m<6.5)tc=mix(vec3(1.0,0.82,0.25),vec3(0.97,0.72,0.05),day);else if(m>7.5&&m<8.5)tc=mix(vec3(1.0,0.86,0.52),vec3(0.86,0.6,0.16),day);
      float fe=0.0;if(m>5.5&&m<8.5&&(m<6.5||m>7.5))for(int i=0;i<4;i++){float a=float(i)*1.5708;fe=max(fe,1.0-fig(vUv+vec2(cos(a),sin(a))*px*1.2*k));}col=mix(col,tc,clamp(tnK.w*1.2,0.0,1.0)*(1.0-fe));}}
    if(m<0.5||m>1.5)col=accSw(col);col=keep10(col,vig,cs);col+=flash;col*=1.0-fade;
    if(grain>0.0){vec2 gc=floor(fc*0.75);float gn=fract(sin(dot(gc+fract(uTime*23.17)*vec2(91.7,47.3),vec2(12.9898,78.233)))*43758.5453)-0.5;col+=gn*grain*(0.07+0.1*(1.0-lum(col)));}
    gl_FragColor=vec4(col,1.0);
  }`;

/* ---------------------------------------------------------------- the frames and the lenses (glasses.js draws them) */
const poly = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
export const TEN_LOOK = {
  'PAPER TOWN': { frame: 0xe8c87a, lens: '#f6e7c8', ink: '#4a7a96', title: 'Paper town', paint(g, w, h) { const C = ['#9cc8d2', '#5f9ab2', '#3a6a8c', '#22405f']; C.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += w / 16) g.lineTo(x, h * (0.34 + i * 0.17) - Math.abs(Math.sin(x / w * (5 - i) + i * 2)) * h * 0.16); g.lineTo(w, h); g.fill(); }); } },
  'ONE COLOUR': { frame: 0x3a3a3e, lens: '#b9b9b6', ink: '#d8262c', title: 'One colour', alts: ['red', 'yellow', 'green', 'blue'], paint(g, w, h) { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f2f2ee'); gr.addColorStop(1, '#4a4a4c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#d8262c'; g.beginPath(); g.arc(w * 0.6, h * 0.5, h * 0.24, 0, 7); g.fill(); } },
  'ENAMEL': { frame: 0xc99a3c, lens: '#1f5f9a', ink: '#e8c060', title: 'Enamel', paint(g, w, h) { g.fillStyle = '#c23a3a'; poly(g, [[0, h], [0, h * 0.5], [w * 0.45, h * 0.35], [w * 0.55, h]]); g.fillStyle = '#2f9a8c'; poly(g, [[w * 0.55, h], [w * 0.45, h * 0.35], [w, h * 0.55], [w, h]]); g.strokeStyle = '#e8c060'; g.lineWidth = Math.max(1.4, w / 30); g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w * 0.45, h * 0.35); g.lineTo(w, h * 0.55); g.moveTo(w * 0.45, h * 0.35); g.lineTo(w * 0.55, h); g.stroke(); } },
  'MIST': { frame: 0x9aa8ae, lens: '#dfe6e4', ink: '#e07a4a', title: 'Mist', paint(g, w, h) { g.fillStyle = '#c3cfd1'; poly(g, [[0, h], [0, h * 0.45], [w * 0.3, h * 0.45], [w * 0.3, h * 0.6], [w * 0.6, h * 0.6], [w * 0.6, h * 0.4], [w, h * 0.4], [w, h]]); const gr = g.createRadialGradient(w * 0.45, h * 0.8, 1, w * 0.45, h * 0.8, h * 0.4); gr.addColorStop(0, '#e07a4a'); gr.addColorStop(1, 'rgba(224,122,74,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } },
  'HIGH WATER': { frame: 0x7fb4c8, lens: '#cfe6ee', ink: '#2c5a72', title: 'High water', paint(g, w, h) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6fb0d0'); gr.addColorStop(0.5, '#f2f4ee'); gr.addColorStop(1, '#5a9cc0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (const [x, t, c] of [[0.16, 0.24, '#b0604a'], [0.36, 0.16, '#e0b878'], [0.6, 0.3, '#5a6a7a']]) { g.fillStyle = c; g.globalAlpha = 1; g.fillRect(w * x, h * (0.5 - t), w * 0.18, h * t); g.globalAlpha = 0.5; g.fillRect(w * x, h * 0.52, w * 0.18, h * t); } g.globalAlpha = 1; } },
  'HARD LIGHT': { frame: 0x16161c, lens: '#e8763c', ink: '#08080e', title: 'Hard light', paint(g, w, h) { g.fillStyle = '#f0dca8'; poly(g, [[0, h * 0.62], [w, h * 0.4], [w, h], [0, h]]); g.fillStyle = '#0a0a12'; poly(g, [[0, 0], [w * 0.42, 0], [w * 0.2, h], [0, h]]); poly(g, [[w * 0.7, h], [w * 0.82, h * 0.3], [w * 0.92, h]]); } },
  'STORYBOOK': { frame: 0xf0c22a, lens: '#f6f1e4', ink: '#2a2a30', title: 'Storybook', paint(g, w, h) { g.fillStyle = 'rgba(70,74,88,.35)'; g.fillRect(0, h * 0.6, w, h * 0.4); g.fillStyle = '#ffcf38'; g.fillRect(w * 0.3, h * 0.3, w * 0.3, h * 0.5); g.strokeStyle = '#2a2a30'; g.lineWidth = Math.max(1, w / 50); g.strokeRect(w * 0.3, h * 0.3, w * 0.3, h * 0.5); g.beginPath(); g.moveTo(w * 0.25, h * 0.32); g.lineTo(w * 0.45, h * 0.12); g.lineTo(w * 0.65, h * 0.32); g.stroke(); } },
  'POSTCARD': { frame: 0x8a6a4a, lens: '#efe0c4', ink: '#7a6a5a', title: 'Postcard', paint(g, w, h) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#a9ccd6'); gr.addColorStop(0.5, '#f8d8bc'); gr.addColorStop(0.52, '#a8a08e'); gr.addColorStop(1, '#6a645a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#d88a74'; g.fillRect(w * 0.2, h * 0.32, w * 0.24, h * 0.3); g.fillStyle = '#9ab88a'; g.beginPath(); g.arc(w * 0.72, h * 0.5, h * 0.17, 0, 7); g.fill(); } },
  'BLUE CHINA': { frame: 0x2a4aa8, lens: '#f4f8fb', ink: '#2448a8', title: 'Blue china', paint(g, w, h) { g.lineCap = 'round'; g.strokeStyle = '#2448a8'; for (let i = 0; i < 3; i++) { g.globalAlpha = 1 - i * 0.25; g.lineWidth = Math.max(1.5, h * (0.1 - i * 0.02)); g.beginPath(); g.arc(w * (0.35 + i * 0.12), h * 0.95, h * (0.35 + i * 0.16), Math.PI * 1.05, Math.PI * 1.9); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#2448a8'; g.beginPath(); g.arc(w * 0.7, h * 0.28, h * 0.08, 0, 7); g.fill(); } },
  'GOUACHE': { frame: 0x3a7ab0, lens: '#5aa0d0', ink: '#ffffff', title: 'Gouache', paint(g, w, h) { g.fillStyle = '#fffaf0'; for (const [x, y, r] of [[0.3, 0.5, 0.2], [0.48, 0.42, 0.26], [0.68, 0.52, 0.18]]) { g.beginPath(); g.arc(w * x, h * y, h * r, 0, 7); g.fill(); } g.fillStyle = '#5a9a5a'; g.fillRect(0, h * 0.68, w, h * 0.32); g.fillStyle = '#e8a05a'; g.fillRect(w * 0.6, h * 0.55, w * 0.18, h * 0.2); } },
};
