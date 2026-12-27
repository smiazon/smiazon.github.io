// DEAD SHIFT — what carries over between shifts: keepsakes, found reels, how often you clocked out, points waiting for the next game.
const KEY = 'limitless.deadshift.' + (new URLSearchParams(location.search).has('mute') ? 'test.' : '') + 'service'; // a muted test keeps its own

import { FULL } from './ui/store.js';

export const KEEPSAKES = {
  none: { name: 'Nothing', line: 'Travel light.' },
  hammer: { name: 'Stage hammer', line: 'Boards go up twice as fast and pay double.', need: 'Put up 60 boards', got: (s) => s.boards / 60 },
  punch: { name: 'Ticket punch', line: 'Knife kills patch you up.', need: 'Get 30 knife kills', got: (s) => s.knife / 30 },
  key: { name: 'House key', line: 'Your first door is free.', need: 'Reach round 8', got: (s, r) => r.bestRound / 8 },
  boots: { name: 'Steel toes', line: 'Slide into them and they go down.', need: 'Put down 5 Bouncers', got: (s) => s.bouncers / 5 },
  fuse: { name: 'Spare fuse', line: 'The power is already on.', need: 'Reach round 15', got: (s, r) => r.bestRound / 15 },
  stub: { name: 'Ticket stub', line: 'A free tonic at round 3.', need: 'Clock out once', got: (s) => s.endings },
};
export const REELS = [
  'Reel 1. The picture house opened in 1962. Under the stage they dug a second one.',
  'Reel 2. They showed the same film to the same six people for a month.',
  'Reel 3. At 24 frames a second nothing happens. At 18 they fall asleep.',
  'Reel 4. At six frames a second they stand up.',
  'Reel 5. The projectionist asked to be let out. They locked the booth instead.',
  'Reel 6. If you find this, run the last reel to the end. Then go home.',
];

export class Service {
  constructor(records) {
    this.records = records;
    let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* first shift */ }
    const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
    this.d = { v: 1, keep: KEEPSAKES[s.keep] ? s.keep : 'none', night: !!s.night, reels: REELS.map((_, i) => !!s.reels?.[i]), endings: num(s.endings), fullEndings: num(s.fullEndings), nightBest: num(s.nightBest), boards: num(s.boards), knife: num(s.knife), bouncers: num(s.bouncers), overtime: num(s.overtime), waiting: Math.min(FULL, Math.floor(num(s.waiting))), seen: s.seen && typeof s.seen === 'object' ? s.seen : {} };
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* private mode */ } }
  add(k, n = 1) { const was = this.unlocked(); this.d[k] += n; this.save(); return this.unlocked().filter((x) => !was.includes(x)); }
  /** points bought and not played with yet */
  get waiting() { return this.d.waiting; }
  addWaiting(n) { this.d.waiting = Math.min(FULL, this.d.waiting + n); this.save(); }
  takeWaiting() { const n = this.d.waiting; if (n) { this.d.waiting = 0; this.save(); } return n; }
  progress(id) { const k = KEEPSAKES[id]; return k.got ? Math.min(1, k.got(this.d, this.records)) : 1; }
  unlocked() { return Object.keys(KEEPSAKES).filter((id) => this.progress(id) >= 1); }
  /** the keepsake you actually carry (a locked one counts for nothing) */
  get keep() { return this.progress(this.d.keep) >= 1 ? this.d.keep : 'none'; }
  get found() { return this.d.reels.filter(Boolean).length; }
  once(id) { if (this.d.seen[id]) return false; this.d.seen[id] = 1; this.save(); return true; }
}
