// ============================================================================
//  MIKO — shopsound: each storefront heard (2026-12-21, the owner: "make each storefront alive, loud and exciting")
//  Music spilling out of the cafés (accordion jazz), the bars and the club at night: one streamed track per kind, carried by the nearest
//  open front of that kind, through a low-pass that opens when its door does. One-shots by trade at each near front: cups and glasses,
//  the espresso machine's hiss, the shop bell, the till, plates and cutlery, the fryer, a laugh, the scanner's beep. Loud at the door,
//  gone in a few steps; a cap on how many play at once, a rate for the whole street and a ceiling on their sum, so the street is a blend,
//  not a wall. Files already in the game only (Kenney CC0 in audio/library/kenney, the free set and the oneshots through audio.js sfx),
//  the rest made here (the bell, the hiss, the fryer, the beep). js/shoplife.js drives it: SND.tick each frame, SND.shot for its events.
// ============================================================================
import {AU,sfx,SFX_FILES} from './audio.js';
import {camera,S,clamp} from './core.js';
import {Q} from './quality.js';
import {has as hasMedia} from './media.js';

export const SND={on:true,cap:Q.low?2:5,rate:Q.low?1.3:2.8,live:0,sum:0,tok:3,mus:{},log:null,st:{played:0,dropped:0,quiet:0,by:{}},R:{}};
const KEN='audio/library/kenney/',n5=p=>[0,1,2,3,4].map(i=>KEN+p+'_00'+i+'.ogg');
/* the recordings (decoded the first time they're wanted, a few KB each) */
const FILES={doorOpen:[1,2].map(i=>KEN+'rpg-audio/doorOpen_'+i+'.ogg'),doorClose:[1,2,3,4].map(i=>KEN+'rpg-audio/doorClose_'+i+'.ogg'),
  coins:[KEN+'rpg-audio/handleCoins.ogg',KEN+'rpg-audio/handleCoins2.ogg'],pot:[1,2,3].map(i=>KEN+'rpg-audio/metalPot'+i+'.ogg'),cloth:[1,2,3,4].map(i=>KEN+'rpg-audio/cloth'+i+'.ogg'),
  glass:n5('impact-sounds/impactGlass_light'),glassM:n5('impact-sounds/impactGlass_medium'),plate:n5('impact-sounds/impactPlate_light'),cutlery:n5('impact-sounds/impactMetal_light'),
  tink:[1,2,3,4,5,6].map(i=>KEN+'interface-sounds/glass_00'+i+'.ogg'),wood:n5('impact-sounds/impactWood_light')};
/* each sound's reach (m: silent past it, the square of the fall-off inside it) and level */
const REACH={bell:14,doorOpen:11,doorClose:11,coins:9,pot:12,cloth:7,glass:12,glassM:14,plate:12,cutlery:10,tink:10,wood:10,espresso:13,sizzle:12,beep:9,
  murmur:16,chatter:16,cheer:20,accordion:24,meow:10,kibble:6,clink:12,rustle:8,scan:9};
const LEVEL={bell:0.55,doorOpen:0.5,doorClose:0.55,coins:0.6,pot:0.45,cloth:0.5,glass:0.55,glassM:0.6,plate:0.5,cutlery:0.45,tink:0.4,wood:0.45,espresso:0.42,sizzle:0.36,beep:0.3,
  murmur:0.55,chatter:0.5,cheer:0.45,accordion:0.7,meow:0.6,kibble:0.8,clink:0.6,rustle:0.5,scan:0.5};
/* the ones audio.js already plays (audio/oneshots, audio/free/sfx): through sfx(), at our level */
const VIA_SFX=new Set(['murmur','chatter','cheer','accordion','meow','kibble','clink','rustle','scan']);
const BUF={},PEND={};
function load(k){if(PEND[k]||!AU.ctx)return;const L=(FILES[k]||[]).filter(f=>hasMedia(f));if(!L.length){PEND[k]=1;return;}
  PEND[k]=Promise.all(L.map(async f=>{try{const r=await fetch(f);if(!r.ok)return null;return await AU.ctx.decodeAudioData(await r.arrayBuffer());}catch(e){return null;}})).then(B=>{B=B.filter(Boolean);if(B.length)BUF[k]=B;});}
const lis=()=>AU.listener||camera.position;
/* a voice at (x, z): its gain (the square of the fall-off, under the street's ceiling) and its pan by the camera; null if too far, too quiet, or the street is full */
function voice(k,x,z,vol){const c=AU.ctx;if(!c||!AU.on||!SND.on||S.indoor||AU.indoor||!AU.amb)return null;const L=lis(),R=REACH[k]||12,d=Math.hypot(x-L.x,z-L.z);let g=1-d/R;if(g<=0)return null;
  g=g*g*(LEVEL[k]||0.5)*(vol??1);if(g<0.012){SND.st.quiet++;return null;}if(SND.live>=SND.cap){SND.st.dropped++;return null;}if(SND.sum+g>1.25){g=1.25-SND.sum;if(g<0.03){SND.st.dropped++;return null;}}
  const dx=x-camera.position.x,dz=z-camera.position.z,cd=Math.hypot(dx,dz)+0.1,fx=-Math.sin(camYaw()),fz=-Math.cos(camYaw()),pan=clamp((dx*-fz+dz*fx)/cd,-1,1)*0.75;
  const o=c.createGain();o.gain.value=g;const p=c.createStereoPanner();p.pan.value=pan;o.connect(p);p.connect(AU.amb);SND.live++;SND.sum+=g;
  SND.st.played++;SND.st.by[k]=(SND.st.by[k]||0)+1;if(SND.log)SND.log.push([k,+x.toFixed(1),+z.toFixed(1),+d.toFixed(1),+g.toFixed(3)]);
  let done=false;return {o,g,end:()=>{if(done)return;done=true;SND.live=Math.max(0,SND.live-1);SND.sum=Math.max(0,SND.sum-g);try{p.disconnect();}catch(e){}}};}
function camYaw(){const e=camera.matrixWorld.elements;return Math.atan2(e[8],e[10]);}/* (the camera's back is +z: its view is -z) */
/* the recordings */
function playBuf(k,v,rate=1,at=0){const B=BUF[k];if(!B){load(k);return false;}const c=AU.ctx,s=c.createBufferSource();s.buffer=B[Math.floor(Math.random()*B.length)];s.playbackRate.value=rate*(0.96+Math.random()*0.08);s.connect(v.o);s.onended=v.end;s.start(c.currentTime+at);setTimeout(v.end,(s.buffer.duration/s.playbackRate.value+at)*1000+250);/* (and by the clock: a context held asleep never ends its sources) */return true;}
/* the made ones: a door's bell, the espresso machine, the fryer, the till's beep */
function synth(k,v){const c=AU.ctx,t=c.currentTime;let end=t+0.4;
  const tone=(f,t0,dur,a)=>{const o=c.createOscillator();o.type='sine';o.frequency.value=f;const g=c.createGain();g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(a,t0+0.004);g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);o.connect(g);g.connect(v.o);o.start(t0);o.stop(t0+dur+0.02);end=Math.max(end,t0+dur+0.05);};
  const noise=(t0,dur,type,f,q,a,shape)=>{const s=c.createBufferSource();s.buffer=AU.noise;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.setValueAtTime(0.0001,t0);
    if(shape==='swell'){g.gain.exponentialRampToValueAtTime(a,t0+dur*0.25);g.gain.setValueAtTime(a,t0+dur*0.7);}else g.gain.exponentialRampToValueAtTime(a,t0+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    s.connect(fl);fl.connect(g);g.connect(v.o);s.start(t0,Math.random()*2);s.stop(t0+dur+0.05);end=Math.max(end,t0+dur+0.08);return g;};
  if(k==='bell'){/* a little brass shop bell on a spring: three or four quick strikes, each two partials */const n=3+(Math.random()<0.5?1:0),f=2250+Math.random()*400;for(let i=0;i<n;i++){const t0=t+i*(0.07+Math.random()*0.03),a=0.5*Math.pow(0.72,i);tone(f,t0,0.55,a);tone(f*1.51,t0,0.35,a*0.5);tone(f*2.76,t0,0.18,a*0.22);}}
  else if(k==='espresso'){/* the steam wand: a swelling hiss, the milk's low gurgle under it */noise(t,1.9,'bandpass',3200,0.9,0.5,'swell');noise(t+0.15,1.5,'lowpass',380,1.4,0.32,'swell');noise(t,0.12,'highpass',5000,0.5,0.25);}
  else if(k==='sizzle'){/* the fryer: a hiss full of little pops */noise(t,1.6,'highpass',3600,0.6,0.22,'swell');for(let i=0;i<9;i++)noise(t+Math.random()*1.4,0.03,'bandpass',2000+Math.random()*3000,2,0.25+Math.random()*0.2);}
  else if(k==='beep'){const o=c.createOscillator();o.type='square';o.frequency.value=1760;const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.18,t+0.004);g.gain.setValueAtTime(0.18,t+0.08);g.gain.exponentialRampToValueAtTime(0.0001,t+0.1);
    const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3000;o.connect(lp);lp.connect(g);g.connect(v.o);o.start(t);o.stop(t+0.12);end=t+0.2;}
  setTimeout(v.end,(end-t)*1000+60);}
/* a one-shot of kind k at (x, z), vol a multiplier; false if not heard (too far, the street full, or no such sound) */
SND.at=(k,x,z,vol=1)=>{if(!AU.ctx||!SND.on)return false;const cost=k==='doorOpen'||k==='doorClose'?0.5:1;if(SND.tok<cost){SND.st.dropped++;return false;}
  if(VIA_SFX.has(k)){if(!SFX_FILES[k])return false;const L=lis(),R=REACH[k]||14,d=Math.hypot(x-L.x,z-L.z);if(d>R)return false;const g=Math.pow(1-d/R,2)*(LEVEL[k]||0.5)*vol;if(g<0.012){SND.st.quiet++;return false;}
    SND.tok-=cost;sfx(k,x,z,{vol:(LEVEL[k]||0.5)*vol*(1-d/R)});/* (audio.js falls it off by its own reach too: the two together fall fast) */SND.st.played++;SND.st.by[k]=(SND.st.by[k]||0)+1;if(SND.log)SND.log.push([k,+x.toFixed(1),+z.toFixed(1),+d.toFixed(1),+g.toFixed(3)]);return true;}
  if(FILES[k]&&!BUF[k]){load(k);return false;}
  const v=voice(k,x,z,vol);if(!v)return false;SND.tok-=cost;if(FILES[k]){if(!playBuf(k,v,k==='coins'?1.1:1)){v.end();return false;}return true;}synth(k,v);return true;};
/* warm the recordings a front will want (the first time Miko comes near one) */
SND.warm=list=>{for(const k of list)if(FILES[k])load(k);};

// ---------------------------------------------------------------- the music through the doors
/* one stream per kind (no big buffer decoded), carried by the nearest open front of that kind: in the café's accordion jazz ("Parisian",
   Kevin MacLeod, CC BY 4.0), the bar's and the club's songs (the owner's own, local copies only: a published copy plays the street without) */
const MUS={cafe:{url:'audio/real/Parisian.mp3',R:24,g:0.34},bar:{url:'audio/diy/barfly.m4a',R:30,g:0.36},club:{url:'audio/dj/monaco.mp3',R:42,g:0.5}};
function musFor(k){let A=SND.mus[k];if(A)return A;const m=MUS[k],c=AU.ctx;if(!c||!AU.amb||!hasMedia(m.url))return null;
  const el=new Audio(m.url);el.loop=true;el.preload='auto';el.crossOrigin='anonymous';const src=c.createMediaElementSource(el),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;lp.Q.value=0.6;
  const g=c.createGain();g.gain.value=0;const p=c.createStereoPanner();src.connect(lp);lp.connect(g);g.connect(p);p.connect(AU.amb);
  A=SND.mus[k]={k,el,lp,g,p,F:null,gv:0,lv:1600,pv:0,on:false,far:0,ok:false};el.addEventListener('loadedmetadata',()=>{try{el.currentTime=(Date.now()/1000)%(el.duration||600);}catch(e){}A.ok=true;});return A;}
/* each frame: near, the fronts round Miko ({F, d} with F.mk the music kind, F.open, F.doorK 0-1 how open its door is, F.mx, F.mz the
   point it plays from); the street's token bucket refills */
SND.tick=(dt,near)=>{SND.tok=Math.min(3,SND.tok+dt*SND.rate);if(!AU.ctx)return;const L=lis(),quiet=!AU.on||!SND.on||S.indoor||AU.indoor;
  const best={};for(const e of near){const F=e.F;if(!F.mk||!F.open||!F.musOn)continue;const d=Math.hypot(F.mx-L.x,F.mz-L.z);if(!best[F.mk]||d<best[F.mk].d)best[F.mk]={F,d};}
  if(Q.low){let k0=null,d0=1e9;for(const k in best)if(best[k].d/MUS[k].R<d0){d0=best[k].d/MUS[k].R;k0=k;}for(const k in best)if(k!==k0)delete best[k];}/* (phones: one at a time) */
  for(const k in MUS){const b=best[k],m=MUS[k];let A=SND.mus[k];if(!A&&(!b||b.d>m.R+4||quiet))continue;if(!A){A=musFor(k);if(!A)continue;}
    let want=0,lw=1600;if(b&&!quiet){A.F=b.F;const f=clamp(1-b.d/m.R,0,1);want=f*f*m.g*(1+0.5*(b.F.doorK||0));lw=1500+7500*(b.F.doorK||0)+(b.F.terrK||0)*1800;}
    if(want>0.001&&!A.on){A.on=true;A.el.play().catch(()=>{A.retry=true;});}if(A.retry&&AU.ctx.state==='running'&&want>0){A.retry=false;A.el.play().catch(()=>{A.retry=true;});}
    A.gv+=(want-A.gv)*Math.min(1,dt*3);A.lv+=(lw-A.lv)*Math.min(1,dt*4);
    if(Math.abs(A.g.gain.value-A.gv)>0.004)A.g.gain.value=A.gv;if(Math.abs(A.lp.frequency.value-A.lv)>40)A.lp.frequency.value=A.lv;
    if(A.F){const dx=A.F.mx-camera.position.x,dz=A.F.mz-camera.position.z,cd=Math.hypot(dx,dz)+0.1,y=camYaw(),fx=-Math.sin(y),fz=-Math.cos(y),pn=clamp((dx*-fz+dz*fx)/cd,-1,1)*0.6;if(Math.abs(pn-A.pv)>0.03){A.pv=pn;A.p.pan.value=pn;}}
    if(A.gv<0.002&&want===0){if((A.far+=dt)>20&&A.on){A.on=false;A.el.pause();}}else A.far=0;}};
/* (tests) what's playing */
SND.state=()=>({live:SND.live,sum:+SND.sum.toFixed(3),tok:+SND.tok.toFixed(2),st:SND.st,decoded:Object.keys(BUF),
  mus:Object.fromEntries(Object.entries(SND.mus).map(([k,A])=>[k,{front:A.F&&A.F.name,gain:+A.gv.toFixed(3),lp:Math.round(A.lv),on:A.on,ok:A.ok}]))});
