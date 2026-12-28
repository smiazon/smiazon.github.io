// Dev mode: any part, any visitor, any light. It plays on a copy of the save.
import { DEV } from './devsave.js';
import { ORDER, CAST } from './story.js';
import { WHO } from './guests.js';
const NAMES = ['Ball', 'Kettle', 'Slippers', 'Plant', 'Hare', 'Picture', 'Moon', 'Wait'];
export class Dev {
  constructor(G) { this.G = G; this.open = false; this.el = G.ui.dev; }
  toggle(v = !this.open) { this.open = v; this.el.classList.toggle('off', !v); if (v) { this.draw(); this.G.inp.unlock(); } }
  draw() {
    const G = this.G, S = G.story, el = this.el, sect = [
      ['Part', [['Wake', () => S.go(0, false, true)], ...NAMES.map((n, i) => [n, () => S.go(i), S.round === i && !S.done]), ['After', () => S.go(7, true), S.done]]],
      ['Now', [['Next step', () => this.skip()], ['Go out', () => this.out()], ['Behind', () => this.out(-1)], ['Go in', () => G.put(4.6, 5.9, 3.4, 1)], ['Night flat', () => { G.out.locked = false; G.put(4.6, 5.9, 3.4, 2); }]]],
      ['Visitors', Object.keys(WHO).map((id) => [WHO[id].name, () => { const g = G.guests[id], f = G.miko.fwd, p = G.miko.pos; if (g.on) g.hide(); else { g.anchor = false; g.b.want.fill = 1; g.show({ x: p.x + f.x * 1.3, z: p.z + f.z * 1.3 }, G.mode ? 'in' : 'out'); S.speak(id, 'heart'); } }, G.guests[id].on])],
      ['Light', ['day', 'gold', 'rose', 'dusk', 'night', 'dawn'].map((m) => [m[0].toUpperCase() + m.slice(1), () => { G.outMood = m; G.inMood = m === 'night' ? 'night' : m; G.moodTo(m, 1.5); }, G.mood === m])],
      ['Time', [['Stop', 0], ['Slow', .25], ['Normal', 1], ['Fast', 3]].map(([n, r]) => [n, () => { DEV.rate = r; }, DEV.rate === r])],
      ['Look', [['Fly', () => { DEV.fly = !DEV.fly; }, DEV.fly], ['Frame numbers', () => { DEV.numbers = !DEV.numbers; }, DEV.numbers], ['Close', () => this.toggle(false)]]]];
    el.innerHTML = ''; for (const [h, L] of sect) { const t = document.createElement('h3'); t.textContent = h; const g = document.createElement('div'); g.className = 'g'; for (const [n, fn, on] of L) { const b = document.createElement('button'); b.textContent = n; if (on) b.className = 'sel'; b.addEventListener('click', () => { if (!G.playing) { G.play(false); } fn(); b.blur(); this.draw(); }); g.append(b); } el.append(t, g); }
  }
  out(side = 1) { const G = this.G; G.put(4.6, 5.9, 0, 0); G.mode = 0; G.miko.pos.set(G.out.pos.x + .3, 0, G.out.pos.z - 2.6 * side); G.miko.yaw = side > 0 ? Math.PI : 0; G.placeFlat(side); G.rec = [[0, 0]]; G.recAt = G.miko.pos.clone(); G.rec0 = G.miko.pos.clone(); G.moodTo(G.outMood, .3); G.cy = G.miko.yaw + Math.PI + .3; G.snapCam = true; if (G.on.leave) G.on.leave(); }
  /** Finish this part and start the next. */
  skip() { const S = this.G.story; if (S.done) return; S.go(Math.min(7, S.round + 1), S.round >= 7); }
}
void ORDER; void CAST;
