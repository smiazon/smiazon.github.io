// The dev panel: any place, any round, any gun, any drink, and the clock in your hand. Opened with ` or from the pause menu.
import * as THREE from 'three';
import { DEV } from './devsave.js';
import { WEAPONS, DIES } from './weapons.js';
import { PERKS, POWERUPS } from './world.js';
import { SPECIALS } from './zombies.js';
import { MAPS } from './maps/index.js';

/** every spot you could walk, climb or drop to from where you start, with all doors open. no roofs */
const WALKED = new WeakMap();
export function walked(L) {
  if (WALKED.has(L)) return WALKED.get(L); const { from, to, kind } = L.edges, out = Array.from({ length: L.N }, () => []); for (let i = 0; i < from.length; i++) if (kind[i] !== 1 || L.Y[to[i]] - L.Y[from[i]] <= 1) out[from[i]].push(to[i]);
  const s = L.spawnPoint(), can = new Uint8Array(L.N), todo = [L.nodeAt(s.x, s.y || 0, s.z)]; can[todo[0]] = 1; while (todo.length) for (const j of out[todo.pop()]) if (!can[j]) { can[j] = 1; todo.push(j); } WALKED.set(L, can); return can;
}
/** everything earned, on the copy */
export function openAll(service, records) {
  if (!DEV.on) return; const d = service.d; Object.assign(d, { endings: Math.max(1, d.endings), fullEndings: Math.max(1, d.fullEndings), boards: 60, knife: 30, bouncers: 5, reels: d.reels.map(() => true) }); d.seen.musicbox = 1; records.bestRound = Math.max(15, records.bestRound); records.games = Math.max(1, records.games);
}

const SW = [['god', 'No damage'], ['ammo', 'Endless ammo'], ['fly', 'Fly'], ['still', 'They stand still'], ['numbers', 'Numbers']], RATES = [[0, 'Stopped'], [0.25, '¼'], [0.5, '½'], [1, '1'], [2, '2']];
const F = new THREE.Vector3(), R = new THREE.Vector3(), at = new THREE.Vector3(); let flying = false;

export function createDev({ get, act, renderer }) {
  const none = { open: false, feel() {}, toggle() {}, count() {} }; if (!DEV.on) return none;
  const el = document.createElement('div'); el.id = 'dev'; el.className = 'cut night'; document.body.appendChild(el); let die = '', round = 10;
  const num = document.createElement('div'); num.id = 'devnum'; document.body.appendChild(num); const mark = document.createElement('div'); mark.id = 'devmark'; mark.textContent = 'Dev mode'; document.body.appendChild(mark);
  const chip = (k, v, t, on, off) => `<button class="dvc ${on ? 'on' : ''}" data-${k}="${v}" ${off ? 'disabled' : ''}>${t}</button>`, name = (z) => (typeof z === 'string' ? z : z.name);
  const live = () => ['play', 'pause', 'resume'].includes(act.state());
  function draw() {
    const g = get(), on = live(), W = g.weapons, top = el.querySelector('.dv')?.scrollTop || 0, P = g.player;
    el.innerHTML = `<div class="dvh"><h3>Dev mode</h3><button class="dvc" data-do="close">Done</button></div><div class="dv">
      <div class="dvs">${SW.map(([k, t]) => `<button class="dvw ${DEV[k] ? 'on' : ''}" data-sw="${k}" aria-pressed="${DEV[k]}"><span>${t}</span><b>${DEV[k] ? 'On' : 'Off'}</b></button>`).join('')}</div>
      <h4>Speed of time</h4><div class="dvr">${RATES.map(([v, t]) => chip('rate', v, t, DEV.rate === v)).join('')}</div>
      <h4>Place</h4><div class="dvg">${MAPS.map((m) => `<button class="dvm ${on && g.mapId === m.id ? 'on' : ''}" data-map="${m.id}" style="background-image:url(maps/${m.id}.jpg)"><b>${m.name}</b></button>`).join('')}</div>
      ${on ? `<div class="dvr">${Object.entries(g.def.zones).filter(([k]) => g.level.rooms.some((r) => r.id === k)).map(([k, z]) => chip('go', k, name(z), g.level.zoneOfPos(P.pos.x, P.pos.z, P.pos.y + 0.5) === k)).join('')}</div>
      <h4>Round <b data-rn>${round}</b></h4><input type="range" min="1" max="40" value="${round}" style="--k:${(round - 1) / 39 * 100}%" aria-label="Round"><div class="dvr">${chip('do', 'round', 'Start this round')}${chip('do', 'clear', 'Clear them out')}</div>
      <h4>Send one in</h4><div class="dvr">${chip('kind', 'dead', 'Walker')}${Object.entries(SPECIALS).map(([k, s]) => chip('kind', k, s.name)).join('')}</div>
      <h4>Points</h4><div class="dvr">${[1000, 10000, 100000].map((n) => chip('pts', n, '+' + n.toLocaleString('en-US'))).join('')}</div>
      <h4>In your hand</h4><div class="dvr dye">${chip('die', '', 'Plain', die === '')}${Object.entries(DIES).map(([k, d]) => chip('die', k, d.name, die === k)).join('')}</div><div class="dvr">${Object.entries(WEAPONS).map(([k, w]) => chip('gun', k, w.name, W.slots.some((s) => s.id === k))).join('')}</div>
      <h4>Drinks</h4><div class="dvr">${Object.entries(PERKS).map(([k, p]) => chip('perk', k, p.name, P.perks.has(k))).join('')}</div>
      <h4>Drops</h4><div class="dvr">${Object.entries(POWERUPS).map(([k, p]) => chip('drop', k, p.name)).join('')}</div>
      <h4>The shift</h4><div class="dvr">${chip('do', 'power', 'Power on', g.power, g.power)}${chip('do', 'doors', 'Open every door')}${g.quest.hats ? chip('do', 'hats', 'Open the secret', g.level.doors[27]?.open, g.level.doors[27]?.open) : ''}${chip('do', 'step', 'Next step')}${chip('do', 'end', 'See the ending')}</div>` : ''}</div>`;
    el.querySelector('.dv').scrollTop = top;
  }
  const isOpen = () => el.classList.contains('on'), close = (back = true) => { el.classList.remove('on'); if (back && act.state() === 'pause') act.resume(); };
  function go(zone) {
    const g = get(), L = g.level, P = g.player, own = [], can = walked(L); let x = 0, z = 0; for (let i = 0; i < L.N; i++) if (can[i] && L.zoneOfPos(L.X[i], L.Z[i], L.Y[i] + 0.5) === zone) { own.push(i); x += L.X[i]; z += L.Z[i]; } if (!own.length) return; x /= own.length; z /= own.length;
    let b = own[0], bd = 1e9; for (const i of own) { const d = Math.hypot(L.X[i] - x, L.Z[i] - z); if (d < bd) { bd = d; b = i; } } P.pos.set(L.X[b], L.Y[b] + 0.02, L.Z[b]); P.vel.set(0, 0, 0); P.safe = { x: P.pos.x, y: P.pos.y, z: P.pos.z }; at.copy(P.pos); L.openZones.add(zone);
  }
  const DO = {
    round() { const g = get(), r = g.round; g.zombies.clear(); r.hold = false; r.n = round - 1; g.startRound(); }, clear() { const g = get(); for (const z of [...g.zombies.list]) if (!z.dead) g.zombies.damage(z, 1e9, 'body', { nuke: true, dir: new THREE.Vector3(0, 0, 1) }); },
    power() { get().turnOnPower(); }, doors() { const L = get().level; for (const d of Object.values(L.doors)) if (!d.open && !d.hidden) { L.openDoor(d.id); for (const z of d.zones || []) L.openZones.add(z); } },
    hats() { const J = get().quest; for (const m of J.hats) J.near(m.position, 1); }, step() { get().quest.go(); }, end() { get().clockOut(); },
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, g = get();
    if (d.do === 'close') return close(); if (d.do) { DO[d.do](); if (d.do === 'end' || d.do === 'round') return close(d.do === 'round'); }
    if (d.sw) DEV[d.sw] = !DEV[d.sw]; if (d.rate) DEV.rate = +d.rate; if (d.map) { close(false); return act.play(d.map); } if (d.go) go(d.go); if (d.pts) g.addPoints(+d.pts); if (d.die !== undefined) die = d.die; if (d.gun) g.weapons.give(d.gun, die || false);
    if (d.perk) { if (g.player.perks.has(d.perk)) { g.player.perks.delete(d.perk); if (d.perk === 'ironhide') { g.player.maxHp = 100; g.player.hp = Math.min(100, g.player.hp); } g.hud.perks(g.player.perks); } else g.grantPerk(d.perk); } if (d.drop) g.grabPowerup(d.drop);
    if (d.kind) { const w = g.pickSpawnWindow(); if (w) g.zombies.spawn(w, Math.max(1, g.round.n), d.kind); } draw();
  });
  el.addEventListener('input', (e) => { if (e.target.type !== 'range') return; round = +e.target.value; e.target.style.setProperty('--k', `${(round - 1) / 39 * 100}%`); el.querySelector('[data-rn]').textContent = round; });
  const toggle = (v = !isOpen()) => { if (v) { draw(); el.classList.add('on'); } else close(); };
  addEventListener('keydown', (e) => { const o = isOpen(); if (e.code !== 'Backquote' && !(o && e.code === 'Escape')) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || act.busy()) return; if (o) return close(); if (['play', 'resume'].includes(act.state())) act.pause(); toggle(true); }, true);
  let n = 0, t0 = performance.now(), worst = 0, last = t0;
  return {
    get open() { return isOpen(); }, toggle, close,
    /** after your legs have moved: the switches */
    feel(dt) {
      const g = get(), P = g.player, W = g.weapons, inp = g.input; g.godMode = DEV.god; if (DEV.god) P.hp = P.maxHp;
      if (DEV.ammo) { if (W.w && W.def?.mag) W.w.mag = Math.max(W.w.mag, W.def.mag); P.grenades = 4; }
      g.zombies.still = DEV.still; if (DEV.still) for (const z of g.zombies.list) if (!z.dead) { z.stuckT = 0; z.attackCd = 1; z.special = 9; }
      if (!DEV.fly) { flying = false; return; } if (!flying) { flying = true; at.copy(P.pos); }
      g.camera.getWorldDirection(F); R.set(-F.z, 0, F.x).normalize(); const v = (P.sprinting || inp.held('sprint') ? 26 : 9) * dt, mx = inp.moveX || 0, my = inp.moveY || 0; at.addScaledVector(F, my * v).addScaledVector(R, mx * v); if (inp.held('jump')) at.y += v; if (inp.held('crouch')) at.y -= v; const dy = at.y - P.pos.y; g.camera.position.x += at.x - P.pos.x; g.camera.position.z += at.z - P.pos.z; g.camera.position.y += dy; P.pos.copy(at); P.vel.set(0, 0, 0); P.safe = { x: at.x, y: at.y, z: at.z };
    },
    count(now) { n++; worst = Math.max(worst, now - last); last = now; if (now - t0 < 500) return; if (DEV.numbers) { const g = get(), i = renderer.info.render, p = g.player.pos; num.textContent = `${Math.round(n * 1000 / (now - t0))} fps   worst ${worst.toFixed(0)} ms   ${i.calls} draws   ${(i.triangles / 1000).toFixed(0)}k   ${g.zombies.list.length} dead   ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`; } num.style.display = DEV.numbers ? 'block' : 'none'; n = 0; worst = 0; t0 = now; },
  };
}
