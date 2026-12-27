// The Limitless Console's own store, opened over the game to buy points. All pretend: the card is a drawing that is already on file,
// there is nowhere to type one, no money exists and nothing leaves this page.
import { S, save } from '../core/save.js';
import { SFX, fx } from '../core/sound.js';
import { el, btn, num, cap, POINT } from './kit.js';
import { BUNDLES } from '../data/packs.js';
export const FACE = '<div class="mc"><b>Limitless</b><i></i><span>&bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; 0000</span><u>MARK</u><em>Play money</em></div>';
export function storeScreens(sh) {
  sh.add({
    store(s) { s.el.classList.add('full', 'lim'); el('div', 'lh', s.el, `<b>Limitless Store</b><span>Banquitas points</span><em>${POINT}${num(S.data.points)}</em>`); const g = el('div', 'bun', s.el); BUNDLES.forEach((b, i) => btn(g, 'bd' + (i === 2 ? ' first' : ''), `<div class="pile">${POINT.repeat(Math.min(6, i + 1))}</div><h2>${num(b.points)}</h2><p>${b.tag || '&nbsp;'}</p><em>$${b.price}</em>`, () => sh.go('checkout', b))); el('p', 'fine', s.el, 'Play money. Nobody is charged.'); },
    checkout(s, b) {
      s.el.classList.add('full', 'lim'); el('div', 'lh', s.el, '<b>Limitless Store</b><span>Checkout</span>'); const w = el('div', 'co', s.el), l = el('div', 'ol', w), r = el('div', 'or', w); l.innerHTML = `<h3>Your order</h3><div class="ln"><span>${POINT}${num(b.points)} Banquitas points</span><b>$${b.price}</b></div><div class="ln"><span>Tax</span><b>$0.00</b></div><div class="ln t"><span>Total</span><b>$${b.price}</b></div>`; r.innerHTML = `<h3>Pay with</h3>${FACE}<p>Mark's card, saved on this console</p>`; let busy = false, t = 0; const go = btn(r, 'bt go first', `Pay $${b.price}`, () => { if (busy) return; sh.ask('Buy ' + num(b.points) + ' points?', `$${b.price} on Mark's card, 0000`, [['Pay', () => { busy = true; t = 0; go.textContent = 'Paying...'; go.classList.add('dead'); }], ['Not now']], { cls: 'limq', esc: () => sh.close() }); });
      s.back = () => !busy; s.tick = (dt) => { if (!busy) return; t += dt; if (t > 1.5 && !s.paid) { s.paid = true; S.data.points += b.points; S.data.spent += b.points; save(); fx('coins', 1); w.innerHTML = `<div class="ok"><i></i><h2>Points added</h2><p>${POINT}${num(S.data.points)}</p></div>`; const bs = el('div', 'bs', w.firstChild); const f = btn(bs, 'bt go', 'Go to packs', () => { sh.stack = [['home'], ['club']]; sh.open('packs'); }); btn(bs, 'bt', 'Buy more', () => { sh.stack.pop(); sh.open('store', undefined, -1); }); busy = false; sh.nav.within(s.el, f); } }; s.hints = [['ok', 'Choose'], ['back', 'Back']];
    },
  });
}
