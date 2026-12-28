// DEAD SHIFT — menus: a stack of screens. Rows are matches, titles are felt (ui/craft.js, ui/look.css). Mouse, keyboard and gamepad.
// A screen: { title | logo, cls, html, items, row, foot, draw() for a page of its own, after(el), tick(dt), keys, back }.
import { feltText } from './ui/craft.js';
const text = (v) => (typeof v === 'function' ? v() : v) || '';

export class Menu {
  constructor(root, input, audio) {
    this.root = root; this.input = input; this.audio = audio;
    this.stack = []; this.sel = 0;
    root.addEventListener('mousemove', (e) => { const it = e.target.closest('[data-i]'); const still = this.mx === e.clientX && this.my === e.clientY; this.mx = e.clientX; this.my = e.clientY; if (!it || still) return; this.point(+it.dataset.i); }); // the page can move under a mouse that lies still: that is not a choice
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-back]')) { this.back(); return; }
      const arrow = e.target.closest('[data-arrow]'), it = e.target.closest('[data-i]'); if (!it) { this.cur?.skip?.(); return; }
      this.sel = +it.dataset.i; this.mark();
      if (arrow) this.adjust(+arrow.dataset.arrow); else this.activate(true);
    });
    addEventListener('resize', () => { clearTimeout(this._rs); this._rs = setTimeout(() => this.isOpen && this.render(true), 120); });
  }
  get cur() { return this.stack[this.stack.length - 1]; }
  get isOpen() { return this.stack.length > 0; }
  open(screen) { this.stack = [screen]; this.sel = screen.sel ?? 0; this.hold = 2; this.root.style.display = 'flex'; this.root.focus?.({ preventScroll: true }); this.render(); }
  push(screen) { this.cur.sel = this.sel; this.stack.push(screen); this.sel = screen.sel ?? 0; this.root.scrollTop = 0; this.render(); }
  pop() {
    if (this.stack.length > 1) { this.cur.gone?.(); this.stack.pop(); this.sel = this.cur.sel || 0; this.render(); return true; }
    return false;
  }
  /** one step back, from any device */
  back() { const s = this.cur; if (s?.skip?.()) return; if (this.pop()) this.audio.menuBack(); else s?.back?.(); }
  close() { this.cur?.gone?.(); this.stack = []; this.root.style.display = 'none'; this.root.innerHTML = ''; }

  /** again: the same page once more (a new size, another device in the hand): nothing swings in */
  render(again = false) {
    const s = this.cur; if (!s) return;
    const items = s.items = text(s.list) || s.items || []; this.pad = this.input.padUsed;
    if (this.sel >= items.length) this.sel = Math.max(0, items.length - 1);
    this.root.className = `menu ${s.cls || ''} ${again ? 'still' : ''}`;
    this.root.innerHTML = `<div class="panel ${s.wide ? 'wide' : ''}">${s.title || s.logo ? `<div class="ttl ${s.logo ? 'logo' : ''}"></div>` : ''}${text(s.html)}${s.draw ? s.draw() : ''}
      <div class="${s.row ? 'cards' : 'items'}">${items.map((it, i) => (it.own ? '' : s.row ? this.stage(it, i) : this.match(it, i))).join('')}</div>
      ${items.some((it) => it.sub) && !s.row ? '<div class="note cut"></div>' : ''}${s.foot ? `<div class="foot cut">${text(s.foot)}</div>` : ''}</div>`;
    const t = this.root.querySelector('.ttl');
    const tall = innerWidth < 640 ? 5.9 : 7.4; if (s.logo) t.append(feltText('Dead', tall, { fill: 'cream', side: '#7d6433', thread: '#9c2715', hang: true }), feltText('Shift', tall, { hang: true })); else if (t) t.append(feltText(text(s.title), innerWidth < 640 ? 3.4 : 4.4, { hang: true }));
    s.after?.(this.root); this.mark();
  }
  match(it, i) {
    const val = it.get ? `<span class="val"><b data-arrow="-1" aria-label="Less"></b><span></span><b data-arrow="1" aria-label="More"></b></span>` : it.right ? `<span class="val">${text(it.right)}</span>` : it.key ? `<kbd>${this.input.btn(it.key)}</kbd>` : '';
    return `<div class="item ${it.disabled ? 'dis' : ''}" role="menuitem" id="mi${i}" data-i="${i}"><span class="lbl">${it.label}</span>${val}</div>`;
  }
  stage(it, i) { return `<div class="card" role="menuitem" id="mi${i}" data-i="${i}"><div class="box"><div class="pic" style="background-image:url(${it.pic})"></div></div><div class="tag cut"><h3>${it.label}</h3><p>${it.sub}</p><small>${it.note}</small></div></div>`; }
  /** light the match you are on, and say what it does */
  mark() {
    const s = this.cur, items = s.items || []; this.root.setAttribute('aria-activedescendant', 'mi' + this.sel);
    for (const e of this.root.querySelectorAll('[data-i]')) { const i = +e.dataset.i, it = items[i], v = it?.get && e.querySelector('.val span'); e.classList.toggle('sel', i === this.sel); if (v) { const a = it.get(); v.textContent = it.fmt ? it.fmt(a) : a; } }
    const n = this.root.querySelector('.note'), on = this.root.querySelector('#mi' + this.sel); if (n) { n.innerHTML = text(items[this.sel]?.sub); if (innerWidth > 640) n.style.top = `${on.offsetTop + on.parentElement.offsetTop - 6}px`; }
    s.moved?.(this.sel, this.root); on?.scrollIntoView?.({ block: 'nearest' });
  }
  point(i) { if (i === this.sel) return; this.sel = i; this.audio.menuMove(); this.mark(); }

  activate(click = false) {
    const s = this.cur, it = s?.items?.[this.sel]; if (!it || s.skip?.(!(click && it.own))) return;
    if (it.disabled) { this.audio.deny(); return; }
    if (it.get && !it.action) { this.adjust(1); return; }
    if (!it.quiet) this.audio.menuOk();
    it.action?.();
  }
  adjust(d) {
    const it = this.cur?.items?.[this.sel]; if (!it || !it.get) return false;
    const v = it.get();
    if (it.options) { const i = it.options.indexOf(v); it.set(it.options[(i + d + it.options.length) % it.options.length]); }
    else if (typeof v === 'boolean') it.set(!v);
    else if (it.step) it.set(Math.round(Math.min(it.max, Math.max(it.min, v + d * it.step)) * 1000) / 1000);
    this.audio.menuMove(); this.mark(); return true;
  }
  /** to the nearest thing in that direction, wherever it sits on the page. past the end it comes round again */
  move(dx, dy) {
    const all = [...this.root.querySelectorAll('[data-i]')].map((e) => { const r = e.getBoundingClientRect(); return { i: +e.dataset.i, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }), me = all.find((q) => q.i === this.sel); if (!me || all.length < 2) return;
    const near = (from) => { let b = null, bd = 1e9; for (const q of all) { if (q.i === me.i) continue; const a = (q.x - from.x) * dx + (q.y - from.y) * dy, o = Math.abs((q.x - from.x) * dy) + Math.abs((q.y - from.y) * dx); if (a < (dx ? me.w : me.h) * 0.4 || (dx && o > me.h * 0.6)) continue; const d = a + o * 2; if (d < bd) { bd = d; b = q; } } return b; };
    const b = near(me) || near({ x: me.x - dx * 1e5, y: me.y - dy * 1e5 }); if (b) this.point(b.i);
  }
  update(dt = 0.016) {
    if (!this.isOpen) return; this.cur.tick?.(dt); if (!this.isOpen) return;
    if (this.pad !== this.input.padUsed) this.render(true); // another device in the hand: the keys on the page change
    if (this.hold > 0) { this.hold--; return; }
    const inp = this.input, s = this.cur;
    if (inp.menu('up')) this.move(0, -1);
    if (inp.menu('down')) this.move(0, 1);
    const side = (inp.menu('mright') ? 1 : 0) - (inp.menu('mleft') ? 1 : 0); if (side && !this.adjust(side)) this.move(side, 0);
    if (inp.pressed('ok')) this.activate();
    else if (inp.pressed('cancel')) this.back();
    else if (inp.pressed('pause')) this.stack[0]?.back?.(); // Start or P: straight back to the game, from any page of the pause menu
    else if (inp.pressed('shop')) s.shop?.();
  }
}
