// DEAD SHIFT — the points stall. Pick a pack, tap the card, and the points wait for the next round one.
// All of it is pretend: the card is a drawing, there is nowhere to type one, no money exists and nothing leaves this page.
import { drawGood, drawPayCard, drawDish, buttonSprite, SPOTS, BUTTON, calm, num } from './craft.js';

export const FULL = 8000; // the most that can wait for one game
export const PACKS = [
  { id: 'thimble', points: 500, price: '0.99' },
  { id: 'matchbox', points: 1500, price: '2.49' },
  { id: 'tin', points: 3000, price: '4.99' },
  { id: 'jar', points: 6000, price: '8.99' },
];

/** play: straight into the last place. places: choose another. purse: { get waiting, add(n) } */
export function storeScreen({ audio, input, purse, play, places, menu }) {
  let paying = null, paid = false, t = 0, seen = purse.waiting, bits = [], cv = null, root = null, tapped = false, poured = false; const sprites = SPOTS.map((c) => buttonSprite(c));
  const fits = (p) => purse.waiting + p.points <= FULL, q = (s) => root.querySelector(s);
  const show = (v) => { q('.dish b').innerHTML = `${BUTTON}${num(v)}`; };
  const buy = (p, i) => { if (paying) return; if (!fits(p)) { audio.deny(); q('.reader span').textContent = 'Full'; return; } paying = { p, i }; t = 0; tapped = poured = false; seen = purse.waiting; purse.add(p.points); q('.stall').classList.add('paying'); audio.cardSlide(); };
  const tap = () => { tapped = true; audio.cardTap(); q('.reader').classList.add('ok'); q('.reader span').textContent = 'Paid'; };
  const pour = () => {
    poured = true; const e = root.querySelector(`.pack[data-i="${paying.i}"]`); e.classList.add('hop'); audio.buttons(paying.p.points); if (calm) return;
    const a = e.getBoundingClientRect(), b = q('.dish').getBoundingClientRect(), n = [16, 26, 38, 60][paying.i]; for (let i = 0; i < n; i++) { const T = 0.42 + Math.random() * 0.16, x = a.left + a.width * (0.36 + Math.random() * 0.28), y = a.top + a.height * 0.22, X = b.left + b.width * (0.36 + Math.random() * 0.28), Y = b.top + b.height * 0.55, g = innerHeight * 5.5; bits.push({ x, y, vx: (X - x) / T, vy: (Y - y - g * T * T / 2) / T, g, t: -i / n * 0.42, T, r: Math.random() * 6, w: (Math.random() - 0.5) * 22, s: Math.floor(Math.random() * sprites.length) }); }
  };
  const done = () => { if (!tapped) tap(); if (!poured) audio.buttons(paying.p.points); paying = null; paid = true; bits = []; cv?.getContext('2d').clearRect(0, 0, cv.width, cv.height); seen = purse.waiting; menu.sel = PACKS.length; menu.render(true); audio.ready(); };
  return {
    title: 'Points', cls: 'shop', sel: 1,
    draw: () => `<div class="stall"><div class="awning"></div><div class="shelf">${PACKS.map((p, i) => `<div class="pack ${fits(p) ? '' : 'dis'}" role="menuitem" id="mi${i}" data-i="${i}"><div class="lab cut"><b>${BUTTON}${num(p.points)}</b><em>$${p.price}</em></div></div>`).join('')}</div>
      <div class="counter"><div class="reader"><span></span><i></i></div><div class="paycard"></div><div class="dish"><div class="bowl"></div><small>For your next game</small><b></b></div></div><canvas id="pour"></canvas></div>`,
    list: () => [...PACKS.map((p, i) => ({ own: true, quiet: true, action: () => buy(p, i) })), { label: 'Play', action: play }, { label: 'Another place', action: places }, { label: 'Back', quiet: true, action: () => menu.back() }],
    after(el) { root = el; el.querySelectorAll('.pack').forEach((e, i) => e.prepend(drawGood(PACKS[i].id))); const c = drawPayCard(); c.style.cssText = 'width:100%;height:100%;display:block'; q('.paycard').append(c); cv = q('#pour'); cv.width = innerWidth; cv.height = innerHeight; q('.bowl').append(drawDish(seen / FULL)); show(seen); },
    moved(i) { if (paying) return; const p = PACKS[i]; if (p) paid = false; q('.reader').classList.toggle('ok', paid); q('.reader span').textContent = p ? (fits(p) ? '$' + p.price : 'Full') : paid ? 'Paid' : 'Tap here'; },
    /** a press while it runs jumps to the end. go: the press was OK or Play, so it starts the game too (not the second half of a double press) */
    skip(go = false) { if (!paying) return false; if (go && t < 0.35) return true; done(); if (go) play(); return true; },
    tick(dt) {
      if (!paying) return; t += dt; if (!tapped && t > 0.32) tap(); if (!poured && t > 0.52) pour();
      const x = cv.getContext('2d'), S = parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.7; x.clearRect(0, 0, cv.width, cv.height);
      for (const b of bits) { b.t += dt; if (b.t < 0 || b.t > b.T) continue; x.save(); x.translate(b.x + b.vx * b.t, b.y + b.vy * b.t + b.g * b.t * b.t / 2); x.rotate(b.r + b.w * Math.floor(b.t * 24) / 24); x.drawImage(sprites[b.s], -S / 2, -S / 2, S, S); x.restore(); }
      if (t > 0.9) show(seen + (purse.waiting - seen) * Math.min(1, (t - 0.9) / 0.42)); if (t > 1.45) done();
    },
  };
}
