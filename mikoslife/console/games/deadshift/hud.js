// DEAD SHIFT — HUD: matches for the round, a felt strip for health, cut card for ammo, prompts and words. Drawn with ui/craft.js.
import { PERKS, POWERUPS } from './world.js';
import { drawRound, bottleCap, match, flame, BUTTON, num, calm } from './ui/craft.js';

const $ = (id) => document.getElementById(id);
const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
/** '[E] Board it up  100' becomes a key cap, words, and a price */
const rich = (t) => esc(t).replace(/\[(\w+)\]/g, '<kbd>$1</kbd>').replace(/ {2}(\d+)$/, (_, n) => ` <b>${BUTTON}${num(+n)}</b>`).replace(/ {2}free$/, ' <b>free</b>');
const NOSE = 'M34 5C49 5 61 11 61 21C61 32 50 38 41 40C38 41 37 44 37 50Q37 53 34 53Q31 53 31 50C31 44 30 41 27 40C18 38 7 32 7 21C7 11 19 5 34 5Z';

export class HUD {
  constructor() {
    this.el = $('hud');
    this.roundC = $('round');
    this.pointsEl = $('points'); this.feed = $('pointfeed');
    this.ammoEl = $('ammo'); this.wnameEl = $('wname'); this.nadesEl = $('nades');
    this.perksEl = $('perks'); this.puEl = $('powerups');
    this.promptEl = $('prompt'); this.msgEl = $('msg'); this.zoneEl = $('zone');
    this.cross = $('cross'); this.hit = $('hitmarker');
    this.dmg = $('damage'); this.dirEl = $('dmgdir');
    this.downEl = $('downed'); this.downBar = $('downbar'); this.downText = $('downtext');
    this.hpEl = $('hp'); this.hpFill = this.hpEl.querySelector('i'); this.cardEl = $('card'); this.cardB = this.cardEl.querySelector('b'); this.cardS = this.cardEl.querySelector('small'); this.cardT = 0;
    this.round = 0; this.roundAnim = 0; this.t = 0; this.pour = null;
    this.hitT = 0; this.msgT = 0;
    this.goalEl = $('goal'); this.goalTx = this.goalEl.querySelector('span'); this.capEl = $('caption'); this.bossEl = $('bossbar'); this.bossFill = this.bossEl.querySelector('i'); this.capT = 0;
    this.lastPrompt = ''; this.pts = 0;
    const n = $('nose'); n.innerHTML = `<svg viewBox="0 0 68 58" width="100%" height="100%"><defs><clipPath id="nosec"><rect x="0" y="58" width="68" height="58"/></clipPath></defs><path d="${NOSE}" fill="#0a0705" stroke="#0a0705" stroke-width="6" stroke-linejoin="round" transform="translate(2 3)" opacity=".6"/><path d="${NOSE}" fill="#2a201b" stroke="#f6ead0" stroke-width="5" stroke-linejoin="round"/><path class="f" d="${NOSE}" clip-path="url(#nosec)"/><path d="${NOSE}" fill="none" stroke="#21140b" stroke-width="1.6" stroke-dasharray="3.4 2.8" stroke-linecap="round" transform="translate(4.4 3.4) scale(.87)" opacity=".55"/><ellipse cx="22" cy="25" rx="6.2" ry="4" fill="#0c0a0c" transform="rotate(24 22 25)"/><ellipse cx="46" cy="25" rx="6.2" ry="4" fill="#0c0a0c" transform="rotate(-24 46 25)"/></svg>`; this.noseEl = n; this.noseR = n.querySelector('rect'); this.noseF = n.querySelector('.f');
  }
  /** Miko's nose: fills as Miko gets surer of you. f 0..1, stage 0 nothing, 1 ears up, 2 sniffing, 3 nearly, 4 found. The one place this mark is drawn */
  nose(f, stage) {
    const k = f < 0.03 ? 0 : Math.round(f * 40), key = k * 10 + stage; if (key === this._nose) return; this._nose = key; this.noseEl.style.opacity = k ? 1 : 0; this.noseR.setAttribute('y', 53 - k / 40 * 48); this.noseF.setAttribute('fill', stage >= 3 ? '#d23a22' : stage === 2 ? '#e8a62c' : '#c9b48c'); this.noseEl.classList.toggle('hot', stage >= 3);
  }
  show(v) { this.el.style.display = v ? 'block' : 'none'; }
  reset() { this.capT = 0; this.capEl.classList.remove('on'); this.msgEl.classList.remove('pop'); this.cardEl.className = ''; this.cardT = 0; this.pour = null; this.objective(''); this.boss(0); this.prompt(null); this.nose(0, 0); this.dirEl.innerHTML = ''; this.feed.innerHTML = ''; }

  setRound(n, animate = true) { this.round = n; this.roundAnim = animate && n ? 3.2 : 0; this._rk = null; }
  /** a flag let down on two threads: the round begins, the round is over */
  card(title, sub = '', sec = 2.4) { this.cardB.textContent = title; this.cardS.textContent = sub; this.cardEl.className = ''; void this.cardEl.offsetWidth; this.cardEl.className = 'in'; this.cardT = sec; }
  health(hp, max) { const k = Math.max(0, Math.min(1, hp / max)), v = Math.ceil(k * 60) / 60, key = v + '/' + max; if (key === this._hp) return; this._hp = key; this.hpFill.style.transform = `scaleX(${v})`; this.hpEl.classList.toggle('low', k < 0.35 && k > 0); this.hpEl.classList.toggle('big', max > 100); }

  /** not enough: the number itself says so */
  short() { const e = this.pointsEl; e.classList.remove('short'); void e.offsetWidth; e.classList.add('short'); clearTimeout(this._sh); this._sh = setTimeout(() => e.classList.remove('short'), 700); }
  objective(t) { if (t === this._goal) return; this._goal = t; if (t) this.goalTx.textContent = t; this.goalEl.classList.toggle('on', !!t); }
  caption(t, sec = 4) { this.capEl.innerHTML = rich(t); this.capEl.classList.add('on'); this.capT = sec; }
  boss(f, open) { const on = f > 0; if (on !== this._bo) { this._bo = on; this.bossEl.classList.toggle('on', on); } if (!on) return; const w = Math.ceil(f * 200) / 2; if (w !== this._bw) { this._bw = w; this.bossFill.style.width = w + '%'; } if (open !== this._bop) { this._bop = open; this.bossEl.classList.toggle('open', open); } }

  points(v, delta) {
    this.pts = v; if (!this.pour) this.pointsEl.innerHTML = BUTTON + num(v); this.afford();
    if (delta) {
      const d = document.createElement('div');
      d.className = 'pf ' + (delta > 0 ? 'plus' : 'minus');
      d.textContent = (delta > 0 ? '+' : '') + num(delta);
      d.style.setProperty('--dx', `${(-Math.random() * 3).toFixed(1)}rem`);
      this.feed.appendChild(d);
      setTimeout(() => d.remove(), 900);
    }
  }
  /** points bought before the game run in while you stand there */
  pourIn(from, sec = 1.1) { this.pour = { from, t: -0.35, sec }; this.pointsEl.innerHTML = BUTTON + num(from); }
  afford() { const c = +(this.lastPrompt || '').match(/ {2}(\d+)$/)?.[1] || 0; this.promptEl.classList.toggle('poor', c > this.pts); }

  /** die: what the Reforger struck the gun with, if anything */
  /** opera glasses: two round holes in black card, held up while you aim */
  scope(on) { if (!this.scopeEl) { const e = this.scopeEl = document.createElement('div'); e.style.cssText = 'position:absolute;inset:0;display:none;pointer-events:none;z-index:0'; const P = (cx, r) => { let d = ''; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, q = r + Math.sin(i * 2.7) * 2.6 + Math.sin(i * 5.1) * 1.8; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * q).toFixed(1)} ${(450 + Math.sin(a) * q).toFixed(1)}`; } return d + 'Z'; }; e.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><defs><mask id="opg"><rect x="-800" y="-400" width="3200" height="1700" fill="#fff"/><path d="${P(660, 330)}" fill="#000"/><path d="${P(940, 330)}" fill="#000"/></mask></defs><rect x="-800" y="-400" width="3200" height="1700" fill="#120e0c" mask="url(#opg)"/><path d="${P(660, 338)}" fill="none" stroke="#b08a40" stroke-width="7" mask="url(#opg)"/><path d="${P(940, 338)}" fill="none" stroke="#b08a40" stroke-width="7" mask="url(#opg)"/><path d="M800 300 802 432M799 470 801 600M650 451 782 449M818 450 950 452" stroke="#1a120e" stroke-width="3.4" stroke-linecap="round"/><circle cx="800" cy="450" r="3.4" fill="#c8321e"/></svg>`; this.el.prepend(e); } this.scopeEl.style.display = on ? 'block' : 'none'; }
  ammo(name, mag, reserve, grenades, low, die) {
    const s = `${mag}<small>/ ${reserve}</small>`;
    if (this._ammo !== s) { this.ammoEl.innerHTML = s; this._ammo = s; }
    this.ammoEl.classList.toggle('low', !!low);
    const wn = name + (die ? die.name : ''); if (this._wn !== wn) { this._wn = wn; this.wnameEl.innerHTML = esc(name) + (die ? `<i style="--dc:${die.css}">${die.name.split(' ')[0]}</i>` : ''); }
    if (this._gn !== grenades) { this.nadesEl.innerHTML = '<i></i>'.repeat(grenades); this._gn = grenades; }
  }

  perks(set) {
    const key = [...set].join(',');
    if (key === this._perks) return; this._perks = key;
    this.perksEl.replaceChildren(...[...set].map((p) => bottleCap(PERKS[p])));
  }
  powerups(active) {
    const on = Object.entries(active).filter(([, v]) => v > 0), key = on.map(([k, v]) => k + Math.ceil(v * 2)).join();
    if (key === this._pu) return; this._pu = key;
    this.puEl.innerHTML = on.map(([k, v]) => `<div class="pu cut night" style="--pc:${POWERUPS[k].color}">${POWERUPS[k].name}<i style="width:${Math.min(100, v / 30 * 100)}%"></i></div>`).join('');
  }

  prompt(text) {
    if (text === this.lastPrompt) return;
    const was = this.lastPrompt; this.lastPrompt = text;
    if (text) { this.promptEl.innerHTML = rich(text); if (!was) { this.promptEl.classList.remove('pop'); void this.promptEl.offsetWidth; this.promptEl.classList.add('pop'); } this.afford(); }
    this.promptEl.style.opacity = text ? 1 : 0; this.promptEl.classList.toggle('on', !!text);
  }
  /** a few big words, each letter glued down by hand */
  message(text, dur = 2, color = '#f6ead0') {
    let i = 0; this.msgEl.innerHTML = text.split(' ').map((w) => `<span class="w">${[...w].map((c) => `<span style="--i:${i++};--r:${(((i * 37) % 11) - 5) * 0.9}deg;--y:${(((i * 53) % 7) - 3) * 0.02}em">${esc(c)}</span>`).join('')}</span>`).join(' '); this.msgEl.style.color = color;
    this.msgEl.classList.remove('pop'); void this.msgEl.offsetWidth; this.msgEl.classList.add('pop');
    this.msgT = dur;
  }
  zone(name) {
    this.zoneEl.textContent = name; this.zoneEl.classList.remove('show'); void this.zoneEl.offsetWidth; this.zoneEl.classList.add('show');
  }
  hitmarker(kill, head, dull) {
    this.hitT = kill ? 0.3 : 0.16;
    this.hit.className = kill ? 'kill' : dull ? 'dull' : head ? 'head' : '';
    this.hit.style.opacity = 1;
  }
  damageFrom(angle) {
    const d = document.createElement('div'); d.className = 'dd'; d.style.transform = `rotate(${-angle}rad)`;
    this.dirEl.appendChild(d); setTimeout(() => d.remove(), 900);
  }
  crosshair(px, visible) {
    if (!visible) { this.cross.style.opacity = 0; return; }
    this.cross.style.opacity = 1;
    this.cross.style.setProperty('--s', `${Math.round(px)}px`);
  }
  update(dt, hpFrac, downed) {
    this.t += dt; if (this.cardT > 0 && (this.cardT -= dt) <= 0) this.cardEl.className = 'out';
    if (this.pour) { const p = this.pour; p.t += dt; const k = Math.max(0, Math.min(1, p.t / p.sec)); this.pointsEl.innerHTML = BUTTON + num(Math.round((p.from + (this.pts - p.from) * k) / 10) * 10); if (k >= 1) { this.pour = null; this.pointsEl.innerHTML = BUTTON + num(this.pts); } }
    this.hitT -= dt;
    if (this.hitT <= 0) this.hit.style.opacity = 0;
    if (this.capT > 0 && (this.capT -= dt) <= 0) this.capEl.classList.remove('on');
    this.msgT -= dt;
    if (this.msgT <= 0) this.msgEl.classList.remove('pop');
    const dmg = Math.max(0, 1 - hpFrac);
    const op = Math.round((downed ? 0.85 : Math.min(1, dmg * 1.15)) * 40) / 40; if (op !== this._op) { this._op = op; this.dmg.style.opacity = op > 0.03 ? Math.min(0.94, 0.5 + op) : 0; this.dmg.style.transform = `scale(${(1.3 - op * 0.3).toFixed(3)})`; }
    const pose = calm ? 0 : Math.floor(this.t * 9) % 3; if (op > 0.03 && !calm) this.dmg.classList.toggle('b', Math.floor(this.t * 4) % 2 === 1);
    // the match for this round flares up, then settles
    this.roundAnim = Math.max(0, this.roundAnim - dt); const fl = this.roundAnim > 0 ? Math.min(1, this.roundAnim * 1.4, (3.2 - this.roundAnim) * 6) : 0, rk = this.round + (fl ? '~' + pose + Math.round(fl * 8) : ''); if (rk !== this._rk) { this._rk = rk; drawRound(this.roundC, this.round, { flare: fl, pose }); }
  }
  /** down: one match, burning towards your fingers. getting up: the same match the other way */
  downed(show, frac, text) {
    if (show !== this._dn) { this._dn = show; this.downEl.style.display = show ? 'block' : 'none'; this._dk = null; } if (!show) return;
    if (text !== this._dt) { this._dt = text; this.downText.textContent = text; } const f = Math.max(0, Math.min(1, frac)), pose = calm ? 0 : Math.floor(this.t * 9) % 3, k = Math.round(f * 160) + '/' + pose; if (k === this._dk) return; this._dk = k;
    const c = this.downBar, x = c.getContext('2d'), X = 60 + f * 590; x.clearRect(0, 0, c.width, c.height); match(x, 50, 124, 676, 124, 22, { burnt: false }); x.save(); x.beginPath(); x.rect(X, 60, 720, 102); x.clip(); x.clearRect(X, 60, 720, 102); match(x, 50, 124, 676, 126, 11, { burnt: true }); x.fillStyle = '#17100c'; x.fillRect(X, 121, Math.max(0, 640 - X), 10); x.restore(); flame(x, X, 122, 38, pose);
  }
}
