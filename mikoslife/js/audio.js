// ============================================================================
//  MIKO — audio: generative late-night jazz + district soundscapes + sfx
// ============================================================================
import {camera,clamp,V3,Q,S} from './core.js';
import {has as hasMedia,list as listMedia,refreshMedia} from './media.js';
import {knowledge} from './knowledge.js';/* (2026-12-13, the owner: a cozy "knowledge obtained" sound for a find) */
import {emit as sigEmit} from './signals.js';/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") the church bells, the terraces' and the square's music */
export const AU={ctx:null,on:(()=>{try{return localStorage.getItem('miko.sound')!=='0';}catch(e){return true;}})(),vol:{music:0,amb:0.9,sfx:1},zone:'old',jazzBoost:0,club:0,drums:0,water:0,traffic:0,wind:0,crickets:0,crowd:0,highway:0};
const rnd=(a,b)=>a+(b-a)*Math.random();const RI=(a,b)=>Math.floor(rnd(a,b+1));const pick=a=>a[Math.floor(Math.random()*a.length)];
const midi=n=>440*Math.pow(2,(n-69)/12);

/* the intro's hold (2026-12-06, the owner: "no audio bleeding in from the intro"): the whole mix waits silent behind one gate until the
   title song has faded out (main.js enterGame → releaseAudio), then comes up. One flag, AU.held; nothing else touches the gate (the sound
   setting stays on AU.master). ?nointrohold: the old way, the song fading under the game. */
AU.held=!/[?&]nointrohold\b/.test(location.search);
export function releaseAudio(sec=1.5){AU.held=false;AU.heldEnd=performance.now();const c=AU.ctx,g=AU.gate;if(!c||!g)return;const t=c.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+sec);}
export function initAudio(){
  if(AU.ctx)return;const ctx=new (window.AudioContext||window.webkitAudioContext)();AU.ctx=ctx;
  const master=ctx.createGain();master.gain.value=AU.on?0.9:0;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=20000;lp.Q.value=0.8;master.connect(lp);lp.connect(comp);const gate=ctx.createGain();gate.gain.value=AU.held?0:1;
  /* (2026-12-12, the mix) the player's Master level, then a brick-wall limiter last, so a pile of loud things never clips */const mixG=ctx.createGain(),lim=ctx.createDynamicsCompressor();lim.threshold.value=-2;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=0.002;lim.release.value=0.15;comp.connect(mixG);mixG.connect(lim);lim.connect(gate);AU.mixG=mixG;AU.lim=lim;gate.connect(ctx.destination);AU.gate=gate;/* (the intro's hold: releaseAudio) */AU.master=master;AU.lp=lp;/* (the muffle: see muffle()) */
  /* (2026-12-12, the mix) two dips (duck): the street and the music step back under a reward or a memory; AU.mus is the music bus (the opening's theme) */AU.duckA=ctx.createGain();AU.duckA.connect(master);AU.duckM=ctx.createGain();AU.duckM.connect(master);AU.mus=ctx.createGain();AU.mus.connect(AU.duckM);
  AU.music=ctx.createGain();AU.music.connect(AU.duckM);AU.outside=ctx.createGain();AU.outLP=ctx.createBiquadFilter();AU.outLP.type='lowpass';AU.outLP.frequency.value=20000;AU.outLP.Q.value=0.5;AU.outside.connect(AU.outLP);AU.outLP.connect(AU.duckA);/* (in the flat the street comes through its glass: occlusion below) */AU.amb=ctx.createGain();AU.amb.connect(AU.outside);/* (outside: the city's beds and the stages, silenced in the flat) */AU.sfx=ctx.createGain();AU.sfx.connect(master);window.__mikoAudioCtx=ctx;window.__mikoAudioOut=AU.sfx;/* (for small UI sounds in modules that don't import audio: they still go through the master, so mute holds) */
  // reverb
  const rev=ctx.createConvolver();const len=ctx.sampleRate*2.8,ib=ctx.createBuffer(2,len,ctx.sampleRate);for(let c=0;c<2;c++){const d=ib.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6);}rev.buffer=ib;const revG=ctx.createGain();revG.gain.value=0.35;rev.connect(revG);revG.connect(master);AU.rev=rev;
  // noise buffers
  const mk=(sec,fn)=>{const b=ctx.createBuffer(1,ctx.sampleRate*sec,ctx.sampleRate);const d=b.getChannelData(0);fn(d,ctx.sampleRate);return b;};
  AU.noise=mk(3,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;});
  AU.brown=mk(4,d=>{let l=0;for(let i=0;i<d.length;i++){l=(l+0.02*(Math.random()*2-1))/1.02;d[i]=l*3.5;}});
  AU.cricketB=mk(3,(d,sr)=>{for(let c=0;c<14;c++){const t0=Math.random()*2.6,f=rnd(4200,5200);for(let k=0;k<4;k++){const s=Math.floor((t0+k*0.06)*sr);for(let i=0;i<0.03*sr&&s+i<d.length;i++){d[s+i]+=Math.sin(2*Math.PI*f*i/sr)*Math.sin(Math.PI*i/(0.03*sr))*0.25;}}}});
  AU.crowdB=mk(4,(d,sr)=>{let env=0;for(let i=0;i<d.length;i++){if(i%800===0)env=0.4+Math.random()*0.6;d[i]=(Math.random()*2-1)*env;}});
  const loop=(buf,filters,dest)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;let n=s;for(const f of filters){n.connect(f);n=f;}const g=ctx.createGain();g.gain.value=0;n.connect(g);g.connect(dest);s.start(0,Math.random()*2);return g;};
  const F=(type,f,q=0.7)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b;};
  AU.L={rain:loop(AU.noise,[F('highpass',500),F('lowpass',7000)],AU.amb),hum:loop(AU.brown,[F('lowpass',200)],AU.amb),water:loop(AU.brown,[F('lowpass',420),F('highpass',80)],AU.amb),
    traffic:loop(AU.brown,[F('lowpass',650),F('highpass',60)],AU.amb),wind:loop(AU.noise,[F('bandpass',500,0.8)],AU.amb),crickets:loop(AU.cricketB,[],AU.amb),crowd:loop(AU.crowdB,[F('bandpass',700,0.6),F('lowpass',1800)],AU.amb),
    highway:loop(AU.noise,[F('bandpass',900,0.5),F('lowpass',2400)],AU.amb),train:loop(AU.brown,[F('lowpass',140)],AU.amb)};
  const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=120;const bp=F('bandpass',240,4);const bz=ctx.createGain();bz.gain.value=0;o.connect(bp);bp.connect(bz);bz.connect(AU.amb);o.start();AU.L.buzz=bz;
  // jazz bus
  AU.jz=ctx.createGain();AU.jz.gain.value=0.75;AU.jz.connect(AU.music);const jzRev=ctx.createGain();jzRev.gain.value=0.35;AU.jz.connect(jzRev);jzRev.connect(rev);
  AU.trem=ctx.createGain();AU.trem.connect(AU.jz);const lfo=ctx.createOscillator();lfo.frequency.value=4.2;const lg=ctx.createGain();lg.gain.value=0.18;lfo.connect(lg);lg.connect(AU.trem.gain);lfo.start();AU.trem.gain.value=0.82;
  AU.clubG=ctx.createGain();AU.clubG.gain.value=0;const clf=F('lowpass',260);AU.clubG.connect(clf);clf.connect(AU.music);
  AU.drumG=ctx.createGain();AU.drumG.gain.value=0;AU.drumG.connect(AU.music);AU.drumG.connect(rev);
  setInterval(ambientOneShots,1500);// no music: just the city at night
  /* the rain: a real street recording when there is one (audio/loops/rain.mp3), the synth hiss otherwise */
  if(hasMedia('audio/loops/rain.mp3')){const el=new Audio('audio/loops/rain.mp3');el.loop=true;el.preload='none';const g=ctx.createGain();g.gain.value=0;ctx.createMediaElementSource(el).connect(g);g.connect(AU.amb);AU.rainRec={el,g,ok:true,quiet:0};el.addEventListener('error',()=>{AU.rainRec.ok=false;});}
  /* the wind: a recording of wind in trees (audio/free/ambience/wind.m4a, CC0) in place of the band of noise, the same way */
  if(hasMedia('audio/free/ambience/wind.m4a')){const el=new Audio('audio/free/ambience/wind.m4a');el.loop=true;el.preload='none';const g=ctx.createGain();g.gain.value=0;ctx.createMediaElementSource(el).connect(g);g.connect(AU.amb);AU.windRec={el,g,ok:true,quiet:0};el.addEventListener('error',()=>{AU.windRec.ok=false;});}
  applyMix();
  loadSfxFiles();
}
/* ------------------------------------------------------------------ the mix (2026-12-12, measured: scratchpad SOUND_MIX.md)
   Where each kind of sound sits, by loudness at the speakers (momentary max, LUFS, at the source): the find fanfare on top (-16), the big rewards
   under it (all the lights -17, unlock and wish -23, the lights' chime and the stamp -26), Miko's bark (-22), the world's loudest at the source (trains,
   the ship, the bell, fireworks: -17 to -21), the soft pickup jingle (-35, the owner's), her paws (-41 to -43), the street's beds round them (-30 to
   -44 at full weight, they were -18 to -37), the menus' pencil sounds quietest (-45 to -52). The radio is trimmed to sit with the game (-21). The
   player's four levels (Settings) scale
   the buses: Master (after the master's compressor, before the limiter), Music and radio (AU.mus, the radio), Effects (AU.sfx, the menus' sounds),
   Ambience (AU.amb). Kept in miko.mix, a setting (New game keeps it). */
const AMB_TRIM=0.5;/* (the street's beds and layers, 6 dB down, so her paws come through) */
export const MIX={master:100,music:100,sfx:100,amb:100};try{const m=JSON.parse(localStorage.getItem('miko.mix')||'{}');for(const k in MIX)if(m[k]>=0&&m[k]<=100)MIX[k]=m[k];}catch(e){}
const lvl=v=>Math.pow(Math.max(0,Math.min(100,v))/100,2);/* (a slider's step to a gain: halfway is about 12 dB down) */
export function applyMix(){AU.mixRadio=lvl(MIX.master)*lvl(MIX.music);AU.uiK=2*lvl(MIX.master)*lvl(MIX.sfx);/* (the menus' sounds: their own context, so the master's level by hand; 6 dB up from before) */
  try{window.__mikoMix=AU;window.__mikoRadioVol&&window.__mikoRadioVol();}catch(e){}const c=AU.ctx;if(!c||!AU.mixG)return;const t=c.currentTime,to=(g,v)=>{g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(v,t,0.05);};
  to(AU.mixG,lvl(MIX.master));to(AU.mus,lvl(MIX.music));to(AU.sfx,lvl(MIX.sfx));to(AU.amb,AMB_TRIM*lvl(MIX.amb));}
const STEPS=[0,10,20,30,40,50,60,70,80,90,100];
export const SND_SETTINGS=[['master','Master'],['music','Music and radio'],['sfx','Effects'],['amb','Ambience']].map(([k,name])=>({id:'mix_'+k,name,key:'',vals:STEPS,stop:true,lab:v=>String(v),get:()=>MIX[k],
  set:v=>{MIX[k]=v;applyMix();try{localStorage.setItem('miko.mix',JSON.stringify(MIX));}catch(e){}}}));
/* the dips: duck(k, sec) takes the street, the music and the radio down to k for sec seconds (the deepest of several wins, the longest holds);
   a memory on screen holds them down too. Down in ~0.2 s, back up over ~1.5 s (duckTick, every frame from updateAudioMix) */
const DK={k:1,until:0,cur:1};
export function duck(k,sec){const now=performance.now();DK.k=now<DK.until?Math.min(DK.k,k):k;DK.until=Math.max(DK.until,now+sec*1000);duckTick();}
function duckTick(){const now=performance.now(),st=window.__mikoStory,mem=st&&((st.MEM&&st.MEM.on)||(st.END&&st.END.on));let k=now<DK.until?DK.k:1;if(mem)k=Math.min(k,0.6);
  if(Math.abs(k-DK.cur)<1e-3)return;const down=k<DK.cur;DK.cur=k;const c=AU.ctx;
  if(c&&AU.duckA){const t=c.currentTime;for(const g of [AU.duckA.gain,AU.duckM.gain]){g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.setTargetAtTime(k,t,down?0.06:0.5);}}
  try{window.__mikoRadioDip&&window.__mikoRadioDip(k,down?200:1600);}catch(e){}}
AU.duck=duck;applyMix();/* (the menus' sound level and the radio's, before the game's audio starts) */

// --------------------------------------------------------------- jazz generator
const PROGS=[
  // ii-V-I-VI in F (Autumn-y), bars of [root, chord tones (rel), scale]
  [[55,[0,3,7,10,14]],[48,[0,4,7,10,13]],[53,[0,4,7,11,14]],[50,[0,4,7,10,13]],[55,[0,3,7,10,14]],[48,[0,4,7,10,13]],[57,[0,3,7,10,14]],[50,[0,4,7,10,13]]],
  // minor blues-ish in C
  [[48,[0,3,7,10,14]],[53,[0,3,7,10,14]],[48,[0,3,7,10,14]],[48,[0,3,7,10,14]],[53,[0,3,7,10,14]],[53,[0,3,7,10,14]],[55,[0,4,7,10,13]],[55,[0,4,7,10,13]]],
  // Bb rhythm-changes-ish A section
  [[46,[0,4,7,11,14]],[55,[0,3,7,10,14]],[48,[0,3,7,10,14]],[53,[0,4,7,10,13]],[50,[0,3,7,10,14]],[55,[0,4,7,10,13]],[48,[0,3,7,10,14]],[53,[0,4,7,10,13]]],
];
const J={bpm:104,bar:0,step:0,barStart:0,prog:PROGS[0],sect:0,lastBass:43,lastMel:67,melOn:false};
function startJazz(){J.barStart=AU.ctx.currentTime+0.2;setInterval(schedule,25);}
function schedule(){const ctx=AU.ctx;const beat=60/J.bpm;
  while(true){const st=J.step;const t=J.barStart+Math.floor(st/2)*beat+(st%2?beat*0.66:0);if(t>ctx.currentTime+0.15)break;playStep(st,t,beat);J.step++;if(J.step>=8){J.step=0;J.barStart+=beat*4;J.bar++;if(J.bar%8===0){J.sect++;if(J.sect%3===0)J.prog=pick(PROGS);J.melOn=J.sect%2===1||Math.random()<0.3;J.bpm=rnd(96,118);}}}}
function chordAt(bar){return J.prog[bar%8];}
function playStep(st,t,beat){
  if(!AU.on)return;const [root,tones]=chordAt(J.bar);const next=chordAt(J.bar+1)[0];
  // ride cymbal: ding, ding-ga-ding
  if([0,2,3,4,6,7].includes(st))ride(t,st%2?0.05:0.085);
  if(st===2||st===6)hat(t);
  if(st%2===0&&Math.random()<0.25)kick(t,0.08);
  if(st%2===1&&Math.random()<0.12)snare(t,0.03);
  if(Math.random()<0.015)snare(t,0.09);
  // walking bass on each beat
  if(st%2===0){const b=st/2;let n;if(b===0)n=root-12;else if(b===3)n=next-12+(Math.random()<0.5?1:-1);else n=root-12+pick(tones.slice(0,4));while(n<34)n+=12;while(n>52)n-=12;if(Math.abs(n-J.lastBass)>7)n+=n>J.lastBass?-12:12;if(n<34)n+=12;J.lastBass=n;bass(t,midi(n),beat*0.95);}
  // rhodes comping
  const cp={0:0.3,1:0.05,3:0.45,5:0.3,7:0.35}[st]||0;if(Math.random()<cp){const vs=[tones[1],tones[2],tones[3],tones[4]||tones[1]+12].map(x=>root+12+x);rhodes(t,vs.map(midi),beat*rnd(0.5,1.6));}
  // sax / muted trumpet lines
  if(J.melOn&&Math.random()<(st%2?0.42:0.55)){const scale=tones.concat(tones.map(x=>x+12));let best=null,bd=99;for(let k=0;k<5;k++){const c=root+12+pick(scale);const d=Math.abs(c-J.lastMel);if(d<bd&&d>0){bd=d;best=c;}}if(best){while(best>81)best-=12;while(best<60)best+=12;J.lastMel=best;sax(t,midi(best),beat*rnd(0.4,1.3));}}
  // village club thump / tam-tam drums (independent textures)
  if(AU.club>0.01&&(st===0||st===2||st===4||st===6))clubKick(t);
  if(AU.drums>0.01){if(Math.random()<0.7)djembe(t,st%2?0.5:1);}
}
function envGain(t,a,d,v,dest){const g=AU.ctx.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);g.connect(dest);return g;}
function nzHit(t,dur,type,f,v,dest,q=1){const ctx=AU.ctx;const s=ctx.createBufferSource();s.buffer=AU.noise;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=envGain(t,0.003,dur,v,dest);s.connect(fl);fl.connect(g);s.start(t,Math.random()*2);s.stop(t+dur+0.05);}
function ride(t,v){nzHit(t,0.35,'highpass',7000,v,AU.jz);const o=AU.ctx.createOscillator();o.type='square';o.frequency.value=5170;const g=envGain(t,0.002,0.25,v*0.06,AU.jz);o.connect(g);o.start(t);o.stop(t+0.3);}
function hat(t){nzHit(t,0.05,'highpass',8500,0.05,AU.jz);}
function snare(t,v){nzHit(t,0.12,'bandpass',1900,v,AU.jz,0.8);}
function kick(t,v){const o=AU.ctx.createOscillator();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(48,t+0.12);const g=envGain(t,0.003,0.25,v,AU.jz);o.connect(g);o.start(t);o.stop(t+0.3);}
function bass(t,f,dur){const ctx=AU.ctx;const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.32,t+0.012);g.gain.exponentialRampToValueAtTime(0.12,t+0.25);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;lp.connect(g);g.connect(AU.jz);
  for(const [type,m,v] of [['triangle',1,1],['sine',0.5,0.6]]){const o=ctx.createOscillator();o.type=type;o.frequency.value=f*m;const og=ctx.createGain();og.gain.value=v;o.connect(og);og.connect(lp);o.start(t);o.stop(t+dur+0.05);}}
function rhodes(t,fs,dur){const ctx=AU.ctx;for(const f of fs){const car=ctx.createOscillator();car.frequency.value=f;const mod=ctx.createOscillator();mod.frequency.value=f;const mg=ctx.createGain();mg.gain.setValueAtTime(f*1.8,t);mg.gain.exponentialRampToValueAtTime(f*0.15,t+0.9);mod.connect(mg);mg.connect(car.frequency);
  const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.055,t+0.006);g.gain.exponentialRampToValueAtTime(0.02,t+0.4);g.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.8);car.connect(g);g.connect(AU.trem);car.start(t);mod.start(t);car.stop(t+dur+0.9);mod.stop(t+dur+0.9);}}
function sax(t,f,dur){const ctx=AU.ctx;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.linearRampToValueAtTime(1900,t+0.08);lp.Q.value=1.2;const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.07,t+0.04);g.gain.setValueAtTime(0.06,t+dur*0.8);g.gain.linearRampToValueAtTime(0.0001,t+dur+0.08);lp.connect(g);g.connect(AU.jz);
  const vib=ctx.createOscillator();vib.frequency.value=5.2;const vg=ctx.createGain();vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*0.006,t+dur);vib.connect(vg);
  for(const [type,m,v] of [['sawtooth',1,0.6],['square',1.002,0.25]]){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f*0.985,t);o.frequency.exponentialRampToValueAtTime(f*m,t+0.05);vg.connect(o.frequency);const og=ctx.createGain();og.gain.value=v;o.connect(og);og.connect(lp);o.start(t);o.stop(t+dur+0.12);}
  vib.start(t);vib.stop(t+dur+0.12);nzHit(t,0.05,'bandpass',2500,0.012,AU.jz);}
function clubKick(t){const o=AU.ctx.createOscillator();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(45,t+0.1);const g=envGain(t,0.003,0.2,0.5,AU.clubG);o.connect(g);o.start(t);o.stop(t+0.25);}
function djembe(t,v){const o=AU.ctx.createOscillator();const f=pick([90,110,180,240]);o.frequency.setValueAtTime(f*1.4,t);o.frequency.exponentialRampToValueAtTime(f,t+0.05);const g=envGain(t,0.002,0.18,0.35*v,AU.drumG);o.connect(g);o.start(t);o.stop(t+0.25);nzHit(t,0.04,'bandpass',f*6,0.15*v,AU.drumG);}

// --------------------------------------------------------------- your own recordings
// Drop audio/oneshots/<name>.mp3 (or .wav/.ogg/.m4a) and it replaces the built-in synth sound of the same name.
// Several takes play at random: step_1.mp3, step_2.mp3 ... (see sfx.html for every name)
// audio/free/sfx holds the free recordings that ship with the game (CC0 / CC BY, credits in audio/free/CREDITS.md): the same, by name; where the
// owner has their own takes of a name those win, except the few old made-in-code takes (MADE), which the free ones replace.
export const SFX_FILES={};const SFX_BUF={};const SFX_PEND={};const SFX_EXT=/\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i;AU.sfxBuf=SFX_BUF;/* (for tests: what is decoded) */
/* the list comes from data/media.json (media.js): no directory listing, so it works on any static host. Each sound is fetched and
   decoded the first time it plays (decoded, the ~100 takes were ~97 MB held from the start); Miko's own sounds are warmed at once.
   On low quality: at most three takes a sound, kept mono. */
const SFX_WARM=['bark','step','jump','step_stone','step_wood','step_grass','step_soil','step_soft','nose'];
/* (and a few seconds later, the small ones a reward plays in a row: the music box's notes, real ones, BigSoundBank CC0) */
const SFX_LATER=['mbox_gs','mbox_as','mbox_c','mbox_ds','mbox_f','mbox_g'];
/* the chatter takes with children's voices (the highest pitched, the 'mama' one among them): set apart under their own name and never played */
const KIDS=/^chatter_[12]\./i,MADE=/^(drip|clack|scan|crunch)_\d+\.ogg$/i,FREE='audio/free/sfx/';
let sfxLists=0;
export async function loadSfxFiles(){if(!AU.ctx)return;if(sfxLists++)await refreshMedia();/* (again: the sound board saved new takes) */const files=listMedia('audio/oneshots').filter(f=>SFX_EXT.test(f));
  for(const k in SFX_FILES)delete SFX_FILES[k];for(const k in SFX_BUF)delete SFX_BUF[k];for(const k in SFX_PEND)delete SFX_PEND[k];
  const nm=f=>f.replace(SFX_EXT,'').toLowerCase().replace(/[_-]\d+$/,''),own={};
  for(const f of files){const name=nm(f);const name2=name==='ship_horn'?'shiphorn':KIDS.test(f)?'kids':name;(SFX_FILES[name2]=SFX_FILES[name2]||[]).push('audio/oneshots/'+encodeURIComponent(f));if(!MADE.test(f))own[name2]=1;}
  const free={};for(const f of listMedia(FREE).filter(f=>SFX_EXT.test(f)))(free[nm(f)]=free[nm(f)]||[]).push(FREE+encodeURIComponent(f));
  for(const k in free)if(!own[k])SFX_FILES[k]=free[k];
  if(!own.discover)delete SFX_FILES.discover;/* (2026-12-12: a place found plays our own fanfare, not the free glockenspiel take: the two fought) */
  for(const f of listMedia('audio/tv/shared'))if(/^kit_\w+\.m4a$/.test(f)&&!SFX_FILES[nm(f)])SFX_FILES[nm(f)]=['audio/tv/shared/'+f];/* (the flat's drum kit: the Fanal's kit samples, Virtuosity Drums, CC0) */
  if(!own.crunch&&!free.crunch&&hasMedia('audio/tv/shared/snow_1.m4a'))SFX_FILES.crunch=[1,2,3,4].map(i=>'audio/tv/shared/snow_'+i+'.m4a').filter(hasMedia);/* (a paw in the snow: the Fanal's snow steps, Corsica_S, CC0) */
  if(Q.lowDev)for(const k in SFX_FILES)SFX_FILES[k]=SFX_FILES[k].slice(0,3);
  if(files.length)console.info('[sfx] your recordings:',Object.keys(SFX_FILES).join(', '));
  for(const k of SFX_WARM)if(SFX_FILES[k])sfxLoad(k);setTimeout(()=>{for(const k of SFX_LATER)if(SFX_FILES[k])sfxLoad(k);},4000);return SFX_FILES;}
function toMono(b){if(b.numberOfChannels<2)return b;const m=AU.ctx.createBuffer(1,b.length,b.sampleRate),o=m.getChannelData(0),n=b.numberOfChannels;for(let c=0;c<n;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)o[i]+=d[i]/n;}return m;}
function sfxLoad(type){if(SFX_PEND[type])return SFX_PEND[type];const L=SFX_FILES[type]||[];
  return SFX_PEND[type]=Promise.all(L.map(async f=>{try{const r=await fetch(f);if(!r.ok)return null;let b=await AU.ctx.decodeAudioData(await r.arrayBuffer());if(Q.lowDev)b=toMono(b);return b;}catch(e){console.info('[sfx] could not decode',f);return null;}}))
    .then(B=>{B=B.filter(Boolean);if(B.length)SFX_BUF[type]=B;else delete SFX_FILES[type];return B.length;});}
/* for the modules with sounds of their own (the flat, the radio, the pig, the festival...): a take of a recording, decoded, or null (and it starts
   loading, so the next time it's there); the caller makes its synth sound instead when null */
export function recBuf(type){if(AU.synthOnly||!AU.ctx||!SFX_FILES[type])return null;if(!SFX_BUF[type]){sfxLoad(type);return null;}return bag(type);}
/* ...or played straight into the sfx bus (vol, rate, at: seconds from now, wet: to the reverb, dest): true when it played */
export function recPlay(type,o={}){if(!AU.synthOnly&&AU.ctx&&SFX_FILES[type]&&!SFX_BUF[type]){const t1=performance.now();sfxLoad(type).then(n=>{if(n&&performance.now()-t1<600)recPlay(type,o);});return true;}/* (first time: as sfx()) */
  const b=recBuf(type);if(!b||!AU.on)return !!b;const c=AU.ctx,t=c.currentTime+(o.at||0),s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=(o.rate||1)*(1+(Math.random()*2-1)*(o.vary??0.03));g.gain.value=(o.vol??1)*AU.vol.sfx;
  s.connect(g);g.connect(o.dest||AU.sfx);if(o.wet&&AU.rev){const w=c.createGain();w.gain.value=o.wet;g.connect(w);w.connect(AU.rev);}s.start(t);return true;}
try{window.__mikoRec=recPlay;}catch(e){}/* (wallmap.js has no import of this module) */
/* a few takes in a row at set times (a music box's phrase): all or nothing, so the notes never come in late one by one; false while any is still
   loading (they start loading: the caller plays its synth this once). L: [[name, at (s), vol, rate], ...]; o: vol, dest, wet */
export function recSeq(L,o={}){if(AU.synthOnly||!AU.ctx)return false;let ok=true;for(const [k] of L){if(!SFX_FILES[k])return false;if(!SFX_BUF[k]){sfxLoad(k);ok=false;}}if(!ok)return false;if(!AU.on)return true;
  const c=AU.ctx,t0=c.currentTime,g=c.createGain();g.gain.value=(o.vol??1)*AU.vol.sfx;g.connect(o.dest||AU.sfx);if(o.wet&&AU.rev){const w=c.createGain();w.gain.value=o.wet;g.connect(w);w.connect(AU.rev);}
  for(const [k,at=0,v=1,r=1] of L){const s=c.createBufferSource(),gg=c.createGain();s.buffer=bag(k);s.playbackRate.value=r;gg.gain.value=v;s.connect(gg);gg.connect(g);s.start(t0+at);}return true;}
/* the music box's notes by name (G#4 A#4 C5 D#5 F5 G5: A-flat pentatonic) */
export const MBOX={gs4:'mbox_gs',as4:'mbox_as',c5:'mbox_c',ds5:'mbox_ds',f5:'mbox_f',g5:'mbox_g'};

/* a quiet moment (paying respect, looking closely at a painting): the world's sound goes muffled and low, like music through a club-bathroom wall, then opens back up */
export function muffle(on){const c=AU.ctx;if(!c||!AU.lp||!AU.master)return;const t=c.currentTime;AU.lp.frequency.cancelScheduledValues(t);AU.lp.frequency.setValueAtTime(AU.lp.frequency.value,t);AU.lp.frequency.setTargetAtTime(on?480:20000,t,on?0.45:0.35);
  AU.master.gain.cancelScheduledValues(t);AU.master.gain.setValueAtTime(AU.master.gain.value,t);AU.master.gain.setTargetAtTime(AU.on?(on?0.9*0.42:0.9):0,t,on?0.6:0.45);}
// --------------------------------------------------------------- spatial sfx
let playerPos={x:0,z:0};
export function setListener(p){playerPos=p;AU.listener=p;}
/* the real recordings (audio/oneshots, cut from field recordings) arrive normalised: each one's level in the mix, how much its pitch wanders
   from take to take (so a bark is never the same bark twice), and how much of it goes to the reverb (far things are wetter) */
const FILE_GAIN={bark:0.32,sniff:0.13,pant:0.14,gull:0.14,flap:0.13/* (2026-12-13, the owner: the flock's wings a little loud: half) */,coo:0.14,bell:0.28,clop:0.28,horn:0.13,bikebell:0.2,hiss:0.15,meow:0.15,fwboom:0.7,trainhorn:0.25,shiphorn:0.3,shutter:0.16,creak:0.12,accordion:0.16,owl:0.16,bird:0.1,murmur:0.13,chatter:0.12,kids:0.11,lap:0.22,cheer:0.3,carpass:0.22,
  /* the free ones (audio/free/sfx), near the synth's own level */splash:0.7,step_soil:4.2,step_stone:3.4,step_wood:4,step_grass:2,step_soft:3.4,jet:0.35,crunch:0.8,discover:0.16,unlock:0.2,stamp:0.35,arrive:0.1,clink:0.08,wish:0.18,mr73:0.3,scan:0.3,squeak:0.1,chitter:0.12,siren:0.06,crackle:0.12,chimes:0.08,rustle:0.08,buzz:0.035,boat:0.12,clack:0.45,thunder:0.45,
  /* (2026-12-12, the mix: measured, SOUND_MIX.md) the loud ones at the source down to the world's ceiling (~-18 LUFS: the trains, the ship, the clack, the bell, the
     drone's scan), Miko's bark a little down (-22) and her sniff, hiss, pant and jump (a hot take, peak -5 dB) under it, the earned ones (unlock,
     wish) up a little, the lights' chime (a take at full level, peak -5 dB, over the rewards) down to sit with them. Her paws: the ground's takes came in 15 to 20 dB under her own step,
     lost under the street; now every paw sits at about -42 LUFS (her own step 2 dB up, still soft) with the street's beds 6 dB down under them (AMB_TRIM) */jump:0.5,step:1.2,chime:0.6,
  /* (2026-12-21: the last made-in-code ones swapped for real takes, BigSoundBank CC0 and Commons: set by their RMS against the synth they replace) */xbell:0.2,clapper:0.5,crewchat:0.07,sigh:0.035,shimmer:0.35,exit:0.12};
/* (2026-12-06, the owner: Miko's bark a little higher, an Italian greyhound's) */const FILE_PITCH={bark:1.22};/* (hers only: the town's dogs bark from a place, x given) */
const FILE_RATE={xbell:0.01,clapper:0.04,crewchat:0.05,sigh:0.05,shimmer:0,exit:0.02,chatter:0.07,murmur:0.06,kids:0.04,bark:0.07,sniff:0.08,gull:0.06,coo:0.05,clop:0.06,horn:0.03,bird:0.08,lap:0.06,shutter:0.03,meow:0.05,fwboom:0.08,accordion:0,trainhorn:0,shiphorn:0,bell:0.01,splash:0.08,step_soil:0.06,step_stone:0.06,step_wood:0.06,step_grass:0.06,step_soft:0.06,jet:0.04,crunch:0.06,clink:0.08,squeak:0.06,chitter:0.06,crackle:0.05,rustle:0.06,boat:0.04,clack:0.05,thunder:0.1,drip:0.1,discover:0,unlock:0,arrive:0,wish:0,mr73:0};
const FILE_WET={shimmer:0.3,exit:0.3,xbell:0.25,sigh:0.1,chatter:0.12,murmur:0.15,kids:0.12,bell:0.5,gull:0.25,horn:0.2,trainhorn:0.35,shiphorn:0.45,fwboom:0.5,owl:0.3,accordion:0.25,bark:0.12,discover:0.3,unlock:0.3,arrive:0.3,wish:0.35,clink:0.2,chimes:0.3,siren:0.3,boat:0.2,thunder:0.3,mr73:0.1,jet:0.2};
/* some sounds are rare by nature: a tourist's shutter at most every ~15 s however many cameras are about, a car horn every ~8 s */
const COOL={kids:75,shutter:15,horn:8,carpass:5,meow:20,owl:12},NEXT={};
/* takes come out of a shuffled bag: every recording plays once before any plays again, and never the same one twice running */
const BAGS={};function bag(type){const L=SFX_BUF[type];if(L.length<2)return L[0];let b=BAGS[type];if(!b||!b.q.length){const q=L.map((_,i)=>i);for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]];}if(b&&q[q.length-1]===b.last)[q[0],q[q.length-1]]=[q[q.length-1],q[0]];b=BAGS[type]={q,last:-1};}const i=b.q.pop();b.last=i;return L[i];}
const ONE_AT_A_TIME=new Set(['crewchat','accordion','trainhorn','shiphorn','carpass','cheer','pant','siren','boat','chimes','jet']),BUSY={};/* (long takes never pile on top of themselves) */
// quieted at the user's request: Miko's paw steps (and their snow / puddle versions) and the rain
const SOFT={love:0.3,step:0.05,splash:0.07,crunch:0.07,drip:0.3,step_stone:0.05,step_wood:0.05,step_grass:0.05,step_soil:0.05,step_soft:0.05};
/* how far each placed sound carries (m, to silence): most die out within a street (26); the big ones carry, the small ones only close */
const RANGE={terrmusic:38,xbell:110,trainhorn:240,clack:120,jet:700,gull:80,horn:60,bell:260,siren:380,boat:140,shiphorn:500,owl:70,accordion:40,bikebell:36,carpass:45,bird:34,chimes:30,coo:22,rustle:20,crackle:18,clapper:34,bullhorn:48,crewchat:22};
/* the rewards the rest steps back for: [down to, for seconds] (the find's fanfare the deepest and longest) */
const DUCK={discover:[0.6,1.8],/* (2026-12-13, the owner: the find a soft chime now, the street only steps back a little) */win:[0.45,3.4],wish:[0.6,2.6],unlock:[0.6,2.2],jingle:[0.7,1.8],chime:[0.75,1.4]};
const DREAM_MUTE=new Set(['bird','gull','coo','flap','owl']);/* (the town's birds: not in the dream, dream.js S.dreamOn) */
const rangeOf=(type,extra)=>(extra&&typeof extra==='object'&&extra.range)||RANGE[type]||26;
/* Miko's sniff (2026-12-14, the owner: "when smelling the sound is not good"): the recordings were 0.75 s of hiss each, fired at random
   about twice a second and piling up. Now a little burst of 2 or 3 short nasal sniffs, a breath a sniff (actors.js times them with her
   nose's dips): noise through a nasal band, a smooth rise and a quick fall (a curve, so no clicks), each burst a touch different */
const SNZ=new WeakMap();
export function sniffVoice(ctx,dest,t0,o={}){let nb=SNZ.get(ctx);if(!nb){nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=b*0.55+w*0.45;d[i]=w*0.7+b*0.3;}SNZ.set(ctx,nb);}
  const n=o.n||2,iv=o.iv||0.17,v=(o.vol??1)*0.09,p=rnd(0.9,1.1);let t=t0,end=t0;
  /* (2026-12-21: real sniffs now, short and crisp: single puffs cut from a dog breathing, BigSoundBank #1547 CC0, audio/free/sfx/nose_*; the same
     burst, the same timing; the made one below only until they're decoded) */
  if(ctx===AU.ctx&&!AU.synthOnly&&SFX_FILES.nose){if(!SFX_BUF.nose)sfxLoad('nose');else{const one=(t,a,r)=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=bag('nose');s.playbackRate.value=r;g.gain.value=a;s.connect(g);g.connect(dest);s.start(t);end=Math.max(end,t+s.buffer.duration/r);};
    const a=(o.vol??1)*0.11;for(let i=0;i<n;i++){const last=i===n-1&&n>2;one(t,a*rnd(0.78,1)*(i===0?1:0.92)*(last?0.8:1),p*rnd(0.96,1.04)*(last?0.94:1));if(i<n-1)t+=iv*rnd(0.92,1.08);}
    if(Math.random()<0.5)one(end+0.05,a*0.28,p*0.72);/* (now and then the soft puff out after) */return end;}}
  const env=(a,k)=>{const c=new Float32Array(48);for(let i=0;i<48;i++){const x=i/47;c[i]=a*(x<k?Math.pow(Math.sin(Math.PI/2*x/k),2):Math.pow(Math.cos(Math.PI/2*(x-k)/(1-k)),1.6));}return c;};
  const one=(t,dur,a,f,nas)=>{const s=ctx.createBufferSource();s.buffer=nb;const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=420;hp.Q.value=0.7;
    const air=ctx.createBiquadFilter();air.type='bandpass';air.frequency.setValueAtTime(f*0.85,t);air.frequency.linearRampToValueAtTime(f*1.12,t+dur);air.Q.value=1.2;
    const nose=ctx.createBiquadFilter();nose.type='bandpass';nose.frequency.value=f*0.46;nose.Q.value=5;const ng=ctx.createGain();ng.gain.value=nas;
    const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;lp.Q.value=0.5;const g=ctx.createGain();g.gain.value=0;
    s.connect(hp);hp.connect(air);hp.connect(nose);nose.connect(ng);air.connect(lp);ng.connect(lp);lp.connect(g);g.connect(dest);
    g.gain.setValueCurveAtTime(env(a,0.22),t,dur);s.start(t,Math.random()*0.5);s.stop(t+dur+0.02);end=Math.max(end,t+dur);};
  for(let i=0;i<n;i++){const last=i===n-1&&n>2;one(t,rnd(0.07,0.095)*(last?0.85:1),v*rnd(0.78,1)*(i===0?1:0.92)*(last?0.8:1),2300*p*rnd(0.97,1.03),0.9);if(i<n-1)t+=iv*rnd(0.92,1.08);}
  if(Math.random()<0.5)one(end+0.05,rnd(0.09,0.12),v*0.32,1500*p,1.3);/* (now and then the soft puff out after) */
  return end;}
export function sfx(type,x,z,extra){
  const ctx=AU.ctx;if(!ctx||!AU.on)return;
  if(S.dreamOn&&DREAM_MUTE.has(type))return;/* (2026-12-13, the owner: no birds in the dream, so none heard) */
  if(x===undefined&&DUCK[type])duck(...DUCK[type]);/* (a reward: the street, the music and the radio dip under it: the mix) */
  if(AU.log&&x!==undefined)AU.log.push([type,+x.toFixed(1),+z.toFixed(1),+Math.hypot(x-playerPos.x,z-playerPos.z).toFixed(1),rangeOf(type,extra)]);/* (tests: what played where) */
  if(SFX_FILES[type]&&!SFX_BUF[type]&&!AU.synthOnly&&type!=='sniff'){const t1=performance.now();sfxLoad(type).then(n=>{if(n&&(type==='thunder'||performance.now()-t1<600))sfx(type,x,z,extra);});return;}/* (first time: fetched and decoded, then played if that took under 0.6 s; thunder may come late) */
  if(AU.indoor&&x!==undefined&&Math.hypot(x-playerPos.x,z-playerPos.z)>4)return;/* in the flat: nothing from outside (Miko's own sounds still play) */
  const t0=ctx.currentTime;let vol=1,pan=0;
  if(x!==undefined){const dx=x-camera.position.x,dz=z-camera.position.z,d=Math.hypot(dx,dz);const range=rangeOf(type,extra);vol=clamp(1-d/range,0,1);if(extra&&extra.range)vol=Math.min(1,Math.pow(vol,1.7)*1.4);/* (the hour from the basilica: heard far, much softer far off) */if(vol<=0)return;const fwd=new V3();camera.getWorldDirection(fwd);pan=clamp((dx*-fwd.z+dz*fwd.x)/(d+0.1),-1,1)*0.8;}
  if(extra&&typeof extra==='object'&&extra.vol)vol*=extra.vol;/* (the street's loudness: ambientOneShots) */
  const out=ctx.createGain();out.gain.value=vol*AU.vol.sfx*(SOFT[type]||1);const p=ctx.createStereoPanner();p.pan.value=pan;out.connect(p);p.connect(AU.indoor&&x!==undefined?occW(x,z):AU.sfx);/* (in the flat: through its walls) */
  const osc=(type,f0,f1,dur,v,delay=0,dest=out)=>{const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t0+delay);o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t0+delay+dur);const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t0+delay);g.gain.exponentialRampToValueAtTime(v,t0+delay+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t0+delay+dur);o.connect(g);g.connect(dest);o.start(t0+delay);o.stop(t0+delay+dur+0.05);};
  const nz=(dur,ft,f,v,q=1,delay=0)=>{const s=ctx.createBufferSource();s.buffer=AU.noise;const fl=ctx.createBiquadFilter();fl.type=ft;fl.frequency.value=f;fl.Q.value=q;const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t0+delay);g.gain.exponentialRampToValueAtTime(v,t0+delay+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t0+delay+dur);s.connect(fl);fl.connect(g);g.connect(out);s.start(t0+delay,Math.random()*2);s.stop(t0+delay+dur+0.05);};
  const pawRec=(ft,f,rate,g,gain=0)=>{const L=!AU.synthOnly&&SFX_BUF.step;if(!L){nz(0.035,'highpass',rnd(1800,3000),0.3*g);return;}const s=ctx.createBufferSource();s.buffer=bag('step');s.playbackRate.value=rate*(1+(Math.random()*2-1)*0.04);
    const fl=ctx.createBiquadFilter();fl.type=ft;fl.frequency.value=f;fl.gain.value=gain;const gg=ctx.createGain();gg.gain.value=g;s.connect(fl);fl.connect(gg);gg.connect(out);s.start(t0);};
  if(type==='thunder'&&!(SFX_BUF.thunder&&!AU.synthOnly)){const k=extra||1;nz(2.6,'lowpass',150,0.8*k,0.7,0);nz(1.4,'lowpass',380,0.35*k,0.8,0.04);nz(3.6,'lowpass',85,0.65*k,0.5,0.35);nz(2.2,'lowpass',120,0.4*k,0.6,1.2);return;}/* a storm's thunder: low rolls of noise, a crack in front */
  if(SFX_BUF[type]&&!AU.synthOnly&&type!=='sniff'){if(BUSY[type]>t0)return;if(COOL[type]){if((NEXT[type]||0)>t0)return;NEXT[type]=t0+COOL[type]*(0.7+Math.random()*0.6);}const s=ctx.createBufferSource();s.buffer=bag(type);const r=FILE_RATE[type]||0.02;s.playbackRate.value=(x==null?FILE_PITCH[type]||1:1)*(extra&&extra.pitch||1)/* (2026-12-14, the owner: Pique's dog barks back lower) */*(1+(Math.random()*2-1)*r);
    out.gain.value*=FILE_GAIN[type]??1;if(type==='fwboom')out.gain.value*=clamp(1.3-(extra||1500)/3200,0.25,1);if(type==='thunder')out.gain.value*=extra||1;/* (a far bolt: softer, as the synth) */if(FILE_WET[type]){const w=ctx.createGain();w.gain.value=FILE_WET[type];out.connect(w);w.connect(AU.rev);}
    if(ONE_AT_A_TIME.has(type))BUSY[type]=t0+s.buffer.duration/s.playbackRate.value;s.connect(out);s.start();return;}
  switch(type){
    case 'terrmusic':{out.connect(AU.rev);const root=pick([57,60,62,55]),ch=pick([[0,4,7,11],[0,3,7,10],[0,4,7,9]]);for(let i=0;i<8;i++){const f=midi(root+ch[i%4]+(i>=4?12:0)),dl=i*0.22+rnd(0,0.03);osc('triangle',f,f*0.998,1.1,0.05,dl);osc('sine',f*2,f*2,0.5,0.015,dl);}break;}/* a guitar's arpeggio from a terrace on Place Jacques-Cartier, soft and far */
    case 'bark':{out.connect(AU.rev);const n=Math.random()<0.5?2:1;for(let i=0;i<n;i++){const dl=i*0.17,f=rnd(990,1180);osc('sawtooth',f,f*0.55,0.13,0.18,dl);osc('triangle',f*1.5,f*0.8,0.1,0.12,dl);nz(0.06,'bandpass',1800,0.25,2,dl);}break;}
    case 'squeak':osc('sine',rnd(2800,3400),rnd(3800,4400),0.05,0.06);osc('sine',4200,2900,0.07,0.05,0.06);break;
    case 'chitter':for(let i=0;i<6;i++)nz(0.03,'bandpass',rnd(2200,3200),0.12,6,i*0.045);break;
    case 'step':nz(0.035,'highpass',rnd(1800,3000),0.035);break;
    /* paw steps by ground (actors.js pawSound): the step recording coloured for the surface, with a layer of its own texture on top */
    case 'step_stone':pawRec('highshelf',2400,1.06,1.1,6);nz(0.018,'bandpass',rnd(2600,3600),0.3,5);break;/* cobbles and pavers: a little clack */
    case 'step_wood':pawRec('lowpass',1500,0.86,1.1);osc('sine',rnd(150,190),85,0.09,0.5);nz(0.03,'bandpass',rnd(500,700),0.2,2);break;/* boards: a hollow knock */
    case 'step_grass':pawRec('lowpass',800,0.92,0.45);nz(0.1,'highpass',rnd(3500,5200),0.25);nz(0.08,'bandpass',rnd(1300,2100),0.18,0.8,0.01);break;/* a soft swish */
    case 'step_soil':pawRec('lowpass',1200,0.9,0.55);nz(0.06,'bandpass',rnd(1500,2400),0.35,1.2);nz(0.045,'lowpass',520,0.25,1,0.012);break;/* gravel and dust: a small crunch */
    case 'step_soft':pawRec('lowpass',600,0.9,0.6);osc('sine',120,70,0.06,0.25);break;/* playground rubber: a dull pat */
    case 'splash':nz(0.08,'bandpass',rnd(900,1500),0.06,1.5);break;
    case 'discover':{/* a place found (2026-12-13, the owner: not a celebration, "knowledge obtained", cozy and cute): a little music box (knowledge.js): four soft tines rising over a felt pad, one glass ting */knowledge(ctx,out,AU.rev,t0+0.02);break;}
    case 'shimmer':{/* the old find sound, kept for the discovery film's opening: a soft rising shimmer, a warm chord swelling underneath */out.connect(AU.rev);
      [523.25,659.25,783.99,987.77,1318.51].forEach((f,i)=>{osc('triangle',f,f,0.9,0.055/(1+i*0.25),i*0.1);osc('sine',f*2,f*2,0.7,0.018,i*0.1+0.02);});
      for(let i=0;i<6;i++)osc('sine',2093+i*331,2093+i*331,0.25,0.008,0.5+i*0.06);
      [261.63,392,523.25,659.25].forEach((f,i)=>{osc('sine',f,f*1.003,2.4,0.035,0.18+i*0.04);osc('triangle',f/2,f/2,2.0,0.012,0.2);});break;}
    case 'jingle':{/* (2026-12-10, the owner: the glasses and the radio picked up: a softer, pleasant jingle) a music box: four sine bells rising, soft, round, in the room's reverb, and a quiet warm chord under the last */
      /* (2026-12-21: a real music box now, its notes BigSoundBank CC0: A-flat, C, E-flat, G rising, and the chord's three under the last) */
      if(recSeq([[MBOX.gs4,0,1],[MBOX.c5,0.11,0.9],[MBOX.ds5,0.22,0.85],[MBOX.g5,0.33,0.85],[MBOX.gs4,0.36,0.3],[MBOX.c5,0.37,0.26],[MBOX.ds5,0.38,0.22]],{vol:0.08,wet:0.35}))break;
      out.connect(AU.rev);
      [659.25,783.99,987.77,1318.51].forEach((f,i)=>{osc('sine',f,f*0.999,1.3,0.026/(1+i*0.15),i*0.11);osc('sine',f*2,f*2,0.5,0.004,i*0.11+0.005);});
      [329.63,493.88,659.25].forEach(f=>osc('sine',f,f*1.001,1.8,0.011,0.36));break;}
    case 'unlock':{/* an item earned: a bright little fanfare that resolves on a held chord (original) */out.connect(AU.rev);
      [587.33,739.99,880,1174.66].forEach((f,i)=>{osc('triangle',f,f*0.998,0.22,0.06,i*0.13);osc('square',f,f,0.12,0.012,i*0.13);});
      [880,1108.73,1479.98].forEach(f=>{osc('triangle',f,f*1.002,1.6,0.045,0.56);osc('sine',f*2,f*2,1.2,0.012,0.6);});break;}
    case 'love':{/* soft & bubbly but felt: a round semi-high thump with a little body, then rising bubble blips */const lg=AU.ctx.createGain();lg.gain.value=0.2;out.connect(lg);lg.connect(AU.rev);
      osc('sine',560,300,0.2,0.2);osc('sine',190,110,0.22,0.16);osc('triangle',280,160,0.14,0.06);osc('sine',880,1240,0.08,0.07,0.09);osc('sine',1180,1620,0.07,0.055,0.17);osc('sine',1500,1980,0.06,0.04,0.24);break;}
    case 'arrive':out.connect(AU.rev);osc('sine',784,783,0.9,0.05);osc('sine',1174.7,1174,1.2,0.04,0.11);break;/* the waypoint reached: two soft notes */
    case 'chime':out.connect(AU.rev);[880,1318.5,1760,2637].forEach((f,i)=>osc('sine',f,f*0.999,2.2,0.12/(i+1),i*0.07));break;
    case 'flap':for(let i=0;i<7;i++)nz(0.025,'lowpass',900,0.18,1,i*0.07);break;/* (half, as the take's) */
    case 'hiss':nz(0.7,'highpass',3500,0.12);break;
    case 'yawn':{/* the waking (onboard.js): a dog's yawn, a breath drawn up into a little squeak and let go, low and soft */const s=ctx.createBufferSource();s.buffer=AU.noise;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.Q.value=2.4;
      bp.frequency.setValueAtTime(380,t0);bp.frequency.exponentialRampToValueAtTime(1250,t0+0.55);bp.frequency.exponentialRampToValueAtTime(360,t0+1.6);const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(0.045,t0+0.3);g.gain.exponentialRampToValueAtTime(0.025,t0+1.0);g.gain.exponentialRampToValueAtTime(0.0001,t0+1.75);
      s.connect(bp);bp.connect(g);g.connect(out);s.start(t0,Math.random()*2);s.stop(t0+1.85);osc('sine',560,900,0.42,0.01,0.12);osc('sine',900,420,0.75,0.008,0.5);break;}
    case 'sigh':nz(1.4,'lowpass',620,0.03,0.7);nz(0.9,'bandpass',900,0.012,1.2,0.1);break;/* (a long breath out, settling) */
    case 'buzz':osc('sawtooth',120,119,extra||0.22,0.02);osc('square',240,240,(extra||0.22)*0.8,0.006);nz(extra||0.22,'bandpass',2400,0.015,4);break;/* a tired lamp's ballast (wow.js) */
    case 'sniff':sniffVoice(ctx,out,t0+0.005,extra&&typeof extra==='object'?extra:{});break;/* (hers, a burst timed by actors.js; a find's or the glass's: two) */
    case 'scan':out.connect(AU.rev);osc('square',1200,1200,0.06,0.04);osc('square',1600,1600,0.06,0.04,0.1);osc('square',2000,2000,0.12,0.04,0.2);break;
    case 'jump':nz(0.04,'lowpass',rnd(380,460),0.07);nz(0.11,'bandpass',rnd(900,1100),0.05,1.6,0.015);osc('sine',rnd(4700,5100),4600,0.16,0.012,0.03);osc('sine',rnd(6200,6600),6100,0.12,0.008,0.06);break;/* a push off the paws, a short huff of breath and a tiny jingle of her collar tag */
    case 'gull':{out.connect(AU.rev);for(let i=0;i<3;i++){const dl=i*0.28;osc('sawtooth',rnd(1300,1600),rnd(700,900),0.22,0.05,dl);osc('sine',rnd(2600,3000),rnd(1400,1800),0.2,0.04,dl);}break;}
    case 'horn':osc('square',rnd(380,420),400,0.35,0.05);osc('square',rnd(480,520),500,0.35,0.04);break;
    case 'siren':{const o=ctx.createOscillator();o.type='sine';const lf=ctx.createOscillator();lf.frequency.value=0.6;const lg=ctx.createGain();lg.gain.value=350;lf.connect(lg);lg.connect(o.frequency);o.frequency.value=1000;const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t0);g.gain.linearRampToValueAtTime(0.03,t0+1);g.gain.linearRampToValueAtTime(0.0001,t0+5);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;o.connect(lp);lp.connect(g);g.connect(out);o.start(t0);lf.start(t0);o.stop(t0+5.1);lf.stop(t0+5.1);break;}
    case 'bell':{out.connect(AU.rev);const f=pick([196,174.6,220]);[1,2.76,5.4,8.9].forEach((m,i)=>osc('sine',f*m,f*m*0.998,4.5/(1+i*0.5),0.12/(i+1)));break;}
    case 'boat':{out.connect(AU.rev);for(const f of [110,165])osc('sawtooth',f,f*0.99,2.4,0.06);break;}
    case 'xbell':{/* a level crossing's bell: one strike, bright and metallic, ringing out (xing.js strikes it about twice a second) */const f=rnd(1290,1310);osc('sine',f,f*0.997,0.42,0.075);osc('sine',f*2.76,f*2.75,0.2,0.02);osc('triangle',f*0.5,f*0.5,0.3,0.025);nz(0.012,'highpass',4200,0.05);break;}
    case 'bikebell':osc('sine',2400,2395,0.6,0.05);osc('sine',3300,3290,0.5,0.03);osc('sine',2400,2395,0.6,0.05,0.18);break;
    case 'owl':osc('sine',390,360,0.35,0.05);osc('sine',380,340,0.6,0.05,0.5);break;
    case 'chimes':out.connect(AU.rev);for(let i=0;i<5;i++){const f=pick([1318,1480,1760,1976,2217]);osc('sine',f,f,1.6,0.03,i*rnd(0.1,0.3));}break;
    case 'cheer':nz(2.4,'bandpass',900,0.08,0.5);break;
    case 'jet':{const d=extra||200;const s=ctx.createBufferSource();s.buffer=AU.brown;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=clamp(2000-d*2,300,2000);const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t0);g.gain.linearRampToValueAtTime(0.5,t0+0.8);g.gain.linearRampToValueAtTime(0.0001,t0+2.6);s.connect(lp);lp.connect(g);g.connect(out);s.start(t0,Math.random());s.stop(t0+2.7);nz(2.4,'bandpass',3000,0.02,0.5);break;}
    case 'shutter':nz(0.02,'highpass',3000,0.08);nz(0.03,'highpass',2500,0.06,1,0.07);break;
    /* the western film set (events.js): the slate's clap, the director's bullhorn (a voice's syllables through a horn: band-passed saw, no words), the crew's murmur */
    case 'clapper':nz(0.05,'highpass',1800,0.5,0.7);nz(0.09,'bandpass',900,0.35,1.2);osc('triangle',420,180,0.06,0.12);break;
    case 'bullhorn':{const n=extra&&extra.n||3,f0=rnd(150,190);for(let i=0;i<n;i++){const dl=i*0.17,f=f0*(i===n-1?1.18:1+rnd(-0.06,0.08)),d=i===n-1?0.34:0.14;const o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f,t0+dl);o.frequency.linearRampToValueAtTime(f*(i===n-1?0.82:0.97),t0+dl+d);
      const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=2.2;const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t0+dl);g.gain.exponentialRampToValueAtTime(0.16,t0+dl+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t0+dl+d);o.connect(bp);bp.connect(g);g.connect(out);o.start(t0+dl);o.stop(t0+dl+d+0.05);}
      out.connect(AU.rev);break;}
    case 'crewchat':for(let i=0;i<5;i++)nz(rnd(0.12,0.26),'bandpass',rnd(280,620),0.035,3,i*rnd(0.16,0.3));break;
    case 'clop':nz(0.04,'bandpass',rnd(700,1000),0.12,4);nz(0.04,'bandpass',rnd(700,1000),0.09,4,0.12);break;
    case 'mr73':{// the iconic three rising notes of the MR-73 métro
      out.connect(AU.rev);const notes=[311,349,392];notes.forEach((f,i)=>{const d=i*0.62;osc('square',f*0.98,f,0.6,0.035,d);osc('sine',f*2,f*2,0.6,0.02,d);});
      const s=ctx.createBufferSource();s.buffer=AU.brown;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t0);g.gain.linearRampToValueAtTime(0.5,t0+1.2);g.gain.linearRampToValueAtTime(0.0001,t0+3.4);s.connect(lp);lp.connect(g);g.connect(out);s.start(t0);s.stop(t0+3.5);
      [659,523,392].forEach((f,i)=>osc('sine',f,f,0.5,0.05,2.4+i*0.18));break;}
    case 'lap':nz(rnd(0.8,1.4),'lowpass',rnd(320,520),0.16,0.8);break;
    case 'exit':out.connect(AU.rev);[[1318.5,0],[1760,0.07],[2217.5,0.14]].forEach(([f,d])=>{osc('sine',f,f*0.998,0.42,0.016,d);osc('triangle',f*2,f*2,0.16,0.003,d);});nz(0.32,'highpass',6500,0.006,0.7,0.02);break;/* out of the door (2026-12-01): three soft high notes up, a breath of air; under half a second, felt more than heard */
    case 'creak':osc('sawtooth',rnd(90,130),rnd(70,95),rnd(0.5,0.9),0.035);break;
    // North American diesel horn: a five-chime chord, long–long–short–long (grade-crossing pattern)
    case 'trainhorn':{out.connect(AU.rev);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;lp.connect(out);let tt=0;
      for(const dur of [1.3,1.3,0.45,2.1]){for(const f of [255,311,370,440,523]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f*0.985,t0+tt);o.frequency.linearRampToValueAtTime(f,t0+tt+0.12);
          const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t0+tt);g.gain.linearRampToValueAtTime(0.075,t0+tt+0.08);g.gain.setValueAtTime(0.075,t0+tt+dur-0.12);g.gain.linearRampToValueAtTime(0.0001,t0+tt+dur);o.connect(g);g.connect(lp);o.start(t0+tt);o.stop(t0+tt+dur+0.05);}
        tt+=dur+0.22;}break;}
    // steel wheels over a rail joint: a sharp double clack with a low thud
    case 'clack':nz(0.05,'bandpass',rnd(1400,1900),0.32,3);nz(0.05,'bandpass',rnd(1400,1900),0.26,3,0.11);nz(0.12,'lowpass',220,0.45,1);nz(0.1,'lowpass',220,0.35,1,0.11);break;
    case 'shiphorn':out.connect(AU.rev);osc('sawtooth',73,72,3.2,0.05);osc('sawtooth',110,109,3.2,0.03);break;
    case 'clink':out.connect(AU.rev);for(let i=0;i<RI(1,3);i++)osc('sine',rnd(2600,4200),rnd(2600,4200),0.25,0.03,i*rnd(0.08,0.3));break;
    case 'murmur':nz(rnd(1.4,2.4),'bandpass',rnd(500,800),0.09,0.7);break;
    case 'crackle':for(let i=0;i<RI(6,14);i++)nz(0.012,'highpass',rnd(1500,4000),rnd(0.04,0.12),1,rnd(0,1.2));break;
    case 'drip':osc('sine',rnd(1400,2400),rnd(700,1100),0.09,0.05);break;
    case 'crunch':nz(0.06,'bandpass',rnd(1800,2600),0.06,1.2);nz(0.05,'lowpass',700,0.04,1,0.02);break;
    case 'bird':out.connect(AU.rev);for(let i=0;i<RI(2,5);i++){const f=rnd(2600,4200);osc('sine',f,f*rnd(1.1,1.4),0.09,0.035,i*0.13);}break;
    case 'rustle':nz(rnd(0.6,1.2),'bandpass',rnd(2500,4000),0.05,0.9);break;
    case 'answer':{/* (2026-12-23, Step 4 signals, [New] the horn chain: hornchain.js; the owner: "replace all ai sound effects with real royalty free sound effects") a busker
      answers the ship's horn with its note, an octave up: the recorded horn (shiphorn_1) sounds at about 132.5 Hz, a slightly sharp C3, so this is 265 Hz. A real note: the one
      an accordion holds alone at the start of "Parisian" (Kevin MacLeod, CC BY 4.0, in the game's Credits), the first second of the square's own busker take, accordion_1
      (396 Hz, a G4), played slower to 265 Hz. Three lengths of the hold, each laid over the end of the last where the waves line up (0.3851 s on), so it holds about two
      seconds, swells in and dies away. No recording, no answer: nothing is made in its place */
      const F=SFX_FILES.accordion||[],k=F.findIndex(f=>/accordion_1\.\w+$/.test(f));if(k<0||AU.synthOnly)break;
      if(!SFX_BUF.accordion){const t1=performance.now();sfxLoad('accordion').then(n=>{if(n&&performance.now()-t1<600)sfx(type,x,z,extra);});break;}
      if(SFX_BUF.accordion.length!==F.length)break;/* (a take that would not decode: which is which is no longer sure) */
      const b=SFX_BUF.accordion[k],r=((extra&&extra.f)||265)/396,at=0.42,cut=0.62,step=0.3851,lap=(cut-step)/r;const w=ctx.createGain();w.gain.value=0.35;out.connect(w);w.connect(AU.rev);
      for(let i=0;i<3;i++){const s=ctx.createBufferSource(),g=ctx.createGain(),t=t0+i*step/r,e=t+cut/r;s.buffer=b;s.playbackRate.value=r;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.6,t+lap);g.gain.setValueAtTime(0.6,e-lap);g.gain.linearRampToValueAtTime(0,e);
        s.connect(g);g.connect(out);s.start(t,at,cut);}break;}
    case 'accordion':{out.connect(AU.rev);const sc=[0,2,4,5,7,9,11,12],root=pick([196,220,174.6]);let t=0;for(let i=0;i<RI(5,9);i++){const f=root*Math.pow(2,pick(sc)/12);const d=pick([0.25,0.25,0.5,0.75]);osc('sawtooth',f,f,d*0.95,0.018,t);osc('square',f*1.004,f*1.004,d*0.95,0.01,t);t+=d;}break;}
    case 'fwboom':{out.connect(AU.rev);const dv=clamp(1.3-(extra||1500)/3200,0.25,1);out.gain.value*=dv;osc('sine',70,38,1.4,0.35);nz(1.8,'lowpass',160,0.5,0.8);nz(0.5,'lowpass',420,0.2,1,0.05);
      if(Math.random()<0.6)for(let i=0;i<RI(8,18);i++)nz(0.02,'highpass',rnd(2000,5000),0.05*dv,1,0.4+Math.random()*1.4);break;}
    case 'stamp':{/* a rubber stamp coming down on paper: the thump of the handle, the slap of the paper, a little rock of the stamp */osc('sine',150,62,0.16,0.32);nz(0.06,'lowpass',700,0.32,0.9);nz(0.025,'bandpass',2600,0.14,1.2,0.005);nz(0.03,'bandpass',1800,0.05,1.5,0.09);break;}
    case 'wish':out.connect(AU.rev);[1046.5,1318.5,1568,2093,2637].forEach((f,i)=>{osc('sine',f,f,2.4,0.05,i*0.16);osc('sine',f*2.01,f*2.01,1.2,0.012,i*0.16);});break;
    case 'win':out.connect(AU.rev);[587.33,739.99,880,1174.66,1479.98].forEach((f,i)=>osc('triangle',f,f,3,0.1,i*0.18));break;
  }
}
// ambient one-shots: each from a real place round Miko (AU.spots, world.js soundSpots): the water for boats and gulls, a tree for birds,
// a house front for a fire, a café's terrace, a square, the street for cars, the arterials for horns and sirens, a shop door in Chinatown
// for the chimes, the church for its bells. Their level follows the street survey (AU.loud, ambience.js): small sounds go under where
// the traffic is loud, the street's own sounds swell with it
let nextBell=0;
function ambientOneShots(){if(!AU.ctx||!AU.on||AU.indoor)return;const z=AU.zone,P=playerPos;
  const N=AU.near||{},SP=AU.spots||{},ld=AU.loud??0.3,night=!!AU.night,snow=AU.snowAmt||0;
  const jit=(p,d)=>[p[0]+rnd(-d,d),p[1]+rnd(-d,d)];const ring=(r0,r1)=>{const a=Math.random()*6.283,r=rnd(r0,r1);return [P.x+Math.cos(a)*r,P.z+Math.sin(a)*r];};
  const along=(g,sp)=>{const u=clamp(g.u+rnd(-sp,sp),0,g.l);return [g.ax+g.tx*u,g.az+g.tz*u];};/* (somewhere up or down that street) */
  const small={vol:clamp(1.15-0.65*ld,0.5,1)},street={vol:0.55+0.6*ld};
  // the water: lapping and a creaking hull at the edge, gulls over it, now and then an engine out on it; the cruise ship's horn is ambience.js's
  if(SP.water){const wd=SP.wd;if(wd<20){if(Math.random()<0.55*(1-wd/20))sfx('lap',...jit(SP.water,4));if(Math.random()<0.12)sfx('creak',...jit(SP.water,6));}
    if(wd<90&&snow<0.8&&Math.random()<0.32*(1-wd/90))sfx('gull',...jit(SP.water,18));
    if(wd<70&&Math.random()<0.035)sfx('boat',...SP.far);}
  // the cafés: cups and talk from their terraces
  if(SP.cafes&&SP.cafes.length){const k=Math.min(1,N.cafe||0.5),c=pick(SP.cafes);if(Math.random()<0.35*k)sfx('clink',...jit(c,2.5),small);if(Math.random()<0.3*k)sfx('murmur',...jit(c,4),street);}
  // Place Jacques-Cartier (world.js pjcAlive): its terraces, cups and glasses, talk, and now and then a guitar from one of them
  if(SP.pjc&&SP.pjc.length){const c=pick(SP.pjc),q=[c.x,c.z];if(Math.random()<0.5)sfx('clink',...jit(q,2.5),small);if(Math.random()<0.35)sfx('murmur',...jit(q,3),street);if(Math.random()<0.2)sfx('chatter',...jit(q,3),street);if(Math.random()<0.06){const m=jit(q,1);sfx('terrmusic',...m,small);sigEmit('music',{x:m[0],z:m[1],loud:0.5,range:40,kind:'terrace',src:'terrace'});}}
  /* voices by how busy the street is (AU.busy, from the walkers' street weights): the busiest have people passing all the time, groups
     talking; middling streets someone passing now and then; the quiet ones only a far-off murmur once in a while,
     no children's voices anywhere. Always somewhere round Miko, never on top of him */
  {const b=AU.busy??0.3;
    if(b>0.6){if(Math.random()<0.25+0.4*b)sfx('chatter',...ring(8,20));if(Math.random()<0.3*b)sfx('murmur',...ring(10,24));}
    else if(b>0.25){if(Math.random()<0.1+0.35*b)sfx(Math.random()<0.6?'chatter':'murmur',...ring(10,24));}
    else if(Math.random()<0.05)sfx('murmur',...ring(18,26));}
  // a square: the busker keeps one spot in it, pigeons about its middle
  if(SP.square){const q=[SP.square.x,SP.square.z];if((/^Place /.test(SP.square.n)||(AU.busy??0)>0.5)&&Math.random()<0.18){/* (the busker: in a real square or a busy walk, not a quiet lane) */const bp=AU.busker;if(!bp||Math.hypot(bp[0]-P.x,bp[1]-P.z)>45)AU.busker=jit(q,8);sfx('accordion',...AU.busker);sigEmit('music',{x:AU.busker[0],z:AU.busker[1],loud:0.6,range:45,kind:'accordion',src:'square busker'});}if(Math.random()<0.12)sfx('coo',...jit(q,6));}
  // the trees (the real ones, world.js TREES): birds in them (fewer at night), leaves in the wind; on the mountain at night, an owl
  {const T=SP.trees||[];if(T.length&&snow<0.5){const k=Math.min(1,T.length/4)*(night?0.5:1);if(Math.random()<0.25*k){const t=pick(T);sfx('bird',t[0],t[1],small);}if(T[0][2]<16&&Math.random()<0.2*k)sfx('rustle',T[0][0],T[0][1],{vol:small.vol*(0.6+0.6*Math.min(1,AU.wind||0))});}
    if(z==='mount'&&night&&Math.random()<0.15){const t=T.length?pick(T):N.park?ring(15,40):null;if(t)sfx('owl',t[0],t[1]);}}
  // houses: a fire crackling behind a front on a cold evening, a cat on a step
  if(N.homes&&SP.front){if(AU.cold&&night&&Math.random()<0.1)sfx('crackle',...SP.front,small);if(Math.random()<0.015)sfx('meow',...SP.front,small);}
  // the street: cars pass along the nearest road as often as the survey says (constant by McGill and Saint-Antoine, rare in the little
  // streets); horns and sirens only on the arterials (AU.art, ambience.js), sirens rarer at night
  if(SP.road&&Math.random()<0.01+0.14*ld*ld)sfx('carpass',...along(SP.road,25),street);
  {const A=AU.art;if(A&&A.d<35){/* (on the arterial itself, not a lane off it) */if(Math.random()<0.03+0.1*(ld-0.6)/0.4)sfx('horn',...along(A,40));if(Math.random()<(night?0.008:0.02))sfx('siren',...along(A,150));}}
  if((z==='plat'||z==='east')&&SP.road&&Math.random()<0.18)sfx('bikebell',...along(SP.road,20));
  // Chinatown: wind chimes from its shop doors
  if(SP.doors&&SP.doors.length&&Math.random()<0.25){const d=pick(SP.doors);sfx('chimes',d[0],d[1]);}
  if((AU.rainAmt||0)>0.3)for(let i=0;i<RI(1,4);i++)if(Math.random()<AU.rainAmt)setTimeout(()=>sfx('drip',P.x+rnd(-6,6),P.z+rnd(-6,6)),Math.random()*1400);/* (off the eaves round her) */
  if(AU.nearChurch&&performance.now()>nextBell&&!(AU.tollUntil>performance.now())){nextBell=performance.now()+rnd(20000,40000);const nc=AU.nearChurch;for(let i=0;i<4;i++)setTimeout(()=>sfx('bell',nc.x,nc.z),i*1400);sigEmit('bell',{x:nc.x,z:nc.z,loud:0.7,range:260,src:nc.name||'church',count:4});}
}
AU.tick=ambientOneShots;/* (tests: a tick by hand) */
export function updateAudioMix(dt){
  if(!AU.ctx)return;duckTick();const L=AU.L,k=Math.min(1,dt*1.5),set=(g,v)=>{if(g._tv===v&&g._sk>0){g._sk--;return;}const c=g.gain.value;g.gain.value=c+(v-c)*k;g._tv=v;g._sk=Math.abs(v-c)<1e-4?30:0;};/* (2026-12-25: a level that has arrived rests until its goal moves; looked at again twice a second) */
  const a=AU.vol.amb,RR=AU.rainRec,rec=RR&&RR.ok;set(L.rain,rec?0:0.05*AU.rainAmt*a);
  if(rec){const v=AU.on?0.7*(AU.rainAmt||0)*a:0;set(RR.g,v);if(v>0.005){RR.quiet=0;if(RR.el.paused){RR.el.play().then(()=>{if(isFinite(RR.el.duration))RR.el.currentTime=Math.random()*(RR.el.duration-20);}).catch(()=>{});}}else if((RR.quiet+=dt)>6&&!RR.el.paused)RR.el.pause();}const WR=AU.windRec,wrec=WR&&WR.ok;if(wrec){const v=AU.on?Math.min(2.4,(AU.wind||0)*(1-(AU.heat||0)*0.75)/* (by something warm: heat.js) */+(AU.hwind||0)*1.4+(AU.zoom||0)*0.9/* (a zoomie: zoomie.js) */)*0.55*a:0;set(WR.g,v);if(v>0.005){WR.quiet=0;if(WR.el.paused){WR.el.play().then(()=>{if(isFinite(WR.el.duration))WR.el.currentTime=Math.random()*Math.max(0,WR.el.duration-10);}).catch(()=>{});}}else if((WR.quiet+=dt)>6&&!WR.el.paused)WR.el.pause();}
  set(L.hum,AU.bedRec&&AU.bedRec.city?0:0.22*a);/* (the hum gives way to a recorded city bed) */set(L.water,AU.water*0.6*a);set(L.traffic,AU.traffic*0.5*a);set(L.wind,wrec?0:(AU.wind*(1-(AU.heat||0)*0.75)+(AU.hwind||0)*1.4+(AU.zoom||0)*0.9)*0.12*a);set(L.crickets,AU.crickets*0.5*a);set(L.crowd,AU.crowd*0.18*a);set(L.highway,AU.highway*0.25*a);
  const mus=AU.vol.music,ok=AU.indoor?0:1;set(AU.outside,AU.indoor?Math.max(AU.balcony||0,OCC.outG):1);/* (in the flat: the street through the glass, or the open balcony door: occlusion) *//* (out on the balcony chair, homevibe.js: the city comes up through the rail) */set(AU.music,mus);set(AU.jz,(AU.jazzZone+AU.jazzBoost)*0.8*ok);set(AU.clubG,AU.club*ok);set(AU.drumG,AU.drums*0.8*ok);
}

// --------------------------------------------------------------- the flat's walls (2026-12-01): its sounds heard through its rooms
/* The flat is a little graph: its rooms (rectangles in its own frame, given by home.js flatRooms) and what joins each pair: a wide opening,
   a doorway (this flat's have no leaves), the glass of a window, a plain wall, the outside wall. A sound in the room Miko is in comes clear;
   through a doorway softer and duller; through a wall much softer, only its low end; the street through the glass muffled, louder through the
   balcony's open door. Every pair of rooms keeps its best way through (the least loss, worked out once); every room has one gain and one
   low-pass per bus that its sounds go into (occIn), eased toward the listener's room every frame (updateOcc). Ears: Miko's. Outside the flat
   its sounds are silent. k: [gain, how much of the top end is left] for each kind of join */
const OCC={R:[],best:null,lis:-1,ch:new Map(),toLocal:null,outG:0,outF:20000,out:-1,k:{open:[0.85,0.8],door:[0.5,0.35],glass:[0.26,0.07],wall:[0.1,0.02],ext:[0.05,0.015]},log:null};AU.occ=OCC;
export function flatRooms(rooms,links,toLocal){OCC.R=rooms;OCC.toLocal=toLocal;const n=rooms.length,K=OCC.k,E=[];for(let i=0;i<n;i++)E.push([]);const id=s=>rooms.findIndex(r=>r[0]===s);OCC.out=id('out');
  const join=(a,b,kind)=>{const [g,f]=K[kind];E[a].push([b,g,f]);E[b].push([a,g,f]);};
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const A=rooms[i],B=rooms[j];if(A[0]==='out'||B[0]==='out'){join(i,j,'ext');continue;}/* (the outside: through any room's outside wall) */
    const gu=Math.max(A[1],B[1])-Math.min(A[2],B[2]),gv=Math.max(A[3],B[3])-Math.min(A[4],B[4]);if(gu<0.45&&gv<0.45&&(gu<-0.3||gv<-0.3))join(i,j,'wall');}/* (side by side: a wall between) */
  for(const [a,b,kind] of links){const i=id(a),j=id(b);if(i>=0&&j>=0)join(i,j,kind);}
  OCC.best=[];for(let s=0;s<n;s++){const c=new Array(n).fill(Infinity),f=new Array(n).fill(0),done=new Array(n).fill(false);c[s]=0;f[s]=1;/* (Dijkstra on the loss in nepers: few rooms, once) */
    for(;;){let u=-1;for(let i=0;i<n;i++)if(!done[i]&&c[i]<Infinity&&(u<0||c[i]<c[u]))u=i;if(u<0)break;done[u]=true;for(const [v,g,ff] of E[u]){const cv=c[u]-Math.log(g);if(cv<c[v]-1e-9){c[v]=cv;f[v]=f[u]*ff;}}}
    OCC.best.push(c.map((x,i)=>({g:Math.exp(-x),f:clamp(20000*f[i],140,20000)})));}}
/* the room at (u, v): the first that holds it, else the nearest within half a metre (a doorway's depth); −1 none */
export function roomAt(u,v){const R=OCC.R;let bi=-1,bd=0.5;for(let i=0;i<R.length;i++){const r=R[i];if(r[0]==='out')continue;const du=Math.max(r[1]-u,0,u-r[2]),dv=Math.max(r[3]-v,0,v-r[4]);if(!du&&!dv)return i;const d=Math.hypot(du,dv);if(d<bd){bd=d;bi=i;}}return bi;}
/* the way in for a sound at (u, v) in the flat: its room's chain into dest (the sfx bus, or the master for the TVs' own levels) */
export function occIn(u,v,dest){const c=AU.ctx;dest=dest||AU.sfx;if(!c||!OCC.best)return dest;const r=roomAt(u,v);if(r<0)return dest;const key=r+(dest===AU.master?'m':'s');let o=OCC.ch.get(key);
  if(!o){const g=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=0.5;lp.frequency.value=20000;g.gain.value=1;g.connect(lp);lp.connect(dest);o={r,g,lp,cg:1,cf:20000};if(OCC.lis>=0){const b=OCC.best[r][OCC.lis];o.cg=b.g;o.cf=b.f;g.gain.value=b.g;lp.frequency.value=b.f;}OCC.ch.set(key,o);}return o.g;}
function occW(x,z){if(!OCC.toLocal||!OCC.best)return AU.sfx;const [u,v]=OCC.toLocal(x,z);return occIn(u,v);}
/* what reaches Miko now from a sound at (u, v): { g, f } (the radio on the balcony table eases its own volume by it: homevibe.js) */
export function occAt(u,v){if(!OCC.best||OCC.lis<0)return {g:1,f:20000};const r=roomAt(u,v);return r<0?{g:1,f:20000}:OCC.best[r][OCC.lis];}
/* every frame (home.js): the listener's room, and each chain eased toward it; the street's bed through the glass */
export function updateOcc(dt,lu,lv,indoor){if(!OCC.best)return;const ear=indoor||!!(S.dreamOn&&AU.dreamEar);/* (2026-12-13, the owner: the TV heard in the dream: her ears stay in bed, dream.js AU.dreamEar, so the flat's sounds keep the room she lies in) */const li=indoor?roomAt(lu,lv):ear?OCC.lis??-1:-1;if(indoor&&li>=0)OCC.lis=li;const k=1-Math.exp(-dt*5);
  for(const o of OCC.ch.values()){const b=li>=0?OCC.best[o.r][li]:null,tg=ear?(b?b.g:o.cg):0,tf=b?b.f:o.cf;o.cg+=(tg-o.cg)*k;o.cf*=Math.pow(tf/o.cf,k);o.g.gain.value=o.cg;o.lp.frequency.value=o.cf;}
  const bo=li>=0&&OCC.out>=0?OCC.best[OCC.out][li]:null;OCC.outG=indoor&&bo?0.45*bo.g:0;OCC.outF=indoor&&bo?bo.f:20000;if(AU.outLP)AU.outLP.frequency.value=indoor?Math.max(OCC.outF,(AU.balcony||0)>0?16000:0):20000;
  if(OCC.log&&li>=0)OCC.log.push([OCC.R[li][0],...[...OCC.ch.values()].map(o=>OCC.R[o.r][0]+':'+o.cg.toFixed(3)+'/'+Math.round(o.cf))]);}

// passing trains: one looped low diesel rumble + wheel roar, its level and pan set every frame by trains.js
let TR=null;export function trainRumble(v,pan){const ctx=AU.ctx;if(!ctx)return;if((AU.metroRum||0)>v){v=AU.metroRum;pan=AU.metroPan||0;}/* (a métro under the street, wow.js) */
  if(!TR){const src=ctx.createBufferSource();src.buffer=AU.brown;src.loop=true;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;
    const src2=ctx.createBufferSource();src2.buffer=AU.noise;src2.loop=true;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=700;bp.Q.value=0.6;const g2=ctx.createGain();g2.gain.value=0.12;
    const eng=ctx.createOscillator();eng.type='sawtooth';eng.frequency.value=38;const eg=ctx.createGain();eg.gain.value=0.25;const el=ctx.createBiquadFilter();el.type='lowpass';el.frequency.value=160;
    const g=ctx.createGain();g.gain.value=0;const pn=ctx.createStereoPanner();src.connect(lp);lp.connect(g);src2.connect(bp);bp.connect(g2);g2.connect(g);eng.connect(el);el.connect(eg);eg.connect(g);g.connect(pn);pn.connect(AU.sfx);
    src.start();src2.start();eng.start();TR={g,pn,eng,syn:[src,src2,eng]};}
  /* a recording of an old rubber-tyred métro, inside (audio/free/sfx/rumble, CC0) takes over from the synth once it's decoded */
  if(TR.syn&&v>0.001){const b=recBuf('rumble');if(b){const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=Math.min(b.duration,20);/* (cut to loop at 20 s: the AAC pad after it is skipped) */const rg=ctx.createGain();rg.gain.value=0.5;s.connect(rg);rg.connect(TR.g);s.start(0,Math.random()*b.duration);for(const x of TR.syn)try{x.stop();}catch(e){}TR.syn=null;TR.rec=s;}}
  {const n=performance.now();if(n<(TR.nx||0)&&Math.abs(v-TR.lv)<0.04)return;TR.nx=n+80;TR.lv=v;}/* (twelve times a second: it eases over 0.15 s) */
  const t=ctx.currentTime;TR.g.gain.setTargetAtTime(AU.on&&!AU.indoor?v*0.9:0,t,0.15);TR.pn.pan.setTargetAtTime(pan,t,0.15);if(TR.rec)TR.rec.playbackRate.setTargetAtTime(0.85+v*0.25,t,0.3);else TR.eng.frequency.setTargetAtTime(34+v*10,t,0.3);}
