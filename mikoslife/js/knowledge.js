// ============================================================================
//  The found-it sound, take two (2026-12-13, the owner: "not a celebration sound, an aesthetic sound = knowledge obtained, cozy and cute").
//  A little music box: four soft tines rising (F A C, then a lifted E), a warm felt-piano pad swelling in under them on Fmaj9, one high
//  glass "ting" as it settles, and a breath of air. ~2.6 s, gentle attack, nothing loud, the same every time. Procedural, no imports:
//  audio.js plays it into the sfx bus (knowledge(ctx, out, rev, t0)); a test page can render it offline.
// ============================================================================
const mf=n=>440*Math.pow(2,(n-69)/12);
export function knowledge(c,dest,rev,t0,vol=1){
  const bus=c.createGain();bus.gain.value=0.5*vol;/* (peak ~0.27 dry at the sfx bus: under the old fanfare, a touch over the first find sound) */
  const warm=c.createBiquadFilter();warm.type='lowpass';warm.frequency.value=7200;warm.Q.value=0.5;/* (rounds the top: cozy, never shrill) */
  const lim=c.createDynamicsCompressor();lim.threshold.value=-14;lim.knee.value=8;lim.ratio.value=6;lim.attack.value=0.004;lim.release.value=0.25;
  bus.connect(warm);warm.connect(lim);lim.connect(dest);
  if(rev){const w=c.createGain();w.gain.value=0.6;lim.connect(w);w.connect(rev);}
  /* a music-box tine: the fundamental, its bright 3rd-ish partial gone fast, a tiny click of the comb, a hair of vibrato as it rings */
  const tine=(n,at,v,dec=1.6)=>{const t=t0+at,f=mf(n);
    for(const [m,k,d] of [[1,1,dec],[2.0,0.22,dec*0.5],[4.2,0.1,dec*0.16],[6.8,0.04,0.09]]){const o=c.createOscillator();o.type='sine';o.frequency.value=f*m;
      const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v*k,t+0.006);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
      if(m===1){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.2;lg.gain.value=f*0.0025;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+d+0.05);}
      o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+0.05);}};
  /* the pad: two soft triangles a few cents apart per note, a slow swell, low-passed like felt */
  const pad=(n,at,v,dur)=>{const t=t0+at,f=mf(n),lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=0.3;lp.frequency.setValueAtTime(500,t);lp.frequency.linearRampToValueAtTime(1500,t+0.6);lp.frequency.setTargetAtTime(700,t+0.9,0.5);
    const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.45);g.gain.setTargetAtTime(0.0001,t+dur,0.45);lp.connect(g);g.connect(bus);
    for(const d of [-6,6]){const o=c.createOscillator();o.type='triangle';o.frequency.value=f;o.detune.value=d;o.connect(lp);o.start(t);o.stop(t+dur+2.2);}};
  /* air: a breath of filtered noise rising and gone */
  const nb=c.createBuffer(1,Math.floor(c.sampleRate*1.6),c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  {const t=t0+0.05,s=c.createBufferSource();s.buffer=nb;const bp=c.createBiquadFilter();bp.type='bandpass';bp.Q.value=0.8;bp.frequency.setValueAtTime(1800,t);bp.frequency.exponentialRampToValueAtTime(6500,t+1.2);
    const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.012,t+0.5);g.gain.exponentialRampToValueAtTime(0.0001,t+1.5);s.connect(bp);bp.connect(g);g.connect(bus);s.start(t);s.stop(t+1.55);}
  // the tines (MIDI: F5 77, A5 81, C6 84, E6 88), unhurried, the last one a little later, like a thought landing
  [[77,0,0.10],[81,0.13,0.095],[84,0.26,0.09],[88,0.46,0.11]].forEach(([n,at,v])=>tine(n,at,v,n>86?2.2:1.5));
  tine(65,0.46,0.035,1.8);/* (a soft F under the last one) */
  // the pad under it: Fmaj9 (F3 C4 E4 G4 A4)
  [[53,0.05],[60,0.04],[64,0.035],[67,0.03],[69,0.03]].forEach(([n,v])=>pad(n,0.1,v,1.4));
  // the settle: one glass ting high up, and its quieter echo
  tine(96,0.78,0.03,1.2);tine(100,0.98,0.016,1.0);
  return 2.6;}
