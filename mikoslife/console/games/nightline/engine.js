// NIGHTLINE: engines. Real motors, each straightened to one steady speed and looped: four speeds, with the foot down and off it, crossfaded by revs and load.
const ANCH = [1300, 2700, 4600, 7000]; // rpm of each loop
const TURBO = { 4: 1, 6: 0.6 }; // how loud it spools
export const voiceOf = (cyl) => ({ turbo: TURBO[cyl] || 0 });
/** the recordings, once they are in: e8_2a = eight cylinders, third speed, foot down */
export const REC = new Map();
export const loops = (cyl) => ANCH.map((_, i) => [REC.get(`e${cyl}_${i}a`), REC.get(`e${cyl}_${i}b`)]);
export class Engine {
  /** full = every loop (your own car). Otherwise three loops, enough for a car across the road */
  constructor(ctx, out, full) { this.ctx = ctx; this.out = out; this.full = full; this.nodes = []; this.cyl = 0; }
  set(cyl) { if (this.cyl === cyl || !REC.size) return; this.stop(); this.cyl = cyl; const L = loops(cyl); L.forEach((p, i) => { if (!this.full && i === 0) return; for (let k = 0; k < (this.full ? 2 : 1); k++) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = p[k].b; s.loop = true; s.loopStart = 0.03; s.loopEnd = 0.03 + p[k].len; g.gain.value = 0; s.connect(g).connect(this.out); s.start(0, Math.random() * p[k].len * 0.9); this.nodes.push({ s, g, r: ANCH[i], i, k }); } }); }
  stop() { for (const n of this.nodes) { n.s.stop(); n.s.disconnect(); n.g.disconnect(); } this.nodes = []; this.cyl = 0; }
  update(rpm, load, vol, dop = 1) {
    const t = this.ctx.currentTime, lo = this.full ? 0 : 1; let a = lo; while (a < 2 && rpm > ANCH[a + 1]) a++; const f = Math.max(0, Math.min(1, (rpm - ANCH[a]) / (ANCH[a + 1] - ANCH[a])));
    for (const n of this.nodes) { const w = n.i === a ? Math.cos(f * 1.5708) : n.i === a + 1 ? Math.sin(f * 1.5708) : 0, l = this.full ? (n.k ? Math.sqrt(1 - load) : Math.sqrt(load)) : 1; n.g.gain.setTargetAtTime(w * l * vol, t, 0.025); n.s.playbackRate.setTargetAtTime(Math.max(0.3, Math.min(3, rpm / n.r * dop)), t, 0.02); }
  }
}
