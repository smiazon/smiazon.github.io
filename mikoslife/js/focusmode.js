// ============================================================================
//  Nose down: focus (2026-12-29, the owner, F: "time goes slow like in gta and your characters move in a very very slow way. but it highlights objects that you
//  can interact with. or people to talk to", "helps you guide you with the smell trail to places", "you have a decent amount of stanima but dont make it
//  permenant"). Held: the world runs at about a fifth, a ring of orange pen round every thing to use and everyone to talk to near her (rings.js), the name of
//  the one looked at, the edges of the picture darker, and the scent on the ground (scenttrail.js outside; to what is asked of her, at home). A line of breath
//  runs out in ~7 s, and comes back in ~10. The camera keeps real time. S.noFocus: off.
//  The world's slowness is S.slowMo; a find, a quest or the walk home that sets it first keeps it.
// ============================================================================
import { S, camera, THREE } from './core.js';
import { dog } from './actors.js';
import { SHOWN } from './people.js';
import { FRIENDS } from './questnpc.js';
import { WILD } from './wildtalk.js';
import { STATIONS } from './world_city.js';
import { TAXI, APT } from './world.js';
import { TRUCKSTOPS } from './foodtruck.js';
import { SH } from './shoplife.js';
import { PLACES, isFound } from './explore.js';
import { FURN } from './homefurn.js';
import { AU, duck } from './audio.js';
import { CTL } from './controls.js';
import { put } from './rings.js';
import { todoNow } from './todo.js';
import * as FA from './flatact.js';
import { camRay, camColReady } from './camcol.js';

const LEN = 7, REST = 10, SLOW = 0.2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FM = { on: false, k: 0, st: 1, own: false, last: 1, dry: false, L: [], t: 0, cur: null, used: 0 };
const css = document.createElement('style'); css.textContent = `
#focusveil{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;visibility:hidden;background:radial-gradient(ellipse 78% 74% at 50% 52%,rgba(20,10,8,0) 52%,rgba(20,10,8,.22) 82%,rgba(16,8,7,.5) 100%)}
#focusname{position:fixed;left:0;top:0;z-index:31;pointer-events:none;color:#ef6a35;font:700 15px/1 var(--ek-sans,sans-serif);white-space:nowrap;padding:5px 9px 6px;background:rgba(17,12,12,.78);border-radius:3px 5px 4px 6px;opacity:0;transition:opacity .16s;will-change:transform}
#focusname.on{opacity:1}
#focusbreath{position:fixed;left:50%;bottom:26px;z-index:31;width:150px;height:9px;margin-left:-75px;pointer-events:none;opacity:0;transition:opacity .25s}
#focusbreath.on{opacity:1}#focusbreath svg{display:block;width:100%;height:100%;overflow:visible}#focusbreath path{fill:none;stroke-linecap:round}
#focusbreath .b{stroke:rgba(17,12,12,.6);stroke-width:7}#focusbreath .f{stroke:#ef6a35;stroke-width:3.4;stroke-dasharray:1 2}
body:is(.tvfull,.pausemenu,.menuon,.nohud,.storyend,.homecine,.bagon) :is(#focusname,#focusbreath){visibility:hidden}
html.hicon #focusname{color:#fff;background:#000}
html.touch #focusbreath{bottom:calc(var(--slot-b,92px) + 44px)}
`; document.head.appendChild(css);
const veil = document.createElement('div'); veil.id = 'focusveil'; const nm = document.createElement('div'); nm.id = 'focusname'; const br = document.createElement('div'); br.id = 'focusbreath';
br.innerHTML = '<svg viewBox="0 0 150 9" preserveAspectRatio="none"><path class="b" d="M3 5.200C28 2.800 50 6.600 78 4.300S124 5.900 147 3.900"/><path class="f" pathLength="1" d="M3 5.200C28 2.800 50 6.600 78 4.300S124 5.900 147 3.900"/></svg>'; document.body.append(veil, nm, br); const ln = br.querySelector('.f');

/* ---- what is worth a ring. At home: every thing with a use, wherever it stands in the room; outside: who and what stands near */
const _v = new THREE.Vector3(), H = (u, y, v) => { _v.set(u, APT.fy + y, v); APT.group.localToWorld(_v); return [_v.x, _v.y, _v.z]; };
function home() { const L = [], a = (id, label, u, y, v, r) => { if (Number.isFinite(u + y + v)) L.push({ id: 'h' + id, label, p: H(u, y, v), r }); }, F = FURN, up = window.__mikoHome && window.__mikoHome.PPL;
  if (!APT.group) return L; a('tv', 'TV', APT.tv.u, APT.tv.y, APT.tv.v, 0.62); a('water', 'Water', APT.water[0], 0.1, APT.water[1], 0.2); a('food', 'Food', APT.food[0], 0.08, APT.food[1], 0.2); if (APT.records) a('rec', 'Records', APT.records[0], 1.08, APT.records[1], 0.3); a('blanket', 'Pink blanket', 5.6, 0.56, 8.9, 0.5);
  if (F.built) { if (F.tv2) a('tv2', 'TV', F.tv2[0], 1.61, F.tv2[1], 0.5); if (F.dog) a('dogbed', 'Your bed', F.dog[0], 0.14, F.dog[1], 0.42); if (F.bed) a('bed', 'Big bed', 0.75, 0.6, (F.bed[2] + F.bed[3]) / 2, 0.75); if (F.tank) a('tank', 'Fish', F.tank[0], F.tank[2], F.tank[1], 0.24); if (F.piano) a('piano', 'Piano', F.piano.bench[0], 0.6, F.piano.bench[1], 0.5); if (F.drums) a('drums', 'Drums', F.drums.seat[0], 0.55, F.drums.seat[1], 0.5); if (F.vibe) a('vibe', 'Chair', F.vibe.seat[0], 0.5, F.vibe.seat[1], 0.42); if (F.radio) a('radio', 'Radio', F.radio.u, F.radio.y, F.radio.v, 0.18); }
  const lx = APT.toLocal ? APT.toLocal(dog.pos.x, dog.pos.z) : [0, 0], me = { u: lx[0], v: lx[1], y: dog.pos.y - APT.fy }; for (const d of FA.allThings ? FA.allThings() : []) try { const p = typeof d.p === 'function' ? d.p(me) : d.p, l = typeof d.label === 'function' ? d.label(me) : d.label; if (p && l) a(d.k, NAMES[d.k] || said(l), p[0], p[1], p[2], clamp((d.size || 0.4) * 0.6, 0.12, 0.6)); } catch (e) {}
  if (window.__mikoHome && window.__mikoHome.LIVE.shown && up) for (const w of ['Mark', 'Emily']) { const p = up[w]; if (p.b && p.b.px !== undefined && p.b.h) L.push({ id: 'p' + w, label: w, f: () => [p.b.px, p.b.py + 1.05, p.b.pz], r: 0.5 }); }
  return L; }
const NAMES = { map: 'Map' }, said = l => { const s = String(l).replace(/<[^>]*>/g, '').replace(/^[A-Z]\s+/, '').replace(/^(turn (on|off|up|down)|look at|open|close|shut|pick( up)?|play( with)?|read|use|drink from|get|smell|start|stop|sit (on|in|at)|curl up (in|on)|run)\s+(the |a |an |some |your )?/i, '').trim(); return s ? s[0].toUpperCase() + s.slice(1) : ''; };
const FRONT = { cafe: 'Café', bakery: 'Bakery', icecream: 'Ice cream', resto: 'Restaurant', fast: 'Snacks', bar: 'Bar', club: 'Club', souvenir: 'Gift shop', gallery: 'Gallery', hotel: 'Hotel', dep: 'Corner store', florist: 'Flowers', bank: 'Bank', theatre: 'Theatre' };
function street() { const L = [], x = dog.pos.x, z = dog.pos.z, dd = (a, b) => Math.hypot(a - x, b - z), add = (d, o) => { o.d = d; L.push(o); };
  for (const f of FRIENDS.values()) { const d = dd(f.x, f.z); if (d < 45 && f.g.visible) add(d - 20, { id: 'q' + f.n.id, label: f.n.name, f: () => [f.x, f.y + f.s * 0.5, f.z], r: f.s * 0.7 }); }
  for (const m of WILD.meets) for (const w of m.who) { const d = dd(w.pos.x, w.pos.z); if (d < 34 && w.st !== 'off') { w._fid = w._fid || 'w' + (++FM.used); add(d - 6, { id: w._fid, label: w.k[0].toUpperCase() + w.k.slice(1), f: () => [w.pos.x, w.pos.y + w.K.h * 0.6, w.pos.z], r: Math.max(0.24, w.K.r * 0.8) }); } }
  { const P = []; for (const b of SHOWN) { if (!b.h || !b.h.kit.human || b.px === undefined) continue; const d = dd(b.px, b.pz); if (d < 15 && Math.abs(b.py - dog.pos.y) < 2) P.push([d, b]); } P.sort((a, b) => a[0] - b[0]); const T = []; for (const [d, b] of P) { if (T.length >= 5) break; if (T.some(o => Math.hypot(o.px - b.px, o.pz - b.pz) < 0.8)) continue;/* (one ring for two heads together) */ T.push(b); b._fid = b._fid || 'b' + (++FM.used); add(d, { id: b._fid, label: '', f: () => b.h ? [b.px, b.py + 1.42 * (b.s || 1), b.pz] : null, r: 0.3 }); } }
  for (const s of STATIONS) { const d = dd(s.x, s.z); if (d < 60) add(d - 8, { id: 'm' + s.name, label: 'Metro ' + s.name, p: [s.x, dog.pos.y + 1.2, s.z], r: 0.8 }); }
  for (const t of TAXI) { const d = dd(t.land[0], t.land[1]); if (d < 45) add(d - 4, { id: 't' + t.to, label: 'Water taxi', p: [t.land[0], dog.pos.y + 0.8, t.land[1]], r: 0.8 }); }
  for (const t of TRUCKSTOPS) { const d = dd(t.stand[0], t.stand[1]); if (d < 30) add(d, { id: 'f' + t.id, label: 'Food truck', p: [t.stand[0], t.y + 1.5, t.stand[1]], r: 0.8 }); }
  for (const b of (window.__mikoBowls && window.__mikoBowls.list) || []) { const d = dd(b.x, b.z); if (d < 26) add(d - 4, { id: 'o' + (b.x | 0), label: 'Water', p: [b.x, b.y + 0.05, b.z], r: 0.24 }); }
  { let n = 0; const F2 = (SH.near || []).filter(F => F.open && F.d2 < 400).sort((a, b) => a.d2 - b.d2); for (const F of F2) { if (n >= 3) break; if (!F.tr.x && !F.pet) continue; n++; add(Math.sqrt(F.d2) + 2, { id: 's' + F.i, label: FRONT[F.T] || 'Shop', p: [F.ox + F.tx * F.dU, dog.pos.y + 1.15, F.oz + F.tz * F.dU], r: 0.7 }); } }
  for (const p of PLACES) { const d = dd(p.x, p.z); if (d < 70 && d > 8) add(d - 30, { id: 'v' + p.id, label: isFound(p.id) ? p.name : 'Somewhere new', p: [p.x, dog.pos.y + 2.2, p.z], r: 1.6 }); }
  L.sort((a, b) => a.d - b.d); return L.slice(0, 14); }

/* a breath in as the world slows, let go as it comes back: air through a narrow band, by hand */
function breath(out) { const c = AU.ctx; if (!c || !AU.on || !AU.sfx || !AU.noise || c.state !== 'running') return; const t = c.currentTime + 0.01, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = AU.noise; b.type = 'bandpass'; b.Q.value = 1.6; b.frequency.setValueAtTime(out ? 1500 : 420, t); b.frequency.exponentialRampToValueAtTime(out ? 380 : 1700, t + 0.42);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(out ? 0.035 : 0.06, t + (out ? 0.05 : 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48); s.connect(b); b.connect(g); g.connect(AU.sfx); s.start(t, Math.random()); s.stop(t + 0.5);
  if (!out) { const o = c.createOscillator(), h = c.createGain(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(54, t + 0.5); h.gain.setValueAtTime(0.0001, t); h.gain.exponentialRampToValueAtTime(0.11, t + 0.06); h.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.connect(h); h.connect(AU.sfx); o.start(t); o.stop(t + 0.6); } }

const CB = () => document.body.classList;
/* at home: a wall between her and the thing (a line at a grown-up's height, over the furniture, through the doorways): the next room's things keep to their room */
const walled = o => { const p = o.f ? o.f() : o.p; if (!p || o.d < 0.6 || !camColReady()) return false; const dx = (p[0] - dog.pos.x) / o.d, dz = (p[2] - dog.pos.z) / o.d; return camRay(dog.pos.x, APT.fy + 1.92, dog.pos.z, dx, 0, dz, o.d) < o.d - 0.4; };
/* once a frame, in real time, after her own move (main.js). held: F, the pad's or the touch's Sniff */
export function focusTick(rdt, held, can) {
  const B = CB(), ok = can && !S.noFocus && !S.fly && !S.mikoFly && !S.cine && !S.menuOpen && !S.tvFocus && !S.homeUI && !S.dreamOn && !S.camOut && !dog.ride && dog.grounded && !(dog.eatT > 0) && !(B.contains('qhold') || B.contains('qtalking') || B.contains('celebrating')), other = !FM.own && S.slowMo && S.slowMo !== 1;
  if (!held) FM.dry = false; const was = FM.on; FM.on = !!(ok && held && !FM.dry && !other && (dog.sniff > 0.25 || FM.on) && (FM.on || FM.st > 0.12));
  if (FM.on) { FM.st = Math.max(0, FM.st - rdt / LEN); if (FM.st <= 0) { FM.on = false; FM.dry = true; } } else FM.st = Math.min(1, FM.st + rdt / REST);
  if (FM.on !== was) { breath(!FM.on); if (FM.on) { FM.t = 0; duck(0.45, 0.4); } }
  if (FM.on) duck(0.45, 0.25);
  FM.k += ((FM.on ? 1 : 0) - FM.k) * (1 - Math.exp(-rdt * (FM.on ? 7 : 9))); if (!FM.on && FM.k < 0.01) FM.k = 0;
  if (FM.own && S.slowMo !== FM.last) FM.own = false;/* (somebody else has the clock now) */
  if (FM.k > 0 && (FM.own || !other)) { FM.own = true; S.slowMo = FM.last = 1 - (1 - (CTL.calm ? 0.5 : SLOW)) * FM.k; } else if (FM.own) { FM.own = false; S.slowMo = FM.last = 1; }
  S.focusK = FM.k; if (FM.k > 0) { veil.style.visibility = 'visible'; veil.style.opacity = FM.k.toFixed(3); } else if (veil.style.visibility !== 'hidden') veil.style.visibility = 'hidden';
  const bar = FM.on || FM.st < 0.985; br.classList.toggle('on', bar); if (bar) { ln.style.strokeDasharray = FM.st.toFixed(3) + ' 2'; ln.style.opacity = FM.on ? 1 : 0.5; }
  if (FM.k < 0.05) { if (FM.cur) { FM.cur = null; nm.classList.remove('on'); } FM.L.length = 0; return; }
  if ((FM.t -= rdt) <= 0) { FM.t = 0.22; FM.L = S.indoor ? home() : street(); if (S.indoor) { FM.L.forEach(o => { const p = o.f ? o.f() : o.p; o.d = p ? Math.hypot(p[0] - dog.pos.x, p[2] - dog.pos.z) : 99; }); FM.L = FM.L.filter(o => o.d < 7.5 && !walled(o)).sort((a, b) => a.d - b.d).slice(0, 14); } }
  let best = null, bs = 0.42; for (const o of FM.L) { const p = o.f ? o.f() : o.p; if (!p) continue; if (FM.on) put(o.id, p[0], p[1], p[2], o.r, 0.95); if (!o.label) continue; _v.set(p[0], p[1], p[2]).applyMatrix4(camera.matrixWorldInverse); if (_v.z > -0.2) continue; const z = -_v.z; _v.applyMatrix4(camera.projectionMatrix); const s = Math.hypot(_v.x * 1.3, _v.y) + z * 0.004; if (Math.abs(_v.x) < 0.9 && Math.abs(_v.y) < 0.86 && s < bs) { bs = s; best = o; best.sx = _v.x; best.sy = _v.y; best.sr = Math.min(0.2 * innerHeight, o.r / z / Math.tan(camera.fov * Math.PI / 360) * innerHeight / 2) * 1.05; } }
  if (best && FM.on) { if (!FM.cur || FM.cur.id !== best.id) { nm.textContent = best.label; } FM.cur = best; const x = (best.sx * 0.5 + 0.5) * innerWidth, y = (0.5 - best.sy * 0.5) * innerHeight + Math.max(20, best.sr) + 8; nm.style.transform = `translate(${Math.round(x)}px,${Math.round(Math.min(innerHeight - 40, y))}px) translateX(-50%) rotate(-1.2deg)`; nm.classList.add('on'); } else { FM.cur = null; nm.classList.remove('on'); } }
try { window.__mikoFocus = FM; } catch (e) {}
