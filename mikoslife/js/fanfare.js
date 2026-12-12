// ============================================================================
//  The found-it fanfare (2026-12-12, the owner: "more loud and iconic and celebration vibe"). Our own short motif, the same every time:
//  a quick brass triplet up D major (D F# A), a held B over a G chord (the IV), a run A B C#, and it lands on a big D major chord with a
//  timpani hit under it, bells sparkling up over it and a shimmer dying away in the reverb. ~2.4 s. Detuned saws through a low-pass that
//  opens on each swell; the whole thing through its own limiter so it can be loud and never clip. No imports: audio.js plays it into the
//  sfx bus, and a test page can render it offline (fanfare(offlineCtx, dest, dest, 0)).
// ============================================================================
const mf=n=>440*Math.pow(2,(n-69)/12);
/* c: the context, dest: where the dry sound goes, rev: the reverb's input (or null), t0: when, vol: its level (1 = the game's) */
export function fanfare(c,dest,rev,t0,vol=1){
  const bus=c.createGain();bus.gain.value=0.62*vol;
  const lim=c.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=3;lim.ratio.value=16;lim.attack.value=0.002;lim.release.value=0.2;
  const trim=c.createGain();trim.gain.value=0.48;/* (peak ~0.36 at the sfx bus: ~2.5x the old find sound, 0.14) */bus.connect(lim);lim.connect(trim);trim.connect(dest);
  if(rev){const w=c.createGain();w.gain.value=0.42;trim.connect(w);w.connect(rev);}
  /* brass: three saws a few cents apart, a low-pass that flares open on the attack then settles, a quick swell in */
  const brass=(n,at,dur,v,br=3200,swell=0.03)=>{const t=t0+at,f=mf(n),lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=1.1;
    lp.frequency.setValueAtTime(Math.min(12000,f*1.6),t);lp.frequency.linearRampToValueAtTime(Math.min(12000,br),t+swell+0.03);lp.frequency.setTargetAtTime(Math.min(12000,br*0.55),t+swell+0.05,0.3);
    const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v,t+swell);g.gain.setTargetAtTime(v*0.72,t+swell+0.02,0.14);g.gain.setTargetAtTime(0.0001,t+dur,dur>0.6?0.22:0.06);lp.connect(g);g.connect(bus);
    for(const d of [-8,0,8]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=d+(Math.random()-0.5)*2;o.connect(lp);o.start(t);o.stop(t+dur+1.2);}};
  /* a bell: a sine and its bright inharmonic partial, struck */
  const bell=(n,at,v,dec=1.1)=>{const t=t0+at,f=mf(n);for(const [m,k,d] of [[1,1,dec],[2.76,0.35,dec*0.35],[5.4,0.12,dec*0.18]]){const o=c.createOscillator();o.type='sine';o.frequency.value=f*m;const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v*k,t+0.004);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+0.05);}};
  /* noise, filtered: the timpani's skin and the shimmer */
  const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const noise=(at,dur,type,f,q,v,a=0.004)=>{const t=t0+at,s=c.createBufferSource();s.buffer=nb;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(bus);s.start(t);s.stop(t+dur+0.05);};
  /* the timpani: a low D that drops into pitch, its fifth's overtone, a soft thud of skin */
  const timp=(n,at,v)=>{const t=t0+at,f=mf(n);for(const [m,k,d] of [[1,1,1.5],[1.5,0.32,0.6],[2,0.14,0.4]]){const o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(f*m*1.18,t);o.frequency.exponentialRampToValueAtTime(f*m,t+0.07);const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v*k,t+0.006);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+0.05);}noise(at,0.18,'lowpass',420,0.7,v*0.35,0.003);};
  // the motif (MIDI: D5 74, F#5 78, A5 81, B5 83, C#6 85, D6 86)
  [[74,0],[78,0.09],[81,0.18]].forEach(([n,at])=>brass(n,at,0.1,0.16,3400,0.018));/* the triplet up */
  brass(83,0.3,0.36,0.2,3600,0.03);[55,62,67,71].forEach(n=>brass(n,0.3,0.38,0.07,1800,0.05));timp(43,0.3,0.22);/* B held over G (the IV) */
  [[81,0.72],[83,0.8],[85,0.88]].forEach(([n,at])=>brass(n,at,0.07,0.15,3600,0.014));/* the run */
  // the landing (0.98 s): D6 on top, a full D major under it, the timpani, a cymbal swell of noise
  const L=0.98;brass(86,L,1.15,0.22,4200,0.04);[38,45,50,54,57,62,66,69].forEach(n=>brass(n,L,1.25,n<50?0.09:0.065,n<50?1200:2600,0.06));
  timp(38,L,0.5);timp(50,L+0.02,0.12);noise(L,1.4,'highpass',5200,0.5,0.06,0.02);
  // bells sparkling up over it, then the shimmer dying away (mostly in the reverb)
  [86,90,93,98,102,105].forEach((n,i)=>bell(n,L+0.04+i*0.07,0.07/(1+i*0.15),1.3));bell(98,L+0.62,0.05,1.8);bell(93,L+0.74,0.04,1.8);
  for(let i=0;i<10;i++)bell(98+[0,4,7,12][i%4],L+0.5+i*0.09,0.018*(1-i/12),0.5);
  noise(L+0.1,2.2,'bandpass',7800,1.4,0.035,0.4);
  return 2.4;}
