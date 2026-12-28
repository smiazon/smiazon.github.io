// The dev panel: any ledge, any bone, any neighbour, both endings, and the clock in your hand. Opened with ` or from the pause menu.
import { DEV } from './devsave.js';
import { ZONES, REGIONS, SUMMIT_H, PX_PER_M, zoneIndexAt, regionAt } from './level.js';
import { BONES, BONE_IDS } from './player.js';

const SW = [['fly', 'Fly'], ['tough', 'Never fall apart'], ['echoes', 'Endless echoes'], ['cracks', 'Cracks hold'], ['numbers', 'Numbers']], RATES = [[0, 'Stopped'], [0.25, '¼'], [0.5, '½'], [1, '1'], [2, '2']];
const FOLK = { snail: 'Snail', thread: 'Thread', aunt: 'Aunt', mole: 'Mole', sheep: 'Sheep', fisher: 'Fisher', tooth: 'Tooth', porter: 'Porter' };
const CSS = `#dev{position:fixed;inset:0 auto 0 0;width:min(430px,92vw);display:none;flex-direction:column;z-index:20;color:#2a2260;background:#f4eee0;box-shadow:9px 0 0 var(--a,#ff5a86);font:700 17px/1.25 "Bradley Hand","Segoe Print","Comic Sans MS",cursive;clip-path:polygon(0 0,99% 0,97.4% 9%,98.8% 21%,97.6% 34%,99% 47%,97.5% 61%,98.7% 74%,97.3% 88%,98.6% 100%,0 100%)}
#dev.on{display:flex}#dev .h{display:flex;align-items:center;justify-content:space-between;padding:22px 34px 8px 26px}#dev h3{margin:0;font-size:36px;text-shadow:2px 2px 0 var(--a)}#dev .v{overflow:auto;padding:4px 34px 30px 26px;scrollbar-width:thin;scrollbar-color:#2a2260 transparent}
#dev h4{margin:20px 0 8px;font-size:19px;border-bottom:2px solid #2a2260;padding-bottom:3px}#dev .r{display:flex;flex-wrap:wrap;gap:7px}#dev button{font:inherit;color:#2a2260;background:none;border:2px solid #2a2260;border-radius:3px 9px 4px 8px/8px 4px 9px 3px;padding:6px 12px;cursor:pointer}
#dev button:hover{background:#2a226018}#dev button:focus-visible{outline:3px solid var(--a);outline-offset:2px}#dev button.on{background:#2a2260;color:#f4eee0}#dev button:disabled{opacity:.4;cursor:default}#dev .s{display:grid;gap:5px}#dev .s button{display:flex;justify-content:space-between;border:0;padding:7px 4px;border-radius:0}#dev .s button.on{background:none;color:#2a2260}#dev .s button.on b{color:#f4eee0;background:#2a2260}#dev .s b{border:2px solid #2a2260;padding:0 10px;border-radius:9px 4px 8px 3px/4px 8px 3px 9px}
#devnum,#devmark{position:fixed;z-index:19;color:#2a2260;background:#f4eee0;padding:4px 12px;pointer-events:none;font:700 15px "Bradley Hand","Segoe Print","Comic Sans MS",cursive}#devmark{right:0;bottom:0}#devnum{left:50%;top:0;transform:translateX(-50%);display:none;white-space:nowrap;font-variant-numeric:tabular-nums}`;

export function createDev(G) {
  if (!DEV.on) return { open: false, rate: 1, before() {}, count() {}, toggle() {} };
  const { S, world, player, V, input } = G, add = (t, id, html = '') => { const e = document.createElement(t); if (id) e.id = id; e.innerHTML = html; document.body.appendChild(e); return e; };
  add('style', '', CSS); const el = add('div', 'dev'), num = add('div', 'devnum'); add('div', 'devmark', 'Dev mode');
  const chip = (k, v, t, on, off) => `<button class="${on ? 'on' : ''}" data-${k}="${v}" ${off ? 'disabled' : ''}>${t}</button>`, live = () => ['play', 'pause'].includes(S.mode);
  const near = (h, x) => world.route.reduce((a, r) => { const d = (q) => Math.abs(q.h - h) + (x == null ? 0 : Math.abs((q.x1 + q.x2) / 2 - x) * 0.4); return d(r) < d(a) ? r : a; });
  function put(x, h) { if (S.mode === 'title') G.newRun('long'); player.reset(x, -h); player.lastGroundH = h; S.simTime += 1; S.run.noGhost = true; S.run.bestH = Math.max(S.run.bestH, h); V.follow(S, 0, true); V.rbOn = false; at = null; }
  const onto = (r) => put((r.x1 + r.x2) / 2, r.h);
  function draw() {
    const on = live(), top = el.querySelector('.v')?.scrollTop || 0, z = on ? zoneIndexAt(player.h) : -1, reg = on && regionAt(player.x, player.h); el.style.setProperty('--a', V.zone?.a || '#ff5a86');
    el.innerHTML = `<div class="h"><h3>Dev mode</h3><button data-do="close">Done</button></div><div class="v">
      <div class="s">${SW.map(([k, t]) => `<button class="${DEV[k] ? 'on' : ''}" data-sw="${k}" aria-pressed="${DEV[k]}"><span>${t}</span><b>${DEV[k] ? 'On' : 'Off'}</b></button>`).join('')}</div>
      <h4>Speed of time</h4><div class="r">${RATES.map(([v, t]) => chip('rate', v, t, DEV.rate === v)).join('')}</div>
      <h4>The tower</h4><div class="r">${ZONES.map((q, i) => chip('zone', i, q.name, !reg && z === i)).join('')}${chip('do', 'gate', 'Under the gate')}</div>
      <h4>Off the path</h4><div class="r">${REGIONS.map((q) => chip('reg', q.id, q.name, reg && reg.id === q.id)).join('')}</div>
      <h4>Bells</h4><div class="r">${world.bells.map((b, i) => chip('bell', i, Math.round(b.standH / PX_PER_M) + ' m', b.rung)).join('')}</div>
      <h4>Neighbours</h4><div class="r">${world.folk.map((f) => chip('folk', f.id, FOLK[f.id] || f.id, S.met.includes(f.id))).join('')}</div>
      <h4>Old bones</h4><div class="r">${chip('wear', '', 'Your own', on && !player.bone, !on)}${BONE_IDS.map((b) => chip('wear', b, BONES[b].name, on && player.bone === b, !on)).join('')}</div>
      <h4>Where they rest</h4><div class="r">${world.bones.map((b) => chip('bone', b.id, BONES[b.id].name, S.found.includes(b.id))).join('')}</div>
      <h4>Misprints</h4><div class="r">${world.prints.map((p) => chip('print', p.id, p.id + 1, S.stamps.includes(p.id))).join('')}</div>
      <h4>The story</h4><div class="r">${chip('do', 'all', 'Find everything')}${chip('do', 'summit', 'Reach the top', false, !on)}${chip('do', 'heart', 'Reach the heart', false, !on)}</div></div>`;
    el.querySelector('.v').scrollTop = top;
  }
  let at = null; const isOpen = () => el.classList.contains('on'), close = (back = true) => { el.classList.remove('on'); S.dev = false; if (back && S.mode === 'pause') G.resume(); };
  const DO = {
    close: () => close(), gate: () => { const L = world.route.filter((r) => r.h < SUMMIT_H - 60); onto(L[L.length - 1]); }, summit: () => { close(); player.wear(null); put(300, SUMMIT_H); G.reachSummit(); }, heart: () => { close(); G.reachHeart(); },
    all: () => { S.found = [...BONE_IDS]; S.met = world.folk.map((f) => f.id); S.stamps = world.prints.map((p) => p.id); G.store.set('bones', S.found); G.store.set('met', S.met); G.store.set('prints', S.stamps); },
  };
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; b.blur();
    if (d.do) DO[d.do](); if (d.sw) { DEV[d.sw] = !DEV[d.sw]; at = null; } if (d.rate) DEV.rate = +d.rate;
    if (d.zone) { const i = +d.zone, h = ZONES[i].h0; onto(i ? world.route.find((r) => r.h >= h) : world.route[0]); } if (d.reg) { const q = REGIONS.find((r) => r.id === d.reg), L = world.polys.filter((p) => { const x = (p.minX + p.maxX) / 2, h = -p.minY; return x > q.x0 + 60 && x < q.x1 - 60 && h > q.h0 && h < q.h1 && p.maxX - p.minX > 90 && !p.crack; }).sort((a, b) => b.minY - a.minY); if (L[0]) put((L[0].minX + L[0].maxX) / 2, -L[0].minY + 4); }
    if (d.bell) { const q = world.bells[+d.bell]; put(q.standX, q.standH); } if (d.folk) { const f = world.folk.find((q) => q.id === d.folk), r = near(f.h, f.x), m = (r.x1 + r.x2) / 2; put(f.x + (m > f.x ? 55 : -55), f.h); } if (d.wear !== undefined) G.wear(d.wear || null); if (d.bone) { const q = world.bones.find((k) => k.id === d.bone); put(q.x, q.h); } if (d.print) { const q = world.prints.find((k) => k.id === +d.print), r = near(q.h, q.x); put(q.x, q.h - 62); if (Math.abs(-player.tipY - (q.h - 62)) > 90) onto(r); }
    if (isOpen()) draw();
  });
  const toggle = (v = !isOpen()) => { if (!v) return close(); if (S.mode === 'play') G.pause(); draw(); el.classList.add('on'); S.dev = true; };
  addEventListener('keydown', (e) => { const o = isOpen(); if (e.code !== 'Backquote' && !(o && e.code === 'Escape')) { if (o && !e.metaKey && e.code !== 'F1') e.stopImmediatePropagation(); return; } e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || G.busy()) return; toggle(!o); }, true);
  let n = 0, t0 = performance.now(), worst = 0, was = t0;
  return {
    get open() { return isOpen(); }, get rate() { return S.mode === 'play' ? DEV.rate : 1; }, toggle,
    /** before the bones move: the switches. true when flying, then nothing else moves you */
    before(dt) {
      player.tough = DEV.tough; if (DEV.echoes) S.charges = 3; if (DEV.cracks) world.mendCracks(); if (!DEV.fly) { at = null; return false; }
      if (!at) at = { x: player.x, y: player.y }; const up = (input.k('KeyW', 'ArrowUp', 'Space') || input.b(0) ? 1 : 0) - (input.k('KeyS', 'ArrowDown') || input.b(1) ? 1 : 0), v = (input.k('ShiftLeft', 'ShiftRight') || input.b(7) ? 2600 : 700) * dt; at.x += (input.dir() || input.ax[0]) * v; at.y -= (up || -input.ax[1]) * v; at.y = Math.min(at.y, -80);
      player.state = 'air'; player.th *= 0.9; player.vx = player.vy = 0; player.x = at.x; player.y = at.y; player.tipX = at.x + Math.sin(player.th) * player.len; player.tipY = at.y + Math.cos(player.th) * player.len; player.lastGroundH = -player.tipY; player.airPeakH = -player.y; player.charge = 0; S.run.noGhost = true; return true;
    },
    count(now) { n++; worst = Math.max(worst, now - was); was = now; if (now - t0 < 500) return; num.style.display = DEV.numbers ? 'block' : 'none'; if (DEV.numbers) { const i = V.press.r.info.render; num.textContent = `${Math.round(n * 1000 / (now - t0))} fps   worst ${worst.toFixed(0)} ms   ${i.calls} draws   ${(i.triangles / 1000).toFixed(0)}k   ${(player.x / PX_PER_M).toFixed(1)}, ${(player.h / PX_PER_M).toFixed(1)} m`; } n = 0; worst = 0; t0 = now; },
  };
}
